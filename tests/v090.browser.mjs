// v0.9.0 browser checks: «🏙 Города» (fame per town with the two-sided bar, the law tab with the stars, the bounty and paying,
// giving yourself up, the news the hero has heard), the mark under the place name (fame, wanted, recognised), the map lines;
// the court's «Штаб» tab (hall, slots, building, stopping) and the banner (pixel banner in the header and on the map, the editor
// with divisions, tinctures, 23 charges and the motto, the blazon changing live); «🎲 Корчма» opened by the player's words
// and from the trade bar, the sheet and the menu: choosing the game, the opponent and the stake, dice (marking, re-rolling),
// arm-wrestling, the drinking contest, tales, the result and «ещё раз», leaving mid-game loses; no tavern in the wilds;
// markup shown as text, 360 px, no page errors.
// Usage: node tests/v090.browser.mjs   (SHOTS=1 also writes previews/v090/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v090'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const click = async (sel) => { const r = await page.evaluate((s) => { const l = [...document.querySelectorAll('.modal')], m = l[l.length - 1], e = (m || document).querySelector(s); if (!e || e.disabled) return false; e.click(); return true; }, sel); await sleep(250); return r; };
const yes = () => click('#bYes');
const send = async (t) => { await page.evaluate((t) => { document.querySelector('#inp').value = t; document.querySelector('#bSend').click(); }, t); await sleep(700); };

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
const R0 = await page.evaluate(() => {
  G.SK.manual = false; G.UI.noDice = true; G.TV.chance = () => 0;
  const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls: 'fighter', bg: 'convict', gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 7); st.pc.gold = 300; G.UI.st = st; G.UI.game(); G.UI.closeModals();
  G.LLM.mock = () => 'Дождь. Пепел. Ты стоишь у ворот.\n[NOTES тихо]';
  const ops = G.TG.opps(st); window.__O = ops.map(p => p.id);
  return { here: G.MAP.here(st), ops: ops.map(p => ({ id: p.id, n: p.n, f: p.f, dat: G.FK.forms(p.f)[2] || p.f, s: p.s })) };
});
ok(R0.here === 'velgrad' && R0.ops.length >= 5, 'the hero is in Velgrad with residents to play: ' + R0.ops.length);

// ---------------------------------------------------------------- «Города»: fame
await page.evaluate(() => { G.TW.addFame(G.UI.st, 'velgrad', 3, 'спасла лекаря', { free: true }); G.TW.addFame(G.UI.st, 'olkhovka', -3, 'драка', { free: true }); G.UI.renderGame(); });
const badge = await page.evaluate(() => (document.querySelector('[data-twbadge]') || {}).textContent || '');
ok(/Знакомое лицо/.test(badge), 'the place name carries this town\'s fame: ' + badge);
await page.evaluate(() => G.UI.towns('fame')); await sleep(250);
let t = await top();
ok(/Слава/.test(t) && /Закон/.test(t) && /Вести/.test(t), 'three tabs');
ok(/Вельград/.test(t) && /Знакомое лицо/.test(t) && /\+3/.test(t), 'here: Velgrad, its level and value: ' + t.slice(0, 200));
ok(/Ольховк/.test(t) && /Косые взгляды|Дурная/.test(t), 'another place with its own (bad) fame');
ok(await page.evaluate(() => !!document.querySelector('.townsm [data-twhere] span[style*="left:50%"]')), 'the two-sided bar grows right for good fame');
ok(await fits(), 'the towns screen fits 360 px');
await shot('1_towns_fame');

