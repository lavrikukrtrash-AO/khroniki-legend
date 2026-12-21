// a3zzz_dmglog: v0.6.3 the rescues inside E.damage (Упрямство одиночки, Непоколебимая стойкость, class features at 0 HP, the end of wild shape)
// pushed plain strings into the combat log; the screen and the fight summary read entry.s, so those lines were lost. They become proper entries here.
(function () {
  var _d = G.E.damage;
  G.E.damage = function (c, amt, type, lg) {
    var n = Array.isArray(lg) ? lg.length : 0, r = _d.apply(this, arguments);
    if (Array.isArray(lg)) for (var i = n; i < lg.length; i++) if (typeof lg[i] === 'string') lg[i] = { t: 'heal', s: lg[i], roll: null };
    return r;
  };
})();
