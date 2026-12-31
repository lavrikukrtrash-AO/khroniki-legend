"""Shared figure parts: hair locks, head, garments, neon finish."""
import kit
from kit import *
from face import *

W, H = 240, 240

# Three-quarter view, looking to the left. Nose, mouth and chin sit on one line (x 113..115.5).
FACES = {
    'f': [(94, 54), (92.4, 68), (93.6, 79), (93.6, 88), (97, 98), (103.5, 106.5), (110.5, 111.6), (116, 112.6), (122, 111), (131, 105.6), (139.6, 97.4), (145.4, 87), (148, 74), (148, 58), (138, 42), (120, 38), (103, 42)],
    'm': [(92, 54), (90.6, 70), (92, 82), (92, 93), (95.6, 105), (103, 113.6), (111, 117.8), (119, 118), (129, 114), (139.6, 105.4), (147, 93), (150, 77), (150, 58), (140, 40), (120, 35), (101, 40)],
    'b': [(88.6, 54), (87.4, 72), (88.6, 92), (92, 107), (101, 118), (113, 123), (127, 122), (141, 113), (150, 98), (153, 78), (153, 56), (142, 36), (120, 30), (98, 36)],
}
#          eyes: height, widths, spacing     nose foot   mouth: y, width     brow gap
GEO = {
    'f': dict(fy=77, eh=14.0, ew=(15, 17), sep=13.6, ny=92, my=100, mw=12, bg=6.4),
    'm': dict(fy=77, eh=10.4, ew=(14, 16), sep=14.0, ny=95, my=104, mw=14, bg=5.2),
    'b': dict(fy=79, eh=10.0, ew=(14, 16), sep=14.2, ny=97, my=106, mw=14, bg=5.4),
}


def lock(c, R, pts, w, seed=1, hl=(.22, .42), base=.62, line=1, clip=None, streak=.13, tip=.14, hi=.36, dith=.10):
    """One hair lock: highlight band, shadow side, strand lines."""
    m, U, V = c.strand(pts, w)
    if clip is not None:
        m = m & clip
    n = noise1(seed)
    t = np.full(m.shape, float(base))
    t -= .16 * (V > .42)
    t -= .17 * (V > .80)
    zig = (n(V * 7 + 20) - .5) * .16
    if hl:
        t += hi * .56 * ((U > hl[0] + zig) & (U < hl[1] + zig))
        t += hi * .44 * ((U > hl[0] + .05 + zig) & (U < hl[1] - .05 + zig) & (V < .35))
    t -= tip * (U > .80 + zig)
    st = n(V * 9 + 3)
    t -= streak * ((st > .74) & (U > .08) & (U < .95))
    c.shade(m, R, np.clip(t, 0, .999), dith)
    if line:
        c.put(edge(m), R[0 if line == 2 else 1], m)
    return m


FIG = [None]


def post(k=1.0, slope=.16, up=4, lean=0.0, out=None, waist=0.0):
    """Figure of whoever is dressed next; the following turn() ends it. k: width at the collarbones, out: width beyond them
    (shoulders, arms), waist: how much the trunk narrows below the ribs."""
    out = k if out is None else out

    def fig(limb=None):
        def f(x, y):
            d = x - 121.5; a = abs(d); s = -1 if d < 0 else 1; fall = min(1, max(0, (240 - y) / 70)); st = min(1, max(0, (y - 126) / 24))
            b = a * k if a < 26 else 26 * k + (a - 26) * out
            if limb is None:
                w = min(1, max(0, (y - 184) / 40)); b *= 1 - waist * w * w * (3 - 2 * w)
            else: b += limb * min(1.25, max(0, (y - 150) / 90))
            return 121.5 + s * b + lean * 60 * (fall - 1) * .5, y - up * fall + slope * max(0, a - 22) * fall + lean * d * fall * st
        return f
    FIG[0] = fig; kit.WARP[0] = fig()


