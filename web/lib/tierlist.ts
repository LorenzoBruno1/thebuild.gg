import "server-only";
import data from "@/data/tierlist.json";
import prev from "@/data/tierlist.prev.json";
import sc from "@/data/tierlist.skillcapped.json";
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
  /** Skill Capped's list only: "+" went up, "-" went down since their list for the patch before. */
  move?: "+" | "-";
  /** Skill Capped's list only: we have no games for this champion in this role, so no figures to show. */
  bare?: boolean;
};

/** Built by scripts/tierlist.mjs from our own high-elo builds. */
export type CounterPick = { id: string; role: TierRole; vs: string; wr: number; g: number };
export const tierlist = data as unknown as { patch: string; games: number; minGames: number; rows: TierRow[]; picks: CounterPick[] };

/**
 * The Master+ list of the patch before (kept by scripts/tierlist.mjs when a new patch replaces it; empty until then):
 * for a champion in a role, the tier it had, when it differs from today's. `up`: it climbed.
 */
const PREV = prev as unknown as { patch: string; rows: { id: string; role: TierRole; tier: Tier; rank: number }[] };
const WAS = new Map(PREV.rows.map((r) => [`${r.id}|${r.role}`, r.tier]));
const ORDER: Tier[] = ["S+", "S", "A", "B", "C", "D"];
export const prevPatch = PREV.patch;
export function moved(r: { id: string; role: TierRole; tier: Tier }): { up: boolean; was: Tier } | null {
  const was = WAS.get(`${r.id}|${r.role}`);
  return was && was !== r.tier ? { up: ORDER.indexOf(r.tier) < ORDER.indexOf(was), was } : null;
}

/** One tier list per rank (scripts by Lorenzo, data/tierlist/<RANK>.json); Master+ is the main high-elo table above. */
export const TIER_RANKS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER"] as const;
export type TierRank = (typeof TIER_RANKS)[number];
const BY_RANK = { IRON, BRONZE, SILVER, GOLD, PLATINUM, EMERALD, DIAMOND } as unknown as Record<string, typeof tierlist>;
export const tierlistFor = (rank?: string | null): typeof tierlist => (rank && BY_RANK[rank]) || tierlist;
export const rankBySlug = (slug?: string | null): TierRank | null => TIER_RANKS.find((r) => r.toLowerCase() === slug?.toLowerCase()) ?? null;

/**
 * The Master+ list shown on the tier list page is Skill Capped's, used with their agreement (data/tierlist.skillcapped.json,
 * read from their patch video). Their tiers are OP, S, A, B and C; OP is shown with our S+ badge. Order inside a tier is theirs.
 * Win rate, pick rate, games and counters stay ours (data/tierlist.json), when we have the champion in that role.
 */
type ScPick = { id: string; move?: "+" | "-" };
type ScRole = { op: ScPick[]; low: string[]; bans: string[]; S: ScPick[]; A: ScPick[]; B: ScPick[]; C: ScPick[] };
const SC = sc as unknown as { source: string; url: string; patch: string; roles: Record<TierRole, ScRole> };
export const partner = { source: SC.source, url: SC.url, patch: SC.patch };
/** Per role: the champions they call overpowered, their three low-elo picks and their three bans. */
export const partnerPicks = (role: TierRole) => ({ op: SC.roles[role].op.map((c) => c.id), low: SC.roles[role].low, bans: SC.roles[role].bans });
const OURS = new Map(tierlist.rows.map((r) => [`${r.id}|${r.role}`, r]));
export const partnerRows: TierRow[] = (Object.keys(SC.roles) as TierRole[]).flatMap((role) => {
  let rank = 0;
  return ([["S+", "op"], ["S", "S"], ["A", "A"], ["B", "B"], ["C", "C"]] as const).flatMap(([tier, key]) =>
    SC.roles[role][key].map((c): TierRow => {
      const o = OURS.get(`${c.id}|${role}`);
      rank++;
      return { id: c.id, role, tier, rank, score: -rank, move: c.move, g: o?.g ?? 0, wr: o?.wr ?? 0, pr: o?.pr ?? 0, counters: o?.counters ?? [], bare: !o };
    }));
});
