// a3zz_zones: v0.6.1 SRD text combat with distance zones (вплотную / близко / далеко / очень далеко).
// Engine-owned: movement and its costs, action / bonus action / reaction economy, opportunity attacks, reach, ranges and cover,
// concentration, the 15 SRD conditions with exhaustion levels, grapple and shove, readied actions, class reactions and zone-aware enemy AI.
(function () {
var R = G.R, E = G.E, C = G.C, CL = G.CL, ZN = G.ZN = {};
var log = function (cb, t, s, r) { C.log(cb, t, s, r); };
var esc = function (s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); };
var alive = function (cb) { return C.alive(cb); };
ZN.NAMES = ['вплотную', 'близко', 'далеко', 'очень далеко'];
ZN.SHORT = ['5 фт', '≈30 фт', '≈60 фт', '150+ фт'];
ZN.FT = [5, 30, 60, 150];
ZN.COST = [20, 40, 80]; // feet to cross between band i+1 and band i (a full move always crosses one band)
// ---- the 15 SRD conditions (+ exhaustion levels) ----
ZN.COND15 = ['blinded', 'charmed', 'deafened', 'frightened', 'grappled', 'incapacitated', 'invisible', 'paralyzed', 'petrified', 'poisoned', 'prone', 'restrained', 'stunned', 'unconscious', 'exhausted'];
var CN = { blinded: 'Ослеплён', charmed: 'Очарован', deafened: 'Оглох', frightened: 'Испуган', grappled: 'Схвачен', incapacitated: 'Недееспособен', invisible: 'Невидим', paralyzed: 'Парализован', petrified: 'Окаменел', poisoned: 'Отравлен', prone: 'Сбит с ног', restrained: 'Опутан', stunned: 'Ошеломлён', unconscious: 'Без сознания', exhausted: 'Истощение', incap: 'Недееспособен', asleep: 'Спит', outlined: 'Подсвечен', bane: 'Порча', slowed: 'Замедлен', fear: 'Испуган' };
Object.keys(CN).forEach(function (k) { if (!R.CONDITIONS[k]) R.CONDITIONS[k] = CN[k]; });
ZN.COND_RULES = {
  blinded: 'автопровал проверок зрения; атаки по нему с преимуществом, его атаки с помехой',
  charmed: 'не может атаковать очаровавшего',
  deafened: 'автопровал проверок слуха',
  frightened: 'помеха на атаки и проверки, нельзя приближаться к источнику страха',
  grappled: 'скорость 0',
  incapacitated: 'нет действий и реакций',
  invisible: 'его атаки с преимуществом, атаки по нему с помехой',
  paralyzed: 'недееспособен, автопровал Сил/Лов, атаки по нему с преимуществом, вплотную — крит',
  petrified: 'недееспособен, сопротивление всему урону, автопровал Сил/Лов, атаки по нему с преимуществом',
  poisoned: 'помеха на атаки и проверки',
  prone: 'вплотную атаки по нему с преимуществом, издалека — с помехой; встать стоит половину скорости',
  restrained: 'скорость 0, его атаки и спасброски Лов с помехой, атаки по нему с преимуществом',
  stunned: 'недееспособен, автопровал Сил/Лов, атаки по нему с преимуществом',
  unconscious: 'недееспособен, лежит, автопровал Сил/Лов, атаки по нему с преимуществом, вплотную — крит',
  exhausted: '1: помеха на проверки; 2: скорость/2; 3: помеха на атаки и спасброски; 4: макс. хиты/2; 5: скорость 0; 6: смерть'
};
ZN.ALIAS = { incap: 'incapacitated', asleep: 'unconscious', fear: 'frightened' };
ZN.has = function (x, k) { var cs = (x && x.cond) || []; if (cs.indexOf(k) >= 0) return true; for (var a in ZN.ALIAS) if (ZN.ALIAS[a] === k && cs.indexOf(a) >= 0) return true; return false; };
ZN.isHero = function (x) { return x && x.hpMax !== undefined; };
ZN.incap = function (x) { if (!x) return true; if (['incapacitated', 'paralyzed', 'stunned', 'unconscious', 'petrified'].some(function (k) { return ZN.has(x, k); })) return true; return ZN.isHero(x) ? x.hp <= 0 : false; };
ZN.autoFailE = function (e, abil) { return (abil === 'str' || abil === 'dex') && ['paralyzed', 'stunned', 'unconscious', 'petrified'].some(function (k) { return ZN.has(e, k); }); };
ZN.exh = function (c) { return E.hasCond(c, 'exhausted') ? Math.max(1, c.exh || 1) : 0; };
// exhaustion as levels: each addCond('exhausted') adds a level, each delCond removes one (a long rest calls it once)
var _add = E.addCond, _del = E.delCond;
E.addCond = function (c, k) { if (k === 'exhausted') { var had = E.hasCond(c, 'exhausted'); c.exh = had ? Math.min(6, Math.max(1, c.exh || 1) + 1) : 1; if (!had) _add(c, k); if (c.exh >= 6) { c.hp = 0; c.dead = true; } return true; } return _add(c, k); };
E.delCond = function (c, k) { if (k === 'exhausted' && E.hasCond(c, 'exhausted') && (c.exh || 1) > 1) { c.exh--; return true; } if (k === 'exhausted') c.exh = 0; return _del(c, k); };
var _heal = E.heal;
E.heal = function (c, amt) { var r = _heal(c, amt); if (ZN.exh(c) >= 4 && c.hp > Math.floor(c.hpMax / 2)) { var over = c.hp - Math.floor(c.hpMax / 2); c.hp -= over; r = Math.max(0, r - over); } return r; };
// ---- monster movement / reach / ranged data ----
var T = function (sp, o) { o = o || {}; o.sp = sp; return o; };
ZN.MON = { zombie: T(20), ghoul: T(30), skeleton: T(30, { rng: ['короткий лук', 4, '1d6+2', 'колющий', 80, 320], role: 'skirm' }), cultist: T(30), fanatic: T(30, { role: 'caster' }),
  bandit: T(30, { rng: ['лёгкий арбалет', 3, '1d8+1', 'колющий', 80, 320], role: 'skirm' }), captain: T(30, { rng: ['метательный кинжал', 5, '1d4+3', 'колющий', 20, 60], react: 'parry' }), thug: T(30),
  guard: T(30, { reach: 10, rng: ['тяжёлый арбалет', 3, '1d10', 'колющий', 100, 400] }), veteran: T(30, { rng: ['тяжёлый арбалет', 3, '1d10', 'колющий', 100, 400], react: 'parry' }),
  wolf: T(40), dire_wolf: T(50, { size: 3 }), rat: T(30, { size: 0 }), rat_swarm: T(30, { swarm: true }), wight: T(30, { rng: ['длинный лук', 4, '1d8+2', 'колющий', 150, 600] }),
  shadow: T(40, { stealth: true }), ghast: T(30), flagellant: T(30, { reach: 10 }), mastiff: T(40), specter: T(50, { fly: true }), ogre: T(40, { size: 3, rng: ['метательное копьё', 6, '2d6+4', 'колющий', 30, 120] }),
  plague_knight: T(30, { react: 'parry' }), boss_silvestr: T(30), boss_vedana: T(30), royal_guard: T(30, { reach: 10, react: 'parry' }), gladiator: T(30, { rng: ['копьё (бросок)', 7, '2d6+4', 'колющий', 20, 60], react: 'parry' }),
  wraith: T(60, { fly: true }), vampire_spawn: T(30), troll: T(30, { reach: 10, size: 3 }), court_mage: T(30, { role: 'caster', ranged: [0], react: 'shield' }),
  assassin: T(30, { rng: ['лёгкий арбалет', 6, '1d8+3', 'колющий', 80, 320], stealth: true, meleeSave: true }), deva: T(30, { fly: true }), warlord: T(30, { react: 'parry' }),
  archmage: T(30, { role: 'caster', ranged: [0], react: 'shield' }), ash_dragon: T(80, { reach: 10, size: 4, fly: true }), pit_fiend: T(30, { reach: 10, size: 3, fly: true }), ash_lich: T(30, { role: 'caster', react: 'shield' }), avatar: T(60, { reach: 10, size: 3 }) };
ZN.mon = function (e) { return ZN.MON[e.key] || T(30); };
if (R.MONSTERS.ogre && R.MONSTERS.ogre.atk[0] && !R.MONSTERS.ogre.atk[0][4]) R.MONSTERS.ogre.atk[0][4] = 'grapple:13';
ZN.sizeOf = function (e) { var z = ZN.mon(e).size; return z === undefined ? 2 : z; };
ZN.heroSize = function (c) { var rd = CL.raceData ? CL.raceData(c) : {}; return rd && rd.small ? 1 : 2; };
ZN.athl = function (e) { var m = R.MONSTERS[e.key], a = (m.atk && m.atk[0] && m.atk[0][1]) || 2; return Math.max(a - 1, C.enemyMod(e, 'dex')); };
// ---- weapons and spells: reach and range ----
ZN.WR = { shortbow: [80, 320], longbow: [150, 600], light_crossbow: [80, 320], heavy_crossbow: [100, 400], hand_crossbow: [30, 120], sling: [30, 120], dart: [20, 60], javelin: [30, 120], spear: [20, 60], trident: [20, 60] };
ZN.weaponInfo = function (w) { var d = R.ITEMS[(w || {}).id] || { props: [] }, p = d.props || [], id = (w || {}).id;
  var ranged = p.indexOf('ranged') >= 0, thrown = p.indexOf('thrown') >= 0;
  return { melee: !ranged, thrown: thrown, reach: p.indexOf('reach') >= 0 ? 10 : 5, light: p.indexOf('light') >= 0, range: ZN.WR[id] || (ranged ? [80, 320] : thrown ? [20, 60] : [5, 5]), name: d.name }; };
ZN.SPR = { sacred_flame: 60, ray_of_frost: 60, hold_person: 60, sleep: 90, fireball: 150, shatter: 60, burning_hands: 15, thunderwave: 15, cone_of_cold: 60, lightning_bolt: 100, poison_spray: 10, vicious_mockery: 60, acid_splash: 60, produce_flame: 30,
  dissonant_whispers: 60, command: 60, charm_person: 30, color_spray: 15, hideous_laughter: 30, bane: 30, flaming_sphere: 60, moonbeam: 120, heat_metal: 60, web: 60, acid_arrow: 90, hypnotic_pattern: 120, stinking_cloud: 90, slow: 120, fear: 30,
  bestow_curse: 5, sleet_storm: 150, confusion: 90, black_tentacles: 90, destructive_wave: 30, dominate_person: 60, sunbeam: 60, blade_barrier: 90, irresistible_dance: 30, prismatic_spray: 60, dominate_monster: 60, feeblemind: 150, blight: 30,
  banishment: 60, guardian_of_faith: 30, flame_strike: 60, hold_monster: 90, insect_plague: 300, chain_lightning: 150, disintegrate: 60, harm: 60, circle_of_death: 150, finger_of_death: 60, fire_storm: 150, delayed_blast_fireball: 150,
  sunburst: 150, incendiary_cloud: 150, power_word_stun: 60, meteor_swarm: 999, storm_of_vengeance: 999, power_word_kill: 60, ice_storm: 300, entangle: 90, faerie_fire: 60, hex: 90, hunters_mark: 90, ray_of_sickness: 60, hellish_rebuke: 60, wall_of_fire: 120 };
ZN.AREA = { burning_hands: 'cone', thunderwave: 'cone', color_spray: 'cone', fear: 'cone', cone_of_cold: 'cone60', prismatic_spray: 'cone60', lightning_bolt: 'line', destructive_wave: 'self', sunburst: 'self', circle_of_death: 'sphere' };
if (R.SPELLS.expeditious_retreat) { R.SPELLS.expeditious_retreat.conc = true; R.SPELLS.expeditious_retreat.fx = 'exp_retreat'; }
if (R.SPELLS.misty_step) R.SPELLS.misty_step.fx = 'misty';
ZN.SELF = { misty_step: 1, expeditious_retreat: 1, longstrider: 1, invisibility: 1 };
ZN.spellRange = function (id) { var sp = R.SPELLS[id] || {}; if (sp.melee) return 5; return ZN.SPR[id] || 120; };
ZN.targeted = function (sp) { return ['attack', 'auto', 'save', 'control', 'pwk'].indexOf(sp.t) >= 0 || sp.fx === 'hex'; };
// ---- positions ----
ZN.z = function (e) { if (e.zone === undefined || e.zone === null) e.zone = 1; return e.zone; };
ZN.dist = function (e) { var z = ZN.z(e); return z === 0 ? (e.edge ? 10 : 5) : ZN.FT[z]; };
ZN.heroReach = function (c) { var w = E.equipped(c, 'weapon'); return ZN.weaponInfo(w).melee ? ZN.weaponInfo(w).reach : 5; };
ZN.note = function (cb, s) { cb.znotes = cb.znotes || []; if (cb.znotes.indexOf(s) < 0 && cb.znotes.length < 10) cb.znotes.push(s); };
ZN.speed = function (c) {
  var rd = CL.raceData ? CL.raceData(c) : null, s = (rd && rd.speed) || (R.RACES[c.race] || {}).speed || 30;
  var arm = E.equipped(c, 'armor'), heavy = arm && R.ITEMS[arm.id] && R.ITEMS[arm.id].dexMax === 0, ml = CL.lv(c, 'monk');
  if (ml >= 2 && !arm && !E.equipped(c, 'shield')) s += ml >= 18 ? 30 : ml >= 14 ? 25 : ml >= 10 ? 20 : ml >= 6 ? 15 : 10;
  if (CL.lv(c, 'barbarian') >= 5 && !heavy) s += 10;
  if (G.IS && G.IS.strShort && G.IS.strShort(c)) s -= 10;
  if (c.effects && c.effects.longstrider) s += 10;
  if (c.effects && c.effects.haste) s *= 2;
  var x = ZN.exh(c); if (x >= 5) return 0; if (x >= 2) s = Math.floor(s / 2);
  if (ZN.has(c, 'grappled') || ZN.has(c, 'restrained') || ZN.incap(c)) return 0;
  return Math.max(0, s);
};
ZN.ensure = function (st) { var cb = st && st.combat; if (!cb) return null; ZN.st = st; if (!cb.zinit) ZN.init(st, ZN._opts || {}); cb.enemies.forEach(function (e) { ZN.z(e); }); return cb; };
ZN.DIST = { melee: 0, 'вплотную': 0, close: 1, 'близко': 1, far: 2, 'далеко': 2, veryfar: 3, 'очень далеко': 3 };
ZN.init = function (st, opts) {
  var c = st.pc, cb = st.combat; cb.zinit = true; opts = opts || {};
  var d = typeof opts.dist === 'number' ? opts.dist : ZN.DIST[String(opts.dist || '').toLowerCase()];
  cb.enemies.forEach(function (e) { var zm = ZN.mon(e), role = zm.role || 'melee';
    e.zone = d !== undefined ? d : ((role === 'caster' || role === 'skirm') ? 2 : 1); e.edge = false;
    e.cover = (role === 'caster' || role === 'skirm') && e.zone >= 2 ? 2 : 0;
    if (zm.stealth && !opts.ambush) { e.hidden = true; e.stealthDC = 12 + (R.MONSTERS[e.key].dex || 0); } });
  cb.auto = { shield: true, counter: true, rebuke: true, oa: true }; cb.pcCover = 0; cb.znotes = []; cb.ready = null;
  ZN.heroTurnStart(st, true);
  var al = alive(cb), zs = al.map(function (e) { return e.name + ' — ' + ZN.NAMES[ZN.z(e)]; });
  log(cb, 'sys', 'Позиции: ' + zs.join('; ') + (al.some(function (e) { return e.hidden; }) ? '. Кто-то прячется во тьме.' : '.'));
};
ZN.heroTurnStart = function (st, first) {
  var c = st.pc, cb = st.combat; cb.speed = ZN.speed(c); cb.move = cb.speed; cb.moved = 0; cb.disengaged = false; cb.lightAtk = false; cb.bonusSpell = false; cb.actSpellLvl = 0;
  if (cb.ready && !first) { var rd = cb.ready; cb.ready = null; if (rd.kind === 'spell') { if (c.conc === rd.id && rd.holding) c.conc = null; ZN.spendSlot(c, rd.id); log(cb, 'sys', 'Подготовленное заклинание «' + R.SPELLS[rd.id].name + '» так и не понадобилось — ячейка потрачена.'); } else log(cb, 'sys', 'Подготовленный удар не понадобился.'); }
  if (ZN.has(c, 'grappled')) { var g = cb.enemies[c.grappledBy]; if (!g || g.dead || g.fled || ZN.z(g) !== 0 || ZN.incap(g)) { E.delCond(c, 'grappled'); c.grappledBy = null; log(cb, 'sys', 'Хватка разжалась — ты свободен.'); cb.speed = ZN.speed(c); cb.move = cb.speed; } }
  cb.enemies.forEach(function (e) { if (ZN.has(e, 'grappled') && e.grappledBy === 'pc' && (ZN.incap(c) || ZN.z(e) !== 0)) { CL.delEC(e, 'grappled'); e.grappledBy = null; } });
  if (ZN.exh(c) >= 4 && c.hp > Math.floor(c.hpMax / 2)) c.hp = Math.floor(c.hpMax / 2);
};
ZN.spendSlot = function (c, id) { var sp = R.SPELLS[id]; if (!sp || !sp.lvl) return; var s = C.slotFor(c, sp.lvl); if (s >= 0) c.slots[s]--; else if (c.pact && c.pact.cur > 0) c.pact.cur--; };
ZN.canStep = function (cb, cost) { return cb.move >= cost || (cb.moved === 0 && cb.move > 0 && cb.move >= cb.speed); };
ZN.spend = function (cb, cost) { var used = Math.min(cb.move, cost); cb.move -= used; cb.moved += used; };
ZN.canReact = function (e) { return e && !e.dead && !e.fled && !e.reacted && !ZN.incap(e) && !ZN.has(e, 'charmed'); };
ZN.dragged = function (e) { return ZN.has(e, 'grappled') && e.grappledBy === 'pc'; };
ZN.meleeAtk = function (e) { var m = R.MONSTERS[e.key], zm = ZN.mon(e); for (var i = 0; i < m.atk.length; i++) { var a = m.atk[i]; if ((!a[4] || a[4].indexOf('save:') !== 0) && (zm.ranged || []).indexOf(i) < 0) return a; } return null; };
ZN.why0 = function (c) { return ZN.has(c, 'grappled') ? 'тебя держат' : ZN.has(c, 'restrained') ? 'ты опутан' : ZN.exh(c) >= 5 ? 'истощение' : ZN.incap(c) ? 'ты недееспособен' : 'нет скорости'; };
// ---- hero movement ----
ZN.standUp = function (st) { var c = st.pc, cb = st.combat; if (!E.hasCond(c, 'prone')) return true; var cost = Math.ceil(cb.speed / 2); if (cb.speed <= 0 || cb.move < cost) { log(cb, 'sys', 'Чтобы встать, нужно ' + cost + ' фт движения — их нет.'); return false; } ZN.spend(cb, cost); E.delCond(c, 'prone'); log(cb, 'sys', 'Ты поднимаешься на ноги (−' + cost + ' фт).'); return true; };
ZN.provoke = function (st, list) { var cb = st.combat; if (!list.length) return; if (cb.disengaged) { log(cb, 'sys', 'Ты отходишь, не открываясь, — ударов вдогонку нет.'); return; }
  list.forEach(function (e) { if (cb.over || st.pc.hp <= 0 || !ZN.canReact(e)) return; if (ZN.dist(e) > (ZN.mon(e).reach || 5)) return; var a = ZN.meleeAtk(e); if (!a) return; e.reacted = true; log(cb, 'enemy', e.name + ' бьёт вдогонку — атака по возможности.'); ZN.note(cb, 'герой получил атаку по возможности'); ZN.enemyAttack(st, e, a, { oa: true }); }); };
ZN.approach = function (st, idx, quiet) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb) return false; var e = cb.enemies[idx]; if (!e || e.dead || e.fled) e = alive(cb).sort(function (a, b) { return ZN.z(a) - ZN.z(b); })[0]; if (!e) return false;
  if (c.hp <= 0 || ZN.incap(c)) { log(cb, 'sys', 'Ты не можешь двигаться.'); return false; }
  if (ZN.has(c, 'frightened')) { log(cb, 'sys', 'Страх не даёт тебе приблизиться к врагу.'); return false; }
  if (ZN.speed(c) <= 0) { log(cb, 'sys', 'Ты не можешь сдвинуться с места: ' + ZN.why0(c) + '.'); return false; }
  var z = ZN.z(e), reach = ZN.heroReach(c);
  if (z === 0 && !(e.edge && reach < 10)) { if (!quiet) log(cb, 'sys', e.name + ' уже вплотную.'); return false; }
  if (!ZN.standUp(st)) return false;
  var cost = z === 0 ? 5 : (z === 1 && reach >= 10 ? 15 : ZN.COST[z - 1]);
  if (!ZN.canStep(cb, cost)) { log(cb, 'sys', 'Не хватает движения (' + cb.move + ' фт), чтобы подойти к ' + e.name + ': нужно ' + cost + ' фт — возьми рывок.'); return false; }
  var others = alive(cb).filter(function (x) { return x !== e && ZN.z(x) === 0 && !ZN.dragged(x); });
  if (z > 0) { ZN.provoke(st, others); if (cb.over || c.hp <= 0) return true; others.forEach(function (x) { x.zone = 1; x.edge = false; }); }
  ZN.spend(cb, cost); var from = ZN.NAMES[z];
  if (z === 0) e.edge = false; else { e.zone = z - 1; e.edge = e.zone === 0 && reach >= 10 && z === 1; }
  cb.pcCover = 0;
  log(cb, 'sys', 'Ты сближаешься с ' + e.name + ': ' + from + ' → ' + ZN.NAMES[e.zone] + (e.edge ? ' (10 фт, на длину древка)' : '') + ' (−' + cost + ' фт, осталось ' + cb.move + ').');
  return true;
};
// v0.6.1: zone-aware flight. Enemies all far (band 2+) -> you slip away without a check; otherwise adjacent enemies get opportunity attacks
// (unless you disengaged), then the old Athletics/Acrobatics check. A failed attempt spends the action and the movement.
(function () { var _flee = G.C.flee; G.C.flee = function (st, magic) { var c = st.pc, cb = st.combat; if (!cb || magic) return _flee.apply(this, arguments);
  if (c.hp <= 0 || ZN.incap(c)) { log(cb, 'miss', 'Сейчас ты не можешь бежать.'); return []; }
  if ((cb.speed || 0) <= 0 || (cb.move || 0) <= 0 && !cb.disengaged) { if ((cb.speed || 0) <= 0) { log(cb, 'miss', 'Бежать не выйдет — ты не можешь сдвинуться с места.'); return []; } }
  var al = G.C.alive(cb); if (al.every(function (e) { return ZN.z(e) >= 2; })) { log(cb, 'sys', 'Враги далеко — ты уходишь, пока они не сократили дистанцию.'); cb.over = true; cb.result = 'fled'; return []; }
  ZN.provoke(st, al.filter(function (e) { return ZN.z(e) === 0 && !ZN.incap(e); })); if (cb.over || c.hp <= 0) return [];
  var r = _flee.apply(this, arguments); if (!cb.over) { cb.move = 0; } return r; }; })();

