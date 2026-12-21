// Headless Chrome: smoke + screenshots (mock DM). Usage: node tests/previews.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 860, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = async n => { await page.screenshot({ path: root + '/previews/' + n + '.png' }); console.log('shot', n); };
const click = async sel => { await page.waitForSelector(sel, { visible: true, timeout: 8000 }); await page.$eval(sel, e => e.click()); await sleep(250); };
await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await shot('01_title');
await click('#bNew');
await click('[data-race="tiefling"]'); await shot('02_create_race'); await click('#next');
await click('[data-cls="warlock"]'); await shot('03_create_class'); await click('#next');
await sleep(200); await shot('04_create_stats'); await click('#next');
await click('[data-bg="scribe"]'); await click('#next');
await click('[data-al="cn"]'); await shot('04b_create_align'); await click('#next');
for (let i = 0; i < 2; i++) { await page.evaluate((i) => document.querySelectorAll('[data-sk]')[i * 2].click(), i); await sleep(150); }
await click('#next'); await click('[data-lk-g="f"]'); await click('[data-lk-f="hairColor"][data-lk-v="white"]'); await click('[data-lk-f="marks"][data-lk-v="scar_brow"]'); await shot('04c_create_look'); await click('#next');
await shot('05_create_name');
await page.$eval('#nm', e => { e.value = 'Мора'; }); await click('#next');
await page.waitForSelector('#story', { timeout: 8000 }); await sleep(600);
await shot('06_story_opening');
const say = async t => { await page.$eval('#inp', (e, t) => { e.value = t; }, t); await page.$eval('#bSend', e => e.click()); };
await say('крадусь вдоль стены к сточной трубе, пока наёмники заняты телегой');
await page.waitForSelector('#rollcard #bRoll', { timeout: 9000 }); await sleep(300); await shot('06b_roll_card'); await page.$eval('#bRoll', e => e.click());
await page.waitForFunction(() => document.getElementById('dice').style.display === 'flex', { timeout: 8000 }); await sleep(1500);
await shot('07_dice_roll');
await page.waitForFunction(() => document.getElementById('dice').style.display !== 'flex', { timeout: 9000 }); await sleep(900);
await page.waitForFunction(() => !document.querySelector('#inp[disabled]'), { timeout: 9000 });
await shot('08_story_after_roll');
await click('#tAv'); await sleep(300); await shot('09_character_sheet'); await page.$eval('.modal [data-x]', e => e.click()); await sleep(200);
await click('#bJour'); await sleep(300); await shot('10_journal'); await page.$eval('.modal [data-x]', e => e.click()); await sleep(200);
await say('атакую мародёра, который тянет руку к моему кошельку');
await page.waitForSelector('#cinp', { visible: true, timeout: 9000 }); await sleep(300);
const optsLeft = await page.evaluate(() => document.querySelectorAll('#acts, #acts button, [data-a]').length); if (optsLeft) errors.push('suggestion buttons rendered: ' + optsLeft);
const cbBtns = await page.evaluate(() => ['#cAtk', '#cSpell', '#cItem', '#cTalk', '#cFlee', '#cinp', '#cSend'].filter(s => !document.querySelector(s))); if (cbBtns.length) errors.push('combat controls missing: ' + cbBtns.join(','));
const nEn = await page.evaluate(() => document.querySelectorAll('#bottom [data-t]').length);
if (nEn > 1) { await page.$$eval('#bottom [data-t]', els => els[1].click()); await sleep(200); const tg = await page.evaluate(() => G.UI.tgt); if (tg !== 1) errors.push('tap-target failed: ' + tg); }
await page.$eval('#cItem', e => e.click()); await sleep(300);
const inv = await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); return m ? { rows: m.querySelectorAll('[data-inv]').length, pc: G.UI.st.pc.inv.length } : null; });
console.log('combat inventory', JSON.stringify(inv)); if (!inv || inv.rows !== inv.pc) errors.push('combat inventory not full: ' + JSON.stringify(inv));
await shot('11b_combat_inventory');
await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); if (m) { const x = m.querySelector('[data-x]'); if (x) x.click(); else m.remove(); } }); await sleep(200);
await page.$eval('#cSpell', e => e.click()); await sleep(300); await shot('11c_combat_spells');
await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); if (m) { const x = m.querySelector('[data-x]'); if (x) x.click(); else m.remove(); } }); await sleep(200);
await shot('11_combat');
// fight until over
for (let i = 0; i < 40; i++) {
  const st = await page.evaluate(() => ({ c: !!(G.UI.st.combat && !G.UI.st.combat.over), dice: document.getElementById('dice').style.display === 'flex', down: G.UI.st.pc.hp <= 0 }));
  if (!st.c) break;
  // the mock fight uses real dice; the rest of this script needs a living hero, so keep the hero standing (balance is smoke_v061's job)
  await page.evaluate(() => { const c = G.UI.st.pc; if (c.hp > 0 && c.hp < c.hpMax) c.hp = c.hpMax; });
  if (st.dice) { await page.$eval('#dice', e => e.click()); await sleep(150); await page.$eval('#dice', e => e.click()); await sleep(200); continue; }
  if (await page.$('#cinp')) { await page.$eval('#cinp', e => { e.value = 'кастую леденящее касание в мародёра'; }); await page.$eval('#cSend', e => e.click()); }
  await sleep(500);
  if (i === 1) await shot('12_combat_log');
}
await page.waitForFunction(() => !document.querySelector('#inp[disabled]') && document.getElementById('dice').style.display !== 'flex', { timeout: 15000 }).catch(() => {});
await sleep(600); await shot('13_after_combat');
// OOC + regenerate
await click('#bOoc'); await say('Как работает короткий отдых?'); await sleep(1200); await shot('14_ooc');
await click('#bOoc');
await click('#bMenu'); await click('#mAI'); await sleep(300); await shot('15_ai_settings');
await page.evaluate(() => { const sel = document.getElementById('aiP'); sel.value = 'xai'; sel.dispatchEvent(new Event('change')); }); await sleep(200);
await page.evaluate(() => { const m = document.querySelector('.modal'); m.scrollTop = 0; }); await shot('15b_ai_custom_key');
await page.$eval('.modal [data-x]', e => e.click()).catch(() => {}); await sleep(200);
await page.evaluate(() => { G.LLM.saveCfg({ preset: 'builtin', base: '', model: '', temp: 0.9 }); document.querySelectorAll('.modal').forEach(m => m.remove()); });
await click('#bMenu'); await click('#mSet'); await sleep(300); await shot('15c_settings'); await page.evaluate(() => document.querySelectorAll('.modal').forEach(m => m.remove()));
// v0.5.1: sheet appearance block + editor modal; migrated old save prompt
await page.evaluate(() => { document.querySelectorAll('.modal').forEach(m => m.remove()); G.UI.sheet(); }); await sleep(300); await shot('22_sheet_look');
await page.evaluate(() => { document.querySelectorAll('.modal').forEach(m => m.remove()); G.UI.lookEditor({ fromSheet: true }); }); await sleep(300); await shot('23_look_editor');
if (!(await page.$('#lkSave'))) errors.push('look editor: no save button');
await page.evaluate(() => { document.querySelectorAll('.modal').forEach(m => m.remove()); });
await page.evaluate(() => { const st = G.UI.st; const old = JSON.parse(JSON.stringify(st)); delete old.undo; old.v = 2; delete old.pc.gender; delete old.pc.look; localStorage.setItem('dq_save_s1', JSON.stringify(old)); G.UI.loadSlot('s1'); }); await sleep(500); await shot('24_migrated_save_prompt');
const skipOk = await page.evaluate(() => [...document.querySelectorAll('button')].some(b => /Оставить как есть/.test(b.textContent)));
if (!skipOk) errors.push('migrated save: no gender/appearance prompt');
await page.evaluate(() => { const b = document.querySelector('[data-lk-g="f"]'); if (b) b.click(); }); await sleep(200);
await page.evaluate(() => { const b = document.querySelector('#lkSave'); if (b) b.click(); }); await sleep(300);
const mg = await page.evaluate(() => ({ g: G.UI.st.pc.gender, ask: G.UI.st.askLook, look: !!G.UI.st.pc.look }));
if (mg.g !== 'f' || mg.ask) errors.push('migrated save: gender not applied ' + JSON.stringify(mg));
await page.evaluate(() => { document.querySelectorAll('.modal').forEach(m => m.remove()); });
// v0.5: sheet with alignment, journal «Путь», scene-mode bar
await page.evaluate(() => { const st = G.UI.st; st.power.followers = 120; st.power.rank = 1; st.power.titles.push({ name: 'Вожак Нижнего города', rank: 1 }); st.power.org = { name: 'Чёрные Вороны', kind: 'gang' }; st.ambition = 'захватить трон Вельмарки'; G.UI.renderTop(); G.UI.sheet(); }); await sleep(300); await shot('19_sheet_alignment');
await page.evaluate(() => { document.querySelectorAll('.modal').forEach(m => m.remove()); G.UI.journal('power'); }); await sleep(300); await shot('20_journal_path');
await page.evaluate(() => { document.querySelectorAll('.modal').forEach(m => m.remove()); const st = G.UI.st; st.scene = { e: { k: 'intimate', id: 'greta', name: 'Капитан Грета Вдовья', age: 38, paid: 0 }, n: 2, turns: [] }; st.actions = G.SC.actions(st); G.UI.renderGame(); }); await sleep(300); await shot('21_scene_mode_bar');
const hasEnd = await page.$('#bEndSc'); if (!hasEnd) errors.push('scene bar: no «Завершить» button');
await page.evaluate(() => { const st = G.UI.st; st.scene = null; st.actions = G.DM.fallbackActions(st); G.UI.renderGame(); });
// waiting message + backup marker
await page.evaluate(() => { G.UI.busy = true; G.UI.stream = ''; G.UI.wait = true; G.UI.renderGame(); }); await sleep(300); await shot('17_master_catching_breath');
await page.evaluate(() => { G.UI.busy = false; G.UI.wait = false; G.UI.stream = null; const l = G.UI.st.log.filter(x => x.t === 'dm'); l[l.length - 1].bk = 1; G.UI.renderGame(); }); await sleep(300); await shot('18_backup_dm_line');
const info = await page.evaluate(() => ({ turn: G.UI.st.turn, log: G.UI.st.log.length, hp: G.UI.st.pc.hp, ms: Object.keys(G.UI.st.milestones), calls: G.MOCK.calls }));
console.log('state', JSON.stringify(info));
// no-key screen: only reachable with a custom provider and no key; and the offline screen
const p2 = await browser.newPage(); await p2.setViewport({ width: 412, height: 860, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
p2.on('pageerror', e => errors.push('p2 pageerror: ' + e.message));
await p2.goto('file://' + root + '/index.html', { waitUntil: 'load' }); await sleep(500);
await p2.evaluate(() => { G.LLM.saveCfg({ preset: 'xai', base: '', model: '', temp: 0.9 }); G.UI.gate(function () {}); }); await sleep(400);
await p2.screenshot({ path: root + '/previews/16_need_key_custom_provider.png' }); console.log('shot 16_need_key_custom_provider');
await p2.evaluate(() => { G.LLM.saveCfg({ preset: 'builtin', base: '', model: '', temp: 0.9 }); G.LLM.online = () => false; G.UI.gate(function () {}); }); await sleep(400);
await p2.screenshot({ path: root + '/previews/16b_offline.png' }); console.log('shot 16b_offline');
await p2.evaluate(() => { localStorage.removeItem('dq_llm'); });
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'NO ERRORS');
await browser.close();
