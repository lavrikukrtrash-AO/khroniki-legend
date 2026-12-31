"""Hands and arms: what people do with them says as much as the face."""
from body import *


class frame:
    """Local frame of a hand: wrist at (x, y), fingers pointing up, turned by `ang`, mirrored by `flip`."""
    def __init__(s, c, x, y, ang=0, flip=1, k=1.0): s.c, s.p = c, (x, y, math.radians(ang), flip, k)

    def __enter__(s):
        c = s.c; x, y, a, f, k = s.p; s.keep = (c.M, c.X, c.Y)
        co, si = math.cos(a), math.sin(a)
        c.M = (co * f * k, -si * k, x, si * f * k, co * k, y)
        A, B, C_, D, E, F = c.M; det = A * E - B * D
        ux, uy = c.X0 - C_, c.Y0 - F; c.X, c.Y = (E * ux - B * uy) / det, (A * uy - D * ux) / det
        return c

    def __exit__(s, *a): s.c.M, s.c.X, s.c.Y = s.keep


def _fin(c, pts, w=2.7):
    """One finger as a tapered stroke."""
    return c.m(ribbon(pts, [w * 1.04, w, w * .96, w * .72])[0]) | c.m(ell(pts[-1][0], pts[-1][1], w * .8, w * .8))


def _skin(c, parts, SK, nails=()):
    """Paint overlapping parts back to front; each keeps its own soft edge."""
    al = np.zeros((c.h, c.w), bool)
    for m in parts:
        c.shade(m, SK, .74); c.put(m & ~shift(m, -2, -1), SK[3]); c.put(edge(m), SK[2]); al |= m
    c.put(edge(al), SK[1])
    for x, y in nails: c.put(c.m(ell(x, y, 1.1, 1.3)) & al, SK[5])
    return al


def hand(c, kind, x, y, SK, ang=0, flip=1, k=1.0):
    """The hand on the viewer's right (flip=1); its thumb is always on the side of the face."""
    with frame(c, x, y, ang, flip, k):
        palm = c.m(P((-5.6, 2, 1), (-9, -7), (-9.2, -17), (-3, -20.6), (5, -20.2), (9, -16), (8.8, -7), (5.6, 2, 1)))
        curl = lambda n0, n1=4, w=2.7: [_fin(c, [(8, -17.4 + i * 4.7), (1, -19 + i * 4.8), (-4.6, -17 + i * 4.6)], w) for i in range(n0, n1)]
        if kind == 'v':
            f = [_fin(c, [(-4.6, -16), (-7, -27), (-9.6, -38)], 2.9), _fin(c, [(.6, -17), (2.8, -29), (5, -40)], 2.9), palm, _fin(c, [(8.6, -17), (9.4, -12), (5.8, -9.4)], 2.6), _fin(c, [(4.8, -19.6), (5.8, -14), (2.4, -11.4)], 2.8),
                 _fin(c, [(-7.6, -5), (-6, -12), (2.6, -13.6)], 3.0)]
            return _skin(c, f, SK, ((-9.4, -38.4), (4.8, -40.4)))
        if kind == 'fist':
            f = [palm] + [_fin(c, [(7 - i * 4.7, -17), (6.8 - i * 4.6, -22), (6 - i * 4.4, -13)], 2.9) for i in range(4)] + [_fin(c, [(-8, -4), (-8.6, -11), (1.4, -13.4)], 3.1)]
            return _skin(c, f, SK)
        if kind == 'point':
            f = [_fin(c, [(-5, -16), (-5.6, -27), (-6.4, -39)], 2.9), palm] + [_fin(c, [(8.2 - i * 4.2, -18), (8 - i * 4.2, -22), (6.6 - i * 4, -13)], 2.7) for i in range(3)] + [_fin(c, [(-7.6, -4), (-7, -11.6), (1.4, -13.6)], 3.0)]
            return _skin(c, f, SK, ((-6.3, -39.4),))
        if kind == 'open':
            f = [_fin(c, [(-7.6, -6), (-13, -13), (-15.6, -21)], 3.1)] + [_fin(c, [(6.6, -16), (9.4, -25), (11, -31)], 2.6), _fin(c, [(-6.4, -17), (-7.4, -28), (-8, -36)], 2.8), _fin(c, [(2.4, -18), (3.8, -29), (4.8, -37)], 2.8), _fin(c, [(-2, -18), (-2, -30), (-1.8, -39.4)], 2.8), palm]
            al = _skin(c, f, SK)
            c.put(c.ln((-8, -14), (-3.4, -12), (-2.6, -4), w=1) & al, SK[3]); c.put(c.ln((-3, -16.6), (3, -14.6), (8, -15.4), w=1) & al, SK[3])
            return al
        if kind == 'soft':   # thinking: one finger along the cheek, the thumb under the chin
            f = [_fin(c, [(-7, -8), (-12, -13), (-17, -15.4)], 3.0), palm, _fin(c, [(-5, -15), (-8, -25), (-12, -33)], 2.9), _fin(c, [(2, -18), (-4, -24.6), (-10.6, -23)], 2.8)] + curl(0, 3, 2.6)
            return _skin(c, f, SK, ((-12, -33.4),))
        if kind == 'thumb':
            f = [palm, _fin(c, [(-3.6, -12), (-5.4, -23), (-8.6, -32)], 3.5)] + curl(0, 4, 2.9)
            return _skin(c, f, SK, ((-8.8, -32.6),))


