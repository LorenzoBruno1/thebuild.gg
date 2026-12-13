"""
Per-rank benchmarks for the game analysis ("Compared with: <rank>").

Reads the ranked match archives of the shared Cloudflare R2 bucket (thebuild-data, ranked/<RANK>/*.tar: one
match-v5 JSON per game, gzipped) and writes web/data/benchmarks/<RANK>.json: for each position, the 5th to 95th
percentiles (every 5) of each stat, per minute of game except kill participation.

    python3 -I scripts/benchmarks.py <folder holding IRON.tar, BRONZE.tar, …> [web/data/benchmarks]

Games under 15 minutes (remakes, early surrenders) and players flagged AFK are left out.
"""
import gzip
import json
import os
import sys
import tarfile

RANKS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER"]
ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]
STEPS = list(range(5, 100, 5))


def stats(p, team_kills, minutes):
    per = lambda v: (v or 0) / minutes
    return {
        "dmg": per(p.get("totalDamageDealtToChampions")),
        "kp": (p.get("kills", 0) + p.get("assists", 0)) / max(1, team_kills),
        "deaths": per(p.get("deaths")),
        "vision": per(p.get("visionScore")),
        "wards": per(p.get("wardsPlaced")),
        "control": per(p.get("visionWardsBoughtInGame")),
        "cs": per((p.get("totalMinionsKilled") or 0) + (p.get("neutralMinionsKilled") or 0)),
        "gold": per(p.get("goldEarned")),
        "towers": per(p.get("damageDealtToTurrets")),
        "heal": per((p.get("totalHealsOnTeammates") or 0) + (p.get("totalDamageShieldedOnTeammates") or 0)),
        "cc": per(p.get("timeCCingOthers")),
    }


def quantiles(values):
    values = sorted(values)
    n = len(values)
    return [round(values[min(n - 1, int(n * s / 100))], 4) for s in STEPS]


def main(src, out):
    os.makedirs(out, exist_ok=True)
    for rank in RANKS:
        path = os.path.join(src, f"{rank}.tar")
        if not os.path.exists(path):
            print(rank, "absent")
            continue
        cols = {r: {} for r in ROLES}
        games = 0
        with tarfile.open(path) as tar:
            for member in tar:
                if not member.isfile() or not member.name.endswith(".json.gz"):
                    continue
                try:
                    m = json.loads(gzip.decompress(tar.extractfile(member).read()))
                except Exception:
                    continue
                info = m.get("info", {})
                if info.get("queueId") != 420 or info.get("gameDuration", 0) < 15 * 60:
                    continue
                minutes = info["gameDuration"] / 60
                ps = info.get("participants", [])
                kills = {}
                for p in ps:
                    kills[p.get("teamId")] = kills.get(p.get("teamId"), 0) + (p.get("kills") or 0)
                games += 1
                for p in ps:
                    role = p.get("teamPosition")
                    if role not in cols or p.get("wasAfk"):
                        continue
                    for k, v in stats(p, kills.get(p.get("teamId"), 0), minutes).items():
                        cols[role].setdefault(k, []).append(v)
        result = {"rank": rank, "games": games, "steps": STEPS, "roles": {}}
        for role, c in cols.items():
            if not c:
                continue
            result["roles"][role] = {"players": len(next(iter(c.values()))), **{k: quantiles(v) for k, v in c.items()}}
        with open(os.path.join(out, f"{rank}.json"), "w") as f:
            json.dump(result, f, separators=(",", ":"))
        print(rank, games, "parties")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "data", "benchmarks"))
