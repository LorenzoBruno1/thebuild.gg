import type { Lang } from "./i18n";
import type { Match, MatchPlayer } from "./riot";

/** `score`: the game score shown, 0 to 100. `skill`: the older, tighter score the rank estimate is calibrated on. */
export type Rated = MatchPlayer & { score: number; skill: number; place: number; tag: string };

/**
 * How much each number counts in the score. Damage, gold, farm, objectives, vision and damage taken are read against what
 * the player's role usually brings (a support is not asked to deal a carry's damage or to farm, a top laner is not asked
 * to ward like a support, a jungler is expected on the dragons).
 */
const WEIGHTS = { kda: 0.2, kp: 0.12, dmg: 0.25, gold: 0.08, cs: 0.07, obj: 0.08, lane: 0.05, vision: 0.05, tank: 0.1 };
const SUPPORT: typeof WEIGHTS = { kda: 0.22, kp: 0.25, dmg: 0.12, gold: 0.04, cs: 0, obj: 0.04, lane: 0.03, vision: 0.25, tank: 0.05 };
/** Each role's usual share of its team's total, for the numbers read against the role (farm and objectives: measured on 59 solo games, December 2026). */
const ROLE_SHARE: Record<"dmg" | "gold" | "cs" | "obj" | "vision" | "tank", Record<string, number>> = {
  dmg: { TOP: 0.22, JUNGLE: 0.17, MIDDLE: 0.27, BOTTOM: 0.25, UTILITY: 0.09 },
  gold: { TOP: 0.21, JUNGLE: 0.2, MIDDLE: 0.22, BOTTOM: 0.23, UTILITY: 0.14 },
  cs: { TOP: 0.24, JUNGLE: 0.23, MIDDLE: 0.24, BOTTOM: 0.245, UTILITY: 0.05 },
  obj: { TOP: 0.19, JUNGLE: 0.39, MIDDLE: 0.17, BOTTOM: 0.2, UTILITY: 0.05 },
  vision: { TOP: 0.13, JUNGLE: 0.2, MIDDLE: 0.13, BOTTOM: 0.14, UTILITY: 0.4 },
  tank: { TOP: 0.27, JUNGLE: 0.26, MIDDLE: 0.17, BOTTOM: 0.14, UTILITY: 0.16 },
};
/**
 * Each role's usual KDA and kill participation (measured on 60 solo games, Gold, December 2026): a support's many assists
 * and a top laner's lonely lane are its role, not how well it played. The score reads both against them.
 */
const ROLE_KDA: Record<string, number> = { TOP: 2.4, JUNGLE: 3.4, MIDDLE: 2.8, BOTTOM: 3, UTILITY: 4.1 };
const ROLE_KP: Record<string, number> = { TOP: 0.37, JUNGLE: 0.47, MIDDLE: 0.43, BOTTOM: 0.45, UTILITY: 0.51 };
const SHARED = ["dmg", "gold", "cs", "obj", "vision", "tank"] as const;
type Shared = (typeof SHARED)[number];
/** The player's own amount of each number read as a team share. Farm counts lane and jungle; objectives are the damage dealt to towers and epic monsters. */
const amount = (p: MatchPlayer, k: Shared) =>
  k === "cs" ? (p.totalMinionsKilled ?? 0) + (p.neutralMinionsKilled ?? 0)
  : Number(p[({ dmg: "totalDamageDealtToChampions", gold: "goldEarned", obj: "damageDealtToObjectives", vision: "visionScore", tank: "totalDamageTaken" } as const)[k]] ?? 0);
const teamTotal = (ps: MatchPlayer[], p: MatchPlayer, k: Shared) => Math.max(1, ps.reduce((s, q) => s + (q.teamId === p.teamId ? amount(q, k) : 0), 0));
/**
 * The score shown, fitted on DPM.lol's scores of 39 players in four solo games (December 2026; mean gap 7 points, also on
 * each game left out of the fit, 17 before): an average game is 60, each standard deviation of the player's numbers is
 * worth 27 points, and the whole team gets the kill lead it built: 36 points per kill of lead a minute, capped at one a
 * minute (plus for the team ahead, minus for the team behind). The win itself adds nothing: in a close game, the losing
 * team that had more kills scored higher on DPM.
 */
