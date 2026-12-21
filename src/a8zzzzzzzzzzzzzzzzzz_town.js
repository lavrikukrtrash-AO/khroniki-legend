// a8zzzzzzzzzzzzzzzzzz_town: v0.9.0 fame in every town, crime and the law.
//  - Fame (−10…+10) is kept per settlement: deeds done in a town (quests, the master's [FAME], the court's orders, tavern wins,
//    crimes) change what that town thinks of the hero, and big deeds travel as rumours to the neighbouring places on the roads a
//    few days later. People forget slowly; legends stay. Fame changes prices, how willing people are to serve, how a new
//    acquaintance starts, whether anyone sits down to play with the hero, and how hard the guards look.
//  - Crime: the master reports what the hero did with [CRIME kind=… seen=yes|no]; a theft ([ITEM … stolen=yes]) or the killing of a
//    townsperson is noted by the engine itself. A witnessed crime puts a bounty on the hero in that town at once (wanted ★…★★★★★,
//    fame falls); an unseen one may come to light in the next days (a spymaster at the court keeps it quiet better).
//  - The law: in a town where the hero is wanted the guards (in a village — the elder and his men) may recognise them on any turn —
//    less often in a hooded cloak or with a disguise kit, and less often where the hero is loved. The master then plays the
//    arrest and marks the outcome with [LAW op=pay|jail|bribe|flee|escape|pardon]. From the «Города» screen the hero can pay the fine
//    or give themselves up. With a big bounty, bounty hunters come after the hero anywhere.
//  - Wilds and ruins have no law. Every number here is the engine's truth for the master («СЛАВА И ЗАКОН»).
(function () {
var TW = G.TW = {};
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var cut = function (s, n) { return G.PR.cut(String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), n); };
var gf = function (s, g) { return String(s).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, function (a, m, f) { return g === 'f' ? f : m; }); };
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 60); };
var NN = function (node) { var N = G.MAP.NODES[node]; return N ? N.name : String(node || ''); };
// place names in cases: [genitive «из …», locative with its preposition «в …»]
TW.CASES = { velgrad: ['Вельграда', 'в Вельграде'], olkhovka: ['Ольховки', 'в Ольховке'], barrows: ['Воронова поля', 'на Вороновом поле'], mire: ['Мари', 'в Мари'], monastery: ['монастыря Святой Ирмы', 'в монастыре Святой Ирмы'],
  capital: ['Ауреля', 'в Ауреле'], frontier: ['Пустоши Двух Знамён', 'в Пустоши Двух Знамён'], brodishche: ['Бродища', 'в Бродище'], belovodye: ['Беловодья', 'в Беловодье'], zavodye: ['Заводья', 'в Заводье'],
  solvych: ['Сольвыча', 'в Сольвыче'], skit: ['Скита Молчальников', 'в Ските Молчальников'], zlotograd: ['руин Злотограда', 'в руинах Злотограда'], krivoborye: ['Кривоборья', 'в Кривоборье'],
  kurya: ['Курьей Слободы', 'в Курьей Слободе'], ogneslav: ['Башни Огнеслава', 'в Башне Огнеслава'], medyanka: ['Медянки', 'в Медянке'] };
TW.gen = function (node) { return (TW.CASES[node] || [])[0] || '«' + NN(node) + '»'; };
TW.loc = function (node) { return (TW.CASES[node] || [])[1] || 'в «' + NN(node) + '»'; };
var cap1 = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var hg = function (st) { return st && st.pc && st.pc.gender === 'f' ? 'f' : 'm'; };

// ---------------------------------------------------------------- places and the law that holds there
TW.LAWLESS = /^(wilds|ruins)$/;
TW.settled = function (node) { var N = G.MAP.NODES[node]; return !!(N && !TW.LAWLESS.test(N.type)); };
TW.lawOf = function (node) { var N = G.MAP.NODES[node]; if (!N || TW.LAWLESS.test(N.type)) return null; return /^(village|hamlet)$/.test(N.type) ? { k: 'elder', ru: 'староста с мужиками', max: 2 } : N.type === 'monastery' ? { k: 'church', ru: 'братия и стража обители', max: 4 } : { k: 'guard', ru: 'городская стража', max: 5 }; };
TW.node = function (st, s) { if (!s) return G.MAP.here(st); var x = lc(clean(s, 40)); if (G.MAP.NODES[x]) return x; if (x === 'here' || x === 'здесь') return G.MAP.here(st); var m = G.MAP.match ? G.MAP.match(x) : null; return m && G.MAP.NODES[m] ? m : ''; };
TW.near = function (node) { return G.MAP.ROADS.filter(function (r) { return r[0] === node || r[1] === node; }).map(function (r) { return { id: r[0] === node ? r[1] : r[0], days: r[2] }; }); };

