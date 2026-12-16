// a3z_clcombat: v0.6.0 basic combat support for the new class/race features (full zone combat comes in v0.6.1).
(function () {
var R = G.R, CL = G.CL, E = G.E, C = G.C;
var mod = function (c, a) { return E.abilMod(c, a); };
var log = function (cb, t, s, r) { C.log(cb, t, s, r); };
var alive = function (cb) { return C.alive(cb); };
CL.inCombat = false;
CL.dcOf = function (c, abil) { return 8 + E.profB(c) + mod(c, abil); };
CL.kiDC = function (c) { return CL.dcOf(c, 'wis'); };
CL.enemySave = function (e, abil, dc, opts) { var r1 = G.d(20), r = r1; if (opts && opts.dis) r = Math.min(r1, G.d(20)); var tot = r + C.enemyMod(e, abil); return { ok: tot >= dc, total: tot }; };
CL.addEC = function (e, k) { if (e.cond.indexOf(k) < 0) e.cond.push(k); };
CL.delEC = function (e, k) { var i = e.cond.indexOf(k); if (i >= 0) e.cond.splice(i, 1); };
CL.hasEC = function (e, k) { return e.cond.indexOf(k) >= 0; };
CL.monType = function (e) { var m = R.MONSTERS[e.key] || {}; return m.undead ? 'undead' : m.beast ? 'beast' : m.fiend ? 'fiend' : m.type || 'humanoid'; };
CL.destroyCR = function (c) { var l = CL.lv(c, 'cleric'); return l >= 17 ? 4 : l >= 14 ? 3 : l >= 11 ? 2 : l >= 8 ? 1 : l >= 5 ? 0.5 : -1; };
CL.sneakOk = function (cb, c) { return !cb.sneakUsed || (CL.has(c, 'double_sneak') && !cb.sneak2); };
CL.sneakDice = function (c) { return Math.ceil(CL.lv(c, 'rogue') / 2); };
// ---- start / finish / turns ----
var _start = C.start;
C.start = function (st, keys, opts) {
  var c = st.pc; CL.ensure(c); CL.inCombat = true;
  if (CL.lv(c, 'bard') >= 20 && !c.res.insp) c.res.insp = 1; if (CL.lv(c, 'monk') >= 20 && !c.res.ki) c.res.ki = 4;
  var cb = _start(st, keys, opts);
  if (cb && CL.has(c, 'feral') && !cb.playerFirst) { var re = G.d(20) + mod(c, 'dex'); if (re > cb.pInit) { cb.pInit = re; if (re >= cb.eInit) { log(cb, 'sys', 'Звериное чутьё: ты успеваешь первым (' + re + ').'); } } }
  return cb;
};
var _finish = C.finish;
C.finish = function (st) { var c = st.pc; CL.inCombat = false; var wasFrenzy = c.effects.frenzy && c.effects.rage; ['rage', 'frenzy', 'rrDC', 'insp', 'dfavor', 'heroism', 'shield_faith', 'barkskin', 'blur', 'branding', 'magic_weapon', 'haste', 'beacon', 'greater_invis', 'stoneskin', 'fireShield', 'sacredW', 'candle', 'nimbus', 'pjudg', 'greatSeal', 'shillelagh', 'shroud'].forEach(function (k) { delete c.effects[k]; }); if (wasFrenzy) E.addCond(c, 'exhausted'); if (c.shape) c.shape = null; var r = _finish(st); if (wasFrenzy) r.summary += ' После бешенства героя ломит усталость (истощение).'; return r; };
CL.endTurn = function (st) { var c = st.pc, cb = st.combat;
  if (c.effects.nimbus) { alive(cb).forEach(function (e) { C.hitEnemy(st, e, 10, 'излучение'); }); log(cb, 'hit', 'Святой нимб опаляет врагов: по 10 излучения.'); c.effects.nimbus--; }
  if (CL.has(c, 'plague_king')) alive(cb).slice(0, 3).forEach(function (e) { var d = G.roll('2d6').total; C.hitEnemy(st, e, d, 'яд'); log(cb, 'hit', 'Чумной король: ' + e.name + ' получает ' + d + ' яда.'); });
  if (CL.has(c, 'swallow')) alive(cb).forEach(function (e) { if (CL.hasEC(e, 'restrained')) { var d = G.roll('2d6').total; C.hitEnemy(st, e, d, 'дробящий'); log(cb, 'hit', 'Трясина поглощает ' + e.name + ': ' + d + '.'); } });
  if (c.effects.rage) { c.effects.rage--; if (c.effects.rage <= 0) { delete c.effects.rage; log(cb, 'sys', 'Ярость угасает.'); if (c.effects.frenzy) { delete c.effects.frenzy; E.addCond(c, 'exhausted'); } } }
};
CL.roundReset = function (st) { var c = st.pc, cb = st.combat; cb.reckless = false; cb.shroud = false; cb.horde = false; cb.qmarkUsed = false; cb.bannerUsed = false; cb.foeUsed = false; cb.silverUsed = false; cb.rotUsed = false; cb.dstrikeUsed = false; cb.reactUsed = false; cb.ashStorm = false; cb.precise = false; cb.sneak2 = false; cb.offUsed = false; cb.frenzyUsed = false; cb.maUsed = false; cb.flurryUsed = false; cb.retal = false;
  if (c.effects.heroism) c.temp = Math.max(c.temp, c.effects.heroism);
  alive(cb).forEach(function (e) { if (e.concBy && e.concBy !== c.conc) { ['outlined', 'bane', 'restrained', 'incap', 'slowed', 'charmed'].forEach(function (k) { if (e.condBy && e.condBy[k] === e.concBy) CL.delEC(e, k); }); } if (e.blindR && cb.round > e.blindR) { CL.delEC(e, 'blinded'); e.blindR = 0; } if (e.stunR && cb.round > e.stunR) { CL.delEC(e, 'stunned'); e.stunR = 0; } });
};
// ---- enemy side ----
CL.enemySkip = function (st, e) { var c = st.pc, cb = st.combat;
  if (CL.hasEC(e, 'stunned') && e.stunR >= cb.round) { log(cb, 'enemy', e.name + ' ошеломлён и не действует.'); return true; }
  if (CL.hasEC(e, 'charmed')) { var s = CL.enemySave(e, 'wis', e.saveDC || 13); if (s.ok) { CL.delEC(e, 'charmed'); log(cb, 'enemy', e.name + ' сбрасывает очарование.'); } else { log(cb, 'enemy', e.name + ' очарован и не нападает.'); return true; } }
  if (CL.hasEC(e, 'incap')) { log(cb, 'enemy', e.name + ' не может действовать.'); var s2 = CL.enemySave(e, e.incapAbil || 'wis', e.saveDC || 13); if (s2.ok) { CL.delEC(e, 'incap'); log(cb, 'enemy', e.name + ' приходит в себя.'); } return true; }
  if (e.skipOnce) { e.skipOnce = false; log(cb, 'enemy', e.name + ' замирает в безмолвии и пропускает ход.'); return true; }
  return false; };
CL.enemyAdv = function (st, e, advs) { var c = st.pc, cb = st.combat;
  if (cb.reckless) advs.push(1); if (c.effects.blur || c.effects.greater_invis || cb.shroud) advs.push(-1);
  if (CL.hasEC(e, 'restrained') || CL.hasEC(e, 'blinded') || CL.hasEC(e, 'poisoned') || CL.hasEC(e, 'frightened')) advs.push(-1);
  if (e.mocked) { advs.push(-1); e.mocked = false; } if (e.queasy) { advs.push(-1); e.queasy = false; }
  if (CL.has(c, 'miasma') && CL.raging(c) && !R.MONSTERS[e.key].undead) { var s = CL.enemySave(e, 'con', CL.dcOf(c, 'con')); if (!s.ok) advs.push(-1); }
  if (CL.lv(c, 'rogue') >= 18) for (var i = advs.length - 1; i >= 0; i--) if (advs[i] > 0) advs.splice(i, 1);
};
CL.enemyAtkMod = function (st, e) { return CL.hasEC(e, 'bane') ? -G.d(4) : 0; };
CL.acVs = function (st, e) { var c = st.pc, cb = st.combat; var b = 0; if (CL.hunterOpt(c, 7) === 'multiattack_defense' && e.hitMeR === cb.round) b += 4; return b; };
// reactions that can turn a hit into a miss (one reaction per round)
CL.reactDefense = function (st, e, tot, ac, crit, atkMod) { var c = st.pc, cb = st.combat; if (crit || cb.reactUsed) return true; var margin = tot - ac;
  if (CL.has(c, 'cutting') && c.res.insp > 0 && margin < CL.inspDie(c)) { var d = G.d(CL.inspDie(c)); c.res.insp--; cb.reactUsed = true; if (tot - d < ac) { log(cb, 'sys', 'Острые слова: ты сбиваешь врага с толку (−' + d + ') — промах.'); return false; } log(cb, 'sys', 'Острые слова (−' + d + ') не помогли.'); return true; }
  if (CL.has(c, 'mask_parry') && c.res.insp > 0 && margin < CL.inspDie(c)) { var d2 = G.d(CL.inspDie(c)); c.res.insp--; cb.reactUsed = true; if (tot < ac + d2) { log(cb, 'sys', 'Подмена: удар приходится в пустую личину (+' + d2 + ' к КД).'); return false; } return true; }
  if (c.res.veil > 0 && margin < 6) { c.res.veil--; cb.reactUsed = true; var again = G.d(20) + (atkMod || 0); if (again < ac) { log(cb, 'sys', 'Покров тишины: удар вязнет в безмолвии — промах.'); return false; } return true; }
  return true; };
// damage reduction on a hit against the hero (uncanny dodge, deflect missiles, seal of reflection)
CL.reduceHit = function (st, e, a, dmg) { var c = st.pc, cb = st.combat;
  if (CL.lv(c, 'monk') >= 3 && (G.ZN && G.ZN.atkRanged !== undefined ? G.ZN.atkRanged : /стрел|выстрел|арбалет|лук|болт|метает|бросает|камн/i.test(a[0] || '')) && !cb.reactUsed) { var red = G.d(10) + mod(c, 'dex') + CL.lv(c, 'monk'); cb.reactUsed = true; log(cb, 'sys', 'Отражение снарядов: −' + Math.min(dmg, red) + '.'); return Math.max(0, dmg - red); }
  if ((CL.lv(c, 'rogue') >= 5 || CL.hunterOpt(c, 15) === 'uncanny_dodge') && !cb.uncanny && !cb.reactUsed) { cb.uncanny = true; cb.reactUsed = true; return Math.floor(dmg / 2); }
  if (c.res.sreflect > 0 && dmg >= 8 && !cb.reactUsed) { c.res.sreflect--; cb.reactUsed = true; log(cb, 'sys', 'Печать отражения гасит половину удара.'); return Math.floor(dmg / 2); }
  return dmg; };
CL.afterHitMe = function (st, e, dmg) { var c = st.pc, cb = st.combat; if (e.dead) return; e.hitMeR = cb.round;
  if (CL.has(c, 'ash_storm') && CL.raging(c) && !cb.ashStorm) { cb.ashStorm = true; var d = G.roll('2d6').total; C.hitEnemy(st, e, d, 'огонь'); log(cb, 'hit', 'Пепельная буря обжигает ' + e.name + ': ' + d + '.'); }
  if (c.effects.fireShield && !e.dead) { var d2 = G.roll('2d8').total; C.hitEnemy(st, e, d2, 'огонь'); log(cb, 'hit', 'Огненный щит: ' + e.name + ' получает ' + d2 + '.'); }
  if (CL.has(c, 'ash_halo') && !e.dead) { var d3 = G.roll('2d8').total; C.hitEnemy(st, e, d3, 'огонь'); log(cb, 'hit', 'Пепельный ореол: ' + d3 + ' огнём по ' + e.name + '.'); }
  if (c.res.rebuke > 0 && !e.dead && c.hp > 0 && !cb.reactUsed && (!cb.auto || cb.auto.rebuke !== false)) { c.res.rebuke = 0; cb.reactUsed = true; var sv = CL.enemySave(e, 'dex', E.spellDC(c, 'race_cha')), d4 = G.roll('3d10').total; d4 = sv.ok ? Math.floor(d4 / 2) : d4; C.hitEnemy(st, e, d4, 'огонь'); log(cb, 'hit', 'Адское возмездие (наследие тифлинга): ' + e.name + ' горит — ' + d4 + '.'); }
  if (CL.has(c, 'retaliation') && !cb.retal && !e.dead && c.hp > 0) { cb.retal = true; var keep = { a: cb.actionUsed, n: cb.attacksLeft, h: cb.hidden }; cb.attacksLeft = 1; C.attack(st, cb.enemies.indexOf(e), 0); cb.actionUsed = keep.a; cb.attacksLeft = keep.n; cb.hidden = keep.h; log(cb, 'sys', 'Ответный удар берсерка.'); }
};
CL.evade = function (c, abil, ok, d, full) { if (abil !== 'dex') return d; if (CL.has(c, 'evasion') || CL.hunterOpt(c, 15) === 'evasion') return ok ? 0 : Math.floor(full / 2); return d; };
// ---- player attacks ----
var _advFor = C.advFor;
C.advFor = function (st, e, ranged) { var c = st.pc, cb = st.combat, base = _advFor(st, e, ranged), a = [base];
  if (cb.reckless && !ranged) a.push(1); if (cb.adv1) { a.push(1); cb.adv1 = false; }
  if (CL.hasEC(e, 'outlined') || CL.hasEC(e, 'restrained') || CL.hasEC(e, 'blinded') || CL.hasEC(e, 'stunned') || CL.hasEC(e, 'incap')) a.push(1);
  if (c.effects.greater_invis) a.push(1);
  if (c.ch && c.ch.boon === 'chain' && CL.lv(c, 'warlock') >= 3 && cb.famR !== cb.round) { cb.famR = cb.round; a.push(1); }
  if (CL.has(c, 'fog_strike') && !cb.fogUsed) a.push(1);
  if (!CL.armorOk(c)) a.push(-1);
  return E.netAdv(a); };
CL.atkBonus = function (st, e, s, r) { var c = st.pc, b = 0; if (c.effects.sacredW && !s.ranged) b += c.effects.sacredW;
  if (c.effects.insp && r.die + s.hit + b < e.ac && r.die + s.hit + b + c.effects.insp >= e.ac) { var id = G.d(c.effects.insp); c.effects.insp = 0; b += id; log(st.combat, 'sys', 'Вдохновение барда: +' + id + ' к атаке.'); }
  return b; };
CL.healRoll = function (c, expr) { if (CL.has(c, 'supreme') || c.effects.beacon) { var p = G.parseDice(expr); if (p) return p.n * p.sides + (p.mod || 0); } return G.roll(expr).total; };
CL.stroke = function (st) { var c = st.pc; if (c.res.stroke > 0) { c.res.stroke = 0; log(st.combat, 'sys', 'Удача плута: промах становится попаданием.'); return true; } return false; };
CL.dice = function (expr, crit) { return G.roll(expr, crit).total; };
CL.onHit = function (st, e, s, crit, parts, w) {
  var c = st.pc, cb = st.combat, m = R.MONSTERS[e.key] || {}, add = 0, melee = !s.ranged, P = function (n, v) { add += v; parts.push(n + ' +' + v); };
  if (CL.raging(c) && melee && (s.ab === 'str' || s.beast)) P('ярость', CL.rageDmg(c));
  if (s.gwf) { add += 1; } // average gain of rerolling 1s and 2s, kept simple
  if (crit && CL.has(c, 'brutal') && melee) { var bn = CL.keys(c).brutal || 0, dd = (G.parseDice(s.dice) || { sides: 6 }).sides; var bv = G.roll(bn + 'd' + dd).total; P('сильный крит', bv); }
  if (c.effects.dfavor) P('благоволение', CL.dice('1d4', crit));
  if (c.effects.branding && melee || c.effects.branding && s.ranged) { P('клеймо', CL.dice('2d6', crit)); c.effects.branding = 0; }
  if (cb.smite && melee && !s.beast) { var lvl = -1; for (var i = 0; i < (c.slots || []).length; i++) if (c.slots[i] > 0) { lvl = i; break; } var usePact = lvl < 0 && c.pact && c.pact.cur > 0; if (lvl >= 0 || usePact) { var sl = usePact ? c.pact.lvl : lvl + 1; if (usePact) c.pact.cur--; else c.slots[lvl]--; var nd = Math.min(5, 1 + sl) + (m.undead || m.fiend ? 1 : 0); P('божественная кара (' + sl + ' кр.)', CL.dice(nd + 'd8', crit)); } cb.smite = false; }
  if (CL.has(c, 'imp_smite') && melee) P('улучшенная кара', CL.dice('1d8', crit));
  if (CL.has(c, 'div_strike') && !cb.dstrikeUsed) { cb.dstrikeUsed = true; P('божественный удар', CL.dice((CL.lv(c, 'cleric') >= 14 ? 2 : 1) + 'd8', crit)); }
  if (CL.has(c, 'rot_rage') && CL.raging(c) && !cb.rotUsed && !m.undead) { cb.rotUsed = true; P('гнилая ярость', CL.dice('1d6', crit)); }
  if (CL.has(c, 'rot_shape') && c.shape && !m.undead) P('гниль', CL.dice('1d4', crit));
  if (e.qmark && !cb.qmarkUsed) { cb.qmarkUsed = true; P('метка карантина', CL.dice((CL.lv(c, 'fighter') >= 15 ? 2 : 1) + 'd8', crit)); }
  if (CL.has(c, 'silver_oath') && m.undead && !cb.silverUsed) { cb.silverUsed = true; P('серебряная клятва', CL.dice((CL.lv(c, 'ranger') >= 11 ? 2 : 1) + 'd6', crit)); }
  if (CL.has(c, 'fog_strike') && !cb.fogUsed) { cb.fogUsed = true; P('удар из тумана', CL.dice('2d6', crit)); }
  if (CL.lv(c, 'ranger') >= 20 && !cb.foeUsed && ((c.ch && c.ch.fe) || []).indexOf(CL.monType(e)) >= 0) { cb.foeUsed = true; P('убийца врагов', Math.max(0, mod(c, 'wis'))); }
  if (c.effects.candle) P('свеча в ночи', Math.max(1, mod(c, 'cha')));
  if (c.effects.pjudg) P(CL.has(c, 'last_dawn') ? 'последний рассвет' : 'чумной суд', CL.dice('2d8', crit));
  if (CL.hasInv(c, 'lifedrinker') && melee && !s.beast) P('пьющий жизнь', Math.max(1, mod(c, 'cha')));
  if (cb.vialNext) { cb.vialNext = false; if (!m.undead) P('яд склянки', CL.dice('2d6', crit)); }
  if (cb.hurlNext && c.res.hurl > 0) { cb.hurlNext = false; c.res.hurl = 0; P('бросок сквозь ад', CL.dice('10d10')); }
  // on-hit riders with a save
  var dcK = CL.kiDC(c);
  if (cb.stunNext && c.res.ki > 0 && melee) { cb.stunNext = false; c.res.ki--; var sv = CL.enemySave(e, 'con', dcK); if (!sv.ok && !m.boss) { CL.addEC(e, 'stunned'); e.stunR = cb.round; parts.push('ошеломлён'); } else parts.push('устоял против ошеломления'); }
  if (cb.ashNext && c.res.ki > 0 && melee) { cb.ashNext = false; c.res.ki--; P('пепельный удар', CL.dice('2d6', crit)); }
  if (cb.bellNext && c.res.ki > 0 && melee) { cb.bellNext = false; c.res.ki--; P('колокол', CL.dice('1d6', crit)); var sb = CL.enemySave(e, 'con', dcK); if (!sb.ok) { e.queasy = true; parts.push('оглушён звоном'); } }
  if (cb.quiverNext && c.res.ki >= 3 && melee) { cb.quiverNext = false; c.res.ki -= 3; var sq = CL.enemySave(e, 'con', dcK), qd = G.roll('10d10').total; P('дрожащая ладонь', sq.ok ? Math.floor(qd / 2) : qd); }
  if (cb.tollNext && c.res.ki >= 5 && melee) { cb.tollNext = false; c.res.ki -= 5; var st2 = CL.enemySave(e, 'con', dcK), td = G.roll('10d10').total; P('последний удар колокола', st2.ok ? Math.floor(td / 2) : td); }
  if (cb.flurryOpen && CL.has(c, 'open_hand')) { var so = CL.enemySave(e, 'dex', dcK); if (!so.ok && !m.boss) { CL.addEC(e, 'prone'); parts.push('сбит с ног'); } }
  if (CL.has(c, 'banner_strike') && !cb.bannerUsed && melee) { cb.bannerUsed = true; var sbn = CL.enemySave(e, 'str', CL.dcOf(c, 'str')); if (!sbn.ok && !m.boss) { CL.addEC(e, 'prone'); parts.push('сбит с ног древком'); } }
  return add;
};
// attacks with horde breaker
var _attack = C.attack;
C.attack = function (st, idx, wIdx) { var c = st.pc, cb = st.combat, rolls = _attack(st, idx, wIdx);
  if (CL.hunterOpt(c, 3) === 'horde_breaker' && !cb.horde && !cb.over) { var tg = cb.enemies[idx]; var other = alive(cb).filter(function (x) { return x !== tg; })[0]; if (other) { cb.horde = true; var k = { n: cb.attacksLeft, a: cb.actionUsed }; cb.attacksLeft = 1; var r2 = _attack(st, cb.enemies.indexOf(other), wIdx); cb.attacksLeft = k.n; log(cb, 'sys', 'Сокрушитель орд: удар по второму врагу.'); rolls = rolls.concat(r2); } }
  return rolls; };
CL.extraAttack = function (st, idx, w, label, n) { var cb = st.combat, keep = { a: cb.actionUsed, n: cb.attacksLeft }; cb.attacksLeft = n || 1; var r = _attack(st, idx, w); cb.actionUsed = keep.a; cb.attacksLeft = keep.n; cb.bonusUsed = true; if (label) log(cb, 'sys', label); return r; };
// ---- hitEnemy hooks: kills (tribute, scavenger, dark blessing), charm breaks ----
var _hit = C.hitEnemy;
C.hitEnemy = function (st, e, amt, type, src) { var c = st.pc, cb = st.combat, wasDead = e.dead; if (CL._hitHook) amt = CL._hitHook(e, amt, type); var r = _hit(st, e, amt, type, src);
  if (amt > 0) { CL.delEC(e, 'charmed'); if (CL.hasEC(e, 'asleep') && false) CL.delEC(e, 'asleep'); }
  if (!wasDead && e.dead) { if (CL.has(c, 'tribute')) { var h = E.heal(c, Math.max(1, mod(c, 'cha') + Math.floor(CL.lv(c, 'warlock') / 2))); if (h) log(cb, 'heal', 'Дань князю: +' + h + ' хитов.'); }
    if (CL.has(c, 'scavenger') && CL.raging(c)) { var h2 = E.heal(c, Math.max(1, mod(c, 'con'))); if (h2) log(cb, 'heal', 'Падальщик: +' + h2 + ' хитов.'); }
    if (CL.has(c, 'unquenched') && type === 'огонь') { var h3 = E.heal(c, G.d(10)); if (h3) log(cb, 'heal', 'Неугасимый: +' + h3 + '.'); } }
  return r; };
// ---- casting ----
var _canCast = C.canCast;
C.canCast = function (c, id) { var sp = R.SPELLS[id]; if (!sp) return false; if (CL.raging(c)) return false; if (c.shape && !CL.has(c, 'beast_spells')) return false; if (!CL.armorOk(c) && sp.lvl >= 0) return false; if (sp.nocombat && CL.inCombat) return false;
  if (sp.lvl >= 6 && CL.spellCls(c, id) === 'warlock') return !!(c.res.arc && c.res.arc[sp.lvl]);
  if (sp.lvl > 0 && CL.usePact(c, id)) return true; if (sp.lvl >= 6 && c.cls === 'warlock' && CL.spellCls(c, id) !== 'warlock') return C.slotFor(c, sp.lvl) >= 0;
  return _canCast(c, id); };
CL.metaCost = function (m, sp) { if (m === 'twinned') return Math.max(1, sp.lvl); return (CL.META[m] || [0, 0])[1]; };
var _cast = C.cast;
C.cast = function (st, id, idx) {
  var c = st.pc, cb = st.combat, sp = R.SPELLS[id]; if (!sp) return [];
  var meta = cb.meta; cb.meta = null; if (meta) { var cost = CL.metaCost(meta, sp); if ((c.res.sorc || 0) < cost) { log(cb, 'sys', 'Не хватает очков чародейства на метамагию.'); meta = null; } else if (meta === 'twinned' && (sp.aoe || sp.rays || sp.beams || sp.t === 'buff' || sp.t === 'heal' || sp.t === 'util')) { log(cb, 'sys', 'Удвоить можно только заклинание на одну цель.'); meta = null; } else { c.res.sorc -= cost; log(cb, 'sys', 'Метамагия: ' + CL.META[meta][0] + ' (−' + cost + ' оч.).'); } }
  var slotsBefore = (c.slots || []).slice(), pactBefore = c.pact ? c.pact.cur : null, actBefore = cb.actionUsed;
  var cls = CL.spellCls(c, id);
  // temporary hooks: roll and save shaping, damage bonuses once per cast
  var _roll = G.roll, _d = G.d, dmgSpell = sp.t === 'attack' || sp.t === 'auto' || sp.t === 'save', firstSave = true, maxIt = false;
  if (cb.overNext && dmgSpell && sp.lvl <= 5) { if (c.res.overch > 0 || c.res.decay > 0) { maxIt = true; if (c.res.overch > 0) c.res.overch = 0; else c.res.decay = 0; log(cb, 'sys', CL.has(c, 'overchannel') ? 'Перегрузка: максимальная мощь.' : 'Распад: максимальная мощь.'); } cb.overNext = false; }
  if ((meta === 'empowered' || maxIt) && dmgSpell) G.roll = function (expr, crit) { if (maxIt) { var p = G.parseDice(expr); if (p) { var t = p.n * p.sides * (crit ? 2 : 1) + (p.mod || 0); return { total: t, dice: [], expr: expr }; } } var a = _roll(expr, crit), b = _roll(expr, crit); return a.total >= b.total ? a : b; };
  if (meta === 'heightened') G.d = function (n) { var r = _d(n); if (n === 20 && firstSave) { firstSave = false; r = Math.min(r, _d(20)); } return r; };
  var bonusOnce = 0, bonusType = null; var dt = CL.has(c, 'affinity') ? (CL.DRAGON[(c.ch && c.ch.dragon) || 'red'] || CL.DRAGON.red)[1] : null;
  var addOnce = [];
  if (dt && CL.lv(c, 'sorcerer')) addOnce.push([function (t) { return t === dt; }, Math.max(0, mod(c, 'cha'))]);
  if (CL.has(c, 'fire_will')) addOnce.push([function (t) { return t === 'огонь'; }, Math.max(0, mod(c, 'cha'))]);
  if (CL.has(c, 'rot_affinity')) addOnce.push([function (t) { return t === 'яд' || t === 'некротическая'; }, Math.max(0, mod(c, 'cha'))]);
  if (CL.has(c, 'potent') && sp.lvl === 0) addOnce.push([function () { return true; }, Math.max(0, mod(c, 'wis'))]);
  if (CL.hasInv(c, 'agonizing_blast') === false && id === 'eldritch_blast') { /* no bonus without the invocation */ }
  var precise = CL.has(c, 'precise_cut') && !cb.precise;
  CL._hitHook = function (e, amt, type) { addOnce.forEach(function (x) { if (!x.used && x[0](type) && x[1]) { amt += x[1]; x.used = true; } }); if (precise && e.hp < e.max) { amt += Math.max(0, mod(c, 'int')); precise = false; cb.precise = true; } return amt; };
  var halfSave = sp.half; if (CL.has(c, 'potent_cantrip') && sp.lvl === 0 && sp.t === 'save') sp.half = true;
  var agonOld = sp.beams; var rolls;
  try { rolls = _cast(st, id, idx); } finally { G.roll = _roll; G.d = _d; CL._hitHook = null; sp.half = halfSave; }
  // slot that was used
  var used = 0; (c.slots || []).forEach(function (v, i) { if (v < (slotsBefore[i] || 0)) used = i + 1; }); if (c.pact && pactBefore !== null && c.pact.cur < pactBefore) used = c.pact.lvl; var up = used ? used - sp.lvl : 0;
  // twin
  if (meta === 'twinned') { var tgt = C.targetOk(cb, idx), other = alive(cb).filter(function (x) { return x !== tgt; })[0]; if (other) { var snap = { s: c.slots.slice(), p: c.pact ? c.pact.cur : null, a: cb.actionUsed, b: cb.bonusUsed }; if (used && !c.pact) c.slots[used - 1]++; else if (used && c.pact && pactBefore !== null && c.pact.cur < pactBefore) c.pact.cur++; else if (used) c.slots[used - 1]++; rolls = rolls.concat(_cast(st, id, cb.enemies.indexOf(other))); c.slots = snap.s; if (c.pact) c.pact.cur = snap.p; cb.actionUsed = snap.a; cb.bonusUsed = snap.b; } }
  if (meta === 'quickened' && !sp.bonus) { cb.actionUsed = actBefore; cb.bonusUsed = true; }
  CL.spellFx(st, id, idx, up, cls);
  if (CL.has(c, 'ash_ward') && used) { var t = 2 * used + Math.max(0, mod(c, 'int')); if (t > c.temp) { c.temp = t; log(cb, 'sys', 'Пепельный оберег: ' + t + ' временных хитов.'); } }
  return rolls;
};
CL.spellFx = function (st, id, idx, up, cls) {
  var c = st.pc, cb = st.combat, sp = R.SPELLS[id], e = C.targetOk(cb, idx), dc = E.spellDC(c, cls), cm = mod(c, CL.abilFor(cls) || 'cha');
  var fx = sp.fx; if (!fx) return;
  if (sp.t === 'buff') {
    var map = { shillelagh: 1, divine_favor: 'dfavor', shield_faith: 'shield_faith', barkskin: 'barkskin', blur: 'blur', branding: 'branding', haste: 'haste', beacon: 'beacon', greater_invis: 'greater_invis', stoneskin: 'stoneskin', fire_shield: 'fireShield' };
    if (fx === 'shillelagh') c.effects.shillelagh = 1; else if (map[fx]) c.effects[map[fx]] = 1;
    if (fx === 'magic_weapon') c.effects.magic_weapon = up >= 4 ? 3 : up >= 2 ? 2 : 1;
    if (fx === 'heroism') { c.effects.heroism = Math.max(1, cm); c.temp = Math.max(c.temp, c.effects.heroism); }
    if (fx === 'false_life') { var t = G.roll('1d4+4').total + 5 * up; c.temp = Math.max(c.temp, t); log(cb, 'sys', 'Ложная жизнь: ' + t + ' временных хитов.'); }
    if (fx === 'aid') { var x = 5 * (1 + up); c.hpMax += x; c.hp += x; c.effects.aid = (c.effects.aid || 0) + x; c.aidHp = (c.aidHp || 0) + x; }
    return; }
  if (sp.t === 'save' && fx === 'mock' && e && !e.dead) { e.mocked = true; return; }
  if (sp.t === 'attack' && fx === 'poisoned' && e && !e.dead) { var sp2 = CL.enemySave(e, 'con', dc); if (!sp2.ok && !R.MONSTERS[e.key].undead) { CL.addEC(e, 'poisoned'); log(cb, 'hit', e.name + ' отравлен.'); } return; }
  if (sp.t !== 'control') return;
  var targets = sp.aoe ? alive(cb).slice(0, sp.aoe) : (e ? [e] : []);
  var mark = function (t, k) { CL.addEC(t, k); t.condBy = t.condBy || {}; if (sp.conc) { t.condBy[k] = id; t.concBy = id; } t.saveDC = dc; };
  if (fx === 'blind_pool') { var pool = G.roll(sp.pool).total + 2 * up * 5; alive(cb).sort(function (a, b) { return a.hp - b.hp; }).forEach(function (t) { if (t.hp > pool) return; pool -= t.hp; CL.addEC(t, 'blinded'); t.blindR = cb.round + 1; log(cb, 'hit', t.name + ' ослеплён вспышкой.'); }); return; }
  targets.forEach(function (t) { var m = R.MONSTERS[t.key] || {};
    if (sp.humanoid && (m.undead || m.beast)) { log(cb, 'miss', sp.name + ' не действует на ' + t.name + '.'); return; }
    if (fx === 'charm' && m.boss) { log(cb, 'miss', t.name + ' не поддаётся очарованию.'); return; }
    var s = CL.enemySave(t, sp.save || 'wis', dc); if (s.ok) { log(cb, 'miss', sp.name + ': ' + t.name + ' спасается (' + s.total + ' против СЛ ' + dc + ').'); return; }
    if (fx === 'charm') { mark(t, 'charmed'); log(cb, 'hit', t.name + ' очарован.'); }
    else if (fx === 'grovel' || fx === 'prone') { CL.addEC(t, 'prone'); log(cb, 'hit', t.name + (fx === 'grovel' ? ' падает ниц по приказу.' : ' падает на скользкой земле.')); }
    else if (fx === 'restrained') { mark(t, 'restrained'); if (sp.dmg) { var d = G.roll(sp.dmg).total; C.hitEnemy(st, t, d, sp.type); } log(cb, 'hit', t.name + ' опутан' + (sp.dmg ? ' и сдавлен' : '') + '.'); }
    else if (fx === 'outline') { mark(t, 'outlined'); log(cb, 'hit', t.name + ' очерчен призрачным огнём — по нему легко попасть.'); }
    else if (fx === 'incap') { if (m.boss) { log(cb, 'miss', t.name + ' слишком силён.'); return; } mark(t, 'incap'); t.incapAbil = sp.save || 'wis'; log(cb, 'hit', t.name + ' выведен из строя.'); }
    else if (fx === 'bane') { mark(t, 'bane'); log(cb, 'hit', t.name + ': судьба отворачивается от него.'); }
    else if (fx === 'slowed') { if (!CL.hasEC(t, 'slowed')) { t.ac -= 2; } mark(t, 'slowed'); log(cb, 'hit', t.name + ' замедлен.'); }
    else if (fx === 'fear') { if (m.boss) { mark(t, 'frightened'); log(cb, 'hit', t.name + ' испуган.'); return; } t.fled = true; cb.xp += Math.floor((m.xp || 0) / 2); log(cb, 'hit', t.name + ' в ужасе бежит.'); }
  });
};
// ---- features (buttons) ----
CL.BONUS_F = ['rage', 'rage_frenzy', 'insp', 'dirge', 'flurry', 'patient', 'martial', 'frenzy_atk', 'offhand', 'shroud', 'ash_step', 'vial', 'dirty', 'notrace', 'crow', 'retinue', 'whisper', 'quag', 'qmark', 'unshape', 'plague_wings', 'font_slot', 'cunning_hide'];
CL.FREE_F = ['reckless', 'smite', 'stun', 'ash_next', 'bell_next', 'quiver', 'toll', 'hurl_next', 'over_next', 'meta_quickened', 'meta_twinned', 'meta_heightened', 'meta_empowered', 'meta_off'];
CL.isMine = function (f) { return CL.BONUS_F.indexOf(f) >= 0 || CL.FREE_F.indexOf(f) >= 0 || CL.ACTION_F.indexOf(f) >= 0; };
CL.ACTION_F = ['lay', 'preserve', 'pyre', 'hush', 'intervention', 'sacred', 'unholy', 'seal', 'cleanse', 'candle', 'notfade', 'nimbus', 'pjudg', 'wild', 'spores', 'flock', 'requiem', 'kingmask', 'flask', 'last_pyre', 'abell', 'esleep', 'judgment', 'volley', 'wholeness', 'presence', 'breath', 'gseal', 'intim'];
CL.isBonus = function (f) { return CL.BONUS_F.indexOf(f) >= 0 || CL.FREE_F.indexOf(f) >= 0; };
CL.BEASTS = [{ id: 'wolf', name: 'Волк', lvl: 2, ac: 13, hp: 11, atk: ['укус', 4, '2d4+2', 'колющий'], n: 1 }, { id: 'black_bear', name: 'Чёрный медведь', lvl: 4, ac: 11, hp: 19, atk: ['укус и когти', 3, '2d4+2', 'рубящий'], n: 2 }, { id: 'brown_bear', name: 'Бурый медведь', lvl: 8, ac: 11, hp: 34, atk: ['когти и укус', 6, '2d6+4', 'рубящий'], n: 2 }];
CL.beastFor = function (c) { var l = CL.lv(c, 'druid'); return CL.BEASTS.filter(function (b) { return l >= b.lvl; }).pop(); };
var _damage2 = E.damage;
E.damage = function (c, amt, type, lg) { if (c.shape && amt > 0) { var a = Math.max(0, Math.floor(amt)); c.shape.hp -= a; if (c.shape.hp > 0) return a; var over = -c.shape.hp; if (lg) lg.push('Звериный облик рассыпается — ты снова в своём теле.'); c.shape = null; return over ? _damage2(c, over, type, lg) + (a - over) : a; } return _damage2(c, amt, type, lg); };
CL.aoeSave = function (st, abil, dc, dmg, type, label, n) { var cb = st.combat; alive(cb).slice(0, n || 6).forEach(function (t) { var s = CL.enemySave(t, abil, dc), d = G.roll(dmg).total; d = s.ok ? Math.floor(d / 2) : d; var got = C.hitEnemy(st, t, d, type); log(cb, s.ok ? 'miss' : 'hit', label + ': ' + t.name + ' — ' + got + (s.ok ? ' (спасся наполовину)' : '') + '.'); }); };
CL.feature = function (st, f, idx) {
  var c = st.pc, cb = st.combat, r = c.res, rolls = [], e = C.targetOk(cb, idx), cha = mod(c, 'cha'), bonus = function () { cb.bonusUsed = true; }, act = function () { cb.actionUsed = true; };
  var spend = function (k, n) { if ((r[k] || 0) < (n || 1)) return false; r[k] -= (n || 1); return true; };
  switch (f) {
    case 'rage': case 'rage_frenzy': if (!CL.raging(c) && (r.rage > 0)) { if (r.rage < 99) r.rage--; c.effects.rage = 10; if (f === 'rage_frenzy') c.effects.frenzy = 1; if (CL.has(c, 'ash_armor')) c.temp = Math.max(c.temp, CL.lv(c, 'barbarian')); c.conc = null; bonus(); log(cb, 'sys', 'ЯРОСТЬ! +' + CL.rageDmg(c) + ' к урону, сопротивление дробящему, колющему и рубящему' + (f === 'rage_frenzy' ? ', бешенство' : '') + '.'); } break;
    case 'reckless': cb.reckless = true; log(cb, 'sys', 'Безрассудная атака: преимущество на удары, но и враги бьют с преимуществом.'); break;
    case 'frenzy_atk': rolls = CL.extraAttack(st, idx, 0, 'Бешенство: удар бонусным действием.'); break;
    case 'insp': if (spend('insp')) { c.effects.insp = CL.inspDie(c); bonus(); log(cb, 'sys', 'Вдохновение (к' + CL.inspDie(c) + ') — к следующей атаке или спасброску.'); } break;
    case 'dirge': if (e && spend('insp')) { var s0 = CL.enemySave(e, 'wis', E.spellDC(c, 'bard')); bonus(); if (!s0.ok) { var dd = G.d(CL.inspDie(c)) + Math.max(0, cha); C.hitEnemy(st, e, dd, 'некротическая'); log(cb, 'hit', 'Плач по живым: ' + e.name + ' получает ' + dd + '.'); } else log(cb, 'miss', e.name + ' не слышит плача.'); } break;
    case 'flurry': if (spend('ki')) { cb.flurryOpen = true; rolls = CL.extraAttack(st, idx, { id: '_unarmed', qty: 1 }, 'Шквал ударов.', 2); cb.flurryOpen = false; cb.flurryUsed = true; } break;
    case 'martial': rolls = CL.extraAttack(st, idx, { id: '_unarmed', qty: 1 }, 'Боевые искусства: безоружный удар.'); cb.maUsed = true; break;
    case 'patient': if (spend('ki')) { c.effects.dodge = 1; bonus(); log(cb, 'sys', 'Терпеливая оборона.'); } break;
    case 'offhand': var oh = c.inv.filter(function (x) { return x.eq && x.slot === 'off'; })[0]; if (oh) { rolls = CL.extraAttack(st, idx, oh, 'Атака второй рукой.'); cb.offUsed = true; } break;
    case 'smite': cb.smite = true; log(cb, 'sys', 'Следующее попадание рукопашным оружием — божественная кара (тратится ячейка).'); break;
    case 'stun': cb.stunNext = true; log(cb, 'sys', 'Следующее попадание — ошеломляющий удар (1 ци).'); break;
    case 'ash_next': cb.ashNext = true; log(cb, 'sys', 'Следующее попадание — пепельный удар (1 ци).'); break;
    case 'bell_next': cb.bellNext = true; log(cb, 'sys', 'Следующее попадание — удар колокола (1 ци).'); break;
    case 'quiver': cb.quiverNext = true; log(cb, 'sys', 'Следующее попадание — дрожащая ладонь (3 ци).'); break;
    case 'toll': cb.tollNext = true; log(cb, 'sys', 'Следующее попадание — последний удар колокола (5 ци).'); break;
    case 'hurl_next': cb.hurlNext = true; log(cb, 'sys', 'Следующее попадание — бросок сквозь ад.'); break;
    case 'over_next': cb.overNext = true; log(cb, 'sys', 'Следующее заклинание — с максимальным уроном.'); break;
    case 'shroud': if (spend('ki', 2)) { cb.shroud = true; bonus(); log(cb, 'sys', 'Пепельный саван: атаки по тебе с помехой.'); } break;
    case 'ash_step': if (spend('ki', 2)) { cb.adv1 = true; bonus(); log(cb, 'sys', 'Пепельный шаг: ты возникаешь у врага за спиной.'); } break;
    case 'vial': if (spend('vial')) { cb.vialNext = true; bonus(); log(cb, 'sys', 'Клинок смазан чумной вытяжкой.'); } break;
    case 'dirty': if (e) { var ch1 = E.check(c, { skill: 'sleight', dc: 10 + C.enemyMod(e, 'wis') + G.d(20) - 10, noPractice: true }); rolls.push(ch1); bonus(); if (ch1.success) { cb.adv1 = true; log(cb, 'sys', 'Грязный приём удался: следующая атака с преимуществом.', ch1); } else log(cb, 'miss', 'Грязный приём не прошёл.', ch1); } break;
    case 'notrace': if (spend('noTrace')) { cb.hidden = true; bonus(); log(cb, 'sys', 'Ни следа: ты исчезаешь из виду.'); } break;
    case 'cunning_hide': rolls = C.feature(st, 'hide', idx); break;
    case 'crow': if (spend('crow')) { cb.adv1 = true; bonus(); log(cb, 'sys', 'Пепельный ворон бьёт крылом в лицо врагу.'); } break;
    case 'retinue': if (spend('retinue')) { cb.adv1 = true; bonus(); log(cb, 'sys', 'Призрачный ворон Курганного Князя кружит над врагом.'); } break;
    case 'whisper': if (e && spend('whisper')) { var sw = CL.enemySave(e, 'wis', E.spellDC(c, 'warlock')); bonus(); if (!sw.ok) { CL.addEC(e, 'frightened'); log(cb, 'hit', e.name + ' слышит шёпот Матери и дрожит.'); } else log(cb, 'miss', e.name + ' не слышит шёпота.'); } break;
    case 'quag': if (e && spend('quag')) { var sq = CL.enemySave(e, 'str', E.spellDC(c, 'ranger')); bonus(); if (!sq.ok) { CL.addEC(e, 'restrained'); e.saveDC = E.spellDC(c, 'ranger'); log(cb, 'hit', e.name + ' вязнет в трясине.'); } else log(cb, 'miss', e.name + ' выдирается из трясины.'); } break;
    case 'qmark': if (e) { cb.enemies.forEach(function (x) { x.qmark = false; }); e.qmark = true; bonus(); log(cb, 'sys', e.name + ' помечен карантинной меткой.'); } break;
    case 'plague_wings': if (e && spend('sorc', 3)) { var sp3 = CL.enemySave(e, 'con', E.spellDC(c, 'sorcerer')); bonus(); if (!sp3.ok) { CL.addEC(e, 'poisoned'); log(cb, 'hit', e.name + ' отравлен мором.'); } else log(cb, 'miss', e.name + ' устоял.'); } break;
    case 'unshape': c.shape = null; bonus(); log(cb, 'sys', 'Ты возвращаешься в свой облик.'); break;
    case 'font_slot': var lv = CL.fontToSlot(c); if (lv) { bonus(); log(cb, 'sys', 'Гибкое колдовство: создана ячейка ' + lv + ' круга.'); } break;
    case 'meta_quickened': case 'meta_twinned': case 'meta_heightened': case 'meta_empowered': cb.meta = f.slice(5); log(cb, 'sys', 'Метамагия на следующее заклинание: ' + CL.META[cb.meta][0] + '.'); break;
    case 'meta_off': cb.meta = null; break;
    // actions
    case 'lay': if (r.lay > 0) { var need = c.hpMax - c.hp, cure = (E.hasCond(c, 'poisoned') || E.hasCond(c, 'plague')) && r.lay >= 5; if (cure) { r.lay -= 5; E.delCond(c, 'poisoned'); E.delCond(c, 'plague'); } var h = Math.min(need, r.lay); r.lay -= h; E.heal(c, h); act(); log(cb, 'heal', 'Наложение рук: +' + h + ' хитов' + (cure ? ', болезнь и яд сняты' : '') + ' (осталось ' + r.lay + ').'); } break;
    case 'preserve': if (spend('channel')) { var cap = Math.floor(c.hpMax / 2), hh = Math.max(0, Math.min(5 * CL.lv(c, 'cleric'), cap - c.hp)); E.heal(c, hh); act(); log(cb, 'heal', 'Сохранение жизни: +' + hh + ' хитов.'); } break;
    case 'pyre': if (spend('channel')) { act(); CL.aoeSave(st, 'dex', E.spellDC(c, 'cleric'), '2d10+' + CL.lv(c, 'cleric'), 'огонь', 'Очищающий костёр'); } break;
    case 'hush': if (e && spend('channel')) { act(); var sh = CL.enemySave(e, 'wis', E.spellDC(c, 'cleric')); if (!sh.ok && !R.MONSTERS[e.key].boss) { e.skipOnce = true; log(cb, 'hit', 'Безмолвие: ' + e.name + ' цепенеет.'); } else log(cb, 'miss', e.name + ' стряхивает тишину.'); } break;
    case 'intervention': if (spend('intervention')) { act(); var roll = G.d(100), ok = CL.lv(c, 'cleric') >= 20 || roll <= CL.lv(c, 'cleric'); if (ok) { E.heal(c, c.hpMax); ['poisoned', 'plague', 'frightened', 'paralyzed'].forEach(function (k) { E.delCond(c, k); }); alive(cb).forEach(function (x) { if (R.MONSTERS[x.key].undead && !R.MONSTERS[x.key].boss) { x.fled = true; } }); log(cb, 'heal', 'Божественное вмешательство (' + roll + '): небо отвечает — раны закрываются, нежить бежит.'); } else { r.intervention = 1; log(cb, 'miss', 'Божественное вмешательство (' + roll + '): ответа нет.'); } } break;
    case 'sacred': if (spend('channel')) { c.effects.sacredW = Math.max(1, cha); act(); log(cb, 'sys', 'Священное оружие: +' + c.effects.sacredW + ' к атакам.'); } break;
    case 'unholy': if (spend('channel')) { act(); alive(cb).forEach(function (x) { var m = R.MONSTERS[x.key]; if (!m.undead && !m.fiend) return; var s = CL.enemySave(x, 'wis', E.spellDC(c, 'paladin')); if (!s.ok && !m.boss) { x.fled = true; cb.xp += Math.floor(m.xp / 2); log(cb, 'hit', x.name + ' бежит от твоей клятвы.'); } else log(cb, 'miss', x.name + ' выдерживает.'); }); } break;
    case 'seal': if (e && spend('channel')) { act(); var ss = CL.enemySave(e, 'wis', E.spellDC(c, 'paladin')); if (!ss.ok) { CL.addEC(e, 'restrained'); e.saveDC = E.spellDC(c, 'paladin'); log(cb, 'hit', 'Печать карантина сковывает ' + e.name + '.'); } else log(cb, 'miss', e.name + ' ломает печать.'); } break;
    case 'cleanse': if (spend('channel')) { act(); E.delCond(c, 'poisoned'); E.delCond(c, 'plague'); var hc = E.heal(c, 2 * CL.lv(c, 'paladin')); log(cb, 'heal', 'Очищение: +' + hc + ', болезнь и яд сняты.'); } break;
    case 'candle': if (spend('channel')) { c.effects.candle = 1; act(); log(cb, 'sys', 'Свеча в ночи: оружие горит светом.'); } break;
    case 'notfade': if (spend('channel')) { act(); var hn = E.heal(c, G.roll('2d8').total + CL.lv(c, 'paladin')); log(cb, 'heal', 'Не угаснет: +' + hn + '.'); } break;
    case 'nimbus': if (spend('nimbus')) { c.effects.nimbus = 10; act(); log(cb, 'sys', 'Святой нимб вспыхивает вокруг тебя.'); } break;
    case 'pjudg': if (spend(CL.has(c, 'last_dawn') ? 'lastDawn' : 'pjudg')) { c.effects.pjudg = 1; act(); log(cb, 'sys', CL.has(c, 'last_dawn') ? 'Последний рассвет.' : 'Чумной суд.'); } break;
    case 'wild': var b = CL.beastFor(c); if (b && spend('wild')) { if (r.wild >= 98) r.wild = 99; c.shape = { id: b.id, name: b.name, ac: b.ac, hp: b.hp, max: b.hp, atk: b.atk, n: b.n }; act(); cb.attacksLeft = b.n; log(cb, 'sys', 'Дикий облик: ' + b.name + ' (' + b.hp + ' хитов, КД ' + b.ac + ').'); } break;
    case 'spores': if (spend('spores')) { act(); alive(cb).forEach(function (x) { var s = CL.enemySave(x, 'con', E.spellDC(c, 'druid')); if (!s.ok && !R.MONSTERS[x.key].undead) { CL.addEC(x, 'poisoned'); log(cb, 'hit', x.name + ' кашляет спорами — отравлен.'); } }); } break;
    case 'flock': if (spend('flock')) { act(); CL.aoeSave(st, 'dex', E.spellDC(c, 'druid'), '3d8', 'колющий', 'Стая ворон'); } break;
    case 'requiem': if (spend('requiem')) { act(); alive(cb).forEach(function (x) { var m = R.MONSTERS[x.key], s = CL.enemySave(x, 'wis', E.spellDC(c, 'bard')); if (!s.ok && !m.boss) { x.fled = true; cb.xp += Math.floor(m.xp / 2); log(cb, 'hit', x.name + ' бежит от реквиема.'); } else log(cb, 'miss', x.name + ' выдерживает реквием.'); }); } break;
    case 'kingmask': if (spend('kingMask')) { act(); alive(cb).forEach(function (x) { var s = CL.enemySave(x, 'wis', E.spellDC(c, 'bard')); if (!s.ok && !R.MONSTERS[x.key].undead) { x.skipOnce = true; log(cb, 'hit', x.name + ' склоняет голову перед маской.'); } }); } break;
    case 'flask': if (spend('flask')) { act(); alive(cb).slice(0, 4).forEach(function (x) { var s = CL.enemySave(x, 'con', CL.dcOf(c, 'int')), d = G.roll('4d6').total; d = s.ok ? Math.floor(d / 2) : d; C.hitEnemy(st, x, d, 'яд'); if (!s.ok && !R.MONSTERS[x.key].undead) CL.addEC(x, 'poisoned'); log(cb, 'hit', 'Чумная склянка: ' + x.name + ' — ' + d + (s.ok ? '' : ', отравлен') + '.'); }); } break;
    case 'last_pyre': if (spend('ki', 4)) { act(); CL.aoeSave(st, 'dex', CL.kiDC(c), '8d6', 'огонь', 'Последний костёр'); } break;
    case 'abell': if (spend('abell')) { act(); alive(cb).forEach(function (x) { var s = CL.enemySave(x, 'wis', CL.kiDC(c)); if (!s.ok) { CL.addEC(x, 'frightened'); log(cb, 'hit', x.name + ' испуган набатом.'); } }); } break;
    case 'esleep': if (e && spend('esleep')) { act(); var se = CL.enemySave(e, 'wis', E.spellDC(c, 'warlock')); if (!se.ok && !R.MONSTERS[e.key].boss) { CL.addEC(e, 'asleep'); log(cb, 'hit', e.name + ' засыпает вечным сном.'); } else log(cb, 'miss', e.name + ' не засыпает.'); } break;
    case 'judgment': if (e && spend('judgment')) { act(); var sj = CL.enemySave(e, 'con', E.spellDC(c, 'warlock')), dj = G.roll('8d10').total; dj = sj.ok ? Math.floor(dj / 2) : dj; C.hitEnemy(st, e, dj, 'некротическая'); log(cb, 'hit', 'Курганный суд: ' + e.name + ' — ' + dj + '.'); } break;
    case 'volley': var vw = CL.hunterOpt(c, 11); alive(cb).forEach(function (x) { if (cb.over) return; var k = { n: cb.attacksLeft }; cb.attacksLeft = 1; rolls = rolls.concat(_attack(st, cb.enemies.indexOf(x), 0)); cb.attacksLeft = k.n; }); cb.actionUsed = true; log(cb, 'sys', vw === 'whirlwind' ? 'Вихрь клинков.' : 'Залп по всем врагам.'); break;
    case 'wholeness': if (spend('wholeness')) { act(); var hw = E.heal(c, 3 * CL.lv(c, 'monk')); log(cb, 'heal', 'Целостность тела: +' + hw + '.'); } break;
    case 'presence': if (spend('sorc', 5)) { act(); alive(cb).forEach(function (x) { var s = CL.enemySave(x, 'wis', E.spellDC(c, 'sorcerer')); if (!s.ok) { CL.addEC(x, 'frightened'); log(cb, 'hit', x.name + ' испуган драконьим величием.'); } }); } break;
    case 'intim': if (e) { act(); var si = CL.enemySave(e, 'wis', CL.dcOf(c, 'cha')); if (!si.ok && !R.MONSTERS[e.key].boss) { CL.addEC(e, 'frightened'); log(cb, 'hit', e.name + ' испуган твоим видом.'); } else log(cb, 'miss', e.name + ' не дрогнул.'); } break;
    case 'breath': if (spend('breath')) { act(); var rd = CL.raceData(c), nd = c.lvl >= 16 ? 5 : c.lvl >= 11 ? 4 : c.lvl >= 6 ? 3 : 2; CL.aoeSave(st, rd.breathSave || 'dex', CL.dcOf(c, 'con'), nd + 'd6', rd.breathType || 'огонь', 'Дыхание (' + (rd.breathType || 'огонь') + ')', 3); } break;
    case 'gseal': if (spend('gseal')) { c.effects.greatSeal = 1; act(); log(cb, 'sys', 'Великая печать: сопротивление всему урону.'); } break;
  }
  return rolls;
};
CL.fontToSlot = function (c, lvl) { var cost = { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 }; lvl = lvl || 1; for (var l = lvl; l >= 1; l--) { if ((c.res.sorc || 0) >= cost[l] && c.slotsMax.length >= l) { c.res.sorc -= cost[l]; c.slots[l - 1] = (c.slots[l - 1] || 0) + 1; return l; } } return 0; };
CL.slotToFont = function (c, lvl) { var max = CL.resMax(c, 'sorc'); for (var i = (lvl || 1) - 1; i < c.slots.length; i++) if (c.slots[i] > 0) { c.slots[i]--; c.res.sorc = Math.min(max, (c.res.sorc || 0) + i + 1); return i + 1; } return 0; };
// ---- buttons for the combat bar ----
CL.buttons = function (st) {
  var c = st.pc, cb = st.combat, r = c.res, M = [], B = [], F = [], b = function (arr, f, t) { arr.push('<button data-f="' + f + '">' + t + '</button>'); };
  var act = !cb.actionUsed, bon = !cb.bonusUsed, melee = (function () { var w = E.equipped(c, 'weapon'); return !w || (R.ITEMS[w.id].props || []).indexOf('ranged') < 0; })();
  if (CL.lv(c, 'barbarian') && bon && !CL.raging(c) && r.rage > 0) { b(B, 'rage', 'Ярость (' + (r.rage >= 99 ? '∞' : r.rage) + ')'); if (CL.has(c, 'frenzy')) b(B, 'rage_frenzy', 'Ярость с бешенством'); }
  if (CL.lv(c, 'barbarian') >= 2 && act && !cb.reckless) b(F, 'reckless', 'Безрассудно');
  if (CL.raging(c) && c.effects.frenzy && bon && cb.actionUsed && !cb.over) b(B, 'frenzy_atk', 'Удар в бешенстве');
  if (r.insp > 0 && bon && !c.effects.insp) b(B, 'insp', 'Вдохновить себя (к' + CL.inspDie(c) + ')');
  if (CL.has(c, 'dirge') && r.insp > 0 && bon) b(B, 'dirge', 'Плач по живым');
  if (CL.lv(c, 'monk')) { if (cb.actionUsed && bon && !cb.maUsed) b(B, 'martial', 'Безоружный удар (бонус)'); if (cb.actionUsed && bon && r.ki > 0) b(B, 'flurry', 'Шквал ударов (1 ци)'); if (bon && r.ki > 0) b(B, 'patient', 'Терпеливая оборона (1 ци)'); if (CL.lv(c, 'monk') >= 5 && r.ki > 0 && !cb.stunNext && act) b(F, 'stun', 'Ошеломить при попадании'); }
  if (CL.has(c, 'ash_strike') && r.ki > 0 && !cb.ashNext) b(F, 'ash_next', 'Пепельный удар'); if (CL.has(c, 'shroud') && r.ki >= 2 && bon) b(B, 'shroud', 'Саван (2 ци)'); if (CL.has(c, 'ash_step') && r.ki >= 2 && bon) b(B, 'ash_step', 'Пепельный шаг (2 ци)');
  if (CL.has(c, 'bell_strike') && r.ki > 0 && !cb.bellNext) b(F, 'bell_next', 'Удар колокола'); if (CL.has(c, 'quivering') && r.ki >= 3 && !cb.quiverNext) b(F, 'quiver', 'Дрожащая ладонь'); if (CL.has(c, 'last_toll') && r.ki >= 5 && !cb.tollNext) b(F, 'toll', 'Последний удар');
  var off = c.inv.filter(function (x) { return x.eq && x.slot === 'off'; })[0]; if (off && cb.actionUsed && bon && !cb.offUsed) b(B, 'offhand', 'Атака второй рукой');
  if (CL.lv(c, 'paladin') >= 2 && !cb.smite && melee && ((c.slots || []).some(function (v) { return v > 0; }) || c.pact && c.pact.cur > 0)) b(F, 'smite', 'Кара на попадание');
  if (r.lay > 0 && act && c.hp < c.hpMax) b(M, 'lay', 'Наложение рук (' + r.lay + ')');
  if (r.channel > 0 && act) { if (CL.subOfCls(c, 'cleric') === 'life') b(M, 'preserve', 'Сохранение жизни'); if (CL.subOfCls(c, 'cleric') === 'ash') b(M, 'pyre', 'Очищающий костёр'); if (CL.subOfCls(c, 'cleric') === 'silent') b(M, 'hush', 'Безмолвие');
    if (CL.lv(c, 'paladin') >= 3) { var po = CL.subOfCls(c, 'paladin'); if (po === 'devotion') { b(M, 'sacred', 'Священное оружие'); b(M, 'unholy', 'Изгнание нечестивых'); } if (po === 'quarantine') { b(M, 'seal', 'Печать карантина'); b(M, 'cleanse', 'Очищение'); } if (po === 'last_light') { b(M, 'candle', 'Свеча в ночи'); b(M, 'notfade', 'Не угаснет'); } } }
  if (r.intervention > 0 && act) b(M, 'intervention', 'Божественное вмешательство');
  if (r.nimbus > 0 && act) b(M, 'nimbus', 'Святой нимб'); if ((r.pjudg > 0 || r.lastDawn > 0) && act) b(M, 'pjudg', CL.has(c, 'last_dawn') ? 'Последний рассвет' : 'Чумной суд');
  if (CL.lv(c, 'druid') >= 2 && !c.shape && r.wild > 0 && act && CL.beastFor(c)) b(M, 'wild', 'Дикий облик: ' + CL.beastFor(c).name);
  if (c.shape && bon) b(B, 'unshape', 'Сбросить облик');
  if (r.spores > 0 && act) b(M, 'spores', 'Споровое облако'); if (r.flock > 0 && act) b(M, 'flock', 'Стая ворон'); if (r.crow > 0 && bon) b(B, 'crow', 'Вестник-ворон');
  if (r.requiem > 0 && act) b(M, 'requiem', 'Реквием'); if (r.kingMask > 0 && act) b(M, 'kingmask', 'Маска короля');
  if (r.vial > 0 && bon && !cb.vialNext) b(B, 'vial', 'Склянка на клинок'); if (r.flask > 0 && act) b(M, 'flask', 'Чумная склянка'); if (CL.has(c, 'dirty_trick') && bon) b(B, 'dirty', 'Грязный приём'); if (r.noTrace > 0 && bon) b(B, 'notrace', 'Ни следа');
  if (CL.lv(c, 'rogue') >= 2 && c.cls !== 'rogue' && bon) b(B, 'cunning_hide', 'Спрятаться (бонус)');
  if (r.last_pyre !== undefined) { } if (CL.has(c, 'last_pyre') && r.ki >= 4 && act) b(M, 'last_pyre', 'Последний костёр (4 ци)'); if (r.abell > 0 && act) b(M, 'abell', 'Набат');
  if (r.whisper > 0 && bon) b(B, 'whisper', 'Шёпот Матери'); if (r.esleep > 0 && act) b(M, 'esleep', 'Вечный сон'); if (r.retinue > 0 && bon) b(B, 'retinue', 'Свита из праха'); if (r.judgment > 0 && act) b(M, 'judgment', 'Курганный суд'); if (r.hurl > 0 && !cb.hurlNext) b(F, 'hurl_next', 'Бросок сквозь ад');
  if (r.quag > 0 && bon) b(B, 'quag', 'Трясина'); if (CL.has(c, 'qmark') && bon) b(B, 'qmark', 'Карантинная метка');
  if (CL.hunterOpt(c, 11) && act) b(M, 'volley', CL.hunterOpt(c, 11) === 'whirlwind' ? 'Вихрь' : 'Залп');
  if (r.wholeness > 0 && act && c.hp < c.hpMax) b(M, 'wholeness', 'Целостность тела');
  if (CL.has(c, 'presence') && r.sorc >= 5 && act) b(M, 'presence', 'Драконье присутствие'); if (CL.has(c, 'plague_wings') && r.sorc >= 3 && bon) b(B, 'plague_wings', 'Мор на крыльях');
  if (CL.lv(c, 'sorcerer') >= 2 && r.sorc >= 2 && bon) b(B, 'font_slot', 'Очки → ячейка');
  ((c.ch && c.ch.meta) || []).forEach(function (m) { if (['quickened', 'twinned', 'heightened', 'empowered'].indexOf(m) >= 0 && r.sorc >= Math.max(1, CL.META[m][1]) && cb.meta !== m) b(F, 'meta_' + m, CL.META[m][0].split(' ')[0]); }); if (cb.meta) b(F, 'meta_off', 'Без метамагии');
  if (CL.has(c, 'intim_presence') && act) b(M, 'intim', 'Пугающее присутствие');
  if ((r.overch > 0 || r.decay > 0) && !cb.overNext) b(F, 'over_next', CL.has(c, 'overchannel') ? 'Перегрузка' : 'Распад');
  if (r.gseal > 0 && act) b(M, 'gseal', 'Великая печать');
  if (r.breath > 0 && act) b(M, 'breath', 'Дыхание (' + (CL.raceData(c).breathType || 'огонь') + ')');
  return { main: M, bonus: B, free: F };
};
CL.bonusLeft = function (st) { var bt = CL.buttons(st); return bt.bonus.length > 0; };
// ---- patch hooks for older code paths ----
var _feature = C.feature;
C.feature = function (st, f, idx) { var c = st.pc, cb = st.combat; if (CL.isMine(f)) return CL.feature(st, f, idx); var r = _feature(st, f, idx);
  if (f === 'secondWind' && CL.has(c, 'rally')) { var t = CL.lv(c, 'fighter'); if (t > c.temp) { c.temp = t; log(cb, 'sys', 'Клич знамени: ' + t + ' временных хитов.'); } }
  if (f === 'actionSurge' && CL.has(c, 'glory')) { var h = E.heal(c, 2 * CL.lv(c, 'fighter')); if (h) log(cb, 'heal', 'Неувядающая слава: +' + h + '.'); }
  return r; };
})();
