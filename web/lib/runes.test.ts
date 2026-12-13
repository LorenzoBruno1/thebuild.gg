import { test } from "node:test";
import assert from "node:assert/strict";
import { matchupSwitches, type RoleRunes } from "./runes.ts";

test("matchupSwitches keeps opponents where the keystone changes or splits", () => {
  const r = { keystones: [[8008, 100, 50]], vs: { A: [[8008, 40, 20]], B: [[8021, 30, 15]], C: [[8008, 20, 10], [8021, 10, 6]] } } as unknown as RoleRunes;
  assert.deepEqual(matchupSwitches(r).map((x) => x.foe), ["B", "C"]);
});

test("bucket sums the chosen tiers into per-game averages", async () => {
  const { bucket } = await import("./elo.ts");
  const roles = bucket({ TOP: { Darius: { MASTER: [2, 1, 10, 4, 6, 20000], IRON: [8, 8, 0, 0, 0, 0] }, Garen: { IRON: [5, 1, 0, 0, 0, 0] } } }, ["MASTER"]);
  assert.deepEqual(roles.TOP, { Darius: { g: 2, w: 1, k: 5, d: 2, a: 3, gold: 10000 } });
});
