// c0zzzzzzzzzzz_fwar: v0.6.5 war on factions in the UI — the «Фракции» tab of the journal (every faction: how it treats the hero,
// its strength, head, lands, weak points; war, strikes, peace; finish, subdue or spare a broken one) and a «⚑ Фракции» button on
// the sheet. Weak points that are secrets of the «Хроники» stay hidden until they are struck.
(function () {
var esc = G.esc, FW = G.FW;
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var btn = function (attr, val, label, red) { return '<button class="btn small' + (red ? ' red' : '') + '" data-' + attr + '="' + esc(val) + '" style="margin:4px 4px 0 0">' + label + '</button>'; };
var regs = function (F) { return F.regions.map(function (r) { return (G.W.regions[r] || {}).name || r; }).join(', '); };
var names = function (st, l) { return l.filter(function (x) { return !FW.gone(st, x); }).map(function (x) { return '«' + FW.name(x) + '»'; }).join(', '); };
// what the hero says when a faction button is pressed (the master plays it out)
G.UI.fwSay = function (st, id, act, wk) {
  var nm = FW.name(id), F = FW.F[id], y = wk && F ? F.weak.filter(function (x) { return x.id === wk; })[0] : null;
  switch (act) {
    case 'war': return 'Открыто выступаю против «' + nm + '»: больше никаких сделок — я их сломаю.';
    case 'blow': return y ? 'Бью по «' + nm + '»: ' + y.t + '.' : 'Бью по «' + nm + '» там, где им больнее всего.';
    case 'peace': return 'Ищу мира с «' + nm + '»: предлагаю переговоры.';
    case 'spare': return 'Щажу «' + nm + '»: пусть уходят и помнят, кто их отпустил.';
    case 'destroy': return 'Добиваю «' + nm + '»: их знамя больше не поднимется.';
    case 'submit': return 'Требую, чтобы «' + nm + '» склонилась передо мной и служила мне.';
  }
  return '';
};
G.UI.fwBar = function (st, id) {
  var F = FW.F[id], n = FW.str(st, id), out = '';
  for (var i = 0; i < F.max; i++) out += '<span style="display:inline-block;width:' + Math.max(8, Math.floor(110 / F.max)) + 'px;height:7px;margin-right:2px;border:1px solid var(--line2,#3f3748);background:' + (i < n ? 'var(--acc,#961a23)' : 'transparent') + '"></span>';
  return '<span data-fwbar="' + id + '" title="сила ' + n + '/' + F.max + '">' + out + '</span> <span class="muted" style="font-size:.8em">сила ' + n + '/' + F.max + '</span>';
};
G.UI.fwCard = function (st, id, inCombat) {
  var fac = G.W.factions[id]; if (!fac) return '';
  var s = FW.status(st, id), b = [], h = '', chip = { calm: '', war: ' bad', broken: ' good', vassal: ' good', gone: '' }[s];
  h += '<div class="card" data-fw="' + id + '"' + (s === 'gone' ? ' style="opacity:.62"' : '') + '><b>⚑ ' + esc(fac.name) + '</b> <span class="chip' + chip + '">' + esc(s === 'calm' ? G.AL.reaction(st, id) : FW.ST[s]) + '</span>';
  if (id === 'cult') { // the sect of the «Тьма» tab
    h += '<div style="font-size:.88em;margin-top:4px">' + esc(fac.desc) + '</div>';
    h += s === 'gone' ? note('† Уничтожены вместе с сектой.') : note('Это тайная секта: говорить с ней, вступать, предавать и уничтожать — во вкладке «Тьма».') + (inCombat ? '' : btn('fwdark', '1', '☾ Открыть «Тьму»'));
    return h + '</div>';
  }
  var F = FW.F[id], x = FW.get(st, id) || { hits: {} }, hd = FW.head(id), dead = hd && FW.dead(st, hd.id);
  h += '<div class="muted" style="font-size:.8em;margin-top:2px">' + (hd ? 'Глава: ' + esc(hd.name) + (dead ? ' †' : '') + ' · ' : '') + esc(regs(F)) + '</div>';
  if (s === 'gone') { h += '<p style="margin:6px 0 0;font-size:.88em">† Уничтожена героем на ' + x.end + '-й день. ' + esc(cap(F.heir)) + '.</p>'; return h + '</div>'; }
  h += '<div style="margin:6px 0 2px">' + G.UI.fwBar(st, id) + '</div>';
  h += '<div style="font-size:.86em">' + esc(fac.desc) + '</div>';
  if (s === 'war' || s === 'calm' || s === 'vassal') {
    var open = F.weak.filter(function (y) { return !y.s || Object.prototype.hasOwnProperty.call(x.hits, y.id); }), hidden = F.weak.length - open.length;
    h += '<div style="font-size:.84em;margin-top:6px"><b>Слабые места</b><ul style="margin:2px 0 0;padding-left:16px">' + open.map(function (y) {
      var used = Object.prototype.hasOwnProperty.call(x.hits, y.id);
      return '<li' + (used ? ' style="opacity:.55;text-decoration:line-through"' : '') + '>' + esc(cap(y.t)) + (y.n > 1 ? ' <span class="muted">(сильный удар)</span>' : '') + (y.npc && FW.dead(st, y.npc) && !used ? ' †' : '') +
        (s === 'war' && !used && !inCombat ? ' <button class="btn small" data-fwsay="' + esc(id + ':blow:' + y.id) + '" style="padding:1px 8px;min-height:0;font-size:.82em;margin:2px 0 0 4px;vertical-align:baseline">⚔ Ударить</button>' : '') + '</li>'; }).join('') +
      (hidden ? '<li class="muted">' + (hidden === 1 ? 'Ещё одна тайна — её' : 'Ещё ' + hidden + ' тайны — их') + ' предстоит раскрыть в игре</li>' : '') + '</ul></div>';
  }
  if (s === 'war') { h += note('Их ответ: ' + esc(F.strike) + '.' + (names(st, F.rival) ? ' Их враги могут помочь тебе: ' + esc(names(st, F.rival)) + '.' : '') + (names(st, F.ally) ? ' За них вступятся: ' + esc(names(st, F.ally)) + '.' : '')); b.push(btn('fwsay', id + ':blow', 'Нанести удар')); b.push(btn('fwsay', id + ':peace', 'Искать мира')); }
  if (s === 'calm' || s === 'vassal') b.push(btn('fwwar', id, 'Выступить против', true));
  if (s === 'broken') { h += note('Сломлена: люди разбегаются' + (dead ? ', глава мёртв' : ', глава прячется') + '. Решай их судьбу.'); b.push(btn('fwend', id + ':destroy', '† Добить', true)); b.push(btn('fwsay', id + ':submit', '⚑ Подчинить')); b.push(btn('fwsay', id + ':spare', '☮ Пощадить')); }
  if (b.length && !inCombat) h += '<div style="margin-top:4px">' + b.join('') + '</div>';
  return h + '</div>';
};
G.UI.fwTab = function (st) {
  var inCombat = !!st.combat, pri = { war: 0, broken: 1, vassal: 2, calm: 4, gone: 6 };
  var ids = FW.ALL.slice().sort(function (a, b) { var sa = FW.status(st, a), sb = FW.status(st, b), ha = FW.F[a] && FW.F[a].regions.indexOf(st.region) >= 0 && sa === 'calm' ? -1 : 0, hb = FW.F[b] && FW.F[b].regions.indexOf(st.region) >= 0 && sb === 'calm' ? -1 : 0; return (pri[sa] + ha) - (pri[sb] + hb); });
  var wars = FW.IDS.filter(function (id) { return FW.status(st, id) === 'war'; }).length, gone = FW.ALL.filter(function (id) { return FW.gone(st, id); }).length;
  var out = note('Любую фракцию можно сломить ударами по её слабым местам: глава, деньги, крепость, тайны. Каждый удар — дело в игре, не одним ходом; смерть главы и победы над их людьми в бою засчитываются сами. Без сил фракция сломлена: добей её — навсегда, её лавки закроются, — подчини себе или пощади.' + (wars || gone ? ' Сейчас: войн — ' + wars + ', уничтожено — ' + gone + '.' : ''));
  return out + ids.map(function (id) { return G.UI.fwCard(st, id, inCombat); }).join('');
};
G.UI.fwBind = function (m) {
  var st = G.UI.st, send = function (text) { G.DM.autosave(st); G.UI.closeModals(); G.UI.send(text); };
  m.querySelectorAll('[data-fwsay]').forEach(function (b) { b.onclick = function () { var p = b.dataset.fwsay.split(':'), t = G.UI.fwSay(st, p[0], p[1], p[2]); if (t) send(t); }; });
  m.querySelectorAll('[data-fwwar]').forEach(function (b) { b.onclick = function () { var id = b.dataset.fwwar, F = FW.F[id], al = names(st, F.ally);
    G.UI.confirm('Открытая война с «' + FW.name(id) + '». Их отношение к тебе упадёт' + (al ? ', а ' + al + ' охладеют' : '') + '. Они будут мстить: ' + F.strike + '. Начать?', function () { send(G.UI.fwSay(st, id, 'war')); }); }; });
  m.querySelectorAll('[data-fwend]').forEach(function (b) { b.onclick = function () { var id = b.dataset.fwend.split(':')[0], F = FW.F[id], al = names(st, F.ally), rv = names(st, F.rival);
    G.UI.confirm('Уничтожить «' + FW.name(id) + '» навсегда? Её не возродить, её лавки закроются' + (al ? ', ' + al + ' охладеют' : '') + (rv ? ', ' + rv + ' потеплеют' : '') + '.', function () { send(G.UI.fwSay(st, id, 'destroy')); }); }; });
  m.querySelectorAll('[data-fwdark]').forEach(function (b) { b.onclick = function () { G.UI.journal('dark'); }; });
};
// the journal: a «Фракции» tab after «Тьма» (or «Знакомые»)
var addTab = function (m, on) {
  var tabs = m && m.querySelector('.tabs'); if (!tabs || tabs.querySelector('[data-tab="fw"]')) return;
  if (on) tabs.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
  var at = tabs.querySelector('[data-tab="dark"]') || tabs.querySelector('[data-tab="npc"]'), html = '<button data-tab="fw" class="' + (on ? 'on' : '') + '">Фракции</button>';
  if (at) at.insertAdjacentHTML('afterend', html); else tabs.insertAdjacentHTML('beforeend', html);
  var fb = tabs.querySelector('[data-tab="fw"]'); fb.onclick = function () { G.UI.journal('fw'); };
  if (on) tabs.scrollLeft = Math.max(0, fb.offsetLeft - tabs.offsetLeft - 40);
};
var _j = G.UI.journal;
G.UI.journal = function (tab) {
  var st = G.UI.st; if (tab !== 'fw' || !st || !st.pc) { var r = _j.apply(this, arguments); addTab(G.UI.topModal, false); return r; }
  _j.call(this, 'power'); var m = G.UI.topModal, sc = m && m.querySelector('.scroll'), tabs = sc && sc.querySelector('.tabs'); if (!tabs) return;
  tabs.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
  Array.prototype.slice.call(sc.childNodes).forEach(function (n) { if (n !== tabs) n.remove(); });
  tabs.insertAdjacentHTML('afterend', '<div data-fwbody>' + G.UI.fwTab(st) + '</div>'); addTab(m, true); G.UI.fwBind(m);
};
// the sheet: «⚑ Фракции» next to «☾ Тьма»
var _sh = G.UI.sheet;
G.UI.sheet = function () {
  var r = _sh.apply(this, arguments);
  try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || st.combat || m.querySelector('#bFw')) return r;
    var at = m.querySelector('#bDark') || m.querySelector('#bMx') || m.querySelector('#bWard') || m.querySelector('#bLook');
    if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bFw" style="margin-top:8px">⚑ Фракции</button>'); m.querySelector('#bFw').onclick = function () { G.UI.journal('fw'); }; }
  } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
})();
