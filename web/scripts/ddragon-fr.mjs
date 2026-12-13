// French texts from Riot's official fr_FR Data Dragon, same version as data/ddragon.json:
// runes, rune trees, summoner spells and champion abilities. Run: node scripts/ddragon-fr.mjs
import fs from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const { version } = JSON.parse(await fs.readFile(path.join(root, "data/ddragon.json"), "utf8"));
const base = `https://ddragon.leagueoflegends.com/cdn/${version}/data/fr_FR`;
const get = async (f) => {
  const r = await fetch(`${base}/${f}.json`, { headers: { "User-Agent": "thebuild-build/1.0" } });
  if (!r.ok) throw new Error(`${r.status} ${f}`);
  return r.json();
};
const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

const [runes, summ, full] = await Promise.all(["runesReforged", "summoner", "championFull"].map(get));
const runeMap = {}, styles = {}, spells = {}, abilities = {};
for (const s of runes) {
  styles[s.id] = { name: s.name };
  for (const slot of s.slots) for (const r of slot.runes) runeMap[r.id] = { name: r.name, desc: strip(r.shortDesc ?? "") };
}
for (const s of Object.values(summ.data)) spells[s.key] = { name: s.name, desc: strip(s.description ?? "") };
for (const c of Object.values(full.data)) abilities[c.id] = c.spells.map((sp) => ({ name: sp.name, desc: strip(sp.description) }));

await fs.writeFile(path.join(root, "data/ddragon-fr.json"), JSON.stringify({ version, runes: runeMap, styles, spells, abilities }));
console.log(`fr_FR ${version}: ${Object.keys(runeMap).length} runes, ${Object.keys(spells).length} spells, ${Object.keys(abilities).length} champions`);
