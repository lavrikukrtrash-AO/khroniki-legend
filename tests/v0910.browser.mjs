// v0.9.10 browser checks: own colours and fine sliders in the look editor (the sheet editor and the creation step).
// «🎨 свой» in the hair row opens the picker there; a palette swatch sets the colour (the preview changes, the ready chip goes dark,
// the description gets the word); hue / brightness sliders and the hex field change it live; «Готово» closes; a ready chip takes it
// back. «Цвета» lists every part (tiefling horns, «Брови» for a woman); the ✕ resets one. «Точная настройка»: sliders move the face,
// the strong values reach the description, reset clears. Undo returns the colour. Saved on the hero; the master hears it. 360 px.
// Usage: node tests/v0910.browser.mjs   (SHOTS=1 writes logs/v0910_*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS;
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const shot = async (name, sel) => { if (!SHOTS) return; await page.evaluate(s => { document.querySelectorAll('.toast').forEach(t => t.remove()); const el = s && document.querySelector(s); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }, sel || ''); await sleep(150); await page.screenshot({ path: path.join(root, 'logs', 'v0910_' + name + '.png') }); };
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361 && [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 361));
const prev = () => page.evaluate(() => { const i = document.querySelector('#lkSvg image'); return i ? i.getAttribute('href') : ''; });
const desc = () => page.evaluate(() => (document.querySelector('#lkDesc') || {}).textContent || '');
const click = sel => page.evaluate(s => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, sel);

await page.goto(url, { waitUntil: 'load' }); await sleep(800);
await page.evaluate(() => { localStorage.clear(); G.SK.manual = false; G.UI.noDice = true;
  const pc = G.E.newChar({ name: 'Ирис', race: 'tiefling', cls: 'rogue', bg: 'hellmarked', gender: 'f', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: ['stealth', 'acrobatics'] });
  const st = G.DM.newState(pc, 7); st.turn = 3; G.UI.st = st; G.UI.game(); G.UI.closeModals(); G.UI.lookEditor({ fromSheet: true }); });
