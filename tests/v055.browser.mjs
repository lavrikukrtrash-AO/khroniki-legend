// v0.5.5 browser: skills on the sheet, skill cards, practice toast, level-up modal (ASI / feat / skill points), item cards, 360px layout
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const perr = []; page.on('pageerror', e => perr.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else console.log('ok', m); };
const shot = async (name) => { try { await page.screenshot({ path: root + '/previews/v055_' + name + '.png' }); } catch (e) {} };
const noOverflow = async () => page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); const w = innerWidth; const el = m || document.body; const btns = [...el.querySelectorAll('button,.card,td,table')]; return document.documentElement.scrollWidth <= w && el.scrollWidth <= w + 1 && btns.every(b => b.getBoundingClientRect().right <= w + 1); });
const closeTop = () => page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); if (m) m.querySelector('[data-x]').click(); });
await page.goto(url, { waitUntil: 'load' }); await sleep(800);
await page.evaluate(() => { G.UI.closeModals(); const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'rogue', bg: 'deserter', gender: 'm', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 4) }); const st = G.DM.newState(pc, 3); st.region = 'lower'; pc.gold = 300; G.UI.st = st; G.UI.game(); });
await sleep(400);
ok(await page.evaluate(() => G.SK.manual === true), 'the app asks for level-up choices');
// sheet: all 18 skills with bonuses, tap for a description
await page.$eval('#bSheet', e => e.click()); await sleep(400);
ok(await page.evaluate(() => document.querySelectorAll('tr.skrow').length) === 18, '18 skills on the sheet');
ok(await page.evaluate(() => [...document.querySelectorAll('tr.skrow')].every(r => /[+−-]\d/.test(r.textContent) || /\+0|0/.test(r.textContent))), 'every skill row shows a bonus');
ok(await page.evaluate(() => /◆/.test(document.querySelector('.modal').textContent) && /○/.test(document.querySelector('.modal').textContent)), 'proficiency and expertise markers shown');
await page.evaluate(() => document.querySelector('tr.skrow').scrollIntoView()); await shot('sheet'); ok(await noOverflow(), 'sheet fits 360px');
await page.evaluate(() => document.querySelector('tr.skrow[data-sk="stealth"]').click()); await sleep(300);
let txt = await page.evaluate(() => [...document.querySelectorAll('.modal')].pop().textContent);
ok(/Скрытность/.test(txt) && /Ловкость/.test(txt) && /Практика/.test(txt) && /Наставник/.test(txt), 'skill card: description, ability, practice, tutor'); await shot('skillcard');
ok(await page.evaluate(() => { const b = document.querySelector('#bTutor'); return !!b && !b.disabled; }), 'tutor button available in the slums');
await page.$eval('#bTutor', e => e.click()); await sleep(500);
ok(await page.evaluate(() => G.UI.st.pc.sk.prac.stealth > 0 && G.UI.st.pc.gold < 300), 'tutor lesson applied (practice and gold)');
await closeTop(); await closeTop(); await sleep(200);
// practice -> improvement toast
await page.evaluate(() => { const c = G.UI.st.pc; const sk = Object.keys(G.R.SKILLS).find(k => c.skills.indexOf(k) < 0); window.__sk = sk; c.sk.prac[sk] = 11; G.SK.clock++; G.SK.practice(c, sk, { dc: 15, success: true }); G.UI.renderGame(false); });
await sleep(500); ok(await page.evaluate(() => [...document.querySelectorAll('.toast')].some(t => /Новый навык/.test(t.textContent))), 'toast when practice earns a new proficiency'); await shot('toast');
ok(await page.evaluate(() => G.UI.st.pc.skills.indexOf(window.__sk) >= 0), 'proficiency applied');
// level-up: pending choices open the modal by themselves
await page.evaluate(() => { const c = G.UI.st.pc; while (c.lvl < 4) G.E.levelUp(c); G.UI.renderGame(false); });
await sleep(500); ok(await page.evaluate(() => !!document.querySelector('.modal.upsm')), 'level-up modal opens on pending choices'); txt = await page.evaluate(() => document.querySelector('.modal.upsm').textContent);
ok(/Характеристики или черта/.test(txt) && /Очко навыка/.test(txt), 'both choices offered'); await shot('levelup');
await page.evaluate(() => document.querySelector('.upsm [data-v="asi"]').click()); await sleep(250);
ok(await page.evaluate(() => document.querySelectorAll('.upsm [data-ab]').length) === 6 && await page.evaluate(() => document.querySelectorAll('.upsm [data-feat]').length) === Object.keys(await page.evaluate(() => G.SK.FEATS)).length, 'ASI view: 6 abilities and all feats'); await shot('asi'); ok(await noOverflow(), 'ASI view fits 360px');
const dex0 = await page.evaluate(() => G.UI.st.pc.abil.dex);
await page.evaluate(() => document.querySelector('.upsm [data-ab="dex"]').click()); await sleep(300);
ok(await page.evaluate((d) => G.UI.st.pc.abil.dex === d + 2 && G.UI.st.pc.sk.pend.asi === 0, dex0), '+2 DEX applied by the click');
await page.evaluate(() => document.querySelector('.upsm [data-v="pts"]').click()); await sleep(250); ok(await noOverflow(), 'skill point view fits 360px'); await shot('points');
ok(await page.evaluate(() => document.querySelectorAll('.upsm [data-pp]').length > 0 && document.querySelectorAll('.upsm [data-pe]').length > 0), 'new proficiency and expertise offered');
await page.evaluate(() => document.querySelector('.upsm [data-pe]').click()); await sleep(250);
ok(await page.evaluate(() => G.UI.st.pc.sk.pend.pts === 0), 'skill point spent on expertise'); await closeTop(); await sleep(200);
// feat path
await page.evaluate(() => { G.SK.ensure(G.UI.st.pc).pend.asi = 1; G.UI.levelUps('asi'); }); await sleep(200);
await page.evaluate(() => document.querySelector('.upsm [data-feat="tough"]').click()); await sleep(250);
ok(await page.evaluate(() => G.SK.has(G.UI.st.pc, 'tough')), 'feat chosen in the UI'); await closeTop(); await sleep(200);
ok(await page.evaluate(() => !document.querySelector('#bUps')), 'no upgrade button when nothing is pending');
// items: sheet and combat inventory cards
await page.$eval('#bSheet', e => e.click()); await sleep(300);
await page.evaluate(() => document.querySelector('.modal [data-info]').click()); await sleep(250);
txt = await page.evaluate(() => [...document.querySelectorAll('.modal')].pop().textContent);
ok(/Вес/.test(txt) && /Цена/.test(txt) && txt.length > 120, 'sheet item card: description, weight, price'); await shot('itemcard'); ok(await noOverflow(), 'item card fits 360px');
await closeTop(); await closeTop(); await sleep(200);
await page.evaluate(() => { const st = G.UI.st; G.E.addItem(st.pc, 'healing_potion', 2); G.E.addItem(st.pc, 'q_k1', 1, true, { name: 'Серебряный ключ', desc: 'Ключ от склепа.', kind: 'trinket' }); G.C.start(st, ['thug']); st.combat.playerFirst = true; st.combat.actionUsed = true; G.UI.renderGame(false); G.UI.renderCombat(); });
await sleep(400); await page.evaluate(() => { const b = document.querySelector('#cInv') || document.querySelector('#cItem'); b.click(); }); await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('.modal .invrow').length > 3 && [...document.querySelectorAll('.modal .invrow')].every(r => r.querySelector('[data-info]'))), 'combat inventory: every item is tappable');
ok(await page.evaluate(() => [...document.querySelectorAll('.modal .invrow')].every(r => r.textContent.length > 25)), 'combat inventory: every row has a short description'); await shot('combat_inv'); ok(await noOverflow(), 'combat inventory fits 360px');
await page.evaluate(() => [...document.querySelectorAll('.modal .invrow')].find(r => /ключ/i.test(r.textContent)).querySelector('[data-info]').click()); await sleep(250);
txt = await page.evaluate(() => [...document.querySelectorAll('.modal')].pop().textContent); ok(/Ключ от склепа/.test(txt), 'master-made item shows its own description');
// every catalogue item renders a card without errors
const all = await page.evaluate(() => { let bad = []; Object.keys(G.R.ITEMS).forEach(id => { const m = G.UI.itemCard({ id, qty: 1 }); if (!/Вес/.test(m.textContent) || /undefined|NaN|\[object/.test(m.textContent)) bad.push(id); m.remove(); }); return bad; });
ok(all.length === 0, 'all catalogue items render a clean card ' + all.join(','));
ok(perr.length === 0, 'no page errors ' + perr.join('|'));
console.log(bad ? 'V055 BROWSER FAILED ' + bad + '/' + n : 'V055 BROWSER OK ' + n); await browser.close(); process.exit(bad ? 1 : 0);
