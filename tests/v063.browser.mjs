// v0.6.3 browser checks: the wardrobe, companions (invite, sheet, combat strip, dismiss), the «Мастерская приёмов» window and the combat buttons for techniques and signature magic.
// Usage: node tests/v063.browser.mjs
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = 'file://' + root + '/index.html?mock=1';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 860, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('dialog', d => d.accept());
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const clickSel = async sel => page.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel);
await page.goto(url, { waitUntil: 'load' }); await sleep(900);
const hero = (cls, g, lvl) => page.evaluate((cls, g, lvl) => {
  G.UI.closeModals && G.UI.closeModals(); G.SK.manual = false;
  const pc = G.E.newChar({ name: g === 'f' ? 'Ярина' : 'Тарас', race: 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: g, base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) });
  for (let i = 1; i < lvl; i++) G.E.levelUp(pc); pc.look = G.AP.norm({}, g);
  const st = G.DM.newState(pc, 4); G.UI.st = st; G.UI.game(); G.UI.closeModals && G.UI.closeModals(); return true;
}, cls, g, lvl);

// 1. wardrobe: the sheet button, a change of clothes and colour, hidden armour; the log and the master hear of it
await hero('fighter', 'f', 1);
await page.evaluate(() => { const pc = G.UI.st.pc; if (G.IS.add) G.IS.add(pc, 'noble_attire'); else pc.inv.push({ id: 'noble_attire', q: 1 }); G.UI.sheet(); }); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('#bWard') && !!document.querySelector('#bMx')), 'sheet has «Гардероб» and «Мастерская»');
await clickSel('#bWard'); await sleep(250);
const ws = await page.evaluate(() => [...document.querySelectorAll('[data-wd-s]')].map(b => b.dataset.wdS));
ok(ws.indexOf('noble') >= 0, 'owned noble attire is offered: ' + ws.join(','));
await clickSel('[data-wd-s="noble"]'); await sleep(100); await clickSel('[data-wd-c="wine"]'); await sleep(100); await clickSel('[data-wd-v="hide"]'); await sleep(100);
await clickSel('#wdOk'); await sleep(250);
const wd = await page.evaluate(() => { const st = G.UI.st, c = st.pc; return { cl: c.look.clothes, col: c.look.clothCol, vis: c.look.armorVis, log: JSON.stringify(st.log.slice(-2)), hist: st.history.map(h => h.content).join('\n') }; });
ok(wd.cl === 'noble' && wd.col === 'wine' && wd.vis === 'hide', 'wardrobe applied: ' + JSON.stringify(wd).slice(0, 160));
ok(/Героиня переоделась/.test(wd.hist), 'the master is told (feminine form)');
ok(await page.evaluate(() => { G.UI.closeModals(); G.C.start(G.UI.st, ['zombie']); G.UI.wardrobe(); const t = document.querySelector('.toast'); return !document.querySelector('[data-wd-s]'); }), 'no wardrobe in a fight');
await page.evaluate(() => { const st = G.UI.st; st.combat = null; G.UI.closeModals(); G.UI.renderGame(); });

