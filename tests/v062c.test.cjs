// v0.6.2c: «Хроники» — authored quest lines beyond the plague (data, master context, binding, stages, endings, rewards) and the new title.
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(21);
const mk = (cls) => G.E.newChar({ name: 'Оларик', race: 'human', cls: cls || 'fighter', bg: 'deserter', base: G.E.suggestArray(cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls || 'fighter'].skillList.slice(0, G.R.CLASSES[cls || 'fighter'].skillN) });
const run = (st, raw) => { const p = G.P.parse(raw), v = G.P.validate(st, p.tags); return G.P.apply(st, v); };
(async () => {
  // ---- 1. title
  ok(G.W.title === 'Хроники Легенд', 'game title: ' + G.W.title);
  ok(/«Хроники Легенд»/.test(G.PR.SYSTEM || G.PR.expand(G.PR.SYSTEM)) && !/Мор и Ладан/.test(G.PR.expand(G.PR.SYSTEM)), 'master knows the new title');
  ok(!/Мор и Ладан/.test(G.PR.expand(G.PR.SYSTEM_LITE)), 'lite prompt renamed');

  // ---- 2. data integrity
  const L = G.QL.LINES;
  ok(L.length >= 6, 'at least six quest lines: ' + L.length);
  ok(new Set(L.map(l => l.id)).size === L.length, 'unique ids');
  L.forEach((l) => {
    ok(l.title && l.teaser && l.hook && l.desc && l.desc.length <= 240, l.id + ': texts (desc ≤ 240: ' + l.desc.length + ')');
    ok(G.W.regions[l.region], l.id + ': region ' + l.region);
    const g = G.W.npcs[l.giver]; ok(g && g.adult && typeof g.age === 'number', l.id + ': giver is a known adult NPC');
    ok(l.stages.length >= 3 && l.stages.length <= 5, l.id + ': 3–5 stages');
    l.stages.forEach((s, i) => ok(s.goal && s.dm && (!s.where || G.W.regions[s.where]), l.id + ' stage ' + (i + 1)));
    const ends = Object.keys(l.ends); ok(ends.length >= 2 && ends.every(e => l.ends[e].name && l.ends[e].dm), l.id + ': ≥2 endings');
    const allR = [l.reward || {}].concat(ends.map(e => l.ends[e].reward || {}));
    allR.forEach(r => { (r.items || []).forEach(x => ok(G.R.ITEMS[x.id], l.id + ': reward item ' + x.id)); if (r.magic) ok(G.R.ITEMS[r.magic.id] && G.R.BONUS_RARITY[r.magic.bonus], l.id + ': magic reward ' + r.magic.id); });
    const mons = (l.stages.map(s => s.dm).join(' ').match(/\(([a-z_]+)\)/g) || []).map(x => x.slice(1, -1));
    mons.forEach(m => ok(G.R.MONSTERS[m], l.id + ': monster ' + m));
    if (!l.plague) ok(!/мор(?![а-яё])|чум/i.test(l.title + ' ' + l.desc), l.id + ': not a plague quest');
    ok(G.MAP.NODES[G.MAP.node(l.region)], l.id + ': on the map');
  });
  ['salt_maiden', 'salt_husk', 'volkolak', 'gold_guard', 'gold_prince', 'vodyanoy'].forEach(k => { const m = G.R.MONSTERS[k]; ok(m && m.ac > 0 && m.atk.length && m.look, 'monster ' + k); });
  ['radim', 'vsemil', 'lukian', 'storozh'].forEach(k => ok(G.W.npcs[k] && G.W.npcs[k].adult, 'new NPC ' + k));

  // ---- 3. master context: offer here, rumours elsewhere, nothing about lines already taken
  let st = G.DM.newState(mk(), 4);
  let ctx = G.PR.context(st);
  ok(/СЮЖЕТНЫЕ ЗАДАНИЯ «ХРОНИК»/.test(ctx) && /Слух о работе в другом месте/.test(ctx) && !/Можно получить здесь/.test(ctx), 'at the gate: rumours only');
  st.region = 'solvych'; st.visited.solvych = 1; ctx = G.PR.context(st);
  ok(/Можно получить здесь: «Песня девятого горизонта» \(id ql_salt/.test(ctx) && /\[QUEST add=ql_salt/.test(ctx), 'in Solvych: the salt line is offered');
  const lite = G.PR.buildLite(st, ''); ok(/ql_salt/.test(lite[0].content), 'lite prompt carries the offer');

  // ---- 4. binding: the master opens the line, the engine fills the journal and shows the place
  let ch = run(st, 'Богумил мнёт шапку.\n[QUEST add=ql_salt title="Песня девятого горизонта" desc="что-то своё"]');
  let q = st.quests.ql_salt;
  ok(q && q.line === 'ql_salt' && q.stage === 0 && q.desc === G.QL.BY.ql_salt.desc && /Богумил/.test(q.giver), 'line bound: authored desc, giver, stage 1');
  ok(ch.some(c => /задание: Песня девятого горизонта/.test(c)), 'chip: new quest');
  ctx = G.PR.context(st);
  ok(/Идёт «Песня девятого горизонта» \(id ql_salt\), этап 1\/4/.test(ctx) && /\[QUEST step=ql_salt/.test(ctx) && !/Можно получить здесь: «Песня/.test(ctx), 'context: active stage, no second offer');
  // another id, same title -> still the line; a second copy is not bound
  let st2 = G.DM.newState(mk(), 5); G.MAP.ensure(st2); const known0 = !!st2.map.known.krivoborye;
  ch = run(st2, '[QUEST add=dogs title="Тот, что уносит собак"]');
  ok(st2.quests.dogs && st2.quests.dogs.line === 'ql_hound' && !known0 && st2.map.known.krivoborye && ch.some(c => /На карте: Кривоборье/.test(c)), 'bound by title; place revealed on the map');
  { const v2 = G.P.validate(st2, G.P.parse('[QUEST add=dogs2 title="Тот, что уносит собак"]').tags); G.P.apply(st2, v2);
    ok(!st2.quests.dogs2 && /уже в журнале \(id dogs\)/.test(v2.rejected.join()), 'v0.9.6: a second copy of a line is not opened (it used to become a plain duplicate)'); }

  // ---- 5. stages: step, stage=N, never backwards, notes kept
  ch = run(st, '[QUEST step=ql_salt note="Ядвига призналась и дала пропуск"]');
  ok(q.stage === 1 && q.notes.some(x => /Ядвига призналась/.test(x.s)) && ch.some(c => /этап 2 из 4/.test(c)), 'step -> stage 2, note kept');
  run(st, '[QUEST upd=ql_salt stage=4 note="Дева отпустила смену"]'); ok(q.stage === 3, 'stage=4 -> last stage');
  run(st, '[QUEST upd=ql_salt stage=2]'); ok(q.stage === 3, 'no going back');
  run(st, '[QUEST step=ql_salt]'); ok(q.stage === 3, 'cannot step past the last stage (finale is done=)');
  ok(/последний этап/.test(G.PR.context(st)), 'context: last stage asks for done=');
  run(st, '[QUEST upd=ql_salt note="просто заметка"]'); ok(q.notes.some(x => x.s === 'просто заметка') && q.stage === 3, 'plain note still works');

  // ---- 6. finale: reward of the chosen ending, flags, no double pay
  const g0 = st.pc.gold, xp0 = st.pc.xp, inv0 = st.pc.inv.length;
  ch = run(st, '[QUEST done=ql_salt end=revolt note="Сольвыч поднялся"]');
  ok(q.state === 'done' && q.end === 'revolt' && /^Соляной бунт/.test(q.outcome), 'done with end=revolt: ' + q.outcome);
  ok(st.pc.gold === g0 + 150 && st.pc.xp === xp0 + 450, 'base reward paid: gold ' + (st.pc.gold - g0) + ', xp ' + (st.pc.xp - xp0));
  const ham = st.pc.inv.find(i => i.mname === 'Молот Богумила'); ok(ham && ham.bonus === 1 && ham.rarity === 'uncommon', 'ending reward: magic hammer +1');
  ok(st.pc.inv.some(i => i.name === 'Соляной оберег'), 'base trinket given');
  ok(st.flags.ql_salt_revolt === 1, 'flag ql_salt_revolt');
  ok(ch.some(c => /итог «Песня девятого горизонта»: Соляной бунт/.test(c)), 'chip: outcome with reward');
  const g1 = st.pc.gold; run(st, '[QUEST done=ql_salt end=free]'); ok(st.pc.gold === g1 && q.end === 'revolt', 'no double reward');
  ok(!/Идёт «Песня/.test(G.PR.context(st)) && !/Можно получить здесь: «Песня/.test(G.PR.context(st)), 'finished line leaves the context');
  // ending with null overrides (seal: 300 gold, no trinket)
  let st3 = G.DM.newState(mk(), 6); st3.region = 'solvych';
  run(st3, '[QUEST add=ql_salt]'); const gs = st3.pc.gold, n3 = st3.pc.inv.length;
  run(st3, '[QUEST done=ql_salt end=seal]'); ok(st3.pc.gold === gs + 300 && st3.pc.inv.length === n3 && st3.flags.ql_salt_seal, 'seal: 300 gold, base trinket removed');
  // ending guessed from the note, else the first one
  let st4 = G.DM.newState(mk(), 7); st4.region = 'zavodye';
  run(st4, '[QUEST add=ql_water title="Дань Водяному"]'); run(st4, '[QUEST done=ql_water note="Герой подсунул соломенную куклу"]');
  ok(st4.quests.ql_water.end === 'deceive', 'end guessed from the note: ' + st4.quests.ql_water.end);
  let st5 = G.DM.newState(mk(), 8); st5.region = 'capital';
  run(st5, '[QUEST add=ql_ink]'); run(st5, '[QUEST done=ql_ink end=непонятно]'); ok(st5.quests.ql_ink.end === 'king', 'unknown end -> first ending');
  // fail
  let st6 = G.DM.newState(mk(), 9); st6.region = 'kurya';
  run(st6, '[QUEST add=ql_convoy]'); const gf = st6.pc.gold; run(st6, '[QUEST fail=ql_convoy note="Варвара погибла"]');
  ok(st6.quests.ql_convoy.state === 'failed' && st6.flags.ql_convoy_failed && st6.pc.gold === gf, 'fail: flag, no reward');
  // the master may close a line from an early stage: allowed, paid once
  let st7 = G.DM.newState(mk(), 10); st7.region = 'zlotograd';
  run(st7, '[QUEST add=ql_gold]'); const g7 = st7.pc.gold; run(st7, '[QUEST done=ql_gold end=crown]');
  ok(st7.pc.gold === g7 + 200 && st7.pc.inv.some(i => i.name === 'Перстень с печатью Злотограда'), 'crown ending: gold + royal ring');

  // ---- 7. journal helpers
  let st8 = G.DM.newState(mk(), 11); st8.visited.solvych = 1; st8.visited.zavodye = 1;
  ok(G.QL.heard(st8).map(l => l.id).join(',') === 'ql_salt,ql_water', 'rumours of work: visited places only');
  st8.region = 'solvych'; run(st8, '[QUEST add=ql_salt]'); ok(G.QL.heard(st8).map(l => l.id).join(',') === 'ql_water', 'taken line leaves the rumours');
  ok(G.QL.stageText(st8.quests.ql_salt) === 'этап 1 из 4: Попасть в девятый горизонт.', 'stage text');

  // ---- 8. a whole DM turn through the mock master; save/load keeps the line
  let st9 = G.DM.newState(mk(), 12); st9.region = 'krivoborye'; st9.visited.krivoborye = 1;
  G.LLM.mock = () => 'Сила долго молчит, потом кивает на частокол, где на колу висит клок чёрной ткани.\n— Третью собаку за неделю, — говорит он. — Найдёшь, кто, — заплачу мехами.\n[QUEST add=ql_hound title="Тот, что уносит собак"]';
  const hooks = { llm: (m, o, onD) => G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })), onStream: () => {} };
  await G.DM.player(st9, 'Спрашиваю охотника, что тут творится', hooks);
  ok(st9.quests.ql_hound && st9.quests.ql_hound.line === 'ql_hound' && st9.quests.ql_hound.stage === 0, 'DM turn: line opened by the master');
  G.LLM.mock = () => 'Следы у частокола становятся волчьими через десяток шагов.\n[QUEST step=ql_hound note="Следы: человек становится волком"]';
  await G.DM.player(st9, 'Осматриваю следы', hooks);
  ok(st9.quests.ql_hound.stage === 1, 'DM turn: stage advanced');
  G.LLM.mock = null;
  G.DM.save(st9, 's9'); const L9 = G.DM.load('s9');
  ok(L9 && L9.quests.ql_hound.line === 'ql_hound' && L9.quests.ql_hound.stage === 1, 'save/load keeps the line and stage');
  ok(/Идёт «Тот, что уносит собак».*этап 2\/4/.test(G.PR.context(L9)), 'loaded game: context continues the line');

  console.log(bad ? 'V062C FAILED ' + bad + '/' + n : 'V062C OK ' + n);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL crash', e && e.stack); process.exit(1); });
