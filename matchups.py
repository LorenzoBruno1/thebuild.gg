"""Lane matchups from every ranked game we hold (Master+ raw, per-rank summaries, pro games).

Usage: python3 matchups.py
Writes web/data/matchups/{ChampionId}.json: per rank tier, per role, per lane opponent (Data Dragon id), summed games,
wins, kills, deaths, assists and gold. Read by /counters and /matchup pages through web/lib/matchups.ts, which adds tiers
up into the rank filter's buckets. Same patch window as analyze.py (last 2 patches).
Tier MASTER is exactly analyze.py's sample (data/raw games with a timeline), so a duel's Master+ numbers match the
build card's. OTHER holds what fits no tier (raw games without a timeline, pro games): counted in "All ranks" only.
"""
import collections, datetime, glob, gzip, json, os
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "web", "data", "matchups")
KEEP_PATCHES = 2
MIN_DURATION = 600  # remakes and early surrenders say nothing about a lane
MIN_PAIR = 20  # fewer games than this is noise: left out of the files
FILES = [*glob.glob(f"{ROOT}/data/raw/*/*.json.gz"), *glob.glob(f"{ROOT}/data/ranked/*/*.json.gz"), *glob.glob(f"{ROOT}/data/pros/*.json.gz")]  # raw first: a game seen twice keeps its raw tier


def tier_of(path, d):
    parts = path.split(os.sep)
    if parts[-3] == "raw":
        return "MASTER" if d.get("timeline") else "OTHER"
    return parts[-2] if parts[-3] == "ranked" else "OTHER"


def read(path):
    """One game -> (match id, patch, tier, [(champ, role, team, win, k, d, a, gold)]) or None."""
    try:
        d = json.load(gzip.open(path))
    except (OSError, ValueError, EOFError):
        return None
    info = (d.get("match") or d).get("info", {})
    if info.get("queueId") != 420 or info.get("gameDuration", 0) < MIN_DURATION:
        return None
    mid = (d.get("match") or d)["metadata"]["matchId"]
    patch = ".".join(info["gameVersion"].split(".")[:2])
    return mid, patch, tier_of(path, d), [(p["championId"], p["teamPosition"], p["teamId"], p["win"], p["kills"], p["deaths"], p["assists"], p["goldEarned"])
                        for p in info["participants"] if p.get("teamPosition")]


def pairs(players):
    """Each player facing the enemy in the same position."""
    by = {(p[1], p[2]): p for p in players}
    for p in players:
        foe = by.get((p[1], 300 - p[2]))
        if foe:
            yield p, foe


assert [(a[0], b[0]) for a, b in pairs([(1, "TOP", 100, True, 0, 0, 0, 0), (2, "TOP", 200, False, 0, 0, 0, 0), (3, "MIDDLE", 100, True, 0, 0, 0, 0)])] == [(1, 2), (2, 1)]


def main():
    dd = json.load(open(os.path.join(ROOT, "web", "data", "ddragon.json")))
    ids = {int(k): c["id"] for k, c in dd["champions"].items()}
    games, seen, patches = [], set(), collections.Counter()
    with ProcessPoolExecutor() as ex:
        for g in ex.map(read, FILES, chunksize=200):
            if g and g[0] not in seen:  # a pro game can also sit in raw/: count it once
                seen.add(g[0])
                games.append(g)
                patches[g[1]] += 1
    keep = sorted(patches, key=lambda p: tuple(map(int, p.split("."))))[-KEEP_PATCHES:]
    # champ -> role -> foe -> tier -> [games, wins, kills, deaths, assists, gold] (sums)
    stats = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0, 0, 0, 0, 0]))))
    for _, patch, tier, players in games:
        if patch not in keep:
            continue
        for me, foe in pairs(players):
            if me[0] in ids and foe[0] in ids:
                s = stats[ids[me[0]]][me[1]][ids[foe[0]]][tier]
                s[0] += 1; s[1] += me[3]; s[2] += me[4]; s[3] += me[5]; s[4] += me[6]; s[5] += me[7]
    os.makedirs(OUT, exist_ok=True)
    today = datetime.date.today().isoformat()
    patch = keep[-1]
    for champ, roles in stats.items():
        out = {r: {foe: dict(t) for foe, t in v.items() if sum(x[0] for x in t.values()) >= MIN_PAIR} for r, v in roles.items()}
        with open(os.path.join(OUT, f"{champ}.json"), "w") as f:
            json.dump({"patch": patch, "patches": {p: patches[p] for p in keep}, "updated": today, "champion": champ, "tiers": out}, f, separators=(",", ":"))
    n = collections.Counter()
    for roles in stats.values():
        for v in roles.values():
            for t in v.values():
                g = t["MASTER"][0] if "MASTER" in t else 0
                n[next((k for k in (500, 200, 100, 50) if g >= k), 0)] += 1
    print(f"{len(games)} games read, kept patches {keep}, {len(stats)} champions; Master+ matchups by size: {dict(n)}")


if __name__ == "__main__":
    main()