def forearm(c, C, pts, w=(12, 11, 8.5), base=.56, cuff=None, bare=False):
    """A sleeve from the elbow to the wrist; pts run elbow -> wrist."""
    path, sp, hw = ribbon(pts, list(w)); m = c.m(path)
    side = 1 if pts[0][0] > 121 else -1
    c.blend((shift(m, -side * 3, 2) | shift(m, -side * 2, 1)) & c.a & ~m, '#180a24', .34)   # its shadow on the clothes
    panel(c, m, C, base, 6, .7)
    n_ = len(sp); d = np.gradient(sp, axis=0); d /= np.hypot(d[:, 0], d[:, 1])[:, None]
    if not bare:
        fl = []
        for t, s in ((.30, 1), (.46, -1), (.62, 1), (.78, -1)):
            i = int(t * (n_ - 1)); q, u, v = sp[i], d[i], np.array([-d[i][1], d[i][0]]) * s; h = hw[i]
            fl.append([tuple(q + v * h), tuple(q + u * 4 + v * h * .3), tuple(q + u * 5 - v * h * .35)])
        folds(c, m, fl, C[0], C[min(4, len(C) - 1)], 1.3)
        b, u = sp[-1], d[-1]; cf = c.m(ribbon([tuple(b - u * 6), tuple(b + u * 1)], [w[-1] + 1.4, w[-1] + 1.6], 8)[0]); panel(c, cf, cuff if cuff is not None else C, base + .12, 3, .6)
    return m


def arm(c, side, U, pts, C, base=.55, r=9, k=.5):
    """Upper arm in its sleeve. U[side] tells what the arm does: nothing (hangs), 'up' (bent, the forearm comes later from lift),
    'fold' (ends at the elbow, see crossed) or an elbow point (x, y)."""
    u = U.get(side)
    with limb({None: 0, 'up': 9, 'fold': 5}.get(u, 0) if not isinstance(u, tuple) else 0): m = c.m(P(*pts))
    if not hasattr(c, 'arms'): c.arms, c.el = {}, {}
    row = lambda y: (lambda xs: (xs.mean() + .5, len(xs) / 2))(np.nonzero(m[int(y)])[0])
    with limb(None):
        if u == 'fold':
            y = 209; x, w = row(y); m = (m & (c.Y < y)) | c.m(ell(x, y, w, w * .84)); c.el[side] = (x, y, w)
        elif isinstance(u, tuple):
            x, w = row(172); m = (m & (c.Y < 160)) | c.m(ribbon([(x, 156), ((x + u[0]) / 2, (160 + u[1]) / 2 - 3), u], [w, w * .92, w * .84])[0]) | c.m(ell(*u, w * .84, w * .84)); c.el[side] = (*u, w * .84)
        elif u == 'up': base -= .07
    c.arms[side] = m
    return panel(c, m, C, base, r, k)


