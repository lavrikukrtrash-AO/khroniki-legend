// a8zzzzzzzzzzzzzzzzzzzzz_games: v0.9.0 tavern games with the people of the place.
//  - Four games in any town's or village's tavern (and in the court's own tavern at its seat): dice (three dice, re-roll any once;
//    a triple beats a straight, a straight a pair, a pair the sum; a sleight-of-hand cheat that may be caught), arm-wrestling
//    (push / surge / hold, strength against stamina), the drinking contest (mug after mug, Constitution against a rising DC) and
//    tales (three stories for the room: every place has a taste — scary, funny, heroic, sad or tall tales).
//  - The opponents are the residents who live there; their trade, skills, age and character set how good they are, their means
//    how much they can lose (three games a day each). A first game is a first meeting. Stakes: gold, or a favour — the loser owes
//    the winner a service (a resident who owes the hero is easier to bring to the court).
//  - A big win or a room won over makes the hero known in the town; a cheat caught is fraud: a fine, the town's scorn, a furious
//    opponent. The master hears every result. The player opens the tavern from the menu or just types «сыграю в кости»; the master
//    can bring a game into the story with [GAME kind=… vs="Имя"].
(function () {
var TG = G.TG = {}, FK = G.FK;
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var gf = function (s, g) { return String(s).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, function (a, m, f) { return g === 'f' ? f : m; }); };
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); };
var d6 = function () { return 1 + Math.floor(TG.rnd() * 6); }, d20 = function () { return 1 + Math.floor(TG.rnd() * 20); };
TG.rnd = function () { return G.rng(); };
var fm = function (F, i) { var a = FK.forms(F); return a[i] || F; };

