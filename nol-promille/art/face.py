"""Anime face parts: eyes, brows, mouths, driven by an expression dict."""
import math
import numpy as np
from kit import *

SKIN = {
    'fair': ramp('#4a1f38', '#8a3f55', '#c9727a', '#eda69a', '#fccfb8', '#fff0df'),
    'pale': ramp('#3c2450', '#76508a', '#b088b4', '#dcb8cf', '#f6dfe4', '#fffafa'),
    'tan': ramp('#3a1a2c', '#6e3340', '#a55a50', '#cf8866', '#e9ae84', '#ffd6aa'),
    'brown': ramp('#2a1526', '#4f2836', '#7c4543', '#a5664f', '#c78a63', '#eab488'),
    'andr': ramp('#2f2a58', '#5f5c9a', '#9c9cd0', '#cdd3ee', '#edf2fc', '#ffffff'),
}

# Expression fields
#   lid     eye openness, or 'arc' (^ ^), 'shut', 'sq' (> <)
#   low     lower lid raise;  look/lookd  gaze;  iris  iris scale;  spark  shining eyes
#   tilt/by brow slant (+ = angry) and lift;  curve  brow bend
#   L / R   per-eye overrides (viewer's left / right): winks, one raised brow
#   m, mw   mouth kind and width factor;  blush 0..2
#   rot, dx, dy   head pose
BASE = dict(lid=1.0, low=0, tilt=0.0, by=0, m='flat', mw=1.0, blush=0, rot=0, dx=0, dy=0, curve=1.0)


def expr(table, name):
    e = {**BASE, **table.get(name, table['norm'])}
    e['name'] = name
    return e


class Pix:
    """A small upright buffer for eyes and mouths. Built column by column, so lines stay clean one-pixel steps;
    a tilted head only shifts whole columns, it never resamples them."""
    N = 17

    def __init__(s):
        n = 2 * s.N + 1
        s.rgb = np.zeros((n, n, 3), np.uint8); s.a = np.zeros((n, n), bool); s.soft = []
        s.y, s.x = np.mgrid[-s.N:s.N + 1, -s.N:s.N + 1]

    def put(s, m, col):
        s.rgb[m] = rgb(col); s.a |= m

    def dot(s, x, y, col, w=1, h=1, clip=None):
        m = (s.x >= x) & (s.x < x + w) & (s.y >= y) & (s.y < y + h)
        s.put(m if clip is None else m & clip, col)

    def cols(s, x0, x1, top, bot):
        """Mask of the columns x0..x1 between two height functions of x (inclusive)."""
        m = np.zeros_like(s.a)
        for x in range(int(x0), int(x1) + 1):
            t, b = int(math.floor(top(x) + .5)), int(math.floor(bot(x) + .5))
            m |= (s.x == x) & (s.y >= t) & (s.y <= b)
        return m

    def line(s, x0, x1, f, col, th=lambda x: 1):
        """One continuous stroke: steps are joined, thickness grows upwards."""
        prev = None; x0, x1 = int(x0), int(x1)
        for x in range(x0, x1 + 1):
            y = int(math.floor(f(x) + .5)); t = int(th(x)); a, b = y - t + 1, y
            if prev is not None and abs(y - prev) > 1: a, b = min(a, prev + 1 if y > prev else y), max(b, prev - 1 if y < prev else y)
            s.put((s.x == x) & (s.y >= a) & (s.y <= b), col(x) if callable(col) else col); prev = y

    def place(s, c, cx, cy):
        tx, ty = c.tp(cx, cy); k = c.M[3] if c.M else 0
        ox, oy = int(math.floor(tx)), int(math.floor(ty))
        for j, i in np.argwhere(s.a):
            dx, dy = i - s.N, j - s.N
            yy = dy + int(math.floor(dx * k + .5)); xx = dx
            X, Y = ox + xx, oy + yy
            if 0 <= X < c.w and 0 <= Y < c.h:
                m = np.zeros((c.h, c.w), bool); m[Y, X] = True; c.stamp(Y, X, s.rgb[j, i])


# eye shapes: oc/ic raise the outer corner and drop the inner one, wing = lash tail, th = lash weight, flat = straight lower lid
EYES = dict(
    soft=dict(), round=dict(oc=.04, wing=2, p=2.6), cat=dict(oc=.30, ic=.26, wing=4, p=2.0), droop=dict(oc=-.12, ic=.10, wing=2),
    narrow=dict(oc=.14, ic=.20, wing=3, flat=.7), tired=dict(oc=-.10, ic=.12, wing=1, flat=.8), almond=dict(oc=.18, ic=.22, wing=1, p=2.0), doll=dict(oc=.06, wing=3, p=3.0, flat=.85), hard=dict(oc=.12, ic=.18, wing=1, flat=.72))


