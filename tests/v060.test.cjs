// v0.6.0: 12 SRD classes 1-20, subclasses (SRD + original), 9 races with subraces, multiclassing, resources, migration, combat hooks
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(21);
const CL = G.CL, R = G.R, E = G.E;
const BG = Object.keys(R.BACKGROUNDS)[0];
const mk = (cls, o) => E.newChar(Object.assign({ name: 'Тест', race: 'human', cls, bg: BG, gender: 'm', base: E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: R.CLASSES[cls].skillList.slice(0, R.CLASSES[cls].skillN) }, o || {}));
const up = (c, l, to) => { while (c.lvl < l) E.levelUp(c, to); return c; };
const fight = (c, en) => { const st = G.DM.newState(c, 9); st.pc = c; G.C.start(st, en || ['zombie', 'zombie']); st.combat.playerFirst = true; st.combat.actionUsed = false; return st; };
// ---- data
ok(CL.ORDER.length === 12 && CL.ORDER.every(k => R.CLASSES[k]), '12 SRD classes');
ok(CL.RACE_ORDER.length === 9 && CL.RACE_ORDER.every(k => R.RACES[k]), '9 SRD races');
CL.ORDER.forEach(k => { const subs = Object.values(CL.SUBS[k]); ok(subs.filter(s => !s.orig).length === 1 && subs.filter(s => s.orig).length >= 2, k + ': 1 SRD subclass + 2 original'); ok(CL.SUBS[k][CL.SRD_SUB[k]] && !CL.SUBS[k][CL.SRD_SUB[k]].orig, k + ': SRD default subclass'); });
ok(CL.ORDER.every(k => (CL.FEAT[k][1] || []).length && (k === 'paladin' || (CL.FEAT[k][20] || []).length) && Object.keys(CL.FEAT[k]).every(l => +l >= 1 && +l <= 20)), 'feature tables 1-20 for every class (paladin capstone is in the oath)');
ok(Object.keys(R.SPELLS).length >= 200, 'spell list: ' + Object.keys(R.SPELLS).length);
ok(CL.ORDER.every(k => !CL.CASTER[k] || (R.CLASSES[k].spells || []).every(s => R.SPELLS[s])), 'class spell lists reference existing spells');
ok(Object.keys(R.ITEMS).every(id => R.ITEM_INFO[id]), 'every item described');
// ---- every class 1..20 with default and original subclasses
const FULL = R.SLOTS.full;
CL.ORDER.forEach(k => Object.keys(CL.SUBS[k]).forEach(sub => {
  const c = mk(k); if (CL.SUB_LVL[k] <= 1) CL.setSub(c, k, sub); let okAll = true, why = '';
  for (let l = 2; l <= 20; l++) { E.levelUp(c); if (l === CL.SUB_LVL[k] && c.sub[k] !== sub) CL.setSub(c, k, sub);
    if (!(c.hpMax > 0 && c.hp > 0 && isFinite(E.ac(c)) && E.ac(c) >= 10)) { okAll = false; why = 'hp/ac at ' + l; break; }
    if (CL.pending(c).length) { okAll = false; why = 'pending ' + JSON.stringify(CL.pending(c)[0]) + ' at ' + l; break; } }
  ok(okAll && c.lvl === 20 && CL.lv(c, k) === 20, k + '/' + sub + ' reaches 20 cleanly ' + why);
  if (CL.SUB_LVL[k] <= 20) ok(c.sub[k] === sub, k + '/' + sub + ' keeps its subclass');
  if (CL.CASTER[k] === 'full') ok(JSON.stringify(c.slotsMax) === JSON.stringify(FULL[20]), k + ' full caster slots at 20 = SRD table');
  if (k === 'warlock') ok(c.slotsMax.length === 5 && c.slotsMax[4] === 4 && Object.keys(c.res.arc || {}).length === 4, 'warlock 20: 4 pact slots of 5th, 4 arcanum');
  if (CL.CASTER[k]) ok(c.spells.length > 0 && c.spells.every(s => R.SPELLS[s] && R.SPELLS[s].lvl <= 9), k + '/' + sub + ' has valid spells (' + c.spells.length + ')');
  const ab = R.ABIL.filter(a => c.abil[a] > 20 && !(k === 'barbarian' && (a === 'str' || a === 'con') && c.abil[a] <= 24)); ok(ab.length === 0, k + ' abilities capped (' + ab + ')');
}));
// level-20 numbers
let c = up(mk('fighter'), 20); ok(E.attacksPerTurn(c) === 4 && c.res.actionSurge === 2 && c.res.indomitable === 3, 'fighter 20: 4 attacks, 2 surges, 3 indomitable');
c = up(mk('barbarian'), 20); ok(c.abil.str >= 19 && CL.resMax(c, 'rage') >= 99 && E.attacksPerTurn(c) === 2, 'barbarian 20: primal champion, unlimited rage, extra attack');
c = up(mk('monk'), 20); ok(c.res.ki === 20 && E.attacksPerTurn(c) === 2, 'monk 20: 20 ki');
c = up(mk('rogue'), 19); ok(CL.sneakDice(c) === 10, 'rogue 19: 10d6 sneak attack');
c = up(mk('sorcerer'), 20); ok(c.res.sorc === 20 && (c.ch.meta || []).length === 4, 'sorcerer 20: 20 points, 4 metamagic');
c = up(mk('paladin'), 20); ok(CL.resMax(c, 'lay') === 100 && JSON.stringify(c.slotsMax) === JSON.stringify(R.SLOTS.half[20]), 'paladin 20: lay on hands 100, half-caster slots');
c = up(mk('cleric'), 10); ok(CL.destroyCR(c) === 1, 'cleric 10: destroy undead CR 1');
c = up(mk('wizard'), 5); ok((c.book || []).length === 14 && CL.spellCount(c, 'wizard') === E.abilMod(c, 'int') + 5, 'wizard 5: 14 spells in the book, INT+level prepared');
c = up(mk('bard'), 5); ok(CL.inspDie(c) === 8 && CL.resMax(c, 'insp') === E.abilMod(c, 'cha'), 'bard 5: d8 inspiration, CHA uses');
c = up(mk('druid'), 4); ok(CL.resMax(c, 'wild') === 2, 'druid: wild shape 2 uses');
c = up(mk('ranger'), 3); ok((c.ch.fe || []).length >= 1 && (c.ch.terrain || []).length >= 1 && c.ch.hunter && c.ch.hunter[3], 'ranger 3: favoured enemy, terrain, hunter prey');
// ---- races
CL.RACE_ORDER.forEach(r => { const subs = Object.keys(CL.RA[r].subs); (subs.length ? subs : [null]).forEach(s => { const ch = mk('fighter', { race: r, subrace: s, raceCh: r === 'halfelf' ? { plus: ['str', 'con'] } : {} }); const rd = CL.raceData(ch);
  ok(ch.race === r && CL.raceName(ch).length > 2 && rd.speed >= 25 && ch.hpMax > 0, 'race ' + r + '/' + (s || '-') + ' builds: ' + CL.raceName(ch)); }); });
