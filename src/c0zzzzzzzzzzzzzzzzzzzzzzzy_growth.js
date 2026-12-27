// c0zzzzzzzzzzzzzzzzzzzzzzzy_growth: v0.9.13 «Развитие» of the court's lands («Власть и двор» → «Земли» → a land → «🏗 Развитие…»).
//  - The land's card shows its size, buildings and the work going on; «🏗 Развитие…» opens the land's own sheet: grow it (rebuild the
//    ruins / settle the wilds with a name of the player's choice; hamlet → village → town → city) with what it needs, the work going
//    on (and «Остановить»), every building with its price, days and effect (or why not yet), the way of life, a new name for a place
//    the court built itself, and — when the land has a forge — «⚒ Облик снаряжения» for free.
//  - The map: a grown land wears its new name and icon (the world follows the save); the place sheet tells how it grew.
(function () {
var esc = G.esc, RL = G.RL, LD = G.LD; if (!RL || !LD || !LD.GROW) return;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var NN = function (k) { return (G.MAP.NODES[k] || {}).name || k; };
var B = function (attrs, label, why, cls) { return '<button class="btn small' + (cls ? ' ' + cls : '') + '" ' + attrs + (why ? ' disabled title="' + esc(why) + '"' : '') + ' style="margin:4px 6px 0 0;min-height:0;padding:5px 11px">' + label + '</button>'; };
var why = function (s) { return s ? '<div class="muted" style="font-size:.76em;color:#c9a27a">' + esc(cap(s)) + '</div>' : ''; };
var dn = function (n) { return n + ' ' + G.plural(n, 'день', 'дня', 'дней'); };
var TR = function (t) { return G.MAP.TYPE_RU[t] || t; };

// ---------------------------------------------------------------- the land's card in «Земли»: one more line and a button
LD.devLine = function (st, k) {
  var x = LD.dev(st, k), bl = LD.blist(st, k), g = LD.GROW[LD.T(k)], out = [];
  out.push('🏗 ' + cap(LD.typeRu(k)) + (LD.slots(st, k) ? ' · построек ' + LD.used(st, k) + '/' + LD.slots(st, k) : '') + (bl.length ? ' ' + bl.map(function (b) { return LD.BLD[b].ic; }).join('') : ''));
  if (x && x.pj) out.push('<span style="color:#d8b25a">⚒ ' + esc(cap(LD.pjRu(st, k))) + ' — до дня ' + x.pj.end + '</span>');
  else if (g) out.push('<span class="muted">' + esc(g.ru) + (g.found ? '' : ' → ' + TR(g.to)) + '</span>');
  if (x && x.way) out.push('<span class="muted">уклад: ' + esc(LD.WAYS[x.way].ru.toLowerCase()) + '</span>');
  return out.join(' · ');
};
var _oc = G.UI.ldOwnCard; G.UI.ldOwnCard = function (st, k) {
  var s = _oc.apply(this, arguments); try {
    var line = '<div style="font-size:.84em;margin-top:4px" data-lddevline>' + LD.devLine(st, k) + '</div>', at = s.indexOf('<button');
    var btn = B('data-lddev="' + esc(k) + '"', '🏗 Развитие…', '', 'red');
    s = at >= 0 ? s.slice(0, at) + line + btn + s.slice(at) : s.replace(/<\/div>$/, line + btn + '</div>');
    var x = LD.dev(st, k); if (x && (x.nm || x.ty)) s = s.replace('</span>', ' · прежде ' + esc(x.nm ? LD.baseName(k) : TR(LD.baseType(k))) + '</span>');
  } catch (e) { if (G.DEBUG) throw e; } return s;
};

// ---------------------------------------------------------------- the land's own sheet
G.UI.ldDev = function (k) {
  var st = G.UI.st; if (!st || !st.pc || !LD.has(st, k)) return;
  var old = document.querySelector('.modal.lddevm'); if (old) old.remove();
  var m = G.UI.modal('Развитие: ' + NN(k), ''); m.classList.add('lddevm'); var body = m.querySelector('.scroll') || m, nameDraft = null;
  var draw = function () {
    if (!LD.has(st, k)) { m.remove(); return; }
    var y = body.scrollTop, R = RL.get(st), x = LD.get(st, k), dv = LD.dev(st, k) || { b: {} }, t = LD.T(k), g = LD.GROW[t], set = LD.settled(k), h = '';
    h += '<div class="card" style="padding:8px 10px;font-size:.88em;line-height:1.6"><b style="font-size:1.05em">⚑ ' + esc(NN(k)) + '</b> <span class="muted">· ' + esc(LD.typeRu(k)) + (dv.nm || dv.ty ? ' · прежде ' + esc(dv.nm ? LD.baseName(k) + ' (' + TR(LD.baseType(k)) + ')' : TR(LD.baseType(k))) : '') + '</span><br>' +
      (set ? '⚖ Порядок ' + x.ord + '/10 · ' : '') + '💰 налог ' + (LD.tax(st, k) ? '+' + LD.tax(st, k) + ' зол./день' : 'нет') + ' · 🛡 оборона ' + LD.defense(st, k) + ' · удержать ' + LD.hold(st, k) +
      '<br>🏛 В казне «' + esc(R ? R.name : '') + '»: <b>' + (R ? R.gold : 0) + '</b> зол. · людей ' + (R ? R.members : 0) + (LD.slots(st, k) ? ' · постройки ' + LD.used(st, k) + '/' + LD.slots(st, k) : '') + '</div>';
    if (dv.pj) h += '<div class="card" style="padding:8px 10px;font-size:.88em;border-left:3px solid #d8b25a" data-ldpj>⚒ Идёт работа: <b>' + esc(cap(LD.pjRu(st, k))) + '</b>' + (dv.pj.nm ? ' — «' + esc(dv.pj.nm) + '»' : '') + ' · готово к дню ' + dv.pj.end + ' (сегодня ' + (st.day || 1) + ')' +
      '<div>' + B('data-ldstop', 'Остановить (вернётся ' + Math.floor(dv.pj.paid / 2) + ' зол.)') + '</div></div>';
    // grow
    h += '<h3 style="margin:10px 0 4px">Рост</h3>';
    if (!g) h += '<p class="muted" style="font-size:.84em;font-family:\'DQBody\',serif">' + (t === 'city' ? 'Это большой город — выше расти некуда. Строй и укрепляй.' : 'Обитель не растёт в город — в ней можно строить.') + '</p>';
    else if (dv.pj && dv.pj.id === 'grow') h += '<p class="muted" style="font-size:.84em;font-family:\'DQBody\',serif">' + esc(g.ru) + (dv.pj.nm ? ' «' + esc(dv.pj.nm) + '»' : '') + ' — работа уже идёт, готово к дню ' + dv.pj.end + '.</p>';
    else {
      var c = LD.canGrow(st, k), need = [];
      if (g.ord) need.push('порядок ' + g.ord + '+ (сейчас ' + x.ord + ')'); if (g.nb) need.push(g.nb + ' ' + G.plural(g.nb, 'постройка', 'постройки', 'построек') + ' (есть ' + LD.blist(st, k).length + ')');
      (g.req || []).forEach(function (r) { need.push(LD.BLD[r].ru.toLowerCase() + (LD.built(st, k, r) ? ' ✓' : '')); }); need.push(g.men + ' человек при дворе');
      h += '<div class="card" style="padding:8px 10px;font-size:.86em" data-ldgrow><b>' + esc(g.ru) + '</b> → ' + esc(TR(g.to)) + ' · ' + c.cost + ' зол., ' + dn(c.days) +
        '<div class="muted" style="font-size:.92em;margin-top:2px">Нужно: ' + esc(need.join(', ')) + '. ' + (g.found ? 'Поселение получит имя, налог, порядок, жителей и постройки.' : 'Больше налогов, людей и места для построек.') + '</div>';
      if (g.found) { var nv = nameDraft !== null ? nameDraft : (LD.NEWNAME[k] || LD.baseName(k)); h += '<div style="margin-top:6px">Имя поселения: <input id="ldNewName" maxlength="24" value="' + esc(nv) + '" style="width:60%"></div>'; }
      h += B('data-ldgrowgo', '⬆ ' + esc(g.ru) + ' · ' + c.cost + ' зол.', c.ok ? '' : c.why, 'red') + why(c.ok ? '' : c.why) + '</div>';
    }
    // buildings
    h += '<h3 style="margin:10px 0 4px">Постройки</h3>';
    if (!LD.RANK[t]) h += '<p class="muted" style="font-size:.84em;font-family:\'DQBody\',serif">' + (t === 'ruins' ? 'Среди руин строить не для кого: сначала отстрой поселение.' : 'В глуши строить не для кого: сначала поставь поселение.') + '</p>';
    else h += LD.BLD_ORDER.map(function (b) {
      var D = LD.BLD[b], have = LD.built(st, k, b), cb = LD.canBuild(st, k, b), hide = b === 'palisade' && LD.built(st, k, 'walls');
      if (hide) return '';
      return '<div class="card" style="padding:6px 10px;margin:5px 0;font-size:.85em" data-ldb="' + b + '"><b>' + D.ic + ' ' + esc(D.ru) + '</b>' + (have ? ' <span style="color:#7fb77e">✓ построено</span>' : ' <span class="muted">· ' + cb.cost + ' зол., ' + dn(cb.days) + '</span>') +
        '<div class="muted" style="font-size:.92em">' + esc(cap(D.say)) + '</div>' + (have ? '' : B('data-ldbuild="' + b + '"', 'Строить', cb.ok ? '' : cb.why) + why(cb.ok ? '' : cb.why)) + '</div>';
    }).join('');
    // the way of life
    h += '<h3 style="margin:10px 0 4px">Уклад</h3><p class="muted" style="font-size:.8em;margin:0 0 4px;font-family:\'DQBody\',serif">Чем живут люди этой земли. Первый выбор даром, потом — 10 зол. и не чаще раза в 10 дней.</p>';
    h += LD.WAY_ORDER.map(function (w) { var W = LD.WAYS[w], on = dv.way === w; return '<div class="card" style="padding:6px 10px;margin:5px 0;font-size:.85em' + (on ? ';border-left:3px solid #d8b25a' : '') + '" data-ldw="' + w + '"><b>' + esc(W.ru) + '</b>' + (on ? ' <span style="color:#d8b25a">✓ так и живут</span>' : '') + '<div class="muted" style="font-size:.92em">' + esc(cap(W.say)) + '</div>' + (on ? '' : B('data-ldway="' + w + '"', 'Выбрать')) + '</div>'; }).join('');
    // a name
    if (LD.founded(st, k)) h += '<h3 style="margin:10px 0 4px">Имя</h3><div class="card" style="padding:8px 10px;font-size:.86em">Это место поставил твой двор — назови его как хочешь.<div style="margin-top:6px"><input id="ldRename" maxlength="24" value="' + esc(NN(k)) + '" style="width:60%"> ' + B('data-ldrename', 'Переименовать') + '</div></div>';
    if (LD.built(st, k, 'smithy') && G.UI.forge) h += '<div class="card" style="padding:8px 10px;font-size:.86em">⚒ В кузне этой земли героя переоденут и перекуют даром — если герой здесь.' + B('data-ldforge', '⚒ Облик снаряжения', G.MAP.here(st) === k ? '' : 'герой не здесь') + '</div>';
    h += '<div class="row" style="margin-top:10px"><button class="btn ghost" id="ldDevX" style="min-height:44px">Закрыть</button></div>';
    body.innerHTML = h; body.scrollTop = y;
    var done = function (r) { if (G.UI.rlDone(r)) { nameDraft = null; } draw(); if (document.querySelector('.modal.courtm')) { try { var sc = document.querySelector('.modal.courtm .scroll'), yy = sc ? sc.scrollTop : 0; G.UI.court('lands'); var s2 = document.querySelector('.modal.courtm .scroll'); if (s2) s2.scrollTop = yy; var me = document.querySelector('.modal.lddevm'); if (me) document.body.appendChild(me); } catch (e) {} } };
    var q = function (s) { return body.querySelector(s); };
    var nn = q('#ldNewName'); if (nn) nn.oninput = function () { nameDraft = nn.value; };
    if (q('[data-ldstop]')) q('[data-ldstop]').onclick = function () { G.UI.confirm('Остановить работу? В казну вернётся половина заплаченного.', function () { done(LD.stop(st, k)); }); };
    if (q('[data-ldgrowgo]')) q('[data-ldgrowgo]').onclick = function () { var c = LD.canGrow(st, k); if (!c.ok) { G.UI.toast(cap(c.why)); return; } var nm = nn ? nn.value : undefined; if (nn) { var v = LD.nameOk(st, k, nm); if (!v.ok) { G.UI.toast(cap(v.why)); return; } nm = v.nm; }
      G.UI.confirm(c.g.ru + (nm ? ' «' + nm + '»' : '') + '? Из казны — ' + c.cost + ' зол., работа на ' + dn(c.days) + '.', function () { done(LD.grow(st, k, { name: nm })); }); };
    body.querySelectorAll('[data-ldbuild]').forEach(function (b) { b.onclick = function () { if (b.disabled) return; var id = b.dataset.ldbuild, c = LD.canBuild(st, k, id); if (!c.ok) { G.UI.toast(cap(c.why)); return; } G.UI.confirm('Строить: ' + LD.BLD[id].ru.toLowerCase() + '? Из казны — ' + c.cost + ' зол., ' + dn(c.days) + '.', function () { done(LD.build(st, k, id)); }); }; });
    body.querySelectorAll('[data-ldway]').forEach(function (b) { b.onclick = function () { done(LD.setWay(st, k, b.dataset.ldway)); }; });
    if (q('[data-ldrename]')) q('[data-ldrename]').onclick = function () { done(LD.rename(st, k, q('#ldRename').value)); };
    if (q('[data-ldforge]')) q('[data-ldforge]').onclick = function () { if (q('[data-ldforge]').disabled) return; G.UI.forge(); };
    q('#ldDevX').onclick = function () { m.remove(); };
  };
  draw(); return m;
};
document.addEventListener('click', function (ev) { var b = ev.target && ev.target.closest ? ev.target.closest('[data-lddev]') : null; if (!b || b.disabled) return; ev.stopPropagation(); G.UI.ldDev(b.dataset.lddev); }, true);

// ---------------------------------------------------------------- the map: the place sheet says how a land grew
var _mi = G.UI.mapInfo; G.UI.mapInfo = function (st, id) { var s = _mi.apply(this, arguments);
  try { if (!id || !G.MAP.known(st, id)) return s; var x = LD.dev(st, id); if (!x) return s; var add = [];
    if (x.nm || x.ty) add.push('прежде — ' + esc(x.nm ? LD.baseName(id) + ' (' + TR(LD.baseType(id)) + ')' : TR(LD.baseType(id))));
    var bl = LD.blist(st, id); if (bl.length) add.push(bl.map(function (b) { return LD.BLD[b].ic + ' ' + esc(LD.BLD[b].ru.toLowerCase()); }).join(', '));
    if (x.pj && LD.has(st, id)) add.push('⚒ ' + esc(LD.pjRu(st, id)) + ' до дня ' + x.pj.end);
    if (add.length) s += '<div style="margin-top:4px;font-size:.82em" class="muted" data-mapgrow>🏗 ' + add.join(' · ') + '</div>'; } catch (e) { if (G.DEBUG) throw e; }
  return s; };
// the map draws what the save made of the world
if (G.UI.mapSvg) { var _ms = G.UI.mapSvg; G.UI.mapSvg = function (st) { try { if (st && st.pc) LD.ensure(st); } catch (e) { if (G.DEBUG) throw e; } return _ms.apply(this, arguments); }; }
})();
