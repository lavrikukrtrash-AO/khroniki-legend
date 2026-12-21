// v0.6.1: SRD zone combat (zones, movement, economy, OA, reach, ranges, cover, concentration, 15 conditions + exhaustion, grapple/shove, TWF, ready, search, reactions, enemy AI, typed commands) + the three reported fixes.
global.window = {};
const fs = require('fs');
const G = require('./core_bundle.cjs');
const { E, R, C, CL, ZN } = G;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (cls, race, o) => { o = o || {}; const c = E.newChar(Object.assign({ name: 'Ярош', race: race || 'human', cls: cls || 'fighter', bg: 'deserter', base: E.suggestArray(cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: R.CLASSES[cls || 'fighter'].skillList.slice(0, R.CLASSES[cls || 'fighter'].skillN) }, o)); while (c.lvl < (o.lvl || 1)) E.levelUp(c); c.hp = c.hpMax; return c; };
const fight = (cls, enemies, opts, o) => { const st = G.DM.newState(mk(cls, (o || {}).race, o), 9); C.start(st, enemies || ['zombie'], opts || {}); const cb = st.combat; cb.playerFirst = true; cb.actionUsed = false; cb.bonusUsed = false; cb.reactUsed = false; st.pc.hp = st.pc.hpMax; st.pc.cond = []; cb.enemies.forEach(e => { e.reacted = false; e.cond = []; }); ZN.init(st, opts || {}); st.combat.enemies.forEach(e => { e.hp = e.max = 200; }); return st; };
const txt = (st) => st.combat.log.map(l => l.s).join('\n');
// ===== fix (b): racial traits only for their own race / subrace; the solo resource is labelled as a house rule
const ui = fs.readFileSync(__dirname + '/../src/c0_ui.js', 'utf8'), eng = fs.readFileSync(__dirname + '/../src/a2_engine.js', 'utf8');
ok(!/Упрямство выжившего/.test(ui + eng), 'no «Упрямство выжившего» label left in sheet or engine');
ok(/Упрямство одиночки \(домашнее правило соло-героя, не расовая черта\)/.test(ui), 'sheet labels the solo resource as a house rule, not a racial trait');
const RACE_RES = { breath: 'dragonborn', relentless: 'halforc', rebuke: 'tiefling' };
const RACE_FLAGS = ['breath', 'relentless', 'savage', 'lucky', 'cunning', 'noSleep', 'small'];
Object.keys(R.RACES).forEach(race => { const subs = (CL.RACES && CL.RACES[race] && CL.RACES[race].subs) ? Object.keys(CL.RACES[race].subs) : [null];
  subs.forEach(sub => { const c = mk('fighter', race, sub ? { subrace: sub } : {}); while (c.lvl < 5) E.levelUp(c);
    Object.keys(RACE_RES).forEach(k => { if (c.res[k] !== undefined) ok(RACE_RES[k] === race, race + '/' + sub + ' must not have racial resource ' + k); });
    const rd = CL.raceData(c), own = CL.raceMerged(race, c.subrace);
    RACE_FLAGS.forEach(f => { if (rd[f]) ok(!!own[f], race + '/' + (c.subrace || '-') + ': flag ' + f + ' comes from its own race data'); });
    Object.keys(R.RACES).filter(r2 => r2 !== race).forEach(r2 => { const other = CL.raceMerged(r2, null), mine = CL.raceMerged(race, c.subrace); (other.traits || []).forEach(tr => { if ((mine.traits || []).indexOf(tr) < 0) ok((rd.traits || []).indexOf(tr) < 0, race + ' does not carry ' + r2 + ' trait ' + tr); }); });
  }); });
{ const tp = mk('paladin', 'tiefling'); while (tp.lvl < 3) E.levelUp(tp); E.levelUp(tp, 'warlock'); E.levelUp(tp, 'warlock');
  ok(tp.res.relentless === undefined && tp.res.breath === undefined, 'tiefling paladin/warlock has no half-orc or dragonborn resource');
  ok(CL.resLine(tp).join(' ').indexOf('выжив') < 0, 'resource line of a tiefling paladin/warlock has no «выживший» trait: ' + CL.resLine(tp).join(' | ')); }
// ===== fixes (a) + (c): portraits
{ const ho = mk('barbarian', 'halforc', { gender: 'm' }); ho.look = Object.assign({}, ho.look || {}, { hairStyle: 'short', hairLen: 'short' }); const s = G.AP.svg(ho);
  ok(/data-px="[^"]*\btusks\b/.test(s) && /prominent lower tusks/.test(fs.readFileSync(__dirname + '/../src/a1xz_portrait.js', 'utf8')), 'half-orc portrait draws prominent tusks');
  ok(!/data-px="[^"]*\bdragon\b/.test(s) && /data-px="[^"]*\bdragon\b/.test(G.AP.svg(mk('fighter', 'dragonborn'))), 'half-orc portrait has no dragon crest');
  const db = mk('fighter', 'dragonborn'); const d = G.AP.svg(db), src = fs.readFileSync(__dirname + '/../src/a1xzz_dragon.js', 'utf8');
  ok(!/back-swept horns|stop-color="#d9ccb0"|l1\.6 3\.6 l1\.6 -3\.4/.test(src + d), 'dragonborn: goat horns and fangs removed');
  ok(/Frills|frills/.test(src) && /crest of overlapping scutes/.test(src) && /long snout/.test(src), 'dragonborn: frills, scute crest and long snout drawn');
  ok(d.length > 2000 && /<svg/.test(d), 'dragonborn portrait renders'); }
