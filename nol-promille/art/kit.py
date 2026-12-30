"""Pixel-art kit: smooth outlines -> crisp 1-bit masks -> palette ramps with ordered dithering."""
import math
import numpy as np
import skia
from scipy import ndimage as ndi
from PIL import Image

_b = np.array([[0]])
for _ in range(3):
    _b = np.block([[4 * _b, 4 * _b + 2], [4 * _b + 3, 4 * _b + 1]])
BAYER = (_b + 0.5) / 64 - 0.5  # 8x8, -0.5..0.5


def rgb(h):
    if isinstance(h, str):
        h = h.lstrip('#')
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    return tuple(int(v) for v in h)


def ramp(*hexes):
    return np.array([rgb(h) for h in hexes], np.uint8)


def is_marker(c):
    """Palette slot of the custom hero (see hero.py), coloured at run time."""
    c = rgb(c)
    return c[0] == 250 and c[2] == 3


def mix(a, b, t):
    if is_marker(b): return rgb(b)
    if is_marker(a): return rgb(b)
    a, b = np.array(rgb(a), float), np.array(rgb(b), float)
    return tuple(int(round(v)) for v in a + (b - a) * t)


# ---------- curves ----------
def _tan(p, i, closed):
    n = len(p)
    if len(p[i]) > 2 and p[i][2]:
        return None
    if not closed and i in (0, n - 1):
        return None
    a, b = p[(i - 1) % n], p[(i + 1) % n]
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = math.hypot(dx, dy) or 1
    return dx / l, dy / l


def segs(p, closed=True):
    n = len(p)
    out = []
    for i in range(n if closed else n - 1):
        a, b = p[i], p[(i + 1) % n]
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        ta, tb = _tan(p, i, closed), _tan(p, (i + 1) % n, closed)
        d = ((b[0] - a[0]) / (l or 1), (b[1] - a[1]) / (l or 1))
        ta, tb = ta or d, tb or d
        k = l / 3
        out.append((a[:2], (a[0] + ta[0] * k, a[1] + ta[1] * k), (b[0] - tb[0] * k, b[1] - tb[1] * k), b[:2]))
    return out


# Posture of the figure being dressed: a point warp for everything drawn below the neck (see body.post).
WARP = [None]


def warped(pts):
    f = WARP[0]
    return pts if f is None else [(*f(q[0], q[1]), *q[2:]) for q in pts]


def P(*pts, close=True):
    """Smooth path through points; a third truthy item marks a sharp corner."""
    s = segs(warped(pts), close)
    path = skia.Path()
    path.moveTo(*s[0][0])
    for _, c1, c2, e in s:
        path.cubicTo(*c1, *c2, *e)
    if close:
        path.close()
    return path


def L(*pts):
    """Straight polygon."""
    pts = warped(pts)
    path = skia.Path()
    path.moveTo(*pts[0])
    for q in pts[1:]:
        path.lineTo(*q)
    path.close()
    return path


def ell(cx, cy, rx, ry):
    cx, cy = warped([(cx, cy)])[0]
    p = skia.Path()
    p.addOval(skia.Rect.MakeLTRB(cx - rx, cy - ry, cx + rx, cy + ry))
    return p


