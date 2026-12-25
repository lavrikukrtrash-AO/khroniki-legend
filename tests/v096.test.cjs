// v0.9.6: the other «Хроники» lines follow the story. Found by playing every line with an imperfect master:
// - a line opened under another id ([QUEST add=salt_job title="Песня девятого горизонта"]) ignored [QUEST step/upd/done=ql_salt];
// - «stage=3 из 4» / «этап 4» read as «the next stage»;
// - the dead prince (a boss) was refused before his stage and the fight became a «bandit»; the Соляная дева, the волколак and the
//   Водяной were «too strong for the level» and became a ghoul on the screen;
// - a fight with a line's creature did not move the line; «Сдать квест» failed a line whose story was done but whose stages lagged;
// - a finished line could be opened again as a plain quest with the same title.
// Usage: node tests/v096.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (scenario, cls) => { cls = cls || 'fighter'; const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls, bg: 'convict', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, 7, scenario ? { scenario } : undefined); st.turn = 5; return st; };
const tag = (st, text) => { const p = G.P.parse(text); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); return { v, ch }; };
const rej = (r) => r.v.rejected.join('; ');
const stg = (st, k) => (st.quests[k].stage || 0) + 1;
const SC = { ql_salt: 'solvych', ql_hound: 'krivoborye', ql_gold: 'zlotograd', ql_water: 'zavodye', ql_convoy: 'kurya', ql_ink: 'audience' };
G.TV.chance = () => 0;

