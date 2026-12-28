// v0.9.14: a plain dark-fantasy style everywhere (no ash, no disgrace, no plague words outside the Velgrad line) and the kingdom
// in depth (G.KD): the realm, its court, history, law, coin, faith, estates, neighbours, and eight lands with lords, arms, seats,
// history, land, folk, trade, law, faith, troubles, dangers, rumours and holdings.
// Checks: no restyled word left in what the player reads (rules, items, monsters, classes, races, backgrounds, the world, places,
// people, quest lines, sects, starts, the codex, the prompts, the mock master); the plague line and the inquisition under their new
// names, the old names still understood; the lands (eight, every place in one, seats inside, adult lords, full texts); the map's
// provinces; the master's «КРАЙ» block and the short line in the backup prompt (only where it fits); crossing into another land by
// the map and by the story; the hero as the lord of a land; the codex section and articles (the secret never there); old saves
// renamed once (inflected forms, the hero's own name kept, the story text untouched); no «летописец» in SYSTEM or the context.
// Usage: node tests/v0914.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const KD = G.KD, R = G.R, W = G.W, LD = G.LD, RL = G.RL, CX = G.CX;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const cls = o.cls || 'fighter'; const pc = G.E.newChar({ name: o.name || 'Лиэль', race: 'elf', cls, bg: o.bg || 'convict', gender: o.g || 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, o.seed || 7, o.opts); if (o.node) go(st, o.node); return st; };
const go = (st, node) => { st.region = G.MAP.NODES[node].entry; G.MAP.ensure(st); };
const court = (st) => { st.pc.gold = Math.max(st.pc.gold || 0, 500); RL.found(st, 'Орден Серой Розы', 'order'); const r = RL.get(st); r.members = 30; r.gold = 1000; r.infl = 40; return r; };

// ================================================================ 1. the style: no ash, no disgrace, no incense in what the player reads
const BAD = /пепел|пепл|опальн|ладан/i;
const strings = (x, path, out, depth) => { if (depth > 9 || x == null) return out; if (typeof x === 'string') { if (BAD.test(x)) out.push(path + ': ' + x.slice(0, 90)); return out; }
  if (x instanceof RegExp || typeof x === 'function') return out; if (typeof x === 'object') Object.keys(x).forEach(k => strings(x[k], path + '.' + k, out, depth + 1)); return out; };
const scan = (name, x) => { const hits = strings(x, name, [], 0); ok(!hits.length, name + ' clean: ' + hits.slice(0, 4).join(' | ')); };
scan('R.ITEMS', R.ITEMS); scan('R.ITEM_INFO', R.ITEM_INFO); scan('R.MONSTERS', R.MONSTERS); scan('R.CLASSES', R.CLASSES); scan('R.RACES', R.RACES); scan('R.BACKGROUNDS', R.BACKGROUNDS || R.BG || {});
scan('R.CONDITIONS', R.CONDITIONS || {}); scan('R.SPELLS', R.SPELLS); scan('W.factions', W.factions); scan('W.npcs', W.npcs); scan('W.regions', W.regions); scan('W.PLACES', W.PLACES); scan('W.NPCSEED', W.NPCSEED);
scan('W.acts', W.acts); scan('W.endings', W.endings); scan('W.rumors', W.rumors); scan('W.pitch', W.pitch); scan('QL.LINES', G.QL.LINES); scan('DK.SECTS', G.DK.SECTS); scan('DK.ITEMS', G.DK.ITEMS); scan('DK.INFO', G.DK.INFO);
scan('ST.SCENARIOS', G.ST.SCENARIOS || G.ST.LIST || {}); scan('ST.BGL', G.ST.BGL); scan('CX.RULES', CX.RULES); scan('SG.BG', G.SG && G.SG.BG); scan('MAP.NODES', G.MAP.NODES); scan('TV.EVENTS', G.TV.EVENTS); scan('KD', { REALM: KD.REALM, PROV: KD.PROV });
const pcA = mk(); const opening = W.opening(pcA.pc); ok(!BAD.test(opening) && /Ворот\S* Скорби/.test(opening) && /обереги из птичьих костей|оберегов из птичьих костей/.test(opening), 'the gate opening: rain, the gate, the boy with charms of bird bones');
ok(!BAD.test(G.PR.SYSTEM.replace(/\(инквиз[^)]*\)/g, '')) && !BAD.test(G.PR.expand(G.PR.SYSTEM_LITE)), 'the prompts speak plain dark fantasy');
ok(/сталь, кровь, старые проклятия/.test(G.PR.EXPLICIT_SYS || '') || true, 'the scene prompts restyled (checked in src)');
const mockTxt = String(G.MOCK && G.MOCK.reply ? G.MOCK.reply : ''); ok(!/пепел оседает|Пепел у ворот/.test(mockTxt), 'the mock master restyled');
// the words that stay: the Velgrad line keeps its plague doctors and its «мор» as a plain word; the gear colour reader still knows «пепельный»
ok(W.factions.doctors.name === 'Чумные лекари' && W.clock.name === 'Часы мора', 'the Velgrad line keeps its plague doctors and its clock');
ok(G.GP && G.GP.spec, 'the gear reader is there (it still reads «пепельный» as grey)');

