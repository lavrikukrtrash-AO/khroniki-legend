// a6zzzzzzz_party: v0.6.3 companions from NPCs. Up to two adult NPCs walk with the hero: the master agrees for them with [COMPANION join="Имя"]
// (or sends one away with [COMPANION leave="Имя" why=".."]); the player can let one go at any time. In a fight the engine runs them by role
// (a guard shields, a hunter shoots, a healer raises the hero, a mage throws fire ...), enemies may strike them, a companion knocked out comes
// to after the fight (the engine never kills one: death is the master's story call). Rests heal them; stats grow with the hero's level.
(function () {
var C = G.C, ZN = G.ZN, E = G.E, R = G.R;
var PT = G.PT = {};
PT.MAX = 2;
PT.ROLES = {
  tank: { ru: 'защитник', icon: '🛡', hp: [12, 7], ac: 16, atk: 1, dice: 'd8', db: 2, reach: 'melee', type: 'рубящий', draw: 0.45, act: 'удар мечом' },
  bruiser: { ru: 'боец', icon: '⚒', hp: [11, 7], ac: 13, atk: 2, dice: 'd10', db: 3, reach: 'melee', type: 'дробящий', draw: 0.3, act: 'тяжёлый удар' },
  skirm: { ru: 'ловкач', icon: '🗡', hp: [8, 5], ac: 14, atk: 2, dice: 'd6', db: 3, reach: 'melee', type: 'колющий', draw: 0.2, sneak: true, act: 'удар ножом' },
  ranged: { ru: 'стрелок', icon: '🏹', hp: [8, 5], ac: 13, atk: 2, dice: 'd8', db: 2, reach: 'ranged', type: 'колющий', draw: 0.15, act: 'выстрел' },
  caster: { ru: 'маг', icon: '✦', hp: [6, 4], ac: 12, atk: 2, dice: 'd10', db: 0, reach: 'ranged', type: 'огонь', draw: 0.15, aoe: true, act: 'огненная стрела' },
  healer: { ru: 'лекарь', icon: '✚', hp: [8, 5], ac: 13, atk: 0, dice: 'd6', db: 1, reach: 'melee', type: 'дробящий', draw: 0.2, heals: 2, act: 'удар посохом' },
  zealot: { ru: 'воин веры', icon: '☩', hp: [10, 6], ac: 15, atk: 1, dice: 'd8', db: 2, reach: 'melee', type: 'рубящий', draw: 0.3, holy: true, act: 'удар во имя веры' },
  support: { ru: 'помощник', icon: '✋', hp: [7, 4], ac: 11, atk: 0, dice: 'd4', db: 1, reach: 'melee', type: 'дробящий', draw: 0.2, rally: true, act: 'удар' }
};
PT.KIND_ROLE = { guard: 'tank', smith: 'bruiser', bandit: 'bruiser', thief: 'skirm', rags: 'skirm', hunter: 'ranged', ferry: 'ranged', mage: 'caster', healer: 'healer', priest: 'healer', monk: 'healer', inquisitor: 'zealot', noble: 'support', merchant: 'support', apron: 'support', villager: 'support', scarf: 'support', king: 'support' };
PT.ROLE_RE = [[/(инквизит|храмовник|паладин|воин веры)/, 'zealot'], [/(страж|солдат|наёмни|наемни|воин|рыцар|дружинник|ветеран|капитан|командир|вожак|атаман|сотник|десятник)/, 'tank'], [/(охотни|лучни|следопыт|стрелок|стрелк|егер)/, 'ranged'],
  [/(^|[^а-яё])(маг|маги|магиня|колдун|колдунья|ведьма|ведьмак|чародей|чародейка|алхимик|чернокнижни[кц]а?)([^а-яё]|$)/, 'caster'], [/(лекар|травни|знахар|целител|жрец|жриц|священ|монах|монахин|послушни|сестра милосерд)/, 'healer'],
  [/(^|[^а-яё])(вор|воровка|воришка|карманни[кц]а?|контрабандист\S*|разбойни\S*|бандит\S*|убийца|лазутчи\S*)([^а-яё]|$)/, 'skirm'], [/(кузнец|грузчик|мясник|лесоруб|каменщик|кулачн)/, 'bruiser']];
PT.NO_RE = /(корол|королев|императ|князь|княгин|герцог|архиеписк|архидьякон)/;
PT.list = function (st) { return Array.isArray(st.party) ? st.party : (st.party = []); };
PT.up = function (st) { return PT.list(st).filter(function (m) { return !m.down && m.hp > 0; }); };
PT.find = function (st, name) { var al = G.NP.alias(String(name || '')); if (!al) return null; return PT.list(st).filter(function (m) { return m.alias === al || (m.world && m.world === String(name)) || G.NP.alias(m.name) === al || (al.length >= 3 && G.NP.alias(m.name).indexOf(al) === 0); })[0] || null; };
PT.prof = function (L) { return 2 + Math.floor((Math.max(1, L) - 1) / 4); };
// numbers from the role and the hero's level (they grow together); keeps hp in step when the maximum grows
PT.calc = function (st, m) {
  var L = (st.pc && st.pc.lvl) || 1, r = PT.ROLES[m.role] || PT.ROLES.support, max = r.hp[0] + r.hp[1] * (L - 1), n = 1 + (L >= 5 ? 1 : 0) + (L >= 11 ? 1 : 0);
  if (m.max && max > m.max && !m.down) m.hp += max - m.max; m.max = max; if (m.hp > max) m.hp = max;
  return { max: max, ac: r.ac + (L >= 8 ? 1 : 0), atk: 2 + PT.prof(L) + r.atk, dmg: n + r.dice + (r.db + Math.floor(L / 4) ? '+' + (r.db + Math.floor(L / 4)) : ''), L: L, r: r };
};
PT.roleFor = function (kind, roleText) { var t = G.NP.lc ? G.NP.lc(roleText || '') : String(roleText || '').toLowerCase(); for (var i = 0; i < PT.ROLE_RE.length; i++) if (PT.ROLE_RE[i][0].test(t)) return PT.ROLE_RE[i][1]; return PT.KIND_ROLE[kind] || 'support'; };
// who is meant by a name: a world NPC, someone the hero knows (the master's cast, minor names) or a new person the master has just named
PT.who = function (st, name) {
  name = String(name || '').replace(/["«»]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); if (name.length < 2) return null;
  var nid = G.P.npc(name); if (nid) { var n = G.W.npcs[nid]; return { name: n.name, role: n.role || '', alias: G.NP.alias(n.name), world: nid, adult: !!n.adult, age: n.age || 0 }; }
  var al = G.NP.alias(name), kn = G.NP.known(st).filter(function (e) { return e.alias === al || (al.length >= 3 && e.alias.indexOf(al) === 0); })[0];
  if (kn) return { name: kn.name, role: kn.role || '', alias: kn.alias, age: kn.age || ((st.minor || {})[kn.name] || {}).age || 0 };
  return { name: name, role: '', alias: al, age: ((st.minor || {})[name] || {}).age || 0, fresh: true };
};
PT.canJoin = function (st, w, age) {
  if (!w) return { ok: false, why: 'не понял, кто' };
  if (PT.find(st, w.name)) return { ok: false, why: 'уже идёт с героем' };
  var a = age || w.age || 0; if ((w.world && !w.adult) || (a && a < 18)) return { ok: false, why: 'спутником может стать только взрослый' };
  if (st.pc && G.NP.alias(st.pc.name) === w.alias) return { ok: false, why: 'это сам герой' };
  if (PT.list(st).length >= PT.MAX) return { ok: false, why: 'с героем уже двое спутников' };
  var p = G.NP.get(st, { name: w.name, role: w.role }); if (p.none) return { ok: false, why: 'спутником может стать только взрослый человек' };
  if (p.hx && p.hx.ghost) return { ok: false, why: 'призраки не уходят в дорогу' };
  if (PT.NO_RE.test(G.NP.lc ? G.NP.lc(w.role + ' ' + w.name) : (w.role + ' ' + w.name).toLowerCase()) || (p.outfit && p.outfit.kind === 'king')) return { ok: false, why: 'правители не бросают свои дела ради странствий' };
  return { ok: true, p: p };
};
PT.join = function (st, w, roleOver) {
  var chk = PT.canJoin(st, w); if (!chk.ok) return { ok: false, why: chk.why };
  var p = chk.p, kind = p.outfit ? p.outfit.kind : '', role = PT.ROLES[roleOver] ? roleOver : PT.roleFor(kind, w.role);
  var m = { alias: w.alias, name: w.name, world: w.world || '', role: role, kind: kind, g: p.gender || 'm', hp: 1, max: 0, down: false, since: st.turn || 0, heals: PT.ROLES[role].heals || 0, rally: PT.ROLES[role].rally ? 1 : 0 };
  PT.calc(st, m); m.hp = m.max; PT.list(st).push(m);
  G.NP.markMet(st, w.name, w.role || PT.ROLES[role].ru);
  if (Array.isArray(st.journal)) st.journal.push({ t: 'npc', s: 'Спутник: ' + w.name + ' (' + PT.ROLES[role].ru + ')' });
  return { ok: true, m: m };
};
PT.leave = function (st, name, why) {
  var m = PT.find(st, name); if (!m) return null; st.party = PT.list(st).filter(function (x) { return x !== m; });
  if (Array.isArray(st.journal)) st.journal.push({ t: 'npc', s: 'Спутник ушёл: ' + m.name + (why ? ' — ' + why : '') });
  return m;
};
// the player lets a companion go from the menu: gone at once, the master hears about it on the next turn
PT.dismiss = function (st, name) {
  var m = PT.leave(st, name, 'герой отпустил'); if (!m) return null; var g = st.pc || {};
  if (Array.isArray(st.history)) st.history.push({ role: 'user', content: '[ДВИЖОК] ' + G.GN.f(g, 'Герой отпустил', 'Героиня отпустила', 'Герой отпустил') + ' спутника: ' + m.name + ' больше не идёт с ' + G.GN.f(g, 'ним', 'ней', 'ним') + '. Отыграй прощание коротко, если оно уместно.' });
  if (Array.isArray(st.log)) st.log.push({ t: 'sys', s: '👣 ' + m.name + ' больше не идёт с тобой.' });
  return m;
};
// [COMPANION join="Имя" role=tank age=..] / [COMPANION leave="Имя" why=".."]
PT.parseTag = function (st, a, p0, out) {
  var join = a.join || a.add || a.присоединить || a.вступить || a.принять || '', leave = a.leave || a.remove || a.уходит || a.уйти || a.прочь || '';
  if (!join && !leave && p0) join = p0;
  if (join) { var w = PT.who(st, join), chk = PT.canJoin(st, w, G.P.int(a.age || a.возраст, 0)); if (!chk.ok) { out.rejected.push('COMPANION: ' + (w ? w.name : join) + ' — ' + chk.why); return null; }
    var ro = String(a.role || a.роль || '').toLowerCase(); return { k: 'companion', op: 'join', name: w.name, role: w.role, alias: w.alias, world: w.world || '', adult: w.adult, age: w.age, fresh: !!w.fresh, ro: PT.ROLES[ro] ? ro : '' }; }
  if (leave) { var m = PT.find(st, leave); if (!m) { out.rejected.push('COMPANION: «' + String(leave).slice(0, 40) + '» не идёт с героем'); return null; } return { k: 'companion', op: 'leave', name: m.name, why: String(a.why || a.причина || '').slice(0, 80) }; }
  out.rejected.push('COMPANION: нужно join="Имя" или leave="Имя"'); return null;
};
PT.applyTag = function (st, e, ch, rej) {
  if (e.op === 'join') { var r = PT.join(st, { name: e.name, role: e.role, alias: e.alias, world: e.world, adult: e.adult, age: e.age, fresh: e.fresh }, e.ro); if (!r.ok) { (rej || []).push('COMPANION: ' + e.name + ' — ' + r.why); return; } ch.push('спутник: ' + e.name + ' (' + PT.ROLES[r.m.role].ru + ') идёт с тобой'); return; }
  if (e.op === 'leave') { var m = PT.leave(st, e.name, e.why); if (m) ch.push('спутник ушёл: ' + m.name + (e.why ? ' (' + e.why + ')' : '')); }
};
// ---------------------------------------------------------------- combat
var log = function (cb, t, s) { C.log(cb, t, s); };
var zOf = function (e) { return ZN && ZN.z ? ZN.z(e) : 0; };
PT.target = function (st, m, r) {
  var cb = st.combat, al = C.alive(cb); if (!al.length) return null;
  var ok = function (e) { return r.reach === 'ranged' || zOf(e) <= 1; };
  var T = G.UI && typeof G.UI.tgt === 'number' ? cb.enemies[G.UI.tgt] : null; if (T && !T.dead && !T.fled && ok(T)) return T;
  var near = al.filter(ok); if (!near.length) return null;
  near.sort(function (x, y) { return (zOf(x) - zOf(y)) * (r.reach === 'ranged' ? 0 : 1) || x.hp - y.hp; }); return near[0];
};
PT.actOne = function (st, m) {
  var cb = st.combat, c = st.pc, s = PT.calc(st, m), r = s.r, L = s.L;
  // the healer: raise the fallen hero, or bind the wounds of a badly hurt one
  if (r.heals && m.heals > 0 && !c.dead && (c.hp <= 0 || c.hp < c.hpMax * 0.4)) {
    var down = c.hp <= 0, got = E.heal(c, G.roll('1d8').total + 2 + Math.floor(L / 2)); m.heals--;
    if (down && c.hp > 0 && E.delCond) E.delCond(c, 'unconscious');
    log(cb, 'heal', m.name + (down ? ' поднимает тебя на ноги' : ' перевязывает твои раны') + ': +' + got + ' хитов.'); return;
  }
  if (r.rally && m.rally > 0 && c.hp > 0 && c.hp < c.hpMax * 0.6) { var t = G.d(6) + L; if (t > (c.temp || 0)) c.temp = t; m.rally--; log(cb, 'heal', m.name + ' прикрывает тебя и подбадривает: ' + t + ' временных хитов.'); return; }
  // the mage: once a fight, fire on a crowd (from the hero's 5th level)
  var cbx = cb.pt = cb.pt || {};
  if (r.aoe && L >= 5 && !cbx[m.alias + ':aoe']) { var by = {}; C.alive(cb).forEach(function (e) { var z = zOf(e); (by[z] = by[z] || []).push(e); }); var best = Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, y) { return y.length - x.length; })[0];
    if (best && best.length >= 2) { cbx[m.alias + ':aoe'] = 1; var dc = 8 + PT.prof(L) + 3, dmg = G.roll(Math.min(8, 1 + Math.floor(L / 2)) + 'd6').total, hits = [];
      best.forEach(function (e) { var sv = G.d(20) + C.enemyMod(e, 'dex'), d = sv >= dc ? Math.floor(dmg / 2) : dmg; C.hitEnemy(st, e, d, 'огонь'); hits.push(e.name + ' ' + d); });
      log(cb, 'hit', m.name + ' — огненный шар: ' + hits.join(', ') + ' (спасбросок Ловкости СЛ ' + dc + ', половина при успехе).'); C.checkEnd(st); return; } }
  var e = PT.target(st, m, r); if (!e) { log(cb, 'sys', m.name + ' держится рядом с тобой: враги слишком далеко.'); return; }
  var d = G.d(20), tot = d + s.atk, crit = d === 20, hit = d !== 1 && (crit || tot >= e.ac);
  if (!hit) { log(cb, 'miss', m.name + ' — ' + r.act + ' (' + e.name + '): промах (' + tot + ' против КД ' + e.ac + ').'); return; }
  var dmg2 = G.roll(s.dmg, crit).total, extra = '', mon = R.MONSTERS[e.key] || {};
  if (r.sneak && L >= 3 && zOf(e) === 0) { var sn = G.roll(Math.ceil(L / 4) + 'd6', crit).total; dmg2 += sn; extra = ', удар в спину +' + sn; }
  if (r.holy && (mon.undead || mon.fiend)) { var hv = G.roll('1d6', crit).total; dmg2 += hv; extra = ', свет веры +' + hv; }
  var dealt = C.hitEnemy(st, e, dmg2, r.type);
  log(cb, 'hit', (crit ? 'КРИТ! ' : '') + m.name + ' — ' + r.act + ' (' + e.name + '): ' + dealt + ' урона' + extra + ' (' + tot + ' против КД ' + e.ac + ').');
  C.checkEnd(st);
};
PT.act = function (st) { var cb = st.combat; if (!cb || cb.over) return; PT.up(st).forEach(function (m) { if (!cb.over && !st.pc.dead) PT.actOne(st, m); }); };
// an enemy attack aimed at the companion instead of the hero
PT.hitMember = function (st, e, a, m, ranged) {
  var cb = st.combat, s = PT.calc(st, m), d = G.d(20), tot = d + (Number(a[1]) || 0), crit = d === 20, hit = d !== 1 && (crit || tot >= s.ac);
  if (!hit) { log(cb, 'enemy', e.name + ' — ' + a[0] + (ranged ? ' (издалека)' : '') + ' по спутнику (' + m.name + '): промах (' + tot + ' против КД ' + s.ac + ').'); return; }
  var dmg = G.roll(a[2] || '1d6', crit).total; m.hp -= dmg;
  log(cb, 'enemy', (crit ? 'КРИТ! ' : '') + e.name + ' — ' + a[0] + ' по спутнику (' + m.name + '): ' + dmg + ' урона (' + tot + ' против КД ' + s.ac + ').');
  if (m.hp <= 0) { m.hp = 0; m.down = true; log(cb, 'hurt', m.name + ' падает без сознания.'); }
};
var _et = C.enemyTurn;
C.enemyTurn = function (st) {
  if (st && st.combat && !st.combat.over && PT.list(st).length) { try { PT.act(st); } catch (x) { if (G.DEBUG) throw x; } if (st.combat.over) return; }
  return _et.apply(this, arguments);
};
if (ZN && ZN.enemyAttack) {
  var _ea = ZN.enemyAttack;
  ZN.enemyAttack = function (st, e, a, o) {
    var up = st && st.combat ? PT.up(st) : [];
    if (!up.length || !a || (a[4] && String(a[4]).indexOf('save:') === 0) || st.pc.hp <= 0) return _ea.apply(this, arguments);
    var tot = 0; up.forEach(function (m) { tot += (PT.ROLES[m.role] || PT.ROLES.support).draw; });
    if (G.rng() >= Math.min(0.6, tot)) return _ea.apply(this, arguments);
    var x = G.rng() * tot, m = up[up.length - 1]; for (var i = 0; i < up.length; i++) { x -= (PT.ROLES[up[i].role] || PT.ROLES.support).draw; if (x <= 0) { m = up[i]; break; } }
    PT.hitMember(st, e, a, m, !!(o && o.ranged));
  };
}
var _st = C.start;
C.start = function (st) { PT.list(st).forEach(function (m) { var r = PT.ROLES[m.role] || PT.ROLES.support; m.heals = r.heals || 0; m.rally = r.rally ? 1 : 0; PT.calc(st, m); }); return _st.apply(this, arguments); };
var _fin = C.finish;
C.finish = function (st) {
  var party = PT.list(st).slice(), r = _fin.apply(this, arguments);
  if (party.length && r) { var parts = party.map(function (m) { var was = m.down; if (m.down) { m.down = false; m.hp = Math.max(1, m.hp); } return m.name + (was ? ' — был' + (m.g === 'f' ? 'а' : '') + ' без сознания, приходит в себя (1 хит)' : ' — ' + m.hp + '/' + m.max + ' хитов'); });
    r.summary += ' Спутники: ' + parts.join('; ') + '.'; if (st.lastCombat) st.lastCombat.summary = r.summary; }
  return r;
};
// ---------------------------------------------------------------- rest, the master's view, saves
PT.rest = function (st, long) { PT.list(st).forEach(function (m) { PT.calc(st, m); if (long) { m.hp = m.max; m.down = false; } else { m.hp = Math.min(m.max, m.hp + Math.ceil(m.max / 2)); m.down = false; } }); };
var _ap = G.P.apply;
G.P.apply = function (st, v) { var res = _ap.apply(this, arguments); try { ((v && v.apply) || []).forEach(function (e) { if (e && e.k === 'rest') PT.rest(st, e.kind === 'long'); }); } catch (x) { } return res; };
PT.say = function (st) { return PT.list(st).map(function (m) { PT.calc(st, m); return m.name + ' (' + PT.ROLES[m.role].ru + ', хиты ' + m.hp + '/' + m.max + (m.down ? ', без сознания' : '') + ')'; }); };
var _state = G.PR.state;
G.PR.state = function (st) {
  var s = _state.apply(this, arguments); if (!PT.list(st).length) return s;
  try { var o = JSON.parse(s); o.спутники = PT.say(st); o.спутники_правило = 'идут с героем по своей воле; их голоса и характер ведёшь ты; уходят по сюжету через [COMPANION leave]'; return JSON.stringify(o); } catch (x) { return s; }
};
PT.sanitize = function (st) {
  if (!Array.isArray(st.party)) { st.party = []; return; }
  var seen = {};
  st.party.forEach(function (m) { if (m && typeof m === 'object' && typeof m.name === 'string') m.name = m.name.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f]/g, '').trim(); });
  st.party = st.party.filter(function (m) { if (!m || typeof m !== 'object' || typeof m.name !== 'string' || !m.name.trim()) return false; var al = G.NP.alias(m.name); if (seen[al]) return false; seen[al] = 1; return true; }).slice(0, PT.MAX).map(function (m) {
    var o = { alias: G.NP.alias(m.name), name: String(m.name).slice(0, 40), world: typeof m.world === 'string' && G.W.npcs[m.world] ? m.world : '', role: PT.ROLES[m.role] ? m.role : 'support', kind: typeof m.kind === 'string' ? m.kind.slice(0, 16) : '', g: m.g === 'f' ? 'f' : m.g === 'n' ? 'n' : 'm', hp: Math.max(0, Math.floor(+m.hp || 0)), max: Math.max(1, Math.floor(+m.max || 1)), down: !!m.down, since: Math.max(0, Math.floor(+m.since || 0)), heals: 0, rally: 0 };
    var r = PT.ROLES[o.role]; o.heals = r.heals || 0; o.rally = r.rally ? 1 : 0; if (st.pc) PT.calc(st, o); if (o.hp > o.max) o.hp = o.max; if (o.hp <= 0 && !o.down) o.hp = 1; return o;
  });
};
})();
