// c0zzzzzzz_party: v0.6.3 companions in the UI — «Спутники» on the sheet and in «Журнал → Знакомые», «Позвать с собой» on an NPC card,
// «Отпустить» on a companion, a strip with their hit points in combat.
(function () {
var esc = G.esc;
G.UI.partyBox = function (st, compact) {
  var L = G.PT ? G.PT.list(st) : []; if (!L.length && compact) return '';
  var h = '<h3>Спутники</h3>';
  if (!L.length) return h + '<p class="muted" style="font-size:.85em">Спутников нет. С тобой могут пойти до двух взрослых знакомых: нажми «Позвать с собой» на карточке ниже или просто предложи это в разговоре — решать будет сам человек.</p>';
  return h + L.map(function (m) {
    G.PT.calc(st, m); var r = G.PT.ROLES[m.role], pct = Math.max(0, Math.round(m.hp / m.max * 100));
    return '<div class="card" style="display:flex;gap:10px;align-items:center;padding:8px"><div style="flex:0 0 48px">' + G.NP.svg(st, { name: m.name }, 48) + '</div><div style="flex:1;min-width:0"><b>' + esc(m.name) + '</b> <span class="muted" style="font-size:.85em">' + r.icon + ' ' + esc(r.ru) + '</span>' +
      '<div style="height:6px;background:#2a2228;border-radius:3px;margin:5px 0 3px;overflow:hidden"><div style="height:100%;width:' + pct + '%;background:' + (m.down ? '#55404a' : pct < 40 ? '#a0402a' : '#6a8a4a') + '"></div></div>' +
      '<span class="muted" style="font-size:.8em">' + (m.down ? 'без сознания' : 'хиты ' + m.hp + '/' + m.max) + ' · КД ' + G.PT.calc(st, m).ac + (G.NP.ageOf && G.NP.ageOf(st, { name: m.name }) ? ' · ' + esc(G.NP.ageText(G.NP.ageOf(st, { name: m.name }))) : '') + '</span></div>' +
      (st.combat ? '' : '<button class="btn small ghost" data-ptleave="' + esc(m.alias) + '">Отпустить</button>') + '</div>';
  }).join('');
};
// «Знакомые»: companions on top, an invite button on every card where it is possible
var _tab = G.UI.npcTab;
G.UI.npcTab = function (st) { return G.UI.partyBox(st, false) + '<h3>Знакомые</h3>' + _tab.apply(this, arguments); };
var _card = G.UI.npcCard;
G.UI.npcCard = function (e) {
  var h = _card.apply(this, arguments), st = G.UI.st; if (!st || !G.PT || st.combat) return h;
  var inP = G.PT.find(st, e.name); if (inP) return h.replace(/<\/div><\/div>$/, '<div style="margin-top:6px"><span class="chip good">идёт с тобой</span></div></div></div>');
  var w = G.PT.who(st, e.name), chk = G.PT.canJoin(st, w); if (!chk.ok) return h;
  return h.replace(/<\/div><\/div>$/, '<div style="margin-top:6px"><button class="btn small" data-ptinvite="' + esc(e.alias) + '" data-ptname="' + esc(e.name) + '">Позвать с собой</button></div></div></div>');
};
// one delegated handler for both buttons, wherever they are shown
document.addEventListener('click', function (ev) {
  var b = ev.target && ev.target.closest ? ev.target.closest('[data-ptleave],[data-ptinvite]') : null; if (!b) return; ev.stopPropagation(); var st = G.UI.st; if (!st) return;
  if (b.dataset.ptleave) { var m = G.PT.dismiss(st, b.dataset.ptleave); if (m) { G.UI.toast(m.name + ' больше не идёт с тобой'); G.DM.autosave(st); } G.UI.closeModals(); G.UI.renderGame(); return; }
  if (b.dataset.ptinvite) { var nm = b.dataset.ptname || b.dataset.ptinvite; G.UI.closeModals(); G.UI.send('Зову с собой: «' + nm + ', пойдёшь со мной в путь? Будь моим спутником.»'); }
}, true);
// combat: who fights beside the hero
var _rc = G.UI.renderCombat;
G.UI.renderCombat = function () {
  _rc.apply(this, arguments); var st = G.UI.st, cb = st && st.combat, b = document.getElementById('bottom'); if (!cb || cb.over || !b || !G.PT || !G.PT.list(st).length) return;
  var tt = b.querySelector('.tt'); if (!tt || b.querySelector('.ptstrip')) return;
  tt.insertAdjacentHTML('afterend', '<div class="ptstrip" style="display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 4px;font-size:.8em">' + G.PT.list(st).map(function (m) { var r = G.PT.ROLES[m.role]; return '<span class="chip' + (m.down ? ' bad' : '') + '">' + r.icon + ' ' + esc(m.name) + ' ' + (m.down ? '— без сознания' : m.hp + '/' + m.max) + '</span>'; }).join('') + '</div>');
};
})();