ZN.retreat = function (st, quiet) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb) return false;
  if (c.hp <= 0 || ZN.incap(c)) { log(cb, 'sys', 'Ты не можешь двигаться.'); return false; }
  if (ZN.speed(c) <= 0) { log(cb, 'sys', 'Ты не можешь сдвинуться с места: ' + ZN.why0(c) + '.'); return false; }
  if (!ZN.standUp(st)) return false;
  var movers = alive(cb).filter(function (x) { return !ZN.dragged(x); }), drag = alive(cb).some(ZN.dragged);
  if (!movers.length) { if (!drag) { log(cb, 'sys', 'Отступать не от кого.'); return false; } if (!ZN.canStep(cb, ZN.COST[0] * 2)) { log(cb, 'sys', 'Не хватает движения, чтобы тащить схваченного.'); return false; } ZN.spend(cb, ZN.COST[0] * 2); log(cb, 'sys', 'Ты отходишь и тащишь схваченного за собой (−' + ZN.COST[0] * 2 + ' фт).'); return true; }
  var minZ = Math.min.apply(null, movers.map(ZN.z));
  if (minZ >= 3) { if (!ZN.canStep(cb, ZN.COST[2])) { log(cb, 'sys', 'Не хватает движения, чтобы уйти совсем.'); return false; } ZN.spend(cb, ZN.COST[2]); log(cb, 'sys', 'Ты уходишь с поля боя — враги слишком далеко, чтобы тебя удержать.'); ZN.note(cb, 'герой ушёл, разорвав дистанцию'); cb.over = true; cb.result = 'fled'; return true; }
  var cost = ZN.COST[minZ] * (drag ? 2 : 1);
  if (!ZN.canStep(cb, cost)) { log(cb, 'sys', 'Не хватает движения (' + cb.move + ' фт): нужно ' + cost + ' фт — возьми рывок.'); return false; }
  ZN.provoke(st, movers.filter(function (x) { return ZN.z(x) === 0; })); if (cb.over || c.hp <= 0) return true;
  movers.forEach(function (x) { if (ZN.z(x) < 3) { x.zone = ZN.z(x) + 1; x.edge = false; } });
  ZN.spend(cb, cost); cb.pcCover = 0;
  log(cb, 'sys', 'Ты отступаешь (−' + cost + ' фт' + (drag ? ', тащишь схваченного' : '') + '): ' + alive(cb).map(function (x) { return x.name + ' — ' + ZN.NAMES[ZN.z(x)]; }).join(', ') + '.'); ZN.note(cb, 'герой отступал, разрывая дистанцию');
  return true;
};
ZN.takeCover = function (st, lvl) { var c = st.pc, cb = ZN.ensure(st); if (cb.noCover) { log(cb, 'sys', 'Укрыться здесь негде — голое место.'); return false; }
  if (cb.pcCover >= lvl) { log(cb, 'sys', 'Ты уже в укрытии.'); return false; } if (ZN.speed(c) <= 0 || cb.move < 5) { log(cb, 'sys', 'Нужно хотя бы 5 фт движения, чтобы укрыться.'); return false; }
  if (!ZN.standUp(st)) return false; ZN.spend(cb, 5); cb.pcCover = lvl;
  log(cb, 'sys', 'Ты укрываешься: ' + (lvl >= 5 ? 'укрытие на три четверти (+5 к КД и спасброскам Ловкости)' : 'половинное укрытие (+2 к КД и спасброскам Ловкости)') + ' против атак издалека.'); ZN.note(cb, 'герой сражался из укрытия'); return true; };
