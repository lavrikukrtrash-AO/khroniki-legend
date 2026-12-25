// v0.9.11: namesakes are different people.
// In the king's line the master named the chamberlain «Владислав Ворон», and Князь Ворон of the barrows turned up in «Знакомые»: the
// name key took the canonical word «Ворон» out of any name, and the bare «Ворон» in the text was taken for the prince.
// Checks: the name key (alias / worldBy) keeps a namesake apart, while short, titled, case and near forms of one person stay that
// person; full names in a text (the first word of a sentence is not a name by itself); a turn with the chamberlain (tagged, introduced
// as a speaker, spoken of the next turn) never brings the prince in and never renames the chamberlain; the prince himself, where he lives,
// is still met, also next to his namesake; the same first name with another surname is another person (Грета Соколова at the gate of
// Грета Вдовья); «everyone in their own place» still renames a far world person named bare; old saves with the merge are taken apart.
// Usage: node tests/v0911.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const NP = G.NP;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (region) => { const cls = 'rogue'; const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls, bg: 'convict', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, 7); if (region) st.region = region; return st; };
const say = async (st, input, reply) => { const real = G.LLM.chat; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); try { await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); } finally { G.LLM.chat = real; } const d = st.log.filter(x => x.t === 'dm').pop(); return d ? d.s : ''; };
const met = (st) => Object.keys(st.npcMet || {}).sort().join(',');
const knownNames = (st) => NP.known(st).map(k => k.name);
const cards = (st) => st.log.filter(x => x.t === 'npc').map(x => x.name);

