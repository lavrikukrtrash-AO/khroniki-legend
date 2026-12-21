// v0.6.2b: the master's text must reach the screen whole.
// Causes found in v0.6.1.2: closing dialogue taken for a choice menu and cut, unclosed tags / «[NOTES]» swallowing the rest of the reply,
// a 1400-token cap on the backup master, 1800 tokens for own-key «thinking» models, finish_reason «length» / MAX_TOKENS accepted as a whole reply.
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(11);
const mk = () => G.E.newChar({ name: 'Оларик', race: 'human', cls: 'fighter', bg: 'deserter', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, G.R.CLASSES.fighter.skillN) });
const keep = (t) => G.P.stripOptions(G.P.parse(t).prose);
(async () => {
  // ---- 1. closing dialogue is never taken for a choice menu
  const dialogs = [
    'Дождь лупит по мостовой, Грета щурится на тебя из-под капюшона и долго молчит.\n\n— Почти полночь, — говорит она наконец.\n— Хоть бы ты поспешил, чужак.',
    'Стражник пожимает плечами и отворачивается к жаровне.\n\n— Пусть идёт, — бросает он напарнику.\n— Прочь отсюда, пока не передумал.',
    'Грета щурится на тебя и долго молчит, перебирая чётки.\n- Проходи, - говорит она.\n- И не задерживайся.',
    'Мальчишка тянет тебя за рукав.\n\n— Пойдём, дяденька!\n— Помочь хочешь?\n— Идти тебе некуда.',
    'Старуха кутается в платок.\n— Ночь длинная.\n— Смерть ходит по улицам.',
    'Монах кивает на ворота.\n— Ждать тут нечего.\n— Уходить надо до рассвета, пока не закрыли.\n— Мне всё равно, — добавляет он.',
    'Тиша смотрит на тебя снизу вверх и шмыгает носом. Потом кивает в сторону решётки.\n\n— Лаз там. Только тихо, а то услышат.'
  ];
  dialogs.forEach((d, i) => { const p = G.P.parse(d).prose, s = keep(d); ok(s === p, 'dialogue #' + (i + 1) + ' kept whole: ' + JSON.stringify(p.slice(s.length))); });
  // real menus are still removed
  const menus = [
    ['Грета ждёт у ворот.\n\nЧто будешь делать?\n1. Заплатить десять золотых\n2. Пойти к лазу через Клоаку\n3. Уйти', 'Грета ждёт у ворот.'],
    ['Грета ждёт у ворот, перебирая монеты.\n- Заплатить Грете\n- Уйти к лазу', 'Грета ждёт у ворот, перебирая монеты.'],
    ['Грета ждёт у ворот, перебирая монеты.\n\nТвои варианты:\n— Заплатить\n— Уйти', 'Грета ждёт у ворот, перебирая монеты.'],
    ['Грета ждёт у ворот, перебирая монеты. Что будешь делать? 1) заплатить 2) уйти 3) драться', 'Грета ждёт у ворот, перебирая монеты.']
  ];
  menus.forEach(([t, want], i) => { const s = keep(t); ok(s.replace(/\s*Что будешь делать\?\s*$/, '') === want, 'menu #' + (i + 1) + ' removed: ' + JSON.stringify(s)); });

  // ---- 2. parser: an unclosed tag / «[NOTES]» block no longer swallows the story after it
  let p = G.P.parse('Грета кивает и отходит в сторону.\n[NPC name=Грета att=+1\n\nДождь стихает. Ты проходишь под аркой ворот, и город встречает тебя запахом ладана.');
  ok(/запахом ладана\.$/.test(p.prose) && p.tags.some(t => t.tag === 'NPC' && t.args.name === 'Грета'), 'unclosed [NPC mid-reply: tag parsed, story after it kept');
  p = G.P.parse('Грета кивает.\n\nДождь стихает. Ты проходишь под аркой.\n[ACTIONS пройти | ждать');
  ok(p.prose === 'Грета кивает.\n\nДождь стихает. Ты проходишь под аркой.' && p.tags.some(t => t.tag === 'ACTIONS'), 'unclosed final tag still parsed');
  p = G.P.parse('Грета кивает.\n[NOTES]Игрок прошёл ворота, Грета помнит долг.\n\nДождь стихает, и ты входишь в город под звон колокола.');
  ok(/входишь в город/.test(p.prose) && !/Игрок прошёл/.test(p.prose), 'unclosed [NOTES] block ends where the narration resumes');
  p = G.P.parse('Грета кивает.\n[NOTES]\n- Грета: долг 10 зол.\n\n- Тиша знает лаз.\n\nКлюч: ворота закрыты до утра, а твоя тень у стены.');
  ok(p.prose === 'Грета кивает.', 'list-style notes stay hidden: ' + JSON.stringify(p.prose));
  p = G.P.parse('Грета кивает.\n[NOTES]Игрок прошёл ворота.[/NOTES]\nДождь стихает.');
  ok(p.prose === 'Грета кивает.\nДождь стихает.' || p.prose === 'Грета кивает.\n\nДождь стихает.', 'closed [NOTES] block unchanged');
  p = G.P.parse('Ты бьёшь.\n[CHECK skill=Атлетика dc=12]\n[SUCCESS]Дверь поддаётся с хрустом.\n[FAIL]Дверь не шелохнулась, плечо ноет.');
  ok(p.branches && /хрустом/.test(p.branches.ok.prose) && /плечо ноет/.test(p.branches.fail.prose), 'branches unchanged');

  // ---- 3. glue / tidy helpers
  const glue = G.LLM.glue;
  ok(glue('Грета смотрит на тебя и подни', 'поднимает руку к капюшону.') === 'Грета смотрит на тебя и поднимает руку к капюшону.', 'glue: unfinished word repeated whole');
  ok(glue('Дождь стихает. Грета смотрит на тебя', 'Грета смотрит на тебя и молчит.') === 'Дождь стихает. Грета смотрит на тебя и молчит.', 'glue: repeated tail dropped');
  ok(glue('Дождь стихает. Ты идёшь', '…к воротам.') === 'Дождь стихает. Ты идёшь к воротам.', 'glue: leading «…» dropped, space added');
  ok(glue('Дождь стихает.', 'Ты идёшь к воротам.') === 'Дождь стихает. Ты идёшь к воротам.', 'glue: new sentence');
  ok(glue('Дождь стихает.\n', '\n— Стой! — кричит Грета.') === 'Дождь стихает.\n— Стой! — кричит Грета.', 'glue: keeps the line break');
  ok(G.LLM.tidyCut('Грета кивает. Дождь стихает. Ты проходишь под ар') === 'Грета кивает. Дождь стихает.', 'tidyCut: back to the last whole sentence');
  ok(G.LLM.tidyCut('Грета кивает.\n[NPC name=Гре') === 'Грета кивает.', 'tidyCut: half a tag dropped');
  ok(G.LLM.tidyCut('Короткий обры') === 'Короткий обры…', 'tidyCut: nothing to trim back to -> ellipsis');
  ok(G.LLM.looksDone('Текст.\n[ACTIONS а | б]') && !G.LLM.looksDone('Текст и') && !G.LLM.looksDone('Текст.\n[NPC name=Гре'), 'looksDone');

  // ---- 4. own-key preset: finish_reason «length» -> the master is asked to go on, parts glued
  const once0 = G.LLM._once; let calls = [];
  const PART = 'Ты входишь в Вельград. Колокола молчат, на мостовой гниёт солома, и запах ладана не перебивает сладкой вони мора. У колодца сидит старуха и что-то шепчет, перебирая чётки из кост';
  const REST = 'костей. Она поднимает на тебя мутные глаза.\n— Чужой, — говорит она. — Уходи, пока город не запомнил твоё лицо.\n[NOTES старуха у колодца]';
  G.setJSON('dq_llm', { preset: 'xai' });
  let seq = [];
  G.LLM._once = (cfg, body, opts) => { calls.push({ cfg, body }); const x = seq.shift(); if (opts.onDelta && x.text) opts.onDelta(x.text); return Promise.resolve(Object.assign({ model: cfg.model }, x)); };
  seq = [{ ok: true, text: PART, finish: 'length' }, { ok: true, text: REST, finish: 'stop' }];
  let deltas = []; let r = await G.LLM.chat([{ role: 'system', content: 'S' }, { role: 'user', content: 'Иду в город' }], { maxTokens: 4096, onDelta: (t) => deltas.push(t) });
  ok(r.ok && calls.length === 2 && r.cont === 1, 'length -> one continuation request: ' + calls.length);
  ok(r.text.indexOf('чётки из костей. Она поднимает') > 0 && /твоё лицо\./.test(r.text), 'continuation glued at the cut word: ' + JSON.stringify(r.text.slice(150, 230)));
  const cm = calls[1].body.messages; ok(cm[cm.length - 2].role === 'assistant' && cm[cm.length - 2].content === PART && /оборвался на полуслове/.test(cm[cm.length - 1].content), 'continuation carries the cut text + engine note');
  ok(deltas.length && /твоё лицо/.test(deltas[deltas.length - 1]), 'stream shows the glued text');
  ok(calls[0].body.max_tokens === 4096, 'own-key turn budget 4096');
  // finish «stop» -> no extra request
  calls = []; seq = [{ ok: true, text: PART + 'ей.', finish: 'stop' }];
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], { maxTokens: 4096 }); ok(r.ok && calls.length === 1 && !r.cont, 'finished reply: single request');
  // stream closed without an end marker mid-sentence -> continue; closed on a whole sentence -> accept
  calls = []; seq = [{ ok: true, text: PART, finish: 'EOF' }, { ok: true, text: REST, finish: 'stop' }];
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], {}); ok(calls.length === 2 && /твоё лицо/.test(r.text), 'EOF mid-sentence -> continuation');
  calls = []; seq = [{ ok: true, text: 'Грета кивает.\n[NOTES ok]', finish: 'EOF' }];
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], {}); ok(calls.length === 1, 'EOF after a whole reply -> accepted');
  // continuation fails -> trimmed back to a whole sentence, never half a word
  calls = []; seq = [{ ok: true, text: PART, finish: 'length' }, { ok: false, error: 'HTTP 503' }];
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], {}); ok(r.ok && r.cut && /шепчет, перебирая чётки из кост$/.test(PART) && /вони мора\.$/.test(r.text), 'failed continuation -> last whole sentence: ' + JSON.stringify(r.text.slice(-30)));
  // connection lost after a long part -> continued instead of an error
  calls = []; seq = [{ ok: false, text: PART + ' ' + PART, error: 'NET таймаут' }, { ok: true, text: REST, finish: 'stop' }];
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], {}); ok(r.ok && calls.length === 2 && /твоё лицо/.test(r.text), 'lost connection after a long part -> continued');
  calls = []; seq = [{ ok: false, text: 'Коротко', error: 'NET таймаут' }];
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], {}); ok(!r.ok && calls.length === 1, 'lost connection early -> normal error (retry button)');
  // the whole budget went to hidden reasoning -> one retry with a doubled limit
  calls = []; seq = [{ ok: true, text: '', finish: 'length' }, { ok: true, text: PART + 'ей.', finish: 'stop' }];
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], { maxTokens: 4096 }); ok(r.ok && calls.length === 2 && calls[1].body.max_tokens === 8192 && /костей\.$/.test(r.text), 'empty + length -> retry with 8192');
  // at most two continuations
  calls = []; seq = [{ ok: true, text: PART, finish: 'length' }, { ok: true, text: 'ей. И дальше', finish: 'length' }, { ok: true, text: 'дальше идёт', finish: 'length' }, { ok: true, text: 'никогда', finish: 'stop' }];
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], {}); ok(calls.length === 3 && r.cut, 'continuations capped at 2');
  // context too small for the output limit -> ask again with 1500
  calls = []; seq = [{ ok: false, error: "HTTP 400 This model's maximum context length is 8192 tokens. However, you requested 9000 tokens" }, { ok: true, text: 'Грета кивает и отходит от ворот.', finish: 'stop' }];
  G.setJSON('dq_llm', { preset: 'custom', base: 'http://127.0.0.1:8080/v1', model: 'local' });
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], { maxTokens: 4096 }); ok(r.ok && calls.length === 2 && calls[1].body.max_tokens === 1500, 'context-length error -> retry with max_tokens 1500');
  // the connection test is never continued
  calls = []; seq = [{ ok: true, text: 'Лад', finish: 'length' }];
  r = await G.LLM.test(); ok(calls.length === 1 && r.text === 'Лад', 'connection test: raw answer');

  // ---- 5. built-in master: Gemini MAX_TOKENS -> continued (a short tail is not a «provider block»); backup master budget
  G.setJSON('dq_llm', { preset: 'builtin' }); G.setJSON('dq_quota', {});
  calls = []; seq = [{ ok: true, text: PART, finish: 'MAX_TOKENS' }, { ok: true, text: 'костей.', finish: 'STOP' }];
  r = await G.LLM.chat([{ role: 'system', content: 'S' }, { role: 'user', content: 'x' }], { maxTokens: 4096 });
  ok(r.ok && calls.length === 2 && /чётки из костей\.$/.test(r.text) && r.model !== 'fade', 'Gemini MAX_TOKENS -> continued, short tail accepted: ' + JSON.stringify(r.text.slice(-25)));
  ok(calls[0].body.generationConfig.maxOutputTokens === 6000, 'Gemini budget 6000');
  const cc = calls[1].body.contents; ok(cc[cc.length - 2].role === 'model' && cc[cc.length - 1].role === 'user' && /оборвался/.test(cc[cc.length - 1].parts[0].text), 'Gemini continuation: model turn + engine note');
  // no Gemini key in the APK -> backup master; its cap was 1400 tokens, now 3000
  calls = []; seq = [{ ok: false, error: 'NO_KEY' }, { ok: false, error: 'NO_KEY' }, { ok: false, error: 'NO_KEY' }, { ok: true, text: 'Грета кивает. Ворота открыты.', finish: 'stop' }];
  r = await G.LLM.chat([{ role: 'system', content: 'S' }, { role: 'user', content: 'x' }], { maxTokens: G.DM.MAX_TOKENS });
  const bk = calls.filter(c => c.cfg.preset === 'backup'); ok(r.ok && bk.length === 1 && bk[0].body.max_tokens === 3000, 'backup master asks for 3000 tokens (was 1400): ' + (bk[0] && bk[0].body.max_tokens));
  calls = []; seq = [{ ok: false, error: 'NO_KEY' }, { ok: false, error: 'NO_KEY' }, { ok: false, error: 'NO_KEY' }, { ok: false, error: 'HTTP 400 max_tokens is too large' }, { ok: true, text: 'Грета кивает. Ворота открыты.', finish: 'stop' }];
  G.setJSON('dq_quota', {}); r = await G.LLM.chat([{ role: 'user', content: 'x' }], { maxTokens: G.DM.MAX_TOKENS });
  const bk2 = calls.filter(c => c.cfg.preset === 'backup'); ok(r.ok && bk2.length === 2 && bk2[1].body.max_tokens === 1400, 'backup refuses 3000 -> 1400');
  calls = []; seq = [{ ok: false, error: 'NO_KEY' }, { ok: false, error: 'NO_KEY' }, { ok: false, error: 'NO_KEY' }, { ok: true, text: PART, finish: 'length' }, { ok: false, error: 'NO_KEY' }, { ok: false, error: 'NO_KEY' }, { ok: false, error: 'NO_KEY' }, { ok: true, text: REST, finish: 'stop' }];
  G.setJSON('dq_quota', {}); r = await G.LLM.chat([{ role: 'user', content: 'x' }], { maxTokens: G.DM.MAX_TOKENS, lite: () => [{ role: 'user', content: 'lite' }] });
  const bk3 = calls.filter(c => c.cfg.preset === 'backup'); ok(r.ok && bk3.length === 2 && /твоё лицо/.test(r.text), 'backup length -> continued on the backup');
  ok(bk3[1] && bk3[1].body.messages.some(m => m.role === 'assistant' && m.content === PART), 'backup continuation keeps the cut text (lite prompt)');
  G.LLM._once = once0;

  // ---- 6. a whole DM turn through the mock: the cut reply reaches the log whole
  G.setJSON('dq_llm', { preset: 'builtin' });
  const st = G.DM.newState(mk(), 5); let k = 0;
  G.LLM.mock = (m) => (k++ === 0 ? { text: PART, finish: 'length' } : { text: REST, finish: 'stop' });
  const hooks = { llm: (m, o, onD) => G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })), onStream: () => {} };
  await G.DM.player(st, 'Иду к колодцу', hooks);
  const last = st.log.filter(e => e.t === 'dm').pop();
  ok(k === 2 && last && /чётки из костей/.test(last.s) && /твоё лицо\.$/.test(last.s), 'DM turn: cut reply continued, closing dialogue on screen: ' + JSON.stringify(last && last.s.slice(-60)));
  G.LLM.mock = () => 'Грета кивает. Ворота скрипят.'; k = 0;
  r = await G.LLM.chat([{ role: 'user', content: 'x' }], {}); ok(r.ok && r.text === 'Грета кивает. Ворота скрипят.' && !r.cont, 'plain mock replies untouched');
  G.LLM.mock = null;

  // ---- 7. explicit scenes: a reply cut by the limit is trimmed to a whole sentence
  ok(G.LLM.EXPLICIT.maxTokens >= 3000, 'explicit budget raised: ' + G.LLM.EXPLICIT.maxTokens);
  ok(G.DM.MAX_TOKENS === 4096, 'DM turn budget 4096');

  console.log(bad ? 'V062B FAILED ' + bad + '/' + n : 'V062B OK ' + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL crash', e && e.stack); process.exit(1); });
