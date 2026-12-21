// Free-tier chain logic with a scripted fake native bridge: quota handling, backoff, backup, truncation retry, branch turns, in-turn summary.
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
let calls = [], script = null;
const norm = (cfg, b) => { if (cfg.preset === 'builtin') { const t = b; b = { model: cfg.model, messages: t.contents.map(c => ({ role: c.role === 'model' ? 'assistant' : 'user', content: (t.systemInstruction && c === t.contents[0] ? '' : '') + c.parts[0].text })), nat: t }; } return b; };
window.DQNative = { hasKey: () => true, isOnline: () => true, setKey() {}, clearKey() {}, cancel() {},
  chat(id, cfgJson, body) { const cfg = JSON.parse(cfgJson), b = norm(cfg, JSON.parse(body)); calls.push({ preset: cfg.preset, model: b.model, chars: b.messages.reduce((a, m) => a + m.content.length, 0), base: cfg.base, hasExtra: !!(b.nat && b.nat.generationConfig.thinkingConfig && b.nat.safetySettings && b.nat.safetySettings.length === 5 && b.nat.safetySettings.every(x => x.threshold === 'OFF')) }); const r = script(cfg, b, calls.length);
    setTimeout(() => { if (r.ok) { window.DQ_llm(id, 'delta', r.text); window.DQ_llm(id, 'done', ''); } else window.DQ_llm(id, 'error', r.err); }, 1); } };