// ---------------------------------------------------------------- fame
TW.LEVELS = [
  [-8, 'Враг города', 'люди плюют вслед, лавки закрываются перед носом, стража ищет повод, никто не сядет за один стол'],
  [-5, 'Дурная слава', 'шепчутся за спиной, торгуют втридорога, говорят сквозь зубы, двери закрывают'],
  [-2, 'Косые взгляды', 'смотрят настороженно, отвечают неохотно, цены чуть выше'],
  [2, 'Ничем не памят{ен|на}', 'обычный путник: ни любви, ни вражды'],
  [5, 'Знакомое лицо', 'узнают, здороваются, охотнее говорят и торгуют'],
  [8, 'Уважаем{ый|ая}', 'уважают: зовут к столу, просят совета, верят на слово'],
  [99, 'Геро{й|иня} города', 'чествуют: угощают, просят защиты, о герое поют в корчмах']
];
TW.ensure = function (st) {
  if (!st) return null; var t = st.town;
  if (!t || typeof t !== 'object' || Array.isArray(t)) t = st.town = {};
  ['f', 'ft', 'law'].forEach(function (k) { if (!t[k] || typeof t[k] !== 'object' || Array.isArray(t[k])) t[k] = {}; });
  ['rum', 'log', 'news'].forEach(function (k) { if (!Array.isArray(t[k])) t[k] = []; });
  Object.keys(t.f).forEach(function (k) { if (!G.MAP.NODES[k]) { delete t.f[k]; return; } t.f[k] = G.clamp(Math.round(+t.f[k] || 0), -10, 10); });
  Object.keys(t.ft).forEach(function (k) { if (!G.MAP.NODES[k]) delete t.ft[k]; else t.ft[k] = Math.floor(+t.ft[k] || 0); });
  Object.keys(t.law).forEach(function (k) { var x = t.law[k]; if (!G.MAP.NODES[k] || !x || typeof x !== 'object') { delete t.law[k]; return; }
    x.b = G.clamp(Math.floor(+x.b || 0), 0, 9999); if (!Array.isArray(x.c)) x.c = []; if (!Array.isArray(x.hid)) x.hid = [];
    x.c = x.c.filter(function (c) { return c && own(TW.CRIMES, c.k); }).slice(-12).map(function (c) { return { d: Math.floor(+c.d || 1), k: c.k, v: clean(c.v, 40), seen: !!c.seen }; });
    x.hid = x.hid.filter(function (c) { return c && own(TW.CRIMES, c.k); }).slice(-8).map(function (c) { return { d: Math.floor(+c.d || 1), k: c.k, v: clean(c.v, 40), p: G.clamp(+c.p || 0.1, 0, 1), by: clean(c.by, 12) }; }); });
  t.rum = t.rum.filter(function (r) { return r && G.MAP.NODES[r.node]; }).slice(-30).map(function (r) { return { d: Math.floor(+r.d || 1), node: r.node, v: G.clamp(Math.round(+r.v || 0), -3, 3), why: clean(r.why, 90), from: G.MAP.NODES[r.from] ? r.from : '' }; });
  t.log = t.log.filter(function (x) { return x && typeof x.s === 'string'; }).slice(-60).map(function (x) { return { d: Math.floor(+x.d || 1), node: G.MAP.NODES[x.node] ? x.node : '', s: clean(x.s, 160) }; });
  t.news = t.news.filter(function (x) { return x && typeof x.s === 'string'; }).slice(-8).map(function (x) { return { t: Math.floor(+x.t || 0), s: clean(x.s, 220) }; });
  if (t.alert && (typeof t.alert !== 'object' || !G.MAP.NODES[t.alert.node])) t.alert = null; if (t.alert) t.alert.t = Math.floor(+t.alert.t || 0);
  t.cool = Math.floor(+t.cool || 0); t.hunt = Math.floor(+t.hunt || 0); t.last = Math.floor(+t.last || st.day || 1);
  return t;
};
TW.fame = function (st, node) { var t = TW.ensure(st); return (t && t.f[node]) || 0; };
TW.level = function (st, node, v) { v = v == null ? TW.fame(st, node) : v; var L = TW.LEVELS.filter(function (x) { return v < x[0]; })[0]; return { v: v, ru: gf(L[1], hg(st)), how: L[2] }; };
TW.log = function (st, node, s) { var t = TW.ensure(st); t.log.push({ d: st.day || 1, node: node || '', s: clean(s, 160) }); if (t.log.length > 60) t.log.shift(); };
TW.news = function (st, s) { var t = TW.ensure(st); t.news.push({ t: st.turn || 0, s: clean(s, 220) }); if (t.news.length > 8) t.news.shift(); };
TW._turn = { t: -1, s: {} };
// o: {spread: false, quiet: true, cap: false}
TW.addFame = function (st, node, d, why, o) {
  o = o || {}; d = Math.round(+d || 0); if (!d || !G.MAP.NODES[node] || !TW.settled(node)) return 0; var t = TW.ensure(st);
  if (!o.free) { if (TW._turn.t !== (st.turn || 0)) TW._turn = { t: st.turn || 0, s: {} }; var used = TW._turn.s[node] || 0, room = d > 0 ? Math.max(0, 4 - used) : Math.max(0, 4 + used); d = d > 0 ? Math.min(d, room) : -Math.min(-d, room); if (!d) return 0; TW._turn.s[node] = used + d; }
  var was = t.f[node] || 0, now = G.clamp(was + d, -10, 10); if (now === was) return 0; t.f[node] = now; t.ft[node] = st.day || 1;
  var L0 = TW.level(st, node, was), L1 = TW.level(st, node, now);
  TW.log(st, node, NN(node) + ': слава ' + G.sgn(now - was) + (why ? ' — ' + why : '') + (L0.ru !== L1.ru ? ' → «' + L1.ru + '»' : ''));
  if (o.ch) o.ch.push('★ ' + NN(node) + ': слава ' + G.sgn(now - was) + ' (' + G.sgn(now) + (L0.ru !== L1.ru ? ', «' + L1.ru + '»' : '') + ')');
  if (o.spread !== false && Math.abs(d) >= 2) TW.near(node).forEach(function (n) { if (!TW.settled(n.id)) return; t.rum.push({ d: (st.day || 1) + Math.max(1, Math.ceil(n.days + 0.5)), node: n.id, v: (d > 0 ? 1 : -1) * Math.floor(Math.abs(d) / 2), why: why ? cut(why, 80) : '', from: node }); });
  if (o.spread !== false && Math.abs(d) >= 4 && node !== 'capital' && TW.near(node).every(function (n) { return n.id !== 'capital'; })) t.rum.push({ d: (st.day || 1) + 4, node: 'capital', v: d > 0 ? 1 : -1, why: why ? cut(why, 80) : '', from: node });
  if (t.rum.length > 30) t.rum = t.rum.slice(-30);
  return now - was;
};