// ---- target / reach helpers for the hero ----
ZN.reachable = function (e, ctx) { if (!e || e.dead || e.fled) return false; if (ctx.mode === 'melee') return ZN.z(e) === 0 && ZN.dist(e) <= (ctx.reach || 5); return ZN.FT[ZN.z(e)] <= ctx.range[1]; };
var _tok = C.targetOk;
C.targetOk = function (cb, idx) { var e = cb.enemies[idx]; if (e && !e.dead && !e.fled) return e; if (ZN.ctx) return alive(cb).filter(function (x) { return ZN.reachable(x, ZN.ctx); })[0] || null; return _tok(cb, idx); };
ZN.autoCrit = function (st, e) { return (ZN.has(e, 'paralyzed') || ZN.has(e, 'unconscious')) && ZN.z(e) === 0 && !e.edge && (!ZN.ctx || ZN.ctx.mode === 'melee' || ZN.ctx.melee); };
var _adv = C.advFor;
C.advFor = function (st, e, ranged) { var c = st.pc, cb = st.combat, ctx = ZN.ctx, a = [_adv(st, e, ranged)], isR = ctx ? !!ctx.ranged : !!ranged;
  if (isR && alive(cb).some(function (x) { return ZN.z(x) === 0 && !x.edge && !ZN.incap(x); })) a.push(-1);
  if (isR && ctx && ctx.range && ZN.FT[ZN.z(e)] > ctx.range[0]) a.push(-1);
  if (e.hidden || ZN.has(e, 'invisible')) a.push(-1);
  if (['unconscious', 'petrified', 'paralyzed', 'stunned', 'restrained', 'blinded'].some(function (k) { return ZN.has(e, k); })) a.push(1);
  if (ZN.has(e, 'prone') && (isR || ZN.z(e) > 0)) a.push(-1);
  if (ZN.has(c, 'blinded') || ZN.has(c, 'restrained') || ZN.exh(c) >= 3) a.push(-1);
  if (ZN.has(c, 'invisible')) a.push(1);
  return E.netAdv(a); };
// enemy reactions against the hero's attack: parry (melee) and the Shield spell
ZN.enemyParry = function (st, e, tot, crit, spell) { var cb = st.combat, zm = ZN.mon(e); if (crit || !zm.react || !ZN.canReact(e)) return true;
  if (zm.react === 'parry' && !spell && (!ZN.ctx || ZN.ctx.mode === 'melee') && tot < e.ac + 3) { e.reacted = true; log(cb, 'enemy', e.name + ' парирует (+3 к КД, реакция).'); ZN.note(cb, e.name + ' парировал удар'); return false; }
  if (zm.react === 'shield' && (e.shieldUses === undefined ? (e.shieldUses = 3) : e.shieldUses) > 0 && tot < e.ac + 5) { e.shieldUses--; e.reacted = true; e.ac += 5; e.shieldOn = true; log(cb, 'enemy', e.name + ' вскидывает «Щит» (+5 к КД до своего хода, реакция).'); ZN.note(cb, e.name + ' закрылся «Щитом»'); return false; }
  return true; };
// ---- hero weapon attack: range, reach, auto-approach, cover ----
var _attack = C.attack;
C.attack = function (st, idx, wIdx) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb) return []; if (c.hp <= 0 || ZN.incap(c)) return [];
  var ws = E.weapons(c), w = (wIdx && typeof wIdx === 'object') ? wIdx : (ws[wIdx || 0] || E.equipped(c, 'weapon')), info = ZN.weaponInfo(w);
  var e = cb.enemies[idx]; if (!e || e.dead || e.fled) { e = alive(cb).sort(function (a, b) { return ZN.z(a) - ZN.z(b); })[0]; if (!e) return []; idx = cb.enemies.indexOf(e); }
  if (ZN.has(c, 'charmed') && c.charmedBy === e.key) { log(cb, 'sys', 'Ты очарован и не можешь поднять оружие на ' + e.name + '.'); return []; }
  var reach = info.melee ? info.reach : 5, z = ZN.z(e), mode = null;
  if (info.melee && z === 0 && ZN.dist(e) <= reach) mode = 'melee';
  else if (info.melee && info.thrown && z >= 1 && ZN.FT[z] <= info.range[1]) mode = 'thrown';
  else if (!info.melee && ZN.FT[z] <= info.range[1]) mode = 'ranged';
  if (!mode) {
    if (ZN.busy) return [];
    if (info.melee) { if (!ZN.approach(st, idx, true) || ZN.z(e) !== 0 || ZN.dist(e) > reach) { log(cb, 'sys', 'До ' + e.name + ' не достать (' + ZN.NAMES[ZN.z(e)] + '). Подойди ближе, возьми рывок или дальнобойное оружие.'); return []; } mode = 'melee'; }
    else { log(cb, 'sys', e.name + ' вне дальности (' + ZN.NAMES[z] + ').'); return []; }
  }
  ZN.ctx = { mode: mode, ranged: mode !== 'melee', range: info.range, reach: reach, idx: idx };
  var bumped = []; if (mode !== 'melee') alive(cb).forEach(function (x) { if (x.cover && ZN.z(x) >= 1) { x.ac += x.cover; bumped.push(x); } });
  var rolls; try { rolls = _attack(st, idx, w); } finally { bumped.forEach(function (x) { x.ac -= x.cover; }); ZN.ctx = null; }
  if (mode === 'melee' && info.light) cb.lightAtk = true;
  if (ZN.has(c, 'invisible') && c.conc === 'invisibility') ZN.dropConc(st, 'ты атакуешь');
  e.hidden = false; return rolls;
};
// bonus attacks (off-hand, martial arts, flurry, frenzy) need an adjacent enemy
var _extra = CL.extraAttack;
CL.extraAttack = function (st, idx, w, label, n) { var cb = ZN.ensure(st), e = cb.enemies[idx];
  if (!e || e.dead || e.fled || ZN.z(e) !== 0) { e = alive(cb).filter(function (x) { return ZN.z(x) === 0; })[0]; if (!e) { log(cb, 'sys', 'Рядом нет врага для этого удара.'); return []; } idx = cb.enemies.indexOf(e); }
  ZN.ctx = { mode: 'melee', ranged: false, range: [5, 5], reach: 10, idx: idx }; try { return _extra(st, idx, w, label, n); } finally { ZN.ctx = null; } };
// ---- spells: range, area by zone, concentration ----
ZN.aoeTargets = function (st, sp, e, id) { var cb = st.combat, al = alive(cb), area = ZN.AREA[id] || 'sphere', n = sp.aoe || 1, tz = e ? ZN.z(e) : 0, list;
  if (area === 'cone' || area === 'self') list = al.filter(function (x) { return ZN.z(x) === 0 || (area === 'self' && ZN.z(x) <= 1); });
  else if (area === 'cone60') list = al.filter(function (x) { return ZN.z(x) <= 1; });
  else if (area === 'line') list = al.filter(function (x) { return ZN.z(x) <= 2; }).sort(function (a, b) { return Math.abs(ZN.z(a) - tz) - Math.abs(ZN.z(b) - tz); });
  else { list = al.filter(function (x) { return ZN.z(x) === tz; }); if (tz === 0 && ZN.ctx && !sp.selfSafe) ZN.ctx.selfHit = true; }
  if (e && list.indexOf(e) > 0) { list.splice(list.indexOf(e), 1); list.unshift(e); }
  return list.slice(0, n); };
