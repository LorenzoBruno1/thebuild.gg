import { test } from "node:test";
import assert from "node:assert/strict";
import { bestBuild, buildSteps, compLifts, firstBackPlan, lanePlan, laneSwing, playstyle, type CompModel, type Ganks, type Kit, type Profiles, type RealRole } from "./plan.ts";
import type { ChampInfo } from "./recommend.ts";
import dd from "../data/ddragon.json" with { type: "json" };
import model from "../data/builds/_comp_model.json" with { type: "json" };
import profiles from "../data/builds/_profiles.json" with { type: "json" };
import junglers from "../data/builds/_junglers.json" with { type: "json" };
import kaisa from "../data/builds/Kaisa.json" with { type: "json" };
import seraphine from "../data/builds/Seraphine.json" with { type: "json" };

const byId = Object.fromEntries(Object.entries(dd.champions).map(([key, c]) => [c.id, { key, ...c }])) as Record<string, ChampInfo>;
const team = (...ids: string[]) => ids.map((id) => byId[id]);
const OFF = /Attack Damage|Ability Power|Attack Speed|Critical|Lethality|Penetration/;
const DEF = /Health|Armor|Magic Resist|Heal and Shield|Regen|Tenacity/;
const offense = (id: number) => {
  const st: string[] = (dd.items as any)[id]?.stats ?? [];
  const o = st.filter((s) => OFF.test(s)).length, d = st.filter((s) => !OFF.test(s) && DEF.test(s)).length;
  return o + d ? o / (o + d) : 0.5;
};
const mean = (ids: number[]) => ids.reduce((s, i) => s + offense(i), 0) / ids.length;
const M = model as unknown as CompModel, P = profiles as unknown as Profiles;

test("comp model: lifts are probabilities, sorted, and only for items the champion builds", () => {
  const data = kaisa.roles.BOTTOM as unknown as RealRole;
  const lifts = compLifts(M, data, team("Zed", "Khazix", "Lux", "Jinx", "Malphite"), P);
  assert.ok(lifts.length > 0);
  for (const l of lifts) {
    assert.ok(l.p > 0 && l.p < 1);
    assert.ok(String(l.item) in data.itemRates!);
  }
  assert.deepEqual(lifts.map((l) => l.lift), [...lifts.map((l) => l.lift)].sort((a, b) => b - a));
  assert.deepEqual(compLifts(M, data, [], P), [], "no enemies, no adaptation");
});

test("the comp changes the lifts", () => {
  const data = kaisa.roles.BOTTOM as unknown as RealRole;
  const a = compLifts(M, data, team("Zed", "Khazix", "Talon", "Jinx", "Pyke"), P);
  const b = compLifts(M, data, team("Malphite", "Ornn", "Soraka", "Lux", "Sejuani"), P);
  assert.notDeepEqual(a.map((l) => [l.item, l.p.toFixed(3)]), b.map((l) => [l.item, l.p.toFixed(3)]));
});

test("best build: one build, 5 different items in order, none are boots, start and boots set", () => {
  for (const data of [seraphine.roles.UTILITY, kaisa.roles.BOTTOM] as unknown as RealRole[]) {
    const b = bestBuild(data, [], offense);
    const ids = b.slots.map((s) => s.item);
    assert.equal(ids.length, 5);
    assert.equal(new Set(ids).size, 5);
    assert.equal(ids[0], data.firstItem![0].item);
    assert.ok(b.starter && b.boots);
    assert.ok(!ids.some((i) => data.boots.some((o) => o.item === i)));
    for (const s of b.slots) for (const w of s.swaps) assert.notEqual(w.item, s.item);
    // Step by step: every item gets finished, in build order, after its own components, with a price on each line.
    const steps = buildSteps(b, data, (id) => (dd.items as any)[id]?.gold ?? 0);
    const done = steps.filter((x) => x.slot);
    assert.deepEqual(done.filter((x) => !x.slot!.boots).map((x) => x.item), ids);
    assert.equal(done.filter((x) => x.slot!.boots).length, 1);
    assert.ok(steps.some((x) => x.into), "components are listed");
    for (const [i, x] of steps.entries()) {
      assert.ok(x.gold >= 0);
      if (x.into) assert.ok(steps.findIndex((y) => y.slot && y.item === x.into) > i, "a component comes before its item is finished");
    }
  }
});

