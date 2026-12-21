// c0zzzzzzzzzzzz_craft: v0.6.6 the «⚒ Ремесло» screen — name the thing, describe it, choose what it is (or let the name decide),
// pick materials from the bag, take trophies (beasts and monsters of the last fight, bodies of adults who died lately), see the
// roll bonus, chances, the bonus cap and the properties the materials give; then the d20, and the finished thing with its quality,
// rarity and price. A «⚒ Ремесло» button on the sheet.
(function () {
var esc = G.esc, CR = G.CF, I = G.R.ITEMS;
G.R.SLOT_RU.head = 'Голова';
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var form = function () { if (!G.UI._cr || G.UI._cr.st !== G.UI.st) G.UI._cr = { st: G.UI.st, name: '', desc: '', type: '', base: '', sel: [] }; return G.UI._cr; };
var bases = function (kind) { return Object.keys(I).filter(function (k) { var d = I[k]; return d.kind === kind && !d.bonus && !d.rarity && !d.craft; }); };
var rarChip = function (r) { var R = G.R.RARITY[r] || G.R.RARITY.common; return '<span class="chip" style="color:' + R.col + ';border-color:' + R.col + '">' + esc(R.ru) + '</span>'; };
G.UI.craftSpec = function () { var f = form(), c = G.UI.st.pc; f.sel = f.sel.filter(function (it) { return c.inv.indexOf(it) >= 0; }); return { name: f.name, desc: f.desc, type: f.type, base: f.base, mats: f.sel.slice() }; };
G.UI.craftPrev = function (m) {
  var st = G.UI.st, f = form(), box = m && m.querySelector('[data-crprev]'), go = m && m.querySelector('#crGo'); if (!box) return;
  var sp = G.UI.craftSpec(), pv = CR.preview(st, sp), p = pv.plan, T = CR.T[p.type];
  var parts = [G.R.ABIL_RU[p.ab] + ' ' + G.sgn(p.am)]; if (p.prof) parts.push('мастерство ' + G.sgn(p.prof)); if (p.kit) parts.push('инструменты +' + p.kit); if (p.ms) parts.push('материалы +' + Math.min(3, p.ms)); if (p.ws) parts.push('мастерская убежища +' + p.ws);
  var h = '<div class="card" style="font-size:.86em"><b>Выйдет: ' + esc(T.ru) + '</b>' + (pv.baseName && p.type !== 'trinket' ? ' <span class="muted">(основа: ' + esc(pv.baseName.toLowerCase()) + ')</span>' : '') +
    '<div style="margin-top:4px">Ремесло: ' + esc(p.groupRu) + ' — d20 ' + G.sgn(p.mod) + ' <span class="muted">(' + esc(parts.join(', ')) + ')</span></div>' +
    '<div style="margin-top:4px">Шансы: добротно ' + pv.chance.good + '% · тонко ' + pv.chance.fine + '% · шедевр ' + pv.chance.master + '% · легенда ' + pv.chance.legend + '%</div>' +
    (CR.BONUS_TYPES.indexOf(p.type) >= 0 ? '<div style="margin-top:4px">Предел бонуса: ' + (p.maxBonus ? '+' + p.maxBonus : 'нет') + ' <span class="muted">(уровень героя и сила материалов' + (p.maxBonus < G.IS.maxBonus(st.pc.lvl) ? '; редкие материалы поднимут предел' : '') + ')</span></div>' : '') +
    (pv.fx.length ? '<div style="margin-top:4px">Свойства от материалов: ' + esc(pv.fx.join('; ')) + '</div>' : (sp.mats.length && ['potion', 'bomb', 'ammo', 'trinket'].indexOf(p.type) < 0 ? '<div class="muted" style="margin-top:4px">Материалы не дают особых свойств.</div>' : '')) +
    (p.human ? '<div style="margin-top:4px;color:#d9a0a0">Из человеческих останков: люди будут шарахаться, обычные торговцы дадут полцены.</div>' : '') +
    (pv.why ? '<div style="margin-top:6px;color:#e07a7a" data-crwhy>' + esc(cap(pv.why)) + '</div>' : '') + '</div>';
  box.innerHTML = h; if (go) go.disabled = !!pv.why;
};
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
G.UI.craft = function () {
  var st = G.UI.st, c = st && st.pc; if (!c) return; G.UI.closeModals && G.UI.closeModals();
  var f = form(), day = CR.day(st), sp = G.UI.craftSpec();
  if (st.combat) { G.UI.toast('В бою не до ремесла'); return; }
  var tsel = '<select id="crType" style="width:100%"><option value="">— по названию —</option>' + CR.ORDER.map(function (t) { return '<option value="' + t + '"' + (f.type === t ? ' selected' : '') + '>' + esc(cap(CR.T[t].ru)) + '</option>'; }).join('') + '</select>';
  var bk = f.type === 'weapon' ? 'weapon' : f.type === 'armor' ? 'armor' : '', bsel = bk ? '<select id="crBase" style="width:100%;margin-top:6px"><option value="">— основа по названию —</option>' + bases(bk).map(function (k) { return '<option value="' + k + '"' + (f.base === k ? ' selected' : '') + '>' + esc(I[k].name) + '</option>'; }).join('') + '</select>' : '';
  var mats = c.inv.map(function (it, i) { if (it.quest) return ''; var on = f.sel.indexOf(it) >= 0;
    return '<label class="invrow" style="display:flex;gap:8px;align-items:flex-start;padding:6px 2px;border-bottom:1px solid #28232e;cursor:pointer"><input type="checkbox" data-crmat="' + i + '"' + (on ? ' checked' : '') + ' style="margin-top:4px">' +
      '<span style="flex:1"><span style="color:' + G.UI.rarCol(it) + '">' + esc(G.N.itemName(it)) + '</span>' + (it.qty > 1 ? ' ×' + it.qty : '') + (it.eq ? ' <span class="chip good">надето</span>' : '') + (it.tr ? ' <span class="chip">трофей</span>' : '') + '<br><span class="muted" style="font-size:.78em">' + esc(G.N.statLine(it)) + '</span></span></label>'; }).join('');
  var fresh = CR.freshList(st), corpses = CR.corpses(st), troph = '';
  fresh.forEach(function (e) { troph += '<div style="margin:6px 0"><b style="font-size:.88em">' + esc(e.name) + '</b> <span class="muted" style="font-size:.78em">повержен сегодня</span><br>' + e.parts.map(function (p) { return '<button class="btn small" data-crtake="mon:' + esc(e.key) + ':' + esc(p) + '" style="margin:3px 4px 0 0;padding:2px 9px;min-height:0;font-size:.82em">' + esc(p) + '</button>'; }).join('') + '</div>'; });
  corpses.forEach(function (e) { troph += '<div style="margin:6px 0"><b style="font-size:.88em">† ' + esc(e.name) + '</b> <span class="muted" style="font-size:.78em">' + ((st.day || 1) - (e.rec.day || 0) ? 'умер(ла) ' + ((st.day || 1) - (e.rec.day || 0)) + ' дн. назад' : 'умер(ла) сегодня') + '</span><br>' + e.parts.map(function (p) { return '<button class="btn small" data-crtake="npc:' + esc(e.key) + ':' + p[0] + '" style="margin:3px 4px 0 0;padding:2px 9px;min-height:0;font-size:.82em">' + esc(p[1]) + '</button>'; }).join('') + '</div>'; });
  var html = note('Сделай что угодно из того, что несёшь: назови вещь, опиши её и выбери материалы. Бросок d20 + ремесло + материалы решает качество; материалы дают свойства, редкость и цену. Готовая вещь ляжет в сумку — её можно носить или продать. Работ сегодня: ' + day.n + '/' + (CR.perDay ? CR.perDay(st) : CR.PER_DAY) + '.') +
    '<label class="muted" style="font-size:.8em">Что сделать</label><input type="text" id="crName" maxlength="48" value="' + esc(f.name) + '" placeholder="Например: шлем из черепа поверженного врага" style="width:100%;margin-bottom:6px">' +
    '<label class="muted" style="font-size:.8em">Как выглядит (необязательно)</label><textarea id="crDesc" maxlength="220" rows="2" placeholder="Описание вещи" style="width:100%;margin-bottom:6px">' + esc(f.desc) + '</textarea>' +
    '<label class="muted" style="font-size:.8em">Что это</label>' + tsel + bsel +
    '<h3 style="margin:12px 0 4px">Материалы</h3>' + (mats || note('Сумка пуста.')) +
    '<h3 style="margin:12px 0 4px">Трофеи</h3>' + (troph ? note('Сними с поверженных то, что пойдёт в дело. Части тел людей — скверна и гнев их товарищей. Интимные части тел и останки детей мастерская не берёт.') + troph : note('Трофеи появятся после победы в бою (в тот же день) и с тел взрослых, умерших за последние ' + CR.CORPSE_DAYS + ' дня.')) +
    '<div data-crprev style="margin-top:10px"></div>' +
    '<div class="row" style="gap:8px;margin-top:8px"><button class="btn red" id="crGo" style="flex:1">⚒ Создать</button><button class="btn" id="crNo" style="flex:1">Закрыть</button></div>';
  var m = G.UI.modal('⚒ Ремесло', html); m.classList.add('crafting');
  var upd = function () { G.UI.craftPrev(m); };
  m.querySelector('#crName').oninput = function () { f.name = this.value; upd(); };
  m.querySelector('#crDesc').oninput = function () { f.desc = this.value; upd(); };
  m.querySelector('#crType').onchange = function () { f.type = this.value; f.base = ''; G.UI.craft(); };
  if (m.querySelector('#crBase')) m.querySelector('#crBase').onchange = function () { f.base = this.value; upd(); };
  m.querySelectorAll('[data-crmat]').forEach(function (b) { b.onchange = function () { var it = c.inv[+b.dataset.crmat]; if (!it) return; var k = f.sel.indexOf(it); if (b.checked && k < 0) f.sel.push(it); if (!b.checked && k >= 0) f.sel.splice(k, 1); upd(); }; });
  m.querySelectorAll('[data-crtake]').forEach(function (b) { b.onclick = function () {
    var p = b.dataset.crtake.split(':'), src = p[0], key = p[1], part = p.slice(2).join(':');
    var doIt = function () { var r = CR.take(st, src, key, part); if (!r.ok) { G.UI.toast(r.why); return; } f.sel.push(r.it); r.chips.slice(1).forEach(function (s) { st.log.push({ t: 'sys', s: s }); }); G.DM.autosave(st); G.UI.toast(r.chips[0]); G.UI.renderTop && G.UI.renderTop(); G.UI.craft(); };
    if (src === 'npc') { var cp = CR.corpses(st).filter(function (e) { return e.key === key; })[0], fct = cp && CR.npcFaction(cp.rec.id), pp = cp && cp.parts.filter(function (x) { return x[0] === part; })[0];
      G.UI.confirm('Взять с тела: ' + (cp ? cp.name : '') + ' — ' + (pp ? pp[1] : part) + '? Это осквернение: скверна +2' + (fct && G.FW && !G.FW.gone(st, fct) ? ', «' + G.FW.name(fct) + '» не простят' : '') + '.', doIt); }
    else doIt(); }; });
  m.querySelector('#crNo').onclick = function () { m.remove(); };
  m.querySelector('#crGo').onclick = function () { G.UI.craftGo(); };
  upd();
  return m;
};
G.UI.craftGo = async function () {
  var st = G.UI.st, f = form(), sp = G.UI.craftSpec(), why = CR.check(st, sp); if (why) { G.UI.toast(cap(why)); return; }
  var r = CR.make(st, sp); if (!r.ok) { G.UI.toast(cap(r.why)); return; }
  f.sel = []; if (!r.ruined) { f.name = ''; f.desc = ''; }
  G.DM.autosave(st); G.UI.closeModals && G.UI.closeModals(); G.UI.renderTop && G.UI.renderTop(); G.UI.renderGame && G.UI.renderGame();
  if (G.DICE && G.DICE.show && !G.UI.noDice) { try { await G.DICE.show({ kind: 'check', die: r.roll.d, dice: [r.roll.d], adv: 0, mod: r.roll.mod, total: r.roll.total, dc: 10, success: !r.ruined && r.q !== 'crude', label: 'Ремесло: ' + sp.name.slice(0, 30) }); } catch (e) {} }
  G.UI.craftResult(r);
};
G.UI.craftResult = function (r) {
  var st = G.UI.st, c = st.pc;
  if (r.ruined) { var m0 = G.UI.modal('⚒ Не вышло', '<p>Работа испорчена: бросок ' + r.roll.d + ' ' + G.sgn(r.roll.mod) + ' = ' + r.roll.total + '. Материалы пропали.</p><div class="row" style="gap:8px"><button class="btn" id="crMore" style="flex:1">Ещё работа</button><button class="btn" id="crOk" style="flex:1">Готово</button></div>'); m0.querySelector('#crMore').onclick = function () { G.UI.craft(); }; m0.querySelector('#crOk').onclick = function () { m0.remove(); }; return m0; }
  var it = r.it, inf = G.N.itemInfo(it), i = c.inv.indexOf(it), eq = G.IS.equipable(it);
  var h = '<div data-crdone class="card"><b style="color:' + G.UI.rarCol(it) + ';font-size:1.05em">' + esc(G.N.itemName(it)) + '</b>' + (it.qty > 1 ? ' ×' + it.qty : '') + '<div style="margin:6px 0">' + rarChip(it.rarity) + ' <span class="chip">' + esc(CR.QUAL[r.q].ru) + '</span> <span class="chip">цена ' + r.val + ' зол.</span></div>' +
    '<div class="muted" style="font-size:.84em">🎲 ' + r.roll.d + ' ' + G.sgn(r.roll.mod) + ' = ' + r.roll.total + (r.roll.d === 20 ? ' — natural 20!' : '') + '</div>' +
    (inf.what ? '<p style="font-size:.9em;margin:6px 0">' + esc(inf.what) + '</p>' : '') + '<ul style="font-size:.85em;margin:4px 0;padding-left:18px">' + inf.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' + (eq ? '<button class="btn red" id="crWear">Надеть</button>' : '') + '<button class="btn" id="crTell">В историю</button><button class="btn" id="crMore">Ещё работа</button><button class="btn" id="crOk">Готово</button></div>';
  var m = G.UI.modal('⚒ Готово', h);
  if (m.querySelector('#crWear')) m.querySelector('#crWear').onclick = function () { var k = c.inv.indexOf(it); var rr = k >= 0 ? G.IS.equip(c, k) : { ok: false, why: 'вещи нет' }; if (!rr.ok) { G.UI.toast(rr.why); return; } G.DM.autosave(st); G.UI.renderTop && G.UI.renderTop(); G.UI.toast('Надето: ' + G.N.itemName(it)); m.remove(); };
  m.querySelector('#crTell').onclick = function () { m.remove(); G.UI.send('Заканчиваю работу над «' + G.N.itemName(it).replace(/\s\+\d$/, '') + '» и смотрю, что вышло.'); };
  m.querySelector('#crMore').onclick = function () { G.UI.craft(); };
  m.querySelector('#crOk').onclick = function () { m.remove(); };
  return m;
};
// the sheet: «⚒ Ремесло» after «⚑ Фракции»
var _sh = G.UI.sheet;
G.UI.sheet = function () {
  var r = _sh.apply(this, arguments);
  try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || st.combat || m.querySelector('#bCraft')) return r;
    var at = m.querySelector('#bFw') || m.querySelector('#bDark') || m.querySelector('#bMx') || m.querySelector('#bWard') || m.querySelector('#bLook');
    if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bCraft" style="margin-top:8px">⚒ Ремесло</button>'); m.querySelector('#bCraft').onclick = function () { G.UI.craft(); }; }
  } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
})();