def eye(c, cx, cy, w, h, side, e, iris, lash='#2a1230', skin=None, male=False, glow=False, blink=False, crease=True, kind='soft'):
    """side=+1: outer corner to the right."""
    e = {**e, **e.get('L' if side < 0 else 'R', {})}
    q = EYES[kind]
    n = int(round(w)) // 2; b = Pix(); U = lambda x: side * x / (n + .5)
    lid = e['lid']
    if blink and lid not in ('arc', 'sq'): lid = 'shut'
    sk1, sk2 = (skin[1], skin[2]) if skin is not None else (lash, lash)
    soft_ = mix(lash, sk2, .45)
    if lid == 'sq':       # > <
        for s_ in (-1, 1):
            f = lambda x: s_ * (U(x) + .8) * h * .22
            b.line(-n + (side > 0), n - (side < 0), f, lash, lambda x: 2 if U(x) < .6 else 1)
        b.place(c, cx, cy); return
    if lid == 'arc':      # smiling eyes
        f = lambda x: h * .16 - h * .40 * (1 - abs(U(x)) ** 2.2) + (-.6 if U(x) > .9 else 0)
        b.line(-n, n, f, lash, lambda x: 1 if abs(U(x)) > .8 else 2)
        if not male: b.dot(side * (n + 1) - (0 if side > 0 else 0), round(f(side * n)) , lash)
        if skin is not None and e.get('low', 0) > .1: b.line(*sorted((-side * round(n * .4), side * round(n * .75))), lambda x: h * .42 - .5 * U(x), sk2)
        b.place(c, cx, cy); return
    if lid == 'shut':
        f = lambda x: h * .10 + h * .14 * (1 - U(x) ** 2) - (1 if U(x) > .85 else 0)
        b.line(-n, n, f, lash, lambda x: 2 if -.55 < U(x) < .9 else 1)
        if not male:
            b.dot(side * (n + 1), round(f(side * n)), lash)
            for v in (.45, .8): x = side * round(n * v); b.dot(x, round(f(x)) + 1, lash)
        if skin is not None and crease: b.line(*sorted((-side * round(n * .55), side * round(n * .8))), lambda x: f(x) - h * .34 - 1.2 * (1 - U(x) ** 2) + 1, sk2)
        b.place(c, cx, cy); return
    p = q.get('p', 2.2); oc, ic = q.get('oc', .10) * h, q.get('ic', .20) * h
    tl = e['tilt'] * (1.5 if not male else 1.2)
    base = lambda u: ic * (1 - u) / 2 - oc * (1 + u) / 2
    A = lambda u, k: max(0, 1 - abs(u) ** p) ** k
    top_ = lambda L: (lambda x: base(U(x)) + (-h * .5 * L - base(0)) * A(U(x), .55) - tl * U(x) * (.5 + .5 * A(U(x), 1)))
    up = top_(lid); bt = h * (.46 - e.get('low', 0)) * q.get('flat', 1) if q.get('flat', 1) > .8 else h * (.40 - e.get('low', 0))
    lo = lambda x: max(up(x), base(U(x)) + (bt - base(0)) * A(U(x), .7))
    wh = b.cols(-n, n, up, lo)
    b.put(wh, '#fbf6fc')
    thick = (lambda x: 1 if U(x) < -.62 else 2 if U(x) < .5 else 3) if not male else (lambda x: 1 if U(x) < -.4 else 2)
    if q.get('th'): t0 = thick; thick = lambda x: t0(x) + q['th']
    b.put(wh & b.cols(-n, n, up, lambda x: up(x) + 1), '#a99ac4')
    b.put(wh & (side * b.x > n - 1), '#cbbdd8')
    if e.get('swirl'):
        r = np.hypot(b.x + .0, (b.y - .5) * w / h * .95); t = np.arctan2(b.y - .5, b.x * side)
        b.put(wh, iris[4]); b.put(wh & (((r / (w * .17) - t / (2 * math.pi)) % 1) < .46), iris[0])
    else:
        k = e.get('iris', 1); look, ld = e.get('look', 0), e.get('lookd', 0)
        ix = int(round(-side * .05 * w + look * w)); iy = h * (-.05 + ld)
        rx, ry = w * (.355 if not male else .30) * k, h * (.56 if not male else .54) * k
        d = ((b.x - ix) / rx) ** 2 + ((b.y - iy) / ry) ** 2
        im = (d <= 1.02) & wh; t = (b.y - (iy - ry)) / (2 * ry) + .10 * ((b.x - ix) / rx) ** 2
        for i, (t0, t1) in enumerate(((-9, .40), (.40, .60), (.60, .80), (.80, 9))): b.put(im & (t >= t0) & (t < t1), iris[i + 1])
        rim_ = im & ~((np.roll(d, 1, 1) <= 1.02) & (np.roll(d, -1, 1) <= 1.02) & (np.roll(d, -1, 0) <= 1.02) & (np.roll(d, 1, 0) <= 1.02))
        b.put(rim_, iris[0]); b.put(rim_ & (b.y > iy + ry * .55), iris[1])
        pu = ((b.x - ix) / (rx * .44)) ** 2 + ((b.y - iy + ry * .06) / (ry * .46)) ** 2 <= 1
        if glow:
            ring = (((b.x - ix) / (rx * .66)) ** 2 + ((b.y - iy) / (ry * .62)) ** 2 <= 1); b.put(im & ring, iris[4]); b.put(im & pu, iris[1]); b.dot(ix, round(iy), '#ffffff', 1, 1, im)
        else: b.put(im & pu, iris[0])
        big = w >= 14 and not male
        hx, hy = ix - int(round(rx * .62)), max(int(round(iy - ry * .58)), int(round(up(ix - 2))) + 1)
        b.dot(hx, hy, '#ffffff', 3 if big else 2, 3 if big else 2, wh)
        if big: b.dot(hx, hy + 3, '#ffffff', 2, 1, wh)
        b.dot(ix + int(rx * .30), int(round(iy + ry * .34)), iris[4] if not big else '#ffffff', 2 if big else 1, 2 if big else 1, im)
        if e.get('spark'):
            sx, sy = ix + 1, int(round(iy)); b.dot(sx, sy - 2, '#ffffff', 1, 5, im); b.dot(sx - 2, sy, '#ffffff', 5, 1, im); b.dot(ix - int(rx * .5), int(iy + ry * .5), '#ffffff', 2, 1, im)
    # upper lash with its tail, side of the eye, lower lash fading to the nose
    b.line(-n, n, up, lash, thick)
    x_ = side * n
    b.put((b.x == x_) & (b.y > up(x_)) & (b.y <= max(lo(x_), up(x_) + 1)), lash)
    y0 = int(math.floor(up(x_) + .5))
    if not male:
        for i in range(1, q.get('wing', 2) + 1): b.dot(x_ + side * i, y0 - 1 - i, lash, 1, 2 if i < q.get('wing', 2) else 1)
        b.dot(x_ + side, y0 - 1, lash)
    for x in range(-n + 1, n):
        u = U(x); y = int(math.floor(lo(x) + .5)) + 1
        if u > .05: b.dot(x, y, soft_ if u < .7 else lash)
        elif skin is not None and u > -.75: b.dot(x, y, sk2)
    if skin is not None and crease:
        g = top_(max(lid, .96)); lv = lid
        b.line(*sorted((-side * round(n * .62), side * round(n * .88))), lambda x: min(g(x), up(x)) - thick(x) - (1.2 if not male else 1), sk2)
    b.place(c, cx, cy)


