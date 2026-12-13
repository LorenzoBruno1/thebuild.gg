"""Pro player pages from the pro games (collect_pros.py).

Usage: python3 pros_pages.py
Writes web/data/pro/{slug}.json (champion pool and last games of every pro with enough games, all their accounts
together) and web/data/pro/_index.json. Riot IDs stay out of the files: a page names the player and team only.
"""
import collections, datetime, glob, gzip, json, os, re
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "web", "data", "pro")
MIN_GAMES = 10  # fewer solo queue games than this is not a champion pool
LAST = 20  # games listed on the page


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


assert slugify("Hide on bush") == "hide-on-bush" and slugify("V1per") == "v1per"


def read(path):
    try:
        m = json.load(gzip.open(path))["match"]
    except (OSError, ValueError, EOFError, KeyError):
        return None
    i = m["info"]
    ps = i["participants"]
    return m["metadata"]["matchId"], i["gameStartTimestamp"], ".".join(i["gameVersion"].split(".")[:2]), [{
        "puuid": p["puuid"], "c": p["championId"], "role": p.get("teamPosition") or "", "team": p["teamId"], "win": p["win"],
        "k": p["kills"], "d": p["deaths"], "a": p["assists"], "items": [p[f"item{n}"] for n in range(6) if p[f"item{n}"]],
        "keystone": p["perks"]["styles"][0]["selections"][0]["perk"],
    } for p in ps]


def main():
    dd = json.load(open(os.path.join(ROOT, "web", "data", "ddragon.json")))
    ids = {int(k): c["id"] for k, c in dd["champions"].items()}
    accounts = json.load(open(os.path.join(ROOT, "web", "data", "pros-all.json")))["players"]
    puuids = json.load(open(os.path.join(ROOT, "data", "pros", "_puuid.json")))
    # One pro = one name and team, every account of theirs pooled.
    who = {}
    for a in accounts:
        p = puuids.get(a["riotId"])
        if p:
            who[p["puuid"]] = (a["name"], a.get("team"), a["region"])
    games = collections.defaultdict(list)
    with ProcessPoolExecutor() as ex:
        for g in ex.map(read, glob.glob(os.path.join(ROOT, "data", "pros", "*.json.gz")), chunksize=200):
            if not g:
                continue
            mid, start, patch, ps = g
            for p in ps:
                if p["puuid"] in who and p["c"] in ids:
                    foe = next((q for q in ps if q["role"] and q["role"] == p["role"] and q["team"] != p["team"]), None)
                    games[who[p["puuid"]]].append({"match": mid, "at": start, "patch": patch, "champion": ids[p["c"]], "role": p["role"], "win": p["win"],
                                                   "k": p["k"], "d": p["d"], "a": p["a"], "items": p["items"], "keystone": p["keystone"],
                                                   "vs": ids.get(foe["c"]) if foe else None})
    os.makedirs(OUT, exist_ok=True)
    for f in glob.glob(os.path.join(OUT, "*.json")):
        os.remove(f)  # a pro who dropped under MIN_GAMES loses the page
    names = collections.Counter(slugify(k[0]) for k, v in games.items() if len(v) >= MIN_GAMES)
    index, today = [], datetime.date.today().isoformat()
    for (name, team, region), gs in games.items():
        if len(gs) < MIN_GAMES or not slugify(name):  # a name with no Latin letters has no URL yet
            continue
        gs.sort(key=lambda g: -g["at"])
        slug = slugify(name) if names[slugify(name)] == 1 else f"{slugify(name)}-{region.lower()}"  # two pros share a name: the region tells them apart
        pool = collections.defaultdict(lambda: [0, 0, 0, 0, 0])
        roles = collections.Counter(g["role"] for g in gs if g["role"])
        for g in gs:
            s = pool[g["champion"]]
            s[0] += 1; s[1] += g["win"]; s[2] += g["k"]; s[3] += g["d"]; s[4] += g["a"]
        champs = [{"champion": c, "games": s[0], "wins": s[1], "k": round(s[2] / s[0], 1), "d": round(s[3] / s[0], 1), "a": round(s[4] / s[0], 1)}
                  for c, s in sorted(pool.items(), key=lambda x: -x[1][0])]
        out = {"slug": slug, "name": name, "team": team, "region": region, "role": roles.most_common(1)[0][0] if roles else None,
               "updated": today, "games": len(gs), "wins": sum(g["win"] for g in gs), "lastGame": datetime.date.fromtimestamp(gs[0]["at"] / 1000).isoformat(),
               "patches": sorted({g["patch"] for g in gs}), "champions": champs, "recent": gs[:LAST]}
        with open(os.path.join(OUT, f"{slug}.json"), "w") as f:
            json.dump(out, f, separators=(",", ":"))
        index.append({"slug": slug, "name": name, "team": team, "region": region, "role": out["role"], "games": len(gs), "top": [c["champion"] for c in champs[:3]]})
    index.sort(key=lambda p: -p["games"])
    with open(os.path.join(OUT, "_index.json"), "w") as f:
        json.dump({"updated": today, "pros": index}, f, separators=(",", ":"))
    print(f"{len(index)} pro pages, {sum(len(v) for v in games.values())} pro games")


if __name__ == "__main__":
    main()
