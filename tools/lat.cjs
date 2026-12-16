const shim = require('../tests/native_shim.cjs'); const G = require('../tests/core_bundle.cjs'); shim.install();
G.setSeed(5); const pc = G.E.newChar({ name: 'Ирина', race: 'human', cls: 'rogue', bg: Object.keys(G.R.BACKGROUNDS)[0], base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 4) });
const st = G.DM.newState(pc, 5); st.history.push({ role: 'user', content: 'Игрок: пытаюсь уговорить капитана Грету пропустить меня за лекарский знак' });
const msgs = G.PR.build(st);
(async () => {
  for (const extra of process.argv.slice(2).map(s => JSON.parse(s))) {
    const t0 = Date.now(); let first = 0;
    const r = await G.LLM._once({ preset: 'builtin', base: G.LLM.BUILTIN.base, model: extra.model || 'gemini-4-hydrogen', timeout: 90000 }, Object.assign({ model: 'gemini-4-hydrogen', messages: msgs, stream: true, max_tokens: 6000, temperature: 0.9 }, extra), { onDelta: () => { if (!first) first = Date.now() - t0; } });
    const last = shim.stats[shim.stats.length - 1];
    console.log(JSON.stringify(extra), 'ok=' + r.ok, 'first=' + first + 'ms', 'total=' + (Date.now() - t0) + 'ms', 'chars=' + (r.text || '').length, 'tags=' + ((r.text || '').match(/\[[A-Z\/]+/g) || []).length, 'usage=' + JSON.stringify(last.usage || null), r.ok ? '' : String(r.error).slice(0, 120));
  }
})();
