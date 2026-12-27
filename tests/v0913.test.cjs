// v0.9.13: the court's lands grow (G.LD: buildings, ruins rebuilt, wilds settled, hamlet → village → town → city, the way of life,
// names) and the look of the hero's gear is the player's (G.GL: armour, helmet, cloak, shield, weapon; a name for a thing; the byname).
// Checks: the tables; what growing and building need (order, buildings, palisade, walls and market, people, gold, slots, size, one work
// at a time) and what they cost (the way «Ремесло», the governor's speed); works end on their day in the court's day; what buildings and
// ways add (defence, hold, taxes, order, fewer riots, new people, fame); walls replace the palisade; ruins rebuilt into a named hamlet:
// the map, the town module, the grammar and the master see it; a new name only for what the court built; names that clash or are
// junk; a lost land loses its work, keeps its walls; saves; a new game resets the world; junk in the save. The forge: parts, cuts
// within weight, materials, a clean look, the price only for what changes (enchanted things cost more), who works (settlement, wilds,
// the land's forge, the hideout's workshop), gold, the fight, a name for free, back to the old look; the portrait reads the look
// (armour cut, metal, paint, own colour, trim, tabard, emblem, arms, polish; helmet shape and horns; cloak; shield arms and division;
// weapon glow and grip) and draws a new picture; the master's words; the byname; saves; no «летописец» in SYSTEM.
// Usage: node tests/v0913.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const LD = G.LD, RL = G.RL, TW = G.TW, GL = G.GL, GP = G.GP, FW = G.FW;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const cls = o.cls || 'fighter'; const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls, bg: 'convict', gender: o.g || 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, o.seed || 7); if (o.node) go(st, o.node); st.pc.gold = o.gold != null ? o.gold : 300; return st; };
const go = (st, node) => { st.region = G.MAP.NODES[node].entry; G.MAP.ensure(st); };
const court = (st, o) => { o = o || {}; RL.found(st, o.name || 'Орден Серой Розы', o.kind || 'order'); const R = RL.get(st); R.members = o.members != null ? o.members : 30; R.gold = o.gold != null ? o.gold : 1000; R.infl = 40; return R; };
const days = (st, k) => { for (let i = 0; i < k; i++) { st.day = (st.day || 1) + 1; RL.dayPass(st, st.day, []); } };

// ================================================================ 1. tables
ok(LD.GROW.ruins.to === 'hamlet' && LD.GROW.wilds.to === 'hamlet' && LD.GROW.hamlet.to === 'village' && LD.GROW.village.to === 'town' && LD.GROW.town.to === 'city' && !LD.GROW.city && !LD.GROW.monastery, 'the ladder');
ok(LD.GROW.village.req[0] === 'palisade' && LD.GROW.town.req.join() === 'walls,market', 'a town needs a palisade, a city walls and a market');
ok(LD.BLD_ORDER.length === 9 && LD.BLD.walls.up === 'palisade' && LD.BLD.walls.rank === 3, 'nine buildings; walls replace the palisade, only in a town');
ok(LD.SLOTS.hamlet === 2 && LD.SLOTS.city === 7 && LD.SLOTS.ruins === 0, 'slots by size');
ok(LD.WAY_ORDER.join() === 'farm,trade,craft,guard,faith', 'five ways of life');
ok(Object.keys(LD.NEWNAME).every(k => /^(ruins|wilds)$/.test(LD.W0[k].type)), 'a name ready for every ruin and wild place');
ok(LD.genOf('Злотоград') === 'm' && LD.genOf('Огнеславль') === 'm' && LD.genOf('Марьино') === 'n' && LD.genOf('Новая Слобода') === 'f' && LD.genOf('Сосны') === 'p' && LD.genOf('Марь') === 'f', 'the gender of a new name');
ok(LD.casesOf('Злотоград').join('|') === 'Злотограда|в Злотограде' && LD.casesOf('Огнеславль').join('|') === 'Огнеславля|в Огнеславле' && LD.casesOf('Марьино').join('|') === 'Марьина|в Марьине' && LD.casesOf('Ракитка').join('|') === 'Ракитки|в Ракитке', 'the cases of a new name');
ok(LD.accOf('Новая Слобода') === 'Новую Слободу' && LD.accOf('Злотоград') === 'Злотоград', 'the accusative');

