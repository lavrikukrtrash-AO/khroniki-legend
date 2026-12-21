// v0.6.8 browser checks: the hideout screen — the sheet button, the places to settle (what fits here and what does not), founding,
// the header and five tabs at 360 px, building and the job line, a night at home, cooking, training, study, prayer, the harvest,
// the storeroom (things and gold), workers, a companion left at home and called back, adult acquaintances only, the log, raiders at
// the door (the sheet mark, «К оружию!», the fight next turn), the house on the map, the view from afar.
// Usage: node tests/v068.browser.mjs   (SHOTS=1 also writes previews/v068/*.png)
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const SHOTS = !!process.env.SHOTS, outDir = path.join(root, 'previews', 'v068'); if (SHOTS) fs.mkdirSync(outDir, { recursive: true });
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
const until = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await page.evaluate(fn)) return true; await sleep(100); } return false; };
const click = async sel => { const r = await page.evaluate(s => { const b = document.querySelector('.modal.hideoutm ' + s) || document.querySelector(s); if (!b) return 'missing'; if (b.disabled) return 'disabled'; b.click(); return 'ok'; }, sel); await sleep(200); return r; };
const yes = async () => { await page.evaluate(() => { const b = document.querySelector('.modal.cfm #bYes') || document.querySelector('#bYes'); if (b) b.click(); }); await sleep(250); };
const tab = async t => { await click('[data-hotab="' + t + '"]'); };
const pane = () => page.evaluate(() => { const p = document.querySelector('.modal.hideoutm [data-hopane]'); return p ? p.dataset.hopane : ''; });
const scrollTo = async sel => { if (SHOTS) { await page.evaluate(s => { const c = document.querySelector('.modal.hideoutm ' + s), sc = document.querySelector('.modal.hideoutm .scroll'); if (c && sc) sc.scrollTop = Math.max(0, c.offsetTop - 70); }, sel); await sleep(150); } };
const width = () => page.evaluate(() => { const m = document.querySelector('.modal.hideoutm'); return m ? Math.max(m.scrollWidth, document.documentElement.scrollWidth) : 0; });

