"""Collect every ranked solo game of the current patch played on the pro accounts of web/data/pros-all.json (pros_list.py).

Usage: python3 collect_pros.py [patch] [since]      e.g. python3 collect_pros.py 16.23 2026-11-17
One thread per routing cluster, strongest players first. Each game is saved with its timeline (item order) to
data/pros/<matchId>.json.gz, in the data/raw format: {"match", "timeline"}. Riot ID -> puuid answers are cached in
data/pros/_puuid.json (the pro an account belongs to). Resumable: games on disk are skipped.
"""
import datetime, glob, gzip, json, os, sys, threading, urllib.parse

import collect
from collect import get

collect.SPACING = 1.22  # runs alone: the whole dev-key budget

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "data", "pros")
PUUIDS = os.path.join(OUT, "_puuid.json")
# Region -> match cluster. Accounts are looked up on americas/europe/asia only (account-v1 has no sea host).
CLUSTER = {"EUW": "europe", "EUNE": "europe", "TR": "europe", "RU": "europe", "ME": "europe",
           "NA": "americas", "BR": "americas", "LAN": "americas", "LAS": "americas", "KR": "asia", "JP": "asia",
           "OCE": "sea", "VN": "sea", "TW": "sea", "PH": "sea", "SG": "sea", "TH": "sea"}

lock = threading.Lock()
seen, puuids = set(), {}
saved = {"games": 0}


def save(mid, match, timeline):
    path = os.path.join(OUT, mid + ".json.gz")
    with gzip.open(path + ".tmp", "wt") as f:
        json.dump({"match": match, "timeline": timeline}, f)
    os.replace(path + ".tmp", path)


def run(cluster, accounts, patch, start):
    for n, a in enumerate(accounts):
        rid = a["riotId"]
        with lock:
            puuid = puuids.get(rid)
        if puuid is None:
            name, _, tag = rid.partition("#")
            acc = get("asia" if cluster == "sea" else cluster,
                      f"/riot/account/v1/accounts/by-riot-id/{urllib.parse.quote(name)}/{urllib.parse.quote(tag)}")
            puuid = (acc or {}).get("puuid", "")
            with lock:
                puuids[rid] = {"puuid": puuid, "name": a["name"], "region": a["region"]}
        elif isinstance(puuid, dict):
            puuid = puuid["puuid"]
        if not puuid:
            continue
        ids, page = [], 0
        while True:
            got = get(cluster, f"/lol/match/v5/matches/by-puuid/{puuid}/ids?queue=420&startTime={start}&start={page}&count=100") or []
            ids += got
            if len(got) < 100:
                break
            page += 100
        for mid in ids:
            with lock:
                if mid in seen:
                    continue
                seen.add(mid)
            match = get(cluster, f"/lol/match/v5/matches/{mid}")
            if not match or not match["info"]["gameVersion"].startswith(patch + ".") or match["info"]["gameDuration"] < 600:
                continue
            save(mid, match, get(cluster, f"/lol/match/v5/matches/{mid}/timeline"))
            with lock:
                saved["games"] += 1
        if n % 25 == 0:
            with lock:
                json.dump(puuids, open(PUUIDS, "w"))
                print(f"[{cluster}] {n}/{len(accounts)} accounts · {saved['games']} new games", flush=True)


def main(patch="16.23", since="2026-11-17"):
    os.makedirs(OUT, exist_ok=True)
    if os.path.exists(PUUIDS):
        puuids.update(json.load(open(PUUIDS)))
    seen.update(os.path.basename(p)[:-8] for p in glob.glob(os.path.join(OUT, "*.json.gz")))
    start = int(datetime.datetime.fromisoformat(since).replace(tzinfo=datetime.timezone.utc).timestamp())
    players = json.load(open(os.path.join(ROOT, "web", "data", "pros-all.json")))["players"]
    by = {}
    for a in players:
        if a["region"] in CLUSTER:
            by.setdefault(CLUSTER[a["region"]], []).append(a)
    print(f"{len(players)} accounts, {len(seen)} games on disk: " + ", ".join(f"{c} {len(v)}" for c, v in by.items()), flush=True)
    threads = [threading.Thread(target=run, args=(c, v, patch, start)) for c, v in by.items()]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    json.dump(puuids, open(PUUIDS, "w"))
    print(f"DONE {saved['games']} new games, {len(seen)} seen", flush=True)


if __name__ == "__main__":
    a = sys.argv[1:]
    main(*a[:2])