(async () => {
// ---------------------------------------------------------------- 0. basics
{
  ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 6)); })(G.VERSION), 'version 0.9.6+: ' + G.VERSION);
  ['stageNum', 'keeper', 'dupe'].forEach(k => ok(typeof G.QL[k] === 'function', 'G.QL.' + k));
  ok(G.QL.stageNum('3') === 3 && G.QL.stageNum('3 из 4') === 3 && G.QL.stageNum('этап 4') === 4 && G.QL.stageNum('4/4') === 4 && G.QL.stageNum('next') === null && G.QL.stageNum('дальше') === null && G.QL.stageNum('') === null, 'stage numbers in words');
  ok(Object.keys(G.QL.OWN).sort().join(',') === 'gold_guard,gold_prince,salt_husk,salt_maiden,vodyanoy,volkolak', 'the lines\' own creatures: ' + Object.keys(G.QL.OWN).join(','));
}
// ---------------------------------------------------------------- 1. a line opened under another id: the line id reaches it
for (const id of Object.keys(SC)) {
  const L = G.QL.get(id), short = id.slice(3), k = 'job_' + short;
  const st = mk('brodishche'); tag(st, '[QUEST add=' + k + ' title="' + L.title + '"]');
  ok(st.quests[k] && st.quests[k].line === id, id + ': bound under ' + k);
  tag(st, '[QUEST step=' + id + ' note="первый шаг"]'); ok(stg(st, k) === 2 && st.quests[k].notes.some(x => x.s === 'первый шаг'), id + ': step by the line id');
  tag(st, '[QUEST step=' + short + ']'); ok(stg(st, k) === 3, id + ': step by the short id');
  tag(st, '[QUEST upd=' + id + ' stage="этап 4"]'); ok(stg(st, k) === 4, id + ': upd stage="этап 4"');
  const r = tag(st, '[QUEST done=' + id + ' end=' + Object.keys(L.ends)[1] + ']'); ok(st.quests[k].state === 'done' && st.quests[k].end === Object.keys(L.ends)[1], id + ': done by the line id: ' + rej(r));
}
{
  const st = mk('brodishche'); tag(st, '[QUEST add=hunt title="Тот, что уносит собак"]'); tag(st, '[QUEST fail=ql_hound note="Всемил ушёл"]');
  ok(st.quests.hunt.state === 'failed' && st.flags.ql_hound_failed, 'fail by the line id');
  const s2 = mk('brodishche'); tag(s2, '[QUEST add=hunt title="Тот, что уносит собак"]'); tag(s2, '[QUEST upd=ql_hound note="Сила молчит про рясу"]');
  ok(s2.quests.hunt.notes.some(x => /рясу/.test(x.s)), 'a note by the line id');
  ok(G.QI.key(s2, 'zzz') === '' && G.QI.key(s2, 'hunt') === 'hunt', 'other ids unchanged');
}
// ---------------------------------------------------------------- 2. stage numbers in words
{
  const st = mk('kurya'); tag(st, '[QUEST upd=ql_convoy stage="3 из 4"]'); ok(stg(st, 'ql_convoy') === 3, '«3 из 4» → stage 3 (used to be «next» → 2)');
  tag(st, '[QUEST upd=ql_convoy stage="2"]'); ok(stg(st, 'ql_convoy') === 3, 'never backwards');
  tag(st, '[QUEST upd=ql_convoy stage="4/4"]'); ok(stg(st, 'ql_convoy') === 4, '«4/4» → 4');
  const s2 = mk(); tag(s2, '[QUEST upd=ql_plague stage="этап 3"]'); ok(s2.milestones.m2_source && !s2.milestones.m3_threads, 'the plague: «этап 3» → m2 passed');
}
// ---------------------------------------------------------------- 3. a taken line is not opened twice
{
  const st = mk('solvych'); let r = tag(st, '[QUEST add=salt2 title="Песня девятого горизонта"]');
  ok(!st.quests.salt2 && /уже в журнале \(id ql_salt\)/.test(rej(r)), 'active line: no duplicate, a clear note: ' + rej(r));
  r = tag(st, '[QUEST add=ql_salt title="Песня девятого горизонта" desc="другое"]'); ok(!rej(r) && Object.keys(st.quests).length === 1, 'the same key: as before (update)');
  tag(st, '[QUEST done=ql_salt end=free]'); r = tag(st, '[QUEST add=ql_salt_again title="Песня девятого горизонта"]');
  ok(!st.quests.ql_salt_again && /завершено/.test(rej(r)), 'a finished line is not reopened: ' + rej(r));
  r = tag(st, '[QUEST add=cat title="Найти кота"]'); ok(st.quests.cat && st.quests.cat.state === 'active', 'plain quests: unchanged');
}
// ---------------------------------------------------------------- 4. the line's boss: fought where his stage is played, never a «bandit»
{
  const st = mk('zlotograd'); let r = tag(st, 'Мёртвый князь поднимается с трона.\n[COMBAT enemies=gold_prince]');
  ok(r.v.block && r.v.block.enemies.join() === 'gold_prince' && !/босс/.test(rej(r)), 'the prince at stage 1 in Zlotograd: the fight is with him');
  const s2 = mk('zlotograd'); s2.region = 'brodishche'; r = tag(s2, '[COMBAT enemies=gold_prince]');
  ok(!r.v.block && /бой не начат/.test(rej(r)), 'far from Zlotograd: refused, and no «bandit» fight: ' + rej(r));
  const s3 = mk('brodishche'); r = tag(s3, '[COMBAT enemies=gold_prince]'); ok(!r.v.block, 'without the line: no fight');
  r = tag(s3, '[COMBAT enemies=gold_prince,bandit]'); ok(r.v.block && r.v.block.enemies.join() === 'bandit', 'a refused boss with others: the others fight');
  const s4 = mk('brodishche'); s4.pc.lvl = 5; r = tag(s4, '[COMBAT enemies=zombie*2,bandit]'); ok(r.v.block && r.v.block.enemies.join() === 'zombie,zombie,bandit', 'mixed enemies (the documented form) are all kept: ' + (r.v.block && r.v.block.enemies));
  r = tag(s4, '[COMBAT enemies=zombie,bandit ambush=yes]'); ok(r.v.block && r.v.block.enemies.join() === 'zombie,bandit' && r.v.block.ambush, 'with other options too');
  r = tag(s3, '[COMBAT enemies=gnoll_king_zzz]'); ok(r.v.block && r.v.block.enemies.join() === 'bandit', 'an unknown enemy still becomes a bandit (as before)');
}
// ---------------------------------------------------------------- 5. a line's creature is not swapped for a ghoul; the fight moves the line
{
  const st = mk('solvych'); let r = tag(st, 'Из соли поднимается дева.\n[COMBAT enemies=salt_maiden]');
  ok(r.v.block && r.v.block.enemies.join() === 'salt_maiden' && !/заменён/.test(rej(r)), 'the Соляная дева at level 1: no swap: ' + rej(r));
  const cb = G.C.start(st, r.v.block.enemies, {}); const e = cb.enemies[0];
  ok(e.ql === 'ql_salt' && e.max <= 12 + 9 * st.pc.lvl + 8, 'tuned to the hero like a boss: ' + e.max + ' hp');
  ok(stg(st, 'ql_salt') === 3, 'the fight puts the line at her stage (3)');
  ok(st.log.some(l => l.t === 'sys' && /этап 3 из 4/.test(l.s)), 'the story shows it');
  G.C.hitEnemy(st, e, 999, 'рубящий'); G.C.checkEnd(st); G.C.finish(st);
  ok(stg(st, 'ql_salt') === 4 && st.flags.ql_salt_beat, 'beaten: the stage after (4), the line knows');
  const s2 = mk('solvych'); r = tag(s2, '[COMBAT enemies=salt_husk*4]'); ok(r.v.block && r.v.block.enemies.every(k => k === 'salt_husk') && r.v.block.enemies.length < 4, 'a group of the line keeps the level budget');
  G.C.start(s2, r.v.block.enemies, {}); ok(stg(s2, 'ql_salt') === 2, 'the salted miners put the line at stage 2');
  const s3 = mk('brodishche'); r = tag(s3, '[COMBAT enemies=salt_maiden]'); ok(r.v.block && r.v.block.enemies.join() !== 'salt_maiden' && /заменён/.test(rej(r)), 'without the line the old rule stays (swapped)');
  const s4 = mk('zavodye'); G.C.start(s4, ['vodyanoy'], {}); ok(stg(s4, 'ql_water') === 2, 'the Водяной: stage 2');
  s4.combat.result = 'talked'; s4.combat.over = true; G.C.finish(s4); ok(stg(s4, 'ql_water') === 3 && s4.flags.ql_water_beat, 'talked down: the stage after');
  const s5 = mk('krivoborye'); G.C.start(s5, ['volkolak'], {}); s5.combat.result = 'fled'; s5.combat.over = true; G.C.finish(s5); ok(stg(s5, 'ql_hound') === 3 && !s5.flags.ql_hound_beat, 'fled: the line stays at the beast\'s stage');
  const s6 = mk('zlotograd'); G.C.start(s6, ['gold_prince'], {}); ok(stg(s6, 'ql_gold') === 3, 'the prince: stage 3');
}
// ---------------------------------------------------------------- 6. the reported shape: a whole line played, the master forgot every step
{
  const st = mk('solvych'); const real = G.LLM.chat; st.pc.hpMax = st.pc.hp = 900; st.pc.ac = 30;
  const say = async (input, reply) => { st.turn += 3; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); const r = await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); G.LLM.chat = real; return r; };
  await say('Покупаю у Ядвиги пропуск', 'Ядвига, пряча глаза, продаёт тебе пропуск в девятый горизонт. Ты спускаешься по белым коридорам.');
  await say('Иду на пение', 'В древнем зале стоит пропавшая смена, двенадцать шахтёров поют с закрытыми глазами. Радим среди них. Из соли поднимается Соляная дева.\n[COMBAT enemies=salt_maiden]');
  ok(!st.combat && st.flags.ql_salt_beat && stg(st, 'ql_salt') === 4, 'the fight moved the line to stage 4: ' + stg(st, 'ql_salt'));
  await say('Вывожу смену наверх', 'Ты выводишь смену из девятого горизонта. Богумил обнимает брата: смена спасена, Радим жив. Гильдия молчит.');
  const J = G.QV.judge(st, 'ql_salt'); ok(J.verdict === 'done', '«Сдать квест»: the engine counts it: ' + J.why.join('; '));
  const s2 = mk('kurya'); s2.turn = 5;
  const say2 = async (input, reply) => { s2.turn += 3; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); const r = await G.DM.player(s2, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); G.LLM.chat = real; return r; };
  await say2('Осматриваю телеги', 'В лесу свёрнутые телеги обоза, лошади зарублены. Под углём пустые гнёзда для медных слитков.\n[QUEST upd=ql_convoy note="под углём везли медь"]');
  await say2('Ищу Варвару', 'На смолокурне ты находишь раненую Варвару Сажу. Она называет людей Остапа и всадников Богдана.\n[QUEST upd=ql_convoy note="Варвара назвала Остапа"]');
  await say2('Выставляю Остапа перед ярмаркой', 'Ты бросаешь на прилавок слиток с клеймом Остапа. Ярмарка ревёт, староста хватает медника за ворот: обоз найден, медь возвращена Варваре, Остап разоблачён.');
  const J2 = G.QV.judge(s2, 'ql_convoy'); ok(J2.verdict === 'done' && stg(s2, 'ql_convoy') === 1, '«Сдать квест» on a convoy done in the story at stage 1: ' + J2.verdict + ' — ' + J2.why.join('; '));
  const s3 = mk('kurya'); const J3 = G.QV.judge(s3, 'ql_convoy'); ok(J3.verdict === 'failed', 'nothing done: still not counted');
}
// ---------------------------------------------------------------- 7. the master's ruling on a turned-in line
{
  const mkTi = (st, k) => { st.lastInput = G.QV.TEXT(st.quests[k].title); st.turnIn = { k, input: st.lastInput, t: st.turn, kinds: {} }; };
  const st = mk('kurya'); tag(st, '[QUEST upd=ql_convoy stage=3]'); mkTi(st, 'ql_convoy');
  let out = { apply: [{ k: 'questdone', id: 'ql_convoy', note: 'Остап разоблачён', end: 'justice' }], rejected: [] }; G.QV.check(st, out);
  ok(out.apply.length === 1 && !out.rejected.length, 'stage 3 of 4: the master may count it');
  const s2 = mk('kurya'); mkTi(s2, 'ql_convoy'); out = { apply: [{ k: 'questdone', id: 'ql_convoy', note: 'да', end: 'justice' }], rejected: [] }; G.QV.check(s2, out);
  ok(!out.apply.length && /нельзя засчитать/.test(out.rejected.join()), 'stage 1, nothing in the story: refused');
}
// ---------------------------------------------------------------- 8. plain quests: by title, no duplicate, fame only for a real close
{
  const st = mk('brodishche'); st.turn = 5;
  tag(st, '[QUEST add=cat title="Найти кота вдовы" desc="Вдова Марфа просит найти рыжего кота" giver="Марфа"]');
  let r = tag(st, '[QUEST upd="Найти кота вдовы" note="кота видели у мельницы"]'); ok(st.quests.cat.notes.length === 1, 'a note by the title');
  r = tag(st, '[QUEST add=cat2 title="Найти кота вдовы"]'); ok(!st.quests.cat2 && /уже в журнале \(id cat\)/.test(rej(r)), 'the same title again: no duplicate: ' + rej(r));
  r = tag(st, '[QUEST add="Найти кота вдовы"]'); ok(Object.keys(st.quests).filter(k => st.quests[k].title === 'Найти кота вдовы').length === 1, 'the title as the id: no duplicate');
  const fame = () => JSON.stringify(st.tw || st.towns || {});
  const f0 = fame(); r = tag(st, '[QUEST done="Найти пса мельника" note="нет такого"]'); ok(st.quests.cat.state === 'active' && fame() === f0, 'a title that is not in the journal: nothing closed, no fame');
  r = tag(st, '[QUEST done="Найти кота вдовы" note="кот найден"]'); ok(st.quests.cat.state === 'done' && /выполнено: Найти кота вдовы/.test(r.ch.join()), 'done by the title (used to be ignored)');
  const f1 = fame(); r = tag(st, '[QUEST done=cat]'); ok(fame() === f1 && !r.ch.some(x => /слава/.test(x)), 'done again: no second fame (used to give +2 every time)');
  const s2 = mk('brodishche'); tag(s2, '[QUEST add=cat title="Найти кота вдовы"]'); r = tag(s2, '[QUEST done="Найти кота" note="нашёлся"]'); ok(s2.quests.cat.state === 'done', 'a shortened title reaches the quest');
  r = tag(st, '[QUEST add=cat3 title="Найти кота вдовы"]'); ok(st.quests.cat3 && st.quests.cat3.state === 'active', 'a finished plain quest can be given again');
}
// ---------------------------------------------------------------- 9. the context
{
  const st = mk('kurya'); const c = G.QL.context(st, false);
  ok(/QUEST upd=ql_convoy stage=/.test(c) && /QUEST step=ql_convoy/.test(c), 'the context names step and upd stage=N');
  ok(!/летописец/i.test(G.PR.context(st)), 'no forbidden word');
}
console.log(bad ? 'v096: ' + bad + ' of ' + n + ' FAILED' : 'v096: all ' + n + ' passed');
process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
