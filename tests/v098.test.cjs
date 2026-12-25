// v0.9.8: intimate scenes are written in full, not cut to black.
// - With «Без цензуры 18+» on, the master's rules ask for a full scene with anatomy and the bodies' features, never a fade.
// - When the OpenRouter scene models cannot write it (no key, refusals, a failed check), the main master gets the same request.
// - The fade is the last resort when every model failed, and the player is told it is a failure.
// - A failed reply mid-scene keeps the scene going.
// - Both bodies (gender, race, build, race features) are in the scene request.
// - The hard limits are unchanged.
// Usage: node tests/v098.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const LONG = 'Она смеётся тебе в шею, тянет за ремень ближе, и её ладонь скользит ниже, к твоему бедру. '.repeat(6);
const mk = (race, g) => G.E.newChar({ name: 'Ярош', race: race || 'human', cls: 'fighter', bg: 'deserter', gender: g || 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, G.R.CLASSES.fighter.skillN) });
const st0 = (race, g) => { const st = G.DM.newState(mk(race, g), 7); st.turn = 10; st.bond.greta = 5; return st; };
const hk = { llm: async () => ({ ok: true, text: 'Грета закрывает дверь и тянет тебя к себе, и вы оба этого хотите.\n[INTIMATE id=greta]\n[ACTIONS Остаться | Уйти | Спросить]' }) };
const lastDm = st => (st.log.filter(l => l.t === 'dm').slice(-1)[0] || {}).s || '';
const GRETA = { k: 'intimate', id: 'greta', name: 'Капитан Грета Вдовья', age: 38 };
(async () => {
  G.setJSON('dq_unc', true); G.LLM.mock = null; G.LLM.mockExplicit = null; G.LLM.mockMaster = null;
  ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 8)); })(G.VERSION), 'version 0.9.8+: ' + G.VERSION);
  // ---------------------------------------------------------------- 1. the master's rules: a full scene, anatomy, the bodies, no fade
  const on = G.PR.TXT.on;
  ok(/анатомическими подробностями/.test(on.SCENE) && /не уходи в затемнение/.test(on.SCENE) && /рога и хвост тифлинга/.test(on.SCENE) && !/переходи к затемнению/.test(on.SCENE), 'ON: full scene, anatomy, bodies, no fade instruction');
  ok(/анатомическими подробностями/.test(on.LSCENE) && /без затемнения/.test(on.LSCENE), 'the backup prompt says the same');
  let sys = G.PR.expand(G.PR.SYSTEM);
  ok(/анатомическими подробностями/.test(sys) && !/— затемнение: ночь/.test(sys) && /ЖЁСТКИЕ ГРАНИЦЫ/.test(sys), 'the system prompt: anatomy, the tag is no longer called a fade, hard limits kept');
  G.setJSON('dq_unc', false); sys = G.PR.expand(G.PR.SYSTEM); ok(/ЗАТЕМНЕНИЕ/.test(sys) && !/анатомическими подробностями и прямой/.test(sys), 'toggle off: the fade stays the player\'s choice'); G.setJSON('dq_unc', true);
  ok(/\nТЕЛА:[^\n]*рога, хвост[^\n]*\nГРАНИЦЫ:[^\n]*несовершеннолетних/.test(G.EX.SYSTEM) && /\nТЕЛА:[^\n]*\nГРАНИЦЫ:[^\n]*несовершеннолетних/.test(G.SC.SYSTEM), 'scene prompts: bodies before the hard limits, limits unchanged');
  ok(/без эвфемизмов|Никаких эвфемизмов/.test(G.EX.SYSTEM) && /затемнений/.test(G.EX.SYSTEM), 'the one-shot scene prompt forbids euphemisms and fades');

  // ---------------------------------------------------------------- 2. both bodies in the scene request
  let st = st0('tiefling', 'm');
  let u = G.EX.build(st, GRETA, 'Грета закрывает дверь.')[1].content;
  ok(/ТЕЛО ГЕРОЯ: Герой — взрослый мужчина[^\n]*Особенности народа: рога, гибкий чуткий хвост/.test(u), 'the hero\'s body and a tiefling\'s features: ' + (u.match(/ТЕЛО ГЕРОЯ[^\n]*/) || [''])[0].slice(0, 160));
  ok(/ТЕЛО ПАРТНЁРА: взрослая женщина[^\n]*Описывай её тело прямо: грудь/.test(u) && !/одежда:/.test((u.match(/ТЕЛО ПАРТНЁРА[^\n]*/) || [''])[0]), 'the partner\'s body (no clothes in it): ' + (u.match(/ТЕЛО ПАРТНЁРА[^\n]*/) || [''])[0].slice(0, 200));
  ok(u.indexOf('ТЕЛО ГЕРОЯ') < u.indexOf('МЕСТО:') && u.indexOf('ПАРТНЁР: ') < u.indexOf('ТЕЛО ПАРТНЁРА'), 'bodies sit between the partner line and the place');
  st = st0('human', 'f'); st.minor = { 'Зарра': { age: 31, note: 'танцовщица-тифлинг с рогами' } };
  u = G.EX.build(st, { k: 'intimate', name: 'Зарра', age: 31 }, '')[1].content;
  ok(/ТЕЛО ГЕРОЯ: Героиня — взрослая женщина/.test(u) && /ТЕЛО ПАРТНЁРА: взрослая женщина \([^)]*\)[^\n]*Особенности народа: рога/.test(u), 'a partner met on the road: race from the description: ' + (u.match(/ТЕЛО ПАРТНЁРА[^\n]*/) || [''])[0].slice(0, 160));
  const sc = { e: GRETA, n: 0, turns: [], lead: '', recent: '' }; const cx = G.SC.ctx(st0('dragonborn', 'f'), sc);
  ok(/ТЕЛО ГЕРОЯ:[^\n]*чешуя/.test(cx) && /ТЕЛО ПАРТНЁРА: взрослая женщина/.test(cx) && cx.indexOf('ТЕЛО ПАРТНЁРА') < cx.indexOf('МЕСТО:'), 'the interactive scene sees both bodies too');
  ok(!/маленьк|миниатюр|крошечн/.test(Object.values(G.EX.RACE).join(' ')), 'race notes never stress smallness');

  // ---------------------------------------------------------------- 3. the main master writes when the scene models cannot
  G.LLM.mockExplicit = async () => ({ ok: false });
  let seen = null; G.LLM.mockMaster = async (m) => { seen = m; return LONG + ' Пишет основной мастер.'; };
  let r = await G.LLM.explicit(G.EX.build(st0(), GRETA, ''), Date.now() + 5000);
  ok(r.ok && r.master && /основной мастер/.test(r.text) && /^мастер: /.test(r.model), 'scene models fail -> the main master writes: ' + JSON.stringify({ ok: r.ok, model: r.model }));
  ok(seen && seen[0].role === 'system' && /ТЕЛА:/.test(seen[0].content) && /вне обычного хода игры: только проза сцены/.test(seen[seen.length - 1].content), 'the master gets the same scene request, told to write prose only');
  G.LLM.mockMaster = async () => 'Я не могу описать такую сцену. ' + LONG; r = await G.LLM.explicit([{ role: 'user', content: 'x' }], Date.now() + 5000);
  ok(!r.ok && /мастер: отказ модели/.test(r.why), 'a refusal from the master is not shown: ' + r.why);
  G.LLM.mockMaster = async () => LONG + ' Она выглядела как девочка.'; r = await G.LLM.explicit([{ role: 'user', content: 'x' }], Date.now() + 5000);
  ok(!r.ok && /юности/.test(r.why), 'the master\'s text passes the same hard-limit check');
  G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' Модель сцены.', model: 'stub' }); let mc = 0; G.LLM.mockMaster = async () => { mc++; return LONG; };
  r = await G.LLM.explicit([{ role: 'user', content: 'x' }], Date.now() + 5000); ok(r.ok && r.model === 'stub' && mc === 0, 'scene models answer -> the master is not asked');

  // ---------------------------------------------------------------- 4. through a real turn
  G.LLM.mockExplicit = async () => ({ ok: false }); G.LLM.mockMaster = async () => LONG + ' Начало сцены от мастера.';
  st = st0(); await G.DM.player(st, 'иду к Грете', hk);
  ok(st.scene && /Начало сцены от мастера/.test(st.scene.opening) && /^мастер/.test(st.scene.model) && !st.log.some(l => l.s === G.EX.FADE), 'no scene model: the night opens as a scene written by the main master, no fade');
  G.LLM.mockMaster = async () => LONG + ' Ответ партнёра от мастера.'; await G.DM.player(st, 'целую её', hk);
  ok(st.scene && st.scene.n === 1 && /Ответ партнёра от мастера/.test(lastDm(st)), 'scene turns go on through the main master');
  await G.DM.player(st, '/завершить', hk); ok(!st.scene && st.bond.greta === 6, 'the night ends and counts once');
  // every model fails: the last-resort fade, and the player is told it is a failure
  G.LLM.mockMaster = async () => 'Я не могу продолжить.'; st = st0(); await G.DM.player(st, 'иду к Грете', hk);
  const note = st.log.filter(l => l.t === 'sys').slice(-1)[0] || {};
  ok(lastDm(st) === G.EX.FADE && /Сцену не написал ни один ИИ \(модели отказались\)/.test(note.s) && /сбой, а не правило игры/.test(note.s), 'all failed: fade + an honest line: ' + note.s);
  ok(st.bond.greta === 6, 'the night still counts');
  // a failed reply mid-scene: the scene waits, the next move is answered (by the master)
  G.LLM.mockMaster = async () => LONG; st = st0(); await G.DM.player(st, 'иду к Грете', hk);
  G.LLM.mockMaster = async () => null; await G.DM.player(st, 'обнимаю её', hk);
  ok(st.scene && st.scene.n === 0 && /Сцена не прервана: напиши ход ещё раз/.test(st.log.slice(-1)[0].s), 'mid-scene failure: the scene is not cut: ' + st.log.slice(-1)[0].s);
  G.LLM.mockMaster = async () => LONG + ' Снова здесь.'; await G.DM.player(st, 'обнимаю её', hk); ok(st.scene && st.scene.n === 1 && /Снова здесь/.test(lastDm(st)), 'the move written again is answered');

  // ---------------------------------------------------------------- 5. hard limits unchanged
  ok(!G.EX.eligible(st0(), { k: 'intimate', name: 'Тиша', age: 17 }) && !G.EX.eligible(st0(), { k: 'intimate', id: 'tisha', name: 'Тиша', age: 11 }), 'no minors');
  st = st0(); st.lastInput = 'покорись, если хочешь жить'; ok(!G.EX.eligible(st, GRETA), 'no coercion');
  st = st0(); G.LLM.mockMaster = async () => LONG; await G.DM.player(st, 'иду к Грете', hk); await G.DM.player(st, 'покорись мне, или пожалеешь', hk);
  ok(!st.scene && st.bond.greta === 3, 'coercion mid-scene ends it (bond −2)');
  G.setJSON('dq_unc', false); mc = 0; G.LLM.mockMaster = async () => { mc++; return LONG; }; st = st0(); await G.DM.player(st, 'иду к Грете', hk);
  ok(!st.scene && mc === 0 && /Грета закрывает дверь/.test(lastDm(st)) && !st.log.some(l => /Сцену не написал/.test(l.s || '')), 'toggle off: no scene, no explicit request, the master\'s own restrained text'); G.setJSON('dq_unc', true);
  G.LLM.mockExplicit = null; G.LLM.mockMaster = null;

  // ---------------------------------------------------------------- 6. the app's path: no OpenRouter key, the main master answers through the bridge
  const calls = [];
  window.DQNative = {
    hasKey(p) { return p === 'builtin' || p === 'backup'; }, setKey() {}, clearKey() {}, isOnline: () => true, cancel() {},
    chat(id, cfgJson, body) { const cfg = JSON.parse(cfgJson), b = JSON.parse(body); calls.push({ preset: cfg.preset, model: b.model });
      setTimeout(() => { if (cfg.preset === 'orbuiltin') return window.DQ_llm(id, 'error', 'NO_KEY'); window.DQ_llm(id, 'delta', LONG + ' Сцену пишет мастер по мосту.'); window.DQ_llm(id, 'done', 'stop'); }, 1); }
  };
  ok(G.LLM.orKeyState() === 'none', 'bridge: no OpenRouter key');
  r = await G.LLM.explicit(G.EX.build(st0(), GRETA, ''), Date.now() + 20000);
  ok(r.ok && r.master && /по мосту/.test(r.text) && calls.every(c => c.preset !== 'orbuiltin') && calls.length >= 1, 'bridge: no key -> the main master writes the scene: ' + JSON.stringify({ ok: r.ok, why: r.why, calls }));
  ok(G.LLM.orNoKey === false, 'no «add a key» nag when the master wrote it');
  st = st0(); await G.DM.player(st, 'иду к Грете', hk);
  ok(st.scene && /по мосту/.test(st.scene.opening) && !st.log.some(l => /ключ OpenRouter|Сцену не написал/.test(l.s || '')), 'bridge: the night opens as a full scene, no hint, no fade');
  delete window.DQNative;
  console.log(bad ? 'V098 FAILED ' + bad + '/' + n : 'V098 OK ' + n);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL threw', e && e.stack); process.exit(1); });
