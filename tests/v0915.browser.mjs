// v0.9.15 browser checks: Texas hold'em in «🎲 Корчма».
//  - The tavern lists «🃏 Техасский холдем»; choosing it shows the three tables, the residents who may sit (with what they bring),
//    the buy-in and the rules link; seats toggle (no more than five); «Сесть за стол» opens the table, the buy-in leaves the purse.
//  - The table: the residents' seats with chips and hidden cards, the button and the blinds, the board, the pot, the hero's cards and
//    hand; the moves (пас, чек/колл, the raise slider with quick sizes, ва-банк); «Прочитать стол»; «Карта из рукава» asks first;
//    a hand to the end, the result and the next hand; cards shown at showdown; the top-up.
//  - ✕ in the middle of a hand asks first; «Встать из-за стола» cashes out: the purse, a line in the log; «Корчма» while seated
//    opens the table again; typing «сыграю в покер» opens the tavern on hold'em. 360 px, no page errors.
//  Screenshots: logs/v0915_setup.png, logs/v0915_table.png, logs/v0915_showdown.png.
// Usage: node tests/v0915.browser.mjs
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
const shot = (n) => page.screenshot({ path: root + '/logs/v0915_' + n + '.png' });
const q = (sel) => page.evaluate((sel) => !!document.querySelector(sel), sel);
const click = async (sel) => { const r = await page.evaluate((sel) => { const b = document.querySelector(sel); if (!b) return 'none'; if (b.disabled) return 'disabled'; b.click(); return 'ok'; }, sel); await sleep(200); return r; };
const txt = (sel) => page.evaluate((sel) => { const m = document.querySelector(sel); return m ? m.textContent : ''; }, sel);
const fits = (sel) => page.evaluate((sel) => { const m = document.querySelector(sel); if (!m) return false; const sc = m.querySelector('.scroll') || m; return sc.scrollWidth <= sc.clientWidth + 2 && [...m.querySelectorAll('button')].every(b => b.getBoundingClientRect().right <= 362); }, sel);
const yes = async () => { const r = await page.evaluate(() => { const b = [...document.querySelectorAll('.modal #bYes')].pop(); if (!b) return ''; const t = b.closest('.modal').textContent; b.click(); return t; }); await sleep(300); return r; };
const no = async () => { await page.evaluate(() => { const b = [...document.querySelectorAll('.modal #bNo')].pop(); b && b.click(); }); await sleep(200); };
// play the hero's moves until the hand ends (call or check)
const playOut = async () => { for (let i = 0; i < 12; i++) { const r = await page.evaluate(() => { const b = document.querySelector('.pokerm [data-pka="check"], .pokerm [data-pka="call"]'); if (!b) return false; b.click(); return true; }); await sleep(150); if (!r) break; } };

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => { G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'rogue', bg: 'convict', gender: 'f', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.region = G.MAP.NODES.capital.entry; G.MAP.ensure(st); st.pc.gold = 300; G.UI.st = st; G.UI.game(); G.UI.closeModals(); });
await sleep(300);
// ================================================================ the tavern
await page.evaluate(() => G.UI.tavern()); await sleep(300);
ok(await q('.tavernm [data-tgk="poker"]') && /Техасский холдем/.test(await txt('.tavernm [data-tgk="poker"]')), 'the tavern lists hold\'em');
await click('.tavernm [data-tgk="poker"]'); await sleep(200);
ok(await page.evaluate(() => document.querySelectorAll('.tavernm [data-pklv]').length === 3 && !document.querySelector('.tavernm [data-pklv="high"]').disabled), 'three tables, all open with 300 gold');
ok(await page.evaluate(() => document.querySelectorAll('.tavernm [data-pkseat]').length >= 3 && document.querySelectorAll('.tavernm [data-pkseat]').length === G.TG.opps(G.UI.st).length), 'the residents who may sit');
ok(await page.evaluate(() => [...document.querySelectorAll('.tavernm [data-pkseat]')].filter(b => /✓/.test(b.textContent)).length === 3), 'three chosen by default');
ok(/принесёт \d+ зол/.test(await txt('.tavernm')) && await q('.tavernm [data-cx="rules:poker"]') && await q('.tavernm [data-pkbuy]'), 'what they bring, the rules, the buy-in');
ok(await fits('.tavernm'), 'the setup fits 360 px'); await shot('setup');
// toggles: off, on, no more than five
const firstSeat = await page.evaluate(() => document.querySelector('.tavernm [data-pkseat]').dataset.pkseat);
await click('.tavernm [data-pkseat="' + firstSeat + '"]'); ok(await page.evaluate(() => G.UI._pk.ids.length === 2), 'a seat toggles off');
await page.evaluate(async () => { for (const b of [...document.querySelectorAll('.tavernm [data-pkseat]')]) { const id = b.dataset.pkseat; const x = document.querySelector('.tavernm [data-pkseat="' + id + '"]'); if (x && !x.disabled && !/✓/.test(x.textContent)) x.click(); } }); await sleep(200);
ok(await page.evaluate(() => G.UI._pk.ids.length <= 5 && G.UI._pk.ids.length >= 3), 'no more than five at the table: ' + await page.evaluate(() => G.UI._pk.ids.length));
// the rules article
await click('.tavernm [data-cx="rules:poker"]'); await sleep(300);
ok(/Техасский холдем/.test(await txt('.cxm')) && /роял-флеш/.test(await txt('.cxm')), 'the rules open in the codex');
await page.evaluate(() => document.querySelector('.cxm [data-x]').click()); await sleep(200);
// the mid table, 60 gold, two opponents
await click('.tavernm [data-pklv="mid"]'); await sleep(200);
await page.evaluate(() => { const want = 2; const on = () => [...document.querySelectorAll('.tavernm [data-pkseat]')].filter(b => /✓/.test(b.textContent)); while (on().length > want) { on()[0].click(); } }); await sleep(200);
await click('.tavernm [data-pkbuy="60"]');
ok(await page.evaluate(() => G.UI._pk.lv === 'mid' && G.UI._pk.buy === 60 && G.UI._pk.ids.length === 2), 'the table, the buy-in and two opponents chosen');
await click('.tavernm [data-pksit]'); await sleep(300);
ok(await q('.pokerm') && !(await q('.tavernm')) && await page.evaluate(() => G.UI.st.poker && G.UI.st.poker.seats.length === 3 && G.UI.st.pc.gold === 240), 'seated: the table opens, 60 gold on it');
ok(/Первая раздача/.test(await txt('.pokerm [data-pkbetween]')), 'the table waits for the first hand');
// ================================================================ a hand
await page.evaluate(() => { G.TG.rnd = (() => { let x = 12345; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; })(); });
await click('.pokerm [data-pkn]'); await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('.pokerm [data-pkopp]').length === 2 && document.querySelectorAll('.pokerm [data-pkmycards] [data-card]').length === 2 && document.querySelectorAll('.pokerm [data-pkboard] .pkc').length === 5), 'two seats, the hero\'s two cards, five places on the board');
ok(await page.evaluate(() => { const t = G.UI.st.poker; return t.street === 'done' || [...document.querySelectorAll('.pokerm [data-pkopp] .pkb')].length >= 2; }), 'the residents\' cards face down');
ok(/Д/.test(await txt('.pokerm [data-pkseats]') + await txt('.pokerm [data-pkme]')) && /ББ|МБ/.test(await txt('.pokerm')), 'the button and the blinds are marked');
ok(/Банк|Банк разыгран/.test(await txt('.pokerm [data-pkpot]')) && (await txt('.pokerm [data-pkhand]')).length > 3, 'the pot and the hero\'s hand');
// find a hand where the hero can raise, try the slider and the quick sizes
let raised = false;
for (let i = 0; i < 12 && !raised; i++) {
  if (await q('.pokerm #pkAmt')) {
    const lim = await page.evaluate(() => { const r = document.querySelector('.pokerm #pkAmt'); return [+r.min, +r.max]; });
    await click('.pokerm [data-pkq="max"]'); ok(await page.evaluate(() => document.querySelector('.pokerm #pkAmtB').textContent) === String(lim[1]), '«всё» sets the slider to everything');
    await click('.pokerm [data-pkq="min"]'); ok(await page.evaluate(() => document.querySelector('.pokerm #pkAmtB').textContent) === String(lim[0]), '«мин» sets the minimum');
    await page.evaluate((v) => { const r = document.querySelector('.pokerm #pkAmt'); r.value = v; r.dispatchEvent(new Event('input')); }, Math.min(lim[1], lim[0] + 3)); await sleep(100);
    ok(await page.evaluate(() => document.querySelector('.pokerm #pkAmtV').textContent === document.querySelector('.pokerm #pkAmt').value), 'the slider shows its value');
    await shot('table');
    if (await q('.pokerm [data-pkw="read"]')) { await click('.pokerm [data-pkw="read"]'); ok(/Проницательность/.test(await txt('.pokerm [data-pklog]')) && await page.evaluate(() => document.querySelector('.pokerm [data-pkw="read"]') ? document.querySelector('.pokerm [data-pkw="read"]').disabled : true), '«Прочитать стол»: once a hand'); }
    const v = Math.min(lim[1], lim[0] + 3); await click('.pokerm [data-pka="raise"]'); raised = true;
    ok(await page.evaluate((v) => G.UI.st.poker.log.some(l => new RegExp('(ставишь|повышаешь до) ' + v).test(l)), v), 'the raise goes in: ' + v);
  }
  await playOut();
  if (await q('.pokerm [data-pkn]') && !raised) await click('.pokerm [data-pkn]');
}
ok(raised, 'a hand with a raise');
await playOut();
ok(await q('.pokerm [data-pkres]') || await q('.pokerm [data-pkscandal]'), 'the result of the hand');
// play until a showdown is seen
let shown = false; for (let i = 0; i < 15 && !shown; i++) { shown = await page.evaluate(() => !!(G.UI.st.poker && G.UI.st.poker.res && G.UI.st.poker.res.show && document.querySelector('.pokerm [data-pkopp] [data-card]')));
  if (!shown) { if (await page.evaluate(() => G.PK.H(G.UI.st.poker).stack === 0) && await q('.pokerm [data-pkrb]')) await click('.pokerm [data-pkrb]'); if (!(await q('.pokerm [data-pkn]'))) break; await click('.pokerm [data-pkn]'); await playOut(); } }
