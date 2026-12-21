// v0.8.0 browser checks: every place has its own residents (the map's place sheet names the ones met and counts the rest), a
// newcomer under a taken name is renamed in the story itself, the «🏛 Двор» screen (from the sheet and the menu): the founding form
// (kinds, the cost, disabled without gold), the header (people, strength, treasury with the day's balance, influence, order),
// standing orders, the treasury, «Должности» with the picker (skill and the answer of each candidate), a holder with skill and
// loyalty, dismissal, «Люди», «Летопись»; on a person's card the post chip, «🎁 Подарок» (gold, things) and «🏛 Должность»;
// markup in names shown as text, residents' secrets never shown, 360 px, no page errors.
// Usage: node tests/v080.browser.mjs   (SHOTS=1 also writes previews/v080/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v080'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= 361 && [...document.querySelectorAll('.modal')].every(m => m.scrollWidth <= 361));
const top = () => page.evaluate(() => { const l = [...document.querySelectorAll('.modal')]; const m = l[l.length - 1]; return m ? m.textContent : ''; });
const click = async (sel) => { const r = await page.evaluate((s) => { const l = [...document.querySelectorAll('.modal')], m = l[l.length - 1], e = (m || document).querySelector(s); if (!e) return false; e.click(); return true; }, sel); await sleep(250); return r; };

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
const R0 = await page.evaluate(() => {
  G.SK.manual = false; G.UI.noDice = true; G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.pc.gold = 12; G.UI.st = st; G.UI.game(); G.UI.closeModals();
  const here = G.FK.here(st), a = here[0], b = here[1], far = st.folk.p.find(p => p.node === 'olkhovka');
  window.__A = a; window.__B = b;
  G.LLM.mock = (m) => { const last = m[m.length - 1].content;
    if (/Игрок: осматриваюсь/.test(last)) return 'У ворот ' + a.f + ' кивает тебе. — Тяжёлые времена, — говорит ' + a.f + '. Рядом ' + b.f + ' ворчит: — Не стой на дороге.\n[NPC name="' + b.n + '" rel=+1]\n[NOTES жители]';
    if (/Игрок: иду к прачкам/.test(last)) return 'Прачка Марта отжимает бельё и смотрит на тебя исподлобья. — Чего надо? — спрашивает Марта. Ты отдаёшь Марте медяк.\n[NPC name="Марта" role="прачка" age=33 g=f]\n[NOTES прачка]';
    if (/Игрок: назначаю/.test(last)) return 'Она коротко кивает: служба так служба.\n[POST npc="' + a.n + '" post=deputy]\n[NOTES назначена]';
    return 'Дождь. Пепел. Ты стоишь у ворот.\n[NOTES тихо]'; };
  return { a: a.n, af: a.f, b: b.n, bf: b.f, far: far.n, secrets: st.folk.p.map(p => p.s), n: st.folk.p.length, uniq: new Set(st.folk.p.map(p => p.f)).size };
});
const send = async (t) => { await page.evaluate((t) => { document.querySelector('#inp').value = t; document.querySelector('#bSend').click(); }, t); await sleep(700); };
ok(R0.n >= 90 && R0.uniq === R0.n, 'every place has its own residents, no first name twice: ' + R0.n + '/' + R0.uniq);

// ---------------------------------------------------------------- the map: residents of the place
await page.evaluate(() => G.UI.map('velgrad')); await sleep(400);
const side0 = await page.evaluate(() => (document.querySelector('[data-mapfolk]') || {}).textContent || '');
ok(/Жители/.test(side0) && /незнаком/.test(side0) && !side0.includes(R0.a), 'the place sheet counts residents not met yet and names nobody: ' + side0);
await page.evaluate(() => G.UI.closeModals());
await send('осматриваюсь');
const story1 = await page.evaluate(() => document.querySelector('#story').textContent);
ok(story1.includes(R0.af) && story1.includes(R0.bf), 'the residents speak in the story');
ok(await page.evaluate(() => G.FK.met(G.UI.st, window.__A) && G.FK.met(G.UI.st, window.__B)), 'both residents are met');
await page.evaluate(() => G.UI.map('velgrad')); await sleep(400);
const side1 = await page.evaluate(() => (document.querySelector('[data-mapfolk]') || {}).textContent || '');
ok(side1.includes(R0.a) && side1.includes(R0.b), 'now the place sheet names them with their trades: ' + side1);
ok(await fits(), 'the map fits 360 px');
await shot('1_map_folk');
await page.evaluate(() => G.UI.closeModals());

