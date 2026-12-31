"""The cast. Every function returns a painted Cv for (expression, mouth openness, blink)."""
import sys
from body import *
from gest import *

BLK = ramp('#120c1e', '#1e1630', '#2e2444', '#43365e', '#5e4f80')
GRY = ramp('#1c1830', '#3a3658', '#666488', '#9c9cbc', '#d8dcec')
WHT = ramp('#3a2c56', '#7a6a9c', '#b3a6cc', '#dcd4e8', '#f7f3fb')


# ---------------------------------------------------------------- mimicry
# Everyone has their own faces: Iskra is all teeth and tilts, Teta moves her ears and has to learn
# a smile, Grach barely lifts his lids, Yuno switches the stage on and off, Krein hides behind glass,
# Savva talks with his lens, Tamara with her cap.
FACE = dict(
    iskra=dict(
        norm=dict(m='smirkR', rot=-2, R=dict(by=1.4), L=dict(tilt=.12)),
        grin=dict(m='fang', lid=.9, low=.12, rot=-5, dx=-1, by=.6, R=dict(by=2.4, tilt=-.2)),
        laugh=dict(m='laugh', lid='sq', rot=6, dy=1, by=1.6, blush=1, tilt=-.2),
        pout=dict(m='pout', lid=.78, look=-.22, tilt=.45, by=-.4, rot=5, dx=1, blush=1),
        angry=dict(m='grit', lid=.9, tilt=1.05, by=-1.6, dy=2, rot=-3, iris=.9),
        shy=dict(m='wavy', lid=.74, look=-.24, lookd=.12, tilt=-.55, by=.6, blush=2, rot=7, dy=2),
        sad=dict(m='frown', lid=.66, lookd=.16, tilt=-.95, by=.8, rot=5, dy=3),
        wow=dict(m='o', lid=1.18, spark=1, by=3.0, tilt=-.2, dy=-2),
        sly=dict(m='cat', lid=.62, low=.1, look=.16, rot=-6, tilt=.3, R=dict(by=2.0, tilt=-.1))),
    teta=dict(
        norm=dict(m='flat', mw=.8, curve=.3),
        scan=dict(m='flat', mw=.6, lid=.86, curve=.2, tilt=.25, ears=5, iris=.95),
        tilt=dict(m='flat', mw=.55, lid=1.04, by=1.2, rot=10, dx=2, ears=8, curve=.5),
        smile=dict(m='smirkL', mw=.9, lid=.92, rot=3, ears=3, L=dict(by=1.6), R=dict(by=-.3, tilt=.2), curve=.5),
        joy=dict(m='smile', lid='arc', rot=-6, blush=1, by=1.6, ears=14),
        sad=dict(m='press', mw=.8, lid=.58, lookd=.15, tilt=-.75, rot=-4, dy=3, ears=-20, dim=1),
        wonder=dict(m='o', mw=.8, lid=1.2, iris=1.14, spark=1, by=2.2, dy=-1, ears=18),
        glitch=dict(m='wavy', mw=.9, lid=1.05, iris=.6, rot=-7, ears=-8, L=dict(lid='shut'), R=dict(by=2.4))),
    grach=dict(
        norm=dict(m='flat', lid=.60, tilt=-.12, rot=2, dy=1),
        sigh=dict(m='sigh', lid='shut', tilt=-.45, by=1.2, rot=5, dy=4),
        smirk=dict(m='smirkL', lid=.62, low=.1, rot=-3, L=dict(by=.2), R=dict(by=1.9, tilt=-.2)),
        stern=dict(m='press', lid=.62, tilt=1.15, by=-1.6, dy=3, shade=1),
        sad=dict(m='frown', lid=.48, lookd=.2, tilt=-.8, by=.3, rot=-6, dy=5),
        laugh=dict(m='grin', lid='arc', low=.2, tilt=-.35, by=1.3, rot=-5),
        shock=dict(m='o', lid=1.3, iris=.72, by=3.2, tilt=-.3, dy=-2)),
    yuno=dict(
        norm=dict(m='smile', mw=.85, lid=.9, rot=2),
        stage=dict(m='grin', lid=1.04, spark=1, blush=1, rot=-8, dx=-2, by=1.6, R=dict(lid='arc')),
        tired=dict(m='flat', lid=.48, lookd=.1, tilt=-.4, rot=4, dy=4, by=-.3),
        warm=dict(m='smile', mw=.75, lid=.76, low=.2, tilt=-.35, by=.6, blush=1, rot=6, dy=1),
        cry=dict(m='wavy', lid=.72, tilt=-1.15, by=1.4, rot=5, dy=3, blush=1),
        shades=dict(m='smirkR', mw=.9, by=1.4, rot=-4, R=dict(by=2.8)),
        fury=dict(m='press', lid=.62, tilt=1.2, by=-1.2, rot=-2, dy=2, iris=.85)),
    krein=dict(
        norm=dict(m='thin', mw=.75, lid=.70, curve=.5),
        smile=dict(m='thin', mw=1.2, lid=.62, rot=4, curve=.5, R=dict(by=1.0)),
        glare=dict(m='press', mw=.8, lid=.6, tilt=.6, by=-.6, dy=3),
        contempt=dict(m='smirkL', mw=.75, lid=.46, rot=-4, dy=-2, L=dict(tilt=.4), R=dict(by=2.6, tilt=-.1)),
        crack=dict(m='grit', mw=.9, lid=1.18, iris=.74, tilt=-.5, by=1.6, rot=-3, dy=1),
        human=dict(m='smile', mw=.62, lid=.66, tilt=-.65, by=.4, rot=6, dy=3)),
    savva=dict(
        norm=dict(m='smile', mw=.7, lid=.84, rot=-1),
        laugh=dict(m='laugh', mw=.95, lid='arc', low=.2, rot=-6, dy=-1, by=2.2, tilt=-.2),
        squint=dict(m='smirkR', mw=.8, lid=.40, tilt=.5, by=-.6, rot=5, dx=2, dy=2),
        serious=dict(m='press', mw=.9, lid=.66, tilt=1.0, by=-1.6, dy=2),
        sad=dict(m='frown', mw=.8, lid=.56, lookd=.16, tilt=-.85, by=.4, rot=5, dy=5),
        wow=dict(m='o', lid=1.22, by=3.4, dy=-2, iris=.85),
        warm=dict(m='smile', mw=.95, lid=.68, low=.18, tilt=-.35, rot=4, by=.6)),
    tamara=dict(
        norm=dict(m='smirkR', mw=.85, lid=.80, R=dict(by=1.6), rot=-1),
        laugh=dict(m='laugh', mw=1.05, lid='arc', low=.2, rot=-8, dx=-1, dy=-1, by=1.0, tilt=-.2),
        stern=dict(m='press', lid=.62, tilt=.95, by=-1.0, dy=2, cap=6),
        soft=dict(m='smile', mw=.85, lid=.66, low=.16, tilt=-.35, rot=5, dy=1),
        worry=dict(m='press', mw=.85, lid=.76, look=.24, tilt=-.7, by=.4, rot=-4, dy=2),
        wink=dict(m='grin', mw=.85, lid=.9, rot=6, cap=-2, L=dict(lid='arc'), R=dict(by=1.8))),
    yana=dict(
        norm=dict(m='flat', mw=.8, lid=.70, tilt=-.08),
        smile=dict(m='smirkL', lid=.74, low=.08, rot=4, L=dict(by=1.0)),
        warm=dict(m='smile', lid=.78, low=.2, tilt=-.35, rot=-4, blush=1),
        dead=dict(m='press', mw=.7, lid=.42, rot=2, curve=.2),
        wow=dict(m='o', lid=1.14, by=2.4, iris=.9, dy=-1),
        sad=dict(m='frown', lid=.58, lookd=.14, tilt=-.85, rot=5, dy=3),
        sharp=dict(m='press', lid=.72, tilt=.9, by=-1.0, dy=1),
        laugh=dict(m='grin', lid='arc', rot=-6, by=1.2, blush=1)),
)


# ---------------------------------------------------------------- drunkenness, 1..3
# Shared drift (heavier lids, flushed cheeks, looser head) plus what the drink does to each of them.
DR = [0]
TIPSY = dict(
    iskra=[dict(m={'flat': 'fang', 'smirkR': 'fang'}, by=.6), dict(m={'smirkR': 'laugh', 'cat': 'fang', 'fang': 'laugh'}, rot=-5, R=dict(by=2.6)), dict(swirl=1, rot=9, m={'smirkR': 'wavy', 'fang': 'wavy', 'cat': 'wavy'})],
    teta=[dict(earL=-8), dict(earL=-26, earR=10, rot=6, m={'flat': 'smirkL'}), dict(earL=-40, earR=-30, rot=-12, swirl=1, m={'flat': 'wavy', 'smirkL': 'cat'})],
    grach=[dict(m={'flat': 'smirkL'}), dict(m={'flat': 'smile', 'press': 'smirkL'}, rot=-6, tilt=-.4), dict(m={'flat': 'sigh', 'smirkL': 'smile'}, rot=-13, dy=5, L=dict(lid='shut'))],
    yuno=[dict(m={'flat': 'smile'}), dict(m={'smile': 'grin', 'flat': 'pout'}, rot=8, tilt=-.3, askew=1), dict(m={'smile': 'cat', 'flat': 'wavy'}, rot=14, dy=4, askew=2, tears=1)],
    krein=[dict(), dict(loose=1, askew=5, m={'thin': 'smile'}, by=.8), dict(loose=1, askew=11, m={'thin': 'wavy', 'press': 'wavy'}, rot=9, L=dict(by=3.0))],
    savva=[dict(m={'smile': 'grin'}), dict(m={'smile': 'laugh', 'press': 'frown'}, rot=-6, lens='warm'), dict(rot=-11, dy=4, lens='wow', L=dict(lid='shut'))],
    tamara=[dict(caprot=3), dict(caprot=8, m={'smirkR': 'grin', 'smile': 'grin'}, rot=-4), dict(caprot=15, rot=7, m={'smirkR': 'laugh', 'press': 'wavy'}, L=dict(lid='shut'))],
    marko=[dict(rot=-3), dict(rot=-8, m={'smile': 'grin', 'smirkL': 'grin'}), dict(rot=-14, dy=4, m={'smile': 'laugh', 'grin': 'laugh'}, L=dict(lid='shut'))],
    gvozd=[dict(m={'sneerR': 'smirkR'}, tilt=-.2), dict(m={'sneerR': 'smile', 'press': 'wavy'}, tilt=-.7, rot=5), dict(m={'sneerR': 'wavy', 'press': 'wavy', 'smirkR': 'wavy'}, tilt=-1.0, tears=1, rot=10, dy=4)],
    ada=[dict(R=dict(by=2.0)), dict(m={'thin': 'smile', 'smirkL': 'smile'}, loose=1, rot=5), dict(loose=1, rot=11, dy=3, m={'thin': 'laugh', 'smile': 'laugh', 'smirkL': 'laugh'})],
    boris=[dict(rot=-1), dict(rot=-3), dict(rot=5)],
    yana=[{}, {}, {}],
)


