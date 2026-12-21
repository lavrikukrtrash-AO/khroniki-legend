// v0.9.2 browser checks: «📜 Сдать квест» under every active quest («Журнал → Задания», the line's card in «Хроники», «📌 Сейчас
// главное» in «Сюжет»), none under finished quests; the confirmation (the line's stage for «Хроники»); the turn-in turn: the player's
// line, the master's scene and «засчитан ✔ / не засчитан ✗» in the story, the card moved to «Завершённые» with its outcome; refused in
// a fight with a toast; 360 px; no page errors.
// Usage: node tests/v092.browser.mjs   (SHOTS=1 also writes previews/v092/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v092'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const top = () => page.evaluate(() => { const l = [...document.querySelectorAll('.modal')]; const m = l[l.length - 1]; return m ? m.textContent : ''; });
const send = async (t) => { await page.evaluate((t) => { document.querySelector('#inp').value = t; document.querySelector('#bSend').click(); }, t); await sleep(900); };
const story = () => page.evaluate(() => [...document.querySelectorAll('.p-dm,.p-pl,.p-sys')].map(e => e.textContent).join(' | '));
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361 && [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 361));

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  G.SK.manual = false; G.UI.noDice = true; if (G.TV) G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); G.UI.st = st; G.UI.game(); G.UI.closeModals();
  G.LLM.mock = () => 'Грета хмурится. — Есть работа. Крысолов Ждан пропал в Клоаке, найди его и верни живым, заплачу двадцать.\n[QUEST add=zhdan title="Найти крысолова Ждана" desc="Грета просит найти пропавшего в Клоаке крысолова Ждана и вернуть его живым" giver="Капитан Грета Вдовья"]';
});
await send('Спрашиваю Грету, есть ли работа');
await page.evaluate(() => { G.LLM.mock = () => 'В вонючей темноте ты находишь крысолова Ждана: он сломал ногу, но жив. Ты выводишь его наверх.\n[QUEST upd=zhdan note="Ждан найден живым, выведен из Клоаки"]'; });
await send('Спускаюсь в Клоаку искать Ждана');
ok(await page.evaluate(() => G.UI.st.quests.zhdan && G.UI.st.quests.zhdan.state === 'active'), 'the quest is active');

// «Задания»
await page.evaluate(() => G.UI.journal('quests')); await sleep(300);
let n = await page.evaluate(() => [...document.querySelectorAll('.modal [data-quest] [data-turnin]')].map(b => b.getAttribute('data-turnin') + ':' + b.textContent));
ok(n.some(x => x === 'zhdan:📜 Сдать квест'), 'the button under the active quest: ' + n.join(', '));
ok(await page.evaluate(() => { const b = document.querySelector('[data-quest="zhdan"] [data-turnin]'), c = document.querySelector('[data-quest="zhdan"]'); return !!b && c.lastElementChild.contains(b); }), 'it sits at the bottom of the card');
ok(await fits(), 'the quests tab fits 360 px');
await shot('1_quest_button');
// «Хроники»: a line taken
await page.evaluate(() => { G.QL.take(G.UI.st, 'ql_salt', [], true); G.UI.journal('story'); }); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('.card[data-line="ql_salt"] [data-turnin]') && !document.querySelector('.card[data-line="ql_hound"] [data-turnin]')), '«Хроники»: the button on the taken line only');
// «Сюжет»: the focus is a quest
await page.evaluate(() => G.UI.journal('saga')); await sleep(300);
ok(await page.evaluate(() => !!document.querySelector('.sgfocus [data-turnin]')), '«📌 Сейчас главное»: the button');
// the line's confirmation names its stage
await page.evaluate(() => { const b = document.querySelector('.sgfocus [data-turnin]'); b.click(); }); await sleep(250);
let t = await top();
ok(/Сдать квест «/.test(t) && /Игра сама оценит пройденный путь/.test(t), 'a confirmation: ' + t.slice(0, 120));
await page.evaluate(() => { const b = document.querySelector('#bNo'); if (b) b.click(); }); await sleep(200);
// in a fight: refused
await page.evaluate(() => { G.UI.st.combat = { enemies: [] }; G.UI.journal('quests'); }); await sleep(250);
await page.evaluate(() => document.querySelector('[data-quest="zhdan"] [data-turnin]').click()); await sleep(200);
ok(await page.evaluate(() => [...document.querySelectorAll('.toast')].some(x => /сначала закончи бой/.test(x.textContent))), 'in a fight: a toast, no turn-in');
ok(await page.evaluate(() => !document.querySelector('.cfm')), 'and no confirmation');
await page.evaluate(() => { G.UI.st.combat = null; G.UI.closeModals(); G.UI.renderGame(); });

// turn it in: confirm, the master plays the scene without a ruling — the engine decides
await page.evaluate(() => { G.LLM.mock = () => 'Грета кивает и отсчитывает двадцать монет. — Справилась. Ждан жив, и это главное.'; G.UI.journal('quests'); }); await sleep(250);
await page.evaluate(() => document.querySelector('[data-quest="zhdan"] [data-turnin]').click()); await sleep(250);
t = await top(); ok(/«Найти крысолова Ждана»/.test(t) && !/Хроник/.test(t), 'the confirmation names the quest');
await shot('2_confirm');
await page.evaluate(() => document.querySelector('#bYes').click()); await sleep(1300);
const s = await story();
ok(/Сдаю квест «Найти крысолова Ждана»\./.test(s), 'the player\'s line in the story');
ok(/Справилась/.test(s), 'the master\'s scene');
ok(/📜 Квест «Найти крысолова Ждана» сдан — засчитан ✔/.test(s), 'counted ✔ in the story: ' + s.slice(-260));
ok(await page.evaluate(() => G.UI.st.quests.zhdan.state === 'done' && !G.UI.st.turnIn), 'the quest is done');
ok(!(await page.evaluate(() => document.querySelectorAll('.modal').length)), 'the journal closed for the turn');
await shot('3_result');
await page.evaluate(() => G.UI.journal('quests')); await sleep(300);
t = await top();
ok(/Завершённые/.test(t) && /Найти крысолова Ждана/.test(t) && !(await page.evaluate(() => !!document.querySelector('[data-quest="zhdan"] [data-turnin]'))), 'the card moved to «Завершённые», no button');
await page.evaluate(() => G.UI.closeModals());
// a quest with nothing done: not counted
await page.evaluate(() => { G.LLM.mock = () => '— Принеси мне голову Шрама, — говорит Грета.\n[QUEST add=scar title="Голова Шрама" desc="Принести Грете голову разбойника Шрама" giver="Капитан Грета Вдовья"]'; });
await send('Есть ещё работа?');
await page.evaluate(() => { G.LLM.mock = () => 'Грета смотрит на твои пустые руки и сплёвывает.'; G.UI.journal('quests'); }); await sleep(250);
await page.evaluate(() => document.querySelector('[data-quest="scar"] [data-turnin]').click()); await sleep(200);
await page.evaluate(() => document.querySelector('#bYes').click()); await sleep(1300);
ok(/📜 Квест «Голова Шрама» сдан — не засчитан ✗/.test(await story()), 'nothing done: not counted ✗');
ok(await fits(), 'the story fits 360 px');
await shot('4_failed');
ok(!errors.length, 'no page errors: ' + errors.join(' / '));
console.log('V092 browser: ' + pass + ' passed, ' + fail + ' failed');
await browser.close();
process.exit(fail ? 1 : 0);
