"""Share the scraped games (data/) through the R2 bucket thebuild-data, so every computer reads the same games.

Usage: python3 data_sync.py push     upload what is new on this computer (the one that collects)
       python3 data_sync.py pull     download what this computer is missing
Games are packed in tar bundles (the files inside are already gzip): one bundle per folder and per day the files
were written, split at CHUNK bytes. A bundle whose content changed is uploaded again; past days never change.
The bucket's manifest.json lists every bundle. Goes through wrangler (web/node_modules), so it needs `npx wrangler
login` on a Cloudflare account that can read the bucket: no key to share. Node 22 must be on the PATH.
"""
import datetime, glob, json, os, subprocess, sys, tarfile, tempfile

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data")
BUCKET = "thebuild-data"
PULLED = os.path.join(DATA, ".pulled.json")  # bundles this computer already has: {key: signature}
CHUNK = 200 * 1024 * 1024  # wrangler uploads one object in one request: stay well under its limit
SHARED = ["raw/*/*.json.gz", "ranked/*/*.json.gz", "pros/*.json.gz", "aram/*.json.gz"]
SINGLE = ["pros/_puuid.json", "pros/_ttp.json"]  # small files sent as they are


def wrangler(*args):
    subprocess.run(["npx", "wrangler", "r2", "object", *args, "--remote"], cwd=os.path.join(ROOT, "web"),
                   check=True, stdout=subprocess.DEVNULL)


def put(key, path):
    wrangler("put", f"{BUCKET}/{key}", "--file", path)


def get(key, path):
    wrangler("get", f"{BUCKET}/{key}", "--file", path)


def bundles():
    """{key: [relative paths]}: files grouped by folder and day written, split at CHUNK bytes, in name order."""
    groups = {}
    for pattern in SHARED:
        for path in glob.glob(os.path.join(DATA, pattern)):
            day = datetime.date.fromtimestamp(os.path.getmtime(path)).isoformat()
            groups.setdefault((os.path.relpath(os.path.dirname(path), DATA), day), []).append(path)
    out = {}
    for (folder, day), paths in groups.items():
        part, size = 0, 0
        for path in sorted(paths):
            if size and size + os.path.getsize(path) > CHUNK:
                part, size = part + 1, 0
            size += os.path.getsize(path)
            out.setdefault(f"{folder}/{day}-{part}.tar", []).append(os.path.relpath(path, DATA))
    return out


def signature(rels):
    return f"{len(rels)}:{sum(os.path.getsize(os.path.join(DATA, r)) for r in rels)}"


def remote_manifest(tmp):
    path = os.path.join(tmp, "manifest.json")
    try:
        get("manifest.json", path)
        return json.load(open(path))
    except subprocess.CalledProcessError:
        return {}  # first push


def push():
    with tempfile.TemporaryDirectory() as tmp:
        manifest = remote_manifest(tmp)
        todo = {k: v for k, v in bundles().items() if manifest.get(k) != signature(v)}
        print(f"{len(todo)} bundles to upload", flush=True)
        for i, (key, rels) in enumerate(sorted(todo.items())):
            path = os.path.join(tmp, "b.tar")
            with tarfile.open(path, "w") as tar:
                for r in rels:
                    tar.add(os.path.join(DATA, r), arcname=r)
            put(key, path)
            manifest[key] = signature(rels)
            print(f"{i + 1}/{len(todo)} {key} ({len(rels)} games)", flush=True)
            if i % 10 == 9:  # a stopped push keeps what it already sent
                save_manifest(manifest, tmp)
        for rel in SINGLE:
            if os.path.exists(os.path.join(DATA, rel)):
                put(rel, os.path.join(DATA, rel))
        save_manifest(manifest, tmp)


def save_manifest(manifest, tmp):
    path = os.path.join(tmp, "manifest.json")
    json.dump(manifest, open(path, "w"), indent=0, sort_keys=True)
    put("manifest.json", path)


def safe(member):
    """Only plain files inside data/: a bundle never writes elsewhere."""
    name = os.path.normpath(member.name)
    return member.isfile() and not name.startswith(("..", "/")) and name.endswith(".json.gz")


assert not safe(tarfile.TarInfo("../x.json.gz")) and not safe(tarfile.TarInfo("/x.json.gz"))
assert safe(tarfile.TarInfo("raw/euw1/EUW1_1.json.gz"))


def pull():
    pulled = json.load(open(PULLED)) if os.path.exists(PULLED) else {}
    with tempfile.TemporaryDirectory() as tmp:
        manifest = remote_manifest(tmp)
        todo = sorted(k for k, sig in manifest.items() if pulled.get(k) != sig)
        print(f"{len(todo)} bundles to download", flush=True)
        for i, key in enumerate(todo):
            path = os.path.join(tmp, "b.tar")
            get(key, path)
            with tarfile.open(path) as tar:
                members = [m for m in tar.getmembers() if safe(m)]
                tar.extractall(DATA, members=members)
            pulled[key] = manifest[key]
            json.dump(pulled, open(PULLED, "w"))
            print(f"{i + 1}/{len(todo)} {key} ({len(members)} games)", flush=True)
        os.makedirs(os.path.join(DATA, "pros"), exist_ok=True)
        for rel in SINGLE:
            try:
                get(rel, os.path.join(DATA, rel))
            except subprocess.CalledProcessError:
                pass


if __name__ == "__main__":
    {"push": push, "pull": pull}[sys.argv[1] if len(sys.argv) > 1 else ""]()
