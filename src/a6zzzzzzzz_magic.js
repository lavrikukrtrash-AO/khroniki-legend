// a6zzzzzzzz_magic: v0.6.3 the hero's own combat craft (the «Мастерская приёмов»):
//  · techniques — weapon combos for every class: an opener (feint / rush / sand in the eyes) + a finisher (power / trip / stun / push / disarm),
//    one weapon attack with the usual rules, spends the action and one use (uses come back on a short rest);
//  · custom spells — for casters: form, element, circle, rider; the damage budget follows the SRD spells of the same circle; they are real
//    spells (G.R.SPELLS ids 'cx_*') in the hero's list and spend slots like any other;
//  · signature magic — one unique gift for any class: its power grows with the level (as a spell of circle ceil(level/2), at most 5), it runs
//    on the ability the player picks and has its own uses per long rest.
// Everything is stored in c.mx and re-registered on load. Names are cleaned (no markup); the master sees the list in the state.
(function () {
var C = G.C, E = G.E, R = G.R, CL = G.CL, ZN = G.ZN;
var MX = G.MX = {};
MX.MAX_TECH = 4; MX.MAX_SPELLS = 3;
MX.OPEN = { none: ['без зачина', ''], feint: ['ложный выпад', 'удар с преимуществом'], rush: ['рывок', 'сначала сблизиться с целью вплотную'], sand: ['песок в глаза', 'цель ослеплена до конца своего хода (спасбросок Телосложения)'] };
MX.FIN = { power: ['сокрушительный удар', '+1к8 урона (+1к8 на 5-м, 10-м уровне)'], trip: ['подсечка', 'цель падает (спасбросок Силы)'], stun: ['оглушение', 'цель пропускает ход (спасбросок Телосложения)'], push: ['отбросить', 'цель отлетает на зону дальше'], disarm: ['выбить оружие', 'следующая атака цели — с помехой'] };
MX.ELEM = { fire: ['огонь', 'огненн'], cold: ['холод', 'ледян'], lightning: ['электричество', 'грозов'], acid: ['кислота', 'кислотн'], necrotic: ['некротика', 'мертвящ'], radiant: ['излучение', 'светоносн'], thunder: ['звук', 'громов'], force: ['силовое поле', 'силов'], poison: ['яд', 'ядовит'], psychic: ['психическая', 'разумн'] };
MX.SAVE = { fire: 'dex', acid: 'dex', lightning: 'dex', radiant: 'dex', force: 'dex', cold: 'con', necrotic: 'con', poison: 'con', thunder: 'con', psychic: 'wis' };
MX.FORM = { bolt: ['снаряд', 'атака заклинанием по одной цели издалека'], touch: ['касание', 'атака заклинанием вплотную, сильнее снаряда'], burst: ['всплеск', 'до трёх целей, спасбросок — половина урона'], mend: ['исцеление', 'лечит тебя'], ward: ['оберег', 'временные хиты'], veil: ['завеса', 'скрыться и уйти из боя'] };
MX.RIDER = { none: ['без довеска', ''], mark: ['метка', 'следующая атака по цели с преимуществом'], slow: ['замедление', 'цель вдвое медленнее до конца своего хода'], push: ['отбросить', 'цель отлетает на зону дальше'], blind: ['ослепить', 'цель ослеплена до конца своего хода'] };
MX.ABIL = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
MX.clean = function (s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f<>"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 32); };
MX.ensure = function (c) {
  var m = c.mx = c.mx && typeof c.mx === 'object' ? c.mx : {}; if (!Array.isArray(m.tech)) m.tech = []; if (!Array.isArray(m.spells)) m.spells = []; if (m.sig && typeof m.sig !== 'object') m.sig = null;
  c.res = c.res || {}; return m;
};
MX.techMax = function (c) { return 2 + Math.floor((Math.max(1, c.lvl || 1) - 1) / 4); };
MX.sigPower = function (c) { return Math.min(5, Math.ceil(Math.max(1, c.lvl || 1) / 2)); };
MX.sigMax = function (c) { var L = c.lvl || 1; return 1 + (L >= 5 ? 1 : 0) + (L >= 11 ? 1 : 0); };
MX.maxCircle = function (c) { var top = 0; (c.slots || []).forEach(function (n, i) { if (n !== undefined && i + 1 > top && (c.slotsMax ? c.slotsMax[i] : 1)) top = i + 1; }); if (c.pact && c.pact.lvl > top) top = c.pact.lvl; return Math.min(5, top); };
MX.canSpells = function (c) { return CL.isCaster(c) && MX.maxCircle(c) >= 1; };
// the SRD-shaped budget: a circle-L spell of each form
MX.def = function (s, L, sig) {
  var el = MX.ELEM[s.elem] ? s.elem : 'fire', type = MX.ELEM[el][0], rid = MX.RIDER[s.rider] ? s.rider : 'none', d = { name: s.name, lvl: L, mx: true, rider: rid === 'none' || rid === 'mark' ? '' : rid, cxForm: s.form, cxElem: el };
  var cut = rid === 'none' ? 0 : 1;
  if (s.form === 'bolt') { d.t = 'attack'; d.type = type; if (L === 0) { d.dmg = '1d10'; d.scale = !sig; } else d.dmg = Math.max(1, 1 + L - cut) + 'd10'; if (rid === 'mark') d.fx = 'marked'; }
  else if (s.form === 'touch') { d.t = 'attack'; d.melee = true; d.type = type; if (L === 0) { d.dmg = '1d12'; d.scale = !sig; } else d.dmg = Math.max(1, 2 + L - cut) + 'd10'; if (rid === 'mark') d.fx = 'marked'; }
  else if (s.form === 'burst') { d.t = 'save'; d.save = MX.SAVE[el] || 'dex'; d.half = true; d.aoe = 3; d.selfSafe = true; /* a shaped burst on the target's zone: never on the caster */ d.type = type; d.dmg = Math.max(1, 1 + 2 * Math.max(1, L) - 2 * cut) + 'd6'; if (rid === 'mark') d.rider = ''; }
  else if (s.form === 'mend') { d.t = 'heal'; d.heal = Math.max(1, L) + 'd8'; d.rider = ''; }
  else if (s.form === 'ward') { d.t = 'buff'; d.fx = 'mx_ward'; d.ward = 4 + 4 * Math.max(1, L); d.rider = ''; }
  else if (s.form === 'veil') { d.t = 'util'; d.fx = 'flee'; d.rider = ''; }
  return d;
};
MX.says = function (d, L) {
  var f = d.cxForm, el = MX.ELEM[d.cxElem] ? MX.ELEM[d.cxElem][0] : '';
  var core = f === 'mend' ? 'лечение ' + d.heal + ' + мод.' : f === 'ward' ? d.ward + ' временных хитов' : f === 'veil' ? 'скрыться и уйти из боя' : d.dmg + ' (' + el + ')' + (f === 'burst' ? ', до 3 целей, спасбросок ' + R.ABIL_RU[d.save] + ' — половина' : f === 'touch' ? ', вплотную' : ', издалека');
  var rd = d.fx === 'marked' ? 'метка' : d.rider ? MX.RIDER[d.rider][0] : '';
  return (L ? L + ' круг' : 'заговор') + ' · ' + MX.FORM[f][0] + ' · ' + core + (rd ? ' · ' + rd : '');
};
MX.hash = function (s) { var h = 7; for (var i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
MX.sigId = function (c) { return 'mx_sig_' + MX.hash(String(c.name || '') + '|' + ((c.mx && c.mx.sig && c.mx.sig.name) || '')); };
// put the hero's creations into the spell table and the spell lists (after a load, a level-up, before a fight)
MX.register = function (c) {
  if (!c) return; var m = MX.ensure(c), keep = {};
  m.spells.forEach(function (s) { var d = MX.def(s, s.lvl, false); R.SPELLS[s.id] = d; keep[s.id] = 1; var list = s.lvl === 0 ? c.cantrips : c.spells; if (Array.isArray(list) && list.indexOf(s.id) < 0) list.push(s.id); });
  ['spells', 'cantrips'].forEach(function (k) { if (Array.isArray(c[k])) c[k] = c[k].filter(function (id) { return id.indexOf('cx_') !== 0 || keep[id]; }); });
  if (m.sig) { var P = MX.sigPower(c), d = MX.def(m.sig, P, true); d.lvl = 0; d.scale = false; d.sig = true; d.name = m.sig.name; R.SPELLS[MX.sigId(c)] = d; }
  if (c.res.tech === undefined || c.res.tech > MX.techMax(c)) c.res.tech = Math.min(c.res.tech === undefined ? MX.techMax(c) : c.res.tech, MX.techMax(c));
  if (m.sig && (c.res.sig === undefined || c.res.sig > MX.sigMax(c))) c.res.sig = Math.min(c.res.sig === undefined ? MX.sigMax(c) : c.res.sig, MX.sigMax(c));
};
// ---------------------------------------------------------------- creation (validated; returns {ok, why})
MX.addTech = function (c, t) {
  var m = MX.ensure(c), name = MX.clean(t.name); if (m.tech.length >= MX.MAX_TECH) return { ok: false, why: 'приёмов уже ' + MX.MAX_TECH + ' — удали один' };
  if (name.length < 2) return { ok: false, why: 'дай приёму имя' }; if (!MX.OPEN[t.open] || !MX.FIN[t.fin]) return { ok: false, why: 'выбери зачин и добивание' };
  if (m.tech.some(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })) return { ok: false, why: 'приём с таким именем уже есть' };
  var x = { id: 't' + MX.hash(name + Date.now()), name: name, open: t.open, fin: t.fin }; m.tech.push(x); MX.register(c); return { ok: true, x: x };
};
MX.addSpell = function (c, s) {
  var m = MX.ensure(c), name = MX.clean(s.name), L = Math.floor(+s.lvl || 0); if (!MX.canSpells(c)) return { ok: false, why: 'свои заклинания создают только заклинатели' };
  if (m.spells.length >= MX.MAX_SPELLS) return { ok: false, why: 'своих заклинаний уже ' + MX.MAX_SPELLS + ' — удали одно' }; if (name.length < 2) return { ok: false, why: 'дай заклинанию имя' };
  if (!MX.FORM[s.form] || s.form === 'veil') return { ok: false, why: 'выбери форму' }; if (!MX.ELEM[s.elem] && s.form !== 'mend' && s.form !== 'ward') return { ok: false, why: 'выбери стихию' };
  if (L < 0 || L > MX.maxCircle(c)) return { ok: false, why: 'такого круга у тебя ещё нет' }; if (L === 0 && s.form !== 'bolt' && s.form !== 'touch') return { ok: false, why: 'заговором бывают только снаряд и касание' };
  if (L === 0 && m.spells.some(function (x) { return x.lvl === 0; })) return { ok: false, why: 'свой заговор может быть только один' };
  if (m.spells.concat(m.sig ? [m.sig] : []).some(function (x) { return x.name.toLowerCase() === name.toLowerCase(); }) || Object.keys(R.SPELLS).some(function (k) { return k.indexOf('cx_') !== 0 && R.SPELLS[k].name.toLowerCase() === name.toLowerCase(); })) return { ok: false, why: 'такое имя уже занято' };
  var x = { id: 'cx_' + MX.hash(c.name + '|' + name + '|' + Date.now()), name: name, form: s.form, elem: MX.ELEM[s.elem] ? s.elem : 'force', lvl: L, rider: MX.RIDER[s.rider] ? s.rider : 'none' };
  m.spells.push(x); MX.register(c); return { ok: true, x: x };
};
MX.setSig = function (c, s) {
  var m = MX.ensure(c), name = MX.clean(s.name); if (name.length < 2) return { ok: false, why: 'дай своей магии имя' }; if (!MX.FORM[s.form]) return { ok: false, why: 'выбери форму' };
  if (!MX.ELEM[s.elem] && ['mend', 'ward', 'veil'].indexOf(s.form) < 0) return { ok: false, why: 'выбери стихию' }; if (MX.ABIL.indexOf(s.abil) < 0) return { ok: false, why: 'выбери, откуда твоя сила (характеристика)' };
  if (m.spells.some(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })) return { ok: false, why: 'такое имя уже занято' };
  var first = !m.sig; m.sig = { name: name, form: s.form, elem: MX.ELEM[s.elem] ? s.elem : 'force', abil: s.abil, rider: MX.RIDER[s.rider] ? s.rider : 'none', desc: MX.clean(s.desc || '').slice(0, 32) };
  if (first) c.res.sig = MX.sigMax(c); MX.register(c); return { ok: true, x: m.sig };
};
MX.remove = function (c, kind, id) { var m = MX.ensure(c); if (kind === 'tech') m.tech = m.tech.filter(function (x) { return x.id !== id; }); if (kind === 'spell') m.spells = m.spells.filter(function (x) { return x.id !== id; }); if (kind === 'sig') m.sig = null; MX.register(c); };
// ---------------------------------------------------------------- combat
var log = function (cb, t, s, r) { C.log(cb, t, s, r); };
MX.dc = function (c) { return 8 + E.profB(c) + Math.max(E.abilMod(c, 'str'), E.abilMod(c, 'dex')); };
var save = function (e, abil, dc, bonus) { var m = R.MONSTERS[e.key] || {}, r = G.d(20) + C.enemyMod(e, abil) + (m.boss ? 2 : 0) + (bonus || 0); return { ok: r >= dc, r: r }; };
MX.rider = function (st, e, rd, src) {
  var cb = st.combat; if (!e || e.dead || e.fled || !rd) return;
  if (rd === 'push' && ZN) { var z = ZN.z(e); if (z < 2) { e.zone = z + 1; e.edge = false; log(cb, 'hit', src + ': ' + e.name + ' отлетает — ' + ZN.NAMES[e.zone] + '.'); } }
  if (rd === 'slow') { CL.addEC(e, 'slowed'); e.mxSlow = 1; log(cb, 'hit', src + ': ' + e.name + ' замедлен до конца своего хода.'); }
  if (rd === 'blind') { CL.addEC(e, 'blinded'); e.mxBlind = 1; log(cb, 'hit', src + ': ' + e.name + ' ослеплён до конца своего хода.'); }
};
MX.tech = function (st, tid, idx) {
  var c = st.pc, cb = st.combat, m = MX.ensure(c), t = m.tech.filter(function (x) { return x.id === tid; })[0]; if (!cb || cb.over || !t) return [];
  if (cb.actionUsed) { log(cb, 'sys', 'Действие уже потрачено — приём в следующем ходу.'); return []; }
  if ((c.res.tech || 0) <= 0) { log(cb, 'sys', 'Сил на приёмы не осталось — нужен короткий отдых.'); return []; }
  var e = cb.enemies[idx]; if (!e || e.dead || e.fled) { e = C.alive(cb).sort(function (a, b) { return (ZN ? ZN.z(a) - ZN.z(b) : 0); })[0]; if (!e) return []; }
  var i = cb.enemies.indexOf(e), dc = MX.dc(c), L = c.lvl || 1;
  log(cb, 'sys', '⚔ Приём «' + t.name + '»: ' + MX.OPEN[t.open][0] + ' → ' + MX.FIN[t.fin][0] + '.');
  if (t.open === 'rush' && ZN && ZN.z(e) > 0) { e.zone = 0; e.edge = false; log(cb, 'sys', 'Рывок: ты вплотную к цели — ' + e.name + '.'); }
  if (t.open === 'sand') { var s0 = save(e, 'con', dc); if (!s0.ok) MX.rider(st, e, 'blind', 'Песок в глаза'); else log(cb, 'miss', 'Песок в глаза: ' + e.name + ' успевает зажмуриться (' + s0.r + ' против СЛ ' + dc + ').'); }
  c.res.tech--;
  var hp0 = e.hp, rolls; cb.mxAdv = t.open === 'feint'; try { rolls = C.attack(st, i, 0) || []; } finally { cb.mxAdv = false; }
  var hit = e.hp < hp0 || e.dead;
  if (hit && !cb.over) {
    if (t.fin === 'power' && !e.dead) { var pd = G.roll((1 + Math.floor(L / 5)) + 'd8').total, dealt = C.hitEnemy(st, e, pd, 'физический'); log(cb, 'hit', 'Сокрушительный удар: ещё ' + dealt + ' урона.'); }
    if (t.fin === 'trip' && !e.dead) { var s1 = save(e, 'str', dc); if (!s1.ok) { CL.addEC(e, 'prone'); log(cb, 'hit', 'Подсечка: ' + e.name + ' падает (' + s1.r + ' против СЛ ' + dc + ').'); } else log(cb, 'miss', 'Подсечка: ' + e.name + ' устоял (' + s1.r + ' против СЛ ' + dc + ').'); }
    if (t.fin === 'stun' && !e.dead) { var s2 = save(e, 'con', dc); if (!s2.ok) { CL.addEC(e, 'stunned'); e.stunR = cb.round; log(cb, 'hit', 'Оглушение: ' + e.name + ' пропустит ход (' + s2.r + ' против СЛ ' + dc + ').'); } else log(cb, 'miss', 'Оглушение: ' + e.name + ' выдержал (' + s2.r + ' против СЛ ' + dc + ').'); }
    if (t.fin === 'push' && !e.dead) MX.rider(st, e, 'push', 'Отброс');
    if (t.fin === 'disarm' && !e.dead) { e.mxDis = 1; log(cb, 'hit', 'Выбить оружие: следующая атака — ' + e.name + ' с помехой.'); }
    C.checkEnd(st);
  } else if (!hit) log(cb, 'miss', 'Приём «' + t.name + '» не удался: удар не прошёл.');
  cb.actionUsed = true; cb.attacksLeft = 0; return rolls;
};
// signature magic: a circle-P spell on the chosen ability, its own uses
MX.withAbil = function (c, abil, fn) {
  var oA = E.spellAtk, oD = E.spellDC, oC = CL.castAbilFor;
  E.spellAtk = function (x) { return x === c ? E.profB(c) + E.abilMod(c, abil) : oA.apply(this, arguments); };
  E.spellDC = function (x) { return x === c ? 8 + E.profB(c) + E.abilMod(c, abil) : oD.apply(this, arguments); };
  CL.castAbilFor = function (x) { return x === c ? abil : oC.apply(this, arguments); };
  try { return fn(); } finally { E.spellAtk = oA; E.spellDC = oD; CL.castAbilFor = oC; }
};
MX.castSig = function (st, idx) {
  var c = st.pc, cb = st.combat, m = MX.ensure(c); if (!cb || cb.over || !m.sig) return [];
  if ((c.res.sig || 0) <= 0) { log(cb, 'sys', '«' + m.sig.name + '» молчит до долгого отдыха.'); return []; }
  MX.register(c); var id = MX.sigId(c), a0 = cb.actionUsed, b0 = cb.bonusUsed, rolls;
  log(cb, 'sys', '✦ ' + m.sig.name + '.');
  rolls = MX.withAbil(c, m.sig.abil, function () { return C.cast(st, id, idx) || []; });
  if ((cb.actionUsed && !a0) || (cb.bonusUsed && !b0) || cb.over || !st.combat) c.res.sig--;
  return rolls;
};
// riders and the ward on top of the normal cast
var _cast = C.cast;
C.cast = function (st, id, idx) {
  var sp = R.SPELLS[id], cb = st.combat; if (!sp || !sp.mx || !cb) return _cast.apply(this, arguments);
  var snap = cb.enemies.map(function (e) { return e.hp; }), a0 = cb.actionUsed, b0 = cb.bonusUsed, c = st.pc;
  var r = _cast.apply(this, arguments), did = (cb.actionUsed && !a0) || (cb.bonusUsed && !b0);
  if (did && sp.fx === 'mx_ward') { var tv = sp.ward; if (tv > (c.temp || 0)) c.temp = tv; log(cb, 'heal', sp.name + ': ' + tv + ' временных хитов.'); }
  if (did && sp.rider) cb.enemies.forEach(function (e, i) { if (e.hp < snap[i] && !e.dead) MX.rider(st, e, sp.rider, sp.name); });
  return r;
};
var _adv = C.advFor;
C.advFor = function (st, e) { var a = _adv.apply(this, arguments), cb = st.combat; if (cb && cb.mxAdv) return a < 0 ? 0 : 1; return a; };
var _eadv = CL.enemyAdv;
CL.enemyAdv = function (st, e, advs) { var r = _eadv.apply(this, arguments); if (e && e.mxDis) { advs.push(-1); e.mxDis = 0; } return r; };
if (ZN && ZN.enemyAct) { var _ea = ZN.enemyAct; ZN.enemyAct = function (st, e) { var r = _ea.apply(this, arguments); if (e) { if (e.mxBlind) { CL.delEC(e, 'blinded'); e.mxBlind = 0; } if (e.mxSlow) { CL.delEC(e, 'slowed'); e.mxSlow = 0; } } return r; }; }
var _cs = C.start; C.start = function (st) { if (st && st.pc) MX.register(st.pc); return _cs.apply(this, arguments); };
// ---------------------------------------------------------------- outside a fight
MX.spendSlot = function (c, L) { if (L <= 0) return true; var i = C.slotFor(c, L); if (i >= 0) { c.slots[i]--; return true; } if (c.pact && c.pact.cur > 0 && c.pact.lvl >= L) { c.pact.cur--; return true; } return false; };
// returns {ok, say (a line for the story), send (text for the master, if the effect needs the story), why}
MX.useOutside = function (st, kind, id) {
  var c = st.pc, m = MX.ensure(c), s, d, L, label; if (st.combat) return { ok: false, why: 'в бою — кнопками боя' };
  if (kind === 'sig') { s = m.sig; if (!s) return { ok: false, why: 'нет своей магии' }; if ((c.res.sig || 0) <= 0) return { ok: false, why: 'сила вернётся после долгого отдыха' }; L = MX.sigPower(c); d = MX.def(s, L, true); label = 'своя магия'; }
  else { s = m.spells.filter(function (x) { return x.id === id; })[0]; if (!s) return { ok: false, why: 'нет такого заклинания' }; L = s.lvl; d = MX.def(s, L, false); label = L ? 'своё заклинание ' + L + ' круга' : 'свой заговор'; if (!C.canCast(c, s.id)) return { ok: false, why: 'нет свободной ячейки ' + L + ' круга' }; }
  var spend = function () { if (kind === 'sig') c.res.sig--; else MX.spendSlot(c, L); };
  if (d.t === 'heal') { spend(); var mod = kind === 'sig' ? E.abilMod(c, s.abil) : E.abilMod(c, CL.castAbilFor(c, s.id)), got = E.heal(c, G.roll(d.heal).total + mod); return { ok: true, say: '✨ «' + s.name + '»: +' + got + ' хитов.' }; }
  if (d.t === 'buff' && d.fx === 'mx_ward') { spend(); if (d.ward > (c.temp || 0)) c.temp = d.ward; return { ok: true, say: '✨ «' + s.name + '»: ' + d.ward + ' временных хитов.' }; }
  spend();
  return { ok: true, send: 'Применяю «' + s.name + '» (' + label + ': ' + MX.says(d, kind === 'sig' ? L : L).replace(/^(\d+ круг|заговор) · /, '') + ').' };
};
// rests give the uses back
var _sr = E.shortRest; E.shortRest = function (c) { var r = _sr.apply(this, arguments); if (c && c.res) c.res.tech = MX.techMax(c); return r; };
var _lr = E.longRest; E.longRest = function (c) { var r = _lr.apply(this, arguments); if (c && c.res) { c.res.tech = MX.techMax(c); if (c.mx && c.mx.sig) c.res.sig = MX.sigMax(c); } return r; };
var _lu = E.levelUp; if (_lu) E.levelUp = function (c) { var r = _lu.apply(this, arguments); try { if (c && c.mx) MX.register(c); } catch (x) { } return r; };
// the master sees what the hero has made
MX.lines = function (c) {
  var m = MX.ensure(c), out = [];
  m.tech.forEach(function (t) { out.push('приём «' + t.name + '»: ' + MX.OPEN[t.open][0] + ' + ' + MX.FIN[t.fin][0]); });
  m.spells.forEach(function (s) { out.push('своё заклинание «' + s.name + '»: ' + MX.says(MX.def(s, s.lvl, false), s.lvl)); });
  if (m.sig) out.push('уникальная магия «' + m.sig.name + '» (' + R.ABIL_RU[m.sig.abil] + '): ' + MX.says(MX.def(m.sig, MX.sigPower(c), true), MX.sigPower(c)) + '; зарядов ' + (c.res.sig || 0) + '/' + MX.sigMax(c));
  return out;
};
var _state = G.PR.state;
G.PR.state = function (st) { var s = _state.apply(this, arguments), L = st.pc ? MX.lines(st.pc) : []; if (!L.length) return s; try { var o = JSON.parse(s); o.своя_магия = L; o.своя_магия_правило = 'это настоящие умения героя, созданные игроком: описывай их по имени и сути; в бою их считает движок'; return JSON.stringify(o); } catch (x) { return s; } };
MX.sanitize = function (c) {
  if (!c) return; var m = MX.ensure(c);
  m.tech = m.tech.filter(function (t) { return t && typeof t === 'object' && MX.OPEN[t.open] && MX.FIN[t.fin] && MX.clean(t.name).length >= 2; }).slice(0, MX.MAX_TECH).map(function (t) { return { id: String(t.id || 't' + MX.hash(t.name)).replace(/[^a-z0-9_]/gi, '').slice(0, 24) || 't0', name: MX.clean(t.name), open: t.open, fin: t.fin }; });
  m.spells = m.spells.filter(function (s) { return s && typeof s === 'object' && MX.FORM[s.form] && s.form !== 'veil' && /^cx_[a-z0-9]+$/.test(String(s.id)) && MX.clean(s.name).length >= 2; }).slice(0, MX.MAX_SPELLS).map(function (s) { return { id: s.id, name: MX.clean(s.name), form: s.form, elem: MX.ELEM[s.elem] ? s.elem : 'force', lvl: Math.max(0, Math.min(5, Math.floor(+s.lvl || 0))), rider: MX.RIDER[s.rider] ? s.rider : 'none' }; });
  if (m.sig) { var g = m.sig; m.sig = MX.FORM[g.form] && MX.clean(g.name).length >= 2 ? { name: MX.clean(g.name), form: g.form, elem: MX.ELEM[g.elem] ? g.elem : 'force', abil: MX.ABIL.indexOf(g.abil) >= 0 ? g.abil : 'cha', rider: MX.RIDER[g.rider] ? g.rider : 'none', desc: MX.clean(g.desc || '') } : null; }
  ['tech', 'sig'].forEach(function (k) { if (c.res[k] !== undefined) c.res[k] = Math.max(0, Math.floor(+c.res[k] || 0)); });
  MX.register(c);
};
})();
