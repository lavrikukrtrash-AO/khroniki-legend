// v0.6.7 browser checks: worn gear on the hero's portrait — the header avatar and the sheet draw the armour, helm, mask, cloak,
// shield and weapon; the wardrobe puts on a helmet / mask / cloak from the bag (one per slot) and the avatar follows; the settings
// block «Снаряжение на портрете» hides everything or part by part, the avatar redraws at once, the items stay worn.
// Usage: node tests/v067.browser.mjs   (SHOTS=1 also writes previews/v067/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v067'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const shot = async name => { if (SHOTS) { await page.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.screenshot({ path: path.join(outDir, name + '.png') }); } };
const clickSel = async sel => page.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel);
const avatar = () => page.evaluate(() => { const s = document.querySelector('#tAv svg'); return s ? (s.getAttribute('data-px') || '') : null; });
const scrollTo = async sel => { if (SHOTS) { await page.evaluate(s => { const c = document.querySelector(s), sc = document.querySelector('.modal .scroll'); if (c && sc) sc.scrollTop = Math.max(0, c.offsetTop - 70); }, sel); await sleep(150); } };
await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  localStorage.removeItem('dq_gear');
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false; G.MOCK.malformed = false; G.UI.noDice = true;
  const pc = G.E.newChar({ name: 'Ярина', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, 'f'); pc.gold = 120; pc.hp = pc.hpMax = 44; pc.lvl = 5;
  const add = (id, extra) => { const d = G.R.ITEMS[id]; pc.inv.push(Object.assign({ id, name: d.name, kind: d.kind, qty: 1, eq: false }, extra || {})); };
  add('iron_helm', { mname: 'Шлем, обтянутый кожей' }); add('kettle_hat'); add('herb_mask'); add('dark_cloak'); add('travel_cloak');
  const st = G.DM.newState(pc, 4); st.region = 'gate'; G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals(); G.UI.renderGame();
});
await sleep(300);
// ---- the header avatar: what the fighter starts in
let px = await avatar();
ok(px && /g:armor:chain_mail:steel/.test(px) && /g:shield:heater/.test(px) && /g:weapon:sword:/.test(px) && !/g:head/.test(px), 'header avatar: chain mail, shield, sword, no helm yet: ' + px);
await shot('01_header_start');
// ---- the wardrobe: helmet, mask and cloak rows
await page.evaluate(() => G.UI.wardrobe()); await sleep(300);
let s = await page.evaluate(() => { const m = document.querySelector('.modal'); const rows = [...m.querySelectorAll('.lklbl')].map(x => x.textContent); return { rows, w: [...m.querySelectorAll('[data-wd-w]')].map(b => b.textContent.trim()), hint: m.textContent, width: m.scrollWidth }; });
ok(['Голова', 'Лицо', 'Плащ'].every(r => s.rows.includes(r)), 'wardrobe rows for the head, the face, the cloak: ' + s.rows.join(' | '));
ok(s.w.length === 5 && s.w.some(t => /Шлем, обтянутый кожей/.test(t)) && s.w.some(t => /Шапель/.test(t)) && s.w.some(t => /Клювастая маска/.test(t)) && s.w.some(t => /Тёмный плащ/.test(t)), 'the bag\'s wearables are offered by their own names: ' + s.w.join(', '));
ok(/Настройк/.test(s.hint), 'the wardrobe points to the settings for what the portrait shows');
ok(s.width <= 360, 'wardrobe fits 360 px: ' + s.width);
const wclick = async re => page.evaluate(r => { const b = [...document.querySelectorAll('[data-wd-w]')].find(x => new RegExp(r).test(x.textContent)); if (!b) return false; b.click(); return true; }, re);
await wclick('Шлем, обтянутый кожей'); await sleep(200); await wclick('Тёмный плащ'); await sleep(200);
s = await page.evaluate(() => { const m = document.querySelector('.modal'); const sv = m.querySelector('.pxframe svg'); return { px: sv && sv.getAttribute('data-px'), on: [...m.querySelectorAll('[data-wd-w].red')].map(b => b.textContent.trim()), say: m.textContent }; });
ok(/g:head:nasal:leather:over:steel/.test(s.px) && /g:cloak:cloth:hood/.test(s.px), 'wardrobe preview: the leather-covered helm over steel, the hooded cloak: ' + s.px);
ok(s.on.length === 2 && /на голове шлем, обтянутый кожей/.test(s.say) && /плащ: тёмный плащ/.test(s.say), 'the preview line names them: ' + s.on.join(', '));
// one per slot: the kettle hat replaces the helm
await wclick('Шапель'); await sleep(200);
s = await page.evaluate(() => [...document.querySelectorAll('[data-wd-w].red')].map(b => b.textContent.trim()));
ok(s.length === 2 && s.some(t => /Шапель/.test(t)) && !s.some(t => /обтянутый/.test(t)), 'one thing per slot: the kettle hat takes the helm\'s place: ' + s.join(', '));
await wclick('Шлем, обтянутый кожей'); await sleep(200); await wclick('Клювастая маска'); await sleep(200);
await shot('02a_wardrobe_preview');
await scrollTo('[data-wd-w]'); await shot('02_wardrobe');
await clickSel('#wdOk'); await sleep(400);
s = await page.evaluate(() => { const c = G.UI.st.pc; return c.inv.filter(i => i.eq).map(i => i.id + ':' + (i.slot || '')).join(' '); });
ok(/iron_helm:head/.test(s) && /herb_mask:face/.test(s) && /dark_cloak:cloak/.test(s) && !/kettle_hat/.test(s) && /chain_mail:armor/.test(s), 'applied: helm, mask and cloak worn in their slots: ' + s);
px = await avatar();
ok(/g:head:nasal:leather:over:steel/.test(px) && /g:face:beak/.test(px) && /g:cloak:cloth:hood/.test(px) && /g:armor:chain_mail/.test(px), 'the header avatar follows at once: ' + px);
ok(await page.evaluate(() => G.UI.st.log.some(l => /Ты переоделась/.test(l.s || '') && /шлем, обтянутый кожей/.test(l.s))), 'the story says what she put on');
await shot('03_header_geared');
// ---- the sheet portrait
await page.evaluate(() => G.UI.sheet()); await sleep(300);
s = await page.evaluate(() => { const sv = [...document.querySelectorAll('.modal svg[data-px]')].map(x => x.getAttribute('data-px')); return sv; });
ok(s.some(p => /g:head:nasal/.test(p) && /g:cloak/.test(p) && /g:face:beak/.test(p)), 'the sheet portrait shows the same gear');
await scrollTo('[data-pxzoom]'); await shot('04_sheet');
if (await clickSel('[data-pxzoom]')) { await sleep(300); await shot('04b_portrait_zoom'); await page.evaluate(() => { const z = [...document.querySelectorAll('.modal')].pop(); if (z && !z.querySelector('#bCraft')) z.remove(); }); await sleep(150); }
// the item card of the helmet: its slot
s = await page.evaluate(() => { const it = G.UI.st.pc.inv.find(i => i.id === 'iron_helm'); return G.N.itemInfo(it).lines.join(' / '); });
ok(/Слот: голова/.test(s) && !/undefined/.test(s), 'the helmet card: «Слот: голова»: ' + s.slice(0, 160));
await page.evaluate(() => G.UI.closeModals());
// ---- the settings block
await page.evaluate(() => G.UI.settings()); await sleep(300);
s = await page.evaluate(() => { const m = document.querySelector('.modal'); const g = m.querySelector('.gearset'); const ai = m.querySelector('#ai'); return g ? { before: !!ai && !!(g.compareDocumentPosition(ai) & Node.DOCUMENT_POSITION_FOLLOWING), on: g.querySelector('#gearOn').textContent, parts: [...g.querySelectorAll('[data-gear]')].map(b => b.dataset.gear + '=' + b.textContent.trim()), t: g.textContent, w: m.scrollWidth } : null; });
ok(s && s.before && /показывать/.test(s.on), 'settings: «Снаряжение на портрете» block before the AI button, on by default');
ok(s && s.parts.length === 7 && s.parts.every(p => /✓/.test(p)) && /armor=✓ Доспех/.test(s.parts.join()) && /head=✓ Шлем и шапка/.test(s.parts.join()), 'seven parts, all shown: ' + (s && s.parts.join(', ')));
ok(s && /кольчугу кольчугой/.test(s.t) && /остаются надетыми/.test(s.t), 'the block explains it: drawn as it is, hidden things stay worn');
ok(s && s.w <= 360, 'settings fit 360 px');
await scrollTo('.gearset'); await shot('05_settings');
// hide the helm only
await clickSel('[data-gear="head"]'); await sleep(300);
s = await page.evaluate(() => ({ raw: localStorage.getItem('dq_gear'), b: document.querySelector('[data-gear="head"]').textContent.trim(), px: document.querySelector('#tAv svg').getAttribute('data-px') }));
ok(/"head":false/.test(s.raw) && !/✓/.test(s.b), 'the helm part is off and stored: ' + s.raw);
ok(!/g:head/.test(s.px) && /g:face:beak/.test(s.px) && /g:cloak/.test(s.px) && /g:armor/.test(s.px), 'the header avatar drops only the helm: ' + s.px);
await scrollTo('.gearset'); await shot('06_settings_nohelm');
// hide the armour too: the clothes under it show
await clickSel('[data-gear="armor"]'); await sleep(300);
px = await avatar(); ok(!/g:armor/.test(px) && /dress:/.test(px), 'armour hidden: the clothes are drawn instead: ' + px);
// everything off
await clickSel('#gearOn'); await sleep(300);
s = await page.evaluate(() => ({ on: document.querySelector('#gearOn').textContent, dis: [...document.querySelectorAll('[data-gear]')].every(b => b.disabled), px: document.querySelector('#tAv svg').getAttribute('data-px'), eq: G.UI.st.pc.inv.filter(i => i.eq).length, ac: G.E.ac(G.UI.st.pc) }));
ok(/скрыто/.test(s.on) && s.dis && !/g:/.test(s.px), 'all gear hidden: the avatar draws none of it, the part buttons are off: ' + s.px);
ok(s.eq >= 6 && s.ac >= 18, 'the things stay worn and keep the AC: ' + s.eq + ' worn, AC ' + s.ac);
await scrollTo('.gearset'); await shot('07_settings_alloff');
// back on: the per-part choice is remembered
await clickSel('#gearOn'); await sleep(300);
px = await avatar(); ok(/g:face:beak/.test(px) && !/g:head/.test(px) && !/g:armor/.test(px), 'back on: the parts hidden before stay hidden: ' + px);
await clickSel('[data-gear="head"]'); await sleep(200); await clickSel('[data-gear="armor"]'); await sleep(300);
px = await avatar(); ok(/g:head:nasal/.test(px) && /g:armor:chain_mail/.test(px), 'and shown again: ' + px);
// the choice survives a reload (device setting)
await page.evaluate(() => G.GP.setVis('cloak', false));
await page.reload({ waitUntil: 'load' }); await sleep(700);
ok(await page.evaluate(() => G.GP.vis().cloak === false && G.GP.vis().head === true), 'the choice is kept on the device across a reload');
await page.evaluate(() => localStorage.removeItem('dq_gear'));
ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
console.log(fail ? 'V067B FAILED ' + fail + '/' + (pass + fail) : 'V067B OK ' + pass + ' checks, 0 failed');
await browser.close();
process.exit(fail ? 1 : 0);
