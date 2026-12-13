import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { SoloGame } from "./lp";

/**
 * Our own ranking per champion: every player thebuild.gg has looked up, ranked on each champion they play.
 * Riot has no such ladder; the big sites build theirs from the players they track, and so does this one
 * (it grows as more profiles are opened). Dev storage: a JSON file in .data/ (production: a database).
 */
export type LadderEntry = { name: string; tag: string; region: string; games: number; wins: number; k: number; d: number; a: number; v: number; at: number };
type Ladder = Record<string, Record<string, LadderEntry>>;

/** Fewer solo games than this on a champion: not ranked on it (one lucky game is not a main). */
export const MIN_GAMES = 5;

const file = path.join(process.cwd(), ".data", "champ-ladder.json");
const read = (): Ladder => { try { return JSON.parse(fs.readFileSync(file, "utf8")) as Ladder; } catch { return {}; } };
function write(l: Ladder) {
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(l)); } catch { /* read-only disk */ }
}

/** Stores the player's solo games per champion (twelve months) with their current solo rank (ladder value `v`). */
export function recordChampions(puuid: string, who: { name: string; tag: string; region: string }, v: number, games: SoloGame[]) {
  const per = new Map<number, LadderEntry>();
  for (const g of games) {
    if (g.remake || g.gone || !g.championId) continue;
    const e = per.get(g.championId) ?? { ...who, games: 0, wins: 0, k: 0, d: 0, a: 0, v, at: Date.now() };
    e.games++; if (g.win) e.wins++;
    e.k += g.k ?? 0; e.d += g.d ?? 0; e.a += g.a ?? 0;
    per.set(g.championId, e);
  }
  if (!per.size) return;
  const l = read();
  for (const [champ, e] of per) (l[champ] ??= {})[puuid] = e;
  write(l);
}

/** Rank on a champion among the players we know who played it at least MIN_GAMES times: by solo rank, then games, then win rate. */
export function champRanks(puuid: string): Map<number, { rank: number; total: number; games: number }> {
  const out = new Map<number, { rank: number; total: number; games: number }>();
  for (const [champ, players] of Object.entries(read())) {
    const me = players[puuid];
    if (!me || me.games < MIN_GAMES) continue;
    const field = Object.entries(players).filter(([, e]) => e.games >= MIN_GAMES)
      .sort(([, a], [, b]) => b.v - a.v || b.games - a.games || b.wins / b.games - a.wins / a.games);
    out.set(Number(champ), { rank: field.findIndex(([id]) => id === puuid) + 1, total: field.length, games: me.games });
  }
  return out;
}
