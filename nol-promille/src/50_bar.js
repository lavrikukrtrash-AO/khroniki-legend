/* Смена: сцена, реплики, выбор, смешивание */

const St = { gen: null, log: [], pos: 0, base: null, sect: null, cast: [], line: null, ev: null, glass: null, shown: null, tab: 4, jig: 4, pin: null, lev: 0, pour: null, tech: null, res: null, hold: 0, tut: false, last: null, t0: 0 };
const KEEP = () => { if (St.sect && St.sect.k !== 'free') store.set('save', { v: 2, base: St.base, log: St.log, pos: St.pos, sect: St.sect }); };
const saveHere = k => store.set('save', { v: 2, base: JSON.stringify(S), log: [], pos: 0, sect: { k } });
function genFor(s) { return s.k === 'night' ? run(compile(NIGHTS[s.n].text)) : s.k === 'date' ? run(compile(DATES[s.id].t)) : freeShift(s.seed); }
function begin(sect, log = [], pos = 0) {
  St.base = JSON.stringify(S); St.log = []; St.pos = 0; St.sect = sect; St.cast = []; St.line = St.ev = St.glass = St.shown = St.res = St.tech = St.pour = null; St.tut = false; St.t0 = T; St.gen = genFor(sect);
  if (!pos) return advance();
  /* восстановление: проигрываем записанные решения молча */
  St.fast = true; let r = St.gen.next(), i = 0; St.pos = 1; handle(r.value);
  while (!r.done && St.pos < pos) { let v; if (r.value.t === 'choice' || r.value.t === 'order') { v = log[i++]; if (v === undefined) break; St.log.push(v); } r = St.gen.next(v); St.pos++; if (!r.done) handle(r.value); }
  St.fast = false; if (r.done) return endSection(); if (['say', 'choice', 'order'].includes(r.value.t)) return; advance();
}
function advance(v) {
  if (v !== undefined) St.log.push(v);
  for (;;) { const r = St.gen.next(v); v = undefined; St.pos++; if (r.done) return endSection(); if (handle(r.value)) { KEEP(); return; } }
}
const X0 = { center: 0, left: -1, right: 1 };
/* Обработка события сценария; true — ждать игрока */
function handle(e) {
  const F = St.fast; St.ev = e; St.et = T; St.n = 0;
  switch (e.t) {
    case 'enter': St.cast = St.cast.filter(a => !a.out); if (!St.cast.some(a => a.id === e.who)) St.cast.push({ id: e.who, pos: X0[e.pos] || 0, holo: e.pos === 'holo', ex: 'norm', t: F ? -9 : T, out: 0 }); if (St.cast.length > 1 && e.pos === 'center' && !F) St.cast.forEach((a, i) => { if (a.pos === 0 && !a.out) a.pos = i ? 1 : -1; }); St.shown = null; St.res = null; if (!F && e.pos !== 'holo') sfx('door'); St.hold = F ? 0 : T + .75; return true;
    case 'leave': St.cast.forEach(a => { if (!e.who || a.id === e.who) a.out = F ? -9 : T; }); if (F) St.cast = St.cast.filter(a => !a.out); St.shown = null; St.line = null; St.hold = F ? 0 : T + .6; return true;
    case 'say': { St.line = e; St.res = null; St.hold = 0; const a = St.cast.find(q => q.id === e.who && !q.out); if (a) a.ex = e.ex; if (e.who) St.last = e.who; return true; }
    case 'choice': St.res = null; St.hold = 0; return true;
    case 'order': St.glass = newGlass(); St.lev = 0; St.tab = 4; St.pin = null; St.tech = null; St.res = null; St.hold = 0; St.shown = null; if (St.tut || S.f.easy) St.pin = wantRecipe(e.want); return true;
    case 'served': St.shown = e.res.kind === 'cut' ? 'water' : St.glass || null; St.glass = null; St.res = e; St.tut = false; if (!F) { sfx(e.key === 'perfect' ? 'perfect' : e.key === 'bad' ? 'bad' : 'good'); if (e.res.tip) sfx('coin'); if (e.key === 'perfect') burst('star', port ? W / 2 : 202, 150, 10, UI.am); } St.hold = F ? 0 : T + 30; return true;
    case 'heart': if (!F) { sfx('heart'); burst('heart', port ? W / 2 : 202, 120, e.big ? 26 : 10, UI.hi); if (e.big) toast(nameOf(e.who) + ': теперь вы вместе', 'heart'); } return false;
    case 'level': if (!F) levelToast(e.who, e.d); return false;
    case 'sfx': if (!F) sfx(e.name); return false;
    case 'tut': St.tut = true; return false;
  }
  return false;
}
let lvls = {};
function levelToast(id, d) { if (d > 0) { toast(`${nameOf(id)}: теперь вы ${REL[relLevel(id)][1].toLowerCase()}`, 'heart'); sfx('level'); } }
function watchLevels() { for (const id in S.rel) { const l = relLevel(id); if (lvls[id] != null && l > lvls[id]) levelToast(id, 1); lvls[id] = l; } }
const syncLevels = () => { lvls = {}; for (const id in S.rel) lvls[id] = relLevel(id); };
function tap() {
  const e = St.ev; if (!e || G.ov.length) return; if (St.tech) return stopTech();
  if (e.t === 'say') { const n = St.line.text.length; if (St.n < n) { St.n = n; return; } sfx('tick'); advance(); }
  else if (e.t === 'served') { if (T - St.et > .5) advance(); }
  else if (e.t === 'enter' || e.t === 'leave') { if (T - St.et > .2) { St.hold = 0; step(); } }
}
function step() { const e = St.ev; if (!e) return; if ((e.t === 'enter' || e.t === 'leave') && T >= St.hold) { if (e.t === 'leave') St.cast = St.cast.filter(a => !a.out); advance(); } }

