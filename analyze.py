"""Turn data/raw games into per-champion build files (format: vault/Projet/Master prompt UI V1.md).

Usage: python3 analyze.py
Writes web/data/builds/{championKey}.json and web/data/builds/_profiles.json (enemy-profile tags measured from games).
"""
import collections, datetime, glob, gzip, json, os, statistics, urllib.request, zlib

import comp_model

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "web", "data", "builds")  # read by the site and by gen_vault.py
DD = "https://ddragon.leagueoflegends.com"
KEEP_PATCHES = 2  # builds are computed on the most recent patches only
MIN_SIT = 10  # min games under a condition before an item can be called situational


def dd(path):
    req = urllib.request.Request(f"{DD}/{path}", headers={"User-Agent": "build-collector/0.1"})
    return json.load(urllib.request.urlopen(req, timeout=60))


def skill_priority(seq):
    """'QWEQQRQWQ...' -> 'Q>W>E' : order in which Q/W/E got their 5th point (ties: points at level 18)."""
    got, done = collections.Counter(), []
    for s in seq:
        got[s] += 1
        if s != "R" and got[s] == 5:
            done.append(s)
    rest = sorted("QWE", key=lambda s: (-got[s], seq.find(s) % 99))  # ties: first leveled first
    return ">".join(done + [s for s in rest if s not in done])


assert skill_priority("QWEQQRQWQWRWWEEREE") == "Q>W>E"
assert skill_priority("QEW") == "Q>E>W"


LEAD = 1000  # gold lead over the lane opponent that counts as ahead / behind


def lane_state(mine, theirs, t):
    """'ahead' / 'even' / 'behind' vs the lane opponent at the minute of a purchase (None if unknown)."""
    if not mine or not theirs:
        return None
    m = min(t // 60000, len(mine) - 1, len(theirs) - 1)
    diff = mine[m] - theirs[m]
    return "ahead" if diff >= LEAD else "behind" if diff <= -LEAD else "even"


assert lane_state([0, 3000], [0, 1500], 90_000) == "ahead" and lane_state([0, 1000], [0, 1500], 61_000) == "even"


def game_state(rows, champs):
    """How the 2nd and 3rd completed items change with the lane lead at the moment they are bought."""
    out = {"lead": LEAD}
    dec = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))  # state -> slot -> item counts
    wins = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    for g in rows:
        for slot in (1, 2):
            if len(g["legend"]) > slot and g["legend_state"][slot]:
                st, it = g["legend_state"][slot], g["legend"][slot]
                dec[st][slot][it] += 1
                wins[st][slot][it] += g["win"]
    for st in ("ahead", "even", "behind"):
        out[st] = {name: {"games": sum(dec[st][slot].values()),
                          "picks": [{"item": i, "games": k, "share": ratio(k, sum(dec[st][slot].values())), "winRate": ratio(wins[st][slot][i], k)}
                                    for i, k in dec[st][slot].most_common(3)]}
                   for slot, name in ((1, "secondItem"), (2, "thirdItem"))}
    shifts = []
    for slot, name in ((1, "secondItem"), (2, "thirdItem")):
        na, nb = sum(dec["ahead"][slot].values()), sum(dec["behind"][slot].values())
        if na < 10 or nb < 10:
            continue
        for i in set(dec["ahead"][slot]) | set(dec["behind"][slot]):
            a, b = dec["ahead"][slot][i] / na, dec["behind"][slot][i] / nb
            if abs(a - b) >= 0.10 and dec["ahead"][slot][i] + dec["behind"][slot][i] >= 5:
                shifts.append({"item": i, "slot": name, "aheadShare": round(a, 3), "behindShare": round(b, 3),
                               "favoredWhen": "ahead" if a > b else "behind", "aheadGames": na, "behindGames": nb})
    out["shifts"] = sorted(shifts, key=lambda x: -abs(x["aheadShare"] - x["behindShare"]))
    return out