var _cast = C.cast;
C.cast = function (st, id, idx) {
  var c = st.pc, cb = ZN.ensure(st), sp = R.SPELLS[id]; if (!cb || !sp) return []; if (c.hp <= 0 || ZN.incap(c)) return [];
  if (!ZN.busy) { var lvl0 = sp.lvl || 0, isB = !!sp.bonus || cb.meta === 'quickened';
    if (isB && cb.actSpellLvl) { log(cb, 'sys', 'Ты уже сотворил заклинание круга действием — бонусным действием колдовать в этот ход нельзя (правило SRD).'); return []; }
    if (!isB && lvl0 > 0 && cb.bonusSpell) { log(cb, 'sys', 'В ход, когда ты колдовал бонусным действием, действием можно сотворить только заговор.'); return []; } }
  if (ZN.SELF[id]) return ZN.selfSpell(st, id);
  var range = ZN.spellRange(id), e = cb.enemies[idx];
  if (!e || e.dead || e.fled) { e = alive(cb).filter(function (x) { return ZN.FT[ZN.z(x)] <= range; })[0] || alive(cb)[0]; idx = e ? cb.enemies.indexOf(e) : idx; }
  if (ZN.targeted(sp) && e && !(sp.aoe && (ZN.AREA[id] === 'self'))) {
    if (ZN.has(c, 'charmed') && c.charmedBy === e.key && sp.t !== 'buff') { log(cb, 'sys', 'Ты очарован и не можешь колдовать против ' + e.name + '.'); return []; }
    if (ZN.dist(e) > range) {
      if (range <= 5 && !ZN.busy) { if (!ZN.approach(st, idx, true) || ZN.z(e) !== 0) { log(cb, 'sys', sp.name + ': нужно коснуться цели, а ' + e.name + ' — ' + ZN.NAMES[ZN.z(e)] + '.'); return []; } }
      else if (ZN.AREA[id] === 'cone' && !ZN.busy) { log(cb, 'sys', sp.name + ' бьёт конусом на 15 фт — ' + e.name + ' ' + ZN.NAMES[ZN.z(e)] + '. Подойди ближе.'); return []; }
      else { log(cb, 'sys', sp.name + ': ' + e.name + ' вне дальности (' + ZN.NAMES[ZN.z(e)] + ', дальность ' + range + ' фт).'); return []; }
    }
  }
  var willCast = C.canCast(c, id) || cb.meta; if (sp.conc && c.conc && c.conc !== id && willCast) ZN.dropConc(st, 'новое заклинание концентрации');
  var before = cb.enemies.map(function (x) { return x.cond.slice(); });
  ZN.ctx = { mode: 'spell', ranged: !sp.melee, melee: !!sp.melee, range: [range, range], idx: idx, spell: id };
  var bumped = []; if (!sp.melee && sp.t === 'attack') alive(cb).forEach(function (x) { if (x.cover && ZN.z(x) >= 1) { x.ac += x.cover; bumped.push(x); } });
  var slotsB = JSON.stringify([c.slots, c.pact && c.pact.cur, c.res.arc]), isB2 = !!sp.bonus || cb.meta === 'quickened';
  var rolls, selfHit = false; try { rolls = _cast(st, id, idx); selfHit = ZN.ctx && ZN.ctx.selfHit; } finally { bumped.forEach(function (x) { x.ac -= x.cover; }); ZN.ctx = null; }
  if (!ZN.busy && (rolls.length || JSON.stringify([c.slots, c.pact && c.pact.cur, c.res.arc]) !== slotsB || (sp.lvl || 0) === 0)) { if (isB2) cb.bonusSpell = true; else if (sp.lvl) cb.actSpellLvl = sp.lvl; }
  if (ZN.has(c, 'invisible') && c.conc === 'invisibility' && sp.t !== 'buff' && sp.t !== 'heal') ZN.dropConc(st, 'ты атакуешь');
  if (sp.conc && c.conc === id) cb.enemies.forEach(function (x, i) { var was = before[i] || []; x.cond.forEach(function (k) { if (was.indexOf(k) < 0) { x.condBy = x.condBy || {}; x.condBy[k] = id; x.concBy = id; } }); });
  if (selfHit && sp.t === 'save' && sp.dmg && !cb.over) { var sv = E.save(c, { abil: sp.save || 'dex', dc: E.spellDC(c, CL.spellCls(c, id)) }), d = G.roll(sp.dmg).total; d = sv.success ? (sp.half ? Math.floor(d / 2) : 0) : d; var got = d ? E.damage(c, d, sp.type, cb.log) : 0; log(cb, 'hurt', sp.name + ' рвётся вплотную — ты сам в зоне поражения: ' + got + ' урона.', sv); ZN.note(cb, 'герой задел себя своим заклинанием'); }
  return rolls;
};
ZN.selfSpell = function (st, id) { var c = st.pc, cb = st.combat, sp = R.SPELLS[id];
  if (!C.canCast(c, id)) { log(cb, 'sys', 'Нет свободных ячеек.'); return []; }
  if (sp.conc && c.conc && c.conc !== id) ZN.dropConc(st, 'новое заклинание концентрации');
  ZN.spendSlot(c, id); if (sp.bonus) { cb.bonusUsed = true; cb.bonusSpell = true; } else { cb.actionUsed = true; if (sp.lvl) cb.actSpellLvl = sp.lvl; }
  if (id === 'misty_step') { var adj = alive(cb).filter(function (x) { return ZN.z(x) === 0; }); adj.forEach(function (x) { x.zone = 1; x.edge = false; if (ZN.dragged(x)) { CL.delEC(x, 'grappled'); x.grappledBy = null; } }); cb.pcCover = 0;
    if (ZN.has(c, 'grappled')) { E.delCond(c, 'grappled'); c.grappledBy = null; } log(cb, 'sys', 'Туманный шаг: ты растворяешься в серебристой дымке и возникаешь в 30 фт' + (adj.length ? ' — ' + adj.map(function (x) { return x.name; }).join(', ') + ' теперь ' + ZN.NAMES[1] + ', ударов вдогонку нет.' : '.')); ZN.note(cb, 'герой ушёл из ближнего боя туманным шагом'); }
  if (id === 'expeditious_retreat') { c.conc = id; c.effects.expRetreat = 1; var sp0 = ZN.speed(c); cb.move += sp0; log(cb, 'sys', 'Поспешное отступление: рывок бонусным действием сейчас и в следующие ходы (концентрация). +' + sp0 + ' фт.'); }
  if (id === 'longstrider') { c.effects.longstrider = 1; cb.speed = ZN.speed(c); cb.move += 10; log(cb, 'sys', 'Скороход: скорость +10 фт.'); }
  if (id === 'invisibility') { c.conc = id; E.addCond(c, 'invisible'); cb.hidden = true; cb.hideDC = 99; log(cb, 'sys', 'Невидимость: тебя не видно, пока ты не атакуешь и не колдуешь против врага (концентрация).'); ZN.note(cb, 'герой стал невидимым'); }
  return []; };
ZN.FX = { exp_retreat: ['expRetreat'], bless: ['bless'], guardians: ['guardians'], haste: ['haste'], blur: ['blur'], greater_invis: ['greater_invis'], shield_faith: ['shield_faith'], barkskin: ['barkskin'], heroism: ['heroism'], magic_weapon: ['magic_weapon'], branding: ['branding'], beacon: ['beacon'], stoneskin: ['stoneskin'], divine_favor: ['dfavor', 'divine_favor'] };
ZN.dropConc = function (st, why) { var c = st.pc, cb = st.combat, id = c.conc; if (!id) return false; c.conc = null; var sp = R.SPELLS[id] || { name: id };
  (ZN.FX[sp.fx] || []).forEach(function (k) { delete c.effects[k]; }); if (id === 'invisibility') E.delCond(c, 'invisible'); if (sp.fx === 'hex' && cb) cb.enemies.forEach(function (e) { e.hex = false; });
  if (cb) { cb.enemies.forEach(function (e) { if (e.concBy === id) { Object.keys(e.condBy || {}).forEach(function (k) { if (e.condBy[k] === id) { CL.delEC(e, k); delete e.condBy[k]; } }); e.concBy = null; } });
    if (cb.ready && cb.ready.kind === 'spell' && cb.ready.id === id) { cb.ready = null; ZN.spendSlot(c, id); log(cb, 'sys', 'Удерживаемое заклинание рассеялось — ячейка потрачена.'); }
    log(cb, 'sys', 'Концентрация на «' + sp.name + '» потеряна' + (why ? ' (' + why + ')' : '') + '.'); ZN.note(cb, 'концентрация потеряна: ' + sp.name); }
  return true; };
var _dmg = E.damage;
E.damage = function (c, amt, type, lg) {
  var st = ZN.st, cb = st && st.combat, conc = c.conc;
  if (amt > 0 && ZN.has(c, 'petrified')) amt = Math.floor(amt / 2);
  var r = _dmg(c, amt, type, lg);
  if (conc && r > 0 && cb && !cb.over && st.pc === c) {
    if (c.hp <= 0) ZN.dropConc(st, 'ты без сознания');
    else { var dc = Math.max(10, Math.floor(r / 2)), sv = E.save(c, { abil: 'con', dc: dc, vs: 'conc' }); log(cb, sv.success ? 'sys' : 'hurt', 'Концентрация: спасбросок Телосложения ' + sv.total + ' против СЛ ' + dc + (sv.success ? ' — держишь.' : ' — срыв.'), sv); if (!sv.success) ZN.dropConc(st, 'урон'); }
  }
  return r;
};
var _save = E.save;
E.save = function (c, o) { o = Object.assign({}, o || {}); var advs = [o.adv || 0];
  if (o.abil === 'dex' && ZN.has(c, 'restrained')) advs.push(-1); if (o.abil === 'dex' && c.effects && c.effects.dodge) advs.push(1); if (ZN.exh(c) >= 3) advs.push(-1);
  o.adv = E.netAdv(advs); var r = _save(c, o);
  if (o.cover) { r.total += o.cover; r.mod += o.cover; r.success = r.total >= r.dc; r.label += ' (+' + o.cover + ' укрытие)'; }
  if ((o.abil === 'str' || o.abil === 'dex') && ['paralyzed', 'stunned', 'unconscious', 'petrified'].some(function (k) { return ZN.has(c, k); })) { r.success = false; r.autoFail = true; r.label += ' — автопровал'; }
  return r; };
var _check = E.check;
E.check = function (c, o) { var r = _check(c, o); if (ZN.has(c, 'blinded') && o && (o.skill === 'perception' || o.skill === 'investigation') && o.sight !== false) { r.success = false; r.label += ' (ослеплён — автопровал)'; } if (ZN.has(c, 'deafened') && o && o.hearing) { r.success = false; r.label += ' (оглох — автопровал)'; } return r; };
var _es = CL.enemySave;
CL.enemySave = function (e, abil, dc, opts) { var r = _es(e, abil, dc, opts); if (ZN.autoFailE(e, abil)) r.ok = false; return r; };
var _hitE = C.hitEnemy;
C.hitEnemy = function (st, e, amt, type, src) { if (amt > 0 && ZN.has(e, 'petrified')) amt = Math.floor(amt / 2); var wasAsleep = amt > 0 && ZN.has(e, 'unconscious') && e.cond.indexOf('asleep') >= 0; var r = _hitE(st, e, amt, type, src); if (wasAsleep && !e.dead) { CL.delEC(e, 'asleep'); log(st.combat, 'enemy', e.name + ' просыпается от боли.'); } return r; };
// ---- hero reactions ----
ZN.heroShield = function (st, e, tot, ac) { var c = st.pc, cb = st.combat; if (cb.reactUsed || cb.auto.shield === false || c.effects.shield || c.hp <= 0 || ZN.incap(c)) return true;
  if (c.spells.indexOf('shield') < 0 || !C.canCast(c, 'shield') || tot >= ac + 5) return true;
  ZN.spendSlot(c, 'shield'); c.effects.shield = 1; cb.reactUsed = true; log(cb, 'sys', 'Реакция: «Щит» — +5 к КД до твоего хода, удар ' + e.name + ' (' + tot + ') уходит в мерцающую грань.'); ZN.note(cb, 'герой отразил удар «Щитом»'); return false; };