await sleep(700);
// ---------------------------------------------------------------- tabs and sections
let s = await page.evaluate(() => ({ tabs: [...document.querySelectorAll('[data-lk-go]')].map(b => b.textContent.trim()), fine: !!document.querySelector('#lkg_fine'), tone: (document.querySelector('#lkg_tone h3') || {}).textContent }));
ok(s.tabs.includes('Цвет') && s.tabs.includes('Точно') && s.fine && s.tone === 'Цвета', 'tabs «Цвет» and «Точно», sections «Цвета» and «Точная настройка»: ' + JSON.stringify(s));
s = await page.evaluate(() => ({ chips: ['hair', 'eye', 'skin', 'cloth'].filter(k => document.querySelector('[data-lk-pick="' + k + '"][data-lk-at="f"]')), rows: [...document.querySelectorAll('[data-lk-pick][data-lk-at="g"]')].map(b => b.dataset.lkPick), brows: !!document.querySelector('[data-lk-pick="beard"][data-lk-at="g"]') && /Брови/.test(document.querySelector('[data-lk-pick="beard"][data-lk-at="g"]').textContent) && !/борода/i.test(document.querySelector('[data-lk-pick="beard"][data-lk-at="g"]').textContent) }));
ok(s.chips.length === 4, '«🎨 свой» chips in the hair, eye, skin and clothes rows: ' + s.chips);
ok(['hair', 'beard', 'skin', 'eye', 'eye2', 'lips', 'cloth', 'ink', 'paint', 'horns'].every(k => s.rows.includes(k)) && s.brows, 'the «Цвета» section lists every part, tiefling horns, «Брови» for a woman: ' + s.rows);
// ---------------------------------------------------------------- the picker in the hair row
let p0 = await prev();
await click('[data-lk-pick="hair"][data-lk-at="f"]'); await sleep(250);
s = await page.evaluate(() => { const cp = document.querySelector('#lkCp'); return { open: !!cp, slot: cp && cp.dataset.lkCp, inRow: !!(cp && cp.closest('.lkf')), pal: cp ? cp.querySelectorAll('[data-lk-cpv]').length : 0, sliders: cp ? cp.querySelectorAll('input[type=range]').length : 0, hex: (cp && cp.querySelector('#lkCpHex') || {}).value }; });
ok(s.open && s.slot === 'hair' && s.inRow && s.pal >= 20 && s.sliders === 3 && /^#[0-9a-f]{6}$/.test(s.hex), 'the picker opens under the hair row: palette, three sliders, hex: ' + JSON.stringify(s));
ok(await fits(), 'the picker fits 360 px');
await shot('1_picker', '#lkCp');
await click('[data-lk-cpv="#2a3a8a"]'); await sleep(300);
s = await page.evaluate(() => ({ col: G.UI.st && document.querySelector('#lkCp') && document.querySelector('#lkCpHex').value, own: !!document.querySelector('.btn.red[data-lk-pick="hair"][data-lk-at="f"]'), lit: document.querySelectorAll('.btn.red[data-lk-f="hairColor"]').length, still: !!document.querySelector('#lkCp') }));
let p1 = await prev();
ok(s.col === '#2a3a8a' && s.own && s.lit === 0 && s.still, 'a palette swatch sets the colour; the own chip is lit, the ready chip is not; the picker stays open: ' + JSON.stringify(s));
ok(p1 && p1 !== p0, 'the preview changed');
ok(/синие волосы/.test(await desc()), 'the description says «синие волосы»: ' + (await desc()).slice(0, 120));
// sliders and hex change it live
await page.evaluate(() => { const r = document.querySelector('[data-lk-cph]'); r.value = 0; r.dispatchEvent(new Event('input')); }); await sleep(200);
s = await page.evaluate(() => ({ hex: document.querySelector('#lkCpHex').value, name: document.querySelector('#lkCpName').textContent, sw: document.querySelector('#lkCpSw').style.background }));
ok(/^#[0-9a-f]{6}$/.test(s.hex) && s.hex !== '#2a3a8a' && /красн|бордов|розов/.test(s.name), 'the hue slider moves the colour live: ' + JSON.stringify(s));
ok((await prev()) !== p1, 'the preview follows the slider');
await page.evaluate(() => { const r = document.querySelector('[data-lk-cph]'); r.dispatchEvent(new Event('change')); }); await sleep(250);
await page.evaluate(() => { const h = document.querySelector('#lkCpHex'); h.value = '#3a8a4a'; h.dispatchEvent(new Event('input')); h.dispatchEvent(new Event('change')); }); await sleep(300);
ok(/зелёные волосы/.test(await desc()), 'the hex field sets it: «зелёные волосы»');
await click('[data-lk-cpok]'); await sleep(250);
ok(!(await page.evaluate(() => !!document.querySelector('#lkCp'))), '«Готово» closes the picker');
// undo brings the previous colour back
await click('[data-lk-undo]'); await sleep(250);
ok(!/зелёные волосы/.test(await desc()), 'undo takes the last colour back: ' + (await desc()).slice(0, 80));
// a ready chip replaces the own colour
await click('[data-lk-f="hairColor"][data-lk-v="red"]'); await sleep(250);
s = await page.evaluate(() => ({ own: !!document.querySelector('.btn.red[data-lk-pick="hair"][data-lk-at="f"]'), lit: !!document.querySelector('.btn.red[data-lk-f="hairColor"][data-lk-v="red"]') }));
ok(!s.own && s.lit && /рыжие волосы/.test(await desc()), 'a ready colour takes the own one off: ' + JSON.stringify(s));
// ---------------------------------------------------------------- the «Цвета» section: eyes apart, horns, the ✕
await page.evaluate(() => document.querySelector('#lkg_tone').scrollIntoView()); await click('[data-lk-pick="eye2"][data-lk-at="g"]'); await sleep(250);
ok(await page.evaluate(() => { const cp = document.querySelector('#lkCp'); return !!cp && cp.dataset.lkCp === 'eye2' && !cp.closest('.lkf'); }), 'a part in «Цвета» opens the picker there');
await click('[data-lk-cpv="#e04040"]'); await sleep(250); await click('[data-lk-cpok]'); await sleep(200);
await click('[data-lk-pick="horns"][data-lk-at="g"]'); await sleep(200); await click('[data-lk-cpv="#e8e4da"]'); await sleep(250); await click('[data-lk-cpok]'); await sleep(200);
let d = await desc();
ok(/разные глаза \([^)]+ и красные\)/.test(d) && /рога белые/.test(d), 'the second eye and the horns reach the description: ' + d.slice(0, 260));
ok(await page.evaluate(() => !!document.querySelector('[data-lk-cclr="eye2"]') && !!document.querySelector('[data-lk-cclr="horns"]')), 'parts with an own colour show ✕');
await shot('2_colours', '#lkg_tone');
await click('[data-lk-cclr="horns"]'); await sleep(250);
ok(!/рога белые/.test(await desc()) && !(await page.evaluate(() => !!document.querySelector('[data-lk-cclr="horns"]'))), '✕ gives the horns their ready colour back');
ok(await page.evaluate(() => document.querySelector('[data-lk-tone="eye"]') && !document.querySelector('[data-lk-tone="eye"]').disabled && document.querySelector('[data-lk-tone="hair"]') && !document.querySelector('[data-lk-tone="hair"]').disabled), 'tone sliders stay for ready colours');
await click('[data-lk-pick="skin"][data-lk-at="g"]'); await sleep(200); await click('[data-lk-cpv="#5a6aa8"]'); await sleep(250); await click('[data-lk-cpok]'); await sleep(200);
ok(await page.evaluate(() => document.querySelector('[data-lk-tone="skin"]').disabled), 'an own skin colour switches its tone slider off');
ok(await fits(), 'the colours section fits 360 px');
// ---------------------------------------------------------------- fine sliders
p1 = await prev();
await page.evaluate(() => { document.querySelector('#lkg_fine').scrollIntoView(); const set = (k, v) => { const r = document.querySelector('[data-lk-fine="' + k + '"]'); r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }; set('eyeGap', 2); });
await sleep(250);
s = await page.evaluate(() => ({ v: document.querySelector('[data-lk-fv="eyeGap"]').textContent, n: document.querySelectorAll('[data-lk-fine]').length }));
ok(s.v === '+2' && s.n === 11, 'eleven sliders; the value shows +2: ' + JSON.stringify(s));
ok((await prev()) !== p1 && /широко посаженные глаза/.test(await desc()), 'the slider moves the eyes; the description says so');
await page.evaluate(() => { const set = (k, v) => { const r = document.querySelector('[data-lk-fine="' + k + '"]'); r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }; set('height', 3); set('jaw', -3); set('nose', 2); });
await sleep(300); d = await desc();
ok(/высокий рост/.test(d) && /острый подбородок/.test(d) && /длинный нос/.test(d), 'height, jaw and nose reach the description: ' + d.slice(0, 200));
await shot('3_fine', '#lkg_fine');
ok(await fits(), 'the fine section fits 360 px');
await click('[data-lk-fine0]'); await sleep(250);
ok(await page.evaluate(() => [...document.querySelectorAll('[data-lk-fine]')].every(r => r.value === '0')) && !/широко посаженные/.test(await desc()), 'reset puts every slider back to 0');
await page.evaluate(() => { const r = document.querySelector('[data-lk-fine="faceW"]'); r.value = -3; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }); await sleep(200);
// ---------------------------------------------------------------- save: on the hero, the master hears it
await click('#lkSave'); await sleep(300);
s = await page.evaluate(() => { const c = G.UI.st.pc, h = G.UI.st.history; return { col: c.look.col, fine: c.look.fine, note: (h[h.length - 1] || {}).content || '', card: !!document.querySelector('#bBg') }; });
ok(s.col && s.col.eye2 === '#e04040' && s.col.skin === '#5a6aa8' && !s.col.horns && !s.col.hair && s.fine && s.fine.faceW === -3, 'saved on the hero: ' + JSON.stringify([s.col, s.fine]));
ok(/\[ДВИЖОК\] Игрок изменил героя/.test(s.note) && /синяя кожа/.test(s.note) && /узкое лицо/.test(s.note), 'the master is told: ' + s.note.slice(0, 200));
s = await page.evaluate(() => { const st = G.UI.st; return G.PR.build(st).map(m => m.content).join('\n'); });
ok(/синяя кожа/.test(s) && /разные глаза/.test(s), 'the context carries the colours');
// the sheet portrait is the saved look
ok(await page.evaluate(() => { const i = document.querySelector('.modal .pxframe image, #sheet .pxframe image'); return !i || !!i.getAttribute('href'); }), 'the sheet still draws the portrait');
// a save written and read back keeps them
s = await page.evaluate(() => { const st = G.UI.st; const j = JSON.parse(JSON.stringify(st)); const c = G.AP.norm(j.pc.look, j.pc.gender); return [c.col.skin, c.fine.faceW]; });
ok(s[0] === '#5a6aa8' && s[1] === -3, 'a save round-trip keeps colours and sliders');
// ---------------------------------------------------------------- the wardrobe knows the own cloth colour
await page.evaluate(() => { G.UI.closeModals(); const c = G.UI.st.pc; c.look.col = Object.assign({}, c.look.col, { cloth: '#3a6a3a' }); G.UI.wardrobe(); }); await sleep(300);
s = await page.evaluate(() => ({ own: !!document.querySelector('.btn.red[data-wd-own]'), lit: document.querySelectorAll('.btn.red[data-wd-c]').length, say: document.querySelector('.modal .lkcap + p').textContent }));
ok(s.own && s.lit === 0 && /зелёного цвета/.test(s.say), 'the wardrobe shows «свой» lit and says the colour: ' + JSON.stringify(s));
await click('[data-wd-c="wine"]'); await sleep(200); await click('#wdOk'); await sleep(300);
s = await page.evaluate(() => ({ col: G.UI.st.pc.look.col, cc: G.UI.st.pc.look.clothCol }));
ok(!s.col.cloth && s.cc === 'wine' && s.col.skin === '#5a6aa8', 'a ready colour in the wardrobe replaces the own one, the rest stays: ' + JSON.stringify(s));
// ---------------------------------------------------------------- creation: the look step has the same tools
await page.evaluate(() => { G.UI.closeModals(); G.CR.start ? G.CR.start() : G.UI.newGame(); }); await sleep(500);
s = await page.evaluate(() => { const d = G.CR.d; if (!d) return { none: 1 }; Object.assign(d, { race: 'human', cls: 'fighter', bg: 'deserter', gender: 'm', name: 'Бран' }); d.step = 6; G.CR.render(); return { pick: document.querySelectorAll('[data-lk-pick]').length, fine: document.querySelectorAll('[data-lk-fine]').length, beard: /Брови и борода/.test((document.querySelector('[data-lk-pick="beard"][data-lk-at="g"]') || {}).textContent || ''), horns: !!document.querySelector('[data-lk-pick="horns"]') }; });
ok(s.pick >= 12 && s.fine === 11 && s.beard && !s.horns, 'creation step 6: pickers, sliders, «Брови и борода» for a man, no horns for a human: ' + JSON.stringify(s));
await click('[data-lk-pick="beard"][data-lk-at="g"]'); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('#lkCp')), 'the picker opens in creation (the state rides through the redraw)');
await click('[data-lk-cpv="#a3451f"]'); await sleep(250); await click('[data-lk-cpok]'); await sleep(200);
s = await page.evaluate(() => G.CR.d.look.col);
ok(s && s.beard === '#a3451f', 'creation keeps the colour on the draft: ' + JSON.stringify(s));
ok(await fits(), 'creation step 6 fits 360 px');
await shot('4_create', '#lkg_tone');
ok(errors.length === 0, 'no page errors: ' + errors.slice(0, 3).join(' | '));
await browser.close();
console.log(fail ? 'V0910 BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V0910 BROWSER OK ' + (pass + fail));
process.exit(fail ? 1 : 0);
