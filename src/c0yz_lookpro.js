// c0yz_lookpro (v0.9.10): the player's own colours and the fine sliders in the look editor (creation and the sheet).
// «🎨 свой» in the hair, eye, skin and clothes rows and the «Цвета» section open a pixel colour picker: a palette, hue / saturation /
// brightness sliders and a hex code, with the word the master will read. «Точная настройка» nudges the face and the body by pixels.
G.LK.COLSLOT = { hairColor: 'hair', eyes: 'eye', skin: 'skin', clothCol: 'cloth' };
G.LK.css = function () {
  if (typeof document === 'undefined' || !document.head || document.getElementById('lkprocss')) return;
  var c = document.createElement('style'); c.id = 'lkprocss';
  c.textContent = '.lkcsw{display:inline-block;flex:0 0 auto;width:26px;height:26px;border:2px solid #000;box-shadow:0 0 0 1px rgba(232,221,204,.45)}' +
    '.lkcsw.dflt{box-shadow:0 0 0 1px rgba(232,221,204,.2);opacity:.75}' +
    '.lkcp{margin:4px 0 12px;padding:10px;border:2px solid #000;background:#100d13;box-shadow:inset 2px 2px 0 #2e2836,inset -2px -2px 0 #09070b}' +
    '.lkcp .lkcr{-webkit-appearance:none;appearance:none;display:block;width:100%;height:26px;margin:4px 0 10px;padding:0;border:2px solid #000;border-radius:0;outline:none;box-shadow:none}' +
    '.lkcp .lkcr::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:16px;height:34px;background:#e8ddcc;border:2px solid #000;border-radius:0;box-shadow:0 0 0 1px #e8ddcc}' +
    '.lkcp .lkcr::-moz-range-thumb{width:14px;height:30px;background:#e8ddcc;border:2px solid #000;border-radius:0}' +
    '.lkpal{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;margin:4px 0 10px}' +
    '.lkpal button{display:block;width:auto;height:34px;min-height:34px;padding:0;margin:0;border:2px solid #000;border-radius:0;box-shadow:none}' +
    '.lkpal button.on{outline:3px solid #e8ddcc;outline-offset:-2px}';
  document.head.appendChild(c);
};
// ---- colour maths (HSV in 0..360, 0..100, 0..100)
G.LK.hsv = function (hex) { var q = G.AP.hex(hex), r = q[0] / 255, g = q[1] / 255, b = q[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
  if (d) { if (mx === r) h = 60 * (((g - b) / d) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); } if (h < 0) h += 360;
  return [Math.round(h), Math.round(mx ? d / mx * 100 : 0), Math.round(mx * 100)]; };
G.LK.hex = function (hsv) { var h = ((+hsv[0] % 360) + 360) % 360, s = G.clamp(+hsv[1], 0, 100) / 100, v = G.clamp(+hsv[2], 0, 100) / 100, c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  var t = function (u) { var k = Math.round((u + m) * 255).toString(16); return k.length < 2 ? '0' + k : k; }; return '#' + t(r) + t(g) + t(b); };
G.LK.grad = function (hsv) { var h = hsv[0], s = hsv[1], v = hsv[2];
  return { h: 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)', s: 'linear-gradient(90deg,' + G.LK.hex([h, 0, v]) + ',' + G.LK.hex([h, 100, v]) + ')', v: 'linear-gradient(90deg,#000,' + G.LK.hex([h, s, 100]) + ')' }; };
G.LK.slotName = function (x, pc) { if (x.k === 'skin' && pc.race === 'dragonborn') return x.dname; if (x.k === 'beard' && G.GN.of(pc) === 'f') return x.fname; return x.name; };
G.LK.say = function (hex, k) { var n = G.AP.cname(hex, k); return k === 'skin' ? n.f : (k === 'cloth' || k === 'ink' || k === 'paint') ? n.gen + ' цвета' : n.pl; };
G.LK.pickOf = function (d) { var p = String(d._lkPick || '').split('@'); return G.AP.COLK[p[0]] ? { k: p[0], at: p[1] || 'g' } : null; };
// ---- the picker panel
G.LK.pickerHtml = function (d, look, k) {
  var pc = G.LK.pc(d, look), own = look.col[k], cur = own || G.AP.colBase(pc, k), hsv = d._lkHSV && d._lkHSV.length === 3 ? d._lkHSV : G.LK.hsv(cur), gr = G.LK.grad(hsv), x = G.AP.COLK[k];
  var pal = (G.AP.PAL[k] || []).map(function (c) { return '<button data-lk-cpv="' + c + '" class="' + (own === c ? 'on' : '') + '" style="background:' + c + '" aria-label="цвет ' + G.esc(G.LK.say(c, k)) + '"></button>'; }).join('');
  var sl = function (id, cap, max, val, bg) { return '<div style="display:flex;justify-content:space-between;font-size:.8em"><span>' + cap + '</span><span class="muted" data-lk-cpn="' + id + '">' + val + '</span></div><input type="range" class="lkcr" data-lk-cp' + id + ' min="0" max="' + max + '" step="1" value="' + val + '" style="background:' + bg + '" aria-label="' + cap + '">'; };
  return '<div class="lkcp" id="lkCp" data-lk-cp="' + k + '">' +
    '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px"><span id="lkCpSw" class="lkcsw" style="width:46px;height:46px;background:' + cur + '"></span>' +
    '<div style="flex:1;min-width:0"><div style="font-size:.95em">' + G.esc(G.LK.slotName(x, pc)) + (own ? '' : ' <span class="muted" style="font-size:.8em">(сейчас готовый цвет)</span>') + '</div>' +
    '<div class="muted" style="font-size:.78em">мастер прочтёт: «<span id="lkCpName">' + G.esc(G.LK.say(cur, k)) + '</span>»</div></div>' +
    '<input type="text" id="lkCpHex" maxlength="7" value="' + cur + '" spellcheck="false" autocomplete="off" aria-label="код цвета" style="flex:0 0 92px;width:92px;min-height:44px;font-family:monospace;text-align:center;margin:0"></div>' +
    '<div class="lklbl">Палитра</div><div class="lkpal">' + pal + '</div>' +
    sl('h', 'Оттенок', 359, hsv[0], gr.h) + sl('s', 'Насыщенность', 100, hsv[1], gr.s) + sl('v', 'Яркость', 100, hsv[2], gr.v) +
    '<div class="row" style="display:flex;gap:8px;margin-top:4px"><button class="btn red" data-lk-cpok style="flex:1;margin:0;min-height:44px">Готово</button>' +
    (own ? '<button class="btn ghost" data-lk-cpoff style="flex:1;margin:0;min-height:44px">Вернуть готовый</button>' : '') + '</div></div>';
};
// ---- the «Цвета» section: every part of the look with its colour
G.LK.colorsHtml = function (d, look) {
  G.LK.css();
  var pc = G.LK.pc(d, look), pk = G.LK.pickOf(d), h = '<div class="lklbl">Свои цвета</div><p class="muted" style="font-size:.8em;margin:0 0 6px">Нажми на часть, чтобы выбрать любой цвет: на палитре, ползунками или кодом. Готовые цвета в разделах выше снимают свой.</p>';
  G.AP.COLS.forEach(function (x) {
    if (x.race && x.race !== pc.race) return;
    var own = look.col[x.k], cur = own || G.AP.colBase(pc, x.k), off = (x.k === 'ink' && look.tattoo === 'none') ? 'сначала выбери татуировку в «Приметах»' : (x.k === 'paint' && look.paint !== 'war' && look.paint !== 'ash') ? 'действует на боевую раскраску и знак на лбу' : '';
    h += '<div class="lkcrow" style="display:flex;gap:6px;align-items:stretch;margin:5px 0"><button class="btn ghost" data-lk-pick="' + x.k + '" data-lk-at="g" style="flex:1 1 auto;width:auto;min-width:0;min-height:46px;margin:0;display:flex;align-items:center;gap:10px;text-align:left;padding:6px 10px' + (pk && pk.k === x.k && pk.at === 'g' ? ';border-color:var(--acc)' : '') + '">' +
      '<span class="lkcsw' + (own ? '' : ' dflt') + '" style="background:' + cur + '"></span><span style="flex:1;min-width:0;line-height:1.25"><span>' + G.esc(G.LK.slotName(x, pc)) + (x.hint ? ' <span class="muted" style="font-size:.78em">(' + x.hint + ')</span>' : '') + '</span><br>' +
      '<span class="muted" style="font-size:.74em;white-space:normal">' + (own ? 'свой: ' + G.esc(G.LK.say(own, x.k)) : off || 'готовый') + '</span></span><span aria-hidden="true">🎨</span></button>' +
      (own ? '<button class="btn ghost" data-lk-cclr="' + x.k + '" aria-label="Вернуть готовый цвет: ' + G.esc(G.LK.slotName(x, pc)) + '" style="width:auto;flex:0 0 auto;min-width:46px;min-height:46px;margin:0;padding:0 10px;text-align:center">✕</button>' : '') + '</div>';
    if (pk && pk.k === x.k && pk.at === 'g') h += G.LK.pickerHtml(d, look, x.k);
  });
  return h;
};
// ---- «🎨 свой» in the hair / eye / skin / clothes rows (the ready chip stops being lit while an own colour is set)
G.LK.ownChip = function (html, k, slot, look, d) {
  var own = look.col && look.col[slot], pk = G.LK.pickOf(d || {}), open = pk && pk.k === slot && pk.at === 'f';
  if (own) html = html.replace(new RegExp('class="btn red" data-lk-f="' + k + '"', 'g'), 'class="btn" data-lk-f="' + k + '"');
  var chip = '<button class="btn' + (own ? ' red' : '') + '" data-lk-pick="' + slot + '" data-lk-at="f" style="' + G.LK.CHIP + ';display:inline-flex;align-items:center;gap:6px">' +
    '<span class="lksw" style="background:' + (own || 'linear-gradient(90deg,#c0283a,#d6b040,#3a8a4a,#2a4a8a,#7a5aa8)') + '"></span>🎨 свой' + (own ? ': ' + G.esc(G.LK.say(own, slot)) : '') + '</button>';
  var end = '</div></div>', i = html.lastIndexOf(end); if (i < 0) return html;
  return html.slice(0, i) + chip + '</div>' + (open ? G.LK.pickerHtml(d, G.AP.norm(look, (d || {}).gender), slot) : '') + '</div>' + html.slice(i + end.length);
};
(function () {
  var _f = G.LK.fieldHtml, _dr = G.LK.dressHtml;
  G.LK.fieldHtml = function (f, look, g, d) { var h = _f.apply(this, arguments); var sl = G.LK.COLSLOT[f.k]; if (!h || !sl || f.k === 'clothCol') return h; G.LK.css(); if (f.k === 'hairColor' && look.hairLen === 'bald' && look.hairColor === 'shaved') return h; return G.LK.ownChip(h, f.k, sl, look, d); };
  G.LK.dressHtml = function (f, look, g, d) { var h = _dr.apply(this, arguments); if (f.k !== 'clothCol') return h; G.LK.css(); return G.LK.ownChip(h, 'clothCol', 'cloth', look, d); };
})();
// ---- «Точная настройка»
G.LK.fineHtml = function (d, look) {
  var fine = look.fine || {}, drag = d.race === 'dragonborn', any = Object.keys(fine).length;
  var row = function (f) { var v = fine[f[0]] || 0; return '<div class="lkfn" style="margin:8px 0"><div style="display:flex;justify-content:space-between;align-items:baseline"><span>' + f[1] + '</span><b data-lk-fv="' + f[0] + '" style="font-family:monospace">' + (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '</b></div>' +
    '<div style="display:flex;align-items:center;gap:8px"><span class="muted" style="font-size:.75em;flex:0 0 62px;text-align:right">' + f[4] + '</span><input type="range" min="' + f[2] + '" max="' + f[3] + '" step="1" value="' + v + '" data-lk-fine="' + f[0] + '" aria-label="' + f[1] + '" style="flex:1 1 auto;min-width:0;min-height:14px"><span class="muted" style="font-size:.75em;flex:0 0 62px">' + f[5] + '</span></div></div>'; };
  var h = '<p class="muted" style="font-size:.8em;margin:0 0 6px">Подстрой черты точнее, чем позволяют готовые варианты: каждый шаг — один пиксель портрета. Ноль — как выбрано в разделах выше. Заметные отличия мастер тоже узнает.</p>';
  h += '<div class="lklbl">Тело</div>' + G.AP.FINE.filter(function (f) { return f[6] === 'body'; }).map(row).join('');
  h += '<div class="lklbl" style="margin-top:10px">Лицо</div>' + (drag ? '<p class="muted" style="font-size:.78em;margin:0">У драконорождённого морда своя: из этих ползунков на неё действует только ширина.</p>' : '') + G.AP.FINE.filter(function (f) { return f[6] === 'face'; }).map(row).join('');
  if (any) h += '<button class="btn ghost" data-lk-fine0 style="min-height:44px">Сбросить точную настройку</button>';
  return h;
};
// a few colours for the dice of the «Цвета» section: mostly natural, sometimes uncanny
G.LK.randCols = function (d) {
  var pick = function (arr, nat) { var i = Math.random() < 0.8 ? Math.floor(Math.random() * nat) : nat + Math.floor(Math.random() * (arr.length - nat)); return arr[Math.min(arr.length - 1, i)]; };
  var col = {}; if (Math.random() < 0.5) col.hair = pick(G.AP.PAL.hair, 14); if (Math.random() < 0.5) col.eye = pick(G.AP.PAL.eye, 14); if (d.look.col && d.look.col.skin) col.skin = d.look.col.skin;
  d.look.col = col;
};
// ---- binding
(function () {
  var _bind = G.LK.bind;
  G.LK.bind = function (root, d, redraw) {
    _bind.apply(this, arguments);
    var snap = function () { d._lkHist = (d._lkHist || []).concat([JSON.stringify({ g: d.gender, l: d.look })]).slice(-30); };
    var refresh = function () { d.look = G.AP.norm(d.look, d.gender); redraw(); };
    var live = function () { var pc = G.LK.pc(d); var sv = root.querySelector('#lkSvg'); if (sv) sv.innerHTML = G.AP.svg(pc, { size: G.LK.PV }); var t = root.querySelector('#lkDesc'); if (t) t.textContent = G.GN.LIST[pc.gender] + ' · ' + G.AP.describe(pc); };
    var setCol = function (k, hex) { d.look.col = Object.assign({}, d.look.col || {}); if (hex) d.look.col[k] = hex; else delete d.look.col[k]; };
    root.querySelectorAll('[data-lk-pick]').forEach(function (b) { b.onclick = function () {
      var k = b.dataset.lkPick, key = k + '@' + (b.dataset.lkAt || 'g'); if (!G.AP.COLK[k]) return;
      if (d._lkPick === key) { d._lkPick = null; d._lkHSV = null; }
      else { d._lkPick = key; d._lkHSV = G.LK.hsv((d.look.col || {})[k] || G.AP.colBase(G.LK.pc(d), k)); }
      refresh(); }; });
    root.querySelectorAll('[data-lk-cclr]').forEach(function (b) { b.onclick = function () { var k = b.dataset.lkCclr; snap(); setCol(k, ''); var pk = G.LK.pickOf(d); if (pk && pk.k === k) { d._lkPick = null; d._lkHSV = null; } refresh(); }; });
    var cp = root.querySelector('#lkCp'); if (!cp) return;
    var k = cp.dataset.lkCp, saved = false, once = function () { if (!saved) { snap(); saved = true; } };
    var paint = function (hex, from) {
      var hsv = d._lkHSV || G.LK.hsv(hex), gr = G.LK.grad(hsv), sw = cp.querySelector('#lkCpSw'), nm = cp.querySelector('#lkCpName'), hx = cp.querySelector('#lkCpHex');
      if (sw) sw.style.background = hex; if (nm) nm.textContent = G.LK.say(hex, k); if (hx && from !== 'hex') hx.value = hex;
      ['h', 's', 'v'].forEach(function (id, i) { var r = cp.querySelector('[data-lk-cp' + id + ']'), n = cp.querySelector('[data-lk-cpn="' + id + '"]'); if (r) { r.style.background = gr[id]; if (from !== id) r.value = hsv[i]; } if (n) n.textContent = hsv[i]; });
      root.querySelectorAll('[data-lk-pick="' + k + '"] .lkcsw, [data-lk-pick="' + k + '"] .lksw').forEach(function (s) { s.style.background = hex; s.classList.remove('dflt'); });
      live(); };
    cp.querySelectorAll('[data-lk-cpv]').forEach(function (b) { b.onclick = function () { var hex = G.AP.hexOk(b.dataset.lkCpv); if (!hex) return; snap(); setCol(k, hex); d._lkHSV = G.LK.hsv(hex); refresh(); }; });
    ['h', 's', 'v'].forEach(function (id, i) { var r = cp.querySelector('[data-lk-cp' + id + ']'); if (!r) return;
      r.oninput = function () { once(); var hsv = (d._lkHSV || G.LK.hsv(cp.querySelector('#lkCpHex').value || '#808080')).slice(); hsv[i] = parseInt(r.value, 10) || 0; d._lkHSV = hsv; var hex = G.LK.hex(hsv); setCol(k, hex); paint(hex, id); };
      r.onchange = function () { refresh(); }; });
    var hx = cp.querySelector('#lkCpHex'); if (hx) {
      hx.oninput = function () { var hex = G.AP.hexOk(hx.value); if (!hex || hx.value.replace('#', '').length < 6) return; once(); setCol(k, hex); d._lkHSV = G.LK.hsv(hex); paint(hex, 'hex'); };
      hx.onchange = function () { var hex = G.AP.hexOk(hx.value); if (hex) { once(); setCol(k, hex); d._lkHSV = G.LK.hsv(hex); } refresh(); }; }
    var ok = cp.querySelector('[data-lk-cpok]'); if (ok) ok.onclick = function () { if (!(d.look.col || {})[k]) { snap(); setCol(k, G.LK.hex(d._lkHSV || G.LK.hsv(G.AP.colBase(G.LK.pc(d), k)))); } d._lkPick = null; d._lkHSV = null; refresh(); };
    var off = cp.querySelector('[data-lk-cpoff]'); if (off) off.onclick = function () { snap(); setCol(k, ''); d._lkPick = null; d._lkHSV = null; refresh(); };
  };
})();
// fine sliders: bound apart (the picker returns early when closed)
(function () {
  var _bind = G.LK.bind;
  G.LK.bind = function (root, d, redraw) {
    _bind.apply(this, arguments);
    var snap = function () { d._lkHist = (d._lkHist || []).concat([JSON.stringify({ g: d.gender, l: d.look })]).slice(-30); };
    var live = function () { var pc = G.LK.pc(d); var sv = root.querySelector('#lkSvg'); if (sv) sv.innerHTML = G.AP.svg(pc, { size: G.LK.PV }); var t = root.querySelector('#lkDesc'); if (t) t.textContent = G.GN.LIST[pc.gender] + ' · ' + G.AP.describe(pc); };
    root.querySelectorAll('[data-lk-fine]').forEach(function (r) { var k = r.dataset.lkFine, saved = false;
      r.oninput = function () { if (!saved) { snap(); saved = true; } var v = parseInt(r.value, 10) || 0; d.look.fine = Object.assign({}, d.look.fine || {}); if (v) d.look.fine[k] = v; else delete d.look.fine[k]; d.look = G.AP.norm(d.look, d.gender);
        var b = root.querySelector('[data-lk-fv="' + k + '"]'); if (b) b.textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); live(); };
      r.onchange = function () { d.look = G.AP.norm(d.look, d.gender); redraw(); }; });
    var z = root.querySelector('[data-lk-fine0]'); if (z) z.onclick = function () { snap(); d.look.fine = {}; d.look = G.AP.norm(d.look, d.gender); redraw(); };
  };
})();
