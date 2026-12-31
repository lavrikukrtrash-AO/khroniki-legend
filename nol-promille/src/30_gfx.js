/* Холст, спрайты, пиксельный текст, сборка персонажей */

const A = window.DATA.atlas, IMG = {};
let W = 640, H = 360, K = 2, port = false;
const view = document.getElementById('c'), vctx = view.getContext('2d');
const buf = document.createElement('canvas'); let c = buf.getContext('2d');
const mk = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };

function layout() {
  const ww = Math.max(200, innerWidth), hh = Math.max(200, innerHeight), a = ww / hh, dpr = Math.min(3, window.devicePixelRatio || 1);
  port = a < 1.12;
  if (port) { W = 360; H = clamp(Math.round(360 * hh / ww), 600, 800); } else { H = 360; W = 640; }
  const s = Math.min(ww / W, hh / H), cw = Math.floor(W * s), ch = Math.floor(H * s);
  K = clamp(Math.ceil(s * dpr - .15), 1, 6);
  buf.width = W; buf.height = H; view.width = W * K; view.height = H * K;
  view.style.width = cw + 'px'; view.style.height = ch + 'px';
  c.imageSmoothingEnabled = false; vctx.imageSmoothingEnabled = false;
}
const loadImages = () => Promise.all(Object.entries(window.DATA.img).map(([k, u]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = () => no(new Error('картинка ' + k)); i.src = u; })));

/* мелкий шрифт: на телефоне берём кегль крупнее */
const fx = () => port ? 's' : 'x';

/* ---------- примитивы ---------- */
const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); };
const frame = (x, y, w, h, col) => { x |= 0; y |= 0; w |= 0; h |= 0; c.fillStyle = col; c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h); };
const alpha = (a, f) => { const o = c.globalAlpha; c.globalAlpha = o * a; f(); c.globalAlpha = o; };
const clip = (x, y, w, h, f) => { c.save(); c.beginPath(); c.rect(x | 0, y | 0, w | 0, h | 0); c.clip(); f(); c.restore(); };
const UI = { bg: '#120a24', bg2: '#1c1036', ln: '#4a2f78', hi: '#ff4fa8', cy: '#49e2ff', tx: '#f2e6ff', dim: '#9c86c4', dk: '#5c4684', ok: '#6cf0a0', am: '#ffd060', bad: '#ff6a6a' };
/* Панель в духе PC-98: двойная рамка, срезанные углы */
function panel(x, y, w, h, o = {}) {
  x |= 0; y |= 0; w |= 0; h |= 0;
  rect(x + 1, y + 1, w - 2, h - 2, o.bg || UI.bg);
  const l = o.ln || UI.ln; rect(x + 2, y, w - 4, 1, l); rect(x + 2, y + h - 1, w - 4, 1, l); rect(x, y + 2, 1, h - 4, l); rect(x + w - 1, y + 2, 1, h - 4, l);
  rect(x + 1, y + 1, 1, 1, l); rect(x + w - 2, y + 1, 1, 1, l); rect(x + 1, y + h - 2, 1, 1, l); rect(x + w - 2, y + h - 2, 1, 1, l);
  if (o.in !== 0) frame(x + 2, y + 2, w - 4, h - 4, o.in || '#2a1850');
  if (o.title) { const tw = textW('x', o.title); rect(x + 8, y, tw + 8, 5, o.bg || UI.bg); text('x', o.title, x + 12, y - 3, o.tc || UI.hi); }
}
function spr(n, x, y, o = {}) {
  const g = A.gfx[n]; if (!g) return; const w = g[2], h = g[3], k = o.k || 1;
  if (o.col) { c.drawImage(tinted(n, o.col), x | 0, y | 0, w * k, h * k); return; }
  c.drawImage(IMG.gfx, g[0], g[1], w, h, x | 0, y | 0, w * k, h * k);
}
const TINT = new Map();
function tinted(n, col) {
  const key = n + col; let t = TINT.get(key); if (t) return t;
  const g = A.gfx[n]; t = mk(g[2], g[3]); const x = t.getContext('2d'); x.drawImage(IMG.gfx, g[0], g[1], g[2], g[3], 0, 0, g[2], g[3]); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, g[2], g[3]);
  TINT.set(key, t); return t;
}

