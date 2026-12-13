import dd from "@/data/ddragon.json";
import { loadBuild } from "@/lib/dd";
import type { ItemInfo } from "@/lib/items";

/**
 * What the item page measures from the champions' build data (data/builds), on top of the item's own totals:
 * when players buy it (which completed item it is and at what minute), the three-item cores it sits in, and how it
 * does when bought ahead or behind in gold. Only the champion-roles that build it are read.
 */

type Pick = { item: number; games: number; winRate: number };
type Role = {
  games: number;
  firstItem?: Pick[];
  core?: { items: number[]; games: number; winRate: number }[];
  pace?: number[];
  gameState?: Partial<Record<"ahead" | "even" | "behind", { secondItem?: { picks: Pick[] }; thirdItem?: { picks: Pick[] } }>>;
};

export type Slot = { n: 1 | 2 | 3; games: number; winRate: number; minute: number | null };
export type Combo = { items: number[]; games: number; winRate: number };
export type State = { state: "ahead" | "even" | "behind"; games: number; winRate: number };
export type Insights = { slots: Slot[]; main: Slot | null; combos: Combo[]; states: State[] };

export async function itemInsights(id: number, info: ItemInfo): Promise<Insights> {
  const slot = { 1: { g: 0, w: 0, m: 0, mg: 0 }, 2: { g: 0, w: 0, m: 0, mg: 0 }, 3: { g: 0, w: 0, m: 0, mg: 0 } } as Record<1 | 2 | 3, { g: number; w: number; m: number; mg: number }>;
  const states = { ahead: { g: 0, w: 0 }, even: { g: 0, w: 0 }, behind: { g: 0, w: 0 } };
  const combos = new Map<string, { items: number[]; g: number; w: number }>();
  const add = (n: 1 | 2 | 3, p: Pick, pace?: number[]) => {
    const s = slot[n];
    s.g += p.games; s.w += p.games * p.winRate;
    const minute = pace?.[n - 1];
    if (minute) { s.m += p.games * minute; s.mg += p.games; }
  };

  await Promise.all(info.champions.slice(0, 40).map(async (c) => {
    const role = (await loadBuild(c.id))?.roles?.[c.role as keyof object] as Role | undefined;
    if (!role) return;
    for (const p of role.firstItem ?? []) if (p.item === id) add(1, p, role.pace);
    for (const st of ["ahead", "even", "behind"] as const) {
      const gs = role.gameState?.[st];
      for (const [n, list] of [[2, gs?.secondItem?.picks], [3, gs?.thirdItem?.picks]] as const) {
        for (const p of list ?? []) if (p.item === id) {
          add(n, p, role.pace);
          states[st].g += p.games; states[st].w += p.games * p.winRate;
        }
      }
    }
    for (const k of role.core ?? []) if (k.items.includes(id)) {
      const key = [...k.items].sort((a, b) => a - b).join(",");
      const e = combos.get(key) ?? { items: k.items, g: 0, w: 0 };
      e.g += k.games; e.w += k.games * k.winRate;
      combos.set(key, e);
    }
  }));

  const slots: Slot[] = ([1, 2, 3] as const).map((n) => ({ n, games: slot[n].g, winRate: slot[n].g ? slot[n].w / slot[n].g : 0, minute: slot[n].mg ? slot[n].m / slot[n].mg : null }));
  const main = slots.reduce<Slot | null>((b, s) => (s.games > (b?.games ?? 0) ? s : b), null);
  return {
    slots,
    main,
    combos: [...combos.values()].filter((c) => c.g >= 30).sort((a, b) => b.g - a.g).slice(0, 4)
      // The item itself first, then the other two in build order.
      .map((c) => ({ items: [id, ...c.items.filter((x) => x !== id)], games: c.g, winRate: c.w / c.g })),
    states: (["ahead", "even", "behind"] as const).map((s) => ({ state: s, games: states[s].g, winRate: states[s].g ? states[s].w / states[s].g : 0 })),
  };
}

/**
 * Gold efficiency: what the item's stats would cost bought from the cheapest item that sells each stat (Long Sword,
 * Amplifying Tome, Ruby Crystal…; for stats no plain item sells, the cheapest two-stat item, the other stat priced
 * first), over the item's price. Passives and actives are not counted. Null when a stat cannot be priced.
 */
