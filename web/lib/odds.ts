/**
 * A team's chances of winning before the game is played, from what is known when it starts: the ten champions, the lane
 * each one plays, and each player's ranked record. Not a trained model: a sum of weighted factors on the log-odds scale,
 * like lib/winChance.ts, with weights set by hand and kept modest, because matchmaking already builds near-even teams.
 * The factors stay visible so the reader can judge them.
 *
 * Factors, all from the side of the allies:
 * - champions: each champion's win rate in its role, pulled towards 50 % when it has few games;
 * - lanes: what the direct matchup adds or removes once both champions' own strength is counted;
 * - ranks: the gap between the two teams' average rank;
 * - form: each player's ranked win rate this season, pulled towards 50 % when they have few games;
 * - mastery: players new to their champion, and players with a lot of games on it;
 * - side: the blue side wins slightly more often.
 * A player hidden by streamer mode, unranked, or a champion without data simply adds nothing.
 */
export type OddsFactor = "champions" | "lanes" | "ranks" | "form" | "mastery" | "side";
export type OddsRank = { tier: string; rank: string; leaguePoints: number; wins: number; losses: number };
export type OddsPlayer = {
  /** Champion name, for the explanations. */
  name: string;
  /** The champion's win rate in this role over `games` high-elo games. */
  champ?: { winRate: number; games: number };
  /** Allies only: win rate of this champion against the enemy in the same role. */
  lane?: { winRate: number; games: number; foe: string };
  rank?: OddsRank | null;
  /** Mastery points on the champion; 0 when never played, undefined when unknown. */
  mastery?: number;
};
export type Odds = {
  chance: number;
  /** Log-odds each factor adds. Roughly 25 × this is the factor's share in percentage points. */
  parts: Record<OddsFactor, number>;
  /** How many of the ten players' ranks were known. */
  ranked: number;
  avgRank: { ally: number | null; enemy: number | null };
  avgForm: { ally: number | null; enemy: number | null };
  avgChamp: { ally: number | null; enemy: number | null };
  /** The lane matchups that weigh the most, best for the allies first. */
  lanes: { name: string; foe: string; winRate: number; games: number; z: number }[];
  /** Players on a champion they barely know, by side. */
  newTo: { ally: string[]; enemy: string[] };
};

export const WEIGHTS = { champions: 1, lanes: 0.7, ranks: 0.9, form: 0.35, side: 0.04 };
/** Games of prior belief at 50 %: a win rate over fewer games than this is mostly noise. */
const PRIOR = { champion: 300, lane: 100, form: 40 };
export const MIN_LANE_GAMES = 20;
/** Never claim more than this before the game has started. */
export const MAX_Z = 1.1;

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const shrink = (rate: number, games: number, prior: number, towards = 0.5) => (rate * games + towards * prior) / (games + prior);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

const TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"];
const DIVISIONS = ["IV", "III", "II", "I"];
/** A rank as one number: 400 per tier, 100 per division, plus the LP. Master and above share one ladder of LP. */
export function rankScore(r: OddsRank): number {
  const t = TIERS.indexOf(r.tier);
  return t < 0 ? 2800 + r.leaguePoints : 400 * t + 100 * Math.max(0, DIVISIONS.indexOf(r.rank)) + Math.min(100, r.leaguePoints);
}
/** The reverse, for display: tier, division, LP. */
export function rankFromScore(s: number): { tier: string; rank: string } {
  if (s >= 2800) return { tier: "MASTER", rank: "" };
  const x = Math.max(0, s);
  return { tier: TIERS[Math.floor(x / 400)], rank: DIVISIONS[Math.min(3, Math.floor((x % 400) / 100))] };
}

/** New to the champion costs; a lot of games on it helps a little. */
const masteryZ = (points: number | undefined) => (points === undefined ? 0 : points < 3000 ? -0.2 : points < 15000 ? -0.08 : points > 150000 ? 0.06 : 0);
export const NEW_TO_CHAMPION = 15000;

export function odds(allies: OddsPlayer[], enemies: OddsPlayer[], blueSide: boolean): Odds {
  const strength = (p: OddsPlayer) => (p.champ ? logit(shrink(p.champ.winRate, p.champ.games, PRIOR.champion)) : 0);
  const champions = allies.reduce((n, p) => n + strength(p), 0) - enemies.reduce((n, p) => n + strength(p), 0);

  // A matchup's win rate already holds both champions' own strength: only what it says beyond that counts here.
  const lanes = allies.flatMap((p, i) => {
    const foe = enemies[i];
    if (!p.lane || !foe || p.lane.games < MIN_LANE_GAMES) return [];
    const expected = strength(p) - strength(foe);
    const seen = shrink(p.lane.winRate, p.lane.games, PRIOR.lane, sigmoid(expected));
    return [{ name: p.name, foe: p.lane.foe, winRate: p.lane.winRate, games: p.lane.games, z: logit(seen) - expected }];
  });

  const scores = [allies, enemies].map((team) => team.flatMap((p) => (p.rank ? [rankScore(p.rank)] : [])));
  const [allyRank, enemyRank] = scores.map(mean);
  // With fewer than three known ranks on a side, the average says too little about the team.
  const ranks = allyRank !== null && enemyRank !== null && Math.min(scores[0].length, scores[1].length) >= 3 ? (allyRank - enemyRank) / 400 : 0;

  const season = (p: OddsPlayer) => (p.rank && p.rank.wins + p.rank.losses > 0 ? [shrink(p.rank.wins / (p.rank.wins + p.rank.losses), p.rank.wins + p.rank.losses, PRIOR.form)] : []);
  const forms = [allies, enemies].map((team) => team.flatMap(season));
  const form = forms[0].reduce((n, x) => n + logit(x), 0) - forms[1].reduce((n, x) => n + logit(x), 0);

  const mastery = allies.reduce((n, p) => n + masteryZ(p.mastery), 0) - enemies.reduce((n, p) => n + masteryZ(p.mastery), 0);

  const parts: Record<OddsFactor, number> = {
    champions: WEIGHTS.champions * champions,
    lanes: WEIGHTS.lanes * lanes.reduce((n, l) => n + l.z, 0),
    ranks: WEIGHTS.ranks * ranks,
    form: WEIGHTS.form * form,
    mastery,
    side: blueSide ? WEIGHTS.side : -WEIGHTS.side,
  };
  const z = Math.max(-MAX_Z, Math.min(MAX_Z, Object.values(parts).reduce((a, b) => a + b, 0)));
  const rate = (team: OddsPlayer[]) => mean(team.flatMap((p) => (p.champ ? [p.champ.winRate] : [])));
  const fresh = (team: OddsPlayer[]) => team.filter((p) => p.mastery !== undefined && p.mastery < NEW_TO_CHAMPION).map((p) => p.name);
  return {
    chance: sigmoid(z),
    parts,
    ranked: scores[0].length + scores[1].length,
    avgRank: { ally: allyRank, enemy: enemyRank },
    avgForm: { ally: mean(forms[0]), enemy: mean(forms[1]) },
    avgChamp: { ally: rate(allies), enemy: rate(enemies) },
    lanes: lanes.sort((a, b) => b.z - a.z),
    newTo: { ally: fresh(allies), enemy: fresh(enemies) },
  };
}
