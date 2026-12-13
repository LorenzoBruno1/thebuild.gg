import { test } from "node:test";
import assert from "node:assert/strict";
import { memoryStore, signIn } from "./accounts.ts";

const riot = { puuid: "P1", gameName: "Ana", tagLine: "EUW", region: "euw" };

test("a new login creates a user, the same login finds it again", async () => {
  const s = memoryStore();
  const a = await signIn(s, "google", "g1", null);
  const b = await signIn(s, "google", "g1", null);
  assert.ok("user" in a && "user" in b && a.user.id === b.user.id);
  assert.equal(Object.keys(s.data.users).length, 1);
});

test("signing in with Riot while signed in with Google links both and sets the Riot account", async () => {
  const s = memoryStore();
  const g = await signIn(s, "google", "g1", null);
  assert.ok("user" in g);
  const r = await signIn(s, "riot", "P1", g.user.id, riot);
  assert.ok("user" in r && r.user.id === g.user.id && r.user.riot?.gameName === "Ana");
  assert.deepEqual(await s.providers(g.user.id), ["riot", "google"]);
  const again = await signIn(s, "riot", "P1", null, riot);
  assert.ok("user" in again && again.user.id === g.user.id);
});

test("a login owned by another user is refused, not merged", async () => {
  const s = memoryStore();
  const a = await signIn(s, "apple", "a1", null);
  const b = await signIn(s, "google", "g1", null);
  assert.ok("user" in a && "user" in b);
  assert.deepEqual(await signIn(s, "apple", "a1", b.user.id), { error: "taken" });
});

test("a session pointing at a missing user starts a fresh one", async () => {
  const s = memoryStore();
  const r = await signIn(s, "google", "g9", "ghost");
  assert.ok("user" in r && r.user.id !== "ghost");
});
