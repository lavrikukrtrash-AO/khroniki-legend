// v0.9.15: Texas hold'em in the tavern (G.PK).
// Checks: cards and names; the hand evaluator (every category, kickers, the wheel, the best five of seven, equal hands); the
// tables and who sits down (skill, what they bring, refusals); sitting (gold, choices, limits); a hand by the book (button, blinds,
// heads-up order, who acts, legal moves, minimum raise, all-in); side pots, refunds and split pots on crafted hands; thousands of
// played hands without lost chips or stuck states; the residents' decisions (never fold when they can check); busting, top-ups,
// leaving (gold back, what the residents lost today, games counted, relations, fame, one line for the log and the master, the
// tavern block); leaving mid-hand; «Прочитать стол»; «Карта из рукава» (success, nothing, caught — the law); a palmed card seen;
// words and [GAME kind=покер]; travelling and other words get the hero up; saves (kept, mended, refunded); the rules; SYSTEM.
// Usage: node tests/v0915.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const PK = G.PK, TG = G.TG, FK = G.FK;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const cls = o.cls || 'rogue'; const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls, bg: 'convict', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, o.seed || 7); st.region = G.MAP.NODES[o.node || 'capital'].entry; G.MAP.ensure(st); st.pc.gold = o.gold != null ? o.gold : 500; return st; };
const C = s => s.split(' ').map(PK.card);
const E = s => PK.eval(C(s));
const sit = (st, lv, k, buy) => { const ops = PK.opps(st, lv).filter(o => o.ok); return PK.sit(st, { lv, ids: ops.slice(0, k || 3).map(o => o.p.id), buy: buy || PK.LEVELS[lv].cap }); };
const say = async (st, input, reply) => { const real = G.LLM.chat; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); try { return await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); } finally { G.LLM.chat = real; } };
const fixRnd = (v) => { const real = TG.rnd; TG.rnd = () => v; return () => { TG.rnd = real; }; };

