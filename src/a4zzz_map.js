// a4zzz_map: v0.5.7 country map of Velmarka (nodes, roads, provinces, discovery) and overland travel (days, rations, encounters).
// Travel is never automatic: the player picks a destination (map tap or typed «иду в …») and confirms; the engine moves the hero and tells the master.
G.MAP = {};
G.MAP.TYPE_RU = { city: 'город', town: 'городок', village: 'село', hamlet: 'хутор', monastery: 'обитель', ruins: 'руины', wilds: 'дикие земли' };
// map nodes: x/y on a 1000x700 sheet; regions = engine regions inside the node (entry = where you arrive)
G.MAP.NODES = {
  velgrad: { name: 'Вельград', type: 'city', danger: 2, x: 480, y: 360, regions: ['gate', 'lower', 'upper', 'sewers', 'catacombs'], entry: 'gate', prov: 'marka', words: [/вельград/], mood: 'город на карантине: колокола, костры, страх', factions: ['church', 'inquisition', 'widows', 'doctors', 'cult'] },
  olkhovka: { name: 'Ольховка', type: 'village', danger: 2, x: 585, y: 295, prov: 'marka', words: [/ольховк/], mood: 'сожжённое село, где началась хворь', factions: ['church'] },
  barrows: { name: 'Вороново поле', type: 'wilds', danger: 3, x: 600, y: 195, prov: 'marka', words: [/воронов[оа]* пол/, /курган/], mood: 'ветер, вороньё и вскрытые могилы', factions: ['barrow'] },
  mire: { name: 'Марь', type: 'wilds', danger: 2, x: 470, y: 480, prov: 'mar', words: [/\bмар[ьи]\b/, /гнил[ыие]+ топ/, /топ[ия]\b/, /болот/], mood: 'туман, утопленники, знахарка на сваях', factions: [] },
  monastery: { name: 'Монастырь Святой Ирмы', type: 'monastery', danger: 3, x: 575, y: 545, prov: 'mar', words: [/ирм/, /монастыр/, /обител/], mood: 'мёртвая обитель над болотом', factions: ['church', 'cult'] },
  capital: { name: 'Аурель', type: 'city', danger: 1, x: 140, y: 360, prov: 'domain', words: [/аурел/, /столиц/], mood: 'белые стены, двор и интриги', factions: ['church'] },
  frontier: { name: 'Пустошь Двух Знамён', type: 'wilds', danger: 4, x: 895, y: 410, prov: 'pust', words: [/пограничь/, /пустош/], mood: 'ничья земля, где власть берут копьём', factions: ['widows'] },
  brodishche: { x: 305, y: 370, prov: 'domain' }, belovodye: { x: 245, y: 505, prov: 'rech' }, zavodye: { x: 370, y: 575, prov: 'rech' }, solvych: { x: 175, y: 205, prov: 'domain' }, skit: { x: 95, y: 85, prov: 'domain' },
  zlotograd: { x: 365, y: 170, prov: 'marka' }, krivoborye: { x: 715, y: 140, prov: 'les' }, kurya: { x: 800, y: 225, prov: 'les' }, ogneslav: { x: 820, y: 65, prov: 'les' }, medyanka: { x: 745, y: 330, prov: 'pust' }
};
Object.keys(G.W.PLACES).forEach(function (id) { var p = G.W.PLACES[id], n = G.MAP.NODES[id]; ['name', 'type', 'danger', 'words', 'mood', 'factions'].forEach(function (f) { n[f] = p[f]; }); });
Object.keys(G.MAP.NODES).forEach(function (id) { var n = G.MAP.NODES[id]; n.id = id; if (!n.regions) n.regions = [id]; if (!n.entry) n.entry = n.regions[0]; });
G.MAP.PROV = { domain: { name: 'Королевский домен', col: '#b89a5a' }, marka: { name: 'Вельградская марка', col: '#a0522d' }, rech: { name: 'Приречье', col: '#4a7a8c' }, mar: { name: 'Марь', col: '#5b6b2f' }, les: { name: 'Кривой бор', col: '#2f5a3f' }, pust: { name: 'Пустошь Двух Знамён', col: '#7a3b2e' } };
// roads: [a, b, days, name, danger]
G.MAP.ROADS = [
  ['velgrad', 'olkhovka', 0.5, 'Восточный тракт', 2], ['velgrad', 'mire', 1, 'Южная гать', 2], ['mire', 'monastery', 0.5, 'Тропа к обители', 3], ['olkhovka', 'barrows', 0.5, 'Курганная тропа', 3],
  ['velgrad', 'brodishche', 1, 'Западный тракт', 1], ['brodishche', 'capital', 1, 'Западный тракт', 1], ['brodishche', 'belovodye', 1, 'Речная дорога', 2], ['belovodye', 'zavodye', 1, 'Бечевник', 1],
  ['zavodye', 'mire', 1, 'Гать через Марь', 3], ['capital', 'solvych', 1.5, 'Соляной путь', 2], ['solvych', 'skit', 1, 'Горная тропа', 2], ['solvych', 'zlotograd', 1, 'Заросший большак', 4],
  ['zlotograd', 'barrows', 1.5, 'Старый княжий шлях', 4], ['barrows', 'krivoborye', 1, 'Лесная тропа', 3], ['krivoborye', 'kurya', 0.5, 'Просека углежогов', 2], ['kurya', 'medyanka', 1, 'Угольная дорога', 2],
  ['krivoborye', 'ogneslav', 1, 'Бурелом', 5], ['olkhovka', 'medyanka', 1, 'Восточный тракт', 2], ['medyanka', 'frontier', 1, 'Тракт в Пустошь', 4]
];
G.MAP.START_KNOWN = ['velgrad', 'olkhovka', 'mire', 'capital', 'brodishche', 'frontier'];
// region links for [SCENE] stay symmetric and connected (validator); travel between nodes goes through the map
G.MAP.ROADS.forEach(function (r) { var a = G.MAP.NODES[r[0]].entry, b = G.MAP.NODES[r[1]].entry; if (G.W.regions[a].links.indexOf(b) < 0) G.W.regions[a].links.push(b); if (G.W.regions[b].links.indexOf(a) < 0) G.W.regions[b].links.push(a); });
G.MAP.node = function (region) { var ks = Object.keys(G.MAP.NODES); for (var i = 0; i < ks.length; i++) if (G.MAP.NODES[ks[i]].regions.indexOf(region) >= 0) return ks[i]; return 'velgrad'; };
G.MAP.here = function (st) { return G.MAP.node(st.region); };
G.MAP.ensure = function (st) {
  if (!st.map || typeof st.map !== 'object') st.map = { known: {}, visited: {} };
  st.map.known = st.map.known || {}; st.map.visited = st.map.visited || {};
  G.MAP.START_KNOWN.forEach(function (k) { st.map.known[k] = 1; });
  Object.keys(st.visited || {}).forEach(function (r) { if (G.W.regions[r]) { var n = G.MAP.node(r); st.map.known[n] = 1; st.map.visited[n] = 1; } });
  var h = G.MAP.node(st.region || 'gate'); st.map.known[h] = 1; st.map.visited[h] = 1;
  if (st.tdays === undefined) st.tdays = 0; return st.map;
};
G.MAP.known = function (st, id) { return !!(st.map && st.map.known[id]); };
G.MAP.visitedN = function (st, id) { return !!(st.map && st.map.visited[id]); };
G.MAP.roadsOf = function (id) { return G.MAP.ROADS.filter(function (r) { return r[0] === id || r[1] === id; }).map(function (r) { return { to: r[0] === id ? r[1] : r[0], from: id, days: r[2], name: r[3], danger: r[4] }; }); };
// a node is "seen" (shown as «?») when a road leads there from a place you have visited
G.MAP.seen = function (st, id) { if (G.MAP.known(st, id)) return true; return G.MAP.roadsOf(id).some(function (r) { return G.MAP.visitedN(st, r.to); }); };
G.MAP.roadVisible = function (st, r) { return (G.MAP.known(st, r[0]) && G.MAP.seen(st, r[1])) || (G.MAP.known(st, r[1]) && G.MAP.seen(st, r[0])); };
G.MAP.reveal = function (st, id) { G.MAP.ensure(st); if (!G.MAP.NODES[id] || st.map.known[id]) return false; st.map.known[id] = 1; return true; };
G.MAP.visit = function (st, id) { G.MAP.ensure(st); st.map.known[id] = 1; st.map.visited[id] = 1; };
// shortest route over visible roads; intermediate stops must be known places, the destination may be a «?»
G.MAP.route = function (st, from, to) {
  if (from === to || !G.MAP.NODES[to] || !G.MAP.seen(st, to)) return null;
  var dist = {}, prev = {}, q = [from]; dist[from] = 0;
  while (q.length) { q.sort(function (a, b) { return dist[a] - dist[b]; }); var c = q.shift(); if (c === to) break; if (c !== from && !G.MAP.known(st, c)) continue;
    G.MAP.roadsOf(c).forEach(function (r) { if (!G.MAP.seen(st, r.to)) return; var d = dist[c] + r.days; if (dist[r.to] === undefined || d < dist[r.to]) { dist[r.to] = d; prev[r.to] = r; if (q.indexOf(r.to) < 0) q.push(r.to); } }); }
  if (dist[to] === undefined) return null; var legs = [], x = to; while (x !== from) { legs.unshift(prev[x]); x = prev[x].from; }
  return { from: from, to: to, legs: legs, days: dist[to], danger: Math.max.apply(null, legs.map(function (l) { return l.danger; })) };
};
G.MAP.label = function (st, id) { return G.MAP.known(st, id) ? G.MAP.NODES[id].name : 'неизвестное место'; };
G.MAP.match = function (text) { var s = G.AG.lc(text), best = null; Object.keys(G.MAP.NODES).forEach(function (id) { if (!best && (G.MAP.NODES[id].words || []).some(function (re) { return re.test(s); })) best = id; }); return best; };
G.MAP.MOVE_RE = /(^|[^а-яё])(иду|пойду|идём|идем|пошли|отправляюсь|отправимся|еду|поеду|направляюсь|выдвигаюсь|держу путь|двигаюсь|возвращаюсь|вернусь|ухожу|уйду|бреду|скачу|плыву|путь (в|на|до|к)|дорог[уа] (в|на|до|к)|отправиться|пойти|поехать|вернуться|добраться|дойти|доехать)(?=$|[^а-яё])/;
// typed overland move to another place on the map -> the engine asks for confirmation (no master call). Questions go to the master.
G.MAP.intent = function (st, text) {
  var s = G.AG.lc(text); if (/\?/.test(s) || /(^|[^а-яё])(как|где|сколько|далеко ли|можно ли)(?=$|[^а-яё])/.test(s)) return null;
  if (!G.MAP.MOVE_RE.test(s)) return null; var id = G.MAP.match(s); if (!id) return null; var here = G.MAP.here(st); if (id === here) return null;
  G.MAP.ensure(st); return G.MAP.route(st, here, id) ? id : null;
};
// protocol filter: [SCENE] into another place is not allowed (the player travels by the map); within a place, infer a missed [SCENE]
G.MAP.DISTRICT = { gate: [/ворот/], lower: [/нижн[а-яё]* город/, /трущоб/], upper: [/верхн[а-яё]* город/, /собор/], sewers: [/клоак/, /канализ/, /сточн/], catacombs: [/катакомб/, /склеп/] };
G.MAP.filter = function (st, out) {
  var here = G.MAP.here(st), lost = null;
  out.apply = out.apply.filter(function (e) { if (e.k !== 'scene') return true; var n = G.MAP.node(e.region); if (n === here) return true; lost = n; return false; });
  if (lost) { out.rejected.push('переход в «' + G.MAP.NODES[lost].name + '» — только по карте, когда игрок сам выберет путь'); st.travelHint = lost; G.MAP.log(st, 'мастер пытался перенести героя в ' + lost + ' — отклонено'); }
};
// called by the DM loop with the prose: the master narrated arriving in another district of the same place but forgot [SCENE]
G.MAP.infer = function (st, out, proseText) {
  var here = G.MAP.here(st);
  var inp = G.AG.lc(st.lastInput || ''), node = G.MAP.NODES[here];
  if (!out.apply.some(function (e) { return e.k === 'scene'; }) && node.regions.length > 1 && G.MAP.MOVE_RE.test(inp) && true) {
    var prose = G.AG.lc(proseText || ''), dest = null;
    node.regions.forEach(function (r) { if (!dest && r !== st.region && (G.MAP.DISTRICT[r] || []).some(function (re) { return re.test(inp); }) && (G.MAP.DISTRICT[r] || []).some(function (re) { return re.test(prose); })) dest = r; });
    var blocked = /(не пуска|не пропуст|останавлива|преград|не да[её]т пройти|запер|закрыт|не выходит|не удаётся|не удается|разворачива)/.test(prose);
    var gateOk = st.region !== 'gate' || st.milestones.m1_gate || out.apply.some(function (e) { return e.k === 'milestone' && e.id === 'm1_gate'; });
    if (dest && !blocked && gateOk && G.W.regions[st.region].links.indexOf(dest) >= 0) { out.apply.push({ k: 'scene', region: dest, loc: '' }); G.MAP.log(st, 'мастер забыл [SCENE] — движок перевёл героя в ' + dest); }
  }
};
G.MAP.log = function (st, s) { st.mapLog = st.mapLog || []; st.mapLog.push({ turn: st.turn, s: s }); if (st.mapLog.length > 30) st.mapLog.shift(); };
// ---- travel ----
G.TV = {};
G.TV.rations = function (c) { return (c.inv || []).filter(function (i) { return i.id === 'rations'; }).reduce(function (a, i) { return a + i.qty; }, 0); };
G.TV.cost = function (st, rt) { var need = Math.floor(rt.days + 1e-9), have = G.TV.rations(st.pc); return { days: rt.days, rations: need, have: have, short: Math.max(0, need - have) }; };
G.TV.chance = function (leg) { return G.clamp(0.04 + 0.06 * leg.danger * Math.max(0.5, leg.days), 0, 0.55); };
G.TV.EVENTS = ['обоз беженцев с востока, тянущий телеги с больными', 'виселица на перекрёстке с табличкой «мародёр»', 'сгоревшая телега и разбросанные по грязи иконы', 'паломники, бредущие к собору с цепями на шеях', 'вестовой, загнавший коня', 'одинокий крест с вороньими перьями', 'брошенная застава с чёрным флагом на шесте', 'стая ворон над свежей ямой у обочины', 'бродячий лудильщик, распевающий похабные песни', 'ледяной дождь со снегом посреди лета'];
G.TV.encounter = function (st, leg) {
  if (G.rng() >= G.TV.chance(leg)) return null;
  var lvl = st.pc.lvl || 1, budget = G.P.xpBudget(lvl) * (0.5 + 0.15 * leg.danger), pool = [];
  [leg.to, leg.from].forEach(function (n) { (G.W.regions[G.MAP.NODES[n].entry].encounters || []).forEach(function (k) { var m = G.R.MONSTERS[k]; if (m && !m.boss && pool.indexOf(k) < 0) pool.push(k); }); });
  var fit = pool.filter(function (k) { return G.R.MONSTERS[k].xp <= budget; });
  if (!fit.length) { var low = pool.sort(function (a, b) { return G.R.MONSTERS[a].xp - G.R.MONSTERS[b].xp; })[0]; if (!low || G.R.MONSTERS[low].xp > 2 * budget) return null; fit = [low]; }
  var k = fit[Math.floor(G.rng() * fit.length)], xp = G.R.MONSTERS[k].xp, max = G.clamp(Math.floor(budget / Math.max(1, xp)), 1, 3), n = 1 + Math.floor(G.rng() * max);
  var out = []; for (var i = 0; i < n; i++) out.push(k); return out;
};
G.TV.can = function (st) { if (st.ended) return 'игра окончена'; if (st.combat && (!G.DM.fightOn || G.DM.fightOn(st))) return 'идёт бой'; // v0.9.3: a won fight left open does not block the road (G.TV.go closes it)
  if (st.scene) return 'сначала закончи сцену'; if (st.pendingRoll) return 'сначала реши с броском'; return ''; };
