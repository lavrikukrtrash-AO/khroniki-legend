// a8zzzzzzzzzzzzzzzzz_realm: v0.8.0 the hero's court. People the hero has met can be given posts and serve.
//  - The hero founds a faction of their own (an order, a guild, a mercenary company, a brotherhood, a free community): a seat, people,
//    a treasury, influence, order among the people, and one standing order for the days (recruit, trade, drill, spy, envoys, help, raid).
//  - Ten posts at the court: deputy, treasurer, marshal, spymaster, envoy, healer, chaplain, quartermaster, recruiter, chronicler.
//    A faction that has bowed to the hero gets a governor and a tribute collector; a sect the hero leads gets a right hand, a keeper
//    of rites and a recruiter; the hideout gets a steward and a captain of the guard.
//  - Anyone met, adult, alive and free can be asked: the answer depends on how they feel about the hero, the post's prestige, the
//    court's fame and their own character (an ambitious resident jumps at it, a coward shuns the marshal's baton). How good they are
//    depends on their trade and skills; their loyalty on friendship, wages and gifts. Unpaid, slighted or disloyal people steal,
//    sell secrets, plot or walk away; the devoted bring gifts and news. Without a governor a bowed faction may rise again.
//  - Gifts: gold or a thing to someone present, once a day each: friendship grows (greed, pride and kindness change how much).
//  - The master sees «ДВОР ГЕРОЯ» and the court's fresh news, and can appoint, dismiss and change loyalty with [POST], found and
//    steer the faction with [REALM] when it happens in the story.
(function () {
var RL = G.RL = {};
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var cut = function (s, n) { return G.PR.cut(String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), n); };
var gf = function (s, g) { return String(s).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, function (a, m, f) { return g === 'f' ? f : m; }); };
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); };

// ---------------------------------------------------------------- what can be founded and the posts
RL.KINDS = {
  order: { ru: 'орден', icon: '✠', nm: 'Орден', fx: 'дисциплина: порядок держится дольше' },
  guild: { ru: 'гильдия', icon: '⚖', nm: 'Гильдия', fx: 'торговля: казна растёт быстрее' },
  company: { ru: 'наёмная рота', icon: '⚔', nm: 'Рота', fx: 'сталь: сила отряда выше' },
  brotherhood: { ru: 'тайное братство', icon: '🗝', nm: 'Братство', fx: 'тени: тайны и слухи приходят чаще' },
  community: { ru: 'вольная община', icon: '🌾', nm: 'Община', fx: 'люди: охотнее вступают и дольше верны' }
};
RL.KIND_ORDER = ['order', 'guild', 'company', 'brotherhood', 'community'];
RL.ORDERS = {
  rest: { ru: 'Жить спокойно', fx: 'ничего особого: люди отдыхают, порядок понемногу растёт', cost: 0 },
  recruit: { ru: 'Набирать людей', fx: '+1 человек раз в 2 дня (вербовщик — чаще); 2 зол. в день', cost: 2 },
  trade: { ru: 'Торговать', fx: 'казна +3 в день (казначей — больше)', cost: 0 },
  drill: { ru: 'Учиться бою', fx: 'сила отряда +1 раз в 2 дня (маршал — быстрее); 1 зол. в день', cost: 1 },
  spy: { ru: 'Собирать слухи', fx: 'вести о врагах и тайнах округи; тайных дел мастер раскрывает заговоры', cost: 1 },
  envoy: { ru: 'Слать посольства', fx: 'влияние +1 в день (посол — больше); 2 зол. в день', cost: 2 },
  help: { ru: 'Помогать людям', fx: 'влияние и порядок растут, люди тянутся; 3 зол. в день', cost: 3 },
  raid: { ru: 'Промышлять набегами', fx: 'добыча в казну, но влияние и порядок падают, враги злятся', cost: 0 }
};
RL.ORDER_KEYS = Object.keys(RL.ORDERS);
// key: ru|fru|skills|pay|prestige|role words|favoured traits|what it does
RL.P = function (s) { var p = s.split('|'), n = p.length; return { ru: p[0], fru: p[1], sk: p[2].split(','), pay: +p[3], pres: +p[4], role: new RegExp(p.slice(5, n - 2).join('|')), tr: p[n - 2] ? p[n - 2].split(',') : [], fx: p[n - 1], war: /war/.test(p[2]) && !/talk/.test(p[2]) }; }; // the role words keep their own «|»
RL.POSTS = {
  deputy: RL.P('Заместитель|Заместительница|law,talk,war|2|3|(староста|старостих|капитан|десятни|сотни|старшин|глав|атаман|вожак|судь|приказ|камерг)|ambit,honest,loyal|правит, пока героя нет: порядок растёт, приказы исполняются надёжнее'),
  treasurer: RL.P('Казначей|Казначей|coin,law|1|2|(торг|купец|купч|ростовщ|мытар|приказчи|счетовод|менял|казнач|писар|ювелир)|honest,greedy|доход казны выше, растраты меньше'),
  marshal: RL.P('Маршал|Маршал|war|2|3|(капитан|стражн|страж|солдат|наёмн|наемн|десятни|сотни|воин|ветеран|атаман|охотни|гвардеец|телохран)|proud,loyal,venge|обучает людей: сила отряда растёт, налёты на убежище отбиваются легче'),
  spymaster: RL.P('Тайных дел мастер|Тайных дел мастерица|shadow,talk|1|1|(вор|воров|карманн|контрабанд|шпион|соглядат|скупщ|нищ|крысолов|фонарщ|гробокоп|сводн|сваха)|sly,curious|вести о врагах, раскрытые заговоры'),
  envoy: RL.P('Посол|Посланница|talk,law|1|2|(глашат|сват|писар|придвор|камерг|фрейлин|посол|сказител|кабатч|корчмар|трактирщ)|ambit,kind|влияние растёт, с фракциями проще договориться'),
  healer: RL.P('Лекарь|Лекарка|heal|1|1|(лекар|травниц|знахар|цирюльн|костоправ|повитух|аптекар|целител|доктор)|kind,pious|люди не мрут: потери от бед вдвое ниже'),
  chaplain: RL.P('Капеллан|Духовница|faith|1|1|(жрец|жриц|священ|монах|монахин|дьяч|просвирн|послушн|паломн|отшельн|сестра|брат|архидьякон|отец)|pious,kind|вера и утешение: верность всех слуг растёт'),
  quartermaster: RL.P('Квартирмейстер|Квартирмейстер|craft,land,coin|1|1|(кузн|плотник|бондар|возчи|мельни|пекар|корчмар|кабатч|трактирщ|хозя|мастер|медник|литейщ)|family,honest|снабжение: содержание людей дешевле'),
  recruiter: RL.P('Вербовщик|Вербовщица|talk,war|1|1|(вербов|наёмн|наемн|сержант|глашат|кабатч|корчмар|атаман|десятни)|ambit,kind|новые люди приходят чаще'),
  scribe: RL.P('Хронист|Хронистка|lore|1|1|(писар|писец|книжн|переписч|летопис|учен|звездоч|маг|ученик)|curious,honest|летопись дел героя: слава и влияние растут')
};
RL.POST_ORDER = Object.keys(RL.POSTS);
RL.VPOSTS = {
  governor: RL.P('Наместник|Наместница|law,war,talk|0|3|(капитан|десятни|глав|атаман|староста|старостих|старшин|судь|приказ|гильдмейст)|loyal,honest,ambit|держит подчинённую фракцию в узде: без наместника она может восстать'),
  collector: RL.P('Сборщик дани|Сборщица дани|coin,law|0|1|(мытар|сборщ|торг|купец|приказчи|счетовод|ростовщ)|greedy,honest|дань с подчинённой фракции идёт в казну')
};
RL.SPOSTS = {
  hand: RL.P('Правая рука|Правая рука|shadow,faith|0|2|(жрец|жриц|адепт|послушн|вор|контрабанд|знахар)|loyal,sly|секта крепнет: расположение растёт'),
  keeper: RL.P('Хранитель обрядов|Хранительница обрядов|faith,lore|0|1|(жрец|жриц|монах|монахин|знахар|отшельн|книжн)|pious,curious|обряды и тайны секты сохранны'),
  srec: RL.P('Вербовщик секты|Вербовщица секты|talk,shadow|0|1|(нищ|сказител|глашат|кабатч|паломн|сводн)|sly,ambit|новые послушники: расположение секты растёт')
};
RL.HPOSTS = {
  steward: RL.P('Управляющий убежищем|Управляющая убежищем|coin,craft|1|1|(хозя|корчмар|кабатч|трактирщ|приказчи|ключн|эконом|мельни)|honest,family|жалованье работникам меньше, казна убежища растёт'),
  guardcap: RL.P('Начальник стражи убежища|Начальница стражи убежища|war|1|1|(стражн|страж|капитан|солдат|наёмн|наемн|охотни|десятни|ветеран)|loyal,proud|защита убежища выше')
};
RL.COMP = ['не по нраву дело', 'справляется', 'умел{|а}', 'мастер своего дела'];
RL.NOPE = { kazimir: 'король Вельмарки никому не служит', voron: 'древний князь мёртвых не служит живым', ogneslav_ghost: 'дух не может покинуть башню' };

