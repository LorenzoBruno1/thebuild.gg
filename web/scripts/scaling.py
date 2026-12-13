"""
How much each champion gains as the game goes long, for the win chances of the game analysis ("late-game comp").

Reads the ranked match archives of the shared Cloudflare R2 bucket (ranked/<RANK>/*.tar, one match-v5 JSON per game,
gzipped; the same files as benchmarks.py) and writes web/data/scaling.json: per champion id, its win rate in games
under 25 minutes, in games of 32 minutes and more, and the games behind each. The late-game lean of a champion is the
second minus the first.

    python3 -I scripts/scaling.py <folder holding IRON.tar, BRONZE.tar, …> [web/data/scaling.json]

Games under 15 minutes (remakes, early surrenders) are left out.
"""
import gzip
import json
import os
import sys
import tarfile

SHORT, LONG = 25 * 60, 32 * 60


def main(src, out):
    tally = {}  # champion id -> [short wins, short games, long wins, long games]
    games = 0
    for name in sorted(os.listdir(src)):
        if not name.endswith(".tar"):
            continue
        with tarfile.open(os.path.join(src, name)) as tar:
            for member in tar:
                if not member.isfile() or not member.name.endswith(".json.gz"):
                    continue
                try:
                    info = json.loads(gzip.decompress(tar.extractfile(member).read())).get("info", {})
                except Exception:
                    continue
                d = info.get("gameDuration", 0)
                if info.get("queueId") != 420 or d < 15 * 60 or SHORT <= d < LONG:
                    continue
                games += 1
                at = 0 if d < SHORT else 2
                for p in info.get("participants", []):
                    t = tally.setdefault(p.get("championId"), [0, 0, 0, 0])
                    t[at] += 1 if p.get("win") else 0
                    t[at + 1] += 1
        print(name, games, "parties")
    result = {
        "games": games, "short": SHORT // 60, "long": LONG // 60,
        "champions": {str(c): {"short": round(t[0] / t[1], 4) if t[1] else None, "shortGames": t[1], "long": round(t[2] / t[3], 4) if t[3] else None, "longGames": t[3]} for c, t in tally.items() if c},
    }
    with open(out, "w") as f:
        json.dump(result, f, separators=(",", ":"))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "data", "scaling.json"))