/* ---------- текст: t 12px, s 10px, x 8px, h 8px крупный ---------- */
const LH = { t: 15, s: 12, x: 9, h: 11 }, FC = new Map();
function fontImg(f, col) {
  const k = f + col; let t = FC.get(k); if (t) return t; const im = IMG['f_' + f]; t = mk(im.width, im.height); const x = t.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, t.width, t.height); FC.set(k, t); return t;
}
const glyph = (F, ch) => F.g[ch] || F.g['?'];
const textW = (f, s) => { const F = A.fonts[f]; let w = 0; for (const ch of s) w += glyph(F, ch)[2]; return w; };
function text(f, s, x, y, col = UI.tx, o = {}) {
  const F = A.fonts[f], k = o.k || 1; let w = 0;
  if (o.al === 'c') x -= textW(f, s) * k / 2; else if (o.al === 'r') x -= textW(f, s) * k; x = Math.round(x); y = Math.round(y);
  if (o.sh) { const S_ = fontImg(f, o.sh); let xx = x; for (const ch of s) { const g = glyph(F, ch); c.drawImage(S_, g[0], g[1], g[2] + 3, F.h, xx + k - k, y + k, (g[2] + 3) * k, F.h * k); xx += g[2] * k; } }
  const I = fontImg(f, col); let i = 0;
  for (const ch of s) {
    const g = glyph(F, ch); if (ch !== ' ') { const dy = o.wob ? Math.round(Math.sin(o.wob * 3 + i * .7) * (o.amp || 1)) : 0; c.drawImage(I, g[0], g[1], g[2] + 3, F.h, x + w - k, y + dy, (g[2] + 3) * k, F.h * k); }
    w += g[2] * k; i++;
  }
  return w;
}
const WRAP = new Map();
function wrap(f, s, w) {
  const key = f + w + '|' + s; let r = WRAP.get(key); if (r) return r; r = [];
  for (const par of s.split('\n')) { let l = ''; for (const word of par.split(' ')) { const t = l ? l + ' ' + word : word; if (l && textW(f, t) > w) { r.push(l); l = word; } else l = t; } r.push(l); }
  if (WRAP.size > 900) WRAP.clear(); WRAP.set(key, r); return r;
}
/* Абзац; n — сколько символов показать (печатная машинка) */
function para(f, s, x, y, w, col, o = {}) {
  let n = o.n == null ? 1e9 : o.n, i = 0; const lh = o.lh || LH[f];
  for (const l of wrap(f, s, w)) { if (n <= 0 && o.n != null) break; if (!o.max || i < o.max) text(f, n < l.length ? l.slice(0, n) : l, o.al === 'c' ? x + w / 2 : x, y + i * lh, col, o); n -= l.length + 1; i++; }
  return i * lh;
}
const paraH = (f, s, w, lh) => wrap(f, s, w).length * (lh || LH[f]);

/* ---------- персонажи ---------- */
const CH = {};
/* id, выражение, хмель 0-3, рот 0-2, моргание -> холст 240×240 */
function charImg(id, ex, dr, m, bl) {
  if (id === 'hero') return heroImg(S.hero, HEX[ex] || ex, m, bl);
  if (id === 'own') return heroImg(S.own || HERO1, ownEx(ex, dr), m, bl);
  const a = A.chars[id]; if (!a) return null; const st = CH[id] || (CH[id] = { cv: mk(240, 240), key: '' });
  const F = a.face[ex + dr] || a.face[ex + '0'] || a.face.norm0, key = ex + dr + m + bl; if (st.key === key) return st.cv; st.key = key;
  const x = st.cv.getContext('2d'), im = IMG['c_' + id]; x.clearRect(0, 0, 240, 240); x.drawImage(im, 0, 0, 240, 240, 0, 0, 240, 240);
  const put = p => { if (!p) return; const q = a.pos[p[0]]; x.clearRect(p[1], p[2], q[2], q[3]); x.drawImage(im, q[0], q[1], q[2], q[3], p[1], p[2], q[2], q[3]); };
  put(F.f); if (m) put(F['m' + m]); if (bl) put(F.bl); return st.cv;
}
const HEX = { dead: 'norm' };
const OWNEX = [{ norm: 'norm', smile: 'smile', laugh: 'laugh', warm: 'warm', sad: 'sad', shy: 'shy' }, { norm: 'tipsy', smile: 'tipsy' }, { norm: 'drunk', smile: 'drunk', laugh: 'tipsy', warm: 'drunk', sad: 'sad', shy: 'shy' }, { norm: 'gone', smile: 'gone', laugh: 'drunk', warm: 'gone', sad: 'gone', shy: 'gone' }];
const ownEx = (ex, dr) => OWNEX[dr || 0][ex] || (HEX[ex] || ex);

