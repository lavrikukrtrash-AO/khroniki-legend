// a8zzzzzzzzzzzzzzzzzzzzzzzzzzzzy_growth: v0.9.13 the court's lands grow («Власть и двор» → «Земли»).
//  - Ruins are rebuilt and the wilds settled into a hamlet (the player names it: «Злотоград», «Огнеславль»…); a hamlet grows into
//    a village, a village into a town (needs a palisade), a town into a city (needs stone walls and a market). Each step costs the
//    treasury's gold and days of work and needs people at the court, order in the land and buildings already standing.
//  - Buildings in a land (slots by its size): palisade, watchtower, mill, chapel, market, forge, outpost, inn, stone walls. They add
//    defence, hold against raids, taxes, order, fewer riots, new people, fame — and a forge reworks the hero's gear for free.
//  - A way of life for each land (уклад): fields, trade, crafts, stronghold, piety — one more bonus, changed at most every 10 days.
//  - One work at a time in a land; it ends on its day in the court's day; a lost land loses the work, but walls and houses stay with
//    the place (whoever takes it back finds them). A grown place really is what it became: the map, the place sheet, the town's
//    people, fame and law and the master all see a town where a village stood (G.MAP.NODES is set from the save by LD.world).
(function () {
var LD = G.LD, RL = G.RL, FW = G.FW, TW = G.TW; if (!LD || !RL || !TW) return;
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); };
var NN = function (k) { return (G.MAP.NODES[k] || {}).name || k; };
var pl = function (n, a, b, c) { return n + ' ' + G.plural(n, a, b, c); };
var jn = function (st, s) { if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: s }); };

