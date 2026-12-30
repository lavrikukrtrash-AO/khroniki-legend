"""Bottles, juices, mixers, glassware, garnishes, tools and UI icons."""
import sys
from kit import *

BW, BH = 26, 40
INK = '#150c22'

GL = dict(  # glass tints
    clear=ramp('#1c2038', '#4a5a80', '#8498b8', '#b8cadc', '#e8f6fc'),
    green=ramp('#0a1c18', '#103828', '#1c5c38', '#3c8c50', '#98d48c'),
    dark=ramp('#140a14', '#2a1420', '#48202a', '#743838', '#c08468'),
    blue=ramp('#0a1434', '#16306c', '#2456a8', '#4c8cdc', '#b0e0ff'),
)


def liq(h):
    return ramp(mix(h, '#120820', .72), mix(h, '#1a0c2a', .42), mix(h, '#2a1030', .14), h, mix(h, '#ffffff', .38))


# half-width profiles (y from top 0..38)
SH = dict(
    std=[(1, 2.2), (9, 2.2), (12, 3), (15, 6.6), (18, 7.4), (36, 7.4), (38, 6.8)],
    tall=[(0, 2), (11, 2), (15, 3.4), (19, 6), (23, 6.4), (36, 6.4), (38, 5.8)],
    squ=[(4, 2.6), (10, 2.6), (11.6, 3), (13, 8), (14.5, 9), (36.5, 9), (38, 8.4)],
    flask=[(6, 2.4), (12, 2.4), (15, 5), (20, 9.4), (28, 10), (35, 8.4), (38, 7)],
    slim=[(0, 1.9), (9, 1.9), (13, 4.4), (15, 5.6), (37, 5.6), (38, 5.2)],
    bell=[(3, 2.4), (9, 2.4), (13, 4.4), (18, 6.4), (26, 8), (34, 9), (38, 8.6)],
    champ=[(0, 2.4), (10, 2.5), (16, 4.4), (21, 7.4), (25, 8), (36, 8), (38, 7.2)],
    soda=[(8, 2.6), (13, 2.7), (17, 4.6), (21, 6.4), (36, 6.4), (38, 5.8)],
    dash=[(14, 1.8), (19, 1.8), (22, 3.6), (24.5, 5.6), (36.5, 5.6), (38, 5.2)],
    caraf=[(10, 4.4), (12, 3.6), (17, 3.8), (22, 7), (28, 8.4), (36, 8), (38, 7)],
)


def body(prof, cx):
    r = [(cx + w, y) for y, w in prof]
    l = [(cx - w, y) for y, w in prof][::-1]
    pts = [(*r[0], 1)] + r[1:-1] + [(*r[-1], 1)] + [(*l[0], 1)] + l[1:-1] + [(*l[-1], 1)]
    return P(*pts)


