// v0.9.2: «Сдать квест» (G.QV). The engine's file on a quest (the road since it was taken, never the turn that gave it; the giver;
// notes; quest items; signs of success and of failure in the story's sentences about it), its own estimate, the turn of the turn-in
// (the master gets the file and rules with [QUEST done/fail]; a «Хроники» line is refused before its last stage), the quest closed in
// that turn whatever the master wrote (the engine's estimate, a line's ending by the words of the scene, a little experience when
// nobody paid), the line in the story, a stale turn-in dropped, the backup prompt, saves, the codex.
// Usage: node tests/v092.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const QV = G.QV;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const cls = 'fighter'; const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls, bg: 'convict', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, o.seed || 7); if (o.region) st.region = o.region; return st; };
let sent = null;
const say = async (st, input, reply) => { const real = G.LLM.chat; G.LLM.chat = async (m) => { sent = m; return { ok: true, text: reply, model: 'm' }; }; try { return await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); } finally { G.LLM.chat = real; } };
const turnin = async (st, k, reply) => { const b = QV.begin(st, k); if (!b.ok) return b; const r = await say(st, b.text, reply); return Object.assign({ text: b.text }, r); };
const sys = (st) => st.log.filter(l => l.t === 'sys' && /^📜/.test(l.s)).slice(-1)[0] || { s: '' };
const GIVE = 'Грета хмурится. — Есть работа. Крысолов Ждан пропал в Клоаке, найди его и верни живым, заплачу двадцать.\n[QUEST add=zhdan title="Найти крысолова Ждана" desc="Грета просит найти пропавшего в Клоаке крысолова Ждана и вернуть его живым" giver="Капитан Грета Вдовья"]';
const SCAR = '— Принеси мне голову Шрама, — говорит Грета. — Принесёшь — озолочу.\n[QUEST add=scar title="Голова Шрама" desc="Принести Грете голову разбойника Шрама" giver="Капитан Грета Вдовья"]';

