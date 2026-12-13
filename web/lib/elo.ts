// Rank buckets of the counters and duel pages. No "@/" import: the node tests load this file directly.

/** One lane opponent in a rank bucket: games, wins, then per-game kills, deaths, assists and gold. */
export type Duel = { g: number; w: number; k: number; d: number; a: number; gold: number };
/** matchups.py's file: per role, per opponent, per tier, summed [games, wins, kills, deaths, assists, gold]. */
export type Tiers = Record<string, Record<string, Record<string, number[]>>>;

/** The rank filter. Master+ is the default and the build card's own sample (analyze.py), so every number on a page agrees. */
export const ELOS = {
  master: { label: "Master+", tiers: ["MASTER"] },
  diamond: { label: "Diamond+", tiers: ["MASTER", "DIAMOND"] },
  emerald: { label: "Emerald+", tiers: ["MASTER", "DIAMOND", "EMERALD"] },
  platinum: { label: "Platinum+", tiers: ["MASTER", "DIAMOND", "EMERALD", "PLATINUM"] },
  all: { label: "All ranks", tiers: ["MASTER", "DIAMOND", "EMERALD", "PLATINUM", "GOLD", "SILVER", "BRONZE", "IRON", "OTHER"] },
} as const;
export type Elo = keyof typeof ELOS;
export const DEFAULT_ELO: Elo = "master";
export const parseElo = (v?: string): Elo => (v && v in ELOS ? (v as Elo) : DEFAULT_ELO);

/** Adds the tiers of a bucket up and turns sums into per-game averages. Opponents with no game in it are left out. */
export function bucket(tiers: Tiers, keep: readonly string[]): Record<string, Record<string, Duel>> {
  const out: Record<string, Record<string, Duel>> = {};
  for (const [role, foes] of Object.entries(tiers)) {
    const r: Record<string, Duel> = {};
    for (const [foe, t] of Object.entries(foes)) {
      const s = [0, 0, 0, 0, 0, 0];
      for (const k of keep) t[k]?.forEach((v, i) => (s[i] += v));
      if (s[0]) r[foe] = { g: s[0], w: s[1], k: +(s[2] / s[0]).toFixed(1), d: +(s[3] / s[0]).toFixed(1), a: +(s[4] / s[0]).toFixed(1), gold: Math.round(s[5] / s[0]) };
    }
    out[role] = r;
  }
  return out;
}

/** The bucket in a sentence: "Master+ games", "games of every rank". */
export const rankGames = (elo: Elo) => (elo === "all" ? "games of every rank" : `${ELOS[elo].label} games`);
