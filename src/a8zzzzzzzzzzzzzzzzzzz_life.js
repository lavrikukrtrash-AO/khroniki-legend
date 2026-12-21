// a8zzzzzzzzzzzzzzzzzzz_life: v0.9.0 life goes on without the hero.
//  - Every day the land lives: a resident's trouble passes or gets worse (and a new one comes), fortunes rise and fall, neighbours
//    quarrel, adults marry, someone moves to another town, someone dies of old age, fever or a bad road. Every place has its own
//    happenings: a fair (prices fall for three days), a fire, a preacher, wolves at the fence, a new tax, refugees.
//  - The dead stay dead (the death engine knows them; an unmet resident simply is no more); a newcomer — always an adult with a
//    free name, often of the same trade — moves into the empty house a few days later. Those who moved are found where they live now.
//  - News is kept per place. The master sees what changed in a place since the hero was last there («ЖИЗНЬ ИДЁТ») and shows it
//    through talk and the look of the streets; the player reads what the hero has heard on the «Города» screen.
(function () {
var LF = G.LF = {}, FK = G.FK;
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var cut = function (s, n) { return G.PR.cut(String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), n); };
var gf = function (s, g) { return String(s).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, function (a, m, f) { return g === 'f' ? f : m; }); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 60); };
var NN = function (node) { var N = G.MAP.NODES[node]; return N ? N.name : String(node || ''); };
var loc = function (node) { return G.TW ? G.TW.loc(node) : 'в «' + NN(node) + '»'; };
var gen = function (node) { return G.TW ? G.TW.gen(node) : '«' + NN(node) + '»'; };

LF.ensure = function (st) {
  if (!st || !st.pc) return null; var l = st.life;
  if (!l || typeof l !== 'object' || Array.isArray(l)) l = st.life = {};
  ['news', 'heard', 'fair'].forEach(function (k) { if (!l[k] || typeof l[k] !== 'object' || Array.isArray(l[k])) l[k] = {}; });
  if (!Array.isArray(l.q)) l.q = [];
  Object.keys(l.news).forEach(function (k) { if (!G.MAP.NODES[k] || !Array.isArray(l.news[k])) { delete l.news[k]; return; } l.news[k] = l.news[k].filter(function (x) { return x && typeof x.s === 'string'; }).slice(-14).map(function (x) { return { d: Math.floor(+x.d || 1), s: clean(x.s, 200), k: clean(x.k, 10) }; }); });
  Object.keys(l.heard).forEach(function (k) { if (!G.MAP.NODES[k]) delete l.heard[k]; else l.heard[k] = Math.floor(+l.heard[k] || 0); });
  Object.keys(l.fair).forEach(function (k) { if (!G.MAP.NODES[k]) delete l.fair[k]; else l.fair[k] = Math.floor(+l.fair[k] || 0); });
  l.q = l.q.filter(function (x) { return x && G.MAP.NODES[x.node]; }).slice(-20).map(function (x) { return { d: Math.floor(+x.d || 1), node: x.node, rk: clean(x.rk, 20) }; });
  l.last = Math.floor(+l.last || st.day || 1);
  return l;
};
LF.rnd = function (st, d, salt) { return FK.rng(FK.hash((st.seed || 1) + '|life|' + d + '|' + salt))(); };
LF.news = function (st, node, d, s, k) { var l = LF.ensure(st), L = l.news[node] = l.news[node] || []; L.push({ d: d, s: clean(s, 200), k: k || '' }); if (L.length > 14) L.shift(); };
// who is too close to the hero's story to vanish quietly: companions and the court's people
LF.busy = function (st, p) { if (G.PT && G.PT.find && G.PT.find(st, p.n)) return true; if (G.RL && G.RL.postOf && G.RL.postOf(st, p.n)) return true; return false; };

