import { test } from "node:test";
import assert from "node:assert/strict";
import { ANSWERS, fedEnemies, laneBuild, moveTo, threatAnswers, threatTraits, MIN_PLAY } from "./adapt.ts";
import type { Profiles, RealRole } from "./plan.ts";
import type { ChampInfo } from "./recommend.ts";
import dd from "../data/ddragon.json" with { type: "json" };
import profiles from "../data/builds/_profiles.json" with { type: "json" };
import ahri from "../data/builds/Ahri.json" with { type: "json" };

const byId = Object.fromEntries(Object.entries(dd.champions).map(([key, c]) => [c.id, { key, ...c }])) as Record<string, ChampInfo>;
const team = (...ids: string[]) => ids.map((id) => byId[id]);
const P = profiles as unknown as Profiles;
const data = ahri.roles.MIDDLE as unknown as RealRole;

test("moveTo: an item already in the build moves up, a new one pushes the last out", () => {
  assert.deepEqual(moveTo([1, 2, 3, 4, 5], 4, 1), [1, 4, 2, 3, 5]);
  assert.deepEqual(moveTo([1, 2, 3, 4, 5], 9, 2), [1, 2, 9, 3, 4]);
});

test("laneBuild: an even lane changes nothing, and a change never duplicates an item", () => {
  const base = [1, 2, 3, 4, 5];
  assert.deepEqual(laneBuild(data, base, "even"), { slots: base, changes: [] });
  const gs = { lead: 1000, shifts: [], behind: {
    secondItem: { games: 100, picks: [{ item: 3, games: 60, share: 0.6 }, { item: 2, games: 30, share: 0.3 }] },
    thirdItem: { games: 100, picks: [{ item: 3, games: 50, share: 0.5 }, { item: 9, games: 40, share: 0.4 }] },
  } } as unknown as RealRole["gameState"];
  const r = laneBuild({ gameState: gs }, base, "behind");
  assert.deepEqual(r.slots, [1, 3, 9, 2, 4]);
  assert.equal(new Set(r.slots).size, 5);
  assert.deepEqual(r.changes.map((c) => [c.at, c.item, c.was]), [[1, 3, 2], [2, 9, 2]]);
});

test("laneBuild: too few games in the state leaves the build alone", () => {
  const gs = { lead: 1000, shifts: [], ahead: { secondItem: { games: 12, picks: [{ item: 9, games: 11, share: 0.9 }] }, thirdItem: { games: 0, picks: [] } } } as unknown as RealRole["gameState"];
  assert.deepEqual(laneBuild({ gameState: gs }, [1, 2, 3], "ahead").changes, []);
});

const itemId = (name: string) => { const e = Object.entries(dd.items as unknown as Record<string, { name: string }>).find(([, v]) => v.name === name); return e ? Number(e[0]) : undefined; };

test("every answer item exists in the game data", () => {
  for (const n of Object.values(ANSWERS).flat()) assert.ok(itemId(n) !== undefined, n);
});

test("threatAnswers: a mage buys Zhonya's against a fed AD champion and magic resist against a fed mage", () => {
  const zed = threatAnswers(data, byId.Zed, P, itemId);
  assert.equal(zed[0].item, 3157);
  assert.equal(zed[0].why, "armor");
  const syndra = threatAnswers(data, byId.Syndra, P, itemId);
  assert.equal(syndra[0].why, "mr");
  for (const a of [...zed, ...syndra]) assert.ok(a.boots || a.rate >= MIN_PLAY);
});

test("threatAnswers: never an item the champion does not build", () => {
  assert.deepEqual(threatAnswers({ itemRates: {}, boots: [] }, byId.Zed, P, itemId), []);
});

test("threatTraits: damage type and tags come from the measured profiles", () => {
  assert.equal(threatTraits(byId.Syndra, P).damage, "ap");
  assert.ok(threatTraits(byId.Zed, P).tags.includes("Assassin"));
});

test("fedEnemies: only a lasting lead over the game's average counts, biggest first, never before minute 8", () => {
  const flat = Array.from({ length: 20 }, (_, m) => ({ gold: Array(10).fill(400 * m) }));
  assert.deepEqual(fedEnemies(flat, [5, 6, 7, 8, 9]), []);
  const game = flat.map((f, m) => ({ gold: f.gold.map((g, i) => g + (i === 7 ? 250 * m : i === 5 && m < 6 ? 3000 : 0)) }));
  const fed = fedEnemies(game, [5, 6, 7, 8, 9]);
  assert.equal(fed.length, 1);
  assert.equal(fed[0].idx, 7);
  assert.ok(fed[0].minute >= 8 && fed[0].lead >= 2500);
});