def bottle(shape, glass, liquid=None, cap='#c8a040', label=None, ink='#30203c', emblem=None, fill=.86, foil=None, lab=None, band=None, wax=0):
    c = Cv(BW, BH)
    cx = 13
    prof = SH[shape]
    m = c.m(body(prof, cx))
    G = GL[glass]
    ys = [p[0] for p in prof]
    hw = np.interp(c.Y, ys, [p[1] for p in prof])
    v = (c.X - cx) / np.maximum(hw, 1)
    tone = .62 - .30 * np.abs(v + .15) ** 1.6 + .30 * (np.abs(v + .52) < .15) - .16 * (v > .55)
    c.shade(m, G, tone, .15)
    if liquid:
        top = ys[-1] - (ys[-1] - ys[0]) * fill
        l = shrink(m) & (c.Y > top)
        R = liq(liquid)
        c.shade(l, R, tone + .06, .15)
        c.put(l & ~shift(l, 0, 1), R[4])
    # label
    if label:
        y0, y1 = lab or (ys[-1] - 17, ys[-1] - 5)
        q = m & (c.Y > y0) & (c.Y < y1)
        q &= np.abs(v) < .96
        LR = ramp(mix(label, '#1a0c2a', .55), mix(label, '#2a1438', .28), label, mix(label, '#ffffff', .3))
        c.shade(q, LR, .74 - .42 * np.clip(v, 0, 1) ** 1.5 - .10 * (v < -.8), .1)
        c.put(q & (np.floor(c.Y) == int(y0)), mix(label, ink, .55)); c.put(q & (np.floor(c.Y) == int(y1) - 1), mix(label, ink, .55))
        if band: c.put(q & (np.abs(c.Y - (y0 + y1) / 2 - .2) < 1.6), band)
        my = int((y0 + y1) / 2)
        if emblem == 'star':
            for a in (((cx, my - 3), (cx, my + 2)), ((cx - 3, my - 1), (cx + 2, my - 1)), ((cx - 2, my + 2), (cx - 1, my + 1)), ((cx + 1, my + 2), (cx + 1, my + 1))): c.put(c.seg(*a), ink)
        elif emblem == 'dot': c.put(c.m(ell(cx, my, 2.6, 2.6)), ink)
        elif emblem == 'dia': c.put(c.m(L((cx, my - 3.6), (cx + 3, my), (cx, my + 3.6), (cx - 3, my))), ink)
        elif emblem == 'bar':
            for i in (-3, 0, 3): c.put(c.seg((cx - 4 + abs(i) // 2, my + i), (cx + 3 - abs(i) // 2, my + i)), ink)
        elif emblem == 'wave':
            for i in (-2, 2): c.put(c.ln((cx - 5, my + i), (cx - 2, my + i - 1.6), (cx + 1, my + i + 1), (cx + 5, my + i - 1), w=1), ink)
        elif emblem == 'cross': c.put(c.seg((cx, my - 3), (cx, my + 3)), ink); c.put(c.seg((cx - 3, my), (cx + 3, my)), ink)
        elif emblem == 'agave':
            for d in (-4, -2, 0, 2, 4): c.put(c.ln((cx, my + 3), (cx + d, my - 3 + abs(d) * .7), w=1), ink)
        elif emblem == 'ship': c.put(c.seg((cx - 4, my + 2), (cx + 3, my + 2)), ink); c.put(c.seg((cx, my - 3), (cx, my + 1)), ink); c.put(c.seg((cx + 1, my - 2), (cx + 3, my + 1)), ink)
    # cap / foil
    ct = ys[0]
    capm = c.rect(cx - 3, ct - 1, 6, 5) if shape != 'caraf' else np.zeros_like(m)
    if shape == 'champ': capm = c.rect(cx - 3, 0, 6, 8) | c.rect(cx - 4, 0, 8, 3)
    if wax: capm |= c.m(P((cx - 3, 2), (cx + 3, 2), (cx + 3, 9), (cx + 1.4, 12), (cx, 9), (cx - 2, 11), (cx - 3, 8)))
    CR = ramp(mix(cap, '#1a0c2a', .6), mix(cap, '#1a0c2a', .25), cap, mix(cap, '#ffffff', .5))
    if shape != 'caraf': c.shade(capm, CR, .66 - .4 * np.clip((c.X - cx) / 3, 0, 1) + .25 * (np.abs(c.X - cx + 1.5) < .6))
    al = c.a.copy()
    c.put(edge(al), INK)
    return c


def fruit(c, kind, x, y, r=5.6):
    m = c.m(ell(x, y, r, r))
    pal = dict(lime=('#2c6a28', '#5cae38', '#b8e86c', '#e8ffb8'), lemon=('#a87414', '#f0c828', '#fff08c', '#ffffe0'), orange=('#a84414', '#f48a24', '#ffc060', '#ffecc0'), grape=('#a83c34', '#f07858', '#ffac98', '#ffe4dc'))
    if kind in pal:
        a, b, d, e = pal[kind]
        c.put(m, b); c.put(shrink(m), e); q = c.m(ell(x, y, r - 1.7, r - 1.7)); c.put(q, d)
        for k in range(8):
            an = k * math.pi / 4 + .2; c.put(c.ln((x, y), (x + math.cos(an) * (r - 1.6), y + math.sin(an) * (r - 1.6)), w=.7, thr=.35), e, q)
        c.put(edge(m), a)
    elif kind == 'cran':
        for dx, dy in ((-3, 1), (3, 1.4), (0, -2.4)):
            q = c.m(ell(x + dx, y + dy, 3, 3)); c.put(q, '#c8203c'); c.put(edge(q), '#600c24'); c.put(c.rect(x + dx - 1, y + dy - 1, 1, 1), '#ff9ca0')
    elif kind == 'tom':
        c.shade(m, ramp('#6c1020', '#b02028', '#e44434', '#ff8a68'), .6 + .5 * c.vol(m, 3)); c.put(edge(m), '#500c1c')
        for d in (-3, 0, 3): c.put(c.ln((x, y - r + 1), (x + d, y - r + 3 - abs(d) * .4), w=1.1), '#3c8c40')
        c.put(c.rect(x - 3, y - 2, 2, 1), '#ffd8c8')
    elif kind == 'pine':
        q = c.m(ell(x, y + 1, 4.6, 5.6)); c.put(q, '#e8a428'); c.put(q & ((np.floor(c.X + c.Y) % 3 == 0) | (np.floor(c.X - c.Y) % 3 == 0)), '#a86018'); c.put(edge(q), '#6c3410')
        for d in (-3.4, -1.4, 1.4, 3.4): c.put(c.ln((x, y - 4), (x + d, y - 9 + abs(d) * .6), w=1.3), '#3c9048')
    elif kind == 'coco':
        c.put(m, '#6c4030'); q = c.m(ell(x, y, r - 1.4, r - 1.4)); c.put(q, '#fbf8f0'); q2 = c.m(ell(x + .6, y + .8, r - 2.8, r - 2.8)); c.put(q2, '#d8d0dc'); c.put(edge(m), '#301820')


def juice(col, fr, op=1):
    c = Cv(BW, BH)
    cx = 11
    m = c.m(body(SH['caraf'], cx))
    prof = SH['caraf']
    hw = np.interp(c.Y, [p[0] for p in prof], [p[1] for p in prof]); v = (c.X - cx) / np.maximum(hw, 1)
    tone = .66 - .30 * np.abs(v + .15) ** 1.6 + .26 * (np.abs(v + .5) < .16) - .14 * (v > .55)
    c.shade(m, GL['clear'], tone + .1, .12)
    l = shrink(m) & (c.Y > 17); c.shade(l, liq(col), tone + .06, .12); c.put(l & ~shift(l, 0, 1), liq(col)[4])
    c.put(c.rect(cx - 5, 9, 10, 2), GL['clear'][3])
    c.put(edge(c.a.copy()), INK)
    c2 = Cv(BW, BH); fruit(c2, fr, 19, 32); e = grow(c2.a) & ~c2.a; c.put(e, INK); c.paste(c2)
    return c


def can(col, col2, txt=None):
    c = Cv(BW, BH)
    m = c.m(P((7, 14, 1), (9, 11, 1), (17, 11, 1), (19, 14, 1), (19, 35, 1), (17, 38, 1), (9, 38, 1), (7, 35, 1)))
    v = (c.X - 13) / 6
    R = ramp(mix(col, '#120820', .6), mix(col, '#1a0c2a', .3), col, mix(col, '#ffffff', .4))
    t = .66 - .3 * np.abs(v + .1) ** 1.6 + .25 * (np.abs(v + .5) < .14)
    c.shade(m, R, t)
    c.shade(m & (c.Y < 14), GL['clear'], t + .1); c.shade(m & (c.Y > 36), GL['clear'], t)
    w = c.ln((7, 28), (11, 24), (15, 27), (19, 22), w=3) & m; c.put(w, col2)
    c.put(edge(m), INK)
    return c


def misc(kind):
    c = Cv(BW, BH)
    if kind == 'mint':
        for (a, b, k) in (((13, 38), (12, 26), 0), ((13, 30), (6, 24), 1), ((13, 30), (20, 23), 1), ((12, 26), (7, 16), 1), ((12, 26), (18, 14), 1), ((12, 26), (12, 10), 1)):
            if not k: c.put(c.ln(a, b, w=1.6), '#3c7a3c'); continue
            p, _, _ = ribbon([a, ((a[0] + b[0]) / 2 + (1 if b[0] > a[0] else -1), (a[1] + b[1]) / 2 - 1), b], [.6, 3.8, 3.2, .3]); m = c.m(p)
            c.shade(m, ramp('#103c2c', '#1c6a3c', '#34a04c', '#74d468', '#c0f498'), .55 + .6 * c.vol(m, 2.4)); c.put(edge(m), '#0c2c24'); c.put(c.ln(a, b, w=.8), '#1c6a3c', shrink(m))
    elif kind == 'esp':
        s = c.m(ell(13, 35, 10, 2.8)); c.put(s, '#d8d0e4'); c.put(edge(s), INK)
        m = c.m(P((5, 22, 1), (21, 22, 1), (19, 32), (16, 35, 1), (10, 35, 1), (7, 32))); c.shade(m, ramp('#6a5a88', '#a89cc0', '#dcd4ea', '#ffffff'), .7 - .4 * np.clip((c.X - 12) / 9, 0, 1)); h = c.ln((21, 25), (24.5, 27), (20, 31), w=1.6); c.put(h, '#c8bcdc'); c.put(edge(m), INK)
        q = c.m(ell(13, 22.4, 7.4, 2.2)); c.put(q, '#3c1810'); c.put(c.m(ell(12, 22.2, 4.6, 1.2)), '#a8683c'); c.put(edge(c.m(ell(13, 22, 8.4, 2.8))), INK)
        for x in (10, 14): c.put(c.ln((x, 18), (x + 2, 14), (x - 1, 10), (x + 1, 6), w=1), '#8a78a8')
    elif kind == 'egg':
        m = c.m(P((13, 12), (19, 22), (19, 31), (13, 36.5), (7, 31), (7, 22))); c.shade(m, ramp('#8a6070', '#c8a098', '#f0d4c0', '#fff4e8'), .62 + .7 * c.vol(m, 5)); c.put(edge(m), INK)
    elif kind == 'cream':
        m = c.m(P((8, 14, 1), (18, 14, 1), (18, 18), (20.5, 24), (20, 36, 1), (6, 36, 1), (5.5, 24), (8, 18))); c.shade(m, ramp('#7a6a9c', '#b8acd0', '#ece6f4', '#ffffff'), .74 - .4 * np.clip((c.X - 12) / 9, 0, 1)); c.put(c.rect(8, 15, 10, 1), '#b8acd0')
        q = c.m(P((6.4, 25, 1), (19.6, 25, 1), (19.6, 32, 1), (6.4, 32, 1))); c.put(q, '#4c8cdc'); c.put(c.rect(9, 27, 8, 1), '#ffffff'); c.put(c.rect(10, 29, 6, 1), '#b0e0ff'); c.put(edge(c.a.copy()), INK)
    elif kind == 'spice':
        for x, col, h, k in ((8.5, '#c8281c', 13, '#f0c828'), (17.5, '#3c1c18', 9, '#e8dcc0')):
            m = c.m(P((x - 1.6, h, 1), (x + 1.6, h, 1), (x + 1.8, h + 7), (x + 4, h + 11), (x + 4, 37, 1), (x - 4, 37, 1), (x - 4, h + 11), (x - 1.8, h + 7))); v = (c.X - x) / 4
            c.shade(m, liq(col), .66 - .3 * np.abs(v) ** 1.5 + .2 * (np.abs(v + .5) < .2)); c.put(m & (c.Y > 26) & (c.Y < 33) & (np.abs(v) < .95), k); c.put(c.rect(x - 2, 29, 4, 1), col); c.put(c.rect(x - 2, h - 3, 4, 4), '#2c7a40' if k == '#f0c828' else '#e8a830'); 
        c.put(edge(c.a.copy()), INK)
    return c


ING = dict(
    vodka=lambda: bottle('tall', 'clear', '#dcecf8', '#c8d4e8', '#e8f0fa', '#c8303c', 'cross', band=None),
    gin=lambda: bottle('squ', 'blue', '#9cd4f0', '#e0e8f4', '#f4f0e4', '#2456a8', 'dia', lab=(19, 33)),
    rumw=lambda: bottle('std', 'clear', '#f0ecd8', '#e8a830', '#fdf6e8', '#1c6c70', 'ship'),
    rumd=lambda: bottle('flask', 'dark', '#8c3c14', '#2c1810', '#e8b050', '#3c1010', 'ship', lab=(21, 32)),
    tequila=lambda: bottle('bell', 'clear', '#e8f0d0', '#a86c30', '#f0c850', '#2c6c40', 'agave', lab=(22, 34)),
    bourbon=lambda: bottle('squ', 'dark', '#c86420', '#c82c28', '#f4e8cc', '#48202a', 'bar', wax=1, lab=(18, 33)),
    rye=lambda: bottle('std', 'dark', '#b0501c', '#1c1420', '#2c5c48', '#f0d890', 'star', lab=(19, 33)),
    scotch=lambda: bottle('std', 'clear', '#d88c28', '#8c2030', '#241c30', '#f0c860', 'dot', lab=(20, 34)),
    islay=lambda: bottle('tall', 'green', '#b88830', '#141020', '#f0ece0', '#14342c', 'wave', lab=(21, 35)),
    cognac=lambda: bottle('flask', 'dark', '#b04818', '#e8b040', '#141028', '#f0c860', 'star', lab=(21, 32)),
    triple=lambda: bottle('squ', 'dark', '#d87c24', '#c84820', '#f4ead8', '#c84820', 'dot', lab=(20, 34), band=None),
    campari=lambda: bottle('tall', 'clear', '#e0142c', '#e8e4ec', '#f4f0f4', '#18306c', 'bar', lab=(22, 32)),
    aperol=lambda: bottle('std', 'clear', '#fc6418', '#e8e4ec', '#284890', '#ffd8a0', 'dot', lab=(20, 32)),
    vermr=lambda: bottle('tall', 'green', '#7c1c20', '#d8b048', '#c8283c', '#fff0d0', 'dot', lab=(21, 34)),
    vermd=lambda: bottle('tall', 'green', '#dce098', '#3c8c50', '#f0ecd8', '#1c5c38', 'wave', lab=(21, 34)),
    coffee=lambda: bottle('bell', 'dark', '#3c1810', '#e8c040', '#e8c040', '#7c1c20', 'bar', lab=(22, 34)),
    marasc=lambda: bottle('slim', 'clear', '#f8f0f4', '#b02838', '#f8dcc0', '#b02838', 'dot', lab=(17, 32), band=None),
    chart=lambda: bottle('slim', 'clear', '#8cd040', '#4c8c30', '#f0ecc8', '#2c5c28', 'cross', lab=(20, 31)),
    violet=lambda: bottle('slim', 'clear', '#8c4cd8', '#c8b0e8', '#f0e4fa', '#5c2c98', 'star', lab=(20, 31)),
    bitters=lambda: bottle('dash', 'dark', '#7c2c14', '#f0c828', '#fcf8ec', '#3c2c40', 'bar', lab=(21, 36)),
    lime=lambda: juice('#c4e070', 'lime'), lemon=lambda: juice('#f8e878', 'lemon'), orange=lambda: juice('#fca428', 'orange'),
    cran=lambda: juice('#d42440', 'cran'), pine=lambda: juice('#f8d44c', 'pine'), tomato=lambda: juice('#d43420', 'tom'),
    sugar=lambda: bottle('soda', 'clear', '#f8f4ec', '#d0d8e8', '#ffffff', '#6c80c4', 'dia', lab=(24, 34)),
    grena=lambda: bottle('slim', 'clear', '#d01838', '#e8e4ec', '#ffd8dc', '#a01028', 'dot', lab=(20, 32)),
    orgeat=lambda: bottle('slim', 'clear', '#f0dcb8', '#a87c50', '#fff8ec', '#a87c50', 'wave', lab=(20, 32)),
    honey=lambda: bottle('dash', 'clear', '#f0a020', '#a86c30', '#fff0c0', '#a05818', 'dia', lab=(26, 35)),
    coco=lambda: juice('#fbf6ec', 'coco'), cream=lambda: misc('cream'),
    soda=lambda: bottle('soda', 'clear', '#c8ecf8', '#3c70c0', '#d8f0fc', '#3c70c0', 'wave', lab=(24, 34)),
    tonic=lambda: bottle('soda', 'clear', '#e0f4f0', '#e8b040', '#f0e050', '#2c5c70', 'bar', lab=(24, 34)),
    ginger=lambda: bottle('soda', 'dark', '#c88c3c', '#e8c040', '#f0d8a0', '#8c3c1c', 'agave', lab=(24, 34)),
    cola=lambda: can('#c8202c', '#ffffff'), grape=lambda: can('#f49478', '#ffe4a0'),
    prosec=lambda: bottle('champ', 'green', '#e8d880', '#e8b840', '#f8f0dc', '#a87c2c', 'star', lab=(24, 35)),
    espresso=lambda: misc('esp'), mint=lambda: misc('mint'), spice=lambda: misc('spice'), egg=lambda: misc('egg'),
)

# ---------------------------------------------------------------- glassware, big = 76x84
GW, GH = 76, 84


def glass(kind, k=1.0):
    """-> (back, front, liquid tone) images. k scales the drawing (1 big, .5 for the counter)."""
    W, H = int(GW * k), int(GH * k)
    s = lambda pts: P(*[(p[0] * k, p[1] * k, *p[2:]) for p in pts])
    c = Cv(W, H)
    cav = extra = None
    w_ = 1.3 if k > .7 else 1.6
    stem = lambda y, b=14: [s([(38 - w_, y, 1), (38 + w_, y, 1), (38 + w_, 77, 1), (38 - w_, 77, 1)]), s([(38 - b, 78.6), (38, 74.6), (38 + b, 78.6), (38 + b, 80.8, 1), (38 - b, 80.8, 1)])]
    if kind == 'rocks':
        out = s([(16, 36, 1), (60, 36, 1), (57, 78), (55, 80, 1), (21, 80, 1), (19, 78)]); cav = s([(18.6, 36, 1), (57.4, 36, 1), (55, 71), (52, 73, 1), (24, 73, 1), (21, 71)])
    elif kind == 'high':
        out = s([(24, 8, 1), (52, 8, 1), (50.5, 79), (49, 81, 1), (27, 81, 1), (25.5, 79)]); cav = s([(26, 8, 1), (50, 8, 1), (48.6, 72), (47, 74, 1), (29, 74, 1), (27.4, 72)])
    elif kind == 'coupe':
        out = s([(12, 26, 1), (64, 26, 1), (60, 39), (46, 47), (38, 48.5), (30, 47), (16, 39)]); cav = s([(14.4, 26, 1), (61.6, 26, 1), (57.6, 37.6), (45, 44.8), (38, 46), (31, 44.8), (18.4, 37.6)])
        extra = stem(48)
    elif kind == 'martini':
        out = s([(10, 20, 1), (66, 20, 1), (40, 49, 1), (36, 49, 1)]); cav = s([(14, 21.2, 1), (62, 21.2, 1), (39, 46.4, 1), (37, 46.4, 1)])
        extra = stem(48)
    elif kind == 'wine':
        out = s([(20, 10, 1), (56, 10, 1), (61, 26), (55, 43), (40, 51), (36, 51), (21, 43), (15, 26)]); cav = s([(22, 10, 1), (54, 10, 1), (58.6, 26), (53, 41), (40, 48.4), (36, 48.4), (23, 41), (17.4, 26)])
        extra = stem(50)
    elif kind == 'flute':
        out = s([(27, 6, 1), (49, 6, 1), (50, 28), (45, 48), (39.6, 54), (36.4, 54), (31, 48), (26, 28)]); cav = s([(29, 6, 1), (47, 6, 1), (47.8, 28), (43, 46), (38.8, 51), (37.2, 51), (33, 46), (28.2, 28)])
        extra = stem(53, 12)
    elif kind == 'mug':
        out = s([(17, 32, 1), (55, 32, 1), (57, 56), (53, 79, 1), (19, 79, 1), (15, 56)]); cav = None
    elif kind == 'hurr':
        out = s([(24, 6, 1), (52, 6, 1), (49, 22), (52, 40), (46, 58), (40, 62), (36, 62), (30, 58), (24, 40), (27, 22)]); cav = s([(26.4, 6, 1), (49.6, 6, 1), (46.6, 22), (49.6, 40), (44, 56), (39, 59.4), (37, 59.4), (32, 56), (26.4, 40), (29.4, 22)])
        extra = [s([(35, 61, 1), (41, 61, 1), (41, 72), (51, 77.6), (51, 80.6, 1), (25, 80.6, 1), (25, 77.6), (35, 72)])]
    m = c.m(out)
    front = Cv(W, H)
    if kind == 'mug':
        C = ramp('#3c1420', '#7c3424', '#b85c34', '#e08c4c', '#ffc88c', '#fff0d0')
        h = c.cover(s([(55, 40), (69, 42), (70, 58), (56, 66)]), 4.4 * k) >= .5; h &= ~c.m(s([(55, 32, 1), (57, 56), (54, 79, 1), (17, 79, 1), (17, 32, 1)]))
        h2 = c.cover(P(*[(x * k, y * k) for x, y in ((55, 41), (68, 42), (69, 57), (55, 65))], close=False), 4.6 * k) >= .5
        c.shade(h2, C, .5 + .4 * c.vol(h2, 2 * k + .5)); c.put(edge(h2), C[0])
        v = (c.X - 36 * k) / (20 * k); t = .56 - .34 * np.abs(v + .1) ** 1.6 + .34 * (np.abs(v + .5) < .12) + .12 * (np.abs(v - .45) < .06)
        c.shade(m, C, t, .2); c.put(m & (np.abs(c.Y - 38 * k) < max(.5, .8 * k)), C[1]); c.put(m & (np.abs(c.Y - 74 * k) < max(.5, .8 * k)), C[1])
        if k > .7:
            rs = np.random.RandomState(2)
            for _ in range(26):
                x, y = rs.randint(19, 53), rs.randint(41, 72); c.put(c.rect(x, y, 2, 1), C[2 + rs.randint(0, 2)], m); c.put(c.rect(x, y + 1, 2, 1), C[1], m)
        c.put(c.m(ell(36 * k, 32 * k, 19 * k, 2.6 * k)), C[1]); c.put(edge(m), C[0]); c.put(m & (np.floor(c.Y) == int(32 * k)), C[4])
        c.cavity = None
        return c, front, None
    al = np.zeros((H, W)); GLs = ('#dff4ff', '#8fb4d8', '#5a78a8')
    # back: faint body
    img = np.zeros((H, W, 4), np.uint8)

    def ins(mask, col, a):
        img[mask] = (*rgb(col), a)
    ex = np.zeros_like(m)
    for e in extra or []: ex |= c.m(e, .4)
    cv = c.m(cav)
    ins(m, '#a8c8e8', 34); ins(m & ~cv, '#b8d8f0', 96)
    ins(ex, '#a8c8e8', 110); ins(edge(ex), '#d8ecfa', 190)
    ins(ex & (c.X > 39 * k) & ~edge(ex), '#6c8cb8', 120)
    f = np.zeros((H, W, 4), np.uint8)
    ed = edge(m); f[ed] = (*rgb('#cfe6f6'), 215); f[ed & (c.X > W / 2)] = (*rgb('#8fb0d4'), 215)
    # reflections
    d = shrink(m, 2 if k > .7 else 1)
    v = (c.X - W / 2) / np.maximum((m.sum(1)[:, None] / 2), 1)
    hl = d & (np.abs(v + .66) < (.07 if k > .7 else .11)) & (c.Y > (np.argmax(m.any(1)) + 5 * k)); f[hl] = (255, 255, 255, 150)
    hl = d & (np.abs(v + .48) < .025) & (k > .7); f[hl] = (255, 255, 255, 90)
    hl = d & (np.abs(v - .74) < .05); f[hl] = (*rgb('#bfe2ff'), 80)
    top = np.argmax(m.any(1)); f[top][m[top]] = (240, 250, 255, 235)
    tone = np.zeros((H, W, 4), np.uint8)
    t = np.clip(.62 - .34 * np.abs(v + .1) ** 1.7 + .20 * (np.abs(v + .56) < .10) - .10 * (v > .6), 0, 1)
    tone[cv] = np.stack([(t * 255), t * 0, t * 0, t * 0 + 255], -1).astype(np.uint8)[cv]
    return Image.fromarray(img), Image.fromarray(f), Image.fromarray(tone)


def ice(k=1.0, seed=0):
    S = int(17 * k) + 1
    c = Cv(S, S); a = (seed * 23 + 8) * math.pi / 180; o = S / 2; r = 7.6 * k
    q = [(o + r * math.cos(a + i * math.pi / 2) * 1.05, o + r * math.sin(a + i * math.pi / 2)) for i in range(4)]
    m = c.m(L(*q)); img = np.zeros((S, S, 4), np.uint8)
    img[m] = (*rgb('#d4f0ff'), 92); v = (c.X - o) + (c.Y - o)
    img[m & (v < -2 * k)] = (*rgb('#f4fcff'), 150); img[m & (v > 5 * k)] = (*rgb('#7ca8d8'), 90)
    img[edge(m)] = (*rgb('#eefaff'), 190); img[edge(m) & (v > 2 * k)] = (*rgb('#a0c8e8'), 170)
    return Image.fromarray(img)


def garnish(kind, k=1.0):
    c = Cv(int(34 * k), int(34 * k)); K = lambda *p: [(x * k, y * k, *r) for x, y, *r in p]
    cx, cy = 17 * k, 17 * k
    if kind in ('orange', 'lime', 'lemon'):
        fruit(c, kind, cx, cy, (11 if kind == 'orange' else 8.6) * k)
    elif kind in ('twist', 'otwist'):
        a, b, d = ('#a87414', '#f4d030', '#fff8b0') if kind == 'twist' else ('#a84414', '#f89030', '#ffd8a0')
        p, _, _ = ribbon(K((6, 8), (16, 5), (22, 12), (14, 17), (12, 24), (22, 28)), [1.0 * k, 2.6 * k, 2.4 * k, 2.6 * k, 2.4 * k, .8 * k]); m = c.m(p); c.put(m, b); c.put(m & shift(~m, 1, 1), d); c.put(edge(m), a)
    elif kind == 'cherry':
        c.put(c.ln(*K((17, 16), (19, 8), (26, 3)), w=max(1, 1.3 * k)), '#6c3a20'); m = c.m(ell(17 * k, 21 * k, 6 * k, 5.8 * k)); c.shade(m, ramp('#3c0818', '#8c1028', '#d02438', '#ff6c68'), .55 + .6 * c.vol(m, 2.6 * k)); c.put(edge(m), '#300614'); c.put(c.rect(14 * k, 18 * k, 2, 1), '#ffd8d0')
    elif kind == 'olive':
        c.put(c.ln(*K((4, 28), (30, 5)), w=max(1, 1.4 * k)), '#c8a060')
        for t in (.34, .62): 
            x, y = (4 + 26 * t) * k, (28 - 23 * t) * k; m = c.m(ell(x, y, 4.6 * k, 4 * k)); c.shade(m, ramp('#2c3c14', '#5c7c24', '#98b840', '#d0e480'), .6 + .6 * c.vol(m, 2 * k + .4)); c.put(edge(m), '#1c280c'); c.put(c.rect(x + 1.5 * k, y - 1, max(1, 2 * k), max(1, 2 * k)), '#d83028')
    elif kind == 'mint':
        for a, b in (((17, 26), (8, 16)), ((17, 26), (26, 15)), ((17, 24), (16, 6)), ((17, 28), (9, 25)), ((17, 28), (25, 25))):
            a = (a[0] * k, a[1] * k); b = (b[0] * k, b[1] * k); p, _, _ = ribbon([a, ((a[0] + b[0]) / 2 - k, (a[1] + b[1]) / 2), b], [.6 * k, 4 * k, 3 * k, .3]); m = c.m(p); c.shade(m, ramp('#103c2c', '#1c6a3c', '#34a04c', '#74d468', '#c0f498'), .55 + .6 * c.vol(m, 2.4 * k + .3)); c.put(edge(m), '#0c2c24')
    elif kind == 'beans':
        for x, y in ((12, 17), (20, 15), (17, 20)):
            m = c.m(ell(x * k, y * k, 3.6 * k, 2.6 * k)); c.put(m, '#6c3820'); c.put(edge(m), '#241010'); c.put(c.ln(((x - 2) * k, y * k), ((x + 2) * k, y * k), w=.9), '#2c1410')
    elif kind == 'celery':
        p, _, _ = ribbon(K((14, 34), (16, 20), (18, 10)), [2.6 * k, 2.4 * k, 1.8 * k]); m = c.m(p); c.shade(m, ramp('#3c7a30', '#78b848', '#b8e078', '#e8ffb8'), .6 - .3 * (c.X > 17 * k)); c.put(edge(m), '#28542c')
        for x, y in ((12, 7), (18, 4), (24, 8), (21, 12)): m = c.m(ell(x * k, y * k, 4 * k, 3.4 * k)); c.put(m, '#58a844'); c.put(edge(m), '#28542c')
    elif kind == 'pineapple':
        m = c.m(P(*K((17, 6, 1), (30, 24, 1), (17, 29), (4, 24, 1)))); c.put(m, '#f8d44c'); c.put(m & (c.Y > 24 * k), '#c88c28'); c.put(m & ((np.floor(c.X) + np.floor(c.Y)) % 5 == 0) & (c.Y < 24 * k), '#e0a830'); c.put(edge(m), '#8c5418')
    elif kind == 'salt':
        rs = np.random.RandomState(1)
        for _ in range(22): c.put(c.rect(4 + rs.randint(0, 24), 10 + rs.randint(0, 12), 2, 2), ('#ffffff', '#d8e4f4')[rs.randint(2)])
    elif kind == 'none':
        c.put(c.ln(*K((9, 9), (25, 25)), w=2 * k), '#7a6a9c'); c.put(c.ln(*K((25, 9), (9, 25)), w=2 * k), '#7a6a9c')
    return c


MET = ramp('#1a1a34', '#3c4262', '#6c7892', '#a4b0c4', '#dce6f0', '#ffffff')


def tool(kind):
    c = Cv(52, 84)
    if kind == 'shaker':
        prof = [(4, 5), (9, 6), (12, 6.4), (14, 9), (22, 13.4), (26, 15), (27, 16), (29, 16), (30, 15.4), (74, 11.8), (79, 11)]
        m = c.m(body(prof, 26)); hw = np.interp(c.Y, [p[0] for p in prof], [p[1] for p in prof]); v = (c.X - 26) / hw
        t = .50 - .30 * np.abs(v) ** 2 + .44 * (np.abs(v + .45) < .13) + .16 * (np.abs(v - .30) < .07) - .2 * (np.abs(v - .02) < .12) - .16 * (v > .62)
        c.shade(m, MET, t, .25)
        for y in (13, 28): c.put(m & (np.abs(c.Y - y) < 1), MET[0]); c.put(m & (np.abs(c.Y - y - 1.5) < .5), MET[4])
        c.put(m & (np.abs(c.Y - 52) < 5.4) & (np.abs(v) < .55), MET[2]); c.put(edge(m), MET[0])
        for q in (((22, 49), (20, 52), (22, 55)), ((30, 49), (32, 52), (30, 55)), ((24, 55), (28, 49))): c.put(c.ln(*q, w=1), '#5ce8e0')
    elif kind == 'mixglass':
        m = c.m(P((10, 26, 1), (42, 26, 1), (40, 76), (38, 79, 1), (14, 79, 1), (12, 76))); c.shade(m, GL['clear'], .60 - .3 * np.abs((c.X - 26) / 16) ** 2 + .3 * (np.abs(c.X - 16) < 1.4), .2)
        for i in range(-60, 100, 8): c.put(c.ln((i, 34), (i + 42, 72), w=.8) & m & (c.Y > 36) & (c.Y < 70), GL['clear'][2]); c.put(c.ln((i + 42, 34), (i, 72), w=.8) & m & (c.Y > 36) & (c.Y < 70), GL['clear'][2])
        c.put(edge(m), GL['clear'][0]); c.put(m & (np.floor(c.Y) == 26), GL['clear'][4]); c.put(c.ln((31, 60), (36, 6), w=1.8), MET[4]); c.put(c.ln((32, 60), (37, 6), w=.9), MET[2]); c.put(c.m(ell(36.4, 5, 2.4, 2.4)), MET[4])
    elif kind == 'blender':
        m = c.m(P((12, 14, 1), (40, 14, 1), (36, 54, 1), (16, 54, 1))); c.shade(m, GL['clear'], .62 - .3 * np.abs((c.X - 26) / 14) ** 2 + .3 * (np.abs(c.X - 18) < 1.2), .2); c.put(edge(m), GL['clear'][0]); l = c.rect(11, 9, 30, 6); c.put(l, '#2e2444'); c.put(edge(l), INK); c.put(c.rect(22, 5, 8, 4), '#43365e')
        b = c.m(P((14, 54, 1), (38, 54, 1), (43, 80, 1), (9, 80, 1))); c.shade(b, ramp('#3c0a1c', '#741830', '#b02c44', '#e85c68', '#ffa8a0'), .62 - .34 * np.clip((c.X - 24) / 16, 0, 1) + .2 * (np.abs(c.X - 17) < 1), .15); c.put(edge(b), INK); q = c.m(ell(26, 68, 5, 5)); c.put(q, MET[3]); c.put(edge(q), MET[0]); c.put(c.seg((26, 68), (28, 65)), '#ff4f86'); c.put(c.ln((40, 20), (46, 22), (45, 42), (37, 46), w=2.4), GL['clear'][2])
    elif kind == 'muddler':
        m = c.m(P((22, 4), (30, 4), (29, 40), (32, 60), (32, 78, 1), (20, 78, 1), (20, 60), (23, 40))); c.shade(m, ramp('#3c1c18', '#6c3828', '#a0603c', '#d09058', '#f0c088'), .55 - .3 * np.clip((c.X - 25) / 6, 0, 1) + .25 * (np.abs(c.X - 23) < 1), .2); c.put(edge(m), INK)
    return c


if __name__ == '__main__':
    S = '/tmp/claude-0/s/540983009601/scratchpad/'
    o = Image.new('RGBA', (14 * 32, 3 * 44 + 2 * 90 + 40), (0, 0, 0, 0))
    for i, (n, f) in enumerate(ING.items()): o.alpha_composite(f().img(), ((i % 14) * 32 + 3, (i // 14) * 44 + 2))
    R = liq('#e0142c')
    for i, g in enumerate(('rocks', 'high', 'coupe', 'martini', 'wine', 'flute')):
        for k, x, y in ((1, i * 76, 134), (.5, i * 50, 310)):
            b, f, t = glass(g, k); o.alpha_composite(b, (x, y)); a = np.array(t); q = np.zeros_like(a); m = a[..., 3] > 0; m[:int(30 * k)] = False
            q[m] = np.concatenate([R[np.clip((a[..., 0] / 255 * 5).astype(int), 0, 4)], np.full(m.shape + (1,), 255, np.uint8)], -1)[m]; o.alpha_composite(Image.fromarray(q), (x, y)); o.alpha_composite(f, (x, y))
    o.alpha_composite(glass('mug')[0].img(), (0, 222)); o.alpha_composite(ice(1, 1), (80, 230)); o.alpha_composite(ice(1, 2), (100, 230))
    for i, n in enumerate(('shaker', 'mixglass', 'blender', 'muddler')): o.alpha_composite(tool(n).img(), (130 + i * 54, 222))
    for i, n in enumerate(('orange', 'lime', 'lemon', 'twist', 'cherry', 'olive', 'mint', 'beans', 'celery', 'pineapple', 'salt', 'none')): o.alpha_composite(garnish(n).img(), (344 + (i % 3) * 34, 216 + (i // 3) * 34))
    show(o, 4, S + 'items.png', (46, 30, 62))
