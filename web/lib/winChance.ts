import type { Match, Timeline } from "@/lib/riot";
import SCALING from "@/data/scaling.json";

/**
 * A team's chances of winning, minute by minute, read from the game's timeline. Not a model trained on timelines (the
 * shared archives hold no timelines yet): a sum of weighted factors, each one a thing players read on the scoreboard,
 * turned into a chance with a logistic curve. The weights are set by hand so that common situations land where players
 * expect them (4 000 gold up at 15 minutes ≈ 75 %); the factors stay visible so the reader can judge.
 *
 * Factors, all from the side of `team`:
 * - gold: the team gold lead, weighed less as the game goes on (the same lead is worth less at 30 minutes than at 15);
 * - momentum: kills of the last five minutes, and who took the last Barons;
 * - towers and inhibitors (an inhibitor counts while it is down, five minutes);
 * - dragons: each one, the soul, the Elder's buff while it lasts;
 * - Baron: its buff while it lasts (three minutes);
 * - comps: the champions' win rate in long games minus in short ones (data/scaling.json), which favours the early
 *   comp before 25 minutes and the late comp after. It starts at nothing, peaks at 12 and 35 minutes, and never moves the
 *   chance by more than about 8 points on its own (±0.32 on the log-odds scale).
 */
export type WinFactor = "gold" | "momentum" | "towers" | "dragons" | "baron" | "comp";
export type WinMinute = { minute: number; chance: number; parts: Record<WinFactor, number> };

const C = SCALING.champions as Record<string, { short: number | null; long: number | null; shortGames: number; longGames: number }>;
/** A champion's late-game lean: long-game win rate minus short-game win rate, 0 without enough games. */
const lean = (id: number) => {
  const c = C[String(id)];
  return c && c.short != null && c.long != null && c.shortGames >= 100 && c.longGames >= 100 ? c.long - c.short : 0;
};
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/**
 * When the comps weigh, from −1 (the early comp's best moment) to +1 (the late comp's): nothing at minute 0, the early
 * comp's edge growing to its peak at 12 min, gone again at 25, then the late comp's edge growing to its peak at 35.
 */
const phase = (m: number) => (m <= 12 ? -m / 12 : m <= 25 ? -(25 - m) / 13 : Math.min(1, (m - 25) / 10));

export function winChances(m: Match, tl: Timeline, team: number): WinMinute[] {
  const ps = m.info.participants;
  // Timeline participant ids are 1 to 10, in the order of the match's participants.
  const side = (pid: number) => ps[pid - 1]?.teamId ?? (pid <= 5 ? 100 : 200);
  const mine = (pid: number) => side(pid) === team;
  const ids = ps.map((_, i) => i + 1);
  const comp = ps.reduce((n, p) => n + (p.teamId === team ? 1 : -1) * lean(p.championId), 0);

  const out: WinMinute[] = [];
  tl.frames.forEach((f, minute) => {
    if (minute < 1) return;
    const t = f.t;
    const gold = ids.reduce((n, pid, i) => n + (mine(pid) ? 1 : -1) * (f.gold[i] ?? 0), 0);
    const before = <E extends { t: number }>(list: E[]) => list.filter((e) => e.t <= t);

    const recent = before(tl.kills).filter((k) => k.t > t - 5 * 60_000 && k.killer > 0);
    const kills = recent.reduce((n, k) => n + (mine(k.killer) ? 1 : -1), 0);
    const barons = before(tl.monsters).filter((e) => e.kind === "BARON_NASHOR");
    const lastBarons = barons.slice(-2).reduce((n, e) => n + (e.team === team ? 1 : -1), 0);

    const lost = before(tl.buildings);
    const towers = lost.filter((b) => b.kind === "TOWER_BUILDING").reduce((n, b) => n + (b.lostBy === team ? -1 : 1), 0);
    const inhibs = lost.filter((b) => b.kind === "INHIBITOR_BUILDING" && b.t > t - 5 * 60_000).reduce((n, b) => n + (b.lostBy === team ? -1 : 1), 0);

    const drakes = before(tl.monsters).filter((e) => e.kind === "DRAGON");
    const plain = drakes.filter((e) => e.sub !== "ELDER_DRAGON");
    const count = (tm: number) => plain.filter((e) => e.team === tm).length;
    const foe = team === 100 ? 200 : 100;
    const soul = (count(team) >= 4 ? 1 : 0) - (count(foe) >= 4 ? 1 : 0);
    const elder = drakes.filter((e) => e.sub === "ELDER_DRAGON" && e.t > t - 150_000).reduce((n, e) => n + (e.team === team ? 1 : -1), 0);
    const baronBuff = barons.filter((e) => e.t > t - 180_000).reduce((n, e) => n + (e.team === team ? 1 : -1), 0);

    const parts: Record<WinFactor, number> = {
      gold: (2.2 * gold) / (2000 + 400 * minute),
      momentum: clamp(0.08 * kills, -0.8, 0.8) + 0.2 * lastBarons,
      towers: 0.12 * towers + 0.35 * inhibs,
      dragons: 0.1 * (count(team) - count(foe)) + 0.6 * soul + 1.2 * elder,
      baron: 0.8 * baronBuff,
      comp: clamp(comp * phase(minute), -0.32, 0.32),
    };
    const z = Object.values(parts).reduce((a, b) => a + b, 0);
    out.push({ minute, chance: 1 / (1 + Math.exp(-z)), parts });
  });
  return out;
}