// 2. companions: invite from the NPC tab, the mock master agrees, sheet + combat strip, dismiss
await hero('fighter', 'm', 3);
const inv = await page.evaluate(() => { const st = G.UI.st; const n = Object.keys(G.NP.known ? G.NP.known(st) : {}); return n.length; });
await page.evaluate(() => { const st = G.UI.st; st.npcRel = st.npcRel || {}; st.npcRel.greta = 10; G.UI.journal('npc'); }); await sleep(300);
const hasInvite = await page.evaluate(() => !!document.querySelector('[data-ptinvite]'));
ok(hasInvite, 'NPC card offers «Позвать с собой» (known before: ' + inv + ')');
if (hasInvite) { await clickSel('[data-ptinvite]'); for (let i = 0; i < 40 && !(await page.evaluate(() => (G.UI.st.party || []).length)); i++) await sleep(150); }
const pt = await page.evaluate(() => { const st = G.UI.st; return { party: (st.party || []).map(p => p.name + ':' + p.role) }; });
ok(pt.party.length === 1, 'companion joined through the master: ' + JSON.stringify(pt));
await page.evaluate(() => { G.UI.closeModals(); G.UI.sheet(); }); await sleep(250);
ok(await page.evaluate(() => /Спутники/.test(document.querySelector('.modal').textContent) && !!document.querySelector('.modal [data-ptleave]')), 'sheet shows the companion with «Отпустить»');
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; G.setSeed(4); G.C.start(st, ['bandit', 'bandit', 'bandit']); /* three: the companion can drop one before the hero moves, which ends a one-enemy fight */ const cb = st.combat; cb.playerFirst = true; cb.actionUsed = false; G.UI.renderCombat(); }); await sleep(250);
ok(await page.evaluate(() => !!document.querySelector('#bottom .ptstrip')), 'combat shows the companion strip');
await page.evaluate(() => { const st = G.UI.st; st.combat = null; G.UI.renderGame(); G.UI.sheet(); }); await sleep(250);
await clickSel('.modal [data-ptleave]'); await sleep(250);
ok(await page.evaluate(() => (G.UI.st.party || []).length === 0), 'dismiss works');

// 3. the workshop: a fighter makes a technique and a signature gift; a wizard writes his own spell and casts a heal outside a fight
await hero('fighter', 'm', 5);
await page.evaluate(() => { G.UI.sheet(); }); await sleep(200);
await clickSel('#bMx'); await sleep(250);
let wk = await page.evaluate(() => ({ title: (document.querySelector('.modal h2') || {}).textContent, tabs: [...document.querySelectorAll('[data-wst]')].map(b => b.textContent), opens: document.querySelectorAll('[data-wso]').length, fins: document.querySelectorAll('[data-wsf]').length }));
ok(wk.title === 'Мастерская приёмов' && wk.tabs.length === 3, 'workshop opens with three tabs: ' + JSON.stringify(wk));
ok(wk.opens === 4 && wk.fins === 5, 'technique form lists openers and finishers');
await page.evaluate(() => { document.querySelector('#wsName').value = 'Волчий укус'; }); await clickSel('[data-wso="feint"]'); await page.evaluate(() => { document.querySelector('#wsName').value; }); await clickSel('[data-wsf="trip"]'); await sleep(80);
ok(await page.evaluate(() => document.querySelector('#wsName').value === 'Волчий укус'), 'typed name survives chip clicks');
await clickSel('#wsMake'); await sleep(150);
wk = await page.evaluate(() => ({ tech: G.UI.st.pc.mx.tech.map(t => t.name + ':' + t.open + ':' + t.fin), cards: document.querySelectorAll('[data-wsdel^="tech:"]').length }));
ok(wk.tech.length === 1 && wk.tech[0] === 'Волчий укус:feint:trip' && wk.cards === 1, 'technique created: ' + JSON.stringify(wk));
await clickSel('[data-wst="spell"]'); await sleep(120);
ok(await page.evaluate(() => /заклинатели/.test(document.querySelector('.modal').textContent) && !document.querySelector('#wsMake')), 'a fighter is told spells are for casters');
await clickSel('[data-wst="sig"]'); await sleep(120);
await page.evaluate(() => { document.querySelector('#wsGName').value = 'Пепельная кровь'; }); await clickSel('[data-wsgform="burst"]'); await clickSel('[data-wsgelem="fire"]'); await clickSel('[data-wsabil="con"]'); await clickSel('[data-wsgrid="push"]'); await sleep(80);
const prev = await page.evaluate(() => [...document.querySelectorAll('.modal p')].map(p => p.textContent).find(t => /Получится/.test(t)) || '');
ok(/3 круг · всплеск · 5d6 \(огонь\)/.test(prev) && /отбросить/.test(prev), 'signature preview at level 5: ' + prev);
await clickSel('#wsSig'); await sleep(150);
wk = await page.evaluate(() => { const c = G.UI.st.pc; return { sig: c.mx.sig && c.mx.sig.name + ':' + c.mx.sig.abil, uses: c.res.sig, btn: !!document.querySelector('[data-wsuse="sig:1"]') }; });
ok(wk.sig === 'Пепельная кровь:con' && wk.uses === 2 && wk.btn, 'signature magic forged: ' + JSON.stringify(wk));
const histBefore = await page.evaluate(() => G.UI.st.history.length);
await clickSel('[data-wsuse="sig:1"]'); for (let i = 0; i < 30 && (await page.evaluate(h => G.UI.st.history.length <= h, histBefore)); i++) await sleep(150);
wk = await page.evaluate(() => ({ uses: G.UI.st.pc.res.sig, said: G.UI.st.history.map(h => h.content).filter(t => /Применяю «Пепельная кровь»/.test(t)).length, modal: !!document.querySelector('.modal') }));
ok(wk.uses === 1 && wk.said === 1, 'a damaging gift outside a fight goes to the master: ' + JSON.stringify(wk));