test("items lifted by the comp land in the build with their reason", () => {
  const data = kaisa.roles.BOTTOM as unknown as RealRole;
  const item = data.items![8].item;
  const b = bestBuild(data, [{ item, base: 0.1, p: 0.3, lift: 0.2, because: "assassins", champions: ["Zed"] }], offense);
  assert.match(b.slots.find((s) => s.item === item)!.adapted!, /10% → 30%.*assassins: Zed/);
});

test("lane state and comp-matched boots become conditions on the right slot", () => {
  const base = kaisa.roles.BOTTOM as unknown as RealRole;
  const third = bestBuild(base, [], offense).slots[2].item;
  const other = base.items!.find((o) => !bestBuild(base, [], offense).slots.some((s) => s.item === o.item))!.item;
  const shift = (item: number) => ({ item, slot: "thirdItem" as const, favoredWhen: "ahead" as const, aheadShare: 0.5, behindShare: 0.1, aheadGames: 200, behindGames: 200 });
  const b = bestBuild({ ...base, gameState: { ...base.gameState!, shifts: [shift(third), shift(other)] } }, [], offense,
    [{ ...base.boots[1], matched: "vs magic damage: 3 enemy AP threats" }, base.boots[0]]);
  assert.deepEqual(b.slots[2].swaps.map((w) => [w.item, w.kind]), [[other, "ahead"]]); // the slot's own item is not a swap
  assert.match(b.slots[2].swaps[0].text, /50% .* ahead, 10% when behind/);
  assert.equal(b.boots!.item, base.boots[0].item, "the most played boots stay the pick");
  assert.deepEqual(b.boots!.swaps.map((w) => [w.item, w.kind]), [[base.boots[1].item, "comp"]]);
  assert.match(b.boots!.swaps[0].text, /magic damage/);
});

test("playstyle: bot lane reads both lane opponents, the partner and the jungler", () => {
  const me = { champ: byId.Seraphine, role: "UTILITY" as const };
  const allies = [me, { champ: byId.Caitlyn, role: "BOTTOM" as const }, { champ: byId.Sett, role: "TOP" as const }];
  const enemies = [
    { champ: byId.Xayah, role: "BOTTOM" as const }, { champ: byId.Rakan, role: "UTILITY" as const },
    { champ: byId.Viego, role: "JUNGLE" as const }, { champ: byId.Garen, role: "TOP" as const },
  ];
  const s = playstyle(me, allies, enemies, seraphine.roles.UTILITY.vs, P);
  assert.deepEqual(s.foes.map((f) => [f.champ.name, f.where]), [["Xayah", "lane"], ["Rakan", "lane"], ["Viego", "jungle"], ["Garen", "other"]]);
  assert.ok(s.partner?.includes("Caitlyn"));
  assert.ok(["aggressive", "safe"].includes(s.lean));
});

test("playstyle: verdict follows the matchup win rate, and a solo lane faces one opponent", () => {
  const me = { champ: byId.Ahri, role: "MIDDLE" as const };
  const zed = { champ: byId.Zed, role: "MIDDLE" as const };
  const hard = playstyle(me, [me], [zed], { [byId.Zed.key]: { games: 50, winRate: 0.4, note: "" } }, P);
  assert.equal(hard.verdict, "hard");
  assert.equal(hard.lean, "safe");
  const good = playstyle(me, [me], [zed], { [byId.Zed.key]: { games: 50, winRate: 0.6, note: "" } }, P);
  assert.equal(good.verdict, "favoured");
  assert.equal(good.lean, "aggressive");
  assert.equal(good.foes[0].verdict, "favoured");
  assert.equal(playstyle(me, [me], [zed], {}, P).verdict, "unknown");
  assert.equal(playstyle(me, [me], [zed], { [byId.Zed.key]: { games: 6, winRate: 0.9, note: "" } }, P).foes[0].verdict, "unknown", "too few games");
});

test("sheets: every champion has matchup notes in the expected shape", async () => {
  const sheets = (await import("../data/sheets.json", { with: { type: "json" } })).default as Record<string, any>;
  for (const c of Object.values(byId)) {
    const s = sheets[c.id];
    assert.ok(s && s.kind && s.danger && s.when && s.notes.length === 2, c.id);
    for (const k of ["early", "kill", "scaling"]) assert.ok(s[k] >= 1 && s[k] <= 5, `${c.id} ${k}`);
  }
});