G.TV.preview = function (st, dest) { G.MAP.ensure(st); var rt = G.MAP.route(st, G.MAP.here(st), dest); if (!rt) return null; var c = G.TV.cost(st, rt); return { route: rt, cost: c, names: [G.MAP.NODES[rt.from].name].concat(rt.legs.map(function (l) { return G.MAP.label(st, l.to); })) }; };
G.TV.go = async function (st, dest, hooks) {
  var why = G.TV.can(st); if (why) return { ok: false, why: why };
  if (st.combat && G.DM.settleFight) G.DM.settleFight(st); // v0.9.3
  G.MAP.ensure(st); var from = G.MAP.here(st), rt = G.MAP.route(st, from, dest); if (!rt) return { ok: false, why: 'дороги туда ты не знаешь' };
  st.undo = G.DM.snapshot(st); st.travelAsk = null; st.travelHint = null; st.failedInput = null;
  var done = [], enc = null, stop = dest, days = 0, event = null;
  for (var i = 0; i < rt.legs.length; i++) { var leg = rt.legs[i]; days += leg.days; done.push(leg); var e = G.TV.encounter(st, leg); if (e) { enc = e; stop = leg.to; break; } }
  if (!enc && G.rng() < 0.45) event = G.TV.EVENTS[Math.floor(G.rng() * G.TV.EVENTS.length)];
  var need = Math.floor(days + 1e-9), eat = Math.min(need, G.TV.rations(st.pc)), short = need - eat, hunger = 0;
  if (eat) G.E.removeItem ? G.E.removeItem(st.pc, 'rations', eat) : G.TV.eat(st.pc, eat);
  for (var h = 0; h < short; h++) hunger += G.roll('1d4').total; if (hunger) st.pc.hp = Math.max(1, st.pc.hp - hunger);
  st.tdays = (st.tdays || 0) + days; var whole = Math.floor((st.tfrac || 0) + days + 1e-9); st.tfrac = ((st.tfrac || 0) + days) - whole; st.day = (st.day || 1) + whole;
  var node = G.MAP.NODES[stop], names = [G.MAP.NODES[from].name].concat(done.map(function (l) { return G.MAP.NODES[l.to].name; }));
  st.turn += Math.max(1, Math.round(days * 4)); G.DM.tick(st);
  st.region = node.entry; st.place = node.regions.length > 1 ? G.W.regions[node.entry].name : ''; st.visited[node.entry] = 1; G.MAP.visit(st, stop);
  var text = 'Отправляюсь в путь: ' + names.join(' → ') + ' (' + days + ' дн.)'; st.lastInput = text; if (G.SK) G.SK.clock++;
  st.log.push({ t: 'pl', s: '🗺 ' + text });
  var sys = 'Путь ' + days + ' дн.' + (eat ? ', съедено пайков: ' + eat : '') + (hunger ? ', голод: −' + hunger + ' хитов' : '') + (stop !== dest ? '. Путь прерван у «' + node.name + '»' : '') + '.';
  st.log.push({ t: 'sys', s: '🗺 ' + sys }); st.journal.push({ t: 'ms', s: 'Путь: ' + names.join(' → ') + ' (' + days + ' дн.).' });
  var note = '[ДВИЖОК] Игрок сам выбрал путь по карте и подтвердил его. Движок уже переместил героя: ' + names.join(' → ') + ', ' + days + ' дн. пути. Теперь герой в месте «' + node.name + '» (' + G.MAP.TYPE_RU[node.type] + ', опасность ' + node.danger + '/5): ' + (G.W.PLACES[stop] ? G.W.PLACES[stop].desc : G.W.regions[node.entry].desc).slice(0, 220) +
    (eat ? ' Съедено пайков: ' + eat + '.' : '') + (hunger ? ' Пайков не хватило: герой голодал (−' + hunger + ' хитов).' : '') +
    (enc ? ' В дороге (' + done[done.length - 1].name + ') на героя нападают: ' + G.TV.encName(enc) + '. Коротко опиши дорогу и засаду и начни бой тегом [COMBAT enemies=' + G.TV.encTag(enc) + '].' : (event ? ' По дороге: ' + event + ' — вплети фоном.' : '') + ' Коротко (2–4 фразы) опиши дорогу и прибытие: первое впечатление от места, кто здесь и что слышно.') +
    ' [SCENE] не нужен. Не решай за героя: не начинай за него разговоров, сделок и решений.';
  st.history.push({ role: 'user', content: note }); if (enc) st.travelEnc = enc;
  var r = await G.DM.run(st, hooks || {}, true);
  if (!r.ok && r.first) { G.DM.restore(st, st.undo); st.undo = null; return { ok: false, error: r.error, why: 'мастер не ответил — путь не начат' }; }
  st.travelEnc = null;
  return Object.assign(r, { travel: { from: from, to: stop, dest: dest, days: days, eat: eat, hunger: hunger, enc: enc, event: event, cut: stop !== dest } });
};
G.TV.eat = function (c, n) { for (var i = 0; i < c.inv.length && n > 0; i++) { var it = c.inv[i]; if (it.id !== 'rations') continue; var t = Math.min(n, it.qty); it.qty -= t; n -= t; } c.inv = c.inv.filter(function (it) { return it.qty > 0; }); };
G.TV.encName = function (keys) { var m = {}; keys.forEach(function (k) { m[k] = (m[k] || 0) + 1; }); return Object.keys(m).map(function (k) { return G.R.MONSTERS[k].name + (m[k] > 1 ? ' ×' + m[k] : ''); }).join(', '); };
G.TV.encTag = function (keys) { var m = {}; keys.forEach(function (k) { m[k] = (m[k] || 0) + 1; }); return Object.keys(m).map(function (k) { return k + (m[k] > 1 ? '*' + m[k] : ''); }).join(','); };
// master context: where the hero is on the map, roads, local hooks
G.MAP.context = function (st) {
  G.MAP.ensure(st); var id = G.MAP.here(st), n = G.MAP.NODES[id], p = G.W.PLACES[id], out = [];
  out.push('МЕСТО НА КАРТЕ: ' + n.name + ' — ' + G.MAP.TYPE_RU[n.type] + ', опасность ' + n.danger + '/5; настроение: ' + n.mood + '.' + (n.factions && n.factions.length ? ' Фракции/репутация: ' + n.factions.map(function (f) { return G.W.factions[f].name; }).join(', ') + '.' : ''));
  if (p) out.push('Зацепки: ' + p.quests.join(' ') + ' Слухи: ' + p.rumours.join(' '));
  out.push('Дороги отсюда: ' + G.MAP.roadsOf(id).map(function (r) { return G.MAP.label(st, r.to) + ' (' + r.days + ' дн., ' + r.name + ')'; }).join('; ') + '.');
  var unk = Object.keys(G.MAP.NODES).filter(function (k) { return !G.MAP.known(st, k); });
  out.push('Переход в ДРУГОЕ поселение делает только движок по карте, когда игрок сам выберет путь; не переноси героя туда и не пиши [SCENE] в другое поселение.' + (unk.length ? ' Если NPC рассказал о месте, открой его на карте тегом [MAP reveal=id]; неизвестные места: ' + unk.map(function (k) { return k + ' — ' + G.MAP.NODES[k].name; }).join(', ') + '.' : ''));
  return out.join('\n');
};
