// v0.9.11 browser checks: namesakes are different people. In Аурель the master names the king's chamberlain «Владислав Ворон»:
// the story keeps his name, the meeting card and «Журнал → Знакомые» show the chamberlain and not Князь Ворон, the next turn's bare
// «Ворон» is still him; Грета Соколова at the gate is not Грета Вдовья; an old save where the two were merged is taken apart on load;
// 360 px, no page errors. Screenshot: logs/v0911_people.png.
// Usage: node tests/v0911.browser.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const send = async (t) => { await page.evaluate((t) => { document.querySelector('#inp').value = t; document.querySelector('#bSend').click(); }, t); await sleep(900); };
const lastDm = () => page.evaluate(() => { const l = [...document.querySelectorAll('.p-dm')]; return l.length ? l[l.length - 1].textContent : ''; });
const people = async (shot) => { await page.evaluate(() => { G.UI.closeModals(); G.UI.journal('npc'); }); await sleep(350); const t = await page.evaluate(() => { const l = [...document.querySelectorAll('.modal')]; return l.length ? l[l.length - 1].textContent : ''; }); if (shot) await page.screenshot({ path: root + '/logs/' + shot }); await page.evaluate(() => G.UI.closeModals()); return t; };
const newGame = (region, reply) => page.evaluate((region, reply) => {
  G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'rogue', bg: 'convict', gender: 'f', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.region = region; G.UI.st = st; G.UI.game(); G.UI.closeModals();
  G.LLM.mock = () => reply;
}, region, reply);

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await newGame('capital', 'Камергер Владислав Ворон встречает тебя у боковой двери.\n— Король ждёт, — говорит Владислав Ворон. — Идём.\n[NPC name="Владислав Ворон" g=m age=52 role="камергер короля"]');
await send('Иду к камергеру');
let t = await lastDm();
ok(/Владислав Ворон встречает/.test(t) && /говорит Владислав Ворон/.test(t), 'the story keeps the chamberlain\'s name: ' + t.slice(0, 90));
let cards = await page.evaluate(() => [...document.querySelectorAll('.p-npc, .npc-card, .npccard, [data-npc-al]')].map(e => e.textContent).join(' | '));
ok(!/Князь/.test(cards), 'no meeting card for the prince: ' + cards.slice(0, 120));
await page.evaluate(() => { G.LLM.mock = () => 'Вы идёте по галерее.\n— Король не любит ждать, — бросает Ворон и толкает дверь.'; });
await send('Иду за ним');
ok(/бросает Ворон/.test(await lastDm()), 'the next turn: «Ворон» stays');
t = await people('v0911_people.png');
ok(/Владислав Ворон/.test(t) && /камергер/.test(t), '«Знакомые»: the chamberlain with his post: ' + t.slice(0, 160));
ok(!/Князь Ворон|курганн/.test(t), '«Знакомые»: no Князь Ворон: ' + t.slice(0, 160));
ok(await page.evaluate(() => !Object.prototype.hasOwnProperty.call(G.UI.st.npcMet || {}, 'ворон')), 'the prince is not marked met');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= 361), 'fits 360 px');

// Грета Соколова at the gate of Грета Вдовья
await newGame('gate', 'Грета Соколова, молодая стражница, кивает тебе.\n— Проходи, — говорит Соколова.\n[NPC name="Грета Соколова" g=f age=24 role="стражница"]');
await send('Подхожу к воротам');
t = await people();
ok(/Грета Соколова/.test(t) && !/Вдовья/.test(t), '«Знакомые»: Грета Соколова, not Грета Вдовья: ' + t.slice(0, 160));

// an old save with the merge
await page.evaluate(() => {
  const st = JSON.parse(JSON.stringify(G.UI.st)); st.region = 'capital';
  const tx = 'Камергер Владислав Ворон встречает тебя у боковой двери.';
  st.log.push({ t: 'pl', s: 'Иду к камергеру' }, { t: 'dm', s: tx, chips: [] }, { t: 'npc', alias: 'ворон', name: 'Князь Ворон', role: 'древний курганный князь' });
  st.npcMet['ворон'] = st.turn; st.npcMeta = st.npcMeta || {}; st.npcMeta['ворон'] = { name: 'Владислав Ворон', role: 'камергер короля' };
  G.UI.st = G.DM.migrate(JSON.parse(JSON.stringify(st))); G.UI.game(); G.UI.closeModals();
});
await sleep(300);
t = await people();
ok(/Владислав Ворон/.test(t) && !/Князь Ворон/.test(t), 'an old save: «Знакомые» with the chamberlain, without the prince: ' + t.slice(0, 160));
t = await page.evaluate(() => document.querySelector('#log, #story, .log') ? (document.querySelector('#log, #story, .log').textContent || '') : document.body.textContent);
ok(!/Князь Ворон/.test(t), 'an old save: the meeting card in the story is the chamberlain\'s');
ok(!errors.length, 'no page errors: ' + errors.join(' / '));
console.log('V0911 browser: ' + pass + ' passed, ' + fail + ' failed');
await browser.close();
process.exit(fail ? 1 : 0);
