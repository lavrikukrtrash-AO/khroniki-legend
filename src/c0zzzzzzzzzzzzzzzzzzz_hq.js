// c0zzzzzzzzzzzzzzzzzzz_hq: v0.9.0 the court's «Штаб» tab and the banner editor.
//  - «Штаб» in «Двор»: the hall (its level, room for people, building slots), what is being built and until which day (stop it:
//    half the gold comes back), and every building with what it gives now and next, its price and days, and why it cannot be
//    built yet. The court's banner with its blazon and «Изменить знамя…».
//  - The banner editor: the field (plain or one of nine divisions), two tinctures, a charge out of 23 (pixel art 16×16 with an
//    outline) in its own tincture, and a motto; the banner and its blazon change as you choose. The banner hangs in the court's
//    header and over the seat on the map.
//  - The banner is drawn pixel by pixel on a small canvas (cloth folds, a swallowtail, the pole) and scaled without smoothing,
//    in the same style as the portraits.
(function () {
var esc = G.esc, RL = G.RL, HQ = G.HQ;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var B = function (attrs, label, why, cls) { return '<button class="btn small' + (cls ? ' ' + cls : '') + '" ' + attrs + (why ? ' disabled title="' + esc(why) + '"' : '') + ' style="margin:4px 6px 0 0;min-height:0;padding:5px 11px">' + label + '</button>'; };

// ---------------------------------------------------------------- pixel charges, 16×16
var P = {
  wolf: ['................', '.#............#.', '.##..........##.', '.###........###.', '.####......####.', '.##############.', '################', '###..######..###', '################', '.##############.', '..############..', '...####..####...', '....###..###....', '.....######.....', '......####......', '.......##.......'],
  raven: ['................', '....###.........', '...#####........', '..##.####.......', '####.#####......', '...#########....', '....#########...', '....##########..', '.....##########.', '.....#########..', '......#######...', '.......#####....', '.......#..#.....', '.......#..#.....', '......##.##.....', '................'],
  rose: ['................', '......####......', '....##.##.##....', '...###.##.###...', '..####....####..', '..##.######.##..', '.###.##..##.###.', '.####.#..#.####.', '.####.#..#.####.', '.###.##..##.###.', '..##.######.##..', '..####....####..', '...###.##.###...', '....##.##.##....', '......####......', '................'],
  sword: ['.......##.......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '..############..', '..############..', '.......##.......', '.......##.......', '......####......', '......####......'],
  crown: ['................', '................', '................', '.#.....##.....#.', '.##...####...##.', '.##...####...##.', '.###.######.###.', '.##############.', '.##############.', '.##.##.##.##.##.', '.##############.', '.##############.', '................', '................', '................', '................'],
  tower: ['................', '..##.##..##.##..', '..############..', '..############..', '...##########...', '...####..####...', '...####..####...', '...##########...', '...##########...', '...##########...', '...####..####...', '...###....###...', '...###....###...', '..############..', '..############..', '................'],
  key: ['.....######.....', '....##....##....', '....#......#....', '....##....##....', '.....######.....', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......#####....', '.......##.......', '.......####.....', '.......###......', '................', '................'],
  skull: ['................', '.....######.....', '...##########...', '..############..', '.##############.', '.###...##...###.', '.###...##...###.', '.######..######.', '..#####..#####..', '...##########...', '....##.##.##....', '....##.##.##....', '.....######.....', '................', '................', '................'],
  sun: ['.......##.......', '.#.....##.....#.', '..#....##....#..', '...#.######.#...', '....########....', '...##########...', '..############..', '################', '################', '..############..', '...##########...', '....########....', '...#.######.#...', '..#....##....#..', '.#.....##.....#.', '.......##.......'],
  moon: ['................', '..........#####.', '........#####...', '.......####.....', '......#####.....', '......####......', '.....#####......', '.....#####......', '.....#####......', '.....#####......', '......####......', '......#####.....', '.......####.....', '........#####...', '..........#####.', '................'],
  star: ['................', '.......##.......', '.......##.......', '......####......', '......####......', '################', '.##############.', '...##########...', '....########....', '....########....', '...####..####...', '...###....###...', '..###......###..', '..##........##..', '.#............#.', '................'],
  boar: ['................', '................', '................', '.........##.##..', '..#############.', '.###############', '#.##############', '################', '.###############', '..#############.', '...###########..', '..##.##...##.##.', '..##.##...##.##.', '..#...#...#...#.', '................', '................'],
  oak: ['.....######.....', '...##########...', '..############..', '.##############.', '################', '################', '.##############.', '..############..', '....##.##.##....', '......####......', '.......##.......', '.......##.......', '.......##.......', '......####......', '....########....', '................'],
  fish: ['................', '................', '................', '................', '......#####.....', '....########..##', '..###########.##', '.#.############.', '################', '.##############.', '..###########.##', '....########..##', '......#####.....', '................', '................', '................'],
  flame: ['.......#........', '......##........', '......###.......', '.....####...#...', '....#####..##...', '...######.###...', '...##########...', '..###########...', '..####.######...', '..###..#.####...', '..###.....###...', '..####...####...', '...####.####....', '....#######.....', '.....#####......', '................'],
  eye: ['................', '................', '................', '................', '....########....', '..####....####..', '.###..####..###.', '###..######..###', '###..######..###', '.###..####..###.', '..####....####..', '....########....', '................', '................', '................', '................'],
  hammer: ['................', '...##########...', '...##########...', '...##########...', '...##########...', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '......####......', '................'],
  wheat: ['.......##.......', '......####......', '....#.####.#....', '....##.##.##....', '.....##..##.....', '...#.##..##.#...', '...##.####.##...', '....##.##.##....', '.....######.....', '.......##.......', '.......##.......', '......###.......', '.....##.##......', '.......##.......', '.......##.......', '................'],
  snake: ['................', '.......####.....', '......######....', '......##.###....', '......##........', '.......##.......', '........###.....', '.........###....', '..........##....', '.........###....', '...#....###.....', '...##..###......', '....#####.......', '.....###........', '................', '................'],
  candle: ['.......#........', '......###.......', '......###.......', '.......#........', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '......####......', '....########....', '...##########...', '................'],
  bell: ['................', '.......##.......', '......####......', '.....######.....', '....########....', '....########....', '....########....', '....########....', '....########....', '...##########...', '..############..', '.##############.', '................', '.......##.......', '................', '................'],
  stag: ['#..#........#..#', '#.##........##.#', '##.#.#....#.#.##', '.###.##..##.###.', '...####..####...', '.....######.....', '...##########...', '..###.####.###..', '....########....', '....########....', '.....######.....', '.....######.....', '......####......', '......####......', '.......##.......', '................'],
  anchor: ['......####......', '......#..#......', '......####......', '.......##.......', '....########....', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.......##.......', '.#.....##.....#.', '.##....##....##.', '..##...##...##..', '...##########...', '.....######.....']
};
G.UI.HQ_PIX = P;
var DARK = '#14100e', WOOD = '#6b4a2b', GOLD = '#d8a82c';
var col = function (t) { return (HQ.TINC[t] || HQ.TINC.argent).col; };
// the banner, 36×48: inside the cloth?
var inside = function (x, y) { if (x < 3 || x > 32 || y < 4) return false; if (y <= 38) return true; var i = y - 38; if (y > 46) return false; if (x < 3 + i * 0.5 || x > 32 - i * 0.5) return false; return Math.abs(x - 17.5) > i * 1.9; };
var field = function (a, x, y) {
  var u = x - 3, v = y - 4, t2 = false;
  switch (a.d) {
    case 'pale': t2 = u >= 15; break; case 'fess': t2 = v >= 19; break; case 'bend': t2 = v / 40 > u / 30; break; case 'quarter': t2 = (u >= 15) !== (v >= 19); break;
    case 'chevron': var y0 = 13 + Math.abs(u - 14.5) * 0.95; t2 = v >= y0 && v < y0 + 6; break;
    case 'cross': t2 = v < 36 && (Math.abs(u - 14.5) < 3.5 || Math.abs(v - 18) < 3.5); break;
    case 'saltire': t2 = v < 36 && (Math.abs((u - 14.5) - (v - 18) * 0.8) < 3 || Math.abs((u - 14.5) + (v - 18) * 0.8) < 3); break;
    case 'bordure': for (var d = 1; d <= 3 && !t2; d++) t2 = !inside(x - d, y) || !inside(x + d, y) || !inside(x, y - d) || !inside(x, y + d); break;
    case 'chief': t2 = v < 10; break;
  }
  return t2 ? a.t2 : a.t1;
};
// draws arms on a 36×48 grid; returns the canvas
G.UI.bannerCanvas = function (a) {
  a = HQ.fix(a); var cv = document.createElement('canvas'); cv.width = 36; cv.height = 48; var g = cv.getContext('2d');
  var px = function (x, y, c, al) { g.globalAlpha = al == null ? 1 : al; g.fillStyle = c; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; };
  // the pole
  for (var x = 0; x < 36; x++) { px(x, 1, WOOD); px(x, 2, '#4a321c'); } px(0, 0, GOLD); px(0, 1, GOLD); px(0, 2, GOLD); px(35, 0, GOLD); px(35, 1, GOLD); px(35, 2, GOLD); px(6, 3, '#4a321c'); px(29, 3, '#4a321c');
  for (var y = 0; y < 48; y++) for (x = 0; x < 36; x++) {
    if (inside(x, y)) { px(x, y, col(field(a, x, y))); var u = x - 3; if (u === 9 || u === 10 || u === 21 || u === 22) px(x, y, '#000', 0.13); else if (u === 4 || u === 15 || u === 16) px(x, y, '#fff', 0.08); if (u >= 28) px(x, y, '#000', 0.16); }
    else if (y > 2 && (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1))) px(x, y, DARK);
  }
  var bm = P[a.c]; if (bm) { var ox = 10, oy = a.d === 'chief' ? 16 : 14, on = function (i, j) { return j >= 0 && j < 16 && i >= 0 && i < 16 && bm[j].charAt(i) === '#'; }, oc = a.tc === 'sable' ? '#8f877a' : DARK;
    for (var j = -1; j <= 16; j++) for (var i = -1; i <= 16; i++) { if (on(i, j)) px(ox + i, oy + j, col(a.tc)); else if ((on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) && inside(ox + i, oy + j)) px(ox + i, oy + j, oc); } }
  return cv;
};
G.UI._bn = {};
G.UI.bannerUrl = function (a) { a = HQ.fix(a); var k = [a.d, a.t1, a.t2, a.c, a.tc].join('|'); if (!G.UI._bn[k]) { try { G.UI._bn[k] = G.UI.bannerCanvas(a).toDataURL(); } catch (e) { return ''; } } return G.UI._bn[k]; };
G.UI.bannerImg = function (a, scale, extra) { var u = G.UI.bannerUrl(a); return u ? '<img src="' + u + '" width="' + 36 * scale + '" height="' + 48 * scale + '" alt="знамя" style="image-rendering:pixelated;image-rendering:crisp-edges;' + (extra || '') + '" data-banner>' : ''; };
G.UI.chargeUrl = function (c, t) { var bm = P[c]; if (!bm) return ''; var cv = document.createElement('canvas'); cv.width = 18; cv.height = 18; var g = cv.getContext('2d'), on = function (i, j) { return j >= 0 && j < 16 && i >= 0 && i < 16 && bm[j].charAt(i) === '#'; };
  for (var j = -1; j <= 16; j++) for (var i = -1; i <= 16; i++) { if (on(i, j)) { g.fillStyle = col(t); g.fillRect(i + 1, j + 1, 1, 1); } else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) { g.fillStyle = t === 'sable' ? '#8f877a' : DARK; g.fillRect(i + 1, j + 1, 1, 1); } }
  return cv.toDataURL(); };

// ---------------------------------------------------------------- «Штаб» in «Двор»
G.UI.hqHtml = function (st) {
  var R = RL.get(st), h = HQ.get(st); if (!R || !h) return note('Сначала основай своё дело.');
  var hl = HQ.lv(st, 'hall'), out = '<div class="card" style="padding:10px;display:flex;gap:10px" data-hqhall><div style="flex:1;min-width:0"><b>' + HQ.B.hall.icon + ' ' + esc(HQ.name(st, 'hall')) + '</b>' + (hl ? ' <span class="muted" style="font-size:.8em">(ур. ' + hl + '/3)</span>' : '') +
    '<div style="font-size:.86em;margin-top:4px">👥 Людей ' + R.members + ' из ' + HQ.cap(st) + ' мест' + (R.members >= HQ.cap(st) ? ' <span style="color:#d8b25a">— всё занято</span>' : '') + '<br>🏗 Построек ' + HQ.used(st) + ' из ' + HQ.slots(st) + '<br>💰 Казна ' + R.gold + ' зол.</div></div></div>';
  if (h.q) out += '<div class="card" style="padding:8px 10px;border-color:#c9a27a" data-hqq>🔨 Строится: <b>' + esc(HQ.B[h.q.k].lv ? HQ.B[h.q.k].lv[h.q.lv - 1] : HQ.B[h.q.k].ru + (HQ.B[h.q.k].max > 1 ? ' ' + ['I', 'II', 'III'][h.q.lv - 1] : '')) + '</b> — готово к дню ' + h.q.done + ' <span class="muted">(сейчас ' + (st.day || 1) + ')</span><div>' + B('data-hqcancel="1"', 'Остановить (вернётся ' + Math.floor(h.q.paid / 2) + ' зол.)', '', 'red') + '</div></div>';
  out += note('Строят по одной постройке за раз, на деньги казны; дни идут в дороге и на отдыхе. Квартирмейстер строит дешевле и быстрее.');
  out += HQ.ORDER.map(function (k) { var Bk = HQ.B[k], l = HQ.lv(st, k), c = HQ.can(st, k), now = l ? Bk.fx[l - 1] : '', nx = l < Bk.max ? Bk.fx[l] : '';
    var title = k === 'hall' ? (l < Bk.max ? 'Поднять штаб: ' + Bk.lv[l] : esc(Bk.lv[Bk.max - 1])) : esc(Bk.ru) + (Bk.max > 1 ? ' <span class="muted" style="font-size:.8em">(ур. ' + l + '/' + Bk.max + ')</span>' : l ? ' <span class="chip good" style="font-size:.74em">есть</span>' : '');
    return '<div class="card" style="padding:8px 10px;margin:6px 0" data-hqrow="' + k + '"><b style="font-size:.92em">' + Bk.icon + ' ' + title + '</b>' + (now && k !== 'hall' ? '<div style="font-size:.8em;margin-top:2px;color:#a6c69c">Сейчас: ' + esc(now) + '</div>' : '') + (nx ? '<div class="muted" style="font-size:.8em;margin-top:2px">' + (l ? 'Дальше: ' : '') + esc(cap(nx)) + '</div>' : '') +
      (l < Bk.max ? B('data-hqb="' + k + '"', (l ? '⬆ ' : '🔨 ') + c.cost + ' зол. · ' + c.days + ' ' + G.plural(c.days, 'день', 'дня', 'дней'), c.ok ? '' : c.why) + (c.ok ? '' : '<div class="muted" style="font-size:.74em;color:#c9a27a">' + esc(cap(c.why)) + '</div>') : '') + '</div>'; }).join('');
  var a = HQ.arms(st); out += '<h3 style="margin:12px 0 4px">Знамя</h3><div class="card" style="padding:10px;display:flex;gap:12px;align-items:center" data-hqarms><div style="flex:none;line-height:0">' + G.UI.bannerImg(a, 2) + '</div><div style="flex:1;min-width:0;font-size:.86em">' + esc(HQ.blazon(a)) + '<div>' + B('data-hqedit="1"', '🎨 Изменить знамя…') + '</div></div></div>';
  return out;
};
// the editor
G.UI.banner = function () {
  var st = G.UI.st, R = RL.get(st); if (!R) { G.UI.toast('Сначала основай своё дело'); return; }
  var a = Object.assign({}, HQ.arms(st)), sw = function (grp, t) { return '<button data-bsw="' + grp + '|' + t + '" title="' + esc(HQ.TINC[t].ru) + '" style="width:30px;height:30px;min-height:0;padding:0;margin:3px;border-radius:6px;border:2px solid #3a3340;background:' + HQ.TINC[t].col + '"></button>'; };
  var html = '<div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:none;line-height:0" data-bprev></div><div style="flex:1;min-width:0;font-size:.86em" data-bblazon></div></div>' +
    '<h3 style="margin:10px 0 4px">Поле</h3><div data-bdivs style="display:flex;flex-wrap:wrap;gap:4px"></div>' +
    '<h3 style="margin:10px 0 4px">Цвет поля</h3><div>' + HQ.TINC_KEYS.map(function (t) { return sw('t1', t); }).join('') + '</div>' +
    '<h3 style="margin:10px 0 4px" data-bt2h>Второй цвет</h3><div data-bt2>' + HQ.TINC_KEYS.map(function (t) { return sw('t2', t); }).join('') + '</div>' +
    '<h3 style="margin:10px 0 4px">Фигура</h3><div data-bchs style="display:flex;flex-wrap:wrap;gap:4px"></div>' +
    '<h3 style="margin:10px 0 4px">Цвет фигуры</h3><div>' + HQ.TINC_KEYS.map(function (t) { return sw('tc', t); }).join('') + '</div>' +
    '<h3 style="margin:10px 0 4px">Девиз</h3><input type="text" id="bMotto" maxlength="40" placeholder="Например: Верность и сталь" style="width:100%">' +
    '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="bRnd" style="flex:1">🎲 Случайное</button><button class="btn" id="bOk" style="flex:2">✔ Утвердить знамя</button></div>';
  var m = G.UI.modal('Знамя «' + R.name + '»', html), q = function (s) { return m.querySelector(s); };
  q('#bMotto').value = a.m || '';
  var paint = function () {
    a = HQ.fix(a, R.name); q('[data-bprev]').innerHTML = G.UI.bannerImg(a, 3); q('[data-bblazon]').textContent = HQ.blazon(a);
    q('[data-bdivs]').innerHTML = HQ.DIV_KEYS.map(function (d) { return '<button data-bdiv="' + d + '" title="' + esc(HQ.DIV[d]) + '" style="min-height:0;padding:3px;border-radius:6px;background:#1d1a20;border:2px solid ' + (a.d === d ? '#e8c27a' : '#3a3340') + ';line-height:0">' + G.UI.bannerImg(Object.assign({}, a, { d: d, c: 'none' }), 1) + '<div style="font-size:9px;line-height:11px;color:#bcb09b;margin-top:2px;max-width:40px">' + esc(HQ.DIV[d]) + '</div></button>'; }).join('');
    q('[data-bchs]').innerHTML = HQ.CH_KEYS.map(function (c) { var u = c === 'none' ? '' : G.UI.chargeUrl(c, a.tc); return '<button data-bch="' + c + '" title="' + esc(cap(HQ.CH[c][0])) + '" style="width:44px;height:44px;min-height:0;padding:2px;border-radius:6px;background:' + col(a.t1) + ';border:2px solid ' + (a.c === c ? '#e8c27a' : '#3a3340') + '">' + (u ? '<img src="' + u + '" width="36" height="36" style="image-rendering:pixelated">' : '<span style="font-size:10px;color:' + (a.t1 === 'argent' || a.t1 === 'or' ? '#222' : '#ddd') + '">нет</span>') + '</button>'; }).join('');
    m.querySelectorAll('[data-bsw]').forEach(function (b) { var p = b.dataset.bsw.split('|'); b.style.borderColor = a[p[0]] === p[1] ? '#e8c27a' : '#3a3340'; b.style.boxShadow = a[p[0]] === p[1] ? '0 0 0 2px #e8c27a' : ''; });
    var one = a.d === 'plain'; q('[data-bt2]').style.opacity = one ? 0.35 : 1; q('[data-bt2h]').textContent = one ? 'Второй цвет (для деления поля)' : 'Второй цвет';
    m.querySelectorAll('[data-bdiv]').forEach(function (b) { b.onclick = function () { a.d = b.dataset.bdiv; paint(); }; });
    m.querySelectorAll('[data-bch]').forEach(function (b) { b.onclick = function () { a.c = b.dataset.bch; paint(); }; });
  };
  m.querySelectorAll('[data-bsw]').forEach(function (b) { b.onclick = function () { var p = b.dataset.bsw.split('|'); a[p[0]] = p[1]; paint(); }; });
  q('#bMotto').oninput = function () { a.m = q('#bMotto').value; q('[data-bblazon]').textContent = HQ.blazon(HQ.fix(a, R.name)); };
  q('#bRnd').onclick = function () { var r = function (L) { return L[Math.floor(Math.random() * L.length)]; }; a = { d: r(HQ.DIV_KEYS), t1: r(HQ.TINC_KEYS), t2: r(HQ.TINC_KEYS), c: r(HQ.CH_KEYS.slice(1)), tc: r(HQ.TINC_KEYS), m: q('#bMotto').value }; paint(); };
  q('#bOk').onclick = function () { a.m = q('#bMotto').value; var r = HQ.setArms(st, a); if (r.same) { m.remove(); return; } if (G.UI.rlDone(r)) { m.remove(); if (document.querySelector('.modal.courtm')) G.UI.court('hq'); } };
  paint(); return m;
};
// the court: the «Штаб» tab and the banner in the header
var _ch = G.UI.courtHtml; G.UI.courtHtml = function () {
  var st = G.UI.st, R = RL.get(st), tab = G.UI._rlTab, s = _ch.apply(this, arguments); if (!R) return s;
  try { s = s.replace('data-rlhead>', 'data-rlhead>' + G.UI.bannerImg(HQ.arms(st), 1.5, 'float:right;margin:-2px 0 4px 8px'));
    var i = s.indexOf('<div class="tabs"'), j = i >= 0 ? s.indexOf('</div>', i) : -1; if (j < 0) return s;
    var tabs = s.slice(i, j).replace(/(<button data-rltab="realm"[^>]*>[^<]*<\/button>)/, '$1<button data-rltab="hq" class="' + (tab === 'hq' ? 'on' : '') + '" style="padding:6px 5px;flex:1;font-size:.84em">Штаб</button>');
    if (tab === 'hq') { tabs = tabs.replace(/class="on"/g, 'class=""').replace('data-rltab="hq" class=""', 'data-rltab="hq" class="on"'); return s.slice(0, i) + tabs + '</div>' + G.UI.hqHtml(st); }
    return s.slice(0, i) + tabs + s.slice(j); } catch (e) { if (G.DEBUG) throw e; return s; }
};
document.addEventListener('click', function (ev) {
  var b = ev.target && ev.target.closest ? ev.target.closest('[data-hqb],[data-hqcancel],[data-hqedit]') : null; if (!b || b.disabled) return; var st = G.UI.st; if (!st) return; ev.stopPropagation();
  var again = function () { var sc = document.querySelector('.modal.courtm .scroll'), y = sc ? sc.scrollTop : 0; G.UI.court('hq'); var s2 = document.querySelector('.modal.courtm .scroll'); if (s2) s2.scrollTop = y; };
  if (b.dataset.hqedit) { G.UI.banner(); return; }
  if (b.dataset.hqcancel) { G.UI.confirm('Остановить стройку? Вернётся половина денег.', function () { G.UI.rlDone(HQ.cancel(st)); again(); }); return; }
  var k = b.dataset.hqb, c = HQ.can(st, k); if (!c.ok) { G.UI.toast(cap(c.why)); return; }
  G.UI.confirm('Строить: ' + (HQ.B[k].lv ? HQ.B[k].lv[c.lv - 1] : HQ.B[k].ru) + ' — ' + c.cost + ' зол. из казны, ' + c.days + ' ' + G.plural(c.days, 'день', 'дня', 'дней') + '?', function () { G.UI.rlDone(HQ.build(st, k)); again(); });
}, true);
// the map: the banner over the seat
var _info = G.UI.mapInfo; G.UI.mapInfo = function (st, id) { var s = _info.apply(this, arguments);
  try { var R = RL.get(st); if (R && R.seat === id) { var h = HQ.get(st); s += '<div style="margin-top:4px;display:flex;gap:8px;align-items:center;font-size:.82em" data-mapbanner><span style="line-height:0">' + G.UI.bannerImg(HQ.arms(st), 1) + '</span><span class="muted">' + esc(HQ.name(st, 'hall')) + (h && h.q ? ', строится ' + esc(HQ.B[h.q.k].ru.toLowerCase()) : '') + '</span></div>'; } } catch (e) { if (G.DEBUG) throw e; }
  return s; };
})();
