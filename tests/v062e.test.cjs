// v0.6.2.2: dark pixel-art portraits (hero + every NPC) and the pixel appearance editor
global.window = {};
const fs = require('fs'), zlib = require('zlib');
const G = require('./core_bundle.cjs'); G.UI = {}; G.esc = G.esc || (s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
eval(fs.readFileSync(__dirname + '/../src/c0y_look.js', 'utf8'));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; G.setSeed(5); const c = G.E.newChar({ name: 'Мира', race: o.race || 'human', cls: o.cls || 'rogue', bg: 'acolyte', gender: o.gender || 'f', base: G.E.suggestArray(o.cls || 'rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[o.cls || 'rogue'].skillList.slice(0, 2) }); if (o.ancestry) c.ancestry = o.ancestry; c.look = G.AP.norm(o.look || {}, c.gender); if (o.xs) c.xs = o.xs; return c; };
const feat = s => (s.match(/data-px="([^"]*)"/) || [, ''])[1].split(' ');
// decode the PNG inside the SVG
const png = s => {
  const b = Buffer.from(s.match(/base64,([^"]+)/)[1], 'base64'); const out = { ok: b.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), chunks: [] };
  let o = 8, idat = [];
  while (o < b.length) { const L = b.readUInt32BE(o), T = b.toString('ascii', o + 4, o + 8), D = b.slice(o + 8, o + 8 + L), crc = b.readUInt32BE(o + 8 + L); out.chunks.push(T); out.crcOk = (out.crcOk !== false) && crc === (G.PX.crc(b, o + 4, o + 8 + L)); if (T === 'IHDR') { out.w = D.readUInt32BE(0); out.h = D.readUInt32BE(4); out.depth = D[8]; out.type = D[9]; } if (T === 'PLTE') out.pal = L / 3; if (T === 'IDAT') idat.push(D); o += 12 + L; }
  out.raw = zlib.inflateSync(Buffer.concat(idat)); out.bytes = b.length; return out;
};

// ---------- 1. the image itself: valid indexed PNG, 80×104, crisp in an <svg class="portrait">
const hero = mk({ look: { hairColor: 'white', acc: ['amulet'] } }), s = G.AP.svg(hero);
const P0 = png(s);
ok(/^<svg class="portrait" viewBox="0 0 200 260" width="120" height="156"/.test(s) && /image-rendering:pixelated/.test(s), 'svg wrapper, default size 120×156, pixelated');
ok(P0.ok && P0.crcOk && P0.chunks.join(',') === 'IHDR,PLTE,IDAT,IEND' && P0.w === 80 && P0.h === 104 && P0.depth === 8 && P0.type === 3, 'valid indexed PNG 80×104, CRCs right: ' + P0.chunks);
ok(P0.raw.length === 81 * 104 && P0.pal > 20 && P0.pal <= 256, 'inflates to 104 rows, palette ' + P0.pal + ' colours');
ok(P0.bytes < 6000 && s.length < 9000, 'compact: ' + P0.bytes + ' bytes PNG, ' + s.length + ' chars svg');
// the void: the corners are black, most of the frame edge is the background (a dark half-body on black, like the reference)
const idx = (x, y) => P0.raw[y * 81 + 1 + x]; const bgI = idx(0, 0);
ok(idx(79, 0) === bgI && idx(0, 30) === bgI && idx(79, 30) === bgI, 'black void behind the figure');
let dark = 0; for (let y = 0; y < 104; y++) for (let x = 0; x < 80; x++) if (idx(x, y) === bgI) dark++; ok(dark > 80 * 104 * 0.25 && dark < 80 * 104 * 0.7, 'figure fills the frame but leaves the void: ' + Math.round(dark / 83.2) + '% background');
// strand hair: along a row through the hair the colour changes often (light strands, dark seams)
let changes = 0; for (let x = 20; x < 60; x++) if (idx(x, 12) !== idx(x + 1, 12)) changes++; ok(changes >= 12, 'hair is drawn as separate strands: ' + changes + ' colour changes along a row');
ok(G.AP.svg(hero, { size: 30 }).indexOf('width="30" height="39"') > 0 && G.AP.svg(hero, { size: 56 }).indexOf('width="56" height="73"') > 0, 'size API kept (header 30, NPC 56)');
ok(G.AP.svg(hero) === G.AP.svg(JSON.parse(JSON.stringify(hero))), 'deterministic (and the cache keys on the whole look)');
ok(G.AP.svg(hero, { plain: true }) !== null && /^<svg class="portrait"/.test(G.AP.svg(hero, { plain: true })), 'plain option renders');
const cached = G.AP.svg(mk({ look: { hairColor: 'red' } })); ok(cached !== s && G.AP.svg(hero) === s, 'cache does not leak between looks');

// ---------- 2. races, genders, armour, extras: markers and no NaN
const races = ['human', 'elf', 'halfelf', 'dwarf', 'halfling', 'gnome', 'halforc', 'tiefling', 'dragonborn'];
races.forEach(r => ['m', 'f', 'n'].forEach(g => { let e = null, out = ''; try { out = G.AP.svg(mk({ race: r, gender: g, look: { head: 'hood', acc: ['earrings', 'amulet', 'eyepatch', 'chain'], beard: 'long', mood: 'sad', paint: 'war', nose: 'broken', marks: 'burns' } })); } catch (x) { e = x; } ok(!e && /^<svg class="portrait"/.test(out) && !/NaN|undefined/.test(out), 'full kit renders: ' + r + '/' + g + (e ? ' ' + e.message : '')); }));
ok(feat(G.AP.svg(mk({ race: 'halforc', gender: 'm' }))).includes('tusks'), 'half-orc: tusks');
ok(feat(G.AP.svg(mk({ race: 'tiefling' }))).includes('horns'), 'tiefling: horns');
ok(feat(G.AP.svg(mk({ race: 'elf' }))).includes('ears') && feat(G.AP.svg(mk({ race: 'halfelf' }))).includes('ears') && !feat(G.AP.svg(mk({ race: 'human' }))).includes('ears'), 'elf / half-elf: pointed ears through the hair');
const dbs = Object.keys(G.AP.SCALE).map(a => G.AP.svg(mk({ race: 'dragonborn', ancestry: a })));
ok(dbs.every(x => feat(x).includes('dragon')) && new Set(dbs).size === dbs.length, 'dragonborn head, a different scale colour for each of ' + dbs.length + ' ancestries');
ok(feat(G.AP.svg(mk({ look: { acc: ['amulet'] } }))).includes('cross'), 'amulet = choker with a cross (the reference)');
ok(feat(G.AP.svg(mk({ gender: 'm', look: { beard: 'goatee' } }))).includes('beard:goatee') && !feat(G.AP.svg(mk({ gender: 'f', look: { beard: 'goatee' } }))).some(f => /^beard/.test(f)), 'facial hair only on men');
['tunic', 'robe', 'leather', 'chain', 'plate'].forEach(k => { const c = mk(); c.outfit = { base: k }; ok(feat(G.AP.svg(c)).includes(k), 'armour drawn: ' + k); });
const arm = ['tunic', 'robe', 'leather', 'chain', 'plate'].map(k => { const c = mk(); c.outfit = { base: k }; return G.AP.svg(c); }); ok(new Set(arm).size === 5, 'five armour kinds look different');
ok(feat(G.AP.svg(mk({ xs: ['glasses', 'soot', 'patch'] }))).join(' ').match(/glasses.*patch|patch.*glasses/) && feat(G.AP.svg(mk({ xs: ['soot'] }))).includes('soot'), 'extras: glasses, soot, eye patch');
['braid', 'bun', 'tail'].forEach(h => ok(feat(G.AP.svg(mk({ look: { hairStyle: h, hairLen: 'long' } }))).includes(h), 'hair style drawn: ' + h));
// every option still changes the picture (the full list lives in v057/v0612b; spot-check the new strand hair and age steps)
const base = mk(); const sb = G.AP.svg(base);
[18, 22, 35, 45, 60, 75].forEach(a => ok(G.AP.svg(mk({ look: { age: a } })) !== sb, 'age ' + a + ' shows'));
['short', 'mid', 'long', 'bald'].forEach(l => ['loose', 'messy', 'curly'].forEach(h => { const v = G.AP.svg(mk({ look: { hairLen: l, hairStyle: h } })); ok(!/NaN/.test(v), 'hair ' + l + '/' + h); }));
ok(G.AP.norm({ age: 12 }, 'f').age === 18, 'adults only (age clamp)');

// ---------- 3. NPCs: every canonical face renders, faces differ, outfits differ, ghosts are ghosts, children stay faceless
const people = []; Object.keys(G.W.npcs).forEach(k => people.push([G.W.npcs[k].name, G.W.npcs[k].role, G.W.npcs[k].age]));
Object.keys(G.TR.M).forEach(k => { const m = G.TR.M[k]; people.push([m.name, '', 30]); });
const faces = people.map(([nm, role, age]) => G.NP.svg(null, { name: nm, role, age }, 56));
ok(faces.every(f => /^<svg class="portrait/.test(f) && !/NaN|undefined/.test(f)), 'all ' + faces.length + ' NPC portraits render');
const byAlias = {}; people.forEach(([nm], i) => { byAlias[G.NP.alias(nm)] = faces[i]; }); ok(new Set(Object.values(byAlias)).size === Object.keys(byAlias).length, 'every NPC has a face of their own (' + Object.keys(byAlias).length + ' people; merchants listed twice keep one face)');
const kinds = ['apron', 'guard', 'priest', 'inquisitor', 'monk', 'merchant', 'noble', 'king', 'smith', 'healer', 'mage', 'hunter', 'ferry', 'thief', 'bandit', 'rags', 'villager', 'scarf'];
const outs = kinds.map(k => G.AP.svg(Object.assign(G.NP.char(G.NP.build({ name: 'Проба', role: 'x', gender: 'm' })), { outfit: { kind: k, cloth: '#445566', acc: '#c9a65a', base: 'tunic' } }), { size: 40 }));
ok(new Set(outs).size === kinds.length && outs.every((o, i) => feat(o).includes(kinds[i])), 'all ' + kinds.length + ' NPC outfits render, differ and are marked');
const gh = Object.keys(G.NP.CANON).map(k => G.NP.build({ name: k })).filter(p => p.hx && p.hx.ghost);
ok(gh.length >= 1 && gh.every(p => feat(G.AP.svg(G.NP.char(p))).includes('ghost')), 'ghost NPCs drawn as ghosts (' + gh.length + ')');
const sil = G.NP.silhouette(56, 'Тиша'); ok(/^<svg class="portrait npcp none"/.test(sil) && png(sil).w === 80 && G.NP.silhouette(56, 'другой').replace(/aria-label="[^"]*"/, '') === sil.replace(/aria-label="[^"]*"/, ''), 'faceless pixel silhouette for children and beasts');
ok(G.NP.svg(null, { name: 'Мальчишка Гринька', role: 'мальчишка лет десяти' }, 56).indexOf('npcp none') > 0, 'a child gets the silhouette, never a face');
// speed: 120 distinct portraits (a full «Знакомые» tab) stay quick
G.PX._c = {}; G.PX._k = []; let t0 = Date.now(); for (let i = 0; i < 120; i++) G.NP.svg(null, { name: 'Прохожий ' + i, role: ['стражник', 'торговка', 'жрец', 'кузнец', 'нищий', 'охотница'][i % 6] }, 56); const dt = Date.now() - t0;
ok(dt < 8000, '120 NPC portraits in ' + dt + ' ms');

// ---------- 4. the pixel editor
let html = G.LK.html({ gender: 'f', look: { hairColor: 'white' }, cls: 'rogue', race: 'human' }, {});
ok(/class="lked"/.test(html) && /class="pxframe"/.test(html) && /data-lk-zoom/.test(html) && /id="lkSvg"><svg class="portrait" viewBox="0 0 200 260" width="112"/.test(html), 'editor: pixel wrapper, framed 112-px preview, zoom button');
ok((html.match(/data-lk-preset="[a-z]+"[^>]*><svg class="portrait"/g) || []).length === G.LK.PRESETS.length, 'ready looks are shown as tiny pixel portraits');
ok(/<span style="background:[^"]*" class="lksw"><\/span>/.test(html) && !/border-radius:50%/.test(html), 'square pixel colour swatches');
ok(G.AP.GROUPS.every(g => html.indexOf('id="lkg_' + g[0] + '"') >= 0) && /data-lk-tone="skin"/.test(html) && /id="lkCustom"/.test(html), 'every section, tone sliders and the free-text marks are still there');
ok(G.AP.armorKind(G.LK.pc({ cls: 'fighter', gender: 'm', look: {} })) === 'chain' && G.AP.armorKind(G.LK.pc({ cls: 'wizard', gender: 'm', look: {} })) === 'robe' && G.AP.armorKind(G.LK.pc({ cls: 'rogue', gender: 'm', look: {} })) === 'leather', 'creation preview wears the armour the class starts with');
const sheetHero = mk({ cls: 'fighter' }); ok(G.AP.svg(G.LK.pc({ cls: 'fighter', race: 'human', gender: sheetHero.gender, look: sheetHero.look, inv: sheetHero.inv })) === G.AP.svg(sheetHero).replace(/aria-label="[^"]*"/, 'aria-label="портрет"'), 'editor preview = sheet portrait');
// the pixel font is embedded (offline) and licensed
const idxHtml = fs.readFileSync(__dirname + '/../index.html', 'utf8');
ok(/font-family:'DQPixel';src:url\(data:font\/woff2;base64,/.test(idxHtml) && (idxHtml.match(/font-family:'DQPixel'/g) || []).length >= 2, 'pixel font (Cyrillic + Latin) embedded in index.html');
ok(/SIL Open Font License/.test(fs.readFileSync(__dirname + '/../fonts/OFL-PixelifySans.txt', 'utf8')), 'pixel font licence shipped (OFL)');
ok(/\.lked \.btn\{[^}]*border-radius:0/.test(idxHtml) && /svg\.portrait image\{image-rendering:pixelated\}/.test(idxHtml), 'pixel buttons and crisp portrait CSS');

// default hair per gender: an untouched man's hair is short; picking a gender swaps only untouched hair
const nm = G.AP.norm({}, 'm'), nf = G.AP.norm({}, 'f'), nn = G.AP.norm({}, 'n');
ok(nm.hairLen === 'short' && nm.hairStyle === 'messy' && nf.hairLen === 'mid' && nf.hairStyle === 'loose' && nn.hairLen === 'mid', 'default hair: man short/messy, woman and unspecified shoulder-length');
ok(G.AP.norm({ hairLen: 'long', hairStyle: 'braid' }, 'm').hairLen === 'long', 'a man\'s chosen hair is kept');
const sw1 = G.AP.swapHair(G.AP.norm(null), undefined, 'm'), sw2 = G.AP.swapHair(G.AP.norm({}, 'm'), 'm', 'f'), sw3 = G.AP.swapHair(G.AP.norm({ hairLen: 'long', hairStyle: 'tail' }, 'f'), 'f', 'm');
ok(sw1.hairLen === 'short' && sw2.hairLen === 'mid' && sw2.hairStyle === 'loose' && sw3.hairLen === 'long' && sw3.hairStyle === 'tail', 'gender pick swaps untouched hair only');

console.log(bad ? 'V062E FAILED ' + bad + '/' + n : 'V062E OK ' + n); process.exit(bad ? 1 : 0);
