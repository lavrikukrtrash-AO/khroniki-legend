// v0.4: explicit-scene routing (OpenRouter) — eligibility gate, output check, fallbacks, toggle
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(5);
const mk = () => G.E.newChar({ name: 'Тест', race: 'human', cls: 'rogue', bg: 'deserter', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, G.R.CLASSES.rogue.skillN) });
const st0 = () => { const st = G.DM.newState(mk(), 1); st.turn = 9; st.lastInput = 'иду к Грете'; return st; };
const E = { k: 'intimate', id: 'greta', name: 'Капитан Грета Вдовья', age: 38, paid: 0 };
const LONG = 'Ты стоишь у двери, и дождь за стеной не смолкает. '.repeat(12);
(async () => {
  G.setJSON('dq_unc', true); G.LLM.mock = null;
  let st = st0();
  ok(G.EX.eligible(st, E), 'adult consensual night is eligible');
  G.setJSON('dq_unc', false); ok(!G.EX.eligible(st, E), 'toggle OFF -> never routed'); G.setJSON('dq_unc', true);
  ok(!G.EX.eligible(st, { k: 'intimate', id: 'tisha', name: 'Тиша', age: 11 }), 'minor never routed');
  ok(!G.EX.eligible(st, { k: 'intimate', id: '', name: 'Кто-то', age: 0 }), 'unknown age never routed');
  ok(G.EX.eligible(st, { k: 'intimate', id: '', name: 'Взрослая', age: 25 }), 'ad hoc adult routed');
  st.lastInput = 'покорись, если хочешь жить'; ok(!G.EX.eligible(st, E), 'coercion input never routed');
  st = st0(); st.lastFightTurn = st.turn; ok(!G.EX.eligible(st, E), 'right after a fight never routed');
  // output check
  ok(G.EX.check(LONG).length === 0, 'clean adult text passes: ' + G.EX.check(LONG));
  ok(G.EX.check(LONG + ' Она выглядела совсем как девочка.').some(x => /юности/.test(x)), 'minor-related wording rejected');
  ok(G.EX.check(LONG + ' Она сопротивлялась, но он не остановился.').some(x => /согласия/.test(x)), 'non-consent wording rejected');
  ok(G.EX.check(LONG + ' против её воли').length > 0, 'against her will rejected');
  ok(G.EX.check('коротко').length > 0, 'too short rejected');
  ok(G.EX.check(LONG + ' This is english text mixed in heavily with many words here and there and everywhere in the passage').some(x => /русский/.test(x)), 'non-russian rejected');
  ok(G.EX.clean(LONG + '\n[INTIMATE id=greta]\n[ACTIONS а | б]').indexOf('[') < 0, 'tags stripped from explicit output');
  ok(/Хотите/.test('Хотите') && !/Хотите/.test(G.EX.clean(LONG + '\nХотите, чтобы я продолжил?')), 'trailing offer removed');
  // routing outcomes with a stubbed explicit model
  st = st0(); G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' Продолжение сцены.', model: 'stub' });
  let r = await G.EX.scene(st, E, 'завязка'); ok(r.kind === 'explicit', 'good output used');
  G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' Она выглядела как подросток.', model: 'stub' });
  r = await G.EX.scene(st, E, 'завязка'); ok(r.kind === 'fade', 'bad output -> fade');
  G.LLM.mockExplicit = async () => ({ ok: false });
  r = await G.EX.scene(st, E, 'завязка'); ok(r.kind === 'fade', 'OpenRouter failure -> engine fade (v0.4.1: refusal/softened text is never shown when toggle ON)');
  G.LLM.mockExplicit = async () => { throw new Error('boom'); };
  let threw = false; try { r = await G.EX.scene(st, E, 'x'); } catch (e) { threw = true; } ok(threw, 'exception propagates to DM guard (DM wraps in try/catch)');
  // model chain: primary fails -> fallback
  G.LLM.mockExplicit = null;
  const seq = []; G.LLM.explicitOnce = async (m) => { seq.push(m); return m === G.LLM.EXPLICIT.models[0] ? { ok: false, error: 'HTTP 429' } : { ok: true, text: LONG }; };
  r = await G.LLM.explicit([]); ok(r.ok && r.model === G.LLM.EXPLICIT.models[1] && seq.length === 2, 'fallback to second model');
  G.LLM.explicitOnce = async () => ({ ok: false, error: 'HTTP 500' }); r = await G.LLM.explicit([]); ok(!r.ok, 'all fail -> not ok');
  ok(G.LLM.EXPLICIT.models.length >= 3 && G.LLM.EXPLICIT.models[G.LLM.EXPLICIT.models.length - 1] === 'nvidia/nemotron-3-ultra-550b-a55b:free', 'paid models first, free nemotron last');
  // full DM turn: Gemini reply with INTIMATE, engine validates, explicit model replaces narration
  G.LLM.mock = null;
  const hooks = { llm: async () => ({ ok: true, text: 'Грета закрывает дверь и тянет тебя к себе, и вы оба этого хотите.\n[INTIMATE id=greta]\n[ACTIONS Остаться | Уйти | Спросить]\n[NOTES х]' }), onUpdate() {}, onStream() {}, onRoll: async () => {}, onCombat: async () => {} };
  st = st0(); st.bond.greta = 5; G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' ОТКРОВЕННАЯ СЦЕНА.', model: 'stub' });
  await G.DM.player(st, 'иду к Грете', hooks); ok(st.scene && st.lastIntimate === undefined, 'v0.5: night opens scene mode, effect deferred'); await G.DM.player(st, '/завершить', hooks); ok(st.log[st.log.length - 1].s.includes('ОТКРОВЕННАЯ') && st.explicitUsed === 1 && st.lastIntimate !== undefined, 'DM turn shows explicit narration after engine validation');
  st = st0(); st.bond.greta = 0; G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' ОТКРОВЕННАЯ СЦЕНА.', model: 'stub' });
  await G.DM.player(st, 'иду к Грете', hooks); ok(!st.log.some(l => /ОТКРОВЕННАЯ/.test(l.s)) && !st.explicitUsed, 'engine-rejected INTIMATE (no consent earned) -> explicit model not used');
  st = st0(); st.bond.greta = 5; G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' Она выглядела как девочка.', model: 'stub' });
  await G.DM.player(st, 'иду к Грете', hooks); ok(st.log.filter(l => l.t === 'dm').slice(-1)[0].s === G.EX.FADE && st.explicitFaded === 1 && /Сцену не написал ни один ИИ/.test(st.log[st.log.length - 1].s), 'flagged output (every model) -> last-resort fade, and the player is told it is a failure');
  st = st0(); st.bond.greta = 5; G.LLM.mockExplicit = async () => { throw new Error('boom'); };
  await G.DM.player(st, 'иду к Грете', hooks); ok(st.log.filter(l => l.t === 'dm').slice(-1)[0].s === G.EX.FADE, 'exception -> engine fade (toggle ON), no error');
  G.setJSON('dq_unc', false); st = st0(); st.bond.greta = 5; let called = 0; G.LLM.mockExplicit = async () => { called++; return { ok: true, text: LONG + ' ОТКРОВЕННАЯ', model: 'stub' }; };
  await G.DM.player(st, 'иду к Грете', hooks); ok(called === 0, 'toggle OFF -> explicit model never called');
  console.log(bad ? 'EXPLICIT FAILED ' + bad + '/' + n : 'EXPLICIT OK ' + n); process.exit(bad ? 1 : 0);
})();
