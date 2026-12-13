import "server-only";

// LOCAL DESIGN MOCK — never committed. Active only when RIOT_MOCK=1.
// Answers every Riot API URL with fictional but well-formed data, so every page can be designed offline.

type P = { champ: number; team: 100 | 200; name: string; s: [number, number]; key: number; style: number; sub: number; tier: string; div: string; lp: number; w: number; l: number };

// Searched player is always the first one (Ahri mid).
const PLAYERS: P[] = [
  { champ: 103, team: 100, name: "Pixel Demo#MOCK", s: [4, 14], key: 8112, style: 8100, sub: 8200, tier: "DIAMOND", div: "II", lp: 64, w: 112, l: 94 },
  { champ: 516, team: 100, name: "Forge Lord#EUW", s: [4, 12], key: 8437, style: 8400, sub: 8300, tier: "EMERALD", div: "I", lp: 22, w: 80, l: 77 },
  { champ: 64, team: 100, name: "Blind Monk#0007", s: [4, 11], key: 8010, style: 8000, sub: 8100, tier: "DIAMOND", div: "III", lp: 88, w: 140, l: 121 },
  { champ: 145, team: 100, name: "Void Huntress#KSA", s: [4, 7], key: 8008, style: 8000, sub: 8100, tier: "DIAMOND", div: "IV", lp: 12, w: 63, l: 50 },
  { champ: 412, team: 100, name: "Lantern Boy#HOOK", s: [4, 3], key: 8439, style: 8400, sub: 8300, tier: "MASTER", div: "I", lp: 147, w: 210, l: 188 },
  { champ: 122, team: 200, name: "Noxus Axe#DUNK", s: [4, 12], key: 8010, style: 8000, sub: 8400, tier: "DIAMOND", div: "I", lp: 41, w: 95, l: 70 },
  { champ: 254, team: 200, name: "Piltover Fist#VI", s: [4, 11], key: 8005, style: 8000, sub: 8300, tier: "DIAMOND", div: "II", lp: 5, w: 77, l: 79 },
  { champ: 134, team: 200, name: "Dark Sovereign#ORB", s: [4, 14], key: 8229, style: 8200, sub: 8300, tier: "EMERALD", div: "II", lp: 70, w: 54, l: 51 },
  { champ: 222, team: 200, name: "Zap Zap#BOOM", s: [4, 7], key: 8008, style: 8000, sub: 8100, tier: "", div: "", lp: 0, w: 0, l: 0 },
  { champ: 89, team: 200, name: "Radiant Dawn#SUN", s: [4, 14], key: 8439, style: 8400, sub: 8300, tier: "DIAMOND", div: "II", lp: 33, w: 101, l: 99 },
];
const puuid = (i: number) => `mock-puuid-${i}`;
const ME = puuid(0);

// Deterministic pseudo-random so the page looks the same on every reload.
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const BAN_IDS = [157, 238, 84, 555, 875, 266, 360, 91, 777, 950];
const startedAt = Date.now() - 14 * 60_000 - 23_000;

function activeGame() {
  return {
    gameId: 7000000001, gameMode: "CLASSIC", gameQueueConfigId: 420, gameStartTime: startedAt, gameLength: Math.round((Date.now() - startedAt) / 1000),
    bannedChampions: BAN_IDS.map((championId, i) => ({ championId, teamId: i < 5 ? 100 : 200, pickTurn: i + 1 })),
    participants: PLAYERS.map((p, i) => ({
      championId: p.champ, teamId: p.team, riotId: p.name, puuid: puuid(i), spell1Id: p.s[0], spell2Id: p.s[1], bot: false,
      perks: { perkIds: [p.key, 0, 0, 0, 0, 0, 5008, 5008, 5011], perkStyle: p.style, perkSubStyle: p.sub },
    })),
  };
}

// Match history: the searched player rotates through a small champion pool.
const POOL = [
  { champ: 103, pos: "MIDDLE", items: [6655, 3089, 4645, 3020, 3157, 3135], key: 8112, style: 8100 },
  { champ: 134, pos: "MIDDLE", items: [6655, 3089, 4645, 3020, 3135, 3157], key: 8229, style: 8200 },
  { champ: 145, pos: "BOTTOM", items: [3124, 3115, 3006, 3153, 3089, 3026], key: 8008, style: 8000 },
  { champ: 1, pos: "MIDDLE", items: [6653, 3089, 3020, 4645, 3157, 3135], key: 8112, style: 8100 },
];
const FILL = [516, 64, 412, 122, 254, 222, 89, 86, 236, 117, 11, 498, 23, 25, 99, 266, 245, 104, 497, 51];
const POS = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"];
const NAMES = ["Kite Master", "Frog Prince", "Late Bloomer", "Ward Bot", "Tilt Proof", "Mid Diff", "Gank Plz", "Solo Carry", "Baron Call", "Flash Ready"];

