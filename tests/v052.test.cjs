// v0.5.2: no suggested replies — ACTIONS ignored, prompts without option instructions, output fallback strips option lists, typed combat
global.window = {};
const fs = require('fs');
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(9);
const mk = (cls) => G.E.newChar({ name: 'Ярош', race: 'human', cls: cls || 'fighter', bg: 'deserter', base: G.E.suggestArray(cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls || 'fighter'].skillList.slice(0, G.R.CLASSES[cls || 'fighter'].skillN) });
const fight = (cls, enemies) => { const st = G.DM.newState(mk(cls), 9); G.C.start(st, enemies || ['zombie', 'zombie']); st.combat.playerFirst = true; st.combat.actionUsed = false; return st; };
(async () => {
  G.setJSON('dq_unc', true); G.LLM.mock = null;
  // ACTIONS tag ignored
  let st = G.DM.newState(mk(), 9);
  const v = G.P.validate(st, G.P.parse('Проза.\n[ACTIONS Подойти | Уйти | Осмотреться]').tags);
  ok(!v.actions, 'ACTIONS tag no longer produces suggestions');
  G.P.apply(st, v); ok(!st.actions || !st.actions.length, 'state has no suggestions');
  ok(!/\[ACTIONS/.test(st.history.map(h => h.content).join('\n')), 'opening history carries no ACTIONS');
  const hooks = { llm: async () => ({ ok: true, text: 'Грета смотрит на тебя исподлобья, монеты звякают в шлеме.\n[ACTIONS Торговаться | Уйти | Осмотреть]' }) };
  await G.DM.player(st, 'подхожу к Грете', hooks);
  ok(!st.actions || !st.actions.length, 'after a master turn with ACTIONS there are still no suggestions');
  // prompts
  const S = String(G.PR.SYSTEM), L = String(G.PR.SYSTEM_LITE);
  ok(!/\[ACTIONS/.test(S) && !/\[ACTIONS/.test(L), 'prompts do not mention [ACTIONS]');
  ok(!/\[ACTIONS/.test(G.PR.FEWSHOT.map(m => m.content).join('')) && !/\[ACTIONS/.test(G.PR.DEFLECT) && !/\[ACTIONS/.test(G.LLM.FADE.join('')), 'few-shots and canned replies have no ACTIONS');
  ok(/НЕ предлагай готовых вариантов/.test(S) && /НЕ предлагай готовых вариантов/.test(L), 'full and lite prompts forbid option lists');
  ok(!/ACTIONS/.test(G.PR.REPAIR(['x'])), 'repair prompt does not ask for ACTIONS');
  ok(/без перечня ответов/.test(S), 'prompt allows open question but no answer list');
  ok(/списков/.test(String(G.EX.SYSTEM)) && /списков/.test(String(G.SC.SYSTEM)), 'explicit and scene prompts forbid lists');
  ok(!/вариант/i.test(String(G.EX.SYSTEM) + String(G.SC.SYSTEM)), 'explicit and scene prompts offer no options');
  const rec = fs.readFileSync(__dirname + '/../src/a7y_recover.js', 'utf8').replace(/G\.RC\.LEAK_RE[^\n]*/, '') + fs.readFileSync(__dirname + '/../src/a7_llm.js', 'utf8'); ok(!/ACTIONS/.test(rec) && !/(?<!не )предлагай[^.;]{0,40}вариант/i.test(rec), 'backup chain texts carry no option instructions');
  ok(!/G\.SC\.actions\(|openingActions/.test(fs.readFileSync(__dirname + '/../src/c0_ui.js','utf8')), 'UI never asks for scene suggestions');
  // fallback stripping
  const cases = [
    ['Дождь идёт. Стражник смотрит на тебя.\n\nЧто ты будешь делать?\n1. Подойти к стражнику\n2. Обойти ворота\n3. Поговорить с мальчишкой', 'Дождь идёт. Стражник смотрит на тебя.'],
    ['Ты стоишь у ворот. Грета ждёт.\n\nВарианты:\n- Торговаться\n- Подкупить\n- Уйти', 'Ты стоишь у ворот. Грета ждёт.'],
    ['Капитан молчит. Что ты сделаешь? 1) Заплатить 2) Угрожать 3) Уйти', 'Капитан молчит. Что ты сделаешь?'],
    ['Что ты будешь делать? Можно заплатить, торговаться или уйти.', 'Что ты будешь делать?'],
    ['Проза хода про дождь и пепел.\n[ACTIONS а | б | в]', 'Проза хода про дождь и пепел.'],
    ['Ворота закрыты.\n\nЧто ты выберешь?\n• Подойти к страже\n• Подсесть к мальчишке', 'Ворота закрыты.']
  ];
  cases.forEach(([a, b]) => ok(G.P.stripOptions(a) === b, 'strip: ' + JSON.stringify(G.P.stripOptions(a))));
  const keep = ['Ты входишь в зал. На стене висят три щита:\n1. Щит с вороном\n2. Щит с солнцем\n\nПыль оседает на пол.', 'Ты видишь письмо. В нём список:\n• соль\n• ладан', 'Стражник молчит. Что ты будешь делать?', '— Выбирай, — говорит она. — Жизнь или кошелёк.'];
  keep.forEach(t => ok(G.P.stripOptions(t) === t, 'kept intact: ' + JSON.stringify(t)));
  st = G.DM.newState(mk(), 9);
  const h2 = { llm: async () => ({ ok: true, text: 'Стражник преграждает путь алебардой и требует пропуск или плату.\n\nЧто ты будешь делать?\n1. Заплатить\n2. Солгать\n3. Уйти\n[NOTES стража]' }) };
  await G.DM.player(st, 'иду к воротам', h2);
  const last = st.log.filter(l => l.t === 'dm').slice(-1)[0].s;
  ok(!/1\. Заплатить|2\. Солгать/.test(last) && /преграждает путь/.test(last), 'DM turn output has the option list stripped: ' + JSON.stringify(last));
  // typed combat
  st = fight('fighter'); let r = G.C.typed(st, 'атакую мечом зомби');
  ok(r.acted && st.combat.log.some(l => /Атака|—|урон|промах/.test(l.s)) && st.combat.actionUsed, 'typed attack works');
  st = fight('fighter'); const e0 = st.combat.enemies[0].hp, e1 = st.combat.enemies[1].hp; G.setSeed(2); r = G.C.typed(st, 'бью кинжалом второго зомби');
  ok(r.acted, 'attack second target parsed');
  ok(G.C.findTarget(st, 'бью второго зомби') >= 0 && G.C.findTarget(st, 'цель 2') >= 0, 'target resolution');
  st = fight('fighter'); const wIdxName = G.E.weapons(st.pc).map(w => G.E.weaponStats(st.pc, w).name); ok(wIdxName.length >= 1, 'weapons: ' + wIdxName.join(','));
  st = fight('wizard'); const sp = st.pc.cantrips.concat(st.pc.spells).map(s => G.R.SPELLS[s].name); ok(sp.length > 0, 'wizard spells ' + sp.join(','));
  const before = st.combat.log.length; r = G.C.typed(st, 'кастую ' + sp[0].toLowerCase() + ' в зомби');
  ok(r.acted && st.combat.log.length > before, 'typed spell by name: ' + sp[0]);
  st = fight('wizard'); r = G.C.typed(st, 'колдую что-нибудь боевое'); ok(r.acted, 'generic cast picks a combat spell');
  st = fight('fighter'); st.pc.hp = 1; const pot = st.pc.inv.findIndex(i => i.id === 'healing_potion');
  if (pot >= 0) { r = G.C.typed(st, 'пью зелье лечения'); ok(r.acted && st.pc.hp > 1, 'typed potion heals: hp ' + st.pc.hp); } else ok(true, 'no potion in starting gear');
  st = fight('fighter'); r = G.C.typed(st, 'второе дыхание'); ok(r.acted && !st.pc.res.secondWind, 'second wind by text');
  st = fight('fighter'); r = G.C.typed(st, 'уклоняюсь'); ok(r.acted && st.combat.actionUsed, 'dodge by text');
  st = fight('rogue'); r = G.C.typed(st, 'прячусь в тени'); ok(r.acted, 'hide by text');
  st = fight('fighter'); r = G.C.typed(st, 'бегу прочь'); ok(r.acted, 'flee by text');
  st = fight('fighter'); r = G.C.typed(st, 'уговариваю их сдаться'); ok(r.acted, 'talk by text');
  st = fight('fighter'); r = G.C.typed(st, 'конец хода'); ok(r.acted && st.combat.actionUsed, 'end turn by text');
  st = fight('fighter'); r = G.C.typed(st, 'любуюсь луной'); ok(!r.acted && /Не понял/.test(st.combat.log.slice(-1)[0].s), 'unknown command -> help hint, no action spent');
  st = fight('fighter'); st.pc.hp = 0; r = G.C.typed(st, 'держусь'); ok(r.rolls.length === 1 && r.rolls[0].die >= 1, 'while down any text rolls the death save');
  // UI sources: no option buttons
  const ui = fs.readFileSync(__dirname + '/../src/c0_ui.js', 'utf8');
  ok(!/id="acts"|data-a=/.test(ui), 'UI renders no story suggestion buttons');
  ok(/id="cinp"/.test(ui) && /G\.UI\.combatTyped/.test(ui) && /id="bEndSc"/.test(ui), 'combat typed input and scene «Завершить» kept');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8'); ok(/Опиши, что делаешь/.test(html) && !/id="acts"/.test(html), 'built page: placeholder hint, no acts container');
  console.log(bad ? 'V052 FAILED ' + bad + '/' + n : 'V052 OK ' + n); process.exit(bad ? 1 : 0);
})();
