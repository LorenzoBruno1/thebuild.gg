// Champion passives (name, description, icon) from Riot's Data Dragon, en_US and fr_FR, same version as data/ddragon.json.
// Run: node scripts/passives.mjs   (writes data/passives.json and public/dd/ability/<Id>P.webp)
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const { version } = JSON.parse(await fs.readFile(path.join(root, "data/ddragon.json"), "utf8"));
const DD = "https://ddragon.leagueoflegends.com";
const UA = { headers: { "User-Agent": "thebuild-dev/1.0" } };
const get = async (url, as = "json") => { const r = await fetch(url, UA); if (!r.ok) throw new Error(`${r.status} ${url}`); return as === "json" ? r.json() : Buffer.from(await r.arrayBuffer()); };
const strip = (s) => s.replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

const [en, fr] = await Promise.all(["en_US", "fr_FR"].map((l) => get(`${DD}/cdn/${version}/data/${l}/championFull.json`)));
const out = {};
const jobs = [];
for (const c of Object.values(en.data)) {
  const f = fr.data[c.id]?.passive ?? c.passive;
  out[c.id] = { en: { name: c.passive.name, desc: strip(c.passive.description) }, fr: { name: f.name, desc: strip(f.description) } };
  jobs.push([`${DD}/cdn/${version}/img/passive/${c.passive.image.full}`, path.join(root, "public/dd/ability", `${c.id}P.webp`)]);
}
let done = 0, failed = [];
for (let i = 0; i < jobs.length; i += 8) {
  await Promise.all(jobs.slice(i, i + 8).map(async ([url, file]) => {
    try { await sharp(await get(url, "buf")).resize(64, 64, { fit: "cover" }).webp({ quality: 86 }).toFile(file); done++; } catch (e) { failed.push(url); }
  }));
}
await fs.writeFile(path.join(root, "data/passives.json"), JSON.stringify(out));
console.log(`${version}: ${Object.keys(out).length} passives, ${done} icons`, failed.length ? `failed: ${failed.join(" ")}` : "");