test("lane swing: real data, one entry per item, favoured side only, enough buys", () => {
  const sh = (item: number, favoredWhen: "ahead" | "behind", share: number, games = 100) =>
    ({ item, slot: "thirdItem" as const, favoredWhen, aheadShare: favoredWhen === "ahead" ? share : 0, behindShare: favoredWhen === "behind" ? share : 0, aheadGames: games, behindGames: games });
  const s = laneSwing([sh(1, "behind", 0.3), sh(1, "ahead", 0.3), sh(2, "ahead", 0.05), sh(3, "ahead", 0.2), sh(4, "behind", 0.2), sh(5, "behind", 0.2)]);
  assert.deepEqual(s.behind.map((x) => x.item), [1, 4]);
  assert.deepEqual(s.ahead.map((x) => x.item), [3]); // item 1 already used, item 2 has 5 buys
  assert.equal(laneSwing(undefined).ahead.length, 0);
  assert.equal(laneSwing([sh(9, "ahead", 0.6, 20)]).ahead.length, 1); // 60% vs 0% over 20 games: real
  assert.equal(laneSwing([{ ...sh(9, "ahead", 0.6, 20), behindShare: 0.45 }]).ahead.length, 0); // 60% vs 45% over 20 games: noise
  const real = laneSwing((kaisa.roles.BOTTOM as unknown as RealRole).gameState?.shifts);
  for (const x of [...real.ahead, ...real.behind]) assert.ok(Math.abs(x.aheadShare - x.behindShare) >= 0.1);
});

test("your team: allies change the lifts, an unknown team changes nothing, each reason names a side", () => {
  const data = kaisa.roles.BOTTOM as unknown as RealRole;
  const foes = team("Zed", "Khazix", "Lux", "Jinx", "Malphite");
  const alone = compLifts(M, data, foes, P);
  assert.deepEqual(compLifts(M, data, foes, P, []), alone, "no teammates given = team unknown");
  const tanky = compLifts(M, data, foes, P, team("Malphite", "Sejuani", "Ornn", "Leona"));
  const squishy = compLifts(M, data, foes, P, team("Lux", "Zed", "Yuumi", "Teemo"));
  const key = (ls: typeof alone) => ls.map((l) => [l.item, l.p.toFixed(3)]);
  assert.notDeepEqual(key(tanky), key(squishy));
  for (const l of [...tanky, ...squishy]) assert.ok(l.p > 0 && l.p < 1);
  assert.ok(M.features.includes("allyTanks"));
});

test("an anti-heal slot offers a swap for when a teammate already has it", () => {
  const data = kaisa.roles.BOTTOM as unknown as RealRole;
  const plain = bestBuild(data, [], offense);
  const target = plain.slots[3].item;
  const b = bestBuild(data, [], offense, data.boots, (i) => i === target);
  const swap = b.slots[3].swaps.find((w) => w.kind === "ally")!;
  assert.ok(swap && swap.item !== target && !b.slots.some((s) => s.item === swap.item));
  assert.equal(plain.slots.flatMap((s) => s.swaps).filter((w) => w.kind === "ally").length, 0);
});

test("first back: three states, the matchup's own pick wins over the usual one", () => {
  const st = (items: number[], games = 40) => ({ games, minute: 4.5, picks: [{ items, games: games / 2, share: 0.5 }] });
  const role = { even: st([1]), kill: st([2]), death: st([3]) };
  assert.deepEqual(firstBackPlan(role).map((p) => [p.state, p.items[0], p.vs]), [["even", 1, undefined], ["kill", 2, undefined], ["death", 3, undefined]]);
  const vs = firstBackPlan(role, { name: "Draven", firstBack: { kill: st([9], 12), death: st([8], 6) } });
  assert.deepEqual(vs.map((p) => [p.state, p.items[0], p.vs]), [["even", 1, undefined], ["kill", 9, "Draven"], ["death", 3, undefined]], "3 games is too few to replace the usual pick");
  assert.deepEqual(firstBackPlan(undefined), []);
  const real = firstBackPlan((kaisa.roles.BOTTOM as unknown as RealRole).firstBack);
  assert.equal(real.length, 3);
  for (const p of real) assert.ok(p.items.length >= 1 && p.share > 0 && p.share <= 1);
});