// ---------------------------------------------------------------- crimes
// key: ru, fine, fame, words
TW.C = function (ru, fine, fame, re) { return { ru: ru, fine: fine, fame: fame, re: re }; };
TW.CRIMES = {
  trespass: TW.C('проникновение', 5, -1, /^(trespass|break|прони|влез|взлом)/),
  theft: TW.C('кража', 15, -1, /^(theft|steal|кра[жд]|вор|украд|грабе?ж)/),
  fraud: TW.C('мошенничество', 15, -1, /^(fraud|cheat|мошен|обман|шулер|жульн)/),
  smuggling: TW.C('контрабанда', 20, 0, /^(smuggl|контрабанд)/),
  brawl: TW.C('драка', 10, 0, /^(brawl|fight|драк|потасов|мордобо)/),
  assault: TW.C('нападение', 30, -2, /^(assault|attack|напад|избие|побо)/),
  extortion: TW.C('вымогательство', 30, -2, /^(extort|threat|вымог|угроз|шантаж)/),
  heresy: TW.C('ересь и чёрное колдовство', 50, -2, /^(heres|witch|dark|necro|ерес|колдов|чернокниж|скверн)/),
  arson: TW.C('поджог', 60, -3, /^(arson|fire|подж|пожар)/),
  resist: TW.C('сопротивление страже', 35, -1, /^(resist|сопрот|бой со страж|драка со страж)/),
  escape: TW.C('побег из-под стражи', 40, -1, /^(escape|jailbreak|побег|бежал из)/),
  murder: TW.C('убийство', 100, -4, /^(murder|kill|убийств|убил|зареза|душегуб)/),
  guard: TW.C('убийство стражника', 150, -4, /^(guard|cop|страж[а-я]* убит|убийство страж)/)
};
TW.CRIME_KEYS = Object.keys(TW.CRIMES);
TW.crimeKey = function (s) { var x = lc(s).trim(); if (own(TW.CRIMES, x)) return x; var out = ''; TW.CRIME_KEYS.forEach(function (k) { if (!out && x && TW.CRIMES[k].re.test(x)) out = k; }); return out; };
TW.law = function (st, node) { var t = TW.ensure(st); var x = t.law[node]; if (!x) x = t.law[node] = { b: 0, c: [], hid: [] }; return x; };
TW.STARS = [1, 30, 80, 150, 300];
TW.stars = function (st, node) { var t = TW.ensure(st), x = t.law[node], L = TW.lawOf(node); if (!x || !x.b || !L) return 0; var s = 0; TW.STARS.forEach(function (v, i) { if (x.b >= v) s = i + 1; }); return Math.min(s, L.max); };
TW.starStr = function (n) { return n ? new Array(n + 1).join('★') : ''; };
TW.wanted = function (st) { var t = TW.ensure(st); return Object.keys(t.law).filter(function (k) { return TW.stars(st, k) > 0; }).map(function (k) { return { node: k, stars: TW.stars(st, k), b: t.law[k].b, c: t.law[k].c }; }).sort(function (a, b) { return b.b - a.b; }); };
TW.known = function (x) { var seen = {}; return x.c.filter(function (c) { if (seen[c.k]) return false; seen[c.k] = 1; return true; }).map(function (c) { return TW.CRIMES[c.k].ru; }); };
// o: {node, seen: true|false|undefined, v: victim or what, by: 'hero'|'fight'|'tag', ch, p (discovery chance a day for unseen)}
TW.crime = function (st, kind, o) {
  o = o || {}; var k = TW.crimeKey(kind); if (!k) return { ok: false, why: 'неизвестное преступление' }; var node = o.node || G.MAP.here(st), L = TW.lawOf(node); if (!L) return { ok: false, why: TW.loc(node) + ' нет закона: свидетелей-стражей нет' };
  var C = TW.CRIMES[k], x = TW.law(st, node), v = clean(o.v, 40);
  var seen = o.seen; if (seen === undefined || seen === null) seen = TW.roll() < (L.k === 'elder' ? 0.7 : 0.6);
  if (v) { x.hid = x.hid.filter(function (h) { return !(h.k === k && lc(h.v) === lc(v)); }); if (x.c.some(function (c) { return c.k === k && lc(c.v) === lc(v) && c.d === (st.day || 1); })) return { ok: true, dup: true }; }
  if (!seen) { x.hid.push({ d: st.day || 1, k: k, v: v, p: o.p || (k === 'murder' || k === 'guard' ? 0.15 : 0.12), by: o.by || '' }); if (x.hid.length > 8) x.hid.shift(); return { ok: true, hidden: true }; }
  return TW.charge(st, node, k, v, o.ch, o.why);
};
TW.charge = function (st, node, k, v, ch, why) {
  var C = TW.CRIMES[k], x = TW.law(st, node), s0 = TW.stars(st, node), fine = C.fine;
  var church = (G.MAP.NODES[node].factions || []).indexOf('inquisition') >= 0 || G.MAP.NODES[node].type === 'monastery'; if (k === 'heresy' && church) fine += 30;
  x.b = Math.min(9999, x.b + fine); x.c.push({ d: st.day || 1, k: k, v: v || '', seen: true }); if (x.c.length > 12) x.c.shift();
  var df = C.fame - (k === 'heresy' && church ? 1 : 0); if (df) TW.addFame(st, node, df, C.ru + (v ? ' (' + v + ')' : ''), { free: true });
  var s1 = TW.stars(st, node); TW.log(st, node, NN(node) + ': ' + C.ru + (v ? ' — ' + v : '') + (why ? ' (' + why + ')' : '') + '; награда за героя ' + x.b + ' зол.' + (s1 ? ' ' + TW.starStr(s1) : ''));
  if (ch) ch.push('⚖ ' + NN(node) + ': ' + C.ru + ' — розыск ' + TW.starStr(s1) + ' (' + x.b + ' зол.)');
  return { ok: true, fine: fine, stars: s1, up: s1 > s0 };
};
TW.roll = function () { return G.rng(); };
TW.rnd = function (st, d, salt) { return G.FK ? G.FK.rng(G.FK.hash((st.seed || 1) + '|tw|' + d + '|' + salt))() : G.rng(); };
TW.clear = function (st, node) { var x = TW.law(st, node); x.b = 0; x.c = []; var t = TW.ensure(st); if (t.alert && t.alert.node === node) t.alert = null; };

