"use client";
import { useState } from "react";
import { SlidePill } from "@/components/SlidePill";
import { TierMark, TIER_MARK } from "@/components/TierMark";
import type { Lang } from "@/lib/i18n";
import IRON from "@/data/benchmarks/IRON.json";
import BRONZE from "@/data/benchmarks/BRONZE.json";
import SILVER from "@/data/benchmarks/SILVER.json";
import GOLD from "@/data/benchmarks/GOLD.json";
import PLATINUM from "@/data/benchmarks/PLATINUM.json";
import EMERALD from "@/data/benchmarks/EMERALD.json";
import DIAMOND from "@/data/benchmarks/DIAMOND.json";

/**
 * The whole account read at once: the player's last ranked solo games against the players of a rank at the same
 * position (data/benchmarks: the 5th to 95th percentiles of each stat, per minute, per rank and position), or the
 * recent half of those games against the older half. Every number is a percentile: 50 is the usual player of the
 * rank compared with, 80 does better than 80 % of their games.
 */

/** One game of the player, as the analysis reads it: totals for the game (kill participation and lane as they are). */
export type AnalysisGame = {
  id: string; end: number; win: boolean; role: string; minutes: number; k: number; d: number; a: number; score: number;
  dmg: number; gold: number; cs: number; vision: number; wards: number; control: number; towers: number; heal: number; cc: number;
  /** Kill participation, 0 to 1. */ kp: number;
};

type Bench = { roles: Record<string, Record<string, number[]>> };
const TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"] as const;
type Tier = (typeof TIERS)[number];
const BENCH = { IRON, BRONZE, SILVER, GOLD, PLATINUM, EMERALD, DIAMOND } as unknown as Record<Tier, Bench>;
const STEPS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95];

type Key = "dmg" | "kp" | "cc" | "deaths" | "cs" | "gold" | "vision" | "wards" | "control" | "towers" | "heal";
/** How each stat is shown: per minute, per game, or as a share; `low`: fewer is better. */
const STAT: Record<Key, { unit: "min" | "game" | "pct"; low?: boolean; k?: boolean; digits?: number }> = {
  dmg: { unit: "min" }, kp: { unit: "pct" }, cc: { unit: "game", digits: 0 }, deaths: { unit: "game", low: true, digits: 1 },
  cs: { unit: "min", digits: 1 }, gold: { unit: "min" }, vision: { unit: "min", digits: 2 }, wards: { unit: "game", digits: 1 },
  control: { unit: "game", digits: 1 }, towers: { unit: "game", k: true, digits: 1 }, heal: { unit: "game", k: true, digits: 1 },
};
const FAMILIES: { key: string; stats: Key[]; support?: boolean }[] = [
  { key: "fight", stats: ["dmg", "kp", "cc"] },
  { key: "survive", stats: ["deaths"] },
  { key: "farm", stats: ["cs", "gold"] },
  { key: "vision", stats: ["vision", "wards", "control"] },
  { key: "objectives", stats: ["towers"] },
  { key: "support", stats: ["heal"], support: true },
];

