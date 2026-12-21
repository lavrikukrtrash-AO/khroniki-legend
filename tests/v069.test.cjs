// v0.6.9: the interactive map's knowledge of places (G.AT) and the encyclopedia (G.CX). Facts of a place (quests «!»/«?», met people
// only, merchants, venues, factions and their war state, sects heard of, roads, the hideout), nothing about unknown places, the route,
// the search; every encyclopedia article of every section builds; every spell gets a real description; filters; the classes of a
// spell; no spoilers (NPC secrets never shown, unmet people, unknown places, unheard quest lines, future stages, sect lairs, bosses
// before they are met); the bestiary remembers fights; the search. Usage: node tests/v069.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const AT = G.AT, CX = G.CX;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (cls) => { cls = cls || 'wizard'; const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, 7); G.CT.ensure(st); return st; };
const deep = (o) => JSON.stringify(o);
const SECRETS = Object.keys(G.W.npcs).map(k => G.W.npcs[k].secret).filter(Boolean);
const leaks = (txt) => SECRETS.filter(s => (String(s).match(/[^.!?…]+[.!?…]*/g) || []).some(x => x.trim().length >= 12 && txt.indexOf(x.trim()) >= 0));

// ---------------------------------------------------------------- 1. a place's facts
{
  const st = mk(); const f = AT.facts(st, 'velgrad');
  ok(f && f.known && f.here && f.visited, 'Вельград: known, here, visited');
  ok(f.quests.some(q => q.kind === '!' && q.line === 'ql_plague'), 'the plague line\'s current stage is marked «!» in Вельград ' + deep(f.quests));
  ok(f.merchants.length >= 5 && f.merchants.every(m => m.name && m.type), 'merchants of Вельград with their trade');
  ok(f.factions.length === 5 && f.factions.every(x => x.st === 'calm' && x.ru === 'мир'), 'five factions at peace');
  ok(f.roads.length >= 3 && f.roads[0].days <= f.roads[f.roads.length - 1].days, 'roads out, nearest first');
  ok(f.people.length === 0, 'nobody met yet → no people ' + deep(f.people));
  ok(f.venues.some(v => /гусь/i.test(v.name)), 'the venues of a visited place');
  ok(!f.home, 'no hideout');
  ok(AT.facts(st, 'solvych') === null, 'an unseen place gives nothing');
}
// ---------------------------------------------------------------- 2. people met there, and only them
{
  const st = mk(); st.met = { greta: 1 };
  let p = AT.people(st, 'velgrad'); ok(p.some(x => /Грета/.test(x.name)) && !p.some(x => /Ансельм|Сильвестр/.test(x.name)), 'a met world NPC shows, an unmet one does not ' + deep(p));
  st.npcMet = Object.assign({}, st.npcMet || {}); st.npcMet[G.NP.alias(G.W.npcs.anselm.name)] = st.turn || 1;
  p = AT.people(st, 'velgrad'); ok(p.some(x => x.name === G.W.npcs.anselm.name), 'met by the meeting pass → shown');
  G.CT.addCast(st, { name: 'Агния', role: 'травница', node: 'velgrad', g: 'f' });
  p = AT.people(st, 'velgrad'); ok(p.some(x => x.name === 'Агния'), 'a person from the master\'s cast where she was met');
  ok(!AT.people(st, 'olkhovka').some(x => x.name === 'Агния'), '… not in another place');
  const seeded = Object.keys(st.cast).map(k => st.cast[k]).filter(c => c.seed)[0];
  if (seeded) ok(!AT.people(st, seeded.node).some(x => x.name === seeded.name), 'a seeded venue keeper the hero never met stays hidden: ' + seeded.name);
  G.DT.mark(st, { name: 'Агния', how: 'test' });
  p = AT.people(st, 'velgrad'); ok(p.some(x => x.name === 'Агния' && x.dead), 'the dead are marked');
  const mk2 = AT.marks(st); ok(mk2.velgrad.p >= 2 && mk2.velgrad.d === 1, 'marks: living and dead counts ' + deep(mk2.velgrad));
}
// ---------------------------------------------------------------- 3. unknown places reveal nothing
{
  const st = mk(); G.MAP.visit(st, 'brodishche');
  const unk = Object.keys(G.MAP.NODES).filter(k => G.MAP.seen(st, k) && !G.MAP.known(st, k));
  ok(unk.length >= 1, 'a «?» place exists after visiting Бродище: ' + unk.join(','));
  unk.forEach(k => { const f = AT.facts(st, k); ok(f && !f.known && !f.merchants.length && !f.factions.length && !f.people.length && !f.venues.length && !f.sects.length, 'nothing about «?» ' + k); });
  const names = unk.map(k => G.MAP.NODES[k].name);
  const all = AT.search(st, ''); ok(all.length === Object.keys(G.MAP.NODES).filter(k => G.MAP.seen(st, k)).length, 'empty search lists every seen place');
  names.forEach(nm => ok(!AT.search(st, nm.slice(0, 5)).some(x => unk.indexOf(x.id) >= 0), 'search does not find the unknown «' + nm + '» by its name'));
  ok(AT.search(st, 'гусь').some(x => x.id === 'velgrad' && /гусь/i.test(x.why)), 'search by a venue/sight finds its place with the reason');
  ok(AT.search(st, 'дорот').some(x => x.id === 'velgrad'), 'search by a merchant');
  st.met = { greta: 1 }; ok(AT.search(st, 'грет').some(x => x.id === 'velgrad' && /знакомый/.test(x.why)), 'search by a person met there');
  ok(AT.search(st, 'бродищ').some(x => x.id === 'brodishche'), 'search by name');
}
// ---------------------------------------------------------------- 4. route, war, sects, rumours, hideout
{
  const st = mk(); const p = AT.path(st, 'brodishche');
  ok(p && p.pts.length === 2 && p.pts[0].x === G.MAP.NODES.velgrad.x && p.days === 1, 'the route as points ' + deep(p));
  ok(AT.path(st, 'velgrad') === null && AT.path(st, 'solvych') === null, 'no route to here or to an unknown place');
  G.FW.touch(st, 'widows').st = 'war';
  ok(AT.facts(st, 'velgrad').factions.some(x => x.id === 'widows' && x.st === 'war' && x.ru === 'война'), 'the war state of a faction');
  ok(AT.sects(st, 'velgrad').length === 0, 'no sect before a rumour');
  G.DK.touch(st, 'mother'); ok(AT.sects(st, 'velgrad').some(x => x.id === 'mother' && x.ru === 'слух'), 'a sect heard of shows as «слух»');
  const L = G.QL.LINES.filter(x => !x.plague && x.region && G.W.regions[x.region])[0];
  const node = G.QL.node(L.region); G.MAP.visit(st, node); st.visited = st.visited || {}; st.visited[L.region] = 1;
  ok(AT.quests(st, node).some(q => q.kind === '?' && q.line === L.id), 'a rumour «?» where an unowned line waits: ' + L.id);
  ok(AT.marks(st)[node].r >= 1, 'marks count the rumour');
  st.ho = { site: Object.keys(G.HO.SITES)[0], node: 'velgrad', name: 'Нора' }; G.HO.fix(st);
  ok(AT.facts(st, 'velgrad').home && AT.marks(st).velgrad.home, 'the hideout is a fact of its place');
}
// ---------------------------------------------------------------- 5. every article builds; every spell is described
{
  const st = mk(); st.met = { greta: 1, lazar: 1 }; G.DK.touch(st, 'mother').st = 'member'; G.MAP.visit(st, 'brodishche');
  let count = 0, broken = [], weird = [];
  [st, null].forEach(s => CX.SECTIONS.forEach(S => CX.list(s, S.id).forEach(e => { const a = CX.entry(s, S.id, e.id); count++; if (!a || !a.t || !Array.isArray(a.b) || !a.b.length) broken.push(S.id + ':' + e.id); else { const t = deep(a); if (/undefined|NaN|\[object/.test(t)) weird.push(S.id + ':' + e.id); } })));
  ok(count > 900 && !broken.length, 'every article of every section builds (' + count + ') ' + broken.slice(0, 5));
  ok(!weird.length, 'no undefined/NaN in articles ' + weird.slice(0, 5));
  const SP = G.R.SPELLS, ids = Object.keys(SP).filter(k => !/^cx_/.test(k));
  ok(ids.length >= 217, 'all spells listed: ' + ids.length);
  const empty = ids.filter(k => CX.spellText(k).length < 25); ok(!empty.length, 'every spell has a real description ' + empty.slice(0, 8));
  const generic = ids.filter(k => /Заклинание для истории/.test(CX.spellText(k))); ok(!generic.length, 'no story spell left with the generic text ' + generic.slice(0, 8));
  const dmgMiss = ids.filter(k => SP[k].dmg && CX.spellText(k).indexOf(SP[k].dmg.replace(/(\d)d(\d)/g, '$1к$2')) < 0); ok(!dmgMiss.length, 'damage dice are named in the text ' + dmgMiss.slice(0, 5));
  ok(/половина/.test(CX.spellText('fireball')) && /6 врагов/.test(CX.spellText('fireball')) && /Ловкости/.test(CX.spellText('fireball')), 'fireball: area, save, half');
  ok(/без броска/.test(CX.spellText('magic_missile')) && /3 снаряда/.test(CX.spellText('magic_missile')), 'magic missile: darts that never miss');
  ok(/с 5-го/.test(CX.spellText('eldritch_blast')), 'eldritch blast: beams by level');
  ok(/1к6/.test(CX.spellText('hex')) && /\+5 к КД/.test(CX.spellText('shield')) && /к4/.test(CX.spellText('bless')), 'buffs with their numbers');
  ok(/не на зверей и не на нежить/.test(CX.spellText('hold_person')) && /любое существо/.test(CX.spellText('hold_monster')), 'humanoid-only vs any creature');
  ok(/окончательна/.test(CX.spellText('revivify')) && /окончательна|не возвращаются/.test(CX.spellText('true_resurrection')), 'resurrection spells say death is final in Вельмарка');
  ok(/150 хитов/.test(CX.spellText('power_word_stun')) && !/При провале/.test(CX.spellText('power_word_stun')), 'power word stun: no save, a hit-point limit');
  ok(CX.spellTime('shield') === 'реакция' && CX.spellTime('healing_word') === 'бонусное действие' && CX.spellTime('fireball') === 'действие', 'casting time');
  ok(CX.spellClasses('fireball').indexOf('wizard') >= 0 && CX.spellClasses('fireball').indexOf('sorcerer') >= 0 && CX.spellClasses('cure_wounds').indexOf('cleric') >= 0 && CX.spellClasses('cure_wounds').indexOf('wizard') < 0, 'spell → classes');
  const fb = CX.entry(st, 'spells', 'fireball'); ok(fb.b.some(b => b.links && b.links.some(l => l.r === 'classes:wizard')), 'fireball article links the wizard');
  ok(CX.entry(st, 'spells', 'fire_bolt').b.some(b => b.note && /знаешь/.test(b.note)), 'a spell the hero knows is marked');
  ok(CX.list(st, 'conditions').every(e => CX.COND[e.id]), 'every condition described');
  ok(CX.list(st, 'rules').length >= 16 && CX.RULES.every(r => r[2].join(' ').length > 200), 'rule articles');
  ok(CX.list(st, 'items').length >= 140 && CX.entry(st, 'items', 'longsword').b.some(b => b.ul && b.ul.some(x => /1d8|1к8/.test(x))), 'items with their lines');
  const cl = CX.entry(st, 'classes', 'wizard'); ok(cl.b.some(b => b.det && /ур\./.test(b.det)) && cl.b.some(b => b.links && b.links.some(l => l.r === 'spells@cls=wizard')), 'a class: features by level and its spell list link');
  ok(CX.entry(st, 'races', 'elf').b.some(b => b.ul && b.ul.length), 'a race with traits');
  const gh = CX.entry(st, 'monsters', 'ghoul'); ok(gh.art.look && gh.b.some(b => b.h === 'Атаки' && /парализует/.test(b.ul[0])) && gh.b.some(b => b.h === 'Повадки' && /Нежить/.test(b.ul.join(' '))), 'a creature: art, attacks with riders, traits ' + deep(gh).slice(0, 300));
  ok(CX.cr(0.25) === '1/4' && CX.cr(0.5) === '1/2' && CX.cr(3) === '3', 'challenge ratings');
}
// ---------------------------------------------------------------- 6. filters and search
{
  const st = mk();
  const l3 = CX.filtered(st, 'spells', { lvl: '3' }); ok(l3.length > 10 && l3.every(e => G.R.SPELLS[e.id].lvl === 3), 'filter by circle');
  const wz = CX.filtered(st, 'spells', { cls: 'wizard' }); ok(wz.length > 40 && wz.every(e => CX.spellClasses(e.id).indexOf('wizard') >= 0), 'filter by class');
  const mine = CX.filtered(st, 'spells', { cls: 'mine' }); ok(mine.length === Object.keys(CX.heroSpells(st)).filter(k => G.R.SPELLS[k]).length && mine.length >= 4, 'filter «мои» ' + mine.length);
  const heal = CX.filtered(st, 'spells', { kind: 'heal', lvl: '' }); ok(heal.length >= 8 && heal.every(e => G.R.SPELLS[e.id].t === 'heal'), 'filter by kind (empty filter ignored)');
  ok(CX.filtered(st, 'spells', {}, 'огненн').every(e => /огненн/i.test(e.t + e.s)), 'search inside a section');
  const r = CX.search(st, 'огненный шар'); ok(r.length && r[0].sec === 'spells' && r[0].id === 'fireball', 'global search: fireball first ' + deep(r[0]));
  ok(!CX.search(st, 'грета').some(x => x.sec === 'people'), 'an unmet person is not found');
  st.met = { greta: 1 }; ok(CX.search(st, 'грета').some(x => x.sec === 'people'), '… found once met');
  ok(!CX.search(st, 'сольвыч').some(x => x.sec === 'places'), 'an unknown place is not found');
  ok(CX.search(st, 'а').length === 0, 'one letter is not a search');
  const ref = CX.ref('spells@lvl=3&cls=wizard'); ok(ref.sec === 'spells' && ref.id === '' && ref.f.lvl === '3' && ref.f.cls === 'wizard', 'refs with filters');
  ok(CX.ref('sects:gift-mother1').id === 'gift-mother1' && CX.ref('places:velgrad').sec === 'places', 'refs');
}
// ---------------------------------------------------------------- 7. no spoilers
{
  const st = mk(); st.met = {}; Object.keys(G.W.npcs).forEach(k => { st.met[k] = 1; }); // even with everybody met
  Object.keys(G.MAP.NODES).forEach(k => G.MAP.visit(st, k)); G.DK.IDS.forEach(k => { G.DK.touch(st, k).st = 'led'; });
  let txt = '';
  CX.SECTIONS.forEach(S => CX.list(st, S.id).forEach(e => { txt += deep(CX.entry(st, S.id, e.id)) + deep(e); }));
  Object.keys(G.MAP.NODES).forEach(k => { txt += deep(AT.facts(st, k)); });
  ok(leaks(txt).length === 0, 'no NPC secret anywhere in the encyclopedia or the place facts ' + leaks(txt).slice(0, 2));
  ok(G.W.factions.marauders.desc.indexOf('Половина её людей') < 0, 'the marauders\' description no longer repeats Ефросинья\'s secret');
  ok(CX.unsecret('Шайка. ' + G.W.npcs.greta.secret) === 'Шайка.', 'the guard strips a repeated secret');
  ok(!/wants|хочет денег и выхода/.test(deep(CX.entry(st, 'people', G.NP.alias(G.W.npcs.greta.name)))), 'what a person secretly wants is not shown');
  const s2 = mk();
  ok(!CX.list(s2, 'people').length, 'nobody met → no people');
  ok(CX.list(s2, 'places').every(e => G.MAP.known(s2, e.id)) && CX.entry(s2, 'places', 'solvych') === null, 'unknown places: no entry');
  ok(CX.list(s2, 'sects').length === 0 && CX.entry(s2, 'sects', 'mother') === null, 'no sect before a rumour');
  G.DK.touch(s2, 'mother'); let a = CX.entry(s2, 'sects', 'mother');
  ok(a && a.b.some(b => b.h === 'Знаки') && !a.b.some(b => b.h === 'Вера' || b.h === 'Логово' || b.h === 'Глава'), 'a rumour shows the signs only');
  s2.dk.sects.mother.st = 'known'; a = CX.entry(s2, 'sects', 'mother');
  ok(a.b.some(b => b.h === 'Вера') && !a.b.some(b => b.h === 'Логово' || b.h === 'Глава'), 'known: creed and power, not the lair or the leader');
  s2.dk.sects.mother.st = 'member'; a = CX.entry(s2, 'sects', 'mother');
  ok(a.b.some(b => b.h === 'Логово') && a.b.some(b => b.h === 'Глава'), 'a member knows the lair and the leader');
  ok(!CX.giftShown(mk(), 'mother1') && CX.giftShown(s2, 'mother1'), 'dark gifts show once their sect is known');
  const bosses = Object.keys(G.R.MONSTERS).filter(k => G.R.MONSTERS[k].boss);
  const s3 = mk(); ok(bosses.length && bosses.every(k => !CX.list(s3, 'monsters').some(e => e.id === k) && CX.entry(s3, 'monsters', k) === null), 'bosses are hidden until met');
  ok(!CX.list(s3, 'monsters').some(e => G.R.MONSTERS[e.id].dk), 'sect creatures hidden while no sect is known');
  CX.noteFight(s3, [bosses[0]]); ok(CX.list(s3, 'monsters').some(e => e.id === bosses[0]) && CX.entry(s3, 'monsters', bosses[0]), 'a boss met is in the bestiary');
  // quest lines: only owned or heard; future stages hidden
  const s4 = mk(); const owned = G.QL.active(s4); ok(owned.length >= 1, 'a line is owned at the start');
  const qa = CX.entry(s4, 'quests', 'q-' + owned[0]); const L = G.QL.get(s4.quests[owned[0]].line);
  const stagesTxt = deep(qa);
  ok(qa && L.stages.slice((s4.quests[owned[0]].stage || 0) + 1).every(s => stagesTxt.indexOf(s.goal) < 0), 'future stages of a line are hidden');
  ok(/Дальше — ещё/.test(stagesTxt), '… but their number is told');
  const unheard = G.QL.LINES.filter(x => !G.QL.owner(s4, x.id) && G.QL.heard(s4).indexOf(x) < 0);
  ok(unheard.length && unheard.every(x => !CX.list(s4, 'quests').some(e => e.id === 'l-' + x.id) && CX.entry(s4, 'quests', 'l-' + x.id) === null), 'unheard lines are hidden');
}
// ---------------------------------------------------------------- 8. the bestiary remembers fights; people and the dead
{
  const st = mk(); G.C.start(st, ['zombie', 'zombie']);
  ok((CX.seen(st).zombie || 0) >= 1, 'a fight is remembered by the bestiary ' + deep(st.cx));
  ok(CX.entry(st, 'monsters', 'zombie').b.some(b => b.note && /Встречено/.test(b.note)), '… and the article says so');
  st.combat = null;
  const back = JSON.parse(JSON.stringify(st)); ok(back.cx && back.cx.mon && back.cx.mon.zombie >= 1, 'it is saved with the game');
  const s2 = mk(); s2.met = { greta: 1 }; G.DT.mark(s2, { name: G.W.npcs.greta.name, how: 'в бою' });
  const gp = CX.list(s2, 'people').filter(e => /Грета/.test(e.t))[0]; ok(gp && /†/.test(gp.s), 'the dead in the people list');
  const ga = CX.entry(s2, 'people', gp.id); ok(ga.b[0].note && /окончательна/.test(ga.b[0].note) && ga.art && ga.art.npc, 'a dead person\'s article: final death, portrait');
  ok(ga.b.some(b => b.kv && b.kv.some(r => r[0] === 'Возраст' && /38/.test(r[1]))), 'age shown');
  ok(CX.entry(s2, 'factions', 'widows').b.some(b => b.kv && b.kv.some(r => r[0] === 'К тебе')), 'a faction: the hero\'s standing');
  G.FW.touch(s2, 'widows').st = 'gone'; ok(CX.list(s2, 'factions').filter(e => e.id === 'widows')[0].s.indexOf('уничтожена') === 0, 'a destroyed faction');
  ok(CX.plural(1, 'а', 'б', 'в') === 'а' && CX.plural(3, 'а', 'б', 'в') === 'б' && CX.plural(11, 'а', 'б', 'в') === 'в' && CX.plural(22, 'а', 'б', 'в') === 'б', 'Russian plurals');
}
// ---------------------------------------------------------------- 9. the title screen (no game): static sections only
{
  const c = CX.counts(null); ok(c.spells >= 217 && c.monsters > 20 && c.places === 0 && c.people === 0 && c.quests === 0 && c.sects === 0, 'without a game: static sections only ' + deep(c));
}
console.log(bad ? 'V069 FAILED ' + bad + '/' + n : 'V069 OK ' + n + ' checks, 0 failed');
process.exit(bad ? 1 : 0);
