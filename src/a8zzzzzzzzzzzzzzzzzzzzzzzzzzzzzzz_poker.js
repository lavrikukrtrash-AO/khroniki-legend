// a8zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_poker: v0.9.15 Texas hold'em in the tavern (G.PK), a fifth tavern game next to G.TG's four.
//  - A table of the hero and one to five residents of the place; three tables: «По маленькой» (blinds 1/2), «Серебряный стол» (3/6),
//    «Крупная игра» (10/20). The hero buys in with gold (10 big blinds up to the table's cap) and may top up between hands; a resident
//    brings what they can lose today (G.TG.purse) up to the cap and needs at least six big blinds. Chips are gold, one for one.
//  - No-limit hold'em by the book: the button moves, small and big blind (heads-up the button posts the small blind and acts first
//    before the flop), two cards each, betting before the flop, on the flop (three cards), the turn and the river; fold, check, call,
//    bet, raise (at least the last raise), all-in; an uncalled bet comes back; side pots for every all-in; showdown of the best five
//    of seven cards; split pots, the odd chip to the first seat left of the button.
//  - The residents play by their skill (cunning, trade, wits, a gambler's or a merchant's trade; G.TG.stat 'poker') and character:
//    the proud and the grim bet hard, the kind and the pious play tight, the sly bluff, the drinkers play loose. They weigh the odds
//    with a quick simulation, the better ones more exactly; the sly and skilled may palm a card — the hero may see it at showdown.
//  - The hero's wits: «Прочитать стол» (Insight, once a hand: who is strong, who is weak, who bluffs) and «Карта из рукава» (Sleight of
//    Hand, before the flop: a high card swapped in; caught — fraud, the table breaks up and the hero's chips stay on it).
//  - Leaving the table (or going anywhere) cashes out: the hero's stack back to the purse, the residents' losses count against what
//    they can lose today; one line for the log and the master, relations, fame for a big win, the law for a caught cheat.
(function () {
var TG = G.TG, FK = G.FK; if (!TG || !FK) return;
var PK = G.PK = {};
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 60); };
var d20 = function () { return 1 + Math.floor(TG.rnd() * 20); };
var fm = function (F, i) { var a = FK.forms(F); return a[i] || F; };
var F = function (c, m, f) { return c && c.gender === 'f' ? f : m; };
PK.rnd = function () { return TG.rnd(); };

// ---------------------------------------------------------------- tables
PK.LEVELS = {
  low: { ru: 'По маленькой', sb: 1, bb: 2, cap: 40, fx: 'по золотому: подёнщики, возчики, нищие с соборной паперти' },
  mid: { ru: 'Серебряный стол', sb: 3, bb: 6, cap: 120, fx: 'ремесленники, лавочники, десятники стражи' },
  high: { ru: 'Крупная игра', sb: 10, bb: 20, cap: 400, fx: 'купцы, ростовщики, заезжие игроки — ставки по-взрослому' }
};
PK.LEVEL_KEYS = ['low', 'mid', 'high'];
PK.MAXOPP = 5; PK.MINBB_HERO = 10; PK.MINBB_OPP = 6;

// ---------------------------------------------------------------- cards: 0…51, rank (c >> 2) + 2 (2…14), suit c & 3
PK.RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'В', 'Д', 'К', 'Т'];
PK.SUITS = ['♠', '♥', '♦', '♣'];
PK.rank = function (c) { return (c >> 2) + 2; };
PK.suit = function (c) { return c & 3; };
PK.red = function (c) { var s = c & 3; return s === 1 || s === 2; };
PK.cname = function (c) { return PK.RANKS[PK.rank(c) - 2] + PK.SUITS[PK.suit(c)]; };
PK.card = function (s) { s = String(s || '').trim(); var su = PK.SUITS.indexOf(s.slice(-1)), r = PK.RANKS.indexOf(s.slice(0, -1).toUpperCase()); return su < 0 || r < 0 ? -1 : (r << 2) | su; };
PK.deck = function (rnd) { rnd = rnd || PK.rnd; var d = []; for (var i = 0; i < 52; i++) d.push(i); for (var j = 51; j > 0; j--) { var k = Math.floor(rnd() * (j + 1)), t = d[j]; d[j] = d[k]; d[k] = t; } return d; };

