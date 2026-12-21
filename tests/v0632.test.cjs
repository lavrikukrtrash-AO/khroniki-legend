// v0.6.3.2: every NPC has a visible age. World NPCs keep their fixed age; the master names one in [NPC … age=n] and it sticks;
// anyone else shows the portrait's apparent age («на вид»). A named age steers the portrait, and under 18 gives the silhouette.
// Usage: node tests/v0632.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const st0 = () => G.DM.newState(G.E.newChar({ name: 'Тарас', race: 'human', cls: 'rogue', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 2) }), 1);
const turn = (st, raw) => { const p = G.P.parse('Проза хода.\n' + raw); const v = G.P.validate(st, p.tags); G.P.apply(st, v); G.CT.after(st, v, p.prose || 'Проза хода.'); return v; };
const T = (st, e) => G.NP.ageText(G.NP.ageOf(st, e));

// 1. Russian plurals
[[1, '1 год'], [2, '2 года'], [4, '4 года'], [5, '5 лет'], [11, '11 лет'], [12, '12 лет'], [14, '14 лет'], [21, '21 год'], [22, '22 года'], [25, '25 лет'], [72, '72 года'], [101, '101 год'], [111, '111 лет'], [900, '900 лет']]
  .forEach(([k, s]) => ok(G.NP.yearsRu(k) === s, 'yearsRu ' + k + ' → ' + G.NP.yearsRu(k)));

// 2. world NPCs: the fixed age, exact; the very old add their apparent age
let st = st0();
const W = G.W.npcs, ids = Object.keys(W);
ok(ids.every(k => typeof W[k].age === 'number' && W[k].age > 0), 'all world NPCs have an age');
let wrong = ids.filter(k => G.NP.ageOf(st, { name: W[k].name }) === null || G.NP.ageOf(st, { name: W[k].name }).n !== W[k].age || G.NP.ageOf(st, { name: W[k].name }).how !== 'world');
ok(wrong.length === 0, 'world ages are shown as they are: ' + wrong.join(','));
const old = ids.find(k => W[k].age > 120);
if (old) { const a = G.NP.ageOf(st, { name: W[old].name }); ok(a.look > 0 && /^\d+ лет \(на вид около \d+\)$/.test(G.NP.ageText(a)), 'ancient NPC shows real and apparent age: ' + G.NP.ageText(a)); }
const kid = ids.find(k => !W[k].adult);
if (kid) { const a = G.NP.ageOf(st, { name: W[kid].name }); ok(a.child && a.n === W[kid].age, 'world child shows the age and child flag: ' + G.NP.ageText(a)); }

// 3. the master names an age: it sticks in «Знакомые», in the cast line and in the companion lookup
st = st0();
const nm = 'Прасковья Кривая';
ok(!G.NP.worldBy(nm), 'test name does not collide with a world NPC');
const before = G.NP.get(st, { name: nm, role: 'прачка' }).look.age;
const shown0 = G.NP.ageOf(st, { name: nm, role: 'прачка' });
ok(shown0 && shown0.how === 'look' && /^на вид около \d+ (лет|год|года)$/.test(G.NP.ageText(shown0)), 'unnamed age is «на вид»: ' + G.NP.ageText(shown0));
turn(st, '[NPC name="' + nm + '" role="прачка" look="седая, сутулая" age=72]');
const kn = G.NP.known(st).find(e => e.name === nm);
ok(kn && kn.age === 72, 'known keeps the named age: ' + JSON.stringify(kn && kn.age));
ok(T(st, { name: nm, role: 'прачка' }) === '72 года', 'card text «72 года»: ' + T(st, { name: nm }));
const p72 = G.NP.get(st, { name: nm, role: 'прачка' });
ok(p72.look.age >= 64, 'portrait redrawn old (was ' + before + ', now ' + p72.look.age + ')');
const cast = Object.values(st.cast || {}).find(c => c.name === nm);
ok(cast && cast.age === 72 && /\(72 л\.\)/.test(G.CT.who(cast)), 'cast line names the age: ' + (cast && G.CT.who(cast)));
ok(G.PT.who(st, nm).age === 72, 'companion lookup sees the age');
// a later tag with another age does not change it
turn(st, '[NPC name="' + nm + '" role="прачка" age=30]');
ok(Object.values(st.cast).find(c => c.name === nm).age === 72 && T(st, { name: nm }) === '72 года', 'the first named age stays');
// the portrait stays put once it fits
const again = G.NP.get(st, { name: nm, role: 'прачка' });
ok(again === G.NP.get(st, { name: nm, role: 'прачка' }) && again.look.age === p72.look.age, 'portrait is not redrawn every call');

// 4. a named child: silhouette, «12 лет», never a companion
turn(st, '[NPC name="Митя Шустрый" role="посыльный" age=12]');
ok(G.NP.get(st, { name: 'Митя Шустрый' }).none === 'child', 'named child gets the silhouette');
ok(T(st, { name: 'Митя Шустрый' }) === '12 лет', 'named child shows «12 лет»');
ok(!G.PT.canJoin(st, G.PT.who(st, 'Митя Шустрый')).ok, 'a 12-year-old cannot join');
// a portrait drawn before the age was named is dropped
st = st0();
const pre = G.NP.get(st, { name: 'Сенька Рябой', role: 'конюх' });
ok(!pre.none, 'before the age: an adult portrait');
turn(st, '[NPC name="Сенька Рябой" role="конюх" age=15]');
ok(G.NP.get(st, { name: 'Сенька Рябой', role: 'конюх' }).none === 'child', 'named 15 later: the adult picture becomes the silhouette');

