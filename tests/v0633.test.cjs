// v0.6.3.3: death is final. A named NPC who dies — by the master's [DEATH], in a fight against them, or plainly in the text right after
// the player tried to kill them — stays dead: no living card for the master, refused tags, closed shop, out of the party, no romance.
// Usage: node tests/v0633.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (region) => { const st = G.DM.newState(G.E.newChar({ name: 'Тарас', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) }), 1); st.region = region || 'gate'; return st; };
const turn = (st, raw, prose) => { const p = G.P.parse((prose || 'Проза хода.') + '\n' + raw); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); G.CT.after(st, v, p.prose); st.log.push({ t: 'dm', s: p.prose, chips: ch }); G.NP.scan(st, v, p.prose); return { v, ch }; };
const dead = (st, k) => !!G.DT.ensure(st)[k];
const fight = (st, input, raw, kill) => { st.lastInput = input; const v = G.P.validate(st, G.P.parse('Сталь.\n' + raw).tags); const cb = G.C.start(st, v.block.enemies, {}); cb.enemies.forEach(e => { if (kill === 'flee') { e.fled = true; } else { e.hp = 0; e.dead = true; } }); cb.over = true; cb.result = kill === 'flee' ? 'routed' : 'victory'; return { v, cb, fin: G.C.finish(st) }; };