def matchup_state(rows):
    """Per lane opponent: most common 2nd item when ahead vs when behind (only with 3+ decisions each)."""
    res = {}
    for st in ("ahead", "behind"):
        c = collections.Counter(g["legend"][1] for g in rows if len(g["legend"]) > 1 and g["legend_state"][1] == st)
        i, k = c.most_common(1)[0] if c else (None, 0)
        if sum(c.values()) >= 5 and k >= 3:  # below that it is one player's habit, not a matchup rule
            res[st] = {"secondItem": i, "games": k, "of": sum(c.values())}
    return res


def skill_order(seqs):
    """Most common level-up path, as long as at least 20% of the games (and 20+) reached that level."""
    for n in range(18, 9, -1):
        c = collections.Counter(s[:n] for s in seqs if len(s) >= n)
        if sum(c.values()) >= max(20, 0.2 * len(seqs)):
            return c.most_common(1)[0][0]
    return collections.Counter(seqs).most_common(1)[0][0]


assert skill_order(["QWEQQRQWQWRWWEEREE"] * 30 + ["QWEQQRQWQW"] * 150) == "QWEQQRQWQWRWWEEREE"[:10]
assert skill_order(["QWEQQRQWQWRWWEEREE"] * 30 + ["QWEQQRQWQW"] * 10) == "QWEQQRQWQWRWWEEREE"


LANE = {"TOP": "TOP", "MIDDLE": "MIDDLE", "BOTTOM": "BOTTOM", "UTILITY": "BOTTOM"}


# Jungle camps of the blue team in game units (blue base bottom left). Red-team positions are mirrored onto these.
CAMP_XY = {"blue": (3821, 8101), "gromp": (2288, 8448), "wolves": (3783, 6495),
           "raptors": (7061, 5325), "red": (7762, 4011), "krugs": (8394, 2641)}
RIFT = 14870


def start_camp(pos, team):
    """The camp a jungler waits at one minute in (camps spawn later), as if on the blue side. None if not at one."""
    x, y = (pos["x"], pos["y"]) if team == 100 else (RIFT - pos["x"], RIFT - pos["y"])
    camp, xy = min(CAMP_XY.items(), key=lambda c: (c[1][0] - x) ** 2 + (c[1][1] - y) ** 2)
    return camp if (xy[0] - x) ** 2 + (xy[1] - y) ** 2 < 1500 ** 2 else None


assert start_camp({"x": 3700, "y": 8000}, 100) == "blue" and start_camp({"x": RIFT - 7700, "y": RIFT - 4000}, 200) == "red"
assert start_camp({"x": 7400, "y": 7400}, 100) is None  # mid lane


def gank_profile(rows):
    """When a jungler gets a first kill in a lane (before 10:00) and which lane it is; where they start their clear.
    firstGank: lane of the first kill they take part in before 10:00 (a successful gank, not an attempt), share of the
    games that have one, and the win rate of those games. starts: the camp they stand at at 1:00, with its win rate."""
    firsts = [r["first"] for r in rows if r["first"] is not None]
    lanes = collections.Counter(l for r in rows for l in r["lanes"])
    total = sum(lanes.values()) or 1
    ganked = [r for r in rows if r["lanes"]]
    started = [r for r in rows if r.get("start")]
    by = lambda rs, key, values: {v: {"share": ratio(len(g := [r for r in rs if key(r) == v]), len(rs)), "winRate": ratio(sum(r["win"] for r in g), len(g))}
                                  for v in values if any(key(r) == v for r in rs)}
    return {"games": len(rows), "firstKill": round(statistics.median(firsts) / 60000, 2) if firsts else None,
            "before4": ratio(sum(t < 240_000 for t in firsts), len(rows)),
            "lanes": {l: ratio(lanes[l], total) for l in ("TOP", "MIDDLE", "BOTTOM")},
            "firstGank": by(ganked, lambda r: r["lanes"][0], ("TOP", "MIDDLE", "BOTTOM")),
            "starts": by(started, lambda r: r["start"], CAMP_XY)}


