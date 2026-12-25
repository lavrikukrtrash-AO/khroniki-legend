// v0.9.4: «Книга хроники» is the master's memory, not the player's screen. The chapters are no longer listed in «Сюжет» (with
// «Глава N пишется сейчас…» and the «🧠 Память мастера» line) and no «Глава N хроники закрыта» line goes to the journal; old
// saves lose those lines. A chapter's text the master wrapped as text="…" / текст=«…» is kept as plain words (it leaked as
// «text="Жрица Ирис вернулась…"»), also in old saves. The master still reads the chapters in his context.
// Usage: node tests/v094.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const MEM = G.MEM;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = () => { const cls = 'cleric'; const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls, bg: 'acolyte', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, 7); st.turn = 40; st.day = 15; return st; };
const TXT = 'Жрица Ирис вернулась из Скита Молчальников, где нашла своего учителя Ермия и узнала правду о нулевом пациенте — архидьяконе Сильвестре.';
// ---------------------------------------------------------------- 0. basics
ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 4)); })(G.VERSION), 'version 0.9.4+: ' + G.VERSION);
ok(typeof MEM.cleanText === 'function', 'MEM.cleanText');
// ---------------------------------------------------------------- 1. the words only
{
  const C = MEM.cleanText;
  ok(C('text="' + TXT + '"') === TXT, 'text="…" (the screenshot)');
  ok(C('текст=«' + TXT + '»') === TXT, 'текст=«…»');
  ok(C('text: ' + TXT) === TXT, 'text: …');
  ok(C('Text = “' + TXT + '”') === TXT, 'curly quotes, spaces, case');
  ok(C('text="' + TXT) === TXT, 'a quote left open');
  ok(C(TXT + '"') === TXT, 'a stray closing quote');
  ok(C(TXT) === TXT, 'plain text untouched');
  ok(C('text="Ирис назвала её «Чашей» и ушла."') === 'Ирис назвала её «Чашей» и ушла.', 'inner quotes kept');
  ok(C('Ирис вошла в «Скит» и вышла.') === 'Ирис вошла в «Скит» и вышла.', 'quotes inside plain text kept');
  ok(C('') === '' && C(null) === '', 'empty');
}
// ---------------------------------------------------------------- 2. every way the master writes a chapter
{
  const st = mk();
  ['[CHAPTER title="Истина Скита и исцеление" text="' + TXT + '"]', '[CHAPTER text="' + TXT + '" title="Истина Скита и исцеление"]', '[ГЛАВА название=«Истина Скита и исцеление» текст=«' + TXT + '»]',
    '[CHAPTER title="Истина Скита и исцеление" ' + TXT + ']', '[CHAPTER title="Истина Скита и исцеление"]text="' + TXT + '"[/CHAPTER]', '[CHAPTER title="Истина Скита и исцеление"]\n' + TXT + '\n[NOTES x]'].forEach((raw, i) => {
    const v = G.P.validate(st, G.P.parse('Проза хода.\n' + raw).tags);
    ok(v.chapter && v.chapter.title === 'Истина Скита и исцеление' && v.chapter.s === TXT, 'form ' + (i + 1) + ': ' + JSON.stringify(v.chapter));
  });
  const ch = MEM.addChapter(st, 'Истина Скита', 'text="' + TXT + '"', 'master');
  ok(ch.s === TXT && st.mem.ch.slice(-1)[0].s === TXT, 'addChapter keeps the words only');
}
// ---------------------------------------------------------------- 3. no journal line for a chapter
{
  const st = mk(), j0 = st.journal.length; MEM.addChapter(st, 'Истина Скита', TXT, 'master');
  ok(st.journal.length === j0 && !st.journal.some(j => /хроники закрыта/.test(j.s)), 'no «Глава N хроники закрыта» in the journal');
  ok(st.mem.ch.length === 1 && st.mem.ch[0].n === 1, 'the chapter is kept');
}
// ---------------------------------------------------------------- 4. the master still reads the chapters
{
  const st = mk(); MEM.addChapter(st, 'Истина Скита', 'text="' + TXT + '"', 'master');
  const all = G.PR.build(st).map(m => m.content).join('\n');
  ok(/КНИГА ХРОНИКИ/.test(all) && all.indexOf('Глава 1 «Истина Скита»') >= 0 && all.indexOf(TXT) >= 0, 'the chapter is in the master\'s context');
  ok(all.indexOf('text="') < 0, 'without text="');
}
// ---------------------------------------------------------------- 5. old saves
{
  const st = mk(); st.mem = { arch: [], chT: 30, ch: [{ n: 17, title: 'Библиотека Скита', s: 'Ирис читала всю ночь.', d0: 11, d1: 11 }, { n: 18, title: 'Истина Скита и исцеление', s: 'text="' + TXT + '"', d0: 11, d1: 15 }] };
  st.journal.push({ t: 'ms', s: 'Глава 17 хроники закрыта: «Библиотека Скита»' }, { t: 'ms', s: 'Пришла в Скит Молчальников.' }, { t: 'ms', s: 'Глава 18 хроники закрыта: «Истина Скита и исцеление»' }, { t: 'q', s: 'Глава 3 хроники закрыта: не мой тип' });
  G.DM.save(st, 's3'); const ld = G.DM.load('s3'); G.store.del('dq_save_s3');
  MEM.ensure(ld);
  ok(ld.mem.ch[1].s === TXT && ld.mem.ch[0].s === 'Ирис читала всю ночь.', 'chapters cleaned: ' + ld.mem.ch[1].s.slice(0, 40));
  ok(!ld.journal.some(j => j.t === 'ms' && /хроники закрыта/.test(j.s)), 'the chapter lines are gone from the journal');
  ok(ld.journal.some(j => j.s === 'Пришла в Скит Молчальников.') && ld.journal.some(j => j.t === 'q'), 'the other lines stay');
  ok(ld.mem.v094 === 1, 'done once');
  ld.mem.ch.push({ n: 19, title: 'Цитата', s: '"Ирис сказала: да."', d0: 15, d1: 15 }); MEM.ensure(ld); ok(ld.mem.ch[2].s === '"Ирис сказала: да."', 'a later chapter is not touched again by the old-save pass');
}
console.log(bad ? 'v0.9.4: ' + bad + ' of ' + n + ' FAILED' : 'v0.9.4: all ' + n + ' checks passed');
process.exit(bad ? 1 : 0);
