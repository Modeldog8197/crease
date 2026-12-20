"""Build a read-only web edition. Serve compressed, indexed match groups without a database server."""

import argparse
import gzip
import hashlib
import json
from collections import defaultdict
from pathlib import Path
from .api import events, index_data


def write(folder, name, obj):
    raw = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()
    packed = gzip.compress(raw, compresslevel=6, mtime=0)
    (folder / name).write_bytes(packed)


def columns(rows):
    # Per-match columns compress repeated scorecard fields and sparse tracking values.
    return [
        list(col) if any(value != col[0] for value in col) else col[0]
        for col in zip(*rows, strict=True)
    ]


def export(folder):
    folder.mkdir(parents=True, exist_ok=True)
    catalog = json.loads(index_data())
    matches = sorted(
        catalog["matches"], key=lambda m: (m["league"], m["gender"], m["date"], m["id"])
    )
    for player in catalog["players"].values():
        # Optional external image URLs are resolved on demand, with initials as a fallback.
        if player["photo"].startswith("/portraits/"):
            player["photo"] = ""
    catalog["players"]["ba607b88"]["photo"] = (
        "https://documents.iplt20.com/ipl/IPLHeadshot2024/2.png"
    )
    # Serve frequently opened views in a single request.
    catalog["quick"] = {}
    for path in (
        "bat/ba607b88",
        "bat/740742ef",
        "bowl/462411b3",
        "bat/9b6e1b3f",
        "bat/5d2eda89",
    ):
        payload = json.loads(events(*path.split("/")))
        filename = hashlib.sha256(json.dumps(payload).encode()).hexdigest()[:12]
        catalog["quick"][path] = filename
        write(folder, filename + ".bin", payload)
    # Match group address lists allow loading just the relevant parts of the dataset.
    lookups = defaultdict(set)
    paths = {}
    groups = []
    group = {}
    size = 0

    def flush():
        if not group:
            return
        digest = hashlib.sha256(json.dumps(group).encode()).hexdigest()[:12]
        groups.append(digest)
        write(folder, digest + ".bin", group)
        group.clear()

    for m in matches:
        match = m["id"]
        content = json.loads(events("match", match))
        rows = content["rows"]
        if not rows:
            raise ValueError("Match without deliveries")
        keys = content["keys"]
        indexes = [keys.index(k) for k in ("batter", "bowler", "out_id")]
        if size > 6000:
            flush()
            size = 0
        size += len(rows)
        gid = len(groups)
        paths["match/" + str(match)] = [gid]
        for row in rows:
            for key, i in zip(("bat", "bowl", "bat"), indexes):
                if row[i]:
                    lookups[key + "/" + row[i]].add(gid)
        group[match] = columns(rows)
    flush()
    for path, ids in lookups.items():
        paths[path] = sorted(ids)
    catalog.update(paths=paths, groups=groups, keys=keys)
    write(folder, "catalog.bin", catalog)
    print(
        len(paths),
        "indexed views,",
        len(groups),
        "groups,",
        round(sum(f.stat().st_size for f in folder.glob("*.bin")) / 1e6, 2),
        "MB",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("directory", type=Path)
    export(parser.parse_args().directory)