(async () => {
// ---------------------------------------------------------------- 0. basics
{
  ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 2)); })(G.VERSION), 'version 0.9.2+: ' + G.VERSION);
  ok(G.CX.RULES.some(r => r[0] === 'turnin' && /Сдать квест/.test(r[1])), 'the codex explains «Сдать квест»');
  ok(QV.TEXT('Песня') === 'Сдаю квест «Песня».', 'the turn-in words');
  ok(QV.stems('смена смену сменой').every(x => x === 'смен'), 'case forms share a stem');
  ok(!QV.OK_RE.test('принеси мне голову') && !QV.OK_RE.test('найди его') && QV.OK_RE.test('ты принесла голову') && QV.OK_RE.test('мирон найден живым'), 'requests are not deeds');
}
// ---------------------------------------------------------------- 1. the file and the estimate
{
  let st = mk(); await say(st, 'Спрашиваю Грету, есть ли работа', GIVE);
  ok(st.quests.zhdan && st.quests.zhdan.tn === st.turn, 'a new quest keeps the turn it was taken');
  let J = QV.judge(st, 'zhdan');
  ok(J.verdict === 'failed' && J.strong === 0 && /ничего не сделано/.test(J.why[0]), 'just taken: nothing done, not counted: ' + J.why.join('; '));
  ok(!J.facts.some(f => /найди его/.test(f.s)), 'the turn that gave the quest is not its road');
  await say(st, 'Спускаюсь в Клоаку искать Ждана', 'В вонючей темноте ты находишь крысолова Ждана: он сломал ногу, но жив. Ты выводишь его наверх.\n[QUEST upd=zhdan note="Ждан найден живым, выведен из Клоаки"]');
  J = QV.judge(st, 'zhdan');
  ok(J.verdict === 'done' && J.score >= 2 && J.ok.length >= 1, 'found and brought up: counted: ' + J.why.join('; '));
  ok(J.giver && J.giver.name === 'Капитан Грета Вдовья' && J.giver.here && !J.giver.dead, 'the giver is here and alive');
  // failure words about the quest
  st = mk(); await say(st, 'Беру работу', SCAR);
  await say(st, 'Иду по следу Шрама', 'Ты находишь лагерь, но Шрам сбежал за реку, и голову Шрама тебе не видать.');
  J = QV.judge(st, 'scar'); ok(J.verdict === 'failed' && J.bad.length >= 1, 'he got away: not counted: ' + J.why.join('; '));
  // the giver is dead
  st = mk(); await say(st, 'Беру работу', GIVE); await say(st, 'Ищу Ждана', 'Ждан найден в Клоаке живым.'); G.DT.mark(st, { name: 'Капитан Грета Вдовья', how: 'test' });
  J = QV.judge(st, 'zhdan'); ok(J.giver.dead && J.why.some(w => /мёртв/.test(w)), 'a dead giver counts against: ' + J.why.join('; '));
  // a quest item for a delivery
  st = mk(); await say(st, 'Беру работу', SCAR); G.E.addItem(st.pc, 'q_' + G.uid(), 1, true, { name: 'Голова Шрама', desc: 'тяжёлый мешок', kind: 'quest' }); st.pc.inv[st.pc.inv.length - 1].quest = 'scar';
  J = QV.judge(st, 'scar'); ok(J.items.indexOf('Голова Шрама') >= 0 && J.why.some(w => /предметы задания/.test(w)), 'the quest item counts: ' + J.why.join('; '));
  // an old quest without the turn: the journal's line tells it
  st = mk(); await say(st, 'Беру работу', GIVE); delete st.quests.zhdan.tn; ok(QV.t0(st, st.quests.zhdan) === 1, 'an old quest: the turn from the journal');
}
// ---------------------------------------------------------------- 2. the turn of the turn-in
{
  let st = mk(); await say(st, 'Спрашиваю Грету о работе', GIVE); await say(st, 'Ищу Ждана в Клоаке', 'Ты находишь Ждана живым и выводишь наверх.\n[QUEST upd=zhdan note="Ждан найден"]');
  const xp0 = st.pc.xp, g0 = st.pc.gold;
  let r = await turnin(st, 'zhdan', 'Грета кивает и отсчитывает двадцать монет. — Справилась.\n[QUEST done=zhdan note="Ждан жив"]\n[GOLD 20]');
  const tail = (sent || []).map(x => x.content).join('\n');
  ok(/СДАЧА КВЕСТА/.test(tail) && /id=zhdan/.test(tail) && /Оценка движка: похоже, выполнен/.test(tail) && /Ждан найден/.test(tail), 'the master gets the file and the estimate');
  ok(!/летописец/i.test(tail), 'no «летописец»');
  ok(st.log.some(l => l.t === 'pl' && l.s === 'Сдаю квест «Найти крысолова Ждана».'), 'the player\'s line in the story');
  ok(st.quests.zhdan.state === 'done' && st.quests.zhdan.turnedIn === 'master', 'the master counted it');
  ok(/засчитан ✔: Ждан жив/.test(sys(st).s) && !/решила игра/.test(sys(st).s), 'the line in the story: ' + sys(st).s);
  ok(st.pc.gold === g0 + 20 && st.pc.xp === xp0, 'the master paid; the engine added nothing');
  ok(!st.turnIn, 'the turn-in is over');
  ok(st.history.some(h => h.role === 'user' && /\[ДВИЖОК\] Квест «Найти крысолова Ждана» сдан: засчитан/.test(h.content)), 'the master hears the result');
  // the master rules «fail»
  st = mk(); await say(st, 'Беру работу', SCAR); await say(st, 'Иду на Шрама', 'Шрам убит, ты отрубаешь ему голову.\n[QUEST upd=scar note="Шрам убит"]');
  await turnin(st, 'scar', 'Грета смотрит на голову и морщится: это не Шрам, а его брат.\n[QUEST fail=scar note="голова не та"]');
  ok(st.quests.scar.state === 'failed' && /не засчитан ✗: голова не та/.test(sys(st).s), 'the master did not count it: ' + sys(st).s);
  // no ruling: the engine decides
  st = mk(); await say(st, 'Беру работу', SCAR); const x1 = st.pc.xp;
  await turnin(st, 'scar', 'Грета смотрит на твои пустые руки и сплёвывает.');
  ok(st.quests.scar.state === 'failed' && /не засчитан ✗/.test(sys(st).s) && /решила игра/.test(sys(st).s) && /ничего не сделано/.test(sys(st).s), 'nothing done, no ruling: the engine fails it: ' + sys(st).s);
  ok(st.pc.xp === x1, 'no experience for a failure');
  st = mk(); await say(st, 'Беру работу', GIVE); await say(st, 'Ищу Ждана', 'Ждан найден живым, ты выводишь его наверх.\n[QUEST upd=zhdan note="Ждан найден"]'); const x2 = st.pc.xp;
  await turnin(st, 'zhdan', 'Грета кивает: — Справилась.');
  ok(st.quests.zhdan.state === 'done' && /засчитан ✔/.test(sys(st).s) && /решила игра/.test(sys(st).s), 'work done, no ruling: the engine counts it: ' + sys(st).s);
  ok(st.pc.xp > x2, 'a little experience when nobody paid: +' + (st.pc.xp - x2));
  // the player's claims are not evidence
  st = mk(); await say(st, 'Беру работу', SCAR); await turnin(st, 'scar', '— Ну-ну, — бросает Грета.');
  ok(st.quests.scar.state === 'failed', 'the turn-in words («Сдаю…») prove nothing');
}
// ---------------------------------------------------------------- 3. «Хроники» lines
{
  let st = mk({ region: 'solvych' }); G.QL.take(st, 'ql_salt', [], true); const k = G.QL.owner(st, 'ql_salt');
  await turnin(st, k, 'Богумил благодарит тебя, хотя ты и не спускалась.\n[QUEST done=' + k + ' end=free note="смена спасена"]');
  ok(st.quests[k].state === 'failed' && /нельзя засчитать — сейчас этап 1 из 4/.test(st.engineNote || ''), 'a line\'s «done» before its last stage is refused: ' + (st.engineNote || '').slice(0, 120));
  ok(st.flags.ql_salt_failed === 1 && /не засчитан ✗/.test(sys(st).s), 'the line fails: ' + sys(st).s);
  st = mk({ region: 'solvych' }); G.QL.take(st, 'ql_salt', [], true); const k2 = G.QL.owner(st, 'ql_salt'); st.quests[k2].stage = 3; const g0 = st.pc.gold;
  let tail = ''; const b = QV.begin(st, k2); st.lastInput = b.text; st.turnIn.t = st.turn; tail = QV.tail(st); st.lastInput = '';
  ok(/Этапы: сейчас 4 из 4/.test(tail) && /Исходы \(end=\): free — Смена спасена/.test(tail), 'the file names the stage and the endings');
  await turnin(st, k2, 'Наверху тебя ждут Богумил и гильдия. Ты рассказываешь, как вывела смену и договорилась с Девой.');
  ok(st.quests[k2].state === 'done' && st.quests[k2].end === 'free' && st.pc.gold === g0 + 150, 'the last stage, no ruling: done, the ending by the scene\'s words, the line\'s reward: ' + st.quests[k2].end);
  // the master rules it with its ending
  st = mk({ region: 'solvych' }); G.QL.take(st, 'ql_salt', [], true); const k3 = G.QL.owner(st, 'ql_salt'); st.quests[k3].stage = 3;
  await turnin(st, k3, 'Ты выводишь правду наверх, и шахтёры поднимаются против гильдии.\n[QUEST done=' + k3 + ' end=revolt note="бунт"]');
  ok(st.quests[k3].state === 'done' && st.quests[k3].end === 'revolt' && st.quests[k3].turnedIn === 'master', 'the master\'s ending stands');
}
// ---------------------------------------------------------------- 4. when it cannot be turned in; a stale turn-in
{
  let st = mk(); await say(st, 'Беру работу', GIVE);
  st.combat = { enemies: [] }; ok(!QV.can(st, 'zhdan').ok && /бой/.test(QV.can(st, 'zhdan').why), 'not in a fight'); st.combat = null;
  st.pendingRoll = { b: { tag: 'CHECK' } }; ok(!QV.can(st, 'zhdan').ok, 'not with dice pending'); st.pendingRoll = null;
  ok(!QV.can(st, 'nope').ok, 'no such quest');
  QV.begin(st, 'zhdan'); ok(st.turnIn && st.turnIn.k === 'zhdan', 'begun');
  await say(st, 'Передумала, иду в трактир', 'Ты сворачиваешь к трактиру.');
  ok(!st.turnIn && st.quests.zhdan.state === 'active' && !/СДАЧА КВЕСТА/.test((sent || []).map(x => x.content).join('\n')), 'something else typed: no turn-in, the quest stays');
  st.quests.zhdan.state = 'done'; ok(!QV.can(st, 'zhdan').ok, 'a closed quest cannot be turned in');
}
// ---------------------------------------------------------------- 4b. a quest named like a road or a deal
{
  const st = mk(); await say(st, 'Беру работу', 'Грета даёт тебе поручение.\n[QUEST add=road title="Дорога в Ольховку" desc="Проводить обоз в Ольховку" giver="Капитан Грета Вдовья"]');
  ok(G.MAP.intent(st, 'Сдаю квест «Дорога в Ольховку».') === 'olkhovka', 'the words alone would ask for the road');
  await turnin(st, 'road', 'Грета кивает: обоз дошёл?');
  ok(!st.travelAsk && st.quests.road.state !== 'active' && /📜 Квест «Дорога в Ольховку» сдан/.test(sys(st).s), 'the turn-in is a turn-in, not a road: ' + sys(st).s);
  ok(G.MAP.intent(st, 'Иду в Ольховку') === 'olkhovka', 'the road works again afterwards');
}
// ---------------------------------------------------------------- 5. the backup prompt, saves
{
  const st = mk(); await say(st, 'Беру работу', GIVE); const b = QV.begin(st, 'zhdan'); st.lastInput = b.text; st.turn++; st.turnIn.t = st.turn;
  const lite = G.PR.buildLite(st, ''), all = lite.map(m => m.content).join('\n');
  ok(/СДАЧА КВЕСТА/.test(all) && /id=zhdan/.test(all), 'the backup prompt carries the turn-in');
  const s2 = G.DM.migrate(JSON.parse(JSON.stringify(st))); ok(s2.turnIn && s2.turnIn.k === 'zhdan' && s2.turnIn.kinds, 'a turn-in survives a save');
  const s3 = JSON.parse(JSON.stringify(st)); s3.turnIn = 'junk'; ok(G.DM.migrate(s3).turnIn === null, 'a broken one is dropped');
  st.turnIn = null; ok(!/СДАЧА КВЕСТА/.test(G.PR.build(st).map(m => m.content).join('\n')), 'no file on ordinary turns');
}
console.log('V092 checks', n, 'failed', bad);
if (bad) { console.log('V092 FAILED'); process.exit(1); } else console.log('V092 OK');
})().catch(e => { console.error(e); process.exit(1); });
