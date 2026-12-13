// Run by hand or on a schedule: node scripts/probuilds.mjs
// Reads data/pros.json (the pro accounts we follow), asks the Riot API for each one's latest ranked solo game
// and writes data/probuilds.json, most recent game first: what the home page's "Pro builds" block shows.
// Needs RIOT_API_KEY in the environment or in .env.local. One account that fails does not stop the others.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const env = fs.existsSync(path.join(root, ".env.local")) ? fs.readFileSync(path.join(root, ".env.local"), "utf8") : "";
const KEY = process.env.RIOT_API_KEY ?? (env.match(/^RIOT_API_KEY=(.*)$/m)?.[1] ?? "").trim().replace(/^"|"$/g, "");
if (!KEY) throw new Error("RIOT_API_KEY is missing");

// Riot groups its servers in four clusters for accounts and matches.
const CLUSTER = { EUW: "europe", EUNE: "europe", TR: "europe", RU: "europe", NA: "americas", BR: "americas", LAN: "americas", LAS: "americas", KR: "asia", JP: "asia", OCE: "sea", SEA: "sea", TW: "sea", VN: "sea" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(cluster, url) {
  for (let tries = 0; tries < 4; tries++) {
    const r = await fetch(`https://${cluster}.api.riotgames.com${url}`, { headers: { "X-Riot-Token": KEY } });
    if (r.status === 429) { await sleep((Number(r.headers.get("retry-after")) || 5) * 1000); continue; }
    if (!r.ok) throw new Error(`${r.status} ${url.split("?")[0]}`);
    return r.json();
  }
  throw new Error(`rate limited: ${url}`);
}

const { players } = JSON.parse(fs.readFileSync(path.join(root, "data/pros.json"), "utf8"));
const out = path.join(root, "data/probuilds.json");
const before = JSON.parse(fs.readFileSync(out, "utf8"));
const games = [];
let patch = "";

for (const p of players) {
  try {
    const cluster = CLUSTER[p.region];
    if (!cluster) throw new Error(`unknown region ${p.region}`);
    const [name, tag] = p.riotId.split("#");
    const acc = await get(cluster, `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`);
    const [id] = await get(cluster, `/lol/match/v5/matches/by-puuid/${acc.puuid}/ids?queue=420&count=1`);
    if (!id) continue;
    const { info } = await get(cluster, `/lol/match/v5/matches/${id}`);
    const me = info.participants.find((x) => x.puuid === acc.puuid);
    if (!me) continue;
    const foe = info.participants.find((x) => x.teamId !== me.teamId && x.teamPosition && x.teamPosition === me.teamPosition);
    // Riot spells one champion differently in matches than in Data Dragon.
    const champ = (n) => (n === "FiddleSticks" ? "Fiddlesticks" : n);
    games.push({
      player: p.name, ...(p.team ? { team: p.team } : {}), region: p.region,
      // For the links: the account as Riot spells it now, and the game.
      riotId: `${acc.gameName}#${acc.tagLine}`, match: id,
      at: new Date(info.gameEndTimestamp ?? info.gameCreation).toISOString(),
      champion: champ(me.championName), ...(foe ? { vs: champ(foe.championName) } : {}),
      role: me.teamPosition || undefined, win: me.win, kda: [me.kills, me.deaths, me.assists],
      keystone: me.perks?.styles?.[0]?.selections?.[0]?.perk,
      items: [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5].filter((x) => x > 0),
    });
    // The newest patch any of these games was played on.
    patch = [patch, info.gameVersion.split(".").slice(0, 2).join(".")].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0];
  } catch (e) {
    console.warn(`${p.name} (${p.riotId}): ${e.message}`);
  }
  await sleep(150);
}

// Nothing came back (key expired, Riot down): keep the previous file rather than emptying the home page.
if (!games.length && players.length) {
  console.warn("no game fetched: data/probuilds.json left as it was");
} else {
  // A player with several accounts keeps only his latest game.
  games.sort((a, b) => b.at.localeCompare(a.at));
  const latest = games.filter((g, i) => games.findIndex((x) => x.player === g.player) === i);
  fs.writeFileSync(out, JSON.stringify({ patch: patch || before.patch, updated: new Date().toISOString(), games: latest }, null, 2) + "\n");
  console.log(`probuilds: ${latest.length} players, ${games.length} games from ${players.length} accounts`);
}
