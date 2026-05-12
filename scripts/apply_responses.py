#!/usr/bin/env python3
"""Read JSON {nodeId: response_text} from stdin, look up icon by rounded.nodeId,
update url/place. Skips entries that already have URL."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAIRS_PATH = ROOT / "data" / "all_pairs.json"

sys.path.insert(0, str(Path(__file__).resolve().parent))
from parse_rounded_response import parse_response


def main():
    payload = json.loads(sys.stdin.read())
    pairs = json.load(open(PAIRS_PATH))
    by_nid = {p["rounded"]["nodeId"]: p for p in pairs}

    updated = 0
    skipped = 0
    failed = []
    for nid, response in payload.items():
        if nid not in by_nid:
            failed.append((nid, "nodeId not in all_pairs.json"))
            continue
        entry = by_nid[nid]
        if entry["rounded"].get("url"):
            skipped += 1
            continue
        try:
            url, place = parse_response(response)
        except Exception as e:
            failed.append((entry["name"], str(e)))
            continue
        entry["rounded"]["url"] = url
        entry["rounded"]["place"] = place
        updated += 1

    with open(PAIRS_PATH, "w") as f:
        json.dump(pairs, f, indent=2)

    print(f"updated: {updated}, skipped(already had url): {skipped}")
    if failed:
        print(f"failed: {len(failed)}")
        for n, msg in failed:
            print(f"  - {n}: {msg}", file=sys.stderr)


if __name__ == "__main__":
    main()
