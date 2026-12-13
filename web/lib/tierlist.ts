import "server-only";
import data from "@/data/tierlist.json";
import IRON from "@/data/tierlist/IRON.json";
import BRONZE from "@/data/tierlist/BRONZE.json";
import SILVER from "@/data/tierlist/SILVER.json";
import GOLD from "@/data/tierlist/GOLD.json";
import PLATINUM from "@/data/tierlist/PLATINUM.json";
import EMERALD from "@/data/tierlist/EMERALD.json";
import DIAMOND from "@/data/tierlist/DIAMOND.json";
import type { Tier, TierRole } from "./tiers";
export * from "./tiers";

export type TierRow = {
  id: string; role: TierRole; g: number; wr: number; pr: number; score: number; rank: number; tier: Tier;
  counters: { key: string; wr: number; g: number }[];
};

/** Built by scripts/tierlist.mjs from our own high-elo builds. */
export type CounterPick = { id: string; role: TierRole; vs: string; wr: number; g: number };
export const tierlist = data as unknown as { patch: string; games: number; minGames: number; rows: TierRow[]; picks: CounterPick[] };

/** One tier list per rank (scripts by Lorenzo, data/tierlist/<RANK>.json); Master+ is the main high-elo table above. */
export const TIER_RANKS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER"] as const;
export type TierRank = (typeof TIER_RANKS)[number];
const BY_RANK = { IRON, BRONZE, SILVER, GOLD, PLATINUM, EMERALD, DIAMOND } as unknown as Record<string, typeof tierlist>;
export const tierlistFor = (rank?: string | null): typeof tierlist => (rank && BY_RANK[rank]) || tierlist;
export const rankBySlug = (slug?: string | null): TierRank | null => TIER_RANKS.find((r) => r.toLowerCase() === slug?.toLowerCase()) ?? null;
