// Data for the rune pages (/runes and /rune/[id]). Run by hand after data/runes is regenerated or on a new patch:
//   node scripts/rune-pages.mjs
// Writes data/rune-tree.json (each tree's rows, and Riot's long descriptions in English and French),
// and data/rune-usage.json (who takes each rune, from our own data/runes). The large icons come from scripts/ddragon.mjs.
import fs from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const DD = "https://ddragon.leagueoflegends.com";
const dd = JSON.parse(await fs.readFile(path.join(root, "data/ddragon.json"), "utf8"));
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
const strip = (s) => s.replace(/<br\s*\/?>/gi, "\n").replace(/<li>/gi, "\n· ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

// Riot leaves a few values as placeholders it never fills (@f3@, @BaseHeal@). A bracket that holds one is dropped;
// if one is left in the sentence itself, the short description (always complete) is used instead of a text with a hole.
const HOLE = /@[^@\s]+@/;
const filled = (r) => {
  const long = strip(r.longDesc ?? "").replace(/\s*\([^()]*@[^@\s]+@[^()]*\)/g, "");
  return long && !HOLE.test(long) ? long : strip(r.shortDesc ?? "");
};
const [en, fr] = await Promise.all(["en_US", "fr_FR"].map(async (l) => (await get(`${DD}/cdn/${dd.version}/data/${l}/runesReforged.json`)).json()));
const trees = {}, long = { en: {}, fr: {} };
for (const [list, lang] of [[en, "en"], [fr, "fr"]]) for (const s of list) {
  if (lang === "en") { trees[s.id] = { key: s.key, rows: s.slots.map((slot) => slot.runes.map((r) => r.id)) }; }
  for (const slot of s.slots) for (const r of slot.runes) { long[lang][r.id] = filled(r); }
}
await fs.writeFile(path.join(root, "data/rune-tree.json"), JSON.stringify({ version: dd.version, trees, long }));

// Who takes each rune: per champion and role, the share of that role's games with the rune, and the win rate with it.
const MIN_ROLE = 200, MIN_TAKEN = 40, TOP = 14;
const dir = path.join(root, "data/runes");
const use = {}; let patch = "", all = 0;
const add = (id, row) => { const u = (use[id] ??= { g: 0, w: 0, of: 0, by: [] }); u.g += row.g; u.w += row.w; if (row.roleGames >= MIN_ROLE && row.g >= MIN_TAKEN) u.by.push([row.champ, row.role, row.g, row.w, row.roleGames]); };
for (const f of (await fs.readdir(dir)).filter((f) => f.endsWith(".json") && !f.startsWith("_"))) {
  const c = JSON.parse(await fs.readFile(path.join(dir, f), "utf8")); patch ||= c.patch;
  for (const [role, r] of Object.entries(c.roles ?? {})) {
    all += r.games;
    const seen = new Set();
    for (const [id, g, w] of r.keystones) { seen.add(String(id)); add(id, { champ: c.champion, role, g, w, roleGames: r.games }); }
    for (const [id, [g, w]] of Object.entries(r.perks)) if (!seen.has(id)) add(id, { champ: c.champion, role, g, w, roleGames: r.games });
  }
}
for (const u of Object.values(use)) { u.of = all; u.by.sort((a, b) => b[2] / b[4] - a[2] / a[4] || b[2] - a[2]); u.users = u.by.length; u.by = u.by.slice(0, TOP); }
await fs.writeFile(path.join(root, "data/rune-usage.json"), JSON.stringify({ patch, games: all, minRole: MIN_ROLE, runes: use }));
console.log(`rune pages: ${Object.keys(long.en).length} runes, usage for ${Object.keys(use).length} ids from ${all.toLocaleString("en-US")} champion-games (patch ${patch})`);
