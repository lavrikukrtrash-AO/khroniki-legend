// a1xzzz_custom (v0.9.10): the player's own colours and fine sliders for the hero's look.
// look.col  — { slot: '#rrggbb' } for hair, brows and beard, skin (scales), eyes, the second eye, lips, clothes, tattoo ink, paint, horns;
//             a set colour wins over the ready one (and over its lighter/darker tone); an empty slot keeps the ready colour.
// look.fine — { key: whole pixels } nudges on top of the ready options: height, shoulders, neck, figure relief, face width, chin length,
//             jaw, eye level, the gap between the eyes, nose length, mouth position. The painter (a1xz_portrait) reads both.
// The master gets the colours as words («изумрудные глаза», «одежда винного цвета») and the strong slider values as phrases.
G.AP.COLS = [
  { k: 'hair', name: 'Волосы' },
  { k: 'beard', name: 'Брови и борода', fname: 'Брови' },
  { k: 'skin', name: 'Кожа', dname: 'Чешуя' },
  { k: 'eye', name: 'Глаза' },
  { k: 'eye2', name: 'Второй глаз', hint: 'разные глаза' },
  { k: 'lips', name: 'Губы' },
  { k: 'cloth', name: 'Одежда' },
  { k: 'ink', name: 'Татуировка' },
  { k: 'paint', name: 'Раскраска' },
  { k: 'horns', name: 'Рога', race: 'tiefling' }
];
G.AP.COLK = {}; G.AP.COLS.forEach(function (x) { G.AP.COLK[x.k] = x; });
// palettes: natural colours first, then the uncanny ones (a world of tieflings, witches and dyed sailors)
G.AP.PAL = {
  hair: ['#120d0b', '#2b1d15', '#4a3322', '#6b4226', '#8a5a34', '#a3451f', '#b8642e', '#c98a4a', '#c9a95a', '#e0c98a', '#efe4c4', '#a8a08e', '#9a9a96', '#e8e4da',
    '#7a1420', '#c0283a', '#d0607a', '#6a2a7a', '#9a6ad0', '#2a3a8a', '#4f7fd0', '#1e6a6a', '#3a8a4a', '#b8c8d8'],
  skin: ['#f6e4d6', '#f0dccb', '#e6c4a6', '#ddb491', '#c99b72', '#b07f52', '#9a6a44', '#7e553a', '#6e4a33', '#4e3324', '#3a2619',
    '#b9ab98', '#9aa0a4', '#7f8b96', '#b0473f', '#8a2a2a', '#7a9068', '#5a7a4a', '#5a6aa8', '#2e3a6a', '#7a5aa8', '#c9b27a', '#e8e8f0', '#2e2b33'],
  eye: ['#3a2414', '#5a3a1e', '#7a6030', '#9a7a3a', '#c08a2a', '#d6b040', '#4f8a55', '#2e9a6a', '#7aa070', '#4f7fb0', '#8ab8e0', '#2a4a90', '#8a9099', '#c8ccd0',
    '#7a5aa8', '#b080d8', '#a01e2a', '#e04040', '#e8803a', '#f0e070', '#151010', '#f0f0f0', '#30c0c0', '#d040a0'],
  lips: ['#b0646a', '#a8485a', '#c07070', '#8a4a40', '#6a3a34', '#d0808a', '#8a1626', '#c0182a', '#5a1020', '#3a1018', '#151012', '#5a2a6a', '#2a3a6a', '#7a7a80'],
  cloth: ['#141216', '#2c2a2e', '#4a4a50', '#8a8070', '#d8d0c0', '#4a3426', '#6e3a22', '#7a5a26', '#b8923e', '#5a1e24', '#9a1e2a', '#24382a', '#3a6a3a', '#1e3a3a',
    '#1e2840', '#2a4a8a', '#3a2448', '#6a3a8a', '#8a3a6a', '#c07a2a'],
  ink: ['#232a44', '#141216', '#3a2a5a', '#1e4a6a', '#1e5a3a', '#7a1420', '#c0283a', '#b8923e', '#e8e4da', '#5a6a7a'],
  paint: ['#6a1a1e', '#a01e2a', '#141216', '#e8e4da', '#9a968e', '#2a4a90', '#1e5a3a', '#c08a2a', '#7a5aa8', '#d06a2a'],
  horns: ['#8e8078', '#2e2b33', '#151012', '#5a3a2a', '#8a2a2a', '#c8bca8', '#e8e4da', '#b8923e', '#4a4a6a', '#3a5a4a']
};
G.AP.PAL.beard = G.AP.PAL.hair; G.AP.PAL.eye2 = G.AP.PAL.eye;
G.AP.FINE = [
  // key, name, min, max, the low end, the high end, section
  ['height', 'Рост', -3, 3, 'ниже', 'выше', 'body'],
  ['shoulders', 'Ширина плеч', -3, 3, 'уже', 'шире', 'body'],
  ['neck', 'Шея', -2, 3, 'тоньше', 'крепче', 'body'],
  ['relief', 'Рельеф фигуры', -2, 2, 'мягче', 'рельефнее', 'body'],
  ['faceW', 'Ширина лица', -3, 3, 'уже', 'шире', 'face'],
  ['faceL', 'Длина подбородка', -2, 2, 'короче', 'длиннее', 'face'],
  ['jaw', 'Челюсть', -3, 3, 'острее', 'тяжелее', 'face'],
  ['eyeY', 'Посадка глаз', -2, 2, 'выше', 'ниже', 'face'],
  ['eyeGap', 'Расстояние между глазами', -1, 2, 'ближе', 'шире', 'face'],
  ['nose', 'Длина носа', -1, 2, 'короче', 'длиннее', 'face'],
  ['mouth', 'Положение рта', -1, 2, 'выше', 'ниже', 'face']
];
G.AP.FINEK = {}; G.AP.FINE.forEach(function (f) { G.AP.FINEK[f[0]] = f; });
G.AP.DEF.col = {}; G.AP.DEF.fine = {};
G.AP.hexOk = function (v) { v = String(v == null ? '' : v).trim().toLowerCase(); if (/^#?[0-9a-f]{3}$/.test(v)) v = v.replace('#', '').split('').map(function (x) { return x + x; }).join(''); v = v.replace(/^#/, ''); return /^[0-9a-f]{6}$/.test(v) ? '#' + v : ''; };
G.AP.colNorm = function (c) { var o = {}; if (c && typeof c === 'object') G.AP.COLS.forEach(function (x) { var h = G.AP.hexOk(c[x.k]); if (h) o[x.k] = h; }); return o; };
G.AP.fineNorm = function (f) { var o = {}; if (f && typeof f === 'object') G.AP.FINE.forEach(function (x) { var v = parseInt(f[x[0]], 10); if (isFinite(v) && v) { v = G.clamp(v, x[2], x[3]); if (v) o[x[0]] = v; } }); return o; };
(function () {
  var _norm = G.AP.norm;
  G.AP.norm = function (a, gender) { var o = _norm.apply(this, arguments); o.col = G.AP.colNorm(a && a.col); o.fine = G.AP.fineNorm(a && a.fine); return o; };
})();
// ---- colour words (plural for hair, eyes, lips, horns; feminine for skin; genitive for «… цвета»)
G.AP.hsl = function (hex) {
  var q = G.AP.hex(hex), r = q[0] / 255, g = q[1] / 255, b = q[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), h = 0;
  if (d) { if (mx === r) h = 60 * (((g - b) / d) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); }
  if (h < 0) h += 360; return [h, Math.min(1, s), l, d];
};
G.AP.cname = function (hex, kind) {
  var F = function (st, t) { var e = t === 's' ? ['ие', 'яя', 'его'] : t === 'm' ? ['ие', 'ая', 'его'] : ['ые', 'ая', 'ого']; return { pl: st + e[0], f: st + e[1], gen: st + e[2] }; };
  var q = G.AP.hsl(hex), h = q[0], s = q[1], l = q[2], ch = q[3], hairish = kind === 'hair' || kind === 'beard', eyeish = kind === 'eye' || kind === 'eye2';
  if (kind === 'skin') {
    if (s < 0.12 || ch < 0.05) return l > 0.85 ? F('мертвенно-бледн') : l > 0.55 ? F('пепельно-сер') : l > 0.25 ? F('сер') : F('угольно-чёрн');
    if (h >= 5 && h < 50 && s < 0.25 && l > 0.5 && l < 0.8) return F('землист');
    if (h >= 5 && h < 50 && s < 0.68 && l > 0.12) return l > 0.86 ? F('бледн') : l > 0.73 ? F('светл') : l > 0.6 ? F('смугл') : l > 0.45 ? F('бронзов') : l > 0.3 ? F('тёмн') : F('очень тёмн');
  }
  if (l < 0.1) return F('чёрн');
  if (s < 0.12 || ch < 0.06) {
    if (l > 0.86) return F('бел');
    if (hairish) return l > 0.5 ? F('сед') : l > 0.25 ? F('пепельн') : F('чёрн');
    if (eyeish) return F('сер');
    return l > 0.65 ? F('светло-сер') : l > 0.3 ? F('сер') : F('тёмно-сер');
  }
  if (hairish && h >= 12 && h < 55 && s < 0.85) {
    var red = h < 26 && s > 0.55;
    if (l < 0.2) return F('тёмно-каштанов');
    if (l < 0.38) return red ? F('медн') : F('каштанов');
    if (l < 0.55) return red ? F('рыж', 'm') : h >= 38 && s > 0.4 ? F('золотист') : F('рус');
    if (l < 0.76) return red ? F('рыж', 'm') : s > 0.35 ? F('золотист') : F('светло-рус');
    return F('светл');
  }
  if (eyeish && h >= 15 && h < 50) { if (l > 0.78) return F('бледно-золотист'); if (l < 0.4) return F('кар', 'm'); if (h < 38 && s > 0.5) return F('янтарн'); return s > 0.5 ? F('золотист') : F('орехов'); }
  if (h < 12 || h >= 345) return l < 0.3 ? F('бордов') : l > 0.72 ? F('розов') : F('красн');
  if (h < 40 && !hairish && s < 0.5 && l >= 0.55 && l < 0.8) return F('песочн');
  if (h < 40) return l < 0.4 || (s < 0.45 && l < 0.55) ? F('коричнев') : l > 0.75 ? F('персиков') : hairish ? F('огненно-рыж', 'm') : F('оранжев');
  if (h < 68) return l < 0.3 ? F('оливков') : l > 0.72 ? F('светло-жёлт') : s > 0.55 ? F('золотист') : F('жёлт');
  if (h < 150) return l < 0.25 ? F('тёмно-зелён') : l > 0.7 ? F('светло-зелён') : F('зелён');
  if (h < 175) return F('изумрудн');
  if (h < 200) return l > 0.7 ? F('светло-бирюзов') : F('бирюзов');
  if (h < 250) return l > 0.62 ? F('голуб') : l < 0.22 ? F('тёмно-син', 's') : F('син', 's');
  if (h < 285) return l > 0.65 ? F('сиренев') : F('фиолетов');
  if (h < 320) return l > 0.68 ? F('розов') : F('пурпурн');
  return l > 0.7 ? F('розов') : F('малинов');
};
G.AP.colWord = function (a, k, form) { var h = a && a.col && a.col[k]; if (!h) return ''; var n = G.AP.cname(h, k); return n[form || 'pl'] || n.pl; };
// ---- the slider values in words (only the strong ones)
G.AP.heightWord = function (a) {
  var t = (({ short: -3, tall: 3 })[a.height] || 0) + ((a.fine && a.fine.height) || 0);
  return t <= -5 ? 'очень низкий' : t <= -2 ? 'низкий' : t >= 5 ? 'очень высокий' : t >= 2 ? 'высокий' : 'средний';
};
G.AP.shWord = function (a) {
  var t = (({ narrow: -3, broad: 3 })[a.shoulders] || 0) + 1.2 * ((a.fine && a.fine.shoulders) || 0);
  return t <= -5 ? 'очень узкие плечи' : t <= -2 ? 'узкие плечи' : t >= 5 ? 'очень широкие плечи' : t >= 2 ? 'широкие плечи' : '';
};
G.AP.fineSay = function (a, g) {
  var f = a.fine || {}, out = [];
  if (f.neck >= 2) out.push('мощная шея'); else if (f.neck <= -2) out.push('тонкая шея');
  if (f.relief >= 2) out.push(g === 'f' ? 'очень выразительная фигура' : g === 'm' ? 'очень рельефные мышцы' : 'очень рельефная фигура'); else if (f.relief <= -2) out.push('очень мягкий силуэт');
  if (f.faceW >= 2 && a.face !== 'broad') out.push('широкое лицо'); else if (f.faceW <= -2) out.push('узкое лицо');
  if (f.faceL >= 2) out.push('длинный подбородок'); else if (f.faceL <= -2) out.push('короткий подбородок');
  if (f.jaw >= 2 && a.face !== 'square') out.push('тяжёлая челюсть'); else if (f.jaw <= -2) out.push('острый подбородок');
  if (f.eyeGap >= 2) out.push('широко посаженные глаза'); else if (f.eyeGap <= -1) out.push('близко посаженные глаза');
  if (f.nose >= 2) out.push('длинный нос'); else if (f.nose <= -1 && a.nose !== 'snub') out.push('короткий нос');
  return out;
};
// ---- the colour a slot shows when the player has not set one (the editor's swatches and the picker's start)
G.AP.colBase = function (pc, k) {
  var a = G.AP.norm(pc.look, G.GN.of(pc)), C = G.AP.COLORS, tn = a.tone || {}, race = pc.race || 'human', mix = G.AP.mix;
  var tone = function (col, t) { t = +t || 0; return t > 0 ? G.AP.lt(col, 0.1 * t) : t < 0 ? G.AP.dk(col, -0.1 * t) : col; };
  var skin = function () { var s = C.skin[a.skin] || '#e6c4a6'; if (race === 'tiefling') s = mix(s, '#b0473f', 0.4); if (race === 'halforc') s = mix(s, '#7a9068', 0.5); if (race === 'dragonborn') s = mix(s, (G.AP.SCALE || {})[pc.ancestry || 'red'] || '#a8352c', 0.85); return tone(s, tn.skin); };
  var hair = function () { return a.col.hair || tone(C.hairColor[a.hairColor] || '#4a3322', tn.hair); };
  var eye = function () { return a.col.eye || tone(C.eyes[a.eyes] || '#8a9099', tn.eye); };
  var v = ({
    hair: hair, beard: hair, skin: skin, eye: eye,
    eye2: function () { return a.eyes === 'odd' ? tone(C.eyes.blue, tn.eye) : eye(); },
    lips: function () { return a.paint === 'lips' ? '#8a1626' : mix(a.col.skin || skin(), '#a8485a', G.GN.of(pc) === 'f' ? 0.55 : 0.42); },
    cloth: function () { return (C.clothCol || {})[a.clothCol] || G.AP.CLASS_TINT && G.AP.CLASS_TINT[pc.cls] || '#3a2a22'; },
    ink: function () { return '#232a44'; }, paint: function () { return a.paint === 'ash' ? '#9a968e' : '#6a1a1e'; }, horns: function () { return '#8e8078'; }
  })[k];
  var out = v ? v() : '#808080'; return G.AP.hexOk(out) || '#808080';
};
// a random look for the fine sliders (small nudges; most stay at zero)
G.AP.randFine = function (rnd) { rnd = rnd || Math.random; var o = {}; G.AP.FINE.forEach(function (f) { if (rnd() < 0.55) return; var v = Math.round((rnd() * 2 - 1) * Math.min(2, f[3])); if (v < f[2]) v = f[2]; if (v) o[f[0]] = v; }); return o; };
// editor groups: «Оттенки» becomes «Цвета» (own colours + the old tone sliders), «Точная настройка» holds the sliders
G.AP.GROUPS.forEach(function (g) { if (g[0] === 'tone') { g[1] = 'Цвета'; g[2] = 'Цвет'; } });
if (!G.AP.GROUPS.some(function (g) { return g[0] === 'fine'; })) G.AP.GROUPS.push(['fine', 'Точная настройка', 'Точно']);
