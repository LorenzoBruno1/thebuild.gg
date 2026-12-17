"""Collect Arena games (Rings of Wrath, queue 1750) for the Arena tier list (match summaries only, no timeline).

Usage: python3 collect_arena.py [target] [days]      e.g. python3 collect_arena.py 12000 14
Riot moved Arena to queue 1750 in 2026 (1700, 1710 and 1740 were earlier versions); its public queue list does not
have it yet. On patch 16.24 a game has 18 players in 6 teams of three, placed 1 to 6; Riot counts the top 3 as a win.
Arena has no ladder of its own, and most ranked players never play it: the first players come from the ranked ladders of
every tier in turn, then the other players of each Arena game saved are asked for their own Arena games. Each routing
cluster runs one thread. Saved to data/arena/<matchId>.json.gz. Resumable: what is on disk is skipped and counted.
"""
import collections, glob, gzip, json, os, sys, threading, time

import collect
from collect import CLUSTERS, get
from collect_ranks import TIERS, ladder

collect.SPACING = 1.22  # meant to run alone: the whole dev-key budget

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "arena")
QUEUE = 1750
PER_PLAYER = 5  # games taken from one player: more players, less weight on any one of them
MIN_DURATION = 300  # under 5 minutes it is a remake
WAITING = 5000  # players met in saved games, waiting to be asked; the oldest are dropped past this

lock = threading.Lock()
seen = set()
count = 0


def save(mid, match):
    path = os.path.join(OUT, mid + ".json.gz")
    with gzip.open(path + ".tmp", "wt") as f:
        json.dump(match, f)
    os.replace(path + ".tmp", path)  # atomic: a killed run never leaves a half file


def ranked_players(platforms):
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
    seeds = ranked_players(CLUSTERS[cluster])
    met = collections.deque(maxlen=WAITING)  # Arena players met in this cluster's games: asked before any new seed
    asked = set()
    while True:
        with lock:
            if count >= target:
                return
        puuid = met.popleft() if met else next(seeds, None)
        if puuid is None:
            return
        if puuid in asked:
            continue
        asked.add(puuid)
        taken = 0
        for mid in get(cluster, f"/lol/match/v5/matches/by-puuid/{puuid}/ids?queue={QUEUE}&startTime={start}&count=20") or []:
            if taken >= PER_PLAYER:
                break
            with lock:
                if mid in seen:
                    continue
                seen.add(mid)
            match = get(cluster, f"/lol/match/v5/matches/{mid}")
            if not match or match["info"]["queueId"] != QUEUE or match["info"]["gameDuration"] < MIN_DURATION:
                continue
            save(mid, match)
            taken += 1
            met.extend(p["puuid"] for p in match["info"]["participants"] if p.get("puuid") and p["puuid"] not in asked)
            with lock:
                count += 1
                n = count
            if n % 500 == 0:
                print(f"[{cluster}] {n} Arena games", flush=True)


def main(target=12000, days=14):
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
    main(int(a[0]) if a else 12000, int(a[1]) if len(a) > 1 else 14)
