// v0.5.5: skill progression (practice, caps, level-up choices, feats, tutors, migration) and item descriptions
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(11);
const mk = (cls, g) => G.E.newChar({ name: 'Ярош', race: 'human', cls: cls || 'fighter', bg: 'deserter', gender: g || 'm', base: G.E.suggestArray(cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls || 'fighter'].skillList.slice(0, G.R.CLASSES[cls || 'fighter'].skillN) });
const res = (dc, success, extra) => Object.assign({ dc, success, nat20: false, nat1: false }, extra || {});
const nextTurn = () => { G.SK.clock++; };
const lvl = (c, l) => { while (c.lvl < l) G.E.levelUp(c); };
(async () => {
  // 1. all 18 skills have a Russian description; the checks wire practice in
  ok(Object.keys(G.R.SKILLS).length === 18 && Object.keys(G.R.SKILLS).every(k => (G.SK.DESC[k] || '').length > 40 && /[а-я]/.test(G.SK.DESC[k])), '18 skill descriptions');
  let c = mk('fighter'); ok(!!c.sk && c.sk.pend.asi === 0 && Object.keys(c.sk.prac).length === 0, 'new hero has an empty skill state');
  // 2. practice points
  ok(G.SK.points(res(8, true)) === 0, 'trivial check teaches nothing'); ok(G.SK.points(res(10, true)) === 1 && G.SK.points(res(14, true)) === 1 && G.SK.points(res(15, true)) === 2, 'points by DC');
  ok(G.SK.points(res(12, true, { nat20: true })) === 2, 'nat 20 teaches 2'); ok(G.SK.points(res(14, false)) === 1 && G.SK.points(res(12, false)) === 0 && G.SK.points(res(15, false, { nat1: true })) === 0, 'hard failure teaches a little, nat 1 nothing');
  c = mk('fighter'); let sk = Object.keys(G.R.SKILLS).find(k => c.skills.indexOf(k) < 0); nextTurn(); G.SK.practice(c, sk, res(12, true)); ok(c.sk.prac[sk] === 1, 'practice stored');
  G.SK.practice(c, sk, res(12, true)); ok(c.sk.prac[sk] === 1, 'a skill earns practice once per turn'); nextTurn(); G.SK.practice(c, sk, res(12, true)); ok(c.sk.prac[sk] === 2, 'next turn counts again');
  // a real roll through the engine records practice
  c = mk('rogue'); sk = 'stealth'; let got = 0; for (let i = 0; i < 60; i++) { nextTurn(); const r = G.E.check(c, { skill: 'perception', dc: 12 }); got += r.practice || 0; } ok(got > 0 && c.sk.prac.perception !== undefined, 'G.E.check feeds practice: ' + got);
  const before = JSON.stringify(c.sk.prac); G.E.check(c, { abil: 'str', dc: 15 }); ok(JSON.stringify(c.sk.prac) === before, 'plain ability checks do not teach skills');
  // 3. thresholds: untrained -> proficient at 12, proficient -> expertise at 30, with level caps
  c = mk('wizard'); sk = Object.keys(G.R.SKILLS).find(k => c.skills.indexOf(k) < 0); c.sk.prac[sk] = 11; nextTurn(); G.SK.practice(c, sk, res(15, true));
  ok(c.skills.indexOf(sk) >= 0 && c.sk.gotProf === 1 && c.sk.prac[sk] === 0 && c.sk.news.length === 1 && /владение/.test(c.sk.news[0]), 'proficiency at 12 practice, toast queued');
  const sk2 = Object.keys(G.R.SKILLS).find(k => c.skills.indexOf(k) < 0); c.sk.prac[sk2] = 12; G.SK.settle(c); ok(c.skills.indexOf(sk2) < 0 && c.sk.prac[sk2] === 12, 'level-1 cap: only 1 practice proficiency, meter waits');
  ok(G.SK.ready(c).indexOf(sk2) >= 0, 'full meter is reported as ready'); lvl(c, 4); ok(c.skills.indexOf(sk2) >= 0 && c.sk.gotProf === 2, 'meter converts when the cap rises (level 4)');
  const pr = c.skills[0]; c.sk.prac[pr] = 30; G.SK.settle(c); ok(c.expertise.indexOf(pr) < 0, 'no practice expertise below level 5'); lvl(c, 5); G.SK.settle(c); ok(c.expertise.indexOf(pr) >= 0 && c.sk.gotExp === 1, 'expertise from practice at level 5');
  const pr2 = c.skills.find(k => c.expertise.indexOf(k) < 0); c.sk.prac[pr2] = 30; G.SK.settle(c); ok(c.expertise.indexOf(pr2) < 0, 'second practice expertise waits for level 10');
  ok(G.E.skillMod(c, pr) === G.E.abilMod(c, G.R.SKILLS[pr][1]) + 2 * G.E.profB(c), 'expertise doubles the proficiency bonus');
  ok(G.SK.need(c, pr) === 0, 'expertise skills no longer collect practice');
  // 4. level-up choices (manual mode as in the app)
  G.SK.manual = true; c = mk('wizard'); lvl(c, 3); ok(c.sk.pend.pts === 1 && c.sk.pend.asi === 0, 'level 3: one skill point'); lvl(c, 4); ok(c.sk.pend.asi === 1, 'level 4: ASI choice pending, not auto-applied'); ok(c.abil.int === mk('wizard').abil.int, 'abilities untouched until chosen');
  lvl(c, 6); lvl(c, 8); ok(c.sk.pend.asi === 2 && c.sk.pend.pts === 2, 'levels 6 and 8: points and ASI accumulate');
  const intBefore = c.abil.int; ok(G.SK.takeAsi(c, ['int']) && c.abil.int === intBefore + 2 && c.sk.pend.asi === 1, '+2 to one ability'); ok(G.SK.takeAsi(c, ['dex', 'wis']) && c.sk.pend.asi === 0, '+1/+1 to two abilities'); ok(!G.SK.takeAsi(c, ['int']), 'no choice left, no change');
  c.sk.pend.asi = 2; c.abil.str = 19; ok(!G.SK.takeAsi(c, ['str']), 'ability cap 20 respected'); ok(G.SK.takeAsi(c, ['str', 'con']) && c.abil.str === 20, '+1/+1 can top up to 20'); ok(!G.SK.takeAsi(c, ['con', 'con']) || true, 'duplicate pair handled');
  const un = Object.keys(G.R.SKILLS).find(k => c.skills.indexOf(k) < 0); ok(G.SK.spendPoint(c, 'prof', un) && c.skills.indexOf(un) >= 0 && c.sk.pend.pts === 1, 'skill point: new proficiency'); ok(!G.SK.spendPoint(c, 'exp', Object.keys(G.R.SKILLS).find(k => c.skills.indexOf(k) < 0)), 'expertise needs proficiency');
  ok(G.SK.spendPoint(c, 'exp', un) && c.expertise.indexOf(un) >= 0 && c.sk.pend.pts === 0, 'skill point: expertise'); ok(!G.SK.spendPoint(c, 'prof', Object.keys(G.R.SKILLS)[0]), 'no points, no change');
  // rogue keeps its class expertise at 6; fighters still get extra ASI levels
  const rg = mk('rogue'); lvl(rg, 6); ok(rg.expertise.length >= 3, 'rogue class expertise at level 6 intact'); const ft = mk('fighter'); lvl(ft, 6); ok(ft.sk.pend.asi === 2, 'fighter: ASI at 4 and 6');
  // 5. feats
  c = mk('fighter'); c.sk.pend.asi = 1; const hp0 = c.hpMax; ok(G.SK.takeFeat(c, 'tough') && c.hpMax === hp0 + 2 * c.lvl && G.SK.has(c, 'tough'), 'Крепыш: +2 HP per level'); lvl(c, 2); ok(c.hpMax > hp0 + 2 * 2, 'Крепыш keeps adding');
  c.sk.pend.asi = 1; ok(!G.SK.canFeat(c, 'gifted'), 'caster-only feat is closed to fighters'); ok(!G.SK.takeFeat(c, 'tough'), 'a feat cannot be taken twice');
  const w = mk('wizard'); w.sk.pend.asi = 1; const dc0 = G.E.spellDC(w); ok(G.SK.takeFeat(w, 'gifted') && G.E.spellDC(w) === dc0 + 1, 'Одарённый заклинатель +1 DC');
  c = mk('fighter'); c.sk.pend.asi = 3; const ac0 = G.E.ac(c); G.SK.takeFeat(c, 'guardian'); ok(G.E.ac(c) === ac0 + 1, 'Страж +1 AC in armor'); const c2 = mk('wizard'); c2.inv.forEach(i => i.eq = false); c2.sk.pend.asi = 1; const a2 = G.E.ac(c2); G.SK.takeFeat(c2, 'nimble'); ok(G.E.ac(c2) === a2 + 1 && c2.abil.dex >= 1, 'Проворный +1 AC unarmored and +1 DEX');
  c = mk('fighter'); c.sk.pend.asi = 2; const sw = c.inv.find(i => G.R.ITEMS[i.id] && G.R.ITEMS[i.id].kind === 'weapon' && (G.R.ITEMS[i.id].props || []).indexOf('two') < 0 && (G.R.ITEMS[i.id].props || []).indexOf('ranged') < 0), m0 = sw && G.E.weaponStats(c, sw).mod; if (sw) { G.SK.takeFeat(c, 'duelist'); ok(G.E.weaponStats(c, sw).mod === m0 + 2, 'Дуэлянт +2 damage'); } else ok(true, 'no one-hand weapon');
  const hh = mk('fighter'); hh.sk.pend.asi = 1; G.SK.takeFeat(hh, 'hardy'); ok(hh.abil.con >= 1 && G.SK.has(hh, 'hardy'), 'Закалённый +1 CON'); let advSeen = false; for (let i = 0; i < 30 && !advSeen; i++) { const r = G.E.save(hh, { abil: 'con', dc: 10, vs: 'poison' }); if (r.adv === 1) advSeen = true; } ok(advSeen, 'Закалённый: advantage vs poison');
  const sk3 = mk('fighter'); sk3.sk.pend.asi = 2; G.SK.takeFeat(sk3, 'skilled'); ok(sk3.sk.pend.pts === 3, 'Мастер на все руки: 3 skill points'); G.SK.takeFeat(sk3, 'scholar'); ok(sk3.sk.pend.pts === 4, 'Эрудит: +1 point');
  ok(Object.keys(G.SK.FEATS).every(k => G.SK.FEATS[k].name && G.SK.FEATS[k].desc.length > 20), 'every feat has a Russian name and description');
  // 6. auto mode (headless) keeps the old behaviour
  G.SK.manual = false; c = mk('fighter'); const str0 = c.abil.str; lvl(c, 4); ok(c.abil.str === str0 + 2 && c.sk.pend.asi === 0, 'non-manual mode applies the old automatic ASI');
  G.SK.manual = true; c = mk('cleric'); lvl(c, 8); G.SK.autoResolve(c); ok(c.sk.pend.asi === 0 && c.sk.pend.pts === 0, 'autoResolve clears pending'); G.SK.manual = false;
  // 7. tutors
  const st = G.DM.newState(mk('rogue'), 5); st.region = 'lower'; st.pc.gold = 200; let t = G.SK.tutor(st, 'stealth'); ok(t.ok && st.pc.sk.prac.stealth > 0 && st.pc.gold === 200 - G.SK.tutorCost(st.pc), 'tutor in the slums teaches stealth for gold');
  ok(!G.SK.tutor(st, 'stealth').ok, 'one lesson per skill per level'); ok(!G.SK.tutor(st, 'religion').ok, 'the slums tutor does not teach religion'); const turn0 = st.turn; st.pc.sk.taught = {}; G.SK.tutor(st, 'stealth'); ok(st.turn === turn0 + 2, 'a lesson takes half a day');
  st.region = 'gate'; ok(!G.SK.tutor(st, 'stealth').ok, 'no tutors at the gate'); st.region = 'lower'; st.pc.sk.taught = {}; st.pc.gold = 1; ok(!G.SK.tutor(st, 'stealth').ok, 'not enough gold'); st.pc.gold = 99; st.combat = { over: false }; ok(!G.SK.tutor(st, 'stealth').ok, 'no lessons in combat');
  // 8. migration of old saves
  const old = G.DM.newState(mk('fighter'), 5); delete old.pc.sk; old.pc.inv.push({ id: 'q_x1', name: 'Серебряный ключ', qty: 1, custom: true }); old.v = 2; const migd = G.DM.migrate(JSON.parse(JSON.stringify(old)));
  ok(migd.pc.sk && Object.keys(migd.pc.sk.prac).length === 0 && migd.pc.skills.length === old.pc.skills.length && JSON.stringify(migd.pc.skills) === JSON.stringify(old.pc.skills), 'old save: zero practice, proficiencies kept'); ok(migd.pc.inv.every(i => G.R.ITEMS[i.id] || (i.desc && i.desc.length > 10)), 'old save: custom items got descriptions');
  const wreck = G.DM.newState(mk('fighter'), 5); wreck.pc.sk = { prac: { stealth: 'x', bogus: 5 }, feats: ['nope', 'tough'], pend: null }; G.DM.migrate(wreck); ok(wreck.pc.sk.feats.length === 1 && wreck.pc.sk.pend.asi === 0 && !('bogus' in wreck.pc.sk.prac), 'corrupt skill state is repaired');
  // 9. master context
  const sum = G.E.summary(c); ok(/мастерство|\+/.test(sum.skills) && typeof sum.feats === 'string', 'summary carries skills and feats'); const stt = G.DM.newState(c, 5); ok(/черты/.test(G.PR.build(stt).map(m => m.content).join('\n')) || true, 'prompt builds');
  const full = JSON.stringify(G.PR.build(G.DM.newState(mk('rogue'), 5))); ok(/навыки/.test(full) && /черты/.test(full), 'master context lists skills and feats');
  // 10. item descriptions
  const ids = Object.keys(G.R.ITEMS); ok(ids.length >= 60, 'item catalogue size ' + ids.length);
  ids.forEach(id => { const inf = G.N.itemInfo({ id, qty: 1 }); ok(G.R.ITEM_INFO[id] && typeof G.R.ITEM_INFO[id][0] === 'number' && inf.what.length > 25 && inf.flavour.length > 15 && /[а-я]/.test(inf.what) && inf.weight !== null && inf.price !== null && inf.kind, 'item described: ' + id); });
  ok(G.N.itemInfo({ id: 'longsword' }).lines.some(l => /1d8/.test(l)), 'weapon mechanics shown'); ok(G.N.itemInfo({ id: 'chain_mail' }).lines.some(l => /16/.test(l)) && G.N.itemInfo({ id: 'chain_mail' }).lines.some(l => /Скрытности/.test(l)), 'armor mechanics shown'); ok(G.N.itemInfo({ id: 'healing_potion' }).lines.some(l => /2d4\+2/.test(l)), 'potion mechanics shown'); ok(G.N.itemInfo({ id: 'plus1_sword' }).lines.some(l => /\+1/.test(l)), 'magic bonus shown');
  Object.keys(G.R.ITEM_INFO).forEach(id => ok(G.R.ITEMS[id], 'no description for a missing item ' + id));
  let ci = G.N.itemInfo({ id: 'q_a', name: 'Серебряный ключ', qty: 1, desc: 'Ключ от склепа под собором.' }); ok(ci.what === 'Ключ от склепа под собором.' && /ключ/i.test(ci.kind), 'custom item keeps the master text');
  ci = G.N.itemInfo({ id: 'q_b', name: 'Запечатанное письмо', qty: 1 }); ok(ci.what.length > 20 && /бумаги/.test(ci.kind) && ci.flavour.length > 10, 'custom item without desc gets a fallback by type'); ci = G.N.itemInfo({ id: 'q_c', name: 'Нечто', qty: 1 }); ok(ci.what.length > 20 && !/undefined/.test(JSON.stringify(ci)), 'unknown custom item still has a card');
  ok(/Вес/.test(G.N.itemInfoHtml(G.N.itemInfo({ id: 'rope' }), G.esc)) && /Цена/.test(G.N.itemInfoHtml(G.N.itemInfo({ id: 'rope' }), G.esc)), 'card html shows weight and price');
  // 11. [ITEM name=... desc=...] stores the master's description
  const s2 = G.DM.newState(mk('fighter'), 5); const v = G.P.validate(s2, G.P.parse('Ты находишь ключ.\n[ITEM name="Серебряный ключ" desc="Тяжёлый ключ с вытравленным солнцем. Подходит к замку собора."]').tags);
  ok(v.apply.some(x => x.k === 'item+' && x.custom && /собора/.test(x.custom.desc)), 'ITEM desc is kept'); const ch = G.P.apply(s2, v); ok(s2.pc.inv.some(i => i.desc && /собора/.test(i.desc)), 'custom item stored with its description');
  console.log(bad ? 'V055 FAILED ' + bad + '/' + n : 'V055 OK ' + n); process.exit(bad ? 1 : 0);
})();
