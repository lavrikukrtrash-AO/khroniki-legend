// c0zzzzzzzzzzzzz_gear: v0.6.7 the settings: what of the worn gear the hero's portrait shows (all of it, or part by part, or nothing);
// the header avatar redraws whenever the gear or the choice changes.
(function () {
// the header avatar: its key follows the worn gear too
G.UI.renderAvatar = function () {
  var st = G.UI.st, el = document.getElementById('tAv'); if (!el || !st || !st.pc) return; var c = st.pc;
  var k = JSON.stringify([c.look, c.race, c.cls, c.gender, G.AP.armorKind(c), G.ART.theme(), G.GP ? G.GP.sig(c) : '', c.hx || 0, c.xs || 0]);
  if (k === G.UI.avatarKey && el.firstChild) return; G.UI.avatarKey = k; el.innerHTML = G.AP.svg(c, { size: 30 });
};
G.UI.gearRaw = function () { var v = G.getJSON('dq_gear', null); return v && typeof v === 'object' ? v : {}; };
G.UI.gearSetHtml = function () {
  var raw = G.UI.gearRaw(), on = raw.on !== false;
  return '<div class="lklbl" style="margin-top:12px">Снаряжение на портрете</div>' +
    '<button class="btn" id="gearOn">' + (on ? 'Снаряжение на портрете: показывать' : 'Снаряжение на портрете: скрыто') + '</button>' +
    '<p class="muted" style="margin:2px 0 6px">Портрет героя рисует то, что надето, — каждую вещь такой, какая она есть: кольчугу кольчугой, шлем, обтянутый кожей, — обтянутым кожей. Здесь можно скрыть всё или отдельные вещи; скрытое просто не рисуется, вещи остаются надетыми и работают.</p>' +
    '<div id="gearParts" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px' + (on ? '' : ';opacity:.45') + '">' + G.GP.PARTS.map(function (p) {
      var v = raw[p[0]] !== false; return '<button class="btn small' + (v ? ' red' : '') + '" data-gear="' + p[0] + '"' + (on ? '' : ' disabled') + ' style="min-height:0;padding:4px 10px">' + (v ? '✓ ' : '') + p[1] + '</button>';
    }).join('') + '</div>';
};
G.UI.gearSetBind = function (box) {
  var redraw = function () { box.innerHTML = G.UI.gearSetHtml(); G.UI.gearSetBind(box); if (G.UI.redrawArt) G.UI.redrawArt(); else if (G.UI.renderAvatar) { G.UI.avatarKey = null; G.UI.renderAvatar(); } };
  var b = box.querySelector('#gearOn'); if (b) b.onclick = function () { var raw = G.UI.gearRaw(); raw.on = raw.on === false; G.setJSON('dq_gear', raw); redraw(); };
  box.querySelectorAll('[data-gear]').forEach(function (x) { x.onclick = function () { var k = x.dataset.gear, raw = G.UI.gearRaw(); G.GP.setVis(k, raw[k] === false); redraw(); }; });
};
var _set = G.UI.settings;
G.UI.settings = function () {
  var r = _set.apply(this, arguments), m = G.UI.topModal, sc = m && m.querySelector('.scroll'); if (!sc) return r;
  var box = document.createElement('div'); box.className = 'gearset'; box.innerHTML = G.UI.gearSetHtml();
  var ai = sc.querySelector('#ai'); sc.insertBefore(box, ai || null); G.UI.gearSetBind(box);
  return r;
};
})();
