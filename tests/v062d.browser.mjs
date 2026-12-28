// v0.6.2d browser checks: the title no longer says «Карантин», the creation screen offers seven equal «Хроники» line starts
// plus other starts, the journal tab «Хроники» shows all seven lines side by side (360 px phone), a line start plays in the UI.
// Usage: node tests/v062d.browser.mjs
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
const click = async sel => { await page.waitForSelector(sel, { visible: true, timeout: 8000 }); await page.$eval(sel, e => e.click()); await sleep(200); };
await page.goto(url, { waitUntil: 'load' }); await sleep(900);

// 1. title
const tt = await page.evaluate(() => document.querySelector('.screen').innerText);
ok(/Семь легенд Вельмарки/.test(tt) && !/Карантин|Город заперт/.test(tt), 'title: seven legends, no quarantine tagline');

// 2. creation: two groups, seven line starts with the line chip, the plague start is one of them
await page.evaluate(() => { G.CR.start(); }); await sleep(200);
await click('[data-race="human"]'); await click('#next'); await click('[data-cls="fighter"]'); await click('#next'); await sleep(150); await click('#next');
await click('[data-bg="hunter"]'); await click('#next'); await click('[data-al="ng"]'); await click('#next');
for (let i = 0; i < 2; i++) { await page.evaluate((i) => document.querySelectorAll('[data-sk]')[i * 2].click(), i); await sleep(120); }
await click('#next'); await click('[data-lk-g="f"]'); await click('#next');
const cr = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('[data-scn]')], hs = [...document.querySelectorAll('h3')].map(h => h.textContent);
  const chips = cards.filter(c => c.querySelector('.chip')).map(c => c.dataset.scn);
  return { n: cards.length, hs, chips, txt: document.querySelector('.scroll').innerText, sw: document.documentElement.scrollWidth };
});
ok(cr.n === 14, 'fourteen start cards: ' + cr.n);
ok(cr.hs.indexOf('Легенды «Хроник»') >= 0 && cr.hs.indexOf('Другие начала') >= 0, 'two groups of starts: ' + cr.hs.join(' | '));
ok(cr.chips.length === 7 && cr.chips.indexOf('gate') >= 0 && cr.chips.indexOf('solvych') >= 0 && cr.chips.indexOf('audience') >= 0, 'seven line starts carry the line chip: ' + cr.chips);
ok(!/классика|главная беда/.test(cr.txt) && /равноправны/.test(cr.txt), 'creation text: equal legends, no «classic» plague start');
ok(cr.sw <= 360, 'creation fits 360 px');
await page.screenshot({ path: root + '/logs/v062d_create.png' });
await click('[data-scn="zavodye"]');
const sel = await page.evaluate(() => G.CR.d.scenario); ok(sel === 'zavodye', 'picked the Zavodye start');
await click('#next'); await sleep(700);
await page.evaluate(() => G.UI.closeModals && G.UI.closeModals()); await sleep(200);
const g = await page.evaluate(() => { const st = G.UI.st; return { region: st.region, line: Object.keys(st.quests).map(k => st.quests[k].line).join(','), plague: G.QL.plagueOn(st), story: document.querySelector('#story') ? document.querySelector('#story').innerText : '' }; });
ok(g.region === 'zavodye' && g.line === 'ql_water' && !g.plague, 'the game starts in Zavodye on «Дань Водяному», plague not taken: ' + JSON.stringify(g).slice(0, 160));
ok(/Тимош/.test(g.story), 'the opening is on screen');

// 3. journal «Хроники»: seven lines side by side
await page.evaluate(() => G.UI.journal('story')); await sleep(250);
let j = await page.evaluate(() => { const m = document.querySelector('.modal'); return { txt: m ? m.innerText : '', lines: [...document.querySelectorAll('.modal [data-line]')].map(e => e.dataset.line + (e.classList.contains('sel') ? '*' : '')), tabs: [...document.querySelectorAll('.modal button')].map(b => b.textContent).join('|'), sw: document.documentElement.scrollWidth }; });
ok(/Хроники/.test(j.tabs) && !/\|Мор\|/.test('|' + j.tabs + '|'), 'journal tab renamed «Хроники»: ' + j.tabs);
ok(j.lines.length === 7 && j.lines[0] === 'ql_water*', 'seven lines, the taken one first: ' + j.lines);
ok(/Семь легенд «Хроник»/.test(j.txt) && /Могильная хворь/.test(j.txt) && /Песня девятого горизонта/.test(j.txt) && !/Часы мора/.test(j.txt), 'board lists every line; no plague clock off the line');
ok(j.sw <= 360, 'journal fits 360 px');
await page.screenshot({ path: root + '/logs/v062d_chronicles.png' });
await page.evaluate(() => G.UI.closeModals());

// 4. the plague start: the plague card carries its clock
await page.evaluate(() => {
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: 'deserter', gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, G.R.CLASSES.fighter.skillN) });
  G.UI.st = G.DM.newState(pc, 3); G.UI.game();
});
await sleep(400); await page.evaluate(() => G.UI.journal('story')); await sleep(250);
j = await page.evaluate(() => { const c = document.querySelector('.modal [data-line="ql_plague"]'); return c ? { sel: c.classList.contains('sel'), txt: c.innerText } : null; });
ok(j && j.sel && /Часы мора: 0\/8/.test(j.txt) && /Войти в Вельград/.test(j.txt), 'gate start: the plague card is active and shows its clock');

ok(!errors.length, 'no JS errors: ' + errors.join(' | '));
await browser.close();
console.log(fail ? 'V062D_BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V062D_BROWSER OK ' + pass);
process.exit(fail ? 1 : 0);