TG.KINDS = {
  dice: { ru: 'Кости', icon: '🎲', fx: 'по три кости, перебросить любые один раз; тройка бьёт стрит, стрит — пару, пара — сумму. Можно схитрить.' },
  arm: { ru: 'На локтях', icon: '💪', fx: 'кто кого пережмёт: давить, рвануть или держать — сила против выносливости.' },
  drink: { ru: 'Кто кого перепьёт', icon: '🍺', fx: 'кружка за кружкой, каждая крепче; кто первым поплыл — проиграл.' },
  tale: { ru: 'Байки', icon: '🗣', fx: 'три байки на суд корчмы; у каждого места свой вкус — угадай его.' }
};
TG.KIND_KEYS = Object.keys(TG.KINDS);
TG.TALES = { scary: 'Страшная', funny: 'Смешная', heroic: 'Героическая', sad: 'Жалостливая', tall: 'Небылица' };
TG.TALE_KEYS = Object.keys(TG.TALES);
TG.STAKES = [1, 5, 10, 20, 50];
TG.ensure = function (st) {
  if (!st || !st.pc) return null; var g = st.games; if (!g || typeof g !== 'object' || Array.isArray(g)) g = st.games = {};
  ['n', 'lost', 'fame', 'owe', 'debt'].forEach(function (k) { if (!g[k] || typeof g[k] !== 'object' || Array.isArray(g[k])) g[k] = {}; }); if (!Array.isArray(g.log)) g.log = [];
  if (g.d !== (st.day || 1)) { g.d = st.day || 1; g.n = {}; g.lost = {}; }
  Object.keys(g.owe).forEach(function (k) { g.owe[k] = Math.floor(+g.owe[k] || 1); }); Object.keys(g.debt).forEach(function (k) { g.debt[k] = Math.floor(+g.debt[k] || 1); });
  g.log = g.log.filter(function (x) { return x && typeof x.s === 'string'; }).slice(-30).map(function (x) { return { d: Math.floor(+x.d || 1), t: Math.floor(+x.t || 0), s: clean(x.s, 200) }; });
  if (st.game && (typeof st.game !== 'object' || !own(TG.KINDS, st.game.kind))) st.game = null;
  return g;
};
// where can the hero play: {ok, why, node, name}
TG.where = function (st) {
  if (!st || !st.pc) return { ok: false, why: 'нет героя' }; if (st.combat) return { ok: false, why: 'идёт бой' }; if (st.scene) return { ok: false, why: 'не сейчас' }; if (st.ended) return { ok: false, why: 'игра окончена' };
  var node = G.MAP.here(st), N = G.MAP.NODES[node], R = G.RL && G.RL.get(st), home = R && R.seat === node && G.HQ && G.HQ.lv(st, 'tavern');
  if (!N || (!/^(city|town|village|hamlet)$/.test(N.type) && !home)) return { ok: false, why: N && N.type === 'monastery' ? 'в обители не играют на деньги' : 'здесь нет корчмы' };
  if (G.TW) { var t = G.TW.ensure(st); if (t.alert && t.alert.node === node) return { ok: false, why: 'стража узнала тебя — не до игр' }; if (G.TW.fame(st, node) <= -5) return { ok: false, why: 'с тобой тут за один стол не сядут (дурная слава)' }; }
  var v = G.CT && G.CT.list ? (G.CT.list(st, node) || []).filter(function (x) { return x && x.kind === 'tavern'; })[0] : null;
  return { ok: true, node: node, name: home && !v ? 'трактир при штабе «' + R.name + '»' : v ? v.name : 'корчма' };
};
// how good a resident is at a game: −1…5
TG.ROLE = { arm: /(кузн|молотоб|грузч|мельни|солдат|страж|охотни|лесоруб|бондар|плотник|возчи|углежог|рудокоп|каменщ|наёмн|наемн|кожевн)/, drink: /(кабатч|корчмар|трактирщ|пивовар|винокур|солдат|наёмн|наемн|возчи|лодочн|перевозчи)/, tale: /(сказител|глашат|кабатч|корчмар|скомор|кукольн|бард|певун|певиц|гусляр|паломн|нищ)/, dice: /(вор|игрок|шулер|скупщ|контрабанд|наёмн|наемн|солдат)/ };
TG.stat = function (p, kind) {
  var sk = p.sk || [], s = 0, a = p.a || 30, tr = p.tr || '';
  if (kind === 'arm') { if (sk.indexOf('war') >= 0) s += 2; if (sk.indexOf('craft') >= 0 || sk.indexOf('land') >= 0) s += 1; if (TG.ROLE.arm.test(lc(p.r))) s += 1; if (a > 65) s -= 2; else if (a > 55) s -= 1; }
  if (kind === 'drink') { if (TG.ROLE.drink.test(lc(p.r))) s += 2; if (tr === 'drink') s += 3; if (tr === 'pious') s -= 1; if (a > 60) s -= 1; }
  if (kind === 'tale') { if (sk.indexOf('talk') >= 0) s += 2; if (sk.indexOf('lore') >= 0) s += 1; if (TG.ROLE.tale.test(lc(p.r))) s += 2; if (tr === 'grim') s -= 1; if (tr === 'curious') s += 1; }
  if (kind === 'dice') { if (sk.indexOf('shadow') >= 0) s += 2; if (TG.ROLE.dice.test(lc(p.r))) s += 1; if (tr === 'sly') s += 1; }
  return G.clamp(s, -1, 5);
};
TG.purse = function (st, p) { var g = TG.ensure(st), base = 12 + ((p.sk || []).indexOf('coin') >= 0 ? 25 : 0) + (p.wl || 0) * 10 + (/(купец|купч|ростовщ|ювелир|гильд)/.test(lc(p.r)) ? 30 : 0); return Math.max(0, Math.max(3, base) - (g.lost[p.id] || 0)); };
TG.left = function (st, p) { var g = TG.ensure(st); return Math.max(0, 3 - (g.n[p.id] || 0)); };
TG.opps = function (st) { var w = TG.where(st); if (!w.ok || !st.folk) return []; return FK.at(st, w.node).filter(function (p) { return !(G.PT && G.PT.find && G.PT.find(st, p.n)); }); };
// would they play: '' or the reason not to
TG.refuse = function (st, p, stake) {
  if (!TG.left(st, p)) return p.f + ' на сегодня наиграл' + (p.g === 'f' ? 'ась' : 'ся');
  var rel = FK.rel(st, p).rel; if (rel <= -3) return p.f + ' не сядет с тобой за один стол';
  if (stake && stake.gold) { var pr = TG.purse(st, p); if (pr < stake.gold) return pr ? p.f + ' может поставить не больше ' + pr + ' зол.' : 'у ' + fm(p.f, 1) + ' сегодня нет денег на игру'; if ((st.pc.gold || 0) < stake.gold) return 'у тебя нет ' + stake.gold + ' зол.'; }
  if (stake && stake.favor && rel < 0) return p.f + ' не станет играть с тобой на услугу';
  return '';
};
TG.taste = function (st, node) { var h = FK.hash((st.seed || 1) + '|taste|' + node), K = TG.TALE_KEYS, like = K[h % K.length], dis = K[(h >>> 4) % K.length]; if (dis === like) dis = K[(K.indexOf(like) + 2) % K.length]; return { like: like, dis: dis }; };