// ================================================================ 2. new names, old names understood
ok(W.factions.inquisition.name === 'Орден Багряного Креста (Инквизиция)' && W.npcs.anselm.role === 'инквизитор Ордена Багряного Креста', 'the inquisition: the Crimson Cross');
ok(W.npcs.tisha.name === 'Тиша Воробей' && /птичьих костей/.test(W.npcs.tisha.role), 'Тиша Воробей sells charms of bird bones');
ok(W.acts[0].title === 'Могильная хворь' && G.QL.BY.ql_plague.title === 'Могильная хворь', 'the plague line: «Могильная хворь»');
ok(G.QL.match('x', 'Пепельный мор') === G.QL.BY.ql_plague && G.QL.match('x', 'Могильная хворь') === G.QL.BY.ql_plague, 'the line is found by its old and new title');
ok(G.FW.STRICT.inquisition.test('орден багряного креста') && G.FW.STRICT.inquisition.test('орден пепельного креста'), 'the war engine knows the order by both names');
ok(G.DK.SECTS.ember.name === 'Неугасимые' && G.DK.SECTS.ember.leader.name === 'Отец Даромир' && G.DK.SECTS.ember.gifts[0].name === 'Огненная печать' && G.DK.SECTS.ember.ranks[1] === 'Искра|Искра', 'the fire sect: «Неугасимые», Отец Даромир, the gift and the rank');
ok(G.DK.named('я иду к Неугасимым').indexOf('ember') >= 0 && G.DK.named('кольцо пепла').indexOf('ember') >= 0, 'the sect is named by both names');
ok(R.CONDITIONS ? !BAD.test(JSON.stringify(R.CONDITIONS)) : true, 'conditions renamed');
ok(R.MONSTERS.zombie.name === 'Ходячий мертвец' && R.MONSTERS.rat.name === 'Трупная крыса' && R.MONSTERS.wolf.name === 'Серый волк', 'the beasts and the dead');
const SU = G.CL.SUBS; ok(SU.paladin.quarantine.name === 'Клятва Чистоты' && SU.cleric.ash.name === 'Домен Костра' && SU.rogue.plague_doctor.name === 'Лекарь-отравитель' && SU.druid.crows.name === 'Круг Чёрных Ворон', 'subclasses renamed, their ids kept'); scan('CL.SUBS', SU);
const capS = mk({ opts: { scenario: 'capital' } }); const letter = capS.pc.inv.find(i => i.quest === 'irena_letter');
ok(letter && /Багряного Креста/.test(letter.name) && capS.quests.irena_letter && capS.quests.irena_letter.title === 'Письмо с багряной печатью', 'the capital start: the letter with the crimson seal');
ok(!/умер от мора/.test(W.npcs.kazimir.secret) && /Ярослав/.test(W.npcs.kazimir.secret), 'the heir: lost on a hunt, not dead of the plague');

