// a8zzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_kingdom: v0.9.14 the kingdom and its lands at play (data: a4zzz_mapz_kingdom, G.KD).
//  - Where the hero is: the land of the current place; crossing into another land writes a journal line and a log line with
//    the boundary sign, and the master is told for a turn or two that the hero has just come into a new land.
//  - The master sees «КРАЙ»: lord, bond with the crown, law, customs, troubles, dangers, holdings, rumours and the land's secret
//    (master only); in the backup (lite) prompt a short line. SYSTEM gets a short map of the eight lands and their lords.
//  - A land whose seat the hero's court holds has the hero for its lord (the codex and the master say so).
//  - The codex: a section «Королевство» — the realm, the king and the court, the history, law and coin, faith and estates,
//    the neighbours, and an article for each land (the secret is never there). A place article links to its land.
//  - Old saves: names restyled in v0.9.14 (the ash, the plague, the disgraced) are renamed in the save once — quest titles,
//    items, people, sects, the master's notes and summary; the player's story text stays as it was. The player gets one log
//    line, the master a note for a few turns, listing what was renamed.
(function () {
var KD = G.KD; if (!KD || !G.MAP) return;
var own = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
var cut = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
KD.ensure = function (st) {
  if (!st || typeof st !== 'object') return null;
  if (!st.kd || typeof st.kd !== 'object' || Array.isArray(st.kd)) st.kd = {};
  var k = st.kd; if (typeof k.prov !== 'string' || !own(KD.PROV, k.prov)) { k.prov = ''; try { k.prov = KD.here(st); } catch (e) { k.prov = ''; } }
  if (!k.seen || typeof k.seen !== 'object' || Array.isArray(k.seen)) k.seen = {};
  Object.keys(k.seen).forEach(function (p) { if (!own(KD.PROV, p)) delete k.seen[p]; }); if (k.prov) k.seen[k.prov] = 1;
  if (k.cross && (typeof k.cross !== 'object' || !own(KD.PROV, k.cross.p))) delete k.cross;
  return k;
};
KD.here = function (st) { var n = G.MAP.NODES[G.MAP.here(st)]; return n && own(KD.PROV, n.prov) ? n.prov : ''; };
// the hero's court holds the seat of the land → the hero is its lord
KD.heroLord = function (st, pid) { var P = KD.PROV[pid]; if (!P || !st || !G.LD || !G.LD.has) return null; try { if (!G.LD.has(st, P.seat)) return null; } catch (e) { return null; }
  var R = G.RL && G.RL.get ? G.RL.get(st) : null; return { name: (st.pc && st.pc.name) || 'герой', court: R ? R.name : '' }; };
KD.heldIn = function (st, pid) { if (!G.LD || !G.LD.has) return []; return KD.places(pid).filter(function (k) { try { return G.LD.has(st, k); } catch (e) { return false; } }); };
KD.lordName = function (st, pid) { var P = KD.PROV[pid]; if (!P) return ''; var h = KD.heroLord(st, pid); if (h) return h.name + (h.court ? ' («' + h.court + '»)' : '') + ' — ты';
  return P.lord.age ? P.lord.name + ', ' + P.lord.age + ' ' + G.KD.years(P.lord.age) : P.lord.name; };
KD.years = function (n) { var d = n % 10, h = n % 100; return d === 1 && h !== 11 ? 'год' : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 'года' : 'лет'; };
KD.seatName = function (pid) { var P = KD.PROV[pid], n = P && G.MAP.NODES[P.seat]; return n ? n.name : ''; };
// the hero comes into another land: a journal line, a log line with the boundary sign, a chip; the master hears of it
KD.sync = function (st, ch) {
  var k = KD.ensure(st); if (!k) return ''; var p = KD.here(st); if (!p) return '';
  if (!k.prov) { k.prov = p; k.seen[p] = 1; return ''; }
  if (p === k.prov) return '';
  var from = k.prov, P = KD.PROV[p]; k.prov = p; k.seen[p] = 1; k.cross = { p: p, from: from, t: st.turn || 0 };
  if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: 'Граница: из края «' + KD.PROV[from].name + '» в край «' + P.name + '».' });
  if (Array.isArray(st.log)) st.log.push({ t: 'sys', s: '⚑ ' + P.border });
  if (Array.isArray(ch)) ch.push('⚑ край: ' + P.name);
  return p;
};
KD.fresh = function (st) { var c = st && st.kd && st.kd.cross; return !!(c && (st.turn || 0) - (c.t || 0) <= 1); };
// ---- what the master sees
KD.block = function (st) {
  var k = KD.ensure(st); var p = k && (KD.here(st) || k.prov); if (!p) return ''; var P = KD.PROV[p], L = P.lord, h = KD.heroLord(st, p), out = [];
  out.push('КРАЙ: ' + P.name + ' (столица края — ' + KD.seatName(p) + '; герб: ' + P.arms + '; девиз ' + P.motto + ').');
  out.push('Владетель: ' + (L.age ? L.name + ', ' + L.age + ' ' + KD.years(L.age) + (L.house ? ', ' + L.house : '') : L.name + (L.house ? ' (' + L.house + ')' : '')) + '. ' + L.about + ' К короне: ' + KD.CROWN[P.crown] + ' — ' + P.crownT);
  if (h) out.push('ГЕРОЙ — ВЛАДЕТЕЛЬ ЭТОГО КРАЯ: его двор держит ' + KD.seatName(p) + '. Местные старосты и знать обращаются к нему как к господину; прежний владетель смещён, бежал или ищет мира — как сложилось в истории.');
  else { var held = KD.heldIn(st, p); if (held.length) out.push('Земли героя в этом краю: ' + held.map(function (x) { return G.MAP.NODES[x].name; }).join(', ') + '.'); }
  out.push('Закон края: ' + P.law); out.push('Нравы и обычаи: ' + P.folk); out.push('Хозяйство: ' + P.trade); out.push('Вера: ' + P.faith);
  out.push('Беды сейчас: ' + P.trouble + ' Опасности: ' + P.dangers.join(', ') + '.');
  out.push('Приметные места края (можно вводить в сцену; названия держи такими): ' + P.holdings.map(function (x) { return x[0] + ' — ' + x[1]; }).join('; ') + '.');
  out.push('Слухи края: ' + P.rumours.join(' / '));
  out.push('Тайна края (только для мастера; не раскрывай, пока герой не докопается): ' + P.secret);
  if (KD.fresh(st) && st.kd.cross.p === p) out.push('ГЕРОЙ ТОЛЬКО ЧТО ВЪЕХАЛ В ЭТОТ КРАЙ из края «' + KD.PROV[st.kd.cross.from].name + '»: дай коротко почувствовать смену земли — межевой знак (' + cut(P.border, 140) + '), говор, закон, лица.');
  return out.join('\n');
};
KD.realmLine = function () { var R = KD.REALM; return 'КОРОЛЕВСТВО: ' + R.name + ', ' + KD.YEAR + ' год от Коронации; ' + R.dynasty + '. Король: ' + R.king + ' Наследник: ' + R.heir + ' Тайна двора (для мастера): ' + R.heirSecret; };
KD.lite = function (st) { var k = KD.ensure(st); var p = k && (KD.here(st) || k.prov); if (!p) return ''; var P = KD.PROV[p], h = KD.heroLord(st, p); // small: the backup prompt has a hard cap
  return 'КРАЙ: ' + P.name + ', владетель — ' + (h ? 'герой' : P.lord.age ? P.lord.name : P.lord.none) + '. ' + cut(P.trouble, 90) + (KD.fresh(st) && st.kd.cross.p === p ? ' Герой только что въехал в край.' : ''); };
