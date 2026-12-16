
const fs = require('fs'); const f = '/workspace/dnd-quest/tests/previews.mjs'; let s = fs.readFileSync(f, 'utf8');
const a = s.indexOf("await click('#bMenu'); await click('#mAI');"), b = s.indexOf("console.log(errors.length");
const mid = [
"await click('#bMenu'); await click('#mAI'); await sleep(300); await shot('15_ai_settings');",
"await page.evaluate(() => { const sel = document.getElementById('aiP'); sel.value = 'xai'; sel.dispatchEvent(new Event('change')); }); await sleep(200);",
"await page.evaluate(() => { const m = document.querySelector('.modal'); m.scrollTop = 0; }); await shot('15b_ai_custom_key');",
"await page.$eval('.modal [data-x]', e => e.click()).catch(() => {}); await sleep(200);",
"await page.evaluate(() => { G.LLM.saveCfg({ preset: 'builtin', base: '', model: '', temp: 0.9 }); document.querySelectorAll('.modal').forEach(m => m.remove()); });",
"await click('#bMenu'); await click('#mSet'); await sleep(300); await shot('15c_settings'); await page.evaluate(() => document.querySelectorAll('.modal').forEach(m => m.remove()));",
"// waiting message + backup marker",
"await page.evaluate(() => { G.UI.busy = true; G.UI.stream = ''; G.UI.wait = true; G.UI.renderGame(); }); await sleep(300); await shot('17_master_catching_breath');",
"await page.evaluate(() => { G.UI.busy = false; G.UI.wait = false; G.UI.stream = null; const l = G.UI.st.log.filter(x => x.t === 'dm'); l[l.length - 1].bk = 1; G.UI.renderGame(); }); await sleep(300); await shot('18_backup_dm_line');",
"const info = await page.evaluate(() => ({ turn: G.UI.st.turn, log: G.UI.st.log.length, hp: G.UI.st.pc.hp, ms: Object.keys(G.UI.st.milestones), calls: G.MOCK.calls }));",
"console.log('state', JSON.stringify(info));",
"// no-key screen: only reachable with a custom provider and no key; and the offline screen",
"const p2 = await browser.newPage(); await p2.setViewport({ width: 412, height: 860, deviceScaleFactor: 2, isMobile: true, hasTouch: true });",
"p2.on('pageerror', e => errors.push('p2 pageerror: ' + e.message));",
"await p2.goto('file://' + root + '/index.html', { waitUntil: 'load' }); await sleep(500);",
"await p2.evaluate(() => { G.LLM.saveCfg({ preset: 'xai', base: '', model: '', temp: 0.9 }); G.UI.gate(function () {}); }); await sleep(400);",
"await p2.screenshot({ path: root + '/previews/16_need_key_custom_provider.png' }); console.log('shot 16_need_key_custom_provider');",
"await p2.evaluate(() => { G.LLM.saveCfg({ preset: 'builtin', base: '', model: '', temp: 0.9 }); G.LLM.online = () => false; G.UI.gate(function () {}); }); await sleep(400);",
"await p2.screenshot({ path: root + '/previews/16b_offline.png' }); console.log('shot 16b_offline');",
"await p2.evaluate(() => { localStorage.removeItem('dq_llm'); });",
""].join('\n');
s = s.slice(0, a) + mid + s.slice(b);
fs.writeFileSync(f, s); console.log('ok');
