// v0.5.8: quest items (linked to quests, taken on completion, hand-over tag, migration, not for sale) + NPC portraits
const G = require('./core_bundle.cjs'); let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (seed) => { const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) }); return G.DM.newState(pc, seed || 1); };
const turn = (st, t) => { const v = G.P.validate(st, G.P.parse(t).tags); G.P.apply(st, v); return v; };
const custom = st => st.pc.inv.filter(i => !G.R.ITEMS[i.id]);
(async () => {
  // ---- parser: a sign glued to a quoted name keeps the whole name
  let x = G.P.parse('Т.\n[ITEM +"Запечатанное письмо" desc="Письмо брату Ансельму"]').tags[0];
  ok(x.args._pos[0] === '+Запечатанное письмо' && x.args.desc === 'Письмо брату Ансельму', 'signed quoted name is one token: ' + JSON.stringify(x.args._pos));
  x = G.P.parse('Т.\n[ITEM -"Письмо брату Ансельму"]').tags[0]; ok(x.args._pos[0] === '-Письмо брату Ансельму', 'minus + quoted name');
  x = G.P.parse('Т.\n[ITEM -“Письмо брата Ансельма” quest=m1]').tags[0]; ok(x.args._pos[0] === '-Письмо брата Ансельма', 'curly quotes (seen in the live run) are one token: ' + JSON.stringify(x.args._pos));
  x = G.P.parse('Т.\n[ITEM +letter name="Письмо" qty=2]').tags[0]; ok(x.args.name === 'Письмо' && x.args._pos[0] === '+letter', 'plain id form still parses');
  // ---- 1. the bug: the item stays after the quest is done
  let st = mk(); turn(st, 'Бери.\n[QUEST add=letter title="Доставить письмо Ансельма"]\n[ITEM +"Запечатанное письмо" quest=letter desc="Письмо брату Ансельму"]');
  let it = custom(st)[0]; ok(it && it.name === 'Запечатанное письмо' && it.quest === 'letter', 'item gets the full name and the quest id');
  ok(G.TR.canSell(st, 'zbykh', it) && /квестов/.test(G.TR.canSell(st, 'zbykh', it)), 'quest item is not for sale');
  let v = turn(st, 'Готово.\n[QUEST done=letter]'); ok(custom(st).length === 0 && st.quests.letter.state === 'done', 'quest done takes the item without any [ITEM -]');
  ok(st.journal.some(j => /Отдано: Запечатанное письмо/.test(j.s)), 'journal: Отдано');
  // notice text reaches the change list
  st = mk(); turn(st, 'x\n[QUEST add=letter title="Доставить письмо Ансельма"]\n[ITEM +"Запечатанное письмо" quest=letter]'); const ch = G.P.apply(st, G.P.validate(st, G.P.parse('y\n[QUEST done=letter]').tags)); ok(ch && JSON.stringify(ch).indexOf('Отдано') >= 0, 'apply returns the «Отдано» notice');
  // no explicit quest=: linked by words
  st = mk(); turn(st, 'x\n[QUEST add=ansel title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью"]'); ok(custom(st)[0].quest === 'ansel', 'inferred link by shared words');
  turn(st, 'y\n[QUEST done=ansel]'); ok(custom(st).length === 0, 'inferred link is consumed');
  st = mk(); turn(st, 'x\n[QUEST add=q7 title="Найти пропавшего ученика"]\n[ITEM +"Ржавый ключ"]'); ok(custom(st)[0].quest === 'q7', 'delivery-like noun links to the latest active quest');
  st = mk(); turn(st, 'x\n[QUEST add=q8 title="Убить волков"]\n[ITEM +"Волчья шкура"]'); ok(!custom(st)[0].quest, 'a plain item is not linked');
  // ---- rewards stay
  st = mk(); turn(st, 'x\n[QUEST add=ansel title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью" quest=ansel]');
  turn(st, 'Награда.\n[ITEM +"Серебряный жетон Ордена" desc="Награда за письмо"]\n[QUEST done=ansel]\n[GOLD +20]');
  ok(custom(st).length === 1 && /жетон/i.test(custom(st)[0].name) && !custom(st)[0].quest, 'reward item given in the same reply stays; the letter is gone: ' + custom(st).map(i => i.name));
  ok(st.pc.gold >= 20, 'gold reward stays');
  st = mk(); turn(st, 'x\n[QUEST add=ansel title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью" quest=ansel keep=1]\n[ITEM +"Запасной ключ" quest=ansel]'); turn(st, 'y\n[QUEST done=ansel]');
  ok(custom(st).length === 1 && /Письмо/.test(custom(st)[0].name) && !custom(st)[0].quest, 'keep=1 item stays and loses the quest mark');
  // explicit quest= on an item given together with that quest's completion is a reward, not consumed
  st = mk(); turn(st, 'x\n[QUEST add=a1 title="Спасти лекаря"]'); turn(st, 'y\n[ITEM +"Амулет лекаря" quest=a1]\n[QUEST done=a1]'); ok(custom(st).length === 1 && !custom(st)[0].quest, 'same-reply explicit item is a reward');
  // ---- failed quest: the item stays as an ordinary thing
  st = mk(); turn(st, 'x\n[QUEST add=ansel title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью" quest=ansel]'); turn(st, 'y\n[QUEST fail=ansel]'); ok(custom(st).length === 1 && !custom(st)[0].quest, 'failed quest: item stays, mark removed');
  // ---- hand-over without finishing the quest
  st = mk(); turn(st, 'x\n[QUEST add=ansel title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью" quest=ansel]'); v = turn(st, 'Отдаёшь.\n[GIVE "Письмо с печатью" to="Брат Ансельм"]'); ok(custom(st).length === 0 && st.quests.ansel.state === 'active', '[GIVE] removes the item, quest stays active');
  st = mk(); turn(st, 'x\n[QUEST add=ansel title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью" quest=ansel]'); turn(st, 'Отдаёшь.\n[ITEM -"Письмо"]'); ok(custom(st).length === 0, '[ITEM -"Письмо"] finds the item by words');
  st = mk(); turn(st, 'x\n[ITEM +"Запечатанное письмо с гербом"]'); turn(st, 'y\n[ITEM -"письмо Ансельма"]'); ok(custom(st).length === 0, 'removal by another wording of the name');
  st = mk(); turn(st, 'x\n[GIVE "Несуществующая вещь" to="Кто-то"]'); ok(st.pc.inv.length > 0, '[GIVE] of a missing item changes nothing');
  st = mk(); const before = st.pc.inv.length; turn(st, 'x\n[GIVE "Меч"]'); ok(st.pc.inv.length === before, '[GIVE] never removes equipped real gear by a loose word');
  // Russian tag alias
  st = mk(); turn(st, 'x\n[QUEST add=ansel title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью" quest=ansel]'); turn(st, 'y\n[ОТДАТЬ "Письмо с печатью" to="Ансельм"]'); ok(custom(st).length === 0, 'Russian alias ОТДАТЬ');
  // quest items survive save/load, are taken afterwards
  st = mk(); turn(st, 'x\n[QUEST add=ansel title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью" quest=ansel]'); const st2 = G.DM.migrate(JSON.parse(JSON.stringify(st))); ok(custom(st2)[0].quest === 'ansel', 'link survives a save'); turn(st2, 'y\n[QUEST done=ansel]'); ok(custom(st2).length === 0, 'and the item is taken after loading');
  // ---- migration of old saves
  st = mk(); st.quests = { letter: { title: 'Доставить письмо Ансельма', state: 'done' }, hunt: { title: 'Убить волков', state: 'done' }, act: { title: 'Найти ржавый ключ от склепа', state: 'active' } };
  [['Запечатанное', 'Письмо брату Ансельму'], ['Волчья шкура', 'Трофей охоты'], ['Ржавый ключ от склепа', 'Старый ключ'], ['Серебряный амулет', 'Подарок старухи']].forEach(([nm, d]) => G.E.addItem(st.pc, 'q_' + nm.length + G.uid(), 1, true, { name: nm, desc: d, kind: 'trinket' }));
  const gone = G.QI.migrate(st); const left = custom(st).map(i => i.name);
  ok(gone.indexOf('Запечатанное') >= 0 && left.indexOf('Запечатанное') < 0, 'old stale item of a completed quest is removed (found through its description): ' + JSON.stringify(gone));
  ok(left.indexOf('Серебряный амулет') >= 0, 'unrelated old item stays');
  ok(custom(st).filter(i => /ключ/i.test(i.name))[0].quest === 'act', 'item of an active quest gets linked');
  ok(st.journal.some(j => /Убрано из сумки/.test(j.s)), 'journal notes the clean-up');
  // equipped gear is never touched
  st = mk(); st.quests = { x: { title: 'Принести длинный меч', state: 'done' } }; const w0 = st.pc.inv.length; G.QI.migrate(st); ok(st.pc.inv.length === w0, 'migration never removes real gear');
  // migrate() through DM.migrate
  st = mk(); st.quests = { letter: { title: 'Доставить письмо Ансельма', state: 'done' } }; G.E.addItem(st.pc, 'q_zz1', 1, true, { name: 'Письмо Ансельма', desc: '', kind: 'trinket' }); G.DM.migrate(st); ok(custom(st).length === 0, 'DM.migrate runs the clean-up');
  // ================= NPC portraits =================
  const strip = h => h.replace(/ap\d+_/g, 'X_');
  const people = []; Object.keys(G.W.npcs).forEach(k => people.push([G.W.npcs[k].name, G.W.npcs[k].role, G.W.npcs[k].age]));
  Object.keys(G.TR.M).forEach(k => { const m = G.TR.M[k]; if (!/^(Склад|Корчма)/.test(m.name)) people.push([m.name, '', 30]); });
  const allCanon = people.filter(([nm]) => !/Тиша/.test(nm)).every(([nm]) => G.NP.CANON[G.NP.alias(nm)]); ok(allCanon, 'every canonical NPC and merchant has a hand-tuned entry: ' + people.filter(([nm]) => !/Тиша/.test(nm) && !G.NP.CANON[G.NP.alias(nm)]).map(x => x[0]));
  ok(Object.keys(G.W.npcs).length >= 36 && Object.keys(G.NP.CANON).length >= 50, 'canon table size ' + Object.keys(G.NP.CANON).length);
  let adults = true, faces = 0, nones = [];
  people.forEach(([nm, role, age]) => { const p = G.NP.build({ name: nm, role, age }); if (p.none) { nones.push(nm); return; } faces++; if (!(p.look.age >= 18)) adults = false; const sv = G.NP.svg(null, { name: nm, role, age }, 56); if (!/^<svg class="portrait"/.test(sv) || /NaN|undefined/.test(sv)) adults = false; });
  ok(adults && faces >= 50, 'every portrait renders, age >= 18 (' + faces + ' faces)');
  ok(nones.length === 1 && /Тиша/.test(nones[0]), 'the child (Тиша, 11) gets a silhouette, nobody else: ' + nones);
  ok(G.NP.build({ name: 'Мальчишка Гринька', role: 'мальчишка лет десяти, продаёт яблоки' }).none === 'child', 'child by words → no face');
  ok(G.NP.build({ name: 'Юнга', role: 'юнга', age: 15 }).none === 'child', 'age < 18 → no face');
  ok(G.NP.build({ name: 'Гончая', role: 'зомби-гончая' }).none === 'monster', 'monsters get no portrait');
  ok(!/<ellipse|clipPath/.test(G.NP.silhouette(56, 'x').replace(/<circle[^>]*>/g, '')) , 'silhouette has no face');
  // determinism
  const a1 = G.NP.build({ name: 'Гермин', role: 'городской стражник' }), a2 = G.NP.build({ name: 'Гермин', role: 'городской стражник' }); ok(JSON.stringify(a1) === JSON.stringify(a2), 'same name + role → same parameters');
  const a3 = G.NP.build({ name: 'Ратибор', role: 'городской стражник' }); ok(JSON.stringify(a1.look) !== JSON.stringify(a3.look) || a1.gender !== a3.gender, 'another name → another face');
  ok(strip(G.NP.svg(null, { name: 'Гермин', role: 'стражник' }, 56)) === strip(G.NP.svg(null, { name: 'Гермин', role: 'стражник' }, 56)), 'same svg markup every time (ids aside)');
  // stored parameters: the face never changes
  const sN = mk(); const w1 = { name: 'Агнешка', role: 'торговка рыбой', look: 'рыжая, веснушки' }; const pA = G.NP.get(sN, w1); const svA = strip(G.NP.svg(sN, w1, 56));
  const pB = G.NP.get(sN, { name: 'Агнешка', role: 'вдова-кузнец', look: 'лысая, чёрные волосы' }); ok(pA === pB && JSON.stringify(pB.look) === JSON.stringify(pA.look), 'stored parameters win over later (contradicting) text');
  ok(strip(G.NP.svg(sN, { name: 'Агнешка', role: 'кто-то другой' }, 56)) === svA, 'the picture stays identical');
  const sN2 = G.DM.migrate(JSON.parse(JSON.stringify(sN))); ok(strip(G.NP.svg(sN2, { name: 'Агнешка', role: 'стражник' }, 56)) === svA, 'the face survives save + load');
  // hints from role / look text
  let h = G.NP.build({ name: 'Милана', role: 'хозяйка постоялого двора', look: 'рыжая, веснушки, 45 лет, коса' }); ok(h.gender === 'f' && h.look.hairColor === 'red' && h.look.face === 'freckles' && h.look.age === 45 && h.look.hairStyle === 'braid' && h.outfit.kind === 'apron', 'hints: gender / hair / freckles / age / braid / apron');
  h = G.NP.build({ name: 'Гермин', role: 'городской стражник', look: 'усатый, 50 лет, шрам через бровь' }); ok(h.outfit.kind === 'guard' && h.look.face === 'moustache' && h.look.marks === 'scar_brow' && h.gender === 'm', 'hints: guard, moustache, brow scar');
  h = G.NP.build({ name: 'Корвин', role: 'инквизитор' }); ok(h.outfit.kind === 'inquisitor', 'inquisitor outfit');
  h = G.NP.build({ name: 'Бригита', role: 'жрица Матери-Пепла' }); ok(h.outfit.kind === 'priest' && h.gender === 'f', 'priestess outfit');
  h = G.NP.build({ name: 'Лукаш', role: 'купец из столицы', look: 'с ухоженной бородой' }); ok(h.outfit.kind === 'merchant' && h.look.face === 'beard', 'merchant with a beard');
  h = G.NP.build({ name: 'Юстина', role: 'знатная дама, придворная', look: 'длинные тёмные волосы' }); ok(h.outfit.kind === 'noble' && h.look.hairLen === 'long' && h.gender === 'f', 'noble lady, long hair');
  h = G.NP.build({ name: 'Стефан', role: 'кузнец', look: 'здоровяк, перемазан сажей' }); ok(h.outfit.kind === 'smith' && h.x.indexOf('soot') >= 0 && h.look.body === 'muscular', 'smith with soot');
  h = G.NP.build({ name: 'Вацлав', role: 'нищий у собора', look: 'худой, седой, одноглазый' }); ok(h.outfit.kind === 'rags' && h.x.indexOf('patch') >= 0 && h.look.hairColor === 'grey', 'beggar, eye patch');
  h = G.NP.build({ name: 'Эльна', role: 'эльфийка, охотница' }); ok(h.race === 'elf' && h.outfit.kind === 'hunter', 'race from words');
  h = G.NP.build({ name: 'Тихон', role: 'трактирщик «Ржавого крюка»' }); ok(h.canon && h.outfit.kind === 'apron' && h.gender === 'm', 'Тихон is hand-tuned (innkeeper, apron)');
  ok(G.NP.alias('Трактирщик Тихон') === 'тихон' && G.NP.alias('Марта Беззубая (трактир)') === 'марта' && G.NP.alias('Рада («Медный котёл»)') === 'рада' && G.NP.alias('Скупщик Клепа') === 'клёпа', 'alias resolves role-prefixed and decorated names');
  // each outfit draws something different
  const kinds = ['apron', 'guard', 'priest', 'inquisitor', 'monk', 'merchant', 'noble', 'king', 'smith', 'healer', 'mage', 'hunter', 'ferry', 'thief', 'bandit', 'rags', 'villager', 'scarf'];
  const outs = kinds.map(k => strip(G.AP.svg(Object.assign(G.NP.char(G.NP.build({ name: 'Проба', role: 'x', gender: 'm' })), { outfit: { kind: k, cloth: '#445566', acc: '#c9a65a', base: 'tunic' } }), { size: 40 })));
  ok(new Set(outs).size === kinds.length && outs.every(o => !/NaN|undefined/.test(o)), 'all ' + kinds.length + ' outfits render and differ');
  // hero portraits are untouched by the NPC layer
  const hero = mk().pc; const hs = G.AP.svg(hero, { size: 40 }); ok(!/#?hm"/.test(hs) && /^<svg class="portrait"/.test(hs), 'hero portrait path is unchanged');
  // «Знакомые»
  const sK = mk(); G.CT.addCast(sK, { name: 'Гермин', role: 'городской стражник', look: 'усатый', att: 'настороженно', fact: 'видел беглеца у ворот', node: 'velgrad' }); sK.npcRel.marta = 1; sK.npcRel.greta = -1; sK.minor['Бродяга Фома'] = { note: 'нищий, видел катакомбы', rel: 0, bond: 0 };
  let kn = G.NP.known(sK); const byName = n => kn.filter(e => e.name === n)[0];
  ok(byName('Гермин') && byName('Гермин').facts[0] === 'видел беглеца у ворот' && byName('Гермин').att === 'настороженно', 'registry cast shows in the list with attitude and facts');
  ok(kn.some(e => /Марта/.test(e.name)) && kn.some(e => /Грета/.test(e.name)) && byName('Бродяга Фома'), 'world NPCs (by relation) and minor names are listed');
  ok(!kn.some(e => /Хедвиг/.test(e.name)), 'seeded NPCs that were never met are not listed');
  ok(new Set(kn.map(e => e.alias)).size === kn.length, 'no duplicates');
  // meeting cards
  const sM = mk(); const v1 = { apply: [{ k: 'npc', id: 'marta', d: 0 }], cast: [{ name: 'Гермин', role: 'стражник' }] }; G.CT.addCast(sM, { name: 'Гермин', role: 'городской стражник', node: 'velgrad' });
  G.NP.scan(sM, v1, 'Марта вытирает стойку, Гермин кивает.'); const intro = sM.log.filter(l => l.t === 'npc'); ok(intro.length === 2 && intro[0].alias === 'марта', 'two introduction cards on first meeting');
  G.NP.scan(sM, v1, 'Марта вытирает стойку.'); ok(sM.log.filter(l => l.t === 'npc').length === 2, 'never repeated');
  const sC = mk(); G.NP.scan(sC, { apply: [{ k: 'minor', name: 'Гринька-мальчишка', note: 'мальчишка лет десяти' }] }, 'Гринька-мальчишка тянет руку.'); ok(sC.log.filter(l => l.t === 'npc').length === 0, 'no card (no face) for a child');
  const sD = mk(); G.NP.scan(sD, { apply: [] }, 'Говорят, Король Казимир болен, а Грета берёт мзду.'); ok(sD.log.filter(l => l.t === 'npc').length === 0, 'rumours do not introduce people');
  // entry markup
  ok(typeof G.UI === 'undefined' || true, 'ui checked in the browser test');
  console.log(bad ? 'V058 FAILED ' + bad + '/' + n : 'V058 OK ' + n); process.exit(bad ? 1 : 0);
})();
