import { antiHeal, championByKey, compModel, loadBuild, offense, profiles } from "@/lib/dd";
import { isFinished, itemInfo } from "@/lib/items";
import { item as ddItem } from "@/lib/dd";
import { bestBuild, compLifts, type RealRole } from "@/lib/plan";
import { recommend, type ChampInfo, type Role } from "@/lib/recommend";
import type { Line } from "@/lib/profile";
import type { MatchPlayer } from "@/lib/riot";
import type { Lang } from "@/lib/i18n";

/** Summoner's Rift queues: our builds are measured there, not in ARAM or Arena. */
const RIFT = new Set([420, 440, 400, 430, 490]);
/** Points per finished item: in the build we recommend, a swap we offer for it, or simply a common pick on this champion. */
const PICK = 1, SWAP = 0.9, COMMON = 0.5;
/** Finished items plus boots (tier 2 or 3: they can still upgrade, but the choice is made). The support item is left out. */
export const rated = (id: number) => isFinished(id) || (!!itemInfo(id)?.tags.includes("Boots") && (ddItem(id)?.gold ?? 0) >= 900);
/** Below this many finished items the game ended too early to judge. */
const MIN_ITEMS = 3;

/** `mine`: each rated item with what it was worth (1 recommended, 0.9 offered swap, 0.5 common pick, 0 neither, -1 never seen in our games); `best`: the build we recommend for this game. */
export type BuildScore = { pct: number; perfect: boolean; items: number; mine: { id: number; v: number }[]; best: number[] };

/**
 * How close the finished items of a game are to the build this site would have shown for it:
 * same champion, same role, against the same enemy comp. null when there is nothing to compare.
 */
/**
 * What this site would have recommended for one player of a game, and what each item was worth against it.
 * Shared by the score on the profile and the full build review of a game.
 */
export async function judgeBuild(me: MatchPlayer, all: MatchPlayer[], lang: Lang = "en") {
  const champ = championByKey(me.championId);
  if (!champ) return null;
  const build = await loadBuild(champ.id);
  if (!build) return null;
  const champs = (keep: (p: MatchPlayer) => boolean) => all.filter(keep).map((p) => championByKey(p.championId)).filter((c) => c !== null) as ChampInfo[];
  const enemies = champs((p) => p.teamId !== me.teamId);
  const allies = champs((p) => p.teamId === me.teamId && p.puuid !== me.puuid);
  const rec = recommend(build, (me.teamPosition || null) as Role | null, enemies, lang);
  if (!rec) return null;
  const data = rec.picks.data as RealRole;
  const best = bestBuild(data, compLifts(compModel, data, enemies, profiles, allies), offense, rec.picks.boots, antiHeal, lang);

  const value = new Map<number, number>();
  const give = (id: number, v: number) => value.set(id, Math.max(value.get(id) ?? 0, v));
  for (const o of data.items ?? []) if (o.share >= 0.1) give(o.item, COMMON);
  for (const b of data.boots) give(b.item, COMMON);
  for (const s of [...best.slots, ...(best.boots ? [best.boots] : [])]) {
    give(s.item, PICK);
    for (const w of s.swaps) give(w.item, SWAP);
  }
  // Boots of the comp-matched kind and situational items this comp triggers are as good as the default picks.
  for (const b of rec.picks.boots) if (b.matched) give(b.item, PICK);
  for (const a of rec.picks.active) give(a.item, PICK);

  // Tier 3 boots score like the tier 2 pair they come from (the build data names the tier 2 pair).
  const base = (id: number) => value.get(id) ?? Math.max(0, ...(itemInfo(id)?.from ?? []).map((f) => value.get(f) ?? 0));
  // An item our games have never seen (new this patch) cannot be judged: it is shown as such (-1) and left out of the score.
  const unseen = (id: number) => !value.has(id) && !(itemInfo(id)?.games) && !(itemInfo(id)?.from ?? []).some((f) => value.has(f));
  const worth = (id: number) => (unseen(id) ? -1 : base(id));
  return { champ, data, rec, best, value, worth, unseen, enemies };
}

export async function buildScore(l: Line): Promise<BuildScore | null> {
  if (l.remake || !RIFT.has(l.queue)) return null;
  const { me } = l;
  const mine = [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5].filter((id) => id && rated(id));
  if (mine.length < MIN_ITEMS) return null;
  const j = await judgeBuild(me, l.teams.flat());
  if (!j) return null;
  const { best, worth, unseen } = j;
  const judged = mine.filter((id) => !unseen(id));
  if (judged.length < MIN_ITEMS) return null;
  const sum = judged.reduce((x, id) => x + worth(id), 0);
  const pct = Math.round((100 * sum) / judged.length);
  const recommended = [...best.slots.map((s) => s.item), ...(best.boots ? [best.boots.item] : [])];
  return { pct, perfect: pct === 100, items: judged.length, mine: mine.map((id) => ({ id, v: worth(id) })), best: recommended };
}
