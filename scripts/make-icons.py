#!/usr/bin/env python3
"""Rasterize the MirasHaq mark to PNG/ICO icons (deterministic PIL, no SVG deps).
Source of truth: design/logo-mark.svg (same geometry). Run: python3 scripts/make-icons.py"""
from PIL import Image, ImageDraw
from pathlib import Path

S = 4  # supersample factor for anti-aliasing
TEAL = (15, 118, 110, 255)   # #0f766e
AMBER = (180, 83, 9, 255)    # #b45309
PAPER = (250, 247, 242, 255)  # #faf7f2
OUT = Path(__file__).resolve().parent.parent / "public"


def draw_mark(size: int, bg=None, pad: float = 1.0) -> Image.Image:
    W = 512 * S
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0) if bg is None else bg)
    d = ImageDraw.Draw(img)
    k = S * pad
    ox = oy = (1 - pad) * 512 * S / 2

    def pt(p):
        return (p[0] * k + ox, p[1] * k + oy)

    def line(p1, p2, w, c=TEAL):
        d.line([*pt(p1), *pt(p2)], fill=c, width=int(w * k))
        r = w * k / 2
        for p in (p1, p2):
            x, y = pt(p)
            d.ellipse([x - r, y - r, x + r, y + r], fill=c)

    def ring(cx, cy, r, w, c=TEAL):
        R = (r + w / 2) * k
        x, y = pt((cx, cy))
        d.ellipse([x - R, y - R, x + R, y + R], outline=c, width=int(w * k))

    # Geometry = design/logo-mark.svg
    line((256, 372), (256, 466), 30)
    line((256, 372), (190, 308), 30)
    line((256, 372), (322, 308), 30)
    line((256, 372), (256, 212), 30)
    ring(148, 268, 58, 30)
    ring(364, 268, 58, 30)
    ring(256, 140, 72, 30)
    ring(256, 140, 40, 14)
    line((237, 141), (250, 154), 15)
    line((250, 154), (277, 122), 15)
    r = 15 * k
    x, y = pt((256, 372))
    d.ellipse([x - r, y - r, x + r, y + r], fill=AMBER)
    return img.resize((size, size), Image.LANCZOS)


def main():
    OUT.mkdir(exist_ok=True)
    for s in (512, 192, 180, 32, 16):
        draw_mark(s).save(OUT / f"icon-{s}.png")
    draw_mark(180, bg=PAPER, pad=0.82).save(OUT / "apple-icon.png")
    fav = draw_mark(48)
    fav.save(OUT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print("icons written:", ", ".join(sorted(p.name for p in OUT.iterdir())))


if __name__ == "__main__":
    main()
