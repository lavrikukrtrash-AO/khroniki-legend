// v0.9.7 browser checks: the standing on screen and the finer editor. The journal's «Путь» shows «Положение» (no «никто» once the
// hero leads something) with «🏛 Власть и двор»; the court screen opens with the same card; founding an order from the screen makes
// the hero «местная предводительница» at once (top bar ♛1, a chip in the story); the editor's option buttons carry head close-ups,
// picking one changes the preview; ready-made looks are valid; 360 px; no page errors.
// Usage: node tests/v097.browser.mjs   (SHOTS=1 also writes previews/v097/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v097'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const top = () => page.evaluate(() => { const l = [...document.querySelectorAll('.modal')]; const m = l[l.length - 1]; return m ? m.textContent : ''; });
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361 && [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 361));

await page.goto(url, { waitUntil: 'load' }); await sleep(800);
await page.evaluate(() => { localStorage.clear(); G.SK.manual = false; G.UI.noDice = true;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.turn = 5; st.pc.gold = 200; st.region = 'gate'; G.UI.st = st; G.UI.game(); G.UI.closeModals(); });
// ---------------------------------------------------------------- the journal: «Положение» instead of the old «Власть»
await page.evaluate(() => G.UI.journal('power')); await sleep(300);
let s = await page.evaluate(() => { const m = document.querySelector('.modal'), c = m.querySelector('[data-stand]'); return { card: !!c, rank: c && c.dataset.stand, name: (m.querySelector('[data-standname]') || {}).textContent, btn: !!m.querySelector('#bStandCourt'), old: /<h3>Власть<\/h3>/.test(m.innerHTML), text: m.textContent }; });
ok(s.card && s.rank === '0' && s.name === 'Никто' && s.btn && !s.old, 'a nobody: the card says «Никто», with «Власть и двор»: ' + JSON.stringify([s.rank, s.name]));
ok(/Основай своё дело при дворе/.test(s.text) && /Мировоззрение/.test(s.text) && /Божественный путь/.test(s.text), 'the hint to found something; the rest of «Путь» stays');
await shot('1_path_nobody');
// ---------------------------------------------------------------- «Власть и двор»: the card and the founding form
await page.evaluate(() => document.querySelector('#bStandCourt').click()); await sleep(300);
s = await page.evaluate(() => { const m = G.UI.topModal; return { title: m.querySelector('h2').textContent, card: !!m.querySelector('[data-stand]'), form: !!m.querySelector('#rlFound') }; });
ok(s.title === 'Власть и двор' && s.card && s.form, 'the court screen: «Власть и двор», the standing card and the founding form: ' + JSON.stringify(s));
await page.evaluate(() => { document.querySelector('#rlName').value = 'Серая Роза'; document.querySelector('#rlFound').click(); }); await sleep(250);
await page.evaluate(() => { const b = [...document.querySelectorAll('.modal button')].filter(x => /^(Да|Подтвердить|ОК|Основать)/.test(x.textContent.trim())).pop(); if (b) b.click(); }); await sleep(400);
s = await page.evaluate(() => { const m = document.querySelector('.modal.courtm'), st = G.UI.st; return { realm: !!G.RL.get(st), name: (m.querySelector('[data-standname]') || {}).textContent, head: (m.querySelector('[data-standhead]') || {}).textContent, topbar: document.querySelector('#tNm').textContent, log: st.log.map(l => l.s).join(' | '), j: st.journal.map(j => j.s).join(' | ') }; });
ok(s.realm && s.name === 'Местная предводительница' && s.head === 'Глава ордена «Серая Роза»', 'founded from the screen: the card shows rank 1 at once: ' + JSON.stringify([s.name, s.head]));
ok(/♛1/.test(s.topbar), 'the top bar shows ♛1: ' + s.topbar);
ok(/положение: местная предводительница/.test(s.log) && /Положение героя: местная предводительница/.test(s.j), 'the rise is in the story and the journal');
ok(await fits(), 'the court screen fits 360 px');
await shot('2_court_founded');
await page.evaluate(() => document.querySelector('[data-rltab="posts"]').click()); await sleep(250);
s = await page.evaluate(() => { const m = document.querySelector('.modal.courtm'); return { line: (m.querySelector('[data-standline]') || {}).textContent || '', card: !!m.querySelector('[data-stand]') }; });
ok(/Местная предводительница — Глава ордена «Серая Роза»/.test(s.line) && !s.card, 'other tabs: one standing line: ' + s.line);
// the journal agrees
await page.evaluate(() => { G.UI.closeModals(); G.UI.journal('power'); }); await sleep(250);
s = await page.evaluate(() => { const m = document.querySelector('.modal'); return { rank: m.querySelector('[data-stand]').dataset.stand, holds: (m.querySelector('[data-standholds]') || {}).textContent || '', next: (m.querySelector('[data-standnext]') || {}).textContent || '' }; });
ok(s.rank === '1' && /орден «Серая Роза»/.test(s.holds) && /До ранга «хозяйка округи»/.test(s.next), 'the journal shows the same standing: ' + JSON.stringify(s));
await shot('3_path_leader');
// a bowed faction lifts the standing to 2
await page.evaluate(() => { G.FW.touch(G.UI.st, 'widows').st = 'vassal'; G.UI.closeModals(); G.UI.renderTop(); G.UI.journal('power'); }); await sleep(250);
ok(await page.evaluate(() => document.querySelector('[data-stand]').dataset.stand === '2' && /♛2/.test(document.querySelector('#tNm').textContent)), 'a bowed faction: rank 2 in the card and the top bar');
// ---------------------------------------------------------------- the editor: close-ups on the option buttons
await page.evaluate(() => { G.UI.closeModals(); G.UI.lookEditor({ fromSheet: true }); }); await sleep(900);
s = await page.evaluate(() => ({ th: document.querySelectorAll('.modal .lkth').length, done: document.querySelectorAll('.modal .lkth svg.pxhead').length, left: document.querySelectorAll('.modal .lkth[data-th]').length,
  fields: ['Плечи', 'Разрез глаз', 'Татуировка', 'Форма лица', 'Шрамы и отметины'].filter(t => [...document.querySelectorAll('.modal .lklbl')].some(x => x.textContent === t)).length, beard: !!document.querySelector('.modal [data-lk-f="beard"]') }));
