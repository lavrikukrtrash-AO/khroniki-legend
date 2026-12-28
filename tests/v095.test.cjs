// v0.9.5: «Пепельный мор» follows the story. The line used to move only by an exact [MILESTONE <current>] in strict order: the hero walked
// into Velgrad but m1 was never tagged, so every later milestone was «не текущая», [QUEST step] was ignored, the catacombs, the boss and the
// finale stayed shut, and long rests ran the clock to the fall while the story was saving the city. Now entering the city passes m1,
// a later milestone passes the earlier ones, [QUEST step/upd] move the line, the finale opens once the story got far enough, Сильвестр's
// death passes everything, and the clock is gentler (every second long rest; a milestone resets the turn timer; after m4 no fall).
// Usage: node tests/v095.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (scenario, cls) => { cls = cls || 'cleric'; const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls, bg: 'acolyte', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, 7, scenario ? { scenario } : undefined); st.turn = 5; return st; };
const tag = (st, text) => { const p = G.P.parse(text); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); return { v, ch }; };
const pk = (st) => G.QL.plagueKey(st), pq = (st) => st.quests[pk(st)];
const ms = (st) => Object.keys(st.milestones || {}).join(',');
const NIGHT = 'Ночь проходит в тревожном полусне; к утру дождь стихает, и пепел ложится на подоконник серым слоем.\n[REST long]';
G.TV.chance = () => 0;

