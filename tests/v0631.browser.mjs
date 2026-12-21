// v0.6.3.1 browser checks: the «Подробные сцены 18+» key block in «Мастер (ИИ)» and the hint next to the 18+ switch, with a fake native bridge.
// Usage: node tests/v0631.browser.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
await page.goto(url, { waitUntil: 'load' }); await sleep(800);
// a fake bridge like MainActivity: no built-in keys, own keys in prefs; the scene preset answers with the saved OpenRouter key
await page.evaluate(() => {
  window.__S = { prefs: {}, calls: [] }; G.LLM.mock = null;
  window.DQNative = { hasKey(p) { if (p === 'builtin') return false; if (p === 'backup') return true; if (p === 'orbuiltin') return !!__S.prefs.openrouter; return !!__S.prefs[p]; },
    setKey(p, k) { __S.prefs[p] = k; }, clearKey(p) { delete __S.prefs[p]; }, isOnline: () => true, cancel() {},
    chat(id, cfgJson, body) { const cfg = JSON.parse(cfgJson), b = JSON.parse(body), key = cfg.preset === 'orbuiltin' ? __S.prefs.openrouter : __S.prefs[cfg.preset]; __S.calls.push({ preset: cfg.preset, model: b.model, key });
      setTimeout(() => { if (!key) return window.DQ_llm(id, 'error', 'NO_KEY'); window.DQ_llm(id, 'delta', 'Готов.'); window.DQ_llm(id, 'done', 'stop'); }, 5); } };
  G.LLM.saveCfg({ preset: 'gemini', base: G.LLM.PRESETS.gemini.base, model: G.LLM.PRESETS.gemini.model, temp: 0.9 });
});
// 1. settings: the hint under the 18+ switch
await page.evaluate(() => G.UI.settings()); await sleep(200);
ok(await page.evaluate(() => !!document.querySelector('#orWarn') && /нет ключа OpenRouter/.test(document.querySelector('#orWarn').textContent)), 'settings warn that scenes need an OpenRouter key');
// 2. «Мастер (ИИ)»: the block, wrong key refused, own key saved without changing the master, check, delete
await page.evaluate(() => { G.UI.closeModals(); G.UI.aiSetup(); }); await sleep(200);
let s = await page.evaluate(() => ({ card: !!document.querySelector('#orCard'), chip: document.querySelector('#orHas').textContent, del: getComputedStyle(document.querySelector('#orDel')).display }));
ok(s.card && s.chip === 'нет ключа' && s.del === 'none', 'scenes block: no key yet: ' + JSON.stringify(s));
await page.evaluate(() => { document.querySelector('#orK').value = 'AIza' + 'x'.repeat(35); document.querySelector('#orSave').click(); }); await sleep(100);
ok(await page.evaluate(() => !__S.prefs.openrouter && [...document.querySelectorAll('.toast')].some(t => /не похоже на ключ OpenRouter/.test(t.textContent))), 'a non-OpenRouter key is refused');
await page.evaluate(() => { document.querySelector('#orK').value = 'sk-or-v1-' + 'a'.repeat(40); document.querySelector('#orSave').click(); }); await sleep(100);
s = await page.evaluate(() => ({ saved: __S.prefs.openrouter && __S.prefs.openrouter.slice(0, 9), chip: document.querySelector('#orHas').textContent, field: document.querySelector('#orK').value, preset: G.LLM.cfg().preset, sel: document.querySelector('#aiP').value }));
ok(s.saved === 'sk-or-v1-' && s.chip === 'твой ключ' && s.field === '' && s.preset === 'gemini' && s.sel === 'gemini', 'own key saved, field cleared, main master stays Gemini: ' + JSON.stringify(s));
await page.evaluate(() => document.querySelector('#orTest').click());
for (let i = 0; i < 20 && !(await page.evaluate(() => /Связь есть|Не получилось/.test(document.querySelector('#orRes').textContent))); i++) await sleep(100);
s = await page.evaluate(() => ({ res: document.querySelector('#orRes').textContent, calls: __S.calls.map(c => c.preset + ':' + c.model), first: G.LLM.EXPLICIT.models[0] }));
ok(/Связь есть/.test(s.res) && s.calls[0] === 'orbuiltin:' + s.first, 'check button: ' + JSON.stringify(s));
await page.evaluate(() => { G.UI.closeModals(); G.UI.settings(); }); await sleep(150);
ok(await page.evaluate(() => !document.querySelector('#orWarn')), 'the warning is gone once a key is saved');
await page.evaluate(() => { G.UI.closeModals(); G.UI.aiSetup(); }); await sleep(150);
await page.evaluate(() => document.querySelector('#orDel').click()); await sleep(100);
ok(await page.evaluate(() => !__S.prefs.openrouter && document.querySelector('#orHas').textContent === 'нет ключа'), 'delete removes the key');
ok(await page.evaluate(() => document.querySelector('.modal').scrollWidth <= 360), 'the block fits a 360 px screen');
ok(errors.length === 0, 'no page errors: ' + errors.join(' | ').slice(0, 300));
console.log((fail ? 'FAILED ' : 'V0631 BROWSER OK ') + pass + (fail ? ' passed, ' + fail + ' failed' : ''));
await browser.close();
process.exit(fail ? 1 : 0);