def brow(c, cx, cy, w, side, e, col, th=1.0, male=False):
    e = {**e, **e.get('L' if side < 0 else 'R', {})}
    n = int(round(w)) // 2; b = Pix(); U = lambda x: side * x / (n + .5)
    t, k = e['tilt'] * 2.3, e['curve']
    f = lambda x: -e['by'] - t * (U(x) * .9 - .1) - 1.5 * k * (1 - (U(x) - .15) ** 2) + .8 * k
    tk = 1 if th < .85 else 2 if th < 1.5 else 3
    if male: tk = max(2, tk)
    th_ = lambda x: 1 if U(x) > (.45 if tk < 3 else .75) or U(x) < -.9 and not male else tk if U(x) < .35 or tk < 3 else tk - 1
    b.line(-n, n, f, col, th_)
    b.place(c, cx, cy)
    if hasattr(c, 'brows'): c.brows.append((b, cx, cy, col, c.M))


def mouth(c, x, y, w, e, sk, open_=0, lip=None, male=False, paint=None):
    """open_: 0 closed, 1 half, 2 wide (talking). paint = lipstick."""
    kind = e['m']; w = w * e['mw']; n = max(2, int(round(w / 2))); b = Pix(); V = lambda i: i / (n + .3)
    dk, md = sk[0], sk[1]; lip = sk[2] if lip is None else lip
    red, tongue, white = '#7a1f3a', '#d4606c', '#fff4f2'
    sg = -1 if kind.endswith('L') else 1      # which corner lifts
    base = kind.rstrip('LR')
    ink = lambda i: dk if abs(V(i)) < .62 else md

    def under(yy, k=.34):
        m = max(1, int(round(n * k)))
        if paint is None: b.dot(-m + 1, yy, lip, 2 * m - 1)

    def painted(f, up=1, dn=2):
        if paint is None: return
        m = max(3, int(round(n * .74))); dark = mix(paint, '#2a0a20', .35)
        for i in range(-m, m + 1):
            yy = int(math.floor(f(i) + .5))
            if abs(i) < m and i != 0: b.dot(i, yy - up, dark)
            b.dot(i, yy + 1, paint, 1, dn if abs(i) < m - 1 else 1)
        b.dot(-1, int(math.floor(f(0) + .5)) + 1, mix(paint, '#ffffff', .4))

    def opened(top, depth, teeth=2, tong=True, k=.62, floor=False):
        """An open mouth hanging from the curve `top`."""
        bot = lambda i: top(i) + depth * max(0, 1 - abs(V(i)) ** 2.4) ** k
        m = b.cols(-n, n, top, bot); b.put(m, red)
        if tong and depth > 4: b.put(m & ((b.x / (n * .62)) ** 2 + ((b.y - top(0) - depth) / (depth * .42)) ** 2 <= 1), tongue)
        if teeth: b.put(m & b.cols(-n + 1, n - 1, lambda i: top(i) + 1, lambda i: top(i) + teeth), white)
        if floor: b.put(m & b.cols(-n + 2, n - 2, lambda i: bot(i) - 1.4, lambda i: bot(i) - 1), white)
        b.line(-n, n, bot, lambda i: (paint if paint is not None else md) if abs(V(i)) < .8 else dk); b.line(-n, n, top, dk)
        b.dot(-n - 1, int(math.floor(top(-n) + .5)), md); b.dot(n + 1, int(math.floor(top(n) + .5)), md)
        if paint is not None: b.line(-n + 2, n - 2, lambda i: bot(i) + 1, paint)
        else: under(int(round(top(0) + depth + 2)), .3)

    if open_ and base not in ('laugh', 'fang', 'grin'):
        lift = {'smile': 1.3, 'cat': 1.2, 'thin': .3, 'frown': -1.0, 'wavy': -.5, 'press': 0, 'smirk': .6, 'sneer': .8}.get(base, 0)
        sl = -sg * .9 if base in ('smirk', 'sneer') else 0
        n = max(2, int(round(n * ({1: .72, 2: .84}[open_]) * (.72 if base in ('pout', 'o', 'sigh') else 1))))
        opened(lambda i: -1.2 + lift * (1 - V(i) ** 2) - lift * .4 + sl * V(i), {1: 2.6, 2: 5.0}[open_] * e.get('talk', 1), teeth=2 if open_ == 2 else 1, floor=base == 'grit')
        b.place(c, x, y); return
    f = None
    if base == 'smile': f = lambda i: 1.0 - 2.4 * V(i) ** 2
    elif base == 'smirk': f = lambda i: .5 - 2.1 * max(0, sg * V(i) + .1) ** 1.8 - .9 * max(0, -sg * V(i) - .45)
    elif base == 'cat': f = lambda i: -.9 + 2.1 * abs(math.sin(math.pi * V(i) * .98))
    elif base == 'frown': f = lambda i: -.6 + 2.0 * V(i) ** 2
    elif base == 'thin': f = lambda i: .1 - .7 * abs(V(i)) ** 3
    elif base == 'wavy': f = lambda i: .9 * math.sin(V(i) * 2.1 * math.pi)
    elif base == 'press': n = max(2, int(n * .85)); f = lambda i: 0
    elif base == 'pout': n = max(2, int(n * .55)); f = lambda i: -.6 + 1.4 * abs(V(i))
    if f:
        b.line(-n, n, f, ink)
        ye = lambda s_: int(math.floor(f(s_ * n) + .5))
        if base == 'smile': b.dot(-n - 1, ye(-1) - 1, md); b.dot(n + 1, ye(1) - 1, md)
        elif base == 'smirk': b.dot(sg * (n + 1), ye(sg) - 1, md); b.dot(sg * (n + 2), ye(sg) - 2, sk[2], 1, 2)
        elif base == 'frown': b.dot(-n - 1, ye(-1) + 1, md); b.dot(n + 1, ye(1) + 1, md)
        elif base == 'press':
            for s_ in (-1, 1): b.dot(s_ * (n + 1), -1, md, 1, 3)
        elif base == 'cat': b.dot(-n - 1, ye(-1) - 1, md); b.dot(n + 1, ye(1) - 1, md)
        painted(f)
        under({'smile': 4, 'cat': 4, 'frown': 2, 'pout': 2, 'wavy': 3}.get(base, 3), .5 if base == 'pout' else .34)
    elif base == 'grit':
        m = b.cols(-n, n, lambda i: -2 + (abs(V(i)) > .9), lambda i: 3 - (abs(V(i)) > .9)); b.put(m, white)
        b.put(m & (b.y == 0), '#b9a0b4'); b.put(m & (b.x % 3 == 0), '#d5c2d2')
        b.put(m & ((b.y == -2) | (b.y == 3) | (abs(b.x) == n)), dk)
        if paint is not None: b.dot(-n + 1, 4, paint, 2 * n - 1)
    elif base == 'sneer':
        tp = lambda i: .2 - 3.6 * max(0, sg * V(i) + .1) ** 1.3; bt = lambda i: max(tp(i), 1.6 - 2.4 * max(0, sg * V(i)) ** 2)
        m = b.cols(-n, n, tp, bt); b.put(m, white); b.put(m & (b.x % 3 == 0), '#d5c2d2'); b.line(-n, n, bt, dk); b.line(-n, n, tp, dk)
        b.dot(sg * (n + 1), int(tp(sg * n)) - 2, md, 1, 2)
        if paint is not None: b.line(-n + 2, n - 2, lambda i: bt(i) + 1, paint)
        else: under(4)
    elif base in ('o', 'sigh'):
        rx, ry = (2.4, 3.2) if base == 'o' else (2.4, 1.6); rx *= max(.8, e['mw'])
        m = (b.x / rx) ** 2 + ((b.y - 1) / ry) ** 2 <= 1.05; b.put(m, dk); b.put(m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1), red)
        if paint is not None: b.put(np.roll(m, 1, 0) & ~m, paint)
        else: under(int(ry) + 3, .2)
    elif base in ('laugh', 'fang', 'grin'):
        d = {'laugh': 8.0, 'fang': 5.4, 'grin': 4.4}[base]; d += {0: 0, 1: 1.0, 2: 2.6}[open_] if base != 'laugh' else {0: 0, 1: -2.6, 2: 1}[open_]
        tp = lambda i: -.6 - 1.8 * V(i) ** 2
        opened(tp, d, teeth=3 if base == 'laugh' else 2)
        if base == 'grin' and not open_: b.put(b.cols(-n + 2, n - 2, lambda i: tp(i) + 1, lambda i: tp(i) + 3), white)
        if base == 'fang': fx = round(n * .55); b.dot(fx, int(round(tp(fx))) + 1, white, 2, 3); b.dot(fx, int(round(tp(fx))) + 4, white)
    else:
        b.line(-n, n, lambda i: 0, ink); painted(lambda i: 0); under(3)
    b.place(c, x, y)


