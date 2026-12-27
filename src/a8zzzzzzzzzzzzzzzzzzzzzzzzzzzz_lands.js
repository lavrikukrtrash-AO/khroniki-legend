// a8zzzzzzzzzzzzzzzzzzzzzzzzzzzz_lands: v0.9.12 the hero's lands — places on the map proclaimed or conquered by the court («Двор»).
//  - Every place has a holder: the crown (the royal court) or a faction of the world, or nobody (free settlements, the wilds, ruins).
//    A faction that is gone holds nothing; a broken one cannot defend what it holds; a bowed one serves the hero.
//  - «Провозгласить своей» (claim): peaceful, on the spot, for the court's gold and with enough people to hold the place — where
//    nobody holds it, its holder is broken or serves the hero, or the town calls the hero its own (fame 8+) and the court has
//    influence 30+ (then the old holder goes to war). The king's capital is never claimed: only taken.
//  - «Захватить» (take): an assault by the court's force (people, drill, marshal; the hero fighting alongside counts double their
//    level) against the defence of the place (its walls, its danger, the holder's strength). Here or next to the seat or to one of
//    the court's lands. The odds are shown; the campaign costs gold; people fall either way; the holder goes to war and takes a blow.
//    A failed assault waits for the next day.
//  - Lands work every day: taxes into the court's treasury, new people from loyal settlements, order (0..10) held by a governor
//    («Наместник Ольховки» — a post at the court) or by the hero's presence and falling without them; at order 2 and below a
//    settlement may rise and drive the court out. A holder at war tries to win its land back.
//  - The number of lands the court can hold grows with its people. Lands count for the hero's standing (G.PW: «земли»), so a lord
//    of three villages climbs the ranks. In the court's own lands the guards do not chase the hero.
//  - The master sees «ЗЕМЛИ ГЕРОЯ» and marks a claim, a conquest or a loss that happened in the story with [LAND op=…].
(function () {
var RL = G.RL, FW = G.FW, TW = G.TW; if (!RL || !FW || !TW) return;
var LD = G.LD = {};
// the grammatical gender of a place's name: m, f, n or p (plural) — «Вельград взят», «Ольховка взята», «Бродище взято», «Руины взяты»
LD.GEN = { velgrad: 'm', olkhovka: 'f', barrows: 'n', mire: 'f', monastery: 'm', capital: 'm', frontier: 'f', brodishche: 'n', belovodye: 'n', zavodye: 'n', solvych: 'm', skit: 'm',
  zlotograd: 'p', krivoborye: 'n', kurya: 'f', ogneslav: 'f', medyanka: 'f' };
// the accusative: «взяли Ольховку», «отбила Курью Слободу»
LD.ACC = { olkhovka: 'Ольховку', kurya: 'Курью Слободу', ogneslav: 'Башню Огнеслава', medyanka: 'Медянку' };
var NA = function (k) { return LD.ACC[k] || NN(k); };
LD.acc = NA;
var g4 = function (k, m, f, n, p) { var g = LD.GEN[k] || 'f'; return g === 'm' ? m : g === 'n' ? n : g === 'p' ? p : f; };
LD.g4 = g4;
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); };
var NN = function (k) { return (G.MAP.NODES[k] || {}).name || k; };
var jn = function (st, s) { if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: s }); };

// ---------------------------------------------------------------- the country
// who holds each place at the start: a faction id (court = the crown) or '' (nobody)
LD.LORD = { velgrad: 'court', olkhovka: 'court', barrows: 'barrow', mire: '', monastery: 'church', capital: 'court', frontier: 'bandits', brodishche: 'court',
  belovodye: 'guild', zavodye: 'river', solvych: 'guild', skit: 'silent', zlotograd: 'marauders', krivoborye: '', kurya: '', ogneslav: '', medyanka: 'court' };
LD.BASE = { hamlet: 2, village: 4, wilds: 3, ruins: 4, monastery: 8, town: 12, city: 20 };     // walls and people
LD.W = { hamlet: 0.5, village: 0.75, wilds: 1, ruins: 1, monastery: 1, town: 1.5, city: 2 };    // how much of the holder's strength stands here
LD.COST = { hamlet: 8, village: 12, wilds: 10, ruins: 12, monastery: 20, town: 25, city: 40 }; // a proclamation: banners, a feast, gifts
LD.MEN = { hamlet: 3, village: 4, wilds: 4, ruins: 5, monastery: 6, town: 10, city: 18 };      // people needed to hold it
LD.TAX = { hamlet: 1, village: 2, wilds: 1, ruins: 0, monastery: 2, town: 3, city: 5 };        // gold a day at good order
LD.CAPITAL = 'capital';
LD.T = function (k) { var N = G.MAP.NODES[k]; return N && own(LD.BASE, N.type) ? N.type : 'village'; };
LD.typeRu = function (k) { return G.MAP.TYPE_RU[LD.T(k)] || ''; };
LD.settled = function (k) { return TW.settled(k); };
LD.POST = RL.P('Наместник|Наместница|law,war,talk|0|3|(староста|старостих|капитан|десятни|сотни|глав|атаман|старшин|судь|приказ|стражн|страж|ветеран|мытар|писар)|loyal,honest,ambit|правит землёй: порядок держится и растёт, налоги собираются, мятежа нет');

