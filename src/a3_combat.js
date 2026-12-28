// a3_combat: turn-based text combat. Engine-owned; the DM only starts it ([COMBAT]) and narrates the outcome.
G.C = {};
G.C.start = function (st, keys, opts) {
  opts = opts || {}; var c = st.pc, R = G.R, enemies = []; if (G.SK) G.SK.clock++;
  keys.slice(0, 6).forEach(function (k, i) {
    var m = Object.prototype.hasOwnProperty.call(R.MONSTERS, k) ? R.MONSTERS[k] : null; if (!m) return; var hp = Math.max(1, G.roll(m.hp).total);
    if (m.boss) hp = 12 + 9 * c.lvl + G.d(8); // solo-hero scaling: bosses are tuned to the hero level (v0.6.1: retuned for zone combat, where casters pay for fighting in melee)
    var same = keys.filter(function (x) { return x === k; }).length > 1;
    enemies.push({ id: i, key: k, name: m.name + (same ? ' ' + 'АБВГДЕ'[i] : ''), hp: hp, max: hp, ac: m.ac, cond: [], fled: false, dead: false, marked: false, hex: false });
  });
  if (!enemies.length) return null;
  var pInit = G.E.d20(c, 0).die + G.E.abilMod(c, 'dex'), eInit = G.d(20) + Math.max.apply(null, enemies.map(function (e) { return R.MONSTERS[e.key].dex || 0; }));
  var cb = { enemies: enemies, round: 1, playerFirst: pInit >= eInit || !!opts.ambush, pInit: pInit, eInit: eInit, log: [], over: false, result: null, xp: 0, bonusUsed: false, actionUsed: false, hidden: !!opts.ambush, firstRound: true, surge: false, sneakUsed: false, attacksLeft: G.E.attacksPerTurn(c), why: opts.why || '', loot: [] };
  st.combat = cb;
  cb.log.push({ t: 'sys', s: 'Инициатива: ты ' + pInit + ' против ' + eInit + '. ' + (cb.playerFirst ? 'Ты действуешь первым.' : 'Враги быстрее.') });
  if (!cb.playerFirst) G.C.enemyTurn(st);
  return cb;
};
G.C.alive = function (cb) { return cb.enemies.filter(function (e) { return !e.dead && !e.fled; }); };
G.C.enemyMod = function (e, abil) { var m = G.R.MONSTERS[e.key]; if (abil === 'dex') return m.dex || 0; if (abil === 'wis' && m.undead) return 0; return Math.floor((m.cr || 0) / 2) + (abil === 'con' ? 1 : 0); };
G.C.log = function (cb, t, s, roll) { cb.log.push({ t: t, s: s, roll: roll || null }); };
G.C.hitEnemy = function (st, e, amt, type, src) {
  var m = G.R.MONSTERS[e.key], cb = st.combat; if (m.vuln && m.vuln.indexOf(type) >= 0) amt *= 2;
  if (m.undead && type === 'яд') amt = 0;
  e.hp -= amt;
  if (e.hp <= 0 && m.fort && type !== 'излучение' && amt < 15 && !e.fortUsed) { var sv = G.d(20) + 3; if (sv >= 5 + amt) { e.hp = 1; e.fortUsed = true; G.C.log(cb, 'enemy', e.name + ' падает — и снова поднимается, хрустя костями (стойкость нежити).'); return amt; } }
  if (e.hp <= 0) { e.hp = 0; e.dead = true; cb.xp += m.xp; G.C.log(cb, 'kill', e.name + ' повержен' + (m.boss ? ' — и мир на миг становится тише.' : '.'));
    if (G.CL.has(st.pc, 'dark_bless')) { var t = G.E.abilMod(st.pc, 'cha') + G.CL.lv(st.pc, 'warlock'); if (t > st.pc.temp) { st.pc.temp = t; G.C.log(cb, 'sys', 'Тёмное благословение: ' + t + ' временных хитов.'); } } }
  else if (m.summon && !e.summoned && e.hp < e.max / 2) { e.summoned = true; var k = m.summon; for (var i = 0; i < 1; i++) cb.enemies.push({ id: cb.enemies.length, key: k, name: G.R.MONSTERS[k].name + ' (призван)', hp: G.roll(G.R.MONSTERS[k].hp).total, max: 10, ac: G.R.MONSTERS[k].ac, cond: [], fled: false, dead: false }); G.C.log(cb, 'enemy', e.name + ' воет — из темноты выходят новые фигуры!'); }
  return amt;
};
G.C.targetOk = function (cb, idx) { var e = cb.enemies[idx]; return e && !e.dead && !e.fled ? e : G.C.alive(cb)[0]; };
G.C.advFor = function (st, e, ranged) {
  var c = st.pc, cb = st.combat, a = [];
  if (cb.hidden) a.push(1); if (e.marked) a.push(1);
  if (e.cond.indexOf('prone') >= 0) a.push(ranged ? -1 : 1);
  if (e.cond.indexOf('paralyzed') >= 0 || e.cond.indexOf('asleep') >= 0) a.push(1);
  if (G.E.hasCond(c, 'poisoned') || G.E.hasCond(c, 'frightened') || G.E.hasCond(c, 'prone')) a.push(-1);
  return G.E.netAdv(a);
};
// weapon attack. returns array of roll events
G.C.attack = function (st, idx, wIdx) {
  var c = st.pc, cb = st.combat, ws = G.E.weapons(c), w = (wIdx && typeof wIdx === 'object') ? wIdx : (ws[wIdx || 0] || G.E.equipped(c, 'weapon')), s = G.E.weaponStats(c, w), rolls = [];
  var n = cb.attacksLeft || 1;
  for (var k = 0; k < n; k++) {
    var e = G.C.targetOk(cb, idx); if (!e) break;
    var adv = G.C.advFor(st, e, s.ranged), r = G.E.d20(c, adv), bless = c.effects.bless ? G.d(4) : 0, ab2 = G.CL.atkBonus(st, e, s, r), tot = r.die + s.hit + bless + ab2;
    var crit = r.die >= G.E.critRange(c, e), hit = r.die !== 1 && (crit || tot >= e.ac); if (!hit && G.CL.stroke(st)) hit = true; if (hit && !crit && G.ZN && G.ZN.autoCrit(st, e)) crit = true; if (hit && G.ZN) hit = G.ZN.enemyParry(st, e, tot, crit, false);
    var ev = { kind: 'attack', label: 'Атака: ' + s.name + ' → ' + e.name, dice: r.dice, die: r.die, adv: r.adv, mod: s.hit + bless + ab2, total: tot, dc: e.ac, success: hit, crit: crit, nat1: r.die === 1 };
    rolls.push(ev);
    if (hit) {
      var dmg = G.roll(s.dice, crit).total + s.mod, parts = []; dmg += G.CL.onHit(st, e, s, crit, parts, w);
      if (crit && c.race === 'halforc' && G.R.RACES.halforc.savage) dmg += G.roll(s.dice.replace(/^\d+/, '1')).total;
      if (G.CL.lv(c, 'rogue') && G.CL.sneakOk(cb, c) && (s.ranged || ((G.R.ITEMS[(w || {}).id] || { props: [] }).props || []).indexOf('finesse') >= 0) && (adv > 0 || cb.firstRound && cb.playerFirst || e.cond.indexOf('prone') >= 0)) { var sa = G.roll(G.CL.sneakDice(c) + 'd6', crit).total; dmg += sa; if (cb.sneakUsed) cb.sneak2 = true; cb.sneakUsed = true; parts.push('скрытая атака +' + sa); }
      if (e.hex) { var hx = G.roll('1d6', crit).total; dmg += hx; parts.push('метка +' + hx); }
      if (G.CL.hunterOpt(c, 3) === 'colossus' && e.hp < e.max && !cb.colossus) { var cs = G.roll('1d8', crit).total; dmg += cs; cb.colossus = true; parts.push('убийца колоссов +' + cs); }
      dmg = Math.max(1, dmg);
      if (G.R.MONSTERS[e.key].undead && e.key === 'wight' && !s.silver && !w) dmg = Math.floor(dmg / 2);
      var dealt = G.C.hitEnemy(st, e, dmg, s.type);
      ev.dmg = dealt; G.C.log(cb, 'hit', (crit ? 'КРИТ! ' : '') + s.name + ' — ' + e.name + ': ' + dealt + ' урона (' + s.type + ')' + (parts.length ? ' [' + parts.join(', ') + ']' : '') + '.', ev);
    } else G.C.log(cb, 'miss', s.name + ' — промах по ' + e.name + '.', ev);
    if (!G.C.alive(cb).length) break;
  }
  cb.hidden = false; cb.actionUsed = true; return rolls;
};
G.C.canCast = function (c, id) { var sp = G.R.SPELLS[id]; if (!sp) return false; if (sp.align && !G.AL.fits(c.al, sp.align)) return false; if (sp.lvl === 0) return true; if (sp.lvl >= 6 && c.cls === 'warlock') return !!(c.res.arc && c.res.arc[sp.lvl]); return G.C.slotFor(c, sp.lvl) >= 0; };
G.C.slotFor = function (c, lvl) { for (var i = lvl - 1; i < c.slots.length; i++) if (c.slots[i] > 0) return i; return -1; };
G.C.cast = function (st, id, idx) {
  var c = st.pc, cb = st.combat, sp = G.R.SPELLS[id], rolls = [], R = G.R; if (!sp) return rolls;
  if (sp.align && !G.AL.fits(c.al, sp.align)) { G.C.log(cb, 'sys', sp.name + ': сила не отзывается на твою душу.'); return rolls; }
  var arc = sp.lvl >= 6 && G.CL.spellCls(c, id) === 'warlock';
  var pactUse = !arc && sp.lvl && G.CL.usePact(c, id); var slot = arc ? sp.lvl - 1 : pactUse ? c.pact.lvl - 1 : sp.lvl ? G.C.slotFor(c, sp.lvl) : -1; if (arc && !(c.res.arc && c.res.arc[sp.lvl])) { G.C.log(cb, 'sys', 'Арканум уже потрачен до долгого отдыха.'); return rolls; } if (!arc && sp.lvl && slot < 0) { G.C.log(cb, 'sys', 'Нет свободных ячеек.'); return rolls; }
  if (arc) c.res.arc[sp.lvl] = 0; else if (pactUse) c.pact.cur--; else if (sp.lvl) c.slots[slot]--; var up = sp.lvl ? slot + 1 - sp.lvl : 0, scale = sp.scale ? G.E.cantripScale(c) : 1;
  var name = sp.name; if (sp.conc) c.conc = id;
  var e = G.C.targetOk(cb, idx), atk = G.E.spellAtk(c, G.CL.spellCls(c, id)), dc = G.E.spellDC(c, G.CL.spellCls(c, id));
  var dmgExpr = function (base) { var p = G.parseDice(base); if (!p) return base; return (p.n * scale + (sp.lvl ? up : 0)) + 'd' + p.sides + (p.mod ? G.sgn(p.mod) : ''); };
  if (sp.t === 'attack' && e) {
    var shots = sp.rays ? sp.rays + up : (sp.beams ? G.E.cantripScale(c) : 1);
    for (var k = 0; k < shots; k++) {
      e = G.C.targetOk(cb, idx); if (!e) break;
      var adv = G.C.advFor(st, e, !sp.melee), r = G.E.d20(c, adv), tot = r.die + atk, crit = r.die === 20, hit = r.die !== 1 && (crit || tot >= e.ac); if (hit && !crit && sp.melee && G.ZN && G.ZN.autoCrit(st, e)) crit = true; if (hit && G.ZN) hit = G.ZN.enemyParry(st, e, tot, crit, true);
      var ev = { kind: 'attack', label: name + ' → ' + e.name, dice: r.dice, die: r.die, adv: r.adv, mod: atk, total: tot, dc: e.ac, success: hit, crit: crit }; rolls.push(ev);
      if (hit) { var d = G.roll(sp.beams ? sp.dmg : dmgExpr(sp.dmg), crit).total + (sp.beams && G.CL.hasInv(c, 'agonizing_blast') ? G.E.abilMod(c, 'cha') : 0) + (e.hex ? G.roll('1d6', crit).total : 0);
        if (sp.fx === 'marked') e.marked = true; var dealt = G.C.hitEnemy(st, e, Math.max(1, d), sp.type); G.C.log(cb, 'hit', (crit ? 'КРИТ! ' : '') + name + ' — ' + e.name + ': ' + dealt + ' (' + sp.type + ').', ev); }
      else G.C.log(cb, 'miss', name + ' — мимо ' + e.name + '.', ev);
    }
  } else if (sp.t === 'auto' && e) {
    var darts = (sp.darts || 1) + up;
    for (var j = 0; j < darts; j++) { e = G.C.targetOk(cb, idx); if (!e) break; var dd = G.roll(sp.dmg).total; G.C.hitEnemy(st, e, dd, sp.type); G.C.log(cb, 'hit', name + ': ' + e.name + ' получает ' + dd + '.'); }
  } else if (sp.t === 'save') {
    var targets = sp.aoe ? (G.ZN ? G.ZN.aoeTargets(st, sp, e, id) : G.C.alive(cb).slice(0, sp.aoe)) : (e ? [e] : []);
    var base = G.roll(dmgExpr(sp.dmg)).total + (G.CL.has(c, 'emp_evoc') ? Math.max(0, G.E.abilMod(c, 'int')) : 0);
    targets.forEach(function (t) { var sv = G.d(20) + G.C.enemyMod(t, sp.save), ok = sv >= dc && !(G.ZN && G.ZN.autoFailE(t, sp.save)), d = ok ? (sp.half ? Math.floor(base / 2) : 0) : base;
      if (id === 'sacred_flame') d = ok ? 0 : base;
      var dealt = d ? G.C.hitEnemy(st, t, d, sp.type) : 0; G.C.log(cb, ok ? 'miss' : 'hit', name + ': ' + t.name + ' ' + (ok ? 'спасается (' + sv + ' против СЛ ' + dc + ')' : 'не спасается (' + sv + ' против СЛ ' + dc + ')') + (dealt ? ', урон ' + dealt : '') + '.'); });
  } else if (sp.t === 'heal') {
    if (sp.cure) { var cured = c.cond.filter(function (k) { return ['poisoned', 'blinded', 'paralyzed', 'plague'].indexOf(k) >= 0; }); cured.forEach(function (k) { G.E.delCond(c, k); }); G.C.log(cb, 'heal', name + ': сняты состояния: ' + (cured.map(function (k) { return R.CONDITIONS[k]; }).join(', ') || 'нечего снимать') + '.'); }
    else { var h = G.CL.healRoll(c, dmgExpr(sp.heal)) + G.E.abilMod(c, G.CL.castAbilFor(c, id)) + (G.CL.has(c, 'disciple') && G.AL.faithOk(c) ? 2 + sp.lvl + up : 0); var got = G.E.heal(c, h); G.C.log(cb, 'heal', name + ': +' + got + ' хитов.'); }
  } else if (sp.t === 'buff') {
    if (sp.fx === 'shield') c.effects.shield = 1; if (sp.fx === 'mage_armor') c.effects.mage_armor = 1; if (sp.fx === 'bless') c.effects.bless = 1;
    if (sp.fx === 'hex' && e) { e.hex = true; } if (sp.fx === 'agathys') { c.temp = Math.max(c.temp, 5 * (1 + up)); c.effects.agathys = 5 * (1 + up); }
    if (sp.fx === 'spirit_weapon') c.effects.spiritWeapon = 1 + up; if (sp.fx === 'guardians') c.effects.guardians = 3 + up;
    G.C.log(cb, 'sys', name + (sp.fx === 'hex' && e ? ': ' + e.name + ' помечен.' : ' — сотворено.'));
  } else if (sp.t === 'control') {
    if (sp.fx === 'sleep') { var pool = G.roll('5d8').total + 2 * up; G.C.alive(cb).sort(function (a, b) { return a.hp - b.hp; }).forEach(function (t) { var m = R.MONSTERS[t.key]; if (m.undead || t.hp > pool) return; pool -= t.hp; t.cond.push('asleep'); G.C.log(cb, 'hit', t.name + ' засыпает.'); }); }
    if (sp.fx === 'paralyzed' && e && sp.nosave) { if (e.hp <= sp.nosave && !R.MONSTERS[e.key].boss) { e.cond.push('paralyzed'); G.C.log(cb, 'hit', e.name + ' оглушён словом силы.'); } else G.C.log(cb, 'miss', e.name + ' слишком силён для слова силы.'); }
    else if (sp.fx === 'paralyzed' && e) { var m2 = R.MONSTERS[e.key]; if (!sp.any && (m2.undead || m2.beast)) G.C.log(cb, 'miss', name + ' не действует на ' + e.name + '.'); else { var sv2 = G.d(20) + G.C.enemyMod(e, 'wis'); if (sv2 < dc) { e.cond.push('paralyzed'); G.C.log(cb, 'hit', e.name + ' застывает, парализован (' + sv2 + ' против СЛ ' + dc + ').'); } else G.C.log(cb, 'miss', e.name + ' стряхивает чары (' + sv2 + ').'); } }
  } else if (sp.t === 'pwk' && e) { if (e.hp <= 100 && !R.MONSTERS[e.key].boss) { G.C.hitEnemy(st, e, e.hp, 'психическая'); G.C.log(cb, 'kill', name + ': ' + e.name + ' падает замертво.'); } else { var pd = G.roll('10d10').total; G.C.hitEnemy(st, e, pd, 'психическая'); G.C.log(cb, 'hit', name + ': ' + e.name + ' выдерживает слово, но получает ' + pd + '.'); }
  } else if (sp.fx === 'flee') { return G.C.flee(st, true); }
  else G.C.log(cb, 'sys', name + ' — эффект без последствий в бою.');
  if (!sp.bonus) { cb.actionUsed = true; } else cb.bonusUsed = true;
  cb.hidden = false; return rolls;
};
G.C.useItem = function (st, invIdx, idx) {
  var c = st.pc, cb = st.combat, it = c.inv[invIdx]; if (!it) return [];
  var d = G.R.ITEMS[it.id]; if (!d) return [];
  if (d.charges) { var tx = G.IS.useCharge(c, it); if (tx) G.C.log(cb, 'heal', tx + '.'); else G.C.log(cb, 'miss', d.name + ': зарядов нет.'); }
  else if (d.kind === 'potion') { var h = d.heal ? G.roll(d.heal).total : 0; if (h) G.E.heal(c, h); if (d.cures) G.E.delCond(c, d.cures); G.E.removeItem(c, it.id, 1); G.C.log(cb, 'heal', 'Ты пьёшь: ' + d.name + (h ? ' (+' + h + ' хитов)' : '') + '.'); }
  else if (d.kind === 'throw') { var e = G.C.targetOk(cb, idx); var r = G.E.d20(c, 0), tot = r.die + G.E.abilMod(c, 'dex') + G.E.profB(c), hit = tot >= e.ac && r.die !== 1; G.E.removeItem(c, it.id, 1);
    var ev = { kind: 'attack', label: d.name + ' → ' + e.name, dice: r.dice, die: r.die, mod: tot - r.die, total: tot, dc: e.ac, success: hit };
    if (hit) { var dmg = (d.vsUndead && !G.R.MONSTERS[e.key].undead) ? 0 : G.roll(d.dmg).total; G.C.hitEnemy(st, e, dmg, d.type); G.C.log(cb, 'hit', d.name + ' разбивается о ' + e.name + ': ' + dmg + ' урона.', ev); } else G.C.log(cb, 'miss', d.name + ' пролетает мимо.', ev);
    cb.actionUsed = true; return [ev]; }
  cb.actionUsed = true; return [];
};
G.C.feature = function (st, f, idx) {
  var c = st.pc, cb = st.combat, rolls = [];
  if (f === 'secondWind' && c.res.secondWind) { var h = G.d(10) + G.CL.lv(c, 'fighter'); G.E.heal(c, h); c.res.secondWind--; cb.bonusUsed = true; G.C.log(cb, 'heal', 'Второе дыхание: +' + h + ' хитов.'); }
  else if (f === 'actionSurge' && c.res.actionSurge) { c.res.actionSurge = 0; cb.actionUsed = false; cb.attacksLeft = G.E.attacksPerTurn(c); G.C.log(cb, 'sys', 'Всплеск действий! Ещё одно действие.'); }
  else if (f === 'turnUndead' && c.res.channel) { c.res.channel--; var dc = G.E.spellDC(c, 'cleric'); G.C.alive(cb).forEach(function (e) { var m = G.R.MONSTERS[e.key]; if (!m.undead) return; var sv = G.d(20) + G.C.enemyMod(e, 'wis'); if (sv < dc) { if (m.cr <= G.CL.destroyCR(c)) { e.dead = true; e.hp = 0; cb.xp += m.xp; G.C.log(cb, 'kill', e.name + ' рассыпается прахом от света символа.'); } else { e.fled = true; cb.xp += Math.floor(m.xp / 2); G.C.log(cb, 'hit', e.name + ' в ужасе бежит от священного знака.'); } } else G.C.log(cb, 'miss', e.name + ' выдерживает свет (' + sv + ').'); }); cb.actionUsed = true; }
  else if (f === 'hide') { var chk = G.E.check(c, { skill: 'stealth', dc: 10 + Math.max.apply(null, G.C.alive(cb).map(function (e) { return G.R.MONSTERS[e.key].cr >= 1 ? 3 : 1; })) }); rolls.push(chk); if (chk.success) { cb.hidden = true; G.C.log(cb, 'sys', 'Ты растворяешься в тенях — следующая атака с преимуществом.', chk); } else G.C.log(cb, 'miss', 'Спрятаться не вышло.', chk); cb.bonusUsed = true; }
  else if (f === 'dodge') { c.effects.dodge = 1; cb.actionUsed = true; G.C.log(cb, 'sys', 'Уклонение: ты уходишь в глухую оборону.'); }
  return rolls;
};
G.C.flee = function (st, magic) {
  var c = st.pc, cb = st.combat, rolls = [];
  if (!magic) { var dc = 10 + Math.max.apply(null, G.C.alive(cb).map(function (e) { return G.R.MONSTERS[e.key].dex || 0; })) + (G.C.alive(cb).length > 2 ? 2 : 0);
    var sk = G.E.skillMod(c, 'acrobatics') >= G.E.skillMod(c, 'athletics') ? 'acrobatics' : 'athletics', chk = G.E.check(c, { skill: sk, dc: dc }); rolls.push(chk);
    if (!chk.success) { G.C.log(cb, 'miss', 'Бежать не вышло — путь отрезан.', chk); cb.actionUsed = true; return rolls; }
    G.C.log(cb, 'sys', 'Ты вырываешься и бежишь.', chk);
  } else G.C.log(cb, 'sys', 'Магия уносит тебя прочь.');
  cb.over = true; cb.result = 'fled'; return rolls;
};
G.C.talk = function (st, skill) {
  var c = st.pc, cb = st.combat, al = G.C.alive(cb), rolls = [];
  var talkers = al.filter(function (e) { return G.R.MONSTERS[e.key].talk; });
  if (!talkers.length) { G.C.log(cb, 'miss', 'С этими не договориться: в их глазах нет ничего, кроме голода.'); cb.actionUsed = true; return rolls; }
  var hurt = al.reduce(function (a, e) { return a + e.hp / e.max; }, 0) / al.length, boss = al.some(function (e) { return G.R.MONSTERS[e.key].boss; });
  var dc = Math.round(12 + 6 * hurt + (al.length - 1) + (boss ? 5 : 0) - (al.length < cb.enemies.length ? 2 : 0));
  var chk = G.E.check(c, { skill: skill || 'persuasion', dc: dc }); rolls.push(chk);
  if (chk.success && !al.some(function (e) { return !G.R.MONSTERS[e.key].talk; })) { cb.over = true; cb.result = 'talked'; cb.xp += al.reduce(function (a, e) { return a + G.R.MONSTERS[e.key].xp; }, 0); G.C.log(cb, 'sys', 'Слова находят цель: враги опускают оружие.', chk); }
  else if (chk.success) { talkers.forEach(function (e) { e.fled = true; cb.xp += Math.floor(G.R.MONSTERS[e.key].xp / 2); }); G.C.log(cb, 'sys', 'Разумные враги отступают, но безмозглые твари продолжают лезть.', chk); }
  else G.C.log(cb, 'miss', 'Твои слова тонут в рёве.', chk);
  cb.actionUsed = true; return rolls;
};
G.C.morale = function (st) {
  var cb = st.combat, al = G.C.alive(cb), lost = cb.enemies.length - al.length;
  al.forEach(function (e) { var m = G.R.MONSTERS[e.key]; if (!m.morale || m.boss) return; if (e.hp < e.max * m.morale || lost > cb.enemies.length / 2) { var sv = G.d(20) + G.C.enemyMod(e, 'wis'); if (sv < 10) { e.fled = true; cb.xp += Math.floor(m.xp / 2); G.C.log(cb, 'sys', e.name + ' ломается и бежит, бросив оружие.'); } } });
};
G.C.endPlayerTurn = function (st) {
  var cb = st.combat; if (cb.over) return; var c = st.pc; G.CL.endTurn(st); if (G.C.checkEnd(st)) return;
  if (c.effects.spiritWeapon) { var e = G.C.alive(cb)[0]; if (e) { var r = G.E.d20(c, 0), tot = r.die + G.E.spellAtk(c); if (tot >= e.ac) { var d = G.roll('1d8').total + G.E.abilMod(c, 'wis'); G.C.hitEnemy(st, e, d, 'силовое поле'); G.C.log(cb, 'hit', 'Божественное оружие бьёт ' + e.name + ': ' + d + '.'); } } }
  if (c.effects.guardians) G.C.alive(cb).filter(function (e) { return !G.ZN || G.ZN.z(e) === 0; }).forEach(function (e) { var sv = G.d(20) + G.C.enemyMod(e, 'wis'), d = G.roll('3d8').total; d = sv >= G.E.spellDC(c) ? Math.floor(d / 2) : d; G.C.hitEnemy(st, e, d, 'излучение'); G.C.log(cb, 'hit', 'Духовные стражи жгут ' + e.name + ': ' + d + '.'); });
  G.C.morale(st);
  if (G.C.checkEnd(st)) return;
  G.C.enemyTurn(st);
};
G.C.enemyTurn = function (st) {
  var c = st.pc, cb = st.combat, R = G.R;
  G.C.alive(cb).forEach(function (e) {
    if (cb.over || c.dead) return; var m = R.MONSTERS[e.key];
    if (e.cond.indexOf('asleep') >= 0) { G.C.log(cb, 'enemy', e.name + ' спит.'); return; }
    if (e.cond.indexOf('paralyzed') >= 0) { var sv = G.d(20) + G.C.enemyMod(e, 'wis'); if (sv >= G.E.spellDC(c)) { e.cond.splice(e.cond.indexOf('paralyzed'), 1); G.C.log(cb, 'enemy', e.name + ' сбрасывает оцепенение.'); } else { G.C.log(cb, 'enemy', e.name + ' парализован.'); } return; }
    if (G.CL.enemySkip(st, e)) return;
    if (e.cond.indexOf('prone') >= 0) { e.cond.splice(e.cond.indexOf('prone'), 1); G.C.log(cb, 'enemy', e.name + ' поднимается.'); return; }
    if (c.hp <= 0) { if (m.talk && !m.boss) return; if (G.rng() < 0.5) { c.deathSaves.f += 1; G.C.log(cb, 'enemy', e.name + ' бьёт лежащего тебя.'); if (c.deathSaves.f >= 3) c.dead = true; } return; }
    if (m.breath && !e.breathUsed && (cb.round % 3 === 2 || G.d(6) >= 5)) { e.breathUsed = cb.round; var s = G.E.save(c, { abil: m.breath.save, dc: 11 + Math.floor(c.lvl / 2), vs: 'poison' }), d = G.roll(c.lvl >= 11 && m.breath.dmg ? m.breath.dmg : Math.min(5, c.lvl) + 'd6').total; d = G.CL.evade(c, m.breath.save, s.success, s.success ? Math.floor(d / 2) : d, d); var got = G.E.damage(c, d, m.breath.type, []); G.C.log(cb, 'enemy', e.name + ': ' + m.breath.name + '! ' + got + ' урона.', s); return; }
    if (m.breath && e.breathUsed && cb.round - e.breathUsed >= 3 && G.d(6) >= 6) e.breathUsed = 0;
    var nAtk = m.boss ? (cb.round % 2 === 0 && c.lvl >= 3 ? 2 : 1) : (m.n || 1); if (e.cond.indexOf('slowed') >= 0) nAtk = 1;
    for (var k = 0; k < nAtk; k++) {
      var a = m.atk[(k + (m.boss ? cb.round : 0)) % m.atk.length]; if (c.hp <= 0) break;
      if (m.boss) { a = a.slice(); if (a[1]) a[1] = 1 + c.lvl; a[2] = c.lvl <= 2 ? '1d8+1' : c.lvl <= 4 ? '1d8+2' : c.lvl <= 8 ? '2d6+2' : Math.floor(c.lvl / 3) + 'd8+' + Math.floor(c.lvl / 2); if (a[4] && a[4].indexOf('save:') === 0) a[4] = 'save:' + a[4].split(':')[1] + ':' + (11 + Math.floor(c.lvl / 2)); }
      if (a[4] && a[4].indexOf('save:') === 0) { var sp = a[4].split(':'), sv2 = G.E.save(c, { abil: sp[1], dc: Number(sp[2]) }), dd = sv2.success ? 0 : G.roll(a[2]).total; if (dd) G.E.damage(c, dd, a[3], []); G.C.log(cb, sv2.success ? 'enemy' : 'hurt', e.name + ' — ' + a[0] + (sv2.success ? ': ты выдерживаешь.' : ': ' + dd + ' урона.'), sv2); continue; }
      var advs = []; if (c.effects.dodge) advs.push(-1); if (G.E.hasCond(c, 'prone')) advs.push(1); if (cb.hidden) advs.push(-1); G.CL.enemyAdv(st, e, advs);
      var r = G.E.d20(null, G.E.netAdv(advs)), tot = r.die + a[1] + G.CL.enemyAtkMod(st, e), ac = G.E.ac(c) + G.CL.acVs(st, e), crit = r.die === 20, hit = r.die !== 1 && (crit || tot >= ac); if (hit) hit = G.CL.reactDefense(st, e, tot, ac, crit, a[1]);
      if (hit && c.effects.agathys && c.temp > 0) { G.C.hitEnemy(st, e, c.effects.agathys, 'холод'); }
      if (hit) { var dmg = G.roll(a[2], crit).total; dmg = G.CL.reduceHit(st, e, a, dmg);
        var taken = G.E.damage(c, dmg, a[3], cb.log); G.C.log(cb, 'hurt', (crit ? 'КРИТ! ' : '') + e.name + ' — ' + a[0] + ': ' + taken + ' урона (' + tot + ' против КД ' + ac + ').'); G.CL.afterHitMe(st, e, taken);
        if (a[4] === 'prone' && G.E.save(c, { abil: 'str', dc: 11 }).success === false) { G.E.addCond(c, 'prone'); G.C.log(cb, 'hurt', 'Тебя сбивают с ног.'); }
        if (a[4] === 'disease' && !G.E.hasCond(c, 'plague') && !G.CL.immuneCond(c, 'plague')) { var ds = G.E.save(c, { abil: 'con', dc: 11, vs: 'disease' }); if (!ds.success) { G.E.addCond(c, 'plague'); G.C.log(cb, 'hurt', 'Под кожей расползаются серые пятна могильной хвори. Ты заражён.', ds); } }
        if (a[4] === 'paralyze10') { var ps = G.E.save(c, { abil: 'con', dc: 10 }); if (!ps.success && c.race !== 'elf') { G.E.addCond(c, 'paralyzed'); G.C.log(cb, 'hurt', 'Мышцы немеют — ты парализован до своего хода.', ps); } }
      } else G.C.log(cb, 'enemy', e.name + ' — ' + a[0] + ': промах (' + tot + ' против КД ' + ac + ').');
      if (c.hp <= 0 && !c.dead) G.C.log(cb, 'hurt', 'Ты падаешь. Мир сужается до звона в ушах.');
    }
  });
  if (c.dead) { cb.over = true; cb.result = 'dead'; G.C.log(cb, 'hurt', 'Тьма. Твой путь окончен.'); return; }
  cb.round++; cb.firstRound = false; cb.actionUsed = false; cb.bonusUsed = false; cb.sneakUsed = false; cb.colossus = false; cb.uncanny = false; cb.attacksLeft = G.E.attacksPerTurn(c);
  c.effects.shield = 0; c.effects.dodge = 0; G.E.delCond(c, 'paralyzed'); G.CL.roundReset(st);
  if (G.CL.has(c, 'survivor') && c.hp > 0 && c.hp < c.hpMax / 2) { var sv5 = G.E.heal(c, 5 + G.E.abilMod(c, 'con')); if (sv5) G.C.log(cb, 'heal', 'Выживший: +' + sv5 + ' хитов.'); }
  G.C.checkEnd(st);
};
G.C.playerDown = function (st) { return st.pc.hp <= 0 && !st.pc.dead; };
G.C.deathTurn = function (st) {
  var c = st.pc, cb = st.combat, r = G.E.deathSave(c); G.C.log(cb, r.success ? 'sys' : 'hurt', 'Спасбросок от смерти: ' + r.die + (r.revive ? ' — ты встаёшь с 1 хитом!' : '') + ' (успехи ' + c.deathSaves.s + ', провалы ' + c.deathSaves.f + ').', r);
  if (r.dead) { cb.over = true; cb.result = 'dead'; G.C.log(cb, 'hurt', 'Тьма. Твой путь окончен.'); return [r]; }
  if (r.stable) { cb.over = true; cb.result = 'defeat'; G.C.log(cb, 'sys', 'Ты стабилен — но бой проигран. Тебя оставляют лежать.'); return [r]; }
  if (!r.revive) G.C.enemyTurn(st);
  return [r];
};
G.C.checkEnd = function (st) {
  var cb = st.combat; if (cb.over) return true;
  if (!G.C.alive(cb).length) { cb.over = true; cb.result = cb.enemies.some(function (e) { return e.dead; }) ? 'victory' : 'routed'; G.C.log(cb, 'sys', 'Бой окончен.'); return true; }
  if (cb.round > 30) { cb.over = true; cb.result = 'fled'; return true; }
  return false;
};
// finalize: XP, rewards. returns summary string for the DM
G.C.finish = function (st) {
  var cb = st.combat, c = st.pc, ups = [];
  if (cb.result !== 'dead' && cb.result !== 'defeat' && cb.result !== 'fled') ups = G.E.addXP(c, cb.xp);
  c.conc = null; c.effects.bless = 0; c.effects.spiritWeapon = 0; c.effects.guardians = 0; c.effects.agathys = 0; G.E.delCond(c, 'prone');
  if (cb.result === 'defeat' && c.hp <= 0) c.hp = 1;
  var names = cb.enemies.map(function (e) { return e.name + (e.dead ? ' (убит)' : e.fled ? ' (бежал)' : ' (' + e.hp + '/' + e.max + ' хитов)'); }).join(', ');
  var res = { victory: 'ПОБЕДА', routed: 'враги обращены в бегство', talked: 'бой прекращён переговорами', fled: 'герой сбежал', defeat: 'герой повержен и оставлен на земле (жив, 1 хит)', dead: 'герой погиб' }[cb.result];
  var s = 'Итог боя (раундов: ' + cb.round + '): ' + res + '. Враги: ' + names + '. Хиты героя: ' + Math.max(0, c.hp) + '/' + c.hpMax + '. Получено опыта: ' + (ups && cb.result !== 'fled' && cb.result !== 'defeat' ? cb.xp : 0) + '.';
  if ((cb.result === 'victory' || cb.result === 'routed') && G.IS) { var lid = G.IS.loot(st, cb.enemies.filter(function (e) { return e.dead; })); if (lid) { s += ' Добыча: ' + G.R.ITEMS[lid].name + '.'; } }
  st.combat = null; st.lastCombat = { result: cb.result, summary: s, ups: ups };
  return { summary: s, result: cb.result, ups: ups, loot: st.lastCombat && /Добыча/.test(s) ? s.split('Добыча: ')[1] : null };
};
