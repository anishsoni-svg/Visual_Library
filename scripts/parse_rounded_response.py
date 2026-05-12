#!/usr/bin/env python3
"""Parse a Figma get_design_context response and extract (url, place).

Reads JSON {name: raw_response_text} from stdin, writes back updates to
data/all_pairs.json. Reports parse failures to stderr.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAIRS_PATH = ROOT / "data" / "all_pairs.json"


def parse_response(text: str):
    """Returns (url, place) or raises ValueError."""
    # Find all `const imgX = "https://www.figma.com/api/mcp/asset/...";`
    asset_consts = {}
    for m in re.finditer(r'const\s+(\w+)\s*=\s*"(https://www\.figma\.com/api/mcp/asset/[^"]+)"', text):
        asset_consts[m.group(1)] = m.group(2)

    if not asset_consts:
        raise ValueError("no asset url found")

    # Find the deepest <img src={...}> reference (the last one in the file)
    img_refs = re.findall(r'<img\b[^>]*\bsrc=\{(\w+)\}', text)
    if not img_refs:
        # try src="..." direct
        direct = re.findall(r'<img\b[^>]*\bsrc="(https://www\.figma\.com/api/mcp/asset/[^"]+)"', text)
        if direct:
            url = direct[-1]
        else:
            raise ValueError("no <img src=...> found")
    else:
        var = img_refs[-1]
        if var not in asset_consts:
            raise ValueError(f"img ref {var} not in const map (have {list(asset_consts)})")
        url = asset_consts[var]

    # Find placement.
    # Strategy: find the <img>, walk outward to find the *outer-most* wrapper
    # inset class (skipping inner negative-inset stroke wrappers).
    # Simpler heuristic that matches the existing standard convention:
    # The "place" is the inset of the FIRST div that wraps the image content
    # underneath the size-[24px] root. We find all `inset-[...]` classes in
    # source order and take the first one — that's the outer.

    place = parse_place(text)
    return url, place


def parse_place(text: str):
    # Find all classes of relevance in order of appearance.
    # Pattern A: inset-[A%], inset-[A%_B%], inset-[A%_B%_C%_D%]
    # Pattern B: aspect-[W/H] with left-[X%]/right-[X%] and top-1/2 -translate-y-1/2
    # Pattern C: nothing => full

    # Extract all class strings
    class_strs = re.findall(r'className=(?:\{[^}]*\}|"[^"]*")', text)

    # Find first inset-[...] in source order, but skip ones with negative
    # values which are stroke-padding wrappers, AND skip ones that are
    # inside the inner-most img wrapper. Take the FIRST positive inset.
    inset_pat = re.compile(r'inset-\[(-?\d+(?:\.\d+)?%)(?:_(-?\d+(?:\.\d+)?%))?(?:_(-?\d+(?:\.\d+)?%))?(?:_(-?\d+(?:\.\d+)?%))?\]')

    insets = []
    for cs in class_strs:
        for m in inset_pat.finditer(cs):
            vals = [v for v in m.groups() if v is not None]
            insets.append(vals)

    # Choose first inset whose first value is positive.
    chosen = None
    for vals in insets:
        first = float(vals[0].rstrip('%'))
        if first >= 0:
            chosen = vals
            break

    if chosen is not None:
        nums = [float(v.rstrip('%')) for v in chosen]
        if len(nums) == 1:
            return {"type": "inset", "top": nums[0], "right": nums[0], "bottom": nums[0], "left": nums[0]}
        elif len(nums) == 2:
            return {"type": "inset", "top": nums[0], "right": nums[1], "bottom": nums[0], "left": nums[1]}
        elif len(nums) == 4:
            return {"type": "inset", "top": nums[0], "right": nums[1], "bottom": nums[2], "left": nums[3]}
        else:
            raise ValueError(f"weird inset arity: {chosen}")

    # Try aspect-centered pattern
    ac = re.search(r'aspect-\[(\d+(?:\.\d+)?)/(\d+(?:\.\d+)?)\]', text)
    if ac:
        aw = float(ac.group(1))
        ah = float(ac.group(2))
        # Find left-[X%] or right-[X%]
        lr = re.search(r'(?:left|right)-\[(\d+(?:\.\d+)?)%\]', text)
        if lr:
            return {"type": "aspect-centered", "leftRight": float(lr.group(1)), "aspectW": aw, "aspectH": ah}
        # If neither left nor right specified, it might be using transform
        return {"type": "aspect-centered", "leftRight": 0, "aspectW": aw, "aspectH": ah}

    # No inset wrapper at all -> full
    return {"type": "full"}


def main():
    payload = json.loads(sys.stdin.read())
    pairs = json.load(open(PAIRS_PATH))
    by_name = {p["name"]: p for p in pairs}

    updated = 0
    failed = []
    for name, response in payload.items():
        if name not in by_name:
            failed.append((name, "name not in all_pairs.json"))
            continue
        entry = by_name[name]
        if entry["rounded"].get("url"):
            # already populated; skip without touching
            continue
        try:
            url, place = parse_response(response)
        except Exception as e:
            failed.append((name, str(e)))
            continue
        entry["rounded"]["url"] = url
        entry["rounded"]["place"] = place
        updated += 1

    with open(PAIRS_PATH, "w") as f:
        json.dump(pairs, f, indent=2)

    print(f"updated: {updated}")
    if failed:
        print(f"failed: {len(failed)}")
        for n, msg in failed:
            print(f"  - {n}: {msg}", file=sys.stderr)
    sys.exit(0 if not failed else 0)


if __name__ == "__main__":
    main()