def mood(who, ex):
    e = {k: (dict(v) if isinstance(v, dict) else v) for k, v in expr(FACE[who], ex).items()}
    d = DR[0]
    e['dr'] = d
    if not d:
        return e
    num = lambda v: isinstance(v, (int, float))
    e['blush'] = min(2.2, e['blush'] + (.45, 1.0, 1.6)[d - 1])
    if num(e['lid']):
        e['lid'] *= (.93, .78, .60)[d - 1]
    e['low'] = e.get('low', 0) + (.03, .08, .10)[d - 1]
    e['rot'] *= 1 + .15 * d
    if d >= 2:
        e.setdefault('L', {}); e.setdefault('R', {})
        g = e.get('look', 0)
        e['L'].setdefault('look', g + (.05, .11)[d - 2]); e['R'].setdefault('look', g + (.05, .11)[d - 2])
        if num(e['lid']): e['R'].setdefault('lid', e['lid'] * (.84, .72)[d - 2])
    t = TIPSY[who][d - 1]
    for k, v in t.items():
        if k == 'm': e['m'] = v.get(e['m'], e['m'])
        elif k in ('L', 'R'): e[k] = {**e.get(k, {}), **v}
        elif k in ('rot', 'dy', 'by', 'tilt'): e[k] = e.get(k, 0) + v
        else: e[k] = v
    if e.get('swirl') and num(e['lid']):
        e['lid'] = 1.02; e.setdefault('L', {}).pop('lid', 0); e.setdefault('R', {})['lid'] = .82
    return e


