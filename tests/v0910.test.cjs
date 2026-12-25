// v0.9.10: the player's own colours and fine sliders. norm keeps only valid colours and in-range slider values; the painter uses them
// (each slot and each slider changes the picture, the eyes move as a pair, the mouth never climbs into the nose); an NPC's fixed colours
// still win; the master reads colours as words and strong sliders as phrases; the wardrobe and the dress line know the own cloth colour.
global.window = {};
const G = require('./core_bundle.cjs');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const AP = G.AP;
const hero = (look, extra) => Object.assign({ gender: 'f', race: 'human', cls: 'rogue', inv: [], look: look || {} }, extra || {});
const px = c => AP.paint(c).buf;
const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
const hexInt = h => parseInt(h.slice(1), 16);
const has = (buf, col) => { for (let i = 0; i < buf.length; i++) if (buf[i] === col) return true; return false; };

// ---------------------------------------------------------------- norm
let n = AP.norm({ col: { hair: '#ABCDEF', eye: 'abc', skin: 'red', lips: '#12345', cloth: '#1234567', horns: '<b>', ink: '#00ff00', foo: '#ffffff' }, fine: { height: 7, nose: -4, faceW: 0, jaw: '2', eyeGap: 1.6, bar: 3 } }, 'f');
ok(n.col.hair === '#abcdef' && n.col.eye === '#aabbcc' && n.col.ink === '#00ff00', 'valid colours kept, lower-cased, #abc expanded: ' + JSON.stringify(n.col));
ok(!('skin' in n.col) && !('lips' in n.col) && !('cloth' in n.col) && !('horns' in n.col) && !('foo' in n.col), 'bad colours and unknown slots dropped');
ok(n.fine.height === 3 && n.fine.nose === -1 && !('faceW' in n.fine) && n.fine.jaw === 2 && n.fine.eyeGap === 1 && !('bar' in n.fine), 'sliders clamped to their range, zeros and unknown keys dropped: ' + JSON.stringify(n.fine));
n = AP.norm(null, 'm');
ok(JSON.stringify(n.col) === '{}' && JSON.stringify(n.fine) === '{}', 'a fresh look has empty col and fine');
ok(JSON.stringify(AP.DEF.col) === '{}' && JSON.stringify(AP.DEF.fine) === '{}', 'DEF carries empty col and fine (reset)');
ok(AP.hexOk(' #FFF ') === '#ffffff' && AP.hexOk('#ggg') === '' && AP.hexOk(null) === '' && AP.hexOk('javascript:') === '', 'hexOk');
ok(AP.GROUPS.some(g => g[0] === 'tone' && g[1] === 'Цвета') && AP.GROUPS[AP.GROUPS.length - 1][0] === 'fine', 'editor groups: «Цвета», «Точная настройка» last');

// ---------------------------------------------------------------- the painter: every colour slot shows
const base = hero({ tattoo: 'face', paint: 'war', beard: 'none' });
const b0 = px(base);
const SLOT = { hair: '#2a8a4a', beard: '#e04040', skin: '#5a6aa8', eye: '#f0e070', eye2: '#e04040', lips: '#151012', cloth: '#d8d0c0', ink: '#c0283a', paint: '#2a4a90' };
Object.keys(SLOT).forEach(k => { const b = px(hero(Object.assign({}, base.look, { col: { [k]: SLOT[k] } }))); ok(diff(b0, b) > 0, 'colour slot ' + k + ' changes the portrait (' + diff(b0, b) + ' px)'); });
const tief = hero({}, { race: 'tiefling' });
ok(diff(px(tief), px(hero({ col: { horns: '#e8e4da' } }, { race: 'tiefling' }))) > 20, 'tiefling horns take their colour');
// the own skin wins over the race tint and the tone
const sk = AP.paint(hero({ col: { skin: '#5a6aa8' }, tone: { skin: 3 } }, { race: 'halforc' }));
const sk2 = AP.paint(hero({ col: { skin: '#5a6aa8' }, tone: { skin: -3 } }, { race: 'halforc' }));
ok(diff(sk.buf, sk2.buf) === 0, 'tone does nothing once the skin has an own colour');
// the second eye: feat odd
ok(/odd/.test(AP.paint(hero({ col: { eye2: '#e04040' } })).feat.join(' ')), 'an own second eye marks the portrait as odd-eyed');
ok(!/odd/.test(AP.paint(hero({ col: { eye: '#e04040' } })).feat.join(' ')), 'an own eye colour alone keeps both eyes alike');
// NPC fixed colours still win
const npc = { gender: 'm', race: 'human', cls: 'fighter', look: { col: { hair: '#2a8a4a' } }, hx: { hair: '#4a3322' }, outfit: { kind: 'peasant', cloth: '#4a3426' } };
const npc0 = { gender: 'm', race: 'human', cls: 'fighter', look: {}, hx: { hair: '#4a3322' }, outfit: { kind: 'peasant', cloth: '#4a3426' } };
ok(diff(px(npc), px(npc0)) === 0, 'an NPC\'s fixed hair (hx) wins over a stray own colour');
// the cache key changes with the colour (svg differs)
ok(AP.svg(hero({ col: { hair: '#2a8a4a' } })) !== AP.svg(hero({ col: { hair: '#8a2a4a' } })), 'svg cache keys follow the colours');

