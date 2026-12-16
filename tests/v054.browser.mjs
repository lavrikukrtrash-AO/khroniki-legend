// v0.5.4 browser regressions: custom-marks XSS, ended-state UI, old-save migration prompt, scene input placeholder at 360px, no tag leaks on screen
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const perr = []; page.on('pageerror', e => perr.push(e.message));
page.on('dialog', d => d.dismiss());
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else console.log('ok', m); };
await page.goto(url, { waitUntil: 'load' }); await sleep(800);
const XSS = '<img src=x onerror="window.__xss=1"><script>window.__xss=2<\/script>"><b>x</b>';
// 1. XSS in custom marks and hero name: sheet, look editor, story log, journal
await page.evaluate((XSS) => {
  const G = window.G; G.UI.closeModals();
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: 'deserter', gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: ['athletics', 'perception'] });
  const st = G.DM.newState(pc, 3); pc.look = G.AP.norm(Object.assign({}, pc.look, { custom: XSS }), 'm'); st.log.push({ t: 'pl', s: XSS }); st.journal.push({ t: 'note', s: XSS }); G.UI.st = st; G.UI.game();
}, XSS);
await sleep(300);
for (const sel of ['#tAv', '#bJour']) { const e = await page.$(sel); if (e) { await e.click(); await sleep(300); await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); if (m) { const x = m.querySelector('[data-x]'); if (x) x.click(); } }); } }
await page.evaluate(() => { const st = G.UI.st; G.LK.open ? G.LK.open(st, {}) : 0; }); await sleep(300);
ok(await page.evaluate(() => !window.__xss), 'no script executed from custom marks / log / journal');
ok(await page.evaluate(() => !document.querySelector('img[src="x"]') && !document.querySelector('#log script')), 'no injected elements in the DOM');
// 2. ended state: input replaced by «В меню», no JS error
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; st.ended = 'fallen'; G.UI.game(); }); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('#bT') && !document.querySelector('#inp')), 'ended state: only the menu button');
// 3. old save without gender/look migrates and shows the look prompt once
await page.evaluate(() => { const st = G.UI.st; const old = JSON.parse(JSON.stringify(st)); delete old.ended; delete old.undo; old.v = 2; delete old.pc.gender; delete old.pc.look; localStorage.setItem('dq_save_s1', JSON.stringify(old)); G.UI.loadSlot('s1'); });
await sleep(900);
ok(await page.evaluate(() => !!document.querySelector('.modal') || G.UI.st.askLook === false), 'migrated save: gender/appearance prompt shown');
await page.evaluate(() => { const m = document.querySelector('.modal'); const x = m && m.querySelector('[data-x]'); if (x) x.click(); }); await sleep(200);
ok(await page.evaluate(() => G.UI.st.pc.gender === 'm' && G.UI.st.askLook === false), 'migrated save: defaults applied and prompt dismissed');
// 4. scene mode input at 360px: placeholder not clipped, no overflow
await page.evaluate(() => { const st = G.UI.st; st.scene = { id: 'ilsa', paid: 12, turns: 2, log: [] }; G.UI.game(); }); await sleep(300);
const pl = await page.evaluate(() => { const i = document.querySelector('#inp'); if (!i) return null; const cs = getComputedStyle(i, '::placeholder'); const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:' + cs.font; probe.textContent = i.placeholder; document.body.appendChild(probe); const w = probe.getBoundingClientRect().width; probe.remove(); return { w, cw: i.clientWidth, scroll: document.documentElement.scrollWidth, vw: innerWidth }; });
ok(pl && pl.w < pl.cw - 24 && pl.scroll <= pl.vw, 'scene placeholder fits the field at 360px ' + JSON.stringify(pl));
ok(perr.length === 0, 'no page errors ' + perr.join('|'));
console.log(bad ? 'V054 BROWSER FAILED ' + bad + '/' + n : 'V054 BROWSER OK ' + n); await browser.close(); process.exit(bad ? 1 : 0);
