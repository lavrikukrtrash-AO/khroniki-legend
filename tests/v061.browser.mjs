// v0.6.1 browser at 360px: zone combat UI (zone chips, action/bonus/reaction/movement/concentration/conditions row, movement and «Ещё» buttons, typed zone commands),
// fixed portraits (half-orc tusks and green-grey skin, draconic dragonborn), sheet label of the solo house rule.
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const perr = []; page.on('pageerror', e => perr.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else console.log('ok', m); };
const shot = async (name, full) => { try { await page.screenshot({ path: root + '/previews/v061_' + name + '.png', fullPage: !!full }); } catch (e) {} };
const noOverflow = async () => page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); const w = innerWidth; const el = m || document.body; const btns = [...el.querySelectorAll('button,.card,svg,.zchip,.zs')].filter(b => b.offsetParent !== null); return document.documentElement.scrollWidth <= w && el.scrollWidth <= w + 1 && btns.every(b => b.getBoundingClientRect().right <= w + 1); });
const click = async (sel) => { await page.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel); await sleep(200); };
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await sleep(800);
// ---- portraits: all races with explicit race → label mapping, half-orcs and dragonborn ancestries
const pr = await page.evaluate(() => { G.UI.closeModals && G.UI.closeModals();
  const LK = { human: ['m', { hairLen: 'short', hairColor: 'dark', face: 'broad' }], elf: ['f', { hairLen: 'long', hairColor: 'blond', hairStyle: 'braid' }], dwarf: ['m', { hairLen: 'mid', hairColor: 'red', face: 'beard', body: 'strong' }], halfling: ['f', { hairLen: 'mid', hairColor: 'brown', hairStyle: 'curly' }], gnome: ['m', { hairLen: 'short', hairColor: 'white', hairStyle: 'messy' }], halfelf: ['f', { hairLen: 'long', hairColor: 'black', hairStyle: 'tail' }], halforc: ['m', { hairLen: 'mid', hairColor: 'black', hairStyle: 'tail', body: 'muscular' }], tiefling: ['f', { hairLen: 'long', hairColor: 'black' }], dragonborn: ['m', {}] };
  const tiles = []; const add = (race, g, look, extra, label) => { const pc = G.E.newChar(Object.assign({ name: race, race, cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: g, look: Object.assign(G.AP.norm(null, g), look), base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: [] }, extra || {})); const svg = G.AP.svg(pc, { size: 78 }); tiles.push({ race: pc.race, label: label || G.R.RACES[pc.race].name, svg }); };
  Object.keys(LK).forEach(r => add(r, LK[r][0], LK[r][1]));
  add('halforc', 'f', { hairLen: 'long', hairColor: 'brown', hairStyle: 'braid' }, null, 'Полуорк (ж)'); add('halforc', 'm', { hairLen: 'short', hairColor: 'grey', face: 'beard' }, null, 'Полуорк (борода)');
  ['red', 'blue', 'green', 'gold', 'white', 'black'].forEach((a, i) => add('dragonborn', i % 2 ? 'f' : 'm', {}, { ancestry: a }, 'Драконорождённый: ' + a));
  G.UI.app().innerHTML = '<div style="background:#111;padding:4px">' + tiles.map(t => '<div class="ptile" data-race="' + t.race + '" style="display:inline-block;text-align:center;font-size:9px;line-height:1.1;color:#ccc;width:86px;vertical-align:top;margin-bottom:3px">' + t.svg + '<br><span class="plab">' + t.label + '</span></div>').join('') + '</div>';
  return tiles.map(t => ({ race: t.race, label: t.label, tusk: /data-px="[^"]*\btusks\b/.test(t.svg), dragon: /data-px="[^"]*\bdragon\b/.test(t.svg), horn: /data-px="[^"]*\bhorns\b/.test(t.svg) })); });
