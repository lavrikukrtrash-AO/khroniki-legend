// a1xzz_dragon: v0.6.0 dragonborn head overlay for the portrait (scales coloured by draconic ancestry)
G.AP.SCALE = { black: '#2e2b33', blue: '#3b5fa8', brass: '#b8903e', bronze: '#8c6a2e', copper: '#b4643c', gold: '#d6a83e', green: '#3f7c48', red: '#a8352c', silver: '#b9bec8', white: '#e4e8ee' };
G.AP.dragonHead = function (X, c) {
  var n = function (v) { return Math.round(v * 10) / 10; }, cx = X.cx, cy = X.cy, fw = X.fw, top = X.top, sk = X.skin, P = X.P;
  var sh = function (hex, k) { var h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join(''); var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); var f = function (v) { v = k < 0 ? v * (1 + k) : v + (255 - v) * k; return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }; return '#' + f(r) + f(g) + f(b); };
  var dk = sh(sk, -0.35), dk2 = sh(sk, -0.55), lt = sh(sk, 0.25), mem = sh(sk, 0.12), S = [];
  // v0.6.1: draconic, not devilish — no goat horns, no fangs. Frills behind the cheeks, a crest of scutes along the skull, a long scaled snout.
  [-1, 1].forEach(function (s) { var bx = cx + s * fw * 0.92, by = cy - 2, d = 'M' + n(bx) + ' ' + n(by - 14);
    var tips = [[s * (fw + 10), -30], [s * (fw + 19), -14], [s * (fw + 22), 3], [s * (fw + 18), 20], [s * (fw + 9), 34]];
    tips.forEach(function (t, i) { var tx = cx + t[0], ty = cy + t[1]; if (i === 0) d += ' L' + n(tx) + ' ' + n(ty); else { var px = cx + tips[i - 1][0], py = cy + tips[i - 1][1]; d += ' Q' + n((px + tx) / 2 - s * 5) + ' ' + n((py + ty) / 2) + ' ' + n(tx) + ' ' + n(ty); } });
    d += ' L' + n(cx + s * fw * 0.78) + ' ' + n(cy + 30) + ' Z';
    S.push('<path d="' + d + '" fill="' + dk + '" stroke="' + dk2 + '" stroke-width="1" opacity=".92"/>');
    tips.forEach(function (t) { S.push('<path d="M' + n(bx - s * 2) + ' ' + n(cy + 6) + ' L' + n(cx + t[0]) + ' ' + n(cy + t[1]) + '" stroke="' + lt + '" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>'); }); });
  // crest of overlapping scutes from the brow over the skull
  for (var i = 0; i < 6; i++) { var y = cy - 20 - i * ((cy - 20 - (top - 6)) / 5), rw = 6.5 - i * 0.55, rh = 4.6 - i * 0.3; S.push('<ellipse cx="' + cx + '" cy="' + n(y) + '" rx="' + n(rw) + '" ry="' + n(rh) + '" fill="' + dk + '" stroke="' + dk2 + '" stroke-width=".7"/><path d="M' + n(cx - rw * 0.6) + ' ' + n(y - 1) + ' Q' + cx + ' ' + n(y - rh) + ' ' + n(cx + rw * 0.6) + ' ' + n(y - 1) + '" stroke="' + lt + '" stroke-width=".8" fill="none" opacity=".7"/>'); }
  // heavy brow ridges
  [-1, 1].forEach(function (s) { S.push('<path d="M' + n(cx + s * 4) + ' ' + n(cy - 11) + ' Q' + n(cx + s * fw * 0.45) + ' ' + n(cy - 18) + ' ' + n(cx + s * fw * 0.82) + ' ' + n(cy - 10) + '" stroke="' + dk2 + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>'); });
  // scale texture: rows of small arcs over forehead and cheeks
  var sc = []; for (var ry = -32; ry <= 26; ry += 6) for (var rx = -0.85; rx <= 0.86; rx += 0.17) { var x = cx + (rx + ((ry / 6) % 2 ? 0.085 : 0)) * fw, yy = cy + ry; if (Math.abs(ry + 2) < 7 && Math.abs(rx) < 0.75) continue; if (ry > 4 && Math.abs(rx) < 0.55) continue; if (Math.abs(rx) * fw > fw * (ry < -20 ? 0.7 : 0.9)) continue; sc.push('M' + n(x - 2.6) + ' ' + n(yy) + ' q2.6 3 5.2 0'); }
  S.push('<path d="' + sc.join(' ') + '" stroke="' + dk + '" stroke-width=".8" fill="none" opacity=".6"/>');
  // long snout: muzzle, nasal ridge, nostril slits near the tip, closed lipless mouth (no fangs)
  S.push('<path d="M' + n(cx - fw * 0.42) + ' ' + n(cy + 4) + ' C' + n(cx - fw * 0.62) + ' ' + n(cy + 26) + ' ' + n(cx - fw * 0.5) + ' ' + n(cy + 46) + ' ' + cx + ' ' + n(cy + 50) + ' C' + n(cx + fw * 0.5) + ' ' + n(cy + 46) + ' ' + n(cx + fw * 0.62) + ' ' + n(cy + 26) + ' ' + n(cx + fw * 0.42) + ' ' + n(cy + 4) + ' C' + n(cx + fw * 0.2) + ' ' + n(cy - 2) + ' ' + n(cx - fw * 0.2) + ' ' + n(cy - 2) + ' ' + n(cx - fw * 0.42) + ' ' + n(cy + 4) + ' Z" fill="' + sk + '" stroke="' + dk + '" stroke-width="1.1"/>');
  S.push('<path d="M' + cx + ' ' + n(cy - 6) + ' L' + cx + ' ' + n(cy + 30) + '" stroke="' + lt + '" stroke-width="3" opacity=".45" stroke-linecap="round"/>');
  var ms = []; [[-0.28, 12], [0, 10], [0.28, 12], [-0.36, 20], [-0.12, 19], [0.12, 19], [0.36, 20], [-0.3, 28], [0.3, 28]].forEach(function (p) { var x = cx + p[0] * fw, yy = cy + p[1]; ms.push('M' + n(x - 3) + ' ' + n(yy) + ' q3 3.4 6 0'); });
  S.push('<path d="' + ms.join(' ') + '" stroke="' + dk + '" stroke-width=".9" fill="none" opacity=".7"/>');
  S.push('<path d="M' + n(cx - 7) + ' ' + n(cy + 36) + ' q2.4 -2.6 4.6 -0.6 M' + n(cx + 7) + ' ' + n(cy + 36) + ' q-2.4 -2.6 -4.6 -0.6" stroke="' + dk2 + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>');
  S.push('<path d="M' + n(cx - fw * 0.5) + ' ' + n(cy + 38) + ' Q' + n(cx - fw * 0.2) + ' ' + n(cy + 44) + ' ' + cx + ' ' + n(cy + 44.5) + ' Q' + n(cx + fw * 0.2) + ' ' + n(cy + 44) + ' ' + n(cx + fw * 0.5) + ' ' + n(cy + 38) + '" stroke="' + dk2 + '" stroke-width="1.4" fill="none"/>');
  // chin barbels (small scaled lappets) instead of a human chin
  [-1, 1].forEach(function (s) { S.push('<path d="M' + n(cx + s * 4) + ' ' + n(cy + 49) + ' q' + (s * 3) + ' 6 ' + (s * 1) + ' 10 q' + (s * -2) + ' -4 ' + (s * -4) + ' -9 Z" fill="' + dk + '" stroke="' + dk2 + '" stroke-width=".6"/>'); });
  return '<g id="' + P + 'dh" class="dragon-head">' + S.join('') + '</g>';
};

// gnome: round bulbous nose tip and rosy cheeks (drawn over the base face)
G.AP.gnomeFace = function (X, c) { var n = function (v) { return Math.round(v * 10) / 10; }, cx = X.cx, cy = X.cy, fw = X.fw;
  return '<ellipse cx="' + n(cx - fw * 0.48) + '" cy="' + n(cy + 16) + '" rx="7" ry="4.5" fill="#d0565a" opacity=".22"/><ellipse cx="' + n(cx + fw * 0.48) + '" cy="' + n(cy + 16) + '" rx="7" ry="4.5" fill="#d0565a" opacity=".22"/>' +
    '<ellipse cx="' + cx + '" cy="' + n(cy + 17) + '" rx="6.2" ry="5" fill="' + X.skin + '" stroke="rgba(80,40,30,.45)" stroke-width=".8"/><ellipse cx="' + n(cx - 1.6) + '" cy="' + n(cy + 15.4) + '" rx="2" ry="1.3" fill="#fff" opacity=".35"/>'; };
