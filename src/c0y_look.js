// c0y_look (v0.5.1): gender + appearance editor, used in character creation, from the character sheet and for old saves. v0.6.2.2: pixel-art editor.
G.LK = {};
G.LK.CHIP = 'display:inline-block;width:auto;flex:0 0 auto;min-height:44px;padding:9px 14px;margin:3px;font-size:.95em';
// v0.6.1.2: sectioned editor — sticky preview, ready-made looks, undo, per-section dice, tone sliders, several small items at once
G.LK.PRESETS = [
  ['veteran', 'Ветеран', { age: 45, body: 'strong', shoulders: 'broad', hairLen: 'short', hairStyle: 'messy', face: 'square', brows: 'thick', nose: 'broken', mood: 'stern', beard: 'short', marks: 'scar_face', tattoo: 'none', paint: 'none', head: 'none', acc: [] }],
  ['pilgrim', 'Паломник', { age: 35, body: 'thin', hairLen: 'mid', hairStyle: 'loose', face: 'gaunt', mood: 'weary', paint: 'ash', head: 'hood', acc: ['amulet'], marks: 'none' }],
  ['noble', 'Лишённый наследства', { age: 28, body: 'lean', shoulders: 'mid', hairLen: 'long', hairStyle: 'back', face: 'oval', eyeShape: 'hooded', brows: 'arched', nose: 'straight', mood: 'cold', beard: 'moustache', head: 'circlet', acc: ['chain', 'earring'], paint: 'none', marks: 'none', tattoo: 'none' }],
  ['tramp', 'Бродяга', { age: 30, body: 'lean', hairLen: 'mid', hairStyle: 'messy', face: 'gaunt', skin: 'ruddy', mood: 'calm', beard: 'stubble', head: 'kerchief', acc: [], paint: 'none' }],
  ['healer', 'Знахарь', { age: 40, hairLen: 'long', hairStyle: 'braid', eyes: 'odd', paint: 'kohl', head: 'headband', acc: ['amulet', 'earrings'], mood: 'calm', beard: 'goatee' }],
  ['raider', 'Речной головорез', { age: 32, body: 'muscular', shoulders: 'broad', hairLen: 'mid', hairStyle: 'mohawk', paint: 'war', marks: 'claws', tattoo: 'face', acc: ['nosering'], beard: 'forked', mood: 'angry', head: 'none' }],
  ['plague', 'Переживший хворь', { age: 50, skin: 'ashen', hairColor: 'grey', hairLen: 'short', marks: 'pox', brows: 'frown', mood: 'weary', eyeShape: 'hooded', head: 'hood', paint: 'none', acc: [] }],
  ['wanderer', 'Душа компании', { age: 26, body: 'lean', hairLen: 'mid', hairStyle: 'side', face: 'round', eyeShape: 'big', mood: 'smile', brows: 'arched', beard: 'none', marks: 'mole', tattoo: 'none', head: 'none', paint: 'none', acc: ['earring'] }],
  ['steppe', 'Из степей', { age: 30, body: 'strong', hairLen: 'long', hairStyle: 'twin', face: 'sharp', eyeShape: 'tilted', skin: 'tan', mood: 'calm', tattoo: 'cheek', marks: 'none', head: 'headband', paint: 'none', acc: ['amulet'] }]
];
// v0.6.2.2: pixel editor — square pixel swatches, pixel buttons and font, a framed pixel preview with a zoom, ready looks shown as tiny portraits
G.LK.swatch = function (k, v) { var C = G.AP.COLORS[k]; if (!C) return ''; var col = k === 'eyes' && v === 'odd' ? 'linear-gradient(90deg,' + C.brown + ' 50%,' + C.blue + ' 50%)' : C[v]; if (!col) return ''; return '<span style="background:' + col + '" class="lksw"></span>'; };
// during creation there is no inventory yet: show the armour the class starts with, so the face in the editor matches the sheet
G.LK.KIT = { bard: 'leather', druid: 'leather', fighter: 'chain_mail', paladin: 'chain_mail', ranger: 'scale_mail', rogue: 'leather', warlock: 'leather' };
G.LK.pc = function (d, look) { var cls = d.cls || 'fighter'; return { gender: G.GN.of(d), look: look || G.AP.norm(d.look, d.gender), cls: cls, race: d.race || 'human', ancestry: d.ancestry, inv: d.inv || (G.LK.KIT[cls] ? [{ id: G.LK.KIT[cls], eq: true }] : []) }; };
G.LK.PV = 112; // preview width, px
// v0.9.7: option buttons with a head close-up of the hero as that option would make them (drawn a few at a time after the editor opens)
G.LK.THUMB = { face: 'head', eyeShape: 'face', mood: 'face', hairStyle: 'head', beard: 'head' };
G.LK.TH = 44;
G.LK.thumbs = function (root, d) {
  var list = Array.prototype.slice.call(root.querySelectorAll('.lkth[data-th]')), gen = (G.LK._thGen = (G.LK._thGen || 0) + 1), base = Object.assign(G.LK.pc(d), { inv: [] }); // no gear on the close-ups: a helmet or a hilt would hide the hair
  var step = function () { if (gen !== G.LK._thGen) return; var t0 = Date.now();
    while (list.length && Date.now() - t0 < 24) { var el = list.shift(); if (!el.isConnected && root.isConnected === false) return; var p = el.dataset.th.split('|'), lk = Object.assign({}, base.look); lk[p[0]] = p[1];
      if (p[0] === 'beard' && G.AP.BEARDISH[lk.face]) lk.face = 'plain'; if (p[0] === 'face' && G.AP.BEARDISH[base.look.face]) lk.beard = base.look.face;
      try { el.innerHTML = G.AP.svg(Object.assign({}, base, { look: G.AP.norm(lk, base.gender) }), { head: G.LK.THUMB[p[0]], size: G.LK.TH }); } catch (e) { if (G.DEBUG) throw e; } el.removeAttribute('data-th'); }
    if (list.length) setTimeout(step, 0); };
  setTimeout(step, 0);
};
G.LK.fieldHtml = function (f, look, g, d) {
  if (f.male && g === 'f') return '';
  if (f.k === 'clothes' || f.k === 'armorVis' || f.k === 'clothCol') return G.LK.dressHtml(f, look, g, d || {});
  if (f.k === 'hairStyle' && look.hairLen === 'bald') return '';
  var CH = G.LK.CHIP, h = '<div class="lkf"><div class="lklbl">' + f.name + '</div><div class="lkrow" style="display:flex;flex-wrap:wrap;align-items:center">';
  if (f.num) h += '<button class="btn" data-lk-age="-1" style="' + CH + '">−</button><input type="number" id="lkAge" min="18" max="90" inputmode="numeric" value="' + look.age + '" style="width:76px;min-height:44px;text-align:center;font-size:1.05em;margin:3px"><button class="btn" data-lk-age="1" style="' + CH + '">+</button><span class="muted" style="font-size:.8em;margin-left:6px">лет (18–90)</span></div><div class="lkrow" style="display:flex;flex-wrap:wrap">';
  var fhv = G.AP.facial(look), opts = f.opts.filter(function (o) { return !(f.k === 'face' && G.AP.BEARDISH[o[0]]); });
  if (f.multi) { h += '<button class="btn' + (look[f.k].length ? '' : ' red') + '" data-lk-mnone="' + f.k + '" style="' + CH + '">нет</button>'; }
  var th = G.LK.THUMB[f.k] && !(f.k === 'hairStyle' && look.hairLen === 'bald');
  h += opts.map(function (o) {
    var on = f.num ? look.age === o[0] : f.multi ? look[f.k].indexOf(o[0]) >= 0 : f.k === 'beard' ? fhv === o[0] : f.k === 'face' && G.AP.BEARDISH[look.face] ? o[0] === 'plain' : look[f.k] === o[0];
    return '<button class="btn' + (on ? ' red' : '') + '" ' + (f.multi ? 'data-lk-m="' + f.k + '"' : 'data-lk-f="' + f.k + '"') + ' data-lk-v="' + o[0] + '" style="' + CH + (th ? ';padding:4px 10px 4px 4px;display:inline-flex;align-items:center;gap:6px' : '') + '">' + (th ? '<span class="lkth" data-th="' + f.k + '|' + o[0] + '"></span>' : '') + G.LK.swatch(f.k, o[0]) + o[1] + '</button>';
  }).join('');
  if (f.multi) h += '<span class="muted" style="font-size:.78em;margin-left:4px">до ' + f.multi + '</span>';
  return h + '</div></div>';
};
// v0.6.3: clothes — styles (special outfits only while the hero owns them), colours, armour shown or hidden on the portrait
G.LK.dressHtml = function (f, look, g, d) {
  var CH = G.LK.CHIP, pc = { inv: d.inv || [], cls: d.cls }, h = '<div class="lkf"><div class="lklbl">' + f.name + '</div><div class="lkrow" style="display:flex;flex-wrap:wrap;align-items:center">';
  if (f.k === 'clothes') {
    var cur = G.DR.cur(pc, look);
    h += f.opts.filter(function (o) { return G.DR.owned(pc, o[0]); }).map(function (o) { var s = G.DR.BY[o[0]]; return '<button class="btn' + (cur === o[0] ? ' red' : '') + '" data-lk-f="clothes" data-lk-v="' + o[0] + '" style="' + CH + '">' + (s && s.item ? '★ ' : '') + (o[0] === 'auto' ? 'по классу (' + G.DR.name(G.DR.autoStyle(pc), g) + ')' : G.DR.name(o[0], g)) + '</button>'; }).join('');
    var locked = G.DR.STYLES.filter(function (s) { return s.item && !G.DR.owned(pc, s.id); });
    if (locked.length) h += '</div><p class="muted" style="font-size:.78em;margin:2px 0 0">Особые наряды (' + locked.map(function (s) { return s.name; }).join(', ') + ') появятся здесь, когда герой их добудет: купит, найдёт или получит в игре.</p><div>';
  } else if (f.k === 'clothCol') {
    h += f.opts.map(function (o) { return '<button class="btn' + (look.clothCol === o[0] ? ' red' : '') + '" data-lk-f="clothCol" data-lk-v="' + o[0] + '" style="' + CH + '">' + G.LK.swatch('clothCol', o[0]) + o[1] + '</button>'; }).join('');
  } else {
    var ar = G.DR.armorItem(pc);
    h += f.opts.map(function (o) { return '<button class="btn' + (look.armorVis === o[0] ? ' red' : '') + '" data-lk-f="armorVis" data-lk-v="' + o[0] + '" style="' + CH + '">' + o[1] + '</button>'; }).join('');
    h += '</div><p class="muted" style="font-size:.78em;margin:2px 0 0">' + (ar ? 'Сейчас надет доспех «' + G.esc(G.N.itemName(ar)) + '». «Скрыть» меняет только портрет: доспех остаётся на герое и защищает. Снять его можно в гардеробе или в снаряжении.' : 'Доспех не надет — портрет показывает одежду.') + '</p><div>';
  }
  return h + '</div></div>';
};
G.LK.html = function (d, opts) {
  opts = opts || {};
  var look = G.AP.norm(d.look, d.gender), g = G.GN.of(d), h = '<div class="lked">', CH = G.LK.CHIP, hist = (d._lkHist || []).length;
  if (opts.migrate) h += '<p class="muted" style="font-size:.9em">В этом сохранении пол и внешность ещё не выбирались — раньше герой считался мужчиной. Выбери, кто твой герой, и опиши внешность. Можно оставить как есть.</p>';
  var pc = G.LK.pc(d, look);
  var TB = 'flex:1 1 0;min-width:0;min-height:50px;padding:4px 2px;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1';
  var tool = function (attr, icon, cap, off) { return '<button class="btn small ghost" ' + attr + ' style="' + TB + (off ? ';opacity:.45' : '') + '"' + (off ? ' disabled' : '') + ' aria-label="' + cap + '"><span style="font-size:1.15em">' + icon + '</span><span style="font-size:.7em">' + cap + '</span></button>'; };
  h += '<div class="card" id="lkPrev" style="position:sticky;top:0;z-index:3;margin-top:6px;padding:10px">' +
    '<div style="display:flex;gap:12px;align-items:flex-start"><div class="pxframe" style="flex:0 0 auto;margin:4px"><div id="lkSvg">' + G.AP.svg(pc, { size: G.LK.PV }) + '</div></div>' +
    '<div style="flex:1;min-width:0"><div class="lkcap" style="font-size:1.02em;color:var(--bone)">Как тебя увидят</div>' +
    '<div class="muted" style="font-size:.74em;margin:2px 0 6px">пиксельный портрет · нажми, чтобы рассмотреть</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' + tool('data-lk-undo', '↶', 'отменить', !hist) + tool('data-lk-rand', '🎲', 'случайно') + tool('data-lk-reset', '⟲', 'сбросить') + tool('data-lk-zoom', '🔍', 'крупно') + '</div></div></div>' +
    '<div class="lktabs" style="display:flex;gap:6px;overflow-x:auto;margin-top:10px;padding:2px;-webkit-overflow-scrolling:touch">' + G.AP.GROUPS.map(function (gr) { return '<button class="btn small" data-lk-go="' + gr[0] + '" style="flex:1 0 auto;min-width:0;width:auto;min-height:38px;padding:4px 7px;margin:0">' + (gr[2] || gr[1]) + '</button>'; }).join('') + '</div></div>';
  h += '<p id="lkDesc" style="font-size:.88em;margin:8px 0 8px;font-family:\'DQBody\',serif">' + G.esc(G.GN.LIST[g]) + ' · ' + G.esc(G.AP.describe(pc)) + '</p>';
  var gSel = d.gender === 'm' || d.gender === 'f' || d.gender === 'n' ? d.gender : null;
  h += '<h3 style="margin-bottom:4px">Пол</h3>' + (gSel ? '' : '<p class="muted" style="font-size:.85em;margin:0 0 4px">Выбери пол героя, чтобы продолжить.</p>') + '<div class="lkrow" style="display:flex;flex-wrap:wrap">' + ['m', 'f', 'n'].map(function (k) { return '<button class="btn' + (gSel === k ? ' red' : '') + '" data-lk-g="' + k + '" style="' + CH + ';flex:1 1 28%">' + G.GN.LIST[k] + '</button>'; }).join('') + '</div>';
  h += '<p class="muted" style="font-size:.82em;font-family:\'DQBody\',serif">От пола зависит, как мастер обращается к герою («ты вошёл» / «ты вошла»). Пол можно сменить и позже.</p>';
  // ready looks as tiny portraits (drawn from the default face, so they stay cached while the player edits)
  h += '<div class="lklbl">Готовые образы (меняют только часть черт)</div><div class="lkrow" style="display:flex;flex-wrap:wrap">' + G.LK.PRESETS.map(function (p) { var pl = Object.assign({}, G.AP.DEF, JSON.parse(JSON.stringify(p[2]))); if (g === 'f') pl.beard = 'none'; return '<button class="btn small ghost lkpre" data-lk-preset="' + p[0] + '">' + G.AP.svg(G.LK.pc(d, G.AP.norm(pl, gSel || 'm')), { size: 44 }) + '<span>' + p[1] + '</span></button>'; }).join('') + '</div>';
  G.AP.GROUPS.forEach(function (gr) {
    h += '<div class="lkgrp" id="lkg_' + gr[0] + '" style="margin-top:12px;padding-top:6px;scroll-margin-top:236px"><div style="display:flex;align-items:center;justify-content:space-between"><h3 style="margin:6px 0">' + gr[1] + '</h3><button class="btn small ghost" data-lk-rg="' + gr[0] + '" style="width:auto;min-height:40px;padding:6px 12px" aria-label="случайно: ' + gr[1] + '">🎲</button></div>';
    if (gr[0] === 'tone') {
      h += (G.LK.colorsHtml ? G.LK.colorsHtml(d, look) : '') + '<div class="lklbl" style="margin-top:12px">Светлее или темнее (для готовых цветов)</div><p class="muted" style="font-size:.8em;margin:0 0 4px">Левее — темнее, правее — светлее. Если для части выбран свой цвет, ползунок не действует.</p>' + G.AP.TONES.map(function (t) { var own = look.col && look.col[t[0]]; return '<label style="display:flex;align-items:center;gap:10px;margin:10px 0' + (own ? ';opacity:.45' : '') + '"><span style="flex:0 0 64px">' + t[1] + '</span><input type="range" min="-3" max="3" step="1" data-lk-tone="' + t[0] + '" value="' + look.tone[t[0]] + '"' + (own ? ' disabled' : '') + ' style="flex:1;min-height:14px"><span class="muted" style="flex:0 0 22px;text-align:right" data-lk-tv="' + t[0] + '">' + (look.tone[t[0]] > 0 ? '+' : '') + look.tone[t[0]] + '</span></label>'; }).join('');
    } else if (gr[0] === 'fine' && G.LK.fineHtml) h += G.LK.fineHtml(d, look);
    else G.AP.FIELDS.forEach(function (f) { if ((f.grp || 'base') === gr[0]) h += G.LK.fieldHtml(f, look, g, d); });
    if (gr[0] === 'marks') h += '<div class="lklbl">Особые приметы (своими словами)</div><textarea id="lkCustom" maxlength="' + G.AP.MARKS_MAX + '" rows="2" placeholder="например: хромает на левую ногу, пахнет воском и дымом, серебряная серьга" style="width:100%;min-height:60px">' + G.esc(look.custom) + '</textarea>';
    h += '</div>';
  });
  return h + '</div>';
};
// full-screen look at the portrait (crisp pixels, three sizes)
G.LK.zoom = function (pc) {
  var z = document.createElement('div'); z.className = 'lkzoom';
  z.innerHTML = '<div class="pxframe">' + G.AP.svg(pc, { size: Math.min(320, Math.floor((window.innerWidth || 360) * 0.8)) }) + '</div><div style="display:flex;gap:14px;align-items:flex-end"><div class="pxframe">' + G.AP.svg(pc, { size: 80 }) + '</div><div class="pxframe">' + G.AP.svg(pc, { size: 40 }) + '</div></div><div style="font-size:.9em">нажми, чтобы закрыть</div>';
  z.onclick = function () { z.remove(); }; document.body.appendChild(z); return z;
};
G.LK.randField = function (f, g) {
  if (f.k === 'clothes') { var cs = G.DR.STYLES.filter(function (s) { return !s.item; }); return Math.random() < 0.25 ? 'auto' : cs[Math.floor(Math.random() * cs.length)].id; }
  if (f.k === 'armorVis') return 'show';
  if (f.num) return 18 + Math.floor(Math.random() * 42);
  if (f.multi) { var pool = f.opts.map(function (o) { return o[0]; }), out = [], k = Math.random() < 0.45 ? 0 : Math.random() < 0.7 ? 1 : 2; while (out.length < k && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return out; }
  var opts = f.opts.filter(function (o) { return !(f.k === 'face' && G.AP.BEARDISH[o[0]]); });
  // keep the rarer looks rare: plain options weigh more
  if (['brows', 'nose', 'lips', 'mood', 'paint', 'head', 'marks', 'tattoo', 'eyeShape', 'shoulders'].indexOf(f.k) >= 0 && Math.random() < 0.45) return f.k === 'shoulders' ? 'mid' : opts[0][0];
  if (f.k === 'beard' && g === 'f') return 'none';
  return opts[Math.floor(Math.random() * opts.length)][0];
};
G.LK.bind = function (root, d, redraw) {
  var look = G.AP.norm(d.look, d.gender); d.look = look;
  // the sticky preview rides at the very top of the scroll box (its padding left a strip where scrolled buttons showed through)
  var pv = root.querySelector('#lkPrev'), sc = pv && pv.closest && pv.closest('.scroll');
  if (sc && window.getComputedStyle) { var pt = parseFloat(window.getComputedStyle(sc).paddingTop) || 0; if (pt > 0) pv.style.top = (-pt) + 'px'; }
  var snap = function () { d._lkHist = (d._lkHist || []).concat([JSON.stringify({ g: d.gender, l: d.look })]).slice(-30); };
  var refresh = function () { d.look = G.AP.norm(d.look, d.gender); redraw(); };
  var change = function (fn) { snap(); fn(); refresh(); };
  var live = function () { var pc = G.LK.pc(d); var sv = root.querySelector('#lkSvg'); if (sv) sv.innerHTML = G.AP.svg(pc, { size: G.LK.PV }); var t = root.querySelector('#lkDesc'); if (t) t.textContent = G.GN.LIST[pc.gender] + ' · ' + G.AP.describe(pc); };
  root.querySelectorAll('[data-lk-g]').forEach(function (b) { b.onclick = function () { change(function () { var from = d.gender; d.gender = b.dataset.lkG; G.AP.swapHair(d.look, from, d.gender); }); }; });
  root.querySelectorAll('[data-lk-f]').forEach(function (b) { b.onclick = function () { change(function () { var k = b.dataset.lkF, v = b.dataset.lkV; d.look[k] = k === 'age' ? +v : v;
    var cs = G.LK.COLSLOT && G.LK.COLSLOT[k]; if (cs && d.look.col && d.look.col[cs]) { d.look.col = Object.assign({}, d.look.col); delete d.look.col[cs]; if (cs === 'eye' && v === 'odd') delete d.look.col.eye2; } // v0.9.10: a ready colour replaces the player's own
    if (k === 'hairLen' && v !== 'bald' && d.look.hairColor === 'shaved') d.look.hairColor = 'dark'; if (k === 'hairColor' && v !== 'shaved' && d.look.hairLen === 'bald') d.look.hairLen = 'short';
    if (k === 'beard' && G.AP.BEARDISH[d.look.face]) d.look.face = 'plain'; // the old face option gives way to the separate facial hair field
    if (k === 'face' && G.AP.BEARDISH[look.face] && (!d.look.beard || d.look.beard === 'none')) d.look.beard = look.face; }); }; });
  root.querySelectorAll('[data-lk-m]').forEach(function (b) { b.onclick = function () { change(function () { var k = b.dataset.lkM, v = b.dataset.lkV, f = G.AP.field(k), arr = (d.look[k] || []).slice(), i = arr.indexOf(v);
    if (i >= 0) arr.splice(i, 1); else { if (v === 'earring') arr = arr.filter(function (x) { return x !== 'earrings'; }); if (v === 'earrings') arr = arr.filter(function (x) { return x !== 'earring'; }); arr.push(v); if (arr.length > f.multi) arr.shift(); }
    d.look[k] = arr; }); }; });
  root.querySelectorAll('[data-lk-mnone]').forEach(function (b) { b.onclick = function () { change(function () { d.look[b.dataset.lkMnone] = []; }); }; });
  root.querySelectorAll('[data-lk-age]').forEach(function (b) { b.onclick = function () { change(function () { var inp = root.querySelector('#lkAge'); d.look.age = G.AP.age((parseInt(inp.value, 10) || G.AP.DEF_AGE) + (+b.dataset.lkAge)); }); }; });
  var ai = root.querySelector('#lkAge'); if (ai) ai.onchange = function () { change(function () { d.look.age = G.AP.age(ai.value); }); };
  var cu = root.querySelector('#lkCustom'); if (cu) cu.oninput = function () { d.look.custom = G.AP.cleanCustom(cu.value); var pc = { gender: G.GN.of(d), look: G.AP.norm(d.look, d.gender) }; var t = root.querySelector('#lkDesc'); if (t) t.textContent = G.GN.LIST[pc.gender] + ' · ' + G.AP.describe(pc); };
  root.querySelectorAll('[data-lk-tone]').forEach(function (r) { var k = r.dataset.lkTone, saved = false;
    r.oninput = function () { if (!saved) { snap(); saved = true; } d.look.tone = Object.assign({}, d.look.tone || {}); d.look.tone[k] = G.clamp(parseInt(r.value, 10) || 0, -3, 3); var tv = root.querySelector('[data-lk-tv="' + k + '"]'); if (tv) tv.textContent = (d.look.tone[k] > 0 ? '+' : '') + d.look.tone[k]; live(); };
    r.onchange = function () { refresh(); }; });
  root.querySelectorAll('[data-lk-preset]').forEach(function (b) { b.onclick = function () { var p = G.LK.PRESETS.filter(function (x) { return x[0] === b.dataset.lkPreset; })[0]; if (p) change(function () { d.look = Object.assign({}, d.look, JSON.parse(JSON.stringify(p[2]))); if (G.GN.of(d) === 'f') d.look.beard = 'none'; }); }; });
  root.querySelectorAll('[data-lk-go]').forEach(function (b) { b.onclick = function () { var el = root.querySelector('#lkg_' + b.dataset.lkGo); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  root.querySelectorAll('[data-lk-rg]').forEach(function (b) { b.onclick = function () { var grp = b.dataset.lkRg, g = G.GN.of(d); change(function () { d.look = Object.assign({}, d.look);
    if (grp === 'tone') { d.look.tone = {}; G.AP.TONES.forEach(function (t) { d.look.tone[t[0]] = Math.floor(Math.random() * 5) - 2; }); if (G.LK.randCols) G.LK.randCols(d); return; }
    if (grp === 'fine') { d.look.fine = G.AP.randFine ? G.AP.randFine() : {}; return; }
    G.AP.FIELDS.forEach(function (f) { if ((f.grp || 'base') === grp) d.look[f.k] = G.LK.randField(f, g); }); if (grp === 'hair' && G.AP.BEARDISH[d.look.face]) d.look.face = 'plain'; }); }; });
  var rb = root.querySelector('[data-lk-rand]'); if (rb) rb.onclick = function () { var g = G.GN.of(d); change(function () { var o = {}; G.AP.FIELDS.forEach(function (f) { o[f.k] = G.LK.randField(f, g); }); o.tone = { hair: 0, skin: 0, eye: 0 }; o.custom = d.look.custom; o.col = {}; o.fine = G.AP.randFine ? G.AP.randFine() : {}; d.look = o; }); };
  var rs = root.querySelector('[data-lk-reset]'); if (rs) rs.onclick = function () { change(function () { d.look = Object.assign(JSON.parse(JSON.stringify(G.AP.DEF)), { custom: d.look.custom }); }); };
  G.LK.thumbs(root, d);
  var zb = root.querySelector('[data-lk-zoom]'), zs = root.querySelector('#lkSvg'), zf = function () { G.LK.zoom(G.LK.pc(d)); }; if (zb) zb.onclick = zf; if (zs) { zs.style.cursor = 'zoom-in'; zs.onclick = zf; }
  var ub = root.querySelector('[data-lk-undo]'); if (ub) ub.onclick = function () { var hs = d._lkHist || []; if (!hs.length) return; var prev = JSON.parse(hs.pop()); d._lkHist = hs; d.gender = prev.g; d.look = prev.l; refresh(); };
};
// modal editor for an existing character (sheet) or an old save (migrate)
G.UI.lookEditor = function (opts) {
  opts = opts || {}; var st = G.UI.st; if (!st) return;
  var d = { gender: G.GN.of(st.pc), look: G.AP.norm(st.pc.look, st.pc.gender), cls: st.pc.cls, race: st.pc.race, ancestry: st.pc.ancestry, inv: st.pc.inv };
  var m = G.UI.modal(opts.migrate ? 'Кто твой герой?' : 'Внешность и пол', '');
  var body = m.querySelector('.scroll');
  var draw = function () {
    var y = body.scrollTop;
    body.innerHTML = G.LK.html(d, opts) + '<div class="row" style="margin-top:10px"><button class="btn red" id="lkSave" style="min-height:46px">Сохранить</button>' + (opts.migrate ? '<button class="btn ghost" id="lkSkip" style="min-height:46px">Оставить как есть</button>' : '') + '</div>';
    G.LK.bind(body, d, draw); body.scrollTop = y;
    body.querySelector('#lkSave').onclick = function () { G.LK.apply(st, d); m.remove(); if (G.UI.sheet && !opts.migrate && opts.fromSheet) G.UI.sheet(); else if (G.UI.game && $('#story')) G.UI.renderGame(); };
    var sk = body.querySelector('#lkSkip'); if (sk) sk.onclick = function () { st.askLook = false; G.DM.autosave(st); m.remove(); };
  };
  draw();
  var x = m.querySelector('[data-x]'); if (x && opts.migrate) x.onclick = function () { st.askLook = false; G.DM.autosave(st); m.remove(); };
};
G.LK.apply = function (st, d) {
  var c = st.pc, was = G.GN.of(c) + '|' + G.AP.describe(c);
  c.gender = G.GN.of(d); c.look = G.AP.norm(d.look, c.gender); st.askLook = false;
  if (G.DR && c.inv) { var ws = G.DR.cur(c, c.look); G.DR.wear(c, ws, c.look.clothCol); } // v0.6.3: a special outfit picked in the editor is put on from the bag
  var now = G.GN.of(c) + '|' + G.AP.describe(c);
  if (was !== now && st.history) st.history.push({ role: 'user', content: '[ДВИЖОК] Игрок изменил героя. ' + G.GN.context(c).replace(/\n/g, ' ') + ' Учитывай это дальше.' });
  G.DM.autosave(st);
};
// the hero's framed portrait on the sheet opens the same zoom
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-pxzoom]') : null; if (t && G.UI.st && G.UI.st.pc) G.LK.zoom(G.UI.st.pc); });
