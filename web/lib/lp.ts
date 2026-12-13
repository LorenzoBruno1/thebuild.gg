import "server-only";
import fs from "node:fs";
import path from "node:path";

// Riot's API only gives a player's LP right now: there is no history endpoint. So, like the stats sites, we keep a
// snapshot each time a profile is opened and read the gain of a game from two snapshots that bracket it. Games played
// before we started watching (or several games between two visits) can only be estimated from the result.
//
// shortcut: one JSON file on disk, fine for a single local server. In production this belongs in D1 or KV.

const TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"];
const DIVS = ["IV", "III", "II", "I"];
const APEX_AT = TIERS.length * 400;
/** LP a typical game moves, used only where we have no snapshot. */
export const TYPICAL = 20;

/** A rank as one number on a single ladder: 100 per division, 400 per tier, Master and above continue from 2800. */
export const ladder = (tier: string, division: string, lp: number) => {
  const i = TIERS.indexOf(tier);
  return i < 0 ? APEX_AT + lp : i * 400 + Math.max(0, DIVS.indexOf(division)) * 100 + lp;
};
export const unladder = (v: number) => {
  const x = Math.max(0, Math.round(v));
  if (x >= APEX_AT) return { tier: "MASTER", division: "", lp: x - APEX_AT };
  return { tier: TIERS[Math.floor(x / 400)], division: DIVS[Math.floor((x % 400) / 100)], lp: x % 100 };
};

export type Snap = { t: number; v: number; g: number };
const FILE = path.join(process.cwd(), ".data", "lp.json");
type Store = Record<string, Snap[]>;
const read = (): Store => {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")) as Store; } catch { return {}; }
};

/** Notes the player's solo rank now (if it moved since the last note) and returns every note we have, oldest first. */
export function recordLp(puuid: string, v: number, games: number, now = Date.now()): Snap[] {
  const store = read();
  const list = store[puuid] ?? [];
  const last = list[list.length - 1];
  if (!last || last.v !== v || last.g !== games) {
    list.push({ t: now, v, g: games });
    store[puuid] = list.slice(-500);
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify(store));
    } catch {
      // read-only disk: the chart still works from estimates
    }
  }
  return list;
}

/** What the chart needs from a solo game. A finished game never changes, so these are kept on disk for good. */
export type SoloGame = {
  id: string; end: number; win: boolean; remake: boolean; championId: number; gone?: boolean;
  /** For the season statistics; absent on games stored before they existed (those are fetched again in the background). */
  role?: string; k?: number; d?: number; a?: number; dur?: number; side?: number;
};
const gamesFile = (puuid: string) => path.join(process.cwd(), ".data", `solo-${puuid.replace(/[^\w-]/g, "")}.json`);
export function readSolo(puuid: string): Record<string, SoloGame> {
  try { return JSON.parse(fs.readFileSync(gamesFile(puuid), "utf8")) as Record<string, SoloGame>; } catch { return {}; }
}
export function writeSolo(puuid: string, games: Record<string, SoloGame>) {
  try {
    fs.mkdirSync(path.dirname(gamesFile(puuid)), { recursive: true });
    fs.writeFileSync(gamesFile(puuid), JSON.stringify(games));
  } catch {
    // read-only disk: the games are simply asked again next time
  }
}

/** LP won or lost in one solo game: exact when two snapshots frame that game alone, otherwise the typical gain. */
export function gameDelta(snaps: Snap[], l: Pick<SoloGame, "end" | "win" | "remake">): { d: number; est: boolean } {
  if (l.remake) return { d: 0, est: false };
  let before: Snap | undefined, after: Snap | undefined;
  for (const s of snaps) {
    if (s.t <= l.end - 60_000) before = s; // the snapshot was taken before the game ended
    else if (!after) after = s;
  }
  if (before && after && after.g - before.g === 1) return { d: after.v - before.v, est: false };
  return { d: l.win ? TYPICAL : -TYPICAL, est: true };
}

export type LpPoint = { id: string; end: number; win: boolean; championId: number; d: number; est: boolean; v: number };

/**
 * The ladder value after each solo game, oldest first, walked back from the rank the player has now.
 * `start` is the value before the first game shown.
 */
export function lpSeries(lines: SoloGame[], snaps: Snap[], vNow: number): { start: number; points: LpPoint[] } {
  const games = lines.filter((l) => !l.remake).sort((a, b) => a.end - b.end);
  const deltas = games.map((l) => gameDelta(snaps, l));
  const points: LpPoint[] = [];
  let v = vNow;
  for (let i = games.length - 1; i >= 0; i--) {
    points.unshift({ id: games[i].id, end: games[i].end, win: games[i].win, championId: games[i].championId, ...deltas[i], v });
    v = Math.max(0, v - deltas[i].d);
  }
  return { start: v, points };
}

// The average ladder value of the other nine players of a game (their solo rank when we looked), per match id.
// Riot does not expose MMR; like the stats sites we estimate it from who the matchmaker puts you with.
const lobbyFile = (puuid: string) => path.join(process.cwd(), ".data", `lobby-${puuid.replace(/[^\w-]/g, "")}.json`);
export function readLobby(puuid: string): Record<string, number> {
  try { return JSON.parse(fs.readFileSync(lobbyFile(puuid), "utf8")) as Record<string, number>; } catch { return {}; }
}
export function writeLobby(puuid: string, lobby: Record<string, number>) {
  try {
    fs.mkdirSync(path.dirname(lobbyFile(puuid)), { recursive: true });
    fs.writeFileSync(lobbyFile(puuid), JSON.stringify(lobby));
  } catch {
    // read-only disk: asked again next time
  }
}

// The list of a player's solo game ids (most recent first) and when it was last read in full from Riot.
const idsFile = (puuid: string) => path.join(process.cwd(), ".data", `ids-${puuid.replace(/[^\w-]/g, "")}.json`);
export function readIds(puuid: string): { at: number; ids: string[] } {
  try { return JSON.parse(fs.readFileSync(idsFile(puuid), "utf8")) as { at: number; ids: string[] }; } catch { return { at: 0, ids: [] }; }
}
export function writeIds(puuid: string, list: { at: number; ids: string[] }) {
  try {
    fs.mkdirSync(path.dirname(idsFile(puuid)), { recursive: true });
    fs.writeFileSync(idsFile(puuid), JSON.stringify(list));
  } catch {
    // read-only disk
  }
}