def first_back(rows, min_games=10):
    """What is bought on the first back when even, after a kill (more kills than deaths) or after a death."""
    out = {}
    for st in ("even", "kill", "death"):
        trips = [g["first_back"] for g in rows if g["first_back"] and g["first_back"][0] == st]
        if len(trips) < min_games:
            continue
        c = collections.Counter(t[1] for t in trips)
        out[st] = {"games": len(trips), "minute": round(statistics.median(t[2] for t in trips) / 60000, 1),
                   "picks": [{"items": list(items), "games": k, "share": ratio(k, len(trips))} for items, k in c.most_common(3)]}
    return out


def ratio(a, b):
    return round(a / b, 3) if b else 0


def top(counter, wins, total, n, key):
    return [dict(key(k), games=g, winRate=ratio(wins[k], g), share=ratio(g, total)) for k, g in counter.most_common(n)]


def main():
    v = dd("api/versions.json")[0]
    champs = {int(c["key"]): c for c in dd(f"cdn/{v}/data/en_US/champion.json")["data"].values()}
    items = dd(f"cdn/{v}/data/en_US/item.json")["data"]
    sr = {int(i): it for i, it in items.items() if it.get("maps", {}).get("11") and it["gold"]["purchasable"]}
    boots = {i for i, it in sr.items() if "Boots" in it.get("tags", []) and it["gold"]["total"] > 300}
    legendary = {i for i, it in sr.items() if not it.get("into") and it["gold"]["total"] >= 2200 and i not in boots}

    recipe = {i: {int(c) for c in it.get("from", [])} for i, it in sr.items()}
    gear = {i for i, it in sr.items() if not {"Consumable", "Trinket"} & set(it.get("tags", [])) and it["gold"]["total"] > 0}  # no potions, wards, trinkets
    junglers = []  # one row per jungler-game: when and where the early lane kills happen
    games = []  # one row per participant
    stats = collections.defaultdict(lambda: collections.Counter())  # championId -> summed per-minute stats
    patches = collections.Counter()
    for path in glob.glob(os.path.join(ROOT, "data", "raw", "*", "*.json.gz")):
        d = json.load(gzip.open(path))
        info = d["match"]["info"]
        if info["gameDuration"] < 600:
            continue
        mins = info["gameDuration"] / 60
        ver = ".".join(info["gameVersion"].split(".")[:2])
        patches[ver] += 1
        parts = info["participants"]
        for p in parts:
            s = stats[p["championId"]]
            s["n"] += 1
            s["magic"] += p["magicDamageDealtToChampions"]
            s["phys"] += p["physicalDamageDealtToChampions"]
            s["heal"] += (p.get("totalHeal", 0) + p.get("totalHealsOnTeammates", 0)) / mins
            s["cc"] += p.get("timeCCingOthers", 0) / mins
            s["mitig"] += (p.get("damageSelfMitigated", 0) + p.get("totalDamageTaken", 0)) / mins
        if not d["timeline"]:
            continue
        pid = {tp["participantId"]: tp["puuid"] for tp in d["timeline"]["info"]["participants"]}
        buys, skills = collections.defaultdict(list), collections.defaultdict(str)
        kills, deaths = collections.defaultdict(list), collections.defaultdict(list)
        takedowns = []  # (time, victim, everyone credited): to see where junglers get their first lane kills
        for f in d["timeline"]["info"]["frames"]:
            for e in f["events"]:
                if e["type"] == "CHAMPION_KILL":
                    if e.get("killerId") in pid:
                        kills[pid[e["killerId"]]].append(e["timestamp"])
                    if e.get("victimId") in pid:
                        deaths[pid[e["victimId"]]].append(e["timestamp"])
                        takedowns.append((e["timestamp"], pid[e["victimId"]],
                                          {pid[k] for k in [e.get("killerId"), *e.get("assistingParticipantIds", [])] if k in pid}))
                    continue
                if e.get("participantId") not in pid:  # 0 = no player (e.g. minion/turret events)
                    continue
                if e["type"] == "ITEM_PURCHASED":
                    buys[pid[e["participantId"]]].append((e["timestamp"], e["itemId"]))
                elif e["type"] == "ITEM_UNDO" and buys[pid[e["participantId"]]]:
                    b = buys[pid[e["participantId"]]]
                    if b[-1][1] == e.get("beforeId"):
                        b.pop()
                elif e["type"] == "SKILL_LEVEL_UP" and e.get("levelUpType") == "NORMAL":
                    skills[pid[e["participantId"]]] += "QWER"[e["skillSlot"] - 1]
        frames = d["timeline"]["info"]["frames"]
        gold = {pid[k]: [f["participantFrames"].get(str(k), {}).get("totalGold", 0) for f in frames] for k in pid}
        who = {q["puuid"]: q for q in parts}
        for p in parts:
            if p.get("teamPosition") == "JUNGLE":
                # early lane kills: the jungler is credited, the victim is an enemy laner, before 10:00
                early = [(t, LANE[who[v]["teamPosition"]]) for t, v, credit in takedowns
                         if t < 600_000 and p["puuid"] in credit and who[v]["teamId"] != p["teamId"] and who[v].get("teamPosition") in LANE]
                pos = frames[1]["participantFrames"].get(str(p["participantId"]), {}).get("position") if len(frames) > 1 else None
                junglers.append(dict(champ=p["championId"], keystone=p["perks"]["styles"][0]["selections"][0]["perk"], win=p["win"],
                                     first=early[0][0] if early else None, lanes=[l for _, l in early],
                                     start=start_camp(pos, p["teamId"]) if pos else None))
        for p in parts:
            if not p.get("teamPosition"):
                continue
            b = buys[p["puuid"]]
            first_buy = {}
            for t, i in b:
                if i in legendary and i not in first_buy:
                    first_buy[i] = t
            opp = next((q["puuid"] for q in parts if q["teamId"] != p["teamId"] and q["teamPosition"] == p["teamPosition"]), None)
            states = [lane_state(gold.get(p["puuid"]), gold.get(opp), t) for t in first_buy.values()]
            # first back: the first shopping trip after the start, and whether the player was up or down in kills
            t0 = next((t for t, i in b if t >= 90_000), None)
            trip = tuple(sorted(i for t, i in b if t0 is not None and t0 <= t <= t0 + 45_000 and i in gear))
            fb = None
            if trip and t0 < 12 * 60_000:
                k, dd_ = sum(t < t0 for t in kills[p["puuid"]]), sum(t < t0 for t in deaths[p["puuid"]])
                fb = ("kill" if k > dd_ else "death" if dd_ > k else "even", trip, t0)
            boots_buy = next(((t, i) for t, i in b if i in boots), None)
            # per finished item (and boots): how long before finishing it each direct component was first bought (ms)
            leads, prev = {}, 0
            for x, done in first_buy.items():
                first = {}
                for t, i in b:
                    # only what was bought since the previous item: a Pickaxe bought for item 1 is not a part of item 2
                    if prev < t <= done and i in recipe[x]:
                        first.setdefault(i, done - t)
                leads[x], prev = first, done
            if boots_buy:
                leads[boots_buy[1]] = {}
                for t, i in b:
                    if t <= boots_buy[0] and i in recipe[boots_buy[1]]:
                        leads[boots_buy[1]].setdefault(i, boots_buy[0] - t)
            perks = p["perks"]["styles"]
            games.append(dict(
                match=d["match"]["metadata"]["matchId"], patch=ver, champ=p["championId"], role=p["teamPosition"], win=p["win"], team=p["teamId"],
                enemies=[q["championId"] for q in parts if q["teamId"] != p["teamId"]],
                allies=[q["championId"] for q in parts if q["teamId"] == p["teamId"] and q is not p],
                lane=next((q["championId"] for q in parts if q["teamId"] != p["teamId"] and q["teamPosition"] == p["teamPosition"]), None),
                starter=tuple(sorted(i for t, i in b if t < 90_000)),
                boots=next((i for t, i in b if i in boots), None),
                legend=list(first_buy), legend_state=states, done=list(first_buy.values()), leads=leads,
                boots_t=boots_buy[0] if boots_buy else None, first_back=fb,
                runes=(perks[0]["style"], tuple(x["perk"] for x in perks[0]["selections"]), perks[1]["style"],
                       tuple(x["perk"] for x in perks[1]["selections"]),
                       (p["perks"]["statPerks"]["offense"], p["perks"]["statPerks"]["flex"], p["perks"]["statPerks"]["defense"])),
                spells=tuple(sorted((p["summoner1Id"], p["summoner2Id"]))),
                skills=skills[p["puuid"]][:18],
            ))

    # enemy-profile tags measured from real games (thresholds: top quartile of the per-minute stat)
    prof = {}
    for c, s in stats.items():
        n, dmg = s["n"], (s["magic"] + s["phys"]) or 1
        prof[c] = dict(n=n, apShare=round(s["magic"] / dmg, 2), healPerMin=round(s["heal"] / n), ccPerMin=round(s["cc"] / n, 1),
                       tankPerMin=round(s["mitig"] / n))
    q = lambda k: sorted(x[k] for x in prof.values())[int(len(prof) * 0.75)]
    hq, cq, tq = q("healPerMin"), q("ccPerMin"), q("tankPerMin")
    for c, x in prof.items():
        tags = champs[c]["tags"] if c in champs else []
        x["tags"] = [t for t, ok in (("AP", x["apShare"] >= 0.6), ("AD", x["apShare"] <= 0.4), ("Healer", x["healPerMin"] >= hq),
                                      ("HeavyCC", x["ccPerMin"] >= cq), ("Tank", x["tankPerMin"] >= tq or "Tank" in tags),
                                      ("Assassin", "Assassin" in tags)) if ok]
    conds = {"enemyAP": ("AP", 3, "vs magic damage"), "enemyAD": ("AD", 3, "vs physical damage"), "enemyTanks": ("Tank", 2, "vs tanks"),
             "enemyAssassins": ("Assassin", 2, "vs burst"), "enemyHealers": ("Healer", 2, "Anti-heal"), "enemyHeavyCC": ("HeavyCC", 3, "vs crowd control")}

    def met(g):
        return {k for k, (tag, n, _) in conds.items() if sum(tag in prof.get(e, {}).get("tags", []) for e in g["enemies"]) >= n}

    def situational(rows, pick):
        """Items bought clearly more often when a condition holds: lift >= 1.5 and >= 15% of games under it."""
        res = []
        for k, (_, n, reason) in conds.items():
            on = [g for g in rows if k in g["met"]]
            off = [g for g in rows if k not in g["met"]]
            if len(on) < MIN_SIT or not off:
                continue
            for i in {i for g in on for i in pick(g)}:
                with_i = [g for g in on if i in pick(g)]
                r_on, r_off = len(with_i) / len(on), sum(i in pick(g) for g in off) / len(off)
                if r_on >= 0.15 and r_on >= 1.5 * r_off and len(with_i) >= 8:  # below 8 games the lift is mostly noise
                    without = [g for g in on if i not in pick(g)]
                    wr = sum(g["win"] for g in with_i) / len(with_i)
                    res.append(dict(item=i, when={k: n}, reason=reason, games=len(with_i), winRate=round(wr, 3),
                                    deltaWinRate=round(wr - (sum(g["win"] for g in without) / len(without) if without else wr), 3),
                                    rush=sum(g["legend"][:1] == [i] for g in with_i) / len(with_i) >= 0.5, lift=round(r_on / (r_off or 0.01), 1)))
        return sorted(res, key=lambda x: -x["lift"])[:8]

    # builds use the last 2 patches only (item changes blur older games); profiles above keep every game
    keep = sorted(patches, key=lambda p: tuple(map(int, p.split("."))))[-KEEP_PATCHES:]
    games = [g for g in games if g["patch"] in keep]
    patches = {p: patches[p] for p in keep}

    os.makedirs(OUT, exist_ok=True)
    by = collections.defaultdict(list)
    for g in games:
        g["met"] = met(g)
        by[(g["champ"], g["role"])].append(g)
    total = len({id(g) for g in games}) / 10 or 1
    patch = max(patches, key=lambda p: tuple(map(int, p.split("."))))

    # validate the comp model on 20% of games it never saw, then refit on everything and keep only the items that held up
    test = [g for g in games if zlib.crc32(g["match"].encode()) % 5 == 0]
    m_tr, b_tr = comp_model.fit([g for g in games if zlib.crc32(g["match"].encode()) % 5], champs, prof)
    validation, good = comp_model.evaluate(m_tr, b_tr, test, champs, prof)
    model, base = comp_model.fit(games, champs, prof)
    for gk, grp in model["groups"].items():
        grp["items"] = {it: w for it, w in grp["items"].items() if (gk, it) in good}
    model["validation"] = validation
    with open(os.path.join(OUT, "_comp_model.json"), "w") as f:
        json.dump(model, f)
    for c, champ in champs.items():
        roles = {}
        for (cc, role), rows in by.items():
            if cc != c or len(rows) < 10:
                continue
            n = len(rows)
            cnt = lambda f: (collections.Counter(f(g) for g in rows if f(g)), collections.Counter(f(g) for g in rows if f(g) and g["win"]))
            st, sw = cnt(lambda g: g["starter"] or None)
            bt, bw = cnt(lambda g: g["boots"])
            k = 2 if role == "UTILITY" else 3  # supports rarely finish a 3rd item before the game is decided
            co, cw = cnt(lambda g: (g["legend"][0],) + tuple(sorted(g["legend"][1:k])) if len(g["legend"]) >= k else None)  # 1st item fixed, rest any order
            ru, rw = cnt(lambda g: g["runes"])
            sp, sw2 = cnt(lambda g: g["spells"])
            fi, fw = cnt(lambda g: g["legend"][0] if g["legend"] else None)
            anyi = collections.Counter(i for g in rows for i in g["legend"])
            anyw = collections.Counter(i for g in rows if g["win"] for i in g["legend"])
            pr, pw = cnt(lambda g: skill_priority(g["skills"]) if len(g["skills"]) >= 9 else None)
            rep = {k: skill_order([g["skills"] for g in rows if len(g["skills"]) >= 9 and skill_priority(g["skills"]) == k]) for k in pr}
            vs = collections.defaultdict(lambda: [0, 0])
            for g in rows:
                if g["lane"]:
                    vs[g["lane"]][0] += 1
                    vs[g["lane"]][1] += g["win"]
            sit_boots = situational(rows, lambda g: {g["boots"]} - {None})
            mins = lambda xs: round(statistics.median(xs) / 60000, 1)
            pace = [mins([g["done"][k] for g in rows if len(g["done"]) > k]) for k in range(6) if sum(len(g["done"]) > k for g in rows) >= 10]
            boots_ts = [g["boots_t"] for g in rows if g["boots_t"] is not None]
            lead = collections.defaultdict(lambda: collections.defaultdict(list))  # item -> component -> leads
            owners = collections.Counter(x for g in rows for x in g["leads"])
            for g in rows:
                for x, first in g["leads"].items():
                    for i, d in first.items():
                        lead[x][i].append(d)
            roles[role] = dict(
                games=n, winRate=ratio(sum(g["win"] for g in rows), n), pickRate=ratio(n, total),
                starter=top(st, sw, n, 3, lambda k: {"items": list(k)}),
                boots=top(bt, bw, n, 3, lambda k: {"item": k}) + [
                    dict(item=s["item"], when=s["when"], reason=s["reason"], games=s["games"], winRate=s["winRate"], share=ratio(s["games"], n))
                    for s in sit_boots],
                core=top(co, cw, n, 3, lambda k: {"items": list(k)}),
                firstItem=top(fi, fw, n, 4, lambda k: {"item": k}),
                items=top(anyi, anyw, n, 12, lambda k: {"item": k}),
                situational=situational(rows, lambda g: set(g["legend"])),
                runes=top(ru, rw, n, 2, lambda k: {"primary": k[0], "keystone": k[1][0], "perks": list(k[1][1:]), "secondary": k[2],
                                                    "perks2": list(k[3]), "shards": list(k[4])}),
                skillOrder=top(pr, pw, n, 2, lambda k: {"priority": k, "order": rep[k]}),
                spells=top(sp, sw2, n, 2, lambda k: {"spells": list(k)}),
                group=comp_model.group_of(champ, role),
                itemRates={str(i): round(b, 3) for i, b in sorted(base[(c, role)].items(), key=lambda kv: -kv[1]) if b * (n + 1) >= 2.5},  # bought at least twice: rare counter-items stay candidates
                vs={str(e): {"games": a, "winRate": ratio(w, a), "note": f"vs {champs[e]['name'] if e in champs else e}: {round(100 * w / a)}% win rate over {a} high-elo games",
                             "byLaneState": matchup_state([g for g in rows if g["lane"] == e]),
                             # per matchup: only a clear pick (5+ times, 30%+ of first backs), the one the site shows; the rest only weighed the bundle down
                             "firstBack": {st: dict(v, picks=v["picks"][:1]) for st, v in first_back([g for g in rows if g["lane"] == e], 5).items()
                                           if v["picks"][0]["games"] >= 5 and v["picks"][0]["share"] >= 0.3}}
                    for e, (a, w) in sorted(vs.items(), key=lambda x: -x[1][0]) if a >= 5},
                gameState=game_state(rows, champs),
                firstBack=first_back(rows),
                pace=pace,  # median minute the 1st, 2nd... item is finished
                bootsAt=mins(boots_ts) if len(boots_ts) >= 10 else None,  # median minute the boots are finished
                # item -> [component, minutes before the item is finished], earliest first; only components most players buy on the way
                parts={str(x): sorted(([i, mins(d)] for i, d in comps.items() if len(d) >= 0.5 * owners[x]), key=lambda v: -v[1])
                       for x, comps in lead.items() if owners[x] >= 5},
            )
        if roles:
            with open(os.path.join(OUT, f"{champ['id']}.json"), "w") as f:
                json.dump({"patch": patch, "patches": dict(patches), "updated": datetime.date.today().isoformat(), "champion": champ["id"], "roles": roles}, f, indent=1)
    by_jungler = collections.defaultdict(list)
    for r in junglers:
        by_jungler[r["champ"]].append(r)
    with open(os.path.join(OUT, "_junglers.json"), "w") as f:
        out = {}
        for c, rows in by_jungler.items():
            if c in champs and len(rows) >= 50:
                keys = collections.defaultdict(list)
                for r in rows:
                    keys[r["keystone"]].append(r)
                # per keystone: only the kill timing and lanes (Kayn's form); starts and first ganks stay champion-wide to keep the file small
                lean = lambda g: {k: g[k] for k in ("games", "firstKill", "before4", "lanes")}
                out[champs[c]["id"]] = dict(gank_profile(rows), byKeystone={str(k): lean(gank_profile(v)) for k, v in keys.items() if len(v) >= 30})
        json.dump(out, f, separators=(",", ":"))
        assert len(out) >= 20 and all(abs(sum(v["lanes"].values()) - 1) < 0.02 for v in out.values()), len(out)
        assert all(abs(sum(x["share"] for x in v["firstGank"].values()) - 1) < 0.02 for v in out.values())
    with open(os.path.join(OUT, "_profiles.json"), "w") as f:
        json.dump({champs[c]["id"]: x for c, x in prof.items() if c in champs}, f, indent=1)

    files = glob.glob(os.path.join(OUT, "[!_]*.json"))
    assert len(files) >= 150, len(files)  # every champion should have at least one role with 10+ games
    for path in files:
        for r in json.load(open(path))["roles"].values():
            assert 0 <= r["winRate"] <= 1 and all(0 <= x["share"] <= 1 for x in r["core"] + r["starter"])
    kept = sum(len(g["items"]) for g in model["groups"].values())
    print(f"{len(games)} champion-games, {len(files)} champions, patches {dict(patches)}, comp model: {len(model['groups'])} groups, {kept} validated item slopes")
    print("validation:", json.dumps(validation))


if __name__ == "__main__":
    main()
