#!/usr/bin/env python3
"""Pack the 20 OC WebP parts into a metadata-free atlas and write frame coords."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PARTS_DIR = ROOT / "public/assets/oc/parts"
ATLAS_PATH = ROOT / "public/assets/oc/oc-parts-atlas.webp"
MANIFEST_PATH = ROOT / "src/stage/rigManifest.json"
PAD = 2

PART_ORDER = [
    "head",
    "ponytail",
    "ribbon",
    "torso",
    "shorts",
    "upper_arm",
    "forearm_punch",
    "arm_guard",
    "thigh_front",
    "shin_front",
    "thigh_back",
    "shin_back",
    "palm_strike_forearm",
    "grab_forearm",
    "uppercut_forearm",
    "back_guard_arm",
    "extended_kick_shin",
    "heel_axe_kick_shin",
    "head_shout",
    "head_hitstun",
]


def strip_and_open(path: Path) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    clean = Image.new("RGBA", image.size)
    clean.paste(image, (0, 0))
    return clean


def pack(images: dict[str, Image.Image]) -> tuple[Image.Image, dict[str, dict[str, int]]]:
    items = sorted(images.items(), key=lambda item: (-item[1].height, -item[1].width, item[0]))
    max_width = 1024
    x = PAD
    y = PAD
    row_h = 0
    frames: dict[str, dict[str, int]] = {}
    placements: list[tuple[str, Image.Image, int, int]] = []
    for name, image in items:
        w, h = image.size
        if x + w + PAD > max_width:
            x = PAD
            y += row_h + PAD
            row_h = 0
        placements.append((name, image, x, y))
        frames[name] = {"x": x, "y": y, "w": w, "h": h}
        x += w + PAD
        row_h = max(row_h, h)
    atlas_w = max_width
    atlas_h = y + row_h + PAD
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    for _name, image, px, py in placements:
        atlas.paste(image, (px, py), image)
    return atlas, frames


def main() -> None:
    images = {name: strip_and_open(PARTS_DIR / f"{name}.webp") for name in PART_ORDER}
    atlas, frames = pack(images)
    ATLAS_PATH.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(ATLAS_PATH, format="WEBP", lossless=True, method=6, exact=True)
    # Re-open and rewrite to drop encoder metadata.
    rewritten = Image.open(ATLAS_PATH).convert("RGBA")
    clean = Image.new("RGBA", rewritten.size)
    clean.paste(rewritten, (0, 0))
    clean.save(ATLAS_PATH, format="WEBP", lossless=True, method=6, exact=True)

    manifest = json.loads(MANIFEST_PATH.read_text())
    manifest["oc"]["atlas"] = {
        "file": "assets/oc/oc-parts-atlas.webp",
        "width": clean.size[0],
        "height": clean.size[1],
        "padding": PAD,
        "frames": {name: frames[name] for name in PART_ORDER},
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"packed {len(PART_ORDER)} parts -> {ATLAS_PATH} ({clean.size[0]}x{clean.size[1]})")


if __name__ == "__main__":
    main()
