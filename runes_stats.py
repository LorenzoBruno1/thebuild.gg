"""Rune-by-rune stats per champion and role, for the /runes pages.

Usage: python3 runes_stats.py
Writes web/data/runes/{ChampionId}.json: per role, every keystone, every minor rune, secondary tree and shard with
games and wins (high-elo ranked games in data/raw, same window as analyze.py), the keystone played against each lane
opponent, and what pros run on the champion (data/pros).
"""
import collections, datetime, glob, gzip, json, os
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "web", "data", "runes")
KEEP_PATCHES = 2
MIN_DURATION = 600
MIN_VS = 30  # games against one opponent before its keystone split is shown
MIN_VS_KS = 8  # games on one keystone against that opponent


def read(path, need_timeline=False):
    """One game -> (match id, patch, [(puuid, champ, role, team, win, keystone, perks, secondary tree, shards)]) or None."""
    try:
        d = json.load(gzip.open(path))
    except (OSError, ValueError, EOFError):
        return None
    if need_timeline and not d.get("timeline"):
        return None  # analyze.py skips these too: the rune counts then match the build page's game count
    m = d.get("match") or d
    info = m.get("info", {})
    if info.get("queueId") != 420 or info.get("gameDuration", 0) < MIN_DURATION:
        return None
    rows = []
    for p in info["participants"]:
        if not p.get("teamPosition") or "perks" not in p:
            continue
        st, sp = p["perks"]["styles"], p["perks"]["statPerks"]
        sel = [x["perk"] for x in st[0]["selections"]]
        rows.append((p["puuid"], p["championId"], p["teamPosition"], p["teamId"], p["win"], sel[0],
                     sel[1:] + [x["perk"] for x in st[1]["selections"]], st[1]["style"], [sp["offense"], sp["flex"], sp["defense"]]))
    return m["metadata"]["matchId"], ".".join(info["gameVersion"].split(".")[:2]), rows


def gw():
    return [0, 0]


def add(c, k, win):
    c[k][0] += 1
    c[k][1] += win


def ordered(c):
    return [[k, g, w] for k, (g, w) in sorted(c.items(), key=lambda x: -x[1][0])]


_c = collections.defaultdict(gw)
add(_c, 1, True), add(_c, 1, False), add(_c, 2, True)
assert ordered(_c) == [[1, 2, 1], [2, 1, 1]]


def main():
    dd = json.load(open(os.path.join(ROOT, "web", "data", "ddragon.json")))
    ids = {int(k): c["id"] for k, c in dd["champions"].items()}
    accounts = json.load(open(os.path.join(ROOT, "web", "data", "pros-all.json")))["players"]
    puuids = json.load(open(os.path.join(ROOT, "data", "pros", "_puuid.json")))
    pro = {puuids[a["riotId"]]["puuid"]: (a["name"], a.get("team")) for a in accounts if a["riotId"] in puuids}

    raw = glob.glob(f"{ROOT}/data/raw/*/*.json.gz")
    pros = glob.glob(f"{ROOT}/data/pros/*.json.gz")
    with ProcessPoolExecutor() as ex:
        ranked = [g for g in ex.map(read, raw, [True] * len(raw), chunksize=200) if g]
        progames = [g for g in ex.map(read, pros, chunksize=200) if g]
    patches = collections.Counter(g[1] for g in ranked)
    keep = set(sorted(patches, key=lambda p: tuple(map(int, p.split("."))))[-KEEP_PATCHES:])

    R = collections.defaultdict(lambda: {"games": 0, "ks": collections.defaultdict(gw), "perks": collections.defaultdict(gw),
                                         "trees": collections.defaultdict(gw), "shards": [collections.defaultdict(gw) for _ in range(3)],
                                         "vs": collections.defaultdict(lambda: collections.defaultdict(gw))})
    seen = set()
    for mid, patch, rows in ranked:
        if patch not in keep or mid in seen:
            continue
        seen.add(mid)
        by = {(r[2], r[3]): r for r in rows}
        for _, c, role, team, win, ks, perks, tree, shards in rows:
            x = R[(c, role)]
            x["games"] += 1
            add(x["ks"], ks, win)
            add(x["trees"], tree, win)
            for p in perks:
                add(x["perks"], p, win)
            for i, s in enumerate(shards):
                add(x["shards"][i], s, win)
            foe = by.get((role, 300 - team))
            if foe:
                add(x["vs"][foe[1]], ks, win)

    P = collections.defaultdict(lambda: {"ks": collections.defaultdict(gw), "players": collections.Counter()})
    pseen = set()
    for mid, patch, rows in progames:
        if patch not in keep or mid in pseen:
            continue
        pseen.add(mid)
        for puuid, c, role, _, win, ks, *_ in rows:
            if puuid in pro:
                add(P[(c, role)]["ks"], ks, win)
                P[(c, role)]["players"][(*pro[puuid], ks)] += 1

    out = collections.defaultdict(dict)
    for (c, role), x in R.items():
        if c not in ids or x["games"] < 20:
            continue
        vs = {}
        for foe, ks in x["vs"].items():
            if foe in ids and sum(g for g, _ in ks.values()) >= MIN_VS:
                vs[ids[foe]] = [k for k in ordered(ks) if k[1] >= MIN_VS_KS][:3]
        p = P.get((c, role))
        out[ids[c]][role] = {
            "games": x["games"], "keystones": ordered(x["ks"]), "perks": {k: v for k, v in x["perks"].items()},
            "trees": ordered(x["trees"]), "shards": [ordered(s) for s in x["shards"]], "vs": {k: v for k, v in vs.items() if v},
            **({"pros": {"keystones": ordered(p["ks"]),
                         "players": [[n, t, k, g] for (n, t, k), g in p["players"].most_common(8)]}} if p else {}),
        }
    os.makedirs(OUT, exist_ok=True)
    day = datetime.date.today().isoformat()
    latest = max(keep, key=lambda p: tuple(map(int, p.split("."))))
    for cid, roles in out.items():
        with open(os.path.join(OUT, f"{cid}.json"), "w") as f:
            json.dump({"patch": latest, "patches": sorted(keep), "updated": day, "champion": cid, "roles": roles}, f, separators=(",", ":"))
    print(f"{len(seen)} ranked games, {len(pseen)} pro games, patches {sorted(keep)} -> {len(out)} champions")


if __name__ == "__main__":
    main()