// ---------------------------------------------------------------- the law
await page.evaluate(() => { G.TW.crime(G.UI.st, 'theft', { node: 'velgrad', seen: true, v: 'кошель купца' }); G.UI.towns('law'); }); await sleep(250);
t = await top();
ok(/⚑/.test(t) && /15 зол/.test(t) && /Кража/i.test(t), 'the law tab: the star, the bounty, the crime: ' + t.slice(0, 260));
ok(await page.evaluate(() => !!document.querySelector('#twPay') && !document.querySelector('#twPay').disabled && !!document.querySelector('#twJail') && !!document.querySelector('#twBribe')), 'pay, give up, bribe — on the spot');
await page.evaluate(() => G.UI.renderGame());
ok(/⚑/.test(await page.evaluate(() => (document.querySelector('[data-twbadge]') || {}).textContent || '')), 'the red mark under the place name');
await page.evaluate(() => G.UI.towns('law')); await sleep(200);
await shot('2_towns_law');
const g0 = await page.evaluate(() => G.UI.st.pc.gold);
await click('#twPay'); await yes();
const paid = await page.evaluate(() => ({ g: G.UI.st.pc.gold, s: G.TW.stars(G.UI.st, 'velgrad'), h: G.UI.st.history.slice(-1)[0].content }));
ok(paid.g === g0 - 15 && paid.s === 0 && /штраф 15/.test(paid.h), 'the fine is paid, the bounty is gone, the master hears: ' + JSON.stringify(paid).slice(0, 160));
await page.evaluate(() => { G.TW.crime(G.UI.st, 'assault', { node: 'velgrad', seen: true, v: 'стражник' }); G.UI.towns('law'); }); await sleep(200);
const d0 = await page.evaluate(() => G.UI.st.day);
await click('#twJail'); await yes();
const jail = await page.evaluate(() => ({ d: G.UI.st.day, s: G.TW.stars(G.UI.st, 'velgrad') }));
ok(jail.d > d0 && jail.s === 0, 'giving up: days pass behind bars, the bounty is gone: ' + JSON.stringify(jail));
await page.evaluate(() => { const st = G.UI.st; G.TW.crime(st, 'murder', { node: 'velgrad', seen: true, v: 'Корней' }); st.town.alert = { t: (st.turn || 0) + 1, node: 'velgrad' }; G.UI.closeModals(); G.UI.renderGame(); });
ok(/узнали/.test(await page.evaluate(() => (document.querySelector('[data-twbadge]') || {}).textContent || '')), 'recognised: the mark says so');
await page.evaluate(() => G.UI.towns('law')); await sleep(200);
ok(/★★★/.test(await top()) && await page.evaluate(() => !!document.querySelector('[data-twalert]')), 'three stars for murder and the alert card');
// news the hero has heard
await page.evaluate(() => { const st = G.UI.st; st.town.alert = null; G.TW.pardon(st, 'all'); st.day += 40; G.LF.sync(st); st.life.heard.velgrad = st.day; st.life.heard.olkhovka = st.day; G.UI.towns('news'); }); await sleep(250);
const news = await page.evaluate(() => document.querySelectorAll('.townsm [data-twnews]').length);
ok(news > 0, 'the news tab lists what the hero has heard: ' + news);
await shot('3_towns_news');
// the map
await page.evaluate(() => { G.UI.closeModals(); G.UI.map('velgrad'); }); await sleep(400);
ok(/Слава/.test(await page.evaluate(() => (document.querySelector('[data-mapfame]') || {}).textContent || '')), 'the map shows the fame of the place');
await page.evaluate(() => G.UI.closeModals());

