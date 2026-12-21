// Automated playthroughs with the mock DM: several seeds x classes must reach an ending of the «Пепельный мор» line (v0.6.2d: it no longer ends the game).
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
G.LLM.mock = (m) => G.MOCK.reply(m);
const classes = Object.keys(G.R.CLASSES), races = Object.keys(G.R.RACES), bgs = Object.keys(G.R.BACKGROUNDS);
const scripted = ['подхожу к капитану и пытаюсь уговорить пропустить', 'крадусь вдоль стены к трубе', 'говорю стражнику, что я лекарь', 'атакую мародёра', 'я решил обоссать дракона', 'возвращаюсь снова к Грете', 'делаю привал и отдыхаю'];
(async () => {
  let reached = 0, deaths = 0, runs = 0, totalTurns = 0, stats = [];
  for (let seed = 1; seed <= 4; seed++) for (const cls of classes) {
    G.setSeed(seed * 101 + cls.length); runs++;
    const race = races[(seed + cls.length) % races.length], bg = bgs[(seed * 3 + cls.length) % bgs.length];
    const pc = G.E.newChar({ name: 'Бот ' + seed, race, cls, bg, base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, G.R.CLASSES[cls].skillN) });
    const st = G.DM.newState(pc, seed);
    let t = 0;
    const fin = () => st.ended || (st.flags.plague_end ? 'ql_plague:' + st.flags.plague_end : '');
    while (!fin() && t < 120) {
      t++;
      const ms = G.W.currentMilestone(st);
      let txt = (t % 5 === 0) ? scripted[(t / 5 + seed) % scripted.length] : (st.actions[(t + seed) % st.actions.length] || 'осматриваюсь');
      if (st.pc.hp < st.pc.hpMax * 0.5) txt = 'делаю привал и отдыхаю';
      if (ms.id === 'm5_cathedral' && st.region !== 'catacombs' && (st.pc.lvl < 5 || st.pc.hp < st.pc.hpMax)) { if (st.pc.lvl < 5) G.E.addXP(st.pc, G.R.XP[4] - st.pc.xp + 1); G.E.longRest(st.pc); } // the mock advances the plot far faster than a human: stand-in for grinding side content
      if (ms.id === 'm5_cathedral' && st.region === 'catacombs' && st.pc.hp >= st.pc.hpMax * 0.8 && (st.pc.lvl >= 5 || t > 60)) txt = 'атакую Сильвестра у купели';
      const r = await G.DM.player(st, txt, hooks());
      if (!r.ok) { console.log('turn fail', r.error); break; }
      if (st.pc.dead && !st.ended) st.ended = 'fallen';
      // the engine must never exceed caps
      if (st.pc.lvl > 5 || st.pc.gold > 2000) { console.log('CAP VIOLATION', st.pc.lvl, st.pc.gold); process.exit(1); }
    }
    totalTurns += t;
    if (st.ended === 'fallen') deaths++; else if (st.flags.plague_end && !st.ended) { reached++; const pq = st.quests[G.QL.plagueKey(st)]; if (!pq || pq.state !== 'done' || !pq.qlPaid) { console.log('PLAGUE LINE NOT CLOSED', JSON.stringify(pq)); process.exit(1); } }
    stats.push(cls + '/' + race + ' s' + seed + ': ' + (fin() || 'NO END') + ' turns=' + t + ' lvl=' + st.pc.lvl + ' hp=' + st.pc.hp + '/' + st.pc.hpMax + ' repairs=' + (st.repairs || 0) + ' journal=' + st.journal.length);
  }
  console.log(stats.join('\n'));
  console.log('runs', runs, 'line endings', reached, 'deaths', deaths, 'avg turns', Math.round(totalTurns / runs), 'mock calls', G.MOCK.calls);
  const okRate = (reached + deaths) === runs && reached >= runs * 0.6;
  console.log(okRate ? 'PLAYTHROUGH OK' : 'PLAYTHROUGH FAIL');
  process.exit(okRate ? 0 : 1);
})();
