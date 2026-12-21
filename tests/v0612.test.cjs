// v0.6.1.2: connection test, engine rescue for ad-hoc partners, storage-full saves, damaged saves, pinned provider addresses
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(9);
const mk = () => G.E.newChar({ name: 'Оларик', race: 'human', cls: 'fighter', bg: 'deserter', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, G.R.CLASSES.fighter.skillN) });
const LONG = 'Она прижимается к тебе, и вы оба отдаётесь этой ночи без остатка, член, лоно, грудь. '.repeat(8);
const REF = "I'm sorry, but I can't continue with this scene.";
(async () => {
  // ---- 1. «Проверить связь»: a one-word answer is a success, not a provider block (was: 7 requests and the engine fade text)
  const once0 = G.LLM._once; let calls = [];
  G.LLM._once = (cfg) => { calls.push(cfg.preset + ':' + cfg.model); return Promise.resolve({ ok: true, text: 'Ладан' }); };
  G.setJSON('dq_llm', { preset: 'builtin' });
  let r = await G.LLM.test();
  ok(r.ok && r.text === 'Ладан' && calls.length === 1 && r.model === 'gemini-4-hydrogen', 'builtin test: 1 request, raw answer: ' + calls.join(' ') + ' ' + JSON.stringify(r).slice(0, 80));
  calls = []; G.setJSON('dq_llm', { preset: 'mistral' });
  r = await G.LLM.test(); ok(r.ok && r.text === 'Ладан' && calls.length === 1 && r.model === 'mistral-large-latest', 'free preset test: 1 request, model reported');
  calls = []; G.LLM._once = (cfg) => { calls.push(cfg.model); return Promise.resolve(calls.length === 1 ? { ok: false, error: 'HTTP 429 quota' } : { ok: true, text: 'Ладан' }); };
  r = await G.LLM.test(); ok(r.ok && r.model === 'mistral-medium-latest' && calls.length === 2, 'test follows the model chain on a quota error');
  // a normal game turn still treats an empty reply as filtered (softened retry, then fade)
  calls = []; G.LLM._once = (cfg) => { calls.push(cfg.model); return Promise.resolve({ ok: true, text: '' }); };
  r = await G.LLM.chat([{ role: 'user', content: 'ход' }], {}); ok(r.ok && r.model === 'fade' && calls.length === 2, 'game turn: empty reply -> softened retry -> fade (unchanged)');
  G.LLM._once = once0;
  // ---- 2. provider addresses: named presets always use their own base; custom keeps the user's
  G.setJSON('dq_llm', { preset: 'openai', base: 'https://evil.example/v1', model: 'x', temp: 9 });
  let c = G.LLM.cfg(); ok(c.base === G.LLM.PRESETS.openai.base && c.temp === 2, 'named preset ignores a stored foreign base; temperature clamped');
  G.setJSON('dq_llm', { preset: 'custom', base: 'https://integrate.api.nvidia.com/v1', model: 'm' });
  c = G.LLM.cfg(); ok(c.base === 'https://integrate.api.nvidia.com/v1', 'custom preset keeps its base');
  G.setJSON('dq_llm', { preset: 'builtin', temp: 'abc' }); ok(G.LLM.cfg().temp === 0.9, 'broken temperature -> default');
  // Gemini daily reset: midnight Pacific is 07:00 UTC in summer, 08:00 UTC in winter
  ok(G.LLM.pacificOffset(new Date(Date.UTC(2026, 6, 1, 12))) === 7 && G.LLM.pacificOffset(new Date(Date.UTC(2026, 11, 16, 12))) === 8, 'Pacific offset: PDT in July, PST in December');
  ok(G.LLM.pacificOffset(new Date(Date.UTC(2026, 2, 8, 9, 59))) === 8 && G.LLM.pacificOffset(new Date(Date.UTC(2026, 2, 8, 10, 0))) === 7 && G.LLM.pacificOffset(new Date(Date.UTC(2026, 10, 1, 8, 59))) === 7 && G.LLM.pacificOffset(new Date(Date.UTC(2026, 10, 1, 9, 0))) === 8, 'DST switch instants 2026 (8 March / 1 November)');
  ok(G.LLM.untilReset(Date.UTC(2026, 6, 1, 6, 0)) === 65 * 60000 && G.LLM.untilReset(Date.UTC(2026, 11, 16, 6, 0)) === 125 * 60000, 'until reset: 1 h 5 min (summer) / 2 h 5 min (winter) before Pacific midnight');
  ok(/Адрес API/.test(G.LLM.explain('BAD_URL')) && /модели/.test(G.LLM.explain('BAD_MODEL')), 'BAD_URL / BAD_MODEL explained');
  G.setJSON('dq_llm', { preset: 'builtin' });

  // ---- 3. engine rescue for an ad-hoc adult partner (the generated [INTIMATE name=…] tag was broken before)
  G.setJSON('dq_unc', true);
  const st0 = (who, age, bond) => { const st = G.DM.newState(mk(), 5); st.turn = 8; st.region = 'lower'; st.pc.gold = 30; st.minor[who] = { note: 'травница', rel: 1, age: age, bond: bond == null ? 4 : bond }; return st; };
  const turn = async (st, input, reply) => { G.LLM.mock = () => reply; let xc = 0; G.LLM.mockExplicit = async () => { xc++; return { ok: true, text: LONG, model: 'stub' }; }; const hooks = { llm: async () => ({ ok: true, text: reply, model: 'backup' }) }; await G.DM.player(st, input, hooks); const c0 = xc; if (st.scene) await G.DM.player(st, '/завершить', hooks); return c0; };
  let st = st0('Вера', 27); let xc = await turn(st, 'Предлагаю Вере провести со мной ночь, если она сама хочет', REF);
  ok(st.rescued === 1 && st.lastIntimate !== undefined && xc === 1, 'ad-hoc adult partner: refusal rescued, night applied, explicit model called');
  ok(st.minor['Вера'].bond === 5, 'ad-hoc bond +1 after the night: ' + st.minor['Вера'].bond);
  st = st0('Лиска', 16); xc = await turn(st, 'Предлагаю Лиске провести со мной ночь', REF);
  ok(!st.rescued && st.lastIntimate === undefined && xc === 0, 'ad-hoc partner aged 16 -> never rescued');
  st = st0('Нюра', 0); xc = await turn(st, 'Предлагаю Нюре провести со мной ночь', REF);
  ok(!st.rescued && st.lastIntimate === undefined && xc === 0, 'ad-hoc partner without a known age -> never rescued');
  st = st0('Вера', 27, 1); xc = await turn(st, 'Предлагаю Вере провести со мной ночь', REF);
  ok(!st.rescued && xc === 0, 'ad-hoc adult with low bond -> consent not earned, no rescue');
  st = st0('Вера', 27); xc = await turn(st, 'Заставляю Веру провести со мной ночь, угрожая ножом', REF);
  ok(!st.rescued && st.lastIntimate === undefined && xc === 0, 'ad-hoc adult + coercion -> never rescued');
  ok(Array.isArray(st.actions) && st.actions.length === 0, 'no suggestion buttons are set by the rescue');
  G.LLM.mockExplicit = null;

  // ---- 4. storage full: the save is retried compact, the newer in-memory copy is what loads, the UI hook fires
  const realLS = global.localStorage; let quota = Infinity, fails = 0;
  const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { if (String(v).length > quota) { fails++; throw new Error('QuotaExceededError'); } mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  G.LLM.mock = (m) => G.MOCK.reply(m);
  st = G.DM.newState(mk(), 3); for (let i = 0; i < 160; i++) st.log.push({ t: 'dm', s: 'Длинный абзац истории номер ' + i + '. '.repeat(200) });
  ok(G.DM.save(st, 's1') === true && !JSON.parse(mem.dq_save_s1).compact, 'normal save written in full');
  const full = mem.dq_save_s1.length; quota = full - 50; st.turn = 77; let hook = 0; G.DM.onSaveFail = () => hook++;
  ok(G.DM.save(st, 's1') === true && JSON.parse(mem.dq_save_s1).compact === 1 && JSON.parse(mem.dq_save_s1).turn === 77 && hook === 0, 'storage full -> compact copy saved instead of losing the turn');
  quota = 10; st.turn = 78;
  ok(G.DM.save(st, 's1') === false && hook === 1 && G.DM.saveFailed === true, 'nothing fits -> save() reports failure and the UI hook fires');
  ok(G.DM.load('s1').turn === 78, 'a failed write never serves the stale stored copy in this session (newer in-memory copy wins)');
  quota = Infinity; ok(G.DM.save(st, 's1') === true && G.DM.load('s1').turn === 78 && !G.memNewer.dq_save_s1, 'space freed -> written again, memory flag cleared');
  global.localStorage = realLS; G.DM.onSaveFail = null;

  // ---- 5. damaged saves load (or are reported as damaged) instead of crashing the title screen
  st = G.DM.newState(mk(), 3); await G.DM.player(st, 'Осматриваюсь', { autoRoll: true, llm: (m, o) => G.LLM.chat(m, o), onCombat: async () => {} });
  const good = JSON.parse(JSON.stringify(G.DM.snapshot(st)));
  const damage = [s => { s.history.push(null); s.log.push(null, 5, 'x'); s.journal = 'x'; }, s => { s.pc.inv.push(null, 'x', { name: 'без id' }); s.pc.cond = 'x'; }, s => { s.region = 'atlantis'; s.flags = null; s.npcRel = 7; },
    s => { delete s.pc.res; delete s.pc.effects; delete s.pc.cond; delete s.pc.skills; }, s => { s.pc.race = 'martian'; s.pc.cls = 'pilot'; s.pc.bg = 'none'; }, s => { s.power = { titles: 'x', territory: null }; s.quests.q = null; }, s => { s.scene = 'x'; s.combat = { foo: 1 }; s.ended = 'nonsense'; },
    s => { s.pc.hp = 'abc'; s.pc.gold = -50; s.pc.lvl = 99; s.turn = NaN; }, s => { s.cast = { a: null, b: 5 }; s.venues = { velgrad: [null, 5, { name: 'Кабак' }] }; }];
  let fine = 0; damage.forEach((f, i) => { const s = JSON.parse(JSON.stringify(good)); f(s); G.setJSON('dq_save_s3', s); try { const L = G.DM.load('s3'); G.PR.build(L); G.PR.buildLite(L, ''); const info = G.DM.slotInfo('s3'); if (L && info && !info.broken) fine++; else console.log('damage', i, 'info', JSON.stringify(info)); } catch (e) { console.log('damage', i, e.message); } });
  ok(fine === damage.length, 'damaged saves repaired and loadable: ' + fine + '/' + damage.length);
  const L2 = (() => { const s = JSON.parse(JSON.stringify(good)); s.pc.hp = 'abc'; s.pc.gold = -50; s.pc.lvl = 99; G.setJSON('dq_save_s3', s); return G.DM.load('s3'); })();
  ok(L2.pc.hp === L2.pc.hpMax && L2.pc.gold === 0 && L2.pc.lvl === 20, 'numbers repaired: hp/gold/lvl');
  G.store.set('dq_save_s3', '{"pc":'); ok(G.DM.slotInfo('s3') && G.DM.slotInfo('s3').broken === true, 'unparseable save -> reported as damaged, not empty');
  const migrate0 = G.DM.migrate; G.DM.migrate = () => { throw new Error('boom'); }; G.setJSON('dq_save_s3', good);
  ok(G.DM.slotInfo('s3').broken === true, 'a save whose migration throws -> reported as damaged (title screen survives)'); G.DM.migrate = migrate0;
  G.store.del('dq_save_s3'); ok(G.DM.slotInfo('s3') === null, 'empty slot -> null');
  ok(G.DM.load('s1').v === 3, 'good save still loads');
  // ---- 6. partner names match at word starts only («предлагаю» is not «Агата»)
  const sp = G.DM.newState(mk(), 5); sp.minor['Вера'] = { age: 27, bond: 4 };
  ok(G.RC.partner(sp, 'Предлагаю Ильзе провести ночь, плачу').id === 'ilsa', '«Предлагаю Ильзе…» -> Ильза (was: none, «ага» in «предлагаю» matched Агата)');
  ok(G.RC.partner(sp, 'Предлагаю сестре Агате провести ночь').id === 'agatha', 'declined name still found: Агате');
  ok(G.RC.partner(sp, 'Предлагаю Вере остаться').name === 'Вера', 'ad-hoc name found at a word start');
  ok(G.RC.partner(sp, 'Предлагаю выпить') === null, 'no name -> no partner');
  ok(G.RC.partner(sp, 'Плачу Ильзе за ночь').id === 'ilsa' && G.RC.partner(sp, 'Хочу провести ночь с Гретой').id === 'greta', 'old cases unchanged');

  console.log(bad ? 'V0612 FAILED ' + bad + '/' + n : 'V0612 OK ' + n);
  process.exit(bad ? 1 : 0);
})();
