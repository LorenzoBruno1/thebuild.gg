import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_Z, odds, rankFromScore, rankScore, type OddsPlayer, type OddsRank } from "./odds.ts";

const rank = (tier: string, div: string, lp: number, wins = 50, losses = 50): OddsRank => ({ tier, rank: div, leaguePoints: lp, wins, losses });
const team = (over: Partial<OddsPlayer> = {}): OddsPlayer[] => Array.from({ length: 5 }, (_, i) => ({ name: `C${i}`, champ: { winRate: 0.5, games: 1000 }, rank: rank("GOLD", "II", 50), mastery: 50000, ...over }));

test("two identical teams are even apart from the side", () => {
  const blue = odds(team(), team(), true), red = odds(team(), team(), false);
  assert.ok(blue.chance > 0.5 && blue.chance < 0.52);
  assert.ok(Math.abs(blue.chance + red.chance - 1) < 1e-9);
});

test("stronger champions, higher ranks and better records each raise the chance", () => {
  const base = odds(team(), team(), true).chance;
  assert.ok(odds(team({ champ: { winRate: 0.53, games: 2000 } }), team(), true).chance > base);
  assert.ok(odds(team({ rank: rank("PLATINUM", "II", 50) }), team(), true).chance > base);
  assert.ok(odds(team({ rank: rank("GOLD", "II", 50, 70, 30) }), team(), true).chance > base);
  assert.ok(odds(team(), team({ mastery: 0 }), true).chance > base);
});

test("a win rate over a handful of games barely moves anything", () => {
  const few = odds(team({ champ: { winRate: 0.7, games: 10 } }), team(), true);
  assert.ok(few.chance < 0.56);
});

test("a lane matchup only counts beyond the champions' own strength, and needs enough games", () => {
  const strong = team({ champ: { winRate: 0.55, games: 5000 } });
  const expected = strong.map((p) => ({ ...p, lane: { winRate: 0.55, games: 500, foe: "X" } }));
  assert.ok(Math.abs(odds(expected, team(), true).parts.lanes) < 0.05);
  const thin = team().map((p) => ({ ...p, lane: { winRate: 0.9, games: 5, foe: "X" } }));
  assert.equal(odds(thin, team(), true).parts.lanes, 0);
  const good = team().map((p) => ({ ...p, lane: { winRate: 0.58, games: 400, foe: "X" } }));
  assert.ok(odds(good, team(), true).parts.lanes > 0.5);
});

test("unknown players add nothing and the chance stays within its bounds", () => {
  const hidden = team({ rank: null, mastery: undefined, champ: undefined });
  const o = odds(hidden, team(), true);
  assert.equal(o.parts.ranks, 0);
  assert.equal(o.parts.form, 0);
  const crushed = odds(team({ champ: { winRate: 0.3, games: 9000 }, rank: rank("IRON", "IV", 0, 10, 90) }), team({ rank: rank("DIAMOND", "I", 90, 90, 10) }), false);
  assert.ok(Math.abs(crushed.chance - 1 / (1 + Math.exp(MAX_Z))) < 1e-9);
});

test("rank scores order the ladder and convert back", () => {
  assert.ok(rankScore(rank("GOLD", "I", 99)) < rankScore(rank("PLATINUM", "IV", 0)));
  assert.ok(rankScore(rank("DIAMOND", "I", 100)) <= rankScore(rank("MASTER", "I", 0)));
  assert.deepEqual(rankFromScore(rankScore(rank("EMERALD", "III", 40))), { tier: "EMERALD", rank: "III" });
});
