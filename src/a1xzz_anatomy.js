// a1xzz_anatomy: v0.6.3 the body under the clothes on pixel portraits. The forms are lit like the cloth itself: G.AP.bodyField gives a value
// offset (in palette steps) that the cloth shader adds to its own light, so the folds and the texture follow the body; a small pass after the
// clothes (G.AP.pxBuild) adds the neck details. Proportions follow the figure: chin at cy, shoulders at sy = cy + 11, the belt (waist) near y 92,
// the elbow at the waist. Women: the bust (apex about 17 px below the shoulder line) and the waist at the belt. Men: the chest muscles and a faint
// sternum, the Adam's apple, neck tendons. Bare arms (smith, sleeveless leather): biceps, the elbow, the forearm.
// Clothes always stay on; adults only (the age clamp is 18+). The look field «Фигура» (soft / mid / bold) turns it down or up.
G.AP.FIELDS.splice(G.AP.FIELDS.findIndex(function (f) { return f.k === 'body'; }) + 1, 0,
  { k: 'figure', grp: 'base', name: 'Фигура', opts: [['soft', 'сглаженная'], ['mid', 'обычная'], ['bold', 'рельефная']] });
G.AP.DEF.figure = 'mid';
// a short phrase for the master (only when it is not the plain default)
G.AP.FIGSAY = function (a, g) {
  var f = a.figure, lean = a.body === 'thin' || a.body === 'lean';
  if (f === 'bold') return g === 'f' ? 'женственная фигура с выразительными формами' : g === 'm' ? (lean ? 'жилистый, с рельефными мышцами' : 'широкая грудь, рельефные мышцы') : 'рельефная фигура';
  if (f === 'soft') return g === 'f' ? 'изящная, неброская фигура' : g === 'm' ? 'мягкий силуэт без рельефа' : 'сглаженная фигура';
  return '';
};
G.AP.WAIST_Y = 92; // the belt line the outfits draw
// a rounded form lit from the upper left and the front (light as on the cloth): value offset inside, a soft shadow cast below it.
// flat < 1 flattens the form (chest muscles); the top half never darkens (the form rises gently from the chest).
G.AP.formV = function (x, y, cx, cy, rx, ry, A, flat, under) {
  var u = (x + 0.5 - cx) / rx, w = (y + 0.5 - cy) / ry, r2 = u * u + w * w, v = 0;
  if (r2 < 1) { var h = Math.sqrt(1 - r2), n = [u * flat, w * flat, h], l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), lam = (-0.3 * n[0] - 0.55 * n[1] + 0.78 * n[2]) / l; v = (lam - 0.42) * A * 2; if (v > 0) v = Math.min(0.55 * A, v * 0.6); if (w < 0 && v < 0) v *= 0.25; }
  else if (under && w > 0) { var r = Math.sqrt(r2); if (r < 1 + under) v = -A * 0.85 * (1 + under - r) / under * Math.min(1, w * 1.6) * Math.max(0, 1 - u * u * 0.7); }
  return v;
};
G.AP.bodyField = function (K) {
  var a = K.a, fem = K.fem, male = !K.fem && !K.neu, sy = K.sy, cr = K.crease, age = K.age || 28, body = a.body || 'avg', fig = (({ soft: 0.55, bold: 1.4 })[a.figure] || 1) * (1 + 0.2 * ((a.fine && a.fine.relief) || 0));
  var mat = K.mat, kind = K.kind || '', WY = G.AP.WAIST_Y, F = G.AP.formV, feat = [];
  var km = ({ plate: 0.55, chain: 0.6, leather: 0.85, rough: 0.8, cloth: kind ? 0.85 : 0.7, fine: 1, knit: 0.95 })[mat] || 0.9;
  var mu = (({ thin: 0.3, lean: 0.5, avg: 0.6, strong: 0.85, muscular: 1.1, full: 0.45 })[body] || 0.6) * fig;
  var parts = [];
  if (fem) {
    var s = (({ thin: 0.55, lean: 0.7, avg: 0.85, strong: 0.85, muscular: 0.75, full: 1.15 })[body] || 0.85) * fig * (K.drag ? 0.6 : 1); s = Math.max(0.4, Math.min(1.5, s));
    var bx = cr * 0.45, rx = 4.8 + 2.4 * s, ry = 4 + 2 * s, by = sy + 15 + Math.round(s * 1.5) + (age >= 55 ? 1 : 0), A = km * (0.8 + 0.5 * s);
    parts.push(function (x, y, dx) { return F(x, y, 40 + (dx < 0 ? -bx : bx), by, rx, ry, A, 1, 0.45) + (Math.abs(dx) < 1.2 && y > by - ry * 0.4 && y < by + ry * 0.8 ? -0.5 * A : 0); });
    var wIn = (({ thin: 1.2, lean: 1.5, avg: 1.5, strong: 1.2, muscular: 1, full: 0.7 })[body] || 1.3) * Math.min(1.25, fig);
    parts.push(function (x, y, dx) { if (y < WY - 10) return 0; var t = (y - WY) / 4.5, xw = cr - wIn * Math.exp(-t * t / 2), ad = Math.abs(dx); return ad < cr - 0.3 && ad > xw - 0.3 ? -1.3 * km : ad > xw - 1.6 && ad <= xw - 0.3 ? -0.4 * km : 0; });
    feat.push('bust', 'waist');
  }
  if (male || (K.neu && mu > 0.8)) {
    var m = Math.max(0.3, Math.min(1.5, mu * (K.neu ? 0.6 : 1))), pbx = cr * 0.42, prx = 7 + 1.8 * m, pry = 4.4 + 1.2 * m, pby = sy + 9 + (age >= 60 || body === 'full' ? 2 : 0), Ap = km * (0.45 + 0.6 * m);
    parts.push(function (x, y, dx) {
      var cx = 40 + (dx < 0 ? -pbx : pbx), v = F(x, y, cx, pby, prx, pry, Ap, 0.75, 0.3), u = (x + 0.5 - cx) / prx, w = (y + 0.5 - pby) / pry, r = Math.sqrt(u * u + w * w);
      if (w > 0.35 && r > 0.85 && r < 1.05 && u * (dx < 0 ? -1 : 1) < 0.75) v -= 0.45 * Ap; // the lower edge of the muscle
      if (Math.abs(dx) < 0.8 && w > -0.9 && w < 1) v -= 0.5 * Ap; // sternum
      return v;
    });
    feat.push('pecs');
  }
  var cloth = function (x, y, dx) { var v = 0; for (var i = 0; i < parts.length; i++) v += parts[i](x, y, dx); return v; };
  // the open neckline: men show the top of the chest muscles and the sternum; women's necklines stay as they are
  var skin = function (x, y, dx) { return male ? cloth(x, y, dx) * 0.7 : 0; };
  // bare arms: upper arm from the shoulder to the elbow at the waist, then the forearm
  var ak = Math.max(0.35, mu) * (fem ? 0.5 : 0.7);
  var arm = function (x, y, dx) {
    var ad = Math.abs(dx), w = K.twAt(y), aw = (w - cr - 1) / 2; if (aw <= 0.5) return 0; var s4 = dx < 0 ? -1 : 1, acx = 40 + s4 * (cr + 1 + aw);
    var v = F(x, y, acx - s4 * aw * 0.15, sy + 15, aw * 1.1, 8.5, ak * 1.1, 1, 0) - 0.9 * ak * Math.exp(-Math.pow(y - WY + 1, 2) / 2.5);
    if (y > WY + 1) v += F(x, y, acx, WY + 8, aw * 1.05, 5.5, ak * 0.8, 1, 0);
    return v;
  };
  if (kind === 'smith' || kind === 'bandit') feat.push('arms');
  return { cloth: cloth, skin: skin, arm: arm, feat: feat };
};
// after the clothes: the neck (the Adam's apple and tendons where the neck is bare) and the feature markers
G.AP.pxBuild = function (K) {
  var a = K.a, fem = K.fem, male = !K.fem && !K.neu, cy = K.cy, nw = K.nw, age = K.age || 28, body = a.body || 'avg', skin = K.isSkin;
  var mu = (({ thin: 0.3, lean: 0.5, avg: 0.6, strong: 0.85, muscular: 1.1, full: 0.45 })[body] || 0.6) * (({ soft: 0.55, bold: 1.4 })[a.figure] || 1) * (1 + 0.2 * ((a.fine && a.fine.relief) || 0));
  var out = K.BF ? K.BF.feat.slice() : [];
  if (K.neckT !== 'high' && K.neckT !== 'gorget' && !K.drag) {
    if (male) { var ya = cy + 3; if (skin(39, ya) && skin(40, ya) && skin(39, ya + 2)) { K.shift(39, ya, 0.9); K.shift(40, ya, 0.6); K.shift(39, ya + 1, -0.9); K.shift(40, ya + 1, -1.1); out.push('adam'); } }
    if ((male && (mu > 0.75 || body === 'thin' || age >= 50)) || (fem && (body === 'thin' || age >= 60))) {
      [-1, 1].forEach(function (s3) { for (var k = 1; k <= 5; k++) { var xx = Math.round(39.5 + s3 * (nw - 1.4 - k * (nw - 2.4) / 5)), yy = cy - 1 + k; if (skin(xx, yy)) K.shift(xx, yy, -0.6); } });
      out.push('tendons');
    }
  }
  out.forEach(function (f) { K.feat.push(f); });
};
