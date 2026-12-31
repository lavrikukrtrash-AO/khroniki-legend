/* Ввод, кнопки, прокрутка, всплывашки, сохранения */

let T = 0, calm = false, hits = [], hclip = null, hintId = null, post = [];
const G = { mode: 'load', ov: [], t: 0 };
const ptr = { x: -9, y: -9, dn: false, id: null, over: null, sy: 0, moved: 0, sc: null, touch: false, foc: null };
const SET = { m: .6, s: .7, spd: 1, auto: false, calm: false, crt: true, help: 2 };
const META = { ends: {}, free: 0, love: false, runs: 0 };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('nol-promille.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('nol-promille.' + k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem('nol-promille.' + k); } catch (e) {} } };
const saveSet = () => { store.set('set', SET); Snd.vol = { m: SET.m, s: SET.s }; Snd.apply(); calm = SET.calm || RM; };
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const sfx = (n, o) => Snd.fx(n, o);

function zone(id, x, y, w, h, fn, o = {}) {
  if (hclip) { const [a, b, d, e] = hclip, x2 = Math.min(x + w, a + d), y2 = Math.min(y + h, b + e); x = Math.max(x, a); y = Math.max(y, b); w = x2 - x; h = y2 - y; if (w <= 0 || h <= 0) return false; }
  hits.push({ id, x, y, w, h, fn, ...o });
  if (hintId === id) post.push(() => { const p = 1 + Math.round((Math.sin(T * 6) + 1) * 1); frame(x - p, y - p, w + 2 * p, h + 2 * p, UI.am); frame(x - p - 1, y - p - 1, w + 2 * p + 2, h + 2 * p + 2, UI.am); handAt(x, y, w, h); });
  if (ptr.foc === id) post.push(() => frame(x - 1, y - 1, w + 2, h + 2, UI.cy));
  return ptr.over === id && !o.off;
}
function btn(id, label, x, y, w, h, fn, o = {}) {
  x |= 0; y |= 0; w |= 0; h |= 0; const hv = zone(id, x, y, w, h, o.off ? () => sfx('no') : fn, { dn: o.dn, off: o.off, q: o.q }), dn = ptr.dn && ptr.id === id && !o.off, on = o.on, f = o.f || 's';
  const col = o.off ? '#33244e' : on ? o.col || UI.hi : hv ? o.col || UI.cy : o.ln || '#5a3c8c';
  panel(x, y + (dn ? 1 : 0), w, h, { bg: o.off ? '#150d26' : on ? '#3c1450' : hv ? '#2c1a54' : o.bg || '#1e1238', ln: col, in: 0 }); if (!o.off && !dn) rect(x + 2, y + h - 2, w - 4, 1, on ? '#7a2468' : '#3a2466');
  const tc = o.off ? '#5c4a7c' : on ? '#ffd8ee' : o.tc || UI.tx, yy = y + (dn ? 1 : 0); let tw = label ? textW(f, label) : 0, ic = o.ic && A.gfx['u.' + o.ic], iw = ic ? ic[2] + (label ? 4 : 0) : 0, lx = o.al === 'l' ? x + 7 : x + (w - tw - iw) / 2;
  if (ic) spr('u.' + o.ic, Math.round(lx), yy + ((h - ic[3]) >> 1), { col: o.icc || (o.off ? '#5c4a7c' : on ? '#ffd8ee' : hv ? '#ffffff' : UI.am) });
  if (label) { const ls = o.wrap ? wrap(f, label, w - 14 - iw) : [label], lh = LH[f]; let ty = yy + ((h - ls.length * lh) >> 1) + (f === 'x' ? 0 : f === 'h' ? 1 : -1); for (const l of ls) { text(f, l, o.wrap ? (o.al === 'l' ? x + 7 + iw : x + iw + (w - iw - textW(f, l)) / 2) : lx + iw, ty, tc); ty += lh; } }
  return hv;
}
const icoBtn = (id, ic, x, y, w, h, fn, o = {}) => btn(id, '', x, y, w, h, fn, { ic, ...o });

/* Прокрутка */
const SC = {}, SCM = {};
function scroll(id, x, y, w, h, ch, fn) {
  const mx = Math.max(0, ch - h); SCM[id] = mx; SC[id] = clamp(SC[id] || 0, 0, mx); const o = hclip;
  hits.push({ id: 'sc.' + id, x, y, w, h, sc: id }); hclip = [x, y, w, h];
  clip(x, y, w, h, () => fn(y - Math.round(SC[id]))); hclip = o;
  if (mx > 0) { const bh = Math.max(12, h * h / ch); rect(x + w - 3, y, 2, h, '#24163f'); rect(x + w - 3, y + (h - bh) * SC[id] / mx, 2, bh, UI.dk); }
}
function hitAt(x, y, f) { for (let i = hits.length - 1; i >= 0; i--) { const z = hits[i]; if (x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h && (!f || f(z))) return z; } return null; }
const toXY = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
view.addEventListener('pointerdown', e => {
  Snd.start(); const [x, y] = toXY(e); Object.assign(ptr, { x, y, dn: true, sy: y, moved: 0, touch: e.pointerType === 'touch', foc: null }); if (nameBox.on) { nameBox.done(); return; }
  try { view.setPointerCapture(e.pointerId); } catch (_) {}
  const z = hitAt(x, y, q => !q.sc), s = hitAt(x, y, q => q.sc); ptr.id = z ? z.id : null; ptr.sc = s ? s.sc : null; ptr.over = ptr.id; if (z && z.dn && z.fn) { z.fn(x, y); ptr.id = null; } if (z && z.drag) ptr.drag = z; else ptr.drag = null; if (ptr.drag) ptr.drag.fn(x, y); e.preventDefault();
});
view.addEventListener('pointermove', e => { const [x, y] = toXY(e); if (ptr.dn) { const d = y - ptr.y; ptr.moved += Math.abs(d) + Math.abs(x - ptr.x); if (ptr.sc && ptr.moved > 5) { SC[ptr.sc] = clamp((SC[ptr.sc] || 0) - d, 0, SCM[ptr.sc] || 0); ptr.id = null; } if (ptr.drag) ptr.drag.fn(x, y); } ptr.x = x; ptr.y = y; ptr.touch = e.pointerType === 'touch'; });
const up = e => { if (!ptr.dn) return; ptr.dn = false; const [x, y] = toXY(e), z = hitAt(x, y, q => !q.sc); if (z && z.id === ptr.id && z.fn && !z.drag) { if (!z.q) sfx('tick'); z.fn(x, y); } ptr.id = null; ptr.drag = null; if (ptr.touch) { ptr.x = ptr.y = -9; } };
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', () => { ptr.dn = false; ptr.id = null; ptr.drag = null; });
view.addEventListener('wheel', e => { const [x, y] = toXY(e), s = hitAt(x, y, q => q.sc); if (s) { SC[s.sc] = clamp((SC[s.sc] || 0) + Math.sign(e.deltaY) * 26, 0, SCM[s.sc] || 0); e.preventDefault(); } }, { passive: false });
view.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (nameBox.on) return; Snd.start(); const k = e.key; ptr.touch = false;
  if (k.startsWith('Arrow') || k === 'Tab') {
    const L = hits.filter(z => z.fn && !z.off && z.id !== 'tap' && !z.sc); if (!L.length) return; let i = L.findIndex(z => z.id === ptr.foc);
    if (i < 0) i = 0; else if (k === 'Tab') i = (i + (e.shiftKey ? L.length - 1 : 1)) % L.length;
    else { const a = L[i], cx = a.x + a.w / 2, cy = a.y + a.h / 2, dx = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, dy = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0; let b = null, bd = 1e9; L.forEach((z, j) => { const ax = z.x + z.w / 2 - cx, ay = z.y + z.h / 2 - cy, f = ax * dx + ay * dy; if (j !== i && f > 1) { const d = f + 2.4 * Math.abs(ax * dy) + 2.4 * Math.abs(ay * dx); if (d < bd) { bd = d; b = j; } } }); if (b != null) i = b; }
    ptr.foc = L[i].id; e.preventDefault(); return;
  }
  if (k === 'Enter' || k === ' ') { const z = ptr.foc && hits.find(q => q.id === ptr.foc); if (z && z.fn) z.fn(z.x + z.w / 2, z.y + z.h / 2); else if (G.enter) G.enter(); e.preventDefault(); return; }
  if (k === 'Escape') { if (G.ov.length) closeOv(); else if (G.esc) G.esc(); e.preventDefault(); return; }
  if (/^[1-9]$/.test(k) && G.digit) { G.digit(+k - 1); e.preventDefault(); }
  if ((k === 'r' || k === 'к') && G.mode === 'bar' && !G.ov.length) openOv('book');
});
const openOv = (k, o = {}) => { G.ov.push({ k, t: T, ...o }); ptr.foc = null; };
const closeOv = () => { G.ov.pop(); ptr.foc = null; sfx('back'); };