// ---------------------------------------------------------------- what places can become
LD.RANK = { wilds: 0, ruins: 0, hamlet: 1, village: 2, monastery: 2, town: 3, city: 4 };
LD.SLOTS = { wilds: 0, ruins: 0, hamlet: 2, village: 3, monastery: 4, town: 5, city: 7 };
LD.GROW = {
  ruins: { to: 'hamlet', ru: 'Отстроить из руин', cost: 60, days: 6, men: 6, ord: 0, nb: 0, found: 1 },
  wilds: { to: 'hamlet', ru: 'Основать поселение', cost: 40, days: 5, men: 5, ord: 0, nb: 0, found: 1 },
  hamlet: { to: 'village', ru: 'Поднять до села', cost: 50, days: 5, men: 6, ord: 5, nb: 1 },
  village: { to: 'town', ru: 'Поднять до городка', cost: 120, days: 8, men: 12, ord: 6, nb: 2, req: ['palisade'] },
  town: { to: 'city', ru: 'Поднять до города', cost: 300, days: 14, men: 25, ord: 7, nb: 4, req: ['walls', 'market'] }
};
// buildings: fx = what they add (def, hold, tax, ord, riot (% less), rec, raid); fxT = in a town or a city instead
LD.BLD = {
  palisade: { ru: 'Частокол', ic: '🪵', cost: 15, days: 2, rank: 1, fx: { def: 3, hold: 2 }, say: 'оборона +3, удержать от набегов +2' },
  watch: { ru: 'Сторожевая вышка', ic: '🗼', cost: 20, days: 2, rank: 1, fx: { def: 2, hold: 1, raid: 2 }, say: 'оборона +2; набег видят заранее — его сила −2' },
  mill: { ru: 'Мельница и амбары', ic: '🌾', cost: 25, days: 3, rank: 1, fx: { tax: 1, ord: 1 }, say: 'налог +1; сытые люди спокойнее — порядок растёт на 1 выше' },
  shrine: { ru: 'Часовня', ic: '🕯', cost: 25, days: 3, rank: 1, fx: { ord: 1, riot: 15 }, say: 'порядок растёт на 1 выше; мятеж реже' },
  market: { ru: 'Торг', ic: '⚖', cost: 30, days: 3, rank: 2, fx: { tax: 1 }, fxT: { tax: 2 }, say: 'налог +1 (в городке и городе +2)' },
  smithy: { ru: 'Кузня', ic: '⚒', cost: 30, days: 3, rank: 2, fx: { tax: 1 }, say: 'налог +1; здесь даром перекуют и перекрасят снаряжение героя' },
  barracks: { ru: 'Застава', ic: '⚔', cost: 35, days: 3, rank: 2, fx: { hold: 4, rec: 1 }, say: 'удержать от набегов +4; новые люди приходят чаще' },
  inn: { ru: 'Постоялый двор', ic: '🍺', cost: 35, days: 3, rank: 2, fx: { tax: 1 }, fxT: { tax: 2 }, fame: 1, say: 'налог +1 (в городке и городе +2); путники разносят славу героя' },
  walls: { ru: 'Каменные стены', ic: '🏰', cost: 80, days: 6, rank: 3, req: 'palisade', up: 'palisade', fx: { def: 10, hold: 6 }, say: 'встают на месте частокола: оборона +10, удержать +6' }
};
LD.BLD_ORDER = Object.keys(LD.BLD);
LD.WAYS = {
  farm: { ru: 'Пашни и выпасы', fx: { ord: 1, rec: 1 }, say: 'сытые люди: порядок растёт на 1 выше, новые люди чаще' },
  trade: { ru: 'Торговля', fx: { tax: 1 }, fxT: { tax: 2 }, say: 'налог +1 (в городке и городе +2)' },
  craft: { ru: 'Ремесло', fx: {}, say: 'свои мастера: стройки на четверть дешевле и на день быстрее' },
  guard: { ru: 'Оплот', fx: { def: 4, hold: 3 }, say: 'оборона +4, удержать от набегов +3' },
  faith: { ru: 'Благочестие', fx: { ord: 1, riot: 20 }, say: 'порядок растёт на 1 выше, мятеж намного реже' }
};
LD.WAY_ORDER = Object.keys(LD.WAYS);
// the name a rebuilt ruin or a new settlement gets unless the player gives another
LD.NEWNAME = { zlotograd: 'Злотоград', ogneslav: 'Огнеславль', barrows: 'Вороново', mire: 'Марьино', frontier: 'Двузнаменск' };
LD.MOOD = { hamlet: 'молодое поселение под знаменем двора героя: свежие срубы, дым над крышами, стук топоров', village: 'растущее село под рукой двора героя: новые дворы, пашни, ярмарочный шум',
  town: 'молодой городок под рукой двора героя: торг, ремесленные слободы, стража у ворот', city: 'большой город под рукой двора героя: стены, площади, купеческие обозы и толпы' };

