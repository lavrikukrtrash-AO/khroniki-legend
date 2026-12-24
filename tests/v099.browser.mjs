// v0.9.9 browser checks: the background step, the background editor, the hero sheet card.
// - Creation step «Предыстория» for a tiefling: no plague orphan, no acolyte, no Inquisition informer; the tiefling's own
//   background first (★); a card to write one's own; «Далее» waits for a choice.
// - The editor: 🎲 fills every field; saving needs two skills; the card shows the written background; the skills step lists its skills.
// - A built-in background «Изменить под себя»: the editor opens with its story; the hero gets its keepsakes.
// - In play: the sheet shows the background; «✎ Предыстория» edits the story (skills and kit locked); the master is told.
// - A dwarf sees the dwarf's own background, not the tiefling's. The encyclopedia hides retired backgrounds.
// - Everything fits 360 px; no page errors.
// Usage: node tests/v099.browser.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const click = async (sel) => { await page.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel); await sleep(140); };
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await sleep(700);
await page.evaluate(() => { localStorage.clear(); G.CR.start(); }); await sleep(200);

// 1. a tiefling rogue reaches the background step
await click('[data-race="tiefling"]'); await click('#next'); await click('[data-cls="rogue"]'); await click('#next'); await sleep(150); await click('#next');
let s = await page.evaluate(() => ({ cards: [...document.querySelectorAll('[data-bg]')].map(e => e.dataset.bg), txt: document.querySelector('.scroll').innerText, next: document.querySelector('#next').disabled, own: !!document.querySelector('[data-bgown]'), sw: document.documentElement.scrollWidth }));
ok(s.cards[0] === 'hellmarked' && /★ Тифлинг/.test(s.txt), 'the tiefling\'s own background first, marked: ' + s.cards.slice(0, 3));
ok(s.cards.indexOf('urchin') < 0 && s.cards.indexOf('acolyte') < 0 && s.cards.indexOf('informer') < 0 && !/Чумной сирота/.test(s.txt), 'no plague orphan, acolyte or Inquisition informer for a tiefling');
ok(s.cards.indexOf('puppeteer') < 0 && s.cards.indexOf('gravedigger') < 0 && s.cards.indexOf('clanexile') < 0, 'retired and other peoples\' backgrounds are not offered');
ok(s.cards.length >= 15 && s.own && /Своя предыстория/.test(s.txt), 'many backgrounds and one\'s own: ' + s.cards.length);
ok(s.next === true, '«Далее» waits for a choice');
ok(s.sw <= 360, 'the step fits 360 px');
await page.screenshot({ path: root + '/logs/v099_bg_step.png' });