/* Герой собирается из слоёв; пиксель (250, материал*8+тон, 3) — место под краску */
let HPX = null; const LAY = new Map();
const NCOL = [[255, 79, 168], [73, 226, 255]], BAY = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
function layer(n) {
  if (LAY.has(n)) return LAY.get(n); const at = A.hero.at[n]; if (!at) { LAY.set(n, null); return null; }
  if (!HPX) { const t = mk(IMG.hero.width, IMG.hero.height), x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(IMG.hero, 0, 0); HPX = x.getImageData(0, 0, t.width, t.height); }
  const p = A.hero.pos[at[0]], o = { x: at[1], y: at[2], w: p[2], h: p[3], d: new Uint8ClampedArray(p[2] * p[3] * 4) };
  for (let y = 0; y < p[3]; y++) { const s = ((p[1] + y) * HPX.width + p[0]) * 4; o.d.set(HPX.data.subarray(s, s + p[2] * 4), y * p[2] * 4); }
  LAY.set(n, o); return o;
}
const hx = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const HC = new Map();
/* фигура: 0 женская, 1 мужская, 2 мужская худощавая */
const isWoman = h => h.body != null ? h.body === 1 : !!h.sex, heroBody = h => isWoman(h) ? 0 : h.look > 2 ? 1 : 2;
function heroImg(h, ex, m = 0, bl = false) {
  const key = JSON.stringify([h.look, h.skin, h.hair, h.hc, h.tips, h.iris, h.fit, h.c1, h.c2, h.lips, h.mark, h.beard, h.wear, h.ear, heroBody(h), ex, m, bl]); let r = HC.get(key); if (r) return r;
  const N = 240, cv = mk(N, N), x = cv.getContext('2d'), im = x.createImageData(N, N), D = im.data, mk_ = new Uint8Array(N * N).fill(255), brow = new Uint8Array(N * N);
  const pal = new Map(), P = (g, rmp) => rmp.forEach((q, i) => pal.set(g * 8 + i, hx(q)));
  P(0, SKINS[h.skin][1]); P(7, SKINS[h.skin][1]); P(1, HAIRC[h.hc][1]); P(2, HAIRC[h.tips][1]); P(3, IRIS[h.iris][1]); P(4, CLOTH[h.c1][1]); P(5, CLOTH[h.c2][1]);
  P(6, [h.lips ? LIPS[h.lips][1] : SKINS[h.skin][1][2]]);
  const s = A.hero.looks[h.look], body = heroBody(h), hk = (HAIR[h.hair] || HAIR[11])[0], buzz = hk === 'buzz';
  const lay = (n, o = {}) => {
    const l = layer(n); if (!l) return; const { w, d } = l;
    const on = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < l.h && d[(Y * w + X) * 4 + 3] === 255;
    if (o.hair) for (const [dx, dy, v] of [[1, 3, 3], [0, 2, 2]]) for (let j = 0; j < l.h; j++) for (let i = 0; i < w; i++) if (on(i, j)) {
      const X = l.x + i + dx, Y = l.y + j + dy; if (X < 0 || X >= N || Y >= N || on(i + dx, j + dy)) continue; const q = Y * N + X; if (mk_[q] < 8 && mk_[q] >= 3) { mk_[q] = v; const k = pal.get(v); D[q * 4] = k[0]; D[q * 4 + 1] = k[1]; D[q * 4 + 2] = k[2]; }
    }
    for (let j = 0; j < l.h; j++) for (let i = 0; i < w; i++) {
      const p = (j * w + i) * 4, a = d[p + 3]; if (!a) continue; const X = l.x + i, Y = l.y + j; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X, t = q * 4;
      if (a === 255) {
        let r0 = d[p], g0 = d[p + 1], b0 = d[p + 2]; mk_[q] = 255; if (r0 === 250 && b0 === 3 && pal.has(g0)) { mk_[q] = g0; if (o.eye && g0 === 9) brow[q] = 1; [r0, g0, b0] = pal.get(g0); }
        if (o.hair && brow[q]) { const k = pal.get(9); r0 += (k[0] - r0) * .7; g0 += (k[1] - g0) * .7; b0 += (k[2] - b0) * .7; }
        D[t] = r0; D[t + 1] = g0; D[t + 2] = b0; D[t + 3] = 255;
      } else { const k = a / 255; for (let z = 0; z < 3; z++) D[t + z] += (d[p + z] - D[t + z]) * k; mk_[q] = 255; }
    }
  };
  const hr = hk + (buzz ? '.' + s : ''), e = `e.${h.look}.${ex}`;
  lay('hb.' + hr); lay('n.' + s); lay(`o.${FIT[h.fit][0]}.${body}`); lay('f.' + s); lay(`b.${BEARD[h.beard][0]}.${s}`); lay(`k.${MARKS[h.mark][0]}.${s}`);
  lay(bl && A.hero.at[e + '.b'] ? e + '.b' : e, { eye: 1 }); lay(`${h.lips ? 'p' : 'm'}.${h.look}.${ex}.${m}`); lay('hf.' + hr, { hair: !buzz }); lay('w.' + WEAR[h.wear][0]); lay('a.' + EARS[h.ear][0]);
  /* неоновый контур и темнота стойки */
  const al = (X, Y) => X >= 0 && X < N && D[(Y * N + X) * 4 + 3] === 255, rim = [];
  for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) if (al(X, Y)) { const L_ = !al(X - 1, Y) || !al(X - 2, Y), R_ = !al(X + 1, Y) || !al(X + 2, Y); if (L_) rim.push(X, Y, 0, .42); if (R_) rim.push(X, Y, 1, .5); }
  for (let i = 0; i < rim.length; i += 4) { const t = (rim[i + 1] * N + rim[i]) * 4, k = NCOL[rim[i + 2]]; for (let z = 0; z < 3; z++) D[t + z] += (k[z] - D[t + z]) * rim[i + 3]; }
  for (let Y = 200; Y < N; Y++) { const g0 = Math.min(.6, (Y + .5 - 200) / 60); for (let X = 0; X < N; X++) { const t = (Y * N + X) * 4; if (!D[t + 3]) continue; const g = Math.floor(g0 * 6 + (BAY[(Y & 7) * 8 + (X & 7)] / 64 - .5) * .9 + .5) / 6; if (g > 0) { D[t] *= 1 - g * .54; D[t + 1] *= 1 - g * .66; D[t + 2] *= 1 - g * .38; } } }
  x.putImageData(im, 0, 0); if (HC.size > 60) HC.delete(HC.keys().next().value); HC.set(key, cv); return cv;
}

