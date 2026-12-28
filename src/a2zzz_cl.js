// a2zzz_cl: v0.6.0 engine for 12 classes, subclasses, multiclassing, races/subraces, resources and rests.
// Overrides the single-class parts of a2_engine. c.cls stays the FIRST class (saves, starting proficiencies);
// c.classes = {cls: level}, c.sub = {cls: subclass}, c.ch = class choices, c.lvl = total level.
(function () {
var R = G.R, CL = G.CL, E = G.E;
var mod = function (c, a) { return E.abilMod(c, a); };
CL.lv = function (c, cls) { if (!c) return 0; if (c.classes) return c.classes[cls] || 0; return c.cls === cls ? c.lvl : 0; };
CL.list = function (c) { var o = c.classes || {}; var ks = Object.keys(o).filter(function (k) { return o[k] > 0; }); if (!ks.length) ks = [c.cls]; ks.sort(function (a, b) { return a === c.cls ? -1 : b === c.cls ? 1 : (o[b] || 0) - (o[a] || 0); }); return ks; };
CL.multi = function (c) { return CL.list(c).length > 1; };
CL.subOfCls = function (c, cls) { return (c.sub || {})[cls] || null; };
CL.subDef = function (c, cls) { var s = CL.subOfCls(c, cls); return s && CL.SUBS[cls] && CL.SUBS[cls][s] || null; };
// ---- feature keys (class + subclass features up to the class level) ----
CL.keys = function (c) {
  var sig = JSON.stringify([c.classes, c.sub, c.cls, c.lvl]); if (c.__ksig === sig && c.__keys) return c.__keys;
  var m = {}; CL.list(c).forEach(function (cls) { var L = CL.lv(c, cls), T = CL.FEAT[cls] || {}; for (var l = 1; l <= L; l++) (T[l] || []).forEach(function (f) { if (f[2]) m[f[2]] = (m[f[2]] || 0) + 1; });
    var sd = CL.subDef(c, cls); if (sd) Object.keys(sd.f).forEach(function (l) { if (L >= +l) sd.f[l].forEach(function (f) { if (f[2]) m[f[2]] = (m[f[2]] || 0) + 1; }); }); });
  Object.defineProperty(c, '__keys', { value: m, writable: true, configurable: true, enumerable: false }); Object.defineProperty(c, '__ksig', { value: sig, writable: true, configurable: true, enumerable: false }); return m;
};
CL.has = function (c, k) { return !!CL.keys(c)[k]; };
CL.hasInv = function (c, k) { return !!(c.ch && c.ch.invoc && c.ch.invoc.indexOf(k) >= 0); };
CL.style = function (c, s) { var st = (c.ch && c.ch.style) || {}; return Object.keys(st).some(function (k) { return st[k] === s && CL.lv(c, k) >= (k === 'fighter' ? 1 : 2); }) || (c.ch && c.ch.style2 === s && CL.has(c, 'style2')); };
CL.hunterOpt = function (c, l) { return CL.subOfCls(c, 'ranger') === 'hunter' && CL.lv(c, 'ranger') >= l ? ((c.ch && c.ch.hunter && c.ch.hunter[l]) || null) : null; };
CL.martialDie = function (c) { var l = CL.lv(c, 'monk'); return l >= 17 ? 10 : l >= 11 ? 8 : l >= 5 ? 6 : 4; };
CL.rageDmg = function (c) { var l = CL.lv(c, 'barbarian'); return l >= 16 ? 4 : l >= 9 ? 3 : 2; };
CL.inspDie = function (c) { var l = CL.lv(c, 'bard'); return l >= 15 ? 12 : l >= 10 ? 10 : l >= 5 ? 8 : 6; };
CL.raging = function (c) { return !!(c.effects && c.effects.rage); };
// ---- proficiencies ----
CL.profs = function (c) {
  var a = {}, w = {}, add = function (p) { (p.armor || []).forEach(function (x) { a[x] = 1; }); (p.weapons || []).forEach(function (x) { w[x] = 1; }); };
  CL.list(c).forEach(function (cls, i) { add(i === 0 ? (CL.PROF[cls] || {}) : (CL.MC_PROF[cls] || {})); });
  var rd = CL.raceData(c); (rd.weapons || []).forEach(function (x) { w[x] = 1; });
  if (CL.has(c, 'heavy')) a.heavy = 1; if (CL.has(c, 'martial_w')) w.martial = 1; if (c.ch && c.ch.boon === 'blade' && CL.lv(c, 'warlock') >= 3) w.pact = 1;
  if (G.SK && G.SK.has && (G.SK.has(c, 'armored') || G.SK.has(c, 'heavy_armor'))) a.heavy = 1;
  return { armor: a, weapons: w };
};
CL.wbase = function (id) { return CL.WBASE[id] || id; };
CL.weaponProf = function (c, it) {
  if (!it || !it.id || it.id === '_unarmed') return true; var d = R.ITEMS[it.id]; if (!d || d.kind !== 'weapon') return true;
  var p = CL.profs(c).weapons, b = CL.wbase(it.id); if (!R.ITEMS[b] && G.IS && G.IS.baseFor) b = G.IS.baseFor(d.name) || b;
  if (p.martial) return true; if (p[b]) return true; if (p.simple && CL.SIMPLE.indexOf(b) >= 0) return true;
  if (p.pact && (d.props || []).indexOf('ranged') < 0) return true; return !R.ITEMS[b];
};
CL.armorOk = function (c) { var p = CL.profs(c).armor, ok = true; ['armor', 'shield'].forEach(function (k) { var it = E.equipped(c, k), cat = it && CL.ARMOR_CAT(R.ITEMS[it.id]); if (cat && !p[cat]) ok = false; }); return ok; };
// ---- multiclass ----
CL.meets = function (c, cls) { var p = CL.PREREQ[cls] || {}; if (p.any) return Object.keys(p.any).some(function (a) { return c.abil[a] >= p.any[a]; }); return Object.keys(p).every(function (a) { return c.abil[a] >= p[a]; }); };
CL.canMulti = function (c, cls) { if (!R.CLASSES[cls]) return false; if (CL.lv(c, cls) > 0) return true; return CL.meets(c, cls) && CL.list(c).every(function (k) { return CL.meets(c, k); }); };
CL.prereqText = function (cls) { var p = CL.PREREQ[cls]; if (p.any) return Object.keys(p.any).map(function (a) { return R.ABIL_SHORT[a] + ' ' + p.any[a]; }).join(' или '); return Object.keys(p).map(function (a) { return R.ABIL_SHORT[a] + ' ' + p[a]; }).join(' и '); };
CL.label = function (c) { var ls = CL.list(c); if (ls.length < 2) return R.CLASSES[c.cls].name; return ls.map(function (k) { return R.CLASSES[k].name + ' ' + CL.lv(c, k); }).join(' / '); };
CL.subLabel = function (c) { return CL.list(c).map(function (k) { var sd = CL.subDef(c, k); return sd ? sd.name + (sd.orig ? ' (ориг.)' : '') : ''; }).filter(Boolean).join(', '); };
// ---- spell slots ----
CL.casterLvlOf = function (c, cls) { var t = CL.CASTER[cls], l = CL.lv(c, cls); if (!t || !l) return 0; return t === 'full' ? l : t === 'half' ? (l >= 2 ? l : 0) : 0; };
CL.slotTable = function (c) {
  var sc = CL.list(c).filter(function (k) { return CL.CASTER[k] === 'full' || CL.CASTER[k] === 'half' && CL.lv(c, k) >= 2; });
  if (!sc.length) return []; if (sc.length === 1) { var k = sc[0]; return R.SLOTS[CL.CASTER[k]][CL.lv(c, k)].slice(); }
  var cl = 0; sc.forEach(function (k) { cl += CL.CASTER[k] === 'full' ? CL.lv(c, k) : Math.floor(CL.lv(c, k) / 2); }); cl = Math.max(1, Math.min(20, cl)); return R.SLOTS.full[cl].slice();
};
CL.pactSep = function (c) { return CL.lv(c, 'warlock') > 0 && CL.slotTable(c).length > 0; };
CL.usePact = function (c, id) { if (!c.pact || !c.pact.cur) return false; var sp = R.SPELLS[id]; if (!sp || !sp.lvl || sp.lvl > c.pact.lvl) return false; return CL.spellCls(c, id) === 'warlock' || G.C.slotFor(c, sp.lvl) < 0; };
// ---- known / prepared spells ----
CL.maxLvlFor = function (c, cls) { var t = CL.CASTER[cls], l = CL.lv(c, cls); if (!t || !l) return 0; if (t === 'pact') return R.PACT[l][1]; return (R.SLOTS[t][l] || []).length; };
CL.cantripN = function (c, cls) { var n = CL.CANTRIPS_N[cls]; if (!n) return 0; var l = CL.lv(c, cls); return l >= 10 ? n[2] : l >= 4 ? n[1] : n[0]; };
CL.spellCount = function (c, cls) { var l = CL.lv(c, cls); if (!l) return 0;
  if (CL.PREPARED[cls]) { var base = CL.PREPARED[cls] === 1 ? l : Math.floor(l / 2); return CL.CASTER[cls] === 'half' && l < 2 ? 0 : Math.max(1, mod(c, CL.CAST_ABIL[cls]) + base); }
  if (CL.KNOWN[cls]) return CL.KNOWN[cls][l - 1]; if (cls === 'ranger') return R.KNOWN.half[l]; if (cls === 'warlock') return R.KNOWN.pact[l]; return 0; };
CL.alwaysSpells = function (c, cls) { var out = [], sd = CL.subDef(c, cls), l = CL.lv(c, cls);
  if (sd && sd.spells) Object.keys(sd.spells).forEach(function (k) { if (l >= +k) sd.spells[k].forEach(function (s) { if (R.SPELLS[s] && CL.maxLvlFor(c, cls) >= R.SPELLS[s].lvl || cls === 'warlock' && R.SPELLS[s]) out.push(s); }); });
  if (cls === 'warlock' && sd && sd.spells) out = []; // patron spells EXPAND the warlock list (not auto-known)
  if (cls === 'druid' && CL.subOfCls(c, 'druid') === 'land' && l >= 3) (CL.LAND[(c.ch && c.ch.land) || 'forest'] || []).forEach(function (s) { if (R.SPELLS[s] && R.SPELLS[s].lvl <= CL.maxLvlFor(c, 'druid')) out.push(s); });
  if (cls === 'sorcerer' && CL.has(c, 'pale_blood')) out.push('ray_of_sickness');
  if (cls === 'bard') ((c.ch && c.ch.secrets) || []).forEach(function (s) { out.push(s); });
  return out.filter(function (s, i) { return out.indexOf(s) === i && R.SPELLS[s]; }); };
CL.listFor = function (c, cls) { var L = (R.CLASSES[cls].spells || []).slice(); var sd = CL.subDef(c, cls); if (cls === 'warlock' && sd && sd.spells) Object.keys(sd.spells).forEach(function (k) { sd.spells[k].forEach(function (s) { if (R.SPELLS[s] && L.indexOf(s) < 0) L.push(s); }); }); return L.filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl > 0; }); };
CL.bookInit = function (c) { var wl = CL.lv(c, 'wizard'); if (!wl) return; c.book = c.book || []; var max = CL.maxLvlFor(c, 'wizard'), want = 6 + 2 * (wl - 1), L = CL.listFor(c, 'wizard');
  var pref = L.filter(function (s) { return R.SPELLS[s].lvl <= max && c.book.indexOf(s) < 0; }).sort(function (a, b) { var A = R.SPELLS[a], B = R.SPELLS[b]; var ca = A.t === 'util' ? 1 : 0, cb = B.t === 'util' ? 1 : 0; return (B.lvl - A.lvl) || (ca - cb); });
  (R.CLASSES.wizard.spells || []).forEach(function (s, i) { }); if (!c.book.length) { var first = L.filter(function (s) { return R.SPELLS[s].lvl === 1; }); var old = ['magic_missile', 'shield', 'mage_armor', 'burning_hands', 'sleep', 'thunderwave']; old.concat(first).forEach(function (s) { if (c.book.length < 6 && R.SPELLS[s] && c.book.indexOf(s) < 0 && L.indexOf(s) >= 0) c.book.push(s); }); }
  pref = L.filter(function (s) { return R.SPELLS[s].lvl <= max && c.book.indexOf(s) < 0; }).sort(function (a, b) { var A = R.SPELLS[a], B = R.SPELLS[b]; return (B.lvl - A.lvl) || ((A.t === 'util' ? 1 : 0) - (B.t === 'util' ? 1 : 0)); });
  while (c.book.length < want && pref.length) c.book.push(pref.shift()); };