// ---------------------------------------------------------------- the court: «Штаб» and the banner
await page.evaluate(() => { const st = G.UI.st; st.pc.gold = 400; G.RL.found(st, 'Серая <b>Роза</b>', 'order'); const R = G.RL.get(st); R.gold = 400; G.UI.court('hq'); }); await sleep(300);
t = await top();
ok(/Штаб/.test(t) && /Временный лагерь/.test(t) && /Казарма/.test(t) && /Дозорная башня/.test(t), 'the «Штаб» tab: the camp and every building');
ok(await page.evaluate(() => { const i = document.querySelector('.courtm [data-rlhead] img[data-banner]'); return !!i && i.complete && i.naturalWidth === 36; }), 'the pixel banner hangs in the court header');
ok(await page.evaluate(() => !document.querySelector('.courtm').innerHTML.includes('<b>Роза')), 'markup in the name is not rendered');
await click('[data-hqb="hall"]'); await yes();
t = await top();
ok(/Строится/.test(t) && /Дом собраний/.test(t), 'the hall is being built: ' + (t.match(/Строится[^.]*/) || [''])[0]);
ok(await page.evaluate(() => document.querySelector('[data-hqb="tower"]').disabled), 'one building at a time');
await shot('4_court_hq');
await click('[data-hqcancel]'); await yes();
ok(await page.evaluate(() => !G.HQ.get(G.UI.st).q && G.RL.get(G.UI.st).gold === 400 - 25 + 12), 'stopping returns half the gold');
await click('[data-hqb="hall"]'); await yes();
await page.evaluate(() => { const st = G.UI.st; for (let i = 0; i < 3; i++) { st.day++; G.DM.tick(st); } G.UI.court('hq'); }); await sleep(250);
ok(/Дом собраний/.test(await top()) && await page.evaluate(() => G.HQ.lv(G.UI.st, 'hall') === 1 && G.HQ.cap(G.UI.st) === 25), 'built over the days: room for 25');
// the editor
await click('[data-hqedit]'); await sleep(200);
const ed = await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); return { divs: m.querySelectorAll('[data-bdiv]').length, chs: m.querySelectorAll('[data-bch]').length, sw: m.querySelectorAll('[data-bsw]').length, prev: !!m.querySelector('[data-bprev] img'), bl: m.querySelector('[data-bblazon]').textContent }; });
ok(ed.divs === 10 && ed.chs === 24 && ed.sw === 21 && ed.prev, 'the editor: 10 fields, 24 charges, 3×7 tinctures, the preview: ' + JSON.stringify(ed));
await click('[data-bdiv="chief"]'); await click('[data-bsw="t1|gules"]'); await click('[data-bsw="t2|argent"]'); await click('[data-bch="wolf"]'); await click('[data-bsw="tc|or"]');
await page.evaluate(() => { const i = document.querySelector('#bMotto'); i.value = 'Верность <i>и</i> сталь'; i.oninput(); });
const bl = await page.evaluate(() => [...document.querySelectorAll('.modal')].pop().querySelector('[data-bblazon]').textContent);
ok(/В червлёном поле под серебряной главой золотой волк/.test(bl) && /девиз/.test(bl) && !/<i>/.test(bl), 'the blazon changes as you choose: ' + bl);
ok(await fits(), 'the editor fits 360 px');
await shot('5_banner_editor');
await click('#bOk'); await sleep(250);
const arms = await page.evaluate(() => JSON.stringify(G.RL.get(G.UI.st).arms));
ok(/"d":"chief"/.test(arms) && /"c":"wolf"/.test(arms) && /"m":"Верность и сталь"/.test(arms), 'the banner is saved, the motto cleaned: ' + arms);
ok(/золотой волк/.test(await top()), 'the court shows the new blazon');
await shot('6_court_banner');
await page.evaluate(() => { G.UI.closeModals(); G.UI.map('velgrad'); }); await sleep(400);
ok(await page.evaluate(() => !!document.querySelector('[data-mapbanner] img[data-banner]')), 'the banner over the seat on the map');
await page.evaluate(() => G.UI.closeModals());