// 4. combat buttons: «⚔ Приём» and the gift; the technique spends a use and the action
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; G.setSeed(5); G.C.start(st, ['bandit', 'zombie']); const cb = st.combat; cb.playerFirst = true; cb.actionUsed = false; cb.bonusUsed = false; st.pc.hp = st.pc.hpMax; G.ZN.init(st, {}); cb.enemies.forEach(e => { e.hp = e.max = 80; e.zone = 0; }); G.UI.tgt = 0; G.UI.renderCombat(); }); await sleep(250);
const cbt = await page.evaluate(() => [...document.querySelectorAll('#bottom [data-mx]')].map(b => b.dataset.mx + ':' + b.textContent + ':' + b.disabled));
ok(cbt.length === 2 && /⚔ Приём \(3\)/.test(cbt[0]) && /✦ Пепельная кровь \(1\)/.test(cbt[1]), 'combat buttons: ' + JSON.stringify(cbt));
await clickSel('#bottom [data-mx="tech"]'); await sleep(200);
const picked = await page.evaluate(() => { const b = [...document.querySelectorAll('.modal button')].find(x => /Волчий укус/.test(x.textContent)); if (!b) return false; b.click(); return true; });
ok(picked, 'technique picker lists «Волчий укус»');
for (let i = 0; i < 30 && !(await page.evaluate(() => !G.UI.st.combat || G.UI.st.combat.round > 1 || G.UI.st.pc.res.tech < 3)); i++) await sleep(150);
await sleep(1500);
const tr = await page.evaluate(() => { const st = G.UI.st; return { tech: st.pc.res.tech, log: (st.combat ? st.combat.log : []).map(l => l.s).join(' | ').slice(0, 600) }; });
ok(tr.tech === 2 && /Приём «Волчий укус»/.test(tr.log), 'technique used in the fight: ' + JSON.stringify(tr).slice(0, 300));
await page.evaluate(() => { const st = G.UI.st; if (!st.combat) return; const cb = st.combat; cb.actionUsed = false; cb.bonusUsed = false; st.pc.hp = st.pc.hpMax; G.UI.renderCombat(); }); await sleep(200);
const hp0 = await page.evaluate(() => G.UI.st.combat ? G.UI.st.combat.enemies.map(e => e.hp).join(',') : 'none');
await clickSel('#bottom [data-mx="sig"]'); await sleep(2500);
const sg = await page.evaluate(() => { const st = G.UI.st; return { uses: st.pc.res.sig, hp: st.combat ? st.combat.enemies.map(e => e.hp).join(',') : 'over', log: (st.combat ? st.combat.log : []).map(l => l.s).filter(s => /Пепельная кровь/.test(s)).join(' | ') }; });
ok(sg.uses === 0 && /✦ Пепельная кровь/.test(sg.log), 'signature cast in the fight: ' + JSON.stringify(sg) + ' before ' + hp0);
await page.evaluate(() => { const st = G.UI.st; if (st.combat) { st.combat.actionUsed = false; G.UI.renderCombat(); } }); await sleep(150);
ok(await page.evaluate(() => { const b = document.querySelector('#bottom [data-mx="sig"]'); return !G.UI.st.combat || (b && b.disabled); }), 'the spent gift greys out');

