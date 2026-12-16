// a6zzzz_mapctx: v0.5.7 tells the master where the hero is on the country map, the roads, and the persistent venues / people of this place
(function () {
  var slice = G.W.slice;
  G.W.slice = function (st) {
    var s = slice.apply(this, arguments); if (!G.MAP) return s;
    var node = G.MAP.NODES[G.MAP.here(st)], ds = node.regions.filter(function (r) { return r !== st.region && G.W.regions[st.region].links.indexOf(r) >= 0; });
    return s.replace(/Соседние регионы \(id для \[SCENE\]\):[^\n]*/, ds.length ? 'Районы этого же места (id для [SCENE], ставь его при КАЖДОМ переходе между районами): ' + ds.map(function (k) { return k + ' — ' + G.W.regions[k].name; }).join('; ') + '.' : 'Других районов здесь нет.');
  };
  var base = G.PR.context;
  G.PR.context = function (st) {
    var s = base.apply(this, arguments);
    try { if (G.MAP) s += '\n' + G.MAP.context(st); if (G.CT) { var c = G.CT.context(st); if (c) s += '\n' + c; } } catch (e) {}
    return s;
  };
})();
