// v0.5.5 live check (real Gemini chain): checks teach skills, master items carry a desc, the master context lists skills/feats. Never prints keys.
const shim = require('./native_shim.cjs'); const G = require('./core_bundle.cjs'); const { hooks } = require('./botlib.cjs')(G);
(async () => {
  G.setSeed(55); G.setJSON('dq_unc', true); shim.install();
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'rogue', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 4) });
  const st = G.DM.newState(pc, 55); st.region = 'lower'; st.turn = 6; st.visited.lower = 1;
  const turns = ['Я крадусь вдоль стены к лавке старьёвщика, стараясь остаться незамеченным для стражи.', 'Осматриваю лавку: ищу что-нибудь необычное, что можно было бы забрать себе.', 'Пытаюсь убедить старьёвщика отдать мне вон тот странный ключ за пару монет.', 'Прислушиваюсь, не идёт ли кто сзади.'];
  const tags = []; const orig = G.P.validate; G.P.validate = function (s, t) { const v = orig.apply(this, arguments); t.forEach(x => tags.push(x.raw.slice(0, 120))); return v; };
  const sub = st.pc.sk.prac; const out = [];
  for (const t of turns) { const r = await G.DM.player(st, t, hooks()); out.push({ ok: r.ok, rolls: st.log.filter(l => l.t === 'roll').length }); }
  G.P.validate = orig;
  const items = st.pc.inv.filter(i => !G.R.ITEMS[i.id]).map(i => ({ name: i.name, desc: i.desc }));
  console.log(JSON.stringify({ turns: out, practice: sub, news: st.pc.sk.news, itemTags: tags.filter(x => /ITEM/.test(x)), custom: items, ctx: /черты/.test(JSON.stringify(G.PR.build(st))) }, null, 1));
  process.exit(0);
})();
