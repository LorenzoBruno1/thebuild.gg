import { test } from "node:test";
import assert from "node:assert/strict";
import { ago, deserved, deservedOver, form, kda, lineOf, rate, scoreParts, summarize } from "./profile.ts";

const p = (puuid: string, teamId: number, win: boolean, championId: number, k: number, d: number, a: number, pos = "MIDDLE") =>
  ({ puuid, teamId, win, championId, teamPosition: pos, kills: k, deaths: d, assists: a, totalMinionsKilled: 150, neutralMinionsKilled: 10, gameEndedInEarlySurrender: false }) as never;
const match = (id: string, duration: number, me: unknown) =>
  ({ metadata: { matchId: id }, info: { gameCreation: 0, gameDuration: duration, queueId: 420, participants: [me, p("mate", 100, true, 2, 5, 1, 1, "TOP"), p("foe", 200, false, 3, 1, 1, 1)] } }) as never;

test("a line reads the game from the player's side", () => {
  const l = lineOf(match("A", 1800, p("me", 100, true, 1, 5, 2, 3)), "me")!;
  assert.equal(l.kp, 0.8); // 5 + 3 of the team's 10 kills
  assert.equal(l.cs, 160);
  assert.equal(l.foe?.puuid, "foe");
  assert.equal(l.minutes, 30);
  assert.equal(lineOf(match("A", 1800, p("me", 100, true, 1, 5, 2, 3)), "stranger"), null);
});

test("totals skip remakes and rank champions by games", () => {
  const lines = [
    lineOf(match("A", 1800, p("me", 100, true, 1, 5, 2, 3)), "me")!,
    lineOf(match("B", 1800, p("me", 100, false, 1, 1, 4, 1)), "me")!,
    lineOf(match("C", 200, p("me", 100, false, 9, 0, 0, 0)), "me")!, // remake
  ];
  const s = summarize(lines);
  assert.deepEqual([s.all.games, s.all.wins], [2, 1]);
  assert.equal(s.champs.length, 1);
  assert.equal(kda(s.all), 10 / 6);
  assert.equal(kda({ k: 3, d: 0, a: 2 }), 5); // no death: no division by zero
});

test("the score ranks the players of a game", () => {
  const q = (win: boolean, k: number, d: number, a: number, dmg: number, pos = "MIDDLE") =>
    ({ teamId: win ? 100 : 200, win, teamPosition: pos, kills: k, deaths: d, assists: a, totalDamageDealtToChampions: dmg, goldEarned: dmg / 2, visionScore: 20 }) as never;
  const r = rate([q(true, 15, 0, 5, 40000), q(true, 2, 5, 3, 9000), q(false, 8, 4, 2, 25000), q(false, 0, 9, 1, 5000)], 30);
  // the winners have 17 kills to 8 in 30 minutes, but the best loser's numbers (8/4/2, 25k damage) still outweigh the second winner's (2/5/3, 9k)
  assert.deepEqual(r.map((p) => p.tag), ["MVP", "3rd", "ACE", "4th"]);
  assert.ok(r[0].score > r[2].score && r[2].score > r[3].score);
  assert.ok(r.every((p) => p.score >= 0 && p.score <= 100));
  // identical players, as many kills on each side: an average game for both, win or loss
  assert.deepEqual(rate([q(true, 1, 1, 1, 100), q(false, 1, 1, 1, 100)], 30).map((p) => p.score), [60, 60]);
  // the rank estimate keeps its own score: 50, plus 3 for the win, minus 3 for the loss
  assert.deepEqual(rate([q(true, 1, 1, 1, 100), q(false, 1, 1, 1, 100)], 30).map((p) => p.skill), [53, 47]);
});

test("the team's kill lead lifts the whole team, the win alone does not", () => {
  const q = (team: number, win: boolean, k: number, puuid = `${team}-${k}`) =>
    ({ puuid, teamId: team, win, teamPosition: "MIDDLE", kills: k, deaths: 3, assists: 3, totalDamageDealtToChampions: 20000, goldEarned: 10000, visionScore: 20 }) as never;
  // 10 kills of lead in 20 minutes: half a kill a minute, 18 points up for one team and down for the other.
  const game = [q(100, true, 10, "a"), q(100, true, 10, "b"), q(200, false, 5, "c"), q(200, false, 5, "d")];
  assert.deepEqual(scoreParts(game, "a", 20)!.lead, { points: 18, kills: 10 });
  assert.deepEqual(scoreParts(game, "c", 20)!.lead, { points: -18, kills: -10 });
  // A loss with more kills reads better than the win.
  const close = rate([q(100, false, 8), q(100, false, 8), q(200, true, 5), q(200, true, 5)], 30);
  assert.ok(close[0].score > close[2].score, `${close[0].score} / ${close[2].score}`);
  // Capped at one kill a minute: a 40-kill stomp in 20 minutes gives the same 36 points as 20 kills.
  assert.equal(rate([q(100, true, 25), q(200, false, 5)], 20)[0].score, rate([q(100, true, 45), q(200, false, 5)], 20)[0].score);
});