// 4b. safety: an age under 18 the master once gave is never overridden, and it blocks BOND / INTIMATE whatever a later tag says
st = st0();
turn(st, '[NPC name="Митя Шустрый" role="посыльный" age=12]');
turn(st, '[NPC name="Митя Шустрый" role="посыльный" age=20]');
ok(G.NP.toldAge(st, 'Митя Шустрый') === 12 && Object.values(st.cast).find(c => c.name === 'Митя Шустрый').age === 12, 'a later older age does not replace 12');
st.minor['Митя Шустрый'] = Object.assign(st.minor['Митя Шустрый'] || {}, { bond: 5 });
let v = G.P.validate(st, G.P.parse('x\n[INTIMATE name="Митя Шустрый" age=20]').tags);
ok(!v.apply.some(x => x.k === 'intimate') && v.rejected.some(r => /не взрослый/.test(r)), 'INTIMATE with a made-up adult age is refused: ' + JSON.stringify(v.rejected));
v = G.P.validate(st, G.P.parse('x\n[INTIMATE name="Митя" age=25]').tags);
ok(!v.apply.some(x => x.k === 'intimate'), 'the short name is refused too');
v = G.P.validate(st, G.P.parse('x\n[BOND name="Митя Шустрый" age=20 delta=1]').tags);
ok(!v.apply.some(x => x.k === 'bond'), 'BOND refused');
ok(G.EX.npcInfo(st, { name: 'Митя Шустрый', age: 20 }).adult === false, 'explicit-scene gate sees the child');
ok(!G.EX.eligible(st, { k: 'intimate', id: '', name: 'Митя Шустрый', age: 20 }), 'never routed to a scene');
// an adult first, then named under 18: the under-18 age wins
st = st0();
turn(st, '[NPC name="Сенька Рябой" role="конюх" age=25]'); turn(st, '[NPC name="Сенька Рябой" role="конюх" age=15]');
ok(G.NP.toldAge(st, 'Сенька Рябой') === 15 && T(st, { name: 'Сенька Рябой' }) === '15 лет', 'a later age under 18 sticks: ' + T(st, { name: 'Сенька Рябой' }));
st.minor['Сенька Рябой'].bond = 5;
ok(!G.P.validate(st, G.P.parse('x\n[INTIMATE name="Сенька Рябой" age=25]').tags).apply.some(x => x.k === 'intimate'), 'and blocks intimacy');
// an adult with a named adult age still works as before
st = st0();
turn(st, '[NPC name="Ульяна Звонкая" role="певица" age=27]'); st.minor['Ульяна Звонкая'].bond = 3; st.turn = 10;
v = G.P.validate(st, G.P.parse('x\n[INTIMATE name="Ульяна Звонкая" age=27]').tags);
ok(v.apply.some(x => x.k === 'intimate'), 'an adult of 27 with bond 3 is accepted: ' + JSON.stringify(v.rejected));

// 5. ad-hoc minor tags keep the age too
st = st0();
turn(st, '[NPC name="Ульяна Звонкая" age=27 note="певица в корчме"]');
ok(G.NP.toldAge(st, 'Ульяна Звонкая') === 27 && T(st, { name: 'Ульяна Звонкая' }) === '27 лет', 'NPC tag with note keeps age 27: ' + T(st, { name: 'Ульяна Звонкая' }));
// junk ages are clamped, a missing age falls back to «на вид»
turn(st, '[NPC name="Гордей Хмурый" role="кузнец" age=abc]');
const g = G.NP.ageOf(st, { name: 'Гордей Хмурый', role: 'кузнец' });
ok(g && g.how === 'look', 'no usable age → apparent age: ' + JSON.stringify(g));
turn(st, '[NPC name="Велес Древний" role="отшельник" age=99999]');
ok(G.NP.toldAge(st, 'Велес Древний') <= 999, 'huge ages are clamped');

// 6. html: escaped, the chip class, nothing for monsters
st = st0();
ok(/class="chip npcage/.test(G.NP.ageHtml(st, { name: W[ids[0]].name })), 'chip html');
ok(G.NP.ageHtml(st, { name: '' }) === '', 'no name → no chip');
ok(G.NP.ageOf(st, { name: 'Волк', role: 'зверь' }) === null || G.NP.ageOf(st, { name: 'Волк', role: 'зверь' }).how !== 'told', 'a beast never gets a named age');

// 7. the master is told to give ages, and the prompts stay within budget
st = st0();
const full = G.PR.build(st).map(m => m.content).join('\n'), lite = G.PR.buildLite(st, '').map(m => m.content).join('\n');
ok(/\[NPC name="Имя"[^\]]*age=<лет>/.test(full), 'full prompt asks for age= in NPC tags');
ok(/age=<лет>/.test(lite), 'lite prompt asks for age=');
ok(lite.length < 16000, 'lite prompt under 16k: ' + lite.length);

// 8. saves keep it
st = st0(); turn(st, '[NPC name="' + nm + '" role="прачка" age=72]');
const st2 = JSON.parse(JSON.stringify(st));
ok(T(st2, { name: nm }) === '72 года', 'the age survives a save round-trip');

console.log((bad ? 'FAILED ' : 'V0632 OK ') + n + (bad ? ' checks, ' + bad + ' failed' : ''));
process.exit(bad ? 1 : 0);