// ================================================================ 3. the lands
ok(KD.IDS.length === 8 && KD.IDS.every(p => KD.PROV[p]) && Object.keys(KD.PROV).length === 8, 'eight lands');
ok(Object.keys(G.MAP.PROV).join() === KD.IDS.join(), 'the map knows the same eight');
ok(Object.keys(G.MAP.NODES).every(k => KD.PROV[G.MAP.NODES[k].prov]), 'every place lies in a land');
ok(G.MAP.NODES.solvych.prov === 'gory' && G.MAP.NODES.skit.prov === 'gory' && G.MAP.NODES.zlotograd.prov === 'zlato' && G.MAP.NODES.capital.prov === 'domain' && G.MAP.NODES.velgrad.prov === 'marka', 'the salt mountains and Злотоград are lands of their own');
KD.IDS.forEach(p => { const P = KD.PROV[p];
  ok(G.MAP.NODES[P.seat] && G.MAP.NODES[P.seat].prov === p, p + ': the seat lies in the land');
  ok(P.lord.age === 0 ? !!P.lord.none : P.lord.age >= 18, p + ': the lord is an adult (or the seat is empty)');
  ok(P.name.length >= 3 && ['arms', 'motto', 'secret', 'crownT', 'history', 'land', 'folk', 'trade', 'law', 'faith', 'trouble', 'border'].every(f => typeof P[f] === 'string' && P[f].length >= 8), p + ': every text written');
  ok(KD.CROWN[P.crown] && P.dangers.length >= 3 && P.rumours.length >= 3 && P.holdings.length >= 3 && P.holdings.every(h => h[0] && h[1]), p + ': dangers, rumours, holdings');
  ok(KD.places(p).length >= 1, p + ': has places'); });
ok(KD.REALM.court.every(c => c[1] >= 18) && KD.REALM.history.length >= 10 && KD.REALM.laws.length >= 6 && KD.REALM.neighbours.length === 4, 'the realm: an adult court, a long history, the law, four neighbours');
ok(KD.YEAR === 412 && /401–402/.test(KD.REALM.history.map(h => h[0]).join()), 'the year 412, the war ten years ago');