// ---------------------------------------------------------------- state: st.lands = { own: {node: {d, how, from, ord, ev}}, lord: {node: id|''}, cd: {key: day} }
LD.ensure = function (st) {
  if (!st) return null; var L = st.lands; if (!L || typeof L !== 'object' || Array.isArray(L)) L = st.lands = {};
  ['own', 'lord', 'cd'].forEach(function (f) { if (!L[f] || typeof L[f] !== 'object' || Array.isArray(L[f])) L[f] = {}; });
  Object.keys(L.own).forEach(function (k) { var x = L.own[k]; if (!G.MAP.NODES[k] || !x || typeof x !== 'object' || Array.isArray(x)) { delete L.own[k]; return; }
    x.d = Math.max(1, Math.floor(+x.d || 1)); x.how = /^(claim|take|tag)$/.test(x.how) ? x.how : 'claim'; x.from = typeof x.from === 'string' && own(FW.F, x.from) ? x.from : '';
    x.ord = G.clamp(Math.floor(+x.ord || 0), 0, 10); x.ev = Math.floor(+x.ev || 0); });
  Object.keys(L.lord).forEach(function (k) { var v = L.lord[k]; if (!G.MAP.NODES[k] || typeof v !== 'string' || (v && !own(FW.F, v))) delete L.lord[k]; });
  Object.keys(L.cd).forEach(function (k) { var v = Math.floor(+L.cd[k] || 0); if (!/^[ac]:[a-z_]+$/.test(k) || !G.MAP.NODES[k.slice(2)] || v <= 0) delete L.cd[k]; else L.cd[k] = v; });
  return L;
};
LD.mine = function (st) { var L = LD.ensure(st); return L ? Object.keys(L.own) : []; };
LD.has = function (st, k) { var L = LD.ensure(st); return !!(L && own(L.own, k)); };
LD.get = function (st, k) { var L = LD.ensure(st); return L && own(L.own, k) ? L.own[k] : null; };
LD.count = function (st) { return LD.mine(st).length; };
LD.names = function (st) { return LD.mine(st).map(NN); };
LD.cap = function (st) { var R = RL.get(st); return R ? G.clamp(1 + Math.floor(R.members / 8), 1, 17) : 0; };
// the holder of a place: { id, name, st (FW status) } | null
LD.lord = function (st, k) {
  var L = LD.ensure(st), id = L && own(L.lord, k) ? L.lord[k] : (LD.LORD[k] || ''); if (!id || !own(FW.F, id)) return null;
  var s = FW.status(st, id); if (s === 'gone') return null; return { id: id, name: FW.name(id), st: s };
};
// a holder that can still fight for the place
LD.strong = function (lo) { return !!(lo && (lo.st === 'calm' || lo.st === 'war')); };
LD.holderRu = function (st, k) {
  if (LD.has(st, k)) { var R = RL.get(st); return 'твоя земля' + (R ? ' («' + R.name + '»)' : ''); }
  var lo = LD.lord(st, k); if (!lo) return 'ничья земля';
  return (lo.id === 'court' ? 'корона — «' + lo.name + '»' : '«' + lo.name + '»') + (lo.st === 'broken' ? ' (сломлена)' : lo.st === 'vassal' ? ' (служит тебе)' : lo.st === 'war' ? ' (война с тобой)' : '');
};
LD.rnd = function (st, d, salt) { return RL.rnd(st, d, 'ld|' + salt); };
LD.roll = function (st, k) { return LD.rnd(st, st.day || 1, 'take|' + k); };

