// One-off, run by hand when runes change: node scripts/perks-eog.mjs
// Downloads Riot's rune data (CommunityDragon) and keeps, per rune, the end-of-game lines the client shows
// ("Total damage dealt: @eogvar1@"), in English and French. Writes data/perks-eog.json.
import fs from "node:fs";
import path from "node:path";

const url = (loc) => `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/${loc}/v1/perks.json`;
const [en, fr] = await Promise.all(["default", "fr_fr"].map(async (l) => (await fetch(url(l))).json()));
const frById = new Map(fr.map((p) => [p.id, p]));
const out = {};
for (const p of en) {
  const lines = p.endOfGameStatDescs ?? [];
  if (!lines.length) continue;
  out[p.id] = { en: lines, fr: frById.get(p.id)?.endOfGameStatDescs ?? lines };
}
fs.writeFileSync(path.resolve(import.meta.dirname, "../data/perks-eog.json"), JSON.stringify(out));
console.log(`${Object.keys(out).length} runes with end-of-game lines`);
