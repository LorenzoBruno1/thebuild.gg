"""
Names for the player search's suggestions: every Riot ID met in the ranked archives of the shared Cloudflare R2 bucket
(the same .tar files as benchmarks.py), so typing "mou" already proposes players.

Writes web/data/players-seed.tsv, one player per line: normalised name, name, tag, platform (euw1, kr, …), sorted on the
normalised name so the site can look a prefix up by bisection. No puuid is kept. The file is large and stays out of the
repository (web/.gitignore); in production this list belongs in the database.

    python3 -I scripts/players-index.py <folder holding the .tar archives> [web/data/players-seed.tsv]
"""
import gzip
import json
import os
import sys
import tarfile
import unicodedata


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.category(c).startswith("M")).lower().strip()


def main(src, out):
    seen = {}
    for name in sorted(os.listdir(src)):
        if not name.endswith(".tar"):
            continue
        with tarfile.open(os.path.join(src, name)) as tar:
            for member in tar:
                if not member.isfile() or not member.name.endswith(".json.gz"):
                    continue
                try:
                    m = json.loads(gzip.decompress(tar.extractfile(member).read()))
                except Exception:
                    continue
                platform = m.get("metadata", {}).get("matchId", "_").split("_")[0].lower()
                for p in m.get("info", {}).get("participants", []):
                    n, t = (p.get("riotIdGameName") or "").strip(), (p.get("riotIdTagline") or "").strip()
                    if n and t and "\t" not in n + t and "\n" not in n + t:
                        seen[(norm(n), norm(t), platform)] = (n, t)
    with open(out, "w", encoding="utf-8") as f:
        for (k, _, platform), (n, t) in sorted(seen.items()):
            f.write(f"{k}\t{n}\t{t}\t{platform}\n")
    print(len(seen), "joueurs")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "data", "players-seed.tsv"))
