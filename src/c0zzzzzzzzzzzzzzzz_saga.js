// c0zzzzzzzzzzzzzzzz_saga: v0.7.0 the story on screen.
//  - Journal tab «Сюжет» (opens first): the focus and its next step, the open threads (pin one with 📌), active quests to pin,
//    the «Книга хроники» chapters, the tempo, what the master's memory holds.
//  - A thin «📌 цель · следующий шаг» line under the top bar (tap → «Сюжет»); can be hidden in the settings.
//  - «🗣 собеседник» over the input while a conversation goes on (tap → the person's card).
//  - «О чём говорили» and the threads with a person in the «Знакомые» cards.
//  - Settings: «Память мастера» (Обычная / Большая / Максимальная) and the focus line toggle.
(function () {
var SG = G.SG, MEM = G.MEM, DLG = G.DLG;
var $q = function (s, r) { return (r || document).querySelector(s); };
G.UI.sagaCss = function () {
  if (document.getElementById('sagacss')) return;
  var s = document.createElement('style'); s.id = 'sagacss';
  s.textContent = '#focusbar{display:flex;align-items:center;gap:6px;padding:3px 10px;font-size:.78em;color:#bcb09b;border-bottom:1px solid rgba(207,195,170,.18);background:rgba(0,0,0,.18);cursor:pointer;min-height:24px}' +
    '#focusbar .fb-t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#focusbar b{color:#e8dcc4;font-weight:600}' +
    '#talkbar{display:flex;align-items:center;gap:8px;padding:2px 10px;font-size:.8em;color:#bcb09b;cursor:pointer}#talkbar .tb-f{flex:none;line-height:0}#talkbar .tb-t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.sgth{display:flex;gap:8px;align-items:flex-start}.sgth .sg-i{flex:none;font-size:1.15em;line-height:1.3}.sgth .sg-b{flex:1;min-width:0}.sgpin{flex:none;min-width:40px;min-height:36px}' +
    '.sgch summary{cursor:pointer;padding:6px 0}.sgch p{margin:4px 0 10px}.sgfocus{border-color:#8a6d3b}.sgtalk{font-size:.84em;margin:4px 0;padding-left:8px;border-left:2px solid #3a3242}';
  document.head.appendChild(s);
};
var age = function (st, t) { var n = (st.turn || 0) - (t || 0); return n <= 0 ? 'только что' : n + ' ' + G.CX.plural(n, 'ход', 'хода', 'ходов') + ' назад'; };
G.UI.sagaFocusHtml = function (st) {
  var f = SG.focus(st);
  if (!f) return '<div class="card sgfocus"><div class="muted" style="font-size:.8em">📌 Сейчас главное</div><p style="margin:4px 0">Ничего не выбрано. Возьмись за дело, дай обещание или просто живи — история сама найдёт тебя. Любую нить или задание можно отметить 📌, чтобы мастер держал их в центре.</p></div>';
  return '<div class="card sgfocus"><div class="muted" style="font-size:.8em">📌 Сейчас главное · ' + (f.pin ? 'выбрано тобой' : 'по последним событиям') + '</div><b>' + esc(G.N.fixText(f.title)) + '</b>' +
    (f.step ? '<div style="margin-top:4px">' + (f.k === 'q' ? 'Следующий шаг: ' : '') + esc(G.N.fixText(f.step)) + (f.where ? ' <span class="muted">(' + esc(f.where) + ')</span>' : '') + '</div>' : '') +
    (f.pin ? '<button class="btn small ghost" data-sgpin="" style="margin-top:8px">Снять отметку</button>' : '') + '</div>';
};
G.UI.sagaTab = function (st) {
  SG.ensure(st); MEM.ensure(st);
  var f = SG.focus(st), ph = SG.PHASES[SG.phase(st)], open = SG.open(st).filter(function (t) { return !t.hid; }), closed = SG.ensure(st).th.filter(function (t) { return t.st !== 'open' && !t.hid; }).slice(-12).reverse();
  var pinned = function (k, id) { return f && f.pin && f.k === k && f.id === id; };
  var h = G.UI.sagaFocusHtml(st) + '<p class="muted" style="font-size:.8em;margin:2px 0 10px">Темп истории: <b>' + esc(ph[0]) + '</b></p>';
  h += '<h3>Нити</h3>' + (open.length ? open.slice().reverse().map(function (t) { var K = SG.KINDS[t.kind] || SG.KINDS.hook;
    return '<div class="card sgth" data-sgth="' + esc(t.id) + '"><span class="sg-i">' + K.icon + '</span><div class="sg-b"><span class="muted" style="font-size:.78em">' + esc(K.ru) + (t.who ? ' · ' + esc(t.who) : '') + ' · день ' + (t.d || 1) + '</span><br>' + esc(G.N.fixText(t.s)) + (t.note ? '<br><span class="muted" style="font-size:.82em">' + esc(t.note) + '</span>' : '') + '</div>' +
      (pinned('t', t.id) ? '<span class="chip good" style="flex:none">📌</span>' : '<button class="btn small ghost sgpin" data-sgpin="t:' + esc(t.id) + '" title="Сделать главным">📌</button>') + '</div>'; }).join('') : '<p class="muted">Обещания, долги, загадки и угрозы появятся здесь, когда история их создаст.</p>');
  if (closed.length) h += '<details class="sgch"><summary class="muted">Закрытые нити (' + closed.length + ')</summary>' + closed.map(function (t) { var K = SG.KINDS[t.kind] || SG.KINDS.hook; return '<div class="p-sys">' + (t.st === 'done' ? '✔ ' : t.st === 'fail' ? '✗ ' : '… ') + esc(K.ru) + ': ' + esc(G.N.fixText(t.s)) + (t.how ? ' — ' + esc(t.how) : t.st === 'lost' ? ' — забыто' : '') + '</div>'; }).join('') + '</details>';
  var act = Object.keys(st.quests || {}).filter(function (k) { return st.quests[k] && st.quests[k].state === 'active'; });
  if (act.length) h += '<h3>Задания</h3>' + act.map(function (k) { var q = SG.questStep(st, k); return '<div class="card sgth"><span class="sg-i">' + (q.line ? '✠' : '📜') + '</span><div class="sg-b"><b>' + esc(G.N.fixText(q.title)) + '</b>' + (q.step ? '<br><span class="muted" style="font-size:.84em">' + esc(G.N.fixText(q.step)) + '</span>' : '') + '</div>' + (pinned('q', k) ? '<span class="chip good" style="flex:none">📌</span>' : '<button class="btn small ghost sgpin" data-sgpin="q:' + esc(k) + '" title="Сделать главным">📌</button>') + '</div>'; }).join('');
  var ch = MEM.ensure(st).ch;
  h += '<h3>Книга хроники</h3>' + (ch.length ? ch.map(function (c, i) { return '<details class="sgch"' + (i === ch.length - 1 ? ' open' : '') + '><summary><b>Глава ' + c.n + '. ' + esc(c.title) + '</b> <span class="muted" style="font-size:.8em">' + (c.d0 === c.d1 ? 'день ' + c.d1 : 'дни ' + c.d0 + '–' + c.d1) + '</span></summary><p>' + esc(G.GN.fix(st.pc, G.N.fixText(c.s))) + '</p></details>'; }).join('') + '<p class="muted" style="font-size:.82em">Глава ' + (ch[ch.length - 1].n + 1) + ' пишется сейчас…</p>' : '<p class="muted">Первая глава закроется через несколько ходов: мастер сам запишет, что произошло.</p>');
  var L = MEM.L(); h += '<p class="muted" style="font-size:.78em;margin-top:14px">🧠 Память мастера: ' + esc(L.ru.toLowerCase()) + (MEM.capped() && MEM.capped() !== MEM.pick() ? ' (урезана: модель не вместила больше)' : '') + ' · в архиве ' + MEM.ensure(st).arch.length + ' ' + G.CX.plural(MEM.ensure(st).arch.length, 'эпизод', 'эпизода', 'эпизодов') + ' · глав ' + ch.length + '. Изменить — в настройках.</p>';
  return h;
};
G.UI.sagaBind = function (m) {
  var st = G.UI.st; if (!m) return;
  m.querySelectorAll('[data-sgpin]').forEach(function (b) { b.onclick = function () { var v = b.dataset.sgpin, ok = v ? SG.pin(st, v.split(':')[0], v.split(':').slice(1).join(':')) : SG.pin(st, null); if (ok) { G.UI.toast(v ? '📌 Теперь это главное: мастер будет держать эту нить в центре' : 'Отметка снята'); G.DM.autosave(st); } G.UI.journal('saga'); G.UI.renderFocus(); }; });
};
// journal: «Сюжет» first, and the default tab (the top bar passed a click event as the tab before)
var _j = G.UI.journal;
G.UI.journal = function (tab) {
  var st = G.UI.st; if (typeof tab !== 'string' || !tab) tab = 'saga';
  if (tab !== 'saga' || !st || !st.pc) { var r = _j.call(this, tab); G.UI.sagaAddTab(G.UI.topModal, false); return r; }
  _j.call(this, 'power'); var m = G.UI.topModal, sc = m && m.querySelector('.scroll'), tabs = sc && sc.querySelector('.tabs'); if (!tabs) return;
  tabs.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
  Array.prototype.slice.call(sc.childNodes).forEach(function (n) { if (n !== tabs) n.remove(); });
  G.UI.sagaCss(); tabs.insertAdjacentHTML('afterend', '<div data-sgbody>' + G.UI.sagaTab(st) + '</div>'); G.UI.sagaAddTab(m, true); G.UI.sagaBind(m); tabs.scrollLeft = 0;
};
G.UI.sagaAddTab = function (m, on) {
  var tabs = m && m.querySelector('.tabs'); if (!tabs || tabs.querySelector('[data-tab="saga"]')) return;
  tabs.insertAdjacentHTML('afterbegin', '<button data-tab="saga" class="' + (on ? 'on' : '') + '">Сюжет</button>');
  tabs.querySelector('[data-tab="saga"]').onclick = function () { G.UI.journal('saga'); };
};
// the focus line under the top bar
G.UI.focusOn = function () { return G.getJSON('dq_focusbar', true) !== false; };
G.UI.renderFocus = function () {
  var st = G.UI.st, top = document.getElementById('top'); if (!st || !st.pc || !top) return;
  var bar = document.getElementById('focusbar'), f = G.UI.focusOn() && !st.ended ? SG.focus(st) : null;
  if (!f) { if (bar) bar.remove(); return; }
  G.UI.sagaCss(); if (!bar) { top.insertAdjacentHTML('afterend', '<div id="focusbar" role="button" title="Сюжет: цель и нити"></div>'); bar = document.getElementById('focusbar'); bar.onclick = function () { G.UI.journal('saga'); }; }
  bar.innerHTML = '<span>📌</span><span class="fb-t"><b>' + esc(G.N.fixText(f.title)) + '</b>' + (f.step ? ' · ' + esc(G.N.fixText(f.step)) : '') + '</span>';
};
var _rg = G.UI.renderGame; G.UI.renderGame = function () { var r = _rg.apply(this, arguments); try { G.UI.renderFocus(); } catch (e) { if (G.DEBUG) throw e; } return r; };
// the person in the conversation, over the input
G.UI.talkBarHtml = function (st) {
  if (!st || st.combat || st.scene || st.pendingRoll || st.ended) return ''; var c = DLG.cur(st, 0); if (!c) return ''; // spoken to in the last turn
  var o = DLG.card(st, c), e = (G.NP.known(st).filter(function (x) { return x.alias === c.al; })[0]) || { name: o.name, role: o.role };
  return '<div id="talkbar" data-npcintro="' + esc(c.al) + '" title="Собеседник"><span class="tb-f">' + G.NP.svg(st, { name: e.name, role: e.role, look: e.look }, 24) + '</span><span class="tb-t">🗣 <b>' + esc(o.name) + '</b> · ' + esc(DLG.mood(o.rel, o.fem)) + '</span></div>';
};
var _ri = G.UI.renderInput; G.UI.renderInput = function () {
  var r = _ri.apply(this, arguments);
  try { var st = G.UI.st, row = document.getElementById('inrow'), old = document.getElementById('talkbar'); if (old) old.remove(); var h = G.UI.talkBarHtml(st); if (h && row) { G.UI.sagaCss(); row.insertAdjacentHTML('beforebegin', h); if (G.UI.npcBind) G.UI.npcBind(document.getElementById('bottom')); } } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
// «Знакомые»: what was said, the threads with the person
G.UI.npcTalksHtml = function (st, al, max) {
  var l = DLG.talks(st, al).slice(-(max || 6)).reverse(); if (!l.length) return '';
  return l.map(function (x) { return '<div class="sgtalk"><span class="muted">день ' + x.d + (x.r ? ', ' + esc(x.r) : '') + '</span>' + (x.q ? '<br>Ты: «' + esc(x.q) + '»' : '') + (x.a ? '<br>— ' + esc(x.a) : '') + '</div>'; }).join('');
};
G.UI.npcThreadsHtml = function (st, al) { var th = SG.open(st).filter(function (t) { return !t.hid && t.who && G.NP.alias(t.who) === al; }); return th.length ? th.map(function (t) { return '<div class="sgtalk">' + (SG.KINDS[t.kind] || SG.KINDS.hook).icon + ' ' + esc(G.N.fixText(t.s)) + '</div>'; }).join('') : ''; };
G.UI.npcMore = function (e) {
  var st = G.UI.st; if (!st || !e) return ''; var t = G.UI.npcTalksHtml(st, e.alias, 8), th = G.UI.npcThreadsHtml(st, e.alias);
  return (th ? '<h3>Нити</h3>' + th : '') + (t ? '<h3>О чём говорили (' + DLG.talks(st, e.alias).length + ')</h3>' + t : '');
};
var _card = G.UI.npcCard; G.UI.npcCard = function (e) {
  var h = _card.apply(this, arguments), st = G.UI.st; if (!st || !e) return h;
  try { var n = DLG.talks(st, e.alias).length, th = G.UI.npcThreadsHtml(st, e.alias); if (!n && !th) return h;
    var add = '<details style="margin-top:6px;font-size:.92em"><summary class="muted">' + (n ? '💬 О чём говорили (' + n + ')' : '🧵 Нити') + '</summary>' + th + G.UI.npcTalksHtml(st, e.alias, 4) + '</details>';
    return h.replace(/<\/div><\/div>$/, add + '</div></div>'); } catch (x) { if (G.DEBUG) throw x; return h; }
};
// settings: the master's memory and the focus line
var _set = G.UI.settings; G.UI.settings = function () {
  var r = _set.apply(this, arguments);
  try { var m = G.UI.topModal, at = m && (m.querySelector('#ai') || m.querySelector('.scroll')); if (!m || m.querySelector('#memset')) return r;
    var cur = MEM.pick(), cap = MEM.capped(), btn = function (k) { var L = MEM.LEVELS[k]; return '<button class="btn small' + (k === cur ? ' red' : '') + '" data-mem="' + k + '" title="' + L.ru + '" style="flex:1 1 0;min-width:0;padding-left:4px;padding-right:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (k === 'max' ? 'Макс.' : L.ru) + '</button>'; };
    var html = '<div id="memset" style="margin:6px 0 12px"><b>Память мастера</b><div style="display:flex;gap:6px;margin:6px 0">' + MEM.ORDER.map(btn).join('') + '</div><p class="muted" id="memabout" style="margin:2px 0">' + esc(MEM.LEVELS[cur].about) + '. Сверх этого мастер всегда помнит летопись, главы «Книги хроники», нити и прошлые разговоры, а давние эпизоды вспоминает по теме хода.' + (cap && cap !== cur ? ' Сейчас урезана до «' + MEM.LEVELS[cap].ru.toLowerCase() + '»: выбранная модель не вместила больше.' : '') + '</p>' +
      '<button class="btn" id="fbset" style="margin-top:6px">' + (G.UI.focusOn() ? 'Цель над историей: показывать' : 'Цель над историей: скрыта') + '</button></div>';
    if (at && at.id === 'ai') at.insertAdjacentHTML('beforebegin', html); else if (at) at.insertAdjacentHTML('beforeend', html);
    m.querySelectorAll('[data-mem]').forEach(function (b) { b.onclick = function () { MEM.set(b.dataset.mem); m.querySelectorAll('[data-mem]').forEach(function (x) { x.classList.toggle('red', x === b); }); var ab = m.querySelector('#memabout'); if (ab) ab.textContent = MEM.LEVELS[b.dataset.mem].about + '. Сверх этого мастер всегда помнит летопись, главы «Книги хроники», нити и прошлые разговоры, а давние эпизоды вспоминает по теме хода.'; G.UI.toast('Память мастера: ' + MEM.LEVELS[b.dataset.mem].ru.toLowerCase()); }; });
    var fb = m.querySelector('#fbset'); if (fb) fb.onclick = function () { var on = !G.UI.focusOn(); G.setJSON('dq_focusbar', on); fb.textContent = on ? 'Цель над историей: показывать' : 'Цель над историей: скрыта'; G.UI.renderFocus(); };
  } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
})();
