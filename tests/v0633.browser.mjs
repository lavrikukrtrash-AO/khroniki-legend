// v0.6.3.3 browser checks: killing a named NPC through the normal input (mock master): the chip under the story, «† погибла» and a grey
// portrait in «Знакомые», the cause in the zoomed card, no «Позвать с собой», the shop gone. Usage: node tests/v0633.browser.mjs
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
await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false; G.MOCK.malformed = false;
  const pc = G.E.newChar({ name: 'Тарас', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, 'm'); const st = G.DM.newState(pc, 4); st.region = 'lower'; G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals();
  G.NP.markMet(st, 'Марта Беззубая', 'хозяйка трактира «Висельный гусь»'); G.NP.markMet(st, 'Ильза', 'банщица'); G.UI.renderGame();
});
const say = async t => { await page.$eval('#inp', (e, t) => { e.value = t; }, t); await page.$eval('#bSend', e => e.click()); await sleep(200); await page.waitForFunction(() => !document.querySelector('#inp[disabled]'), { timeout: 15000 }); await sleep(300); };
ok(await page.evaluate(() => G.TR.here(G.UI.st).includes('marta')), 'Марта trades before');
await say('достаю нож и убиваю Марту за стойкой');
let s = await page.evaluate(() => ({ dead: !!G.UI.st.dead.marta, chips: [...document.querySelectorAll('#story .chip')].map(c => c.textContent).filter(t => /†/.test(t)), story: document.querySelector('#story').textContent }));
ok(s.dead && s.chips.some(t => /† Марта Беззубая — мертва навсегда/.test(t)), 'story shows the death chip: ' + JSON.stringify(s.chips));
ok(!/\[DEATH|DEATH name/.test(s.story), 'the tag itself never reaches the screen');
// «Знакомые»
await page.evaluate(() => G.UI.journal('npc')); await sleep(250);
s = await page.evaluate(() => { const cards = [...document.querySelectorAll('.modal .npccard')], m = cards.find(c => /Марта Беззубая/.test(c.textContent)), i = cards.find(c => /Ильза/.test(c.textContent));
  return { m: !!m, chip: m && m.querySelector('.npcdead') ? m.querySelector('.npcdead').textContent : null, grey: !!(m && m.querySelector('.deadface')), invite: !!(m && m.querySelector('[data-ptinvite]')), iChip: !!(i && i.querySelector('.npcdead')), iInvite: !!(i && i.querySelector('[data-ptinvite]')), iGrey: !!(i && i.querySelector('.deadface')) }; });
ok(s.m && s.chip === '† погибла' && s.grey && !s.invite, 'dead card: chip, grey portrait, no invite: ' + JSON.stringify(s));
ok(!s.iChip && !s.iGrey && s.iInvite, 'living card unchanged (Ильза can still be invited): ' + JSON.stringify(s));
await page.evaluate(() => { const c = [...document.querySelectorAll('.modal .npccard')].find(x => /Марта Беззубая/.test(x.textContent)); c.querySelector('[data-face]').click(); }); await sleep(200);
ok(await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); return /† погибла/.test(m.textContent) && /Зарезана героем в трактире, день \d+\. Смерть окончательна\./.test(m.textContent) && !!m.querySelector('.deadface'); }), 'zoom shows the cause and day, grey portrait');
ok(await page.evaluate(() => [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 360)), 'fits 360 px');
// journal «Летопись» and the shop
await page.evaluate(() => { G.UI.closeModals(); G.UI.journal('chron'); }); await sleep(200);
ok(await page.evaluate(() => /† Марта Беззубая — погибла: зарезана героем в трактире\. Смерть окончательна\./.test(document.querySelector('.modal').textContent)), 'chronicle lists the death');
await page.evaluate(() => G.UI.closeModals());
ok(await page.evaluate(() => !G.TR.here(G.UI.st).includes('marta')), 'her shop is gone');
// the next master turn: the context names her among the dead only
ok(await page.evaluate(() => { const c = G.PR.context(G.UI.st); return /ПОГИБШИЕ — СМЕРТЬ ОКОНЧАТЕЛЬНА[^\n]*† Марта Беззубая/.test(c) && !/^- marta: /m.test(c); }), 'master context: among the dead, no living card');
ok(errors.length === 0, 'no page errors: ' + errors.join(' | ').slice(0, 300));
console.log((fail ? 'FAILED ' : 'V0633 BROWSER OK ') + pass + (fail ? ' passed, ' + fail + ' failed' : ''));
await browser.close();
process.exit(fail ? 1 : 0);