// ---------------------------------------------------------------- hands: the best five of up to seven cards
var GEN_PL = { 2: 'двоек', 3: 'троек', 4: 'четвёрок', 5: 'пятёрок', 6: 'шестёрок', 7: 'семёрок', 8: 'восьмёрок', 9: 'девяток', 10: 'десяток', 11: 'валетов', 12: 'дам', 13: 'королей', 14: 'тузов' };
var NOM_PL = { 2: 'двойки', 3: 'тройки', 4: 'четвёрки', 5: 'пятёрки', 6: 'шестёрки', 7: 'семёрки', 8: 'восьмёрки', 9: 'девятки', 10: 'десятки', 11: 'валеты', 12: 'дамы', 13: 'короли', 14: 'тузы' };
var GEN_SG = { 5: 'пятёрки', 6: 'шестёрки', 7: 'семёрки', 8: 'восьмёрки', 9: 'девятки', 10: 'десятки', 11: 'валета', 12: 'дамы', 13: 'короля', 14: 'туза' };
var NOM_SG = { 2: 'двойка', 3: 'тройка', 4: 'четвёрка', 5: 'пятёрка', 6: 'шестёрка', 7: 'семёрка', 8: 'восьмёрка', 9: 'девятка', 10: 'десятка', 11: 'валет', 12: 'дама', 13: 'король', 14: 'туз' };
PK.CATS = ['Старшая карта', 'Пара', 'Две пары', 'Тройка', 'Стрит', 'Флеш', 'Фулл-хаус', 'Каре', 'Стрит-флеш'];
PK.hname = function (cat, k) {
  switch (cat) {
    case 8: return k[0] === 14 ? 'роял-флеш' : 'стрит-флеш до ' + GEN_SG[k[0]];
    case 7: return 'каре ' + GEN_PL[k[0]];
    case 6: return 'фулл-хаус: ' + NOM_PL[k[0]] + ' и ' + NOM_PL[k[1]];
    case 5: return 'флеш до ' + (GEN_SG[k[0]] || NOM_SG[k[0]]);
    case 4: return 'стрит до ' + GEN_SG[k[0]];
    case 3: return 'тройка ' + GEN_PL[k[0]];
    case 2: return 'две пары: ' + NOM_PL[k[0]] + ' и ' + NOM_PL[k[1]];
    case 1: return 'пара ' + GEN_PL[k[0]];
    default: return 'старшая карта — ' + NOM_SG[k[0]];
  }
};
var straightHigh = function (has) { for (var h = 14; h >= 5; h--) { var ok = true; for (var i = 0; i < 5; i++) { var r = h - i === 1 ? 14 : h - i; if (!has[r]) { ok = false; break; } } if (ok) return h; } return 0; };
// {v: a number to compare, cat, k: the ranks that count, name}
PK.eval = function (cards, named) {
  var cnt = [], sr = [[], [], [], []], has = [], i, r;
  for (i = 0; i < 15; i++) cnt[i] = 0;
  for (i = 0; i < cards.length; i++) { r = (cards[i] >> 2) + 2; cnt[r]++; has[r] = 1; sr[cards[i] & 3].push(r); }
  var mk = function (cat, k) { var v = cat; for (var j = 0; j < 5; j++) v = v * 16 + (k[j] || 0); return named === false ? { v: v, cat: cat } : { v: v, cat: cat, k: k, name: PK.hname(cat, k) }; };
  var fs = -1; for (i = 0; i < 4; i++) if (sr[i].length >= 5) fs = i;
  if (fs >= 0) { var fh = []; sr[fs].forEach(function (x) { fh[x] = 1; }); var sf = straightHigh(fh); if (sf) return mk(8, [sf]); }
  var q = 0, t = [], p = [], s = [];
  for (r = 14; r >= 2; r--) { if (cnt[r] === 4) q = r; else if (cnt[r] === 3) t.push(r); else if (cnt[r] === 2) p.push(r); else if (cnt[r] === 1) s.push(r); }
  var top = function (excl, n) { var o = []; for (var x = 14; x >= 2 && o.length < n; x--) if (cnt[x] && excl.indexOf(x) < 0) o.push(x); return o; };
  if (q) return mk(7, [q].concat(top([q], 1)));
  if (t.length && (t.length > 1 || p.length)) return mk(6, [t[0], t.length > 1 ? Math.max(t[1], p[0] || 0) : p[0]]);
  if (fs >= 0) return mk(5, sr[fs].sort(function (a, b) { return b - a; }).slice(0, 5));
  var st = straightHigh(has); if (st) return mk(4, [st]);
  if (t.length) return mk(3, [t[0]].concat(top([t[0]], 2)));
  if (p.length >= 2) return mk(2, [p[0], p[1]].concat(top([p[0], p[1]], 1)));
  if (p.length) return mk(1, [p[0]].concat(top([p[0]], 3)));
  return mk(0, top([], 5));
};

// ---------------------------------------------------------------- the residents at cards
PK.ROLE = /(игрок|картёж|картеж|шулер|купец|купч|ростовщ|меняла|трактир|корчмар|кабатч|наёмн|наемн|солдат|десятник|контрабанд|вор|скупщ|сборщик|мытар|писар)/;
PK.skill = function (p) { if (!p) return 0; var sk = p.sk || [], s = 0, a = p.a || 30;
  if (sk.indexOf('shadow') >= 0) s += 2; if (sk.indexOf('coin') >= 0) s += 1; if (sk.indexOf('talk') >= 0) s += 1; if (PK.ROLE.test(lc(p.r))) s += 1;
  if (p.tr === 'sly') s += 1; if (p.tr === 'drink') s -= 1; if (a >= 45) s += 1; if (a < 22) s -= 1; return G.clamp(s, -1, 5); };
// tight 0…1 (folds more), aggr 0…1 (bets and raises), bluff 0…1
PK.style = function (p) { var tr = p && p.tr, o = { tight: 0.5, aggr: 0.4, bluff: 0.12 };
  if (tr === 'proud' || tr === 'venge' || tr === 'ambit') { o.aggr = 0.7; o.bluff = 0.18; }
  if (tr === 'grim') { o.tight = 0.65; o.aggr = 0.6; }
  if (tr === 'kind' || tr === 'pious' || tr === 'coward' || tr === 'family') { o.tight = 0.7; o.aggr = 0.25; o.bluff = 0.05; }
  if (tr === 'sly') { o.aggr = 0.55; o.bluff = 0.3; }
  if (tr === 'drink') { o.tight = 0.25; o.aggr = 0.5; o.bluff = 0.2; }
  if (tr === 'greedy' || tr === 'honest') { o.tight = 0.6; o.bluff = tr === 'honest' ? 0.03 : 0.1; }
  return o; };
var _stat = TG.stat; TG.stat = function (p, kind) { return kind === 'poker' ? PK.skill(p) : _stat.apply(this, arguments); };
TG.KINDS.poker = { ru: 'Техасский холдем', icon: '🃏', fx: 'покер за общим столом: две карты в руку, пять на стол, блайнды и ставки без лимита, вскрытие. До пяти соперников из здешних.' };
if (TG.KIND_KEYS.indexOf('poker') < 0) TG.KIND_KEYS.push('poker');
// hold'em lives in st.poker, never in st.game (a single match against one person)
var _ens = TG.ensure; TG.ensure = function (st) { if (st && st.game && st.game.kind === 'poker') st.game = null; return _ens.apply(this, arguments); };

// what a resident can bring to this table, or why they will not sit: {ok, why, chips}
PK.why = function (st, p, lv) { var L = PK.LEVELS[lv] || PK.LEVELS.low; if (!p) return { ok: false, why: 'никого' };
  if (!TG.left(st, p)) return { ok: false, why: p.f + ' на сегодня наиграл' + (p.g === 'f' ? 'ась' : 'ся') };
  if (FK.rel(st, p).rel <= -3) return { ok: false, why: p.f + ' не сядет с тобой за один стол' };
  if (p.tr === 'pious' && lv === 'high') return { ok: false, why: p.f + ' не играет по-крупному: грех' };
  var chips = Math.min(TG.purse(st, p), L.cap); if (chips < L.bb * PK.MINBB_OPP) return { ok: false, why: chips ? p.f + ' может принести только ' + chips + ' зол. — мало для этого стола' : 'у ' + fm(p.f, 1) + ' сегодня нет денег на игру' };
  return { ok: true, chips: chips }; };
PK.buys = function (st, lv) { var L = PK.LEVELS[lv], g = st.pc.gold || 0, a = [L.bb * PK.MINBB_HERO, Math.round(L.cap / 2), L.cap].filter(function (x, i, A) { return x <= g && A.indexOf(x) === i; }); return a; };
PK.can = function (st, lv) { var w = TG.where(st); if (!w.ok) return w; var L = PK.LEVELS[lv]; if (!L) return { ok: false, why: 'нет такого стола' };
  if ((st.pc.gold || 0) < L.bb * PK.MINBB_HERO) return { ok: false, why: 'чтобы сесть, нужно хотя бы ' + L.bb * PK.MINBB_HERO + ' зол.' }; return w; };