// ---------------------------------------------------------------- state
RL.ensure = function (st) {
  if (!st) return null; var r = st.realm;
  if (!r || typeof r !== 'object' || Array.isArray(r)) r = st.realm = { posts: {}, log: [], news: [], gifts: {} };
  if (!r.posts || typeof r.posts !== 'object' || Array.isArray(r.posts)) r.posts = {};
  if (!Array.isArray(r.log)) r.log = []; if (!Array.isArray(r.news)) r.news = []; if (!r.gifts || typeof r.gifts !== 'object' || Array.isArray(r.gifts)) r.gifts = {};
  if (r.name) { r.name = clean(r.name, 40); if (!own(RL.KINDS, r.kind)) r.kind = 'order'; if (!G.MAP.NODES[r.seat]) r.seat = 'velgrad'; if (!own(RL.ORDERS, r.ord)) r.ord = 'rest';
    ['members', 'gold', 'infl', 'order', 'drill', 'founded', 'last'].forEach(function (k) { r[k] = Math.floor(+r[k] || 0); });
    r.members = G.clamp(r.members, 1, 999); r.gold = G.clamp(r.gold, 0, 99999); r.infl = G.clamp(r.infl, 0, 100); r.order = G.clamp(r.order, 0, 10); r.drill = G.clamp(r.drill, 0, 99); }
  Object.keys(r.posts).forEach(function (k) { var x = r.posts[k]; if (!RL.def(k) || !x || typeof x !== 'object' || typeof x.name !== 'string') { delete r.posts[k]; return; }
    x.name = clean(x.name, 40); if (x.name.length < 2) { delete r.posts[k]; return; } x.al = G.NP.alias(x.name); x.id = typeof x.id === 'string' && G.W.npcs[x.id] ? x.id : ''; x.res = typeof x.res === 'string' ? clean(x.res, 30) : ''; x.loy = G.clamp(Math.floor(+x.loy || 0), 0, 10); x.unpaid = Math.floor(+x.unpaid || 0); x.comp = G.clamp(Math.floor(+x.comp || 0), 0, 3); x.since = Math.floor(+x.since || 1); if (x.g !== 'f') x.g = 'm'; });
  if (r.log.length > 40) r.log = r.log.slice(-40); if (r.news.length > 8) r.news = r.news.slice(-8);
  return r;
};
RL.get = function (st) { var r = st && st.realm; return r && typeof r === 'object' && r.name ? r : null; };
RL.log = function (st, s, ch) { var r = RL.ensure(st); r.log.push({ d: st.day || 1, s: s }); if (r.log.length > 40) r.log.shift(); if (ch) ch.push('🏛 ' + s); };
RL.news = function (st, s) { var r = RL.ensure(st); r.news.push({ t: st.turn || 0, s: s }); if (r.news.length > 8) r.news.shift(); };
// a post key: own.deputy, vas.widows.governor, sect.mother.hand, home.steward
RL.def = function (key) { var p = String(key || '').split('.'); if (p[0] === 'own' && p.length === 2) return own(RL.POSTS, p[1]) ? RL.POSTS[p[1]] : null; if (p[0] === 'vas' && p.length === 3) return G.FW && own(G.FW.F, p[1]) && own(RL.VPOSTS, p[2]) ? RL.VPOSTS[p[2]] : null;
  if (p[0] === 'sect' && p.length === 3) return G.DK && own(G.DK.SECTS, p[1]) && own(RL.SPOSTS, p[2]) ? RL.SPOSTS[p[2]] : null; if (p[0] === 'home' && p.length === 2) return own(RL.HPOSTS, p[1]) ? RL.HPOSTS[p[1]] : null; return null; };
RL.title = function (key, g) { var d = RL.def(key); if (!d) return ''; var p = key.split('.'), t = g === 'f' ? d.fru : d.ru;
  if (p[0] === 'vas') return t + ' «' + G.FW.name(p[1]) + '»'; if (p[0] === 'sect') return t + ' — ' + G.DK.SECTS[p[1]].name; return t; };
RL.where = function (key) { var p = key.split('.'); return p[0] === 'own' ? 'own' : p[0] === 'home' ? 'home' : p[0] + '.' + p[1]; };
// every post the hero can fill now, in order
RL.slots = function (st) {
  var out = [], r = RL.get(st);
  if (r) RL.POST_ORDER.forEach(function (k) { out.push('own.' + k); });
  if (G.FW) G.FW.IDS.forEach(function (f) { if (G.FW.status(st, f) === 'vassal') Object.keys(RL.VPOSTS).forEach(function (k) { out.push('vas.' + f + '.' + k); }); });
  if (G.DK) G.DK.IDS.forEach(function (s) { var x = G.DK.sect(st, s); if (x && x.st === 'led') Object.keys(RL.SPOSTS).forEach(function (k) { out.push('sect.' + s + '.' + k); }); });
  if (G.HO && G.HO.get(st)) Object.keys(RL.HPOSTS).forEach(function (k) { out.push('home.' + k); });
  return out;
};
RL.open = function (st, key) { return RL.slots(st).indexOf(key) >= 0; };
RL.holder = function (st, key) { var r = RL.ensure(st); return r.posts[key] || null; };
RL.postOf = function (st, name) { var r = RL.ensure(st), al = G.NP.alias(name), out = null; Object.keys(r.posts).forEach(function (k) { if (!out && r.posts[k].al === al) out = k; }); return out; };
RL.holders = function (st) { var r = RL.ensure(st); return Object.keys(r.posts).map(function (k) { return { key: k, x: r.posts[k] }; }); };