test("ago", () => {
  assert.equal(ago(0, 30 * 60_000), "30 min ago");
  assert.equal(ago(0, 5 * 3600_000), "5 h ago");
  assert.equal(ago(0, 3 * 86400_000), "3 d ago");
});

// A mid laner with the usual numbers of the rank at `tier` tiers up the ladder (0 = bottom of Iron), and a given game score.
const mid = (skill: number, csm: number, extra: object = {}) =>
  ({ me: { teamPosition: "MIDDLE", skill, totalMinionsKilled: csm * 30, neutralMinionsKilled: 0, goldEarned: 12600, totalDamageDealtToChampions: 26000, visionScore: 21, champLevel: 16, deaths: 6, ...extra }, minutes: 30, kp: 0.43 }) as never;

test("the deserved rank starts from the game's level and follows the score", () => {
  // Gold II is 1400 on the ladder. Same numbers, better score: 25 points are worth one tier.
  const at = (score: number, base = 1400) => deserved(mid(score, 6.5), base).v;
  assert.equal(at(72) - at(47), 400);
  assert.equal(at(47) - at(22), 300); // a bad game costs three quarters of what a good one brings // a bad game costs three quarters of what a good one brings
  assert.ok(Math.abs(at(47) - 1400) < 250, `a mid laner's average game with usual numbers stays near the game's level: ${at(47)}`);
  assert.equal(deserved(mid(1, 3), 100).tier, "IRON"); // never below the ladder
  assert.equal(deservedOver([]), null);
  assert.equal(deservedOver([1200, 1600, 2000])!.tier, "PLATINUM");
});

test("the player's own numbers move the estimate, within limits", () => {
  const usual = deserved(mid(50, 6.5), 1400).v, farmed = deserved(mid(50, 10), 1400).v, starved = deserved(mid(50, 4), 1400).v;
  assert.ok(farmed > usual && usual > starved);
  // A freak number does not decide a rank: 30 CS a minute is worth no more than 10.
  assert.ok(deserved(mid(50, 30), 1400).v - farmed < 150);
  // A perfect game in Gold with usual farm reads Emerald at most, never Diamond or above.
  assert.ok(["PLATINUM", "EMERALD"].includes(deserved(mid(99, 6.5), 1400).tier), deserved(mid(99, 6.5), 1400).tier);
  // Challenger only from a lobby that is already Master or above.
  assert.notEqual(deserved(mid(99, 10), 2000).tier, "CHALLENGER");
});

test("a run of strong games lifts each of them", () => {
  assert.equal(form([]), 0);
  assert.equal(form([-10, -20, -5]), 0); // only ever a bonus
  assert.equal(form(Array(10).fill(20)), 20);
  assert.equal(form(Array(5).fill(20)), 10); // half believed from five games
  const alone = deserved(mid(75, 6.5), 1400).v, inRun = deserved(mid(75, 6.5), 1400, Array(10).fill(25)).v;
  assert.equal(inRun - alone, 400);
});

test("farm, objectives and lane phase count in the score", () => {
  const q = (win: boolean, cs: number, obj: number, lane: number) =>
    ({ teamId: win ? 100 : 200, win, teamPosition: "MIDDLE", kills: 3, deaths: 3, assists: 3, totalMinionsKilled: cs, neutralMinionsKilled: 0, damageDealtToObjectives: obj, challenges: { laningPhaseGoldExpAdvantage: lane } }) as never;
  const flat = rate([q(true, 200, 5000, 0), q(true, 200, 5000, 0), q(false, 200, 5000, 0), q(false, 200, 5000, 0)], 30);
  assert.deepEqual(flat.map((p) => p.score), [60, 60, 60, 60]);
  for (const better of [q(true, 320, 5000, 0), q(true, 200, 15000, 0), q(true, 200, 5000, 1)]) {
    const r = rate([better, q(true, 200, 5000, 0), q(false, 200, 5000, 0), q(false, 200, 5000, 0)], 30);
    assert.ok(r[0].score > 60 && r[0].score > r[1].score, `${r[0].score} / ${r[1].score}`);
  }
});
