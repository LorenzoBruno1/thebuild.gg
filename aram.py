"""ARAM builds and tier list from data/aram (collect_aram.py).

Usage: python3 aram.py
Writes web/data/aram/{ChampionId}.json (items, boots, runes, spells, each with games and win rate) and
web/data/aram/_tierlist.json (every champion ranked S+ to D). Latest 2 patches, like the ranked builds.
"""
import collections, datetime, glob, gzip, json, os
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "web", "data", "aram")
KEEP_PATCHES = 2
MIN_GAMES = 150  # a champion below this has no ARAM page and no tier
PRIOR = 100  # win rates are pulled toward 50% by this many games, so small samples do not top the list
TIERS = [("S+", 0.05), ("S", 0.18), ("A", 0.40), ("B", 0.65), ("C", 0.87), ("D", 1.0)]  # share of champions at or above


def read(path):
    try:
        d = json.load(gzip.open(path))
    except (OSError, ValueError, EOFError):
        return None
    info = d.get("info", {})
    if info.get("queueId") != 450:
        return None
    return ".".join(info["gameVersion"].split(".")[:2]), [{
        "c": p["championId"], "win": p["win"], "items": [p[f"item{i}"] for i in range(6) if p[f"item{i}"]],
        "spells": tuple(sorted((p["summoner1Id"], p["summoner2Id"]))),
        "runes": rune_page(p["perks"]),
    } for p in info["participants"]]


def rune_page(perks):
    s = perks["styles"]
    prim = next(x for x in s if x["description"] == "primaryStyle")
    sub = next(x for x in s if x["description"] == "subStyle")
    st = perks["statPerks"]
    return (prim["style"], tuple(x["perk"] for x in prim["selections"]), sub["style"], tuple(x["perk"] for x in sub["selections"]),
            (st["offense"], st["flex"], st["defense"]))


def wr_adj(w, g):
    return (w + PRIOR * 0.5) / (g + PRIOR)


def tier_of(rank, total):
    return next(t for t, share in TIERS if (rank + 1) / total <= share)


assert [tier_of(i, 100) for i in (0, 4, 5, 50, 99)] == ["S+", "S+", "S", "B", "D"]
assert wr_adj(60, 100) == 0.55


def top(counter, wins, n, key=lambda k: k):
    return [{**key(k), "games": g, "winRate": round(wins[k] / g, 4)} for k, g in counter.most_common(n)]


def main():
    dd = json.load(open(os.path.join(ROOT, "web", "data", "ddragon.json")))
    items = json.load(open(os.path.join(ROOT, "web", "data", "items.json")))["items"]
    ids = {int(k): c["id"] for k, c in dd["champions"].items()}
    meta = dd["items"]
    boots = {int(i) for i, x in meta.items() if "Boots" in x["tags"] and x["gold"] > 300}
    finished = {int(i) for i, x in items.items() if not x["into"] and meta.get(i, {}).get("gold", 0) >= 900
                and not set(x["tags"]) & {"Consumable", "Trinket"} and int(i) not in boots}
    games, patches = [], collections.Counter()
    with ProcessPoolExecutor() as ex:
        for g in ex.map(read, glob.glob(os.path.join(ROOT, "data", "aram", "*.json.gz")), chunksize=200):
            if g:
                games.append(g)
                patches[g[0]] += 1
    keep = sorted(patches, key=lambda p: tuple(map(int, p.split("."))))[-KEEP_PATCHES:]
    games = [g for g in games if g[0] in keep]
    by = collections.defaultdict(list)
    for _, players in games:
        for p in players:
            if p["c"] in ids:
                by[ids[p["c"]]].append(p)
    os.makedirs(OUT, exist_ok=True)
    today, patch, total = datetime.date.today().isoformat(), keep[-1] if keep else None, len(games)
    rows = []
    for champ, ps in by.items():
        g, w = len(ps), sum(p["win"] for p in ps)
        if g < MIN_GAMES:
            continue
        it, itw, bo, bow, ru, ruw, sp, spw = (collections.Counter() for _ in range(8))
        for p in ps:
            for i in set(p["items"]):
                if i in finished:
                    it[i] += 1; itw[i] += p["win"]
                elif i in boots:
                    bo[i] += 1; bow[i] += p["win"]
            ru[p["runes"]] += 1; ruw[p["runes"]] += p["win"]
            sp[p["spells"]] += 1; spw[p["spells"]] += p["win"]
        out = {"patch": patch, "updated": today, "champion": champ, "games": g, "winRate": round(w / g, 4), "pickRate": round(g / total, 4),
               "items": top(it, itw, 12, lambda i: {"item": i}),
               "boots": top(bo, bow, 3, lambda i: {"item": i}),
               "runes": top(ru, ruw, 3, lambda r: {"primary": r[0], "keystone": r[1][0], "perks": list(r[1][1:]), "secondary": r[2], "perks2": list(r[3]), "shards": list(r[4])}),
               "spells": top(sp, spw, 3, lambda s: {"spells": list(s)})}
        with open(os.path.join(OUT, f"{champ}.json"), "w") as f:
            json.dump(out, f, separators=(",", ":"))
        rows.append({"id": champ, "g": g, "wr": round(w / g, 4), "pr": round(g / total, 4), "score": wr_adj(w, g)})
    rows.sort(key=lambda r: -r["score"])
    for i, r in enumerate(rows):
        r["tier"] = tier_of(i, len(rows))
        r["score"] = round(r["score"], 4)
    with open(os.path.join(OUT, "_tierlist.json"), "w") as f:
        json.dump({"patch": patch, "patches": {p: patches[p] for p in keep}, "updated": today, "games": total, "minGames": MIN_GAMES, "rows": rows}, f, separators=(",", ":"))
    print(f"{total} ARAM games on {keep}, {len(rows)} champions with a page")


if __name__ == "__main__":
    main()