// ---------------------------------------------------------------- the law catches up
TW.disguise = function (st) { var inv = (st.pc && st.pc.inv) || [], has = function (id) { return inv.some(function (it) { return it && it.id === id; }); }; return has('disguise_kit') ? 0.5 : (has('dark_cloak') || (st.pc.look && /hood/.test(st.pc.look.marks || st.pc.look.head || ''))) ? 0.75 : 1; };
TW.CHANCE = [0, 0.15, 0.25, 0.35, 0.5, 0.65];
TW.chance = function (st, node) { var s = TW.stars(st, node); if (!s) return 0; var f = TW.fame(st, node); return G.clamp(TW.CHANCE[s] * TW.disguise(st) * (f >= 5 ? 0.7 : f <= -5 ? 1.25 : 1), 0, 0.8); };
// before the master's turn: may the guards recognise the hero now?
TW.recognize = function (st) {
  var t = TW.ensure(st), node = G.MAP.here(st); if (!t || st.combat || st.scene || st.pendingRoll || st.ended) return false;
  if (t.alert) { if ((st.turn || 0) > t.alert.t + 1) { TW.log(st, t.alert.node, NN(t.alert.node) + ': стража потеряла героя из виду'); t.alert = null; t.cool = (st.turn || 0) + 4; } return false; }
  if ((st.turn || 0) < t.cool || !TW.lawOf(node)) return false;
  var c = TW.chance(st, node); if (!c || TW.roll() >= c) return false;
  t.alert = { t: (st.turn || 0) + 1, node: node }; TW.log(st, node, NN(node) + ': ' + TW.lawOf(node).ru + ' узнала героя (' + TW.starStr(TW.stars(st, node)) + ')'); return true;
};
TW.jailDays = function (st, node) { var x = TW.law(st, node), L = TW.lawOf(node); if (!L) return 0; return L.k === 'elder' ? Math.min(2, 1 + Math.floor(x.b / 40)) : G.clamp(Math.ceil(x.b / 12), 1, 30); };
TW.bribeMin = function (st, node) { var x = TW.law(st, node); return Math.ceil(x.b * (TW.stars(st, node) >= 4 ? 0.9 : 0.6)); };
TW.done = function (st, node) { var t = TW.ensure(st); if (t.alert && t.alert.node === node) t.alert = null; t.cool = (st.turn || 0) + 6; };
TW.note = function (st, s) { st.history.push({ role: 'user', content: '[ДВИЖОК] ' + s }); };
// every act returns {ok, why} or {ok, say}; o.ui: the player did it on the screen, the master hears of it
TW.pay = function (st, node, o) {
  o = o || {}; node = node || G.MAP.here(st); var x = TW.law(st, node); if (!x.b) return { ok: false, why: TW.loc(node) + ' за героем ничего нет' };
  if (o.ui && G.MAP.here(st) !== node) return { ok: false, why: 'штраф платят на месте — ' + TW.loc(node) };
  var c = st.pc; if ((c.gold || 0) < x.b) return { ok: false, why: 'штраф ' + x.b + ' зол., у героя ' + (c.gold || 0) };
  var b = x.b; c.gold -= b; var crimes = TW.known(x).join(', '); TW.clear(st, node); TW.done(st, node);
  TW.log(st, node, NN(node) + ': герой заплатил штраф ' + b + ' зол. — розыск снят'); if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: 'Заплачен штраф ' + TW.loc(node) + ': ' + b + ' зол. (' + crimes + '). Розыск снят.' });
  if (o.ui) TW.note(st, 'Герой сам пришёл к ' + (TW.lawOf(node).k === 'elder' ? 'старосте' : 'страже') + ' и заплатил штраф ' + b + ' зол. за: ' + crimes + '. Розыск ' + TW.loc(node) + ' снят. Можно коротко показать это.');
  return { ok: true, say: 'Штраф ' + b + ' зол. заплачен — розыск ' + TW.loc(node) + ' снят', gold: b };
};
TW.jail = function (st, node, days, o) {
  o = o || {}; node = node || G.MAP.here(st); var x = TW.law(st, node), L = TW.lawOf(node); if (!L) return { ok: false, why: 'здесь нет закона' }; if (!x.b) return { ok: false, why: TW.loc(node) + ' за героем ничего нет' };
  if (o.ui && G.MAP.here(st) !== node) return { ok: false, why: 'сдаться можно только на месте — ' + TW.loc(node) };
  var need = TW.jailDays(st, node); days = G.clamp(Math.floor(+days || need), 1, 30); if (days < Math.ceil(need / 2)) days = need;
  var c = st.pc, take = Math.min(c.gold || 0, Math.ceil(x.b / 2)), crimes = TW.known(x).join(', '); c.gold = (c.gold || 0) - take;
  TW.clear(st, node); TW.done(st, node); if (TW.fame(st, node) > -5) TW.addFame(st, node, -1, 'отсидел{|а} за ' + crimes, { free: true, spread: false });
  st.day = (st.day || 1) + days; if (G.E && G.E.longRest) { try { G.E.longRest(c); st.lastLongRest = st.turn; } catch (e) { if (G.DEBUG) throw e; } }
  if (G.MAP.NODES[node] && st.region !== G.MAP.NODES[node].entry && G.MAP.here(st) !== node) st.region = G.MAP.NODES[node].entry;
  var where = L.k === 'elder' ? 'в холодной у старосты' : L.k === 'church' ? 'в келье под замком' : 'в тюрьме';
  TW.log(st, node, NN(node) + ': герой провёл ' + days + ' дн. ' + where + (take ? ', изъято ' + take + ' зол.' : '') + ' — розыск снят');
  if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: 'Герой провёл ' + days + ' дн. ' + where + ' ' + TW.loc(node) + ' за: ' + crimes + '.' + (take ? ' Изъято ' + take + ' зол.' : '') + ' Вышел чистым перед законом.' });
  if (o.ui) TW.note(st, 'Герой сам сдался ' + (L.k === 'elder' ? 'старосте' : 'страже') + ' ' + TW.loc(node) + ' и провёл ' + days + ' дн. ' + where + ' за: ' + crimes + (take ? '; изъято ' + take + ' зол.' : '') + '. Сейчас день ' + st.day + ', герой только что вышел на свободу. Опиши выход коротко.');
  if (G.DM.tick) G.DM.tick(st);
  return { ok: true, say: days + ' дн. ' + where + (take ? ', изъято ' + take + ' зол.' : '') + ' — розыск снят', days: days, gold: take };
};
TW.bribe = function (st, node, gold) {
  node = node || G.MAP.here(st); var x = TW.law(st, node); if (!x.b) return { ok: false, why: 'подкупать не за что' };
  var need = TW.bribeMin(st, node), g = Math.floor(+gold || 0); if (g < need) return { ok: false, why: 'мало: за ' + TW.starStr(TW.stars(st, node)) + ' нужно не меньше ' + need + ' зол.' };
  if ((st.pc.gold || 0) < g) return { ok: false, why: 'у героя только ' + (st.pc.gold || 0) + ' зол.' };
  st.pc.gold -= g; TW.clear(st, node); TW.done(st, node); TW.log(st, node, NN(node) + ': стража взяла ' + g + ' зол. и «забыла» о герое'); return { ok: true, say: 'взятка ' + g + ' зол. — розыск снят', gold: g };
};
TW.flee = function (st, node) { node = node || G.MAP.here(st); TW.done(st, node); var t = TW.ensure(st); t.cool = (st.turn || 0) + 4; TW.log(st, node, NN(node) + ': герой скрылся от стражи'); return { ok: true, say: 'герой скрылся — розыск остаётся' }; };
TW.pardon = function (st, node, why) { var t = TW.ensure(st), list = node === 'all' ? Object.keys(t.law) : [node || G.MAP.here(st)], n = 0; list.forEach(function (k) { if (t.law[k] && t.law[k].b) { TW.clear(st, k); n++; TW.log(st, k, NN(k) + ': герой помилован' + (why ? ' — ' + why : '')); } }); if (!n) return { ok: false, why: 'прощать нечего' }; TW.done(st, list[0]); if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: 'Помилование' + (why ? ' (' + why + ')' : '') + ': розыск снят — ' + list.filter(function (k) { return G.MAP.NODES[k]; }).map(NN).join(', ') + '.' }); return { ok: true, say: 'помилован' + (n > 1 ? ' везде' : '') }; };

