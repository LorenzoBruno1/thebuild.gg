// Pure: how the build moves when the player says how the game is going. Tested in adapt.test.ts. No I/O, no wording.
import type { ChampInfo } from "./recommend";
import type { Profiles, RealRole } from "./plan.ts";

export type LaneState = "ahead" | "even" | "behind";

/** Under this many games in a lane state, its purchases are not read. */
export const MIN_STATE_GAMES = 40;
/** Under this many purchases, a pick is noise. */
export const MIN_STATE_BUYS = 10;

/** `item` moved to position `at`: taken from further down the build when it is there, else the last item leaves. */
export function moveTo(slots: number[], item: number, at: number): number[] {
  const rest = slots.filter((x) => x !== item);
  if (rest.length === slots.length) rest.pop();
  return [...rest.slice(0, at), item, ...rest.slice(at)];
}

/** An item that takes a position because of the lane state. `share`: how often players in this state buy it there; `wasShare`: same for the item it replaces. */
export type LaneChange = { at: number; item: number; was: number; share: number; wasShare: number; games: number };

/**
 * The build when the lane goes well or badly: the 2nd and 3rd items become what players really buy there in that state.
 * Even (or too few games): the build is returned untouched, with no change.
 */
export function laneBuild(data: Pick<RealRole, "gameState">, base: number[], state: LaneState): { slots: number[]; changes: LaneChange[] } {
  let slots = [...base];
  const changes: LaneChange[] = [];
  if (state === "even") return { slots, changes };
  (["secondItem", "thirdItem"] as const).forEach((pos, k) => {
    const at = k + 1, g = data.gameState?.[state]?.[pos];
    if (!g || g.games < MIN_STATE_GAMES || slots.length <= at) return;
    const pick = g.picks.find((p) => !slots.slice(0, at).includes(p.item));
    if (!pick || pick.item === slots[at] || pick.games < MIN_STATE_BUYS) return;
    const was = slots[at];
    changes.push({ at, item: pick.item, was, share: pick.share, wasShare: g.picks.find((p) => p.item === was)?.share ?? 0, games: g.games });
    slots = moveTo(slots, pick.item, at);
  });
  return { slots, changes };
}

/** An item answers a threat only when this champion's players really build it: at least this play rate. */
export const MIN_PLAY = 0.015;

/** Why an item answers a threat. The wording lives with the page. */
export type Why = "armor" | "mr" | "antiheal" | "pen" | "tenacity";
/**
 * The items that answer each kind of threat, by their English Data Dragon name. One list for every class:
 * the champion's own play rates choose inside it, so a mage lands on Zhonya's and a tank on Randuin's without a table per class.
 */
export const ANSWERS: Record<Why, string[]> = {
  armor: ["Zhonya's Hourglass", "Randuin's Omen", "Frozen Heart", "Death's Dance", "Guardian Angel", "Immortal Shieldbow", "Jak'Sho, The Protean", "Locket of the Iron Solari", "Knight's Vow"],
  mr: ["Banshee's Veil", "Maw of Malmortius", "Wit's End", "Force of Nature", "Kaenic Rookern", "Spirit Visage", "Hollow Radiance", "Abyssal Mask", "Mercurial Scimitar", "Locket of the Iron Solari"],
  antiheal: ["Morellonomicon", "Mortal Reminder", "Chempunk Chainsword", "Thornmail"],
  pen: ["Void Staff", "Cryptbloom", "Lord Dominik's Regards", "Serylda's Grudge", "Black Cleaver", "Liandry's Torment", "Blade of The Ruined King", "Terminus"],
  tenacity: [],
};
const BOOTS: Partial<Record<Why, string>> = { armor: "Plated Steelcaps", mr: "Mercury's Treads", tenacity: "Mercury's Treads" };

/** One purchase against a fed enemy. `rate`: how many of this champion's players build it at all. */
export type Answer = { item: number; why: Why; rate: number; boots?: boolean };

