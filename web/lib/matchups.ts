import { championById } from "@/lib/dd";
import type { Role } from "@/lib/recommend";
import { DEFAULT_ELO, ELOS, bucket, type Duel, type Elo, type Tiers } from "@/lib/elo";

export { DEFAULT_ELO, ELOS, parseElo, rankGames, type Duel, type Elo } from "@/lib/elo";

export type Matchups = { patch: string; patches: Record<string, number>; updated: string; champion: string; elo: Elo; roles: Partial<Record<Role, Record<string, Duel>>> };
type File = Omit<Matchups, "roles" | "elo"> & { tiers: Tiers };

/** A counter list shows opponents from this many games; the order is shrunk toward 50 % so a small sample cannot top it. */
export const MIN_COUNTER = 20;
/** A duel page is indexed from this many Master+ games (what it shows by default); below, it is served but kept out of the index. */
export const MIN_DUEL_INDEX = 50;
/** A duel page exists from this many games across all ranks; below, 404. */
export const MIN_DUEL = 40;

export const ROLE_LABEL: Record<Role, string> = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", BOTTOM: "ADC", UTILITY: "Support" };

export async function loadMatchups(championId: string, elo: Elo = DEFAULT_ELO): Promise<Matchups | null> {
  let f: File;
  try {
    f = (await import(`@/data/matchups/${championId}.json`)).default as unknown as File;
  } catch {
    return null;
  }
  return { ...f, elo, roles: bucket(f.tiers, ELOS[elo].tiers) as Matchups["roles"] };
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
    .sort((a, b) => (a.w + 25) / (a.g + 50) - (b.w + 25) / (b.g + 50));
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
