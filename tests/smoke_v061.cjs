// v0.6.1 smoke: many zone fights with the combat bot. Checks that every fight ends, zones stay in range, no exceptions, and reports outcomes.
global.window = {};
const G = require('./core_bundle.cjs');
const { combatBot } = require('./botlib.cjs')(G);
const N = +(process.argv[2] || 600);
const CLS = Object.keys(G.R.CLASSES);
const SETS = [['zombie', 'zombie'], ['ghoul'], ['bandit', 'bandit', 'thug'], ['skeleton', 'skeleton'], ['wolf', 'wolf'], ['cultist', 'fanatic'], ['shadow'], ['guard', 'veteran'], ['ogre'], ['captain', 'bandit'], ['wight', 'zombie'], ['court_mage', 'royal_guard'], ['troll'], ['assassin']];
let n = 0, bad = 0, errs = 0; const res = {}, byCls = {}, feats = { oa: 0, oaHero: 0, parry: 0, shield: 0, conc: 0, retreat: 0, ready: 0, dash: 0, ranged: 0 };
const fail = (m) => { bad++; if (bad < 15) console.log('FAIL', m); };
for (let i = 0; i < N; i++) {
  G.setSeed(1000 + i); const cls = CLS[i % CLS.length], set = SETS[i % SETS.length], lvl = 1 + (i % 12);
  try {
    const c = G.E.newChar({ name: 'Тест', race: ['human', 'elf', 'dwarf', 'halforc', 'tiefling', 'dragonborn', 'halfling', 'gnome'][i % 8], cls, bg: 'deserter', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, G.R.CLASSES[cls].skillN) });
    const st = G.DM.newState(c, 1000 + i); while (st.pc.lvl < lvl) G.E.levelUp(st.pc); st.pc.hp = st.pc.hpMax;
    const keys = set.filter(k => G.R.MONSTERS[k] && (G.R.MONSTERS[k].cr || 0) <= Math.max(1, lvl));
    G.C.start(st, keys.length ? keys : ['zombie'], {});
    const cb = st.combat; let guard = 0;
    const logs = cb.log;
    combatBot(st);
    n++;
    if (!cb.over) fail('not over ' + cls + ' ' + set);
    cb.enemies.forEach(e => { if (!(e.zone >= 0 && e.zone <= 3)) fail('zone out of range ' + e.zone); if (isNaN(e.hp)) fail('NaN enemy hp'); });
    if (isNaN(st.pc.hp)) fail('NaN hero hp');
    const txt = logs.map(l => l.s).join('\n');
    if (/атака по возможности/.test(txt)) feats.oa++; if (/Атака по возможности:/.test(txt)) feats.oaHero++; if (/парирует/.test(txt)) feats.parry++; if (/«Щит»/.test(txt)) feats.shield++; if (/Концентрация/.test(txt)) feats.conc++; if (/отступает|разрывает дистанцию/.test(txt)) feats.retreat++; if (/Рывок|рывком/.test(txt)) feats.dash++; if (/издалека/.test(txt)) feats.ranged++;
    if (/undefined|NaN/.test(txt)) fail('bad text in log: ' + (txt.match(/.*(undefined|NaN).*/) || [''])[0].slice(0, 160));
    const r = cb.result; res[r] = (res[r] || 0) + 1; byCls[cls] = byCls[cls] || { win: 0, n: 0 }; byCls[cls].n++; if (r === 'victory' || r === 'routed' || r === 'talked') byCls[cls].win++;
    const fin = G.C.finish(st); if (!/^Итог боя/.test(fin.summary)) fail('summary');
  } catch (e) { errs++; bad++; if (errs < 8) console.log('ERR', cls, set.join(','), lvl, e.stack.split('\n').slice(0, 4).join(' | ')); }
}
console.log('results', JSON.stringify(res)); console.log('features', JSON.stringify(feats));
console.log('win rate by class', Object.keys(byCls).map(k => k + ' ' + Math.round(100 * byCls[k].win / byCls[k].n) + '%').join(', '));
console.log(bad ? 'SMOKE_V061 FAILED ' + bad + '/' + n + ' (errors ' + errs + ')' : 'SMOKE_V061 OK ' + n + ' fights'); process.exit(bad ? 1 : 0);