// ================================================================ 2. build and grow a hamlet
let st = mk({ node: 'kurya' }); let R = court(st); LD.claim(st, 'kurya');
let c = LD.canGrow(st, 'kurya'); ok(!c.ok && /построй здесь ещё 1 постройку/.test(c.why) && c.cost === 50 && c.days === 5, 'a hamlet grows after one building: ' + c.why);
c = LD.canBuild(st, 'kurya', 'market'); ok(!c.ok && /только в селе и больше/.test(c.why), 'no market in a hamlet');
c = LD.canBuild(st, 'kurya', 'walls'); ok(!c.ok && /только в городке и городе/.test(c.why), 'no walls in a hamlet');
let r = LD.build(st, 'kurya', 'mill'); ok(r.ok && R.gold === 1000 - 8 - 25 && LD.dev(st, 'kurya').pj.end === 4, 'the mill: 25 gold, ready on day 4');
ok(/Мельница и амбары/.test(r.say) && st.history.some(h => /заложили: мельница и амбары/.test(h.content)), 'the master hears');
c = LD.canBuild(st, 'kurya', 'palisade'); ok(!c.ok && /уже идёт работа: мельница и амбары \(до дня 4\)/.test(c.why), 'one work at a time');
ok(LD.used(st, 'kurya') === 1 && LD.slots(st, 'kurya') === 2, 'a slot is taken by the work');
const tax0 = LD.tax(st, 'kurya');
days(st, 2); ok(!LD.built(st, 'kurya', 'mill'), 'not yet on day 3');
days(st, 1); ok(LD.built(st, 'kurya', 'mill') && !LD.dev(st, 'kurya').pj, 'the mill stands on day 4');
ok(RL.get(st).log.some(l => /построено — мельница и амбары/.test(l.s)) && st.journal.some(j => /построено: мельница/.test(j.s)), 'the court\'s log and the journal');
ok(LD.tax(st, 'kurya') === tax0 + 1, 'the mill adds a tax: ' + LD.tax(st, 'kurya'));
ok(LD.fx(st, 'kurya', 'ord') === 1, 'the mill lifts the order');
LD.get(st, 'kurya').ord = 4; c = LD.canGrow(st, 'kurya'); ok(!c.ok && /нужен порядок 5 \(сейчас 4\)/.test(c.why), 'growing needs order');
LD.get(st, 'kurya').ord = 7; R.members = 5; c = LD.canGrow(st, 'kurya'); ok(!c.ok && /нужно 6 человек/.test(c.why), 'and people'); R.members = 30;
const g0 = R.gold; R.gold = 10; c = LD.canGrow(st, 'kurya'); ok(!c.ok && /в казне 10 зол\., нужно 50/.test(c.why), 'and gold'); R.gold = g0;
r = LD.grow(st, 'kurya'); ok(r.ok && R.gold === g0 - 50, 'growing begins');
const T0 = G.MAP.NODES.kurya.type; days(st, 5);
ok(T0 === 'hamlet' && G.MAP.NODES.kurya.type === 'village' && LD.typeRu('kurya') === 'село', 'Курья Слобода is a village');
ok(RL.get(st).news.some(x => /выросла: теперь это село/.test(x.s)) && st.history.some(h => /Земля двора выросла/.test(h.content)), 'news and the master');
ok(LD.slots(st, 'kurya') === 3 && LD.canBuild(st, 'kurya', 'market').ok, 'a village has three slots and a market');
ok(G.FK.COUNT[G.FK.typeOf('kurya')] === 6, 'more townsfolk for a village');
// a town: palisade
c = LD.canGrow(st, 'kurya'); ok(!c.ok && /еще|ещё 1 постройку|сначала нужно: частокол/.test(c.why), 'a village wants more: ' + c.why);
LD.build(st, 'kurya', 'palisade'); days(st, 2); LD.get(st, 'kurya').ord = 8;
c = LD.canGrow(st, 'kurya'); ok(c.ok && c.cost === 120 && c.days === 8, 'with a palisade and two buildings a village may grow: ' + JSON.stringify(c.why || ''));
const def0 = LD.defense(st, 'kurya'), hold0 = LD.hold(st, 'kurya');
LD.grow(st, 'kurya'); days(st, 8); ok(G.MAP.NODES.kurya.type === 'town' && TW.lawOf('kurya') !== TW.lawOf('krivoborye'), 'a town with a town\'s law');
ok(LD.slots(st, 'kurya') === 5, 'a town has five slots');
LD.build(st, 'kurya', 'walls'); days(st, 6);
ok(LD.built(st, 'kurya', 'walls') && !LD.built(st, 'kurya', 'palisade'), 'stone walls replace the palisade');
ok(LD.defense(st, 'kurya') > def0 + 5 && LD.hold(st, 'kurya') > hold0 + 3, 'walls: more defence and hold');
c = LD.canBuild(st, 'kurya', 'palisade'); ok(!c.ok && c.done, 'no palisade over the walls');
c = LD.canGrow(st, 'kurya'); ok(!c.ok && /ещё 2 постройки \(нужно 4\)/.test(c.why), 'a city needs four buildings: ' + c.why);
LD.build(st, 'kurya', 'inn'); days(st, 3); LD.build(st, 'kurya', 'watch'); days(st, 2); LD.get(st, 'kurya').ord = 8; c = LD.canGrow(st, 'kurya');
ok(!c.ok && /сначала нужно: торг/.test(c.why), 'and a market: ' + c.why);
LD.build(st, 'kurya', 'market'); days(st, 3); LD.get(st, 'kurya').ord = 8; c = LD.canGrow(st, 'kurya'); ok(c.ok && c.cost === 300, 'now a city may grow');
ok(LD.fx(st, 'kurya', 'tax') === 1 + 2 + 2, 'in a town the market and the inn pay double: ' + LD.fx(st, 'kurya', 'tax'));
LD.grow(st, 'kurya'); days(st, 14); ok(G.MAP.NODES.kurya.type === 'city' && LD.SLOTS.city === LD.slots(st, 'kurya'), 'a city at last');
c = LD.canGrow(st, 'kurya'); ok(!c.ok && c.top && /большой город/.test(c.why), 'a city grows no more');
ok(G.MAP.NODES.kurya.danger === 1, 'a city is safe');
// stop a work
LD.build(st, 'kurya', 'shrine'); const gs = RL.get(st).gold; r = LD.stop(st, 'kurya'); ok(r.ok && RL.get(st).gold === gs + Math.floor(LD.price(st, 'kurya', 25) / 2) && !LD.dev(st, 'kurya').pj, 'a stopped work returns half');