// ---------------------------------------------------------------- the painter: sliders
AP.FINE.forEach(f => { [f[2], f[3]].forEach(v => { if (!v) return; const b = px(hero({ fine: { [f[0]]: v } }, { gender: f[0] === 'relief' ? 'f' : 'm' })); const z = px(hero({}, { gender: f[0] === 'relief' ? 'f' : 'm' })); ok(diff(z, b) > 0, 'slider ' + f[0] + '=' + v + ' changes the portrait'); }); });
// the eyes move as a pair: the left iris column shifts by the gap
const irisX = buf => { const W = G.PX.W; const cols = {}; const ER = hexInt('#f0e070'); for (let i = 0; i < buf.length; i++) { const x = i % W; if (buf[i] !== 0x050407 && Math.abs(((buf[i] >> 16) & 255) - 0xd0) < 60 && ((buf[i] >> 8) & 255) > 150 && (buf[i] & 255) < 140) cols[x] = 1; } return Object.keys(cols).map(Number).sort((a, b) => a - b); };
const e0 = irisX(px(hero({ col: { eye: '#f0e070' } }))), e2 = irisX(px(hero({ col: { eye: '#f0e070' }, fine: { eyeGap: 2 } })));
ok(e0.length && e2.length && e2[0] === e0[0] - 2 && e2[e2.length - 1] === e0[e0.length - 1] + 2, 'eyeGap +2 moves the left eye 2 px left and the right eye 2 px right: ' + e0 + ' → ' + e2);
// the eye level moves the eyes up
const irisY = buf => { const W = G.PX.W; for (let i = 0; i < buf.length; i++) { if (buf[i] !== 0x050407 && Math.abs(((buf[i] >> 16) & 255) - 0xd0) < 60 && ((buf[i] >> 8) & 255) > 150 && (buf[i] & 255) < 140) return Math.floor(i / W); } return -1; };
const y0 = irisY(px(hero({ col: { eye: '#f0e070' } }))), y1 = irisY(px(hero({ col: { eye: '#f0e070' }, fine: { eyeY: -2 } })));
ok(y0 > 0 && y1 === y0 - 2, 'eyeY −2 lifts the eyes by 2 px: ' + y0 + ' → ' + y1);
// height moves the whole head
ok(irisY(px(hero({ col: { eye: '#f0e070' }, fine: { height: 3 } }))) === y0 - 3, 'height +3 lifts the head by 3 px');
// extremes never crash, for every people, gender, gear and slot
let crash = 0;
for (const race of ['human', 'elf', 'dwarf', 'halfling', 'gnome', 'halforc', 'tiefling', 'dragonborn', 'halfelf']) for (const g of ['m', 'f', 'n']) for (const sgn of [-1, 1]) {
  const fine = {}; AP.FINE.forEach(f => { fine[f[0]] = sgn < 0 ? f[2] : f[3]; });
  try { AP.paint({ gender: g, race, cls: 'paladin', inv: [{ id: 'plate', eq: true }], xs: ['glasses'], look: { fine, col: SLOT, acc: ['eyepatch', 'earrings', 'nosering'], marks: 'blind', beard: 'long', hairLen: 'long', hairStyle: 'braid', head: 'hood', tattoo: 'arm', paint: 'kohl', mood: 'smile', lips: 'full', nose: 'hooked', age: 70 } }); } catch (e) { crash++; console.log(race, g, sgn, e.message); }
}
ok(crash === 0, 'all extremes paint for every people and gender');
// dragonborn: face sliders (but width) leave the snout alone
const db = (fine) => px({ gender: 'm', race: 'dragonborn', ancestry: 'red', cls: 'fighter', inv: [], look: { fine } });
ok(diff(db({}), db({ eyeY: 2, nose: 2, mouth: 2, eyeGap: 2, jaw: 3, faceL: 2 })) === 0, 'dragonborn snout ignores the face sliders');
ok(diff(db({}), db({ faceW: 3 })) > 0, 'dragonborn face width still works');

