import IRON from "@/data/benchmarks/IRON.json";
import BRONZE from "@/data/benchmarks/BRONZE.json";
import SILVER from "@/data/benchmarks/SILVER.json";
import GOLD from "@/data/benchmarks/GOLD.json";
import PLATINUM from "@/data/benchmarks/PLATINUM.json";
import EMERALD from "@/data/benchmarks/EMERALD.json";
import DIAMOND from "@/data/benchmarks/DIAMOND.json";
import type { Line } from "@/lib/profile";

// What separates a player from the rank above: their recent ranked games at their main position against the median
// player of the next rank at that position (data/benchmarks, the same tables as the account analysis). The two widest
// gaps, counted in that rank's spread (its 25th to 75th percentile), so a gap in farm and one in vision weigh alike.

type Bench = { roles: Record<string, Record<string, number[]>> };
const TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"] as const;
type Tier = (typeof TIERS)[number];
const BENCH = { IRON, BRONZE, SILVER, GOLD, PLATINUM, EMERALD, DIAMOND } as unknown as Record<Tier, Bench>;

type Key = "kp" | "deaths" | "cs" | "vision" | "wards" | "control" | "dmg" | "gold";
/** `game`: shown per game (the per-minute rate times the game's length); `pct`: a share; `low`: fewer is better. */
const UNIT: Record<Key, { unit: "min" | "game" | "pct"; low?: boolean }> = {
  kp: { unit: "pct" }, deaths: { unit: "game", low: true }, cs: { unit: "min" }, vision: { unit: "min" },
  wards: { unit: "game" }, control: { unit: "game" }, dmg: { unit: "min" }, gold: { unit: "min" },
};
const perMinute = (l: Line, k: Key) => {
  const p = l.me, m = l.minutes;
  switch (k) {
    case "kp": return l.kp;
    case "deaths": return p.deaths / m;
    case "cs": return l.cs / m;
    case "vision": return p.visionScore / m;
    case "wards": return (p.wardsPlaced ?? 0) / m;
    case "control": return (p.visionWardsBoughtInGame ?? 0) / m;
    case "dmg": return p.totalDamageDealtToChampions / m;
    case "gold": return p.goldEarned / m;
  }
};
/**
 * Only a stat that rises from Iron to Diamond at a position says anything about rank there (a support's damage or farm
 * falls as the rank rises): the same 0.15 rule as the account analysis. Deaths always count.
 */
const counts = (role: string, k: Key) => {
  if (k === "deaths") return true;
  const g = BENCH.GOLD.roles[role]?.[k], lo = BENCH.IRON.roles[role]?.[k], hi = BENCH.DIAMOND.roles[role]?.[k];
  if (!g || !lo || !hi) return false;
  const spread = g[14] - g[4] > 0 ? g[14] - g[4] : g[16] - g[2];
  return spread > 0 && (hi[9] - lo[9]) / spread >= 0.15;
};

export type Gap = { key: Key; /** How much to add (negative: to remove), in the unit shown. */ by: number };
export type Goal = { next: Tier; role: string; games: number; gaps: Gap[] };

/** The goal for the rank above `tier` (Iron to Emerald), from the recent ranked games; null without eight games at one position. */
export function nextRankGoal(lines: Line[], tier: string | undefined): Goal | null {
  const i = TIERS.indexOf(tier as Tier);
  if (i < 0 || i >= TIERS.length - 1) return null;
  const next = TIERS[i + 1];
  const ranked = lines.filter((l) => (l.queue === 420 || l.queue === 440) && !l.remake && l.minutes >= 15 && l.me.teamPosition);
  const by = new Map<string, Line[]>();
  for (const l of ranked) by.set(l.me.teamPosition, [...(by.get(l.me.teamPosition) ?? []), l]);
  const [role, games] = [...by].sort((a, b) => b[1].length - a[1].length)[0] ?? ["", []];
  if (games.length < 8) return null;
  const table = BENCH[next].roles[role];
  if (!table) return null;
  const gaps = (Object.keys(UNIT) as Key[]).flatMap((k) => {
    const q = table[k];
    if (!q || !counts(role, k)) return [];
    const { unit, low } = UNIT[k], scale = (l: Line) => (unit === "game" ? l.minutes : 1);
    const you = games.reduce((x, l) => x + perMinute(l, k) * scale(l), 0) / games.length;
    const usual = games.reduce((x, l) => x + q[9] * scale(l), 0) / games.length;
    const spread = games.reduce((x, l) => x + (q[14] - q[4]) * scale(l), 0) / games.length;
    if (spread <= 0) return [];
    const short = (low ? you - usual : usual - you) / spread;
    return short >= 0.25 ? [{ key: k, by: usual - you, short }] : [];
  }).sort((a, b) => b.short - a.short).slice(0, 2).map(({ key, by }) => ({ key, by }));
  return { next, role, games: games.length, gaps };
}
