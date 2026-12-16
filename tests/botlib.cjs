// shared bot helpers: automatic combat policy + mock hooks
module.exports = function (G) {
  const combatBot = (st) => {
    let guard = 0;
    while (st.combat && !st.combat.over && guard++ < 200) {
      const c = st.pc, cb = st.combat;
      if (G.C.playerDown(st)) { G.C.deathTurn(st); continue; }
      const al = G.C.alive(cb); if (!al.length) { G.C.checkEnd(st); break; }
      const tgt = cb.enemies.indexOf(al.sort((a, b) => a.hp - b.hp)[0]);
      const potion = c.inv.findIndex(i => i.id === 'healing_potion' || i.id === 'greater_healing');
      if (c.hp < c.hpMax * 0.35 && c.res.secondWind) G.C.feature(st, 'secondWind');
      if (c.hp < c.hpMax * 0.3 && potion >= 0) G.C.useItem(st, potion);
      else if (c.cls === 'cleric' && c.res.channel && al.some(e => G.R.MONSTERS[e.key].undead)) G.C.feature(st, 'turnUndead');
      else if (c.cls === 'cleric' && c.hp < c.hpMax * 0.4 && G.C.canCast(c, 'cure_wounds')) G.C.cast(st, 'cure_wounds');
      else if (G.CL && c.hp < c.hpMax * 0.4 && ['healing_word', 'cure_wounds'].some(x => c.spells.includes(x) && G.C.canCast(c, x))) G.C.cast(st, ['healing_word', 'cure_wounds'].find(x => c.spells.includes(x) && G.C.canCast(c, x)));
      else if (G.CL && c.cls === 'druid' && (c.shape || (c.res.wild > 0 && !cb.actionUsed))) { if (!c.shape) G.C.feature(st, 'wild'); const tw = G.ZN ? G.ZN.botPrep(st, tgt, {}) : tgt; if (!cb.actionUsed) G.C.attack(st, tw, 0); }
      else if (G.CL && ['barbarian', 'monk', 'paladin'].includes(c.cls)) { // v0.6.0 martial SRD classes: use the class features, then attack
        const fs = (() => { const h = G.CL.buttons(st); return (h.main.concat(h.bonus, h.free).join('').match(/data-f="([^"]+)"/g) || []).map(x => x.slice(8, -1)); })();
        if (fs.includes('rage')) G.C.feature(st, 'rage'); if (fs.includes('smite') && cb.enemies[tgt].hp > 8) G.C.feature(st, 'smite'); if (c.cls === 'paladin' && c.hp < c.hpMax * 0.4 && fs.includes('lay')) G.C.feature(st, 'lay');
        if (!cb.actionUsed) { const wi = Math.max(0, G.E.weapons(c).findIndex(w => w.eq)); const t2 = G.ZN ? G.ZN.botPrep(st, tgt, { w: G.E.weapons(c)[wi] }) : tgt; if (!cb.actionUsed) G.C.attack(st, t2, wi); }
        if (!cb.over && !cb.bonusUsed && G.C.alive(cb).length) { const f2 = (() => { const h = G.CL.buttons(st); return (h.bonus.join('').match(/data-f="([^"]+)"/g) || []).map(x => x.slice(8, -1)); })(); const b = ['flurry', 'martial'].find(x => f2.includes(x)); if (b) G.C.feature(st, b, cb.enemies.indexOf(G.C.alive(cb)[0])); }
      }
      else if ((G.CL ? G.CL.isCaster(c) && (c.cantrips.length || c.spells.length) : G.R.CLASSES[c.cls].caster) && c.cls !== 'ranger') {
        if (c.cls === 'warlock' && !cb.bonusUsed && !cb.enemies[tgt].hex && G.C.canCast(c, 'hex') && cb.enemies[tgt].hp > 15) G.C.cast(st, 'hex', tgt);
        const adjN = G.ZN ? G.C.alive(cb).filter(e => G.ZN.z(e) === 0).length : 0; let cantOnly = false; if (adjN && !cb.bonusUsed && c.spells.includes('misty_step') && G.C.canCast(c, 'misty_step') && c.hp < c.hpMax * 0.9) { G.C.cast(st, 'misty_step'); cantOnly = true; } const pref = ([]).concat(['fireball', 'lightning_bolt', 'scorching_ray', 'shatter', 'guiding_bolt', 'magic_missile', 'chromatic_orb', 'burning_hands', 'thunderwave', 'inflict_wounds', 'dissonant_whispers']).find(s => (c.spells.includes(s)) && G.C.canCast(c, s));
        const cant = c.cantrips.find(s => G.R.SPELLS[s].t === 'attack' || G.R.SPELLS[s].t === 'save'); let sid = (pref && !cantOnly && !cb.bonusSpell && (G.d(3) > 1 || !cant)) ? pref : cant; if (sid && G.ZN) { let t2 = G.ZN.botPrep(st, tgt, { spell: sid }); const sp2 = G.R.SPELLS[sid]; if (sp2.aoe && G.ZN.AREA[sid] !== 'cone' && cb.enemies[t2] && G.ZN.z(cb.enemies[t2]) === 0) { const far = G.C.alive(cb).find(x => G.ZN.z(x) > 0 && G.ZN.dist(x) <= G.ZN.spellRange(sid)); if (far) t2 = cb.enemies.indexOf(far); else { const cone = ['thunderwave', 'burning_hands'].find(x => c.spells.includes(x) && G.C.canCast(c, x)); sid = cone || (cant && cant !== sid ? cant : null); if (sid) t2 = G.ZN.botPrep(st, tgt, { spell: sid }); } } if (sid) G.C.cast(st, sid, t2); else { const wi = Math.max(0, G.E.weapons(c).findIndex(w => w.eq)); G.C.attack(st, G.ZN.botPrep(st, tgt, { w: G.E.weapons(c)[wi] }), wi); } } else if (sid) G.C.cast(st, sid, tgt); else G.C.attack(st, tgt, Math.max(0, G.E.weapons(c).findIndex(w => w.eq)));
      } else { if (c.cls === 'ranger' && c.spells.includes('hunters_mark') && G.C.canCast(c, 'hunters_mark') && !cb.enemies[tgt].hex && !cb.bonusUsed) G.C.cast(st, 'hunters_mark', tgt); if (c.cls === 'rogue' && !cb.bonusUsed && !cb.hidden) { if (G.ZN) G.ZN.botHide(st); G.C.feature(st, 'hide'); } { const wi = Math.max(0, G.E.weapons(c).findIndex(w => c.cls === 'ranger' ? /лук/i.test(w.name) : w.eq)); const t2 = G.ZN ? G.ZN.botPrep(st, tgt, { w: G.E.weapons(c)[wi] }) : tgt; if (!cb.actionUsed) G.C.attack(st, t2, wi); } }
      if (!cb.over) G.C.endPlayerTurn(st);
    }
    if (st.combat && !st.combat.over) { st.combat.over = true; st.combat.result = 'fled'; }
  };
  const hooks = (extra) => Object.assign({ autoRoll: true, llm: (m, o, onD) => G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })), onRoll: async () => {}, onCombat: async (st) => combatBot(st), onStream: null, onUpdate: null }, extra || {});
  return { combatBot, hooks };
};
