"""Build web/data/pros-all.json (the pro accounts we follow) from trackingthepros.com, which lists ~2,300 pros worldwide.

Usage: python3 pros_list.py
Reads the player list, then each player's page for their active solo queue accounts ("[EUW] Name#TAG"), one page
every PAUSE seconds. Pages already read are cached in data/pros/_ttp.json, so a rerun only reads new players.
Keeps only what the site shows: display name, team, region, Riot ID. Strongest players first.
"""
import html, json, os, re, time, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(ROOT, "data", "pros", "_ttp.json")
OUT = os.path.join(ROOT, "web", "data", "pros-all.json")
SITE = "https://www.trackingthepros.com"
PAUSE = 0.6
REGIONS = {"EUW", "EUNE", "TR", "RU", "ME", "NA", "BR", "LAN", "LAS", "KR", "JP", "OCE", "VN", "TW", "PH", "SG", "TH"}
ROW = re.compile(r"<tr ?(class='inactive_account')?\s*><td><b>\[([A-Z]+)\]</b>\s*([^<]+#[^<]+)</td>")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "X-Requested-With": "XMLHttpRequest"})
    for tries in range(4):
        try:
            return urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
        except Exception as e:
            print("retry", url, e, flush=True)
            time.sleep(5 * (tries + 1))
    return ""


def accounts(page):
    """Active accounts of a player page: [(region, 'Name#TAG')]."""
    return [(reg, html.unescape(rid).strip()) for inactive, reg, rid in ROW.findall(page) if not inactive and reg in REGIONS]


assert accounts("<tr ><td><b>[EUW]</b> Kaori#EUW33</td><td>x</td></tr><tr class='inactive_account'><td><b>[KR]</b> a#KR1</td>") == [("EUW", "Kaori#EUW33")]


def main():
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    players = json.loads(fetch(f"{SITE}/d/list_players?filter_region=ALL&filter_role=ALL&filter_subs=0&draw=1&start=0&length=5000"))["data"]
    print(f"{len(players)} players on trackingthepros", flush=True)
    for i, p in enumerate(players):
        key = str(p["id"])
        if key not in cache:
            cache[key] = accounts(fetch(f"{SITE}/player/{p['name_plug']}/"))
            time.sleep(PAUSE)
            if i % 100 == 0:
                json.dump(cache, open(CACHE, "w"))
                print(f"{i}/{len(players)} pages", flush=True)
    json.dump(cache, open(CACHE, "w"))
    players.sort(key=lambda p: -(p.get("rankHighNum") or 0))
    rows = [{"name": p["name"], **({"team": p["team_name"]} if p.get("team_name") else {}), "region": reg, "riotId": rid}
            for p in players for reg, rid in cache.get(str(p["id"]), [])]
    doc = json.load(open(OUT))
    doc["source"] = "trackingthepros.com, active accounts only"
    doc["players"] = rows
    with open(OUT, "w") as f:
        json.dump(doc, f, ensure_ascii=False, indent=0)
    print(f"{len(rows)} accounts from {len(players)} players -> {OUT}", flush=True)


if __name__ == "__main__":
    main()
