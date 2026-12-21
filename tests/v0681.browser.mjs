// v0.6.8.1 browser checks: new people from the master get the right sex on their portraits — the «знакомство» cards in the story and
// the «Знакомые» tab (a woman with a masculine profession, a woman known from the prose, a man; an old save's wrong male face
// drawn again as a woman); no page errors. Usage: node tests/v0681.browser.mjs   (SHOTS=1 also writes previews/v0681/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v0681'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false; G.MOCK.malformed = false; G.UI.noDice = true;
  const pc = G.E.newChar({ name: 'Ярина', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, 'f'); const st = G.DM.newState(pc, 4); st.region = 'gate'; st.turn = 8;
  // an old save: Агния the healer was drawn as a man before this version
  st.minor['Агния'] = { note: 'лекарь', age: 41 }; st.npcMet = st.npcMet || {}; st.npcMet['агния'] = 3; st.npcp = st.npcp || {}; st.npcp['агния'] = G.NP.build({ name: 'Агния', role: 'лекарь', gender: 'm' }); delete st.npcp['агния'].gs;
  G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals();
  const turn = (prose, tags) => { const p = G.P.parse(prose + '\n' + tags); const v = G.P.validate(st, p.tags); G.P.apply(st, v); st.log.push({ t: 'dm', s: prose, chips: [] }); G.CT.after(st, v, prose); G.NP.scan(st, v, prose); st.turn++; };
  turn('У стойки сидит женщина в потёртой куртке. — Чего уставился? — бросила Ингрид, не поднимая глаз.', '[NPC name="Ингрид" role="наёмник" age=30]');
  turn('У ворот курит капитан. — Пропуск, — сказала Ольга и протянула руку.', '[NPC name="Ольга" role="капитан стражи" look="плечистая, со шрамом" age=38]');
  turn('За наковальней стоит Тарн. — Подкову? — спросил Тарн.', '[NPC name="Тарн" g=m role="кузнец" age=45]');
  G.UI.renderGame();
});
await sleep(400);
let f = await page.evaluate(() => ['Ингрид', 'Ольга', 'Тарн', 'Агния'].map(n => n + ':' + G.NP.get(G.UI.st, { name: n }).gender));
ok(f.join(',') === 'Ингрид:f,Ольга:f,Тарн:m,Агния:f', 'faces: ' + f.join(','));
f = await page.evaluate(() => [...document.querySelectorAll('.npcintro')].map(x => x.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)));
ok(f.length >= 3 && f.some(x => /Ингрид/.test(x)) && f.some(x => /Ольга/.test(x)) && f.some(x => /Тарн/.test(x)), '«знакомство» cards for the three: ' + f.join(' | '));
ok(await page.evaluate(() => { const st = G.UI.st, card = [...document.querySelectorAll('.npcintro')].find(x => /Ольга/.test(x.textContent)); const want = (G.NP.svg(st, { name: 'Ольга' }, 56).match(/href="([^"]+)"/) || [])[1], im = card && card.querySelector('image'); const male = (G.AP.svg(G.NP.char(Object.assign({}, st.npcp['ольга'], { gender: 'm' })), { size: 56 }).match(/href="([^"]+)"/) || [])[1]; return !!im && im.getAttribute('href') === want && want !== male; }), 'Ольга\'s card shows her female face');
await page.evaluate(() => { const s = document.querySelector('#story'); if (s) s.scrollTop = s.scrollHeight; }); await shot('01_meet_cards');
// «Знакомые»
await page.evaluate(() => G.UI.journal('npc')); await sleep(400);
f = await page.evaluate(() => [...document.querySelectorAll('.npccard')].map(c => c.dataset.alias));
ok(['ингрид', 'ольга', 'тарн', 'агния'].every(a => f.includes(a)), 'all four in «Знакомые»: ' + f.join(','));
ok(await page.evaluate(() => { const st = G.UI.st; return ['агния', 'ольга', 'ингрид'].every(a => { const c = document.querySelector('.npccard[data-alias="' + a + '"] svg'); const p = st.npcp[a]; return c && p && p.gender === 'f'; }); }), 'the women are drawn as women in «Знакомые» (Агния\'s old face replaced)');
await shot('02_known');
ok(!errors.length, 'no page errors: ' + errors.join(' | ').slice(0, 300));
await browser.close();
console.log(fail ? 'V0681 BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V0681 BROWSER OK ' + pass + ' checks, 0 failed');
process.exit(fail ? 1 : 0);
