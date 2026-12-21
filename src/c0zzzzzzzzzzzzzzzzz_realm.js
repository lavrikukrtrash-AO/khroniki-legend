// c0zzzzzzzzzzzzzzzzz_realm: v0.8.0 the «🏛 Двор» screen and the people's actions.
//  - «Двор»: without a faction — the form to found one (name, kind; 30 gold) and the posts that are open anyway (a bowed faction's
//    governor, the led sect, the hideout). With one: the header (people, strength, treasury and what a day brings, influence, order),
//    four tabs — «Дело» (the standing order, the treasury, disband), «Должности» (every post: who holds it, how good, how loyal,
//    dismiss / replace / appoint), «Люди» (everyone the hero could ask, what they would be good at and whether they would agree),
//    «Летопись». Appointing opens a picker with each candidate's skill and answer.
//  - On a person's card in «Знакомые»: the post they hold, «🎁 Подарок» (gold or a thing, when they are here) and «🏛 Должность».
//  - On the map: the residents of a place the hero has met, and how many more live there.
(function () {
var esc = G.esc, RL = G.RL, FK = G.FK;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var gf = function (s, g) { return String(s).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, function (a, m, f) { return g === 'f' ? f : m; }); };
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var B = function (attrs, label, why, cls) { return '<button class="btn small' + (cls ? ' ' + cls : '') + '" ' + attrs + (why ? ' disabled title="' + esc(why) + '"' : '') + ' style="margin:4px 6px 0 0;min-height:0;padding:5px 11px">' + label + '</button>'; };
var bar = function (v, max, col) { return '<span style="display:inline-block;width:64px;height:7px;border-radius:4px;background:#2a2530;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:' + Math.round(100 * G.clamp(v, 0, max) / max) + '%;background:' + col + '"></span></span>'; };
var loyCol = function (l) { return l >= 7 ? '#7fb77e' : l >= 4 ? '#d8b25a' : '#d0645c'; };
G.UI._rlTab = 'realm';
G.UI.rlDone = function (r, okText) {
  var st = G.UI.st; if (!r) return false; if (!r.ok) { G.UI.toast(cap(r.why || 'не вышло')); return false; }
  var s = okText || r.say || ''; if (r.ch && r.ch.length) s = (s ? s + ': ' : '') + r.ch.map(function (x) { return x.replace(/^🏛 /, ''); }).join(', ');
  if (s) { st.log.push({ t: 'sys', s: '🏛 ' + s }); G.UI.toast(s.length > 140 ? s.slice(0, 139) + '…' : s); }
  if (G.UI.renderTop) G.UI.renderTop(); G.DM.autosave(st); if (document.getElementById('story') && G.UI.renderGame) G.UI.renderGame(); return true;
};
G.UI.court = function (tab) {
  var st = G.UI.st; if (!st || !st.pc) return; RL.ensure(st); RL.sync(st);
  if (tab) G.UI._rlTab = tab; document.querySelectorAll('.modal.courtm').forEach(function (x) { x.remove(); });
  var m = G.UI.modal('Двор', ''), body = m.querySelector('.scroll') || m; m.classList.add('courtm');
  var redraw = function () { var y = body.scrollTop; body.innerHTML = G.UI.courtHtml(); bind(); body.scrollTop = y; };
  var act = function (r, okText) { G.UI.rlDone(r, okText); if (document.body.contains(m)) redraw(); return r; };
  var bind = function () {
    var q = function (s) { return body.querySelector(s); }, all = function (s, f) { body.querySelectorAll(s).forEach(function (b) { b.onclick = function () { f(b); }; }); };
    all('[data-rltab]', function (b) { G.UI._rlTab = b.dataset.rltab; redraw(); body.scrollTop = 0; });
    all('[data-rlkind]', function (b) { body.querySelectorAll('[data-rlkind]').forEach(function (x) { x.classList.toggle('on', x === b); x.style.borderColor = x === b ? '#c9a27a' : ''; }); body.dataset.kind = b.dataset.rlkind; });
    var f = q('#rlFound'); if (f) f.onclick = function () { var nm = (q('#rlName').value || '').trim(), k = body.dataset.kind || 'order'; G.UI.confirm('Основать ' + RL.KINDS[k].ru + ' «' + nm + '» за ' + RL.FOUND_COST + ' зол.?', function () { act(RL.found(st, nm, k)); }); };
    all('[data-rlorder]', function (b) { if (b.dataset.on) return; act(RL.setOrder(st, b.dataset.rlorder)); });
    all('[data-rlgold]', function (b) { var v = b.dataset.rlgold, R = RL.get(st), n = v === 'in' ? (st.pc.gold || 0) : v === 'out' ? -R.gold : +v; act(RL.give(st, n)); });
    all('[data-rlfire]', function (b) { var k = b.dataset.rlfire, x = RL.holder(st, k); G.UI.confirm('Снять ' + (x ? x.name : '') + ' с должности «' + RL.title(k, x && x.g) + '»?', function () { act(RL.dismiss(st, k)); }); });
    all('[data-rlpick]', function (b) { G.UI.rlPick(b.dataset.rlpick, null, function () { if (document.body.contains(m)) redraw(); }); });
    all('[data-rlwho]', function (b) { G.UI.rlPick(null, b.dataset.rlwho, function () { if (document.body.contains(m)) redraw(); }); });
    var d = q('#rlDisband'); if (d) d.onclick = function () { var R = RL.get(st); G.UI.confirm('Распустить «' + R.name + '»? Люди разойдутся, должности при деле опустеют, казна (' + R.gold + ' зол.) вернётся к тебе. Это не отменить.', function () { act(RL.disband(st)); }); };
  };
  redraw(); return m;
};
G.UI.courtHtml = function () {
  var st = G.UI.st, R = RL.get(st), tab = G.UI._rlTab, out = '';
  if (R) { var N = G.MAP.NODES[R.seat], K = RL.KINDS[R.kind], net = RL.income(st) - RL.upkeep(st) - RL.wages(st) - RL.ORDERS[R.ord].cost;
    out += '<div class="card" style="padding:10px" data-rlhead><b style="font-size:1.05em">' + K.icon + ' ' + esc(R.name) + '</b><div class="muted" style="font-size:.84em">' + esc(cap(K.ru)) + ' · место сбора: ' + esc(N ? N.name : '') + ' · с дня ' + R.founded + (G.MAP.here(st) === R.seat ? ' · <span style="color:#7fb77e">ты здесь</span>' : '') + '</div>' +
      '<div style="font-size:.86em;margin-top:6px;line-height:1.6" data-rlstats>👥 Людей ' + R.members + ' · ⚔ Сила ' + RL.power(st) + '<br>💰 Казна ' + R.gold + ' зол. (' + (net >= 0 ? '+' : '−') + Math.abs(net) + ' в день: доход ' + RL.income(st) + ', содержание ' + RL.upkeep(st) + ', жалованье ' + RL.wages(st) + (RL.ORDERS[R.ord].cost ? ', приказ ' + RL.ORDERS[R.ord].cost : '') + ')' +
      '<br>📜 Влияние ' + R.infl + '/100 ' + bar(R.infl, 100, '#8fa9d8') + ' · ⚖ Порядок ' + R.order + '/10 ' + bar(R.order, 10, R.order >= 5 ? '#7fb77e' : R.order >= 3 ? '#d8b25a' : '#d0645c') + '</div></div>'; }
  out += '<div class="tabs" style="padding:6px 0 4px;gap:3px">' + [['realm', R ? 'Дело' : 'Основать'], ['posts', 'Должности'], ['people', 'Люди'], ['log', 'Летопись']].map(function (t) { return '<button data-rltab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '" style="padding:6px 5px;flex:1 1 auto;font-size:.86em">' + t[1] + '</button>'; }).join('') + '</div>';
  if (tab === 'posts') return out + G.UI.rlPostsHtml(st);
  if (tab === 'people') return out + G.UI.rlPeopleHtml(st);
  if (tab === 'log') return out + G.UI.rlLogHtml(st);
  return out + (R ? G.UI.rlRealmHtml(st) : G.UI.rlFoundHtml(st));
};
G.UI.rlFoundHtml = function (st) {
  var node = G.MAP.here(st), N = G.MAP.NODES[node], wild = N && /^(ruins|wilds)$/.test(N.type), why = wild ? 'в глуши нет людей, которые пойдут за тобой' : (st.pc.gold || 0) < RL.FOUND_COST ? 'нужно ' + RL.FOUND_COST + ' зол. (у тебя ' + (st.pc.gold || 0) + ')' : '';
  return note('Своё дело — орден, гильдия, рота, братство или община. Место сбора — там, где ты сейчас (' + esc(N ? N.name : '') + '). Знакомые получат должности, люди будут работать по твоему приказу, а казна — расти или таять.') +
    '<div class="card" style="padding:10px"><label style="font-size:.86em">Название</label><input type="text" id="rlName" maxlength="40" placeholder="Например: Орден Серой Розы" style="width:100%;margin:4px 0 8px">' +
    RL.KIND_ORDER.map(function (k, i) { var K = RL.KINDS[k]; return '<button class="btn small' + (i === 0 ? ' on' : '') + '" data-rlkind="' + k + '" style="display:block;width:100%;text-align:left;margin:4px 0;padding:6px 10px;min-height:0' + (i === 0 ? ';border-color:#c9a27a' : '') + '">' + K.icon + ' <b>' + esc(cap(K.ru)) + '</b><br><span class="muted" style="font-size:.8em">' + esc(K.fx) + '</span></button>'; }).join('') +
    B('id="rlFound"', '🏛 Основать за ' + RL.FOUND_COST + ' зол.', why) + (why ? '<div class="muted" style="font-size:.76em;color:#c9a27a">' + esc(cap(why)) + '</div>' : '') + '</div>' +
    (RL.slots(st).length ? note('Уже сейчас можно раздать должности: ' + esc(RL.slots(st).map(function (k) { return RL.title(k, 'm'); }).join(', ')) + ' — вкладка «Должности».') : '');
};
G.UI.rlRealmHtml = function (st) {
  var R = RL.get(st), out = '<h3 style="margin:8px 0 4px">Приказ людям</h3>' + note('Чем заняты люди день за днём. Действует, пока не сменишь.');
  out += RL.ORDER_KEYS.map(function (k) { var O = RL.ORDERS[k], on = R.ord === k; return '<button class="btn small" data-rlorder="' + k + '" style="display:block;width:100%;text-align:left;margin:4px 0;padding:6px 10px;min-height:0' + (on ? ';border-color:#c9a27a;background:#2a2218;color:#e8cfa0;opacity:1' : '') + '"' + (on ? ' aria-pressed="true" data-on="1"' : '') + '>' + (on ? '▶ ' : '') + '<b>' + esc(O.ru) + '</b>' + (on ? ' <span style="font-size:.75em;color:#c9a27a">· сейчас</span>' : '') + '<br><span class="' + (on ? '' : 'muted') + '" style="font-size:.8em' + (on ? ';color:#cdbb9a' : '') + '">' + esc(O.fx) + '</span></button>'; }).join('');
  out += '<h3 style="margin:10px 0 4px">Казна</h3><div class="card" style="padding:8px 10px;font-size:.88em">В казне ' + R.gold + ' зол., у тебя ' + (st.pc.gold || 0) + ' зол.<div>' + B('data-rlgold="10"', '+10', (st.pc.gold || 0) < 10 ? 'нет 10 зол.' : '') + B('data-rlgold="50"', '+50', (st.pc.gold || 0) < 50 ? 'нет 50 зол.' : '') + B('data-rlgold="in"', 'Всё в казну', !(st.pc.gold > 0) ? 'нет золота' : '') + B('data-rlgold="out"', 'Забрать всё', !R.gold ? 'казна пуста' : '') + '</div></div>';
  out += '<div style="margin-top:14px">' + B('id="rlDisband"', 'Распустить', '', 'red') + '</div>';
  return out;
};
G.UI.rlGroups = function (st) {
  var gr = [], sl = RL.slots(st), by = function (pre) { return sl.filter(function (k) { return k.indexOf(pre) === 0; }); };
  if (by('own.').length) gr.push(['Своё дело', by('own.')]);
  if (G.FW) G.FW.IDS.forEach(function (f) { var l = by('vas.' + f + '.'); if (l.length) gr.push(['«' + G.FW.name(f) + '» (подчинена)', l]); });
  if (G.DK) G.DK.IDS.forEach(function (s) { var l = by('sect.' + s + '.'); if (l.length) gr.push([G.DK.SECTS[s].name + ' (ты во главе)', l]); });
  if (by('home.').length) gr.push(['Убежище', by('home.')]);
  return gr;
};
G.UI.rlPostsHtml = function (st) {
  var gr = G.UI.rlGroups(st); if (!gr.length) return note('Должностей пока нет. Основай своё дело (вкладка «Основать»), подчини фракцию, возглавь секту или обзаведись убежищем — и сможешь ставить людей на места.');
  return gr.map(function (g) { return '<h3 style="margin:10px 0 4px">' + esc(g[0]) + '</h3>' + g[1].map(function (k) { var d = RL.def(k), x = RL.holder(st, k);
    var head = '<b style="font-size:.92em">' + esc(RL.title(k, x ? x.g : 'm')) + '</b>' + (d.pay ? ' <span class="muted" style="font-size:.78em">· ' + d.pay + ' зол./день</span>' : '') + '<div class="muted" style="font-size:.78em">' + esc(cap(d.fx)) + '</div>';
    if (!x) return '<div class="card" style="padding:8px 10px;margin:6px 0" data-rlpost="' + esc(k) + '">' + head + '<div class="muted" style="font-size:.84em;margin-top:4px">— свободно —</div>' + B('data-rlpick="' + esc(k) + '"', 'Назначить…') + '</div>';
    return '<div class="card" style="padding:8px 10px;margin:6px 0" data-rlpost="' + esc(k) + '">' + head + '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><div style="flex:0 0 44px">' + G.UI.npcFace({ name: x.name }, 44) + '</div><div style="flex:1;min-width:0;font-size:.86em"><b>' + esc(x.name) + '</b><br><span class="muted">' + esc(cap(RL.compText(x.comp, x.g))) + '</span><br>верность ' + bar(x.loy, 10, loyCol(x.loy)) + ' ' + x.loy + '/10 · ' + esc(gf(RL.moodOf(x.loy), x.g)) + (x.unpaid ? ' · <span style="color:#d0645c">не плачено ' + x.unpaid + ' дн.</span>' : '') + '</div></div>' + B('data-rlpick="' + esc(k) + '"', 'Сменить…') + B('data-rlfire="' + esc(k) + '"', 'Снять') + '</div>'; }).join(''); }).join('');
};
// everyone the hero could ask: [{e (known entry), P, posts:[{key, comp, ask}]}]
G.UI.rlCands = function (st, onlyKey) {
  var sl = onlyKey ? [onlyKey] : RL.slots(st), out = [];
  G.NP.known(st).forEach(function (e) { var P = RL.who(st, e.name); if (!P || P.why) return; var held = RL.postOf(st, P.name);
    out.push({ e: e, P: P, held: held, posts: sl.map(function (k) { return { key: k, comp: RL.comp(st, P, k), ask: RL.ask(st, P, k) }; }).sort(function (a, b) { return b.comp - a.comp || (b.ask.ok ? 1 : 0) - (a.ask.ok ? 1 : 0); }) }); });
  return out;
};
G.UI.rlPeopleHtml = function (st) {
  var c = G.UI.rlCands(st); if (!c.length) return note('Здесь появятся знакомые, которых можно позвать на службу: взрослые, живые и знающие тебя. Знакомься с людьми — в каждом месте живут свои.');
  var sl = RL.slots(st); return note('Знакомых, кого можно позвать на службу: ' + c.length + '. Умение зависит от ремесла и нрава; согласие — от дружбы, славы двора и характера.') + c.sort(function (a, b) { return (b.posts[0] ? b.posts[0].comp : 0) - (a.posts[0] ? a.posts[0].comp : 0); }).map(function (x) { var best = x.posts.slice(0, 2);
    return '<div class="card" style="padding:8px 10px;margin:6px 0;display:flex;gap:8px" data-rlcand="' + esc(x.e.alias) + '"><div style="flex:0 0 44px">' + G.UI.npcFace(x.e, 44) + '</div><div style="flex:1;min-width:0;font-size:.86em"><b>' + esc(x.P.name) + '</b>' + (x.P.age ? ' <span class="muted">' + x.P.age + ' л.</span>' : '') + (x.P.role ? '<br><span class="muted">' + esc(x.P.role) + '</span>' : '') +
      (x.held ? '<br><span class="chip good">' + esc(RL.title(x.held, x.P.g)) + '</span>' : best.length ? '<br>' + best.map(function (p) { return '<span class="muted" style="font-size:.9em">' + esc(RL.title(p.key, x.P.g)) + ': ' + esc(RL.compText(p.comp, x.P.g)) + (p.ask.ok ? ' ✔' : ' ✖') + '</span>'; }).join('<br>') : '') +
      (sl.length && !x.held ? '<div>' + B('data-rlwho="' + esc(x.P.name) + '"', 'Предложить должность…') + '</div>' : '') + '</div></div>'; }).join('');
};
G.UI.rlLogHtml = function (st) { var r = RL.ensure(st); return r.log.length ? r.log.slice().reverse().map(function (l) { return '<div style="font-size:.86em;padding:4px 0;border-bottom:1px solid #28232e" data-rllog><span class="muted">День ' + l.d + ':</span> ' + esc(l.s) + '</div>'; }).join('') : note('Пока ничего не случилось.'); };
// the picker: for one post (who?) or for one person (which post?)
G.UI.rlPick = function (key, name, after) {
  var st = G.UI.st, m, rows = '', html;
  if (key) { var list = G.UI.rlCands(st, key).filter(function (x) { return !x.held || x.held !== key; }).sort(function (a, b) { return b.posts[0].comp - a.posts[0].comp || (b.posts[0].ask.ok ? 1 : 0) - (a.posts[0].ask.ok ? 1 : 0); });
    rows = list.map(function (x) { var p = x.posts[0]; return '<div class="card" style="padding:8px 10px;margin:6px 0;display:flex;gap:8px" data-rlrow><div style="flex:0 0 40px">' + G.UI.npcFace(x.e, 40) + '</div><div style="flex:1;min-width:0;font-size:.86em"><b>' + esc(x.P.name) + '</b>' + (x.P.role ? ' <span class="muted">— ' + esc(x.P.role) + '</span>' : '') + '<br>' + esc(cap(RL.compText(p.comp, x.P.g))) + (x.held ? ' · <span class="muted">сейчас: ' + esc(RL.title(x.held, x.P.g)) + '</span>' : '') + '<br>' + (p.ask.ok ? '<span style="color:#7fb77e">✔ согласится</span>' : '<span style="color:#d0645c">✖ откажет: ' + esc(p.ask.why || '') + '</span>') + '<div>' + B('data-rlgo="' + esc(x.P.name) + '|' + esc(key) + '"', 'Предложить', x.held ? 'сначала сними с нынешней должности' : '') + '</div></div></div>'; }).join('');
    html = note(esc(cap(RL.def(key).fx)) + '.') + (rows || note('Некого предложить: нужен знакомый взрослый человек, который не служит на другой должности.'));
    m = G.UI.modal(RL.title(key, 'm'), html); }
  else { var P = RL.who(st, name); if (!P || P.why) { G.UI.toast(cap((P && P.why) || 'кого?')); return; }
    rows = RL.slots(st).filter(function (k) { return !RL.holder(st, k) || RL.holder(st, k).al !== P.al; }).map(function (k) { var c = RL.comp(st, P, k), a = RL.ask(st, P, k), x = RL.holder(st, k); return { k: k, c: c, a: a, x: x }; }).sort(function (a, b) { return b.c - a.c; }).map(function (o) {
      return '<div class="card" style="padding:8px 10px;margin:6px 0;font-size:.86em" data-rlrow><b>' + esc(RL.title(o.k, P.g)) + '</b>' + (o.x ? ' <span class="muted">(сейчас: ' + esc(o.x.name) + ')</span>' : '') + '<br>' + esc(cap(RL.compText(o.c, P.g))) + ' · ' + (o.a.ok ? '<span style="color:#7fb77e">✔ согласится</span>' : '<span style="color:#d0645c">✖ откажет: ' + esc(o.a.why || '') + '</span>') + '<div>' + B('data-rlgo="' + esc(P.name) + '|' + esc(o.k) + '"', 'Предложить', RL.postOf(st, P.name) ? 'сначала сними с нынешней должности' : '') + '</div></div>'; }).join('');
    m = G.UI.modal(P.name, note('Какую должность предложить?') + (rows || note('Свободных должностей нет.'))); }
  m.querySelectorAll('[data-rlgo]').forEach(function (b) { b.onclick = function () { var p = b.dataset.rlgo.split('|'), r = RL.appoint(st, p[0], p[1]); if (r.ok) { G.UI.rlDone(r); m.remove(); if (after) after(); } else { G.UI.toast(cap(r.why || 'не вышло')); if (r.refused) { G.DM.autosave(st); } } }; });
  return m;
};
// gifts
G.UI.rlGift = function (name) {
  var st = G.UI.st, c = st.pc, P = RL.who(st, name); if (!P) return;
  var items = c.inv.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { return !x.it.eq && !x.it.quest; });
  var html = note('Подарок меняет отношение: чем ценнее, тем сильнее. Жадных радует золото, гордых обижает мелочь. Раз в день каждому.') + '<div class="card" style="padding:8px 10px">💰 Золото (у тебя ' + (c.gold || 0) + '):<div>' + [5, 20, 50].map(function (n) { return B('data-rlg="g' + n + '"', n + ' зол.', (c.gold || 0) < n ? 'не хватает золота' : ''); }).join('') + '</div></div>' +
    (items.length ? '<h3 style="margin:10px 0 4px">Вещи</h3>' + items.map(function (x) { return '<div class="card" style="padding:6px 10px;margin:4px 0;display:flex;align-items:center;gap:8px;font-size:.86em"><div style="flex:1;min-width:0">' + esc(G.N.itemName(x.it)) + (x.it.qty > 1 ? ' ×' + x.it.qty : '') + ' <span class="muted">≈' + ((G.IS && G.IS.value(x.it)) || 1) + ' зол.</span></div>' + B('data-rlg="i' + x.i + '"', 'Подарить') + '</div>'; }).join('') : note('Вещей, которые можно отдать, нет (надетое и квестовое не дарят).'));
  var m = G.UI.modal('Подарок: ' + P.name, html);
  m.querySelectorAll('[data-rlg]').forEach(function (b) { b.onclick = function () { var v = b.dataset.rlg, r = RL.gift(st, P.name, v.charAt(0) === 'g' ? { gold: +v.slice(1) } : { idx: +v.slice(1) }); if (r.ok) { G.UI.toast(r.say); G.DM.autosave(st); m.remove(); G.UI.closeModals(); if (G.UI.renderGame) G.UI.renderGame(); } else G.UI.toast(cap(r.why)); }; });
  return m;
};
// the card in «Знакомые»: the post, a gift, a post to offer
var _card = G.UI.npcCard; G.UI.npcCard = function (e) {
  var h = _card.apply(this, arguments), st = G.UI.st; if (!st || !e || st.combat) return h;
  try { var P = RL.who(st, e.name); if (!P) return h; var held = RL.postOf(st, P.name), btn = [];
    if (held) btn.push('<span class="chip good" data-rlheld>🏛 ' + esc(RL.title(held, P.g)) + '</span>');
    if (!P.why || /знаком/.test(P.why)) { if (P.met && RL.present(st, P)) btn.push('<button class="btn small" data-rlgiftbtn="' + esc(P.name) + '" style="margin:4px 6px 0 0;min-height:0;padding:4px 10px">🎁 Подарок</button>'); }
    if (!P.why && !held && RL.slots(st).length) btn.push('<button class="btn small" data-rlpostbtn="' + esc(P.name) + '" style="margin:4px 6px 0 0;min-height:0;padding:4px 10px">🏛 Должность</button>');
    if (!btn.length) return h; return h.replace(/<\/div><\/div>$/, '<div style="margin-top:4px">' + btn.join(' ') + '</div></div></div>'); } catch (x) { if (G.DEBUG) throw x; return h; }
};
document.addEventListener('click', function (ev) {
  var b = ev.target && ev.target.closest ? ev.target.closest('[data-rlgiftbtn],[data-rlpostbtn]') : null; if (!b) return; ev.stopPropagation(); if (!G.UI.st) return;
  if (b.dataset.rlgiftbtn) G.UI.rlGift(b.dataset.rlgiftbtn); else G.UI.rlPick(null, b.dataset.rlpostbtn, function () { if (G.UI.renderGame) G.UI.renderGame(); });
}, true);
// the sheet and the menu
var _sh = G.UI.sheet;
G.UI.sheet = function () { var r = _sh.apply(this, arguments); try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || st.combat || m.querySelector('#bCourt')) return r;
  var at = m.querySelector('#bHome') || m.querySelector('#bCraft') || m.querySelector('#bFw') || m.querySelector('#bLook'); var R = RL.get(st);
  if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bCourt" style="margin-top:8px">🏛 Двор' + (R ? '' : '') + '</button>'); m.querySelector('#bCourt').onclick = function () { G.UI.court(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
var _menu = G.UI.menu;
G.UI.menu = function () { var r = _menu.apply(this, arguments); try { var m = G.UI.topModal, st = G.UI.st, at = m && (m.querySelector('#mCodex') || m.querySelector('#mSave')); if (at && st && st.pc && !m.querySelector('#mCourt')) { at.insertAdjacentHTML('beforebegin', '<button class="btn" id="mCourt">🏛 Двор</button>'); m.querySelector('#mCourt').onclick = function () { m.remove(); G.UI.court(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
// the map: who lives in a place
var _info = G.UI.mapInfo; G.UI.mapInfo = function (st, id) { var s = _info.apply(this, arguments);
  try { if (FK && st && st.folk) { var all = FK.at(st, id), met = all.filter(function (p) { return FK.met(st, p); }), R = RL.get(st);
      if (all.length) s += '<div style="margin-top:6px;font-size:.84em" data-mapfolk><b>Жители</b>: ' + (met.length ? met.map(function (p) { return esc(p.n) + ' <span class="muted">(' + esc(p.r) + (p.post ? ', 🏛 ' + esc(p.post) : '') + ')</span>'; }).join('; ') + (all.length > met.length ? '; ' : '') : '') + (all.length > met.length ? '<span class="muted">ещё ' + (all.length - met.length) + ' незнаком' + (all.length - met.length === 1 ? 'ый' : 'ых') + '</span>' : '') + '</div>';
      if (R && R.seat === id) s += '<div style="margin-top:4px;color:#e8c27a;font-size:.86em">🏛 Здесь собирается «' + esc(R.name) + '».</div>'; } } catch (e) { if (G.DEBUG) throw e; }
  return s; };
})();