// ---------------------------------------------------------------- words for the master
const W = (h, k) => AP.cname(h, k);
ok(W('#1b1410', 'hair').pl === 'чёрные' && W('#e8e4da', 'hair').pl === 'белые' && W('#a3451f', 'hair').pl === 'рыжие' && W('#9a9a96', 'hair').pl === 'седые', 'hair words');
ok(W('#5a3a1e', 'eye').pl === 'карие' && W('#4f8a55', 'eye').pl === 'зелёные' && W('#8ab8e0', 'eye').pl === 'голубые' && W('#2a3a8a', 'eye').pl === 'синие' && W('#8a9099', 'eye').pl === 'серые', 'eye words');
ok(W('#f0dccb', 'skin').f === 'бледная' && W('#e6c4a6', 'skin').f === 'светлая' && W('#6e4a33', 'skin').f === 'тёмная' && W('#5a6aa8', 'skin').f === 'синяя' && W('#b0473f', 'skin').f === 'красная' && W('#7a9068', 'skin').f === 'зелёная', 'skin words, human and not');
ok(W('#2a3a8a', 'cloth').gen === 'синего' && W('#5a1e24', 'cloth').gen === 'бордового' && W('#24382a', 'cloth').gen === 'тёмно-зелёного', 'genitive for «… цвета»');
let all = 0, bad = 0; for (let r = 0; r < 256; r += 17) for (let g = 0; g < 256; g += 17) for (let b = 0; b < 256; b += 17) { const h = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''); for (const k of ['hair', 'eye', 'skin', 'cloth']) { const w = AP.cname(h, k); all++; if (!w || !/^[а-яё -]+$/.test(w.pl) || !/^[а-яё -]+$/.test(w.f) || !/^[а-яё -]+$/.test(w.gen)) bad++; } }
ok(bad === 0 && all > 10000, 'every colour gets three Russian forms (' + all + ' tried)');
// describe
let d = AP.describe(hero({ col: { hair: '#2a3a8a', eye: '#4f8a55', eye2: '#a01e2a', skin: '#5a6aa8', lips: '#151012', beard: '#e8e4da', ink: '#c0283a', paint: '#2a4a90', cloth: '#9a1e2a' }, tattoo: 'neck', paint: 'war', fine: { height: 3, faceW: -3, eyeGap: 2, nose: 2, jaw: -2, neck: 3 } }));
ok(/синие волосы/.test(d) && /разные глаза \(зелёные и красные\)/.test(d) && /синяя кожа/.test(d) && /губы чёрные/.test(d) && /брови белые/.test(d), 'colours in words: ' + d);
ok(/татуировка на шее, чернила красного цвета/.test(d) && /боевая раскраска синего цвета/.test(d) && /одежда: .*красного цвета/.test(d), 'ink, paint and clothes colour');
ok(/высокий рост/.test(d) && /узкое лицо/.test(d) && /широко посаженные глаза/.test(d) && /длинный нос/.test(d) && /острый подбородок/.test(d) && /мощная шея/.test(d), 'strong sliders in words');
d = AP.describe(hero({ fine: { height: 1, faceW: 1 } }));
ok(/средний рост/.test(d) && !/лицо/.test(d), 'small nudges stay quiet: ' + d.slice(0, 80));
d = AP.describe(hero({ height: 'tall', fine: { height: 3 } }));
ok(/очень высокий рост/.test(d), 'tall + 3 → «очень высокий»');
d = AP.describe(hero({ height: 'tall', fine: { height: -3 } }));
ok(/средний рост/.test(d), 'tall − 3 → «средний»');
d = AP.describe(hero({ shoulders: 'broad', fine: { shoulders: 2 } }));
ok(/очень широкие плечи/.test(d), 'broad + 2 → «очень широкие плечи»');
d = AP.describe(hero({ beard: 'short', col: { beard: '#a3451f' } }, { gender: 'm' }));
ok(/борода и брови рыжие/.test(d), 'a man: «борода и брови рыжие»: ' + d);
d = AP.describe(hero({ col: { horns: '#151012' } }, { race: 'tiefling' }));
ok(/рога чёрные/.test(d), 'tiefling horns in words');
d = AP.describe(hero({ paint: 'ash', col: { paint: '#c0283a' } }));
ok(/знак на лбу красного цвета/.test(d) && !/пепельный знак на лбу красного/.test(d), 'an ash mark in an own colour');
d = AP.describe(hero({ eyes: 'odd' }));
ok(/разные глаза \(один карий, другой голубой\)/.test(d), 'the old odd-eye phrase stays');
// the master's context
const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'rogue', bg: 'convict', gender: 'f', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: ['stealth', 'acrobatics'] });
pc.look = AP.norm({ col: { hair: '#c0283a' }, fine: { eyeGap: 2 } }, 'f');
const st = G.DM.newState(pc, 3);
const ctx = G.PR.build(st).map(m => m.content).join('\n');
ok(/красные волосы/.test(ctx) && /широко посаженные глаза/.test(ctx), 'the context carries colours and sliders');
// a save round-trip (migrate) keeps them
const st2 = JSON.parse(JSON.stringify(st)); if (G.DM.migrate) G.DM.migrate(st2);
ok(st2.pc.look.col.hair === '#c0283a' && st2.pc.look.fine.eyeGap === 2, 'a save keeps colours and sliders');
// ---------------------------------------------------------------- clothes: the painter, the dress line, the wardrobe
const dr = G.DR.paint(hero({ col: { cloth: '#3a6a3a' }, clothCol: 'wine' }), AP.norm({ col: { cloth: '#3a6a3a' }, clothCol: 'wine' }, 'f'));
ok(dr.cloth === '#3a6a3a', 'the own cloth colour wins over the ready one');
ok(/зелёного цвета/.test(G.DR.say(hero({ col: { cloth: '#3a6a3a' }, clothCol: 'wine' }))) && /винного/.test(G.DR.say(hero({ clothCol: 'wine' }))), 'the dress line says the own colour');
// colBase gives a colour for every slot
ok(AP.COLS.every(x => /^#[0-9a-f]{6}$/.test(AP.colBase(hero({}, { race: 'tiefling' }), x.k))), 'every slot has a starting colour');
ok(AP.colBase(hero({ hairColor: 'red' }), 'hair') === '#a3451f' && AP.colBase(hero({ col: { hair: '#123456' } }), 'beard') === '#123456', 'the start follows the ready / own colour');
// random fine looks stay in range
let inRange = true; for (let i = 0; i < 300; i++) { const f = AP.randFine(); Object.keys(f).forEach(k => { const F = AP.FINEK[k]; if (f[k] < F[2] || f[k] > F[3] || !f[k]) inRange = false; }); }
ok(inRange, 'random fine looks stay in range');
console.log(fail ? 'V0910 FAILED ' + fail + '/' + (pass + fail) : 'V0910 OK ' + (pass + fail));
process.exit(fail ? 1 : 0);
