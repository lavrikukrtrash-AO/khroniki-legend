// c0zzzzzzzzz_dead: v0.6.3.3 the dead in the interface: a «† погибла» chip next to the age (cards, zoom, story intro, trader), a grey
// portrait, no «Позвать с собой» (G.PT.canJoin refuses the dead), and the cause of death in the zoomed card.
(function () {
if (!G.DT) return;
var esc = G.esc;
var _age = G.NP.ageHtml;
G.NP.ageHtml = function (st, e, big) {
  var h = _age ? _age.apply(this, arguments) : '', rec = st && e && e.name ? G.DT.find(st, e.name) : null; if (!rec) return h;
  return h + (h ? ' ' : '') + '<span class="chip bad npcdead" title="' + esc(rec.how || 'смерть окончательна') + '" style="' + (big ? '' : 'font-size:.78em;') + 'white-space:nowrap">† ' + esc(G.DT.label(st, rec)) + '</span>' +
    (big ? '<br><span class="muted" style="font-size:.85em">' + esc((rec.how ? rec.how[0].toUpperCase() + rec.how.slice(1) : G.DT.label(st, rec)) + (rec.day ? ', день ' + rec.day : '') + '. Смерть окончательна.') + '</span>' : '');
};
var _svg = G.NP.svg;
G.NP.svg = function (st, who, size) {
  var s = _svg.apply(this, arguments); if (!st || !who || !who.name || !G.DT.find(st, who.name)) return s;
  return '<span class="deadface" style="display:inline-block;filter:grayscale(1) brightness(.62) contrast(.9);opacity:.85">' + s + '</span>';
};
})();