function match(n: number) {
  const r = rng(n * 7919 + 13);
  const mine = POOL[n % POOL.length];
  const myWin = r() < 0.58;
  const duration = 1380 + Math.floor(r() * 900);
  const end = Date.now() - (n * 3 + 1) * 60 * 60_000 - Math.floor(r() * 40) * 60_000;
  const others = [...FILL].sort(() => r() - 0.5).filter((c) => c !== mine.champ).slice(0, 9);
  const participants = Array.from({ length: 10 }, (_, i) => {
    const isMe = i === 0;
    const team = i < 5 ? 100 : 200;
    const win = team === 100 ? myWin : !myWin;
    const pos = isMe ? mine.pos : POS[(i % 5 + (mine.pos === "MIDDLE" ? 0 : 0)) % 5];
    const k = Math.floor(r() * (win ? 12 : 7)), d = Math.floor(r() * (win ? 5 : 9)) + 1, a = Math.floor(r() * 14);
    const items = isMe ? mine.items : POOL[Math.floor(r() * POOL.length)].items;
    const cut = Math.floor(3 + r() * 4);
    return {
      puuid: isMe ? ME : `mock-other-${n}-${i}`, teamId: team, win, championId: isMe ? mine.champ : others[i - 1],
      teamPosition: pos, riotIdGameName: isMe ? "Pixel Demo" : NAMES[(n + i) % NAMES.length], riotIdTagline: isMe ? "MOCK" : "EUW",
      kills: k, deaths: d, assists: a, totalMinionsKilled: 120 + Math.floor(r() * 140), neutralMinionsKilled: Math.floor(r() * 20),
      visionScore: 12 + Math.floor(r() * 40), totalDamageDealtToChampions: 9000 + Math.floor(r() * 30000), goldEarned: 8000 + Math.floor(r() * 9000),
      champLevel: 13 + Math.floor(r() * 5), gameEndedInEarlySurrender: false,
      item0: cut > 0 ? items[0] : 0, item1: cut > 1 ? items[1] : 0, item2: cut > 2 ? items[2] : 0, item3: cut > 3 ? items[3] : 0,
      item4: cut > 4 ? items[4] : 0, item5: cut > 5 ? items[5] : 0, item6: 3340,
      summoner1Id: 4, summoner2Id: isMe ? 14 : [12, 11, 14, 7, 3][i % 5],
      perks: { styles: [{ style: isMe ? mine.style : 8000, selections: [{ perk: isMe ? mine.key : 8010 }] }] },
    };
  });
  // Our team always lists the searched player in their role slot order.
  return {
    metadata: { matchId: `EUW1_MOCK${n}` },
    info: {
      gameCreation: end - duration * 1000, gameDuration: duration, gameEndTimestamp: end, queueId: 420,
      teams: [100, 200].map((teamId) => ({
        teamId, objectives: Object.fromEntries(["tower", "dragon", "baron", "horde", "riftHerald"].map((o) => [o, { kills: Math.floor(r() * (o === "tower" ? 10 : 4)) }])),
      })),
      participants,
    },
  };
}

export function mockRiot(url: string): unknown {
  const u = new URL(url);
  const path = u.pathname;
  let m;
  if ((m = path.match(/\/riot\/account\/v1\/accounts\/by-riot-id\/([^/]+)\/([^/]+)/))) {
    return { puuid: ME, gameName: decodeURIComponent(m[1]), tagLine: decodeURIComponent(m[2]) };
  }
  if (path.includes("/spectator/v5/active-games/by-summoner/")) {
    return path.endsWith(ME) ? activeGame() : null;
  }
  if (path.includes("/summoner/v4/summoners/by-puuid/")) return { profileIconId: 4644, summonerLevel: 487 };
  if ((m = path.match(/\/league\/v4\/entries\/by-puuid\/(.+)$/))) {
    const i = Number(m[1].replace("mock-puuid-", ""));
    const p = PLAYERS[Number.isFinite(i) ? i : 0];
    if (!p?.tier) return [];
    return [{ queueType: "RANKED_SOLO_5x5", tier: p.tier, rank: p.div, leaguePoints: p.lp, wins: p.w, losses: p.l }];
  }
  if ((m = path.match(/\/champion-mastery\/v4\/champion-masteries\/by-puuid\/([^/]+)\/by-champion\//))) {
    const i = Number(m[1].replace("mock-puuid-", ""));
    return { championPoints: [310000, 42000, 96000, 1800, 61000, 240000, 9000, 55000, 130000, 27000][Number.isFinite(i) ? i % 10 : 0] };
  }
  if (path.match(/\/match\/v5\/matches\/by-puuid\/.+\/ids/)) {
    const count = Number(u.searchParams.get("count") ?? 20);
    return Array.from({ length: count }, (_, n) => `EUW1_MOCK${n}`);
  }
  if ((m = path.match(/\/match\/v5\/matches\/EUW1_MOCK(\d+)$/))) return match(Number(m[1]));
  return null;
}