// ---------------------------------------------------------------- «Корчма»: the player's words open the table
const op = R0.ops[0];
await send('Подсаживаюсь и предлагаю ' + op.dat + ' сыграть в кости на пару монет');
ok(await page.evaluate(() => !!document.querySelector('.modal.tavernm')), 'the words open the tavern table');
t = await top();
ok(/Кости/.test(t) && /На локтях/.test(t) && /перепьёт/.test(t) && /Байки/.test(t), 'four games');
ok(/ставит до/.test(t) && /Ставка/.test(t), 'opponents with their purse, and stakes');
ok(R0.ops.every(o => !t.includes(o.s)), 'residents\' secrets are never shown');
ok(await fits(), 'the tavern fits 360 px');
await shot('7_tavern_setup');
await click('[data-tgst="5"]');
await click('#tgGo');
ok(await page.evaluate(() => G.UI.st.game && G.UI.st.game.kind === 'dice' && document.querySelectorAll('[data-tgdie]').length === 3), 'three dice on the table');
await click('[data-tgdie="0"]'); await click('[data-tgdie="2"]');
ok(await page.evaluate(() => G.UI._tg.mask[0] && !G.UI._tg.mask[1] && G.UI._tg.mask[2]), 'tapping marks dice');
await shot('8_tavern_dice');
await click('#tgRe');
const dres = await page.evaluate(() => ({ done: G.UI.st.game.done, odice: document.querySelectorAll('[data-tgodice] span[style*="grid"]').length, res: (document.querySelector('[data-tgres]') || {}).textContent || '' }));
ok(dres.done && dres.odice === 3 && /Победа|Поражение|Ничья/.test(dres.res), 'the opponent rolls, the result: ' + dres.res);
await shot('9_tavern_dice_result');
ok(await page.evaluate(() => /Кости · /.test(G.UI.st.log.map(l => l.s).join('\n')) && /\[ДВИЖОК\] Игра в корчме/.test(G.UI.st.history.slice(-1)[0].content)), 'the log line and the master hears');
// arm-wrestling against another resident
await click('#tgNew');
await page.evaluate((id) => { G.UI._tg.vs = id; }, R0.ops[1].id);
await click('[data-tgk="arm"]'); await click('[data-tgst="1"]'); await click('#tgGo');
ok(await page.evaluate(() => G.UI.st.game.kind === 'arm' && !!document.querySelector('[data-tgarm]')), 'the arm-wrestling bar');
await shot('10_tavern_arm');
for (let i = 0; i < 10 && await page.evaluate(() => !G.UI.st.game.done); i++) await click('[data-tga="push"]');
ok(await page.evaluate(() => G.UI.st.game.done), 'arm-wrestling ends');
// drinking
await click('#tgNew'); await page.evaluate((id) => { G.UI._tg.vs = id; }, R0.ops[2].id);
await click('[data-tgk="drink"]'); await click('[data-tgst="favor"]'); await click('#tgGo');
ok(await page.evaluate(() => G.UI.st.game.kind === 'drink' && G.UI.st.game.stake.favor === 1), 'drinking for a favour');
await click('[data-tga="drink"]');
await shot('11_tavern_drink');
for (let i = 0; i < 12 && await page.evaluate(() => !G.UI.st.game.done); i++) await click('[data-tga="bottoms"]');
ok(await page.evaluate(() => G.UI.st.game.done), 'the drinking contest ends');
// tales
await click('#tgNew'); await page.evaluate((id) => { G.UI._tg.vs = id; }, R0.ops[3].id);
await click('[data-tgk="tale"]'); await click('[data-tgst="1"]'); await click('#tgGo');
await click('[data-tga="scary"]');
ok(/Круг 2 из 3/.test(await top()), 'tales: round two');
await shot('12_tavern_tale');
await click('[data-tga="heroic"]'); await click('[data-tga="tall"]');
ok(await page.evaluate(() => G.UI.st.game.done && !!document.querySelector('[data-tgres]')), 'three tales and the verdict');
// once more, then leave mid-game
const before = await page.evaluate(() => G.UI.st.games.log.length);
await click('#tgAgain');
ok(await page.evaluate(() => G.UI.st.game && !G.UI.st.game.done && G.UI.st.game.kind === 'tale'), '«ещё раз» starts the same game');
await page.evaluate(() => [...document.querySelectorAll('.modal.tavernm')].pop().querySelector('[data-x]').click()); await sleep(250);
ok(await page.evaluate((b) => !G.UI.st.game && G.UI.st.games.log.length === b + 1 && /проиграла/.test(G.UI.st.games.log.slice(-1)[0].s), before), 'leaving mid-game loses it');
// the trade bar, the sheet, the menu
await page.evaluate(() => G.UI.renderGame()); await sleep(200);
ok(await page.evaluate(() => !!document.querySelector('#tradebar #bTavern')), 'the trade bar has «🎲 Корчма»');
await page.evaluate(() => G.UI.sheet()); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('#bTowns') && !!document.querySelector('#bTavern2')), 'the sheet: «Города» and «Корчма»');
await page.evaluate(() => { G.UI.closeModals(); G.UI.menu(); }); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('#mTowns') && !!document.querySelector('#mTavern')), 'the menu: «Города» and «Корчма»');
await page.evaluate(() => G.UI.closeModals());
// the master offers a game
await page.evaluate((n) => { G.LLM.mock = () => 'Корчма гудит. Кто-то стучит кружкой: на локтях?\n[GAME kind=arm vs="' + n + '"]'; }, R0.ops[4].n);
await send('Осматриваю корчму');
ok(await page.evaluate((id) => !!document.querySelector('.modal.tavernm') && G.UI._tg.kind === 'arm' && G.UI._tg.vs === id, R0.ops[4].id), 'the master\'s [GAME] opens the table with that person');
await page.evaluate(() => G.UI.closeModals());
// the wilds
await page.evaluate(() => { const st = G.UI.st; st.region = G.MAP.NODES.barrows.entry; G.UI.tavern(); }); await sleep(250);
ok(await page.evaluate(() => !document.querySelector('.modal.tavernm')), 'no tavern in the wilds');
ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
console.log('V090 browser checks ' + (pass + fail) + ' failed ' + fail);
console.log(fail ? 'V090 BROWSER FAIL' : 'V090 BROWSER OK');
await browser.close();
process.exit(fail ? 1 : 0);