await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('svg.portrait').length === 17), '17 portraits rendered');
ok(pr.length === 17 && pr.every(t => t.label), 'labels present');
ok(await page.evaluate(() => [...document.querySelectorAll('.ptile')].every(d => { const lab = d.querySelector('.plab').textContent; return lab.indexOf(G.R.RACES[d.dataset.race].name) === 0; })), 'every tile label matches its race');
ok(pr.filter(t => t.race === 'halforc').length === 3 && pr.filter(t => t.race === 'halforc').every(t => t.tusk && !t.dragon), 'half-orc tiles: tusks, no dragon head');
ok(pr.filter(t => t.race === 'dragonborn').every(t => t.dragon && !t.horn && !t.tusk), 'dragonborn tiles: draconic head, no goat horns');
ok(pr.filter(t => t.race !== 'dragonborn').every(t => !t.dragon), 'no other race gets the dragon head');
await shot('portraits', true);
// ---- sheet: tiefling paladin 3 / warlock 2
await page.evaluate(() => { const pc = G.E.newChar({ name: 'Вельмир', race: 'tiefling', cls: 'paladin', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: { str: 15, dex: 10, con: 14, int: 8, wis: 12, cha: 15 }, skills: G.R.CLASSES.paladin.skillList.slice(0, 2) }); G.SK.manual = false; G.E.levelUp(pc); G.E.levelUp(pc); pc.nextClass = 'warlock'; G.E.levelUp(pc); G.E.levelUp(pc); const st = G.DM.newState(pc, 4); G.UI.st = st; G.UI.game(); G.UI.closeModals(); G.UI.sheet(); }); await sleep(300);
ok(await page.evaluate(() => { const t = document.querySelector('.modal').textContent; return !/выжившего/.test(t) && /Упрямство одиночки \(домашнее правило/.test(t) && /Тифлинг/.test(t); }), 'sheet: solo resource labelled as a house rule, no «выжившего» trait');
await shot('sheet_multiclass', true);
// ---- combat with zones: level-3 fighter vs bandit (far), zombie and ghoul (close)
await page.evaluate(() => { G.UI.closeModals && G.UI.closeModals(); const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) }); G.E.levelUp(pc); G.E.levelUp(pc);
  G.SK.manual = false; const st = G.DM.newState(pc, 4); G.UI.st = st; G.UI.game(); G.setSeed(21); G.C.start(st, ['bandit', 'zombie', 'ghoul']); const cb = st.combat; cb.playerFirst = true; cb.actionUsed = false; cb.bonusUsed = false; cb.reactUsed = false; st.pc.hp = st.pc.hpMax; st.pc.cond = []; G.ZN.init(st, {}); cb.enemies.forEach(e => { e.hp = e.max = 60; }); G.UI.tgt = 2; G.SK.manual = false; G.UI.closeModals && G.UI.closeModals(); G.UI.renderCombat(); }); await sleep(300);
