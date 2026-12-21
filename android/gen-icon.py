#!/usr/bin/env python3
"""Launcher icons for «Хроники Легенд» (formerly «Мор и Ладан»): a blood-red d20 before a plague bell tower, censer smoke over a dark sky."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math, random
ROOT = Path(__file__).resolve().parent
RES = ROOT / 'app/src/main/res'
S = 512
def background():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 255)); px = im.load()
    for y in range(S):
        for x in range(S):
            d = math.hypot(x - S * 0.5, y - S * 0.38) / (S * 0.7)
            px[x, y] = (int(max(10, 92 - 80 * d)), int(max(6, 52 - 46 * d)), int(max(5, 26 - 22 * d)), 255)
    dr = ImageDraw.Draw(im)
    # bell tower silhouette
    dr.polygon([(226, 40), (286, 40), (300, 120), (212, 120)], fill=(14, 9, 8, 255))
    dr.polygon([(256, 0), (226, 44), (286, 44)], fill=(14, 9, 8, 255))
    dr.rectangle([196, 118, 316, 512], fill=(14, 9, 8, 255))
    dr.ellipse([238, 66, 274, 100], fill=(120, 70, 30, 255))
    # ground / rooftops
    dr.polygon([(0, 420), (70, 380), (120, 410), (180, 370), (330, 372), (380, 400), (440, 360), (512, 410), (512, 512), (0, 512)], fill=(8, 5, 5, 255))
    return im
def die():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    cx, cy, R = 256, 286, 168
    hexa = [(cx + R * math.cos(math.radians(90 + 60 * k)), cy - R * math.sin(math.radians(90 + 60 * k))) for k in range(6)]
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(glow).polygon(hexa, fill=(200, 60, 20, 150))
    im = Image.alpha_composite(im, glow.filter(ImageFilter.GaussianBlur(24))); dr = ImageDraw.Draw(im)
    dr.polygon(hexa, fill=(120, 18, 16, 255))
    tri = [(cx, cy - R * 0.62), (cx - R * 0.6, cy + R * 0.42), (cx + R * 0.6, cy + R * 0.42)]
    top, ul, ll, bot, lr, ur = hexa
    shade = [((top, ul, tri[0]), (150, 30, 24)), ((top, ur, tri[0]), (170, 40, 30)), ((ul, ll, tri[1]), (95, 14, 12)), ((ur, lr, tri[2]), (110, 18, 14)), ((ll, bot, tri[1]), (80, 10, 10)), ((lr, bot, tri[2]), (90, 12, 10))]
    for pts, c in shade: dr.polygon(list(pts), fill=c + (255,))
    for a, b in [(ul, tri[0]), (top, tri[0]), (ur, tri[0]), (ul, tri[1]), (ll, tri[1]), (bot, tri[1]), (bot, tri[2]), (lr, tri[2]), (ur, tri[2])]:
        dr.line([a, b], fill=(60, 8, 8, 255), width=5)
    dr.polygon(tri, fill=(185, 44, 34, 255))
    dr.line(hexa + [hexa[0]], fill=(226, 180, 96, 255), width=9, joint='curve')
    dr.line(tri + [tri[0]], fill=(226, 180, 96, 255), width=6, joint='curve')
    # "20" drawn with strokes (no font dependency)
    g = (240, 214, 150, 255); w = 13; y0, y1 = cy - 30, cy + 46; x2 = cx - 48
    dr.line([(x2, y0 + 12), (x2 + 12, y0), (x2 + 34, y0), (x2 + 40, y0 + 14), (x2, y1), (x2 + 42, y1)], fill=g, width=w, joint='curve')
    dr.rounded_rectangle([cx + 8, y0, cx + 50, y1], radius=20, outline=g, width=w)
    # smoke
    rnd = random.Random(7)
    smoke = Image.new('RGBA', (S, S), (0, 0, 0, 0)); sd = ImageDraw.Draw(smoke)
    for k in range(40):
        t = k / 40; x = 330 + 70 * math.sin(t * 7) + rnd.uniform(-10, 10); y = 120 - 120 * t
        r = 10 + 30 * t; sd.ellipse([x - r, y - r, x + r, y + r], fill=(200, 190, 170, int(70 * (1 - t))))
    im = Image.alpha_composite(smoke.filter(ImageFilter.GaussianBlur(8)), im)
    return im
# v0.6.2: the icon art is rendered by the game's own engraving engine (node tools/render_icon.cjs -> icon-art-*.png).
# When those files are present they are used as is; the procedural d20 above stays as the fallback.
FULL, ADAPT = ROOT / 'icon-art-full.png', ROOT / 'icon-art-adaptive.png'
if FULL.exists() and ADAPT.exists():
    full, adapt = Image.open(FULL).convert('RGBA'), Image.open(ADAPT).convert('RGBA')
    def rnd_mask(im, size):
        im = im.resize((size, size), Image.LANCZOS); m = Image.new('L', (size, size), 0); ImageDraw.Draw(m).ellipse([0, 0, size - 1, size - 1], fill=255); im.putalpha(m); return im
    for name, px in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
        p = RES / f'mipmap-{name}'; p.mkdir(parents=True, exist_ok=True)
        full.resize((px, px), Image.LANCZOS).save(p / 'ic_launcher.png'); rnd_mask(full, px).save(p / 'ic_launcher_round.png')
        fp = int(px * 2.25)
        adapt.resize((fp, fp), Image.LANCZOS).save(p / 'ic_launcher_background.png'); Image.new('RGBA', (fp, fp), (0, 0, 0, 0)).save(p / 'ic_launcher_foreground.png')
    full.save(ROOT / 'icon-512.png')
    raise SystemExit(0)
BG, FG = background(), die()
def draw(size, bg=True, fg=True, round_=False):
    if bg and fg: im = Image.alpha_composite(BG, FG)
    elif bg: im = BG.copy()
    else:
        im = Image.new('RGBA', (S * 3 // 2, S * 3 // 2), (0, 0, 0, 0)); im.paste(FG, (S // 4, S // 4), FG)
    im = im.resize((size, size), Image.LANCZOS)
    if round_:
        m = Image.new('L', (size, size), 0); ImageDraw.Draw(m).ellipse([0, 0, size - 1, size - 1], fill=255); im.putalpha(Image.composite(im.getchannel('A'), m, m))
    return im
for name, px in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    p = RES / f'mipmap-{name}'; p.mkdir(parents=True, exist_ok=True)
    draw(px).save(p / 'ic_launcher.png'); draw(px, round_=True).save(p / 'ic_launcher_round.png')
    fp = int(px * 2.25)
    draw(fp, bg=False).save(p / 'ic_launcher_foreground.png'); draw(fp, fg=False).save(p / 'ic_launcher_background.png')
draw(512).save(ROOT / 'icon-512.png')