/* Имя вводится обычным полем: так работает экранная клавиатура */
const inp = document.getElementById('nm');
const nameBox = { on: false, cb: null, open(v, cb) { this.on = true; this.cb = cb; inp.value = v; inp.style.display = 'block'; inp.style.fontSize = Math.max(16, 14 * view.clientHeight / H) + 'px'; setTimeout(() => { inp.focus(); inp.select(); }, 30); }, done() { if (!this.on) return; this.on = false; inp.style.display = 'none'; const v = inp.value.replace(/[^A-Za-zА-Яа-яЁё0-9 .\-]/g, '').trim().slice(0, 12); if (v) this.cb(v[0].toUpperCase() + v.slice(1)); inp.blur(); } };
inp.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { nameBox.done(); e.preventDefault(); } e.stopPropagation(); });
inp.addEventListener('blur', () => nameBox.done());

/* Всплывающие сообщения и частицы */
const toasts = [], parts = [];
const toast = (s, ic, col) => { toasts.push({ s, ic, col, t: T }); if (toasts.length > 3) toasts.shift(); };
function drawToasts() { let y = G.ty || 224; for (let i = toasts.length - 1; i >= 0; i--) if (T - toasts[i].t > 3.4) toasts.splice(i, 1); for (const o of [...toasts].reverse()) { const a = clamp((T - o.t) * 6, 0, 1) * clamp((3.4 - T + o.t) * 3, 0, 1), w = Math.min(W - 16, textW('s', o.s) + (o.ic ? 26 : 14)), x = port ? (W - w) / 2 : Math.max(6, 202 - w / 2); alpha(a, () => { panel(x, y + (1 - a) * 6, w, 18, { bg: '#2a1040', ln: o.col || UI.hi, in: 0 }); if (o.ic) spr('u.' + o.ic, x + 7, y + 5 + (1 - a) * 6, { col: o.col || UI.hi }); text('s', o.s, x + (o.ic ? 20 : 7), y + 2 + (1 - a) * 6); }); y -= 21; } }
const burst = (k, x, y, n, col) => { if (!calm) for (let i = 0; i < n; i++) parts.push({ k, x: x + (Math.random() - .5) * 60, y: y + (Math.random() - .5) * 20, vx: (Math.random() - .5) * 26, vy: -22 - Math.random() * 34, t: T + Math.random() * .4, l: 1.2 + Math.random(), col }); };
function drawParts() { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i], a = T - p.t; if (a > p.l) { parts.splice(i, 1); continue; } if (a < 0) continue; const x = p.x + p.vx * a + Math.sin(a * 5 + i) * 3, y = p.y + p.vy * a + (p.k === 'drop' ? 70 * a * a : 0); alpha(clamp((p.l - a) * 2, 0, 1), () => p.k === 'drop' ? rect(x, y, 2, 2, p.col) : spr('u.' + p.k, x, y, { col: p.col })); } }

