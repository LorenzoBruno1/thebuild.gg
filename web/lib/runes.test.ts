import { test } from "node:test";
import assert from "node:assert/strict";
import { matchupSwitches, type RoleRunes } from "./runes.ts";

test("matchupSwitches keeps opponents where the keystone changes or splits", () => {
  const r = { keystones: [[8008, 100, 50]], vs: { A: [[8008, 40, 20]], B: [[8021, 30, 15]], C: [[8008, 20, 10], [8021, 10, 6]] } } as unknown as RoleRunes;
  assert.deepEqual(matchupSwitches(r).map((x) => x.foe), ["B", "C"]);
});
