// v0.5.6 live check (real Gemini chain): trivial inputs get no dice, wares question buys nothing, explicit buy works, risky action waits for the button, cancel changes nothing, trade opens. Never prints keys.
const shim = require('./native_shim.cjs'); const G = require('./core_bundle.cjs'); const { hooks } = require('./botlib.cjs')(G);
(async () => {
  G.setSeed(56); G.setJSON('dq_unc', true); shim.install();
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'rogue', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 4) });
  const st = G.DM.newState(pc, 56); st.region = 'lower'; st.turn = 6; st.visited.lower = 1; pc.gold = 200;
  const tags = []; const orig = G.P.validate; G.P.validate = function (s, t) { const v = orig.apply(this, arguments); t.forEach(x => tags.push(x.raw.slice(0, 100))); return v; };
  const H = () => { const h = hooks(); h.autoRoll = false; return h; };
  const res = []; const rolls = () => st.log.filter(l => l.t === 'roll').length;
  const step = async (name, text, fn) => { const g = st.pc.gold, n = st.pc.inv.reduce((a, i) => a + i.qty, 0), r0 = rolls(), t0 = tags.length; let r; try { r = fn ? await fn() : await G.DM.player(st, text, H()); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
    const last = st.log.filter(l => l.t === 'dm').slice(-1)[0]; res.push({ name, ok: !!(r && r.ok), err: r && r.error ? String(r.error).slice(0, 80) : undefined, pending: !!st.pendingRoll, card: st.pendingRoll ? G.AG.card(st) : null, rolled: rolls() - r0, gold: st.pc.gold - g, items: st.pc.inv.reduce((a, i) => a + i.qty, 0) - n, shop: st.shopOpen || null, tags: tags.slice(t0), dm: last ? last.s.slice(0, 220) : '' }); };
  await step('approach', 'Подхожу к кожевнику Збыху.');
  await step('wares (registered merchant)', 'Что есть на продажу?'); if (st.shopOpen) G.TR.close(st, st.shopOpen);
  st.region = 'mire'; st.visited.mire = 1;
  await step('wares (wandering merchant)', 'Подхожу к бродячему торговцу у костра и спрашиваю, что есть на продажу.');
  await step('explicit buy', 'Покупаю у него зелье лечения.'); if (st.shopOpen) G.TR.close(st, st.shopOpen);
  st.region = 'lower';
  await step('risky', 'Пытаюсь незаметно срезать кошелёк у пьяного купца.');
  if (st.pendingRoll) await step('button', null, () => G.DM.rollPending(st, H()));
  const snap = JSON.stringify({ g: st.pc.gold, hp: st.pc.hp, xp: st.pc.xp, inv: st.pc.inv.length, t: st.turn, l: st.log.length });
  if (st.combat) { st.combat = null; res.push({ name: 'combat after failed theft ended by the test harness' }); }
  await step('risky 2', 'Пытаюсь вскрыть отмычкой замок на задней двери лавки.');
  if (st.pendingRoll) { await step('cancel', null, async () => ({ ok: G.DM.cancelPending(st) })); res[res.length - 1].unchanged = JSON.stringify({ g: st.pc.gold, hp: st.pc.hp, xp: st.pc.xp, inv: st.pc.inv.length, t: st.turn, l: st.log.length }) === snap; }
  G.P.validate = orig;
  console.log(JSON.stringify({ res, agency: st.agency || [] }, null, 1));
  process.exit(0);
})();
