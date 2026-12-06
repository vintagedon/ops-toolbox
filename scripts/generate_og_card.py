#!/usr/bin/env python3
"""
@file generate_og_card.py
@description Compose the 1200x630 Open Graph / Twitter social card for Ops Toolbox.
@author vintagedon
@license MIT
@see https://github.com/radioastronomyio/ops-toolbox

Renders the social card using the pinned Sentinel Sea tokens and the selected
registry's counts. The card is a static image; no browser runtime requests.

Run:  python3 scripts/generate_og_card.py
Out:  public/og.png  (1200x630 PNG)

Image generation by the model was not available in the runner, so the spec's
documented fallback ("rasterize a composed graphic to PNG at 1200x630") is used;
this script is the editable, reproducible source of the card.
"""

import argparse
import sys
import json
import re
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parent.parent
WIDTH, HEIGHT = 1200, 630
TOKEN_SOURCE = (REPO_ROOT / "src/styles/sentinel-tokens.css").read_text()
SEA_BLOCK = re.search(r':root\[data-sentinel-theme="sea"\][^{]*\{([^}]+)\}', TOKEN_SOURCE).group(1)
PALETTE = dict(re.findall(r'--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})', SEA_BLOCK))
BG = PALETTE["bg-surface"]
ACCENT = PALETTE["accent-brand"]
WHITE = PALETTE["on-fill"]
TITLE = PALETTE["text-primary"]
TAGLINE = PALETTE["text-secondary"]
RULE = ACCENT
URL = PALETTE["text-muted"]
FONT_FILE = REPO_ROOT / "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"
OUT = REPO_ROOT / "public" / "og.png"


def registry_counts() -> dict:
    """Read the same selected registry and admission predicate as the app."""
    code = """import {toolRegistry} from './src/lib/toolRegistry.js';
import {isLocalOnly,getCategoryRoutes} from './src/lib/toolFilters.js';
console.log(JSON.stringify({total:toolRegistry.length,
local:toolRegistry.filter(isLocalOnly).length,categories:getCategoryRoutes(toolRegistry).length}));"""
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", code], cwd=REPO_ROOT, text=True))


def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    face = ImageFont.truetype(str(FONT_FILE), size)
    face.set_variation_by_axes([{"Black": 900, "Semibold": 600, "Medium": 500, "Regular": 400}[weight]])
    return face


def draw_toolbox_mark(d: ImageDraw.ImageDraw, mx: int, my: int, s: float) -> None:
    """Draw the Ops Toolbox mark (accent tile + white body/handle/latch), scaled."""
    tile_rx = int(14 * s)
    d.rounded_rectangle([mx, my, mx + int(64 * s), my + int(64 * s)], radius=tile_rx, fill=ACCENT)
    # Handle
    d.rounded_rectangle(
        [mx + int(23 * s), my + int(17 * s), mx + int(41 * s), my + int(26 * s)],
        radius=int(3 * s), fill=WHITE,
    )
    # Body
    d.rounded_rectangle(
        [mx + int(12 * s), my + int(26 * s), mx + int(52 * s), my + int(49 * s)],
        radius=int(4 * s), fill=WHITE,
    )
    # Tray seam
    d.rectangle([mx + int(12 * s), my + int(35 * s), mx + int(52 * s), my + int(38.5 * s)], fill=ACCENT)
    # Center latch
    d.rounded_rectangle(
        [mx + int(29.5 * s), my + int(33.5 * s), mx + int(34.5 * s), my + int(40 * s)],
        radius=int(1.5 * s), fill=ACCENT,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--counts-json', type=Path)
    parser.add_argument('--output', type=Path, default=OUT)
    args = parser.parse_args()
    counts = json.loads(args.counts_json.read_text()) if args.counts_json else {**registry_counts(), 'edition': 'full'}
    if any(type(counts.get(key)) is not int or counts[key] < 0 for key in ('total', 'local', 'categories')):
        parser.error('Counts must be nonnegative integers')
    if counts.get('edition') not in ('full', 'airgap') or counts['local'] > counts['total']:
        parser.error('Invalid edition or local count')
    output = args.output.resolve()
    img = Image.new("RGB", (WIDTH, HEIGHT), BG)
    d = ImageDraw.Draw(img)

    # Left accent edge bar
    d.rectangle([0, 0, 14, HEIGHT], fill=ACCENT)

    # Toolbox mark (150px tile, vertically centered)
    mark_size = 150
    s = mark_size / 64.0
    mx = 96
    my = (HEIGHT - mark_size) // 2
    draw_toolbox_mark(d, mx, my, s)

    # Text block
    text_x = mx + mark_size + 56
    title_font = font("Black", 104)
    tagline_font = font("Regular", 40)
    badge_font = font("Semibold", 28)

    # Vertically center the two-line text block around the canvas center
    title_h = title_font.getbbox("Ops Toolbox")[3]
    tagline_h = tagline_font.getbbox("Tagline")[3]
    gap = 26
    block_h = title_h + gap + tagline_h
    block_top = (HEIGHT - block_h) // 2 - 18

    d.text((text_x, block_top), "Ops Toolbox", font=title_font, fill=TITLE)
    # Accent underline beneath the title
    tw = title_font.getlength("Ops Toolbox")
    d.rectangle(
        [text_x, block_top + title_h + 14, text_x + tw, block_top + title_h + 20],
        fill=RULE,
    )
    d.text(
        (text_x + 2, block_top + title_h + gap),
        "Utilities for IT operations.",
        font=tagline_font, fill=TAGLINE,
    )

    # Badge line, lower-left
    badge = f"{counts['total']} tools   ·   {counts['local']} local-only   ·   {counts['categories']} categories"
    d.text((text_x + 2, block_top + title_h + gap + tagline_h + 44), badge, font=badge_font, fill=ACCENT)

    privacy = ('Airgap edition · Local processing, no external requests' if counts['edition'] == 'airgap'
               else 'Full edition · Local tools and explicit connected lookups')
    d.text((text_x + 2, block_top + title_h + gap + tagline_h + 88), privacy,
           font=font('Regular', 22), fill=TITLE)

    # URL, lower-right
    url_font = font("Medium", 30)
    url_text = "opstoolbox.dev"
    uw = url_font.getlength(url_text)
    d.text((WIDTH - uw - 80, HEIGHT - 62), url_text, font=url_font, fill=URL)

    output.parent.mkdir(parents=True, exist_ok=True)
    img.save(output, format="PNG", optimize=True)
    print(f"og card: wrote {output} ({WIDTH}x{HEIGHT})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
