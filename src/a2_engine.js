// a2_engine: character, checks, saves, inventory, rests, levels, combat. The ONLY source of truth for mechanics.
G.E = {};
var R = G.R;
G.E.newChar = function (o) {
  var race = R.RACES[o.race], cls = R.CLASSES[o.cls], bg = R.bgOf ? R.bgOf(o) : R.BACKGROUNDS[o.bg];
  var c = { name: o.name || 'Безымянный', race: o.race, cls: o.cls, bg: o.bg, base: G.clone(o.base), abil: {}, lvl: 1, xp: 0,
    skills: [], expertise: [], inv: [], gold: 0, cond: [], deathSaves: { s: 0, f: 0 }, dead: false, temp: 0,
    res: {}, cantrips: (cls.cantrips || []).slice(), spells: [], slots: [], slotsMax: [], conc: null, effects: {}, al: G.AL.make(o.align), epic: [], oath: null, gender: (o.gender === 'f' || o.gender === 'n') ? o.gender : 'm', look: G.AP.norm(o.look, o.gender) };
  R.ABIL.forEach(function (a) { c.abil[a] = G.clamp((o.base[a] || 10) + ((race.bonus || {})[a] || 0), 3, 20); });
  var sk = {};
  (race.skills || []).forEach(function (s) { sk[s] = 1; });
  (bg.skills || []).forEach(function (s) { sk[s] = 1; });
  (o.skills || []).forEach(function (s) { if (R.SKILLS[s]) sk[s] = 1; });
  c.skills = Object.keys(sk);
  if (cls.expertise) c.expertise = (o.expertise && o.expertise.length ? o.expertise : c.skills).filter(function (s) { return sk[s]; }).slice(0, cls.expertise);
  cls.gear.concat(bg.gear).forEach(function (id) { G.E.addItem(c, id, 1, true); });
  c.gold = bg.gold + 5 * (1 + Math.floor(G.rng() * 4));
  G.E.autoEquip(c);
  c.hpMax = cls.hd + G.mod(c.abil.con) + (race.hpPerLevel || 0) + G.R.SOLO_HP1; c.hp = c.hpMax; c.hd = 1; // solo-hero rule: extra HP at level 1
  G.E.refreshSpells(c, true);
  G.E.resetRes(c, 'long'); if (G.SK) G.SK.ensure(c);
  if (c.cls === 'wizard') { c.effects.mage_armor = 1; c.slots[0] = Math.max(0, c.slots[0] - 1); }
  return c;
};
G.E.roll4d6 = function () { var r = [G.d(6), G.d(6), G.d(6), G.d(6)].sort(function (a, b) { return a - b; }); return { dice: r, total: r[1] + r[2] + r[3] }; };
G.E.pointBuyCost = function (base) { var t = 0; for (var i = 0; i < R.ABIL.length; i++) { var v = base[R.ABIL[i]]; if (R.POINT_COST[v] === undefined) return 999; t += R.POINT_COST[v]; } return t; };
G.E.suggestArray = function (cls, vals) { // place sorted values by class priority
  var pri = { fighter: ['str', 'con', 'dex', 'wis', 'cha', 'int'], rogue: ['dex', 'con', 'wis', 'int', 'cha', 'str'], wizard: ['int', 'con', 'dex', 'wis', 'cha', 'str'], cleric: ['wis', 'con', 'str', 'cha', 'dex', 'int'], ranger: ['dex', 'wis', 'con', 'str', 'int', 'cha'], warlock: ['cha', 'con', 'dex', 'wis', 'int', 'str'] }[cls];
  var v = vals.slice().sort(function (a, b) { return b - a; }), o = {}; pri.forEach(function (a, i) { o[a] = v[i]; }); return o;
};
G.E.profB = function (c) { return R.prof(c.lvl); };
G.E.abilMod = function (c, a) { return G.mod(c.abil[a] + (G.IS ? G.IS.abilBonus(c, a) : 0)); };
G.E.skillMod = function (c, s) { var d = R.SKILLS[s]; var m = G.E.abilMod(c, d[1]); if (c.skills.indexOf(s) >= 0) m += G.E.profB(c) * (c.expertise.indexOf(s) >= 0 ? 2 : 1); return m; };
G.E.saveMod = function (c, a) { var m = G.E.abilMod(c, a); if (R.CLASSES[c.cls].saves.indexOf(a) >= 0 || (a === 'wis' && c.cls === 'rogue' && c.lvl >= 15)) m += G.E.profB(c); if (G.AL.oathKept(c)) m += 1; if (G.EP.has(c, 'fate')) m += 1; m += G.IS.sum(c, 'saveBonus'); return m; };
G.E.hasCond = function (c, k) { return c.cond.indexOf(k) >= 0; };
G.E.addCond = function (c, k) { if (R.CONDITIONS[k] && c.cond.indexOf(k) < 0) { c.cond.push(k); return true; } return false; };
G.E.delCond = function (c, k) { var i = c.cond.indexOf(k); if (i >= 0) { c.cond.splice(i, 1); return true; } return false; };
// --- inventory
G.E.findItem = function (c, id) { for (var i = 0; i < c.inv.length; i++) if (c.inv[i].id === id) return c.inv[i]; return null; };
G.E.addItem = function (c, id, qty, silent, custom) {
  qty = qty || 1; var def = R.ITEMS[id];
  if (!def && !custom) return null;
  var stack = def && (def.kind === 'potion' || def.kind === 'throw' || def.kind === 'gear' || def.kind === 'ammo');
  var it = stack ? G.E.findItem(c, id) : null;
  if (it) { it.qty += qty; return it; }
  it = { id: id, name: def ? def.name : custom.name, kind: def ? def.kind : (custom.kind || 'trinket'), qty: qty, eq: false };
  if (custom && custom.desc) it.desc = custom.desc;
  if (!stack && qty > 1) { it.qty = 1; c.inv.push(it); for (var k = 1; k < qty; k++) c.inv.push(G.clone(it)); return it; }
  c.inv.push(it); return it;
};
G.E.removeItem = function (c, id, qty) { qty = qty || 1; var it = G.E.findItem(c, id); if (!it) return false; it.qty -= qty; if (it.qty <= 0) { c.inv.splice(c.inv.indexOf(it), 1); G.E.autoEquip(c, true); } return true; };
G.E.hasEq = function (c, id) { var it = G.E.findItem(c, id), d = R.ITEMS[id]; if (!it || !d) return false; if (d.slot) return !!(it.eq && (!d.attune || it.att)); return !!(it.eq || d.kind === 'gear'); };
G.E.autoEquip = function (c, keep) {
  var best = { armor: null, shield: null, weapon: null }, sc = function (it) { var d = R.ITEMS[it.id]; if (!d) return -1; if (d.kind === 'armor') return d.ac + Math.min(d.dexMax, G.mod(c.abil.dex)); if (d.kind === 'weapon') return G.diceMax(d.dmg) + (d.bonus || 0) * 3 + (d.props.indexOf('ranged') >= 0 ? -0.5 : 0); return 1; };
  c.inv.forEach(function (it) { var d = R.ITEMS[it.id]; if (!d || it.slot === 'off') return; if (keep && it.eq) { best[d.kind] = it; return; } if ((d.kind === 'armor' || d.kind === 'shield' || d.kind === 'weapon') && (!best[d.kind] || sc(it) > sc(best[d.kind]))) best[d.kind] = it; });
  c.inv.forEach(function (it) { var d = R.ITEMS[it.id]; if (d && it.slot !== 'off' && (d.kind === 'armor' || d.kind === 'shield' || d.kind === 'weapon')) it.eq = (best[d.kind] === it); });
  var w = best.weapon && R.ITEMS[best.weapon.id]; if (w && w.props.indexOf('two') >= 0 && best.shield) best.shield.eq = false;
  if (G.IS) G.IS.fixSlots(c);
};
G.E.equip = function (c, idx, slot) { return G.IS.equip(c, idx, slot).ok; };
G.E.equipped = function (c, kind) { for (var i = 0; i < c.inv.length; i++) { var d = R.ITEMS[c.inv[i].id]; if (c.inv[i].eq && d && d.kind === kind && c.inv[i].slot !== 'off') return c.inv[i]; } return null; };
G.E.weapons = function (c) { var seen = {}; return c.inv.filter(function (it) { var d = R.ITEMS[it.id]; if (!d || d.kind !== 'weapon' || seen[it.id]) return false; seen[it.id] = 1; return true; }); };
G.E.ac = function (c) {
  var a = G.E.equipped(c, 'armor'), s = G.E.equipped(c, 'shield'), dm = G.E.abilMod(c, 'dex'), ac;
  if (a) { var d = R.ITEMS[a.id]; ac = d.ac + G.IS.bonus(a) + Math.min(d.dexMax, dm); } else ac = (c.effects.mage_armor ? 13 : 10) + dm;
  if (s) ac += 2 + G.IS.bonus(s); ac += G.IS.sum(c, 'acBonus'); if (c.cls === 'fighter' && c.lvl >= 10) ac += 1; if (G.EP.has(c, 'warding')) ac += 1; if (c.effects.shield) ac += 5; if (G.SK) { if (a && G.SK.has(c, 'guardian')) ac += 1; if (!a && G.SK.has(c, 'nimble')) ac += 1; } return ac;
};
G.E.spellDC = function (c) { var a = R.CLASSES[c.cls].castAbil; return a ? 8 + G.E.profB(c) + G.E.abilMod(c, a) + (G.SK && G.SK.has(c, 'gifted') ? 1 : 0) : 0; };
G.E.spellAtk = function (c) { var a = R.CLASSES[c.cls].castAbil; return a ? G.E.profB(c) + G.E.abilMod(c, a) + (G.EP.has(c, 'prowess') ? 2 : 0) + (G.SK && G.SK.has(c, 'gifted') ? 1 : 0) : 0; };
G.E.maxSpellLvl = function (c) { var t = R.CLASSES[c.cls].caster; if (!t) return 0; if (t === 'pact') return R.PACT[c.lvl][1]; var s = R.SLOTS[t][c.lvl]; return s.length; };
G.E.refreshSpells = function (c, init) {
  var cls = R.CLASSES[c.cls], t = cls.caster; if (!t) return;
  var max = G.E.maxSpellLvl(c), n = R.KNOWN[t][c.lvl], known = c.spells.slice();
  var cand = cls.spells.filter(function (s) { return known.indexOf(s) < 0 && R.SPELLS[s].lvl <= max; });
  if (!init) cand.sort(function (a, b) { return R.SPELLS[b].lvl - R.SPELLS[a].lvl; });
  var haveTop = known.some(function (s) { return R.SPELLS[s].lvl === max; });
  cand.forEach(function (s) { if (known.length < n && (haveTop || R.SPELLS[s].lvl === max || init)) { known.push(s); if (R.SPELLS[s].lvl === max) haveTop = true; } });
  cand.forEach(function (s) { if (known.length < n && known.indexOf(s) < 0) known.push(s); });
  c.spells = known;
  if (t === 'pact') { c.slotsMax = []; var p = R.PACT[c.lvl]; for (var i = 0; i < p[1]; i++) c.slotsMax.push(i === p[1] - 1 ? p[0] : 0); }
  else c.slotsMax = R.SLOTS[t][c.lvl].slice();
  if (G.EP.has(c, 'recall') && c.slotsMax.length) c.slotsMax[c.slotsMax.length - 1]++;
  if (t === 'pact') Object.keys(R.ARCANUM).forEach(function (l) { if (c.lvl >= +l) { var lv = R.ARCANUM[l]; if (!c.spells.some(function (s) { return R.SPELLS[s].lvl === lv; })) { var pick = cls.spells.filter(function (s) { return R.SPELLS[s].lvl === lv; })[0]; if (pick) c.spells.push(pick); } } });
  if (init || !c.slots || c.slots.length !== c.slotsMax.length) c.slots = c.slotsMax.slice();
  if (cls.cantrips && c.lvl >= 1) c.cantrips = cls.cantrips.slice();
};
G.E.resetRes = function (c, kind) {
  if (kind === 'long' && G.IS) G.IS.recharge(c);
  var r = c.res;
  if (c.cls === 'fighter') { r.secondWind = 1; r.actionSurge = c.lvl >= 17 ? 2 : c.lvl >= 2 ? 1 : 0; }
  if (c.cls === 'cleric') r.channel = !G.AL.faithOk(c) ? 0 : c.lvl >= 18 ? 3 : c.lvl >= 6 ? 2 : c.lvl >= 2 ? 1 : 0;
  if (c.cls === 'warlock') c.slots = c.slotsMax.slice();
  if (kind === 'long') {
    r.resolve = G.EP.has(c, 'immortality') ? 2 : 1;
    if (c.cls === 'warlock') { r.arc = {}; Object.keys(R.ARCANUM).forEach(function (l) { if (c.lvl >= +l) r.arc[R.ARCANUM[l]] = 1; }); }
    if (c.cls === 'wizard') r.arcaneRec = 1;
    if (c.race === 'halforc') r.relentless = 1;
    if (c.race === 'tiefling') r.rebuke = c.lvl >= 3 ? 1 : 0;
    c.slots = c.slotsMax.slice();
  }
};
G.E.shortRest = function (c) {
  var log = [], hdie = R.CLASSES[c.cls].hd, gained = 0;
  while (c.hd > 0 && c.hp < c.hpMax * 0.75) { var r = G.d(hdie) + G.E.abilMod(c, 'con'); r = Math.max(1, r); c.hd--; c.hp = Math.min(c.hpMax, c.hp + r); gained += r; }
  G.E.resetRes(c, 'short');
  if (c.cls === 'wizard' && c.res.arcaneRec) { var budget = Math.ceil(c.lvl / 2); for (var i = c.slots.length - 1; i >= 0; i--) while (c.slots[i] < c.slotsMax[i] && budget >= i + 1) { c.slots[i]++; budget -= i + 1; c.res.arcaneRec = 0; } }
  log.push('Короткий отдых: +' + gained + ' хитов (осталось костей хитов: ' + c.hd + ').');
  return log;
};
G.E.longRest = function (c) {
  c.hp = c.hpMax; c.hd = Math.min(c.lvl, c.hd + Math.max(1, Math.floor(c.lvl / 2))); G.E.resetRes(c, 'long');
  G.E.delCond(c, 'poisoned'); G.E.delCond(c, 'exhausted'); G.E.delCond(c, 'frightened'); G.E.delCond(c, 'bleeding'); c.temp = 0; c.effects = {}; c.deathSaves = { s: 0, f: 0 };
  var extra = '';
  if (c.cls === 'wizard' && c.spells.indexOf('mage_armor') >= 0 && c.slots[0] > 0 && !G.E.equipped(c, 'armor')) { c.slots[0]--; c.effects.mage_armor = 1; extra = ' Доспехи мага наложены на день (одна ячейка 1 круга).'; }
  return ['Долгий отдых: хиты, ячейки и умения восстановлены.' + extra];
};
// --- d20 tests
G.E.d20 = function (c, adv) {
  var lucky = c && ((R.RACES[c.race] && R.RACES[c.race].lucky) || G.EP.has(c, 'luck'));
  var one = function () { var r = G.d(20); if (lucky && r === 1) r = G.d(20); return r; };
  var a = one(), b = adv ? one() : null, die = a;
  if (adv > 0) die = Math.max(a, b); else if (adv < 0) die = Math.min(a, b);
  return { dice: adv ? [a, b] : [a], die: die, adv: adv || 0 };
};
G.E.netAdv = function (list) { var p = 0, n = 0; list.forEach(function (x) { if (x > 0) p = 1; if (x < 0) n = 1; }); return p - n; };
// check: {skill|abil, dc, adv, label}
G.E.check = function (c, o) {
  var skill = o.skill && R.SKILLS[o.skill] ? o.skill : null, abil = skill ? R.SKILLS[skill][1] : (o.abil || 'str');
  var mod = skill ? G.E.skillMod(c, skill) : G.E.abilMod(c, abil), advs = [o.adv || 0];
  if (G.E.hasCond(c, 'poisoned') || G.E.hasCond(c, 'frightened') || G.E.hasCond(c, 'exhausted')) advs.push(-1);
  if (skill === 'stealth') { var a = G.E.equipped(c, 'armor'); if (a && R.ITEMS[a.id].stealthDis) advs.push(-1); }
  if (skill && G.IS && G.IS.skillAdv(c, skill)) advs.push(1); if ((skill === 'athletics' || skill === 'acrobatics') && G.IS && G.IS.strShort(c)) advs.push(-1);
  if (c.effects.bless) mod += 0; // bless applies to attacks/saves
  var r = G.E.d20(c, G.E.netAdv(advs)), total = r.die + mod;
  if (skill && G.CL.lv(c, 'rogue') >= 11 && c.skills.indexOf(skill) >= 0 && r.die < 10) total = 10 + mod; // reliable talent
  var label = skill ? R.SKILLS[skill][0] + ' (' + R.ABIL_SHORT[abil] + ')' : 'Проверка: ' + R.ABIL_RU[abil];
  var res = { kind: 'check', skill: skill, abil: abil, dice: r.dice, die: r.die, adv: r.adv, mod: mod, total: total, dc: o.dc, success: total >= o.dc, nat20: r.die === 20, nat1: r.die === 1, label: label };
  if (skill && G.SK && !o.noPractice) res.practice = G.SK.practice(c, skill, res);
  return res;
};
G.E.save = function (c, o) {
  var abil = o.abil, mod = G.E.saveMod(c, abil), advs = [o.adv || 0], extra = 0;
  if (abil === 'con' && G.E.hasCond(c, 'plague')) advs.push(-1);
  if (o.vs === 'disease' && G.E.hasEq(c, 'herb_mask')) advs.push(1);
  if (o.vs === 'poison' && R.RACES[c.race].resist && R.RACES[c.race].resist.indexOf('яд') >= 0) advs.push(1);
  if (o.vs === 'fear' && c.race === 'halfling') advs.push(1);
  if (o.vs === 'charm' && c.race === 'elf') advs.push(1);
  if (G.IS && G.IS.saveAdv(c, o.vs)) advs.push(1);
  if (G.SK) { if ((o.vs === 'poison' || o.vs === 'disease') && G.SK.has(c, 'hardy')) advs.push(1); if ((o.vs === 'fear' || o.vs === 'charm') && G.SK.has(c, 'willful')) advs.push(1); }
  if (c.effects.bless) extra = G.d(4);
  var r = G.E.d20(c, G.E.netAdv(advs)), total = r.die + mod + extra;
  return { kind: 'save', abil: abil, dice: r.dice, die: r.die, adv: r.adv, mod: mod + extra, total: total, dc: o.dc, success: total >= o.dc, nat20: r.die === 20, nat1: r.die === 1, label: 'Спасбросок: ' + R.ABIL_RU[abil] + (extra ? ' (+благословение ' + extra + ')' : '') };
};
G.E.resistMult = function (c, type) { var r = (R.RACES[c.race].resist || []).concat(G.IS ? G.IS.resists(c) : []); return r.indexOf(type) >= 0 ? 0.5 : 1; };
G.E.damage = function (c, amt, type, log) {
  amt = Math.max(0, Math.floor(amt * G.E.resistMult(c, type || '')));
  if (c.temp > 0) { var t = Math.min(c.temp, amt); c.temp -= t; amt -= t; }
  if (c.hp <= 0 && amt > 0) { c.deathSaves.f += 1; if (c.deathSaves.f >= 3) c.dead = true; return amt; }
  c.hp -= amt;
  if (c.hp <= 0) {
    if (-c.hp >= c.hpMax) { c.hp = 0; c.dead = true; return amt; }
    if (c.res.relentless) { c.res.relentless = 0; c.hp = 1; if (log) log.push('Непоколебимая стойкость! Ты остаёшься на ногах с 1 хитом.'); return amt; }
    if (c.res.resolve) { c.res.resolve = 0; c.hp = 1; if (log) log.push('Упрямство одиночки (домашнее правило соло-героя): ты не падаешь — пока. (1 хит; вернётся после долгого отдыха)'); return amt; }
    c.hp = 0; c.deathSaves = { s: 0, f: 0 };
  }
  return amt;
};
G.E.heal = function (c, amt) { if (c.dead) return 0; var before = c.hp; c.hp = Math.min(c.hpMax, Math.max(0, c.hp) + Math.max(0, amt)); if (c.hp > 0) c.deathSaves = { s: 0, f: 0 }; return c.hp - before; };
G.E.deathSave = function (c) {
  var r = G.E.d20(c, 0), res = { kind: 'death', dice: r.dice, die: r.die, mod: 0, total: r.die, dc: 10, success: r.die >= 10, label: 'Спасбросок от смерти' };
  if (r.die === 20) { c.hp = 1; c.deathSaves = { s: 0, f: 0 }; res.revive = true; }
  else if (r.die === 1) c.deathSaves.f += 2; else if (r.die >= 10) c.deathSaves.s += 1; else c.deathSaves.f += 1;
  if (c.deathSaves.f >= 3) { c.dead = true; res.dead = true; } else if (c.deathSaves.s >= 3) { res.stable = true; c.stable = true; }
  return res;
};
G.E.addXP = function (c, n) {
  c.xp += Math.max(0, n | 0); var ups = [];
  while (c.lvl < R.MAX_LEVEL && c.xp >= R.XP[c.lvl]) { ups.push(G.E.levelUp(c)); }
  c.epic = c.epic || [];
  while (c.lvl >= R.MAX_LEVEL && c.epic.length < G.EP.BOONS.length && c.xp >= R.XP[R.MAX_LEVEL - 1] + (c.epic.length + 1) * R.EPIC_STEP) ups.push(G.E.epicBoon(c));
  return ups;
};
G.E.nextXP = function (c) { return c.lvl < R.MAX_LEVEL ? R.XP[c.lvl] : ((c.epic || []).length < G.EP.BOONS.length ? R.XP[R.MAX_LEVEL - 1] + ((c.epic || []).length + 1) * R.EPIC_STEP : null); };
G.E.upLabel = function (u) { return u.epic ? 'ЭПИЧЕСКИЙ ДАР: ' + u.name : 'НОВЫЙ УРОВЕНЬ ' + u.lvl + '!'; };
G.E.epicBoon = function (c) {
  var b = G.EP.BOONS[c.epic.length]; c.epic.push(b.id);
  if (b.id === 'fortitude') { c.hpMax += 40; c.hp += 40; }
  if (b.id === 'might') { var p = R.CLASSES[c.cls].primary; c.abil[p] = Math.min(24, c.abil[p] + 2); }
  if (b.id === 'recall') { G.E.refreshSpells(c); c.slots = c.slotsMax.slice(); }
  if (b.id === 'immortality') c.res.resolve = 2;
  return { lvl: '20+', epic: true, name: b.name, hp: 0, feats: [b.name] };
};
G.E.asiLevel = function (c, l) { return R.ASI.all.indexOf(l) >= 0 || (R.ASI[c.cls] || []).indexOf(l) >= 0; };
G.E.levelUp = function (c) {
  var cls = R.CLASSES[c.cls]; c.lvl++;
  var gain = Math.max(1, Math.floor(cls.hd / 2) + 1 + G.E.abilMod(c, 'con') + (R.RACES[c.race].hpPerLevel || 0)) + G.R.SOLO_HP_LVL;
  c.hpMax += gain; c.hp += gain; c.hd++;
  if (G.E.asiLevel(c, c.lvl) && G.SK && G.SK.manual) { G.SK.ensure(c).pend.asi++; }
  else if (G.E.asiLevel(c, c.lvl)) { var p = cls.primary; var add = Math.max(0, Math.min(2, 20 - c.abil[p])); c.abil[p] += add; if (add < 2) { var add2 = Math.max(0, Math.min(2 - add, 20 - c.abil.con)); c.abil.con += add2; if (add + add2 < 2) c.abil.dex = Math.min(20, c.abil.dex + (2 - add - add2)); } }
  var oldMax = (c.slotsMax || []).slice(), oldSlots = (c.slots || []).slice();
  G.E.refreshSpells(c);
  if (cls.caster === 'pact') c.slots = c.slotsMax.slice();
  else c.slots = c.slotsMax.map(function (m, i) { return G.clamp((oldSlots[i] || 0) + m - (oldMax[i] || 0), 0, m); });
  if (c.cls === 'fighter') { c.res.secondWind = 1; c.res.actionSurge = c.lvl >= 17 ? 2 : c.lvl >= 2 ? 1 : 0; }
  if (c.cls === 'cleric' && (c.lvl === 2 || c.lvl === 6 || c.lvl === 18)) c.res.channel = G.AL.faithOk(c) ? (c.lvl >= 18 ? 3 : c.lvl >= 6 ? 2 : 1) : 0;
  if (c.cls === 'warlock' && R.ARCANUM[c.lvl]) { c.res.arc = c.res.arc || {}; c.res.arc[R.ARCANUM[c.lvl]] = 1; }
  if (c.cls === 'rogue' && c.lvl === 6) { var more = c.skills.filter(function (s) { return c.expertise.indexOf(s) < 0; }).slice(0, 2); c.expertise = c.expertise.concat(more); } if (c.race === 'tiefling' && c.lvl === 3) c.res.rebuke = 1;
  var skUp = G.SK ? G.SK.onLevel(c) : []; var sp = G.SK ? G.SK.pending(c) : { any: false };
  return { lvl: c.lvl, hp: gain, feats: (cls.feats[c.lvl] || []), skillUps: skUp, pendAsi: sp.asi || 0, pendPts: sp.pts || 0 };
};
G.E.weaponStats = function (c, it) {
  var d = R.ITEMS[it ? it.id : ''] || { name: 'Кулаки', dmg: '1d1', type: 'дробящий', props: [] }, props = d.props || [];
  var ab = props.indexOf('ranged') >= 0 ? 'dex' : (props.indexOf('finesse') >= 0 ? (c.abil.dex > c.abil.str ? 'dex' : 'str') : 'str');
  var bon = d.align && !G.AL.fits(c.al, d.align) ? 0 : (it && it.id ? G.IS.bonus(it) : 0), mod = G.E.abilMod(c, ab), hit = mod + G.E.profB(c) + bon + (G.EP.has(c, 'prowess') ? 2 : 0) + (G.AL.oathKept(c) ? 1 : 0), dmgMod = mod + bon, dice = d.dmg;
  if (props.indexOf('ranged') >= 0 && c.cls === 'ranger' && c.lvl >= 2) hit += 2;
  if (it && it.eq && it.slot !== 'off' && props.indexOf('light') >= 0 && c.inv.some(function (o) { return o !== it && o.eq && o.slot === 'off'; })) dmgMod += 1; // two light blades (simplified)
  if (G.SK && it && it.id && d.kind === 'weapon') { if (props.indexOf('ranged') >= 0 && G.SK.has(c, 'sharpshooter')) { hit += 1; dmgMod += 1; } if (props.indexOf('ranged') < 0 && props.indexOf('two') < 0 && G.SK.has(c, 'duelist')) dmgMod += 2; }
  if (props.indexOf('versatile') >= 0 && !G.E.equipped(c, 'shield')) dice = dice.replace(/d(\d+)/, function (m, s) { return 'd' + (Number(s) + 2); });
  if (c.cls === 'fighter' && props.indexOf('two') < 0 && props.indexOf('ranged') < 0) dmgMod += 2;
  return { name: d.name, dice: dice, mod: dmgMod, hit: hit, type: d.type, ranged: props.indexOf('ranged') >= 0, silver: props.indexOf('silver') >= 0 };
};
G.E.critRange = function (c) { return c.cls === 'fighter' ? (c.lvl >= 15 ? 18 : c.lvl >= 3 ? 19 : 20) : 20; };
G.E.attacksPerTurn = function (c) { if (c.cls === 'fighter') return c.lvl >= 20 ? 4 : c.lvl >= 11 ? 3 : c.lvl >= 5 ? 2 : 1; return c.cls === 'ranger' && c.lvl >= 5 ? 2 : 1; };
G.E.cantripScale = function (c) { return c.lvl >= 17 ? 4 : c.lvl >= 11 ? 3 : c.lvl >= 5 ? 2 : 1; };
G.E.summary = function (c) {
  return { name: c.name, race: R.RACES[c.race].name, cls: R.CLASSES[c.cls].name, lvl: c.lvl, hp: c.hp + '/' + c.hpMax, ac: G.E.ac(c), xp: c.xp, gold: c.gold,
    abil: R.ABIL.map(function (a) { return R.ABIL_SHORT[a] + ' ' + c.abil[a] + '(' + G.sgn(G.E.abilMod(c, a)) + ')'; }).join(', '),
    skills: c.skills.map(function (s) { return R.SKILLS[s][0] + ' ' + G.sgn(G.E.skillMod(c, s)) + (c.expertise.indexOf(s) >= 0 ? ' (мастерство)' : ''); }).join(', '), feats: G.SK ? G.SK.line(c) : '',
    inv: c.inv.map(function (i) { return G.N.itemName(i) + (i.qty > 1 ? ' ×' + i.qty : '') + (i.eq ? ' (экип.)' : ''); }).join('; '),
    spells: c.cantrips.concat(c.spells).map(function (s) { return R.SPELLS[s].name; }).join(', '), slots: c.slots.join('/'), cond: c.cond.map(function (k) { return R.CONDITIONS[k]; }).join(', ') };
};
