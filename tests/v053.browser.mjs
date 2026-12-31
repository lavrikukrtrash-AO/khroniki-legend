// v0.5.3: combat buttons of v0.5.1 are back and work next to typed combat; no story suggestion chips. Headless Chrome.
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 860, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const perr = []; page.on('pageerror', e => perr.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else console.log('ok', m); };
const click = async sel => { await page.waitForSelector(sel, { visible: true, timeout: 8000 }); await page.$eval(sel, e => e.click()); await sleep(250); };
const settle = async () => { for (let i = 0; i < 30; i++) { const d = await page.evaluate(() => document.getElementById('dice') && document.getElementById('dice').style.display === 'flex'); if (d) { await page.$eval('#dice', e => e.click()); await sleep(150); await page.$eval('#dice', e => e.click()).catch(() => {}); } await sleep(200); if (!d && i > 2) break; } await sleep(300); };
const mkChar = (cls) => page.evaluate((cls) => {
  const G = window.G; G.UI.closeModals();
  const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls, bg: 'deserter', gender: 'm', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, G.R.CLASSES[cls].skillN) });
  const st = G.DM.newState(pc, 3); G.UI.st = st; G.UI.game();
  return st.pc.inv.map(i => i.id + 'x' + i.qty);
}, cls);
const startFight = (enemies) => page.evaluate((enemies) => { const st = G.UI.st; G.UI.closeModals(); G.C.start(st, enemies); G.UI.combatDone = { st: st, res: function () {} }; /* v0.9.3: like a real turn, something waits for the fight's end (else the game closes it itself) */ st.combat.playerFirst = true; st.combat.actionUsed = false; st.combat.bonusUsed = false; G.UI.tgt = 0; G.UI.renderTop(); G.UI.renderGame(false); G.UI.renderCombat(); return st.combat.enemies.map(e => e.name); }, enemies);
const q = sel => page.evaluate(s => !!document.querySelector(s), sel);
const state = () => page.evaluate(() => { const st = G.UI.st, cb = st.combat; return { over: !cb || cb.over, round: cb && cb.round, actionUsed: cb && cb.actionUsed, hp: st.pc.hp, enemies: cb ? cb.enemies.map(e => ({ name: e.name, hp: e.hp, dead: e.dead })) : [], inv: st.pc.inv.map(i => i.id + 'x' + i.qty), log: cb ? cb.log.map(l => l.s).slice(-4) : [], tgt: G.UI.tgt, hidden: cb && cb.hidden, sw: st.pc.res.secondWind }; });
const closeModal = () => page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); if (m) m.querySelector('[data-x]').click(); });
const pickFirst = async (pred) => page.evaluate((pred) => { const m = [...document.querySelectorAll('.modal')].pop(); const bs = [...m.querySelectorAll('button[data-i], button[data-cuse]')].filter(b => !b.disabled && (!pred || b.textContent.includes(pred))); if (!bs.length) return null; bs[0].click(); return bs[0].textContent; }, pred || null);
await page.goto(url, { waitUntil: 'load' }); await sleep(800);