// ================================================================ 3. ways of life, prices, effects
st = mk({ node: 'kurya' }); R = court(st); LD.claim(st, 'kurya');
r = LD.setWay(st, 'kurya', 'craft'); ok(r.ok && R.gold === 1000 - 8, 'the first way is free');
ok(LD.price(st, 'kurya', 40) === 30 && LD.time(st, 'kurya', 5) === 4, 'crafts: a quarter cheaper, a day faster');
r = LD.setWay(st, 'kurya', 'guard'); ok(!r.ok && /через 10 дней/.test(r.why), 'not again so soon: ' + r.why);
st.day = 12; r = LD.setWay(st, 'kurya', 'guard'); ok(r.ok && R.gold === 1000 - 8 - 10, 'then for 10 gold');
ok(LD.fx(st, 'kurya', 'def') === 4 && LD.fx(st, 'kurya', 'hold') === 3, 'a stronghold: defence and hold');
r = LD.setWay(st, 'kurya', 'guard'); ok(!r.ok && /уже так живут/.test(r.why), 'the same way again');
LD.dev(st, 'kurya').way = 'faith'; LD.dev(st, 'kurya').b.shrine = 1; ok(LD.fx(st, 'kurya', 'riot') === 35, 'piety and a chapel: fewer riots');
LD.dev(st, 'kurya').way = 'farm'; LD.get(st, 'kurya').ord = 6; const m0 = R.members; R.members = 10; st.day = 13; RL.dayPass(st, 14, []); ok(R.members >= 11, 'fields: new people come');
// the riot check follows the fx (a land on the edge with a chapel and piety is safe when the roll is between the two chances)
const st2 = mk({ node: 'kurya' }); court(st2); LD.claim(st2, 'kurya'); LD.get(st2, 'kurya').ord = 1; const rnd0 = LD.rnd; LD.rnd = (s, d, salt) => /^riot/.test(salt) ? 0.2 : 0.99;
RL.dayPass(st2, 3, []); ok(!LD.has(st2, 'kurya'), 'without a chapel the land rises at 0.2 < 0.35');
const st3 = mk({ node: 'kurya' }); court(st3); LD.claim(st3, 'kurya'); LD.get(st3, 'kurya').ord = 1; LD.dev(st3, 'kurya', true).b.shrine = 1; LD.dev(st3, 'kurya').way = 'faith';
RL.dayPass(st3, 3, []); ok(LD.has(st3, 'kurya'), 'with a chapel and piety it holds'); LD.rnd = rnd0;
// the inn spreads fame
const st4 = mk({ node: 'kurya' }); court(st4); LD.claim(st4, 'kurya'); LD.dev(st4, 'kurya', true).b.inn = 1; LD.get(st4, 'kurya').ord = 7; const f0 = TW.fame(st4, 'kurya'); RL.dayPass(st4, 6, []); ok(TW.fame(st4, 'kurya') === f0 + 1, 'the inn: fame');

