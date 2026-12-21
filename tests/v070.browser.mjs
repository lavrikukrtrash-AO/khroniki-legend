// v0.7.0 browser checks: the goal line under the top bar (inferred, pinned, hidden by the setting, opens «Сюжет»), the
// interlocutor chip above the input (appears in a conversation, opens the person's card, goes away when the hero walks off),
// the journal opening on «Сюжет» (focus card, tempo, threads with 📌, closed threads, quests; v0.9.4: no «Книга хроники», no memory line),
// pin / unpin from the journal, the thread chip under a turn, «О чём говорили» on a person's card, the memory setting
// (three levels, remembered in dq_mem), the roll card with the reasons of a changed DC, hostile markup in threads and chapters
// shown as text, master-only hints and NPC secrets never shown, 360 px, no page errors.
// Usage: node tests/v070.browser.mjs   (SHOTS=1 also writes previews/v070/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v070'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 760, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const shot = async name => { if (SHOTS) { await page.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())); await page.screenshot({ path: path.join(outDir, name + '.png') }); } };
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361);
const txt = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent : null; }, sel);

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => { localStorage.removeItem('dq_mem'); localStorage.removeItem('dq_memcap'); localStorage.removeItem('dq_focusbar');
  G.SK.manual = false; G.UI.noDice = true; G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'wizard', bg: 'urchin', gender: 'f', base: G.E.suggestArray('wizard', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.wizard.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); G.UI.st = st; G.UI.game(); G.UI.closeModals();
  window.__R = 0;
  G.LLM.mock = (m) => { const last = m[m.length - 1].content;
    if (/Игрок: иду/.test(last)) return 'Ты отходишь к кострам беженцев. Дым ест глаза, кто-то молча двигается, уступая место у огня.\n[NOTES тихо]';
    if (/Грет/.test(last) || /дешевле/.test(last)) { window.__R++; return 'Грета Вдовья сплёвывает в грязь и щурится на тебя.\n\n— Пропуск? Тридцать серебром, мясо, — цедит она. — И не торгуйся, я сегодня злая.\n\nЗа её спиной псы Вдовы гогочут.\n' + (window.__R === 1 ? '[THREAD add="Грета ждёт тридцать серебром за пропуск" kind=debt who="Грета"]\n' : '') + '[NOTES Грета]'; }
    return 'Дождь. Пепел. Ты стоишь у ворот.\n[NOTES тихо]'; };
});
const send = async (t) => { await page.evaluate((t) => { document.querySelector('#inp').value = t; document.querySelector('#bSend').click(); }, t); await sleep(600); };

// ---------------------------------------------------------------- the goal line
ok(await page.evaluate(() => !!document.querySelector('#focusbar') && document.querySelector('#focusbar').previousElementSibling.id === 'top'), 'the goal line sits right under the top bar');
const fb0 = await txt('#focusbar'); ok(fb0 && /📌/.test(fb0) && fb0.length > 8, 'it shows the current goal: ' + fb0);
ok(await page.evaluate(() => { const b = document.querySelector('#focusbar'); return b.scrollWidth <= b.clientWidth + 1 || getComputedStyle(b.querySelector('.fb-t')).textOverflow === 'ellipsis'; }), 'a long goal is cut with an ellipsis, not wrapped');

// ---------------------------------------------------------------- a conversation: chip, thread, talk log
await send('подхожу к Грете и спрашиваю про пропуск');
ok(await page.evaluate(() => !!document.querySelector('#talkbar') && document.querySelector('#talkbar').nextElementSibling.id === 'inrow'), 'the interlocutor chip sits above the input');
const tb = await txt('#talkbar'); ok(tb && /Грета/.test(tb) && /🗣/.test(tb), 'the chip names Грета: ' + tb);
ok(await page.evaluate(() => [...document.querySelectorAll('.chip')].some(c => /🧵 нить: Грета ждёт тридцать/.test(c.textContent))), 'the new thread shows as a chip under the turn');
await send('а дешевле никак?');
ok(/Грета/.test(await txt('#talkbar') || ''), 'a follow-up keeps the chip');
ok(await page.evaluate(() => (G.DLG.talks(G.UI.st, G.NP.alias('Капитан Грета Вдовья')) || []).length === 2), 'two exchanges remembered');
await shot('1_talk');
await page.$eval('#talkbar', e => e.click()); await sleep(350);
ok(await page.evaluate(() => { const m = G.UI.topModal; return !!m && /Грета/.test(m.textContent) && /О чём говорили \(2\)/.test(m.textContent); }), 'tapping the chip opens Грета\'s card with «О чём говорили (2)»');
ok(await page.evaluate(() => { const m = G.UI.topModal; const s = G.W.npcs.greta.secret; return !s || m.textContent.indexOf(s.slice(0, 30)) < 0; }), 'her secret is not on the card');
await page.evaluate(() => { const d = [...G.UI.topModal.querySelectorAll('details')].find(x => /О чём говорили/.test(x.textContent)); if (d) d.open = true; }); await sleep(150);
ok(await page.evaluate(() => /Тридцать серебром/.test(G.UI.topModal.textContent) && /спрашиваю про пропуск/.test(G.UI.topModal.textContent)), 'the card shows what was asked and answered');
await shot('2_card');
await page.evaluate(() => G.UI.closeModals()); await sleep(150);
await send('иду к костру беженцев');
ok(await page.evaluate(() => !document.querySelector('#talkbar')), 'walking away clears the chip');

