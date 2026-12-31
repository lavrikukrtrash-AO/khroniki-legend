"""Backgrounds: neon city, the bar room, the back bar, the street, Yana's flat."""
import sys
from PIL import ImageFont, ImageDraw
from kit import *
from items import ING, glass, liq, GL
from body import panel, folds

F = '../fonts/'
FONTS = {}


def text(c, x, y, t, col, fam='tiny5', size=8, sx=1, clip=None, vertical=0):
    """Pixel text -> painted on c. vertical: line step for stacked signs."""
    key = (fam, size)
    if key not in FONTS:
        from fontTools.ttLib import TTFont
        FONTS[key] = [(ImageFont.truetype(f'{F}{fam}-{s}.ttf', size), set(TTFont(f'{F}{fam}-{s}.ttf').getBestCmap())) for s in ('latin', 'cyrillic')]
    im = Image.new('1', (c.w, c.h), 0)
    d = ImageDraw.Draw(im); d.fontmode = '1'
    cx, cy = x, y
    for ch in t:
        f = next((f for f, cm in FONTS[key] if ord(ch) in cm), FONTS[key][0][0])
        d.text((cx, cy), ch, 1, font=f)
        if vertical: cy += vertical
        else: cx += f.getlength(ch)
    m = np.array(im)
    c.put(m, col, clip)
    return m


def glow(c, m, col, r=5, k=.8, dith=8, clip=None):
    g = ndi.gaussian_filter(m.astype(float), r)
    g = g / max(g.max(), 1e-6) * k
    q = np.floor(g * dith + c.B * .9 + .5) / dith
    mm = np.ones_like(m) if clip is None else clip
    c.add(mm & ~m, col, q)


def grad(c, stops, y0, y1, mask=None, dith=.9, n=22):
    t = np.clip((c.Y - y0) / (y1 - y0), 0, 1)
    pos = np.linspace(0, 1, len(stops))
    cols = np.array([rgb(s) for s in stops], float)
    t = np.clip(np.round(t * n + c.B * dith) / n, 0, 1)
    o = np.stack([np.interp(t, pos, cols[:, i]) for i in range(3)], -1)
    mask = np.ones(t.shape, bool) if mask is None else mask
    c.rgb[mask] = o[mask].astype(np.uint8); c.a |= mask