// ---------------------------------------------------------------- people
RL.rel = function (st, P) { if (P.id) return { rel: (st.npcRel || {})[P.id] || 0, bond: (st.bond || {})[P.id] || 0 }; var m = (st.minor || {})[P.name]; return { rel: m ? m.rel || 0 : 0, bond: m ? m.bond || 0 : 0 }; };
RL.setRel = function (st, P, d) {
  if (!d) return; if (P.id) { st.npcRel = st.npcRel || {}; st.npcRel[P.id] = G.clamp((st.npcRel[P.id] || 0) + d, -10, 10); return; }
  st.minor = st.minor || {}; var m = st.minor[P.name]; if (!m) { if (P.res && G.FK) G.FK.touch(st, P.res); m = st.minor[P.name] = st.minor[P.name] || { note: P.role || '', rel: 0, bond: 0, age: P.age || 0, g: P.g }; }
  m.rel = G.clamp((m.rel || 0) + d, -10, 10);
};
// who a name is: {name, al, id, res, role, g, age, adult, met, why}
RL.who = function (st, name) {
  name = clean(String(name || '').replace(/[«»]/g, ''), 40); if (name.length < 2) return null;
  if (st.pc && st.pc.name && (G.NP.alias(name) === G.NP.alias(st.pc.name) || lc(name) === lc(G.FK ? G.FK.first(st.pc.name) : st.pc.name))) return { name: st.pc.name, al: G.NP.alias(st.pc.name), id: '', role: '', age: st.pc.age || 0, adult: true, g: st.pc.gender || '', met: true, why: 'это сам герой' };
  var w = G.NP.worldBy(name), res = G.FK ? G.FK.loose(st, name) : null, P;
  if (!w) { var nid = G.P.npc(name); if (nid && lc(G.W.npcs[nid].name).indexOf(lc(name)) >= 0 && name.length >= 4) w = { id: nid, n: G.W.npcs[nid] }; }
  if (w) P = { name: w.n.name, id: w.id, role: w.n.role || '', age: w.n.age || 0, adult: !!w.n.adult, g: w.n.gender || '' };
  else if (res) P = { name: res.n, id: '', res: res, role: res.r, age: res.a, adult: true, g: res.g };
  else { var al = G.NP.alias(name), kn = G.NP.known(st).filter(function (e) { return e.alias === al; })[0]; if (!kn) return { name: name, al: al, id: '', role: '', age: 0, adult: false, g: '', met: false, why: name + ': герой с этим человеком не знаком' };
    var m = (st.minor || {})[kn.name], c = (st.cast || {})[G.CT.key(kn.name)], age = kn.age || (m && m.age) || (c && c.age) || 0;
    if (!age && G.NP.ageOf) { var ao = G.NP.ageOf(st, { name: kn.name, role: kn.role }); if (ao && ao.n) age = ao.n; else if (ao && ao.look) age = ao.look; }
    P = { name: kn.name, id: '', role: kn.role || '', age: age, adult: age >= 18, g: '' }; }
  P.al = G.NP.alias(P.name); if (!P.g) P.g = G.NP.genderOf(st, { name: P.name, role: P.role }).g;
  P.met = !!((st.npcMet || {})[P.al] !== undefined || (P.id && ((st.met || {})[P.id] || (st.npcRel || {})[P.id] !== undefined)) || G.NP.known(st).some(function (e) { return e.alias === P.al; }));
  P.why = RL.nope(st, P); return P;
};
RL.nope = function (st, P) {
  if (st.pc && G.NP.alias(st.pc.name) === P.al) return 'это сам герой';
  if (G.DT && G.DT.find && G.DT.find(st, P.name)) return P.name + (P.g === 'f' ? ' мертва' : ' мёртв');
  if (P.id && RL.NOPE[P.id]) return RL.NOPE[P.id];
  if (!P.adult || (P.age && P.age < 18)) return 'на службу берут только взрослых';
  try { var pt = G.NP.get(st, { name: P.name, role: P.role, age: P.age }); if (pt && pt.none) return 'на службу берут только взрослых'; if (pt && pt.hx && pt.hx.ghost) return 'призрак не может служить'; } catch (e) {}
  if (!P.met) return P.name + ': герой ещё не знаком с ' + (P.g === 'f' ? 'ней' : 'ним');
  if (P.id && G.FW) { var head = null; G.FW.IDS.forEach(function (f) { if (G.FW.F[f].weak.some(function (y) { return y.id === 'head' && y.npc === P.id; })) head = f; });
    if (head && G.FW.status(st, head) !== 'vassal' && G.FW.status(st, head) !== 'gone') return P.name + ' — глава «' + G.FW.name(head) + '» и служит только своему делу (подчини фракцию — и ' + (P.g === 'f' ? 'она' : 'он') + ' пойдёт к тебе)'; }
  if (P.id === 'irena' && G.FW && G.FW.status(st, 'court') !== 'vassal') return 'канцлер правит двором и никому не служит';
  return '';
};
// how good someone is at a post: 0–3
RL.comp = function (st, P, key) {
  var d = RL.def(key); if (!d) return 0; var s = 0, rt = lc(P.role || '');
  if (P.res) { s += Math.min(2, P.res.sk.filter(function (k) { return d.sk.indexOf(k) >= 0; }).length); if (d.role.test(rt)) s += 1; if (d.tr.indexOf(P.res.tr) >= 0) s += 1; }
  else { if (d.role.test(rt)) s += 2; else if (rt) s += 1; if (P.id && G.W.npcs[P.id] && G.W.npcs[P.id].age >= 40) s += 0; }
  var kp = key.split('.'); if (kp[0] === 'vas' && kp[2] === 'governor' && P.id && G.FW && G.FW.F[kp[1]].weak.some(function (y) { return y.npc === P.id; })) s = 3;
  return G.clamp(s, 0, 3);
};
RL.loy0 = function (st, P) { var r = RL.rel(st, P), t = P.res ? P.res.tr : ''; var l = 4 + Math.round(r.rel / 2) + Math.floor(r.bond / 3) + (t === 'loyal' ? 2 : t === 'honest' ? 1 : (t === 'ambit' || t === 'greedy' || t === 'sly') ? -1 : 0); return G.clamp(l, 1, 10); };
// would they take it: {ok, score, why}
RL.ask = function (st, P, key) {
  var d = RL.def(key); if (!d) return { ok: false, why: 'нет такой должности' }; if (P.why) return { ok: false, why: P.why };
  var r = RL.rel(st, P), R = RL.get(st), t = P.res ? P.res.tr : '', s = r.rel * 1.5 + r.bond * 0.5 + d.pres * 0.5 + (P.res ? 1 : 0) + (R ? R.infl / 25 : 0);
  if (t === 'ambit') s += 2; if (t === 'grim') s -= 1; if (t === 'coward' && d.war) s -= 2; if (t === 'greedy' && d.pay && R && R.gold >= d.pay * 5) s += 1; if (t === 'loyal' && r.rel > 0) s += 1;
  if (P.id && !P.res && key.indexOf('vas.') !== 0) s -= 1; // a world person has a life and a trade of their own
  var kp = key.split('.'); if (kp[0] === 'vas' && P.id && G.FW.F[kp[1]].weak.some(function (y) { return y.npc === P.id; })) s += 3; // the broken head serves as the governor of their own people
  if (s >= RL.NEED) return { ok: true, score: s };
  return { ok: false, score: s, why: r.rel < 0 ? (P.g === 'f' ? 'она' : 'он') + ' не доверяет тебе (отношение ' + G.sgn(r.rel) + ')' : (P.g === 'f' ? 'она' : 'он') + ' пока не видит, зачем служить тебе: нужна дружба (подарок, помощь, общее дело) или слава двора' };
};
RL.NEED = 2.5;
RL.moodOf = function (l) { return l >= 9 ? 'предан{|а}' : l >= 7 ? 'верен{|а}' : l >= 5 ? 'служит исправно' : l >= 3 ? 'ропщет' : 'ненадёжен{|на}'; };
RL.compText = function (c, g) { return gf(RL.COMP[G.clamp(c, 0, 3)], g); };

