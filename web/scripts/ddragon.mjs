// Build step: pulls the latest Data Dragon into data/ddragon.json and WebP icons into public/dd/.
// Skips everything when the version on disk is already the latest.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const DD = "https://ddragon.leagueoflegends.com";
const UA = { "User-Agent": "thebuild-build/1.0" };
const root = path.resolve(import.meta.dirname, "..");
const outJson = path.join(root, "data/ddragon.json");
const outImg = path.join(root, "public/dd");

const get = async (url, type = "json") => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: UA });
    if (r.ok) return type === "json" ? r.json() : Buffer.from(await r.arrayBuffer());
    if (r.status === 404) throw new Error(`404 ${url}`);
    await new Promise((s) => setTimeout(s, 500 * (i + 1)));
  }
  throw new Error(`failed ${url}`);
};

// Data Dragon only has 64 px item icons, which blur on the large item tiles. assets/item-hd/ holds sharper 160 px versions
// of some of them (same artwork, named by item id): they replace the 64 px files.
const sharper = async () => {
  const dir = path.join(root, "assets/item-hd");
  for (const f of await fs.readdir(dir).catch(() => [])) await fs.copyFile(path.join(dir, f), path.join(outImg, "item", f)).catch(() => {});
};

const [version] = await get(`${DD}/api/versions.json`);
const current = await fs.readFile(outJson, "utf8").then(JSON.parse).catch(() => null);
const marker = path.join(outImg, ".version");
const SCHEMA = 3; // bump when the shape of ddragon.json changes
// The large rune icons (rune pages) came later: a folder fetched before them is fetched again once.
const hasRuneHd = await fs.stat(path.join(outImg, "rune-hd")).then(() => true, () => false);
if (hasRuneHd && current?.schema === SCHEMA && current?.version === version && (await fs.readFile(marker, "utf8").catch(() => "")) === version) {
  console.log(`ddragon ${version} already present`);
  await sharper();
  process.exit(0);
}

const base = `${DD}/cdn/${version}/data/en_US`;
const [champ, item, runes, summ, full] = await Promise.all(
  ["champion", "item", "runesReforged", "summoner", "championFull"].map((f) => get(`${base}/${f}.json`)),
);

const champions = {};
for (const c of Object.values(champ.data))
  champions[c.key] = { id: c.id, name: c.name, tags: c.tags, info: c.info, partype: c.partype };

// Data Dragon descriptions are tagged text: <stats>…</stats>, then <passive>Name</passive><br>text blocks.
const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
function parseItem(description) {
  const stats = (description.match(/<stats>(.*?)<\/stats>/s)?.[1] ?? "").split(/<br\s*\/?>/).map(strip).filter(Boolean);
  const effects = [];
  for (const line of description.replace(/<stats>.*?<\/stats>/s, "").split(/<br\s*\/?>/)) {
    const head = line.match(/<(passive|active)>(.*?)<\/\1>/);
    const text = strip(head ? line.replace(head[0], "") : line);
    if (head) effects.push({ kind: head[1] === "active" ? "Active" : "Passive", name: strip(head[2]), text });
    else if (text && effects.length) effects.at(-1).text += (effects.at(-1).text ? " " : "") + text;
    else if (text) effects.push({ kind: "", name: "", text });
  }
  return { stats, effects };
}

// Champion abilities (Q, W, E, R) for the skill-order icons and their hover cards.
const abilities = {};
const abilityIcons = [];
for (const c of Object.values(full.data)) {
  abilities[c.id] = c.spells.map((sp, i) => {
    abilityIcons.push([`${DD}/cdn/${version}/img/spell/${sp.image.full}`, `ability/${c.id}${"QWER"[i]}.webp`, 64]);
    return { name: sp.name, desc: strip(sp.description), cd: sp.cooldownBurn };
  });
}

// Summoner's Rift, purchasable, not a hidden/ornn-upgrade variant.
const items = {};
for (const [id, it] of Object.entries(item.data)) {
  if (!it.maps?.["11"] || !it.gold?.purchasable || it.inStore === false || it.requiredChampion) continue;
  items[id] = { name: it.name, gold: it.gold.total, tags: it.tags ?? [], plaintext: it.plaintext ?? "", ...parseItem(it.description ?? "") };
}

const runeMap = {};
const styles = {};
for (const s of runes) {
  styles[s.id] = { name: s.name, icon: s.icon };
  for (const slot of s.slots) for (const r of slot.runes) runeMap[r.id] = { name: r.name, icon: r.icon, style: s.id, desc: strip(r.shortDesc ?? "") };
}

const spells = {};
for (const s of Object.values(summ.data))
  if (s.modes.includes("CLASSIC")) spells[s.key] = { id: s.id, name: s.name, desc: strip(s.description ?? ""), cd: s.cooldownBurn };

await fs.mkdir(path.dirname(outJson), { recursive: true });
await fs.writeFile(
  outJson,
  JSON.stringify({ schema: SCHEMA, version, abilities, champions, items, runes: runeMap, styles, spells }),
);

