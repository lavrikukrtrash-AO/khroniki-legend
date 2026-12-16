// v0.6.1 live check (real master chain): zone combat started by the master, typed zone commands mid-fight, and the narration after the engine summary.
// Prints only replies, tags and engine facts. Never prints keys.
const shim = require('./native_shim.cjs'); const G = require('./core_bundle.cjs'); const { hooks, combatBot } = require('./botlib.cjs')(G);
(async () => {
  G.setSeed(61); G.setJSON('dq_unc', true); shim.install(); G.SK.manual = false;
  const BG = Object.keys(G.R.BACKGROUNDS)[0]; const out = [];
  const run = async (label, pc, steps, typedSeq) => {
    const st = G.DM.newState(pc, 61); st.region = 'lower'; st.turn = 6; st.visited.lower = 1;
    const tags = []; const orig = G.P.validate; G.P.validate = function (s, t) { const v = orig.apply(this, arguments); t.forEach(x => tags.push(x.raw.slice(0, 140))); return v; };
    const res = [];
    for (const [name, text] of steps) {
      const t0 = tags.length; let fight = null;
      const onCombat = async (s2) => { const cb = s2.combat; const typed = [];
        if (typedSeq) for (const cmd of typedSeq) { if (cb.over || s2.pc.hp <= 0) break; const r = G.C.typed(s2, cmd, cb.enemies.indexOf(G.C.alive(cb)[0])); typed.push({ cmd, acted: r.acted, log: cb.log.slice(-2).map(l => String(l.s || '').slice(0, 140)) }); if (G.ZN.shouldEnd(s2)) G.C.endPlayerTurn(s2); }
        combatBot(s2);
        const zl = cb.log.map(l => String(l.s || '')).filter(s => /Позиции|сближа|отступа|вдогонку|по возможности|укрыва|Рывок|разрывает|Концентрац|Подготовлен|парирует|«Щит»/.test(s));
        fight = { enemies: cb.enemies.map(e => e.name + ' [' + G.ZN.NAMES[G.ZN.z(e)] + ']'), result: cb.result, hp: s2.pc.hp + '/' + s2.pc.hpMax, typed, zoneEvents: zl.slice(0, 14).map(s => s.slice(0, 140)) }; };
      let r; try { r = await G.DM.player(st, text, hooks({ onCombat })); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
      if (st.pendingRoll) { try { await G.DM.rollPending(st, hooks()); } catch (e) {} }
      const last = st.log.filter(l => l.t === 'dm').slice(-1)[0];
      res.push({ name, ok: !!(r && r.ok), err: r && r.error ? String(r.error).slice(0, 80) : undefined, tags: tags.slice(t0), fight, summary: st.lastCombat ? st.lastCombat.summary.slice(0, 400) : null, dm: last ? last.s.slice(0, 600) : '' });
    }
    G.P.validate = orig; out.push({ label, hero: G.CL.label(st.pc) + ' · ' + G.CL.raceName(st.pc), res });
  };
  const ft = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: BG, gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) }); G.E.levelUp(ft); G.E.levelUp(ft);
  await run('fighter 3: typed zone commands', ft, [
    ['ambush', 'В переулке у бойни на меня выходят двое бандитов — один с арбалетом держится поодаль. Я выхватываю меч и вступаю в бой.'],
    ['after', 'Бой окончен. Я перевожу дух и обыскиваю лежащих.']
  ], ['прячусь за бочку', 'подхожу к бандиту', 'атакую мечом бандита', 'конец хода', 'атакую мечом бандита']);
  const wz = G.E.newChar({ name: 'Ирва', race: 'gnome', cls: 'wizard', bg: BG, gender: 'f', base: G.E.suggestArray('wizard', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.wizard.skillList.slice(0, 2) }); G.E.levelUp(wz); G.E.levelUp(wz);
  await run('wizard 3: bot fight with zones', wz, [
    ['crypt', 'Из темноты склепа на меня бредут мертвецы. Я поднимаю посох и начинаю бой заклинаниями, держась на расстоянии.'],
    ['after', 'Когда всё стихает, я осматриваю склеп и прислушиваюсь.']
  ]);
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
})();