// ---------------------------------------------------------------- the journal opens on «Сюжет»
await page.evaluate(() => document.querySelector('#bJour').click()); await sleep(400);
const tabs = await page.evaluate(() => [...document.querySelectorAll('.modal .tabs button')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')));
ok(tabs[0] === 'Сюжет*', 'the journal opens on «Сюжет», first tab: ' + tabs.join(','));
const body = await txt('[data-sgbody]');
ok(body && /Сейчас главное/.test(body) && /Темп истории/.test(body) && /Нити/.test(body) && !/Книга хроники/.test(body) && !/Память мастера/.test(body), 'focus card, tempo, threads; v0.9.4: no book, no memory line');
ok(/Грета ждёт тридцать серебром/.test(body) && /Найти Ласточку/.test(body), 'the debt and the personal thread are listed');
ok(!/только для мастера|живым товаром|20 лет/.test(body), 'master-only hints of the personal thread are not shown');
ok(await page.evaluate(() => !document.querySelector('[data-sgbody] img')), 'no markup from threads');
await shot('3_saga');
// pin the debt
await page.evaluate(() => { const c = [...document.querySelectorAll('[data-sgth]')].find(x => /Грета ждёт/.test(x.textContent)); c.querySelector('[data-sgpin]').click(); }); await sleep(400);
ok(await page.evaluate(() => { const f = G.SG.focus(G.UI.st); return f && f.pin && /Грета ждёт/.test(f.title); }), 'the debt is pinned');
ok(/выбрано тобой/.test(await txt('[data-sgbody]') || '') && /Грета ждёт/.test(await txt('#focusbar') || ''), 'the journal and the goal line show the pinned thread');
ok(await page.evaluate(() => /игрок сам выбрал эту нить главной/.test(G.PR.context(G.UI.st))), 'the master is told');
await page.evaluate(() => [...document.querySelectorAll('[data-sgpin]')].find(b => b.dataset.sgpin === '').click()); await sleep(400);
ok(await page.evaluate(() => !G.UI.st.saga.focus), 'unpinned');
// pin a quest
const qp = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-sgpin]')].find(x => /^q:/.test(x.dataset.sgpin)); if (!b) return null; const id = b.dataset.sgpin.slice(2); b.click(); return id; }); await sleep(400);
ok(!qp || await page.evaluate((id) => G.UI.st.saga.focus && G.UI.st.saga.focus.id === id, qp), 'a quest can be pinned too');
// other tabs still work and «Сюжет» comes back
await page.evaluate(() => [...document.querySelectorAll('.modal .tabs button')].find(b => /Знакомые/.test(b.textContent)).click()); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('.modal .tabs [data-tab="saga"]') && !document.querySelector('[data-sgbody]')), 'another tab opens, «Сюжет» stays in the row');
await page.evaluate(() => document.querySelector('.modal .tabs [data-tab="saga"]').click()); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('[data-sgbody]')), 'back to «Сюжет»');
ok(await fits(), 'the journal fits 360 px');

// ---------------------------------------------------------------- chapters in the book
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; G.MEM.addChapter(st, 'Пепел у ворот', 'Лиэль пришла к Воротам Скорби и долго торговалась с капитаном Гретой Вдовьей. Та потребовала тридцать серебром за пропуск и не уступила ни медяка. Лиэль отошла к кострам беженцев думать, где взять деньги.', 'master'); G.UI.journal('saga');
  const d = [...document.querySelectorAll('[data-sgbody] details')].pop(); if (d) d.scrollIntoView(); }); await sleep(300);
ok(await page.evaluate(() => G.UI.st.mem.ch.some(c => c.title === 'Пепел у ворот') && !/Глава 1\. Пепел у ворот/.test(document.querySelector('[data-sgbody]').textContent) && !/не уступила ни медяка/.test(document.querySelector('[data-sgbody]').textContent)), 'v0.9.4: the chapter is kept for the master, not shown');
ok(!/пишется сейчас/.test(await txt('[data-sgbody]') || ''), 'v0.9.4: no «пишется сейчас»');
await shot('4_book');