ZN.counterspell = function (st, e, lvl) { var c = st.pc, cb = st.combat; if (cb.reactUsed || cb.auto.counter === false || c.hp <= 0 || ZN.incap(c) || c.spells.indexOf('counterspell') < 0 || !C.canCast(c, 'counterspell') || ZN.FT[ZN.z(e)] > 60) return false;
  var slot = C.slotFor(c, 3); if (slot < 0) return false; c.slots[slot]--; cb.reactUsed = true; var my = slot + 1;
  if (my >= lvl) { log(cb, 'sys', 'Реакция: «Контрзаклинание» — чары ' + e.name + ' рассыпаются.'); ZN.note(cb, 'герой сорвал вражеское заклинание'); return true; }
  var chk = E.check(c, { abil: CL.castAbilFor ? CL.castAbilFor(c, 'counterspell') : 'int', dc: 10 + lvl, noPractice: true }); log(cb, chk.success ? 'sys' : 'miss', 'Реакция: «Контрзаклинание» (' + chk.total + ' против СЛ ' + (10 + lvl) + ')' + (chk.success ? ' — сорвано.' : ' — не хватило силы.'), chk); return chk.success; };
ZN.heroOA = function (st, e) { var c = st.pc, cb = st.combat; if (cb.reactUsed || cb.auto.oa === false || c.hp <= 0 || ZN.incap(c) || cb.over) return;
  var w = E.equipped(c, 'weapon'), info = ZN.weaponInfo(w); if (!info.melee && w) return; if (ZN.dist(e) > (info.melee ? info.reach : 5)) return;
  cb.reactUsed = true; var keep = { a: cb.actionUsed, n: cb.attacksLeft, h: cb.hidden }; cb.attacksLeft = 1; log(cb, 'sys', 'Атака по возможности: ' + e.name + ' уходит из-под удара.'); ZN.note(cb, 'герой бил вдогонку отходящему врагу');
  var b = ZN.busy; ZN.busy = true; ZN.ctx = { mode: 'melee', ranged: false, range: [5, 5], reach: 10, idx: cb.enemies.indexOf(e) };
  try { _attack(st, cb.enemies.indexOf(e), w); } finally { ZN.ctx = null; ZN.busy = b; cb.actionUsed = keep.a; cb.attacksLeft = keep.n; cb.hidden = keep.h; } };
ZN.reactCast = function (st, id, e) { var c = st.pc, cb = st.combat, keep = { a: cb.actionUsed, b: cb.bonusUsed, h: cb.hidden }, b = ZN.busy; ZN.busy = true; var r = [];
  try { r = C.cast(st, id, cb.enemies.indexOf(e)); } finally { ZN.busy = b; cb.actionUsed = keep.a; cb.bonusUsed = keep.b; cb.hidden = keep.h; } cb.reactUsed = true; return r; };
ZN.readyTrigger = function (st, e, when) { var c = st.pc, cb = st.combat, rd = cb.ready; if (!rd || cb.reactUsed || c.hp <= 0 || ZN.incap(c) || e.dead || e.fled) return;
  if (rd.idx >= 0 && cb.enemies[rd.idx] !== e && cb.enemies[rd.idx] && !cb.enemies[rd.idx].dead && !cb.enemies[rd.idx].fled) return;
  if (rd.kind === 'attack') { var w = E.weapons(c)[rd.w || 0] || E.equipped(c, 'weapon'), info = ZN.weaponInfo(w);
    var ok = info.melee ? (when === 'enter' && ZN.dist(e) <= info.reach) : (ZN.FT[ZN.z(e)] <= info.range[1]); if (!ok) return;
    cb.ready = null; cb.reactUsed = true; log(cb, 'sys', 'Подготовленный удар срабатывает: ' + e.name + (when === 'enter' ? ' подходит вплотную.' : ' начинает действовать.')); ZN.note(cb, 'сработал подготовленный удар');
    var keep = { a: cb.actionUsed, n: cb.attacksLeft, h: cb.hidden }, b = ZN.busy; ZN.busy = true; cb.attacksLeft = 1; try { C.attack(st, cb.enemies.indexOf(e), w); } finally { ZN.busy = b; cb.actionUsed = keep.a; cb.attacksLeft = keep.n; cb.hidden = keep.h; } return; }
  if (rd.kind === 'spell' && ZN.FT[ZN.z(e)] <= ZN.spellRange(rd.id)) { cb.ready = null; if (rd.holding && c.conc === rd.id) c.conc = null; log(cb, 'sys', 'Удерживаемое заклинание срывается с пальцев: «' + R.SPELLS[rd.id].name + '» по ' + e.name + '.'); ZN.note(cb, 'сработало подготовленное заклинание'); ZN.reactCast(st, rd.id, e); } };
// ---- enemy side ----
ZN.atkOptions = function (e) { var m = R.MONSTERS[e.key], zm = ZN.mon(e), out = [];
  (m.atk || []).forEach(function (a, i) { var save = a[4] && a[4].indexOf('save:') === 0; if (save) out.push({ a: a, ranged: !zm.meleeSave, range: zm.meleeSave ? [5, 5] : [120, 120], save: true, i: i }); else if ((zm.ranged || []).indexOf(i) >= 0) out.push({ a: a, ranged: true, range: [120, 120], i: i }); else out.push({ a: a, ranged: false, range: [zm.reach || 5, zm.reach || 5], i: i }); });
  if (zm.rng) out.push({ a: zm.rng.slice(0, 4), ranged: true, range: [zm.rng[4], zm.rng[5]], i: -1 });
  return out; };
ZN.enemyStep = function (st, e, dir, dash) { var c = st.pc, cb = st.combat, zm = ZN.mon(e), z = ZN.z(e);
  if (dir < 0) { if (ZN.has(e, 'frightened')) return false; if (z === 0 && !(e.edge && (zm.reach || 5) < 10)) return false;
    var cost = z === 0 ? 5 : (z === 1 && (zm.reach || 5) >= 10 ? 15 : ZN.COST[z - 1]); if (!(e.mv >= cost || (e.moved === 0 && e.mv > 0 && e.mv >= e.mvFull))) return false;
    e.mv -= Math.min(e.mv, cost); e.moved += cost; if (z === 0) e.edge = false; else { e.zone = z - 1; e.edge = e.zone === 0 && (zm.reach || 5) >= 10; } e.cover = 0;
    if (e.zone === 0) ZN.readyTrigger(st, e, 'enter'); return true; }
  if (z >= 3) { e.fled = true; return true; } var cost2 = ZN.COST[z]; if (!(e.mv >= cost2 || (e.moved === 0 && e.mv > 0 && e.mv >= e.mvFull))) return false;
  if (z === 0 && !e.disengage) ZN.heroOA(st, e); if (e.dead) return true;
  if (ZN.dragged(e)) { CL.delEC(e, 'grappled'); e.grappledBy = null; }
  e.mv -= Math.min(e.mv, cost2); e.moved += cost2; e.zone = z + 1; e.edge = false; return true; };