type DdItem = { name: string; gold: number; stats: string[]; effects: unknown[] };
const ITEMS = (dd as unknown as { items: Record<string, DdItem> }).items;
const parse = (s: string) => {
  const m = s.match(/^([\d.]+)(%?) (.+)$/);
  return m ? { stat: m[3] + m[2], v: Number(m[1]) } : null;
};
const PRICE: Record<string, number> = (() => {
  const price: Record<string, { p: number; gold: number }> = {};
  const keep = (stat: string, p: number, gold: number) => { if (!price[stat] || gold < price[stat].gold) price[stat] = { p, gold }; };
  const list = Object.values(ITEMS).filter((x) => x.gold > 0);
  for (const x of list) {
    const s = x.stats.map(parse);
    if (s.length === 1 && s[0] && !x.effects.length) keep(s[0].stat, x.gold / s[0].v, x.gold);
  }
  for (const x of list) {
    const s = x.stats.map(parse);
    if (s.length !== 2 || !s[0] || !s[1]) continue;
    const known = s.filter((y) => price[y!.stat]), unknown = s.filter((y) => !price[y!.stat]);
    if (known.length !== 1 || unknown.length !== 1) continue;
    const rest = x.gold - known[0]!.v * price[known[0]!.stat].p;
    if (rest > 0) keep(unknown[0]!.stat, rest / unknown[0]!.v, x.gold);
  }
  return Object.fromEntries(Object.entries(price).map(([k, v]) => [k, v.p]));
})();

/** Critical strike damage is sold by no other item: priced like crit chance, the wiki's usual stand-in. */
PRICE["Critical Strike Damage%"] ??= PRICE["Critical Strike Chance%"];

export function goldValue(id: number): { worth: number; ratio: number } | null {
  const x = ITEMS[String(id)];
  if (!x || x.gold <= 0 || !x.stats.length) return null;
  let worth = 0;
  for (const s of x.stats.map(parse)) {
    if (!s || PRICE[s.stat] == null) return null;
    worth += s.v * PRICE[s.stat];
  }
  return { worth: Math.round(worth), ratio: worth / x.gold };
}

/**
 * Starting items (Doran's, potions, jungle pets, Dark Seal, Cull…) are sold or used up before the end of the game, so
 * the finished-item totals never see them. Their numbers come from what each champion-role starts with
 * (data/builds, the three most played starts): games, win rate, who starts with it, and the full starts it is in.
 */
export type StarterInfo = {
  games: number; winRate: number;
  champions: { id: string; role: string; games: number; winRate: number; share: number }[];
  sets: Combo[];
};
type StartRole = { games: number; starter?: { items: number[]; games: number; winRate: number; share: number }[] };
let starts: Promise<{ champ: string; role: string; r: StartRole }[]> | null = null;
const allStarts = () => (starts ??= (async () => {
  const { allChampions } = await import("@/lib/dd");
  const out: { champ: string; role: string; r: StartRole }[] = [];
  await Promise.all(allChampions().map(async (c) => {
    const b = await loadBuild(c.id);
    for (const [role, r] of Object.entries(b?.roles ?? {})) out.push({ champ: c.id, role, r: r as unknown as StartRole });
  }));
  return out;
})());

export async function starterInfo(id: number): Promise<StarterInfo | null> {
  let games = 0, wins = 0;
  const champs = new Map<string, StarterInfo["champions"][number]>();
  const sets = new Map<string, { items: number[]; g: number; w: number }>();
  for (const { champ, role, r } of await allStarts()) {
    for (const s of r.starter ?? []) {
      if (!s.items.includes(id)) continue;
      games += s.games; wins += s.games * s.winRate;
      const k = `${champ}-${role}`;
      const e = champs.get(k) ?? { id: champ, role, games: 0, winRate: 0, share: 0 };
      e.winRate = (e.winRate * e.games + s.winRate * s.games) / (e.games + s.games);
      e.games += s.games; e.share += s.share;
      champs.set(k, e);
      // The whole start, the item first, the rest by id (duplicates kept: two potions are two potions).
      const rest = s.items.filter((x, i) => x !== id || s.items.indexOf(id) !== i);
      const key = [...rest].sort((a, b) => a - b).join(",");
      const set = sets.get(key) ?? { items: [id, ...rest.sort((a, b) => a - b)], g: 0, w: 0 };
      set.g += s.games; set.w += s.games * s.winRate;
      sets.set(key, set);
    }
  }
  if (!games) return null;
  return {
    games, winRate: wins / games,
    // Champions who really start with it: in at least 5 % of their starts.
    champions: [...champs.values()].filter((c) => c.share >= 0.05).sort((a, b) => b.games - a.games),
    sets: [...sets.values()].sort((a, b) => b.g - a.g).slice(0, 4).map((s) => ({ items: s.items, games: s.g, winRate: s.w / s.g })),
  };
}

/** Every item seen in the champions' starts, with how many games started with it: for the item list. */
export async function starterGames(): Promise<Map<number, number>> {
  const out = new Map<number, number>();
  for (const { r } of await allStarts()) for (const s of r.starter ?? []) for (const x of new Set(s.items)) out.set(x, (out.get(x) ?? 0) + s.games);
  return out;
}
