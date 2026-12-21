// v0.9.3 browser checks: a fight is never left hanging. (1) The page reloaded mid-fight (Android unloads it in the background) →
// «Продолжить» → the fight screen is back, the fight is won → the outcome is counted, the master narrates it, the input is back and
// the road is open. (2) «В главное меню» mid-fight → «Продолжить» → the same, and the dropped turn of the first copy neither
// finishes the fight nor leaves the screen busy nor overwrites the save. (3) A save already stuck in a won fight (v0.9.2 and older)
// heals on «Продолжить». (4) The normal fight in a turn is unchanged. 360 px, no page errors.
// Usage: node tests/v093.browser.mjs   (SHOTS=1 also writes previews/v093/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v093'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const AFTER = 'Последняя крыса затихает. Ты вытираешь клинок и переводишь дух.';
const fresh = async () => {
  await page.goto(url, { waitUntil: 'load' }); await sleep(700);
  await page.evaluate(() => { localStorage.clear();
    G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
    const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
    const st = G.DM.newState(pc, 7); G.UI.st = st; G.UI.game(); G.UI.closeModals();
    G.LLM.mock = () => 'Из канавы вылезают две крысы и бросаются на тебя.\n[COMBAT enemies=rat*2]';
  });
  await page.evaluate(() => { document.querySelector('#inp').value = 'Иду вдоль канавы'; document.querySelector('#bSend').click(); }); await sleep(900);
};
const reopen = async (how) => {
  if (how === 'reload') { await page.reload({ waitUntil: 'load' }); await sleep(700); await page.evaluate((a) => { G.UI.noDice = true; G.LLM.mock = () => a; document.querySelector('#bCont').click(); }, AFTER); }
  else { await page.evaluate((a) => { G.LLM.mock = () => a; document.querySelector('#bMenu').click(); }, AFTER); await sleep(200); await page.evaluate(() => document.querySelector('#mExit').click()); await sleep(300); await page.evaluate(() => document.querySelector('#bCont').click()); }
  await sleep(700);
};
const win = async () => { await page.evaluate(() => { const st = G.UI.st, cb = st.combat; cb.enemies.forEach(e => G.C.hitEnemy(st, e, 99, 'рубящий')); G.C.checkEnd(st); G.UI.combatStep(); }); await sleep(1100); };
const state = () => page.evaluate(() => { const st = G.UI.st, sv = G.DM.load('auto');
  return { combat: !!st.combat, can: G.TV.can(st), input: !!document.querySelector('#inp') && !document.querySelector('#inp').disabled, busy: G.UI.busy, cursor: !!document.querySelector('#story .cursor'),
    outcome: st.log.filter(l => l.t === 'sys' && /^Итог боя/.test(l.s)).map(l => l.s), last: (st.log.slice(-1)[0] || {}).s || '', story: document.querySelector('#story').textContent,
    saved: sv ? { combat: !!sv.combat, outcome: sv.log.filter(l => l.t === 'sys' && /^Итог боя/.test(l.s)).length, xp: sv.pc.xp } : null, xp: st.pc.xp }; });
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361);

// ---------------------------------------------------------------- 1. reloaded mid-fight
await fresh();
ok(await page.evaluate(() => !!G.UI.st.combat && !G.UI.st.combat.over && !!document.querySelector('.cbtn')), 'a fight is on');
await page.evaluate(() => G.DM.autosave(G.UI.st));
await reopen('reload');
ok(await page.evaluate(() => !!G.UI.st.combat && !!document.querySelector('.cbtn')), 'reloaded: the fight screen is back');
await shot('1_fight_back');
await win();
let s = await state();
ok(!s.combat && s.can === '', 'the fight is closed, the road is open: «' + s.can + '»');
ok(s.outcome.length === 1 && /ПОБЕДА/.test(s.outcome[0]), 'the outcome is counted: ' + s.outcome.join(' / '));
ok(s.last === AFTER && s.story.indexOf(AFTER) >= 0, 'the master narrates it');
ok(s.input && !s.busy && !s.cursor, 'the input is back, nothing hangs');
ok(s.saved && !s.saved.combat && s.saved.outcome === 1 && s.saved.xp === s.xp, 'the save has the closed fight and the XP');
ok(await fits(), '360 px');
await shot('2_closed');
// the road really works
await page.evaluate(() => { G.LLM.mock = () => 'Дорога спокойная, к вечеру ты на месте.'; G.MAP.ensure(G.UI.st); const here = G.MAP.here(G.UI.st), d = Object.keys(G.MAP.NODES).find(k => k !== here && G.MAP.route(G.UI.st, here, k)); window.__d = d; G.UI.travelGo(d); });
for (let i = 0; i < 20 && !(await page.evaluate(() => G.MAP.here(G.UI.st) === window.__d && !G.UI.busy)); i++) await sleep(250);
ok(await page.evaluate(() => G.MAP.here(G.UI.st) === window.__d && !G.UI.busy), 'the hero travels after the fight');

