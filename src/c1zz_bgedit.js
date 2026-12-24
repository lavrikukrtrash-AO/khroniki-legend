// c1zz_bgedit (v0.9.9): the background step of creation, and the background editor.
// - Creation, step «Предыстория»: only the backgrounds that fit the chosen people (their own first, marked ★), a card to write
//   one's own, and «✎ Изменить под себя» on a chosen one (the editor opens filled with its story, feature, tie and goal).
// - The editor: name, where from, the past, a feature, who is dear or owed, a goal, a secret (the master's only), two skills and
//   a starting kit; 🎲 fills a draft that fits the people. In play (hero sheet «✎ Предыстория») the story fields can be changed;
//   skills and the kit stay as they were. The master is told of the change.
(function () {
var CR = G.CR, R = G.R, B = R.BACKGROUNDS, BG = G.BG;
var BGE = G.BGE = {};
var sk = function (s) { return R.SKILLS[s] ? R.SKILLS[s][0] : s; };
var raceName = function (r) { return R.RACES[r] ? R.RACES[r].name : r; };
// ---------------------------------------------------------------- creation step 3
BGE.cards = function (d) {
  var ids = R.bgList(d.race), h = '<p class="muted" style="font-size:.86em;margin-top:0">Кем был герой до начала истории. У каждого народа есть своя предыстория (★), есть общие — а можно написать свою.</p>';
  var own = d.bg === 'custom' ? BG.norm(d.bgx) : null;
  h += '<div class="card' + (own ? ' sel' : '') + '" data-bgown style="cursor:pointer;border-style:dashed"><h3>✍ ' + (own ? esc(own.name) : 'Своя предыстория') + '</h3><div class="muted" style="font-size:.85em">' +
    (own ? 'Навыки: ' + own.skills.map(sk).join(', ') + ' · набор: ' + esc(BG.kitOf(own.kit).name) + (own.story ? '<br>' + esc(G.PR.cut(own.story, 150)) : '') + (own.goal ? '<br>Цель: ' + esc(G.PR.cut(own.goal, 90)) : '')
      : 'Напиши прошлое героя сам: откуда он, что умеет, кто ему дорог, чего хочет и какую тайну хранит. Мастер вплетёт это в историю.') + '</div>' +
    (own ? '<div class="row" style="margin-top:6px"><button class="btn small" data-bgedit>✎ Редактировать</button></div>' : '') + '</div>';
  h += ids.map(function (k) { var b = B[k], sel = d.bg === k;
    return '<div class="card' + (sel ? ' sel' : '') + '" data-bg="' + k + '" style="cursor:pointer"><h3>' + esc(b.name) + (b.races ? ' <span class="chip good" style="font-size:.7em">★ ' + esc(raceName(d.race)) + '</span>' : '') + '</h3>' +
      '<div class="muted" style="font-size:.85em">Навыки: ' + b.skills.map(sk).join(', ') + ' · ' + b.gold + ' зол. · ' + b.gear.map(function (x) { return R.ITEMS[x] ? esc(R.ITEMS[x].name) : x; }).join(', ') + '</div>' +
      (b.story ? '<p style="font-size:.86em;margin:6px 0 2px">' + esc(sel ? b.story : G.PR.cut(b.story, 130)) + '</p>' : '') +
      (sel ? '<p class="muted" style="font-size:.84em;margin:4px 0">' + esc(b.feature) + '</p><button class="btn small" data-bgtpl="' + k + '">✎ Изменить под себя</button>' : '') + '</div>'; }).join('');
  return h;
};
var _render = CR.render;
CR.render = function () {
  var d = CR.d;
  if (d && d.step === 3 && d.bg && d.bg !== 'custom' && !R.bgFits(d.bg, d.race)) d.bg = null; // the people changed
  if (d && d.bg === 'custom') B.custom.skills = BG.norm(d.bgx).skills.slice(); // the skills step reads the fixed skills from here
  _render.apply(this, arguments);
  if (!d || d.step !== 3) return;
  var app = G.UI.app(), box = app.querySelector('.scroll.pad'); if (!box) return;
  var y = box.scrollTop; box.innerHTML = BGE.cards(d); box.scrollTop = y;
  var nx = app.querySelector('#next'); if (nx) nx.disabled = !d.bg;
  box.querySelectorAll('[data-bg]').forEach(function (e) { e.onclick = function (ev) { if (ev.target.closest('[data-bgtpl]')) return; d.bg = e.dataset.bg; d.skills = []; CR.render(); }; });
  box.querySelectorAll('[data-bgtpl]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); BGE.open({ x: BG.fromTemplate(e.dataset.bgtpl, d.gender), race: d.race, gender: d.gender, onSave: function (x) { d.bg = 'custom'; d.bgx = x; d.skills = []; CR.render(); } }); }; });
  var own = box.querySelector('[data-bgown]');
  if (own) own.onclick = function (ev) { if (d.bg === 'custom' && !ev.target.closest('[data-bgedit]')) return; BGE.open({ x: d.bg === 'custom' ? d.bgx : null, race: d.race, gender: d.gender, onSave: function (x) { d.bg = 'custom'; d.bgx = x; d.skills = []; CR.render(); } }); };
};
var _build = CR.build;
CR.build = function () {
  var d = CR.d; if (!d || d.bg !== 'custom') return _build.apply(this, arguments);
  var nc = G.E.newChar; G.E.newChar = function (o) { o = Object.assign({}, o, { bgx: d.bgx }); return nc.call(this, o); };
  try { return _build.apply(this, arguments); } finally { G.E.newChar = nc; }
};

// ---------------------------------------------------------------- the editor
// o: { x: draft or null, race, gender, game: true for the hero sheet (story fields only), onSave(x) }
BGE.open = function (o) {
  o = o || {}; var x = BG.norm(o.x || { name: '' }), locked = !!o.game;
  if (!o.x) x.name = '';
  var field = function (k, ph, area, rows) { var v = esc(x[k] || ''), lim = BG.LIM[k];
    return '<label style="display:block;margin-top:8px">' + BG.LABEL[k] + ' <span class="muted" style="font-size:.8em" data-cnt="' + k + '">' + (x[k] || '').length + '/' + lim + '</span></label>' +
      (area ? '<textarea data-f="' + k + '" maxlength="' + lim + '" rows="' + (rows || 3) + '" placeholder="' + esc(ph) + '" style="width:100%;box-sizing:border-box">' + v + '</textarea>'
        : '<input type="text" data-f="' + k + '" maxlength="' + lim + '" placeholder="' + esc(ph) + '" value="' + v + '" style="width:100%;box-sizing:border-box">'); };
  var tpl = R.bgList(o.race || 'human');
  var html = '<p class="muted" style="font-size:.85em;margin-top:0">' + (locked ? 'Можно уточнить прошлое героя: мастер узнает об изменении и будет учитывать его дальше. Навыки и стартовые вещи уже получены — они не меняются.' : 'Всё, что напишешь, мастер будет считать правдой мира: люди из прошлого могут появиться, цель — стать нитью сюжета. Тайну знает только мастер.') + '</p>' +
    '<div class="row" style="flex-wrap:wrap;gap:4px"><button class="btn small" id="bgRand">🎲 Набросать случайно</button>' + (locked ? '' : '<select id="bgFrom" style="width:100%;margin-top:4px"><option value="">— взять за основу готовую —</option>' + tpl.map(function (k) { return '<option value="' + k + '">' + esc(B[k].name) + '</option>'; }).join('') + '</select>') + '</div>' +
    field('name', 'например: Дочь фонарщика') + field('origin', 'например: портовый квартал Беловодья') +
    field('story', 'Что было до начала игры: семья, ремесло, беда, поворот судьбы…', true, 5) +
    field('feature', 'Что герой умеет или кого знает благодаря прошлому', true, 2) +
    field('tie', 'Имя и кто это: сестра, учитель, должник, враг…') + field('goal', 'Чего герой хочет добиться') +
    field('secret', 'То, чего не знает никто (знает только мастер)', true, 2) +
    '<label style="display:block;margin-top:10px">Навыки предыстории (два)' + (locked ? ' — уже получены' : '') + '</label><div id="bgSk">' + Object.keys(R.SKILLS).map(function (s) { var on = x.skills.indexOf(s) >= 0; return '<button class="btn small' + (on ? ' red' : '') + '" data-bsk="' + s + '" style="margin:2px"' + (locked ? ' disabled' : '') + '>' + esc(sk(s)) + '</button>'; }).join('') + '</div>' +
    '<label style="display:block;margin-top:10px">Стартовый набор' + (locked ? ' — уже получен' : '') + '</label><div id="bgKit">' + Object.keys(BG.KITS).map(function (k) { var K = BG.KITS[k]; return '<button class="btn small' + (x.kit === k ? ' red' : '') + '" data-kit="' + k + '" style="margin:2px"' + (locked ? ' disabled' : '') + ' title="' + esc(K.gear.map(function (g) { return R.ITEMS[g] ? R.ITEMS[g].name : g; }).join(', ') + ', ' + K.gold + ' зол.') + '">' + esc(K.name) + '</button>'; }).join('') + (/^bg:/.test(x.kit) ? '<button class="btn small red" data-kit="' + esc(x.kit) + '" style="margin:2px"' + (locked ? ' disabled' : '') + '>' + esc(BG.kitOf(x.kit).name) + '</button>' : '') + '</div>' +
    '<p class="muted" style="font-size:.82em" id="bgKitTxt"></p>' +
    '<div class="row" style="margin-top:12px"><button class="btn red" id="bgSave">Сохранить</button><button class="btn ghost" id="bgCancel">Отмена</button></div>';
  var m = G.UI.modal(locked ? 'Предыстория героя' : 'Своя предыстория', html);
  var $m = function (s) { return m.querySelector(s); };
  var kitTxt = function () { var K = BG.kitOf(x.kit); $m('#bgKitTxt').textContent = K ? 'В наборе: ' + K.gear.map(function (g) { return R.ITEMS[g] ? R.ITEMS[g].name : g; }).join(', ') + ' и ' + K.gold + ' зол. (плюс случайные монеты)' : ''; };
  var read = function () { m.querySelectorAll('[data-f]').forEach(function (e) { x[e.dataset.f] = e.value; }); };
  var fill = function (nx) { BG.FIELDS.forEach(function (k) { var e = m.querySelector('[data-f="' + k + '"]'); if (e) { e.value = nx[k] || ''; x[k] = e.value; var c = m.querySelector('[data-cnt="' + k + '"]'); if (c) c.textContent = e.value.length + '/' + BG.LIM[k]; } });
    if (!locked) { x.skills = nx.skills.slice(); x.kit = nx.kit; x.from = nx.from || ''; m.querySelectorAll('[data-bsk]').forEach(function (b) { b.classList.toggle('red', x.skills.indexOf(b.dataset.bsk) >= 0); });
      var kb = m.querySelector('#bgKit'); kb.querySelectorAll('[data-kit^="bg:"]').forEach(function (b) { b.remove(); });
      if (/^bg:/.test(x.kit)) kb.insertAdjacentHTML('beforeend', '<button class="btn small" data-kit="' + esc(x.kit) + '" style="margin:2px">' + esc(BG.kitOf(x.kit).name) + '</button>');
      bindKit(); } kitTxt(); };
  m.querySelectorAll('[data-f]').forEach(function (e) { e.oninput = function () { var c = m.querySelector('[data-cnt="' + e.dataset.f + '"]'); if (c) c.textContent = e.value.length + '/' + BG.LIM[e.dataset.f]; }; });
  m.querySelectorAll('[data-bsk]').forEach(function (b) { b.onclick = function () { if (locked) return; var s = b.dataset.bsk, i = x.skills.indexOf(s); if (i >= 0) x.skills.splice(i, 1); else { x.skills.push(s); if (x.skills.length > 2) x.skills.shift(); }
    m.querySelectorAll('[data-bsk]').forEach(function (c) { c.classList.toggle('red', x.skills.indexOf(c.dataset.bsk) >= 0); }); }; });
  var bindKit = function () { m.querySelectorAll('[data-kit]').forEach(function (b) { b.onclick = function () { if (locked) return; x.kit = b.dataset.kit; m.querySelectorAll('[data-kit]').forEach(function (c) { c.classList.toggle('red', c.dataset.kit === x.kit); }); kitTxt(); }; }); };
  bindKit(); kitTxt();
  $m('#bgRand').onclick = function () { read(); var r = BG.random(o.race || 'human', o.gender); if (locked) { r.skills = x.skills; r.kit = x.kit; } r.name = x.name || ''; fill(r); };
  if ($m('#bgFrom')) $m('#bgFrom').onchange = function () { var id = this.value; if (!id) return; fill(BG.fromTemplate(id, o.gender)); };
  $m('#bgCancel').onclick = function () { m.remove(); if (o.onCancel) o.onCancel(); };
  $m('#bgSave').onclick = function () {
    read(); if (!['story', 'feature', 'tie', 'goal'].some(function (k) { return String(x[k] || '').trim().length >= 3; })) { G.UI.toast('Напиши хотя бы пару строк: прошлое, особенность, близкого человека или цель'); return; }
    if (!locked && x.skills.length < 2) { G.UI.toast('Выбери два навыка предыстории'); return; }
    var nx = BG.norm(x); m.remove(); if (o.onSave) o.onSave(nx);
  };
  return m;
};

// ---------------------------------------------------------------- in play: the hero sheet
BGE.game = function () {
  var st = G.UI.st; if (!st || !st.pc) return;
  var c = st.pc, x = c.bg === 'custom' ? BG.norm(c.bgx) : BG.fromTemplate(c.bg, G.GN.of(c)); x.name = BG.name(Object.assign({}, c, { bg: 'custom', bgx: x }));
  BGE.open({ x: x, race: c.race, gender: G.GN.of(c), game: true, onSave: function (nx) { var r = BG.edit(st, nx); G.DM.autosave(st); G.UI.toast(r.ok && r.changed && r.changed.length ? 'Предыстория сохранена — мастер учтёт её' : 'Без изменений'); G.UI.sheet(); }, onCancel: function () { G.UI.sheet(); } });
};
BGE.card = function (c) {
  var x = c.bg === 'custom' ? BG.norm(c.bgx) : null, b = B[c.bg];
  var story = x ? x.story : (b && b.story) || '', feat = x ? x.feature : (b && b.feature) || '';
  return '<h3>Предыстория: ' + esc(G.GN.bg(c)) + '</h3>' + (x && x.origin ? '<p class="muted" style="font-size:.85em;margin:2px 0">Родом: ' + esc(x.origin) + '</p>' : '') +
    (story ? '<p style="font-size:.88em;margin:4px 0">' + esc(story) + '</p>' : '') + (feat ? '<p class="muted" style="font-size:.85em;margin:4px 0">' + esc(feat) + '</p>' : '') +
    (x && x.tie ? '<p style="font-size:.85em;margin:4px 0">Из прошлого: ' + esc(x.tie) + '</p>' : '') + (x && x.goal ? '<p style="font-size:.85em;margin:4px 0">Цель: ' + esc(x.goal) + '</p>' : '') +
    (x && x.secret ? '<p class="muted" style="font-size:.82em;margin:4px 0">Тайна (знаешь ты и мастер): ' + esc(x.secret) + '</p>' : '');
};
var _sheet = G.UI.sheet;
G.UI.sheet = function () {
  var r = _sheet.apply(this, arguments);
  try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || m.querySelector('#bBg')) return r;
    var look = m.querySelector('#bLook'); if (!look) return r;
    // after the appearance block (the flex row of portrait and text), not inside it
    var host = look; while (host.parentNode && !(host.parentNode.classList && host.parentNode.classList.contains('scroll')) && !(host.style && /flex/.test(host.style.display))) host = host.parentNode;
    var w = document.createElement('div'); w.className = 'card'; w.id = 'bgCard'; w.innerHTML = BGE.card(st.pc) + '<button class="btn small" id="bBg" style="margin-top:6px">✎ Предыстория</button>';
    if (host && host.parentNode) host.parentNode.insertBefore(w, host.nextSibling); else m.querySelector('.scroll').appendChild(w);
    m.querySelector('#bBg').onclick = function () { m.remove(); BGE.game(); };
  } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
})();
