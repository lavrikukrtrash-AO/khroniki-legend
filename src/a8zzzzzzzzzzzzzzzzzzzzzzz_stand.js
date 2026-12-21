// a8zzzzzzzzzzzzzzzzzzzzzzz_stand: v0.9.7 one standing for the hero — the rank and the court are the same thing now.
//  - Before: the rank counted titles only, so a hero who founded an order, led a sect or bowed a whole faction was still «никто».
//  - G.PW.nums(st): followers, influence, lands and treasury summed over everything the hero holds — the power numbers, the people
//    and treasury of the court («Двор»), a led sect, bowed factions (each is land and people).
//  - G.PW.standing(st): the rank = max(the title rank, the ladder of G.PW.NEED over those numbers, at least 1 for leading anything,
//    2 for a bowed faction, 3 for three of them). Without a title the ladder stops at 3: a king and an emperor need a crown (a title).
//    Names are gendered; a rank held without a title reads «хозяин округи», not «лорд». The headline is the role: a title, else
//    «Глава ордена «…»», «Глава секты «…»», «Сюзерен «…»».
//  - The standing rising or falling is a chip and a journal line (on any applied turn and on founding the court from the screen).
//  - G.PW.need uses the summed numbers, so a court's people count for a title too; the endings «Пророк» and «Теневой князь» see a led
//    sect and a court of the right kind as their organisation.
(function () {
var PW = G.PW; if (!PW) return;
var lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[«»"']/g, '').trim(); };
var gf = function (st, m, f) { return st && st.pc && G.GN && G.GN.of(st.pc) === 'f' ? f : m; };
PW.TNAME = { 1: ['местный вожак', 'местная предводительница'], 2: ['лорд', 'леди'], 3: ['граф/герцог', 'графиня/герцогиня'], 4: ['король', 'королева'], 5: ['император', 'императрица'] };
PW.DNAME = { 1: ['местный вожак', 'местная предводительница'], 2: ['хозяин округи', 'хозяйка округи'], 3: ['властитель края', 'властительница края'] };
PW.CAP = 3; // without a title the rank stops here
PW.GEN = { cult: 'культа', guild: 'гильдии', gang: 'банды', trade: 'торгового дома', order: 'ордена', army: 'войска', church: 'церкви', court: 'двора' };
PW.RGEN = { order: 'ордена', guild: 'гильдии', company: 'наёмной роты', brotherhood: 'тайного братства', community: 'вольной общины' };
PW.RKIND = { order: 'order', guild: 'guild', company: 'army', brotherhood: 'gang', community: 'court' }; // the court kind as an organisation
PW.rankName = function (st, r, titled) { var T = (titled || r > PW.CAP) ? PW.TNAME : PW.DNAME, p = T[r]; return p ? gf(st, p[0], p[1]) : 'никто'; };
PW.p = function (st) { var p = st && st.power; return p && typeof p === 'object' ? p : PW.make(); };
// what the hero leads: the court, the led sects, the bowed factions, the organisation from [ORG]
PW.holds = function (st) {
  var p = PW.p(st), o = { realm: null, sects: [], vas: [], org: null, home: null };
  try { if (G.RL) o.realm = G.RL.get(st); } catch (e) { if (G.DEBUG) throw e; }
  try { if (G.DK && st.dk && st.dk.sects) G.DK.IDS.forEach(function (k) { var s = st.dk.sects[k]; if (s && s.st === 'led') o.sects.push({ id: k, name: G.DK.SECTS[k].name }); }); } catch (e) { if (G.DEBUG) throw e; }
  try { if (G.FW && st.fw) G.FW.IDS.forEach(function (f) { if (G.FW.status(st, f) === 'vassal') o.vas.push({ id: f, name: G.FW.name(f), max: (G.FW.F[f] || {}).max || 3 }); }); } catch (e) { if (G.DEBUG) throw e; }
  try { if (G.HO) o.home = G.HO.get(st); } catch (e) { if (G.DEBUG) throw e; }
  if (p.org && p.org.name) { var n = lc(p.org.name), dup = (o.realm && lc(o.realm.name) === n) || o.sects.some(function (s) { return lc(s.name) === n; }); if (!dup) o.org = p.org; }
  return o;
};
PW.nums = function (st) {
  var p = PW.p(st), h = PW.holds(st), R = h.realm, n = { fol: p.followers || 0, inf: p.influence || 0, ter: (p.territory || []).length, gold: p.treasury || 0, lvl: (st.pc && st.pc.lvl) || 1 };
  if (R) { n.fol += R.members || 0; n.inf = Math.max(n.inf, R.infl || 0); n.gold += R.gold || 0; }
  n.fol += 25 * h.sects.length; n.inf += 5 * h.sects.length;
  h.vas.forEach(function (v) { n.fol += 10 * v.max; n.ter += 1; n.inf += 5; });
  n.inf = Math.min(100, n.inf); return n;
};
PW.ladder = function (st, n) { n = n || PW.nums(st); var r = 0; for (var i = 1; i <= PW.CAP; i++) { var q = PW.NEED[i]; if (n.inf >= q.inf && n.fol >= q.fol && n.ter >= q.ter && n.lvl >= q.lvl) r = i; else break; } return r; };
PW.head = function (st, h) {
  var p = PW.p(st), top = (p.titles || []).slice().sort(function (a, b) { return (b.rank || 1) - (a.rank || 1); })[0];
  if (top) return typeof top === 'string' ? top : top.name;
  if (h.realm) return 'Глава ' + (PW.RGEN[h.realm.kind] || 'ордена') + ' «' + h.realm.name + '»';
  if (h.sects.length) return 'Глава секты «' + h.sects[0].name + '»';
  if (h.org) return 'Глава ' + (PW.GEN[h.org.kind] || 'гильдии') + ' «' + h.org.name + '»';
  if (h.vas.length) return gf(st, 'Сюзерен', 'Сюзеренка') + ' «' + h.vas[0].name + '»';
  if ((p.territory || []).length) return gf(st, 'Хозяин земли', 'Хозяйка земли') + ' «' + p.territory[0] + '»';
  return '';
};
PW.standing = function (st) {
  var p = PW.p(st), h = PW.holds(st), n = PW.nums(st), trank = G.clamp(Math.floor(+p.rank || 0), 0, 5), lad = PW.ladder(st, n);
  var lead = h.vas.length >= 3 ? 3 : h.vas.length ? 2 : (h.realm || h.sects.length || h.org) ? 1 : 0;
  var rank = Math.max(trank, Math.min(PW.CAP, Math.max(lad, lead))), titled = trank >= rank && trank > 0;
  var why = []; if (trank) why.push('титул'); if (lead && lead >= lad && lead > trank) why.push(h.vas.length ? 'подчинённые фракции' : 'своё дело'); if (lad > trank && lad >= lead) why.push('люди и влияние');
  var list = [];
  (p.titles || []).forEach(function (t) { list.push('титул «' + (t.name || t) + '»'); });
  if (h.realm) list.push((G.RL.KINDS[h.realm.kind] || {}).ru + ' «' + h.realm.name + '» (людей ' + h.realm.members + ')');
  h.sects.forEach(function (s) { list.push('секта «' + s.name + '» (ты во главе)'); });
  if (h.org) list.push(PW.ORG[h.org.kind] + ' «' + h.org.name + '»');
  h.vas.forEach(function (v) { list.push('подчинена фракция «' + v.name + '»'); });
  if ((p.territory || []).length) list.push('земли: ' + p.territory.join(', '));
  if (h.home) list.push('убежище «' + h.home.name + '»');
  var nx = null; if (rank < 5) { var r1 = rank + 1, miss = PW.need(st, r1); if (r1 > PW.CAP) miss = miss.concat(['титул «' + PW.rankName(st, r1, true) + '» — его даёт сюжет (коронация, присяга знати, завоевание)']); nx = { rank: r1, name: PW.rankName(st, r1, r1 > PW.CAP), miss: miss }; }
  return { rank: rank, trank: trank, ladder: lad, lead: lead, titled: titled, name: PW.rankName(st, rank, titled), head: PW.head(st, h), holds: h, list: list, n: n, why: why, next: nx };
};
PW.short = function (st) { var s = PW.standing(st); return s.rank ? '♛' + s.rank + ' ' + s.name + (s.head ? ' — ' + s.head : '') : 'никто'; };
// numbers for a title: summed over everything (the court's people count)
PW.need = function (st, r) {
  var q = PW.NEED[r], miss = []; if (!q) return ['нет такого ранга']; var n = PW.nums(st);
  if (n.inf < q.inf) miss.push('влияние ' + n.inf + '/' + q.inf); if (n.fol < q.fol) miss.push('сторонники ' + n.fol + '/' + q.fol); if (n.ter < q.ter) miss.push('земли ' + n.ter + '/' + q.ter); if (n.lvl < q.lvl) miss.push('уровень ' + n.lvl + '/' + q.lvl);
  return miss;
};
// the standing rose or fell: one chip, one journal line; remembered in st.power.srank
PW.track = function (st, ch, quiet) {
  if (!st || !st.pc || !st.power || typeof st.power !== 'object') return null; var s = PW.standing(st), was = G.clamp(Math.floor(+st.power.srank || 0), 0, 5);
  if (s.rank === was) return s; st.power.srank = s.rank; if (quiet) return s;
  var line = s.rank > was ? 'положение: ' + s.name + (s.head ? ' — ' + s.head : '') : s.rank ? 'положение пошатнулось: теперь ' + s.name : 'положение утрачено: больше ни во главе чего';
  if (ch) ch.push('♛ ' + line); if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: 'Положение героя: ' + (s.rank ? s.name + (s.head ? ' (' + s.head + ')' : '') : 'никто') + '.' });
  return s;
};
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { if (st && st.power && typeof st.power === 'object') st.power.srank = 0; } catch (e) { if (G.DEBUG) throw e; } return st; };
// an old save: remember the standing it already has, silently (no «rose» chip on load)
var _mig = G.DM.migrate; G.DM.migrate = function (s0) { var r = _mig.apply(this, arguments); try { var x = r || s0; if (x && x.pc && x.power && typeof x.power === 'object' && x.power.srank === undefined) x.power.srank = PW.standing(x).rank; } catch (e) { if (G.DEBUG) throw e; } return r; };
var _apply = G.P.apply; G.P.apply = function (st, v) { var ch = _apply.apply(this, arguments); try { if (st && st.pc) PW.track(st, Array.isArray(ch) ? ch : null); } catch (e) { if (G.DEBUG) throw e; } return ch; };
if (G.RL) { var _found = G.RL.found; G.RL.found = function (st) { var r = _found.apply(this, arguments); try { if (r && r.ok) { r.ch = r.ch || []; PW.track(st, r.ch); } } catch (e) { if (G.DEBUG) throw e; } return r; };
  var _dis = G.RL.disband; G.RL.disband = function (st) { var r = _dis.apply(this, arguments); try { if (r && r.ok) { r.ch = r.ch || []; PW.track(st, r.ch); } } catch (e) { if (G.DEBUG) throw e; } return r; }; }
