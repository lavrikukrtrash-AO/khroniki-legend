// v0.6.3.1: explicit scenes with the player's own OpenRouter key (no built-in key in the APK). A fake native bridge mirrors MainActivity:
// preset "orbuiltin" uses the saved "openrouter" key first, else the built-in one, and answers NO_KEY when there is neither.
// Usage: node tests/v0631.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const S = { embOr: '', prefs: {} }, calls = [];
let reply = () => ({ ok: true, text: 'x' });
window.DQNative = {
  hasKey(p) { if (p === 'builtin' || p === 'backup') return true; if (p === 'orbuiltin') return !!(S.prefs.openrouter || S.embOr); return !!S.prefs[p]; },
  setKey(p, k) { S.prefs[p] = k; }, clearKey(p) { delete S.prefs[p]; }, isOnline: () => true, cancel() {},
  chat(id, cfgJson, body) {
    const cfg = JSON.parse(cfgJson), b = JSON.parse(body), key = cfg.preset === 'orbuiltin' ? (S.prefs.openrouter || S.embOr) : S.prefs[cfg.preset];
    calls.push({ preset: cfg.preset, key, model: b.model });
    setTimeout(() => { if (!key) return window.DQ_llm(id, 'error', 'NO_KEY'); const r = reply(cfg, b); if (r.ok) { window.DQ_llm(id, 'delta', r.text); window.DQ_llm(id, 'done', 'stop'); } else window.DQ_llm(id, 'error', r.err); }, 1);
  }
};
const OWN = 'sk-or-v1-' + 'f'.repeat(40), BUILT = 'sk-or-v1-' + 'b'.repeat(40);
const LONG = 'Она смеётся тебе в шею, тянет за ремень ближе, и её ладонь скользит ниже, к твоему бедру. '.repeat(6);
G.setSeed(5);
const mk = () => G.E.newChar({ name: 'Тест', race: 'human', cls: 'rogue', bg: 'deserter', gender: 'm', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, G.R.CLASSES.rogue.skillN) });
const st0 = () => { const st = G.DM.newState(mk(), 1); st.turn = 9; st.lastInput = 'иду к Грете'; st.bond = st.bond || {}; st.bond.greta = 5; return st; };
const hk = { llm: async () => ({ ok: true, text: 'Грета закрывает дверь и тянет тебя к себе, и вы оба этого хотите.\n[INTIMATE id=greta]\n[ACTIONS Остаться | Уйти | Спросить]' }) };
const hint = st => st.log.filter(l => l.t === 'sys' && /ключ OpenRouter/.test(l.s));
const lastDm = st => (st.log.filter(l => l.t === 'dm').slice(-1)[0] || {}).s;
(async () => {
  G.setJSON('dq_unc', true); G.LLM.mock = null; G.LLM.mockExplicit = null;

  // 1. no key anywhere (the APKs built without OPENROUTER_API_KEY): the chain is skipped, not tried five times
  ok(G.LLM.orKeyState() === 'none', 'no key: state none');
  calls.length = 0; let r = await G.LLM.explicit([{ role: 'user', content: 'x' }], Date.now() + 5000);
  ok(!r.ok && /NO_KEY/.test(r.why) && calls.filter(c => c.preset === 'orbuiltin').length === 0 && G.LLM.orNoKey === true, 'no key: no OpenRouter requests (v0.9.8: the main master is asked instead), flagged: ' + JSON.stringify(r) + ' calls ' + JSON.stringify(calls.map(c => c.preset)));
  G.LLM.orNoKey = false;

  // 2. through the real turn: the night is applied, the fade is shown, and the player is told why (once per turn)
  let st = st0(); await G.DM.player(st, 'иду к Грете', hk);
  ok(lastDm(st) === G.EX.FADE, 'no key and the main master fails too: the last-resort fade');
  ok(hint(st).length === 1, 'no key: one line explains the missing OpenRouter key: ' + JSON.stringify(st.log.slice(-3)));
  ok(st.bond.greta >= 5, 'the night itself still counts');
  ok(G.LLM.orNoKey === false, 'flag cleared after the turn');
  G.LLM.orNoKey = true; G.LLM.orHint(st); ok(hint(st).length === 1, 'no duplicate line in the same turn');

  // 3. the player's own key (saved as the OpenRouter preset key) drives the scene; the main master preset is untouched
  const cfg0 = G.LLM.cfg().preset;
  G.LLM.setKey('openrouter', OWN);
  ok(G.LLM.orKeyState() === 'own' && G.LLM.cfg().preset === cfg0, 'own key saved, main master unchanged (' + cfg0 + ')');
  reply = (cfg, b) => ({ ok: true, text: LONG + ' Модель ' + b.model + '.' });
  st = st0(); calls.length = 0; await G.DM.player(st, 'иду к Грете', hk);
  const orc = calls.filter(c => c.preset === 'orbuiltin');
  ok(orc.length >= 1 && orc.every(c => c.key === OWN), 'scene requests go to the OpenRouter preset with the own key: ' + JSON.stringify(orc.map(c => c.model)));
  ok(lastDm(st) !== G.EX.FADE && /Модель deepseek/.test(st.scene ? st.scene.opening : lastDm(st)), 'the scene is written, not dimmed: ' + String(st.scene ? st.scene.opening : lastDm(st)).slice(-60));
  ok(hint(st).length === 0, 'no hint when a key exists');

  // 4. built-in key only (a build with OPENROUTER_API_KEY): still works; with both, the player's key wins
  G.LLM.clearKey('openrouter'); S.embOr = BUILT; ok(G.LLM.orKeyState() === 'builtin', 'built-in only: state builtin');
  calls.length = 0; r = await G.LLM.explicit([{ role: 'user', content: 'x' }], Date.now() + 5000); ok(r.ok && calls[0].key === BUILT, 'built-in key used');
  G.LLM.setKey('openrouter', OWN); calls.length = 0; r = await G.LLM.explicit([{ role: 'user', content: 'x' }], Date.now() + 5000); ok(r.ok && calls[0].key === OWN && G.LLM.orKeyState() === 'own', 'own key preferred over the built-in one');
  S.embOr = '';

  // 5. key format: only OpenRouter keys are accepted for openrouter.ai
  ok(G.LLM.OR_KEY_RE.test(OWN) && !G.LLM.OR_KEY_RE.test('AIza' + 'x'.repeat(35)) && !G.LLM.OR_KEY_RE.test('sk-proj-' + 'x'.repeat(40)) && !G.LLM.OR_KEY_RE.test('sk-or-short'), 'key format check');

  // 6. the check button: a paid model answers / balance empty -> the free one / bad key stops at once
  reply = () => ({ ok: true, text: 'Готов.' }); calls.length = 0; let p = await G.LLM.explicitProbe();
  ok(p.ok && p.model === G.LLM.EXPLICIT.models[0] && !p.free && calls.length === 1, 'probe: first model answers: ' + JSON.stringify(p));
  reply = (cfg, b) => /:free$/.test(b.model) ? { ok: true, text: 'Готов.' } : { ok: false, err: 'HTTP 402 insufficient credits' }; calls.length = 0; p = await G.LLM.explicitProbe();
  ok(p.ok && p.free && calls.length === G.LLM.EXPLICIT.models.length, 'probe: empty balance -> the free model: ' + JSON.stringify(p));
  reply = () => ({ ok: false, err: 'HTTP 401 invalid key' }); calls.length = 0; p = await G.LLM.explicitProbe();
  ok(!p.ok && /401/.test(p.error) && calls.length === 1, 'probe: rejected key stops after one request: ' + JSON.stringify(p));
  G.LLM.clearKey('openrouter'); p = await G.LLM.explicitProbe(); ok(!p.ok && p.error === 'NO_KEY', 'probe without a key');

  // 7. hard limits stay: toggle off never routes, a minor never routes, coercion never routes (with a key)
  G.LLM.setKey('openrouter', OWN); reply = () => ({ ok: true, text: LONG });
  G.setJSON('dq_unc', false); st = st0(); calls.length = 0; await G.DM.player(st, 'иду к Грете', hk); ok(calls.filter(c => c.preset === 'orbuiltin').length === 0, 'toggle off: no scene request'); G.setJSON('dq_unc', true);
  ok(!G.EX.eligible(st0(), { k: 'intimate', id: 'tisha', name: 'Тиша', age: 11 }), 'minor never routed');
  st = st0(); st.lastInput = 'покорись, если хочешь жить'; ok(!G.EX.eligible(st, { k: 'intimate', id: 'greta', name: 'Капитан Грета Вдовья', age: 38 }), 'coercion never routed');

  console.log((bad ? 'FAILED ' : 'V0631 OK ') + n + (bad ? ' checks, ' + bad + ' failed' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL threw', e && e.stack); process.exit(1); });