PK.opps = function (st, lv) { return TG.opps(st).map(function (p) { var w = PK.why(st, p, lv); return { p: p, ok: w.ok, why: w.why || '', chips: w.chips || 0 }; }); };

// ---------------------------------------------------------------- sit down: o = {lv, ids, buy}
PK.sit = function (st, o) {
  o = o || {}; var lv = own(PK.LEVELS, o.lv) ? o.lv : 'low', L = PK.LEVELS[lv];
  if (st.poker) return { ok: false, why: 'ты уже за столом' }; if (st.game && !st.game.done) return { ok: false, why: 'сначала доиграй начатое' };
  var w = PK.can(st, lv); if (!w.ok) return w;
  var buy = Math.floor(+o.buy || L.bb * PK.MINBB_HERO); buy = G.clamp(buy, L.bb * PK.MINBB_HERO, L.cap); if (buy > (st.pc.gold || 0)) return { ok: false, why: 'у тебя ' + (st.pc.gold || 0) + ' зол.' };
  var ids = (Array.isArray(o.ids) ? o.ids : []).filter(function (x, i, A) { return typeof x === 'string' && A.indexOf(x) === i; }), seats = [], GS = TG.ensure(st);
  ids.forEach(function (id) { if (seats.length >= PK.MAXOPP) return; var p = FK.byId(st, id); if (!p || FK.dead(st, p) || FK.nodeOf(p) !== w.node || (G.PT && G.PT.find && G.PT.find(st, p.n))) return; var y = PK.why(st, p, lv); if (!y.ok) return;
    seats.push({ id: p.id, n: p.n, stack: y.chips, s0: y.chips }); });
  if (!seats.length) return { ok: false, why: ids.length ? 'никто из выбранных не сядет за этот стол' : 'выбери, с кем играть' };
  st.pc.gold -= buy; seats.unshift({ id: 'hero', n: st.pc.name, stack: buy, s0: buy });
  seats.forEach(function (s) { s.bet = 0; s.in = 0; s.fold = false; s.allin = false; s.acted = false; s.cards = []; s.last = ''; s.show = false; s.out = false; });
  var T = st.poker = { lv: lv, sb: L.sb, bb: L.bb, cap: L.cap, node: w.node, place: w.name, hand: 0, dealer: Math.floor(PK.rnd() * seats.length), seats: seats, deck: [], board: [], street: 'idle', cur: -1, high: 0, minr: L.bb,
    log: [], res: null, buyin: buy, hl: [], big: 0, cheat: 0, caught: 0, opCaught: [], read: null, sleeve: 0, t: st.turn || 0, d: st.day || 1 };
  seats.forEach(function (s) { if (s.id === 'hero') return; GS.n[s.id] = (GS.n[s.id] || 0) + 1; var p = FK.byId(st, s.id); if (!FK.met(st, p)) { FK.touch(st, p); G.NP.markMet(st, p.n, p.r); } });
  PK.L(T, 'Ты садишься за стол «' + L.ru + '» (блайнды ' + L.sb + '/' + L.bb + ') с ' + buy + ' зол. Напротив: ' + seats.slice(1).map(function (s) { return s.n; }).join(', ') + '.');
  return { ok: true, t: T };
};
PK.L = function (T, s) { T.log.push(s); if (T.log.length > 60) T.log.splice(0, T.log.length - 60); };
PK.hero = function (T) { for (var i = 0; i < T.seats.length; i++) if (T.seats[i].id === 'hero') return i; return -1; };
PK.H = function (T) { return T.seats[PK.hero(T)]; };
PK.nm = function (st, T, i) { var s = T.seats[i]; if (s.id === 'hero') return 'ты'; var p = FK.byId(st, s.id); return p ? p.f : s.n; };
PK.pot = function (T) { return T.seats.reduce(function (a, s) { return a + s.in; }, 0); };
PK.chips = function (T) { return T.seats.reduce(function (a, s) { return a + s.stack + s.in; }, 0); };
var live = function (T) { return T.seats.filter(function (s) { return !s.out && !s.fold && s.cards.length; }); };
var canAct = function (s) { return !s.out && !s.fold && !s.allin && s.cards.length && s.stack > 0; };
var nextSeat = function (T, i, f) { var n = T.seats.length; for (var k = 1; k <= n; k++) { var j = (i + k) % n; if (f(T.seats[j])) return j; } return -1; };
var pay = function (s, x) { x = Math.max(0, Math.min(Math.floor(x), s.stack)); s.stack -= x; s.bet += x; s.in += x; if (s.stack === 0) s.allin = true; return x; };

