"""Collect high-elo ranked games until every champion has TARGET games with a full timeline.

Usage: python3 collect.py [target] [days] [patch]      e.g. python3 collect.py 100 30, or python3 collect.py 1000 5 16.24
With a patch, only games of that patch count toward TARGET and get a timeline (a new patch starts again from zero).
Walks Challenger -> Grandmaster -> Master players of every server, best LP first, one thread per Riot
routing cluster (each has its own rate limit). Every match summary is saved; the timeline is fetched only
if one of its 10 champions still has fewer than TARGET games. Resumable: counts are rebuilt from data/raw.
"""
import glob, gzip, json, os, sys, threading, time, urllib.error, urllib.request

CLUSTERS = {"europe": ["euw1", "eun1", "tr1", "ru", "me1"], "americas": ["na1", "br1", "la1", "la2"],
            "asia": ["kr", "jp1"], "sea": ["oc1", "sg2", "tw2", "vn2"]}
ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, "data", "raw")
KEY = os.environ.get("RIOT_API_KEY") or dict(
    l.strip().split("=", 1) for l in open(os.path.join(ROOT, ".env")) if "=" in l)["RIOT_API_KEY"]

lock = threading.Lock()
counts = {}  # championId -> games with timeline
seen = set()  # match ids already on disk or in flight
PATCH = ""  # e.g. "16.24": only games of this patch count; empty = every patch


def on_patch(match):
    return not PATCH or match["info"]["gameVersion"].startswith(PATCH + ".")


# Seconds between two calls to the same host. Riot counts a dev key per host: 100 calls / 2 min.
# 1.5 leaves ~20 calls for the site on the same key; 1.22 uses the whole budget (nobody browsing).
SPACING = 1.5
_slots, _pace = {}, threading.Lock()


def get(host, path):
    while True:
        with _pace:  # book the next free slot of this host; the time a request takes counts toward the wait
            now = time.monotonic()
            slot = max(now, _slots.get(host, 0) + SPACING)
            _slots[host] = slot
        time.sleep(slot - now)
        req = urllib.request.Request(f"https://{host}.api.riotgames.com{path}",
                                     headers={"X-Riot-Token": KEY, "User-Agent": "build-collector/0.1"})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429 or e.code >= 500:
                time.sleep(int(e.headers.get("Retry-After", 10)))
                continue
            if e.code in (400, 404):  # 400: a malformed Riot ID in a list; skip it, not the whole run
                return None
            print(f"STOP {e.code} on {host}{path}: {e.read().decode()[:200]} (key expired? update .env and rerun)", flush=True)
            os._exit(1)
        except (urllib.error.URLError, TimeoutError):
            time.sleep(10)


def save(mid, match, timeline):
    out = os.path.join(RAW, mid.split("_")[0].lower())
    os.makedirs(out, exist_ok=True)
    path = os.path.join(out, mid + ".json.gz")
    with gzip.open(path + ".tmp", "wt") as f:
        json.dump({"match": match, "timeline": timeline}, f)
    os.replace(path + ".tmp", path)  # atomic: a killed run never leaves a half file


def load_existing():
    # shortcut: re-reads every file at start (~1 min per 10k games); keep an index file if startup gets slow
    for path in glob.glob(os.path.join(RAW, "*", "*.json.gz")):
        seen.add(os.path.basename(path)[:-8])
        d = json.load(gzip.open(path))
        if d["timeline"] and on_patch(d["match"]):
            for p in d["match"]["info"]["participants"]:
                counts[p["championId"]] = counts.get(p["championId"], 0) + 1


def missing(champs, target):
    return [c for c in champs if counts.get(c, 0) < target]


def run(cluster, champs, target, start):
    players = []
    for pf in CLUSTERS[cluster]:
        for tier in ("challenger", "grandmaster", "master"):
            league = get(pf, f"/lol/league/v4/{tier}leagues/by-queue/RANKED_SOLO_5x5")
            players += [(e["leaguePoints"], pf, e["puuid"]) for e in (league or {}).get("entries", [])]
    players.sort()  # ascending: pop() gives the best LP
    print(f"[{cluster}] {len(players)} Master+ players", flush=True)
    follow, visited, n = [], set(), 0  # follow = players seen on a rare champion: likely mains, crawled first

    while follow or players:
        lp, pf, puuid = follow.pop() if follow else players.pop()
        if puuid in visited:
            continue
        visited.add(puuid)
        n += 1
        ids = get(cluster, f"/lol/match/v5/matches/by-puuid/{puuid}/ids?queue=420&startTime={start}&count=100") or []
        for mid in ids:
            with lock:
                if not missing(champs, target):
                    return
                if mid in seen:
                    continue
                seen.add(mid)
            match = get(cluster, f"/lol/match/v5/matches/{mid}")
            if not match:
                continue
            parts = match["info"]["participants"]
            remake = parts[0].get("gameEndedInEarlySurrender") or match["info"]["gameDuration"] < 600
            with lock:
                keep = not remake and on_patch(match) and any(counts.get(p["championId"], 0) < target for p in parts)
            timeline = get(cluster, f"/lol/match/v5/matches/{mid}/timeline") if keep else None
            save(mid, match, timeline)
            with lock:
                if timeline:
                    for p in parts:
                        counts[p["championId"]] = counts.get(p["championId"], 0) + 1
                rare = set(sorted(missing(champs, target), key=lambda c: counts.get(c, 0))[:30])
            for p in parts:
                if p["championId"] in rare and p.get("puuid") and p["puuid"] not in visited:
                    follow.append(("follow " + p["championName"], mid.split("_")[0].lower(), p["puuid"]))
        with lock:
            left = missing(champs, target)
        print(f"[{cluster}] player {n} ({pf} {lp}{'' if str(lp).startswith('follow') else ' LP'}): "
              f"{len(left)} champions under {target}, {len(follow)} rare-champion players queued", flush=True)


def main(target=100, days=30, patch=""):
    global PATCH
    PATCH = patch
    req = urllib.request.Request("https://ddragon.leagueoflegends.com/api/versions.json", headers={"User-Agent": "build-collector/0.1"})
    v = json.load(urllib.request.urlopen(req))[0]
    req = urllib.request.Request(f"https://ddragon.leagueoflegends.com/cdn/{v}/data/en_US/champion.json", headers={"User-Agent": "build-collector/0.1"})
    names = {int(c["key"]): c["name"] for c in json.load(urllib.request.urlopen(req))["data"].values()}
    load_existing()
    print(f"{len(seen)} games on disk, patch {PATCH or 'any'}, {len(missing(names, target))}/{len(names)} champions under {target}", flush=True)

    start = int(time.time()) - days * 86400
    threads = [threading.Thread(target=run, args=(c, list(names), target, start)) for c in CLUSTERS]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    left = sorted((counts.get(c, 0), names[c]) for c in missing(names, target))
    print("DONE" if not left else f"Pool exhausted, still short: {left}", flush=True)


if __name__ == "__main__":
    a = sys.argv[1:]
    main(int(a[0]) if a else 100, int(a[1]) if len(a) > 1 else 30, a[2] if len(a) > 2 else "")
