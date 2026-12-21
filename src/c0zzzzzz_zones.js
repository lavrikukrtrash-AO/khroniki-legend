// c0zzzzzz_zones: v0.6.1 combat UI for zones — zone chips per enemy, action/bonus/reaction/movement/concentration/conditions row, movement and extra-action buttons (fits 360px).
(function () {
var $ = function (s) { return document.querySelector(s); };
G.UI.zMore = false;
var css = '.zchip{display:inline-block;font-size:.72em;padding:0 5px;margin-left:3px;border-radius:8px;border:1px solid #3c3445;background:#18151c;color:#d6cfc2;white-space:nowrap}.zchip.z0{background:#5a0d12;border-color:#a31d26}.zchip.z1{background:#29242f}.zchip.z2{background:#2d1f39}.zchip.z3{background:#222222}.zchip.zh{background:#2a2040}.zchip.zc{background:#252c22}.zchip.zr{opacity:.7}' +
  '.zst{display:flex;flex-wrap:wrap;gap:4px;font-size:.78em;margin:4px 0}.zst .zs{padding:1px 6px;border-radius:8px;background:#18151c;border:1px solid #342d3c;white-space:nowrap}.zst .zs.u{opacity:.5}.zst .zs.a{color:#d0c4ac}.zst .zcn{color:#d1b2ec}.zst .zcd{color:#ff8a92;white-space:normal}' +
  '.zmv{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:5px}.zmv button,.zmore button{background:#16131a;color:#d6cfc2;border:1px solid #3c3445;border-radius:6px;min-height:40px;font-size:.82em;padding:4px;min-width:0;overflow:hidden;text-overflow:ellipsis}.zmore{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:5px}.zmore button.on{border-color:#cfc3aa}';
var styled = false;
G.ZN.moveHtml = function (st) { var c = st.pc, cb = st.combat, Z = G.ZN, al = G.C.alive(cb), t = cb.enemies[G.UI.tgt] || al[0];
  if (Z.incap(c)) return '<div class="zmv"><span class="muted" style="grid-column:span 4;font-size:.85em">Ты не можешь действовать в этот ход.</span></div>';
  var b = function (z, label, dis, extra) { return '<button data-z="' + z + '"' + (extra || '') + (dis ? ' disabled' : '') + '>' + label + '</button>'; };
  var near = t && Z.z(t) === 0 && !t.edge, prone = G.E.hasCond(c, 'prone'), move = cb.move, act = !cb.actionUsed, rogue2 = G.CL.lv(c, 'rogue') >= 2, wind = G.CL.lv(c, 'monk') >= 2 && (c.res.ki || 0) > 0 && !cb.bonusUsed;
  var row = b('approach', '⟶ Ближе', !t || near || move <= 0) + b('retreat', '⟵ Назад', move <= 0) + (prone ? b('stand', 'Встать', move < Math.ceil(cb.speed / 2)) : b('cover', '⛨ Укрытие', cb.pcCover >= 2 || move < 5)) + b('more', G.UI.zMore ? 'Ещё ▴' : 'Ещё ▾');
  var more = '';
  if (G.UI.zMore) {
    var m = [];
    if (act) { m.push(b('dash', 'Рывок')); m.push(b('disengage', 'Отход')); m.push(b('grapple', 'Захват')); m.push(b('shove', 'Сбить с ног')); m.push(b('push', 'Оттолкнуть')); m.push(b('ready', 'Подготовить')); m.push(b('search', 'Поиск')); }
    if ((rogue2 && !cb.bonusUsed) || wind) { m.push(b('bdash', 'Рывок (бонус)')); m.push(b('bdis', 'Отход (бонус)')); }
    if (G.ZN.has(c, 'grappled') || G.ZN.has(c, 'restrained')) m.push(b('escape', 'Вырваться', !act));
    if (cb.pcCover < 5) m.push(b('cover5', '⛨ Укрытие ¾', move < 5));
    m.push(b('help', 'Помощь'));
    if (c.conc) m.push(b('dropconc', 'Отпустить концентрацию'));
    var au = cb.auto || {}, tg = function (k, lab) { return '<button data-z="auto" data-k="' + k + '" class="' + (au[k] ? 'on' : '') + '">' + lab + ': ' + (au[k] ? 'авто' : 'выкл') + '</button>'; };
    if (c.spells.indexOf('shield') >= 0) m.push(tg('shield', 'Щит')); if (c.spells.indexOf('counterspell') >= 0) m.push(tg('counter', 'Контрзакл.')); if (c.spells.indexOf('hellish_rebuke') >= 0 || c.res.rebuke !== undefined) m.push(tg('rebuke', 'Возмездие')); m.push(tg('oa', 'Удар вдогонку'));
    more = '<div class="zmore" id="zmore">' + m.join('') + '</div>';
  }
  return '<div class="zmv" id="zmv">' + row + '</div>' + more; };
var _rc = G.UI.renderCombat;
G.UI.renderCombat = function () {
  _rc(); var st = G.UI.st, cb = st && st.combat, b = $('#bottom'); if (!cb || cb.over || !b || !G.ZN) return; G.ZN.ensure(st);
  if (!styled) { var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); styled = true; }
  b.querySelectorAll('.enemy[data-t]').forEach(function (d) { var e = cb.enemies[+d.dataset.t]; if (!e || e.dead || e.fled) return; var nm = d.querySelector(":scope > div > div"); if (nm) nm.insertAdjacentHTML('beforeend', ' ' + G.ZN.chipHtml(st, e)); });
  var tt = b.querySelector('.tt'); if (tt) tt.insertAdjacentHTML('afterend', G.ZN.statusHtml(st));
  var cbn = b.querySelector('.cbtn'); if (cbn && !G.C.playerDown(st)) cbn.insertAdjacentHTML('afterend', G.ZN.moveHtml(st));
  var c = st.pc;
  var done = async function (res, isAction) { G.UI.renderGame(false); var rolls = (res && res.rolls) || []; if (rolls.length) { await G.DICE.show(rolls[0], { fast: true }); if (rolls.some(function (r) { return r.success; })) G.AUD.hit(); } if (isAction) G.UI.combatStep(); else { G.UI.renderTop(); G.UI.renderCombat(); } };
  b.querySelectorAll('[data-z]').forEach(function (x) { x.onclick = function () { var z = x.dataset.z, T = G.UI.tgt;
    if (z === 'more') { G.UI.zMore = !G.UI.zMore; return G.UI.renderCombat(); }
    if (z === 'ready') { var list = [['Удар, когда враг подойдёт / начнёт действовать', 'attack']]; c.cantrips.concat(c.spells).forEach(function (s) { var sp = G.R.SPELLS[s]; if ((sp.t === 'attack' || sp.t === 'save' || sp.t === 'control' || sp.t === 'auto') && G.C.canCast(c, s)) list.push(['Удержать: ' + sp.name, 'spell:' + s]); }); return G.UI.pick('Что подготовить?', list, function (v) { done(G.ZN.act(st, 'ready', T, v === 'attack' ? undefined : v), true); }); }
    var map = { approach: ['approach'], retreat: ['retreat'], cover: ['cover', 2], cover5: ['cover', 5], stand: ['stand'], dash: ['dash'], disengage: ['disengage'], bdash: ['dash', 'bonus'], bdis: ['disengage', 'bonus'], grapple: ['grapple'], shove: ['shove', 'prone'], push: ['shove', 'push'], search: ['search'], help: ['help'], escape: ['escape'], dropconc: ['dropconc'], auto: ['auto', x.dataset.k] };
    var mm = map[z]; if (!mm) return; var res = G.ZN.act(st, mm[0], T, mm[1]); var isAct = ['dash', 'disengage', 'grapple', 'shove', 'search', 'escape'].indexOf(z) >= 0 || z === 'approach' || z === 'retreat';
    done(res, isAct && res.acted); }; });
};
})();
