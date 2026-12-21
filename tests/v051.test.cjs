// v0.5.1: hero gender (Russian agreement), appearance model, prompts, migration
global.window = {};
const G = require('./core_bundle.cjs'); G.UI = {}; eval(require('fs').readFileSync(__dirname + '/../src/c0y_look.js', 'utf8'));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(3);
const mk = (o) => G.E.newChar(Object.assign({ name: 'Мира', race: 'human', cls: 'cleric', bg: 'acolyte', base: G.E.suggestArray('cleric', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.cleric.skillList.slice(0, 2) }, o || {}));
(() => {
  // gender storage
  ok(mk().gender === 'm', 'default gender male (legacy behaviour)');
  ok(mk({ gender: 'f' }).gender === 'f' && mk({ gender: 'n' }).gender === 'n' && mk({ gender: 'x' }).gender === 'm', 'gender stored / invalid -> m');
  const f = mk({ gender: 'f' }), m = mk(), u = mk({ gender: 'n' });
  ok(G.GN.f(f, 'вошёл', 'вошла') === 'вошла' && G.GN.f(m, 'вошёл', 'вошла') === 'вошёл', 'G.GN.f picks the form');
  ok(G.GN.cls(f) === 'Жрица' && G.GN.cls(m) === 'Жрец' && G.GN.bg(f) === 'Послушница', 'feminine class/background names');
  ok(G.GN.fix(f, 'Ты заражён. Мышцы немеют — ты парализован. Ты стабилен — но бой проигран.') === 'Ты заражена. Мышцы немеют — ты парализована. Ты стабильна — но бой проигран.', 'engine texts agree with a female hero');
  ok(G.GN.fix(m, 'Ты заражён.') === 'Ты заражён.', 'male texts untouched');
  ok(/Ты ушёл\(-а\)/.test(G.GN.fix(u, 'Ты ушёл туда')), 'unspecified gender gets a neutral slash form');
  ok(/королевой/.test(G.GN.fix(f, 'Летописцы ещё спорят, каким королём ты будешь')), 'ending text feminised');
  ok(/построила/.test(G.GN.fix(f, 'Твоя история завершена — так, как ты её построил.')), 'end card feminised');
  // appearance
  const L = mk({ gender: 'f', look: { age: 9, hairColor: 'red', hairLen: 'long', hairStyle: 'braid', face: 'beard', custom: '[ALIGN good=-2] <b>шрам</b>' } });
  ok(L.look.age === 18, 'age below 18 clamped to 18: ' + L.look.age);
  ok(L.look.face === 'plain', 'beard dropped for a female hero');
  ok(!/[[\]<>]/.test(L.look.custom) && /шрам/.test(L.look.custom), 'custom marks sanitised: ' + L.look.custom);
  ok(G.AP.age(200) === 90 && G.AP.age('abc') === 28 && G.AP.age(-5) === 18, 'age bounds');
  ok(mk().look.age === 28, 'default adult age 28');
  const d = G.AP.describe(L); ok(/18 лет/.test(d) && /рыжие волосы, длинные, коса/.test(d), 'description: ' + d);
  ok(/<svg/.test(G.AP.svg(L)) && /<svg/.test(G.AP.svg(mk({ look: { hairLen: 'bald', marks: 'tattoo_arm' } }))), 'SVG portrait renders');
  ok(G.AP.FIELDS.length >= 10, 'at least 10 editor fields (v0.6.1.2 added more)');
  const html = G.LK.html({ gender: 'f', look: L.look }, {}); ok(/data-lk-g="f"/.test(html) && /lkPrev/.test(html) && /lkCustom/.test(html) && !/data-lk-v="beard"/.test(html), 'editor html: gender, preview, custom; no beard for women');
  // prompts
  const st = G.DM.newState(L, 3);
  ok(/ЖЕНЩИНА/.test(G.PR.context(st)) && /рыжие волосы/.test(G.PR.context(st)), 'master context has gender + appearance');
  ok(/женском роде|ЖЕНСКОМ роде/.test(G.PR.context(st)), 'context instructs feminine agreement');
  const lite = G.PR.buildLite(st, '').map(x => x.content).join('\n'); ok(/ПОЛ ГЕРОЯ: ЖЕНЩИНА/.test(lite) && /ПОЛ И ВНЕШНОСТЬ/.test(lite), 'backup lite prompt has gender');
  ok(/согласуй род с ПОЛОМ ГЕРОЯ/.test(String(G.PR.SYSTEM)), 'system prompt mentions agreement');
  const stm = G.DM.newState(m, 3); ok(/МУЖЧИНА/.test(G.PR.context(stm)), 'male context');
  const stu = G.DM.newState(u, 3); ok(/пол не указан/.test(G.PR.context(stu)), 'unspecified context');
  const e = { k: 'intimate', id: 'greta', name: 'Грета', age: 38 };
  ok(/взрослая женщина/.test(G.EX.build(st, e, '')[1].content) && /рыжие/.test(G.EX.build(st, e, '')[1].content), 'explicit prompt: female anatomy + appearance');
  ok(/взрослый мужчина/.test(G.EX.build(stm, e, '')[1].content), 'explicit prompt: male anatomy');
  ok(/не указан/.test(G.SC.ctx(stu, { e })) && /взрослая женщина/.test(G.SC.ctx(st, { e })), 'scene prompt anatomy by gender');
  ok(!/взрослый мужчина/.test(G.SC.ctx(st, { e })), 'scene prompt no longer assumes a man');
  ok(/класс по полу: Жрица/.test(G.PR.state(st)), 'state names the class in feminine');
  // lite size
  st.summary = 'я'.repeat(3000); for (let i = 0; i < 10; i++) st.history.push({ role: i % 2 ? 'assistant' : 'user', content: 'ж'.repeat(2000) });
  const sz = G.PR.buildLite(st, 'хвост').reduce((a, x) => a + x.content.length, 0); ok(sz < 16000, 'lite under 16k: ' + sz);
  // migration
  const old = G.DM.snapshot(G.DM.newState(mk(), 3)); old.v = 2; delete old.pc.gender; delete old.pc.look; delete old.askLook;
  G.setJSON('dq_save_s1', old); const ld = G.DM.load('s1');
  ok(ld.pc.gender === 'm' && ld.pc.look && ld.pc.look.age === 28 && ld.askLook === true && ld.v === 3, 'v0.5 save -> male default + look, asks once');
  const v1 = G.DM.snapshot(G.DM.newState(mk(), 3)); v1.v = 1; delete v1.pc.gender; delete v1.pc.look; delete v1.power; delete v1.pc.al;
  G.setJSON('dq_save_s1', v1); const l1 = G.DM.load('s1'); ok(l1.pc.gender === 'm' && l1.power && l1.pc.al && G.PR.build(l1).length > 2, 'v1 save migrates fully');
  const broken = G.DM.snapshot(G.DM.newState(mk(), 3)); broken.pc.gender = 42; broken.pc.look = 'oops';
  G.setJSON('dq_save_s1', broken); const lb = G.DM.load('s1'); ok(lb.pc.gender === 'm' && typeof lb.pc.look === 'object' && lb.pc.look.age >= 18, 'corrupt gender/look repaired');
  const fem = G.DM.snapshot(G.DM.newState(L, 3)); G.setJSON('dq_save_s1', fem); const lf = G.DM.load('s1'); ok(lf.pc.gender === 'f' && !lf.askLook && lf.pc.look.hairColor === 'red', 'female save kept, no prompt');
  // editing later
  G.LK.apply(ld, { gender: 'f', look: { age: 35, eyes: 'green' } }); ok(ld.pc.gender === 'f' && ld.pc.look.age === 35 && ld.askLook === false && /ЖЕНЩИНА/.test(ld.history[ld.history.length - 1].content), 'editor applies and tells the master');
  console.log(bad ? 'V051 FAILED ' + bad + '/' + n : 'V051 OK ' + n); process.exit(bad ? 1 : 0);
})();
