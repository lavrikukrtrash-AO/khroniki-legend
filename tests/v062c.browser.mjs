// v0.6.2c browser checks: the new title «Хроники Легенд» on a 360 px phone, «Хроники» quest lines in the journal (stages, badge,
// rumours of work), the full quest flow through the mock master in the real UI.
// Usage: node tests/v062c.browser.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
await page.goto(url, { waitUntil: 'load' }); await sleep(900);

// 1. title
const t = await page.evaluate(() => { const h = document.querySelector('h1'), r = h.getBoundingClientRect(); return { doc: document.title, h1: h.textContent, w: r.width, right: r.right, sw: document.documentElement.scrollWidth, lines: Math.round(r.height / parseFloat(getComputedStyle(h).lineHeight || '40')) }; });
ok(t.doc === 'Хроники Легенд', 'document title: ' + t.doc);
ok(t.h1 === 'Хроники Легенд', 'title screen: ' + t.h1);
ok(t.right <= 360 && t.sw <= 360, 'title fits 360 px: right ' + t.right + ', scrollWidth ' + t.sw);
await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Титры/.test(x.textContent)); b && b.click(); });
await sleep(200);
const cred = await page.evaluate(() => { const m = document.querySelector('.modal'); return m ? m.textContent : ''; });
ok(/Хроники Легенд — v\d+\.\d+\.\d/.test(cred) && !/Мор и Ладан/.test(cred), 'credits renamed');
await page.screenshot({ path: root + '/logs/v062c_title.png' });

// 2. a game in Solvych: rumours of work, then the master opens the line and moves it on (mock master replies set per turn)
await page.evaluate(() => {
  G.UI.closeModals();
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: 'deserter', gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, G.R.CLASSES.fighter.skillN) });
  const st = G.DM.newState(pc, 3); st.region = 'solvych'; st.place = ''; st.visited.solvych = 1; st.visited.krivoborye = 1; G.UI.st = st; G.UI.game();
});
await sleep(400);
await page.evaluate(() => G.UI.journal('quests')); await sleep(250);
let j = await page.evaluate(() => { const m = document.querySelector('.modal'); return m ? m.innerText : ''; });
ok(/Слухи о работе/.test(j) && /Песня девятого горизонта/.test(j) && /Тот, что уносит собак/.test(j) && !/Дань Водяному/.test(j), 'journal: rumours of work for visited places only');
await page.evaluate(() => G.UI.closeModals());
const send = async (text, reply) => {
  await page.evaluate((r) => { G.LLM.mock = () => r; }, reply);
  await page.evaluate((x) => { const i = document.querySelector('#inp'); i.value = x; i.dispatchEvent(new Event('input')); }, text);
  await page.evaluate(() => document.querySelector('#bSend').click());
  await page.waitForFunction(() => G.UI.stream === null && !G.UI.busy, { timeout: 15000 }).catch(() => {});
  await sleep(300);
};
await send('Спрашиваю кузнеца о пропавшей смене', 'Богумил откладывает молот и долго смотрит на тебя.\n— Брат мой там, Радим. Гильдия говорит — обвал. А по ночам оттуда поют.\n[QUEST add=ql_salt title="Песня девятого горизонта"]');
let s = await page.evaluate(() => ({ q: G.UI.st.quests.ql_salt, story: document.querySelector('#story').innerText }));
ok(s.q && s.q.line === 'ql_salt' && s.q.stage === 0, 'UI turn: line opened');
ok(/задание: Песня девятого горизонта/.test(s.story), 'story shows the quest chip');
await send('Иду к Ядвиге за пропуском', 'Ядвига бледнеет и протягивает тебе пропуск.\n[QUEST step=ql_salt note="Ядвига дала пропуск и проговорилась, что заколотила горизонт сама"]');
s = await page.evaluate(() => ({ q: G.UI.st.quests.ql_salt, story: document.querySelector('#story').innerText }));
ok(s.q.stage === 1 && /этап 2 из 4/.test(s.story), 'UI turn: stage 2, chip shown');
await page.evaluate(() => G.UI.journal('quests')); await sleep(250);
j = await page.evaluate(() => { const m = document.querySelector('.modal'); return { text: m.innerText, sw: m.scrollWidth, cw: m.clientWidth }; });
ok(/✠ Хроники/.test(j.text) && /✔ Попасть в девятый горизонт\./.test(j.text) && /➤ Найти пропавшую смену\./.test(j.text) && /ещё 2 этапа/.test(j.text), 'journal card: badge, done stage, current stage, hidden rest');
ok(!/Встретить Соляную деву/.test(j.text), 'future stages are not spoiled');
ok(/Ядвига дала пропуск/.test(j.text), 'master note in the card');
ok(j.sw <= j.cw + 1, 'journal fits 360 px');
await page.screenshot({ path: root + '/logs/v062c_journal.png' });
await page.evaluate(() => G.UI.closeModals());
const gold0 = await page.evaluate(() => G.UI.st.pc.gold);
await send('Говорю Деве, что гильдия вернёт её соль', 'Дева склоняет голову, и пение стихает. Смена открывает глаза.\n[QUEST done=ql_salt end=free note="Дева отпустила смену"]');
s = await page.evaluate(() => ({ q: G.UI.st.quests.ql_salt, gold: G.UI.st.pc.gold, inv: G.UI.st.pc.inv.map(i => i.name), story: document.querySelector('#story').innerText }));
ok(s.q.state === 'done' && s.q.end === 'free' && s.gold === gold0 + 150 && s.inv.includes('Соляной оберег'), 'UI turn: finale pays the reward');
ok(/итог «Песня девятого горизонта»: Смена спасена/.test(s.story), 'story shows the outcome chip');
await page.evaluate(() => G.UI.journal('quests')); await sleep(250);
j = await page.evaluate(() => { const m = document.querySelector('.modal'); m.querySelectorAll('details').forEach(d => { d.open = true; }); return m.innerText; });
ok(/Завершённые/.test(j) && /Итог: Смена спасена — Дева отпустила смену/.test(j) && /✔ Встретить Соляную деву/.test(j), 'finished line in the journal: outcome and all stages');
await page.evaluate(() => G.UI.closeModals());

ok(errors.length === 0, 'no JS errors: ' + errors.slice(0, 3).join(' | '));
console.log(fail ? 'V062C BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V062C BROWSER OK ' + pass);
await browser.close();
process.exit(fail ? 1 : 0);
