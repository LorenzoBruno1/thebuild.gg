// Data for the summoner spell pages (/spells and /spell/[slug]). Run by hand after data/builds is regenerated or on a new patch:
//   node scripts/spell-pages.mjs
// Writes data/spell-usage.json: how often each spell is taken, with which other spell, and by which champions.
// A build file keeps a role's two most taken spell pairs only, so every share here is a floor: rarer pairs are not counted.
import fs from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const MIN_ROLE = 200, MIN_TAKEN = 40, TOP = 14;
const dir = path.join(root, "data/builds");
const use = {}; let patch = "", all = 0;
const of = (id) => (use[id] ??= { g: 0, w: 0, by: [], with: {} });
for (const f of (await fs.readdir(dir)).filter((f) => f.endsWith(".json") && !f.startsWith("_"))) {
  const c = JSON.parse(await fs.readFile(path.join(dir, f), "utf8")); patch ||= c.patch;
  const champ = f.replace(/\.json$/, "");
  for (const [role, r] of Object.entries(c.roles ?? {})) {
    all += r.games;
    const mine = {};
    for (const p of r.spells ?? []) {
      const wins = Math.round(p.winRate * p.games);
      for (const id of p.spells) {
        const m = (mine[id] ??= { g: 0, w: 0 }); m.g += p.games; m.w += wins;
        const other = p.spells.find((x) => x !== id);
        if (other !== undefined) { const u = of(id); u.with[other] = (u.with[other] ?? 0) + p.games; }
      }
    }
    for (const [id, m] of Object.entries(mine)) {
      const u = of(id); u.g += m.g; u.w += m.w;
      if (r.games >= MIN_ROLE && m.g >= MIN_TAKEN) u.by.push([champ, role, m.g, m.w, r.games]);
    }
  }
}
for (const u of Object.values(use)) { u.by.sort((a, b) => b[2] / b[4] - a[2] / a[4] || b[2] - a[2]); u.users = u.by.length; u.by = u.by.slice(0, TOP); }
await fs.writeFile(path.join(root, "data/spell-usage.json"), JSON.stringify({ patch, games: all, minRole: MIN_ROLE, spells: use }));
console.log(`spell pages: ${Object.keys(use).length} spells from ${all.toLocaleString("en-US")} champion-games (patch ${patch})`);
for (const [id, u] of Object.entries(use)) console.log(id, (u.g / all * 100).toFixed(1) + "%", u.users, "users");
