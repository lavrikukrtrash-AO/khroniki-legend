// a1xzz_dragon: v0.6.2.2 dragonborn head for the pixel portrait (scales coloured by draconic ancestry).
// Front view: broad scaled skull, a crest of overlapping scutes up the brow, swept-back horns, jaw frills, a long snout with nostrils, slit pupils.
G.AP.SCALE = { black: '#2e2b33', blue: '#3b5fa8', brass: '#b8903e', bronze: '#8c6a2e', copper: '#b4643c', gold: '#d6a83e', green: '#3f7c48', red: '#a8352c', silver: '#b9bec8', white: '#e4e8ee' };
G.AP.pxDragon = function (K) {
  var P = K.P, L = K.L, SK = K.SK, ty = K.ty, ey = K.ey, ny = K.ny, my = K.my, cy = K.cy, hwAt = K.hwAt, M = K.M, HN = K.ramp('#cfc3a6', 0.35, 7, 0.6);
  // swept-back horns: thick at the root above the temples, curving up and outward
  [0, 1].forEach(function (s) {
    [[0, 0], [-1, -1], [-1, -2], [-2, -3], [-3, -4], [-3, -5], [-4, -6], [-5, -7], [-6, -8], [-7, -8], [-8, -9]].forEach(function (p, i) {
      var th = i < 3 ? 4 : i < 6 ? 3 : i < 9 ? 2 : 1, x0 = Math.round(40 - K.crW + 5) + p[0], y0 = ty + 4 + p[1];
      for (var t = 0; t < th; t++) { var xx = s ? M(x0 + t) : x0 + t; P(xx, y0, HN[Math.max(0, Math.min(6, Math.round(4 + (t === 0 ? 1.2 : t === th - 1 ? -1.6 : 0) - i * 0.12 - s * 0.6 + (i % 3 === 2 ? -1 : 0))))]); }
    });
  });
  // jaw frills: membrane fins fanning out from the cheeks
  [0, 1].forEach(function (s) { for (var k = 0; k < 4; k++) { var y = ey + 1 + k * 4, x = Math.round(40 - hwAt(y)), len = 5 - Math.abs(k - 1); for (var t = 1; t <= len; t++) { var xx = s ? M(x - t) : x - t, yy = y + Math.round(t * 0.6); P(xx, yy, L(SK, 2.6 - t * 0.25 - s * 0.4, xx, yy, 0)); P(xx, yy + 1, L(SK, 1.2, xx, yy, 0)); if (t < len - 1) P(xx, yy + 2, SK[0]); } } });
  // skull: diamond scale lattice, light from the left
  for (var y = ty; y <= cy; y++) {
    var w = hwAt(y);
    for (var x = 0; x < 80; x++) {
      var dx = x + 0.5 - 40, ad = Math.abs(dx); if (ad >= w) continue; var nd = dx / w;
      var v = 3.6 - nd * 1 - Math.max(0, Math.abs(nd) - 0.62) * 3.2;
      if (((x + y) & 3) === 0 || ((x - y) & 3) === 0) v -= 0.55;
      if (y > my) v -= 0.8; // lower jaw in shadow
      // the snout: a raised, lighter muzzle plate down the middle of the face
      if (ad < 5.5 - (y > ny ? (y - ny) * 0.3 : 0) && y > ey + 1 && y < my) v += 0.9 - ad * 0.12;
      P(x, y, L(SK, v, x, y, 0.3));
    }
  }
  for (var x0 = 35; x0 <= 44; x0++) P(x0, my + 1, SK[1]); // snout lip shadow
  // crest of overlapping scutes up the brow to the crown
  for (var y2 = ty - 3; y2 < ey - 2; y2++) { var on = (y2 - ty + 3) % 3; P(39, y2, on === 0 ? SK[1] : SK[on === 1 ? 6 : 5]); P(40, y2, on === 0 ? SK[0] : SK[on === 1 ? 5 : 4]); if (on === 1 && y2 > ty) { P(38, y2, SK[2]); P(41, y2, SK[1]); } }
  // heavy brow ridges angled down to the snout; deep-set slit-pupil eyes that glow
  [0, 1].forEach(function (s) { var X = function (x) { return s ? M(x) : x; }, R = s ? K.ER2 : K.ER;
    for (var x3 = 31; x3 <= 37; x3++) { var yb = ey - 3 + (x3 > 34 ? 1 : 0) + (x3 > 36 ? 1 : 0); P(X(x3), yb, SK[s ? 4 : 6]); P(X(x3), yb + 1, SK[0]); }
    if (s && K.acc.eyepatch) { for (var x4 = 32; x4 <= 37; x4++) P(X(x4), ey, 0x0e0b10); return; }
    P(X(32), ey, SK[1]); P(X(33), ey, R[4]); P(X(34), ey, R[6]); P(X(35), ey, R[0]); P(X(36), ey, R[5]); P(X(37), ey, SK[1]); P(X(34), ey + 1, SK[1]); P(X(35), ey + 1, SK[1]); });
  // nostrils at the end of the snout, a long mouth line curling up at the ends
  P(37, ny - 1, SK[0]); P(38, ny - 1, SK[1]); P(42, ny - 1, SK[0]); P(41, ny - 1, SK[1]); P(38, ny - 2, SK[6]); P(41, ny - 2, SK[5]);
  for (var x5 = 32; x5 <= 47; x5++) P(x5, my + (x5 < 34 || x5 > 45 ? -1 : 0), SK[0]);
  K.feat.push('dragon');
};
