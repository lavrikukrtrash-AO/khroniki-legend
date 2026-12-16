const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
G.LLM.mock = (m) => G.MOCK.reply(m);
G.setSeed(4 * 101 + 7);
const pc = G.E.newChar({ name: 'Бот', race: 'human', cls: 'warlock', bg: Object.keys(G.R.BACKGROUNDS)[0], base: G.E.suggestArray('warlock', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.warlock.skillList.slice(0, 2) });
const st = G.DM.newState(pc, 4);
(async () => { for (let t = 1; t < 30 && !st.ended; t++) { const ms = G.W.currentMilestone(st); let txt = st.actions[t % st.actions.length]; if (st.pc.hp < st.pc.hpMax * 0.5) txt = 'делаю привал и отдыхаю';
 const r = await G.DM.player(st, txt, hooks()); console.log(t, ms.id, st.region, 'lvl', st.pc.lvl, 'xp', st.pc.xp, 'hp', st.pc.hp + '/' + st.pc.hpMax, '|', txt.slice(0, 25), '|', st.log.filter(l => l.t === 'sys').slice(-1).map(l => l.s.slice(0, 80)).join('')); } })();
