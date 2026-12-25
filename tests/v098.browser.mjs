// v0.9.8 browser checks: the 18+ wording follows the «Без цензуры 18+» toggle.
// - Credits: with the toggle on, intimate scenes are «written in full»; with it off, they cut to black.
// - Settings: the toggle's note promises full scenes with no fade, and the hard limits.
// - The AI setup card: without an OpenRouter key the main master writes the scenes.
// - No page errors.
// Usage: node tests/v098.browser.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await sleep(700);
const credits = async () => page.evaluate(() => { G.UI.closeModals(); G.UI.credits(); const m = document.querySelector('.modal'); return m ? m.textContent : ''; });
await page.evaluate(() => { localStorage.clear(); G.setJSON('dq_unc', true); });
let t = await credits();
ok(/v(0\.9\.(8|9|\d\d)|[1-9]\.\d+\.\d+)/.test(t) && /интимные сцены пишутся полностью и откровенно, с анатомическими подробностями/.test(t) && !/обрываются затемнением/.test(t), 'credits, toggle on: full scenes: ' + (t.match(/18\+[^.]*\./) || [''])[0].slice(0, 200));
ok(/Принуждения, несовершеннолетних и беспомощных персонажей/.test(t), 'credits keep the hard limits');
await page.evaluate(() => G.setJSON('dq_unc', false)); t = await credits();
ok(/интимные сцены обрываются затемнением \(настройка «Без цензуры 18\+» выключена\)/.test(t), 'credits, toggle off: the fade, and why');
await page.evaluate(() => { G.setJSON('dq_unc', true); G.UI.closeModals(); G.UI.settings(); }); await sleep(200);
t = await page.evaluate(() => document.querySelector('.modal').textContent);
ok(/Без цензуры 18\+: включено/.test(t) && /пишутся полностью и откровенно, с анатомическими подробностями и без затемнения/.test(t) && /несовершеннолетние, принуждение, беспомощные/.test(t), 'settings: the toggle note');
await page.evaluate(() => { G.UI.closeModals(); G.UI.aiSetup(); }); await sleep(200);
t = await page.evaluate(() => (document.querySelector('#orCard') || {}).textContent || '');
ok(/без ключа их пишет основной мастер/.test(t), 'AI setup: without a key the main master writes the scenes');
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log(fail ? 'V098 BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V098 BROWSER OK ' + pass);
process.exit(fail ? 1 : 0);
