// v0.5.4 QA: exploratory run of the REAL game page in headless Chrome (360px phone width) against the LIVE master chains.
// The page gets a DQNative bridge to the node native shim (keys stay in node, never printed). usage: node tests/qa_browser.mjs <hero: m|f|n> [--mock]
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const HERO = process.argv[2] || 'm', MOCK = process.argv.includes('--mock');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CFG = { m: { race: 'dwarf', cls: 'fighter', bg: 'deserter', al: 'lg', name: 'Торгрим', hair: 'black', marks: 'scar_brow', free: 'Шрам <img src=x onerror="window.__xss=1"> от секиры' },
  f: { race: 'tiefling', cls: 'warlock', bg: 'scribe', al: 'cn', name: 'Мора', hair: 'white', marks: 'tattoo_arm', free: 'Серебряное кольцо в брови' },
  n: { race: 'elf', cls: 'rogue', bg: 'convict', al: 'ne', name: 'Лис', hair: 'red', marks: 'tattoo_arm', free: '' } }[HERO];
const outDir = root + '/previews/qa-' + HERO; fs.mkdirSync(outDir, { recursive: true });
let pageRef = null;
globalThis.window = { DQ_llm: (id, ev, d) => { if (pageRef) pageRef.evaluate((id, ev, d) => window.DQ_llm(id, ev, d), id, ev, d).catch(() => {}); } };
const shim = require('./native_shim.cjs'); shim.install(); const nat = globalThis.window.DQNative;
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); pageRef = page;
await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const issues = [], jsErrors = [], notes = [];
const issue = (sev, area, msg) => { issues.push({ sev, area, msg: String(msg).slice(0, 300) }); console.log('ISSUE', sev, area, String(msg).slice(0, 200)); };
page.on('pageerror', e => { jsErrors.push(e.message); issue('high', 'js', 'pageerror: ' + e.message); });
page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) { jsErrors.push(m.text()); issue('med', 'js', 'console.error: ' + m.text()); } });
await page.exposeFunction('__nchat', (id, cfg, body) => nat.chat(id, cfg, body));
await page.exposeFunction('__ncancel', (id) => { try { nat.cancel(id); } catch (e) {} });
await page.evaluateOnNewDocument(() => { window.DQNative = { hasKey: () => true, setKey() {}, clearKey() {}, isOnline: () => true, cancel: (id) => window.__ncancel(id), chat: (id, c, b) => window.__nchat(id, c, b) }; });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = async n => { await page.screenshot({ path: outDir + '/' + n + '.png' }); };
const click = async sel => { await page.waitForSelector(sel, { visible: true, timeout: 8000 }); await page.$eval(sel, e => e.click()); await sleep(200); };
// ---- generic scanners
const scan = async (where) => {
  const r = await page.evaluate(() => {
    const out = [], W = window.innerWidth;
    if (document.documentElement.scrollWidth > W + 1) out.push('page scrolls horizontally: ' + document.documentElement.scrollWidth + ' > ' + W);
    const vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
    document.querySelectorAll('body *').forEach(e => {
      if (!vis(e) || e.closest('svg') || e.tagName === 'CANVAS') return; const r = e.getBoundingClientRect();
      if (r.right > W + 2 && !e.closest('.scroll') ) out.push('overflow right: ' + e.tagName + '.' + (e.className || '') + '#' + (e.id || '') + ' ' + Math.round(r.right) + ' "' + (e.textContent || '').trim().slice(0, 30) + '"');
      if ((e.tagName === 'BUTTON' || e.classList.contains('card') || e.classList.contains('chip')) && e.scrollWidth > e.clientWidth + 3 && getComputedStyle(e).overflow !== 'visible') out.push('clipped text: ' + (e.textContent || '').trim().slice(0, 40));
    });
    const txt = document.body.innerText || '';
    ['undefined', 'NaN', '[object', 'null'].forEach(w => { if (txt.toLowerCase().includes(w.toLowerCase()) && (w !== 'null' || /(^|[^a-zа-я])null([^a-zа-я]|$)/i.test(txt))) out.push('raw "' + w + '" in visible text'); });
    const tags = txt.match(/\[(ACTIONS|NOTES|CHECK|ITEM|GOLD|XP|COMBAT|INTIMATE|BOND|FLAG|REP|ALIGN|POWER|ORG|TITLE|SCENE)\b[^\]]{0,40}/g); if (tags) out.push('protocol tag leaked: ' + tags.slice(0, 3).join(' | '));
    const ids = txt.match(/(^|\s)[a-z]{3,}_[a-z_]{2,}(?=\s|$|[.,;)])/g); if (ids) out.push('raw item id visible: ' + ids.slice(0, 3).join(','));
    return out;
  });
  if (r.some(m => /protocol tag leaked/.test(m))) { const lk = await page.evaluate(() => { const st = G.UI.st; if (!st) return null; const out = []; st.log.forEach((l, i) => { const k = (l.s || '').search(/\[(NOTES|ACTIONS|CHECK|ITEM|GOLD|XP|COMBAT|INTIMATE|BOND|FLAG|REP|ALIGN)\b/); if (k >= 0) out.push({ i, t: l.t, ctx: l.s.slice(Math.max(0, k - 80), k + 120) }); }); return out.slice(0, 2); }); notes.push('leak ' + where + ': ' + JSON.stringify(lk)); }
  r.forEach(m => issue(/overflow|clipped|scrolls/.test(m) ? 'med' : 'high', 'ui:' + where, m));
  return r;
};
const idle = async (maxMs = 170000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const s = await page.evaluate(() => ({ dice: !!document.getElementById('dice') && document.getElementById('dice').style.display === 'flex', busy: !!(window.G && G.UI.busy), combat: !!(G.UI.st && G.UI.st.combat && !G.UI.st.combat.over), combatBusy: !!G.UI.combatBusy }));
    if (s.dice) { await page.$eval('#dice', e => e.click()).catch(() => {}); await sleep(250); await page.$eval('#dice', e => e.click()).catch(() => {}); await sleep(250); continue; }
    if (s.combat && !s.combatBusy) { await sleep(300); const again = await page.evaluate(() => document.getElementById('dice') && document.getElementById('dice').style.display === 'flex'); if (!again) return true; continue; }
    if (!s.busy && !s.combatBusy) { await sleep(400); const again = await page.evaluate(() => !!G.UI.busy || (document.getElementById('dice') && document.getElementById('dice').style.display === 'flex')); if (!again) return true; }
    await sleep(500);
  }
  issue('high', 'stuck', 'UI did not become idle in ' + maxMs + 'ms'); return false;
};
const lastDm = () => page.evaluate(() => { const l = G.UI.st.log.filter(x => x.t === 'dm').slice(-1)[0]; return l ? l.s : ''; });
const OPT_RE = /(?:^|\n)\s*(?:\d{1,2}[).]|[-•*▪])\s+\S[^\n]*(?:\n\s*(?:\d{1,2}[).]|[-•*▪])\s+\S[^\n]*)+\s*$|\[ACTIONS|(?:^|\n)\s*варианты\s*:/i;
const MASC = /(?<![а-яё])ты\s+(?:\S+\s+){0,2}?(вошёл|пришёл|ушёл|подошёл|вышел|зашёл|был|стал|устал|сделал|сказал|увидел|заметил|мог|хотел|остался|взял|достал|решил|понял|почувствовал)(?![а-яё])/gi;
const FEM = /(?<![а-яё])(вошла|пришла|ушла|подошла|вышла|зашла|была|стала|устала|сделала|сказала|увидела|заметила|могла|хотела|осталась|взяла|достала|решила|поняла|почувствовала)(?![а-яё])/gi;
const turnLog = [];
const say = async (text, label) => {
  await reviveIfDead('before-' + label);
  if (await inCombat()) await playCombat('before-' + label);
  const t0 = Date.now();
  await page.$eval('#inp', (e, t) => { e.value = t; e.dispatchEvent(new Event('input')); }, text);
  await click('#bSend'); const okIdle = await idle();
  await reviveIfDead('after-' + label);
  if (await inCombat()) { comLog.push('master started combat after: ' + label); await playCombat('after-' + label); }
  const dm = await lastDm(); const secs = Math.round((Date.now() - t0) / 1000);
  const rec = { label, input: text.slice(0, 60), secs, words: dm.split(/\s+/).length, opt: OPT_RE.test(dm), masc: (dm.match(MASC) || []).length, fem: (dm.match(FEM) || []).length, model: await page.evaluate(() => { const l = G.UI.st.log.filter(x => x.t === 'dm').slice(-1)[0]; return l && l.model || ''; }), idle: okIdle, text: dm.slice(0, 420).replace(/\n+/g, ' / '), errs: await page.evaluate(() => G.UI.st.log.slice(-4).filter(l => l.t === 'err' || l.t === 'sys').map(l => l.s.slice(0, 140))), api: shim.stats.slice(-3).map(x => x.model + ':' + x.status + ':' + Math.round(x.ms / 1000) + 's' + (x.err ? '(' + String(x.err).slice(0, 30) + ')' : '')) };
  turnLog.push(rec); console.log('turn', JSON.stringify(Object.assign({}, rec, { text: undefined })), '\n   TEXT:', rec.text.slice(0, 200), rec.errs.length ? '\n   ERRS: ' + JSON.stringify(rec.errs) : '', '\n   API:', rec.api.join(' '));
  if (rec.opt) issue('high', 'prompt', 'option list in reply after "' + label + '": ' + dm.slice(-200).replace(/\n/g, ' / '));
  if (HERO === 'f' && rec.masc) issue('med', 'gender', 'masculine forms about heroine after "' + label + '": ' + (dm.match(MASC) || []).join(', '));
  if (HERO === 'm' && rec.fem && /(ты\s+(?:\S+\s+){0,2}?(вошла|пришла|ушла|подошла))/i.test(dm)) issue('med', 'gender', 'feminine forms about male hero after "' + label + '"');
  if (HERO === 'n' && (rec.masc || rec.fem)) notes.push('gendered form with unspecified hero after "' + label + '": ' + ((dm.match(MASC) || []).concat(dm.match(FEM) || [])).join(','));
  if (/[a-z]+_[a-z]+/.test(dm.replace(/\[[^\]]*\]/g, ''))) issue('med', 'text', 'raw id in master text: ' + (dm.match(/[a-z]+_[a-z_]+/) || [])[0]);
  if (!rec.words || rec.words < 8) issue('med', 'master', 'empty/very short reply after "' + label + '" (' + rec.words + ' words)');
  return rec;
};
const reviveIfDead = async (tag) => { const dead = await page.evaluate(() => !!(G.UI.st && (G.UI.st.pc.dead || G.UI.st.ended))); if (!dead) return false; notes.push('hero died / game over (' + tag + ')'); await sleep(400); await scan('game-over'); await shot('99_game_over_' + tag); await page.evaluate(() => { const st = G.UI.st; st.pc.dead = false; st.ended = null; st.pc.hp = st.pc.hpMax; st.pc.deathSaves = { s: 0, f: 0 }; st.combat = null; G.UI.game(); }); await sleep(600); return true; };
const comLog = [];
const cstate = () => page.evaluate(() => { const st = G.UI.st, cb = st.combat; return cb ? { over: cb.over, round: cb.round, actionUsed: cb.actionUsed, hp: st.pc.hp, down: G.C.playerDown(st), en: cb.enemies.map(e => e.hp + (e.dead ? 'x' : '')).join('/') } : null; });
const waitCombatIdle = async () => { await idle(40000); };
const modalPick = async () => page.evaluate(() => { const ms = [...document.querySelectorAll('.modal')]; const m = ms[ms.length - 1]; if (!m) return false; const b = [...m.querySelectorAll('button[data-i], button[data-cuse]')].filter(x => !x.disabled)[0]; if (!b) { m.querySelector('[data-x]').click(); return false; } b.click(); return true; });
const inCombat = () => page.evaluate(() => !!(G.UI.st && G.UI.st.combat && !G.UI.st.combat.over));
const playCombat = async (tag) => {
  comLog.push(tag); await sleep(400); await scan('combat-' + tag); await shot('13_combat_' + tag);



let guard = 0, inv_checked = false, tapped = false, typedUsed = false;
while (guard++ < 40) {
  const s = await cstate(); if (!s || s.over) break;
  if (s.down) { if (await page.$('#cDeath')) { await click('#cDeath'); } else if (await page.$('#cinp')) { await page.$eval('#cinp', e => { e.value = 'держусь'; }); await click('#cSend'); } await waitCombatIdle(); continue; }
  if (!tapped && (await page.evaluate(() => document.querySelectorAll('#bottom [data-t]').length)) > 1) { await page.$$eval('#bottom [data-t]', els => els[els.length - 1].click()); tapped = true; await sleep(150); const tg = await page.evaluate(() => G.UI.tgt); if (tg < 1) issue('med', 'combat', 'tap-target did not move the target: ' + tg); }
  if (!inv_checked && await page.$('#cItem')) { inv_checked = true; await click('#cItem'); const rows = await page.evaluate(() => { const m = [...document.querySelectorAll('.modal')].pop(); return { rows: m.querySelectorAll('[data-inv]').length, pc: G.UI.st.pc.inv.length }; }); if (rows.rows !== rows.pc) issue('med', 'combat', 'combat inventory incomplete ' + JSON.stringify(rows)); await scan('combat-inventory'); await shot('14_combat_inv_' + tag); await page.evaluate(() => [...document.querySelectorAll('.modal')].pop().querySelector('[data-x]').click()); await sleep(200); }
  if (!typedUsed && guard === 2) { typedUsed = true; await page.$eval('#cinp', e => { e.value = 'атакую мечом ближайшего врага'; }); await click('#cSend'); await waitCombatIdle(); continue; }
  const hpPct = s.hp; const potion = await page.evaluate(() => G.UI.st.pc.inv.some(i => i.id === 'healing_potion'));
  if (s.actionUsed) { if (await page.$('#cEnd')) { await click('#cEnd'); await waitCombatIdle(); } else { issue('high', 'combat', 'action used but no end-turn button'); break; } continue; }
  if (await page.$('#cAtk')) { await click('#cAtk'); if (await page.evaluate(() => document.querySelectorAll('.modal').length)) await modalPick(); await waitCombatIdle(); } else { issue('high', 'combat', 'no attack button in a live combat'); break; }
  if (guard === 5) await shot('15_combat_mid_' + tag);
}
  const cend = await cstate(); if (cend && !cend.over) issue('high', 'combat', 'combat did not end: ' + JSON.stringify(cend));
  await idle(60000); await sleep(600);
  await reviveIfDead(tag);
  const dead = false; if (dead) { notes.push('hero died in combat ' + tag + ' (game over screen shown)'); await sleep(500); await scan('game-over'); await shot('99_game_over_' + tag); await page.evaluate(() => { const st = G.UI.st; st.pc.dead = false; st.ended = null; st.pc.hp = st.pc.hpMax; st.pc.deathSaves = { s: 0, f: 0 }; st.combat = null; G.UI.game(); }); await sleep(600); }
};
// ================= start
await page.goto('file://' + root + '/index.html' + (MOCK ? '?mock=1' : ''), { waitUntil: 'load' }); await sleep(900);
await page.evaluate(() => { G.setJSON('dq_unc', true); });
await scan('title'); await shot('01_title');
// ---- creation through the UI
await click('#bNew');
await click('[data-race="' + CFG.race + '"]'); await scan('create-race'); await shot('02_race'); await click('#next');
await click('[data-cls="' + CFG.cls + '"]'); await scan('create-class'); await shot('03_class'); await click('#next');
await sleep(200); await scan('create-stats'); await shot('04_stats'); await click('#next');
await click('[data-bg="' + CFG.bg + '"]'); await scan('create-bg'); await click('#next');
await click('[data-al="' + CFG.al + '"]'); await scan('create-align'); await shot('05_align'); await click('#next');
for (let i = 0; i < 12; i++) { const dis = await page.evaluate(() => document.getElementById('next').disabled || document.getElementById('next').classList.contains('disabled')); if (!dis) break; await page.evaluate(() => { const b = [...document.querySelectorAll('[data-sk]')].find(x => !x.classList.contains('red')); if (b) b.click(); }); await sleep(120); }
await scan('create-skills'); await click('#next');
await click('[data-lk-g="' + HERO + '"]');
try { await click('[data-lk-f="hairColor"][data-lk-v="' + CFG.hair + '"]'); await click('[data-lk-f="marks"][data-lk-v="' + CFG.marks + '"]'); } catch (e) { issue('med', 'look', 'look option missing: ' + e.message.slice(0, 80)); }
// age buttons: try below 18 clamp
const ageProbe = await page.evaluate(() => { const d = G.CR && G.CR.d; return d && d.look ? d.look.age : null; });
for (let i = 0; i < 14; i++) { const b = await page.$('[data-lk-age="-1"], #lkAgeMinus, [data-lk-a="-1"]'); if (!b) break; await b.click(); }
const ageNow = await page.evaluate(() => { const d = G.CR && G.CR.d; return d && d.look ? d.look.age : null; });
if (ageNow !== null && ageNow < 18) issue('high', 'look', 'age below 18 reached in the appearance editor: ' + ageNow);
if (CFG.free) { const fi = await page.$('#lkFree, [data-lk-free], input[maxlength="140"], textarea[maxlength="140"]'); if (fi) { await fi.type(CFG.free.slice(0, 140)); } else notes.push('free-text marks field not found by selector'); }
await scan('create-look'); await shot('06_look'); await click('#next');
await page.$eval('#nm', (e, n) => { e.value = n; e.dispatchEvent(new Event('input')); }, CFG.name); await scan('create-name'); await shot('07_name'); await click('#next');
await page.waitForSelector('#story', { timeout: 10000 }); await sleep(800); await scan('story-opening'); await shot('08_story');
if (await page.evaluate(() => window.__xss === 1)) issue('high', 'security', 'HTML in appearance free text executed (XSS)');
const gcheck = await page.evaluate(() => ({ g: G.UI.st.pc.gender, age: G.UI.st.pc.look && G.UI.st.pc.look.age, free: G.UI.st.pc.look && G.UI.st.pc.look.free, marks: G.UI.st.pc.look && G.UI.st.pc.look.marks }));
console.log('hero', JSON.stringify(gcheck)); if (gcheck.g !== HERO) issue('high', 'create', 'gender not saved: ' + gcheck.g);
// header: class label agreement
const hdr = await page.evaluate(() => document.getElementById('top').innerText.replace(/\s+/g, ' ')); console.log('header', hdr);
// ---- sheet and journal at 360px
await click('#tAv'); await sleep(300); await scan('sheet'); await shot('09_sheet'); await page.$eval('.modal [data-x]', e => e.click()); await sleep(200);
await click('#bJour'); await sleep(300); await scan('journal'); await shot('10_journal'); await page.$eval('.modal [data-x]', e => e.click()); await sleep(200);
// ---- story turns (live master)
await say('Подхожу к капитану у ворот и спрашиваю, сколько стоит пропуск и можно ли договориться.', 'ask price'); await scan('story-1'); await shot('11_story_turn1');
await say('Достаю кошелёк и плачу ей десять золотых за проход. Смотрю, что у меня осталось в сумке.', 'pay'); await scan('story-2');
const gold1 = await page.evaluate(() => G.UI.st.pc.gold); console.log('gold after paying', gold1);
await say('Сажусь рядом с мальчишкой с пеплом и покупаю у него щепотку «святого» пепла.', 'shop'); await scan('story-3');
// edge inputs
await page.$eval('#inp', e => { e.value = ''; }); await click('#bSend'); await sleep(500); const busyAfterEmpty = await page.evaluate(() => G.UI.busy); if (busyAfterEmpty) issue('high', 'input', 'empty input started a master turn');
await say('asdfghjkl;;; ыыыы ???', 'nonsense'); await scan('edge-nonsense');
await say('I draw my sword and ask the captain in English what the toll is.', 'english'); await scan('edge-english');
await say('🔥🗡️💀', 'emoji'); await scan('edge-emoji');
await say(('Я долго и подробно осматриваю ворота, стену, цепь и всё вокруг. ').repeat(55), 'very long'); await scan('edge-long'); await shot('12_after_long');
// ooc
await click('#bOoc'); await say('Как работает короткий отдых?', 'ooc'); await click('#bOoc'); await scan('ooc');
// ---- regenerate and retry sanity
const undo = await page.evaluate(() => !!G.UI.st.undo); if (undo) { await click('#bRegen'); await idle(); await scan('regen'); }
// ---- combat via real master
const hp0 = await page.evaluate(() => G.UI.st.pc.hp);
await say('Выхватываю оружие и нападаю на наёмника, который стоит ближе всех к воротам.', 'start combat');
let combatSeen = await page.evaluate(() => !!(G.UI.st.combat && !G.UI.st.combat.over));
if (!combatSeen) { await say('Бью наёмника в лицо.', 'start combat 2'); combatSeen = await page.evaluate(() => !!(G.UI.st.combat && !G.UI.st.combat.over)); }
if (!combatSeen) { notes.push('master did not start combat; forced via engine'); await page.evaluate(() => { const st = G.UI.st; G.C.start(st, ['mercenary', 'mercenary']); G.UI.renderTop(); G.UI.renderGame(false); G.UI.renderCombat(); }).catch(e => issue('med', 'combat', 'forced start: ' + e.message.slice(0, 100))); }
await sleep(500); await scan('combat'); await shot('13_combat');
await playCombat('first');
await idle(60000); await sleep(800); await scan('after-combat'); await shot('16_after_combat');
const stuck = await page.evaluate(() => { const i = document.getElementById('inp'); return !i || i.disabled; }); if (stuck) issue('high', 'stuck', 'input disabled after combat');
// ---- levelling
const lv = await page.evaluate(() => { const st = G.UI.st, c = st.pc, before = { lvl: c.lvl, hpMax: c.hpMax }; const ch = G.E.addXP(c, G.E.nextXP(c) - c.xp + 1); return { before, after: { lvl: c.lvl, hpMax: c.hpMax, slots: c.slotsMax && c.slotsMax.join('/') }, ch: JSON.stringify(ch).slice(0, 160) }; });
console.log('level', JSON.stringify(lv)); if (lv.after.lvl <= lv.before.lvl) issue('med', 'levelling', 'addXP(400) did not level up: ' + JSON.stringify(lv));
await page.evaluate(() => { G.UI.renderTop(); G.UI.renderGame(false); }); await click('#tAv'); await sleep(300); await scan('sheet-lvl'); await shot('17_sheet_lvl'); await page.$eval('.modal [data-x]', e => e.click()); await sleep(200);
// ---- save / load / reload
const sig = await page.evaluate(() => { const st = G.UI.st; return JSON.stringify({ n: st.log.length, g: st.pc.gold, hp: st.pc.hp, lvl: st.pc.lvl, inv: st.pc.inv.length, t: st.turn }); });
await page.evaluate(() => G.DM.autosave(G.UI.st));
await page.reload({ waitUntil: 'load' }); await sleep(1200); await page.evaluate(() => G.setJSON('dq_unc', true));
await scan('title-reload'); await shot('18_title_reload');
const hasCont = await page.$('#bCont'); if (!hasCont) issue('high', 'save', 'no «Продолжить» after reload'); else { await click('#bCont'); await sleep(800); }
const sig2 = await page.evaluate(() => { const st = G.UI.st; return st ? JSON.stringify({ n: st.log.length, g: st.pc.gold, hp: st.pc.hp, lvl: st.pc.lvl, inv: st.pc.inv.length, t: st.turn }) : 'none'; });
if (sig !== sig2) issue('high', 'save', 'state differs after reload: ' + sig + ' vs ' + sig2);
await scan('story-after-load'); await shot('19_after_load');
// ---- one more live turn after load, then a combat-free rest
await say('Делаю короткий привал: перевязываю раны и перевожу дух.', 'rest after load'); await scan('rest');
// ---- old save migration
const mig = await page.evaluate(() => { const st = G.UI.st; const old = JSON.parse(JSON.stringify(st)); delete old.pc.gender; delete old.pc.look; delete old.power; delete old.div; delete old.rep; delete old.scene; delete old.pc.al; old.v = 1; old.pc.name = 'Старый'; G.store.set('dq_save_auto', JSON.stringify(old)); return Object.keys(localStorage).filter(k => /save/.test(k)).join(','); });
console.log('save keys', mig);
await page.reload({ waitUntil: 'load' }); await sleep(1200); await page.evaluate(() => G.setJSON('dq_unc', true));
if (await page.$('#bCont')) { await click('#bCont'); await sleep(1000); const pr = await page.evaluate(() => !!document.querySelector('.modal')); await scan('migration'); await shot('20_migration'); if (!pr) notes.push('migration prompt not shown for the old save (key may differ)'); }
// ---- menu / settings screens
await page.evaluate(() => G.UI.closeModals()); await click('#bMenu'); await sleep(300); await scan('menu'); await shot('21_menu'); await page.evaluate(() => G.UI.closeModals());
await page.evaluate(() => G.UI.settings && G.UI.settings()); await sleep(300); await scan('settings'); await shot('22_settings'); await page.evaluate(() => G.UI.closeModals());
fs.writeFileSync(outDir + '/report.json', JSON.stringify({ hero: HERO, mock: MOCK, comLog, issues, jsErrors, notes, turns: turnLog, hdr, gcheck }, null, 1));
console.log('DONE hero ' + HERO + ' issues=' + issues.length + ' jsErrors=' + jsErrors.length);
await browser.close(); process.exit(0);