// ---------------------------------------------------------------- a newcomer under a taken name, renamed in the story
await page.evaluate(() => { G.UI.st.region = 'brodishche'; G.UI.renderGame(); });
await send('иду к прачкам');
const story2 = await page.evaluate(() => { const l = [...document.querySelectorAll('#story .dm, #story p, #story div')].map(e => e.textContent).join(' '); return l; });
const lastDm = await page.evaluate(() => G.UI.st.log.filter(l => l.t === 'dm').pop().s);
ok(!/Март[аеуы]/.test(lastDm) && /Прачка [А-ЯЁ][а-яё]+ отжимает/.test(lastDm), 'the second «Марта» is renamed in the story: ' + lastDm.slice(0, 80));
ok(await page.evaluate(() => /ИМЯ: «Марта» уже носит Марта Беззубая/.test(G.UI.st.engineNote)), 'the master is told the new name');
ok(!/ИМЯ:|ДВИЖОК/.test(story2.slice(-400)), 'the engine note is not shown to the player');
await page.evaluate(() => { G.UI.st.region = 'gate'; G.UI.renderGame(); });

// ---------------------------------------------------------------- the court: from the sheet and the menu, founding
await page.evaluate(() => G.UI.sheet()); await sleep(250);
ok(await page.evaluate(() => !!G.UI.topModal.querySelector('#bCourt')), 'the sheet has «🏛 Двор»');
await click('#bCourt'); await sleep(250);
let t = await top();
ok(/Основать/.test(t) && /Орден/i.test(t) && /Гильдия/i.test(t) && /наёмная рота/i.test(t) && /тайное братство/i.test(t) && /вольная община/i.test(t), 'the founding form shows five kinds');
ok(await page.evaluate(() => { const b = G.UI.topModal.querySelector('#rlFound'); return b && b.disabled && /нужно 30 зол/.test(b.title); }), 'founding is disabled without 30 gold, with the reason');
ok(await fits(), 'the founding form fits 360 px');
await shot('2_found');
await page.evaluate(() => { G.UI.closeModals(); G.UI.st.pc.gold = 140; G.UI.menu(); }); await sleep(250);
ok(await page.evaluate(() => !!G.UI.topModal.querySelector('#mCourt')), 'the menu has «🏛 Двор»');
await click('#mCourt'); await sleep(250);
await page.evaluate(() => { const m = G.UI.topModal; m.querySelector('#rlName').value = 'Серая <img src=x onerror="window.__x=1">Роза'; m.querySelector('[data-rlkind="guild"]').click(); m.querySelector('#rlFound').click(); }); await sleep(250);
await page.evaluate(() => { const y = [...document.querySelectorAll('.modal')].pop().querySelector('.btn.red, [data-yes], .btn'); const btns = [...document.querySelectorAll('.modal')].pop().querySelectorAll('button'); const yes = [...btns].find(b => /Да|Подтвер|ОК|Ok/i.test(b.textContent)); (yes || y).click(); }); await sleep(400);
t = await top();
ok(await page.evaluate(() => !!(G.UI.st.realm && G.UI.st.realm.name && G.UI.st.realm.kind === 'guild')), 'the guild is founded');
ok(/Людей 3/.test(t) && /Казна 15 зол/.test(t) && /в день/.test(t) && /Влияние/.test(t) && /Порядок/.test(t), 'the header shows people, treasury with the day\'s balance, influence and order: ' + t.slice(0, 200));
ok(await page.evaluate(() => !window.__x && !document.querySelector('.modal img[src="x"]')), 'markup in the name is shown as text');
ok(await page.evaluate(() => G.UI.st.pc.gold === 110), 'founding took 30 gold');
ok(await page.evaluate(() => !/[<>]/.test(G.UI.st.realm.name)), 'angle brackets are stripped from the stored name');
await page.evaluate(() => { G.UI.st.realm.name = 'Серая Роза'; G.UI.court('realm'); }); await sleep(250); // a readable name for the screenshots
await shot('3_realm');