// ---------------------------------------------------------------- 2. «В главное меню» mid-fight → «Продолжить»
await fresh();
await reopen('menu');
ok(await page.evaluate(() => !!G.UI.st.combat && !!document.querySelector('.cbtn') && G.UI.busy), 'reopened from the menu: the fight screen is back and waits');
await win();
s = await state();
ok(!s.combat && s.can === '' && s.outcome.length === 1, 'closed and counted once: ' + s.outcome.length);
ok(s.input && !s.busy && !s.cursor && s.last === AFTER, 'the input is back, the master narrates it');
ok(s.saved && !s.saved.combat && s.saved.outcome === 1, 'the old copy did not overwrite the save');
await page.evaluate(() => { G.LLM.mock = () => 'Ты осматриваешь тела крыс.'; document.querySelector('#inp').value = 'Осматриваю тела'; document.querySelector('#bSend').click(); }); await sleep(900);
ok(await page.evaluate(() => (G.UI.st.log.slice(-1)[0] || {}).s === 'Ты осматриваешь тела крыс.' && !G.UI.busy), 'the next turn plays normally');

// ---------------------------------------------------------------- 3. a save already stuck in a won fight heals
await fresh();
await page.evaluate(() => { const st = G.UI.st; st.combat.enemies.forEach(e => { e.hp = 0; e.dead = true; }); st.combat.over = true; st.combat.result = 'victory'; G.DM.save(st, 'auto'); });
await page.reload({ waitUntil: 'load' }); await sleep(700);
await page.evaluate((a) => { G.UI.noDice = true; G.LLM.mock = () => a; document.querySelector('#bCont').click(); }, AFTER); await sleep(1100);
s = await state();
ok(!s.combat && s.can === '' && s.outcome.length === 1 && /ПОБЕДА/.test(s.outcome[0]), 'a stuck save heals: ' + s.outcome.join(' / '));
ok(s.input && !s.busy && s.last === AFTER, 'the master narrates the outcome, the input is back');
await shot('3_healed');

// ---------------------------------------------------------------- 4. the normal fight in a turn
await fresh();
await page.evaluate((a) => { G.LLM.mock = () => a; }, AFTER);
await win();
s = await state();
ok(!s.combat && s.can === '' && s.outcome.length === 1 && s.last === AFTER && s.input && !s.busy, 'a fight in a turn: closed and narrated as before');

ok(!errors.length, 'no page errors: ' + errors.join(' | '));
if (SHOTS) { const fl = ['1_fight_back', '2_closed', '3_healed'].map(f => path.join(outDir, f + '.png')).filter(f => fs.existsSync(f)); if (fl.length) { const g = await browser.newPage(); await g.setViewport({ width: 720 * fl.length / 2 + 40, height: 800 }); await g.setContent('<body style="margin:0;background:#111;display:flex;gap:10px;padding:10px">' + fl.map(f => '<img src="data:image/png;base64,' + fs.readFileSync(f).toString('base64') + '" style="width:360px">').join('') + '</body>'); await g.screenshot({ path: path.join(outDir, 'grid.png'), fullPage: true }); } }
await browser.close();
console.log(fail ? 'v0.9.3 browser: ' + fail + ' FAILED, ' + pass + ' passed' : 'v0.9.3 browser: all ' + pass + ' checks passed');
process.exit(fail ? 1 : 0);
