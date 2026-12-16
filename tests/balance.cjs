const G = require('./core_bundle.cjs');
const { combatBot } = require('./botlib.cjs')(G);
const lvl = +(process.argv[2] || 3), foes = (process.argv[3] || 'boss_silvestr').split(',');
let sample = null;
for (const cls of Object.keys(G.R.CLASSES)) {
  let win = 0, N = 200;
  for (let i = 0; i < N; i++) {
    G.setSeed(i * 7 + 1);
    const pc = G.E.newChar({ name: 'B', race: 'human', cls, bg: 'deserter', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) });
    G.E.addXP(pc, G.R.XP[lvl - 1]); pc.hp = pc.hpMax;
    const st = G.DM.newState(pc, 1); st.milestones.m4_truth = 1;
    G.C.start(st, foes, {}); combatBot(st);
    if (['victory', 'routed', 'talked'].includes(st.combat.result)) win++;
    if (!sample && cls === 'fighter') sample = st.combat.log.map(l => l.s).slice(0, 30).join('\n');
  }
  console.log(cls, 'lvl', lvl, 'vs', foes.join('+'), 'win', Math.round(100 * win / N) + '%');
}
if (process.argv[4]) console.log(sample);
