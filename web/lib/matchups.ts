import { championById } from "@/lib/dd";
import type { Role } from "@/lib/recommend";

/** One lane opponent, from matchups.py: games, wins, then per-game kills, deaths, assists and gold. */
export type Duel = { g: number; w: number; k: number; d: number; a: number; gold: number };
export type Matchups = { patch: string; patches: Record<string, number>; updated: string; champion: string; roles: Partial<Record<Role, Record<string, Duel>>> };

/** A counter list needs this many games per opponent before a win rate means something. */
export const MIN_COUNTER = 80;
/** A duel page is indexed from this many games; below, it is served but kept out of the index. */
export const MIN_DUEL_INDEX = 200;
/** Below this the page says there is not enough data and is not indexed. */
export const MIN_DUEL = 40;

export const ROLE_LABEL: Record<Role, string> = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "ADC", UTILITY: "Support" };

export async function loadMatchups(championId: string): Promise<Matchups | null> {
  try {
    return (await import(`@/data/matchups/${championId}.json`)).default as Matchups;
  } catch {
    return null;
  }
}

/** Roles the champion plays, most games first. */
export function rolesByGames(m: Matchups): Role[] {
  const total = (r: Role) => Object.values(m.roles[r] ?? {}).reduce((a, d) => a + d.g, 0);
  return (Object.keys(m.roles) as Role[]).sort((a, b) => total(b) - total(a));
}

/** Opponents in a role with enough games, worst win rate for the champion first (its counters). */
export function counterList(m: Matchups, role: Role) {
  return Object.entries(m.roles[role] ?? {})
    .filter(([id, d]) => d.g >= MIN_COUNTER && championById(id))
    .map(([id, d]) => ({ id, name: championById(id)!.name, ...d, wr: d.w / d.g }))
    .sort((a, b) => a.wr - b.wr);
}

/** "Jinx-vs-Caitlyn" → ["Jinx", "Caitlyn"] (Data Dragon ids), or null. */
export function parsePair(slug: string): [string, string] | null {
  const m = /^([A-Za-z]+)-vs-([A-Za-z]+)$/.exec(slug);
  const a = m && championById(m[1]), b = m && championById(m[2]);
  return a && b && a.id !== b.id ? [a.id, b.id] : null;
}

export const pairSlug = (a: string, b: string) => `${a}-vs-${b}`;

/** The role where the pair meets most, with that duel's numbers. */
export function duelOf(m: Matchups, foe: string): { role: Role; d: Duel } | null {
  const hits = (Object.keys(m.roles) as Role[]).flatMap((r) => (m.roles[r]?.[foe] ? [{ role: r, d: m.roles[r]![foe] }] : []));
  return hits.sort((a, b) => b.d.g - a.d.g)[0] ?? null;
}
