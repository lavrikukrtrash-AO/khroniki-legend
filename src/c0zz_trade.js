// c0zz_trade: v0.5.6 UI: roll card (controlled dice), trade screen, item stat lines, equipment slots
G.UI.rarCol = function (it) { return (G.R.RARITY[G.IS.rarity(it)] || G.R.RARITY.common).col; };
G.UI.itemNameHtml = function (it, i) { return '<span data-info="' + i + '" style="cursor:pointer;border-bottom:1px dotted #5c506a;color:' + G.UI.rarCol(it) + '">' + esc(G.N.itemName(it)) + '</span> <span class="muted" data-info="' + i + '">ⓘ</span>'; };
G.UI.cmpHtml = function (c, it) { var k = G.IS.compare(c, it); if (!k || !k.txt) return ''; return ' <span style="font-size:.78em;color:' + (k.dir > 0 ? '#9bc08e' : k.dir < 0 ? '#ff7881' : '#a69579') + '">' + esc(k.txt) + '</span>'; };
// ---- controlled roll card (story checks and forced saves) ----
G.UI.rollCardHtml = function (st) {
  var k = G.AG.card(st); if (!k) return '';
  return '<div id="rollcard" class="card" style="margin:4px 8px;padding:10px;border-color:#cfc3aa"><div style="font-size:.8em;color:#a69579">' + (k.save ? 'Спасбросок нужен' : 'Нужна проверка') + (k.why ? ' · ' + esc(k.why) : '') + '</div>' +
    '<div style="margin:4px 0"><b>' + esc(k.label) + '</b> · СЛ ' + k.dc + ' (' + k.dcLabel + ') · твой бонус ' + G.sgn(k.mod) + (k.adv ? ' · ' + k.adv : '') + '</div>' + (k.mods && k.mods.length ? '<div class="muted" id="rollmods" style="font-size:.78em;margin:-2px 0 4px">СЛ ' + (k.dc0 != null ? k.dc0 + ' → ' + k.dc : k.dc) + ': ' + k.mods.map(esc).join(', ') + '</div>' : '') +
    '<div class="row" style="gap:8px"><button class="btn red" id="bRoll" style="flex:1">🎲 Бросить</button>' + (k.cancel ? '<button class="btn" id="bNoRoll" style="flex:1">Передумать</button>' : '') + '</div>' +
    '<div class="muted" style="font-size:.75em;margin-top:4px">' + (k.cancel ? 'Можно написать «бросаю». «Передумать» — попытки не было, ничего не изменится.' : 'От спасброска не уйти — бросай.') + '</div></div>';
};
G.UI.bindRollCard = function () {
  var st = G.UI.st, b = $('#bRoll'), n = $('#bNoRoll');
  if (b) b.onclick = async function () { if (G.UI.busy) return; G.UI.busy = true; G.UI.stream = ''; var r; try { r = await G.DM.rollPending(st, G.UI.hooks()); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; } if (G.UI.st !== st) return; G.UI.busy = false; G.UI.stream = null; if (!r.ok && r.error) st.log.push({ t: 'err', s: G.LLM.explain(r.error) }); G.DM.autosave(st); G.UI.renderGame(); };
  if (n) n.onclick = function () { if (G.UI.busy) return; G.DM.cancelPending(st); G.UI.toast('Ты передумал — ничего не произошло'); G.UI.renderGame(); };
};
// ---- trade screen ----
G.UI.tradeChoose = function () { var st = G.UI.st, list = G.TR.here(st); G.UI.pick('С кем торговать?', list.map(function (k) { var d = G.TR.def(st, k); return [d.name + ' — ' + G.TR.TYPE_RU[d.type], k]; }), function (k) { st.shopOpen = k; G.UI.trade(k); }); };
G.UI.trade = function (id, tab) {
  var st = G.UI.st, c = st.pc; if (id === 'choose') { st.shopOpen = null; G.UI.tradeChoose(); return; }
  var d = G.TR.def(st, id); if (!d) { st.shopOpen = null; return; } var s = G.TR.shop(st, id); tab = tab || G.UI.tradeTab || 'buy'; G.UI.tradeTab = tab;
  document.querySelectorAll('.modal.trm').forEach(function (x) { x.remove(); });
  var m0 = G.TR.mods(st, id), deal = s.deal < 1 ? '<span class="chip good">скидка ' + Math.round((1 - s.deal) * 100) + '%</span>' : s.deal > 1 ? '<span class="chip bad">наценка ' + Math.round((s.deal - 1) * 100) + '%</span>' : '';
  var head = G.UI.npcHead(st, id, d) + '<p class="muted" style="margin:0">' + esc(G.TR.TYPE_RU[d.type] || '') + (d.fence ? ' · берёт краденое' : '') + '</p><p style="margin:4px 0">Твоё золото: <b>' + c.gold + '</b> · у торговца: ' + s.gold + ' ' + deal + '</p><p class="muted" style="font-size:.78em;margin:0">Цены: ' + (m0.rep ? 'репутация ' + G.sgn(m0.rep) + ', ' : '') + 'Харизма ' + G.sgn(m0.cha) + (G.TR.SCARCE[st.region] ? ', местные цены' : '') + '. Продажа — около половины цены.</p>' +
    '<div class="row" style="margin:8px 0;gap:6px"><button class="btn small' + (tab === 'buy' ? ' red' : '') + '" data-tab="buy">Купить</button><button class="btn small' + (tab === 'sell' ? ' red' : '') + '" data-tab="sell">Продать</button><button class="btn small" id="bHaggle"' + (G.TR.canHaggle(st, id) ? '' : ' disabled') + '>Торговаться</button></div>';
  var rows = '';
  if (tab === 'buy') rows = s.stock.length ? s.stock.map(function (r, i) { var it = { id: r.id, bonus: r.bonus, qty: r.qty }, p = G.TR.buyPrice(st, id, it); return '<div class="invrow" style="padding:8px 2px;border-bottom:1px solid #28232e"><div><span data-sinfo="' + i + '" style="cursor:pointer;border-bottom:1px dotted #5c506a;color:' + G.UI.rarCol(it) + '">' + esc(G.N.itemName(it)) + '</span> <span class="muted" data-sinfo="' + i + '">ⓘ</span> <span class="muted">×' + r.qty + '</span></div><div class="muted" style="font-size:.8em">' + esc(G.N.statLine(it)) + G.UI.cmpHtml(c, it) + '</div><div style="display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap"><b>' + p + ' зол.</b><span style="flex:1"></span><button class="btn small" data-q="-" data-i="' + i + '">−</button><span id="q' + i + '">1</span><button class="btn small" data-q="+" data-i="' + i + '">+</button><button class="btn small red" data-buy="' + i + '"' + (c.gold < p ? ' disabled' : '') + '>Купить</button></div></div>'; }).join('') : '<p class="muted">Прилавок пуст. Загляни позже.</p>';
  else rows = c.inv.length ? c.inv.map(function (it, i) { var why = G.TR.canSell(st, id, it), p = why ? 0 : G.TR.sellPrice(st, id, it); return '<div class="invrow" style="padding:8px 2px;border-bottom:1px solid #28232e"><div>' + G.UI.itemNameHtml(it, i) + (it.qty > 1 ? ' <span class="muted">×' + it.qty + '</span>' : '') + (it.eq ? ' <span class="chip good">надето</span>' : '') + (it.stolen ? ' <span class="chip bad">краденое</span>' : '') + '</div><div class="muted" style="font-size:.8em">' + esc(G.N.statLine(it)) + '</div><div style="display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap">' + (why ? '<span class="muted" style="font-size:.8em">' + esc(why) + '</span>' : '<b>' + p + ' зол.</b><span style="flex:1"></span>' + (it.qty > 1 ? '<button class="btn small" data-q="-" data-i="s' + i + '">−</button><span id="qs' + i + '">1</span><button class="btn small" data-q="+" data-i="s' + i + '">+</button>' : '') + '<button class="btn small red" data-sell="' + i + '"' + (s.gold < p ? ' disabled' : '') + '>Продать</button>') + '</div></div>'; }).join('') : '<p class="muted">Сумка пуста.</p>';
  var m = G.UI.modal(d.name, head + rows + '<p style="margin-top:10px"><button class="btn" id="bLeave">Уйти от прилавка</button></p>', function () { G.UI.tradeLeave(id); });
  m.classList.add('trm');
  var qv = function (key) { var e = $('#q' + key, m); return e ? +e.textContent : 1; };
  m.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { G.UI.trade(id, b.dataset.tab); }; });
  m.querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { var key = b.dataset.i, e = $('#q' + key, m), max = key[0] === 's' ? (c.inv[+key.slice(1)] || {}).qty || 1 : (s.stock[+key] || {}).qty || 1; e.textContent = G.clamp(+e.textContent + (b.dataset.q === '+' ? 1 : -1), 1, max); }; });
  m.querySelectorAll('[data-sinfo]').forEach(function (x) { x.onclick = function () { var r = s.stock[+x.dataset.sinfo]; if (r) G.UI.itemCard({ id: r.id, bonus: r.bonus, qty: r.qty }); }; });
  G.UI.bindItemInfo(m, c);
  m.querySelectorAll('[data-buy]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.buy, r = s.stock[i], q = qv(i), p = G.TR.buyPrice(st, id, { id: r.id, bonus: r.bonus }) * q; G.UI.confirm('Купить ' + G.R.ITEMS[r.id].name + (q > 1 ? ' ×' + q : '') + ' за ' + p + ' зол.?', function () { var res = G.TR.buy(st, id, i, q); G.UI.toast(res.ok ? 'Куплено: ' + res.name + ' (−' + res.price + ' зол.)' : res.why); G.DM.autosave(st); G.UI.renderTop(); G.UI.trade(id, 'buy'); }); }; });
  m.querySelectorAll('[data-sell]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.sell, it = c.inv[i], q = $('#qs' + i, m) ? +$('#qs' + i, m).textContent : 1, p = G.TR.sellPrice(st, id, it) * q; G.UI.confirm('Продать ' + G.N.itemName(it) + (q > 1 ? ' ×' + q : '') + ' за ' + p + ' зол.?' + (it.eq ? ' Вещь сейчас надета.' : ''), function () { var res = G.TR.sell(st, id, i, q); G.UI.toast(res.ok ? 'Продано: ' + res.name + ' (+' + res.price + ' зол.)' : res.why); G.DM.autosave(st); G.UI.renderTop(); G.UI.trade(id, 'sell'); }); }; });
  var hb = $('#bHaggle', m); if (hb) hb.onclick = function () { G.UI.haggleCard(id); };
  $('#bLeave', m).onclick = function () { m.remove(); G.UI.tradeLeave(id); };
  return m;
};
G.UI.tradeLeave = function (id) { var st = G.UI.st; G.TR.close(st, id); G.UI.renderGame(); };
G.UI.confirm = function (q, yes) { var m = G.UI.modal('Подтверди', '<p>' + esc(q) + '</p><div class="row" style="gap:8px"><button class="btn red" id="bYes" style="flex:1">Да</button><button class="btn" id="bNo" style="flex:1">Нет</button></div>'); m.classList.add('cfm'); $('#bYes', m).onclick = function () { m.remove(); yes(); }; $('#bNo', m).onclick = function () { m.remove(); }; return m; };
G.UI.haggleCard = function (id, skill) {
  var st = G.UI.st, c = st.pc; skill = skill || 'persuasion'; document.querySelectorAll('.modal.hgm').forEach(function (x) { x.remove(); });
  var dc = G.TR.haggleDC(st, id, skill), sks = ['persuasion', 'deception', 'intimidation'];
  var m = G.UI.modal('Торговаться', '<p>Чем давить на цену?</p><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">' + sks.map(function (k) { return '<button class="btn small' + (k === skill ? ' red' : '') + '" data-hs="' + k + '">' + G.R.SKILLS[k][0] + '<br>' + G.sgn(G.E.skillMod(c, k)) + '</button>'; }).join('') + '</div>' +
    '<div class="card" style="margin-top:10px"><b>' + G.R.SKILLS[skill][0] + '</b> · СЛ ' + dc + ' (' + G.AG.DC_LABEL(dc) + ') · твой бонус ' + G.sgn(G.E.skillMod(c, skill)) + '<p class="muted" style="font-size:.8em;margin:4px 0 0">Успех — скидка 15% до следующего завоза (натуральная 20 — 20%). Провал — наценка 10% и торговец не захочет торговаться какое-то время' + (skill === 'intimidation' ? '; угрозы портят репутацию у его людей' : '') + '.</p></div>' +
    '<div class="row" style="gap:8px;margin-top:10px"><button class="btn red" id="bHRoll" style="flex:1">🎲 Бросить</button><button class="btn" id="bHNo" style="flex:1">Передумать</button></div>');
  m.classList.add('hgm');
  m.querySelectorAll('[data-hs]').forEach(function (b) { b.onclick = function () { G.UI.haggleCard(id, b.dataset.hs); }; });
  $('#bHNo', m).onclick = function () { m.remove(); };
  $('#bHRoll', m).onclick = function () { m.remove(); var r = G.TR.haggle(st, id, skill); if (!r.ok) { G.UI.toast(r.why); return; } G.DM.autosave(st); var after = function () { G.UI.toast(r.roll.success ? 'Сторговались: скидка ' + Math.round((1 - r.deal) * 100) + '%' : 'Не вышло: торговец поднял цену'); G.UI.trade(id); }; if (G.DICE && G.DICE.show) G.DICE.show(r.roll).then(after, after); else after(); };
  return m;
};
// ---- equipment panel on the sheet ----
G.UI.slotsHtml = function (c) {
  return '<h3>Экипировка</h3><p class="muted" style="font-size:.82em;margin:0 0 4px">Настройка: ' + G.IS.attuned(c) + '/' + G.IS.ATTUNE_MAX + '</p><table class="st">' + Object.keys(G.R.SLOT_RU).map(function (sl) {
    var it = G.IS.inSlot(c, sl), i = it ? c.inv.indexOf(it) : -1; return '<tr><td class="muted" style="font-size:.85em">' + G.R.SLOT_RU[sl] + '</td><td>' + (it ? G.UI.itemNameHtml(it, i) + (it.att ? ' <span class="chip">настроен</span>' : '') : '<span class="muted">—</span>') + '</td></tr>'; }).join('') + '</table>';
};
