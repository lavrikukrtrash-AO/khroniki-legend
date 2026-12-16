// v0.5.8 browser at 360px: «Знакомые» with portraits, trade window portrait, introduction card, quest item chip + «Отдано», no overflow, no JS errors
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const perr = []; page.on('pageerror', e => perr.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else console.log('ok', m); };
const shot = async (name) => { try { await page.screenshot({ path: root + '/previews/v058_' + name + '.png' }); } catch (e) {} };
const noOverflow = async () => page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); const w = innerWidth; const el = m || document.body; const btns = [...el.querySelectorAll('button:not(.tabs button),.card,svg')]; return document.documentElement.scrollWidth <= w && el.scrollWidth <= w + 1 && btns.every(b => b.getBoundingClientRect().right <= w + 1); });
const until = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(fn)) return true; await sleep(100); } return false; };
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await sleep(800);
await page.evaluate(() => { G.UI.closeModals(); const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: 'deserter', gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) }); const st = G.DM.newState(pc, 5); st.region = 'lower'; st.visited.lower = 1; G.UI.st = st; G.UI.game();
  window.__reply = 'Дождь шуршит по пеплу.'; G.LLM.mock = function (msgs) { return window.__reply; }; });
await sleep(400);
// ---- introduction card
await page.evaluate(() => { window.__reply = 'У ворот стоит стражник Гермин, усатый, с красными от недосыпа глазами. Он кивает тебе.\n[NPC name="Гермин" role="городской стражник" look="усатый, коренастый, 50 лет" att="устало" fact="видел беглеца у колодца"]\n[NPC name="Агнешка" role="торговка рыбой" look="рыжая, веснушки" fact="знает, где прячутся беженцы"]'; G.UI.send('Подхожу к воротам'); });
await until(() => !G.UI.busy && document.querySelectorAll('.npcintro').length >= 2, 8000); await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('.npcintro svg.portrait').length === 2 && /Гермин/.test(document.querySelector('.npcintro').textContent)), 'two introduction cards with portraits');
await shot('intro'); ok(await noOverflow(), 'story with intro cards fits 360px');
// ---- «Знакомые»
await page.evaluate(() => { G.UI.st.npcRel.marta = 1; G.UI.journal('npc'); }); await sleep(400);
ok(await page.evaluate(() => document.querySelectorAll('.modal .npccard svg.portrait').length >= 3 && /Знакомые/.test(document.querySelector('.modal .tabs').textContent)), '«Знакомые» tab: cards with portraits');
ok(await page.evaluate(() => { const t = document.querySelector('.modal').textContent; return /Гермин/.test(t) && /устало/.test(t) && /видел беглеца у колодца/.test(t) && /Агнешка/.test(t) && /Марта/.test(t); }), 'name, role, attitude and facts are shown');
await shot('znakomye'); ok(await noOverflow(), 'Знакомые fits 360px');
const jr = await page.evaluate(() => { const c = document.querySelector('.npccard[data-alias="гермин"] svg'); return c ? c.outerHTML : ''; });
await page.evaluate(() => document.querySelector('.npccard[data-alias="гермин"] .npcface').click()); await sleep(300);
ok(await page.evaluate(() => document.querySelectorAll('.modal').length >= 2 && !!document.querySelector('.modal:last-of-type svg.portrait')), 'tap a portrait → large view'); await shot('znakomye_big');
const norm = s => s.replace(/ap\d+_/g, 'X_').replace(/width="\d+" height="\d+"/, '').replace(/aria-label="[^"]*"/, '');
const big = await page.evaluate(() => document.querySelector('.modal:last-of-type svg.portrait').outerHTML); ok(norm(jr) === norm(big), 'the same face in the list and the large view');
await page.evaluate(() => G.UI.closeModals());
// ---- trade window
await page.evaluate(() => { G.UI.st.shopOpen = 'zbykh'; G.UI.trade('zbykh'); }); await sleep(400);
ok(await page.evaluate(() => !!document.querySelector('.modal.trm svg.portrait') && /Збых/.test(document.querySelector('.modal.trm').textContent)), 'trade window shows the merchant portrait'); await shot('trade'); ok(await noOverflow(), 'trade window fits 360px');
const tr = await page.evaluate(() => document.querySelector('.modal.trm svg.portrait').outerHTML);
await page.evaluate(() => { G.UI.closeModals(); G.UI.st.shopOpen = null; G.UI.journal('npc'); }); await sleep(300);
const kz = await page.evaluate(() => { const c = document.querySelector('.npccard[data-alias="збых"] svg'); return c ? c.outerHTML : ''; });
ok(kz && norm(tr).replace(/<svg[^>]*>/, '') === norm(kz).replace(/<svg[^>]*>/, ''), 'the merchant has the same face in the trade window and in «Знакомые»');
await page.evaluate(() => G.UI.closeModals());
// ---- quest item
await page.evaluate(() => { window.__reply = 'Ансельм протягивает письмо.\n[QUEST add=letter title="Передать письмо Ансельму"]\n[ITEM +"Письмо с печатью" quest=letter desc="Письмо для брата Ансельма"]'; G.UI.send('Беру письмо'); }); await until(() => !G.UI.busy, 8000); await sleep(300);
ok(await page.evaluate(() => G.UI.st.pc.inv.some(i => i.quest === 'letter')), 'quest item is in the bag, linked');
await page.evaluate(() => G.UI.sheet()); await sleep(400);
ok(await page.evaluate(() => /Письмо с печатью/.test(document.querySelector('.modal').textContent) && /📜/.test(document.querySelector('.modal').textContent)), 'inventory marks the quest item'); await page.evaluate(() => { const e = [...document.querySelectorAll('.modal td')].filter(x => /Письмо с печатью/.test(x.textContent))[0]; if (e) e.scrollIntoView({ block: 'center' }); }); await sleep(200); await shot('quest_item'); ok(await noOverflow(), 'sheet with quest item fits 360px');
await page.evaluate(() => G.UI.closeModals());
await page.evaluate(() => { G.UI.st.shopOpen = 'zbykh'; G.UI.tradeTab = 'sell'; G.UI.trade('zbykh', 'sell'); }); await sleep(300);
ok(await page.evaluate(() => { const t = document.querySelector('.modal.trm').textContent; return /Письмо с печатью/.test(t) && /квестовый предмет/.test(t); }), 'the quest item cannot be sold'); await page.evaluate(() => { G.UI.closeModals(); G.UI.st.shopOpen = null; G.UI.tradeTab = 'buy'; });
await page.evaluate(() => { window.__reply = 'Ансельм берёт письмо и кивает: «Спасибо.»\n[QUEST done=letter]\n[GOLD +10]'; G.UI.send('Отдаю письмо Ансельму'); }); await until(() => !G.UI.busy, 8000); await sleep(400);
ok(await page.evaluate(() => !G.UI.st.pc.inv.some(i => /Письмо/.test(i.name)) && G.UI.st.quests.letter.state === 'done' && G.UI.st.pc.gold >= 10), 'quest done → the item is gone, the reward stays');
ok(await page.evaluate(() => /Отдано: Письмо с печатью/.test(document.querySelector('#story').textContent)), 'the «Отдано: …» notice is shown'); await shot('given');
ok(perr.length === 0, 'no JS errors: ' + perr.slice(0, 3).join(' | '));
await browser.close();
console.log(bad ? 'V058 BROWSER FAILED ' + bad + '/' + n : 'V058 BROWSER OK ' + n); process.exit(bad ? 1 : 0);
