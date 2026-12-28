// v0.9.14 browser checks: the kingdom and the restyle.
//  - The codex has «♛ Королевство»: the realm, the court, the history, the law, the faith, the neighbours, eight lands («ты здесь»);
//    a land's article (lord, crown, law, holdings, rumours; never its secret); a place links to its land.
//  - The map draws the eight lands with their shields; a tap on a land's name opens its article; the place sheet has «Край»
//    (land, lord, law) with «♛ О крае», and a route across lands says «Через края».
//  - Travelling into another land writes the boundary line in the log.
//  - An old save with the old names is renamed on load, once, with one line in the log; the story text stays.
//  - No «Пепельн…», «Опальн…», «Ладан…» on the start screens, the character sheet or the codex home.
//  360 px, no page errors. Screenshots: logs/v0914_realm.png, logs/v0914_land.png, logs/v0914_map.png, logs/v0914_sheet.png.
// Usage: node tests/v0914.browser.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const shot = (n) => page.screenshot({ path: root + '/logs/v0914_' + n + '.png' });
const BAD = /Пепельн|пепельн|Опальн|опальн|Ладан|ладан/;
const body = () => page.evaluate(() => document.body.innerText);
const top = () => page.evaluate(() => { const ms = [...document.querySelectorAll('.modal')]; const m = ms[ms.length - 1]; return m ? m.textContent : ''; });
const fits = (sel) => page.evaluate((sel) => { const m = document.querySelector(sel); if (!m) return false; const sc = m.querySelector('.scroll') || m; return sc.scrollWidth <= sc.clientWidth + 2; }, sel);
const newGame = (region) => page.evaluate((region) => {
  G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.region = G.MAP.NODES[region].entry; G.MAP.ensure(st); st.pc.gold = 200; G.UI.st = st; G.UI.game(); G.UI.closeModals();
}, region);

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
ok(!BAD.test(await body()), 'the title screen speaks plain dark fantasy');
// ================================================================ the codex
await newGame('velgrad'); await sleep(300);
ok(!BAD.test(await body()), 'the game screen: no old words');
await page.evaluate(() => G.UI.codex()); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('.cxm [data-cx="realm"]') && /Королевство/.test(document.querySelector('.cxm [data-cx="realm"]').textContent)), 'the codex home has «Королевство»');
await page.$eval('.cxm [data-cx="realm"]', e => e.click()); await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('.cxm .cxrow').length === 14), 'six realm articles and eight lands');
ok(await page.evaluate(() => /ты здесь/.test(document.querySelector('.cxm [data-cx="realm:p-marka"]').textContent)), 'the march is «ты здесь»');
ok(await fits('.cxm'), 'the list fits 360 px'); await shot('realm');
await page.$eval('.cxm [data-cx="realm:kingdom"]', e => e.click()); await sleep(300);
let t = await top(); ok(/Королевство Вельмарка/.test(t) && /Казимир IV/.test(t) && /Ярослав/.test(t) && t.indexOf(await page.evaluate(() => G.KD.REALM.heirSecret)) < 0, 'the realm: the king and the heir, not the heir\'s secret');
await page.$eval('.cxm [data-cxback]', e => e.click()); await sleep(200);
await page.$eval('.cxm [data-cx="realm:p-gory"]', e => e.click()); await sleep(300);
t = await top(); ok(/Соляные горы/.test(t) && /Ждан Полозов/.test(t) && /Подгорные врата/.test(t) && /Закон/.test(t) && /Что говорят/.test(t), 'a land: lord, holdings, law, rumours');
ok(t.indexOf(await page.evaluate(() => G.KD.PROV.gory.secret)) < 0 && !BAD.test(t), 'the land\'s secret is not in the codex');
ok(await fits('.cxm'), 'the article fits 360 px'); await shot('land');
await page.evaluate(() => G.UI.closeModals()); await sleep(150);
await page.evaluate(() => G.UI.codex('places:velgrad')); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('.cxm [data-cx="realm:p-marka"]')), 'a place links to its land');
await page.$eval('.cxm [data-cx="realm:p-marka"]', e => e.click()); await sleep(300);
ok(/Вельградская марка/.test(await top()) && /Вышеслав/.test(await top()), 'the link opens the march');
await page.evaluate(() => G.UI.closeModals()); await sleep(150);

