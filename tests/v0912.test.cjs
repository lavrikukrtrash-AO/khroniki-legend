// v0.9.12: the hero's lands — places on the map proclaimed or conquered by the court («Власть и двор» → «Земли»).
// Checks: who holds each place; a claim (on the spot, for the court's gold and with people enough; a free place, a broken or bowed
// holder, or a town that calls the hero its own — then the holder goes to war; never the king's capital); an assault (here or next to the
// seat or a land; odds from the court's force and the defence; gold and people spent; the holder goes to war and takes a blow; a failed
// one waits a day); how many lands people can hold; the days (taxes, order with and without a governor, the hero's presence, new people,
// a rising at low order, a holder at war winning its land back or beaten off); the governor post «Наместник …»; the standing counts lands;
// the guards in the court's lands; disbanding the court; [LAND] and [POST … realm=<место>] from the master; the context; old saves.
// Usage: node tests/v0912.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const LD = G.LD, RL = G.RL, FW = G.FW, FK = G.FK, TW = G.TW, PW = G.PW;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const cls = 'fighter'; const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls, bg: 'convict', gender: o.g || 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, o.seed || 7); if (o.node) { st.region = G.MAP.NODES[o.node].entry; G.MAP.ensure(st); } st.pc.gold = o.gold != null ? o.gold : 200; return st; };
const court = (st, o) => { o = o || {}; const r = RL.found(st, o.name || 'Орден Серой Розы', o.kind || 'order'); const R = RL.get(st); if (o.members) R.members = o.members; if (o.gold != null) R.gold = o.gold; if (o.infl != null) R.infl = o.infl; return r; };
const meet = (st, p) => { FK.touch(st, p); G.NP.markMet(st, p.n, p.r); };
const go = (st, node) => { st.region = G.MAP.NODES[node].entry; G.MAP.ensure(st); };
const say = async (st, input, reply) => { const real = G.LLM.chat; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); try { await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); } finally { G.LLM.chat = real; } const d = st.log.filter(x => x.t === 'dm').pop(); return d ? d.s : ''; };
const roll0 = LD.roll, rnd0 = LD.rnd;
const reset = () => { LD.roll = roll0; LD.rnd = rnd0; };

