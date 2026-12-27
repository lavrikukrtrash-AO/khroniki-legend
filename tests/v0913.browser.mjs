// v0.9.13 browser checks: «Облик снаряжения» and «Развитие» of the court's lands.
//  - The sheet and the wardrobe open «Облик снаряжения»: a live portrait, the gear as chips, the cut within the armour's weight, the
//    metal, paint (palette or own colour), trim, tabard, emblem (with the court's arms), extras, finish; the price counts only what
//    changes; «Переделать» takes the gold, the look stays on the item, the portrait and the master's words change; a name alone is
//    free; in the wilds the work cannot be done (a name can); the shield with the court's arms; «Вернуть прежний вид».
//  - «Земли»: the land's card shows its size and «🏗 Развитие…»; the sheet of the land: grow (needs), buildings (price, effect, why
//    not), the way of life; build a mill through the confirm dialog, the work and «Остановить»; days pass, the mill stands, the
//    hamlet grows into a village; ruins are rebuilt into a named settlement — the map shows the new name and the place sheet tells
//    what it was; the land's forge reworks gear for free. 360 px, no page errors. Screenshots: logs/v0913_forge.png, logs/v0913_dev.png.
// Usage: node tests/v0913.browser.mjs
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
const txt = (sel) => page.evaluate((sel) => { const m = document.querySelector(sel); return m ? m.textContent : ''; }, sel);
const click = async (sel) => { const r = await page.evaluate((sel) => { const b = document.querySelector(sel); if (!b) return 'none'; if (b.disabled) return 'disabled'; b.click(); return 'ok'; }, sel); await sleep(200); return r; };
const yes = async () => { const r = await page.evaluate(() => { const b = [...document.querySelectorAll('.modal #bYes')].pop(); if (!b) return ''; const q = b.closest('.modal').textContent; b.click(); return q; }); await sleep(300); return r; };
const px = () => page.evaluate(() => { const s = document.querySelector('.modal.forgem .pxframe [data-px]'); return s ? s.getAttribute('data-px') : ''; });
const days = (n) => page.evaluate((n) => { const st = G.UI.st; for (let i = 0; i < n; i++) { st.day = (st.day || 1) + 1; G.RL.dayPass(st, st.day, []); } }, n);
const newGame = (region) => page.evaluate((region) => {
  G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Ирис', race: 'human', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.region = G.MAP.NODES[region].entry; G.MAP.ensure(st); st.pc.gold = 200; G.UI.st = st; G.UI.game(); G.UI.closeModals();
}, region);
const fits = (sel) => page.evaluate((sel) => { const m = document.querySelector(sel); if (!m) return false; const sc = m.querySelector('.scroll') || m; return sc.scrollWidth <= sc.clientWidth + 2 && [...m.querySelectorAll('button')].every(b => b.getBoundingClientRect().right <= 362); }, sel);

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
// ================================================================ the forge
await newGame('medyanka');
await page.evaluate(() => G.UI.sheet()); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('.modal #bForge')), 'the sheet has «⚒ Облик снаряжения»');
ok(await click('.modal #bForge') === 'ok', 'open it from the sheet');
let t = await txt('.modal.forgem');
ok(/Облик снаряжения/.test(t) && /Кольчуга/.test(t) && /Длинный меч/.test(t) && /Щит/.test(t), 'the gear as chips: ' + t.slice(0, 160));
ok(/Местные мастера/.test(t) && /Меняется только вид/.test(t), 'who does the work, only the look changes');
ok(/Покрой/.test(t) && /латы/.test(t) && /колечный доспех/.test(t) && !/кожаный доспех/.test(t), 'the cut only within the armour\'s weight');
ok(/Основа/.test(t) && /Воронёная сталь/.test(t) && /Позолота/.test(t) && /Краска/.test(t) && /Табард поверх доспеха/.test(t) && /Знак на груди/.test(t) && /Украшения/.test(t) && /Поверхность/.test(t), 'all the sections for armour');
ok(await page.evaluate(() => document.querySelector('.modal.forgem #fgOk').disabled), 'nothing changed — the button waits');
const px0 = await px();
await click('.modal.forgem [data-fg-s="plate"]'); await click('.modal.forgem [data-fg-k="black"]'); await click('.modal.forgem [data-fg-t="gold"]');
await click('.modal.forgem [data-fg-tb="wine"]'); await click('.modal.forgem [data-fg-e="ch_raven"]'); await click('.modal.forgem [data-fg-x="spikes"]'); await click('.modal.forgem [data-fg-f="polish"]');
const px1 = await px();
ok(px1 !== px0 && /g:armor:plate:black/.test(px1) && /tabard/.test(px1) && /emb:ch_raven/.test(px1) && /spikes/.test(px1), 'the portrait shows the new look: ' + px1);
t = await txt('.modal.forgem');
ok(/ерекованный как латы/.test(t) && /воронёная сталь/.test(t) && /табард винного цвета/.test(t) && /на груди — ворон/.test(t), 'the words follow: ' + t.slice(0, 400));
const price = await page.evaluate(() => { const m = /Переделать · (\d+) зол\./.exec(document.querySelector('.modal.forgem #fgOk').textContent); return m ? +m[1] : 0; });
ok(price > 0 && price < 60, 'a price for the work: ' + price);
ok(await fits('.modal.forgem'), 'the forge fits 360 px');
await page.screenshot({ path: root + '/logs/v0913_forge.png' });
ok(await click('.modal.forgem #fgOk') === 'ok', 'press «Переделать»');
let s = await page.evaluate(() => { const c = G.UI.st.pc, it = c.inv.find(x => G.GL.part(x) === 'armor' && x.eq); return { gold: c.gold, look: it.look, log: G.UI.st.log.filter(x => x.t === 'sys').map(x => x.s).pop(), hist: G.UI.st.history.map(x => x.content).pop(), say: G.DR.say(c) }; });
ok(s.gold === 200 - price, 'the gold is taken: ' + s.gold);
ok(s.look && s.look.style === 'plate' && s.look.k === 'black' && s.look.trim === 'gold' && s.look.tab === 'wine' && s.look.emb === 'ch_raven' && s.look.fin === 'polish', 'the look stays on the item: ' + JSON.stringify(s.look));
ok(/Мастера переделали вещь «Кольчуга» за \d+ зол\./.test(s.log) && /\[ДВИЖОК\].*Только облик/.test(s.hist), 'a line in the story and a note for the master: ' + s.log + ' || ' + s.hist);
ok(/облик снаряжения: доспех — перекованный как латы/.test(s.say), 'the master\'s view of the hero: ' + s.say.slice(-160));
ok(await page.evaluate(() => document.querySelector('.modal.forgem #fgOk').disabled && !!document.querySelector('.modal.forgem #fgReset')), 'after the work: nothing to pay, «Вернуть прежний вид»');
// a name alone
await page.evaluate(() => { const i = document.querySelector('.modal.forgem #fgName'); i.value = 'Чёрный Ворон'; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }); await sleep(200);
ok(/Дать имя/.test(await txt('.modal.forgem #fgOk')), 'a name alone: «Дать имя»');
await click('.modal.forgem #fgOk');
s = await page.evaluate(() => { const c = G.UI.st.pc, it = c.inv.find(x => G.GL.part(x) === 'armor' && x.eq); return { gold: c.gold, name: G.N.itemName(it) }; });
ok(s.name === 'Чёрный Ворон' && s.gold === 200 - price, 'the name is given for free');
// the shield with the court's arms
await page.evaluate(() => { const st = G.UI.st; G.RL.found(st, 'Орден Серой Розы', 'order'); G.HQ.setArms(st, { d: 'pale', t1: 'azure', t2: 'or', c: 'wolf', tc: 'argent' }); G.UI.closeModals(); const i = st.pc.inv.findIndex(x => x.id === 'shield' && x.eq); G.UI.forge(i); }); await sleep(250);
t = await txt('.modal.forgem');
ok(/Поле щита/.test(t) && /Знак на щите/.test(t) && /герб двора/.test(t) && /треугольный/.test(t), 'the shield\'s sections');
await click('.modal.forgem [data-fg-e="arms"]'); await click('.modal.forgem [data-fg-r="1"]');
const pxs = await px();
ok(/g:shield:round:painted/.test(pxs), 'the shield is painted with the arms, round: ' + pxs);
await click('.modal.forgem #fgOk');
s = await page.evaluate(() => { const it = G.UI.st.pc.inv.find(x => x.id === 'shield' && x.eq); return it.look; });
ok(s && s.emb === 'arms' && s.arms && s.arms.c === 'wolf' && s.round === 1, 'the arms are kept on the shield: ' + JSON.stringify(s));
ok(/на щите — герб двора/.test(await page.evaluate(() => G.DR.say(G.UI.st.pc))), 'the master hears of the arms');
// the wardrobe has the way in
await page.evaluate(() => { G.UI.closeModals(); G.UI.wardrobe(); }); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('.modal #wdForge')), 'the wardrobe opens «Облик снаряжения»');
// the wilds: no craftsman
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; st.region = G.MAP.NODES.mire.entry; G.MAP.ensure(st); G.UI.forge(); }); await sleep(250);
await click('.modal.forgem [data-fg-k="gold"]');
t = await txt('.modal.forgem');
ok(/глуши нет ни кузнеца/.test(t) && await page.evaluate(() => document.querySelector('.modal.forgem #fgOk').disabled), 'in the wilds the work cannot be done: ' + t.slice(0, 400));
// ================================================================ the lands grow
await newGame('kurya');
await page.evaluate(() => { const st = G.UI.st; G.RL.found(st, 'Орден Серой Розы', 'order'); const R = G.RL.get(st); R.members = 30; R.gold = 500; R.infl = 40; G.LD.claim(st, 'kurya'); G.UI.court('lands'); }); await sleep(300);
t = await txt('.modal.courtm');
ok(/🏗 Хутор · построек 0\/2/.test(t) && /Поднять до села → село/.test(t), 'the card: size and what is next: ' + t.slice(0, 300));
ok(await click('.modal.courtm [data-lddev="kurya"]') === 'ok', 'open «Развитие…»');
t = await txt('.modal.lddevm');
ok(/Развитие: Курья Слобода/.test(t) && /Рост/.test(t) && /Поднять до села/.test(t) && /Нужно: порядок 5\+/.test(t) && /1 постройка/.test(t), 'the land\'s sheet: grow and what it needs');
ok(/Постройки/.test(t) && /Частокол/.test(t) && /Мельница и амбары/.test(t) && /олько в селе и больше/.test(t), 'buildings with prices and why not: ' + t.slice(300, 900));
ok(/Уклад/.test(t) && /Торговля/.test(t) && /Благочестие/.test(t), 'the ways of life');
ok(await page.evaluate(() => document.querySelector('.modal.lddevm [data-ldgrowgo]').disabled), 'growing waits for a building');
ok(await fits('.modal.lddevm'), 'the land\'s sheet fits 360 px');
await click('.modal.lddevm [data-ldbuild="mill"]');
let q = await yes(); ok(/Строить: мельница и амбары\? Из казны — 25 зол\., 3 дня/.test(q), 'confirm: ' + q);
t = await txt('.modal.lddevm');
ok(/Идёт работа: Мельница и амбары · готово к дню 4/.test(t) && /Остановить \(вернётся 12 зол\.\)/.test(t), 'the work is on: ' + t.slice(0, 260));
ok(await page.evaluate(() => [...document.querySelectorAll('.modal.lddevm [data-ldbuild]')].every(b => b.disabled)), 'one work at a time');
ok(await page.evaluate(() => document.querySelector('.modal.lddevm') === [...document.querySelectorAll('.modal')].pop()), 'the land\'s sheet stays on top of the court');
await click('.modal.lddevm [data-ldway="trade"]');
ok(await page.evaluate(() => G.LD.way(G.UI.st, 'kurya') === 'trade'), 'the way of life: trade');
await days(3);
await page.evaluate(() => G.UI.ldDev('kurya')); await sleep(250);
t = await txt('.modal.lddevm');
ok(/Мельница и амбары ✓ построено/.test(t), 'the mill stands');
await click('.modal.lddevm [data-ldgrowgo]'); q = await yes(); ok(/Поднять до села\? Из казны — 50 зол\., работа на 5 дней/.test(q), 'confirm the growth: ' + q);
await days(5);
await page.evaluate(() => { G.UI.closeModals(); G.UI.court('lands'); }); await sleep(250);
t = await txt('.modal.courtm');
ok(/🏗 Село · построек 1\/3/.test(t) && /прежде хутор/.test(t), 'Курья Слобода is a village now');
ok(await page.evaluate(() => G.MAP.NODES.kurya.type === 'village' && /село/.test(G.PR.context(G.UI.st))), 'the world and the master know');
// ruins rebuilt with a name
await page.evaluate(() => { const st = G.UI.st; st.region = G.MAP.NODES.ogneslav.entry; G.MAP.ensure(st); G.LD.claim(st, 'ogneslav'); G.UI.closeModals(); G.UI.ldDev('ogneslav'); }); await sleep(250);
t = await txt('.modal.lddevm');
ok(/Отстроить из руин/.test(t) && /Среди руин строить не для кого/.test(t) && await page.evaluate(() => document.querySelector('#ldNewName').value === 'Огнеславль'), 'ruins: rebuild first, a name is offered');
await page.evaluate(() => { const i = document.querySelector('#ldNewName'); i.value = 'Новоогнищ'; i.dispatchEvent(new Event('input')); });
await click('.modal.lddevm [data-ldgrowgo]'); q = await yes(); ok(/Отстроить из руин «Новоогнищ»\? Из казны — 60 зол\./.test(q), 'confirm the rebuilding: ' + q);
await page.screenshot({ path: root + '/logs/v0913_dev.png' });
await days(6);
s = await page.evaluate(() => { const st = G.UI.st; G.UI.closeModals(); G.UI.map(); return { n: G.MAP.NODES.ogneslav.name, ty: G.MAP.NODES.ogneslav.type }; }); await sleep(500);
ok(s.n === 'Новоогнищ' && s.ty === 'hamlet', 'the ruins are a hamlet named «Новоогнищ»: ' + JSON.stringify(s));
ok(await page.evaluate(() => /Новоогнищ/.test(document.body.innerHTML)), 'the map shows the new name');
const info = await page.evaluate(() => G.UI.mapInfo(G.UI.st, 'ogneslav'));
ok(/прежде — Башня Огнеслава \(руины\)/.test(info), 'the place sheet tells what it was');
// the land's forge
await page.evaluate(() => { const st = G.UI.st, x = G.LD.dev(st, 'kurya', true); x.b.smithy = 1; st.region = G.MAP.NODES.kurya.entry; G.MAP.ensure(st); G.UI.closeModals(); G.UI.forge(); }); await sleep(250);
t = await txt('.modal.forgem');
ok(/Кузня твоей земли — даром/.test(t), 'the land\'s forge works for free');
await click('.modal.forgem [data-fg-k="gold"]');
ok(/Переделать · даром/.test(await txt('.modal.forgem #fgOk')), 'free work');
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
console.log(fail ? 'V0913 BROWSER FAILED ' + fail + ' of ' + (pass + fail) : 'V0913 BROWSER OK ' + pass + ' checks');
await browser.close();
process.exit(fail ? 1 : 0);