const BASE = 60, SCALE = 27, LEAD = 36;
/** The rank estimate's score, as it was calibrated: 17 points per standard deviation, 3 for a win, minus 3 for a loss, around 50. */
const SKILL_SCALE = 17, SKILL_RESULT = 3;
const clamp = (lo: number, hi: number, x: number) => Math.min(hi, Math.max(lo, x));
/** The player's team kill lead, in kills a minute, capped at one either way. */
const leadOf = (ps: MatchPlayer[], p: MatchPlayer, minutes: number) => {
  const lead = ps.reduce((s, q) => s + (q.teamId === p.teamId ? q.kills : -q.kills), 0);
  return clamp(-1, 1, lead / Math.max(1, minutes));
};
const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

/**
 * Our game score, 0 to 100: each player's KDA, kill participation and lane phase, and their team share of damage, gold,
 * farm, objectives, vision and damage taken against their role's usual share, compared with the nine other players of the same game (how far above
 * or below the average), plus the team's kill lead. 60 is an average game. The best of the winners is
 * tagged MVP, the best of the losers ACE.
 */
/**
 * Each player's numbers as the score reads them, and the game's average and spread for each: what the score compares.
 * `byRole`: KDA and kill participation read against the role's usual (the score shown); without it, as they are (the
 * rank estimate's older score, calibrated that way).
 */
function gameStats(ps: MatchPlayer[], byRole = true) {
  const kills = (p: MatchPlayer) => Math.max(1, ps.reduce((s, q) => s + (q.teamId === p.teamId ? q.kills : 0), 0));
  const raw = ps.map((p) => {
    const role = ROLE_SHARE.dmg[p.teamPosition] ? p.teamPosition : "MIDDLE";
    const r: Record<ScoreKey, number> = {
      kda: Math.min(10, (p.kills + p.assists) / Math.max(1, p.deaths)) / (byRole ? ROLE_KDA[role] : 1),
      kp: (p.kills + p.assists) / kills(p) / (byRole ? ROLE_KP[role] : 1),
      // Riot's own flag: 1 when the player came out of the laning phase clearly ahead in gold and experience.
      lane: p.challenges?.laningPhaseGoldExpAdvantage ?? 0,
      dmg: 0, gold: 0, cs: 0, obj: 0, vision: 0, tank: 0,
    };
    // Share of the team's total against the role's usual share (1 = what the role usually brings), capped so one wild number cannot carry a game.
    for (const k of SHARED) r[k] = Math.min(2.5, amount(p, k) / teamTotal(ps, p, k) / ROLE_SHARE[k][role]);
    // A support does not farm: theirs reads as the usual share, so it neither counts for them nor blurs the others' comparison.
    if (role === "UTILITY") r.cs = 1;
    return r;
  });
  const keys = Object.keys(WEIGHTS) as ScoreKey[];
  const stat = Object.fromEntries(keys.map((k) => {
    const mean = raw.reduce((s, r) => s + r[k], 0) / raw.length;
    return [k, { mean, std: Math.sqrt(raw.reduce((s, r) => s + (r[k] - mean) ** 2, 0) / raw.length) }];
  })) as Record<ScoreKey, { mean: number; std: number }>;
  return { raw, keys, stat };
}
export type ScoreKey = keyof typeof WEIGHTS;
/** `share`: the player's share of the team total and `usual` the role's usual share, for the numbers read against the role. */
export type ScorePart = { key: ScoreKey; value: number; mean: number; weight: number; /** Points this number adds to (or takes from) the base. */ points: number; share?: number; usual?: number };
export const SCORE_BASE = BASE;

/**
 * How one player's score is made: 60, plus or minus each number's points, plus or minus the team's kill lead
 * (`lead`: its points, and `kills`, the team's kills minus the enemy's). `total` is that sum before it is kept within 0 and 100,
 * which gives `score`.
 */
export function scoreParts(ps: MatchPlayer[], puuid: string, minutes: number): { parts: ScorePart[]; lead: { points: number; kills: number }; total: number; score: number } | null {
  const i = ps.findIndex((p) => p.puuid === puuid);
  if (i < 0) return null;
  const { raw, keys, stat } = gameStats(ps);
  const p = ps[i], w = p.teamPosition === "UTILITY" ? SUPPORT : WEIGHTS;
  const role = ROLE_SHARE.dmg[p.teamPosition] ? p.teamPosition : "MIDDLE";
  const parts = keys.map((k) => {
    const part: ScorePart = { key: k, value: raw[i][k], mean: stat[k].mean, weight: w[k], points: stat[k].std ? (SCALE * w[k] * (raw[i][k] - stat[k].mean)) / stat[k].std : 0 };
    if (k !== "kda" && k !== "kp" && k !== "lane") { part.usual = ROLE_SHARE[k][role]; part.share = amount(p, k) / teamTotal(ps, p, k); }
    // KDA and kill participation are read against the role's usual: shown as they are, with the mark this role had to reach in this game.
    if (k === "kda" || k === "kp") { const n = (k === "kda" ? ROLE_KDA : ROLE_KP)[role]; part.value *= n; part.mean *= n; }
    return part;
  });
  const lead = LEAD * leadOf(ps, p, minutes);
  const kills = ps.reduce((s, q) => s + (q.teamId === p.teamId ? q.kills : -q.kills), 0);
  const total = BASE + parts.reduce((s, x) => s + x.points, 0) + lead;
  return { parts, lead: { points: lead, kills }, total, score: Math.round(clamp(0, 100, total)) };
}

