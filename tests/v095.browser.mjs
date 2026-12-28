// v0.9.5 browser checks: «Пепельный мор» follows the story on screen. An old save stuck at «этап 1» inside the city opens at stage 2
// with the milestone in the journal; the master's turns move the line (entering the city, [QUEST step], a later milestone) and the
// story shows «ВЕХА: …»; «Сдать квест» on the plague is counted once the story got far; 360 px; no page errors.
// Usage: node tests/v095.browser.mjs   (SHOTS=1 also writes previews/v095/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v095'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const send = async (t) => { await page.evaluate((t) => { document.querySelector('#inp').value = t; document.querySelector('#bSend').click(); }, t); for (let i = 0; i < 40; i++) { await sleep(150); if (await page.evaluate(() => !G.UI.busy)) break; } await sleep(200); };
const story = () => page.evaluate(() => [...document.querySelectorAll('.p-dm,.p-pl,.p-sys,.chip')].map(e => e.textContent).join(' | '));
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361 && [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 361));
const stage = () => page.evaluate(() => { const st = G.UI.st, k = G.QL.plagueKey(st); return k ? st.quests[k].state + ':' + ((st.quests[k].stage || 0) + 1) : '—'; });

await page.goto(url, { waitUntil: 'load' }); await sleep(800);
// ---------------------------------------------------------------- an old save stuck at «этап 1» inside the city
await page.evaluate(() => { localStorage.clear();
  G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'cleric', bg: 'acolyte', gender: 'f', base: G.E.suggestArray('cleric', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.cleric.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.turn = 30; st.day = 6; st.region = 'lower'; st.visited.lower = 1; st.place = 'Чумной двор';
  G.UI.st = st; G.DM.save(st, 'auto'); });
await page.reload({ waitUntil: 'load' }); await sleep(800);
await page.evaluate(() => { G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0; document.querySelector('#bCont').click(); }); await sleep(700);
ok(await stage() === 'active:2', 'the old save opens at stage 2: ' + await stage());
await page.evaluate(() => G.UI.journal('quests')); await sleep(300);
let t = await top();
ok(/Могильная хворь/.test(t) && /Нулевой больной/.test(t), 'the quests tab: the plague at «Нулевой больной»: ' + (t.match(/Могильная хворь.{0,160}/) || [''])[0]);
ok(await page.evaluate(() => G.UI.st.journal.some(j => j.s === 'Веха: Войти в Вельград')), 'the milestone is in the journal');
ok(await fits(), '360 px');
await shot('1_healed');
await page.evaluate(() => G.UI.closeModals());
// ---------------------------------------------------------------- the master's turns move the line
await page.evaluate(() => { G.LLM.mock = () => 'Лазарь показывает тела на Чумном дворе: серая сыпь пришла из Ольховки и от монастыря Святой Ирмы.\n[QUEST step=ql_plague note="Лазарь показал тела"]'; });
await send('Расспрашиваю Лазаря о телах');
ok(await stage() === 'active:3', '[QUEST step] moved the line: ' + await stage());
let s = await story(); ok(/ВЕХА: Нулевой больной/.test(s), 'the story shows the milestone (a chip): ' + s.slice(-300));
await page.evaluate(() => { const st = G.UI.st; st.flags.thread_olkhovka = 'да'; st.visited.monastery = 1;
  G.LLM.mock = () => 'Всё складывается: Сильвестр вынес из кургана Чашу Первого Мора и причащает из неё город.\n[SCENE region=upper]\n[MILESTONE m4_truth]'; });
await send('Складываю всё, что узнала');
ok(await stage() === 'active:5', 'a later milestone passed the skipped one: ' + await stage());
s = await story(); ok(/ВЕХА: Три нити/.test(s) && /ВЕХА: Правда о Чаше/.test(s), 'both milestones in the story');
ok(!/не текущая/.test(await page.evaluate(() => G.UI.st.engineNote || '')), 'no «не текущая» refusals');
await shot('2_story');
// ---------------------------------------------------------------- «Сдать квест» on the plague is counted
await page.evaluate(() => { G.LLM.mock = () => 'Лазарь долго молчит, потом кивает. — Ты сделала больше, чем весь собор. Город это запомнит.'; G.UI.journal('quests'); }); await sleep(300);
const k = await page.evaluate(() => G.QL.plagueKey(G.UI.st));
ok(await page.evaluate((k) => !!document.querySelector('[data-quest="' + k + '"] [data-turnin]') || !!document.querySelector('[data-turnin="' + k + '"]'), k), 'the plague has «Сдать квест»');
await page.evaluate((k) => document.querySelector('[data-turnin="' + k + '"]').click(), k); await sleep(250);
t = await top(); ok(/Сдать квест «Могильная хворь»/.test(t), 'the confirmation: ' + t.slice(0, 100));
await page.evaluate(() => document.querySelector('#bYes').click());
for (let i = 0; i < 40; i++) { await sleep(150); if (await page.evaluate(() => !G.UI.busy && !G.UI.st.turnIn)) break; } await sleep(300);
s = await story();
ok(/📜 Квест «Могильная хворь» сдан — засчитан ✔/.test(s), 'counted ✔: ' + s.slice(-220));
ok(await stage() === 'done:6' || /^done:/.test(await stage()), 'the line is done: ' + await stage());
ok(await page.evaluate(() => !G.UI.st.flags.city_fallen && !G.UI.st.ended), 'no fall, the game goes on');
await shot('3_turnin');
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log(fail ? 'v0.9.5 browser: ' + fail + ' FAILED, ' + pass + ' passed' : 'v0.9.5 browser: all ' + pass + ' checks passed');
process.exit(fail ? 1 : 0);
