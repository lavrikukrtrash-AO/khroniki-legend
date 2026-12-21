// v0.6.6 browser checks: the «⚒ Ремесло» screen — the sheet button, trophies from a body (with the confirmation) and from a won
// fight, the name / type / materials form with its live preview and refusals, the finished thing (quality, rarity, price, «Надеть»),
// the item in the bag with its slot and price, selling it, «В историю» through the mock master without a double grant.
// Usage: node tests/v066.browser.mjs   (SHOTS=1 also writes previews/v066/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v066'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const clickSel = async sel => page.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel);
const idle = async () => { await sleep(200); await page.waitForFunction(() => !document.querySelector('#inp[disabled]'), { timeout: 15000 }); await sleep(350); };
const typeIn = async (sel, v) => page.evaluate((s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, sel, v);
const scrollTo = async sel => { if (SHOTS) { await page.evaluate(s => { const c = document.querySelector(s), sc = document.querySelector('.modal .scroll'); if (c && sc) sc.scrollTop = Math.max(0, c.offsetTop - 70); }, sel); await sleep(150); } };
await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false; G.MOCK.malformed = false; G.UI.noDice = true;
  const pc = G.E.newChar({ name: 'Ярина', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, 'f'); pc.gold = 120; pc.hp = pc.hpMax = 44; pc.lvl = 5; const st = G.DM.newState(pc, 4); st.region = 'gate'; G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals();
  G.DT.mark(st, { name: 'Капитан Грета Вдовья', how: '@hero', by: 'hero' }); G.UI.renderGame();
});
// ---- the sheet button
await page.evaluate(() => G.UI.sheet()); await sleep(250);
ok(await page.evaluate(() => { const b = document.querySelector('#bCraft'), f = document.querySelector('#bFw'); return !!b && !!f && b.previousElementSibling === f; }), 'sheet: «⚒ Ремесло» right after «⚑ Фракции»');
await clickSel('#bCraft'); await sleep(250);
let s = await page.evaluate(() => { const m = document.querySelector('.modal.crafting'); return m ? { t: m.textContent, troph: [...m.querySelectorAll('[data-crtake]')].map(b => b.dataset.crtake + '=' + b.textContent), mats: m.querySelectorAll('[data-crmat]').length, go: m.querySelector('#crGo').disabled, w: m.scrollWidth } : null; });
ok(s && /Работ сегодня: 0\/3/.test(s.t) && s.mats >= 5, 'the screen opens: the form and the bag as materials');
ok(s && s.troph.some(x => /^npc:.*:skull=череп$/.test(x)) && s.troph.some(x => /:skin=кожа$/.test(x)) && !s.troph.some(x => /(влагал|груд|член|генитал|сосок)/.test(x)), 'trophies from Грета\'s body, nothing intimate: ' + (s && s.troph.length));
ok(s && /Интимные части тел и останки детей мастерская не берёт/.test(s.t), 'the screen says what it never takes');
ok(s && s.go === true && /Назови вещь/.test(s.t), 'nothing named: «Создать» is off');
ok(s && s.w <= 360, 'fits 360 px: ' + (s && s.w));
await shot('01_craft_empty');
// ---- take the skull (asks first)
await page.evaluate(() => { const b = [...document.querySelectorAll('[data-crtake]')].find(x => /:skull$/.test(x.dataset.crtake)); b.click(); }); await sleep(250);
s = await page.evaluate(() => (document.querySelector('.modal.cfm') || {}).textContent || '');
ok(/Взять с тела: Капитан Грета Вдовья — череп\? Это осквернение: скверна \+2, «Псы Вдовы» не простят/.test(s), 'taking from a body asks first: ' + s.slice(0, 120));
await clickSel('.modal.cfm #bYes'); await sleep(300);
s = await page.evaluate(() => { const m = document.querySelector('.modal.crafting'); const on = [...m.querySelectorAll('[data-crmat]')].filter(b => b.checked).map(b => b.closest('label').textContent); return { on, rep: G.UI.st.rep.widows, corr: G.DK.hero(G.UI.st.pc).corr, skull: m.querySelectorAll('[data-crtake$=":skull"]').length, head: m.querySelectorAll('[data-crtake$=":head"]').length }; });
ok(s.on.length === 1 && /Череп \(Капитан Грета Вдовья\)/.test(s.on[0]) && /трофей/.test(s.on[0]), 'the skull is in the bag and already chosen: ' + s.on.join());
ok(s.rep === -3 && s.corr === 2 && s.skull === 0 && s.head === 0, 'consequences: Псы Вдовы −1 more (−2 already for killing their captain), скверна 2; no second skull or head from her: ' + JSON.stringify(s));
// ---- name it; the preview
await typeIn('#crName', 'Шлем из черепа Греты Вдовьей'); await typeIn('#crDesc', 'Череп капитана, окованный чёрным железом.'); await sleep(150);
s = await page.evaluate(() => { const m = document.querySelector('.modal.crafting'); return { p: m.querySelector('[data-crprev]').textContent, go: m.querySelector('#crGo').disabled }; });
ok(/Выйдет: шлем/.test(s.p) && /кузнечное дело — d20 \+\d/.test(s.p) && /Шансы: добротно \d+% · тонко \d+% · шедевр \d+% · легенда \d+%/.test(s.p) && /Предел бонуса: \+2/.test(s.p), 'preview: helmet, the craft and its bonus, chances, bonus cap +2: ' + s.p.slice(0, 200));
ok(/Свойства от материалов: преимущество: Запугивание; преимущество на спасброски от страха/.test(s.p) && /Из человеческих останков/.test(s.p) && s.go === false, 'preview: properties from the skull, the warning, «Создать» on');
await scrollTo('[data-crprev]'); await shot('02_craft_preview');
// ---- refusals
await typeIn('#crName', 'Доспех с влагалищем по центру'); await sleep(120);
s = await page.evaluate(() => { const m = document.querySelector('.modal.crafting'); return { why: (m.querySelector('[data-crwhy]') || {}).textContent || '', go: m.querySelector('#crGo').disabled }; });
ok(/без интимных частей тел/.test(s.why) && s.go, 'an intimate part in the name: refused, «Создать» off: ' + s.why);
await typeIn('#crName', 'Ожерелье из детских костей'); await sleep(120);
ok(await page.evaluate(() => /никаких останков детей/.test((document.querySelector('[data-crwhy]') || {}).textContent || '')), 'children\'s remains: refused');
await typeIn('#crName', 'Шлем из черепа Греты Вдовьей'); await sleep(120);
// ---- make it
await page.evaluate(() => { G.CF.d20 = () => 16; }); const ac0 = await page.evaluate(() => G.E.ac(G.UI.st.pc));
await clickSel('#crGo'); await sleep(500);
s = await page.evaluate(() => { const d = document.querySelector('[data-crdone]'); return d ? { t: d.textContent, wear: !!document.querySelector('#crWear'), inv: G.UI.st.pc.inv.filter(i => i.cr).map(i => i.mname + '|' + i.rarity + '|' + i.cr.val), skull: G.UI.st.pc.inv.some(i => i.tr) } : null; });
ok(s && /Шлем из черепа Греты Вдовьей \+2/.test(s.t) && /очень редкий/.test(s.t) && /легендарная работа/.test(s.t) && /цена \d+ зол\./.test(s.t) && /🎲 16 \+\d+ = \d+/.test(s.t), 'the finished thing: name +2, very rare, quality, price, the roll: ' + (s && s.t.slice(0, 160)));
ok(s && /Защита: \+2 к КД/.test(s.t) && /Слот: голова/.test(s.t) && /Преимущество на проверки: Запугивание/.test(s.t) && s.wear && !s.skull && s.inv.length === 1, 'its lines, «Надеть», the skull used up: ' + JSON.stringify(s && s.inv));
await shot('03_craft_done');
await clickSel('#crWear'); await sleep(250);
s = await page.evaluate(() => ({ ac: G.E.ac(G.UI.st.pc), slot: (G.UI.st.pc.inv.find(i => i.cr) || {}).slot, story: [...document.querySelectorAll('#story .sys, #story p, #story div')].map(e => e.textContent).filter(t => /⚒ Создано/.test(t)).length }));
ok(s.ac === ac0 + 2 && s.slot === 'head', '«Надеть»: on the head, AC +2: ' + ac0 + ' → ' + s.ac);
ok(s.story >= 1, 'the story shows «⚒ Создано: …»');
// ---- the bag
await page.evaluate(() => G.UI.sheet()); await sleep(250);
s = await page.evaluate(() => [...document.querySelectorAll('.modal tr')].filter(r => /Шлем из черепа/.test(r.textContent)).map(r => r.textContent).join(' || '));
ok(/Голова/.test(s) && /очень редкий/.test(s) && /КД \+2/.test(s) && /цена \d+ зол\./.test(s), 'the bag: slot «Голова», rarity, AC, price: ' + s.slice(0, 160));
await page.evaluate(() => { const r = [...document.querySelectorAll('.modal tr')].filter(r => /Шлем из черепа/.test(r.textContent)).pop(); r.scrollIntoView({ block: 'center' }); }); await sleep(120); await shot('04_sheet_bag');
// ---- selling: ordinary merchant pays half for a thing of human remains
s = await page.evaluate(() => { const st = G.UI.st, it = st.pc.inv.find(i => i.cr); return { v: G.IS.value(it), p: G.TR.sellPrice(st, 'dorota', it), why: G.TR.canSell(st, 'dorota', it) }; });
ok(!s.why && s.p > 0 && s.p <= Math.floor(s.v / 4) + 1, 'it sells, at half price for human remains: value ' + s.v + ', Дорота pays ' + s.p);
// ---- trophies from a won fight
await page.evaluate(() => { const st = G.UI.st; st.region = 'olkhovka'; G.UI.closeModals(); G.C.start(st, ['wolf', 'dire_wolf']); st.combat.enemies.forEach(e => { e.hp = 0; e.dead = true; }); st.combat.result = 'victory'; st.combat.over = true; G.C.finish(st); G.UI.renderGame(); G.UI.craft(); }); await sleep(300);
s = await page.evaluate(() => [...document.querySelectorAll('[data-crtake^="mon:"]')].map(b => b.dataset.crtake));
ok(s.indexOf('mon:dire_wolf:шкура') >= 0 && s.indexOf('mon:wolf:клыки') >= 0, 'beasts of the last fight give trophies: ' + s.join());
await page.evaluate(() => document.querySelector('[data-crtake="mon:dire_wolf:шкура"]').click()); await sleep(300);
ok(await page.evaluate(() => !document.querySelector('.modal.cfm') && G.UI.st.pc.inv.some(i => i.tr && /Шкура/.test(i.name))), 'a beast\'s hide is taken at once (no confirmation)');
await page.evaluate(() => { document.querySelector('#crType').value = 'cloak'; document.querySelector('#crType').dispatchEvent(new Event('change')); }); await sleep(250);
await typeIn('#crName', 'Плащ из шкуры волкодлака'); await sleep(120);
s = await page.evaluate(() => document.querySelector('[data-crprev]').textContent);
ok(/Выйдет: плащ/.test(s) && /преимущество: Внимательность/.test(s), 'chosen type «Плащ»: the preview follows: ' + s.slice(0, 120));
await scrollTo('[data-crtake]'); await shot('05_craft_trophies');
await page.evaluate(() => { G.CF.d20 = () => 2; }); await clickSel('#crGo'); await sleep(400);
s = await page.evaluate(() => (document.querySelector('[data-crdone]') || {}).textContent || '');
ok(/Плащ из шкуры волкодлака/.test(s) && /грубая работа/.test(s) && /обычный/.test(s), 'a bad roll: crude work, common: ' + s.slice(0, 100));
// ---- «В историю» through the mock master: no second helmet
await clickSel('#crTell'); await idle();
s = await page.evaluate(() => ({ n: G.UI.st.pc.inv.filter(i => /Плащ из шкуры/.test(G.N.itemName(i))).length, pl: G.UI.st.log.filter(e => e.t === 'pl').pop().s }));
ok(s.n === 1 && /Заканчиваю работу над «Плащ из шкуры волкодлака»/.test(s.pl), '«В историю» sends the line; the thing is not granted twice');
// ---- the day's limit
s = await page.evaluate(() => { G.UI.craft(); const st = G.UI.st; return G.CF.day(st).n; });
ok(s === 2, 'two works done today');
ok(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log((fail ? 'FAILED ' : 'V066 BROWSER OK ') + pass + (fail ? ' passed, ' + fail + ' failed' : ''));
process.exit(fail ? 1 : 0);
