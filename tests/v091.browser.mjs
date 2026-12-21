// v0.9.1 browser checks: the person the hero talks to is shown as that person. Грета met at the gate, then spoken to in
// Ольховка: the story keeps «Грета», the «собеседник» bar over the input shows Грета, «Журнал → Знакомые» has Грета and no
// made-up namesake; an old save with a bogus «Божена» is healed on load (story, «Знакомые»); 360 px, no page errors.
// Usage: node tests/v091.browser.mjs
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
const bar = () => page.evaluate(() => (document.querySelector('#talkbar') || {}).textContent || '');
const people = async () => { await page.evaluate(() => { G.UI.closeModals(); G.UI.journal('npc'); }); await sleep(300); const t = await page.evaluate(() => { const l = [...document.querySelectorAll('.modal')]; return l.length ? l[l.length - 1].textContent : ''; }); await page.evaluate(() => G.UI.closeModals()); return t; };

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); G.UI.st = st; G.UI.game(); G.UI.closeModals();
  G.LLM.mock = () => 'Грета Вдовья сплёвывает в грязь и щурится.\n— Десять золотых, мясо, — бросает Грета. — И не торгуйся.\n[NOTES торг]';
});
await send('Подхожу к Грете');
ok(/бросает Грета/.test(await lastDm()), 'at the gate: Грета: ' + (await lastDm()).slice(0, 80));
ok(/Грета/.test(await bar()), 'the «собеседник» bar shows Грета: ' + await bar());
// in Ольховка
await page.evaluate(() => { G.UI.st.region = 'olkhovka'; G.UI.renderGame(); });
await send('Спрашиваю Грету, что она тут делает');
let t = await lastDm();
ok(/^Грета Вдовья/.test(t) && /бросает Грета/.test(t) && !/Божен/.test(t), 'in Ольховка the story keeps Грета: ' + t.slice(0, 90));
ok(/Грета/.test(await bar()), 'and the «собеседник» bar shows Грета there too: ' + await bar());
await page.evaluate(() => { G.LLM.mock = () => '— Пошли, — бросает Грета и шагает к мельнице.\n[NOTES x]'; });
await send('Говорю ей: пошли');
ok(/бросает Грета/.test(await lastDm()) && /Грета/.test(await bar()), 'the next turn too');
t = await people();
ok(/Грета/.test(t) && !/Божен/.test(t), '«Знакомые»: Грета, no made-up namesake: ' + t.slice(0, 160));
ok(await page.evaluate(() => document.documentElement.scrollWidth <= 361), 'fits 360 px');

// an old save with the bogus rename, loaded
await page.evaluate(() => {
  const st = JSON.parse(JSON.stringify(G.UI.st)), bogus = 'Божена Вдовья сплёвывает в грязь.\n— Десять золотых, — бросает Божена.';
  st.history.push({ role: 'user', content: 'Игрок: Спрашиваю Грету', tn: st.turn, d: 1, r: 'Ольховка' }, { role: 'assistant', content: bogus });
  st.log.push({ t: 'pl', s: 'Спрашиваю Грету' }, { t: 'dm', s: bogus, chips: [], turnTalk: st.turn }, { t: 'npc', alias: 'божена', name: 'Божена', role: '' });
  st.npcMet['божена'] = st.turn; st.npcMeta = st.npcMeta || {}; st.npcMeta['божена'] = { name: 'Божена', role: '' };
  st.folk.ren.push({ t: st.turn, node: 'olkhovka', from: 'Грета', to: 'Божена', full: 'Божена' }); delete st.folk.heal;
  G.UI.st = G.DM.migrate(JSON.parse(JSON.stringify(st))); G.UI.game(); G.UI.closeModals();
});
await sleep(300);
t = await page.evaluate(() => [...document.querySelectorAll('.p-dm')].map(e => e.textContent).join(' | '));
ok(!/Божен/.test(t) && /бросает Грета/.test(t), 'an old save: the story gets Грета back');
t = await people();
ok(/Грета/.test(t) && !/Божен/.test(t), 'an old save: «Знакомые» without the made-up namesake');
ok(!errors.length, 'no page errors: ' + errors.join(' / '));
console.log('V091 browser: ' + pass + ' passed, ' + fail + ' failed');
await browser.close();
process.exit(fail ? 1 : 0);
