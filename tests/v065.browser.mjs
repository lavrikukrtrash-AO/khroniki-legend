// v0.6.5 browser checks: the journal's «Фракции» tab — every faction's card (attitude, strength bar, head, lands, weak points, hidden
// secrets), declaring war through a confirmation, striking weak points through the normal input (mock master), a broken faction's
// fate buttons (finish with a confirmation, subdue, spare), a destroyed faction's card and closed shop, the cult card, the sheet button.
// Usage: node tests/v065.browser.mjs   (SHOTS=1 also writes previews/v065/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v065'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(outDir, name + '.png') }); };
const clickSel = async sel => page.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel);
const idle = async () => { await sleep(200); await page.waitForFunction(() => !document.querySelector('#inp[disabled]'), { timeout: 15000 }); await sleep(350); };
const scrollTo = async sel => { if (SHOTS) { await page.evaluate(s => { const c = document.querySelector(s), sc = document.querySelector('.modal .scroll'); if (c && sc) sc.scrollTop = c.offsetTop - 70; }, sel); await sleep(150); } };
await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false; G.MOCK.malformed = false;
  const pc = G.E.newChar({ name: 'Ярина', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, 'f'); pc.gold = 120; pc.hp = pc.hpMax = 30; const st = G.DM.newState(pc, 4); st.region = 'gate'; G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals(); G.UI.renderGame();
});
// ---- the tab
await page.evaluate(() => G.UI.journal('power')); await sleep(250);
let s = await page.evaluate(() => { const t = [...document.querySelectorAll('.modal .tabs button')].map(b => b.dataset.tab); return t; });
ok(s.indexOf('fw') === s.indexOf('dark') + 1 && s.indexOf('dark') > 0, 'the journal has «Фракции» right after «Тьма»: ' + s.join());
await clickSel('.modal .tabs [data-tab="fw"]'); await sleep(250);
s = await page.evaluate(() => { const m = document.querySelector('.modal'); return { on: !!m.querySelector('.tabs [data-tab="fw"].on'), cards: [...m.querySelectorAll('[data-fw]')].map(c => c.dataset.fw), w: m.scrollWidth, text: m.textContent,
  wid: (m.querySelector('[data-fw="widows"]') || {}).textContent || '', bar: (m.querySelector('[data-fwbar="widows"]') || {}).title, warBtn: !!m.querySelector('[data-fwwar="widows"]'), strike: !!m.querySelector('[data-fwsay^="widows:blow"]'),
  court: (m.querySelector('[data-fw="court"]') || {}).textContent || '', cult: !!m.querySelector('[data-fw="cult"] [data-fwdark]') }; });
