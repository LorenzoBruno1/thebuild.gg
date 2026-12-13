"""Per-rank tier lists: data/ranked/<TIER>/*.json.gz (collect_ranks.py) -> web/data/tierlist/<TIER>.json.

Usage: python3 tierlist_ranks.py
For each tier, counts games, win rate, pick rate and lane matchups per champion and role on the two latest patches,
writes them in the shape of web/data/builds/*.json to data/ranked/<TIER>/_builds/, then lets web/scripts/tierlist.mjs
rank them exactly like the Master+ list. MASTER.json is a copy of web/data/tierlist.json (collect.py + analyze.py).
"""
import collections, glob, gzip, json, os, shutil, subprocess

ROOT = os.path.dirname(os.path.abspath(__file__))
IN, OUT = os.path.join(ROOT, "data", "ranked"), os.path.join(ROOT, "web", "data", "tierlist")
KEEP_PATCHES = 2
champs = json.load(open(os.path.join(ROOT, "web", "data", "ddragon.json")))["champions"]  # key -> {id, ...}


def ratio(a, b):
    return round(a / b, 3) if b else 0


def stats(paths):
    """Per champion: {role: games, wins, vs: {enemy key: [games, wins]}} on the latest patches, and games per patch."""
    games = []
    for path in paths:
        info = json.load(gzip.open(path))["info"]
        if info["gameDuration"] >= 600:
            games.append((".".join(info["gameVersion"].split(".")[:2]), info["participants"]))
    patches = collections.Counter(v for v, _ in games)
    keep = sorted(patches, key=lambda p: tuple(map(int, p.split("."))))[-KEEP_PATCHES:]
    out = collections.defaultdict(lambda: collections.defaultdict(lambda: {"games": 0, "wins": 0, "vs": collections.defaultdict(lambda: [0, 0])}))
    for v, parts in games:
        if v not in keep:
            continue
        for p in parts:
            role = p.get("teamPosition")
            if not role:
                continue
            r = out[p["championId"]][role]
            r["games"] += 1
            r["wins"] += p["win"]
            foe = next((q["championId"] for q in parts if q["teamId"] != p["teamId"] and q.get("teamPosition") == role), None)
            if foe:
                r["vs"][foe][0] += 1
                r["vs"][foe][1] += p["win"]
    return out, {p: patches[p] for p in keep}


def build_files(out, patches, dest):
    os.makedirs(dest, exist_ok=True)
    for f in glob.glob(os.path.join(dest, "*.json")):
        os.remove(f)
    total = sum(patches.values()) or 1  # pick rate: games of the champion-role per game played
    patch = max(patches, key=lambda p: tuple(map(int, p.split(".")))) if patches else ""
    for key, roles in out.items():
        c = champs.get(str(key))
        if not c:
            continue
        doc = {"patch": patch, "patches": patches, "champion": c["id"], "roles": {
            role: {"games": r["games"], "winRate": ratio(r["wins"], r["games"]), "pickRate": ratio(r["games"], total),
                   "vs": {str(e): {"games": a, "winRate": ratio(w, a)} for e, (a, w) in r["vs"].items() if a >= 5}}
            for role, r in roles.items()}}
        json.dump(doc, open(os.path.join(dest, c["id"] + ".json"), "w"))


def main():
    os.makedirs(OUT, exist_ok=True)
    shutil.copy(os.path.join(ROOT, "web", "data", "tierlist.json"), os.path.join(OUT, "MASTER.json"))
    for tier_dir in sorted(glob.glob(os.path.join(IN, "*"))):
        tier = os.path.basename(tier_dir)
        out, patches = stats(glob.glob(os.path.join(tier_dir, "*.json.gz")))
        if not patches:
            continue
        dest = os.path.join(tier_dir, "_builds")
        build_files(out, patches, dest)
        print(tier, end=": ", flush=True)
        subprocess.run(["node", os.path.join(ROOT, "web", "scripts", "tierlist.mjs"), dest, os.path.join(OUT, tier + ".json")], check=True)


if __name__ == "__main__":
    main()
