// v0.5.7 live check (real Gemini chain): travel between places by the engine, narration of arrival, rations/day, no recap leak,
// venue + keeper continuity on return, NPC registry. Never prints keys.
const shim = require('./native_shim.cjs'); const G = require('./core_bundle.cjs'); const { hooks } = require('./botlib.cjs')(G);
(async () => {
  G.setSeed(57); G.setJSON('dq_unc', true); shim.install();
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 57); st.region = 'lower'; st.turn = 6; st.visited.lower = 1; G.E.addItem(pc, 'rations', 6, true);
  const H = () => hooks();
  const LEAK = /Часы мора|Угроза:|(^|\n)\s*Герой [а-яё]+/;
  const res = [];
  const snap = (name, r) => { const last = st.log.filter(l => l.t === 'dm').slice(-1)[0]; const dm = last ? last.s : ''; res.push({ name, ok: !!(r && r.ok), err: r && r.error ? String(r.error).slice(0, 80) : undefined, region: st.region, place: st.place || null, day: st.day, rations: G.TV.rations(st.pc), hp: st.pc.hp, combat: !!st.combat, leak: LEAK.test(dm), venues: (st.venues[G.MAP.here(st)] || []).map(v => v.name + (v.keeper ? '/' + v.keeper : '')), dm: dm.slice(0, 260) }); };
  const turn = async (name, text) => { let r; try { r = await G.DM.player(st, text, H()); } catch (e) { r = { ok: false, error: String(e.message || e) }; } if (st.pendingRoll) { try { await G.DM.rollPending(st, H()); } catch (e) {} } snap(name, r); };
  const travel = async (name, dest) => { let r; try { r = await G.TV.go(st, dest, H()); } catch (e) { r = { ok: false, error: String(e.message || e) }; } if (st.combat) { st.combat = null; res.push({ name: 'travel encounter: combat ended by the harness' }); } snap(name, r); };
  await turn('tavern', 'Захожу в трактир «Ржавый крюк» в Нижнем городе, сажусь у стойки и спрашиваю трактирщика, как его зовут.');
  const keeper0 = (G.CT.list(st, 'velgrad').find(v => /Ржавый крюк/.test(v.name)) || {}).keeper || null;
  await turn('ask', 'Спрашиваю его, что слышно о дороге на запад.');
  await travel('travel 1: Вельград → Бродище', 'brodishche');
  await turn('look around Бродище', 'Осматриваюсь у переправы и спрашиваю паромщицу, как её зовут.');
  await travel('travel 2: Бродище → Беловодье', 'belovodye');
  await turn('look around Беловодье', 'Иду на рынок и осматриваюсь.');
  await travel('travel 3: Беловодье → Вельград', 'velgrad');
  await turn('return to tavern', 'Возвращаюсь в «Ржавый крюк» и киваю трактирщику.');
  const v1 = G.CT.list(st, 'velgrad').find(v => /Ржавый крюк/.test(v.name)) || {};
  const saved = JSON.parse(JSON.stringify(st)); const st2 = G.DM.migrate(saved);
  console.log(JSON.stringify({ res, keeperFirst: keeper0, keeperOnReturn: v1.keeper || null, returnMentionsVenue: /Ржав[а-яё]* крюк/.test(res[res.length - 1].dm), castVelgrad: (st.cast && st.cast.velgrad || []).map(c => c.name + ':' + (c.role || '')).slice(0, 8), afterSaveSameKeeper: ((G.CT.list(st2, 'velgrad').find(v => /Ржавый крюк/.test(v.name)) || {}).keeper || null) === (v1.keeper || null), mapLog: (st.mapLog || []).slice(-6), ctLog: (st.ctLog || []).slice(-6), agency: (st.agency || []).slice(-6) }, null, 1));
  process.exit(0);
})();