// ---------------------------------------------------------------- the days: rumours, crimes that come out, forgetting, hunters
TW.sync = function (st, ch) {
  var t = TW.ensure(st), day = st.day || 1; if (!t.last) t.last = day; if (t.last >= day) return; var from = Math.max(t.last + 1, day - 30);
  for (var d = from; d <= day; d++) TW.dayPass(st, d, ch); t.last = day;
};
TW.dayPass = function (st, d, ch) {
  var t = TW.ensure(st), here = G.MAP.here(st);
  // rumours arrive
  var due = t.rum.filter(function (r) { return r.d <= d; }); t.rum = t.rum.filter(function (r) { return r.d > d; });
  due.forEach(function (r) { var dd = TW.addFame(st, r.node, r.v, 'слухи из ' + TW.gen(r.from) + (r.why ? ': ' + r.why : ''), { free: true, spread: false }); if (dd && r.node === here) TW.news(st, 'сюда дошли слухи о герое из ' + TW.gen(r.from) + (r.why ? ' (' + r.why + ')' : '') + ' — люди смотрят ' + (dd > 0 ? 'теплее' : 'холоднее')); });
  // unseen crimes come to light, or are forgotten
  var spy = st.realm && st.realm.posts && st.realm.posts['own.spymaster'];
  Object.keys(t.law).forEach(function (node) { var x = t.law[node], keep = [];
    x.hid.forEach(function (h, i) { var p = h.p * (spy ? Math.max(0.3, 0.8 - 0.15 * spy.comp) : 1); if (d - h.d > 10) return; if (TW.rnd(st, d, node + i + h.k + h.v) < p) { var r = TW.charge(st, node, h.k, h.v, null, 'открылось'); TW.news(st, TW.loc(node) + ' узнали: ' + TW.CRIMES[h.k].ru + (h.v ? ' (' + h.v + ')' : '') + ' — дело рук героя; награда ' + x.b + ' зол. ' + TW.starStr(r.stars)); if (ch) ch.push('⚖ ' + NN(node) + ': открылось — ' + TW.CRIMES[h.k].ru + ', розыск ' + TW.starStr(r.stars)); } else keep.push(h); });
    x.hid = keep;
    // petty matters are forgotten after twenty days
    if (x.b && x.b < 30 && x.c.length && d - x.c[x.c.length - 1].d >= 20) { TW.clear(st, node); TW.log(st, node, NN(node) + ': о мелких грехах героя забыли'); } });
  // memory fades: a fame untouched for twenty days moves a step toward zero (legends — 7 and above — stay)
  if (d % 5 === 0) Object.keys(t.f).forEach(function (node) { var v = t.f[node]; if (!v || Math.abs(v) >= 7) return; if (d - (t.ft[node] || 0) >= 20) { t.f[node] = v - (v > 0 ? 1 : -1); t.ft[node] = d; } });
  // the court's orders are felt at its seat
  var R = G.RL && G.RL.get(st); if (R && TW.settled(R.seat)) { if (R.ord === 'help' && d % 4 === 0 && TW.fame(st, R.seat) < 6) TW.addFame(st, R.seat, 1, 'люди «' + R.name + '» помогают горожанам', { free: true, spread: false });
    if (R.ord === 'raid' && d % 3 === 0) TW.addFame(st, R.seat, -1, 'набеги людей «' + R.name + '»', { free: true, spread: false }); }
  // bounty hunters
  var w = TW.wanted(st), top = w[0]; if (top && top.stars >= 3 && d >= t.hunt && TW.rnd(st, d, 'hunt') < 0.12 + 0.05 * (top.stars - 3)) { t.hunt = d + 5;
    var tower = G.HQ && R && G.HQ.lv(st, 'tower') && R.seat === here, s = 'за героем идут охотники за головами: награда ' + top.b + ' зол. ' + TW.loc(top.node) + ' (' + TW.known(TW.law(st, top.node)).join(', ') + ')' + (tower ? '; дозорные штаба заметили их заранее — у героя есть время приготовиться' : '');
    TW.news(st, s + ' — пусть появятся в ближайших сценах'); TW.log(st, top.node, 'охотники за головами вышли на след героя'); if (G.SG && G.SG.ecAdd) G.SG.ecAdd(st, { s: 'Охотники за головами настигают героя (награда ' + top.b + ' зол. ' + TW.loc(top.node) + ')', in: tower ? 3 : 2, src: 'engine' }); if (ch) ch.push('⚔ за героем вышли охотники за головами'); }
};

// ---------------------------------------------------------------- fame changes prices, service, first meetings
if (G.TR) {
  var _mods = G.TR.mods; G.TR.mods = function (st) { var m = _mods.apply(this, arguments); try { var node = G.MAP.here(st), f = TW.fame(st, node); m.fame = f; m.repF *= G.clamp(1 - 0.02 * f, 0.8, 1.2); } catch (e) { if (G.DEBUG) throw e; } return m; };
  var _sell = G.TR.sellPrice; G.TR.sellPrice = function (st, id, it) { var p = _sell.apply(this, arguments); try { if (p > 1 && !(it && it.stolen)) { var f = TW.fame(st, G.MAP.here(st)); if (f) p = Math.max(1, Math.round(p * G.clamp(1 + 0.015 * f, 0.85, 1.15))); } } catch (e) { if (G.DEBUG) throw e; } return p; };
}
TW.homeOf = function (st, P) { if (!P) return ''; if (P.res) return G.FK.nodeOf(P.res); if (P.id && G.FK) return G.FK.worldNode(P.id); return ''; };
TW.askBonus = function (st, P) { var node = TW.homeOf(st, P); if (!node) return 0; var b = TW.fame(st, node) / 3, s = TW.stars(st, node); if (s >= 2) b -= (P.res && /^(honest|pious)$/.test(P.res.tr)) ? 2 : 1; return b; };
if (G.RL) {
  var _ask = G.RL.ask; G.RL.ask = function (st, P, key) { var b = 0; try { b = TW.askBonus(st, P); } catch (e) { if (G.DEBUG) throw e; } if (!b) return _ask.apply(this, arguments); var keep = G.RL.NEED; G.RL.NEED = keep - b; try { var r = _ask.apply(this, arguments); if (r && typeof r.score === 'number') r.score += b; return r; } finally { G.RL.NEED = keep; } };
}
if (G.FK) {
  var _touch = G.FK.touch; G.FK.touch = function (st, p) { var had = !!(p && st && st.minor && st.minor[p.n]); var r = _touch.apply(this, arguments); try { if (p && !had && st.minor && st.minor[p.n]) { var f = TW.fame(st, G.FK.nodeOf(p)); if (f) st.minor[p.n].rel = G.clamp(Math.round(f / 3), -2, 2); } } catch (e) { if (G.DEBUG) throw e; } return r; };
}

