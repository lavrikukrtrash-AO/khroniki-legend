"""Second half of the cast: Marko, Gvozd, Ada and Boris the vending machine."""
from chars import *
import chars
from kit import *
from scenes import glow

FACE.update(
    marko=dict(
        norm=dict(m='smile', mw=.9, lid=.72, low=.08, rot=-3),
        hum=dict(m='smile', mw=.7, lid='shut', rot=-9, dy=1, by=1.6, tilt=-.3, notes=1),
        laugh=dict(m='laugh', mw=1.1, lid='arc', low=.2, rot=7, dy=-1, by=1.8),
        cool=dict(m='smirkL', lid=.60, low=.1, rot=5, L=dict(by=2.2), R=dict(lid='arc', by=.4)),
        sad=dict(m='flat', mw=.7, lid=.44, lookd=.2, tilt=-.8, rot=6, dy=5),
        deep=dict(m='press', mw=.8, lid=.70, tilt=.35, by=-.3, rot=0, dy=1),
        wow=dict(m='grin', lid=1.2, by=3.4, dy=-2, spark=1),
        soft=dict(m='smile', mw=.8, lid=.62, low=.2, tilt=-.4, rot=-6, blush=1)),
    gvozd=dict(
        norm=dict(m='sneerR', mw=.85, lid=.66, tilt=.35, rot=3, R=dict(by=1.2, tilt=.1)),
        grin=dict(m='fang', mw=1.05, lid=.82, low=.1, tilt=.3, rot=-5, by=.6),
        rage=dict(m='grit', mw=1.1, lid=.86, tilt=1.3, by=-1.8, iris=.8, dy=3),
        laugh=dict(m='laugh', mw=1.15, lid='sq', rot=8, by=1.2),
        shy=dict(m='pout', lid=.60, look=.26, lookd=.08, tilt=-.3, blush=2, rot=-7, dy=2),
        soft=dict(m='smirkR', mw=.8, lid=.68, low=.12, tilt=-.35, rot=5, blush=.6),
        sad=dict(m='press', lid=.56, lookd=.14, tilt=-.8, rot=-4, dy=4),
        wow=dict(m='o', lid=1.2, by=3.0, iris=.85, dy=-1)),
    ada=dict(
        norm=dict(m='thin', mw=.72, lid=.62, curve=1.5),
        arch=dict(m='thin', mw=.6, lid=.54, rot=-3, dy=-1, curve=1.5, L=dict(by=-.2), R=dict(by=3.6)),
        smile=dict(m='smirkL', mw=.8, lid=.56, low=.1, rot=4, curve=1.5, by=.4),
        amused=dict(m='smile', mw=.8, lid='shut', rot=5, dy=1, curve=1.6, by=1.4),
        icy=dict(m='press', mw=.7, lid=.50, tilt=.8, by=-.8, dy=2, curve=1.2),
        tired=dict(m='flat', mw=.7, lid=.46, lookd=.12, tilt=-.5, rot=-5, dy=4, lensoff=1),
        shock=dict(m='o', lid=1.16, iris=.8, by=2.6, dy=-1),
        warm=dict(m='smile', mw=.9, lid=.62, low=.18, tilt=-.35, rot=7, blush=1, lensoff=1)),
    boris=dict(norm={}, happy=dict(rot=-2), sad=dict(rot=2, dy=3), love=dict(rot=-3), error=dict(rot=3), think=dict(rot=1), wow=dict(dy=-2), sale={}),
)