ZN.enemyAttack = function (st, e, a, o) {
  o = o || {}; var c = st.pc, cb = st.combat, m = R.MONSTERS[e.key], ranged = !!o.ranged, z = ZN.z(e);
  if (a[4] && a[4].indexOf('save:') === 0) { var sp = a[4].split(':'), lvl = Math.max(1, Math.min(9, Math.ceil((m.cr || 1) / 2)));
    if (o.ranged && ZN.counterspell(st, e, lvl)) return;
    var cov = cb.pcCover && z > 0 && sp[1] === 'dex' ? cb.pcCover : 0, sv2 = E.save(c, { abil: sp[1], dc: Number(sp[2]), cover: cov }), dd = sv2.success ? 0 : G.roll(a[2]).total; if (dd) E.damage(c, dd, a[3], []); log(cb, sv2.success ? 'enemy' : 'hurt', e.name + ' — ' + a[0] + (sv2.success ? ': ты выдерживаешь.' : ': ' + dd + ' урона.'), sv2); return; }
  var advs = []; if (c.effects.dodge && !ZN.incap(c)) advs.push(-1); if (E.hasCond(c, 'prone')) advs.push(ranged || z > 0 ? -1 : 1); if (cb.hidden) advs.push(-1);
  if (['blinded', 'restrained', 'stunned', 'paralyzed', 'petrified', 'unconscious'].some(function (k) { return ZN.has(c, k); })) advs.push(1); if (ZN.has(c, 'invisible')) advs.push(-1);
  if (ZN.has(e, 'prone')) advs.push(-1); if (ranged && z === 0) advs.push(-1); if (o.longRange) advs.push(-1); if (e.hidden) { advs.push(1); e.hidden = false; }
  CL.enemyAdv(st, e, advs);
  var r = E.d20(null, E.netAdv(advs)), tot = r.die + a[1] + CL.enemyAtkMod(st, e), cov2 = cb.pcCover && (ranged || z > 0) ? cb.pcCover : 0, ac = E.ac(c) + CL.acVs(st, e) + cov2;
  var crit = r.die === 20, hit = r.die !== 1 && (crit || tot >= ac);
  if (hit && !crit && !ranged && z === 0 && (ZN.has(c, 'paralyzed') || ZN.has(c, 'unconscious'))) crit = true;
  if (hit) hit = CL.reactDefense(st, e, tot, ac, crit, a[1]); if (hit && !crit) hit = ZN.heroShield(st, e, tot, ac);
  if (hit && c.effects.agathys && c.temp > 0) C.hitEnemy(st, e, c.effects.agathys, 'холод');
  if (hit) { var dmg = G.roll(a[2], crit).total; ZN.atkRanged = ranged; try { dmg = CL.reduceHit(st, e, a, dmg); } finally { ZN.atkRanged = undefined; }
    var taken = E.damage(c, dmg, a[3], cb.log); log(cb, 'hurt', (crit ? 'КРИТ! ' : '') + e.name + ' — ' + a[0] + (ranged ? ' (издалека)' : '') + ': ' + taken + ' урона (' + tot + ' против КД ' + ac + (cov2 ? ', с укрытием' : '') + ').');
    CL.afterHitMe(st, e, taken);
    if (!e.dead && c.hp > 0 && !cb.reactUsed && cb.auto.rebuke !== false && c.spells.indexOf('hellish_rebuke') >= 0 && C.canCast(c, 'hellish_rebuke') && ZN.FT[ZN.z(e)] <= 60) { log(cb, 'sys', 'Реакция: «Адское возмездие».'); ZN.reactCast(st, 'hellish_rebuke', e); }
    if (a[4] === 'prone' && E.save(c, { abil: 'str', dc: 11 }).success === false) { E.addCond(c, 'prone'); log(cb, 'hurt', 'Тебя сбивают с ног.'); }
    if (a[4] === 'disease' && !E.hasCond(c, 'plague') && !CL.immuneCond(c, 'plague')) { var ds = E.save(c, { abil: 'con', dc: 11, vs: 'disease' }); if (!ds.success) { E.addCond(c, 'plague'); log(cb, 'hurt', 'Под кожей расползаются серые пятна могильной хвори. Ты заражён.', ds); } }
    if (a[4] === 'paralyze10') { var ps = E.save(c, { abil: 'con', dc: 10 }); if (!ps.success && c.race !== 'elf') { E.addCond(c, 'paralyzed'); log(cb, 'hurt', 'Мышцы немеют — ты парализован до своего хода.', ps); if (c.conc) ZN.dropConc(st, 'паралич'); } }
    if (a[4] && a[4].indexOf('grapple:') === 0 && !ZN.has(c, 'grappled') && ZN.heroSize(c) <= ZN.sizeOf(e) + 1 && c.hp > 0) { E.addCond(c, 'grappled'); c.grappledBy = cb.enemies.indexOf(e); c.grappleDC = Number(a[4].split(':')[1]) || 12; log(cb, 'hurt', e.name + ' цепляет тебя — ты схвачен (скорость 0, вырваться: СЛ ' + c.grappleDC + ').'); }
  } else log(cb, 'enemy', e.name + ' — ' + a[0] + (ranged ? ' (издалека)' : '') + ': промах (' + tot + ' против КД ' + ac + (cov2 ? ', с укрытием' : '') + ').');
  if (c.hp <= 0 && !c.dead) log(cb, 'hurt', 'Ты падаешь. Мир сужается до звона в ушах.');
};
ZN.enemyAct = function (st, e) {
  var c = st.pc, cb = st.combat, m = R.MONSTERS[e.key], zm = ZN.mon(e), role = zm.role || 'melee';
  e.reacted = false; e.disengage = false; if (e.shieldOn) { e.ac -= 5; e.shieldOn = false; }
  if (ZN.has(e, 'unconscious')) { log(cb, 'enemy', e.name + ' спит.'); return; }
  if (ZN.has(e, 'paralyzed')) { var sv = G.d(20) + C.enemyMod(e, 'wis'); if (sv >= E.spellDC(c)) { CL.delEC(e, 'paralyzed'); log(cb, 'enemy', e.name + ' сбрасывает оцепенение.'); } else log(cb, 'enemy', e.name + ' парализован.'); return; }
  if (CL.enemySkip(st, e)) return;
  if (ZN.has(e, 'petrified')) { log(cb, 'enemy', e.name + ' обращён в камень.'); return; }
  ZN.readyTrigger(st, e, 'act'); if (e.dead || e.fled || cb.over) return;
  var mv = zm.sp; if (CL.hasEC(e, 'slowed')) mv = Math.floor(mv / 2); if (ZN.has(e, 'grappled') || ZN.has(e, 'restrained')) mv = 0; e.mvFull = mv; e.mv = mv; e.moved = 0;
  if (ZN.has(e, 'prone')) { if (mv > 0) { var sc = Math.ceil(zm.sp / 2); e.mv = Math.max(0, e.mv - sc); e.moved += sc; CL.delEC(e, 'prone'); log(cb, 'enemy', e.name + ' поднимается на ноги.'); } else log(cb, 'enemy', e.name + ' барахтается на земле.'); }
  if (c.hp <= 0) { if (m.talk && !m.boss) return; if (ZN.z(e) > 0) { while (ZN.enemyStep(st, e, -1)) { } } if (ZN.z(e) === 0 && G.rng() < 0.5) { c.deathSaves.f += 1; log(cb, 'enemy', e.name + ' бьёт лежащего тебя.'); if (c.deathSaves.f >= 3) c.dead = true; } return; }
  if (cb.hidden && 10 + C.enemyMod(e, 'wis') + (m.cr >= 1 ? 2 : 0) >= (cb.hideDC || 99)) { cb.hidden = false; log(cb, 'enemy', e.name + ' замечает, где ты прячешься.'); }
  // tactical retreat of the badly hurt (morale rolls stay in C.morale)
  if (!m.boss && m.morale && e.hp < e.max * 0.25 && !ZN.has(e, 'grappled') && G.rng() < 0.4) { var z0 = ZN.z(e); if (z0 === 0 && m.talk) e.disengage = true; e.mv += e.mvFull; ZN.enemyStep(st, e, +1); if (!e.dead) ZN.enemyStep(st, e, +1); if (!e.dead) { log(cb, 'enemy', e.name + (e.fled ? ' отрывается и исчезает из боя.' : ' отступает (' + ZN.NAMES[ZN.z(e)] + ')' + (e.disengage ? ', не подставляясь.' : '.'))); ZN.note(cb, e.name + ' отступил раненым'); if (e.fled) cb.xp += Math.floor(m.xp / 2); } return; }
  if (ZN.has(e, 'grappled') && (role !== 'melee' || ZN.has(e, 'frightened'))) { var es = G.d(20) + ZN.athl(e), hc = E.check(c, { skill: 'athletics', dc: 0, noPractice: true }); if (es > hc.total) { CL.delEC(e, 'grappled'); e.grappledBy = null; log(cb, 'enemy', e.name + ' вырывается из захвата (' + es + ' против ' + hc.total + ').'); } else { log(cb, 'enemy', e.name + ' не может вырваться (' + es + ' против ' + hc.total + ').'); } return; }
  // breath: cone up to 30 ft
  if (m.breath && !e.breathUsed && (cb.round % 3 === 2 || G.d(6) >= 5)) { while (ZN.z(e) > 1 && ZN.enemyStep(st, e, -1)) { } if (ZN.z(e) <= 1) { e.breathUsed = cb.round; var cov = cb.pcCover && m.breath.save === 'dex' ? cb.pcCover : 0, s = E.save(c, { abil: m.breath.save, dc: 11 + Math.floor(c.lvl / 2), vs: 'poison', cover: cov }), d = G.roll(c.lvl >= 11 && m.breath.dmg ? m.breath.dmg : Math.min(5, c.lvl) + 'd6').total; d = CL.evade(c, m.breath.save, s.success, s.success ? Math.floor(d / 2) : d, d); var got = E.damage(c, d, m.breath.type, []); log(cb, 'enemy', e.name + ': ' + m.breath.name + '! ' + got + ' урона.', s); return; } }
  if (m.breath && e.breathUsed && cb.round - e.breathUsed >= 3 && G.d(6) >= 6) e.breathUsed = 0;
  var opts = ZN.atkOptions(e), hasR = opts.some(function (x) { return x.ranged; }), hasM = opts.some(function (x) { return !x.ranged; });
  var z = ZN.z(e), wantMelee = role === 'melee' || !hasR || (role === 'skirm' && hasM && (z === 0 || (z === 1 && G.rng() < 0.5)));
  // movement
  if (wantMelee) { if (z > 0 || (e.edge && (zm.reach || 5) < 10)) { var startZ = z; while (ZN.enemyStep(st, e, -1)) { if (e.dead || cb.over) return; }
      if (ZN.z(e) !== 0 && !hasR) { e.mv += e.mvFull; while (ZN.enemyStep(st, e, -1)) { if (e.dead || cb.over) return; } log(cb, 'enemy', e.name + ' бросается вперёд рывком: ' + ZN.NAMES[startZ] + ' → ' + ZN.NAMES[ZN.z(e)] + '.'); return; }
      if (ZN.z(e) !== startZ) log(cb, 'enemy', e.name + ' сближается: ' + ZN.NAMES[startZ] + ' → ' + ZN.NAMES[ZN.z(e)] + (e.edge ? ' (10 фт, досягаемость)' : '') + '.'); }
  } else {
    if (z === 0 && e.mvFull > 0 && (role === 'caster' || !hasM || e.hp < e.max / 2)) { ZN.enemyStep(st, e, +1); if (e.dead || cb.over) return; log(cb, 'enemy', e.name + ' разрывает дистанцию: вплотную → ' + ZN.NAMES[ZN.z(e)] + '.'); }
    else if (opts.filter(function (x) { return x.ranged && ZN.FT[ZN.z(e)] <= x.range[1]; }).length === 0) { var sz = ZN.z(e); while (ZN.enemyStep(st, e, -1) && opts.filter(function (x) { return x.ranged && ZN.FT[ZN.z(e)] <= x.range[1]; }).length === 0) { } if (ZN.z(e) !== sz) log(cb, 'enemy', e.name + ' подбирается ближе: ' + ZN.NAMES[ZN.z(e)] + '.'); }
  }
  if (e.dead || e.fled || cb.over) return;
  // attacks
  var nAtk = m.boss ? (cb.round % 2 === 0 && c.lvl >= 3 ? 2 : 1) : (m.n || 1); if (CL.hasEC(e, 'slowed')) nAtk = 1; var did = false;
  for (var k = 0; k < nAtk; k++) { if (c.hp <= 0 || e.dead || cb.over) break;
    var zz = ZN.z(e), dd = ZN.dist(e), pref = m.atk[(k + (m.boss ? cb.round : 0)) % m.atk.length], pick = null;
    var valid = function (x) { if (x.ranged) return ZN.FT[zz] <= x.range[1] || (zz === 0); return zz === 0 && dd <= x.range[0]; };
    var po = opts.filter(function (x) { return x.a === pref; })[0];
    if (po && valid(po) && !(po.ranged && zz === 0 && hasM && opts.some(function (x) { return !x.ranged && valid(x); }))) pick = po;
    if (!pick) pick = opts.filter(function (x) { return !x.ranged && valid(x); })[0] || opts.filter(function (x) { return x.ranged && valid(x); })[0];
    if (!pick) break;
    var a = pick.a;
    if (m.boss) { a = a.slice(); if (a[1]) a[1] = 1 + c.lvl; a[2] = c.lvl <= 2 ? '1d8+1' : c.lvl <= 4 ? '1d8+2' : c.lvl <= 8 ? '2d6+2' : Math.floor(c.lvl / 3) + 'd8+' + Math.floor(c.lvl / 2); if (a[4] && a[4].indexOf('save:') === 0) a[4] = 'save:' + a[4].split(':')[1] + ':' + (11 + Math.floor(c.lvl / 2)); }
    ZN.enemyAttack(st, e, a, { ranged: pick.ranged, longRange: pick.ranged && ZN.FT[zz] > pick.range[0] }); did = true;
  }
  if (!did && !e.dead && c.hp > 0 && ZN.z(e) > 0) log(cb, 'enemy', e.name + ' не дотягивается до тебя (' + ZN.NAMES[ZN.z(e)] + ').');
};
C.enemyTurn = function (st) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb) return; var b = ZN.busy; ZN.busy = true;
  try { alive(cb).forEach(function (e) { if (cb.over || c.dead) return; ZN.enemyAct(st, e); }); } finally { ZN.busy = b; }
  if (c.dead) { cb.over = true; cb.result = 'dead'; log(cb, 'hurt', 'Тьма. Твой путь окончен.'); return; }
  cb.round++; cb.firstRound = false; cb.actionUsed = false; cb.bonusUsed = false; cb.sneakUsed = false; cb.colossus = false; cb.uncanny = false; cb.attacksLeft = E.attacksPerTurn(c);
  c.effects.shield = 0; c.effects.dodge = 0; E.delCond(c, 'paralyzed'); CL.roundReset(st);
  if (CL.has(c, 'survivor') && c.hp > 0 && c.hp < c.hpMax / 2) { var sv5 = E.heal(c, 5 + E.abilMod(c, 'con')); if (sv5) log(cb, 'heal', 'Выживший: +' + sv5 + ' хитов.'); }
  ZN.heroTurnStart(st);
  C.checkEnd(st);
};
var _start = C.start;
C.start = function (st, keys, opts) { ZN._opts = opts || {}; ZN.st = st; var cb; try { cb = _start(st, keys, opts); } finally { ZN._opts = null; } if (cb && !cb.zinit) ZN.init(st, opts || {}); return cb; };
var _finish = C.finish;
C.finish = function (st) { var cb = st.combat, notes = cb && cb.znotes ? cb.znotes.slice() : []; ZN.st = null; if (st.pc) { E.delCond(st.pc, 'grappled'); st.pc.grappledBy = null; }
  var r = _finish(st); if (notes.length) { r.summary += ' Ход боя по движку: ' + notes.join('; ') + '.'; if (st.lastCombat) st.lastCombat.summary = r.summary; } return r; };
