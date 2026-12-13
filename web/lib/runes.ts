import type { Role } from "@/lib/recommend";

/** [rune id, games, wins], most games first. */
export type Split = [number, number, number][];
/** Rune-by-rune stats for one role, from runes_stats.py (high-elo ranked, last 2 patches). */
export type RoleRunes = {
  games: number; keystones: Split; perks: Record<string, [number, number]>; trees: Split; shards: [Split, Split, Split];
  vs: Record<string, Split>; pros?: { keystones: Split; players: [string, string | null, number, number][] };
};
export type ChampionRunes = { patch: string; patches: string[]; updated: string; champion: string; roles: Partial<Record<Role, RoleRunes>> };

/** A win rate is shown at full weight from this many games; below, it is greyed out. */
export const MIN_RUNE_WR = 50;

export async function loadRunes(championId: string): Promise<ChampionRunes | null> {
  try {
    return (await import(`@/data/runes/${championId}.json`)).default as unknown as ChampionRunes;
  } catch {
    return null;
  }
}

/** Opponents worth a line: the usual keystone changes, or a second one takes a quarter of the games. Most games first. */
export function matchupSwitches(r: RoleRunes) {
  const top = r.keystones[0]?.[0];
  return Object.entries(r.vs)
    .map(([foe, ks]) => ({ foe, ks, g: ks.reduce((a, k) => a + k[1], 0) }))
    .filter(({ ks, g }) => ks[0][0] !== top || (ks.length > 1 && ks[1][1] / g >= 0.25))
    .sort((a, b) => b.g - a.g);
}
