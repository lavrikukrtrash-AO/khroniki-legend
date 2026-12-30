// Миссия 1 — «Соляной дом». Оси: x — восток, z — юг, y — вверх; метры.
import { Builder } from './builder.js';
import { mix } from './props.js';
const PI = Math.PI, H = PI / 2;
const KIND = {
  torch: { c: [1, .52, .2], I: 5.2, r: 10.5, s: .13, fl: 1 }, candle: { c: [1, .6, .28], I: 2.5, r: 7, s: .07, fl: .6 }, lamp: { c: [1, .7, .36], I: 6.5, r: 13, s: .13, fl: .25 },
  hearth: { c: [1, .43, .15], I: 7.5, r: 10.5, s: .38, fl: 1.2 }, chandelier: { c: [1, .64, .32], I: 9.5, r: 14, s: .55, fl: .4 },
};
export function build() {
  const b = mix(new Builder([[0, -5, 0], [88, 30, 70]])); const { air, solid } = b; void air; void solid;
  // картина, которую можно срезать с рамы
  const art = (x, y, z, r, w, q, v) => { b.hang(x, y, z, r, w, w, 'paint', q); b.items.push({ t: 'painting', x, y: y + w / 2, z, v, r, w, name: ['Портрет воеводы', 'Марина «Соляной караван»', 'Пейзаж с башней', 'Образ Скованного Солнца'][q] }); };
  const L = (kind, name, x, y, z, o = {}) => b.light({ kind, name, x, y, z, on: true, ...KIND[kind], ...o });
  // ================= местность
  b.air([0, 0, 0], [88, 30, 70], { f: 'cobble' });
  b.air([14.6, 0, 12.6], [73.4, 30, 55.4], { f: 'grass', w: 'stoneBlock' });
  b.air([23.4, 0, 17.4], [64.6, 30, 47], { f: 'gravel', w: 'stoneBlock' });
  b.air([42, 0, 47], [46, 30, 55.4], { f: 'cobble', w: 'stoneBlock' });
  b.air([50, 0, 12.6], [64.6, 30, 17.4], { f: 'gravel', w: 'stoneBlock' });
  b.air([6, 0, 63.6], [82, 30, 66], { f: 'slabs', w: 'cityBrick' });
  b.air([0, -4.5, 2.6], [88, 0, 10], { f: 'stoneBlock', w: 'stoneBlock' });
  // набережная: спуск к воде
  b.solid([40, -4.5, 8.3], [57, -3.2, 10], { t: 'slabs', s: 'stoneBlock' });
  b.stairs('x', -1, 34, 40, 8.3, 10, -3.2, 0, 16, { t: 'slabs', s: 'stoneBlock' }, -4.5);
  b.water.push({ a: [0, 2.6], b: [88, 8.3], y: -3.45 });
  // ---- город вокруг
  const house = (x0, z0, x1, z1, h, m = 'facade', base = 'ashlar') => { b.solid([x0, 0, z0], [x1, 4, z1], base); b.solid([x0, 4, z0], [x1, h, z1], { t: 'slate', s: m }, { oy: 4 }); b.solid([x0 - (x0 > 1 ? .12 : 0), 3.86, z0 - .12], [x1 + .12, 4.04, z1 + (z1 < 69 ? .12 : 0)], 'beam'); };
  // юг улицы
  const S = [[0, 11, 9.5, 'facade'], [11, 19, 12, 'cityBrick'], [19, 29, 8.6, 'facade'], [29, 36, 11.5, 'facade'], [36, 47, 9.2, 'cityBrick'], [47, 55, 12.6, 'facade'], [55, 66, 8.8, 'facade'], [66, 75, 11.8, 'cityBrick'], [75, 88, 9.4, 'facade']];
  S.forEach(([a, c, h, m], i) => { house(a, 66, c, 70, h, m, i % 2 ? 'ashlar' : 'cityBrick'); b.gable(a, c, 66.2, 70, h, 2.6 + (i % 3) * .5, .3, 'slate', m === 'facade' ? 'facade' : 'cityBrick'); b.push(0, 0, 0, 0); b.pop(); const n = Math.floor((c - a) / 2.6); for (let k = 0; k < n; k++) { const x = a + (k + .5) * (c - a) / n; b.cityWin(x, 5.1, 66, PI, .9, 1.4, (i * 7 + k * 5) % 11 === 0 ? .5 : 0); if (h > 11) b.cityWin(x, 8.6, 66, PI, .9, 1.2, (i * 5 + k * 3) % 13 === 0 ? .4 : 0); if (k % 2) b.cityWin(x, 1.3, 66, PI, 1, 1.5, 0); } b.cityDoor(a + (c - a) / n * .5, 0, 66, PI); });
  // запад: дома и ниша, откуда приходит герой
  b.solid([0, 0, 10], [6, 11, 59.6], { t: 'slate', s: 'cityBrick' }); b.solid([0, 0, 63.4], [6, 10, 66], { t: 'slate', s: 'cityBrick' }); b.solid([0, 3.1, 59.6], [6, 11, 63.4], { t: 'slate', s: 'facade', b: 'ceilWood' }, { oy: 3.1 }); b.solid([0, 0, 59.6], [.8, 3.1, 63.4], 'cityBrick');
  for (const z of [14, 20, 27, 35, 42, 49, 55]) { b.cityWin(6, 5, z, H, .9, 1.4, z === 27 ? .45 : 0); if (z % 2) b.cityWin(6, 1.4, z, H, .9, 1.4); }
  b.cityDoor(6, 0, 38.5, H); b.solid([0, 11, 10], [6, 11.2, 59.6], 'slate');
  // восток
  b.solid([74, 0, 12], [88, 9, 56], { t: 'slate', s: 'cityBrick' }); b.solid([82, 0, 56], [88, 10, 66], { t: 'slate', s: 'facade' }); for (const x of [77, 80]) b.cityWin(x, 5, 56, 0, .9, 1.4, x === 80 ? .5 : 0); b.cityDoor(78.4, 0, 56, 0); for (const z of [59, 63]) b.cityWin(82, 5, z, -H, .9, 1.4, z === 63 ? .5 : 0); b.solid([74, 0, 10], [88, 6, 12.6], { t: 'slate', s: 'cityBrick' });
  // за каналом
  [[0, 14, 10], [14, 25, 13], [25, 40, 9], [40, 52, 12], [52, 63, 9.5], [63, 78, 13], [78, 88, 10]].forEach(([a, c, h], i) => { b.solid([a, -5, 0], [c, h, 2.6], { t: 'slate', s: i % 2 ? 'cityBrick' : 'facade' }, { oy: i % 2 ? 0 : -3.4 }); const n = Math.floor((c - a) / 3); for (let k = 0; k < n; k++) for (const y of [1.2, 4.6, 7.4]) if (y < h - 1.6) b.cityWin(a + (k + .5) * (c - a) / n, y, 2.6, 0, .9, 1.3, (i * 3 + k * 7 + y * 5 | 0) % 9 === 0 ? .55 : 0); });
  b.solid([0, -5, 2.6], [.5, 6, 10], 'cityBrick'); b.solid([87.5, -5, 2.6], [88, 6, 10], 'cityBrick');
  b.rail(6, 9.95, 33.9, 9.95, 0, 0, 1, 1.4, 'iron'); b.rail(57.1, 9.95, 74, 9.95, 0, 0, 1, 1.4, 'iron'); b.rail(40.1, 10.05, 57, 10.05, 0, 0, 1, 1.4, 'iron');
  b.boat(52, -3.35, 7.4, .12); b.crate(55.4, -3.2, 9.3, .9, .2); b.barrel(54.3, -3.2, 9.5);

  // ================= ограда усадьбы
  const W = 'stoneBlock', cop = (a, c) => b.solid([a[0] - .12, 4, a[1] - .12], [c[0] + .12, 4.18, c[1] + .12], 'ashlar');
  b.solid([14, 0, 12], [74, 4, 12.6], W); b.solid([14, 0, 12], [14.6, 4, 56], W); b.solid([73.4, 0, 12], [74, 4, 56], W); b.solid([14, 0, 55.4], [74, 4, 56], W);
  cop([14, 12], [74, 12.6]); cop([14, 12], [14.6, 56]); cop([73.4, 12], [74, 56]); cop([14, 55.4], [74, 56]);
  b.air([42.4, 0, 55.3], [45.6, 4.2, 56.1], { f: 'cobble', w: 'ashlar' }); for (const x of [41.7, 45.6]) { b.solid([x, 0, 55.1], [x + .7, 4.7, 56.3], 'ashlar'); b.solid([x - .1, 4.7, 55], [x + .8, 4.9, 56.4], 'ashlar'); }
  b.doors.push({ id: 'gateL', axis: 'x', at: 55.7, c0: 42.4, c1: 44, y0: 0, y1: 3.5, kind: 'gate', hinge: 0, swing: -1, lock: 3, key: 'gate', pair: 'gateR', name: 'Ворота' }, { id: 'gateR', axis: 'x', at: 55.7, c0: 44, c1: 45.6, y0: 0, y1: 3.5, kind: 'gate', hinge: 1, swing: -1, lock: 3, key: 'gate', pair: 'gateL', name: 'Ворота' });
  for (const x of [42.05, 45.95]) { b.push(x, 3.1, 56.3, 0); b.torchHolder(0, 0, 0, 0); L('torch', x < 44 ? 'gateW' : 'gateE', 0, .28, .22); b.pop(); }
  // ящики в переулке — путь через стену
  b.crate(13.3, 0, 31, 1.25, 0); b.crate(12.2, 0, 31.9, 1.2, .08); b.crate(13.32, 1.25, 31.05, 1.15, .1); b.barrel(12.4, 0, 30.4); b.crate(13.4, 0, 44, 1.0, .3); b.barrel(6.6, 0, 46); b.barrel(7.2, 0, 46.5, .9); b.sacks(7, 0, 23, 3); b.cart(9, 0, 17, .3);
  // ================= дом
  b.solid([26, -.6, 20], [62, 4.4, 44], { t: 'slate', s: 'ashlar' }, { oy: .4 }); b.solid([26, 4.4, 20], [62, 8.6, 44], { t: 'slate', s: 'facade' }, { oy: 4.55 }); b.solid([25.85, 4.28, 19.85], [62.15, 4.5, 44.15], 'beam'); b.solid([25.85, 8.45, 19.85], [62.15, 8.66, 44.15], { t: 'slate', s: 'beam' });
  b.solid([25.9, 0, 19.9], [62.1, .5, 44.1], 'stoneBlock');
  const FL = .5, F2 = 4.5, CB = -3.2, corr = { f: 'planks', w: 'wallPlain', c: 'ceilWood' };
  // --- первый этаж
  b.air([38.5, FL, 31.5], [49.5, 8, 43.5], { f: 'marble', w: 'wallRed', c: 'ceilPlaster' });              // зал
  b.air([49.8, FL, 31.5], [61.5, 4.2, 43.5], { f: 'parquet', w: 'wallGreen', c: 'ceilPlaster' });         // столовая
  b.air([26.5, FL, 31.5], [38.2, 4.2, 43.5], { f: 'parquet', w: 'wallRed', c: 'ceilWood' });              // библиотека
  b.air([26.5, FL, 28.7], [49.5, 4.2, 31.2], corr);                                                      // коридор слуг
  b.air([49.8, FL, 20.5], [61.5, 4.2, 31.2], { f: 'kitchen', w: 'wallPlain', c: 'ceilWood' });            // кухня
  b.air([38.5, FL, 20.5], [49.5, 4.2, 28.4], { f: 'planks', w: 'wallPlain', c: 'ceilWood' });             // караульная
  b.air([26.5, FL, 20.5], [33, 4.2, 28.4], { f: 'planks', w: 'wallPlain', c: 'ceilWood' });               // людская
  b.air([33.3, FL, 20.5], [38.2, 8, 28.4], { f: 'planks', w: 'wallPlain', c: 'ceilWood' });               // лестница
  b.solid([33.3, 4.2, 20.5], [38.2, F2, 28.4], { t: 'planks', s: 'beam', b: 'ceilWood' }); b.air([36.9, 4.2, 21.4], [38.2, F2, 27.02], { w: 'beam' });
  b.stairs('z', -1, 21.4, 27, 36.9, 38.2, FL, F2, 20, { t: 'planks', s: 'wallPlain' });
  // --- второй этаж
  b.air([26.5, F2, 28.7], [61.5, 8, 31.2], { f: 'parquet', w: 'wallGreen', c: 'ceilPlaster' });
  b.air([49.8, F2, 31.5], [61.5, 8, 43.5], { f: 'parquet', w: 'wallRed', c: 'ceilPlaster' });             // спальня
  b.air([26.5, F2, 31.5], [38.2, 8, 43.5], { f: 'parquet', w: 'wallGreen', c: 'ceilWood' });              // кабинет
  b.air([38.5, F2, 20.5], [49.5, 8, 28.4], { f: 'metal', w: 'wallRed', c: 'ceilPlaster' });               // кунсткамера
  b.air([49.8, F2, 20.5], [61.5, 8, 28.4], { f: 'parquet', w: 'wallGreen', c: 'ceilPlaster' });           // гостевая
  b.air([26.5, F2, 20.5], [33, 8, 28.4], { f: 'planks', w: 'wallPlain', c: 'ceilWood' });                 // бельевая
  // --- галерея и парадная лестница
  const gal = { t: 'parquet', s: 'beam', b: 'ceilWood' }; b.solid([38.5, 4.12, 31.5], [49.5, F2, 34.5], gal); b.solid([38.5, 4.12, 34.5], [40.1, F2, 43.5], gal); b.solid([47.9, 4.12, 34.5], [49.5, F2, 43.5], gal);
  b.stairs('z', -1, 34.5, 41, 42.3, 45.7, FL, F2, 20, { t: 'marble', s: 'darkWood' });
  // --- подвал
  const cel = { f: 'slabs', w: 'stoneBlock', c: 'stoneBlock' };
  b.air([33.3, CB, 20.5], [34.6, 4.2, 27], { w: 'stoneBlock', f: 'slabs' }); b.stairs('z', 1, 22, 27, 33.3, 34.6, CB, FL, 19, { t: 'slabs', s: 'stoneBlock' });
  b.air([34.6, CB, 20.6], [38.6, -.9, 21.9], cel); b.air([38.5, CB, 20.5], [54, -.4, 31.2], cel); b.air([26.5, CB, 20.5], [33, -.4, 30], { f: 'salt', w: 'stoneBlock', c: 'stoneBlock' }); b.air([32.9, CB, 20.7], [33.4, -1, 21.8], cel);
  b.air([47, CB, 9.9], [48.8, -.9, 20.6], { f: 'slabs', w: 'stoneBlock', c: 'stoneBlock' }); // ход от канала
  // ---- проёмы дверей
  const door = (id, axis, at, c0, c1, y0, h, th, o = {}) => { const e = th / 2 + .01, P = { f: o.f || 'planks', w: 'beam', c: 'beam' }; axis === 'x' ? b.air([c0, y0, at - e], [c1, y0 + h, at + e], P) : b.air([at - e, y0, c0], [at + e, y0 + h, c1], P); if (!o.arch) b.doors.push({ id, axis, at: o.off ? at + o.off : at, c0, c1, y0, y1: y0 + h, kind: 'doorWood', hinge: 0, swing: 1, ...o }); };
  const dh = 2.3;
  door('mainL', 'x', 43.75, 43, 44, FL, 2.7, .5, { kind: 'doorFine', hinge: 0, swing: -1, pair: 'mainR', lock: 3, key: 'house', name: 'Парадная дверь' }); door('mainR', 'x', 43.75, 44, 45, FL, 2.7, .5, { kind: 'doorFine', hinge: 1, swing: -1, pair: 'mainL', lock: 3, key: 'house', name: 'Парадная дверь' });
  door('hallLib', 'z', 38.35, 37, 38.2, FL, dh, .3, { kind: 'doorFine', swing: -1 }); door('hallDin', 'z', 49.65, 37, 38.2, FL, dh, .3, { kind: 'doorFine', swing: 1 });
  door('hallCor', 'x', 31.35, 40.2, 41.4, FL, dh, .3, { kind: 'doorFine', swing: -1 }); door('libCor', 'x', 31.35, 30, 31.2, FL, dh, .3, { kind: 'doorWood', swing: 1 });
  door('guardCor', 'x', 28.55, 44, 45.2, FL, dh, .3, { swing: -1 }); door('kitCor', 'z', 49.65, 29.3, 30.5, FL, dh, .3, { swing: 1 }); door('kitDin', 'x', 31.35, 58, 59.2, FL, dh, .3, { swing: -1 });
  door('kitYard', 'x', 20.25, 55, 56.2, FL, dh, .5, { swing: 1, lock: 2, key: 'kitchen', name: 'Чёрный ход' }); door('stairCor', 'x', 28.55, 34.9, 36.1, FL, dh, .3, { swing: -1, hinge: 1 }); door('servCor', 'x', 28.55, 29, 30.2, FL, dh, .3, { swing: -1 });
  door('saltDoor', 'z', 33.15, 20.72, 21.78, CB, 2.1, .32, { swing: -1, lock: 2, key: 'house', f: 'slabs', name: 'Соляной склад' }); door('wineDoor', 'z', 38.45, 20.7, 21.8, CB, 2.1, .3, { swing: 1, f: 'slabs' });
  b.doors.push({ id: 'canal', axis: 'x', at: 10.35, c0: 47, c1: 48.8, y0: CB, y1: -.9, kind: 'gate', hinge: 0, swing: 1, lock: 2, key: 'none', name: 'Решётка' });
  door('bedCor', 'x', 31.35, 54, 55.2, F2, dh, .3, { kind: 'doorFine', swing: 1, lock: 2, key: 'house', name: 'Спальня' }); door('studyCor', 'x', 31.35, 31, 32.2, F2, dh, .3, { kind: 'doorFine', swing: 1, lock: 2, key: 'house', name: 'Кабинет' });
  door('vault', 'x', 28.55, 43.4, 44.6, F2, dh, .3, { kind: 'doorIron', swing: -1, lock: 5, key: 'vault', f: 'metal', name: 'Кунсткамера' }); door('guestCor', 'x', 28.55, 55, 56.2, F2, dh, .3, { kind: 'doorFine', swing: -1 });
  door('landCor', 'x', 28.55, 34.9, 36.1, F2, dh, .3, { swing: -1 }); door('linenCor', 'x', 28.55, 29, 30.2, F2, dh, .3, { swing: -1 }); door('studyGal', 'z', 38.35, 37, 38.2, F2, dh, .3, { kind: 'doorFine', swing: -1, lock: 2, key: 'house', name: 'Кабинет' }); door('bedGal', 'z', 49.65, 37, 38.2, F2, dh, .3, { kind: 'doorFine', swing: 1, lock: 2, key: 'house', name: 'Спальня' });
  door('galArch', 'x', 31.35, 42.8, 45.2, F2, 2.9, .3, { arch: 1, f: 'parquet' }); door('balcony', 'z', 61.75, 37.4, 38.6, F2, dh, .5, { kind: 'doorFine', swing: -1, lock: 1, key: 'house', name: 'Балкон' });
  // ---- окна (настоящие проёмы: сквозь них падает лунный свет)
  const win = (side, c, y, w, h, lit) => {
    const P = { f: 'beam', w: 'beam', c: 'beam' }, em = lit == null ? null : lit, g = { glass: 1 }; const uv = [[0, 0], [1, 0], [1, 1], [0, 1]], O = em != null ? 'winLit' : 'winDark', oq = em != null ? { ...g, emit: [em, .85] } : { ...g }, iq = { ...g, emit: [-1, .16] };
    const F = (p, m, q) => b.quad(p, m, uv, q); const a = c - w / 2, d = c + w / 2, t = y + h;
    if (side === 'S') { b.air([a, y, 43.49], [d, t, 44.01], P); F([[a, y, 43.8], [d, y, 43.8], [d, t, 43.8], [a, t, 43.8]], O, oq); F([[d, y, 43.78], [a, y, 43.78], [a, t, 43.78], [d, t, 43.78]], 'winDark', iq); b.col([a, y, 43.74], [d, t, 43.84], 'winDark', { see: 2 }); }
    if (side === 'N') { b.air([a, y, 19.99], [d, t, 20.51], P); F([[d, y, 20.2], [a, y, 20.2], [a, t, 20.2], [d, t, 20.2]], O, oq); F([[a, y, 20.22], [d, y, 20.22], [d, t, 20.22], [a, t, 20.22]], 'winDark', iq); b.col([a, y, 20.16], [d, t, 20.26], 'winDark', { see: 2 }); }
    if (side === 'E') { b.air([61.49, y, a], [62.01, t, d], P); F([[61.8, y, d], [61.8, y, a], [61.8, t, a], [61.8, t, d]], O, oq); F([[61.78, y, a], [61.78, y, d], [61.78, t, d], [61.78, t, a]], 'winDark', iq); b.col([61.74, y, a], [61.84, t, d], 'winDark', { see: 2 }); }
    if (side === 'W') { b.air([25.99, y, a], [26.51, t, d], P); F([[26.2, y, a], [26.2, y, d], [26.2, t, d], [26.2, t, a]], O, oq); F([[26.22, y, d], [26.22, y, a], [26.22, t, a], [26.22, t, d]], 'winDark', iq); b.col([26.16, y, a], [26.26, t, d], 'winDark', { see: 2 }); }
  };
  // ================= крыша
  b.gable(26, 38.5, 20, 44, 8.62, 5.2); b.gable(49.5, 62, 20, 44, 8.62, 5.2); b.solid([38.5, 8.62, 43.4], [49.5, 9.5, 44], { t: 'ashlar', s: 'ashlar' }); b.solid([38.5, 9.5, 43.3], [49.5, 9.62, 44.1], 'ashlar');
  b.solid([44, 8.6, 23.7], [46.6, 8.9, 26.3], 'beam'); b.air([44.3, 7.9, 24], [46.3, 9, 26], { w: 'beam' }); b.solid([44.3, 8.25, 25.7], [46.3, 8.42, 25.86], 'beam'); // световой фонарь с балкой
  b.solid([30, 8, 26], [31.2, 14.6, 27], 'cityBrick'); b.solid([55, 8, 36], [56.4, 14.6, 37], 'cityBrick'); b.solid([40, 8.6, 38.4], [41.6, 11, 39.6], 'cityBrick'); b.solid([29.9, 14.6, 25.9], [31.3, 14.8, 27.1], 'ashlar'); b.solid([54.9, 14.6, 35.9], [56.5, 14.8, 37.1], 'ashlar'); b.solid([39.9, 11, 38.3], [41.7, 11.2, 39.7], 'ashlar');
  b.box([47, 8.62, 28], [47.9, 8.72, 30], 'winDark', { ou: 0 }); b.crate(48.2, 8.6, 26, .8, .3); // снятая рама и ящик кровельщиков
  // ================= крыльцо и балкон
  b.stairs('z', -1, 44.1, 45.2, 41.8, 46.2, 0, .51, 3, { t: 'ashlar', s: 'ashlar' }); b.column(42, .0, 46.1, 4.1); b.column(46, 0, 46.1, 4.1); b.solid([41.4, 4.1, 44], [46.6, 4.4, 46.6], 'ashlar');
  b.solid([62, 4.2, 36], [64.4, F2, 40], { t: 'slabs', s: 'ashlar' }); for (const z of [36.3, 39.7]) b.solid([62, 3.5, z - .15], [63, 4.2, z + .15], 'ashlar'); b.rail(64.3, 36.1, 64.3, 37.3, F2, F2, 1, .3, 'iron'); b.rail(64.3, 38.7, 64.3, 39.9, F2, F2, 1, .3, 'iron'); b.rail(62.1, 36.1, 64.3, 36.1, F2, F2, 1, .3, 'iron'); b.rail(62.1, 39.9, 64.3, 39.9, F2, F2, 1, .3, 'iron');
  b.trellis(64.42, 0, F2, 38, H, 1.3, [63.4, F2, 38]);
  // ================= леса у северной стены
  { const z0 = 17.7, z1 = 19.8; for (const x of [36.2, 39.6, 43]) for (const z of [z0, z1]) b.box([x - .07, 0, z - .07], [x + .07, 8.2, z + .07], 'beam'); b.box([36, 4.3, z0 - .1], [43.2, 4.4, z1 + .05], 'planks'); b.box([39.5, 7.1, z0 - .1], [43.2, 7.2, z1 + .05], 'planks'); for (const z of [z0, z1]) { b.tube([36.2, .3, z], [39.6, 4.2, z], .045, .045, 4, 'beam'); b.tube([39.6, 4.5, z], [43, 7, z], .045, .045, 4, 'beam'); } b.box([36, 8.1, z0 - .06], [43.2, 8.2, z0 + .06], 'beam'); b.ladder(36.7, 0, 4.4, z0 - .3, PI, [36.7, 4.4, 18.6]); b.crate(38.6, 4.4, 19.1, 1, 0); b.sacks(42.4, 4.4, 19.2, 2); }
  // ================= двор
  const hedge = (x0, z0, x1, z1, h = 1.5) => b.solid([x0, 0, z0], [x1, h, z1], 'hedge');
  hedge(16.4, 47.6, 23, 48.4); hedge(26, 48.6, 40.6, 49.4, 1.2); hedge(47.4, 48.6, 62, 49.4, 1.2); hedge(40, 49.4, 40.6, 53.4, 1.2); hedge(47.4, 49.4, 48, 53.4, 1.2); hedge(17, 36, 17.8, 44); hedge(20.6, 33.5, 21.4, 41); hedge(17, 24, 21.4, 24.8); hedge(20.6, 24.8, 21.4, 30); hedge(66.4, 41, 71.6, 41.8); hedge(66.4, 33.6, 71.6, 34.4); hedge(70.8, 34.4, 71.6, 38);
  b.statue(19, 0, 30.6, H); b.statue(69, 0, 37.8, -H); [[18.6, 51.6, 3, 5.5], [30, 52.6, 7, 6], [57, 52.4, 11, 5.6], [69.4, 46, 17, 6.4], [17.4, 20, 23, 6], [69.8, 29, 31, 5.4], [36.6, 14.6, 41, 5.2]].forEach(([x, z, s, h]) => b.tree(x, 0, z, s, h)); b.bench(22.6, 0, 31, H); b.bench(35, 0, 51.4, 0); b.bench(53, 0, 51.4, PI);
  b.well(30, 0, 15.6); b.barrel(58, 0, 19.3); b.barrel(58.7, 0, 19.2, .9); b.crate(60, 0, 19.2, .9, .2); b.sacks(53, 0, 19.1, 3); b.stairs('z', 1, 18.9, 19.9, 54.4, 56.8, 0, .5, 3, 'slabs');
  { // конюшня
    b.solid([66, 0, 13], [73.4, 3, 13.3], 'planks'); b.solid([66, 0, 22], [73.4, 3, 22.3], 'planks'); b.solid([66, 0, 13], [66.3, 3, 15.5], 'planks'); b.solid([66, 0, 20], [66.3, 3, 22.3], 'planks'); b.solid([65.6, 3, 12.6], [73.4, 3.2, 22.7], { t: 'slate', s: 'beam', b: 'ceilWood' }); b.hay(71.8, 0, 15, 2.6, 2.4, 1.1); b.hay(72.4, 1.1, 14.6, 1.4, 1.4, .8); b.hay(68, 0, 21.2, 1.6, 1, .7); b.cart(70, 0, 19, 1.2); b.solid([69, 0, 13.3], [69.2, 1.4, 17], 'planks');
  }
  // ================= свет
  b.streetLamp(24, 0, 63.4, PI); const la = L('lamp', 'street1', 24, 3.05, 62.8); b.streetLamp(62, 0, 63.4, PI); L('lamp', 'street2', 62, 3.05, 62.8); void la; b.streetLamp(11.6, 0, 55, H + PI); L('lamp', 'street0', 11.0, 3.05, 55, { on: true, I: 4.5 });
  const wall = (name, x, y, z, r, o) => { b.push(x, y, z, r); b.torchHolder(0, 0, 0, 0); const id = L('torch', name, 0, .3, .22, o); b.pop(); return id; };
  wall('porchW', 41.2, 2.5, 44.02, 0); wall('porchE', 46.8, 2.5, 44.02, 0); const kY = wall('yardN', 53.6, 2.3, 19.98, PI); void kY; wall('gardenE', 62.02, 2.3, 33.6, H); wall('stable', 65.98, 2.3, 14.6, -H);
  wall('quay', 45.6, -1.25, 10 - .02, PI); // у входа с канала
  // зал
  b.chandelier(44, 6.1, 38.6, .9, 10, 1.9); const hall = L('chandelier', 'hall', 44, 6.25, 38.6); wall('hallW', 38.52, 2.4, 40.6, H); const hE = wall('hallE', 49.48, 2.4, 34.6, -H); void hE;
  // столовая
  b.fireplace(61.5, FL, 37.5, -H); const dF = L('hearth', 'dining', 61.05, FL + .45, 37.5); b.longTable(55, FL, 37.5, H, 5.4, 1.5); for (const z of [35.7, 36.9, 38.1, 39.3]) { b.chair(53.9, FL, z, H); b.chair(56.1, FL, z, -H); } b.chair(55, FL, 34.3, PI + PI); b.candelabra(55, FL + .8, 37.5, H); L('candle', 'dinTable', 55, FL + 1.5, 37.5, { I: 3 }); b.rug(55, FL, 37.5, 4.6, 7.4); art(52, FL + 1.3, 31.5, 0, 1.3, 1, 90); b.box([50, FL, 41.6], [51, FL + 1, 43.3], 'darkWood');
  // библиотека
  b.fireplace(26.5, FL, 37.5, H); const lF = L('hearth', 'library', 26.95, FL + .45, 37.5); for (const x of [33.2, 35.4]) b.shelf(x, FL, 31.5, 0, 2.1, 3); b.shelf(28.2, FL, 31.5, 0, 2, 3); b.shelf(38.2, FL, 34, -H, 2.6, 3); b.shelf(38.2, FL, 41, -H, 2.6, 3); b.rug(31, FL, 37.5, 5, 4.4); b.armchair(29.4, FL, 36.3, -H - .4); b.armchair(29.4, FL, 38.9, -H + .4); b.table(33.6, FL, 37.6, 0, 1.6, 1); b.candle(33.9, FL + .78, 37.4); L('candle', 'libTable', 33.9, FL + 1.06, 37.4); art(26.5, FL + 1.4, 34, H, 1.2, 0, 70); art(26.5, FL + 1.4, 41, H, 1.2, 2, 80);
  // коридор слуг
  wall('corW', 33.4, FL + 1.9, 31.18, PI); wall('corE', 47.4, FL + 1.9, 28.72, 0); b.rug(38, FL, 29.95, 9, 1.1, 'runner'); b.crate(27.1, FL, 29.4, .8); b.barrel(27.1, FL, 30.6); b.bench(38, FL, 31, 0, 1.6);
  // кухня
  b.stove(61.5, FL, 25.4, -H); const kF = L('hearth', 'kitchen', 60.4, FL + .5, 25.4, { I: 6 }); b.table(55, FL, 26, 0, 3, 1.2); b.candle(56, FL + .78, 26); L('candle', 'kitTable', 56, FL + 1.06, 26); b.shelf(50.9, FL, 20.5, 0, 1.8, 2.2); b.barrel(50.3, FL, 27); b.barrel(50.4, FL, 27.8, .9); b.sacks(60.6, FL, 30, 3); b.crate(60.7, FL, 21.3, .9); b.crate(51.2, FL, 30.6, .7, .2); b.box([52.4, FL, 30.3], [56.4, FL + .9, 31.1], 'darkWood');
  // караульная
  b.table(43, FL, 24.5, 0, 1.6, 1); b.candle(43.4, FL + .78, 24.6); L('lamp', 'guardroom', 43.4, FL + 1.15, 24.6, { I: 4.5, r: 9 }); b.chair(42.3, FL, 23.7, PI + PI); b.chair(43.8, FL, 25.4, PI); b.chair(44.3, FL, 24.4, -H); b.bed(39.6, FL, 21.8, 0, 1, false); b.bed(41.4, FL, 21.8, 0, 1, false); b.weaponRack(48.2, FL, 20.5, 0); b.wardrobe(46, FL, 20.5, 0); b.chest(49, FL, 26, -H); b.barrel(48.9, FL, 27.8);
  // людская
  b.bed(27.4, FL, 21.8, 0, 1, false); b.bed(29.6, FL, 21.8, 0, 1, false); b.bed(31.9, FL, 21.8, 0, 1, false); b.table(27.4, FL, 26.4, H, 1.2, .8); b.chair(28.2, FL, 26.4, -H); b.candle(27.4, FL + .78, 26.2); L('candle', 'servants', 27.4, FL + 1.06, 26.2); b.wardrobe(33, FL, 25, -H);
  // лестница слуг
  wall('stair', 35.6, FL + 2, 20.52, 0); b.rail(34.66, 21.2, 34.66, 27, FL); b.rail(36.85, 21.5, 36.85, 27, F2); b.barrel(35.6, F2, 21.1, .9); b.crate(34, F2, 21.2, .8, .1); b.rail(33.4, 27.05, 34.5, 27.05, -9, -9);
  // парадная лестница и галерея
  b.rail(42.36, 34.6, 42.36, 41, F2, FL + .2); b.rail(45.64, 34.6, 45.64, 41, F2, FL + .2); b.rail(40.05, 34.55, 42.3, 34.55, F2); b.rail(45.7, 34.55, 47.95, 34.55, F2); b.rail(40.05, 34.55, 40.05, 43.4, F2); b.rail(47.95, 34.55, 47.95, 43.4, F2);
  b.column(39.95, FL, 34.6, 3.62, .2); b.column(48.05, FL, 34.6, 3.62, .2); b.column(39.95, FL, 39, 3.62, .2); b.column(48.05, FL, 39, 3.62, .2);
  for (let i = 0; i < 20; i++) { const z = 41 - (i + .5) * .325, y = FL + (i + 1) * .2; b.quad([[43.1, y + .012, z + .17], [44.9, y + .012, z + .17], [44.9, y + .012, z - .162], [43.1, y + .012, z - .162]], 'runner', [[0, i * .18], [1, i * .18], [1, (i + 1) * .18], [0, (i + 1) * .18]]); b.quad([[43.1, y - .2, z + .175], [44.9, y - .2, z + .175], [44.9, y + .012, z + .175], [43.1, y + .012, z + .175]], 'runner', [[0, 0], [1, 0], [1, .11], [0, .11]]); } b.zones.push({ kind: 'soft', a: [43.1, FL, 34.4], b: [44.9, F2 + .3, 41.1] });
  b.rug(44, FL, 42.2, 2, 2.3, 'carpet'); b.rug(44, F2, 33, 5, 1.8, 'carpet'); b.armor(39.2, FL, 42.8, .6); b.armor(48.8, FL, 42.8, -.6); art(38.5, F2 + 1.2, 41.2, H, 1.3, 3, 110); art(49.5, F2 + 1.2, 41.2, -H, 1.3, 0, 90); b.hang(46.8, FL + .7, 31.5, 0, 1.9, 2.5, 'tapestry');
  // коридор второго этажа
  wall('upW', 37, F2 + 1.9, 28.72, 0); wall('vaultW', 42.6, F2 + 1.9, 28.72, 0); wall('vaultE', 45.4, F2 + 1.9, 28.72, 0); wall('upE', 58.4, F2 + 1.9, 28.72, 0); b.rug(34, F2, 29.95, 11, 1.2, 'runner'); b.rug(54, F2, 29.95, 11, 1.2, 'runner'); art(27.4, F2 + 1.3, 28.7, 0, 1.2, 1, 80); b.hang(50, F2 + .8, 31.2, PI, 1.8, 2.3, 'tapestry'); b.hang(40, F2 + .8, 31.2, PI, 1.8, 2.3, 'tapestry'); b.box([60.4, F2, 29.4], [61.4, F2 + .85, 30.6], 'darkWood');
  // спальня
  b.bed(58.4, F2, 41.6, PI, 2.1); b.rug(56, F2, 38, 5, 5); b.table(56.6, F2, 42.6, 0, .7, .6, .65); b.candle(56.6, F2 + .65, 42.6); L('candle', 'bedroom', 56.6, F2 + .95, 42.6, { I: 1.7, r: 6 }); b.wardrobe(51.4, F2, 31.5, 0); b.wardrobe(49.8, F2, 41, H); b.fireplace(61.5, F2, 34.3, -H, 3.5); const bF = L('hearth', 'bedHearth', 61.05, F2 + .42, 34.3, { I: 4.2, r: 8, on: true }); b.armchair(58.8, F2, 34.6, -H + .5 + PI); b.desk(52.2, F2, 42.4, PI); b.chair(52.2, F2, 41.4, 0); art(57.8, F2 + 1.4, 31.5, 0, 1.3, 2, 100);
  // кабинет
  b.desk(31.6, F2, 38, 0); b.armchair(31.6, F2, 39.2, PI + 0); b.shelf(26.5, F2, 34, H, 2.6, 3); b.shelf(26.5, F2, 41, H, 2.6, 3); b.shelf(35.4, F2, 31.5, 0, 2.4, 3); b.rug(31.6, F2, 38, 4.6, 4.4); b.candelabra(30.9, F2 + .82, 38.1, 0); L('candle', 'study', 30.9, F2 + 1.4, 38.1, { I: 2.8 }); b.chest(37.6, F2, 42.4, -H); b.hang(26.5, F2 + 1.1, 37.5, H, 1.9, 1.9, 'paint', 3); b.table(36.8, F2, 34.6, H, 1.2, .7);
  // тайник за картиной в кабинете: ниша в западной стене
  b.air([26.12, F2 + 1.2, 37], [26.5, F2 + 2.1, 38], { f: 'darkWood', w: 'darkWood', c: 'darkWood' });
  // кунсткамера
  b.pedestal(44.35, F2, 23.55, 1.05); const caseAt = (x, z, r) => { b.push(x, F2, z, r); b.box([-.7, 0, -.32], [.7, .85, .32], 'darkWood'); b.pop(); }; caseAt(39.2, 23, H); caseAt(39.2, 26, H); caseAt(48.8, 23, H); caseAt(48.8, 26, H); b.armor(39.4, F2, 27.8, .7); b.armor(48.6, F2, 27.8, -.7); art(41, F2 + 1.2, 20.5, 0, 1.4, 2, 130); art(47, F2 + 1.2, 20.5, 0, 1.4, 0, 130); b.hang(44, F2 + .8, 20.5, 0, 1.9, 2.5, 'tapestry'); b.column(41.2, F2, 25.8, 3.5, .22); b.column(47.6, F2, 25.8, 3.5, .22);
  // гостевая
  b.bed(60.4, F2, 24.4, -H, 1.8); b.rug(56, F2, 24.4, 4, 3.4); b.wardrobe(51, F2, 20.5, 0); b.table(50.4, F2, 25, H, 1.3, .7); b.candle(50.4, F2 + .78, 25.2); L('candle', 'guest', 50.4, F2 + 1.06, 25.2, { on: false }); b.chair(51.4, F2, 25, -H);
  // бельевая
  b.shelf(27.8, F2, 20.5, 0, 2, 2.2); b.crate(32.2, F2, 21.2, 1); b.crate(32.3, F2, 22.4, .8, .2); b.sacks(27.4, F2, 25.6, 3); b.box([30, F2, 24], [31.6, F2 + .8, 25.2], 'planks'); L('candle', 'linen', 30.8, F2 + 1.1, 24.6, { on: false }); b.candle(30.8, F2 + .8, 24.6);
  // подвал
  for (const [x, z] of [[42.4, 24], [42.4, 28], [50, 24], [50, 28]]) b.pillar(x, CB, z, 2.8, .6); wall('wine1', 46.2, CB + 1.8, 31.18, PI); wall('wine2', 39, CB + 1.8, 20.52, 0, { on: true }); for (const x of [39.4, 40.7]) for (const z of [30.2]) { b.cask(x, CB, z, 0); } b.cask(40.05, CB + .86, 30.2, 0, .45); for (const z of [23, 24.4, 25.8, 27.2]) b.cask(53.2, CB, z, H, .55, 1.4); for (const z of [23.7, 26.5]) b.cask(53.2, CB + .98, z, H, .5, 1.3); b.barrel(51, CB, 30.6); b.barrel(51.8, CB, 30.5); b.barrel(51.3, CB, 29.8, .85); b.crate(46.4, CB, 21.2, 1); b.crate(44.6, CB, 21.1, .8, .2); b.table(45, CB, 26.4, 0, 1.4, .9); b.chair(45, CB, 27.3, PI); b.candle(45.4, CB + .78, 26.4); L('candle', 'wineTable', 45.4, CB + 1.06, 26.4);
  wall('tunnel', 48.78, CB + 1.6, 15.4, -H); b.crate(47.5, CB, 19.2, .7, .1); for (const [x, z] of [[27.4, 24], [27.4, 25.3], [27.5, 26.7], [28.8, 28.8], [30.2, 28.9], [31.8, 28.6]]) b.crate(x, CB, z, 1.1, (x + z) % .3); b.crate(27.5, CB + 1.1, 24.7, 1, .12); b.hay(30, CB, 23.4, 1.6, 1.4, .3); b.sacks(31.8, CB, 24.5, 3); wall('salt', 30, CB + 1.8, 29.98, PI, { on: false });
  // окна, светящиеся от своих ламп: погаснет очаг — погаснет окно
  for (const c of [28.6, 32.2, 35.8]) win('S', c, 1.6, 1.4, 2, lF); for (const c of [52, 55.6, 59.2]) win('S', c, 1.6, 1.4, 2, dF); for (const c of [40, 48]) { win('S', c, 1.4, 1.1, 2.1, hall); } for (const c of [40.8, 44, 47.2]) win('S', c, 5.5, 1.4, 2, hall);
  for (const c of [28.6, 32.2, 35.8]) win('S', c, 5.4, 1.3, 1.9); for (const c of [51.6, 54.6, 59.6]) win('S', c, 5.4, 1.3, 1.9); win('W', 33.2 - 1, 1.6, 1.0, 1.9, lF); win('W', 24.4, 1.6, 1.1, 1.6); win('W', 24.4, 5.4, 1.1, 1.8); win('W', 43, 5.4, .8, 1.8); win('E', 41.4, 5.4, 1.2, 1.9, bF); win('E', 41.4, 1.6, 1.3, 2, dF); win('E', 33.6 - 1, 1.6, 1, 2, dF); win('E', 28.6, 1.6, 1.3, 1.8, kF); win('E', 27, 5.4, 1.2, 1.8); win('E', 22, 5.4, 1.2, 1.8); win('N', 59, 1.6, 1.3, 1.7, kF); win('N', 52.6, 5.4, 1.2, 1.8); win('N', 57.5, 5.4, 1.2, 1.8); win('N', 36, 5.6, 1.1, 1.6);

  // ================= предметы
  const it = (t, x, y, z, v, o = {}) => b.items.push({ t, x, y, z, v, ...o });
  it('sun', 44.35, F2 + 1.05, 23.55, 0, { goal: 'sun', name: 'Скованное Солнце' });
  it('goblet', 54.6, FL + .8, 36.2, 35); it('goblet', 55.4, FL + .8, 36.9, 35); it('plate', 54.5, FL + .8, 38.6, 40); it('plate', 55.5, FL + .8, 39.4, 40); it('candlestick', 55, FL + .8, 35.2, 45); it('goblet', 50.5, FL + 1, 42.4, 35); it('vase', 50.5, FL + 1, 42, 60);
  it('coins', 33.2, FL + .78, 37.8, 25); it('statuette', 61.1, FL + 1.6, 38.3, 70); it('candlestick', 26.9, FL + 1.6, 36.7, 45); it('goblet', 26.9, FL + 1.6, 38.2, 35); it('goblet', 61.1, FL + 1.6, 36.7, 35);
  it('coins', 42.6, FL + .78, 24.3, 20); it('coins', 42.8, FL + .78, 24.8, 15); it('purse', 49, FL + .6, 26, 85, { hidden: 'chGuard', name: 'Казна караула' }); it('goblet', 54, FL + .78, 26.2, 25); it('coins', 27.3, FL + .78, 26.7, 8); it('ring', 31.9, FL + .78, 21.1, 30);
  it('necklace', 52.6, F2 + .82, 42.4, 110); it('ring', 51.8, F2 + .82, 42.5, 60); it('coins', 52.2, F2 + .82, 42.2, 30); it('statuette', 61.1, F2 + 1.6, 34.9, 70); it('goblet', 58.0 + 2.6, F2 + .85, 29.9, 35); it('vase', 60.9, F2 + .85, 30.3, 60);
  it('coins', 32.1, F2 + .82, 38.1, 40); it('statuette', 36.8, F2 + .78, 34.3, 70); it('purse', 37.6, F2 + .6, 42.4, 160, { hidden: 'chStudy', name: 'Соляная выручка' }); it('gem', 26.4, F2 + 1.41, 37.5, 200, { hidden: 'niche', name: 'Слеза Вельмы' }); it('crown', 39.2, F2 + .85, 23, 180); it('dagger', 39.2, F2 + .85, 26, 90); it('goblet', 48.8, F2 + .85, 22.7, 70); it('plate', 48.8, F2 + .85, 23.4, 60); it('necklace', 48.8, F2 + .85, 26, 140);
  it('ring', 50.4, F2 + .78, 24.7, 45); it('coins', 45, CB + .78, 26.2, 20); it('goblet', 44.7, CB + .78, 26.6, 25); it('purse', 27.5, CB + 2.1, 24.7, 75); it('coins', 30, CB + .3, 23.4, 12); it('candlestick', 30.4, F2 + .8, 24.4, 40);
  it('coins', 22.7, .46, 31.4, 10); it('ring', 19, .9, 31, 35); it('coins', 72.4, 1.9, 14.6, 25); it('gem', 48.2, 9.4, 26, 90);
  // ключи, бумаги, снаряжение
  it('key', 58.4 - 1.85, F2 + .65, 42.45, 0, { key: 'vault', name: 'Ключ от кунсткамеры' }); it('key', 28.2, FL + .48, 26.4, 0, { key: 'house', name: 'Ключи экономки' }); it('ledger', 31.6, F2 + .82, 38.25, 0, { goal: 'ledger', name: 'Соляная книга' });
  it('note', 43.2, FL + .78, 24.1, 0, { note: 'roster' }); it('note', 32.5, F2 + .82, 37.7, 0, { note: 'diary' }); it('note', 45.3, CB + .78, 26.1, 0, { note: 'wine' }); it('note', 26.9, FL + .78, 26.8, 0, { note: 'maid' }); it('note', 50.6, 0.02, 19.4, 0, { note: 'cook' }); it('note', 34.6, FL + .78, 37.9, 0, { note: 'sunbook' }); it('note', 40.4, 4.42, 18.4, 0, { note: 'roofers' });
  it('water', 30, .86, 15.0, 2); it('water', 35.6, F2 + .86, 21.1, 2); it('water', 54.3, -2.25, 9.5, 2); it('moss', 19.2, 0, 26.4, 2); it('moss', 29.6, FL + .62, 21.9, 2); it('noise', 46, FL + 2.42, 20.8, 1); it('noise', 72, 1.12, 15.8, 2); it('flash', 49, FL + .95 * .96, 27.8, 1); it('flash', 27.2, FL + .8, 29.4, 1); it('rope', 41.4, 4.42, 19.2, 1); it('bandage', 60.7, FL + .9, 21.3, 1); it('bandage', 51, CB + .92, 30.6, 1);
  b.levers.push({ id: 'chGuard', x: 49, y: FL, z: 26, r: -H, w: 1, h: .6, name: 'Сундук', lock: 2, chest: 1 }, { id: 'chStudy', x: 37.6, y: F2, z: 42.4, r: -H, w: 1, h: .6, name: 'Сундук', lock: 3, chest: 1 }, { id: 'chLord', x: 60.9, y: F2, z: 38.6 + 1.3, r: -H, w: 1, h: .6, name: 'Сундук', lock: 3, chest: 1 });
  b.chest(60.9, F2, 39.9, -H); it('necklace', 60.9, F2 + .6, 39.9, 190, { hidden: 'chLord', name: 'Приданое Бельской' });
  b.levers.push({ id: 'niche', x: 26.6, y: F2 + 1.1, z: 37.5, r: H, w: 1.9, h: 1.9, name: 'Картина' });

  // ================= люди
  const N = (id, kind, x, y, z, yaw, o = {}) => b.npcs.push({ id, kind, x, y, z, yaw, ...o });
  // yaw: 0 — смотрит на юг (+z), π/2 — на восток
  N('gate1', 'guard', 41.4, 0, 57.4, .25, { post: true, voice: 0, keys: ['gate'], look: 1 }); N('gate2', 'guard', 46.6, 0, 57.4, -.25, { post: true, voice: 1, look: 1 });
  N('watch', 'guard', 70, 0, 61, -H, { voice: 2, lantern: true, city: true, route: [[70, 0, 61, 5], [50, 0, 61.5, 0], [30, 0, 61.5, 2], [19, 0, 60, 7, -H], [30, 0, 61.5, 0], [50, 0, 61.5, 0]] });
  N('yard', 'guard', 44, 0, 47.6, 0, { voice: 1, lantern: true, route: [[44, 0, 47.6, 4, 0], [24.4, 0, 46, 1], [24.4, 0, 32, 3, -H], [24.4, 0, 18.6, 1], [47, 0, 18.4, 3, PI], [58, 0, 17.8, 2, PI], [63.4, 0, 18.6, 1], [63.6, 0, 32, 4, H], [63.6, 0, 46, 1]] });
  N('hall', 'guard', 41, FL, 40, 0, { voice: 0, route: [[41, FL, 41.4, 5, 0], [41, FL, 36, 0], [47, FL, 33, 3, H], [47.2, FL, 37.6, 0], [52.2, FL, 38, 0], [52, FL, 41, 5, -H * .5], [52.2, FL, 37.6, 0], [47, FL, 37.6, 0], [47, FL, 41.6, 3, 0], [44, FL, 42.2, 0], [36, FL, 37.6, 0], [31, FL, 40.6, 5, -H]].map(p => p) });
  N('corridor', 'guard', 47, FL, 29.9, -H, { voice: 2, keys: ['kitchen'], route: [[47, FL, 29.9, 3, PI], [36, FL, 29.9, 0], [28.6, FL, 29.9, 4, H], [40, FL, 29.9, 0], [47, FL, 29.9, 0], [51.6, FL, 29.4, 0], [53, FL, 24, 5, H], [51.6, FL, 29.2, 0]] });
  N('dozer', 'guard', 43.8, FL, 25.35, PI, { voice: 1, sit: true, sleep: true, belt: 'coins' });
  N('upper', 'guard', 36, F2, 29.9, H, { voice: 0, route: [[33, F2, 29.95, 4, 0], [44, F2, 30.4, 0], [44, F2, 33, 3, 0], [39.3, F2, 33, 0], [39.3, F2, 42, 5, H], [39.3, F2, 33.2, 0], [48.7, F2, 33.2, 0], [48.7, F2, 42, 4, -H], [48.7, F2, 33.2, 0], [44, F2, 32.6, 0], [44, F2, 30.2, 0], [58, F2, 29.95, 5, PI]] });
  N('vault', 'guard', 44, F2, 29.25, 0, { voice: 2, post: true, keys: ['house'], look: 1 });
  N('cellar', 'guard', 45, CB, 25.4, 0, { voice: 1, route: [[44, CB, 25.2, 9, 0], [47.9, CB, 22, 3, PI], [48.6, CB, 26, 0], [47.5, CB, 29.8, 4, 0], [44, CB, 29, 0]] });
  N('cook', 'servant', 58.6, FL, 25.6, H, { voice: 3, fem: true, route: [[59, FL, 25.6, 12, H], [56, FL, 27.3, 9, PI], [54.2, FL, 29.4, 6, 0], [57.6, FL, 23, 5, PI]] });
  N('maid', 'servant', 52, F2, 29.95, H, { voice: 3, fem: true, route: [[56, F2, 26.4, 8, PI], [55.6, F2, 29.9, 0], [36, F2, 29.95, 0], [35.4, F2, 27, 4, PI], [29.6, F2, 29.9, 0], [29.6, F2, 25.4, 10, PI], [29.6, F2, 29.95, 0], [55.6, F2, 29.95, 0]] });
  N('lord', 'lord', 58.4, F2 + .72, 41.75, PI, { voice: 0, sleep: true, bed: true });

  b.zones.push(...[
    ['Фонарная улица', [0, -1, 56], [88, 30, 70], 0], ['Западный переулок', [6, -1, 10], [14, 30, 56], 0], ['Набережная', [0, -5, 0], [88, 30, 12], 0], ['Подземный ход', [47, -4, 9.9], [48.8, -.5, 20.5], 3], ['Винный погреб', [34.6, -4, 20.5], [54, -.3, 31.2], 3], ['Соляной склад', [26.5, -4, 20.5], [33.3, -.3, 30], 3], ['Чёрная лестница', [33.3, -4, 20.5], [38.2, 8, 28.4], 2], ['Большой зал', [38.5, .4, 31.5], [49.5, 8, 43.5], 2], ['Столовая', [49.8, .4, 31.5], [61.5, 4.2, 43.5], 1], ['Библиотека', [26.5, .4, 31.5], [38.2, 4.2, 43.5], 1], ['Коридор слуг', [26.5, .4, 28.7], [49.5, 4.2, 31.2], 1], ['Кухня', [49.8, .4, 20.5], [61.5, 4.2, 31.2], 1], ['Караульная', [38.5, .4, 20.5], [49.5, 4.2, 28.4], 1], ['Людская', [26.5, .4, 20.5], [33, 4.2, 28.4], 1], ['Коридор второго этажа', [26.5, 4.4, 28.7], [61.5, 8, 31.2], 1], ['Спальня хозяина', [49.8, 4.4, 31.5], [61.5, 8, 43.5], 1], ['Кабинет', [26.5, 4.4, 31.5], [38.2, 8, 43.5], 1], ['Кунсткамера', [38.5, 4.4, 20.5], [49.5, 8, 28.4], 2], ['Гостевая', [49.8, 4.4, 20.5], [61.5, 8, 28.4], 1], ['Бельевая', [26.5, 4.4, 20.5], [33, 8, 28.4], 1], ['Крыша', [26, 8.5, 20], [62, 20, 44], 0], ['Конюшня', [66, -1, 13], [73.4, 3, 22.3], 1], ['Двор усадьбы', [14.6, -1, 12.6], [73.4, 30, 55.4], 0],
  ].map(([name, a, c, rv]) => ({ kind: 'room', name, a, b: c, rv })));
  b.marks = { start: { x: 3.2, y: 0, z: 61.5, yaw: H }, exit: { x: 2.6, z: 61.5, r: 2.6 }, moon: [.45, 1, .55], title: { x: 29, y: 1.6, z: 63.4, tx: 45, ty: 4.6, tz: 50 } };
  b.compile(); return b;
}
