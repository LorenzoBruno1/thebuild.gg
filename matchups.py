"""Lane matchups from every ranked game we hold (Master+ raw, per-rank summaries, pro games).

Usage: python3 matchups.py
Writes web/data/matchups/{ChampionId}.json: per role, per lane opponent (Data Dragon id), games, wins, kills, deaths,
assists and gold. Read by /counters and /matchup pages. Same patch window as analyze.py (last 2 patches).
"""
import collections, datetime, glob, gzip, json, os
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "web", "data", "matchups")
KEEP_PATCHES = 2
MIN_DURATION = 600  # remakes and early surrenders say nothing about a lane
MIN_PAIR = 20  # fewer games than this is noise: left out of the files
FILES = [*glob.glob(f"{ROOT}/data/raw/*/*.json.gz"), *glob.glob(f"{ROOT}/data/ranked/*/*.json.gz"), *glob.glob(f"{ROOT}/data/pros/*.json.gz")]


def read(path):
    """One game -> (match id, patch, [(champ, role, team, win, k, d, a, gold)]) or None."""
    try:
        d = json.load(gzip.open(path))
    except (OSError, ValueError, EOFError):
        return None
    info = (d.get("match") or d).get("info", {})
    if info.get("queueId") != 420 or info.get("gameDuration", 0) < MIN_DURATION:
        return None
    mid = (d.get("match") or d)["metadata"]["matchId"]
    patch = ".".join(info["gameVersion"].split(".")[:2])
    return mid, patch, [(p["championId"], p["teamPosition"], p["teamId"], p["win"], p["kills"], p["deaths"], p["assists"], p["goldEarned"])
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
    stats = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0, 0, 0, 0, 0])))
    for _, patch, players in games:
        if patch not in keep:
            continue
        for me, foe in pairs(players):
            if me[0] in ids and foe[0] in ids:
                s = stats[ids[me[0]]][me[1]][ids[foe[0]]]
                s[0] += 1; s[1] += me[3]; s[2] += me[4]; s[3] += me[5]; s[4] += me[6]; s[5] += me[7]
    os.makedirs(OUT, exist_ok=True)
    today = datetime.date.today().isoformat()
    patch = keep[-1]
    for champ, roles in stats.items():
        out = {r: {foe: {"g": s[0], "w": s[1], "k": round(s[2] / s[0], 1), "d": round(s[3] / s[0], 1), "a": round(s[4] / s[0], 1), "gold": round(s[5] / s[0])}
                   for foe, s in sorted(v.items(), key=lambda x: -x[1][0]) if s[0] >= MIN_PAIR} for r, v in roles.items()}
        with open(os.path.join(OUT, f"{champ}.json"), "w") as f:
            json.dump({"patch": patch, "patches": {p: patches[p] for p in keep}, "updated": today, "champion": champ, "roles": out}, f, separators=(",", ":"))
    n = collections.Counter()
    for roles in stats.values():
        for v in roles.values():
            for s in v.values():
                n[next((k for k in (500, 200, 100) if s[0] >= k), 0)] += 1
    print(f"{len(games)} games read, kept patches {keep}, {len(stats)} champions; matchups by size: {dict(n)}")


if __name__ == "__main__":
    main()
