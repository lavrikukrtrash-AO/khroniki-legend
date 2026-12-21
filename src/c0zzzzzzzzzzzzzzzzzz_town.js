// c0zzzzzzzzzzzzzzzzzz_town: v0.9.0 the «🏙 Города» screen — fame, the law and the news of every place.
//  - «Слава»: where the hero is now (the level, what it means, a two-sided bar) and every settlement the hero has been to or is
//    talked about in. «Закон»: wanted in which towns, how many stars, the bounty and for what; here, where the law can be met —
//    pay the fine, give yourself up (days behind bars), or bribe. «Вести»: what the hero has heard of the life of each place
//    (deaths, weddings, newcomers, fairs, troubles) and the record of fame and the law.
//  - Under the place name: the fame of this town and a red mark when the hero is wanted or was just recognised (tap = the screen).
//  - On the map: the fame and the bounty in each settlement.
(function () {
var esc = G.esc, TW = G.TW, LF = G.LF;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var B = function (attrs, label, why, cls) { return '<button class="btn small' + (cls ? ' ' + cls : '') + '" ' + attrs + (why ? ' disabled title="' + esc(why) + '"' : '') + ' style="margin:4px 6px 0 0;min-height:0;padding:5px 11px">' + label + '</button>'; };
// a two-sided bar −10…+10
var fbar = function (v) { var w = Math.round(Math.abs(G.clamp(v, -10, 10)) * 5); return '<span style="display:inline-block;position:relative;width:100px;height:8px;border-radius:4px;background:#2a2530;vertical-align:middle;overflow:hidden"><span style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:#5a5160"></span><span style="position:absolute;top:0;bottom:0;' + (v >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w + '%;background:' + (v >= 0 ? '#7fb77e' : '#d0645c') + '"></span></span>'; };
var famCol = function (v) { return v >= 5 ? '#9fd09a' : v >= 2 ? '#bcd6a0' : v <= -5 ? '#e0716a' : v <= -2 ? '#d8a070' : '#bcb09b'; };
var NN = function (k) { return G.MAP.NODES[k] ? G.MAP.NODES[k].name : k; };
G.UI._twTab = 'fame';
// the places the hero knows: visited, talked about, wanted in
G.UI.twPlaces = function (st) {
  var t = TW.ensure(st), seen = {}, out = [], add = function (k) { if (!seen[k] && G.MAP.NODES[k] && TW.settled(k)) { seen[k] = 1; out.push(k); } };
  add(G.MAP.here(st)); Object.keys((st.map && st.map.visited) || {}).forEach(add); Object.keys(t.f).forEach(add); Object.keys(t.law).forEach(function (k) { if (t.law[k].b) add(k); });
  return out;
};
G.UI.twDone = function (r) { var st = G.UI.st; if (!r) return false; if (!r.ok) { G.UI.toast(cap(r.why || 'не вышло')); return false; } if (r.say) { st.log.push({ t: 'sys', s: '⚖ ' + cap(r.say) }); G.UI.toast(cap(r.say)); } G.DM.autosave(st); if (document.getElementById('story') && G.UI.renderGame) G.UI.renderGame(); return true; };
G.UI.towns = function (tab) {
  var st = G.UI.st; if (!st || !st.pc) return; TW.sync(st, []); if (LF) LF.sync(st);
  if (tab) G.UI._twTab = tab; document.querySelectorAll('.modal.townsm').forEach(function (x) { x.remove(); });
  var m = G.UI.modal('Города', ''), body = m.querySelector('.scroll') || m; m.classList.add('townsm');
  var redraw = function () { var y = body.scrollTop; body.innerHTML = G.UI.townsHtml(); bind(); body.scrollTop = y; };
  var bind = function () {
    body.querySelectorAll('[data-twtab]').forEach(function (b) { b.onclick = function () { G.UI._twTab = b.dataset.twtab; redraw(); body.scrollTop = 0; }; });
    var node = G.MAP.here(st), q = function (s) { return body.querySelector(s); };
    if (q('#twPay')) q('#twPay').onclick = function () { var x = TW.law(st, node); G.UI.confirm('Заплатить штраф ' + x.b + ' зол. ' + TW.loc(node) + '?', function () { G.UI.twDone(TW.pay(st, node, { ui: true })); if (document.body.contains(m)) redraw(); }); };
    if (q('#twJail')) q('#twJail').onclick = function () { var d = TW.jailDays(st, node), x = TW.law(st, node); G.UI.confirm('Сдаться ' + (TW.lawOf(node).k === 'elder' ? 'старосте' : 'страже') + '? ' + d + ' ' + G.plural(d, 'день', 'дня', 'дней') + ' под замком, изымут до ' + Math.ceil(x.b / 2) + ' зол.; дни пройдут, мир не будет ждать.', function () { G.UI.twDone(TW.jail(st, node, 0, { ui: true })); if (document.body.contains(m)) redraw(); }); };
    if (q('#twBribe')) q('#twBribe').onclick = function () { var g = TW.bribeMin(st, node); G.UI.confirm('Сунуть стражникам ' + g + ' зол., чтобы о тебе «забыли»? Честный стражник может и не взять — тогда это решит мастер.', function () { var r = TW.bribe(st, node, g); if (r.ok) TW.note(st, 'Герой сунул страже ' + TW.loc(node) + ' ' + g + ' зол., и о его делах «забыли». Покажи это коротко.'); G.UI.twDone(r); if (document.body.contains(m)) redraw(); }); };
  };
  redraw(); return m;
};
G.UI.townsHtml = function () {
  var st = G.UI.st, tab = G.UI._twTab, out = '', W = TW.wanted(st);
  out += '<div class="tabs" style="padding:6px 0 4px;gap:3px">' + [['fame', 'Слава'], ['law', 'Закон' + (W.length ? ' ' + TW.starStr(W[0].stars) : '')], ['news', 'Вести']].map(function (t) { return '<button data-twtab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '" style="padding:6px 5px;flex:1;font-size:.84em">' + esc(t[1]) + '</button>'; }).join('') + '</div>';
  if (tab === 'law') return out + G.UI.twLawHtml(st);
  if (tab === 'news') return out + G.UI.twNewsHtml(st);
  return out + G.UI.twFameHtml(st);
};
G.UI.twFameHtml = function (st) {
  var here = G.MAP.here(st), list = G.UI.twPlaces(st), out = note('Слава у каждого места своя: добрые дела, громкие победы и щедрость поднимают её, преступления и дурные слухи — роняют. Слухи идут по дорогам до соседей. От славы зависят цены, то, как с тобой говорят, и пойдут ли люди к тебе на службу.');
  if (TW.settled(here)) { var L = TW.level(st, here), x = TW.law(st, here); out += '<div class="card" style="padding:10px" data-twhere><b>📍 ' + esc(NN(here)) + '</b> <span class="muted" style="font-size:.8em">(здесь)</span><div style="margin-top:6px;font-size:.9em"><span style="color:' + famCol(L.v) + '">' + esc(L.ru) + '</span> ' + fbar(L.v) + ' <span class="muted">' + G.sgn(L.v) + '</span></div><div class="muted" style="font-size:.8em;margin-top:4px">' + esc(cap(L.how)) + '</div>' + (x.b ? '<div style="font-size:.84em;margin-top:6px;color:#e0716a">⚑ Розыск ' + TW.starStr(TW.stars(st, here)) + ' · ' + x.b + ' зол.</div>' : '') + '</div>'; }
  else out += note('Здесь, ' + esc(TW.loc(here)) + ', некому помнить твоё имя: глушь.');
  var rest = list.filter(function (k) { return k !== here; }); if (!rest.length) return out + note('Другие места пока не знают тебя. Слава приходит с делами — и бежит впереди по дорогам.');
  return out + '<h3 style="margin:10px 0 4px">Другие места</h3>' + rest.sort(function (a, b) { return Math.abs(TW.fame(st, b)) - Math.abs(TW.fame(st, a)); }).map(function (k) { var L = TW.level(st, k), s = TW.stars(st, k);
    return '<div class="card" style="padding:7px 10px;margin:5px 0;font-size:.86em" data-twplace="' + esc(k) + '"><b>' + esc(NN(k)) + '</b>' + (s ? ' <span style="color:#e0716a">⚑ ' + TW.starStr(s) + '</span>' : '') + '<br><span style="color:' + famCol(L.v) + '">' + esc(L.ru) + '</span> ' + fbar(L.v) + ' <span class="muted">' + G.sgn(L.v) + '</span></div>'; }).join('');
};
G.UI.twLawHtml = function (st) {
  var here = G.MAP.here(st), t = TW.ensure(st), W = TW.wanted(st), L = TW.lawOf(here), x = L ? TW.law(st, here) : null, out = '';
  out += note('Закон у каждого места свой: в селе — староста, в обители — братия, в городе — стража. Увиденное преступление — сразу розыск; тайное может всплыть позже. Чем больше звёзд, тем чаще тебя узнают, а при трёх и больше по следу пойдут охотники за головами. Капюшон и грим помогают. Мелкие проступки забываются со временем; кровь — нет.');
  if (t.alert && t.alert.node === here) out += '<div class="card" style="padding:8px 10px;border-color:#d0645c;color:#f0a09a;font-size:.88em" data-twalert>⚠ Тебя узнали ' + esc(TW.loc(here)) + ' — стража уже идёт. Плати, сдавайся, договаривайся или беги: решай словами в игре или здесь.</div>';
  if (L && x && x.b) {
    var d = TW.jailDays(st, here), bm = TW.bribeMin(st, here), g = st.pc.gold || 0, busy = st.combat ? 'идёт бой' : st.scene ? 'не сейчас' : '';
    out += '<div class="card" style="padding:10px" data-twherelaw><b>📍 ' + esc(NN(here)) + '</b> — <span style="color:#e0716a">⚑ ' + TW.starStr(TW.stars(st, here)) + '</span><div style="font-size:.86em;margin-top:4px">Награда за голову: <b>' + x.b + ' зол.</b><br>За что: ' + esc(TW.known(x).join(', ')) + '</div>' +
      '<div class="muted" style="font-size:.78em;margin-top:4px">Сдаться — ' + d + ' ' + G.plural(d, 'день', 'дня', 'дней') + ' под замком и до ' + Math.ceil(x.b / 2) + ' зол. изымут. Взятка — от ' + bm + ' зол.</div>' +
      B('id="twPay"', '💰 Заплатить ' + x.b + ' зол.', busy || (g < x.b ? 'у тебя ' + g + ' зол.' : '')) + B('id="twJail"', '⛓ Сдаться', busy) + B('id="twBribe"', '🤝 Взятка ' + bm + ' зол.', busy || (g < bm ? 'у тебя ' + g + ' зол.' : ''), '') + '</div>';
  } else if (L) out += '<div class="card" style="padding:8px 10px;font-size:.86em" data-twclean>📍 ' + esc(NN(here)) + ': за тобой ничего нет. ' + (L.k === 'elder' ? 'Порядок держит староста.' : L.k === 'church' ? 'Порядок держит братия.' : 'Порядок держит стража.') + '</div>';
  var other = W.filter(function (w) { return w.node !== here; });
  if (other.length) out += '<h3 style="margin:10px 0 4px">Разыскивают</h3>' + other.map(function (w) { return '<div class="card" style="padding:7px 10px;margin:5px 0;font-size:.86em" data-twwanted="' + esc(w.node) + '"><b>' + esc(NN(w.node)) + '</b> <span style="color:#e0716a">⚑ ' + TW.starStr(w.stars) + ' · ' + w.b + ' зол.</span><br><span class="muted">' + esc(TW.known(w).join(', ')) + '</span></div>'; }).join('') + note('Штраф платят и сдаются на месте.');
  else if (!x || !x.b) out += note('Нигде не разыскивают. Пока.');
  return out;
};
G.UI.twNewsHtml = function (st) {
  var t = TW.ensure(st), out = '', rows = [];
  if (LF) G.UI.twPlaces(st).forEach(function (k) { LF.heard(st, k).forEach(function (n) { rows.push({ d: n.d, k: k, s: n.s }); }); });
  rows.sort(function (a, b) { return b.d - a.d; });
  out += note('Что ты слышал' + (st.pc.gender === 'f' ? 'а' : '') + ' о жизни мест: люди старятся и умирают, женятся, переезжают, приходят новые, беды проходят или становятся хуже. Новое узнаёшь, когда возвращаешься.');
  out += rows.length ? rows.slice(0, 30).map(function (n) { return '<div style="font-size:.86em;padding:4px 0;border-bottom:1px solid #28232e" data-twnews><span class="muted">День ' + n.d + ', ' + esc(NN(n.k)) + ':</span> ' + esc(n.s) + '</div>'; }).join('') : note('Вестей пока нет.');
  if (t.log.length) out += '<h3 style="margin:12px 0 4px">Слава и закон</h3>' + t.log.slice(-20).reverse().map(function (l) { return '<div style="font-size:.84em;padding:3px 0;border-bottom:1px solid #28232e" data-twlog><span class="muted">День ' + l.d + ':</span> ' + esc(l.s) + '</div>'; }).join('');
  return out;
};
// under the place name: this town's fame and the red mark of the law
var _rg = G.UI.renderGame; G.UI.renderGame = function () {
  var r = _rg.apply(this, arguments);
  try { var st = G.UI.st, el = document.getElementById('regName'); if (st && st.pc && el && !el.querySelector('[data-twbadge]')) { var here = G.MAP.here(st), parts = [];
      if (TW.settled(here)) { var v = TW.fame(st, here); if (Math.abs(v) >= 2) parts.push('<span style="color:' + famCol(v) + '">' + esc(TW.level(st, here).ru) + '</span>'); var s = TW.stars(st, here), t = TW.ensure(st);
        if (t.alert && t.alert.node === here) parts.push('<span style="color:#ff8a80">⚠ узнали</span>'); else if (s) parts.push('<span style="color:#e0716a">⚑ ' + TW.starStr(s) + '</span>'); }
      if (parts.length) { el.insertAdjacentHTML('beforeend', '<span data-twbadge style="cursor:pointer;font-size:.88em"> · ' + parts.join(' · ') + '</span>'); el.querySelector('[data-twbadge]').onclick = function () { G.UI.towns(TW.stars(st, here) ? 'law' : 'fame'); }; } } } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
// the map
var _info = G.UI.mapInfo; G.UI.mapInfo = function (st, id) { var s = _info.apply(this, arguments);
  try { if (st && st.pc && TW.settled(id)) { var v = TW.fame(st, id), k = TW.stars(st, id), x = TW.law(st, id), vis = (st.map && st.map.visited && st.map.visited[id]) || v;
      if (vis || k) s += '<div style="margin-top:4px;font-size:.84em" data-mapfame><b>Слава</b>: <span style="color:' + famCol(v) + '">' + esc(TW.level(st, id).ru) + '</span> (' + G.sgn(v) + ')' + (k ? ' · <span style="color:#e0716a">⚑ розыск ' + TW.starStr(k) + ', ' + x.b + ' зол.</span>' : '') + '</div>'; } } catch (e) { if (G.DEBUG) throw e; }
  return s; };
// the sheet and the menu
var _sh = G.UI.sheet; G.UI.sheet = function () { var r = _sh.apply(this, arguments); try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || st.combat || m.querySelector('#bTowns')) return r;
  var at = m.querySelector('#bCourt') || m.querySelector('#bHome') || m.querySelector('#bLook'); var W = TW.wanted(st);
  if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bTowns" style="margin-top:8px">🏙 Города' + (W.length ? ' <span style="color:#e0716a">⚑</span>' : '') + '</button>'); m.querySelector('#bTowns').onclick = function () { G.UI.towns(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
var _menu = G.UI.menu; G.UI.menu = function () { var r = _menu.apply(this, arguments); try { var m = G.UI.topModal, st = G.UI.st, at = m && (m.querySelector('#mCourt') || m.querySelector('#mCodex') || m.querySelector('#mSave')); if (at && st && st.pc && !m.querySelector('#mTowns')) { at.insertAdjacentHTML('afterend', '<button class="btn" id="mTowns">🏙 Города</button>'); m.querySelector('#mTowns').onclick = function () { m.remove(); G.UI.towns(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
})();