class limb:
    """Draw in arm space: no waist, and the arm swings `out` from the shoulder. limb(None) is plain canvas space."""
    def __init__(s, out=0): s.out = out
    def __enter__(s): s.keep = kit.WARP[0]; kit.WARP[0] = None if s.out is None or FIG[0] is None or s.keep is None else FIG[0](s.out)
    def __exit__(s, *a): kit.WARP[0] = s.keep


def panel(c, path, R, base=.55, r=9, k=.5, d=.14, clip=None, line=True):
    m = c.m(path) if not isinstance(path, np.ndarray) else path
    if clip is not None:
        m = m & clip
    c.shade(m, R, np.clip(base + k * .74 * c.vol(m, r), 0, .999), d)
    if line:
        outline(c, m, R[0])
    return m


def folds(c, clip, lines, dark, light=None, w=1.1):
    """Soft cloth creases: a dark tapered line with a lit edge under it."""
    for i, q in enumerate(lines):
        if len(q) == 3:   # a crease starts at the seam and dies out, each one its own length
            t = (.92, .58, .74)[(i + int(q[0][0])) % 3]; s = sample(q, 24); s = s[:max(6, int(len(s) * t))]; q = [tuple(s[0]), tuple(s[len(s) // 2]), tuple(s[-1])]
        p, _, _ = ribbon(q, [w * .55, w * .75, w * .5, .2])
        m = c.m(p, .40) & clip
        if light is not None:
            c.put(shift(m, 0, 1) & clip, light)
        c.put(m, dark)


def cast(c, m, dx, dy, clip, R):
    """Drop shadow of m on already painted material: one ramp step down."""
    s = shift(m, dx, dy) & clip & ~m
    for i in range(1, len(R)):
        px = s & (c.rgb == R[i]).all(-1)
        c.tmp = px if i == 1 else c.tmp
        c.rgb[px] = R[i - 1] if i > 1 else R[0]


def darken(c, mask, R, n=1):
    """Move painted cloth n steps down its ramp (up when negative); outlines stay."""
    old = c.rgb.copy()
    for i in range(1, len(R)):
        px = mask & (old == R[i]).all(-1)
        c.rgb[px] = R[min(len(R) - 1, max(1, i - n))]


def bust(c, m, R, y=182, dx=16, rx=15, ry=14, gap=True, x=0, line=1.0, k=.30):
    """A woman's chest under cloth m: the cloth already painted is relit as two soft volumes, with a shade and a short contour below."""
    X, Y_ = warped([(121.5 + x, y)])[0]; n = len(R)
    t = np.full(m.shape, -1.0)
    for i in range(1, n): t[m & (c.rgb == R[i]).all(-1)] = (i + .5) / n
    on = t >= 0; best = np.full(m.shape, 9.0); f = np.zeros(m.shape)
    for s in (-1, 1):
        nx, ny = (c.X - X - s * dx) / rx, (c.Y - Y_) / ry; r = np.hypot(nx, ny); q = r < best; best = np.where(q, r, best)
        top = np.clip(1.25 - r, 0, 1) ** .6; g = -.85 * ny - .40 * nx; f = np.where(q, np.where(ny < 0, np.clip(g, -.4, .62) * top, np.clip(g, -1, .3) * (r < 1)), f)
    f = np.where((best >= 1) & (c.Y > Y_ + ry * .3) & (best < 1.45) & (np.abs(c.X - X) < dx + rx * .8), -.55 * (1.45 - best) / .45, f)
    if gap: f -= .55 * np.exp(-((c.X - X) / 2.6) ** 2) * np.clip(1 - np.abs(c.Y - Y_ - 1) / (ry * .9), 0, 1)
    c.shade(on & (np.abs(f) > .02), R, np.clip(t + k * f, 1.02 / n, .999), .16)
    if line:
        for s in (-1, 1): c.put(c.ln(*[(X + s * dx + math.cos(a) * rx, Y_ + math.sin(a) * ry) for a in np.linspace(.35 if s > 0 else 1.65, 1.5 if s > 0 else 2.8, 8)], w=line) & m, R[1])


def neck(c, SK, face, male=False, wide=0):
    x0, x1 = 108 - wide, 134 + wide
    m = c.m(P((x0, 98, 1), (x1, 96, 1), (x1, 120), (x1 + 8, 134), (x1 + 26, 146), (x1 + 14, 170, 1), (x0 - 14, 170, 1), (x0 - 26, 146), (x0 - 6, 134), (x0 + 1, 120)))
    c.shade(m, SK, .72)
    c.put(shift(face, 2, 11) & m, SK[3])
    c.put(shift(face, 2, 8) & m, SK[2])
    c.put(shift(face, 1, 5) & m, SK[1])
    # collarbones
    c.put(c.ln((x0 - 14, 141), (x0 + 2, 142), (x0 + 9, 146), w=1) & m, SK[3])
    c.put(c.ln((x1 + 15, 141), (x1 - 1, 142), (x1 - 8, 146), w=1) & m, SK[3])
    return m


def ear_(c, SK, k):
    em = c.m(P((146 + k, 73), (151.6 + k, 69), (155.4 + k, 74), (153 + k, 84), (149 + k, 91), (145 + k, 91)))
    c.shade(em, SK, .6); outline(c, em, SK[1]); c.put(c.ln((149 + k, 75), (152 + k, 73.4), (152 + k, 79), (149.6 + k, 84), w=.95), SK[2])


def skull(c, SK, shape, tone=.74, fx=117):
    """Face plane: light from the upper left, a soft step of shade along the far cheek and jaw, a small nose."""
    male = shape != 'f'; g = GEO[shape]; ny = g['ny']
    face = c.m(P(*FACES[shape])); c.shade(face, SK, tone)
    c.put(face & ~shift(face, -5, -1) & (c.X > 120) & (c.Y > 58), SK[3])
    c.put(face & ~shift(face, -3, -4) & (c.Y > (98 if not male else 102)), SK[3])
    if male:
        c.put(c.m(P((93, 86, 1), (99, 90), (101, 98), (99, 107, 1), (94, 100))) & face, SK[3])
        c.put(c.m(P((147, 84, 1), (138, 91), (135, 101), (139, 106, 1), (147, 96))) & face, SK[3])
    c.put(edge(face) & (c.Y > 56), SK[1])
    b = Pix()
    if male:
        # bridge, tip, wing
        for y in range(-13, -2): b.dot(int(round(-1 - (y + 13) * .30)), y, SK[3] if y < -7 else SK[2])
        for y in range(-11, -1): b.dot(int(round(-(y + 13) * .30)), y, SK[5])
        b.dot(-5, -2, SK[2], 1, 2); b.dot(-4, 0, SK[1], 3); b.dot(-1, 0, SK[2], 3); b.dot(2, -2, SK[2], 1, 2); b.dot(-3, 1, SK[3], 5); b.dot(-3, -2, SK[5], 2, 1)
    else:
        b.dot(-2, -1, SK[2]); b.dot(-1, 0, SK[1], 2); b.dot(1, 0, SK[2], 1); b.dot(-1, 1, SK[3], 3); b.dot(-1, -4, SK[5], 1, 3); b.dot(1, -3, SK[3], 1, 2)
    b.place(c, 114 if male else 113, ny)
    return face


def head(c, SK, e, op, blink, iris, lash='#2c0f28', brows='#701c2c', shape='f', glow=False, lip=None, eh=None, ew=None, ear=True, brow_th=1.0, crease=True, fx=117, fy=None, eyes=(1, 1), mw=None, kind=None, paint=None):
    """Face with features; e is the character's own expression."""
    male = shape != 'f'; g = GEO[shape]; fy = fy or g['fy']
    if ear: ear_(c, SK, 3 if male else 0)
    face = skull(c, SK, shape)
    bk = e['blush']; hot = '#ff6f78' if SK is not SKIN['andr'] else '#a08cff'
    yb = fy + (13 if not male else 14)
    bl = c.m(ell(fx - 17, yb, 5 + bk * .9, 2.6 + bk * .5)) | c.m(ell(fx + 17, yb, 6 + bk * .9, 2.6 + bk * .5))
    if bk >= 2: bl |= c.m(ell(fx - 3, yb, 12, 2.4))
    if not male or bk: c.blend(bl & face & ~edge(face), hot, min(.58, .12 + .24 * bk))
    if bk:
        b = Pix()
        for x0 in (-4, 0, 4): b.dot(x0 + 1, -1, mix(SK[2], hot, .5)); b.dot(x0, 0, mix(SK[2], hot, .5)); b.dot(x0 - 1, 1, mix(SK[2], hot, .5))
        b.place(c, fx - 17, yb); b.place(c, fx + 17, yb)
    eh = eh or g['eh']; ew = ew or g['ew']; kind = kind or ('soft' if not male else 'almond')
    by = fy - eh * .5 - g['bg']
    for i, sd in ((0, -1), (1, 1)):
        if eyes[i]: eye(c, fx + sd * g['sep'], fy, ew[i], eh, sd, e, iris, lash, SK, male=male, glow=glow, blink=blink, crease=crease, kind=kind)
        brow(c, fx + sd * (g['sep'] + .5), by, ew[i], sd, e, brows, brow_th, male)
    if e['tilt'] > .5: b = Pix(); b.dot(-1, -1, SK[2], 1, 3); b.dot(2, -1, SK[2], 1, 3); b.place(c, fx - 2, by + 3)
    mouth(c, 115, g['my'] + (fy - g['fy']), mw or g['mw'], e, SK, op, (SK[3] if male else SK[2]) if lip is None else lip, male, paint)
    return face


class Over:
    """Paints hair over a face, then drops the hair's shadow on the skin below it."""

    def __init__(s, c, face, SK, dy=3):
        s.c, s.face, s.SK, s.dy = c, face, SK, dy
        s.hair = np.zeros_like(face)

    def __enter__(s):
        s.base = s.c.copy()
        return s

    def __call__(s, m):
        s.hair |= m
        return m

    def __exit__(s, *a):
        c, h = s.c, s.hair
        top = c.rgb.copy()
        c.rgb[:] = s.base.rgb
        c.a[:] = s.base.a
        px = np.zeros_like(h)
        for i in (3, 4, 5):
            px |= (c.rgb == s.SK[i]).all(-1)
        c.put(shift(h, 1, s.dy) & px & s.face & ~h, s.SK[3])
        c.put(shift(h, 0, s.dy - 1) & px & s.face & ~h, s.SK[2])
        c.rgb[h] = top[h]
        c.a |= h
        # brows stay readable through the fringe
        for b, cx, cy, col, M in c.brows:
            o = Cv(c.w, c.h); o.M = M; b.place(o, cx, cy); c.blend(o.a & h, col, .72)
        c.brows = []


def neon(c, left='#ff4fa8', right='#49e2ff', kl=.45, kr=.55):
    sil = ndi.binary_fill_holes(c.a)
    rim(c, sil, left, -1, 0, kl, 2)
    rim(c, sil, right, 1, 0, kr, 2)
    # shade sinks into the bar's darkness at the bottom
    g = np.clip((c.Y - 200) / 60, 0, .6)
    g = np.floor(g * 6 + c.B * .9 + .5) / 6
    mul = 1 - g[..., None] * (1 - np.array([.46, .34, .62]))
    c.rgb[c.a] = (c.rgb * mul).astype(np.uint8)[c.a]


def recolor(c, mask, A, B, y0, y1):
    """Dithered vertical transition between two ramps (dyed hair ends)."""
    k = np.clip((c.Y - y0) / (y1 - y0), 0, 1) + c.B * .55 > .5
    old = c.rgb.copy()
    for a, b in zip(A, B):
        c.rgb[mask & k & (old == a).all(-1)] = b
