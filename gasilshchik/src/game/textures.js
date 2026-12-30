// Процедурные текстуры: 256×256 на слой, без внешних файлов. Работает и в браузере, и в node (превью).
import { MATS, MAT } from '../level/mats.js';
export const TS = 256;
let seed = 1;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const h2 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const sm = t => t * t * (3 - 2 * t);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
// тайлящийся шум с периодом p ячеек на текстуру
function noise(x, y, p, s, py = p) {
  const fx = x / TS * p, fy = y / TS * py, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
  const g = (a, b) => h2(mod(a, p), mod(b, py), s);
  return lerp(lerp(g(ix, iy), g(ix + 1, iy), tx), lerp(g(ix, iy + 1), g(ix + 1, iy + 1), tx), ty);
}
function fbm(x, y, p, s, o = 4) { let a = 0.5, r = 0, n = 0; for (let i = 0; i < o; i++) { r += a * noise(x, y, p << i, s + i * 17); n += a; a *= 0.55; } return r / n; }
// ячейки Ворони: [расстояние до ближайшей, до второй, id]
function voro(x, y, p, s, jit = 0.8) {
  const fx = x / TS * p, fy = y / TS * p, ix = Math.floor(fx), iy = Math.floor(fy); let d1 = 9, d2 = 9, id = 0, cx = 0, cy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = mod(ix + i, p), b = mod(iy + j, p), px = ix + i + 0.5 + (h2(a, b, s) - 0.5) * jit, py = iy + j + 0.5 + (h2(a, b, s + 9) - 0.5) * jit;
    const d = Math.hypot(px - fx, py - fy); if (d < d1) { d2 = d1; d1 = d; id = h2(a, b, s + 5); cx = px - fx; cy = py - fy; } else if (d < d2) d2 = d;
  }
  return [d1, d2, id, cx, cy];
}
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

// доски: возвращает {edge, id, len}
function boards(x, y, n, horizontal, s, segs = 2) {
  const a = horizontal ? y : x, b = horizontal ? x : y, w = TS / n, i = Math.floor(a / w), f = (a - i * w) / w;
  const off = Math.floor(h2(i, 3, s) * TS), seg = TS / segs, bb = mod(b + off, TS), j = Math.floor(bb / seg), g = (bb - j * seg);
  const e = Math.min(f * w, (1 - f) * w), e2 = Math.min(g, seg - g);
  return { e, e2, id: h2(i, j, s + 1), f, g, i, j };
}
function woodGrain(x, y, horizontal, id, s) {
  const a = horizontal ? y : x, b = horizontal ? x : y, o = Math.floor(id * 97);
  const w = noise(b, a + o * 3, 4, s, 16) * 14;
  const g = noise(b, a * 6 + w * 4 + o * 11, 6, s + 1, 64), k = noise(b, a * 2 + o, 24, s + 2, 32);
  return g * 0.7 + k * 0.3;
}
function bricks(x, y, cols, rows, s, mortar = 2.2) {
  const h = TS / rows, r = Math.floor(y / h), w = TS / cols, sx = x + (r % 2) * w / 2, c = Math.floor(sx / w);
  const fx = sx - c * w, fy = y - r * h, e = Math.min(fx, w - fx, fy, h - fy);
  return { e, id: h2(mod(c, cols), r, s), fx: fx / w, fy: fy / h, m: e < mortar, bev: (fx < mortar + 2 || fy < mortar + 2) ? 1 : (w - fx < mortar + 2 || h - fy < mortar + 2) ? -1 : 0 };
}
// неровная каменная кладка
function ashlarRows(x, y, rows, s) {
  const h = TS / rows, r = Math.floor(y / h); let acc = 0, c = 0; const n = 3 + Math.floor(h2(r, 1, s) * 3), ws = []; let sum = 0;
  for (let i = 0; i < n; i++) { const w = 0.6 + h2(r, i + 2, s); ws.push(w); sum += w; }
  const xx = mod(x + h2(r, 77, s) * TS, TS); let w = 0;
  for (c = 0; c < n; c++) { w = ws[c] / sum * TS; if (xx < acc + w || c === n - 1) break; acc += w; }
  const fx = xx - acc, fy = y - r * h, e = Math.min(fx, w - fx, fy, h - fy);
  return { e, id: h2(r, c, s + 3), bev: (fx < 5 || fy < 5) ? 1 : (w - fx < 5 || h - fy < 5) ? -1 : 0 };
}
// y растёт вниз картинки; для стен v=0 — пол, т.е. низ стены = последний ряд. yy — высота в метрах от пола (плитка 4 м)
const up = y => (TS - 1 - y) / TS * 4;