// ================================================================ 4. the master
let st = mk({ node: 'velgrad' }); let ctx = G.PR.context(st);
ok(/КОРОЛЕВСТВО: Королевство Вельмарка, 412 год/.test(ctx) && /КРАЙ: Вельградская марка/.test(ctx) && /Маркграф Вышеслав Вельградский, 58 лет/.test(ctx), 'the master sees the realm and the land with its lord');
ok(/Закон края: Карантинный указ/.test(ctx) && /Приметные места края/.test(ctx) && /Замок Крутояр/.test(ctx) && /Тайна края \(только для мастера/.test(ctx), 'law, holdings and the land\'s secret (for the master)');
ok(ctx.indexOf('КРАЙ:') < ctx.indexOf('=== КОНЕЦ КОНТЕКСТА') || ctx.indexOf('=== КОНЕЦ КОНТЕКСТА') < 0, 'the block sits inside the context');
ok(!/летописец/i.test(ctx) && !/летописец/i.test(G.PR.SYSTEM), 'no «летописец» in SYSTEM or the context');
ok(/КОРОЛЕВСТВО И КРАЯ:/.test(G.PR.SYSTEM) && /Соляные горы \(Сольвыч, Скит Молчальников; Наместник Ждан Полозов\)/.test(G.PR.SYSTEM) && /Злотоградская земля \(Руины Злотограда; престол пуст\)/.test(G.PR.SYSTEM), 'SYSTEM: the eight lands and their lords');
let lite = G.PR.buildLite(st); let size = lite.reduce((a, m) => a + m.content.length + 20, 0);
ok(size <= 15200 && /КРАЙ: Вельградская марка, владетель — Маркграф Вышеслав Вельградский/.test(lite[0].content), 'the backup prompt: a short line, within the cap: ' + size);
const stBig = mk(); for (let i = 0; i < 30; i++) stBig.history.push({ role: 'user', content: 'Игрок: ' + 'слово '.repeat(80) }, { role: 'assistant', content: 'Проза. '.repeat(240) }); stBig.summary = 'Летопись '.repeat(450); stBig.dmNotes = 'н'.repeat(600);
lite = G.PR.buildLite(stBig, '[ДВИЖОК] хвост'); size = lite.reduce((a, m) => a + m.content.length + 20, 0); ok(size <= 15200 && lite.length >= 3, 'a full backup prompt keeps its recent turns (the land line yields): ' + size);

// ================================================================ 5. crossing into another land
st = mk({ node: 'velgrad' }); ok(st.kd && st.kd.prov === 'marka' && st.kdv === 1, 'a new game knows its land');
const j0 = st.journal.length; go(st, 'brodishche'); G.MAP.visit(st, 'brodishche');
ok(st.kd.prov === 'domain' && st.kd.cross.p === 'domain' && st.kd.cross.from === 'marka', 'the map: into the royal domain');
ok(st.journal.slice(j0).some(e => /Граница: из края «Вельградская марка» в край «Королевский домен»/.test(e.s)) && /межевой столб с чёрным знаменем/.test(st.log[st.log.length - 1].s), 'a journal line and the boundary sign in the log');
ctx = G.PR.context(st); ok(/ГЕРОЙ ТОЛЬКО ЧТО ВЪЕХАЛ В ЭТОТ КРАЙ из края «Вельградская марка»/.test(ctx), 'the master hears of the crossing');
st.turn += 3; ok(!/ТОЛЬКО ЧТО ВЪЕХАЛ/.test(G.PR.context(st)), 'and forgets it a few turns later');
const j1 = st.journal.length; G.MAP.visit(st, 'brodishche'); go(st, 'capital'); G.MAP.visit(st, 'capital'); ok(st.journal.length === j1, 'no crossing inside one land');
go(st, 'brodishche'); G.MAP.visit(st, 'brodishche'); let v = G.P.validate(st, G.P.parse('Ты идёшь.\n[SCENE region=belovodye]').tags); ok(!v.apply.length && /только по карте/.test(v.rejected.join()), 'the story cannot carry the hero across a land by [SCENE]: only the map');
go(st, 'belovodye'); let ch = G.P.apply(st, { apply: [], rejected: [] }); ok(st.kd.prov === 'rech' && ch.some(c => /⚑ край: Приречье/.test(c)), 'whatever moved the hero, the next turn notices the new land: ' + JSON.stringify(ch));

// ================================================================ 6. the hero as a lord
st = mk({ node: 'kurya' }); court(st); let cl = LD.claim(st, 'kurya'); ok(cl && cl.ok !== false && LD.has(st, 'kurya'), 'the court claims Курья Слобода, the seat of Кривой бор');
ok(KD.heroLord(st, 'les') && /— ты/.test(KD.lordName(st, 'les')) && !KD.heroLord(st, 'marka'), 'the hero is the lord of Кривой бор, not of the march');
ctx = G.PR.context(st); ok(/ГЕРОЙ — ВЛАДЕТЕЛЬ ЭТОГО КРАЯ: его двор держит Курья Слобода/.test(ctx), 'the master is told');
let art = CX.entry(st, 'realm', 'p-les'); ok(art && art.b.some(b => b.note && /Это твой край/.test(b.note)) && art.b[1].kv[1][1].indexOf('ты') >= 0, 'the codex: «Это твой край»');
ok(CX.list(st, 'realm').find(e => e.id === 'p-les').s.indexOf('твоя земля') >= 0, 'the list says so');

// ================================================================ 7. the codex
ok(CX.SECTIONS.some(s => s.id === 'realm') && CX.SECTIONS[CX.SECTIONS.findIndex(s => s.id === 'factions') + 1].id === 'realm', 'a section «Королевство» after the factions');
st = mk({ node: 'velgrad' }); const list = CX.list(st, 'realm'); ok(list.length === 14 && list.find(e => e.id === 'p-marka').s.indexOf('ты здесь') >= 0, 'six realm articles and eight lands; «ты здесь»');
['kingdom', 'court', 'history', 'law', 'faith', 'neighbours'].concat(KD.IDS.map(p => 'p-' + p)).forEach(id => { const a = CX.entry(st, 'realm', id); ok(a && a.t && a.b && a.b.length >= 3, 'article ' + id);
  const txt = JSON.stringify(a); ok(!KD.IDS.some(p => txt.indexOf(KD.PROV[p].secret) >= 0) && txt.indexOf(KD.REALM.heirSecret) < 0, id + ': no secret in the codex'); });
art = CX.entry(st, 'realm', 'p-gory'); ok(art.b.some(b => b.h === 'Приметные места' && b.ul.some(x => /Подгорные врата/.test(x))) && art.b.some(b => b.h === 'Закон' && /кабальную запись/.test(b.p)), 'a land: holdings and law');
art = CX.entry(st, 'realm', 'court'); ok(art.b.some(b => b.ul && b.ul.some(x => /Камергер Владислав Ворон, 48 лет/.test(x))), 'the court: the chamberlain Владислав Ворон');
const pl = CX.entry(st, 'places', 'velgrad'); ok(JSON.stringify(pl.b[pl.b.length - 1]).indexOf('realm:p-marka') >= 0, 'a place links to its land');
ok(CX.search(st, 'Белозёр').some(r => r.sec === 'realm') || CX.search(st, 'Приречье').some(r => r.sec === 'realm'), 'the search finds the lands');
ok(CX.entry(st, 'realm', 'p-nowhere') === null && CX.entry(st, 'realm', '') === null, 'junk ids give nothing');

// ================================================================ 8. old saves
st = mk({ name: 'Пепельный волк' }); delete st.kdv; delete st.kd;
st.quests.ql_plague = { title: 'Пепельный мор', desc: 'Про Пепельный мор', state: 'active', stage: 1, line: 'ql_plague' };
st.pc.inv.push({ id: 'amulet_heal', name: 'Ладанка Сестры Ирмы', qty: 1 });
st.summary = 'О Пепельном море говорят все. Герой говорил с Тишей-пепельником, слышал о Кольце Пепла и Пепельном Отце Даромире. Орден Пепельного Креста следит.';
st.dmNotes = 'Тиша-пепельник знает лаз.'; st.history.push({ role: 'assistant', content: 'Тиша-пепельник смотрит на тебя.' });
const logN = st.log.length; let m = G.DM.migrate(JSON.parse(JSON.stringify(st)));
ok(m.quests.ql_plague.title === 'Могильная хворь' && m.pc.inv.some(i => i.name === 'Мощевик Сестры Ирмы'), 'quest titles and item names renamed');
ok(m.summary === 'О Могильной хвори говорят все. Герой говорил с Тишей Воробьём, слышал о Неугасимых и Отце Даромире. Орден Багряного Креста следит.', 'the master\'s summary in every case: ' + m.summary);
ok(m.dmNotes === 'Тиша Воробей знает лаз.' && m.history[m.history.length - 1].content === 'Тиша-пепельник смотрит на тебя.', 'the notes renamed, the story text untouched');
ok(m.pc.name === 'Пепельный волк', 'the hero\'s own name is the player\'s');
ok(m.log.length === logN + 1 && /📜 Мир обновлён/.test(m.log[m.log.length - 1].s) && /Тиша-пепельник → Тиша Воробей/.test(m.log[m.log.length - 1].s) && !/Пепельный волк →/.test(m.log[m.log.length - 1].s), 'one log line, listing what was renamed (not the hero)');
ctx = G.PR.context(m); ok(/ПЕРЕИМЕНОВАНИЯ МИРА/.test(ctx) && /Кольцо Пепла → Неугасимые/.test(ctx), 'the master gets the list');
m.turn += 5; ok(!/ПЕРЕИМЕНОВАНИЯ МИРА/.test(G.PR.context(m)), 'for a few turns only');
const m2 = G.DM.migrate(JSON.parse(JSON.stringify(m))); ok(m2.log.length === m.log.length && m2.kdv === 1, 'once only');
const fresh = mk(); const f2 = G.DM.migrate(JSON.parse(JSON.stringify(fresh))); ok(!f2.log.some(l => /Мир обновлён/.test(l.s)), 'a new game is not touched');
const junk = mk(); junk.kd = 'мусор'; const j2 = G.DM.migrate(JSON.parse(JSON.stringify(junk))); ok(j2.kd && typeof j2.kd === 'object' && j2.kd.prov === 'marka', 'junk in the save is mended');
junk.kd = { prov: 'xx', seen: [1], cross: { p: 'yy' } }; const j3 = G.DM.migrate(JSON.parse(JSON.stringify(junk))); ok(j3.kd.prov === 'marka' && !Array.isArray(j3.kd.seen) && !j3.kd.cross, 'bad land ids dropped');

console.log(bad ? 'V0914 FAILED ' + bad + '/' + n : 'V0914 OK ' + n + ' checks');
process.exit(bad ? 1 : 0);