/** The item of one kind (armor, magic resist, anti-heal, penetration) this champion's players build most, if they build any. */
export function answerFor(data: Pick<RealRole, "itemRates">, why: Why, id: (name: string) => number | undefined): Answer | undefined {
  const rates = data.itemRates ?? {};
  return ANSWERS[why]
    .flatMap((n) => { const item = id(n), rate = item === undefined ? 0 : (rates[item] ?? 0); return item !== undefined && rate >= MIN_PLAY ? [{ item, why, rate }] : []; })
    .sort((a, b) => b.rate - a.rate)[0];
}

/** An enemy counts as fed with this much gold over the game's average and this ratio to it, for at least this many minutes, and not before this minute. */
export const FED_GOLD = 2500, FED_RATIO = 1.25, FED_MINUTES = 3, FED_FROM = 8;
/**
 * The enemies who took over a game, biggest lead first (at most two). `frames`: gold of the ten players, one frame a minute;
 * `enemies`: their indexes. `minute`: when the lead first passed the threshold; `lead`: its peak over the game's average.
 * The bar is high on purpose: a carry is always a little richer than the average, and that is not being fed.
 */
export function fedEnemies(frames: { gold: number[] }[], enemies: number[]): { idx: number; minute: number; lead: number }[] {
  return enemies.flatMap((idx) => {
    let minute = -1, lead = 0, held = 0;
    frames.forEach((f, m) => {
      if (m < FED_FROM || !f.gold.length) return;
      const mean = f.gold.reduce((a, b) => a + b, 0) / f.gold.length, d = f.gold[idx] - mean;
      if (d >= FED_GOLD && f.gold[idx] >= mean * FED_RATIO) { held++; if (minute < 0) minute = m; }
      lead = Math.max(lead, d);
    });
    return held >= FED_MINUTES ? [{ idx, minute, lead: Math.round(lead) }] : [];
  }).sort((a, b) => b.lead - a.lead).slice(0, 2);
}

/**
 * What to buy when one enemy takes over the game, most important first: an item against its damage (or against its
 * resistances when it is a tank), anti-heal when it heals, and the boots that fit. Only items this champion really builds.
 * `id(name)`: the item id for an English Data Dragon name.
 */
export function threatAnswers(data: Pick<RealRole, "itemRates" | "boots">, threat: ChampInfo, profiles: Profiles, id: (name: string) => number | undefined): Answer[] {
  const rates = data.itemRates ?? {};
  const { damage, tags } = threatTraits(threat, profiles);
  const pick = (why: Why) => answerFor(data, why, id);
  const versus = (): Answer | undefined => {
    if (damage !== "mixed") return pick(damage === "ap" ? "mr" : "armor");
    const a = pick("armor"), m = pick("mr");
    return a && m ? (a.rate >= m.rate ? a : m) : a ?? m;
  };
  // A real tank (its first class in the game data) is answered by cutting through it; a bruiser that merely soaks damage is still a damage threat first.
  const wall = tags.includes("Tank") && threat.tags[0] === "Tank";
  const out = [wall ? pick("pen") ?? versus() : versus(), tags.includes("Healer") ? pick("antiheal") : undefined].filter((x): x is Answer => !!x);
  const why: Why = damage === "ap" ? "mr" : damage === "ad" ? "armor" : "tenacity";
  const boots = id(BOOTS[tags.includes("HeavyCC") && damage !== "ad" ? "tenacity" : why] ?? "");
  if (boots !== undefined && data.boots.some((b) => b.item === boots && b.share >= MIN_PLAY)) out.push({ item: boots, why: tags.includes("HeavyCC") && damage !== "ad" ? "tenacity" : why, rate: rates[boots] ?? 0, boots: true });
  return out;
}

/** What a fed enemy is, in the words of the measured profiles: damage type, then its tags. */
export function threatTraits(threat: ChampInfo, profiles: Profiles): { damage: "ap" | "ad" | "mixed"; tags: string[] } {
  const p = profiles[threat.id];
  const ap = p?.apShare ?? 0.5;
  return { damage: ap >= 0.6 ? "ap" : ap <= 0.4 ? "ad" : "mixed", tags: (p?.tags ?? []).filter((t) => t !== "AP" && t !== "AD") };
}
