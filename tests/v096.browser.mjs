// v0.9.6 browser checks: the other «Хроники» lines on screen. «Песня девятого горизонта» played with a master who never tags a stage:
// the Соляная дева fight opens with her (not a ghoul) and moves the line, «Сдать квест» is counted by the story, the line's card shows
// the outcome; a plain quest closed by its title moves to «Завершённые»; a refused boss starts no «bandit» fight; 360 px; no page errors.
// Usage: node tests/v096.browser.mjs   (SHOTS=1 also writes previews/v096/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v096'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const idle = async () => { for (let i = 0; i < 60; i++) { await sleep(150); if (await page.evaluate(() => !G.UI.busy && !G.UI.combatBusy)) break; } await sleep(250); };
const send = async (t) => { await page.evaluate((t) => { document.querySelector('#inp').value = t; document.querySelector('#bSend').click(); }, t); await idle(); };
const story = () => page.evaluate(() => [...document.querySelectorAll('.p-dm,.p-pl,.p-sys,.chip')].map(e => e.textContent).join(' | '));
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361 && [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 361));
const stage = () => page.evaluate(() => { const q = G.UI.st.quests.ql_salt; return q ? q.state + ':' + ((q.stage || 0) + 1) : '—'; });

await page.goto(url, { waitUntil: 'load' }); await sleep(800);
await page.evaluate(() => { localStorage.clear();
  G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7, { scenario: 'solvych' }); st.turn = 5; st.pc.hpMax = st.pc.hp = 900; st.pc.ac = 30;
  G.UI.st = st; G.UI.game(); G.UI.closeModals();
  G.LLM.mock = () => 'Ядвига, пряча глаза, продаёт тебе пропуск в девятый горизонт. Ты спускаешься по белым коридорам, где капает рапа.'; });
ok(await stage() === 'active:1', 'the line starts at stage 1');
await send('Покупаю у Ядвиги пропуск');
// ---------------------------------------------------------------- the Соляная дева: her, not a ghoul
await page.evaluate(() => { let k = 0; G.LLM.mock = () => k++ ? 'Дева рассыпается солью, и смена открывает глаза.' : 'В древнем зале поёт пропавшая смена. Из соляной стены выходит Соляная дева.\n[COMBAT enemies=salt_maiden]'; });
await page.evaluate(() => { document.querySelector('#inp').value = 'Иду на пение'; document.querySelector('#bSend').click(); });
let seen = '';
for (let i = 0; i < 60; i++) { await sleep(150); seen = await page.evaluate(() => G.UI.st.combat ? G.UI.st.combat.enemies.map(e => e.name).join(',') : ''); if (seen) break; }
ok(/Соляная дева/.test(seen) && !/упыр|гул/i.test(seen), 'the fight is with the Соляная дева: ' + seen);
ok(await stage() === 'active:3', 'the fight put the line at her stage: ' + await stage());
await shot('1_fight');
await page.evaluate(() => { const cb = G.UI.st.combat; if (cb) { cb.enemies.forEach(e => G.C.hitEnemy(G.UI.st, e, 9999, 'рубящий')); G.C.checkEnd(G.UI.st); G.UI.renderCombat && G.UI.renderCombat(); } });
for (let i = 0; i < 40; i++) { await sleep(200); if (await page.evaluate(() => !G.UI.st.combat)) break; const b = await page.$('#cbDone, [data-act="done"], .cbover button'); if (b) await b.click().catch(() => {}); }
await idle();
ok(await page.evaluate(() => !G.UI.st.combat), 'the fight is over');
ok(await stage() === 'active:4' && await page.evaluate(() => !!G.UI.st.flags.ql_salt_beat), 'beaten: stage 4: ' + await stage());
// ---------------------------------------------------------------- the story ends without a stage tag; «Сдать квест» counts it
await page.evaluate(() => { G.LLM.mock = () => 'Ты выводишь смену из девятого горизонта. Богумил обнимает брата: смена спасена, Радим жив.'; });
await send('Вывожу смену наверх');
await page.evaluate(() => { G.LLM.mock = () => 'Богумил отсчитывает монеты и вешает тебе на шею соляной оберег. — Брата вернула. Должник я твой.'; G.UI.journal('quests'); }); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('[data-turnin="ql_salt"]')), 'the line has «Сдать квест»');
await page.evaluate(() => document.querySelector('[data-turnin="ql_salt"]').click()); await sleep(250);
let t = await top(); ok(/Сдать квест «Песня девятого горизонта»/.test(t), 'the confirmation');
await page.evaluate(() => document.querySelector('#bYes').click());
for (let i = 0; i < 40; i++) { await sleep(150); if (await page.evaluate(() => !G.UI.busy && !G.UI.st.turnIn)) break; } await sleep(300);
let s = await story();
ok(/📜 Квест «Песня девятого горизонта» сдан — засчитан ✔/.test(s), 'counted ✔: ' + s.slice(-240));
ok(await page.evaluate(() => G.UI.st.quests.ql_salt.state === 'done' && G.UI.st.pc.inv.some(i => /Соляной оберег/.test(i.name))), 'done, the reward is paid');
await page.evaluate(() => G.UI.journal('story')); await sleep(300);
t = await top(); ok(/✔\s*Песня девятого горизонта/.test(t), 'the «Хроники» card: ✔ with the outcome');
ok(await fits(), '360 px');
await shot('2_line_done');
await page.evaluate(() => G.UI.closeModals());
// ---------------------------------------------------------------- a plain quest closed by its title
await page.evaluate(() => { G.LLM.mock = () => 'Вдова Марфа плачет: рыжий кот пропал третьего дня.\n[QUEST add=cat title="Найти кота вдовы" desc="Вдова Марфа просит найти рыжего кота" giver="Марфа"]'; });
await send('Спрашиваю вдову, что случилось');
await page.evaluate(() => { G.LLM.mock = () => 'Кот сидит на крыше мельницы. Ты приносишь его Марфе.\n[QUEST done="Найти кота вдовы" note="кот вернулся к Марфе"]'; });
await send('Лезу на крышу мельницы за котом');
ok(await page.evaluate(() => G.UI.st.quests.cat.state === 'done'), 'closed by its title');
await page.evaluate(() => G.UI.journal('quests')); await sleep(300);
t = await top(); ok(/Завершённые/.test(t) && /Найти кота вдовы/.test(t), 'in «Завершённые»');
await page.evaluate(() => G.UI.closeModals());
// ---------------------------------------------------------------- a refused boss: no fight with a «bandit»
await page.evaluate(() => { G.LLM.mock = () => 'Из тени выходит архидьякон Сильвестр.\n[COMBAT enemies=boss_silvestr]'; });
await send('Оглядываюсь');
ok(await page.evaluate(() => !G.UI.st.combat && !(G.UI.st.lastCombat && /Бандит/.test(G.UI.st.lastCombat.summary || ''))), 'no fight started');
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log(fail ? 'v0.9.6 browser: ' + fail + ' FAILED, ' + pass + ' passed' : 'v0.9.6 browser: all ' + pass + ' checks passed');
process.exit(fail ? 1 : 0);
