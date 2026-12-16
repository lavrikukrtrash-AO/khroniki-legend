// v0.6.0 live check (real master chain): a level-3 half-orc barbarian rages in a fight; a level-5 tiefling paladin 3 / warlock 2 uses class features in the story.
// Prints only replies, tags and engine facts. Never prints keys.
const shim = require('./native_shim.cjs'); const G = require('./core_bundle.cjs'); const { hooks, combatBot } = require('./botlib.cjs')(G);
const used = []; const _feat = G.C.feature; G.C.feature = function (st, f) { used.push(f); return _feat.apply(this, arguments); };
(async () => {
  G.setSeed(60); G.setJSON('dq_unc', true); shim.install(); G.SK.manual = false;
  const BG = Object.keys(G.R.BACKGROUNDS)[0]; const out = [];
  const run = async (label, pc, steps) => {
    const st = G.DM.newState(pc, 60); st.region = 'lower'; st.turn = 6; st.visited.lower = 1;
    const tags = []; const orig = G.P.validate; G.P.validate = function (s, t) { const v = orig.apply(this, arguments); t.forEach(x => tags.push(x.raw.slice(0, 140))); return v; };
    const res = [];
    for (const [name, text] of steps) {
      const t0 = tags.length; let fight = null; const onCombat = async (s2) => { const u0 = used.length; const cb = s2.combat; let rageSeen = false; const _end = G.C.endPlayerTurn; G.C.endPlayerTurn = function (x) { if (G.CL.raging(x.pc)) rageSeen = true; return _end.apply(this, arguments); }; combatBot(s2); G.C.endPlayerTurn = _end; fight = { enemies: cb.enemies.map(e => e.name), feats: used.slice(u0), rageSeen, won: G.C.alive(cb).length === 0, hp: s2.pc.hp + '/' + s2.pc.hpMax, log: cb.log.slice(-8).map(l => (l.s || l.t || '').toString().slice(0, 140)) }; };
      let r; try { r = await G.DM.player(st, text, hooks({ onCombat })); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
      if (st.pendingRoll) { try { await G.DM.rollPending(st, hooks()); } catch (e) {} }
      if (false && st.combat && !st.combat.over) { const cb = st.combat, c = st.pc; fight = { enemies: cb.enemies.map(e => e.name), feats: [] };
        for (let round = 0; round < 12 && !cb.over; round++) { cb.actionUsed = false; const h = G.CL.buttons(st); const fs = (h.main.concat(h.bonus, h.free).join('').match(/data-f="([^"]+)"/g) || []).map(x => x.slice(8, -1));
          for (const f of fs) { if (/^(rage|smite|reckless|sacred|hurl_next)$/.test(f) && !cb.over) { G.C.feature(st, f, cb.enemies.indexOf(G.C.alive(cb)[0])); fight.feats.push(f); G.C.checkEnd(st); } }
          if (cb.over) break; const al = G.C.alive(cb); if (!al.length) break; G.C.attack(st, cb.enemies.indexOf(al[0]), 0); G.C.checkEnd(st); if (cb.over) break; G.C.endPlayerTurn(st); if (c.hp <= 0) break; }
        fight.raging = G.CL.raging(c); fight.won = G.C.alive(cb).length === 0; fight.hp = c.hp + '/' + c.hpMax; fight.log = cb.log.slice(-6).map(l => (l.s || '').slice(0, 120)); st.combat = null; }
      const last = st.log.filter(l => l.t === 'dm').slice(-1)[0];
      res.push({ name, ok: !!(r && r.ok), err: r && r.error ? String(r.error).slice(0, 80) : undefined, tags: tags.slice(t0), fight, dm: last ? last.s.slice(0, 500) : '' });
    }
    G.P.validate = orig; out.push({ label, hero: G.CL.label(st.pc) + ' · ' + G.CL.raceName(st.pc) + ' · ' + G.CL.subLabel(st.pc), promptLine: G.CL.promptLine(st.pc), res });
  };
  const bar = G.E.newChar({ name: 'Гродек', race: 'halforc', cls: 'barbarian', bg: BG, gender: 'm', base: G.E.suggestArray('barbarian', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.barbarian.skillList.slice(0, 2) }); G.E.levelUp(bar); G.E.levelUp(bar);
  await run('barbarian 3', bar, [
    ['ambush', 'У старой мельницы на меня с рёвом бросаются трое мародёров с топорами. Я впадаю в ярость, рычу и бросаюсь на ближайшего — начинаю бой.'],
    ['after', 'Ярость стихает. Я тяжело дышу, вытираю топор о плащ мёртвого мародёра и осматриваю их тела.']
  ]);
  const pal = G.E.newChar({ name: 'Вельмир', race: 'tiefling', cls: 'paladin', bg: BG, gender: 'm', base: { str: 15, dex: 10, con: 14, int: 8, wis: 12, cha: 15 }, skills: G.R.CLASSES.paladin.skillList.slice(0, 2) }); G.E.levelUp(pal); G.E.levelUp(pal); pal.nextClass = 'warlock'; G.E.levelUp(pal); G.E.levelUp(pal);
  await run('paladin 3 / warlock 2', pal, [
    ['sense', 'Стою у ворот кладбища. Использую Божественное чувство: закрываю глаза и пытаюсь ощутить, нет ли рядом нежити или исчадий.'],
    ['patron', 'Шепчу своему покровителю из договора и прошу знака — куда мне идти дальше. Потом проверяю, на месте ли мой клинок.'],
    ['fight', 'Из склепа выползает упырь. Я обнажаю клинок, призываю свет клятвы и атакую его.']
  ]);
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
})();