(async () => {
// ================================================================ 1. cards and hands
ok(PK.cname(PK.card('Т♠')) === 'Т♠' && PK.cname(PK.card('10♥')) === '10♥' && PK.card('X♠') === -1 && PK.rank(PK.card('В♦')) === 11 && PK.red(PK.card('Д♥')) && !PK.red(PK.card('К♣')), 'cards: names, ranks, colours');
const d = PK.deck(); ok(d.length === 52 && new Set(d).size === 52, 'a deck of 52 different cards');
const cases = [['Т♠ К♠ Д♠ В♠ 10♠ 2♦ 3♣', 8, 'роял-флеш'], ['5♥ 4♥ 3♥ 2♥ Т♥ К♣ К♦', 8, 'стрит-флеш до пятёрки'], ['9♣ 9♦ 9♥ 9♠ Т♦ 2♣ 3♣', 7, 'каре девяток'], ['К♣ К♦ К♥ 7♠ 7♦ 7♣ 2♥', 6, 'фулл-хаус: короли и семёрки'],
  ['Т♦ 9♦ 6♦ 4♦ 2♦ К♣ К♦', 5, 'флеш до туза'], ['5♠ 4♦ 3♣ 2♥ Т♠ К♣ Д♦', 4, 'стрит до пятёрки'], ['8♠ 8♦ 8♣ К♥ 2♠ 4♦ 6♣', 3, 'тройка восьмёрок'], ['Д♠ Д♦ 7♣ 7♥ 3♠ 3♦ Т♣', 2, 'две пары: дамы и семёрки'], ['В♣ В♦ 9♠ 6♥ 4♣ 3♦ 2♠', 1, 'пара валетов'], ['Т♣ Д♦ 9♠ 6♥ 4♣ 3♦ 2♠', 0, 'старшая карта — туз']];
cases.forEach(([h, cat, name]) => { const e = E(h); ok(e.cat === cat && e.name === name, h + ' → ' + e.name); });
ok(cases.every((c, i) => i === 0 || E(cases[i - 1][0]).v > E(c[0]).v), 'categories rank in order');
ok(E('Т♠ Т♦ К♣ 7♥ 2♠').v > E('Т♣ Т♥ Д♣ 7♦ 2♦').v && E('Д♠ Д♦ 7♣ 7♥ Т♣ 3♦ 3♠').v === E('Д♣ Д♥ 7♠ 7♦ Т♦ 2♠ 2♦').v, 'kickers decide; equal hands are equal');
ok(E('5♠ 4♦ 3♣ 2♥ Т♠').v < E('6♠ 5♦ 4♣ 3♥ 2♠').v && E('Т♠ К♦ Д♣ В♥ 10♠').v > E('К♠ Д♦ В♣ 10♥ 9♠').v, 'the wheel is the lowest straight, ace-high the highest');
ok(E('К♣ К♦ К♥ Д♠ Д♦ Д♣ 2♥').name === 'фулл-хаус: короли и дамы' && E('7♣ 7♦ 7♥ 7♠ К♦ К♣ К♥').k[1] === 13, 'two triples make the higher full house; quads take the best kicker');
ok(E('2♥ 3♥ 4♥ 5♥ 7♠ 6♠ Т♣').cat === 4 && E('2♥ 3♥ 4♥ 5♥ 9♥ 6♠ Т♣').cat === 5 && E('2♥ 3♥ 4♥ 5♥ 6♥ 7♠ Т♣').cat === 8, 'four of a suit stay a straight; five make a flush; five in a row of one suit a straight flush');
ok(E('Т♠ Т♦').name === 'пара тузов' && E('К♠ 7♦').name === 'старшая карта — король', 'two cards before the flop');

// ================================================================ 2. the tables and the residents
ok(PK.LEVEL_KEYS.join() === 'low,mid,high' && PK.LEVELS.low.bb === 2 && PK.LEVELS.mid.sb === 3 && PK.LEVELS.high.cap === 400, 'three tables');
ok(TG.KINDS.poker && TG.KIND_KEYS.indexOf('poker') >= 0 && TG.KIND_KEYS.length === 5, 'the fifth tavern game');
let st = mk(); const all = TG.opps(st);
ok(all.length >= 3 && all.every(p => TG.stat(p, 'poker') >= -1 && TG.stat(p, 'poker') <= 5 && TG.KIND_KEYS.every(k => TG.stat(p, k) >= -1 && TG.stat(p, k) <= 5)), 'skill −1…5 for every game');
let ops = PK.opps(st, 'low'); ok(ops.some(o => o.ok) && ops.filter(o => o.ok).every(o => o.chips >= 12 && o.chips <= 40 && o.chips <= TG.purse(st, o.p)), 'what they bring: six big blinds up to the cap, no more than they can lose today');
const pious = all.find(p => p.tr === 'pious'); if (pious) ok(!PK.why(st, pious, 'high').ok && /грех/.test(PK.why(st, pious, 'high').why), 'the pious do not play for big money');
const sour = all[0]; st.minor = st.minor || {}; st.minor[sour.n] = Object.assign(st.minor[sour.n] || {}, { rel: -5 }); ok(!PK.why(st, sour, 'low').ok, 'a resident who hates the hero will not sit');
ok(!PK.can(mk({ gold: 10 }), 'low').ok && /20 зол/.test(PK.can(mk({ gold: 10 }), 'low').why), 'the hero needs ten big blinds');
ok(!PK.can(mk({ node: 'barrows' }), 'low').ok && !PK.can(mk({ node: 'monastery' }), 'low').ok, 'no cards in the wilds or the abbey');
ok(PK.buys(mk({ gold: 100 }), 'mid').join() === '60' && PK.buys(mk({ gold: 1000 }), 'mid').join() === '60,120', 'buy-ins within the purse');

// ================================================================ 3. sitting down
st = mk(); ok(!PK.sit(st, { lv: 'low', ids: [] }).ok, 'nobody chosen — no table');
const goodIds = PK.opps(st, 'low').filter(o => o.ok).map(o => o.p.id);
let r = PK.sit(st, { lv: 'low', ids: goodIds.concat(goodIds), buy: 30 });
ok(r.ok && st.poker.seats.length === Math.min(6, goodIds.length + 1) && st.pc.gold === 470 && PK.H(st.poker).stack === 30, 'at most five residents, the buy-in leaves the purse: ' + (r.why || ''));
ok(st.poker.seats.filter(s => s.id !== 'hero').every(s => st.games.n[s.id] === 1 && FK.met(st, FK.byId(st, s.id))), 'a game counted for each; strangers become acquaintances');
ok(!PK.sit(st, { lv: 'low', ids: goodIds }).ok, 'one table at a time');
ok(/Ты садишься за стол «По маленькой»/.test(st.poker.log[0]) && st.poker.street === 'idle', 'the table waits for the first hand');

// ================================================================ 4. a hand by the book
st = mk(); sit(st, 'low', 3, 40); let T = st.poker, chips0 = PK.chips(T);
r = PK.deal(st); ok(r.ok && T.hand === 1 && T.seats.every(s => s.cards.length === 2) && T.deck.length === 52 - 8, 'two cards each');
ok(T.sbI === (T.dealer + 1) % 4 && T.bbI === (T.dealer + 2) % 4, 'the small and the big blind left of the button');
ok(PK.chips(T) === chips0, 'no chip lost on the deal');
let g = 0; while (PK.legal(st) && g++ < 20) { const lg = PK.legal(st); ok(lg.check ? lg.toCall === 0 : lg.toCall > 0, 'a legal check or call'); PK.act(st, lg.check ? 'check' : 'call'); }
ok(T.street === 'done' && T.res && PK.chips(T) === chips0, 'the hand ends and the chips are all there');
// heads-up: the button posts the small blind and acts first before the flop
st = mk(); sit(st, 'low', 1, 40); T = st.poker; let hu = [];
for (let h = 0; h < 6; h++) { PK.deal(st); hu.push(T.sbI === T.dealer && T.bbI !== T.dealer); const heroBtn = T.seats[T.dealer].id === 'hero'; const firstLine = T.log.slice(T.log.findIndex(l => /— Раздача /.test(l) && l.indexOf('Раздача ' + T.hand + '.') >= 0) + 1)[0] || '';
  if (heroBtn) hu.push(!!PK.legal(st) && !/^[А-Я][а-я]+ (уравнивает|повышает|сбрасывает|ставит)/.test(firstLine) || T.street === 'done'); else hu.push(!PK.legal(st) || T.log.some(l => /(уравнивает|повышает|сбрасывает|ставит)/.test(l)));
  let k = 0; while (PK.legal(st) && k++ < 20) PK.act(st, 'fold'); if (T.over || PK.H(T).stack <= 0) break; }
ok(hu.every(Boolean), 'heads-up: the button is the small blind and acts first before the flop');
// legal moves
st = mk({ seed: 3 }); sit(st, 'mid', 2, 120); T = st.poker; let found = false;
for (let h = 0; h < 30 && !found; h++) { PK.deal(st); let lg = PK.legal(st);
  if (lg && lg.toCall > 0 && lg.raise) { found = true;
    ok(!PK.act(st, 'check').ok && /нужно уравнять/.test(PK.act(st, 'check').why), 'no check facing a bet');
    ok(lg.raise.min === T.high + T.minr && lg.raise.max === PK.H(T).bet + PK.H(T).stack, 'the minimum raise is the last raise again; the most is everything');
    ok(!PK.act(st, 'raise', lg.raise.min - 1).ok && !PK.act(st, 'raise', lg.raise.max + 1).ok, 'a raise outside the limits is refused');
    ok(!PK.act(st, 'jump').ok, 'unknown moves are refused');
    const was = PK.H(T).stack + PK.H(T).bet; ok(PK.act(st, 'allin').ok && (PK.H(T).allin || T.street === 'done'), 'all-in: ' + was); }
  let k = 0; while (PK.legal(st) && k++ < 20) PK.act(st, PK.legal(st).check ? 'check' : 'call'); if (T.over || PK.H(T).stack <= 0) break; }
ok(found, 'found a hand to test the moves');
ok(!PK.legal(mk()) && !PK.act(mk(), 'call').ok, 'no table — no moves');

// ================================================================ 5. pots: side pots, refunds, splits (crafted)
const craft = (stacks, ins, folds, hands, board) => { const s = mk(); sit(s, 'mid', stacks.length - 1, 120); const t = s.poker; t.seats = t.seats.slice(0, stacks.length);
  t.seats.forEach((x, i) => { x.stack = stacks[i]; x.in = ins[i]; x.bet = 0; x.fold = !!folds[i]; x.allin = stacks[i] === 0; x.cards = C(hands[i]); x.out = false; x.cheat = 0; });
  t.board = C(board); t.deck = PK.deck().filter(c => t.board.indexOf(c) < 0 && !t.seats.some(x => x.cards.indexOf(c) >= 0)); t.street = 'river'; t.dealer = 0; return s; };
st = craft([0, 0, 0], [10, 50, 50], [0, 0, 0], ['Т♠ Т♦', 'К♠ К♦', 'Д♠ Д♦'], '2♣ 7♦ 9♥ 4♠ 3♣'); T = st.poker; PK.showdown(st);
ok(T.res.pots.length === 2 && T.res.pots[0].amt === 30 && T.res.pots[0].win.join() === '0' && T.res.pots[1].amt === 80 && T.res.pots[1].win.join() === '1', 'side pot: the short all-in wins the main pot, the next best the side pot');
ok(T.seats[0].stack === 30 && T.seats[1].stack === 80 && T.seats[2].stack === 0 && T.seats.every(s => s.in === 0), 'the chips go where they belong');
st = craft([0, 0, 0], [100, 60, 20], [0, 0, 1], ['2♠ 3♦', 'Т♣ Т♥', 'К♠ К♦'], '8♣ 8♦ 9♥ Д♠ 4♣'); T = st.poker; PK.showdown(st);
ok(T.seats[0].stack === 40 && T.seats[1].stack === 140 && T.res.pots.length === 1, 'an uncalled bet comes back; a folded blind stays in the pot: ' + T.seats.map(s => s.stack));
st = craft([0, 0, 0], [21, 21, 21], [0, 0, 0], ['2♠ 3♦', '4♣ 5♥', '6♠ 7♦'], 'Т♠ К♦ Д♣ В♥ 10♠'); T = st.poker; PK.showdown(st);
ok(T.res.pots[0].win.length === 3 && T.seats.every(s => s.stack === 21), 'the board plays: three ways split');
st = craft([0, 0, 0], [11, 11, 0], [0, 0, 1], ['2♠ 3♦', '4♣ 5♥', '6♠ 7♦'], 'Т♠ К♦ Д♣ В♥ 10♠'); T = st.poker; T.seats[2].in = 1; T.seats[2].cards = C('6♠ 7♦'); PK.showdown(st);
ok(T.seats[1].stack === 12 && T.seats[0].stack === 11, 'the odd chip to the first seat left of the button');
st = craft([0, 0], [30, 30], [0, 0], ['Т♥ 10♠', '10♦ 5♣'], 'В♣ К♦ 10♣ 5♥ К♥'); T = st.poker; PK.showdown(st);
ok(T.seats[0].stack === 60 && T.res.hands[0] === 'две пары: короли и десятки, кикер — туз' && T.res.hands[1] === 'две пары: короли и десятки' && T.log.some(l => /Банк 60 — тебе \(две пары: короли и десятки, кикер — туз\)/.test(l)), 'the same hand by name: the kicker that decided it is named: ' + JSON.stringify(T.res.hands));
ok(PK.pots({ seats: [{ in: 5, fold: false, cards: [1, 2] }, { in: 10, fold: false, cards: [3, 4] }, { in: 10, fold: true, cards: [5, 6] }] }).map(p => p.amt + ':' + p.el.join('')).join() === '15:01,10:1', 'pots: levels and who may win them');

// ================================================================ 6. thousands of hands: no lost chips, nothing stuck
let stats = { hands: 0, show: 0, side: 0, split: 0, err: 0, foldFree: 0 };
const om = PK.move; PK.move = function (s, i, a, to) { const t = s.poker, x = t.seats[i]; if (x.id !== 'hero' && a === 'fold' && t.high - x.bet <= 0) stats.foldFree++; return om.apply(this, arguments); };
for (let seed = 1; seed <= 12; seed++) for (const lv of ['low', 'mid', 'high']) {
  const s = mk({ seed, gold: 3000, node: seed % 2 ? 'capital' : 'velgrad' }); const rr = sit(s, lv, 1 + seed % 5, PK.LEVELS[lv].cap); if (!rr.ok) continue; let total = PK.chips(s.poker);
  for (let h = 0; h < 40; h++) { if (!PK.deal(s).ok) break; stats.hands++; let k = 0;
    while (PK.legal(s) && k++ < 60) { const lg = PK.legal(s), R = G.rng(); const a = lg.check ? (R < 0.25 && lg.raise ? 'raise' : 'check') : R < 0.25 ? 'fold' : R < 0.8 ? 'call' : R < 0.9 && lg.raise ? 'raise' : 'allin'; if (!PK.act(s, a, a === 'raise' ? lg.raise.min : undefined).ok) stats.err++; }
    const t = s.poker; if (t.street !== 'done' || PK.chips(t) !== total) { stats.err++; break; }
    if (t.res.show) { stats.show++; if (t.res.pots.length > 1) stats.side++; if (t.res.pots.some(p => p.win.length > 1)) stats.split++; }
    if (PK.H(t).stack <= 0) { const rb = PK.rebuy(s); if (!rb.ok) break; total += rb.x; } if (t.over) break; }
  PK.leave(s); ok(!s.poker, 'the table is left'); }
PK.move = om;
ok(stats.hands > 500 && stats.err === 0, 'many hands, no errors, no chip lost: ' + JSON.stringify(stats));
ok(stats.show > 200 && stats.side > 0 && stats.split > 0, 'showdowns, side pots and splits happen');
ok(stats.foldFree === 0, 'a resident never folds when a check is free');

// ================================================================ 7. busting, top-up, leaving
st = mk(); sit(st, 'low', 2, 40); T = st.poker; const opp = T.seats[1], p1 = FK.byId(st, opp.id), lost0 = st.games.lost[opp.id] || 0, purse0 = TG.purse(st, p1);
opp.stack = 0; T.seats[2].stack += 0; r = PK.deal(st); ok(opp.out && T.log.some(l => /кошель пуст/.test(l)), 'a resident with no chips leaves the table');
let k = 0; while (PK.legal(st) && k++ < 20) PK.act(st, 'fold');
T.seats[2].stack = 0; T.street = 'done'; r = PK.deal(st); ok(!r.ok && T.over && /стол твой/.test(r.why), 'no residents left — the table is the hero\'s');
const H = PK.H(T); H.stack = 25; const before = st.pc.gold; r = PK.rebuy(st, 5);
ok(r.ok && H.stack === 30 && st.pc.gold === before - 5 && T.buyin === 45, 'top up between hands');
r = PK.rebuy(st); ok(r.ok && H.stack === T.cap && !PK.rebuy(st).ok, 'up to the table\'s cap, no more');
const gold1 = st.pc.gold, stack1 = H.stack; r = PK.leave(st, 'хватит');
ok(r.ok && !st.poker && st.pc.gold === gold1 + stack1, 'leaving: the chips back to the purse');
ok((st.games.lost[opp.id] || 0) === lost0 + opp.s0 && TG.purse(st, p1) === Math.max(0, purse0 - opp.s0), 'what a resident lost counts against what they can lose today');
ok(/^🃏 Техасский холдем · /.test(st.log[st.log.length - 1].s) && st.games.log.some(x => /Техасский холдем/.test(x.s)), 'one line for the log and the tavern');
const last = st.history[st.history.length - 1].content; ok(/^\[ДВИЖОК\] Покер \(техасский холдем\) в корчме/.test(last) && /блайнды 1\/2/.test(last) && /Почему встал: хватит/.test(last) && /итог не меняй/.test(last), 'the master hears the result');
ok(/Только что в корчме: Техасский холдем/.test(G.PR.context(st)), 'the tavern block in the context');
// a big win: fame
st = mk(); sit(st, 'mid', 2, 120); T = st.poker; PK.H(T).stack = T.buyin + 200; const fame0 = G.TW ? G.TW.fame(st, T.node) : 0; r = PK.leave(st);
ok(r.net === 200 && /о выигрыше заговорили/.test(r.line) && (!G.TW || G.TW.fame(st, 'capital') > fame0), 'a big win makes the hero known: ' + r.line);
// leaving mid-hand: the chips already bet stay
st = mk({ seed: 5 }); sit(st, 'low', 3, 40); T = st.poker; let midOk = false;
for (let h = 0; h < 20 && !midOk; h++) { PK.deal(st); const lg = PK.legal(st); if (lg && lg.toCall > 0 && lg.toCall < PK.H(T).stack) { PK.act(st, 'call'); if (PK.legal(st) && T.street !== 'done') { const inv = PK.H(T).in, stk = PK.H(T).stack, g0 = st.pc.gold; r = PK.leave(st); midOk = r.ok && st.pc.gold === g0 + stk && inv > 0; break; } }
  let q = 0; while (PK.legal(st) && q++ < 20) PK.act(st, 'fold'); if (!st.poker || T.over) break; }
ok(midOk, 'leaving mid-hand: the stack comes back, what was bet stays in the pot');

// ================================================================ 8. the hero's wits
st = mk({ seed: 9 }); sit(st, 'low', 3, 40); T = st.poker; PK.deal(st);
if (T.street !== 'done') { let undo = fixRnd(0.99); r = PK.readTable(st); undo();
  ok(r.ok && T.read.ok && Object.keys(T.read.who).length >= 1 && Object.values(T.read.who).every(w => /(блефует|уверен|приличное|не пришла)/.test(w)), 'reading the table: who is strong, who bluffs: ' + JSON.stringify(T.read.who));
  ok(!PK.readTable(st).ok, 'once a hand'); }
st = mk({ seed: 9 }); sit(st, 'low', 3, 40); T = st.poker; PK.deal(st);
if (T.street === 'pre' && !PK.H(T).fold) { const old = PK.H(T).cards.slice(), total = PK.chips(T); let undo = fixRnd(0.99); r = PK.sleeveCard(st); undo();
  ok(r.ok && r.swap && PK.rank(PK.H(T).cards.find(c => old.indexOf(c) < 0)) >= 12 && T.cheat === 1 && PK.chips(T) === total, 'a card from the sleeve: a high card swapped in, unseen');
  ok(!PK.sleeveCard(st).ok, 'once a hand');
  let q = 0; while (PK.legal(st) && q++ < 20) PK.act(st, PK.legal(st).check ? 'check' : 'call'); PK.leave(st); ok(/тайком подменил карту — никто не заметил/.test(st.history[st.history.length - 1].content), 'the master knows'); }
st = mk({ seed: 9 }); sit(st, 'low', 3, 40); T = st.poker; PK.deal(st);
if (T.street === 'pre') { const total = PK.chips(T), heroAll = PK.H(T).stack + PK.H(T).in; const opps = T.seats.filter(s => s.id !== 'hero').map(s => FK.byId(st, s.id)); opps.forEach(p => { st.minor[p.n] = Object.assign(st.minor[p.n] || {}, { rel: 0 }); });
  let undo = fixRnd(0); r = PK.sleeveCard(st); undo();
  ok(r.ok && r.caught && T.caught && T.over && PK.H(T).stack === 0 && T.forfeit === heroAll && PK.chips(T) === total, 'caught: the hero\'s chips stay on the table, the table breaks up');
  ok(!PK.deal(st).ok && !PK.rebuy(st).ok, 'no more hands, no top-up for a cheat');
  const crimes0 = JSON.stringify(st.town || {}); r = PK.leave(st);
  ok(/пойман на шулерстве|поймана на шулерстве/.test(r.line) && opps.every(p => st.minor[p.n].rel === -3) && JSON.stringify(st.town || {}) !== crimes0, 'caught: the law, the town\'s scorn, furious opponents: ' + r.line);
  ok(/пойман на шулерстве: его фишки остались на столе/.test(st.history[st.history.length - 1].content), 'the master hears of the scandal'); }
// a palmed card is seen
st = craft([0, 0, 0], [20, 20, 20], [0, 0, 0], ['2♠ 3♦', 'Т♣ Т♥', 'К♠ К♦'], '8♣ 8♦ 9♥ Д♠ 4♣'); T = st.poker; T.seats[1].cheat = 1; let undo = fixRnd(0.99); PK.showdown(st); undo();
ok(T.seats[1].fold && T.seats[1].thrown && T.seats[1].out && T.opCaught.length === 1 && T.seats[2].stack === 60, 'a palmed card seen: the cheat loses the pot and leaves');
ok(T.log.some(l => /прячет в рукав лишнюю карту/.test(l)), 'the log tells it');

// ================================================================ 9. words, tags, moving away
ok(TG.wants('Сыграю в покер с местными') === 'poker' && TG.wants('давай перекинемся в карты') === 'poker' && TG.wants('садимся за холдем') === 'poker' && TG.wants('сыграем в картишки') === 'poker', 'the words for hold\'em');
ok(TG.wants('смотрю в карты местности') !== 'poker' && TG.wants('сыграю в кости') === 'dice' && TG.wants('разворачиваю карту') === null, 'maps are not cards; dice are still dice');
st = mk(); let res = await say(st, 'Сыграю в покер', 'x'); ok(res.ok && res.game && st.gameOpen && st.gameOpen.kind === 'poker', 'the words open the tavern on hold\'em');
st = mk(); const t2 = G.P.validate(st, G.P.parse('Х.\n[GAME kind=покер]').tags); ok(t2.apply.some(a => a.k === 'game' && a.kind === 'poker'), '[GAME kind=покер] offers hold\'em');
st = mk(); sit(st, 'low', 2, 40); const g2 = st.pc.gold; res = await say(st, 'Иду к собору', 'Ты выходишь на площадь.'); ok(!st.poker && st.pc.gold > g2 && st.history.some(h => /Почему встал: отвлекся на другое/.test(h.content)), 'other words get the hero up from the table');
st = mk(); sit(st, 'low', 2, 40); res = await say(st, 'сыграю ещё в покер', 'x'); ok(st.poker && st.gameOpen && st.gameOpen.kind === 'poker', '…but not the words for hold\'em');
st = mk(); sit(st, 'low', 2, 40); st.region = G.MAP.NODES.brodishche.entry; G.MAP.ensure(st); G.MAP.visit(st, 'brodishche'); ok(!st.poker && st.history.some(h => /ушёл из корчмы/.test(h.content)), 'going away cashes out');
ok(TG.open(mk(), 'poker', TG.opps(mk())[0].id, { lv: 'low' }).ok, 'TG.open reaches the table too');

// ================================================================ 10. saves
st = mk(); sit(st, 'low', 2, 40); PK.deal(st); let m = G.DM.migrate(JSON.parse(JSON.stringify(st))); ok(m.poker && m.poker.seats.length === 3 && PK.chips(m.poker) === PK.chips(st.poker), 'a table in a save is kept');
let raw = JSON.parse(JSON.stringify(st)); raw.poker.seats = 'x'; const gb = raw.pc.gold; m = G.DM.migrate(raw); ok(!m.poker && m.pc.gold >= gb, 'a broken table is dropped, the hero\'s chips refunded');
raw = JSON.parse(JSON.stringify(st)); raw.poker.seats[0].stack = -5; m = G.DM.migrate(raw); ok(!m.poker, 'junk stacks are not kept');
raw = JSON.parse(JSON.stringify(st)); raw.region = G.MAP.NODES.brodishche.entry; m = G.DM.migrate(raw); ok(!m.poker && m.history.some(h => /Покер/.test(h.content)), 'a table in another place is cashed out on load');
raw = JSON.parse(JSON.stringify(mk())); raw.game = { kind: 'poker' }; m = G.DM.migrate(raw); ok(!m.game, 'hold\'em never sits in the single-game slot');
ok(G.DM.newState(G.E.newChar({ name: 'А', race: 'elf', cls: 'rogue', bg: 'convict', gender: 'f', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 2) }), 3).poker === null, 'a new game sits at no table');

// ================================================================ 11. the rules and the master
const rule = G.CX.RULES.find(x => x[0] === 'poker'); ok(rule && rule[1] === 'Техасский холдем' && rule[2].length >= 5 && /побочный банк/.test(rule[2].join(' ')) && /роял-флеш/.test(rule[2].join(' ')), 'the codex explains the rules and the hands');
ok(G.CX.entry(mk(), 'rules', 'poker'), 'the rules article opens');
ok(G.PR.SYSTEM.indexOf(PK.DOC) >= 0 && /\[GAME kind=poker/.test(G.PR.SYSTEM) && !/летописец/i.test(G.PR.SYSTEM), 'SYSTEM: hold\'em on the engine\'s table; no «летописец»');

console.log(bad ? 'V0915 FAILED ' + bad + '/' + n : 'V0915 OK ' + n + ' checks');
process.exit(bad ? 1 : 0);
})();