ok(shown, 'cards shown at showdown');
if (shown) { await page.evaluate(() => { const l = document.querySelector('.pokerm [data-pklog]'); l.scrollIntoView(); }); await shot('showdown'); }
// the sleeve asks first
for (let i = 0; i < 6; i++) { if (await q('.pokerm [data-pkw="sleeve"]:not([disabled])')) break; if (await page.evaluate(() => G.PK.H(G.UI.st.poker).stack === 0) && await q('.pokerm [data-pkrb]')) await click('.pokerm [data-pkrb]'); if (await q('.pokerm [data-pkn]')) await click('.pokerm [data-pkn]'); else await playOut(); }
if (await q('.pokerm [data-pkw="sleeve"]:not([disabled])')) { await click('.pokerm [data-pkw="sleeve"]'); const t = await page.evaluate(() => { const m = [...document.querySelectorAll('.modal.cfm')].pop(); return m ? m.textContent : ''; }); ok(/шулерство/.test(t), '«Карта из рукава» asks first'); await no(); ok(await page.evaluate(() => !G.UI.st.poker.sleeve), 'saying no changes nothing'); }
// ✕ in the middle of a hand asks
let asked = false; for (let i = 0; i < 10 && !asked; i++) {
  if (await page.evaluate(() => G.UI.st.poker && G.PK.H(G.UI.st.poker).stack === 0) && await q('.pokerm [data-pkrb]')) await click('.pokerm [data-pkrb]');
  if (await q('.pokerm [data-pka="call"]')) { await click('.pokerm [data-pka="call"]'); }
  if (await page.evaluate(() => { const t = G.UI.st.poker; return t && t.street !== 'done' && t.street !== 'idle' && !G.PK.H(t).fold && G.PK.H(t).in > 0; })) { await page.evaluate(() => document.querySelector('.pokerm [data-x]').click()); await sleep(200); const t = await page.evaluate(() => { const m = [...document.querySelectorAll('.modal.cfm')].pop(); return m ? m.textContent : ''; }); asked = /останутся в банке/.test(t); await no(); }
  else if (await q('.pokerm [data-pkn]')) await click('.pokerm [data-pkn]'); }
