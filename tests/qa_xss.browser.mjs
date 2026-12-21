// QA: HTML injection from the master. Every free-text field the model controls gets an <img onerror> payload; every screen is opened; no payload may execute.
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const exe = process.env.CHROME || '/usr/bin/google-chrome';
const browser = await puppeteer.launch({ executablePath: exe, headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const perr = []; page.on('pageerror', e => perr.push(e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } else console.log('ok', m); };
const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(f)) return true; await sleep(100); } return false; };
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await sleep(600);
const X = '<img src=x onerror=__x++>', XQ = '"><img src=x onerror=__x++>', XA = "'><img src=x onerror=__x++>";
await page.evaluate(() => { window.__x = 0; G.UI.closeModals(); const pc = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'wizard', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('wizard', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.wizard.skillList.slice(0, 2) }); pc.gold = 500; const st = G.DM.newState(pc, 7); st.region = 'lower'; st.visited.lower = 1; G.UI.st = st; G.UI.game(); });
const replies = [
  `Проза ${X} и ещё ${XQ} и ${XA}.
[NPC name="Вор${X}" age=30 role="роль${X}" look="вид${X}" att="друг${X}" note="нота${X}"]
[NPC name="Вор${X}" fact="факт${X}"]
[NPC name=«Кузнец${XQ}» age=40 role=«кузнец${XA}»]
[ITEM +"Нож${X}" desc="опис${X}"]
[ITEM +longsword name="Меч${X}" bonus=1 desc="меч${X}"]
[QUEST add=q1 title="Квест${X}" desc="опис${XQ}" giver="даритель${XA}"]
[QUEST add=q3 title="Без описания${X}"]
[QUEST upd=q1 note="заметка${X}"]
[VENUE name="Таверна${X}" kind=tavern keeper="Хозяин${X}"]
[SCENE region=lower loc="место${X}"]
[AMBITION "цель${X}"]
[ORG name="Орг${X}" kind=cult]
[ALIGN law=1 good=-1 why="за ${X}"]
[REP faction=church delta=1]
[POWER followers=5 influence=3 treasury=2 why="за ${X}"]
[CONDITION add=отравлен${X}]
[FLAG kk${X}=1]
[NOTES нота${X}]
[SUMMARY сводка${X}]`,
  `Ещё проза.
[TITLE +"Титул${X}" rank=1]
[TERRITORY +"Земля${X}"]
[OATH name="Клятва${X}"]
[GIVE "Нож${X}" to="Вор${X}"]
[ITEM +"Письмо${X}" quest=q1 desc="письмо${X}"]
[QUEST add=q2 title="${XQ}"]
[QUEST fail=q2]
[SHOP npc="Торговец${X}" kind=general]
[NOTES нота2${X}]`
];
for (const rep of replies) {
  await page.evaluate(r => { G.LLM.mock = function () { return r; }; G.UI.send('Делаю ход'); }, rep);
  await until(() => !G.UI.busy, 8000); await sleep(400);
  await page.evaluate(() => { try { if (G.UI.st.pendingRoll) G.DM.cancelPending(G.UI.st); } catch (e) {} });
}
const screens = [
  ['story', () => G.UI.renderGame()],
  ['sheet', () => { G.UI.closeModals(); G.UI.sheet(); }],
  ...['power', 'story', 'quests', 'npc', 'chron', 'log'].map(t => ['journal ' + t, new Function('G.UI.closeModals(); G.UI.journal("' + t + '")')]),
  ['map', () => { G.UI.closeModals(); G.UI.map(); }],
  ['menu', () => { G.UI.closeModals(); G.UI.menu(); }],
  ['saves', () => { G.UI.closeModals(); G.DM.save(G.UI.st, 's1'); G.UI.saves && G.UI.saves('save'); }],
  ['trade buy', () => { G.UI.closeModals(); const ids = Object.keys(G.UI.st.shops || {}); const m = G.TR.here(G.UI.st)[0]; const id = ids.find(i => /adhoc|Торгов/.test(i)) || (m && (m.id || m)) || ids[0]; if (id) G.UI.trade(id); }],
  ['trade sell', () => { G.UI.closeModals(); const ids = Object.keys(G.UI.st.shops || {}); if (ids[0]) G.UI.trade(ids[ids.length - 1], 'sell'); }],
  ['npc cards', () => { G.UI.closeModals(); G.UI.journal('npc'); document.querySelectorAll('.modal [data-npc],.modal .npcrow,.modal .card').forEach(e => { try { e.click(); } catch (x) {} }); }],
  ['item cards', () => { G.UI.closeModals(); G.UI.sheet(); document.querySelectorAll('.modal [data-item],.modal [data-ii],.modal .inv,.modal li').forEach(e => { try { e.click(); } catch (x) {} }); }],
  ['look editor', () => { G.UI.closeModals(); G.UI.lookEditor && G.UI.lookEditor(); }],
  ['title', () => { G.UI.closeModals(); G.UI.title(); }]
];
for (const [name, fn] of screens) {
  const err = await page.evaluate(fn => { try { (new Function('return (' + fn + ')'))()(); return ''; } catch (e) { return String(e && e.message || e); } }, fn.toString());
  await sleep(250);
  const x = await page.evaluate(() => window.__x);
  const shown = await page.evaluate(() => (document.body.textContent.match(/onerror=__x/g) || []).length);
  ok(x === 0 && !err, 'screen ' + name + (err ? ' threw: ' + err : '') + ' (payload shown as text: ' + shown + ', executed: ' + x + ')');
}
const stored = await page.evaluate(() => { const s = JSON.stringify(G.UI.st); return { npc: /Вор</.test(s), item: /Нож</.test(s), quest: /Квест</.test(s) }; });
console.log('payload stored in state:', JSON.stringify(stored));
ok(perr.length === 0, 'no page errors ' + perr.slice(0, 3).join(' | '));
console.log(bad ? 'QA_XSS FAILED ' + bad + '/' + n : 'QA_XSS OK ' + n);
await browser.close(); process.exit(bad ? 1 : 0);