// ---------------------------------------------------------------- a newcomer moves in
LF.make = function (st, node, o) {
  o = o || {}; var f = FK.ensure(st), N = G.MAP.NODES[node]; if (!f || !N) return null;
  var type = N.type, rural = /^(village|hamlet|wilds)$/.test(type), r = FK.rng(FK.hash((st.seed || 1) + '|mk|' + node + '|' + f.p.length + '|' + (st.day || 1)));
  var alive = FK.at(st, node), taken = FK.worldRoles(node), lcs = function (s) { return lc(s.split(' ')[0]).slice(0, 5); };
  var pool = (FK.ROLES[type] || FK.ROLES.village).concat(FK.ROLES[node] || []).map(FK.T).filter(function (T) { return taken.indexOf(lcs(T.m)) < 0 && taken.indexOf(lcs(T.f)) < 0; });
  if (!pool.length) return null; var usedRk = alive.map(function (p) { return p.rk; });
  var T = (o.rk && pool.filter(function (x) { return x.key === o.rk; })[0]) || FK.shuffle(pool.filter(function (x) { return usedRk.indexOf(x.key) < 0; }), r)[0] || pool[Math.floor(r() * pool.length)];
  var g = o.g || (r() < 0.5 ? 'f' : 'm'), first = FK.freeName(st, g, null, 'new|' + node + '|' + f.p.length + '|' + (st.day || 1)); if (!first) return null;
  var pick = function (arr, used, ok) { var c = FK.shuffle(arr, r).filter(function (x) { return used.indexOf(x) < 0 && (!ok || ok(x)); }); return c[0] || arr[Math.floor(r() * arr.length)]; };
  var usedE = f.p.map(function (p) { return p.n.split(' ').slice(1).join(' '); }), e = pick(FK.EPI[g], usedE);
  var tk = pick(FK.TRAIT_KEYS, alive.map(function (p) { return p.tr; })), TR = FK.TRAIT[tk], age = Math.max(18, T.a0 + Math.floor(r() * (T.a1 - T.a0 + 1)));
  var hooks = FK.HOOK.filter(function (h) { return (rural || !FK.HOOK_RURAL.test(h)) && (g === 'f' ? FK.HOOK_M.indexOf(h) < 0 : FK.HOOK_F.indexOf(h) < 0); });
  var regs = N.regions || [N.entry], reg = T.reg && regs.indexOf(T.reg) >= 0 ? T.reg : (N.entry || regs[0]);
  var max = 0; f.p.forEach(function (p) { var m = /_(\d+)$/.exec(p.id); if (p.id.indexOf(node + '_') === 0 && m) max = Math.max(max, +m[1]); });
  var p = { id: node + '_' + (max + 1), node: node, reg: reg, n: first + ' ' + e, f: first, g: g, a: age, r: g === 'f' ? T.f : T.m, rk: T.key, sk: T.sk.slice(),
    lk: pick(FK.LOOK[g], alive.map(function (q) { return q.lk; }), function (x) { return FK.lookFits(x, T, age); }), v: pick(FK.VOICE, alive.map(function (q) { return q.v; })), tr: tk, ch: gf(TR.ru, g), w: gf(TR.w[Math.floor(r() * TR.w.length)], g),
    s: gf(pick(FK.SECRET, alive.map(function (q) { return q.s; }).concat(f.p.map(function (q) { return q.s; }))), g), h: gf(pick(hooks, alive.map(function (q) { return q.h; })), g), k: null, nw: st.day || 1 };
  f.p.push(p); FK._idx = null; FK.index(st); return p;
};