// ---------------------------------------------------------------- acts
RL.found = function (st, name, kind, o) {
  o = o || {}; var r = RL.ensure(st); if (r.name) return { ok: false, why: 'у героя уже есть своё дело: «' + r.name + '»' };
  name = clean(String(name || '').replace(/[«»]/g, ''), 40); if (name.length < 3) return { ok: false, why: 'нужно название (от трёх букв)' };
  if (!own(RL.KINDS, kind)) kind = 'order'; var node = G.MAP.here(st), N = G.MAP.NODES[node];
  if (!o.tag) { if (N && /^(ruins|wilds)$/.test(N.type)) return { ok: false, why: 'в глуши нет людей, которые пойдут за тобой: нужен город, село или обитель' };
    if ((st.pc.gold || 0) < RL.FOUND_COST) return { ok: false, why: 'нужно ' + RL.FOUND_COST + ' зол.: знамя, печать, первый стол для людей' }; st.pc.gold -= RL.FOUND_COST; }
  r.name = name; r.kind = kind; r.seat = node; r.members = kind === 'community' ? 5 : 3; r.gold = o.tag ? 5 : 15; r.infl = 2; r.order = 6; r.drill = 0; r.ord = 'rest'; r.founded = st.day || 1; r.last = st.day || 1;
  var ch = []; RL.log(st, 'основан' + (kind === 'guild' || kind === 'company' || kind === 'community' ? 'а' : (kind === 'brotherhood' ? 'о' : '')) + ' ' + RL.KINDS[kind].ru + ' «' + name + '» (' + (N ? N.name : node) + ')', ch);
  if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: 'Герой основал своё дело: ' + RL.KINDS[kind].ru + ' «' + name + '», ' + (N ? N.name : '') + '.' });
  if (!o.tag) st.history.push({ role: 'user', content: '[ДВИЖОК] Герой основал ' + RL.KINDS[kind].ru + ' «' + name + '» с местом сбора в ' + (N ? N.name : node) + '; с ним первые ' + r.members + ' человека. Покажи это в истории коротко, к месту.' });
  return { ok: true, ch: ch };
};
RL.FOUND_COST = 30;
// v0.9.0: the headquarters (a8…_hq) sets the room for people and the buildings' effects
RL.hq = function (st, k) { return G.HQ ? G.HQ.lv(st, k) : 0; };
RL.cap = function (st) { return G.HQ ? G.HQ.cap(st) : 999; };
RL.appoint = function (st, name, key, o) {
  o = o || {}; var d = RL.def(key); if (!d) return { ok: false, why: 'нет такой должности' }; if (!RL.open(st, key)) return { ok: false, why: key.indexOf('own.') === 0 ? 'сначала основай своё дело' : 'эта должность сейчас недоступна' };
  var P = RL.who(st, name); if (!P) return { ok: false, why: 'кого назначить?' }; if (P.why) return { ok: false, why: P.why };
  var r = RL.ensure(st), was = RL.postOf(st, P.name); if (was === key) return { ok: false, why: P.name + ' уже ' + lc(RL.title(key, P.g)) };
  if (was && !o.move) return { ok: false, why: P.name + ' уже служит: ' + lc(RL.title(was, P.g)) + ' — сначала сними с той должности' };
  if (!o.tag) { var a = RL.ask(st, P, key); if (!a.ok) { RL.news(st, P.name + ' отказал' + (P.g === 'f' ? 'а' : '') + 'сь от должности «' + RL.title(key, P.g) + '»: ' + a.why); return { ok: false, why: a.why, refused: true }; } }
  else { var rr = RL.rel(st, P); if (rr.rel <= -3) return { ok: false, why: P.name + ' враждеб' + (P.g === 'f' ? 'на' : 'ен') + ' герою и не примет должность' }; }
  var ch = [], prev = r.posts[key]; if (prev) RL.dismiss(st, key, { quiet: true, why: 'на место пришёл другой' });
  if (was) delete r.posts[was];
  var x = r.posts[key] = { name: P.name, al: P.al, id: P.id || '', res: P.res ? P.res.id : '', g: P.g, comp: RL.comp(st, P, key), loy: RL.loy0(st, P), since: st.day || 1, unpaid: 0 };
  if (P.res) P.res.post = RL.title(key, P.g); if (P.res && G.FK) G.FK.touch(st, P.res);
  RL.log(st, P.name + ' — ' + lc(RL.title(key, P.g)) + ' (' + RL.compText(x.comp, x.g) + ')', ch);
  if (Array.isArray(st.journal)) st.journal.push({ t: 'npc', s: P.name + ' принял' + (P.g === 'f' ? 'а' : '') + ' должность: ' + lc(RL.title(key, P.g)) + '.' });
  if (!o.tag) st.history.push({ role: 'user', content: '[ДВИЖОК] Герой назначил ' + P.name + ' на должность «' + RL.title(key, P.g) + '» — ' + (P.g === 'f' ? 'она' : 'он') + ' согласил' + (P.g === 'f' ? 'ась' : 'ся') + '. Обязанности: ' + d.fx + '. Можно коротко показать, как ' + (P.g === 'f' ? 'она' : 'он') + ' принимает дело.' });
  return { ok: true, ch: ch, x: x };
};
RL.dismiss = function (st, key, o) {
  o = o || {}; var r = RL.ensure(st), x = r.posts[key]; if (!x) return { ok: false, why: 'должность и так свободна' };
  delete r.posts[key]; var ch = [], P = RL.who(st, x.name);
  if (G.FK) { var res = x.res && G.FK.byId(st, x.res); if (res) delete res.post; }
  if (P && !P.why && !o.dead && !o.quiet) RL.setRel(st, P, x.loy >= 5 ? -1 : 0);
  RL.log(st, x.name + ' снят' + (x.g === 'f' ? 'а' : '') + ' с должности: ' + lc(RL.title(key, x.g)) + (o.why ? ' (' + o.why + ')' : ''), ch);
  if (!o.tag && !o.quiet && !o.dead) st.history.push({ role: 'user', content: '[ДВИЖОК] Герой снял ' + x.name + ' с должности «' + RL.title(key, x.g) + '».' + (x.loy >= 5 ? ' ' + (x.g === 'f' ? 'Она' : 'Он') + ' обижен' + (x.g === 'f' ? 'а' : '') + '.' : '') });
  return { ok: true, ch: ch };
};
RL.setOrder = function (st, k) { var r = RL.get(st); if (!r) return { ok: false, why: 'сначала основай своё дело' }; if (!own(RL.ORDERS, k)) return { ok: false, why: 'нет такого приказа' }; if (r.ord === k) return { ok: false, why: 'этот приказ уже действует' }; r.ord = k; var ch = []; RL.log(st, 'приказ людям: ' + lc(RL.ORDERS[k].ru), ch); return { ok: true, ch: ch }; };
RL.give = function (st, n) { var r = RL.get(st), c = st.pc; if (!r) return { ok: false, why: 'сначала основай своё дело' }; n = Math.round(+n || 0); if (!n) return { ok: false, why: 'сколько?' };
  if (n > 0) { n = Math.min(n, c.gold || 0); if (!n) return { ok: false, why: 'у тебя нет золота' }; c.gold -= n; r.gold += n; return { ok: true, say: 'В казну: ' + n + ' зол.' }; }
  n = Math.min(-n, r.gold); if (!n) return { ok: false, why: 'казна пуста' }; r.gold -= n; c.gold = (c.gold || 0) + n; return { ok: true, say: 'Из казны: ' + n + ' зол.' }; };
RL.disband = function (st) { var r = RL.get(st); if (!r) return { ok: false, why: 'нечего распускать' }; var ch = [], nm = r.name; Object.keys(r.posts).forEach(function (k) { if (k.indexOf('own.') === 0) RL.dismiss(st, k, { quiet: true, why: 'дело распущено' }); });
  st.pc.gold = (st.pc.gold || 0) + r.gold; ['name', 'kind', 'seat', 'members', 'gold', 'infl', 'order', 'drill', 'ord', 'founded', 'last'].forEach(function (k) { delete r[k]; }); RL.log(st, '«' + nm + '» распущено, казна отдана герою', ch); return { ok: true, ch: ch }; };
RL.power = function (st) { var r = RL.get(st); if (!r) return 0; var m = RL.holder(st, 'own.marshal'); return r.members + r.drill + (m ? 2 * (1 + m.comp) : 0) + (r.kind === 'company' ? Math.ceil(r.members / 3) : 0); };
RL.upkeep = function (st) { var r = RL.get(st); if (!r) return 0; var q = RL.holder(st, 'own.quartermaster'); return Math.floor(r.members / 4 * (q ? 1 - 0.15 * (1 + q.comp) : 1)); };
RL.wages = function (st) { var r = RL.ensure(st), n = 0; Object.keys(r.posts).forEach(function (k) { if (k.indexOf('own.') === 0) n += RL.def(k).pay; }); return n; };
RL.income = function (st) { var r = RL.get(st); if (!r) return 0; var t = RL.holder(st, 'own.treasurer'); return Math.floor(r.members / 2) + Math.floor(r.infl / 10) + (t ? 1 + t.comp : 0) + (r.ord === 'trade' ? 3 + (t ? t.comp : 0) + (r.kind === 'guild' ? 2 : 0) : 0) + (r.kind === 'guild' ? 1 : 0); };

