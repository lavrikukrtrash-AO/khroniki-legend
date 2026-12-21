// v0.7.0: the master's memory (G.MEM), story threads, consequences and focus (G.SG), conversations (G.DLG).
// Memory: window by level, the archive of evicted turns, chapters (the master's [CHAPTER] and the engine's own), recall by names
// and words, the engine journal, the summary request, the overflow fallback, save compaction. Threads: add / dedupe / close / fail,
// touches, the stale reminder, the cap; echoes from tags and from the engine (death, quest done, attitude, bond) and their expiry;
// the focus (pinned / inferred), the next step, story phases, world impulses, personal threads of every background.
// Dialogues: who the hero talks to, cues, speech extraction, the talk log, the dossier (secret for the master only), DC by attitude
// on social checks. The prompt: the end marker last, the backup prompt within its cap and still holding recent turns.
// Usage: node tests/v070.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const MEM = G.MEM, SG = G.SG, DLG = G.DLG;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const deep = (o) => JSON.stringify(o);
const mk = (bg, cls) => { cls = cls || 'fighter'; const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls, bg: bg || 'convict', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); return G.DM.newState(pc, 7); };
const SECRETS = Object.keys(G.W.npcs).map(k => G.W.npcs[k].secret).filter(Boolean);
const leaks = (txt) => SECRETS.filter(s => (String(s).match(/[^.!?…]+[.!?…]*/g) || []).some(x => x.trim().length >= 12 && txt.indexOf(x.trim()) >= 0));
G.setJSON('dq_mem', 'big'); G.setJSON('dq_memcap', {});