CL.pickSpells = function (c, cls, init) {
  var n = CL.spellCount(c, cls), max = CL.maxLvlFor(c, cls); c.spk = c.spk || {}; var always = CL.alwaysSpells(c, cls);
  var pool = cls === 'wizard' ? (c.book || []) : CL.listFor(c, cls);
  var cur = (c.spk[cls] || []).filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl > 0 && R.SPELLS[s].lvl <= max && pool.indexOf(s) >= 0 && always.indexOf(s) < 0; });
  var free = n - (cls === 'bard' ? ((c.ch && c.ch.secretsC) || []).length : 0);
  if (cur.length > free) cur = cur.slice(0, Math.max(0, free));
  var cand = pool.filter(function (s) { return cur.indexOf(s) < 0 && always.indexOf(s) < 0 && R.SPELLS[s].lvl <= max; });
  var oldOrder = (R.CLASSES[cls].spellsOld || []);
  if (!init) cand.sort(function (a, b) { return R.SPELLS[b].lvl - R.SPELLS[a].lvl; });
  else cand.sort(function (a, b) { var ia = oldOrder.indexOf(a), ib = oldOrder.indexOf(b); ia = ia < 0 ? 999 : ia; ib = ib < 0 ? 999 : ib; return ia - ib; });
  var useful = function (s) { return R.SPELLS[s].t !== 'util' || R.SPELLS[s].fx === 'flee'; };
  var haveTop = cur.some(function (s) { return R.SPELLS[s].lvl === max; });
  cand.filter(useful).forEach(function (s) { if (cur.length < free && (haveTop || R.SPELLS[s].lvl === max || init)) { cur.push(s); if (R.SPELLS[s].lvl === max) haveTop = true; } });
  cand.forEach(function (s) { if (cur.length < free && cur.indexOf(s) < 0) cur.push(s); });
  c.spk[cls] = cur; return cur.concat(always);
};
CL.cantripsFor = function (c, cls) { var n = CL.cantripN(c, cls); if (!n) return []; c.cantk = c.cantk || {}; var list = R.CLASSES[cls].cantripList || [], pref = CL.CANTRIPS_PREF[cls] || [];
  var old = R.CLASSES[cls].cantripsOld || [];
  var cur = (c.cantk[cls] || []).filter(function (s) { return list.indexOf(s) >= 0; });
  old.concat(pref).concat(list).forEach(function (s) { if (cur.length < n && cur.indexOf(s) < 0 && R.SPELLS[s] && list.indexOf(s) >= 0) cur.push(s); });
  if (CL.has(c, 'bonus_cantrip') && cls === 'druid') list.forEach(function (s) { if (cur.length < n + 1 && cur.indexOf(s) < 0) cur.push(s); });
  c.cantk[cls] = cur.slice(0, n + (CL.has(c, 'bonus_cantrip') && cls === 'druid' ? 1 : 0)); return c.cantk[cls]; };
CL.extraCantrips = function (c) { var o = []; var rd = CL.raceData(c); if (c.race === 'tiefling') o.push('thaumaturgy'); if (rd.cantrip === 'wizard') { var have = []; Object.keys(c.cantk || {}).forEach(function (k) { have = have.concat(c.cantk[k] || []); }); var pr = [(c.raceCh && c.raceCh.cantrip), 'fire_bolt', 'ray_of_frost', 'light', 'mage_hand', 'shocking_grasp'].concat(R.CLASSES.wizard.cantripList || []).filter(function (x) { return x && R.SPELLS[x] && R.SPELLS[x].lvl === 0; }); var pk = (c.raceCh && c.raceCh.cantrip && R.SPELLS[c.raceCh.cantrip]) ? c.raceCh.cantrip : pr.filter(function (x) { return have.indexOf(x) < 0; })[0]; if (pk) o.push(pk); }
  if (CL.has(c, 'rot_cantrip')) o.push('poison_spray'); if (CL.has(c, 'lullaby')) o.push('spare_the_dying'); if (CL.has(c, 'ember_veins')) o.push('fire_bolt');
  if (c.ch && c.ch.boon === 'tome' && CL.lv(c, 'warlock') >= 3) (c.ch.tome || ['guidance', 'sacred_flame', 'produce_flame']).forEach(function (s) { o.push(s); });
  return o.filter(function (s) { return R.SPELLS[s]; }); };
CL.spellCls = function (c, id) { var ls = CL.list(c); for (var i = 0; i < ls.length; i++) { var k = ls[i]; if ((c.spk && c.spk[k] || []).indexOf(id) >= 0 || (c.cantk && c.cantk[k] || []).indexOf(id) >= 0 || CL.alwaysSpells(c, k).indexOf(id) >= 0) return k; }
  if (c.race === 'tiefling' && (id === 'thaumaturgy' || id === 'hellish_rebuke' || id === 'darkness')) return 'race_cha';
  if (CL.raceData(c).cantrip === 'wizard' && id === ((c.raceCh && c.raceCh.cantrip) || 'fire_bolt') && !CL.lv(c, 'wizard') && !CL.lv(c, 'sorcerer')) return 'race_int';
  if (c.ch && c.ch.boon === 'tome' && (c.ch.tome || []).indexOf(id) >= 0) return 'warlock';
  return CL.mainCaster(c); };
