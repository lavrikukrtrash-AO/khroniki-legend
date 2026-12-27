// v0.9.12 browser checks: lands in «Власть и двор». A tab «Земли» next to «Штаб»; without a court it says why; with one: the place
// where the hero stands («⚑ Провозгласить своей» with its price), the places next to it («⚔ Захватить» with force, defence and odds),
// a button that cannot be pressed says why; a claim and an assault through the confirm dialog; the land's card (order, tax, governor,
// «Оставить»); the header counts lands; the posts tab has «Земли двора»; the map has the layer «Земли» with a mark over each land and
// the place sheet tells who holds it; 360 px, no page errors. Screenshots: logs/v0912_lands.png, logs/v0912_map.png.
// Usage: node tests/v0912.browser.mjs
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
const court = () => page.evaluate(() => { const m = document.querySelector('.modal.courtm'); return m ? m.textContent : ''; });
const click = async (sel) => { const r = await page.evaluate((sel) => { const b = document.querySelector('.modal.courtm ' + sel) || document.querySelector(sel); if (!b) return 'none'; if (b.disabled) return 'disabled'; b.click(); return 'ok'; }, sel); await sleep(250); return r; };
const yes = async () => { const r = await page.evaluate(() => { const b = [...document.querySelectorAll('.modal.cfm #bYes')].pop(); if (!b) return ''; const q = b.closest('.modal').textContent; b.click(); return q; }); await sleep(300); return r; };
const newGame = (region) => page.evaluate((region) => {
  G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.region = G.MAP.NODES[region].entry; G.MAP.ensure(st); st.pc.gold = 200; G.UI.st = st; G.UI.game(); G.UI.closeModals();
}, region);

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
// ---------------------------------------------------------------- no court
await newGame('kurya');
await page.evaluate(() => G.UI.court('realm')); await sleep(250);
let t = await court(); ok(/Земли/.test(t), 'the tab «Земли» is there without a court');
ok(await click('[data-rltab="lands"]') === 'ok', 'the tab opens');
t = await court(); ok(/Без двора земли некому держать/.test(t) && /Курья Слобода/.test(t) && /ничья земля/.test(t), 'without a court it says why and who holds the place: ' + t.slice(0, 200));
ok(await page.evaluate(() => !document.querySelector('.modal.courtm [data-ldclaim],.modal.courtm [data-ldtake]')), 'no buttons without a court');
// ---------------------------------------------------------------- a court: claim
await page.evaluate(() => { G.UI.closeModals(); const r = G.RL.found(G.UI.st, 'Орден Серой Розы', 'order'); const R = G.RL.get(G.UI.st); R.members = 12; R.gold = 80; G.UI.court('realm'); });
await sleep(250);
const order = await page.evaluate(() => [...document.querySelectorAll('.modal.courtm [data-rltab]')].map(b => b.dataset.rltab).join(','));
ok(order === 'realm,hq,lands,posts,people,log', 'tabs: ' + order);
ok(await page.evaluate(() => { const ts = [...document.querySelectorAll('.modal.courtm [data-rltab]')]; return ts.every(b => b.getBoundingClientRect().right <= 360 && b.getBoundingClientRect().width > 30); }), 'all six tabs are visible at 360 px');
await click('[data-rltab="lands"]');
t = await court();
ok(/Земли «Орден Серой Розы» 0 из 2/.test(t) && /Пока ни одной/.test(t), 'the court\'s lands: none of two');
ok(/Здесь/.test(t) && /Провозгласить своей · 8 зол\./.test(t), 'here: claim for 8 gold');
ok(/Рядом/.test(t) && /Кривоборье/.test(t) && /Медянка/.test(t) && /Штурм: сила двора \d+ против обороны \d+ — шанс ~\d+%/.test(t), 'nearby places with odds');
ok(/корона — «Королевский двор/.test(t), 'Медянка is the crown\'s');
ok(/Другие известные места/.test(t), 'other known places folded away');
ok(await click('[data-ldclaim="kurya"]') === 'ok', 'press «Провозгласить»');
let q = await yes(); ok(/Провозгласить Курью Слободу землёй «Орден Серой Розы»\? Из казны — 8 зол\./.test(q), 'confirm: ' + q);
t = await court();
ok(/⚑ Курья Слобода/.test(t) && /провозглашена, день 1/.test(t) && /Порядок 6\/10/.test(t) && /Налог: \+1 зол\. в день/.test(t) && /Наместника нет/.test(t), 'the land\'s card: ' + t.slice(0, 300));
ok(/⚑ Земель 1/.test(t) && /1 из 2/.test(t), 'the header counts the land');
ok(await page.evaluate(() => G.UI.st.log.some(x => x.t === 'sys' && /Курья Слобода провозглашена/.test(x.s))), 'a line in the story');
ok(await page.evaluate(() => G.PW.standing(G.UI.st).list.some(s => /земли двора/.test(s))), 'the standing knows');
// ---------------------------------------------------------------- an assault
await page.evaluate(() => { G.LD.roll = () => 0.01; });
ok(await click('[data-ldtake="krivoborye"]') === 'ok', 'press «Захватить» Кривоборье');
q = await yes(); ok(/Штурмовать Кривоборье\? Поход стоит \d+ зол\., шанс ~\d+%/.test(q), 'confirm: ' + q);
t = await court(); ok(/⚑ Кривоборье/.test(t) && /взято силой/.test(t) && /Порядок 3\/10/.test(t), 'taken');
ok(/2 из 2/.test(t), 'two lands');
const dis = await page.evaluate(() => { const b = document.querySelector('.modal.courtm [data-ldtake="medyanka"]'); return b ? { d: b.disabled, why: b.parentElement.textContent } : null; });
ok(dis && dis.d && /хватит удержать только 2 земли/.test(dis.why), 'a disabled button says why: ' + (dis && dis.why.slice(-120)));
await page.screenshot({ path: path.join(root, 'logs', 'v0912_lands.png'), fullPage: false });
// ---------------------------------------------------------------- the governor
const gname = await page.evaluate(() => { const st = G.UI.st, p = G.FK.at(st, 'kurya')[0]; G.FK.touch(st, p); G.NP.markMet(st, p.n, p.r); st.minor[p.n] = st.minor[p.n] || {}; st.minor[p.n].rel = 4; return p.n; });
ok(await click('[data-rlpick="land.kurya.gov"]') === 'ok', 'press «Назначить наместника…»');
const pick = await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); return m ? m.textContent : ''; });
ok(/Наместник Курьей Слободы/.test(pick) && pick.indexOf(await page.evaluate(() => G.FK.at(G.UI.st, 'kurya')[0].n)) >= 0, 'the picker for the post: ' + pick.slice(0, 120));
await page.evaluate(() => { const b = [...document.querySelectorAll('.modal [data-rlgo]')].find(b => /land\.kurya\.gov/.test(b.dataset.rlgo)); if (b) b.click(); }); await sleep(300);
t = await court(); ok(new RegExp('Наместни(к|ца) Курьей Слободы: ' + gname).test(t), 'the governor on the card: ' + gname);
await click('[data-rltab="posts"]'); t = await court(); ok(/Земли двора/.test(t) && /Наместни(к|ца) Курьей Слободы/.test(t), 'the posts tab: «Земли двора»');
// ---------------------------------------------------------------- leaving a land
await click('[data-rltab="lands"]');
ok(await click('[data-ldfree="krivoborye"]') === 'ok', 'press «Оставить»');
q = await yes(); ok(/Оставить Кривоборье\?/.test(q), 'confirm: ' + q);
t = await court(); ok(!/⚑ Кривоборье/.test(t) && /1 из 2/.test(t), 'left');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= 361), 'fits 360 px');
// ---------------------------------------------------------------- the map
await page.evaluate(() => { G.UI.closeModals(); G.UI.map('kurya'); }); await sleep(500);
const mp = await page.evaluate(() => { const m = document.querySelector('.modal.mapm'); return { lay: !!m.querySelector('[data-lay="lands"].on'), mark: !!m.querySelector('[data-layer="lands"] [data-ldmark="kurya"]'), nomark: !m.querySelector('[data-ldmark="krivoborye"]'), info: (m.querySelector('[data-mapland]') || {}).textContent || '', legend: /земля твоего двора/.test(m.querySelector('#maplegend').textContent) }; });
ok(mp.lay && mp.mark && mp.nomark, 'the map: the layer «Земли» is on, a mark over the land only');
ok(/Земля твоего двора · порядок \d+\/10 · наместни/.test(mp.info), 'the place sheet: ' + mp.info);
ok(mp.legend, 'the legend explains the mark');
await page.screenshot({ path: path.join(root, 'logs', 'v0912_map.png'), fullPage: false });
await page.evaluate(() => { const b = document.querySelector('.modal.mapm [data-lay="lands"]'); b.click(); }); await sleep(100);
ok(await page.evaluate(() => getComputedStyle(document.querySelector('[data-layer="lands"]')).display === 'none'), 'the layer can be switched off');
await page.evaluate(() => { document.querySelector('.modal.mapm [data-lay="lands"]').click(); });
await page.evaluate(() => { G.UI.closeModals(); G.UI.map('medyanka'); }); await sleep(400);
const mi = await page.evaluate(() => (document.querySelector('.modal.mapm [data-mapland]') || {}).textContent || '');
ok(/Держит: ● корона/.test(mi) && /штурм ~\d+%/.test(mi), 'another place: who holds it and the odds: ' + mi);
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log(fail ? 'FAILED ' + fail + '/' + (pass + fail) : 'OK ' + pass + ' checks');
process.exit(fail ? 1 : 0);