// ---------------------------------------------------------------- a match
TG.open = function (st, kind, id, stake) {
  var w = TG.where(st); if (!w.ok) return { ok: false, why: w.why }; if (!own(TG.KINDS, kind)) return { ok: false, why: 'нет такой игры' };
  var p = FK.byId(st, id); if (!p || FK.dead(st, p) || FK.nodeOf(p) !== w.node) return { ok: false, why: 'этого человека здесь нет' };
  stake = stake && stake.favor ? { favor: 1 } : { gold: Math.max(1, Math.floor(+(stake && stake.gold) || 1)) }; var why = TG.refuse(st, p, stake); if (why) return { ok: false, why: why };
  if (st.game && !st.game.done) return { ok: false, why: 'сначала доиграй начатое' };
  var c = st.pc, g = { kind: kind, opp: p.id, stake: stake, node: w.node, t: st.turn || 0, done: false, log: [] };
  if (kind === 'dice') { g.h = [d6(), d6(), d6()]; g.o = null; g.ph = 'reroll'; g.log.push('Ты бросаешь: ' + g.h.join(' · ') + ' — ' + TG.dname(g.h)); }
  if (kind === 'arm') { g.pos = 0; g.hs = Math.max(2, 3 + G.E.abilMod(c, 'con')); g.os = Math.max(2, 3 + Math.ceil(TG.stat(p, 'arm') / 2)); g.r = 0; g.log.push('Локти на стол, ладонь в ладонь. ' + p.f + ' смотрит тебе в глаза.'); }
  if (kind === 'drink') { g.r = 0; g.hh = 0; g.oh = 0; g.log.push('Кабатчик ставит две кружки. Начали.'); }
  if (kind === 'tale') { g.r = 0; g.hw = 0; g.ow = 0; g.last = ''; g.taste = TG.taste(st, w.node); g.log.push('Корчма затихает: послушаем, кто складнее врёт.'); }
  var G0 = TG.ensure(st); G0.n[p.id] = (G0.n[p.id] || 0) + 1; st.game = g;
  if (!FK.met(st, p)) { FK.touch(st, p); G.NP.markMet(st, p.n, p.r); g.meet = 1; }
  return { ok: true, g: g };
};
TG.opp = function (st, g) { return FK.byId(st, (g || st.game).opp); };
TG.dscore = function (d) { var s = d.slice().sort(function (a, b) { return a - b; }); if (s[0] === s[2]) return 3000 + s[0]; if (s[1] === s[0] + 1 && s[2] === s[1] + 1) return 2000 + s[2]; if (s[0] === s[1] || s[1] === s[2]) { var pf = s[1], k = s[0] === s[1] ? s[2] : s[0]; return 1000 + pf * 10 + k; } return s[0] + s[1] + s[2]; };
TG.dname = function (d) { var v = TG.dscore(d); return v >= 3000 ? 'тройка!' : v >= 2000 ? 'стрит' : v >= 1000 ? 'пара ' + Math.floor((v - 1000) / 10) : 'сумма ' + v; };
// the player's move; arg: dice — {mask:[b,b,b], cheat}; arm — 'push'|'surge'|'hold'; drink — 'drink'|'bottoms'|'quit'; tale — a tale key
TG.act = function (st, a, arg) {
  var g = st.game; if (!g || g.done) return { ok: false, why: 'игра не начата' }; var p = TG.opp(st, g), c = st.pc; if (!p) { st.game = null; return { ok: false, why: 'соперник ушёл' }; }
  var L = function (s) { g.log.push(s); if (g.log.length > 24) g.log.shift(); };
  if (a === 'quit') { L('Ты сдаёшься.'); return TG.finish(st, g, -1); }
  if (g.kind === 'dice') {
    var mask = (arg && arg.mask) || [false, false, false], cheat = !!(arg && arg.cheat) && mask.some(Boolean);
    if (a === 'reroll' && mask.some(Boolean)) {
      if (cheat) { var dc = 10 + 2 * Math.max(0, TG.stat(p, 'dice')), roll = d20(), tot = roll + G.E.skillMod(c, 'sleight'); g.cheat = 1; if (roll === 1 || tot <= dc - 5) { g.caught = 1; L('Ты подменяешь кость — но ' + p.f + ' перехватывает твою руку: «Шулер!»'); return TG.finish(st, g, -1); } }
      g.h = g.h.map(function (v, i) { if (!mask[i]) return v; var x = d6(); if (cheat) x = Math.max(x, d6(), 4); return x; }); L('Перебрасываешь: ' + g.h.join(' · ') + ' — ' + TG.dname(g.h) + (cheat ? ' (рука не дрогнула)' : ''));
    } else L('Оставляешь как есть: ' + TG.dname(g.h) + '.');
    // the opponent: roll, then re-roll what does not fit
    var o = [d6(), d6(), d6()], sc = TG.dscore(o), oc = (p.tr === 'sly' || TG.stat(p, 'dice') >= 3) && TG.rnd() < 0.25;
    if (sc < 2000) { var s = o.slice().sort(function (x, y) { return x - y; }), pairF = s[0] === s[1] ? s[0] : s[1] === s[2] ? s[1] : 0; o = o.map(function (v) { if (pairF ? v !== pairF : v < 4) { var x = d6(); return oc ? Math.max(x, d6()) : x; } return v; }); }
    g.o = o; L(p.f + ' бросает: ' + o.join(' · ') + ' — ' + TG.dname(o));
    if (oc) { var per = 10 + G.E.skillMod(c, 'perception'); if (per + d20() / 4 >= 13 + TG.stat(p, 'dice')) { g.oppCaught = 1; L('Ты замечаешь, как ' + p.f + ' прячет в рукаве лишнюю кость. Корчма гудит: ставка твоя.'); return TG.finish(st, g, 1); } }
    var hs = TG.dscore(g.h), os = TG.dscore(g.o); return TG.finish(st, g, hs > os ? 1 : hs < os ? -1 : 0);
  }
  if (g.kind === 'arm') {
    if (!/^(push|surge|hold)$/.test(a)) return { ok: false, why: 'давить, рвануть или держать?' }; g.r++;
    var oa = g.os >= 2 && g.pos >= 2 ? 'surge' : g.os <= 1 ? 'hold' : TG.rnd() < 0.25 ? 'surge' : 'push';
    var mod = function (x, sta) { return (x === 'surge' ? 4 : x === 'hold' ? 2 : 0) + (sta <= 0 ? -3 : 0); };
    var hr = d20() + G.E.skillMod(c, 'athletics') + mod(a, g.hs), orr = d20() + TG.stat(p, 'arm') + mod(oa, g.os), diff = hr - orr;
    g.hs = a === 'surge' ? g.hs - 2 : a === 'hold' ? Math.min(g.hs + 1, 6) : g.hs - 1; g.os = oa === 'surge' ? g.os - 2 : oa === 'hold' ? Math.min(g.os + 1, 6) : g.os - 1;
    var mv = diff >= 8 ? 2 : diff >= 1 ? 1 : diff <= -8 ? -2 : diff <= -1 ? -1 : 0;
    if (a === 'hold' && mv > 0 && diff < 5) mv = 0; if (a === 'hold' && mv < -1) mv = -1; if (oa === 'hold' && mv < 0 && diff > -5) mv = 0; if (oa === 'hold' && mv > 1) mv = 1;
    if (a === 'surge' && diff < 0) mv -= 1; if (oa === 'surge' && diff > 0) mv += 1;
    g.pos = G.clamp(g.pos + mv, -5, 5); var W = { push: 'давишь', surge: 'рвёшь изо всех сил', hold: 'держишь' }, OW = { push: 'давит', surge: 'рвёт', hold: 'держит' };
    L('Ты ' + W[a] + ', ' + p.f + ' ' + OW[oa] + ' — ' + (mv > 0 ? 'рука соперника клонится' : mv < 0 ? 'твоя рука клонится' : 'ни с места') + ' (' + (g.pos > 0 ? '+' : '') + g.pos + ').');
    if (g.pos >= 5) { L('Рука ' + fm(p.f, 1) + ' ложится на стол!'); return TG.finish(st, g, 1); } if (g.pos <= -5) { L('Твоя рука ложится на стол.'); return TG.finish(st, g, -1); }
    if (g.r >= 8) { L('Оба выдохлись. ' + (g.pos > 0 ? 'Корчма отдаёт победу тебе.' : g.pos < 0 ? 'Корчма отдаёт победу ' + fm(p.f, 2) + '.' : 'Ничья.')); return TG.finish(st, g, g.pos > 0 ? 1 : g.pos < 0 ? -1 : 0); }
    return { ok: true, g: g };
  }
  if (g.kind === 'drink') {
    if (!/^(drink|bottoms)$/.test(a)) return { ok: false, why: 'пить или сдаться?' }; g.r++; var dc2 = 8 + 2 * g.r + (a === 'bottoms' ? 3 : 0);
    var h1 = d20() + G.E.saveMod(c, 'con'), o1 = d20() + TG.stat(p, 'drink'); if (h1 < dc2) g.hh += h1 <= dc2 - 10 ? 2 : 1; if (o1 < dc2) g.oh += o1 <= dc2 - 10 ? 2 : 1;
    var lv = function (x, f) { return x <= 0 ? (f ? 'трезва' : 'трезв') : x === 1 ? (f ? 'захмелела' : 'захмелел') : x === 2 ? 'плывёт' : 'под столом'; };
    L('Кружка ' + g.r + (a === 'bottoms' ? ' залпом' : '') + ': ты — ' + lv(g.hh, c.gender === 'f') + ', ' + p.f + ' — ' + lv(g.oh, p.g === 'f') + '.');
    if (g.hh >= 3 || g.oh >= 3 || g.r >= 10) { var res = g.hh >= 3 && g.oh >= 3 ? (g.hh === g.oh ? 0 : g.hh < g.oh ? 1 : -1) : g.oh >= 3 ? 1 : g.hh >= 3 ? -1 : (g.hh < g.oh ? 1 : g.hh > g.oh ? -1 : 0); if (res > 0) L(p.f + ' сползает под стол.'); else if (res < 0) L('Пол качается — ты проиграл' + (c.gender === 'f' ? 'а' : '') + '.'); else L('Оба под столом — ничья.'); return TG.finish(st, g, res); }
    return { ok: true, g: g };
  }
  if (g.kind === 'tale') {
    if (!own(TG.TALES, a)) return { ok: false, why: 'какую байку?' }; g.r++;
    var T = g.taste, ot = TG.rnd() < 0.55 ? T.like : TG.TALE_KEYS[Math.floor(TG.rnd() * TG.TALE_KEYS.length)];
    var hb = d20() + G.E.skillMod(c, 'performance') + (a === T.like ? 3 : a === T.dis ? -3 : 0) + (a === g.last ? -2 : 0), ob = d20() + TG.stat(p, 'tale') + (ot === T.like ? 3 : ot === T.dis ? -3 : 0); g.last = a;
    var react = function (x) { return x >= 22 ? 'корчма ревёт от восторга' : x >= 16 ? 'слушают, затаив дыхание' : x >= 10 ? 'кивают' : 'зевают и стучат кружками'; };
    if (hb > ob) g.hw++; else if (ob > hb) g.ow++;
    L('Твоя байка (' + TG.TALES[a].toLowerCase() + '): ' + react(hb) + '. ' + p.f + ' (' + TG.TALES[ot].toLowerCase() + '): ' + react(ob) + '. ' + (hb > ob ? 'Круг за тобой.' : ob > hb ? 'Круг за ' + fm(p.f, 4) + '.' : 'Поровну.'));
    if (a === T.like) g.liked = (g.liked || 0) + 1;
    if (g.r >= 3) return TG.finish(st, g, g.hw > g.ow ? 1 : g.hw < g.ow ? -1 : 0);
    return { ok: true, g: g };
  }
  return { ok: false, why: '?' };
};
// res: 1 the hero won, −1 lost, 0 a draw
TG.finish = function (st, g, res) {
  var p = TG.opp(st, g), c = st.pc, GS = TG.ensure(st), K = TG.KINDS[g.kind], stake = g.stake, out = [], node = g.node, fg = p.g === 'f';
  g.done = true; g.res = res;
  if (stake.gold) { if (res > 0) { c.gold = (c.gold || 0) + stake.gold; GS.lost[p.id] = (GS.lost[p.id] || 0) + stake.gold; out.push('+' + stake.gold + ' зол.'); } else if (res < 0) { var pay = Math.min(c.gold || 0, stake.gold); c.gold = (c.gold || 0) - pay; GS.lost[p.id] = (GS.lost[p.id] || 0) - pay; out.push('−' + pay + ' зол.'); } }
  if (stake.favor && res > 0) { GS.owe[p.n] = st.day || 1; out.push(p.f + ' долж' + (fg ? 'на' : 'ен') + ' тебе услугу'); }
  if (stake.favor && res < 0) { GS.debt[p.n] = st.day || 1; out.push('ты долж' + (c.gender === 'f' ? 'на' : 'ен') + ' услугу ' + fm(p.f, 2)); if (G.SG && G.SG.add) G.SG.add(st, { s: 'Проигран спор в корчме: герой должен услугу ' + p.n, kind: 'debt', who: p.n, src: 'engine' }); }
  var dr = 0; if (g.caught) dr = -3; else if (g.oppCaught) dr = -1; else if (res > 0) dr = p.tr === 'proud' ? -1 : p.tr === 'kind' ? 1 : 0; else if (res < 0) dr = p.tr === 'grim' ? 0 : 1; else dr = 1;
  if (dr && st.minor && st.minor[p.n]) { st.minor[p.n].rel = G.clamp((st.minor[p.n].rel || 0) + dr, -10, 10); out.push('отношение ' + G.sgn(dr)); }
  if (g.caught && G.TW) { G.TW.crime(st, 'fraud', { node: node, seen: true, v: p.n }); G.TW.addFame(st, node, -1, 'пойман{|а} на шулерстве'.replace(/\{\|а\}/, c.gender === 'f' ? 'а' : ''), { free: true }); out.push('пойман' + (c.gender === 'f' ? 'а' : '') + ' на шулерстве: штраф и дурная слава'); }
  var big = res > 0 && !g.caught && ((stake.gold || 0) >= 20 || (g.kind === 'tale' && (g.liked || 0) >= 2)); if (big && G.TW && GS.fame[node] !== (st.day || 1)) { GS.fame[node] = st.day || 1; G.TW.addFame(st, node, 1, g.kind === 'tale' ? 'перебайкал{|а} всю корчму'.replace(/\{\|а\}/, c.gender === 'f' ? 'а' : '') : 'громкая победа в корчме (' + K.ru.toLowerCase() + ')', { free: true, spread: false }); out.push('о тебе заговорили'); }
  if (g.kind === 'drink' && g.hh >= 2) { st.tipsy = (st.turn || 0) + 3; out.push('ты навеселе'); }
  var verb = res > 0 ? 'выиграл' + (c.gender === 'f' ? 'а' : '') : res < 0 ? 'проиграл' + (c.gender === 'f' ? 'а' : '') : 'сыграл' + (c.gender === 'f' ? 'а' : '') + ' вничью';
  var line = K.ru + ' · ' + p.n + ' (' + (stake.favor ? 'на услугу' : stake.gold + ' зол.') + '): ' + verb + (out.length ? ' — ' + out.join(', ') : '');
  GS.log.push({ d: st.day || 1, t: st.turn || 0, s: line }); if (GS.log.length > 30) GS.log.shift();
  st.log.push({ t: 'sys', s: K.icon + ' ' + line });
  st.history.push({ role: 'user', content: '[ДВИЖОК] Игра в корчме — «' + K.ru + '» ' + (stake.favor ? 'на услугу' : 'на ' + stake.gold + ' зол.') + '; соперник: ' + p.n + ' (' + p.r + '). Итог: ' + (c.gender === 'f' ? 'героиня ' : 'герой ') + verb + '.' + (g.caught ? ' Героя поймали на шулерстве: ' + p.f + ' в ярости, корчма шумит — может дойти до драки.' : '') + (g.oppCaught ? ' ' + p.f + ' попал' + (fg ? 'ась' : 'ся') + ' на жульничестве.' : '') + (g.meet ? ' Так они и познакомились.' : '') + ' Покажи это коротко, если уместно.' });
  return { ok: true, g: g, res: res, line: line };
};
TG.close = function (st) { if (st.game && !st.game.done) { var r = TG.act(st, 'quit'); st.game = null; return r; } st.game = null; return { ok: true }; };

