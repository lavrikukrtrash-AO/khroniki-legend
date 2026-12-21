// v0.9.4 browser checks: «Сюжет» shows the focus, the tempo, the threads and the quests, but no «Книга хроники», no chapter, no
// «Глава N пишется сейчас…», no «🧠 Память мастера» line and no text="…"; no «хроники закрыта» line in any journal tab; an old save
// with such lines and a text="…" chapter opens clean; the memory setting is still in the settings; 360 px; no page errors.
// Usage: node tests/v094.browser.mjs   (SHOTS=1 also writes previews/v094/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v094'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const TXT = 'Жрица Ирис вернулась из Скита Молчальников, где нашла своего учителя Ермия и узнала правду о нулевом пациенте.';
const BAD = /Книга хроники|пишется сейчас|Память мастера|хроники закрыта|text="|Истина Скита|учителя Ермия/;
const allTabs = () => page.evaluate(async () => { const out = {}; const ids = [...document.querySelectorAll('.modal .tabs button')].map(b => b.dataset.tab);
  for (const t of ids) { G.UI.journal(t); await new Promise(r => setTimeout(r, 120)); const m = [...document.querySelectorAll('.modal')].pop(); out[t] = m ? m.textContent : ''; } return out; });

await page.goto(url, { waitUntil: 'load' }); await sleep(700);
await page.evaluate((TXT) => { localStorage.clear();
  G.SK.manual = false; G.UI.noDice = true;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'cleric', bg: 'acolyte', gender: 'f', base: G.E.suggestArray('cleric', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.cleric.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.turn = 40; st.day = 15; G.UI.st = st; G.UI.game(); G.UI.closeModals();
  G.SG.add(st, { s: 'Лазарь Мороз ждёт вестей из Скита', kind: 'promise', who: 'Лазарь Мороз' });
  G.MEM.addChapter(st, 'Библиотека Скита', 'Ирис читала всю ночь при свече.', 'master');
  G.MEM.addChapter(st, 'Истина Скита и исцеление', 'text="' + TXT + '"', 'master');
}, TXT);
// ---------------------------------------------------------------- «Сюжет»
await page.evaluate(() => document.querySelector('#bJour').click()); await sleep(400);
let body = await page.evaluate(() => (document.querySelector('[data-sgbody]') || {}).textContent || '');
ok(/Сейчас главное/.test(body) && /Темп истории/.test(body) && /Нити/.test(body) && /Лазарь Мороз ждёт вестей/.test(body), '«Сюжет» keeps the focus, the tempo and the threads');
ok(!BAD.test(body), 'no book, no chapters, no memory line: ' + (body.match(BAD) || [''])[0]);
ok(await page.evaluate(() => G.UI.st.mem.ch.length === 2 && G.UI.st.mem.ch[1].s.indexOf('text=') < 0), 'the chapters are kept for the master, clean');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= 361 && [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 361)), '360 px');
await shot('1_saga');
let tabs = await allTabs();
ok(Object.keys(tabs).length >= 3 && Object.keys(tabs).every(k => !BAD.test(tabs[k])), 'no tab of the journal shows them: ' + Object.keys(tabs).filter(k => BAD.test(tabs[k])).join(','));
// ---------------------------------------------------------------- an old save
await page.evaluate((TXT) => { G.UI.closeModals(); const st = G.UI.st;
  st.mem = { arch: [], chT: 30, ch: [{ n: 17, title: 'Библиотека Скита', s: 'Ирис читала всю ночь.', d0: 11, d1: 11 }, { n: 18, title: 'Истина Скита и исцеление', s: 'text="' + TXT + '"', d0: 11, d1: 15 }] };
  st.journal.push({ t: 'ms', s: 'Глава 17 хроники закрыта: «Библиотека Скита»' }, { t: 'ms', s: 'Пришла в Скит Молчальников.' }, { t: 'ms', s: 'Глава 18 хроники закрыта: «Истина Скита и исцеление»' });
  G.DM.save(st, 'auto'); }, TXT);
await page.reload({ waitUntil: 'load' }); await sleep(700);
await page.evaluate(() => document.querySelector('#bCont').click()); await sleep(600);
ok(await page.evaluate(() => G.UI.st.mem.ch[1].s.indexOf('text=') < 0 && !G.UI.st.journal.some(j => /хроники закрыта/.test(j.s)) && G.UI.st.journal.some(j => j.s === 'Пришла в Скит Молчальников.')), 'an old save opens clean');
await page.evaluate(() => document.querySelector('#bJour').click()); await sleep(400);
tabs = await allTabs();
ok(Object.keys(tabs).every(k => !BAD.test(tabs[k])) && Object.keys(tabs).some(k => /Пришла в Скит Молчальников/.test(tabs[k])), 'its journal: the story lines stay, the chapter lines are gone');
// ---------------------------------------------------------------- the memory setting is still there
await page.evaluate(() => { G.UI.closeModals(); G.UI.settings(); }); await sleep(350);
ok(await page.evaluate(() => document.querySelectorAll('#memset [data-mem]').length === 3), 'the «Память мастера» setting is still in the settings');
await shot('2_settings');
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log(fail ? 'v0.9.4 browser: ' + fail + ' FAILED, ' + pass + ' passed' : 'v0.9.4 browser: all ' + pass + ' checks passed');
process.exit(fail ? 1 : 0);