// ---- hero actions ----
ZN.contest = function (st, e, label) { var c = st.pc, sk = 'athletics', chk = E.check(c, { skill: sk, dc: 0 }), opp = G.d(20) + ZN.athl(e); chk.dc = opp + 1; chk.success = chk.total > opp; chk.label = label + ': Атлетика против ' + opp; return chk; };
ZN.useAttack = function (cb) { if ((cb.attacksLeft || 1) > 1) cb.attacksLeft--; else cb.actionUsed = true; };
ZN.adjTarget = function (st, idx) { var cb = st.combat, e = cb.enemies[idx]; if (!e || e.dead || e.fled) e = alive(cb).filter(function (x) { return ZN.z(x) === 0; })[0] || alive(cb)[0]; return e; };
ZN.act = function (st, kind, idx, arg) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb || cb.over) return { rolls: [], acted: false }; var say = function (s) { log(cb, 'sys', s); }, no = function (s) { if (s) say(s); return { rolls: [], acted: false }; }, ok = function (r) { return { rolls: r || [], acted: true }; };
  var rogue2 = CL.lv(c, 'rogue') >= 2 || (c.effects.expRetreat && kind === 'dash'), monkWind = CL.lv(c, 'monk') >= 2 && (c.res.ki || 0) > 0;
  var needA = function () { return !cb.actionUsed; }, bonusWay = function () { return !cb.bonusUsed && (rogue2 || monkWind); };
  if (ZN.incap(c) && c.hp > 0 && ['dropconc', 'auto'].indexOf(kind) < 0) return no('Ты не можешь действовать.');
  switch (kind) {
    case 'approach': return ZN.approach(st, idx) ? ok() : no();
    case 'retreat': return ZN.retreat(st) ? ok() : no();
    case 'cover': return ZN.takeCover(st, arg || 2) ? ok() : no();
    case 'stand': if (!E.hasCond(c, 'prone')) return no('Ты и так на ногах.'); return ZN.standUp(st) ? ok() : no();
    case 'dash': case 'disengage': {
      var useBonus = arg === 'bonus' || (!needA() && bonusWay()); if (useBonus && !bonusWay()) return no('Бонусного рывка или отхода у тебя нет.'); if (!useBonus && !needA()) return no('Действие уже потрачено.');
      if (useBonus) { cb.bonusUsed = true; if (!rogue2) c.res.ki--; } else cb.actionUsed = true;
      if (kind === 'dash') { var sp0 = ZN.speed(c); cb.move += sp0; say('Рывок' + (useBonus ? (rogue2 ? ' (хитрое действие)' : ' (шаг ветра, 1 ци)') : '') + ': +' + sp0 + ' фт движения (теперь ' + cb.move + ').'); }
      else { cb.disengaged = true; say('Отход' + (useBonus ? (rogue2 ? ' (хитрое действие)' : ' (шаг ветра, 1 ци)') : '') + ': в этом ходу твоё движение не провоцирует атак.'); }
      return ok(); }
    case 'ready': {
      if (!needA()) return no('Действие уже потрачено.');
      if (arg && String(arg).indexOf('spell:') === 0) { var id = String(arg).slice(6), sp = R.SPELLS[id]; if (!sp || !C.canCast(c, id)) return no('Это заклинание сейчас не удержать.'); if (sp.lvl === 0 && sp.t === 'buff') return no('Это заклинание незачем удерживать.');
        if (c.conc) ZN.dropConc(st, 'удерживаешь новое заклинание'); var e0 = cb.enemies[idx]; cb.ready = { kind: 'spell', id: id, idx: e0 && !e0.dead ? idx : -1, holding: true }; c.conc = id; cb.actionUsed = true;
        say('Ты удерживаешь «' + sp.name + '» (концентрация): сорвётся с пальцев, когда враг начнёт действовать в пределах ' + ZN.spellRange(id) + ' фт.'); ZN.note(cb, 'герой удерживал заклинание'); return ok(); }
      var wi = typeof arg === 'number' ? arg : Math.max(0, E.weapons(c).findIndex(function (w) { return w.eq; })), w = E.weapons(c)[wi], inf = ZN.weaponInfo(w);
      cb.ready = { kind: 'attack', w: wi, idx: -1 }; cb.actionUsed = true; say('Ты готовишь удар (' + (inf.name || 'кулаки') + '): ' + (inf.melee ? 'сработает, когда враг подойдёт вплотную.' : 'выстрел сорвётся, когда враг в пределах дальности начнёт действовать.')); return ok(); }
    case 'search': {
      if (!needA()) return no('Действие уже потрачено.'); cb.actionUsed = true; var hid = alive(cb).filter(function (x) { return x.hidden; });
      var chk = E.check(c, { skill: 'perception', dc: hid.length ? Math.max.apply(null, hid.map(function (x) { return x.stealthDC || 12; })) : 10, hearing: true });
      if (!hid.length) { log(cb, 'sys', 'Ты осматриваешь поле боя: все враги на виду.', chk); return ok([chk]); }
      var found = hid.filter(function (x) { return chk.total >= (x.stealthDC || 12); }); found.forEach(function (x) { x.hidden = false; });
      log(cb, found.length ? 'sys' : 'miss', found.length ? 'Ты замечаешь: ' + found.map(function (x) { return x.name + ' (' + ZN.NAMES[ZN.z(x)] + ')'; }).join(', ') + '.' : 'Тьма молчит — никого не видно.', chk); return ok([chk]); }
    case 'help': return no('Помочь некому: ты сражаешься один. (Помощь союзнику появится, когда у героя будут спутники в бою.)');
    case 'object': if (!needA()) return no('Действие уже потрачено.'); cb.actionUsed = true; say('Ты тратишь действие на предмет: ' + (arg || 'возишься со снаряжением') + '.'); return ok();
    case 'grapple': case 'shove': {
      if (cb.actionUsed) return no('Действие уже потрачено.'); var e = ZN.adjTarget(st, idx); if (!e) return no();
      if (ZN.z(e) !== 0 || e.edge) { if (!ZN.approach(st, cb.enemies.indexOf(e), true) || ZN.z(e) !== 0 || e.edge) return no('Чтобы ' + (kind === 'grapple' ? 'схватить' : 'толкнуть') + ' ' + e.name + ', нужно быть вплотную.'); }
      if (ZN.sizeOf(e) > ZN.heroSize(c) + 1) return no(e.name + ' слишком велик для этого.');
      if (kind === 'grapple' && ZN.dragged(e)) return no(e.name + ' уже в захвате.');
      var ch = ZN.contest(st, e, kind === 'grapple' ? 'Захват' : 'Толчок'); ZN.useAttack(cb); cb.hidden = false;
      if (!ch.success) { log(cb, 'miss', e.name + ' вырывается из твоих рук.', ch); return ok([ch]); }
      if (kind === 'grapple') { CL.addEC(e, 'grappled'); e.grappledBy = 'pc'; log(cb, 'hit', 'Ты хватаешь ' + e.name + ': скорость 0, никуда не денется.', ch); ZN.note(cb, 'герой схватил ' + e.name); }
      else if (arg === 'push') { e.zone = 1; e.edge = false; if (ZN.dragged(e)) { CL.delEC(e, 'grappled'); e.grappledBy = null; } log(cb, 'hit', 'Ты отталкиваешь ' + e.name + ' — теперь ' + ZN.NAMES[1] + '.', ch); ZN.note(cb, 'герой оттолкнул ' + e.name); }
      else { CL.addEC(e, 'prone'); log(cb, 'hit', 'Ты сбиваешь ' + e.name + ' с ног.', ch); ZN.note(cb, 'герой сбил с ног ' + e.name); }
      return ok([ch]); }
    case 'escape': {
      if (!ZN.has(c, 'grappled') && !ZN.has(c, 'restrained')) return no('Тебя никто не держит.'); if (!needA()) return no('Действие уже потрачено.'); cb.actionUsed = true;
      var sk = E.skillMod(c, 'acrobatics') > E.skillMod(c, 'athletics') ? 'acrobatics' : 'athletics', ec = E.check(c, { skill: sk, dc: c.grappleDC || 12 });
      if (ec.success) { E.delCond(c, 'grappled'); E.delCond(c, 'restrained'); c.grappledBy = null; cb.speed = ZN.speed(c); cb.move = Math.max(0, cb.speed - cb.moved); log(cb, 'sys', 'Ты вырываешься!', ec); } else log(cb, 'miss', 'Хватка не поддаётся.', ec); return ok([ec]); }
    case 'dropconc': return ZN.dropConc(st, 'ты отпускаешь заклинание') ? { rolls: [], acted: false } : no('Ты ни на чём не концентрируешься.');
    case 'auto': if (cb.auto[arg] !== undefined) { cb.auto[arg] = !cb.auto[arg]; say('Авто-реакция «' + ({ shield: 'Щит', counter: 'Контрзаклинание', rebuke: 'Адское возмездие', oa: 'Атака по возможности' })[arg] + '»: ' + (cb.auto[arg] ? 'вкл' : 'выкл') + '.'); } return { rolls: [], acted: false };
  }
  return no();
};
// hide needs cover or distance; off-hand needs a light weapon attack first; area features respect zones
var _feature = C.feature;
ZN.NEAR_F = { turnUndead: 1, spores: 0, unholy: 1, pyre: 1, hush: 1, intim: 1, presence: 2 };
C.feature = function (st, f, idx) { var c = st.pc, cb = ZN.ensure(st); if (!cb) return _feature(st, f, idx);
  if (f === 'hide' || f === 'cunning_hide') { if (!cb.pcCover && !ZN.has(c, 'invisible') && alive(cb).some(function (x) { return ZN.z(x) === 0 && !ZN.incap(x) && !ZN.has(x, 'blinded'); })) { log(cb, 'sys', 'Спрятаться негде: враг вплотную, а ты на виду. Отступи или укройся.'); return []; }
    var wasB = cb.bonusUsed, r = _feature(st, f, idx); if (f === 'hide' && CL.lv(c, 'rogue') < 2) { cb.bonusUsed = wasB; cb.actionUsed = true; } if (cb.hidden) { var lr = r.filter(function (x) { return x.kind === 'check'; })[0]; cb.hideDC = lr ? lr.total : 12; } return r; }
  if (f === 'offhand') { var oh = c.inv.filter(function (x) { return x.eq && x.slot === 'off'; })[0], li = ZN.weaponInfo(oh); if (!cb.lightAtk || !li.light) { log(cb, 'sys', 'Атака второй рукой — бонусным действием и только после удара лёгким оружием вплотную, когда во второй руке тоже лёгкое оружие.'); return []; } }
  if (ZN.NEAR_F[f] !== undefined) { var lim = ZN.NEAR_F[f], _al = C.alive; C.alive = function (cb2) { return _al(cb2).filter(function (x) { return ZN.z(x) <= lim; }); }; try { return _feature(st, f, idx); } finally { C.alive = _al; } }
  return _feature(st, f, idx); };
