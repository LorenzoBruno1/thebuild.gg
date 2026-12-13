// Builds data/skins.json: every champion's skins (number, English and French name) from Data Dragon. Chromas (recolours) are left out.
// Run: node scripts/skins.mjs (DD_VERSION=16.24.1 to read a newer Data Dragon than data/ddragon.json, for skins out before the rest of the data moves)
import { readFileSync, writeFileSync } from "node:fs";
const dd = JSON.parse(readFileSync(new URL("../data/ddragon.json", import.meta.url)));
const ids = Object.values(dd.champions).map((c) => c.id);
const version = process.env.DD_VERSION ?? dd.version;
const get = async (lang, id) => (await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/${lang}/champion/${id}.json`, { headers: { "User-Agent": "thebuild-dev/1.0" } })).json()).data[id].skins;
const out = {};
for (let i = 0; i < ids.length; i += 12) {
  await Promise.all(ids.slice(i, i + 12).map(async (id) => {
    const [en, fr] = await Promise.all([get("en_US", id), get("fr_FR", id)]);
    out[id] = en.filter((s) => s.num !== 0 && s.parentSkin === undefined).map((s) => ({ num: s.num, en: s.name, fr: fr.find((f) => f.num === s.num)?.name ?? s.name }));
  }));
}
writeFileSync(new URL("../data/skins.json", import.meta.url), JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 0));
console.log(Object.keys(out).length, "champions,", Object.values(out).reduce((n, s) => n + s.length, 0), "skins");