def lift(c, C, side, kind, x, y, SK, ang=0, k=1.0, w=(12.5, 11.5, 8.5), base=.55, cuff=None, bare=False, bend=4):
    """Bent arm: the forearm rises from the elbow of the arm drawn before to a hand at (x, y)."""
    if side in c.el: ex, ey, ew = c.el[side]; w = (ew, *w[1:])
    else: xs = np.nonzero(c.arms[side][236])[0]; ex, ey = xs.mean() + .5 - side, 256
    m = forearm(c, C, [(ex, ey), ((ex + x) / 2 + side * bend, (ey + y) / 2), (x, y)], w, base, cuff, bare)
    if side in c.el: _elbow(c, m, side, C, base)
    a = math.radians(ang); hand(c, kind, x + math.sin(a) * 1.5, y - 1.5, SK, ang, side, k)
    return m


def _elbow(c, m, side, C, base):
    """Merge a forearm with its upper arm: one outline round both, a crease inside the bend."""
    u = c.arms[side]; ex, ey, ew = c.el[side]; al = u | m
    z = np.hypot(c.X - ex, c.Y - ey) < ew * 1.02
    q = z & al; c.shade(q & ~edge(al), C, np.clip(base + .37 * c.vol(al, 7), 0, .999), .14); c.put(edge(al) & z, C[0])


def crossed(c, C, SK, cuff=None, bare=False, w=None, hk=1.0):
    """Folded arms: the far hand is tucked away, the near one rests on the other arm."""
    A = SK if bare else C; (lx, ly, lw), (rx, ry, rw) = c.el[-1], c.el[1]; w = w or (lw + rw) / 2
    far = c.m(ribbon([(rx, ry), (rx - 26, ry - 2), (121, ry - 14), (lx + 12, ly - 27)], [rw * .84, w * .92, w * .8, w * .7])[0]) & ~c.arms[-1]
    c.blend(shift(far, 0, 3) & c.a & ~far, '#180a24', .34); panel(c, far, A, .50, 7, .6); _elbow(c, far, 1, A, .52 if not bare else .56)
    if not bare: folds(c, far, [[(rx - 14, ry - 12), (rx - 22, ry - 2), (rx - 18, ry + 6)], [(rx - 32, ry - 14), (rx - 40, ry - 6), (rx - 36, ry + 3)]], C[0], C[min(3, len(C) - 1)], 1.3)
    near = c.m(ribbon([(lx, ly), (lx + 26, ly - 1), (121, ly - 10), (rx - 17, ry - 26)], [lw * .84, w * .95, w * .86, w * .66])[0])
    c.blend((shift(near, 1, 3) | shift(near, 0, -2)) & c.a & ~near, '#180a24', .34); panel(c, near, A, .60, 7, .6); _elbow(c, near, -1, A, .58 if not bare else .64)
    x, y = rx - 17, ry - 26
    if not bare:
        folds(c, near, [[(lx + 16, ly - 13), (lx + 24, ly - 2), (lx + 20, ly + 8)], [(lx + 36, ly - 16), (lx + 44, ly - 6), (lx + 40, ly + 5)]], C[0], C[min(4, len(C) - 1)], 1.4)
        cf = c.m(ribbon([(x - 7, y + 2.6), (x - 1, y)], [w * .72, w * .72], 8)[0]); panel(c, cf, cuff if cuff is not None else C, .7, 3, .6)
    K = lambda dx, dy: (x + dx * hk, y + dy * hk)
    f = [c.m(P(K(-3, -8), K(6, -11), (K(12, -7)), K(12, 4), K(4, 9), K(-3, 7)))] + [_fin(c, [K(8, -8.4 + i * 4.6), K(15, -11 + i * 4.9), K(21 - abs(i - 1) * 1.4, -9 + i * 5)], 2.7 * hk) for i in range(4)]
    _skin(c, f, SK)