const P = {
  rock: (x, y) => mul(hex(0x15130f), 0.6 + fbm(x, y, 8, 1)),
  cobble(x, y) {
    const wx = x + (noise(x, y, 8, 40) - .5) * 5, wy = y + (noise(x, y, 8, 41) - .5) * 5;
    const [d1, d2, id, cx, cy] = voro(wx, wy, 15, 3, 0.62), e = d2 - d1, n = fbm(x, y, 16, 4);
    let c = mix(hex(0x55565b), hex(0x7a736a), id); c = mix(c, hex(0x4a5058), h2(id * 999 | 0, 2, 3) * .7);
    const dome = clamp(e * 2.4) * .55 + .45, li = 1 + (cx + cy) * .55;
    c = mul(c, dome * li * (0.72 + n * .5)); if (e < .13) c = mix(hex(0x17160f), hex(0x2a2a1a), n); const g = e < .13 ? .05 : .65 * (.5 + n);
    return [...mul(c, .95), g];
  },
  slabs(x, y) {
    const b = ashlarRows(x, y, 5, 21), n = fbm(x, y, 8, 5, 5), k = noise(x, y, 64, 6);
    let c = mix(hex(0x5f6064), hex(0x77726a), b.id); c = mul(c, .66 + n * .55 + (k - .5) * .12 + b.bev * .06);
    if (b.e < 2) c = hex(0x1e1d19); const cr = Math.abs(noise(x, y, 7, 33) - .5); if (cr < .007 && b.id > .55 && noise(x, y, 9, 34) > .55) c = mul(c, .6);
    return [...c, .35 * n];
  },
  grass(x, y) {
    const n = fbm(x, y, 8, 11), k = h2(x, y, 5), b = noise(x, y, 80, 12, 28); let c = mix(hex(0x23301b), hex(0x4a5a2c), b * .7 + n * .4);
    c = mix(c, hex(0x5a5030), clamp(n * 2.2 - 1.25) * .8); return mul(c, .62 + b * .55 + k * .16);
  },
  gravel(x, y) {
    const [d1, d2, id] = voro(x, y, 44, 14, .9), n = fbm(x, y, 6, 15); let c = mix(hex(0x5d564b), hex(0x8a8272), id);
    return mul(c, (.5 + clamp((d2 - d1) * 1.6) * .55) * (.62 + n * .6));
  },
  cityBrick(x, y) {
    const b = bricks(x, y, 10, 26, 7, 1.3), n = fbm(x, y, 8, 8), g = noise(x, y, 90, 9);
    let c = mix(hex(0x59352a), hex(0x7d5240), b.id); if (b.id > .86) c = hex(0x3d2a26); c = mul(c, .68 + g * .3 + n * .28 + b.bev * .09);
    if (b.m) c = mul(hex(0x55504a), .6 + g * .3); c = mul(c, 1 - clamp(.55 - up(y)) * .7 * n); return mix(c, hex(0x24221f), clamp(n * 2 - 1.1) * .6);
  },
  stoneBlock(x, y) {
    const b = ashlarRows(x, y, 9, 31), n = fbm(x, y, 9, 32, 5), g = noise(x, y, 110, 9);
    let c = mix(hex(0x5b5a56), hex(0x7a746a), b.id); c = mix(c, hex(0x4c5148), clamp(n * 2.4 - 1.2)); c = mul(c, .6 + n * .5 + (g - .5) * .2 + b.bev * .1);
    if (b.e < 1.8) c = mul(hex(0x25231f), .7 + n * .5); return c;
  },
  facade(x, y) { // штукатурка с фахверком
    const h = up(y), n = fbm(x, y, 6, 42, 5), g = noise(x, y, 100, 43); let c = mul(mix(hex(0x9a8d74), hex(0xb5a888), n), .68 + n * .36 + (g - .5) * .08);
    c = mix(c, hex(0x5a5140), clamp(n * 2.6 - 1.5)); let m = false, id = 0, hor = false; const xm = x / TS * 4;
    const V = (c0, w) => Math.abs(mod(xm - c0 + 2, 4) - 2) < w, H = (c0, w) => Math.abs(h - c0) < w;
    if (V(0, .14) || V(2, .11)) { m = true; id = 1; } if (H(.14, .15) || H(3.86, .15) || H(2.0, .09)) { m = true; hor = true; id = 2; }
    if (!m && h > 2.05 && h < 3.75) { const t = (h - 2.0) / 1.75, xx = mod(xm, 4); const a = xx < 2 ? lerp(.15, 1.9, t) : lerp(3.85, 2.1, t); if (Math.abs(xx - a) < .13) { m = true; id = 3; } }
    if (m) { const w = woodGrain(x, y, hor, id * .23, 44); c = mul(hex(0x4a3524), .55 + w * .7); }
    return c;
  },
  ashlar(x, y) {
    const b = ashlarRows(x, y, 7, 51), n = fbm(x, y, 7, 52, 5), g = noise(x, y, 100, 53); let c = mix(hex(0x77705f), hex(0x968c78), b.id);
    c = mul(c, .66 + n * .4 + (g - .5) * .14 + b.bev * .1); if (b.e < 1.5) c = mul(hex(0x37332b), .8); return c;
  },
  wallGreen: (x, y) => wainscot(x, y, 0x2c4a3a, 0x4c7050, 0x3d2817),
  wallRed: (x, y) => wainscot(x, y, 0x5a1f1e, 0x8a3a2c, 0x35200f),
  wallPlain(x, y) {
    const h = up(y), n = fbm(x, y, 6, 61, 5), g = noise(x, y, 100, 62); let c = mul(mix(hex(0x8c8069), hex(0xa89b80), n), .68 + n * .35 + (g - .5) * .08);
    const cr = Math.abs(noise(x, y, 6, 66) - .5); if (cr < .006 && noise(x, y, 9, 67) > .58) c = mul(c, .7);
    if (h < .9) { c = mul(mix(hex(0x5f4b36), hex(0x6d583f), n), .7 + n * .35 + (g - .5) * .1); if (h > .84) c = mul(hex(0x3a2a1a), .9 + g * .3); } if (h < .12) c = mul(hex(0x33251a), .8 + g * .4);
    return c;
  },
  planks(x, y) {
    const b = boards(x, y, 14, true, 71, 2), w = woodGrain(x, y, true, b.id, 72); let c = mix(hex(0x5c4229), hex(0x7a5a38), b.id); c = mul(c, .5 + w * .75);
    if (b.e < 1.1 || b.e2 < .9) c = mul(c, .28); if (Math.abs(b.g - 5) < 1.2 && (Math.abs(b.f - .25) < .07 || Math.abs(b.f - .75) < .07)) c = hex(0x1c1712); return [...c, .12];
  },
  parquet(x, y) {
    const s = 32, cx = Math.floor(x / s), cy = Math.floor(y / s), hor = (cx + cy) % 2 === 0, a = hor ? mod(y, s) : mod(x, s), k = Math.floor(a / 8), f = a - k * 8, id = h2(cx * 9 + k, cy, 81);
    const w = woodGrain(x, y, hor, id, 82); let c = mix(hex(0x5a3a1f), hex(0x855a31), id * .8); c = mul(c, .55 + w * .65); if (f < 1 || mod(x, s) < 1 || mod(y, s) < 1) c = mul(c, .45); return [...c, .5];
  },
  marble(x, y) {
    const s = 64, d = (Math.floor(x / s) + Math.floor(y / s)) % 2, v = Math.abs(fbm(x + d * 90, y + 40 * d, 5, 91, 5) - .5), n = fbm(x, y, 9, 92);
    let c = d ? mix(hex(0xa9a08e), hex(0xc2b9a6), n) : mix(hex(0x231f20), hex(0x383236), n); if (v < .025) c = mix(c, d ? hex(0x7a705f) : hex(0x6a6266), 1 - v / .025);
    const ex = mod(x, s), ey = mod(y, s); if (ex < 1.2 || ey < 1.2) c = hex(0x14110f); return [...mul(c, .8), .9];
  },
  kitchen(x, y) {
    const s = 32, id = h2(Math.floor(x / s), Math.floor(y / s), 95), n = fbm(x, y, 10, 96), ex = mod(x, s), ey = mod(y, s); let c = mix(hex(0x7a4a34), hex(0x95614a), id); c = mul(c, .62 + n * .5);
    if (ex < 2 || ey < 2) c = hex(0x2f2620); else if (ex < 4 || ey < 4) c = mul(c, 1.15); return [...c, .3];
  },
  ceilPlaster(x, y) { // кессоны
    const s = 128, ex = Math.min(mod(x, s), s - mod(x, s)), ey = Math.min(mod(y, s), s - mod(y, s)), e = Math.min(ex, ey), n = fbm(x, y, 8, 97); let c = mul(hex(0x8f8570), .7 + n * .4);
    if (e < 9) { const w = woodGrain(x, y, ey < ex, .3, 98); c = mul(hex(0x4a3422), .5 + w * .7); if (e > 7) c = mul(c, .5); } else if (e < 13) c = mul(c, .72); return c;
  },
  ceilWood(x, y) {
    const b = boards(x, y, 10, false, 101, 1), w = woodGrain(x, y, false, b.id, 102); let c = mul(mix(hex(0x4a3521), hex(0x5f462c), b.id), .5 + w * .7); if (b.e < 1.2) c = mul(c, .3);
    const m = mod(y, 64); if (m < 13) { const g = woodGrain(x, y, true, .7, 103); c = mul(hex(0x3d2a19), .6 + g * .7); if (m < 1.5) c = mul(c, 1.6); if (m > 11) c = mul(c, .35); } else if (m < 19) c = mul(c, .55); return c;
  },
  slate(x, y) {
    const rows = 16, h = TS / rows, r = Math.floor(y / h), w = 16, sx = x + (r % 2) * 8, cc = Math.floor(sx / w), id = h2(mod(cc, 16), r, 111), fx = mod(sx, w), fy = y - r * h, n = fbm(x, y, 12, 112);
    let c = mix(hex(0x33383f), hex(0x4c5157), id); c = mul(c, .6 + n * .5 + (fy / h) * .18); if (fx < 1 || fy < 1.6) c = mul(c, .35); if (id > .93) c = mix(c, hex(0x4a4a30), .5); return [...c, .4];
  },
  metal(x, y) {
    const s = 128, ex = mod(x, s), ey = mod(y, s), n = fbm(x, y, 10, 121), g = noise(x, y, 100, 122, 12); let c = mul(mix(hex(0x474a4d), hex(0x5e5a54), n), .6 + g * .4); c = mix(c, hex(0x5e3a22), clamp(n * 2.6 - 1.5) * .8);
    if (ex < 2 || ey < 2) c = hex(0x0f0f10); else if (ex < 4 || ey < 4) c = mul(c, 1.4); const rx = mod(ex, 32) - 16, ry = mod(ey, 32) - 16, onE = ex < 32 || ex > 96 || ey < 32 || ey > 96;
    if (onE && Math.hypot(rx, ry) < 4) c = mul(hex(0x7c7a76), rx + ry < 0 ? 1.05 : .55); return [...c, .6];
  },
  // двери: вся текстура = одна створка (u 0..1, v 0..1)
  doorWood(x, y) {
    const b = boards(x, y, 6, false, 131, 1), w = woodGrain(x, y, false, b.id, 132); let c = mul(mix(hex(0x4e3823), hex(0x6a4c2f), b.id), .5 + w * .75); if (b.e < 1.8) c = mul(c, .25);
    for (const yy of [40, 206]) if (Math.abs(y - yy) < 11) { const n = noise(x, y, 40, 133); c = mul(hex(0x34343a), .7 + n * .6); if (Math.abs(y - yy) > 9) c = mul(c, .5); if (mod(x, 36) < 9 && Math.abs(y - yy) < 5) c = hex(0x6a6a70); }
    if (x < 4 || x > 251 || y < 3) c = mul(c, .5); const r = Math.hypot(x - 226, y - 132); if (Math.abs(r - 11) < 2.5) c = hex(0x6b6860); if (Math.hypot(x - 226, y - 121) < 6) c = hex(0x3a3a40); return c;
  },
  doorFine(x, y) {
    const w = woodGrain(x, y, false, .4, 141); let c = mul(hex(0x5a3218), .5 + w * .8); const px = x < 128 ? x : 255 - x;
    for (const [a, b] of [[22, 100], [116, 150], [166, 238]]) if (px > 22 && px < 116 && y > a && y < b) { const e = Math.min(px - 22, 116 - px, y - a, b - y); if (e < 7) c = mul(c, (y - a < 7 || px - 22 < 7) ? .5 : 1.5); else c = mul(c, 1.12); }
    if (Math.abs(x - 128) < 2) c = mul(c, .6); if (x < 4 || x > 251 || y < 3) c = mul(c, .45); const r = Math.hypot(x - 238, y - 134); if (r < 9) c = mul(hex(0xc09540), 1.1 - (x - 230 + y - 126) * .025); return [...c, .5];
  },
  doorIron(x, y) {
    const n = fbm(x, y, 8, 151), g = noise(x, y, 100, 152); let c = mul(mix(hex(0x3c3f44), hex(0x55514b), n), .65 + g * .35); c = mix(c, hex(0x5a3820), clamp(n * 2.4 - 1.4) * .7);
    for (const yy of [26, 128, 230]) if (Math.abs(y - yy) < 13) { c = mul(c, 1.35); if (Math.abs(y - yy) > 11) c = mul(c, .4); const d = Math.hypot(mod(x, 32) - 16, y - yy); if (d < 5) c = mul(hex(0x8a8680), mod(x, 32) - 16 + y - yy < 0 ? 1.1 : .5); }
    for (const xx of [12, 244]) if (Math.abs(x - xx) < 11) { c = mul(c, 1.2); const d = Math.hypot(x - xx, mod(y, 32) - 16); if (d < 5) c = mul(hex(0x8a8680), .8); }
    if (Math.hypot(x - 206, y - 128) < 15) c = hex(0x9a7a34); if (Math.hypot(x - 206, y - 124) < 4 || (Math.abs(x - 206) < 2 && y > 124 && y < 136)) c = hex(0x0a0a0a); return [...c, .6];
  },
  books(x, y) {
    const row = 64, r = Math.floor(y / row), fy = mod(y, row); if (fy > 56) { const w = woodGrain(x, y, true, .2, 161); return mul(hex(0x3a2614), .6 + w * .8); }
    let a = 0, i = 0, w = 0; while (true) { w = 7 + Math.floor(h2(r, i, 162) * 11); if (x < a + w || a + w > TS) break; a += w; i++; }
    const id = h2(r, i, 163), hh = 8 + h2(r, i, 164) * 14, fx = x - a; if (fy < hh || h2(r, i, 165) > .94) return mul(hex(0x120c07), .8);
    let c = [hex(0x5a1f1a), hex(0x23402f), hex(0x2a3350), hex(0x6a4a24), hex(0x4a3222), hex(0x7a6a48)][Math.floor(id * 6)]; const t = fx / w; c = mul(c, .55 + Math.sin(t * Math.PI) * .55); if (fx < 1) c = mul(c, .3);
    if (Math.abs(fy - hh - 8) < 1.5 || Math.abs(fy - 48) < 1.5) c = mul(hex(0xb08a3c), .4 + Math.sin(t * Math.PI) * .6); return c;
  },
  crate(x, y) {
    const b = boards(x, y, 6, true, 171, 1), w = woodGrain(x, y, true, b.id, 172); let c = mul(mix(hex(0x5f4a30), hex(0x806541), b.id), .5 + w * .65); if (b.e < 1.6) c = mul(c, .3); const e = Math.min(x, y, 255 - x, 255 - y);
    const fr = e < 26, dg = Math.abs(x - y) < 17 && e > 20; if (fr || dg) { const hor = Math.min(y, 255 - y) < 26; const g = woodGrain(x, y, dg && !fr ? false : hor, .6, 173); c = mul(hex(0x6d5436), .55 + g * .65); if ((fr && e > 23) || (dg && Math.abs(x - y) > 14)) c = mul(c, .45); if (e < 2) c = mul(c, .5); }
    if (fr && Math.hypot(mod(x, 230) - 13, mod(y, 230) - 13) < 4) c = hex(0x24211e); return c;
  },
  barrel(x, y) {
    const b = boards(x, y, 6, false, 181, 1), w = woodGrain(x, y, false, b.id, 182); let c = mul(mix(hex(0x5a4027), hex(0x755534), b.id), .5 + w * .7); if (b.e < 1.8) c = mul(c, .35);
    for (const yy of [22, 78, 178, 234]) if (Math.abs(y - yy) < 9) c = mul(hex(0x3f3f43), (Math.abs(y - yy) > 7 ? .5 : 1) * (.7 + noise(x, y, 40, 183) * .5)); return c;
  },
  darkWood: (x, y) => { const w = woodGrain(x, y, true, .5, 191), n = fbm(x, y, 5, 192); return [...mul(hex(0x4a2e18), .5 + w * .65 + n * .15), .35]; },
  carpet(x, y) {
    const a = mod(x, 64) - 32, b = mod(y, 64) - 32, d = Math.abs(a) + Math.abs(b), k = h2(x, y, 201); let c = hex(0x6a1c1c); if (d < 8) c = hex(0xb08a45); else if (d < 14) c = hex(0x2c2440); else if (Math.abs(d - 27) < 2) c = hex(0xa07a3c); else if (d > 31) c = hex(0x571618);
    return mul(c, .72 + k * .3 + (y % 2) * .08);
  },
  runner(x, y) { // u — поперёк
    const e = Math.min(x, 255 - x), k = h2(x >> 1, y >> 1, 203); let c = hex(0x6e1d1b); if (e < 6) c = hex(0x3a1210); else if (e < 16) c = hex(0xa8823e); else if (e < 20) c = hex(0x2c1a24); else if (e < 34) c = (Math.floor(y / 8) % 2) ? hex(0x2f2a48) : hex(0x8a3a28); else if (e < 38) c = hex(0xa8823e);
    else { const a = Math.abs(x - 128), b = Math.abs(mod(y, 85.33) - 42.7), d = a * .8 + b; if (d < 10) c = hex(0xc09a50); else if (d < 20) c = hex(0x2c2440); else if (Math.abs(d - 40) < 3) c = hex(0x94682f); } return mul(c, .7 + k * .32);
  },
  cloth(x, y) { const f = noise(x, y, 5, 211), k = h2(x, y, 212); return mul(hex(0x8a8272), .55 + f * .5 + k * .1 + ((x + y) % 2) * .04); },
  winLit(x, y) {
    const r = lead(x, y); if (r < 0) return [...hex(0x17120c), 0]; const n = noise(x, y, 5, 221), v = 1 - Math.hypot(x - 128, (y - 150) * .8) / 210; return [...mul(mix(hex(0xd98a35), hex(0xffd88a), clamp(v * .8 + r * .35 + n * .2)), .75 + v * .4), 1];
  },
  winDark(x, y) { const r = lead(x, y); if (r < 0) return [...hex(0x1a1713), .1]; const n = noise(x, y, 6, 222); return [...mul(mix(hex(0x141a26), hex(0x2a3444), r * .6 + n * .5), .9), .95]; },
  hedge(x, y) { const [d1, d2, id] = voro(x, y, 26, 231, .95), n = fbm(x, y, 7, 232); return mul(mix(hex(0x1d2c17), hex(0x3f5428), id * .6 + n * .4), .35 + clamp((d2 - d1) * 1.4) * .5 + n * .4); },
  paint: (x, y) => painting(x, y),
  tapestry(x, y) {
    const k = h2(x >> 1, y >> 1, 241), e = Math.min(x, y, 255 - x, 255 - y); let c = hex(0x23344a); if (e < 14) c = hex(0x8a6a30); else if (e < 20) c = hex(0x5a1c1c); else {
      const dx = x - 128, dy = y - 120, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r < 34) c = hex(0xc89a3e); else if (r < 74 && Math.cos(a * 12) > (r - 34) / 40 * 1.6 - .6) c = hex(0xb07f2e); if (Math.abs(r - 88) < 5 && Math.cos(a * 20) > -.4) c = hex(0x7d7d84); if (y > 226) c = hex(0x5a1c1c);
    } return mul(c, .6 + k * .3 + noise(x, y, 5, 242) * .25);
  },
  soot(x, y) { const b = bricks(x, y, 8, 16, 251, 2), n = fbm(x, y, 6, 252); let c = mul(mix(hex(0x5a4038), hex(0x6e5247), b.id), .5 + n * .5); if (b.m) c = hex(0x2a2522); return c; },
  iron(x, y) { const n = fbm(x, y, 9, 261), g = noise(x, y, 80, 262); return [...mix(mul(hex(0x34363a), .6 + g * .6), hex(0x4c3222), clamp(n * 2.4 - 1.35) * .7), .5]; },
  gold(x, y) { const n = fbm(x, y, 5, 271); return [...mul(hex(0xc8962e), .65 + n * .7), 1]; },
  hay(x, y) { const n = noise(x, y, 90, 281, 14), m = noise(x + y, y, 60, 282, 20), f = fbm(x, y, 5, 283); return mul(mix(hex(0x6d5626), hex(0xa58a45), n * .6 + m * .4), .45 + f * .6); },
  bark(x, y) { const n = noise(x + noise(x, y, 6, 291) * 20, y, 30, 292, 5), f = fbm(x, y, 8, 293); return mul(mix(hex(0x241c15), hex(0x4d4032), n), .5 + f * .7); },
  salt(x, y) { const n = fbm(x, y, 7, 301, 5), k = h2(x, y, 302); return [...mul(mix(hex(0x8d8d92), hex(0xcfcfd2), n), .62 + k * .3 + n * .2), .5]; },
  chain(x, y) { const s = 16, r = Math.floor(y / s), a = mod(x + (r % 2) * 8, s) - 8, b = mod(y, s) - 8, d = Math.hypot(a, b * 1.1); let c = Math.abs(d - 6) < 1.9 ? mul(hex(0x8c9096), .75 - b * .05) : hex(0x17181b); return [...mul(c, .8 + noise(x, y, 6, 401) * .4), .5]; },
  leather(x, y) { const n = fbm(x, y, 8, 411), [d1, d2] = voro(x, y, 24, 412); return [...mul(hex(0x8a6a4a), .55 + n * .5 + clamp((d2 - d1) * .8) * .18), .25]; },
  linen(x, y) { const n = noise(x, y, 4, 421, 3), k = h2(x >> 1, y >> 1, 422); return mul(hex(0xbdb5a4), .55 + n * .5 + k * .08 + ((x >> 1) + (y >> 1)) % 2 * .05); },
  face: (x, y) => face(x, y),
  tabard(x, y) { // u: 0.5 — середина груди; солнце в цепях на гербе
    const n = noise(x, y, 6, 431), k = h2(x >> 1, y >> 1, 432); let c = hex(0x5e1f1c); const dx = (x - 128), dy = (y - 92), r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r < 15) c = hex(0xd0a040); else if (r < 32 && Math.cos(a * 8) > (r - 15) / 17 * 1.6 - .6) c = hex(0xb98630); else if (Math.abs(r - 39) < 2.6 && Math.cos(a * 14) > -.35) c = hex(0x86868c); if (y > 238) c = hex(0xa87f34); if (Math.abs(x - 128) > 118) c = mul(c, .6); return mul(c, .62 + n * .5 + k * .1); },
  paper(x, y) { const n = fbm(x, y, 6, 441), e = Math.min(x, y, 255 - x, 255 - y); let c = mul(mix(hex(0xb89a66), hex(0xd8c090), n), .9); if (e < 10) c = mul(c, .72); if (x > 30 && x < 226 && y > 36 && y < 226 && mod(y, 22) < 5 && noise(x, y, 40, 442, 12) > .36) c = mul(c, .42); return c; },
  beam: (x, y) => { const w = woodGrain(x, y, true, .1, 311), n = fbm(x, y, 5, 312); return mul(hex(0x5f4329), .45 + w * .7 + n * .2); },
};
function face(x, y) { // развёртка головы: u=0.5 — нос, v вниз от темени к шее
  const u = (x - 128) / 128, v = y / 255, n = fbm(x, y, 8, 451); let c = mul(mix(hex(0xb07a58), hex(0xc99572), n), .92 - Math.abs(u) * .25); const a = Math.abs(u); if (v < .2 || a > .62) c = mul(hex(0x3d2a1c), .6 + n * .7);
  if (v > .36 && v < .56 && a > .06 && a < .3) c = mul(c, .78); if (Math.abs(v - .37) < .018 && a > .07 && a < .27) c = hex(0x3a281b); if (Math.abs(v - .455) < .03 && Math.abs(a - .165) < .062) { c = hex(0xc9beac); if (Math.abs(a - .16) < .026) c = hex(0x1a1512); } if (Math.abs(v - .42) < .009 && Math.abs(a - .165) < .07) c = hex(0x2c1d14);
  if (a < .055 && v > .42 && v < .62) c = mul(c, u < 0 ? 1.18 : .86); if (a < .085 && v > .59 && v < .63) c = mul(c, .7); if (a < .11 && Math.abs(v - .715) < .012) c = hex(0x6a342a); if (v > .66 && v < .92 && a < .42) c = mix(c, hex(0x54402f), .34 + (h2(x >> 1, y >> 1, 452) - .5) * .4); if (a < .15 && v > .645 && v < .69) c = mul(hex(0x4a3222), .8 + n * .4); return c;
}
function lead(x, y) { // ромбы свинцового переплёта; <0 — переплёт
  if (x < 9 || x > 246 || y < 9 || y > 246 || Math.abs(x - 128) < 6 || Math.abs(y - 100) < 5) return -1; const u = (x + y * .6) / 26, v = (x - y * .6) / 26, fu = mod(u, 1), fv = mod(v, 1); if (fu < .1 || fv < .1) return -1; return h2(Math.floor(u), Math.floor(v), 220);
}
function wainscot(x, y, a, b, wood) {
  const h = up(y), g = noise(x, y, 100, 305), n = fbm(x, y, 5, 306); let c;
  if (h < 1.25) { const w = woodGrain(x, y, false, .3, 307), px = mod(x, 64); c = mul(hex(wood), .6 + w * .85); if (h < .2) c = mul(c, h > .17 ? 1.7 : .8); else if (h > 1.15) c = mul(c, h > 1.21 ? 1.9 : .75); else { const e = Math.min(px, 64 - px), eh = Math.min(h - .2, 1.15 - h) * 64; if (e > 9 && eh > 8) { const e2 = Math.min(e - 9, eh - 8); if (e2 < 3) c = mul(c, (px < 32 && e - 9 < 3) || h > .9 ? .45 : 1.55); else c = mul(c, 1.12); } } return [...c, .35]; }
  if (h > 3.55) { const w = woodGrain(x, y, true, .8, 308); c = mul(hex(wood), .7 + w * .8); if (h < 3.6) c = mul(c, .5); return c; }
  const px = mod(x, 64) - 32, py = mod(y, 64) - 32, q = mod(x + 32, 64) - 32, r = mod(y + 32, 64) - 32; const mt = (u, v) => { const d = Math.hypot(u, v * .72), A = Math.atan2(v, u); return d < 9 + 6 * Math.abs(Math.cos(A * 2.5)) || Math.abs(d - 22 - 3 * Math.cos(A * 6)) < 1.6; };
  c = mix(hex(a), hex(b), (mt(px, py) || mt(q, r)) ? .85 : .12); c = mul(c, .68 + g * .14 + n * .4); return c;
}
function painting(x, y) { // 4 картины 128×128 в раме
  const qx = x >> 7, qy = y >> 7, u = x & 127, v = y & 127, e = Math.min(u, v, 127 - u, 127 - v), id = qx + qy * 2, g = noise(x, y, 60, 321) - .5; if (e < 9) { const t = e / 9; return [...mul(hex(0x9a7430), (.5 + Math.sin(t * Math.PI) * .6) * ((u < 9 || v < 9) ? 1.15 : .7)), .6]; } if (e < 11) return hex(0x120d08);
  let c; if (id === 0) { // портрет
    c = mix(hex(0x2a2018), hex(0x4a3a26), 1 - Math.hypot(u - 50, v - 40) / 90); const hd = Math.hypot((u - 64) / 15, (v - 48) / 20); if (v > 70 && Math.abs(u - 64) < 18 + (v - 70) * .7) c = mul(hex(0x4a1717), .8 + (64 - u) * .008); if (v > 66 && v < 76 && Math.abs(u - 64) < 17) c = hex(0xc9c2ae); if (hd < 1) { c = mul(hex(0xb98a66), 1 - (u - 58) * .02); if (Math.abs(v - 46) < 1.6 && (Math.abs(u - 57) < 3 || Math.abs(u - 70) < 3)) c = hex(0x1a1210); if (Math.abs(v - 58) < 1.2 && Math.abs(u - 64) < 5) c = hex(0x7a3a30); if (v > 58 && Math.abs(u - 64) < 11 - Math.abs(v - 62) * .3) c = v > 60 ? hex(0x4a3524) : c; } else if (hd < 1.25 && v < 50) c = hex(0x33241a);
  } else if (id === 1) { // корабль
    c = v < 70 ? mix(hex(0x36465a), hex(0xc09060), v / 70) : mix(hex(0x33484f), hex(0x18262c), (v - 70) / 50); if (v > 70 && (v + Math.floor(u / 9)) % 7 === 0) c = mul(c, 1.5); if (v > 60 && v < 78 && Math.abs(u - 64) < 30 - (v - 60) * .8) c = hex(0x2b1a0e); for (const m of [46, 64, 82]) { if (Math.abs(u - m) < 1 && v > 22 && v < 62) c = hex(0x24170c); if (v > 28 && v < 54 && u > m - 8 && u < m + 8 - (v - 41) ** 2 * .02) c = hex(0xb8a988); }
  } else if (id === 2) { // пейзаж с башней
    c = mix(hex(0x5a6a72), hex(0xc8a878), clamp(v / 74)); const hl = 72 + Math.sin(u * .07) * 9; if (v > hl) c = mul(mix(hex(0x47572c), hex(0x6a6a35), noise(u, v, 20, 331)), 1 - (v - hl) * .007); if (Math.abs(u - 84) < 7 && v > 38 && v < 82) c = mul(hex(0x6a6258), u < 84 ? 1.1 : .7); if (Math.abs(u - 84) < 10 - (38 - v) * .6 && v <= 38 && v > 22) c = hex(0x5a2a20);
  } else { // скованное солнце
    c = mix(hex(0x1c1420), hex(0x3a2030), 1 - v / 128); const dx = u - 64, dy = v - 62, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (r < 20) c = hex(0xe0b050); else if (r < 40 && Math.cos(a * 10) > (r - 20) / 20 * 1.7 - .7) c = hex(0xb8802e); if (Math.abs(dx - dy) < 3 && (Math.floor((dx + dy) / 5) % 2 || Math.abs(dx - dy) > 1)) c = hex(0x55555c); if (Math.abs(dx + dy) < 3 && (Math.floor((dx - dy) / 5) % 2 || Math.abs(dx + dy) > 1)) c = hex(0x55555c);
  } return mul(c, .85 + g * .22);
}
export function paintLayer(name, out, off) {
  const f = P[name] || P.rock; let o = off;
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const c = f(x, y); out[o++] = clamp(c[0]) * 255; out[o++] = clamp(c[1]) * 255; out[o++] = clamp(c[2]) * 255; out[o++] = clamp(c[3] || 0) * 255;
  }
}
export function paintAll() { const d = new Uint8Array(MATS.length * TS * TS * 4); MATS.forEach((m, i) => paintLayer(m[0], d, i * TS * TS * 4)); return d; }
export { MAT, rnd };
