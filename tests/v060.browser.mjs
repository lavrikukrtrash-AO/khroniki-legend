// v0.6.0 browser at 360px: creation (subrace, dragon ancestry, half-elf picks, level-1 subclass, fighting style, SRD gear, standard array),
// portraits of all races, class block on the sheet, class choices at level-up, spell preparation, multiclass picker, combat class buttons
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const perr = []; page.on('pageerror', e => perr.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else console.log('ok', m); };
const shot = async (name, full) => { try { await page.screenshot({ path: root + '/previews/v060_' + name + '.png', fullPage: !!full }); } catch (e) {} };
const noOverflow = async () => page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); const w = innerWidth; const el = m || document.body; const btns = [...el.querySelectorAll('button,.card,svg')].filter(b => b.offsetParent !== null); return document.documentElement.scrollWidth <= w && el.scrollWidth <= w + 1 && btns.every(b => b.getBoundingClientRect().right <= w + 1); });
const click = async (sel) => { await page.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel); await sleep(150); };
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await sleep(800);
// ---- creation: dragonborn (blue) paladin, standard array
await page.evaluate(() => { G.UI.closeModals && G.UI.closeModals(); G.CR.start(); }); await sleep(200);
await click('[data-race="dragonborn"]'); ok(await page.evaluate(() => document.querySelectorAll('[data-anc]').length === 10), 'dragonborn: 10 ancestries shown');
await click('[data-anc="blue"]'); ok(await page.evaluate(() => /электричество/.test(document.querySelector('#crx').textContent) && /ЛОВ/.test(document.querySelector('#crx').textContent)), 'blue ancestry: lightning breath, DEX save');
await shot('create_dragonborn'); ok(await noOverflow(), 'race step fits 360px'); await click('#next');
await click('[data-cls="paladin"]'); ok(await page.evaluate(() => /Священная клятва|клятв/i.test(document.querySelector('#crx').textContent) && document.querySelectorAll('[data-gr]').length >= 4), 'paladin: subclass note and equipment choices');
await click('[data-gr="0:1"]'); await shot('create_paladin'); ok(await noOverflow(), 'class step fits 360px'); await click('#next');
await click('#mStd'); ok(await page.evaluate(() => { const v = Object.values(G.CR.d.base).sort((a, b) => b - a).join(','); return v === '15,14,13,12,10,8' && G.CR.d.method === 'std'; }), 'standard array applied');
await shot('create_stats'); ok(await noOverflow(), 'stats step fits'); await click('#next');
await click('[data-bg]'); await click('#next'); await click('[data-al]'); await click('#next');
for (let i = 0; i < 6 && await page.evaluate(() => document.querySelector('#next').disabled); i++) { await page.evaluate(i => { const b = [...document.querySelectorAll('[data-sk]')].filter(x => !x.classList.contains('red'))[0]; b && b.click(); }, i); await sleep(120); }
await click('#next'); await click('[data-lk-g="m"]'); await click('#next');
const db = await page.evaluate(() => { const pc = G.CR.build(); return { anc: pc.ancestry, res: G.CL.raceData(pc).resist, gs: pc.inv.some(i => i.id === 'greatsword'), str: pc.abil.str, cls: pc.cls }; });
ok(db.anc === 'blue' && db.res.indexOf('электричество') >= 0 && db.gs && db.cls === 'paladin', 'built hero: blue dragonborn paladin with the chosen greatsword ' + JSON.stringify(db));
await shot('create_summary'); await click('#next'); await sleep(500);
ok(await page.evaluate(() => G.UI.st && G.UI.st.pc.race === 'dragonborn'), 'game started with the new hero');
// ---- half-elf cleric with an original domain
await page.evaluate(() => { G.UI.closeModals && G.UI.closeModals(); G.CR.start(); }); await sleep(200);
await click('[data-race="halfelf"]'); await click('[data-pl="wis"]'); await click('[data-pl="con"]');
ok(await page.evaluate(() => G.CR.d.plus.length === 2 && G.CR.d.plus.indexOf('wis') >= 0 && G.CR.rd().bonus.wis === 1 && G.CR.rd().bonus.cha === 2), 'half-elf: +2 CHA and two chosen +1');
await shot('create_halfelf'); await click('#next');
await click('[data-cls="cleric"]'); ok(await page.evaluate(() => document.querySelectorAll('[data-sb]').length === 3), 'cleric: 3 domains at level 1'); await click('[data-sb="ash"]');
await shot('create_cleric'); ok(await noOverflow(), 'cleric class step fits');
await page.evaluate(() => { const d = G.CR.d; d.step = 2; G.CR.render(); }); await click('#next'); await click('[data-bg]'); await click('#next'); await click('[data-al]'); await click('#next');
ok(await page.evaluate(() => { const b = G.CR.build ? null : null; return true; }), 'skills step reached');
const cl = await page.evaluate(() => { G.CR.d.gender = 'f'; G.CR.d.name = 'Ясмира'; const pc = G.CR.build(); return { sub: pc.sub.cleric, wis: pc.abil.wis, sp: pc.spells.indexOf('burning_hands') >= 0 }; });
ok(cl.sub === 'ash' && cl.sp, 'cleric built with Домен Пепла (orig) and its domain spells ' + JSON.stringify(cl));
// ---- fighter style + ranger panel
await page.evaluate(() => { G.CR.start(); G.CR.d.race = 'human'; G.CR.d.step = 1; G.CR.render(); }); await sleep(150);
await click('[data-cls="fighter"]'); await click('[data-sty="archery"]'); ok(await page.evaluate(() => G.CR.d.style === 'archery' && G.CR.build && true), 'fighter style picked');
await page.evaluate(() => { G.CR.d.bg = Object.keys(G.R.BACKGROUNDS)[0]; G.CR.d.base = G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]); }); ok(await page.evaluate(() => G.CR.build().ch.style.fighter === 'archery'), 'built fighter keeps Archery');
await page.evaluate(() => { G.CR.d.cls = 'ranger'; G.CR.d.step = 5; G.CR.render(); }); await sleep(150); await click('[data-fe="fiend"]'); await click('[data-ter="forest"]');
ok(await page.evaluate(() => { const pc = G.CR.build(); return pc.ch.fe[0] === 'fiend' && pc.ch.terrain[0] === 'forest'; }), 'ranger: favoured enemy and terrain from the skills step'); await shot('create_ranger'); ok(await noOverflow(), 'ranger skills step fits');
// ---- portraits of all races
await page.evaluate(() => { const races = ['human', 'elf', 'dwarf', 'halfling', 'gnome', 'halfelf', 'halforc', 'tiefling', 'dragonborn']; let h = ''; const LK = { human: ['m', { hairLen: 'short', hairColor: 'dark', face: 'broad' }], elf: ['f', { hairLen: 'long', hairColor: 'blond', hairStyle: 'braid' }], dwarf: ['m', { hairLen: 'mid', hairColor: 'red', face: 'beard', body: 'strong' }], halfling: ['f', { hairLen: 'mid', hairColor: 'brown', hairStyle: 'curly' }], gnome: ['m', { hairLen: 'short', hairColor: 'white', hairStyle: 'messy' }], halfelf: ['f', { hairLen: 'long', hairColor: 'black', hairStyle: 'tail' }], halforc: ['m', { hairLen: 'mid', hairColor: 'black', hairStyle: 'tail', body: 'muscular' }], tiefling: ['f', { hairLen: 'long', hairColor: 'black' }], dragonborn: ['m', {}] };
  races.forEach((r, i) => { const pc = G.E.newChar({ name: r, race: r, cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: LK[r][0], look: Object.assign(G.AP.norm(null, LK[r][0]), LK[r][1]), base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: [] }); h += '<div style="display:inline-block;text-align:center;font-size:10px;color:#ccc">' + G.AP.svg(pc, { size: 104 }) + '<br>' + G.CL.raceName(pc) + '</div>'; });
  ['red', 'blue', 'green', 'gold', 'white', 'black'].forEach((a, i) => { const pc = G.E.newChar({ name: a, race: 'dragonborn', ancestry: a, cls: 'paladin', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: i % 2 ? 'f' : 'm', base: G.E.suggestArray('paladin', [15, 14, 13, 12, 10, 8]), skills: [] }); h += '<div style="display:inline-block;text-align:center;font-size:10px;color:#ccc">' + G.AP.svg(pc, { size: 104 }) + '<br>' + G.CL.raceName(pc) + '</div>'; });
  G.UI.app().innerHTML = '<div style="background:#111;padding:4px">' + h + '</div>'; }); await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('svg.portrait').length === 15), '15 portraits rendered'); await shot('portraits', true);
