// c0zzzzzzzzzzzzzzzzzzzzzzz_lands: v0.9.12 the «Земли» tab of «Власть и двор» and the lands on the map.
//  - «Земли»: the court's lands (how many it can hold), each with its order, tax, governor («Назначить наместника…» — the court's
//    own appointment picker), the old holder that wants it back, and «Оставить». Then the place where the hero stands and the places
//    next to the seat and the lands: who holds each, «⚑ Провозгласить своей» with its price, «⚔ Захватить» with the court's force
//    against the defence and the odds; a button that cannot be pressed says why under it. Then the other known places and their holders.
//  - The court's header counts the lands and their taxes. The posts tab has a group «Земли двора» with the governors.
//  - The map: a layer «Земли» (a ring and a pennant in the court's colour over every land), and the place sheet tells who holds it.
(function () {
var esc = G.esc, RL = G.RL, LD = G.LD, FW = G.FW; if (!RL || !LD) return;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var B = function (attrs, label, why, cls) { return '<button class="btn small' + (cls ? ' ' + cls : '') + '" ' + attrs + (why ? ' disabled title="' + esc(why) + '"' : '') + ' style="margin:4px 6px 0 0;min-height:0;padding:5px 11px">' + label + '</button>'; };
var bar = function (v, max, col) { return '<span style="display:inline-block;width:64px;height:7px;border-radius:4px;background:#2a2530;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:' + Math.round(100 * G.clamp(v, 0, max) / max) + '%;background:' + col + '"></span></span>'; };
var why = function (s) { return s ? '<div class="muted" style="font-size:.76em;color:#c9a27a">' + esc(cap(s)) + '</div>' : ''; };
var NN = function (k) { return (G.MAP.NODES[k] || {}).name || k; };
var ordCol = function (o) { return o >= 6 ? '#7fb77e' : o >= 3 ? '#d8b25a' : '#d0645c'; };
var GOLD = '#e8c27a';
G.UI.ldCol = function (st) { try { var a = G.HQ && G.HQ.arms(st), c = a && G.HQ.TINC[a.t1] && G.HQ.TINC[a.t1].col; return c && !/^#(0|1|2)/.test(c) ? c : GOLD; } catch (e) { return GOLD; } };

// ---------------------------------------------------------------- the tab
G.UI.ldOwnCard = function (st, k) {
  var x = LD.get(st, k), gv = RL.holder(st, 'land.' + k + '.gov'), set = LD.settled(k), lo = x.from && FW.F[x.from] && FW.status(st, x.from) === 'war' ? x.from : '';
  var how = x.how === 'take' ? LD.g4(k, 'взят', 'взята', 'взято', 'взяты') + ' силой' : LD.g4(k, 'провозглашён', 'провозглашена', 'провозглашено', 'провозглашены');
  return '<div class="card" style="padding:8px 10px;margin:6px 0;border-left:3px solid ' + G.UI.ldCol(st) + '" data-ldown="' + esc(k) + '"><b>⚑ ' + esc(NN(k)) + '</b> <span class="muted" style="font-size:.8em">· ' + esc(LD.typeRu(k)) + ' · ' + how + ', день ' + x.d + '</span>' +
    '<div style="font-size:.86em;margin-top:4px;line-height:1.6">' + (set ? '⚖ Порядок ' + x.ord + '/10 ' + bar(x.ord, 10, ordCol(x.ord)) + (x.ord <= 2 ? ' <span style="color:#d0645c">на грани мятежа</span>' : '') + '<br>' : '') +
    '💰 Налог: ' + (LD.tax(st, k) ? '+' + LD.tax(st, k) + ' зол. в день' : 'нет' + (set && x.ord <= 2 ? ' (смута)' : '')) +
    '<br>' + (gv ? '🏛 ' + esc(RL.title('land.' + k + '.gov', gv.g)) + ': <b>' + esc(gv.name) + '</b> <span class="muted">(' + esc(RL.compText(gv.comp, gv.g)) + ', верность ' + gv.loy + '/10)</span>' : '<span style="color:#d8b25a">Наместника нет</span>' + (set ? ' <span class="muted">— без него порядок падает</span>' : '')) +
    (lo ? '<br><span style="color:#d0645c">⚔ «' + esc(FW.name(lo)) + '» хочет её отбить</span> <span class="muted">(их сила ' + FW.bar(st, lo) + ', оборона земли ' + LD.hold(st, k) + ')</span>' : '') + '</div>' +
    B('data-rlpick="land.' + esc(k) + '.gov"', gv ? 'Сменить наместника…' : 'Назначить наместника…') + B('data-ldfree="' + esc(k) + '"', 'Оставить', '', 'red') + '</div>';
};
G.UI.ldPlaceCard = function (st, k, here) {
  var R = RL.get(st), lo = LD.lord(st, k), out = '<div class="card" style="padding:8px 10px;margin:6px 0" data-ldplace="' + esc(k) + '"><b>' + esc(NN(k)) + '</b> <span class="muted" style="font-size:.8em">· ' + esc(LD.typeRu(k)) + (here ? ' · ты здесь' : '') + '</span>' +
    '<div style="font-size:.86em;margin-top:3px">Держит: ' + (lo ? '<span style="color:' + ((G.UI.FCOL || {})[lo.id] || '#d9d0c0') + '">●</span> ' : '') + esc(LD.holderRu(st, k)) + '</div>';
  if (!R) return out + '</div>';
  if (here) { var c = LD.can(st, k, 'claim'); out += '<div style="margin-top:4px">' + B('data-ldclaim="' + esc(k) + '"', '⚑ Провозгласить своей' + (c.cost ? ' · ' + c.cost + ' зол.' : ''), c.ok ? '' : c.why) + '</div>' + why(c.ok ? (c.war ? '«' + c.lord.name + '» ответит войной' : '') : c.why); }
  var t = LD.can(st, k, 'take'), P = LD.force(st, k), D = LD.defense(st, k), p = Math.round(100 * LD.odds(P, D));
  var tview = !(lo && lo.st === 'vassal');
  if (tview) out += '<div style="font-size:.84em;margin-top:6px">⚔ Штурм: сила двора <b>' + P + '</b> против обороны <b>' + D + '</b> — шанс <b style="color:' + (p >= 60 ? '#7fb77e' : p >= 35 ? '#d8b25a' : '#d0645c') + '">~' + p + '%</b></div>' +
    B('data-ldtake="' + esc(k) + '"', '⚔ Захватить · ' + LD.campaign(st, k) + ' зол.', t.ok ? '' : t.why) + why(t.ok ? (t.war ? '«' + t.lord.name + '» ответит войной' : '') : t.why);
  return out + '</div>';
};
G.UI.ldHtml = function (st) {
  var R = RL.get(st), ks = LD.mine(st), here = G.MAP.here(st), N = G.MAP.NODES, out = '';
  out += note('Земли держит двор: они платят налог в казну, присылают людей и поднимают твоё положение. Провозгласить место своим можно только на месте — мирно, где нет сильного хозяина. Захватить — штурмом силами двора: здесь или рядом с местом сбора и твоими землями.');
  if (!R) out += '<div class="card" style="padding:8px 10px;font-size:.88em" data-ldnocourt>Без двора земли некому держать. Сначала основай своё дело — вкладка «Основать».</div>';
  else { var tx = LD.taxes(st);
    out += '<h3 style="margin:8px 0 4px">Земли «' + esc(R.name) + '» <span class="muted" style="font-size:.78em;font-weight:normal">' + ks.length + ' из ' + LD.cap(st) + (tx ? ' · налоги +' + tx + ' зол. в день' : '') + '</span></h3>';
    out += ks.length ? ks.map(function (k) { return G.UI.ldOwnCard(st, k); }).join('') : note('Пока ни одной. Удержать можно ' + LD.cap(st) + ' — по земле на каждые 8 человек двора.'); }
  if (N[here] && !LD.has(st, here)) out += '<h3 style="margin:10px 0 4px">Здесь</h3>' + G.UI.ldPlaceCard(st, here, true);
  var near = R ? Object.keys(N).filter(function (k) { return k !== here && !LD.has(st, k) && G.MAP.known(st, k) && LD.near(st, k); }) : [];
  if (near.length) out += '<h3 style="margin:10px 0 4px">Рядом</h3>' + near.map(function (k) { return G.UI.ldPlaceCard(st, k, false); }).join('');
  var far = Object.keys(N).filter(function (k) { return k !== here && !LD.has(st, k) && G.MAP.known(st, k) && near.indexOf(k) < 0; });
  if (far.length) out += '<details style="margin-top:10px" data-ldfar><summary style="cursor:pointer;font-size:.9em">Другие известные места (' + far.length + ')</summary>' + far.map(function (k) { var lo = LD.lord(st, k); return '<div style="font-size:.84em;padding:4px 0;border-bottom:1px solid #28232e">' + (lo ? '<span style="color:' + ((G.UI.FCOL || {})[lo.id] || '#d9d0c0') + '">●</span> ' : '○ ') + '<b>' + esc(NN(k)) + '</b> <span class="muted">· ' + esc(LD.typeRu(k)) + ' — ' + esc(LD.holderRu(st, k)) + '</span></div>'; }).join('') + note('Сюда люди двора не дойдут: сначала возьми землю по соседству или приди сам.') + '</details>';
  return out;
};
// the tab in the court: after «Штаб» (or «Дело»); the lands and their taxes in the header
var _ch = G.UI.courtHtml; G.UI.courtHtml = function () {
  var st = G.UI.st, tab = G.UI._rlTab, s = _ch.apply(this, arguments); if (!st || !st.pc) return s;
  try { var n = LD.count(st); if (n) s = s.replace(/(⚔ Сила \d+)/, '$1 · ⚑ Земель ' + n);
    var i = s.indexOf('<div class="tabs"'), j = i >= 0 ? s.indexOf('</div>', i) : -1; if (j < 0) return s;
    var btn = '<button data-rltab="lands" class="' + (tab === 'lands' ? 'on' : '') + '" style="padding:6px 5px;flex:1;font-size:.84em">Земли</button>', tabs = s.slice(i, j);
    tabs = /data-rltab="hq"/.test(tabs) ? tabs.replace(/(<button data-rltab="hq"[^>]*>[^<]*<\/button>)/, '$1' + btn) : tabs.replace(/(<button data-rltab="realm"[^>]*>[^<]*<\/button>)/, '$1' + btn);
    tabs = tabs.replace('<div class="tabs" style="', '<div class="tabs" style="flex-wrap:wrap;');
    if (tab === 'lands') { tabs = tabs.replace(/class="on"/g, 'class=""').replace('data-rltab="lands" class=""', 'data-rltab="lands" class="on"'); return s.slice(0, i) + tabs + '</div>' + G.UI.ldHtml(st); }
    return s.slice(0, i) + tabs + s.slice(j); } catch (e) { if (G.DEBUG) throw e; return s; }
};
var _gr = G.UI.rlGroups; G.UI.rlGroups = function (st) { var gr = _gr.apply(this, arguments); try { var l = RL.slots(st).filter(function (k) { return k.indexOf('land.') === 0; }); if (l.length) gr.push(['Земли двора', l]); } catch (e) { if (G.DEBUG) throw e; } return gr; };
document.addEventListener('click', function (ev) {
  var b = ev.target && ev.target.closest ? ev.target.closest('[data-ldclaim],[data-ldtake],[data-ldfree]') : null; if (!b || b.disabled) return; var st = G.UI.st; if (!st || !st.pc) return; ev.stopPropagation();
  var again = function () { if (!document.querySelector('.modal.courtm')) return; var sc = document.querySelector('.modal.courtm .scroll'), y = sc ? sc.scrollTop : 0; G.UI.court('lands'); var s2 = document.querySelector('.modal.courtm .scroll'); if (s2) s2.scrollTop = y; };
  var R = RL.get(st), k, c;
  if (b.dataset.ldclaim) { k = b.dataset.ldclaim; c = LD.can(st, k, 'claim'); if (!c.ok) { G.UI.toast(cap(c.why)); return; }
    G.UI.confirm('Провозгласить ' + LD.acc(k) + ' землёй «' + R.name + '»? Из казны — ' + c.cost + ' зол.' + (c.war ? ' «' + c.lord.name + '» ответит войной.' : ''), function () { G.UI.rlDone(LD.claim(st, k)); again(); }); return; }
  if (b.dataset.ldtake) { k = b.dataset.ldtake; c = LD.can(st, k, 'take'); if (!c.ok) { G.UI.toast(cap(c.why)); return; }
    G.UI.confirm('Штурмовать ' + LD.acc(k) + '? Поход стоит ' + c.cost + ' зол., шанс ~' + c.pct + '%. Люди погибнут при любом исходе.' + (c.war ? ' «' + c.lord.name + '» ответит войной.' : ''), function () { G.UI.rlDone(LD.take(st, k)); again(); }); return; }
  if (b.dataset.ldfree) { k = b.dataset.ldfree;
    G.UI.confirm('Оставить ' + LD.acc(k) + '? Люди двора уйдут, наместник лишится должности, место станет ничьим.', function () { G.UI.rlDone(LD.release(st, k)); again(); }); }
}, true);

// ---------------------------------------------------------------- the map
if (G.UI.MAPL && !G.UI.MAPL.some(function (l) { return l[0] === 'lands'; })) { var fi = G.UI.MAPL.map(function (l) { return l[0]; }).indexOf('fog'); G.UI.MAPL.splice(fi >= 0 ? fi : G.UI.MAPL.length, 0, ['lands', 'Земли']); }
if (G.UI.mapLayers) { var _ml = G.UI.mapLayers; G.UI.mapLayers = function () { var d = _ml.apply(this, arguments); try { var s = JSON.parse(localStorage.getItem('dq_maplayers') || 'null'); d.lands = s && typeof s === 'object' && 'lands' in s ? (s.lands ? 1 : 0) : 1; } catch (e) { d.lands = 1; } return d; }; }
if (G.UI.mapCss) { var _mc = G.UI.mapCss; G.UI.mapCss = function () { var r = _mc.apply(this, arguments); if (!document.getElementById('ldcss')) { var c = document.createElement('style'); c.id = 'ldcss'; c.textContent = '#mapwrap.L-lands [data-layer=lands]{display:none}'; document.head.appendChild(c); } return r; }; }
G.UI.ldMark = function (x, y, col) { return '<circle cx="' + x + '" cy="' + y + '" r="31" fill="' + col + '" fill-opacity=".1" stroke="' + col + '" stroke-width="3" stroke-dasharray="6 4"/><path d="M' + (x + 21) + ' ' + (y - 14) + ' v-24" stroke="#d9d0c0" stroke-width="2"/><path d="M' + (x + 22) + ' ' + (y - 38) + ' h14 l-4 5 l4 5 h-14 Z" fill="' + col + '" stroke="#060508" stroke-width="1.5"/>'; };
if (G.UI.mapSvg) { var _ms = G.UI.mapSvg; G.UI.mapSvg = function (st) { var s = _ms.apply(this, arguments);
  try { var ks = LD.mine(st).filter(function (k) { return G.MAP.seen(st, k); }); if (!ks.length) return s; var col = G.UI.ldCol(st), N = G.MAP.NODES;
    var g = '<g data-layer="lands" pointer-events="none">' + ks.map(function (k) { return '<g data-ldmark="' + k + '">' + G.UI.ldMark(N[k].x, N[k].y, col) + '</g>'; }).join('') + '</g>', at = s.indexOf('<g data-node=');
    s = at >= 0 ? s.slice(0, at) + g + s.slice(at) : s.replace('</svg>', g + '</svg>'); } catch (e) { if (G.DEBUG) throw e; }
  return s; }; }
if (G.UI.mapLegend) { var _lg = G.UI.mapLegend; G.UI.mapLegend = function () { var s = _lg.apply(this, arguments); try { var st = G.UI.st, row = '<div><svg width="26" height="26" viewBox="-40 -42 80 80">' + G.UI.ldMark(0, 0, st ? G.UI.ldCol(st) : GOLD) + '</svg><span>земля твоего двора</span></div>'; var at = s.lastIndexOf('</div></details>'); if (at >= 0) s = s.slice(0, at) + row + s.slice(at); } catch (e) { if (G.DEBUG) throw e; } return s; }; }
var _info = G.UI.mapInfo; G.UI.mapInfo = function (st, id) { var s = _info.apply(this, arguments);
  try { if (!id || !G.MAP.NODES[id] || !G.MAP.known(st, id)) return s; var x = LD.get(st, id);
    if (x) { var gv = RL.holder(st, 'land.' + id + '.gov'); s += '<div style="margin-top:4px;font-size:.86em;color:' + GOLD + '" data-mapland>⚑ Земля твоего двора' + (LD.settled(id) ? ' · порядок ' + x.ord + '/10' : '') + ' · ' + (gv ? 'наместни' + (gv.g === 'f' ? 'ца ' : 'к ') + esc(gv.name) : 'без наместника') + '</div>'; }
    else { var lo = LD.lord(st, id); s += '<div style="margin-top:4px;font-size:.84em" data-mapland><span class="muted">Держит:</span> ' + (lo ? '<span style="color:' + ((G.UI.FCOL || {})[lo.id] || '#d9d0c0') + '">●</span> ' : '') + esc(LD.holderRu(st, id)) + (RL.get(st) && LD.reach(st, id) ? ' <span class="muted">· штурм ~' + LD.pct(st, id) + '% («Власть и двор» → «Земли»)</span>' : '') + '</div>'; } } catch (e) { if (G.DEBUG) throw e; }
  return s; };
})();