// 2. one's own: the editor
await click('[data-bgown]'); await sleep(150);
let e = await page.evaluate(() => { const m = document.querySelector('.modal'); return { title: m && m.querySelector('h2').textContent, f: [...m.querySelectorAll('[data-f]')].map(x => x.dataset.f), sk: m.querySelectorAll('[data-bsk]').length, kit: m.querySelectorAll('[data-kit]').length, sw: document.documentElement.scrollWidth }; });
ok(e.title === 'Своя предыстория' && e.f.join(',') === 'name,origin,story,feature,tie,goal,secret' && e.sk === 18 && e.kit >= 9, 'the editor: seven fields, eighteen skills, kits: ' + JSON.stringify(e));
await click('#bgSave'); await sleep(100);
ok(await page.evaluate(() => !!document.querySelector('.modal #bgSave')), 'an empty background is not saved');
await click('#bgRand'); await sleep(100);
let f = await page.evaluate(() => { const m = document.querySelector('.modal'); const v = {}; m.querySelectorAll('[data-f]').forEach(x => v[x.dataset.f] = x.value); return { v, on: [...m.querySelectorAll('[data-bsk].red')].map(x => x.dataset.bsk) }; });
ok(f.v.story.length > 40 && f.v.feature.length > 20 && f.v.tie && f.v.goal && f.v.secret && f.v.origin && f.on.length === 2, '🎲 fills every field and two skills: ' + JSON.stringify(f).slice(0, 200));
await page.evaluate(() => { const m = document.querySelector('.modal'); m.querySelector('[data-f="name"]').value = 'Дочь фонарщика'; m.querySelector('[data-f="goal"]').value = 'Найти того, кто погасил маяк'; m.querySelector('[data-f="tie"]').value = 'Брат Мирон — пропал в порту'; });
await page.screenshot({ path: root + '/logs/v099_bg_editor.png' });
await click('#bgSave'); await sleep(150);
s = await page.evaluate(() => ({ d: G.CR.d.bg, x: G.CR.d.bgx, txt: document.querySelector('.scroll').innerText, next: document.querySelector('#next').disabled, modal: !!document.querySelector('.modal') }));
ok(!s.modal && s.d === 'custom' && s.x.name === 'Дочь фонарщика' && /Дочь фонарщика/.test(s.txt) && /Найти того, кто погасил маяк/.test(s.txt) && s.next === false, 'the written background is chosen and shown');
const mySk = s.x.skills;
await click('#next'); await click('[data-al="cn"]'); await click('#next'); await sleep(150);
s = await page.evaluate((sk) => { const t = document.querySelector('.scroll').innerText; return sk.every(k => t.indexOf(G.R.SKILLS[k][0]) >= 0); }, mySk);
ok(s, 'the skills step lists the background\'s skills as given: ' + mySk);
// back to the background step: a built-in one, changed to taste
await click('#back'); await click('#back'); await sleep(150);
await click('[data-bg="witch"]'); await sleep(120);
await click('[data-bgtpl="witch"]'); await sleep(150);
f = await page.evaluate(() => { const m = document.querySelector('.modal'); const v = {}; m.querySelectorAll('[data-f]').forEach(x => v[x.dataset.f] = x.value); return { v, on: [...m.querySelectorAll('[data-bsk].red')].map(x => x.dataset.bsk), kit: (m.querySelector('[data-kit].red') || { dataset: {} }).dataset.kit }; });
ok(/Ученица лесной ведьмы|Ученик лесной ведьмы/.test(f.v.name) && /наставниц/i.test(f.v.story) && /Ружану/.test(f.v.goal) && f.on.sort().join() === 'arcana,nature' && f.kit === 'bg:witch', 'the template fills the editor: ' + JSON.stringify({on: f.on, kit: f.kit, goal: f.v.goal}));
await page.evaluate(() => { const m = document.querySelector('.modal'); m.querySelector('[data-f="secret"]').value = 'Это я написала тот донос.'; });
await click('#bgSave'); await sleep(150);
await click('#next'); await click('#next'); await sleep(150);
for (let i = 0; i < 4; i++) { await page.evaluate((i) => { const b = document.querySelectorAll('[data-sk]')[i * 2]; if (b) b.click(); }, i); await sleep(100); }
await click('#next'); await click('[data-lk-g="f"]'); await click('#next'); await sleep(150);
await click('[data-scn="capital"]'); await click('#next'); await sleep(800);
await page.evaluate(() => G.UI.closeModals && G.UI.closeModals()); await sleep(200);
let g = await page.evaluate(() => { const st = G.UI.st, c = st.pc; return { bg: c.bg, x: c.bgx, inv: c.inv.map(i => i.id), ctx: G.GN.context(c), story: document.querySelector('#story') ? document.querySelector('#story').innerText : '', th: st.saga.th.filter(t => t.src === 'bg').map(t => t.s) }; });
ok(g.bg === 'custom' && g.x.from === 'witch' && g.x.secret === 'Это я написала тот донос.' && g.inv.indexOf('witch_charm') >= 0 && g.inv.indexOf('herbs') >= 0, 'the hero keeps the witch\'s keepsakes and the written secret');
ok(/ПРЕДЫСТОРИЯ ГЕРОЯ/.test(g.ctx) && /ТАЙНА героя \(знаешь только ты/.test(g.ctx), 'the master knows the background and the secret');
ok(g.th.length === 1 && /Ружан/.test(g.th[0]), 'the personal thread comes from the goal: ' + g.th);
ok(/Аурель/.test(g.story) && !/Грета|Псы Вдовы/.test(g.story), 'the Aurel start shows no Velgrad people');

// 3. in play: the sheet card and the editor
await page.evaluate(() => G.UI.sheet()); await sleep(250);
s = await page.evaluate(() => { const c = document.querySelector('#bgCard'); return { txt: c ? c.innerText : '', btn: !!document.querySelector('#bBg'), sw: document.documentElement.scrollWidth }; });
ok(/Предыстория: Ученица лесной ведьмы/.test(s.txt) && /Тайна \(знаешь ты и мастер\)/.test(s.txt) && s.btn, 'the sheet shows the background and the edit button: ' + s.txt.slice(0, 120));
ok(s.sw <= 360, 'the sheet fits 360 px');
await click('#bBg'); await sleep(200);
e = await page.evaluate(() => { const m = document.querySelector('.modal'); return { title: m.querySelector('h2').textContent, lockedSk: [...m.querySelectorAll('[data-bsk]')].every(b => b.disabled), lockedKit: [...m.querySelectorAll('[data-kit]')].every(b => b.disabled), from: !!m.querySelector('#bgFrom') }; });
ok(e.title === 'Предыстория героя' && e.lockedSk && e.lockedKit && !e.from, 'in play: skills and kit locked: ' + JSON.stringify(e));
await page.evaluate(() => { const m = document.querySelector('.modal'); m.querySelector('[data-f="story"]').value = 'Наставница учила меня травам семь лет, а потом её сожгли — по моему доносу.'; });
await page.screenshot({ path: root + '/logs/v099_bg_game.png' });
await click('#bgSave'); await sleep(250);
g = await page.evaluate(() => { const st = G.UI.st; return { story: st.pc.bgx.story, skills: st.pc.bgx.skills, h: st.history[st.history.length - 1].content, sheet: !!document.querySelector('#bgCard') }; });
ok(/семь лет/.test(g.story) && g.skills.sort().join() === 'arcana,nature' && /\[ДВИЖОК\] Игрок уточнил предысторию героя \(прошлое\)/.test(g.h) && g.sheet, 'the story saved, skills kept, the master told: ' + g.h.slice(0, 100));
await page.evaluate(() => G.UI.closeModals());

// 4. a dwarf's list; the encyclopedia
s = await page.evaluate(() => { G.CR.start(); const d = G.CR.d; d.race = 'dwarf'; d.cls = 'fighter'; d.base = G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]); d.step = 3; G.CR.render(); return [...document.querySelectorAll('[data-bg]')].map(e => e.dataset.bg); });
ok(s[0] === 'clanexile' && s.indexOf('hellmarked') < 0 && s.indexOf('acolyte') >= 0, 'a dwarf: the clan exile first, no tiefling background, the acolyte is back: ' + s.slice(0, 3));
s = await page.evaluate(() => G.CX.list(null, 'backgrounds').map(e => e.id + ':' + e.s));
ok(!s.some(x => /^(urchin|puppeteer|gravedigger|custom):/.test(x)) && s.some(x => /^hellmarked:.*только: Тифлинг/.test(x)), 'the encyclopedia: no retired ones, peoples marked');

ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log(fail ? 'V099 BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V099 BROWSER OK ' + pass);
process.exit(fail ? 1 : 0);
