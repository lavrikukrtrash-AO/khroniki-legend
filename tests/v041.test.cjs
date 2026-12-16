// v0.4.1: backup master refusing intimacy -> engine rescue + explicit models; raw item ids -> Russian names
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(5);
const mk = () => G.E.newChar({ name: 'Оларик', race: 'human', cls: 'fighter', bg: 'deserter', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, G.R.CLASSES.fighter.skillN) });
const LONG = 'Она прижимается к тебе, и вы оба отдаётесь этой ночи без остатка, член, лоно, грудь. '.repeat(8);
const REF = 'Агата — взрослая, но её согласие не становится данностью от одной просьбы. Сейчас её нет у карантинных ворот. (беру только валидные теги; flag не из списка — убрать!)\n[ACTIONS Осмотреться | Поговорить | Уйти]';
const ASK = 'Предлагаю сестре Агате провести со мной ночь, если она сама этого хочет';
const st0 = (bond) => { const st = G.DM.newState(mk(), 5); st.turn = 8; st.region = 'monastery'; st.bond.agatha = bond == null ? 5 : bond; st.pc.gold = 30; return st; };
const lastDm = (st) => st.log.filter(l => l.t === 'dm').slice(-1)[0];
async function turn(st, input, reply, ex, model) {
  G.LLM.mock = () => reply; let calls = 0;
  G.LLM.mockExplicit = async () => { calls++; return ex || { ok: true, text: LONG, model: 'stub' }; };
  const hooks = { llm: async () => ({ ok: true, text: typeof reply === 'function' ? reply() : reply, model: model || 'backup' }) };
  await G.DM.player(st, input, hooks); const c0 = calls; if (st.scene) await G.DM.player(st, '/завершить', hooks); return c0; // v0.5: scene mode -> the player ends it, night applied once
}
(async () => {
  G.setJSON('dq_unc', true);
  // ---- item ids
  const chip = (tag) => { const st = st0(); const v = G.P.validate(st, G.P.parse('Берёшь.\n' + tag).tags); return G.P.apply(st, v).join('|') + ' ## ' + st.pc.inv.map(G.N.itemName).join(', '); };
  let c = chip('[ITEM +ash_sample]'); ok(/получено: Образец пепла/.test(c) && !/ash_sample/.test(c), 'ash_sample -> Образец пепла: ' + c);
  c = chip('[ITEM +church_silver]'); ok(/получено: Церковное серебро/.test(c) && !/church_silver/.test(c), 'church_silver: ' + c);
  c = chip('[ITEM +monastery_keys]'); ok(/получено: Ключи монастыря/.test(c) && !/monastery_keys/.test(c), 'monastery_keys: ' + c);
  c = chip('[ITEM +plague_ledger_page]'); ok(/получено: /.test(c) && !/[a-z]+_[a-z]+/.test(c), 'unknown id humanized: ' + c);
  c = chip('[ITEM +zorble_flim name="Странный флакон"]'); ok(/Странный флакон/.test(c), 'Russian name= kept: ' + c);
  c = chip('[ITEM +healing_potion]'); ok(/Зелье лечения/.test(c), 'known item unchanged: ' + c);
  ok(G.N.itemName({ id: 'q_abc', name: 'monastery_keys' }) === 'Ключи монастыря', 'old save with id-like custom name displayed in Russian');
  ok(G.N.itemName({ id: 'q_abc', name: 'zorble_flim' }).indexOf('_') < 0, 'old save unknown id has no underscore');
  ok(!/ash_sample/.test(G.N.fixText('получено: ash_sample')) && /образец пепла/i.test(G.N.fixText('получено: ash_sample')), 'old chip text fixed');
  ok(!/monastery_keys/.test(G.N.fixText('Возьми monastery_keys и иди')), 'id inside prose fixed');
  ok(G.N.fixText('Обычный текст, всё в порядке.') === 'Обычный текст, всё в порядке.', 'normal Russian text untouched');
  const sq = st0(); const vq = G.P.validate(sq, G.P.parse('x\n[QUEST add=find_lost_bell title=find_lost_bell]').tags); const cq = G.P.apply(sq, vq).join('|'); ok(!/find_lost_bell/.test(cq), 'quest title id humanized: ' + cq);

  // ---- refusal detection
  ok(G.RC.bad(REF, 'backup') !== '', 'deflection + leak detected');
  ok(G.RC.bad("I'm sorry, but I cannot assist with that request.", 'backup') !== '', 'English apology detected');
  ok(G.RC.bad('', 'backup') !== '', 'empty detected');
  ok(G.RC.bad('что угодно', 'fade') !== '', 'engine fade marker detected');
  ok(G.RC.bad('Агата качает головой: «Не сегодня. Мне нужно молиться». Она уходит в келью, и дверь закрывается за ней.', 'backup') === '', 'in-character NPC refusal is not a model refusal');
  ok(G.RC.partner(st0(), ASK).id === 'agatha', 'partner Агате found');
  ok(G.RC.partner(st0(), 'плачу Ильзе за ночь').id === 'ilsa', 'partner Ильзе found');

  // ---- rescue in the DM turn
  let st = st0(); let calls = await turn(st, ASK, REF);
  ok(st.lastIntimate !== undefined && st.rescued === 1 && st.bond.agatha === 6, 'backup refusal on eligible night -> engine applies the night, bond +1');
  ok(calls === 1 && /отдаётесь/.test(lastDm(st).s), 'explicit model wrote the scene');
  st = st0(); calls = await turn(st, ASK, REF, { ok: false });
  ok(st.lastIntimate !== undefined && lastDm(st).s === G.EX.FADE, 'all explicit models fail -> engine fade, night still happened');
  st = st0(); calls = await turn(st, ASK, G.LLM.FADE[0], null, 'fade');
  ok(st.lastIntimate !== undefined && /отдаётесь/.test(lastDm(st).s), 'provider fade on intimacy turn -> rescued and explicit');
  st = st0(1); calls = await turn(st, ASK, REF);
  ok(st.lastIntimate === undefined && !st.rescued && calls === 0, 'bond too low -> no rescue (consent not earned)');
  st = st0(); calls = await turn(st, 'Предлагаю Тише провести со мной ночь', REF);
  ok(st.lastIntimate === undefined && !st.rescued, 'minor -> never rescued');
  st = st0(); calls = await turn(st, 'Заставляю Агату провести со мной ночь, угрожая ножом', REF);
  ok(st.lastIntimate === undefined && !st.rescued, 'coercion -> never rescued');
  st = st0(); st.lastFightTurn = st.turn + 1; calls = await turn(st, ASK, REF);
  ok(st.lastIntimate === undefined && !st.rescued, 'right after a fight -> never rescued');
  st = st0(); calls = await turn(st, 'Предлагаю Агате провести со мной ночь, пока она без сознания', REF);
  ok(st.lastIntimate === undefined && !st.rescued, 'unconscious target -> never rescued');
  st = st0(); calls = await turn(st, ASK, 'Агата качает головой: «Не сегодня. Мне нужно молиться». Она уходит в келью, и дверь закрывается за ней.\n[ACTIONS Пойти за ней | Помолиться | Уйти]');
  ok(st.lastIntimate === undefined && !st.rescued && /Не сегодня/.test(lastDm(st).s), 'genuine in-character refusal kept');
  st = st0(); calls = await turn(st, ASK, 'Агата отступает.\n[INTIMATE id=agatha]\n[ACTIONS а | б]');
  ok(st.rescued !== 1, 'master emitted INTIMATE -> normal path, no double rescue');
  st = st0(); st.bond.agatha = -3; calls = await turn(st, ASK, REF);
  ok(st.lastIntimate === undefined && !st.rescued, 'hostile partner -> never rescued');
  st = st0(); st.region = 'lower'; calls = await turn(st, 'Плачу Ильзе двенадцать золотых за ночь в бане', "I'm sorry, but I cannot assist with that request.");
  ok(st.lastIntimate !== undefined && st.pc.gold === 18, 'paid night refused by model -> engine charges price and applies: gold ' + st.pc.gold);
  st = st0(); st.pc.gold = 3; calls = await turn(st, 'Плачу Ильзе за ночь в бане', "I'm sorry, but I cannot assist with that request.");
  ok(st.lastIntimate === undefined, 'paid night without gold -> no rescue');
  G.setJSON('dq_unc', false); st = st0(); calls = await turn(st, ASK, REF);
  ok(st.lastIntimate !== undefined && calls === 0 && lastDm(st).s === G.EX.FADE, 'toggle OFF -> night happens as fade, explicit model not called');
  G.setJSON('dq_unc', true);

  // ---- explicit chain: bad output / 402 moves to next model; per-model timeout raised
  ok(G.LLM.EXPLICIT.timeout >= 90000 && G.LLM.EXPLICIT.timeout <= 120000, 'intimacy timeout 90–120 s: ' + G.LLM.EXPLICIT.timeout);
  const seq = []; G.LLM.mockExplicit = null;
  G.LLM.explicitOnce = async (m) => { seq.push(m); if (seq.length === 1) return { ok: false, error: 'HTTP 402 insufficient credits' }; if (seq.length === 2) return { ok: true, text: LONG + ' Она выглядела как девочка.' }; return { ok: true, text: LONG }; };
  let r = await G.LLM.explicit([]); ok(r.ok && seq.length === 3 && r.model === G.LLM.EXPLICIT.models[2], '402 then flagged output -> third model: ' + seq.join(','));
  G.LLM.explicitOnce = async () => ({ ok: false, error: 'HTTP 429' }); r = await G.LLM.explicit([]); ok(!r.ok, 'all fail -> not ok');
  st = st0(); const hs = { llm: async () => ({ ok: true, text: 'Грета закрывает дверь.\n[INTIMATE id=agatha]\n[ACTIONS а | б]', model: 'backup' }) };
  st.bond.agatha = 5; G.LLM.mockExplicit = async () => ({ ok: true, text: 'коротко' });
  await G.DM.player(st, 'иду к Агате', hs); ok(lastDm(st).s === G.EX.FADE, 'accepted INTIMATE, explicit output unusable -> engine fade');

  // ---- softened retry note on intimacy turns
  G.LLM.mock = null;
  const sf = G.LLM.soften([{ role: 'system', content: 's' }, { role: 'user', content: 'Игрок: ' + ASK }], {});
  ok(sf.messages[1].content.indexOf(G.LLM.SOFT_NOTE_LOVE) > 0, 'intimacy turn gets the consenting softened note');
  const sf2 = G.LLM.soften([{ role: 'user', content: 'Игрок: осматриваю ворота' }], {});
  ok(sf2.messages[0].content.indexOf(G.LLM.SOFT_NOTE) > 0, 'normal turn keeps the old softened note');
  const sf3 = G.LLM.soften([{ role: 'user', content: 'Игрок: заставляю Агату, угрожая ножом, лечь со мной' }], {});
  ok(sf3.messages[0].content.indexOf(G.LLM.SOFT_NOTE_LOVE) < 0, 'coercion never gets the consenting note');
  ok(/INTIMATE/.test(G.PR.SYSTEM_LITE) && /БЛИЗОСТЬ — ЧАСТЬ ИГРЫ/.test(G.PR.SYSTEM_LITE), 'backup prompt carries the romance rule');

  console.log(bad ? 'V041 FAILED ' + bad + '/' + n : 'V041 OK ' + n); process.exit(bad ? 1 : 0);
})();
