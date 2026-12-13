// Builds data/challenges.json: every League "challenge" (the tokens players show on their profile), in English and French,
// with its category, its levels (value to reach, share of players who reached it, title it gives) and its icons.
// Sources: Community Dragon (the game client's own challenge file: names, tree, icons, title rewards) and, when RIOT_API_KEY
// is set (env or .env.local), Riot's lol-challenges-v1 percentiles (share of players at each level, EUW).
// Run: node scripts/challenges.mjs
import { readFileSync, writeFileSync } from "node:fs";

const CD = "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global";
const get = async (url, headers = {}) => {
  const r = await fetch(url, { headers: { "User-Agent": "thebuild-dev/1.0", ...headers } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};
const [en, fr] = await Promise.all([get(`${CD}/default/v1/challenges.json`), get(`${CD}/fr_fr/v1/challenges.json`)]);

let key = process.env.RIOT_API_KEY;
if (!key) try { key = readFileSync(new URL("../.env.local", import.meta.url), "utf8").match(/^RIOT_API_KEY=["']?([^"'\n]+)/m)?.[1]; } catch { /* no key */ }
const percentiles = key ? await get("https://euw1.api.riotgames.com/lol/challenges/v1/challenges/percentiles", { "X-Riot-Token": key }).catch(() => ({})) : {};

const LEVELS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "DIAMOND", "MASTER", "GRANDMASTER", "CHALLENGER"];
const clean = (s = "") => s.replace(/<[^>]+>/g, "").replace(/ /g, " ").trim();
const titleOf = (uuid) => en.titles[uuid] && { id: en.titles[uuid].itemId, en: en.titles[uuid].name, fr: fr.titles[uuid]?.name ?? en.titles[uuid].name };

// The five big categories (Imagination, Expertise, Veterancy, Teamwork, Collection) hang under 0 (Crystal, the total).
const parentOf = (id) => en.challenges[id]?.tags?.parent;
const rootOf = (id) => {
  let x = String(id), guard = 0;
  while (parentOf(x) && parentOf(x) !== "0" && guard++ < 10) x = parentOf(x);
  return Number(x);
};

const challenges = {};
for (const [id, c] of Object.entries(en.challenges)) {
  const f = fr.challenges[id] ?? c;
  const levels = LEVELS.filter((l) => c.thresholds?.[l]).map((l) => {
    const th = c.thresholds[l], title = th.rewards?.find((r) => r.category === "TITLE");
    return {
      level: l, value: th.value,
      ...(percentiles[id]?.[l] !== undefined && { players: percentiles[id][l] }),
      ...(title && titleOf(title.id) && { title: titleOf(title.id) }),
    };
  });
  challenges[id] = {
    id: Number(id),
    en: { name: clean(c.name), desc: clean(c.description), short: clean(c.descriptionShort) },
    fr: { name: clean(f.name), desc: clean(f.description), short: clean(f.descriptionShort) },
    parent: c.tags?.parent ? Number(c.tags.parent) : null,
    category: rootOf(id),
    source: c.source,
    /** A ranking exists past Master (Grandmaster and Challenger are the top players, not a fixed value). */
    leaderboard: !!c.leaderboard,
    /** Lower is better (e.g. "win in under 20 minutes"). */
    reverse: !!c.reverseDirection,
    /** Seasonal or event challenge that can no longer be progressed. */
    retired: (c.endTimestamp ?? 0) > 0 && c.endTimestamp < Date.now(),
    queues: c.queueIds ?? [],
    levels,
    /** Icon per level: https://raw.communitydragon.org/latest/game/assets/challenges/config/{id}/tokens/{level}.png (lower case). */
    icons: Object.keys(c.levelToIconPath ?? {}).map((l) => l.toLowerCase()),
  };
}

const titles = Object.fromEntries(Object.entries(en.titles).map(([uuid, t]) => [t.itemId, {
  en: clean(t.name), fr: clean(fr.titles[uuid]?.name ?? t.name), kind: t.titleAcquisitionType,
  how: { en: clean(t.titleAcquisitionName), fr: clean(fr.titles[uuid]?.titleAcquisitionName) },
}]));

writeFileSync(new URL("../data/challenges.json", import.meta.url), JSON.stringify({ updated: new Date().toISOString().slice(0, 10), challenges, titles }));
const list = Object.values(challenges);
console.log(list.length, "challenges,", list.filter((c) => c.levels.some((l) => l.title)).length, "give a title,", Object.keys(titles).length, "titles,",
  Object.keys(percentiles).length ? "with percentiles" : "no percentiles (no RIOT_API_KEY)");
