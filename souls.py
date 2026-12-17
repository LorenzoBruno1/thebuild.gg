"""Win rate per dragon soul, per champion, from the high-elo games in data/raw (all roles together).

Usage: python3 souls.py
Writes web/data/souls.json: {"games": games read, "champions": {championId: {soul: {"games", "winRate"}}}}, where games
are the games in which the champion's team took that soul. The soul comes from the timeline's DRAGON_SOUL_GIVEN event
for team 100 or 200 (the event for team 0 only announces the soul of the map), or else from the team's fourth elemental
dragon. Read by the "Dragon souls" block of the champion pages (web/components/ChampionStats.tsx).
Needs the games on this computer: python3 data_sync.py pull.
"""
import collections, datetime, glob, gzip, json, os, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
# Names in DRAGON_SOUL_GIVEN events and dragon subtypes, to the names the site uses.
SOUL = {"cloud": "cloud", "air": "cloud", "mountain": "mountain", "earth": "mountain", "infernal": "infernal", "fire": "infernal",
        "ocean": "ocean", "water": "ocean", "hextech": "hextech", "chemtech": "chemtech"}


def soul_of(name):
    return SOUL.get(str(name).lower().replace("_dragon", ""))


def main():
    v = json.load(urllib.request.urlopen("https://ddragon.leagueoflegends.com/api/versions.json"))[0]
    champs = {int(c["key"]): c["id"] for c in json.load(urllib.request.urlopen(
        f"https://ddragon.leagueoflegends.com/cdn/{v}/data/en_US/champion.json"))["data"].values()}
    count = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0]))  # champion -> soul -> [games, wins]
    games = 0
    for path in glob.glob(os.path.join(ROOT, "data", "raw", "*", "*.json.gz")):
        d = json.load(gzip.open(path))
        info = d["match"]["info"]
        if not d["timeline"] or info["gameDuration"] < 600:
            continue
        games += 1
        taker, soul, dragons = None, None, collections.Counter()
        for f in d["timeline"]["info"]["frames"]:
            for e in f["events"]:
                # teamId 0 announces which soul the map turned into; 100 or 200 is the team that took it.
                if e["type"] == "DRAGON_SOUL_GIVEN" and e.get("teamId") in (100, 200) and soul_of(e.get("name")):
                    taker, soul = e.get("teamId"), soul_of(e.get("name"))
                elif e["type"] == "ELITE_MONSTER_KILL" and e.get("monsterType") == "DRAGON" and e.get("monsterSubType") != "ELDER_DRAGON":
                    team = e.get("killerTeamId")
                    dragons[team] += 1
                    if dragons[team] == 4 and not soul and soul_of(e.get("monsterSubType")):
                        taker, soul = team, soul_of(e.get("monsterSubType"))
        if not soul:
            continue
        for p in info["participants"]:
            if p["teamId"] == taker and p["championId"] in champs:
                c = count[champs[p["championId"]]][soul]
                c[0] += 1
                c[1] += p["win"]
    out = {"updated": datetime.date.today().isoformat(), "games": games,
           "champions": {ch: {s: {"games": g, "winRate": round(w / g, 3)} for s, (g, w) in sorted(by.items())}
                         for ch, by in sorted(count.items())}}
    with open(os.path.join(ROOT, "web", "data", "souls.json"), "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print(f"{games} games, {len(out['champions'])} champions")


if __name__ == "__main__":
    main()
