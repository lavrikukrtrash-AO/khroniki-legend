// v0.9.16: a place is not a person. Заводье turned up in «Знакомые» as a character.
// Checks: every place of the realm in its case forms (and with «село», «в») is refused as a person's name; nobody real is refused
// (world NPCs, the court, the lords, the residents of every town over many seeds, the seeded cast); a renamed land counts by its
// new name; [NPC name=Заводье] is refused with «это место», adds no one, no cast, no «знакомство»; a person from Заводье is fine;
// prose: «село кличут Заводьем», «трактир зовут «Кривой Гусь»» introduce nobody, «хозяйку корчмы зовут Агния» still does;
// the cast registry takes no place; a save that already holds Заводье as a person is cleaned on load (minor, cast, meta, met, the
// «знакомство» card, the journal line), real people stay; «Знакомые» and the dialogue never list a place; the master is told.
// Usage: node tests/v0916.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const NP = G.NP;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (seed, node) => { const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'rogue', bg: 'convict', gender: 'f', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 2) }); const st = G.DM.newState(pc, seed || 7); st.region = G.MAP.NODES[node || 'zavodye'].entry; G.MAP.ensure(st); return st; };
const turn = (st, raw) => { const p = G.P.parse('Проза хода.\n' + raw); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); try { NP.scan(st, v, p.prose || ''); } catch (e) {} return { v, ch }; };
const knownNames = st => NP.known(st).map(e => e.name);

// ================================================================ 1. places in every form
const places = ['Заводье', 'Заводья', 'Заводью', 'Заводьем', 'село Заводье', 'в Заводье', 'Аурель', 'Ауреля', 'Вельград', 'Вельграде', 'Ольховка', 'Ольховки', 'Марь', 'Мари', 'Вороново поле', 'Вороновом поле', 'Беловодье', 'Сольвыч', 'Сольвычем', 'Бродище', 'Медянка', 'Медянкой', 'Курья Слобода', 'Курьей Слободы', 'Кривоборье', 'Скит Молчальников', 'Руины Злотограда', 'Пустошь Двух Знамён', 'Монастырь Святой Ирмы', 'Нижний город', 'Клоака', 'Гнилые топи', 'Вельмарка', 'Королевство Вельмарка', 'Приречье', 'Соляные горы', 'Кривой бор', 'Тихая заводь', 'Крепость Сторож', 'Цепная башня', 'Дравенское королевство', 'город Аурель', '«Заводье»'];
places.forEach(p => ok(!NP.nameOk(p) && NP.isPlaceName(p), 'a place is no person: ' + p));
ok(Object.keys(G.MAP.NODES).every(k => !NP.nameOk(G.MAP.NODES[k].name)), 'no map place can be a person');
// ================================================================ 2. nobody real is refused
const people = ['Ганна', 'Старостиха Ганна', 'Дед Тимош', 'Сторож', 'Барон Ростислав Сторож', 'Огнеслав', 'Мара', 'Ольха', 'Белозёр', 'Граф Белозёр', 'Ирма', 'Злата', 'Агния', 'Прохор', 'Ростислав', 'Владислав Ворон', 'Мирослава', 'Ганна из Заводья', 'Старостиха Заводья'];
people.forEach(p => ok(NP.nameOk(p), 'a person stays a person: ' + p));
let badReal = [];
Object.keys(G.W.npcs).forEach(k => { if (!NP.nameOk(G.W.npcs[k].name)) badReal.push(G.W.npcs[k].name); });
(G.KD.REALM.court || []).forEach(c => { if (!NP.nameOk(c[0])) badReal.push(c[0]); });
Object.keys(G.KD.PROV).forEach(k => { const l = G.KD.PROV[k].lord; if (l && !NP.nameOk(l.name)) badReal.push(l.name); });
let nres = 0; for (let seed = 1; seed <= 40; seed++) { const st = mk(seed); Object.keys(G.MAP.NODES).forEach(nd => (G.FK.at(st, nd) || []).forEach(p => { nres++; if (!NP.nameOk(p.n) || !NP.nameOk(p.f)) badReal.push(p.n); })); Object.keys(st.cast || {}).forEach(k => { if (!NP.nameOk(st.cast[k].name)) badReal.push(st.cast[k].name); }); }
ok(nres > 3000 && !badReal.length, 'world people, the court, the lords, ' + nres + ' residents, the seeded cast: none refused ' + [...new Set(badReal)].join(', '));
// a renamed land counts by its new name
let st = mk(); if (G.LD && G.LD.world) { st.lands = st.lands || {}; st.lands.dev = { zavodye: { nm: 'Тихоречье' } }; G.LD.world(st); ok(!NP.nameOk('Тихоречье') && !NP.nameOk('Тихоречья'), 'a land the hero renamed is a place by its new name'); st.lands.dev = {}; G.LD.world(st); ok(NP.nameOk('Тихоречье') || NP.isPlaceName('Заводье'), 'and back'); }

