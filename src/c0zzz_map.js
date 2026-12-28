// c0zzz_map: the country map (procedural SVG, no tiles). v0.6.9: an interactive map. Drag to pan, pinch / wheel / double tap / the
// buttons to zoom, ◎ back to the hero, ⤢ the whole country; the view is remembered while the game runs. Layers you switch on and
// off (remembered): days on the roads, danger, quests («!» the active stage, «?» a rumour), merchants, people you met, factions
// (their war state), fog over the unexplored. Tapping a place selects it in place (the zoom stays): the route there lights up and a
// place sheet tells what you know of it — districts and sights, venues, merchants, people, quests, factions, sects, roads, the
// hideout — with «Отправиться» and a link to the encyclopedia. A road tells its name, days and danger. A search finds a place by its
// name, a person met there, a shop, a sight. Unknown places stay «?»: nothing about them is shown. Travel is never automatic.
(function () {
var LS = 'dq_maplayers';
G.UI.MAPL = [['days', 'Дни пути'], ['danger', 'Опасность'], ['quest', 'Задания'], ['trade', 'Торговцы'], ['people', 'Знакомые'], ['fact', 'Фракции'], ['fog', 'Туман']];
G.UI.mapLayers = function () {
  var d = { days: 1, danger: 0, quest: 1, trade: 0, people: 1, fact: 0, fog: 1 };
  try { var s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s && typeof s === 'object') Object.keys(d).forEach(function (k) { if (k in s) d[k] = s[k] ? 1 : 0; }); } catch (e) {}
  return d;
};
G.UI.mapLayerSet = function (k, on) { var d = G.UI.mapLayers(); d[k] = on ? 1 : 0; try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) {} return d; };
G.UI.FCOL = { church: '#e0c070', inquisition: '#c8323a', cult: '#9aa0aa', widows: '#a0582e', doctors: '#6f9f62', barrow: '#7a68a0', guild: '#d09a3a', river: '#4f8fb5', silent: '#b8bcc4', bandits: '#8f7040', marauders: '#b04a5a', court: '#a370e8' };
var BN = '#d9d0c0', B2 = '#a69d90', VD = '#060508', PAN = '#0e0c11', GOLD = '#e8c27a';
// a place's engraved icon (also drawn in the legend)
G.UI.mapIcon = function (t, x, y, known, K) {
  K = K || G.AP.ink(); var SW = ' stroke="' + BN + '" stroke-width="2"';
  if (!known) return '<circle cx="' + x + '" cy="' + y + '" r="15" fill="' + PAN + '" stroke="' + B2 + '" stroke-width="2" stroke-dasharray="4 3"/><text x="' + x + '" y="' + (y + 8) + '" font-size="24" text-anchor="middle" fill="' + B2 + '" font-weight="bold">?</text>';
  if (t === 'city') return '<rect x="' + (x - 18) + '" y="' + (y - 14) + '" width="36" height="26" fill="' + PAN + '"' + SW + '/><path d="M' + (x - 18) + ' ' + (y - 14) + ' l0 -8 l7 0 l0 4 l8 0 l0 -10 l6 0 l0 10 l8 0 l0 -4 l7 0 l0 8" fill="' + PAN + '"' + SW + '/><path d="M' + (x - 4) + ' ' + (y + 12) + ' v-9 a4 4 0 0 1 8 0 v9" fill="' + K.acc + '"/>';
  if (t === 'town') return '<rect x="' + (x - 13) + '" y="' + (y - 10) + '" width="26" height="20" fill="' + PAN + '"' + SW + '/><path d="M' + (x - 15) + ' ' + (y - 10) + ' L' + x + ' ' + (y - 22) + ' L' + (x + 15) + ' ' + (y - 10) + ' Z" fill="' + K.acc + '"' + SW + '/>';
  if (t === 'village') return '<circle cx="' + x + '" cy="' + y + '" r="11" fill="' + PAN + '"' + SW + '/><path d="M' + (x - 7) + ' ' + (y + 1) + ' L' + x + ' ' + (y - 7) + ' L' + (x + 7) + ' ' + (y + 1) + '" stroke="' + BN + '" stroke-width="2" fill="none"/>';
  if (t === 'hamlet') return '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + PAN + '"' + SW + '/>';
  if (t === 'monastery') return '<circle cx="' + x + '" cy="' + y + '" r="12" fill="' + BN + '" stroke="' + VD + '" stroke-width="2"/><path d="M' + x + ' ' + (y - 9) + ' v18 M' + (x - 6) + ' ' + (y - 3) + ' h12" stroke="' + VD + '" stroke-width="2.5"/>';
  if (t === 'ruins') return '<path d="M' + (x - 13) + ' ' + (y + 10) + ' v-14 l5 4 v-8 l6 6 l4 -5 v17 Z" fill="' + PAN + '"' + SW + '/><path d="M' + (x - 15) + ' ' + (y + 12) + ' h30" stroke="' + BN + '" stroke-width="2"/>';
  return '<path d="M' + (x - 13) + ' ' + (y + 10) + ' L' + x + ' ' + (y - 12) + ' L' + (x + 13) + ' ' + (y + 10) + ' Z" fill="' + PAN + '"' + SW + '/>';
};
// small marks around a place
var badge = function (x, y, fill, txt, col) { return '<circle cx="' + x + '" cy="' + y + '" r="11" fill="' + fill + '" stroke="' + VD + '" stroke-width="2.5"/><text x="' + x + '" y="' + (y + 6) + '" font-size="16" font-weight="bold" text-anchor="middle" fill="' + (col || VD) + '">' + txt + '</text>'; };
var coin = function (x, y, n) { return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="' + GOLD + '" stroke="' + VD + '" stroke-width="2.5"/><circle cx="' + x + '" cy="' + y + '" r="6" fill="none" stroke="#7a5a20" stroke-width="1.5"/>' + (n > 1 ? '<text x="' + (x + 9) + '" y="' + (y + 15) + '" font-size="13" font-weight="bold" fill="' + GOLD + '" stroke="' + VD + '" stroke-width="3" paint-order="stroke">' + n + '</text>' : ''); };
var bust = function (x, y, n, dead) { return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="#22303a" stroke="' + VD + '" stroke-width="2.5"/><circle cx="' + x + '" cy="' + (y - 3) + '" r="3.4" fill="' + BN + '"/><path d="M' + (x - 6) + ' ' + (y + 6) + ' q6 -8 12 0" fill="' + BN + '"/>' + (n ? '<text x="' + (x - 10) + '" y="' + (y + 16) + '" font-size="13" font-weight="bold" text-anchor="end" fill="' + BN + '" stroke="' + VD + '" stroke-width="3" paint-order="stroke">' + n + (dead ? '†' : '') + '</text>' : ''); };
var flag = function (x, y, col, st) { var gone = st === 'gone', o = st === 'broken' || st === 'vassal' ? '.55' : '1';
  return '<g opacity="' + (gone ? '.6' : o) + '"><path d="M' + x + ' ' + (y + 12) + ' v-13" stroke="' + BN + '" stroke-width="1.5"/><path d="M' + x + ' ' + (y - 1) + ' h10 l-3 3.5 l3 3.5 h-10 Z" fill="' + col + '" stroke="' + VD + '" stroke-width="1"/>' + (st === 'war' ? '<circle cx="' + (x + 12) + '" cy="' + (y - 2) + '" r="2.6" fill="#ff4a38"/>' : '') + (gone ? '<path d="M' + (x - 2) + ' ' + (y - 2) + ' l14 10 M' + (x + 12) + ' ' + (y - 2) + ' l-14 10" stroke="#ff4a38" stroke-width="1.6"/>' : '') + '</g>'; };
G.UI.mapSvg = function (st, sel) {
  // v0.6.2: engraved map: bone ink on void, provinces as faint inked haze, the accent of the palette for danger and the hero
  G.MAP.ensure(st); var here = G.MAP.here(st), N = G.MAP.NODES, s = [], rnd = G.makeRng(1709), K = G.AP.ink(), marks = G.AT ? G.AT.marks(st) : {};
  var lbl = function (x, y, size, col, txt, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="middle" fill="' + col + '" stroke="' + VD + '" stroke-width="4" paint-order="stroke"' + (extra || '') + '>' + txt + '</text>'; };
  s.push('<svg id="mapsvg" viewBox="0 0 1000 700" width="100%" xmlns="http://www.w3.org/2000/svg" style="display:block">');
  var hazes = [K.acc, '#8550d2', '#8d8780', '#6d1016', '#4b2c7a', '#5a5560'];
  s.push('<defs><radialGradient id="mpbg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#17141c"/><stop offset=".7" stop-color="#0b0a0e"/><stop offset="1" stop-color="#030204"/></radialGradient>' +
    hazes.map(function (c, i) { return '<radialGradient id="mph' + i + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".85"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>'; }).join('') +
    '<radialGradient id="mpdg"><stop offset="0" stop-color="' + K.hi + '" stop-opacity=".75"/><stop offset=".55" stop-color="' + K.acc + '" stop-opacity=".35"/><stop offset="1" stop-color="' + K.acc + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="mpfg"><stop offset="0" stop-color="#000"/><stop offset=".6" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
    '<mask id="mpfm"><rect x="-600" y="-600" width="2200" height="1900" fill="#fff"/>' + Object.keys(N).filter(function (k) { return G.MAP.seen(st, k); }).map(function (k) { return '<circle cx="' + N[k].x + '" cy="' + N[k].y + '" r="' + (G.MAP.known(st, k) ? 190 : 110) + '" fill="url(#mpfg)"/>'; }).join('') + '</mask>' +
    '<pattern id="mpsw" width="18" height="10" patternUnits="userSpaceOnUse"><path d="M2 8 q3 -6 6 0 M10 8 q3 -6 6 0" stroke="' + B2 + '" stroke-width="1.2" fill="none" opacity=".55"/></pattern><pattern id="mphl" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0 v6" stroke="' + B2 + '" stroke-width=".8" opacity=".35"/></pattern></defs>');
  s.push('<rect x="-600" y="-600" width="2200" height="1900" fill="#050407"/><rect width="1000" height="700" fill="url(#mpbg)"/>');
  var arcs = ''; for (var q = 0; q < 22; q++) { var r0 = 120 + rnd() * 520, a0 = rnd() * 6.283, a1 = a0 + 0.3 + rnd() * 0.9; arcs += '<path d="M' + Math.round(500 + Math.cos(a0) * r0) + ' ' + Math.round(350 + Math.sin(a0) * r0) + ' A' + Math.round(r0) + ' ' + Math.round(r0) + ' 0 0 1 ' + Math.round(500 + Math.cos(a1) * r0) + ' ' + Math.round(350 + Math.sin(a1) * r0) + '"/>'; }
  s.push('<g fill="none" stroke="' + K.acc + '" stroke-width="1.2" opacity=".22">' + arcs + '</g>');
  // provinces: faint ink haze around their places (gradients, not a blur filter: panning stays smooth on a phone)
  Object.keys(G.MAP.PROV).forEach(function (pk, pi) { var ids = Object.keys(N).filter(function (k) { return N[k].prov === pk; }); s.push('<g opacity=".3">' + ids.map(function (k) { return '<circle cx="' + N[k].x + '" cy="' + N[k].y + '" r="150" fill="url(#mph' + (pi % hazes.length) + ')"/>'; }).join('') + '</g>'); });
  // terrain: engraved mountains (north-west), forest (north-east), swamp (south), river Вельма and lake
  for (var i = 0; i < 26; i++) { var mx = Math.round(30 + rnd() * 260), my = Math.round(20 + rnd() * 150); s.push('<path d="M' + (mx - 14) + ' ' + (my + 12) + ' L' + mx + ' ' + (my - 10) + ' L' + (mx + 14) + ' ' + (my + 12) + '" stroke="' + BN + '" stroke-width="1.8" fill="' + PAN + '"/><path d="M' + (mx + 3) + ' ' + (my - 4) + ' l6 14 M' + (mx + 7) + ' ' + (my + 2) + ' l3 8" stroke="' + B2 + '" stroke-width="1"/>'); }
  for (var j = 0; j < 70; j++) { var fx = Math.round(640 + rnd() * 240), fy = Math.round(30 + rnd() * 230), fr = 5 + Math.round(rnd() * 4); s.push('<circle cx="' + fx + '" cy="' + fy + '" r="' + fr + '" fill="' + PAN + '" stroke="' + B2 + '" stroke-width="1.1" opacity=".8"/><path d="M' + fx + ' ' + (fy + fr) + ' v4" stroke="' + B2 + '" stroke-width="1" opacity=".8"/>'); }
  s.push('<ellipse cx="510" cy="520" rx="120" ry="60" fill="url(#mpsw)"/><ellipse cx="400" cy="620" rx="60" ry="26" fill="url(#mphl)" stroke="' + B2 + '" stroke-width="1.4"/>');
  s.push('<path d="M430 0 C400 120, 340 250, 320 370 S270 470, 245 520 S300 600, 390 625" stroke="' + B2 + '" stroke-width="10" fill="none" opacity=".6" stroke-linecap="round"/><path d="M430 0 C400 120, 340 250, 320 370 S270 470, 245 520 S300 600, 390 625" stroke="' + VD + '" stroke-width="5" fill="none" stroke-linecap="round"/>' + lbl(352, 250, 20, B2, 'р. Вельма', ' font-style="italic" transform="rotate(-72 352 250)"'));
  // layer: danger heat around the places you know
  s.push('<g data-layer="danger" pointer-events="none">' + Object.keys(marks).filter(function (k) { return marks[k].known; }).map(function (k) { var d = N[k].danger; return '<circle cx="' + N[k].x + '" cy="' + N[k].y + '" r="' + (40 + d * 26) + '" fill="url(#mpdg)" opacity="' + (0.2 + d * 0.14).toFixed(2) + '"/>'; }).join('') + '</g>');
  // fog over what you have not explored
  s.push('<rect data-layer="fog" pointer-events="none" x="-600" y="-600" width="2200" height="1900" fill="#030204" opacity=".62" mask="url(#mpfm)"/>');
  // roads: a dashed line by danger, a wide invisible line to tap, the days in the middle
  var days = [];
  G.MAP.ROADS.forEach(function (r, ri) { if (!G.MAP.roadVisible(st, r)) return; var a = N[r[0]], b = N[r[1]], col = r[4] >= 4 ? K.acc : r[4] >= 3 ? '#8d8496' : '#6d6578';
    s.push('<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + col + '" stroke-width="3.5" stroke-dasharray="' + (r[4] >= 3 ? '10 7' : '16 4') + '" opacity=".9"/>');
    s.push('<line data-road="' + ri + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="#000" stroke-opacity="0" stroke-width="24" style="cursor:pointer"/>');
    days.push(lbl(Math.round((a.x + b.x) / 2), Math.round((a.y + b.y) / 2 - 6), 19, B2, r[2] + ' дн.', ' font-weight="bold" class="dl"')); });
  // the route from the hero to the selected place
  var path = sel && G.AT ? G.AT.path(st, sel) : null;
  if (path) { var pp = path.pts.map(function (p) { return p.x + ',' + p.y; }).join(' ');
    s.push('<g data-route="1" pointer-events="none"><polyline points="' + pp + '" fill="none" stroke="' + K.hi + '" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".22"/><polyline points="' + pp + '" fill="none" stroke="' + K.hi + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="14 10"><animate attributeName="stroke-dashoffset" from="48" to="0" dur="1.2s" repeatCount="indefinite"/></polyline></g>'); }
  s.push('<g data-layer="days" pointer-events="none">' + days.join('') + '</g>');
  // province names
  Object.keys(G.MAP.PROV).forEach(function (pk) { var ids = Object.keys(N).filter(function (k) { return N[k].prov === pk; }), x = 0, y = 0; ids.forEach(function (k) { x += N[k].x; y += N[k].y; }); x /= ids.length; y /= ids.length; var nm = G.MAP.PROV[pk].name.toUpperCase(), lx = G.MAP.PROV[pk].lx != null ? G.MAP.PROV[pk].lx : Math.round(x), ly = G.MAP.PROV[pk].ly != null ? G.MAP.PROV[pk].ly : Math.round(y + 64), hw = Math.round(nm.length * 8.6 + 22); // v0.9.14: a land's name is a button: a small shield in its colour, a tap opens the land in the codex
    s.push('<g data-prov="' + pk + '" style="cursor:pointer"><rect x="' + (lx - hw) + '" y="' + (ly - 22) + '" width="' + (hw * 2) + '" height="30" fill="#000" fill-opacity="0"/><path d="M' + (lx - hw + 4) + ' ' + (ly - 17) + ' h14 v9 q0 8 -7 11 q-7 -3 -7 -11 z" fill="' + (G.MAP.PROV[pk].col || BN) + '" stroke="' + BN + '" stroke-width="1.2" opacity=".75"/><text x="' + (lx + 8) + '" y="' + ly + '" font-size="22" fill="' + BN + '" opacity=".42" text-anchor="middle" letter-spacing="4">' + esc(nm) + '</text></g>'); });
  // places
  Object.keys(N).forEach(function (k) { var n = N[k], known = G.MAP.known(st, k), seen = G.MAP.seen(st, k); if (!seen) return; var x = n.x, y = n.y, mk = marks[k] || {};
    var isHere = k === here, isSel = k === sel, extra = '';
    if (mk.q || mk.r) extra += '<g data-layer="quest">' + (mk.q ? badge(x + 24, y - 10, GOLD, '!') : badge(x + 24, y - 10, '#2a2432', '?', GOLD)) + '</g>';
    if (mk.m) extra += '<g data-layer="trade">' + coin(x + 24, y + 14, mk.m) + '</g>';
    if (mk.p || mk.d) extra += '<g data-layer="people">' + bust(x - 24, y - 12, mk.p + (mk.d ? 0 : 0), mk.d) + '</g>';
    if (mk.f && mk.f.length) { var w0 = mk.f.length * 14; extra += '<g data-layer="fact"><g data-fy="1">' + mk.f.map(function (f, fi) { return flag(x - w0 / 2 + fi * 14 + 2, y + 50, G.UI.FCOL[f.id] || BN, f.st); }).join('') + '</g></g>'; }
    s.push('<g data-node="' + k + '" style="cursor:pointer">' + (isSel ? '<circle cx="' + x + '" cy="' + y + '" r="32" fill="none" stroke="' + BN + '" stroke-width="3" stroke-dasharray="6 4"><animateTransform attributeName="transform" type="rotate" from="0 ' + x + ' ' + y + '" to="360 ' + x + ' ' + y + '" dur="9s" repeatCount="indefinite"/></circle>' : '') + (isHere ? '<circle cx="' + x + '" cy="' + y + '" r="24" fill="' + K.acc + '" opacity=".45"><animate attributeName="r" values="20;30;20" dur="2s" repeatCount="indefinite"/></circle>' : '') + G.UI.mapIcon(n.type, x, y, known, K) + extra +
      lbl(x, y + 21, 21, BN, known ? esc(n.name) : '?', ' font-weight="bold" class="nl" dominant-baseline="hanging"') + (isHere ? lbl(x, y - 26, 19, K.hi, 'ты здесь', ' font-weight="bold" class="hl"') : '') +
      '<circle cx="' + x + '" cy="' + y + '" r="40" fill="transparent"/></g>'); });
  s.push('<g transform="translate(940 640)" pointer-events="none"><circle r="34" fill="' + PAN + '" stroke="' + BN + '" stroke-width="1.6"/><circle r="29" fill="none" stroke="' + K.acc + '" stroke-width="1"/><path d="M0 -28 L7 0 L-7 0 Z" fill="' + K.hi + '"/><path d="M0 28 L7 0 L-7 0 Z" fill="' + BN + '"/><text y="-38" font-size="18" text-anchor="middle" fill="' + BN + '">С</text></g>');
  s.push('</svg>'); return s.join('');
};
// the place sheet
var sec = function (title, body) { return body ? '<div class="mi-s"><div class="mi-t">' + title + '</div>' + body + '</div>' : ''; };
G.UI.mapInfo = function (st, id) {
  var here = G.MAP.here(st); if (!id || !G.MAP.NODES[id]) return '<p class="muted" style="font-size:.85em;margin:6px 0">Нажми на место на карте или выбери его в списке ниже. Тяни карту пальцем, разводи двумя — приближай. Путь начнётся только после твоего подтверждения.</p>';
  var n = G.MAP.NODES[id], known = G.MAP.known(st, id), skulls = '☠'.repeat(n.danger) + '·'.repeat(5 - n.danger), p = G.W.PLACES[id], f = G.AT ? G.AT.facts(st, id) : null;
  var h = '<div class="card" id="mapInfo" data-id="' + id + '"><div><b style="font-size:1.08em">' + esc(known ? n.name : 'Неизвестное место') + '</b>' + (known ? ' <span class="muted">· ' + G.MAP.TYPE_RU[n.type] + ' · ' + esc(G.MAP.PROV[n.prov].name) + '</span>' : '') + (id === here ? ' <span class="chip good">ты здесь</span>' : '') + '</div>';
  // the way there first: it is what a tap on the map is usually for
  if (id !== here) { var pv = G.TV.preview(st, id), why = G.TV.can(st);
    if (!pv) h += '<p class="muted" style="font-size:.85em;margin:4px 0">Дороги туда ты пока не знаешь — расспроси местных.</p>';
    else h += '<p style="margin:4px 0;font-size:.88em">Путь: ' + pv.names.map(esc).join(' → ') + '<br>' + pv.route.days + ' дн. · пайков: ' + pv.cost.rations + ' (у тебя ' + pv.cost.have + ')' + (pv.cost.short ? ' <span class="chip bad">не хватит ' + pv.cost.short + '</span>' : '') + ' · опасность дороги ' + pv.route.danger + '/5</p><button class="btn red" id="bGo" style="width:100%;margin:4px 0"' + (why || G.UI.busy ? ' disabled' : '') + '>Отправиться</button>' + (why ? '<p class="muted" style="font-size:.8em;margin:2px 0">' + esc(why) + '</p>' : ''); }
  if (!known) {
    h += '<p class="muted" style="font-size:.85em">Туда ведёт дорога, но что там — ты не знаешь. Побывай там или расспроси людей.</p>';
  } else {
    h += '<p style="margin:6px 0 4px;font-size:.88em">' + esc(p ? p.desc : (n.regions.length > 1 && G.W.regions[n.entry] ? G.W.regions[n.entry].name + ': ' : '') + ((G.W.regions[n.entry] || {}).desc || '')) + '</p><p class="muted" style="margin:2px 0;font-size:.82em">Опасность: <span style="color:var(--acc-hi);letter-spacing:1px">' + skulls + '</span> · настроение: ' + esc(n.mood) + '</p>';
    if (f) {
      h += sec('Задания', f.quests.map(function (x) { return '<div class="mi-r"><span class="mi-q' + (x.kind === '?' ? ' r' : '') + '">' + x.kind + '</span> <b>' + esc(x.title) + '</b>' + (x.text ? '<br><span class="muted">' + esc(x.text) + '</span>' : '') + '</div>'; }).join(''));
      var dist = n.regions.filter(function (r) { return r !== n.entry && G.W.regions[r]; });
      var sights = ((p && p.sights) || []).concat(dist.length ? [] : ((G.W.regions[n.entry] || {}).sights || [])).filter(function (x, i, a) { return a.indexOf(x) === i; });
      h += sec(dist.length ? 'Районы' : 'Что тут есть', (dist.length ? dist.map(function (r) { return '<span class="chip">' + esc(G.W.regions[r].name) + '</span>'; }).join('') : '') + (sights.length ? '<div class="muted" style="font-size:.82em;margin-top:3px">' + sights.slice(0, 6).map(esc).join(' · ') + '</div>' : ''));
      h += sec('Заведения', f.venues.map(function (v) { return '<span class="chip">' + esc(v.name) + ' · ' + esc(v.kind) + '</span>'; }).join(''));
      h += sec('Знакомые здесь', f.people.map(function (x) { return '<button class="chip mi-p' + (x.dead ? ' bad' : '') + '" data-cx="people:' + esc(G.NP.alias(x.name)) + '">' + (x.dead ? '† ' : '') + esc(x.name) + '</button>'; }).join(''));
      h += sec('Торговцы', f.merchants.map(function (m) { return '<div class="mi-r' + (m.closed ? ' muted' : '') + '">' + (m.closed ? '† ' : '⚖ ') + esc(m.name) + ' <span class="muted">— ' + esc(m.closed ? 'лавка закрыта' : m.type) + '</span></div>'; }).join(''));
      h += sec('Фракции', f.factions.map(function (x) { return '<button class="chip mi-p' + (x.st === 'war' || x.st === 'gone' ? ' bad' : x.st === 'vassal' ? ' good' : '') + '" data-cx="factions:' + x.id + '"><span style="color:' + (G.UI.FCOL[x.id] || BN) + '">⚑</span> ' + esc(x.name) + (x.st !== 'calm' ? ' · ' + esc(x.ru) : '') + '</button>'; }).join(''));
      h += sec('Тайные культы', f.sects.map(function (x) { return '<button class="chip mi-p" data-cx="sects:' + x.id + '">☾ ' + esc(x.name) + ' · ' + esc(x.ru) + '</button>'; }).join(''));
    }
  }
  if (f && f.roads.length) h += sec('Дороги отсюда', f.roads.map(function (r) { return '<button class="chip mi-p" data-pick="' + r.to + '">→ ' + esc(r.name) + ' · ' + r.days + ' дн. · ' + '☠'.repeat(r.danger) + '</button>'; }).join(''));
  if (known) h += '<button class="btn small ghost" data-cx="places:' + id + '" style="margin:8px 0 0">📖 В энциклопедии</button>';
  return h + '</div>';
};
G.UI.mapCss = function () {
  if (document.getElementById('mapcss')) return;
  var c = document.createElement('style'); c.id = 'mapcss';
  c.textContent = '#mapwrap{position:relative;height:min(56vh,440px);min-height:240px;overflow:hidden;border:1px solid var(--line2);background:#050407;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}' +
    '#mapwrap.drag{cursor:grabbing}#mapholder,#mapholder svg{width:100%;height:100%}#mapholder svg{transform-origin:0 0;will-change:transform}' +
    '#mapsvg .nl{font-size:var(--nl,21px)}#mapsvg .hl{font-size:var(--hl,19px)}#mapsvg .dl{font-size:var(--dl,19px)}' +
    '#mapwrap.L-days [data-layer=days],#mapwrap.L-danger [data-layer=danger],#mapwrap.L-quest [data-layer=quest],#mapwrap.L-trade [data-layer=trade],#mapwrap.L-people [data-layer=people],#mapwrap.L-fact [data-layer=fact],#mapwrap.L-fog [data-layer=fog]{display:none}' +
    '.mzoom{position:absolute;right:6px;top:6px;display:flex;flex-direction:column;gap:5px}.mzoom button{width:38px;height:38px;font-size:19px;line-height:1;background:rgba(14,12,17,.88);color:var(--bone);border:1px solid var(--line2);border-radius:2px;padding:0}' +
    '.mzoom button:active{border-color:var(--acc)}.mscale{position:absolute;left:6px;bottom:5px;font-size:.7em;color:var(--ash);background:rgba(5,4,7,.7);padding:1px 5px;pointer-events:none}' +
    '.mlays{display:flex;flex-wrap:wrap;gap:4px;padding:0 0 6px}.mlays button{flex:none;font-size:.78em;padding:5px 8px;min-height:32px;background:var(--panel);color:var(--ash);border:1px solid var(--line);border-radius:2px;white-space:nowrap}' +
    '.mlays button.on{color:var(--bone);border-color:var(--acc);background:var(--acc-d)}' +
    '#mapInfo .mi-s{margin-top:7px}#mapInfo .mi-t{font-size:.74em;letter-spacing:2px;text-transform:uppercase;color:var(--ash);margin-bottom:2px}#mapInfo .mi-r{font-size:.86em;margin:2px 0}' +
    '.mi-q{display:inline-block;width:18px;height:18px;line-height:18px;text-align:center;border-radius:50%;background:#e8c27a;color:#060508;font-weight:bold;font-size:.8em}.mi-q.r{background:#2a2432;color:#e8c27a;border:1px solid #e8c27a}' +
    'button.chip{cursor:pointer;font-family:inherit}#maplegend{margin:8px 0;font-size:.84em}#maplegend summary{cursor:pointer;color:var(--bone2)}#maplegend .lg{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin-top:6px}#maplegend .lg div{display:flex;align-items:center;gap:6px}#maplegend svg{flex:none}' +
    '#mapq{width:100%;box-sizing:border-box;padding:9px 10px;background:var(--panel);color:var(--bone);border:1px solid var(--line2);border-radius:2px;font-size:.95em;margin:2px 0 6px}' +
    '#maplist .btn.small{margin:3px}#maplist .btn.cur{border-color:var(--acc)}#maplist .why{display:block;font-size:.74em;color:var(--ash)}';
  document.head.appendChild(c);
};
G.UI.mapLegend = function () {
  var K = G.AP.ink(), ic = function (inner, vb) { return '<svg width="26" height="26" viewBox="' + (vb || '-20 -20 40 40') + '">' + inner + '</svg>'; };
  var rows = [[ic(G.UI.mapIcon('city', 0, 0, true, K), '-24 -26 48 48'), 'город'], [ic(G.UI.mapIcon('town', 0, 0, true, K), '-22 -24 44 44'), 'городок'], [ic(G.UI.mapIcon('village', 0, 0, true, K)), 'село'], [ic(G.UI.mapIcon('hamlet', 0, 0, true, K)), 'хутор'],
    [ic(G.UI.mapIcon('monastery', 0, 0, true, K)), 'обитель'], [ic(G.UI.mapIcon('ruins', 0, 0, true, K)), 'руины'], [ic(G.UI.mapIcon('wilds', 0, 0, true, K)), 'дикие земли'], [ic(G.UI.mapIcon('', 0, 0, false, K)), 'неизвестное место'],
    [ic(badge(0, 0, GOLD, '!'), '-14 -14 28 28'), 'текущий этап задания'], [ic(badge(0, 0, '#2a2432', '?', GOLD), '-14 -14 28 28'), 'слух: здесь ждёт задание'], [ic(coin(0, 0, 1), '-13 -13 26 26'), 'торговцы'], [ic(bust(0, 0, 0), '-13 -13 26 26'), 'знакомые'],
    [ic(flag(-5, 0, G.UI.FCOL.church, 'calm'), '-10 -10 22 22'), 'фракция (● — война)'], [ic('<circle r="13" fill="' + K.acc + '" opacity=".5"/>'), 'ты здесь'], [ic('<path d="M-18 6 L18 -6" stroke="' + K.hi + '" stroke-width="4" stroke-dasharray="7 5"/>'), 'твой путь'],
    [ic('<path d="M-18 0 H18" stroke="#6d6578" stroke-width="3.5" stroke-dasharray="9 3"/>'), 'спокойная дорога'], [ic('<path d="M-18 0 H18" stroke="' + K.acc + '" stroke-width="3.5" stroke-dasharray="7 5"/>'), 'опасная дорога'],
    [ic('<polygon points="0,-12 -13,1 13,1" fill="' + GOLD + '"/><rect x="-9" y="1" width="18" height="11" fill="' + GOLD + '"/>'), 'твоё убежище']];
  return '<details id="maplegend"><summary>Условные знаки</summary><div class="lg">' + rows.map(function (r) { return '<div>' + r[0] + '<span>' + r[1] + '</span></div>'; }).join('') + '</div></details>';
};
// the places list: here first, then by days; a search narrows it (by a place, a person met there, a shop, a sight)
G.UI.mapList = function (st, q, sel) {
  var here = G.MAP.here(st), hits = G.AT ? G.AT.search(st, q || '') : Object.keys(G.MAP.NODES).filter(function (k) { return G.MAP.seen(st, k); }).map(function (k) { return { id: k, why: '' }; });
  var dd = function (k) { if (k === here) return -1; var pv = G.TV.preview(st, k); return pv ? pv.route.days : 999; };
  hits.sort(function (a, b) { return dd(a.id) - dd(b.id) || (G.MAP.label(st, a.id) < G.MAP.label(st, b.id) ? -1 : 1); });
  if (!hits.length) return '<span class="muted" style="font-size:.86em">Ничего не нашлось среди мест, которые ты знаешь.</span>';
  return hits.map(function (x) { var k = x.id, d = dd(k); return '<button class="btn small' + (k === sel ? ' cur' : '') + '" data-go="' + k + '">' + esc(G.MAP.label(st, k)) + ' · ' + (d < 0 ? 'ты здесь' : d >= 999 ? 'нет дороги' : d + ' дн.') + (x.why ? '<span class="why">' + esc(x.why) + '</span>' : '') + '</button>'; }).join('');
};
// the view: pan and zoom by the SVG viewBox; during a gesture only a CSS transform moves (cheap), the viewBox is set when it ends
G.UI.mapView = function (m, st, sel0) {
  var wrap = m.querySelector('#mapwrap'), holder = m.querySelector('#mapholder'), mv = { sel: sel0 || null, noClick: 0 }, svg = null;
  var W = function () { return wrap.clientWidth || 330; }, H = function () { return wrap.clientHeight || 400; };
  var fitW = function () { return Math.max(1000, 700 * W() / H()) * 1.04; };
  var here = G.MAP.NODES[G.MAP.here(st)];
  if (G.UI._mapVB && G.UI._mapVB.st !== st) G.UI._mapVB = null; // another game: start from the hero again
  var v = G.UI._mapVB ? { cx: G.UI._mapVB.cx, cy: G.UI._mapVB.cy, w: G.UI._mapVB.w } : { cx: here.x, cy: here.y, w: Math.min(fitW(), 500) };
  var clamp = function () { v.w = Math.max(230, Math.min(fitW(), v.w)); v.cx = Math.max(0, Math.min(1000, v.cx)); v.cy = Math.max(0, Math.min(700, v.cy)); };
  var apply = function () { clamp(); if (!svg) return; var w = v.w, h = w * H() / W(); svg.setAttribute('viewBox', (v.cx - w / 2).toFixed(1) + ' ' + (v.cy - h / 2).toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1)); svg.style.transform = '';
    var u = w / W(), nl = Math.max(15, Math.min(32, 12.5 * u)); svg.style.setProperty('--nl', nl.toFixed(1) + 'px'); svg.style.setProperty('--hl', Math.max(14, Math.min(28, 11 * u)).toFixed(1) + 'px'); svg.style.setProperty('--dl', Math.max(13, Math.min(26, 10.5 * u)).toFixed(1) + 'px');
    svg.querySelectorAll('[data-fy]').forEach(function (g) { g.setAttribute('transform', 'translate(0 ' + (nl - 21).toFixed(1) + ')'); });
    var sc = m.querySelector('.mscale'); if (sc) sc.textContent = '×' + (1000 / v.w).toFixed(1);
    G.UI._mapVB = { cx: v.cx, cy: v.cy, w: v.w, st: st }; };
  mv.view = function () { return { cx: v.cx, cy: v.cy, w: v.w }; };
  mv.render = function () { holder.innerHTML = G.UI.mapSvg(st, mv.sel); svg = holder.querySelector('svg'); svg.removeAttribute('width'); apply(); };
  var anim = 0;
  mv.go = function (t, ms) { var a = { cx: v.cx, cy: v.cy, w: v.w }, t0 = 0, id = ++anim; ms = ms === undefined ? 240 : ms;
    if (!ms || !window.requestAnimationFrame) { v.cx = t.cx; v.cy = t.cy; v.w = t.w; apply(); return; }
    var step = function (ts) { if (id !== anim) return; if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / ms), e = 1 - Math.pow(1 - k, 3); v.cx = a.cx + (t.cx - a.cx) * e; v.cy = a.cy + (t.cy - a.cy) * e; v.w = a.w + (t.w - a.w) * e; apply(); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step); };
  mv.zoomAt = function (px, py, f, ms) { var u = v.w / W(), mx = v.cx + (px - W() / 2) * u, my = v.cy + (py - H() / 2) * (v.w * H() / W()) / H(); var nw = Math.max(230, Math.min(fitW(), v.w * f)), k = nw / v.w;
    mv.go({ cx: mx - (mx - v.cx) * k, cy: my - (my - v.cy) * k, w: nw }, ms); };
  mv.center = function (id, ms) { var n = G.MAP.NODES[id]; if (n) mv.go({ cx: n.x, cy: n.y, w: Math.min(v.w, 560) }, ms); };
  mv.fit = function () { mv.go({ cx: 500, cy: 350, w: fitW() }); };
  // gestures (listeners on the window while a finger is down: a captured pointer would steal the tap from the place under it)
  var pts = {}, base = null, moved = false, lastTap = 0;
  var rel = function (e) { var r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  var ids = function () { return Object.keys(pts); };
  var rebase = function () { var k = ids(), tr = base ? base.cur : { tx: 0, ty: 0, s: 1 }; base = { tx: tr.tx, ty: tr.ty, s: tr.s, cur: tr };
    if (k.length === 1) { base.p = { x: pts[k[0]].x, y: pts[k[0]].y }; } else if (k.length >= 2) { var a = pts[k[0]], b = pts[k[1]]; base.d = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)); base.mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; } };
  var show = function (tr) { base.cur = tr; if (svg) svg.style.transform = 'translate(' + tr.tx.toFixed(1) + 'px,' + tr.ty.toFixed(1) + 'px) scale(' + tr.s.toFixed(4) + ')'; };
  var commit = function () { var tr = base && base.cur; if (!tr || (tr.tx === 0 && tr.ty === 0 && tr.s === 1)) { if (svg) svg.style.transform = ''; return; }
    var u = v.w / W(), x0 = v.cx - v.w / 2, y0 = v.cy - (v.w * H() / W()) / 2, nx = x0 + (-tr.tx / tr.s) * u, ny = y0 + (-tr.ty / tr.s) * u, nw = v.w / tr.s;
    v.w = nw; v.cx = nx + nw / 2; v.cy = ny + (nw * H() / W()) / 2; apply(); };
  var onMove = function (e) { if (!pts[e.pointerId]) return; pts[e.pointerId] = rel(e); var k = ids(), tr;
    if (k.length === 1 && base.p) { var dx = pts[k[0]].x - base.p.x, dy = pts[k[0]].y - base.p.y; if (Math.abs(dx) + Math.abs(dy) > 7) moved = true; if (!moved) return; wrap.classList.add('drag'); tr = { tx: base.tx + dx, ty: base.ty + dy, s: base.s }; }
    else if (k.length >= 2 && base.d) { var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; moved = true;
      var s = base.s * d / base.d, lim = v.w / s; if (lim < 230) s = v.w / 230; if (lim > fitW()) s = v.w / fitW(); var p0x = (base.mid.x - base.tx) / base.s, p0y = (base.mid.y - base.ty) / base.s; tr = { tx: mid.x - s * p0x, ty: mid.y - s * p0y, s: s }; }
    if (tr) { show(tr); if (e.cancelable) e.preventDefault(); } };
  var onUp = function (e) { if (!pts[e.pointerId]) return; delete pts[e.pointerId];
    if (!ids().length) { commit(); base = null; wrap.classList.remove('drag'); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      if (moved) mv.noClick = Date.now() + 350;
      else if (e.type === 'pointerup') { var now = Date.now(), p = rel(e); if (now - lastTap < 320 && lastTap) { lastTap = 0; mv.zoomAt(p.x, p.y, 0.6); } else lastTap = now; } }
    else rebase(); };
  wrap.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('.mzoom')) return; if (e.button > 0) return; anim++;
    if (!ids().length) { moved = false; base = null; window.addEventListener('pointermove', onMove, { passive: false }); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp); }
    else { commit(); base = null; } // a second finger: start the pinch from the committed view
    pts[e.pointerId] = rel(e); rebase(); });
  wrap.addEventListener('wheel', function (e) { e.preventDefault(); var p = rel(e); mv.zoomAt(p.x, p.y, e.deltaY > 0 ? 1.2 : 1 / 1.2, 120); }, { passive: false });
  // taps: a place selects it, a road tells about itself
  wrap.addEventListener('click', function (e) { if (Date.now() < mv.noClick) return; var t = e.target; if (!t.closest || t.closest('.mzoom')) return;
    var g = t.closest('[data-node]'); if (g) { mv.select(g.getAttribute('data-node')); return; }
    var pv = t.closest('[data-prov]'); if (pv) { if (G.UI.codex) G.UI.codex('realm:p-' + pv.getAttribute('data-prov')); return; }
    var r = t.closest('[data-road]'); if (r) { var R = G.MAP.ROADS[+r.getAttribute('data-road')]; if (R) G.UI.toast((R[3] ? R[3] + ': ' : '') + G.MAP.label(st, R[0]) + ' — ' + G.MAP.label(st, R[1]) + ' · ' + R[2] + ' дн. · опасность ' + R[4] + '/5', 2600); } });
  m.querySelectorAll('.mzoom [data-z]').forEach(function (b) { b.onclick = function () { var z = b.dataset.z; if (z === 'in') mv.zoomAt(W() / 2, H() / 2, 0.7); if (z === 'out') mv.zoomAt(W() / 2, H() / 2, 1 / 0.7); if (z === 'me') mv.center(G.MAP.here(st)); if (z === 'fit') mv.fit(); }; });
  // selecting a place: the sheet and the route change, the zoom stays
  mv.select = function (id, pan) { mv.sel = id && G.MAP.NODES[id] && G.MAP.seen(st, id) ? id : null; mv.render();
    var side = m.querySelector('#mapside'); side.innerHTML = G.UI.mapInfo(st, mv.sel); G.UI.mapBindSide(m, mv);
    m.querySelectorAll('#maplist [data-go]').forEach(function (b) { b.classList.toggle('cur', b.dataset.go === mv.sel); });
    if (pan && mv.sel) mv.center(mv.sel); };
  window.addEventListener('resize', function rs() { if (!document.body.contains(wrap)) { window.removeEventListener('resize', rs); return; } apply(); });
  return mv;
};
G.UI.mapBindSide = function (m, mv) {
  var go = m.querySelector('#bGo'); if (go) go.onclick = function () { G.UI.travelAsk(mv.sel); };
  m.querySelectorAll('#mapside [data-pick]').forEach(function (b) { b.onclick = function () { mv.select(b.dataset.pick, true); }; });
  m.querySelectorAll('#mapside [data-cx]').forEach(function (b) { b.onclick = function () { if (G.UI.codex) G.UI.codex(b.dataset.cx); }; });
};
G.UI.map = function (sel, ask) {
  var st = G.UI.st; G.MAP.ensure(st); G.UI.mapCss(); document.querySelectorAll('.modal.mapm').forEach(function (x) { x.remove(); });
  if (sel && (!G.MAP.NODES[sel] || !G.MAP.seen(st, sel))) sel = null;
  var here = G.MAP.here(st), L = G.UI.mapLayers();
  var body = '<div class="mlays">' + G.UI.MAPL.map(function (l) { return '<button data-lay="' + l[0] + '" class="' + (L[l[0]] ? 'on' : '') + '">' + l[1] + '</button>'; }).join('') + '</div>' +
    '<div id="mapwrap" class="' + G.UI.MAPL.filter(function (l) { return !L[l[0]]; }).map(function (l) { return 'L-' + l[0]; }).join(' ') + '"><div id="mapholder"></div>' +
    '<div class="mzoom"><button data-z="in" title="Приблизить">+</button><button data-z="out" title="Отдалить">−</button><button data-z="me" title="Ко мне">◎</button><button data-z="fit" title="Вся страна">⤢</button></div><div class="mscale"></div></div>' +
    '<div id="mapside">' + G.UI.mapInfo(st, sel) + '</div>' + G.UI.mapLegend() +
    '<h3 style="margin:10px 0 4px">Места</h3><input id="mapq" type="search" placeholder="Найти: место, знакомый, лавка, трактир…" autocomplete="off"><div id="maplist" style="display:flex;flex-wrap:wrap;gap:2px">' + G.UI.mapList(st, '', sel) + '</div>' +
    '<p class="muted" style="font-size:.78em;margin-top:8px">Ты в месте «' + esc(G.MAP.NODES[here].name) + '». День ' + (st.day || 1) + ', в пути всего ' + (st.tdays || 0) + ' дн. Пайки: ' + G.TV.rations(st.pc) + '. Полдня пути — без пайка, каждый полный день — один паёк; без пайка герой голодает (−1к4 хитов за день). В дороге возможны встречи — чем опаснее путь, тем чаще.</p>';
  var m = G.UI.modal('Карта Вельмарки', body); m.classList.add('mapm');
  var mv = m._mv = G.UI.mapView(m, st, sel); mv.render(); G.UI.mapBindSide(m, mv);
  if (sel) mv.center(sel, 0);
  m.querySelectorAll('[data-lay]').forEach(function (b) { b.onclick = function () { var k = b.dataset.lay, on = !b.classList.contains('on'); b.classList.toggle('on', on); G.UI.mapLayerSet(k, on); m.querySelector('#mapwrap').classList.toggle('L-' + k, !on); }; });
  var bindList = function () { m.querySelectorAll('#maplist [data-go]').forEach(function (b) { b.onclick = function () { mv.select(b.dataset.go, true); m.querySelector('#mapwrap').scrollIntoView({ block: 'nearest' }); }; }); };
  bindList();
  var qi = m.querySelector('#mapq'); qi.oninput = function () { m.querySelector('#maplist').innerHTML = G.UI.mapList(st, qi.value, mv.sel); bindList(); };
  var go = m.querySelector('#bGo');
  if (ask && sel && go && !go.disabled) G.UI.travelAsk(sel);
  return m;
};
})();
G.UI.travelAsk = function (dest) {
  var st = G.UI.st, pv = G.TV.preview(st, dest); if (!pv) return;
  G.UI.confirm('Отправиться в «' + G.MAP.label(st, dest) + '»? Путь: ' + pv.names.join(' → ') + '. Займёт ' + pv.route.days + ' дн., уйдёт пайков: ' + pv.cost.rations + ' (у тебя ' + pv.cost.have + ')' + (pv.cost.short ? ', не хватит ' + pv.cost.short + ' — будешь голодать' : '') + '. Опасность дороги ' + pv.route.danger + '/5: возможна встреча.', function () { G.UI.travelGo(dest); });
};
G.UI.travelGo = async function (dest) {
  var st = G.UI.st; if (G.UI.busy) return; if (!G.LLM.online()) { G.UI.needKey('offline', G.UI.game); return; }
  G.UI.closeModals(); G.UI.busy = true; G.UI.stream = ''; G.UI.renderGame(); var r;
  try { r = await G.TV.go(st, dest, G.UI.hooks()); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; }
  if (G.UI.st !== st) return; // v0.9.3
  G.UI.busy = false; G.UI.stream = null;
  if (!r.ok) { if (r.error) st.log.push({ t: 'err', s: G.LLM.explain(r.error) }); G.UI.toast(r.why || 'Путь не начат'); }
  G.DM.autosave(st); G.UI.renderGame(); G.UI.renderTop();
};
G.UI.avatarKey = '';
G.UI.renderAvatar = function () { var st = G.UI.st, el = $('#tAv'); if (!el || !st || !st.pc) return; var c = st.pc, k = JSON.stringify([c.look, c.race, c.cls, c.gender, G.AP.armorKind(c), G.ART.theme()]); if (k === G.UI.avatarKey && el.firstChild) return; G.UI.avatarKey = k; el.innerHTML = G.AP.svg(c, { size: 30 }); };

// v0.6.2: palette switch redraws what is already on screen (header portrait, enemy prints)
G.UI.redrawArt = function () { try { G.UI.avatarKey = null; G.UI.renderAvatar(); document.querySelectorAll('canvas[data-look]').forEach(function (cv) { G.ART.enemy(cv, cv.dataset.look, cv.dataset.hurt === '1'); }); } catch (e) {} };