(async () => {
// ---------------------------------------------------------------- 0. the name key
{
  ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 11)); })(G.VERSION), 'version 0.9.11+: ' + G.VERSION);
  const same = [['Князь Ворон', 'ворон'], ['Ворон', 'ворон'], ['князь Ворон', 'ворон'], ['Капитан Грета', 'грета'], ['Грета Вдовья', 'грета'], ['Грете', 'грета'], ['Гретта', 'грета'],
    ['Лекарь Лазарь Мороз', 'лазарь'], ['Доктор Лазарь', 'лазарь'], ['Король Казимир IV', 'казимир'], ['Король Казимир', 'казимир'], ['Ян Мельник', 'ян'], ['Рада («Медный котёл»)', 'рада'], ['Марта Беззубая (трактир)', 'марта'], ['Старуха Ружа', 'ружа']];
  same.forEach(([x, k]) => ok(NP.alias(x) === k, 'one person: ' + x + ' → ' + NP.alias(x)));
  const other = [['Владислав Ворон', 'ворон'], ['Мирон Ворон', 'ворон'], ['Мирон Ворон', 'мирон'], ['Грета Соколова', 'грета'], ['Ян Кривой', 'ян'], ['Лазарь Тихий', 'лазарь'], ['Ружа Белая', 'ружа']];
  other.forEach(([x, k]) => ok(NP.alias(x) !== k, 'a namesake is someone else: ' + x + ' → ' + NP.alias(x)));
  ok(!NP.worldBy('Владислав Ворон') && NP.worldBy('Князь Ворон').id === 'voron' && NP.worldBy('Ворон').id === 'voron', 'worldBy: the chamberlain is no world person, the prince is');
  ok(!NP.worldBy('Грета Соколова') && NP.worldBy('Капитан Грета').id === 'greta', 'worldBy: Грета Соколова is not Грета Вдовья');
  ok(NP.alias('Владислав Ворон') !== NP.alias('Мирон Ворон'), 'two namesakes are not each other either');
  ok(NP.isForm('ворона', 'ворон') && NP.isForm('грету', 'грета') && NP.isForm('лазаря', 'лазарь') && NP.isForm('вдовьей', 'вдовья') && !NP.isForm('воронов', 'ворон') && !NP.isForm('владислав', 'ворон'), 'case forms of a name word');
  ok(NP.refersTo('Князя Ворона', 'Князь Ворон') && NP.refersTo('Ворон', 'Владислав Ворон') && !NP.refersTo('Владислав Ворон', 'Князь Ворон'), 'refersTo: every name word must be the person\'s own');
  ok(NP.namesake('Владислав Ворон', 'Князь Ворон') && !NP.namesake('Ворон', 'Князь Ворон') && !NP.namesake('Грета Вдовья', 'Капитан Грета Вдовья') && !NP.namesake('Ян', 'Князь Ворон'), 'namesake: a shared word and a foreign one');
}
// ---------------------------------------------------------------- 1. full names in a text
{
  const F = (t) => NP.fullNamesIn(t).join('|');
  ok(F('Владислав Ворон кивает тебе.') === 'Владислав Ворон', 'a full name at the start of a sentence: ' + F('Владислав Ворон кивает тебе.'));
  ok(F('— Идём, — Владислав Ворон кивает.') === 'Владислав Ворон', 'after the dialogue dash');
  ok(F('Рядом Ворон точит меч.') === '' && F('Затем Ворон поднимает меч.') === '' && F('Тогда Князь Ворон смеётся.') === '', 'the first word of a sentence is not a name by itself');
  ok(F('В таверне «Чёрный Ворон» шумно.') === '', 'a sign in quotes is no person');
  ok(F('У ворот Вельграда стоит Грета Соколова.') === 'Грета Соколова' && F('Ты видишь, как Сом Кривой тянет сеть.') === 'Сом Кривой', 'full names inside a sentence');
  ok(F('Вчера Грета Вдовья ушла в Вороново Поле.') === 'Грета Вдовья', 'a place is not a name');
  ok(NP.namesakeIn('Камергер Владислав Ворон встречает тебя. — Идём, — говорит Ворон.', 'Князь Ворон') === 'Камергер Владислав Ворон', 'a namesake of the prince in the text');
  ok(NP.namesakeIn('Князь Ворон смеётся. Ворон встаёт.', 'Князь Ворон') === '', 'the prince himself is no namesake');
}
// ---------------------------------------------------------------- 2. the chamberlain in the capital
{
  let st = mk('capital');
  let out = await say(st, 'Иду к камергеру', 'Камергер Владислав Ворон встречает тебя у боковой двери.\n— Король ждёт, — говорит Владислав Ворон. — Идём.\n[NPC name="Владислав Ворон" g=m age=52 role="камергер короля"]');
  ok(/Владислав Ворон встречает/.test(out) && /говорит Владислав Ворон/.test(out), 'the chamberlain keeps his name: ' + out.slice(0, 90));
  ok(met(st) === 'владислав ворон', 'only the chamberlain is met: ' + met(st));
  ok(knownNames(st).join('|') === 'Владислав Ворон' && NP.known(st)[0].role === 'камергер короля', '«Знакомые»: the chamberlain with his post, no prince: ' + knownNames(st));
  ok(cards(st).join('|') === 'Владислав Ворон', 'the meeting card is his: ' + cards(st));
  ok(!/Ворон/.test(st.engineNote || ''), 'no engine note about the name: ' + (st.engineNote || ''));
  // the next turn: «Ворон» alone is him
  out = await say(st, 'Иду за ним', 'Вы идёте по галерее.\n— Король не любит ждать, — бросает Ворон и толкает дверь.');
  ok(/бросает Ворон/.test(out) && met(st) === 'владислав ворон' && knownNames(st).indexOf('Князь Ворон') < 0, 'the next turn: «Ворон» is the chamberlain, no rename, no prince: ' + met(st) + ' / ' + out.slice(0, 80));
  out = await say(st, 'Спрашиваю Ворона, что за дело у короля', 'Ворон останавливается и смотрит на тебя.\n— Чернила, — говорит он тихо.');
  ok(/Ворон останавливается/.test(out) && knownNames(st).indexOf('Князь Ворон') < 0, 'named by the player too: still the chamberlain');
  // introduced by a short form only: the speaker is the full name in the text
  st = mk('capital');
  out = await say(st, 'Жду у двери', 'Владислав Ворон кивает тебе.\n— Идём, — говорит Ворон.');
  ok(/Владислав Ворон кивает/.test(out) && /говорит Ворон/.test(out), 'no rename of a speaker named like the prince: ' + out);
  ok(met(st) === 'владислав ворон' && knownNames(st).join('|') === 'Владислав Ворон', 'the speaker is the chamberlain: ' + met(st));
  // a namesake without a tag: nobody is brought in
  st = mk('capital');
  await say(st, 'Жду', 'Камергер Владислав Ворон встречает тебя у боковой двери и кивает.\n— Король ждёт, — говорит он.');
  ok(!st.npcMet || st.npcMet['ворон'] === undefined, 'the prince is not met where his namesake nods: ' + met(st));
}
// ---------------------------------------------------------------- 3. the prince himself
{
  let st = mk('barrows');
  await say(st, 'Подхожу к трону', 'Князь Ворон поднимается с трона из костей.\n— Ты пришла, — говорит Ворон.');
  ok(st.npcMet && st.npcMet['ворон'] !== undefined && knownNames(st).indexOf('Князь Ворон') >= 0, 'the prince where he lives is met: ' + met(st));
  st = mk('barrows'); G.CT && (st.cast = st.cast || {});
  await say(st, 'Подхожу к трону', 'Владислав Ворон, посланник короля, кланяется у входа и молчит.\nКнязь Ворон смотрит на тебя пустыми глазами.\n[NPC name="Владислав Ворон" g=m age=52 role="камергер короля"]');
  ok(st.npcMet['ворон'] !== undefined && st.npcMet['владислав ворон'] !== undefined, 'the prince next to his namesake: both are met, apart: ' + met(st));
  ok(knownNames(st).indexOf('Князь Ворон') >= 0 && knownNames(st).indexOf('Владислав Ворон') >= 0, 'both in «Знакомые»: ' + knownNames(st));
  st = mk('barrows');
  await say(st, 'Подхожу', 'Владислав Ворон кланяется.\n— Великий князь Ворон ждёт тебя, — говорит Владислав Ворон.\n[NPC name="Владислав Ворон" g=m age=52 role="камергер короля"]');
  ok(st.npcMet['ворон'] === undefined, 'the prince only spoken of, not met: ' + met(st));
}
// ---------------------------------------------------------------- 4. same first name, another surname
{
  let st = mk('gate');
  let out = await say(st, 'Подхожу к воротам', 'Грета Соколова, молодая стражница, кивает тебе.\n— Проходи, — говорит Соколова.\n[NPC name="Грета Соколова" g=f age=24 role="стражница"]');
  ok(/Грета Соколова/.test(out), 'Грета Соколова keeps her name at Грета Вдовья\'s gate: ' + out.slice(0, 80));
  ok(st.npcMet['грета'] === undefined && st.npcMet['грета соколова'] !== undefined, 'Грета Вдовья is not met, Грета Соколова is: ' + met(st));
  ok(knownNames(st).indexOf('Капитан Грета Вдовья') < 0 && knownNames(st).indexOf('Грета Соколова') >= 0, '«Знакомые»: ' + knownNames(st));
  st = mk('gate');
  await say(st, 'Подхожу к воротам', 'Капитан Грета Вдовья сплёвывает в грязь и щурится.\n— Десять золотых, — бросает Грета.');
  ok(st.npcMet['грета'] !== undefined, 'Грета Вдовья herself is still met');
  st = mk('olkhovka');
  out = await say(st, 'Подхожу к реке', 'Ян Кривой, рыбак со шрамом, кивает тебе.\n— Клюёт плохо, — говорит Ян Кривой.\n[NPC name="Ян Кривой" g=m age=40 role="рыбак"]');
  ok(st.npcMet['ян'] === undefined && knownNames(st).indexOf('Ян Мельник') < 0, 'Ян Кривой is not Ян Мельник, even in his village: ' + met(st));
}
// ---------------------------------------------------------------- 5. the far world person named bare is still moved off
{
  const st = mk('olkhovka');
  const out = await say(st, 'Осматриваюсь', 'У колодца стоит Лукиан и кивает тебе.\n— Добрый день, — говорит Лукиан.');
  ok(!/Лукиан/.test(out), '«everyone in their own place» still works for a bare far name: ' + out.slice(0, 80));
}
// ---------------------------------------------------------------- 5b. tags with the bare name mean the namesake here
{
  const st = mk('capital');
  await say(st, 'Иду к камергеру', 'Камергер Владислав Ворон встречает тебя у боковой двери.\n[NPC name="Владислав Ворон" g=m age=52 role="камергер короля"]');
  ok(NP.namesakeFor(st, 'Ворон', 'voron') === 'Владислав Ворон' && NP.namesakeFor(st, 'Князь Ворон', 'voron') === '', 'namesakeFor: «Ворон» here is the chamberlain, «Князь Ворон» the prince');
  ok(G.DT.ident(st, 'Ворон').name === 'Владислав Ворон' && G.DT.ident(st, 'Ворон').id === '', 'a death named «Ворон» here is the chamberlain\'s');
  ok(G.DT.ident(st, 'Князь Ворон').id === 'voron', 'a death named «Князь Ворон» is still the prince\'s');
  ok(G.PT.who(st, 'Ворон').name === 'Владислав Ворон' && !G.PT.who(st, 'Ворон').world, 'a companion named «Ворон» here is the chamberlain');
  const tg = G.P.target({ name: 'Ворон' }, '', st); ok(tg && !tg.id && tg.name === 'Владислав Ворон' && tg.age === 52 && tg.adult, 'a bond named «Ворон» here: the chamberlain, adult: ' + JSON.stringify(tg));
  const v = G.P.validate(st, G.P.parse('x\n[NPC name="Ворон" rel=+1]').tags);
  ok(!v.apply.some(x => x.k === 'npc' && x.id === 'voron') && v.apply.some(x => x.k === 'minor' && x.name === 'Владислав Ворон'), 'a relation tag «Ворон» here goes to the chamberlain: ' + JSON.stringify(v.apply));
  const v2 = G.P.validate(st, G.P.parse('x\n[NPC id=voron rel=+1]').tags);
  ok(v2.apply.some(x => x.k === 'npc' && x.id === 'voron'), 'a tag by the prince\'s id is his');
  const s2 = mk('barrows');
  ok(G.DT.ident(s2, 'Ворон').id === 'voron' && G.PT.who(s2, 'Ворон').world === 'voron', 'with no namesake about, «Ворон» is the prince');
}
// ---------------------------------------------------------------- 6. old saves
{
  const st = mk('capital'); st.turn = 4;
  const tx = 'Камергер Владислав Ворон встречает тебя у боковой двери.';
  st.log.push({ t: 'dm', s: tx, chips: [] }, { t: 'npc', alias: 'ворон', name: 'Князь Ворон', role: 'древний курганный князь' });
  st.npcMet = { 'ворон': 3 }; st.npcMeta = { 'ворон': { name: 'Владислав Ворон', role: 'камергер короля' } };
  st.minor = st.minor || {}; st.minor['Владислав Ворон'] = { note: 'камергер короля', rel: 0, bond: 0, age: 52, g: 'm', node: 'capital' };
  st.talk = st.talk || {}; st.talk.cur = { al: 'ворон', name: 'Владислав Ворон', region: 'capital', t: 4 }; st.talk.log = { 'ворон': [{ t: 4, s: 'о чернилах' }] };
  const s2 = G.DM.migrate(JSON.parse(JSON.stringify(st)));
  ok(s2.npcMet['ворон'] === undefined && s2.npcMet['владислав ворон'] === 3, 'old save: the meeting moves to the chamberlain: ' + met(s2));
  ok(knownNames(s2).indexOf('Князь Ворон') < 0 && knownNames(s2).indexOf('Владислав Ворон') >= 0, 'old save: «Знакомые» without the prince: ' + knownNames(s2));
  const c = s2.log.filter(x => x.t === 'npc')[0];
  ok(c && c.name === 'Владислав Ворон' && c.alias === 'владислав ворон', 'old save: the card is his: ' + JSON.stringify(c));
  ok(s2.talk.cur.al === 'владислав ворон' && s2.talk.log['владислав ворон'] && !s2.talk.log['ворон'], 'old save: the talk is his');
  // once more: nothing changes
  const s3 = G.DM.migrate(JSON.parse(JSON.stringify(s2)));
  ok(JSON.stringify(s3.npcMet) === JSON.stringify(s2.npcMet) && JSON.stringify(s3.npcMeta) === JSON.stringify(s2.npcMeta), 'healing is done once');
  // the prince really met too: his meeting stays
  const s4 = JSON.parse(JSON.stringify(st)); s4.met = { voron: 1 };
  const s5 = G.DM.migrate(s4);
  ok(s5.npcMet['ворон'] === 3 && s5.npcMet['владислав ворон'] === 3, 'old save where the prince was met as well: both stay: ' + met(s5));
  // a save with the prince only: untouched
  const s6 = mk('barrows'); s6.npcMet = { 'ворон': 2 }; s6.npcMeta = { 'ворон': { name: 'Князь Ворон', role: 'древний курганный князь' } };
  const s7 = G.DM.migrate(JSON.parse(JSON.stringify(s6)));
  ok(s7.npcMet['ворон'] === 2 && s7.npcMeta['ворон'].name === 'Князь Ворон', 'a save with the prince himself is untouched');
}
console.log(bad ? 'V0911 FAILED ' + bad + '/' + n : 'V0911 OK ' + n + ' checks');
process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crash', e && e.stack); process.exit(1); });