// ---------------------------------------------------------------- force and defence
LD.near = function (st, k) {
  var R = RL.get(st); if (!R) return false; var from = [R.seat].concat(LD.mine(st));
  return from.some(function (a) { return a === k || G.MAP.roadsOf(a).some(function (r) { return r.to === k; }); });
};
// the court's people know the country around the seat and the lands: the places next to them are known on the map
LD.scout = function (st, k) { if (!st || !G.MAP.NODES[k]) return; var m = G.MAP.ensure(st); m.known[k] = 1; G.MAP.roadsOf(k).forEach(function (r) { m.known[r.to] = 1; }); };
LD.reach = function (st, k) { return G.MAP.here(st) === k || LD.near(st, k); };
LD.force = function (st, k) { var p = RL.power(st), c = st.pc || {}; if (G.MAP.here(st) === k && (c.hp == null || c.hp > 0)) p += 2 * Math.max(1, c.lvl || 1); return p; };
LD.defense = function (st, k) {
  var N = G.MAP.NODES[k]; if (!N) return 99; var t = LD.T(k), d = LD.BASE[t] + 2 * (N.danger || 0) + (k === LD.CAPITAL ? 20 : 0), lo = LD.lord(st, k);
  if (LD.strong(lo)) d += Math.round(FW.str(st, lo.id) * LD.W[t]);
  return d + LD.fx(st, k, 'def');
};
// v0.9.13: what the place's buildings and its way of life add (LD.fx is replaced by the growth module): def, hold, tax, ord, riot, rec, raid
LD.fx = function () { return 0; };
LD.odds = function (P, D) { P = Math.max(0, P); D = Math.max(1, D); return G.clamp(P * P / (P * P + D * D), 0.03, 0.97); };
LD.pct = function (st, k) { return Math.round(100 * LD.odds(LD.force(st, k), LD.defense(st, k))); };
LD.campaign = function (st, k) { return 3 + Math.ceil(LD.defense(st, k) / 3); };
// the court's hold on one of its lands against a raid
LD.hold = function (st, k) {
  var n = Math.max(1, LD.count(st)), gv = RL.holder(st, 'land.' + k + '.gov'), c = st.pc || {};
  return Math.floor(RL.power(st) * 0.7 / Math.sqrt(n)) + Math.ceil(LD.BASE[LD.T(k)] / 2) + (gv ? 1 + gv.comp : 0) + (G.MAP.here(st) === k ? 2 * Math.max(1, c.lvl || 1) : 0) + LD.fx(st, k, 'hold');
};
LD.tax = function (st, k) {
  var x = LD.get(st, k); if (!x) return 0; var t = LD.TAX[LD.T(k)] + LD.fx(st, k, 'tax'), gv = RL.holder(st, 'land.' + k + '.gov'); if (!t) return 0;
  if (LD.settled(k)) { if (x.ord <= 2) return 0; if (x.ord <= 4) t = Math.floor(t / 2); }
  return t + (gv && gv.comp >= 2 ? 1 : 0);
};
LD.taxes = function (st) { return LD.mine(st).reduce(function (s, k) { return s + LD.tax(st, k); }, 0); };

// ---------------------------------------------------------------- can it be done: {ok, why, cost, men, war}
LD.can = function (st, k, op, o) {
  o = o || {}; var R = RL.get(st), N = G.MAP.NODES[k], day = st.day || 1, L = LD.ensure(st);
  if (!N) return { ok: false, why: 'нет такого места' };
  if (!R) return { ok: false, why: 'земли держит двор — сначала основай своё дело («Власть и двор» → «Основать»)' };
  if (LD.has(st, k)) return { ok: false, why: NN(k) + ' — уже твоя земля' };
  var t = LD.T(k), lo = LD.lord(st, k), here = G.MAP.here(st) === k, n = LD.count(st), cap = LD.cap(st);
  if (n >= cap) return { ok: false, why: 'людей «' + R.name + '» хватит удержать только ' + cap + ' ' + G.plural(cap, 'землю', 'земли', 'земель') + ' — нужно больше людей (по 8 на землю)' };
  if (op === 'claim') {
    var cost = LD.COST[t], men = LD.MEN[t], war = false;
    if (!here) return { ok: false, why: 'провозгласить землю своей можно только на месте — приди в ' + NA(k) };
    if (k === LD.CAPITAL && LD.strong(lo)) return { ok: false, why: 'столицу короля не провозгласишь — её можно только взять' };
    if ((L.cd['c:' + k] || 0) > day) return { ok: false, why: 'после мятежа люди не примут тебя ещё ' + (L.cd['c:' + k] - day) + ' ' + G.plural(L.cd['c:' + k] - day, 'день', 'дня', 'дней') };
    var fame = LD.settled(k) ? TW.fame(st, k) : 0;
    if (LD.strong(lo)) {
      if (!LD.settled(k) || fame < 8 || R.infl < 30) return { ok: false, why: 'здесь правит «' + lo.name + '» — возьми место силой' + (LD.settled(k) ? ' или стань героем города (слава ' + G.sgn(fame) + ' из 8) при влиянии двора 30 (сейчас ' + R.infl + ')' : '') };
      war = lo.st !== 'war';
    } else if (LD.settled(k) && fame <= -5) return { ok: false, why: 'здесь тебя ненавидят (слава ' + fame + ') — люди не примут твою власть' };
    if (lo && lo.st === 'vassal') cost = Math.ceil(cost / 2);
    if (R.members < men) return { ok: false, why: 'удержать ' + NA(k) + ' — нужно ' + men + ' человек при дворе (сейчас ' + R.members + ')' };
    if (!o.tag && R.gold < cost) return { ok: false, why: 'в казне двора нужно ' + cost + ' зол. (сейчас ' + R.gold + ')', cost: cost };
    return { ok: true, cost: cost, men: men, war: war, lord: lo };
  }
  if (op === 'take') {
    if (lo && lo.st === 'vassal') return { ok: false, why: '«' + lo.name + '» служит тебе — эту землю можно просто провозгласить' };
    if (!LD.reach(st, k)) return { ok: false, why: 'далеко: люди двора идут только сюда или в места рядом с местом сбора и твоими землями' };
    if ((L.cd['a:' + k] || 0) > day) return { ok: false, why: 'люди не оправились от неудачного штурма — снова только завтра' };
    if (R.members < 3) return { ok: false, why: 'для штурма нужно хотя бы 3 человека' };
    var c2 = LD.campaign(st, k); if (!o.tag && R.gold < c2) return { ok: false, why: 'поход стоит ' + c2 + ' зол. из казны (сейчас ' + R.gold + ')', cost: c2 };
    return { ok: true, cost: c2, war: LD.strong(lo) && lo.st !== 'war', lord: lo, P: LD.force(st, k), D: LD.defense(st, k), pct: LD.pct(st, k) };
  }
  return { ok: false, why: 'что сделать с землёй?' };
};

