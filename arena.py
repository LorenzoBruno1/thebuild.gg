"""Arena tier list from data/arena (collect_arena.py).

Usage: python3 arena.py
Writes web/data/arena/_tierlist.json: every champion with enough games, ranked S+ to D by its average placement, pulled
toward the overall average when the sample is small. Latest 2 patches, like the ARAM list.
Each row: games, average placement, top half rate (top 3 of 6 teams on patch 16.24, what Riot counts as a win), first
place rate, and pick rate (share of games with this champion in them: a champion shows up at most once per game).
"""
import collections, datetime, glob, gzip, json, os
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "web", "data", "arena")
QUEUE = 1750
KEEP_PATCHES = 2
MIN_GAMES = 100  # a champion below this has no tier
PRIOR = 60  # placements are pulled toward the average by this many games, so small samples do not top the list
TIERS = [("S+", 0.05), ("S", 0.18), ("A", 0.40), ("B", 0.65), ("C", 0.87), ("D", 1.0)]  # share of champions at or above


def read(path):
    try:
        d = json.load(gzip.open(path))
    except (OSError, ValueError, EOFError):
        return None
    info = d.get("info", {})
    if info.get("queueId") != QUEUE:
        return None
    ps = [(p["championId"], p.get("placement") or p.get("subteamPlacement")) for p in info["participants"]]
    teams = len({p.get("playerSubteamId") for p in info["participants"]})
    if teams < 2:
        return None  # no teams recorded: a broken game
    return ".".join(info["gameVersion"].split(".")[:2]), teams, [(c, pl) for c, pl in ps if pl]


def adj(total, g, mean):
    """Average placement pulled toward the overall mean by PRIOR games (lower is better)."""
    return (total + PRIOR * mean) / (g + PRIOR)


def tier_of(rank, total):
    return next(t for t, share in TIERS if (rank + 1) / total <= share)


assert [tier_of(i, 100) for i in (0, 4, 5, 50, 99)] == ["S+", "S+", "S", "B", "D"]
assert adj(3 * 60, 60, 5) == 4


def main():
    dd = json.load(open(os.path.join(ROOT, "web", "data", "ddragon.json")))
    ids = {int(k): c["id"] for k, c in dd["champions"].items()}
    games, patches, sizes = [], collections.Counter(), collections.Counter()
    with ProcessPoolExecutor() as ex:
        for g in ex.map(read, glob.glob(os.path.join(ROOT, "data", "arena", "*.json.gz")), chunksize=200):
            if g:
                games.append(g)
                patches[g[0]] += 1
    keep = sorted(patches, key=lambda p: tuple(map(int, p.split("."))))[-KEEP_PATCHES:]
    games = [g for g in games if g[0] in keep]
    by = collections.defaultdict(list)
    for _, teams, players in games:
        sizes[teams] += 1
        for c, pl in players:
            if c in ids:
                by[ids[c]].append((pl, pl <= teams // 2))
    every = [pl for ps in by.values() for pl, _ in ps]
    mean = sum(every) / len(every) if every else 0
    total = len(games)
    rows = []
    for champ, ps in by.items():
        g = len(ps)
        if g < MIN_GAMES:
            continue
        place = sum(pl for pl, _ in ps)
        rows.append({"id": champ, "g": g, "avg": round(place / g, 3), "top": round(sum(top for _, top in ps) / g, 4),
                     "first": round(sum(pl == 1 for pl, _ in ps) / g, 4), "pr": round(g / total, 4), "score": adj(place, g, mean)})
    rows.sort(key=lambda r: r["score"])
    for i, r in enumerate(rows):
        r["tier"] = tier_of(i, len(rows))
        r["score"] = round(r["score"], 3)
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "_tierlist.json"), "w") as f:
        json.dump({"patch": keep[-1] if keep else None, "patches": {p: patches[p] for p in keep}, "updated": datetime.date.today().isoformat(),
                   "games": total, "teams": sizes.most_common(1)[0][0] if sizes else None, "avgPlace": round(mean, 3),
                   "minGames": MIN_GAMES, "rows": rows}, f, separators=(",", ":"))
    print(f"{total} Arena games on {keep} ({dict(sizes)} teams), {len(rows)} champions ranked")


if __name__ == "__main__":
    main()
