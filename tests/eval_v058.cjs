// v0.5.8 live check (real Gemini chain): a quest hands an item over; after the hand-over the item must be gone, the reward stays. Never prints keys.
const shim = require('./native_shim.cjs'); const G = require('./core_bundle.cjs'); const { hooks } = require('./botlib.cjs')(G);
(async () => {
  G.setSeed(58); G.setJSON('dq_unc', true); shim.install();
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 58); st.region = 'lower'; st.turn = 6; st.visited.lower = 1;
  const tags = []; const orig = G.P.validate; G.P.validate = function (s, t) { const v = orig.apply(this, arguments); t.forEach(x => tags.push(x.raw.slice(0, 140))); return v; };
  const H = () => hooks(); const res = [];
  const custom = () => st.pc.inv.filter(i => !G.R.ITEMS[i.id]).map(i => i.name + (i.quest ? ' [квест:' + i.quest + ']' : ''));
  const step = async (name, text) => { const t0 = tags.length, g = st.pc.gold; let r; try { r = await G.DM.player(st, text, H()); } catch (e) { r = { ok: false, error: String(e.message || e) }; } if (st.pendingRoll) { try { await G.DM.rollPending(st, H()); } catch (e) {} } if (st.combat) st.combat = null;
    const last = st.log.filter(l => l.t === 'dm').slice(-1)[0]; res.push({ name, ok: !!(r && r.ok), err: r && r.error ? String(r.error).slice(0, 80) : undefined, tags: tags.slice(t0), custom: custom(), quests: Object.keys(st.quests).map(k => k + ':' + st.quests[k].state), gold: st.pc.gold - g, dm: last ? last.s.slice(0, 300) : '' }); };
  await step('quest given', 'Подхожу к брату Ансельму у ворот собора и прошу дать мне поручение. Я согласен отнести его запечатанное письмо Марте в трактир «Висельный гусь».');
  if (!custom().length) { G.P.apply(st, G.P.validate(st, G.P.parse('[QUEST add=anselm_letter title="Отнести письмо Ансельма Марте"]\n[ITEM +"Запечатанное письмо Ансельма" desc="Письмо для Марты Беззубой"]').tags)); res.push({ name: 'fallback: the master did not hand out an item, engine-seeded', custom: custom(), quests: Object.keys(st.quests).map(k => k + ':' + st.quests[k].state) }); }
  await step('walk', 'Иду в трактир «Висельный гусь» и подхожу к стойке.');
  await step('hand over', 'Достаю запечатанное письмо Ансельма и отдаю его Марте. Жду, что она скажет.');
  const mid = custom();
  if (!Object.keys(st.quests).some(k => st.quests[k].state === 'done') && mid.length) { await step('follow-up', 'Марта читает письмо. Я прошу у неё награду за доставку и благодарю.'); }
  G.P.validate = orig;
  console.log(JSON.stringify({ res, finalCustom: custom(), quests: st.quests, journal: st.journal.filter(j => /Отдано|Убрано/.test(j.s)).map(j => j.s) }, null, 1));
  process.exit(0);
})();
