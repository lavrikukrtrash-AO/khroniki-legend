// Компилятор уровня. Мир изначально сплошной; воздух вырезается коробками (как в Dark Engine),
// поверх ставятся сплошные блоки и предметы. На выходе — квады для рендера и AABB для физики.
import { MAT, MATS } from './mats.js';
const M = m => { if (!(m in MAT)) throw new Error('нет материала ' + m); return MAT[m]; };
const EPS = 1e-6;

export class Builder {
  constructor(bounds) {
    this.bounds = bounds; this.ops = []; this.quads = []; this.boxes = [];
    this.lights = []; this.doors = []; this.items = []; this.npcs = []; this.notes = []; this.climb = []; this.zones = []; this.marks = {}; this.levers = []; this.water = []; this.flames = [];
    this.xf = [[0, 0, 0, 0]];
  }
  // ---------- CSG
  air(a, b, m = {}) { this.ops.push({ air: true, a, b, f: m.f, w: m.w, c: m.c, oy: m.oy ?? a[1] }); return this; }
  solid(a, b, m, o = {}) { if (typeof m === 'string') m = { t: m, s: m, b: m }; this.ops.push({ air: false, a, b, t: m.t || m.s, s: m.s || m.t, bt: m.b || m.s || m.t, oy: o.oy ?? a[1] }); return this; }
  stairs(axis, dir, a0, a1, s0, s1, y0, y1, n, m, base) { // axis: ось подъёма, dir: ±1; a — вдоль, s — поперёк
    const run = (a1 - a0) / n, rise = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const p = dir > 0 ? a0 + i * run : a1 - (i + 1) * run, top = y0 + (i + 1) * rise;
      const A = axis === 'x' ? [p, base ?? y0, s0] : [s0, base ?? y0, p], B = axis === 'x' ? [p + run, top, s1] : [s1, top, p + run]; this.solid(A, B, m);
    }
  }
  // ---------- меши предметов
  push(x, y, z, rot = 0) { this.xf.push([x, y, z, rot]); return this; } pop() { this.xf.pop(); return this; }
  T(p) { let q = p; for (let i = this.xf.length - 1; i > 0; i--) { const [x, y, z, r] = this.xf[i], c = Math.cos(r), s = Math.sin(r); q = [q[0] * c + q[2] * s + x, q[1] + y, -q[0] * s + q[2] * c + z]; } return q; }
  quad(p, mat, uv, o = {}) { const q = { p: p.map(v => this.T(v)), mat: M(mat), uv, ...o }; this.quads.push(q); return q; }
  // коробка; mats: строка или {px,nx,py,ny,pz,nz}; skip — какие грани не нужны
  box(a, b, mats, o = {}) {
    const m = k => typeof mats === 'string' ? mats : (mats[k] ?? mats.all), [x0, y0, z0] = a, [x1, y1, z1] = b, sk = o.skip || '', fit = o.fit;
    const F = (k, p, u, v) => { if (sk.includes(k)) return; const mm = m(k); if (!mm) return; const s = MATS[M(mm)][1] || 1; const f = fit || !MATS[M(mm)][1]; const U = f ? 1 : u / s, V = f ? 1 : v / s; const ou = f ? 0 : (o.ou || 0), ov = f ? 0 : (o.ov || 0); this.quad(p, mm, [[ou, ov], [ou + U, ov], [ou + U, ov + V], [ou, ov + V]], o.q); };
    F('px', [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], z1 - z0, y1 - y0); F('nx', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], z1 - z0, y1 - y0);
    F('py', [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], x1 - x0, z1 - z0); F('ny', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], x1 - x0, z1 - z0);
    F('pz', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], x1 - x0, y1 - y0); F('nz', [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], x1 - x0, y1 - y0);
    if (o.col !== false) this.col(a, b, typeof mats === 'string' ? mats : (mats.py || mats.all), o);
    return this;
  }
  col(a, b, mat, o = {}) { // коллайдер (после поворота — охватывающий AABB)
    const p = this.T(a), q = this.T(b), c = this.T([a[0], a[1], b[2]]), d = this.T([b[0], a[1], a[2]]); const X = [p[0], q[0], c[0], d[0]], Z = [p[2], q[2], c[2], d[2]];
    this.boxes.push({ a: [Math.min(...X), Math.min(p[1], q[1]), Math.min(...Z)], b: [Math.max(...X), Math.max(p[1], q[1]), Math.max(...Z)], m: M(mat), see: o.see || 0 });
  }
  lathe(prof, n, mat, o = {}) { // профиль [[r,y],...] снизу вверх
    const us = o.us || 1; let vy = 0; for (let j = 0; j + 1 < prof.length; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], L = Math.hypot(r1 - r0, y1 - y0) || .01, s = MATS[M(mat)][1] || 1;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, P = (r, y, t) => [Math.cos(t) * r, y, -Math.sin(t) * r]; const R = Math.max(r0, r1), u0 = R * a / s * us, u1 = R * b / s * us;
        if (r0 < 1e-4 && r1 < 1e-4) continue; const v0 = o.fitV ? (y0 - prof[0][1]) / (prof[prof.length - 1][1] - prof[0][1]) : vy / s, v1 = o.fitV ? (y1 - prof[0][1]) / (prof[prof.length - 1][1] - prof[0][1]) : (vy + L) / s;
        if (r1 < 1e-4) this.quad([P(r0, y0, a), P(r0, y0, b), P(0, y1, 0), P(0, y1, 0)], mat, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); else if (r0 < 1e-4) this.quad([P(0, y0, 0), P(r1, y1, b), P(r1, y1, a), P(r1, y1, a)], mat, [[u0, v0], [u1, v1], [u0, v1], [u0, v1]]);
        else this.quad([P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a)], mat, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
      } vy += L;
    } if (o.col) this.col([-o.col, prof[0][1], -o.col], [o.col, prof[prof.length - 1][1], o.col], mat, o);
  }
  tube(a, b, r0, r1, n, mat, o = {}) { // цилиндр между точками
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), w = d.map(v => v / L), t = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = cr(t, w); const ul = Math.hypot(...u); u = u.map(v => v / ul); const v = cr(w, u), s = MATS[M(mat)][1] || 1;
    for (let i = 0; i < n; i++) { const A = i / n * 6.283185, B = (i + 1) / n * 6.283185, P = (c, r, t) => c.map((k, j) => k + (u[j] * Math.cos(t) + v[j] * Math.sin(t)) * r); this.quad([P(a, r0, A), P(a, r0, B), P(b, r1, B), P(b, r1, A)], mat, [[A * r0 / s, 0], [B * r0 / s, 0], [B * r0 / s, L / s], [A * r0 / s, L / s]], o); }
  }
  light(o) { o.id = this.lights.length; const w = this.T([o.x, o.y, o.z]); o.x = w[0]; o.y = w[1]; o.z = w[2]; this.lights.push(o); return o.id; }

  // ---------- компиляция
  compile() {
    const [B0, B1] = this.bounds, uniq = k => { const s = new Set([B0[k], B1[k], B0[k] - 1, B1[k] + 1]); for (const o of this.ops) { s.add(Math.max(B0[k], Math.min(B1[k], o.a[k]))); s.add(Math.max(B0[k], Math.min(B1[k], o.b[k]))); } const a = [...s].sort((p, q) => p - q), r = []; for (const v of a) if (!r.length || v - r[r.length - 1] > 1e-4) r.push(v); return r; };
    const X = uniq(0), Y = uniq(1), Z = uniq(2), nx = X.length - 1, ny = Y.length - 1, nz = Z.length - 1; const cell = new Int32Array(nx * ny * nz); // 0 — порода; >0 — воздух op+1; <0 — блок op+1
    const I = (i, j, k) => (j * nz + k) * nx + i, lo = (A, v) => { let l = 0, h = A.length; while (l < h) { const m = (l + h) >> 1; if (A[m] < v - 5e-5) l = m + 1; else h = m; } return l; };
    this.ops.forEach((o, n) => { const i0 = lo(X, Math.max(B0[0], o.a[0])), i1 = lo(X, Math.min(B1[0], o.b[0])), j0 = lo(Y, Math.max(B0[1], o.a[1])), j1 = lo(Y, Math.min(B1[1], o.b[1])), k0 = lo(Z, Math.max(B0[2], o.a[2])), k1 = lo(Z, Math.min(B1[2], o.b[2])); const v = o.air ? n + 1 : -(n + 1); for (let j = j0; j < j1; j++) for (let k = k0; k < k1; k++) cell.fill(v, I(i0, j, k), I(i1, j, k)); });
    this.grid = { X, Y, Z, nx, ny, nz, cell }; const ops = this.ops, quads = [], MAXQ = 4;
    // грани
    const dirs = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]], C = [X, Y, Z], N = [nx, ny, nz];
    for (const [ax, sg] of dirs) {
      const u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1, nu = N[u], nv = N[v], key = new Array(nu * nv);
      for (let a = 0; a < N[ax]; a++) {
        const b = a + sg; if (b < 0 || b >= N[ax]) continue; let any = false;
        for (let q = 0; q < nv; q++) for (let p = 0; p < nu; p++) {
          const c = [0, 0, 0]; c[ax] = a; c[u] = p; c[v] = q; const s = cell[I(c[0], c[1], c[2])]; let k = null; if (s <= 0) { c[ax] = b; const r = cell[I(c[0], c[1], c[2])]; if (r > 0) { const A = ops[r - 1], S = s < 0 ? ops[-s - 1] : null; let m, oy; if (S && -s > r) { m = ax === 1 ? (sg > 0 ? S.t : S.bt) : S.s; oy = S.oy; } else { m = ax === 1 ? (sg > 0 ? A.f : A.c) : A.w; oy = A.oy; if (!m && S) { m = ax === 1 ? (sg > 0 ? S.t : S.bt) : S.s; oy = S.oy; } } if (m) { k = m + '|' + (ax === 1 ? 0 : oy); any = true; } } } key[q * nu + p] = k;
        } if (!any) continue; const pos = sg > 0 ? C[ax][a + 1] : C[ax][a];
        for (let q = 0; q < nv; q++) for (let p = 0; p < nu; p++) {
          const k = key[q * nu + p]; if (!k) continue; let w = 1, h = 1; while (p + w < nu && key[q * nu + p + w] === k && C[u][p + w + 1] - C[u][p] <= MAXQ + EPS) w++;
          ext: while (q + h < nv && C[v][q + h + 1] - C[v][q] <= MAXQ + EPS) { for (let t = 0; t < w; t++) if (key[(q + h) * nu + p + t] !== k) break ext; h++; }
          for (let r = 0; r < h; r++) for (let t = 0; t < w; t++) key[(q + r) * nu + p + t] = null;
          const [mat, oy] = k.split('|'), s = MATS[M(mat)][1] || 4, u0 = C[u][p], u1 = C[u][p + w], v0 = C[v][q], v1 = C[v][q + h]; const mk = (U, V) => { const r = [0, 0, 0]; r[ax] = pos; r[u] = U; r[v] = V; return r; }; const Oy = ax === 1 ? 0 : +oy;
          const uvf = (U, V) => [U / s, (V - Oy) / s]; let P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; // порядок обхода — наружу
          const flip = (ax === 0) === (sg > 0); if (ax === 1 ? sg > 0 : flip) P = [P[1], P[0], P[3], P[2]]; let q4 = { p: P.map(e => mk(...e)), uv: P.map(e => uvf(...e)), mat: M(mat), csg: true }; if (nrm(q4)[ax] * sg < 0) { q4.p.reverse(); q4.uv.reverse(); } quads.push(q4);
        }
      }
    }
    // проверка ориентации
    for (const q of quads) { const n = nrm(q); q.n = n; } this.csgQuads = quads;
    // коллайдеры: жадное слияние сплошных ячеек по материалу верха
    const used = new Uint8Array(cell.length), out = []; const near = (i, j, k) => { for (const [d, s] of dirs) { const c = [i, j, k]; c[d] += s; if (c[d] < 0 || c[d] >= N[d]) continue; if (cell[I(...c)] > 0) return true; } return false; };
    // ключ ячейки: открытая сверху — материал пола, иначе '_' ; вверх растём только через закрытые слои
    const topKey = (i, j, k) => { const s = cell[I(i, j, k)]; if (j + 1 < ny) { const r = cell[I(i, j + 1, k)]; if (r > 0) { const S = s < 0 ? ops[-s - 1] : null; return (S && -s > r ? S.t : ops[r - 1].f || (S && S.t)) || 'rock'; } } return '_'; };
    const freeS = (i, j, k) => { const q = I(i, j, k); return cell[q] <= 0 && !used[q]; };
    for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      if (!freeS(i, j, k) || !near(i, j, k)) continue; let m = topKey(i, j, k); const ok = (a, b, c) => freeS(a, b, c) && topKey(a, b, c) === m; let i1 = i + 1, k1 = k + 1, j1 = j + 1; while (i1 < nx && ok(i1, j, k)) i1++;
      gk: while (k1 < nz) { for (let a = i; a < i1; a++) if (!ok(a, j, k1)) break gk; k1++; }
      gj: while (j1 < ny && m === '_') { const t = topKey(i, j1, k); for (let c = k; c < k1; c++) for (let a = i; a < i1; a++) if (!freeS(a, j1, c) || topKey(a, j1, c) !== t) break gj; j1++; m = t; }
      for (let b = j; b < j1; b++) for (let c = k; c < k1; c++) for (let a = i; a < i1; a++) used[I(a, b, c)] = 1; out.push({ a: [X[i], Y[j], Z[k]], b: [X[i1], Y[j1], Z[k1]], m: M(m === '_' ? 'rock' : m), see: 0 });
    }
    this.csgBoxes = out; for (const q of this.quads) q.n = nrm(q); return this;
  }
  isAir(x, y, z) { const g = this.grid, f = (A, v) => { let l = 0, h = A.length - 1; if (v < A[0] || v >= A[h]) return -1; while (h - l > 1) { const m = (l + h) >> 1; if (A[m] <= v) l = m; else h = m; } return l; }; const i = f(g.X, x), j = f(g.Y, y), k = f(g.Z, z); if (i < 0 || j < 0 || k < 0) return false; return g.cell[(j * g.nz + k) * g.nx + i] > 0; }
}
export function nrm(q) { const [a, b, c, d] = q.p, s = (p, r) => [p[0] - r[0], p[1] - r[1], p[2] - r[2]]; const u = s(b, a), v = s(d[0] === a[0] && d[1] === a[1] && d[2] === a[2] ? c : (c[0] === d[0] && c[1] === d[1] && c[2] === d[2]) ? c : d, a); const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(e => e / l); }