// 5. a wizard writes his own spell (3rd circle burst), a cantrip, and heals himself outside a fight
await hero('wizard', 'm', 5);
await page.evaluate(() => G.UI.workshop('spell')); await sleep(200);
ok(await page.evaluate(() => document.querySelectorAll('[data-wslvl]').length === 4), 'wizard 5 picks circles 0..3');
await page.evaluate(() => { document.querySelector('#wsName').value = 'Пепельный венец'; }); await clickSel('[data-wsform="burst"]'); await clickSel('[data-wselem="cold"]'); await clickSel('[data-wslvl="3"]'); await sleep(80);
ok(await page.evaluate(() => document.querySelector('[data-wslvl="0"]').disabled && document.querySelector('[data-wsrid="mark"]').disabled), 'burst cannot be a cantrip or carry a mark');
await clickSel('#wsMake'); await sleep(120);
await page.evaluate(() => { document.querySelector('#wsName').value = 'Ледяная игла'; }); await clickSel('[data-wsform="bolt"]'); await clickSel('[data-wslvl="0"]'); await sleep(60); await clickSel('#wsMake'); await sleep(120);
await page.evaluate(() => { document.querySelector('#wsName').value = 'Тёплая ладонь'; }); await clickSel('[data-wsform="mend"]'); await clickSel('[data-wslvl="1"]'); await sleep(60); await clickSel('#wsMake'); await sleep(120);
const wz = await page.evaluate(() => { const c = G.UI.st.pc; return { spells: c.mx.spells.map(s => s.name + ':' + s.form + ':' + s.lvl), inList: c.mx.spells.every(s => (s.lvl ? c.spells : c.cantrips).indexOf(s.id) >= 0), full: /уже 3/.test(document.querySelector('.modal').textContent) }; });
ok(wz.spells.length === 3 && wz.inList && wz.full, 'three own spells written into the spell list: ' + JSON.stringify(wz));
await page.evaluate(() => { const c = G.UI.st.pc; c.hp = 5; c.slots = c.slotsMax.slice(); G.UI.workshop('spell'); }); await sleep(200);
const mendId = await page.evaluate(() => G.UI.st.pc.mx.spells.find(s => s.form === 'mend').id);
const s1 = await page.evaluate(() => G.UI.st.pc.slots[0]);
await clickSel('[data-wsuse="spell:' + mendId + '"]'); await sleep(200);
const hl = await page.evaluate(() => { const st = G.UI.st; return { hp: st.pc.hp, slot: st.pc.slots[0], log: st.log.slice(-1)[0] && st.log.slice(-1)[0].s }; });
ok(hl.hp > 5 && hl.slot === s1 - 1 && /Тёплая ладонь/.test(hl.log || ''), 'own heal applied outside a fight: ' + JSON.stringify(hl));
await page.evaluate(() => { G.UI.closeModals(); const st = G.UI.st; G.C.start(st, ['zombie']); const cb = st.combat; cb.playerFirst = true; cb.actionUsed = false; G.UI.renderCombat(); }); await sleep(200);
await clickSel('#cSpell'); await sleep(200);
const pick = await page.evaluate(() => [...document.querySelectorAll('.modal button')].map(b => b.textContent).filter(t => /Пепельный венец|Ледяная игла|Тёплая ладонь/.test(t)));
ok(pick.length === 3, 'own spells are in the combat spell menu: ' + JSON.stringify(pick));
ok(await page.evaluate(() => !document.querySelector('#bottom [data-mx]')), 'no technique/gift buttons when there are none');
await page.evaluate(() => { G.UI.closeModals(); G.UI.st.combat = null; });

// 6. a reload keeps everything
const re = await page.evaluate(() => { const st = G.UI.st, js = JSON.stringify(st), back = G.DM.migrate(JSON.parse(js)); return { n: back.pc.mx.spells.length, reg: back.pc.mx.spells.every(s => G.R.SPELLS[s.id] && (s.lvl ? back.pc.spells : back.pc.cantrips).indexOf(s.id) >= 0) }; });
ok(re.n === 3 && re.reg, 'own spells survive a reload: ' + JSON.stringify(re));

ok(errors.length === 0, 'no page errors: ' + errors.join(' | ').slice(0, 400));
console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed');
await browser.close();
process.exit(fail ? 1 : 0);