// ---------------------------------------------------------------- gifts
RL.present = function (st, P) {
  var node = G.MAP.here(st); if ((Array.isArray(st.party) ? st.party : []).some(function (m) { return m && G.NP.alias(m.name) === P.al; })) return true;
  if (P.id) { var N = G.MAP.NODES[node]; return (N.regions || []).some(function (r) { return ((G.W.regions[r] || {}).npcs || []).indexOf(P.id) >= 0; }); }
  if (P.res) return G.FK.nodeOf(P.res) === node;
  var c = (st.cast || {})[G.CT.key(P.name)], m = (st.minor || {})[P.name]; if (c && c.node) return c.node === node; if (m && m.node) return m.node === node;
  var x = RL.postOf(st, P.name); if (x) { var r = RL.get(st); return x.indexOf('own.') === 0 && r && r.seat === node; }
  return false;
};
RL.giftDelta = function (P, value, isGold) { var t = P.res ? P.res.tr : '', d = value >= 60 ? 3 : value >= 25 ? 2 : value >= 6 ? 1 : 0; if (t === 'greedy' && isGold) d += 1; if (t === 'proud' && value < 6) d = -1; if (t === 'kind' && d < 1 && value > 0) d = 1; if (t === 'grim' && d > 1) d -= 1; return G.clamp(d, -1, 3); };
RL.gift = function (st, name, what) {
  var P = RL.who(st, name); if (!P) return { ok: false, why: 'кому?' }; if (P.why && !/знаком/.test(P.why)) return { ok: false, why: P.why }; if (!P.met) return { ok: false, why: P.name + ': герой ещё не знаком с ' + (P.g === 'f' ? 'ней' : 'ним') };
  if (!RL.present(st, P)) return { ok: false, why: P.name + ' сейчас не здесь' };
  var r = RL.ensure(st), day = st.day || 1; if (r.gifts[P.al] === day) return { ok: false, why: 'сегодня ' + P.name + ' уже получил' + (P.g === 'f' ? 'а' : '') + ' подарок' };
  var c = st.pc, value = 0, label = '', isGold = false;
  if (what && what.gold) { var n = Math.max(1, Math.floor(+what.gold || 0)); if ((c.gold || 0) < n) return { ok: false, why: 'у тебя нет ' + n + ' зол.' }; c.gold -= n; value = n; label = n + ' зол.'; isGold = true; }
  else if (what && what.idx !== undefined) { var it = c.inv[what.idx]; if (!it) return { ok: false, why: 'нет такой вещи' }; if (it.quest) return { ok: false, why: 'квестовую вещь ждёт заказчик' }; if (it.eq) return { ok: false, why: 'сначала сними её с себя' };
    value = (G.IS && G.IS.value(it)) || 1; label = G.N.itemName(it); G.E.removeItem(c, it.id, 1); }
  else return { ok: false, why: 'что подарить?' };
  r.gifts[P.al] = day; Object.keys(r.gifts).forEach(function (k) { if (day - r.gifts[k] > 3) delete r.gifts[k]; });
  var dl = RL.giftDelta(P, value, isGold); RL.setRel(st, P, dl); var hk = RL.postOf(st, P.name); if (hk && dl > 0) r.posts[hk].loy = Math.min(10, r.posts[hk].loy + 1);
  var how = dl >= 2 ? 'тронут{|а} до глубины души' : dl === 1 ? 'доволен{|ьна}' : dl < 0 ? 'оскорблён{|а} подачкой' : 'принимает сдержанно';
  var rel = RL.rel(st, P).rel, say = P.name + ': ' + gf(how, P.g) + ' (отношение теперь ' + G.sgn(rel) + ')';
  st.log.push({ t: 'sys', s: '🎁 Подарок — ' + label + ' → ' + say });
  st.history.push({ role: 'user', content: '[ДВИЖОК] Герой подарил ' + P.name + ': ' + label + '. ' + (P.g === 'f' ? 'Она' : 'Он') + ' ' + gf(how, P.g) + '; отношение к герою теперь ' + G.sgn(rel) + '. Покажи реакцию в следующем ответе, если уместно.' });
  return { ok: true, say: say, d: dl };
};

// ---------------------------------------------------------------- the days
RL.sync = function (st, ch) {
  var r = RL.ensure(st); ch = ch || []; var day = st.day || 1; if (!Object.keys(r.posts).length && !r.name) { r.last = day; return; }
  if (!r.last) r.last = day; if (r.last >= day) return; var from = r.last + 1; if (day - from > 30) from = day - 30;
  for (var d = from; d <= day; d++) RL.dayPass(st, d, ch); r.last = day; RL.clean(st, ch);
};
RL.clean = function (st, ch) { var r = RL.ensure(st), sl = RL.slots(st);
  Object.keys(r.posts).forEach(function (k) { var x = r.posts[k]; if (G.DT && G.DT.find && G.DT.find(st, x.name)) { RL.dismiss(st, k, { dead: true, why: 'погиб' + (x.g === 'f' ? 'ла' : '') }); RL.news(st, x.name + ' погиб' + (x.g === 'f' ? 'ла' : '') + ' — должность «' + RL.title(k, x.g) + '» свободна'); return; }
    if (sl.indexOf(k) < 0) RL.dismiss(st, k, { quiet: true, why: 'должности больше нет' }); }); };
