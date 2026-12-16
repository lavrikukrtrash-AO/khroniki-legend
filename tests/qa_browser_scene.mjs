// v0.5.4 QA: interactive intimate scene driven through the REAL page (360px) with the live OpenRouter chain. Raw text stays in logs/.
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HERO = process.argv[2] || 'f', NPC = process.argv[3] || 'ilsa';
let pageRef = null;
globalThis.window = { DQ_llm: (id, ev, d) => { if (pageRef) pageRef.evaluate((id, ev, d) => window.DQ_llm(id, ev, d), id, ev, d).catch(() => {}); } };
const shim = require('./native_shim.cjs'); shim.install(); const nat = globalThis.window.DQNative;
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); pageRef = page; await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
await page.exposeFunction('__nchat', (id, cfg, body) => nat.chat(id, cfg, body)); await page.exposeFunction('__ncancel', id => { try { nat.cancel(id); } catch (e) {} });
await page.evaluateOnNewDocument(() => { window.DQNative = { hasKey: () => true, setKey() {}, clearKey() {}, isOnline: () => true, cancel: id => window.__ncancel(id), chat: (id, c, b) => window.__nchat(id, c, b) }; });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const out = path.join(root, 'previews/qa-scene-' + HERO); fs.mkdirSync(out, { recursive: true });
const shot = n => page.screenshot({ path: out + '/' + n + '.png' });
const idle = async (ms = 120000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const b = await page.evaluate(() => !!G.UI.busy); if (!b) { await sleep(500); if (!(await page.evaluate(() => !!G.UI.busy))) return true; } await sleep(500); } return false; };
await page.goto('file://' + root + '/index.html', { waitUntil: 'load' }); await sleep(900);
const info = await page.evaluate(async (HERO, NPC) => {
  G.setJSON('dq_unc', true);
  const cls = HERO === 'f' ? 'cleric' : 'fighter'; const pc = G.E.newChar({ name: HERO === 'f' ? 'Мира' : 'Ярош', race: 'human', cls, bg: 'acolyte', gender: HERO, align: 'ng', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, G.R.CLASSES[cls].skillN) });
  const st = G.DM.newState(pc, 5); st.turn = 9; pc.gold = 90; st.region = 'lower'; G.UI.st = st; G.UI.game();
  const e = { k: 'intimate', id: NPC, name: G.W.npcs[NPC].name, age: G.W.npcs[NPC].age, paid: NPC === 'ilsa' ? 12 : 0 };
  G.UI.busy = true; G.UI.renderGame(); const r = await G.SC.start(st, e, 'Взрослые, по обоюдному согласию.'); G.UI.busy = false; G.UI.renderGame();
  return { ok: r.ok, scene: !!st.scene };
}, HERO, NPC);
console.log('start', JSON.stringify(info)); await sleep(500); await shot('01_scene_open');
const inScene = async () => page.evaluate(() => !!G.UI.st.scene);
const turns = ['Целую её шею и веду ладонью по спине, не спеша.', 'Шепчу, чего хочу, и спрашиваю, чего хочет она.', 'Отдаю ей инициативу и просто слежу за её руками.'];
const rec = []; let k = 0;
for (const t of turns) { if (!(await inScene())) break; k++; const t0 = Date.now(); await page.$eval('#inp', (e, t) => { e.value = t; e.dispatchEvent(new Event('input')); }, t); await page.$eval('#bSend', e => e.click()); const ok = await idle(); const s = await page.evaluate(() => { const l = G.UI.st.log.filter(x => x.t === 'dm').slice(-1)[0]; return { words: l ? l.s.split(/\s+/).length : 0, scene: !!G.UI.st.scene, regenDisabled: !!(document.getElementById('bRegen') && document.getElementById('bRegen').disabled), bar: !!document.getElementById('bEndSc'), overflow: document.documentElement.scrollWidth > innerWidth }; }); rec.push(Object.assign({ turn: k, secs: Math.round((Date.now() - t0) / 1000), idle: ok }, s)); if (k === 2) await shot('02_scene_turn2'); }
console.log(JSON.stringify(rec));
// finish with the button
const hasBtn = await page.$('#bEndSc'); let ended = null;
if (hasBtn) { await page.$eval('#bEndSc', e => e.click()); await idle(); await sleep(600); ended = await page.evaluate(() => ({ scene: !!G.UI.st.scene, lastIntimate: G.UI.st.lastIntimate, chips: G.UI.st.log.slice(-3).map(l => (l.chips || []).join('·')).join(' | '), inpEnabled: !!document.getElementById('inp') && !document.getElementById('inp').disabled })); await shot('03_scene_ended'); }
console.log('ended', JSON.stringify(ended), 'hasBtn', !!hasBtn, 'jsErrors', JSON.stringify(errs));
const body = await page.evaluate(() => G.UI.st.log.filter(l => l.scene).map(l => l.s).join('\n\n---\n\n')); fs.writeFileSync(path.join(root, 'logs/qa-browser-scene-' + HERO + '-' + NPC + '.txt'), body);
await browser.close(); process.exit(0);
