"""Collect ranked solo games below Master, tier by tier, for the per-rank tier lists (match summaries only, no timeline).

Usage: python3 collect_ranks.py [target] [days]      e.g. python3 collect_ranks.py 20000 14
Each routing cluster runs one thread and always serves the tier that has the fewest games so far, so the tiers fill
evenly. Players come from the league ladders (division I to IV, page by page); a game is filed under the tier of the
player it was found through. Saved to data/ranked/<TIER>/<matchId>.json.gz. Resumable: counts come from the file names.
Master and above already exist in data/raw (collect.py).
"""
import glob, gzip, json, os, sys, threading, time

import collect
from collect import CLUSTERS, get

collect.SPACING = 1.22  # meant to run alone overnight: the whole dev-key budget

TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "ranked")
PER_PLAYER = 5  # games taken from one player: more players, less weight on any one of them

lock = threading.Lock()
seen = set()
counts = {t: 0 for t in TIERS}


def save(tier, mid, match):
    os.makedirs(os.path.join(OUT, tier), exist_ok=True)
    path = os.path.join(OUT, tier, mid + ".json.gz")
    with gzip.open(path + ".tmp", "wt") as f:
        json.dump(match, f)
    os.replace(path + ".tmp", path)  # atomic: a killed run never leaves a half file


def ladder(platforms, tier):
    """Players of a tier on these servers, one page of each division and server at a time."""
    for page in range(1, 1000):
        got = False
        for pf in platforms:
            for div in ("I", "II", "III", "IV"):
                entries = get(pf, f"/lol/league/v4/entries/RANKED_SOLO_5x5/{tier}/{div}?page={page}") or []
                got |= bool(entries)
                for e in entries:
                    if e.get("puuid"):
                        yield e["puuid"]
        if not got:
            return


def run(cluster, target, start):
    players = {t: ladder(CLUSTERS[cluster], t) for t in TIERS}
    while True:
        with lock:
            open_ = [t for t in TIERS if counts[t] < target and t in players]
            if not open_:
                return
            tier = min(open_, key=lambda t: counts[t])
        puuid = next(players[tier], None)
        if puuid is None:
            del players[tier]  # this cluster has no more players in that tier
            continue
        taken = 0
        for mid in get(cluster, f"/lol/match/v5/matches/by-puuid/{puuid}/ids?queue=420&startTime={start}&count=20") or []:
            if taken >= PER_PLAYER:
                break
            with lock:
                if mid in seen:
                    continue
                seen.add(mid)
            match = get(cluster, f"/lol/match/v5/matches/{mid}")
            if not match or match["info"]["gameDuration"] < 600:
                continue  # remakes say nothing about champions
            save(tier, mid, match)
            taken += 1
            with lock:
                counts[tier] += 1
                n = counts[tier]
            if n % 250 == 0:
                print(f"[{cluster}] {tier} {n} games · " + " ".join(f"{t[:4]} {counts[t]}" for t in TIERS), flush=True)


def main(target=20000, days=14):
    for path in glob.glob(os.path.join(OUT, "*", "*.json.gz")):
        tier = os.path.basename(os.path.dirname(path))
        seen.add(os.path.basename(path)[:-8])
        if tier in counts:
            counts[tier] += 1
    print(f"on disk: {counts}", flush=True)
    start = int(time.time()) - days * 86400
    threads = [threading.Thread(target=run, args=(c, target, start)) for c in CLUSTERS]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    print(f"DONE {counts}", flush=True)


if __name__ == "__main__":
    a = sys.argv[1:]
    main(int(a[0]) if a else 20000, int(a[1]) if len(a) > 1 else 14)