ok(asked && await q('.pokerm'), '✕ mid-hand asks first; «Нет» keeps the table: ' + JSON.stringify(await page.evaluate(() => { const t = G.UI.st.poker; return t && { st: t.street, f: G.PK.H(t).fold, in: G.PK.H(t).in, cur: t.cur, lg: !!G.PK.legal(G.UI.st), stack: G.PK.H(t).stack, over: t.over }; })));
await playOut();
// the top-up
if (await q('.pokerm [data-pkrb]')) { const g0 = await page.evaluate(() => G.UI.st.pc.gold); await click('.pokerm [data-pkrb]'); ok(await page.evaluate((g0) => G.UI.st.pc.gold < g0 && G.PK.H(G.UI.st.poker).stack === G.UI.st.poker.cap, g0), 'the top-up fills the stack to the cap'); }
ok(await fits('.pokerm'), 'the table fits 360 px');
// «Корчма» while seated opens the table
await page.evaluate(() => { document.querySelectorAll('.modal').forEach(m => m.remove()); G.UI.tavern(); }); await sleep(300);
ok(await q('.pokerm') && !(await q('.tavernm')), '«Корчма» while seated opens the table');
// leave
const before = await page.evaluate(() => ({ g: G.UI.st.pc.gold, s: G.PK.H(G.UI.st.poker).stack, mid: !['done', 'idle'].includes(G.UI.st.poker.street) }));
if (before.mid) await playOut();
const before2 = await page.evaluate(() => ({ g: G.UI.st.pc.gold, s: G.PK.H(G.UI.st.poker).stack }));
await click('.pokerm [data-pkl]'); await sleep(300);
ok(await page.evaluate((b) => !G.UI.st.poker && G.UI.st.pc.gold === b.g + b.s && !document.querySelector('.pokerm'), before2), 'leaving: the chips back to the purse');
ok(await page.evaluate(() => G.UI.st.log.some(l => /^🃏 Техасский холдем · /.test(l.s)) && G.UI.st.history.some(h => /Покер \(техасский холдем\)/.test(h.content))), 'a line in the log and for the master');
// the words
await page.evaluate(() => { G.UI.st.gameOpen = { kind: 'poker', vs: '' }; G.UI.skillPoll && G.UI.skillPoll(); }); await sleep(400);
ok(await page.evaluate(() => !!document.querySelector('.tavernm [data-pklv]') && G.UI._tg.kind === 'poker'), 'the words open the tavern on hold\'em');
await page.evaluate(() => G.UI.closeModals()); await sleep(150);

ok(!errors.length, 'no page errors: ' + errors.slice(0, 3).join(' | '));
await browser.close();
console.log(fail ? 'V0915_BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V0915_BROWSER OK ' + pass);
process.exit(fail ? 1 : 0);
