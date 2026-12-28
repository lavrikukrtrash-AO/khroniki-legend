// v0.6.9 browser checks: the interactive map (zoom buttons, drag, wheel, a tap selects in place without re-opening the screen,
// the route lights up, layers on/off and remembered, the search, the place sheet with its sections and links, a road tells about
// itself, the legend, unknown places stay «?», travel still asks) and the encyclopedia (from the menu, the journal, the sheet,
// the title screen and the map; sections, filters, articles, links, «← назад», the search, a creature's engraving, a person's
// portrait); hostile markup in the hero's data is shown as text; everything fits 360 px; no page errors.
// Usage: node tests/v069.browser.mjs   (SHOTS=1 also writes previews/v069/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v069'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361);
const vb = () => page.evaluate(() => document.querySelector('#mapsvg').getAttribute('viewBox').split(' ').map(Number));

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
// the title screen has the encyclopedia too
ok(await page.evaluate(() => !!document.querySelector('#bCodexT')), 'title screen: «📚 Энциклопедия»');
await page.$eval('#bCodexT', e => e.click()); await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('.cxm .cxtile').length === G.CX.SECTIONS.length && /появятся, когда начнётся игра/.test(document.querySelector('.cxm').textContent)), 'without a game: sections, and a note about the rest');
await page.evaluate(() => { localStorage.removeItem('dq_maplayers'); G.UI._mapVB = null; G.UI.closeModals();
  G.SK.manual = false; G.UI.noDice = true; G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'wizard', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('wizard', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.wizard.skillList.slice(0, 2) });
  G.E.addItem(pc, 'rations', 3, true); const st = G.DM.newState(pc, 7); G.UI.st = st; G.UI.game(); G.UI.closeModals();
  st.met = { greta: 1, lazar: 1 }; G.DK.touch(st, 'mother'); st.dk.sects.mother.st = 'known'; G.FW.touch(st, 'widows').st = 'war';
  G.CT.addCast(st, { name: 'Агния', role: 'травница', node: 'velgrad', g: 'f' });
  // hostile markup in the hero's own data must stay text
  st.quests.evil = { title: '<img src=x onerror="window.__x=1">Злое', state: 'active', where: 'Вельград', notes: ['<b onclick="window.__x=2">x</b>'] };
  G.CT.addVenue(st, 'velgrad', '<svg onload="window.__x=3">', 'tavern');
  G.LLM.mock = () => 'Дорога тянется вдоль реки. К вечеру показывается паром Бродища.';
});
await sleep(300);
// ------------------------------------------------------------------ map
await page.$eval('#bMap', e => e.click()); await sleep(500);
ok(await page.evaluate(() => !!document.querySelector('.mapm #mapsvg') && document.querySelectorAll('.mapm .mlays [data-lay]').length >= 7 && document.querySelectorAll('.mapm .mzoom [data-z]').length === 4), 'map: svg, 7+ layer chips (v0.9.12: «Земли»), 4 zoom buttons');
let v0 = await vb(); ok(v0[2] < 1000 && v0[2] >= 230, 'opens zoomed in on the hero: ' + v0.join(' '));
ok(await page.evaluate(() => { const r = document.querySelector('#mapwrap').getBoundingClientRect(); return r.height >= 240 && r.width <= 350; }), 'a map window of a fixed height');
ok(await fits(), 'map fits 360px'); await shot('01_map');
await page.$eval('.mzoom [data-z="in"]', e => e.click()); await sleep(400);
let v1 = await vb(); ok(v1[2] < v0[2] - 20, '«+» zooms in: ' + v0[2] + ' → ' + v1[2]);
await page.$eval('.mzoom [data-z="fit"]', e => e.click()); await sleep(400);
let v2 = await vb(); ok(v2[2] >= 1000, '«⤢» shows the whole country: ' + v2[2]);
await page.$eval('.mzoom [data-z="me"]', e => e.click()); await sleep(400);
ok(await page.evaluate(() => { const b = document.querySelector('#mapsvg').getAttribute('viewBox').split(' ').map(Number), n = G.MAP.NODES[G.MAP.here(G.UI.st)]; return Math.abs(b[0] + b[2] / 2 - n.x) < 3 && Math.abs(b[1] + b[3] / 2 - n.y) < 3; }), '«◎» centres the view on the hero');
// drag with a pointer: the view moves, nothing gets selected
const box = await page.evaluate(() => { const r = document.querySelector('#mapwrap').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
let before = await vb();
await page.mouse.move(box.x + box.w / 2 + 40, box.y + box.h - 30); await page.mouse.down(); for (let i = 1; i <= 6; i++) { await page.mouse.move(box.x + box.w / 2 + 40 - i * 15, box.y + box.h - 30 - i * 8); await sleep(16); } await page.mouse.up(); await sleep(400);
let after = await vb(); ok(after[0] > before[0] + 20 && after[1] > before[1] + 10, 'dragging pans the map: ' + before.slice(0, 2).join(',') + ' → ' + after.slice(0, 2).join(','));
ok(await page.evaluate(() => !document.querySelector('#mapInfo')), 'a drag does not select a place');
await page.mouse.move(box.x + box.w / 2, box.y + box.h / 2); await page.mouse.wheel({ deltaY: 300 }); await sleep(400);
let w2 = await vb(); ok(w2[2] > after[2] + 10, 'the wheel zooms out: ' + after[2] + ' → ' + w2[2]);
// a tap selects in place
await page.evaluate(() => { document.querySelector('.mapm').__same = 1; });
const wBefore = (await vb())[2];
await page.evaluate(() => document.querySelector('.mapm [data-node="brodishche"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(400);
ok(await page.evaluate(() => document.querySelector('.mapm').__same === 1), 'tapping a place does not re-open the map screen');
ok(Math.abs((await vb())[2] - wBefore) < 1, 'the zoom stays when a place is selected');
ok(await page.evaluate(() => /Бродище/.test(document.querySelector('#mapInfo').textContent) && /1 дн\./.test(document.querySelector('#mapInfo').textContent) && /Опасность/.test(document.querySelector('#mapInfo').textContent) && !!document.querySelector('#bGo')), 'place sheet: name, days, danger, «Отправиться»');
ok(await page.evaluate(() => !!document.querySelector('#mapsvg [data-route] polyline') && document.querySelector('#maplist [data-go="brodishche"]').classList.contains('cur')), 'the route lights up; the list marks the place');
ok(await page.evaluate(() => ['Торговцы', 'Фракции', 'Дороги отсюда', 'Что тут есть'].every(t => document.querySelector('#mapInfo').textContent.indexOf(t) >= 0)), 'the sheet has merchants, factions, venues, roads');
await shot('02_selected');
// layers
ok(await page.evaluate(() => getComputedStyle(document.querySelector('#mapsvg [data-layer="danger"]')).display === 'none' && getComputedStyle(document.querySelector('#mapsvg [data-layer="quest"]')).display !== 'none'), 'default layers: danger off, quests on');
await page.$eval('[data-lay="danger"]', e => e.click()); await page.$eval('[data-lay="quest"]', e => e.click()); await sleep(200);
ok(await page.evaluate(() => getComputedStyle(document.querySelector('#mapsvg [data-layer="danger"]')).display !== 'none' && getComputedStyle(document.querySelector('#mapsvg [data-layer="quest"]')).display === 'none'), 'layer chips switch layers');
ok(await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('dq_maplayers')); return s.danger === 1 && s.quest === 0; }), 'layers remembered');
await page.$eval('[data-lay="trade"]', e => e.click()); await page.$eval('[data-lay="fact"]', e => e.click()); await sleep(200);
ok(await page.evaluate(() => document.querySelectorAll('#mapsvg [data-layer="trade"]').length >= 3 && document.querySelectorAll('#mapsvg [data-layer="fact"] g').length >= 3 && getComputedStyle(document.querySelector('#mapsvg [data-layer="trade"]')).display !== 'none'), 'merchants and factions layers draw marks');
await page.$eval('.mzoom [data-z="fit"]', e => e.click()); await sleep(400); await shot('03_layers');
// roads out of the selected place select the next one
await page.evaluate(() => { const b = [...document.querySelectorAll('#mapInfo [data-pick]')].find(x => x.dataset.pick === 'velgrad'); b && b.click(); }); await sleep(500);
ok(await page.evaluate(() => document.querySelector('#mapInfo').dataset.id === 'velgrad' && /ты здесь/.test(document.querySelector('#mapInfo').textContent)), 'a road chip in the sheet selects that place');
ok(await page.evaluate(() => /Агния/.test(document.querySelector('#mapInfo').textContent) && /Грета/.test(document.querySelector('#mapInfo').textContent) && !/Ансельм/.test(document.querySelector('#mapInfo').textContent)), 'people met here, and only them');
ok(await page.evaluate(() => /Псы Вдовы · война/.test(document.querySelector('#mapInfo').textContent)), 'a faction at war is marked');
// a road tells about itself
await page.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); document.querySelector('#mapsvg [data-road]').dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await sleep(150);
ok(await page.evaluate(() => { const t = document.querySelector('.toast'); return !!t && /дн\./.test(t.textContent) && /опасность/.test(t.textContent); }), 'tapping a road: its name, days and danger');
// search
await page.type('#mapq', 'гусь'); await sleep(200);
ok(await page.evaluate(() => { const b = document.querySelectorAll('#maplist [data-go]'); return b.length === 1 && b[0].dataset.go === 'velgrad' && /гусь/i.test(b[0].textContent); }), 'the search finds a place by a venue and says why');
await page.evaluate(() => { const q = document.querySelector('#mapq'); q.value = 'сольв'; q.dispatchEvent(new Event('input')); }); await sleep(150);
ok(await page.evaluate(() => !document.querySelector('#maplist [data-go]')), 'an unknown place is not found by its name');
await page.evaluate(() => { const q = document.querySelector('#mapq'); q.value = ''; q.dispatchEvent(new Event('input')); }); await sleep(150);
// legend; unknown places
ok(await page.evaluate(() => document.querySelectorAll('#maplegend .lg > div').length >= 15), 'a legend of the signs');
ok(await page.evaluate(() => !/Сольвыч|Злотоград/.test(document.querySelector('#mapsvg').textContent) && /ты здесь/.test(document.querySelector('#mapsvg').textContent)), 'unknown places are not named on the map');
// hostile markup
ok(await page.evaluate(() => window.__x === undefined && !document.querySelector('.mapm img, #mapInfo svg[onload], #mapInfo b[onclick]')), 'markup in the hero\'s data is not executed on the map');
// the encyclopedia from the place sheet, over the map
await page.evaluate(() => document.querySelector('#mapInfo [data-cx="places:velgrad"]').click()); await sleep(400);
ok(await page.evaluate(() => { const ms = [...document.querySelectorAll('.modal')]; return ms[ms.length - 1].classList.contains('cxm') && /Вельград/.test(document.querySelector('.cxm .cxart h2').textContent) && !!document.querySelector('.mapm'); }), '«📖 В энциклопедии» opens the article over the map');
await shot('04_place_article');
await page.evaluate(() => document.querySelector('.cxm [data-x]').click()); await sleep(200);
ok(await page.evaluate(() => !document.querySelector('.cxm') && !!document.querySelector('.mapm #mapsvg')), 'closing it returns to the map');
// people and faction chips in the sheet open their articles
for (const pre of ['people:', 'factions:']) {
  await page.evaluate((pre) => document.querySelector('#mapInfo [data-cx^="' + pre + '"]').click(), pre); await sleep(300);
  ok(await page.evaluate(() => { const h = document.querySelector('.cxm .cxart h2'); return !!h && h.textContent.length > 2; }), 'a «' + pre + '» chip of the sheet opens its article');
  await page.evaluate(() => document.querySelector('.cxm [data-x]').click()); await sleep(150);
}
// travel still asks
await page.evaluate(() => document.querySelector('.mapm [data-node="brodishche"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(300);
await page.$eval('#bGo', e => e.click()); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('.cfm #bYes') && /пайков/.test(document.querySelector('.cfm').textContent) && G.UI.st.region === 'gate'), '«Отправиться» asks first, nothing moves');
await page.$eval('.cfm #bNo', e => e.click()); await sleep(150);
// reopen: the view and the layers are remembered
const keep = await vb(); await page.evaluate(() => G.UI.closeModals()); await page.$eval('#bMap', e => e.click()); await sleep(400);
const again = await vb(); ok(Math.abs(again[2] - keep[2]) < 2 && Math.abs(again[0] - keep[0]) < 2, 'the view is remembered on reopening');
ok(await page.evaluate(() => document.querySelector('[data-lay="danger"]').classList.contains('on') && !document.querySelector('[data-lay="quest"]').classList.contains('on')), 'the layers are remembered on reopening');
await page.evaluate(() => G.UI.closeModals());
// ------------------------------------------------------------------ encyclopedia
await page.evaluate(() => G.UI.menu()); await sleep(200);
ok(await page.evaluate(() => !!document.querySelector('#mCodex')), 'menu: «📚 Энциклопедия»');
await page.$eval('#mCodex', e => e.click()); await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('.cxm .cxtile').length === G.CX.SECTIONS.length && G.CX.SECTIONS.length === 15 && !document.querySelector('.modal:not(.cxm)')), 'home: 15 sections (v0.9.14: «Королевство»), the menu closed');
ok(await fits(), 'encyclopedia fits 360px'); await shot('05_home');
await page.$eval('.cxm [data-cx="spells"]', e => e.click()); await sleep(300);
let rows = await page.evaluate(() => document.querySelectorAll('.cxm .cxrow').length); ok(rows >= 217, 'spells: every spell listed (' + rows + ')');
await page.$eval('.cxm [data-cxf="lvl=3"]', e => e.click()); await sleep(200);
ok(await page.evaluate(() => { const r = [...document.querySelectorAll('.cxm .cxrow')]; return r.length > 10 && r.every(x => /3-й круг/.test(x.textContent)); }), 'filter: 3rd circle only');
await page.$eval('.cxm [data-cxf="cls=wizard"]', e => e.click()); await sleep(200);
ok(await page.evaluate(() => [...document.querySelectorAll('.cxm .cxrow')].length >= 5 && document.querySelector('.cxm [data-cxf="cls=wizard"]').classList.contains('on') && document.querySelector('.cxm [data-cxf="lvl=3"]').classList.contains('on')), 'filters combine');
await shot('06_spells');
await page.$eval('.cxm [data-cx="spells:fireball"]', e => e.click()); await sleep(300);
ok(await page.evaluate(() => { const t = document.querySelector('.cxm .cxart').textContent; return /Огненный шар/.test(t) && /8к6/.test(t) && /половина/.test(t) && /Волшебник/.test(t); }), 'fireball: description, damage, classes');
await shot('07_fireball');
await page.$eval('.cxm [data-cxback]', e => e.click()); await sleep(200);
ok(await page.evaluate(() => document.querySelector('.cxm [data-cxf="lvl=3"]').classList.contains('on') && !!document.querySelector('.cxm [data-cx="spells:fireball"]')), '«←» returns to the filtered list');
await page.$eval('.cxm [data-cx="spells:fireball"]', e => e.click()); await sleep(200);
await page.evaluate(() => document.querySelector('.cxm [data-cx="classes:wizard"]').click()); await sleep(300);
ok(await page.evaluate(() => /Волшебник/.test(document.querySelector('.cxm .cxart h2').textContent) && document.querySelectorAll('.cxm details').length >= 5), 'a link opens the class with its features');
await page.evaluate(() => { const d = document.querySelector('.cxm details'); d.open = true; }); await shot('08_class');
// a creature's engraving
await page.evaluate(() => G.UI.codex('monsters:ghoul')); await sleep(400);
ok(await page.evaluate(() => { const c = document.querySelector('.cxm canvas[data-look]'); if (!c) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k > 1000; }), 'a creature article draws its engraving');
ok(await page.evaluate(() => /Атаки/.test(document.querySelector('.cxm').textContent) && /Где водится/.test(document.querySelector('.cxm').textContent)), 'attacks and where it lives');
await shot('09_ghoul');
// a person met, with the portrait
await page.evaluate(() => G.UI.codex('people:' + G.NP.alias(G.W.npcs.greta.name))); await sleep(400);
ok(await page.evaluate(() => !!document.querySelector('.cxm .cxpic svg') && /38 лет/.test(document.querySelector('.cxm').textContent) && !/налёт на соборную казну/.test(document.querySelector('.cxm').textContent)), 'a person: portrait and age, never the secret');
await shot('10_person');
// the global search
await page.evaluate(() => G.UI.codex('')); await sleep(200);
await page.type('.cxm #cxq', 'огненный шар'); await sleep(300);
ok(await page.evaluate(() => { const r = document.querySelector('.cxm .cxrow'); return !!r && r.dataset.cx === 'spells:fireball'; }), 'search: fireball first');
await shot('11_search');
// sects: a known sect, without its lair
await page.evaluate(() => G.UI.codex('sects:mother')); await sleep(300);
ok(await page.evaluate(() => /Знаки/.test(document.querySelector('.cxm').textContent) && !/Логово/.test(document.querySelector('.cxm').textContent)), 'a known sect without its lair');
// the hostile quest title is text
await page.evaluate(() => G.UI.codex('quests:q-evil')); await sleep(300);
ok(await page.evaluate(() => window.__x === undefined && !document.querySelector('.cxm img, .cxm b[onclick]') && /<img/.test(document.querySelector('.cxm .cxart h2').textContent)), 'markup in a quest title is shown as text');
// «Показать на карте» opens the map on that place
await page.evaluate(() => G.UI.codex('places:brodishche')); await sleep(300);
await page.evaluate(() => document.querySelector('.cxm [data-cx="map:brodishche"]').click()); await sleep(400);
ok(await page.evaluate(() => { const ms = [...document.querySelectorAll('.modal')]; return ms[ms.length - 1].classList.contains('mapm') && document.querySelector('#mapInfo').dataset.id === 'brodishche'; }), '«Показать на карте» opens the map on the place');
await page.evaluate(() => G.UI.closeModals());
// the journal and the sheet
await page.evaluate(() => G.UI.journal('quests')); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('.tabs [data-cxopen]')), 'journal: «📚 Энциклопедия» tab');
await page.$eval('.tabs [data-cxopen]', e => e.click()); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('.cxm .cxtile')), '… opens the encyclopedia');
await page.evaluate(() => G.UI.closeModals()); await page.evaluate(() => G.UI.sheet()); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('#bCodex')), 'sheet: «📚 Энциклопедия»');
await page.evaluate(() => { const ch = document.querySelector('.modal span.chip[data-cx^="spells:"]'); ch && ch.click(); }); await sleep(300);
ok(await page.evaluate(() => { const h = document.querySelector('.cxm .cxart h2'); return !!h && Object.keys(G.R.SPELLS).some(k => G.R.SPELLS[k].name === h.textContent); }), 'a spell in the sheet opens its article');
await page.evaluate(() => G.UI.closeModals());
ok(await fits(), 'everything fits 360px');
ok(!errors.length, 'no page errors: ' + errors.join(' | ').slice(0, 300));
await browser.close();
console.log(fail ? 'V069 BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V069 BROWSER OK ' + pass + ' checks, 0 failed');
process.exit(fail ? 1 : 0);