RL.rnd = function (st, d, salt) { return G.FK ? G.FK.rng(G.FK.hash((st.seed || 1) + '|' + d + '|' + salt))() : G.rng(); };
RL.dayPass = function (st, d, ch) {
  var r = RL.ensure(st), R = RL.get(st), H = function (k) { return r.posts[k] || null; };
  if (R) {
    var inc = RL.income(st), up = RL.upkeep(st), cost = RL.ORDERS[R.ord].cost; R.gold += inc - up;
    if (R.gold >= cost) { R.gold -= cost;
      if (R.ord === 'recruit') { var rc = H('own.recruiter'); if (((d - R.founded) % Math.max(1, 2 - (rc && rc.comp >= 2 ? 1 : 0)) === 0 || (rc && rc.comp >= 3)) && R.members < RL.cap(st)) R.members++; }
      if (R.ord === 'drill') { var ms = H('own.marshal'); if (d % 2 === 0 || (ms && ms.comp >= 2)) R.drill = Math.min(R.members, R.drill + 1); }
      if (R.ord === 'envoy') { var ev = H('own.envoy'); R.infl = Math.min(100, R.infl + 1 + (ev ? Math.floor((1 + ev.comp) / 2) : 0)); }
      if (R.ord === 'help') { R.infl = Math.min(100, R.infl + 1); if (d % 2 === 0) R.order = Math.min(10, R.order + 1); if (d % 4 === 0 && R.members < RL.cap(st)) R.members++; }
      if (R.ord === 'spy' && d % 2 === 0) RL.news(st, 'люди «' + R.name + '» принесли слух' + (H('own.spymaster') ? ' (через ' + G.FK.forms(G.FK.first(H('own.spymaster').name))[1] + ')' : '') + ' — придумай короткий правдивый слух о врагах героя, тайнах округи или взятом задании');
      if (R.ord === 'raid') { var loot = 2 + Math.floor(R.members / 3) + Math.floor(RL.rnd(st, d, 'raid') * 4); R.gold += loot; R.infl = Math.max(0, R.infl - 1); if (d % 2 === 0) R.order = Math.max(0, R.order - 1); if (d % 3 === 0) RL.news(st, 'люди «' + R.name + '» ограбили обоз (+' + loot + ' зол.); пострадавшие ищут виновных'); }
      if (R.ord === 'rest' && d % 3 === 0) R.order = Math.min(10, R.order + 1);
    }
    if (R.gold < 0) { R.gold = 0; if (R.members > 1) { R.members--; R.order = Math.max(0, R.order - 1); RL.log(st, 'казна пуста: один человек ушёл, порядок падает', ch); } }
    // wages
    var wage = RL.wages(st), mine = Object.keys(r.posts).filter(function (k) { return k.indexOf('own.') === 0; });
    if (wage) { if (R.gold >= wage) { R.gold -= wage; mine.forEach(function (k) { r.posts[k].unpaid = 0; }); }
      else mine.forEach(function (k) { var x = r.posts[k]; x.unpaid++; x.loy = Math.max(0, x.loy - 1); if (x.unpaid >= 5) { RL.dismiss(st, k, { quiet: true, why: 'пять дней без жалованья' }); RL.news(st, x.name + (x.g === 'f' ? ' ушла' : ' ушёл') + ' со службы: пять дней без жалованья'); } }); }
    // the officers at work
    var dp = H('own.deputy'); if (dp && dp.comp >= 1 && d % 2 === 0) R.order = Math.min(10, R.order + 1); if (!dp && R.members > 10 && d % 4 === 0 && R.kind !== 'order') R.order = Math.max(0, R.order - 1);
    var rc2 = H('own.recruiter'); if (rc2 && R.ord !== 'recruit' && d % Math.max(2, 5 - rc2.comp) === 0 && R.members < RL.cap(st)) R.members++;
    var en = H('own.envoy'); if (en && R.ord !== 'envoy' && d % Math.max(2, 4 - en.comp) === 0) R.infl = Math.min(100, R.infl + 1);
    var sc = H('own.scribe'); if (sc && d % Math.max(2, 5 - sc.comp) === 0) R.infl = Math.min(100, R.infl + 1);
    var sp = H('own.spymaster'); if (sp && R.ord !== 'spy' && d % Math.max(2, 5 - sp.comp) === 0) RL.news(st, G.FK ? G.FK.first(sp.name) + ' (тайных дел) узнал' + (sp.g === 'f' ? 'а' : '') + ' кое-что — придумай короткую правдивую весть о врагах героя или тайне округи' : 'весть от тайных дел мастера');
    if (R.kind === 'brotherhood' && d % 4 === 0) RL.news(st, 'братья «' + R.name + '» шепчут: придумай короткую тайну о ком-то из жителей округи (правдивую)');
    var cp = H('own.chaplain'); if (cp && d % 5 === 0) Object.keys(r.posts).forEach(function (k) { r.posts[k].loy = Math.min(10, r.posts[k].loy + 1); });
    if (R.order <= 2 && d % 3 === 0) { var hl = H('own.healer'), lost = Math.max(1, Math.floor(R.members / (hl ? 10 : 5) / (RL.hq(st, 'infirmary') ? 2 : 1))); R.members = Math.max(1, R.members - lost); RL.log(st, 'смута в «' + R.name + '»: ушли ' + lost + ' чел.', ch); RL.news(st, 'в «' + R.name + '» смута: люди ссорятся и уходят — порядок ' + R.order + '/10'); }
    if (R.kind === 'community' && d % 6 === 0) Object.keys(r.posts).forEach(function (k) { r.posts[k].loy = Math.min(10, r.posts[k].loy + 1); });
  }
  // loyalty: the disloyal act, the devoted help (once in three days each)
  Object.keys(r.posts).forEach(function (k) {
    var x = r.posts[k]; if (!x || (x.ev && d - x.ev < 3)) return; var roll = RL.rnd(st, d, k + x.name), g = x.g;
    if (x.loy <= 2 && roll < 0.35) { x.ev = d; var kind = k === 'own.treasurer' || (x.res && G.FK && (G.FK.byId(st, x.res) || {}).tr === 'greedy') ? 'theft' : ['desert', 'secrets', 'plot'][Math.floor(RL.rnd(st, d, 'k' + k) * 3)];
      var spy = r.posts['own.spymaster'], foil = spy && spy !== x && spy.comp >= 2 && RL.rnd(st, d, 'foil' + k) < spy.comp / 3;
      if (foil) { RL.news(st, spy.name + ' раскрыл' + (spy.g === 'f' ? 'а' : '') + ': ' + x.name + ' замышлял' + (g === 'f' ? 'а' : '') + ' недоброе — решай, что с ' + (g === 'f' ? 'ней' : 'ним') + ' делать'); RL.log(st, 'заговор ' + x.name + ' раскрыт', ch); return; }
      if (kind === 'theft' && R && R.gold > 0) { var n = Math.min(R.gold, Math.ceil((5 + Math.floor(R.members / 2)) / (RL.hq(st, 'vault') ? 2 : 1))); R.gold -= n; RL.log(st, 'из казны пропало ' + n + ' зол.', ch); RL.news(st, 'из казны «' + R.name + '» пропало ' + n + ' зол.; следы ведут к ' + G.FK.forms(G.FK.first(x.name))[2] + ' — пусть это всплывёт в истории'); }
      else if (kind === 'desert' || (kind === 'theft' && !(R && R.gold > 0))) { RL.dismiss(st, k, { quiet: true, why: 'сбежал' + (g === 'f' ? 'а' : '') }); RL.news(st, x.name + ' сбежал' + (g === 'f' ? 'а' : '') + ' со службы герою (' + lc(RL.title(k, g)) + ') — недовольство копилось давно'); if (R && R.members > 1) R.members--; }
      else if (kind === 'secrets') { if (R) R.infl = Math.max(0, R.infl - 3); RL.news(st, x.name + ' продал' + (g === 'f' ? 'а' : '') + ' врагам героя кое-что о его делах — пусть это аукнется'); RL.log(st, 'кто-то продаёт тайны двора', ch); }
      else { x.plot = d; RL.news(st, x.name + ' (' + lc(RL.title(k, g)) + ') тайно сговаривается против героя — покажи намёки: шёпот, недомолвки, чужие люди у дверей'); }
      return; }
    if (x.loy >= 9 && (!R || R.order >= 5) && roll > 0.88) { x.ev = d; if (R && RL.rnd(st, d, 'b' + k) < 0.5) { var b = 4 + Math.floor(RL.rnd(st, d, 'bb' + k) * 6); R.gold += b; RL.news(st, x.name + ' из преданности раздобыл' + (g === 'f' ? 'а' : '') + ' для казны ' + b + ' зол.'); }
      else RL.news(st, x.name + ' из преданности принёс' + (g === 'f' ? 'ла' : '') + ' герою важную весть — придумай её (правдивую, полезную)'); }
  });
  // bowed factions: tribute, and a rising without a governor
  if (G.FW) G.FW.IDS.forEach(function (f) { if (G.FW.status(st, f) !== 'vassal') return; var gv = r.posts['vas.' + f + '.governor'], co = r.posts['vas.' + f + '.collector'], F = G.FW.F[f];
    if (d % 3 === 0 && (gv || co)) { var t = Math.ceil(F.max / 2) + (co ? 1 + co.comp : 0); if (R) R.gold += t; else st.pc.gold = (st.pc.gold || 0) + t; if (d % 6 === 0) RL.log(st, 'дань «' + G.FW.name(f) + '»: ' + t + ' зол.', ch); }
    if (d % 5 === 0) { var risk = !gv ? 0.25 : gv.loy <= 2 ? 0.35 : Math.max(0, 0.08 - 0.03 * gv.comp); if (RL.rnd(st, d, 'riot' + f) < risk) { var x = G.FW.touch(st, f); x.st = 'war'; x.day = d;
        RL.log(st, '«' + G.FW.name(f) + '» восстала' + (gv ? ' во главе с ' + G.FK.forms(G.FK.first(gv.name))[4] + ' ' + gv.name.split(' ').slice(1).join(' ') : ' — некому было держать её в узде'), ch);
        RL.news(st, '«' + G.FW.name(f) + '» восстала против героя' + (gv ? ' — её поднял' + (gv.g === 'f' ? 'а' : '') + ' наместни' + (gv.g === 'f' ? 'ца ' : 'к ') + gv.name : ''));
        if (G.FW.ensure(st)) G.FW.ensure(st).q.push('⚔ фракция «' + G.FW.name(f) + '» восстала против героя'); } } });
  // a led sect
  if (G.DK) G.DK.IDS.forEach(function (s) { var x = G.DK.sect(st, s); if (!x || x.st !== 'led') return; ['hand', 'srec'].forEach(function (p) { var h = r.posts['sect.' + s + '.' + p]; if (h && d % Math.max(2, 4 - h.comp) === 0) x.fav = Math.min(10, (x.fav || 0) + 1); }); });
  // the hideout
  if (G.HO) { var h = G.HO.get(st), sw = r.posts['home.steward']; if (h && sw && sw.comp >= 2 && d % 2 === 0) h.gold += 1;
    if (h) ['home.steward', 'home.guardcap'].forEach(function (k) { var y = r.posts[k]; if (!y) return; if (h.gold >= RL.HPOSTS[k.split('.')[1]].pay) { h.gold -= RL.HPOSTS[k.split('.')[1]].pay; y.unpaid = 0; } else { y.unpaid++; y.loy = Math.max(0, y.loy - 1); } }); }
};