// ---------------------------------------------------------------- a hand
PK.deal = function (st) {
  var T = st.poker; if (!T) return { ok: false, why: 'ты не за столом' }; if (T.street !== 'idle' && T.street !== 'done') return { ok: false, why: 'раздача ещё идёт' };
  T.seats.forEach(function (s) { if (s.id !== 'hero' && !s.out && s.stack <= 0) { s.out = true; PK.L(T, s.n + ' встаёт из-за стола: кошель пуст.'); } });
  var H = PK.H(T); if (H.stack <= 0) return { ok: false, why: 'у тебя кончились фишки — докупись или вставай' };
  var sitting = T.seats.filter(function (s) { return !s.out && s.stack > 0; }); if (sitting.length < 2) { T.over = 1; return { ok: false, why: 'соперников не осталось — стол твой' }; }
  T.hand++; T.board = []; T.res = null; T.read = null; T.sleeve = 0; T.deck = PK.deck();
  T.seats.forEach(function (s) { s.bet = 0; s.in = 0; s.fold = false; s.allin = false; s.acted = false; s.cards = []; s.last = ''; s.show = false; s.cheat = 0; s.bluff = 0; });
  var inHand = function (s) { return !s.out && s.stack > 0; };
  T.dealer = nextSeat(T, T.dealer, inHand);
  var heads = sitting.length === 2, sbI = heads ? T.dealer : nextSeat(T, T.dealer, inHand), bbI = nextSeat(T, sbI, inHand);
  T.seats.forEach(function (s) { if (inHand(s)) s.cards = [T.deck.pop(), T.deck.pop()]; });
  T.sbI = sbI; T.bbI = bbI;
  var a = pay(T.seats[sbI], T.sb), b = pay(T.seats[bbI], T.bb); T.seats[sbI].last = 'малый блайнд ' + a; T.seats[bbI].last = 'большой блайнд ' + b;
  T.high = Math.max(T.bb, a, b); T.minr = T.bb; T.street = 'pre';
  PK.L(T, '— Раздача ' + T.hand + '. Сдаёт ' + PK.nm(st, T, T.dealer) + '; блайнды: ' + PK.nm(st, T, sbI) + ' ' + a + ', ' + PK.nm(st, T, bbI) + ' ' + b + '.');
  // the sly and skilled may palm a card
  T.seats.forEach(function (s, i) { if (s.id === 'hero' || !s.cards.length) return; var p = FK.byId(st, s.id); if (p && p.tr === 'sly' && PK.skill(p) >= 3 && PK.rnd() < 0.12) { var lo = PK.rank(s.cards[0]) < PK.rank(s.cards[1]) ? 0 : 1, j = -1; for (var k = T.deck.length - 1; k >= 0; k--) if (PK.rank(T.deck[k]) >= 13) { j = k; break; } if (j >= 0) { var c = T.deck.splice(j, 1)[0]; T.deck.unshift(s.cards[lo]); s.cards[lo] = c; s.cheat = 1; } } });
  T.cur = nextSeat(T, bbI, canAct); if (T.cur < 0 || !canAct(T.seats[T.cur])) T.cur = -1;
  PK.run(st); return { ok: true, t: T };
};
// a street is over when everyone who can still act has acted and matched the bet
var streetDone = function (T) { var ca = T.seats.filter(canAct); if (!ca.length) return true; if (ca.length === 1 && ca[0].bet >= T.high) return true; return ca.every(function (s) { return s.acted && s.bet === T.high; }); };
var nextStreet = function (st, T) {
  T.seats.forEach(function (s) { s.bet = 0; s.acted = false; if (!s.fold && !s.allin) s.last = ''; s.bluff = 0; }); T.high = 0; T.minr = T.bb;
  if (T.street === 'river') return PK.showdown(st);
  T.deck.pop(); var n = T.street === 'pre' ? 3 : 1; for (var i = 0; i < n; i++) T.board.push(T.deck.pop());
  T.street = T.street === 'pre' ? 'flop' : T.street === 'flop' ? 'turn' : 'river';
  PK.L(T, ({ flop: 'Флоп', turn: 'Тёрн', river: 'Ривер' })[T.street] + ': ' + T.board.map(PK.cname).join(' ') + ' · банк ' + PK.pot(T) + '.');
  T.cur = nextSeat(T, T.dealer, canAct);
};
PK.run = function (st) {
  var T = st.poker; if (!T) return; var guard = 0;
  while (T.street !== 'idle' && T.street !== 'done' && guard++ < 400) {
    var L = live(T); if (L.length <= 1) { if (L[0]) PK.win(st, L[0]); else PK.end(st, 0); break; }
    if (streetDone(T)) { nextStreet(st, T); continue; }
    if (T.cur < 0 || !canAct(T.seats[T.cur])) { T.cur = nextSeat(T, T.cur < 0 ? T.dealer : T.cur, canAct); if (T.cur < 0) { nextStreet(st, T); continue; } }
    if (T.seats[T.cur].id === 'hero') return;
    PK.ai(st, T.cur);
  }
};
// the hero's legal moves: {fold, check, call, raise:{min,max}|null, allin}
PK.legal = function (st) { var T = st.poker; if (!T || T.street === 'idle' || T.street === 'done') return null; var i = PK.hero(T); if (T.cur !== i) return null; var s = T.seats[i], toCall = T.high - s.bet, max = s.bet + s.stack;
  var minTo = T.high === 0 ? Math.min(T.bb, max) : T.high + T.minr; return { toCall: Math.min(toCall, s.stack), check: toCall <= 0, call: toCall > 0, raise: max > T.high ? { min: Math.min(minTo, max), max: max } : null, pot: PK.pot(T), bet: T.high === 0 }; };
// a move by seat i: a = fold|check|call|raise|allin, to = the bet's total on this street
PK.move = function (st, i, a, to) {
  var T = st.poker, s = T.seats[i], nm = PK.nm(st, T, i), hero = s.id === 'hero', toCall = T.high - s.bet;
  if (a === 'allin') { to = s.bet + s.stack; a = to > T.high ? 'raise' : 'call'; }
  if (a === 'check' && toCall > 0) a = 'call'; if (a === 'call' && toCall <= 0) a = 'check';
  if (a === 'fold') { s.fold = true; s.last = 'пас'; PK.L(T, cap(nm) + (hero ? ' сбрасываешь карты.' : ' сбрасывает карты.')); }
  else if (a === 'check') { s.last = 'чек'; PK.L(T, cap(nm) + (hero ? ' — чек.' : ': чек.')); }
  else if (a === 'call') { var x = pay(s, toCall); s.last = (s.allin ? 'ва-банк ' : 'колл ') + x; PK.L(T, cap(nm) + (hero ? ' уравниваешь ' : ' уравнивает ') + x + (s.allin ? ' — ва-банк' : '') + '.'); }
  else if (a === 'raise') {
    var max = s.bet + s.stack, minTo = T.high === 0 ? T.bb : T.high + T.minr; to = Math.floor(+to || minTo); to = Math.min(Math.max(to, minTo), max); if (to <= T.high) return PK.move(st, i, 'call');
    var was = T.high, add = to - s.bet; pay(s, add); var full = to - was >= T.minr; if (full) T.minr = to - was; T.high = to;
    if (full) T.seats.forEach(function (o, j) { if (j !== i && canAct(o)) o.acted = false; });
    s.last = (s.allin ? 'ва-банк ' : was === 0 ? 'ставка ' : 'рейз до ') + to;
    PK.L(T, cap(nm) + (was === 0 ? (hero ? ' ставишь ' : ' ставит ') : (hero ? ' повышаешь до ' : ' повышает до ')) + to + (s.allin ? ' — ва-банк!' : '') + '.');
    if (to >= T.bb * 25) T.big = Math.max(T.big, to);
  }
  s.acted = true; T.cur = nextSeat(T, i, canAct);
};
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
PK.act = function (st, a, to) {
  var T = st.poker; var lg = PK.legal(st); if (!lg) return { ok: false, why: T ? 'сейчас не твой ход' : 'ты не за столом' };
  if (!/^(fold|check|call|raise|allin)$/.test(a)) return { ok: false, why: 'пас, чек, колл, рейз или ва-банк?' };
  if (a === 'check' && !lg.check) return { ok: false, why: 'нельзя: нужно уравнять ' + lg.toCall };
  if (a === 'raise') { if (!lg.raise) return { ok: false, why: 'повышать некуда — можно только уравнять' }; to = Math.floor(+to || lg.raise.min); if (to < lg.raise.min || to > lg.raise.max) return { ok: false, why: 'ставка от ' + lg.raise.min + ' до ' + lg.raise.max }; }
  PK.move(st, PK.hero(T), a, to); PK.run(st); return { ok: true, t: T };
};

