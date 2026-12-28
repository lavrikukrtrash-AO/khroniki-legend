// v0.6.2d: the plague is no longer the spine of the game — «Пепельный мор» is one of the seven equal «Хроники» lines.
// Line data, starts, milestones → stages, endings that do not end the game, the clock only while the line is active,
// world/prompt texts, migration of old saves.
const G = require('./core_bundle.cjs'); let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { G.setSeed(7); return G.E.newChar(Object.assign({ name: 'Мира', race: 'human', cls: 'fighter', bg: 'hunter', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) }, o || {})); };
const run = (st, t, input) => { if (input) st.lastInput = input; const v = G.P.validate(st, G.P.parse('Сцена.\n' + t).tags); const ch = G.P.apply(st, v); return { v, ch: JSON.stringify(ch || []) }; };
const MS = G.W.acts[0].milestones.map(m => m.id);
const reachAll = (st) => { st.flags.thread_olkhovka = 1; st.flags.thread_monastery = 1; MS.forEach(id => run(st, '[MILESTONE ' + id + ']')); };
(async () => {
  // ---- the seven lines
  const P = G.QL.get('ql_plague');
  ok(G.QL.LINES.length === 7 && P && P.plague && G.QL.LINES.indexOf(P) > 0, 'seven lines, the plague is one of them and not first: ' + G.QL.LINES.map(l => l.id));
  ok(P.stages.length === MS.length && P.stages.every((s, i) => s.ms === MS[i] && s.goal && s.dm && G.W.regions[s.where]), 'plague stages are the old milestones');
  ok(['fire', 'broken', 'cure', 'silence', 'vessel'].every(k => P.ends[k] && P.ends[k].name === G.W.endings[k].name), 'plague endings are its line endings');
  ok(G.W.npcs[P.giver] && G.W.npcs[P.giver].adult, 'plague line has a known adult giver');
  ok(G.QL.match('plague', '') === P && G.QL.match('x', 'Пепельный мор') === P, 'line matched by id or title');

  // ---- starts: one per line
  const ls = G.ST.LIST.filter(G.ST.lineStart);
  ok(G.ST.LIST.length === 14 && ls.length === 7 && G.ST.LIST[0].id === 'gate', 'fourteen starts, seven of them line starts, gate first');
  ok(G.QL.LINES.every(L => ls.filter(sc => sc.line === L.id).length === 1), 'every line has exactly one start');
  ok(!/Классическ|классика/.test(JSON.stringify(G.ST.LIST.map(s => s.hook))), 'the gate start is not «the classic» any more');
  ls.forEach(sc => {
    const s = G.DM.newState(mk(), 9, { scenario: sc.id }), qk = Object.keys(s.quests);
    ok(qk.length === 1 && s.quests[qk[0]].line === sc.line && s.quests[qk[0]].state === 'active' && s.quests[qk[0]].stage === 0, sc.id + ': starts on its line');
    ok(s.quests[qk[0]].desc === G.QL.get(sc.line).desc && s.quests[qk[0]].where, sc.id + ': authored description and place');
    ok(s.journal.some(j => /Новое задание/.test(j.s)), sc.id + ': journal notes the line');
    if (sc.line !== 'ql_plague') ok(!G.QL.plagueOn(s) && !/Текущая веха|Часы мора/.test(G.PR.context(s)), sc.id + ': no plague in the master context');
  });
  ['lower', 'olkhovka', 'brodishche', 'belovodye', 'frontier', 'capital', 'monastery'].forEach(id => { const s = G.DM.newState(mk(), 9, { scenario: id }); ok(!G.QL.plagueOn(s) && !/главная беда|главная угроза|главная цель акта|главный путь акта/i.test(s.dmNotes), id + ': no plague line forced, no «main plague» note'); });

  // ---- the gate: plague line taken quietly, context shows it with the other lines
  let st = G.DM.newState(mk(), 3);
  ok(G.QL.plagueOn(st) && st.quests.ql_plague.stage === 0 && !st.met.lazar, 'gate start: plague line taken, giver not met yet');
  const ctx = G.PR.context(st);
  ok(/Текущая веха: m1_gate/.test(ctx) && /Часы мора 0\/8/.test(ctx) && /СЮЖЕТНЫЕ ЗАДАНИЯ «ХРОНИК»/.test(ctx), 'plague line shown in the «Хроники» block');
  ok(!/СЮЖЕТНЫЙ ХРЕБЕТ|ФОНОВАЯ ЛИНИЯ МОРА|Пройденные вехи/.test(ctx), 'no plot spine in the slice');
  ok(/ни одна не главная/.test(ctx), 'the block says no line is the main one');
  const lite = G.PR.buildLite(st, 'x').map(m => m.content).join('\n'); ok(/Текущая веха: m1_gate/.test(lite) && lite.length < 16000, 'lite prompt carries the plague line: ' + lite.length);

  // ---- milestones move the stage; v0.9.5: QUEST step moves it too (the current milestone), the note is kept
  let r = run(st, '[QUEST step=ql_plague note="поговорил с Гретой"]'); ok(st.quests.ql_plague.stage === 1 && st.milestones.m1_gate && st.quests.ql_plague.notes.length === 1, 'QUEST step on the plague line passes the current milestone and keeps the note');
  r = run(st, '[MILESTONE m2_source]'); ok(st.quests.ql_plague.stage === 2 && /этап 3 из 5/.test(r.ch), 'milestone moves the plague stage');
  ok(/Текущая веха: m3_threads/.test(G.PR.context(st)), 'context follows the milestone');

  // ---- a milestone off the line takes it; QUEST add binds with the right stage
  st = G.DM.newState(mk(), 3, { scenario: 'brodishche' }); ok(!G.QL.plagueKey(st), 'brodishche: plague not taken');
  r = run(st, '[MILESTONE m1_gate]'); ok(G.QL.plagueOn(st) && st.quests[G.QL.plagueKey(st)].stage === 1 && !st.met.lazar, 'a reached milestone takes the plague line quietly');
  st = G.DM.newState(mk(), 3, { scenario: 'lower' }); ok(!G.QL.plagueKey(st) && st.milestones.m1_gate, 'lower: inside the city, line not taken');
  ok(G.QL.here(st).some(L => L.id === 'ql_plague'), 'lower: the plague line is offered here');
  run(st, '[QUEST add=ql_plague title="Пепельный мор"]'); ok(st.quests.ql_plague && st.quests.ql_plague.stage === 1 && st.met.lazar, 'QUEST add binds at the synced stage, giver met');

  // ---- endings: only after m5, they close the line and the game goes on
  st = G.DM.newState(mk(), 3);
  r = run(st, '[END ending=cure]'); ok(!r.v.end && st.quests.ql_plague.state === 'active' && /ещё рано завершать/.test(r.v.rejected.join()), 'END before the story got there rejected');
  r = run(st, '[QUEST done=ql_plague end=cure]'); ok(st.quests.ql_plague.state === 'active' && r.v.rejected.length, 'QUEST done before m5 rejected');
  reachAll(st); ok(MS.every(id => st.milestones[id]) && st.quests.ql_plague.stage === 4, 'all milestones: last stage');
  const g0 = st.pc.gold; r = run(st, '[END ending=cure]');
  ok(!r.v.end && !st.ended && st.quests.ql_plague.state === 'done' && st.flags.plague_end === 'cure' && st.flags.ql_plague_cure, 'END cure closes the line, the game goes on');
  ok(st.pc.gold === g0 + 200 && st.pc.inv.some(i => /сыворотки/.test(i.name)), 'plague reward: gold + trinket');
  ok(/Кровь святого/.test(st.quests.ql_plague.outcome), 'outcome written: ' + st.quests.ql_plague.outcome);
  r = run(st, '[END ending=fire]'); ok(st.pc.gold === g0 + 200 && st.quests.ql_plague.end === 'cure', 'a second ending pays nothing');
  const res = await G.DM.player(st, 'иду дальше', { llm: async () => ({ ok: true, text: 'Город за спиной затихает, а дорога на запад пуста и широка.\n[NOTES дальше]' }) });
  ok(res.ok && !st.ended, 'the game goes on after the plague ending');
  st = G.DM.newState(mk(), 3); reachAll(st); const g1 = st.pc.gold; r = run(st, '[QUEST done=ql_plague end=fire note="Ансельм сжёг кварталы"]');
  ok(st.quests.ql_plague.state === 'done' && st.flags.plague_end === 'fire' && st.pc.gold === g1 + 350, 'QUEST done end=fire works too (the ending gold replaces the base gold)');
  st = G.DM.newState(mk(), 3); r = run(st, '[END ending=fallen]'); ok(r.v.end === 'fallen', 'death still ends the game');
  st = G.DM.newState(mk(), 3, { scenario: 'solvych' }); st.flags.thread_olkhovka = 1; st.flags.thread_monastery = 1; MS.forEach(id => run(st, '[MILESTONE ' + id + ']')); r = run(st, '[END ending=broken]');
  ok(st.flags.plague_end === 'broken' && !st.ended && st.quests.ql_salt.state === 'active', 'ending the plague line leaves the other lines alone');

  // ---- the clock
  st = G.DM.newState(mk(), 3, { scenario: 'zavodye' }); st.turn = 0;
  for (let i = 0; i < 200; i++) { st.turn++; G.DM.tick(st); } ok(st.clock === 0 && !st.flags.city_fallen, 'off the plague line the clock does not tick');
  r = run(st, '[REST long]'); ok(st.clock === 0 && /долгий отдых/.test(r.ch) && !/часы мора/.test(r.ch), 'long rest off the line: no clock');
  st = G.DM.newState(mk(), 3); st.turn = 0;
  for (let i = 0; i < 40; i++) { st.turn++; G.DM.tick(st); } ok(st.clock === 2, 'on the plague line the clock ticks: ' + st.clock);
  st.turn += 10; r = run(st, '[REST long]'); ok(st.clock === 2 && !/часы мора/.test(r.ch), 'v0.9.5: the first long rest does not move the clock');
  st.turn += 10; r = run(st, '[REST long]'); ok(st.clock === 3 && /часы мора 3\/8/.test(r.ch), 'the second long rest on the line moves the clock');
  for (let i = 0; i < 200; i++) { st.turn++; G.DM.tick(st); }
  ok(st.clock === 8 && st.flags.city_fallen && st.quests.ql_plague.state === 'failed' && !st.ended, 'the fall fails the line, the game goes on');
  ok(/Вельград пал/.test(G.W.slice(st)) && !/Текущая веха/.test(G.PR.context(st)), 'after the fall: the world knows, the line is gone from the block');
  const c9 = st.clock; for (let i = 0; i < 40; i++) { st.turn++; G.DM.tick(st); } ok(st.clock === c9, 'no ticking after the fall');
  st = G.DM.newState(mk(), 3, { scenario: 'kurya' }); st.turn = 100; run(st, '[MILESTONE m1_gate]'); st.turn = 110; G.DM.tick(st); ok(st.clock === 0, 'taking the line late does not tick at once');

  // ---- migration of old saves
  const snap = (s) => JSON.parse(JSON.stringify(s));
  let old = snap(G.DM.newState(mk(), 4)); delete old.qlv; old.quests = {}; MS.forEach(id => { old.milestones[id] = 5; }); old.ended = 'broken';
  let m = G.DM.migrate(old); ok(m && !m.ended && m.quests.ql_plague && m.quests.ql_plague.state === 'done' && m.flags.plague_end === 'broken' && m.qlv === 1, 'old finished save reopens, plague line done');
  ok(m.journal.some(j => /летопись продолжается/.test(j.s)), 'old finished save: journal says the chronicle goes on');
  old = snap(G.DM.newState(mk(), 4)); delete old.qlv; old.quests = {}; old.milestones = { m1_gate: 3, m2_source: 9 }; old.clock = 3;
  m = G.DM.migrate(old); ok(m.quests.ql_plague && m.quests.ql_plague.state === 'active' && m.quests.ql_plague.stage === 2 && m.clock === 3, 'old save in progress: plague line active at stage 3');
  old = snap(G.DM.newState(mk(), 4)); delete old.qlv; old.quests = {}; old.milestones = {}; m = G.DM.migrate(old); ok(!G.QL.plagueKey(m), 'old save that never touched the plague: no line forced');
  old = snap(G.DM.newState(mk(), 4)); delete old.qlv; old.quests = {}; old.milestones = { m1_gate: 1 }; old.clock = 8; m = G.DM.migrate(old); ok(m.quests.ql_plague.state === 'failed' && m.flags.city_fallen, 'old save with the clock run out: line failed');
  old = snap(G.DM.newState(mk(), 4)); delete old.qlv; old.ended = 'fallen'; m = G.DM.migrate(old); ok(m.ended === 'fallen', 'a dead hero stays dead');
  old = snap(G.DM.newState(mk(), 4)); delete old.qlv; old.ended = 'king'; m = G.DM.migrate(old); ok(m.ended === 'king', 'sandbox endings stay');
  const low = G.DM.newState(mk(), 4, { scenario: 'lower' }); m = G.DM.migrate(snap(low)); ok(!G.QL.plagueKey(m) && Object.keys(m.quests).length === 1, 'new saves are not re-migrated (lower start keeps one quest)');

  // ---- line bosses are not locked behind the plague
  st = G.DM.newState(mk(), 3, { scenario: 'zlotograd' }); st.pc.lvl = 4;
  const far = G.clone(st); far.region = 'brodishche'; r = run(far, '[COMBAT enemies=gold_prince]'); ok(!(r.v.block && r.v.block.enemies.indexOf('gold_prince') >= 0) && /босс/.test(r.v.rejected.join()), 'line boss locked away from its place');
  r = run(G.clone(st), '[COMBAT enemies=gold_prince]'); ok(r.v.block && r.v.block.enemies.indexOf('gold_prince') >= 0, 'v0.9.6: in Zlotograd the prince can be fought before his stage (the story leads)');
  run(st, '[QUEST step=ql_gold]'); run(st, '[QUEST step=ql_gold]'); ok(st.quests.ql_gold.stage === 2, 'Zlotograd line at the prince stage');
  r = run(st, '[COMBAT enemies=gold_prince]'); ok(!/босс/.test(r.v.rejected.join()) && r.v.block && r.v.block.enemies.indexOf('gold_prince') >= 0, 'line boss open at its stage, no plague progress needed: ' + r.v.rejected);
  st = G.DM.newState(mk(), 3, { scenario: 'zlotograd' }); r = run(st, '[COMBAT enemies=boss_silvestr]'); ok(/босс/.test(r.v.rejected.join()), 'the plague boss stays locked off the plague line');

  // ---- quest items: the delivery-word guess never lands on a line
  st = G.DM.newState(mk(), 3); run(st, '[ITEM +"Ржавый ключ"]'); ok(!st.pc.inv.find(i => /ключ/i.test(i.name)).quest, 'a plain key is not linked to the plague line');

  // ---- texts
  ok(!/Карантин/.test(G.W.subtitle) && /легенд/i.test(G.W.subtitle), 'subtitle: ' + G.W.subtitle);
  ok(['Вельград', 'Сольвыч', 'Кривоборье', 'Злотоград', 'Заводье', 'обоз', 'короля'].every(w => G.W.pitch.indexOf(w) >= 0) && /ни одна не главнее/.test(G.W.pitch), 'pitch names all seven legends equally');
  const plagueRum = G.W.rumors.filter(x => /мор|Вельград|собор|Ольховк|Ирм/i.test(x)).length; ok(G.W.rumors.length >= 10 && plagueRum <= G.W.rumors.length / 3, 'rumours are mostly about the realm: ' + plagueRum + '/' + G.W.rumors.length);
  ok(!/лишь фон|сюжету мора|сюжет мора|Часы мора тикают/.test(G.PR.SYSTEM) && /семь равноправных легенд/.test(G.PR.SYSTEM), 'system prompt: seven equal legends');
  ok(!/лишь фон|Часы тикают сами/.test(G.PR.SYSTEM_LITE) && /Семь легенд «Хроник» равноправны/.test(G.PR.SYSTEM_LITE), 'lite prompt: seven equal legends');
  ok(!/фоновой линии мора/.test(G.PR.SYSTEM) && /линии «Могильная хворь»/.test(G.PR.SYSTEM), 'MILESTONE documented as the plague line');
  st = G.DM.newState(mk(), 3, { scenario: 'frontier' }); ok(!/мор\)|сюжет мора/.test(G.W.slice(st)) && /семь легенд/.test(G.W.slice(st)), 'no ambition: the slice offers the seven legends, not the plague');
  ok(!/финальный противник акта/.test(G.W.npcs.silvestr.role), 'Silvestr is the plague line villain, not the act boss');

  console.log(bad ? 'V062D FAILED ' + bad + '/' + n : 'V062D OK ' + n); process.exit(bad ? 1 : 0);
})();