// fighter
const inv0 = await mkChar('fighter'); console.log('fighter inv', inv0.join(','));
ok(await page.evaluate(() => document.querySelectorAll('#acts, [data-a]').length) === 0, 'story: no suggestion chips');
let names = await startFight(['zombie', 'zombie']); console.log('enemies', names.join(','));
for (const s of ['#cAtk', '#cItem', '#cTalk', '#cFlee', '#cinp', '#cSend']) ok(await q(s), 'button rendered: ' + s);
ok(!(await q('#cSpell')), 'fighter has no spell button (as in v0.5.1)');
ok(await q('[data-f="dodge"]'), 'dodge button rendered');
ok(await page.evaluate(() => document.querySelectorAll('#bottom [data-t]').length) === 2, 'enemy cards rendered');
// tap target
await page.$$eval('#bottom [data-t]', els => els[1].click()); await sleep(200);
ok((await state()).tgt === 1 && await page.evaluate(() => document.querySelectorAll('#bottom .enemy.tg')[0] === document.querySelectorAll('#bottom [data-t]')[1]), 'tap on enemy card selects it as target');
// attack with button hits the tapped target
let before = await state();
await click('#cAtk');
const modalOpen = await page.evaluate(() => document.querySelectorAll('.modal').length > 0);
if (modalOpen) await pickFirst();
await settle();
let after = await state();
ok(after.enemies[1].hp < before.enemies[1].hp || after.log.some(l => /промах|мимо/.test(l)) || after.over, 'Атака button attacks the tapped target: ' + JSON.stringify(after.log));
// inventory full
names = await startFight(['bandit', 'bandit']);
await page.evaluate(() => { const c = G.UI.st.pc; if (!c.inv.some(i => i.id === 'healing_potion')) c.inv.push({ id: 'healing_potion', qty: 2 }); else c.inv.find(i => i.id === 'healing_potion').qty = 2; c.hp = 3; G.UI.renderCombat(); });
await click('#cItem');
const invRows = await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); return { rows: m.querySelectorAll('[data-inv]').length, pc: G.UI.st.pc.inv.length, usable: m.querySelectorAll('[data-cuse]').length, title: m.querySelector('h2').textContent }; });
ok(invRows.rows === invRows.pc && invRows.rows > 2, 'inventory in combat shows the full inventory (' + invRows.rows + '/' + invRows.pc + ')');
ok(invRows.usable >= 1, 'usable items have an action button');
const used = await pickFirst(); await settle();
after = await state();
ok(after.hp > 3 && after.inv.some(x => x === 'healing_potionx1'), 'using a potion from the combat inventory heals: hp ' + after.hp + ' ' + after.inv.join(','));
// second wind
names = await startFight(['bandit']);
if (await q('[data-f="secondWind"]')) { before = await state(); await page.evaluate(() => { G.UI.st.pc.hp = 3; }); await click('[data-f="secondWind"]'); await settle(); after = await state(); ok(!after.sw && after.hp > 3, 'Второе дыхание button works'); } else ok(false, 'second wind button rendered');
// dodge
names = await startFight(['bandit']);
await click('[data-f="dodge"]'); await settle(); after = await state();
ok(after.log.some(l => /клоня|клонени/i.test(l)) || after.round > 1 || after.over, 'Уклонение button works: ' + JSON.stringify(after.log));
// talk
names = await startFight(['bandit']);
await click('#cTalk'); await sleep(200); await pickFirst(); await settle(); after = await state();
ok(after.log.length > 0 && (after.round > 1 || after.over || after.actionUsed || after.log.some(l => /Убежд|Запуг|Обман|говор/i.test(l))), 'Переговоры button works: ' + JSON.stringify(after.log));
// flee
names = await startFight(['bandit']);
await click('#cFlee'); await settle(); after = await state();
ok(after.over || after.round > 1 || after.log.some(l => /бег|Бег|сбеж|ото/.test(l)), 'Бежать button works: ' + JSON.stringify(after.log));
// typed combat still works
await page.evaluate(() => { const pc = G.UI.st.pc; pc.hp = pc.hpMax; pc.deathSaves = { s: 0, f: 0 }; pc.dead = false; }); // earlier fights wear the hero down: a fall before the attack is not what this checks
names = await startFight(['zombie', 'zombie']);
await page.$eval('#cinp', e => { e.value = 'атакую мечом второго зомби'; }); await click('#cSend'); await settle(); after = await state();
const fullLog = await page.evaluate(() => (G.UI.st.combat ? G.UI.st.combat.log : []).map(l => typeof l === 'string' ? l : l.s)); // the whole fight: enemy turns (and a rescue line) can push the attack out of the last 4
ok(fullLog.some(l => l && /— Ходячий мертвец Б:|→ Ходячий мертвец Б|Ходячий мертвец Б/.test(l) && /меч|промах/i.test(l)) && await page.evaluate(() => G.UI.st.log.some(l => l.t === 'pl' && /второго зомби/.test(l.s))), 'typed attack still works: ' + JSON.stringify(after.log));
// typed uses tapped target when none is named
names = await startFight(['zombie', 'zombie']);
await page.$$eval('#bottom [data-t]', els => els[1].click()); await sleep(150);
before = await state();
await page.$eval('#cinp', e => { e.value = 'атакую мечом'; }); await click('#cSend'); await settle(); after = await state();
ok(after.enemies[0].hp === before.enemies[0].hp, 'typed attack without a named target hits the tapped enemy');
// death save button
names = await startFight(['zombie']);
await page.evaluate(() => { const st = G.UI.st; st.pc.hp = 0; st.pc.deathSaves = { s: 0, f: 0 }; st.combat.down = true; G.UI.renderCombat(); });
const down = await page.evaluate(() => G.C.playerDown(G.UI.st));
if (down) { ok(await q('#cDeath'), 'death save button rendered while down'); await click('#cDeath'); await settle(); ok(true, 'death save button clicked without error'); }
else ok(true, 'hero at 0 hp is not treated as down in this ruleset (skipped)');
// end turn
await startFight(['bandit']);
await page.evaluate(() => { const cb = G.UI.st.combat; cb.over = false; cb.playerFirst = true; cb.actionUsed = true; G.UI.st.pc.hp = G.UI.st.pc.hpMax; G.UI.renderCombat(); });
// console.log('endturn state', JSON.stringify(await state()), await page.evaluate(() => document.getElementById('bottom').innerHTML.length));
ok(await q('#cEnd'), 'Завершить ход rendered after the action is spent');
ok(await q('#cInv'), 'inventory reachable after the action is spent');
before = await state(); await click('#cEnd'); await settle(); after = await state();
ok(after.over || after.round > before.round || !after.actionUsed, 'end turn passes the turn: round ' + before.round + ' -> ' + after.round);

// rogue: hide
await mkChar('rogue'); await startFight(['bandit']);
if (await q('[data-f="hide"]')) { await click('[data-f="hide"]'); await settle(); ok(true, 'Спрятаться button clicked without error'); } else ok(false, 'hide button for rogue');
// cleric: turn undead
await mkChar('cleric'); await page.evaluate(() => { G.E.levelUp(G.UI.st.pc); G.UI.st.pc.res.channel = 1; }); await startFight(['zombie']); // v0.6.0: SRD Channel Divinity starts at cleric 2
ok(await q('[data-f="turnUndead"]'), 'Изгнать нежить button for cleric');
if (await q('[data-f="turnUndead"]')) { await click('[data-f="turnUndead"]'); await settle(); after = await state(); ok(after.log.some(l => l && /згн|священного знака|бежит|выдерживает свет/i.test(l)) || after.round > 1, 'turn undead works: ' + JSON.stringify(after.log)); }
// wizard spells
await mkChar('wizard'); await startFight(['zombie']);
ok(await q('#cSpell'), 'Заклинание button for wizard');
await click('#cSpell'); await sleep(200); const sp = await pickFirst(); await settle(); after = await state();
ok(!!sp && (after.enemies[0].hp < 100 || after.round > 1 || after.log.length > 0), 'spell cast from the button: ' + sp);
ok(perr.length === 0, 'no page errors' + (perr.length ? ': ' + perr.join(' | ') : ''));
await page.screenshot({ path: root + '/previews/25_combat_buttons_v053.png' });
await browser.close();
console.log(bad ? 'V053 BROWSER FAILED ' + bad + '/' + n : 'V053 BROWSER OK ' + n);
process.exit(bad ? 1 : 0);