// ---------------------------------------------------------------- the master: [FAME], [CRIME], [LAW]
G.P.TAGS.FAME = 'FAME'; G.P.TAGS['СЛАВА'] = 'FAME'; G.P.TAGS.RENOWN = 'FAME'; G.P.TAGS.CRIME = 'CRIME'; G.P.TAGS['ПРЕСТУПЛЕНИЕ'] = 'CRIME'; G.P.TAGS.LAW = 'LAW'; G.P.TAGS['ЗАКОН'] = 'LAW'; G.P._tn = null;
TW.yes = function (s) { return /^(1|yes|да|true|видели|seen|на глазах)$/i.test(lc(s).trim()); };
TW.no = function (s) { return /^(0|no|нет|false|никто|unseen|тайно)$/i.test(lc(s).trim()); };
TW.validate = function (st, tags, out) {
  var nf = 0, nc = 0, nl = 0;
  tags.forEach(function (t) {
    var a = t.args || { _pos: [] }, pos = (a._pos || []).filter(function (x) { return !/=/.test(x); });
    if (t.tag === 'FAME') { if (++nf > 2) { out.rejected.push('FAME: не больше двух за ход'); return; }
      var raw = a.v || a.d || a.delta || a.value || a.слава || pos.filter(function (x) { return /^[+\-−]?\d+$/.test(x); })[0] || '', d = G.clamp(G.P.int(String(raw).replace('−', '-'), 0), -3, 3);
      var node = TW.node(st, a.town || a.город || a.place || a.where || ''); if (!d) { out.rejected.push('FAME: нужно число ±1…±3, например [FAME +2 why="…"]'); return; }
      if (!node || !TW.settled(node)) { out.rejected.push('FAME: слава бывает только в поселениях (город, село, обитель)'); return; }
      out.apply.push({ k: 'fame', node: node, d: d, why: clean(a.why || a.за || a.почему || a.reason || pos.filter(function (x) { return !/^[+\-−]?\d+$/.test(x); }).join(' '), 90) }); return; }
    if (t.tag === 'CRIME') { if (++nc > 2) { out.rejected.push('CRIME: не больше двух за ход'); return; }
      var k = TW.crimeKey(a.kind || a.type || a.вид || a.что || pos[0] || ''); if (!k) { out.rejected.push('CRIME: kind=<' + TW.CRIME_KEYS.join('|') + '>'); return; }
      var n2 = TW.node(st, a.town || a.город || a.where || ''); if (!n2 || !TW.lawOf(n2)) { out.rejected.push('CRIME: ' + TW.loc(n2 || G.MAP.here(st)) + ' нет закона — здесь это не преступление для стражи'); return; }
      var sv = a.seen || a.witnessed || a.видели || a.свидетели || ''; out.apply.push({ k: 'crime', kind: k, node: n2, seen: TW.yes(sv) ? true : TW.no(sv) ? false : undefined, v: clean(a.victim || a.жертва || a.who || a.what || a.кого || a.note || pos.slice(1).join(' '), 40) }); return; }
    if (t.tag === 'LAW') { if (++nl > 1) { out.rejected.push('LAW: один исход за ход'); return; }
      var op = lc(a.op || a.исход || pos[0] || '').trim(), n3 = lc(a.town || a.город || '') === 'all' ? 'all' : TW.node(st, a.town || a.город || '');
      var O = /^(pay|fine|плат|штраф)/.test(op) ? 'pay' : /^(jail|prison|тюрьм|сел|сидел|отсид|арест)/.test(op) ? 'jail' : /^(bribe|взят|подкуп)/.test(op) ? 'bribe' : /^(flee|run|скры|убеж|сбеж|ушел|ушла)/.test(op) ? 'flee' : /^(escape|побег)/.test(op) ? 'escape' : /^(pardon|clear|помил|прощ|амнист)/.test(op) ? 'pardon' : '';
      if (!O) { out.rejected.push('LAW: op=<pay|jail|bribe|flee|escape|pardon>'); return; }
      if (O !== 'pardon' && O !== 'escape' && O !== 'flee' && !(n3 && TW.law(st, n3).b)) { out.rejected.push('LAW: ' + TW.loc(n3 || G.MAP.here(st)) + ' героя не разыскивают'); return; }
      if (O === 'bribe') { var g = G.P.int(a.gold || a.зол || a.sum || pos[1] || '', 0), need = TW.bribeMin(st, n3); if (g < need) { out.rejected.push('LAW: взятка мала — за ' + TW.starStr(TW.stars(st, n3)) + ' стража берёт не меньше ' + need + ' зол.'); return; } if ((st.pc.gold || 0) < g) { out.rejected.push('LAW: у героя только ' + (st.pc.gold || 0) + ' зол.'); return; } out.apply.push({ k: 'law', op: O, node: n3, gold: g }); return; }
      if (O === 'pay' && (st.pc.gold || 0) < TW.law(st, n3).b) { out.rejected.push('LAW: штраф ' + TW.law(st, n3).b + ' зол., у героя ' + (st.pc.gold || 0) + ' — пусть договаривается иначе (тюрьма, взятка, бегство)'); return; }
      out.apply.push({ k: 'law', op: O, node: n3 || G.MAP.here(st), days: G.P.int(a.days || a.дней || a.дни || pos[1] || '', 0), why: clean(a.why || a.за || '', 80) }); }
  });
};
TW.applyOne = function (st, e, ch, rej) {
  if (e.k === 'fame') { var d = TW.addFame(st, e.node, e.d, e.why, { ch: ch }); if (!d) rej.push('FAME: ' + TW.loc(e.node) + ' за этот ход слава уже менялась достаточно'); return; }
  if (e.k === 'crime') { var r = TW.crime(st, e.kind, { node: e.node, seen: e.seen, v: e.v, ch: ch, by: 'tag' }); if (!r.ok) rej.push('CRIME: ' + r.why); return; }
  if (e.k === 'law') { var res = e.op === 'pay' ? TW.pay(st, e.node) : e.op === 'jail' ? TW.jail(st, e.node, e.days) : e.op === 'bribe' ? TW.bribe(st, e.node, e.gold) : e.op === 'flee' ? TW.flee(st, e.node) : e.op === 'pardon' ? TW.pardon(st, e.node, e.why) : null;
    if (e.op === 'escape') { TW.done(st, e.node); var rr = TW.crime(st, 'escape', { node: e.node, seen: true, ch: ch }); res = rr.ok ? { ok: true, say: 'побег — розыск растёт' } : rr; }
    if (!res) return; if (!res.ok) { rej.push('LAW: ' + res.why); return; } ch.push('⚖ ' + res.say); }
};
var _val = G.P.validate; G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { if (st && st.pc && out) TW.validate(st, tags || [], out); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _apply = G.P.apply; G.P.apply = function (st, v) {
  var was = {}; try { ((v && v.apply) || []).forEach(function (e) { if (e && e.k === 'quest+' && st && st.quests && !st.quests[e.id]) was[e.id] = 'active'; if (e && e.k === 'questdone' && st && st.quests) { var k0 = G.QI ? G.QI.key(st, e.id) : e.id; if (k0 && st.quests[k0]) was[k0] = st.quests[k0].state; } }); } catch (x) { if (G.DEBUG) throw x; }
  var ch = _apply.apply(this, arguments);
  try { if (st && st.pc) { var rej = (v && v.rejected) || [], list = (v && v.apply) || [], node = G.MAP.here(st), tagTheft = list.some(function (e) { return e && e.k === 'crime' && e.kind === 'theft'; });
    list.forEach(function (e) { if (!e) return;
      if (e.k === 'fame' || e.k === 'crime' || e.k === 'law') TW.applyOne(st, e, ch, rej);
      else if (e.k === 'questdone' && TW.settled(node)) { var qk = G.QI ? G.QI.key(st, e.id) : e.id, q = st.quests && st.quests[qk]; if (!q || was[qk] !== 'active' || q.state !== 'done') return; was[qk] = 'done'; /* v0.9.6: fame only for a quest this tag really closed */ TW.addFame(st, node, 2, 'выполнено задание' + (q && q.title ? ' «' + cut(q.title, 50) + '»' : ''), { ch: ch }); }
      else if (e.k === 'item+' && e.stolen && !tagTheft && TW.lawOf(node)) { var it = G.R.ITEMS[e.id]; TW.crime(st, 'theft', { node: node, seen: false, v: it ? cut(G.N.itemName({ id: e.id }), 30) : 'вещь', by: 'engine' }); } });
    if (list.some(function (e) { return e && e.k === 'law'; })) { if (G.RL && st.realm) G.RL.sync(st, ch); }
    TW.sync(st, ch); } } catch (x) { if (G.DEBUG) throw x; }
  return ch;
};
// a townsperson killed by the hero: the town may find out
if (G.DT) {
  var _mark = G.DT.mark; G.DT.mark = function (st, o) {
    var rec = _mark.apply(this, arguments);
    try { if (rec && st && st.pc && G.FK && st.folk) { var how = String((o && o.how) || ''), by = lc((o && o.by) || ''), hero = how === '@hero' || how === '@fight' || /геро/.test(by) || (st.pc.name && by && lc(st.pc.name).indexOf(by) >= 0);
        var p = G.FK.loose(st, rec.name) || G.FK.byName(st, rec.name), node = G.MAP.here(st);
        if (hero && p && G.FK.nodeOf(p) === node && TW.lawOf(node)) TW.crime(st, 'murder', { node: node, seen: false, v: p.n, p: how === '@fight' ? 0.08 : 0.15, by: how === '@fight' ? 'fight' : 'hero' }); } } catch (e) { if (G.DEBUG) throw e; }
    return rec;
  };
}
// the guards look for the hero before each of the player's turns
var _player = G.DM.player; G.DM.player = async function (st, text, hooks) {
  var hit = false; try { if (st && st.pc && String(text || '').trim()) hit = TW.recognize(st); } catch (e) { if (G.DEBUG) throw e; }
  var r = await _player.apply(this, arguments);
  try { if (hit && st.town && st.town.alert) { var n = st.town.alert.node; st.log.push({ t: 'sys', s: '⚠ Тебя узнала ' + (TW.lawOf(n) || { ru: 'стража' }).ru + ' — розыск ' + TW.starStr(TW.stars(st, n)) + ', награда ' + TW.law(st, n).b + ' зол.' }); } } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
var _tick = G.DM.tick; G.DM.tick = function (st) { var r = _tick.apply(this, arguments); try { if (st && st.pc) TW.sync(st); } catch (e) { if (G.DEBUG) throw e; } return r; };
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { TW.ensure(st); st.town.last = st.day || 1; } catch (e) { if (G.DEBUG) throw e; } return st; };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { var had = !!r.town; TW.ensure(r); if (!had) r.town.last = r.day || 1; } } catch (e) { if (G.DEBUG) throw e; } return r; };