def outline(c, mask, col, clip=None):
    c.put(edge(mask), col, clip)


def tear(c, x, y, n=8, col='#9fe4ff'):
    c.put(c.ln((x, y), (x - .5, y + n), w=1.6), col); c.put(c.rect(round(x - 1), round(y + n - 1), 2, 2), '#ffffff')


def sweat(c, x, y):
    m = c.m(P((x, y - 5, 1), (x + 2.6, y + .5), (x, y + 3), (x - 2.6, y + .5))); c.put(m, '#a8ecff'); c.put(edge(m), '#3c7ab0'); c.put(c.rect(round(x - 1), round(y - 1), 1, 2), '#ffffff')


def vein(c, x, y, col='#ff4a5e'):
    for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        c.put(c.ln((x + sx * 4, y + sy * 1.4), (x + sx * 1.6, y + sy * 1.6), (x + sx * 1.4, y + sy * 4), w=1.2), col)


def rim(c, sil, col, dx, dy=0, k=.6, w=2, clip=None):
    """Neon light on one side of the silhouette."""
    m = np.zeros_like(sil)
    for i in range(1, w + 1):
        m |= sil & ~shift(sil, -dx * i if dx else 0, -dy * i if dy else 0)
    if clip is not None:
        m &= clip
    inner = m & ~edge(sil)
    c.blend(m, col, k)
    return inner