KD.DOC = 'КОРОЛЕВСТВО И КРАЯ: ' + KD.REALM.name + ', ' + KD.YEAR + ' год от Коронации; король Казимир IV болен, принц Ярослав не показывается при дворе. Восемь краёв: ' +
  KD.IDS.map(function (p) { var P = KD.PROV[p]; return P.name + ' (' + KD.places(p).map(function (k) { return G.MAP.NODES[k].name; }).join(', ') + '; ' + (P.lord.age ? P.lord.name : P.lord.none) + ')'; }).join('; ') +
  '. Блок «КРАЙ» в контексте — закон, нравы, беды и приметные места края, где сейчас герой: опирайся на него, владетелей и места бери оттуда, новых владетелей краёв не выдумывай. Тайну края раскрывай, только когда герой до неё докопается.';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + KD.DOC;
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = KD.block(st); if (b) { b = KD.realmLine() + '\n' + b + (st.kd && st.kd.renamed && (st.turn || 0) - (st.kd.renamedT || 0) <= 3 ? '\n' + st.kd.renamed : ''); var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
// the backup prompt has a hard cap: the land's line goes in only where it pushes nothing else out (recent turns, the turn-in)
var _lite = G.PR.buildLite; G.PR.buildLite = function (st) { var msgs = _lite.apply(this, arguments); try { var b = KD.lite(st); if (b && msgs.length) { var size = msgs.reduce(function (a, m) { return a + m.content.length + 20; }, 0);
  if (size + b.length + 1 <= 15200) msgs[0] = { role: 'system', content: msgs[0].content + '\n' + b }; } } catch (e) { if (G.DEBUG) throw e; } return msgs; };
// crossings: by the map (travel) and by the story ([SCENE] into another place)
var _visit = G.MAP.visit; G.MAP.visit = function (st) { var r = _visit.apply(this, arguments); try { KD.sync(st, null); } catch (e) { if (G.DEBUG) throw e; } return r; };
var _apply = G.P.apply; G.P.apply = function (st, v) { var ch = _apply.apply(this, arguments); try { KD.sync(st, ch); } catch (e) { if (G.DEBUG) throw e; } return ch; };
// ---- old saves: the restyled names
// inflected forms first (the master's summary and notes speak in all cases), then plain names; each with what the player is told
KD.RX = [
  [/([Пп])епельн(ый|ого|ому|ым|ом) мор(а|у|ом|е)?(?![а-яё])/g, function (m, P, e) { var f = { 'ый': 'огильная хворь', 'ого': 'огильной хвори', 'ому': 'огильной хвори', 'ым': 'огильной хворью', 'ом': 'огильной хвори' }[e]; return (P === 'П' ? 'М' : 'м') + f; }, 'Пепельный мор → Могильная хворь'],
  [/([Пп])епельн(ая|ой|ую) сып(ь|и|ью)(?![а-яё])/g, function (m, P, e, z) { return (P === 'П' ? 'М' : 'м') + (e === 'ая' ? 'огильная хворь' : e === 'ую' ? 'огильную хворь' : z === 'ью' ? 'огильной хворью' : 'огильной хвори'); }, 'Пепельная сыпь → Могильная хворь'],
  [/Пепельн(ого|ый|ому|ым|ом) Крест(а|у|ом|е)?(?![а-яё])/g, function (m, e, z) { return 'Багрян' + e + ' Крест' + (z || ''); }, 'Орден Пепельного Креста → Орден Багряного Креста'],
  [/Пепельн[а-яё]* (?=От(ец|ца|цу|цом|це) Даромир)/g, '', 'Пепельный Отец Даромир → Отец Даромир'],
  [/Кольц(о|а|у|ом|е) Пепла/g, function (m, e) { return { 'о': 'Неугасимые', 'а': 'Неугасимых', 'у': 'Неугасимым', 'ом': 'Неугасимыми', 'е': 'Неугасимых' }[e]; }, 'Кольцо Пепла → Неугасимые'],
  [/Тиш(а|и|е|у|ей|ею)-пепельник(а|у|ом|е)?(?![а-яё])/g, function (m, a, e) { return 'Тиш' + a + ' ' + ({ '': 'Воробей', 'а': 'Воробья', 'у': 'Воробью', 'ом': 'Воробьём', 'е': 'Воробье' }[e || '']); }, 'Тиша-пепельник → Тиша Воробей'],
  [/Исчади(е|я|ю|ем|и) Пепла/g, function (m, e) { return 'Исчади' + e + ' Бездны'; }, 'Исчадие Пепла → Исчадие Бездны'],
  [/[Пп]исьм(о|а|у|ом|е) с пепельной печатью/g, function (m, e) { return m.charAt(0) + 'исьм' + e + ' с багряной печатью'; }, 'Письмо с пепельной печатью → Письмо с багряной печатью']
];
KD.RENAME = [
  ['Кровавый жрец Пепла', 'Кровавый жрец Неугасимых'], ['Пепельный бес', 'Огненный бес'], ['Пепельная печать', 'Огненная печать'], ['Пепельный бальзам', 'Полынный бальзам'], ['Ладан (5 палочек)', 'Благовония (5 палочек)'],
  ['Ладанка Сестры Ирмы', 'Мощевик Сестры Ирмы'], ['Меч Пепельной Присяги', 'Меч Последней Присяги'], ['Оберег от мора', 'Оберег от хвори'], ['Плащ Пепла', 'Плащ Сумерек'],
  ['Печать опального аббатства', 'Печать отлучённого аббатства'], ['Перстень с гербом опального рода', 'Перстень с родовым гербом'],
  ['Чумная крыса', 'Трупная крыса'], ['Чумной мертвец', 'Ходячий мертвец'], ['Пепельный волк', 'Серый волк'], ['Пепельный змей', 'Древний огненный змей'], ['Пепельный лич', 'Безликий лич'],
  ['Дыхание мора', 'Дыхание хвори'], ['Пепельное дыхание', 'Пламя змея'],
  ['Ученик чумного лекаря', 'Ученик лекаря-клювоноса'], ['Ученица чумного лекаря', 'Ученица лекаря-клювоноса'], ['Опальный дворянин', 'Лишённый наследства'], ['Опальная дворянка', 'Лишённая наследства'],
  ['Чумной сирота', 'Уличный сирота'], ['Чумная сирота', 'Уличная сирота']
];
KD.SKIP = { history: 1, log: 1, undo: 1 };
KD.renameSave = function (st) {
  var hit = {}, n = 0, keep = {}; if (st.pc) [st.pc.name, st.pc.nick].forEach(function (x) { if (typeof x === 'string' && x) keep[x] = 1; }); // the player's own words stay
  var fix = function (s) { if (typeof s !== 'string' || s.length < 4 || keep[s]) return s; var o = s;
    KD.RX.forEach(function (r) { r[0].lastIndex = 0; if (r[0].test(o)) { r[0].lastIndex = 0; o = o.replace(r[0], r[1]); hit[r[2]] = 1; } r[0].lastIndex = 0; });
    KD.RENAME.forEach(function (r) { if (o.indexOf(r[0]) >= 0) { o = o.split(r[0]).join(r[1]); hit[r[0] + ' → ' + r[1]] = 1; } });
    if (o !== s) n++; return o; };
  var walk = function (x, depth) { if (!x || typeof x !== 'object' || depth > 7) return;
    if (Array.isArray(x)) { for (var i = 0; i < x.length; i++) { if (typeof x[i] === 'string') x[i] = fix(x[i]); else walk(x[i], depth + 1); } return; }
    Object.keys(x).forEach(function (key) { if (depth === 0 && KD.SKIP[key]) return; var v = x[key]; if (typeof v === 'string') x[key] = fix(v); else walk(v, depth + 1);
      var nk = fix(key); if (nk !== key && !own(x, nk)) { x[nk] = x[key]; delete x[key]; } }); };
  walk(st, 0);
  return { n: n, list: Object.keys(hit) };
};
var _mig = G.DM.migrate; G.DM.migrate = function (x) { var r = _mig.apply(this, arguments); try { var s = r || x; if (s && s.pc) {
  if (!s.kdv) { var res = KD.renameSave(s); s.kdv = 1; var k = KD.ensure(s);
    if (res.n) { var shown = res.list.slice(0, 8).join('; '); if (Array.isArray(s.log)) s.log.push({ t: 'sys', s: '📜 Мир обновлён: прежние названия заменены (' + shown + (res.list.length > 8 ? '; …' : '') + '). Старый текст истории остался как был.' });
      k.renamed = 'ПЕРЕИМЕНОВАНИЯ МИРА (старое сохранение; в истории выше могут встречаться прежние имена — это те же люди, вещи и силы, называй их только по-новому): ' + res.list.join('; ') + '.'; k.renamedT = s.turn || 0; } }
  else KD.ensure(s); } } catch (e) { if (G.DEBUG) throw e; } return r; };
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { if (st) { st.kdv = 1; KD.ensure(st); } } catch (e) { if (G.DEBUG) throw e; } return st; };
// ---- the codex: «Королевство»
var CX = G.CX; if (CX && CX.SECTIONS) {
  var at = 0; CX.SECTIONS.forEach(function (s, i) { if (s.id === 'factions') at = i + 1; });
  CX.SECTIONS.splice(at, 0, { id: 'realm', t: 'Королевство', ic: '♛', d: 'Вельмарка: король и двор, история, закон, восемь краёв и их владетели' });
  var link = function (t, r, s) { return { t: t, r: r, s: s || '' }; };
  KD.ARTS = [['kingdom', 'Вельмарка', 'королевство · ' + KD.REALM.dynasty.split(':')[0]], ['court', 'Король и двор', 'король, наследник, Совет'], ['history', 'История королевства', 'от курганных князей до наших дней'],
    ['law', 'Закон и монета', 'Казимиров Судебник, оружие, убежище, крона'], ['faith', 'Вера и сословия', 'Церковь, старые боги, знать и крепостные'], ['neighbours', 'Соседи', 'Дравения, Поморье, горные кланы, северные пущи']];
  var _list = CX.list; CX.list = function (st, sec) { if (sec !== 'realm') return _list.apply(this, arguments);
    return KD.ARTS.map(function (a) { return { id: a[0], t: a[1], s: a[2] }; }).concat(KD.IDS.map(function (p) { var P = KD.PROV[p], h = st ? KD.heroLord(st, p) : null;
      return { id: 'p-' + p, t: P.name, s: 'край · ' + (h ? 'твоя земля' : P.lord.age ? P.lord.name : P.lord.none) + (st && st.kd && st.kd.prov === p ? ' · ты здесь' : '') }; })); };
  CX.ART.realm = function (st, id) { var R = KD.REALM, toLands = { h: 'Края королевства', links: KD.IDS.map(function (p) { return link(KD.PROV[p].name, 'realm:p-' + p); }) };
    if (id === 'kingdom') return { t: R.name, s: 'королевство', b: [{ p: R.about }, { kv: [['Столица', G.MAP.NODES[R.capital].name], ['Старая столица', 'Злотоград (сожжён в Войну Двух Знамён)'], ['Династия', R.dynasty], ['Герб', R.arms], ['Девиз', R.motto], ['Год', KD.YEAR + ' от Коронации']] }, { h: 'Король', p: R.king }, { h: 'Наследник', p: R.heir }, toLands,
      { links: [link('Король и двор', 'realm:court'), link('История', 'realm:history'), link('Закон и монета', 'realm:law'), link('Вера и сословия', 'realm:faith'), link('Соседи', 'realm:neighbours')] }] };
    if (id === 'court') return { t: 'Король и двор', s: 'королевство', b: [{ h: 'Король', p: R.king }, { h: 'Наследник', p: R.heir }, { h: 'Совет', p: R.council }, { h: 'При дворе', ul: R.court.map(function (c) { return c[0] + ', ' + c[1] + ' ' + KD.years(c[1]) + ' — ' + c[2]; }) }, { links: [link('Вельмарка', 'realm:kingdom'), link('Королевский домен', 'realm:p-domain')] }] };
    if (id === 'history') return { t: 'История королевства', s: 'королевство · годы от Коронации', b: R.history.map(function (h) { return { h: h[0], p: h[1] }; }).concat([{ links: [link('Вельмарка', 'realm:kingdom')] }]) };
    if (id === 'law') return { t: 'Закон и монета', s: 'королевство', b: [{ h: 'Закон', ul: R.laws }, { h: 'Монета', p: R.coin }, { note: 'В каждом краю к Судебнику добавляется свой обычай — смотри статьи краёв.' }, toLands] };
    if (id === 'faith') return { t: 'Вера и сословия', s: 'королевство', b: [{ h: 'Вера', p: R.faith }, { h: 'Сословия', p: R.estates }, { links: [link('Церковь Скованного Солнца', 'factions:church'), link('Инквизиция', 'factions:inquisition'), link('Вельмарка', 'realm:kingdom')] }] };
    if (id === 'neighbours') return { t: 'Соседи', s: 'за границами королевства', b: R.neighbours.map(function (x) { return { h: x[0], p: x[1].charAt(0).toUpperCase() + x[1].slice(1) }; }).concat([{ links: [link('Пустошь Двух Знамён', 'realm:p-pust'), link('Соляные горы', 'realm:p-gory'), link('Вельмарка', 'realm:kingdom')] }]) };
    var m = /^p-([a-z]+)$/.exec(String(id || '')); if (!m || !own(KD.PROV, m[1])) return null; var p = m[1], P = KD.PROV[p], L = P.lord, h = st ? KD.heroLord(st, p) : null;
    var b = [{ p: P.history }, { kv: [['Столица края', KD.seatName(p)], ['Владетель', h ? KD.lordName(st, p) : L.age ? L.name + ', ' + L.age + ' ' + KD.years(L.age) : L.name], ['Род', L.house], ['Герб', P.arms], ['Девиз', P.motto], ['К короне', KD.CROWN[P.crown]]] }];
    if (h) b.push({ note: '⚑ Это твой край: твой двор держит ' + KD.seatName(p) + '. Прежний владетель — ' + L.name + '.' });
    else if (st) { var held = KD.heldIn(st, p); if (held.length) b.push({ note: '⚑ Твои земли здесь: ' + held.map(function (x) { return G.MAP.NODES[x].name; }).join(', ') + '.' }); }
    b.push({ h: 'Владетель', p: L.about }, { h: 'Корона', p: P.crownT }, { h: 'Земля', p: P.land }, { h: 'Люди и обычаи', p: P.folk }, { h: 'Хозяйство', p: P.trade }, { h: 'Закон', p: P.law }, { h: 'Вера', p: P.faith }, { h: 'Беды сейчас', p: P.trouble },
      { h: 'Опасности', ul: P.dangers }, { h: 'Приметные места', ul: P.holdings.map(function (x) { return x[0] + ' — ' + x[1]; }) }, { h: 'Что говорят', ul: P.rumours });
    var pl = KD.places(p).filter(function (k) { return st && G.MAP.known(st, k); }); if (pl.length) b.push({ h: 'Места края на карте', links: pl.map(function (k) { return link(G.MAP.NODES[k].name, 'places:' + k); }) });
    else b.push({ note: 'Мест этого края на твоей карте пока нет.' });
    b.push({ links: [link('Вельмарка', 'realm:kingdom')].concat(KD.IDS.filter(function (x) { return x !== p; }).map(function (x) { return link(KD.PROV[x].name, 'realm:p-' + x); })) });
    return { t: P.name, s: 'край · ' + KD.CROWN[P.crown], b: b }; };
  var _place = CX.ART.places; CX.ART.places = function (st, id) { var a = _place.apply(this, arguments); try { var pid = KD.of(id); if (a && pid && a.b && a.b.length) { var last = a.b[a.b.length - 1]; if (last && last.links) last.links.unshift(link('⚑ Край: ' + KD.PROV[pid].name, 'realm:p-' + pid)); else a.b.push({ links: [link('⚑ Край: ' + KD.PROV[pid].name, 'realm:p-' + pid)] }); } } catch (e) { if (G.DEBUG) throw e; } return a; };
}
})();
// a line the master still calls by its old name («Пепельный мор») is the same line
(function () { if (!G.QL || !G.QL.match) return; var _m = G.QL.match; G.QL.match = function (id, title) { var r = _m.apply(this, arguments); if (r || typeof title !== 'string') return r;
  var t = title.replace(/[Пп]епельн[а-яё]* мор[а-яё]*/g, 'Могильная хворь').replace(/[Пп]исьм[а-яё]* с пепельной печатью/g, 'Письмо с багряной печатью'); return t !== title ? _m.call(this, id, t) : r; }; })();