// orders and treasury
await click('[data-rlorder="trade"]');
ok(await page.evaluate(() => G.UI.st.realm.ord === 'trade' && /▶ Торговать/.test([...document.querySelectorAll('.modal')].pop().textContent)), 'the standing order is set and marked');
await click('[data-rlgold="50"]');
ok(await page.evaluate(() => G.UI.st.realm.gold === 65 && G.UI.st.pc.gold === 60), '50 gold go to the treasury');

// ---------------------------------------------------------------- posts and the picker
await click('[data-rltab="posts"]');
t = await top();
ok(['Заместитель', 'Казначей', 'Маршал', 'Тайных дел мастер', 'Посол', 'Лекарь', 'Капеллан', 'Квартирмейстер', 'Вербовщик', 'Хронист'].every(p => t.includes(p)), 'all ten posts are listed');
ok((t.match(/— свободно —/g) || []).length === 10, 'all free');
ok(await fits(), 'the posts fit 360 px');
await shot('4_posts');
await click('[data-rlpick="own.marshal"]');
t = await top();
ok(t.includes(R0.a) && t.includes(R0.b) && /(согласится|откажет)/.test(t) && /(справляется|умел|мастер своего дела|не по нраву)/i.test(t), 'the picker lists the residents met with skill and answer');
ok(await fits(), 'the picker fits 360 px');
await shot('5_picker');
// make one of them willing and appoint
await page.evaluate(() => { const st = G.UI.st, a = window.__A; G.FK.touch(st, a); st.minor[a.n].rel = 3; G.UI.closeModals(); G.UI.court('posts'); }); await sleep(250);
await click('[data-rlpick="own.marshal"]');
const appointed = await page.evaluate(() => { const b = [...G.UI.topModal.querySelectorAll('[data-rlgo]')].find(x => x.dataset.rlgo.indexOf(window.__A.n) === 0); if (!b) return false; b.click(); return true; }); await sleep(400);
ok(appointed && await page.evaluate(() => G.UI.st.realm.posts['own.marshal'] && G.UI.st.realm.posts['own.marshal'].name === window.__A.n), 'appointing from the picker fills the post');
t = await top();
ok(t.includes(R0.a) && /верность/.test(t) && /\/10/.test(t), 'the holder is shown with skill and loyalty');
await shot('6_holder');
// people tab, log tab
await click('[data-rltab="people"]'); t = await top();
ok(t.includes(R0.b) && /Предложить должность/.test(t) && /Маршал/.test(t), '«Люди» lists candidates and the holder\'s post');
await click('[data-rltab="log"]'); t = await top();
ok(/основан/.test(t) && t.includes(R0.a), '«Летопись» has the founding and the appointment');
// dismissal
await click('[data-rltab="posts"]');
await click('[data-rlfire="own.marshal"]');
await page.evaluate(() => { const btns = [...document.querySelectorAll('.modal')].pop().querySelectorAll('button'); const yes = [...btns].find(b => /Да|Подтвер|ОК|Ok/i.test(b.textContent)); if (yes) yes.click(); }); await sleep(400);
ok(await page.evaluate(() => !G.UI.st.realm.posts['own.marshal']), 'dismissal frees the post');
await page.evaluate(() => G.UI.closeModals());