// ---------------------------------------------------------------- acts
LD.note = function (st, s) { if (Array.isArray(st.history)) st.history.push({ role: 'user', content: '[ДВИЖОК] ' + s }); };
LD.track = function (st, ch) { try { if (G.PW && G.PW.track) G.PW.track(st, ch); } catch (e) { if (G.DEBUG) throw e; } };
LD.claim = function (st, k, o) {
  o = o || {}; var c = LD.can(st, k, 'claim', o); if (!c.ok) return c; var R = RL.get(st), L = LD.ensure(st), ch = [], t = LD.T(k), lo = c.lord;
  if (!o.tag) R.gold -= c.cost;
  L.own[k] = { d: st.day || 1, how: o.tag ? 'tag' : 'claim', from: lo && lo.st !== 'vassal' ? lo.id : '', ord: LD.strong(lo) ? 4 : 6, ev: 0 }; delete L.lord[k];
  R.infl = Math.min(100, R.infl + (t === 'city' ? 3 : t === 'town' || t === 'monastery' || t === 'ruins' ? 2 : 1));
  LD.scout(st, k);
  RL.log(st, NN(k) + ' ' + g4(k, 'провозглашён', 'провозглашена', 'провозглашено', 'провозглашены') + ' землёй «' + R.name + '»' + (o.tag ? '' : ' (' + c.cost + ' зол.)'), ch);
  if (LD.settled(k)) TW.addFame(st, k, 1, 'герой провозгласил ' + NA(k) + ' своей землёй', { free: true, ch: ch, spread: false });
  if (c.war) FW.war(st, lo.id, ch);
  jn(st, 'Земля героя: ' + NN(k) + ' (' + LD.typeRu(k) + ') ' + g4(k, 'провозглашён', 'провозглашена', 'провозглашено', 'провозглашены') + ' землёй «' + R.name + '».');
  if (!o.tag) LD.note(st, 'Герой провозгласил ' + NA(k) + ' землёй «' + R.name + '»' + (lo && lo.st === 'vassal' ? ' — «' + lo.name + '» служит ему и не спорит' : lo && LD.strong(lo) ? ' — люди за героя, но «' + lo.name + '» этого не простит' : '') + '. Покажи это коротко: знамя, слова перед людьми, их ответ.');
  LD.track(st, ch); return { ok: true, ch: ch };
};
LD.losses = function (st, D, won, k) {
  var R = RL.get(st), r = LD.rnd(st, st.day || 1, 'loss|' + k), n = won ? Math.round(D / 6 * (0.5 + r)) : Math.max(1, Math.round(D / 4 * (0.5 + r)));
  if (RL.holder(st, 'own.healer')) n = Math.floor(n / 2); if (RL.hq(st, 'infirmary')) n = Math.floor(n * 0.75);
  return Math.min(n, Math.max(0, R.members - 1));
};
LD.take = function (st, k, o) {
  o = o || {}; var c = LD.can(st, k, 'take', o); if (!c.ok) return c; var R = RL.get(st), L = LD.ensure(st), ch = [], lo = c.lord, day = st.day || 1;
  var P = c.P, D = c.D, p = LD.odds(P, D), won = o.tag ? P >= Math.ceil(D * 0.6) : LD.roll(st, k) < p;
  if (o.tag && !won) return { ok: false, why: 'сил двора мало для такого боя (сила ' + P + ' против обороны ' + D + ') — штурм решают кости: «Власть и двор» → «Земли» → «Захватить»' };
  if (!o.tag) R.gold -= c.cost;
  var lost = LD.losses(st, D, won, k); R.members = Math.max(1, R.members - lost); if (R.drill > R.members) R.drill = R.members;
  if (c.war) FW.war(st, lo.id, ch);
  if (won) {
    L.own[k] = { d: day, how: o.tag ? 'tag' : 'take', from: LD.strong(lo) ? lo.id : '', ord: 3, ev: day }; delete L.lord[k]; delete L.cd['a:' + k];
    R.infl = Math.min(100, R.infl + 2); LD.scout(st, k);
    RL.log(st, NN(k) + ' ' + g4(k, 'взят', 'взята', 'взято', 'взяты') + ' штурмом' + (lost ? ' (потери: ' + lost + ' чел.)' : ' без потерь'), ch);
    if (LD.settled(k)) TW.addFame(st, k, -2, 'люди героя взяли ' + NA(k) + ' силой', { free: true, ch: ch, spread: false });
    if (LD.strong(lo)) FW.blow(st, lo.id, null, g4(k, 'потерян', 'потеряна', 'потеряно', 'потеряны') + ' ' + NN(k), ch, null);
    jn(st, 'Земля героя: ' + NN(k) + ' ' + g4(k, 'взят', 'взята', 'взято', 'взяты') + ' силой' + (lo ? ' у «' + lo.name + '»' : '') + '.');
    if (!o.tag) LD.note(st, 'Люди «' + R.name + '»' + (G.MAP.here(st) === k ? ' во главе с героем' : '') + ' штурмом взяли ' + NA(k) + (lo ? ' у «' + lo.name + '»' : '') + (lost ? ', потеряв ' + lost + ' чел.' : '') + '. Покажи коротко: бой позади, знамя над местом, люди смотрят настороженно.');
  } else {
    L.cd['a:' + k] = day + 1; R.infl = Math.max(0, R.infl - 2); R.order = Math.max(0, R.order - 1); R.drill = Math.max(0, R.drill - 1);
    RL.log(st, 'штурм: ' + NN(k) + ' не ' + g4(k, 'взят', 'взята', 'взято', 'взяты') + ' (потери: ' + lost + ' чел.)', ch);
    if (!o.tag) LD.note(st, 'Люди «' + R.name + '» пошли на штурм: ' + NN(k) + ' ' + g4(k, 'устоял', 'устояла', 'устояло', 'устояли') + (lo ? ' («' + lo.name + '»)' : '') + ', потери — ' + lost + ' чел. Покажи коротко: отступление, раненые, злость.');
  }
  LD.track(st, ch); return { ok: true, won: won, lost: lost, ch: ch, pct: Math.round(100 * p), say: won ? 'Победа' : 'Штурм отбит' };
};
// the land is left or lost: o = { why, to (faction id or ''), cd (days before it can be claimed again), quiet }
LD.lose = function (st, k, o, ch) {
  o = o || {}; var L = LD.ensure(st), x = L.own[k]; if (!x) return { ok: false, why: NN(k) + ' — не твоя земля' }; ch = ch || [];
  delete L.own[k]; L.lord[k] = o.to && own(FW.F, o.to) ? o.to : ''; if (o.cd) L.cd['c:' + k] = (st.day || 1) + o.cd;
  var key = 'land.' + k + '.gov'; if (RL.holder(st, key)) RL.dismiss(st, key, { quiet: true, why: 'земли больше нет' });
  RL.log(st, (o.why ? o.why : NN(k) + ' больше не земля двора'), o.quiet ? null : ch);
  jn(st, 'Земля утрачена: ' + NN(k) + (o.why ? ' — ' + o.why : '') + '.');
  LD.track(st, ch); return { ok: true, ch: ch };
};
LD.release = function (st, k) { if (!LD.has(st, k)) return { ok: false, why: 'это не твоя земля' }; var r = LD.lose(st, k, { why: NN(k) + ' ' + g4(k, 'оставлен', 'оставлена', 'оставлено', 'оставлены') + ': двор больше не держит ' + g4(k, 'его', 'её', 'его', 'их') }); if (r.ok) LD.note(st, 'Герой оставил ' + NA(k) + ': люди двора ушли, место снова само по себе.'); return r; };