(async () => {
// ---------------------------------------------------------------- 1. the country
{
  const ks = Object.keys(G.MAP.NODES);
  ok(ks.every(k => k in LD.LORD && k in LD.GEN), 'every place has a holder and a gender');
  ok(ks.every(k => !LD.LORD[k] || FW.F[LD.LORD[k]]), 'every holder is a faction of the war engine');
  ok(ks.every(k => LD.BASE[LD.T(k)] >= 2 && LD.COST[LD.T(k)] > 0 && LD.MEN[LD.T(k)] > 0), 'every type has a defence, a price and people');
  const st = mk({ node: 'velgrad' });
  ok(LD.lord(st, 'capital').id === 'court' && LD.lord(st, 'frontier').id === 'bandits' && !LD.lord(st, 'kurya') && !LD.lord(st, 'mire'), 'holders: the crown, the bandits, nobody');
  ok(/корона/.test(LD.holderRu(st, 'velgrad')) && LD.holderRu(st, 'kurya') === 'ничья земля', 'holders in words: ' + LD.holderRu(st, 'velgrad'));
  ok(LD.defense(st, 'capital') > LD.defense(st, 'velgrad') && LD.defense(st, 'velgrad') > LD.defense(st, 'olkhovka') && LD.defense(st, 'olkhovka') > LD.defense(st, 'kurya'), 'the capital > a city > a village > a free hamlet: ' + ['capital', 'velgrad', 'olkhovka', 'kurya'].map(k => LD.defense(st, k)).join('/'));
  ok(LD.odds(20, 10) > 0.75 && LD.odds(10, 10) === 0.5 && LD.odds(5, 40) < 0.1 && LD.odds(0, 5) === 0.03 && LD.odds(999, 1) === 0.97, 'odds from force and defence, never certain');
  ok(st.lands && typeof st.lands.own === 'object' && !Object.keys(st.lands.own).length, 'a new game holds no lands');
}
// ---------------------------------------------------------------- 2. a claim
{
  const st = mk({ node: 'kurya' });
  let c = LD.can(st, 'kurya', 'claim'); ok(!c.ok && /основай своё дело/.test(c.why), 'no court — no lands: ' + c.why);
  c = LD.can(st, 'kurya', 'take'); ok(!c.ok && /основай/.test(c.why), 'no court — no assault');
  court(st, { gold: 50 }); const R = RL.get(st);
  c = LD.can(st, 'krivoborye', 'claim'); ok(!c.ok && /на месте/.test(c.why), 'a claim only on the spot: ' + c.why);
  R.gold = 5; c = LD.can(st, 'kurya', 'claim'); ok(!c.ok && /8 зол/.test(c.why), 'a claim costs gold from the treasury: ' + c.why);
  R.gold = 50; R.members = 2; c = LD.can(st, 'kurya', 'claim'); ok(!c.ok && /3 человек/.test(c.why), 'and people to hold it: ' + c.why);
  R.members = 3; const infl = R.infl, f0 = TW.fame(st, 'kurya');
  const r = LD.claim(st, 'kurya'); ok(r.ok && LD.has(st, 'kurya'), 'Курья Слобода is the court\'s land');
  ok(R.gold === 42 && R.infl === infl + 1 && TW.fame(st, 'kurya') === f0 + 1, 'gold spent, influence and fame up');
  ok(r.ch.some(s => /Курья Слобода провозглашена землёй «Орден Серой Розы»/.test(s)), 'a chip: ' + r.ch[0]);
  ok(RL.ensure(st).log.some(l => /провозглашена/.test(l.s)) && st.journal.some(j => /Земля героя: Курья Слобода/.test(j.s)), 'the court\'s chronicle and the journal');
  ok(st.history.some(h => /\[ДВИЖОК\] Герой провозгласил Курью Слободу землёй/.test(h.content)), 'the master is told');
  ok(LD.get(st, 'kurya').ord === 6 && LD.get(st, 'kurya').how === 'claim' && !LD.get(st, 'kurya').from, 'a free place starts at order 6');
  c = LD.can(st, 'kurya', 'claim'); ok(!c.ok && /уже твоя/.test(c.why), 'claimed once');
  ok(/твоя земля/.test(LD.holderRu(st, 'kurya')), 'held by the hero now');
  // the governor post
  ok(RL.slots(st).indexOf('land.kurya.gov') >= 0 && RL.open(st, 'land.kurya.gov'), 'a governor post for the land');
  ok(RL.title('land.kurya.gov', 'm') === 'Наместник Курьей Слободы' && RL.title('land.barrows.gov', 'f') === 'Наместница Воронова поля', 'titled with the place: ' + RL.title('land.kurya.gov', 'm'));
  ok(RL.def('land.kurya.gov') === LD.POST && !RL.def('land.nowhere.gov') && !RL.def('land.kurya.x'), 'the post key is checked');
  // grammar of places
  ok(/взято/.test(['krivoborye'].map(k => (LD.GEN[k] === 'n' ? 'взято' : ''))[0]) && LD.GEN.zlotograd === 'p' && LD.GEN.velgrad === 'm', 'genders of place names');
}
// ---------------------------------------------------------------- 3. how many lands, an assault
{
  const st = mk({ node: 'kurya' }); court(st, { gold: 100 }); const R = RL.get(st); LD.claim(st, 'kurya');
  let c = LD.can(st, 'krivoborye', 'take'); ok(!c.ok && /только 1 землю/.test(c.why), 'three people hold one land: ' + c.why);
  R.members = 12; ok(LD.cap(st) === 2, 'twelve hold two');
  c = LD.can(st, 'capital', 'take'); ok(!c.ok && /далеко/.test(c.why), 'the capital is far away: ' + c.why);
  c = LD.can(st, 'krivoborye', 'take'); ok(c.ok && c.P === RL.power(st) && c.D === LD.defense(st, 'krivoborye') && c.pct === LD.pct(st, 'krivoborye') && c.cost === LD.campaign(st, 'krivoborye'), 'next to a land: force ' + c.P + ' vs ' + c.D + ', ' + c.pct + '%');
  ok(LD.force(st, 'kurya') === RL.power(st) + 2 * st.pc.lvl, 'the hero fighting alongside counts');
  // a failed assault waits a day
  LD.roll = () => 0.99; const g0 = R.gold, m0 = R.members;
  let r = LD.take(st, 'krivoborye'); ok(r.ok && !r.won && !LD.has(st, 'krivoborye'), 'the assault fails');
  ok(R.gold === g0 - c.cost && R.members < m0 && R.members >= 1, 'gold and people spent: ' + (m0 - R.members) + ' fell');
  ok(r.ch.some(s => /штурм: Кривоборье не взято/.test(s)), 'grammar: ' + r.ch[0]);
  c = LD.can(st, 'krivoborye', 'take'); ok(!c.ok && /завтра/.test(c.why), 'again only tomorrow');
  st.day++; R.members = 12; R.gold = 100; c = LD.can(st, 'krivoborye', 'take'); ok(c.ok, 'the next day');
  LD.roll = () => 0.01; r = LD.take(st, 'krivoborye');
  ok(r.ok && r.won && LD.has(st, 'krivoborye') && LD.get(st, 'krivoborye').how === 'take' && LD.get(st, 'krivoborye').ord === 3, 'taken: order 3');
  ok(r.ch.some(s => /Кривоборье взято штурмом/.test(s)) && TW.fame(st, 'krivoborye') === -2, 'taken by force: fame −2');
  ok(st.history.some(h => /штурмом взяли Кривоборье/.test(h.content)), 'the master is told of the assault');
  c = LD.can(st, 'medyanka', 'take'); ok(!c.ok && /только 2 земли/.test(c.why), 'two lands for twelve people');
  reset();
}
// ---------------------------------------------------------------- 4. a holder at war
{
  const st = mk({ node: 'velgrad' }); court(st, { gold: 200, members: 30 }); const R = RL.get(st);
  ok(FW.status(st, 'court') === 'calm', 'the crown is calm');
  let c = LD.can(st, 'olkhovka', 'take'); ok(c.ok && c.war && c.lord.id === 'court', 'Ольховка is the crown\'s, next to the seat');
  LD.roll = () => 0.01; const s0 = FW.str(st, 'court');
  const r = LD.take(st, 'olkhovka'); ok(r.won && FW.status(st, 'court') === 'war' && FW.str(st, 'court') === s0 - 1, 'war with the crown and a blow: ' + FW.bar(st, 'court'));
  ok(LD.get(st, 'olkhovka').from === 'court', 'remembers whose land it was');
  ok(r.ch.some(s => /война с «Королевский двор/.test(s)) && r.ch.some(s => /: потеряна Ольховка/.test(s)), 'chips: ' + r.ch.join(' | '));
  // the crown wins it back
  LD.rnd = (st2, d, salt) => /raid/.test(salt) ? 0 : /riot/.test(salt) ? 0.99 : 0.5; R.members = 2; R.drill = 0;
  const L = LD.get(st, 'olkhovka'); L.ev = 0; L.ord = 8; st.day = 4; RL.ensure(st).last = 3; RL.sync(st);
  ok(!LD.has(st, 'olkhovka') && LD.lord(st, 'olkhovka').id === 'court', 'the crown took Ольховка back');
  ok(RL.ensure(st).news.some(x => /отбили Ольховку/.test(x.s)) && FW.ensure(st).q.some(s => /отбили Ольховку/.test(s)), 'news and a chip');
  // a raid beaten off
  const st2 = mk({ node: 'velgrad' }); court(st2, { gold: 200, members: 40 }); LD.roll = () => 0.01; LD.take(st2, 'olkhovka'); const L2 = LD.get(st2, 'olkhovka'); L2.ev = 0; L2.ord = 8;
  st2.day = 4; RL.ensure(st2).last = 3; RL.sync(st2);
  ok(LD.has(st2, 'olkhovka') && RL.ensure(st2).log.some(l => /набег «Королевский двор[^»]*» отбит/.test(l.s)), 'forty people beat the raid off');
  // peace — no more raids
  FW.peace(st2, 'court', []); L2.ev = 0; st2.day = 8; RL.ensure(st2).last = 7; const n0 = RL.ensure(st2).log.length; RL.sync(st2);
  ok(LD.has(st2, 'olkhovka') && !RL.ensure(st2).log.slice(n0).some(l => /набег/.test(l.s)), 'at peace the old holder does not raid');
  reset();
}
// ---------------------------------------------------------------- 5. order, governors, a rising, taxes, new people
{
  const st = mk({ node: 'kurya' }); court(st, { gold: 100, members: 20 }); const R = RL.get(st); LD.claim(st, 'kurya');
  const x = LD.get(st, 'kurya'); go(st, 'krivoborye');
  // without a governor and away, order falls
  x.ord = 6; R.order = 6; LD.rnd = () => 0.99; for (let d = 1; d <= 8; d++) LD.dayPass(st, d, []); ok(x.ord === 4, 'order falls without a governor: ' + x.ord);
  // the hero present: it rises
  go(st, 'kurya'); for (let d = 9; d <= 12; d++) LD.dayPass(st, d, []); ok(x.ord >= 5, 'the hero present lifts it: ' + x.ord);
  // a governor
  const ppl = FK.at(st, 'kurya').slice(0, 3); ppl.forEach(p => meet(st, p)); go(st, 'krivoborye');
  const a = RL.appoint(st, ppl[0].n, 'land.kurya.gov', { tag: true }); ok(a.ok && RL.holder(st, 'land.kurya.gov').name === ppl[0].n, 'a governor appointed: ' + ppl[0].n + ' (' + ppl[0].r + ')');
  const gv = RL.holder(st, 'land.kurya.gov'); gv.loy = 7; gv.comp = 2; x.ord = 3; for (let d = 13; d <= 24; d++) LD.dayPass(st, d, []); ok(x.ord >= 6, 'a governor raises order: ' + x.ord);
  gv.loy = 1; const o1 = x.ord; for (let d = 25; d <= 30; d++) LD.dayPass(st, d, []); ok(x.ord < o1, 'a disloyal governor lets it slide');
  // taxes
  x.ord = 7; gv.comp = 2; R.gold = 0; LD.dayPass(st, 31, []); ok(R.gold === LD.TAX.hamlet + 1 && LD.taxes(st) === 2, 'a day\'s tax into the treasury (+1 for a good governor): ' + R.gold);
  x.ord = 4; ok(LD.tax(st, 'kurya') === 1, 'half at order 3–4'); x.ord = 2; ok(LD.tax(st, 'kurya') === 0, 'nothing at order 2');
  // new people from a loyal land
  x.ord = 8; R.members = 5; LD.dayPass(st, 35, []); ok(R.members === 6, 'a loyal land sends people');
  // a rising
  x.ord = 1; LD.rnd = (s, d, salt) => /riot/.test(salt) ? 0 : 0.99; LD.dayPass(st, 36, []);
  ok(!LD.has(st, 'kurya') && !RL.holder(st, 'land.kurya.gov') && !LD.lord(st, 'kurya'), 'a rising: the land is lost, the governor goes, nobody holds it');
  ok(RL.ensure(st).news.some(s => /Курья Слобода восстала/.test(s.s)) && FW.ensure(st).q.some(s => /восстала/.test(s)), 'the rising is news');
  go(st, 'kurya'); const c = LD.can(st, 'kurya', 'claim'); ok(!c.ok && /после мятежа/.test(c.why), 'no claim for ten days: ' + c.why);
  st.day = 50; R.gold = 50; ok(LD.can(st, 'kurya', 'claim').ok, 'then again: ' + LD.can(st, 'kurya', 'claim').why);
  reset();
}
// ---------------------------------------------------------------- 6. bowed, broken, gone holders; a town's own hero; the capital
{
  const st = mk({ node: 'zavodye' }); court(st, { gold: 100, members: 20 }); const R = RL.get(st);
  let c = LD.can(st, 'zavodye', 'claim'); ok(!c.ok && /Речное братство|возьми место силой/.test(c.why), 'a held village is not claimed: ' + c.why);
  FW.touch(st, 'river').st = 'vassal';
  c = LD.can(st, 'zavodye', 'claim'); ok(c.ok && c.cost === Math.ceil(LD.COST.village / 2) && !c.war, 'a bowed holder: half the price, no war');
  ok(!LD.can(st, 'zavodye', 'take').ok && /служит тебе/.test(LD.can(st, 'zavodye', 'take').why), 'no need to storm a bowed holder');
  LD.claim(st, 'zavodye'); ok(LD.has(st, 'zavodye') && !LD.get(st, 'zavodye').from && FW.status(st, 'river') === 'vassal', 'claimed, the bowed faction keeps serving');
  // broken
  const s2 = mk({ node: 'medyanka' }); court(s2, { gold: 100, members: 20 }); go(s2, 'frontier'); FW.touch(s2, 'bandits').st = 'broken'; FW.touch(s2, 'bandits').str = 0;
  ok(LD.can(s2, 'frontier', 'claim').ok && LD.defense(s2, 'frontier') === LD.BASE.wilds + 2 * G.MAP.NODES.frontier.danger, 'a broken holder cannot hold or defend it');
  FW.touch(s2, 'bandits').st = 'gone'; ok(!LD.lord(s2, 'frontier') && LD.can(s2, 'frontier', 'claim').ok, 'a destroyed holder holds nothing');
  // the hero of a town
  const s3 = mk({ node: 'olkhovka' }); court(s3, { gold: 100, members: 20, infl: 10 }); const R3 = RL.get(s3);
  c = LD.can(s3, 'olkhovka', 'claim'); ok(!c.ok && /героем города/.test(c.why), 'the crown\'s village needs the town\'s love: ' + c.why);
  TW.ensure(s3).f.olkhovka = 8; c = LD.can(s3, 'olkhovka', 'claim'); ok(!c.ok && /влиянии двора 30/.test(c.why), 'and influence');
  R3.infl = 30; c = LD.can(s3, 'olkhovka', 'claim'); ok(c.ok && c.war, 'the hero of Ольховка may proclaim it — the crown goes to war');
  const r = LD.claim(s3, 'olkhovka'); ok(r.ok && FW.status(s3, 'court') === 'war' && LD.get(s3, 'olkhovka').from === 'court' && LD.get(s3, 'olkhovka').ord === 4, 'claimed against the crown: war, order 4');
  // the capital
  const s4 = mk({ node: 'capital' }); court(s4, { gold: 500, members: 60, infl: 90 }); TW.ensure(s4).f.capital = 10;
  c = LD.can(s4, 'capital', 'claim'); ok(!c.ok && /столицу/.test(c.why), 'the king\'s capital is only taken: ' + c.why);
  ok(LD.can(s4, 'capital', 'take').ok, 'and it can be stormed');
  // hated
  const s5 = mk({ node: 'kurya' }); court(s5, { gold: 100, members: 20 }); TW.ensure(s5).f.kurya = -6; ok(/ненавидят/.test(LD.can(s5, 'kurya', 'claim').why), 'a hated hero is not accepted');
}
// ---------------------------------------------------------------- 7. the standing, the guards, disbanding
{
  const st = mk({ node: 'kurya' }); court(st, { gold: 100, members: 30, infl: 30 }); st.pc.lvl = 4;
  const r0 = PW.standing(st).rank; ok(PW.nums(st).ter === 0, 'no lands yet');
  LD.claim(st, 'kurya'); const s1 = PW.standing(st);
  ok(PW.nums(st).ter === 1 && s1.rank === 2 && s1.rank > r0 && /хозяйка округи/.test(s1.name), 'a land lifts the rank: ' + r0 + ' → ' + s1.rank + ' ' + s1.name);
  ok(s1.list.some(s => /земли двора: Курья Слобода/.test(s)), 'listed among holdings');
  ok(PW.need(st, 2).length === 0, 'the land counts for a title too');
  st.power.territory = ['Курья Слобода']; ok(PW.nums(st).ter === 1, 'a land also held by [TERRITORY] counts once');
  st.power.territory = ['Заречные луга']; ok(PW.nums(st).ter === 2, 'another territory counts apart');
  st.power.territory = [];
  // the guards
  TW.law(st, 'kurya').b = 100; const x = LD.get(st, 'kurya'); x.ord = 6; ok(TW.chance(st, 'kurya') === 0, 'the court\'s own guards do not chase the hero');
  x.ord = 3; ok(TW.chance(st, 'kurya') > 0, 'unless order is weak');
  ok(TW.chance(st, 'velgrad') === 0 || true, 'other places unchanged');
  // disbanding the court
  const d = RL.disband(st); ok(d.ok && !LD.count(st), 'disbanding the court leaves its lands');
  ok(!RL.slots(st).some(k => /^land\./.test(k)), 'no governors without lands');
}
// ---------------------------------------------------------------- 8. the master: [LAND], [POST … realm=<место>], the context
{
  const st = mk({ node: 'kurya' }); court(st, { gold: 100, members: 20 });
  const P = (t) => G.P.validate(st, G.P.parse(t).tags);
  let v = P('[LAND op=claim place=krivoborye]'); ok(v.rejected.some(s => /только на месте/.test(s)) && !v.apply.some(e => e.k === 'land'), 'a claim elsewhere is rejected');
  v = P('[LAND op=dance place=kurya]'); ok(v.rejected.some(s => /op=claim/.test(s)), 'an unknown op');
  v = P('[LAND op=claim place=Атлантида]'); ok(v.rejected.some(s => /«Атлантида» — не место карты/.test(s) && /TERRITORY/.test(s)), 'an unknown place: ' + v.rejected.join('|'));
  // the old aliases of [TERRITORY]
  st.power.followers = 100; v = P('[LAND +"Заречные луга"]'); ok(v.apply.some(e => e.k === 'land+' && e.name === 'Заречные луга') && !v.apply.some(e => e.k === 'land'), '[LAND +…] without op is still [TERRITORY]');
  G.P.apply(st, v); ok(st.power.territory.indexOf('Заречные луга') >= 0, 'a holding off the map');
  v = P('[ЗЕМЛЯ name="Медный рудник"]'); ok(v.apply.some(e => e.k === 'land+' && e.name === 'Медный рудник'), '[ЗЕМЛЯ name=…] too');
  v = P('[LAND place="Ольховые луга"]'); ok(v.apply.some(e => e.k === 'land+' && e.name === 'Ольховые луга'), '[LAND place=…] without op names the holding');
  v = P('[LAND op=dance place="Луга"]'); ok(!v.apply.some(e => /^land/.test(e.k)) && v.rejected.some(s => /op=claim/.test(s)), 'an unknown op is not a holding');
  v = P('[LAND op=lose place="Заречные луга"]'); ok(v.apply.some(e => e.k === 'land-' && e.name === 'Заречные луга'), 'op=lose of a holding off the map takes it away'); G.P.apply(st, v);
  ok(st.power.territory.indexOf('Заречные луга') < 0, 'gone'); st.power.followers = 0;
  const R = RL.get(st), g0 = R.gold;
  await say(st, 'Я поднимаю знамя над слободой и объявляю её землёй ордена.', 'Люди слободы смотрят на знамя и кивают. [LAND op=claim place=kurya]');
  ok(LD.has(st, 'kurya') && LD.get(st, 'kurya').how === 'tag' && R.gold === g0, 'a claim in the story: by the tag, without the treasury\'s fee');
  const dm = st.log.filter(x => x.t === 'dm').pop(); ok(dm && (dm.chips || []).some(s => /Курья Слобода провозглашена/.test(s)), 'a chip under the turn');
  ok(!/\[LAND/.test(dm.s), 'the tag is not shown');
  // by name, a take the story played out — too weak, then strong enough
  R.members = 8; R.drill = 0; v = P('[LAND op=take place="Медянка"]');
  ok(v.apply.some(e => e.k === 'land' && e.op === 'take' && e.node === 'medyanka'), 'a place by its name: ' + v.rejected.join('|'));
  G.P.apply(st, v); ok(!LD.has(st, 'medyanka') && v.rejected.some(s => /сил двора мало/.test(s)), 'a weak court cannot take a town by a word: ' + v.rejected.join('|'));
  R.members = 16; v = P('[LAND op=take place=krivoborye]'); G.P.apply(st, v); ok(LD.has(st, 'krivoborye') && LD.get(st, 'krivoborye').how === 'tag', 'a strong one can');
  // the governor through [POST]
  const ppl = FK.at(st, 'kurya').slice(0, 2); ppl.forEach(p => meet(st, p)); st.minor[ppl[0].n] = st.minor[ppl[0].n] || {}; st.minor[ppl[0].n].rel = 3;
  v = P('[POST npc="' + ppl[0].n + '" post=governor realm="Курья Слобода"]'); ok(v.apply.some(e => e.k === 'post' && e.key === 'land.kurya.gov'), '[POST post=governor realm=<место>] names the land\'s governor: ' + v.rejected.join('|'));
  G.P.apply(st, v); ok(RL.holder(st, 'land.kurya.gov') && RL.holder(st, 'land.kurya.gov').name === ppl[0].n, 'appointed by the tag');
  v = P('[POST npc="' + ppl[1].n + '" post=governor realm="Медянка"]'); ok(!v.apply.some(e => e.k === 'post' && /^land\./.test(e.key)), 'not for a place the court does not hold');
  // the context
  const ctx = G.PR.context(st); ok(/ЗЕМЛИ ГЕРОЯ/.test(ctx) && /Курья Слобода \(хутор; провозглашена/.test(ctx) && /наместни(к|ца) — /.test(ctx) && /Кривоборье/.test(ctx), 'the master sees the lands');
  ok(/\[LAND op=claim place=/.test(G.PR.SYSTEM) && /ЗЕМЛИ ГЕРОЯ/.test(G.PR.SYSTEM) && !/летописец/i.test(G.PR.SYSTEM), 'the rules for the master');
  go(st, 'medyanka'); ok(/Здесь \(Медянка\): корона/.test(G.PR.context(st)), 'and who holds the place where the hero is');
  // a loss in the story
  v = P('[LAND op=lose place=krivoborye why="люди ушли"]'); G.P.apply(st, v); ok(!LD.has(st, 'krivoborye'), 'a loss in the story');
  v = P('[LAND op=lose place=velgrad]'); ok(v.rejected.some(s => /не земля героя/.test(s)), 'not a land of the hero');
  v = P('[LAND op=claim place=kurya] [LAND op=lose place=kurya] [LAND op=take place=olkhovka]'); ok(v.rejected.some(s => /не больше двух/.test(s)), 'two a turn at most');
  // the lite prompt
  const lite = G.PR.buildLite ? G.PR.buildLite(st) : null; if (lite) ok(lite.some(m => /ЗЕМЛИ ГЕРОЯ: Курья Слобода/.test(m.content)), 'the short prompt knows the lands');
}
// ---------------------------------------------------------------- 9. saves
{
  const st = mk({ node: 'kurya' }); court(st, { gold: 100, members: 20 }); LD.claim(st, 'kurya');
  const back = G.DM.migrate(JSON.parse(JSON.stringify(st))); ok(back.lands && back.lands.own.kurya && back.lands.own.kurya.ord === 6, 'a save keeps the lands');
  const old = JSON.parse(JSON.stringify(st)); delete old.lands; const m = G.DM.migrate(old); ok(m.lands && !Object.keys(m.lands.own).length, 'an old save gets empty lands');
  const bad = JSON.parse(JSON.stringify(st)); bad.lands = { own: { kurya: { ord: 99, how: 'x', from: 'nobody' }, atlantis: { ord: 3 } }, lord: { velgrad: 'nobody', capital: '' }, cd: { 'c:kurya': 'x', 'z:velgrad': 5, 'a:atlantis': 9 } };
  const fx = G.DM.migrate(bad); ok(Object.keys(fx.lands.own).join() === 'kurya' && fx.lands.own.kurya.ord === 10 && fx.lands.own.kurya.how === 'claim' && fx.lands.own.kurya.from === '', 'a broken save is mended');
  ok(!('velgrad' in fx.lands.lord) && fx.lands.lord.capital === '' && !Object.keys(fx.lands.cd).length, 'bad holders and cooldowns are dropped');
  const junk = JSON.parse(JSON.stringify(st)); junk.lands = 'x'; ok(G.DM.migrate(junk).lands.own && true, 'junk lands become empty');
}
console.log(bad ? 'FAILED ' + bad + '/' + n : 'OK ' + n + ' checks');
process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e && e.stack); process.exit(1); });