await page.goto(url, { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => {
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false; G.MOCK.malformed = false; G.UI.noDice = true;
  const pc = G.E.newChar({ name: 'Ярина', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, 'f'); pc.gold = 1500; pc.lvl = 5; pc.hp = pc.hpMax = 44; pc.xp = G.R.XP[4];
  const st = G.DM.newState(pc, 4); st.region = 'gate'; st.turn = 12; st.lastLongRest = 0;
  G.E.addItem(pc, 'rations', 3, true); G.E.addItem(pc, 'torch', 2, true);
  st.npcRel.greta = 1; st.npcRel.marta = 1; st.minor['Агния'] = { age: 31, note: 'травница' }; st.minor['Луша'] = { age: 12, note: 'девочка с рынка' };
  G.HO.raidChance = () => 0; // no random raids in this run; the raid below is called on purpose
  G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals(); G.UI.renderGame();
});
await sleep(300);

// ---- the sheet button, the founding screen
await page.evaluate(() => G.UI.sheet()); await sleep(250);
ok(await page.evaluate(() => { const b = document.querySelector('#bHome'); return !!b && /Убежище/.test(b.textContent); }), 'the sheet has «🏠 Убежище»');
await page.evaluate(() => document.querySelector('#bHome').click()); await sleep(300);
let f = await page.evaluate(() => { const m = document.querySelector('.modal.hideoutm'); const card = k => m.querySelector('[data-hosite="' + k + '"]'); const btn = k => m.querySelector('[data-hofound="' + k + '"]');
  return { sites: m.querySelectorAll('[data-hosite]').length, cellar: !btn('cellar').disabled, house: !btn('house').disabled, cave: btn('cave').disabled, caveWhy: card('cave').textContent, name: !!m.querySelector('#hoName'), where: /Вельград/.test(m.textContent) }; });
ok(f.sites === 7 && f.cellar && f.house && f.cave && /диких землях/.test(f.caveWhy) && f.name && f.where, 'seven places; a cellar or a house here; a cave only in the wilds: ' + JSON.stringify(f).slice(0, 200));
ok(await width() <= 362, 'the founding screen fits 360 px');
await shot('01_found');
await page.evaluate(() => { document.querySelector('#hoName').value = 'Нора у Чёрного ручья'; }); await click('[data-hofound="cellar"]');
ok(await page.evaluate(() => /Обосноваться: подвал/.test((document.querySelector('.modal.cfm') || {}).textContent || '')), 'founding asks first');
await yes();
f = await page.evaluate(() => { const st = G.UI.st, m = document.querySelector('.modal.hideoutm'); return { ho: !!st.ho, name: st.ho && st.ho.name, gold: st.pc.gold, head: m.textContent, tabs: m.querySelectorAll('[data-hotab]').length, pane: (m.querySelector('[data-hopane]') || {}).dataset }; });
ok(f.ho && f.name === 'Нора у Чёрного ручья' && f.gold === 1440 && /ты здесь/.test(f.head) && /Защита/.test(f.head) && f.tabs === 5, 'founded: −60 gold, the header, five tabs');
const tabFit = await page.evaluate(() => { const t = document.querySelector('.modal.hideoutm .tabs'); return { sw: t.scrollWidth, cw: t.clientWidth }; });
ok(tabFit.sw <= tabFit.cw + 1, 'the five tabs fit without scrolling: ' + JSON.stringify(tabFit));
await shot('02_home');

// ---- building
await tab('build'); ok(await pane() === 'build', 'the build tab');
f = await page.evaluate(() => { const m = document.querySelector('.modal.hideoutm'); return { rooms: m.querySelectorAll('[data-horoom]').length, light: !!m.querySelector('[data-hobuild="shrine:light"]'), dark: !!m.querySelector('[data-hobuild="shrine:dark"]') }; });
ok(f.rooms === 11 && f.light && f.dark, 'eleven rooms; the altar light or dark');
ok(await click('[data-hobuild="hearth"]') === 'ok', 'build the hearth');
f = await page.evaluate(() => { const m = document.querySelector('.modal.hideoutm'); const j = m.querySelector('[data-hojob]'); return { job: j && j.textContent, gold: G.UI.st.pc.gold, other: m.querySelector('[data-hobuild="yard"]').disabled }; });
ok(f.job && /очаг/.test(f.job) && f.gold === 1415 && f.other, 'the job line; one building at a time: ' + f.job);
await shot('03_build');

// ---- a night at home: the hearth is done
await tab('home'); const d0 = await page.evaluate(() => G.UI.st.day);
ok(await click('#hoRest') === 'ok', 'sleep till morning');
f = await page.evaluate(() => { const st = G.UI.st; return { day: st.day, hearth: st.ho.rooms.hearth, cook: !!document.querySelector('.modal.hideoutm #hoCook'), log: st.log.slice(-3).map(l => l.s).join(' | ') }; });
ok(f.day === d0 + 1 && f.hearth === 1 && f.cook && /Ночь в убежище/.test(f.log), 'a day passed, the kitchen stands, cooking is there: ' + f.log.slice(0, 160));
ok(await click('#hoCook') === 'ok' && await page.evaluate(() => G.UI.st.pc.temp > 0), 'supper: temporary hit points');
ok(await page.evaluate(() => { const b = document.querySelector('.modal.hideoutm #hoCook'); return b && b.disabled && /уже готовил/.test(b.closest('.card').textContent); }), 'cooking once a day, the reason shown');

// ---- a grown hideout (built by the engine), every action on the home tab
await page.evaluate(() => {
  const st = G.UI.st, h = st.ho; h.rooms.hearth = 2; h.rooms.yard = 1; h.rooms.library = 2; h.rooms.shrine = 1; h.shrine = 'light'; h.rooms.garden = 1; h.rooms.workshop = 1; h.rooms.quarters = 2; h.slots = 0;
  h.crop.rations = 3; h.crop.herbs = 2; h.gold = 200; G.HO.hire(st, 'cook'); G.HO.hire(st, 'guard');
  st.quests.q_cart = { title: 'Пропавший обоз', state: 'active', desc: 'Найти обоз.' };
  G.UI.hideout('home');
});
await sleep(300);
f = await page.evaluate(() => { const m = document.querySelector('.modal.hideoutm'); return ['#hoRest', '#hoCook', '#hoTrain', '#hoStudy', '#hoResearch', '#hoPray', '#hoAltar', '#hoHarvest', '#hoCraft', '#hoFeast', '#hoInvite'].filter(s => !m.querySelector(s)); });
ok(!f.length, 'every action is on the home tab; missing: ' + f.join(','));
ok(await page.evaluate(() => [...document.querySelectorAll('.modal.hideoutm #hoGuest option')].map(o => o.value).every(v => v !== 'Луша')), 'a child is never in the guest list');
await shot('04_home_full');
const xp0 = await page.evaluate(() => G.UI.st.pc.xp);
ok(await click('#hoTrain') === 'ok' && await page.evaluate(x => G.UI.st.pc.xp > x, xp0), 'training gives experience');
ok(await page.evaluate(() => document.querySelector('.modal.hideoutm #hoTrain').disabled), 'training once a day');
await page.evaluate(() => { document.querySelector('.modal.hideoutm #hoStudyW').value = 'arcana'; });
ok(await click('#hoStudy') === 'ok' && await page.evaluate(() => (G.SK.ensure(G.UI.st.pc).prac.arcana || 0) >= 2), 'study gives practice');
await page.evaluate(() => { G.DK.hero(G.UI.st.pc).corr = 6; });
ok(await click('#hoPray') === 'ok' && await page.evaluate(() => G.DK.hero(G.UI.st.pc).corr === 5), 'prayer: скверна −1');
ok(await click('#hoHarvest') === 'ok' && await page.evaluate(() => (G.E.findItem(G.UI.st.pc, 'rations') || {}).qty >= 5), 'the harvest goes to the bag');
await scrollTo('#hoFeast'); await shot('05_home_actions');
await page.evaluate(() => { const b = document.querySelector('.modal.hideoutm [data-hofeast][value="Капитан Грета Вдовья"]'); if (b) b.checked = true; });
const rel0 = await page.evaluate(() => G.UI.st.npcRel.greta);
await click('#hoFeast');
ok(await until(() => !G.UI.busy && G.UI.st.npcRel.greta >= 2, 8000) && rel0 === 1, 'a feast: Грета likes the hero more, the master plays it');
ok(await page.evaluate(() => G.UI.st.history.some(m => m.role === 'user' && /пир/i.test(m.content))), 'the feast went to the master');
await page.evaluate(() => { G.UI.st.pendingRoll = null; G.UI.closeModals(); }); // the mock master may ask for a roll after the feast

// ---- the storeroom
await page.evaluate(() => G.UI.hideout('stash')); await sleep(300);
ok(await pane() === 'stash', 'the storeroom tab');
const ti = await page.evaluate(() => G.UI.st.pc.inv.findIndex(i => i.id === 'torch'));
ok(await click('[data-hoput="' + ti + '"]') === 'ok' && await page.evaluate(() => G.UI.st.ho.stash.some(i => i.id === 'torch' && i.qty === 2) && !G.E.findItem(G.UI.st.pc, 'torch')), 'torches into the storeroom');
ok(await page.evaluate(() => document.querySelectorAll('.modal.hideoutm [data-hostash]').length === 1), 'one row in the storeroom');
ok(await click('[data-hotake="0:1"]') === 'ok' && await page.evaluate(() => G.E.findItem(G.UI.st.pc, 'torch').qty === 1 && G.UI.st.ho.stash[0].qty === 1), 'take one torch');
const tg = await page.evaluate(() => G.UI.st.ho.gold);
ok(await click('[data-hogold="50"]') === 'ok' && await page.evaluate(g => G.UI.st.ho.gold === g + 50, tg), 'fifty gold into the treasury');
ok(await page.evaluate(() => !document.querySelector('.modal.hideoutm [data-hobag]') || [...document.querySelectorAll('.modal.hideoutm [data-hobag]')].every(r => !G.UI.st.pc.inv[+r.dataset.hobag].eq)), 'worn things are not offered');
await shot('06_stash');

// ---- people
await tab('people'); ok(await pane() === 'people', 'the people tab');
f = await page.evaluate(() => { const m = document.querySelector('.modal.hideoutm'); return { w: m.querySelectorAll('[data-howorker]').length, cook: /Рассчитать/.test(m.querySelector('[data-howorker="cook"]').textContent), herb: !m.querySelector('[data-hohire="herbalist"]').disabled }; });
ok(f.w === 5 && f.cook && f.herb, 'five kinds of workers; the cook is hired; a herbalist can be');
ok(await click('[data-hohire="herbalist"]') === 'ok' && await page.evaluate(() => !!G.UI.st.ho.workers.herbalist && /травни/.test(document.querySelector('.modal.hideoutm [data-howorker="herbalist"]').textContent)), 'a herbalist hired');
await page.evaluate(() => { const st = G.UI.st; G.PT.join(st, G.PT.who(st, 'Марта')); G.UI.hideout('people'); }); await sleep(250);
const mname = await page.evaluate(() => (G.PT.list(G.UI.st)[0] || {}).name);
ok(mname && await click('[data-holeave="' + mname + '"]') === 'ok' && await page.evaluate(() => !G.PT.list(G.UI.st).length && !!document.querySelector('.modal.hideoutm [data-hocall]')), 'Марта stays at home: ' + mname);
ok(await click('[data-hocall="' + mname + '"]') === 'ok' && await page.evaluate(() => G.PT.list(G.UI.st).length === 1 && !G.UI.st.ho.home.length), 'and comes along again');
f = await page.evaluate(() => [...document.querySelectorAll('.modal.hideoutm #hoSettleW option')].map(o => o.value));
ok(f.includes('Агния') && !f.includes('Луша') && !f.some(v => /Марта/.test(v)), 'only adults, not companions, can be asked to live there: ' + f.join(', '));
await shot('07_people');

// ---- the log
await tab('log'); f = await page.evaluate(() => [...document.querySelectorAll('.modal.hideoutm [data-holog]')].map(x => x.textContent));
ok(f.length >= 4 && /Готово: очаг/.test(f.join('|')) && /Основано убежище «Нора у Чёрного ручья»/.test(f[f.length - 1]), 'the log, newest first: ' + f.length);
await shot('08_log');
ok(await width() <= 362, 'the hideout fits 360 px');

// ---- raiders at the door
await page.evaluate(() => { const st = G.UI.st; G.HO.raid(st, 'widows', true); G.UI.closeModals(); G.UI.sheet(); }); await sleep(250);
ok(await page.evaluate(() => /⚔/.test(document.querySelector('#bHome').textContent)), 'the sheet button shows the raid');
await page.evaluate(() => document.querySelector('#bHome').click()); await sleep(300); await tab('home');
f = await page.evaluate(() => { const m = document.querySelector('.modal.hideoutm'); return { fight: (m.querySelector('[data-hofight]') || {}).textContent || '', btn: !!m.querySelector('#hoFight'), rest: m.querySelector('#hoRest').disabled }; });
ok(/налётчики/.test(f.fight) && f.btn && f.rest, 'raiders at the door, «К оружию!», nothing else to do: ' + f.fight);
await shot('09_raid');
await click('#hoFight');
ok(await until(() => !!G.UI.st.combat, 9000), 'the fight starts'); await until(() => !G.UI.busy, 5000);
ok(await page.evaluate(() => G.UI.st.ho.fight && G.UI.st.ho.fight.started && G.UI.st.combat.enemies.length > 0), 'the enemies are the raiders');
await shot('10_fight');
await page.evaluate(() => { const st = G.UI.st; st.combat.enemies.forEach(e => { e.hp = 0; e.dead = true; }); st.combat.result = 'victory'; st.combat.over = true; G.C.finish(st); st.combat = null; G.UI.renderGame(); });
ok(await page.evaluate(() => !G.UI.st.ho.fight && G.UI.st.ho.log.some(l => /отбил/.test(l.s))), 'beaten off: in the log');

// ---- the map, the view from afar
await page.evaluate(() => { G.UI.closeModals(); G.UI.map(); }); await sleep(350);
ok(await page.evaluate(() => !!document.querySelector('[data-homark]')), 'a little house on the map');
await shot('11_map');
await page.evaluate(() => { G.UI.closeModals(); G.UI.st.region = 'mire'; G.UI.hideout('home'); }); await sleep(300);
f = await page.evaluate(() => { const m = document.querySelector('.modal.hideoutm'); return { away: /Ты не в убежище/.test(m.textContent), go: !!m.querySelector('#hoGo'), dist: /дн\. пути/.test(m.textContent) }; });
ok(f.away && f.go && f.dist, 'from afar: how far, «Путь туда»');
await tab('stash'); ok(await page.evaluate(() => document.querySelector('.modal.hideoutm [data-hogold="50"]').disabled), 'the storeroom only at home');
await shot('12_away');

ok(!errors.length, 'no page errors: ' + errors.join(' | ').slice(0, 300));
await browser.close();
console.log(fail ? 'V068 BROWSER FAILED ' + fail + '/' + (pass + fail) : 'V068 BROWSER OK ' + pass + ' checks, 0 failed');
process.exit(fail ? 1 : 0);