// ---------------------------------------------------------------- the residents decide
var mrng = function (seed) { var x = (seed >>> 0) || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
// the share of the pot the cards win against n random hands
PK.equity = function (hole, board, n, trials, rnd) {
  rnd = rnd || mrng(Math.floor(PK.rnd() * 4294967295)); var used = [], rest = [], i; hole.concat(board).forEach(function (c) { used[c] = 1; }); for (i = 0; i < 52; i++) if (!used[i]) rest.push(i);
  var need = 5 - board.length, win = 0; n = Math.max(1, n);
  for (var t = 0; t < trials; t++) {
    var take = need + 2 * n; for (i = 0; i < take; i++) { var j = i + Math.floor(rnd() * (rest.length - i)), x = rest[i]; rest[i] = rest[j]; rest[j] = x; }
    var b = board.concat(rest.slice(0, need)), me = PK.eval(hole.concat(b), false).v, best = 0, ties = 0;
    for (var o = 0; o < n; o++) { var v = PK.eval([rest[need + 2 * o], rest[need + 2 * o + 1]].concat(b), false).v; if (v > best) { best = v; ties = 0; } else if (v === best) ties++; }
    if (me > best) win += 1; else if (me === best) win += 1 / (ties + 2);
  }
  return win / trials;
};
PK.ai = function (st, i) {
  var T = st.poker, s = T.seats[i], p = FK.byId(st, s.id), sk = PK.skill(p), sy = PK.style(p), n = live(T).length - 1, toCall = T.high - s.bet, pot = PK.pot(T);
  var eq = PK.equity(s.cards, T.board, n, 40 + sk * 25) + (PK.rnd() - 0.5) * Math.max(0.06, 0.34 - 0.06 * sk), rel = eq * (n + 1), po = toCall / Math.max(1, pot + toCall), R = PK.rnd();
  var sizeTo = function (f) { return T.high + Math.max(T.minr, Math.round((pot + toCall) * f)); };
  if (toCall <= 0) {
    if (rel > (T.street === 'pre' ? 1.5 : 1.7) && R < 0.55 + 0.35 * sy.aggr) return PK.move(st, i, 'raise', sizeTo(T.street === 'pre' ? 1 + PK.rnd() : 0.5 + 0.4 * PK.rnd()));
    if (rel > 1.2 && R < 0.35 * sy.aggr + 0.1) return PK.move(st, i, 'raise', sizeTo(0.4 + 0.3 * PK.rnd()));
    if (rel < 0.9 && T.street !== 'pre' && n <= 2 && R < sy.bluff) { s.bluff = 1; return PK.move(st, i, 'raise', sizeTo(0.5 + 0.3 * PK.rnd())); }
    return PK.move(st, i, 'check');
  }
  var margin = 0.02 + 0.08 * sy.tight - (T.street === 'pre' && toCall <= T.bb && s.bet > 0 ? 0.08 : 0);
  if (eq < po + margin) {
    if (toCall <= s.stack / 4 && n <= 2 && R < sy.bluff * 0.35 && T.street !== 'river') { s.bluff = 1; return PK.move(st, i, 'raise', sizeTo(0.7)); }
    if (T.street === 'pre' && toCall <= T.bb && R < 0.55 - 0.4 * sy.tight) return PK.move(st, i, 'call');
    return PK.move(st, i, 'fold');
  }
  if ((rel > (T.street === 'pre' ? 1.55 : 1.8) || eq > 0.72) && R < 0.45 + 0.35 * sy.aggr) return PK.move(st, i, 'raise', eq > 0.85 && R < 0.3 ? s.bet + s.stack : sizeTo(0.6 + 0.4 * PK.rnd()));
  return PK.move(st, i, 'call');
};

// ---------------------------------------------------------------- the end of a hand
// the highest bet nobody matched comes back to its owner
var refund = function (st, T) { var ins = T.seats.map(function (s) { return s.in; }).sort(function (a, b) { return b - a; }); if (ins[0] > ins[1]) { var s = T.seats.filter(function (x) { return x.in === ins[0]; })[0], back = ins[0] - ins[1]; s.in -= back; s.stack += back; if (s.stack > 0) s.allin = false; return back; } return 0; };
PK.win = function (st, w) {
  var T = st.poker; refund(st, T); var pot = PK.pot(T); w.stack += pot; T.seats.forEach(function (s) { s.in = 0; s.bet = 0; });
  var wi = T.seats.indexOf(w); T.res = { pots: [{ amt: pot, win: [wi] }], show: false, hands: {} };
  PK.L(T, 'Банк ' + pot + ' — ' + (w.id === 'hero' ? 'твой: все сбросили карты.' : 'у ' + fm(PK.nm(st, T, wi), 1) + ': все сбросили карты.'));
  PK.end(st, pot);
};
// the side pots: [{amt, el: [seat idx]}]
PK.pots = function (T) { var lv = T.seats.map(function (s) { return s.in; }).filter(function (x, i, A) { return x > 0 && A.indexOf(x) === i; }).sort(function (a, b) { return a - b; }), prev = 0, out = [];
  lv.forEach(function (L) { var amt = 0, el = []; T.seats.forEach(function (s, i) { amt += Math.max(0, Math.min(s.in, L) - prev); if (!s.fold && !s.out && s.cards.length && s.in >= L) el.push(i); }); if (amt) { if (out.length && !el.length) out[out.length - 1].amt += amt; else if (out.length && el.join() === out[out.length - 1].el.join()) out[out.length - 1].amt += amt; else out.push({ amt: amt, el: el }); } prev = L; });
  return out; };
PK.showdown = function (st) {
  var T = st.poker, c = st.pc; while (T.board.length < 5) T.board.push(T.deck.pop()); T.street = 'show';
  // a palmed card may be seen
  T.seats.forEach(function (s, i) { if (!s.cheat || s.fold) return; var p = FK.byId(st, s.id); if (d20() + G.E.skillMod(c, 'perception') >= 14 + PK.skill(p)) { s.fold = true; s.thrown = 1; T.opCaught.push(s.n); PK.L(T, 'Ты замечаешь, как ' + PK.nm(st, T, i) + ' прячет в рукав лишнюю карту! Его хватают за руку — карты в сторону, банк делят без него.'.replace('Его', p && p.g === 'f' ? 'Её' : 'Его')); } });
  refund(st, T);
  var L = live(T), hands = {}; L.forEach(function (s) { var i = T.seats.indexOf(s); s.show = true; hands[i] = PK.eval(s.cards.concat(T.board)); });
  var pots = PK.pots(T), res = { pots: [], show: true, hands: {} }, total = 0, n = T.seats.length;
  var plan = pots.map(function (P) { var el = P.el.filter(function (i) { return hands[i]; }); if (!el.length) el = L.map(function (s) { return T.seats.indexOf(s); });
    var best = Math.max.apply(null, el.map(function (i) { return hands[i].v; })), win = el.filter(function (i) { return hands[i].v === best; });
    win.sort(function (a, b) { return ((a - T.dealer + n - 1) % n) - ((b - T.dealer + n - 1) % n); });
    // the same hand by name, beaten by a kicker: say which card decided it
    el.forEach(function (j) { if (win.indexOf(j) >= 0) return; var W = hands[win[0]], X = hands[j]; if (W.name !== X.name || W.kick) return; for (var q = 0; q < 5; q++) if (W.k[q] !== X.k[q]) { W.kick = 1; W.name += ', кикер — ' + NOM_SG[W.k[q]]; win.forEach(function (w) { if (w !== win[0] && !hands[w].kick) { hands[w].kick = 1; hands[w].name = W.name; } }); break; } });
    return { amt: P.amt, win: win }; });
  Object.keys(hands).forEach(function (k) { res.hands[k] = hands[k].name; });
  PK.L(T, 'Вскрытие: ' + L.map(function (s) { var i = T.seats.indexOf(s); return PK.nm(st, T, i) + ' — ' + s.cards.map(PK.cname).join(' ') + ', ' + hands[i].name; }).join('; ') + '.');
  plan.forEach(function (P, pi) { var win = P.win, share = Math.floor(P.amt / win.length), odd = P.amt - share * win.length; win.forEach(function (i, k) { T.seats[i].stack += share + (k < odd ? 1 : 0); }); total += P.amt;
    res.pots.push({ amt: P.amt, win: win });
    PK.L(T, (plan.length > 1 ? (pi ? 'Побочный банк ' : 'Основной банк ') : 'Банк ') + P.amt + ' — ' + win.map(function (i) { return T.seats[i].id === 'hero' ? 'тебе' : PK.nm(st, T, i); }).join(' и ') + (win.length > 1 ? ' пополам' : '') + ' (' + hands[win[0]].name + ').');
    win.forEach(function (i) { if (T.seats[i].id === 'hero' && hands[i].cat >= 6) T.hl.push(hands[i].name.replace(/, кикер.*$/, '')); }); });
  T.seats.forEach(function (s) { s.in = 0; s.bet = 0; }); T.res = res;
  PK.end(st, total);
};
PK.end = function (st, pot) { var T = st.poker; T.street = 'done'; T.cur = -1; if (pot >= T.bb * 25) T.big = Math.max(T.big, pot);
  T.seats.forEach(function (s) { if (s.thrown && !s.out) { s.out = true; PK.L(T, s.n + ' уходит из-за стола под свист корчмы.'); } });
  var H = PK.H(T); if (T.seats.every(function (s) { return s.id === 'hero' || s.out || s.stack <= 0; })) { T.over = 1; PK.L(T, 'Соперники разорены — стол твой.'); }
  if (H.stack <= 0) PK.L(T, 'Твои фишки кончились.'); };

// ---------------------------------------------------------------- the hero's wits
PK.readTable = function (st) {
  var T = st.poker; if (!T || T.street === 'idle' || T.street === 'done' || T.street === 'show') return { ok: false, why: 'читать нечего — раздачи нет' }; if (T.read) return { ok: false, why: 'в этой раздаче ты уже присматривал' + F(st.pc, 'ся', 'ась') };
  var H = PK.H(T); if (H.fold) return { ok: false, why: 'ты уже сбросил' + F(st.pc, '', 'а') + ' карты' };
  var opp = live(T).filter(function (s) { return s.id !== 'hero'; }), best = Math.max.apply(null, opp.map(function (s) { return PK.skill(FK.byId(st, s.id)); }).concat([0]));
  var roll = d20(), tot = roll + G.E.skillMod(st.pc, 'insight'), dc = 10 + best; T.read = { ok: tot >= dc, roll: roll, tot: tot, dc: dc, who: {} };
  if (tot < dc) { PK.L(T, 'Ты всматриваешься в лица (Проницательность ' + tot + ' против ' + dc + ') — ничего не прочесть.'); return { ok: true, read: T.read }; }
  opp.forEach(function (s) { var i = T.seats.indexOf(s), eq = PK.equity(s.cards, T.board, Math.max(1, live(T).length - 1), 120), rel = eq * live(T).length;
    T.read.who[i] = s.bluff ? 'блефует' : rel > 1.6 ? 'уверен' + (FK.byId(st, s.id) && FK.byId(st, s.id).g === 'f' ? 'а' : '') + ' в своих картах' : rel > 1.05 ? 'держит что-то приличное' : 'карта не пришла'; });
  PK.L(T, 'Ты читаешь стол (Проницательность ' + tot + ' против ' + dc + '): ' + Object.keys(T.read.who).map(function (i) { return PK.nm(st, T, +i) + ' — ' + T.read.who[i]; }).join('; ') + '.');
  return { ok: true, read: T.read };
};
PK.sleeveCard = function (st) {
  var T = st.poker; if (!T || T.street !== 'pre') return { ok: false, why: 'карту из рукава можно подсунуть только до флопа' }; if (T.sleeve) return { ok: false, why: 'в этой раздаче ты уже пробовал' + F(st.pc, '', 'а') };
  var H = PK.H(T); if (H.fold) return { ok: false, why: 'ты уже сбросил' + F(st.pc, '', 'а') + ' карты' }; T.sleeve = 1;
  var opp = live(T).filter(function (s) { return s.id !== 'hero'; }), best = Math.max.apply(null, opp.map(function (s) { return PK.skill(FK.byId(st, s.id)); }).concat([0]));
  var roll = d20(), tot = roll + G.E.skillMod(st.pc, 'sleight'), dc = 11 + 2 * best;
  if (roll === 1 || tot <= dc - 5) { T.caught = 1; PK.L(T, 'Ты тянешь карту из рукава (Ловкость рук ' + tot + ' против ' + dc + ') — и ' + PK.nm(st, T, T.seats.indexOf(opp[0])) + ' хватает тебя за запястье. «Шулер!» — стол вскакивает.'); PK.scandal(st); return { ok: true, caught: true }; }
  if (tot < dc) { PK.L(T, 'Рука не решается (Ловкость рук ' + tot + ' против ' + dc + '): за тобой следят, карта остаётся в рукаве.'); return { ok: true, fail: true }; }
  var lo = PK.rank(H.cards[0]) <= PK.rank(H.cards[1]) ? 0 : 1, j = -1; for (var k = T.deck.length - 1; k >= 0; k--) if (PK.rank(T.deck[k]) >= 12) { j = k; break; }
  if (j < 0) return { ok: true, fail: true }; var old = H.cards[lo], nc = T.deck.splice(j, 1)[0]; T.deck.unshift(old); H.cards[lo] = nc; T.cheat = 1;
  PK.L(T, 'Ловкость рук (' + tot + ' против ' + dc + '): ' + PK.cname(old) + ' уходит в рукав, вместо неё — ' + PK.cname(nc) + '. Никто не заметил.'); return { ok: true, swap: [old, nc] };
};
// caught cheating: every bet of this hand goes back to its owner, the hero's chips stay on the table for those he cheated, the table breaks up
PK.scandal = function (st) { var T = st.poker, H = PK.H(T), opp = T.seats.filter(function (s) { return s.id !== 'hero' && !s.out; }), lost = H.stack + H.in;
  T.seats.forEach(function (s) { if (s.id !== 'hero') s.stack += s.in; s.in = 0; s.bet = 0; });
  var share = Math.floor(lost / Math.max(1, opp.length)), odd = lost - share * opp.length; opp.forEach(function (s, k) { s.stack += share + (k < odd ? 1 : 0); });
  T.forfeit = lost; H.stack = 0; T.street = 'done'; T.cur = -1; T.over = 1; };

// ---------------------------------------------------------------- top up, leave
PK.rebuy = function (st, x) { var T = st.poker; if (!T) return { ok: false, why: 'ты не за столом' }; if (T.street !== 'idle' && T.street !== 'done') return { ok: false, why: 'докупаться можно между раздачами' }; if (T.caught) return { ok: false, why: 'с шулером больше не играют' };
  var H = PK.H(T), room = T.cap - H.stack; if (room <= 0) return { ok: false, why: 'у тебя и так полный стек' }; x = Math.min(Math.floor(+x || room), room, st.pc.gold || 0); if (x <= 0) return { ok: false, why: 'нет денег' };
  st.pc.gold -= x; H.stack += x; T.buyin += x; PK.L(T, 'Ты докупаешь фишек на ' + x + ' зол.'); return { ok: true, x: x }; };
PK.leave = function (st, why) {
  var T = st.poker; if (!T) return { ok: false, why: 'ты не за столом' }; var c = st.pc, H = PK.H(T), GS = TG.ensure(st), node = T.node;
  if (T.street !== 'idle' && T.street !== 'done' && T.street !== 'show') { if (!H.fold) { H.fold = true; H.last = 'пас'; PK.L(T, 'Ты бросаешь карты и встаёшь.'); } var g = 0; while (T.street !== 'done' && g++ < 50) { if (T.cur === PK.hero(T)) T.cur = nextSeat(T, T.cur, canAct); PK.run(st); if (T.street !== 'done' && T.cur === PK.hero(T)) T.cur = -1; } }
  c.gold = (c.gold || 0) + H.stack; var net = H.stack - T.buyin, out = [], opp = T.seats.filter(function (s) { return s.id !== 'hero'; });
  opp.forEach(function (s) { var d = s.s0 - s.stack, p = FK.byId(st, s.id); GS.lost[s.id] = (GS.lost[s.id] || 0) + d;
    var dr = T.caught ? -3 : s.thrown ? -2 : d >= T.bb * 10 ? (p && (p.tr === 'proud' || p.tr === 'venge') ? -1 : 0) : d < 0 ? 1 : 0;
    if (dr && st.minor && st.minor[s.n]) st.minor[s.n].rel = G.clamp((st.minor[s.n].rel || 0) + dr, -10, 10); });
  if (T.caught && G.TW) { G.TW.crime(st, 'fraud', { node: node, seen: true, v: opp[0] && opp[0].n }); G.TW.addFame(st, node, -1, 'пойман' + F(c, '', 'а') + ' на шулерстве за картами', { free: true }); out.push('пойман' + F(c, '', 'а') + ' на шулерстве'); }
  var big = !T.caught && net >= Math.max(50, T.bb * 25); if (big && G.TW && GS.fame[node] !== (st.day || 1)) { GS.fame[node] = st.day || 1; G.TW.addFame(st, node, 1, 'обыграл' + F(c, '', 'а') + ' корчму в покер', { free: true }); out.push('о выигрыше заговорили'); }
  if (T.opCaught.length) out.push('пойман шулер: ' + T.opCaught.join(', '));
  var L = PK.LEVELS[T.lv], names = opp.map(function (s) { return s.n; }), verb = net > 0 ? 'выиграл' + F(c, '', 'а') + ' ' + net + ' зол.' : net < 0 ? 'проиграл' + F(c, '', 'а') + ' ' + (-net) + ' зол.' : 'остал' + F(c, 'ся', 'ась') + ' при своих';
  var line = 'Техасский холдем · ' + names.join(', ') + ' (' + L.sb + '/' + L.bb + ', раздач ' + T.hand + '): ' + verb + (out.length ? ' — ' + out.join(', ') : '');
  GS.log.push({ d: st.day || 1, t: st.turn || 0, s: line.slice(0, 200) }); if (GS.log.length > 30) GS.log.shift();
  st.log.push({ t: 'sys', s: '🃏 ' + line });
  st.history.push({ role: 'user', content: '[ДВИЖОК] Покер (техасский холдем) в корчме «' + clean(T.place, 60) + '», стол «' + L.ru + '» (блайнды ' + L.sb + '/' + L.bb + '): за столом ' + opp.map(function (s) { var p = FK.byId(st, s.id); return s.n + (p ? ' (' + p.r + ')' : ''); }).join(', ') + '; раздач ' + T.hand + '. Герой сел с ' + T.buyin + ' зол., встал с ' + H.stack + ' — ' + verb + (/\.$/.test(verb) ? '' : '.') +
    (T.hl.length ? ' Сильные руки героя: ' + T.hl.slice(-3).join(', ') + '.' : '') + (T.big ? ' Самый крупный банк — ' + T.big + ' зол.' : '') + (T.cheat && !T.caught ? ' Герой тайком подменил карту — никто не заметил.' : '') + (T.caught ? ' Герой пойман на шулерстве: его фишки остались на столе, стол разошёлся, по корчме идёт молва.' : '') + (T.opCaught.length ? ' Герой поймал на шулерстве: ' + T.opCaught.join(', ') + '.' : '') +
    (why ? ' Почему встал: ' + clean(why, 80) + '.' : '') + ' Покажи это коротко и живо (лица, шум, кто ушёл злым), итог не меняй.' });
  st.poker = null; return { ok: true, net: net, line: line };
};

// ---------------------------------------------------------------- saves, words, the master
PK.check = function (st) {
  var T = st.poker; if (!T) return; var bad = typeof T !== 'object' || !Array.isArray(T.seats) || PK.hero(T) < 0 || !own(PK.LEVELS, T.lv) || !Array.isArray(T.board) || !Array.isArray(T.deck) || !Array.isArray(T.log);
  if (!bad) bad = T.seats.some(function (s) { return !s || typeof s.id !== 'string' || !isFinite(s.stack) || s.stack < 0 || !isFinite(s.in) || !Array.isArray(s.cards); });
  if (bad) { var H = T && Array.isArray(T.seats) ? T.seats.filter(function (s) { return s && s.id === 'hero'; })[0] : null, back = H ? Math.max(0, Math.floor((+H.stack || 0) + (+H.in || 0))) : 0; st.pc.gold = (st.pc.gold || 0) + Math.min(back, 400); st.poker = null; return; }
  if (!Array.isArray(T.hl)) T.hl = []; if (!Array.isArray(T.opCaught)) T.opCaught = [];
  if (G.MAP && G.MAP.here(st) !== T.node) PK.leave(st, 'ушёл из корчмы');
};
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { if (st) st.poker = null; } catch (e) { if (G.DEBUG) throw e; } return st; };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) PK.check(r); } catch (e) { if (G.DEBUG) throw e; } return r; };
// going anywhere, or saying anything else, gets the hero up from the table
var _player = G.DM.player; G.DM.player = async function (st, text) { try { if (st && st.poker && TG.wants(text) !== 'poker') PK.leave(st, 'отвлекся на другое'); } catch (e) { if (G.DEBUG) throw e; } return _player.apply(this, arguments); };
if (G.MAP && G.MAP.visit) { var _visit = G.MAP.visit; G.MAP.visit = function (st, node) { try { if (st && st.poker && node !== st.poker.node) PK.leave(st, 'ушёл из корчмы'); } catch (e) { if (G.DEBUG) throw e; } return _visit.apply(this, arguments); }; }
// the player's words: «сыграю в покер», «перекинемся в карты», «холдем»
TG.WANT.unshift(['poker', /(покер|холд[еэ]м|картишк|(сыгра\S*|играть|играю|играем|поиграть|перекин\S*|партию|партейку|резаться|режемся|раскин\S*)[^.!?]{0,20}(в карт|карт[ыу]\b))/]);
// the master's [GAME kind=покер]
var _val = G.P.validate; G.P.validate = function (st, tags) { try { (tags || []).forEach(function (t) { if (t && t.tag === 'GAME' && t.args) { var k = lc(t.args.kind || t.args.игра || ''); if (/покер|холд|карт/.test(k)) t.args.kind = 'poker'; else if (!k && t.args._pos && /покер|холд|карт/.test(lc(t.args._pos[0]))) t.args.kind = 'poker'; } }); } catch (e) { if (G.DEBUG) throw e; } return _val.apply(this, arguments); };
var _open = TG.open; TG.open = function (st, kind, id, stake) { if (kind !== 'poker') return _open.apply(this, arguments); var lv = stake && own(PK.LEVELS, stake.lv) ? stake.lv : 'low'; return PK.sit(st, { lv: lv, ids: id ? [id] : [], buy: stake && stake.gold }); };
PK.DOC = '- Техасский холдем (покер): тоже на столе движка — до пяти жителей и герой, блайнды, ставки, вскрытие. Итог приходит строкой [ДВИЖОК] после того, как герой встал из-за стола; предложить партию можно тегом [GAME kind=poker vs="Имя"].';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + PK.DOC;
if (G.CX && G.CX.RULES) G.CX.RULES.push(['poker', 'Техасский холдем', [
  'Покер за общим столом корчмы: ты и от одного до пяти здешних жителей. Три стола: «По маленькой» (блайнды 1/2, взнос до 40 зол.), «Серебряный стол» (3/6, до 120), «Крупная игра» (10/20, до 400). Ты садишься с золотом из кошеля (не меньше десяти больших блайндов) и докупаешься между раздачами; встаёшь — фишки возвращаются в кошель.',
  'Раздача: кнопка дилера идёт по кругу, двое слева от неё ставят малый и большой блайнд (вдвоём малый ставит сам дилер). Каждому две карты в закрытую. Круг ставок, затем флоп — три общие карты, круг ставок, тёрн — четвёртая, круг, ривер — пятая, последний круг и вскрытие.',
  'Ходы: пас (сбросить карты), чек (если ставки нет), колл (уравнять), ставка или рейз (повысить не меньше чем на последнее повышение), ва-банк (всё, что есть). Лимита нет. Кто пошёл ва-банк, борется только за ту часть банка, которую покрыл, — остальное идёт в побочный банк.',
  'Побеждают лучшие пять карт из семи (две свои и пять общих). Старшинство снизу вверх: старшая карта, пара, две пары, тройка, стрит (пять подряд, туз может быть и единицей), флеш (пять одной масти), фулл-хаус (тройка и пара), каре (четыре одинаковых), стрит-флеш, роял-флеш (стрит-флеш до туза). При равенстве банк делят.',
  'Соперники играют по уму и характеру: гордые давят ставками, добрые и набожные осторожны, хитрые блефуют, пьющие играют на авось. Кто сколько может проиграть за день — столько и принесёт к столу.',
  'Твои уловки: «Прочитать стол» (Проницательность, раз за раздачу) — кто уверен, кто блефует; «Карта из рукава» (Ловкость рук, до флопа) — подменить слабую карту на старшую. Поймают — шулерство: фишки останутся на столе, стол разойдётся, стража узнает. Хитрецы за столом тоже бывают нечисты на руку — следи.']]);
})();