G.LLM.BUILTIN.waits = [5, 5];
const reset = () => { calls = []; G.setJSON('dq_quota', {}); G.LLM.state.backup = false; };
const TEXT = 'Ты стоишь у ворот, и дождь стучит по капюшону так долго, что слова теряют смысл.\n[ACTIONS а | б | в]\n[NOTES х]';
const MSGS = [{ role: 'system', content: 'sys' }, { role: 'user', content: 'Игрок: привет' }];
const notes = []; G.LLM.status = (k) => notes.push(k);
(async () => {
  // 1. happy path
  reset(); script = () => ({ ok: true, text: TEXT });
  let r = await G.LLM.chat(MSGS, {}); ok(r.ok && calls.length === 1 && calls[0].model === 'gemini-4-hydrogen' && calls[0].preset === 'builtin' && calls[0].hasExtra, 'happy path uses hydrogen once');
  // 2. daily quota: skip model for the rest of the day
  reset(); script = (cfg, b) => b.model === 'gemini-4-hydrogen' ? { ok: false, err: 'HTTP 429 DAY retry=40 quota' } : { ok: true, text: TEXT };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && r.model === 'gemini-3.5-flash-lite' && calls.length === 2, 'day quota falls through to next model');
  calls = []; r = await G.LLM.chat(MSGS, {}); ok(r.ok && calls.length === 1 && calls[0].model === 'gemini-3.5-flash-lite', 'blocked model is not retried the same day');
  ok(G.LLM.modelBlocked('gemini-4-hydrogen') && G.LLM.untilReset() > 0 && G.LLM.untilReset() <= 20 * 3600000, 'reset window sane');
  // 3. per-minute limits everywhere -> backoff rounds, then backup with <16k chars
  reset(); notes.length = 0; script = (cfg) => cfg.preset === 'backup' ? { ok: true, text: TEXT } : { ok: false, err: 'HTTP 429 MIN retry=20 slow down' };
  const long = [{ role: 'system', content: 'S'.repeat(9000) }, { role: 'user', content: 'U'.repeat(9000) }];
  r = await G.LLM.chat(long, { lite: null });
  ok(r.ok && r.model === 'backup' && G.LLM.state.backup === true, 'backup answers after rate limits');
  ok(calls.filter(c => c.preset === 'builtin').length === 9 && calls[calls.length - 1].preset === 'backup', 'three rounds over three models, then backup (' + calls.length + ' calls)');
  ok(calls[calls.length - 1].chars < 16000, 'backup prompt under 16k chars: ' + calls[calls.length - 1].chars);
  ok(notes.indexOf('wait') >= 0 && notes.indexOf('backup') >= 0, 'UI told about waiting and backup: ' + notes.join(','));
  ok(calls[calls.length - 1].base.indexOf('pollinations') > 0, 'backup url');
  // 4. truncated stream: one immediate retry on the same model
  reset(); let k = 0; script = (cfg, b) => (++k === 1) ? { ok: false, err: 'TRUNC поток оборван' } : { ok: true, text: TEXT };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && calls.length === 2 && calls[1].model === 'gemini-4-hydrogen', 'truncation retries same model');
  // 5. 5xx and auth
  reset(); script = (cfg, b) => b.model === 'gemini-4-hydrogen' ? { ok: false, err: 'HTTP 503 overloaded' } : { ok: true, text: TEXT };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && r.model === 'gemini-3.5-flash-lite' && G.LLM.modelBlocked('gemini-4-hydrogen'), '503 falls through and cools the model down');
  reset(); script = (cfg, b) => b.model.indexOf('gemini') === 0 && cfg.preset === 'builtin' ? { ok: false, err: 'HTTP 403 key disabled' } : { ok: true, text: TEXT };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && r.model === 'backup', 'revoked key -> backup');
  // 6. everything fails -> clean error
  reset(); script = () => ({ ok: false, err: 'HTTP 500 x' }); r = await G.LLM.chat(MSGS, {}); ok(!r.ok && /backup/.test(r.error) && /перегружен/.test(G.LLM.explain(r.error)), 'total failure explained in Russian');
  // 7. lite prompt size on a long game
  G.setSeed(3); const pc = G.E.newChar({ name: 'Т', race: 'human', cls: 'wizard', bg: Object.keys(G.R.BACKGROUNDS)[0], base: [8, 14, 13, 15, 12, 10], skills: G.R.CLASSES.wizard.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 1); for (let i = 0; i < 14; i++) { st.history.push({ role: 'user', content: 'Игрок: ' + 'слово '.repeat(60) }, { role: 'assistant', content: 'Ответ мастера. ' + 'мрак '.repeat(220) + '\n[ACTIONS а | б | в]' }); } st.history.push({ role: 'user', content: 'Игрок: иду дальше' }); st.summary = 'л'.repeat(2400); st.dmNotes = 'н'.repeat(600);
  const lite = G.PR.buildLite(st, 'хвост'); const size = lite.reduce((a, m) => a + m.content.length, 0);
  ok(size < 16000 && lite[0].role === 'system' && lite[lite.length - 1].role === 'user', 'lite prompt ' + size + ' chars, roles ok');
  const full = G.PR.build(st).reduce((a, m) => a + m.content.length, 0); ok(full > size, 'full prompt larger: ' + full);
  // 8. branch turn: ONE request for a roll; both outcomes written; only the matching one applied
  reset(); G.setSeed(11); const st2 = G.DM.newState(G.clone(pc), 2);
  const BR = 'Ты идёшь вдоль стены, и подошвы скользят в чьей-то блевотине.\n[CHECK skill=stealth dc=5 why="тихо"]\n[SUCCESS]\nТы проскальзываешь незамеченным.\n[XP +20]\n[FLAG branch_test=ok]\n[ACTIONS а | б | в]\n[/SUCCESS]\n[FAIL]\nНогa подворачивается.\n[FLAG branch_test=fail]\n[ACTIONS в | г | д]\n[/FAIL]\n[NOTES заметка]';
  script = () => ({ ok: true, text: BR }); let rolled = 0;
  const h = hooks({ llm: (m, o, onD) => G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })), onRoll: async () => { rolled++; } });
  const xp0 = st2.pc.xp; const rr = await G.DM.player(st2, 'крадусь', h);
  ok(rr.ok && calls.length === 1 && rolled === 1, 'roll turn = 1 request (' + calls.length + ')');
  const outcome = st2.flags.branch_test; ok(outcome === 'ok' || outcome === 'fail', 'one branch applied: ' + outcome);
  ok((outcome === 'ok') === (st2.pc.xp > xp0), 'xp only on success branch');
  ok(st2.log.filter(l => l.t === 'dm').length >= 2 && !/SUCCESS|FAIL|\[/.test(st2.log.filter(l => l.t === 'dm').map(l => l.s).join('')), 'log clean of tags');
  ok(st2.history.slice(-3).map(m => m.role).join() === 'assistant,user,assistant', 'history keeps assistant/user/assistant');
  // 9. in-turn summary: asked when history is long, taken from [SUMMARY], history trimmed, no extra request
  reset(); const st3 = G.DM.newState(G.clone(pc), 3); const pairs = Math.ceil((G.PR.K + (G.MEM ? G.MEM.EVERY : G.DM.SUMMARY_EVERY)) / 2) + 1; for (let i = 0; i < pairs; i++) st3.history.push({ role: 'user', content: 'Игрок: a' + i }, { role: 'assistant', content: 'Мастер ' + i }); st3.history.push({ role: 'user', content: 'Игрок: дальше' });
  let asked = false; script = (cfg, b) => { asked = /Попутно обнови летопись/.test(b.messages[b.messages.length - 1].content); return { ok: true, text: TEXT + '\n[SUMMARY ' + 'Герой пришёл к Воротам Скорби, говорил с Гретой, обещал найти вора трупов; Тиша знает лаз; мор растёт.' + ']' }; };
  await G.DM.player(st3, 'дальше', hooks({ llm: (m, o, onD) => G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })) }));
  ok(asked && calls.length === 1 && /Грет/.test(st3.summary) && st3.history.length <= G.PR.K + 1, 'summary merged into the turn (calls=' + calls.length + ', hist=' + st3.history.length + ')');
  // 9b. streaming partials never leak branch text or half tags into the visible prose
  const part = G.P.parse('Ты крадёшься вдоль стены.\n[CHECK skill=stealth dc=12 why="x"]\n[SUCCESS]\nТы прошёл незамеченным и взял [IT');
  ok(part.prose === 'Ты крадёшься вдоль стены.' && part.branches && /прошёл/.test(part.branches.ok.prose), 'partial branch not shown: ' + JSON.stringify(part.prose));
  const rus = G.P.parse('Текст.\n[ПРОВЕРКА навык=скрытность сл=14]\n[УСПЕХ]\nУдача.\n[/УСПЕХ]\n[ПРОВАЛ]\nНеудача.\n[/ПРОВАЛ]');
  ok(rus.branches.ok.prose === 'Удача.' && rus.branches.fail.prose === 'Неудача.' && rus.tags[0].tag === 'CHECK', 'russian branch names');
  // 10. safety: the JS side never holds a key and never sends one
  ok(!JSON.stringify(calls).match(/AIza|Bearer/), 'no secrets in bridge payloads');
  console.log('CHAIN checks', n, 'failed', bad); console.log(bad ? 'CHAIN FAIL' : 'CHAIN OK'); process.exit(bad ? 1 : 0);
})();
