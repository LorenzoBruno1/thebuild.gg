// Item pages data: recipe from Data Dragon, measured use from our builds, and sharp 256px icons.
// Run: node scripts/items.mjs   (writes data/items.json and public/items-hd/<id>.webp)
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const dd = JSON.parse(await fs.readFile(path.join(root, "data/ddragon.json"), "utf8"));
const model = JSON.parse(await fs.readFile(path.join(root, "data/builds/_comp_model.json"), "utf8"));
const UA = { "User-Agent": "thebuild-build/1.0" };
const CDN = `https://ddragon.leagueoflegends.com/cdn/${dd.version}`;

const get = async (url, type = "json") => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: UA });
    if (r.ok) return type === "json" ? r.json() : Buffer.from(await r.arrayBuffer());
    if (r.status === 404) return null;
    await new Promise((s) => setTimeout(s, 500 * (i + 1)));
  }
  throw new Error(`failed ${url}`);
};

const official = (await get(`${CDN}/data/en_US/item.json`)).data;
const french = (await get(`${CDN}/data/fr_FR/item.json`)).data;

// Same parser as scripts/ddragon.mjs: <stats>…</stats>, then <passive>/<active> blocks.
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

// Measured use: every champion-role that finishes the item.
const use = {};
const dir = path.join(root, "data/builds");
for (const f of await fs.readdir(dir)) {
  if (f.startsWith("_") || !f.endsWith(".json")) continue;
  const b = JSON.parse(await fs.readFile(path.join(dir, f), "utf8"));
  for (const [role, r] of Object.entries(b.roles ?? {})) {
    for (const x of r.items ?? []) {
      if (x.games < 20) continue;
      (use[x.item] ??= []).push({ id: b.champion ?? f.replace(".json", ""), role, games: x.games, winRate: x.winRate, share: x.share, group: r.group });
    }
  }
}

// What raises its purchase: the comp model's slopes for this item, averaged over the champion groups that build it.
function drivers(id) {
  const ws = Object.values(model.groups).map((g) => g?.items?.[id]).filter(Boolean);
  if (!ws.length) return [];
  return model.features
    .map((f, i) => ({ feature: f, w: +(ws.reduce((s, w) => s + w[i], 0) / ws.length).toFixed(3) }))
    .filter((d) => Math.abs(d.w) >= 0.05)
    .sort((a, b) => Math.abs(b.w) - Math.abs(a.w))
    .slice(0, 4);
}

const out = {};
const hd = path.join(root, "public/items-hd");
await fs.mkdir(hd, { recursive: true });
for (const id of Object.keys(dd.items)) {
  const o = official[id];
  const rows = (use[id] ?? []).sort((a, b) => b.games - a.games);
  const games = rows.reduce((s, r) => s + r.games, 0);
  out[id] = {
    from: (o?.from ?? []).map(Number).filter((x) => dd.items[x]),
    into: (o?.into ?? []).map(Number).filter((x) => dd.items[x]),
    tags: o?.tags ?? [],
    games,
    winRate: games ? +(rows.reduce((s, r) => s + r.winRate * r.games, 0) / games).toFixed(4) : null,
    champions: rows.slice(0, 15).map(({ group, ...r }) => r),
    drivers: drivers(id),
    ...(french[id] && { fr: { name: french[id].name, plaintext: french[id].plaintext, ...parseItem(french[id].description) } }),
  };
  // 64px is the only size Riot ships: upscale the lossless PNG 4x with Lanczos and a light unsharp mask.
  const file = path.join(hd, `${id}.webp`);
  if (await fs.stat(file).catch(() => null)) continue;
  const png = await get(`${CDN}/img/item/${id}.png`, "buffer");
  if (png) await sharp(png).resize(256, 256, { kernel: "lanczos3" }).sharpen({ sigma: 0.8, m1: 0.6, m2: 1.2 }).webp({ quality: 95 }).toFile(file);
}
await fs.writeFile(path.join(root, "data/items.json"), JSON.stringify({ version: dd.version, items: out }));
console.log(`items: ${Object.keys(out).length}, with games: ${Object.values(out).filter((x) => x.games).length}`);
