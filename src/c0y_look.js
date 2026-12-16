// c0y_look (v0.5.1): gender + appearance editor, used in character creation, from the character sheet and for old saves.
G.LK = {};
G.LK.CHIP = 'display:inline-block;width:auto;flex:0 0 auto;min-height:44px;padding:9px 14px;margin:3px;font-size:.95em';
// model: { gender, look } — rendered into a container element; onChange(model) after each change
G.LK.html = function (d, opts) {
  opts = opts || {};
  var look = G.AP.norm(d.look, d.gender), g = G.GN.of(d), h = '';
  if (opts.migrate) h += '<p class="muted" style="font-size:.9em">В этом сохранении пол и внешность ещё не выбирались — раньше герой считался мужчиной. Выбери, кто твой герой, и опиши внешность. Можно оставить как есть.</p>';
  h += '<h3>Пол</h3><div class="lkrow" style="display:flex;flex-wrap:wrap">' + ['m', 'f', 'n'].map(function (k) { return '<button class="btn' + (g === k ? ' red' : '') + '" data-lk-g="' + k + '" style="' + G.LK.CHIP + ';flex:1 1 28%">' + G.GN.LIST[k] + '</button>'; }).join('') + '</div>';
  h += '<p class="muted" style="font-size:.82em">От пола зависит, как мастер обращается к герою («ты вошёл» / «ты вошла»). Пол можно сменить и позже.</p>';
  var pc = { gender: g, look: look, cls: d.cls || 'fighter', race: d.race || 'human' };
  h += '<div class="card" id="lkPrev" style="display:flex;gap:12px;align-items:flex-start"><div id="lkSvg">' + G.AP.svg(pc) + '</div><div style="flex:1"><b>Как тебя увидят</b><p id="lkDesc" style="font-size:.9em;margin:6px 0 0">' + G.esc(G.GN.LIST[g]) + ' · ' + G.esc(G.AP.describe(pc)) + '</p></div></div>';
  G.AP.FIELDS.forEach(function (f) {
    var optsL = f.opts.filter(function (o) { return !(g === 'f' && f.k === 'face' && (o[0] === 'beard' || o[0] === 'stubble')); });
    if ((f.k === 'hairStyle') && look.hairLen === 'bald') return;
    h += '<h3 style="margin-bottom:4px">' + f.name + '</h3><div class="lkrow" style="display:flex;flex-wrap:wrap;align-items:center">';
    if (f.num) h += '<button class="btn" data-lk-age="-1" style="' + G.LK.CHIP + '">−</button><input type="number" id="lkAge" min="18" max="90" inputmode="numeric" value="' + look.age + '" style="width:76px;min-height:44px;text-align:center;font-size:1.05em;margin:3px"><button class="btn" data-lk-age="1" style="' + G.LK.CHIP + '">+</button><span class="muted" style="font-size:.8em;margin-left:6px">от 18</span><span style="flex-basis:100%"></span>';
    h += optsL.map(function (o) { var on = f.num ? look.age === o[0] : look[f.k] === o[0]; return '<button class="btn' + (on ? ' red' : '') + '" data-lk-f="' + f.k + '" data-lk-v="' + o[0] + '" style="' + G.LK.CHIP + '">' + o[1] + '</button>'; }).join('') + '</div>';
  });
  h += '<h3 style="margin-bottom:4px">Особые приметы</h3><textarea id="lkCustom" maxlength="' + G.AP.MARKS_MAX + '" rows="2" placeholder="например: хромает на левую ногу, пахнет ладаном, серебряная серьга" style="width:100%;min-height:60px">' + G.esc(look.custom) + '</textarea>';
  h += '<button class="btn small ghost" data-lk-rand style="' + G.LK.CHIP + '">🎲 Случайная внешность</button>';
  return h;
};
G.LK.bind = function (root, d, redraw) {
  var look = G.AP.norm(d.look, d.gender); d.look = look;
  var refresh = function () { d.look = G.AP.norm(d.look, d.gender); redraw(); };
  root.querySelectorAll('[data-lk-g]').forEach(function (b) { b.onclick = function () { d.gender = b.dataset.lkG; refresh(); }; });
  root.querySelectorAll('[data-lk-f]').forEach(function (b) { b.onclick = function () { var k = b.dataset.lkF; d.look[k] = k === 'age' ? +b.dataset.lkV : b.dataset.lkV; if (k === 'hairLen' && b.dataset.lkV !== 'bald' && d.look.hairColor === 'shaved') d.look.hairColor = 'dark'; if (k === 'hairColor' && b.dataset.lkV !== 'shaved' && d.look.hairLen === 'bald') d.look.hairLen = 'short'; refresh(); }; });
  root.querySelectorAll('[data-lk-age]').forEach(function (b) { b.onclick = function () { var inp = root.querySelector('#lkAge'); d.look.age = G.AP.age((parseInt(inp.value, 10) || G.AP.DEF_AGE) + (+b.dataset.lkAge)); refresh(); }; });
  var ai = root.querySelector('#lkAge'); if (ai) ai.onchange = function () { d.look.age = G.AP.age(ai.value); refresh(); };
  var cu = root.querySelector('#lkCustom'); if (cu) cu.oninput = function () { d.look.custom = G.AP.cleanCustom(cu.value); var pc = { gender: G.GN.of(d), look: G.AP.norm(d.look, d.gender) }; var t = root.querySelector('#lkDesc'); if (t) t.textContent = G.GN.LIST[pc.gender] + ' · ' + G.AP.describe(pc); };
  var rb = root.querySelector('[data-lk-rand]'); if (rb) rb.onclick = function () { var o = {}; G.AP.FIELDS.forEach(function (f) { o[f.k] = f.num ? 18 + Math.floor(Math.random() * 40) : f.opts[Math.floor(Math.random() * f.opts.length)][0]; }); o.custom = d.look.custom; d.look = o; refresh(); };
};
// modal editor for an existing character (sheet) or an old save (migrate)
G.UI.lookEditor = function (opts) {
  opts = opts || {}; var st = G.UI.st; if (!st) return;
  var d = { gender: G.GN.of(st.pc), look: G.AP.norm(st.pc.look, st.pc.gender), cls: st.pc.cls, race: st.pc.race };
  var m = G.UI.modal(opts.migrate ? 'Кто твой герой?' : 'Внешность и пол', '');
  var body = m.querySelector('.scroll');
  var draw = function () {
    body.innerHTML = G.LK.html(d, opts) + '<div class="row" style="margin-top:10px"><button class="btn red" id="lkSave" style="min-height:46px">Сохранить</button>' + (opts.migrate ? '<button class="btn ghost" id="lkSkip" style="min-height:46px">Оставить как есть</button>' : '') + '</div>';
    G.LK.bind(body, d, draw);
    body.querySelector('#lkSave').onclick = function () { G.LK.apply(st, d); m.remove(); if (G.UI.sheet && !opts.migrate && opts.fromSheet) G.UI.sheet(); else if (G.UI.game && $('#story')) G.UI.renderGame(); };
    var sk = body.querySelector('#lkSkip'); if (sk) sk.onclick = function () { st.askLook = false; G.DM.autosave(st); m.remove(); };
  };
  draw();
  var x = m.querySelector('[data-x]'); if (x && opts.migrate) x.onclick = function () { st.askLook = false; G.DM.autosave(st); m.remove(); };
};
G.LK.apply = function (st, d) {
  var c = st.pc, was = G.GN.of(c) + '|' + G.AP.describe(c);
  c.gender = G.GN.of(d); c.look = G.AP.norm(d.look, c.gender); st.askLook = false;
  var now = G.GN.of(c) + '|' + G.AP.describe(c);
  if (was !== now && st.history) st.history.push({ role: 'user', content: '[ДВИЖОК] Игрок изменил героя. ' + G.GN.context(c).replace(/\n/g, ' ') + ' Учитывай это дальше.' });
  G.DM.autosave(st);
};
