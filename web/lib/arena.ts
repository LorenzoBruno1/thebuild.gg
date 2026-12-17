import type { Tier } from "@/lib/tiers";

/** One champion in Arena (arena.py): games, average placement (1 is best), top 4 and first place rates, pick rate. */
export type ArenaRow = { id: string; g: number; avg: number; top4: number; first: number; pr: number; score: number; tier: Tier };
export type ArenaTierList = {
  patch: string; updated: string; games: number; minGames: number;
  /** Teams in a game (9 duos in 2026), and the average placement over every player: the middle of the table. */
  teams: number; avgPlace: number;
  rows: ArenaRow[];
};

/** Null until collect_arena.py and arena.py have run: the Arena tab then says the list is coming. */
export async function loadArenaTierList(): Promise<ArenaTierList | null> {
  try {
    return (await import(`@/data/arena/${"_tierlist"}.json`)).default as ArenaTierList;
  } catch {
    return null;
  }
}
