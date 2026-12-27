// a1xz_portrait: v0.6.2.2 dark pixel-art portraits (procedural, offline, half-body on a black void, adults only, non-sexual).
// One renderer everywhere (editor, sheet, header, NPC cards): G.AP.svg(c, { size }) paints an 80×104 pixel buffer
// (strand hair with a fringe, pale low-key skin, charcoal knit clothes, rust leather straps and chains) and wraps it as a crisp PNG in an <svg>.
// Every editor option changes the picture. Race extras: elf ears, prominent lower tusks (half-orc), horns (tiefling), dragon head (a1xzz_dragon).
G.AP.FIELDS.forEach(function (f) { if (f.k === 'hairStyle' && !f.opts.some(function (o) { return o[0] === 'curly'; })) f.opts.push(['curly', 'кудри']); if (f.k === 'face' && !f.opts.some(function (o) { return o[0] === 'moustache'; })) f.opts.push(['moustache', 'усы']); });
G.AP._n = 0;
G.AP.hex = function (h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
G.AP.rgb = function (a) { return '#' + a.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); };
G.AP.mix = function (a, b, t) { var x = G.AP.hex(a), y = G.AP.hex(b); return G.AP.rgb([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); };
G.AP.lum = function (c) { var q = G.AP.hex(c); return (q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11) / 255; }; // v0.9.10
G.AP.lt = function (c, t) { return G.AP.mix(c, '#ffffff', t); };
G.AP.dk = function (c, t) { return G.AP.mix(c, '#000000', t); };
G.AP.ink = function () { var t = G.getJSON ? G.getJSON('dq_theme', 'blood') : 'blood'; return t === 'amethyst' ? { acc: '#8550d2', hi: '#d9bcff' } : { acc: '#b3121c', hi: '#ff4a38' }; };
G.AP.CLASS_TINT = { fighter: '#5a2a1e', rogue: '#1e2a24', wizard: '#24224a', cleric: '#4a3a1a', ranger: '#203a22', warlock: '#3a1a36', barbarian: '#4a2c1a', bard: '#3a1a2c', druid: '#2a3a1a', monk: '#3a301c', paladin: '#34384a', sorcerer: '#3e1a1a' };
G.AP.armorKind = function (c) {
  if (c.outfit && c.outfit.base) return c.outfit.base;
  var it = (c.inv || []).filter(function (i) { var d = G.R.ITEMS[i.id]; return i.eq && d && d.kind === 'armor'; })[0], id = it ? it.id : '';
  if (/plate|splint|breastplate/.test(id)) return 'plate'; if (/chain|scale|ring_mail/.test(id)) return 'chain'; if (/leather|studded|hide/.test(id)) return 'leather';
  return ({ wizard: 'robe', warlock: 'robe', cleric: 'robe' })[c.cls] || 'tunic';
};
G.AP.esc = function (s) { return String(s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };

// ---------------------------------------------------------------- pixel kit: colours, ramps, PNG (stored as a data URI, no canvas needed)
G.PX = { W: 80, H: 104, BAY: [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] };
G.PX.int = function (c) { if (typeof c === 'number') return c; var a = G.AP.hex(c); return (a[0] << 16) | (a[1] << 8) | a[2]; };
G.PX.rgb = function (i) { return [(i >> 16) & 255, (i >> 8) & 255, i & 255]; };
G.PX.mixI = function (p, q, t) { var a = G.PX.rgb(p), b = G.PX.rgb(q); return (Math.round(a[0] + (b[0] - a[0]) * t) << 16) | (Math.round(a[1] + (b[1] - a[1]) * t) << 8) | Math.round(a[2] + (b[2] - a[2]) * t); };
// 7-step ramp: cool deep shadow → base → warm pale light, then pulled toward grey (the reference look is almost monochrome)
G.PX.ramp = function (col, sat, n, hi) {
  n = n || 7; hi = hi || 0.52; var b = G.PX.rgb(G.PX.int(col)), D = [b[0] * 0.16 + 5, b[1] * 0.16 + 5, b[2] * 0.18 + 10], L = [b[0] + (252 - b[0]) * hi, b[1] + (248 - b[1]) * hi, b[2] + (238 - b[2]) * hi], mid = Math.floor(n / 2), out = [];
  for (var i = 0; i < n; i++) {
    var t = i <= mid ? i / mid : (i - mid) / (n - 1 - mid), p = i <= mid ? D : b, q = i <= mid ? b : L, r = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    var gr = r[0] * 0.3 + r[1] * 0.59 + r[2] * 0.11, s = sat == null ? 1 : sat; r = r.map(function (v) { return Math.max(0, Math.min(255, Math.round(gr + (v - gr) * s))); });
    out.push((r[0] << 16) | (r[1] << 8) | r[2]);
  }
  return out;
};
G.PX.crcT = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
G.PX.crc = function (b, s, e) { var c = 0xFFFFFFFF; for (var i = s; i < e; i++) c = G.PX.crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
// deflate with fixed Huffman codes and a small LZ77 (hash chains): a portrait packs into ~1.5–3 KB
G.PX.deflate = function (d) {
  var out = [], bit = 0, cur = 0, LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var put = function (v, n) { for (var i = 0; i < n; i++) { cur |= ((v >>> i) & 1) << bit; if (++bit === 8) { out.push(cur); cur = 0; bit = 0; } } };
  var huff = function (code, n) { for (var i = n - 1; i >= 0; i--) { cur |= ((code >>> i) & 1) << bit; if (++bit === 8) { out.push(cur); cur = 0; bit = 0; } } };
  var lit = function (v) { if (v < 144) huff(0x30 + v, 8); else if (v < 256) huff(0x190 + v - 144, 9); else if (v < 280) huff(v - 256, 7); else huff(0xC0 + v - 280, 8); };
  put(1, 1); put(1, 2); // final block, fixed codes
  var N = d.length, head = new Int32Array(4096).fill(-1), prev = new Int32Array(N), i = 0, hsh = function (p) { return ((d[p] << 7) ^ (d[p + 1] << 4) ^ d[p + 2]) & 4095; };
  while (i < N) {
    var best = 0, bd = 0;
    if (i + 2 < N) {
      var h = hsh(i), p = head[h], tries = 40;
      while (p >= 0 && tries-- > 0 && i - p <= 32768) { var l = 0; while (l < 258 && i + l < N && d[p + l] === d[i + l]) l++; if (l > best) { best = l; bd = i - p; if (l === 258) break; } p = prev[p]; }
      prev[i] = head[h]; head[h] = i;
    }
    if (best >= 3) {
      var li = 0; while (li < 28 && LB[li + 1] <= best) li++; lit(257 + li); put(best - LB[li], LE[li]);
      var di = 0; while (di < 29 && DB[di + 1] <= bd) di++; huff(di, 5); put(bd - DB[di], DE[di]);
      for (var k = 1; k < best; k++) { var q = i + k; if (q + 2 < N) { var h2 = hsh(q); prev[q] = head[h2]; head[h2] = q; } }
      i += best;
    } else { lit(d[i]); i++; }
  }
  lit(256); if (bit) out.push(cur);
  return out;
};
G.PX.b64 = function (b) { var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', s = '', i; for (i = 0; i + 2 < b.length; i += 3) { var n = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2]; s += A[n >> 18 & 63] + A[n >> 12 & 63] + A[n >> 6 & 63] + A[n & 63]; } var r = b.length - i; if (r === 1) { var m = b[i] << 16; s += A[m >> 18 & 63] + A[m >> 12 & 63] + '=='; } else if (r === 2) { var o = (b[i] << 16) | (b[i + 1] << 8); s += A[o >> 18 & 63] + A[o >> 12 & 63] + A[o >> 6 & 63] + '='; } return s; };
// indexed PNG (palette ≤ 256; extra colours are merged to the nearest kept one)
G.PX.png = function (buf, W, H) {
  var idx = {}, pal = [], cnt = {}, i, x, y;
  for (i = 0; i < buf.length; i++) cnt[buf[i]] = (cnt[buf[i]] || 0) + 1;
  var cols = Object.keys(cnt).map(Number).sort(function (p, q) { return cnt[q] - cnt[p]; });
  cols.slice(0, 256).forEach(function (c, k) { idx[c] = k; pal.push(c); });
  if (cols.length > 256) cols.slice(256).forEach(function (c) { var a = G.PX.rgb(c), bi = 0, bd = 1e9; pal.forEach(function (p, k) { var b = G.PX.rgb(p), dd = (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]); if (dd < bd) { bd = dd; bi = k; } }); idx[c] = bi; });
  var raw = new Uint8Array((W + 1) * H);
  for (y = 0; y < H; y++) { raw[y * (W + 1)] = 0; for (x = 0; x < W; x++) raw[y * (W + 1) + 1 + x] = idx[buf[y * W + x]]; }
  var z = G.PX.deflate(raw), ad1 = 1, ad2 = 0; for (i = 0; i < raw.length; i++) { ad1 = (ad1 + raw[i]) % 65521; ad2 = (ad2 + ad1) % 65521; }
  var bytes = [137, 80, 78, 71, 13, 10, 26, 10], u32 = function (v) { return [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]; };
  var chunk = function (type, data) { var s = bytes.length; Array.prototype.push.apply(bytes, u32(data.length)); for (var k = 0; k < 4; k++) bytes.push(type.charCodeAt(k)); for (k = 0; k < data.length; k++) bytes.push(data[k]); Array.prototype.push.apply(bytes, u32(G.PX.crc(bytes, s + 4, bytes.length))); };
  chunk('IHDR', u32(W).concat(u32(H), [8, 3, 0, 0, 0]));
  var pl = []; pal.forEach(function (c) { pl.push((c >> 16) & 255, (c >> 8) & 255, c & 255); }); chunk('PLTE', pl);
  chunk('IDAT', [0x78, 0x01].concat(z, u32(((ad2 << 16) | ad1) >>> 0)));
  chunk('IEND', []);
  return 'data:image/png;base64,' + G.PX.b64(bytes);
};
G.PX.wrap = function (uri, size, cls, label, feat) {
  var W = size || 120, H = Math.round(W * 1.3);
  return '<svg class="' + (cls || 'portrait') + '" viewBox="0 0 200 260" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + G.AP.esc(label || 'портрет') + '"' + (feat ? ' data-px="' + G.AP.esc(feat) + '"' : '') + '>' +
    '<image width="200" height="260" preserveAspectRatio="none" style="image-rendering:optimizeSpeed;image-rendering:crisp-edges;image-rendering:pixelated" href="' + uri + '"/></svg>';
};
G.PX._c = {}; G.PX._k = [];
G.PX.cached = function (key, make) { var v = G.PX._c[key]; if (v) return v; v = make(); G.PX._c[key] = v; G.PX._k.push(key); if (G.PX._k.length > 260) delete G.PX._c[G.PX._k.shift()]; return v; };

// ---------------------------------------------------------------- the portrait
G.AP.svg = function (c, opts) {
  opts = opts || {}; var a = G.AP.norm(c.look, G.GN.of(c));
  var key = JSON.stringify([a, G.GN.of(c), c.race || 'human', c.ancestry || '', c.cls || '', G.AP.armorKind(c), c.outfit || 0, G.DR && !c.outfit ? [G.DR.armorDraw(c), G.DR.cur(c, a)] : 0, c.hx || 0, c.xs || 0, opts.plain ? 1 : 0, G.GP && !c.outfit ? G.GP.sig(c) : 0]);
  var r = G.PX.cached(key, function () { var p = G.AP.paint(c, opts); return { uri: G.PX.png(p.buf, G.PX.W, G.PX.H), feat: p.feat.join(' ') }; });
  if (opts.head) { var sz = opts.size || 36, vb = opts.head === 'face' ? '62 60 76 76' : '38 4 124 124'; return '<svg class="pxhead" viewBox="' + vb + '" width="' + sz + '" height="' + sz + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"' + (r.feat ? ' data-px="' + G.AP.esc(r.feat) + '"' : '') + '><image width="200" height="260" preserveAspectRatio="none" style="image-rendering:pixelated" href="' + r.uri + '"/></svg>'; } // v0.9.7: a head close-up for the editor's option buttons
  return G.PX.wrap(r.uri, opts.size || 120, 'portrait', c.name || 'портрет', r.feat);
};
G.AP.paint = function (c, opts) {
  opts = opts || {};
  var W = G.PX.W, H = G.PX.H, buf = new Int32Array(W * H), BAY = G.PX.BAY, I = G.PX.int, mixI = G.PX.mixI, ramp = G.PX.ramp, mix = G.AP.mix;
  var a = G.AP.norm(c.look, G.GN.of(c)), g = G.GN.of(c), C = G.AP.COLORS, race = c.race || 'human', feat = [race];
  var fem = g === 'f', neu = g === 'n', age = a.age || 28, hx = c.hx || {}, XS = {}, acc = {}, outfit = c.outfit || null, kind = outfit ? outfit.kind : '', arm = G.AP.armorKind(c);
  // v0.6.3: the hero's clothes (style, colour, armour shown or hidden) — see a1xy_dress; NPCs keep their outfit
  var dr = !outfit && G.DR ? G.DR.paint(c, a) : null; if (dr) { arm = dr.arm; if (dr.kind) { kind = dr.kind; outfit = { kind: dr.kind, cloth: dr.cloth, acc: dr.acc, hero: 1 }; } feat.push('dress:' + dr.style); }
  // v0.6.7: what the hero really wears, item by item (a8zzzzzzzzz_gear): armour style and material, helmet, mask, cloak, shield, weapon, neck
  var GX = !c.outfit && G.GP ? G.GP.forPaint(c, a, dr) : null;
  (c.xs || []).forEach(function (k) { XS[k] = 1; }); (a.acc || []).forEach(function (k) { acc[k] = 1; }); if (XS.patch) acc.eyepatch = 1;
  var fh = fem ? 'none' : G.AP.facial(a), drag = race === 'dragonborn';
  // seed: only things that do not change with every click, so the strands stay put while the player edits colours and features
  var SEED = 7, sk = [a.hairStyle, a.hairLen, race, g, kind].join('|'); for (var q = 0; q < sk.length; q++) SEED = (Math.imul(SEED, 31) + sk.charCodeAt(q)) | 0;
  var hs = function (p, k) { var h = (Math.imul(p | 0, 374761393) + Math.imul(k | 0, 668265263) + SEED) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  var P = function (x, y, col) { x = x | 0; y = y | 0; if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = col; };
  var GT = function (x, y) { x = x | 0; y = y | 0; return x >= 0 && y >= 0 && x < W && y < H ? buf[y * W + x] : 0; };
  var BL = function (x, y, col, t) { x = x | 0; y = y | 0; if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = mixI(buf[y * W + x], col, t); };
  var dith = function (x, y) { return BAY[((y & 3) << 2) | (x & 3)] / 16 - 0.47; };
  var L = function (R, v, x, y, d) { var t = Math.round(v + (d == null ? 0.45 : d) * dith(x, y)); return R[t < 0 ? 0 : t >= R.length ? R.length - 1 : t]; };
  var M = function (x) { return W - 1 - x; }; // mirror (the face is symmetric around the line between pixels 39 and 40)
  // ---- colours
  var tn = a.tone || {}, tone = function (col, t) { t = +t || 0; return t > 0 ? G.AP.lt(col, 0.1 * t) : t < 0 ? G.AP.dk(col, -0.1 * t) : col; };
  var skinH = C.skin[a.skin] || '#e6c4a6'; if (race === 'tiefling') skinH = mix(skinH, '#b0473f', 0.4); if (race === 'halforc') skinH = mix(skinH, '#7a9068', 0.5); if (drag) skinH = mix(skinH, G.AP.SCALE[c.ancestry || 'red'] || '#a8352c', 0.85);
  var hairH = C.hairColor[a.hairColor] || '#4a3322'; if (a.hairColor === 'shaved') hairH = '#3a2a20';
  if (age >= 55 && a.hairColor !== 'white' && a.hairColor !== 'grey') hairH = mix(hairH, '#a9a7a2', age >= 70 ? 0.55 : 0.35);
  var eyeH = C.eyes[a.eyes] || '#8a9099';
  skinH = tone(skinH, tn.skin); hairH = tone(hairH, tn.hair); eyeH = tone(eyeH, tn.eye); var eye2H = a.eyes === 'odd' ? tone(C.eyes.blue, tn.eye) : eyeH;
  // v0.9.10: the player's own colours (look.col) win over the ready ones and their tone; an NPC's fixed colours (hx) still win over all
  var CC = a.col || {};
  if (CC.skin) skinH = CC.skin; if (CC.hair) hairH = CC.hair; if (CC.eye) { eyeH = CC.eye; if (a.eyes !== 'odd') eye2H = CC.eye; } if (CC.eye2) eye2H = CC.eye2;
  if (hx.skin) skinH = hx.skin; if (hx.hair) hairH = hx.hair; if (hx.eye) eyeH = eye2H = hx.eye;
  if ((a.eyes === 'odd' || eye2H !== eyeH) && !hx.eye) feat.push('odd');
  var clothH = (outfit && outfit.cloth) || (dr && dr.cloth) || G.AP.CLASS_TINT[c.cls] || '#3a2a22', accH = (outfit && outfit.acc) || '#b8923e';
  var SK = ramp(skinH, drag ? 0.7 : 0.5), HR = ramp(hairH, 0.7, 7, 0.3 + 0.4 * (function (q) { return (q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11) / 255; })(G.AP.hex(hairH))), ER = ramp(eyeH, 0.95), ER2 = ramp(eye2H, 0.95), CL = ramp(mix(clothH, '#2b2a31', 0.4), 0.6);
  var LE = ramp('#6e4733', 0.75), LD = ramp('#4e3a30', 0.55), CM = ramp('#6c6e76', 0.25), ME = ramp('#8e9098', 0.3), GO = ramp('#b8923e', 0.72), AC = ramp(accH, 0.6), LP = ramp(CC.lips || (a.paint === 'lips' ? '#8a1626' : mix(skinH, '#a8485a', fem ? 0.55 : 0.42)), CC.lips ? 0.75 : a.paint === 'lips' ? 0.85 : 0.6);
  var BR = CC.beard ? ramp(CC.beard, 0.7, 7, 0.3 + 0.4 * G.AP.lum(CC.beard)) : HR; // brows and beard in their own colour
  var BG = I('#050407');
  // ---- geometry (pixels; centre line between x=39 and x=40)
  var FN = a.fine || {}; // v0.9.10: the player's fine sliders (whole pixels)
  var dy = ({ short: 3, tall: -3 })[a.height] || 0; if (race === 'halfling' || race === 'gnome') dy += 3; if (race === 'dwarf') dy += 2; dy = Math.max(-5, dy - (FN.height || 0));
  var ty = 11 + dy, ey = ty + 19, ny = ey + (fem ? 7 : 8), my = ey + (fem ? 11 : 12), cy = ey + (fem ? 17 : 18); if (drag) { ny = ey + 7; my = ey + 13; cy = ey + 19; }
  var shp = G.AP.BEARDISH && G.AP.BEARDISH[a.face] ? 'plain' : a.face;
  // v0.9.7: seven face shapes that read apart — a long face is two pixels longer, a round one a pixel shorter
  if (!drag) { if (shp === 'long') { ny += 1; my += 1; cy += 2; } else if (shp === 'oval') cy += 1; else if (shp === 'round') cy -= 1; }
  if (!drag) { ny += FN.nose || 0; my += FN.mouth || 0; cy += FN.faceL || 0; if (my < ny + 3) my = ny + 3; if (cy < my + 4) cy = my + 4; }
  var fw = ({ sharp: 12.6, gaunt: 12.1, broad: 14.8, soft: 13.6, round: 14.2, long: 12.4, square: 14.2, oval: 12.8 })[shp] || 13.2; if (fem) fw -= 1.1; else if (neu) fw -= 0.5;
  fw += ({ dwarf: 1.4, halforc: 1.2, gnome: 1, halfling: 0.7, elf: -0.6, dragonborn: 1.8 })[race] || 0; fw += ({ full: 0.9, thin: -0.5, muscular: 0.4 })[a.body] || 0; fw += 0.45 * (FN.faceW || 0);
  var chW = fem ? (({ sharp: 2.3, broad: 4.6, soft: 4, gaunt: 2.8, round: 4.8, long: 3, square: 5.2, oval: 2.8 })[shp] || 3.3) : (({ sharp: 3.2, broad: 7, soft: 5.4, gaunt: 4.2, round: 6.6, long: 4.4, square: 8, oval: 4 })[shp] || 5.2);
  var jawP = fem ? (({ sharp: 1.15, broad: 2.4, soft: 1.6, round: 1.3, long: 1.7, square: 3, oval: 1.45 })[shp] || 1.7) : (({ sharp: 1.3, broad: 3.4, soft: 1.8, gaunt: 2, round: 1.45, long: 2.3, square: 4.4, oval: 1.7 })[shp] || 2.5);
  if (race === 'halforc') { chW += 1.4; jawP += 0.6; } if (race === 'dwarf') chW += 1; if (race === 'elf') { chW -= 0.7; jawP -= 0.2; } if (drag) { chW = fw - 4; jawP = 3; }
  if (age < 24) { chW += 0.7; jawP -= 0.25; fw += 0.25; } if (age >= 65) jawP += 0.4;
  if (!drag && FN.jaw) { chW = G.clamp(chW + 0.75 * FN.jaw, 1.6, fw - 0.6); jawP = Math.max(1, jawP + 0.15 * FN.jaw); }
  var crW = fw + 0.3;
  var hwAt = function (y) {
    if (y < ty || y > cy) return 0; var e1 = ey - 2;
    if (y <= e1) { var d = (e1 - y + 0.5) / (e1 - ty + 1); return crW * Math.pow(Math.max(0, 1 - Math.pow(d, 2.4)), 1 / 2.4); }
    if (y <= ey + 4) return crW + (fw - crW) * (y - e1) / 6;
    var u = (y + 0.5 - (ey + 4)) / (cy + 1 - (ey + 4)); return chW + (fw - chW) * (1 - Math.pow(u, jawP));
  };
  var inF = function (x, y) { var w = hwAt(y); return w > 0 && Math.abs(x + 0.5 - 40) < w; };
  var nw = (fem ? 5 : 6) + (({ strong: 0.8, muscular: 1.7, full: 1.2, thin: -0.8, lean: -0.4 })[a.body] || 0) + (race === 'dwarf' || race === 'halforc' ? 1 : drag ? 1.5 : 0) + 0.6 * (FN.neck || 0);
  var sw = (({ thin: 25, lean: 27.5, avg: 30, strong: 33, muscular: 36, full: 35.5 })[a.body] || 30) * (fem ? 0.88 : neu ? 0.94 : 1) + (({ dwarf: 3, halforc: 2, dragonborn: 2, halfling: -2.5, gnome: -3.5 })[race] || 0);
  sw += (({ narrow: -3, broad: 3.2 })[a.shoulders] || 0) * (fem ? 0.85 : 1); sw += 1.2 * (FN.shoulders || 0) * (fem ? 0.85 : 1); // v0.9.7: shoulders apart from the build
  if (GX && GX.body) sw += GX.body.sw || 0; else if (arm === 'plate') sw += 2;
  var sy = cy + 11, y0 = cy + 6;
  // sloping trapezius, then a rounded deltoid, then arms hanging slightly outward
  var twAt = function (y) { if (y < cy - 3) return 0; if (y < cy + 3) return nw; var yS = sy + 3; if (y < yS) { var t = (y - cy - 3) / (yS - cy - 3); return nw + (sw - nw) * (t < 0.62 ? t / 0.62 * 0.74 : 0.74 + 0.26 * Math.sqrt(Math.max(0, 1 - Math.pow((1 - t) / 0.38, 2)))); } return Math.min(40, sw + (y - yS) * 0.12); };
  var crease = Math.round(sw - (fem ? 6 : 7.5));
  var K = { W: W, H: H, P: P, GT: GT, BL: BL, L: L, M: M, hs: hs, dith: dith, I: I, mixI: mixI, ramp: ramp, a: a, c: c, g: g, fem: fem, race: race, kind: kind, arm: arm, feat: feat,
    SK: SK, HR: HR, ER: ER, ER2: ER2, CL: CL, LE: LE, ME: ME, GO: GO, AC: AC, LP: LP, ty: ty, ey: ey, ny: ny, my: my, cy: cy, sy: sy, y0: y0, fw: fw, crW: crW, nw: nw, sw: sw, crease: crease, hwAt: hwAt, twAt: twAt, inF: inF, acc: acc, XS: XS };

  // v0.6.3: shading by whole palette steps (the body under the clothes, a1xzz_anatomy); colours from other ramps blend instead
  K.BR = BR; K.brC = !!CC.beard; K.hairLight = CC.hair ? G.AP.lum(CC.hair) > 0.5 : null; K.INK = CC.ink ? I(CC.ink) : 0x232a44; K.WAR = CC.paint ? I(CC.paint) : 0; K.eyF = ey + (drag ? 0 : FN.eyeY || 0); K.eg = drag ? 0 : FN.eyeGap || 0;
  K.LD = LD; K.CM = CM; K.age = age; K.neu = neu; K.drag = drag; K.GX = GX; K.clothH = clothH; K.hairH = hairH; K.eyeH = eyeH; K.BG = BG; var rmap = null;
  var rm = function () { if (!rmap) { rmap = {}; [SK, CL, LE, LD, CM, ME, AC, GO].forEach(function (R, ri) { R.forEach(function (v, i) { if (rmap[v] === undefined) rmap[v] = [R, i, ri]; }); }); } return rmap; };
  K.shift = function (x, y, amt) { x = x | 0; y = y | 0; if (x < 0 || y < 0 || x >= W || y >= H || !amt) return; var c = buf[y * W + x]; if (c === BG) return; var e = rm()[c], st = Math.round(amt + 0.45 * dith(x, y)); if (!st) return; if (e) { var j = e[1] + st; buf[y * W + x] = e[0][j < 0 ? 0 : j >= e[0].length ? e[0].length - 1 : j]; } else buf[y * W + x] = mixI(c, st > 0 ? 0xe8ddcc : 0x050407, Math.min(0.6, Math.abs(st) * 0.22)); };
  K.isSkin = function (x, y) { var e = rm()[GT(x, y)]; return !!e && e[2] === 0; };
  // ======== 1. the void: near-black, a faint dithered halo in the palette accent behind the head
  for (var i = 0; i < W * H; i++) buf[i] = BG;
  var halo = BG, halo2 = BG; // the void stays black, as in the reference

  // ======== 2. hair model (shared by the back and front layers)
  var noHair = a.hairLen === 'bald' || a.hairColor === 'shaved' || drag, hl = noHair ? 'bald' : a.hairLen, hst = a.hairStyle;
  var pulled = !noHair && (hst === 'braid' || hst === 'bun' || hst === 'tail' || hst === 'twin'), under = !noHair && (hst === 'shaved' || hst === 'mohawk'), curly = hst === 'curly' && !noHair, messy = hst === 'messy' && !noHair;
  var mohawk = under && hst === 'mohawk', slick = !noHair && hst === 'back', sidep = !noHair && hst === 'side'; // v0.9.7
  var vol = noHair || under ? 0 : curly ? 4.2 : messy ? 3.3 : pulled ? 1 : hl === 'short' ? 1.5 : 2.7;
  var endS = hl === 'short' ? ey + 3 : hl === 'mid' ? cy + 7 - (curly ? 2 : 0) : hl === 'long' ? cy + 36 : ey;
  if (pulled) endS = ey - 1;
  var flare = curly ? 0.32 : hl === 'long' ? 0.13 : messy ? 0.3 : 0.27, partX = sidep ? 33 : 44, oy = ty - 18;
  if (slick) vol = Math.min(vol, 1.2);
  var capW = function (y) {
    if (y < ty - vol) return 0; var e1 = ey - 2;
    if (y <= e1) { var d = (e1 - y + 0.5) / (e1 - ty + 1 + vol); return (crW + vol) * Math.pow(Math.max(0, 1 - Math.pow(d, 2.4)), 1 / 2.4); }
    var w = crW + vol + (y - e1) * flare; if (hl === 'long' && y > cy) w = Math.min(w, crW + vol + 3 + (y - cy) * 0.08); return w;
  };
  var scn = function (x, y) { return Math.atan2(x + 0.5 - partX, y + 0.5 - oy) * 24 + 400; }, sid = function (x, y) { return Math.floor(scn(x, y)); };
  var jit = function (id) { var r = hs(id, 2); return messy ? Math.round(r * 8 - 2) : curly ? Math.round(r * 3) : Math.round(r * 5 - 1.2); };
  var hairShade = function (x, y, id, back) {
    // strands gather in clumps: each clump is lit on its left edge and falls into a dark seam on the right
    var sc = scn(x, y) / 3.4, cl = Math.floor(sc), u = sc - cl;
    var v = 3.2 + (hs(cl, 14) - 0.5) * 1.8 + (0.5 - u) * 2.2 + (hs(id, 1) - 0.5) * 1.1 + (40 - x) * 0.035 - (y > ey ? (y - ey) * 0.022 : 0);
    if (u > 0.84) v -= 1.5; if (hs(id, 8) < 0.1) v -= 1.6;
    if (y < ey - 4) v += 1.8 * Math.exp(-Math.pow((y - (ty + 3)) / 3.2, 2));
    if (back) v -= 1.8;
    if (curly) v += Math.sin(x * 1.3 + y * 0.9) * Math.sin(y * 1.1 - x * 0.7) * 1.1;
    return v;
  };
  var fe = new Int16Array(W).fill(-99); // fringe end per column (for the shadow it throws on the face)
  var fringeEnd = function (x) {
    var dx = x + 0.5 - 40, r = hs(x, 3), r2 = hs(x, 4);
    if (noHair) return -99;
    if (mohawk) return Math.abs(dx) < 2.6 ? ty + 3 : -99;
    if (under) { if (Math.abs(dx) >= crW * 0.68) return -99; var ul = hl === 'short' ? 4 : hl === 'mid' ? 7 : 9; return Math.round(ty + 3 + (dx > 0 ? Math.min(ul, dx * 0.55 + 2) : 1 + r * 1.5)); }
    if (slick) return Math.round(ty + 3 + Math.pow(Math.abs(dx) / crW, 2) * 3 + (r < 0.2 ? -1 : 0));
    if (pulled) return Math.round(ty + 5 + Math.pow(Math.abs(dx) / crW, 2) * 6);
    if (hl === 'short') return Math.round(ty + 7 + (x < partX ? Math.min(3, (partX - x) * 0.25) : 0) + (r < 0.3 ? -1 : r > 0.85 ? 1 : 0));
    if (curly) return Math.round(ey - 7 + Math.sin(x * 1.7) * 1.5 + r * 1.5);
    var sweep = sidep ? (x >= partX ? Math.min(7.5, (x - partX) * 0.6) - 2.5 : -(partX - x) * 0.7 - 2.5) : x < partX ? Math.min(6.5, (partX - x) * 0.4) : -(x - partX) * 0.3;
    // strands gather in pointed clumps (3-5 px): the longest hair in the middle of each clump
    var cw = 5, ci = Math.floor((x + 1) / cw), cc = ci * cw - 1 + cw / 2, cl = hs(ci, 13), tipD = Math.abs(x + 0.5 - cc);
    var e = ey - 5 + sweep + cl * 3 - tipD * (messy ? 1.9 : 1.6) + (messy ? Math.round(r * 3 - 1) : 0);
    if (!messy && r < 0.12) e -= 2; // a gap: the brow shows through
    if (!messy && cl > 0.82 && x < partX && tipD < 1) e += 2; // a lone strand over the eye
    return Math.round(e);
  };
  for (var xx = 0; xx < W; xx++) fe[xx] = fringeEnd(xx);

  // ======== 3. back hair (behind head, neck and shoulders)
  var drawBack = function () {
    if (noHair || under) return;
    var bEnd = pulled ? ey + 2 : endS;
    for (var y = Math.floor(ty - vol); y <= bEnd + 7; y++) {
      var w = capW(y); if (w <= 0) continue;
      for (var x = 0; x < W; x++) { var dx = x + 0.5 - 40; if (Math.abs(dx) >= w) continue; var id = sid(x, y); if (y > ey && y > bEnd + jit(id)) continue; if (pulled && y > ey + 2) continue; if (Math.abs(dx) > w - 1.6 && y > ty + 2 && hs(id, 9) < 0.45) continue;
        P(x, y, L(HR, hairShade(x, y, id, y > ty + 6 && Math.abs(dx) < w - 1.5), x, y)); }
    }
    if (!pulled && !under) for (var y1 = Math.floor(ty - vol); y1 < ey; y1++) { var w1 = capW(y1); [-1, 1].forEach(function (s) { var x1 = s < 0 ? Math.round(40 - w1) - 1 : Math.round(40 + w1); var id1 = sid(x1, y1); if (hs(id1, 10) > (messy ? 0.55 : 0.8)) { P(x1, y1, L(HR, 3 + (hs(id1, 1) - 0.5) * 2, x1, y1)); if (messy && hs(id1, 11) > 0.6) P(x1 + s, y1 + 1, L(HR, 2.5, x1, y1)); } }); }
    if (pulled && hst === 'tail') { // pony tail behind the right side of the neck
      var tEnd = hl === 'short' ? ey + 7 : hl === 'mid' ? cy + 12 : cy + 30;
      for (var y2 = ey - 4; y2 <= tEnd; y2++) { var t = (y2 - ey + 4) / (tEnd - ey + 4), xc = 40 + crW - 1 + Math.sin(t * 2.4) * 3.5, tw = 2.6 - t * 1.6;
        for (var x2 = Math.floor(xc - tw); x2 <= Math.ceil(xc + tw); x2++) { if (Math.abs(x2 + 0.5 - xc) > tw) continue; P(x2, y2, L(HR, 2.6 + (hs(x2, 9) - 0.5) * 2 - t * 1.2 + (x2 < xc ? 0.6 : -0.4), x2, y2)); } }
      feat.push('tail');
    }
  };
  drawBack();
  if (GX) G.GP.back(GX, K); // v0.9.13: over the hair that falls behind the back, under the body and the locks in front

  // ======== 4. body: neck, shoulders, clothes (outfit layers in G.NP.pxBody / armour below), skin in the neckline
  var neckT = drag ? 'crew' : ({ robe: 'wrap', plate: 'gorget', chain: 'crew', leather: 'v', tunic: 'v' })[arm] || 'v', vd = ({ v: 13, wrap: 9, crew: 3, gorget: 0 })[neckT];
  if (kind) { var ON = G.NP.PXNECK && G.NP.PXNECK[kind]; if (ON) { neckT = ON[0]; vd = ON[1]; } }
  if (GX && GX.body && GX.body.neckT) { neckT = GX.body.neckT; vd = ({ v: 13, wrap: 9, crew: 3, gorget: 0, high: 0 })[neckT]; }
  K.neckT = neckT; K.vd = vd;
  var vhw = nw + 3;
  var neckLine = function (dx) { var ad = Math.abs(dx); if (neckT === 'high') return cy - 1; if (neckT === 'gorget') return y0 - 2; if (ad >= vhw) return y0; if (neckT === 'crew') return y0 + Math.round(vd * (1 - ad / vhw)); if (neckT === 'wrap') return y0 + Math.round(vd * (1 - ad / vhw) - (dx > 0 ? 0 : 1)); return y0 + Math.round(vd * (1 - ad / vhw)); };
  K.neckLine = neckLine;
  var mat = arm === 'plate' ? 'plate' : arm === 'chain' ? 'chain' : arm === 'leather' ? 'leather' : arm === 'robe' ? 'cloth' : 'knit';
  if (kind) mat = (G.NP.PXMAT && G.NP.PXMAT[kind]) || mat;
  if (GX && GX.body && GX.body.mat) mat = GX.body.mat;
  K.mat = mat;
  var BF = G.AP.bodyField ? G.AP.bodyField(K) : null; K.BF = BF;
  var cloth = function (x, y, dx, w) {
    var nd = dx / w, ad = Math.abs(nd), v, cr = Math.abs(Math.abs(dx) - crease) < 0.6 && y > sy + 5, bv = BF ? BF.cloth(x, y, dx) : 0;
    if (mat === 'plate') { var lm = (y - sy) % 7; v = 2.1 - nd * 1.3 - Math.max(0, ad - 0.6) * 3 + (Math.abs(dx) < 1 ? 1.2 : 0) + (lm === 1 ? 1.3 : lm === 0 ? -1.2 : 0) - (y - sy) * 0.02 + bv; if (cr) v = 0.2; return L(CM, v, x, y, 0.4); }
    if (mat === 'chain') { v = 1.5 - nd * 0.7 - Math.max(0, ad - 0.7) * 2.6 + ((x & 1) === (y & 1) ? 0.45 : -0.35) + ((y % 3) === 0 ? -0.4 : 0) + (y < sy + 3 ? 0.8 : 0) - Math.max(0, y - 80) * 0.03 + bv; if (cr) v = 0; return L(CM, v, x, y, 0.15); }
    if (mat === 'leather') { v = 2.1 - nd * 0.8 - Math.max(0, ad - 0.7) * 3 + (hs(x, 11) - 0.5) * 0.5 + ((y + Math.floor(hs(x, 12) * 6)) % 6 === 0 ? -0.5 : 0) + (y < sy + 3 ? 0.8 : 0) - Math.max(0, y - 84) * 0.03 + bv; if (cr) v = 0.3; if (Math.abs(Math.abs(dx) - crease + 3) < 0.6 && y > sy + 4 && (y & 1)) v += 1.2; return L(LD, v, x, y, 0.4); }
    var R = CL; v = 2 - nd * 0.8 - Math.max(0, ad - 0.68) * 3 + (y < sy + 4 ? 0.9 * (1 - (y - sy + 2) / 7) : 0) - Math.max(0, y - 84) * 0.035;
    if (mat === 'knit' || mat === 'rough') { v += (hs(x, 11) - 0.5) * 1.2; if ((y + Math.floor(hs(x, 12) * 5)) % 5 === 0) v -= 0.75; if (mat === 'rough' && hs(x, y) < 0.08) v += 1; }
    else { var fold = Math.sin((dx + Math.sin(y * 0.15) * 2) * 0.7); v += fold * 0.3; }
    if (mat === 'fine') v += ((x + 2 * y) % 7 === 0 && ad < 0.5 ? 0.5 : 0);
    v += bv; if (cr) v = 0.3;
    return L(R, v, x, y);
  };
  K.cloth = cloth;
  for (var y3 = cy - 3; y3 < H; y3++) {
    var w3 = twAt(y3); if (w3 <= 0) continue;
    for (var x3 = 0; x3 < W; x3++) {
      var dx3 = x3 + 0.5 - 40; if (Math.abs(dx3) >= w3) continue;
      var nl = neckLine(dx3);
      if (y3 < nl && (Math.abs(dx3) < nw || y3 >= y0)) { // skin: neck and the open neckline
        var v3 = y3 < y0 ? 2.9 - dx3 / nw * 0.8 - (y3 <= cy + 1 ? 1.3 : 0) - (Math.abs(dx3) > nw - 1 ? 0.6 : 0) : 3.6 - dx3 / vhw * 0.7 - (nl - y3 <= 1 ? 1 : 0) - (y3 === y0 && Math.abs(dx3) > 2 ? 0.5 : 0) + (BF && y3 >= y0 ? BF.skin(x3, y3, dx3) : 0);
        P(x3, y3, L(SK, v3, x3, y3));
      } else P(x3, y3, cloth(x3, y3, dx3, w3));
    }
  }
  // collarbones and the sternum hint in the open neckline
  if (neckT === 'v' || neckT === 'wrap') { [-1, 1].forEach(function (s) { for (var k = 2; k < 5; k++) { var xk = s < 0 ? 40 - nw - k + 2 : 39 + nw + k - 2; if (GT(xk, y0 + 1) !== 0 && neckLine(xk + 0.5 - 40) > y0 + 1) P(xk, y0 + 1, SK[s < 0 ? 5 : 4]); } }); }
  // trim along the neckline edge
  for (var x4 = 0; x4 < W; x4++) { var d4 = x4 + 0.5 - 40, n4 = neckLine(d4); if (Math.abs(d4) < twAt(n4) && n4 > cy && neckT !== 'gorget') P(x4, n4, L(mat === 'leather' ? LE : mat === 'plate' || mat === 'chain' ? ME : CL, mat === 'knit' ? 3.6 : 4, x4, n4, 0)); }
  K.vhw = vhw;
  if (GX && GX.body) G.GP.body(GX, K); else if (kind && G.NP.pxBody) G.NP.pxBody(kind, K); else G.AP.pxArmor(arm, K);
  if (G.AP.pxBuild) G.AP.pxBuild(K);
  if (GX) { G.GP.cloak(GX, K); if (GX.neck) acc.chain = 0; }
  if (acc.amulet || acc.chain) G.AP.pxNeck(K);
  if (GX) G.GP.neck(GX, K);
  // v0.9.7: tattoos — a vine around the side of the neck; on the arm a rolled-up sleeve shows the inked forearm skin
  if (a.tattoo === 'neck') { [[0, 0], [1, 1], [1, 2], [0, 3], [-1, 4], [0, 5], [1, 6], [-1, 2], [-2, 3], [2, 4], [-1, 6], [-2, 7], [-3, 1], [-3, 0]].forEach(function (p) { var x = 40 + Math.round(nw) - 3 + p[0], y = cy + 1 + p[1]; if (K.isSkin(x, y)) BL(x, y, K.INK, 0.75); }); feat.push('tattoo'); }
  if (a.tattoo === 'arm' && !(GX && GX.armsCovered)) { var ax = 40 - Math.round(sw) + 1, ax1 = 40 - crease - 1, yt0 = sy + 5;
    for (var ya = yt0; ya < sy + 17; ya++) for (var xa = ax; xa <= ax1; xa++) { if (Math.abs(xa + 0.5 - 40) >= twAt(ya) - 0.5) continue; var u = (xa - ax) / Math.max(1, ax1 - ax), vv = 2.7 - Math.pow(u * 2 - 0.7, 2) * 1.5 - (ya - yt0) * 0.04;
      if (ya < yt0 + 2) { P(xa, ya, cloth(xa, ya, xa + 0.5 - 40, twAt(ya))); K.shift(xa, ya, ya === yt0 ? 1 : -1); continue; } // the rolled cuff
      P(xa, ya, L(SK, vv, xa, ya)); var yy = ya - yt0 - 2; if (u > 0.1 && u < 0.95 && (yy === 2 || yy === 4 || (yy === 7 && (xa - ax) % 2 === 0) || (yy >= 5 && yy <= 6 && Math.abs(u - 0.5) < 0.2))) BL(xa, ya, K.INK, 0.62); }
    feat.push('tattoo'); }

  // ======== 5. head: ears, face, features
  var earPt = ({ elf: 6, halfelf: 3, halfling: 1, gnome: 2, halforc: 1, tiefling: 1 })[race] || 0;
  var drawEars = function (front) {
    if (drag) return;
    [-1, 1].forEach(function (s) {
      var ew = hwAt(ey + 1), baseX = s < 0 ? Math.round(40 - ew) - 1 : Math.round(40 + ew);
      if (!front) { for (var k = 0; k < 6; k++) { var yy = ey - 1 + k; P(baseX, yy, L(SK, k === 0 || k === 5 ? 2.4 : s < 0 ? 3.4 : 2.6, baseX, yy)); P(baseX - s, yy, L(SK, 2, baseX, yy)); if (k > 0 && k < 5) P(baseX + s, yy, L(SK, s < 0 ? 3 : 2.2, baseX, yy)); } }
      if (front && earPt >= 3) { for (var t = 1; t <= earPt; t++) { var xt = baseX + s * Math.round(t * 0.8), yt = ey - Math.round(t * 0.9); P(xt, yt, L(SK, s < 0 ? 4 : 3, xt, yt, 0)); if (t < earPt - 1) P(xt, yt + 1, L(SK, 2.5, xt, yt, 0)); if (t < earPt - 2) P(xt - s, yt + 1, L(SK, s < 0 ? 3.5 : 2.8, xt, yt, 0)); } }
      if (!front && earPt > 0 && earPt < 3) { P(baseX + s, ey - 2, L(SK, 3, baseX, ey)); if (earPt > 1) P(baseX + 2 * s, ey - 3, L(SK, 3, baseX, ey)); }
    });
    if (front && earPt >= 3) feat.push('ears');
  };
  drawEars(false);
  if (drag && G.AP.pxDragon) G.AP.pxDragon(K);
  else {
    for (var y5 = ty; y5 <= cy; y5++) {
      var w5 = hwAt(y5);
      for (var x5 = 0; x5 < W; x5++) {
        var dx5 = x5 + 0.5 - 40; if (Math.abs(dx5) >= w5) continue; var nd5 = dx5 / w5, ad5 = Math.abs(nd5);
        var v5 = 4.3 - nd5 * 0.9 - Math.max(0, ad5 - 0.62) / 0.38 * (shp === 'soft' || shp === 'round' ? 1.1 : 1.7) + (y5 < ey - 3 ? 0.25 : 0);
        v5 += (shp === 'sharp' ? 1.05 : 0.7) * Math.exp(-(Math.pow(x5 - (shp === 'sharp' ? 32 : 33), 2) + Math.pow(y5 - ey - (shp === 'sharp' ? 3 : 4), 2)) / 6); // left cheekbone light
        if (y5 >= cy - 1) v5 -= 0.7;
        if (shp === 'gaunt' || age >= 68) v5 -= 1.2 * Math.exp(-(Math.pow(Math.abs(dx5) - 8.5, 2) + Math.pow(y5 - ey - 8, 2) * 0.5) / 3.5);
        // v0.9.7: the shape in the light — a hollow under sharp cheekbones, the corner of a heavy jaw, full cheeks catching light
        if (shp === 'sharp') v5 -= 0.95 * Math.exp(-(Math.pow(Math.abs(dx5) - 8, 2) + Math.pow(y5 - ey - 8, 2) * 0.55) / 3);
        if ((shp === 'square' || shp === 'broad') && y5 >= cy - 4 && ad5 > 0.62) v5 -= y5 >= cy - 1 ? 0.5 : 0.35 + (ad5 > 0.85 ? 0.4 : 0);
        if (shp === 'round' || a.body === 'full') v5 += 0.45 * Math.exp(-(Math.pow(Math.abs(dx5) - 7, 2) + Math.pow(y5 - ey - 6, 2)) / 7);
        if (shp === 'long' && y5 > ey + 3 && y5 < cy - 3 && ad5 > 0.6) v5 -= 0.35;
        if (y5 >= K.eyF - 1 && y5 <= K.eyF + 1 && Math.abs(Math.abs(dx5) - 5.5 - K.eg) < 3) v5 -= 0.5;
        var fd = y5 - fe[x5]; if (fd >= 1 && fd <= 2) v5 -= fd === 1 ? 1.4 : 0.7;
        P(x5, y5, L(SK, v5, x5, y5, 0.35));
      }
    }
    G.AP.pxFace(K, fh);
  }

  // ======== 6. front hair: fringe, side locks, braid / bun / undercut, flyaways
  var drawFront = function () {
    if (noHair) { if (a.hairColor === 'shaved' && !drag) { for (var y = ty; y < ty + 9; y++) { var w = hwAt(y); for (var x = 0; x < W; x++) { var dx = x + 0.5 - 40; if (Math.abs(dx) >= w || y > ty + 4 + Math.pow(dx / crW, 2) * 5) continue; if (((x + y) & 1) === 0) BL(x, y, HR[1], 0.55); } } } return; }
    if (under) { // v0.9.7: the sides shaved to stubble; an undercut keeps a long top swept to the side, a mohawk a tall crest
      for (var yu = ty - 1; yu < ey + 2; yu++) { var wu = hwAt(yu) + 0.6; for (var xu = 0; xu < W; xu++) { var du = xu + 0.5 - 40; if (Math.abs(du) >= wu) continue; if (yu < ey - 2 && yu < ty + 4 + Math.pow(du / crW, 2) * 6 && ((xu + yu) & 1) === 0) BL(xu, yu, HR[1], 0.5); else if (yu < ey && Math.abs(du) > wu - 2.2 && ((xu + yu) & 1) === 0) BL(xu, yu, HR[1], 0.35); } }
      if (mohawk) {
        var mh = hl === 'short' ? 4 : hl === 'mid' ? 7 : 9;
        for (var ym = ty - mh; ym <= ty + 3; ym++) for (var xm = 36; xm <= 43; xm++) { var dm = Math.abs(xm + 0.5 - 40), wm = ym < ty ? 2.6 - (ty - ym) * 0.12 : 2.6; if (dm >= wm) continue; var sp = Math.floor((xm + 1) / 2), tipY = ty - mh + Math.round(hs(sp, 15) * 2.5) + (dm > 1.5 ? 1 : 0); if (ym < tipY) continue;
          P(xm, ym, L(HR, 3.4 + (xm < 40 ? 0.7 : -0.5) + (hs(xm, 5) - 0.5) * 1.6 - (ym - tipY < 1 ? -0.6 : 0) + ((xm + ym) % 3 === 0 ? -0.6 : 0), xm, ym)); }
        feat.push('mohawk'); return;
      }
      for (var yt = Math.floor(ty - 1.5); yt <= ey; yt++) { var wt = hwAt(Math.max(ty, yt)) * 0.68 + (yt < ty ? -1.5 : 0); for (var xt0 = 0; xt0 < W; xt0++) { var dt = xt0 + 0.5 - 40; if (Math.abs(dt) >= wt + (yt > ty + 3 && dt > 0 ? 2 : 0) || yt > fe[xt0] + (dt > 2 ? 0 : -1)) continue; var idt = sid(xt0, yt);
        P(xt0, yt, L(HR, hairShade(xt0, yt, idt, false) + 0.3 + (yt < ty + 1 ? 0.6 : 0) - (yt >= fe[xt0] - 1 ? 0.7 : 0), xt0, yt)); } }
      feat.push('undercut'); return;
    }
    var lockIn = function (y) { var w = y <= cy ? hwAt(y) : Math.max(nw + 1, fw - 2.5); if (y > cy && hl === 'mid') w = Math.max(nw + 0.5, chW + 1); return w - (y < cy ? (y > ey + 4 ? 1.2 : 1.8) : 0); };
    for (var y = Math.floor(ty - vol); y <= endS + 7; y++) {
      var w = capW(y); if (w <= 0) continue;
      for (var x = 0; x < W; x++) {
        var dx = x + 0.5 - 40, ad = Math.abs(dx); if (ad >= w) continue;
        var inFr = y < fe[x], inLock = !pulled && !slick && hl !== 'short' && y >= ey - 4 && ad > lockIn(y) && y <= endS, inSide = hl === 'short' && y >= ey - 6 && y <= ey + 2 && ad > hwAt(y) - 1.2, inCap = y < ey - 3 && ad >= hwAt(y) - 0.5;
        if (!(inFr || inLock || inSide || inCap || (y < ty + 3 && ad < w))) continue;
        var id = sid(x, y);
        if (inLock && !inFr && y > endS + Math.min(0, jit(id))) continue;
        if (!inFr && ad > w - 1.6 && y > ty + 2 && hs(id, 9) < 0.45) continue; // wispy outline: the void shows between strands
        var v = hairShade(x, y, id, false); if (inLock && ad < lockIn(y) + 1.2) v -= 0.9; if (inFr && y >= fe[x] - 1) v -= 0.7; if (pulled && y > ty + 1) v += ((x + y) % 3 === 0 ? -0.6 : 0.2);
        if (slick) v += (Math.floor(x + 0.6 * (y - ty)) % 3 === 0 ? -0.8 : 0.25) + (Math.abs(y - ty - 2) < 1.5 && ad < 6 ? 0.7 : 0); // combed back: lines run over the crown, an oiled sheen
        P(x, y, L(HR, v, x, y));
      }
    }
    // lock tips: jagged, uneven lengths (strand by strand)
    if (!pulled && !slick && hl !== 'short') for (var x2 = 0; x2 < W; x2++) { var d2 = x2 + 0.5 - 40, yb = endS; if (Math.abs(d2) >= capW(yb) || Math.abs(d2) <= lockIn(yb)) continue; var ci2 = Math.floor(x2 / 4), td = Math.abs(x2 + 0.5 - ci2 * 4 - 2), ex2 = Math.round(hs(ci2, 17) * (messy ? 7 : 5) + 1 - td * 1.4) + (hs(x2, 18) < 0.15 ? 2 : 0); for (var k = 1; k <= ex2; k++) P(x2, yb + k, L(HR, 3.2 + (hs(x2, 7) - 0.5) * 2.4 - k * 0.35, x2, yb + k)); }
    if (pulled && (hst === 'braid' || hst === 'twin')) {
      var bEnd = hl === 'short' ? cy + 3 : hl === 'mid' ? cy + 16 : cy + 31, bx = 40 - crW + 1;
      (hst === 'twin' ? [0, 1] : [0]).forEach(function (sd) { var Q = function (x) { return sd ? M(x) : x; }, end = bEnd - (hst === 'twin' ? 3 : 0);
        for (var yb2 = ey + 1; yb2 <= end; yb2++) { var t = (yb2 - ey - 1) / (end - ey - 1), xc = bx - 1 + t * 3 + Math.sin(t * 3) * 1.5; for (var xb = Math.round(xc - 2); xb <= Math.round(xc + 1); xb++) { var ph = (xb - Math.round(xc - 2) + yb2) % 3; P(Q(xb), yb2, L(HR, (ph === 0 ? 1.6 : ph === 1 ? 4.2 : 3.2) - (sd ? 0.5 : 0), Q(xb), yb2, 0)); } }
        for (var xt = Math.round(bx); xt < Math.round(bx + 4); xt++) P(Q(xt - 1), end + 1, LE[3]);
        for (var k2 = 0; k2 < 3; k2++) P(Q(Math.round(bx + k2 - 1)), end + 2 + (k2 & 1), HR[3]); });
      feat.push(hst === 'twin' ? 'twin' : 'braid');
    }
    if (pulled && hst === 'tail' && hl !== 'short') { // v0.9.7: the tail comes over the right shoulder, tied under the ear
      var tEnd2 = hl === 'mid' ? cy + 14 : cy + 30, t0 = ey + 2;
      for (var yt3 = t0; yt3 <= tEnd2; yt3++) { var tt3 = (yt3 - t0) / (tEnd2 - t0), xc3 = 40 + crW + 0.5 + Math.sin(Math.min(1, tt3 * 2.2) * 1.4) * 2.6 - Math.max(0, tt3 - 0.45) * 3, tw3 = 2.4 - tt3 * 1.3;
        for (var xt3 = Math.floor(xc3 - tw3); xt3 <= Math.ceil(xc3 + tw3); xt3++) { var o3 = xt3 + 0.5 - xc3; if (Math.abs(o3) > tw3) continue; if (tt3 > 0.85 && hs(xt3, yt3) < (tt3 - 0.85) * 5) continue; P(xt3, yt3, L(HR, 3.3 - o3 * 0.5 - tt3 * 0.8 + ((xt3 + yt3) % 3 === 0 ? -0.7 : 0), xt3, yt3)); } }
      for (var xt4 = -1; xt4 <= 1; xt4++) { P(Math.round(40 + crW + 0.5) + xt4, t0 + 1, LE[3]); P(Math.round(40 + crW + 0.5) + xt4, t0 + 2, LE[2]); }
    }
    if (pulled && hst === 'bun') {
      var br = hl === 'short' ? 3 : hl === 'mid' ? 4 : 5, bcy = ty - br + 1;
      for (var yb3 = bcy - br; yb3 <= bcy + br; yb3++) for (var xb3 = 40 - br - 1; xb3 <= 40 + br; xb3++) { var rr3 = Math.sqrt(Math.pow(xb3 + 0.5 - 40, 2) + Math.pow(yb3 + 0.5 - bcy, 2)); if (rr3 > br + 0.3) continue; var an = Math.atan2(yb3 + 0.5 - bcy, xb3 + 0.5 - 40); P(xb3, yb3, L(HR, 3.4 + Math.sin(an * 3 + rr3 * 1.4) * 1.2 - (xb3 - 40) * 0.12 - rr3 * 0.12, xb3, yb3)); }
      for (var xb4 = 38; xb4 < 42; xb4++) P(xb4, bcy + br, LE[2]);
      feat.push('bun');
    }
    // flyaway strands (the loose wisps of the reference)
    if (!pulled && (hl === 'mid' || hl === 'long') && !curly) {
      var nf = messy ? 6 : 3;
      for (var f = 0; f < nf; f++) {
        var s = hs(f, 21) < 0.65 ? 1 : -1, yf = Math.round(ey + hs(f, 22) * (endS - ey - 3)), wf = capW(yf), xf = s > 0 ? Math.round(40 + wf) - 1 : Math.round(40 - wf), len = 4 + Math.round(hs(f, 23) * 5), sl = 0.4 + hs(f, 24) * 0.9;
        for (var k3 = 0; k3 < len; k3++) { var px = xf + s * k3, py = yf + Math.round(k3 * sl); if (GT(px, py) === BG || k3 < 2) P(px, py, L(HR, 4.4 - k3 * 0.45, px, py, 0.2)); }
      }
    }
  };
  drawFront();
  drawEars(true);
  if (race === 'tiefling') G.AP.pxHorns(K);
  if (!drag && !(GX && (GX.head || GX.crown))) G.AP.pxHead(a.head, K);
  if (kind && G.NP.pxHead && !outfit.hero) G.NP.pxHead(kind, K);
  G.AP.pxAcc(K);
  if (GX) G.GP.head(GX, K);
  if (XS.soot) { [[34, ey + 5, 2.6], [45, my + 2, 2.2], [42, ty + 9, 2], [30, 80, 4], [50, 92, 5]].forEach(function (p) { for (var y = p[1] - 4; y <= p[1] + 4; y++) for (var x = p[0] - 5; x <= p[0] + 5; x++) { var dd = Math.sqrt((x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1])); if (dd < p[2] && GT(x, y) !== BG && BAY[((y & 3) << 2) | (x & 3)] < 9) BL(x, y, 0x140f0c, 0.55); } }); feat.push('soot'); }
  if (GX) G.GP.front(GX, K);
  // ======== 7. ghosts: cold monochrome, dissolving below the chest, a pale rim
  if (hx.ghost) {
    var GR = ramp('#7fb6cc', 0.8), orig = buf.slice();
    for (var y6 = 0; y6 < H; y6++) for (var x6 = 0; x6 < W; x6++) {
      var o = orig[y6 * W + x6]; if (o === BG) continue; var cc = G.PX.rgb(o), lum = (cc[0] * 0.3 + cc[1] * 0.59 + cc[2] * 0.11) / 255;
      if (lum < 0.05 && (o === BG || o === halo || o === halo2)) continue;
      var vv = lum * 7.5 - 0.6; buf[y6 * W + x6] = GR[Math.max(0, Math.min(6, Math.round(vv + dith(x6, y6) * 0.5)))];
      if (y6 > 66 && BAY[((y6 & 3) << 2) | (x6 & 3)] / 16 < (y6 - 66) / 40) buf[y6 * W + x6] = BG;
    }
    [[34, ey], [45, ey]].forEach(function (p) { P(p[0], p[1], 0xbff4ff); });
    feat.push('ghost');
  }
  if (kind) feat.push(kind); else feat.push(arm);
  return { buf: buf, feat: feat };
};

// ---------------------------------------------------------------- face details: eyes, brows, nose, mouth, age, marks, paint, facial hair, tusks
G.AP.pxFace = function (K, fh) {
  var a = K.a, P = K.P, BL = K.BL, L = K.L, M = K.M, SK = K.SK, LP = K.LP, HR = K.BR || K.HR, ey = K.eyF != null ? K.eyF : K.ey, eg = K.eg || 0, ny = K.ny, my = K.my, cy = K.cy, ty = K.ty, race = K.race, fem = K.fem, age = a.age || 28, hwAt = K.hwAt, acc = K.acc, mixI = K.mixI;
  var both = function (x, y, col) { P(x, y, col); P(M(x), y, col); };
  var mood = a.mood, gnome = race === 'gnome', tief = race === 'tiefling';
  var lash = 0x100b0e, scl = mixI(SK[3], 0x9a9898, 0.25), scl2 = mixI(SK[2], 0x6a6868, 0.2);
  // ---- eyes: dark almond lid line, a light white, a two-pixel iris (left eye x=33..36, right eye mirrored 43..46)
  // v0.9.7: the white is lighter than the skin (it read as a dark slit), five eye shapes, and the mood moves the lids
  var es = a.eyeShape || 'almond', narrowE = es === 'narrow' || mood === 'cold', bigE = es === 'big' && !narrowE && mood !== 'weary', tilt = es === 'tilted', hood = es === 'hooded';
  var sc1 = mixI(SK[5], 0xe9e5df, 0.4), sc2 = mixI(SK[4], 0xbdb9b4, 0.3);
  [0, 1].forEach(function (side) {
    var X = function (x) { x -= eg; return side ? M(x) : x; }, R = side ? K.ER2 : K.ER;
    if (side && acc.eyepatch) return;
    var lid = ey - 1;
    P(X(33), lid - (tilt ? 1 : 0), lash); P(X(34), lid, lash); P(X(35), lid, lash); P(X(36), lid, mixI(lash, SK[2], 0.55)); P(X(37), ey, SK[2]);
    if (tilt) { P(X(32), lid - 1, lash); P(X(33), lid, mixI(lash, SK[2], 0.4)); }
    else if (race === 'elf' || race === 'halfelf' || fem) P(X(32), lid - 1, fem ? mixI(lash, SK[2], 0.25) : lash);
    if ((fem || a.paint === 'kohl') && !tilt) P(X(32), lid, lash);
    if (bigE) { P(X(32), lid, mixI(lash, SK[2], fem ? 0 : 0.35)); P(X(36), lid, lash); }
    if (hood || mood === 'weary') for (var hk = 33; hk <= 36; hk++) P(X(hk), lid - 1, SK[2]); // the fold of a heavy lid
    if (mood === 'sad') P(X(32), ey, mixI(lash, SK[2], 0.35));
    if (a.paint === 'kohl') { P(X(31), lid - 1, lash); P(X(33), lid - 1, lash); P(X(34), lid - 1, mixI(lash, SK[2], 0.4)); P(X(33), ey + 1, lash); P(X(34), ey + 1, lash); P(X(35), ey + 1, mixI(lash, SK[2], 0.5)); }
    if (tief) { P(X(33), ey, R[4]); P(X(34), ey, R[6]); P(X(35), ey, R[6]); P(X(36), ey, R[4]); }
    else if (mood === 'weary') { P(X(33), ey, SK[2]); P(X(34), ey, R[1]); P(X(35), ey, R[0]); P(X(36), ey, SK[2]); for (var k = 33; k <= 36; k++) P(X(k), ey + 2, SK[2]); }
    else if (narrowE) { P(X(33), ey, SK[2]); P(X(34), ey, mixI(R[1], lash, 0.3)); P(X(35), ey, mixI(R[0], lash, 0.45)); P(X(36), ey, mixI(SK[2], sc2, 0.4)); }
    else {
      P(X(33), ey, sc2); P(X(34), ey, R[bigE ? 5 : side ? 3 : 4]); P(X(35), ey, R[1]); P(X(36), ey, sc1);
      if (mood === 'stern' || mood === 'angry') { P(X(33), ey, SK[2]); P(X(36), ey, mood === 'angry' ? SK[2] : SK[3]); }
      if (mood === 'smile' || mood === 'sad') P(X(33), ey, SK[3]);
      if (hood) P(X(36), ey, sc2);
    }
    if (bigE && !tief) { P(X(33), ey + 1, sc2); P(X(34), ey + 1, R[2]); P(X(35), ey + 1, R[0]); P(X(36), ey + 1, sc2); }
    if (gnome) { P(X(33), ey + 1, scl2); P(X(34), ey + 1, R[2]); P(X(35), ey + 1, R[0]); P(X(36), ey + 1, scl2); }
    var low = ey + 1 + (gnome ? 1 : 0) + (bigE ? 1 : 0);
    if (mood !== 'weary' && !tief && a.paint !== 'kohl') { P(X(34), low, SK[3]); P(X(35), low, SK[3]); if (bigE) { P(X(33), low, SK[3]); P(X(36), low, SK[3]); } }
    if (mood === 'smile') { P(X(33), ey + 1, SK[3]); P(X(33), ey + 2, SK[5]); P(X(34), ey + 2, SK[5]); } // the cheek lifts
    if (narrowE) { P(X(34), ey + 1, SK[2]); P(X(35), ey + 1, SK[2]); }
  });
  // ---- brows (five pixels, ey-3; the outer end drops)
  var bcol = K.brC ? (G.AP.lum(a.col.beard) > 0.5 ? HR[2] : HR[1]) : a.hairLen === 'bald' || a.hairColor === 'shaved' ? SK[1] : (K.hairLight != null ? K.hairLight : /white|blond|grey|ash/.test(a.hairColor)) ? HR[2] : HR[1];
  var bt = a.brows, thick = bt === 'thick' || race === 'dwarf' || race === 'halforc';
  var offs = bt === 'arched' ? [1, 0, -1, -1, 0] : bt === 'frown' ? [1, 1, 0, 0, -1] : bt === 'thin' ? [0, 0, 0, 1, 9] : [0, 0, 0, 0, 1];
  [0, 1].forEach(function (side) {
    var o = offs.slice(); if (mood === 'stern' && bt !== 'frown') { o[0] += 1; o[1] += 1; } if (mood === 'sad') { o[0] -= 1; o[4] += 1; } if (mood === 'smirk' && side) o = o.map(function (v) { return v - 1; });
    if (mood === 'angry') { o[0] += 2; o[1] += 1; o[4] -= 1; } if (mood === 'smile') { o[2] -= 1; o[3] -= 1; } if (mood === 'cold' && o[4] < 5) o[4] = Math.min(o[4], 0);
    var col = bt === 'thin' ? mixI(bcol, SK[3], 0.45) : bcol;
    for (var i = 0; i < 5; i++) { if (o[i] > 5) continue; var x = side ? M(36 - i - eg) : 36 - i - eg, y = ey - 3 + o[i]; P(x, y, col); if ((thick || mood === 'angry') && i < 4) P(x, y - 1, i === 3 ? mixI(col, SK[3], 0.5) : col); if (i === 0 && !thick) P(x, y, mixI(col, SK[3], 0.3)); }
  });
  if (mood === 'angry' || bt === 'frown') { P(38, ey - 3, SK[2]); P(41, ey - 3, SK[2]); if (mood === 'angry') { P(38, ey - 4, SK[3]); P(41, ey - 4, SK[3]); } } // the crease between the brows
  // ---- nose
  var nt = a.nose;
  if (gnome) { for (var y = ny - 4; y <= ny; y++) for (var x = 37; x <= 42; x++) { if ((x === 37 || x === 42) && (y === ny - 4 || y === ny)) continue; P(x, y, L(SK, 4.8 - (x - 37) * 0.5 - (y === ny ? 1.2 : 0), x, y, 0)); } P(38, ny - 3, SK[6]); P(36, ny, SK[2]); P(43, ny, SK[2]); }
  else if (race === 'halforc') { P(41, ny - 4, SK[3]); P(41, ny - 3, SK[3]); P(40, ny - 2, SK[4]); P(39, ny - 1, SK[5]); P(40, ny - 1, SK[4]); P(37, ny, SK[2]); P(38, ny, SK[1]); P(41, ny, SK[1]); P(42, ny, SK[2]); P(39, ny, SK[3]); P(40, ny, SK[3]); }
  else {
    var top = nt === 'snub' ? ey + 3 : ey + 2, tip = nt === 'snub' ? ny - 1 : ny;
    for (var y2 = top; y2 <= tip - 2; y2++) P(nt === 'broken' && y2 > ey + 4 ? 40 : 41, y2, SK[3]);
    if (nt === 'hooked') { P(39, ey + 4, SK[6]); P(40, ey + 4, SK[5]); P(41, ey + 4, SK[2]); P(41, ey + 5, SK[2]); P(40, tip + 1, SK[2]); P(39, tip + 1, SK[3]); }
    if (nt === 'broken') { P(39, ey + 5, SK[6]); P(41, ey + 5, SK[2]); P(40, ey + 4, SK[2]); }
    P(39, tip - 1, SK[6]); P(40, tip - 1, SK[5]);
    var wide = nt === 'broad' || race === 'dwarf';
    P(39, tip, SK[3]); P(40, tip, SK[3]); P(38, tip, SK[2]); P(41, tip, SK[2]);
    if (wide) { P(37, tip, SK[2]); P(42, tip, SK[2]); P(38, tip - 1, SK[3]); P(41, tip - 1, SK[3]); }
    if (nt === 'snub') { P(39, tip, SK[1]); P(40, tip, SK[1]); P(39, tip - 2, SK[5]); }
    if (race === 'dwarf') { P(39, tip - 1, SK[6]); P(40, tip - 2, SK[5]); P(39, tip - 2, SK[5]); }
  }
  // ---- mouth: small and muted, like the reference
  var lt = a.lips, l0 = mood === 'stern' ? LP[0] : LP[1], wide2 = lt === 'full' || mood === 'stern' || (!fem && lt !== 'thin');
  var mx0 = wide2 ? 37 : 38, mx1 = M(mx0);
  for (var x3 = mx0; x3 <= mx1; x3++) P(x3, my, l0);
  if (lt === 'full') { for (var x4 = 38; x4 <= 41; x4++) { P(x4, my - 1, LP[3]); P(x4, my + 1, LP[4]); } P(39, my + 1, LP[5]); P(38, my + 2, SK[3]); P(41, my + 2, SK[3]); }
  else if (lt === 'thin') { P(mx0 - 1, my, SK[3]); P(mx1 + 1, my, SK[3]); }
  else { P(39, my + 1, LP[4]); P(40, my + 1, LP[3]); if (fem) { P(39, my - 1, LP[3]); P(40, my - 1, LP[3]); P(38, my + 1, LP[3]); P(41, my + 1, LP[2]); } else { P(39, my - 1, SK[3]); P(40, my - 1, SK[3]); } }
  if (mood === 'smirk') { P(mx1, my, SK[4]); P(mx1, my - 1, l0); P(mx1 + 1, my - 1, l0); P(mx1 + 1, my - 2, SK[3]); }
  if (mood === 'sad') { P(mx0, my, SK[3]); P(mx1, my, SK[3]); P(mx0, my + 1, l0); P(mx1, my + 1, l0); P(mx0 - 1, my + 2, SK[2]); P(mx1 + 1, my + 2, SK[2]); }
  if (mood === 'weary') { P(mx0, my, LP[2]); P(mx1, my, LP[2]); P(mx1, my + 1, SK[3]); }
  // v0.9.7: a smile lifts both corners and the cheeks, anger sets the mouth hard with the corners down, cold presses it thin
  if (mood === 'smile') { P(mx0, my, SK[3]); P(mx1, my, SK[3]); P(mx0 - 1, my - 1, l0); P(mx1 + 1, my - 1, l0); P(mx0 - 2, my - 2, SK[3]); P(mx1 + 2, my - 2, SK[3]); P(mx0, my - 1, mixI(l0, SK[4], 0.5)); P(mx1, my - 1, mixI(l0, SK[4], 0.5)); for (var xs = 38; xs <= 41; xs++) P(xs, my + 1, LP[4]); both(34, my - 3, SK[5]); }
  if (mood === 'angry') { for (var xa = mx0 - 1; xa <= mx1 + 1; xa++) P(xa, my, LP[0]); P(mx0 - 1, my + 1, LP[0]); P(mx1 + 1, my + 1, LP[0]); P(39, my + 1, SK[3]); P(40, my + 1, SK[3]); P(38, ny, SK[2]); P(41, ny, SK[2]); }
  if (mood === 'cold') { for (var xc = mx0; xc <= mx1; xc++) { P(xc, my, LP[0]); P(xc, my - 1, SK[4]); P(xc, my + 1, SK[4]); } P(mx0 - 1, my, SK[3]); P(mx1 + 1, my, SK[3]); P(39, my + 2, SK[3]); P(40, my + 2, SK[3]); }
  P(39, my + 3, SK[3]); P(40, my + 3, SK[3]); P(39, cy - 2, SK[5]); P(40, cy - 2, SK[5]);
  // ---- age: smile lines, under-eye lines, forehead creases, sagging
  if (age >= 33) { both(37, ny + 1, SK[3]); }
  if (age >= 45) { both(36, ny + 2, SK[3]); both(36, ny + 3, SK[3]); both(33, ey + 2, SK[3]); both(34, ey + 3, SK[3]); for (var x5 = 36; x5 <= 43; x5++) if (x5 % 2) P(x5, ty + 8, SK[3]); }
  if (age >= 58) { both(36, ny + 4, SK[2]); both(32, ey + 2, SK[2]); both(36, my + 1, SK[3]); both(37, my + 2, SK[3]); for (var x6 = 35; x6 <= 44; x6++) if (x6 % 2 === 0) P(x6, ty + 10, SK[3]); }
  if (age >= 70) { both(35, ny + 5, SK[2]); both(34, cy - 3, SK[2]); both(35, ey + 3, SK[3]); both(33, cy - 5, SK[2]); }
  if (age < 24) { P(32, ey + 5, SK[6]); P(33, ey + 5, SK[6]); P(46, ey + 5, SK[5]); }
  // ---- skin marks
  var mk = a.marks, scar = mixI(SK[6], 0xe8c8c0, 0.3);
  if (a.face === 'freckles') [[-6, 3], [-4, 4], [-7, 5], [-2, 3], [3, 3], [5, 4], [2, 4], [7, 5], [-5, 6], [4, 6], [-1, 2], [1, 2], [-3, 5], [6, 3]].forEach(function (p) { P(40 + p[0] - (p[0] < 0 ? 1 : 0), ey + p[1], mixI(SK[2], 0x8a4a2a, 0.45)); });
  if (mk === 'pox') for (var i = 0; i < 18; i++) { var px = 30 + Math.floor(K.hs(i, 31) * 20), py = ey - 5 + Math.floor(K.hs(i, 32) * 17); if (K.inF(px, py) && py !== ey && py !== ey - 1 && py !== my) { P(px, py, SK[2]); P(px, py - 1, SK[5]); } }
  // v0.9.7: a scar is a pale raised line with a dark edge under it (and stitch marks), so it reads at any size
  var scarL = function (pts) { pts.forEach(function (p, i) { P(p[0], p[1] + 1, SK[1]); }); pts.forEach(function (p, i) { P(p[0], p[1], i % 3 === 1 ? mixI(scar, 0xffffff, 0.2) : scar); }); };
  if (mk === 'scar_face') { var sf = []; for (var k = 0; k < 9; k++) sf.push([30 + k, ey + 1 + k]); scarL(sf); [[32, ey + 2], [35, ey + 5]].forEach(function (p) { P(p[0] + 1, p[1] - 1, SK[1]); P(p[0] - 1, p[1] + 1, SK[1]); }); }
  if (mk === 'scar_brow') { for (var k2 = 0; k2 < 9; k2++) { var yb = ey - 6 + k2; if (yb === ey) continue; P(45, yb, k2 === 4 ? mixI(scar, 0xffffff, 0.2) : scar); P(46, yb, SK[1]); } P(44, ey - 1, scar); P(45, ey - 3, scar); P(45, ey - 2, scar); }
  if (mk === 'scar_lip') { for (var k3 = 0; k3 < 7; k3++) { P(41, my - 4 + k3, mixI(SK[6], 0xe8c8c0, 0.35)); P(42, my - 4 + k3, k3 === 3 ? SK[2] : SK[1]); } }
  if (mk === 'scar_chin') { scarL([[37, cy - 3], [38, cy - 3], [39, cy - 2], [40, cy - 2], [41, cy - 2], [42, cy - 1]]); }
  if (mk === 'claws') { [0, 2, 4].forEach(function (o) { var pts = []; for (var k5 = 0; k5 < 7; k5++) pts.push([29 + o + Math.floor(k5 * 0.6), ey + 1 + o + k5]); pts.forEach(function (p) { if (K.inF(p[0], p[1]) && K.inF(p[0], p[1] + 1)) { P(p[0], p[1], mixI(SK[1], 0x7a2a26, 0.35)); P(p[0] + 1, p[1], scar); } }); }); }
  if (mk === 'blind' && !acc.eyepatch) { P(M(34 - eg), ey, 0xc9c8c2); P(M(35 - eg), ey, 0xb0afaa); P(M(36 - eg), ey, mixI(sc1, 0xffffff, 0.2)); P(M(33 - eg), ey, 0xa9a8a3); }
  if (mk === 'burns') for (var y6 = ey + 1; y6 <= cy - 1; y6++) for (var x6b = 42; x6b <= 53; x6b++) { if (!K.inF(x6b, y6) || Math.pow(x6b - 47, 2) + Math.pow(y6 - ey - 7, 2) * 0.6 > 22) continue; var r = K.hs(x6b * 7 + y6, 33); P(x6b, y6, r < 0.35 ? mixI(SK[2], 0x6a2a22, 0.45) : r < 0.7 ? mixI(SK[4], 0xb06a5a, 0.35) : SK[5]); }
  if (mk === 'brand') { [[0, 0], [1, 0], [2, 0], [1, -1], [1, 1], [1, 2], [0, 2], [2, 2]].forEach(function (p) { P(45 + p[0], ey + 4 + p[1], mixI(SK[1], 0x5a1a14, 0.5)); }); }
  if (mk === 'mole') P(37, my - 2, SK[0]);
  // tattoos: ink a little blue, set into the skin (blended, so the light still shows through)
  var tt = a.tattoo, ink = K.INK || 0x232a44, tP = function (x, y, t) { if (K.isSkin(x, y)) BL(x, y, ink, t || 0.78); };
  if (tt === 'face') { for (var k4 = 0; k4 < 6; k4++) tP(34 - (k4 > 3 ? k4 - 3 : 0), ey + 2 + k4); [[32, ey + 2], [31, ey + 3], [31, ey + 1], [30, ey + 4], [33, ey + 8], [35, ey + 8], [39, cy - 1], [40, cy - 1], [39, cy], [40, cy], [38, cy - 2], [41, cy - 2]].forEach(function (p) { tP(p[0], p[1]); }); }
  if (tt === 'cheek') { [ey + 4, ey + 6].forEach(function (y) { for (var x = 29; x <= 34; x++) { tP(x, y + (x < 31 ? -1 : 0)); tP(M(x), y + (x < 31 ? -1 : 0)); } }); }
  if (tt === 'brow') { [[39, ey - 6], [40, ey - 6], [38, ey - 5], [41, ey - 5], [39, ey - 4], [40, ey - 4], [39, ey - 5, 0.4], [40, ey - 5, 0.4]].forEach(function (p) { tP(p[0], p[1], p[2] || 0.85); }); }
  // ---- paint
  if (a.paint === 'war') { var wc = K.WAR || 0x6a1a1e; for (var x7 = 28; x7 <= 51; x7++) { if (x7 >= 32 && x7 <= 37 || x7 >= 42 && x7 <= 47) continue; if (K.inF(x7, ey)) { BL(x7, ey, wc, 0.8); BL(x7, ey + 1, wc, 0.6); BL(x7, ey - 1, wc, 0.5); } } for (var y7 = my + 2; y7 <= cy - 1; y7++) { P(39, y7, wc); P(40, y7, wc); } BL(33, ey + 1, wc, 0.6); BL(46, ey + 1, wc, 0.6); BL(33, ey - 2, wc, 0.5); BL(46, ey - 2, wc, 0.5); }
  if (a.paint === 'ash') { for (var y8 = ty + 6; y8 <= ey + 7; y8++) if ((y8 & 1) || y8 > ey) BL(44 + (y8 > ey + 2 ? 1 : 0), y8, K.WAR || 0x9a968e, 0.55); [[32, ey + 4], [34, ey + 5], [31, ey + 6], [47, ey + 5], [36, ey + 7]].forEach(function (p) { BL(p[0], p[1], K.WAR ? K.mixI(K.WAR, 0x000000, 0.1) : 0x8a867e, 0.6); }); }
  // ---- facial hair (v0.9.7): the beard grows below a cheek line that runs from the sideburn down to the corner of the mouth,
  // so the cheeks keep their skin and no pale «mask» is left under the nose; the moustache joins it at the corners
  if (fh && fh !== 'none') {
    var hair = function (x, y, v) { P(x, y, L(HR, v + (K.hs(x, 41) - 0.5) * 1.6 - (x - 40) * 0.05, x, y)); };
    var mouthGap = function (x, y) { var ad = Math.abs(x + 0.5 - 40); return (y === my && ad < (fem ? 2.5 : 3)) || (y === my + 1 && ad < 2); };
    var cheekTop = function (ad, w, hi, lo) { var t = G.clamp((ad - 3.5) / Math.max(1, w - 2.4 - 3.5), 0, 1); return Math.round(lo + (hi - lo) * Math.pow(t, 0.75)); };
    var stach = function (thick, droop) { for (var x10 = 36; x10 <= 43; x10++) { hair(x10, my - 1, 3.2 - Math.abs(x10 + 0.5 - 40) * 0.08); if (x10 > 36 && x10 < 43) hair(x10, my - 2, 3.6); if (thick && x10 > 37 && x10 < 42) hair(x10, my - 3, 3.3); } hair(35, my, 2.4); hair(44, my, 2.4); P(39, my - 2, L(HR, 2.2, 39, my - 2)); P(40, my - 2, L(HR, 2.4, 40, my - 2));
      if (droop) { for (var d = 1; d <= droop; d++) { hair(35, my + d, 2.2 - d * 0.2); hair(44, my + d, 2.2 - d * 0.2); } } };
    if (fh === 'stubble') { // a dark dither: upper lip, chin, jaw and lower cheeks, fading at the top edge
      for (var y9 = ny - 1; y9 <= cy + 1; y9++) { for (var x9 = 0; x9 < 80; x9++) { var d9 = x9 + 0.5 - 40, ad9 = Math.abs(d9), w9 = y9 <= cy ? hwAt(y9) : hwAt(cy) - 1.5; if (ad9 >= w9 - 0.3 || mouthGap(x9, y9)) continue;
        var top9 = cheekTop(ad9, w9, ey + 4, my - 2), lip9 = y9 >= my - 2 && y9 < my && ad9 < 4.5; if (y9 < top9 && !lip9) continue; if (y9 < my - 2 && ad9 < 3.5) continue;
        var edge = y9 - top9 < 2 && !lip9; if (((x9 + y9) & 1) === 0) BL(x9, y9, HR[1], edge ? 0.22 : 0.4); else if (!edge && K.hs(x9 * 3 + y9, 44) < 0.35) BL(x9, y9, HR[1], 0.22); } } }
    if (fh === 'moustache') stach(true, 2);
    if (fh === 'goatee') { stach(false, 1); for (var y11 = my + 2; y11 <= cy + 3; y11++) for (var x11 = 37; x11 <= 42; x11++) { if (y11 > cy && (x11 === 37 || x11 === 42)) continue; if (y11 === cy + 3 && (x11 === 38 || x11 === 41)) continue; hair(x11, y11, 3.1 - (y11 - my) * 0.1 - Math.abs(x11 + 0.5 - 40) * 0.15); } }
    if (fh === 'sideburns') { // mutton chops: down the sides of the face to the jaw, the chin bare
      for (var ys = ey - 3; ys <= cy - 1; ys++) { var ws = hwAt(ys), th = ys < ey + 2 ? 2 : ys < ny + 2 ? 3 : 3.8 - (ys - ny - 2) * 0.25; for (var xs2 = 0; xs2 < 80; xs2++) { var ds = Math.abs(xs2 + 0.5 - 40); if (ds >= ws + 0.4 || ds < ws - th) continue; hair(xs2, ys, 2.9 - (ws - ds) * 0.25 + (ys % 3 === 0 ? -0.6 : 0)); } } }
    if (fh === 'short' || fh === 'beard' || fh === 'long' || fh === 'forked') {
      var dw = race === 'dwarf', bl = fh === 'long' ? (dw ? 30 : 18) : fh === 'forked' ? (dw ? 22 : 14) : fh === 'beard' ? (dw ? 9 : 4) : 1, cw = hwAt(cy), hi = fh === 'short' ? ey + 3 : ey + 1, lo = fh === 'short' ? my - 1 : my - 2;
      stach(fh !== 'short', 0);
      for (var y12 = ey; y12 <= cy + bl; y12++) {
        var w12 = y12 <= cy ? hwAt(y12) + 0.5 : fh === 'long' ? Math.max(1.5, cw + 3 - (y12 - cy) * (dw ? 0.12 : 0.2)) : fh === 'forked' ? Math.max(2, cw + 2.6 - (y12 - cy) * 0.3) : Math.max(1, cw + (fh === 'short' ? 0.6 : 2.6) - (y12 - cy) * (fh === 'short' ? 2 : 1.1));
        for (var x12 = 0; x12 < 80; x12++) {
          var d12 = x12 + 0.5 - 40, ad = Math.abs(d12); if (ad >= w12) continue;
          var top = cheekTop(ad, w12, hi, lo); if (y12 < top) continue;
          if (y12 < my && ad < 3.5) continue; // the moustache is drawn on its own
          if (mouthGap(x12, y12)) continue;
          if (fh === 'forked' && y12 > cy + 4 && ad < Math.min(2.6, (y12 - cy - 4) * 0.45)) continue; // the split
          if (y12 > cy + bl - 4 && K.hs(x12, 43) < (y12 - (cy + bl - 4)) / 4) continue;
          var ed = y12 - top < 1 && y12 < cy, v12 = 3.1 - (ad / w12) * 1.2 - (y12 > cy ? (y12 - cy) * 0.035 : 0) + ((x12 + Math.floor(y12 / 3)) % 3 === 0 ? -0.9 : 0) + (y12 <= my + 2 && ad < 5 ? 0.3 : 0);
          if (ed) { if (((x12 + y12) & 1) === 0) BL(x12, y12, L(HR, v12, x12, y12), 0.6); continue; } // a soft upper edge on the cheek
          hair(x12, y12, v12);
        }
      }
      if (fh !== 'short') { P(39, my + 2, L(HR, 1.4, 39, my + 2)); P(40, my + 2, L(HR, 1.4, 40, my + 2)); } // the shadow under the lower lip
      if (dw && fh === 'long') for (var x13 = 38; x13 <= 41; x13++) { P(x13, cy + bl - 7, K.GO[5]); P(x13, cy + bl - 6, K.GO[3]); P(x13, cy + bl - 5, K.GO[2]); }
      if (fh === 'forked') [-1, 1].forEach(function (sgn) { var xr = sgn < 0 ? 37 : 42, yr = cy + bl - 3; P(xr, yr, K.LE[3]); P(xr + sgn, yr, K.LE[2]); });
    }
    K.feat.push('beard:' + fh);
  }
  // ---- half-orc: prominent lower tusks, bone-white over the upper lip
  if (race === 'halforc') { var bn = K.ramp('#e9e1c9', 0.5); [36, 43].forEach(function (x) { P(x, my - 3, bn[6]); P(x, my - 2, bn[5]); P(x, my - 1, bn[5]); P(x, my, bn[4]); }); K.feat.push('tusks'); }
};

// ---------------------------------------------------------------- horns (tiefling): thick, ridged, curving up and back from the hairline
G.AP.pxHorns = function (K) {
  var HN = K.ramp((K.a.col && K.a.col.horns) || '#8e8078', 0.4, 7, 0.6), ty = K.ty;
  [0, 1].forEach(function (side) {
    var pts = [[0, 0], [-1, -1], [-1, -2], [-2, -3], [-3, -4], [-3, -5], [-4, -6], [-5, -7], [-6, -7], [-7, -8], [-8, -8], [-9, -8]];
    pts.forEach(function (p, i) {
      var th = i < 3 ? 4 : i < 6 ? 3 : i < 9 ? 2 : 1, x0 = 34 + p[0], y0 = ty + 3 + p[1];
      var ol = side ? K.M(x0 - 1) : x0 - 1, or = side ? K.M(x0 + th) : x0 + th; K.P(ol, y0, 0x120e12); K.P(or, y0, 0x120e12);
      for (var t = 0; t < th; t++) { var x = x0 + t, xx = side ? K.M(x) : x, v = 3.4 + (t === 0 ? 1.4 : t === th - 1 ? -1.4 : 0) - i * 0.1 + (i % 3 === 0 ? -0.9 : 0) - side * 0.5; K.P(xx, y0, HN[Math.max(0, Math.min(6, Math.round(v)))]); }
    });
  });
  K.feat.push('horns');
};

// ---------------------------------------------------------------- headwear from the editor: hood, circlet, kerchief, headband
G.AP.pxHead = function (k, K) {
  if (!k || k === 'none') return;
  var P = K.P, L = K.L, ty = K.ty, ey = K.ey, cy = K.cy, crW = K.crW, hwAt = K.hwAt;
  if (k === 'hood') {
    var HD = K.CL;
    for (var y = ty - 5; y <= K.sy + 2; y++) {
      var e1 = ey - 2, ow = y <= e1 ? (crW + 4.5) * Math.pow(Math.max(0, 1 - Math.pow((e1 - y + 0.5) / (e1 - ty + 6), 2.2)), 1 / 2.2) : crW + 4.5 + (y - e1) * 0.3;
      var iw = y < ty + 3 ? 0 : y <= cy ? hwAt(y) - 0.6 : y < K.y0 ? K.nw + 0.5 : 0;
      for (var x = 0; x < 80; x++) {
        var dx = x + 0.5 - 40, ad = Math.abs(dx); if (ad >= ow || ad < iw) continue;
        if (y > cy && ad < K.twAt(y) && y >= K.y0) continue;
        var v = 2.6 - dx / ow * 0.9 - (ad < iw + 1.2 ? 1.6 : 0) + Math.sin(dx * 0.6 + y * 0.1) * 0.4 + (y < ty ? 0.6 : 0);
        P(x, y, L(HD, v, x, y));
      }
    }
    for (var y2 = ty + 3; y2 <= ty + 5; y2++) for (var x2 = 0; x2 < 80; x2++) if (K.inF(x2, y2)) K.BL(x2, y2, 0x0a080c, y2 === ty + 3 ? 0.55 : 0.3);
    K.feat.push('hood');
  }
  if (k === 'circlet') { var yc = ty + 6; for (var x3 = 0; x3 < 80; x3++) { var w = hwAt(yc) + 0.8; if (Math.abs(x3 + 0.5 - 40) >= w) continue; P(x3, yc, K.GO[x3 % 3 === 0 ? 5 : 3]); } P(39, yc - 1, K.GO[4]); P(40, yc - 1, K.GO[4]); P(39, yc, 0x9a1a2a); P(40, yc, 0x6a0e1a); P(39, yc + 1, K.GO[2]); P(40, yc + 1, K.GO[2]); }
  if (k === 'headband' || k === 'kerchief') {
    var R = k === 'kerchief' ? K.ramp('#6a2e2a', 0.6) : K.LE, yb = k === 'kerchief' ? ty + 6 : ty + 7;
    for (var y4 = k === 'kerchief' ? ty - 3 : yb; y4 <= yb + 1; y4++) { var w4 = (y4 < ey - 2 ? Math.max(hwAt(y4), 0) : hwAt(y4)) + (k === 'kerchief' ? 2.4 : 1.2); if (k === 'kerchief' && y4 < ty) w4 = (crW + 2.4) * Math.sqrt(Math.max(0, 1 - Math.pow((ty - y4) / 4, 2))); for (var x4 = 0; x4 < 80; x4++) { var d4 = x4 + 0.5 - 40; if (Math.abs(d4) >= w4) continue; P(x4, y4, L(R, 3.2 - d4 / w4 * 0.8 + (y4 === yb + 1 ? -1 : 0) + (k === 'kerchief' && (x4 + y4 * 2) % 5 === 0 ? 1.1 : 0), x4, y4)); } }
    var kx = Math.round(40 + crW + (k === 'kerchief' ? 2 : 1)); for (var t = 0; t < (k === 'kerchief' ? 7 : 5); t++) { P(kx + (t >> 1), yb + 1 + t, R[t % 2 ? 2 : 4]); if (k === 'kerchief') P(kx + (t >> 1) + 1, yb + 1 + t, R[2]); }
  }
};

// ---------------------------------------------------------------- neck jewellery: choker with a black cross (the reference), long chain with a medallion
G.AP.pxNeck = function (K) {
  var P = K.P, cy = K.cy, nw = K.nw, y0 = K.y0, acc = K.acc, high = K.neckT === 'high' || K.neckT === 'gorget';
  if (acc.amulet) {
    var yc = high ? y0 + 1 : cy + 2;
    for (var x = Math.round(40 - nw); x < Math.round(40 + nw); x++) { P(x, yc, x % 2 ? 0x16121a : 0x2a2430); if (x % 2 === 0 && !high) P(x, yc + 1, 0x1a161e); }
    var cx = 39, top = yc + 2, crossC = high ? K.ME[5] : 0x141016, crossH = high ? K.ME[3] : 0x4a4450;
    P(cx, yc + 1, 0x2a2430); for (var y = top; y < top + 6; y++) P(cx, y, y === top ? crossH : crossC); P(cx - 1, top + 2, crossC); P(cx + 1, top + 2, crossC); P(cx + 1, top + 1, crossH);
    K.feat.push('cross');
  }
  if (acc.chain) {
    var depth = K.neckT === 'v' ? 12 : 8, hw = nw + 4;
    for (var t = -hw; t <= hw; t += 1) { var x2 = Math.round(39.5 + t), y2 = Math.round(y0 - 2 + depth * (1 - Math.pow(t / hw, 2))); P(x2, y2, (x2 + y2) % 2 ? K.GO[5] : K.GO[2]); }
    P(39, y0 - 1 + depth, K.GO[4]); P(40, y0 - 1 + depth, K.GO[3]); P(39, y0 + depth, K.GO[2]); P(40, y0 + depth, K.GO[1]);
  }
};

// ---------------------------------------------------------------- small items: earrings, nose ring, eye patch, glasses
G.AP.pxAcc = function (K) {
  var P = K.P, ey = K.ey, ny = K.ny, acc = K.acc, M = K.M, lobe = Math.round(40 - K.hwAt(ey + 5)) - 1, ef = K.eyF != null ? K.eyF : ey, eg = K.eg || 0;
  if (acc.earring || acc.earrings) { (acc.earrings ? [0, 1] : [0]).forEach(function (s) { var x = s ? M(lobe) : lobe; P(x, ey + 6, K.GO[6]); P(x, ey + 7, K.GO[3]); P(x, ey + 8, K.GO[5]); P(x, ey + 9, K.GO[2]); }); }
  if (acc.nosering) { P(41, ny, K.GO[6]); P(41, ny + 1, K.GO[3]); }
  if (acc.eyepatch && K.race !== 'dragonborn') {
    for (var y = ef - 2; y <= ef + 2; y++) for (var x = 42 + eg; x <= 47 + eg; x++) { if ((x === 42 + eg || x === 47 + eg) && (y === ef - 2 || y === ef + 2)) continue; P(x, y, y === ef - 1 && x === 44 + eg ? 0x2a2630 : 0x0e0b10); }
    for (var t = 0; t < 16; t++) P(46 + eg - t, ef - 3 - Math.round(t * 0.45), 0x16121a);
    for (var t2 = 0; t2 < 5; t2++) P(48 + eg + t2, ef - 1 + (t2 >> 1), 0x16121a);
    K.feat.push('patch');
  }
  if (K.XS.glasses) { var gy = ef; [0, 1].forEach(function (s) { var X = function (x) { x -= eg; return s ? M(x) : x; }; [[32, gy - 1], [37, gy - 1], [32, gy], [37, gy], [32, gy + 1], [37, gy + 1], [33, gy - 2], [34, gy - 2], [35, gy - 2], [36, gy - 2], [33, gy + 2], [34, gy + 2], [35, gy + 2], [36, gy + 2]].forEach(function (p) { P(X(p[0]), p[1], 0x6a6258); }); }); P(38 - eg, gy - 1, 0x6a6258); P(41 + eg, gy - 1, 0x6a6258); for (var gx = 39 - eg; gx <= 40 + eg; gx++) P(gx, gy - 1, 0x4a443c); K.feat.push('glasses'); }
};

// ---------------------------------------------------------------- hero armour over the body: tunic (straps and chains), robe, leather, chain, plate
G.AP.pxArmor = function (arm, K) {
  var P = K.P, L = K.L, GT = K.GT, sy = K.sy, y0 = K.y0, cr = K.crease, tw = K.twAt, H = K.H, LE = K.LE, ME = K.ME;
  var arms = function (fn) { for (var y = sy + 2; y < H; y++) { var w = tw(y); for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40, ad = Math.abs(dx); if (ad >= w || ad < cr + 1) continue; fn(x, y, dx, w); } } };
  var belt = function (yb, R) { for (var y = yb; y < yb + 3; y++) for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40; if (Math.abs(dx) >= cr + 1) continue; P(x, y, L(R, (y === yb ? 3.2 : y === yb + 2 ? 1 : 2.3) - dx / 40, x, y, 0.3)); } for (var y2 = yb; y2 <= yb + 2; y2++) { P(43, y2, ME[4]); P(46, y2, ME[2]); } P(44, yb, ME[3]); P(45, yb, ME[3]); P(44, yb + 2, ME[2]); P(45, yb + 2, ME[2]); P(44, yb + 1, R[0]); P(45, yb + 1, R[0]); };
  var strap = function (y, chain) { for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40, ad = Math.abs(dx); if (ad >= tw(y) || ad < cr + 1) continue; P(x, y, L(LE, 3.6 - dx / 40, x, y, 0)); P(x, y + 1, L(LE, 2.2, x, y + 1, 0)); if (chain && (x % 4 === 0)) { for (var k = 2; k < 2 + ((x >> 2) % 3) + 1; k++) P(x, y + k, k % 2 ? ME[4] : ME[2]); } } var bx = Math.round(40 - cr - 4); P(bx, y, ME[5]); P(bx + 1, y, ME[5]); P(M(bx), y, ME[5]); P(M(bx + 1), y, ME[5]); };
  var M = K.M;
  if (arm === 'tunic') { strap(sy + 17, true); strap(sy + 27, false); if (K.vd > 6) for (var k = 0; k < 3; k++) { P(38, y0 + 4 + k * 3, LE[2]); P(41, y0 + 4 + k * 3, LE[2]); P(39, y0 + 5 + k * 3, LE[3]); P(40, y0 + 5 + k * 3, LE[3]); } belt(98, LE); }
  if (arm === 'robe') { for (var y = y0 + 1; y < H; y++) { var ex = Math.round(39.5 + (K.vd - (y - y0)) * 0.6); if (y > y0 + K.vd) ex = 39 + Math.round(Math.sin(y * 0.2)); P(ex, y, K.CL[0]); P(ex + 1, y, K.CL[4]); } belt(97, K.ramp('#8a7a5a', 0.4)); for (var t = 0; t < 4; t++) { P(43 + (t & 1), 100 + t, K.ramp('#8a7a5a', 0.4)[t % 2 ? 2 : 4]); } }
  if (arm === 'leather') { arms(function (x, y, dx, w) { P(x, y, L(K.CL, 2.2 - dx / w * 0.8 + (K.hs(x, 11) - 0.5) * 1.2 - (Math.abs(dx) > w - 1.5 ? 1.2 : 0), x, y)); }); for (var t2 = 0; t2 < 40; t2++) { var xs = Math.round(52 - t2 * 0.62), ys = sy - 2 + t2; if (Math.abs(xs + 0.5 - 40) < tw(ys) - 1) { P(xs, ys, LE[4]); P(xs + 1, ys, LE[2]); P(xs - 1, ys, LE[1]); } } belt(98, LE); }
  if (arm === 'chain') { for (var y3 = y0 + 3; y3 < H; y3++) for (var x3 = 0; x3 < 80; x3++) { var d3 = x3 + 0.5 - 40; if (Math.abs(d3) >= 11 - (y3 < y0 + 6 ? (y0 + 6 - y3) : 0)) continue; P(x3, y3, L(K.CL, 2.8 - d3 / 14 + (Math.abs(d3) > 9.6 ? -1.3 : 0), x3, y3)); } belt(97, LE); }
  if (arm === 'plate') {
    [0, 1].forEach(function (s) { for (var y = sy - 4; y <= sy + 9; y++) for (var x = 0; x < 40; x++) { var cx = 40 - K.sw + 4, rx = 8.5, ry = 7, dd = Math.pow((x + 0.5 - cx) / rx, 2) + Math.pow((y + 0.5 - sy - 2) / ry, 2); if (dd > 1) continue; var xx = s ? M(x) : x, v = 3.6 - (y - sy) * 0.18 + (dd < 0.3 ? 1.4 : 0) - (dd > 0.8 ? 1.5 : 0) - (s ? 0.6 : 0) + ((y - sy + 4) % 4 === 0 ? -1 : 0); P(xx, y, L(ME, v, xx, y, 0.3)); } });
    for (var x5 = 0; x5 < 80; x5++) { var d5 = x5 + 0.5 - 40; if (Math.abs(d5) < K.nw + 2) { P(x5, y0 - 2, L(ME, 4.2 - d5 / 8, x5, y0 - 2, 0)); P(x5, y0 - 1, L(ME, 2.6, x5, y0 - 1, 0)); } }
    [[35, y0 + 7], [44, y0 + 7], [35, y0 + 19], [44, y0 + 19]].forEach(function (p) { P(p[0], p[1], ME[6]); });
    belt(98, LE);
  }
};