// ---------------------------------------------------------------- the goal line setting, the memory setting
await page.evaluate(() => { G.UI.closeModals(); G.UI.settings(); }); await sleep(350);
ok(await page.evaluate(() => document.querySelectorAll('#memset [data-mem]').length === 3 && document.querySelector('#memset [data-mem="big"]').classList.contains('red')), 'memory setting: three levels, «Большая» chosen');
await page.$eval('#memset [data-mem="max"]', e => e.click()); await sleep(200);
ok(await page.evaluate(() => JSON.parse(localStorage.getItem('dq_mem')) === 'max' && G.PR.K === 44 && document.querySelector('#memset [data-mem="max"]').classList.contains('red')), 'max chosen and remembered');
ok(/22 последних ходов/.test(await txt('#memabout') || ''), 'the explanation follows the choice');
ok(await page.evaluate(() => { const box = document.querySelector('#memset').getBoundingClientRect(); return [...document.querySelectorAll('#memset [data-mem]')].every(b => b.getBoundingClientRect().right <= box.right + 0.5 && b.scrollWidth <= b.clientWidth + 1); }), 'the three level buttons fit their row at 360 px');
await page.evaluate(() => document.querySelector('#memset').scrollIntoView({ block: 'start' })); await sleep(150);
await shot('5_settings');
await page.$eval('#fbset', e => e.click()); await sleep(200);
ok(await page.evaluate(() => JSON.parse(localStorage.getItem('dq_focusbar')) === false), 'the goal line can be hidden');
await page.evaluate(() => { G.UI.closeModals(); G.UI.renderGame(); }); await sleep(250);
ok(await page.evaluate(() => !document.querySelector('#focusbar') || !document.querySelector('#focusbar').offsetHeight), 'hidden goal line is gone');
await page.evaluate(() => { G.setJSON('dq_focusbar', true); G.MEM.set('big'); G.UI.renderGame(); }); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('#focusbar') && document.querySelector('#focusbar').offsetHeight > 0), 'and shown again');
await page.evaluate(() => document.querySelector('#focusbar').click()); await sleep(350);
ok(await page.evaluate(() => !!document.querySelector('[data-sgbody]')), 'tapping the goal line opens «Сюжет»');
await page.evaluate(() => G.UI.closeModals());

// ---------------------------------------------------------------- the roll card shows why the DC changed
await page.evaluate(() => { const st = G.UI.st; st.region = 'gate'; st.npcRel = Object.assign({}, st.npcRel, { greta: 4 }); G.SK.manual = true; G.UI.noDice = false;
  G.LLM.mock = (m) => /Грет/.test(m[m.length - 1].content) ? 'Грета задумывается, постукивая пальцем по рукояти.\n[CHECK skill=persuasion dc=15 why="уговорить Грету пропустить"]\n[SUCCESS]\nОна машет рукой: проходи.\n[/SUCCESS]\n[FAIL]\nОна качает головой.\n[/FAIL]' : 'Тихо.'; });
await send('уговариваю Грету пропустить меня даром'); await sleep(500);
const rm = await page.evaluate(() => { const e = document.querySelector('#rollmods'); return e ? e.textContent : null; });
ok(rm && /СЛ 15 → 13/.test(rm) && /отношение/.test(rm), 'the roll card explains the DC: ' + rm);
await shot('6_roll');
ok(await fits(), 'the game screen fits 360 px');

// ---------------------------------------------------------------- hostile markup in threads, chapters and talks stays text
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; G.SK.manual = false; G.UI.noDice = true; st.pendingRoll = null;
  G.SG.add(st, { s: 'Злая нить <img src=x onerror="window.__x=1"> конец', kind: 'threat', who: '<b onclick="window.__x=2">x</b>' });
  G.MEM.addChapter(st, 'Глава <img src=x onerror="window.__x=3">', 'Текст главы <svg onload="window.__x=4"></svg> достаточно длинный, чтобы его записать.', 'master');
  const al = G.NP.alias('Капитан Грета Вдовья'); st.talk.log[al].push({ t: st.turn, d: 1, q: '<img src=x onerror="window.__x=5">', a: '<script>window.__x=6</script>', r: '' });
  G.UI.journal('saga'); }); await sleep(300);
ok(await page.evaluate(() => !window.__x && !document.querySelector('.modal img[src="x"], .modal svg[onload], .modal script') && /Злая нить/.test(document.querySelector('[data-sgbody]').textContent)), 'hostile markup in a thread and a chapter is shown as text');
await page.evaluate(() => { G.UI.closeModals(); G.UI.journal('npc'); const d = [...document.querySelectorAll('.modal details')].find(x => /О чём говорили/.test(x.textContent)); if (d) d.open = true; }); await sleep(300);
ok(await page.evaluate(() => !window.__x && !document.querySelector('.modal img[src="x"], .modal script')), 'hostile markup in a remembered talk is text');
await page.evaluate(() => G.UI.closeModals());

ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
console.log('V070 browser checks', pass + fail, 'failed', fail); console.log(fail ? 'V070_BROWSER FAIL' : 'V070_BROWSER OK');
await browser.close(); process.exit(fail ? 1 : 0);
