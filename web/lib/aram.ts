import type { Tier } from "@/lib/tiers";

type Stat = { games: number; winRate: number };
/** One champion's ARAM numbers, from aram.py. */
export type AramBuild = {
  patch: string; updated: string; champion: string; games: number; winRate: number; pickRate: number;
  items: (Stat & { item: number })[]; boots: (Stat & { item: number })[];
  runes: (Stat & { primary: number; keystone: number; perks: number[]; secondary: number; perks2: number[]; shards: number[] })[];
  spells: (Stat & { spells: number[] })[];
};
export type AramTierList = { patch: string; updated: string; games: number; minGames: number; rows: { id: string; g: number; wr: number; pr: number; score: number; tier: Tier }[] };

export async function loadAram(championId: string): Promise<AramBuild | null> {
  try {
    return (await import(`@/data/aram/${championId}.json`)).default as AramBuild;
  } catch {
    return null;
  }
}

/** Null until collect_aram.py and aram.py have run: the ARAM pages stay hidden and out of the sitemap. */
export async function loadAramTierList(): Promise<AramTierList | null> {
  return (await loadAram("_tierlist")) as unknown as AramTierList | null;
}
