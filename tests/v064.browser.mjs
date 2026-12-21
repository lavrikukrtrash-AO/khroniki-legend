// v0.6.4 browser checks: joining a sect through the normal input (mock master) — the chips, the priestess in «Знакомые» at once; the
// journal's «Тьма» tab (скверна, gifts, sect cards, rites, the curse picker, asking about another sect), the sheet button and line,
// «☾ Дар» in a fight. Usage: node tests/v064.browser.mjs   (SHOTS=1 also writes previews/v064/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v064'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(outDir, name + '.png') }); };
const clickSel = async sel => page.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel);
await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false; G.MOCK.malformed = false;
  const pc = G.E.newChar({ name: 'Мирослава', race: 'human', cls: 'warlock', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('warlock', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.warlock.skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, 'f'); pc.gold = 120; pc.hp = pc.hpMax = 30; const st = G.DM.newState(pc, 4); st.region = 'sewers'; G.DK.visit(st); G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals(); G.UI.renderGame();
});
const say = async t => { await page.$eval('#inp', (e, t) => { e.value = t; }, t); await page.$eval('#bSend', e => e.click()); await sleep(200); await page.waitForFunction(() => !document.querySelector('#inp[disabled]'), { timeout: 15000 }); await sleep(300); };
await say('Иду к «Дети Тихой Матери» и прошу принять меня к ним. Готова пройти их испытание.');
let s = await page.evaluate(() => ({ st: G.DK.sect(G.UI.st, 'mother').st, chips: [...document.querySelectorAll('#story .chip')].map(c => c.textContent).filter(t => /☾/.test(t)), story: document.querySelector('#story').textContent }));
ok(s.st === 'member' && s.chips.some(t => /принята в «Дети Тихой Матери» — Слушающая/.test(t)) && s.chips.some(t => /тёмный дар: «Слово гнили»/.test(t)), 'joining: chips under the story: ' + JSON.stringify(s.chips));
ok(!/\[CULT|op=join/.test(s.story), 'the tag never reaches the screen');
await shot('01_story_join');
await page.evaluate(() => G.UI.journal('npc')); await sleep(250);
ok(await page.evaluate(() => [...document.querySelectorAll('.modal .npccard')].some(c => /Ведана/.test(c.textContent))), '«Знакомые»: Мать Ведана, who spoke to the heroine, is there at once');
ok(await page.evaluate(() => !!document.querySelector('.modal .tabs [data-tab="dark"]')), 'the journal has a «Тьма» tab');
await clickSel('.modal .tabs [data-tab="dark"]'); await sleep(250);
s = await page.evaluate(() => { const m = document.querySelector('.modal'); return { on: !!m.querySelector('.tabs [data-tab="dark"].on'), corr: !!m.querySelector('[data-dkcorr]'), text: m.textContent, sect: !!m.querySelector('[data-sect="mother"]'), rites: [...m.querySelectorAll('[data-dkrite]')].map(b => b.dataset.dkrite + ':' + b.disabled), use: !!m.querySelector('[data-dkuse="mother1"]'), w: m.scrollWidth }; });
ok(s.on && s.corr && /Скверна/.test(s.text) && /5\/100/.test(s.text), '«Тьма»: the скверна card');
ok(s.use && /Слово гнили/.test(s.text) && s.sect && /ты в её рядах/.test(s.text) && /Слушающая/.test(s.text), '«Тьма»: the gift and the sect card with the feminine rank');
ok(s.rites.length === 4 && /mother:offering:false/.test(s.rites.join()) && /mother:vision:true/.test(s.rites.join()), 'rites: offering open, vision needs a candle: ' + s.rites.join());
ok(s.w <= 360, 'fits 360 px: ' + s.w);
await shot('02_dark_tab');
if (SHOTS) { await page.evaluate(() => { const c = document.querySelector('.modal [data-sect="mother"]'); const sc = document.querySelector('.modal .scroll'); sc.scrollTop = c.offsetTop - 70; }); await sleep(150); await shot('02b_sect_card'); await page.evaluate(() => { document.querySelector('.modal .scroll').scrollTop = 0; }); }
await clickSel('[data-dkrite="mother:offering"]'); await sleep(300);
s = await page.evaluate(() => ({ gold: G.UI.st.pc.gold, fav: G.DK.sect(G.UI.st, 'mother').fav, dis: (document.querySelector('[data-dkrite="mother:offering"]') || {}).disabled }));
ok(s.gold === 105 && s.fav === 1 && s.dis === true, 'offering: gold spent, favour +1, the button greys out for today: ' + JSON.stringify(s));
await clickSel('[data-dkrite="mother:curse"]'); await sleep(250);
ok(await page.evaluate(() => { const b = [...document.querySelectorAll('.modal button')].find(x => /Следующего врага/.test(x.textContent)); if (!b) return false; b.click(); return true; }), 'curse: a target picker');
await sleep(250); ok(await page.evaluate(() => !!G.UI.st.dk.curse), 'the curse is laid');
await page.evaluate(() => { G.DK.touch(G.UI.st, 'pool'); G.UI.journal('dark'); }); await sleep(200);
ok(await clickSel('[data-dksay="pool:seek"]'), 'a rumoured sect has «Расспросить»');
await page.waitForFunction(() => !document.querySelector('#inp[disabled]'), { timeout: 15000 }); await sleep(400);
ok(await page.evaluate(() => G.DK.sect(G.UI.st, 'pool').st === 'known'), 'asking about the Children of the Pool reveals them');
// the sheet
await page.evaluate(() => { G.UI.closeModals(); G.UI.sheet(); }); await sleep(250);
s = await page.evaluate(() => ({ btn: !!document.querySelector('#bDark'), line: (document.querySelector('[data-dkline]') || {}).textContent || '' }));
ok(s.btn && /Скверна \d+\/100/.test(s.line) && /тёмных даров 1/.test(s.line), 'sheet: «☾ Тьма» button and the скверна line: ' + s.line);
await clickSel('#bDark'); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('.modal [data-dkbody]')), 'the sheet button opens «Тьма»');
// a fight
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; G.setSeed(5); st.pc.res.dk = 1; G.C.start(st, ['bandit', 'zombie']); const cb = st.combat; cb.playerFirst = true; cb.actionUsed = false; cb.bonusUsed = false; st.pc.hp = st.pc.hpMax; if (G.ZN) G.ZN.init(st, {}); cb.enemies.forEach(e => { e.hp = e.max = 80; e.zone = 0; }); G.UI.tgt = 0; G.UI.renderCombat(); }); await sleep(250);
s = await page.evaluate(() => { const b = document.querySelector('#bottom [data-dk]'); return b ? b.textContent + ':' + b.disabled : null; });
ok(s === '☾ Дар (1):false', 'combat: «☾ Дар (1)»: ' + s);
ok(await page.evaluate(() => G.UI.st.combat.enemies.some(e => e.dkCurse)), 'the curse fell on an enemy');
await page.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await shot('03_combat_gift');
const corr0 = await page.evaluate(() => G.UI.st.pc.dk.corr);
await clickSel('#bottom [data-dk]'); await sleep(2500);
s = await page.evaluate(() => { const st = G.UI.st; return { dk: st.pc.res.dk, corr: st.pc.dk.corr, log: (st.combat ? st.combat.log : st.lastCombat ? [] : []).map(l => l.s).filter(x => /Слово гнили/.test(x)).join(' | ') }; });
ok(s.dk === 0 && s.corr === corr0 + 2, 'the gift was cast: a charge spent, скверна +2: ' + JSON.stringify(s) + ' from ' + corr0);
ok(errors.length === 0, 'no page errors: ' + errors.join(' | ').slice(0, 300));
console.log((fail ? 'FAILED ' : 'V064 BROWSER OK ') + pass + (fail ? ' passed, ' + fail + ' failed' : ''));
await browser.close();
process.exit(fail ? 1 : 0);