CL.mainCaster = function (c) { if (CL.CASTER[c.cls] && (CL.CASTER[c.cls] !== 'half' || CL.lv(c, c.cls) >= 2 || !CL.list(c).some(function (k) { return k !== c.cls && CL.CASTER[k]; }))) return c.cls; var ls = CL.list(c).filter(function (k) { return CL.CASTER[k]; }); ls.sort(function (a, b) { return CL.lv(c, b) - CL.lv(c, a); }); return ls[0] || c.cls; };
CL.abilFor = function (cls) { if (cls === 'race_cha') return 'cha'; if (cls === 'race_int') return 'int'; return CL.CAST_ABIL[cls] || (R.CLASSES[cls] && R.CLASSES[cls].castAbil) || null; };
CL.castAbilFor = function (c, id) { return CL.abilFor(CL.spellCls(c, id)) || 'cha'; };
CL.isCaster = function (c) { return CL.list(c).some(function (k) { return CL.CASTER[k] && (CL.CASTER[k] !== 'half' || CL.lv(c, k) >= 2); }) || CL.extraCantrips(c).length > 0; };
E.refreshSpells = function (c, init) {
  CL.ensure(c); var spells = [], cants = [];
  if (CL.lv(c, 'wizard')) CL.bookInit(c);
  CL.list(c).forEach(function (k) { if (!CL.CASTER[k]) return; CL.pickSpells(c, k, init).forEach(function (s) { if (spells.indexOf(s) < 0) spells.push(s); }); CL.cantripsFor(c, k).forEach(function (s) { if (cants.indexOf(s) < 0) cants.push(s); }); });
  CL.extraCantrips(c).forEach(function (s) { if (cants.indexOf(s) < 0) cants.push(s); });
  if (c.race === 'tiefling' && c.lvl >= 3 && spells.indexOf('hellish_rebuke') < 0) { /* racial: cast via res.rebuke, kept out of the slot list */ }
  // warlock arcanum (6-9) — one spell per arcanum level, cast with res.arc
  var wl = CL.lv(c, 'warlock'); if (wl) Object.keys(R.ARCANUM).forEach(function (l) { if (wl >= +l) { var lv = R.ARCANUM[l]; c.arcK = c.arcK || {}; var pick = c.arcK[lv] && R.SPELLS[c.arcK[lv]] ? c.arcK[lv] : CL.listFor(c, 'warlock').filter(function (s) { return R.SPELLS[s].lvl === lv && R.SPELLS[s].t !== 'util'; })[0] || CL.listFor(c, 'warlock').filter(function (s) { return R.SPELLS[s].lvl === lv; })[0]; if (pick) { c.arcK[lv] = pick; if (spells.indexOf(pick) < 0) spells.push(pick); } } });
  c.spells = spells; c.cantrips = cants;
  var tab = CL.slotTable(c), oldMax = (c.slotsMax || []).slice();
  if (!tab.length && wl) { var p = R.PACT[wl]; c.slotsMax = []; for (var i = 0; i < p[1]; i++) c.slotsMax.push(i === p[1] - 1 ? p[0] : 0); c.pact = null; }
  else { c.slotsMax = tab; if (wl) { var pp = R.PACT[wl]; var was = c.pact; c.pact = { lvl: pp[1], max: pp[0], cur: was ? Math.min(pp[0], was.cur + Math.max(0, pp[0] - (was.max || 0))) : pp[0] }; } else c.pact = null; }
  if (G.EP.has(c, 'recall') && c.slotsMax.length) c.slotsMax[c.slotsMax.length - 1]++;
  if (init || !c.slots || c.slots.length !== c.slotsMax.length) c.slots = c.slotsMax.slice();
};
E.maxSpellLvl = function (c) { var m = (c.slotsMax || []).length; if (c.pact) m = Math.max(m, c.pact.lvl); return m; };
// ---- resources ----
CL.RES = {
  secondWind: ['Второе дыхание', 'short', function (c) { return CL.lv(c, 'fighter') ? (CL.has(c, 'sw2') ? 2 : 1) : 0; }],
  actionSurge: ['Всплеск действий', 'short', function (c) { var l = CL.lv(c, 'fighter'); return l >= 17 ? 2 : l >= 2 ? 1 : 0; }],
  indomitable: ['Несгибаемый', 'long', function (c) { var l = CL.lv(c, 'fighter'); return l >= 17 ? 3 : l >= 13 ? 2 : l >= 9 ? 1 : 0; }],
  channel: ['Божественный канал', 'short', function (c) { var l = CL.lv(c, 'cleric'), a = l >= 18 ? 3 : l >= 6 ? 2 : l >= 2 ? 1 : 0; if (a && !G.AL.faithOk(c)) a = 0; var p = CL.lv(c, 'paladin') >= 3 && CL.subOfCls(c, 'paladin') ? 1 : 0; return Math.max(a, p); }],
  rage: ['Ярость', 'long', function (c) { var l = CL.lv(c, 'barbarian'); return !l ? 0 : l >= 20 ? 99 : l >= 17 ? 6 : l >= 12 ? 5 : l >= 6 ? 4 : l >= 3 ? 3 : 2; }],
  insp: ['Вдохновение барда', 'long', function (c) { return CL.lv(c, 'bard') ? Math.max(1, mod(c, 'cha')) : 0; }],
  ki: ['Ци', 'short', function (c) { var l = CL.lv(c, 'monk'); return l >= 2 ? l : 0; }],
  sorc: ['Очки чародейства', 'long', function (c) { var l = CL.lv(c, 'sorcerer'); return l >= 2 ? l : 0; }],
  lay: ['Наложение рук', 'long', function (c) { return 5 * CL.lv(c, 'paladin'); }],
  sense: ['Божественное чувство', 'long', function (c) { return CL.lv(c, 'paladin') ? 1 + Math.max(0, mod(c, 'cha')) : 0; }],
  wild: ['Дикий облик', 'short', function (c) { var l = CL.lv(c, 'druid'); return l >= 20 ? 99 : l >= 2 ? 2 : 0; }],
  arcaneRec: ['Магическое восстановление', 'long', function (c) { return CL.lv(c, 'wizard') ? 1 : 0; }],
  natRec: ['Естественное восстановление', 'long', function (c) { return CL.has(c, 'nat_rec') ? 1 : 0; }],
  wholeness: ['Целостность тела', 'long', function (c) { return CL.has(c, 'wholeness') ? 1 : 0; }],
  cleansing: ['Очищающее касание', 'long', function (c) { return CL.lv(c, 'paladin') >= 14 ? Math.max(1, mod(c, 'cha')) : 0; }],
  intervention: ['Божественное вмешательство', 'long', function (c) { return CL.lv(c, 'cleric') >= 10 ? 1 : 0; }],
  breath: ['Оружие дыхания', 'short', function (c) { return c.race === 'dragonborn' ? 1 : 0; }],
  relentless: ['Непоколебимая стойкость', 'long', function (c) { return CL.raceData(c).relentless ? 1 : 0; }],
  rebuke: ['Адское возмездие (раса)', 'long', function (c) { return c.race === 'tiefling' && c.lvl >= 3 ? 1 : 0; }],
  tdark: ['Тьма (раса)', 'long', function (c) { return c.race === 'tiefling' && c.lvl >= 5 ? 1 : 0; }],
  eldMaster: ['Таинственный мастер', 'long', function (c) { return CL.lv(c, 'warlock') >= 20 ? 1 : 0; }],
  stroke: ['Удача плута', 'short', function (c) { return CL.lv(c, 'rogue') >= 20 ? 1 : 0; }],
  darkLuck: ['Удача тёмного', 'short', function (c) { return CL.has(c, 'dark_luck') ? 1 : 0; }],
  hurl: ['Бросок сквозь ад', 'long', function (c) { return CL.has(c, 'hurl') ? 1 : 0; }],
  overch: ['Перегрузка', 'long', function (c) { return CL.has(c, 'overchannel') ? 1 : 0; }],
  nimbus: ['Святой нимб', 'long', function (c) { return CL.has(c, 'nimbus') ? 1 : 0; }],
  // originals
  lastVerse: ['Последний куплет', 'long', function (c) { return CL.has(c, 'last_verse') ? 1 : 0; }], requiem: ['Реквием', 'long', function (c) { return CL.has(c, 'requiem') ? 1 : 0; }], kingMask: ['Маска короля', 'long', function (c) { return CL.has(c, 'king_mask') ? 1 : 0; }],
  spores: ['Споровое облако', 'short', function (c) { return CL.has(c, 'spores') ? 1 : 0; }], cycle: ['Круговорот', 'long', function (c) { return CL.has(c, 'cycle') ? 1 : 0; }], crow: ['Вестник', 'long', function (c) { return CL.has(c, 'crow_herald') ? Math.max(1, mod(c, 'wis')) : 0; }],
  flock: ['Стая', 'short', function (c) { return CL.has(c, 'flock') ? 1 : 0; }], rebirth: ['Воронье перерождение', 'long', function (c) { return CL.has(c, 'ash_rebirth') ? 1 : 0; }],
  vial: ['Склянки', 'long', function (c) { return CL.has(c, 'vial') ? Math.max(1, mod(c, 'int')) : 0; }], flask: ['Ядовитая склянка', 'short', function (c) { return CL.has(c, 'plague_flask') ? 1 : 0; }], noTrace: ['Ни следа', 'short', function (c) { return CL.has(c, 'no_trace') ? 1 : 0; }],
  whisper: ['Шёпот Матери', 'long', function (c) { return CL.has(c, 'whisper') ? Math.max(1, mod(c, 'cha')) : 0; }], veil: ['Покров тишины', 'short', function (c) { return CL.has(c, 'veil') ? 1 : 0; }], esleep: ['Вечный сон', 'long', function (c) { return CL.has(c, 'eternal_sleep') ? 1 : 0; }],
  retinue: ['Свита из праха', 'short', function (c) { return CL.has(c, 'retinue') ? 1 : 0; }], judgment: ['Курганный суд', 'long', function (c) { return CL.has(c, 'barrow_judgment') ? 1 : 0; }],
  quag: ['Трясина', 'long', function (c) { return CL.has(c, 'quagmire') ? Math.max(1, mod(c, 'wis')) : 0; }], pjudg: ['Суд чистоты', 'long', function (c) { return CL.has(c, 'plague_judgment') ? 1 : 0; }],
  innerLight: ['Свет в груди', 'long', function (c) { return CL.has(c, 'inner_light') ? 1 : 0; }], lastDawn: ['Последний рассвет', 'long', function (c) { return CL.has(c, 'last_dawn') ? 1 : 0; }],
  threshold: ['Хранительница порога', 'long', function (c) { return CL.has(c, 'threshold') ? 1 : 0; }], abell: ['Набат', 'short', function (c) { return CL.has(c, 'alarm_bell') ? 1 : 0; }],
  sreflect: ['Печать отражения', 'short', function (c) { return CL.has(c, 'seal_reflect') ? 1 : 0; }], gseal: ['Великая печать', 'long', function (c) { return CL.has(c, 'great_seal') ? 1 : 0; }], decay: ['Распад', 'long', function (c) { return CL.has(c, 'decay') ? 1 : 0; }]
};
CL.resMax = function (c, k) { var d = CL.RES[k]; return d ? d[2](c) : 0; };
E.resetRes = function (c, kind) {
  CL.ensure(c); if (kind === 'long' && G.IS) G.IS.recharge(c); var r = c.res;
  Object.keys(CL.RES).forEach(function (k) { var d = CL.RES[k], m = d[2](c); if (!m) { if (k !== 'resolve' && r[k] !== undefined && k !== 'channel') delete r[k]; if (k === 'channel' && (CL.lv(c, 'cleric') || CL.lv(c, 'paladin'))) r.channel = 0; return; }
    var rest = d[1]; if (k === 'insp' && CL.has(c, 'font_insp')) rest = 'short';
    if (kind === 'long' || rest === 'short') r[k] = m; else if (r[k] === undefined) r[k] = m; });
  if (!CL.lv(c, 'fighter')) { delete r.secondWind; delete r.actionSurge; }
  if (CL.lv(c, 'warlock')) { if (c.pact) c.pact.cur = c.pact.max; else c.slots = c.slotsMax.slice(); }
  if (kind === 'long') {
    r.resolve = G.EP.has(c, 'immortality') ? 2 : 1;
    var wl = CL.lv(c, 'warlock'); if (wl) { r.arc = {}; Object.keys(R.ARCANUM).forEach(function (l) { if (wl >= +l) r.arc[R.ARCANUM[l]] = 1; }); }
    c.slots = c.slotsMax.slice();
  }
};
CL.resLine = function (c) { var out = []; Object.keys(CL.RES).forEach(function (k) { var m = CL.resMax(c, k); if (!m) return; var cur = c.res[k] || 0; out.push(CL.RES[k][0] + ' ' + (m >= 99 && (k === 'rage' || k === 'wild') ? '∞' : cur + '/' + m)); }); if (c.pact) out.push('Ячейки договора ' + c.pact.cur + '/' + c.pact.max + ' (' + c.pact.lvl + ' кр.)'); return out; };
// ---- hit dice ----
CL.hdOf = function (cls) { return (R.CLASSES[cls] || {}).hd || 8; };
E.shortRest = function (c) {
  CL.ensure(c); var log = [], gained = 0, spent = 0;
  var order = CL.list(c).slice().sort(function (a, b) { return CL.hdOf(b) - CL.hdOf(a); });
  while (c.hd > 0 && c.hp < c.hpMax * 0.75) { var k = order.filter(function (x) { return (c.hdBy[x] || 0) > 0; })[0]; if (!k) { c.hd = 0; break; } var r = Math.max(1, G.d(CL.hdOf(k)) + mod(c, 'con')); c.hdBy[k]--; c.hd--; spent++; c.hp = Math.min(c.hpMax, c.hp + r); gained += r; }
  var bl = CL.lv(c, 'bard'); if (bl >= 2 && spent) { var sd = bl >= 17 ? 12 : bl >= 13 ? 10 : bl >= 9 ? 8 : 6, s = G.d(sd); c.hp = Math.min(c.hpMax, c.hp + s); gained += s; log.push('Песнь отдыха: +' + s + '.'); }
  E.resetRes(c, 'short');
  var rec = function (resK, budget) { if (!c.res[resK]) return; for (var i = Math.min(5, c.slots.length) - 1; i >= 0; i--) while (c.slots[i] < c.slotsMax[i] && budget >= i + 1) { c.slots[i]++; budget -= i + 1; c.res[resK] = 0; } };
  if (CL.lv(c, 'wizard')) rec('arcaneRec', Math.ceil(CL.lv(c, 'wizard') / 2));
  if (CL.has(c, 'nat_rec')) rec('natRec', Math.ceil(CL.lv(c, 'druid') / 2));
  if (CL.has(c, 'sorc_rest')) c.res.sorc = Math.min(CL.resMax(c, 'sorc'), (c.res.sorc || 0) + 4);
  log.unshift('Короткий отдых: +' + gained + ' хитов (осталось костей хитов: ' + c.hd + ').');
  return log;
};
var _longRest = E.longRest;
E.longRest = function (c) {
  CL.ensure(c); var back = Math.max(1, Math.floor(c.lvl / 2)), order = CL.list(c).slice().sort(function (a, b) { return CL.hdOf(b) - CL.hdOf(a); });
  var before = c.hd, out = _longRest(c); c.hd = before; while (back > 0) { var k = order.filter(function (x) { return (c.hdBy[x] || 0) < CL.lv(c, x); })[0]; if (!k) break; c.hdBy[k]++; c.hd++; back--; }
  if (c.shape) c.shape = null; if (CL.hasInv(c, 'armor_of_shadows') && !E.equipped(c, 'armor')) { c.effects.mage_armor = 1; out[0] += ' Доспех теней окутывает тебя.'; }
  return out;
};
// ---- ensure / migrate ----
CL.ensure = function (c) {
  if (!c) return c; if (!c.classes) { c.classes = {}; c.classes[c.cls] = c.lvl || 1; }
  if (!c.sub) c.sub = {}; if (!c.ch) c.ch = {}; if (!c.ch.style) c.ch.style = {};
  if (!c.hdBy) { c.hdBy = {}; var rest = c.hd === undefined ? c.lvl : c.hd; CL.list(c).forEach(function (k, i) { var n = Math.min(CL.lv(c, k), Math.max(0, rest)); c.hdBy[k] = n; rest -= n; }); }
  if (c.subrace === undefined) c.subrace = (R.RACES[c.race] && R.RACES[c.race].def && R.RACES[c.race].subs && R.RACES[c.race].subs[R.RACES[c.race].def]) ? R.RACES[c.race].def : null;
  if (c.race === 'dragonborn' && !c.ancestry) c.ancestry = 'red';
  if (!c.raceCh) c.raceCh = {};
  if (!c.spk) c.spk = {}; if (!c.cantk) c.cantk = {};
  return c;
};
CL.migrate = function (c) {
  CL.ensure(c); var changed = false;
  CL.list(c).forEach(function (k) { if (!c.sub[k] && CL.lv(c, k) >= CL.SUB_LVL[k]) { c.sub[k] = CL.SRD_SUB[k]; changed = true; } });
  if (c.cls === 'fighter' && !c.ch.style.fighter) c.ch.style.fighter = 'dueling';
  if (c.cls === 'ranger' && !c.ch.style.ranger) c.ch.style.ranger = 'archery';
  if (c.cls === 'warlock' && !c.ch.boon && CL.lv(c, 'warlock') >= 3) c.ch.boon = 'blade';
  if (c.cls === 'rogue' && !c.ch.exp) c.ch.exp = c.expertise.slice(0, CL.lv(c, 'rogue') >= 6 ? 4 : 2);
  if (c.spells && c.spells.length && CL.CASTER[c.cls] && !c.spk[c.cls]) c.spk[c.cls] = c.spells.filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl > 0; });
  CL.autoFill(c); var keepSlots = (c.slots || []).slice(), keepMax = (c.slotsMax || []).slice();
  E.refreshSpells(c); if (keepSlots.length === c.slotsMax.length) c.slots = c.slotsMax.map(function (m, i) { return G.clamp(keepSlots[i] || 0, 0, m); });
  Object.keys(CL.RES).forEach(function (k) { var m = CL.resMax(c, k); if (m && c.res[k] === undefined) c.res[k] = m; });
  return changed;
};
// ---- choices (pending list + defaults) ----
CL.expNeed = function (c) { var n = 0, r = CL.lv(c, 'rogue'), b = CL.lv(c, 'bard'); if (r) n += r >= 6 ? 4 : 2; if (b >= 3) n += b >= 10 ? 4 : 2; return n; };
CL.secretsNeed = function (c) { var b = CL.lv(c, 'bard'), n = b >= 18 ? 6 : b >= 14 ? 4 : b >= 10 ? 2 : 0; var lore = CL.has(c, 'secrets') && CL.subOfCls(c, 'bard') === 'lore' && b >= 6 ? 2 : 0; return { cls: n, lore: lore }; };
CL.favN = function (c) { var l = CL.lv(c, 'ranger'); return l >= 14 ? 3 : l >= 6 ? 2 : l ? 1 : 0; };
CL.terN = function (c) { var l = CL.lv(c, 'ranger'); return l >= 10 ? 3 : l >= 6 ? 2 : l ? 1 : 0; };
CL.skillPicks = function (c) { var o = []; if (CL.has(c, 'bonus_skills3')) o.push(['lore3', 3]); if (CL.has(c, 'bonus_skills2')) o.push(['smug2', 2]); CL.list(c).forEach(function (k, i) { if (i > 0 && (CL.MC_PROF[k] || {}).skills) o.push(['mc_' + k, 1]); }); return o; };
CL.secretPool = function (c) { var max = CL.maxLvlFor(c, 'bard'), all = []; Object.keys(CL.SPELLS).forEach(function (k) { CL.SPELLS[k].forEach(function (s) { var sp = R.SPELLS[s]; if (sp && sp.lvl > 0 && sp.lvl <= max && all.indexOf(s) < 0 && (R.CLASSES.bard.spells || []).indexOf(s) < 0) all.push(s); }); }); return all; };
CL.pending = function (c) {
  CL.ensure(c); var P = [], ch = c.ch;
  CL.list(c).forEach(function (k) { if (CL.lv(c, k) >= CL.SUB_LVL[k] && !c.sub[k]) P.push({ k: 'sub', cls: k, n: 1, title: CL.SUB_TITLE[k] + ' (' + R.CLASSES[k].name + ')' }); });
  ['fighter', 'paladin', 'ranger'].forEach(function (k) { var need = k === 'fighter' ? 1 : 2; if (CL.lv(c, k) >= need && !ch.style[k]) P.push({ k: 'style', cls: k, n: 1, title: 'Боевой стиль (' + R.CLASSES[k].name + ')' }); });
  if (CL.has(c, 'style2') && !ch.style2) P.push({ k: 'style2', cls: 'fighter', n: 1, title: 'Дополнительный боевой стиль' });
  var wl = CL.lv(c, 'warlock'); if (wl) { var ni = CL.INVOC_N[wl - 1]; if ((ch.invoc || []).length < ni) P.push({ k: 'invoc', cls: 'warlock', n: ni - (ch.invoc || []).length, title: 'Таинственные воззвания' }); if (wl >= 3 && !ch.boon) P.push({ k: 'boon', cls: 'warlock', n: 1, title: 'Дар договора' }); if (ch.boon === 'tome' && wl >= 3 && !ch.tome) P.push({ k: 'tome', cls: 'warlock', n: 3, title: 'Книга теней: три заговора' }); }
  var nm = CL.META_N(CL.lv(c, 'sorcerer')); if ((ch.meta || []).length < nm) P.push({ k: 'meta', cls: 'sorcerer', n: nm - (ch.meta || []).length, title: 'Метамагия' });
  if (CL.subOfCls(c, 'sorcerer') === 'draconic' && !ch.dragon) P.push({ k: 'dragon', cls: 'sorcerer', n: 1, title: 'Драконий предок' });
  if ((ch.fe || []).length < CL.favN(c)) P.push({ k: 'fe', cls: 'ranger', n: CL.favN(c) - (ch.fe || []).length, title: 'Избранный враг' });
  if ((ch.terrain || []).length < CL.terN(c)) P.push({ k: 'terrain', cls: 'ranger', n: CL.terN(c) - (ch.terrain || []).length, title: 'Избранная местность' });
  [3, 7, 11, 15].forEach(function (l) { if (CL.subOfCls(c, 'ranger') === 'hunter' && CL.lv(c, 'ranger') >= l && !(ch.hunter && ch.hunter[l])) P.push({ k: 'hunter', cls: 'ranger', lvl: l, n: 1, title: 'Охотник: умение ' + l + ' уровня' }); });
  if (CL.subOfCls(c, 'druid') === 'land' && CL.lv(c, 'druid') >= 2 && !ch.land) P.push({ k: 'land', cls: 'druid', n: 1, title: 'Круг земли: местность' });
  var en = CL.expNeed(c) - (ch.exp || []).length; if (en > 0) P.push({ k: 'exp', n: en, title: 'Компетентность' });
  var sn = CL.secretsNeed(c); if ((ch.secretsC || []).length < sn.cls) P.push({ k: 'secrets', n: sn.cls - (ch.secretsC || []).length, title: 'Тайны магии' }); if ((ch.secretsL || []).length < sn.lore) P.push({ k: 'secretsL', n: sn.lore - (ch.secretsL || []).length, title: 'Дополнительные тайны магии' });
  CL.skillPicks(c).forEach(function (p) { var have = (ch.bsk && ch.bsk[p[0]]) || []; if (have.length < p[1]) P.push({ k: 'skills', key: p[0], n: p[1] - have.length, title: p[0].indexOf('mc_') === 0 ? 'Навык мультикласса (' + R.CLASSES[p[0].slice(3)].name + ')' : 'Дополнительные навыки' }); });
  if (CL.has(c, 'fiend_res') && !ch.fiendRes) P.push({ k: 'fiendRes', cls: 'warlock', n: 1, title: 'Устойчивость исчадия' });
  return P;
};
CL.options = function (c, p) { // [id, label, desc, disabled]
  var ch = c.ch, o = [];
  if (p.k === 'sub') Object.keys(CL.SUBS[p.cls]).forEach(function (id) { var s = CL.SUBS[p.cls][id]; var f1 = s.f[CL.SUB_LVL[p.cls]] || []; o.push([id, s.name + (s.srd ? ' · SRD' : ' · оригинальный'), f1.map(function (f) { return f[0] + ': ' + f[1]; }).join(' '), false]); });
  if (p.k === 'style' || p.k === 'style2') (CL.STYLE_LIST[p.cls] || CL.STYLE_LIST.fighter).forEach(function (id) { var taken = id === ch.style.fighter && p.k === 'style2'; o.push([id, CL.STYLES[id][0], CL.STYLES[id][1], taken]); });
  if (p.k === 'invoc') { var wl = CL.lv(c, 'warlock'); Object.keys(CL.INVOC).forEach(function (id) { var d = CL.INVOC[id], q = d[2] || {}; var ok = (!q.lvl || wl >= q.lvl) && (!q.boon || ch.boon === q.boon) && (!q.spell || c.cantrips.indexOf(q.spell) >= 0) && (ch.invoc || []).indexOf(id) < 0; o.push([id, d[0], d[1] + (q.lvl ? ' (с ' + q.lvl + ' ур.)' : '') + (q.boon ? ' (' + CL.BOONS[q.boon][0] + ')' : ''), !ok]); }); }
  if (p.k === 'boon') Object.keys(CL.BOONS).forEach(function (id) { o.push([id, CL.BOONS[id][0], CL.BOONS[id][1], false]); });
  if (p.k === 'tome') Object.keys(R.SPELLS).forEach(function (s) { if (R.SPELLS[s].lvl === 0 && c.cantrips.indexOf(s) < 0) o.push([s, R.SPELLS[s].name, '', false]); });
  if (p.k === 'meta') Object.keys(CL.META).forEach(function (id) { o.push([id, CL.META[id][0] + ' (' + (CL.META[id][1] || 'круг') + ' оч.)', CL.META[id][2], (ch.meta || []).indexOf(id) >= 0]); });
  if (p.k === 'dragon') Object.keys(CL.DRAGON).forEach(function (id) { o.push([id, CL.DRAGON[id][0] + ' дракон', 'стихия: ' + CL.DRAGON[id][1], false]); });
  if (p.k === 'fe') Object.keys(CL.FAV_ENEMY).forEach(function (id) { o.push([id, CL.FAV_ENEMY[id], '', (ch.fe || []).indexOf(id) >= 0]); });
  if (p.k === 'terrain' || p.k === 'land') Object.keys(CL.TERRAIN).forEach(function (id) { o.push([id, CL.TERRAIN[id], p.k === 'land' ? (CL.LAND[id] || []).map(function (s) { return R.SPELLS[s] ? R.SPELLS[s].name : ''; }).filter(Boolean).join(', ') : '', p.k === 'terrain' && (ch.terrain || []).indexOf(id) >= 0]); });
  if (p.k === 'hunter') { var H = CL.HUNTER[p.lvl]; Object.keys(H).forEach(function (id) { o.push([id, H[id][0], H[id][1], false]); }); }
  if (p.k === 'exp') c.skills.concat(CL.featSkills(c)).forEach(function (s, i, arr) { if (arr.indexOf(s) === i && (ch.exp || []).indexOf(s) < 0 && R.SKILLS[s]) o.push([s, R.SKILLS[s][0], '', c.expertise.indexOf(s) >= 0]); });
  if (p.k === 'secrets' || p.k === 'secretsL') CL.secretPool(c).forEach(function (s) { o.push([s, R.SPELLS[s].name + ' (' + R.SPELLS[s].lvl + ' круг)', '', ((ch.secretsC || []).concat(ch.secretsL || [])).indexOf(s) >= 0]); });
  if (p.k === 'skills') { var pool = Object.keys(R.SKILLS); if (p.key.indexOf('mc_') === 0) { var k = p.key.slice(3); pool = k === 'bard' ? Object.keys(R.SKILLS) : R.CLASSES[k].skillList; } pool.forEach(function (s) { if (c.skills.indexOf(s) < 0) o.push([s, R.SKILLS[s][0], '', false]); }); }
  if (p.k === 'fiendRes') ['огонь', 'холод', 'яд', 'некротическая', 'электричество', 'психическая', 'кислота'].forEach(function (t) { o.push([t, t, '', false]); });
  return o;
};
CL.choose = function (c, p, vals) {
  var ch = c.ch; vals = [].concat(vals || []).slice(0, p.n || 1); if (!vals.length) return false;
  if (p.k === 'sub') CL.setSub(c, p.cls, vals[0]);
  else if (p.k === 'style') ch.style[p.cls] = vals[0]; else if (p.k === 'style2') ch.style2 = vals[0];
  else if (p.k === 'invoc') { ch.invoc = (ch.invoc || []).concat(vals.filter(function (v) { return CL.INVOC[v] && (ch.invoc || []).indexOf(v) < 0; })); CL.invocSkills(c); }
  else if (p.k === 'boon') ch.boon = vals[0]; else if (p.k === 'tome') ch.tome = vals.slice(0, 3);
  else if (p.k === 'meta') ch.meta = (ch.meta || []).concat(vals.filter(function (v) { return CL.META[v] && (ch.meta || []).indexOf(v) < 0; }));
  else if (p.k === 'dragon') ch.dragon = vals[0]; else if (p.k === 'fe') ch.fe = (ch.fe || []).concat(vals); else if (p.k === 'terrain') ch.terrain = (ch.terrain || []).concat(vals); else if (p.k === 'land') ch.land = vals[0];
  else if (p.k === 'hunter') { ch.hunter = ch.hunter || {}; ch.hunter[p.lvl] = vals[0]; }
  else if (p.k === 'exp') vals.forEach(function (s) { ch.exp = ch.exp || []; if (ch.exp.indexOf(s) < 0) ch.exp.push(s); if (c.expertise.indexOf(s) < 0) c.expertise.push(s); if (c.skills.indexOf(s) < 0) c.skills.push(s); });
  else if (p.k === 'secrets') ch.secretsC = (ch.secretsC || []).concat(vals); else if (p.k === 'secretsL') ch.secretsL = (ch.secretsL || []).concat(vals);
  else if (p.k === 'skills') { ch.bsk = ch.bsk || {}; ch.bsk[p.key] = (ch.bsk[p.key] || []).concat(vals); vals.forEach(function (s) { if (c.skills.indexOf(s) < 0) c.skills.push(s); }); }
  else if (p.k === 'fiendRes') ch.fiendRes = vals[0];
  ch.secrets = (ch.secretsC || []).concat(ch.secretsL || []);
  E.refreshSpells(c); CL.topUpRes(c); return true;
};
CL.setSub = function (c, cls, id) { if (!CL.SUBS[cls] || !CL.SUBS[cls][id]) return false; var was = c.sub[cls]; if (was === id) return true; var hpOld = CL.subHp(c); c.sub[cls] = id; var d = CL.subHp(c) - hpOld; c.hpMax += d; c.hp = Math.max(1, c.hp + d); if (id === 'draconic' && !c.ch.dragon) c.ch.dragon = null; return true; };
CL.subHp = function (c) { return CL.has(c, 'drac_res') ? CL.lv(c, 'sorcerer') : 0; };
CL.featSkills = function (c) { var o = []; if (CL.has(c, 'dirge_skills')) o.push('religion', 'medicine'); if (CL.has(c, 'masks_skills')) o.push('deception'); if (CL.has(c, 'doctor_skills')) o.push('medicine'); if (CL.has(c, 'rally')) o.push('persuasion'); if (CL.hasInv(c, 'beguiling_influence')) o.push('deception', 'persuasion'); (CL.raceData(c).skills || []).forEach(function (s) { o.push(s); }); return o.filter(function (s, i) { return o.indexOf(s) === i; }); };
CL.invocSkills = function (c) { };
CL.DEFAULTS = { style: { fighter: 'dueling', paladin: 'defense', ranger: 'archery' }, style2: 'defense', boon: 'blade', meta: ['quickened', 'twinned', 'heightened', 'empowered'], dragon: 'red', fe: ['undead', 'humanoid', 'fiend'], terrain: ['swamp', 'forest', 'grassland'], land: 'swamp', hunter: { 3: 'colossus', 7: 'multiattack_defense', 11: 'volley', 15: 'uncanny_dodge' }, invoc: ['agonizing_blast', 'armor_of_shadows', 'thirsting_blade', 'devils_sight', 'fiendish_vigor', 'lifedrinker', 'one_with_shadows', 'mask_many_faces', 'eldritch_sight', 'beguiling_influence', 'eldritch_spear', 'misty_visions'], fiendRes: 'огонь' };
CL.autoFill = function (c, only) {
  var guard = 0, P;
  while ((P = CL.pending(c).filter(function (q) { return !only || only.indexOf(q.k) >= 0; })).length && guard++ < 40) { var p = P[0], D = CL.DEFAULTS, v = null, opts = CL.options(c, p).filter(function (o) { return !o[3]; }).map(function (o) { return o[0]; });
    if (p.k === 'sub') v = [CL.SRD_SUB[p.cls]]; else if (p.k === 'style') v = [D.style[p.cls]]; else if (p.k === 'style2') v = [opts.indexOf(D.style2) >= 0 ? D.style2 : opts[0]];
    else if (p.k === 'invoc') v = D.invoc.filter(function (x) { return opts.indexOf(x) >= 0; }).concat(opts).slice(0, p.n); else if (p.k === 'boon') v = [D.boon]; else if (p.k === 'meta') v = D.meta.filter(function (x) { return opts.indexOf(x) >= 0; }).slice(0, p.n);
    else if (p.k === 'dragon') v = [D.dragon]; else if (p.k === 'fe') v = D.fe.filter(function (x) { return opts.indexOf(x) >= 0; }).slice(0, p.n); else if (p.k === 'terrain') v = D.terrain.filter(function (x) { return opts.indexOf(x) >= 0; }).slice(0, p.n);
    else if (p.k === 'land') v = [D.land]; else if (p.k === 'hunter') v = [D.hunter[p.lvl]]; else if (p.k === 'fiendRes') v = [D.fiendRes];
    else if (p.k === 'exp') { var pr = R.CLASSES[c.cls].primary; v = opts.slice().sort(function (a, b) { return (R.SKILLS[b][1] === pr ? 1 : 0) - (R.SKILLS[a][1] === pr ? 1 : 0); }).slice(0, p.n); }
    else v = opts.slice(0, p.n);
    if (!v || !v.length || !v[0] || !CL.choose(c, p, v)) break; }
};
CL.topUpRes = function (c) { Object.keys(CL.RES).forEach(function (k) { var m = CL.resMax(c, k); if (m && c.res[k] === undefined) c.res[k] = m; }); };
// ---- character creation ----
E.newChar = function (o) {
  var rd = CL.raceMerged(o.race, o.subrace), cls = R.CLASSES[o.cls], bg = R.bgOf ? R.bgOf(o) : R.BACKGROUNDS[o.bg];
  var c = { name: o.name || 'Безымянный', race: o.race, subrace: CL.subOf(o.race, o.subrace), cls: o.cls, bg: o.bg, base: G.clone(o.base), abil: {}, lvl: 1, xp: 0,
    skills: [], expertise: [], inv: [], gold: 0, cond: [], deathSaves: { s: 0, f: 0 }, dead: false, temp: 0,
    res: {}, cantrips: [], spells: [], slots: [], slotsMax: [], conc: null, effects: {}, al: G.AL.make(o.align), epic: [], oath: null, gender: (o.gender === 'f' || o.gender === 'n') ? o.gender : 'm', look: G.AP.norm(o.look, o.gender),
    classes: {}, sub: {}, ch: { style: {} }, hdBy: {}, raceCh: G.clone(o.raceCh || {}), spk: {}, cantk: {} };
  if (o.bg === 'custom' && G.BG) c.bgx = G.BG.norm(o.bgx); // v0.9.9: a background the player wrote
  c.classes[o.cls] = 1; c.hdBy[o.cls] = 1; if (o.race === 'dragonborn') c.ancestry = CL.DRAGON[o.ancestry] ? o.ancestry : 'red';
  var rdd = CL.raceData(c);
  R.ABIL.forEach(function (a) { c.abil[a] = G.clamp((o.base[a] || 10) + ((rdd.bonus || {})[a] || 0), 3, 20); });
  var sk = {}; (rdd.skills || []).forEach(function (s) { sk[s] = 1; }); (bg.skills || []).forEach(function (s) { sk[s] = 1; }); (o.skills || []).forEach(function (s) { if (R.SKILLS[s]) sk[s] = 1; }); ((o.raceCh || {}).skills || []).forEach(function (s) { if (R.SKILLS[s]) sk[s] = 1; });
  c.skills = Object.keys(sk);
  if (o.ch) { var oc = G.clone(o.ch); Object.keys(oc).forEach(function (k) { if (k === 'style') Object.keys(oc.style || {}).forEach(function (s) { c.ch.style[s] = oc.style[s]; }); else c.ch[k] = oc[k]; }); }
  if (o.sub && CL.SUBS[o.cls] && CL.SUBS[o.cls][o.sub] && CL.SUB_LVL[o.cls] <= 1) c.sub[o.cls] = o.sub;
  if (o.cls === 'rogue' || (o.ch && o.ch.exp)) { var ex = (o.expertise && o.expertise.length ? o.expertise : (o.ch && o.ch.exp) || c.skills).filter(function (s) { return sk[s]; }).slice(0, CL.expNeed(c)); c.ch.exp = ex.slice(); c.expertise = ex.slice(); }
  var gear = o.gear ? CL.gearFor(o.cls, o.gear) : (CL.OLD_GEAR[o.cls] || cls.gear);
  gear.concat(bg.gear).forEach(function (id) { if (R.ITEMS[id]) E.addItem(c, id, 1, true); });
  c.gold = bg.gold + 5 * (1 + Math.floor(G.rng() * 4));
  E.autoEquip(c); CL.fixArmor(c);
  CL.autoFill(c);
  c.hpMax = cls.hd + G.mod(c.abil.con) + (rdd.hpPerLevel || 0) + R.SOLO_HP1 + CL.subHp(c); c.hp = c.hpMax; c.hd = 1;
  E.refreshSpells(c, true);
  E.resetRes(c, 'long'); if (G.SK) G.SK.ensure(c);
  if (CL.lv(c, 'wizard') && c.spells.indexOf('mage_armor') >= 0 && !E.equipped(c, 'armor')) { c.effects.mage_armor = 1; c.slots[0] = Math.max(0, c.slots[0] - 1); }
  return c;
};
// unequip armour/shield the hero cannot use if a usable alternative exists (keeps the old classes' results unchanged)
CL.fixArmor = function (c) { var p = CL.profs(c).armor; ['armor', 'shield'].forEach(function (k) { var it = E.equipped(c, k); if (!it) return; var cat = CL.ARMOR_CAT(R.ITEMS[it.id]); if (cat && !p[cat]) { it.eq = false; delete it.slot; var alt = c.inv.filter(function (x) { var d = R.ITEMS[x.id]; return d && d.kind === (k === 'armor' ? 'armor' : 'shield') && p[CL.ARMOR_CAT(d)]; })[0]; if (alt) { alt.eq = true; alt.slot = k; } } }); if (CL.lv(c, 'monk') && c.classes && CL.list(c).length === 1) ['armor', 'shield'].forEach(function (k) { var it = E.equipped(c, k); if (it) { it.eq = false; delete it.slot; } }); };
E.suggestArray = function (cls, vals) {
  var pri = { fighter: ['str', 'con', 'dex', 'wis', 'cha', 'int'], rogue: ['dex', 'con', 'wis', 'int', 'cha', 'str'], wizard: ['int', 'con', 'dex', 'wis', 'cha', 'str'], cleric: ['wis', 'con', 'str', 'cha', 'dex', 'int'], ranger: ['dex', 'wis', 'con', 'str', 'int', 'cha'], warlock: ['cha', 'con', 'dex', 'wis', 'int', 'str'],
    barbarian: ['str', 'con', 'dex', 'wis', 'cha', 'int'], bard: ['cha', 'dex', 'con', 'wis', 'int', 'str'], druid: ['wis', 'con', 'dex', 'int', 'cha', 'str'], monk: ['dex', 'wis', 'con', 'str', 'int', 'cha'], paladin: ['str', 'cha', 'con', 'wis', 'dex', 'int'], sorcerer: ['cha', 'con', 'dex', 'wis', 'int', 'str'] }[cls] || R.ABIL;
  var v = vals.slice().sort(function (a, b) { return b - a; }), o = {}; pri.forEach(function (a, i) { o[a] = v[i]; }); return o;
};
CL.STD_ARRAY = [15, 14, 13, 12, 10, 8];
// ---- level up (multiclass aware) ----
E.asiLevel = function (c, l, cls) { cls = cls || c.cls; var cl = cls && c.classes ? CL.lv(c, cls) : l; return (CL.ASI[cls] || CL.ASI.def).indexOf(cl) >= 0; };
E.levelUp = function (c, toCls) {
  CL.ensure(c); var to = toCls || c.nextClass || c.cls; if (!R.CLASSES[to] || !CL.canMulti(c, to)) to = c.cls; var isNew = !CL.lv(c, to);
  var cls = R.CLASSES[to], oldRes = {}; Object.keys(CL.RES).forEach(function (k) { oldRes[k] = CL.resMax(c, k); });
  var hpBefore = CL.subHp(c);
  c.classes[to] = CL.lv(c, to) + 1; c.lvl++; c.hdBy[to] = (c.hdBy[to] || 0) + 1; c.hd++;

  var rd = CL.raceData(c), gain = Math.max(1, Math.floor(cls.hd / 2) + 1 + mod(c, 'con') + (rd.hpPerLevel || 0)) + R.SOLO_HP_LVL;
  gain += CL.subHp(c) - hpBefore; c.hpMax += gain; c.hp += gain;
  var cl = CL.lv(c, to);
  if ((CL.ASI[to] || CL.ASI.def).indexOf(cl) >= 0) { if (G.SK && G.SK.manual) G.SK.ensure(c).pend.asi++; else { var p = cls.primary; var add = Math.max(0, Math.min(2, 20 - c.abil[p])); c.abil[p] += add; if (add < 2) { var add2 = Math.max(0, Math.min(2 - add, 20 - c.abil.con)); c.abil.con += add2; if (add + add2 < 2) c.abil.dex = Math.min(20, c.abil.dex + (2 - add - add2)); } } }
  if (to === 'barbarian' && cl === 20) { c.abil.str = Math.min(24, c.abil.str + 4); c.abil.con = Math.min(24, c.abil.con + 4); }
  if (!(G.SK && G.SK.manual)) CL.autoFill(c); else CL.autoFill(c, ['exp']);
  var oldMax = (c.slotsMax || []).slice(), oldSlots = (c.slots || []).slice();
  E.refreshSpells(c);
  if (!c.pact && CL.lv(c, 'warlock') && !CL.slotTable(c).length) c.slots = c.slotsMax.slice();
  else c.slots = c.slotsMax.map(function (m, i) { return G.clamp((oldSlots[i] || 0) + m - (oldMax[i] || 0), 0, m); });
  Object.keys(CL.RES).forEach(function (k) { var m = CL.resMax(c, k), d = m - (oldRes[k] || 0); if (d > 0) c.res[k] = Math.min(m, (c.res[k] || 0) + d); else if (m && c.res[k] === undefined) c.res[k] = m; });
  if (to === 'fighter') { c.res.secondWind = CL.resMax(c, 'secondWind'); }
  if (to === 'warlock' && R.ARCANUM[cl]) { c.res.arc = c.res.arc || {}; c.res.arc[R.ARCANUM[cl]] = 1; }
  var skUp = G.SK ? G.SK.onLevel(c) : []; var sp = G.SK ? G.SK.pending(c) : { any: false };
  var feats = (CL.FEAT[to][cl] || []).map(function (f) { return f[0]; }); var sd = CL.subDef(c, to); if (sd && sd.f[cl]) sd.f[cl].forEach(function (f) { feats.push(f[0] + ' (' + sd.name + ')'); });
  if (to === 'warlock' && R.CLASSES.warlock.feats && R.CLASSES.warlock.feats[cl] && !feats.length) feats = R.CLASSES.warlock.feats[cl].slice();
  if (isNew) feats.unshift('Мультикласс: ' + cls.name);
  return { lvl: c.lvl, cls: to, clsLvl: cl, hp: gain, feats: feats, skillUps: skUp, pendAsi: sp.asi || 0, pendPts: sp.pts || 0, pendCl: CL.pending(c).length };
};
// ---- derived stats ----
E.saveMod = function (c, a) {
  var m = mod(c, a), prof = (R.CLASSES[c.cls].saves || []).indexOf(a) >= 0 || (a === 'wis' && CL.lv(c, 'rogue') >= 15) || CL.has(c, 'diamond');
  if (prof) m += E.profB(c); if (CL.lv(c, 'paladin') >= 6) m += Math.max(1, mod(c, 'cha'));
  if (G.AL.oathKept(c)) m += 1; if (G.EP.has(c, 'fate')) m += 1; m += G.IS.sum(c, 'saveBonus');
  return m;
};
var _saveMod0 = null;
E.skillMod = function (c, s) {
  var d = R.SKILLS[s]; var m = mod(c, d[1]); var pr = c.skills.indexOf(s) >= 0 || CL.featSkills(c).indexOf(s) >= 0;
  if (pr) m += E.profB(c) * (c.expertise.indexOf(s) >= 0 ? 2 : 1);
  else { var half = 0; if (CL.lv(c, 'bard') >= 2) half = Math.floor(E.profB(c) / 2); if (CL.has(c, 'athlete') && ['str', 'dex', 'con'].indexOf(d[1]) >= 0) half = Math.max(half, Math.ceil(E.profB(c) / 2)); m += half; }
  return m;
};
E.ac = function (c) {
  var a = E.equipped(c, 'armor'), s = E.equipped(c, 'shield'), dm = mod(c, 'dex'), ac;
  if (c.shape) return c.shape.ac + (c.effects.shield ? 5 : 0);
  if (a) { var d = R.ITEMS[a.id]; ac = d.ac + G.IS.bonus(a) + Math.min(d.dexMax, dm); }
  else { var opts = [10 + dm]; if (c.effects.mage_armor) opts.push(13 + dm); if (CL.lv(c, 'barbarian')) opts.push(10 + dm + mod(c, 'con')); if (CL.lv(c, 'monk') && !s) opts.push(10 + dm + mod(c, 'wis')); if (CL.has(c, 'drac_res')) opts.push(13 + dm); ac = Math.max.apply(null, opts); }
  if (s) ac += 2 + G.IS.bonus(s); ac += G.IS.sum(c, 'acBonus');
  if (a && CL.style(c, 'defense')) ac += 1; if (CL.has(c, 'cordon') && a && s) ac += 1;
  if (G.EP.has(c, 'warding')) ac += 1; if (c.effects.shield) ac += 5; if (c.effects.shield_faith) ac += 2; if (c.effects.haste) ac += 2; if (c.effects.barkskin) ac = Math.max(ac, 16);
  if (G.SK) { if (a && G.SK.has(c, 'guardian')) ac += 1; if (!a && G.SK.has(c, 'nimble')) ac += 1; } return ac;
};
E.spellDC = function (c, cls) { var a = CL.abilFor(cls || CL.mainCaster(c)); return a ? 8 + E.profB(c) + mod(c, a) + (G.SK && G.SK.has(c, 'gifted') ? 1 : 0) : 0; };
E.spellAtk = function (c, cls) { var a = CL.abilFor(cls || CL.mainCaster(c)); return a ? E.profB(c) + mod(c, a) + (G.EP.has(c, 'prowess') ? 2 : 0) + (G.SK && G.SK.has(c, 'gifted') ? 1 : 0) : 0; };
var _weapons = E.weapons;
E.weapons = function (c) { var ws = _weapons(c); if (CL.lv(c, 'monk') && !ws.some(function (w) { return w.id === '_unarmed'; })) ws.push({ id: '_unarmed', qty: 1 }); return ws; };
CL.isMonkW = function (c, it) { if (!CL.lv(c, 'monk') || !it) return false; if (it.id === '_unarmed') return true; var b = CL.wbase(it.id), d = R.ITEMS[it.id]; return CL.MONK_W.indexOf(b) >= 0 && (d.props || []).indexOf('heavy') < 0 && (d.props || []).indexOf('two') < 0; };
E.weaponStats = function (c, it) {
  if (c.shape) { var sh = c.shape; return { name: sh.atk[0], dice: sh.atk[2], mod: 0, hit: sh.atk[1], type: sh.atk[3], ranged: false, silver: false, beast: true }; }
  var unarmed = !it || it.id === '_unarmed';
  var d = unarmed ? { name: 'Безоружный удар', dmg: '1d1', type: 'дробящий', props: [] } : (R.ITEMS[it.id] || { name: 'Кулаки', dmg: '1d1', type: 'дробящий', props: [] }), props = d.props || [];
  var monk = CL.isMonkW(c, unarmed ? { id: '_unarmed' } : it);
  var ab = props.indexOf('ranged') >= 0 ? 'dex' : (props.indexOf('finesse') >= 0 || monk ? (c.abil.dex > c.abil.str ? 'dex' : 'str') : 'str');
  if (c.effects.shillelagh && !unarmed && (CL.wbase(it.id) === 'quarterstaff' || CL.wbase(it.id) === 'club')) ab = mod(c, 'wis') > mod(c, ab) ? 'wis' : ab;
  var bon = d.align && !G.AL.fits(c.al, d.align) ? 0 : (it && it.id && !unarmed ? G.IS.bonus(it) : 0);
  if (c.effects.magic_weapon && !unarmed) bon = Math.max(bon, c.effects.magic_weapon);
  var m = mod(c, ab), prof = CL.weaponProf(c, it) ? E.profB(c) : 0;
  var hit = m + prof + bon + (G.EP.has(c, 'prowess') ? 2 : 0) + (G.AL.oathKept(c) ? 1 : 0), dmgMod = m + bon, dice = unarmed ? '1d1' : d.dmg;
  if (monk) { var md = CL.martialDie(c), dd = G.parseDice(dice) || { n: 1, sides: 1 }; if (unarmed || dd.n * dd.sides < md) dice = '1d' + md; }
  else if (unarmed) dice = '1d1';
  if (c.effects.shillelagh && !unarmed && (CL.wbase(it.id) === 'quarterstaff' || CL.wbase(it.id) === 'club')) dice = '1d8';
  var ranged = props.indexOf('ranged') >= 0, two = props.indexOf('two') >= 0;
  if (ranged && CL.style(c, 'archery')) hit += 2;
  var off = it && it.slot === 'off';
  if (off && !CL.style(c, 'two_weapon')) dmgMod = Math.min(0, m) + bon;
  if (G.SK && it && it.id && d.kind === 'weapon') { if (ranged && G.SK.has(c, 'sharpshooter')) { hit += 1; dmgMod += 1; } if (!ranged && !two && G.SK.has(c, 'duelist')) dmgMod += 2; }
  if (props.indexOf('versatile') >= 0 && !E.equipped(c, 'shield') && !off) dice = dice.replace(/d(\d+)/, function (mm, s) { return 'd' + (Number(s) + 2); });
  var otherW = c.inv.some(function (o) { return o !== it && o.eq && o.slot === 'off'; });
  if (CL.style(c, 'dueling') && !two && !ranged && !otherW && !off) dmgMod += 2;
  return { name: unarmed ? 'Безоружный удар' : d.name, dice: dice, mod: dmgMod, hit: hit, type: d.type, ranged: ranged, silver: props.indexOf('silver') >= 0, ab: ab, gwf: CL.style(c, 'great_weapon') && (two || props.indexOf('versatile') >= 0 && !E.equipped(c, 'shield')) && !ranged, monk: monk, unarmed: unarmed, prof: !!prof };
};
E.critRange = function (c, e) { var l = CL.lv(c, 'fighter'), r = 20; if (CL.has(c, 'crit18')) r = 18; else if (CL.has(c, 'crit19')) r = 19; if (CL.has(c, 'autopsy') && e && e.cond && e.cond.indexOf('poisoned') >= 0) r = Math.min(r, 19); return r; };
E.attacksPerTurn = function (c) { var n = 1, f = CL.lv(c, 'fighter'); if (f >= 20) n = 4; else if (f >= 11) n = 3; else if (f >= 5) n = 2; ['barbarian', 'monk', 'paladin', 'ranger'].forEach(function (k) { if (CL.lv(c, k) >= 5) n = Math.max(n, 2); }); if (CL.hasInv(c, 'thirsting_blade')) n = Math.max(n, 2); if (c.effects && c.effects.haste) n += 1; if (c.shape) n = c.shape.n || 1; return n; };
E.resistMult = function (c, type) {
  var t = type || ''; if (!t) return 1; var imm = CL.immune(c, t); if (imm) return 0;
  var r = (CL.raceData(c).resist || []).concat(G.IS ? G.IS.resists(c) : []);
  var bps = ['дробящий', 'колющий', 'рубящий'].indexOf(t) >= 0;
  if (CL.raging(c) && bps) r.push(t); if (CL.raging(c) && CL.has(c, 'plague_bearer')) r.push('яд', 'некротическая');
  if (CL.has(c, 'resist_fire') || CL.has(c, 'ember_veins')) r.push('огонь'); if (CL.has(c, 'resist_necro') || CL.has(c, 'warmth')) r.push('некротическая'); if (CL.has(c, 'warmth')) r.push('холод');
  if (CL.has(c, 'resist_psychic')) r.push('психическая'); if (CL.has(c, 'resist_thunder')) r.push('звук'); if (CL.has(c, 'pale_blood') || CL.has(c, 'rot_flesh') || CL.has(c, 'used_to_plague')) r.push('яд');
  if (CL.has(c, 'fiend_res')) r.push((c.ch && c.ch.fiendRes) || 'огонь'); if (CL.has(c, 'unquenched')) r.push('некротическая');
  if (CL.has(c, 'last_wall') && c.hp < c.hpMax / 2 && bps) r.push(t); if (c.effects && c.effects.stoneskin && bps) r.push(t); if (c.effects && c.effects.greatSeal) r.push(t);
  return r.indexOf(t) >= 0 ? 0.5 : 1;
};
CL.immune = function (c, t) { if (t === 'яд' && (CL.has(c, 'purity') || CL.has(c, 'immune_poison') || CL.has(c, 'nature_ward'))) return true; return false; };
CL.immuneCond = function (c, k) { if ((k === 'plague') && (CL.has(c, 'purity') || CL.has(c, 'immune_disease') || CL.has(c, 'div_health') || CL.has(c, 'nature_ward') || CL.has(c, 'rot_flesh') || CL.has(c, 'used_to_plague') || CL.has(c, 'pale_blood'))) return true; if (k === 'poisoned' && (CL.has(c, 'purity') || CL.has(c, 'immune_poison') || CL.has(c, 'nature_ward'))) return true; if (k === 'frightened' && (CL.has(c, 'aura_courage') || CL.raging(c) && CL.has(c, 'mindless'))) return true; if (k === 'charmed' && (CL.has(c, 'aura_devotion') || CL.raging(c) && CL.has(c, 'mindless'))) return true; return false; };
var _addCond = E.addCond; E.addCond = function (c, k) { if (CL.immuneCond(c, k)) return false; return _addCond.apply(this, arguments); };
E.d20 = function (c, adv) {
  var lucky = c && (CL.raceData(c).lucky || G.EP.has(c, 'luck'));
  var one = function () { var r = G.d(20); if (lucky && r === 1) r = G.d(20); return r; };
  var a = one(), b = adv ? one() : null, die = a;
  if (adv > 0) die = Math.max(a, b); else if (adv < 0) die = Math.min(a, b);
  return { dice: adv ? [a, b] : [a], die: die, adv: adv || 0 };
};
var _save = E.save;
E.save = function (c, o) {
  o = Object.assign({}, o); var vs = o.vs, adv = o.adv || 0, rd = CL.raceData(c), A = [adv];
  if ((vs === 'disease' && CL.immuneCond(c, 'plague')) || (vs === 'fear' && CL.immuneCond(c, 'frightened')) || (vs === 'charm' && CL.immuneCond(c, 'charmed')) || (vs === 'poison' && CL.immuneCond(c, 'poisoned'))) return { kind: 'save', abil: o.abil, dice: [20], die: 20, adv: 0, mod: 0, total: 99, dc: o.dc, success: true, nat20: false, nat1: false, label: 'Спасбросок: ' + R.ABIL_RU[o.abil] + ' (иммунитет)' };
  if ((rd.saveAdv || []).indexOf(vs) >= 0 && !(vs === 'poison' && R.RACES[c.race] && (R.RACES[c.race].resist || []).indexOf('яд') >= 0 && c.subrace === R.RACES[c.race].def)) A.push(1);
  if (o.abil === 'dex' && CL.lv(c, 'barbarian') >= 2 && !E.hasCond(c, 'blinded')) A.push(1);
  if (o.abil === 'str' && CL.raging(c)) A.push(1);
  if (rd.cunning && ['int', 'wis', 'cha'].indexOf(o.abil) >= 0) A.push(1);
  if ((vs === 'fear' || vs === 'charm') && CL.has(c, 'bitter_ash')) A.push(1); if ((vs === 'disease' || vs === 'poison') && CL.has(c, 'hardened')) A.push(1); if (vs === 'fear' && (CL.has(c, 'unbroken') || CL.hunterOpt(c, 7) === 'steel_will' || CL.has(c, 'cold_blood'))) A.push(1); if (CL.has(c, 'seal_saves') && ['int', 'wis', 'cha'].indexOf(o.abil) >= 0) A.push(1);
  o.adv = E.netAdv(A);
  var r = _save(c, o);
  if (!r.success && CL.inCombat) {
    if (c.res.indomitable > 0) { c.res.indomitable--; var r2 = _save(c, o); r2.label += ' (Несгибаемый: переброс)'; r = r2; }
    else if (CL.has(c, 'diamond') && c.res.ki > 0) { c.res.ki--; var r3 = _save(c, o); r3.label += ' (Алмазная душа: переброс за 1 ци)'; r = r3; }
    else if (c.res.darkLuck > 0 && r.dc - r.total <= 6) { c.res.darkLuck--; var k10 = G.d(10); r.total += k10; r.mod += k10; r.success = r.total >= r.dc; r.label += ' (Удача тёмного +' + k10 + ')'; }
  }
  if (c.effects && c.effects.insp && !r.success && r.dc - r.total <= c.effects.insp) { var id = G.d(c.effects.insp); r.total += id; r.mod += id; r.success = r.total >= r.dc; r.label += ' (вдохновение +' + id + ')'; c.effects.insp = 0; }
  return r;
};
var _check = E.check;
E.check = function (c, o) { o = Object.assign({}, o); var abil = o.skill && R.SKILLS[o.skill] ? R.SKILLS[o.skill][1] : (o.abil || 'str'); if (abil === 'str' && CL.raging(c)) o.adv = E.netAdv([o.adv || 0, 1]);
  var r = _check(c, o);
  if (abil === 'str' && CL.has(c, 'indom_might') && r.total < c.abil.str) { r.total = c.abil.str; r.success = r.total >= r.dc; }
  return r; };