def iskra(ex='norm', op=0, blink=False):
    e = mood('iskra', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    turn()
    R = ramp('#3a0f26', '#701c2c', '#a8332c', '#d9552c', '#f58a3c', '#ffc46a')
    IR = ramp('#0b2a30', '#0f4a48', '#1c8a6c', '#45c98a', '#b6f7b0')
    Y = ramp('#4a2030', '#8a4630', '#c87c28', '#f0b030', '#ffd94e', '#fff3a0')
    SK = SKIN['fair']
    # back hair, choppy ends
    bm = c.m(P((80, 62), (84, 36), (106, 21), (134, 21), (156, 36), (164, 62), (166, 100), (156, 118), (90, 118), (80, 100)))
    c.shade(bm, R, .24, .1)
    for i, (x, tx, ty) in enumerate(((88, 72, 122), (96, 86, 130), (104, 98, 128), (140, 146, 128), (148, 158, 131), (156, 172, 122))):
        lock(c, R, [(x, 84), (x + (tx - x) * .3, 106), (tx, ty)], [6, 7, .4], 20 + i, hl=None, base=.30)
    face = c.m(P(*FACES['f']))
    c.unpose()
    c.put(c.m(P((90, 126), (102, 116), (140, 116), (152, 126), (150, 150), (92, 150))), Y[0])
    U = {'sly': {1: 'up'}, 'grin': {1: 'up'}, 'wow': {1: 'up', -1: 'up'}}.get(ex, {})
    post(.88, .20, 4, .05, .64, .16)
    nk = neck(c, SK, face)
    top = panel(c, P((92, 141, 1), (106, 149), (124, 151), (142, 146), (152, 139, 1), (168, 160), (172, 240, 1), (74, 240, 1), (76, 170)), BLK, .46, 12, .3)
    c.put(shift(c.ln((92, 141), (106, 149), (124, 151), (142, 146), (152, 139), w=1.6), 0, 2) & top, BLK[3])
    bust(c, top, BLK, 184, 15, 14, 13, line=1.3)
    folds(c, top, [[(104, 208), (116, 214), (132, 210)], [(106, 226), (122, 230), (136, 224)], [(116, 198), (119, 206), (118, 214)]], BLK[1], BLK[3])
    for q in (((111, 176), (104, 168.5), (111, 161)), ((133, 176), (140, 168.5), (133, 161))):
        c.put(c.ln(*[(x, y, 1) for x, y in q], w=1.7), '#38d6d0')
    c.put(c.ln((118, 178), (126, 159), w=1.7), '#ff4f86')
    ch = c.m(P((106, 121), (120, 127), (135, 121), (136, 127), (121, 133), (106, 127))) & nk
    c.put(ch, BLK[1]); c.put(ch & ~shift(ch, 0, 1), BLK[3])
    c.put(c.rect(119, 125, 5, 6), GRY[2]); c.put(c.rect(120, 126, 3, 3), GRY[4])
    # jacket
    slL = arm(c, -1, U, ((84, 140), (64, 148), (52, 168), (47, 200), (46, 240, 1), (84, 240, 1), (86, 190)), Y, .56)
    slR = arm(c, 1, U, ((156, 140), (178, 147), (191, 168), (197, 200), (199, 240, 1), (160, 240, 1), (156, 190)), Y, .48)
    boL = panel(c, P((96, 134, 1), (80, 139), (74, 160), (72, 184), (78, 240, 1), (107, 240, 1), (104, 210), (94, 186), (96, 160)), Y, .62, 8)
    boR = panel(c, P((146, 133, 1), (162, 139), (170, 160), (172, 184), (168, 240, 1), (136, 240, 1), (139, 210), (150, 186), (149, 160)), Y, .54, 8)
    J = slL | slR | boL | boR
    folds(c, slL, [[(82, 156), (72, 164), (58, 164)], [(80, 172), (70, 184), (54, 182)], [(82, 226), (68, 222), (52, 230)], [(80, 186), (74, 190), (66, 190)]], Y[1], Y[4], 1.5)
    folds(c, slR, [[(158, 156), (170, 166), (184, 164)], [(160, 172), (172, 185), (190, 180)], [(160, 226), (176, 221), (194, 230)], [(160, 188), (168, 191), (176, 190)]], Y[1], Y[3], 1.5)
    folds(c, boL | boR, [[(76, 206), (88, 214), (102, 208)], [(80, 222), (92, 226), (106, 222)], [(76, 192), (84, 198), (94, 194)], [(168, 206), (156, 214), (143, 208)], [(166, 222), (154, 227), (140, 222)]], Y[1], Y[4], 1.4)
    for m, x0, x1, y in ((slL, 46, 86, 198), (slR, 158, 200, 198)):
        xs = np.nonzero(m[204])[0]; bend = 5 - (c.X - xs.mean()) ** 2 * .02
        band = m & (c.Y > y + bend) & (c.Y < y + 16 + bend)
        c.shade(band, BLK, .5 + .5 * c.vol(m, 7), .12)
        c.shade(m & (c.Y > y + 5 + bend) & (c.Y < y + 11 + bend), GRY, .75 + .45 * c.vol(m, 7), .12)
        c.put(edge(m) & band, BLK[0])
    for q in (((96, 136), (96, 160), (94, 186), (104, 210), (107, 240)), ((146, 135), (149, 160), (150, 186), (139, 210), (136, 240))):
        z = c.ln(*q, w=3)
        c.put(z, BLK[1]); c.put(c.ln(*q, w=1.2) & (c.Y.astype(int) % 3 != 0), GRY[3])
    pt = c.m(L((77, 166), (90, 164), (91, 176), (78, 178)))
    c.put(pt, BLK[1]); c.put(edge(pt), Y[1])
    c.put(c.seg((79, 169), (82, 169), (82, 172), (88, 172)), '#ff5c8a'); c.put(c.seg((79, 175), (85, 174)), '#38d6d0')
    colL = panel(c, P((101, 128, 1), (90, 125), (79, 131), (77, 143), (87, 153), (97, 162, 1), (98, 144)), Y, .66, 5, .6)
    colR = panel(c, P((142, 127, 1), (153, 124), (165, 130), (167, 142), (157, 153), (147, 161, 1), (147, 143)), Y, .56, 5, .6)
    folds(c, colL, [[(94, 130), (90, 142), (95, 156)]], Y[1], None); folds(c, colR, [[(150, 130), (156, 142), (151, 156)]], Y[1], None)
    # head
    turn()
    face = head(c, SK, e, op, blink, IR, brows='#8f2a2c', lip='#d0706c', kind='round')
    with Over(c, face, SK) as h:
        cap = c.m(P((92, 66, 1), (85, 52), (90, 35), (106, 21), (124, 17), (142, 22), (156, 37), (159, 58), (154, 74, 1), (148, 56), (134, 44), (112, 44), (98, 54)))
        c.shade(cap, R, .60 + .25 * c.vol(cap, 7), .12); outline(c, cap, R[0]); h(cap)
        h(lock(c, R, [(152, 46), (162, 66), (160, 92), (166, 112), (160, 128)], [5, 8, 8, 6, .4], 3, base=.54))
        h(lock(c, R, [(148, 44), (154, 64), (151, 84), (154, 104)], [4, 6, 5, .4], 5))
        h(lock(c, R, [(91, 48), (82, 66), (83, 90), (74, 114)], [5, 7.5, 6.5, .4], 7))
        h(lock(c, R, [(95, 46), (89, 62), (89, 80), (84, 98)], [4, 5, 4, .4], 8))
        h(lock(c, R, [(130, 23), (147, 35), (152, 54), (146, 76)], [6, 9, 7, .4], 11))
        h(lock(c, R, [(126, 21), (104, 30), (92, 46), (92, 70)], [6, 9, 7, .4], 13))
        h(lock(c, R, [(128, 23), (139, 40), (141, 54), (134, 67)], [5, 8, 6, .4], 12))
        h(lock(c, R, [(126, 21), (111, 34), (102, 48), (98, 66)], [5, 8, 6.5, .4], 14))
        h(lock(c, R, [(127, 21), (119, 38), (112, 50), (104, 62)], [4, 7.5, 6, .4], 15))
        h(lock(c, R, [(127, 23), (129, 40), (124, 52), (114, 63)], [4, 7, 5.5, .4], 16))
        h(lock(c, R, [(129, 24), (135, 42), (133, 52), (126, 61)], [3, 5, 3.4, .4], 18))
        h(lock(c, R, [(128, 21), (134, 11), (146, 9)], [2.2, 2, .3], 17, hl=None))
    for k in range(2):
        c.put(c.ln((92 + k * 5, 50 - k * 3), (98 + k * 5, 58 - k * 3), w=1.9), '#38d6d0')
    if ex == 'pout':
        c.blend(c.m(ell(98, 95, 6, 5)) & face, SK[5], .5)
    if ex == 'angry':
        vein(c, 141, 50)
    if ex == 'shy':
        sweat(c, 91, 66)
    c.unpose(); post(.86, .17, 5, .05)
    # headphones round the neck
    for x, y in ((90, 131), (155, 130)):
        o = c.m(P((x - 8, y - 7), (x, y - 11), (x + 8, y - 6), (x + 9, y + 8), (x, y + 12), (x - 9, y + 7)))
        c.shade(o, BLK, .6 + .6 * c.vol(o, 4), .1); outline(c, o, BLK[0])
        i = c.m(ell(x, y + 1, 5, 6)); c.put(i, BLK[1]); c.put(edge(i), '#ff4f86')
        c.put(c.rect(x - 1, y, 2, 2), '#ffc2d6')
    c.pose(); c.unpose()
    if ex == 'sly':
        lift(c, Y, 1, 'soft', 159, 140, SK, -8, .92, (12, 11, 8.5), .52)
    if ex == 'grin':
        lift(c, Y, 1, 'v', 174, 142, SK, 4, .95, (12, 11, 8.5), .52)
    if ex == 'wow':
        for f in (1, -1): lift(c, Y, f, 'open', 121.5 + f * 49, 166, SK, f * 8, .92, (12, 11, 8.5), .55 - .04 * f)
    neon(c)
    return c


def teta(ex='norm', op=0, blink=False):
    e = mood('teta', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    turn()
    R = ramp('#3b3a6e', '#6a6aa8', '#a0a8d8', '#cdd6f2', '#ecf2ff', '#ffffff')
    T = ramp('#123a5c', '#1a6a8c', '#24a0b8', '#4fd0d8', '#9cf0ec', '#e4ffff')
    IR = ramp('#0a1a4a', '#14408c', '#1c7cc4', '#3cc8ee', '#b8fbff') if not e.get('dim') else ramp('#14183a', '#24305c', '#34507c', '#4c7898', '#7ca4b8')
    NV = ramp('#0e1030', '#1a1f4c', '#2b3470', '#44539a', '#6c80c4')
    SK = SKIN['andr']
    bm = c.m(P((80, 64), (84, 36), (106, 21), (134, 21), (156, 36), (164, 62), (166, 100), (160, 120, 1), (142, 124), (100, 124), (82, 120, 1), (78, 100)))
    c.shade(bm, T, .34 + .25 * (c.Y > 104), .2); outline(c, bm, T[0])
    for x in range(84, 164, 7):
        c.put(c.ln((x, 84), (x + (120 - x) * .04, 122), w=1), T[1], bm)
    face = c.m(P(*FACES['f']))
    c.unpose()
    # synthetic neck
    U = {'tilt': {1: 'up'}, 'joy': {1: 'up', -1: 'up'}}.get(ex, {})
    post(.86, .15, 5, 0, .64, .18)
    nk = c.m(P((108, 98, 1), (134, 96, 1), (134, 128), (140, 150, 1), (102, 150, 1), (108, 128)))
    c.shade(nk, NV, .5 + .5 * c.vol(nk, 5), .12); outline(c, nk, NV[0])
    for y in (116, 122, 128, 134):
        c.put(c.ln((106, y - 1), (120, y + 3), (136, y - 2), w=1), '#38d6e8' if y == 128 else NV[0], nk)
    c.put(shift(face, 1, 7) & nk, NV[0])
    # coat
    slL = arm(c, -1, U, ((84, 142), (66, 146), (54, 160), (50, 190), (50, 240, 1), (82, 240, 1), (86, 190)), WHT, .66, 8, .55)
    slR = arm(c, 1, U, ((156, 142), (176, 146), (188, 160), (194, 190), (195, 240, 1), (162, 240, 1), (156, 190)), WHT, .54, 8, .55)
    bo = panel(c, P((98, 136, 1), (84, 142), (78, 166), (84, 204), (80, 240, 1), (164, 240, 1), (160, 204), (165, 166), (158, 142), (144, 135, 1), (134, 146), (108, 147)), WHT, .66, 10, .55)
    mid = panel(c, P((104, 144, 1), (122, 150), (140, 143, 1), (151, 180), (138, 212), (144, 240, 1), (99, 240, 1), (105, 212), (92, 180)), NV, .50, 9, .5); bust(c, mid, NV, 182, 14, 14, 13.5, line=1.3)
    for q in (((104, 144), (92, 180), (105, 212), (99, 240)), ((140, 143), (151, 180), (138, 212), (144, 240))):
        c.put(c.ln(*q, w=2.6), T[1]); c.put(c.ln(*q, w=1.1), T[4])
    folds(c, slL, [[(84, 160), (74, 170), (60, 168)], [(82, 186), (70, 194), (54, 190)], [(82, 214), (70, 220), (54, 216)]], WHT[1], WHT[4], 1.2)
    folds(c, slR, [[(158, 160), (168, 170), (182, 168)], [(160, 186), (172, 194), (190, 190)], [(162, 214), (174, 220), (192, 216)]], WHT[1], WHT[4], 1.2)
    folds(c, bo & ~mid, [[(80, 190), (86, 197), (95, 196)], [(162, 190), (157, 197), (148, 196)], [(84, 208), (92, 214), (102, 210)], [(160, 208), (152, 214), (142, 210)]], WHT[1], WHT[4], 1.1)
    # shoulder plates
    for pth, b in ((P((86, 140, 1), (66, 145), (53, 160), (52, 174, 1), (70, 166), (84, 162, 1)), .62), (P((155, 140, 1), (176, 145), (189, 160), (191, 174, 1), (173, 166), (157, 162, 1)), .5)):
        m = panel(c, pth, NV, b, 6, .6)
        c.put(edge(m) & shift(~m, 0, -1), T[3])
    # collar
    colL = panel(c, P((106, 122, 1), (96, 124), (92, 136), (98, 148), (112, 152, 1), (108, 138)), WHT, .7, 4, .6)
    colR = panel(c, P((136, 121, 1), (146, 123), (151, 135), (146, 147), (132, 152, 1), (135, 138)), WHT, .56, 4, .6)
    for m in (colL, colR): c.put(edge(m) & shift(~m, 0, 1), T[3])
    # Ambrosia drop pin
    dr = c.m(P((86, 172, 1), (91, 181), (86, 187), (81, 181)))
    c.put(dr, '#f0b030'); c.put(edge(dr), '#8a4630'); c.put(c.rect(84, 180, 1, 3), '#fff3a0')
    c.put(c.rect(153, 178, 8, 5), NV[1])
    for i, x in enumerate((154, 156, 158, 159)): c.put(c.rect(x, 179, 1, 3), T[3 + i % 2])
    # head
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#1c1c50', brows='#7a7ab4', lip='#a8a0dc', glow=True, ear=False, kind='doll')
    for q in (((101, 87), (100, 96), (105, 106)), ((134, 87), (137, 95), (131, 104))):
        c.put(c.ln(*q, w=.95), SK[2], face)
    c.put(c.rect(99, 95, 3, 1), T[2]); c.put(c.rect(136, 94, 3, 1), T[2])
    with Over(c, face, SK) as h:
        cap = c.m(P((90, 68, 1), (84, 52), (89, 35), (106, 21), (124, 18), (142, 22), (156, 36), (159, 56), (152, 70, 1), (140, 50), (104, 50)))
        c.shade(cap, R, .66 + .3 * c.vol(cap, 7), .12); outline(c, cap, R[0]); h(cap)
        # side curtains, blunt ends curling in
        h(lock(c, R, [(90, 44), (81, 66), (80, 92), (88, 121)], [5, 8, 9, 7], 31, base=.72))
        h(lock(c, R, [(94, 44), (88, 64), (87, 88), (93, 116)], [4, 5.5, 6, 3.5], 32, base=.70))
        h(lock(c, R, [(152, 44), (161, 66), (163, 92), (156, 121)], [5, 8, 9, 7], 33, base=.60))
        h(lock(c, R, [(147, 44), (154, 64), (155, 88), (150, 114)], [4, 5, 5.5, 3], 34, base=.60))
        # blunt fringe
        for i, (x0, x1) in enumerate(((112, 94), (115, 101), (118, 108), (121, 115), (124, 122), (127, 129), (130, 136), (133, 142))):
            yy = 65.5 + (i % 2) * 1.5 - abs(i - 3.5) * .3
            h(lock(c, R, [(120 + (x0 - 120) * .35, 21), (x0 + (x1 - x0) * .55, 38), (x1, 54), (x1 - .5, yy)], [2, 5, 5, 4], 40 + i, base=.74, hl=(.38, .55), streak=.1))
        h(lock(c, R, [(120, 18), (112, 22), (102, 30)], [1.4, 3, .5], 55, hl=None, base=.8))
    # ear units
    for x, s in ((82, -1), (160, 1)):
        ra = math.radians((e.get('ears', 0) + e.get('earL' if s < 0 else 'earR', 0) - 6) * -s)
        q = lambda px, py, *k: (x + (px - x) * math.cos(ra) - (py - 74) * math.sin(ra), 74 + (px - x) * math.sin(ra) + (py - 74) * math.cos(ra), *k)
        fin = panel(c, P(q(x - 2 * s, 72, 1), q(x + 5 * s, 47, 1), q(x + 9 * s, 41, 1), q(x + 7 * s, 72, 1)), NV, .55, 4, .6)
        c.put(c.ln(q(x + 2 * s, 70), q(x + 7 * s, 47), w=1), T[3] if not e.get('dim') else T[1], fin)
        o = c.m(P((x - 6, 72), (x, 67), (x + 6, 72), (x + 7, 84), (x, 91), (x - 7, 84)))
        c.shade(o, WHT, .7 + .5 * c.vol(o, 4), .1); outline(c, o, NV[0])
        i = c.m(ell(x, 79, 4, 5)); c.put(i, NV[1]); lamp = {'glitch': '#ff5c8a', 'sad': '#4a6a9c', 'joy': '#ffd94e', 'scan': '#8cff9c'}.get(ex, T[3]); c.put(edge(i), lamp); c.put(c.rect(x - 1, 78, 2, 2), '#ffffff' if not e.get('dim') else lamp)
    if ex == 'scan':
        col = '#8cff9c'
        for a0, a1 in ((20, 70), (110, 160), (200, 250), (290, 340)):
            pts = [(130.7 + 13 * math.cos(math.radians(a)), 78 + 11.5 * math.sin(math.radians(a))) for a in range(a0, a1 + 1, 10)]
            c.put(c.ln(*pts, w=1.1), col)
        c.put(c.seg((146, 78), (152, 78)), col); c.put(c.seg((131, 62), (131, 65)), col)
        for i in range(3): c.put(c.rect(154, 66 + i * 3, 5 - i, 1), col)
    c.unpose()
    if ex == 'tilt':
        lift(c, WHT, 1, 'point', 154, 142, SK, -16, .88, (11, 10, 8), .60, NV)
    if ex == 'joy':
        for f in (1, -1): lift(c, WHT, f, 'fist', 121.5 + f * 17, 170, SK, -f * 14, .85, (11, 10, 8), .62 - .04 * f, NV, bend=10)
    if ex == 'glitch':
        rs = np.random.RandomState(4)
        for y, h_, d in ((58, 5, 7), (74, 3, -9), (86, 6, 5), (101, 3, -6), (120, 4, 8)):
            c.rgb[y:y + h_] = np.roll(c.rgb[y:y + h_], d, 1); c.a[y:y + h_] = np.roll(c.a[y:y + h_], d, 1)
            for _ in range(3):
                c.put(c.rect(rs.randint(84, 150), y + rs.randint(0, h_), rs.randint(4, 14), 1), ('#ff4f86', '#38f0f0', '#ffffff')[rs.randint(3)], c.a)
    neon(c, kl=.4, kr=.5)
    return c


def grach(ex='norm', op=0, blink=False):
    e = mood('grach', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    turn()
    R = ramp('#120c1a', '#241a30', '#3a2c46', '#57455e', '#7d6a80', '#b4a6b0')
    G = ramp('#2c2636', '#54505e', '#7e7a88', '#a8a4b0', '#ccc8d0', '#efecee')
    IR = ramp('#1c1420', '#40302c', '#7a5a3c', '#b08a58', '#e4cc98')
    T = ramp('#24182a', '#46323a', '#70544a', '#9a7a5c', '#bd9c74', '#dcc398')
    TI = ramp('#2a0c20', '#54142c', '#86203a', '#b03a48', '#d86a64')
    SK = SKIN['fair']
    face = c.m(P(*FACES['m']))
    c.unpose()
    c.put(c.m(P((82, 126), (100, 112), (146, 112), (162, 126), (160, 156), (84, 156))), T[0])
    U = {'sad': {1: 'up'}, 'laugh': {1: 'up'}, 'stern': {1: 'fold', -1: 'fold'}}.get(ex, {})
    post(.93, .20, 1, -.04, .90)
    nk = neck(c, SK, shift(face, 0, 3), wide=4)
    sh = panel(c, P((102, 134, 1), (120, 152), (142, 132, 1), (156, 160), (158, 240, 1), (86, 240, 1), (90, 160)), WHT, .62, 10, .4)
    folds(c, sh, [[(108, 168), (116, 176), (114, 190)], [(134, 164), (130, 176), (134, 190)], [(104, 204), (112, 210), (118, 206)]], WHT[1], WHT[4], 1.1)
    # loosened tie
    c.put(c.ln((101, 136), (112, 150), (121, 156), w=2.4), TI[1]); c.put(c.ln((143, 134), (131, 149), (121, 156), w=2.4), TI[1])
    kn = panel(c, P((115, 152, 1), (128, 151, 1), (125, 162, 1), (118, 162, 1)), TI, .6, 3, .6)
    ti = panel(c, P((118, 162, 1), (125, 162, 1), (131, 206), (128, 240, 1), (111, 240, 1), (112, 206)), TI, .56, 5, .7)
    for y in range(168, 240, 9): c.put(c.seg((112, y + 6), (130, y - 4)), TI[3], ti)
    for q in ((102, 134, 1), (92, 138, 1)), : pass
    for pth in (P((103, 126, 1), (94, 130), (92, 146), (104, 160, 1), (116, 152, 1)), P((143, 124, 1), (152, 128), (153, 145), (141, 159, 1), (127, 152, 1))):
        m = panel(c, pth, WHT, .74, 5, .5)
    # trench coat
    slL = arm(c, -1, U, ((78, 140), (56, 148), (42, 168), (37, 200), (36, 240, 1), (80, 240, 1), (84, 190)), T, .54, 10, .5)
    slR = arm(c, 1, U, ((168, 140), (190, 147), (204, 168), (209, 200), (211, 240, 1), (166, 240, 1), (162, 190)), T, .46, 10, .5)
    boL = panel(c, P((92, 130, 1), (76, 140), (70, 166), (72, 240, 1), (104, 240, 1), (100, 200), (94, 164)), T, .60, 8, .5)
    boR = panel(c, P((152, 128, 1), (170, 139), (177, 166), (175, 240, 1), (138, 240, 1), (146, 200), (150, 162)), T, .50, 8, .5)
    lpL = panel(c, P((92, 134, 1), (78, 142, 1), (74, 162, 1), (84, 166, 1), (80, 174, 1), (100, 206, 1), (99, 170)), T, .72, 6, .5)
    lpR = panel(c, P((152, 132, 1), (168, 141, 1), (172, 161, 1), (161, 165, 1), (166, 173, 1), (145, 206, 1), (147, 170)), T, .60, 6, .5)
    folds(c, slL, [[(78, 160), (66, 170), (48, 170)], [(78, 180), (64, 190), (42, 190)], [(80, 206), (66, 214), (40, 208)], [(80, 226), (62, 228), (44, 236)]], T[1], T[4], 1.6)
    folds(c, slR, [[(166, 160), (180, 170), (196, 170)], [(166, 180), (182, 190), (204, 190)], [(166, 206), (180, 214), (208, 208)], [(166, 226), (184, 228), (204, 236)]], T[1], T[3], 1.6)
    folds(c, boL | boR, [[(74, 214), (86, 220), (100, 214)], [(174, 214), (160, 220), (144, 214)]], T[1], T[4], 1.3)
    # epaulettes, buttons
    for pth, x, y in ((L((58, 146), (80, 139), (82, 144), (61, 152)), 65, 148), (L((188, 145), (166, 138), (164, 143), (185, 151)), 180, 147)):
        panel(c, pth, T, .66, 3, .4); c.put(c.rect(x, y - 2, 2, 2), T[0])
    for x, y in ((90, 212), (156, 212)):
        b = c.m(ell(x, y, 3.2, 3.2)); c.put(b, T[1]); c.put(edge(b), T[0]); c.put(c.rect(x - 1, y - 2, 1, 1), T[5])
    colL = panel(c, P((97, 112, 1), (86, 114, 1), (72, 136, 1), (82, 150, 1), (93, 136, 1), (100, 126)), T, .66, 5, .6)
    colR = panel(c, P((149, 110, 1), (160, 112, 1), (175, 134, 1), (165, 149, 1), (152, 135, 1), (146, 125)), T, .54, 5, .6)
    # badge light on the lapel
    c.put(c.rect(84, 178, 4, 4), GRY[1]); c.put(c.rect(85, 179, 2, 2), '#ffb040')
    # head
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#1a1020', brows='#2c2030', shape='m', kind='tired')
    # stubble, eye bags, tired lines
    st = face & (c.Y > 100 - (abs(c.X - 116) > 16) * 8) & (np.random.RandomState(3).rand(H, W) < .42) & ~c.m(ell(115.5, 105, 9, 4))
    st |= c.m(P((106, 97), (115, 95.5), (125, 97), (128, 101), (115, 99), (103, 101))) & ((c.X.astype(int) + c.Y.astype(int)) % 2 == 0)
    c.blend(st & face & ~edge(face), '#5a4458', .50)
    c.put(c.ln((98, 85.5), (104, 87), (109, 85.5), w=.9), SK[3]); c.put(c.ln((126, 85.5), (132, 87), (138, 85), w=.9), SK[2])
    c.put(c.ln((104, 95), (100, 101), w=.9), SK[3])
    if e.get('shade'):
        c.blend(face & (c.Y < 88), '#2a1838', np.clip((90 - c.Y) / 26, 0, .5), 5)
    if ex == 'shock': sweat(c, 142, 60)
    if ex == 'sigh':
        for q in (((104, 109), (99, 112), (94, 111)), ((106, 112), (100, 117), (92, 116))): c.put(c.ln(*q, w=.9), '#cfc4dc')
    # temple port
    c.put(c.rect(146, 64, 3, 9), GRY[1]); c.put(c.rect(147, 66, 1, 2), '#49e2ff'); c.put(c.rect(147, 70, 1, 1), '#ff5c8a')
    with Over(c, face, SK) as h:
        cap = c.m(P((90, 74, 1), (85, 56), (88, 36), (104, 20), (126, 14), (146, 22), (158, 40), (156, 62), (151, 76, 1), (148, 58), (138, 44), (106, 44), (95, 56)))
        c.shade(cap, R, .46 + .3 * c.vol(cap, 7), .12); outline(c, cap, R[0]); h(cap)
        h(lock(c, G, [(94, 44), (89, 56), (90, 68), (92, 82)], [3, 4, 3, .5], 61, base=.44, hl=None))
        h(lock(c, G, [(148, 40), (155, 54), (153, 68), (151, 80)], [3, 4, 3.5, .5], 62, base=.40, hl=None))
        for i, q in enumerate(([(140, 20), (156, 28), (163, 42), (160, 56)], [(136, 18), (152, 30), (156, 44), (150, 60)], [(118, 16), (100, 20), (86, 34), (83, 52)], [(120, 17), (104, 26), (93, 40), (90, 60)],
                               [(130, 18), (143, 30), (147, 44), (140, 58)], [(122, 18), (110, 28), (102, 42), (97, 58)], [(126, 18), (122, 32), (112, 46), (104, 56)], [(130, 18), (134, 34), (130, 48), (118, 60)], [(134, 18), (142, 34), (140, 50), (130, 62)])):
            h(lock(c, R, q, [4, 7, 6, .4], 63 + i, base=.52, hi=.42, hl=(.28, .5)))
        h(lock(c, R, [(124, 17), (116, 10), (106, 11)], [3, 3, .4], 77, hl=None, base=.5))
        h(lock(c, R, [(132, 16), (142, 9), (152, 13)], [3, 3, .4], 78, hl=None, base=.45))
    c.unpose()
    if ex == 'sad':
        lift(c, T, 1, 'open', 160, 122, SK, -30, 1.02, (15, 13, 10), .52)
    if ex == 'laugh':
        lift(c, T, 1, 'open', 182, 150, SK, 8, 1.02, (15, 13, 10), .52)
    if ex == 'stern': crossed(c, T, SK, w=14)
    neon(c, kl=.42, kr=.5)
    return c


def yuno(ex='norm', op=0, blink=False):
    e = mood('yuno', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    turn()
    R = ramp('#3a1a5a', '#6a3a98', '#9a62cc', '#c492ec', '#e6c4fa', '#fff0ff')
    B = ramp('#123a6a', '#1c6a9c', '#30a4c8', '#62d6e2', '#a8f4f0', '#f0ffff')
    IR = ramp('#3a0c48', '#7a1c7c', '#c43aa0', '#f47cc0', '#ffd4ec')
    F = ramp('#5a3a78', '#9a7ab4', '#cdb4dc', '#ecdcf4', '#fffaff')
    J = ramp('#4a1450', '#8a2470', '#cc3c8c', '#f468a4', '#ffa0c0', '#ffd8e4')
    SK = SKIN['fair']
    hairm = np.zeros((H, W), bool)
    bm = c.m(P((80, 62), (84, 36), (106, 20), (134, 20), (156, 36), (164, 62), (172, 110), (180, 170), (168, 190), (76, 190), (64, 170), (74, 110)))
    c.shade(bm, R, .22, .1); hairm |= bm
    face = c.m(P(*FACES['f']))
    c.unpose()
    U = {'stage': {1: 'up'}, 'warm': {1: 'up'}, 'cry': {-1: 'up'}}.get(ex, {})
    post(.88, .19, 5, -.05, .62, .16)
    nk = neck(c, SK, face)
    top = panel(c, P((106, 122, 1), (120, 129), (136, 121, 1), (139, 140), (166, 158), (170, 240, 1), (74, 240, 1), (78, 158), (103, 140)), BLK, .50, 9, .5)
    c.put(c.ln((106, 128), (120, 135), (137, 127), w=1), BLK[4], top)
    bust(c, top, BLK, 184, 15, 14.5, 14, line=1.3)
    folds(c, top, [[(106, 208), (118, 213), (132, 208)], [(108, 224), (122, 228), (136, 222)]], BLK[0], BLK[3])
    # star pendant
    c.put(c.ln((108, 134), (121, 158), w=.9), '#e8d0a0', top); c.put(c.ln((136, 133), (122, 158), w=.9), '#c8a870', top)
    for q in (((121, 154), (121, 166)), ((115, 160), (127, 160)), ((118, 157), (124, 163)), ((124, 157), (118, 163))): c.put(c.seg(*q), '#ffe08a')
    c.put(c.rect(120, 159, 3, 3), '#ffffff')
    # jacket
    slL = arm(c, -1, U, ((82, 150), (62, 154), (50, 172), (45, 202), (44, 240, 1), (86, 240, 1), (90, 200)), J, .58, 9, .55)
    slR = arm(c, 1, U, ((160, 150), (180, 153), (192, 172), (197, 202), (199, 240, 1), (156, 240, 1), (152, 200)), J, .48, 9, .55)
    folds(c, slL, [[(86, 176), (72, 186), (52, 182)], [(86, 196), (72, 204), (48, 200)], [(86, 218), (70, 224), (46, 220)]], J[1], J[5], 1.6)
    folds(c, slR, [[(156, 176), (170, 186), (190, 182)], [(156, 196), (170, 204), (196, 200)], [(156, 218), (172, 224), (198, 220)]], J[1], J[4], 1.6)
    # fluffy collar
    rs = np.random.RandomState(5)
    fur = c.m(P((98, 134), (82, 136), (62, 150), (64, 172), (76, 198), (88, 240, 1), (106, 240, 1), (103, 210), (91, 184), (94, 160))) | c.m(P((144, 133), (160, 135), (180, 149), (178, 171), (168, 198), (156, 240, 1), (138, 240, 1), (140, 210), (153, 184), (149, 160)))
    tuft = fur.copy()
    ed = np.argwhere(edge(fur))
    for y, x in ed[::3]:
        a = rs.uniform(0, 6.28); l = rs.uniform(3, 5.5)
        p, _, _ = ribbon([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l * .8 + 1)], [2.2, .3], 8); tuft |= c.m(p, .4)
    n = fbm(9, W, H, 7, 3)
    c.shade(tuft, F, np.clip(.62 + .4 * c.vol(tuft, 7) + (n - .5) * .7, 0, .99), .1); outline(c, tuft, F[0])
    for y, x in np.argwhere(shrink(fur, 3))[::47]:
        p, _, _ = ribbon([(x, y), (x + rs.uniform(-3, 3), y + rs.uniform(3, 6))], [1.2, .3], 8); c.put(c.m(p, .4), F[1 + rs.randint(0, 2)], tuft)
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#30104a', brows='#7a4aa0', paint='#e2607c', eh=14.6, kind='cat')
    c.put(c.rect(102, 89, 1, 1), '#7a3048')
    if ex == 'cry' or (e.get('tears') and ex in ('tired', 'warm')):
        tear(c, 101, 85, 12); tear(c, 134, 85, 14)
        for q in (((98, 85), (97.5, 92)), ((137.5, 84), (138, 94))): c.put(c.ln(*q, w=1.1), '#4a2a5a', face)
    if ex == 'tired':
        for x0 in (98, 126): c.put(c.ln((x0, 85.5), (x0 + 5, 87), (x0 + 10, 85.5), w=.9), SK[2], face)
    k0 = c.copy()
    with Over(c, face, SK) as h:
        A = lambda *a, **k: h(lock(c, R, *a, **k))
        cap = c.m(P((90, 70, 1), (84, 52), (89, 34), (106, 20), (124, 16), (142, 21), (157, 36), (160, 58), (153, 72, 1), (148, 54), (134, 40), (110, 42), (97, 54)))
        c.shade(cap, R, .60 + .25 * c.vol(cap, 7), .12); outline(c, cap, R[0]); h(cap)
        # long waves over the shoulders
        A([(90, 50), (78, 76), (74, 106), (82, 134), (68, 162), (76, 194)], [5, 8, 9, 9, 8, .5], 71, hl=(.10, .22))
        A([(94, 52), (86, 76), (86, 104), (92, 128), (82, 154), (92, 184), (86, 206)], [4, 6, 6.5, 7, 7, 5, .5], 72, hl=(.12, .24))
        A([(154, 48), (165, 76), (168, 106), (160, 134), (175, 162), (166, 194)], [5, 8, 9, 9, 8, .5], 73, hl=(.10, .22), base=.54)
        A([(149, 50), (157, 76), (157, 104), (150, 128), (161, 154), (151, 184), (158, 206)], [4, 6, 6.5, 7, 7, 5, .5], 74, hl=(.12, .24), base=.56)
        # swept fringe
        A([(110, 20), (92, 30), (85, 50), (87, 74)], [6, 8, 6, .4], 75)
        A([(108, 20), (98, 36), (94, 54), (90, 70)], [4, 6, 5, .4], 76)
        A([(112, 19), (138, 28), (155, 46), (152, 80)], [6, 10, 8, .4], 77)
        A([(110, 19), (132, 32), (148, 50), (147, 72)], [5, 9, 7, .4], 78)
        A([(108, 19), (120, 34), (136, 50), (141, 66)], [4, 8, 6, .4], 79)
        A([(107, 19), (110, 36), (120, 52), (130, 62)], [3, 7, 5.5, .4], 80)
        A([(107, 20), (104, 38), (108, 52), (114, 61)], [3, 6, 5, .4], 81)
        A([(108, 19), (101, 34), (100, 50), (103, 62)], [2, 4, 3.4, .4], 82)
        hh = h.hair.copy()
    recolor(c, hh | (bm & ~(k0.rgb != c.rgb).any(-1)), R, B, 104, 178)
    # sunglasses: on the hair, or down on the nose
    dn = ex == 'shades'
    if e.get('askew'): c.pose(e['rot'] + (0, -7, 12)[e['askew']], e['dx'], e['dy'] + (0, 2, 7 if not dn else 3)[e['askew']])
    gy = 78 if dn else 38
    for x, w_ in ((103, 11.5), (131, 13)) if dn else ((104, 11), (133, 12.5)):
        g = c.m(ell(x, gy, w_, 10 if dn else 8.4))
        t = (c.Y - gy + 8) / 16
        c.shade(g, ramp('#c82c78', '#ff5aa0', '#ff7ea0', '#ffa884', '#ffd070', '#fff0a8'), np.clip(1 - t, 0, .99), .3)
        c.put(edge(g), '#2a0c3a'); c.put(c.ln((x - 6, gy + 3), (x + 1, gy - 5), w=2.0), '#fff8e0', g)
        if dn: c.put(c.ln((x - 1, gy + 5), (x + 5, gy - 2), w=1.1), '#ffe0c0', g)
    c.put(c.ln((114, gy - 1), (119, gy - 2), w=2), '#2a0c3a')
    if dn: c.put(c.ln((143, gy - 2), (152, gy - 5), w=2), '#2a0c3a')
    else: c.put(c.ln((92, 40), (86, 46), w=2), '#2a0c3a'); c.put(c.ln((145, 39), (154, 46), w=2), '#2a0c3a')
    turn()
    if ex == 'stage':
        for x, y, r in ((152, 62, 5), (160, 72, 3), (84, 60, 3)):
            c.put(c.seg((x - r, y), (x + r, y)), '#ffe08a'); c.put(c.seg((x, y - r), (x, y + r)), '#ffe08a'); c.put(c.rect(x - 1, y - 1, 3, 3), '#ffffff')
    # star earring
    for q in (((151, 92), (151, 100)), ((147, 96), (155, 96))): c.put(c.seg(*q), '#ffe08a')
    c.put(c.rect(150, 95, 3, 3), '#ffffff')
    c.unpose()
    if ex == 'stage':
        lift(c, J, 1, 'v', 176, 134, SK, 3, .92, (12, 11, 8.5), .52, F)
    if ex == 'warm':
        lift(c, J, 1, 'soft', 159, 138, SK, -8, .90, (12, 11, 8.5), .52, F)
    if ex == 'cry':
        lift(c, J, -1, 'fist', 83, 114, SK, 20, .85, (12, 11, 8.5), .6, F)
    neon(c, kl=.38, kr=.5)
    return c


def krein(ex='norm', op=0, blink=False):
    e = mood('krein', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    turn()
    R = ramp('#3c2c40', '#75606a', '#a89288', '#d2bea0', '#ecdcbc', '#fffaea')
    IR = ramp('#141c34', '#2c4468', '#5880a4', '#94bcd4', '#d8eef6')
    N = ramp('#0a0c20', '#141a38', '#202a54', '#324074', '#4c5e98', '#7088bc')
    S = ramp('#1a1024', '#2c1c38', '#442c50', '#60446c', '#80628c')
    G = ramp('#5a3418', '#a86c20', '#e8a830', '#ffe07a')
    SK = SKIN['pale']
    face = c.m(P(*FACES['m']))
    c.unpose()
    U = {'glare': {1: 'up'}, 'smile': {1: 'up'}, 'contempt': {1: 'fold', -1: 'fold'}, 'norm': {1: 'fold', -1: 'fold'}}.get(ex, {})
    post(.92, .13, 4, 0, .86)
    nk = neck(c, SK, face, wide=2)
    sh = panel(c, P((100, 124, 1), (120, 142), (144, 122, 1), (152, 150), (150, 240, 1), (94, 240, 1), (92, 150)), S, .56, 10, .5)
    folds(c, sh, [[(106, 196), (114, 202), (118, 216)], [(136, 196), (130, 204), (134, 216)]], S[0], S[3], 1.1)
    # tie, thin and silver
    ti = panel(c, P((117, 146, 1), (127, 146, 1), (125, 156, 1), (128, 210), (125, 240, 1), (117, 240, 1), (114, 210), (119, 156, 1)), GRY, .66, 4, .8)
    c.put(c.seg((118, 156), (126, 156)), GRY[0]); c.put(c.rect(113, 188, 17, 2), G[2]); c.put(c.rect(113, 188, 17, 1), G[3])
    for pth, b in ((P((104, 118, 1), (95, 126), (93, 144), (106, 156, 1), (119, 146, 1)), .66), (P((143, 116, 1), (151, 124), (153, 142), (140, 155, 1), (125, 146, 1)), .54)):
        m = panel(c, pth, S, b, 5, .6); c.put(edge(m) & shift(~m, 0, -1), S[4])
    slL = arm(c, -1, U, ((80, 140), (60, 146), (48, 164), (43, 196), (42, 240, 1), (80, 240, 1), (86, 190)), N, .56, 9, .6)
    slR = arm(c, 1, U, ((164, 140), (184, 145), (197, 164), (202, 196), (203, 240, 1), (164, 240, 1), (158, 190)), N, .46, 9, .6)
    boL = panel(c, P((94, 134, 1), (78, 141), (74, 164), (80, 204), (78, 240, 1), (112, 240, 1), (112, 200), (98, 164)), N, .58, 9, .55)
    boR = panel(c, P((150, 132, 1), (166, 140), (171, 164), (165, 204), (167, 240, 1), (130, 240, 1), (131, 200), (146, 162)), N, .50, 9, .55)
    lpL = panel(c, P((94, 136, 1), (80, 144, 1), (74, 164, 1), (86, 168, 1), (80, 176, 1), (110, 216, 1), (104, 172)), N, .74, 5, .5)
    lpR = panel(c, P((150, 134, 1), (164, 143, 1), (170, 163, 1), (158, 167, 1), (164, 175, 1), (132, 216, 1), (140, 172)), N, .62, 5, .5)
    folds(c, slL, [[(82, 166), (70, 176), (52, 174)], [(82, 190), (70, 198), (48, 194)], [(80, 216), (66, 222), (46, 218)]], N[0], N[4], 1.3)
    folds(c, slR, [[(162, 166), (176, 176), (192, 174)], [(162, 190), (176, 198), (198, 194)], [(164, 216), (178, 222), (200, 218)]], N[0], N[3], 1.3)
    for y in (222,):
        b = c.m(ell(121, y, 3, 3)); c.put(b, G[1]); c.put(edge(b), G[0]); c.put(c.rect(120, y - 2, 1, 1), G[3])
    # Ambrosia pin, pocket square
    dr = c.m(P((161, 150, 1), (165, 157), (161, 162), (157, 157))); c.put(dr, G[2]); c.put(edge(dr), G[0]); c.put(c.rect(160, 156, 1, 3), G[3])
    pk = panel(c, L((152, 188), (156, 180), (160, 186), (164, 181), (166, 188)), WHT, .8, 3, .3)
    c.put(c.seg((150, 189), (168, 188)), N[0])
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#241a34', brows='#8a7470', shape='m', lip=SK[2], kind='hard')
    c.put(c.ln((99, 93), (103, 101), w=.9), SK[2], face); c.put(c.ln((139, 92), (135, 101), w=.9), SK[2], face)
    with Over(c, face, SK, 2) as h:
        cap = c.m(P((91, 78, 1), (86, 58), (89, 38), (102, 23), (122, 17), (144, 23), (158, 40), (157, 62), (152, 80, 1), (150, 62), (146, 50), (132, 45), (112, 46), (98, 52), (94, 62)))
        c.shade(cap, R, .58 + .3 * c.vol(cap, 7), .12); outline(c, cap, R[0]); h(cap)
        for i, q in enumerate(([(94, 64), (90, 50), (96, 34), (112, 22)], [(98, 54), (97, 42), (106, 28), (122, 19)], [(106, 49), (107, 38), (117, 26), (134, 20)], [(115, 47), (118, 36), (129, 26), (145, 25)],
                               [(125, 46), (130, 36), (140, 29), (152, 33)], [(135, 47), (141, 39), (149, 36), (157, 44)], [(145, 52), (150, 48), (155, 50), (157, 60)])):
            h(lock(c, R, q, [2.5, 6, 6, .6], 90 + i, base=.62, hl=(.36, .60), hi=.42))
        h(lock(c, R, [(93, 62), (89, 68), (91, 82)], [3, 3, .4], 98, hl=None, base=.42)); h(lock(c, R, [(149, 62), (154, 70), (151, 84)], [3, 3, .4], 99, hl=None, base=.36))
        h(lock(c, R, [(110, 48), (103, 52), (100, 62)], [1.6, 1.8, .3], 100, hl=None, base=.7))
    if ex in ('crack', 'human') or e.get('loose'):
        lock(c, R, [(108, 47), (98, 56), (100, 70), (96, 80)], [2, 2.6, 2, .3], 101, hl=None, base=.72); lock(c, R, [(112, 47), (106, 58), (109, 70)], [1.6, 2, .3], 102, hl=None, base=.66)
    if ex == 'human':
        for x, y in ((109, 83), (116, 83)): c.put(c.rect(x, y, 2, 1), '#c87898')
        for x0 in (98, 126): c.put(c.ln((x0, 85), (x0 + 5, 86.6), (x0 + 11, 85), w=.9), SK[2], face)
    else:
        # glasses; in 'glare' the lenses go opaque, in 'crack' they slide down
        lens = {'glare': .94, 'smile': .34}.get(ex, .20)
        if ex == 'crack': c.pose(e['rot'] + 7, e['dx'] - 2, e['dy'] + 6)
        elif e.get('askew'): c.pose(e['rot'] - e['askew'], e['dx'] + 1, e['dy'] + e['askew'] * .5)
        for x0, x1, y0, y1 in ((94, 112, 71, 85), (121, 142, 71, 85)):
            g = c.m(P((x0, y0 + 1), (x0 + 8, y0), (x1 - 2, y0, 1), (x1, y0 + 5), (x1 - 3, y1 - 1), (x0 + 8, y1), (x0 + 1, y1 - 3)))
            c.blend(g, '#8fd8f0' if ex != 'glare' else '#dff8ff', lens)
            if ex == 'glare': c.blend(g, '#8fd8f0', np.clip((c.Y - 76) / 12, 0, .7), 4)
            v = c.X + c.Y - x0 - y0
            c.blend(g & (v > 6) & (v < 11), '#f4ffff', .62); c.blend(g & (v > 13) & (v < 15), '#f4ffff', .5)
            c.put(edge(g), G[1]); c.put(edge(g) & (c.Y < y0 + 2), G[2])
        c.put(c.ln((112, 76.5), (121, 75.5), w=1.1), G[2]); c.put(c.ln((142, 75.5), (152, 73.5), w=1.1), G[1]); c.put(c.ln((94, 75.5), (91, 74.5), w=1.1), G[1])
    if ex == 'crack': turn(); sweat(c, 139, 58); sweat(c, 95, 98)
    c.unpose()
    if ex in ('glare', 'smile'):
        lift(c, N, 1, 'point', 166, 120, SK, -26, .95, (13.5, 12, 9), .5, S)
    if ex in ('contempt', 'norm'): crossed(c, N, SK, S, w=12.5)
    neon(c, kl=.38, kr=.5)
    return c


def savva(ex='norm', op=0, blink=False):
    e = mood('savva', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    turn()
    R = ramp('#241018', '#48222a', '#74403a', '#a0644c', '#c48c68', '#e8bc94')
    IR = ramp('#1c1420', '#3c3428', '#6c683c', '#a4a45c', '#e0e0a8')
    A = ramp('#1c1018', '#38202a', '#5a3436', '#7e4e44', '#a06e58', '#c4967a')
    M = ramp('#0a2430', '#124450', '#1c6c70', '#309a94', '#5cc8b8', '#a4ecd8')
    SK = SKIN['tan']
    face = c.m(P(*FACES['b']))
    c.unpose()
    U = {'warm': {1: 'up'}, 'squint': {1: 'up'}, 'serious': {1: 'fold', -1: 'fold'}}.get(ex, {})
    post(.98, .20, 5, 0, .95)
    nk = neck(c, SK, shift(face, 0, 3), wide=9)
    # scrubs
    slL = arm(c, -1, U, ((72, 142), (48, 148), (32, 166), (24, 198), (24, 240, 1), (74, 240, 1), (80, 190)), M, .56, 11, .55)
    slR = arm(c, 1, U, ((172, 142), (196, 147), (212, 166), (219, 198), (220, 240, 1), (170, 240, 1), (164, 190)), M, .46, 11, .55)
    bo = panel(c, P((90, 138, 1), (70, 142), (62, 166), (62, 240, 1), (182, 240, 1), (182, 166), (174, 142), (152, 136, 1), (138, 150), (121, 166, 1), (104, 151)), M, .56, 12, .5)
    c.put(c.ln((90, 139), (104, 152), (121, 167), w=2.2), M[1]); c.put(c.ln((152, 137), (138, 151), (121, 167), w=2.2), M[1])
    folds(c, slL, [[(74, 164), (58, 174), (38, 172)], [(76, 188), (58, 198), (30, 194)], [(74, 214), (56, 220), (28, 216)], [(72, 230), (54, 234), (34, 232)]], M[1], M[4], 1.6)
    folds(c, slR, [[(170, 164), (186, 174), (206, 172)], [(168, 188), (186, 198), (212, 194)], [(170, 214), (188, 220), (216, 216)], [(172, 230), (190, 234), (210, 232)]], M[1], M[3], 1.6)
    # leather apron
    ap = panel(c, P((90, 170, 1), (122, 174), (156, 169, 1), (168, 196), (172, 240, 1), (72, 240, 1), (77, 196)), A, .54, 12, .5)
    st = panel(c, L((76, 143), (87, 139), (97, 171), (89, 172)), A, .62, 4, .5); st2 = panel(c, L((157, 139), (168, 143), (156, 171), (149, 171)), A, .50, 4, .5)
    c.put(shift(edge(ap), 0, 3) & ap & (c.Y < 182) & (c.X.astype(int) % 3 != 0), A[4])
    folds(c, ap, [[(82, 206), (96, 212), (112, 206)], [(166, 206), (150, 212), (136, 206)], [(88, 226), (108, 230), (124, 222)]], A[0], A[3], 1.4)
    for x, y in ((92, 175), (153, 174)):
        b = c.m(ell(x, y, 2.6, 2.6)); c.put(b, GRY[3]); c.put(edge(b), GRY[1]); c.put(c.rect(x - 1, y - 1, 1, 1), GRY[4])
    # tools in the pocket
    pkt = panel(c, P((96, 200, 1), (148, 199, 1), (150, 240, 1), (94, 240, 1)), A, .44, 6, .4)
    for x, col, h_ in ((104, '#d8dcec', 12), (110, '#ff5c6a', 9), (117, '#9c9cbc', 14), (126, '#ffd94e', 8), (134, '#49e2ff', 10)):
        c.put(c.rect(x, 200 - h_, 3, h_), col); c.put(c.rect(x + 2, 200 - h_, 1, h_), mix(col, '#1c1030', .5)); c.put(c.rect(x, 200 - h_, 3, 1), '#ffffff')
    c.put(c.seg((96, 201), (148, 200)), A[4])
    # head: coarse hair combed back under the headband, sideburns running into the beard
    turn()
    bm = c.m(P((86, 84, 1), (84, 60), (88, 38), (104, 23), (126, 18), (146, 25), (158, 42), (161, 64), (157, 90, 1), (120, 80))); c.shade(bm, R, .26 + .22 * c.vol(bm, 8), .2); outline(c, bm, R[0])
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#1c1018', brows='#48222a', shape='b', fy=79, brow_th=1.7, eyes=(1, 0), kind='droop')
    c.put(c.ln((102, 60), (117, 57), (136, 60), w=1), SK[3]); c.put(c.ln((106, 54), (118, 51.5), (132, 54), w=1), SK[3])
    with Over(c, face, SK, 1) as h:
        sd = c.m(P((86, 92, 1), (84, 62), (87, 44), (104, 38), (140, 38), (156, 44), (161, 64), (159, 70, 1), (152.5, 69), (151.5, 88, 1), (148.4, 88, 1), (148, 66), (144, 54), (134, 47), (106, 47), (96, 54), (92, 66), (91.5, 92, 1)))
        c.shade(sd, R, .34 + .24 * c.vol(sd, 4), .3); outline(c, sd, R[0]); h(sd)
        for i, (q, w_) in enumerate((([(96, 52), (89, 40), (92, 25), (104, 19)], [3, 7, 6, .5]), ([(147, 52), (156, 42), (155, 28), (166, 27)], [3, 7, 6, .5]), ([(104, 49), (99, 33), (105, 18), (119, 13)], [3, 8, 7, .5]), ([(138, 49), (146, 34), (145, 20), (159, 17)], [3, 8, 7, .5]),
                                     ([(113, 48), (112, 30), (118, 15), (132, 10)], [3, 8, 7, .5]), ([(130, 48), (135, 30), (134, 16), (149, 10)], [3, 8, 7, .5]), ([(122, 48), (124, 29), (128, 14), (142, 8)], [3, 8, 7, .5]))):
            h(lock(c, R, q, w_, 140 + i, base=.52, hl=(.34, .56), hi=.3))
    # beard
    with Over(c, face, SK, 1) as h:
        be = c.m(P((87, 84, 1), (91, 96), (100, 101), (110, 97), (116, 99), (124, 97), (134, 101), (147, 95), (154, 82, 1), (156, 104), (150, 126), (136, 140), (121, 147), (105, 141), (92, 128), (86, 106)))
        hole = c.m(P((107, 105), (115, 103), (125, 105), (124, 112), (115, 114), (108, 112)))
        if e['m'] == 'laugh' or op == 2: hole |= c.m(P((106, 104), (115, 103), (126, 104), (125, 113), (115, 117), (107, 113)))
        be &= ~hole
        c.shade(be, R, .46 + .3 * c.vol(be, 7), .15); outline(c, be, R[0]); h(be)
        for i, q in enumerate(([(90, 92), (90, 110), (98, 130)], [(97, 100), (99, 116), (106, 138)], [(104, 112), (107, 126), (112, 145)], [(115, 114), (117, 130), (121, 150)], [(126, 112), (127, 128), (128, 146)], [(134, 102), (136, 118), (138, 139)], [(143, 98), (146, 114), (146, 131)], [(151, 90), (154, 106), (152, 122)])):
            h(lock(c, R, q, [3, 5.5, .5], 110 + i, base=.52, hl=(.35, .55), hi=.3, clip=~hole))
        for q in ([(116, 100), (106, 100), (96, 110)], [(116, 100), (127, 100), (138, 109)]):
            h(lock(c, R, q, [2.2, 4, .4], 120, base=.66, hl=(.2, .5), hi=.3))
    # cyber optic over the right eye
    o = c.m(ell(131, 79, 11.5, 10.5)); c.shade(o, GRY, .56 + .5 * c.vol(o, 4), .15); outline(c, o, GRY[0])
    i = c.m(ell(131, 79, 7.6, 7)); c.put(i, '#1c0a18'); c.put(edge(i), GRY[1])
    LENS = {'squint': ('#0c2a54', '#1864a8', '#2cb0e8', '#8ceaff', '#f0ffff'), 'sad': ('#141c38', '#24386c', '#3c5c98', '#6888b8', '#a8c0d8'),
            'warm': ('#54280c', '#a0581c', '#e89830', '#ffcc60', '#fff0b8'), 'wow': ('#701424', '#e8383c', '#ff8a60', '#ffe0b0', '#ffffff')}.get(e.get('lens', ex), ('#54101c', '#a01c2c', '#e8383c', '#ff7a58', '#ffd0a0'))
    lc = ramp(*LENS)
    if blink:
        c.put(c.ln((125, 79), (137, 79), w=1), lc[1])
    elif ex == 'laugh':
        c.put(c.ln((125.5, 81), (131, 76), (136.5, 81), w=2.2), lc[3])
    elif ex == 'serious':
        q = c.m(ell(131, 79, 6, 1.7)); c.put(q, lc[2]); c.put(c.rect(129, 78, 3, 1), lc[4])
    else:
        r = {'wow': 6.4, 'squint': 4.6, 'sad': 4.0}.get(ex, 5.4)
        k = c.m(ell(130.5, 79, r, r * .92)); c.shade(k, lc, np.clip(1.05 - np.hypot(c.X - 129.5, c.Y - 78) / (r + .6), 0, .99), .2)
        if ex == 'squint':
            c.put(edge(c.m(ell(131, 79, 6.8, 6.2))), '#8ceaff'); c.put(c.ln((131, 72), (131, 75), w=1), '#f0ffff'); c.put(c.ln((131, 83), (131, 86), w=1), '#f0ffff')
        c.put(c.rect(127, 75, 2, 2), '#fff6f0'); c.put(c.rect(133, 82, 1, 1), lc[3])
    for a in range(0, 360, 60): c.put(c.rect(round(131 + 9.6 * math.cos(math.radians(a))) - .5, round(79 + 8.7 * math.sin(math.radians(a))) - .5, 1, 1), GRY[0])
    c.put(c.ln((142, 76), (153, 70), w=3.6), GRY[1]); c.put(c.ln((142, 75.4), (153, 69.4), w=1.4), GRY[3])
    # earring, headlamp
    pass
    ban = c.m(P((86, 53, 1), (100, 42), (121, 38), (142, 41), (156, 52, 1), (157, 59, 1), (142, 48), (121, 45), (100, 49), (86, 60, 1))); c.shade(ban, BLK, .55 + .3 * c.vol(ban, 4), .1); outline(c, ban, BLK[0])
    l = c.m(ell(113, 40, 8, 7.4)); c.shade(l, GRY, .6 + .5 * c.vol(l, 3)); outline(c, l, GRY[0]); q = c.m(ell(113, 40, 5, 4.6)); c.put(q, '#bfe8f4'); c.put(edge(q), GRY[1]); c.put(c.rect(110, 37, 2, 2), '#ffffff')
    c.unpose()
    if ex == 'warm':
        lift(c, M, 1, 'thumb', 184, 164, SK, -2, 1.14, (17, 15, 11.5), .52)
    if ex == 'squint':
        lift(c, M, 1, 'point', 172, 116, SK, -34, 1.08, (17, 15, 11.5), .52)
    if ex == 'serious': crossed(c, M, SK, w=15.5, hk=1.12)
    neon(c, kl=.4, kr=.5)
    return c


def tamara(ex='norm', op=0, blink=False):
    e = mood('tamara', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    turn()
    R = ramp('#2e2848', '#5a5478', '#8c88a8', '#bcbad0', '#e2e2ee', '#ffffff')
    IR = ramp('#141c34', '#24405c', '#3c7484', '#74b0b0', '#c8ecdc')
    N = ramp('#0c0e22', '#181e3a', '#283256', '#3c4a78', '#58699c', '#8294c0')
    G = ramp('#5a3418', '#a86c20', '#e8a830', '#ffe07a', '#fff8d0')
    F = ramp('#2a1a28', '#4c3038', '#745048', '#9c745c', '#c49c7c')
    SK = SKIN['tan']
    bm = c.m(P((84, 62), (88, 40), (150, 40), (160, 62), (164, 96), (158, 122, 1), (146, 118), (98, 118), (84, 124, 1), (78, 100)))
    c.shade(bm, R, .22, .1); outline(c, bm, R[0])
    face = c.m(P(*FACES['f']))
    c.unpose()
    U = {'wink': {-1: (28, 190)}, 'soft': {-1: 'up'}}.get(ex, {})
    post(.92, .15, 5, .04, .74, .16)
    nk = neck(c, SK, face, wide=1)
    # roll-neck
    rn = panel(c, P((104, 124, 1), (120, 132), (137, 123, 1), (142, 140), (156, 156), (150, 222, 1), (92, 222, 1), (86, 156), (100, 141)), ramp('#3a0c1c', '#641828', '#902a34', '#b84442', '#d86c58'), .54, 7, .5)
    for x in range(98, 146, 4): c.put(c.ln((x, 124), (x + (x - 120) * .12, 146), w=.9), '#641828', rn)
    c.put(c.ln((103, 141), (120, 149), (139, 140), w=1.2), '#3a0c1c', rn)
    # peacoat
    slL = arm(c, -1, U, ((82, 144), (62, 150), (50, 168), (45, 200), (44, 240, 1), (82, 240, 1), (88, 192)), N, .56, 9, .6)
    boL = panel(c, P((92, 142, 1), (80, 146), (74, 168), (76, 240, 1), (124, 240, 1), (116, 200), (100, 170)), N, .58, 9, .5)
    boR = panel(c, P((150, 140, 1), (162, 145), (170, 168), (168, 240, 1), (108, 240, 1), (122, 206), (142, 172)), N, .50, 10, .5)
    folds(c, slL, [[(84, 170), (72, 180), (54, 178)], [(84, 194), (70, 202), (50, 198)], [(82, 218), (66, 224), (48, 220)]], N[0], N[4], 1.4)
    bust(c, boL | boR, N, 186, 19, 18, 15, gap=False, line=1.3)
    folds(c, boL | boR, [[(80, 214), (92, 220), (106, 215)], [(164, 212), (150, 220), (134, 214)]], N[0], N[3], 1.3)
    lpL = panel(c, P((92, 144, 1), (76, 152, 1), (71, 168, 1), (88, 171, 1), (83, 179, 1), (98, 196), (114, 208, 1), (103, 176)), N, .74, 5, .5)
    lpR = panel(c, P((150, 142, 1), (165, 150, 1), (171, 167, 1), (154, 170, 1), (160, 178, 1), (144, 197), (126, 210, 1), (139, 176)), N, .62, 5, .5)
    for x, y in ((100, 206), (140, 206), (102, 226), (140, 226)):
        b = c.m(ell(x, y, 3.6, 3.6)); c.shade(b, G, .6 + .6 * c.vol(b, 2)); c.put(edge(b), G[0]); c.put(c.rect(x - 2, y - 2, 1, 1), G[4])
    # steel arm on the right
    MT = ramp('#1a1a34', '#3a4060', '#66708c', '#9aa6bc', '#ccd6e2', '#f6fbff')
    with limb(): mt = panel(c, P((164, 150), (182, 152), (194, 168), (197, 196), (196, 240, 1), (166, 240, 1), (163, 192)), MT, .54, 7, .9)
    for q in (((163, 182), (180, 189), (197, 183)), ((163, 206), (180, 213), (197, 207)), ((166, 226), (180, 231), (196, 227))):
        c.put(c.ln(*q, w=2.4), MT[0], mt); c.put(shift(c.ln(*q, w=1), 0, 2), MT[4], mt)
    c.put(c.ln((180, 192), (180, 210), w=2.2), '#ff9a3c', mt); c.put(c.ln((180, 194), (180, 208), w=.9), '#ffe0a0', mt)
    shd = panel(c, P((160, 146), (178, 144), (194, 154), (198, 172), (180, 176), (163, 170)), MT, .60, 6, .9)
    c.put(c.ln((166, 166), (180, 170), (194, 166), w=1), MT[1], shd)
    for x, y in ((170, 154), (186, 158)): c.put(c.rect(x, y, 2, 2), MT[0])
    ep = panel(c, P((84, 144, 1), (62, 150, 1), (50, 164, 1), (56, 170, 1), (72, 162, 1), (86, 156, 1)), N, .6, 4, .5); c.put(edge(ep), G[1])
    for i in range(7): c.put(c.seg((50 + i * 3, 167 - i), (49 + i * 3, 174 - i)), G[2 - i % 2])
    # fur collar
    colL = panel(c, P((102, 122, 1), (90, 124), (80, 136), (82, 152), (98, 158), (104, 146)), F, .6, 5, .6); colR = panel(c, P((139, 121, 1), (151, 123), (162, 134), (161, 151), (145, 157), (138, 145)), F, .5, 5, .6)
    rs = np.random.RandomState(8)
    for m, k in ((colL, 0), (colR, 1)):
        for y, x in np.argwhere(edge(m))[::3]:
            a = rs.uniform(0, 6.28); p, _, _ = ribbon([(x, y), (x + math.cos(a) * 4, y + math.sin(a) * 3)], [1.9, .3], 8); c.put(c.m(p, .4), F[1 + rs.randint(0, 3 - k)])
        for y, x in np.argwhere(m)[::19]:
            p, _, _ = ribbon([(x, y), (x + rs.uniform(-3, 3), y + rs.uniform(2, 5))], [1, .3], 8); c.put(c.m(p, .4) & m, F[rs.randint(1, 5 - k)])
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#241428', brows='#5a5478', paint='#c23a50', eh=11.6, brow_th=1.15, kind='narrow')
    # age lines, scar
    for q in (((108, 95), (105, 101)), ((127, 94), (130, 100)), ((94, 84), (92.5, 87)), ((141, 82), (143, 85)), ((98, 86), (104, 87.5))): c.put(c.ln(*q, w=.9), SK[3], face)
    c.put(c.ln((135, 62), (138, 74), w=1), SK[5]); c.put(c.ln((138, 86), (140, 95), w=1), SK[5]); c.put(c.ln((136, 62), (139, 74), w=.8), SK[2])
    with Over(c, face, SK, 3) as h:
        for i, (q, w_) in enumerate((([(92, 52), (84, 70), (82, 94), (88, 122)], [5, 7, 8, 1]), ([(96, 52), (90, 68), (88, 88), (92, 110)], [4, 5, 5, .5]), ([(150, 50), (161, 70), (164, 94), (157, 122)], [5, 7, 8, 1]), ([(146, 52), (154, 68), (156, 88), (151, 110)], [4, 5, 5, .5]),
                                     ([(104, 50), (96, 58), (92, 74)], [4, 6, .4]), ([(112, 50), (105, 58), (98, 68)], [4, 6, .4]), ([(138, 50), (148, 60), (149, 78)], [4, 6.5, .4]), ([(128, 50), (140, 57), (145, 68)], [4, 6, .4]))):
            h(lock(c, R, q, w_, 130 + i, base=.60, hl=(.25, .45)))
    # captain's cap: pushed back when she winks, pulled down over the eyes when she's stern
    if e.get('cap', 0) > 0:
        c.blend(face & (c.Y < 90), '#241430', np.clip((94 - c.Y) / 24, 0, .62), 6)
    turn(e.get('cap', 0))
    if e.get('caprot'): c.pose(e['rot'] + e['caprot'], e['dx'] + e['caprot'] * .5, e['dy'] + e.get('cap', 0) + e['caprot'] * .25, 121, 60)
    band = panel(c, P((84, 50, 1), (100, 43), (122, 40), (144, 42), (160, 48, 1), (159, 58, 1), (142, 52), (122, 50), (101, 53), (87, 60, 1)), BLK, .5, 4, .5)
    crown = panel(c, P((82, 48, 1), (74, 34), (88, 18), (118, 10), (150, 14), (170, 30), (162, 47, 1), (144, 41), (122, 39), (100, 42)), WHT, .68, 8, .6)
    folds(c, crown, [[(92, 40), (86, 30), (96, 20)], [(150, 38), (158, 30), (152, 20)], [(110, 38), (108, 32), (112, 26)]], WHT[1], WHT[4], 1.2)
    c.put(c.ln((85, 57), (102, 50), (122, 47), (143, 49), (159, 55), w=1.6), G[2]); c.put(c.ln((85, 56), (102, 49), (122, 46), w=.8), G[4])
    vis = panel(c, P((88, 58, 1), (103, 52), (121, 50), (140, 52), (156, 57, 1), (146, 64), (122, 60), (98, 64)), BLK, .46, 4, .7); c.put(c.ln((100, 57), (112, 54), (122, 54), w=1.2), BLK[4], vis)
    # anchor badge
    bd = c.m(ell(120, 36, 9, 8.6)); c.put(bd, N[1]); c.put(edge(bd), G[2])
    for q in (((120, 31), (120, 41)), ((117, 34), (123, 34)), ((115, 37), (116, 40), (120, 42), (124, 40), (125, 37))): c.put(c.seg(*q), G[3])
    c.put(c.rect(119, 29, 3, 2), G[2])
    turn()
    # gold hoop
    c.put(c.ln((150, 92), (153.5, 96), (150, 100), (146.5, 96), w=1.1, close=True), G[2])
    c.unpose()
    if ex == 'wink':
        lift(c, N, -1, 'open', 62, 88, SK, 42, .92, (13, 11.5, 8.5), .6, G, bend=2)
    if ex == 'soft':
        lift(c, N, -1, 'soft', 84, 140, SK, 8, .92, (13, 11.5, 8.5), .6, G)
    neon(c, kl=.4, kr=.5)
    return c


def yana(ex='norm', op=0, blink=False):
    e = mood('yana', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    turn()
    R = ramp('#0c0c1c', '#181a30', '#2a2e4a', '#434a6c', '#687498', '#a8b8d4')
    T = ramp('#0a2230', '#10424e', '#187070', '#2ca890', '#6cdcae', '#c8ffdc')
    IR = ramp('#34140c', '#7a3410', '#c86c18', '#f8b03c', '#ffe89c')
    V = ramp('#160e22', '#281a36', '#40294c', '#5c4066', '#7c5c86')
    TE = ramp('#0c2c34', '#14545a', '#1c8480', '#40b8a4', '#8ce8cc')
    SK = SKIN['fair']
    # high tail
    for i, (q, w_) in enumerate((([(136, 26), (166, 18), (182, 44), (176, 84), (190, 120)], [6, 11, 12, 10, .5]), ([(134, 26), (160, 26), (170, 52), (164, 88), (172, 112)], [5, 9, 9, 7, .5]), ([(138, 24), (172, 12), (194, 40), (190, 74), (200, 98)], [4, 6, 7, 5, .5]))):
        lock(c, R, q, w_, 150 + i, base=.44, hl=(.2, .32))
    recolor(c, c.a.copy(), R, T, 70, 112)
    bm = c.m(P((86, 62), (90, 38), (108, 24), (134, 22), (152, 36), (156, 62), (150, 104), (94, 104))); c.shade(bm, R, .14); outline(c, bm, R[0])
    face = c.m(P(*FACES['f']))
    c.unpose()
    post(.86, .16, 5)
    nk = neck(c, SK, face)
    slL = arm(c, -1, U, ((84, 142), (66, 147), (54, 164), (49, 194), (47, 216), (52, 224, 1), (82, 224, 1), (88, 190)), WHT, .68, 9, .5)
    slR = arm(c, 1, U, ((156, 142), (176, 146), (188, 164), (193, 194), (195, 216), (190, 224, 1), (160, 224, 1), (154, 190)), WHT, .56, 9, .5)
    armL = panel(c, P((54, 222, 1), (80, 222, 1), (78, 240, 1), (56, 240, 1)), SK, .7, 5, .5); armR = panel(c, P((162, 222, 1), (188, 222, 1), (186, 240, 1), (164, 240, 1)), SK, .6, 5, .5)
    for a, b, y in ((49, 84, 214), (159, 194, 214)): panel(c, P((a, y, 1), (b, y, 1), (b + 1, y + 11, 1), (a - 1, y + 11, 1)), WHT, .72, 4, .4)
    sh = panel(c, P((98, 140, 1), (84, 142), (80, 170), (82, 240, 1), (160, 240, 1), (162, 170), (158, 142), (146, 138, 1), (122, 158)), WHT, .70, 10, .4)
    folds(c, slL, [[(84, 164), (74, 174), (60, 172)], [(84, 188), (70, 196), (54, 190)], [(82, 206), (70, 210), (56, 208)]], WHT[1], WHT[4], 1.4); folds(c, slR, [[(158, 164), (168, 174), (184, 172)], [(156, 188), (172, 196), (190, 190)], [(160, 206), (174, 210), (188, 208)]], WHT[1], WHT[4], 1.4)
    folds(c, sh, [[(112, 170), (118, 180), (116, 196)], [(132, 168), (128, 182), (132, 196)]], WHT[2], None, 1.1)
    # waistcoat
    vL = panel(c, P((92, 143, 1), (84, 146), (80, 172), (84, 206), (82, 240, 1), (122, 240, 1), (121, 200, 1), (104, 172)), V, .56, 8, .6); vR = panel(c, P((151, 141, 1), (158, 146), (162, 172), (158, 206), (160, 240, 1), (121, 240, 1), (121, 200, 1), (140, 172)), V, .46, 8, .6)
    for m, q in ((vL, ((92, 143), (104, 172), (121, 200))), (vR, ((151, 141), (140, 172), (121, 200)))): c.put(c.ln(*q, w=2.4), V[4], m); c.put(c.ln(*q, w=1), V[0], m)
    for y in (208, 220, 232): c.put(c.rect(117, y, 3, 3), '#e8a830'); c.put(c.rect(117, y, 1, 1), '#fff8d0'); c.put(c.rect(119, y + 2, 1, 1), '#5a3418')
    c.put(c.ln((88, 192), (98, 190), w=1.2), V[0], vL); c.put(c.rect(90, 183, 2, 9), GRY[3]); c.put(c.rect(94, 185, 2, 7), '#ff5c8a')
    # neckerchief
    sc = panel(c, P((104, 122, 1), (120, 131), (137, 121, 1), (146, 136), (130, 144), (122, 146), (110, 145), (97, 138)), TE, .60, 5, .7); kn = panel(c, P((116, 139), (127, 139), (127, 149), (117, 149)), TE, .7, 3, .7)
    t1 = panel(c, P((119, 148, 1), (108, 160), (106, 174, 1), (118, 166), (122, 150, 1)), TE, .56, 4, .7); t2 = panel(c, P((123, 148, 1), (134, 158), (138, 170, 1), (126, 166), (121, 150, 1)), TE, .48, 4, .7)
    folds(c, sc, [[(106, 128), (112, 136), (118, 140)], [(134, 127), (130, 136), (126, 140)]], TE[1], TE[4], 1.1)
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#140c20', brows='#201c30', lip='#cc6470', kind='soft')
    with Over(c, face, SK) as h:
        A = lambda *a, **k: h(lock(c, R, *a, **k))
        cap = c.m(P((92, 68, 1), (87, 52), (92, 35), (108, 23), (126, 19), (143, 24), (155, 38), (157, 56), (151, 72, 1), (147, 54), (134, 42), (110, 43), (98, 54)))
        c.shade(cap, R, .46 + .3 * c.vol(cap, 7), .12); outline(c, cap, R[0]); h(cap)
        A([(150, 46), (156, 60), (153, 78), (157, 98)], [4, 5, 4, .4], 161, base=.46)
        A([(94, 48), (86, 64), (88, 84), (82, 104)], [4, 5.5, 5, .4], 162, base=.5)
        A([(118, 22), (100, 32), (91, 48), (91, 72)], [5, 8, 6, .4], 163, base=.52)
        A([(118, 22), (106, 36), (100, 50), (99, 68)], [4, 7, 5.5, .4], 164, base=.54)
        A([(120, 21), (142, 30), (153, 46), (149, 72)], [5, 9, 7, .4], 165, base=.52)
        A([(119, 21), (136, 34), (145, 50), (140, 68)], [4, 7.5, 6, .4], 166, base=.52)
        A([(119, 22), (128, 36), (133, 50), (129, 64)], [3, 6.5, 5, .4], 167, base=.54)
        A([(118, 22), (116, 38), (112, 52), (106, 63)], [3, 6, 4.6, .4], 168, base=.54)
        A([(118, 22), (121, 38), (121, 50), (117, 60)], [2, 4.5, 3.6, .4], 169, base=.56)
        A([(128, 20), (138, 14), (148, 20)], [2, 2.4, .4], 170, hl=None, base=.4)
    # hair tie, ear studs
    tie = panel(c, P((139, 21), (148, 18), (152, 26), (144, 31)), TE, .6, 3, .8)
    c.put(c.rect(151, 88, 2, 2), '#e8f4ff'); c.put(c.rect(152, 84, 1, 1), '#49e2ff')
    c.unpose()
    neon(c, kl=.42, kr=.5)
    return c


CAST = dict(iskra=iskra, teta=teta, grach=grach, yuno=yuno, krein=krein, savva=savva, tamara=tamara, yana=yana)


if __name__ == '__main__':
    S = '/tmp/claude-0/s/540983009601/scratchpad/'
    names = [n for n in sys.argv[1].split(',')]
    exs = sys.argv[2].split(',') if len(sys.argv) > 2 else ['norm', 'smile']
    sc = int(sys.argv[3]) if len(sys.argv) > 3 else 4
    out = Image.new('RGBA', (W * len(exs), H * len(names)))
    for j, n in enumerate(names):
        for i, x in enumerate(exs):
            q = x.split(':')
            out.paste(CAST[n](q[0], int(q[1]) if len(q) > 1 and q[1] != 'b' else 0, q[-1] == 'b').img(), (W * i, H * j))
    show(out, sc, S + 'cast.png')
    im = out  # contact sheet: two rows of the cast side by side when four are given
    if len(names) == 4:
        w, h = im.size
        o = Image.new('RGBA', (w * 2, h // 2)); o.paste(im.crop((0, 0, w, h // 2)), (0, 0)); o.paste(im.crop((0, h // 2, w, h)), (w, 0))
        show(o, 2, S + 'cast.png')