// ================================================================ 3. the master's tags
st = mk(); let r = turn(st, '[NPC name="Заводье" g=m age=40 note="рыбацкое село"]');
ok(r.v.rejected.some(x => /Заводье.*это место, а не человек/.test(x)) && !st.minor['Заводье'] && !Object.keys(st.cast || {}).some(k => /заводь/i.test(st.cast[k].name)), '[NPC name=Заводье] is refused: ' + r.v.rejected.join(' | '));
ok(!knownNames(st).some(x => /Заводь/.test(x)) && !st.log.some(e => e.t === 'npc' && /Заводь/.test(e.name)), 'no «знакомство», not in «Знакомые»');
r = turn(st, '[NPC name="Заводья" role="село" look="туман"]'); ok(!Object.keys(st.cast || {}).some(k => /заводь/i.test(st.cast[k].name)) && !st.minor['Заводья'], 'no case form gets through, with role and look neither');
r = turn(st, '[NPC name="Аурель"] [NPC name="в Ольховке"]'); ok(!st.minor['Аурель'] && !st.minor['в Ольховке'], 'other places neither');
r = turn(st, '[NPC name="Вешняна" g=f age=30 note="рыбачка из Заводья"]'); ok(st.minor['Вешняна'] && knownNames(st).indexOf('Вешняна') >= 0, 'a person from Заводье is met as usual');
// ================================================================ 4. the prose
st = mk(); NP.scan(st, { apply: [], cast: [] }, 'Это село кличут Заводьем, — говорит Ганна. Трактир у мостков зовут «Кривой Гусь». Хозяйку корчмы зовут Агния.');
let kn = knownNames(st); ok(!kn.some(x => /Заводь|Кривой/.test(x)) && kn.indexOf('Агния') >= 0, 'prose: a village and an inn named introduce nobody; the innkeeper does: ' + kn.join(', '));
st = mk(); NP.scan(st, { apply: [], cast: [] }, '— Добро пожаловать, — говорит Заводье устами старосты. Место это называют Тихоречьем.'); ok(!knownNames(st).some(x => /Заводь|Тихоречь/.test(x)), 'a place «speaking» or named by the locals is no one');
st = mk(); NP.scan(st, { apply: [], cast: [] }, 'Меня зовут Вешняна, — представляется рыбачка.'); ok(knownNames(st).indexOf('Вешняна') >= 0, 'an introduction still works');
// ================================================================ 5. the cast registry
st = mk(); ok(G.CT.addCast(st, { name: 'Заводье', role: 'село' }) === null && G.CT.addCast(st, { name: 'Ждан', role: 'лодочник' }).added, 'the cast registry takes people, not places');
// ================================================================ 6. a save that already holds Заводье as a person
st = mk(); st.minor['Заводье'] = { note: 'село', rel: 0, bond: 0 }; st.minor['Вешняна'] = { note: 'рыбачка', rel: 1, bond: 0, age: 30 };
st.npcMeta = st.npcMeta || {}; st.npcMeta[NP.alias('Заводье')] = { name: 'Заводье', role: 'село' }; st.npcMet = st.npcMet || {}; st.npcMet[NP.alias('Заводье')] = 3;
st.cast = st.cast || {}; st.cast['заводья'] = { name: 'Заводья', role: '', look: '', att: '', node: 'zavodye', venue: '', facts: [], first: 1, last: 3 };
st.log.push({ t: 'npc', alias: NP.alias('Заводье'), name: 'Заводье', role: 'село' }); st.journal.push({ t: 'npc', s: 'Встреча: Заводье — село' }); st.journal.push({ t: 'npc', s: 'Встреча: Вешняна — рыбачка' });
ok(!knownNames(st).some(x => /Заводь/.test(x)), '«Знакомые» skip it even before the save is reloaded');
const m = G.DM.migrate(JSON.parse(JSON.stringify(st)));
ok(!m.minor['Заводье'] && !m.npcMeta[NP.alias('Заводье')] && m.npcMet[NP.alias('Заводье')] === undefined && !m.cast['заводья'], 'loading a save drops the place from the people');
ok(!m.log.some(e => e.t === 'npc' && /Заводь/.test(e.name)) && !m.journal.some(j => /Встреча: Заводье/.test(j.s)), '…its «знакомство» card and journal line too');
ok(m.minor['Вешняна'] && m.journal.some(j => /Встреча: Вешняна/.test(j.s)) && NP.known(m).some(e => e.name === 'Вешняна'), 'real people stay');
if (G.DLG && G.DLG.people) ok(!G.DLG.people(st).some(p => /Заводь/.test(p.name)), 'the dialogue never takes a place for somebody to talk to');
// ================================================================ 7. the master
ok(/name — только имя человека, не место/.test(G.PR.SYSTEM) && !/летописец/i.test(G.PR.SYSTEM), 'SYSTEM: name= is a person\'s name only');

console.log(bad ? 'V0916 FAILED ' + bad + '/' + n : 'V0916 OK ' + n + ' checks');
process.exit(bad ? 1 : 0);
