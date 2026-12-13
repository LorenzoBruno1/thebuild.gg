"""Collect ARAM games (queue 450) for the ARAM builds and tier list (match summaries only, no timeline).

Usage: python3 collect_aram.py [target] [days]      e.g. python3 collect_aram.py 60000 14
ARAM has no ladder of its own: players are taken from the ranked ladders of every tier in turn (Iron to Diamond), so
the sample spreads over all skill levels. Each routing cluster runs one thread. Saved to data/aram/<matchId>.json.gz.
Resumable: what is on disk is skipped and counted.
"""
import glob, gzip, json, os, sys, threading, time

import collect
from collect import CLUSTERS, get
from collect_ranks import TIERS, ladder

collect.SPACING = 1.22  # meant to run alone: the whole dev-key budget

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "aram")
PER_PLAYER = 5  # games taken from one player: more players, less weight on any one of them
MIN_DURATION = 480  # ARAM is short, but under 8 minutes it is a remake or a surrender at 5

lock = threading.Lock()
seen = set()
count = 0


def save(mid, match):
    path = os.path.join(OUT, mid + ".json.gz")
    with gzip.open(path + ".tmp", "wt") as f:
        json.dump(match, f)
    os.replace(path + ".tmp", path)  # atomic: a killed run never leaves a half file


def players(platforms):
    """Ranked players of every tier, one of each tier in turn."""
    ladders = [ladder(platforms, t) for t in TIERS]
    while ladders:
        for lad in list(ladders):
            p = next(lad, None)
            if p:
                yield p
            else:
                ladders.remove(lad)  # that tier has no more players on these servers


def run(cluster, target, start):
    global count
    for puuid in players(CLUSTERS[cluster]):
        if count >= target:
            return
        taken = 0
        for mid in get(cluster, f"/lol/match/v5/matches/by-puuid/{puuid}/ids?queue=450&startTime={start}&count=20") or []:
            if taken >= PER_PLAYER:
                break
            with lock:
                if mid in seen:
                    continue
                seen.add(mid)
            match = get(cluster, f"/lol/match/v5/matches/{mid}")
            if not match or match["info"]["gameDuration"] < MIN_DURATION:
                continue
            save(mid, match)
            taken += 1
            with lock:
                count += 1
                n = count
            if n % 500 == 0:
                print(f"[{cluster}] {n} ARAM games", flush=True)


def main(target=60000, days=14):
    global count
    os.makedirs(OUT, exist_ok=True)
    for path in glob.glob(os.path.join(OUT, "*.json.gz")):
        seen.add(os.path.basename(path)[:-8])
    count = len(seen)
    print(f"on disk: {count}", flush=True)
    start = int(time.time()) - days * 86400
    threads = [threading.Thread(target=run, args=(c, target, start)) for c in CLUSTERS]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    print(f"DONE {count}", flush=True)


if __name__ == "__main__":
    a = sys.argv[1:]
    main(int(a[0]) if a else 60000, int(a[1]) if len(a) > 1 else 14)
