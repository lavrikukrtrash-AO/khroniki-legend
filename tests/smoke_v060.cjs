global.window = {};
const G = require('./core_bundle.cjs');
G.setSeed(3);
const ORDER = G.CL.ORDER; let errs = 0, feats = {}, fights = 0, wins = 0;
const mk = (cls, sub) => { const c = G.E.newChar({ name: 'Ярош', race: 'human', cls, bg: 'deserter', gender: 'm', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, G.R.CLASSES[cls].skillN) }); if (sub) G.CL.setSub(c, cls, sub); return c; };
const fs = st => { const h = G.CL.buttons(st); return (h.main.concat(h.bonus, h.free).join('').match(/data-f="([^"]+)"/g) || []).map(x => x.slice(8, -1)); };
for (const cls of ORDER) for (const sub of Object.keys(G.CL.SUBS[cls])) for (const L of [1, 3, 6, 11, 17, 20]) {
  const c = mk(cls, sub); while (c.lvl < L) G.E.levelUp(c);
  if (L >= 3 && c.sub[cls] !== sub) { errs++; console.log('SUB LOST', cls, sub, c.sub[cls]); }
  for (let k = 0; k < 2; k++) {
    const st = G.DM.newState(c, 5 + k); st.pc = c; c.hp = c.hpMax; G.E.longRest && G.E.longRest(c);
    try {
      fights++; G.C.start(st, L >= 11 ? ['ghoul', 'ghoul', 'zombie', 'zombie'] : ['zombie', 'ghoul']); st.combat.playerFirst = true;
      for (let round = 0; round < 15 && !st.combat.over; round++) {
        const cb = st.combat; cb.actionUsed = false;
        for (const f of fs(st)) { if (st.combat.over) break; if (k === 0 && /^(meta_|font_|over_|hurl_)/.test(f)) continue; feats[cls + ':' + f] = 1; G.C.feature(st, f, st.combat.enemies.indexOf(G.C.alive(st.combat)[0])); G.C.checkEnd(st); }
        if (st.combat.over) break;
        let al = G.C.alive(st.combat); if (!al.length) break;
        if (!st.combat.actionUsed) { const sp = c.spells.concat(c.cantrips).find(id => G.C.canCast(c, id) === true && G.R.SPELLS[id].dmg); if (sp && k === 1) G.C.cast(st, sp, st.combat.enemies.indexOf(al[0])); else G.C.attack(st, st.combat.enemies.indexOf(al[0]), 0); }
        G.C.checkEnd(st); if (st.combat.over) break;
        for (const f of fs(st)) { if (st.combat.over) break; feats[cls + ':' + f] = 1; al = G.C.alive(st.combat); if (!al.length) break; G.C.feature(st, f, st.combat.enemies.indexOf(al[0])); G.C.checkEnd(st); }
        if (st.combat.over) break;
        G.C.endPlayerTurn(st);
        if (c.hp <= 0) { c.hp = c.hpMax; c.deathSaves = { s: 0, f: 0 }; G.E.delCond(c, 'unconscious'); }
      }
      if (st.combat.over && G.C.alive(st.combat).length === 0) wins++;
      if (!st.combat.over) G.C.finish(st);
      if (c.shape) { errs++; console.log('SHAPE LEFT', cls); }
      if (!isFinite(c.hp) || !isFinite(c.hpMax) || isNaN(G.E.ac(c))) { errs++; console.log('NaN', cls, sub, L, c.hp, c.hpMax, G.E.ac(c)); }
    } catch (e) { errs++; if (errs < 15) console.log('ERR', cls, sub, L, k, e.stack.split('\n').slice(0, 3).join(' | ')); }
  }
}
console.log('fights', fights, 'wins', wins, 'errors', errs, 'features exercised', Object.keys(feats).length);
console.log(Object.keys(feats).join(' '));
