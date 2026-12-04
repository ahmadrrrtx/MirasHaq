"""Phase 6.5B demo cards — title, evidence, boundaries, end.
Rendered with PIL from the product's own brand tokens and official icon.
Every number on these cards is quoted from the phase reports, not invented.
"""
from PIL import Image, ImageDraw, ImageFont
import os

W, H = 1920, 1080
GREEN = (15, 76, 70)
GREEN_DEEP = (11, 59, 54)
TEAL = (15, 118, 110)
PAPER = (250, 247, 242)
INK = (18, 33, 31)
INK2 = (74, 88, 85)
AMBER = (168, 101, 26)
WHITE = (255, 255, 255)

F = "/usr/share/fonts/truetype/dejavu/"
def font(name, size):
    return ImageFont.truetype(os.path.join(F, name), size)
BOLD = "DejaVuSans-Bold.ttf"
REG = "DejaVuSans.ttf"

OUT = "/home/user/video/cards"
os.makedirs(OUT, exist_ok=True)
ICON = Image.open("/home/user/mirasnama/public/icon-512.png").convert("RGBA")

def base(bg):
    im = Image.new("RGB", (W, H), bg)
    return im, ImageDraw.Draw(im)

def paste_icon(im, x, y, size):
    ic = ICON.resize((size, size), Image.LANCZOS)
    im.paste(ic, (x, y), ic)

def wrap(draw, text, fnt, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= maxw:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def bullet_card(im, d, x, y, w, h, title, lines, accent=TEAL):
    d.rounded_rectangle([x, y, x + w, y + h], 20, fill=WHITE, outline=(226, 220, 210), width=2)
    d.rounded_rectangle([x, y, x + 8, y + h], 4, fill=accent)
    ty = y + 28
    for i, t in enumerate(lines):
        fnt = font(BOLD if i == 0 else REG, 34 if i == 0 else 27)
        col = INK if i == 0 else INK2
        for ln in wrap(d, t, fnt, w - 72):
            d.text((x + 40, ty), ln, font=fnt, fill=col)
            ty += (46 if i == 0 else 38)
        ty += 6

# ————— 01 · TITLE —————
im, d = base(GREEN)
d.rectangle([0, H - 12, W, H], fill=TEAL)
paste_icon(im, W // 2 - 90, 150, 180)
d.text((W // 2, 400), "MirasHaq", font=font(BOLD, 108), fill=WHITE, anchor="mm")
d.text((W // 2, 470), "میراث حق", font=font(BOLD, 54), fill=(220, 240, 236), anchor="mm")
d.text((W // 2, 560), "Sourced inheritance, step by step", font=font(REG, 46), fill=(200, 226, 222), anchor="mm")
pill = "PRODUCT DEMO  ·  v0.1.0 BETA"
pw = int(d.textlength(pill, font=font(BOLD, 30))) + 90
d.rounded_rectangle([W // 2 - pw // 2, 640, W // 2 + pw // 2, 708], 34, fill=(220, 240, 236))
d.text((W // 2, 674), pill, font=font(BOLD, 30), fill=GREEN, anchor="mm")
d.text((W // 2, 800), "Educational tool. Not legal advice. Not a government service.",
       font=font(REG, 26), fill=(170, 205, 200), anchor="mm")
d.text((W // 2, 860), "math is deterministic  ·  47 sources with fetch dates  ·  case stays on device",
       font=font(REG, 26), fill=(170, 205, 200), anchor="mm")
im.save(f"{OUT}/01-title.png")

# ————— 08 · EVIDENCE —————
im, d = base(PAPER)
d.rectangle([0, 0, W, 14], fill=GREEN)
d.text((120, 110), "Why an advanced user can trust it", font=font(BOLD, 62), fill=INK)
d.text((120, 195), "Every claim below is a test result or a count from the running build.",
       font=font(REG, 32), fill=INK2)
cards = [
    ("489 / 489", "unit tests pass across 27 files"),
    ("57 + 52", "engine-vector and upstream golden tests"),
    ("97–100", "Lighthouse accessibility, four pages"),
    ("47", "sources, each with a fetch date"),
    ("Σ = 1", "the shares must sum to exactly one"),
    ("0", "console errors on the audited pages"),
]
for i, (big, small) in enumerate(cards):
    x = 120 + (i % 2) * 850
    y = 290 + (i // 2) * 220
    d.rounded_rectangle([x, y, x + 790, y + 180], 20, fill=WHITE, outline=(226, 220, 210), width=2)
    d.text((x + 40, y + 42), big, font=font(BOLD, 62), fill=GREEN)
    d.text((x + 40, y + 118), small, font=font(REG, 28), fill=INK2)
d.text((120, 980), "Deterministic engine  ·  AI collects facts and explains, it never computes a share",
       font=font(REG, 28), fill=INK2)
im.save(f"{OUT}/08-evidence.png")

# ————— 09 · BOUNDARIES —————
im, d = base(GREEN_DEEP)
d.text((120, 100), "What it will not do", font=font(BOLD, 66), fill=WHITE)
d.text((120, 190), "Four refusals that are the product, not the disclaimer.",
       font=font(REG, 32), fill=(190, 220, 215))
items = [
    ("It will not give legal advice", "every screen says so, in all three languages"),
    ("It will not use a forum post as law", "observed threads are labelled, never cited as a basis"),
    ("It will not compute a share with a language model", "the engine is the only thing that does math"),
    ("It will not release an unchecked document", "download sits behind a verification checklist"),
]
y = 300
for i, (a, b) in enumerate(items):
    d.rounded_rectangle([120, y, W - 120, y + 150], 18, fill=(15, 76, 70), outline=(60, 120, 112), width=2)
    d.text((170, y + 34), f"0{i+1}", font=font(BOLD, 40), fill=(140, 200, 190))
    d.text((250, y + 30), a, font=font(BOLD, 38), fill=WHITE)
    d.text((250, y + 88), b, font=font(REG, 28), fill=(180, 212, 206))
    y += 180
im.save(f"{OUT}/09-boundaries.png")

# ————— 10 · END —————
im, d = base(GREEN)
d.rectangle([0, H - 12, W, H], fill=TEAL)
paste_icon(im, W // 2 - 70, 170, 140)
d.text((W // 2, 380), "MirasHaq", font=font(BOLD, 92), fill=WHITE, anchor="mm")
d.text((W // 2, 445), "میراث حق", font=font(BOLD, 46), fill=(220, 240, 236), anchor="mm")
d.text((W // 2, 540), "mirashaq-pied.vercel.app", font=font(BOLD, 44), fill=(220, 240, 236), anchor="mm")
pill2 = "Early beta  ·  tell us where the route breaks in your province"
pw2 = int(d.textlength(pill2, font=font(BOLD, 30))) + 100
d.rounded_rectangle([W // 2 - pw2 // 2, 620, W // 2 + pw2 // 2, 700], 22, fill=(220, 240, 236))
d.text((W // 2, 660), pill2, font=font(BOLD, 30), fill=GREEN, anchor="mm")
d.text((W // 2, 790), "Free · No account · Case stays on your device · Educational, not legal advice",
       font=font(REG, 27), fill=(180, 215, 210), anchor="mm")
d.text((W // 2, 860), "Engine v0.1.0 · 47 sources with fetch dates · every claim dated",
       font=font(REG, 26), fill=(180, 215, 210), anchor="mm")
im.save(f"{OUT}/10-end.png")

print("cards written:", sorted(os.listdir(OUT)))
