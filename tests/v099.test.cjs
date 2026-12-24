// v0.9.9: backgrounds — more of them, a few retired, one for each people, and a background of one's own with an editor;
// and every person and faction in its own place (no «Капитан Грета Вдовья» and her «Псы Вдовы» at the gate of Aurel).
// Usage: node tests/v099.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const R = G.R, B = R.BACKGROUNDS, BG = G.BG, LOC = G.LOC;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const base = (cls) => G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]);
const hero = (o) => { o = o || {}; const cls = o.cls || 'fighter'; G.setSeed(o.seed || 5); return G.E.newChar(Object.assign({ name: 'Ирис', race: 'human', cls, bg: 'deserter', gender: 'f', base: base(cls), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }, o)); };
const say = async (st, input, reply) => { const real = G.LLM.chat; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); try { await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); } finally { G.LLM.chat = real; } return st.log.filter(l => l.t === 'dm').slice(-1)[0].s; };
(async () => {
// ---------------------------------------------------------------- 1. the list: new, retired, per people
{
  const live = Object.keys(B).filter(k => !B[k].old && !B[k].hidden);
  const NEW = ['witch', 'sailor', 'pitfighter', 'pilgrim', 'apostate', 'hexhunter', 'refugee', 'gambler', 'minstrel'];
  const PEOPLE = { dwarf: 'clanexile', elf: 'lasthouse', halfling: 'caravancook', gnome: 'tinker', halforc: 'twobloods', tiefling: 'hellmarked', dragonborn: 'fallenclan', halfelf: 'twoworlds' };
  ok(NEW.every(k => B[k] && !B[k].races) && Object.keys(PEOPLE).every(r => B[PEOPLE[r]] && B[PEOPLE[r]].races.join() === r), 'nine new shared backgrounds and one for each non-human people');
  ok(['puppeteer', 'gravedigger', 'urchin'].every(k => B[k] && B[k].old), 'three retired: kept for old saves only');
  ok(B.custom && B.custom.hidden && B.custom.custom, 'a placeholder for one\'s own');
  live.forEach(k => { const b = B[k];
    ok(b.skills.length === 2 && b.skills.every(s => R.SKILLS[s]) && b.skills[0] !== b.skills[1] && b.feature.length > 40 && (b.story || '').length > 60 && b.fname && b.gear.every(g => R.ITEMS[g] && R.ITEM_INFO[g]) && G.ST.BGL[k] && G.ST.BGL[k].length > 30, 'complete: ' + k); });
  NEW.concat(Object.values(PEOPLE)).forEach(k => ok(B[k].thread && B[k].who && B[k].hint && B[k].line, 'story thread and opening line: ' + k));
  const hum = R.bgList('human'), tie = R.bgList('tiefling'), dw = R.bgList('dwarf');
  ok(hum.length === 18 && !hum.some(k => B[k].races || B[k].old || B[k].hidden), 'a human sees 18 shared backgrounds: ' + hum.length);
  ok(tie[0] === 'hellmarked' && tie.indexOf('acolyte') < 0 && tie.indexOf('informer') < 0 && tie.indexOf('urchin') < 0 && tie.length === 17, 'a tiefling: own one first, no acolyte, no Inquisition informer: ' + tie.length);
  ok(dw[0] === 'clanexile' && dw.indexOf('hellmarked') < 0 && dw.indexOf('acolyte') >= 0, 'a dwarf: own one first, nobody else\'s');
  Object.keys(PEOPLE).forEach(r => ok(R.bgList(r)[0] === PEOPLE[r] && R.bgList(r).filter(k => B[k].races).length === 1, 'one own background first for ' + r));
  ok(!R.bgFits('urchin', 'human') && !R.bgFits('custom', 'human') && !R.bgFits('clanexile', 'elf') && R.bgFits('witch', 'gnome'), 'bgFits');
  const c = hero({ race: 'tiefling', cls: 'rogue', bg: 'hellmarked' });
  ok(G.GN.bg(c) === 'Отмеченная Пеклом' && G.GN.bg(hero({ bg: 'witch', gender: 'm' })) === 'Ученик лесной ведьмы' && G.GN.bg(hero({ bg: 'acolyte' })) === 'Послушница', 'names follow the hero\'s gender');
  ok(['deception', 'arcana'].every(s => c.skills.indexOf(s) >= 0) && c.inv.some(i => i.id === 'pact_scrap'), 'the background\'s skills and keepsake');
  const st = G.DM.newState(c, 3);
  ok(st.saga.th.some(t => t.src === 'bg' && /договор/.test(t.s) && t.h.length > 40), 'a new background gives its personal thread');
  ok(st.log[0].s.indexOf(B.hellmarked.line) >= 0 && st.log[0].s.indexOf('\n\n\n\n') < 0, 'the gate opening has the background line');
  const st2 = G.DM.newState(hero({ bg: 'sailor' }), 3, { scenario: 'solvych' }); ok(st2.log[0].s.indexOf(B.sailor.line) >= 0, 'another start has it too');
  const old = hero({ bg: 'urchin' }); ok(G.GN.bg(old) === 'Чумная сирота' && G.R.bgOf(old) === B.urchin, 'an old hero keeps a retired background');
  const sv = G.DM.migrate(JSON.parse(JSON.stringify(G.DM.newState(old, 3)))); ok(sv.pc.bg === 'urchin', 'a retired background survives loading');
  const ls = G.CX.list(null, 'backgrounds').map(e => e.id); ok(ls.indexOf('urchin') < 0 && ls.indexOf('custom') < 0 && ls.indexOf('witch') >= 0, 'the encyclopedia lists the live ones');
  const art = G.CX.ART.backgrounds(null, 'hellmarked'); ok(art && JSON.stringify(art).indexOf('Только для народа: Тифлинг') >= 0 && JSON.stringify(art).indexOf('Рога прорезались') >= 0, 'the encyclopedia article: story and people');
}
// ---------------------------------------------------------------- 2. one's own background
{
  const x0 = { name: '  Дочь [фонарщика] <b>  ', origin: 'Беловодье', story: 'Отец зажигал маяк. '.repeat(100), feature: 'Видит в темноте лучше прочих.', tie: 'Брат Мирон — пропал в порту', goal: 'Найти того, кто погасил маяк.', secret: 'Маяк погасила я.', skills: ['perception', 'perception', 'bogus', 'athletics', 'stealth'], kit: 'water' };
  const x = BG.norm(x0);
  ok(x.name === 'Дочь фонарщика b' && x.story.length === 1200 && x.skills.join() === 'perception,athletics' && x.kit === 'water', 'cleaned: no brackets or markup, capped, two distinct valid skills: ' + x.name);
  ok(BG.norm({}).name === 'Своя предыстория' && BG.norm({}).skills.length === 2 && BG.norm({ kit: 'nope' }).kit === 'road', 'defaults');
  const c = hero({ bg: 'custom', bgx: x0, cls: 'fighter', skills: ['intimidation', 'survival'] });
  ok(c.bg === 'custom' && c.bgx.name === x.name && ['perception', 'athletics'].every(s => c.skills.indexOf(s) >= 0), 'the hero gets the written skills');
  ok(['rope', 'ship_compass'].every(id => c.inv.some(i => i.id === id)) && c.gold >= 10 + 5 && c.gold <= 10 + 20, 'the kit and its gold: ' + c.gold);
  ok(G.GN.bg(c) === x.name && G.R.bgOf(c).feature === x.feature, 'name and feature from the written background');
  const ctx = G.GN.context(c);
  ok(/ПРЕДЫСТОРИЯ ГЕРОЯ \(написал игрок/.test(ctx) && ctx.indexOf('Брат Мирон') >= 0 && /ТАЙНА героя \(знаешь только ты; NPC её не знают/.test(ctx) && ctx.indexOf('Маяк погасила я') >= 0 && !/\.\./.test(ctx.split('\n').pop()), 'the master\'s line: story, tie, goal, the secret marked as the master\'s only');
  ok(!/ПРЕДЫСТОРИЯ ГЕРОЯ/.test(G.GN.context(hero())), 'no such line for a built-in background');
  ok(JSON.stringify(G.PR.state(G.DM.newState(c, 3))).indexOf('Видит в темноте') >= 0, 'the feature reaches the state line');
  const st = G.DM.newState(c, 3);
  ok(/Тебя ведёт одно: найти того, кто погасил маяк\./.test(st.log[0].s), 'the opening says the goal');
  const th = st.saga.th.filter(t => t.src === 'bg'); ok(th.length === 1 && th[0].s === 'Найти того, кто погасил маяк.' && th[0].who === 'Брат Мирон', 'the personal thread from the goal and the tie');
  const st3 = G.DM.newState(c, 3, { scenario: 'audience' }); ok(/Тебя ведёт одно/.test(st3.log[0].s), 'any start says it');
  const lite = G.PR.buildLite(st, '[ДВИЖОК] x'), size = lite.reduce((a, m) => a + m.content.length + 20, 0);
  ok(/ПРЕДЫСТОРИЯ ГЕРОЯ/.test(lite[0].content) && size <= 15200, 'the backup prompt keeps it within the cap: ' + size);
  // a quick draft fits the people
  for (const r of ['dwarf', 'tiefling', 'elf']) { const d = BG.random(r, 'f', G.rng); ok(BG.ORIGIN[r].indexOf(d.origin) >= 0 && d.skills.length === 2 && d.skills[0] !== d.skills[1] && d.story.length > 40 && d.goal && d.secret && BG.KITS[d.kit], '🎲 draft for ' + r); }
  // a built-in one as the start
  const t = BG.fromTemplate('witch', 'f'); ok(t.name === 'Ученица лесной ведьмы' && t.from === 'witch' && t.kit === 'bg:witch' && /Ружан/.test(t.goal) && t.tie === 'ведьма Ружана' && t.skills.join() === 'nature,arcana', 'from a template: ' + JSON.stringify(t).slice(0, 120));
  const tc = hero({ bg: 'custom', bgx: t, gender: 'm' }); ok(tc.inv.some(i => i.id === 'witch_charm') && G.GN.bg(tc) === 'Ученик лесной ведьмы', 'the template\'s keepsakes; the unchanged name follows the gender');
  const ta = BG.fromTemplate('acolyte', 'm'); ok(/Наставник/.test(ta.story) && ta.goal.length > 20, 'an old background as a template takes its saga thread');
  // saves
  const sv = G.DM.migrate(JSON.parse(JSON.stringify(Object.assign(G.DM.newState(c, 3), {})))); ok(sv.pc.bg === 'custom' && sv.pc.bgx.name === x.name, 'one\'s own survives loading');
  const bad1 = JSON.parse(JSON.stringify(G.DM.newState(c, 3))); bad1.pc.bgx = { name: '[x]', skills: 'zz' }; const sv2 = G.DM.migrate(bad1); ok(sv2.pc.bgx.name === 'x' && sv2.pc.bgx.skills.length === 2, 'a broken one is repaired on loading');
}
// ---------------------------------------------------------------- 3. editing in play
{
  const st = G.DM.newState(hero({ bg: 'sailor', gender: 'm' }), 3);
  const sk0 = st.pc.skills.slice(), inv0 = st.pc.inv.length, h0 = st.history.length;
  let r = G.BG.edit(st, { story: 'Я был коком, а не матросом.', secret: 'Огонь на маяке видел я один.', skills: ['arcana', 'religion'], kit: 'noble' });
  ok(r.ok && r.changed.join() === 'story,secret' && st.pc.bg === 'custom' && st.pc.bgx.from === 'sailor', 'a built-in background becomes one\'s own: ' + r.changed);
  ok(st.pc.bgx.skills.join() === 'athletics,perception' && st.pc.bgx.kit === 'bg:sailor' && st.pc.skills.join() === sk0.join() && st.pc.inv.length === inv0, 'skills, kit and items stay');
  ok(G.GN.bg(st.pc) === 'Моряк с разбитого корабля' && G.R.bgOf(st.pc).feature === B.sailor.feature, 'the name and feature stay');
  ok(st.history.length === h0 + 1 && /^\[ДВИЖОК\] Игрок уточнил предысторию героя \(прошлое, тайна\)/.test(st.history[h0].content) && /Огонь на маяке/.test(st.history[h0].content), 'the master is told');
  r = G.BG.edit(st, { goal: 'Найти кока Ждана и спросить, кто заплатил мародёрам.' });
  const th = st.saga.th.filter(t => t.src === 'bg'); ok(r.changed.join() === 'goal' && th.length === 1 && /кока Ждана/.test(th[0].s), 'a new goal rewrites the personal thread');
  r = G.BG.edit(st, {}); ok(r.ok && !r.changed.length && st.history.length === h0 + 2, 'nothing changed: nothing said');
}
// ---------------------------------------------------------------- 4. each person and faction in its own place: the prompt
{
  const all = G.PR.FEWSHOT.map(m => m.content).join('\n');
  const firsts = Object.keys(G.W.npcs).map(k => G.FK.first(G.W.npcs[k].name)).filter(f => f && f.length >= 3);
  ok(!firsts.some(f => new RegExp('(^|[^А-Яа-яЁё])' + f + '(?![А-Яа-яЁё])').test(all)) && !/Псы Вдовы|ворот|пропуск/i.test(all), 'the calibration examples name no world person, no gate, no pass');
  ok(/У КАЖДОГО СВОЁ МЕСТО/.test(G.PR.SYSTEM || G.PR.build(G.DM.newState(hero(), 3))[0].content) || /У КАЖДОГО СВОЁ МЕСТО/.test(G.PR.build(G.DM.newState(hero(), 3))[0].content), 'the rule: each lives in their own place');
  ok(!/Грета — женщина/.test(G.PR.build(G.DM.newState(hero(), 3))[0].content), 'no Велград example in the rules');
  ok(G.MAP.NODES.capital.factions.indexOf('court') >= 0 && G.MAP.NODES.frontier.factions.join() === 'bandits' && G.MAP.NODES.zlotograd.factions.indexOf('marauders') >= 0, 'the map knows who acts where');
  const au = G.DM.newState(hero(), 7, { scenario: 'capital' }), sl = G.W.slice(au), ro = G.PR.roster(au);
  const here = (sl.match(/Фракции ЗДЕСЬ: ([^.]*)\./) || [])[1] || '';
  ok(/Королевский двор Вельмарки/.test(here) && !/Псы Вдовы/.test(here) && /Псы Вдовы — Вельград, Медянка/.test(sl), 'Aurel: the court here, the Widows\' Dogs in Velgrad and Medyanka: ' + here);
  ok(/Отношение фракций: здесь — /.test(sl) && !/Псы Вдовы — (приветливы|настороженны|холодны|враждебны|благоволят)/.test(sl), 'the standing line names the factions of this place');
  ok(/^ЖИТЕЛИ ДРУГИХ МЕСТ \([^)]*ЗДЕСЬ ИХ НЕТ/.test(ro) && /Вельград — Капитан Грета Вдовья/.test(ro) && ro.indexOf('Король') < 0, 'the residents of other places, grouped by place; the king is local here');
  const vg = G.DM.newState(hero(), 7), sv = G.W.slice(vg);
  ok(/Фракции ЗДЕСЬ: [^.]*Псы Вдовы/.test(sv) && /Канцлер Ирена Валь/.test(G.PR.roster(vg)) && G.PR.roster(vg).indexOf('Грета') < 0, 'Velgrad: the Widows\' Dogs here; Aurel\'s people elsewhere');
  // an acquaintance met at the gate, now in Aurel
  vg.npcRel.greta = 1; vg.met.greta = 1; vg.region = 'capital'; const s2 = G.W.slice(vg);
  ok(/- greta: \[СЕЙЧАС НЕ ЗДЕСЬ, а в «Вельград \(Ворота Скорби\)»\]/.test(s2), 'an acquaintance elsewhere is marked as away');
  const lite = G.PR.buildLite(au, '[ДВИЖОК] x'); ok(/Фракции ЗДЕСЬ/.test(lite[0].content), 'the backup prompt keeps the factions of this place');
}
// ---------------------------------------------------------------- 5. the guard: a world person put far from home
{
  let st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  let out = await say(st, 'Подхожу к воротам', 'У ворот Ауреля стражу держит Капитан Грета Вдовья: она пересчитывает монеты в шлеме.\n\n— Пропуск — тридцать серебром, — бросает Грета.\n\nРядом в грязи сидит мальчишка Тиша с мешком пепла.\n[NOTES x]');
  const nm = (st.folk.ren.find(r => r.from === 'Грета') || {}).to, boy = (st.folk.ren.find(r => r.from === 'Тиша') || {}).to;
  ok(!/Грет|Тиш|Вдовья/.test(out) && nm && out.indexOf('Капитан ' + nm) >= 0 && out.indexOf('бросает ' + nm) >= 0, 'Greta at Aurel\'s gate becomes a local captain: ' + out.slice(0, 140));
  ok(boy && G.NP.genderOf(st, { name: boy }).g === 'm' && out.indexOf('мальчишка ' + boy) >= 0, 'the boy gets a boy\'s name: ' + boy);
  ok(/МЕСТО: Капитан Грета Вдовья живёт в «Вельград \(Ворота Скорби\)»/.test(st.engineNote) && /МЕСТО: Тиша-пепельник/.test(st.engineNote), 'the master is told why');
  ok(!st.met.greta && !st.met.tisha && !(st.npcMet || {})[G.NP.alias('Капитан Грета Вдовья')] && !(st.npcMet || {})[G.NP.alias('Тиша-пепельник')], 'the Velgrad people are not «met» in Aurel');
  out = await say(st, 'Спрашиваю капитана о городе', '— Аурель спит спокойно, — Грета пожимает плечами и смотрит на тебя.\n[NOTES y]');
  ok(out.indexOf(nm) >= 0 && !/Грет/.test(out), 'the next turn keeps the new name: ' + out.slice(0, 80));
  // what stays
  st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  out = await say(st, 'Слушаю разговоры', 'Говорят, Грета Вдовья у ворот Вельграда берёт по тридцать серебром. Стражник Ауреля зевает.\n[NOTES z]');
  ok(/Грета Вдовья/.test(out), 'a rumour keeps the name');
  st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  out = await say(st, 'Осматриваюсь', 'У трактира стоит Капитан Грета Вдовья — приехала из Вельграда за жалованьем для роты.\n— Чего уставилась? — бросает Грета.\n[NOTES z]');
  ok(/Грета Вдовья/.test(out) && /бросает Грета/.test(out), 'the master says she came from Velgrad: it is her');
  st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  out = await say(st, 'Ищу Грету Вдовью', '— Ну, нашла, — бросает Грета и сплёвывает.\n[NOTES z]');
  ok(/бросает Грета/.test(out), 'the player names her: it is her');
  st = G.DM.newState(hero(), 7); await say(st, 'Подхожу к капитану', 'Грета Вдовья щурится.\n— Десять золотых, — бросает Грета.\n[NOTES z]');
  st.region = 'capital'; st.map.at = 'capital';
  out = await say(st, 'Осматриваюсь', 'У ворот стоит Грета и машет тебе рукой.\n[NOTES z]');
  ok(/стоит Грета/.test(out), 'a person the hero has met keeps the name anywhere');
  st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  out = await say(st, 'Осматриваюсь', '— Чего надо? — бросает Грета.\n[NPC id=greta rel=0 note="встреча"]\n[NOTES z]');
  ok(/бросает Грета/.test(out) && /МЕСТО: Капитан Грета Вдовья живёт в «Вельград[^»]*»; раз она здесь, в следующем ответе покажи, как и зачем/.test(st.engineNote), 'tagged by id: kept, the master asked how she came');
  st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  out = await say(st, 'Осматриваюсь', 'Король Казимир кашляет на балконе и смотрит на площадь.\n[NOTES z]');
  ok(/Король Казимир/.test(out) && !/МЕСТО/.test(st.engineNote || ''), 'the king in Aurel is at home');
  st = G.DM.newState(hero(), 7);
  out = await say(st, 'Читаю указ', 'Гонец протягивает тебе указ от канцлера Ирены Валь.\n[NOTES z]');
  ok(/Ирены Валь/.test(out), 'a far person only mentioned keeps the name');
  // names that are also words, names from the hero's own past
  st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  out = await say(st, 'Осматриваюсь', 'Крыса пробежала рядом и юркнула в щель. Сила его удара отбросила стражника.\n[NOTES z]');
  ok(/^Крыса пробежала/.test(out) && /Сила его удара/.test(out), 'a rat and a force are not people: ' + out.slice(0, 60));
  out = await say(st, 'Осматриваюсь дальше', 'У прилавка стоит старьёвщица, её зовут Крыса, она смотрит на тебя.\n[NOTES z]');
  ok(!/Крыса/.test(out), 'inside a sentence the capital makes it a name: ' + out.slice(0, 70));
  st = G.DM.newState(hero({ bg: 'custom', bgx: { name: 'x', tie: 'Брат Мирон — пропал в порту', goal: 'найти брата', skills: ['athletics', 'stealth'] } }), 7, { scenario: 'capital' });
  out = await say(st, 'Иду к причалу', 'У причала стоит Мирон и машет тебе рукой.\n[NOTES z]');
  ok(/стоит Мирон/.test(out), 'the brother from the hero\'s past keeps his name');
  // factions
  st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  await say(st, 'Иду к воротам', 'У ворот Ауреля стоят Псы Вдовы и проверяют подорожные.\n[NOTES z]');
  ok(/ФРАКЦИЯ: «Псы Вдовы» действует в: Вельград, Медянка; в «Аурель» её людей нет/.test(st.engineNote), 'the Widows\' Dogs in Aurel: the master is told');
  st = G.DM.newState(hero(), 7);
  await say(st, 'Иду к воротам', 'У ворот стоят Псы Вдовы и проверяют подорожные.\n[NOTES z]');
  ok(!/ФРАКЦИЯ/.test(st.engineNote || ''), 'the Widows\' Dogs at Velgrad\'s gate: at home');
  st = G.DM.newState(hero(), 7, { scenario: 'capital' });
  await say(st, 'Слушаю', 'Говорят, Псы Вдовы держат ворота Вельграда. Стражник зевает.\n[NOTES z]');
  ok(!/ФРАКЦИЯ/.test(st.engineNote || ''), 'a rumour about them: no note');
}
console.log(bad ? 'V099 FAILED ' + bad + '/' + n : 'V099 OK ' + n);
process.exit(bad ? 1 : 0);
})();
