// v0.9.3: a fight is never left hanging. A fight the screen lost track of (the game reopened mid-fight: Android unloaded the page,
// «В главное меню» → «Продолжить») used to stay in the save after it was won: no outcome, no XP, «идёт бой» on the map for ever.
// Now G.DM.resumeFight plays it to the end or closes it (G.DM.endFight: XP, loot, the journal, the engine's facts for the master)
// and the master narrates the outcome; a player's turn and the road close a won fight first; a dropped turn of a game no longer in
// hand cannot overwrite its save (G.DM.stale); the normal fight in a turn is unchanged.
// Usage: node tests/v093.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks, combatBot } = require('./botlib.cjs')(G);
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = () => { const cls = 'fighter'; const pc = G.E.newChar({ name: 'Лиэль', race: 'elf', cls, bg: 'convict', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, 7); st.turn = 5; return st; };
const AFTER = 'Последняя крыса затихает. Ты вытираешь клинок и переводишь дух.';
const H = (extra) => hooks(Object.assign({ llm: async () => ({ ok: true, text: AFTER, model: 'm' }) }, extra || {}));
const kill = (st) => { st.combat.enemies.forEach(e => G.C.hitEnemy(st, e, 99, 'рубящий')); };
const fightLines = (st) => st.log.filter(l => l.t === 'sys' && /^Итог боя/.test(l.s));
const engLine = (st) => st.history.filter(h => h.role === 'user' && /^\[ДВИЖОК\] Итог боя/.test(h.content));

(async () => {
// ---------------------------------------------------------------- 0. basics
{
  ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 3)); })(G.VERSION), 'version 0.9.3+: ' + G.VERSION);
  ['endFight', 'settleFight', 'resumeFight', 'fightOn', 'fallen'].forEach(k => ok(typeof G.DM[k] === 'function', 'G.DM.' + k));
  const st = mk(); ok(G.DM.endFight(st) === null && G.DM.settleFight(st) === null && !G.DM.fightOn(st), 'no fight: nothing to close');
}
// ---------------------------------------------------------------- 1. the fight in a turn is unchanged
{
  const st = mk(); const real = G.LLM.chat; let k = 0;
  G.LLM.chat = async () => ({ ok: true, text: k++ ? AFTER : 'Из канавы бросаются две крысы.\n[COMBAT enemies=rat*2]', model: 'm' });
  const xp0 = st.pc.xp, r = await G.DM.player(st, 'Иду вдоль канавы', hooks({ onCombat: async (s) => { kill(s); G.C.checkEnd(s); } }));
  G.LLM.chat = real;
  ok(r.ok && st.combat === null, 'the fight of a turn is closed');
  ok(fightLines(st).length === 1 && /ПОБЕДА/.test(fightLines(st)[0].s), 'one outcome line: ' + (fightLines(st)[0] || {}).s);
  ok(engLine(st).length === 1 && /Опиши, чем закончилась схватка/.test(engLine(st)[0].content), 'the engine facts for the master');
  ok(st.journal.some(j => j.t === 'fight') && st.lastFightTurn === st.turn, 'the journal and the fight turn');
  ok(st.pc.xp > xp0, 'XP counted: ' + xp0 + ' → ' + st.pc.xp);
  ok(st.log.slice(-1)[0].t === 'dm' && st.log.slice(-1)[0].s === AFTER, 'the master narrated the outcome');
}
// ---------------------------------------------------------------- 2. the bug: a won fight left in the save
{
  const st = mk(); G.C.start(st, ['rat', 'rat'], {}); kill(st); G.C.checkEnd(st);
  ok(st.combat.over && st.combat.result === 'victory', 'a won fight, never closed (the old screen dropped it)');
  ok(G.TV.can(st) === '', 'the road is not blocked by it any more: «' + G.TV.can(st) + '»');
  // the save keeps it, the load keeps it for the screen to take up
  G.DM.save(st, 's3'); const ld = G.DM.load('s3'); ok(ld.combat && ld.combat.over, 'save → load: the fight is still there to be closed');
  const xp0 = ld.pc.xp, r = await G.DM.resumeFight(ld, H());
  ok(r.ok && ld.combat === null, 'resumeFight closes it');
  ok(fightLines(ld).length === 1 && /ПОБЕДА/.test(fightLines(ld)[0].s), 'the outcome is counted: ' + (fightLines(ld)[0] || {}).s);
  ok(ld.pc.xp > xp0, 'XP counted: ' + xp0 + ' → ' + ld.pc.xp);
  ok(ld.journal.some(j => j.t === 'fight'), 'the journal has it');
  ok(ld.log.slice(-1)[0].t === 'dm' && ld.log.slice(-1)[0].s === AFTER, 'the master narrated the outcome');
  ok(G.TV.can(ld) === '', 'free to travel');
  const x1 = ld.pc.xp; ok(G.DM.settleFight(ld) === null && (await G.DM.resumeFight(ld, H())).none && ld.pc.xp === x1, 'counted once');
  G.store.del('dq_save_s3');
}
// ---------------------------------------------------------------- 3. all enemies down but the end was never noticed
{
  const st = mk(); G.C.start(st, ['rat'], {}); st.combat.enemies.forEach(e => { e.hp = 0; e.dead = true; });
  ok(!st.combat.over, 'not marked over');
  const r = await G.DM.resumeFight(st, H());
  ok(r.ok && st.combat === null && /ПОБЕДА/.test((fightLines(st)[0] || {}).s), 'closed as a victory');
}
// ---------------------------------------------------------------- 4. reopened mid-fight: played to the end
{
  const st = mk(); G.C.start(st, ['rat', 'rat'], {});
  ok(G.TV.can(st) === 'идёт бой', 'a live fight still blocks the road');
  const r0 = await G.DM.resumeFight(st, { llm: async () => ({ ok: true, text: AFTER }) });
  ok(!r0.ok && r0.open && st.combat && !st.combat.over, 'without a fight screen it stays open');
  ok(G.DM.settleFight(st) === null && st.combat, 'settleFight leaves a live fight alone');
  let played = 0; const r = await G.DM.resumeFight(st, H({ onCombat: async (s) => { played++; combatBot(s); } }));
  ok(played === 1 && r.ok && st.combat === null && fightLines(st).length === 1, 'the fight screen plays it, then it is closed: ' + (fightLines(st)[0] || {}).s);
}
// ---------------------------------------------------------------- 5. a player's turn closes a won fight first
{
  const st = mk(); G.C.start(st, ['rat'], {}); kill(st); G.C.checkEnd(st); let sent = null;
  const r = await G.DM.player(st, 'Осматриваю тела крыс', H({ llm: async (m) => { sent = m; return { ok: true, text: 'Ты осматриваешь тела.', model: 'm' }; } }));
  ok(r.ok && st.combat === null && fightLines(st).length === 1, 'closed before the turn');
  const txt = sent ? sent.map(m => m.content).join('\n') : '', a = txt.lastIndexOf('[ДВИЖОК] Итог боя'), b = txt.lastIndexOf('Игрок: Осматриваю тела крыс');
  ok(a >= 0 && b > a, 'the master gets the outcome, then the player\'s words');
}
// ---------------------------------------------------------------- 6. the road closes a won fight first
{
  const st = mk(); G.MAP.ensure(st); const here = G.MAP.here(st), dest = Object.keys(G.MAP.NODES).find(k => k !== here && G.MAP.route(st, here, k));
  G.C.start(st, ['rat'], {}); kill(st); G.C.checkEnd(st); G.TV.chance = () => 0; let sent = null;
  const r = await G.TV.go(st, dest, H({ llm: async (m) => { sent = m; return { ok: true, text: 'Дорога пыльная, но спокойная.', model: 'm' }; } }));
  ok(r.ok && st.combat === null && fightLines(st).length === 1 && G.MAP.here(st) !== here, 'the fight closed, the hero travelled to ' + dest);
  const txt = sent ? sent.map(m => m.content).join('\n') : ''; ok(txt.indexOf('[ДВИЖОК] Итог боя') >= 0 && txt.indexOf('Игрок сам выбрал путь') > txt.indexOf('[ДВИЖОК] Итог боя'), 'the master gets the outcome, then the road');
}
// ---------------------------------------------------------------- 7. the hero fell in the reopened fight
{
  const st = mk(); G.C.start(st, ['rat'], {}); st.combat.over = true; st.combat.result = 'dead'; st.pc.hp = 0; st.pc.dead = true; let asked = 0;
  const r = await G.DM.resumeFight(st, H({ llm: async () => { asked++; return { ok: true, text: 'Тьма смыкается над героем.\n[END ending=fallen]', model: 'm' }; } }));
  ok(r.ok && st.ended === 'fallen' && st.combat === null && asked === 1 && /Тьма/.test(st.log.slice(-1)[0].s), 'the end of the story, narrated once');
}
// ---------------------------------------------------------------- 8. the master is offline after the fight: the outcome stays counted
{
  const st = mk(); G.C.start(st, ['rat'], {}); kill(st); G.C.checkEnd(st);
  const r = await G.DM.resumeFight(st, H({ llm: async () => ({ ok: false, error: 'network' }) }));
  ok(!r.ok && st.combat === null && fightLines(st).length === 1 && st.needContinue, 'fight closed; «Повторить» continues the story');
}
// ---------------------------------------------------------------- 9. the screen gave back an unfinished fight (tests, a dropped turn)
{
  const st = mk(); const real = G.LLM.chat; let k = 0;
  G.LLM.chat = async () => ({ ok: true, text: k++ ? AFTER : 'Крыса бросается из темноты.\n[COMBAT enemies=rat]', model: 'm' });
  const r = await G.DM.player(st, 'Иду дальше', hooks({ onCombat: async () => {} })); G.LLM.chat = real;
  const s = (fightLines(st)[0] || {}).s || '';
  ok(r.ok && st.combat === null && /герой сбежал/.test(s) && !/undefined/.test(s), 'closed as left, not «undefined»: ' + s.slice(0, 80));
}
// ---------------------------------------------------------------- 10. the trophies and the death register still see the fight
{
  const st = mk(); G.C.start(st, ['rat', 'rat'], {}); kill(st); G.C.checkEnd(st);
  await G.DM.resumeFight(st, H());
  ok(G.CF && G.CF.ensure(st).fresh && G.CF.ensure(st).fresh.list.indexOf('rat') >= 0, 'trophies to take after the resumed fight');
  ok(/Трофеи/.test((fightLines(st)[0] || {}).s), 'the outcome line names them');
}
// ---------------------------------------------------------------- 11. a dropped turn cannot overwrite the save of the game in hand
{
  const a = mk(), b = mk(); a.pc.name = 'Старая'; b.pc.name = 'Новая';
  G.DM.save(b, 'auto'); const prev = G.DM.stale; G.DM.stale = (st) => st !== b;
  ok(G.DM.autosave(a) === false && G.DM.load('auto').pc.name === 'Новая', 'the old game\'s autosave is skipped');
  ok(G.DM.autosave(b) === true && G.DM.load('auto').pc.name === 'Новая', 'the game in hand saves');
  G.DM.stale = prev; ok(G.DM.autosave(a) === true && G.DM.load('auto').pc.name === 'Старая', 'no hook: saves as before');
  G.store.del('dq_save_auto');
}
// ---------------------------------------------------------------- 12. a broken fight record does not trap the hero
{
  const st = mk(); st.combat = { over: true }; ok(G.DM.endFight(st) === null && st.combat === null, 'a fight without enemies is dropped');
  const s2 = mk(); s2.combat = 'x'; G.DM.sanitize(s2); ok(s2.combat === null, 'sanitize drops a junk fight');
}
console.log(bad ? 'v0.9.3: ' + bad + ' of ' + n + ' FAILED' : 'v0.9.3: all ' + n + ' checks passed');
process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e && e.stack || e); process.exit(1); });