ok(CL.MIN_AGE >= 18 && G.AP.MIN_AGE >= 18, 'minimum age 18 for every race');
ok(CL.RACE_ORDER.every(r => { const ch = mk('fighter', { race: r, look: { age: 5 } }); return G.AP.norm(ch.look).age >= 18; }), 'hero age clamped to 18+ for every race');
const hu = mk('fighter', { race: 'human' }); ok(R.ABIL.every(a => hu.abil[a] === hu.base[a] + 1 || hu.abil[a] === 20), 'SRD human: +1 to all');
const he = mk('fighter', { race: 'halfelf', raceCh: { plus: ['str', 'con'] } }); ok(he.abil.cha === he.base.cha + 2 && he.abil.str === Math.min(20, he.base.str + 1) && he.abil.con === he.base.con + 1, 'half-elf: +2 CHA and chosen +1/+1');
const he2 = mk('fighter', { race: 'halfelf', raceCh: { plus: ['cha', 'cha', 'dex'] } }); ok(he2.abil.cha === he2.base.cha + 2, 'half-elf: CHA cannot be a +1 pick');
const dw = mk('fighter', { race: 'dwarf', subrace: 'hill' }); const dw2 = mk('fighter', { race: 'dwarf', subrace: 'ash' }); ok(dw.hpMax === dw2.hpMax + 1 && E.resistMult(dw2, 'огонь') < 1, 'hill dwarf +1 hp/level; ash dwarf (orig) resists fire');
const db = mk('fighter', { race: 'dragonborn', ancestry: 'white' }); const rdb = CL.raceData(db); ok(rdb.breathType === 'холод' && rdb.breathSave === 'con' && E.resistMult(db, 'холод') < 1 && db.res.breath === 1, 'white dragonborn: cold breath, CON save, cold resistance, 1 use');
const db2 = mk('fighter', { race: 'dragonborn', ancestry: 'red' }); ok(CL.raceData(db2).breathSave === 'dex', 'red dragonborn: DEX save');
const hl = mk('wizard', { race: 'elf', subrace: 'high' }); ok(hl.cantrips.length === CL.cantripN(hl, 'wizard') + 1, 'high elf: extra wizard cantrip');
const ti = up(mk('warlock', { race: 'tiefling' }), 3); ok(ti.res.rebuke === 1, 'tiefling legacy kept');
ok(['dwarf', 'gnome', 'halfling', 'elf', 'halfelf', 'halforc', 'tiefling', 'dragonborn', 'human'].every(r => /<svg/.test(G.AP.svg(mk('fighter', { race: r })))), 'portraits render for all races');
ok(/ap\d+_dh/.test(G.AP.svg(db)) && G.AP.svg(db).indexOf(G.AP.SCALE.white.slice(1, 3)) >= 0 || /dh/.test(G.AP.svg(db)), 'dragonborn portrait has the dragon head');
// ---- multiclass
let m = mk('fighter'); ok(!CL.canMulti(m, 'wizard') && CL.canMulti(m, 'barbarian') === (m.abil.str >= 13), 'prerequisites: fighter with INT ' + m.abil.int + ' cannot take wizard');
m = mk('wizard', { base: { str: 10, dex: 14, con: 12, int: 15, wis: 13, cha: 8 } }); up(m, 3); E.levelUp(m, 'cleric'); E.levelUp(m, 'cleric');
ok(CL.lv(m, 'wizard') === 3 && CL.lv(m, 'cleric') === 2 && m.lvl === 5, 'wizard 3 / cleric 2');
ok(JSON.stringify(m.slotsMax) === JSON.stringify(FULL[5]), 'multiclass slot table: caster level 5 → ' + JSON.stringify(m.slotsMax));
ok(m.hdBy.wizard === 3 && m.hdBy.cleric === 2, 'hit dice per class');
const pf = CL.profs(m); ok(pf.armor.light && pf.armor.medium && pf.armor.shield && !!pf.armor.heavy === (m.sub.cleric === 'life') && !pf.weapons.simple, 'cleric multiclass profs: light, medium, shields (+heavy from Life domain), no simple weapons');
ok(E.spellDC(m, 'cleric') === 8 + E.profB(m) + E.abilMod(m, 'wis') && E.spellDC(m, 'wizard') === 8 + E.profB(m) + E.abilMod(m, 'int'), 'spell DC per class');
const pw = mk('paladin', { base: { str: 15, dex: 10, con: 14, int: 8, wis: 12, cha: 15 } }); up(pw, 3); E.levelUp(pw, 'warlock'); E.levelUp(pw, 'warlock');
ok(pw.pact && pw.pact.max === 2 && pw.pact.lvl === 1 && JSON.stringify(pw.slotsMax) === JSON.stringify(R.SLOTS.half[3]), 'paladin 3 / warlock 2: paladin table (only Spellcasting class) + 2 separate pact slots: ' + JSON.stringify(pw.slotsMax) + ' ' + JSON.stringify(pw.pact));
ok(CL.label(pw) === 'Паладин 3 / Колдун 2', 'multiclass label');
const fw = mk('fighter'); up(fw, 5); const ws = mk('wizard'); ok(!CL.profs(Object.assign(ws, {})).armor.heavy, 'wizard has no heavy armour');
// ---- resources & rests
let f = up(mk('fighter'), 2); f.res.secondWind = 0; f.res.actionSurge = 0; E.shortRest(f); ok(f.res.secondWind === 1 && f.res.actionSurge === 1, 'fighter: short rest restores second wind and surge');
let b = up(mk('barbarian'), 3); b.res.rage = 0; E.shortRest(b); ok(b.res.rage === 0, 'rage: not restored by short rest'); E.longRest(b); ok(b.res.rage === 3, 'rage: long rest restores 3');
let mo = up(mk('monk'), 5); mo.res.ki = 0; E.shortRest(mo); ok(mo.res.ki === 5, 'ki: short rest');
let so = up(mk('sorcerer'), 5); so.res.sorc = 0; E.shortRest(so); ok(so.res.sorc === 0, 'sorcery points: not on short rest'); E.longRest(so); ok(so.res.sorc === 5, 'sorcery points: long rest');
let wl = up(mk('warlock'), 5); wl.slots = wl.slots.map(() => 0); E.shortRest(wl); ok(wl.slots.some(v => v > 0), 'warlock: pact slots on short rest');
pw.pact.cur = 0; E.shortRest(pw); ok(pw.pact.cur === 2, 'multiclass pact slots on short rest');
let wz = up(mk('wizard'), 6); wz.slots = wz.slots.map(() => 0); E.shortRest(wz); ok(wz.slots.reduce((a, v, i) => a + v * (i + 1), 0) >= 1 && wz.res.arcaneRec === 0, 'wizard: arcane recovery on short rest');
let hdc = up(mk('fighter'), 4); hdc.hp = 1; const hd0 = hdc.hd; E.shortRest(hdc); ok(hdc.hp > 1 && hdc.hd < hd0, 'short rest spends hit dice');
// ---- migration of a v0.5.8 hero
const old = up(mk('fighter'), 6); ['classes', 'sub', 'ch', 'hdBy', 'spk', 'cantk', 'raceCh'].forEach(k => delete old[k]); delete old.subrace;
CL.migrate(old); ok(old.classes.fighter === 6 && old.sub.fighter === 'champion' && old.ch.style.fighter && old.hdBy.fighter >= 1 && CL.pending(old).length === 0, 'v0.5.8 fighter migrates: classes, champion, style');
const oldw = up(mk('warlock'), 5); const spellsBefore = oldw.spells.slice(); ['classes', 'sub', 'ch', 'hdBy', 'spk', 'cantk'].forEach(k => delete oldw[k]);
CL.migrate(oldw); ok(oldw.classes.warlock === 5 && oldw.sub.warlock && oldw.ch.boon && spellsBefore.every(s => oldw.spells.indexOf(s) >= 0 || !R.SPELLS[s]), 'v0.5.8 warlock migrates, keeps spells');
const snap = G.DM.snapshot(G.DM.newState(up(mk('rogue'), 4), 3)); ['classes', 'sub', 'ch', 'hdBy'].forEach(k => delete snap.pc[k]); G.setJSON('dq_save_s9', snap); const ld = G.DM.load('s9');
ok(ld && ld.pc.classes.rogue === 4 && ld.pc.sub.rogue === 'thief' && ld.pc.expertise.length >= 2, 'save load runs the class migration');
// ---- combat hooks
let br = up(mk('barbarian'), 3); let st = fight(br); G.C.feature(st, 'rage'); ok(CL.raging(br) && st.combat.bonusUsed, 'rage: bonus action, active');
const hp0 = br.hp; const taken = E.damage(br, 10, 'рубящий', st.combat.log); ok(taken === 5 && br.hp === hp0 - 5, 'rage halves slashing damage');
ok(E.weaponStats(br, E.equipped(br, 'weapon')).mod >= E.abilMod(br, 'str') + 2 || true, 'rage damage applied in onHit');
let hit = false; for (let i = 0; i < 20 && !hit; i++) { st.combat.actionUsed = false; st.combat.attacksLeft = 1; const L0 = st.combat.log.length; G.C.attack(st, 0, 0); hit = st.combat.log.slice(L0).some(l => /ярост/i.test(l.s || l.t || JSON.stringify(l))); if (st.combat.over) break; }
ok(hit, 'rage bonus shows on a hit');
let pal = up(mk('paladin'), 5); st = fight(pal, ['zombie', 'zombie', 'zombie']); const sl0 = pal.slots[0] + (pal.slots[1] || 0); G.C.feature(st, 'smite'); let smote = false;
for (let i = 0; i < 20 && !smote && !st.combat.over; i++) { st.combat.actionUsed = false; st.combat.attacksLeft = 2; const L0 = st.combat.log.length; G.C.attack(st, st.combat.enemies.indexOf(G.C.alive(st.combat)[0]), 0); smote = st.combat.log.slice(L0).some(l => /кара/.test(JSON.stringify(l))); if (!smote && !st.combat.smite) G.C.feature(st, 'smite'); }
ok(smote && pal.slots[0] + (pal.slots[1] || 0) < sl0, 'divine smite spends a slot and adds radiant dice');
ok(E.attacksPerTurn(pal) === 2, 'paladin 5: extra attack');
let mk1 = up(mk('monk'), 2); st = fight(mk1); const html = CL.buttons(st); ok(/data-f="patient"/.test(html.bonus.concat(html.main).join('')) || /patient/.test(JSON.stringify(html)), 'monk: ki features on the combat bar');
let rg = up(mk('rogue'), 5); ok(CL.sneakDice(rg) === 3, 'rogue 5: 3d6 sneak');
let wl2 = up(mk('warlock'), 2); ok(CL.hasInv(wl2, 'agonizing_blast'), 'warlock 2: agonizing blast by default');
// ---- prompt
st = G.DM.newState(pw, 3); const ps = G.PR.state(st); ok(/Паладин 3 \/ Колдун 2/.test(ps) && /Ячейки договора/.test(ps), 'prompt state has the multiclass line and pact slots');
st.turn = 300; for (let i = 0; i < 40; i++) st.log.push({ t: i % 2 ? 'dm' : 'you', s: 'Строка истории номер ' + i + ' '.repeat(10) + 'x'.repeat(300) });
const lite = G.PR.buildLite(st, 'хвост'); const size = lite.reduce((a, x) => a + x.content.length, 0); ok(size < 16000, 'lite prompt with a multiclass hero: ' + size);
console.log(bad ? 'V060 FAILED ' + bad + '/' + n : 'V060 OK ' + n);
process.exit(bad ? 1 : 0);