// ================================================================ the map
await page.$eval('#bMap', e => e.click()); await sleep(500);
ok(await page.evaluate(() => document.querySelectorAll('#mapsvg [data-prov]').length === 8), 'the map names the eight lands');
await page.$eval('.mzoom [data-z="fit"]', e => e.click()); await sleep(400);
await shot('map');
await page.evaluate(() => document.querySelector('#mapsvg [data-prov="pust"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(400);
ok(await page.evaluate(() => { const ms = [...document.querySelectorAll('.modal')]; return ms[ms.length - 1].classList.contains('cxm') && /Медянская пустошь|пустошь/i.test(document.querySelector('.cxm .cxart h2').textContent); }), 'a tap on a land\'s name opens its article');
await page.evaluate(() => document.querySelector('.cxm [data-x]').click()); await sleep(200);
ok(await page.evaluate(() => !!document.querySelector('.mapm #mapsvg')), 'and closing it returns to the map');
await page.evaluate(() => document.querySelector('.mapm [data-node="brodishche"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(400);
t = await page.evaluate(() => document.querySelector('#mapInfo').textContent);
ok(/Край/.test(t) && /Королевский домен/.test(t) && /Казимир IV/.test(t) && /Через края: Вельградская марка → Королевский домен/.test(t), 'the place sheet: the land, its lord, the route across lands');
ok(await page.evaluate(() => !!document.querySelector('#mapInfo [data-cx="realm:p-domain"]')), '«♛ О крае» is there');
await page.evaluate(() => document.querySelector('#mapInfo').scrollIntoView()); await sleep(150); await shot('sheet');
await page.evaluate(() => document.querySelector('#mapInfo [data-cx="realm:p-domain"]').click()); await sleep(300);
ok(/Королевский домен/.test(await top()), '«♛ О крае» opens the domain');
await page.evaluate(() => G.UI.closeModals()); await sleep(150);
// travel across
await page.evaluate(() => { const st = G.UI.st; st.region = G.MAP.NODES.brodishche.entry; G.MAP.ensure(st); G.MAP.visit(st, 'brodishche'); G.UI.game(); }); await sleep(300);
ok(await page.evaluate(() => G.UI.st.kd.prov === 'domain' && G.UI.st.log.some(l => /межевой столб/.test(l.s))), 'crossing into the domain writes the boundary in the log');

// ================================================================ «Земли»: the land of the kingdom on each card
await newGame('kurya');
await page.evaluate(() => { const st = G.UI.st; G.RL.found(st, 'Орден Серой Розы', 'order'); const R = G.RL.get(st); R.members = 30; R.gold = 500; R.infl = 40; G.LD.claim(st, 'kurya'); G.UI.court('lands'); }); await sleep(300);
t = await page.evaluate(() => { const e = document.querySelector('.modal.courtm [data-ldkd]'); return e ? e.getAttribute('data-ldkd') + '|' + e.textContent : ''; });
ok(/^les\|⚑ край: Кривой бор · столица края — ты его владетель/.test(t), 'a land of the court says its land of the kingdom; its seat makes the hero lord: ' + t);
ok(await page.evaluate(() => !!document.querySelector('.modal.courtm [data-lddev="kurya"]')), 'the card keeps «Развитие…»');
await page.evaluate(() => G.UI.closeModals()); await sleep(150);

// ================================================================ an old save
await page.evaluate(() => { const st = G.UI.st; delete st.kdv; delete st.kd; st.quests.ql_plague = { title: 'Пепельный мор', desc: 'x', state: 'active', stage: 1, line: 'ql_plague' }; st.summary = 'Тиша-пепельник ждёт у ворот.'; st.history.push({ role: 'assistant', content: 'Тиша-пепельник смотрит.' });
  const m = G.DM.migrate(JSON.parse(JSON.stringify(st))); G.UI.st = m; G.UI.game(); }); await sleep(300);
ok(await page.evaluate(() => { const st = G.UI.st; return st.quests.ql_plague.title === 'Могильная хворь' && st.summary === 'Тиша Воробей ждёт у ворот.' && st.history[st.history.length - 1].content === 'Тиша-пепельник смотрит.' && st.log.filter(l => /Мир обновлён/.test(l.s)).length === 1; }), 'an old save: renamed once, one log line, the story text untouched');
await page.evaluate(() => G.UI.sheet()); await sleep(300);
ok(!BAD.test(await top()), 'the character sheet: no old words');
await page.evaluate(() => G.UI.closeModals()); await sleep(150);

ok(!errors.length, 'no page errors: ' + errors.slice(0, 3).join(' | '));
await browser.close();
console.log(fail ? 'V0914_BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V0914_BROWSER OK ' + pass);
process.exit(fail ? 1 : 0);
