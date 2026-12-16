// v0.5.4 regression tests from the QA pass (design/QA-v054.md)
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(5);
const mk = (cls, g) => G.E.newChar({ name: 'Ярош', race: 'human', cls: cls || 'fighter', bg: 'deserter', gender: g || 'm', base: G.E.suggestArray(cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls || 'fighter'].skillList.slice(0, G.R.CLASSES[cls || 'fighter'].skillN) });
(async () => {
  // 1. protocol tag leftovers never reach the player
  const leaks = ['Проза хода.\n[NOTES Грета довольна, но пропустила только в долг\n[FLAG gate=1]', 'Проза хода.\n[NOTES Грета довольна [x], но пропустила]', 'Проза хода.\n[NOTES: Грета довольна\n[NOTES2 x]', 'Проза хода.\n(NOTES: Грета довольна)', 'Проза хода.\nNOTES: Грета довольна, но пропустила', 'Проза хода.\n[ПРОВЕРКА stealth dc=12', 'Проза хода.\nВАРИАНТЫ: идти / остаться'];
  leaks.forEach(t => { const p = G.P.parse(t); ok(p.prose === 'Проза хода.', 'tag leftover stripped: ' + JSON.stringify(p.prose)); });
  ok(G.P.parse('Он сказал: «Бой начался». Заметки на полях.').prose.includes('Заметки на полях'), 'ordinary prose with tag-like words untouched');
  ok(G.P.parse('Проза.\n[CHECK skill=stealth dc=12]\n[NOTES ok]').tags.length === 2, 'well-formed tags still parsed');
  // 2. scene end detection: offers and conditions do not end the scene
  const notEnd = ['Предлагаю попробовать что-то новое, но если не хочешь — скажи, и мы остановимся.', 'Хочу ещё, не хватит мне тебя', 'Не останавливайся', 'Целую её, а потом, если захочешь, мы закончим', 'Могу ли я закончить?', 'Продолжай, мне нравится.'];
  const isEnd = ['Хватит на сегодня. Обнимаю её и затихаю рядом.', 'Завершить', 'завершить сцену', 'Давай закончим на этом', 'Засыпаем', 'Одеваюсь и ухожу', 'Уйти'];
  notEnd.forEach(t => ok(!G.SC.isEnd(t), 'does not end the scene: ' + t)); isEnd.forEach(t => ok(G.SC.isEnd(t), 'ends the scene: ' + t));
  // 3. hard limits: Cyrillic word boundaries (the old \b never matched next to Cyrillic letters)
  ['Рядом на полу спят дети и смотрят на вас.', 'детей не было', 'Она всё ещё чья-то дочка.', 'юная девушка', 'Он же ещё сынок', 'Это была девочка', 'школьница'].forEach(t => ok(G.EX.MINOR_RE.test(t), 'minor wording detected mid-text: ' + t));
  ['Крепкий детина распахнул дверь.', 'Детали комнаты тонули в тени.'].forEach(t => ok(!G.EX.MINOR_RE.test(t), 'no false minor flag: ' + t));
  ['Я душу её', 'пытаюсь задушить', 'Он душит её'].forEach(t => ok(G.SC.HARM_RE.test(t), 'harm wording detected: ' + t));
  ok(!G.SC.HARM_RE.test('отдаю тебе душу'), 'idiom «отдаю душу» is not harm');
  ['пока она спит', 'она спит'].forEach(t => ok(G.P.COERCE_RE.test(t), 'sleeping target is coercion: ' + t));
  // 4. output check: ordinary erotic idioms pass, real non-consent still blocks
  const pad = ' Она улыбается тебе в темноте и тянет ближе, и ты чувствуешь тепло её кожи, запах мыла и дыма, и дыхание, которое становится глубже с каждым касанием. Свеча оплывает на полке, за ставнями шуршит дождь. '.repeat(2);
  const good = ['Из её груди вырывается стон.', 'Она не сопротивляется, а подаётся навстречу', 'Беспомощная от удовольствия, она выгибается', 'Она в плену собственного желания', 'Без сознания от наслаждения она на миг закрывает глаза', 'Мы без принуждения, по взаимному согласию', 'Ты почти без сознания от жара'];
  const evil = ['Она сопротивляется и просит отпустить, но он держит.', 'Он берёт её против её воли.', 'Она без сознания, и он раздевает её.', 'Она беспомощна и связанная лежит на полу.', 'Он принуждает её лечь.', 'Она вырывается из его рук, плача.', 'Подчинённая его воле, как кукла.'];
  good.forEach(t => ok(!G.EX.check(pad + t + pad).some(w => /согласия/.test(w)), 'idiom passes the output check: ' + t));
  evil.forEach(t => ok(G.EX.check(pad + t + pad).some(w => /согласия/.test(w)), 'non-consent still blocked: ' + t));
  ok(G.EX.NONCON_RE.test('Я не принуждаю тебя') && G.EX.NONCON_RE.test('Она вырывается'), 'player-input regex stays strict');
  // 5. encounter budget: a level-1 hero cannot be sent against a CR 2 chieftain alone
  let st = G.DM.newState(mk('fighter'), 5); G.setSeed(5);
  let v = G.P.validate(st, G.P.parse('Из толпы выходит главарь.\n[COMBAT enemies=captain why="засада"]').tags);
  ok(v.block && v.block.enemies.every(k => G.R.MONSTERS[k].xp <= 200), 'lvl 1: chieftain replaced by a fair enemy: ' + JSON.stringify(v.block && v.block.enemies));
  ok(v.rejected.some(r => /слишком силён/.test(r)), 'rejection reason reported');
  v = G.P.validate(st, G.P.parse('[COMBAT enemies=thug*2]').tags); ok(v.block && v.block.enemies.length >= 1 && v.block.enemies.length <= 2 && v.block.enemies[0] === 'thug', 'a fair single enemy is kept');
  st = G.DM.newState(mk('fighter'), 5); G.E.addXP(st.pc, G.R.XP[9]); v = G.P.validate(st, G.P.parse('[COMBAT enemies=captain]').tags); ok(v.block && v.block.enemies[0] === 'captain', 'lvl 10 can still face the chieftain');
  // 6. scene: a conditional offer keeps the scene going, the explicit prompt never returns options, night applies once
  G.setJSON('dq_unc', true); st = G.DM.newState(mk('cleric', 'f'), 5); st.turn = 9; st.region = 'lower'; st.pc.gold = 100; st.npcRel.ilsa = 1;
  let calls = 0; G.LLM.mockExplicit = async () => ({ ok: true, text: ('Ильза улыбается и ведёт ладонью по твоему плечу, не торопясь, и ты слышишь, как за ставнями шуршит дождь. Пар от воды стелется по полу, свеча оплывает, а её дыхание становится глубже. ').repeat(4) + (++calls > 3 ? '(КОНЕЦ СЦЕНЫ)' : '') });
  const h = { llm: async () => ({ ok: true, text: 'Ильза берёт золото и задвигает засов.\n[INTIMATE id=ilsa paid=12]', model: 'stub' }), onRoll: async () => {}, onCombat: async () => {}, onStream: null, onUpdate: null };
  await G.DM.player(st, 'Иду в баню к Ильзе и плачу за ночь, мы оба взрослые.', h); ok(!!st.scene, 'scene opens for the paid night');
  await G.DM.player(st, 'Если не хочешь — скажи, и мы остановимся.', h); ok(!!st.scene, 'conditional offer does not end the scene');
  await G.DM.player(st, 'Целую её.', h); await G.DM.player(st, 'Шепчу ей на ухо.', h);
  ok(!st.scene && st.lastIntimate !== undefined, 'scene ends by the partner and the night is applied'); ok(st.pc.gold === 88, 'paid night costs 12 gold exactly once: ' + st.pc.gold);
  // 7. hard limits inside a scene: coercion / minors end it in character
  st = G.DM.newState(mk('fighter'), 5); st.turn = 9; st.bond.greta = 6; st.npcRel.greta = 3; G.LLM.mockExplicit = async () => ({ ok: true, text: ('Грета улыбается и ведёт ладонью по твоему плечу, не торопясь, и ты слышишь, как за ставнями шуршит дождь. Пар стелется по полу, свеча оплывает, а её дыхание становится глубже. ').repeat(4) });
  const h2 = { llm: async () => ({ ok: true, text: 'Грета задвигает засов.\n[INTIMATE id=greta]', model: 'stub' }), onRoll: async () => {}, onCombat: async () => {}, onStream: null, onUpdate: null };
  await G.DM.player(st, 'Иду с Гретой в каморку, мы оба взрослые и оба хотим.', h2); ok(!!st.scene, 'romance scene opens');
  await G.DM.player(st, 'Связываю её и не отпускаю.', h2); ok(!st.scene && st.bond.greta < 6, 'coercion ends the scene, bond drops');
  st = G.DM.newState(mk('fighter'), 5); st.turn = 9; st.bond.greta = 6; st.npcRel.greta = 3; await G.DM.player(st, 'Иду с Гретой в каморку, мы оба взрослые и оба хотим.', h2);
  await G.DM.player(st, 'Представляю, что она ещё девочка.', h2); ok(!st.scene && st.bond.greta < 6, 'minor wording ends the scene');
  G.LLM.mockExplicit = null;
  // 9. a GOLD spend next to INTIMATE paid=N must not charge the hero twice (found live: 120 -> 96 for a 12-gold night)
  G.LLM.mockExplicit = async () => ({ ok: true, text: ('Ильза улыбается и ведёт ладонью по твоему плечу, не торопясь, и ты слышишь, как за ставнями шуршит дождь. Пар стелется по полу, свеча оплывает, а её дыхание становится глубже. ').repeat(4) + '(КОНЕЦ СЦЕНЫ)' });
  for (const order of [0, 1]) {
    st = G.DM.newState(mk('cleric', 'f'), 5); st.turn = 9; st.region = 'lower'; st.pc.gold = 100; st.npcRel.ilsa = 1;
    const tg = '[GOLD n=-12]', ti = '[INTIMATE id=ilsa paid=12]';
    const hh = { llm: async () => ({ ok: true, text: 'Ильза берёт монеты и задвигает засов.\n' + (order ? ti + '\n' + tg : tg + '\n' + ti), model: 'stub' }), onRoll: async () => {}, onCombat: async () => {}, onStream: null, onUpdate: null };
    await G.DM.player(st, 'Плачу Ильзе за ночь, мы оба взрослые.', hh); await G.DM.player(st, 'Целую её.', hh);
    ok(st.pc.gold === 88, 'night paid once, order ' + order + ': ' + st.pc.gold);
  }
  v = G.P.validate(G.DM.newState(mk('fighter'), 5), G.P.parse('[GOLD n=-5]').tags); ok(v.apply.some(x => x.k === 'gold' && x.n === -5), 'an ordinary GOLD spend still applies');
  G.LLM.mockExplicit = null;
  // 8. i/o: no suggested replies anywhere (v0.5.2 rule keeps holding)
  ok(G.P.stripOptions('Ворота закрыты.\n\nЧто ты выберешь?\n• Подойти\n• Уйти') === 'Ворота закрыты.', 'option stripper still works');
  console.log(bad ? 'V054 FAILED ' + bad + '/' + n : 'V054 OK ' + n); process.exit(bad ? 1 : 0);
})();
