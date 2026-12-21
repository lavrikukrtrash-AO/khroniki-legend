// b0_art: procedural occult engravings (no external images). v0.6.2: every picture is composed in grey values and then
// "printed" in three inks: void black, one accent (blood or amethyst) and bone, through a wavy line screen with stipple, like an
// etching or a riso poster. Encoding while drawing: red channel = value (0 black .. 1 light), green/red = which ink the midtones
// take (0 = accent, 1 = engraved stone/bone). A black overlay keeps the ratio, so old-style ink(a) silhouettes still work.
G.ART = {};
G.ART.INKS = {
  blood: { acc: '#b3121c', hi: '#ff4a38' },
  violet: { acc: '#8550d2', hi: '#d9bcff' },
  ash: { acc: '#6d6878', hi: '#d4ccd8' }
};
G.ART.VOID = '#050307'; G.ART.STONE = '#8d8780'; G.ART.BONE = '#efe6d6';
G.ART.theme = function () { var t = G.getJSON('dq_theme', 'blood'); return t === 'amethyst' ? 'amethyst' : 'blood'; };
G.ART.themeInk = function () { return G.ART.theme() === 'amethyst' ? 'violet' : 'blood'; };
// each place: its ink and its sky (storm = turbulent etched clouds, sun = black sun with a stippled corona, moon, vault = underground)
G.ART.pal = { gate: { ink: 'blood', sky: 'storm' }, slums: { ink: 'blood', sky: 'sun' }, sewer: { ink: 'violet', sky: 'vault' }, cathedral: { ink: 'violet', sky: 'sun' }, village: { ink: 'blood', sky: 'storm' }, swamp: { ink: 'violet', sky: 'moon' }, monastery: { ink: 'violet', sky: 'moon' }, barrow: { ink: 'ash', sky: 'moon' }, crypt: { ink: 'blood', sky: 'vault' } };
G.ART.ctx = function (cv) { var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; return c; };
G.ART.v = function (v, s, a) { v = Math.max(0, Math.min(1, v)); var r = Math.round(v * 255); return 'rgba(' + r + ',' + Math.round(r * Math.max(0, Math.min(1, s || 0))) + ',0,' + (a == null ? 1 : a) + ')'; };
G.ART.hex = function (h) { h = String(h).replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
// ---- the press: value + ink choice -> three inks through a wavy line screen and stipple
G.ART.print = function (c, W, H, ink, o) {
  o = o || {}; var I = G.ART.INKS[ink] || G.ART.INKS.blood, V = G.ART.hex(G.ART.VOID), A = G.ART.hex(I.acc), AH = G.ART.hex(I.hi), S = G.ART.hex(G.ART.STONE), B = G.ART.hex(G.ART.BONE);
  var img = c.getImageData(0, 0, W, H), d = img.data, per = o.period || Math.max(2.1, Math.min(W, H) / 100), ang = o.angle == null ? -0.42 : o.angle;
  var ca = Math.cos(ang) / per, sa = Math.sin(ang) / per, hard = o.hard == null ? 0.7 : o.hard, h = ((o.seed || 1) * 2654435761) >>> 0 || 1, k = 720 / Math.max(W, 1);
  var i = 0, x, y, r, s, v, u, t, f, m, mr, mg, mb, tr, tg, tb, lr, lg, lb, hr, hg, hb;
  for (y = 0; y < H; y++) {
    var wy = Math.sin(y * k * 0.031) * 0.8 + Math.sin(y * k * 0.0071 + 1.3) * 1.5;
    for (x = 0; x < W; x++, i += 4) {
      r = d[i]; v = r / 255; s = r > 3 ? Math.min(1, d[i + 1] / r) : 0;
      h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
      u = x * ca + y * sa + wy + Math.sin((x * 0.023 + y * 0.011) * k) * 0.7;
      t = 0.1 + 0.8 * (Math.abs(2 * (u - Math.floor(u)) - 1) * 0.7 + (h / 4294967296) * 0.3);
      mr = A[0] + (S[0] - A[0]) * s; mg = A[1] + (S[1] - A[1]) * s; mb = A[2] + (S[2] - A[2]) * s;
      if (v < 0.5) { f = v * 2; lr = V[0]; lg = V[1]; lb = V[2]; hr = mr; hg = mg; hb = mb; }
      else { f = (v - 0.5) * 2; tr = AH[0] + (B[0] - AH[0]) * s; tg = AH[1] + (B[1] - AH[1]) * s; tb = AH[2] + (B[2] - AH[2]) * s; lr = mr; lg = mg; lb = mb; hr = tr; hg = tg; hb = tb; }
      m = hard * (f > t ? 1 : 0) + (1 - hard) * f;
      d[i] = lr + (hr - lr) * m; d[i + 1] = lg + (hg - lg) * m; d[i + 2] = lb + (hb - lb) * m; d[i + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
};
// ---- skies and celestial bodies (all in values)
G.ART.base = function (c, W, H, top, mid, bot, s) { var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, G.ART.v(top, s)); g.addColorStop(0.55, G.ART.v(mid, s)); g.addColorStop(1, G.ART.v(bot, s)); c.fillStyle = g; c.fillRect(0, 0, W, H); };
G.ART.noise = function (x, y) { return Math.sin(x * 0.0061 + Math.sin(y * 0.0093) * 1.7) + 0.6 * Math.sin(y * 0.0123 - x * 0.0047 + 2.1) + 0.35 * Math.sin((x + y) * 0.019 + Math.sin(x * 0.011)); };
// flow-field strokes: turbulent etched clouds, or a vortex around (o.cx, o.cy)
G.ART.flow = function (c, W, H, rnd, o) {
  var sc = Math.max(W, H) / 720, n = o.n || 400, steps = o.steps || 40, st = (o.step || 3) * sc, y0 = (o.y0 || 0) * H, y1 = (o.y1 == null ? 1 : o.y1) * H, k = 720 / Math.max(W, H);
  c.lineCap = 'round';
  for (var j = 0; j < n; j++) {
    var x = rnd() * W, y = y0 + rnd() * (y1 - y0), val = o.v[0] + rnd() * (o.v[1] - o.v[0]);
    c.beginPath(); c.moveTo(x, y);
    for (var q = 0; q < steps; q++) {
      var a, nz = G.ART.noise(x * k * (o.scale || 1), y * k * (o.scale || 1)) * (o.turb || 1);
      if (o.cx != null) { var dx = x - o.cx * W, dy = y - o.cy * H; a = Math.atan2(dy, dx) + Math.PI / 2 * (o.cw || 1) + (o.pull || 0.18) + nz * 0.35; }
      else a = (o.dir || 0) + nz;
      x += Math.cos(a) * st; y += Math.sin(a) * st * (o.flat || 1);
      c.lineTo(x, y);
    }
    c.strokeStyle = G.ART.v(val, o.s || 0, o.a ? o.a[0] + rnd() * (o.a[1] - o.a[0]) : 0.85); c.lineWidth = ((o.w ? o.w[0] + rnd() * (o.w[1] - o.w[0]) : 1)) * sc; c.stroke();
  }
};
G.ART.sun = function (c, x, y, R, rnd, o) {
  o = o || {}; var sc = R / 60, n = Math.round(R * R * (o.dense || 0.55)), s = o.s || 0;
  var gl = c.createRadialGradient(x, y, R * 0.9, x, y, R * 2.6); gl.addColorStop(0, G.ART.v(0.62, s, 0.9)); gl.addColorStop(0.35, G.ART.v(0.38, s, 0.6)); gl.addColorStop(1, G.ART.v(0.2, s, 0)); c.fillStyle = gl; c.beginPath(); c.arc(x, y, R * 2.6, 0, 7); c.fill();
  for (var i = 0; i < n; i++) { // stippled corona twisted into faint spiral arms
    var e = -Math.log(1 - rnd() * 0.995) * 0.38, rr = R * (1.02 + e), a = rnd() * 6.283 + e * 1.4 + (rnd() < 0.5 ? 0 : 0.18 * Math.sin(rnd() * 12));
    var val = Math.max(0.45, 1 - e * 0.55); c.fillStyle = G.ART.v(val, s, 0.9); var ds = (0.6 + rnd() * 1.3) * sc; c.fillRect(x + Math.cos(a) * rr, y + Math.sin(a) * rr, ds, ds);
  }
  c.fillStyle = G.ART.v(0); c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  c.strokeStyle = G.ART.v(0.95, s, 0.9); c.lineWidth = Math.max(1, R * 0.025); c.beginPath(); c.arc(x, y, R * 1.01, 0, 7); c.stroke();
};
G.ART.moon = function (c, x, y, R, rnd) {
  var gl = c.createRadialGradient(x, y, R, x, y, R * 3.2); gl.addColorStop(0, G.ART.v(0.5, 1, 0.55)); gl.addColorStop(1, G.ART.v(0.2, 1, 0)); c.fillStyle = gl; c.beginPath(); c.arc(x, y, R * 3.2, 0, 7); c.fill();
  var g = c.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R); g.addColorStop(0, G.ART.v(0.98, 1)); g.addColorStop(0.75, G.ART.v(0.8, 1)); g.addColorStop(1, G.ART.v(0.58, 1)); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  for (var i = 0; i < 9; i++) { var a = rnd() * 6.283, d = rnd() * R * 0.72, cr = R * (0.07 + rnd() * 0.18); c.fillStyle = G.ART.v(0.5 + rnd() * 0.15, 1, 0.55); c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, cr, cr * 0.8, a, 0, 7); c.fill(); }
};
G.ART.stars = function (c, W, H, n, rnd, y1) { for (var i = 0; i < n; i++) { var s = rnd() < 0.08 ? 2.2 : 1 + rnd(); c.fillStyle = G.ART.v(0.75 + rnd() * 0.25, 1, 0.5 + rnd() * 0.5); c.fillRect(rnd() * W, rnd() * H * (y1 || 1), s * Math.max(1, W / 720), s * Math.max(1, W / 720)); } };
// ---- figures and props
G.ART.skull = function (c, x, y, s, v, sel) {
  sel = sel == null ? 0 : sel;
  var g = c.createRadialGradient(x - s * 0.3, y - s * 0.35, s * 0.1, x, y, s * 1.1); g.addColorStop(0, G.ART.v(v + 0.25, sel)); g.addColorStop(1, G.ART.v(v * 0.35, sel)); c.fillStyle = g;
  c.beginPath(); c.ellipse(x, y - s * 0.1, s * 0.62, s * 0.58, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x - s * 0.42, y + s * 0.18); c.lineTo(x - s * 0.3, y + s * 0.62); c.lineTo(x + s * 0.3, y + s * 0.62); c.lineTo(x + s * 0.42, y + s * 0.18); c.fill();
  c.fillStyle = G.ART.v(0); c.beginPath(); c.ellipse(x - s * 0.24, y + s * 0.08, s * 0.17, s * 0.14, 0.25, 0, 7); c.ellipse(x + s * 0.24, y + s * 0.08, s * 0.17, s * 0.14, -0.25, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x, y + s * 0.22); c.lineTo(x - s * 0.07, y + s * 0.36); c.lineTo(x + s * 0.07, y + s * 0.36); c.fill();
  c.strokeStyle = G.ART.v(0, 0, 0.8); c.lineWidth = Math.max(0.6, s * 0.05); c.beginPath(); for (var i = -2; i <= 2; i++) { c.moveTo(x + i * s * 0.1, y + s * 0.46); c.lineTo(x + i * s * 0.1, y + s * 0.62); } c.stroke();
};
G.ART.skulls = function (c, W, H, y, rnd, o) { o = o || {}; var n = o.n || 40, sz = (o.size || 0.035) * W, L = []; for (var i = 0; i < n; i++) { var d = rnd(); L.push({ d: d, x: ((o.x0 || 0) + rnd() * ((o.x1 || 1) - (o.x0 || 0))) * W, y: y + d * (H - y) * 0.95 + sz * 0.3 }); } L.sort(function (a, b) { return a.d - b.d; }); L.forEach(function (k) { var s = sz * (0.55 + rnd() * 0.5) * (0.6 + k.d * 0.9); G.ART.skull(c, k.x, k.y, s, (o.v || 0.32) * (0.45 + k.d * 0.7) * (0.8 + rnd() * 0.4), o.s); }); var g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (o.fade == null ? 0.35 : o.fade) + ')'); c.fillStyle = g; c.fillRect(0, y, W, H - y); };
// hooded figure (unit coordinates, feet at 0, hood tip at -1, +x = downwind): textured cloak blown by the wind, void under the hood,
// rim light on the windward edge. o: wind (1 / -1), billow (0..1), v (cloak value), rim, arm ('raise'), staff ('spear'|'staff'), censer, eyes
G.ART.hooded = function (c, x, y, h, rnd, o) {
  o = o || {}; var w = o.wind < 0 ? -1 : 1, b = o.billow == null ? 1 : o.billow, V = G.ART.v, s = o.s || 0, cv = o.v == null ? 0.1 : o.v, rim = o.rim == null ? 0.5 : o.rim, lw = function (px) { return px / h; };
  var bx = function (X) { return 0.19 + (X - 0.19) * b; }, arm = o.arm || (o.censer ? 'raise' : o.staff ? 'raise' : '');
  var edge = function () { c.moveTo(-0.17, 0); c.bezierCurveTo(-0.21, -0.3, -0.2, -0.55, -0.16, -0.73); c.bezierCurveTo(-0.13, -0.77, -0.11, -0.78, -0.1, -0.8); c.bezierCurveTo(-0.12, -0.88, -0.07, -0.97, 0.03, -1); };
  var cloak = function () { c.beginPath(); edge(); c.bezierCurveTo(0.08, -0.95, 0.12, -0.88, 0.11, -0.8); c.bezierCurveTo(0.14, -0.78, 0.17, -0.76, 0.19, -0.72); c.bezierCurveTo(bx(0.32), -0.66, bx(0.5), -0.58, bx(0.8), -0.47); c.lineTo(bx(0.7), -0.41); c.lineTo(bx(0.82), -0.34); c.lineTo(bx(0.66), -0.29); c.lineTo(bx(0.73), -0.21); c.lineTo(bx(0.52), -0.17); c.bezierCurveTo(bx(0.34), -0.1, 0.2, -0.04, 0.14, 0); c.lineTo(0.05, 0.012); c.lineTo(-0.06, 0); c.closePath(); };
  c.save(); c.translate(x, y); c.scale(w * h, h);
  var R = o.reach || 0.3, hand = [-R + 0.03, -0.975], pole = o.staff || o.censer ? [-R - 0.01, 0.02, -R + 0.05, -1.45] : null;
  var drawPole = function () { c.strokeStyle = V(0.02); c.lineWidth = lw(Math.max(1.6, h * 0.014)); c.beginPath(); c.moveTo(pole[0], pole[1]); c.lineTo(pole[2], pole[3]); c.stroke();
    if (o.staff === 'spear') { var dx = pole[2] - pole[0], dy = pole[3] - pole[1], L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L; c.fillStyle = V(0.02); c.beginPath(); c.moveTo(pole[2] - uy * 0.025, pole[3] + ux * 0.025); c.lineTo(pole[2] + ux * 0.14, pole[3] + uy * 0.14); c.lineTo(pole[2] + uy * 0.025, pole[3] - ux * 0.025); c.fill(); c.lineWidth = lw(Math.max(1.4, h * 0.01)); c.beginPath(); c.moveTo(pole[2] - uy * 0.05 + ux * 0.01, pole[3] + ux * 0.05 + uy * 0.01); c.lineTo(pole[2] + uy * 0.05 + ux * 0.01, pole[3] - ux * 0.05 + uy * 0.01); c.stroke(); }
    if (o.censer) { c.beginPath(); c.moveTo(pole[2], pole[3]); c.quadraticCurveTo(pole[2] + 0.02, pole[3] - 0.07, pole[2] + 0.09, pole[3] - 0.05); c.quadraticCurveTo(pole[2] + 0.13, pole[3] - 0.03, pole[2] + 0.12, pole[3] + 0.01); c.stroke(); } };
  cloak(); c.fillStyle = V(cv, s); c.fill();
  c.save(); cloak(); c.clip(); c.lineCap = 'round';
  for (var i = 0; i < 16; i++) { var t = i / 15, sx0 = -0.14 + t * 0.3, ex = -0.16 + t * (bx(0.75) + 0.16); c.strokeStyle = V(cv + 0.12 + rnd() * 0.1, s, 0.8); c.lineWidth = lw(Math.max(0.7, h * (0.002 + rnd() * 0.004))); c.beginPath(); c.moveTo(sx0, -0.74 + Math.abs(t - 0.3) * 0.05); c.quadraticCurveTo(sx0 + (ex - sx0) * 0.3, -0.35 - t * 0.12, ex + (rnd() - 0.5) * 0.04, -0.02 - t * (0.18 + rnd() * 0.12) * b); c.stroke(); }
  var sh = c.createLinearGradient(-0.2, 0, 0.6, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = sh; c.fillRect(-0.3, -1.1, 1.3, 1.2);
  c.restore();
  if (rim > 0) { c.strokeStyle = V(rim, s, 0.95); c.lineWidth = lw(Math.max(1, h * 0.007)); c.beginPath(); edge(); c.stroke(); }
  c.fillStyle = V(0); c.beginPath(); c.ellipse(0.012, -0.835, 0.05, 0.068, 0, 0, 7); c.fill();
  if (o.eyes) { c.fillStyle = V(1, s); c.beginPath(); c.arc(-0.012, -0.845, 0.007, 0, 7); c.arc(0.032, -0.845, 0.007, 0, 7); c.fill(); }
  if (pole) drawPole();
  if (arm === 'raise') { // a wide hanging sleeve lifted to the staff, a bony hand on the wood
    var sl = function () { c.beginPath(); c.moveTo(-0.11, -0.77); c.lineTo(hand[0] + 0.02, hand[1] - 0.015); c.lineTo(hand[0] - 0.045, hand[1] + 0.03); c.quadraticCurveTo(-R + 0.0, -0.8, -0.24, -0.6); c.lineTo(-0.18, -0.63); c.closePath(); };
    sl(); c.fillStyle = V(cv, s); c.fill(); if (rim > 0) { c.strokeStyle = V(rim, s, 0.9); c.lineWidth = lw(Math.max(1, h * 0.006)); c.beginPath(); c.moveTo(hand[0] - 0.045, hand[1] + 0.03); c.quadraticCurveTo(-R + 0.0, -0.8, -0.24, -0.6); c.stroke(); }
    c.fillStyle = V(0.03); c.beginPath(); c.ellipse(hand[0] + 0.005, hand[1] - 0.005, 0.022, 0.03, -0.4, 0, 7); c.fill(); }
  var out = null;
  if (o.censer) { var cx2 = pole[2] + 0.12, cy2 = pole[3] + 0.2; c.strokeStyle = V(0.03); c.lineWidth = lw(Math.max(0.8, h * 0.004)); c.beginPath(); c.moveTo(pole[2] + 0.12, pole[3] + 0.01); c.lineTo(cx2, cy2 - 0.03); c.stroke(); c.fillStyle = V(0.03); c.beginPath(); c.arc(cx2, cy2 - 0.015, 0.045, Math.PI, 0); c.lineTo(cx2 + 0.032, cy2 + 0.05); c.lineTo(cx2 - 0.032, cy2 + 0.05); c.closePath(); c.fill(); c.fillRect(cx2 - 0.006, cy2 - 0.075, 0.012, 0.02); c.fillStyle = V(1, 0); c.fillRect(cx2 - 0.03, cy2 + 0.006, 0.06, 0.012); c.fillRect(cx2 - 0.008, cy2 + 0.024, 0.016, 0.01); out = { x: x + cx2 * h * w, y: y + (cy2 - 0.07) * h, w: w }; }
  c.restore();
  return out;
};
G.ART.obelisk = function (c, x, y, w, h, rnd) {
  var g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, G.ART.v(0.72, 1)); g.addColorStop(0.5, G.ART.v(0.46, 1)); g.addColorStop(1, G.ART.v(0.12, 1)); c.fillStyle = g;
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w * 0.36, y - h * 0.9); c.lineTo(x, y - h); c.lineTo(x + w * 0.36, y - h * 0.9); c.lineTo(x + w / 2, y); c.fill();
  c.fillStyle = G.ART.v(0.05, 1, 0.55); for (var i = 0; i < w * h / 26; i++) { var ty = y - rnd() * h * 0.9, half = w / 2 - (w * 0.14) * ((y - ty) / (h * 0.9)); c.fillRect(x - half + rnd() * half * 2, ty, 1.2, 1.2); }
  c.strokeStyle = G.ART.v(0.05, 1, 0.6); c.lineWidth = 1; for (i = 0; i < 6; i++) { var gy = y - h * (0.25 + i * 0.09); c.beginPath(); c.moveTo(x - w * 0.12, gy); c.lineTo(x + w * 0.12, gy); c.stroke(); }
};
G.ART.stairs = function (c, cx, y, w0, w1, n, sh) { for (var i = 0; i < n; i++) { var t = i / Math.max(1, n - 1), w = w0 + (w1 - w0) * t, yy = y - i * sh; c.fillStyle = G.ART.v(0.62 - t * 0.25, 1); c.fillRect(cx - w / 2, yy - sh, w, sh * 0.35); c.fillStyle = G.ART.v(0.2 - t * 0.08, 1); c.fillRect(cx - w / 2, yy - sh * 0.65, w, sh * 0.65); } };
G.ART.ridge = function (c, W, y, amp, rnd, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, c.canvas.height); var x = 0, yy = y; c.lineTo(0, yy); while (x < W) { x += 10 + rnd() * 30; yy = y + (rnd() - 0.5) * amp * 2; c.lineTo(x, yy); } c.lineTo(W, c.canvas.height); c.fill(); };
G.ART.ground = function (c, W, H, y, rnd, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); c.lineTo(0, y); for (var x = 0; x <= W; x += 16) c.lineTo(x, y + Math.sin(x * 0.02 + rnd() * 0.5) * 4 + rnd() * 3); c.lineTo(W, H); c.fill(); };
G.ART.house = function (c, x, y, w, h, roof, col, cross, rnd) { c.fillStyle = col; c.fillRect(x, y - h, w, h); c.beginPath(); c.moveTo(x - 3, y - h); c.lineTo(x + w / 2 + (rnd() - 0.5) * 6, y - h - roof); c.lineTo(x + w + 3, y - h); c.fill(); if (rnd() < 0.45) { c.fillStyle = G.ART.v(0.85, 0); c.fillRect(x + w * 0.3, y - h * 0.6, 3, 4); c.fillStyle = col; } if (cross) { c.strokeStyle = G.ART.v(0.8, 0); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + w * 0.35, y - h * 0.8); c.lineTo(x + w * 0.65, y - h * 0.35); c.moveTo(x + w * 0.65, y - h * 0.8); c.lineTo(x + w * 0.35, y - h * 0.35); c.stroke(); } };
G.ART.spire = function (c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y - h * 0.55, w, h * 0.55); c.beginPath(); c.moveTo(x - 2, y - h * 0.55); c.lineTo(x + w / 2, y - h); c.lineTo(x + w + 2, y - h * 0.55); c.fill(); c.fillRect(x + w / 2 - 0.8, y - h - 9, 1.6, 9); c.fillRect(x + w / 2 - 4, y - h - 6, 8, 1.6); };
G.ART.tree = function (c, x, y, h, col, rnd) { c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); var tx = x + (rnd() - 0.5) * 8; c.lineTo(tx, y - h); c.stroke(); for (var i = 0; i < 7; i++) { var by = y - h * (0.35 + rnd() * 0.6), d = rnd() < 0.5 ? -1 : 1, bx = x + (tx - x) * ((y - by) / h); c.lineWidth = 1.1; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + d * 6, by - 4, bx + d * (8 + rnd() * 16), by - 6 - rnd() * 12); c.stroke(); } };
G.ART.crow = function (c, x, y, s, col) { c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s / 2, y - s / 2, x, y); c.quadraticCurveTo(x + s / 2, y - s / 2, x + s, y); c.stroke(); };
G.ART.figure = function (c, x, y, h, col, opt) { opt = opt || {}; c.fillStyle = col; c.beginPath(); c.moveTo(x - h * (opt.robe ? 0.2 : 0.11), y); c.quadraticCurveTo(x - h * 0.16, y - h * 0.5, x - h * 0.1, y - h * 0.78); c.quadraticCurveTo(x, y - h * (opt.robe ? 1.06 : 0.98), x + h * 0.1, y - h * 0.78); c.quadraticCurveTo(x + h * 0.16, y - h * 0.5, x + h * (opt.robe ? 0.2 : 0.11), y); c.fill(); if (opt.spear) { c.fillRect(x + h * 0.16, y - h * 1.15, Math.max(1.4, h * 0.02), h * 1.15); } if (opt.beak) { c.beginPath(); c.moveTo(x, y - h * 0.86); c.lineTo(x + h * 0.24, y - h * 0.78); c.lineTo(x, y - h * 0.8); c.fill(); } };
G.ART.fire = function (c, x, y, s) { var g = c.createRadialGradient(x, y - s, 1, x, y - s, s * 4); g.addColorStop(0, G.ART.v(0.95, 0, 0.9)); g.addColorStop(0.35, G.ART.v(0.6, 0, 0.45)); g.addColorStop(1, G.ART.v(0.3, 0, 0)); c.fillStyle = g; c.fillRect(x - s * 4, y - s * 5, s * 8, s * 6); c.fillStyle = G.ART.v(1, 0.2); c.beginPath(); c.moveTo(x - s * 0.6, y); c.quadraticCurveTo(x, y - s * 2.4, x + s * 0.6, y); c.fill(); c.fillStyle = G.ART.v(0.08, 0, 0.35); for (var i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.sin(i * 1.7) * s, y - s * 2.5 - i * s * 1.3, s * (0.6 + i * 0.3), 0, 7); c.fill(); } };
G.ART.smoke = function (c, x, y, h, rnd, s, sc, lean) { c.lineCap = 'round'; lean = lean == null ? 0.4 : lean; for (var j = 0; j < 18; j++) { var px = x + (rnd() - 0.5) * 4 * sc, py = y, ph = rnd() * 6.3, amp = 0.25 + rnd() * 0.55, steps = 84, st = h / steps * (0.8 + rnd() * 0.4); for (var q = 0; q < steps; q += 6) { c.beginPath(); c.moveTo(px, py); for (var k = 0; k < 6; k++) { var tt = (q + k) / steps, a = -Math.PI / 2 + lean * tt * 2 + Math.sin(tt * 5.5 + ph) * amp * (0.25 + tt) + G.ART.noise(px * 1.3, py * 1.3) * 0.2 * tt; px += Math.cos(a) * st * 1.3; py += Math.sin(a) * st; c.lineTo(px, py); } var tt2 = q / steps; c.strokeStyle = G.ART.v(0.95 - tt2 * 0.3, s, (0.9 - tt2 * 0.7) * (0.55 + rnd() * 0.45)); c.lineWidth = (0.6 + rnd() * 1.1 + tt2 * 3) * sc; c.stroke(); } } };
G.ART.vignette = function (c, W, H, k) { var g = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (k == null ? 0.7 : k) + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H); };
G.ART.grain = function (c, W, H, rnd) { var n = Math.floor(W * H / 90); for (var i = 0; i < n; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.06)'; c.fillRect(rnd() * W, rnd() * H, 1, 1); } };
// ---- a place: sky by its kind, then the composition, then the press
G.ART.sky = function (c, W, H, rnd, sky) {
  if (sky === 'storm') { G.ART.base(c, W, H, 0.34, 0.46, 0.2, 0); G.ART.flow(c, W, H, rnd, { n: Math.round(W * H / 260), steps: 46, step: 3.2, turb: 1.25, scale: 1.4, v: [0.55, 0.92], w: [0.5, 1.6], a: [0.35, 0.8], y1: 0.85 }); G.ART.flow(c, W, H, rnd, { n: Math.round(W * H / 700), steps: 36, step: 3, turb: 1.3, scale: 1.4, v: [0.02, 0.12], w: [0.8, 2.4], a: [0.4, 0.8], y1: 0.85 }); }
  else if (sky === 'sun') { G.ART.base(c, W, H, 0.12, 0.3, 0.14, 0); G.ART.flow(c, W, H, rnd, { n: Math.round(W * H / 380), steps: 40, step: 3, cx: 0.5, cy: 0.32, turb: 0.8, v: [0.4, 0.75], w: [0.4, 1.1], a: [0.3, 0.6], y1: 0.8 }); G.ART.sun(c, W * (0.3 + rnd() * 0.4), H * 0.3, Math.min(W, H) * 0.17, rnd); }
  else if (sky === 'moon') { G.ART.base(c, W, H, 0.06, 0.24, 0.1, 0.25); var mg = c.createLinearGradient(0, H * 0.45, 0, H * 0.8); mg.addColorStop(0, 'rgba(0,0,0,0)'); mg.addColorStop(0.6, G.ART.v(0.42, 0.55, 0.8)); mg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = mg; c.fillRect(0, H * 0.45, W, H * 0.35); G.ART.stars(c, W, H, Math.round(W * H / 900), rnd, 0.7); G.ART.flow(c, W, H, rnd, { n: Math.round(W * H / 900), steps: 50, step: 3, turb: 0.6, dir: 0.05, flat: 0.4, v: [0.35, 0.65], s: 0.15, w: [0.5, 1.4], a: [0.25, 0.5], y0: 0.15, y1: 0.75 }); G.ART.moon(c, W * (0.18 + rnd() * 0.64), H * 0.27, Math.min(W, H) * 0.11, rnd); }
  else { G.ART.base(c, W, H, 0.02, 0.06, 0.03, 0); }
};
G.ART.scene = function (cv, kind, seed, o) {
  o = o || {}; var c = G.ART.ctx(cv), W = cv.width, H = cv.height, rnd = G.makeRng((seed || 1) * 9973 + String(kind).length * 31), P = G.ART.pal[kind] || G.ART.pal.gate;
  var ink = function (a) { return 'rgba(8,5,4,' + a + ')'; };
  G.ART.sky(c, W, H, rnd, P.sky);
  if (P.sky !== 'vault') G.ART.ridge(c, W, H * 0.64, H * 0.07, rnd, ink(0.55));
  var draw = G.ART.K[kind] || G.ART.K.gate; draw(c, W, H, rnd, ink, P);
  for (var i = 0; i < 3; i++) { var fy = H * (0.66 + i * 0.1), fg = c.createLinearGradient(0, fy - 16, 0, fy + 16); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(0.5, G.ART.v(0.5, 1, kind === 'swamp' ? 0.22 : 0.08)); fg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = fg; c.fillRect(0, fy - 16, W, 32); }
  c.fillStyle = G.ART.v(0.85, 1, 0.5); for (i = 0; i < W * H / 2600; i++) c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.4, 1 + rnd() * 1.4); // ash in the air
  G.ART.vignette(c, W, H, 0.6);
  G.ART.print(c, W, H, o.ink || P.ink, { seed: seed, period: o.period });
};
G.ART.K = {
  gate: function (c, W, H, r, ink) { var gy = H * 0.86; c.fillStyle = ink(0.95); c.fillRect(0, H * 0.34, W * 0.62, gy - H * 0.34); for (var x = 0; x < W * 0.62; x += 14) c.fillRect(x, H * 0.31, 8, 8); c.fillStyle = 'rgba(0,0,0,1)'; c.beginPath(); c.moveTo(W * 0.26, gy); c.lineTo(W * 0.26, H * 0.6); c.arc(W * 0.31, H * 0.6, W * 0.05, Math.PI, 0); c.lineTo(W * 0.36, gy); c.fill(); G.ART.spire(c, W * 0.07, H * 0.35, 34, H * 0.32, ink(0.98)); G.ART.spire(c, W * 0.47, H * 0.35, 34, H * 0.3, ink(0.98));
    c.fillStyle = ink(0.97); c.fillRect(W * 0.7, H * 0.36, 4, gy - H * 0.36); c.fillRect(W * 0.7, H * 0.36, 46, 4); c.strokeStyle = ink(0.97); c.lineWidth = 1; c.beginPath(); c.moveTo(W * 0.7 + 40, H * 0.36); c.lineTo(W * 0.7 + 40, H * 0.48); c.stroke(); G.ART.figure(c, W * 0.7 + 40, H * 0.66, H * 0.18, ink(0.98));
    G.ART.ground(c, W, H, gy, r, ink(1)); for (var i = 0; i < 4; i++) G.ART.fire(c, W * (0.66 + i * 0.09), gy + 2, 4 + r() * 3); for (i = 0; i < 9; i++) G.ART.figure(c, W * (0.6 + r() * 0.4), gy + 3, H * (0.1 + r() * 0.05), ink(1), { robe: true }); G.ART.hooded(c, W * 0.9, gy + 2, H * 0.46, r, { wind: -1, billow: 0.7, staff: 'spear', rim: 0.6 }); G.ART.figure(c, W * 0.22, gy, H * 0.2, ink(1), { spear: true }); G.ART.figure(c, W * 0.42, gy, H * 0.2, ink(1), { spear: true }); },
  slums: function (c, W, H, r, ink) { var gy = H * 0.88; for (var l = 0; l < 2; l++) { var x = -10, col = ink(l ? 0.99 : 0.75); while (x < W) { var w = 26 + r() * 30, h = H * (0.22 + r() * 0.25) + (l ? 0 : H * 0.12); G.ART.house(c, x, gy - (l ? 0 : 6), w, h, 10 + r() * 16, col, l && r() < 0.4, r); x += w + 2; } } G.ART.spire(c, W * 0.76, H * 0.5, 22, H * 0.4, ink(0.7)); G.ART.ground(c, W, H, gy, r, ink(1)); for (var i = 0; i < 3; i++) G.ART.figure(c, W * (0.2 + r() * 0.6), gy + 2, H * 0.16, ink(1), { beak: i === 0, robe: true }); c.fillStyle = ink(1); c.fillRect(W * 0.1, gy - 12, 26, 10); c.beginPath(); c.arc(W * 0.1 + 4, gy - 1, 5, 0, 7); c.arc(W * 0.1 + 22, gy - 1, 5, 0, 7); c.fill(); G.ART.skulls(c, W, H, gy - 4, r, { n: 10, size: 0.014, x0: 0.04, x1: 0.2, v: 0.4 }); },
  sewer: function (c, W, H, r, ink) { for (var i = 0; i < 4; i++) { var x = i * W / 3 - W * 0.1; c.fillStyle = G.ART.v(0.4, 1); c.beginPath(); c.moveTo(x + 18, H); c.lineTo(x + 18, H * 0.3); c.quadraticCurveTo(x + W / 6, H * 0.02, x + W / 3, H * 0.3); c.lineTo(x + W / 3, H * 0.33); c.quadraticCurveTo(x + W / 6, H * 0.07, x + 18, H * 0.33); c.fill(); c.fillStyle = ink(0.98); c.fillRect(x, 0, 18, H); c.fillStyle = G.ART.v(0.3, 1); c.fillRect(x + 1, 0, 3, H); }
    var wy = H * 0.78; var g = c.createLinearGradient(0, wy, 0, H); g.addColorStop(0, G.ART.v(0.5, 0, 0.8)); g.addColorStop(1, G.ART.v(0.05, 0, 1)); c.fillStyle = g; c.fillRect(0, wy, W, H - wy); c.strokeStyle = G.ART.v(0.85, 0, 0.5); for (i = 0; i < 30; i++) { var yy = wy + r() * (H - wy), xx = r() * W; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 10 + r() * 40, yy); c.stroke(); }
    var lg = c.createRadialGradient(W * 0.5, H * 0.5, 2, W * 0.5, H * 0.5, H * 0.5); lg.addColorStop(0, G.ART.v(0.9, 0, 0.9)); lg.addColorStop(1, G.ART.v(0.3, 0, 0)); c.fillStyle = lg; c.fillRect(0, 0, W, H); G.ART.hooded(c, W * 0.5, wy + 2, H * 0.5, r, { wind: -1, billow: 0.45, rim: 0.6 }); for (i = 0; i < 6; i++) { c.fillStyle = ink(1); c.beginPath(); c.ellipse(W * (0.1 + r() * 0.8), wy + 4 + r() * 8, 6, 2.5, 0, 0, 7); c.fill(); } },
  cathedral: function (c, W, H, r, ink, P) { var gy = H * 0.9, cx = W * 0.5; c.fillStyle = ink(0.99); c.fillRect(cx - W * 0.2, H * 0.47, W * 0.4, gy - H * 0.47); G.ART.spire(c, cx - 22, H * 0.5, 44, H * 0.46, ink(1)); G.ART.spire(c, cx - W * 0.22, H * 0.52, 26, H * 0.28, ink(1)); G.ART.spire(c, cx + W * 0.22 - 26, H * 0.52, 26, H * 0.28, ink(1));
    c.fillStyle = G.ART.v(0.9, 1); c.beginPath(); c.arc(cx, H * 0.6, 11, 0, 7); c.fill(); c.strokeStyle = ink(1); c.lineWidth = 2; for (var a = 0; a < 8; a++) { c.beginPath(); c.moveTo(cx, H * 0.6); c.lineTo(cx + Math.cos(a * 0.785) * 11, H * 0.6 + Math.sin(a * 0.785) * 11); c.stroke(); }
    G.ART.obelisk(c, W * 0.12, gy, W * 0.05, H * 0.62, r); G.ART.obelisk(c, W * 0.88, gy, W * 0.05, H * 0.62, r); G.ART.stairs(c, cx, gy + 4, W * 0.5, W * 0.3, 6, H * 0.025);
    G.ART.ground(c, W, H, gy, r, ink(1)); for (var i = 0; i < 12; i++) G.ART.figure(c, cx - W * 0.36 + i * W * 0.026 + r() * 4, gy + 3, H * 0.09, ink(1), { robe: true }); G.ART.hooded(c, cx, gy - H * 0.03, H * 0.26, r, { wind: 1, billow: 0.25, rim: 0.45 }); },
  village: function (c, W, H, r, ink) { var gy = H * 0.86; for (var i = 0; i < 5; i++) { var x = W * (0.05 + i * 0.18), w = 30 + r() * 10; c.fillStyle = ink(0.97); c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy - 22 - r() * 10); c.lineTo(x + w * 0.3, gy - 30 - r() * 8); c.lineTo(x + w * 0.5, gy - 14); c.lineTo(x + w * 0.8, gy - 26); c.lineTo(x + w, gy); c.fill(); if (r() < 0.6) G.ART.fire(c, x + w * 0.5, gy - 10, 3); }
    var mx = W * 0.78; c.fillStyle = ink(0.99); c.beginPath(); c.moveTo(mx - 16, gy); c.lineTo(mx - 10, gy - H * 0.42); c.lineTo(mx + 10, gy - H * 0.42); c.lineTo(mx + 16, gy); c.fill(); c.strokeStyle = ink(0.99); c.lineWidth = 3; c.beginPath(); c.moveTo(mx - 30, gy - H * 0.55); c.lineTo(mx + 26, gy - H * 0.3); c.moveTo(mx + 6, gy - H * 0.6); c.lineTo(mx - 4, gy - H * 0.3); c.stroke();
    G.ART.ground(c, W, H, gy, r, ink(1)); for (i = 0; i < 7; i++) { c.fillStyle = ink(1); c.fillRect(W * (0.1 + i * 0.07), gy - 10, 2, 12); c.fillRect(W * (0.1 + i * 0.07) - 4, gy - 7, 10, 2); } for (i = 0; i < 7; i++) G.ART.crow(c, W * (0.2 + r() * 0.6), H * (0.12 + r() * 0.22), 5, ink(0.95)); G.ART.hooded(c, W * 0.6, gy + 1, H * 0.34, r, { wind: 1, staff: 'staff', rim: 0.5 }); },
  swamp: function (c, W, H, r, ink) { var wy = H * 0.74; var g = c.createLinearGradient(0, wy, 0, H); g.addColorStop(0, G.ART.v(0.45, 1, 0.6)); g.addColorStop(1, G.ART.v(0.03, 0, 1)); c.fillStyle = g; c.fillRect(0, wy, W, H - wy); for (var i = 0; i < 9; i++) G.ART.tree(c, W * r(), wy + 4 + r() * 10, H * (0.25 + r() * 0.3), ink(0.95), r);
    var bx = W * 0.62; c.fillStyle = ink(0.95); c.fillRect(bx, wy - H * 0.3, 20, H * 0.3); c.beginPath(); c.moveTo(bx - 3, wy - H * 0.3); c.lineTo(bx + 10, wy - H * 0.45); c.lineTo(bx + 23, wy - H * 0.3); c.fill(); c.fillStyle = 'rgba(0,0,0,.95)'; c.fillRect(bx + 6, wy - H * 0.26, 8, 10);
    c.fillStyle = ink(0.97); c.fillRect(W * 0.18, wy - 30, 34, 22); c.beginPath(); c.moveTo(W * 0.18 - 4, wy - 30); c.lineTo(W * 0.18 + 17, wy - 44); c.lineTo(W * 0.18 + 38, wy - 30); c.fill(); for (i = 0; i < 4; i++) c.fillRect(W * 0.18 + 2 + i * 10, wy - 8, 2, 14); c.fillStyle = G.ART.v(0.9, 0); c.fillRect(W * 0.18 + 14, wy - 24, 4, 5);
    for (i = 0; i < 9; i++) { var wx = W * r(), wyy = wy - 6 + r() * 24, wg = c.createRadialGradient(wx, wyy, 0.5, wx, wyy, 9); wg.addColorStop(0, G.ART.v(1, 0)); wg.addColorStop(1, G.ART.v(0.4, 0, 0)); c.fillStyle = wg; c.fillRect(wx - 9, wyy - 9, 18, 18); } G.ART.hooded(c, W * 0.42, wy + 6, H * 0.32, r, { wind: -1, billow: 0.5, rim: 0.45, eyes: true }); },
  monastery: function (c, W, H, r, ink) { var gy = H * 0.96, V = G.ART.v; c.fillStyle = ink(0.99); c.beginPath(); c.moveTo(W * 0.24, gy); var cl = [[0.3, 0.8], [0.33, 0.7], [0.36, 0.66], [0.38, 0.56], [0.42, 0.55], [0.47, 0.52], [0.7, 0.52], [0.73, 0.6], [0.76, 0.63], [0.78, 0.74], [0.83, 0.82], [0.86, 0.96]]; cl.forEach(function (p) { c.lineTo(W * p[0] + (r() - 0.5) * 6, H * p[1]); }); c.fill(); // the cliff
    c.strokeStyle = V(0.3, 1, 0.6); c.lineWidth = 1; for (var i = 0; i < 26; i++) { var x0 = W * (0.36 + r() * 0.42), y0 = H * (0.58 + r() * 0.32); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (r() - 0.5) * 10, y0 + 6 + r() * 14); c.stroke(); }
    var by = H * 0.53; c.fillStyle = ink(1); c.fillRect(W * 0.44, by - H * 0.1, W * 0.28, H * 0.1); for (var x = W * 0.44; x < W * 0.72; x += 10) c.fillRect(x, by - H * 0.12, 6, H * 0.03); // walls
    var dome = function (x, y, rw, rh) { c.beginPath(); c.moveTo(x - rw, y); c.bezierCurveTo(x - rw * 1.3, y - rh * 0.6, x - rw * 0.2, y - rh * 0.75, x, y - rh * 1.25); c.bezierCurveTo(x + rw * 0.2, y - rh * 0.75, x + rw * 1.3, y - rh * 0.6, x + rw, y); c.fill(); c.fillRect(x - 0.8, y - rh * 1.25 - 9, 1.6, 9); c.fillRect(x - 4, y - rh * 1.25 - 6.5, 8, 1.6); };
    var cx = W * 0.56; c.fillRect(cx - 26, by - H * 0.28, 52, H * 0.18); c.fillRect(cx - 9, by - H * 0.36, 18, H * 0.08); dome(cx, by - H * 0.36, 13, 22); dome(cx - 20, by - H * 0.28, 8, 13); dome(cx + 20, by - H * 0.28, 8, 13);
    var tx = W * 0.67; c.fillRect(tx - 8, by - H * 0.38, 16, H * 0.28); c.beginPath(); c.moveTo(tx - 10, by - H * 0.38); c.lineTo(tx, by - H * 0.52); c.lineTo(tx + 10, by - H * 0.38); c.fill(); c.fillStyle = V(0.95, 0); c.fillRect(tx - 3, by - H * 0.33, 6, 7); c.fillRect(cx - 3, by - H * 0.22, 6, 10); c.fillRect(cx - 16, by - H * 0.2, 4, 7); c.fillRect(cx + 12, by - H * 0.2, 4, 7);
    var wy = H * 0.8, g = c.createLinearGradient(0, wy, 0, H); g.addColorStop(0, G.ART.v(0.55, 1, 0.5)); g.addColorStop(1, G.ART.v(0.04, 1, 0.9)); c.fillStyle = g; c.fillRect(0, wy, W * 0.26, H - wy); c.fillRect(W * 0.86, wy, W * 0.14, H - wy); for (i = 0; i < 7; i++) G.ART.crow(c, W * (0.45 + r() * 0.3), H * (0.06 + r() * 0.12), 4, ink(0.95)); G.ART.hooded(c, W * 0.14, wy + 2, H * 0.38, r, { wind: 1, staff: 'staff', rim: 0.5 }); },
  barrow: function (c, W, H, r, ink) { var gy = H * 0.86; for (var i = 0; i < 4; i++) { var x = W * (0.1 + i * 0.25), w = W * (0.18 + r() * 0.08), h = H * (0.15 + r() * 0.12); c.fillStyle = ink(0.92 + i * 0.02); c.beginPath(); c.ellipse(x, gy, w / 2, h, 0, Math.PI, 0); c.fill(); } c.fillStyle = 'rgba(0,0,0,1)'; c.beginPath(); c.moveTo(W * 0.33, gy); c.lineTo(W * 0.33, gy - 14); c.arc(W * 0.35, gy - 14, W * 0.02, Math.PI, 0); c.lineTo(W * 0.37, gy); c.fill();
    for (i = 0; i < 6; i++) G.ART.obelisk(c, W * (0.62 + i * 0.055), gy + 2, W * 0.022, H * (0.14 + r() * 0.1), r); G.ART.ground(c, W, H, gy, r, ink(1)); G.ART.skulls(c, W, H, gy, r, { n: 18, size: 0.016, v: 0.45, s: 1 }); c.strokeStyle = ink(1); c.lineWidth = 1.5; c.beginPath(); c.moveTo(W * 0.2, gy); c.lineTo(W * 0.24, gy - 22); c.stroke(); for (i = 0; i < 12; i++) G.ART.crow(c, W * r(), H * (0.1 + r() * 0.3), 3 + r() * 4, ink(0.9)); },
  crypt: function (c, W, H, r, ink) { for (var i = 0; i < 5; i++) { var x = i * W / 4; c.fillStyle = G.ART.v(0.22, 1); c.beginPath(); c.moveTo(x - W * 0.1, H); c.lineTo(x - W * 0.1, H * 0.35); c.quadraticCurveTo(x, H * 0.05, x + W * 0.1, H * 0.35); c.lineTo(x + W * 0.1, H); c.fill(); c.fillStyle = ink(0.98); c.fillRect(x - 8, 0, 16, H); c.fillStyle = G.ART.v(0.35, 1); c.fillRect(x - 8, 0, 2, H); }
    var cx = W * 0.5, fy = H * 0.8; var g = c.createRadialGradient(cx, fy - 10, 4, cx, fy - 10, H * 0.7); g.addColorStop(0, G.ART.v(0.85, 0, 0.85)); g.addColorStop(1, G.ART.v(0.2, 0, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = ink(1); c.fillRect(cx - 34, fy - 18, 68, 24); c.fillRect(cx - 44, fy + 4, 88, 8); c.fillStyle = G.ART.v(0.95, 0); c.beginPath(); c.ellipse(cx, fy - 18, 30, 4, 0, 0, 7); c.fill();
    G.ART.skulls(c, W, H, H * 0.84, r, { n: 34, size: 0.03, v: 0.5 }); G.ART.hooded(c, cx + W * 0.2, fy + 12, H * 0.62, r, { wind: 1, staff: 'spear', rim: 0.65 }); }
};
// cached prints for lists (scenario cards): each kind+seed+size is drawn once, then copied
G.ART._cache = {};
G.ART.blit = function (cv, kind, seed) { var k = kind + '|' + seed + '|' + cv.width + 'x' + cv.height, src = G.ART._cache[k]; if (!src) { src = document.createElement('canvas'); src.width = cv.width; src.height = cv.height; G.ART.scene(src, kind, seed); G.ART._cache[k] = src; } G.ART.ctx(cv).drawImage(src, 0, 0); };
// ---- title: a censer-bearer on a hill of skulls under a black sun; the incense smoke climbs into the whirling sky
G.ART.title = function (cv) {
  var c = G.ART.ctx(cv), W = cv.width, H = cv.height, rnd = G.makeRng(1717), sc = Math.max(W, H) / 1000, sx = W * 0.5, sy = H * 0.19, R = Math.min(W * 0.24, H * 0.13);
  G.ART.base(c, W, H, 0.22, 0.34, 0.1, 0);
  G.ART.flow(c, W, H, rnd, { n: Math.round(W * H / 300), steps: 44, step: 3.4, cx: 0.5, cy: sy / H, pull: 0.22, turb: 0.9, v: [0.5, 0.95], w: [0.5, 1.7], a: [0.35, 0.85], y1: 0.75 });
  G.ART.flow(c, W, H, rnd, { n: Math.round(W * H / 900), steps: 40, step: 3.4, cx: 0.5, cy: sy / H, pull: 0.22, turb: 0.9, v: [0.0, 0.1], w: [0.8, 2.6], a: [0.4, 0.85], y1: 0.75 });
  G.ART.sun(c, sx, sy, R, rnd, { dense: 0.75 });
  var hy = H * 0.66; // far city: bell tower and roofs on the horizon
  c.fillStyle = G.ART.v(0.06); G.ART.ridge(c, W, hy - H * 0.02, H * 0.012, rnd, G.ART.v(0.08));
  G.ART.spire(c, W * 0.12, hy, W * 0.07, H * 0.2, G.ART.v(0.05)); G.ART.spire(c, W * 0.8, hy, W * 0.05, H * 0.14, G.ART.v(0.05)); c.fillStyle = G.ART.v(0.05); for (var i = 0; i < 9; i++) { var bw = W * (0.04 + rnd() * 0.05), bh = H * (0.02 + rnd() * 0.04), bx = W * (0.18 + i * 0.07); c.fillRect(bx, hy - bh, bw, bh + 4); }
  c.fillStyle = G.ART.v(0.85, 0); c.fillRect(W * 0.12 + W * 0.03, hy - H * 0.16, Math.max(2, W * 0.008), Math.max(3, H * 0.008));
  // the hill
  c.fillStyle = G.ART.v(0); c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.78); c.quadraticCurveTo(W * 0.25, H * 0.7, W * 0.42, H * 0.645); c.quadraticCurveTo(W * 0.56, H * 0.63, W * 0.7, H * 0.68); c.quadraticCurveTo(W * 0.9, H * 0.73, W, H * 0.76); c.lineTo(W, H); c.fill();
  for (i = 0; i < 46; i++) { var tx = rnd(), ty = tx < 0.42 ? 0.78 - (0.78 - 0.645) * Math.pow(tx / 0.42, 0.7) : tx < 0.7 ? 0.645 + (tx - 0.56) * (tx - 0.56) * 1.5 : 0.68 + (tx - 0.7) * 0.27; G.ART.skull(c, tx * W, ty * H + W * 0.012 + rnd() * W * 0.02, W * (0.018 + rnd() * 0.014), 0.3 + rnd() * 0.18); }
  G.ART.skulls(c, W, H, H * 0.69, rnd, { n: 150, size: 0.042, v: 0.36, fade: 0.5 });
  var cz = G.ART.hooded(c, W * 0.55, H * 0.655, H * 0.34, rnd, { wind: 1, staff: 'staff', censer: true, reach: 0.42, rim: 0.6 });
  if (cz) G.ART.smoke(c, cz.x, cz.y, H * 0.26, rnd, 0.7, sc * 1.5, 0.55);
  for (i = 0; i < 9; i++) G.ART.crow(c, W * (0.15 + rnd() * 0.7), H * (0.36 + rnd() * 0.18), W * (0.012 + rnd() * 0.012), G.ART.v(0.02));
  G.ART.vignette(c, W, H, 0.55);
  G.ART.print(c, W, H, G.ART.themeInk(), { seed: 5, period: Math.max(2.4, W / 210) });
};
// ---- enemy portraits: a black silhouette before an inked halo
G.ART.enemy = function (cv, look, hurt) {
  var c = G.ART.ctx(cv), W = cv.width, H = cv.height, rnd = G.makeRng(String(look).length * 77 + 5), s = H, V = G.ART.v;
  G.ART.base(c, W, H, 0.12, 0.1, 0.05, 0); var g = c.createRadialGradient(W / 2, H * 0.4, 2, W / 2, H * 0.4, W * 0.62); g.addColorStop(0, V(hurt ? 0.95 : 0.78, 0)); g.addColorStop(0.55, V(0.4, 0)); g.addColorStop(1, V(0.06, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = V(0.95, 0, 0.6); c.lineWidth = 1; for (var k = 0; k < 18; k++) { var a = k / 18 * 6.283; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * W * 0.3, H * 0.4 + Math.sin(a) * W * 0.3); c.lineTo(W / 2 + Math.cos(a) * W * 0.55, H * 0.4 + Math.sin(a) * W * 0.55); c.stroke(); }
  var ink = V(0); c.fillStyle = ink;
  var body = function (w, h, hood) { c.fillStyle = ink; c.beginPath(); c.moveTo(W / 2 - w, H); c.quadraticCurveTo(W / 2 - w * 0.9, H * 0.55, W / 2, H * 0.5); c.quadraticCurveTo(W / 2 + w * 0.9, H * 0.55, W / 2 + w, H); c.fill(); c.beginPath(); if (hood) { c.moveTo(W / 2 - s * 0.17, H * 0.58); c.quadraticCurveTo(W / 2 - s * 0.14, H * 0.12, W / 2, H * 0.1); c.quadraticCurveTo(W / 2 + s * 0.14, H * 0.12, W / 2 + s * 0.17, H * 0.58); c.fill(); } else { c.arc(W / 2, H * 0.36, s * h, 0, 7); c.fill(); } };
  var eyes = function (v, y, sel) { c.fillStyle = V(v, sel || 0); c.fillRect(W / 2 - s * 0.075, H * (y || 0.36), s * 0.045, s * 0.03); c.fillRect(W / 2 + s * 0.03, H * (y || 0.36), s * 0.045, s * 0.03); c.fillStyle = ink; };
  var blade = function (x, y0, len) { c.fillStyle = V(0.7, 1); c.fillRect(x, y0, Math.max(1.5, s * 0.02), len); c.fillStyle = ink; };
  switch (look) {
    case 'zombie': body(s * 0.32, 0.13); c.fillRect(W * 0.12, H * 0.62, s * 0.3, s * 0.06); eyes(0.9, 0.35, 1); break;
    case 'ghoul': c.beginPath(); c.ellipse(W / 2, H * 0.75, s * 0.32, s * 0.25, 0, 0, 7); c.fill(); c.beginPath(); c.arc(W / 2, H * 0.45, s * 0.14, 0, 7); c.fill(); for (var i = 0; i < 4; i++) c.fillRect(W * 0.18 + i * 5, H * 0.8, 2, s * 0.15); eyes(1, 0.43); break;
    case 'skeleton': G.ART.skull(c, W / 2, H * 0.3, s * 0.15, 0.75, 1); c.strokeStyle = V(0.72, 1); c.lineWidth = 2; for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(W / 2 - s * 0.15, H * (0.54 + i * 0.07)); c.quadraticCurveTo(W / 2, H * (0.5 + i * 0.07), W / 2 + s * 0.15, H * (0.54 + i * 0.07)); c.stroke(); } c.beginPath(); c.moveTo(W / 2, H * 0.43); c.lineTo(W / 2, H); c.stroke(); break;
    case 'cultist': case 'fanatic': body(s * 0.36, 0, true); c.fillStyle = V(0); c.beginPath(); c.ellipse(W / 2, H * 0.36, s * 0.08, s * 0.1, 0, 0, 7); c.fill(); eyes(look === 'fanatic' ? 1 : 0.85, 0.35, look === 'fanatic' ? 0 : 1); c.strokeStyle = V(0.7, 1); c.lineWidth = 2; c.beginPath(); c.arc(W * 0.78, H * 0.45, s * 0.12, -1.2, 1.2); c.stroke(); break;
    case 'bandit': case 'captain': case 'thug': body(s * 0.36, 0.13); c.fillStyle = V(0.5, 0); c.fillRect(W / 2 - s * 0.12, H * 0.33, s * 0.24, s * 0.05); blade(W * 0.78, H * 0.3, s * 0.5); if (look === 'captain') { c.fillRect(W / 2 - s * 0.18, H * 0.2, s * 0.36, s * 0.05); } break;
    case 'guard': case 'veteran': case 'knight': body(s * 0.36, 0.12); c.fillStyle = V(0.45, 1); c.beginPath(); c.arc(W / 2, H * 0.34, s * 0.14, Math.PI, 0); c.fill(); c.fillRect(W / 2 - s * 0.14, H * 0.34, s * 0.28, s * 0.08); c.fillStyle = V(0); c.fillRect(W / 2 - s * 0.1, H * 0.37, s * 0.2, s * 0.02); if (look === 'knight') { c.strokeStyle = V(0.9, 0); c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2, H * 0.6); c.lineTo(W / 2, H * 0.9); c.moveTo(W / 2 - s * 0.1, H * 0.7); c.lineTo(W / 2 + s * 0.1, H * 0.7); c.stroke(); } blade(W * 0.8, H * 0.1, s * 0.9); break;
    case 'wolf': c.beginPath(); c.moveTo(W * 0.1, H * 0.9); c.lineTo(W * 0.3, H * 0.4); c.lineTo(W * 0.38, H * 0.25); c.lineTo(W * 0.45, H * 0.38); c.lineTo(W * 0.62, H * 0.3); c.lineTo(W * 0.75, H * 0.45); c.lineTo(W * 0.9, H * 0.9); c.fill(); eyes(1, 0.42, 1); break;
    case 'rat': case 'rats': for (i = 0; i < (look === 'rats' ? 6 : 1); i++) { var rx = look === 'rats' ? W * (0.15 + rnd() * 0.7) : W / 2, ry = look === 'rats' ? H * (0.5 + rnd() * 0.4) : H * 0.65, rs = look === 'rats' ? 0.4 : 1; c.fillStyle = ink; c.beginPath(); c.ellipse(rx, ry, s * 0.2 * rs, s * 0.12 * rs, 0, 0, 7); c.fill(); c.beginPath(); c.arc(rx + s * 0.18 * rs, ry - s * 0.05 * rs, s * 0.07 * rs, 0, 7); c.fill(); c.fillStyle = V(1, 0); c.fillRect(rx + s * 0.2 * rs, ry - s * 0.07 * rs, 2, 2); } break;
    case 'wight': body(s * 0.36, 0.12); c.fillStyle = V(0.8, 1); c.beginPath(); c.moveTo(W / 2 - s * 0.14, H * 0.24); for (i = 0; i < 5; i++) { c.lineTo(W / 2 - s * 0.14 + i * s * 0.07, H * (i % 2 ? 0.16 : 0.24)); } c.fill(); eyes(1, 0.36, 1); break;
    case 'shadow': c.globalAlpha = 0.85; body(s * 0.3, 0.13); c.globalAlpha = 1; eyes(1, 0.36, 1); break;
    case 'flagellant': body(s * 0.36, 0, true); c.strokeStyle = V(0.85, 0); c.lineWidth = 1.5; for (i = 0; i < 5; i++) { c.beginPath(); c.moveTo(W * 0.32, H * (0.6 + i * 0.07)); c.lineTo(W * 0.68, H * (0.56 + i * 0.07)); c.stroke(); } break;
    case 'ogre': body(s * 0.46, 0.17); eyes(1, 0.34); c.strokeStyle = V(0.6, 1); c.lineWidth = 3; c.beginPath(); c.arc(W * 0.82, H * 0.4, s * 0.08, 0, 4); c.stroke(); break;
    case 'boss': body(s * 0.42, 0, true); c.strokeStyle = V(0.9, 1); c.lineWidth = 2; c.beginPath(); c.arc(W / 2, H * 0.2, s * 0.12, 0, 7); c.stroke(); c.fillStyle = V(0); c.beginPath(); c.ellipse(W / 2, H * 0.36, s * 0.08, s * 0.1, 0, 0, 7); c.fill(); c.fillStyle = V(0.6, 0); c.beginPath(); c.moveTo(W * 0.42, H * 0.72); c.lineTo(W * 0.58, H * 0.72); c.lineTo(W * 0.55, H * 0.85); c.lineTo(W * 0.45, H * 0.85); c.fill(); eyes(1, 0.35); break;
    default: body(s * 0.34, 0.13); eyes(1, 0.36);
  }
  if (hurt) { c.strokeStyle = V(1, 0); c.lineWidth = Math.max(1.5, s * 0.025); c.beginPath(); c.moveTo(W * 0.2, H * 0.15); c.lineTo(W * 0.62, H * 0.7); c.moveTo(W * 0.35, H * 0.12); c.lineTo(W * 0.75, H * 0.62); c.stroke(); }
  G.ART.print(c, W, H, G.ART.themeInk(), { seed: 3, period: 2, hard: 0.55 });
};
