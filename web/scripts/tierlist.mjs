// One-off, run by hand after the builds are regenerated: node scripts/tierlist.mjs [buildsDir] [outFile]
// The arguments are for the per-rank tier lists (tierlist_ranks.py); without them: Master+ from data/builds.
// Reads data/builds/*.json (our own high-elo aggregates) and writes data/tierlist.json:
// one row per champion and role, with a tier from S+ to D ranked inside that role.
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(import.meta.dirname, "../data/builds");
const MIN_GAMES = 100; // below this a role is too rare to rank
const PRIOR = 500; // games of a 50% "prior": small samples are pulled toward 50%
const MATCHUP_MIN = 30; // games for a matchup to count as a counter
const MIN_SHARE = 0.1; // a role must be at least 10% of the champion's games: no off-meta picks

// Share of each role's ranked champions that lands in each tier, top down.
const TIERS = [["S+", 0.04], ["S", 0.14], ["A", 0.34], ["B", 0.62], ["C", 0.85], ["D", 1]];

const rows = [];
let patch = "", games = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json") && !f.startsWith("_"))) {
  const b = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  if (!b.roles) continue;
  patch ||= b.patch;
  games = Math.max(games, Object.values(b.patches ?? {}).reduce((a, n) => a + n, 0));
  const total = Object.values(b.roles).reduce((a, r) => a + r.games, 0);
  for (const [role, r] of Object.entries(b.roles)) {
    if (r.games < MIN_GAMES || r.games / total < MIN_SHARE) continue;
    // Smoothed win rate, plus a small bonus for popularity (up to 1.5 points at 15% pick rate):
    // a champion that wins while many people pick it is a safer pick than a niche one.
    const swr = (r.winRate * r.games + 0.5 * PRIOR) / (r.games + PRIOR);
    const score = swr * 100 + (Math.min(r.pickRate, 0.15) / 0.15) * 1.5;
    const counters = Object.entries(r.vs ?? {})
      .filter(([, v]) => v.games >= MATCHUP_MIN)
      .sort((a, b) => a[1].winRate - b[1].winRate)
      .slice(0, 3)
      .map(([key, v]) => ({ key, wr: v.winRate, g: v.games }));
    rows.push({ id: b.champion, role, g: r.games, wr: r.winRate, pr: r.pickRate, score: Math.round(score * 100) / 100, counters });
  }
}

for (const role of new Set(rows.map((r) => r.role))) {
  const list = rows.filter((r) => r.role === role).sort((a, b) => b.score - a.score);
  list.forEach((r, i) => {
    r.rank = i + 1;
    r.tier = TIERS.find(([, cut]) => (i + 1) / list.length <= cut)[0];
  });
}
rows.sort((a, b) => b.score - a.score);

// Lane counter picks: champion A beats B, both ranked in the same role, on a real sample.
const dd = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../data/ddragon.json"), "utf8"));
const idOfKey = (k) => dd.champions[k]?.id;
const inRole = new Set(rows.map((r) => `${r.id}|${r.role}`));
const picks = [];
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json") && !f.startsWith("_"))) {
  const b = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const [role, r] of Object.entries(b.roles ?? {})) {
    if (!inRole.has(`${b.champion}|${role}`)) continue;
    for (const [key, v] of Object.entries(r.vs ?? {})) {
      const foe = idOfKey(key);
      if (!foe || !inRole.has(`${foe}|${role}`) || v.games < 60 || v.winRate < 0.55) continue;
      const swr = (v.winRate * v.games + 0.5 * 100) / (v.games + 100);
      picks.push({ id: b.champion, role, vs: foe, wr: v.winRate, g: v.games, s: swr });
    }
  }
}
picks.sort((a, b) => b.s - a.s);

// Every build file counts the same set of games per patch.
const out = { patch, games, minGames: MIN_GAMES, rows, picks: picks.slice(0, 40).map(({ s, ...p }) => p) };
const outFile = process.argv[3] ? path.resolve(process.argv[3]) : path.resolve(import.meta.dirname, "../data/tierlist.json");
// A new patch: the list it replaces is kept beside it (tierlist.prev.json: patch, and each row's tier and rank),
// so the tier list page can say who went up and who went down. A rerun on the same patch leaves it alone.
if (fs.existsSync(outFile)) {
  const old = JSON.parse(fs.readFileSync(outFile, "utf8"));
  if (old.patch && old.patch !== patch) fs.writeFileSync(outFile.replace(/\.json$/, ".prev.json"), JSON.stringify({ patch: old.patch, rows: old.rows.map(({ id, role, tier, rank }) => ({ id, role, tier, rank })) }));
}
fs.writeFileSync(outFile, JSON.stringify(out));
console.log(`tierlist ${patch}: ${rows.length} champion-roles from ~${out.games.toLocaleString("en-US")} games`);