/* ---------- сцена ---------- */
function room(x, y, w, h) { let r; clip(x, y, w, h, () => { r = room_(x, y, w, h); }); return r; }
function room_(x, y, w, h) {
  const ox = x + ((w - 404) >> 1), oy = y + h - 250;
  rect(x, y, w, h, '#0c0618'); c.drawImage(IMG.city, ox - 26 + (calm ? 0 : Math.round(Math.sin(T * .05) * 10)), oy + 24); rainOver(ox + 14, oy + 36, 250, 122, 46);
  c.drawImage(IMG.room, ox, oy); if (!calm && (hash('f' + Math.floor(T * 14)) % 83 < 2 || (T % 23 > 21.6 && Math.floor(T * 11) % 2))) c.drawImage(IMG.sign0, ox + 268, oy + 32);
  return [ox, oy];
}
function castAt(ox, oy, w, holoY = 0) {
  const n = St.cast.filter(a => !a.out).length, talk = St.ev && St.ev.t === 'say' && St.line && St.n < St.line.text.length ? St.line.who : null, sp = w < 380 ? 62 : 80;
  for (const a of [...St.cast].sort((p, q) => (St.line && p.id === St.line.who) - (St.line && q.id === St.line.who))) {
    const inn = clamp((T - a.t) / .5, 0, 1), k = a.out ? 1 - clamp((T - a.out) / .45, 0, 1) : inn * (2 - inn), tx = a.pos * sp; a.x = a.x == null ? tx : lerp(a.x, tx, .16);
    const dim = n > 1 && St.line && St.line.who && St.line.who !== a.id && St.line.who !== 'hero' && St.cast.some(q => q.id === St.line.who);
    alpha(k, () => { actor(a.id, a.ex, drLevel(a.id), ox + 82 + a.x + (1 - k) * (a.out ? 26 : -26), oy + 12 + (a.id === 'boris' ? 6 : 0) - (a.holo ? 24 : 0), T, talk === a.id, { holo: a.holo }); });
    if (dim) { /* собеседник чуть в тени: рисуем поверх полупрозрачную копию фона нельзя, поэтому просто ниже яркость имени */ }
    const l = drLevel(a.id); if (l >= 2 && !a.out && !calm) { const ph = (T + hash(a.id) % 9) % (l === 3 ? 5 : 8); if (ph < .9) { const bx = ox + 82 + a.x + 158, by = oy + 44 - ph * 8; alpha(clamp(ph * 8, 0, 1) * clamp((.9 - ph) * 4, 0, 1), () => { panel(bx, by, 26, 14, { bg: '#fff4e0', ln: '#5c3c6c', in: 0 }); text('s', 'ик!', bx + 5, by - 1, '#4c2450'); }); if (a.hic !== Math.floor((T + hash(a.id) % 9) / (l === 3 ? 5 : 8))) { a.hic = Math.floor((T + hash(a.id) % 9) / (l === 3 ? 5 : 8)); sfx('hic'); } } }
  }
}
function counterTop(x, y, w, ox) {
  if (w > 404) c.drawImage(IMG.counterw, x, y); else c.drawImage(IMG.counter, ox, y);
  const g = St.shown; if (g && St.cast.length) { const gx = ox + 82 + (St.cast.length > 1 ? 76 : 148), gy = y - 32; if (g === 'water') { drawGlass({ g: 'high', ice: 0, mix: { soda: 180 }, d: 'none' }, gx, gy, true, T); } else drawGlass(g, gx, gy, true, T); }
}
function bar(x, y, w, h) { clip(x, y, w, h, () => { const [ox, oy] = room(x, y, w, Math.max(h, port && h < 220 ? 262 : h)); castAt(ox, oy, w); counterTop(x, oy + 206, w, ox); drawParts(); }); frame(x, y, w, h, '#2a1850'); }

