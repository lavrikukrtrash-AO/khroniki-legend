// v0.6.2 browser checks: occult engraving art (title, places, enemies, scenario cards, portraits, map, dice) and the palette switch.
// Usage: node tests/v062.browser.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 860, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
await page.goto(url, { waitUntil: 'load' }); await sleep(900);

// helpers inside the page: hue statistics of a canvas (only clearly coloured pixels count)
const stats = `window.__hue = function (cv) { var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, n = 0, red = 0, vio = 0, other = 0, dark = 0, lum = [];
  for (var i = 0; i < d.length; i += 16) { var r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); lum.push(l); n++;
    if (l < 0.06) { dark++; continue; } if (s < 0.3 || l < 0.12) continue; var h; if (mx === r) h = ((g - b) / (mx - mn) + 6) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4; h *= 60;
    if (h >= 330 || h < 25) red++; else if (h >= 245 && h < 300) vio++; else other++; }
  var m = lum.reduce(function (a, b) { return a + b; }, 0) / lum.length, v = lum.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / lum.length;
  return { n: n, red: red, vio: vio, other: other, dark: dark, sd: Math.sqrt(v) }; };`;
await page.evaluate(stats);

// 1. title art: printed in the blood palette by default, dark-dominant, textured, fast enough
let t = await page.evaluate(() => { const cv = document.getElementById('titlec'); return { w: cv.width, h: cv.height, s: __hue(cv), theme: document.documentElement.getAttribute('data-theme') }; });
ok(t.w > 100 && t.h > 100, 'title canvas sized ' + t.w + 'x' + t.h);
ok(Math.abs(t.w / t.h - 412 / 860) < 0.02, 'title canvas keeps the screen aspect: ' + t.w + 'x' + t.h);
ok(t.theme === 'blood', 'default palette is blood: ' + t.theme);
ok(t.s.red > 50 * (t.s.vio + t.s.other + 1) / 50 && t.s.red > t.s.vio * 20, 'title is red-inked: ' + JSON.stringify(t.s));
ok(t.s.sd > 0.08, 'title has texture/contrast: sd ' + t.s.sd.toFixed(3));
const tt = await page.evaluate(() => { const cv = document.createElement('canvas'); cv.width = 540; cv.height = 1170; const t0 = performance.now(); G.ART.title(cv); return performance.now() - t0; });
ok(tt < 2500, 'title renders in ' + Math.round(tt) + ' ms');

// 2. every place prints in its own ink, with texture, fast
const kinds = await page.evaluate(() => Object.keys(G.ART.pal).map((k, i) => { const cv = document.createElement('canvas'); cv.width = 720; cv.height = 270; const t0 = performance.now(); G.ART.scene(cv, k, i + 1); return { k, ink: G.ART.pal[k].ink, ms: performance.now() - t0, s: __hue(cv) }; }));
ok(kinds.length === 9, 'nine place kinds: ' + kinds.length);
const regionKinds = await page.evaluate(() => [...new Set(Object.values(G.W.regions).map(r => r.kind))].filter(k => !G.ART.pal[k]));
ok(regionKinds.length === 0, 'every region kind has a print palette: missing ' + regionKinds.join(','));
for (const k of kinds) {
  ok(k.ms < 800, k.k + ' renders in ' + Math.round(k.ms) + ' ms');
  ok(k.s.sd > 0.04, k.k + ' has contrast: ' + k.s.sd.toFixed(3));
  if (k.ink === 'blood') ok(k.s.red > 0 && k.s.red > 5 * k.s.vio && k.s.other < k.s.red * 0.25 + 10, k.k + ' red ink: ' + JSON.stringify(k.s));
  if (k.ink === 'violet') ok(k.s.vio > 0 && k.s.vio > 5 * k.s.red && k.s.other < k.s.vio * 0.25 + 10, k.k + ' violet ink: ' + JSON.stringify(k.s));
  if (k.ink === 'ash') ok(k.s.red + k.s.vio + k.s.other < k.s.n * 0.02, k.k + ' ash ink stays colourless: ' + JSON.stringify(k.s));
}
const unknownKind = await page.evaluate(() => { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 80; try { G.ART.scene(cv, 'nowhere', 1); return 'ok'; } catch (e) { return e.message; } });
ok(unknownKind === 'ok', 'unknown kind falls back to a default print: ' + unknownKind);

