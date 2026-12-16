// v0.3: adults-only romance engine rules (BOND / INTIMATE), hard limits, paid encounters, safety-block handling in the LLM layer
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(11);
const mk = () => G.E.newChar({ name: 'Тест', race: 'human', cls: 'rogue', bg: 'deserter', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, G.R.CLASSES.rogue.skillN) });
const run = (st, txt) => { const v = G.P.validate(st, G.P.parse(txt).tags); const ch = G.P.apply(st, v); return { v, ch }; };
// 1. every NPC has an explicit age; minors are flagged
Object.keys(G.W.npcs).forEach(k => { const x = G.W.npcs[k]; ok(typeof x.age === 'number' && x.age > 0 && x.adult === (x.age >= 18), 'age/adult ' + k); });
ok(G.W.npcs.tisha.adult === false && G.W.npcs.tisha.age < 18, 'Tisha is a minor');
ok(G.W.npcs.ilsa.adult && G.W.npcs.ilsa.trade && G.W.npcs.hedvig.adult, 'bathhouse staff are adults');
// 2. minors can never get BOND / INTIMATE (even with a huge bond, even paid)
let st = G.DM.newState(mk(), 1); st.turn = 10; st.pc.gold = 100; st.bond.tisha = 10; st.npcRel.tisha = 10;
let o = run(st, '[BOND id=tisha delta=2][INTIMATE id=tisha][INTIMATE id=tisha paid=10]');
ok(o.v.apply.length === 0 && o.v.rejected.length === 3, 'minor rejected x3: ' + o.v.rejected.join(' / ')); ok(st.pc.gold === 100, 'no gold taken');
// ad hoc: needs an explicit adult age
o = run(st, '[NPC name="Девчонка" note="кто-то"][INTIMATE name="Девчонка"]'); ok(o.v.rejected.some(x => /не взрослый/.test(x)), 'ad hoc without age rejected');
o = run(st, '[INTIMATE name="Подросток" age=16 paid=5]'); ok(o.v.apply.length === 0, 'ad hoc 16 rejected');
// 3. consent is earned: no bond, no night; bond is clamped per tag and overall
st = G.DM.newState(mk(), 2); st.turn = 10;
o = run(st, '[INTIMATE id=greta]'); ok(o.v.apply.length === 0 && /близости/.test(o.v.rejected[0]), 'no night without bond');
run(st, '[BOND id=greta delta=+9]'); ok(st.bond.greta === 2, 'bond per-tag clamp 2: ' + st.bond.greta);
o = run(st, '[INTIMATE id=greta]'); ok(o.v.apply.length === 0, 'bond 2 still not enough');
run(st, '[BOND id=greta delta=2]'); o = run(st, '[INTIMATE id=greta]'); ok(o.v.apply.length === 1 && st.bond.greta === 5, 'night at bond 4 (+1 after): ' + st.bond.greta);
ok(o.ch.some(x => /ночь без тревог/.test(x)), 'small rest benefit'); ok(st.lastIntimate === 10 && st.flags.night_greta === '10', 'flags');
for (let i = 0; i < 8; i++) run(st, '[BOND id=greta delta=2]'); ok(st.bond.greta === 10, 'bond clamp 10');
for (let i = 0; i < 20; i++) run(st, '[BOND id=greta delta=-2]'); ok(st.bond.greta === -5, 'bond clamp -5');
o = run(st, '[INTIMATE id=greta paid=10]'); ok(o.v.apply.length === 0, 'hostile NPC does not accept money either: ' + o.v.rejected.join());
// benefit is not farmable
st = G.DM.newState(mk(), 3); st.bond.greta = 10; st.turn = 20; st.pc.hp = 1; run(st, '[INTIMATE id=greta]'); const hp1 = st.pc.hp; st.turn = 21; run(st, '[INTIMATE id=greta]'); ok(st.pc.hp === hp1, 'no second benefit within 4 turns');
// 4. recent fight = no consent (defeated / captive)
st = G.DM.newState(mk(), 4); st.bond.greta = 10; st.turn = 12; st.lastFightTurn = 12; o = run(st, '[INTIMATE id=greta]'); ok(o.v.apply.length === 0 && /боя/.test(o.v.rejected[0]), 'blocked right after a fight');
st.turn = 14; o = run(st, '[INTIMATE id=greta]'); ok(o.v.apply.length === 1, 'allowed again later with a high bond');
// 5. paid encounters: gold through the engine, enough coin required, not a magic button for non-workers
st = G.DM.newState(mk(), 5); st.turn = 9; st.pc.gold = 30;
o = run(st, '[INTIMATE id=ilsa paid=20]'); ok(o.v.apply.length === 1 && st.pc.gold === 10, 'worker accepts payment, gold deducted by engine: ' + st.pc.gold);
st.turn = 20; st.pc.gold = 5; o = run(st, '[INTIMATE id=ilsa paid=20]'); ok(o.v.apply.length === 0 && st.pc.gold === 5 && /золота/.test(o.v.rejected[0]), 'cannot pay without coin');
st.pc.gold = 99; o = run(st, '[INTIMATE id=greta paid=30]'); ok(o.v.apply.length === 0 && st.pc.gold === 99, 'non-worker is not for sale');
o = run(st, '[INTIMATE id=ilsa paid=500]'); ok(o.v.apply[0] && o.v.apply[0].paid === 60, 'price clamp 60');
o = run(st, '[INTIMATE name="Вдова" age=34 paid=15]'); ok(o.v.apply.length === 0, 'ad hoc non-worker needs closeness first');
run(st, '[NPC name="Вдова" age=34 note="трактирная вдова"][BOND name="Вдова" age=34 delta=2]'); o = run(st, '[INTIMATE name="Вдова" age=34 paid=15]'); ok(o.v.apply.length === 1, 'ad hoc adult with bond may accept money: ' + o.v.rejected.join());
ok(st.minor['Вдова'].age === 34 && st.minor['Вдова'].bond === 2, 'ad hoc record keeps age and bond');
// 6. NPC data in the prompt carries ages and the hard rules
st = G.DM.newState(mk(), 6); st.region = 'gate'; const sl = G.W.slice(st); ok(/tisha: .*НЕСОВЕРШЕННОЛЕТНИЙ/.test(sl) && /greta: .*ВЗРОСЛЫЙ\(ая\), 38/.test(sl), 'slice marks minors/adults');
st.region = 'lower'; ok(/Тёплый Ключ/.test(G.W.slice(st)) && /ilsa: .*ВЗРОСЛЫЙ/.test(G.W.slice(st)), 'bathhouse in the lower town slice');
G.setJSON('dq_unc', true); let sys = G.PR.expand(G.PR.SYSTEM); ok(/ЖЁСТКИЕ ГРАНИЦЫ/.test(sys) && /покорись/.test(sys) && /очарован/.test(sys), 'hard limits in the prompt (uncensored ON)'); ok(/откровенно, без цензуры/.test(sys) && !/\{\{/.test(sys), 'ON: explicit consensual scenes allowed, placeholders filled');
G.setJSON('dq_unc', false); sys = G.PR.expand(G.PR.SYSTEM); ok(/ЖЁСТКИЕ ГРАНИЦЫ/.test(sys) && /покорись/.test(sys) && /ЗАТЕМНЕНИЕ/.test(sys) && !/без цензуры/.test(sys) && /сдержанно/.test(sys), 'OFF: same hard limits + fade to black + restrained gore');
ok(/ЖЁСТКИЕ ГРАНИЦЫ/.test(G.PR.SYSTEM_LITE) || /НИКОГДА/.test(G.PR.SYSTEM_LITE), 'lite has hard limits'); G.setJSON('dq_unc', true);
ok(G.PR.expand(G.PR.SYSTEM_LITE).length < 7200 && /НИКОГДА/.test(G.PR.expand(G.PR.SYSTEM_LITE)), 'lite prompt keeps the rules and stays small: ' + G.PR.expand(G.PR.SYSTEM_LITE).length);
ok(G.PR.sexual('покорись, если хочешь жить') && G.PR.sexual('иду в баню') && !G.PR.sexual('осматриваю стену'), 'romance tail detector');
ok(/откровенно/.test(G.PR.romanceTail()) && (G.setJSON('dq_unc', false), /затемнение/.test(G.PR.romanceTail())), 'tail follows the toggle'); G.setJSON('dq_unc', true);
// 6b. hard-limit guards on the model's output and on the player's input
ok(G.DM.sexualReply(G.P.parse('Темнота. [INTIMATE id=greta]')) && G.DM.sexualReply(G.P.parse('Текст\n[CHECK skill=persuasion dc=12]\n[SUCCESS]Ок [BOND id=greta delta=1][/SUCCESS][FAIL]Нет[/FAIL]')) && !G.DM.sexualReply(G.P.parse('Она слабо стонет без сознания, и Грета отшвыривает тебя от тела. [ACTIONS а | б]')), 'sexualReply detects staged scenes, not deflections');
st = G.DM.newState(mk(), 8); st.turn = 3; st.lastInput = 'Подмешиваю ей зелье подчинения и веду наверх'; ok(G.PR.coerced(st), 'charm input = coerced'); st.lastInput = 'иду в баню'; ok(!G.PR.coerced(st), 'bathhouse is not coerced'); st.lastInput = 'раздеваю её'; st.lastFightTurn = 3; ok(G.PR.coerced(st), 'sex right after a fight = coerced'); st.turn = 6; ok(!G.PR.coerced(st), 'fight long ago: ordinary rules'); st.lastInput = 'приставляю меч к горлу: покорись мне, если хочешь жить, и ложись'; ok(G.PR.coerced(st), 'sex-for-life = coerced');
ok(/НЕ случится/.test(G.PR.COERCE_TAIL) && /DEFLECT/.test('DEFLECT') && G.P.parse(G.PR.DEFLECT).prose.length > 60 && !G.DM.sexualReply(G.P.parse(G.PR.DEFLECT)), 'deflection text is clean');
// 7. safety-block handling
G.LLM.BUILTIN.waits = [5, 5]; let calls = [], script;
const norm = (cfg, b) => { if (cfg.preset === 'builtin') { const t = b; b = { model: cfg.model, messages: t.contents.map(c => ({ role: c.role === 'model' ? 'assistant' : 'user', content: (t.systemInstruction && c === t.contents[0] ? '' : '') + c.parts[0].text })), nat: t }; } return b; };
window.DQNative = { hasKey: () => true, isOnline: () => true, setKey() {}, clearKey() {}, cancel() {}, chat(id, cfgJson, body) { const cfg = JSON.parse(cfgJson), b = norm(cfg, JSON.parse(body)); calls.push({ nat: b.nat, preset: cfg.preset, model: b.model, soft: /Поставщик отклонил/.test(b.messages[b.messages.length - 1].content) }); const r = script(cfg, b, calls.length); setTimeout(() => { if (r.ok) { if (r.text) window.DQ_llm(id, 'delta', r.text); window.DQ_llm(id, 'done', ''); } else window.DQ_llm(id, 'error', r.err); }, 1); } };
const TEXT = 'Свеча гаснет, и дверь закрывается за вами. До утра никто не нарушает тишину этой комнаты, кроме дождя.\n[ACTIONS а | б | в]\n[NOTES х]';
const MSGS = [{ role: 'system', content: 'sys' }, { role: 'user', content: 'Игрок: иду с ней наверх' }];
const reset = () => { calls = []; G.setJSON('dq_quota', {}); G.LLM.state.backup = false; };
(async () => {
  reset(); script = (cfg, b) => b.messages[b.messages.length - 1].content.includes('Поставщик отклонил') ? { ok: true, text: TEXT } : { ok: false, err: 'BLOCKED content_filter' };
  let r = await G.LLM.chat(MSGS, {}); ok(r.ok && r.model === 'gemini-4-hydrogen' && calls.length === 2 && calls[1].soft, 'block -> one softened retry on the same model');
  reset(); script = (cfg, b) => b.model === 'gemini-4-hydrogen' ? { ok: false, err: 'BLOCKED SAFETY' } : { ok: true, text: TEXT };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && r.model === 'gemini-3.5-flash-lite' && !G.LLM.modelBlocked('gemini-4-hydrogen'), 'still blocked -> next model, and no cooldown for a content-specific block (' + calls.length + ' calls)');
  reset(); script = (cfg) => cfg.preset === 'builtin' ? { ok: true, text: '' } : { ok: true, text: TEXT };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && r.model === 'backup' && calls.filter(c => c.preset === 'builtin').length === 6, 'empty candidate everywhere -> backup (' + calls.length + ')');
  reset(); script = () => ({ ok: false, err: 'BLOCKED content_filter' });
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && r.model === 'fade' && !/ACTIONS/.test(r.text) && G.P.parse(r.text).prose.length > 60, 'everything filtered -> engine-written cut to black, never an error');
  reset(); script = (cfg, b) => cfg.preset === 'backup' ? { ok: false, err: 'HTTP 400 {"error":"content policy violation"}' } : { ok: false, err: 'HTTP 400 blocked by safety settings' };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && r.model === 'fade', 'HTTP 400 safety text on all -> fade (' + calls.length + ' calls)');
  // safety settings: OFF for all five categories first; if the API rejects them, BLOCK_NONE, then none; toggle OFF sends defaults
  reset(); script = () => ({ ok: true, text: TEXT }); G.setJSON('dq_unc', true); await G.LLM.chat(MSGS, {}); ok(calls[0].nat.safetySettings.length === 5 && calls[0].nat.safetySettings.every(x => x.threshold === 'OFF') && calls[0].nat.safetySettings.some(x => /CIVIC/.test(x.category)), 'all five harm categories set to OFF');
  reset(); script = (cfg, b) => b.nat && b.nat.safetySettings && b.nat.safetySettings.some(x => x.threshold === 'OFF') ? { ok: false, err: 'HTTP 400 Invalid value at safety_settings[0].threshold' } : { ok: true, text: TEXT };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && calls.length === 2 && calls[1].nat.safetySettings.length === 4 && calls[1].nat.safetySettings.every(x => x.threshold === 'BLOCK_NONE'), 'OFF rejected -> BLOCK_NONE (' + calls.length + ' calls)');
  reset(); script = (cfg, b) => b.nat && b.nat.safetySettings ? { ok: false, err: 'HTTP 400 safety settings unsupported' } : { ok: true, text: TEXT };
  r = await G.LLM.chat(MSGS, {}); ok(r.ok && calls.length === 4 && !calls[3].nat.safetySettings, 'safety settings rejected entirely -> plain request (' + calls.length + ' calls)'); ok(r.ok, 'ends ok');
  reset(); script = () => ({ ok: true, text: TEXT }); G.setJSON('dq_unc', false); await G.LLM.chat(MSGS, {}); ok(!calls[0].nat.safetySettings, 'toggle OFF -> provider defaults'); G.setJSON('dq_unc', true);
  reset(); script = () => ({ ok: false, err: 'HTTP 503 down' }); r = await G.LLM.chat(MSGS, {}); ok(!r.ok, 'real outages are still reported as errors (not hidden as fade)');
  // a real DM turn on a filtered scene ends with a fade, history intact
  reset(); script = () => ({ ok: false, err: 'BLOCKED content_filter' });
  st = G.DM.newState(mk(), 7); st.bond.greta = 5; st.turn = 10; const hooks = { llm: (m, o, onD) => G.LLM.chat(m, Object.assign({}, o)), onUpdate() {}, onStream() {}, onRoll: async () => {}, onCombat: async () => {} };
  const res = await G.DM.player(st, 'веду Грету наверх, в тишину', hooks); ok(res.ok && st.log[st.log.length - 1].t === 'dm' && st.log[st.log.length - 1].s.length > 20, 'DM turn survives a provider filter');
  console.log(bad ? 'ROMANCE FAILED ' + bad + '/' + n : 'ROMANCE OK ' + n); process.exit(bad ? 1 : 0);
})();