// ---------------------------------------------------------------- a day of the lands (inside the court's day)
LD.dayPass = function (st, d, ch) {
  var R = RL.get(st), L = LD.ensure(st); if (!L) return; var ks = Object.keys(L.own); if (!ks.length) return;
  if (!R) { ks.forEach(function (k) { LD.lose(st, k, { why: NN(k) + ': без двора землю некому держать', quiet: true }, ch); }); return; }
  var here = G.MAP.here(st);
  ks.forEach(function (k) {
    var x = L.own[k]; if (!x) return; var t = LD.T(k), set = LD.settled(k), gv = RL.holder(st, 'land.' + k + '.gov');
    var tax = LD.tax(st, k); if (tax) R.gold += tax;
    if (set) {
      var oc = LD.fx(st, k, 'ord');
      if (gv) { if (gv.loy <= 2) { if (d % 3 === 0) x.ord = Math.max(0, x.ord - 1); } else if (d % Math.max(2, 4 - gv.comp) === 0 && x.ord < Math.min(10, 6 + gv.comp + oc)) x.ord++; }
      else if (d % 4 === 0 && x.ord > 0) x.ord--;
      if (here === k && d % 2 === 0 && x.ord < Math.min(10, 7 + oc)) x.ord++;
      if (R.order <= 2 && d % 5 === 0 && x.ord > 0) x.ord--;
      if (x.ord >= 6 && d % 5 === 0 && R.members < RL.cap(st)) R.members++;
      if (x.ord >= 5 && LD.fx(st, k, 'rec') && d % 4 === 2 && R.members < RL.cap(st)) R.members++;
      if (x.ord <= 2 && d % 3 === 0 && LD.rnd(st, d, 'riot|' + k) < 0.45 - 0.1 * x.ord - LD.fx(st, k, 'riot') / 100) {
        RL.news(st, NN(k) + ' ' + g4(k, 'восстал', 'восстала', 'восстало', 'восстали') + ': люди прогнали людей «' + R.name + '»' + (gv ? ' и наместни' + (gv.g === 'f' ? 'цу ' : 'ка ') + gv.name : '') + ' — земля потеряна');
        LD.lose(st, k, { why: NN(k) + ' ' + g4(k, 'восстал и прогнал', 'восстала и прогнала', 'восстало и прогнало', 'восстали и прогнали') + ' людей двора', cd: 10 }, ch); if (FW.ensure(st)) FW.ensure(st).q.push('⚑ ' + NN(k) + ' ' + g4(k, 'восстал', 'восстала', 'восстало', 'восстали') + ' — земля потеряна'); return;
      }
    }
    var lo = x.from && FW.F[x.from] ? { id: x.from, st: FW.status(st, x.from) } : null;
    if (lo && lo.st === 'war' && d % 4 === 0 && (!x.ev || d - x.ev >= 4) && LD.rnd(st, d, 'raid|' + k) < 0.3) {
      x.ev = d; var A = Math.round(FW.str(st, lo.id) * LD.W[t]) + 2 + Math.floor(LD.rnd(st, d, 'raidA|' + k) * 4) - LD.fx(st, k, 'raid'), H = LD.hold(st, k);
      if (A > H) { var lost = Math.min(Math.max(0, R.members - 1), 1 + Math.floor(LD.rnd(st, d, 'raidL|' + k) * 2)); R.members -= lost;
        RL.news(st, 'люди «' + FW.name(lo.id) + '» отбили ' + NA(k) + ' у людей «' + R.name + '»' + (lost ? ' (погибли ' + lost + ' чел.)' : '') + ' — покажи, как весть доходит до героя');
        LD.lose(st, k, { why: 'люди «' + FW.name(lo.id) + '» отбили ' + NA(k), to: lo.id }, ch); if (FW.ensure(st)) FW.ensure(st).q.push('⚔ люди «' + FW.name(lo.id) + '» отбили ' + NA(k)); return; }
      RL.news(st, 'люди «' + FW.name(lo.id) + '» пытались отбить ' + NA(k) + ', но люди двора отбились'); RL.log(st, NN(k) + ': набег «' + FW.name(lo.id) + '» отбит', ch);
    }
  });
};