const TXT = {
  en: {
    title: "Account analysis", games: (n: number) => `${n} games`, solo: "ranked solo", wins: "wins",
    vsRank: "Against a rank", progress: "My progress", compare: "Compared with",
    overall: "Overall", looksLike: "Your numbers look like a", recentVsOld: (n: number) => `Your last ${n} games against the ${n} before`,
    before: "Before", now: "Now", strong: "Strength", work: "To work on", you: "You", usual: (tier: string) => `${tier}, usual`,
    beats: (n: number, tier: string) => `On average better than ${n}% of ${tier} players at the same position`,
    perMin: "/min", perGame: "per game", sec: "s", none: "No ranked solo game to read yet.", down: "Riot is not answering right now, so your games cannot be read. Reload in a minute.",
    missing: (n: number) => `${n} more games could not be read yet: Riot limits how fast we read. Reload in a minute to add them.`,
    fam: { fight: "Fighting", survive: "Survival", farm: "Farm and gold", vision: "Vision", objectives: "Objectives", support: "Support" } as Record<string, string>,
    stat: { dmg: "Damage to champions", kp: "Kill participation", cc: "Crowd control", deaths: "Deaths", cs: "Farm", gold: "Gold", vision: "Vision score", wards: "Wards placed", control: "Control wards", towers: "Damage to towers", heal: "Heals and shields" } as Record<Key, string>,
    tier: { IRON: "Iron", BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", PLATINUM: "Platinum", EMERALD: "Emerald", DIAMOND: "Diamond" } as Record<Tier, string>,
    above: "Diamond or above", below: "Iron or below",
    same: "About the same at every rank", noRank: "Doesn't tell ranks apart at this position",
  },
  fr: {
    title: "Analyse du compte", games: (n: number) => `${n} parties`, solo: "classé solo", wins: "de victoires",
    vsRank: "Face à un rang", progress: "Ma progression", compare: "Comparer à",
    overall: "Note globale", looksLike: "Tes chiffres ressemblent à ceux d'un joueur", recentVsOld: (n: number) => `Tes ${n} dernières parties face aux ${n} d'avant`,
    before: "Avant", now: "Maintenant", strong: "Point fort", work: "À travailler", you: "Toi", usual: (tier: string) => `${tier}, en général`,
    beats: (n: number, tier: string) => `En moyenne, mieux que ${n} % des joueurs ${tier} au même poste`,
    perMin: "/min", perGame: "par partie", sec: "s", none: "Pas encore de partie classée solo à lire.", down: "Riot ne répond pas pour l'instant : tes parties ne peuvent pas être lues. Recharge dans une minute.",
    missing: (n: number) => `${n} parties n'ont pas encore pu être lues : Riot limite la vitesse de lecture. Recharge dans une minute pour les ajouter.`,
    fam: { fight: "Combat", survive: "Survie", farm: "Farm et or", vision: "Vision", objectives: "Objectifs", support: "Soutien" } as Record<string, string>,
    stat: { dmg: "Dégâts aux champions", kp: "Participation aux kills", cc: "Contrôle des ennemis", deaths: "Morts", cs: "Farm", gold: "Or", vision: "Score de vision", wards: "Balises posées", control: "Balises de contrôle", towers: "Dégâts aux tours", heal: "Soins et boucliers" } as Record<Key, string>,
    tier: { IRON: "Fer", BRONZE: "Bronze", SILVER: "Argent", GOLD: "Or", PLATINUM: "Platine", EMERALD: "Émeraude", DIAMOND: "Diamant" } as Record<Tier, string>,
    above: "Diamant ou plus", below: "Fer ou moins",
    same: "Pareil à tous les rangs", noRank: "Ne départage pas les rangs à ce poste",
  },
};

/** Where `x` falls among a rank's percentiles (5th to 95th), 0 to 100; a value shared by several percentiles takes their middle. */
function percentile(q: number[], x: number) {
  const same = STEPS.filter((_, i) => q[i] === x);
  if (same.length) return (same[0] + same[same.length - 1]) / 2;
  if (x < q[0]) return q[0] > 0 ? Math.max(0, (5 * x) / q[0]) : 0;
  if (x > q[18]) return Math.min(100, 95 + (5 * (x - q[18])) / Math.max(1e-9, 2 * (q[18] - q[16])));
  for (let i = 0; i < 18; i++) if (x <= q[i + 1]) return STEPS[i] + (5 * (x - q[i])) / Math.max(1e-9, q[i + 1] - q[i]);
  return 50;
}
/**
 * How far a stat moves from Iron to Diamond at a position, in Gold's spread (its 25th to 75th percentile). Only a
 * stat that rises by 0.15 or more tells ranks apart there and counts in the scores: a support's damage, farm or tower
 * damage fall as the rank rises (they say which champions are played, not how well), a top laner's damage or anyone's
 * crowd control hardly move. Deaths count everywhere, fewer being better, though they are about the same at every rank.
 */
const TREND = (role: string, k: Key) => {
  const g = BENCH.GOLD.roles[role]?.[k], lo = BENCH.IRON.roles[role]?.[k], hi = BENCH.DIAMOND.roles[role]?.[k];
  if (!g || !lo || !hi) return 0;
  const spread = g[14] - g[4] > 0 ? g[14] - g[4] : g[16] - g[2];
  return spread > 0 ? (hi[9] - lo[9]) / spread : 0;
};
const counts = (role: string, k: Key) => k === "deaths" || TREND(role, k) >= 0.15;
const perMinute = (g: AnalysisGame, k: Key) => (k === "kp" ? g.kp : k === "deaths" ? g.d / g.minutes : g[k] / g.minutes);
const benchOf = (tier: Tier, g: AnalysisGame, k: Key) => BENCH[tier].roles[g.role]?.[k];
/** A stat's score over some games: the mean of each game's percentile among the rank's players at that game's position (where the stat counts). */
function statScore(games: AnalysisGame[], tier: Tier, k: Key) {
  const ps = games.flatMap((g) => { const q = counts(g.role, k) && benchOf(tier, g, k); return q ? [percentile(q, perMinute(g, k))] : []; });
  if (!ps.length) return null;
  const p = ps.reduce((a, b) => a + b, 0) / ps.length;
  return STAT[k].low ? 100 - p : p;
}
/**
 * A stat over some games, in the unit shown: per minute over all their minutes, a mean per game, or the mean share.
 * `rate` replaces the player's own per-minute rate (by a rank's median at each game's position, say).
 */
function shown(games: AnalysisGame[], k: Key, rate?: (g: AnalysisGame) => number | undefined) {
  const per = (g: AnalysisGame) => (rate ? rate(g) ?? 0 : perMinute(g, k));
  const unit = STAT[k].unit;
  if (unit === "pct") return mean(games.map(per));
  if (unit === "min") return games.reduce((a, g) => a + per(g) * g.minutes, 0) / Math.max(1, games.reduce((a, g) => a + g.minutes, 0));
  return mean(games.map((g) => per(g) * g.minutes));
}
const mean = (xs: (number | undefined)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
/** The rank's usual value (its median, at each game's position) in the unit shown. */
const usualOf = (games: AnalysisGame[], tier: Tier, k: Key) => shown(games, k, (g) => benchOf(tier, g, k)?.[9]);

/** The stats that count for these games: those that tell ranks apart at the position of at least half of them. */
const countedFor = (games: AnalysisGame[]) => (Object.keys(STAT) as Key[]).filter((k) => games.filter((g) => counts(g.role, k)).length * 2 >= games.length);

type Read = { overall: number; fam: { key: string; score: number }[]; stats: Partial<Record<Key, number>> };
/** Scores against a rank: per counted stat, per family that has one (its stats' mean), and overall (the families' mean). */
function readAt(games: AnalysisGame[], tier: Tier, keys: Key[], withSupport: boolean): Read {
  const stats: Partial<Record<Key, number>> = {};
  for (const k of keys) { const s = statScore(games, tier, k); if (s != null) stats[k] = s; }
  const fam = FAMILIES.filter((f) => (withSupport || !f.support) && f.stats.some((k) => stats[k] != null))
    .map((f) => ({ key: f.key, score: mean(f.stats.map((k) => stats[k])) }));
  return { overall: mean(fam.map((f) => f.score)), fam, stats };
}
/** Where a value sits among the tiers' usual values (climbing from Iron to Diamond), 0 (Iron) to 1 (Diamond); at the nearer end when beyond them. */
function ladderPos(medians: number[], x: number) {
  const n = medians.length - 1;
  for (let i = 0; i < n; i++) {
    const a = medians[i], b = medians[i + 1];
    if ((x - a) * (x - b) <= 0 && a !== b) return (i + (x - a) / (b - a)) / n;
  }
  return Math.abs(x - medians[n]) < Math.abs(x - medians[0]) ? 1 : 0;
}
/** The games where a stat rises with the rank: the frise and the rank estimate read only those. */
const risingGames = (games: AnalysisGame[], k: Key) => games.filter((g) => k !== "deaths" && counts(g.role, k));
/** The stats drawn on a frise: those that rise with the rank in at least half the games. */
const ladderKeys = (games: AnalysisGame[]) => (Object.keys(STAT) as Key[]).filter((k) => risingGames(games, k).length * 2 >= games.length);
const mediansOf = (games: AnalysisGame[], k: Key) => TIERS.map((x) => usualOf(risingGames(games, k), x, k));

/**
 * The rank whose players these numbers match: the mean of the player's places on the frises (one per stat that rises
 * with the rank), the highest and the lowest set aside when there are four or more, so a single stat far off (a
 * support's heals on enchanters, say) does not carry it, and the estimate does not jump from one half of the games to the other. A tier's usual
 * player sits in its middle (division II); the place moves through the divisions from there. `all`: the games that set
 * the frises (the same for both halves in the progress view).
 */
function looksLike(games: AnalysisGame[], all: AnalysisGame[]): { tier: Tier; division: string } | "above" | "below" | null {
  const ps = ladderKeys(all).map((k) => ladderPos(mediansOf(all, k), shown(risingGames(games, k), k)) * (TIERS.length - 1)).sort((a, b) => a - b);
  if (!ps.length) return null;
  const mid = ps.length >= 4 ? ps.slice(1, -1) : ps;
  const m = mid.reduce((a, b) => a + b, 0) / mid.length;
  const v = m * 400 + 200;
  if (v >= (TIERS.length - 1) * 400 + 400) return "above";
  if (m <= 0) return "below";
  const t = Math.min(TIERS.length - 1, Math.floor(v / 400));
  return { tier: TIERS[t], division: ["IV", "III", "II", "I"][Math.min(3, Math.floor((v - t * 400) / 100))] };
}

const tone = (s: number) => (s >= 60 ? "is-good" : s < 40 ? "is-low" : "");

export function AccountAnalysis({ games, missing = 0, down = false, tier, lang }: { games: AnalysisGame[]; /** Games Riot refused this time (rate limit): read on the next visit. */ missing?: number;
  /** Riot refused even the list of games (key expired, rate limit): say so, not "no game". */ down?: boolean; /** The player's solo tier, for the default comparison. */ tier: string | null; lang: Lang }) {
  const t = TXT[lang === "fr" ? "fr" : "en"];
  const fr = lang === "fr";
  const [count, setCount] = useState(Math.min(50, games.length) > 20 ? 50 : 20);
  const [mode, setMode] = useState<"rank" | "progress">("rank");
  const start = (TIERS as readonly string[]).includes(tier ?? "") ? (tier as Tier) : tier && ["MASTER", "GRANDMASTER", "CHALLENGER"].includes(tier) ? "DIAMOND" : "GOLD";
  const [vs, setVs] = useState<Tier>(start);
  const list = games.slice(0, count);
  const half = Math.floor(list.length / 2);
  const recent = list.slice(0, half), older = list.slice(half);
  const withSupport = list.filter((g) => g.role === "UTILITY").length >= list.length * 0.3;

  // A few thousand look-ups at most: no need to keep them between renders. The same stats count for every part of the games.
  const keys = countedFor(list), ladders = ladderKeys(list);
  const read = readAt(list, vs, keys, withSupport), readNew = readAt(recent, vs, keys, withSupport), readOld = readAt(older, vs, keys, withSupport);
  const like = looksLike(list, list), likeNew = looksLike(recent, list), likeOld = looksLike(older, list);

  if (!games.length) return <section className="aa glass rounded-lg ring-1 ring-white/[0.08]"><p className="aa-empty">{down || missing > 0 ? t.down : t.none}</p></section>;

  const nf = (x: number, digits = 0) => x.toLocaleString(fr ? "fr-FR" : "en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const fmt = (k: Key, v: number) => {
    const s = STAT[k];
    if (s.unit === "pct") return `${nf(v * 100)}${fr ? " %" : "%"}`;
    if (s.k) return `${nf(v / 1000, s.digits ?? 1)}k`;
    if (k === "cc") return `${nf(v)} ${t.sec}`;
    return nf(v, s.digits ?? 0);
  };
  const unitOf = (k: Key) => (STAT[k].unit === "min" ? t.perMin : STAT[k].unit === "game" ? t.perGame : "");
  const wins = list.filter((g) => g.win).length;
  const kda = (list.reduce((a, g) => a + g.k + g.a, 0)) / Math.max(1, list.reduce((a, g) => a + g.d, 0));
  const fams = mode === "rank" ? read.fam : readNew.fam;
  const best = fams.length > 2 ? [...fams].sort((a, b) => b.score - a.score)[0]?.key : null;
  const worst = fams.length > 2 ? [...fams].sort((a, b) => a.score - b.score)[0]?.key : null;
  const rankLabel = (r: ReturnType<typeof looksLike>) => (!r ? "–" : r === "above" ? t.above : r === "below" ? t.below : `${t.tier[r.tier]} ${r.division}`);
  const rankTier = (r: ReturnType<typeof looksLike>) => (!r || r === "below" ? "IRON" : r === "above" ? "DIAMOND" : r.tier);

  return (
    <section className="aa glass rounded-lg ring-1 ring-white/[0.08]">
      <header className="aa-bar">
        <div className="min-w-0">
          <h2 className="aa-title">{t.title}</h2>
          <p className="aa-sub">
            {t.games(list.length)} {t.solo} · <b className={wins * 2 >= list.length ? "text-ally" : "text-enemy"}>{nf((100 * wins) / Math.max(1, list.length))}{fr ? " %" : "%"}</b> {t.wins} · <b>{nf(kda, 2)}</b> KDA
          </p>
          {missing > 0 && <p className="aa-missing">{t.missing(missing)}</p>}
        </div>
        <div className="aa-controls">
          <div className="aa-seg" role="group">
            {[20, 50].map((n) => (
              <button key={n} type="button" aria-pressed={count === n} disabled={n > 20 && games.length <= 20} onClick={() => setCount(n)}>{t.games(Math.min(n, games.length))}</button>
            ))}
            <SlidePill kind="fill" />
          </div>
          <div className="aa-seg" role="group">
            <button type="button" aria-pressed={mode === "rank"} onClick={() => setMode("rank")}>{t.vsRank}</button>
            <button type="button" aria-pressed={mode === "progress"} onClick={() => setMode("progress")}>{t.progress}</button>
            <SlidePill kind="fill" />
          </div>
        </div>
      </header>

      {/* The rank compared with: each tier's crest, the chosen one lit in its colour. */}
      <div className="aa-tiers" role="group" aria-label={t.compare}>
        <span className="aa-cap">{t.compare}</span>
        {TIERS.map((x) => (
          <button key={x} type="button" aria-pressed={vs === x} onClick={() => setVs(x)} style={{ "--tc": TIER_MARK[x.toLowerCase()] } as React.CSSProperties}>
            <TierMark tier={x} size={14} />{t.tier[x]}
          </button>
        ))}
      </div>

      <div className="aa-hero">
        <div className="aa-main">
          <div className={`aa-ring ${tone(mode === "rank" ? read.overall : readNew.overall)}`}>
            <svg aria-hidden viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" className="aa-ring-bg" />
              <circle cx="60" cy="60" r="52" pathLength="100" className="aa-ring-fg" strokeDasharray={`${Math.max(1, Math.round(mode === "rank" ? read.overall : readNew.overall))} 100`} />
            </svg>
            <b>{nf(mode === "rank" ? read.overall : readNew.overall)}</b>
            <span>{t.overall}</span>
          </div>
          {mode === "rank" ? (
            <div className="aa-like" style={{ "--tc": TIER_MARK[rankTier(like).toLowerCase()] } as React.CSSProperties}>
              <p className="aa-cap">{t.looksLike}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <p className="aa-like-rank"><img src={`/dd/rank/${rankTier(like).toLowerCase()}.webp`} alt="" />{rankLabel(like)}</p>
              <p className="aa-note">{t.beats(Math.round(read.overall), t.tier[vs])}</p>
            </div>
          ) : (
            <div className="aa-like">
              <p className="aa-cap">{t.recentVsOld(recent.length)}</p>
              <p className="aa-prog">
                <span><small>{t.before}</small><b>{nf(readOld.overall)}</b><em>{rankLabel(likeOld)}</em></span>
                <i aria-hidden>→</i>
                <span className={readNew.overall >= readOld.overall ? "is-up" : "is-down"}><small>{t.now}</small><b>{nf(readNew.overall)}</b><em>{rankLabel(likeNew)}</em></span>
              </p>
            </div>
          )}
        </div>

        {/* One tile per family: its score on a bar from 0 to 100, the compared rank's usual player at 50. */}
        <ul className="aa-fams" data-n={fams.length}>
          {fams.map((f) => {
            const old = readOld.fam.find((x) => x.key === f.key)?.score ?? 0;
            const tag = f.key === best ? t.strong : f.key === worst ? t.work : null;
            return (
              <li key={f.key} className={`${tone(f.score)}${f.key === best ? " is-best" : f.key === worst ? " is-worst" : ""}`}>
                <p className="aa-fam-name">{t.fam[f.key]}{tag && <span>{tag}</span>}</p>
                <p className="aa-fam-score"><b>{nf(f.score)}</b>{mode === "progress" && <em className={f.score >= old ? "is-up" : "is-down"}>{f.score >= old ? "+" : "−"}{nf(Math.abs(f.score - old))}</em>}</p>
                <span className="aa-bar-line"><i style={{ width: `${Math.max(2, Math.min(100, f.score))}%` }} />{mode === "progress" && <u style={{ left: `${Math.min(100, old)}%` }} />}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Every stat: the player's value, the rank's usual one (or the older games'), and where it sits from Iron to Diamond. */}
      <div className="aa-detail">
        <div className="aa-cols" aria-hidden>
          <span />
          <span>{t.you}</span>
          <span>{mode === "rank" ? t.usual(t.tier[vs]) : t.before}</span>
          <span className="aa-ladder-head">{TIERS.map((x, i) => <TierMark key={x} tier={x} size={12} style={{ position: "absolute", top: 0, left: `${(i / (TIERS.length - 1)) * 100}%`, transform: "translateX(-50%)" }} />)}</span>
          <span>Score</span>
        </div>
        {FAMILIES.filter((f) => withSupport || !f.support).map((f) => (
          <div key={f.key} className="aa-group">
            <p className="aa-group-name">{t.fam[f.key]}</p>
            {f.stats.map((k) => {
              const mine = shown(mode === "rank" ? list : recent, k);
              const other = mode === "rank" ? usualOf(list, vs, k) : shown(older, k);
              const score = (mode === "rank" ? read : readNew).stats[k];
              const counted = keys.includes(k);
              const up = STAT[k].low ? mine <= other : mine >= other;
              // The frise reads only the games where the stat rises with the rank, so its ticks climb from Iron to Diamond.
              const ladder = counted && ladders.includes(k);
              const at = (gs: AnalysisGame[]) => shown(risingGames(gs, k), k);
              return (
                <div key={k} className={`aa-row${counted ? "" : " is-flat"}`}>
                  <p className="aa-name">{t.stat[k]}<span>{unitOf(k)}</span></p>
                  <b className="aa-val">{fmt(k, mine)}{counted && <i className={up ? "is-up" : "is-down"} aria-hidden>{up ? "▲" : "▼"}</i>}</b>
                  <span className="aa-usual">{fmt(k, other)}</span>
                  {ladder
                    ? <Ladder medians={mediansOf(list, k)} at={at(mode === "rank" ? list : recent)} before={mode === "progress" ? at(older) : undefined} />
                    : <span className="aa-flat">{counted ? t.same : t.noRank}</span>}
                  <b className={`aa-score ${score != null ? tone(score) : ""}`}>{score != null ? nf(score) : "–"}</b>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * A stat on a line from Iron to Diamond: one tick per tier at its usual value, the player's dot placed between the
 * ticks where their value falls (at the nearer end when beyond them). `before`: the older games' value, a hollow dot.
 */
function Ladder({ medians, at, before }: { medians: number[]; at: number; before?: number }) {
  const pos = (x: number) => ladderPos(medians, x) * 100;
  return (
    <span className="aa-ladder" aria-hidden>
      {medians.map((_, i) => <i key={i} style={{ left: `${(i / (medians.length - 1)) * 100}%`, "--tc": TIER_MARK[TIERS[i].toLowerCase()] } as React.CSSProperties} />)}
      {before != null && <u style={{ left: `${pos(before)}%` }} />}
      <b style={{ left: `${pos(at)}%` }} />
    </span>
  );
}
