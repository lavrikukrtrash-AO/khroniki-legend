"""Renders everything into ../assets: atlases (lossless WebP) + atlas.json.

python3 build_art.py            everything
python3 build_art.py iskra gfx  only these: a character, `hero`, `gfx`, `scenes` or `fonts`
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
from chars2 import *
import chars
from chars import FACE, CAST
import hero
import items, scenes
from items import ING, glass, ice, garnish, tool
from fontTools.ttLib import TTFont
from PIL import ImageFont, ImageDraw

OUT = '../assets/'
os.makedirs(OUT, exist_ok=True)


def save(im, name):
    a = np.array(im.convert('RGBA')); a[a[..., 3] == 0] = 0
    Image.fromarray(a).save(OUT + name + '.webp', lossless=True, quality=100, method=6, exact=True)
    return os.path.getsize(OUT + name + '.webp')


def pack(imgs, width=512):
    """Shelf packing. -> (atlas, {name: [x, y, w, h]})"""
    x = y = sh = 0
    pos = {}
    for n in sorted(imgs, key=lambda n: -imgs[n].height):
        w, h = imgs[n].size
        if x + w > width: x, y, sh = 0, y + sh, 0
        pos[n] = [x, y, w, h]; x += w; sh = max(sh, h)
    o = Image.new('RGBA', (width, y + sh))
    for n, (px, py, _, _) in pos.items(): o.paste(imgs[n], (px, py))
    return o, pos


def bbox(m):
    ys, xs = np.nonzero(m)
    return (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1) if len(xs) else None


def char(n):
    """One guest: the plain body plus patches for every mood, sober and at three stages of drink."""
    im, meta, seen = {}, {}, {}
    A = lambda c: np.dstack([c.rgb * c.a[..., None], c.a * 255]).astype(np.uint8)
    def add(key, a, b):
        cut = a[b[1]:b[3], b[0]:b[2]]; k = (cut.shape, cut.tobytes())
        if k not in seen: seen[k] = key; im[key] = Image.fromarray(cut)
        return [seen[k], b[0], b[1]]
    chars.DR[0] = 0; base = A(CAST[n]('norm')); im['body'] = Image.fromarray(base)
    for dr in range(4):
        chars.DR[0] = dr
        for x in FACE[n]:
            f = A(CAST[n](x)); d = {}; b = bbox((f != base).any(-1))
            if b: d['f'] = add(f'{x}{dr}', f, b)
            for tag, kw in (('m1', dict(op=1)), ('m2', dict(op=2)), ('bl', dict(blink=True))):
                g = A(CAST[n](x, **kw)); b = bbox((g != f).any(-1))
                if b: d[tag] = add(f'{x}{dr}.{tag}', g, b)
            meta[f'{x}{dr}'] = d
    at, pos = pack(im, 1024)
    return n, dict(pos=pos, face=meta), save(at, 'c_' + n)


def hero_atlas():
    im, meta, seen = {}, {}, {}
    for k, i in hero.layers().items():
        a = np.array(i); b = bbox(a[..., 3] > 0)
        if not b: continue
        cut = a[b[1]:b[3], b[0]:b[2]]; q = (cut.shape, cut.tobytes())
        if q not in seen: seen[q] = k; im[k] = Image.fromarray(cut)
        meta[k] = [seen[q], b[0], b[1]]
    at, pos = pack(im, 1024)
    return dict(pos={k: v for k, v in pos.items()}, at=meta, looks=[q['s'] for q in hero.LOOK], ex=list(hero.EX)), save(at, 'hero')


EXTRA = '«»—–…№‰°·•×→←↑↓✓½'


GLYPHS = {   # signs the fonts lack, drawn by hand on the baseline
    '♪': ['..##.', '..#.#', '..#.#', '..#..', '..#..', '###..', '###..'],
    '♥': ['.#.#.', '#####', '#####', '.###.', '..#..'],
    '♡': ['.#.#.', '#.#.#', '#...#', '.#.#.', '..#..'],
    '‰': ['##...#......', '##..#.......', '...#........', '..#..##..##.', '.#...##..##.'],
    '→': ['..#..', '...#.', '#####', '...#.', '..#..'],
    '✓': ['.....#', '....#.', '#..#..', '.##...', '.#....'],
}


def font(fam, size, only=None):
    fs = []
    for s in ('latin', 'cyrillic'):
        p = f'../fonts/{fam}-{s}.ttf'; fs.append((ImageFont.truetype(p, size), set(TTFont(p).getBestCmap())))
    chars = [chr(i) for i in range(32, 127)] + [chr(i) for i in range(0x410, 0x450)] + list('Ёё') + list(EXTRA)
    H_ = size + 6; base = size + 1
    gl, x = {}, 0
    cells = []
    for ch in chars:
        f = next((f for f, c in fs if ord(ch) in c), None)
        if not f: continue
        adv = int(round(f.getlength(ch))); im = Image.new('L', (adv + 4, H_), 0); d = ImageDraw.Draw(im); d.fontmode = '1'; d.text((1, base), ch, 255, font=f, anchor='ls')
        cells.append(im); gl[ch] = [x, adv]; x += adv + 4
    for ch, r in GLYPHS.items():
        im = icon(r); adv = im.width + 1; b = Image.new('L', (adv + 4, H_), 0); b.paste(im.getchannel('A'), (1, base - im.height - (1 if ch == '→' else 0))); cells.append(b); gl[ch] = [x, adv]; x += adv + 4
    rows, W_ = [[]], 512; cx = 0
    o = Image.new('L', (W_, H_ * (x // (W_ - 24) + 2)), 0); y = cx = 0
    for ch, im in zip(gl, cells):
        if cx + im.width > W_: cx = 0; y += H_
        o.paste(im, (cx, y)); gl[ch] = [cx, y, gl[ch][1]]; cx += im.width
    o = o.crop((0, 0, W_, y + H_)); a = np.array(o)
    return Image.fromarray(np.dstack([a * 0 + 255, a * 0 + 255, a * 0 + 255, a])), dict(h=H_, base=base, g=gl)


ICONS = {
    'note': ['....####.', '....#..#.', '....####.', '....#..#.', '....#..#.', '.##.#.##.', '######.##', '.##...##.'],
    'gear': ['...##...', '.#.##.#.', '..####..', '###..###', '###..###', '..####..', '.#.##.#.', '...##...'],
    'book': ['.#######.', '##.....#.', '##.###.#.', '##.....#.', '##.###.#.', '##.....#.', '########.', '.#.....#.', '..#####..'],
    'bell': ['....#....', '..#####..', '.#######.', '.#######.', '#########', '.........', '#########'],
    'sink': ['..#......', '.#.#.....', '#####.#..', '#####..#.', '#####....', '.###...#.', '.........', '#.#.#.#.#', '.#.#.#.#.'],
    'ice': ['.#######.', '#.....#.#', '#.....#.#', '#######.#', '#.....#.#', '#.#...#.#', '#..#..##.', '#######..'],
    'undo': ['...#.....', '..##.....', '.######..', '..##...#.', '...#....#', '........#', '.......#.', '..#####..'],
    'phone': ['.#####.', '#.....#', '#.###.#', '#.###.#', '#.###.#', '#.....#', '#..#..#', '.#####.'],
    'bed': ['#........', '#........', '#.##.....', '########.', '#########', '#########', '#.......#', '#.......#'],
    'cart': ['##.......', '.#.......', '.########', '.#######.', '.######..', '.######..', '.........', '..#...#..'],
    'star': ['....#....', '....#....', '...###...', '#########', '..#####..', '...###...', '..##.##..', '.##...##.'],
    'coin': ['..####..', '.#....#.', '#..#.#.#', '#..##..#', '#..#.#.#', '#..#.#.#', '.#....#.', '..####..'],
    'leaf': ['......##', '...#####', '..####.#', '.####.##', '.###.##.', '.##.###.', '##.###..', '#..#....'],
    'back': ['...#....', '..##....', '.#######', '########', '.#######', '..##....', '...#....'],
    'next': ['#######', '.#####.', '..###..', '...#...'],
    'heart': ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
    'drop': ['...#...', '...#...', '..###..', '..###..', '.#####.', '.#.###.', '.#..##.', '..###..'],
    'full': ['###..###', '#......#', '#......#', '........', '........', '#......#', '#......#', '###..###'],
    'save': ['#######.', '##...###', '##...###', '########', '#......#', '#.####.#', '#......#', '########'],
}


def icon(rows):
    w, h = max(map(len, rows)), len(rows); a = np.zeros((h, w, 4), np.uint8)
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == '#': a[y, x] = 255
    return Image.fromarray(a)


def gfx():
    g = {}
    for n, f in ING.items(): g['i.' + n] = f().img()
    for k in ('rocks', 'high', 'coupe', 'martini', 'wine', 'flute', 'hurr', 'mug'):
        for t, s in (('', 1.0), ('s', .5)):
            b, f, m = glass(k, s)
            if m is None: g[f'g.{k}{t}.b'] = b.img()
            else: g[f'g.{k}{t}.b'], g[f'g.{k}{t}.f'], g[f'g.{k}{t}.m'] = b, f, m
    for i in range(3): g[f'ice{i}'] = ice(1, i); g[f'ices{i}'] = ice(.5, i)
    for k in ('orange', 'lime', 'lemon', 'twist', 'otwist', 'cherry', 'olive', 'mint', 'beans', 'celery', 'pineapple', 'salt', 'none'):
        g['d.' + k] = garnish(k).img(); g[f'd.{k}s'] = garnish(k, .5).img()
    for k in ('shaker', 'mixglass', 'blender', 'muddler'): g['t.' + k] = tool(k).img()
    for i in range(6): g[f'tree{i}'] = scenes.lemon_tree(i).img()
    for k, r in ICONS.items(): g['u.' + k] = icon(r)
    g['mat'] = scenes.bar_mat().img()
    g['logo1'], g['logo0'] = scenes.logo()
    at, pos = pack(g, 1024); return pos, save(at, 'gfx')


SCN = dict(counter=lambda: scenes.counter().img(), counterw=lambda: scenes.counter(640, 60).img(), city=lambda: scenes.city(360, 140, 3).img(), back=lambda: scenes.backbar().img(),
           street=lambda: scenes.street().img(), flat=lambda: scenes.flat().img(), roof=lambda: scenes.roof().img(), port=lambda: scenes.port().img(), city2=lambda: scenes.city(230, 150, 40, tower=(60, 50, 1)).img())


def scene(k):
    if k == 'room':
        room, off = scenes.bar_room(); return k, save(room.img(), 'room') + save(off.img().crop((268, 32, 396, 112)), 'sign0')
    return k, save(SCN[k](), k)


def job(t):
    k, n = t
    return (k, n, *{'char': lambda: char(n)[1:], 'hero': hero_atlas, 'gfx': gfx, 'scene': lambda: (None, scene(n)[1])}[k]())


if __name__ == '__main__':
    want = sys.argv[1:]; J = dict(chars={}, fonts={}, gfx={}, hero={})
    if want and os.path.exists(OUT + 'atlas.json'): J.update(json.load(open(OUT + 'atlas.json')))
    cast = [n for n in CAST if n != 'yana']      # Yana is the hero's default look now
    jobs = [('char', n) for n in cast if not want or n in want] + [('hero', '')] * (not want or 'hero' in want) + [('gfx', '')] * (not want or 'gfx' in want) + [('scene', k) for k in ('room', *SCN) if not want or 'scenes' in want]
    with ProcessPoolExecutor() as ex:
        for k, n, m, sz in ex.map(job, jobs):
            print(k, n, sz // 1024, 'KB', flush=True)
            if k == 'char': J['chars'][n] = m
            elif k in ('hero', 'gfx'): J[k] = m
    if not want or 'fonts' in want:
        for k, fam, sz in (('t', 'ark-pixel-12px-prop-latin', 12), ('s', 'ark-pixel-10px-prop-latin', 10), ('x', 'tiny5', 8), ('h', 'press-start-2p', 8)):
            im, m = font(fam, sz); J['fonts'][k] = m; print('font', k, save(im, 'f_' + k), 'missing', [c for c in EXTRA if c not in m['g']])
    json.dump(J, open(OUT + 'atlas.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('total', sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, 'KB')