def sample(pts, n=60):
    s = segs(pts, False)
    out = []
    per = max(4, n // len(s))
    for k, (a, b, c, d) in enumerate(s):
        for j in range(per + (k == len(s) - 1)):
            t = j / per
            m = 1 - t
            out.append(tuple(m ** 3 * a[i] + 3 * m * m * t * b[i] + 3 * m * t * t * c[i] + t ** 3 * d[i] for i in (0, 1)))
    return np.array(out)


def ribbon(pts, widths, n=60):
    """Tapered brush stroke. widths: list of half-widths spread evenly along the curve. -> (path, spine, hw)"""
    s = sample(pts, n)
    if WARP[0]: s = np.array(warped([tuple(q) for q in s]))
    u = np.linspace(0, 1, len(s))
    hw = np.interp(u, np.linspace(0, 1, len(widths)), widths)
    d = np.gradient(s, axis=0)
    l = np.hypot(d[:, 0], d[:, 1]) + 1e-6
    nx, ny = -d[:, 1] / l, d[:, 0] / l
    A = np.stack([s[:, 0] + nx * hw, s[:, 1] + ny * hw], 1)
    B = np.stack([s[:, 0] - nx * hw, s[:, 1] - ny * hw], 1)[::-1]
    p = skia.Path()
    q = np.concatenate([A, B])
    p.moveTo(*map(float, q[0]))
    for r in q[1:]:
        p.lineTo(*map(float, r))
    p.close()
    return p, s, hw


def shift(m, dx, dy):
    o = np.zeros_like(m)
    h, w = m.shape
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    o[yd, xd] = m[ys, xs]
    return o


def grow(m, n=1, diag=False):
    st = np.ones((3, 3), bool) if diag else None
    return ndi.binary_dilation(m, st, iterations=n)


def shrink(m, n=1):
    return ndi.binary_erosion(m, iterations=n, border_value=1)


def edge(m):
    return m & ~shrink(m)


def noise1(seed, n=64):
    r = np.random.RandomState(seed)
    v = r.rand(n + 1)

    def f(x):
        x = np.asarray(x) % n
        i = x.astype(int)
        t = x - i
        t = t * t * (3 - 2 * t)
        return v[i] * (1 - t) + v[(i + 1) % n] * t
    return f


def noise2(seed, w, h, cell):
    r = np.random.RandomState(seed)
    gh, gw = int(h / cell) + 3, int(w / cell) + 3
    g = r.rand(gh, gw)
    y, x = np.mgrid[0:h, 0:w] / cell
    yi, xi = y.astype(int), x.astype(int)
    ty, tx = y - yi, x - xi
    ty, tx = ty * ty * (3 - 2 * ty), tx * tx * (3 - 2 * tx)
    return (g[yi, xi] * (1 - tx) + g[yi, xi + 1] * tx) * (1 - ty) + (g[yi + 1, xi] * (1 - tx) + g[yi + 1, xi + 1] * tx) * ty


def fbm(seed, w, h, cell, oct=4):
    o, a, t = np.zeros((h, w)), 1.0, 0
    for i in range(oct):
        o += a * noise2(seed + i, w, h, max(1.01, cell / 2 ** i))
        t += a
        a *= .5
    return o / t


class Cv:
    def __init__(s, w, h, bg=None):
        s.w, s.h = w, h
        s.rgb = np.zeros((h, w, 3), np.uint8)
        s.a = np.zeros((h, w), bool)
        if bg is not None:
            s.rgb[:] = rgb(bg)
            s.a[:] = True
        s.Y, s.X = np.mgrid[0:h, 0:w]
        s.Y, s.X = s.Y + .5, s.X + .5
        s.X0, s.Y0, s.M = s.X, s.Y, None
        s.brows = []
        s.B = np.tile(BAYER, (h // 8 + 1, w // 8 + 1))[:h, :w]

    # --- pose: rotate/move whatever is drawn next (heads tilt with the mood)
    def pose(s, rot=0, dx=0, dy=0, px=121, py=118):
        WARP[0] = None
        a = math.radians(rot)
        co, si = math.cos(a), math.sin(a)
        s.M = (co, -si, px + dx - co * px + si * py, si, co, py + dy - si * px - co * py)
        A, B, C, D, E, F = s.M
        ux, uy = s.X0 - C, s.Y0 - F
        s.X, s.Y = A * ux + D * uy, B * ux + E * uy
        return s

    def unpose(s):
        s.M, s.X, s.Y = None, s.X0, s.Y0

    def tp(s, x, y):
        if not s.M:
            return x, y
        A, B, C, D, E, F = s.M
        return A * x + B * y + C, D * x + E * y + F

    # --- masks
    def cover(s, path, stroke=0):
        arr = np.zeros((s.h, s.w, 4), np.uint8)
        c = skia.Canvas(arr)
        pt = skia.Paint(AntiAlias=True, Color=skia.ColorWHITE)
        if stroke:
            pt.setStyle(skia.Paint.kStroke_Style)
            pt.setStrokeWidth(stroke)
            pt.setStrokeCap(skia.Paint.kRound_Cap)
            pt.setStrokeJoin(skia.Paint.kRound_Join)
        if s.M:
            c.concat(skia.Matrix.MakeAll(*s.M, 0, 0, 1))
        c.drawPath(path, pt)
        return arr[..., 3] / 255.

    def m(s, path, thr=.5):
        return s.cover(path) >= thr

    def ln(s, *pts, w=1.0, thr=.42, close=False):
        return s.cover(P(*pts, close=close), w) >= thr

    def seg(s, *pts):
        """Bresenham polyline mask, single-pixel."""
        o = np.zeros((s.h, s.w), bool)
        pts = [tuple(map(round, q)) for q in warped(pts)] if WARP[0] else pts
        if s.M:
            pts = [tuple(v - .5 for v in s.tp(x + .5, y + .5)) for x, y in pts]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
            for i in range(n + 1):
                x, y = int(math.floor(x0 + (x1 - x0) * i / n + .5)), int(math.floor(y0 + (y1 - y0) * i / n + .5))
                if 0 <= x < s.w and 0 <= y < s.h:
                    o[y, x] = True
        return o

    def rect(s, x, y, w, h):
        o = np.zeros((s.h, s.w), bool)
        if WARP[0]:
            cx, cy = warped([(x + w / 2, y + h / 2)])[0]; x, y = round(cx - w / 2), round(cy - h / 2)
        if s.M:
            cx, cy = s.tp(x + w / 2, y + h / 2)
            x, y = round(cx - w / 2), round(cy - h / 2)
        o[max(0, int(y)):max(0, int(y + h)), max(0, int(x)):max(0, int(x + w))] = True
        return o

    # --- painting
    def put(s, mask, color, clip=None):
        if clip is not None:
            mask = mask & clip
        s.rgb[mask] = rgb(color)
        s.a |= mask

    def stamp(s, y, x, col):
        s.rgb[y, x] = col; s.a[y, x] = True

    def shade(s, mask, rmp, tone, dith=.0, clip=None):
        if clip is not None:
            mask = mask & clip
        n = len(rmp)
        t = np.broadcast_to(np.asarray(tone, float), mask.shape)
        i = np.clip(np.floor(t * n + s.B * dith * 1.0), 0, n - 1).astype(int)
        s.rgb[mask] = rmp[i[mask]]
        s.a |= mask

    def blend(s, mask, color, k, dith=0):
        if not mask.any():
            return
        k = np.broadcast_to(np.asarray(k, float), mask.shape)
        if dith:
            k = np.floor(k * dith + s.B + .5) / dith
        c = np.array(rgb(color), float)
        q = s.rgb.astype(float)
        q += (c - q) * np.clip(k, 0, 1)[..., None]
        s.rgb[mask] = np.clip(q + .5, 0, 255).astype(np.uint8)[mask]

    def add(s, mask, color, k):
        k = np.broadcast_to(np.asarray(k, float), mask.shape)
        q = s.rgb.astype(float) + np.array(rgb(color), float) * np.clip(k, 0, 1)[..., None]
        s.rgb[mask] = np.clip(q, 0, 255).astype(np.uint8)[mask]

    def paste(s, o, x=0, y=0):
        h, w = o.h, o.w
        x0, y0, x1, y1 = max(0, x), max(0, y), min(s.w, x + w), min(s.h, y + h)
        if x1 <= x0 or y1 <= y0:
            return
        a = o.a[y0 - y:y1 - y, x0 - x:x1 - x]
        s.rgb[y0:y1, x0:x1][a] = o.rgb[y0 - y:y1 - y, x0 - x:x1 - x][a]
        s.a[y0:y1, x0:x1] |= a

    # --- volume
    def vol(s, mask, r=6, light=(-.6, -.8), k=1.0):
        """Fake normal from a blurred mask; returns about -1..1 (lit positive)."""
        h = ndi.gaussian_filter(mask.astype(float), r)
        gy, gx = np.gradient(h)
        g = (gx * light[0] + gy * light[1]) * -r * 2.2
        return np.clip(g * k, -1, 1)

    # --- hair / cloth strands
    def strand(s, pts, widths, n=70):
        if s.M:
            pts = [(*s.tp(q[0], q[1]), *q[2:]) for q in pts]
        path, sp, hw = ribbon(pts, widths, n)
        keep, s.M = s.M, None
        mask = s.cover(path) >= .5
        s.M = keep
        ys, xs = np.nonzero(mask)
        U, V = np.zeros(mask.shape), np.zeros(mask.shape)
        if len(xs):
            d = np.gradient(sp, axis=0)
            l = np.hypot(d[:, 0], d[:, 1]) + 1e-6
            nx, ny = -d[:, 1] / l, d[:, 0] / l
            dx = xs[:, None] + .5 - sp[None, :, 0]
            dy = ys[:, None] + .5 - sp[None, :, 1]
            i = (dx * dx + dy * dy).argmin(1)
            r = np.arange(len(xs))
            U[ys, xs] = i / (len(sp) - 1)
            V[ys, xs] = np.clip((dx[r, i] * nx[i] + dy[r, i] * ny[i]) / np.maximum(hw[i], .8), -1, 1)
        return mask, U, V

    def img(s):
        o = np.dstack([s.rgb, s.a.astype(np.uint8) * 255])
        o[~s.a] = 0
        return Image.fromarray(o, 'RGBA')

    def copy(s):
        o = Cv.__new__(Cv)
        o.__dict__ = {k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in s.__dict__.items()}
        return o


def show(img, scale, path, bg=(58, 38, 72)):
    b = Image.new('RGBA', img.size, bg + (255,))
    b.alpha_composite(img)
    b.convert('RGB').resize((img.width * scale, img.height * scale), 0).save(path)