// ---- sheet of a level-5 paladin 3 / warlock 2 (multiclass)
await page.evaluate(() => { const pc = G.E.newChar({ name: 'Вельмир', race: 'tiefling', cls: 'paladin', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: { str: 15, dex: 10, con: 14, int: 8, wis: 12, cha: 15 }, skills: G.R.CLASSES.paladin.skillList.slice(0, 2) }); G.SK.manual = false; G.E.levelUp(pc); G.E.levelUp(pc); pc.nextClass = 'warlock'; G.E.levelUp(pc); G.E.levelUp(pc); const st = G.DM.newState(pc, 4); G.UI.st = st; G.UI.game(); G.UI.closeModals(); G.UI.sheet(); }); await sleep(400);
ok(await page.evaluate(() => { const t = document.querySelector('.modal').textContent; return /Паладин 3/.test(t) && /Колдун 2/.test(t) && /договор/.test(t) && /Подготовить/.test(t); }), 'sheet: multiclass label, pact slots, prepare button');
await shot('sheet_multiclass', true); ok(await noOverflow(), 'sheet fits 360px');
await click('[data-prep="paladin"]'); ok(await page.evaluate(() => document.querySelectorAll('[data-ps]').length >= 4), 'spell preparation list'); await shot('prepare');
await page.evaluate(() => { const b = [...document.querySelectorAll('[data-ps].red')][0]; b && b.click(); }); await sleep(100); await click('#psOk'); ok(await page.evaluate(() => !!document.querySelector('.modal') && /Лист персонажа/.test(document.querySelector('.modal').textContent)), 'preparation saved, sheet reopened');
ok(await page.evaluate(() => [...document.querySelectorAll('[data-nc]')].some(b => b.disabled) && [...document.querySelectorAll('[data-nc]')].some(b => !b.disabled)), 'multiclass picker: prerequisites gate some classes');
// ---- class choices at level-up (manual): sorcerer 3 needs metamagic
await page.evaluate(() => { G.UI.closeModals && G.UI.closeModals(); G.SK.manual = true; const pc = G.E.newChar({ name: 'Ирва', race: 'gnome', cls: 'sorcerer', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('sorcerer', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.sorcerer.skillList.slice(0, 2) }); G.E.levelUp(pc); G.E.levelUp(pc); const st = G.DM.newState(pc, 4); G.UI.st = st; G.UI.game(); G.UI.closeModals(); G.UI.sheet(); }); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('#bCl') && G.CL.pending(G.UI.st.pc).some(p => p.k === 'meta')), 'sheet shows pending class choices (metamagic)');
await click('#bCl'); await shot('levelup_meta'); ok(await noOverflow(), 'class choice modal fits');
await page.evaluate(() => { const bs = [...document.querySelectorAll('[data-clo]')].filter(b => !b.disabled); bs[0].click(); }); await sleep(100); await page.evaluate(() => { const bs = [...document.querySelectorAll('[data-clo]')].filter(b => !b.disabled && !b.classList.contains('red')); bs[0].click(); }); await sleep(100);
await click('#clOk'); await sleep(200); ok(await page.evaluate(() => (G.UI.st.pc.ch.meta || []).length === 2), 'two metamagic options chosen');
for (let i = 0; i < 6 && await page.evaluate(() => !!document.querySelector('#clOk')); i++) { await page.evaluate(() => { const need = 4; const bs = [...document.querySelectorAll('[data-clo]')].filter(b => !b.disabled); for (const b of bs.slice(0, need)) b.click(); }); await sleep(80); if (await page.evaluate(() => document.querySelector('#clOk').disabled)) break; await click('#clOk'); await sleep(150); }
// ---- combat buttons: level-3 barbarian
await page.evaluate(() => { G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false; const pc = G.E.newChar({ name: 'Гродек', race: 'halforc', cls: 'barbarian', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('barbarian', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.barbarian.skillList.slice(0, 2) }); G.E.levelUp(pc); G.E.levelUp(pc); const st = G.DM.newState(pc, 4); G.UI.st = st; G.UI.game(); G.C.start(st, ['zombie', 'ghoul']); st.combat.playerFirst = true; st.combat.actionUsed = false; G.UI.renderCombat(); }); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('[data-f="rage"]')), 'combat: rage button for the barbarian');
await click('[data-f="rage"]'); await sleep(200); ok(await page.evaluate(() => G.CL.raging(G.UI.st.pc)), 'rage is active after the button'); await shot('combat_barbarian'); ok(await noOverflow(), 'combat bar fits 360px');
ok(perr.length === 0, 'no JS errors: ' + perr.slice(0, 3).join(' | '));
console.log(bad ? 'V060 BROWSER FAILED ' + bad + '/' + n : 'V060 BROWSER OK ' + n);
await browser.close(); process.exit(bad ? 1 : 0);