// ---------------------------------------------------------------- the player's words and the master's tag
TG.WANT = [['dice', /(сыгра\S*|играю|играть|перекин\S*|метн\S*|бросим|партию)[^.!?]{0,25}(кост[ия]|в кост|зернь)|\bв кости\b/], ['arm', /(на локтях|армрестл|на руках побор|побороться на руках|кто кого пережм|пережать руку)/], ['drink', /(кто кого перепь|перепить|(^|[^а-я])перепь(ю|ешь|ем|ете)|пить на спор|выпить на спор|на спор выпь|пить наперегонки|состязани\S* в выпивк)/], ['tale', /(травить байки|байками|состязани\S* рассказчик|кто лучше расскажет|кто складнее соврёт|кто складнее соврет|рассказать байку на спор)/]];
TG.wants = function (text) { var s = lc(text); if (G.AG && G.AG.risky && G.AG.risky(s)) return null; for (var i = 0; i < TG.WANT.length; i++) if (TG.WANT[i][1].test(s)) return TG.WANT[i][0]; if (/(сыграть|поиграть|сыграю|сыграем)[^.!?]{0,20}(в корчм|в таверн|в трактир|на деньги)/.test(s)) return 'any'; return null; };
TG.vsIn = function (st, text) { var w = TG.where(st); if (!w.ok) return ''; var out = ''; FK.at(st, w.node).forEach(function (p) { if (!out && FK.nameRe(p.f).test(String(text || ''))) out = p.id; }); return out; };
var _player = G.DM.player; G.DM.player = async function (st, text, hooks) {
  try { if (st && st.pc && !st.combat && !st.scene && !st.pendingRoll && !st.ended) { var k = TG.wants(text), w = k ? TG.where(st) : null;
      if (k && w.ok) { st.undo = G.DM.snapshot(st); st.lastInput = String(text).trim().slice(0, 1200); st.log.push({ t: 'pl', s: st.lastInput }); st.gameOpen = { kind: k === 'any' ? '' : k, vs: TG.vsIn(st, text) }; st.log.push({ t: 'sys', s: '🎲 ' + w.name.charAt(0).toUpperCase() + w.name.slice(1) + ': можно сыграть.' }); return { ok: true, game: true }; } } } catch (e) { if (G.DEBUG) throw e; }
  return _player.apply(this, arguments);
};
G.P.TAGS.GAME = 'GAME'; G.P.TAGS['ИГРА'] = 'GAME'; G.P._tn = null;
var _val = G.P.validate; G.P.validate = function (st, tags, opts) {
  var out = _val.apply(this, arguments);
  try { if (st && st.pc && out) { var n = 0; (tags || []).forEach(function (t) { if (t.tag !== 'GAME') return; var a = t.args || { _pos: [] }, pos = (a._pos || []).filter(function (x) { return !/=/.test(x); }); if (++n > 1) return;
      var w = TG.where(st); if (!w.ok) { out.rejected.push('GAME: ' + w.why); return; } var kk = lc(a.kind || a.игра || pos[0] || ''), k = own(TG.KINDS, kk) ? kk : /кост/.test(kk) ? 'dice' : /лок|рук|арм/.test(kk) ? 'arm' : /пь|пив|выпив/.test(kk) ? 'drink' : /байк|сказ/.test(kk) ? 'tale' : '';
      var vs = clean(a.vs || a.with || a.с || a.кто || pos[1] || '', 40), p = vs ? FK.loose(st, vs) || FK.byName(st, vs) : null; if (vs && (!p || FK.nodeOf(p) !== w.node)) { out.rejected.push('GAME: ' + vs + ' не из здешних — играть можно с жителями этого места'); return; }
      out.apply.push({ k: 'game', kind: k, vs: p ? p.id : '' }); }); } } catch (e) { if (G.DEBUG) throw e; }
  return out;
};
var _apply = G.P.apply; G.P.apply = function (st, v) { var ch = _apply.apply(this, arguments); try { ((v && v.apply) || []).forEach(function (e) { if (e && e.k === 'game') { st.gameOpen = { kind: e.kind, vs: e.vs }; ch.push('🎲 можно сыграть — откроется стол'); } }); } catch (e) { if (G.DEBUG) throw e; } return ch; };
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { TG.ensure(st); } catch (e) { if (G.DEBUG) throw e; } return st; };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { TG.ensure(r); r.gameOpen = null; } } catch (e) { if (G.DEBUG) throw e; } return r; };
// favours: a resident who owes the hero is easier to bring into service (the favour is spent on the appointment)
if (G.RL) {
  var _ask = G.RL.ask; G.RL.ask = function (st, P, key) { var owe = P && st.games && st.games.owe && st.games.owe[P.name]; if (!owe) return _ask.apply(this, arguments); var keep = G.RL.NEED; G.RL.NEED = keep - 2; try { var r = _ask.apply(this, arguments); if (r && typeof r.score === 'number') r.score += 2; return r; } finally { G.RL.NEED = keep; } };
  var _app = G.RL.appoint; G.RL.appoint = function (st, name, key, o) { var r = _app.apply(this, arguments); try { if (r && r.ok && r.x && st.games && st.games.owe && st.games.owe[r.x.name]) delete st.games.owe[r.x.name]; } catch (e) { if (G.DEBUG) throw e; } return r; };
}
TG.block = function (st) {
  var g = TG.ensure(st); if (!g) return ''; var L = [];
  var fresh = g.log.filter(function (x) { return (st.turn || 0) - x.t <= 1; }).map(function (x) { return x.s; }); if (fresh.length) L.push('Только что в корчме: ' + fresh.join('; ') + '.');
  var ow = Object.keys(g.owe), db = Object.keys(g.debt); if (ow.length) L.push('Должны герою услугу (выиграны в корчме): ' + ow.slice(-5).join(', ') + '.'); if (db.length) L.push('Герой должен услугу (проиграл): ' + db.slice(-5).join(', ') + ' — пусть однажды напомнят.');
  if (st.tipsy && (st.turn || 0) <= st.tipsy) L.push('Герой навеселе после спора в корчме: слегка шатает, язык развязан (до хода ' + st.tipsy + ').');
  return L.length ? 'КОРЧМА И СПОРЫ:\n' + L.join('\n') : '';
};
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = TG.block(st); if (b) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
TG.DOC = [
'',
'## КОРЧМА: КОСТИ, НА ЛОКТЯХ, КТО КОГО ПЕРЕПЬЁТ, БАЙКИ',
'- Игры с жителями идут на отдельном столе движка: результат приходит строкой [ДВИЖОК] — покажи его (радость, обиду, шум корчмы), сам исход не меняй. Если в истории кто-то из жителей предлагает сыграть, а игрок соглашается, — [GAME kind=<dice|arm|drink|tale> vs="Имя"], и стол откроется. Долги-услуги из блока «КОРЧМА И СПОРЫ» — живые: должник помнит, а кредитор однажды придёт.'
].join('\n');
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + TG.DOC;
if (G.CX && G.CX.RULES) G.CX.RULES.push(['games', 'Игры в корчме', ['В корчме любого города или села можно сыграть с жителями: в кости (три кости, любые можно перебросить один раз; тройка бьёт стрит, стрит — пару, пара — сумму), на локтях (давить, рвануть или держать), кто кого перепьёт (Телосложение против всё более крепких кружек) и в байки (у каждого места свой вкус к историям).', 'Ставка — золото или услуга: проигравший должен победителю. Тот, кто должен тебе услугу, охотнее пойдёт служить твоему двору. Каждый житель играет не больше трёх раз в день и не ставит больше, чем может проиграть.', 'В костях можно схитрить ловкостью рук — но поймают, и это мошенничество: штраф, дурная слава и злой соперник. Громкая победа прибавляет славы. Стол открывается из меню, листа героя или словами: «сыграю в кости с …».']]);
})();