// ---------------------------------------------------------------- the court: governors of lands, the day, disbanding
var _def = RL.def; RL.def = function (key) { var p = String(key || '').split('.'); if (p[0] === 'land') return p.length === 3 && G.MAP.NODES[p[1]] && p[2] === 'gov' ? LD.POST : null; return _def.apply(this, arguments); };
var _title = RL.title; RL.title = function (key, g) { var p = String(key || '').split('.'); if (p[0] === 'land') { var d = RL.def(key); return d ? (g === 'f' ? d.fru : d.ru) + ' ' + TW.gen(p[1]) : ''; } return _title.apply(this, arguments); };
var _slots = RL.slots; RL.slots = function (st) { var out = _slots.apply(this, arguments); try { if (RL.get(st)) LD.mine(st).forEach(function (k) { out.push('land.' + k + '.gov'); }); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _pk = RL.postKey; RL.postKey = function (st, post, realm) {
  try { var w = clean(realm || '', 40), p = lc(post || ''); if (w && /^(gov|наместн|губерн|управит|правит|староста)/.test(p)) { var k = TW.node(st, w); if (k && LD.has(st, k)) return 'land.' + k + '.gov'; } } catch (e) { if (G.DEBUG) throw e; }
  return _pk.apply(this, arguments);
};
var _day = RL.dayPass; RL.dayPass = function (st, d, ch) { var r = _day.apply(this, arguments); try { LD.dayPass(st, d, ch); } catch (e) { if (G.DEBUG) throw e; } return r; };
var _found = RL.found; RL.found = function (st) { var r = _found.apply(this, arguments); try { var R = r && r.ok && RL.get(st); if (R) LD.scout(st, R.seat); } catch (e) { if (G.DEBUG) throw e; } return r; };
var _dis = RL.disband; RL.disband = function (st) { var ks = LD.mine(st), r = _dis.apply(this, arguments); try { if (r && r.ok && ks.length) { r.ch = r.ch || []; ks.forEach(function (k) { LD.lose(st, k, { why: NN(k) + ': двор распущен, земля оставлена', quiet: true }, r.ch); }); } } catch (e) { if (G.DEBUG) throw e; } return r; };
// in the court's own lands (order 5+) the guards are the court's people
if (TW.chance) { var _tch = TW.chance; TW.chance = function (st, node) { try { var x = LD.get(st, node); if (x && x.ord >= 5) return 0; } catch (e) { if (G.DEBUG) throw e; } return _tch.apply(this, arguments); }; }
// the standing: lands are lands (names already held by [TERRITORY] count once)
if (G.PW) {
  var _nums = G.PW.nums; G.PW.nums = function (st) { var n = _nums.apply(this, arguments); try { var terr = ((G.PW.p(st).territory) || []).map(function (s) { return lc(typeof s === 'string' ? s : (s && s.name) || ''); }); n.ter += LD.names(st).filter(function (nm) { return terr.indexOf(lc(nm)) < 0; }).length; } catch (e) { if (G.DEBUG) throw e; } return n; };
  var _sd = G.PW.standing; G.PW.standing = function (st) { var s = _sd.apply(this, arguments); try { var nm = LD.names(st); if (nm.length && s && Array.isArray(s.list)) s.list.push('земли двора: ' + nm.join(', ')); } catch (e) { if (G.DEBUG) throw e; } return s; };
}

// ---------------------------------------------------------------- the master: [LAND], what it sees
// [LAND] and [ЗЕМЛЯ] were aliases of [TERRITORY] (a holding off the map): without op= they still are (LD.legacy)
G.P.TAGS.LAND = 'LAND'; G.P.TAGS['ЗЕМЛЯ'] = 'LAND'; G.P.TAGS['ЗЕМЛИ'] = 'LAND'; G.P._tn = null;
LD.OPS = { claim: 'claim', proclaim: 'claim', провозгласить: 'claim', объявить: 'claim', take: 'take', conquer: 'take', capture: 'take', захватить: 'take', взять: 'take', штурм: 'take',
  lose: 'lose', lost: 'lose', release: 'lose', потерять: 'lose', оставить: 'lose', утрачена: 'lose' };
LD.node = function (st, s) { var x = clean(s, 40); if (!x) return ''; return TW.node(st, x) || ''; };
LD.args = function (t) { var a = t.args || { _pos: [] }; return { a: a, pos: (a._pos || []).filter(function (x) { return !/=/.test(x); }) }; };
LD.place = function (a, pos, op) { return a.place || a.node || a.id || a.name || a.место || (op ? pos[1] : pos[0]) || ''; };
LD.legacy = function (st, tags) {
  (tags || []).forEach(function (t) {
    if (!t || t.tag !== 'LAND') return; var x = LD.args(t), raw = x.a.op || x.a.act || '', op = LD.OPS[lc(raw || x.pos[0] || '').trim()] || '';
    if (!op) { if (!raw) { t.tag = 'TERRITORY'; if (!x.a.name && (x.a.place || x.a.место)) x.a.name = x.a.place || x.a.место; } return; }
    if (op === 'lose') { var nm = clean(LD.place(x.a, x.pos, op), 50); if (nm && !LD.node(st, nm)) { t.tag = 'TERRITORY'; t.args = { name: nm, lose: '1', _pos: [] }; } }
  });
};
LD.validate = function (st, tags, out) {
  var n = 0;
  tags.forEach(function (t) {
    if (t.tag !== 'LAND') return; var x = LD.args(t), a = x.a, pos = x.pos;
    if (++n > 2) { out.rejected.push('LAND: не больше двух за ход'); return; }
    var op = LD.OPS[lc(a.op || a.act || pos[0] || '').trim()] || '', k = LD.node(st, LD.place(a, pos, op) || 'here');
    if (!op) { out.rejected.push('LAND: op=claim|take|lose?'); return; }
    if (!k) { out.rejected.push('LAND: «' + clean(LD.place(a, pos, op), 40) + '» — не место карты (place=<' + Object.keys(G.MAP.NODES).join('|') + '>); владение вне карты — [TERRITORY +«…»]'); return; }
    if (op === 'lose') { if (!LD.has(st, k)) { out.rejected.push('LAND: ' + NN(k) + ' — не земля героя'); return; } out.apply.push({ k: 'land', op: 'lose', node: k, why: clean(a.why || a.почему || '', 80) }); return; }
    if (op === 'claim' && G.MAP.here(st) !== k) { out.rejected.push('LAND: провозгласить ' + NA(k) + ' можно только на месте'); return; }
    var c = LD.can(st, k, op, { tag: true }); if (!c.ok) { out.rejected.push('LAND: ' + c.why); return; }
    out.apply.push({ k: 'land', op: op, node: k });
  });
};
LD.applyOne = function (st, e, ch, rej) {
  var r = e.op === 'claim' ? LD.claim(st, e.node, { tag: true }) : e.op === 'take' ? LD.take(st, e.node, { tag: true }) : LD.lose(st, e.node, { why: e.why ? NN(e.node) + ': ' + e.why : NN(e.node) + ' больше не земля двора' });
  if (!r.ok) { rej.push('LAND: ' + r.why); return; } (r.ch || []).forEach(function (s) { if (ch.indexOf(s) < 0) ch.push(s); });
};
var _val = G.P.validate; G.P.validate = function (st, tags) { try { if (st && st.pc) LD.legacy(st, tags); } catch (e) { if (G.DEBUG) throw e; } var out = _val.apply(this, arguments); try { if (st && st.pc && out) LD.validate(st, tags || [], out); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _apply = G.P.apply; G.P.apply = function (st, v) {
  var ch = _apply.apply(this, arguments);
  try { var rej = (v && v.rejected) || []; ((v && v.apply) || []).forEach(function (e) { if (e && e.k === 'land') LD.applyOne(st, e, ch, rej); }); } catch (x) { if (G.DEBUG) throw x; }
  return ch;
};
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { LD.ensure(st); } catch (e) { if (G.DEBUG) throw e; } return st; };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { LD.ensure(r); var R = RL.get(r); if (R) [R.seat].concat(LD.mine(r)).forEach(function (k) { LD.scout(r, k); }); } } catch (e) { if (G.DEBUG) throw e; } return r; };

LD.line = function (st, k) {
  var x = LD.get(st, k), gv = RL.holder(st, 'land.' + k + '.gov'), lo = x.from && FW.F[x.from] && FW.status(st, x.from) === 'war' ? FW.name(x.from) : '';
  return NN(k) + ' (' + LD.typeRu(k) + '; ' + (x.how === 'take' ? g4(k, 'взят', 'взята', 'взято', 'взяты') + ' силой' : g4(k, 'провозглашён', 'провозглашена', 'провозглашено', 'провозглашены')) + ', день ' + x.d + (LD.settled(k) ? '; порядок ' + x.ord + '/10' + (x.ord <= 2 ? ' — НА ГРАНИ МЯТЕЖА' : '') : '') +
    '; ' + (gv ? 'наместник — ' + gv.name : 'без наместника') + '; налог ' + LD.tax(st, k) + ' зол./день' + (lo ? '; «' + lo + '» хочет её отбить' : '') + ')';
};
LD.block = function (st) {
  var R = RL.get(st), ks = LD.mine(st); if (!R && !ks.length) return ''; var here = G.MAP.here(st);
  var L = ['ЗЕМЛИ ГЕРОЯ (истина движка; провозглашает и захватывает игрок на экране «Власть и двор» → «Земли» или в истории — тогда отметь [LAND]):'];
  if (ks.length) L.push('Земли «' + R.name + '» (' + ks.length + ' из ' + LD.cap(st) + '): ' + ks.map(function (k) { return LD.line(st, k); }).join('; ') + '.');
  else L.push('Своих земель у двора «' + R.name + '» пока нет.');
  if (G.MAP.NODES[here] && !LD.has(st, here)) { var cl = LD.can(st, here, 'claim'), tk = LD.can(st, here, 'take');
    L.push('Здесь (' + NN(here) + '): ' + LD.holderRu(st, here) + '. Провозгласить: ' + (cl.ok ? 'можно (' + cl.cost + ' зол.)' : 'нельзя — ' + cl.why) + '. Штурм: ' + (tk.ok ? 'сила ' + tk.P + ' против обороны ' + tk.D + ' (~' + tk.pct + '%)' : 'нельзя — ' + tk.why) + '.'); }
  L.push('Земли — живые места: люди смотрят на власть двора, ждут порядка и защиты; без наместника порядок падает, при порядке 2 и ниже возможен мятеж; бывшие хозяева на войне пытаются отбить своё (движок сообщит).');
  return G.PR.cut(L.join('\n'), 1300);
};
LD.lite = function (st) { var ks = LD.mine(st); return ks.length ? G.PR.cut('ЗЕМЛИ ГЕРОЯ: ' + ks.map(function (k) { var x = LD.get(st, k); return NN(k) + (LD.settled(k) ? ' (порядок ' + x.ord + ')' : ''); }).join(', '), 300) : ''; };
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = LD.block(st); if (b) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
G.PR.LITE_EXTRA = (G.PR.LITE_EXTRA || []).concat([function (st) { var b = LD.lite(st); return b ? LD.LITE + '\n' + b : ''; }]);
LD.DOC = [
'',
'## ЗЕМЛИ ГЕРОЯ',
'Места карты могут стать землями двора героя: их провозглашают (мирно — где нет хозяина, хозяин сломлен или служит герою, либо город считает героя своим героем) или захватывают (штурм силами двора). Решает движок: казна, люди, сила двора, оборона места. Земли платят налог, дают людей, поднимают положение героя; без наместника и присмотра в них растёт смута.',
'Тег — только когда это случилось в истории: [LAND op=claim place=<место>] — герой на месте при людях провозгласил его своим; [LAND op=take place=<место>] — люди героя взяли место силой в сыгранном бою; [LAND op=lose place=<место> why="…"] — земля оставлена или потеряна. Наместник земли: [POST npc="Имя" post=governor realm=<место>]. Места карты (города, сёла, обители, руины, дикие земли) делает землями героя только [LAND op=…]; [TERRITORY] — для прочих владений (поместье, луга, рудник). Не объявляй землю героя без тега и не отнимай её без события.'
].join('\n');
LD.LITE = 'ЗЕМЛИ: [LAND op=<claim|take|lose> place=<место>] — только когда это случилось в истории.';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + LD.DOC;
})();