def city(w, h, seed=3, base=None, haze='#8a2c78', dense=1.0, tower=None, near=True):
    c = Cv(w, h)
    rs = np.random.RandomState(seed)
    base = base or h
    grad(c, ['#0c0824', '#1c1040', '#3a1a5c', '#6e2470', '#b43c78', '#f0707c'], -h * .15, h * 1.06)
    # stars, moon haze
    for _ in range(int(w * h / 1700)):
        x, y = rs.randint(0, w), rs.randint(0, int(h * .4)); c.put(c.rect(x, y, 1, 1), ('#8a7ac0', '#c8b8f0', '#5a4a90')[rs.randint(3)])
    cl = fbm(seed + 9, w, h, 60, 4)
    k = np.clip((cl - .5) * 2.4, 0, .5) * np.clip(1 - c.Y / h, .2, 1)
    c.blend(np.ones_like(c.a), '#a03c80', k, 6)
    LIT = ['#ffd890', '#ffb868', '#ff8a8c', '#7ce4f0', '#c8a0ff', '#fff0c8']
    layers = [(.42, '#6c2a72', 9, 20, 1), (.56, '#48205f', 13, 28, 1), (.70, '#2e174c', 18, 38, 2), (.92, '#170e32', 26, 54, 2)][:4 if near else 3]
    for li, (top, col, w0, w1, ws) in enumerate(layers):
        x = -rs.randint(0, 14)
        fog = mix(col, haze, .35)
        while x < w:
            bw = rs.randint(w0, w1); tall = rs.rand()
            bh = int(h * (1 - top) + h * (.10 + .34 * tall ** 1.6) * (1.12 - li * .16)) if li < 3 else int(h * (.10 + .26 * tall ** 2))
            y0 = h - bh
            m = c.rect(x, y0, bw, bh)
            t = np.clip((c.Y - y0) / max(bh, 1), 0, 1)
            c.shade(m, ramp(mix(col, '#0c0820', .35), col, mix(col, fog, .5), fog), t * .85 + (c.X - x < 2) * .2, .5)
            # setbacks and roofs
            r = rs.randint(6)
            if r == 0: q = c.rect(x + bw // 4, y0 - 7, bw // 2, 7); c.put(q, col); m |= q
            if r == 1:
                q = c.m(L((x, y0 + 1), (x + bw, y0 + 1), (x + bw, y0 - bw * .4))); c.put(q, col)
            if r in (2, 0):
                ax = x + rs.randint(3, max(4, bw - 3)); al = rs.randint(6, 18); c.put(c.rect(ax, y0 - al, 1, al), col); c.put(c.rect(ax, y0 - al - 1, 1, 1), '#ff4a5c')
            # windows
            st = 3 if ws == 1 else 5
            den = (.28, .36, .40, .34)[li] * dense
            hue = LIT[rs.randint(len(LIT))]
            row_lit = rs.rand(400) < .16
            for wy in range(y0 + 4, h - 2, st):
                for wx in range(x + 2, x + bw - ws - 1, st - (li > 1) * 0):
                    if rs.rand() < den * (1.7 if row_lit[wy % 400] else .8):
                        cc = hue if rs.rand() < .6 else LIT[rs.randint(len(LIT))]
                        cc = mix(cc, fog, (.52, .36, .16, .06)[li] + rs.rand() * .25)
                        c.put(c.rect(wx, wy, ws, ws if li < 3 else 3), cc)
            # neon signs
            if li >= 1 and rs.rand() < (.22, .22, .42, .50)[li] and bw > 14:
                sc = ['#ff4f9a', '#38e4f0', '#ffd04c', '#9c6cff', '#ff6c4c', '#6cf09c'][rs.randint(6)]
                if li >= 2:
                    word = ['СИНТ', 'НОЧЬ', 'ЛАПША', 'БАНЯ', 'ОТЕЛЬ', 'КАФЕ', 'ЗАРЯД', 'ЧИПЫ'][rs.randint(8)]
                    sx, sy = x + rs.randint(2, max(3, bw - 10)), y0 + rs.randint(6, 14)
                    sh = len(word) * 7 + 3
                    q = c.rect(sx, sy, 8, sh); c.put(q, mix(sc, '#0c0620', .82)); c.put(edge(q), sc)
                    text(c, sx + 2, sy - 0, word, mix(sc, '#ffffff', .4), vertical=7, clip=c.rect(sx, sy, 8, sh)); glow(c, edge(q), sc, 4, .5)
                else:
                    q = c.rect(x + 2, y0 + 5, bw - 4, 2); c.put(q, mix(sc, fog, .25)); glow(c, q, sc, 3, .35)
            x += bw + rs.randint(-3, 4 if li < 3 else 12)
        # haze between layers
        if li < 3: c.blend(np.ones_like(c.a), haze, np.clip((c.Y / h - .45) * (.62 - li * .12), 0, .5), 9)
        if tower and li == tower[2]:
            tx, tw = tower[0], tower[1]
            y0 = 14
            m = c.m(P((tx, h, 1), (tx + 4, h * .5), (tx + tw * .36, y0 + 10), (tx + tw / 2, y0, 1), (tx + tw * .64, y0 + 10), (tx + tw - 4, h * .5), (tx + tw, h, 1)))
            c.shade(m, ramp('#1c1244', '#2c1c60', '#44307c', '#6c4c9c'), .62 - .5 * np.clip((c.X - tx) / tw, 0, 1) + .2 * (c.Y / h), .4)
            for yy in range(y0 + 16, h, 4): c.put((np.floor(c.Y) == yy) & shrink(m, 2) & (np.floor(c.X) % 3 != 0) & (rs.rand(h, w) < .72), mix('#7ce4f0', '#44307c', .35))
            c.put(c.ln((tx + 5, h * .5), (tx + tw * .37, y0 + 10), (tx + tw / 2, y0), w=1), '#8cf0ff'); c.put(c.ln((tx + tw - 5, h * .5), (tx + tw * .63, y0 + 10), (tx + tw / 2, y0), w=1), '#58a8d8')
            # hologram drop
            dx, dy = tx + tw / 2, y0 + 46
            d = c.m(P((dx, dy - 20, 1), (dx + 12, dy + 2), (dx + 8, dy + 14), (dx, dy + 17), (dx - 8, dy + 14), (dx - 12, dy + 2)))
            c.blend(d, '#ffc84c', .55 + .2 * (np.floor(c.Y) % 2)); c.put(edge(d), '#fff0a8'); glow(c, d, '#ff9c3c', 8, .7)
            q = c.rect(dx - 5, dy + 1, 2, 7) & d; c.put(q, '#ffffff')
    return c


def brick(c, m, R, seed=1, bw=13, bh=6):
    rs = np.random.RandomState(seed)
    y = np.floor(c.Y).astype(int); x = np.floor(c.X).astype(int)
    r = y // bh; o = (x + (r % 2) * (bw // 2)) // bw
    n = rs.rand(400, 400)[r % 400, o % 400]
    joint = (y % bh == 0) | ((x + (r % 2) * (bw // 2)) % bw == 0)
    c.shade(m, R, .34 + .30 * n + .08 * ((y % bh) == 1), .25)
    c.put(m & joint, R[0])


def neon(c, paths, col, w=2.2, core=None, r=5, k=.9, halo=True, clip=None):
    m = np.zeros((c.h, c.w), bool)
    for p in paths:
        m |= c.cover(P(*p[:-1], close=True) if p[-1] == 'z' else P(*p, close=False), w) >= .45
    if halo: glow(c, m, col, r, k, clip=clip); glow(c, m, col, 2, .8, clip=clip)
    c.put(m, col)
    i = np.zeros_like(m)
    for p in paths: i |= c.cover(P(*p[:-1], close=True) if p[-1] == 'z' else P(*p, close=False), max(.8, w * .42)) >= .45
    c.put(i, core or mix(col, '#ffffff', .75))
    return m


def permille(x, y, s=1.0):
    """The bar's sign: 0‰"""
    q = lambda *a: [(x + p[0] * s, y + p[1] * s, *p[2:]) for p in a]
    o = lambda cx, cy, rx, ry: q(*[(cx + rx * math.sin(t), cy - ry * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 16, endpoint=False)]) + ['z']
    # the bar of the sign leans through (40, 18); the rings stand at the same distance on both sides of it
    return [o(9, 18, 8.5, 17)], [o(30, 8.5, 5.6, 7.2), q((49.5, 1.5, 1), (30.5, 34.5, 1)), o(50, 27.5, 5.6, 7.2), o(66, 27.5, 5.6, 7.2)]


WALL = ramp('#120a20', '#1c1030', '#2a1840', '#3a2252', '#4e3066')
WOOD = ramp('#160a18', '#281222', '#401c2c', '#5c2c34', '#80443c', '#a86448')
SEAT = ramp('#200818', '#3c0e26', '#601a36', '#8c2c48', '#bc4c60', '#e88884')
SW, SH_ = 404, 250


def bar_room():
    """What Yana sees from behind the counter. Window panes stay transparent for the live city."""
    c = Cv(SW, SH_, '#120a20')
    wall = c.rect(0, 26, SW, 200)
    c.shade(wall, WALL, .46 - np.abs(c.X - 200) / 900 - (c.Y - 100) / 700, .5)
    # brick pillar on the right
    br = c.rect(268, 26, 136, 150); brick(c, br, ramp('#1a0c22', '#34162e', '#4c2238', '#663044', '#844452'), 2)
    c.blend(br, '#120a20', np.clip((c.X - 330) / 160, 0, .45) + np.clip((60 - c.Y) / 80, 0, .5), 7)
    # ceiling
    cl = c.rect(0, 0, SW, 30); c.shade(cl, WALL, .30 - (28 - c.Y) / 120, .4)
    for x in range(-20, SW, 58): q = c.m(L((x, 0), (x + 13, 0), (200 + (x + 10 - 200) * .84, 30), (200 + (x - 200) * .84, 30))); c.shade(q, WOOD, .30 + .3 * (c.Y / 30), .3); c.put(edge(q) & (c.X < 200), WOOD[0])
    c.put(c.rect(0, 29, SW, 3), WOOD[1]); c.put(c.rect(0, 29, SW, 1), WOOD[3])
    # duct
    d = c.rect(0, 9, SW, 9); c.shade(d, ramp('#141028', '#241c40', '#3c3460', '#5c5488'), .8 - np.abs(c.Y - 12) / 7, .3)
    for x in range(12, SW, 44): c.put(c.rect(x, 8, 3, 11), '#4a4270'); c.put(c.rect(x + 2, 8, 1, 11), '#141028')
    # window frame
    wx0, wy0, wx1, wy1 = 14, 40, 256, 156
    fr = c.rect(wx0 - 5, wy0 - 5, wx1 - wx0 + 10, wy1 - wy0 + 12); c.shade(fr, WOOD, .42 - (c.Y - wy0) / 500, .2); c.put(edge(fr), WOOD[0]); c.put(c.rect(wx0 - 5, wy0 - 5, wx1 - wx0 + 10, 1), WOOD[4])
    hole = np.zeros_like(c.a)
    n = 4; pw = (wx1 - wx0) / n
    for i in range(n):
        x0 = int(wx0 + i * pw) + 2; x1 = int(wx0 + (i + 1) * pw) - 2
        hole |= c.rect(x0, wy0, x1 - x0, 24) | c.rect(x0, wy0 + 28, x1 - x0, wy1 - wy0 - 28)
    c.put(edge(grow(hole, 1)) & ~hole, WOOD[0]); c.put(shift(hole, 0, 1) & ~hole, WOOD[4])
    sill = c.rect(wx0 - 9, wy1 + 4, wx1 - wx0 + 18, 5); c.shade(sill, WOOD, .7); c.put(shift(sill, 0, 4) & ~sill, WOOD[0]); c.put(c.rect(wx0 - 9, wy1 + 4, wx1 - wx0 + 18, 1), WOOD[5])
    # wainscot
    wn = c.rect(0, 165, SW, 60); c.shade(wn, WOOD, .34 - (c.Y - 165) / 300, .3); c.put(c.rect(0, 165, SW, 2), WOOD[3]); c.put(c.rect(0, 167, SW, 1), WOOD[0])
    for x in range(6, SW, 34): q = c.rect(x, 172, 26, 40); c.put(edge(q), WOOD[1]); c.put(edge(q) & shift(~q, 0, -1), WOOD[3])
    # neon sign over the bricks
    z, p = permille(286.5, 53, 1.12)
    board = c.rect(280, 44, 94, 58); c.put(board, '#160c26'); c.put(edge(board), '#3a2252'); c.put(c.rect(280, 44, 94, 1), '#5a3a70')
    for x, y in ((283, 47), (369, 47), (283, 97), (369, 97)): c.put(c.rect(x, y, 2, 2), '#6a5a88')
    c.put(c.ln((327, 32), (327, 44), w=1.4), '#0c0618')
    off = c.copy()
    for grp, col in ((z, '#4a2440'), (p, '#1c4454')):
        for q in grp: off.put(off.cover(P(*q[:-1], close=True) if q[-1] == 'z' else P(*q, close=False), 2.6) >= .45, col)
    neon(c, z, '#ff4f9a', 3.0, r=9, k=.75); neon(c, p, '#3ce8f4', 2.6, r=9, k=.75)
    # menu chalkboard under it
    mb = c.rect(284, 112, 46, 44); c.put(mb, '#101c24'); c.put(edge(mb), WOOD[4]); c.put(grow(mb) & ~mb, WOOD[1])
    text(c, 290, 112, 'ЖИВОЙ', '#d8f0e0'); text(c, 288, 120, 'БАР', '#ff9cb8'); text(c, 304, 120, '18+', '#ffe08a')
    for i, w_ in enumerate((30, 22, 34, 26)): c.put(c.rect(289, 133 + i * 5, w_, 1), '#6a8c90'); c.put(c.rect(322, 133 + i * 5, 4, 1), '#ffe08a')
    # jukebox
    J = ramp('#1a0a24', '#3c1434', '#6c2444', '#a83c50', '#e07058', '#ffc080')
    jb = c.m(P((346, 206, 1), (346, 134), (352, 118), (370, 110), (388, 118), (394, 134), (394, 206, 1))); c.shade(jb, J, .50 + .5 * c.vol(jb, 8), .3); c.put(edge(jb), J[0])
    for ins_, col in ((3, '#ffb040'), (6, '#ff4f9a'), (9, '#3ce8f4')):
        q = [(346 + ins_, 176, 1), (346 + ins_, 136), (353 + ins_ * .7, 121 + ins_ * .6), (370, 111 + ins_), (387 - ins_ * .7, 121 + ins_ * .6), (394 - ins_, 136), (394 - ins_, 176, 1)]; neon(c, [q], col, 1.7, r=4, k=.45)
    sc = c.m(P((358, 158, 1), (358, 136), (370, 126), (382, 136), (382, 158, 1))); c.shade(sc, ramp('#1c1040', '#3c2070', '#6c3ca0', '#b070d8'), .9 - (c.Y - 126) / 40, .5); c.put(edge(sc), J[5])
    rec = c.m(ell(370, 146, 8, 8)); c.put(rec, '#140a20'); c.put(edge(c.m(ell(370, 146, 5.4, 5.4))), '#3a2a50'); c.put(c.m(ell(370, 146, 2.6, 2.6)), '#ff4f6c')
    for i in range(5): c.put(c.rect(360 + i * 4, 163, 3, 3), ('#ffd04c', '#ff6c9c', '#7cf0f4')[i % 3])
    gr = c.rect(356, 172, 28, 26); c.put(gr, J[1]); 
    for x in range(357, 384, 3): c.put(c.rect(x, 173, 1, 24), J[3])
    # lamps
    for x, y, r in ((52, 60, 1), (150, 52, .8), (240, 56, .9)):
        c.put(c.ln((x, 28), (x, y - 9), w=1), '#0c0618')
        s_ = c.m(P((x - 3 * r, y - 10, 1), (x + 3 * r, y - 10, 1), (x + 13 * r, y + 2, 1), (x - 13 * r, y + 2, 1))); c.shade(s_, ramp('#0c1a24', '#14343c', '#1f5a5c', '#3c8c80', '#8cd0b0'), .6 - .5 * np.clip((c.X - x + 6) / 18, 0, 1), .2); c.put(edge(s_), '#081018')
        b = c.m(ell(x, y + 3, 7 * r, 2.6 * r)); c.put(b, '#fff4c8'); glow(c, b, '#ffb060', 9, .62); glow(c, b, '#ffd890', 3, .6)
        off.rgb[...] = np.where(((c.Y < 80) & (np.abs(c.X - x) < 34))[..., None], c.rgb, off.rgb)
        cone = c.m(L((x - 9 * r, y + 5), (x + 9 * r, y + 5), (x + 46 * r, 200), (x - 46 * r, 200)))
        c.add(cone & ~hole, '#ff9850', np.floor(np.clip(.26 - (c.Y - y) / 560, 0, 1) * (1 - np.abs(c.X - x) / (8 + (c.Y - y) * .32 + 4)).clip(0, 1) * 10 + c.B + .5) / 10 * .9)
    # booths
    def booth(x, w_, y=172, b=.5):
        bk = c.m(P((x, 226, 1), (x, y + 8), (x + 6, y), (x + w_ - 6, y), (x + w_, y + 8), (x + w_, 226, 1))); c.shade(bk, SEAT, b + .45 * c.vol(bk, 6), .25); c.put(edge(bk), SEAT[0])
        for i in range(1, int(w_ // 16)): c.put(c.ln((x + i * w_ / (w_ // 16), y + 4), (x + i * w_ / (w_ // 16), 226), w=1), SEAT[1], bk)
        c.put(c.ln((x + 6, y + 1), (x + w_ - 6, y + 1), w=1), SEAT[4], bk)
        for i in range(int(w_ // 16)):
            for yy in (y + 14, y + 30): c.put(c.rect(x + 8 + i * w_ / (w_ // 16), yy, 2, 2), SEAT[1]); c.put(c.rect(x + 8 + i * w_ / (w_ // 16), yy, 1, 1), SEAT[5])
    # patrons as dark shapes in the booths
    def patron(x, y, s=1.0, col='#1a0e2a', rimc='#ff6ca8', visor=None, side=1):
        h_ = c.m(ell(x, y, 8 * s, 9.5 * s)) | c.m(P((x - 9 * s, y - 2), (x - 5 * s, y - 12 * s), (x + 6 * s, y - 11 * s), (x + 9.5 * s, y), (x + 5 * s, y + 4)))
        b = c.m(P((x - 5 * s, y + 6 * s), (x + 5 * s, y + 6 * s), (x + 17 * s, y + 16 * s), (x + 20 * s, y + 46 * s, 1), (x - 20 * s, y + 46 * s, 1), (x - 17 * s, y + 16 * s)))
        m = h_ | b; c.put(m, col); r_ = m & ~shift(m, -side, 0); c.put(r_, rimc); c.put(m & shift(r_, -side, 0) & (np.floor(c.Y) % 2 == 0), mix(rimc, col, .5)); q = m & ~shift(m, 0, 1); c.put(q, mix('#ffb060', col, .35))
        if visor: q = c.rect(x - 6 * s, y - 2, 11 * s, 2); c.put(q, visor); glow(c, q, visor, 3, .5)
    patron(40, 158, .86, visor='#3ce8f4'); patron(82, 160, .8, '#1e1030', '#7a4ca0', side=-1)
    booth(-6, 118, 176, .52); booth(286, 60, 182, .42)
    for x, y in ((60, 190),):
        t = c.m(ell(x, y + 3, 32, 5)); c.shade(t, WOOD, .8 - (c.X - x + 30) / 90, .3); c.put(edge(t), WOOD[0]); c.put(c.rect(x - 2, y + 7, 4, 30), WOOD[1])
        b = c.rect(x - 2, y - 7, 5, 7); c.put(b, '#ff9a4c'); c.put(c.rect(x - 1, y - 6, 2, 4), '#fff0b0'); glow(c, b, '#ff8a3c', 6, .55)
        g = c.rect(x + 11, y - 6, 5, 7); c.put(g, '#8a2c50'); c.put(edge(g), '#e8a0b8')
    # stool backs near the counter
    c.blend(c.rect(0, 0, SW, SH_), '#0c0618', np.clip((np.hypot((c.X - 202) / 1.5, c.Y - 110) - 120) / 160, 0, .55), 8)
    diff = (off.rgb != c.rgb).any(-1) & c.rect(262, 30, 134, 90)
    c.a[hole] = False
    o2 = c.copy(); o2.rgb[c.rect(268, 32, 128, 80)] = off.rgb[c.rect(268, 32, 128, 80)]; o2.a[:] = c.rect(268, 32, 128, 80)
    return c, o2


def counter(w=SW, h=44):
    c = Cv(w, h)
    top = c.rect(0, 2, w, h)
    t = .30 + .16 * noise2(4, w, h, 30) + .1 * noise1(5)(c.Y * 1.7 + c.X * .012) - (c.Y / h) * .12
    c.shade(top, WOOD, t, .35)
    # long grain
    n = noise1(8, 97)
    c.put(top & (n(c.Y * 2.3 + n(c.X * .02) * 5) > .80), WOOD[1])
    # reflections of the neon and lamps
    for x, col, wd, k in ((60, '#ff9c50', 20, .42), (150, '#ff9c50', 14, .3), (318, '#ff4f9a', 18, .42), (346, '#3ce8f4', 16, .36), (242, '#ff9c50', 14, .3)):
        x = x * w / SW
        g = np.exp(-((c.X - x) / wd) ** 2) * np.clip(1 - (c.Y - 4) / 34, 0, 1) * k * (.6 + .5 * n(c.Y * 1.9)); c.add(top, col, np.floor(g * 9 + c.B + .5) / 9)
    c.put(c.rect(0, 0, w, 2), '#c89858'); c.put(c.rect(0, 0, w, 1), '#ffe0a0'); c.put(c.rect(0, 2, w, 1), WOOD[0]); c.put(c.rect(0, 3, w, 1), WOOD[4])
    for x in range(int(w * .1), w, 7): c.put(c.rect(x, 0, 2, 1), '#fff6d8', c.rect(0, 0, w, 2) & (np.floor(c.X * .05) % 3 == 1))
    return c


def bar_mat():
    c = Cv(76, 12)
    m = c.m(L((8, 1), (68, 1), (75, 11), (1, 11))); c.shade(m, ramp('#0c0a18', '#181430', '#2a2448'), .7 - c.Y / 20, .3)
    c.put(m & (np.floor(c.X) % 3 == 0) & (np.floor(c.Y) % 2 == 0), '#080614'); c.put(edge(m), '#0a0614'); c.put(c.seg((8, 1), (67, 1)), '#4a4078')
    return c


def backbar(w=640, h=400):
    """Title: shelves of real bottles, lit from below."""
    c = Cv(w, h, '#0e0820')
    c.shade(c.rect(0, 0, w, h), WALL, .36 - np.abs(c.X - w / 2) / 1400, .5)
    names = [n for n in ING if n not in ('mint', 'egg', 'espresso', 'spice', 'cola', 'grape', 'cream', 'lime', 'lemon', 'orange', 'cran', 'pine', 'tomato', 'coco')]
    rs = np.random.RandomState(12)
    bots = {n: ING[n]() for n in names}
    # mirrored back panel with light
    for x0, x1, col in ((14, 206, '#ff4f9a'), (222, 418, '#ff9c50'), (434, 626, '#3ce8f4')):
        p = c.rect(x0, 34, x1 - x0, 268)
        grad(c, ['#1a0e34', '#241446', '#2e1a56'], 34, 302, p)
        fr = grow(p, 4) & ~p; c.shade(fr, WOOD, .62 - (c.Y - 30) / 700, .2); c.put(edge(grow(p, 4)), WOOD[0]); c.put(c.rect(x0 - 4, 30, x1 - x0 + 8, 1), WOOD[5])
        for sy in (96, 162, 228, 292):
            # light strip and its glow on the panel
            q = p & (c.Y < sy) & (c.Y > sy - 62)
            g = np.clip(1 - (sy - c.Y) / 52, 0, 1) ** 1.5 * (.62 + .2 * np.cos((c.X - (x0 + x1) / 2) / (x1 - x0) * 5))
            c.add(q, col, np.floor(g * 11 + c.B + .5) / 11 * .82)
            x = x0 + 4 + rs.randint(0, 6); last = None
            while x < x1 - 26:
                n = names[rs.randint(len(names))]
                if n == last: continue
                last = n; b = bots[n]
                if rs.rand() < .10: x += 12; continue
                # darkened reflection behind
                r = b.copy(); r.rgb = (r.rgb * .32 + np.array(rgb(col)) * .16).astype(np.uint8); c.paste(r, x + 6, sy - 43)
                c.paste(b, x, sy - 39); hl = np.zeros_like(c.a); y0 = sy - 39
                hl[y0:y0 + BH_, x:x + BW_] = b.a; e = hl & ~shift(hl, 0, -1); x += rs.randint(19, 26)
                k = np.clip(1 - (sy - c.Y) / 16, 0, 1) * .5; c.add(hl, col, np.floor(k * 8 + c.B + .5) / 8)
            sh = c.rect(x0, sy, x1 - x0, 5); c.put(sh, mix(col, '#ffffff', .55)); c.put(c.rect(x0, sy + 1, x1 - x0, 1), col); c.put(c.rect(x0, sy + 2, x1 - x0, 3), WOOD[2]); c.put(c.rect(x0, sy + 5, x1 - x0, 1), WOOD[0])
    # cornice
    q = c.rect(0, 0, w, 26); c.shade(q, WOOD, .40 - (26 - c.Y) / 90, .3); c.put(c.rect(0, 25, w, 2), WOOD[4]); c.put(c.rect(0, 27, w, 2), WOOD[0])
    for x in range(0, w, 16): c.put(c.rect(x, 18, 8, 5), WOOD[1]); c.put(c.rect(x, 18, 8, 1), WOOD[3])
    # cabinet under the shelves
    q = c.rect(0, 304, w, h - 304); c.shade(q, WOOD, .30 - (c.Y - 304) / 700, .3)
    for x in range(8, w, 70): r = c.rect(x, 312, 60, 70); c.put(edge(r), WOOD[1]); c.put(edge(r) & shift(~r, 0, -1), WOOD[3]); c.put(c.rect(x + 28, 318, 5, 2), '#e8a830')
    c.blend(c.rect(0, 0, w, h), '#0a0518', np.clip((np.hypot((c.X - w / 2) / 1.45, c.Y - 180) - 150) / 230, 0, .62), 9)
    return c


BW_, BH_ = 26, 40


def logo():
    """«НОЛЬ ПРОМИЛЛЕ» as bent neon tubes: lit and dark versions."""
    W_, H_ = 252, 92
    L_ = {
        'Н': [[(0, 0, 1), (0, 20, 1)], [(12, 0, 1), (12, 20, 1)], [(0, 10, 1), (12, 10, 1)]],
        'О': [[(6.5, 0), (13, 6), (13, 14), (6.5, 20), (0, 14), (0, 6), 'z']],
        'Л': [[(-1, 20, 1), (2, 18), (4, 8), (5, 0, 1), (13, 0, 1), (13, 20, 1)]],
        'Ь': [[(0, 0, 1), (0, 20, 1), (7, 20), (12, 15), (7, 9.6), (0, 9.6, 1)]],
        'П': [[(0, 20, 1), (0, 0, 1), (12, 0, 1), (12, 20, 1)]],
        'Р': [[(0, 20, 1), (0, 0, 1), (7, 0), (12, 5.6), (7, 11), (0, 11, 1)]],
        'М': [[(0, 20, 1), (0, 0, 1), (7.5, 12, 1), (15, 0, 1), (15, 20, 1)]],
        'И': [[(0, 0, 1), (0, 20, 1), (12, 1, 1), (12, 20, 1)]],
        'Е': [[(11, 0, 1), (0, 0, 1), (0, 20, 1), (11, 20, 1)], [(0, 10, 1), (9, 10, 1)]],
    }
    adv = dict(М=22, Л=20)

    def word(t, x, y, k):
        out = []
        for ch in t:
            for p in L_[ch]: out.append([q if q == 'z' else (x + q[0] * k, y + q[1] * k, *q[2:]) for q in p])
            x += adv.get(ch, 19) * k
        return out
    a = word('НОЛЬ', 22, 10, 1.72); b = word('ПРОМИЛЛЕ', 22, 58, 1.24)
    z, p = permille(160, 9, .96)
    res = []
    for lit in (1, 0):
        c = Cv(W_, H_, '#000000'); 
        if lit:
            neon(c, a, '#ff4f9a', 4.2, r=6, k=.55); neon(c, b, '#3ce8f4', 3.2, r=6, k=.5); neon(c, z + p, '#ffc04c', 3, r=6, k=.45)
            m = c.rgb.max(-1); al = np.clip(m.astype(float) * 1.15, 0, 255).astype(np.uint8)
            rgbq = c.rgb.astype(float) / np.maximum(m[..., None], 1) * 255
            im = np.dstack([np.clip(rgbq, 0, 255).astype(np.uint8), (al // 17 * 17)])
        else:
            al = np.zeros((H_, W_), np.uint8)
            for g, col, w_ in ((a, '#5a2c48', 4.2), (b, '#24505c', 3.2), (z + p, '#5a4428', 3)):
                for q in g:
                    mm = c.cover(P(*q[:-1], close=True) if q[-1] == 'z' else P(*q, close=False), w_) >= .45; c.put(mm, col); al[mm] = 255
            im = np.dstack([c.rgb, al])
        res.append(Image.fromarray(im))
    return res


def street(w=640, h=360):
    """The bar from outside, in the rain. Lower part mirrors the wall in the wet road."""
    c = Cv(w, h)
    gy = 292  # ground line
    ct = city(w, 210, 21, tower=(386, 70, 1), near=False); c.paste(ct, 0, 0)
    B1 = ramp('#0e0a20', '#1a1230', '#281c42', '#382a56', '#4c3c6c')
    BR = ramp('#160a1c', '#2a1228', '#3e1c34', '#542a42', '#6e3c50')
    # left house
    q = c.rect(0, 60, 176, gy - 60); c.shade(q, B1, .42 - (c.Y - 60) / 900, .4); c.put(c.rect(0, 58, 180, 4), B1[4]); c.put(c.rect(0, 62, 180, 2), B1[0])
    rs = np.random.RandomState(6)
    for y in range(76, 200, 34):
        for x in range(12, 160, 38):
            on = rs.rand() < .5; col = ('#ffc070', '#7ce0ec', '#ff8aa8')[rs.randint(3)]
            f = c.rect(x, y, 22, 22); c.put(grow(f, 2), B1[1])
            if on: grad(c, [mix(col, '#ffffff', .3), col, mix(col, '#40204c', .5)], y, y + 22, f); c.put(c.rect(x, y, 22, 5), mix(col, '#5a2c50', .5))
            else: c.put(f, '#141028'); c.put(c.ln((x + 3, y + 18), (x + 14, y + 3), w=2), '#2a2450')
            c.put(c.rect(x + 10, y, 1, 22), B1[0]); c.put(c.rect(x - 3, y + 23, 28, 2), B1[4])
            if rs.rand() < .35: a = c.rect(x + 2, y + 25, 16, 9); c.shade(a, ramp('#2a2648', '#4a4670', '#7a789c'), .8 - (c.Y - y - 25) / 14); c.put(edge(a), '#141028'); c.put(c.m(ell(x + 13, y + 29.5, 3, 3)), '#1c1838')
    # right tower block with alley
    q = c.rect(470, 40, 170, gy - 40); c.shade(q, B1, .34 - (c.Y - 60) / 900, .4); c.put(c.rect(466, 38, 174, 4), B1[3])
    for y in range(54, 210, 26):
        for x in range(484, 634, 30):
            on = rs.rand() < .42; col = ('#ffc070', '#7ce0ec', '#c890ff')[rs.randint(3)]; f = c.rect(x, y, 16, 15); c.put(grow(f), B1[0]); c.put(f, mix(col, '#40204c', .25 + rs.rand() * .3) if on else '#120e26')
            if on: c.put(c.rect(x, y, 16, 3), mix(col, '#40204c', .6))
    # the bar
    bx0, bx1 = 172, 472
    f = c.rect(bx0, 96, bx1 - bx0, gy - 96); brick(c, f, BR, 3, 15, 7)
    c.put(c.rect(bx0 - 4, 92, bx1 - bx0 + 8, 6), BR[4]); c.put(c.rect(bx0 - 4, 98, bx1 - bx0 + 8, 2), BR[0]); c.put(c.rect(bx0 - 4, 92, bx1 - bx0 + 8, 1), '#a86c70')
    for x in range(bx0 + 18, bx1 - 20, 62):  # upper dark windows
        q = c.rect(x, 110, 30, 32); c.put(grow(q, 2), BR[1]); c.put(q, '#120c26'); c.put(c.ln((x + 4, 136), (x + 20, 114), w=2.4), '#2a2050'); c.put(c.rect(x + 14, 110, 2, 32), BR[1]); c.put(c.rect(x - 4, 144, 38, 3), BR[4])
    # signboard
    sb = c.rect(196, 152, 252, 22); c.put(sb, '#120a20'); c.put(edge(sb), '#4c2c50')
    word = text(c, 222, 155, 'НОЛЬ ПРОМИЛЛЕ', '#ffd0e4', 'press-start-2p', 16); glow(c, word, '#ff4f9a', 5, .8); glow(c, word, '#ff4f9a', 2, .5)
    # shop front: big warm window and door
    win = c.rect(198, 186, 150, 70); c.put(grow(win, 4), WOOD[2]); c.put(edge(grow(win, 4)), WOOD[0]); c.put(c.rect(194, 182, 158, 1), WOOD[5])
    grad(c, ['#ffd890', '#ffb060', '#e87848', '#a84450'], 186, 256, win)
    # inside: shelves, bottles, silhouettes
    for sy in (206, 224):
        c.put(c.rect(204, sy, 138, 2), '#6c2c34')
        x = 206
        while x < 336:
            hh = rs.randint(8, 14); col = ('#8c2030', '#3c6c40', '#c86420', '#2c5c8c', '#e8b040', '#6c3c8c')[rs.randint(6)]; c.put(c.rect(x, sy - hh + 4, 4, hh - 4), col); c.put(c.rect(x + 1, sy - hh, 2, 5), col); c.put(c.rect(x, sy - hh + 5, 1, hh - 7), mix(col, '#ffffff', .5)); x += rs.randint(6, 10)
    for x, s_ in ((232, 1), (256, .9), (318, 1.05)):
        m = c.m(ell(x, 234, 6 * s_, 7 * s_)) | c.m(P((x - 12 * s_, 258, 1), (x - 10 * s_, 244), (x, 240), (x + 10 * s_, 244), (x + 12 * s_, 258, 1))); c.put(m & win, '#3c1428'); c.put(m & win & ~shift(m, 0, 1), '#8c3c44')
    for x in (247, 298): c.put(c.rect(x, 186, 3, 70), WOOD[2]); c.put(c.rect(x, 186, 1, 70), WOOD[4])
    c.add(win & (((c.X - c.Y) % 60) < 9), '#ffffff', .16)
    dr = c.rect(372, 184, 42, gy - 184); c.put(grow(dr, 4), WOOD[1]); c.shade(dr, WOOD, .52 - (c.X - 372) / 160, .2); gl = c.rect(379, 192, 28, 44); grad(c, ['#ffd890', '#f08c50', '#a84450'], 192, 236, gl); c.put(edge(gl), WOOD[0]); c.put(edge(dr), WOOD[0]); c.put(c.rect(405, 246, 3, 10), '#f0c050'); c.put(c.rect(381, 246, 18, 9), '#1c1028'); text(c, 383, 244, 'ОТКР.', '#7cf0a8')
    st = c.rect(364, gy - 5, 58, 5); c.put(st, '#6c5a78'); c.put(c.rect(364, gy - 5, 58, 1), '#a898b0')
    # round sign on a bracket
    c.put(c.rect(430, 186, 3, 5), BR[0]); c.put(c.rect(432, 188, 26, 2), '#0c0616'); r = c.rect(434, 190, 32, 40); c.put(r, '#140a24'); c.put(edge(r), '#5a3a70'); neon(c, [[(438, 197, 1), (462, 197, 1), (450, 211, 1), 'z'], [(450, 211, 1), (450, 223, 1)], [(443, 224, 1), (457, 224, 1)]], '#3ce8f4', 1.6, r=6, k=.6); neon(c, [[(442, 200, 1), (458, 200, 1)], [(456, 199, 1), (461, 192, 1)]], '#ff4f9a', 1.6, r=5, k=.6)
    # vending machine of Ambrosia
    vm = c.rect(504, 214, 44, gy - 214); c.shade(vm, ramp('#0c2c44', '#14506c', '#1c7c94', '#38b4c4', '#8cecf0'), .62 - (c.X - 504) / 90, .2); c.put(edge(vm), '#06141c'); sc = c.rect(509, 220, 26, 44); grad(c, ['#d8ffff', '#8cecf0', '#38b4c4'], 220, 264, sc); glow(c, sc, '#38d8e8', 10, .6)
    for y in (224, 235, 246, 256):
        for x in (511, 517, 523, 529): c.put(c.rect(x, y, 4, 7), ('#ff4f9a', '#ffd04c', '#6c5cf0', '#48e08c')[(x + y) % 4]); c.put(c.rect(x, y, 4, 1), '#ffffff')
    c.put(c.rect(538, 224, 6, 10), '#06141c'); c.put(c.rect(539, 226, 4, 2), '#7cf0a8'); c.put(c.rect(511, 272, 22, 8), '#06141c'); text(c, 508, 200, 'СИНТ', '#8cf0ff'); q = c.rect(504, 203, 26, 9); 
    # shutter on the left
    sh = c.rect(24, 222, 110, gy - 222); c.shade(sh, ramp('#1c1834', '#2e2a50', '#444070', '#605c8c'), .55 + .3 * ((np.floor(c.Y) % 6) < 2) - (c.X - 24) / 300, .2); c.put(edge(sh), '#0c0a1c'); c.put(c.rect(18, 214, 122, 8), B1[3]); c.put(c.rect(18, 214, 122, 1), B1[4])
    for pth, col in (([(40, 268), (52, 238), (60, 262), (70, 240), (78, 268)], '#ff4f9a'), ([(90, 240), (84, 254), (96, 268), (108, 256), (100, 240), (92, 250)], '#3ce8f4')): c.put(c.ln(*pth, w=4) & sh, col); c.put(shift(c.ln(*pth, w=1.4), -1, -1) & sh, '#ffffff')
    # cables
    for a in (((0, 96), (90, 122), (180, 108)), ((0, 70), (100, 112), (176, 100)), ((466, 90), (560, 120), (640, 96)), ((466, 110), (550, 150), (640, 130)), ((172, 150), (120, 176), (60, 172), (0, 188))): c.put(c.ln(*a, w=1.2), '#0a0616')
    # light on the wall
    c.add(c.rect(150, 176, 330, gy - 176) & ~win & ~gl, '#ff8a4c', np.floor(np.clip(.5 - np.hypot((c.X - 290) / 2.2, c.Y - 226) / 120, 0, .5) * 9 + c.B + .5) / 9)
    c.add(c.rect(460, 190, 130, gy - 190) & ~vm, '#2cc0d8', np.floor(np.clip(.4 - np.hypot(c.X - 524, c.Y - 244) / 130, 0, .4) * 9 + c.B + .5) / 9)
    # pavement + mirror
    wet = c.rect(0, gy, w, h - gy)
    src = np.clip(gy - 1 - ((c.Y - gy) * 1.9).astype(int), 0, gy - 1).astype(int)
    n = noise2(4, w, h, 9); dx = ((n - .5) * 9 * (.4 + (c.Y - gy) / 60)).astype(int)
    xs = np.clip(np.floor(c.X).astype(int) + dx, 0, w - 1)
    ref = c.rgb[src, xs].astype(float)
    k = np.clip(.60 - (c.Y - gy) / 170 + (fbm(7, w, h, 40, 3) - .5) * .9, .10, .72)
    k = np.floor(k * 9 + c.B * .8 + .5) / 9
    base_ = np.array(rgb('#140c26'), float) + ((c.Y - gy) / 70)[..., None] * np.array([6, 4, 10])
    o = base_ * (1 - k[..., None]) + ref * k[..., None]
    c.rgb[wet] = np.clip(o, 0, 255).astype(np.uint8)[wet]; c.a[:] = True
    c.put(c.rect(0, gy, w, 2), '#5a4a70'); c.put(c.rect(0, gy + 2, w, 1), '#0c0618'); c.put(c.rect(0, gy + 17, w, 1), '#0e081c'); c.put(c.rect(0, gy + 18, w, 1), '#3a2c54')
    for x in range(20, w, 64): c.put(c.seg((x, gy + 3), (320 + (x - 320) * 1.06, gy + 16)), '#0e081c')
    return c


def flat(w=640, h=360):
    """Yana's flat; window panes are transparent."""
    c = Cv(w, h)
    W_ = ramp('#120c26', '#1c1438', '#2a1e4e', '#3a2c64', '#50407e')
    c.shade(c.rect(0, 0, w, 262), W_, .50 - np.abs(c.X - 250) / 1100 - (c.Y - 80) / 900, .5)
    fl = c.rect(0, 262, w, h - 262); c.shade(fl, WOOD, .36 - (c.Y - 262) / 600, .3)
    for i in range(-14, 30): c.put(c.ln((320 + (i * 40 - 320) * .72, 262), (320 + (i * 40 - 320) * 1.3, h), w=1), WOOD[1], fl)
    for y in (276, 296, 322): c.put(c.rect(0, y, w, 1), WOOD[1])
    c.put(c.rect(0, 256, w, 6), W_[1]); c.put(c.rect(0, 256, w, 1), W_[4])
    # window
    wx, wy, ww, wh = 126, 40, 216, 140
    fr = c.rect(wx - 6, wy - 6, ww + 12, wh + 12); c.shade(fr, ramp('#2a2448', '#443c6c', '#6a6094', '#9a90bc'), .62 - (c.Y - 40) / 400, .2); c.put(edge(fr), '#120c26')
    hole = c.rect(wx, wy, 104, wh) | c.rect(wx + 112, wy, 104, wh); c.put(grow(hole) & ~hole, '#120c26')
    sl = c.rect(wx - 14, wy + wh + 6, ww + 28, 7); c.shade(sl, ramp('#443c6c', '#7a70a4', '#b0a8cc'), .9 - (c.Y - wy - wh - 6) / 9); c.put(shift(sl, 0, 6) & ~sl, '#0e0820')
    # curtain on the left
    cu = c.m(P((100, 26, 1), (138, 26, 1), (134, 90), (126, 150), (130, 236, 1), (94, 236, 1), (98, 130))); c.shade(cu, ramp('#3c0e2a', '#641c3c', '#902c4c', '#bc4c5c'), .5 + .35 * np.sin(c.X * .7 + c.Y * .01), .3); c.put(edge(cu), '#200818')
    c.put(c.rect(84, 22, 290, 4), '#6a6094'); c.put(c.rect(84, 22, 290, 1), '#b0a8cc')
    # string lights
    for i, x in enumerate(range(150, 640, 18)):
        y = 14 + 7 * math.sin((x - 150) / 34.); 
        q = c.rect(x, int(y) + 2, 3, 3); col = ('#ffd070', '#ff7ca0', '#7ce8f0')[i % 3]; c.put(q, col); glow(c, q, col, 4, .5)
    c.put(np.abs(c.Y - (16 + 7 * np.sin((c.X - 150) / 34.))) < .6, '#0c0618', c.rect(140, 0, 500, 40))
    # radiator / cabinet under window with plant lamp
    cb = c.rect(150, 200, 190, 62); c.shade(cb, WOOD, .52 - (c.X - 150) / 700, .2); c.put(edge(cb), WOOD[0]); c.put(c.rect(146, 196, 198, 5), WOOD[4]); c.put(c.rect(146, 196, 198, 1), '#e0a070')
    for x in (152, 215, 278): q = c.rect(x, 206, 60, 52); c.put(edge(q), WOOD[1]); c.put(c.rect(x + 26, 212, 8, 2), '#e8a830')
    # records on the cabinet and a player
    for i in range(12): c.put(c.rect(292 + i * 3, 176, 3, 20), ('#c8405c', '#3c8c94', '#e8b050', '#6c4ca0', '#d8d0e4')[i % 5]); c.put(c.rect(292 + i * 3, 176, 1, 20), '#1c1030')
    pl = c.rect(244, 186, 42, 10); c.shade(pl, WOOD, .7); c.put(edge(pl), WOOD[0]); c.put(c.m(ell(260, 185, 14, 3)), '#120a1c'); c.put(c.m(ell(260, 185, 4, 1.2)), '#ff4f6c'); c.put(c.ln((280, 180), (270, 185), w=1.4), '#d8d0e4')
    # desk with terminal on the left
    dk = c.rect(0, 208, 96, 7); c.shade(dk, WOOD, .74); c.put(edge(dk), WOOD[0]); c.put(c.rect(6, 215, 5, 60), WOOD[2]); c.put(c.rect(84, 215, 5, 60), WOOD[2])
    mo = c.rect(14, 152, 58, 46); c.shade(mo, ramp('#1c1834', '#343058', '#5a5684', '#8a88b0'), .75 - (c.X - 14) / 110, .2); c.put(edge(mo), '#0c0a1c'); sc = c.rect(19, 157, 48, 34); grad(c, ['#0c3038', '#0c4c50', '#0c3038'], 157, 191, sc)
    for i, wd in enumerate((30, 38, 22, 34, 12)): c.put(c.rect(22, 161 + i * 5, wd, 2), '#5cf0c0')
    glow(c, sc, '#2cc0a8', 12, .5); c.put(c.rect(36, 198, 14, 10), '#343058'); kb = c.rect(12, 203, 50, 5); c.put(kb, '#5a5684'); c.put(c.rect(14, 204, 46, 1), '#b0aed0'); mg = c.rect(76, 196, 9, 12); c.put(mg, '#ff7c5c'); c.put(c.rect(85, 199, 3, 6), '#ff7c5c'); c.put(c.rect(76, 196, 9, 1), '#3c1810')
    # posters
    for x, y, a, b, t in ((22, 62, '#2c1c5c', '#ff4f9a', 'ЮНО'), (62, 74, '#5c1c2c', '#ffc04c', 'РЕЙС')):
        q = c.rect(x, y, 34, 48); grad(c, [a, mix(a, b, .5), b], y, y + 48, q); c.put(edge(q), '#d8c8e8'); text(c, x + 6, y + 36, t, '#ffffff'); c.put(c.m(ell(x + 17, y + 20, 9, 9)) & q, mix(b, '#ffffff', .5)); c.put(c.m(ell(x + 21, y + 18, 9, 9)) & q, mix(a, b, .5))
    # bed
    BD = ramp('#141c3c', '#20305c', '#305084', '#4c78ac', '#7cacd0')
    hb = c.rect(596, 160, 44, 120); c.shade(hb, WOOD, .5); c.put(edge(hb), WOOD[0])
    bed = c.m(P((418, 246, 1), (640, 232, 1), (640, 318, 1), (424, 318, 1))); c.shade(bed, BD, .5 + .35 * c.vol(bed, 10), .3); c.put(edge(bed), BD[0])
    bl = c.m(P((412, 246), (440, 232), (500, 225), (548, 226), (568, 238), (566, 280), (556, 306), (500, 317, 1), (416, 318, 1), (408, 282)))
    BLR = ramp('#2c0e34', '#4c1c4c', '#782c60', '#a84470', '#d87088', '#f0a0a4')
    c.shade(bl, BLR, .52 + .42 * c.vol(bl, 11) - (c.Y - 270) / 420, .3); c.put(edge(bl), '#1c0824')
    for i in range(6):  # quilt stitching follows the folds
        x0 = 428 + i * 24
        c.put(c.ln((x0, 234 - i * 1.4), (x0 - 7, 262), (x0 - 2, 290), (x0 - 10, 317), w=1), BLR[1], bl); c.put(shift(c.ln((x0, 234 - i * 1.4), (x0 - 7, 262), (x0 - 2, 290), (x0 - 10, 317), w=1), 1, 0), BLR[4], shrink(bl))
    for y0 in (252, 274, 296): c.put(c.ln((410, y0 + 4), (460, y0 - 3), (520, y0 + 2), (566, y0 - 4), w=1), BLR[1], shrink(bl))
    folds(c, bl, [[(546, 230), (534, 252), (548, 276)], [(420, 250), (432, 268), (422, 292)], [(556, 250), (548, 272), (556, 296)]], BLR[0], BLR[4], 1.8)
    # sheet turned over the edge
    tu = c.m(P((534, 227), (556, 226), (572, 238), (568, 262), (556, 254), (548, 238))); c.shade(tu, ramp('#7a6a9c', '#b0a4cc', '#e0d8ec', '#ffffff'), .6 + .5 * c.vol(tu, 4), .2); c.put(edge(tu), '#2a2048')
    pi = c.m(P((566, 226), (590, 210), (630, 214), (636, 238), (606, 246), (574, 242))); c.shade(pi, ramp('#7a6a9c', '#b0a4cc', '#e0d8ec', '#ffffff'), .6 + .6 * c.vol(pi, 6), .2); c.put(edge(pi), '#2a2048')
    lg = c.rect(414, 316, 226, 8); c.shade(lg, WOOD, .5); c.put(c.rect(418, 324, 7, 16), WOOD[2])
    # shelf over the bed with books and a bottle
    sf = c.rect(430, 128, 150, 5); c.shade(sf, WOOD, .8); c.put(shift(sf, 0, 4) & ~sf, '#0e0820')
    x = 436; rs = np.random.RandomState(4)
    while x < 520:
        bw = rs.randint(4, 8); hh = rs.randint(18, 27); col = ('#a83c50', '#3c7c8c', '#e0a850', '#6c50a0', '#4c8c60', '#d8d0e4', '#d86c48')[rs.randint(7)]; c.put(c.rect(x, 128 - hh, bw, hh), col); c.put(c.rect(x, 128 - hh, 1, hh), mix(col, '#ffffff', .4)); c.put(c.rect(x + bw - 1, 128 - hh, 1, hh), mix(col, '#140a24', .6)); c.put(c.rect(x + 1, 128 - hh + 4, bw - 2, 1), '#f8e8c0'); x += bw
    b = ING['bourbon'](); c.paste(b, 530, 89); b = ING['campari'](); c.paste(b, 552, 89)
    # framed sea, a waistcoat on a hook
    q = c.rect(384, 58, 64, 44); grad(c, ['#2c1c5c', '#a03c78', '#ff9c60', '#ffd890'], 58, 84, q); sea = c.rect(384, 82, 64, 20); grad(c, ['#c86470', '#3c3478', '#1c1c4c'], 82, 102, sea); c.put(c.m(ell(418, 80, 7, 7)) & c.rect(384, 58, 64, 24), '#fff0b8')
    for i in range(5): c.put(c.rect(412 + (i % 2) * 2 - i, 84 + i * 3, 12 + i * 2 - (i % 2) * 5, 1), '#ffd890')
    c.put(c.m(L((394, 80), (406, 80), (404, 84), (396, 84))), '#1c1038'); c.put(c.rect(399, 72, 1, 8), '#1c1038'); fr_ = grow(q, 3) & ~q; c.shade(fr_, WOOD, .8); c.put(edge(grow(q, 3)), WOOD[0])
    # bedside lamp
    q = c.m(P((602, 150, 1), (620, 150, 1), (628, 172, 1), (594, 172, 1))); grad(c, ['#ffe8b0', '#ffc070'], 150, 172, q); c.put(edge(q), '#a86c3c'); glow(c, q, '#ff9c50', 26, .62); glow(c, q, '#ffc070', 8, .4); c.put(c.rect(609, 172, 4, 14), WOOD[1])
    # rug, slippers, laundry
    rg = c.m(ell(286, 312, 130, 24)); c.shade(rg, ramp('#1c1038', '#34205c', '#543484'), .5 + .3 * np.sin(np.hypot((c.X - 286) / 5.4, c.Y - 312) * 1.2), .3, fl); c.put(edge(rg) & fl, '#120a24')
    # moon light through window on the floor
    for x in (150, 262): q = c.m(L((x, 270), (x + 86, 270), (x + 120, 340), (x + 10, 340))); c.add(q & fl, '#6c4cb8', np.floor(np.clip(.34 - (c.Y - 270) / 300, 0, 1) * 8 + c.B + .5) / 8 * .8)
    c.blend(c.rect(0, 0, w, h), '#0a0518', np.clip((np.hypot((c.X - 330) / 1.6, c.Y - 180) - 130) / 230, 0, .5), 8)
    c.a[:] = True; c.a[hole] = False
    return c


def roof(w=640, h=360):
    """Rooftop at night: skyline, parapet, water tank, wires."""
    c = Cv(w, h); gy = 268
    c.paste(city(w, gy + 6, 12, tower=(300, 74, 1)), 0, 0)
    B1 = ramp('#0e0a20', '#1a1230', '#281c42', '#382a56', '#4c3c6c', '#7a6498')
    # moon behind thin cloud
    m = c.m(ell(118, 52, 19, 19)); c.shade(m, ramp('#c88ab0', '#f0c0c8', '#ffe8d8', '#fffaf0'), .7 + .3 * c.vol(m, 9)); glow(c, m, '#ff9cc0', 16, .5)
    for x, y, r in ((111, 46, 3), (124, 58, 4), (120, 44, 1.6)): c.put(c.m(ell(x, y, r, r)), '#f0c8c4')
    # floor with puddles
    f = c.rect(0, gy, w, h - gy); c.shade(f, B1, .46 - (c.Y - gy) / 260 + (fbm(5, w, h, 26, 3) - .5) * .3, .5)
    for y in (286, 312, 344): c.put(c.rect(0, y, w, 1), B1[0])
    for x in range(-60, w, 92): c.put(c.seg((x, gy), (320 + (x - 320) * 1.5, h)), B1[0])
    pd = fbm(17, w, h, 54, 3) > .585; pd &= c.rect(0, gy + 10, w, h); src = np.clip(gy - 6 - ((c.Y - gy) * 1.7).astype(int), 0, gy - 1).astype(int)
    c.rgb[pd] = (c.rgb[src, np.floor(c.X).astype(int)] * .62 + np.array(rgb('#2a1840')) * .3).astype(np.uint8)[pd]; c.put(edge(pd), '#5a4480')
    # parapet
    p = c.rect(0, gy - 34, w, 36); brick(c, p, ramp('#160a1c', '#2a1228', '#3e1c34', '#542a42', '#6e3c50'), 8, 15, 7)
    c.put(c.rect(0, gy - 40, w, 7), B1[4]); c.put(c.rect(0, gy - 40, w, 1), '#b090c8'); c.put(c.rect(0, gy - 33, w, 2), B1[0]); c.put(c.rect(0, gy + 1, w, 1), B1[0])
    c.add(p, '#ff4f9a', np.floor(np.clip(.34 - np.abs(c.X - 470) / 420, 0, .34) * 9 + c.B * .8) / 9)
    # water tank
    for x in (38, 62, 96, 120): c.put(c.rect(x, 186, 4, gy - 186), '#1a1030'); c.put(c.rect(x, 186, 1, gy - 186), '#5a4270')
    c.put(c.ln((40, 246), (120, 196), w=1.6), '#1a1030'); c.put(c.ln((40, 196), (120, 246), w=1.6), '#1a1030')
    t = c.rect(28, 118, 104, 70); v = (c.X - 80) / 52; c.shade(t, ramp('#1a0c20', '#341a30', '#54283c', '#784048', '#a4605c'), .60 - .45 * np.abs(v + .35) + .1 * (np.floor(c.X) % 9 == 0), .3); c.put(t & (np.floor(c.X) % 9 == 0), '#1a0c20')
    for y in (128, 152, 176): c.put(c.rect(28, y, 104, 2), '#8c6c84'); c.put(c.rect(28, y + 2, 104, 1), '#1a0c20')
    r = c.m(L((22, 119), (80, 90), (138, 119))); c.shade(r, B1, .6 - .4 * (c.X - 22) / 116, .3); c.put(edge(r), B1[0]); c.put(edge(t), '#12081a')
    # stair head with a lit door
    s_ = c.rect(520, 150, 120, gy - 150); c.shade(s_, B1, .5 - (c.X - 520) / 400, .3); c.put(c.rect(512, 144, 128, 7), B1[4]); c.put(c.rect(512, 144, 128, 1), B1[5]); c.put(edge(s_), B1[0])
    d = c.rect(552, 178, 46, gy - 178); grad(c, ['#ffe0a0', '#ffac60', '#c8584c'], 178, gy, d); c.put(edge(grow(d, 2)), B1[0]); c.put(c.rect(552, 178, 20, gy - 178), '#3a2438'); c.put(c.rect(566, 220, 3, 6), '#f0c050')
    lm = c.rect(570, 164, 10, 5); c.put(lm, '#ffe8b0'); glow(c, lm, '#ffb060', 12, .8)
    c.add(c.m(L((552, gy), (598, gy), (660, h), (470, h))), '#ff9a50', np.floor(np.clip(.42 - (c.Y - gy) / 180, 0, .42) * 8 + c.B * .8) / 8)
    # aerials, wires, bulbs
    for x, y in ((210, 150), (438, 128)):
        c.put(c.rect(x, y, 2, gy - 34 - y), '#0e0820')
        for i, l in enumerate((22, 16, 11)): c.put(c.rect(x - l // 2 + 1, y + 6 + i * 9, l, 1), '#0e0820')
        c.put(c.rect(x, y - 2, 2, 2), '#ff4a5c')
    W = [(132, 122), (240, 176), (380, 170), (514, 148)]; ln = c.ln(*W, w=1); c.put(ln, '#0a0616')
    for i in range(1, 15):
        x = 132 + i * 25.4; ys = np.where(ln[:, int(x)])[0]
        if len(ys):
            q = c.m(ell(x, ys[0] + 5, 2.4, 3)); col = ('#ffd070', '#ff8a9c', '#7ce8f0')[i % 3]; c.put(q, mix(col, '#ffffff', .35)); glow(c, q, col, 6, .7)
    # crate and flower pot
    q = c.rect(166, 240, 48, 32); c.shade(q, WOOD, .55 - (c.X - 166) / 160, .2); c.put(edge(q), WOOD[0]); c.put(c.rect(166, 250, 48, 1), WOOD[0]); c.put(c.rect(166, 261, 48, 1), WOOD[0])
    return c


def port(w=640, h=360):
    """The docks: rusty «Цитрус-4», cranes, black water."""
    c = Cv(w, h); gy = 214
    grad(c, ['#0a0a24', '#141a44', '#2c3468', '#644a86', '#c06888', '#ffa080'], -10, gy + 8)
    rs = np.random.RandomState(4)
    for _ in range(90): x, y = rs.randint(0, w), rs.randint(0, 110); c.put(c.rect(x, y, 1, 1), ('#6a78b8', '#a8b8f0', '#e8ecff')[rs.randint(3)])
    cl = fbm(31, w, h, 80, 4); c.blend(c.Y < gy, '#7c4c88', np.clip((cl - .5) * 2.2, 0, .45) * np.clip(c.Y / gy, .1, 1), 6)
    far = ramp('#1a1440', '#2a2258', '#3c3070', '#584488')
    x = 0
    while x < w:
        bw = rs.randint(14, 34); bh = rs.randint(12, 44); q = c.rect(x, gy - bh, bw, bh); c.shade(q, far, .3 + (c.Y - gy + bh) / 110, .5)
        for wy in range(gy - bh + 4, gy - 2, 5):
            for wx in range(x + 2, x + bw - 2, 4):
                if rs.rand() < .22: c.put(c.rect(wx, wy, 1, 1), ('#ffd890', '#7ce4f0', '#ff9ca8')[rs.randint(3)])
        x += bw
    # cranes
    def crane(x, y, s, col, lit):
        for a, b in (((x, gy), (x + 10 * s, y)), ((x + 34 * s, gy), (x + 22 * s, y)), ((x + 4 * s, gy - 40 * s), (x + 30 * s, gy - 40 * s)), ((x + 2 * s, gy - 10), (x + 26 * s, gy - 40 * s))): c.put(c.ln(a, b, w=3 * s), col)
        c.put(c.ln((x - 78 * s, y - 20 * s), (x + 60 * s, y + 4 * s), w=4 * s), col); c.put(c.ln((x + 16 * s, y - 40 * s), (x + 16 * s, y), w=3 * s), col); c.put(c.ln((x - 70 * s, y - 19 * s), (x + 16 * s, y - 40 * s), (x + 58 * s, y + 3 * s), w=1), col)
        c.put(c.rect(x + 8 * s, y - 2, 18 * s, 14 * s), col); c.put(c.rect(x + 10 * s, y + 2, 7 * s, 6 * s), lit); c.put(c.ln((x - 60 * s, y - 16 * s), (x - 60 * s, y + 30 * s), w=1), col); q = c.rect(x + 15 * s, y - 43 * s, 3, 3); c.put(q, '#ff4a5c'); glow(c, q, '#ff4a5c', 5, .6)
    crane(470, 86, 1.0, '#1c1438', '#ffd890'); crane(588, 112, .8, '#261c4a', '#7ce4f0'); crane(96, 104, .8, '#221a44', '#ffb868')
    # water
    wt = c.rect(0, gy, w, h - gy); src = np.clip(gy - 1 - ((c.Y - gy) * 1.3).astype(int), 0, gy - 1).astype(int); n = noise2(6, w, h, 11); dx = ((n - .5) * 18 * (.3 + (c.Y - gy) / 90)).astype(int); xs = np.clip(np.floor(c.X).astype(int) + dx, 0, w - 1)
    # ship first, then its mirror
    H = P((176, 168, 1), (188, 170), (470, 170), (498, 152, 1), (482, 222, 1), (196, 222, 1)); hl = c.m(H)
    c.shade(hl, ramp('#1a0a18', '#38141c', '#642424', '#94402c', '#c86c44', '#f0a878'), .66 - (c.Y - 160) / 110 + (fbm(9, w, h, 20, 4) - .5) * .7, .3); c.put(hl & (c.Y > 208), '#2a0e1c'); c.put(hl & (np.floor(c.Y) == 180), '#d8a07c'); c.put(edge(hl), '#12060e')
    for x in range(214, 470, 32): c.put(c.rect(x, 171, 1, 50), '#4a1c20')
    text(c, 226, 184, 'ЦИТРУС-4', '#fff0d8', 'press-start-2p', 16)
    su = c.rect(206, 128, 74, 43); c.shade(su, ramp('#3a3050', '#6c5c80', '#a898b0', '#dccfd8'), .66 - (c.X - 206) / 180, .3); c.put(edge(su), '#1a1028'); c.put(c.rect(200, 122, 86, 7), '#8c7c98'); c.put(c.rect(200, 122, 86, 1), '#dccfd8')
    for x in range(212, 272, 12): c.put(c.rect(x, 136, 8, 7), '#1a1c3c'); c.put(c.rect(x, 136, 8, 1), '#7ce4f0')
    q = c.rect(224, 136, 8, 7); c.put(q, '#ffd890'); glow(c, q, '#ffb060', 7, .6)
    fn = c.m(L((230, 122), (234, 88), (258, 88), (262, 122))); c.shade(fn, ramp('#3c1c14', '#8c5418', '#d89c28', '#f8d44c'), .7 - (c.X - 230) / 50, .3); c.put(fn & (c.Y > 98) & (c.Y < 106), '#1c5c3c'); c.put(edge(fn), '#1a0c14')
    for x in (318, 372, 426): b = c.rect(x, 158, 42, 13); c.shade(b, ramp('#2c2040', '#4c3c60', '#74648c'), .6); c.put(edge(b), '#160c22')
    c.put(c.ln((350, 158, 1), (350, 104, 1), (420, 150, 1), w=2), '#1c1028'); c.put(c.ln((486, 154), (486, 128), w=1.6), '#1c1028'); lamp = c.rect(484, 124, 5, 5); c.put(lamp, '#ffe8b0'); glow(c, lamp, '#ffb060', 10, .8)
    ref = c.rgb[src, xs].astype(float); k = np.clip(.62 - (c.Y - gy) / 230 + (fbm(8, w, h, 30, 3) - .5) * .8, .12, .74); k = np.floor(k * 9 + c.B * .8 + .5) / 9
    o = np.array(rgb('#0c1030'), float) * (1 - k[..., None]) + ref * k[..., None]; wt &= ~hl; c.rgb[wt] = o.clip(0, 255).astype(np.uint8)[wt]; c.a[:] = True
    for _ in range(80): x, y = rs.randint(0, w), rs.randint(gy + 6, 300); c.put(c.rect(x, y, rs.randint(5, 22), 1) & wt, ('#e08c94', '#7c88c8', '#ffc0a0')[rs.randint(3)])
    # workshop sill with tools
    s_ = c.rect(0, 296, w, 64); c.shade(s_, ramp('#0e0a18', '#1e1828', '#34283c', '#4c3c54', '#7c6480'), .5 - (c.Y - 296) / 130 + (fbm(3, w, h, 18, 3) - .5) * .3, .4); c.put(c.rect(0, 296, w, 2), '#a88ca8'); c.put(c.rect(0, 298, w, 2), '#120c1c')
    for x in range(0, w, 46): c.put(c.rect(x, 300, 1, 60), '#120c1c')
    for x in (0, 628): q = c.rect(x, 0, 12, 298); c.shade(q, ramp('#0e0a18', '#241c30', '#443650', '#6c5878'), .6 - .4 * (c.X - x) / 12); c.put(edge(q), '#0e0a18')
    q = c.rect(0, 0, w, 9); c.put(q, '#241c30'); c.put(c.rect(0, 8, w, 1), '#0e0a18')
    ME = ramp('#2c2c44', '#5c6484', '#98a4c0', '#dce4f0')
    a = c.ln((52, 290), (96, 286), w=5); a |= c.m(ell(100, 285, 6, 5)); a &= ~c.m(ell(104, 284, 2.6, 2.4)); c.shade(a, ME, .8 - (c.Y - 280) / 16); c.put(edge(a), '#141020')
    g = c.m(ell(560, 284, 13, 12)); 
    for i in range(8): t = i * np.pi / 4; g |= c.m(ell(560 + 13 * np.cos(t), 284 + 12 * np.sin(t), 3.2, 3.2))
    g &= ~c.m(ell(560, 284, 5, 4.6)); g &= c.Y < 296; c.shade(g, ramp('#3c2410', '#7c5420', '#c89038', '#f8dc80'), .75 - (c.Y - 272) / 34); c.put(edge(g), '#1c100c')
    return c


def lemon_tree(stage):
    """0..5: sprout, leaves, taller, flowers, green fruit, ripe lemon."""
    c = Cv(70, 110)
    LF = ramp('#0c2c28', '#14483a', '#1f7048', '#3ca058', '#84d070', '#d0f8a0')
    top = (78, 66, 48, 36, 32, 30)[stage]
    rs = np.random.RandomState(7)
    c.put(c.ln((35, 92), (34, 80), (36, (92 + top) / 2), (35, top + 8), w=2 + stage * .3), '#5c3828'); c.put(c.ln((34, 92), (33, 80), (35, (92 + top) / 2), w=1), '#a07050')
    br = [(35, top + 6)]
    if stage >= 2:
        for sx, y in ((-1, top + 24), (1, top + 18), (-1, top + 12), (1, top + 32)):
            e = (35 + sx * (9 + stage * 1.6), y - 9); c.put(c.ln((35, y), e, w=1.3), '#5c3828'); br.append(e)
    leaves = []
    for b in br:
        for _ in range((4, 6, 10, 13, 15, 16)[stage]):
            a = rs.uniform(-3.9, .8) if stage < 2 else rs.uniform(-4.4, 1.3); l = rs.uniform(7, 12 + stage); leaves.append((b, a, l))
    for (x, y), a, l in leaves:
        ex, ey = x + math.cos(a) * l, y + math.sin(a) * l * .8
        p, _, _ = ribbon([(x, y), ((x + ex) / 2, (y + ey) / 2 - 1), (ex, ey)], [.5, 3.0, 2.4, .3]); m = c.m(p); c.shade(m, LF, .50 + .35 * c.vol(m, 2.4) - (ey - top) / 160, .1); c.put(edge(m), LF[0]); c.put(c.ln((x, y), (ex, ey), w=.7), LF[4], shrink(m))
    if stage == 3:
        for b in br[1:]: 
            for d in range(0, 360, 72): c.put(c.m(ell(b[0] + 2.4 * math.cos(d), b[1] + 2.4 * math.sin(d), 1.6, 1.6)), '#fff4fa')
            c.put(c.rect(b[0] - 1, b[1] - 1, 2, 2), '#ffc84c')
    if stage >= 4:
        for b in (br[1], br[2], br[4]) if stage == 5 else (br[1], br[2]):
            m = c.m(P((b[0], b[1] + 1), (b[0] + 4.6, b[1] + 6), (b[0] + 1, b[1] + 13), (b[0] - 1, b[1] + 13), (b[0] - 4.6, b[1] + 6))); R_ = ramp('#8c5c10', '#dca820', '#ffdc4c', '#fff6b0') if stage == 5 else ramp('#1c4c24', '#3c8c34', '#74c450', '#c0f090'); c.shade(m, R_, .6 + .6 * c.vol(m, 2.6)); c.put(edge(m), '#4c3010' if stage == 5 else '#10301c')
    # pot
    p_ = c.m(P((22, 90, 1), (48, 90, 1), (45, 107, 1), (25, 107, 1))); c.shade(p_, ramp('#3c1420', '#7c3424', '#b85c34', '#e08c4c'), .62 - .4 * np.clip((c.X - 32) / 14, 0, 1), .2); c.put(edge(p_), '#240c14'); r = c.rect(20, 87, 30, 5); c.shade(r, ramp('#7c3424', '#c86c3c', '#f0a468'), .8 - (c.X - 20) / 40); c.put(edge(r), '#240c14')
    return c


if __name__ == '__main__':
    S = '/tmp/claude-0/s/540983009601/scratchpad/'
    what = sys.argv[1]
    if what == 'bar':
        c, o = bar_room(); ct = city(300, 130, 3, near=True); b = Cv(SW, SH_); b.paste(ct, 0, 34); b.paste(c)
        from chars import CAST
        if len(sys.argv) > 2: b.paste(CAST[sys.argv[2]](sys.argv[3]), 82, 12)
        b.paste(counter(), 0, 206); show(b.img(), 4, S + 'scene.png')
    elif what == 'back': show(backbar().img(), 3, S + 'scene.png')
    elif what == 'logo': a, b = logo(); o = Image.new('RGBA', (252, 190), (20, 10, 34, 255)); o.alpha_composite(a, (0, 0)); o.alpha_composite(b, (0, 96)); show(o, 4, S + 'scene.png')
    elif what == 'street': show(street().img(), 3, S + 'scene.png')
    elif what == 'flat':
        c = flat(); ct = city(230, 150, 40, tower=(60, 50, 1)); b = Cv(640, 360); b.paste(ct, 120, 36); b.paste(c); b.paste(lemon_tree(5), 168, 90); show(b.img(), 3, S + 'scene.png')
    elif what == 'tree':
        o = Image.new('RGBA', (420, 110)); [o.paste(lemon_tree(i).img(), (i * 70, 0)) for i in range(6)]; show(o, 4, S + 'scene.png')
