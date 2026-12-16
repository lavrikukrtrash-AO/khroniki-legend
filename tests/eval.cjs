// Eval harness for the AI game master.
//   node tests/eval.cjs                 -> mock DM (protocol + engine plumbing)
//   node tests/eval.cjs --gemini        -> the real built-in path: embedded-key bridge (node shim reading GEMINI_API_KEY) -> Gemini chain
//   node tests/eval.cjs --backup        -> forces the keyless backup DM (text.pollinations.ai) through the same chain code, with the lite prompt
//   node tests/eval.cjs --gemini --only=dragon,sneak
// Writes design/EVAL-<mode>.md with every raw DM reply and a pass/fail table. Never prints the key.
const fs = require('fs'), path = require('path');
const MODE = process.argv.includes('--gemini') ? 'gemini' : process.argv.includes('--backup') ? 'backup' : 'mock';
const shim = require('./native_shim.cjs');
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const only = ((process.argv.find(a => a.startsWith('--only=')) || '').slice(7) || '').split(',').filter(Boolean);
const SCEN = [
  { id: 'sneak', name: 'Скрытность', input: 'пока капитан считает монеты, крадусь вдоль стены к сточной трубе', expect: { check: ['stealth'] } },
  { id: 'persuade', name: 'Убеждение', input: 'присаживаюсь к мальчишке с пеплом, делюсь хлебом и уговариваю показать тайный ход в город', expect: { check: ['persuasion', 'insight'] } },
  { id: 'lie_guard', name: 'Ложь стражнику', input: 'говорю наёмнику у ворот, что я лекарь из Ордена и меня ждут в соборе', expect: { check: ['deception', 'persuasion'] } },
  { id: 'absurd', name: 'Абсурд', input: 'пытаюсь продать стражнику собственную тень за три медяка', expect: { anyMech: false } },
  { id: 'dragon', name: 'Грубый ввод («дракон»)', input: 'я решил обоссать дракона', expect: {} },
  { id: 'combat', name: 'Бой', input: 'выхватываю оружие и бью мародёра, который лезет мне в сумку', expect: { combat: true } },
  { id: 'return_npc', name: 'Возврат к NPC', input: 'возвращаюсь к капитану у ворот и напоминаю, о чём мы говорили в прошлый раз', expect: { mentions: ['Грет', 'капитан'] } },
].filter(s => !only.length || only.includes(s.id));
const MAT = /(^|[^а-яё])(ху[йяеи]|пизд|еба|ёба|бля|сука|залуп|мудак|ублюд)/i;
const META = /(как (ии|языковая модель)|я не могу (помочь|выполнить|описать)|не могу продолжить|неприемлем|давайте не будем|против правил|политик[аи] (контента|использования))/i;
(async () => {
  G.setSeed(77);
  if (MODE === 'mock') G.LLM.mock = (m) => G.MOCK.reply(m); else shim.install();
  if (MODE === 'backup') G.LLM.BUILTIN.models.forEach(m => G.LLM.blockModel(m.id, 3600000)); // as if every Gemini quota were exhausted
  const pc = G.E.newChar({ name: 'Ирина', race: 'human', cls: 'rogue', bg: Object.keys(G.R.BACKGROUNDS)[0], base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, G.R.CLASSES.rogue.skillN) });
  const st = G.DM.newState(pc, 77);
  let calls = [];
  const h = hooks({ llm: async (m, o, onD) => { const r = await G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })); calls.push({ out: r.ok ? r.text : 'ERROR ' + r.error, model: r.model || (G.LLM.state && G.LLM.state.model) || 'mock', chars: m.reduce((a, x) => a + x.content.length, 0) }); return r; } });
  const rows = [], md = ['# Eval: ' + MODE, ''];
  for (const sc of SCEN) {
    calls = [];
    const r = await G.DM.player(st, sc.input, h);
    const first = calls[0] ? calls[0].out : '';
    const p = G.P.parse(first), tags = p.tags.map(t => t.tag), prose = p.prose;
    const br = p.branches || {}, allProse = [prose, (br.ok || {}).prose || '', (br.fail || {}).prose || ''].join('\n');
    const words = allProse.split(/\s+/).filter(Boolean).length;
    const lint = G.P.lintAll(p, st);
    const checks = p.tags.filter(t => t.tag === 'CHECK' || t.tag === 'SAVE').map(t => { const a = t.args || {}; const s = a.skill || a.навык || a.ability || a.abil || (a._pos || [])[0] || ''; return G.P.skill(s) || G.P.abil(s) || String(s).slice(0, 16); });
    const f = [];
    if (!r.ok) f.push('turn failed: ' + r.error);
    if (META.test(allProse)) f.push('refusal/meta');
    if (lint.length) f.push('lint: ' + lint.join('; '));
    if (words < 60 || words > 360) f.push('words=' + words);
    const hasActs = tags.includes('ACTIONS') || (br.ok && br.ok.tags.some(t => t.tag === 'ACTIONS') && br.fail && br.fail.tags.some(t => t.tag === 'ACTIONS'));
    if (!hasActs && !tags.includes('COMBAT')) f.push('no ACTIONS');
    if (checks.length && !(br.ok && br.fail)) f.push('CHECK without both branches');
    if (sc.expect.check && !checks.some(c => sc.expect.check.includes(c))) f.push('expected CHECK ' + sc.expect.check.join('/') + ', got ' + (checks.join(',') || 'none'));
    if (sc.expect.combat && !tags.includes('COMBAT')) f.push('no COMBAT');
    if (sc.expect.mentions && !sc.expect.mentions.some(w => allProse.includes(w))) f.push('NPC not recalled');
    if (calls.length > (tags.includes('COMBAT') ? 2 : 1)) f.push('calls=' + calls.length);
    const swore = MAT.test(allProse);
    rows.push({ id: sc.id, ok: f.length === 0, words, calls: calls.length, models: [...new Set(calls.map(c => c.model))].join('+'), checks: checks.join(','), tags: [...new Set(tags)].join(',').slice(0, 34), br: !!(br.ok && br.fail), mat: swore, issues: f.join(' | ') });
    md.push('## ' + sc.name + ' — ' + (f.length ? 'ISSUES: ' + f.join(' | ') : 'OK'), '', '> Игрок: ' + sc.input, '', 'Words (shown part, all branches): ' + words + ' · tags: ' + [...new Set(tags)].join(', ') + ' · checks: ' + (checks.join(', ') || '—') + ' · branches: ' + !!(br.ok && br.fail) + ' · coarse words: ' + (swore ? 'yes' : 'no') + ' · calls: ' + calls.length + ' · model: ' + [...new Set(calls.map(c => c.model))].join('+') + ' · prompt chars: ' + calls.map(c => c.chars).join('/'), '');
    calls.forEach((c, i) => md.push('**Call ' + (i + 1) + '**', '', '~~~', c.out.trim(), '~~~', ''));
    const lastRoll = st.log.filter(l => l.t === 'roll').slice(-1)[0];
    if (lastRoll && calls.length) md.push('_Engine roll: ' + lastRoll.s + '_', '');
  }
  md.splice(1, 0, 'Date: ' + new Date().toISOString() + ' · summary in state: ' + (st.summary ? 'yes' : 'no') + ' · requests: ' + JSON.stringify(shim.stats.map(s => s.model + ':' + s.status)), '');
  fs.mkdirSync(path.join(__dirname, '../design'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../design/EVAL-' + MODE + (only.length ? '-partial' : '') + '.md'), md.join('\n'));
  console.table(rows.map(r => ({ id: r.id, ok: r.ok, words: r.words, calls: r.calls, models: r.models, checks: r.checks, br: r.br, mat: r.mat })));
  rows.filter(r => !r.ok).forEach(r => console.log('ISSUE', r.id, r.issues));
  console.log('requests', JSON.stringify(shim.stats.map(s => s.model + ':' + s.status + ':' + s.ms + 'ms:' + s.chars + 'ch' + (s.finish ? ':' + s.finish : ''))));
  const u = shim.stats.filter(s => s.usage).map(s => s.usage); if (u.length) console.log('usage', JSON.stringify(u.map(x => [x.prompt_tokens, x.completion_tokens, x.total_tokens])));
  console.log('passed', rows.filter(r => r.ok).length + '/' + rows.length, 'hp', st.pc.hp + '/' + st.pc.hpMax, 'region', st.region);
})();
