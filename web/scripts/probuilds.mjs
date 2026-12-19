// Run by hand (node scripts/probuilds.mjs), or by itself when the dev server starts (npm run dev, see package.json):
//   --background  starts the refresh in a separate process and returns at once, so the site does not wait for it;
//                 the output goes to .data/probuilds.log. Implies --if-stale.
//   --if-stale    does nothing when data/probuilds.json was refreshed less than 15 minutes ago (restarts come in bursts
//                 and the dev key's quota is shared with the profile pages).
// Reads data/pros.json (the pro accounts we follow), asks the Riot API for each one's latest ranked solo game
// and writes data/probuilds.json, most recent game first: what the home page's "Pro builds" block shows.
// Needs RIOT_API_KEY in the environment or in .env.local. One account that fails does not stop the others.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const local = path.join(root, ".data"); // git-ignored
fs.mkdirSync(local, { recursive: true });

if (process.argv.includes("--background")) {
  const log = fs.openSync(path.join(local, "probuilds.log"), "w");
  spawn(process.execPath, [import.meta.filename, "--if-stale"], { cwd: root, detached: true, stdio: ["ignore", log, log] }).unref();
  console.log("probuilds: refreshing in the background (.data/probuilds.log)");
  process.exit(0);
}

const out = path.join(root, "data/probuilds.json");
const before = JSON.parse(fs.readFileSync(out, "utf8"));
const FRESH = 15 * 60 * 1000;
if (process.argv.includes("--if-stale") && Date.now() - Date.parse(before.updated) < FRESH) {
  console.log(`probuilds: refreshed at ${before.updated}, less than 15 minutes ago`);
  process.exit(0);
}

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
const games = [];
let patch = "";
// Fewer calls on each refresh: an account's puuid does not change, and a game already in the file is not fetched again.
const puuidFile = path.join(local, "pro-puuids.json");
const puuids = fs.existsSync(puuidFile) ? JSON.parse(fs.readFileSync(puuidFile, "utf8")) : {};
const known = new Map(before.games.map((g) => [g.match, g]));
const newest = (a, b) => [a, b].sort((x, y) => y.localeCompare(x, undefined, { numeric: true }))[0];

for (const p of players) {
  await sleep(150);
  try {
    const cluster = CLUSTER[p.region];
    if (!cluster) throw new Error(`unknown region ${p.region}`);
    const [name, tag] = p.riotId.split("#");
    const lookup = async () => (puuids[`${p.region}:${p.riotId}`] = (await get(cluster, `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`)).puuid);
    const latest = (puuid) => get(cluster, `/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&count=1`);
    // A puuid saved under another key may not be readable with this one: look the account up again.
    const cached = puuids[`${p.region}:${p.riotId}`];
    let puuid = cached ?? (await lookup());
    let ids = await latest(puuid).catch((e) => (cached ? null : Promise.reject(e)));
    if (!ids) ids = await latest((puuid = await lookup()));
    const [id] = ids;
    if (!id) continue;
    const seen = known.get(id);
    if (seen) {
      games.push({ ...seen, player: p.name, ...(p.team ? { team: p.team } : {}) });
      patch = newest(patch, before.patch);
      continue;
    }
    const { info } = await get(cluster, `/lol/match/v5/matches/${id}`);
    const me = info.participants.find((x) => x.puuid === puuid);
    if (!me) continue;
    const foe = info.participants.find((x) => x.teamId !== me.teamId && x.teamPosition && x.teamPosition === me.teamPosition);
    // Riot spells one champion differently in matches than in Data Dragon.
    const champ = (n) => (n === "FiddleSticks" ? "Fiddlesticks" : n);
    games.push({
      player: p.name, ...(p.team ? { team: p.team } : {}), region: p.region,
      // For the links: the account as Riot spelled it in that game, and the game.
      riotId: me.riotIdGameName ? `${me.riotIdGameName}#${me.riotIdTagline}` : p.riotId, match: id,
      at: new Date(info.gameEndTimestamp ?? info.gameCreation).toISOString(),
      champion: champ(me.championName), ...(foe ? { vs: champ(foe.championName) } : {}),
      role: me.teamPosition || undefined, win: me.win, kda: [me.kills, me.deaths, me.assists],
      keystone: me.perks?.styles?.[0]?.selections?.[0]?.perk,
      items: [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5].filter((x) => x > 0),
    });
    // The newest patch any of these games was played on.
    patch = newest(patch, info.gameVersion.split(".").slice(0, 2).join("."));
  } catch (e) {
    console.warn(`${p.name} (${p.riotId}): ${e.message}`);
  }
}

fs.writeFileSync(puuidFile, JSON.stringify(puuids, null, 1) + "\n");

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
