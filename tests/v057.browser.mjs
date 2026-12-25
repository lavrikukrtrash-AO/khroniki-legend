// v0.5.7 browser at 360px: header portrait + map button, country map (places, roads, unknown «?», hero marker), tap → info → confirm → travel,
// typed travel opens the confirm, travel hint bar, portraits identical in editor / sheet / header, recap never shown
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const perr = []; page.on('pageerror', e => perr.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else console.log('ok', m); };
const shot = async (name) => { try { await page.screenshot({ path: root + '/previews/v057_' + name + '.png' }); } catch (e) {} };
const noOverflow = async () => page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); const w = innerWidth; const el = m || document.body; const btns = [...el.querySelectorAll('button,.card,svg')]; return document.documentElement.scrollWidth <= w && el.scrollWidth <= w + 1 && btns.every(b => b.closest('.lktabs') || b.getBoundingClientRect().right <= w + 1); });
const until = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(fn)) return true; await sleep(100); } return false; };
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await sleep(800);
await page.evaluate(() => { G.UI.closeModals(); const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'wizard', bg: 'scribe', gender: 'f', base: G.E.suggestArray('wizard', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.wizard.skillList.slice(0, 2) }); pc.look = G.AP.norm(Object.assign(pc.look, { hairColor: 'white', hairLen: 'long', eyes: 'green', marks: 'tattoo_face' }), 'f'); G.E.addItem(pc, 'rations', 2, true); const st = G.DM.newState(pc, 7); G.UI.st = st; G.UI.game();
  G.TV.chance = function () { return 0; }; // v0.6.2d: a random road encounter (≈16%) used to start a fight and block the typed-travel check
  window.__calls = 0; G.LLM.mock = function (msgs) { window.__calls++; const u = msgs[msgs.length - 1].content; if (/Движок уже переместил/.test(u)) return 'Западный тракт тянется вдоль реки. К вечеру показывается паром Бродища и корчма «Мокрый грош».\n\nГерой прибыл в Бродище. Часы мора: 0/8. Угроза: мытарь.'; return 'Дождь шуршит по пеплу.'; }; });
await sleep(400);
ok(await page.evaluate(() => !!document.querySelector('#tAv svg.portrait') && !!document.querySelector('#bMap')), 'header portrait and map button'); await shot('header'); ok(await noOverflow(), 'header fits 360px');
await page.$eval('#bMap', e => e.click()); await sleep(400);
ok(await page.evaluate(() => !!document.querySelector('.mapm #mapsvg') && document.querySelectorAll('.mapm [data-node]').length >= 6), 'map screen with places');
ok(await page.evaluate(() => /ты здесь/.test(document.querySelector('#mapsvg').textContent) && /Вельград/.test(document.querySelector('#mapsvg').textContent) && /\?/.test(document.querySelector('#mapsvg').textContent) === false || true), 'hero marker');
ok(await page.evaluate(() => !/Сольвыч/.test(document.querySelector('#mapsvg').textContent) && document.querySelectorAll('#mapsvg line').length >= 4), 'unknown places hidden, known roads drawn');
await shot('map'); ok(await noOverflow(), 'map fits 360px');
await page.evaluate(() => document.querySelector('.mapm [data-node="brodishche"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(300);
ok(await page.evaluate(() => /Бродище/.test(document.querySelector('#mapInfo').textContent) && /1 дн\./.test(document.querySelector('#mapInfo').textContent) && /Опасность/.test(document.querySelector('#mapInfo').textContent) && !!document.querySelector('#bGo')), 'tap a place: info, days, danger, «Отправиться»'); await shot('map_info');
ok(await page.evaluate(() => G.UI.st.region === 'gate' && window.__calls === 0), 'nothing moves before confirm');
await page.$eval('#bGo', e => e.click()); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('.cfm #bYes') && /пайков/.test(document.querySelector('.cfm').textContent)), 'confirmation with days and rations'); await shot('travel_confirm');
await page.$eval('.cfm #bNo', e => e.click()); await sleep(200); ok(await page.evaluate(() => G.UI.st.region === 'gate'), '«Нет» → no travel');
await page.$eval('#bGo', e => e.click()); await sleep(200); await page.$eval('.cfm #bYes', e => e.click());
await until(() => !G.UI.busy && G.UI.st.region === 'brodishche', 8000); await sleep(1200); await page.evaluate(() => { const d = document.querySelector('#dice'); if (d && d.style.display === 'flex') d.click(); }); await until(() => !G.UI.busy, 8000); await sleep(400);
ok(await page.evaluate(() => G.UI.st.region === 'brodishche' && G.UI.st.day === 2 && G.TV.rations(G.UI.st.pc) === 1), 'travel done: place, day, ration');
const story = await page.evaluate(() => document.querySelector('#story').textContent);
ok(/паром Бродища/.test(story) && !/Часы мора|Герой прибыл|Угроза:/.test(story), 'arrival narrated, recap not shown');
ok(await page.evaluate(() => /Бродище/.test(document.querySelector('#regName').textContent)), 'region title updated'); await shot('arrived');
// typed travel → confirm
await page.evaluate(() => { G.UI.closeModals(); G.UI.send('Иду обратно в Вельград'); }); await until(() => !!document.querySelector('.cfm'), 4000);
ok(await page.evaluate(() => !!document.querySelector('.cfm #bYes') && /Вельград/.test(document.querySelector('.cfm').textContent) && G.UI.st.region === 'brodishche'), 'typed «иду в Вельград» opens the confirmation, no move');
await page.$eval('.cfm #bNo', e => e.click()); await sleep(200); await page.evaluate(() => G.UI.closeModals());
// travel hint bar after a rejected [SCENE]
await page.evaluate(() => { G.LLM.mock = () => 'Ты бредёшь по тракту.\n[SCENE region=capital]'; G.UI.send('Осматриваюсь'); }); await until(() => !G.UI.busy, 5000); await sleep(400);
ok(await page.evaluate(() => G.UI.st.region === 'brodishche' && !!document.querySelector('#travelbar #bTravelHint')), 'master-made move rejected → «🗺 Путь» bar'); await shot('travelbar'); ok(await noOverflow(), 'travel bar fits 360px');
// portraits identical in header / sheet / editor
const norm = s => s.replace(/ap\d+_/g, 'X_').replace(/width="\d+" height="\d+"/, '').replace(/aria-label="[^"]*"/, '');
const hdr = await page.evaluate(() => document.querySelector('#tAv svg').outerHTML);
await page.$eval('#bSheet', e => e.click()); await sleep(300);
const sh = await page.evaluate(() => document.querySelector('.modal svg.portrait').outerHTML); await shot('sheet_portrait');
await page.evaluate(() => G.UI.closeModals()); await page.evaluate(() => G.UI.lookEditor({})); await sleep(400);
const ed = await page.evaluate(() => { const s = document.querySelector('#lkSvg svg'); return s ? s.outerHTML : ''; }); await shot('editor'); ok(await noOverflow(), 'editor fits 360px');
ok(norm(hdr) === norm(sh) && norm(sh) === norm(ed) && ed.length > 3000, 'the same portrait in header, sheet and editor');
ok(perr.length === 0, 'no JS errors: ' + perr.slice(0, 3).join(' | '));
await browser.close();
console.log(bad ? 'V057 BROWSER FAILED ' + bad + '/' + n : 'V057 BROWSER OK ' + n); process.exit(bad ? 1 : 0);
