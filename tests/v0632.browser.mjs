// v0.6.3.2 browser checks: every NPC shows an age — «Знакомые» cards, the zoomed portrait, the «знакомство» card in the story,
// the trader's header and the companion line on the sheet. Usage: node tests/v0632.browser.mjs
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
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false;
  const pc = G.E.newChar({ name: 'Тарас', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, 'm');
  const st = G.DM.newState(pc, 4); G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals();
  // the master names three people: an old washerwoman, a boy, and a world NPC (fixed age)
  const p = G.P.parse('Во дворе трое.\n[NPC name="Прасковья Кривая" role="прачка" look="седая, сутулая" age=72]\n[NPC name="Митя Шустрый" role="посыльный" age=12]');
  const v = G.P.validate(st, p.tags); G.P.apply(st, v); G.CT.after(st, v, p.prose || 'Во дворе трое.');
  const gid = Object.keys(G.W.npcs).find(k => G.W.npcs[k].age >= 30 && G.W.npcs[k].age <= 80 && G.W.npcs[k].adult);
  G.NP.markMet(st, G.W.npcs[gid].name, G.W.npcs[gid].role); window.__gid = gid;
  G.UI.renderGame();
});
// 1. «Знакомые»: every card carries an age chip, the named ages are exact, the world NPC shows the world's age
await page.evaluate(() => G.UI.journal('npc')); await sleep(250);
let s = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.modal .npccard')];
  const age = n => { const c = cards.find(x => x.querySelector('b') && x.querySelector('b').textContent === n); return c && c.querySelector('.npcage') ? c.querySelector('.npcage').textContent : null; };
  const w = G.W.npcs[__gid];
  return { n: cards.length, chips: cards.filter(c => c.querySelector('.npcage')).length, pr: age('Прасковья Кривая'), mi: age('Митя Шустрый'), w: age(w.name), wa: G.NP.yearsRu(w.age) };
});
ok(s.n >= 3 && s.chips === s.n, 'every acquaintance card has an age chip: ' + JSON.stringify(s));
ok(s.pr === '72 года' && s.mi === '12 лет' && s.w === s.wa, 'named and world ages: ' + JSON.stringify(s));
// 2. the old woman's portrait follows her age
ok(await page.evaluate(() => { const p = G.NP.get(G.UI.st, { name: 'Прасковья Кривая', role: 'прачка' }); return p.look && p.look.age >= 64; }), 'portrait of a 72-year-old is drawn old');
ok(await page.evaluate(() => G.NP.get(G.UI.st, { name: 'Митя Шустрый' }).none === 'child'), 'a 12-year-old gets the child silhouette');
// 3. the zoomed portrait repeats the age
await page.evaluate(() => { const c = [...document.querySelectorAll('.modal .npccard')].find(x => x.querySelector('b').textContent === 'Прасковья Кривая'); c.querySelector('[data-face]').click(); }); await sleep(200);
ok(await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); return !!m.querySelector('svg') && m.querySelector('.npcage') && m.querySelector('.npcage').textContent === '72 года'; }), 'zoom shows «72 года» under the portrait');
ok(await page.evaluate(() => [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 360)), 'cards fit a 360 px screen');
// 4. the «знакомство» card in the story
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; st.log.push({ t: 'npc', alias: G.NP.alias('Прасковья Кривая'), name: 'Прасковья Кривая', role: 'прачка' }); G.UI.renderGame(); }); await sleep(200);
ok(await page.evaluate(() => { const c = [...document.querySelectorAll('#story .npcintro')].pop(); return !!c && /72 года/.test(c.textContent); }), 'story intro card shows the age');
// 5. the trader's header
s = await page.evaluate(() => { const st = G.UI.st, id = G.TR.here(st)[0]; if (!id) return { none: true }; st.shopOpen = id; G.UI.trade(id); const m = document.querySelector('.modal.trm') || [...document.querySelectorAll('.modal')].pop(); const h = m && m.querySelector('[data-npcintro]'); return { head: !!h, chip: h && h.querySelector('.npcage') ? h.querySelector('.npcage').textContent : null }; });
ok(s.none || (s.head && !!s.chip && /\d/.test(s.chip)), 'trader header shows an age: ' + JSON.stringify(s));
// 6. a companion: the sheet line carries the age
s = await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; st.shopOpen = null; const r = G.PT.join(st, G.PT.who(st, 'Прасковья Кривая')); G.UI.sheet(); const box = document.querySelector('.modal'); return { ok: r.ok, why: r.why, txt: box ? /72 года/.test(box.textContent) : false }; });
ok(s.ok && s.txt, 'companion on the sheet shows «72 года»: ' + JSON.stringify(s));
ok(await page.evaluate(() => !G.PT.join(G.UI.st, G.PT.who(G.UI.st, 'Митя Шустрый')).ok), 'the 12-year-old cannot join');
ok(errors.length === 0, 'no page errors: ' + errors.join(' | ').slice(0, 300));
console.log((fail ? 'FAILED ' : 'V0632 BROWSER OK ') + pass + (fail ? ' passed, ' + fail + ' failed' : ''));
await browser.close();
process.exit(fail ? 1 : 0);