ok(s.th >= 30 && s.done === s.th && s.left === 0, 'every face / eyes / mood / haircut button has its close-up: ' + JSON.stringify(s));
ok(s.fields === 5 && !s.beard, 'new fields shown; no beard row for a heroine');
await page.evaluate(() => { const el = [...document.querySelectorAll('.lklbl')].find(x => x.textContent === 'Причёска'); const sc = el.closest('.scroll'); sc.scrollTop += el.getBoundingClientRect().top - 330; }); await sleep(300);
await shot('4_editor_hair');
const before = await page.evaluate(() => document.querySelector('#lkSvg image').getAttribute('href'));
await page.evaluate(() => document.querySelector('.modal [data-lk-f="hairStyle"][data-lk-v="twin"]').click()); await sleep(500);
s = await page.evaluate(() => ({ href: document.querySelector('#lkSvg image').getAttribute('href'), on: !!document.querySelector('.modal .btn.red[data-lk-f="hairStyle"][data-lk-v="twin"]'), desc: document.querySelector('#lkDesc').textContent, feat: document.querySelector('#lkSvg svg').getAttribute('data-px') }));
ok(s.href !== before && s.on && /две косы/.test(s.desc) && /twin/.test(s.feat), 'picking «две косы» changes the preview and the description: ' + s.desc.slice(0, 120));
await page.evaluate(() => { const el = [...document.querySelectorAll('.lklbl')].find(x => x.textContent === 'Выражение лица'); const sc = el.closest('.scroll'); sc.scrollTop += el.getBoundingClientRect().top - 330; }); await sleep(500);
await shot('5_editor_mood');
await page.evaluate(() => document.querySelector('.modal [data-lk-f="mood"][data-lk-v="smile"]').click()); await sleep(400);
await page.evaluate(() => document.querySelector('.modal [data-lk-f="tattoo"][data-lk-v="cheek"]').click()); await sleep(400);
await page.evaluate(() => document.querySelector('#lkSave').click()); await sleep(400);
s = await page.evaluate(() => ({ look: G.UI.st.pc.look, hist: G.UI.st.history.slice(-1)[0].content }));
ok(s.look.hairStyle === 'twin' && s.look.mood === 'smile' && s.look.tattoo === 'cheek' && /две косы/.test(s.hist) && /лёгкая улыбка/.test(s.hist) && /татуировка полосами на скулах/.test(s.hist), 'saved; the master is told: ' + s.hist.slice(0, 160));
// a man: beards with close-ups; ready-made looks are valid
await page.evaluate(() => { const st = G.UI.st; st.pc.gender = 'm'; G.UI.closeModals(); G.UI.lookEditor({ fromSheet: true }); }); await sleep(900);
s = await page.evaluate(() => ({ beards: document.querySelectorAll('.modal [data-lk-f="beard"] .lkth svg').length, presets: G.LK.PRESETS.every(p => { const nn = G.AP.norm(p[2], 'm'); return Object.keys(p[2]).every(k => k === 'acc' || JSON.stringify(nn[k]) === JSON.stringify(p[2][k])); }) }));
ok(s.beards === 9 && s.presets, 'a man: nine beards with close-ups; ready-made looks use valid options: ' + JSON.stringify(s));
await page.evaluate(() => { const el = [...document.querySelectorAll('.lklbl')].find(x => x.textContent === 'Борода и усы'); const sc = el.closest('.scroll'); sc.scrollTop += el.getBoundingClientRect().top - 330; }); await sleep(300);
await shot('6_editor_beard');
await page.evaluate(() => document.querySelector('.modal [data-lk-preset="raider"]').click()); await sleep(500);
s = await page.evaluate(() => document.querySelector('#lkDesc').textContent);
ok(/ирокез/.test(s) && /раздвоенная борода/.test(s) && /следы когтей/.test(s), 'the «Речной головорез» look uses the new options: ' + s.slice(0, 160));
ok(await fits(), 'the editor fits 360 px');
await page.evaluate(() => { document.querySelector('#lkSvg').click(); }); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('.lkzoom svg')), 'the zoom still opens');
await shot('7_zoom');
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log(fail ? 'V097 BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V097 BROWSER OK ' + pass);
process.exit(fail ? 1 : 0);
