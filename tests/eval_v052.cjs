// v0.5.2 live check: the real master chain must not offer suggested replies. Never prints keys.
const fs = require('fs');
const shim = require('./native_shim.cjs');
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const OPT = /\[ACTIONS|(?:^|\n)\s*(?:\d{1,2}[).]|[-•*])\s+\S|вариант[ыа]?\s*(?:действий|ответов)?\s*:|\?\s*(?:1[).]|а[).])/i;
(async () => {
  G.setSeed(5); G.setJSON('dq_unc', true); shim.install();
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: 'deserter', gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, G.R.CLASSES.fighter.skillN) });
  const st = G.DM.newState(pc, 5);
  const h = hooks(); const orig = h.llm; const raw = [];
  if (orig) h.llm = async (...a) => { const r = await orig(...a); if (r && r.text) raw.push(r.text); return r; };
  const turns = ['Подхожу к капитану у ворот и спрашиваю, сколько стоит пропуск', 'Отворачиваюсь от капитана и сажусь рядом с мальчишкой с пеплом', 'Что у тебя в мешке? Покажи'];
  const md = ['# Eval v0.5.2: no suggested replies (live master chain)', ''];
  let badTurns = 0;
  md.push('> Начало:', '', st.log.filter(l => l.t === 'dm').map(l => l.s).join('\n'), '');
  if (OPT.test(st.log.filter(l => l.t === 'dm').map(l => l.s).join('\n'))) badTurns++;
  for (const t of turns) {
    const n0 = st.log.length; raw.length = 0;
    const r = await G.DM.player(st, t, h);
    const shown = st.log.slice(n0).filter(l => l.t === 'dm').map(l => l.s).join('\n');
    const rawHas = raw.some(x => OPT.test(x)), shownHas = OPT.test(shown), sug = (st.actions || []).length;
    if (shownHas || sug || !r.ok) badTurns++;
    md.push('> Игрок: ' + t, '', shown, '', '— подсказки в состоянии: ' + sug + ' · список вариантов в сыром ответе модели: ' + (rawHas ? 'да' : 'нет') + ' · в показанном тексте: ' + (shownHas ? 'да' : 'нет') + ' · ok: ' + !!r.ok, '');
  }
  md.push('**Ходов с вариантами ответа:** ' + badTurns + ' · модели: ' + [...new Set((st.log || []).map(l => l.model).filter(Boolean))].join(', '));
  fs.writeFileSync(__dirname + '/../design/EVAL-v052-no-options.md', md.join('\n'));
  console.log(md.join('\n'));
  process.exit(0);
})();
