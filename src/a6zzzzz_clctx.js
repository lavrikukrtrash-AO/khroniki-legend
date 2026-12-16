// a6zzzzz_clctx: v0.6.0 compact class / race context for the master (labels, subclasses, resources, rituals) — kept short for the lite prompt
(function () {
var CL = G.CL, _state = G.PR.state;
var nm = function (tab, id) { var v = tab && tab[id]; return v ? (Array.isArray(v) ? v[0] : v) : id; };
CL.choiceLine = function (c) {
  var ch = c.ch || {}, o = [];
  Object.keys(ch.style || {}).forEach(function (k) { if (ch.style[k]) o.push('Стиль: ' + nm(CL.STYLES, ch.style[k])); });
  if (ch.style2) o.push('Стиль: ' + nm(CL.STYLES, ch.style2));
  if ((ch.invoc || []).length) o.push('Воззвания: ' + ch.invoc.map(function (x) { return nm(CL.INVOC, x); }).join(', '));
  if (ch.boon) o.push(nm(CL.BOONS, ch.boon)); if ((ch.meta || []).length) o.push('Метамагия: ' + ch.meta.map(function (x) { return nm(CL.META, x); }).join(', '));
  if ((ch.fe || []).length) o.push('Избранный враг: ' + ch.fe.map(function (x) { return nm(CL.FAV_ENEMY, x); }).join(', ')); if ((ch.terrain || []).length) o.push('Местность: ' + ch.terrain.map(function (x) { return nm(CL.TERRAIN, x); }).join(', '));
  if (ch.land) o.push('Круг земли: ' + nm(CL.TERRAIN, ch.land)); if (ch.dragon) o.push('Предок: ' + nm(CL.DRAGON, ch.dragon));
  if (ch.hunter) Object.keys(ch.hunter).forEach(function (l) { var t = (CL.HUNTER || {})[l]; if (ch.hunter[l]) o.push(nm(t, ch.hunter[l])); });
  if ((ch.exp || []).length) o.push('Компетентность: ' + ch.exp.map(function (s) { return G.R.SKILLS[s] ? G.R.SKILLS[s][0] : s; }).join(', '));
  return o;
};
CL.promptLine = function (c) {
  var o = { класс: CL.label(c) + (CL.subLabel(c) ? ' (' + CL.subLabel(c) + ')' : '') };
  var rl = CL.resLine(c); if (rl.length) o.ресурсы = rl.join(', ');
  var ch = CL.choiceLine ? CL.choiceLine(c) : []; if (ch.length) o.выборы = ch.join('; ').slice(0, 260);
  var rit = (c.spells || []).filter(function (s) { return G.R.SPELLS[s] && G.R.SPELLS[s].rit; }).map(function (s) { return G.R.SPELLS[s].name; }); if (rit.length) o.ритуалы = rit.join(', ') + ' (без ячейки, +10 минут)';
  var rd = CL.raceData(c); var rr = []; if (rd.breathType) rr.push('дыхание: ' + rd.breathType); if ((rd.resist || []).length) rr.push('сопротивление: ' + rd.resist.join(', ')); if (rr.length) o.народ = rr.join('; ');
  if (c.shape) o.облик = 'в зверином облике'; if (CL.raging && CL.raging(c)) o.ярость = 'да';
  return o;
};
G.PR.state = function (st) {
  var s = _state.apply(this, arguments);
  try { var o = JSON.parse(s), add = CL.promptLine(st.pc), out = {}; Object.keys(o).forEach(function (k) { out[k] = o[k]; if (k === 'герой') Object.keys(add).forEach(function (a) { out[a] = add[a]; }); }); return JSON.stringify(out); } catch (e) { return s; }
};
})();