(async () => {
// ---------------------------------------------------------------- 1. memory levels and the window
{
  ok(MEM.level() === 'big' && G.PR.K === 28, 'default level «big», window 28 messages (was 10): ' + G.PR.K);
  ok(MEM.set('max') && G.PR.K === 44 && G.PR.NOTES_KEEP === 10, 'max: 44 messages, 10 notes');
  ok(MEM.set('std') && G.PR.K === 16, 'std: 16');
  ok(!MEM.set('huge') && MEM.level() === 'std', 'unknown level refused');
  MEM.set('big');
  G.PR.K = 10; ok(G.PR.K === 10, 'a caller can pin K'); G.PR.K = null; ok(G.PR.K === 28, 'unpinned → the level again');
  MEM.setCap('std'); ok(MEM.level() === 'std', 'a model capped after an overflow uses the lower level'); MEM.set('big'); ok(MEM.level() === 'big', 'choosing a level again clears the cap');
  const st = mk(); for (let i = 0; i < 40; i++) st.history.push({ role: 'user', content: 'Игрок: ' + i }, { role: 'assistant', content: 'м' + i });
  ok(G.PR.win(st, false) === 28 && G.PR.win(st, true) >= 44, 'summary turns see a wider window: ' + G.PR.win(st, true));
  ok(!G.DM.needSummary({ history: new Array(40) }) && G.DM.needSummary({ history: new Array(41) }), 'a summary every 12 messages beyond the window');
  ok(G.PR.SYSTEM.indexOf('[CHAPTER title=') >= 0 && G.PR.SYSTEM.indexOf('до 170 слов') < 0, 'SYSTEM documents [CHAPTER]; the summary size comes from the engine');
  const ask = MEM.summaryAsk(st); ok(/до 450 слов/.test(ask) && /\[CHAPTER title=/.test(ask) && /глава 1/.test(ask), 'summary request: 450 words + chapter 1');
}
// ---------------------------------------------------------------- 2. archive, excerpts, stamps
{
  const st = mk(); st.turn = 30; st.day = 3;
  const msgs = [];
  for (let i = 0; i < 6; i++) msgs.push({ role: 'user', content: 'Игрок: спрашиваю Ясну про ключ ' + i, tn: 10 + i, d: 2, r: 'Вельград' }, { role: 'user', content: '[ДВИЖОК] бросок 14' }, { role: 'assistant', content: 'Дождь. Ясна смотрит в окно. — Ключ у Мирослава, — говорит она. Ещё много пустых слов. '.repeat(3) + '[NOTES тайна]' });
  st.history = msgs.concat([{ role: 'user', content: 'Игрок: дальше' }, { role: 'assistant', content: 'ок' }]);
  const gone = MEM.evict(st, 2);
  ok(gone.length === 6 && st.history.length === 2 && st.mem.arch.length === 6, 'six exchanges archived, two messages kept');
  const e = st.mem.arch[0];
  ok(e.t === 10 && e.d === 2 && e.r === 'Вельград' && /Ясну про ключ 0/.test(e.p) && /бросок 14/.test(e.e) && /Мирослав/.test(e.m) && !/NOTES|тайна/.test(e.m), 'an exchange: turn, day, place, player, engine, master (tags out) ' + deep(e));
  const long = 'Тихо. ' + 'Пустая фраза без смысла тянется. '.repeat(40) + 'Грета говорит: «Сорок серебром». ' + 'Ещё пустое. '.repeat(20);
  const ex = MEM.excerpt(long, 300); ok(ex.length <= 300 && /Сорок серебром/.test(ex), 'the excerpt keeps the speech line: ' + ex.slice(0, 80));
  st.history.push({ role: 'user', content: 'Игрок: новый ход' }); st.turn = 31; MEM.stamp(st);
  ok(st.history[st.history.length - 1].tn === 31 && st.history[st.history.length - 1].d === 3, 'the player message is stamped with turn and day');
  for (let i = 0; i < 320; i++) MEM.archive(st, [{ role: 'user', content: 'Игрок: x' + i }, { role: 'assistant', content: 'y' }]);
  ok(st.mem.arch.length === MEM.ARCH_MAX, 'archive capped at ' + MEM.ARCH_MAX);
}
// ---------------------------------------------------------------- 3. recall
{
  const st = mk(); st.turn = 50;
  st.mem.arch.push({ t: 3, d: 1, r: 'Вельград', p: 'спрашиваю Ясну где брат', e: '', m: 'Ясна шепчет: брат ушёл к Мирославу на мельницу.' });
  st.mem.arch.push({ t: 4, d: 1, r: 'Вельград', p: 'покупаю хлеб', e: '', m: 'Торговка отдаёт хлеб.' });
  st.mem.arch.push({ t: 5, d: 1, r: 'Вельград', p: 'иду к воротам', e: '', m: 'У ворот грязь и очередь.' });
  const r = MEM.recall(st, 'где мельница Мирослава?');
  ok(r.length === 1 && /мельницу/.test(r[0].m), 'a name + a word bring back the old episode ' + deep(r));
  ok(MEM.recall(st, 'Ясну ищу').length === 1, 'another case of the name (Ясна → Ясну)');
  ok(MEM.recall(st, 'иду').length === 0, 'a common word alone recalls nothing');
  st.lastInput = 'спрашиваю про Мирослава и мельницу';
  const ctx = G.PR.context(st); ok(/ВОСПОМИНАНИЯ ПО ТЕМЕ ХОДА/.test(ctx) && /ход 3, день 1, Вельград/.test(ctx), 'recall block in the context');
  ok(ctx.indexOf('ВОСПОМИНАНИЯ') < ctx.indexOf('=== КОНЕЦ КОНТЕКСТА'), 'recall before the end marker');
}
// ---------------------------------------------------------------- 4. chapters
{
  const st = mk(); st.turn = 12; st.day = 2;
  let v = G.P.validate(st, G.P.parse('Текст хода.\n[CHAPTER title="Пепел у ворот" Лиэль пришла к Воротам Скорби, торговалась с капитаном Гретой и узнала, что тела пропадают по ночам.]').tags);
  ok(v.chapter && v.chapter.title === 'Пепел у ворот' && /тела пропадают/.test(v.chapter.s), 'the [CHAPTER] tag is read ' + deep(v.chapter));
  const ch = MEM.chapterAt(st, v, [], true); ok(ch && ch.n === 1 && ch.by === 'master' && st.mem.chT === 12, 'the master closes chapter 1');
  ok(!st.journal.some(j => /хроники закрыта/.test(j.s)), 'v0.9.4: no journal line for a closed chapter (the chapters are the master\'s memory)');
  ok(G.P.parse('Проза.\n[CHAPTER title="Речной долг"]\nГерой нашёл лодку и договорился с паромщицей о переправе ночью без лишних глаз.\n[NOTES x]').tags.some(t => t.tag === 'CHAPTER' && /паромщицей/.test(t.body)), 'an opening tag with the text after it');
  ok(G.P.parse('П.\n[ГЛАВА название="Тьма"]Героиня спустилась в склеп и вынесла оттуда книгу в чёрном переплёте.[/ГЛАВА]').tags.some(t => t.tag === 'CHAPTER'), 'the block form in Russian');
  const p = G.P.parse('Текст хода, видимый игроку.\n[CHAPTER title="X" Довольно длинный текст главы для проверки, что он не попадёт в прозу.]');
  ok(!/главы|CHAPTER/.test(p.prose), 'the chapter never shows in the prose');
  // the engine writes the chapter itself when the master forgot it
  st.turn = 13; ok(MEM.chapterAt(st, { chapter: { title: 'Y', s: 'Слишком рано для новой главы, но текст длинный достаточно.' } }, [], false) === null, 'not a summary turn and too soon: no chapter');
  st.turn = 25; st.journal.push({ t: 'quest', s: 'Задание выполнено: «Вор трупов»', tn: 20, d: 3 }); st.mem.arch.push({ t: 21, d: 3, r: 'Вельград', p: 'x', e: '', m: 'Вор пойман у ограды.' });
  const c2 = MEM.chapterAt(st, {}, [], true); ok(c2 && c2.by === 'engine' && c2.title === 'Вор трупов' && /Вор трупов/.test(c2.s), 'engine chapter from the journal ' + deep(c2));
  const book = MEM.bookBlock(st); ok(/КНИГА ХРОНИКИ|Глава 1 «Пепел у ворот»/.test(book) && /Глава 2 «Вор трупов»/.test(book), 'the book lists both chapters');
  const ctx = G.PR.context(st); ok(ctx.indexOf('Глава 1 «Пепел у ворот»') >= 0 && ctx.indexOf('Глава 1 «Пепел у ворот»') < ctx.indexOf('СОСТОЯНИЕ (истина движка)'), 'the book comes before the state');
  for (let i = 0; i < 200; i++) MEM.addChapter(st, 'Г' + i, 'Длинный текст главы. '.repeat(30), 'engine');
  ok(st.mem.ch.length === MEM.CH_MAX && MEM.bookBlock(st).length <= MEM.L().chap + 400, 'chapters capped and the book compressed to the budget: ' + MEM.bookBlock(st).length);
}
// ---------------------------------------------------------------- 5. the DM loop: summary turn with a chapter, archive, overflow
{
  G.LLM.mock = (m) => G.MOCK.reply(m); G.setSeed(5);
  const st = mk('acolyte');
  for (let i = 0; i < 34; i++) { await G.DM.player(st, i % 3 ? 'осматриваюсь' : 'спрашиваю грету о пропуске', hooks()); if (st.pendingRoll) await G.DM.rollPending(st, hooks()); st.pc.hp = st.pc.hpMax; if (st.ended) { st.ended = null; st.pc.dead = false; } if (st.combat) st.combat = null; }
  ok(st.mem.arch.length >= 4, 'turns leave the window into the archive: ' + st.mem.arch.length);
  ok(st.history.length <= MEM.L().wide + 10, 'history stays bounded: ' + st.history.length);
  ok(st.mem.ch.length >= 1, 'at least one chapter in a long game: ' + st.mem.ch.map(c => c.title + '/' + c.by).join(', '));
  ok(st.summary && st.summary.length > 20, 'the letopis is kept');
  // overflow: the model refuses a long prompt → one retry with a short history, the level is capped for that model
  let seen = []; const real = G.LLM.chat; G.LLM.chat = async (msgs) => { seen.push(msgs.length); return seen.length === 1 ? { ok: false, error: 'HTTP 400 prompt is too long: maximum context length exceeded' } : { ok: true, text: 'Ты идёшь дальше по раскисшей дороге, и ветер несёт запах гари от дальних костров. '.repeat(4) + '\n[NOTES x]', model: 'm' }; };
  const st2 = mk(); for (let i = 0; i < 14; i++) st2.history.push({ role: 'user', content: 'Игрок: ' + i }, { role: 'assistant', content: 'м' + i });
  const r = await G.DM.player(st2, 'иду', hooks({ llm: (m, o, onD) => G.LLM.chat(m, o) }));
  G.LLM.chat = real;
  ok(seen.length >= 2 && seen[1] < seen[0] && r && r.ok !== false, 'overflow → one shorter retry: ' + deep(seen));
  ok(MEM.level() === 'std' && MEM.capped() === 'std', 'the level is lowered for that model');
  MEM.set('big'); ok(MEM.level() === 'big', 'reset');
  ok(MEM.overflow('HTTP 413') && MEM.overflow('maximum context length') && !MEM.overflow('HTTP 500'), 'overflow detection');
}
// ---------------------------------------------------------------- 6. saves: migration of an old save, compaction
{
  const st = mk(); const old = JSON.parse(JSON.stringify(st)); delete old.mem; delete old.saga; delete old.talk;
  const m = G.DM.migrate(old);
  ok(m.mem && Array.isArray(m.mem.arch) && m.saga && Array.isArray(m.saga.th) && m.talk && m.talk.log, 'an old save gets memory, threads and talks');
  ok(m.saga.th.some(t => t.src === 'bg' && t.kind === 'personal'), 'an old save gets its personal thread');
  const bad1 = G.DM.migrate(Object.assign(JSON.parse(JSON.stringify(st)), { mem: 'x', saga: [1], talk: 5 }));
  ok(bad1.mem.arch.length === 0 && Array.isArray(bad1.saga.th) && typeof bad1.talk.log === 'object', 'broken fields repaired');
  const s3 = mk(); for (let i = 0; i < 300; i++) s3.mem.arch.push({ t: i, d: 1, r: '', p: 'x'.repeat(200), e: '', m: 'y'.repeat(800) });
  ok(JSON.stringify(s3).length > 250000, 'a big save');
  G.DM.save(s3, 0); const back = G.DM.load(0); ok(back && back.mem && back.mem.arch.length >= 60, 'saved and loaded: ' + (back && back.mem.arch.length));
}
// ---------------------------------------------------------------- 7. threads
{
  const st = mk('convict');
  const p0 = SG.open(st); ok(p0.length === 1 && p0[0].kind === 'personal' && /Хромой Сыч/.test(p0[0].s) && /52 года/.test(p0[0].h), 'personal thread of the convict (adult, with age)');
  Object.keys(G.R.BACKGROUNDS).forEach(bg => { const s = mk(bg); const t = SG.open(s).filter(x => x.src === 'bg'); ok(!SG.BG[bg] || (t.length === 1 && t[0].h), 'personal thread for ' + bg); });
  ok(Object.keys(SG.BG).every(k => !/\b(1[0-7]|[1-9]) (лет|год)/.test(SG.BG[k].join(' '))), 'no minors in personal threads');
  ok(Object.keys(SG.BG).every(k => (SG.BG[k][1].match(/\((\d+) (лет|год|года)\)/g) || []).every(x => +x.match(/\d+/)[0] >= 18)), 'named people in hints are adults');
  st.turn = 3;
  let v = G.P.validate(st, G.P.parse('Грета кивает.\n[THREAD add="Найти вора трупов для капитана Греты" kind=promise who="Грета"]\n[NOTES x]').tags);
  ok(v.saga && v.saga[0].op === 'add', 'THREAD add validated'); let ch = G.P.apply(st, v);
  const t = SG.open(st).filter(x => x.src === 'tag')[0];
  ok(t && t.kind === 'promise' && t.who === 'Грета' && ch.some(c => /🧵 нить: Найти вора/.test(c)), 'thread added with a chip ' + deep(ch));
  v = G.P.validate(st, G.P.parse('[НИТЬ add="найти вора трупов для Греты" вид=обещание]').tags); G.P.apply(st, v);
  ok(SG.open(st).filter(x => x.src === 'tag').length === 1, 'a duplicate is merged (Russian tag)');
  ok(SG.kind('долг') === 'debt' && SG.kind('угроза') === 'threat' && SG.kind('тайна') === 'mystery' && SG.kind('чепуха') === 'hook', 'kinds by Russian words');
  v = G.P.validate(st, G.P.parse('[THREAD add="Тайный план культа" hidden=yes]').tags); ch = G.P.apply(st, v);
  ok(SG.open(st).some(x => x.hid) && !ch.some(c => /Тайный план/.test(c)), 'a hidden thread gives no chip');
  st.turn = 9; v = G.P.validate(st, G.P.parse('[THREAD done="вора трупов" how="Вор сдан Грете"]').tags); ch = G.P.apply(st, v);
  ok(t.st === 'done' && t.how === 'Вор сдан Грете' && ch.some(c => /✔ нить закрыта/.test(c)) && st.journal.some(j => /Нить закрыта: Найти вора/.test(j.s)), 'thread closed by words, with a journal line');
  v = G.P.validate(st, G.P.parse('[THREAD done=t99]').tags); ok(v.rejected.some(r => /не найдена/.test(r)), 'closing an unknown thread is rejected');
  v = G.P.validate(st, G.P.parse('[THREAD add="a1 длинная нить" ][THREAD add="a2 длинная нить"][THREAD add="a3 длинная нить"][THREAD add="a4 длинная нить"]').tags);
  ok(v.saga.length === 3 && v.rejected.some(r => /трёх новых/.test(r)), 'at most three new threads per turn');
  const p = SG.open(st).filter(x => x.src === 'bg')[0]; st.turn = 40; SG.touch(st, 'Встречаю человека, он говорит, что Хромой Сыч ждёт'); ok(p.u === 40, 'a thread is touched when its person comes up');
  for (let i = 0; i < 40; i++) SG.add(st, { s: 'Слух номер ' + i + ' о разном', kind: 'hook' }); ok(SG.open(st).length <= SG.MAX_OPEN, 'open threads capped at ' + SG.MAX_OPEN);
  const hk = SG.add(st, { s: 'Слух про колодец у мельницы', kind: 'hook' }); st.turn = 120; SG.after(st, SG.snap(st), ''); ok(hk.st === 'lost', 'an untouched hook is lost after 60 turns');
}
// ---------------------------------------------------------------- 8. echoes
{
  const st = mk(); st.turn = 5;
  let v = G.P.validate(st, G.P.parse('[ECHO "Люди Греты ищут того, кто сдал вора" in=3 who="Грета"]').tags); G.P.apply(st, v);
  const e = st.saga.ec[0]; ok(e && e.due === 8 && e.who === 'Грета' && e.st === 'wait', 'echo planned 3 turns ahead ' + deep(e));
  ok(!/ПОРА/.test(SG.block(st)) && /ещё ждут своего часа: 1/.test(SG.block(st)), 'not yet due: only counted, not revealed');
  st.turn = 8; ok(SG.due(st).length === 1 && /ПОРА: Люди Греты/.test(SG.block(st)), 'due: shown to the master');
  v = G.P.validate(st, G.P.parse('[ECHO done=' + e.id + ']').tags); G.P.apply(st, v); ok(e.st === 'done', 'marked done');
  // engine echoes
  const before = SG.snap(st); st.turn = 10;
  st.dead = Object.assign({}, st.dead, { zz: { name: 'Мельник Остап', t: 10 } }); st.npcRel = Object.assign({}, st.npcRel, { greta: -3 }); st.bond = Object.assign({}, st.bond, { tisha: 5 });
  SG.after(st, before, '');
  const ec = st.saga.ec.filter(x => x.src === 'engine').map(x => x.s).join(' | ');
  ok(/Гибель Мельник Остап/.test(ec), 'a death has consequences: ' + ec.slice(0, 120));
  ok(/Грета Вдовья не забывает обиды/.test(ec), 'an enemy made acts');
  ok(/ищет повода снова увидеть/.test(ec), 'a close bond brings the person back');
  const q = Object.keys(st.quests)[0]; if (q) { SG.scanQuests(st); st.quests[q].state = 'active'; SG.scanQuests(st); st.quests[q].state = 'done'; st.quests[q].outcome = 'спасён'; const b2 = SG.snap(st); SG.after(st, b2, ''); ok(st.saga.ec.some(x => /Весть о том, чем кончилось/.test(x.s)), 'a finished quest spreads news'); }
  const w = st.saga.ec.filter(x => x.st === 'wait'); st.turn = 200; SG.after(st, SG.snap(st), ''); ok(w.every(x => x.st === 'gone'), 'echoes not played expire 8 turns after due');
  for (let i = 0; i < 25; i++) SG.ecAdd(st, { s: 'Последствие номер ' + i + ' пришло', in: 50 }); ok(st.saga.ec.filter(x => x.st === 'wait').length <= SG.MAX_EC, 'waiting echoes capped');
}
// ---------------------------------------------------------------- 9. focus, pin, phases
{
  const st = mk();
  const act = Object.keys(st.quests).filter(k => st.quests[k].state === 'active');
  const f0 = SG.focus(st); ok(f0 && (act.length ? f0.k === 'q' : true), 'focus inferred at the start: ' + deep(f0));
  const t = SG.add(st, { s: 'Вернуть долг Речному братству', kind: 'debt' });
  ok(SG.pin(st, 't', t.id) && SG.focus(st).id === t.id && SG.focus(st).pin, 'pinning a thread');
  ok(/игрок сам выбрал эту нить главной/.test(SG.block(st)), 'the master is told the player chose it');
  ok(!SG.pin(st, 't', 't999') && !SG.pin(st, 'q', 'nonexistent'), 'cannot pin what does not exist');
  SG.close(st, t, 'выплачен'); ok(!st.saga.focus, 'closing the pinned thread unpins it');
  if (act.length) { ok(SG.pin(st, 'q', act[0]) && SG.focus(st).k === 'q' && SG.focus(st).step !== undefined, 'pinning a quest: step ' + deep(SG.focus(st))); }
  SG.pin(st, null); ok(!st.saga.focus, 'unpin');
  ok(SG.phase(st) === 'prolog', 'a new game is in the prologue: ' + SG.phase(st));
  st.turn = 12; st.day = 9; ok(SG.phase(st) === 'rising', 'later: rising');
  ok(Object.keys(SG.PHASES).length === 5 && /ТЕМП ИСТОРИИ: /.test(SG.block(st)), 'tempo line in the block');
  const L = G.QL && st.quests[act[0]] && st.quests[act[0]].line ? G.QL.get(st.quests[act[0]].line) : null;
  if (L) { st.quests[act[0]].stage = L.stages.length - 1; ok(SG.phase(st) === 'climax', 'the last stage of a line: climax'); }
}
// ---------------------------------------------------------------- 10. world impulses
{
  const st = mk(); st.turn = 3; ok(SG.impulse(st) === null, 'not in the first turns');
  st.turn = 20; st.saga.imp = 0; const s = SG.impulse(st); ok(typeof s === 'string' && s.length > 20 && st.saga.impNow.t === 20, 'an impulse after a quiet stretch: ' + s.slice(0, 80));
  ok(/МИР НЕ СТОИТ НА МЕСТЕ/.test(SG.block(st)), 'shown to the master that turn');
  st.turn = 22; ok(SG.impulse(st) === null, 'not again right away');
  st.turn = 40; st.combat = { enemies: [] }; ok(SG.impulse(st) === null, 'never during combat'); st.combat = null;
  DLG.set(st, { al: 'грета', name: 'Капитан Грета Вдовья', id: 'greta', src: 'world' }, 'name'); st.talk.cur.region = st.region; st.talk.cur.t = 40; ok(SG.impulse(st) === null, 'never in the middle of a conversation');
  st.talk.cur = null; const stale = SG.add(st, { s: 'Обещал вернуть кинжал кузнецу Радиму', kind: 'promise' }); stale.u = 5; st.turn = 60;
  ok(/давно молчит/.test(SG.impulse(st) || ''), 'a stale promise comes back first');
}
// ---------------------------------------------------------------- 11. dialogues: who, cues, speech, log
{
  const st = mk(); st.region = 'gate'; st.turn = 2;
  const p = DLG.before(st, 'спрашиваю грету о пропуске'); ok(p && /Грета/.test(p.name), 'the person named (lowercase) is the interlocutor: ' + deep(p));
  st.turn = 3; ok(DLG.before(st, 'а если я приведу тебе вора?') && DLG.cur(st, 0), 'a follow-up question keeps the conversation');
  st.turn = 4; ok(DLG.before(st, 'иду к костру') === null, 'walking away is not talking');
  st.turn = 9; ok(DLG.before(st, 'спрашиваю, сколько стоит') === null, 'the conversation fades after a few turns');
  ok(DLG.speech('Грета хмыкает.\n— Пропуск? Тридцать серебром, мясо, — бросает она. — И не торгуйся, я сегодня злая.\nОна отворачивается. «Ладно», — говорит стражник.') === 'Ладно / Пропуск? Тридцать серебром, мясо. И не торгуйся, я сегодня злая.' || /Тридцать серебром, мясо\. И не торгуйся/.test(DLG.speech('— Пропуск? Тридцать серебром, мясо, — бросает она. — И не торгуйся, я сегодня злая.')), 'speech with the attribution cut out: ' + DLG.speech('— Пропуск? Тридцать серебром, мясо, — бросает она. — И не торгуйся, я сегодня злая.'));
  st.turn = 10; st.lastInput = 'говорю Грете: сколько стоит пройти?'; DLG.before(st, st.lastInput);
  const c = DLG.after(st, 'Грета щурится.\n— Тридцать, — цедит Грета. — Серебром.'); ok(c && DLG.talks(st, c.al).length === 1 && /Тридцать/.test(DLG.talks(st, c.al)[0].a) && /сколько стоит/.test(DLG.talks(st, c.al)[0].q), 'the exchange is remembered ' + deep(DLG.talks(st, c.al)));
  for (let i = 0; i < 15; i++) { st.turn = 11 + i; st.lastInput = 'говорю Грете ' + i; DLG.before(st, st.lastInput); DLG.after(st, '— Ответ ' + i + ', — говорит Грета.'); }
  ok(DLG.talks(st, c.al).length === DLG.MAX_LOG, 'ten talks per person kept');
  st.turn = 30; st.lastInput = 'спрашиваю Грету, помнит ли она меня'; DLG.before(st, st.lastInput);
  const b = DLG.block(st);
  ok(/СОБЕСЕДНИК СЕЙЧАС/.test(b) && /Голос и манера/.test(b) && /Прошлые разговоры/.test(b) && /Рычаги|Чего хочет/.test(b), 'the dossier: voice, wants, past talks ' + b.slice(0, 160));
  ok(/Тайна \(знаешь только ты/.test(b) || !G.W.npcs.greta.secret, 'the secret is in the dossier for the master');
  const ctx = G.PR.context(st); ok(/СОБЕСЕДНИК СЕЙЧАС/.test(ctx), 'the dossier is in the context');
  ok(/=== КОНЕЦ КОНТЕКСТА[^\n]*===\s*$/.test(ctx), 'the end marker is the very last line of the context');
  // dead people are not spoken to
  st.dead = Object.assign({}, st.dead, { greta: { name: 'Капитан Грета Вдовья', t: 30 } }); ok(!DLG.cur(st, 0) && !DLG.people(st).some(x => x.id === 'greta'), 'the dead are not interlocutors');
}
// ---------------------------------------------------------------- 12. social checks: attitude changes the DC, shown on the roll card
{
  const st = mk(); st.region = 'gate'; st.turn = 2; st.lastInput = 'уговариваю Грету пропустить меня'; DLG.before(st, st.lastInput);
  st.npcRel = Object.assign({}, st.npcRel, { greta: 4 });
  let v = G.P.validate(st, G.P.parse('Грета думает.\n[CHECK skill=persuasion dc=15 why="уговорить Грету"]').tags);
  ok(v.block && v.block.dc0 === 15 && v.block.dc === 13 && v.block.mods.some(m => /−2 отношение/.test(m)), 'a friend is easier to persuade: ' + deep(v.block && v.block.mods));
  st.npcRel.greta = -4; v = G.P.validate(st, G.P.parse('[CHECK skill=deception dc=12 why="обмануть Грету"]').tags);
  ok(v.block.dc === 14 && v.block.mods.some(m => /не доверяет/.test(m)), 'an enemy sees through lies');
  v = G.P.validate(st, G.P.parse('[CHECK skill=athletics dc=12 why="перелезть"]').tags); ok(!v.block.mods && v.block.dc === 12, 'other checks untouched');
  st.npcRel.greta = 0; v = G.P.validate(st, G.P.parse('[CHECK skill=persuasion dc=12 why="уговорить Грету"]').tags); ok(!v.block.mods, 'a neutral person: no change');
  st.npcRel.greta = 10; st.bond = { greta: 8 }; st.lastInput = 'даю Грете золотой и прошу'; v = G.P.validate(st, G.P.parse('[CHECK skill=persuasion dc=20 why="уговорить Грету"]').tags);
  ok(v.block.dc >= 16, 'the total change is limited to 4: ' + v.block.dc);
  const card = G.AG ? G.AG.card(st, v.block) : null; ok(!card || (Array.isArray(card.mods) && card.mods.length && card.dc0 === 20), 'the roll card carries the reasons');
}
// ---------------------------------------------------------------- 13. the backup prompt: within the cap, recent turns kept, the story digest present
{
  const st = mk(); st.region = 'gate';
  for (let i = 0; i < 30; i++) st.history.push({ role: 'user', content: 'Игрок: действие ' + i + ' ' + 'слово '.repeat(80) }, { role: 'assistant', content: 'Проза мастера. '.repeat(120) });
  st.history.push({ role: 'user', content: 'Игрок: спрашиваю Грету про вора' }); st.summary = 'Летопись '.repeat(450); st.dmNotes = 'н'.repeat(600);
  for (let k = 0; k < 12; k++) SG.add(st, { s: 'Нить номер ' + k + ' с длинным описанием', kind: 'promise', who: 'Грета' });
  MEM.addChapter(st, 'Ворота', 'Глава текст '.repeat(40), 'master'); st.lastInput = 'спрашиваю Грету про вора'; DLG.before(st, st.lastInput);
  const lite = G.PR.buildLite(st, '[ДВИЖОК] хвост'); const size = lite.reduce((a, m) => a + m.content.length + 20, 0);
  ok(size <= 15200, 'backup prompt within 15 200: ' + size);
  ok(lite.length >= 3 && lite[0].role === 'system' && lite[lite.length - 1].role === 'user' && /спрашиваю Грету про вора/.test(lite[lite.length - 1].content) && /хвост/.test(lite[lite.length - 1].content), 'recent turns kept (was: all history dropped) ' + lite.map(m => m.role + ':' + m.content.length).join(' '));
  const sys = lite[0].content; ok(['ФОКУС', 'НИТИ:', 'СОБЕСЕДНИК:', 'ПОСЛЕДНЯЯ ГЛАВА', 'ДИАЛОГИ:', 'ЛЕТОПИСЬ:'].every(k => sys.indexOf(k) >= 0), 'focus, threads, interlocutor, last chapter, letopis in the backup prompt');
  const full = G.PR.build(st); ok(full.reduce((a, m) => a + m.content.length, 0) > size, 'the full prompt is larger');
  ok(full.slice(3).length >= 20, 'the main master sees many more turns: ' + full.slice(3).length);
}
// ---------------------------------------------------------------- 14. end to end with a scripted master: talk → log, promise → thread, no secrets shown
{
  const real = G.LLM.chat; const R = [
    'Грета щурится на тебя из-под капюшона.\n— Пропуск? Тридцать серебром, — бросает Грета. — И не торгуйся, я сегодня злая.\n[NOTES торгуется]',
    'Грета долго молчит.\n— Найдёшь вора — пропущу даром, — говорит Грета. — Обманешь — пожалеешь.\n[THREAD add="Найти вора трупов для капитана Греты" kind=promise who="Грета"]\n[NOTES обещание]',
    'Ты идёшь к костру беженцев. Пламя шипит под дождём, люди молча двигаются, уступая место.\n[NOTES костёр]'];
  let i = 0; G.LLM.chat = async () => ({ ok: true, text: R[Math.min(i++, R.length - 1)], model: 'm' });
  const st = mk('urchin'); st.region = 'gate';
  for (const t of ['спрашиваю Грету о пропуске', 'обещаю Грете найти вора', 'иду к костру беженцев']) { await G.DM.player(st, t, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); }
  G.LLM.chat = real;
  const al = G.NP.alias('Капитан Грета Вдовья'), tl = DLG.talks(st, al);
  ok(tl.length === 2 && /Тридцать серебром/.test(tl[0].a) && /о пропуске/.test(tl[0].q) && /пропущу даром/.test(tl[1].a), 'both exchanges with Грета remembered ' + deep(tl));
  ok(SG.open(st).some(t => t.kind === 'promise' && /вора трупов/.test(t.s) && t.who === 'Грета'), 'the promise became a thread');
  ok(st.log.some(l => (l.chips || []).some(c => /🧵 нить: Найти вора/.test(c))), 'the thread chip is shown under the turn');
  ok(!DLG.cur(st, 0), 'walking to the fire ends the conversation');
  const shown = [st.log.map(l => l.s).join(' '), (st.mem.ch || []).map(c => c.s).join(' '), st.journal.map(j => j.s).join(' '), SG.open(st).filter(t => !t.hid).map(t => t.s).join(' ')].join(' ');
  ok(leaks(shown).length === 0, 'no NPC secret in what the player sees ' + leaks(shown).join(' | ').slice(0, 100));
  ok(!/только для мастера|THREAD|NOTES/.test(st.log.map(l => l.s).join(' ')), 'no tags or master-only hints in the player log');
}
// ---------------------------------------------------------------- 15. a long mock game runs clean
{
  G.LLM.mock = (m) => G.MOCK.reply(m); G.setSeed(9); G.DEBUG = true;
  const st = mk('smuggler'); let err = null;
  const inputs = ['осматриваюсь', 'спрашиваю грету о пропуске', 'а если я приведу тебе вора?', 'обещаю Грете найти вора трупов', 'иду к костру беженцев', 'жду до вечера', 'расспрашиваю людей о слухах', 'считаю монеты'];
  try { for (let k = 0; k < 30; k++) { await G.DM.player(st, inputs[k % inputs.length], hooks()); if (st.pendingRoll) await G.DM.rollPending(st, hooks()); st.pc.hp = st.pc.hpMax; if (st.ended) { st.ended = null; st.pc.dead = false; } if (st.combat) st.combat = null; } } catch (e) { err = e; }
  G.DEBUG = false;
  ok(!err, '30 mock turns with G.DEBUG on: no exceptions ' + (err && err.stack));
  ok(SG.open(st).some(t => t.src === 'bg' && t.who === 'Речное братство'), 'the smuggler\'s debt thread is there');
  ok(st.turn >= 20 && st.mem && st.saga && st.talk, 'state intact after a long game');
  const ctx = G.PR.context(st); ok(/ТЕМП ИСТОРИИ/.test(ctx) && /=== КОНЕЦ КОНТЕКСТА[^\n]*===\s*$/.test(ctx), 'the context of a long game is well formed');
}

console.log('V070 checks', n, 'failed', bad); console.log(bad ? 'V070 FAIL' : 'V070 OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crash', e && e.stack); console.log('V070 FAIL'); process.exit(1); });