// ---------------------------------------------------------------- what happens
LF.CAUSE_OLD = ['умер{|ла} во сне, от старости', 'слёг{|ла} от простуды и больше не поднял{ся|ась}', 'тихо угас{|ла} — сердце'];
LF.CAUSE = ['умер{|ла} от горячки', 'погиб{|ла} на дороге — разбойники', 'утонул{|а} на переправе', 'погиб{|ла} при пожаре', 'сорвал{ся|ась} с крыши и разбил{ся|ась}', 'умер{|ла} от гнилой раны'];
LF.UP = ['удачно продал{|а} товар', 'получил{|а} наследство от дальней родни', 'взял{|а} выгодный заказ', 'выиграл{|а} тяжбу', 'нашёл{|ла} богатого покупателя'];
LF.DOWN = ['прогорел{|а} на сделке', '{его|её} обокрали', 'у {него|неё} сгорел амбар', 'проиграл{ся|ась} в кости', 'залез{|ла} в долги к ростовщику'];
LF.FEUD = ['из-за долга', 'из-за сплетни', 'из-за наследства', 'из-за разбитой телеги', 'из-за давней обиды', 'из-за места на рынке'];
LF.HAPPEN = {
  city: ['ярмарка: съехались купцы, цены ниже обычного', 'пожар в ремесленном конце — сгорело несколько домов', 'приехал бродячий проповедник и собирает толпы на площади', 'в корчме была драка — двое сидят в колодках', 'объявили новый налог — люди ропщут', 'бродячие артисты дают представления', 'стража ищет вора — по домам идут обыски', 'вздорожал хлеб', 'к воротам пришли беженцы с востока', 'на площади казнили конокрада'],
  village: ['волки задрали скотину у околицы', 'сгорел общинный амбар', 'урожай удался — в корчме гуляют', 'неурожай — люди затягивают пояса', 'пришёл коробейник с товаром: торг у колодца, цены ниже', 'пропала корова — искали всем миром', 'по ночам на дороге видели огни', 'был сход: выбирали, кому чинить мост'],
  monastery: ['к святыне пришли паломники', 'брат-келарь слёг — службы короче', 'ночью в часовне слышали пение без певчих', 'настоятель наложил строгий пост', 'привезли список старой книги — братия спорит над ним']
};
LF.happenList = function (node) { var t = (G.MAP.NODES[node] || {}).type; return t === 'city' || t === 'town' ? LF.HAPPEN.city : t === 'monastery' ? LF.HAPPEN.monastery : t === 'village' || t === 'hamlet' ? LF.HAPPEN.village : null; };
LF.who = function (p) { return p.n + ' (' + p.r + ')'; };
LF.die = function (st, p, d, how) {
  how = gf(how, p.g); p.dead = { d: d, how: how }; var node = FK.nodeOf(p);
  if (FK.met(st, p) && G.DT && G.DT.mark) { var j = Array.isArray(st.journal) ? st.journal.length : 0; var rec = G.DT.mark(st, { name: p.n, how: how });
    if (rec && Array.isArray(st.journal) && st.journal.length > j) st.journal[st.journal.length - 1].s = '† ' + p.n + ' — ' + how + ' (' + NN(node) + ', весть дошла позже). Смерть окончательна.'; }
  if (p.sp) { var s = FK.byId(st, p.sp); if (s) { s.sp = ''; s.k = { to: p.id, t: s.g === 'f' ? 'вдова: муж' : 'вдовец: жена' }; } }
  LF.news(st, node, d, LF.who(p) + ' ' + how + '.', 'death');
  LF.ensure(st).q.push({ d: d + 2 + Math.floor(LF.rnd(st, d, 'q' + p.id) * 7), node: node, rk: p.rk });
};
LF.event = function (st, node, d) {
  var all = FK.at(st, node), free = all.filter(function (p) { return !LF.busy(st, p); }), r = function (s) { return LF.rnd(st, d, node + '|' + s); }, one = function (L, s) { return L[Math.floor(r(s) * L.length)]; };
  var W = []; var add = function (k, w) { if (w > 0) W.push([k, w]); };
  add('resolve', all.some(function (p) { return p.hs !== 'ok'; }) ? 3 : 0); add('worse', all.some(function (p) { return !p.hs; }) ? 2 : 0); add('trouble', all.some(function (p) { return p.hs === 'ok'; }) ? 2 : 0);
  add('fortune', all.length ? 2 : 0); add('feud', all.length >= 3 ? 1 : 0); add('marry', all.filter(function (p) { return !p.sp; }).length >= 2 ? 1 : 0);
  add('move', free.length >= 3 ? 1 : 0); add('accident', free.length >= 3 ? 0.4 : 0); add('happen', LF.happenList(node) ? 3 : 0);
  var tot = W.reduce(function (s, x) { return s + x[1]; }, 0); if (!tot) return null; var x = r('kind') * tot, k = W[W.length - 1][0]; for (var i = 0; i < W.length; i++) { x -= W[i][1]; if (x < 0) { k = W[i][0]; break; } }
  var p;
  if (k === 'resolve') { p = one(all.filter(function (q) { return q.hs !== 'ok'; }), 'p'); p.hs = 'ok'; LF.news(st, node, d, p.n + ': беда позади — «' + cut(p.h, 90) + '» больше не тревожит.', 'life'); }
  else if (k === 'worse') { p = one(all.filter(function (q) { return !q.hs; }), 'p'); p.hs = 'bad'; LF.news(st, node, d, p.n + ': стало хуже — «' + cut(p.h, 90) + '»; ищет помощи.', 'life'); }
  else if (k === 'trouble') { p = one(all.filter(function (q) { return q.hs === 'ok'; }), 'p'); var rural = /^(village|hamlet|wilds)$/.test(G.MAP.NODES[node].type), used = all.map(function (q) { return q.h; });
    var L = FK.HOOK.filter(function (h) { return (rural || !FK.HOOK_RURAL.test(h)) && used.indexOf(gf(h, p.g)) < 0 && (p.g === 'f' ? FK.HOOK_M.indexOf(h) < 0 : FK.HOOK_F.indexOf(h) < 0); }); if (!L.length) return null;
    p.h = gf(one(L, 'h'), p.g); p.hs = ''; LF.news(st, node, d, p.n + ': новая беда — ' + p.h + '.', 'life'); }
  else if (k === 'fortune') { p = one(all, 'p'); var up = (p.wl || 0) <= -2 ? true : (p.wl || 0) >= 2 ? false : r('up') < 0.5; p.wl = G.clamp((p.wl || 0) + (up ? 1 : -1), -2, 2); LF.news(st, node, d, p.n + ' ' + gf(one(up ? LF.UP : LF.DOWN, 'why'), p.g) + ' — дела ' + (up ? 'пошли в гору' : 'плохи') + '.', 'life'); }
  else if (k === 'feud') { var a = one(all, 'a'), b = one(all.filter(function (q) { return q !== a && q.sp !== a.id; }), 'b'); if (!b) return null; a.k = { to: b.id, t: 'в ссоре' }; b.k = { to: a.id, t: 'в ссоре' }; LF.news(st, node, d, a.n + ' и ' + b.n + ' рассорились ' + one(LF.FEUD, 'why') + ' — теперь не здороваются.', 'life'); }
  else if (k === 'marry') { var u = all.filter(function (q) { return !q.sp; }), a2 = one(u, 'a'), b2 = one(u.filter(function (q) { return q !== a2 && q.g !== a2.g; }), 'b'); if (!b2) return null; a2.sp = b2.id; b2.sp = a2.id; a2.k = { to: b2.id, t: 'в браке' }; b2.k = { to: a2.id, t: 'в браке' };
    LF.news(st, node, d, a2.n + ' и ' + b2.n + ' сыграли свадьбу — гуляли всем ' + (/^(city|town)$/.test(G.MAP.NODES[node].type) ? 'концом' : 'селом') + '.', 'life'); }
  else if (k === 'move') { p = one(free.filter(function (q) { return !q.sp; }), 'p'); if (!p) return null; var to = (G.TW ? G.TW.near(node) : []).map(function (n) { return n.id; }).filter(function (id) { return FK.at(st, id).length && (G.TW ? G.TW.settled(id) : true); }); if (!to.length) return null;
    var dest = one(to, 'to'); p.moved = dest === p.node ? undefined : dest; if (!p.moved) delete p.moved; p.reg = G.MAP.NODES[dest].entry;
    LF.news(st, node, d, LF.who(p) + ' перебрал' + (p.g === 'f' ? 'ась' : 'ся') + ' отсюда — теперь живёт ' + loc(dest) + '.', 'move'); LF.news(st, dest, d, p.n + ' перебрал' + (p.g === 'f' ? 'ась' : 'ся') + ' сюда из ' + gen(node) + ' — ' + p.r + '.', 'move');
    LF.ensure(st).q.push({ d: d + 3 + Math.floor(r('qd') * 6), node: node, rk: p.rk }); }
  else if (k === 'accident') { p = one(free, 'p'); LF.die(st, p, d, one(LF.CAUSE, 'how')); }
  else if (k === 'happen') { var h = one(LF.happenList(node), 'h'); LF.news(st, node, d, h.charAt(0).toUpperCase() + h.slice(1) + '.', 'town'); if (/цены ниже/.test(h)) LF.ensure(st).fair[node] = d + 3; }
  return k;
};
LF.dayPass = function (st, d) {
  var l = LF.ensure(st), plague = G.QL && G.QL.plagueOn && G.QL.plagueOn(st);
  Object.keys(G.MAP.NODES).forEach(function (node) {
    var all = FK.at(st, node); if (!all.length) return;
    all.forEach(function (p) { if (LF.busy(st, p)) return; var pd = p.a >= 70 ? 0.003 : p.a >= 60 ? 0.0015 : 0.0003; if (plague && (node === 'velgrad' || node === 'olkhovka')) pd += 0.001; if (FK.met(st, p)) pd *= 0.5;
      if (LF.rnd(st, d, 'die|' + p.id) < pd) { var CL = p.a >= 60 ? LF.CAUSE_OLD : plague && (node === 'velgrad' || node === 'olkhovka') ? ['умер{|ла} от мора', 'умер{|ла} от горячки'] : LF.CAUSE.slice(0, 2).concat(LF.CAUSE.slice(5)); LF.die(st, p, d, CL[Math.floor(LF.rnd(st, d, 'how|' + p.id) * CL.length)]); } });
    var t = G.MAP.NODES[node].type, ch = t === 'city' ? 0.09 : t === 'town' ? 0.08 : 0.06; if (LF.rnd(st, d, 'ev|' + node) < ch) LF.event(st, node, d);
  });
  var due = l.q.filter(function (x) { return x.d <= d; }); l.q = l.q.filter(function (x) { return x.d > d; });
  due.forEach(function (x) { if (FK.at(st, x.node).length >= (FK.COUNT_NODE[x.node] || FK.COUNT[G.MAP.NODES[x.node].type] || 3) + 1) return; var p = LF.make(st, x.node, { rk: x.rk }); if (p) LF.news(st, x.node, d, 'Поселил' + (p.g === 'f' ? 'ась новая жительница' : 'ся новый житель') + ': ' + p.n + ', ' + p.r + ', ' + p.a + ' ' + G.plural(p.a, 'год', 'года', 'лет') + '.', 'new'); });
  if (d % 365 === 0) FK.ensure(st).p.forEach(function (p) { if (!FK.dead(st, p)) p.a++; });
  Object.keys(l.fair).forEach(function (k) { if (l.fair[k] < d) delete l.fair[k]; });
};
LF.sync = function (st) { var l = LF.ensure(st); if (!l || !st.folk) return; var day = st.day || 1; if (l.last >= day) return; var from = Math.max(l.last + 1, day - 40); for (var d = from; d <= day; d++) LF.dayPass(st, d); l.last = day; };
LF.unheard = function (st, node) { var l = LF.ensure(st); return (l.news[node] || []).filter(function (x) { return x.d > (l.heard[node] || 0); }); };
LF.heard = function (st, node) { var l = LF.ensure(st); return (l.news[node] || []).filter(function (x) { return x.d <= (l.heard[node] || 0); }); };