// the endings: a led sect is a cult; a court of the right kind is a guild or a gang; the court's people and treasury count
var _need = G.W.endingNeed; G.W.endingNeed = function (st, e) {
  var miss = _need.apply(this, arguments); try {
    var h = PW.holds(st), n = PW.nums(st), d = st.div || G.DV.make(), kinds = [];
    if (h.org) kinds.push(h.org.kind); if (st.power && st.power.org) kinds.push(st.power.org.kind); if (h.sects.length) kinds.push('cult'); if (h.realm) kinds.push(PW.RKIND[h.realm.kind]);
    var has = function (a) { return kinds.some(function (k) { return a.indexOf(k) >= 0; }); };
    if (e === 'prophet') { miss = miss.filter(function (m) { if (/культ или церковь/.test(m)) return !has(['cult', 'church']); if (/200 последователей/.test(m)) return n.fol < 200 && d.worshippers < 200; return true; }); }
    if (e === 'shadow') { miss = miss.filter(function (m) { if (/гильдия, банда/.test(m)) return !has(['guild', 'gang', 'trade']); if (/казна 5000/.test(m)) return n.gold < 5000; if (/100 людей/.test(m)) return n.fol < 100; return true; }); }
  } catch (x) { if (G.DEBUG) throw x; } return miss;
};
// the master's context: one line for the standing, the summed numbers, what the next rank needs
PW.ctx = function (st) {
  var s = PW.standing(st), p = PW.p(st), n = s.n, a = [];
  // a nobody: one short line (the backup prompt is tight); the rules below matter once the hero leads something
  if (!s.rank && !s.list.length) { a.push('ПОЛОЖЕНИЕ ГЕРОЯ: никто (ни титула, ни своего дела). Сторонников ' + n.fol + ', влияние ' + n.inf + '/100, казна ' + n.gold + '. Ранг 1 требует: ' + (s.next.miss.join(', ') || 'всё есть') + '.'); return a.join(' '); }
  // the essentials first: the backup prompt may cut this line short
  a.push('ПОЛОЖЕНИЕ ГЕРОЯ: ' + (s.rank ? 'ранг ' + s.rank + ' — ' + s.name + (s.head ? ', ' + s.head : '') + (s.titled ? '' : ' (без титула — так зовут люди)') : 'никто — пока ни во главе чего') + '. Не называй героя «никем», если тот во главе чего-то.');
  if (s.list.length) a.push('Владеет и ведёт: ' + s.list.join('; ') + '.');
  a.push('Всего: сторонников ' + n.fol + (n.fol !== (p.followers || 0) ? ' (своих ' + (p.followers || 0) + ', остальные — люди двора, секты, подчинённых)' : '') + ', влияние ' + n.inf + '/100, земель ' + n.ter + ', казна ' + n.gold + (s.holds.realm ? ' (из них казна двора ' + s.holds.realm.gold + ')' : '') + '.');
  if (s.next) a.push('Следующий ранг (' + s.next.rank + ' — ' + s.next.name + ') требует: ' + (s.next.miss.join(', ') || 'всё есть — титул [TITLE] можно дать по сюжету') + '. Без титула ранг выше ' + PW.CAP + ' не поднимается.');
  a.push('Обращайся к герою по положению: люди уже знают, кто перед ними. Ранг — истина движка и считает всё сразу: титулы, своё дело при «Дворе», секту во главе, подчинённые фракции, земли.');
  return a.join(' ');
};
})();