/* Манера моргать и дышать: [пауза, длительность, глубина дыхания, период] */
const HABIT = { iskra: [1.6, .10, 1, 2.2], grach: [4.2, .26, 1, 4.6], teta: [5, .08, 0, 6], yuno: [2.8, .16, 1, 3.4], krein: [6.5, .10, 1, 5], savva: [3, .18, 2, 3.8], tamara: [3.6, .14, 1, 4], marko: [3.4, .3, 1, 3], gvozd: [2.6, .12, 2, 2.8], ada: [4.6, .14, 1, 4.4], boris: [3.2, .12, 0, 2], own: [2.9, .14, 1, 3.4], hero: [3.1, .13, 1, 3.6] };
function actor(id, ex, dr, x, y, t, talk, o = {}) {
  const h = HABIT[id] || HABIT.hero, seed = hash(id) % 97, sl = 1 + dr * .45, per = h[0] * (1 + .4 * Math.sin(Math.floor((t + seed) / h[0]) * 2.7)), ph = (t + seed) % (per + .4), bl = ph < h[1] * sl;
  const m = talk ? [0, 1, 2, 1][Math.floor(t * 9 + Math.sin(t * 5)) & 3] : 0, br = calm ? 0 : Math.round(Math.sin(t / h[3] * 6.283) * h[2] * .5 + h[2] * .5);
  const sw = calm ? 0 : dr === 2 ? Math.sin(t * 1.3 + seed) * 2.5 : dr === 3 ? Math.sin(t * 1.05 + seed) * 5 + Math.sin(t * 2.3) * 1.5 : 0;
  const im = charImg(id, ex, dr, m, bl); if (!im) return; x = Math.round(x); y = Math.round(y + br);
  if (o.holo) return holo(im, x, y, t);
  if (!sw) { c.drawImage(im, 0, 0, 240, o.cut || 240, x, y, 240, o.cut || 240); return; }
  /* качка: полосами, чем выше, тем сильнее */
  for (let j = 0; j < 240; j += 6) { const k = 1 - j / 240; c.drawImage(im, 0, j, 240, 6, x + Math.round(sw * k * k * 1.6), y + j, 240, 6); }
}
function holo(im, x, y, t) {
  c.save(); c.globalAlpha *= .88 + .06 * Math.sin(t * 17);
  for (let j = 0; j < 240; j += 3) { const g = !calm && Math.sin(j * .4 + t * 9) > .97 ? 3 : 0; c.drawImage(im, 0, j, 240, 2, x + g, y + j, 240, 2); }
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = .12; c.drawImage(im, x + 2, y); c.restore();
  alpha(.18, () => { for (let j = 0; j < 220; j += 4) rect(x + 40, y + j, 160, 1, '#49e2ff'); });
}