// ---------------------------------------------------------------- hooks
if (G.TR) { var _mods = G.TR.mods; G.TR.mods = function (st) { var m = _mods.apply(this, arguments); try { var l = st && st.life, node = G.MAP.here(st); if (l && l.fair && l.fair[node] >= (st.day || 1)) { m.repF *= 0.9; m.fair = true; } } catch (e) { if (G.DEBUG) throw e; } return m; }; }
var _apply = G.P.apply; G.P.apply = function (st, v) { var ch = _apply.apply(this, arguments); try { if (st && st.pc && st.folk) { LF.sync(st); var node = G.MAP.here(st); LF.ensure(st).heard[node] = st.day || 1; } } catch (e) { if (G.DEBUG) throw e; } return ch; };
var _tick = G.DM.tick; G.DM.tick = function (st) { var r = _tick.apply(this, arguments); try { if (st && st.pc && st.folk) LF.sync(st); } catch (e) { if (G.DEBUG) throw e; } return r; };
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { var l = LF.ensure(st); l.last = st.day || 1; l.heard[G.MAP.here(st)] = st.day || 1; } catch (e) { if (G.DEBUG) throw e; } return st; };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { var had = !!r.life; var l = LF.ensure(r); if (!had) { l.last = r.day || 1; Object.keys((r.map && r.map.visited) || {}).forEach(function (k) { if (G.MAP.NODES[k]) l.heard[k] = r.day || 1; }); } } } catch (e) { if (G.DEBUG) throw e; } return r; };
LF.block = function (st) {
  var node = G.MAP.here(st), l = LF.ensure(st); if (!l) return ''; var un = LF.unheard(st, node), L = [];
  if (!un.length && !(l.fair[node] >= (st.day || 1))) return '';
  var away = l.heard[node] ? (st.day || 1) - l.heard[node] : 0;
  L.push('ЖИЗНЬ ИДЁТ — ' + NN(node) + ' (' + (l.heard[node] ? 'что изменилось здесь' + (away >= 2 ? ' за ' + away + ' ' + G.plural(away, 'день', 'дня', 'дней') + ' без героя' : '') : 'что здесь случилось недавно') + '; герой этого ещё не знает — покажи через разговоры, вид улиц и людей, не списком):');
  un.slice(-6).forEach(function (x) { L.push('• день ' + x.d + ': ' + x.s); });
  if (l.fair[node] >= (st.day || 1)) L.push('• Сейчас здесь ярмарка/торг: цены у торговцев ниже на десятую часть (до дня ' + l.fair[node] + ').');
  return G.PR.cut(L.join('\n'), 1100);
};
LF.lite = function (st) { var node = G.MAP.here(st), un = LF.unheard(st, node); return un.length ? cut('НОВОСТИ ЗДЕСЬ (герой ещё не слышал): ' + un.slice(-3).map(function (x) { return x.s; }).join(' '), 230) : ''; };
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = LF.block(st); if (b) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
G.PR.LITE_EXTRA = (G.PR.LITE_EXTRA || []).concat([function (st) { return LF.lite(st); }]);
LF.DOC = [
'',
'## ЖИЗНЬ ИДЁТ БЕЗ ГЕРОЯ',
'- Мир живёт сам: жители умирают, переезжают, женятся, ссорятся, богатеют и разоряются, их беды проходят или становятся хуже; на место ушедших приходят новые взрослые люди. Блок «ЖИЗНЬ ИДЁТ» — что изменилось в этом месте, пока героя не было: покажи это через разговоры, вид улиц и людей, а не списком.',
'- Умерших не воскрешай. Переехавший живёт теперь в новом месте (так и в «ЖИТЕЛИ»). Ярмарка, пожар, новый налог — живые подробности места на ближайшие ходы.'
].join('\n');
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + LF.DOC;
if (G.CX && G.CX.RULES) G.CX.RULES.push(['life', 'Жизнь идёт без героя', ['Мир не стоит на месте, пока ты в пути: жители стареют и умирают, вдовеют, женятся, ссорятся, богатеют и разоряются, переезжают в соседние города; на место ушедших приходят новые люди со своими именами и ремёслами. Беды жителей проходят сами — или становятся хуже, если никто не помог.', 'У мест свои события: пожары, ярмарки (у торговцев дешевле), беженцы, проповедники, неурожаи. Спутники и слуги двора не исчезают случайно; смерть знакомого — окончательна.', 'Новости узнаёшь, когда возвращаешься: мастер расскажет, что изменилось, а услышанное попадает в «🏙 Города» → «Вести».']]);
})();
