// c0zzzzzzzzzzzzzzzzzzzzzz_stand: v0.9.7 the standing card — the rank and the court in one place.
//  - G.UI.standHtml(st, compact): the rank badge and name, the role, five pips (gold for a title, silver without one), the summed
//    numbers, what the hero holds and what the next rank needs. compact = the journal's «Путь» tab, with «🏛 Власть и двор».
//  - «Власть и двор» (the court screen): the full card on the first tab, a one-line standing strip on the others.
//  - G.UI.powerLine (the old one-liner) reads the same standing.
(function () {
var esc = G.esc, PW = G.PW; if (!PW || !PW.standing) return;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
G.UI.standCss = function () { if (document.getElementById('standCss')) return; var c = document.createElement('style'); c.id = 'standCss';
  c.textContent = '.stand{padding:10px 12px}.stand .sbadge{flex:0 0 46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-direction:column;border:2px solid #6b5a44;background:radial-gradient(circle at 40% 35%,#3a2f24,#1c1714);color:#e8cfa0;font-family:\'DQHead\',serif;line-height:1}' +
    '.stand .sbadge.t{border-color:#c9a27a;box-shadow:0 0 8px rgba(201,162,122,.35)}.stand .sbadge b{font-size:1.25em}.stand .sbadge i{font-style:normal;font-size:.62em;opacity:.8}' +
    '.stand .pips{display:flex;gap:4px;margin:8px 0 2px}.stand .pips span{flex:1;height:6px;border-radius:3px;background:#2a2530}.stand .pips span.d{background:#9aa3b5}.stand .pips span.t{background:#c9a27a}' +
    '.stand .snum{display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;font-size:.84em;margin-top:6px}.stand .shold{font-size:.82em;margin-top:6px;line-height:1.45}.stand .snext{font-size:.8em;margin-top:6px;color:#a99c8a}' +
    '.standline{font-size:.84em;padding:5px 8px;margin:0 0 6px;border-left:3px solid #c9a27a;background:rgba(201,162,122,.07)}';
  document.head.appendChild(c); };
G.UI.standHtml = function (st, compact) {
  G.UI.standCss(); var s = PW.standing(st), n = s.n, out = '<h3' + (compact ? '' : ' style="margin:8px 0 4px"') + '>Положение</h3><div class="card stand" data-stand="' + s.rank + '">';
  out += '<div style="display:flex;gap:10px;align-items:center"><div class="sbadge' + (s.titled ? ' t' : '') + '" title="ранг ' + s.rank + '"><b>' + (s.rank ? s.rank : '—') + '</b><i>ранг</i></div><div style="flex:1;min-width:0">' +
    '<b style="font-size:1.04em" data-standname>' + esc(cap(s.rank ? s.name : 'никто')) + '</b>' + (s.titled ? ' <span class="chip good" style="font-size:.72em">по титулу</span>' : s.rank ? ' <span class="chip" style="font-size:.72em">без титула</span>' : '') +
    '<div class="muted" style="font-size:.84em" data-standhead>' + esc(s.head || 'пока ни во главе чего') + '</div></div></div>';
  out += '<div class="pips">' + [1, 2, 3, 4, 5].map(function (i) { return '<span class="' + (i <= s.rank ? (i <= s.trank ? 't' : 'd') : '') + '" title="' + esc(PW.rankName(st, i, i <= s.trank || i > PW.CAP)) + '"></span>'; }).join('') + '</div>';
  out += '<div class="snum" data-standnums><span>👥 Сторонников ' + n.fol + '</span><span>📜 Влияние ' + n.inf + '/100</span><span>🗺 Земель ' + n.ter + '</span><span>💰 Казна ' + n.gold + '</span></div>';
  if (s.list.length) out += '<div class="shold" data-standholds><b>Держит:</b> ' + esc(s.list.join(' · ')) + '</div>';
  else out += '<div class="shold muted">Основай своё дело при дворе, возглавь секту, подчини фракцию или получи титул — и люди узнают, кто ты.</div>';
  if (s.next) out += '<div class="snext" data-standnext>До ранга «' + esc(s.next.name) + '»: ' + esc(s.next.miss.join(', ') || 'всё готово — титул даёт сюжет') + '</div>';
  if (compact) out += '<div><button class="btn small" id="bStandCourt" style="margin-top:8px;min-height:0;padding:5px 11px">🏛 Власть и двор</button></div>';
  return out + '</div>';
};
G.UI.standLine = function (st) { var s = PW.standing(st); return '<div class="standline" data-standline>♛ ' + (s.rank ? '<b>' + esc(cap(s.name)) + '</b>' + (s.head ? ' — ' + esc(s.head) : '') : '<b>Никто</b> — пока ни во главе чего') + '</div>'; };
G.UI.powerLine = function (st) { var s = PW.standing(st), dv = st.div || G.DV.make(), a = ['Ранг: ' + (s.rank ? s.rank + ' — ' + esc(s.name) + (s.head ? ' (' + esc(s.head) + ')' : '') : 'никто')];
  if (s.list.length) a.push(esc(s.list.join(', '))); a.push('Сторонники ' + s.n.fol + ' · казна ' + s.n.gold + ' · влияние ' + s.n.inf + '/100'); if (dv.rank) a.push('Божественный ранг: ' + G.DV.RANKS[dv.rank]); return a.join('<br>'); };
// the court screen: the strip on every tab, the card on the first one
if (G.UI.courtHtml) { var _ch = G.UI.courtHtml; G.UI.courtHtml = function () {
  var s = _ch.apply(this, arguments), st = G.UI.st; try { if (!st || !st.pc) return s; G.UI.standCss(); var tab = G.UI._rlTab || 'realm';
    if (tab === 'realm') { var i = s.indexOf('<div class="tabs"'), j = i >= 0 ? s.indexOf('</div>', i) : -1; if (j >= 0) return s.slice(0, j + 6) + G.UI.standHtml(st, false) + s.slice(j + 6); }
    return G.UI.standLine(st) + s; } catch (e) { if (G.DEBUG) throw e; return s; } }; }
if (G.UI.court) { var _court = G.UI.court; G.UI.court = function () { var m = _court.apply(this, arguments); try { var h = m && m.querySelector('h2'); if (h && h.textContent === 'Двор') h.textContent = 'Власть и двор'; } catch (e) { if (G.DEBUG) throw e; } return m; }; }
})();