// ---------------------------------------------------------------- appointment in the story, through the master
await send('назначаю её своим заместителем');
ok(await page.evaluate(() => G.UI.st.realm.posts['own.deputy'] && G.UI.st.realm.posts['own.deputy'].name === window.__A.n), '[POST] from the master appoints the deputy');
ok(await page.evaluate(() => G.UI.st.log.filter(l => l.t === 'dm').pop().chips.some(c => /Заместитель|заместитель/.test(c)) && !/\[POST/.test(G.UI.st.log.filter(l => l.t === 'dm').pop().s)), 'a chip in the story, the tag hidden');

// ---------------------------------------------------------------- the card: post chip, gift, post
await page.evaluate(() => G.UI.journal('npc')); await sleep(300);
t = await top();
ok(t.includes(R0.a) && /🏛 Заместитель/.test(t), 'the holder\'s card shows the post');
ok(await page.evaluate(() => [...G.UI.topModal.querySelectorAll('[data-rlgiftbtn]')].some(b => b.dataset.rlgiftbtn === window.__B.n)), 'a resident here has «🎁 Подарок»');
ok(await page.evaluate(() => [...G.UI.topModal.querySelectorAll('[data-rlpostbtn]')].some(b => b.dataset.rlpostbtn === window.__B.n)), 'and «🏛 Должность»');
ok(R0.secrets.every(s => !t.includes(s.slice(0, 24))), 'no resident\'s secret on the cards');
await shot('7_cards');
await page.evaluate(() => { const b = [...G.UI.topModal.querySelectorAll('[data-rlgiftbtn]')].find(x => x.dataset.rlgiftbtn === window.__B.n); b.click(); }); await sleep(300);
t = await top();
ok(/Подарок/.test(t) && /5 зол/.test(t) && /Вещи/.test(t), 'the gift window offers gold and things');
ok(await fits(), 'the gift window fits 360 px');
await shot('8_gift');
const rel0 = await page.evaluate(() => (G.UI.st.minor[window.__B.n] || {}).rel || 0);
await click('[data-rlg="g20"]');
ok(await page.evaluate((r0) => (G.UI.st.minor[window.__B.n] || {}).rel > r0 && G.UI.st.pc.gold === 40, rel0), 'a gift of 20 gold warms the relation');
ok(await page.evaluate(() => G.UI.st.history.some(h => /\[ДВИЖОК\] Герой подарил/.test(h.content))), 'the master learns of the gift');
await page.evaluate(() => G.UI.journal('npc')); await sleep(300);
await page.evaluate(() => { const b = [...G.UI.topModal.querySelectorAll('[data-rlgiftbtn]')].find(x => x.dataset.rlgiftbtn === window.__B.n); b.click(); }); await sleep(300);
await click('[data-rlg="g5"]');
ok(await page.evaluate(() => G.UI.st.pc.gold === 40), 'a second gift the same day is refused');
await page.evaluate(() => G.UI.closeModals());
// «🏛 Должность» from the card
await page.evaluate(() => G.UI.journal('npc')); await sleep(300);
await page.evaluate(() => { const b = [...G.UI.topModal.querySelectorAll('[data-rlpostbtn]')].find(x => x.dataset.rlpostbtn === window.__B.n); b.click(); }); await sleep(300);
t = await top();
ok(/Какую должность предложить/.test(t) && /Казначей/.test(t) && /(согласится|откажет)/.test(t), '«🏛 Должность» lists the posts for that person with the answers');
await page.evaluate(() => G.UI.closeModals());

// ---------------------------------------------------------------- the master's context and the secrets
ok(await page.evaluate(() => { const c = G.PR.context(G.UI.st); return /ЖИТЕЛИ — Вельград/.test(c) && /СВОБОДНЫЕ ИМЕНА/.test(c) && /ДВОР ГЕРОЯ/.test(c) && c.includes(window.__A.s); }), 'the master sees residents (with secrets), free names and the court');
const allText = await page.evaluate(() => document.body.innerText);
ok(R0.secrets.every(s => !allText.includes(s.slice(0, 24))), 'no secret anywhere on the page');
ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
console.log('V080 browser checks ' + (pass + fail) + ' failed ' + fail);
console.log(fail ? 'V080 BROWSER FAIL' : 'V080 BROWSER OK');
await browser.close();
process.exit(fail ? 1 : 0);