/* ---------- бокал с напитком ---------- */
const GTOP = { rocks: 40, high: 14, coupe: 28, martini: 24, wine: 18, flute: 12, hurr: 12, mug: 34 }, GBOT = { rocks: 73, high: 74, coupe: 46, martini: 47, wine: 49, flute: 51, hurr: 60, mug: 74 }, GMID = { rocks: 38, high: 38, coupe: 38, martini: 38, wine: 38, flute: 38, hurr: 38, mug: 36 };
const MKM = new Map();
const mixCol = gl => { let r = 0, g = 0, b = 0, w = 0, op = 0; for (const k in gl.mix) { if (isF(k, 'leaf')) continue; const v = isF(k, 'dash') ? gl.mix[k] * 2.5 : gl.mix[k], q = hx(ING[k][3]), dk = 1 + (255 - (q[0] + q[1] + q[2]) / 3) / 90; r += q[0] * v * dk; g += q[1] * v * dk; b += q[2] * v * dk; w += v * dk; if (isF(k, 'opaque')) op += v; } return w ? { c: [r / w, g / w, b / w], op: op / w } : null; };
function drinkLook(gl) {
  const b = bestRecipe(gl), R = b && b.s >= 62 ? REC[b.id] : null, m = mixCol(gl); if (!m) return null;
  return { a: R ? hx(R.col) : m.c, b: R && R.col2 ? hx(R.col2) : null, foam: !!(gl.mix.egg || (R && R.foam && gl.meth === 'shake')), op: m.op > .12 || (R && 'colada whruss mary espmart'.includes(b.id)) };
}
function liquid(kind, sm, look, lev) {
  const s = sm ? 's' : '', key = [kind, s, look.a.map(Math.round), look.b, look.foam, look.op, Math.round(lev * 40)].join(); let r = MKM.get(key); if (r) return r;
  const g = A.gfx[`g.${kind}${s}.m`]; if (!g) return null; const w = g[2], h = g[3], t = mk(w, h), x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(IMG.gfx, g[0], g[1], w, h, 0, 0, w, h);
  const cl = clamp(96 + (Math.max(...look.a) - Math.min(...look.a)) * 1.5 + Math.max(0, 200 - (look.a[0] + look.a[1] + look.a[2]) / 3), 96, 226);
  const im = x.getImageData(0, 0, w, h), d = im.data, k = sm ? .5 : 1, top = Math.round(lerp(GBOT[kind], GTOP[kind], lev) * k), bot = GBOT[kind] * k;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const p = (Y * w + X) * 4; if (!d[p + 3]) continue; if (Y < top) { d[p + 3] = 0; continue; }
    const v = d[p] / 255, f = (BAY[(Y & 7) * 8 + (X & 7)] / 64 - .5); let q = look.a;
    if (look.b) { const z = clamp((Y - top) / (bot - top) * 1.5 - .45 + f * .3, 0, 1); q = [0, 1, 2].map(i => lerp(look.a[i], look.b[i], z)); }
    const sh = Math.floor((v * 1.25 + .35 + f * .14) * 7) / 7, foam = look.foam && Y < top + (sm ? 2 : 5);
    for (let i = 0; i < 3; i++) d[p + i] = foam ? [252, 244, 226][i] * (.86 + f * .12) : clamp(q[i] * sh + (Y === top ? 40 : 0), 0, 255);
    d[p + 3] = foam || look.op ? 255 : Y === top ? 230 : cl;
  }
  x.putImageData(im, 0, 0); if (MKM.size > 90) MKM.clear(); MKM.set(key, t); return t;
}
function drawGlass(gl, x, y, sm, t, o = {}) {
  const kind = gl.g || 'rocks', s = sm ? 's' : '', k = sm ? .5 : 1, n = `g.${kind}${s}`, vol = volOf(gl), lev = o.lev != null ? o.lev : clamp((vol + (gl.ice ? 45 : 0)) / CAP[kind], 0, 1);
  spr(n + '.b', x, y); if (kind === 'mug') { if (vol) { const L_ = drinkLook(gl); } }
  const L = vol > 0 && drinkLook(gl); if (L && kind !== 'mug') { const q = liquid(kind, sm, L, lev); if (q) c.drawImage(q, x | 0, y | 0); }
  const top = lerp(GBOT[kind], GTOP[kind], vol ? lev : .5);
  if (gl.ice) { const b = sm ? 'ices' : 'ice', iy = vol ? top - 5 : GBOT[kind] - 16, wide = kind === 'rocks' || kind === 'coupe' || kind === 'martini' || kind === 'wine'; const P = kind === 'mug' ? [[-9, 0], [1, 1]] : wide ? [[-17, 1], [0, 0], [-8, 13]] : [[-10, 0], [-6, 14], [-10, 28]]; alpha(.86, () => P.forEach((p, i) => { const yy = iy + p[1]; if (yy < GBOT[kind] - 10) spr(b + i, x + (GMID[kind] + p[0]) * k, y + yy * k); })); }
  spr(n + '.f', x, y);
  if (L && Object.keys(gl.mix).some(i => isF(i, 'fizz')) && kind !== 'mug' && !calm) for (let i = 0; i < (sm ? 4 : 9); i++) { const p = (t * .5 + i * .37) % 1, bx = GMID[kind] + Math.sin(i * 2.4) * (kind === 'flute' ? 5 : 9), by = lerp(GBOT[kind] - 3, top + 2, p); alpha(.7, () => rect(x + bx * k, y + by * k, 1, 1, '#ffffff')); }
  if (gl.mix.mint) { spr('d.mint' + s, x + (GMID[kind] - 16) * k, y + (top + 6) * k); }
  if (gl.d && gl.d !== 'none') {
    if (gl.d === 'salt') spr('d.salt' + s, x + (GMID[kind] - 17) * k, y + (GTOP[kind] - 16) * k);
    else { const R = { rocks: 14, high: 6, coupe: 16, martini: 14, wine: 12, flute: 4, hurr: 6, mug: 8 }[kind], up = gl.d === 'beans' ? [GMID[kind] - 17, top - 18] : gl.d === 'olive' ? [GMID[kind] - 14, top - 18] : gl.d === 'cherry' ? [GMID[kind] - 6, top - 20] : gl.d === 'celery' ? [GMID[kind] - 4, GTOP[kind] - 22] : gl.d === 'mint' ? [GMID[kind] - 12, GTOP[kind] - 20] : [GMID[kind] + R - 8, GTOP[kind] - 18]; spr('d.' + gl.d + s, x + up[0] * k, y + up[1] * k); }
  }
}
/* готовый коктейль по рецепту — для книги */
const recGlass = new Map();
const recipeGlass = id => { if (!recGlass.has(id)) { const g = perfectGlass(id); recGlass.set(id, g); } return recGlass.get(id); };