test("lane plan: poke into engage pushes, engage into range fights for the push, jungle gets no wave advice", async () => {
  const sheets = (await import("../data/sheets.json", { with: { type: "json" } })).default as Record<string, Kit>;
  const rangedKeys = new Set(M.ranged.map(String));
  const kit = (id: string) => sheets[id], ranged = (id: string) => rangedKeys.has(byId[id].key);
  const plan = (me: string, role: "BOTTOM" | "UTILITY" | "JUNGLE", mate: string | undefined, foes: string[], jg?: string, keystone?: number) =>
    lanePlan({ me: byId[me], role, mate: mate ? byId[mate] : undefined, laners: foes.map((f) => byId[f]), jungler: jg ? { ...byId[jg], keystone } : undefined,
      kit, profiles: P, ranged, partnerLine: mate && "Trade at the same time as your partner.",
      ganks: (id) => (junglers as unknown as Record<string, Ganks>)[id], runeName: (id) => (dd.runes as any)[id]?.name });
  const a = plan("Jinx", "BOTTOM", "Lux", ["Caitlyn", "Leona"], "Viego");
  assert.equal(a[0].title, "Push the wave");
  assert.match(a[0].text, /^Leona cannot engage through your wave/);
  assert.deepEqual(a.map((t) => t.kind).filter((k) => k !== "win"), ["wave", "danger", "team", "jungle"]);
  const b = plan("Jinx", "BOTTOM", "Alistar", ["Caitlyn", "Lulu"]);
  assert.equal(b[0].title, "Fight for the push");
  assert.match(b[0].text, /Caitlyn.*Alistar/);
  assert.equal(plan("Jinx", "BOTTOM", "Soraka", ["Ezreal", "Leona"])[0].title, "Hold the wave near your tower");
  assert.deepEqual(plan("Viego", "JUNGLE", undefined, [], "LeeSin").map((t) => t.kind), ["jungle"]);
  for (const t of [...a, ...b]) assert.ok(t.title.length <= 34 && t.text.length > 20 && t.text.length <= 150 && !t.text.includes("undefined"), t.text);
});

test("jungler advice: measured timing, share of early kills in your lane, and Kayn's form read from his rune", () => {
  const sheets = {} as Record<string, Kit>;
  const rangedKeys = new Set(M.ranged.map(String));
  const tip = (keystone?: number, mate = "Lux") => lanePlan({ me: byId.Jinx, role: "BOTTOM", mate: byId[mate], laners: [byId.Caitlyn], jungler: { ...byId.Kayn, keystone },
    kit: (id) => sheets[id], profiles: P, ranged: (id) => rangedKeys.has(byId[id].key),
    ganks: (id) => (junglers as unknown as Record<string, Ganks>)[id], runeName: (id) => (dd.runes as any)[id]?.name }).find((t) => t.kind === "jungle")!;
  const blue = tip(8128);
  assert.match(blue.label, /Kayn · Dark Harvest/);
  assert.match(blue.text, /Shadow Assassin.*Jinx and Lux are ranged/);
  assert.match(blue.title, /^Ward the river by \d:\d\d$/);
  assert.deepEqual(blue.stats!.map((x) => x[1]), ["first lane kill", "kill before 4:00", "of his kills in your lane"]);
  assert.match(blue.stats![0][0], /^\d:\d\d$/);
  assert.match(tip(8010, "Leona").text, /Rhaast.*Leona is melee/);
  assert.doesNotMatch(tip().text, /Shadow Assassin|Rhaast/, "no rune, no form guess");
  const g = (junglers as unknown as Record<string, Ganks>).Kayn;
  assert.ok(g.games >= 50 && g.firstKill! > 2 && g.firstKill! < 9 && Math.abs(g.lanes.TOP + g.lanes.MIDDLE + g.lanes.BOTTOM - 1) < 0.02);
});

test("brand: the games claim never exceeds the data, and is not stale by more than 5,000", async () => {
  const { GAMES } = await import("./brand.ts");
  const real = Object.values(kaisa.patches as Record<string, number>).reduce((a, b) => a + b, 0);
  assert.ok(GAMES <= real && real - GAMES < 5000, `${GAMES} vs ${real}`);
});