var _use = C.useItem;
C.useItem = function (st, invIdx, idx) { var c = st.pc, cb = ZN.ensure(st), it = c.inv[invIdx], d = it && R.ITEMS[it.id]; if (d && d.kind === 'throw') { var e = C.targetOk(cb, idx); if (e && ZN.z(e) >= 3) { log(cb, 'sys', d.name + ' так далеко не добросить.'); return []; } } return _use(st, invIdx, idx); };
// ---- turn flow helpers for UI and bots ----
ZN.bonusLeft = function (st) { var c = st.pc, cb = st.combat; return !cb.bonusUsed && (c.res.secondWind || (c.cls === 'rogue' && c.lvl >= 2)) || !!c.res.actionSurge || (!cb.bonusUsed && CL.bonusLeft(st)); };
ZN.shouldEnd = function (st) { var c = st.pc, cb = st.combat; if (!cb || cb.over || !cb.actionUsed) return false; if (ZN.bonusLeft(st)) return false;
  if (cb.move >= ZN.COST[0] && c.hp > 0 && ZN.speed(c) > 0 && alive(cb).some(function (e) { return ZN.z(e) > 0; })) return false; return true; };
ZN.canHit = function (st, e, w) { var c = st.pc, info = ZN.weaponInfo(w || E.equipped(c, 'weapon')), z = ZN.z(e); if (info.melee) return (z === 0 && ZN.dist(e) <= info.reach) || (info.thrown && ZN.FT[z] <= info.range[1]); return ZN.FT[z] <= info.range[1]; };
// bot helper: get into position for a weapon (melee) or spell attack; dashes with the action when the target is too far
ZN.botPrep = function (st, idx, opt) { var c = st.pc, cb = ZN.ensure(st); if (!cb || cb.over) return idx; opt = opt || {}; var e = cb.enemies[idx];
  if (opt.spell) { var sp1 = R.SPELLS[opt.spell] || {}, adj = alive(cb).some(function (x) { return ZN.z(x) === 0 && !ZN.incap(x); });
    if (adj && !sp1.melee && ZN.AREA[opt.spell] !== 'cone' && (sp1.t === 'attack' || (sp1.aoe && (ZN.AREA[opt.spell] || 'sphere') === 'sphere')) && c.hp > c.hpMax * 0.6 && alive(cb).filter(function (x) { return ZN.z(x) === 0; }).length === 1 && cb.move >= ZN.COST[0]) ZN.retreat(st, true);
    var rg = ZN.spellRange(opt.spell); var inR = alive(cb).filter(function (x) { return ZN.dist(x) <= rg; }); if (e && ZN.dist(e) <= rg) return idx; if (inR.length) return cb.enemies.indexOf(inR[0]); if (e) ZN.approach(st, idx, true); return idx; }
  var w = opt.w, info = ZN.weaponInfo(w || E.equipped(c, 'weapon')); var ok2 = alive(cb).filter(function (x) { return ZN.canHit(st, x, w); }); if (e && ZN.canHit(st, e, w)) return idx; if (ok2.length) return cb.enemies.indexOf(ok2[0]);
  if (info.melee && e) { if (!ZN.approach(st, idx, true) && !cb.actionUsed) { ZN.act(st, 'dash', idx); ZN.approach(st, idx, true); if (ZN.z(e) !== 0) ZN.approach(st, idx, true); } }
  return idx; };
ZN.botHide = function (st) { var c = st.pc, cb = ZN.ensure(st); if (!cb || cb.hidden) return; var adj = alive(cb).some(function (x) { return ZN.z(x) === 0 && !ZN.incap(x); }); if (adj && !cb.pcCover && cb.move >= 5) ZN.takeCover(st, 2); };
// ---- labels for the UI and the master ----
ZN.condList = function (x) { var out = []; (x.cond || []).forEach(function (k) { var nm = R.CONDITIONS[k] || k; if (k === 'exhausted') nm += ' ' + ZN.exh(x); out.push(nm); }); return out; };
ZN.chipHtml = function (st, e) { var z = ZN.z(e); return '<span class="zchip z' + z + '">' + ZN.NAMES[z] + (z === 0 && e.edge ? ' 10фт' : '') + '</span>' + (e.cover ? '<span class="zchip zc">½ укр.</span>' : '') + (e.hidden ? '<span class="zchip zh">скрыт</span>' : '') + (e.reacted ? '<span class="zchip zr">реакц.✗</span>' : ''); };
ZN.statusHtml = function (st) { var c = st.pc, cb = st.combat, dot = function (used, lab, t) { return '<span class="zs ' + (used ? 'u' : 'a') + '" title="' + t + '">' + lab + (used ? '○' : '●') + '</span>'; };
  var conc = c.conc ? (R.SPELLS[c.conc] || { name: c.conc }).name : '', cs = ZN.condList(c);
  return '<div class="zst" id="zst">' + dot(cb.actionUsed, 'Действ.', 'Действие') + dot(cb.bonusUsed, 'Бонус', 'Бонусное действие') + dot(cb.reactUsed, 'Реакц.', 'Реакция') + '<span class="zs" id="zmove">⇆ ' + cb.move + '/' + cb.speed + ' фт</span>' + (conc ? '<span class="zs zcn">◎ ' + esc(conc) + '</span>' : '') + (cb.pcCover ? '<span class="zs">⛨ ' + (cb.pcCover >= 5 ? '¾' : '½') + '</span>' : '') + (cb.disengaged ? '<span class="zs">отход</span>' : '') + (cb.ready ? '<span class="zs">⌛ готов</span>' : '') + (cs.length ? '<span class="zs zcd">' + esc(cs.join(', ')) + '</span>' : '') + '</div>'; };
G.C.HELP = 'В бою пиши, что делаешь: «атакую мечом второго зомби», «подхожу к гулю», «отступаю», «осторожно отхожу», «рывок», «прячусь за колонну», «держу заклинание огненный шар», «готовлю удар», «ищу спрятавшихся», «хватаю бандита», «сбиваю с ног», «вырываюсь», «встаю», «кастую огненный шар», «пью зелье лечения», «уклоняюсь», «второе дыхание», «убеждаю их сдаться», «бегу прочь», «конец хода».';
// ---- typed commands ----
var _typed = C.typed;
C.typed = function (st, text, dflt) {
  var c = st.pc, cb = ZN.ensure(st), t = String(text || '').toLowerCase().replace(/ё/g, 'е'); if (!cb) return _typed(st, text, dflt);
  if (C.playerDown(st)) return _typed(st, text, dflt);
  var tgt = C.findTarget(st, text, dflt), R2 = function (r) { return r; };
  var spellIn = function () { var list = c.cantrips.concat(c.spells); return list.filter(function (s) { return C.mentions(text, R.SPELLS[s].name, C.GENERIC); })[0]; };
  if (/(держу|удерживаю|придерживаю|готовлю|подготавлива|наготове|жду,? когда|как только)/.test(t) && !/(конец хода)/.test(t)) { var s0 = spellIn(); if (s0 || /заклинан|чары|заклят/.test(t)) { var sid = s0 || c.cantrips.concat(c.spells).filter(function (s) { var sp = R.SPELLS[s]; return (sp.t === 'attack' || sp.t === 'save') && C.canCast(c, s); })[0]; if (!sid) { log(cb, 'sys', 'Нечего удерживать.'); return { rolls: [], acted: false }; } return ZN.act(st, 'ready', tgt, 'spell:' + sid); } return ZN.act(st, 'ready', tgt); }
  if (/(отпуска\S* (заклинан|концентрац)|сбрасываю концентрац|прекращаю концентрац)/.test(t)) return ZN.act(st, 'dropconc', tgt);
  if (/(вырыва|высвобожда|освобожда)/.test(t) && (ZN.has(c, 'grappled') || ZN.has(c, 'restrained'))) return ZN.act(st, 'escape', tgt);
  if (/(^|\s)(встаю|поднимаюсь|вскакиваю)/.test(t) && E.hasCond(c, 'prone')) return ZN.act(st, 'stand', tgt);
  if (/(помогаю|помочь союзник)/.test(t)) return ZN.act(st, 'help', tgt);
  var coverW = /(укрыти|укрываюсь|укроюсь|за колонн|за стен|за ящик|за камен|за дерев|за угол|за повозк|за бочк|за валун|за телег|за опрок|за алтар|за щит из)/.test(t);
  if (coverW) { var lvl = /(стен|угол|угл|валун|полностью|за алтар)/.test(t) ? 5 : 2, took = ZN.act(st, 'cover', tgt, lvl); var rolls0 = [];
    if (/(пряч|спряч|скрыва|затаи)/.test(t) && !cb.hidden) { var hb = CL.lv(c, 'rogue') >= 2 ? !cb.bonusUsed : !cb.actionUsed; if (hb) rolls0 = C.feature(st, 'hide', tgt); }
    return { rolls: rolls0, acted: took.acted || rolls0.length > 0 }; }
  if (/(осторожно отхож|осторожно отступа|выхожу из ближнего|разрываю контакт|отхожу,? не подставляясь|отступаю,? не подставляясь|^отход$|^отхожу осторожно)/.test(t)) { var d0 = ZN.act(st, 'disengage', tgt); if (!d0.acted) return d0; ZN.retreat(st); return d0; }
  if (/(рывок|рывком|во весь дух|со всех ног|ускоряюсь|мчусь)/.test(t)) { var r1 = ZN.act(st, 'dash', tgt); if (r1.acted && /(к |на |вперед)/.test(t)) ZN.approach(st, tgt, true); else if (r1.acted && /(назад|прочь|от )/.test(t)) ZN.retreat(st); return r1; }
  if (/(подхож|подойду|подбега|сближа|приближа|иду к|бегу к|двигаюсь к|шагаю к|подступа|рвусь к|кидаюсь к|бросаюсь к|наступаю на|вплотную к|подкрадыва)/.test(t) && !/(атак|бью|ударяю|рублю|колю|стреля)/.test(t)) return ZN.approach(st, tgt) ? { rolls: [], acted: true } : { rolls: [], acted: false };
  if (/(отступа|отхожу|отбега|пячусь|отодвига|разрываю дистанц|увеличиваю дистанц|отпрыгива|отскакива)/.test(t)) return ZN.retreat(st) ? { rolls: [], acted: true } : { rolls: [], acted: false };
  if (/(ищу|высматрива|осматрива\S* (поле|зал|тени)|прислушива|выискива)/.test(t)) return ZN.act(st, 'search', tgt);
  if (/(толка|оттолк|сбиваю с ног|сбить с ног|валю|опрокидыва|подсекаю)/.test(t)) return ZN.act(st, 'shove', tgt, /оттолк|отталк/.test(t) ? 'push' : 'prone');
  if (/(хватаю|захват|схватить|обхватыва|сграбаст|вцепляюсь|беру в захват)/.test(t) && !/(зель|склянк|флакон|оружи|меч|щит)/.test(t)) return ZN.act(st, 'grapple', tgt);
  if (/(второй рукой|левой рукой|вторым клинком|вторым кинжалом)/.test(t)) { if (cb.bonusUsed) { log(cb, 'sys', 'Бонусное действие в этом ходу уже потрачено.'); return { rolls: [], acted: false }; } var rr = C.feature(st, 'offhand', tgt); return { rolls: rr, acted: rr.length > 0 }; }
  if (/(дергаю|открываю|закрываю|поджигаю|зажигаю|гашу|переворачиваю стол|опрокидываю стол|режу веревк)/.test(t)) return ZN.act(st, 'object', tgt, String(text).slice(0, 60));
  return _typed(st, text, dflt);
};
})();