// ================================================================ 4. ruins rebuilt, a name
st = mk({ node: 'kurya' }); R = court(st, { name: 'Дом Пепла' }); go(st, 'ogneslav'); LD.claim(st, 'ogneslav');
c = LD.canBuild(st, 'ogneslav', 'palisade'); ok(!c.ok && /среди руин строить не для кого/.test(c.why), 'nothing to build among ruins');
c = LD.canGrow(st, 'ogneslav'); ok(c.ok && c.cost === 60 && c.g.found, 'rebuild the ruins: 60 gold');
r = LD.grow(st, 'ogneslav', { name: 'Аурель' }); ok(!r.ok && /такое место на карте уже есть/.test(r.why), 'a name that clashes');
r = LD.grow(st, 'ogneslav', { name: '!!' }); ok(!r.ok && /от 3 букв/.test(r.why), 'a junk name');
r = LD.grow(st, 'ogneslav', { name: '  новоогнищ<b>  ' }); ok(r.ok && LD.dev(st, 'ogneslav').pj.nm === 'Новоогнищб' || (r.ok && /^Новоогнищ/.test(LD.dev(st, 'ogneslav').pj.nm)), 'a name, cleaned and capitalised: ' + LD.dev(st, 'ogneslav').pj.nm);
LD.dev(st, 'ogneslav').pj.nm = 'Новоогнищ';
days(st, 6);
const N = G.MAP.NODES.ogneslav;
ok(N.type === 'hamlet' && N.name === 'Новоогнищ' && LD.founded(st, 'ogneslav'), 'a hamlet named Новоогнищ');
ok(N.danger === 4 && /молодое поселение/.test(N.mood) && /Башня Огнеслава/.test(N.mood), 'safer, with a new mood that remembers the tower');
ok(TW.settled('ogneslav') && TW.gen('ogneslav') === 'Новоогнища' && TW.CASES.ogneslav[1] === 'в Новоогнище', 'the town module knows the place and its cases');
ok(G.MAP.match('новоогнище') === 'ogneslav' && G.MAP.match('башня огнеслава') === 'ogneslav', 'both names find the place');
ok(LD.g4('ogneslav', 'm', 'f', 'n', 'p') === 'm', 'the grammar follows the new name');
ok(LD.get(st, 'ogneslav').ord >= 5, 'a settled place starts in order');
ok(st.journal.some(j => /Башня Огнеслава отстроены|теперь здесь хутор «Новоогнищ»/.test(j.s)), 'the journal: ' + st.journal.map(j => j.s).filter(s => /Новоогнищ/.test(s)).join(' | '));
ok(/Новоогнищ \(хутор; .*прежде — Башня Огнеслава \(руины\)/.test(LD.block(st)), 'the master sees what it was: ' + LD.block(st).slice(0, 300));
ok(/МЕСТО НА КАРТЕ: Новоогнищ — хутор/.test(G.PR.context(st)), 'the map line in the context');
ok(LD.canBuild(st, 'ogneslav', 'palisade').ok, 'now there is someone to build for');
r = LD.rename(st, 'ogneslav', 'Огнищев Двор'); ok(r.ok && N.name === 'Огнищев Двор' && TW.gen('ogneslav') === '«Огнищев Двор»', 'a new name for what the court built');
r = LD.rename(st, 'ogneslav', 'Башня Огнеслава'); ok(r.ok && N.name === 'Башня Огнеслава' && !LD.dev(st, 'ogneslav').nm, 'back to the old name');
LD.claim(st, 'ogneslav'); go(st, 'kurya'); LD.claim(st, 'kurya'); r = LD.rename(st, 'kurya', 'Курьяград'); ok(!r.ok && /только место, которое поставил/.test(r.why), 'an old settlement keeps its name');
// the wilds settled
go(st, 'mire'); LD.claim(st, 'mire'); c = LD.canGrow(st, 'mire'); ok(c.ok && c.cost === 40 && /Основать поселение/.test(c.g.ru), 'the wilds: settle for 40');
LD.grow(st, 'mire'); days(st, 5); ok(G.MAP.NODES.mire.name === 'Марьино' && G.MAP.NODES.mire.type === 'hamlet' && TW.gen('mire') === 'Марьина', 'Марь → хутор Марьино');

// ================================================================ 5. losses, saves, a new game
const pjSt = LD.dev(st, 'mire', true); LD.build(st, 'mire', 'palisade'); ok(LD.dev(st, 'mire').pj, 'a work in Марьино');
LD.lose(st, 'mire', { why: 'test' }); ok(!LD.has(st, 'mire') && !LD.dev(st, 'mire').pj && G.MAP.NODES.mire.type === 'hamlet' && G.MAP.NODES.mire.name === 'Марьино', 'a lost land loses its work, the place stays what it became');
ok(RL.get(st).log.some(l => /работа брошена/.test(l.s)), 'the work is abandoned in the log');
LD.dev(st, 'ogneslav').b.palisade = 1; const dOwn = LD.defense(st, 'ogneslav'); LD.lose(st, 'ogneslav', { why: 'test' }); ok(LD.defense(st, 'ogneslav') === dOwn && LD.built(st, 'ogneslav', 'palisade'), 'the palisade stays with the place');
const saved = JSON.parse(JSON.stringify(st));
const fresh = mk({ node: 'kurya' }); ok(G.MAP.NODES.mire.name === 'Марь' && G.MAP.NODES.mire.type === 'wilds' && TW.gen('mire') === 'Мари' && !TW.settled('mire'), 'a new game: the world as it was');
const back = G.DM.migrate(saved); ok(G.MAP.NODES.mire.name === 'Марьино' && G.MAP.NODES.mire.type === 'hamlet', 'loading the save brings it back');
LD.ensure(fresh); ok(G.MAP.NODES.mire.name === 'Марь', 'whichever game is touched sets the world'); LD.ensure(back);
// junk in the save
const junk = JSON.parse(JSON.stringify(saved)); junk.lands.dev = { mire: { ty: 'city', nm: '<x>', b: { palisade: 1, foo: 1, walls: 1 }, pj: { id: 'b:nope' }, way: 'magic' }, nowhere: { ty: 'town' }, kurya: { ty: 'ruins' }, olkhovka: 'x' };
const J = G.DM.migrate(junk); const jd = J.lands.dev;
ok(jd.mire.ty === 'city' && !jd.mire.nm && jd.mire.b.walls && !jd.mire.b.palisade && !jd.mire.b.foo && !jd.mire.pj && !jd.mire.way && !jd.nowhere && !jd.kurya && !jd.olkhovka, 'junk is cleaned: ' + JSON.stringify(jd));
ok(G.MAP.NODES.kurya.type === 'hamlet', 'a growth backwards is refused');
ok(G.PR.SYSTEM.indexOf('летописец') < 0 && /Земли растут/.test(G.PR.SYSTEM) && /Облик снаряжения героя/.test(G.PR.SYSTEM), 'SYSTEM: the docs, no «летописец»');
// disbanding keeps the world
LD.ensure(back); go(back, 'kurya'); ok(G.MAP.NODES.mire.name === 'Марьино', 'the save again'); RL.disband(back); ok(G.MAP.NODES.mire.type === 'hamlet' && !LD.count(back), 'a disbanded court leaves its lands, the places stay grown');

// ================================================================ 6. the forge
st = mk({ node: 'medyanka' }); let C = st.pc;
C.inv.push({ id: 'iron_helm', qty: 1 }); G.IS.equip(C, C.inv.length - 1); C.inv.push({ id: 'travel_cloak', qty: 1 }); G.IS.equip(C, C.inv.length - 1);
const ai = C.inv.findIndex(x => GL.part(x) === 'armor' && x.eq), si = C.inv.findIndex(x => x.id === 'shield' && x.eq), wi = C.inv.findIndex(x => x.id === 'longsword'), hi = C.inv.findIndex(x => x.id === 'iron_helm'), ci = C.inv.findIndex(x => x.id === 'travel_cloak');
ok(GL.part(C.inv[ai]) === 'armor' && GL.part(C.inv[si]) === 'shield' && GL.part(C.inv[wi]) === 'weapon' && GL.part(C.inv[hi]) === 'head' && GL.part(C.inv[ci]) === 'cloak' && GL.part({ id: 'healing_potion' }) === '', 'the parts');
ok(GL.styles(C.inv[ai]).join() === 'ring,chain_mail,splint,plate' && GL.styles({ id: 'leather' }).join() === 'padded,leather,studded', 'cuts within weight');
ok(GL.mats('armor', { id: 'leather' }).indexOf('gold') < 0 && GL.mats('armor', C.inv[ai]).indexOf('gold') >= 0, 'soft armour has no gilding');
ok(GL.mats('head', C.inv[hi], { shape: 'hood' }).join() === 'leather,dleather,cloth,fur', 'a soft shape takes soft materials');
ok(GL.mats('weapon', { id: 'quarterstaff' })[0] === 'wood' && GL.mats('weapon', C.inv[wi]).indexOf('wood') < 0, 'a staff can be wooden, a sword cannot');
let Ln = GL.norm({ style: 'leather', k: 'unobtainium', col: 'nope', trim: 'gold', ex: ['spikes', 'horns', 'spikes'], emb: 'arms', tab: 'arms', fin: 'shiny', glow: 'runes' }, C.inv[ai]);
ok(JSON.stringify(Ln) === JSON.stringify({ trim: 'gold', ex: ['spikes'] }), 'a clean look: ' + JSON.stringify(Ln));
ok(GL.norm({ col: '#A0B0C0' }, C.inv[ai]).col === '#a0b0c0', 'an own colour');
ok(GL.where(st).ok && !GL.where(st).free, 'local craftsmen in a town');
const L0 = GL.eff(C.inv[ai]); ok(L0.k === 'steel' && !L0.style, 'the look it has now: ' + JSON.stringify(L0));
const L1 = Object.assign({}, L0, { k: 'black', trim: 'gold' }); ok(GL.price(C.inv[ai], L0, L1) === 3 + 5, 'the price counts only what changes');
ok(GL.price({ id: 'plus1_chain_shirt', bonus: 1 }, { k: 'steel' }, { k: 'black' }) === 5, 'an enchanted thing costs half again more');
const px0 = GP.sig(C), sv0 = G.AP.svg(C, { size: 80 });
r = GL.apply(st, ai, { look: Object.assign({}, L0, { style: 'plate', k: 'black', col: '#7a1020', trim: 'gold', tab: 'wine', emb: 'ch_raven', ex: ['spikes', 'gem'], fin: 'polish' }) });
ok(r.ok && r.cost === 8 + 3 + 1 + 5 + 2 + 2 + 2 + 6 + 1 && C.gold === 300 - r.cost, 'the work is paid: ' + r.cost);
let b = GP.armorSpec(C.inv[ai]);
ok(b.style === 'plate' && b.k === 'black' && b.trim === 'gold' && b.emblem === 'ch_raven' && b.ex.tabard && b.ex.tabard.col === 'wine' && b.ex.spikes && b.ex.gem && b.polish === 1, 'the portrait reads the armour\'s look');
ok(GP.COLHEX['#7a1020'] === '#7a1020' && b.col === '#7a1020', 'an own colour tints the metal');
ok(GP.sig(C) !== px0 && G.AP.svg(C, { size: 80 }) !== sv0, 'a new look is a new picture');
ok(G.E.ac(C) === G.E.ac(mk({ node: 'medyanka' }).pc), 'the armour class does not change');
ok(/облик снаряжения: доспех — перекованный как латы, воронёная сталь, краска [а-я]+ого цвета, золотая отделка, табард винного цвета, на груди — ворон, шипы, самоцветы, зеркальная полировка/.test(G.DR.say(C)), 'the master\'s words: ' + G.DR.say(C));
ok(st.history.some(h => /Только облик: свойства вещи прежние/.test(h.content)) && st.log.some(l => /Мастера переделали вещь «Кольчуга»/.test(l.s)), 'the story and the master');
r = GL.apply(st, ai, { look: GL.eff(C.inv[ai]) }); ok(!r.ok && /ничего не изменилось/.test(r.why), 'nothing changed');
r = GL.apply(st, ai, { name: 'Доспех Ворона' }); ok(r.ok && r.cost === 0 && G.N.itemName(C.inv[ai]) === 'Доспех Ворона' && /поверх надет доспех: доспех ворона/.test(G.DR.say(C)), 'a name for free');
// the helmet, the cloak, the weapon
r = GL.apply(st, hi, { look: Object.assign(GL.eff(C.inv[hi]), { shape: 'great', k: 'gold', ex: ['plume', 'wings'] }) });
let h = GP.headSpec(C.inv[hi]); ok(r.ok && h.shape === 'great' && h.sk === 'gold' && h.ex.plume && h.ex.wings, 'the helmet');
C.inv.push({ id: 'horned_helm', qty: 1 }); const hh = C.inv[C.inv.length - 1]; hh.look = GL.norm({ ex: [] }, hh); ok(!GP.headSpec(hh).ex.horns, 'horns can be taken off a horned helm');
r = GL.apply(st, ci, { look: Object.assign(GL.eff(C.inv[ci]), { k: 'fur', col: 'white', trim: 'silver', hood: 1, clasp: 'skull' }) });
let cl = GP.cloakSpec(C.inv[ci]); ok(r.ok && cl.k === 'fur' && cl.hood && cl.clasp === 'skull' && cl.trim, 'the cloak');
r = GL.apply(st, wi, { look: Object.assign(GL.eff(C.inv[wi]), { k: 'silver', glow: 'runes', grip: 'gold', ex: ['gem'] }) });
let wp = GP.weaponSpec(C.inv[wi]); ok(r.ok && wp.k === 'silver' && wp.glow === '#7ac8ff' && wp.mg.k === 'gold' && wp.ex.gem, 'the weapon');
ok(/светящиеся руны \(украшение, не чары\)/.test(G.DR.say(C)), 'glowing runes are only a look');
// the shield with the court's arms
R = court(st); G.HQ.setArms(st, { d: 'quarter', t1: 'gules', t2: 'argent', c: 'stag', tc: 'or' }); const arms = GL.armsOf(st);
r = GL.apply(st, si, { look: Object.assign(GL.eff(C.inv[si]), { emb: 'arms', arms: arms, round: 1 }) });
let sh = GP.shieldSpec(C.inv[si]); ok(r.ok && sh.round && sh.painted && sh.div === 'quarter' && sh.m2 && sh.emb === 'ch_stag' && sh.embM, 'the shield wears the arms, quartered');
ok(GP.divIn('quarter', 15, 40, 10, 25, 5, true) !== GP.divIn('quarter', 5, 40, 10, 25, 5, true), 'the division splits the field');
ok(/на щите — герб двора \(щит четверочастный: червлень и серебро; поверх — золотой олень\)/.test(G.DR.say(C)), 'the master hears the blazon: ' + G.DR.say(C).slice(-140));
const svA = G.AP.svg(C, { size: 80 }); ok(/g:shield:round:painted/.test(svA), 'the portrait paints the shield');
// who works
go(st, 'mire'); r = GL.apply(st, ai, { look: Object.assign(GL.eff(C.inv[ai]), { k: 'gold' }) }); ok(!r.ok && /в глуши нет ни кузнеца/.test(r.why), 'no craftsman in the wilds');
r = GL.apply(st, ai, { name: 'Вороний Доспех' }); ok(r.ok, 'a name can be given anywhere');
go(st, 'kurya'); LD.claim(st, 'kurya'); LD.dev(st, 'kurya', true).b.smithy = 1; ok(GL.where(st).free && /кузня твоей земли/.test(GL.where(st).who), 'the land\'s forge is free');
const gF = C.gold; r = GL.apply(st, ai, { look: Object.assign(GL.eff(C.inv[ai]), { k: 'gold' }) }); ok(r.ok && r.cost === 0 && C.gold === gF, 'free work');
go(st, 'mire'); st.ho = { site: 'cave', node: 'mire', rooms: { workshop: 1 }, dmg: {} }; const ws = G.HO && G.HO.get(st) && G.HO.lvl(G.HO.get(st), 'workshop'); ok(!ws || GL.where(st).free, 'the hideout\'s workshop is free too');
delete st.ho; go(st, 'medyanka'); C.gold = 1; r = GL.apply(st, ai, { look: Object.assign(GL.eff(C.inv[ai]), { k: 'silver' }) }); ok(!r.ok && /работа стоит \d+ зол\., у тебя 1/.test(r.why), 'not enough gold');
st.combat = { over: false }; r = GL.apply(st, ai, { name: 'x' }); ok(!r.ok && /в бою/.test(r.why), 'not in a fight'); delete st.combat;
r = GL.apply(st, ai, { look: null }); ok(r.ok && !C.inv[ai].look && GP.armorSpec(C.inv[ai]).style === 'chain_mail', 'back to the old look for free');
// saves
C.inv[si].look.junk = 1; C.inv[hi].look = { k: 'nope', shape: 'great' }; C.nick = '  Железная <Лиэль>  ';
const S2 = G.DM.migrate(JSON.parse(JSON.stringify(st)));
ok(S2.pc.inv[si].look && S2.pc.inv[si].look.emb === 'arms' && !S2.pc.inv[si].look.junk && JSON.stringify(S2.pc.inv[hi].look) === '{"shape":"great"}', 'looks are cleaned on load');
ok(S2.pc.nick === 'Железная Лиэль', 'the byname is cleaned on load');
// the byname
st = mk({ node: 'medyanka' }); r = GL.nick(st, 'Вороново Крыло'); ok(r.ok && st.pc.nick === 'Вороново Крыло' && /ПРОЗВИЩЕ ГЕРОЯ: «Вороново Крыло»/.test(G.PR.context(st)), 'a byname, in the context');
ok(st.history.some(h => /прозвище «Вороново Крыло»/.test(h.content)), 'the master hears');
r = GL.nick(st, '!'); ok(!r.ok, 'a junk byname'); r = GL.nick(st, ''); ok(r.ok && !st.pc.nick && !/ПРОЗВИЩЕ ГЕРОЯ/.test(G.PR.context(st)), 'the byname removed');

// ================================================================ 7. where the shield and the weapon sit on the portrait
const P0 = (cls, gear, o) => { o = o || {}; const pc = G.E.newChar({ name: 'Т', race: 'human', cls, bg: 'convict', gender: o.g || 'm', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) });
  pc.inv.forEach(it => { if (G.R.ITEMS[it.id] && (G.R.ITEMS[it.id].kind === 'weapon' || /shield/.test(it.id))) it.eq = false; }); gear.forEach(g0 => { const [id, sl] = g0.split('@'); pc.inv.push({ id, qty: 1 }); G.IS.equip(pc, pc.inv.length - 1, sl); }); return G.AP.paint(pc, {}); };
