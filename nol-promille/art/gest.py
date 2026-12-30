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
    with frame(c, x, y, ang, flip, k):
        palm = c.m(P((-6, 1, 1), (-9.6, -8), (-9.4, -18), (-3, -21), (5, -20.6), (9.4, -17), (9.4, -8), (6, 1, 1)))
        if kind == 'v':
            f = [_fin(c, [(-4.6, -16), (-7, -27), (-9.4, -38)]), _fin(c, [(1, -17), (3, -29), (5.4, -40)]), palm,
                 _fin(c, [(5.4, -20), (6.6, -15), (3.6, -12)], 2.9), _fin(c, [(8.8, -17), (9.4, -12), (6.6, -9.6)], 2.5), _fin(c, [(-9, -7), (-5, -13), (2, -14.4)], 2.8)]
            return _skin(c, f, SK, ((-9.2, -38), (5.2, -40)))
        if kind == 'fist':   # seen from the back, knuckles up
            f = [palm] + [_fin(c, [(-7.4 + i * 4.9, -17), (-7.2 + i * 4.9, -21), (-6.8 + i * 4.8, -14)], 2.8) for i in range(4)] + [_fin(c, [(-9.4, -5), (-11, -11), (-6, -14)], 2.9)]
            return _skin(c, f, SK)
        if kind == 'point':
            f = [_fin(c, [(-5, -16), (-6, -27), (-6.4, -39)]), palm] + [_fin(c, [(-.4 + i * 4.4, -18), (.2 + i * 4.4, -21), (.4 + i * 4.2, -13)], 2.6) for i in range(3)] + [_fin(c, [(-9, -6), (-8, -13), (-1, -14.6)], 2.8)]
            return _skin(c, f, SK, ((-6.3, -39),))
        if kind == 'open':
            f = [_fin(c, [(-9, -5), (-14.4, -13), (-15.4, -22)], 2.9)] + [_fin(c, [(-6.8 + i * 4.7, -17), (-8.4 + i * 5.2, -28 - (1, 2.4, 1.4, -2)[i]), (-9 + i * 5.6, -36 - (1, 3.4, 1.6, -4)[i])], 2.6) for i in range(4)] + [palm]
            return _skin(c, f, SK)
        if kind == 'soft':   # loosely curled, under a chin or on a cheek
            f = [palm] + [_fin(c, [(6.2 - i * 4.4, -17), (5 - i * 4.8, -27 + i * 1.2), (0 - i * 4.6, -31 + i * 2.4)], 2.6) for i in range(4)] + [_fin(c, [(8, -6), (11, -14), (9.6, -22)], 2.7)]
            return _skin(c, f, SK)
        if kind == 'thumb':
            f = [_fin(c, [(-6, -15), (-8.4, -25), (-8, -33)], 3.1), palm] + [_fin(c, [(8.4, -17 + i * 4.8), (0, -18 + i * 4.9), (-5, -16.6 + i * 4.8)], 2.7) for i in range(4)]
            return _skin(c, f, SK)


def forearm(c, C, pts, w=(12, 11, 8.5), base=.56, cuff=None, bare=False):
    """A sleeve from the elbow to the wrist; pts run elbow -> wrist."""
    m = c.m(ribbon(pts, list(w))[0]); panel(c, m, C, base, 6, .7)
    if not bare:
        a = np.array(pts[0], float); b = np.array(pts[-1], float); d = (b - a) / np.hypot(*(b - a)); n_ = np.array([-d[1], d[0]])
        folds(c, m, [[tuple(a + d * t + n_ * s * w[0]), tuple(a + d * (t + 6) + n_ * s * w[0] * .2), tuple(a + d * (t + 3) - n_ * s * w[0] * .5)] for t, s in ((12, 1), (26, -1), (40, 1))], C[0], C[min(4, len(C) - 1)], 1.3)
        q = b - d * 5; cf = c.m(ribbon([tuple(q), tuple(b + d)], [w[-1] + 1.4, w[-1] + 1.6], 8)[0]); panel(c, cf, cuff if cuff is not None else C, base + .12, 3, .6)
    return m


def crossed(c, C, SK, y=184, k=1.0, cuff=None, bare=False, w=12.5):
    """Folded arms, one hand resting on the other arm."""
    X = lambda v: 121.5 + (v - 121.5) * k
    A = SK if bare else C
    far = c.m(ribbon([(X(186), y + 26), (X(168), y + 6), (X(130), y + 3), (X(92), y - 6)], [w, w + 1, w - 1, w - 4])[0]); panel(c, far, A, .50, 7, .7)
    if not bare: folds(c, far, [[(X(172), y - 4), (X(162), y + 4), (X(166), y + 12)], [(X(150), y - 6), (X(142), y + 2), (X(146), y + 10)]], C[0], C[min(3, len(C) - 1)], 1.3)
    near = c.m(ribbon([(X(56), y + 28), (X(74), y + 9), (X(112), y + 7), (X(150), y - 3)], [w, w + 1.5, w - .5, w - 3.4])[0]); c.put(shift(near, 1, -3) & far & ~near, A[1]); panel(c, near, A, .62, 7, .7)
    if not bare:
        folds(c, near, [[(X(78), y - 3), (X(84), y + 6), (X(80), y + 14)], [(X(100), y - 4), (X(108), y + 5), (X(104), y + 14)]], C[0], C[min(4, len(C) - 1)], 1.4)
        cf = c.m(ribbon([(X(146), y - 1.4), (X(153), y - 3.6)], [w - 1.8, w - 1.8], 8)[0]); panel(c, cf, cuff if cuff is not None else C, .7, 3, .6)
    # the hand on the biceps
    hx, hy = X(156), y - 4
    f = [c.m(P((hx - 5, hy - 8), (hx + 6, hy - 10), (hx + 12, hy - 4), (hx + 11, hy + 6), (hx + 2, hy + 9), (hx - 5, hy + 7)))] + [_fin(c, [(hx + 7, hy - 7 + i * 4.6), (hx + 14, hy - 8.4 + i * 4.8), (hx + 20 - abs(i - 1) * 1.4, hy - 6.4 + i * 4.8)], 2.6) for i in range(4)]
    _skin(c, f, SK)