(async () => {
  // 1. the tag
  let st = mk(), r;
  r = turn(st, '[DEATH name="Грета" how="зарублена у ворот"]');
  ok(dead(st, 'greta') && r.ch.some(c => /† Капитан Грета Вдовья — мертва навсегда/.test(c)), 'DEATH records a world NPC (short name) with a chip: ' + r.ch);
  ok(st.journal.some(j => /† Капитан Грета Вдовья — погибла: зарублена у ворот/.test(j.s)), 'journal line');
  ok(G.DT.ensure(st).greta.how === 'зарублена у ворот' && G.DT.ensure(st).greta.day === st.day, 'cause and day kept');
  r = turn(st, '[СМЕРТЬ name="Брат Ансельм" how="казнён"]'); ok(dead(st, 'anselm'), 'Russian tag name works');
  r = turn(st, '[NPC name="Сенька Рябой" role="конюх" age=30 dead=1]'); ok(dead(st, 'сенька рябой'), '[NPC … dead=1] records a death');
  r = turn(st, '[DEATH name="Тарас"]'); ok(r.v.rejected.some(x => /судьбу героя/.test(x)) && !dead(st, 'тарас'), 'the hero cannot be killed by a tag');
  r = turn(st, '[DEATH]'); ok(r.v.rejected.some(x => /не указано/.test(x)), 'nameless DEATH refused');
  r = turn(st, '[DEATH name="волк"]'); ok(r.v.rejected.some(x => /нужно имя/.test(x)) && !dead(st, 'волк'), 'a lowercase common word is not a person');
  r = turn(st, '[DEATH name="Грета"]'); ok(!r.ch.length && Object.keys(st.dead).length === 3, 'a second DEATH for the same person changes nothing');

  // 2. the dead are not treated as alive
  st = mk(); turn(st, '[NPC name="Ульяна Звонкая" role="певица" age=27]'); st.minor['Ульяна Звонкая'].bond = 4; st.turn = 10;
  turn(st, '[DEATH name="Ульяна" how="отравлена"]');
  ok(dead(st, 'ульяна звонкая'), 'a short name finds the known ad-hoc person');
  r = turn(st, '[NPC name="Ульяна Звонкая" role="призрак певицы" note="жива"]'); ok(r.v.rejected.some(x => /Ульяна Звонкая мертва/.test(x)) && st.cast['ульяна звонкая'].role === 'певица', 'NPC tag for the dead refused, cast unchanged');
  r = turn(st, '[INTIMATE name="Ульяна Звонкая" age=27]'); ok(!r.v.apply.some(x => x.k === 'intimate') && r.v.rejected.some(x => /INTIMATE: Ульяна/.test(x)), 'INTIMATE with the dead refused');
  r = turn(st, '[BOND name="Ульяна Звонкая" age=27 delta=1]'); ok(!r.v.apply.some(x => x.k === 'bond'), 'BOND refused');
  r = turn(st, '[GIVE item="кольцо" to="Ульяна"]'); ok(!r.v.apply.some(x => x.k === 'give'), 'GIVE to the dead refused');
  r = turn(st, '[COMPANION join="Ульяна Звонкая"]'); ok(!r.v.apply.some(x => x.k === 'companion'), 'the dead cannot join');
  ok(!G.EX.eligible(st, { k: 'intimate', id: '', name: 'Ульяна Звонкая', age: 27 }), 'never routed to a scene');
  st = mk(); r = turn(st, '[DEATH id=greta]'); r = turn(st, '[NPC id=greta rel=+2 note="простила"]'); ok(!st.npcRel.greta && r.v.rejected.length, 'relation with the dead does not change');

  // 3. what the master sees
  st = mk('lower'); turn(st, '[DEATH name="Марта" how="зарезана в трактире"]'); turn(st, '[DEATH name="Лазарь"]');
  const sl = G.W.slice(st), full = G.PR.build(st).map(m => m.content).join('\n'), lite = G.PR.buildLite(st, '').map(m => m.content).join('\n');
  ok(!/^- marta: /m.test(sl) && !/^- lazar: /m.test(sl) && /^- ilsa: /m.test(sl), 'no living card for the dead, the living keep theirs');
  ok(/^ПОГИБШИЕ \(мертвы навсегда[^\n]*† Марта Беззубая; † Доктор Лазарь Мороз/.test(sl), 'short ПОГИБШИЕ list first in the slice');
  ok(/ПОГИБШИЕ — СМЕРТЬ ОКОНЧАТЕЛЬНА[^\n]*† Марта Беззубая \(хозяйка трактира «Висельный гусь»\) — зарезана в трактире, день 1/.test(full), 'full prompt: detailed block with cause and day');
  ok(/† Марта Беззубая/.test(lite) && lite.length < 16000, 'lite prompt keeps the list and stays under 16k: ' + lite.length);
  ok(!/ПОСТОЯННЫЕ ЖИТЕЛИ МИРА[^\n]*(Марта Беззубая|Лазарь Мороз) —/.test(full), 'roster leaves the dead out');
  ok(/хозяин\(ка\) Марта Беззубая \[МЕРТВА\]/.test(G.CT.context(st)), 'venue keeper marked dead');
  ok(/\[DEATH name="Имя" how="как погиб"\]/.test(full) && /Смерть NPC окончательна/.test(full) && /npc="Имя"/.test(full), 'full prompt explains [DEATH], the rule and COMBAT npc=');
  ok(/\[DEATH name="Имя" how=".."\]/.test(lite), 'lite prompt explains [DEATH]');
  st.npcRel.ilsa = 1; ok(!/МЕРТВ/.test(JSON.parse(G.PR.state(st)).отношения.join(' ')), 'state leaves the living unmarked');

  // 4. a dead person speaking in the text gets a repair note; memories and other cases do not
  st = mk(); turn(st, '[DEATH name="Грета"]');
  ok(G.P.lintAll(G.P.parse('Грета улыбается и кивает тебе у ворот.'), st).some(p => /Капитан Грета Вдовья погибла раньше/.test(p)), 'dead Грета speaking is flagged');
  ok(G.P.lintAll(G.P.parse('— Пропуск стоит тридцать, — говорит Грета.'), st).some(p => /Капитан Грета Вдовья погибла/.test(p)), 'dialogue attribution flagged');
  ok(!G.P.lintAll(G.P.parse('Тиша говорит, что Грета мертва. Ты вспоминаешь, как Грета смеялась. Стражник кивает на могилу Греты.'), st).some(p => /Грета/.test(p)), 'memories, the grave, others talking about her are fine');
  ok(!G.P.lintAll(G.P.parse('Тиша рассказывает о Грете и кивает.'), st).some(p => /Грета/.test(p)), 'another case form (о Грете) is not the subject');
  st = mk(); ok(!G.P.lintAll(G.P.parse('Грета улыбается и кивает тебе у ворот.'), st).some(p => /Грета/.test(p)), 'nothing flagged while she lives');

  // 5. fights
  st = mk(); st.turn = 3; let f = fight(st, 'атакую капитана Грету', '[COMBAT enemies=bandit why="бой"]');
  ok(f.cb.enemies[0].name === 'Капитан Грета Вдовья' && dead(st, 'greta') && /Капитан Грета Вдовья мертва — окончательно: больше не появится живой/.test(f.fin.summary), '«атакую Грету»: the enemy is Грета, dead after the fight: ' + f.fin.summary.slice(-140));
  ok(st.journal.some(j => /погибла: убита героем в бою/.test(j.s)), 'journal: killed in a fight');
  st = mk('lower'); st.turn = 2; f = fight(st, 'нападаю', '[COMBAT enemies=bandit*2 npc="Марта Беззубая"]');
  ok(f.v.block.npc === 'Марта Беззубая' && f.cb.enemies[0].name === 'Марта Беззубая' && f.cb.enemies[1].name !== 'Марта Беззубая' && dead(st, 'marta'), 'COMBAT npc= names one enemy');
  st = mk(); st.turn = 2; f = fight(st, 'атакую Грету, но бью плашмя, чтобы оглушить', '[COMBAT enemies=bandit]');
  ok(!dead(st, 'greta') && /без сознания, жива/.test(f.fin.summary), 'fighting to subdue leaves her alive: ' + f.fin.summary.slice(-90));
  st = mk(); st.turn = 2; f = fight(st, 'атакую Грету', '[COMBAT enemies=bandit]', 'flee');
  ok(!dead(st, 'greta'), 'an enemy who fled is not dead');
  st = mk(); st.turn = 2; f = fight(st, 'атакую зомби рядом с Гретой', '[COMBAT enemies=bandit]');
  ok(!dead(st, 'greta') && f.cb.enemies[0].name !== 'Капитан Грета Вдовья', '«рядом с Гретой» does not make her the target');
  st = mk(); st.turn = 2; f = fight(st, 'атакую мародёра', '[COMBAT enemies=bandit]'); ok(!Object.keys(st.dead).length, 'an ordinary fight kills nobody named');
  st = mk(); st.turn = 2; st.milestones.m4_truth = 1; st.region = 'catacombs'; f = fight(st, 'атакую у купели', '[COMBAT enemies=boss_silvestr]');
  ok(dead(st, 'silvestr'), 'a boss who is a world NPC (Сильвестр) dies for good');
  st = mk(); turn(st, '[DEATH name="Грета"]'); st.turn = 5; st.lastInput = 'атакую Грету';
  let v5 = G.P.validate(st, G.P.parse('x\n[COMBAT enemies=bandit npc="Грета"]').tags); ok(v5.rejected.some(x => /COMBAT: Капитан Грета Вдовья мертва/.test(x)) && !v5.block.npc, 'COMBAT against the dead: npc refused');
  st._combatNpc = null; const cb5 = G.C.start(st, ['bandit'], {}); ok(cb5.enemies[0].name !== 'Капитан Грета Вдовья', 'the dead are never an enemy again');

  // 6. the master forgot the tag: the text says it plainly right after the player tried to kill
  st = mk(); st.turn = 4; st.lastInput = 'убиваю Грету кинжалом';
  r = turn(st, '[NOTES x]', 'Ты вонзаешь кинжал ей под рёбра. Грета оседает на землю и испускает дух.');
  ok(dead(st, 'greta') && st.log[st.log.length - 1].chips.some(c => /† Капитан Грета/.test(c)) && /движок записал: Капитан Грета Вдовья погибла/.test(st.engineNote), 'death read from the text, chip added, master told');
  st = mk(); st.turn = 4; st.lastInput = 'убиваю Грету кинжалом'; turn(st, '[NOTES x]', 'Грета уворачивается и едва не умирает от твоего удара, но жива.'); ok(!dead(st, 'greta'), '«едва не умирает… жива» is not a death');
  st = mk(); st.turn = 4; st.lastInput = 'иду к воротам'; turn(st, '[NOTES x]', 'У ворот лежит труп. Грета мрачно смотрит на него.'); ok(!dead(st, 'greta'), 'no kill attempt → no death from the text');
  st = mk(); st.turn = 4; st.lastInput = 'убиваю стражника'; turn(st, '[NOTES x]', 'Стражник падает замертво. Грета смотрит, как он умирает.'); ok(!dead(st, 'greta'), 'the person the player attacked is the one who can die');
  st = mk(); st.turn = 4; st.lastInput = 'убиваю Грету'; turn(st, '[NOTES x]', 'Грета падает без сознания.'); ok(!dead(st, 'greta'), 'unconscious is not dead');

  // 7. companions, shops
  st = mk(); turn(st, '[NPC name="Ульяна Звонкая" role="певица" age=27]'); G.PT.join(st, G.PT.who(st, 'Ульяна Звонкая'));
  ok(G.PT.list(st).length === 1, 'companion joined'); turn(st, '[DEATH name="Ульяна Звонкая" how="пала в бою"]');
  ok(G.PT.list(st).length === 0 && !G.PT.canJoin(st, G.PT.who(st, 'Ульяна Звонкая')).ok, 'a dead companion leaves the party and cannot rejoin');
  st = mk('lower'); ok(G.TR.here(st).indexOf('marta') >= 0, 'Марта trades while alive'); turn(st, '[DEATH name="Марта Беззубая"]');
  ok(G.TR.here(st).indexOf('marta') < 0 && G.TR.resolve(st, { npc: 'Марта' }) === null, 'her shop closes; [SHOP npc=Марта] opens nothing');
  r = turn(st, '[SHOP npc="Марта Беззубая"]'); ok(!r.v.shop, 'SHOP tag for the dead dropped');

  // 8. saves and undo
  st = mk(); turn(st, '[DEATH name="Грета"]'); const st2 = G.DM.migrate(JSON.parse(JSON.stringify(st))); ok(G.DT.find(st2, 'Грета'), 'death survives a save round-trip');
  const old = JSON.parse(JSON.stringify(mk())); delete old.dead; const mig = G.DM.migrate(old); ok(mig.dead && typeof mig.dead === 'object', 'an old save gets an empty death list');

  // 9. the whole turn through the mock master: with the tag (Марта), without it (Грета), then many turns — nobody comes back
  G.LLM.mock = (m) => G.MOCK.reply(m); G.MOCK.malformed = false;
  G.setSeed(7); st = mk('lower'); st.turn = 1;
  let res = await G.DM.player(st, 'достаю нож и убиваю Марту за стойкой', hooks());
  ok(res.ok && dead(st, 'marta') && !st.log.some(l => l.t === 'dm' && /NOTES|DEATH/.test(l.s)), 'mock: [DEATH] from the master is applied, tags hidden');
  st.region = 'gate'; res = await G.DM.player(st, 'убиваю Грету, пока она считает монеты', hooks());
  ok(res.ok && dead(st, 'greta'), 'mock: death read from the text when the tag is missing');
  const relG = st.npcRel.greta;
  for (let i = 0; i < 30; i++) await G.DM.player(st, ['осматриваюсь', 'подхожу к капитану и пытаюсь уговорить пропустить', 'говорю стражнику, что я лекарь', 'иду дальше'][i % 4], hooks());
  ok(st.npcRel.greta === relG && dead(st, 'greta') && dead(st, 'marta'), 'after 30 more turns both are still dead and Грета\'s relation never moved');
  ok(!/^- greta: /m.test(G.W.slice(st)) && /† Капитан Грета Вдовья/.test(G.W.slice(st)), 'the master still sees her only among the dead');

  console.log((bad ? 'FAILED ' : 'V0633 OK ') + n + (bad ? ' checks, ' + bad + ' failed' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL threw', e && e.stack); process.exit(1); });