ok(s.on && s.cards.length === 12 && s.cards[0] === 'widows', 'twelve faction cards, the one of this land first: ' + s.cards.join());
ok(/Псы Вдовы/.test(s.wid) && /Глава: Капитан Грета Вдовья/.test(s.wid) && /Ворота Скорби/.test(s.wid) && s.bar === 'сила 4/4' && /Слабые места/.test(s.wid) && /Жалованье/.test(s.wid) && /\(сильный удар\)/.test(s.wid), 'the widows card: head, land, strength 4/4, weak points');
ok(s.warBtn && !s.strike, 'at peace: «Выступить против», no strikes yet');
ok(/Ещё одна тайна — её предстоит раскрыть в игре/.test(s.court) && !/травит короля/.test(s.court), 'a secret weak point is hidden: ' + s.court.slice(-120));
ok(s.cult && /вкладке «Тьма»/.test(s.text), 'the cult card points to «Тьма»');
ok(s.w <= 360, 'fits 360 px: ' + s.w);
await shot('01_factions_tab');
// ---- war through the confirmation
await clickSel('[data-fwwar="widows"]'); await sleep(250);
s = await page.evaluate(() => { const c = document.querySelector('.modal.cfm'); return c ? c.textContent : ''; });
ok(/Открытая война с «Псы Вдовы»/.test(s) && /Они будут мстить: ворота закрыты/.test(s), 'war asks first: ' + s.slice(0, 160));
await shot('02_war_confirm');
await clickSel('.modal.cfm #bNo'); await sleep(200);
ok(await page.evaluate(() => G.FW.status(G.UI.st, 'widows') === 'calm' && !document.querySelector('.modal.cfm')), '«Нет» changes nothing');
await clickSel('[data-fwwar="widows"]'); await sleep(200); await clickSel('.modal.cfm #bYes'); await idle();
s = await page.evaluate(() => ({ st: G.FW.status(G.UI.st, 'widows'), rep: G.UI.st.rep.widows, chips: [...document.querySelectorAll('#story .chip')].map(c => c.textContent), story: document.querySelector('#story').textContent, pl: G.UI.st.log.filter(e => e.t === 'pl').pop().s }));
ok(s.st === 'war' && s.rep === -2 && /Открыто выступаю против «Псы Вдовы»/.test(s.pl), 'war declared through the input: ' + s.pl);
ok(s.chips.some(t => /война с «Псы Вдовы» \(сила 4\/4\)/.test(t)) && !/\[FACTION/.test(s.story), 'the chip under the story, the tag hidden: ' + JSON.stringify(s.chips.slice(-3)));
await shot('03_story_war');
// ---- strikes
await page.evaluate(() => G.UI.journal('fw')); await sleep(250);
s = await page.evaluate(() => { const c = document.querySelector('.modal [data-fw="widows"]'); return { t: c.textContent, blows: [...c.querySelectorAll('[data-fwsay]')].map(b => b.dataset.fwsay), first: document.querySelector('.modal [data-fw]').dataset.fw }; });
ok(s.first === 'widows' && /война/.test(s.t) && /Их ответ: ворота закрыты/.test(s.t) && /Их враги могут помочь тебе: «Речное братство»/.test(s.t), 'at war: on top, retaliation, who can help');
ok(['widows:blow:head', 'widows:blow:pay', 'widows:blow:gate', 'widows:blow:camp', 'widows:blow', 'widows:peace'].every(x => s.blows.indexOf(x) >= 0), 'a «Ударить» per weak point, «Нанести удар», «Искать мира»: ' + s.blows.join());
await scrollTo('.modal [data-fw="widows"]'); await shot('04_war_card');
await clickSel('[data-fwsay="widows:blow:pay"]'); await idle();
s = await page.evaluate(() => ({ str: G.FW.str(G.UI.st, 'widows'), pl: G.UI.st.log.filter(e => e.t === 'pl').pop().s, chips: [...document.querySelectorAll('#story .chip')].map(c => c.textContent) }));
ok(s.str === 2 && /Бью по «Псы Вдовы»: жалованье/.test(s.pl) && s.chips.some(t => /2\/4/.test(t)), 'strike at the pay: strength 2/4: ' + JSON.stringify(s));
await page.evaluate(() => G.UI.journal('fw')); await sleep(250);
s = await page.evaluate(() => { const c = document.querySelector('.modal [data-fw="widows"]'); return { bar: c.querySelector('[data-fwbar]').title, used: !!c.querySelector('li[style*="line-through"]'), payBtn: !!c.querySelector('[data-fwsay="widows:blow:pay"]') }; });
ok(s.bar === 'сила 2/4' && s.used && !s.payBtn, 'the card: 2/4, the used weak point struck out, no second button');
await clickSel('[data-fwsay="widows:blow"]'); await idle();
ok(await page.evaluate(() => G.FW.str(G.UI.st, 'widows') === 1), '«Нанести удар»: an ordinary blow −1');
await page.evaluate(() => G.UI.journal('fw')); await sleep(200); await clickSel('[data-fwsay="widows:blow:camp"]'); await idle();
s = await page.evaluate(() => ({ st: G.FW.status(G.UI.st, 'widows'), chips: [...document.querySelectorAll('#story .chip')].map(c => c.textContent) }));
ok(s.st === 'broken' && s.chips.some(t => /сломлена — добить, подчинить или пощадить/.test(t)), 'broken: ' + JSON.stringify(s.chips.slice(-2)));
// ---- a broken faction's fate
await page.evaluate(() => G.UI.journal('fw')); await sleep(250);
s = await page.evaluate(() => { const c = document.querySelector('.modal [data-fw="widows"]'); return { t: c.textContent, end: !!c.querySelector('[data-fwend="widows:destroy"]'), sub: !!c.querySelector('[data-fwsay="widows:submit"]'), spare: !!c.querySelector('[data-fwsay="widows:spare"]'), strike: !!c.querySelector('[data-fwsay^="widows:blow"]') }; });
ok(s.end && s.sub && s.spare && !s.strike && /Решай их судьбу/.test(s.t), 'broken: «† Добить», «⚑ Подчинить», «☮ Пощадить», no more strikes');
await scrollTo('.modal [data-fw="widows"]'); await shot('05_broken_card');
await clickSel('[data-fwend="widows:destroy"]'); await sleep(250);
s = await page.evaluate(() => (document.querySelector('.modal.cfm') || {}).textContent || '');
ok(/Уничтожить «Псы Вдовы» навсегда\? Её не возродить, её лавки закроются/.test(s) && /«Речное братство» потеплеют/.test(s), 'finishing asks first: ' + s.slice(0, 160));
await clickSel('.modal.cfm #bYes'); await idle();
s = await page.evaluate(() => ({ st: G.FW.status(G.UI.st, 'widows'), chips: [...document.querySelectorAll('#story .chip')].map(c => c.textContent), shops: G.TR.here(G.UI.st) }));
ok(s.st === 'gone' && s.chips.some(t => /† фракция «Псы Вдовы» уничтожена/.test(t)), 'destroyed: the chip');
ok(s.shops.indexOf('dorota') < 0, 'Маркитантка Дорота no longer trades');
await shot('06_story_destroyed');
await page.evaluate(() => G.UI.journal('fw')); await sleep(250);
s = await page.evaluate(() => { const c = document.querySelector('.modal [data-fw="widows"]'); const all = [...document.querySelectorAll('.modal [data-fw]')].map(x => x.dataset.fw); return { t: c.textContent, btns: c.querySelectorAll('button').length, op: c.style.opacity, last: all.slice(-1)[0], intro: document.querySelector('.modal [data-fwbody]').textContent }; });
ok(/уничтожена/.test(s.t) && /Уничтожена героем на \d+-й день/.test(s.t) && s.btns === 0 && s.op && s.last === 'widows', 'the destroyed card: dimmed, no buttons, at the bottom: ' + s.t.slice(0, 160));
await scrollTo('.modal [data-fw="widows"]'); await shot('07_destroyed_card');
// ---- subdue and spare through the buttons
await page.evaluate(() => { const st = G.UI.st; st.region = 'skit'; G.FW.applyOne(st, { k: 'fw', op: 'blow', f: 'silent', at: 'skit' }, [], []); G.FW.applyOne(st, { k: 'fw', op: 'blow', f: 'silent' }, [], []); G.UI.journal('fw'); }); await sleep(250);
ok(await page.evaluate(() => G.FW.status(G.UI.st, 'silent') === 'broken'), 'Молчальники broken');
await clickSel('[data-fwsay="silent:submit"]'); await idle();
s = await page.evaluate(() => ({ st: G.FW.status(G.UI.st, 'silent'), pl: G.UI.st.log.filter(e => e.t === 'pl').pop().s }));
ok(s.st === 'vassal' && /Требую, чтобы «Молчальники» склонилась передо мной/.test(s.pl), '«⚑ Подчинить» subdues: ' + JSON.stringify(s));
await page.evaluate(() => G.UI.journal('fw')); await sleep(250);
s = await page.evaluate(() => { const c = document.querySelector('.modal [data-fw="silent"]'); return { t: c.textContent, war: !!c.querySelector('[data-fwwar="silent"]') }; });
ok(/подчинена герою/.test(s.t) && s.war, 'a subdued faction: its card and «Выступить против»');
await page.evaluate(() => { const st = G.UI.st; st.region = 'lower'; ['masks', 'head'].forEach(w => G.FW.applyOne(st, { k: 'fw', op: 'blow', f: 'doctors', at: w }, [], [])); G.UI.journal('fw'); }); await sleep(250);
await clickSel('[data-fwsay="doctors:spare"]'); await idle();
ok(await page.evaluate(() => G.FW.status(G.UI.st, 'doctors') === 'calm' && /Щажу «Чумные лекари»/.test(G.UI.st.log.filter(e => e.t === 'pl').pop().s)), '«☮ Пощадить» spares');
// ---- the cult card opens «Тьма»
await page.evaluate(() => G.UI.journal('fw')); await sleep(250); await clickSel('[data-fw="cult"] [data-fwdark]'); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('.modal .tabs [data-tab="dark"].on')), 'the cult card opens «Тьма»');
// ---- the sheet
await page.evaluate(() => { G.UI.closeModals(); G.UI.sheet(); }); await sleep(250);
ok(await page.evaluate(() => { const b = document.querySelector('#bFw'), d = document.querySelector('#bDark'); return !!b && !!d && b.previousElementSibling === d; }), 'sheet: «⚑ Фракции» right after «☾ Тьма»');
await clickSel('#bFw'); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('.modal [data-fwbody]') && !!document.querySelector('.modal .tabs [data-tab="fw"].on')), 'the sheet button opens «Фракции»');
// ---- the power tab's faction list shows the new statuses
await page.evaluate(() => G.UI.journal('power')); await sleep(250);
s = await page.evaluate(() => document.querySelector('.modal').textContent);
ok(/† уничтожена/.test(s) && /подчинены герою/.test(s), 'the power tab lists the destroyed and the subdued');
// ---- in a fight: cards only, no actions
await page.evaluate(() => { const st = G.UI.st; G.C.start(st, ['bandit']); G.UI.closeModals(); G.UI.journal('fw'); }); await sleep(250);
s = await page.evaluate(() => ({ n: document.querySelectorAll('.modal [data-fw]').length, b: document.querySelectorAll('.modal [data-fwsay],.modal [data-fwwar],.modal [data-fwend],.modal [data-fwdark]').length }));
ok(s.n === 12 && s.b === 0, 'in a fight the tab is read-only: ' + JSON.stringify(s));
ok(await page.evaluate(() => { G.UI.closeModals(); G.UI.sheet(); return !document.querySelector('#bFw'); }), 'no sheet button in a fight');
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log((fail ? 'FAILED ' : 'V065 BROWSER OK ') + pass + (fail ? ' passed, ' + fail + ' failed' : ''));
process.exit(fail ? 1 : 0);