const diff = (a, b, y1) => { const r = { l: 0, r: 0, n: 0 }; for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && (!y1 || i / 80 < y1)) { const x = i % 80; r.n++; if (x < 40) r.l++; else r.r++; } return r; };
const bare = P0('fighter', []).buf;
const sh0 = P0('fighter', ['shield']).buf, dS = diff(bare, sh0); ok(dS.n > 300 && dS.r > dS.l * 6, 'the shield is on the hero\'s left arm (the viewer\'s right): ' + JSON.stringify(dS));
let edge = 0; for (let y = 0; y < 104; y++) if (sh0[y * 80 + 79] !== bare[y * 80 + 79] || sh0[y * 80] !== bare[y * 80]) edge++; ok(edge === 0, 'the whole shield is in the frame');
const dW = diff(bare, P0('fighter', ['longsword']).buf, 58); ok(dW.n > 20 && dW.r === 0, 'the sword sits over the hero\'s right shoulder (the viewer\'s left): ' + JSON.stringify(dW));
const fW = P0('fighter', ['longsword']).feat; ok(fW.indexOf('strap') >= 0 && fW.indexOf('hand') < 0 && fW.indexOf('g:weapon:sword:steel:rs') >= 0, 'a sword on the back: a baldric, no hand');
const fS = P0('wizard', ['quarterstaff']).feat; ok(fS.indexOf('hand') >= 0 && fS.indexOf('strap') < 0 && fS.some(f => /^g:weapon:staff:/.test(f)), 'a staff is held in the hand, no baldric: ' + fS.filter(f => /g:|hand|strap/.test(f)).join(' '));
ok(P0('fighter', ['halberd']).feat.indexOf('hand') >= 0 && P0('fighter', ['spear']).feat.indexOf('hand') >= 0, 'a spear and a halberd too');
const dB = diff(bare, P0('fighter', ['longbow']).buf, 58); ok(dB.r > 10 && dB.l === 0, 'a bow over the left shoulder (the quiver over the right): ' + JSON.stringify(dB));
ok(GP.lside({ weapon: { t: 'sword' } }) && !GP.lside({ weapon: { t: 'bow' } }) && GP.WRU.staff === 'посох в руке' && GP.WRU.sword === 'меч за спиной', 'the sides and the words');
const fD = P0('fighter', ['longsword', 'shortsword@off']).feat.filter(f => /^g:weapon:sword/.test(f)); ok(fD.length === 2 && fD.some(f => /:rs$/.test(f)) && fD.some(f => /:ls$/.test(f)), 'two swords crosswise: ' + fD.join(' '));

console.log(bad ? 'V0913 FAILED ' + bad + ' of ' + n : 'V0913 OK ' + n + ' checks');
process.exit(bad ? 1 : 0);
