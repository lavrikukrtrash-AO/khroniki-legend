// c0zzz_map: v0.5.7 country map screen (procedural SVG, no tiles): provinces, river, roads, discovered vs unknown places, hero position,
// tap a place -> info -> «Отправиться» -> confirm -> travel. Travel is never automatic.
G.UI.mapSvg = function (st, sel) {
  G.MAP.ensure(st); var here = G.MAP.here(st), N = G.MAP.NODES, s = [], rnd = G.makeRng(1709);
  s.push('<svg id="mapsvg" viewBox="0 0 1000 700" width="100%" xmlns="http://www.w3.org/2000/svg" style="display:block;border-radius:10px;touch-action:manipulation">');
  s.push('<defs><radialGradient id="mpbg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#e3d2a8"/><stop offset=".7" stop-color="#c9b282"/><stop offset="1" stop-color="#7a6440"/></radialGradient><filter id="mpbl"><feGaussianBlur stdDeviation="28"/></filter><pattern id="mpsw" width="18" height="10" patternUnits="userSpaceOnUse"><path d="M2 8 q3 -6 6 0 M10 8 q3 -6 6 0" stroke="#4d5a2a" stroke-width="1.4" fill="none" opacity=".55"/></pattern></defs>');
  s.push('<rect width="1000" height="700" fill="url(#mpbg)"/>');
  // provinces: soft colour fields around their places
  Object.keys(G.MAP.PROV).forEach(function (pk) { var pr = G.MAP.PROV[pk], ids = Object.keys(N).filter(function (k) { return N[k].prov === pk; }); s.push('<g filter="url(#mpbl)" opacity=".42">' + ids.map(function (k) { return '<circle cx="' + N[k].x + '" cy="' + N[k].y + '" r="95" fill="' + pr.col + '"/>'; }).join('') + '</g>'); });
  // terrain: mountains (north-west), forest (north-east), swamp (south), river Вельма and lake
  for (var i = 0; i < 26; i++) { var mx = 30 + rnd() * 260, my = 20 + rnd() * 150; s.push('<path d="M' + Math.round(mx - 14) + ' ' + Math.round(my + 12) + ' L' + Math.round(mx) + ' ' + Math.round(my - 10) + ' L' + Math.round(mx + 14) + ' ' + Math.round(my + 12) + '" stroke="#5a4a32" stroke-width="2" fill="#b49e72" opacity=".75"/>'); }
  for (var j = 0; j < 70; j++) { var fx = 640 + rnd() * 240, fy = 30 + rnd() * 230; s.push('<circle cx="' + Math.round(fx) + '" cy="' + Math.round(fy) + '" r="' + (5 + Math.round(rnd() * 4)) + '" fill="#3f5a36" opacity=".5"/>'); }
  s.push('<ellipse cx="510" cy="520" rx="120" ry="60" fill="url(#mpsw)"/><ellipse cx="400" cy="620" rx="60" ry="26" fill="#6f8c96" opacity=".7"/>');
  s.push('<path d="M430 0 C400 120, 340 250, 320 370 S270 470, 245 520 S300 600, 390 625" stroke="#5f7f8c" stroke-width="9" fill="none" opacity=".75" stroke-linecap="round"/><text x="352" y="250" font-size="20" fill="#3e5a66" font-style="italic" transform="rotate(-72 352 250)">р. Вельма</text>');
  // roads
  G.MAP.ROADS.forEach(function (r) { if (!G.MAP.roadVisible(st, r)) return; var a = N[r[0]], b = N[r[1]], col = r[4] >= 4 ? '#7a2a1e' : r[4] >= 3 ? '#8a5a2a' : '#5a4a32';
    s.push('<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + col + '" stroke-width="4" stroke-dasharray="' + (r[4] >= 3 ? '10 7' : '16 4') + '" opacity=".85"/>');
    s.push('<text x="' + Math.round((a.x + b.x) / 2) + '" y="' + Math.round((a.y + b.y) / 2 - 6) + '" font-size="19" fill="#3a2a1a" text-anchor="middle" font-weight="bold">' + r[2] + ' дн.</text>'); });
  // province names
  Object.keys(G.MAP.PROV).forEach(function (pk) { var ids = Object.keys(N).filter(function (k) { return N[k].prov === pk; }), x = 0, y = 0; ids.forEach(function (k) { x += N[k].x; y += N[k].y; }); x /= ids.length; y /= ids.length; s.push('<text x="' + Math.round(x) + '" y="' + Math.round(y + 64) + '" font-size="22" fill="#2a1e12" opacity=".45" text-anchor="middle" letter-spacing="3">' + G.MAP.PROV[pk].name.toUpperCase() + '</text>'); });
  // places
  Object.keys(N).forEach(function (k) { var n = N[k], known = G.MAP.known(st, k), seen = G.MAP.seen(st, k); if (!seen) return; var x = n.x, y = n.y, t = n.type, ic;
    if (!known) ic = '<circle cx="' + x + '" cy="' + y + '" r="15" fill="#8a7a5a" stroke="#3a2a1a" stroke-width="2"/><text x="' + x + '" y="' + (y + 8) + '" font-size="24" text-anchor="middle" fill="#1a120a" font-weight="bold">?</text>';
    else if (t === 'city') ic = '<rect x="' + (x - 18) + '" y="' + (y - 14) + '" width="36" height="26" fill="#6b4a2a" stroke="#1a120a" stroke-width="2"/><path d="M' + (x - 18) + ' ' + (y - 14) + ' l0 -8 l7 0 l0 4 l8 0 l0 -10 l6 0 l0 10 l8 0 l0 -4 l7 0 l0 8" fill="#6b4a2a" stroke="#1a120a" stroke-width="2"/>';
    else if (t === 'town') ic = '<rect x="' + (x - 13) + '" y="' + (y - 10) + '" width="26" height="20" fill="#7a5a34" stroke="#1a120a" stroke-width="2"/><path d="M' + (x - 15) + ' ' + (y - 10) + ' L' + x + ' ' + (y - 22) + ' L' + (x + 15) + ' ' + (y - 10) + ' Z" fill="#8a3a2a" stroke="#1a120a" stroke-width="2"/>';
    else if (t === 'village') ic = '<circle cx="' + x + '" cy="' + y + '" r="11" fill="#9a7a4a" stroke="#1a120a" stroke-width="2"/><path d="M' + (x - 7) + ' ' + (y + 1) + ' L' + x + ' ' + (y - 7) + ' L' + (x + 7) + ' ' + (y + 1) + '" stroke="#1a120a" stroke-width="2" fill="none"/>';
    else if (t === 'hamlet') ic = '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#a08a5a" stroke="#1a120a" stroke-width="2"/>';
    else if (t === 'monastery') ic = '<circle cx="' + x + '" cy="' + y + '" r="12" fill="#d8c8a0" stroke="#1a120a" stroke-width="2"/><path d="M' + x + ' ' + (y - 9) + ' v18 M' + (x - 6) + ' ' + (y - 3) + ' h12" stroke="#1a120a" stroke-width="2.5"/>';
    else if (t === 'ruins') ic = '<path d="M' + (x - 13) + ' ' + (y + 10) + ' v-14 l5 4 v-8 l6 6 l4 -5 v17 Z" fill="#5a4a3a" stroke="#1a120a" stroke-width="2"/><path d="M' + (x - 15) + ' ' + (y + 12) + ' h30" stroke="#1a120a" stroke-width="2"/>';
    else ic = '<path d="M' + (x - 13) + ' ' + (y + 10) + ' L' + x + ' ' + (y - 12) + ' L' + (x + 13) + ' ' + (y + 10) + ' Z" fill="#6a5a3a" stroke="#1a120a" stroke-width="2"/>';
    var isHere = k === here, isSel = k === sel;
    s.push('<g data-node="' + k + '" style="cursor:pointer">' + (isSel ? '<circle cx="' + x + '" cy="' + y + '" r="30" fill="none" stroke="#f0d070" stroke-width="4"/>' : '') + (isHere ? '<circle cx="' + x + '" cy="' + y + '" r="24" fill="#c0392b" opacity=".35"><animate attributeName="r" values="20;30;20" dur="2s" repeatCount="indefinite"/></circle>' : '') + ic +
      '<text x="' + x + '" y="' + (y + 36) + '" font-size="21" text-anchor="middle" fill="#1a120a" font-weight="bold" stroke="#e3d2a8" stroke-width="4" paint-order="stroke">' + (known ? n.name : '?') + '</text>' + (isHere ? '<text x="' + x + '" y="' + (y - 28) + '" font-size="19" text-anchor="middle" fill="#7a1a10" font-weight="bold" stroke="#e3d2a8" stroke-width="4" paint-order="stroke">ты здесь</text>' : '') +
      '<circle cx="' + x + '" cy="' + y + '" r="40" fill="transparent"/></g>'); });
  s.push('<g transform="translate(940 640)"><circle r="34" fill="#e3d2a8" stroke="#3a2a1a" stroke-width="2" opacity=".85"/><path d="M0 -28 L7 0 L0 28 L-7 0 Z" fill="#3a2a1a"/><text y="-36" font-size="18" text-anchor="middle" fill="#3a2a1a">С</text></g>');
  s.push('</svg>'); return s.join('');
};
G.UI.mapInfo = function (st, id) {
  var here = G.MAP.here(st); if (!id) return '<p class="muted" style="font-size:.85em">Нажми на место на карте или выбери из списка ниже. Путь начнётся только после твоего подтверждения.</p>';
  var n = G.MAP.NODES[id], known = G.MAP.known(st, id), skulls = '☠'.repeat(n.danger) + '·'.repeat(5 - n.danger), p = G.W.PLACES[id];
  var h = '<div class="card" id="mapInfo" data-id="' + id + '"><b>' + esc(known ? n.name : 'Неизвестное место') + '</b>' + (known ? ' <span class="muted">· ' + G.MAP.TYPE_RU[n.type] + ' · ' + G.MAP.PROV[n.prov].name + '</span>' : '') +
    (known ? '<p style="margin:4px 0;font-size:.88em">' + esc(p ? p.desc : G.W.regions[n.entry].desc).slice(0, 260) + '</p><p class="muted" style="margin:2px 0;font-size:.82em">Опасность: <span style="color:#c0392b;letter-spacing:1px">' + skulls + '</span> · настроение: ' + esc(n.mood) + (n.factions && n.factions.length ? '<br>Фракции: ' + n.factions.map(function (f) { return esc(G.W.factions[f].name); }).join(', ') : '') + (G.TR ? '<br>Торговцы: ' + (Object.keys(G.TR.M).filter(function (k) { return n.regions.indexOf(G.TR.M[k].region) >= 0; }).map(function (k) { return esc(G.TR.M[k].name); }).join(', ') || 'нет') : '') + '</p>' : '<p class="muted" style="font-size:.85em">Туда ведёт дорога, но что там — ты не знаешь.</p>');
  if (id === here) h += '<p style="margin:4px 0"><span class="chip good">ты здесь</span></p>';
  else { var pv = G.TV.preview(st, id), why = G.TV.can(st);
    if (!pv) h += '<p class="muted" style="font-size:.85em">Дороги туда ты пока не знаешь — расспроси местных.</p>';
    else h += '<p style="margin:4px 0;font-size:.88em">Путь: ' + pv.names.map(esc).join(' → ') + '<br>' + pv.route.days + ' дн. · пайков: ' + pv.cost.rations + ' (у тебя ' + pv.cost.have + ')' + (pv.cost.short ? ' <span class="chip bad">не хватит ' + pv.cost.short + '</span>' : '') + ' · опасность дороги ' + pv.route.danger + '/5</p><button class="btn red" id="bGo" style="width:100%"' + (why || G.UI.busy ? ' disabled' : '') + '>Отправиться</button>' + (why ? '<p class="muted" style="font-size:.8em">' + esc(why) + '</p>' : ''); }
  return h + '</div>';
};
G.UI.map = function (sel, ask) {
  var st = G.UI.st; G.MAP.ensure(st); document.querySelectorAll('.modal.mapm').forEach(function (x) { x.remove(); });
  var here = G.MAP.here(st), list = Object.keys(G.MAP.NODES).filter(function (k) { return k !== here && G.TV.preview(st, k); }).sort(function (a, b) { return G.TV.preview(st, a).route.days - G.TV.preview(st, b).route.days; });
  var body = '<div id="mapwrap">' + G.UI.mapSvg(st, sel) + '</div><div id="mapside">' + G.UI.mapInfo(st, sel) + '</div>' +
    '<h3 style="margin:10px 0 4px">Куда можно пойти</h3><div id="maplist" style="display:flex;flex-wrap:wrap;gap:6px">' + (list.length ? list.map(function (k) { var pv = G.TV.preview(st, k); return '<button class="btn small" data-go="' + k + '">' + esc(G.MAP.label(st, k)) + ' · ' + pv.route.days + ' дн.</button>'; }).join('') : '<span class="muted">Отсюда нет известных дорог.</span>') + '</div>' +
    '<p class="muted" style="font-size:.78em;margin-top:8px">Ты в месте «' + esc(G.MAP.NODES[here].name) + '». День ' + (st.day || 1) + ', в пути всего ' + (st.tdays || 0) + ' дн. Пайки: ' + G.TV.rations(st.pc) + '. Полдня пути — без пайка, каждый полный день — один паёк; без пайка герой голодает (−1к4 хитов за день). В дороге возможны встречи — чем опаснее путь, тем чаще.</p>';
  var m = G.UI.modal('Карта Вельмарки', body); m.classList.add('mapm');
  var pick = function (k) { G.UI.map(k); };
  m.querySelectorAll('[data-node]').forEach(function (g) { g.addEventListener('click', function () { pick(g.getAttribute('data-node')); }); });
  m.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { pick(b.dataset.go); }; });
  var go = $('#bGo', m); if (go) go.onclick = function () { G.UI.travelAsk(sel); };
  if (ask && sel && go && !go.disabled) G.UI.travelAsk(sel);
  return m;
};
G.UI.travelAsk = function (dest) {
  var st = G.UI.st, pv = G.TV.preview(st, dest); if (!pv) return;
  G.UI.confirm('Отправиться в «' + G.MAP.label(st, dest) + '»? Путь: ' + pv.names.join(' → ') + '. Займёт ' + pv.route.days + ' дн., уйдёт пайков: ' + pv.cost.rations + ' (у тебя ' + pv.cost.have + ')' + (pv.cost.short ? ', не хватит ' + pv.cost.short + ' — будешь голодать' : '') + '. Опасность дороги ' + pv.route.danger + '/5: возможна встреча.', function () { G.UI.travelGo(dest); });
};
G.UI.travelGo = async function (dest) {
  var st = G.UI.st; if (G.UI.busy) return; if (!G.LLM.online()) { G.UI.needKey('offline', G.UI.game); return; }
  G.UI.closeModals(); G.UI.busy = true; G.UI.stream = ''; G.UI.renderGame(); var r;
  try { r = await G.TV.go(st, dest, G.UI.hooks()); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; }
  G.UI.busy = false; G.UI.stream = null;
  if (!r.ok) { if (r.error) st.log.push({ t: 'err', s: G.LLM.explain(r.error) }); G.UI.toast(r.why || 'Путь не начат'); }
  G.DM.autosave(st); G.UI.renderGame(); G.UI.renderTop();
};
G.UI.avatarKey = '';
G.UI.renderAvatar = function () { var st = G.UI.st, el = $('#tAv'); if (!el || !st || !st.pc) return; var c = st.pc, k = JSON.stringify([c.look, c.race, c.cls, c.gender, G.AP.armorKind(c)]); if (k === G.UI.avatarKey && el.firstChild) return; G.UI.avatarKey = k; el.innerHTML = G.AP.svg(c, { size: 30 }); };