// 3. enemies: every look renders, hurt adds the slash, prints in the palette
const en = await page.evaluate(() => { const looks = ['zombie', 'ghoul', 'skeleton', 'cultist', 'fanatic', 'bandit', 'captain', 'thug', 'guard', 'veteran', 'knight', 'wolf', 'rat', 'rats', 'wight', 'shadow', 'flagellant', 'ogre', 'boss', 'whatever'];
  const used = [...new Set(Object.values(G.R.MONSTERS).map(m => m.look))];
  return { used: used.length, r: looks.concat(used).map(l => { const a = document.createElement('canvas'); a.width = a.height = 88; G.ART.enemy(a, l, false); const b = document.createElement('canvas'); b.width = b.height = 88; G.ART.enemy(b, l, true); const da = a.getContext('2d').getImageData(0, 0, 88, 88).data, db = b.getContext('2d').getImageData(0, 0, 88, 88).data; let diff = 0; for (let i = 0; i < da.length; i += 4) diff += Math.abs(da[i] - db[i]); return { l, s: __hue(a), diff }; }) }; });
ok(en.used > 5, 'monster looks in use: ' + en.used);
ok(en.r.every(x => x.s.red > 0 && x.s.vio === 0), 'enemies print in red: ' + en.r.filter(x => !(x.s.red > 0 && x.s.vio === 0)).map(x => x.l).join(','));
ok(en.r.every(x => x.diff > 2000), 'hurt enemies look different: ' + en.r.filter(x => x.diff <= 2000).map(x => x.l).join(','));

// 4. portraits (v0.6.2.2): pixel art on a black void, the same under both themes; plain mode still renders
const po = await page.evaluate(() => { const c = { name: 'Мора', race: 'tiefling', cls: 'warlock', gender: 'f', look: {} }; const a = G.AP.svg(c, { size: 120 }); G.setJSON('dq_theme', 'amethyst'); const b = G.AP.svg(c, { size: 120 }); G.setJSON('dq_theme', 'blood'); const p = G.AP.svg(c, { size: 120, plain: true });
  const d = document.createElement('div'); d.innerHTML = a + b + p; document.body.appendChild(d); const ids = [...d.querySelectorAll('[id]')].map(e => e.id); const dup = ids.filter((x, i) => ids.indexOf(x) !== i); d.remove();
  return { a: /data:image\/png;base64,/.test(a) && /image-rendering:pixelated/.test(a), b: a === b, p: /^<svg class="portrait"/.test(p) && /data:image\/png/.test(p), dup: dup.length, same: G.AP.svg(c, { size: 120 }).replace(/ap\d+_/g, '') === G.AP.svg(c, { size: 120 }).replace(/ap\d+_/g, '') }; });
ok(po.a, 'portrait is a crisp pixel image');
ok(po.b, 'the black void does not change with the theme (as in the reference)');
ok(po.p, 'plain portrait still renders');
ok(po.dup === 0, 'portrait ids unique on one page: ' + po.dup);
ok(po.same, 'portrait is deterministic (same stipple every time)');