// ---------------------------------------------------------------- Russian forms of a new name
LD.genOf = function (nm) { var w = lc(nm).split(/[\s-]+/)[0] || ''; if (/[ая]$/.test(w)) return 'f'; if (/[ыи]$/.test(w)) return 'p'; if (/[ое]$/.test(w)) return 'n'; if (/[^аеёиоуыэюяьй]ль$/.test(w)) return 'm'; if (/ь$/.test(w)) return 'f'; return 'm'; };
LD.accOf = function (nm) { if (LD.genOf(nm) !== 'f') return nm; return nm.split(' ').map(function (w) { return w.replace(/ая$/, 'ую').replace(/яя$/, 'юю').replace(/([^аеёиоуыэюя])а$/, '$1у').replace(/([^аеёиоуыэюя])я$/, '$1ю'); }).join(' '); };
LD.casesOf = function (nm) {
  var q = ['«' + nm + '»', 'в «' + nm + '»']; if (/\s/.test(nm)) return q; var g = LD.genOf(nm), w = nm;
  if (g === 'm') { if (/й$/.test(w)) return [w.slice(0, -1) + 'я', 'в ' + w.slice(0, -1) + 'е']; if (/ь$/.test(w)) return [w.slice(0, -1) + 'я', 'в ' + w.slice(0, -1) + 'е']; return [w + 'а', 'в ' + w + 'е']; }
  if (g === 'f') { if (/ия$/.test(w)) return [w.slice(0, -1) + 'и', 'в ' + w.slice(0, -1) + 'и']; if (/ь$/.test(w)) return [w.slice(0, -1) + 'и', 'в ' + w.slice(0, -1) + 'и'];
    if (/[гкхжшчщ]а$/.test(w) || /я$/.test(w)) return [w.slice(0, -1) + 'и', 'в ' + w.slice(0, -1) + 'е']; return [w.slice(0, -1) + 'ы', 'в ' + w.slice(0, -1) + 'е']; }
  if (g === 'n') { if (/ие$/.test(w)) return [w.slice(0, -1) + 'я', 'в ' + w.slice(0, -1) + 'и']; if (/ье$/.test(w)) return [w.slice(0, -1) + 'я', 'в ' + w]; if (/е$/.test(w)) return [w.slice(0, -1) + 'я', 'в ' + w]; return [w.slice(0, -1) + 'а', 'в ' + w.slice(0, -1) + 'е']; }
  return q;
};
LD.nameOk = function (st, k, s) {
  var nm = clean(s, 24).replace(/[^A-Za-zА-Яа-яЁё' -]/g, '').replace(/\s+/g, ' ').replace(/^[ '-]+|[ '-]+$/g, '');
  if (nm.length < 3) return { ok: false, why: 'имя места — от 3 букв' };
  nm = nm.charAt(0).toUpperCase() + nm.slice(1);
  var clash = Object.keys(G.MAP.NODES).some(function (o) { return o !== k && (lc(G.MAP.NODES[o].name) === lc(nm) || lc(W0[o] ? W0[o].name : '') === lc(nm)); });
  if (clash) return { ok: false, why: 'такое место на карте уже есть' };
  return { ok: true, nm: nm };
};

// ---------------------------------------------------------------- the world as the save has made it
var W0 = {};
Object.keys(G.MAP.NODES).forEach(function (k) { var N = G.MAP.NODES[k]; W0[k] = { type: N.type, name: N.name, words: (N.words || []).slice(), danger: N.danger, mood: N.mood, cases: TW.CASES && TW.CASES[k] ? TW.CASES[k].slice() : null, gen: LD.GEN[k], acc: LD.ACC[k] }; });
LD.W0 = W0;
LD.baseType = function (k) { return W0[k] ? W0[k].type : LD.T(k); };
LD.baseName = function (k) { return W0[k] ? W0[k].name : NN(k); };
var applied = null;
LD.world = function (st) {
  var D = st && st.lands && st.lands.dev && typeof st.lands.dev === 'object' ? st.lands.dev : {}, ks = Object.keys(D).filter(function (k) { return W0[k] && D[k] && (D[k].ty || D[k].nm); }).sort();
  var sig = ks.map(function (k) { return k + ':' + (D[k].ty || '') + ':' + (D[k].nm || ''); }).join('|'); if (sig === applied) return; applied = sig;
  Object.keys(W0).forEach(function (k) { var N = G.MAP.NODES[k], B = W0[k]; N.type = B.type; N.name = B.name; N.words = B.words.slice(); N.danger = B.danger; N.mood = B.mood;
    if (TW.CASES) { if (B.cases) TW.CASES[k] = B.cases.slice(); else delete TW.CASES[k]; } if (B.gen) LD.GEN[k] = B.gen; else delete LD.GEN[k]; if (B.acc) LD.ACC[k] = B.acc; else delete LD.ACC[k]; });
  ks.forEach(function (k) {
    var N = G.MAP.NODES[k], B = W0[k], x = D[k];
    if (x.ty && x.ty !== B.type) { N.type = x.ty; N.danger = Math.max(1, (B.danger || 1) - Math.max(0, LD.RANK[x.ty] - LD.RANK[B.type])); N.mood = LD.MOOD[x.ty] + (LD.RANK[B.type] === 0 ? '; на окраинах ещё видно, чем это место было прежде (' + B.name + ')' : ''); }
    if (x.nm && x.nm !== B.name) { N.name = x.nm; var stem = lc(x.nm).replace(/[аеёиоуыэюяьй]+$/, ''); if (stem.length >= 3) N.words = B.words.concat([new RegExp(stem.replace(/[^a-zа-я' -]/g, ''))]);
      if (TW.CASES) TW.CASES[k] = LD.casesOf(x.nm); LD.GEN[k] = LD.genOf(x.nm); var a = LD.accOf(x.nm); if (a !== x.nm) LD.ACC[k] = a; else delete LD.ACC[k]; }
  });
};

// ---------------------------------------------------------------- state: st.lands.dev = { node: { ty, nm, f, b: {id: 1}, pj: {id, end, paid, nm}, way, wd } }
var chain = function (from, to) { var t = from; for (var i = 0; i < 6 && t !== to; i++) { if (!LD.GROW[t]) return false; t = LD.GROW[t].to; } return t === to; };
LD.devFix = function (L) {
  if (!L.dev || typeof L.dev !== 'object' || Array.isArray(L.dev)) L.dev = {};
  Object.keys(L.dev).forEach(function (k) {
    var x = L.dev[k]; if (!W0[k] || !x || typeof x !== 'object' || Array.isArray(x)) { delete L.dev[k]; return; }
    if (x.ty !== undefined && (typeof x.ty !== 'string' || !own(LD.RANK, x.ty) || x.ty === W0[k].type || !chain(W0[k].type, x.ty))) delete x.ty;
    if (x.nm !== undefined) { var nm = clean(x.nm, 24).replace(/[^A-Za-zА-Яа-яЁё' -]/g, '').trim(); if (nm.length < 3 || nm === W0[k].name) delete x.nm; else x.nm = nm; }
    x.f = x.f ? 1 : 0; if (!x.f) delete x.f;
    if (!x.b || typeof x.b !== 'object' || Array.isArray(x.b)) x.b = {}; Object.keys(x.b).forEach(function (b) { if (!own(LD.BLD, b) || !x.b[b]) delete x.b[b]; else x.b[b] = 1; }); if (x.b.walls) delete x.b.palisade;
    if (x.pj && (typeof x.pj !== 'object' || !(x.pj.id === 'grow' || (/^b:/.test(x.pj.id) && own(LD.BLD, x.pj.id.slice(2)))))) x.pj = null;
    if (x.pj) { x.pj.end = Math.max(1, Math.floor(+x.pj.end || 1)); x.pj.paid = Math.max(0, Math.floor(+x.pj.paid || 0)); x.pj.nm = x.pj.nm ? clean(x.pj.nm, 24) : ''; if (!x.pj.nm) delete x.pj.nm; } else delete x.pj;
    if (x.way !== undefined && !own(LD.WAYS, x.way)) delete x.way; x.wd = Math.max(0, Math.floor(+x.wd || 0)); if (!x.wd) delete x.wd;
    if (!x.ty && !x.nm && !Object.keys(x.b).length && !x.pj && !x.way) delete L.dev[k];
  });
  return L.dev;
};
var _ens = LD.ensure; LD.ensure = function (st) { var L = _ens.apply(this, arguments); if (L) { LD.devFix(L); LD.world(st); } return L; };
LD.dev = function (st, k, make) { var L = LD.ensure(st); if (!L || !W0[k]) return null; if (!L.dev[k] && make) L.dev[k] = { b: {} }; return L.dev[k] || null; };
LD.built = function (st, k, b) { var x = LD.dev(st, k); return !!(x && x.b[b]); };
LD.blist = function (st, k) { var x = LD.dev(st, k); return x ? LD.BLD_ORDER.filter(function (b) { return x.b[b]; }) : []; };
LD.slots = function (st, k) { return LD.SLOTS[LD.T(k)] || 0; };
LD.used = function (st, k) { var x = LD.dev(st, k); if (!x) return 0; var n = LD.blist(st, k).length, p = x.pj && /^b:/.test(x.pj.id) ? x.pj.id.slice(2) : ''; if (p && !x.b[p] && !(LD.BLD[p].up && x.b[LD.BLD[p].up])) n++; return n; };
LD.way = function (st, k) { var x = LD.dev(st, k); return x && x.way ? x.way : ''; };
LD.founded = function (st, k) { var x = LD.dev(st, k); return !!(x && x.f); };

// ---------------------------------------------------------------- what a place's buildings and way add
LD.fx = function (st, k, key) {
  var x = st && st.lands && st.lands.dev ? st.lands.dev[k] : null; if (!x) return 0; var big = LD.RANK[LD.T(k)] >= 3 && LD.T(k) !== 'monastery', s = 0;
  var add = function (D) { var f = big && D.fxT && own(D.fxT, key) ? D.fxT : D.fx; if (f && f[key]) s += f[key]; };
  Object.keys(x.b || {}).forEach(function (b) { if (x.b[b] && LD.BLD[b]) add(LD.BLD[b]); });
  if (x.way && LD.WAYS[x.way]) add(LD.WAYS[x.way]);
  return s;
};
LD.price = function (st, k, c) { if (LD.way(st, k) === 'craft') c = Math.ceil(c * 0.75); var q = RL.holder(st, 'own.quartermaster'); if (q) c = Math.ceil(c * (1 - 0.05 * (1 + q.comp))); return c; };
LD.time = function (st, k, t) { var gv = RL.holder(st, 'land.' + k + '.gov'); if (gv && gv.comp >= 2) t--; if (LD.way(st, k) === 'craft') t--; return Math.max(1, t); };

// ---------------------------------------------------------------- can it be done
LD.pjRu = function (st, k) { var x = LD.dev(st, k); if (!x || !x.pj) return ''; if (x.pj.id === 'grow') { var g = LD.GROW[LD.T(k)]; return g ? g.ru.toLowerCase() : 'рост'; } var B = LD.BLD[x.pj.id.slice(2)]; return B ? B.ru.toLowerCase() : 'стройка'; };
var busy = function (st, k) { var x = LD.dev(st, k); return x && x.pj ? 'уже идёт работа: ' + LD.pjRu(st, k) + ' (до дня ' + x.pj.end + ')' : ''; };
LD.canGrow = function (st, k) {
  var R = RL.get(st); if (!R) return { ok: false, why: 'сначала основай своё дело' }; if (!LD.has(st, k)) return { ok: false, why: NN(k) + ' — не твоя земля' };
  var t = LD.T(k), g = LD.GROW[t]; if (!g) return { ok: false, why: t === 'city' ? 'это уже большой город — расти дальше некуда' : t === 'monastery' ? 'обитель не растёт в город — в ней можно только строить' : 'расти некуда', top: 1 };
  var o = { cost: LD.price(st, k, g.cost), days: LD.time(st, k, g.days), to: g.to, g: g }; var b = busy(st, k); if (b) return Object.assign(o, { ok: false, why: b });
  var x = LD.get(st, k), n = LD.blist(st, k).length;
  if (g.ord && x.ord < g.ord) return Object.assign(o, { ok: false, why: 'нужен порядок ' + g.ord + ' (сейчас ' + x.ord + ') — люди не пойдут строить в смуту' });
  if (n < g.nb) return Object.assign(o, { ok: false, why: 'сначала построй здесь ещё ' + pl(g.nb - n, 'постройку', 'постройки', 'построек') + ' (нужно ' + g.nb + ')' });
  var miss = (g.req || []).filter(function (r) { return !LD.built(st, k, r); }); if (miss.length) return Object.assign(o, { ok: false, why: 'сначала нужно: ' + miss.map(function (r) { return LD.BLD[r].ru.toLowerCase(); }).join(', ') });
  if (R.members < g.men) return Object.assign(o, { ok: false, why: 'нужно ' + g.men + ' человек при дворе (сейчас ' + R.members + ')' });
  if (R.gold < o.cost) return Object.assign(o, { ok: false, why: 'в казне ' + R.gold + ' зол., нужно ' + o.cost });
  return Object.assign(o, { ok: true });
};
LD.canBuild = function (st, k, b) {
  var R = RL.get(st); if (!R) return { ok: false, why: 'сначала основай своё дело' }; if (!LD.has(st, k)) return { ok: false, why: NN(k) + ' — не твоя земля' };
  var B = LD.BLD[b]; if (!B) return { ok: false, why: 'нет такой постройки' }; var t = LD.T(k), rk = LD.RANK[t], o = { cost: LD.price(st, k, B.cost), days: LD.time(st, k, B.days) };
  if (LD.built(st, k, b)) return Object.assign(o, { ok: false, why: 'уже построено', done: 1 });
  if (b === 'palisade' && LD.built(st, k, 'walls')) return Object.assign(o, { ok: false, why: 'здесь уже каменные стены', done: 1 });
  if (!rk) return Object.assign(o, { ok: false, why: t === 'ruins' ? 'среди руин строить не для кого — сначала отстрой поселение' : 'в глуши строить не для кого — сначала основай поселение' });
  if (rk < B.rank && !(b === 'walls' && t === 'monastery')) return Object.assign(o, { ok: false, why: 'только в ' + (B.rank >= 3 ? 'городке и городе' : 'селе и больше') });
  var b0 = busy(st, k); if (b0) return Object.assign(o, { ok: false, why: b0 });
  if (B.req && !LD.built(st, k, B.req)) return Object.assign(o, { ok: false, why: 'сначала нужно: ' + LD.BLD[B.req].ru.toLowerCase() });
  if (!B.up && LD.used(st, k) >= LD.slots(st, k)) return Object.assign(o, { ok: false, why: 'места нет: ' + LD.used(st, k) + ' из ' + LD.slots(st, k) + ' — подними поселение, чтобы строить больше' });
  if (R.gold < o.cost) return Object.assign(o, { ok: false, why: 'в казне ' + R.gold + ' зол., нужно ' + o.cost });
  return Object.assign(o, { ok: true });
};

// ---------------------------------------------------------------- acts
var dn = function (n) { return pl(n, 'день', 'дня', 'дней'); };
LD.grow = function (st, k, o) {
  o = o || {}; var c = LD.canGrow(st, k); if (!c.ok) return c; var g = c.g, nm = '';
  if (g.found) { var v = LD.nameOk(st, k, o.name || LD.NEWNAME[k] || LD.baseName(k)); if (!v.ok) return v; nm = v.nm; }
  var R = RL.get(st), x = LD.dev(st, k, true), ch = [], day = st.day || 1; R.gold -= c.cost; x.pj = { id: 'grow', end: day + c.days, paid: c.cost }; if (nm) x.pj.nm = nm;
  var what = g.found ? (LD.T(k) === 'ruins' ? 'отстраивают ' + LD.acc(k) : 'ставят поселение') + (nm ? ' «' + nm + '»' : '') : 'расширяют ' + LD.acc(k) + ' ' + g.ru.toLowerCase().replace(/^поднять /, '');
  RL.log(st, NN(k) + ': ' + (g.found ? 'заложено поселение' + (nm ? ' «' + nm + '»' : '') : 'начали ' + g.ru.toLowerCase().replace(/^поднять до/, 'расширять до')) + ' (' + c.cost + ' зол., ' + dn(c.days) + ')', ch);
  LD.note(st, 'Люди «' + R.name + '» ' + what + ': работа на ' + dn(c.days) + ' (до дня ' + x.pj.end + '). Если герой там — покажи стройку: подводы, срубы, шум.');
  return { ok: true, ch: ch, say: 'работа началась, готово к дню ' + x.pj.end };
};
LD.build = function (st, k, b) {
  var c = LD.canBuild(st, k, b); if (!c.ok) return c; var R = RL.get(st), x = LD.dev(st, k, true), B = LD.BLD[b], ch = [], day = st.day || 1;
  R.gold -= c.cost; x.pj = { id: 'b:' + b, end: day + c.days, paid: c.cost };
  RL.log(st, NN(k) + ': заложено — ' + B.ru.toLowerCase() + ' (' + c.cost + ' зол., ' + dn(c.days) + ')', ch);
  LD.note(st, 'В земле двора «' + R.name + '» (' + NN(k) + ') заложили: ' + B.ru.toLowerCase() + ' — готово через ' + dn(c.days) + '.');
  return { ok: true, ch: ch, say: B.ru + ': стройка началась, готово к дню ' + x.pj.end };
};
LD.stop = function (st, k) {
  var x = LD.dev(st, k), R = RL.get(st); if (!x || !x.pj) return { ok: false, why: 'работы нет' }; var back = R ? Math.floor(x.pj.paid / 2) : 0, w = LD.pjRu(st, k), ch = [];
  if (R) R.gold += back; delete x.pj; RL.log(st, NN(k) + ': работа остановлена — ' + w + ' (вернулось ' + back + ' зол.)', ch); return { ok: true, ch: ch, say: 'работа остановлена, в казну вернулось ' + back + ' зол.' };
};
LD.finish = function (st, k, ch) {
  var x = LD.dev(st, k), R = RL.get(st); if (!x || !x.pj || !R) return; var pj = x.pj, was = NN(k), wasT = LD.T(k); delete x.pj;
  if (pj.id === 'grow') {
    var g = LD.GROW[wasT]; if (!g) return; x.ty = g.to; if (g.found) { x.f = 1; if (pj.nm && pj.nm !== LD.baseName(k)) x.nm = pj.nm; }
    applied = null; LD.world(st); var L = LD.get(st, k); if (L) L.ord = Math.max(L.ord, 5);
    var now = NN(k), tr = G.MAP.TYPE_RU[x.ty];
    R.infl = Math.min(100, R.infl + (x.ty === 'city' ? 5 : x.ty === 'town' ? 3 : 2));
    var s = g.found ? (wasT === 'ruins' ? was + ' отстроены' : 'в месте «' + was + '» поставили поселение') + ': теперь здесь ' + tr + ' «' + now + '»' : now + ' ' + LD.g4(k, 'вырос', 'выросла', 'выросло', 'выросли') + ': теперь это ' + tr;
    RL.log(st, s, ch); RL.news(st, s); jn(st, 'Земля героя растёт: ' + s + '.');
    if (TW.settled(k)) TW.addFame(st, k, 1, 'герой поднял ' + LD.acc(k), { free: true, ch: ch, spread: false });
    LD.note(st, 'Земля двора выросла: ' + s + (g.found ? ' (бывш. «' + was + '»). Теперь это живое место: люди, дворы, свои заботы.' : '. Больше людей, больше дел и забот.') + ' Если герой там — покажи перемену.');
  } else {
    var b = pj.id.slice(2), B = LD.BLD[b]; if (!B) return; x.b[b] = 1; if (B.up) delete x.b[B.up];
    RL.log(st, NN(k) + ': построено — ' + B.ru.toLowerCase(), ch); jn(st, 'Земля героя: ' + NN(k) + ' — построено: ' + B.ru.toLowerCase() + '.');
    LD.note(st, 'В земле двора (' + NN(k) + ') достроили: ' + B.ru.toLowerCase() + '.');
  }
  LD.track(st, ch);
};
LD.setWay = function (st, k, w) {
  var R = RL.get(st); if (!R || !LD.has(st, k)) return { ok: false, why: 'это не твоя земля' }; if (!own(LD.WAYS, w)) return { ok: false, why: 'нет такого уклада' };
  var x = LD.dev(st, k, true), day = st.day || 1, first = !x.way; if (x.way === w) return { ok: false, why: 'уже так живут' };
  if (!first && x.wd && day - x.wd < 10) return { ok: false, why: 'люди только привыкли — сменить уклад можно через ' + dn(10 - (day - x.wd)) };
  var cost = first ? 0 : 10; if (R.gold < cost) return { ok: false, why: 'перемена уклада стоит ' + cost + ' зол. (в казне ' + R.gold + ')' };
  R.gold -= cost; x.way = w; x.wd = day; var ch = []; RL.log(st, NN(k) + ': уклад — ' + LD.WAYS[w].ru.toLowerCase() + (cost ? ' (' + cost + ' зол.)' : ''), ch);
  return { ok: true, ch: ch, say: 'уклад: ' + LD.WAYS[w].ru.toLowerCase() };
};
LD.rename = function (st, k, s) {
  if (!LD.has(st, k)) return { ok: false, why: 'это не твоя земля' }; if (!LD.founded(st, k)) return { ok: false, why: 'назвать по-своему можно только место, которое поставил или отстроил твой двор' };
  var v = LD.nameOk(st, k, s); if (!v.ok) return v; var was = NN(k); if (v.nm === was) return { ok: false, why: 'это и есть его имя' };
  var x = LD.dev(st, k, true), ch = []; if (v.nm === LD.baseName(k)) delete x.nm; else x.nm = v.nm; applied = null; LD.world(st);
  RL.log(st, was + ' теперь зовётся «' + v.nm + '»', ch); jn(st, 'Земля героя: ' + was + ' теперь зовётся «' + v.nm + '».'); LD.note(st, 'Герой дал своей земле новое имя: «' + was + '» теперь зовётся «' + v.nm + '». Люди называют его так.');
  return { ok: true, ch: ch, say: 'теперь это «' + v.nm + '»' };
};
// a forge in one of the court's lands where the hero stands
LD.smithHere = function (st) { var k = G.MAP.here(st); return !!(k && LD.has(st, k) && LD.built(st, k, 'smithy')); };

// ---------------------------------------------------------------- the days, losses, the court
var _dp = LD.dayPass; LD.dayPass = function (st, d, ch) {
  try { var L = LD.ensure(st), R = RL.get(st); if (L && R) Object.keys(L.own).forEach(function (k) { var x = L.dev[k]; if (x && x.pj && d >= x.pj.end) LD.finish(st, k, ch);
    var y = L.dev[k], o = L.own[k]; if (y && y.b && y.b.inn && o && o.ord >= 5 && d % 6 === 0 && TW.settled(k)) TW.addFame(st, k, 1, 'путники с постоялого двора славят героя', { free: true, spread: false }); }); } catch (e) { if (G.DEBUG) throw e; }
  return _dp.apply(this, arguments);
};
var _lose = LD.lose; LD.lose = function (st, k, o, ch) { try { var x = LD.has(st, k) && LD.dev(st, k); if (x && x.pj) { RL.log(st, NN(k) + ': работа брошена — ' + LD.pjRu(st, k)); delete x.pj; } } catch (e) { if (G.DEBUG) throw e; } return _lose.apply(this, arguments); };

// ---------------------------------------------------------------- the master
var _line = LD.line; LD.line = function (st, k) {
  var s = _line.apply(this, arguments); try { var x = LD.dev(st, k); if (!x) return s; var add = [];
    if (x.nm || x.ty) add.push('прежде — ' + (x.nm ? LD.baseName(k) + ' (' + G.MAP.TYPE_RU[LD.baseType(k)] + ')' : G.MAP.TYPE_RU[LD.baseType(k)]));
    var bl = LD.blist(st, k); if (bl.length) add.push('постройки: ' + bl.map(function (b) { return LD.BLD[b].ru.toLowerCase(); }).join(', '));
    if (x.way) add.push('уклад: ' + LD.WAYS[x.way].ru.toLowerCase()); if (x.pj) add.push('идёт работа: ' + LD.pjRu(st, k) + ' (до дня ' + x.pj.end + ')');
    if (add.length) s = s.replace(/\)$/, '; ' + add.join('; ') + ')'); } catch (e) { if (G.DEBUG) throw e; } return s;
};
var _ctx = G.PR.context; G.PR.context = function (st) { try { if (st && st.pc) LD.ensure(st); } catch (e) { if (G.DEBUG) throw e; } return _ctx.apply(this, arguments); };
LD.DOC2 = 'Земли растут: игрок строит в них (частокол, вышка, мельница, часовня, торг, кузня, застава, постоялый двор, каменные стены), отстраивает руины, ставит поселения в глуши и поднимает хутор до села, село до городка, городок до города — экран «Земли». Это делает только игрок; движок сообщит, когда стройка закончится. Описывай перемены, когда герой там: новые дворы, стены, торг, люди.';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + LD.DOC2;
})();
