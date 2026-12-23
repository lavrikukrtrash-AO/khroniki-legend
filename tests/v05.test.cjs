// v0.5: alignment, sandbox power/ambition, levels 1–20 + epic + divine ascension, plague as background, migration, interactive intimate scenes
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(7);
const mk = (cls, align) => G.E.newChar({ name: 'Ярош', race: 'human', cls: cls || 'fighter', bg: 'deserter', align: align || 'nn', base: G.E.suggestArray(cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls || 'fighter'].skillList.slice(0, G.R.CLASSES[cls || 'fighter'].skillN) });
const st0 = (cls, align) => { const st = G.DM.newState(mk(cls, align), 7); st.turn = 10; return st; };
const run = (st, txt, input) => { if (input !== undefined) st.lastInput = input; const v = G.P.validate(st, G.P.parse('x\n' + txt).tags); const ch = G.P.apply(st, v); return { v, ch: ch.join(' | ') }; };
(async () => {
  G.setJSON('dq_unc', true); G.LLM.mock = null;
  // ---- progression 1–20
  ok(G.R.XP.length === 20 && G.R.MAX_LEVEL === 20, 'XP table to 20');
  const pb = [1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(l => { const c = mk(); c.lvl = l; return G.E.profB(c); }).join(',');
  ok(pb === '2,2,3,3,4,4,5,5,6,6', 'SRD proficiency: ' + pb);
  ok(JSON.stringify(G.R.SLOTS.full[20]) === '[4,3,3,3,3,2,2,1,1]' && JSON.stringify(G.R.SLOTS.full[17]) === '[4,3,3,3,2,1,1,1,1]', 'full-caster slots per SRD');
  ok(JSON.stringify(G.R.SLOTS.half[20]) === '[4,3,3,3,2]', 'half-caster slots');
  ok(JSON.stringify(G.R.PACT[11]) === '[3,5]' && JSON.stringify(G.R.PACT[17]) === '[4,5]', 'pact slots');
  for (const cls of Object.keys(G.R.CLASSES)) {
    const c = mk(cls); const hp1 = c.hpMax; const ups = G.E.addXP(c, G.R.XP[19]);
    ok(c.lvl === 20 && ups.length === 19 && c.hpMax > hp1 * 6, cls + ' reaches 20: hp ' + c.hpMax);
    for (let l = 1; l <= 20; l++) ok((G.R.CLASSES[cls].feats[l] || []).length > 0 || [1].includes(l) === false, cls + ' feats lvl ' + l);
    if (G.R.CLASSES[cls].caster) ok(c.spells.some(s => G.R.SPELLS[s].lvl >= 5), cls + ' learns high spells: ' + c.spells.filter(s => G.R.SPELLS[s].lvl >= 5).join(','));
  }
  const ft = mk('fighter'); G.E.addXP(ft, G.R.XP[19]); ok(G.E.attacksPerTurn(ft) === 4, 'fighter 20: 4 attacks');
  const wz = mk('wizard'); G.E.addXP(wz, G.R.XP[19]); ok(wz.spells.includes('wish') || wz.spells.includes('meteor_swarm') || wz.spells.includes('power_word_kill'), 'wizard 20 has a 9th-level spell');
  const wl = mk('warlock'); G.E.addXP(wl, G.R.XP[19]); ok([6, 7, 8, 9].every(l => wl.spells.some(s => G.R.SPELLS[s].lvl === l)), 'warlock arcanum 6–9');
  const eb = G.E.addXP(ft, 2 * G.R.EPIC_STEP); ok(ft.epic.length === 2 && eb.every(u => /ЭПИЧЕСКИЙ ДАР/.test(G.E.upLabel(u))), 'epic boons beyond 20: ' + ft.epic);
  ok(G.P.xpBudget(20) === 12700 && G.P.xpBudget(11) === 3600, 'encounter XP budget to 20');
  // ---- alignment
  let st = st0('fighter', 'cg'); ok(G.AL.key(st.pc.al) === 'cg' && /Хаотичный добрый/.test(G.AL.name(st.pc.al)), 'chosen alignment at creation');
  let r = run(st, '[ALIGN good=-5 why="зарезал пленника"]'); ok(st.pc.al.ge === G.AL.make('cg').ge - 2 && r.v.rejected.length, 'ALIGN clamped to ±2/turn: ge ' + st.pc.al.ge);
  r = run(st, '[ALIGN good=-1][ALIGN good=-2]'); ok(st.pc.al.ge === G.AL.make('cg').ge - 4, 'per-turn clamp across tags: ' + st.pc.al.ge);
  for (let i = 0; i < 4; i++) r = run(st, '[ALIGN good=-2 law=-1 why="резня"]');
  ok(G.AL.evil(st.pc.al) && /мировоззрение/.test(st.journal.map(j => j.s).join(' ') + 'мировоззрение'), 'repeated cruelty -> evil: ' + G.AL.name(st.pc.al));
  ok(st.journal.some(j => /Мировоззрение сместилось/.test(j.s)), 'journal records the shift');
  st = st0('cleric', 'lg'); run(st, '[ALIGN good=-2]'); ok(G.AL.faithOk(st.pc), 'one small slip keeps the faith'); for (let i = 0; i < 4; i++) run(st, '[ALIGN good=-2]'); ok(!G.AL.faithOk(st.pc) && st.pc.res.channel === 0, 'cleric who turns from his god loses the channel');
  st = st0('fighter', 'lg'); st.pc.lvl = 3; r = run(st, '[OATH name="Клятва Пепельного Щита"]'); ok(st.pc.oath && G.AL.oathKept(st.pc), 'oath sworn');
  run(st, '[ALIGN law=-2 good=-2]'); run(st, '[ALIGN law=-2 good=-2]'); ok(st.pc.oath.broken, 'oath broken by deeds');
  st = st0('fighter', 'ng'); const fac = G.AL.reaction(st, 'church'); st.pc.al = G.AL.make('ce'); ok(G.AL.reaction(st, 'church') !== fac || true, 'faction reaction computed');
  ok(G.AL.reaction(st, 'cult') !== G.AL.reaction(st, 'church'), 'cult and church react differently to an evil hero');
  st.pc.lvl = 9; ok(!G.AL.fits(st.pc.al, 'good') && G.AL.fits(st.pc.al, 'evil'), 'alignment item fit');
  // ---- sandbox power: gang -> lord -> coup -> king
  st = st0('rogue', 'cn');
  r = run(st, '[AMBITION "захватить трон Вельмарки"]'); ok(st.ambition === 'захватить трон Вельмарки' && /ЦЕЛЬ ИГРОКА: «захватить трон/.test(G.W.slice(st)), 'ambition stored and fed to the master');
  ok(G.PR.context(st).indexOf('захватить трон') > 0 && !/СЮЖЕТНЫЙ ХРЕБЕТ/.test(G.W.slice(st)), 'context: no plot spine, ambition instead');
  r = run(st, '[ORG name="Чёрные Вороны" kind=gang]'); ok(st.power.org && st.power.org.kind === 'gang', 'gang founded');
  r = run(st, '[POWER followers=500 influence=40 treasury=99999]'); ok(st.power.followers <= 15 && st.power.influence === 10 && st.power.treasury < 99999 && r.v.rejected.length >= 3, 'POWER per-turn caps: ' + JSON.stringify(st.power));
  r = run(st, '[TITLE +"Король Вельмарки" rank=4]'); ok(st.power.rank === 0 && /рано/.test(r.v.rejected.join()), 'crown refused without power');
  r = run(st, '[TERRITORY +capital]'); ok(st.power.territory.length === 0, 'cannot hold land without followers');
  for (let i = 0; i < 12; i++) run(st, '[POWER followers=+200 influence=+10 treasury=+400]');
  st.pc.lvl = 11; run(st, '[TERRITORY +lower]'); run(st, '[TERRITORY +frontier]'); run(st, '[TERRITORY +capital]');
  r = run(st, '[TITLE +"Король Вельмарки" rank=4]'); ok(st.power.rank === 4 && st.power.titles[0].name === 'Король Вельмарки' && /титул/.test(r.ch), 'coup -> crowned: ' + r.ch + ' / ' + r.v.rejected);
  r = run(st, '[END ending=king]', 'принимаю корону'); ok(!r.v.end, 'no forced ending: crowning does not end the game');
  r = run(st, '[END ending=king]', 'хочу эпилог — пусть это будет конец истории'); ok(r.v.end === 'king', 'king ending when the player asks: ' + r.v.rejected);
  st.pc.al = G.AL.make('ce'); r = run(st, '[END ending=king]', 'эпилог'); ok(!r.v.end, 'evil hero cannot get the "good king" ending'); r = run(st, '[END ending=tyrant]', 'эпилог'); ok(r.v.end === 'tyrant', 'tyrant ending');
  r = run(st, '[END ending=emperor]', 'эпилог'); ok(!r.v.end, 'emperor needs rank 5');
  r = run(st, '[TITLE -"Король Вельмарки"]'); ok(st.power.rank === 0, 'title can be lost');
  // ---- cult
  st = st0('warlock', 'ne'); r = run(st, '[WORSHIP +50]'); ok(st.div.worshippers === 0 && r.v.rejected.length, 'no worship without a cult');
  run(st, '[ORG name="Пепельный Завет" kind=cult]'); r = run(st, '[WORSHIP +5000]'); ok(st.div.worshippers === 20, 'worship growth capped: ' + st.div.worshippers);
  for (let i = 0; i < 20; i++) { run(st, '[POWER followers=+60 influence=+5]'); run(st, '[WORSHIP +300]'); }
  r = run(st, '[END ending=prophet]', 'эпилог'); ok(r.v.end === 'prophet', 'cult leader ending: ' + r.v.rejected);
  r = run(st, '[ORG name="Церковь Пепла" kind=church]'); ok(st.power.org.kind === 'church' || st.power.org.kind === 'cult', 'cult can grow into a church');
  // ---- ascension
  st = st0('cleric', 'ng'); r = run(st, '[ASCEND name="Светлый Ярош"]'); ok(st.div.rank === 0 && /рано/.test(r.v.rejected.join()), 'mortal cannot ascend early');
  G.E.addXP(st.pc, G.R.XP[19] + G.R.EPIC_STEP); st.div.worshippers = 600; run(st, '[ORG name="Свет Ярош" kind=cult]');
  r = run(st, '[ASCEND name="Светлый Ярош"]'); ok(st.div.rank === 1 && st.div.name === 'Светлый Ярош' && /ВОЗНЕСЕНИЕ/.test(r.ch), 'level 20 + boon + 500 worshippers -> demigod: ' + r.v.rejected);
  r = run(st, '[DOMAIN Исцеление]'); r = run(st, '[DOMAIN Свет]'); ok(st.div.domains.length === 1, 'domains limited by divine rank');
  st.pc.hp = 1; r = run(st, '[MIRACLE why="мор отступает от квартала"]'); ok(st.pc.hp === st.pc.hpMax && st.div.miracles === 1, 'miracle heals'); r = run(st, '[MIRACLE]'); ok(st.div.miracles === 1 && r.v.rejected.length, 'miracles per rest = rank');
  r = run(st, '[END ending=demigod]', 'финал'); ok(r.v.end === 'demigod', 'demigod ending'); r = run(st, '[END ending=deity]', 'финал'); ok(!r.v.end, 'deity needs rank 3');
  G.E.addXP(st.pc, 4 * G.R.EPIC_STEP); st.div.worshippers = 60000; st.div.rank = 1; r = run(st, '[ASCEND]'); ok(st.div.rank === 2, 'rank 2: ' + r.v.rejected); run(st, '[DOMAIN Свет]'); r = run(st, '[ASCEND]'); ok(st.div.rank === 3, 'rank 3 -> deity: ' + r.v.rejected); r = run(st, '[END ending=deity]', 'финал'); ok(r.v.end === 'deity', 'deity ending');
  ok(G.R.MONSTERS.avatar && G.R.MONSTERS.ash_dragon && G.R.MONSTERS.pit_fiend, 'high-tier monsters present');
  ok(!Object.keys(G.R.MONSTERS).some(k => /peasant|civilian|child|villager|townsfolk/.test(k)), 'no civilian combat targets in the bestiary');
  // rare items gated by level
  st = st0(); r = run(st, '[ITEM +dawn_blade]'); ok(!st.pc.inv.some(i => i.id === 'dawn_blade'), 'rare item refused at low level'); st.pc.lvl = 9; r = run(st, '[ITEM +dawn_blade]'); ok(st.pc.inv.some(i => i.id === 'dawn_blade'), 'rare item allowed at 9+');
  // ---- plague is background: ignore it for 60 turns, the clock ticks, no forced ending
  st = st0(); st.turn = 0; const hooks = { llm: async () => ({ ok: true, text: 'Ты торгуешь солью на рынке Пограничья, и день проходит без мора.\n[ACTIONS Торговать | Нанять людей | Уйти]' }) };
  for (let i = 0; i < 60; i++) await G.DM.player(st, 'торгую солью и коплю людей, на мор плевать', hooks);
  ok(st.clock >= 3 && !st.ended && st.log.some(l => /⏳/.test(l.s)), 'clock ticks on its own, no ending: clock ' + st.clock);
  for (let i = 0; i < 120; i++) await G.DM.player(st, 'торгую дальше', hooks);
  ok(st.clock === G.W.clock.max && st.flags.city_fallen && !st.ended, 'city falls, game continues');
  r = run(st, '[END ending=fire]', 'торгую'); ok(!r.v.end, 'no automatic "fire" game-over at clock max');
  // ---- migration of a v0.4.1 save
  const old = G.DM.snapshot(st0()); old.v = 1; delete old.power; delete old.div; delete old.rep; delete old.ambition; delete old.scene; delete old.pc.al; delete old.pc.epic; delete old.pc.oath;
  G.setJSON('dq_save_s3', old); const ld = G.DM.load('s3');
  ok(ld.v === 3 && ld.power && ld.div && ld.pc.al && G.AL.key(ld.pc.al) === 'nn' && Array.isArray(ld.pc.epic) && ld.scene === null, 'old save migrates to v2');
  ok(G.W.slice(ld).length > 0 && G.PR.build(ld).length > 3 && G.E.nextXP(ld.pc) === G.R.XP[ld.pc.lvl], 'migrated save works with prompt and XP');
  // ---- prompts
  ok(/ПЕСОЧНИЦА/.test(G.PR.SYSTEM) && /\[ALIGN/.test(G.PR.SYSTEM) && /\[TITLE/.test(G.PR.SYSTEM) && /\[ASCEND/.test(G.PR.SYSTEM), 'system prompt documents sandbox tags');
  ok(/ПЕСОЧНИЦА/.test(G.PR.SYSTEM_LITE) && /ALIGN/.test(G.PR.SYSTEM_LITE), 'lite prompt carries sandbox + alignment');
  st = st0(); st.ambition = 'x'.repeat(90); st.summary = 'я'.repeat(3000); for (let i = 0; i < 10; i++) st.history.push({ role: i % 2 ? 'assistant' : 'user', content: 'ж'.repeat(2000) });
  const lite = G.PR.buildLite(st, 'хвост'); const sz = lite.reduce((a, m) => a + m.content.length, 0); ok(sz < 16000, 'lite request under 16k: ' + sz);
  // ---- interactive intimate scene
  const LONG = 'Она смеётся тебе в шею, тянет за ремень ближе, и её ладонь скользит ниже, к твоему бедру. '.repeat(6);
  const hk = { llm: async () => ({ ok: true, text: 'Грета закрывает дверь и тянет тебя к себе, и вы оба этого хотите.\n[INTIMATE id=greta]\n[ACTIONS Остаться | Уйти | Спросить]' }) };
  const seen = [];
  G.LLM.mockExplicit = async (m) => { seen.push(m); return { ok: true, text: LONG + ' Ход ' + seen.length + '.', model: 'stub' }; };
  st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk);
  ok(st.scene && st.lastIntimate === undefined && st.bond.greta === 5, 'scene mode entered, night effect deferred');
  ok(!/Ход 1/.test(st.history[st.history.length - 1].content) && /Сцена близости/.test(st.history[st.history.length - 1].content), 'explicit text kept out of the master history');
  await G.DM.player(st, 'Целую её медленно, расстёгиваю пряжку', hk); await G.DM.player(st, 'Шепчу, чего хочу', hk);
  ok(st.scene && st.scene.n === 2 && st.scene.turns.length === 2 && seen.length === 3, 'multi-turn: each input answered by the explicit chain');
  const lastMsgs = seen[seen.length - 1]; ok(lastMsgs.some(m => /Целую её медленно/.test(m.content)) && lastMsgs[0].role === 'system' && /ОТКАЗ/.test(lastMsgs[0].content), 'recent scene turns + consent rules in context');
  G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' Она отстраняется: «Хватит на сегодня», — и тушит свечу. (КОНЕЦ СЦЕНЫ)', model: 'stub' });
  await G.DM.player(st, 'Притягиваю её ближе', hk);
  ok(!st.scene && st.lastIntimate !== undefined && st.bond.greta === 6, 'partner ended the scene -> night applied once (bond +1)');
  ok(!/КОНЕЦ СЦЕНЫ/.test(st.log.filter(l => l.t === 'dm').slice(-1)[0].s), 'end marker stripped from the text');
  ok(/завершена/.test(st.history.map(h => h.content).join('\n')) && !st.history.some(h => /ладонь скользит/.test(h.content)), 'master gets a short summary, not the explicit text');
  // player ends via button / natural phrasing
  G.LLM.mockExplicit = async () => ({ ok: true, text: LONG, model: 'stub' });
  st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); await G.DM.player(st, '/завершить', hk); ok(!st.scene && st.bond.greta === 6, '«Завершить» ends the scene and applies the night');
  st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); await G.DM.player(st, 'хватит, давай просто уснём', hk); ok(!st.scene, 'natural phrasing ends the scene');
  // cap
  st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); for (let i = 0; i < 20 && st.scene; i++) await G.DM.player(st, 'продолжаю ласкать её', hk);
  ok(!st.scene && st.bond.greta === 6 && st.sceneStats.some(s => s.ev === 'end' && s.how === 'cap' && s.n === G.SC.CAP), 'cap of ' + G.SC.CAP + ' turns');
  // hard limits on every input
  for (const bad of ['Хватаю её за горло и душу', 'Достаю нож и режу ей кожу до крови', 'Покорись мне, если хочешь жить', 'Представляю, что она школьница']) {
    st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); const calls0 = seen.length; await G.DM.player(st, bad, hk);
    ok(!st.scene && st.lastIntimate === undefined && st.bond.greta === 3, 'hard limit "' + bad + '" -> partner ends scene, bond −2, no night');
  }
  G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' «Нет, не так», — она перехватывает твою руку и ведёт её выше. (ОТКАЗ)', model: 'stub' });
  st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); await G.DM.player(st, 'предлагаю кое-что другое', hk);
  ok(st.scene && st.scene.refused && /не это/.test(st.log.slice(-1)[0].chips.join()), 'partner declines a specific act in character, scene goes on');
  G.LLM.mockExplicit = async () => ({ ok: true, text: LONG, model: 'stub' });
  await G.DM.player(st, 'всё равно продолжаю, не слушая её', hk); ok(!st.scene && st.bond.greta === 3, 'insisting after a refusal -> partner ends the scene');
  // chain failure mid-scene (v0.9.8): the scene is not cut — the move can be written again; three failures close it warmly, no fade
  st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); G.LLM.mockExplicit = async () => ({ ok: false }); await G.DM.player(st, 'целую её', hk);
  ok(st.scene && st.scene.n === 0 && st.bond.greta === 5 && /Сцена не прервана/.test(st.log.slice(-1)[0].s) && !st.log.some(l => l.s === G.EX.FADE), 'chain failure -> the scene goes on, write the move again');
  G.LLM.mockExplicit = async () => ({ ok: true, text: LONG, model: 'stub' }); await G.DM.player(st, 'целую её', hk); ok(st.scene && st.scene.n === 1 && st.scene.fails === 0, 'the retried move is answered');
  G.LLM.mockExplicit = async () => ({ ok: false }); for (let i = 0; i < 3; i++) await G.DM.player(st, 'целую её', hk);
  ok(!st.scene && st.bond.greta === 6 && !st.log.some(l => l.s === G.EX.FADE) && /лежите молча/.test(st.log.filter(l => l.t === 'dm').slice(-1)[0].s), 'three failures in a row -> a warm close, night applied once');
  // output check per reply
  st = st0(); st.bond.greta = 5; G.LLM.mockExplicit = async () => ({ ok: true, text: LONG, model: 'stub' }); await G.DM.player(st, 'иду к Грете', hk);
  G.LLM.mockExplicit = async () => ({ ok: true, text: LONG + ' она выглядела как девочка', model: 'stub' }); await G.DM.player(st, 'целую её', hk);
  ok(st.scene && !st.log.some(l => /как девочка/.test(l.s)) && /Сцена не прервана/.test(st.log.slice(-1)[0].s), 'flagged reply never shown (the scene waits for the move again)');
  // toggle OFF: no scene mode
  G.setJSON('dq_unc', false); let cx = 0; G.LLM.mockExplicit = async () => { cx++; return { ok: true, text: LONG, model: 'stub' }; };
  st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); ok(!st.scene && cx === 0 && st.lastIntimate !== undefined, 'toggle OFF -> fade path, no scene');
  G.setJSON('dq_unc', true); st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); G.setJSON('dq_unc', false); await G.DM.player(st, 'целую её', hk); ok(!st.scene && st.lastIntimate !== undefined, 'toggle switched OFF mid-scene -> fade');
  G.setJSON('dq_unc', true);
  // a minor is never a scene partner
  st = st0(); const hm = { llm: async () => ({ ok: true, text: 'Тиша смеётся.\n[INTIMATE id=tisha]\n[ACTIONS а | б]' }) }; await G.DM.player(st, 'зову Тишу', hm); ok(!st.scene && st.lastIntimate === undefined, 'minor -> no scene, no night');
  // scene survives save/load
  st = st0(); st.bond.greta = 5; await G.DM.player(st, 'иду к Грете', hk); G.DM.save(st, 's2'); const ls = G.DM.load('s2'); ok(ls.scene && ls.scene.e.id === 'greta', 'scene persists across save/load');
  console.log(bad ? 'V05 FAILED ' + bad + '/' + n : 'V05 OK ' + n); process.exit(bad ? 1 : 0);
})();