const ui1 = await page.evaluate(() => ({ chips: [...document.querySelectorAll('.enemy .zchip')].map(x => x.textContent), st: (document.querySelector('#zst') || {}).textContent || '', mv: [...document.querySelectorAll('#zmv [data-z]')].map(b => b.dataset.z), atk: !!document.querySelector('#cAtk'), end: !!document.querySelector('#cinp') }));
ok(ui1.chips.filter(c => /^(вплотную|близко|далеко|очень далеко)/.test(c)).length === 3 && ui1.chips.indexOf('далеко') >= 0 && ui1.chips.indexOf('близко') >= 0, 'zone chip on each enemy: ' + ui1.chips.join(','));
ok(/Действ\.●/.test(ui1.st) && /Бонус●/.test(ui1.st) && /Реакц\.●/.test(ui1.st) && /⇆ 30\/30 фт/.test(ui1.st), 'status row: action, bonus, reaction, movement: ' + ui1.st);
ok(['approach', 'retreat', 'cover', 'more'].every(z => ui1.mv.indexOf(z) >= 0) && ui1.atk && ui1.end, 'movement row + classic buttons + typed input');
ok(await page.evaluate(() => !document.querySelector('.modal')), 'no modal over the combat bar'); ok(await noOverflow(), 'combat bar with zones fits 360px');
await click('#zmv [data-z="approach"]'); await sleep(200);
ok(await page.evaluate(() => G.UI.st.combat.enemies[2].zone === 0 && G.UI.st.combat.move === 10 && /⇆ 10\/30/.test(document.querySelector('#zst').textContent)), '«Ближе» moves to the target and spends 20 ft');
await shot('combat_zones');
await click('#zmv [data-z="more"]'); ok(await page.evaluate(() => !!document.querySelector('#zmore') && ['dash', 'disengage', 'grapple', 'shove', 'push', 'ready', 'search', 'help'].every(z => document.querySelector('#zmore [data-z="' + z + '"]'))), '«Ещё» opens Dash, Disengage, Grapple, Shove, Push, Ready, Search, Help');
ok(await noOverflow(), '«Ещё» panel fits 360px'); await shot('combat_more');
await page.evaluate(() => { const cb = G.UI.st.combat; cb.move = 30; cb.moved = 0; G.UI.zMore = false; }); await page.evaluate(() => G.UI.combatTyped('отступаю')); await sleep(400);
ok(await page.evaluate(() => { const cb = G.UI.st.combat; return cb && !cb.over && /атака по возможности|Ты отступаешь/.test(cb.log.map(l => l.s).join(' ')); }), 'typed «отступаю» = zone retreat with opportunity attacks');
await page.evaluate(() => { const cb = G.UI.st.combat; cb.actionUsed = false; G.UI.renderCombat(); }); await sleep(150);
await page.evaluate(() => G.UI.combatTyped('прячусь за колонну')); await sleep(400);
ok(await page.evaluate(() => G.UI.st.combat.pcCover >= 2 && /⛨/.test(document.querySelector('#zst').textContent)), 'typed «прячусь за колонну» → cover shown in the status row');
// ---- concentration and conditions on the status row (cleric)
await page.evaluate(() => { const pc = G.E.newChar({ name: 'Ясмира', race: 'halfelf', cls: 'cleric', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('cleric', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.cleric.skillList.slice(0, 2) }); G.E.levelUp(pc); G.E.levelUp(pc);
  const st = G.DM.newState(pc, 5); G.UI.st = st; G.UI.game(); G.C.start(st, ['skeleton', 'zombie']); const cb = st.combat; cb.playerFirst = true; cb.actionUsed = false; cb.bonusUsed = false; st.pc.hp = st.pc.hpMax; st.pc.cond = []; G.ZN.init(st, {}); st.pc.slots = st.pc.slotsMax.slice(); G.C.cast(st, 'bless'); cb.actionUsed = false; G.E.addCond(st.pc, 'poisoned'); G.SK.manual = false; G.UI.closeModals && G.UI.closeModals(); G.UI.renderCombat(); }); await sleep(300);
ok(await page.evaluate(() => /◎ Благословение/.test(document.querySelector('#zst').textContent) && /Отравлен/.test(document.querySelector('#zst').textContent)), 'status row shows concentration and conditions');
ok(await noOverflow(), 'cleric combat bar fits 360px'); await shot('combat_conc');
// ---- reaction toggles in «Ещё» for a wizard with Shield
await page.evaluate(() => { const pc = G.E.newChar({ name: 'Ирва', race: 'gnome', cls: 'wizard', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('wizard', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.wizard.skillList.slice(0, 2) }); G.E.levelUp(pc); G.E.levelUp(pc); if (pc.spells.indexOf('shield') < 0) pc.spells.push('shield');
  const st = G.DM.newState(pc, 6); G.UI.st = st; G.UI.game(); G.C.start(st, ['court_mage']); const cb = st.combat; cb.playerFirst = true; cb.actionUsed = false; st.pc.hp = st.pc.hpMax; G.ZN.init(st, {}); G.UI.zMore = true; G.SK.manual = false; G.UI.closeModals && G.UI.closeModals(); G.UI.renderCombat(); }); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('#zmore [data-z="auto"][data-k="shield"]')), 'Shield auto-reaction toggle shown');
await click('#zmore [data-z="auto"][data-k="shield"]'); ok(await page.evaluate(() => G.UI.st.combat.auto.shield === false), 'toggle switches the Shield reaction off');
ok(await noOverflow(), 'wizard «Ещё» panel fits 360px'); await shot('combat_wizard');
ok(perr.length === 0, 'no JS errors: ' + perr.slice(0, 3).join(' | '));
console.log(bad ? 'V061 BROWSER FAILED ' + bad + '/' + n : 'V061 BROWSER OK ' + n);
await browser.close(); process.exit(bad ? 1 : 0);