// ---------------------------------------------------------------- hooks into the hideout
if (G.HO) {
  var _def = G.HO.def; G.HO.def = function (st) { var v = _def.apply(this, arguments); try { var x = st && st.realm && st.realm.posts && st.realm.posts['home.guardcap']; if (x) v += 1 + x.comp; var R = RL.get(st); if (R && R.seat === (G.HO.get(st) || {}).node) v += Math.min(3, Math.floor(RL.power(st) / 8)); } catch (e) { if (G.DEBUG) throw e; } return v; };
  var _pay = G.HO.pay; G.HO.pay = function (h) { var v = _pay.apply(this, arguments); try { var st = RL._st, x = st && st.ho === h && st.realm && st.realm.posts && st.realm.posts['home.steward']; if (x && v) v = Math.max(0, v - (1 + x.comp)); } catch (e) { if (G.DEBUG) throw e; } return v; };
  var _hsync = G.HO.sync; G.HO.sync = function (st) { RL._st = st; try { return _hsync.apply(this, arguments); } finally { RL._st = null; } };
}

// ---------------------------------------------------------------- the master: [POST], [REALM], what it sees
G.P.TAGS.POST = 'POST'; G.P.TAGS['ДОЛЖНОСТЬ'] = 'POST'; G.P.TAGS.APPOINT = 'POST'; G.P.TAGS.REALM = 'REALM'; G.P.TAGS['ДВОР'] = 'REALM'; G.P._tn = null;
RL.postKey = function (st, post, realm) {
  var p = lc(post).trim(), w = lc(realm || '').trim(), k = '';
  var find = function (T) { var out = ''; Object.keys(T).forEach(function (x) { if (out) return; var D = T[x]; if (x === p || lc(D.ru).indexOf(p) === 0 || lc(D.fru).indexOf(p) === 0 || (p.length >= 4 && (lc(D.ru).indexOf(p.slice(0, 5)) >= 0 || lc(D.fru).indexOf(p.slice(0, 5)) >= 0))) out = x; }); return out; };
  if (!w || w === 'own' || w === 'двор' || w === 'свой') { k = find(RL.POSTS); if (k) return 'own.' + k; k = find(RL.HPOSTS); if (k) return 'home.' + k; }
  if (w === 'home' || /убеж/.test(w)) { k = find(RL.HPOSTS); return k ? 'home.' + k : ''; }
  var f = G.FW && (G.FW.F[w] ? w : G.FW.resolve(w)); if (f && G.FW.F[f]) { k = find(RL.VPOSTS); return k ? 'vas.' + f + '.' + k : ''; }
  var s = G.DK && (G.DK.SECTS[w] ? w : G.DK.resolve(w)); if (s && G.DK.SECTS[s]) { k = find(RL.SPOSTS); return k ? 'sect.' + s + '.' + k : ''; }
  k = find(RL.VPOSTS); if (k) { var v = G.FW ? G.FW.IDS.filter(function (x) { return G.FW.status(st, x) === 'vassal'; }) : []; if (v.length === 1) return 'vas.' + v[0] + '.' + k; }
  k = find(RL.SPOSTS); if (k) { var l = G.DK ? G.DK.IDS.filter(function (x) { var y = G.DK.sect(st, x); return y && y.st === 'led'; }) : []; if (l.length === 1) return 'sect.' + l[0] + '.' + k; }
  return '';
};
RL.validate = function (st, tags, out) {
  var n = 0, gold = 0;
  tags.forEach(function (t) {
    var a = t.args || { _pos: [] }, pos = (a._pos || []).filter(function (x) { return !/=/.test(x); });
    if (t.tag === 'POST') { if (++n > 3) { out.rejected.push('POST: не больше трёх за ход'); return; }
      var fire = a.fire || a.снять || a.уволить || (/^(fire|снять|уволить|dismiss)$/i.test(pos[0] || '') ? pos[1] : '');
      if (fire) { var fk = RL.postOf(st, fire); if (!fk) { out.rejected.push('POST: «' + clean(fire, 30) + '» не служит герою'); return; } out.apply.push({ k: 'post', op: 'fire', key: fk }); return; }
      var who = clean(a.npc || a.name || a.who || a.кто || pos[0] || '', 40); if (!who) { out.rejected.push('POST: npc="Имя"?'); return; }
      if (a.loyalty || a.верность || a.loy) { var hk = RL.postOf(st, who); if (!hk) { out.rejected.push('POST: «' + who + '» не служит герою'); return; } out.apply.push({ k: 'post', op: 'loy', key: hk, d: G.clamp(G.P.int(a.loyalty || a.верность || a.loy, 0), -2, 2) }); return; }
      var key = RL.postKey(st, a.post || a.должность || a.as || pos[1] || '', a.realm || a.где || a.faction || a.sect || ''); if (!key) { out.rejected.push('POST: неизвестная должность «' + clean(a.post || pos[1] || '', 30) + '» (' + RL.POST_ORDER.join('|') + '; governor|collector realm=<фракция>; hand|keeper|srec realm=<секта>; steward|guardcap realm=home)'); return; }
      if (!RL.open(st, key)) { out.rejected.push('POST: должность «' + RL.title(key, 'm') + '» сейчас недоступна' + (key.indexOf('own.') === 0 ? ' — у героя нет своего дела' : '')); return; }
      var P = RL.who(st, who); if (!P || P.why) { out.rejected.push('POST: ' + ((P && P.why) || 'кого?')); return; }
      out.apply.push({ k: 'post', op: 'set', key: key, name: P.name }); return; }
    if (t.tag === 'REALM') { var op = lc(a.op || pos[0] || '').trim(), r = RL.get(st);
      if (/^(found|основ|создат|create)/.test(op)) { if (r) { out.rejected.push('REALM: у героя уже есть «' + r.name + '»'); return; } var nm = clean(String(a.name || a.название || pos[1] || '').replace(/[«»]/g, ''), 40); if (nm.length < 3) { out.rejected.push('REALM: name="Название"?'); return; }
        var kd = lc(a.kind || a.тип || ''); kd = own(RL.KINDS, kd) ? kd : (RL.KIND_ORDER.filter(function (x) { return lc(RL.KINDS[x].ru).indexOf(kd.slice(0, 4)) === 0 && kd; })[0] || 'order'); out.apply.push({ k: 'realm', op: 'found', name: nm, kind: kd }); return; }
      if (!r) { out.rejected.push('REALM: у героя нет своего дела — сначала [REALM op=found name="…" kind=…] (или экран «🏛 Двор»)'); return; }
      var e = { k: 'realm', op: 'adj' }, any = false;
      if (a.members || a.люди) { e.members = G.clamp(G.P.int(a.members || a.люди, 0), -5, 5); any = true; }
      if (a.gold || a.казна) { var gv = G.clamp(G.P.int(a.gold || a.казна, 0), -200, 30 * (st.pc.lvl || 1)); if (gv > 0) { gv = Math.max(0, Math.min(gv, 30 * (st.pc.lvl || 1) - gold)); gold += gv; } e.gold = gv; any = true; }
      if (a.infl || a.влияние || a.fame) { e.infl = G.clamp(G.P.int(a.infl || a.влияние || a.fame, 0), -5, 5); any = true; }
      if (a.ord || a.order || a.порядок) { e.order = G.clamp(G.P.int(a.ord || a.order || a.порядок, 0), -2, 2); any = true; }
      if (!any) { out.rejected.push('REALM: members=±N | gold=±N | infl=±N | ord=±N'); return; } out.apply.push(e); }
  });
};
RL.applyOne = function (st, e, ch, rej) {
  var r = RL.ensure(st), res;
  if (e.k === 'post') {
    if (e.op === 'fire') { res = RL.dismiss(st, e.key, { tag: true }); if (res.ok) res.ch.forEach(function (s) { ch.push(s); }); return; }
    if (e.op === 'loy') { var x = r.posts[e.key]; if (x) { x.loy = G.clamp(x.loy + e.d, 0, 10); } return; }
    res = RL.appoint(st, e.name, e.key, { tag: true, move: true }); if (!res.ok) rej.push('POST: ' + res.why); else res.ch.forEach(function (s) { ch.push(s); }); return; }
  if (e.k === 'realm') {
    if (e.op === 'found') { res = RL.found(st, e.name, e.kind, { tag: true }); if (!res.ok) rej.push('REALM: ' + res.why); else res.ch.forEach(function (s) { ch.push(s); }); return; }
    var R = RL.get(st); if (!R) return; if (e.members) R.members = Math.max(1, R.members + e.members); if (e.gold) R.gold = Math.max(0, R.gold + e.gold); if (e.infl) R.infl = G.clamp(R.infl + e.infl, 0, 100); if (e.order) R.order = G.clamp(R.order + e.order, 0, 10);
    ch.push('🏛 «' + R.name + '»: ' + [e.members ? 'люди ' + G.sgn(e.members) : '', e.gold ? 'казна ' + G.sgn(e.gold) : '', e.infl ? 'влияние ' + G.sgn(e.infl) : '', e.order ? 'порядок ' + G.sgn(e.order) : ''].filter(Boolean).join(', '));
  }
};
var _val = G.P.validate; G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { if (st && st.pc && out) RL.validate(st, tags || [], out); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _apply = G.P.apply; G.P.apply = function (st, v) {
  var ch = _apply.apply(this, arguments);
  try { var rej = (v && v.rejected) || []; ((v && v.apply) || []).forEach(function (e) { if (e && (e.k === 'post' || e.k === 'realm')) RL.applyOne(st, e, ch, rej); }); if (st && st.realm) RL.sync(st, ch); } catch (x) { if (G.DEBUG) throw x; }
  return ch;
};
var _tick = G.DM.tick; G.DM.tick = function (st) { var r = _tick.apply(this, arguments); try { if (st && st.realm) RL.sync(st); } catch (e) { if (G.DEBUG) throw e; } return r; };
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { RL.ensure(st); st.realm.last = st.day || 1; } catch (e) { if (G.DEBUG) throw e; } return st; };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { var had = !!r.realm; RL.ensure(r); if (!had) r.realm.last = r.day || 1; } } catch (e) { if (G.DEBUG) throw e; } return r; };
// the post a person holds: in the resident's context line, and in «Знакомые»
RL.line = function (st, k, x) { return RL.title(k, x.g) + ' — ' + x.name + ' (' + RL.compText(x.comp, x.g) + '; верность ' + x.loy + '/10: ' + gf(RL.moodOf(x.loy), x.g) + (x.unpaid ? '; не плачено ' + x.unpaid + ' дн.' : '') + (x.plot ? '; ЗАМЫШЛЯЕТ ИЗМЕНУ' : '') + ')'; };
RL.block = function (st) {
  var r = RL.ensure(st), R = RL.get(st), hs = RL.holders(st); if (!R && !hs.length) return '';
  var L = ['ДВОР ГЕРОЯ (истина движка; людей на должности назначает и снимает игрок — на экране «🏛 Двор» или словами в игре, тогда отметь [POST]):'];
  if (R) { var N = G.MAP.NODES[R.seat]; L.push(RL.KINDS[R.kind].ru.charAt(0).toUpperCase() + RL.KINDS[R.kind].ru.slice(1) + ' «' + R.name + '», место сбора — ' + (N ? N.name : R.seat) + (G.MAP.here(st) === R.seat ? ' (герой здесь)' : '') + ': людей ' + R.members + ', сила отряда ' + RL.power(st) + ', казна ' + R.gold + ' зол., влияние ' + R.infl + '/100, порядок ' + R.order + '/10. Приказ: ' + lc(RL.ORDERS[R.ord].ru) + '.'); }
  var own2 = hs.filter(function (h) { return h.key.indexOf('own.') === 0; }); if (own2.length) L.push('Должности: ' + own2.map(function (h) { return RL.line(st, h.key, h.x); }).join('; ') + '.');
  var oth = hs.filter(function (h) { return h.key.indexOf('own.') !== 0; }); if (oth.length) L.push('Ещё служат: ' + oth.map(function (h) { return RL.line(st, h.key, h.x); }).join('; ') + '.');
  var free = RL.slots(st).filter(function (k) { return !r.posts[k] && k.indexOf('vas.') === 0 && /governor$/.test(k); }); if (free.length) L.push('Без наместника (может восстать): ' + free.map(function (k) { return '«' + G.FW.name(k.split('.')[1]) + '»'; }).join(', ') + '.');
  L.push('Слуги героя — живые люди: докладывают, просят жалованья и решений, спорят между собой, ошибаются; верные помогают, обиженные и неоплаченные воруют, предают или уходят (движок сообщит).');
  var fresh = r.news.filter(function (n) { return (st.turn || 0) - n.t <= 1; }).map(function (n) { return n.s; }); if (fresh.length) L.push('СВЕЖЕЕ ПРИ ДВОРЕ (вплети, если уместно): ' + fresh.join('; ') + '.');
  return G.PR.cut(L.join('\n'), 1700);
};
RL.lite = function (st) { var R = RL.get(st), hs = RL.holders(st); if (!R && !hs.length) return ''; return cut((R ? 'ДВОР: «' + R.name + '» (' + RL.KINDS[R.kind].ru + '), людей ' + R.members + ', казна ' + R.gold + '. ' : 'СЛУЖАТ ГЕРОЮ: ') + hs.map(function (h) { return RL.title(h.key, h.x.g) + ' — ' + h.x.name; }).join('; '), 380); };
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = RL.block(st); if (b) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
G.PR.LITE_EXTRA = (G.PR.LITE_EXTRA || []).concat([function (st) { var b = RL.lite(st); return b ? RL.LITE + '\n' + b : ''; }]);
RL.DOC = [
'',
'## ДВОР ГЕРОЯ: СВОЁ ДЕЛО И ДОЛЖНОСТИ',
'- Герой может основать своё дело (орден, гильдию, наёмную роту, тайное братство, вольную общину) и раздавать знакомым должности: заместитель, казначей, маршал, тайных дел мастер, посол, лекарь, капеллан, квартирмейстер, вербовщик, хронист; в подчинённой фракции — наместник и сборщик дани; в секте, которую герой возглавил, — правая рука, хранитель обрядов, вербовщик; в убежище — управляющий и начальник стражи.',
'- Если игрок словами назначает кого-то и тот соглашается в истории — [POST npc="Полное имя" post=<deputy|treasurer|marshal|spymaster|envoy|healer|chaplain|quartermaster|recruiter|scribe|governor|collector|hand|keeper|srec|steward|guardcap> realm=<own|home|id фракции|id секты>]. Снять — [POST fire="Имя"]. Верность слуги изменилась от поступка героя — [POST npc="Имя" loyalty=±1]. Согласие не дари даром: враждебный или чужой герою человек отказывается.',
'- Основать дело в истории — [REALM op=found name="Название" kind=<order|guild|company|brotherhood|community>]; события дела — [REALM members=±N gold=±N infl=±N ord=±N] (по делу, не каждый ход).',
'- Слуги живут своей жизнью по блоку «ДВОР ГЕРОЯ»: приходят с докладом, просят денег и решений, предлагают планы, ссорятся, ошибаются. Казнокрад, предатель и заговорщик выдают себя намёками раньше, чем ударят. Верный слуга рискует ради героя.'
].join('\n');
RL.LITE = 'ДВОР: [POST npc="Имя" post=<…> realm=<own|home|фракция|секта>] / [POST fire="Имя"] / [REALM op=found name=".." kind=..].';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + RL.DOC;
})();