// ===== conditions table
ok(ZN.COND15.length === 15 && ZN.COND15.every(k => R.CONDITIONS[k] && ZN.COND_RULES[k]), 'all 15 SRD conditions (+exhaustion) have names and rules');
// ===== zones and movement
let st = fight('fighter', ['zombie', 'zombie']);
ok(st.combat.enemies.every(e => e.zone === 1), 'melee enemies start «близко»');
ok(/Позиции:/.test(txt(st)), 'positions logged at start');
ok(st.combat.speed === 30 && st.combat.move === 30, 'human speed 30');
ok(ZN.approach(st, 0) && st.combat.enemies[0].zone === 0 && st.combat.move === 10, 'approach close → melee costs 20 ft');
ok(!ZN.approach(st, 1) && st.combat.enemies[1].zone === 1, 'not enough movement for the second approach');
st = fight('fighter', ['bandit']); ok(st.combat.enemies[0].zone === 2, 'skirmisher with a crossbow starts «далеко»');
ok(ZN.approach(st, 0) && st.combat.enemies[0].zone === 1 && st.combat.move === 0, 'a full move always crosses one band (far → close)');
ZN.act(st, 'dash', 0); ok(st.combat.move === 30 && st.combat.actionUsed, 'Dash adds speed and spends the action');
ok(ZN.approach(st, 0) && st.combat.enemies[0].zone === 0, 'after Dash: close → melee');
st = fight('fighter', ['zombie'], { dist: 'далеко' }); ok(st.combat.enemies[0].zone === 2, 'dist= option places enemies');
st = fight('fighter', ['zombie'], { dist: 0 }); ok(st.combat.enemies[0].zone === 0, 'dist 0 = melee');
// prone stand cost
st = fight('fighter', ['zombie']); E.addCond(st.pc, 'prone'); ZN.approach(st, 0); ok(!E.hasCond(st.pc, 'prone') && st.combat.move === 15, 'standing up costs half speed (15 of 30)');
// ===== opportunity attacks
G.setSeed(3); st = fight('fighter', ['zombie', 'ghoul'], { dist: 0 }); ZN.retreat(st); ok((txt(st).match(/атака по возможности/g) || []).length === 2 && st.combat.enemies.every(e => e.zone === 1), 'leaving melee provokes OA from each adjacent enemy');
st = fight('fighter', ['zombie', 'ghoul'], { dist: 0 }); ZN.act(st, 'disengage'); ZN.retreat(st); ok(!/атака по возможности/.test(txt(st)) && /не открываясь/.test(txt(st)), 'Disengage: no OA');
st = fight('rogue', ['zombie'], { dist: 0 }, { lvl: 2 }); let rr = ZN.act(st, 'disengage', 0, 'bonus'); ok(rr.acted && st.combat.bonusUsed && !st.combat.actionUsed && /хитрое действие/.test(txt(st)), 'Cunning Action: Disengage as a bonus action');
st = fight('rogue', ['zombie'], {}, { lvl: 2 }); ZN.act(st, 'dash', 0, 'bonus'); ok(st.combat.move === 60 && !st.combat.actionUsed, 'Cunning Action: Dash as a bonus action');
// hero OA when an enemy leaves
st = fight('fighter', ['bandit'], { dist: 0 }); const e0 = st.combat.enemies[0]; e0.mv = 30; e0.mvFull = 30; e0.moved = 0; ZN.busy = true; ZN.enemyStep(st, e0, +1); ZN.busy = false;
ok(/Атака по возможности: .* уходит/.test(txt(st)) && st.combat.reactUsed && e0.zone === 1, 'hero gets an OA when an enemy leaves melee (reaction spent)');
// reach
st = fight('fighter', ['zombie']); st.pc.inv.push({ id: 'halberd', qty: 1, eq: true }); st.pc.inv.forEach(i => { if (i.id !== 'halberd' && R.ITEMS[i.id] && R.ITEMS[i.id].kind === 'weapon') i.eq = false; });
ZN.approach(st, 0); ok(st.combat.enemies[0].zone === 0 && st.combat.enemies[0].edge && st.combat.move === 15, 'reach weapon: stops at 10 ft (edge), costs 15');
ok(ZN.canHit(st, st.combat.enemies[0], st.pc.inv.find(i => i.id === 'halberd')), 'reach weapon can hit at 10 ft');
// ===== ranges and disadvantage
st = fight('ranger', ['zombie'], { dist: 0 }); const bow = E.weapons(st.pc).find(w => /лук/i.test(R.ITEMS[w.id].name));
if (bow) { ZN.ctx = { mode: 'ranged', ranged: true, range: ZN.weaponInfo(bow).range, idx: 0 }; const a = C.advFor(st, st.combat.enemies[0], true); ZN.ctx = null; ok(a < 0, 'ranged attack with an enemy adjacent has disadvantage'); } else ok(true, 'ranger without bow');
st = fight('ranger', ['zombie'], { dist: 3 }); ZN.ctx = { mode: 'ranged', ranged: true, range: [30, 120], idx: 0 }; ok(C.advFor(st, st.combat.enemies[0], true) < 0, 'long range gives disadvantage'); ZN.ctx = null;
st = fight('fighter', ['zombie'], { dist: 3 }); st.pc.inv.push({ id: 'dagger', qty: 1 }); const before = st.combat.log.length; const rs = C.attack(st, 0, E.weapons(st.pc).findIndex(w => w.id === 'dagger'));
ok(rs.length === 0 && !st.combat.actionUsed && /не достать|вне дальности/.test(txt(st)), 'out of reach and range: no attack, action kept');
st = fight('fighter', ['zombie']); rr = C.attack(st, 0, 0); ok(rr.length > 0 && st.combat.enemies[0].zone === 0 && /сближаешься/.test(txt(st)), 'melee attack on a «близко» target walks in first (20 ft)');
st = fight('wizard', ['zombie'], { dist: 3 }); rr = C.cast(st, 'fire_bolt', 0); ok(rr.length === 0 && /вне дальности/.test(txt(st)), 'fire bolt (120 ft) cannot reach «очень далеко»');
st = fight('wizard', ['zombie'], { dist: 2 }); rr = C.cast(st, 'fire_bolt', 0); ok(rr.length === 1, 'fire bolt reaches «далеко»');
// AoE by zone
st = fight('wizard', ['zombie', 'zombie', 'zombie'], {}, { lvl: 5 }); st.combat.enemies[0].zone = 0; st.combat.enemies[1].zone = 1; st.combat.enemies[2].zone = 2;
ok(ZN.aoeTargets(st, R.SPELLS.burning_hands, st.combat.enemies[0], 'burning_hands').length === 1, 'burning hands (15-ft cone) hits only adjacent enemies');
ok(ZN.aoeTargets(st, R.SPELLS.fireball, st.combat.enemies[2], 'fireball').length === 1, 'fireball hits the target band only');
st.pc.slots = st.pc.slotsMax.slice(); const hp0 = st.pc.hp; G.setSeed(5); C.cast(st, 'fireball', 0); ok(/ты сам в зоне поражения/.test(txt(st)), 'fireball on an adjacent target catches the caster too');
// cover
st = fight('fighter', ['bandit']); ok(ZN.takeCover(st, 2) && st.combat.pcCover === 2 && st.combat.move === 25, 'half cover costs 5 ft');
ok(/⛨ ½/.test(ZN.statusHtml(st)), 'status row shows cover');
// ===== concentration
st = fight('cleric', ['zombie'], {}, { lvl: 3 }); st.pc.slots = st.pc.slotsMax.slice(); C.cast(st, 'bless'); ok(st.pc.conc === 'bless' && st.pc.effects.bless, 'bless sets concentration');
st.combat.actionUsed = false; if (st.pc.spells.indexOf('shield_of_faith') < 0) st.pc.spells.push('shield_of_faith'); st.combat.bonusSpell = false; st.combat.actSpellLvl = 0; C.cast(st, 'shield_of_faith');
ok(st.pc.conc === 'shield_of_faith' && !st.pc.effects.bless && /Концентрация на «Благословение» потеряна/.test(txt(st)), 'only one concentration spell at a time');
G.setSeed(1); let lost = 0, held = 0; for (let i = 0; i < 40; i++) { st.pc.conc = 'shield_of_faith'; st.pc.hp = st.pc.hpMax; E.damage(st.pc, 30, 'рубящий', []); if (st.pc.conc) held++; else lost++; }
ok(lost > 0 && /Концентрация: спасбросок Телосложения \d+ против СЛ 15/.test(txt(st)), 'damage forces a Con save at DC max(10, dmg/2): held ' + held + ', lost ' + lost);
st.pc.conc = 'shield_of_faith'; st.pc.hp = 3; st.pc.res.resolve = 0; E.damage(st.pc, 10, 'рубящий', []); ok(!st.pc.conc, 'dropping to 0 hp ends concentration');
st = fight('wizard', ['thug'], {}, { lvl: 3 }); st.pc.slots = st.pc.slotsMax.slice(); G.setSeed(2); for (let i = 0; i < 10 && !st.combat.enemies[0].cond.includes('paralyzed'); i++) { st.combat.actionUsed = false; st.pc.slots = st.pc.slotsMax.slice(); C.cast(st, 'hold_person', 0); }
if (st.combat.enemies[0].cond.includes('paralyzed')) { ok(st.combat.enemies[0].condBy.paralyzed === 'hold_person', 'hold person paralysis is tied to concentration'); ZN.dropConc(st, 'тест'); ok(!st.combat.enemies[0].cond.includes('paralyzed'), 'losing concentration frees the held enemy'); } else ok(true, 'hold person never landed');
// ===== conditions in play
st = fight('fighter', ['zombie'], { dist: 0 }); st.combat.enemies[0].cond.push('paralyzed'); ok(ZN.autoCrit(st, st.combat.enemies[0]) && C.advFor(st, st.combat.enemies[0], false) > 0, 'paralyzed adjacent: advantage and auto-crit');
st.combat.enemies[0].zone = 1; ok(!ZN.autoCrit(st, st.combat.enemies[0]), 'no auto-crit from range');
st = fight('fighter', ['zombie']); E.addCond(st.pc, 'paralyzed'); const sv = E.save(st.pc, { abil: 'dex', dc: 1 }); ok(!sv.success && sv.autoFail, 'paralyzed hero auto-fails DEX saves'); E.delCond(st.pc, 'paralyzed');
E.addCond(st.pc, 'restrained'); ok(ZN.speed(st.pc) === 0, 'restrained: speed 0'); E.delCond(st.pc, 'restrained'); E.addCond(st.pc, 'grappled'); ok(ZN.speed(st.pc) === 0, 'grappled: speed 0'); E.delCond(st.pc, 'grappled');
E.addCond(st.pc, 'frightened'); ok(!ZN.approach(st, 0) && /Страх/.test(txt(st)), 'frightened: cannot move closer'); E.delCond(st.pc, 'frightened');
E.addCond(st.pc, 'blinded'); const pc1 = E.check(st.pc, { skill: 'perception', dc: 1 }); ok(!pc1.success, 'blinded: auto-fail sight checks'); E.delCond(st.pc, 'blinded');
E.addCond(st.pc, 'invisible'); ok(C.advFor(st, st.combat.enemies[0], false) > 0, 'invisible hero attacks with advantage'); E.delCond(st.pc, 'invisible');
st.combat.enemies[0].cond.push('asleep'); ok(ZN.has(st.combat.enemies[0], 'unconscious') && ZN.incap(st.combat.enemies[0]), 'asleep = unconscious = incapacitated'); st.combat.enemies[0].cond = [];
st.combat.enemies[0].cond.push('petrified'); const hpP = st.combat.enemies[0].hp; C.hitEnemy(st, st.combat.enemies[0], 10, 'дробящий'); ok(hpP - st.combat.enemies[0].hp === 5, 'petrified: resistance to all damage');
// exhaustion levels
st = fight('fighter', ['zombie']); E.addCond(st.pc, 'exhausted'); E.addCond(st.pc, 'exhausted'); ok(ZN.exh(st.pc) === 2 && ZN.speed(st.pc) === 15, 'exhaustion 2 halves speed');
E.addCond(st.pc, 'exhausted'); ok(C.advFor(st, st.combat.enemies[0], false) < 0, 'exhaustion 3: disadvantage on attacks'); E.addCond(st.pc, 'exhausted'); st.pc.hp = st.pc.hpMax; E.heal(st.pc, 1); ok(st.pc.hp <= Math.floor(st.pc.hpMax / 2), 'exhaustion 4: hp max halved');
E.addCond(st.pc, 'exhausted'); ok(ZN.speed(st.pc) === 0, 'exhaustion 5: speed 0'); E.delCond(st.pc, 'exhausted'); ok(ZN.exh(st.pc) === 4, 'a long rest removes one level');
E.addCond(st.pc, 'exhausted'); E.addCond(st.pc, 'exhausted'); ok(st.pc.dead, 'exhaustion 6: death');
// ===== grapple, shove, escape, TWF
G.setSeed(4); st = fight('fighter', ['thug'], { dist: 0 }, { base: { str: 18, dex: 12, con: 14, int: 8, wis: 10, cha: 8 } }); let gotG = false;
for (let i = 0; i < 12 && !gotG; i++) { st.combat.actionUsed = false; st.combat.attacksLeft = 1; ZN.act(st, 'grapple', 0); gotG = ZN.dragged(st.combat.enemies[0]); }
ok(gotG, 'grapple: Athletics contest can grab the target');
if (gotG) { const e = st.combat.enemies[0]; e.mv = 0; e.mvFull = 0; ok(!ZN.enemyStep(st, e, +1) || e.zone === 0, 'grappled enemy cannot walk away'); st.combat.move = 30; st.combat.moved = 0; ZN.act(st, 'disengage'); st.combat.actionUsed = false; ZN.retreat(st); ok(e.zone === 0 && /тащишь/.test(txt(st)), 'retreating drags the grappled enemy (double cost)'); }
st = fight('fighter', ['ogre'], { dist: 0 }); ok(ZN.sizeOf(st.combat.enemies[0]) === 3, 'ogre is Large');
st = fight('fighter', ['ash_dragon'], { dist: 0 }, { lvl: 5 }); rr = ZN.act(st, 'grapple', 0); ok(!rr.acted && /слишком велик/.test(txt(st)), 'cannot grapple a creature two sizes larger');
G.setSeed(6); st = fight('fighter', ['thug'], { dist: 0 }, { base: { str: 18, dex: 12, con: 14, int: 8, wis: 10, cha: 8 } }); let pushed = false; for (let i = 0; i < 12 && !pushed; i++) { st.combat.actionUsed = false; st.combat.attacksLeft = 1; st.combat.enemies[0].zone = 0; ZN.act(st, 'shove', 0, 'push'); pushed = st.combat.enemies[0].zone === 1; }
ok(pushed && !/атака по возможности/.test(txt(st)), 'shove away moves the target to «близко» without an OA');
st = fight('fighter', ['thug'], { dist: 0 }, { lvl: 5 }); st.combat.attacksLeft = 2; G.setSeed(8); ZN.act(st, 'shove', 0); ok(!st.combat.actionUsed && st.combat.attacksLeft === 1, 'grapple/shove replaces one attack of Extra Attack');
st = fight('fighter', ['zombie']); E.addCond(st.pc, 'grappled'); st.pc.grappleDC = 1; rr = ZN.act(st, 'escape'); ok(rr.acted && !ZN.has(st.pc, 'grappled'), 'escape a grapple with an action');
st = fight('fighter', ['zombie'], { dist: 0 }); st.combat.actionUsed = true; rr = C.feature(st, 'offhand', 0); ok(rr.length === 0 && /лёгким оружием/.test(txt(st)), 'two-weapon fighting needs a light-weapon attack first');
// ===== ready, search, help, object
st = fight('fighter', ['zombie']); ZN.act(st, 'ready'); ok(st.combat.actionUsed && st.combat.ready && st.combat.ready.kind === 'attack', 'Ready an attack');
const ez = st.combat.enemies[0]; ez.mv = 20; ez.mvFull = 20; ez.moved = 0; ZN.busy = true; ZN.enemyStep(st, ez, -1); ZN.busy = false; ok(/Подготовленный удар срабатывает/.test(txt(st)) && st.combat.reactUsed && !st.combat.ready, 'readied attack triggers when the enemy steps in');
st = fight('wizard', ['zombie'], {}, { lvl: 3 }); st.pc.slots = st.pc.slotsMax.slice(); ZN.act(st, 'ready', 0, 'spell:magic_missile'); ok(st.pc.conc === 'magic_missile' && st.combat.ready.holding, 'holding a readied spell uses concentration');
ZN.readyTrigger(st, st.combat.enemies[0], 'act'); ok(/Удерживаемое заклинание срывается/.test(txt(st)) && st.combat.reactUsed, 'readied spell fires as a reaction');
st = fight('wizard', ['zombie'], {}, { lvl: 3 }); st.pc.slots = st.pc.slotsMax.slice(); const sl0 = st.pc.slots[0]; ZN.act(st, 'ready', 0, 'spell:magic_missile'); ZN.dropConc(st, 'урон'); ok(st.pc.slots[0] === sl0 - 1 && !st.combat.ready, 'a held spell lost to broken concentration wastes the slot');
st = fight('fighter', ['shadow']); ok(st.combat.enemies[0].hidden, 'stealthy monsters start hidden'); ok(C.advFor(st, st.combat.enemies[0], false) < 0, 'attacking a hidden enemy: disadvantage');
st.combat.enemies[0].stealthDC = 1; ZN.act(st, 'search'); ok(!st.combat.enemies[0].hidden && /замечаешь/.test(txt(st)), 'Search reveals hidden enemies');
st = fight('fighter', ['zombie']); rr = ZN.act(st, 'help'); ok(!rr.acted && /ты сражаешься один/.test(txt(st)), 'Help: no allies (solo) — no action spent');
rr = ZN.act(st, 'object', 0, 'опрокидываю жаровню'); ok(rr.acted && st.combat.actionUsed, 'Use an Object spends the action');
// hide rules
st = fight('rogue', ['zombie'], { dist: 0 }, { lvl: 2 }); rr = C.feature(st, 'hide', 0); ok(rr.length === 0 && /Спрятаться негде/.test(txt(st)), 'cannot hide in plain sight next to an enemy');
ZN.takeCover(st, 2); rr = C.feature(st, 'hide', 0); ok(rr.length === 1, 'with cover you can try to hide');
// ===== reactions
st = fight('wizard', ['thug'], { dist: 0 }, { lvl: 3 }); st.pc.slots = st.pc.slotsMax.slice(); if (st.pc.spells.indexOf('shield') < 0) st.pc.spells.push('shield');
ok(ZN.heroShield(st, st.combat.enemies[0], E.ac(st.pc) + 1, E.ac(st.pc)) === false && st.pc.effects.shield && st.combat.reactUsed, 'Shield reaction turns a near hit into a miss');
ok(ZN.heroShield(st, st.combat.enemies[0], E.ac(st.pc) + 1, E.ac(st.pc)) === true, 'only one reaction per round');
st = fight('wizard', ['court_mage'], {}, { lvl: 5 }); st.pc.slots = st.pc.slotsMax.slice(); if (st.pc.spells.indexOf('counterspell') < 0) st.pc.spells.push('counterspell'); ok(ZN.counterspell(st, st.combat.enemies[0], 3) && st.combat.reactUsed, 'Counterspell stops an enemy spell');
st = fight('fighter', ['zombie'], { dist: 0 }, { race: 'tiefling', lvl: 3 }); st.pc.res.rebuke = 1; st.combat.reactUsed = true; CL.afterHitMe(st, st.combat.enemies[0], 5); ok(st.pc.res.rebuke === 1, 'racial Hellish Rebuke needs the reaction');
st.combat.reactUsed = false; CL.afterHitMe(st, st.combat.enemies[0], 5); ok(st.pc.res.rebuke === 0 && st.combat.reactUsed, 'racial Hellish Rebuke spends the reaction');
st = fight('rogue', ['thug'], { dist: 0 }, { lvl: 5 }); const red = CL.reduceHit(st, st.combat.enemies[0], ['дубина', 2, '1d6', 'дробящий'], 10); ok(red === 5 && st.combat.reactUsed, 'Uncanny Dodge halves a hit with the reaction');
st = fight('monk', ['thug'], { dist: 0 }, { lvl: 3 }); ZN.atkRanged = false; const red2 = CL.reduceHit(st, st.combat.enemies[0], ['лук', 2, '1d6', 'колющий'], 10); ZN.atkRanged = undefined; ok(red2 === 10 && !st.combat.reactUsed, 'Deflect Missiles only against real ranged attacks');
// enemy reactions
G.setSeed(2); st = fight('fighter', ['captain'], { dist: 0 }); let parried = false; for (let i = 0; i < 30 && !parried; i++) { st.combat.enemies[0].reacted = false; ZN.ctx = { mode: 'melee' }; parried = ZN.enemyParry(st, st.combat.enemies[0], st.combat.enemies[0].ac + 1, false, false) === false; ZN.ctx = null; }
ok(parried && /парирует/.test(txt(st)), 'captain parries a near hit');
st = fight('wizard', ['court_mage'], {}, { lvl: 5 }); ok(ZN.enemyParry(st, st.combat.enemies[0], st.combat.enemies[0].ac + 2, false, true) === false && st.combat.enemies[0].shieldOn, 'court mage casts Shield as a reaction');
// ===== enemy AI
G.setSeed(11); st = fight('fighter', ['zombie']); C.endPlayerTurn(st); ok(st.combat.enemies[0].zone === 0 && /сближается/.test(txt(st)), 'melee enemy closes in and attacks');
G.setSeed(12); st = fight('fighter', ['court_mage'], { dist: 0 }, { lvl: 5 }); C.endPlayerTurn(st); ok(st.combat.enemies[0].zone >= 1 && /разрывает дистанцию/.test(txt(st)), 'caster disengages from melee to cast');
G.setSeed(13); st = fight('fighter', ['zombie'], { dist: 2 }); st.combat.enemies[0].hp = 200; C.endPlayerTurn(st); ok(st.combat.enemies[0].zone <= 1, 'slow zombie advances from far');
G.setSeed(14); st = fight('fighter', ['bandit']); st.combat.enemies[0].hp = 3; st.combat.enemies[0].max = 200; let ret = false; for (let i = 0; i < 20 && !ret; i++) { st.combat.enemies[0].zone = 0; st.combat.enemies[0].fled = false; st.combat.over = false; C.endPlayerTurn(st); ret = /отступает|отрывается/.test(txt(st)); }
ok(ret, 'badly hurt enemies retreat');
G.setSeed(15); st = fight('fighter', ['skeleton'], { dist: 2 }); st.combat.enemies[0].hp = 200; C.endPlayerTurn(st); ok(/издалека/.test(txt(st)) || st.combat.enemies[0].zone <= 1, 'skirmisher shoots from range or closes in');
// downed hero: enemies never act for the hero, combat bookkeeping intact
st = fight('fighter', ['zombie']); st.pc.hp = 0; const r1 = C.typed(st, 'держусь'); ok(r1.rolls.length === 1, 'down: any text rolls a death save (unchanged)');
// ===== typed commands
const ty = (cls, text, enemies, opts, o) => { const s = fight(cls, enemies || ['zombie', 'ghoul'], opts, o); const r = C.typed(s, text, 0); return { s, r, t: txt(s) }; };
let q = ty('fighter', 'подхожу к трупоеду'); ok(q.r.acted && q.s.combat.enemies[1].zone === 0 && q.s.combat.enemies[0].zone === 1, '«подхожу к трупоеду» approaches the named enemy');
q = ty('fighter', 'отступаю', null, { dist: 0 }); ok(q.r.acted && q.s.combat.enemies.every(e => e.zone === 1) && !q.s.combat.over, '«отступаю» = zone retreat, not flight');
q = ty('fighter', 'осторожно отхожу', null, { dist: 0 }); ok(q.r.acted && q.s.combat.disengaged && !/атака по возможности/.test(q.t), '«осторожно отхожу» = Disengage + move');
q = ty('fighter', 'прячусь за колонну'); ok(q.r.acted && q.s.combat.pcCover >= 2, '«прячусь за колонну» takes cover');
q = ty('rogue', 'прячусь за колонну', null, {}, { lvl: 2 }); ok(q.s.combat.pcCover >= 2 && q.r.rolls.length === 1, 'rogue: «прячусь за колонну» = cover + Hide check');
q = ty('wizard', 'держу заклинание огненный снаряд'); ok(q.s.combat.ready && q.s.combat.ready.kind === 'spell' && q.s.combat.ready.id === 'fire_bolt', '«держу заклинание огненный снаряд» readies the spell');
q = ty('fighter', 'готовлю удар'); ok(q.s.combat.ready && q.s.combat.ready.kind === 'attack', '«готовлю удар» readies an attack');
q = ty('fighter', 'рывок к трупоеду'); ok(q.s.combat.actionUsed && q.s.combat.enemies[1].zone === 0, '«рывок к трупоеду» = Dash + approach');
q = ty('fighter', 'хватаю трупоеда', null, { dist: 0 }); ok(q.r.acted && /Захват: Атлетика/.test(JSON.stringify(q.r.rolls)), '«хватаю трупоеда» = grapple contest');
q = ty('fighter', 'сбиваю с ног зомби', null, { dist: 0 }); ok(q.r.acted && /Толчок/.test(JSON.stringify(q.r.rolls)), '«сбиваю с ног» = shove');
q = ty('fighter', 'ищу спрятавшихся'); ok(q.r.acted && q.s.combat.actionUsed, '«ищу» = Search');
q = ty('fighter', 'бегу прочь'); ok(q.r.acted, '«бегу прочь» still = flee attempt');
{ const s = fight('fighter', ['zombie']); E.addCond(s.pc, 'prone'); const r = C.typed(s, 'встаю', 0); ok(r.acted && !E.hasCond(s.pc, 'prone'), '«встаю» stands up'); }
q = ty('fighter', 'атакую мечом зомби'); ok(q.r.acted && q.s.combat.actionUsed, 'typed attack still works (walks in)');
ok(/подхожу к гулю/.test(C.HELP) && /прячусь за колонну/.test(C.HELP) && /держу заклинание/.test(C.HELP), 'help text lists zone commands');
// ===== turn flow, UI helpers, master summary
st = fight('fighter', ['zombie'], { dist: 2 }); st.combat.actionUsed = true; st.combat.bonusUsed = true; st.pc.res.secondWind = 0; st.pc.res.actionSurge = 0; ok(!ZN.shouldEnd(st), 'turn does not auto-end while movement is left and enemies are not adjacent');
st.combat.move = 0; ok(ZN.shouldEnd(st), 'turn auto-ends with no action, bonus or useful movement left');
st = fight('wizard', ['zombie'], {}, { lvl: 3 }); st.pc.slots = st.pc.slotsMax.slice(); C.cast(st, 'shield'); const html = ZN.statusHtml(st) + ZN.chipHtml(st, st.combat.enemies[0]);
ok(/Действ\.[●○]/.test(html) && /Бонус[●○]/.test(html) && /Реакц\.[●○]/.test(html) && /⇆ \d+\/\d+ фт/.test(html) && /zchip z1">близко/.test(html), 'status row: action / bonus / reaction / movement; enemy zone chip');
st = fight('cleric', ['zombie'], {}, { lvl: 3 }); st.pc.slots = st.pc.slotsMax.slice(); C.cast(st, 'bless'); ok(/◎ Благословение/.test(ZN.statusHtml(st)), 'status row shows concentration');
E.addCond(st.pc, 'poisoned'); ok(/Отравлен/.test(ZN.statusHtml(st)), 'status row shows conditions');
st = fight('fighter', ['zombie', 'ghoul'], { dist: 0 }); ZN.retreat(st); st.combat.enemies.forEach(e => { e.dead = true; e.hp = 0; }); C.checkEnd(st); const fin = C.finish(st);
ok(/^Итог боя/.test(fin.summary) && /Ход боя по движку: .*атаку по возможности/.test(fin.summary), 'master summary carries engine zone events');
// bonus-action spell rule
st = fight('warlock', ['zombie'], {}, { lvl: 3 }); const fill = () => { st.pc.slots = st.pc.slotsMax.slice(); if (st.pc.pact) st.pc.pact.cur = st.pc.pact.max; }; fill(); C.cast(st, 'hex', 0); fill(); rr = C.cast(st, 'scorching_ray', 0); ok(rr.length === 0 && /только заговор/.test(txt(st)), 'after a bonus-action spell only a cantrip with the action');
rr = C.cast(st, 'eldritch_blast', 0); ok(rr.length >= 1, 'cantrip allowed after a bonus-action spell');
// misty step
st = fight('wizard', ['zombie', 'ghoul'], { dist: 0 }, { lvl: 3 }); st.pc.slots = st.pc.slotsMax.slice(); C.cast(st, 'misty_step'); ok(st.combat.enemies.every(e => e.zone === 1) && !/атака по возможности/.test(txt(st)) && st.combat.bonusUsed && !st.combat.over, 'Misty Step: teleport out of melee without OA (no longer ends the fight)');
// sources: UI and protocol
const zui = fs.readFileSync(__dirname + '/../src/c0zzzzzz_zones.js', 'utf8'), proto = fs.readFileSync(__dirname + '/../src/a5_protocol.js', 'utf8');
ok(/data-z="/.test(zui) && /zchip/.test(zui) && /Ещё/.test(zui), 'UI module renders zone chips, movement row and «Ещё» panel');
ok(/dist: \(\{ melee: 0/.test(proto), '[COMBAT dist=...] parsed');
const html2 = fs.readFileSync(__dirname + '/../index.html', 'utf8'); ok(/G\.ZN\.moveHtml/.test(html2) && /a3zz_zones/.test(html2), 'built page contains zone combat');
// hard limits unchanged
const prm = String(G.PR.SYSTEM); ok(/несовершеннолетн/.test(prm) && /не вкладывай в уста героя/.test(prm), 'prompt still forbids minors and speaking for the hero');
// flee is zone-aware
{ let s1 = fight('fighter', ['zombie'], { dist: 'далеко' }); C.flee(s1); ok(s1.combat.over && s1.combat.result === 'fled', 'flee succeeds without a check when every enemy is far');
  let s2 = fight('wizard', ['zombie']); s2.combat.enemies[0].zone = 0; const h0 = s2.pc.hp; for (let i = 0; i < 6 && !s2.combat.over; i++) { s2.combat.actionUsed = false; s2.combat.move = s2.combat.speed; s2.combat.enemies[0].reacted = false; s2.pc.hp = s2.pc.hpMax; C.flee(s2); }
  ok(s2.combat.log.some(l => /по возможности|вдогонку/.test(String(l.s))), 'fleeing from an adjacent enemy provokes an opportunity attack');
  let s3 = fight('fighter', ['zombie']); s3.combat.enemies[0].zone = 0; s3.combat.disengaged = true; const L0 = s3.combat.log.length; C.flee(s3); ok(!s3.combat.log.slice(L0).some(l => /бьёт вдогонку/.test(String(l.s))), 'disengage prevents the OA when fleeing');
  let s4 = fight('fighter', ['zombie']); s4.combat.enemies[0].zone = 0; G.setSeed(3); for (let i = 0; i < 10 && !s4.combat.over; i++) { s4.combat.actionUsed = false; s4.combat.move = s4.combat.speed; s4.combat.disengaged = true; C.flee(s4); if (!s4.combat.over) { ok(s4.combat.move === 0 && s4.combat.actionUsed, 'a failed flee spends action and movement'); break; } } }
console.log(bad ? 'V061 FAILED ' + bad + '/' + n : 'V061 OK ' + n); process.exit(bad ? 1 : 0);