def marko(ex='norm', op=0, blink=False):
    e = mood('marko', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    R = ramp('#140a14', '#2a161e', '#46262a', '#6a3c34', '#94604a', '#c89470')
    IR = ramp('#1c0c0c', '#4a2010', '#8c4a18', '#cc8430', '#f8d080')
    S = ramp('#0c2a38', '#125060', '#1c7c84', '#38acA0', '#78d8bc', '#c4f8dc')
    G = ramp('#5a3418', '#a86c20', '#e8a830', '#ffe07a')
    SK = SKIN['brown']
    turn()
    # back dreads
    for i, (x, tx, ty) in enumerate(((90, 74, 142), (97, 84, 152), (104, 94, 146), (138, 150, 146), (146, 162, 154), (153, 174, 140))):
        lock(c, R, [(x, 50), (x + (tx - x) * .5, 96), (tx, ty)], [5, 6, 5, 3], 200 + i, hl=None, base=.34)
    face = c.m(P(*FACES['m']))
    c.unpose()
    U = {'cool': {1: 'up'}, 'hum': {1: 'up'}, 'soft': {1: 'up'}}.get(ex, {})
    post(.95, .19, 4, .07, .90)
    nk = neck(c, SK, face, wide=3)
    # white tank, open shirt
    tk = panel(c, P((96, 146, 1), (108, 164), (122, 168), (136, 162), (148, 144, 1), (158, 170), (156, 240, 1), (88, 240, 1), (86, 170)), WHT, .66, 10, .4)
    folds(c, tk, [[(108, 196), (118, 204), (120, 220)], [(138, 192), (130, 204), (134, 222)]], WHT[1], WHT[4], 1.1)
    c.put(c.ln((100, 148), (114, 172), (122, 178), w=1.1), G[2]); c.put(c.ln((145, 147), (132, 172), (122, 178), w=1.1), G[1])
    pd = c.m(P((122, 176, 1), (127, 183), (122, 190), (117, 183))); c.shade(pd, G, .6 + .5 * c.vol(pd, 2)); c.put(edge(pd), G[0])
    slL = arm(c, -1, U, ((80, 142), (58, 149), (45, 168), (39, 198), (38, 240, 1), (82, 240, 1), (86, 190)), S, .56, 10, .55)
    slR = arm(c, 1, U, ((166, 142), (188, 148), (202, 168), (208, 198), (210, 240, 1), (164, 240, 1), (160, 190)), S, .46, 10, .55)
    boL = panel(c, P((97, 138, 1), (78, 143), (73, 166), (74, 240, 1), (104, 240, 1), (102, 200), (96, 164)), S, .60, 8, .5)
    boR = panel(c, P((148, 136, 1), (168, 142), (174, 166), (173, 240, 1), (140, 240, 1), (144, 200), (150, 162)), S, .50, 8, .5)
    A = slL | slR | boL | boR
    # hibiscus print
    for i, (x, y, r) in enumerate(((60, 172, 8), (50, 206, 7), (74, 226, 7), (84, 178, 6), (90, 212, 8), (156, 186, 7), (163, 222, 8), (188, 176, 8), (200, 210, 7), (180, 230, 6), (68, 152, 5), (176, 152, 5))):
        col = ('#ff7a4c', '#ffc04c', '#ff5c8a')[i % 3]
        for k in range(5):
            a = k * 1.2566 + i; q = c.m(ell(x + math.cos(a) * r * .55, y + math.sin(a) * r * .55, r * .42, r * .42)) & A; c.put(q, mix(col, '#2a0c3a', .30 if x > 150 else .08)); c.put(q & shift(~q, 1, 1), mix(col, '#ffffff', .25))
        c.put(c.m(ell(x, y, 1.6, 1.6)) & A, '#fff0a0')
        q = c.ln((x + r, y + r * .6), (x + r * 1.7, y + r * 1.1), w=2.6) & A; c.put(q, S[4])
    for m in (slL, slR, boL, boR): outline(c, m, S[0])
    folds(c, slL, [[(82, 162), (68, 172), (50, 170)], [(82, 190), (66, 200), (44, 194)], [(80, 216), (64, 224), (42, 220)]], S[0], S[4], 1.4)
    folds(c, slR, [[(164, 162), (180, 172), (198, 170)], [(164, 190), (182, 200), (204, 194)], [(166, 216), (184, 224), (206, 220)]], S[0], S[4], 1.4)
    colL = panel(c, P((99, 124, 1), (88, 128), (80, 144, 1), (92, 162, 1), (102, 146)), S, .72, 5, .6); colR = panel(c, P((147, 122, 1), (158, 126), (168, 142, 1), (154, 161, 1), (146, 144)), S, .60, 5, .6)
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#140810', brows='#1c0e14', shape='m', lip=SK[3], brow_th=1.15, kind='almond')
    # goatee
    gt = c.m(P((104, 108), (110, 112), (118, 112), (124, 108), (122, 119), (114, 122), (106, 118))) & face; c.shade(gt, R, .36 + .25 * c.vol(gt, 3), .2)
    ms = c.m(P((104, 100), (114, 98), (125, 100), (124, 101.6), (114, 100), (105, 101.6))) & face; c.put(ms, R[2])
    with Over(c, face, SK) as h:
        cap = c.m(P((89, 74, 1), (84, 54), (90, 34), (106, 21), (124, 18), (144, 24), (157, 40), (158, 60), (152, 76, 1), (150, 58), (140, 46), (106, 46), (94, 58)))
        c.shade(cap, R, .5 + .3 * c.vol(cap, 7), .12); outline(c, cap, R[0]); h(cap)
        for i, (q, w_) in enumerate((([(96, 34), (86, 56), (82, 84), (86, 112), (80, 132)], [4, 5, 5, 5, 3]), ([(102, 28), (90, 44), (90, 70), (88, 92)], [4, 5, 4.6, 2.6]), ([(150, 32), (161, 56), (163, 84), (158, 112), (164, 134)], [4, 5, 5, 5, 3]), ([(144, 28), (155, 44), (155, 70), (157, 94)], [4, 5, 4.6, 2.6]),
                                     ([(112, 22), (102, 36), (98, 52), (97, 66)], [4, 5, 4.6, 2.4]), ([(134, 22), (144, 36), (147, 52), (147, 66)], [4, 5, 4.6, 2.4]))):
            m = h(lock(c, R, q, w_, 210 + i, base=.56, hl=(.18, .36), hi=.4))
            sp = sample(q, 40)
            for t in (.3, .45, .6, .75, .9):  # twisted texture
                p_ = sp[int(t * (len(sp) - 1))]; c.put(c.ln((p_[0] - 4, p_[1] - 2), (p_[0] + 4, p_[1] + 2), w=.9), R[1], m)
        # head wrap
        bn = c.m(P((86, 58, 1), (90, 44), (106, 36), (124, 34), (144, 38), (156, 50), (157, 62, 1), (146, 54), (124, 49), (104, 51), (92, 60))); c.shade(bn, ramp('#4a1418', '#8c2c24', '#d05830', '#f48c40', '#ffc070'), .58 + .4 * c.vol(bn, 5), .15); outline(c, bn, '#30080c'); h(bn)
        for q in (((96, 52), (112, 43), (128, 41)), ((112, 50), (130, 45), (148, 48))): c.put(c.ln(*q, w=1.1), '#8c2c24', bn)
        for x in range(94, 156, 8): c.put(c.rect(x, 47 - abs(x - 124) // 14 + abs(x - 124) // 6, 2, 2), '#ffe0a0', bn)
        # top knot
        for i, (tx, ty) in enumerate(((104, 10), (116, 5), (130, 6), (142, 12))): h(lock(c, R, [(124, 30), ((124 + tx) / 2, 16), (tx, ty)], [4, 5, 3], 230 + i, base=.52, hl=(.4, .7), hi=.36))
    for x, y in ((83, 100), (160, 98), (87, 78)): q = c.m(L((x - 4, y), (x + 4, y), (x + 4, y + 4), (x - 4, y + 4))); c.shade(q, G, .8 - (c.X - x + 4) / 12); c.put(edge(q) & (c.Y > y + 3), G[0])
    c.put(c.ln((152, 92), (155.5, 96), (152, 100), (148.5, 96), w=1.1, close=True), G[2])
    if e.get('notes'):
        for x, y, col in ((168, 62, '#7ce8f0'), (180, 44, '#ff8ab0')):
            c.put(c.m(ell(x, y, 2.6, 2)), col); c.put(c.rect(x + 1, y - 9, 1, 9), col); c.put(c.rect(x + 1, y - 9, 4, 2), col)
    c.unpose()
    if ex == 'cool':
        lift(c, S, 1, 'point', 178, 142, SK, -8, 1.05, (14, 12.5, 9.5), .52)
    if ex in ('hum', 'soft'):
        lift(c, S, 1, 'soft', 176, 146, SK, -6, 1.05, (14, 12.5, 9.5), .52)
    chars.neon(c, kl=.42, kr=.5)
    return c


def gvozd(ex='norm', op=0, blink=False):
    e = mood('gvozd', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    R = ramp('#0c2c1c', '#146034', '#1fa04a', '#54d85c', '#a8f86c', '#f0ffb0')
    SH = ramp('#1c1428', '#30263c', '#4a3e54')
    IR = ramp('#241a30', '#544868', '#8c84a4', '#c4c4d8', '#ffffff')
    LT = ramp('#0c0814', '#1a1220', '#2c2030', '#443246', '#66506a', '#94809c')
    SK = SKIN['fair']
    turn(); face = c.m(P(*FACES['f'])); c.unpose()
    U = {'norm': {1: 'fold', -1: 'fold'}, 'sad': {1: 'fold', -1: 'fold'}, 'rage': {1: 'up'}, 'grin': {1: 'up'}, 'shy': {1: 'up'}}.get(ex, {})
    post(.90, .20, 5, -.04, .68, .16)
    nk = neck(c, SK, face, wide=2)
    # bare strong arms
    aL = arm(c, -1, U, ((86, 146), (64, 150), (50, 166), (47, 194), (52, 240, 1), (80, 240, 1), (86, 200)), SK, .70, 8, .5)
    aR = arm(c, 1, U, ((156, 146), (178, 149), (192, 166), (195, 194), (190, 240, 1), (162, 240, 1), (156, 200)), SK, .60, 8, .5)
    for q in (((58, 196), (66, 206), (78, 204)), ((62, 168), (70, 180), (68, 194))): c.put(c.ln(*q, w=1), SK[2], aL)
    for q in (((184, 196), (176, 206), (164, 204)), ((180, 168), (172, 180), (174, 194))): c.put(c.ln(*q, w=1), SK[2], aR)
    # tattoos: gears on one arm, a swallow and bolts on the other
    ink = '#2c5c74'
    gx, gy = 58, 190
    c.put(edge(c.m(ell(gx, gy, 8, 8))) & aL, ink); c.put(edge(c.m(ell(gx, gy, 3, 3))) & aL, ink)
    for k in range(8): c.put(c.seg((gx + 8 * math.cos(k * .785), gy + 8 * math.sin(k * .785)), (gx + 11 * math.cos(k * .785), gy + 11 * math.sin(k * .785))), ink, aL)
    for q in (((50, 214), (58, 220), (66, 214), (74, 220)), ((50, 219), (58, 225), (66, 219), (74, 225))): c.put(c.ln(*q, w=1.2), ink, aL)
    for q in (((170, 178), (180, 184), (190, 176)), ((180, 184), (178, 194), (172, 198)), ((180, 184), (184, 194), (188, 196))): c.put(c.ln(*q, w=1.6), ink, aR)
    for i in range(3): c.put(edge(c.m(ell(172 + i * 9, 214, 3, 3))), '#a83c50', aR)
    # tank + leather vest
    TK = ramp('#3a2c56', '#7a6a9c', '#b3a6cc', '#dcd4e8', '#f7f3fb'); tp = panel(c, P((94, 150, 1), (108, 160), (124, 162), (140, 158), (150, 148, 1), (160, 180), (158, 240, 1), (86, 240, 1), (84, 180)), TK, .60, 11, .45)
    for y, w_ in ((168, 18), (174, 24)): c.put(c.rect(122 - w_ // 2, y, w_, 3) & (np.random.RandomState(5).rand(H, W) < .82), '#c82c48', tp)
    bust(c, tp, TK, 185, 15.5, 14.5, 13.5, line=1.2)
    folds(c, tp, [[(106, 206), (118, 212), (134, 207)], [(108, 224), (122, 230), (138, 224)]], WHT[1], WHT[4], 1.1)
    vL = panel(c, P((95, 140, 1), (80, 145), (73, 160), (72, 186), (76, 240, 1), (106, 240, 1), (103, 210), (92, 186), (95, 164)), LT, .54, 7, .7)
    vR = panel(c, P((149, 138, 1), (162, 144), (170, 160), (171, 186), (167, 240, 1), (137, 240, 1), (140, 210), (151, 186), (149, 164)), LT, .46, 7, .7)
    for q in (((96, 142), (95, 164), (92, 186), (103, 210), (106, 240)), ((148, 140), (149, 164), (151, 186), (140, 210), (137, 240))):
        c.put(c.ln(*q, w=3), LT[1]); c.put(c.ln(*q, w=1) & (np.floor(c.Y) % 3 != 0), GRY[3])
    for i in range(6): 
        for x, y in ((81 + i * 2.4, 150 + i * 1.2), (162 - i * 2.4, 149 + i * 1.2)): c.put(c.rect(x, y, 2, 2), GRY[4]); c.put(c.rect(x + 1, y + 1, 1, 1), GRY[2])
    for x, y in ((84, 176), (92, 190), (156, 178)): q = c.m(ell(x, y, 4, 4)); c.put(q, ('#e8b050', '#c8303c', '#38a0a8')[int(x) % 3]); c.put(edge(q), LT[0]); c.put(c.rect(x - 1, y - 1, 2, 2), '#fff4d0')
    # spiked choker
    ch = c.m(P((106, 124), (120, 131), (136, 123), (137, 130), (121, 138), (106, 131))); c.put(ch & nk, LT[1]); c.put(ch & nk & ~shift(ch, 0, 1), LT[4])
    for x, y in ((108, 131), (114, 134), (121, 135), (128, 133), (134, 130)): c.put(c.m(L((x - 1.6, y - 1), (x + 1.6, y - 1), (x, y + 6))), GRY[4]); c.put(c.rect(x, y, 1, 4), GRY[2])
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#140c1c', brows='#1a5030', paint='#5c2848', eh=12.4, brow_th=1.25, kind='cat')
    # brow slit, piercings, grease
    c.put(c.ln((138, 62), (140, 70), w=1.5), SK[4]); 
    for x, y in ((90.5, 68), (90, 71), (152, 80), (153, 84), (152, 88)): c.put(c.rect(x, y, 2, 2), GRY[4])
    [c.put(c.rect(x, y, 1, 1), GRY[4]) for x, y in ((111, 94), (112, 95), (113, 95), (114, 94), (110, 104))]
    gm = c.m(P((130, 94), (140, 90), (142, 93), (132, 98))) & face; c.blend(gm, '#2c2438', .42)
    if e.get('tears') or ex == 'sad' and e['dr'] >= 1: tear(c, 101, 85, 9); tear(c, 135, 84, 10)
    with Over(c, face, SK) as h:
        # shaved sides
        sd = c.m(P((90, 74, 1), (85, 56), (90, 38), (106, 28), (140, 28), (155, 42), (157, 60), (151, 76, 1), (149, 60), (138, 48), (104, 48), (94, 60))); c.shade(sd, SH, .5 + .3 * c.vol(sd, 6) + (c.B * .3), .6); outline(c, sd, SH[0]); h(sd)
        for q in (((149, 50), (155, 56)), ((148, 55), (154, 61))): c.put(c.ln(*q, w=1.3), SK[3], sd)
        # mohawk fan
        for i, (q, w_) in enumerate((([(140, 44), (156, 26), (176, 22), (186, 36)], [4, 9, 8, .4]), ([(136, 42), (150, 18), (170, 6), (184, 12)], [4, 10, 8, .4]), ([(130, 42), (138, 12), (154, -4), (168, -4)], [4, 10, 8, .4]), ([(124, 42), (124, 12), (134, -6), (148, -12)], [4, 10, 8, .4]),
                                     ([(118, 44), (108, 20), (112, 0), (122, -10)], [4, 9, 8, .4]), ([(112, 46), (98, 32), (94, 14), (102, 2)], [4, 8, 7, .4]))):
            h(lock(c, R, [(x, y + 10) for x, y in q], w_, 240 + i, base=.56, hl=(.45, .68), hi=.42))
        for i, (q, w_) in enumerate((([(122, 40), (106, 42), (96, 54), (92, 68)], [5, 7, 5, .4]), ([(124, 40), (112, 48), (106, 60)], [4, 6, .4]), ([(126, 40), (122, 52), (116, 62)], [4, 5, .4]))): h(lock(c, R, q, w_, 250 + i, base=.6, hl=(.2, .45), hi=.42))
    c.unpose()
    if ex in ('norm', 'sad'): crossed(c, SK, SK, bare=True, w=10.5, hk=.92)
    if ex == 'rage':
        lift(c, SK, 1, 'fist', 174, 142, SK, -6, .98, (11, 10.5, 7.5), .60, bare=True); q = c.m(ribbon([(176.5, 151), (174.6, 143)], [8.8, 8.2], 8)[0]); panel(c, q, LT, .5, 3, .6)
    if ex == 'grin':
        lift(c, SK, 1, 'thumb', 176, 152, SK, -2, .98, (11, 10.5, 7.5), .60, bare=True); q = c.m(ribbon([(178.4, 161), (176.6, 153)], [8.8, 8.2], 8)[0]); panel(c, q, LT, .5, 3, .6)
    if ex == 'shy':
        lift(c, SK, 1, 'soft', 163, 134, SK, -8, .94, (11, 10.5, 7.5), .60, bare=True)
    chars.neon(c, kl=.42, kr=.5)
    return c


def ada(ex='norm', op=0, blink=False):
    e = mood('ada', ex)
    c = Cv(W, H)
    turn = lambda k=0: c.pose(e['rot'], e['dx'], e['dy'] + k)
    R = ramp('#0a0814', '#161226', '#28203c', '#403458', '#685884', '#b0a0c8')
    WH = ramp('#5a5478', '#8c88a8', '#bcbad0', '#e2e2ee', '#ffffff', '#ffffff')
    IR = ramp('#1c0c24', '#40204c', '#744080', '#b478b8', '#f0c8ec')
    B = ramp('#22060f', '#420c1e', '#6c142c', '#98243c', '#c44854', '#ec8480')
    G = ramp('#5a3418', '#a86c20', '#e8a830', '#ffe07a')
    SK = SKIN['pale']
    turn()
    bm = c.m(P((82, 60), (88, 36), (108, 22), (134, 21), (154, 34), (162, 60), (164, 96), (160, 120, 1), (146, 116), (96, 108), (84, 110, 1), (80, 86))); c.shade(bm, R, .2, .1); outline(c, bm, R[0])
    face = c.m(P(*FACES['f'])); c.unpose()
    U = {'arch': {1: 'up'}, 'smile': {1: 'up'}, 'tired': {1: 'up'}, 'icy': {1: 'fold', -1: 'fold'}}.get(ex, {})
    post(.88, .10, 5, .03, .66, .20)
    nk = neck(c, SK, face)
    # jabot blouse
    bl = panel(c, P((98, 140, 1), (110, 146), (134, 144), (146, 138, 1), (152, 170), (134, 240, 1), (108, 240, 1), (92, 170)), WHT, .72, 9, .4)
    for i, (y, w_) in enumerate(((150, 15), (164, 18), (178, 17), (192, 13), (205, 9))):
        q = c.m(P((121 - w_, y - 4), (121 - w_ * .5, y - 7), (121, y - 5), (121 + w_ * .5, y - 7), (121 + w_, y - 4), (121 + w_ * .8, y + 6), (121 + w_ * .35, y + 3), (121, y + 9), (121 - w_ * .4, y + 3), (121 - w_ * .8, y + 6))); c.shade(q, WHT, .70 + .5 * c.vol(q, 4) - .1 * (c.X > 124), .15); outline(c, q, WHT[1])
        for d in (-.55, -.15, .25, .6): c.put(c.ln((121 + w_ * d, y - 4), (121 + w_ * d * 1.1, y + 4), w=.9), WHT[2], q)
    # suit with sharp shoulders
    slL = arm(c, -1, U, ((84, 142, 1), (58, 143, 1), (50, 162), (48, 196), (47, 240, 1), (80, 240, 1), (87, 190)), B, .56, 8, .6)
    slR = arm(c, 1, U, ((158, 142, 1), (185, 142, 1), (193, 162), (195, 196), (196, 240, 1), (164, 240, 1), (156, 190)), B, .46, 8, .6)
    boL = panel(c, P((95, 140, 1), (82, 143), (74, 166), (74, 188), (82, 240, 1), (122, 240, 1), (112, 210), (98, 176)), B, .60, 8, .5)
    boR = panel(c, P((148, 138, 1), (160, 142), (169, 166), (169, 188), (161, 240, 1), (118, 240, 1), (130, 210), (145, 176)), B, .50, 8, .5); bust(c, boL | boR, B, 186, 19, 17, 15, gap=False, line=1.4)
    lpL = panel(c, P((95, 142, 1), (80, 150, 1), (72, 167, 1), (87, 169, 1), (82, 178, 1), (96, 200), (116, 224, 1), (104, 178)), B, .76, 5, .5); lpR = panel(c, P((148, 140, 1), (162, 149, 1), (171, 166, 1), (157, 168, 1), (162, 177, 1), (147, 200), (124, 224, 1), (139, 177)), B, .64, 5, .5)
    folds(c, slL, [[(84, 172), (72, 180), (54, 178)], [(84, 198), (70, 206), (50, 202)], [(82, 222), (66, 228), (50, 224)]], B[0], B[4], 1.3); folds(c, slR, [[(158, 172), (172, 180), (190, 178)], [(158, 198), (174, 206), (193, 202)], [(162, 222), (176, 228), (194, 224)]], B[0], B[3], 1.3)
    br = c.m(ell(94, 160, 4.4, 4.4)); c.shade(br, G, .6 + .6 * c.vol(br, 2)); c.put(edge(br), G[0]); c.put(c.rect(93, 159, 2, 2), '#7c1430')
    # high collar and pearls
    hc = c.m(P((106, 118, 1), (120, 126), (136, 117, 1), (139, 134), (122, 143), (104, 135))); c.shade(hc, WHT, .78 + .4 * c.vol(hc, 5), .12); outline(c, hc, WHT[1]); c.put(shift(face, 1, 6) & hc, WHT[2])
    for i in range(11):
        t = i / 10; x, y = 105 + 33 * t, 137 + 8 * math.sin(math.pi * t); q = c.m(ell(x, y, 2.1, 2.1)); c.put(q, '#e8e0f0'); c.put(c.rect(x - 1, y - 1, 1, 1), '#ffffff'); c.put(c.rect(x, y + 1, 1, 1), '#8c7ca4')
    turn()
    face = head(c, SK, e, op, blink, IR, lash='#120818', brows='#1c1428', paint='#c41c3c', eh=11.4, ew=(16, 18), brow_th=.9, kind='narrow')
    c.put(c.rect(128, 98, 1, 1), '#3c1830'); 
    for q in (((93, 83), (95, 86)), ((142, 81), (140, 84)), ((108, 95), (106, 100))): c.put(c.ln(*q, w=.9), SK[3], face)
    # smoky eyeshadow
    if not blink and isinstance(e['lid'], float):
        for x, w_ in ((103, 8), (131, 9)): c.blend(c.m(ell(x, 71.5, w_, 3)) & face & (c.rgb == SK[4]).all(-1), '#7c3c7c', .32)
    with Over(c, face, SK) as h:
        cap = c.m(P((90, 70, 1), (84, 54), (88, 36), (106, 22), (126, 18), (146, 24), (158, 40), (160, 62), (153, 74, 1), (149, 56), (134, 40), (112, 38), (98, 50))); c.shade(cap, R, .5 + .3 * c.vol(cap, 7), .12); outline(c, cap, R[0]); h(cap)
        h(lock(c, R, [(94, 44), (84, 62), (82, 84), (90, 108)], [5, 8, 8, 2], 260, base=.52, hl=(.2, .34)))
        h(lock(c, R, [(150, 42), (163, 64), (164, 96), (152, 130)], [6, 10, 10, 2], 261, base=.46, hl=(.18, .30)))
        h(lock(c, R, [(146, 42), (155, 64), (154, 90), (146, 118)], [4, 6, 6, 1], 262, base=.48, hl=(.18, .30)))
        h(lock(c, R, [(112, 22), (96, 30), (88, 48), (90, 72)], [5, 8, 6, .5], 263, base=.54, hl=(.34, .52)))
        h(lock(c, R, [(112, 21), (138, 28), (154, 46), (153, 78)], [5, 10, 8, .5], 264, base=.52, hl=(.34, .5)))
        h(lock(c, R, [(112, 21), (132, 34), (146, 50), (146, 70)], [4, 8, 6, .5], 265, base=.54, hl=(.34, .5)))
        h(lock(c, WH, [(111, 21), (124, 36), (137, 48), (142, 66)], [2.4, 4.6, 4.4, .4], 266, base=.6, hl=(.3, .6)))
        h(lock(c, R, [(110, 21), (102, 36), (98, 52), (98, 66)], [4, 7, 5, .4], 267, base=.54, hl=(.34, .5)))
        if e.get('loose'): h(lock(c, R, [(114, 24), (112, 44), (118, 62), (112, 82)], [1.6, 2.4, 2, .3], 268, hl=None, base=.6)); h(lock(c, WH, [(118, 24), (122, 44), (117, 64)], [1.2, 1.8, .3], 269, hl=None, base=.6))
    # gold AR lens
    if not e.get('lensoff'):
        g = c.m(ell(130.7, 78, 11, 10)); c.blend(g, '#ffd070', .20); v = c.X + c.Y; c.blend(g & (v > 200) & (v < 204), '#fff8d8', .6); c.put(edge(g), G[2]); c.put(edge(g) & (c.Y > 82), G[1]); c.put(c.ln((141, 82), (148, 100), (146, 124), w=1), G[2])
        for i in range(3): c.put(c.rect(134, 72 + i * 2, 5 - i, 1), '#fff0a8')
    else: c.put(c.ln((148, 100), (146, 124), w=1), G[2]); c.put(edge(c.m(ell(145, 132, 6, 6))), G[2])
    c.put(c.rect(152, 90, 3, 3), '#f4ecf8'); c.put(c.rect(152, 86, 2, 3), G[2])
    c.unpose()
    if ex == 'arch':
        lift(c, B, 1, 'soft', 157, 140, SK, -8, .88, (11.5, 10.5, 8), .52, WHT)
    if ex == 'smile':
        lift(c, B, 1, 'point', 170, 146, SK, 2, .9, (11.5, 10.5, 8), .52, WHT)
    if ex == 'icy': crossed(c, B, SK, WHT, w=11, hk=.88)
    if ex == 'tired':
        lift(c, B, 1, 'open', 158, 118, SK, -28, .88, (11.5, 10.5, 8), .52, WHT)
    chars.neon(c, kl=.4, kr=.5)
    return c


def boris(ex='norm', op=0, blink=False):
    """The vending machine from across the street. His face is a screen."""
    e = mood('boris', ex)
    d = e['dr']
    c = Cv(W, H)
    c.pose(e['rot'], e['dx'], e['dy'], 120, 236)
    C = ramp('#08222c', '#0e4450', '#157080', '#28a4ac', '#6cdcd8', '#d0fff8')
    M = ramp('#141230', '#2c2a50', '#504e7c', '#8482ac', '#bcbcd8', '#f0f0ff')
    bd = c.m(P((44, 40, 1), (48, 30, 1), (192, 30, 1), (196, 40, 1), (196, 244, 1), (44, 244, 1))); v = (c.X - 44) / 152
    c.shade(bd, C, .66 - .38 * v + .16 * (np.abs(v - .06) < .025), .3); c.put(edge(bd), C[0])
    c.put(c.rect(188, 42, 2, 200), C[1]); c.put(c.rect(50, 42, 2, 200), C[4])
    # lit sign, crossed out with tape
    sg = c.m(L((56, 14), (184, 14), (188, 32), (52, 32))); c.shade(sg, ramp('#8cecf0', '#d8ffff'), .6 - (c.Y - 14) / 40, .3); c.put(edge(sg), C[0])
    from scenes import text
    keep = c.M; c.unpose(); ox, oy = keep[0] * 74 + keep[1] * 15 + keep[2], keep[3] * 74 + keep[4] * 15 + keep[5]
    text(c, round(ox), round(oy), 'СИНТ', '#0e4450', 'press-start-2p', 16); c.pose(e['rot'], e['dx'], e['dy'], 120, 236)
    c.put(c.ln((54, 29), (186, 16), w=4.6), '#d8b048'); c.put(c.ln((54, 29), (186, 16), w=1.2), '#f8e0a0')
    # aerial
    c.put(c.ln((170, 14), (178, -4 + 2 * d), w=1.4), M[3]); c.put(c.m(ell(178, -2 + 2 * d + 2, 2.6, 2.6)), {'love': '#ff5c9a', 'error': '#ff3c3c'}.get(ex, '#ffd04c'))
    # screen face
    fr = c.m(P((58, 44, 1), (182, 44, 1), (184, 122, 1), (56, 122, 1))); c.shade(fr, M, .5 - .2 * v, .2); c.put(edge(fr), M[0])
    sc = c.m(P((64, 52), (120, 48), (176, 52), (178, 84), (175, 115), (120, 118), (65, 115), (62, 84)))
    bg, fg = {'norm': ('#0c3038', '#7cf8d8'), 'happy': ('#14402c', '#b0ff8c'), 'sad': ('#101c48', '#8cb0ff'), 'love': ('#48102c', '#ff9cc4'), 'error': ('#440c10', '#ff6c5c'), 'think': ('#2c2448', '#d0b8ff'), 'wow': ('#483410', '#ffe07a'), 'sale': ('#441048', '#ffd04c')}[ex]
    if d: fg = mix(fg, '#ff8ab0', .16 * d)
    c.shade(sc, ramp(mix(bg, '#04040c', .5), bg, mix(bg, fg, .16)), .75 - np.hypot((c.X - 120) / 1.4, c.Y - 84) / 90, .4); glow(c, sc, fg, 9, .34)
    B = lambda x, y, w, h: c.put(c.rect(x, y, w, h), fg, sc)
    dy = (0, 2, 5, 9)[d]; dx = (0, 1, 3, 6)[d]
    def eye_(x, y, k):
        if blink or k == 'line': B(x - 8, y - 1, 16, 4)
        elif k == 'dot': B(x - 5, y - 10, 10, 20); B(x - 7, y - 7, 14, 14); c.put(c.rect(x - 3, y - 6, 4, 4), '#ffffff', sc)
        elif k == 'arc': [B(x + i * 4 - 2, y - 6 + abs(i) * 4, 4, 5) for i in range(-3, 4)]
        elif k == 'v': [B(x + i * 4 - 2, y + 6 - abs(i) * 4, 4, 5) for i in range(-2, 3)]
        elif k == 'x': [B(x + i * 3 - 2, y + i * 3 - 2, 4, 4) or B(x + i * 3 - 2, y - i * 3 - 2, 4, 4) for i in range(-3, 4)]
        elif k == 'heart':
            for r, row in enumerate(('.##.##.', '#######', '#######', '.#####.', '..###..', '...#...')):
                for q, ch in enumerate(row):
                    if ch == '#': B(x - 10 + q * 3, y - 9 + r * 3, 3, 3)
        elif k == 'big': c.put(edge(c.m(ell(x, y, 11, 12))) | edge(c.m(ell(x, y, 10, 11))), fg, sc); B(x - 2, y - 2, 5, 5)
        elif k == 'star':
            for i in range(5): a = -1.57 + i * 1.2566; c.put(c.ln((x, y), (x + 10 * math.cos(a), y + 10 * math.sin(a)), w=4), fg, sc)
        elif k == 'half': B(x - 7, y - 1, 14, 9); B(x - 9, y - 4, 18, 3)
        elif k == 'spiral': c.put(c.ln(*[(x + math.cos(t) * t * .62, y + math.sin(t) * t * .62) for t in np.linspace(0, 17, 60)], w=1.8), fg, sc)
    kinds = {'norm': ('dot', 'dot'), 'happy': ('arc', 'arc'), 'sad': ('half', 'half'), 'love': ('heart', 'heart'), 'error': ('x', 'x'), 'think': ('line', 'dot'), 'wow': ('big', 'big'), 'sale': ('star', 'star')}[ex]
    if d == 2 and ex in ('norm', 'think'): kinds = ('dot', 'half')
    if d == 3: kinds = {'happy': ('arc', 'spiral'), 'love': ('heart', 'spiral')}.get(ex, ('spiral', 'spiral'))
    eye_(94 - dx, 78 + dy, kinds[0]); eye_(146 + dx, 78 - dy * .6, kinds[1])
    my = 100
    if op:
        rs = np.random.RandomState(op + d * 3)
        for i in range(9): hh = (3, 6)[op - 1] * (.5 + rs.rand()); B(102 + i * 4, my - hh, 3, hh * 2)
    elif ex in ('happy', 'love', 'sale') or d >= 2 and ex == 'norm': [B(120 + i * 4 - 2, my + 4 - abs(i) * abs(i) * .8, 4, 4) for i in range(-3, 4)]
    elif ex == 'sad': [B(120 + i * 4 - 2, my - 2 + abs(i) * abs(i) * .8, 4, 4) for i in range(-3, 4)]
    elif ex == 'wow': c.put(edge(c.m(ell(120, my + 2, 6, 7))) | edge(c.m(ell(120, my + 2, 5, 6))), fg, sc)
    elif ex == 'error': [B(104 + i * 4, my + (i % 2) * 4, 4, 4) for i in range(9)]
    elif ex == 'think': [B(110 + i * 8, my + 2, 4, 4) for i in range(3)]
    else: B(108, my + 1, 24, 4)
    if ex == 'sad': B(88, 92, 3, 7); B(152, 90, 3, 7)
    if d: [B(80 - dx + i * 5, 94 + dy * .4, 3, 2) or B(152 + dx + i * 5, 94 - dy * .4, 3, 2) for i in range(3)]
    c.blend(sc & (np.floor(c.Y) % 3 == 0), '#000008', .24)
    if d >= 2:
        for y, k in ((66, 6), (90, -8), (108, 5)): 
            if d == 3 or y == 90: ys = slice(y, y + 4); ms = sc[ys] & np.roll(sc[ys], k, 1); c.rgb[ys] = np.where(ms[..., None], np.roll(c.rgb[ys], k, 1), c.rgb[ys])
    c.blend(sc & ((c.X + c.Y) > 128) & ((c.X + c.Y) < 140), '#ffffff', .16); c.put(edge(sc), M[0])
    # bow tie
    for s_ in (-1, 1): q = c.m(P((120, 130, 1), (120 + s_ * 20, 121, 1), (120 + s_ * 22, 131), (120 + s_ * 20, 141, 1))); c.shade(q, ramp('#3c0818', '#8c1838', '#d03454', '#ff7c88'), .6 + .5 * c.vol(q, 4) - .1 * s_); c.put(edge(q), '#2a0410')
    q = c.m(ell(120, 131, 4.6, 5)); c.put(q, '#d03454'); c.put(edge(q), '#2a0410')
    # window with cans
    wn = c.rect(60, 148, 88, 90); c.shade(wn, ramp('#0a2c38', '#1c7080', '#8cecf0'), .62 - (c.Y - 148) / 200, .4); c.put(edge(wn), C[0])
    rs = np.random.RandomState(3)
    for y in (152, 178, 204):
        for i in range(6):
            x = 65 + i * 14
            if (i, y) in ((2, 152), (4, 178), (1, 204)): continue
            col = ('#ff4f9a', '#ffd04c', '#6c5cf0', '#48e08c', '#ff7c4c')[(i + y) % 5]; q = c.rect(x, y, 10, 18); c.put(q, col); c.put(c.rect(x + 7, y, 3, 18), mix(col, '#140a24', .4)); c.put(c.rect(x + 1, y + 2, 1, 14), mix(col, '#ffffff', .6)); c.put(c.rect(x, y, 10, 2), '#e8f0f8'); c.put(c.rect(x + 3, y + 7, 3, 4), '#ffffff')
        c.put(c.rect(61, y + 19, 86, 2), M[4]); c.put(c.rect(61, y + 21, 86, 1), M[0])
    c.blend(wn & ((c.X - c.Y + 300) % 70 < 12), '#ffffff', .16)
    # lemon in place of one can
    q = c.m(P((98, 153), (103, 160), (98, 169), (93, 160))); c.put(q, '#ffdc4c'); c.put(edge(q), '#a87414'); c.put(c.rect(95, 157, 2, 2), '#fff6b0')
    kp = c.rect(156, 150, 26, 36); c.shade(kp, M, .5); c.put(edge(kp), M[0])
    for y in range(3): 
        for x in range(3): c.put(c.rect(160 + x * 7, 162 + y * 7, 5, 5), M[4]); c.put(c.rect(160 + x * 7, 166 + y * 7, 5, 1), M[1])
    c.put(c.rect(160, 153, 18, 6), '#0c3038'); c.put(c.rect(162, 155, 12, 2), fg); c.put(c.rect(162, 194, 14, 3), M[0]); c.put(c.rect(162, 193, 14, 1), M[5]); c.put(c.rect(158, 204, 22, 26), M[1]); c.put(edge(c.rect(158, 204, 22, 26)), M[0])
    # stickers
    st = c.m(ell(170, 217, 9, 9)); c.put(st, '#ffd04c'); c.put(edge(st), '#7c4c14'); keep = c.M; c.unpose(); text(c, round(keep[0] * 163 + keep[1] * 211 + keep[2]), round(keep[3] * 163 + keep[4] * 211 + keep[5]), 'СВОЙ', '#5a2c10')
    chars.neon(c, kl=.4, kr=.5)
    return c


CAST.update(marko=marko, gvozd=gvozd, ada=ada, boris=boris)