// ---------------------------------------------------------------- what the master sees
TW.block = function (st) {
  var t = TW.ensure(st), node = G.MAP.here(st), L = [], law = TW.lawOf(node), x = t.law[node], s = TW.stars(st, node);
  if (TW.settled(node)) { var lv = TW.level(st, node); L.push('• Здесь — ' + NN(node) + ': слава ' + G.sgn(lv.v) + ' «' + lv.ru + '» — ' + lv.how + '.'); }
  else L.push('• ' + cap1(TW.loc(node)) + ' закона нет: ни стражи, ни суда — только сила и свидетели.');
  if (s) L.push('• РОЗЫСК здесь ' + TW.starStr(s) + ': награда ' + x.b + ' зол. — ' + TW.known(x).join(', ') + '. ' + (law.k === 'elder' ? 'Староста и мужики косятся, могут скрутить и запереть до суда.' : 'Стража ищет героя; узнать могут в любой момент — тогда движок скажет.') + ' Сдаться/заплатить/подкупить — по желанию игрока.');
  if (t.alert && t.alert.node === node && (st.turn || 0) <= t.alert.t + 1) L.push('• ⚠ СТРАЖА УЗНАЛА ГЕРОЯ — сыграй это СЕЙЧАС, в этом ответе: ' + (law ? law.ru : 'стража') + ' окружает героя и требует сдаться (награда ' + (x ? x.b : 0) + ' зол.). Не решай за игрока — дай ему выбрать, что делать. Исход отметь: [LAW op=pay] заплатил штраф (' + (x ? x.b : 0) + ' зол.), [LAW op=jail days=' + TW.jailDays(st, node) + '] сдался и отсидел, [LAW op=bribe gold=' + TW.bribeMin(st, node) + '] подкупил (не меньше), [LAW op=flee] скрылся; бой со стражей — [COMBAT …] и [CRIME kind=resist].');
  var other = Object.keys(t.f).filter(function (k) { return k !== node && t.f[k]; }).sort(function (a, b) { return Math.abs(t.f[b]) - Math.abs(t.f[a]); }).slice(0, 5);
  if (other.length) L.push('• Слава в других местах: ' + other.map(function (k) { return NN(k) + ' ' + G.sgn(t.f[k]) + ' (' + lc(TW.level(st, k).ru) + ')'; }).join('; ') + '.');
  var wo = TW.wanted(st).filter(function (w) { return w.node !== node; }).slice(0, 4); if (wo.length) L.push('• Розыск в других местах: ' + wo.map(function (w) { return NN(w.node) + ' ' + TW.starStr(w.stars) + ' (' + w.b + ' зол.)'; }).join('; ') + '.');
  var fresh = t.news.filter(function (n) { return (st.turn || 0) - n.t <= 1; }).map(function (n) { return n.s; }); if (fresh.length) L.push('• СВЕЖЕЕ (вплети, если уместно): ' + fresh.join('; ') + '.');
  if (L.length === 1 && TW.settled(node) && !TW.fame(st, node) && !Object.keys(t.f).length) return '';
  return G.PR.cut('СЛАВА И ЗАКОН (истина движка; как к герою относятся в этом месте и кто его ищет):\n' + L.join('\n'), 1500);
};
TW.lite = function (st) { var node = G.MAP.here(st), s = TW.stars(st, node), t = TW.ensure(st), out = []; if (TW.settled(node) && TW.fame(st, node)) out.push('СЛАВА здесь ' + G.sgn(TW.fame(st, node)) + ' (' + TW.level(st, node).ru + ')'); if (s) out.push('РОЗЫСК ' + TW.starStr(s) + ' ' + t.law[node].b + ' зол.'); if (t.alert && t.alert.node === node) out.push('⚠ СТРАЖА УЗНАЛА ГЕРОЯ — сыграй арест, исход [LAW op=pay|jail|bribe|flee]'); return out.length ? cut(out.join('. ') + '.', 240) : ''; };
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = TW.block(st); if (b) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
G.PR.LITE_EXTRA = (G.PR.LITE_EXTRA || []).concat([function (st) { var b = TW.lite(st); return b ? TW.LITE + '\n' + b : ''; }]);
TW.DOC = [
'',
'## СЛАВА В ГОРОДАХ, ПРЕСТУПЛЕНИЯ И ЗАКОН',
'- Движок ведёт славу героя в каждом поселении (−10…+10) — блок «СЛАВА И ЗАКОН». Встречай героя по ней: в любимом городе угощают и верят на слово, во враждебном — закрывают двери и зовут стражу. Слухи о больших делах сами доходят до соседних мест.',
'- Заметное публичное дело (спас, опозорился, помог, обидел людей на глазах) — [FAME +N why="…"] или [FAME -N why="…"], N от 1 до 3; town=<место>, если не здесь. Не каждый ход и не за мелочи.',
'- Преступление героя — только то, что он сделал в этой сцене: [CRIME kind=<theft|fraud|trespass|smuggling|brawl|assault|extortion|heresy|arson|resist|escape|murder|guard> seen=<yes|no> victim="Имя или что">. Видели — розыск сразу; нет — может всплыть позже. Награду и розыск считает движок, сам не назначай.',
'- Арест играй, только когда в блоке есть «⚠ СТРАЖА УЗНАЛА ГЕРОЯ» или героя поймали с поличным. Выбор за игроком; исход — [LAW op=pay] / [LAW op=jail days=N] / [LAW op=bribe gold=N] / [LAW op=flee] / [LAW op=escape] (побег) / [LAW op=pardon why="…"] (помилование властью).',
'- В глуши и руинах закона нет. Охотники за головами из блока «СВЕЖЕЕ» должны появиться в ближайших сценах.'
].join('\n');
TW.LITE = 'СЛАВА/ЗАКОН: [FAME ±N why=".."] / [CRIME kind=.. seen=yes|no] / [LAW op=pay|jail|bribe|flee|pardon].';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + TW.DOC;
if (G.CX && G.CX.RULES) {
  G.CX.RULES.push(['fame', 'Слава в городах', ['У каждого города, села и обители своя память о герое — от «Врага города» до «Героя города». Добрые дела, выполненные задания, громкие победы поднимают славу, преступления и дурные поступки — роняют; за один ход в одном месте слава меняется не больше чем на 4.', 'Слухи идут по дорогам: о большом деле узнают соседи (через столько дней, сколько до них пути, и вполовину слабее), о великом — столица. Если долго ничего не делать, обычная слава понемногу забывается.', 'От славы зависят цены у торговцев, то, как с тобой заговорят при первой встрече, и согласятся ли люди служить твоему двору. Всё видно на экране «🏙 Города» и под названием места.']]);
  G.CX.RULES.push(['law', 'Закон и розыск', ['Закон держат староста в селе, братия в обители и стража в городе; в глуши закона нет. Преступление на глазах — сразу розыск и награда за голову; тайное может всплыть позже. Украденная вещь — тоже кража.', 'Звёзды розыска растут с наградой. Чем их больше, тем чаще тебя узнают на улицах (грим и капюшон помогают), а при трёх и больше по следу идут охотники за головами. Мелкие проступки забываются через двадцать дней; убийство — никогда.', 'Развязки: заплатить штраф на месте, сдаться и отсидеть (дни пройдут, часть золота изымут, слава немного упадёт), дать взятку, сбежать (розыск останется) или заслужить помилование. Всё это можно сделать словами в игре или на экране «🏙 Города» → «Закон».']]);
}
})();
