// a6zzz_tradectx: v0.5.6 tells the master who trades here (the engine owns stock, prices and deals)
(function () {
  var base = G.PR.context;
  G.PR.context = function (st) {
    var s = base.apply(this, arguments);
    try {
      if (!G.TR || st.combat) return s; var l = G.TR.here(st); if (!l.length) return s;
      s += '\nТОРГОВЦЫ ЗДЕСЬ (товар, цены и сделки ведёт движок; на вопрос о товаре дай [SHOP npc="Имя"], сам не продавай): ' + l.map(function (k) { var d = G.TR.def(st, k); return d.name + ' — ' + (G.TR.TYPE_RU[d.type] || d.type) + (d.fence ? ', скупает краденое' : ''); }).join('; ') + '.';
    } catch (e) {}
    return s;
  };
})();