/* верхняя строка */
function hud(x, y, w) {
  alpha(.82, () => rect(x, y, w, 20, '#0c0618')); rect(x, y + 20, w, 1, '#3a2266');
  const fr = St.sect && St.sect.k === 'free', d = fr ? 'Свободная смена' : NIGHTS[S.night].day, m = 20 * 60 + Math.min(359, St.pos * 2.1) | 0, hh = Math.floor(m / 60) % 24, mm = m % 60;
  let tx = x + 7; const q = fx(), qy = y + (port ? 3 : 5), D = port ? d : d.toUpperCase(); text(q, D, tx, qy, UI.dim); tx += textW(q, D) + 8; if (!fr) { text(q, `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, tx, qy, UI.cy); tx += port ? 38 : 32; }
  spr('u.coin', tx, y + 6, { col: UI.am }); text(q, fr ? `${S.money}` : `${S.money}/${GOAL}`, tx + 11, qy, UI.am);
  let bx = x + w - 22; const B = (id, ic, f) => { icoBtn(id, ic, bx, y + 2, 19, 16, f); bx -= 21; }; B('h.menu', 'gear', () => openOv('menu')); B('h.mus', 'note', () => openOv('music')); B('h.ppl', 'heart', () => openOv('people')); B('h.book', 'book', () => openOv('book'));
}

/* ---------- реплика ---------- */
function dialog(x, y, w, h) {
  panel(x, y, w, h, { bg: '#130a26' }); const e = St.line; if (!e || !St.ev || ['enter', 'leave'].includes(St.ev.t)) return;
  const hero = e.who === 'hero', ps = Math.min(94, h - 16), tx = x + 10 + (hero ? ps + 8 : 0), tw = w - 20 - (hero ? ps + 8 : 0), typing = St.ev.t === 'say' && St.n < e.text.length;
  if (St.ev.t === 'say' && typing) { const sp = [28, 48, 90, 1e4][SET.spd], sl = e.who && e.who !== 'hero' ? 1 - drLevel(e.who) * .12 : 1, o = Math.floor(St.n); St.n = Math.min(e.text.length, St.n + sp * sl * G.dt); if (e.who && Math.floor(St.n / 3) !== Math.floor(o / 3) && /[А-Яа-я]/.test(e.text[o] || '')) { const v = VOICE[e.who] || VOICE.own; sfx('talk', { f: v[0] * (.92 + (hash(e.text + o) % 17) / 100), w: v[1] }); } }
  if (hero) face('hero', x + 8, y + 8, ps, ps, { ex: e.ex, m: typing ? [0, 1, 2, 1][Math.floor(T * 9) & 3] : 0, top: 27 });
  let ty = y + 8; const n = St.ev.t === 'say' ? Math.floor(St.n) : 1e9;
  if (e.who) { const nm = nameOf(e.who); text('t', nm, tx, ty - 2, NCOLR[e.who] || UI.cy, { sh: '#05020a' }); if (!hero) { hearts(e.who, tx + textW('t', nm) + 8, ty + 3); const l = drLevel(e.who); if (drOf(e.who) > .02) { const s = fmtD(drOf(e.who)), sw = textW('x', s); gauge(e.who, x + w - 60 - sw - 6, ty + 4, 50); text('x', s, x + w - 10 - sw, ty + 1, ['#6cf0a0', '#ffd060', '#ff9c50', '#ff5470'][l]); } } ty += 16; }
  const av = y + h - ty - 5, ls = wrap('t', e.text, tw).length, lh = Math.min(15, Math.max(12, Math.floor(av / ls))), dl = e.who && e.who !== 'hero' ? drLevel(e.who) : 0;
  para('t', e.text, tx, ty, tw, e.who ? UI.tx : '#c4a8ec', { n, lh, wob: dl >= 3 && !calm ? T : 0 });
  if (St.ev.t === 'say' && !typing) spr('u.next', x + w - 15, y + h - 10 + (Math.floor(T * 2.5) & 1), { col: UI.hi });
}

/* ---------- правая панель: карточка гостя, выбор, стойка ---------- */
function backPanel(x, y, w, h) { clip(x, y, w, h, () => { c.drawImage(IMG.back, x - 212 + ((w - 236) >> 1), y - 30); alpha(.5, () => rect(x, y, w, h, '#0c0618')); }); frame(x, y, w, h, '#2a1850'); }
function guestCard(x, y, w, h) {
  backPanel(x, y, w, h); const a = St.cast.find(q => q.id === St.last && !q.out) || St.cast.find(q => !q.out), px = x + 10, pw = w - 20; let yy = y + 10;
  if (a) {
    const id = a.id, G_ = GUEST[id], row = h < 190; panel(px, yy, pw, 82, { bg: '#160c2c', title: 'гость' }); face(id, px + 8, yy + 9, 64, 64, { ex: a.ex, dr: drLevel(id), z: 1.4, top: 24 });
    const tx = px + 82; text('t', nameOf(id), tx, yy + 6, NCOLR[id]); text('s', id === 'own' ? TEMPER[S.own.temper].n : G_.job, tx, yy + 21, UI.dim); hearts(id, tx, yy + 37); text('s', relName(id), tx, yy + 43, S.f.love === id ? UI.hi : '#c8a8f0');
    gauge(id, tx, yy + 62, pw - 128); text('x', fmtD(drOf(id)), tx + pw - 124, yy + 59, ['#6cf0a0', '#ffd060', '#ff9c50', '#ff5470'][drLevel(id)]); text('x', drName(id), tx, yy + 68, UI.dim); yy += 92;
    if (!row) { const kn = relLevel(id) >= 2 || S.buy.notes, t_ = id === 'own' ? 'Любит: ' + OWNFAV.find(q => q[0] === S.own.fav)[1] : kn ? 'Любит: ' + G_.like.toLowerCase() : 'Что любит, пока неизвестно. Узнаете ближе — расскажет.'; const th = paraH('s', t_, pw - 16) + 12; panel(px, yy, pw, th, { bg: '#160c2c' }); para('s', t_, px + 8, yy + 5, pw - 16, '#c8b4e8'); yy += th + 8; }
  }
  if (St.res) result(x, y, w, h, yy);
}
const VERD = { perfect: ['ИДЕАЛЬНО', '#ffd060'], ok: ['ХОРОШО', '#6cf0a0'], alt: ['НЕОЖИДАННО', '#8cf0ff'], zero: ['ПО-СВОЕМУ', '#8cf0ff'], mid: ['СОЙДЁТ', '#ffb060'], bad: ['МИМО', '#ff6a6a'], cut: ['ВОДА', '#8cd0ff'] };
function result(x, y, w, h, yy) {
  const r = St.res.res, v = VERD[St.res.key], k = clamp((T - St.et) * 5, 0, 1), px = x + 10, pw = w - 20, ns = (r.notes || []).slice().sort((a, b) => b[0] - a[0]).slice(0, 4), hh = St.res.key === 'cut' ? 60 : 76 + ns.length * 11; if (yy + hh > y + h - 4) yy = Math.max(y + 6, y + h - hh - 6);
  panel(px, yy, pw, hh, { bg: '#1c0e36', ln: v[1] }); const kk = k < 1 ? 1 + Math.round((1 - k) * 2) : 1; text('h', v[0], px + pw / 2, yy + 9, v[1], { al: 'c', k: kk, sh: '#000' });
  if (St.res.key === 'cut') { para('s', 'Иногда лучший напиток — стакан воды.', px + 10, yy + 26, pw - 20, UI.tx); return; }
  text('s', r.rec ? REC[r.rec].n : 'Без названия', px + pw / 2, yy + 22, UI.tx, { al: 'c' }); text('s', `Точность ${r.score}%`, px + 10, yy + 38, UI.dim); if (r.tip) { spr('u.coin', px + pw - 46, yy + 42, { col: UI.am }); text('s', '+' + r.tip, px + pw - 34, yy + 38, UI.am); }
  rect(px + 10, yy + 53, pw - 20, 3, '#2a1850'); rect(px + 10, yy + 53, (pw - 20) * r.score / 100 * k, 3, v[1]); ns.forEach((n, i) => text(fx(), '– ' + n[1], px + 10, yy + (port ? 59 : 61) + i * 11, '#d8a0b8')); if (!ns.length) text(fx(), 'Ни одной поправки', px + 10, yy + (port ? 58 : 61), '#a0e8c0');
}
function choices(x, y, w, h) {
  backPanel(x, y, w, h); const L = St.ev.opts, bw = w - 20, H_ = L.map(q => Math.max(28, wrap('s', q.text, bw - 16 - (q.love ? 12 : 0)).length * 12 + 14)), tot = H_.reduce((a, b) => a + b + 7, 0) - 7; let yy = y + Math.max(26, (h - tot) / 2); text('x', 'ВАШ ОТВЕТ', x + w / 2, yy - 16, UI.dim, { al: 'c' });
  const pickN = i => { if (!L[i]) return; if (!L[i].open) { sfx('no'); toast('Нужно узнать друг друга получше', 'heart', UI.dim); return; } sfx('ok'); advance(i); };
  L.forEach((q, i) => { const op = q.open; btn('ch' + i, op ? q.text : 'Пока рано. Нужно больше доверия', x + 10, yy, bw, H_[i], () => pickN(i), { wrap: 1, al: 'l', ic: q.love ? 'heart' : null, icc: op ? UI.hi : '#5c4a7c', off: false, tc: op ? (q.love ? '#ffc4e0' : UI.tx) : '#6c5894', ln: q.love && op ? '#b03c80' : undefined, q: 1 }); yy += H_[i] + 7; }); G.digit = pickN;
}

/* ---------- смешивание ---------- */
const SHORT = { vodka: 'Водка', gin: 'Джин', rumw: 'Белый ром', rumd: 'Тёмн. ром', tequila: 'Текила', bourbon: 'Бурбон', rye: 'Ржаной', scotch: 'Скотч', islay: 'Айла', cognac: 'Коньяк', triple: 'Трипл-сек', campari: 'Кампари', aperol: 'Апероль', vermr: 'Верм. кр.', vermd: 'Верм. сух.', coffee: 'Кофейный', marasc: 'Мараскин.', chart: 'Шартрез', violet: 'Фиалка', bitters: 'Ангостура', lime: 'Лайм', lemon: 'Лимон', orange: 'Апельсин', cran: 'Клюква', pine: 'Ананас', tomato: 'Томат', sugar: 'Сироп', grena: 'Гренадин', orgeat: 'Оржат', honey: 'Мёд-имб.', coco: 'Кокос', cream: 'Сливки', soda: 'Содовая', tonic: 'Тоник', ginger: 'Имб. пиво', cola: 'Кола', grape: 'Грейпфр.', prosec: 'Просекко', espresso: 'Эспрессо', egg: 'Белок', mint: 'Мята', spice: 'Специи' };
const TNAMES = ['Крепкое', 'Ликёры', 'Соки', 'Прочее', 'Бокал', 'Декор'];
const amt = id => isF(id, 'dash') || isF(id, 'leaf') ? 1 : JIG[St.jig];
const snap = () => { const g = St.glass; g.hist.push(JSON.stringify({ ...g, hist: 0 })); if (g.hist.length > 40) g.hist.shift(); };
function pour(id) {
  const g = St.glass; if (!g || St.tech) return; if (!g.g) { sfx('no'); toast('Сначала выберите бокал', 'bell'); St.tab = 4; return; }
  const n = amt(id); if (volOf(g) + n > CAP[g.g] && !isF(id, 'leaf')) { sfx('no'); toast('Бокал полон до краёв', 'drop'); return; }
  snap(); g.mix[id] = (g.mix[id] || 0) + n; if (g.meth !== 'build') g.post[id] = 1; St.pour = { id, t: T, d: isF(id, 'dash') || isF(id, 'leaf') ? .35 : .25 + n / 130 }; sfx(isF(id, 'dash') ? 'dash' : isF(id, 'leaf') ? 'muddle' : 'pour', { ml: n });
}
function setGlass(k) { const g = St.glass; if (volOf(g) > CAP[k]) { toast('В этот бокал столько не войдёт', 'drop'); sfx('no'); return; } snap(); g.g = k; sfx('glass'); if (St.tab === 4 && !volOf(g)) St.tab = 0; }
function undo() { const g = St.glass; if (!g.hist.length) return sfx('no'); const p = JSON.parse(g.hist.pop()); St.glass = { ...p, hist: g.hist }; sfx('back'); }
function sink() { if (!volOf(St.glass) && !St.glass.g) return; const h = St.glass.hist; snap(); St.glass = newGlass(); St.glass.hist = h; St.tab = 4; sfx('sink'); }
const TECH = { stir: { n: 'Стир', d: 3.0, z: [.56, .8], s: 'Плавно, по кругу' }, shake: { n: 'Шейк', d: 2.3, z: [.58, .8], s: 'Резко и холодно' }, blend: { n: 'Бленд', d: 2.0, z: [.6, .84], s: 'До снежной крошки' } };
function startTech(k) {
  const g = St.glass; if (St.tech) return; if (!volOf(g)) { sfx('no'); toast('Пока нечего смешивать', 'drop'); return; }
  snap(); const fz = Object.keys(g.mix).some(i => isF(i, 'fizz')) && k !== 'stir'; St.tech = { k, t: T, fz, sn: 0 };
}
function stopTech() {
  const q = St.tech, d = TECH[q.k], p = (T - q.t) / d.d, g = St.glass; if (T - q.t < .15) return; const w = S.buy.coffee ? .05 : 0; St.tech = null; g.meth = q.k; g.post = {};
  if (SET.auto) { g.q = 1; g.early = 0; } else { const [a, b] = d.z; g.q = p >= a - w && p <= b + w ? 1 : p >= a - .16 - w && p <= b + .12 + w ? .6 : .3; g.early = p < a; }
  if (q.fz) { g.mishap = 1; g.q = .3; sfx('fizz'); toast('Пузырьки рванули! Газировку доливают после', 'drop', UI.bad); burst('drop', port ? W / 2 : 460, 100, 24, '#cfe6ff'); } else { sfx(g.q === 1 ? 'ok' : 'back'); toast(g.q === 1 ? 'В самый раз' : g.early ? 'Рановато' : 'Передержали', g.q === 1 ? 'star' : 'bell', g.q === 1 ? UI.ok : UI.am); }
}
function serve(water) {
  const g = St.glass; if (St.tech) return; if (water) { sfx('water'); return advance({ kind: 'cut', grams: 0 }); }
  if (!g.g || !volOf(g)) { sfx('no'); toast('Бокал пуст', 'drop'); return; } const al = []; const n = findOrder(St.ev); if (n) n.alt.forEach(a => al.push(...a[0])); const r = judge(St.ev.want, g, al); sfx('serve'); advance(r);
}
/* описание заказа лежит в разобранном сценарии: нужны допустимые замены */
function findOrder(ev) { if (St.sect.k !== 'night') return null; let f = null; const go = ns => ns && ns.forEach(n => { if (n.t === 'order') { if (n.want === ev.want && txt(n.ticket) === ev.ticket) f = n; Object.values(n.sec).forEach(go); } else if (n.t === 'if') { go(n.a); go(n.b); } else if (n.t === 'choice') n.opts.forEach(o => go(o.body)); }); go(compile(NIGHTS[St.sect.n].text)); return f; }

/* Помощник: следующий шаг по закреплённому рецепту */
function nextStep(R, g) {
  if (g.g !== R.g) return St.tab === 4 ? ['gl.' + R.g, `Бокал: ${GLASS[R.g][0].toLowerCase()}`] : ['tab4', 'Откройте вкладку «Бокал»'];
  for (const k in g.mix) if (!(k in R.r) && !(R.opt && k in R.opt)) return ['undo', `Лишнее: ${ING[k][0].toLowerCase()}. Отмените`]; else if (g.mix[k] > (R.r[k] || (R.opt || {})[k] || 0)) return ['undo', `Перелили: ${ING[k][0].toLowerCase()}. Отмените`];
  if (!!g.ice !== !!R.ice) return ['ice', R.ice ? 'Положите лёд' : 'Лёд здесь не нужен'];
  const put = ks => { for (const k of ks) { const need = R.r[k] - (g.mix[k] || 0); if (need <= 0) continue; if (St.tab !== ING[k][2]) return ['tab' + ING[k][2], `${ING[k][0]}: вкладка «${TNAMES[ING[k][2]]}»`]; if (!isF(k, 'dash') && !isF(k, 'leaf')) { let j = 0; JIG.forEach((v, i) => { if (v <= need) j = i; }); if (St.jig !== j) return ['jig' + j, `Мера: ${JIG[j]} мл`]; } return ['ing.' + k, `${ING[k][0]}: ещё ${unit(k, need)}`]; } return null; };
  const top = R.top || [], a = put(Object.keys(R.r).filter(k => !top.includes(k))); if (a) return a;
  if (R.mud && !g.mud) return ['mud', 'Прижмите мяту мадлером']; if (g.meth !== R.m) return R.m === 'build' ? ['undo', 'Этот не взбалтывают. Отмените'] : ['t.' + R.m, `Техника: ${METH[R.m].toLowerCase()}`];
  const b = put(top); if (b) return b; if (!R.d.includes(g.d)) return St.tab === 5 ? ['d.' + R.d[0], GARN[R.d[0]]] : ['tab5', 'Украшение: вкладка «Декор»']; return ['serve', 'Готово. Подавайте!'];
}
function mixPanel(X, Y, w, h) {
  const g = St.glass, e = St.ev, ex = Math.max(0, h - 360), jr = 15 + Math.min(10, ex * .09 | 0), gr = 52 + Math.min(16, ex * .13 | 0), bh = 24 + Math.min(10, ex * .1 | 0), sh = 32 + Math.min(12, ex * .1 | 0), wk = h - 51 - (jr + 3) - (jr + 1) - (gr * 2 + 5) - (bh + 3) - (sh + 8); rect(X, Y, w, h, '#150b28'); frame(X, Y, w, h, '#2a1850'); hintId = null;
  let R = St.pin && REC[St.pin], ns = R && !St.tech && (SET.help || St.tut) ? nextStep(R, g) : null; if (ns) hintId = ns[0];
  /* билет */
  const bx = X + w - 48; panel(X + 5, Y + 5, w - 56, 42, { bg: '#f4e6c8', ln: '#b89868', in: '#e0c898' }); const ls = wrap('s', e.ticket, w - 70), lh = ls.length > 3 ? 9 : 12, fnt = ls.length > 3 ? 'x' : 's'; para(fnt, e.ticket, X + 12, Y + 5 + Math.max(2, (42 - Math.min(4, wrap(fnt, e.ticket, w - 70).length) * lh) / 2 | 0), w - 70, '#4c2434', { lh });
  btn('m.book', 'Книга', bx, Y + 5, 43, 20, () => openOv('book', { pick: 1 }), { f: 'x', ic: 'book' }); const lv = drLevel(S.cur) >= 2; btn('m.help', lv ? 'Воды' : S.buy.notes ? 'Тетрадь' : 'Гость', bx, Y + 27, 43, 20, () => lv ? serve(true) : openOv(S.buy.notes ? 'notes' : 'people', { id: S.cur }), { f: 'x', ic: lv ? 'drop' : 'heart', icc: lv ? '#8cd0ff' : UI.hi });
  /* рабочее место */
  const wy = Y + 51; clip(X + 1, wy, w - 2, wk, () => { c.drawImage(IMG.back, X - 212 + ((w - 236) >> 1), wy - 150); alpha(.62, () => rect(X, wy, w, wk, '#0c0618')); alpha(.6, () => rect(X + 88, wy, w - 88, wk - 14, '#0c0618')); rect(X, wy + wk - 14, w, 14, '#3a1c30'); rect(X, wy + wk - 14, w, 1, '#c87c50'); rect(X, wy + wk - 13, w, 1, '#6c3440'); });
  const gx = X + 10, gy = wy + wk - 90; spr('mat', gx, wy + wk - 12); St.lev = lerp(St.lev, g.g ? clamp((volOf(g) + (g.ice ? 45 : 0)) / CAP[g.g], 0, 1) : 0, .2);
  if (St.tech) techAnim(gx, gy, wy, wk, X, w); else {
    if (g.g) drawGlass(g, gx, gy, false, T, { lev: St.lev }); else { alpha(.5 + .3 * Math.sin(T * 4), () => spr('g.rocks.f', gx, gy)); text('x', 'бокал?', gx + 38, gy + 50, UI.am, { al: 'c' }); }
    const p = St.pour; if (p) { const k = (T - p.t) / p.d; if (k >= 1) St.pour = null; else { const lf = isF(p.id, 'leaf') || p.id === 'egg', top = gy + lerp(GBOT[g.g], GTOP[g.g], St.lev); if (lf) spr('i.' + p.id, gx + 26, lerp(gy - 34, top - 20, k)); else { const bx_ = gx + 38, by = gy + GTOP[g.g] - 30; c.save(); c.translate(bx_ + 12, by); c.rotate(-Math.PI / 2); const q = A.gfx['i.' + p.id]; c.drawImage(IMG.gfx, q[0], q[1], 26, 40, -13, -2, 26, 40); c.restore(); const col = ING[p.id][3]; if (k > .1) for (let j = by + 2; j < top; j += 1) rect(bx_ + 11 + (Math.sin(j * .6 + T * 40) > .7 ? 1 : 0) - 2 * (j - by) / 40, j, isF(p.id, 'dash') ? (j % 9 < 3 ? 2 : 0) : 2, 1, col); } } }
  }
  /* список */
  const lx = X + 94, lw = w - 100; let ly = wy + 4; const rf = port && wk > 118 ? 's' : 'x', row = (a, b, col) => { text(rf, a, lx, ly - (rf === 's' ? 2 : 0), col); if (b) text(rf, b, lx + lw - 2, ly - (rf === 's' ? 2 : 0), col, { al: 'r' }); ly += rf === 's' ? 12 : 10; };
  if (St.tech) { } else if (R) {
    text('s', R.n, lx, ly - 2, UI.am); ly += 13; const ok = '#6cf0a0', no = '#a890d0', ov = '#ff7a7a';
    for (const k in { ...R.r, ...(e.want.includes('+egg') ? R.opt : {}) }) { const nd = R.r[k] || R.opt[k], hv = g.mix[k] || 0; row(ING[k][0], isF(k, 'dash') || isF(k, 'leaf') ? `${hv}/${unit(k, nd)}` : `${hv}/${nd} мл`, hv === nd ? ok : hv > nd ? ov : hv ? UI.am : no); }
    for (const k in g.mix) if (!(k in R.r) && !(R.opt && k in R.opt)) row(ING[k][0], unit(k, g.mix[k]), ov);
    row(`${GLASS[R.g][0]}${R.ice ? ', лёд' : ', без льда'}`, '', g.g === R.g && !!g.ice === !!R.ice ? ok : no); row(METH[R.m] + (R.mud ? ', мадлер' : '') + (R.d[0] !== 'none' ? ' · ' + GARN[R.d[0]].toLowerCase() : ''), '', g.meth === R.m && R.d.includes(g.d) && (!R.mud || g.mud) ? ok : no);
  } else {
    text('s', 'В бокале', lx, ly - 2, UI.dim); ly += 13; const ks = Object.keys(g.mix); if (!ks.length) para('x', g.g ? 'Пока пусто. Выберите меру и бутылку. Рецепт можно закрепить из книги.' : 'Начните с бокала. Рецепты лежат в книге.', lx, ly, lw, UI.dk, { lh: 10 });
    for (const k of ks) row(ING[k][0], unit(k, g.mix[k]), UI.tx); if (ks.length) row([g.ice ? 'лёд' : '', g.mud ? 'мадлер' : '', g.meth !== 'build' ? METH[g.meth].toLowerCase() : '', g.d !== 'none' ? GARN[g.d].toLowerCase() : ''].filter(Boolean).join(', '), '', UI.dim);
  }
  if (ns) { const sw = Math.min(w - 12, textW('s', ns[1]) + 12), sy = wy + wk - 17; panel(X + w - sw - 5, sy, sw, 16, { bg: '#3a2408', ln: UI.am, in: 0 }); text('s', ns[1], X + w - sw + 1, sy, '#ffe8a8'); }
  let y = wy + wk + 3; const cw = (w - 10) / JIG.length;
  JIG.forEach((v, i) => btn('jig' + i, v + (i === 6 && w > 300 ? ' мл' : ''), X + 5 + i * cw, y, cw - 2, jr, () => { St.jig = i; }, { f: fx(), on: St.jig === i, col: UI.am })); y += jr + 3;
  const tw = (w - 10) / 6; TNAMES.forEach((n, i) => btn('tab' + i, n, X + 5 + i * tw, y, tw - 1, jr, () => { St.tab = i; }, { f: fx(), on: St.tab === i, col: UI.cy })); y += jr + 1;
  const items = St.tab < 4 ? Object.keys(ING).filter(k => ING[k][2] === St.tab) : St.tab === 4 ? Object.keys(GLASS) : Object.keys(GARN), cols = St.tab === 4 ? 4 : St.tab === 5 ? 7 : items.length > 10 ? 6 : 5, gw = (w - 8) / cols; panel(X + 4, y, w - 8, gr * 2 + 2, { bg: '#1a0f34', in: 0 });
  items.forEach((k, i) => {
    const cx = X + 4 + (i % cols) * gw, cy = y + 1 + Math.floor(i / cols) * gr, id = St.tab < 4 ? 'ing.' + k : St.tab === 4 ? 'gl.' + k : 'd.' + k, hv = zone(id, cx + 1, cy, gw - 1, gr - 1, () => St.tab < 4 ? pour(k) : St.tab === 4 ? setGlass(k) : (snap(), g.d = k, sfx('ok')), { q: 1 }), on = St.tab < 4 ? g.mix[k] : St.tab === 4 ? g.g === k : g.d === k, dn = ptr.dn && ptr.id === id;
    if (hv || on) rect(cx + 2, cy + 1, gw - 4, gr - 3, on ? (hv ? '#4a2068' : '#36164e') : '#2a1850'); if (hv) frame(cx + 1, cy, gw - 2, gr - 1, UI.cy);
    const mid = cx + gw / 2, up = (gr - 52) / 2; if (St.tab < 4) spr('i.' + k, mid - 13, cy + 1 + up + (dn ? 1 : hv ? -1 : 0)); else if (St.tab === 4) { spr(`g.${k}s.b`, mid - 19, cy + up); spr(`g.${k}s.f`, mid - 19, cy + up); } else spr('d.' + k, mid - 17, cy + 3 + up);
    const lb = St.tab < 4 ? SHORT[k] : St.tab === 4 ? GLASS[k][0] : { none: 'нет', orange: 'апельс.', lime: 'лайм', lemon: 'лимон', twist: 'цедра', otwist: 'апельс.ц', cherry: 'вишня', olive: 'оливки', mint: 'мята', beans: 'зёрна', celery: 'сельд.', pineapple: 'ананас', salt: 'соль' }[k]; const lf = port && gr > 58 && textW('s', lb) <= gw - 2 ? 's' : 'x'; text(lf, lb, mid, cy + gr - (lf === 's' ? 14 : 11), on ? '#ffd8ee' : hv ? '#fff' : '#b8a0dc', { al: 'c' });
    if (St.tab < 4 && g.mix[k]) { const s = String(g.mix[k]); rect(cx + gw - textW('x', s) - 6, cy + 2, textW('x', s) + 4, 8, UI.hi); text('x', s, cx + gw - textW('x', s) - 4, cy + 1, '#fff'); }
  }); y += gr * 2 + 5;
  const tb = (w - 10) / 5, off = !!St.tech;
  btn('ice', 'Лёд', X + 5, y, tb - 2, bh, () => { snap(); g.ice = g.ice ? 0 : 1; sfx('ice'); }, { f: 's', on: g.ice, col: UI.cy, off, q: 1 }); btn('mud', 'Мадлер', X + 5 + tb, y, tb - 2, bh, () => { if (!Object.keys(g.mix).length) { sfx('no'); return; } snap(); g.mud = 1; sfx('muddle'); }, { f: 's', on: g.mud, off, q: 1 });
  ['stir', 'shake', 'blend'].forEach((k, i) => btn('t.' + k, TECH[k].n, X + 5 + tb * (2 + i), y, tb - 2, bh, () => startTech(k), { f: 's', on: g.meth === k, off, q: 1 })); y += bh + 3;
  if (St.tech) { btn('stop', 'СТОП', X + 5, y, w - 10, sh, stopTech, { f: 'h', dn: 1, on: 1, col: UI.am }); return; }
  btn('undo', '', X + 5, y, 34, sh, undo, { ic: 'undo', q: 1, off: !g.hist.length }); btn('sink', '', X + 41, y, 34, sh, sink, { ic: 'sink', q: 1 }); btn('serve', 'ПОДАТЬ', X + 77, y, w - 82, sh, () => serve(), { f: 'h', on: !!(g.g && volOf(g)), col: UI.hi, q: 1, off: !(g.g && volOf(g)) });
}
function techAnim(gx, gy, wy, wk, X, w) {
  const q = St.tech, d = TECH[q.k], p = clamp((T - q.t) / d.d, 0, 1.12), wd = S.buy.coffee ? .05 : 0, tl = { stir: 't.mixglass', shake: 't.shaker', blend: 't.blender' }[q.k];
  const a = calm ? 0 : 1, ox = q.k === 'shake' ? Math.round(Math.sin(T * 38) * 3 * a) : q.k === 'blend' ? Math.round(Math.sin(T * 70) * a) : 0, oy = q.k === 'shake' ? Math.round(Math.abs(Math.sin(T * 19)) * -7 * a) : 0; spr(tl, gx + 12 + ox, gy + oy);
  if (q.k === 'stir') { const lk = drinkLook(St.glass); if (lk) alpha(.8, () => rect(gx + 23, gy + 48, 30, 28, `rgb(${lk.a.map(v => v | 0)})`)); spr(tl, gx + 12, gy); rect(gx + 38 + Math.sin(T * 7) * 8, gy + 6, 2, 60, '#e8f0ff'); }
  const n = Math.floor((T - q.t) / (q.k === 'shake' ? .17 : q.k === 'blend' ? .15 : .36)); if (n !== q.sn) { q.sn = n; sfx(q.k); }
  const lx = X + 94, lw = w - 104, by = wy + wk / 2 - 6; text('s', TECH[q.k].n + '. ' + d.s, lx, wy + 10, UI.am); if (q.fz) text('x', 'внутри пузырьки…', lx, wy + 24, UI.bad);
  if (SET.auto) { if (T - q.t > .8) stopTech(); return; }
  panel(lx, by, lw, 18, { bg: '#0c0618', in: 0 }); const B = lw - 4, z = d.z; rect(lx + 2 + B * (z[0] - .16 - wd), by + 2, B * (z[1] - z[0] + .28 + wd * 2), 14, '#4c3a18'); rect(lx + 2 + B * (z[0] - wd), by + 2, B * (z[1] - z[0] + wd * 2), 14, '#1c7a4c'); rect(lx + 2 + B * (z[0] - wd), by + 2, B * (z[1] - z[0] + wd * 2), 2, '#6cf0a0');
  const nx = lx + 2 + B * Math.min(1, p); rect(nx - 1, by - 3, 3, 24, '#ffffff'); rect(nx, by - 3, 1, 24, UI.hi); text('x', 'остановите в зелёной зоне', lx, by + 24, UI.dim); if (p >= 1.1) stopTech();
}

/* ---------- компоновка смены ---------- */
function drawBar() {
  step(); if (G.mode !== 'bar') return; const e = St.ev; watchLevels(); G.enter = tap; G.esc = () => openOv('menu'); const ord = e && e.t === 'order', ch = e && e.t === 'choice';
  if (port) {
    const sh = ord ? clamp(H - 470, 146, 250) : 250; G.ty = sh - 24; bar(0, 0, W, sh); if (!ord) zone('tap', 0, 20, W, H - 20, tap, { q: 1 }); hud(0, 0, W);
    if (ord) mixPanel(0, sh, W, H - sh); else { const dh = 108; dialog(0, sh, W, dh); const ph = H - sh - dh; if (ch) choices(0, sh + dh, W, ph); else guestCard(0, sh + dh, W, ph); }
  } else {
    G.ty = 224; bar(0, 0, 404, 250); if (!ord) zone('tap', 0, 0, W, H, tap, { q: 1 }); hud(0, 0, 404); dialog(0, 250, 404, 110); if (ord) mixPanel(404, 0, 236, 360); else if (ch) choices(404, 0, 236, 360); else guestCard(404, 0, 236, 360);
  }
  if (St.tech && !ptr.dn) G.enter = stopTech; if (St.ev && St.ev.t === 'served' && T - St.et > (St.res.key === 'perfect' ? 3 : 4.5)) advance();
}

/* ---------- свидание ---------- */
const SKY = { roof: '#150c30', port: '#0b0c26', street: '#150c30' };
function sky(h, im) { rect(0, 0, W, h + 2, SKY[im]); for (let i = 0; i < 40; i++) alpha(.3 + (i % 4) * .15, () => rect((i * 97) % W, (i * 61) % Math.max(1, h), 1, 1, '#c8b8f0')); }
function drawDate() {
  step(); if (G.mode !== 'date') return; watchLevels(); const D = DATES[St.sect.id], e = St.ev, ch = e && e.t === 'choice'; G.enter = tap; G.esc = () => openOv('menu'); const dh = port ? 186 : 112, by = H - dh, im = D.bg;
  if (im === 'flat') flatBg(0, port ? by - 360 : -10, W); else { const iy = port ? by - 360 + 10 : 0; if (port) sky(iy, im); const ox = port ? -(im === 'street' ? 130 : im === 'port' ? 150 : 120) : 0; c.drawImage(IMG[im], ox, iy); if (port) for (let i = 0; i < 24; i++) alpha(1 - i / 24, () => rect(0, iy + i, W, 1, SKY[im])); }
  if (im !== 'flat') rainOver(0, 0, W, by, im === 'port' ? 0 : 70); zone('tap', 0, 0, W, H, tap, { q: 1 });
  const hx_ = port ? -46 : 60, gx = port ? 150 : 330, talk = e && e.t === 'say' && St.n < St.line.text.length ? St.line.who : null, a = St.cast[0], hEx = St.heroEx || 'norm'; if (St.line && St.line.who === 'hero') St.heroEx = St.line.ex;
  const ay = by - 226; actor('hero', hEx, 0, hx_, ay, T, talk === 'hero'); if (a) { const k = a.out ? 1 - clamp((T - a.out) / .45, 0, 1) : clamp((T - a.t) / .5, 0, 1); alpha(k, () => { c.save(); actor(a.id, a.ex, 0, gx + (1 - k) * 20, ay, T, talk === a.id); c.restore(); }); }
  drawParts(); dialog(0, by, W, dh);
  if (ch) { const L = St.ev.opts, n = L.length, cw = port ? W - 20 : (W - 20) / n, ph = port ? 34 : 32; const pk = i => { if (!L[i]) return; sfx('ok'); advance(i); }; L.forEach((q, i) => btn('ch' + i, q.text, 10 + (port ? 0 : i * cw), port ? by + dh - 8 - (n - i) * (ph + 4) : by + dh - ph - 9, cw - (port ? 0 : 6), ph, () => pk(i), { wrap: 1, q: 1, tc: '#ffd8ee', ln: '#8a4ab0' })); G.digit = pk; }
}