/* Мелочи интерфейса */
const NCOLR = { iskra: '#ffd040', grach: '#d8b484', teta: '#8cf0ff', yuno: '#ff8cc8', krein: '#a8b8dc', savva: '#ff9c6c', tamara: '#6cd8c4', marko: '#ffb04c', gvozd: '#7cf070', ada: '#f0788c', boris: '#4ce0d0', hero: '#f2e6ff', own: '#cca8ff' };
const nameOf = id => id === 'hero' ? S.hero.name : id === 'own' ? (S.own ? S.own.name : 'Гость') : Object.values(WHO).find(w => w[0] === id)[1];
function hearts(id, x, y) { const l = relLevel(id), v = relOf(id), love = S.f.love === id; for (let i = 0; i < 5; i++) { const lo = REL[i][0], hi = i < 4 ? REL[i + 1][0] : 100, k = v >= hi || love ? 1 : clamp((v - lo) / (hi - lo), 0, 1); spr('u.heart', x + i * 9, y, { col: '#3c2660' }); if (k > 0) clip(x + i * 9, y, Math.ceil(7 * k), 6, () => spr('u.heart', x + i * 9, y, { col: love || romOf(id) ? UI.hi : '#c890ff' })); } }
function gauge(id, x, y, w) { const d = drOf(id), l = drLevel(id), cl = ['#6cf0a0', '#ffd060', '#ff9c50', '#ff5470'][l]; rect(x, y, w, 5, '#24163f'); const k = clamp(d / 2.2, 0, 1); for (let i = 0; i < Math.round(w * k); i += 2) rect(x + i, y + 1, 1, 3, cl); for (const m of [.3, .8, 1.5]) rect(x + w * m / 2.2, y - 1, 1, 7, '#7c64a8'); }
const fmtD = d => (Math.round(d * 10) / 10).toFixed(1).replace('.', ',') + '‰';
/* Портрет: вырез лица */
function face(id, x, y, w, h, o = {}) { const im = charImg(id, o.ex || 'norm', o.dr || 0, o.m || 0, false); if (!im) return; const cx = id === 'boris' ? 70 : 121 - w / 2 * (o.z || 1), cy = id === 'boris' ? 34 : (o.top != null ? o.top : 26); rect(x, y, w, h, '#22123e'); for (let i = 0; i < h; i += 3) rect(x, y + i, w, 1, '#2c184c'); c.drawImage(im, cx, cy, w * (o.z || 1), h * (o.z || 1), x | 0, y | 0, w, h); frame(x - 1, y - 1, w + 2, h + 2, o.ln || UI.ln); }
const NOTE_PL = (n, a, b, d) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? d : k === 1 ? a : k > 1 && k < 5 ? b : d; };
const shade = a => alpha(a, () => rect(0, 0, W, H, '#08040f'));
function rainOver(x, y, w, h, n, col = '#a8b8ff', sp = 260) { if (calm) n = n >> 1; for (let i = 0; i < n; i++) { const X = (i * 73.7) % w, l = 5 + i % 6, Y = ((i * 131.3 + (calm ? 0 : T * (sp + i % 7 * 22))) % (h + 20)) - 10; alpha(.16 + (i % 5) * .05, () => clip(x, y, w, h, () => rect(x + X, y + Y, 1, l, col))); } }