// 5. map in engraved style (no parchment), dice in the palette
const mp = await page.evaluate(() => { const st = G.DM.newState({ name: 'Т', race: 'human', cls: 'fighter', gender: 'm', look: {}, inv: [], hp: 10, max: 10, abil: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } }, 7); let svg = ''; try { svg = G.UI.mapSvg(st); } catch (e) { return { err: e.message }; } return { old: /#d6cbb5|#e3d2a8|#c9b282/.test(svg), acc: svg.indexOf('#b3121c') >= 0, bg: svg.indexOf('#17141c') >= 0 }; });
ok(!mp.err, 'map renders: ' + (mp.err || ''));
ok(!mp.old && mp.acc && mp.bg, 'map is engraved on void with the accent: ' + JSON.stringify(mp));
const dc = await page.evaluate(() => { const cv = document.createElement('canvas'); cv.width = cv.height = 220; G.DICE.drawD20(cv.getContext('2d'), 220, 220, 0, 1, 12); const a = __hue(cv); G.setJSON('dq_theme', 'amethyst'); G.DICE.drawD20(cv.getContext('2d'), 220, 220, 0, 1, 12); const b = __hue(cv); G.setJSON('dq_theme', 'blood'); return { a, b }; });
ok(dc.a.red > dc.a.vio && dc.b.vio > dc.b.red, 'd20 follows the palette: ' + JSON.stringify(dc));

// 6. palette switch from the settings: attribute, CSS accent, title redrawn in violet, header portrait refresh, persisted
await page.evaluate(() => G.UI.settings()); await sleep(200);
const b1 = await page.$eval('#thm', e => e.textContent);
ok(/кровь/.test(b1), 'settings show the palette: ' + b1);
await page.$eval('#thm', e => e.click()); await sleep(300);
const sw = await page.evaluate(() => ({ attr: document.documentElement.getAttribute('data-theme'), acc: getComputedStyle(document.documentElement).getPropertyValue('--acc').trim(), btn: document.getElementById('thm').textContent, saved: G.getJSON('dq_theme', ''), s: __hue(document.getElementById('titlec')) }));
ok(sw.attr === 'amethyst' && sw.saved === 'amethyst', 'palette switched and saved: ' + sw.attr + '/' + sw.saved);
ok(sw.acc.toLowerCase() === '#8f55db', 'CSS accent follows the palette: ' + sw.acc);
ok(/аметист/.test(sw.btn), 'button text updated: ' + sw.btn);
ok(sw.s.vio > sw.s.red * 20, 'title redrawn in violet: ' + JSON.stringify(sw.s));
await page.evaluate(() => G.UI.closeModals());
await page.reload({ waitUntil: 'load' }); await sleep(900); await page.evaluate(stats);
const rl = await page.evaluate(() => ({ attr: document.documentElement.getAttribute('data-theme'), s: __hue(document.getElementById('titlec')) }));
ok(rl.attr === 'amethyst' && rl.s.vio > rl.s.red * 20, 'palette survives a restart: ' + JSON.stringify(rl));
await page.evaluate(() => { G.setJSON('dq_theme', 'blood'); G.UI.applyTheme(); G.UI.title(); }); await sleep(300);
const bad = await page.evaluate(() => { G.setJSON('dq_theme', '<script>'); const t = G.ART.theme(); G.UI.applyTheme(); const a = document.documentElement.getAttribute('data-theme'); G.setJSON('dq_theme', 'blood'); G.UI.applyTheme(); return t + '/' + a; });
ok(bad === 'blood/blood', 'unknown stored palette falls back to blood: ' + bad);

// 7. creation: scenario cards carry printed vignettes; title buttons readable over the art
await page.evaluate(() => { G.CR.start(); }); await sleep(200);
const click = async sel => { await page.waitForSelector(sel, { visible: true, timeout: 8000 }); await page.$eval(sel, e => e.click()); await sleep(200); };
await click('[data-race="tiefling"]'); await click('#next'); await click('[data-cls="warlock"]'); await click('#next'); await sleep(150); await click('#next');
await click('[data-bg="scribe"]'); await click('#next'); await click('[data-al="cn"]'); await click('#next');
for (let i = 0; i < 2; i++) { await page.evaluate((i) => document.querySelectorAll('[data-sk]')[i * 2].click(), i); await sleep(120); }
await click('#next'); await click('[data-lk-g="f"]'); await click('#next');
const sc = await page.evaluate(() => [...document.querySelectorAll('canvas.scnArt')].map(cv => ({ k: cv.dataset.kind, s: __hue(cv) })));
ok(sc.length === 14, 'fourteen scenario cards with art (7 «Хроники» line starts + 7 others): ' + sc.length);
ok(sc.every(x => x.s.sd > 0.03 && x.s.dark < x.s.n), 'scenario art is drawn: ' + sc.filter(x => !(x.s.sd > 0.03)).map(x => x.k).join(','));
const t0 = Date.now(); await click('[data-scn="monastery"]'); const dt = Date.now() - t0;
ok(dt < 1500, 'picking a scenario redraws quickly (cached art): ' + dt + ' ms');
const sel = await page.evaluate(() => { const c = document.querySelector('[data-scn="monastery"]'); return c.classList.contains('sel') && !!c.querySelector('canvas.scnArt'); });
ok(sel, 'picked scenario is highlighted and keeps its art');

// 8. pixel font (v0.6.2.2): every Russian letter comes from DQPixel itself (upstream lacks О/П), К has no accent (upstream swapped К/Ќ)
const AB = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя';
await page.evaluate((AB) => document.fonts.load('40px DQPixel', AB + 'Ќ'), AB);
const pf = await page.evaluate((AB) => {
  const c = document.createElement('canvas').getContext('2d');
  const w = f => [...AB].map(ch => { c.font = '40px ' + f; return c.measureText(ch).width; });
  const a = w('DQPixel, serif'), b = w('DQPixel, monospace');
  const fb = [...AB].filter((ch, i) => Math.abs(a[i] - b[i]) > 0.01);
  c.font = '40px DQPixel'; const asc = ch => c.measureText(ch).actualBoundingBoxAscent;
  return { fb: fb.join(''), K: asc('К'), H: asc('Н'), Kacc: asc('Ќ'), O: asc('О') };
}, AB);
ok(pf.fb === '', 'every Russian letter is drawn by the pixel font; fallback for «' + pf.fb + '»');
ok(Math.abs(pf.K - pf.H) < 0.5 && pf.Kacc > pf.H + 2, 'К is a plain К, Ќ keeps its accent: ' + JSON.stringify(pf));

console.log(errors.length ? errors : 'no page errors');
ok(errors.length === 0, 'no page errors');
console.log(fail ? 'FAILED ' + fail + ' of ' + (pass + fail) : 'OK ' + pass + ' checks');
await browser.close();
process.exit(fail ? 1 : 0);