/** `minutes`: the game's length, for the team's kill lead a minute. */
export function rate(ps: MatchPlayer[], minutes: number): Rated[] {
  const zOf = ({ raw, keys, stat }: ReturnType<typeof gameStats>) => ps.map((p, i) => {
    const w = p.teamPosition === "UTILITY" ? SUPPORT : WEIGHTS;
    return keys.reduce((s, k) => s + (stat[k].std ? (w[k] * (raw[i][k] - stat[k].mean)) / stat[k].std : 0), 0);
  });
  const z = zOf(gameStats(ps)), zSkill = zOf(gameStats(ps, false));
  // Before rounding and the 100 cap, so that two players at 100 still come out in order.
  const value = ps.map((p, i) => BASE + SCALE * z[i] + LEAD * leadOf(ps, p, minutes));
  const order = value.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  const best = (win: boolean) => order.find((i) => ps[i].win === win);
  return ps.map((p, i) => {
    const place = order.indexOf(i) + 1;
    return {
      ...p, score: Math.round(clamp(0, 100, value[i])), skill: Math.round(clamp(1, 99, 50 + SKILL_SCALE * zSkill[i] + (p.win ? SKILL_RESULT : -SKILL_RESULT))),
      place, tag: i === best(true) ? "MVP" : i === best(false) ? "ACE" : ordinal(place),
    };
  });
}

/** One finished game seen from one player. `teams`: the player's team, then the other one. */
export type Line = {
  id: string; queue: number; end: number; minutes: number; remake: boolean; win: boolean;
  me: Rated; foe?: Rated; teams: [Rated[], Rated[]]; objectives: [Record<string, number>, Record<string, number>];
  /** Champions each side banned (my team first), in pick order. Empty for modes without bans or games cached before we kept them. */
  bans: [number[], number[]];
  cs: number; kp: number;
};

const LANES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
export function lineOf(m: Match, puuid: string): Line | null {
  const ps = rate(m.info.participants, m.info.gameDuration / 60).sort((a, b) => LANES.indexOf(a.teamPosition) - LANES.indexOf(b.teamPosition));
  const me = ps.find((p) => p.puuid === puuid);
  if (!me) return null;
  const mine = ps.filter((p) => p.teamId === me.teamId), theirs = ps.filter((p) => p.teamId !== me.teamId);
  const teamKills = mine.reduce((n, p) => n + p.kills, 0);
  const taken = (mineSide: boolean) => {
    const t = m.info.teams?.find((t) => (t.teamId === me.teamId) === mineSide);
    return Object.fromEntries(Object.entries(t?.objectives ?? {}).map(([k, v]) => [k, v.kills]));
  };
  const banned = (mineSide: boolean) =>
    [...(m.info.teams?.find((t) => (t.teamId === me.teamId) === mineSide)?.bans ?? [])].sort((a, b) => a.pickTurn - b.pickTurn).map((b) => b.championId).filter((id) => id > 0);
  return {
    id: m.metadata.matchId, queue: m.info.queueId, me, win: me.win,
    end: m.info.gameEndTimestamp ?? m.info.gameCreation + m.info.gameDuration * 1000,
    minutes: m.info.gameDuration / 60,
    remake: me.gameEndedInEarlySurrender || m.info.gameDuration < 300,
    foe: me.teamPosition ? theirs.find((p) => p.teamPosition === me.teamPosition) : undefined,
    teams: [mine, theirs], objectives: [taken(true), taken(false)], bans: [banned(true), banned(false)],
    cs: me.totalMinionsKilled + me.neutralMinionsKilled,
    kp: teamKills ? (me.kills + me.assists) / teamKills : 0,
  };
}

export type Tally = { games: number; wins: number; k: number; d: number; a: number; cs: number; minutes: number };
const add = (t: Tally, l: Line) => {
  t.games++; t.wins += +l.win; t.k += l.me.kills; t.d += l.me.deaths; t.a += l.me.assists; t.cs += l.cs; t.minutes += l.minutes;
};
const zero = (): Tally => ({ games: 0, wins: 0, k: 0, d: 0, a: 0, cs: 0, minutes: 0 });
export const kda = (t: { k: number; d: number; a: number }) => (t.k + t.a) / Math.max(1, t.d);

