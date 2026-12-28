// c0zzzzzzzzzzzzzzzzzzzzzzzzz_kingdom: v0.9.14 the lands of the kingdom on screen. The place sheet of the map gets «Край»: the land,
// its lord (or «ты», when the hero's court holds its seat), its bond with the crown and a button into the codex; a road that
// crosses lands says which lands it crosses. The land names on the map itself open the land in the codex (c0zzz_map).
(function () {
var KD = G.KD; if (!KD || !G.UI || !G.UI.mapInfo) return;
var esc = G.esc;
G.UI.kdSheet = function (st, id) {
  var pid = KD.of(id); if (!pid || !G.MAP.known(st, id)) return ''; var P = KD.PROV[pid], h = KD.heroLord(st, pid);
  return '<div class="mi-s"><div class="mi-t">Край</div><div class="mi-r"><b>⚑ ' + esc(P.name) + '</b> <span class="muted">· ' + esc(KD.CROWN[P.crown]) + '</span><br><span class="muted">' + (h ? 'Владетель: ты — твой двор держит ' + esc(KD.seatName(pid)) : 'Владетель: ' + esc(P.lord.age ? P.lord.name : P.lord.none)) + ' · закон: ' + esc(P.law.split('.')[0]) + '.</span></div>' +
    '<button class="chip mi-p" data-cx="realm:p-' + pid + '">♛ О крае</button></div>';
};
// the lands a road crosses: «Вельградская марка → Королевский домен»
G.UI.kdRoute = function (st, id) { try { var pv = G.TV.preview(st, id); if (!pv) return ''; var seq = [KD.of(pv.route.from)]; pv.route.legs.forEach(function (l) { var p = KD.of(l.to); if (p && p !== seq[seq.length - 1]) seq.push(p); });
  return seq.length > 1 ? '<p class="muted" style="margin:2px 0;font-size:.82em">Через края: ' + seq.map(function (p) { return esc(KD.PROV[p].name); }).join(' → ') + '</p>' : ''; } catch (e) { return ''; } };
var _info = G.UI.mapInfo; G.UI.mapInfo = function (st, id) {
  var h = _info.apply(this, arguments); try { if (!id || !G.MAP.NODES[id]) return h;
    var r = G.UI.kdRoute(st, id); if (r) { var j = h.indexOf('<button class="btn re'); if (j < 0) j = h.indexOf('<button class="btn'); if (j >= 0) h = h.slice(0, j) + r + h.slice(j); }
    var s = G.UI.kdSheet(st, id); if (s) { var k = h.indexOf('<button class="btn small ghost" data-cx="places:'); if (k >= 0) h = h.slice(0, k) + s + h.slice(k); else { var e = h.lastIndexOf('</div>'); h = e >= 0 ? h.slice(0, e) + s + h.slice(e) : h + s; } }
  } catch (e2) { if (G.DEBUG) throw e2; } return h; };
// «Земли» in «Власть и двор»: each land of the court says which land of the kingdom it lies in; the seat of a land makes the hero its lord
if (G.UI.ldOwnCard) { var _oc = G.UI.ldOwnCard; G.UI.ldOwnCard = function (st, k) {
  var s = _oc.apply(this, arguments); try { var pid = KD.of(k); if (!pid) return s; var P = KD.PROV[pid], seat = P.seat === k;
    var line = '<div class="muted" style="font-size:.82em;margin-top:3px" data-ldkd="' + pid + '">⚑ край: ' + esc(P.name) + (seat ? ' · <b style="color:#d8b25a">столица края — ты его владетель</b>' : ' · владетель: ' + esc(KD.lordName(st, pid))) + '</div>';
    var at = s.indexOf('<div style="font-size:.84em;margin-top:4px" data-lddevline'); if (at < 0) at = s.indexOf('<button');
    s = at >= 0 ? s.slice(0, at) + line + s.slice(at) : s.replace(/<\/div>$/, line + '</div>');
  } catch (e) { if (G.DEBUG) throw e; } return s; }; }
})();
