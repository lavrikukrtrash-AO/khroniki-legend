import { parentPort, workerData as W } from 'worker_threads'; import { falloff } from '../src/level/light.js';
const { tri, nodes, order, qp, qn, qinfo, tpos, lights, doors, C, pairIndex, moon, alb, cfg } = W;
const direct = W.direct, base = W.base, gi = W.gi, giB = W.giB; const NL = lights.length;
// ---- BVH: nodes [minx,miny,minz,maxx,maxy,maxz,left/first,count]
const st = new Int32Array(64); let hitT = 0, hitTri = -1, hitU = 0, hitV = 0;
function trace(ox, oy, oz, dx, dy, dz, tmax, any) {
  const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, best = tmax; st[sp++] = 0; hitTri = -1;
  while (sp) {
    const n = st[--sp] * 8; let a = (nodes[n] - ox) * ix, b = (nodes[n + 3] - ox) * ix, t0 = Math.min(a, b), t1 = Math.max(a, b); a = (nodes[n + 1] - oy) * iy; b = (nodes[n + 4] - oy) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); a = (nodes[n + 2] - oz) * iz; b = (nodes[n + 5] - oz) * iz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); if (t1 < Math.max(t0, 0) || t0 > best) continue;
    const cnt = nodes[n + 7], f = nodes[n + 6]; if (!cnt) { st[sp++] = f; st[sp++] = f + 1; continue; }
    for (let i = f; i < f + cnt; i++) { const T = order[i], k = T * 9, e1x = tri[k + 3], e1y = tri[k + 4], e1z = tri[k + 5], e2x = tri[k + 6], e2y = tri[k + 7], e2z = tri[k + 8]; const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-10 && det < 1e-10) continue; const inv = 1 / det, tx = ox - tri[k], ty = oy - tri[k + 1], tz = oz - tri[k + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-4 && t < best) { best = t; hitTri = T; hitU = u; hitV = v; hitT = t; if (any) return true; } }
  } return hitTri >= 0;
}
function doorHit(ox, oy, oz, dx, dy, dz, tmax) { let r = -1; for (let i = 0; i < doors.length; i++) { const d = doors[i]; if (d.see) continue; let t0 = 0, t1 = tmax; for (let k = 0; k < 3; k++) { const o = k === 0 ? ox : k === 1 ? oy : oz, v = k === 0 ? dx : k === 1 ? dy : dz; if (Math.abs(v) < 1e-9) { if (o < d.a[k] || o > d.b[k]) { t0 = 1; t1 = 0; break; } continue; } const a = (d.a[k] - o) / v, b = (d.b[k] - o) / v; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); if (t0 > t1) break; } if (t0 < t1) { if (r >= 0) return -2; r = i; } } return r; }
const sph = n => { const a = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, p = i * 2.399963, r = Math.sqrt(1 - y * y), R = Math.cbrt((i * .618034 + .3) % 1); a.push([Math.cos(p) * r * R, y * R, Math.sin(p) * r * R]); } return a; }; const LS = sph(cfg.ls);
const moonS = sph(cfg.ms).map(v => { const d = [moon[0] + v[0] * .035, moon[1] + v[1] * .035, moon[2] + v[2] * .035], l = Math.hypot(...d); return d.map(e => e / l); });
const hemi = []; for (let i = 0; i < cfg.gi; i++) { const r = Math.sqrt((i + .5) / cfg.gi), p = i * 2.399963; hemi.push([r * Math.cos(p), r * Math.sin(p), Math.sqrt(1 - r * r)]); }
const MC = cfg.moonCol, SC = cfg.skyCol;
parentPort.on('message', ({ phase, from, to }) => {
  for (let q = from; q < to; q++) {
    const o = q * 8, off = qinfo[o], cnt = qinfo[o + 1], nx = qn[q * 3], ny = qn[q * 3 + 1], nz = qn[q * 3 + 2];
    if (phase === 0) for (let t = off; t < off + cnt; t++) {
      const x = tpos[t * 3] + nx * .012, y = tpos[t * 3 + 1] + ny * .012, z = tpos[t * 3 + 2] + nz * .012;
      for (let l = 0; l < NL; l++) {
        const L = lights[l], cx = L.x - x, cy = L.y - y, cz = L.z - z, d0 = Math.hypot(cx, cy, cz); if (d0 > L.r + L.s) continue; if ((cx * nx + cy * ny + cz * nz) < -L.s) continue;
        let sum = 0, any = false; const N = LS.length; for (let i = 0; i < N; i++) { const S = LS[i], dx = cx + S[0] * L.s, dy = cy + S[1] * L.s, dz = cz + S[2] * L.s, d = Math.hypot(dx, dy, dz), c = (dx * nx + dy * ny + dz * nz) / d; if (c <= 0) continue; if (trace(x, y, z, dx / d, dy / d, dz / d, d - .02, true)) continue; const v = falloff(L.I, L.r, d) * c; const h = doorHit(x, y, z, dx / d, dy / d, dz / d, d); if (h === -1) sum += v; else if (h >= 0) { const p = pairIndex[l * doors.length + h]; if (p >= 0) direct[t * C + p] += v / N; } any = true; }
        if (any) direct[t * C + l] = sum / N;
      }
      const mc = nx * moon[0] + ny * moon[1] + nz * moon[2]; if (mc > 0) { let v = 0; for (const m of moonS) if (!trace(x, y, z, m[0], m[1], m[2], 200, true) && doorHit(x, y, z, m[0], m[1], m[2], 200) === -1) v++; v = v / moonS.length * mc; base[t * 3] = MC[0] * v; base[t * 3 + 1] = MC[1] * v; base[t * 3 + 2] = MC[2] * v; }
    } else { // отскоки
      const src = phase === 1 ? direct : W.gi, srcB = phase === 1 ? base : W.giB, dst = phase === 1 ? gi : W.gi2, dstB = phase === 1 ? giB : W.giB2; let tx = Math.abs(ny) > .9 ? 1 : 0, ty = Math.abs(ny) > .9 ? 0 : 1, tz = 0; let ux = ty * nz - tz * ny, uy = tz * nx - tx * nz, uz = tx * ny - ty * nx; const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul; const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
      const w = qinfo[o + 2], h = qinfo[o + 3], stp = cfg.giStep; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (stp > 1 && w > 4 && h > 4 && !((i % stp === 0 || i === w - 1) && (j % stp === 0 || j === h - 1))) continue; const t = off + j * w + i, x = tpos[t * 3] + nx * .02, y = tpos[t * 3 + 1] + ny * .02, z = tpos[t * 3 + 2] + nz * .02; const rot = ((i * 7 + j * 13) % 16) / 16 * 6.283, cr = Math.cos(rot), sr = Math.sin(rot);
        for (const H of hemi) {
          const a = H[0] * cr - H[1] * sr, b = H[0] * sr + H[1] * cr, c = H[2]; const dx = ux * a + vx * b + nx * c, dy = uy * a + vy * b + ny * c, dz = uz * a + vz * b + nz * c;
          if (!trace(x, y, z, dx, dy, dz, 60, false)) { if (phase === 1) { const k = dy > -.05 ? 1 / hemi.length : 0; dstB[t * 3] += SC[0] * k; dstB[t * 3 + 1] += SC[1] * k; dstB[t * 3 + 2] += SC[2] * k; } continue; }
          const T = hitTri, q2 = T >> 1, e = q2 * 8, second = T & 1, s = second ? hitU : hitU + hitV, tt = second ? hitU + hitV : hitV; const HT = hitT; if (doorHit(x, y, z, dx, dy, dz, HT) !== -1) continue; if (tri[T * 9 + 3] * 0 === 0) { const nd = qn[q2 * 3] * dx + qn[q2 * 3 + 1] * dy + qn[q2 * 3 + 2] * dz; if (nd > 0) continue; }
          const w2 = qinfo[e + 2], h2 = qinfo[e + 3], k = qinfo[e] + Math.min(h2 - 1, Math.round(tt * (h2 - 1))) * w2 + Math.min(w2 - 1, Math.round(s * (w2 - 1))), m = qinfo[e + 4] * 3, ar = alb[m], ag = alb[m + 1], ab = alb[m + 2], al = (ar * .5 + ag * .4 + ab * .1) / hemi.length, k3 = k * 3;
          dstB[t * 3] += srcB[k3] * ar / hemi.length; dstB[t * 3 + 1] += srcB[k3 + 1] * ag / hemi.length; dstB[t * 3 + 2] += srcB[k3 + 2] * ab / hemi.length; const kc = k * C, tc = t * C; for (let l = 0; l < C; l++) { const v = src[kc + l]; if (v > 1e-5) dst[tc + l] += v * al; }
        }
      }
      if (stp > 1 && w > 4 && h > 4) { // интерполяция разреженных отсчётов
        const near = (i, n) => { const a = Math.floor(i / stp) * stp, b = Math.min(a + stp, n - 1); return i === n - 1 ? [n - 1, n - 1, 0] : [a, b, b > a ? (i - a) / (b - a) : 0]; };
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if ((i % stp === 0 || i === w - 1) && (j % stp === 0 || j === h - 1)) continue; const [a, b, f] = near(i, w), [c, d, g] = near(j, h), t = off + j * w + i, A = off + c * w + a, B = off + c * w + b, D = off + d * w + a, E = off + d * w + b, wa = (1 - f) * (1 - g), wb = f * (1 - g), wd = (1 - f) * g, we = f * g; for (let k = 0; k < 3; k++) dstB[t * 3 + k] = dstB[A * 3 + k] * wa + dstB[B * 3 + k] * wb + dstB[D * 3 + k] * wd + dstB[E * 3 + k] * we; for (let k = 0; k < C; k++) { const v = dst[A * C + k] * wa + dst[B * C + k] * wb + dst[D * C + k] * wd + dst[E * C + k] * we; if (v) dst[t * C + k] = v; } }
      }
    }
  } parentPort.postMessage('ok');
});