var _damage = E.damage;
E.damage = function (c, amt, type, log) {
  var before = c.hp, wasDown = before <= 0; var res = _damage(c, amt, type, log);
  if (!wasDown && c.hp <= 0 && !c.dead) CL.onDrop(c, log);
  if (c.shape) { /* shape handled in combat module */ }
  return res;
};
CL.onDrop = function (c, log) {
  var say = function (s) { if (log) log.push(s); }, set = function (h, s) { c.hp = h; c.deathSaves = { s: 0, f: 0 }; say(s); return true; };
  if (CL.raging(c) && CL.lv(c, 'barbarian') >= 11) { c.effects.rrDC = (c.effects.rrDC || 10); var sv = _save(c, { abil: 'con', dc: c.effects.rrDC }); c.effects.rrDC += 5; if (sv.success) return set(1, 'Непреклонная ярость: ты остаёшься на ногах (спасбросок ' + sv.total + ').'); }
  if (c.res.lastVerse > 0) { c.res.lastVerse = 0; return set(G.d(CL.inspDie(c)) + CL.lv(c, 'bard'), 'Последний куплет: ты поднимаешься с песней на губах.'); }
  if (c.res.threshold > 0) { c.res.threshold = 0; c.temp = Math.max(c.temp, CL.lv(c, 'cleric')); return set(1, 'Тихая Мать не пускает тебя за порог.'); }
  if (c.res.cycle > 0) { c.res.cycle = 0; return set(CL.lv(c, 'druid'), 'Круговорот: гниль отдаёт тебе свою силу.'); }
  if (c.res.rebirth > 0) { c.res.rebirth = 0; return set(Math.max(1, Math.floor(c.hpMax / 2)), 'Ты рассыпаешься чёрными перьями и вороньим граем — и собираешься снова.'); }
  if (c.res.innerLight > 0) { c.res.innerLight = 0; return set(1, 'Свет в груди не гаснет.'); }
  return false;
};
// ---- summary / names ----
var _summary = E.summary;
E.summary = function (c) { var s = _summary(c); s.race = CL.raceName(c); s.cls = CL.label(c); var sl = CL.subLabel(c); if (sl) s.sub = sl; return s; };
if (G.GN) { var _gcls = G.GN.cls; var FEM = { barbarian: 'Варварка', bard: 'Бард', druid: 'Друидка', monk: 'Монахиня', paladin: 'Паладин', sorcerer: 'Чародейка' };
  G.GN.cls = function (c) { var one = function (k) { if (k === c.cls) { var n0 = _gcls(c); if (n0 !== R.CLASSES[k].name || G.GN.of(c) !== 'f') return n0; } return G.GN.of(c) === 'f' ? (FEM[k] || { fighter: 'Воительница', rogue: 'Плутовка', wizard: 'Волшебница', cleric: 'Жрица', ranger: 'Следопыт', warlock: 'Колдунья' }[k] || R.CLASSES[k].name) : R.CLASSES[k].name; };
    var ls = c.classes ? CL.list(c) : [c.cls]; return ls.map(one).join('/'); }; }
})();
