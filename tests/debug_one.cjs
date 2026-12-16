const G = require('./core_bundle.cjs');
const { combatBot } = require('./botlib.cjs')(G);
G.LLM.mock = (m) => G.MOCK.reply(m);
G.setSeed(202);
const pc = G.E.newChar({ name: 'Бот', race: 'human', cls: 'fighter', bg: 'deserter', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: ['athletics', 'perception'] });
const st = G.DM.newState(pc, 1);
let lastLog = [];
const hooks = { llm: (m, o) => G.LLM.chat(m, o), onCombat: async (s) => { const before = s.pc.hp; combatBot(s); lastLog = s.combat.log.map(l => l.s); console.log('COMBAT', s.combat.enemies.map(e => e.key).join(','), 'hp', before, '->', s.pc.hp, s.combat.result, 'ms', G.W.currentMilestone(s).id); }, onRoll: async () => {} };
(async () => { for (let t = 1; t < 60 && !st.ended; t++) { await G.DM.player(st, st.actions[t % st.actions.length], hooks); if (st.pc.dead) break; }
  console.log('ended', st.ended, 'lvl', st.pc.lvl, st.pc.hp); console.log(lastLog.slice(-25).join('\n'));
  console.log(st.log.slice(-6).map(l => l.t + ': ' + (l.s||'').slice(0, 120) + (l.chips ? ' ' + l.chips.join(',') : '')).join('\n')); })();
