// c0zzzzzzzzzzzzzzzzzzzz_games: v0.9.0 the «🎲 Корчма» table.
//  - Choose the game (кости, на локтях, кто кого перепьёт, байки), the person to play against (the residents of this place:
//    how good they look at it, how much they can lose today) and the stake (gold or a favour) — and play: three dice to tap and
//    re-roll (or to cheat with), the arm-wrestling bar and strength, mugs and how drunk you both are, three tales for the room.
//  - Opens from the menu, the sheet, the trade bar, by typing «сыграю в кости…», or when the master offers a game. Leaving the
//    table in the middle of a game loses it.
(function () {
var esc = G.esc, TG = G.TG, FK = G.FK;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var B = function (attrs, label, why, cls, style) { return '<button class="btn small' + (cls ? ' ' + cls : '') + '" ' + attrs + (why ? ' disabled title="' + esc(why) + '"' : '') + ' style="margin:4px 6px 0 0;min-height:0;padding:6px 12px;' + (style || '') + '">' + label + '</button>'; };
var SKILL = ['новичок', 'новичок', 'так себе', 'умеет', 'силён', 'мастер', 'мастер'];
var skillWord = function (p, k) { var s = TG.stat(p, k); return SKILL[G.clamp(s + 1, 0, 6)].replace('силён', p.g === 'f' ? 'сильна' : 'силён'); };
// a die with pips
var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
var die = function (v, mark, attrs, small) { var s = small ? 34 : 50, cells = ''; for (var i = 0; i < 9; i++) cells += '<span style="display:flex;align-items:center;justify-content:center">' + (PIPS[v].indexOf(i) >= 0 ? '<i style="display:block;width:' + (small ? 6 : 9) + 'px;height:' + (small ? 6 : 9) + 'px;border-radius:50%;background:#2a1d14"></i>' : '') + '</span>'; return '<span ' + (attrs || '') + ' style="display:inline-grid;grid-template:repeat(3,1fr)/repeat(3,1fr);width:' + s + 'px;height:' + s + 'px;margin:4px;padding:' + (small ? 3 : 5) + 'px;box-sizing:border-box;border-radius:8px;background:' + (mark ? '#f3d58a' : '#e9dfc8') + ';border:3px solid ' + (mark ? '#e8a33c' : '#8b7b62') + ';box-shadow:0 2px 0 #0006;cursor:pointer;vertical-align:middle">' + cells + '</span>'; };
var meter = function (n, max, on, off) { var s = ''; for (var i = 0; i < max; i++) s += i < n ? on : off; return s; };
G.UI._tg = { kind: 'dice', vs: '', stake: { gold: 5 }, mask: [false, false, false] };
G.UI.tavern = function (kind, vs) {
  var st = G.UI.st; if (!st || !st.pc) return; var w = TG.where(st); if (!w.ok && !(st.game && !st.game.done)) { G.UI.toast(cap(w.why)); return; }
  var U = G.UI._tg; if (kind && TG.KINDS[kind]) U.kind = kind; if (vs) U.vs = vs; U.mask = [false, false, false];
  if (st.game && st.game.done) st.game = null;
  document.querySelectorAll('.modal.tavernm').forEach(function (x) { x.remove(); });
  var m = G.UI.modal('🎲 ' + cap(w.name || 'корчма'), '', function () { if (st.game && !st.game.done) { TG.close(st); G.UI.toast('Ты встаёшь из-за стола — партия проиграна'); } else st.game = null; G.DM.autosave(st); if (G.UI.renderGame) G.UI.renderGame(); });
  m.classList.add('tavernm'); var body = m.querySelector('.scroll') || m;
  var redraw = function () { body.innerHTML = st.game ? G.UI.tgPlayHtml(st) : G.UI.tgSetupHtml(st); bind(); };
  var after = function (r) { if (!r.ok) { G.UI.toast(cap(r.why || 'не вышло')); return; } G.DM.autosave(st); if (r.res !== undefined && G.UI.renderTop) G.UI.renderTop(); redraw(); };
  var bind = function () {
    var all = function (s, f) { body.querySelectorAll(s).forEach(function (b) { b.onclick = function () { if (!b.disabled) f(b); }; }); }, q = function (s) { return body.querySelector(s); };
    all('[data-tgk]', function (b) { U.kind = b.dataset.tgk; redraw(); });
    all('[data-tgvs]', function (b) { U.vs = b.dataset.tgvs; redraw(); });
    all('[data-tgst]', function (b) { var v = b.dataset.tgst; U.stake = v === 'favor' ? { favor: 1 } : { gold: +v }; redraw(); });
    if (q('#tgGo')) q('#tgGo').onclick = function () { var r = TG.open(st, U.kind, U.vs, U.stake); U.mask = [false, false, false]; after(r); };
    all('[data-tgdie]', function (b) { if (!st.game || st.game.done) return; var i = +b.dataset.tgdie; U.mask[i] = !U.mask[i]; redraw(); });
    if (q('#tgRe')) q('#tgRe').onclick = function () { after(TG.act(st, 'reroll', { mask: U.mask })); };
    if (q('#tgCheat')) q('#tgCheat').onclick = function () { after(TG.act(st, 'reroll', { mask: U.mask, cheat: true })); };
    if (q('#tgKeep')) q('#tgKeep').onclick = function () { after(TG.act(st, 'keep')); };
    all('[data-tga]', function (b) { after(TG.act(st, b.dataset.tga)); });
    if (q('#tgQuit')) q('#tgQuit').onclick = function () { G.UI.confirm('Сдаться? Ставка уйдёт сопернику.', function () { after(TG.act(st, 'quit')); }); };
    if (q('#tgAgain')) q('#tgAgain').onclick = function () { var g = st.game; st.game = null; U.mask = [false, false, false]; var r = TG.open(st, g.kind, g.opp, g.stake); if (!r.ok) { G.UI.toast(cap(r.why)); redraw(); return; } after(r); };
    if (q('#tgNew')) q('#tgNew').onclick = function () { st.game = null; redraw(); };
    if (q('#tgLeave')) q('#tgLeave').onclick = function () { st.game = null; m.remove(); G.DM.autosave(st); if (G.UI.renderGame) G.UI.renderGame(); };
  };
  redraw(); return m;
};
G.UI.tgName = function (st, p) { return FK.met(st, p) ? p.n : cap(p.r) + (p.a ? ', ' + p.a + ' ' + G.plural(p.a, 'год', 'года', 'лет') : ''); };
G.UI.tgSetupHtml = function (st) {
  var U = G.UI._tg, c = st.pc, w = TG.where(st), out = '';
  if (!w.ok) return note(cap(w.why) + '.');
  out += '<div class="muted" style="font-size:.84em">У тебя ' + (c.gold || 0) + ' зол.</div><h3 style="margin:8px 0 4px">Во что играем</h3>';
  out += TG.KIND_KEYS.map(function (k) { var K = TG.KINDS[k], on = U.kind === k; return '<button class="btn small" data-tgk="' + k + '" style="display:block;width:100%;text-align:left;margin:4px 0;padding:6px 10px;min-height:0' + (on ? ';border-color:#e8c27a;background:#2a2218;color:#e8cfa0' : '') + '">' + K.icon + ' <b>' + esc(K.ru) + '</b><div class="muted" style="font-size:.8em;font-weight:normal">' + esc(cap(K.fx)) + '</div></button>'; }).join('');
  var ops = TG.opps(st); out += '<h3 style="margin:10px 0 4px">С кем</h3>';
  if (!ops.length) return out + note('За столами никого из здешних.');
  if (!ops.some(function (p) { return p.id === U.vs; })) { var first = ops.filter(function (p) { return !TG.refuse(st, p, null); })[0]; U.vs = first ? first.id : ops[0].id; }
  out += ops.map(function (p) { var why = TG.refuse(st, p, null), on = U.vs === p.id, pr = TG.purse(st, p);
    return '<button data-tgvs="' + esc(p.id) + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + ' class="btn small" style="display:flex;gap:8px;align-items:center;width:100%;text-align:left;margin:4px 0;padding:5px 8px;min-height:0' + (on ? ';border-color:#e8c27a;background:#2a2218' : '') + '"><span style="flex:none;line-height:0">' + G.UI.npcFace({ name: p.n }, 36) + '</span><span style="flex:1;min-width:0;font-size:.86em"><b>' + esc(G.UI.tgName(st, p)) + '</b>' + (FK.met(st, p) ? ' <span class="muted">· ' + esc(p.r) + '</span>' : '') + '<br><span class="muted">' + esc(TG.KINDS[U.kind].ru) + ': ' + esc(skillWord(p, U.kind)) + ' · ставит до ' + pr + ' зол.' + (why ? ' · ' + esc(why) : '') + '</span></span></button>'; }).join('');
  var p = FK.byId(st, U.vs), pr = p ? TG.purse(st, p) : 0;
  out += '<h3 style="margin:10px 0 4px">Ставка</h3><div>' + TG.STAKES.map(function (v) { var why = v > (c.gold || 0) ? 'у тебя ' + (c.gold || 0) + ' зол.' : v > pr ? 'больше не поставит' : '', on = U.stake.gold === v; return B('data-tgst="' + v + '"', v + ' зол.', why, '', on ? 'border-color:#e8c27a;background:#2a2218;color:#e8cfa0' : ''); }).join('') +
    B('data-tgst="favor"', '🤝 На услугу', p && FK.rel(st, p).rel < 0 ? 'не станет играть с тобой на услугу' : '', '', U.stake.favor ? 'border-color:#e8c27a;background:#2a2218;color:#e8cfa0' : '') + '</div>';
  out += note('«На услугу»: проигравший должен победителю одну услугу. Тот, кто должен тебе, охотнее пойдёт к тебе на службу.');
  var why = p ? TG.refuse(st, p, U.stake) : 'не с кем'; out += '<button class="btn" id="tgGo" style="width:100%;margin-top:6px"' + (why ? ' disabled' : '') + '>' + TG.KINDS[U.kind].icon + ' Сесть за стол</button>' + (why ? '<div class="muted" style="font-size:.78em;color:#c9a27a;margin-top:4px">' + esc(cap(why)) + '</div>' : '');
  return out;
};
G.UI.tgPlayHtml = function (st) {
  var g = st.game, U = G.UI._tg, p = TG.opp(st, g), K = TG.KINDS[g.kind], out = '', nm = p ? G.UI.tgName(st, p) : '—', f = p ? FK.forms(p.f) : [nm], fn = p ? p.f : nm;
  out += '<div style="display:flex;gap:8px;align-items:center" data-tghead><span style="line-height:0">' + (p ? G.UI.npcFace({ name: p.n }, 44) : '') + '</span><div style="flex:1;min-width:0;font-size:.86em"><b>' + K.icon + ' ' + esc(K.ru) + '</b><br>Соперни' + (p && p.g === 'f' ? 'ца' : 'к') + ': ' + esc(nm) + '<br><span class="muted">Ставка: ' + (g.stake.favor ? 'услуга' : g.stake.gold + ' зол.') + ' · у тебя ' + (st.pc.gold || 0) + ' зол.</span></div></div>';
  if (g.kind === 'dice') {
    out += '<div style="margin-top:10px;font-size:.86em">Твои кости:</div><div data-tgdice>' + g.h.map(function (v, i) { return die(v, !g.done && U.mask[i], 'data-tgdie="' + i + '"'); }).join('') + ' <b style="font-size:.9em">' + esc(TG.dname(g.h)) + '</b></div>';
    if (g.o) out += '<div style="font-size:.86em">' + esc(cap(fn)) + ':</div><div data-tgodice>' + g.o.map(function (v) { return die(v, false, '', true); }).join('') + ' <b style="font-size:.9em">' + esc(TG.dname(g.o)) + '</b></div>';
    if (!g.done) { var any = U.mask.some(Boolean); out += note('Коснись костей, которые хочешь перебросить (один раз). Тройка бьёт стрит (три подряд), стрит — пару, пара — сумму. Схитрить: ловкость рук против глаз соперника; поймают — позор и штраф.') + '<div>' + B('id="tgRe"', '↻ Перебросить', any ? '' : 'отметь кости') + B('id="tgCheat"', '🤫 Перебросить и схитрить', any ? '' : 'отметь кости') + B('id="tgKeep"', '✋ Оставить как есть') + '</div>'; }
  }
  if (g.kind === 'arm') {
    var cells = ''; for (var i = -5; i <= 5; i++) cells += '<span style="flex:1;height:18px;' + (i === 0 ? 'border-left:2px solid #e8c27a;' : '') + 'background:' + (i === g.pos ? '#e8c27a' : i < 0 ? '#3b2222' : '#22301f') + ';border-radius:3px;margin:0 1px"></span>';
    out += '<div style="margin-top:12px;font-size:.8em;display:flex;justify-content:space-between"><span>◀ твоя рука ложится</span><span>рука ' + esc(f[1] || fn) + ' ложится ▶</span></div><div style="display:flex;margin:4px 0 8px" data-tgarm>' + cells + '</div>' +
      '<div style="font-size:.86em">Твои силы: ' + meter(Math.max(0, g.hs), 6, '●', '○') + '<br>' + esc(cap(fn)) + ': ' + meter(Math.max(0, g.os), 6, '●', '○') + ' · раунд ' + g.r + '/8</div>';
    if (!g.done) out += note('Давить — ровно, без затрат сверх обычного. Рвануть — сильнее, но выматывает (−2 силы) и при неудаче отдаёт ход руке соперника. Держать — почти не двигает, зато бережёт силы.') + '<div>' + B('data-tga="push"', '💪 Давить') + B('data-tga="surge"', '⚡ Рвануть') + B('data-tga="hold"', '🛡 Держать') + B('id="tgQuit"', 'Сдаться', '', 'red') + '</div>';
  }
  if (g.kind === 'drink') {
    var lv = function (x, f) { return [f ? 'трезва' : 'трезв', f ? 'захмелела' : 'захмелел', 'плывёт', 'под столом'][G.clamp(x, 0, 3)]; };
    out += '<div style="margin-top:12px;font-size:.9em;line-height:1.8" data-tgdrink>Кружек: ' + g.r + '<br>Ты: ' + meter(g.hh, 3, '🍺', ' ○ ') + ' <span class="muted">' + lv(g.hh, st.pc.gender === 'f') + '</span><br>' + esc(cap(fn)) + ': ' + meter(g.oh, 3, '🍺', ' ○ ') + ' <span class="muted">' + lv(g.oh, p && p.g === 'f') + '</span></div>';
    if (!g.done) out += note('Каждая кружка крепче прежней: Телосложение против растущей сложности. «Залпом» — обоим тяжелее, зато быстрее решится. Три кружки хмеля — под стол.') + '<div>' + B('data-tga="drink"', '🍺 Пить') + B('data-tga="bottoms"', '🍻 Залпом') + B('id="tgQuit"', 'Хватит, сдаюсь', '', 'red') + '</div>';
  }
  if (g.kind === 'tale') {
    out += '<div style="margin-top:12px;font-size:.9em" data-tgtale>Круг ' + Math.min(g.r + (g.done ? 0 : 1), 3) + ' из 3 · счёт ' + g.hw + ' : ' + g.ow + '</div>';
    if (!g.done) out += note('У каждой корчмы свой вкус: где-то любят страшное, где-то смешное. Следи, как слушают. Одна и та же байка дважды подряд — хуже.') + '<div>' + TG.TALE_KEYS.map(function (k) { return B('data-tga="' + k + '"', esc(TG.TALES[k])); }).join('') + B('id="tgQuit"', 'Сдаться', '', 'red') + '</div>';
  }
  out += '<div class="card" style="padding:6px 10px;margin-top:10px;font-size:.84em;line-height:1.5" data-tglog>' + g.log.slice(-8).map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div>';
  if (g.done) { var head = g.res > 0 ? '<span style="color:#9fd09a">Победа!</span>' : g.res < 0 ? '<span style="color:#e0716a">Поражение</span>' : 'Ничья';
    var last = (st.games && st.games.log.length) ? st.games.log[st.games.log.length - 1].s : '';
    out += '<div class="card" style="padding:10px;text-align:center;border-color:#c9a27a" data-tgres><b style="font-size:1.1em">' + head + '</b>' + (last ? '<div class="muted" style="font-size:.82em;margin-top:4px">' + esc(last) + '</div>' : '') + '</div>' +
      '<div style="display:flex;flex-wrap:wrap">' + B('id="tgAgain"', '↻ Ещё раз', p && !g.caught ? TG.refuse(st, p, g.stake) : 'с тобой больше не сядут') + B('id="tgNew"', 'Другая игра') + B('id="tgLeave"', 'Встать из-за стола') + '</div>'; }
  return out;
};
// opens by itself after the player's words or the master's [GAME]
var _poll = G.UI.skillPoll; G.UI.skillPoll = function () {
  var st = G.UI.st;
  if (st && st.gameOpen && !G.UI.busy && !st.combat && !document.querySelector('.modal')) { var o = st.gameOpen; st.gameOpen = null; var w = TG.where(st); if (w.ok) { G.UI.tavern(o.kind || '', o.vs || ''); return; } G.UI.toast(cap(w.why)); }
  return _poll.apply(this, arguments);
};
// the trade bar, the sheet and the menu
var _ri = G.UI.renderInput; G.UI.renderInput = function () {
  var r = _ri.apply(this, arguments);
  try { var st = G.UI.st, bar = document.getElementById('tradebar'), bt = document.getElementById('bTrade'); if (st && bar && bt && !document.getElementById('bTavern') && TG.where(st).ok) { bt.insertAdjacentHTML('beforebegin', '<button class="btn small" id="bTavern"' + (G.UI.busy ? ' disabled' : '') + '>🎲 Корчма</button>'); document.getElementById('bTavern').onclick = function () { G.UI.tavern(); }; } } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
var _sh = G.UI.sheet; G.UI.sheet = function () { var r = _sh.apply(this, arguments); try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || st.combat || m.querySelector('#bTavern2')) return r;
  var at = m.querySelector('#bTowns') || m.querySelector('#bCourt'); if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bTavern2" style="margin-top:8px">🎲 Корчма</button>'); m.querySelector('#bTavern2').onclick = function () { G.UI.tavern(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
var _menu = G.UI.menu; G.UI.menu = function () { var r = _menu.apply(this, arguments); try { var m = G.UI.topModal, st = G.UI.st, at = m && (m.querySelector('#mTowns') || m.querySelector('#mCourt')); if (at && st && st.pc && !m.querySelector('#mTavern')) { at.insertAdjacentHTML('afterend', '<button class="btn" id="mTavern">🎲 Корчма</button>'); m.querySelector('#mTavern').onclick = function () { m.remove(); G.UI.tavern(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
})();