// Icons -> WebP. Limited concurrency to stay polite with the CDN.
const jobs = [
  ...abilityIcons,
  ...Object.values(champions).map((c) => [`${DD}/cdn/${version}/img/champion/${c.id}.png`, `champion/${c.id}.webp`, 120]),
  ...Object.keys(items).map((id) => [`${DD}/cdn/${version}/img/item/${id}.png`, `item/${id}.webp`, 64]),
  ...Object.entries(runeMap).map(([id, r]) => [`${DD}/cdn/img/${r.icon}`, `rune/${id}.webp`, 64]),
  ...Object.entries(styles).map(([id, s]) => [`${DD}/cdn/img/${s.icon}`, `rune/${id}.webp`, 64]),
  // The same rune and tree icons at up to 256 px, for the close-up of the rune pages (/runes, /rune/[id]).
  ...[...Object.entries(runeMap), ...Object.entries(styles)].map(([id, r]) => [`${DD}/cdn/img/${r.icon}`, `rune-hd/${id}.webp`, 256]),
  ...Object.values(spells).map((s) => [`${DD}/cdn/${version}/img/spell/${s.id}.png`, `spell/${s.id}.webp`, 64]),
  // Loading-screen art (308x560 portrait), kept at source size: the draft columns.
  ...Object.values(champions).map((c) => [`${DD}/cdn/img/champion/loading/${c.id}_0.jpg`, `loading/${c.id}.webp`, [308, 560]]),
  // Splash art (1215x717), kept at source size: the home hero and the face-off banner fill wide screens.
  ...Object.values(champions).map((c) => [`${DD}/cdn/img/champion/splash/${c.id}_0.jpg`, `splash/${c.id}.webp`, [1215, 717]]),
];
for (const d of ["champion", "item", "rune", "rune-hd", "spell", "loading", "splash", "ability"]) await fs.mkdir(path.join(outImg, d), { recursive: true });

let n = 0;
const worker = async () => {
  while (jobs.length) {
    const [url, file, size] = jobs.pop();
    try {
      const png = await get(url, "buf");
      const [w, h] = Array.isArray(size) ? size : [size, size];
      // Riot's champion squares carry a dark frame around the portrait: cut 6% off each side so only the face is left.
      let img = sharp(png);
      if (file.startsWith("champion/")) {
        const m = await img.metadata(), cut = Math.round(m.width * 0.06);
        img = img.extract({ left: cut, top: cut, width: m.width - 2 * cut, height: m.height - 2 * cut });
      }
      await img.resize(w, h, { fit: "cover" }).webp({ quality: Array.isArray(size) ? 82 : 86 }).toFile(path.join(outImg, file));
      n++;
    } catch (e) {
      console.warn(String(e.message ?? e));
    }
  }
};
await Promise.all(Array.from({ length: 12 }, worker));
// Stat shard icons are not in Data Dragon either.
const SHARDS = { 5001: "healthscaling", 5005: "attackspeed", 5007: "cdrscaling", 5008: "adaptiveforce", 5010: "movementspeed", 5011: "healthplus", 5013: "tenacity" };
await fs.mkdir(path.join(outImg, "shard"), { recursive: true });
for (const [id, name] of Object.entries(SHARDS)) {
  try {
    await fs.writeFile(path.join(outImg, "shard", `${id}.png`), await get(`https://raw.communitydragon.org/latest/game/assets/perks/statmods/statmods${name}icon.png`, "buf"));
  } catch (e) {
    console.warn(String(e.message ?? e));
  }
}
// Interface icons: the gold coins (Data Dragon keeps them under an old version) and the Recall spell (CommunityDragon).
await fs.mkdir(path.join(outImg, "ui"), { recursive: true });
for (const [file, url] of [["gold.png", `${DD}/cdn/5.5.1/img/ui/gold.png`], ["recall.png", "https://raw.communitydragon.org/latest/game/data/spells/icons2d/icon_spell_summonerspell_recall_01.png"]]) {
  try {
    // The coins sit off-centre in a padded square: trim to the artwork so the icon centres in its pill.
    await sharp(await get(url, "buf")).trim().toFile(path.join(outImg, "ui", file));
  } catch (e) {
    console.warn(String(e.message ?? e));
  }
}
// Position icons (top, jungle, middle, bottom, utility), named by the API's role keys.
await fs.mkdir(path.join(outImg, "position"), { recursive: true });
for (const role of ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]) {
  try {
    await fs.writeFile(path.join(outImg, "position", `${role}.svg`), await get(`https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/svg/position-${role.toLowerCase()}.svg`, "buf"));
  } catch (e) {
    console.warn(String(e.message ?? e));
  }
}
// Rank crests are not in Data Dragon: the client's mini crests (SVG) come from CommunityDragon.
await fs.mkdir(path.join(outImg, "rank"), { recursive: true });
for (const t of ["iron", "bronze", "silver", "gold", "platinum", "emerald", "diamond", "master", "grandmaster", "challenger", "unranked"]) {
  try {
    await fs.writeFile(path.join(outImg, "rank", `${t}.svg`), await get(`https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/${t}.svg`, "buf"));
    // The big 3D emblem, for the profile page. Padded artwork: trimmed. There is none for unranked.
    if (t !== "unranked") await sharp(await get(`https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-emblem/emblem-${t}.png`, "buf")).trim().resize({ height: 160 }).webp({ quality: 90 }).toFile(path.join(outImg, "rank", `${t}.webp`));
  } catch (e) {
    console.warn(String(e.message ?? e));
  }
}
await sharper();
await fs.writeFile(marker, version);
console.log(`ddragon ${version}: ${Object.keys(champions).length} champions, ${Object.keys(items).length} items, ${n} icons`);
