// b1_dice: animated d20 overlay
G.DICE = {};
G.DICE.col = function () { return G.AP.ink().acc === '#8550d2' ? '#4a2780' : '#6e0f16'; };
G.DICE.drawD20 = function (c, W, H, ang, scale, num, col, glow) {
  c.clearRect(0, 0, W, H); var cx = W / 2, cy = H / 2, R = W * 0.36 * scale, K = G.AP.ink(), rd = G.makeRng(77);
  c.fillStyle = K.hi; for (var d = 0; d < 260; d++) { var e = -Math.log(1 - rd() * 0.99) * 0.28, rr = W * 0.36 * (1.08 + e), aa = rd() * 6.283; c.globalAlpha = Math.max(0.15, 0.85 - e); c.fillRect(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, 1.6, 1.6); } c.globalAlpha = 1; // v0.6.2: stippled corona
  if (glow) { var g = c.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 1.5); g.addColorStop(0, glow); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  var pts = []; for (var i = 0; i < 6; i++) { var a = ang + i * Math.PI / 3 - Math.PI / 2; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
  var inner = []; for (i = 0; i < 3; i++) { var a2 = ang + i * 2 * Math.PI / 3 - Math.PI / 2; inner.push([cx + Math.cos(a2) * R * 0.52, cy + Math.sin(a2) * R * 0.52]); }
  c.fillStyle = col || G.DICE.col(); c.beginPath(); pts.forEach(function (p, k) { k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill();
  var shade = ['rgba(0,0,0,.25)', 'rgba(0,0,0,.4)', 'rgba(255,255,255,.08)', 'rgba(0,0,0,.15)', 'rgba(0,0,0,.35)', 'rgba(255,255,255,.12)'];
  for (i = 0; i < 6; i++) { var p1 = pts[i], p2 = pts[(i + 1) % 6], q = inner[Math.floor(((i + 1) % 6) / 2) % 3]; c.fillStyle = shade[i]; c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.lineTo(q[0], q[1]); c.closePath(); c.fill(); if (i % 3 !== 2) { c.save(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.2; for (var hx = -W; hx < W; hx += 6) { c.beginPath(); c.moveTo(cx + hx, cy - R); c.lineTo(cx + hx + R, cy + R); c.stroke(); } c.restore(); } } // engraved hatching on the shaded faces
  c.strokeStyle = '#e3dbcc'; c.lineWidth = 3; c.beginPath(); pts.forEach(function (p, k) { k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.moveTo(inner[0][0], inner[0][1]); c.lineTo(inner[1][0], inner[1][1]); c.lineTo(inner[2][0], inner[2][1]); c.closePath(); c.stroke();
  for (i = 0; i < 6; i++) { var qq = inner[Math.floor(((i + 1) % 6) / 2) % 3]; c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(qq[0], qq[1]); c.stroke(); }
  c.fillStyle = '#efece6'; c.font = 'bold ' + Math.round(R * 0.42) + "px 'DQTitle',Georgia,serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(num), cx, cy + R * 0.04);
};
G.DICE.show = function (roll, opts) {
  opts = opts || {};
  return new Promise(function (resolve) {
    var ov = document.getElementById('dice'), cv = ov.querySelector('canvas'), c = cv.getContext('2d'), lbl = ov.querySelector('.lbl'), res = ov.querySelector('.res');
    lbl.textContent = roll.label || 'Бросок'; res.innerHTML = ''; ov.style.display = 'flex';
    var t0 = performance.now(), dur = opts.fast ? 450 : 1150, done = false, settled = false;
    if (G.AUD) G.AUD.dice();
    var finish = function () { if (done) return; done = true; ov.style.display = 'none'; ov.onclick = null; resolve(); };
    var settle = function () {
      settled = true; var nat = roll.die, ok = roll.success;
      G.DICE.drawD20(c, cv.width, cv.height, 0, 1, nat, nat === 20 ? G.AP.ink().acc : nat === 1 ? '#151218' : G.DICE.col(), ok ? 'rgba(227,219,204,.28)' : 'rgba(220,40,52,.38)');
      var adv = roll.dice && roll.dice.length > 1 ? '<div style="font-size:.75em;opacity:.8">' + (roll.adv > 0 ? 'Преимущество' : 'Помеха') + ': ' + roll.dice.join(' и ') + '</div>' : '';
      var dcTxt = roll.kind === 'attack' ? 'КД' : 'СЛ';
      res.innerHTML = adv + roll.die + ' ' + G.sgn(roll.mod) + ' = <b>' + roll.total + '</b> против ' + dcTxt + ' ' + roll.dc + '<br><b class="' + (ok ? 'ok' : 'no') + '">' + (roll.crit || roll.nat20 ? 'КРИТИЧЕСКИЙ УСПЕХ' : roll.nat1 ? 'КРИТИЧЕСКИЙ ПРОВАЛ' : ok ? 'УСПЕХ' : 'ПРОВАЛ') + '</b>';
      setTimeout(finish, opts.fast ? 700 : 1500);
    };
    ov.onclick = function () { if (!settled) { settle(); } else finish(); };
    var frame = function (now) { if (settled || done) return; var t = (now - t0) / dur; if (t >= 1) { settle(); return; }
      var e = 1 - Math.pow(1 - t, 3); G.DICE.drawD20(c, cv.width, cv.height, (1 - e) * 9, 0.6 + 0.4 * e + Math.sin(t * 20) * 0.04 * (1 - t), 1 + Math.floor(Math.random() * 20), G.DICE.col()); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  });
};