/** Totals over the games, and per champion (most played first). Remakes count for nothing. */
export function summarize(lines: Line[]) {
  const all = zero(), champs = new Map<number, Tally>();
  for (const l of lines) {
    if (l.remake) continue;
    add(all, l);
    if (!champs.has(l.me.championId)) champs.set(l.me.championId, zero());
    add(champs.get(l.me.championId)!, l);
  }
  return { all, champs: [...champs].map(([championId, t]) => ({ championId, ...t })).sort((a, b) => b.games - a.games || b.wins - a.wins) };
}

/** "30 min ago", or "il y a 30 min" in French. */
export function ago(ms: number, now: number, lang: Lang = "en") {
  const m = Math.max(1, Math.round((now - ms) / 60_000));
  const span = m < 60 ? `${m} min` : m < 60 * 24 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} ${lang === "fr" ? "j" : "d"}`;
  return lang === "fr" ? `il y a ${span}` : `${span} ago`;
}

// BENCH:START (generated from the measured games; do not edit by hand)
/**
 * What each rank looks like, per role: for every number that tells ranks apart for that role, its usual value at the
 * bottom of the ladder, what one tier adds, and how much it varies from one game to the next. Measured on 478 ranked
 * solo games taken evenly from Iron to Challenger (EUW, December 2026). A number is kept for a role only when it
 * really moves with rank for that role: farm for laners, vision and wards for supports; KDA does not (it averages the
 * same at every rank, each kill being someone's death), so it counts through the game score instead.
 */
const BENCH: Record<string, Partial<Record<BenchKey, [base: number, perTier: number, spread: number]>>> = {
  TOP: { csm: [5.962, 0.204, 1.35], wkm: [0.1551, 0.0546, 0.476] },
  JUNGLE: { csm: [5.815, 0.179, 1.22], wkm: [0.4568, 0.134, 0.915], cwm: [0.06458, 0.0763, 0.624], lvl: [4.92, 0.0817, 0.683] },
  MIDDLE: { csm: [5.531, 0.264, 1.2], wkm: [0.2382, 0.0746, 0.595] },
  BOTTOM: { csm: [5.962, 0.267, 1.18], wkm: [0.2633, 0.11, 0.704], lvl: [4.711, 0.0692, 0.549] },
  UTILITY: { vism: [1.708, 0.155, 0.681], wkm: [1.171, 0.204, 1.18], cwm: [0.5065, 0.374, 1.53], kp: [0.4627, 0.0145, 0.129] },
};
// BENCH:END
const RANK_TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"], RANK_DIVS = ["IV", "III", "II", "I"];
/** Ladder points (100 per division, 400 per tier, as in lib/lp) one score point is worth: 25 points above an average game read one tier up. */
const RANK_STEP = 16;
/** Where Grandmaster and Challenger start on the ladder (Master starts at 2800): about 600 and 1100 LP. */
const GM_AT = 3400, CHALL_AT = 3900;
export type Deserved = { /** On the ladder of lib/lp. */ v: number; tier: string; division: string };
/** A ladder value as a tier and division, apex tiers included. */
export function rankOf(v: number): Deserved {
  const x = Math.max(0, Math.round(v));
  if (x >= 2800) return { v: x, tier: x >= CHALL_AT ? "CHALLENGER" : x >= GM_AT ? "GRANDMASTER" : "MASTER", division: "" };
  return { v: x, tier: RANK_TIERS[Math.floor(x / 400)], division: RANK_DIVS[Math.floor((x % 400) / 100)] };
}
type BenchKey = "csm" | "goldm" | "dmgm" | "vism" | "wkm" | "cwm" | "lvl" | "hsm" | "objm" | "kp" | "deathm";
/** A player's own value for each benchmark number: per minute, or per ten minutes where the count is small. */
const BENCH_VALUE: Record<BenchKey, (p: MatchPlayer, minutes: number, kp: number) => number> = {
  csm: (p, m) => ((p.totalMinionsKilled ?? 0) + (p.neutralMinionsKilled ?? 0)) / m,
  goldm: (p, m) => p.goldEarned / m,
  dmgm: (p, m) => p.totalDamageDealtToChampions / m,
  vism: (p, m) => p.visionScore / m,
  wkm: (p, m) => ((p.wardsKilled ?? 0) / m) * 10,
  cwm: (p, m) => ((p.visionWardsBoughtInGame ?? 0) / m) * 10,
  lvl: (p, m) => (p.champLevel / m) * 10,
  hsm: (p, m) => ((p.totalHealsOnTeammates ?? 0) + (p.totalDamageShieldedOnTeammates ?? 0)) / m,
  objm: (p, m) => (p.damageDealtToObjectives ?? 0) / m,
  kp: (_p, _m, kp) => kp,
  deathm: (p, m) => (p.deaths / m) * 10,
};
/**
 * How far one game's numbers may pull the estimate away from the game's level, in tiers: the wider, the more the
 * numbers are believed. And how much of their combined weight is kept: farm, gold and level rise together, so counting
 * each in full would count the same lead several times.
 */
const PRIOR_TIERS = 1.5, SHARED_WEIGHT = 0.5;
/** No single number counts for more than this many game-to-game spreads away from the game's level: one freak value does not decide a rank. */
const MAX_SPREADS = 3;

/**
 * The rank the player's own numbers look like, on the ladder: starts from the game's level and moves toward the rank
 * whose usual numbers (for this role) match the player's, each number weighing as much as it tells ranks apart.
 * Statistically: the mean of a normal prior centred on the game's level, updated by each number's benchmark line.
 */
export function statLevel(p: MatchPlayer, minutes: number, kp: number, base: number): number {
  const bench = BENCH[p.teamPosition];
  if (!bench || minutes < 5) return base;
  const t0 = base / 400, prior = 1 / PRIOR_TIERS ** 2;
  let pull = 0, weight = 0;
  for (const k of Object.keys(bench) as BenchKey[]) {
    const [a, b, sd] = bench[k]!;
    const usual = a + b * t0, x = Math.max(usual - MAX_SPREADS * sd, Math.min(usual + MAX_SPREADS * sd, BENCH_VALUE[k](p, minutes, kp)));
    pull += (b * (x - usual)) / sd ** 2;
    weight += b ** 2 / sd ** 2;
  }
  return (t0 + (SHARED_WEIGHT * pull) / (prior + SHARED_WEIGHT * weight)) * 400;
}

/** How much of a below-average score's distance from 50 is counted: the estimate leans to the player's side. */
const BAD_GAME = 0.75;
/** From how many other recent games a run of strong games is fully believed. */
const FORM_GAMES = 10;
/**
 * The bonus of a run, in score points: how far above an average game the player's other recent games sit on
 * average (`others`: their `scoreGap`), believed in full from ten games. One 20-0 can be a player two tiers above; ten in a row is a smurf.
 * Only ever a bonus: a bad run does not lower a good game.
 */
export const form = (others: number[]) =>
  others.length ? Math.max(0, others.reduce((a, b) => a + b, 0) / others.length) * Math.min(1, others.length / FORM_GAMES) : 0;

/**
 * The rank estimate's score (`skill`) each role averages (measured on the same games as the benchmarks): supports score higher than top
 * and mid laners on average, whatever the rank. The rank estimate reads a score against its role's average, so that
 * playing support does not read as playing above one's rank.
 */
const ROLE_SCORE: Record<string, number> = { TOP: 47, JUNGLE: 51.5, MIDDLE: 47, BOTTOM: 50, UTILITY: 56 };
/** How far above (or below) an average game of their role a player's game sits, in points of the rank estimate's own score (`skill`). */
export const scoreGap = (p: { skill: number; teamPosition: string }) => p.skill - (ROLE_SCORE[p.teamPosition] ?? 50);

/**
 * The rank a player played like in one game. Three parts, added on the ladder:
 *  - the game's level (`base`: the other players' average rank, or the player's own when that is not known), moved
 *    toward the rank the player's own numbers look like for their role (`statLevel`);
 *  - how they did against the nine others: the game score's distance from their role's average, 25 points for one tier, so two tiers
 *    at most for a perfect game (a bad game costs three quarters of that: the estimate is meant to be kind);
 *  - the run: the same again, for as much as the other recent games (`others`, their `scoreGap`) were strong too.
 */
export function deserved(g: { me: Rated; minutes: number; kp: number }, base: number, others: number[] = []): Deserved {
  const gap = scoreGap(g.me);
  const v = statLevel(g.me, g.minutes, g.kp, base) + ((gap < 0 ? gap * BAD_GAME : gap) + form(others)) * RANK_STEP;
  return rankOf(Math.min(CHALL_AT + 400, v));
}
/** The level played over several games: the average of each game's deserved rank. Null without any. */
export const deservedOver = (vs: number[]): Deserved | null => (vs.length ? rankOf(vs.reduce((a, b) => a + b, 0) / vs.length) : null);
