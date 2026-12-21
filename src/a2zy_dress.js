// a2zy_dress: v0.6.3 clothes in play — wearing a style or an outfit item, item texts, the master's [OUTFIT] tag, an engine note for the master.
(function () {
G.R.KIND_RU.clothes = 'Одежда'; G.R.SLOT_RU.clothes = 'Одежда';
Object.keys(G.DR.INFO).forEach(function (k) { if (!G.R.ITEM_INFO[k]) G.R.ITEM_INFO[k] = G.DR.INFO[k]; });
var _stat = G.N.statLine;
G.N.statLine = function (it) { var d = G.IS.def(it); if (d && d.kind === 'clothes') { var w = (G.R.ITEM_INFO[it.id] || [])[0]; return 'одежда: ' + G.DR.name(d.style) + ' · ' + (w !== undefined ? w : 1) + ' фнт'; } return _stat.apply(this, arguments); };
G.DR.allowed = function (c, id) { return id === 'auto' || (!!G.DR.BY[id] && G.DR.owned(c, id)); };
G.DR.colOk = function (col) { return G.DR.COLS.some(function (x) { return x[0] === col; }); };
G.DR.isSpecial = function (id) { return !!(G.DR.BY[id] && G.DR.BY[id].item); };
var busy = false;
// put on a style (and optionally a colour). A special outfit is equipped from the bag; a plain style takes all outfit items off.
G.DR.wear = function (c, id, col) {
  if (!c) return { ok: false, why: 'нет героя' }; id = String(id || '');
  if (!G.DR.allowed(c, id)) return { ok: false, why: G.DR.BY[id] ? 'такого наряда нет в вещах' : 'неизвестная одежда' };
  var L = c.look = G.AP.norm(c.look, G.GN.of(c)), s = G.DR.BY[id], was = G.DR.cur(c, L);
  busy = true;
  try {
    if (s && s.item) {
      if (!G.DR.isSpecial(was)) c.dressPrev = { clothes: was, clothCol: L.clothCol };
      var idx = -1; c.inv.forEach(function (it, i) { if (idx < 0 && it.id === s.item) idx = i; }); if (idx >= 0 && !c.inv[idx].eq) G.IS.equip(c, idx, 'clothes');
    } else { c.inv.forEach(function (it) { var d = G.IS.def(it); if (d && d.kind === 'clothes' && it.eq) G.IS.unequip(c, it); }); c.dressPrev = null; }
    L.clothes = id; if (col !== undefined && col !== null && G.DR.colOk(col)) L.clothCol = col;
  } finally { busy = false; }
  return { ok: true, say: G.DR.say(c), name: G.DR.name(G.DR.cur(c, L), G.GN.of(c)) };
};
// the inventory's «Надеть» / «Снять» on an outfit item changes the clothes too
var _eq = G.IS.equip, _un = G.IS.unequip;
G.IS.equip = function (c, idx, slot) {
  var r = _eq.apply(this, arguments), it = c && c.inv && c.inv[idx], d = G.IS.def(it);
  if (r && r.ok && !busy && d && d.kind === 'clothes' && G.DR.BY[d.style]) { var L = c.look = G.AP.norm(c.look, G.GN.of(c)), was = G.DR.cur(c, L); if (!G.DR.isSpecial(was) && was !== d.style) c.dressPrev = { clothes: was, clothCol: L.clothCol }; L.clothes = d.style; }
  return r;
};
G.IS.unequip = function (c, it) {
  var d = G.IS.def(it), on = it && it.eq; _un.apply(this, arguments);
  if (!busy && on && d && d.kind === 'clothes' && c && c.look && c.look.clothes === d.style) { var p = c.dressPrev || {}; c.look.clothes = p.clothes && G.DR.allowed(c, p.clothes) ? p.clothes : 'auto'; if (p.clothCol && G.DR.colOk(p.clothCol)) c.look.clothCol = p.clothCol; c.dressPrev = null; }
};
// a note for the master on its next turn (one per change; a newer change replaces the unsent one)
G.DR.tell = function (st, s) {
  if (!st || !Array.isArray(st.history)) return; var t = '[ДВИЖОК] ' + G.GN.f(st.pc || {}, 'Герой переоделся', 'Героиня переоделась', 'Герой переоделся') + ': ' + s + '. Учитывай это в описаниях и в том, как ' + G.GN.f(st.pc || {}, 'его', 'её', 'его') + ' встречают.';
  var last = st.history[st.history.length - 1]; if (last && last.role === 'user' && /^\[ДВИЖОК\] Геро(й|иня) переодел/.test(last.content)) last.content = t; else st.history.push({ role: 'user', content: t });
};
// words -> style / colour (for the master's tag)
G.DR.match = function (s) {
  s = String(s || '').toLowerCase().replace(/ё/g, 'е').trim(); if (!s) return ''; if (G.DR.BY[s] || s === 'auto') return s;
  var hit = ''; G.DR.STYLES.forEach(function (x) { if (hit) return; [x.name, x.fname || ''].forEach(function (n) { n = n.replace(/ё/g, 'е'); if (n && (s.indexOf(n) >= 0 || (n.indexOf(s) >= 0 && s.length >= 4))) hit = x.id; }); });
  if (hit) return hit;
  var W = [[/знат|дворян|камзол|бархат/, 'noble'], [/священ|епитрахил|сутан/, 'vestments'], [/инквизи/, 'inquisitor'], [/страж|мундир|табард/, 'uniform'], [/ряс|паломн/, 'cassock'], [/лохмот|рвань/, 'rags'], [/охот/, 'hunter'], [/кафтан|дорожн/, 'coat'], [/фартук/, 'work'], [/мантия книж|книжн|учен/, 'scholar'], [/мант/, 'robe'], [/рыбац|речн/, 'river'], [/лекар/, 'healer'], [/тёмн|темн|неприметн|вор/, 'dark'], [/безрукав|разбой/, 'raider'], [/рубах|жилет|селян|крестьян/, 'peasant'], [/вязан|платье|туник/, 'tunic']];
  for (var i = 0; i < W.length; i++) if (W[i][0].test(s)) return W[i][1];
  return '';
};
G.DR.matchCol = function (s) {
  s = String(s || '').toLowerCase().replace(/ё/g, 'е').trim(); if (!s) return null; if (G.DR.colOk(s)) return s;
  var W = [[/уголь|темно-сер/, 'charcoal'], [/черн/, 'black'], [/сер/, 'grey'], [/небел|льнян|бел/, 'bone'], [/бур|корич/, 'brown'], [/ржав|рыж/, 'rust'], [/охр|желт/, 'ochre'], [/вин|красн|бордо/, 'wine'], [/хвой|зелен/, 'forest'], [/речн|бирюз/, 'teal'], [/син/, 'navy'], [/лил|фиолет|пурпур/, 'violet']];
  for (var i = 0; i < W.length; i++) if (W[i][0].test(s)) return W[i][1];
  return null;
};
// [OUTFIT wear=<стиль> col=<цвет> give=<наряд>] — validated in G.P.validate, applied here
G.DR.parseTag = function (a, p0) {
  var w = G.DR.match(a.wear || a.style || a.стиль || a.надеть || p0 || ''), g = G.DR.match(a.give || a.дать || ''), col = G.DR.matchCol(a.col || a.color || a.цвет || '');
  if (g && !G.DR.isSpecial(g)) g = ''; if (!w && !g && !col) return null; return { k: 'outfit', wear: w, give: g, col: col };
};
G.DR.applyTag = function (st, e, ch, rej) {
  var c = st.pc; rej = rej || [];
  if (e.give) { var s = G.DR.BY[e.give]; if (!G.DR.owned(c, e.give)) { G.E.addItem(c, s.item, 1, true); ch.push('+ ' + G.R.ITEMS[s.item].name); } }
  var id = e.wear || (e.col ? G.DR.cur(c) : '');
  if (!id) return;
  var r = G.DR.wear(c, id, e.col);
  if (r.ok) { ch.push('одежда: ' + r.name + (e.col ? ' (' + (G.DR.COLS.filter(function (x) { return x[0] === e.col; })[0] || ['', ''])[1] + ')' : '')); } else rej.push('OUTFIT: ' + r.why);
};
})();
