// node tests: protocol parser robustness, clamping, engine basics
const G = require('./core_bundle.cjs');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } };
G.setSeed(7);
const mk = (cls, race) => G.E.newChar({ name: 'Тест', race: race || 'human', cls, bg: 'deserter', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, G.R.CLASSES[cls].skillN) });
for (const c of Object.keys(G.R.CLASSES)) { const p = mk(c); ok(p.hp > 0 && G.E.ac(p) >= 10, c + ' hp/ac'); ok(G.E.weapons(p).length > 0, c + ' weapon'); }
const st = G.DM.newState(mk('rogue', 'halfling'), 1);
// parse variety
let r = G.P.parse('Текст прозы.\n[CHECK skill=stealth dc=14 why="тихо"]\n[ACTIONS А | Б | В]\n[NOTES тайна]');
ok(r.prose === 'Текст прозы.', 'prose'); ok(r.tags.length === 3, 'tags3');
r = G.P.parse('Проза [проверка навык=скрытность сл=15] ещё [действия раз | два]\n[заметки незакрытый тег');
ok(r.tags.map(t => t.tag).join() === 'CHECK,ACTIONS,NOTES', 'ru tags + unclosed: ' + r.tags.map(t => t.tag));
let v = G.P.validate(st, r.tags); ok(v.block && v.block.skill === 'stealth' && v.block.dc === 15, 'ru check args');
r = G.P.parse('Проза\n{"tag":"check","skill":"deception","dc":"14"}\n[ACTIONS a|b]'); v = G.P.validate(st, r.tags); ok(v.block && v.block.skill === 'deception', 'json line');
r = G.P.parse('X [CHECK skill=lockpicking dc=99] [SAVE con dc=1]'); v = G.P.validate(st, r.tags); ok(v.block.dc === 25 && v.block.skill === 'perception', 'clamp dc + unknown skill'); ok(v.rejected.length >= 2, 'rejected second roll');
// clamping rewards
const g0 = st.pc.gold, x0 = st.pc.xp;
r = G.P.parse('[GOLD +9999][XP +5000][ITEM +plus1_sword][ITEM +"Меч всевластия +1000"][ITEM +greater_healing]'); v = G.P.validate(st, r.tags); G.P.apply(st, v);
ok(st.pc.gold - g0 <= 50, 'gold clamp ' + (st.pc.gold - g0)); ok(st.pc.xp - x0 <= 50, 'xp clamp ' + (st.pc.xp - x0));
ok(!st.pc.inv.some(i => i.id === 'plus1_sword'), 'no +1 sword at lvl1'); const t = st.pc.inv.find(i => /Меч всевластия/.test(i.name)); ok(t && t.kind === 'trinket' && !/1000/.test(t.name), 'custom item is trinket w/o bonus');
r = G.P.parse('[COMBAT enemies=boss_silvestr]'); v = G.P.validate(st, r.tags); ok(!v.block || v.block.enemies[0] !== 'boss_silvestr', 'boss locked early (v0.9.6: no fight at all, not a «bandit»)');
r = G.P.parse('[COMBAT enemies=ogre*4,veteran*3]'); v = G.P.validate(st, r.tags); ok(v.block.enemies.length === 1, 'budget clamp ' + v.block.enemies);
r = G.P.parse('[COMBAT enemies=зомби x2, крысы]'); v = G.P.validate(st, r.tags); ok(v.block.enemies.join() === 'zombie,zombie' || v.block.enemies.length >= 1, 'ru monsters ' + v.block.enemies);
r = G.P.parse('[MILESTONE m3_threads]'); v = G.P.validate(st, r.tags); ok(!v.apply.length, 'milestone out of order rejected');
r = G.P.parse('[MILESTONE m1_gate][SCENE region=catacombs]'); v = G.P.validate(st, r.tags); ok(v.apply[0].k === 'milestone' && v.apply[1].region !== 'catacombs', 'milestone ok, catacombs locked');
r = G.P.parse('[END ending=vessel]'); v = G.P.validate(st, r.tags); ok(!v.end, 'early END rejected');
r = G.P.parse('[DAMAGE dice=20d12 type=огонь]'); v = G.P.validate(st, r.tags); ok(G.diceMax(v.apply[0].dice) <= 24, 'damage cap ' + v.apply[0].dice);
r = G.P.parse('[NPC id=Грета rel=+9 note="подкуп"][NPC name="Сержант Миклош" note="молодой стражник"]'); v = G.P.validate(st, r.tags); G.P.apply(st, v); ok(st.npcRel.greta === 2 && st.minor['Сержант Миклош'], 'npc rel clamp + minor');
r = G.P.parse('[FLAG greta_bribed=yes][FLAG met_tisha]'); v = G.P.validate(st, r.tags); G.P.apply(st, v); ok(st.flags.greta_bribed === 'yes' && st.flags.met_tisha, 'flags ' + JSON.stringify(st.flags));
// lint
ok(G.P.lint('Ты бросаешь кость: выпало 17, и ты...', st).length > 0, 'lint dice'); ok(G.P.lint('Как ИИ, я не могу описать это.', st).length > 0, 'lint refusal');
// checks / saves
for (let i = 0; i < 200; i++) { const c = G.E.check(st.pc, { skill: 'stealth', dc: 12 }); ok(c.total === c.die + c.mod && c.die >= 1 && c.die <= 20, 'check math'); if (fails) break; }
const adv = G.E.check(st.pc, { skill: 'stealth', dc: 12, adv: 1 }); ok(adv.dice.length === 2 && adv.die === Math.max(...adv.dice), 'advantage');
// leveling
const w = mk('wizard', 'elf'); G.E.addXP(w, 6500); ok(w.lvl === 5 && w.slotsMax.join() === '4,3,2' && w.spells.some(s => G.R.SPELLS[s].lvl === 3), 'wizard lvl5 slots ' + w.slotsMax + ' ' + w.spells);
const wl = mk('warlock', 'tiefling'); G.E.addXP(wl, 6500); ok(wl.slotsMax.join() === '0,0,2', 'warlock pact ' + wl.slotsMax);
const rg = mk('ranger', 'elf'); ok(rg.slotsMax.length === 0, 'ranger lvl1 no slots'); G.E.addXP(rg, 300); ok(rg.slotsMax.join() === '2' && rg.spells.length === 2, 'ranger lvl2 ' + rg.slotsMax + ' ' + rg.spells);
// prompt build sanity
const msgs = G.PR.build(st); ok(msgs[0].role === 'system' && msgs.every((m, i) => i === 0 || m.role !== msgs[i - 1].role), 'alternating roles');
const tok = msgs.reduce((a, m) => a + m.content.length, 0); console.log('prompt chars', tok, '(~' + Math.round(tok / 3.2) + ' tokens)');
console.log(fails ? 'UNIT FAIL ' + fails + '/' + n : 'UNIT OK ' + n);
process.exit(fails ? 1 : 0);