(async () => {
// ---------------------------------------------------------------- 0. basics
{
  ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 5)); })(G.VERSION), 'version 0.9.5+: ' + G.VERSION);
  ['plId', 'plScan', 'plReached', 'plThreads', 'plInCity', 'plSilvestrDead', 'plCapped', 'plNeed', 'plEndOk', 'plBossOk', 'plCatacombsOk', 'plPass', 'plagueFacts', 'plStepTo'].forEach(k => ok(typeof G.QL[k] === 'function', 'G.QL.' + k));
  ok(typeof G.P.milestone === 'function' && typeof G.P.plStep === 'function' && typeof G.P.plEnd === 'function', 'G.P.milestone / plStep / plEnd');
  ok(G.QL.plId('m3') === 'm3_threads' && G.QL.plId('m3_threads') === 'm3_threads' && G.QL.plId('threads') === 'm3_threads' && G.QL.plId('«m5_cathedral»') === 'm5_cathedral' && G.QL.plId('zzz') === '', 'milestone ids: exact, prefix, name');
}
// ---------------------------------------------------------------- 1. the reported story, start «Сорок сестёр»: the line reaches its finale
{
  const st = mk('monastery'); const real = G.LLM.chat;
  const say = async (input, reply) => { st.turn += 3; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); const r = await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); G.LLM.chat = real; return r; };
  const go = async (node) => { st.turn += 3; G.LLM.chat = async () => ({ ok: true, text: 'Дорога занимает день; ты приходишь на место к вечеру и видишь дым над крышами.', model: 'm' }); const r = await G.TV.go(st, node, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); G.LLM.chat = real; return r; };
  const rej = () => String(st.engineNote || '');
  await say('Осматриваю трапезную', 'Сорок сестёр мертвы, на колокольне ты находишь сестру Агату. Она шепчет о чёрной чаше Сильвестра.\n[FLAG thread_monastery=yes]\n[NPC id=agatha rel=+1]');
  await say('Сплю в келье', NIGHT);
  ok((await go('velgrad')).ok, 'to Velgrad by the map');
  await say('Говорю с лекарем о море', 'Чумной лекарь Лазарь Мороз просит помочь выяснить, откуда пришла зараза.\n[QUEST add=ql_plague title="Пепельный мор"]');
  ok(pq(st) && pq(st).state === 'active' && pq(st).stage === 0, 'the line is taken at stage 1');
  await say('Подкупаю Грету и прохожу за ворота', 'Грета берёт золото и пропускает тебя. Ты в Нижнем городе, среди чумных телег.\n[SCENE region=lower]\n[GOLD -10]');
  ok(st.region === 'lower' && st.milestones.m1_gate, 'entering the city passes m1 without a tag: ' + ms(st));
  ok(pq(st).stage === 1 && st.journal.some(j => j.t === 'ms' && j.s === 'Веха: Войти в Вельград'), 'stage 2 and the journal milestone');
  await say('Расспрашиваю Лазаря о телах', 'Лазарь показывает тела: зараза пришла из Ольховки и от монастыря Святой Ирмы.\n[MILESTONE m2_source]');
  ok(st.milestones.m2_source && !/не текущая/.test(rej()), 'm2 accepted (used to be «не текущая (m1_gate)»)');
  await say('Ночую у Лазаря', NIGHT);
  ok((await go('olkhovka')).ok, 'to Olkhovka');
  await say('Осматриваю могилы с Яном', 'В Ольховке разрытые могилы, Ян показывает следы, ведущие к собору.\n[FLAG thread_olkhovka=yes]\n[QUEST step=ql_plague note="нити Ольховки и монастыря пройдены"]');
  ok(st.milestones.m3_threads && pq(st).stage === 3, '[QUEST step=ql_plague] moves the line (m3): ' + ms(st));
  ok((pq(st).notes || []).some(x => /Ольховки/.test(x.s)), 'the step note is kept');
  await say('Ночую в Ольховке', NIGHT);
  ok((await go('velgrad')).ok, 'back to Velgrad');
  await say('Складываю всё вместе', 'Ты понимаешь: Сильвестр вынес из кургана Чашу Первого Мора.\n[SCENE region=upper]\n[MILESTONE m4_truth]');
  ok(st.milestones.m4_truth && st.region === 'upper', 'm4 accepted');
  await say('Ночую в Верхнем городе', NIGHT);
  await say('Спускаюсь под собор', 'Ты спускаешься в катакомбы под собором.\n[SCENE region=catacombs]');
  ok(st.region === 'catacombs' && !/катакомбы пока закрыты/.test(rej()), 'the catacombs are open');
  st.pc.hpMax = st.pc.hp = 900; st.pc.ac = 30;
  await say('Нападаю на архидьякона', 'Архидьякон поднимает Чашу и бросается на тебя.\n[COMBAT enemies=boss_silvestr]');
  ok(!/босс ещё не доступен/.test(rej()), 'the boss fight is allowed');
  ok(!st.combat && st.flags.silvestr_dead && st.milestones.m5_cathedral, 'Сильвестр killed → m5: ' + ms(st) + ' ' + (st.lastCombat || {}).summary);
  for (let i = 0; i < 3; i++) await say('Отдыхаю', NIGHT);
  ok(st.clock < G.W.clock.max && !st.flags.city_fallen && pq(st).state === 'active', 'no false fall: clock ' + st.clock);
  await say('Разбиваю Чашу о камень', 'Чаша разбита, мор слабеет. Город спасён, хоть и выжжен.\n[QUEST done=ql_plague end=broken note="Чаша разбита"]');
  ok(pq(st).state === 'done' && pq(st).end === 'broken' && st.flags.plague_end === 'broken', 'the line is closed with the ending: ' + pq(st).state + ' ' + pq(st).end);
  ok(!st.ended, 'the game goes on');
}
// ---------------------------------------------------------------- 2. catch-up: a later milestone passes the earlier ones
{
  const st = mk(); ok(pq(st) && pq(st).state === 'active' && !ms(st), 'gate start: the line, no milestones');
  const xp0 = st.pc.xp; const { v } = tag(st, 'Всё сложилось.\n[MILESTONE m4_truth]');
  ok(!v.rejected.length && ms(st) === 'm1_gate,m2_source,m3_threads,m4_truth', 'm4 at the start passes m1..m4: ' + ms(st) + ' ' + v.rejected.join('; '));
  ok(st.pc.xp - xp0 === 100 + 150 + 300 + 300, 'XP of all four: ' + (st.pc.xp - xp0));
  ok(st.journal.filter(j => j.t === 'ms' && /^Веха: /.test(j.s)).length === 4 && pq(st).stage === 4, 'four journal milestones, stage 5');
  const r2 = tag(st, '[MILESTONE m2_source]'); ok(/уже пройдена/.test(r2.v.rejected.join(';')) && st.pc.xp - xp0 === 850, 'an earlier milestone: «уже пройдена», no XP twice');
  const r3 = tag(st, '[MILESTONE m9_nothing]'); ok(/нет такой вехи/.test(r3.v.rejected.join(';')), 'unknown milestone: clear note');
}
// ---------------------------------------------------------------- 3. «Три нити» counts a thread flag or a visit
{
  const st = mk(); tag(st, '[SCENE region=lower]'); ok(st.milestones.m1_gate, 'm1 by the scene');
  tag(st, '[MILESTONE m2_source]');
  let r = tag(st, '[FLAG thread_olkhovka=yes]\n[MILESTONE m3_threads]');
  ok(!st.milestones.m3_threads && /две нити/.test(r.v.rejected.join(';')) && /пройдено: 1/.test(r.v.rejected.join(';')), 'one thread: clear refusal: ' + r.v.rejected.join(';'));
  st.visited.barrows = 1; r = tag(st, '[MILESTONE m3]');
  ok(st.milestones.m3_threads && !r.v.rejected.length, 'flag + a visit to the barrows: m3 accepted');
  ok(G.QL.plThreads(st) === 2, 'threads: 2');
}
// ---------------------------------------------------------------- 4. [QUEST step] / [QUEST upd stage=N] on the plague
{
  const st = mk(); let r = tag(st, '[QUEST step=ql_plague note="прошёл за ворота"]');
  ok(st.milestones.m1_gate && pq(st).stage === 1, 'step → m1 (used to be ignored)');
  r = tag(st, '[QUEST upd=ql_plague stage=3]'); ok(st.milestones.m2_source && !st.milestones.m3_threads && pq(st).stage === 2, 'upd stage=3 → the hero is at stage 3: m2 passed: ' + ms(st));
  r = tag(st, '[QUEST step=plague]'); ok(!st.milestones.m3_threads && /две нити/.test(r.v.rejected.join(';')), 'a short id reaches the line; m3 still needs two threads');
  st.flags.thread_barrows = 'да'; st.visited.monastery = 1; r = tag(st, '[QUEST step=plague]'); ok(st.milestones.m3_threads, 'then step → m3');
  r = tag(st, '[QUEST upd=ql_plague stage=2 note="вспомнил Ольховку"]'); ok(!r.v.rejected.length && ms(st) === 'm1_gate,m2_source,m3_threads' && (pq(st).notes || []).some(x => /Ольховку/.test(x.s)), 'never backwards; the note is kept');
  tag(st, '[MILESTONE m5_cathedral]'); r = tag(st, '[QUEST step=ql_plague]');
  ok(/все вехи уже пройдены/.test(r.v.rejected.join(';')) && /QUEST done=/.test(r.v.rejected.join(';')), 'all passed: points to [QUEST done]');
  const s2 = mk('monastery'); ok(!pk(s2), 'monastery start: the line is not taken');
  tag(s2, '[QUEST step=ql_plague]'); ok(pk(s2) && pq(s2).state === 'active' && s2.milestones.m1_gate, 'step on a line not taken yet: taken, m1');
  const s3 = mk(); const qa = tag(s3, '[QUEST add=sidejob title="Найти кота"]\n[QUEST step=sidejob note="искал у колодца"]');
  ok(!s3.milestones.m1_gate && (s3.quests.sidejob.notes || []).some(x => /колодца/.test(x.s)), 'other quests: [QUEST step] unchanged');
}
// ---------------------------------------------------------------- 5. the finale opens when the story got there
{
  const st = mk(); let r = tag(st, '[QUEST done=ql_plague end=fire]');
  ok(pq(st).state === 'active' && /ещё рано завершать/.test(r.v.rejected.join(';')), 'no progress: the finale is refused with a reason');
  r = tag(st, '[END ending=fire]'); ok(pq(st).state === 'active' && /ещё рано/.test(r.v.rejected.join(';')), '[END] too');
  ok(!G.QV.line(st, pq(st)).ok, '«Сдать квест»: not yet');
  st.visited.catacombs = 1; ok(G.QL.plEndOk(st, null) && G.QV.line(st, pq(st)).ok, 'the catacombs seen: the finale and the turn-in open');
  r = tag(st, '[END ending=cure]'); ok(pq(st).state === 'done' && pq(st).end === 'cure', '[END ending=cure] closes the line: ' + r.v.rejected.join(';'));
  const s2 = mk(); tag(s2, '[MILESTONE m3_threads]'); ok(!s2.milestones.m3_threads, 'm3 straight from the gate without threads: refused');
  tag(s2, '[MILESTONE m2_source]'); s2.flags.thread_olkhovka = 1; s2.visited.monastery = 1; s2.region = 'lower';
  ok(G.QL.plEndOk(s2, null), 'in the city with two threads: the finale is open');
  r = tag(s2, '[QUEST done=ql_plague end=silence note="колыбельная"]'); ok(pq(s2).state === 'done' && pq(s2).end === 'silence', 'closed: silence');
  const s3 = mk(); r = tag(s3, '[MILESTONE m5_cathedral]\n[QUEST done=ql_plague end=broken]'); ok(pq(s3).state === 'done', 'm5 and the finale in one reply');
  const s4 = mk(); r = tag(s4, '[QUEST done=ql_plague end=broken]\n[MILESTONE m4_truth]'); ok(pq(s4).state === 'done', 'the finale before the milestone tag in the same reply');
}
// ---------------------------------------------------------------- 6. the boss and the catacombs
{
  const st = mk(); let r = tag(st, '[COMBAT enemies=boss_silvestr]');
  ok(!st.combat && /босс ещё не доступен/.test(r.v.rejected.join(';')), 'the boss at the gate: refused');
  r = tag(st, '[SCENE region=catacombs]'); ok(st.region === 'gate' && /катакомбы пока закрыты/.test(r.v.rejected.join(';')), 'the catacombs at the start: closed');
  tag(st, '[SCENE region=lower]\n[MILESTONE m2_source]'); r = tag(st, '[SCENE region=catacombs]');
  ok(st.region === 'catacombs' && !r.v.rejected.length, 'after m2 the catacombs open');
  r = tag(st, 'Из тьмы выходит архидьякон.\n[COMBAT enemies=boss_silvestr]'); ok(r.v.block && r.v.block.tag === 'COMBAT' && r.v.block.enemies.indexOf('boss_silvestr') >= 0, 'in the catacombs the boss can be fought');
  const s2 = mk(); s2.milestones.m1_gate = 1; s2.region = 'upper'; r = tag(s2, '[COMBAT enemies=boss_silvestr]'); ok(r.v.block && r.v.block.tag === 'COMBAT', 'in the Upper city too');
  const s3 = mk(); r = tag(s3, '[SCENE region=catacombs]\n[MILESTONE m4_truth]'); ok(s3.region === 'catacombs', 'a later milestone in the same reply opens the catacombs');
}
// ---------------------------------------------------------------- 7. Сильвестр's death passes everything
{
  const st = mk(); st.region = 'catacombs'; G.DT.mark(st, { name: 'Архидьякон Сильвестр', how: 'заколот', by: 'hero' });
  ok(G.QL.plSilvestrDead(st), 'the death register knows him');
  G.DM.tick(st); ok(ms(st) === 'm1_gate,m2_source,m3_threads,m4_truth,m5_cathedral' && pq(st).stage === 4, 'next tick: all milestones: ' + ms(st));
  ok(st.journal.some(j => j.t === 'ms' && j.s === 'Веха: Собор Скованного Солнца'), 'the journal shows it');
  const s0 = mk(); s0.region = 'catacombs'; s0.dead = { silvestr: { name: 'Архидьякон Сильвестр', id: 'silvestr' } }; G.DM.tick(s0);
  ok(s0.milestones.m5_cathedral && s0.log.some(l => l.t === 'sys' && /ВЕХА: Собор/.test(l.s)), 'found by the tick: the log shows it');
  ok(G.QV.line(st, pq(st)).ok, '«Сдать квест» is possible');
  const s2 = mk(); s2.flags.silvestr_dead = '1'; tag(s2, 'Тихо.'); ok(s2.milestones.m5_cathedral, 'the flag after a fight works the same');
}
// ---------------------------------------------------------------- 8. the clock: gentler, and no fall after the truth
{
  const st = mk(); tag(st, '[SCENE region=lower]'); const c0 = st.clock;
  st.turn = 50; tag(st, NIGHT.split('\n')[1]); ok(st.clock === c0, 'the first long rest: the clock stays');
  st.turn = 60; tag(st, NIGHT.split('\n')[1]); ok(st.clock === c0 + 1, 'the second: +1');
  st.turn = 70; tag(st, '[MILESTONE m2_source]'); ok(st.lastClockTick === 70, 'a milestone resets the turn timer');
  st.lastLongRest = 0; st.turn = 70 + G.DM.TICK - 1; G.DM.tick(st); ok(st.clock === c0 + 1, 'no tick before ' + G.DM.TICK + ' turns');
  st.turn = 70 + G.DM.TICK; G.DM.tick(st); ok(st.clock === c0 + 2, 'a tick after ' + G.DM.TICK + ' turns');
  const s2 = mk(); tag(s2, '[MILESTONE m4_truth]'); s2.clock = G.W.clock.max - 2;
  for (let i = 0; i < 10; i++) { s2.turn += 40; s2.lastLongRest = 0; G.DM.tick(s2); G.QL.plagueClock(s2, [], 'rest'); G.QL.plagueClock(s2, []); }
  ok(s2.clock === G.W.clock.max - 1 && pq(s2).state === 'active' && !s2.flags.city_fallen, 'after m4 the clock stops one short of the fall: ' + s2.clock);
  const s3 = mk(); s3.clock = G.W.clock.max - 1; G.QL.plagueClock(s3, []);
  ok(s3.clock === G.W.clock.max && pq(s3).state === 'failed' && s3.flags.city_fallen, 'without the truth the fall still comes (the timer stays a threat)');
  ok(G.QL.plagueFacts(s3) === 0 && pq(s3).state === 'failed', 'a failed line is left alone');
}
// ---------------------------------------------------------------- 9. old saves stuck at «этап 1» inside the city heal on load
{
  const st = mk(); st.region = 'lower'; st.visited.lower = 1; delete st.milestones.m1_gate; st.quests[pk(st)].stage = 0;
  G.store.set('dq_save_9', JSON.stringify(st)); const L = G.DM.load(9);
  ok(L && L.milestones.m1_gate && L.quests[G.QL.plagueKey(L)].stage === 1, 'loaded: m1 passed, stage 2');
  const s2 = mk(); G.store.set('dq_save_9', JSON.stringify(s2)); const L2 = G.DM.load(9); ok(L2 && !L2.milestones.m1_gate, 'at the gate nothing changes');
}
// ---------------------------------------------------------------- 10. the master's context
{
  const st = mk(); let c = G.QL.context(st, false);
  ok(/QUEST step=/.test(c) && /пропущенные движок засчитает/.test(c) && !/\(не QUEST step\)/.test(c), 'the context: step works, catch-up');
  ok(/Развязка — когда сюжет дойдёт до неё/.test(c), 'the finale: not yet');
  st.visited.catacombs = 1; c = G.QL.context(st, false); ok(/Развязка уже доступна/.test(c), 'the finale: open');
  const p = G.PR.context ? G.PR.context(st) : ''; ok(/«Могильная хворь»/.test(p) && !/летописец/i.test(p), 'in the full context, no forbidden word');
  ok(!/только после вехи m5_cathedral/.test(G.PR.SYSTEM || '') , 'SYSTEM: no strict m5 rule');
}
console.log(bad ? 'v095: ' + bad + ' of ' + n + ' FAILED' : 'v095: all ' + n + ' passed');
process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
