// v0.6.8: the hideout — places to settle by the kind of place, founding, rooms and levels, building by days (builder, helping),
// rest, cooking, training (experience cap, practice), study and research, prayer and the dark rite (turning the altar), the garden,
// the storeroom (things, stacks, custom things, gold), workers (wages, leaving unpaid, builder repairs, rumours), companions and
// residents (adults only), guests and feasts, raids (away: defences; at home: the fight on the next turn; leaving by road), the
// workshop bonus to crafting, [HIDEOUT] for the master, the context, saves. Usage: node tests/v068.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const HO = G.HO, I = G.R.ITEMS;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => {
  o = o || {}; const cls = o.cls || 'fighter';
  const st = G.DM.newState(G.E.newChar({ name: 'Ирис', race: 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }), 1);
  st.region = o.region || 'gate'; st.pc.gold = o.gold == null ? 3000 : o.gold; st.pc.lvl = o.lvl || 1; st.turn = 10; return st;
};
const day = (st, k) => { for (let i = 0; i < (k || 1); i++) { st.day = (st.day || 1) + 1; G.DM.tick(st); } };
const turn = (st, raw) => { const p = G.P.parse('Проза хода.\n' + (raw || '')); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); return { v, ch }; };
const give = (st, id, q) => { G.E.addItem(st.pc, id, q || 1, true); return G.E.findItem(st.pc, id); };
const home = (st, site) => { const r = HO.found(st, site || 'cellar', 'Нора'); if (!r.ok) throw new Error(r.why); return st.ho; };
const raise = (st, room, lvl, variant) => { const h = st.ho; if (room === 'shrine' && variant) h.shrine = variant; h.rooms[room] = lvl; };
const realD20 = HO.d20, realRng = G.rng, realChance = HO.raidChance;
HO.raidChance = () => 0; // no random raids while days pass, except in the raid section

// ---------------------------------------------------------------- 1. places
{
  const types = {}; Object.keys(G.MAP.NODES).forEach(k => { types[G.MAP.NODES[k].type] = 1; });
  Object.keys(types).forEach(t => ok(HO.SITE_ORDER.some(k => HO.SITES[k].types.includes(t)), 'every kind of place has somewhere to settle: ' + t));
  let st = mk(); ok(JSON.stringify(HO.sitesHere(st)) === '["cellar","house"]', 'Вельград: a cellar or a house: ' + HO.sitesHere(st));
  st = mk({ region: 'mire' }); ok(HO.sitesHere(st).includes('cave') && HO.sitesHere(st).includes('hut') && !HO.sitesHere(st).includes('house'), 'Марь (wilds): cave, hut, tower: ' + HO.sitesHere(st));
  ok(HO.ROOM_ORDER.length === 11 && HO.ROOM_ORDER.every(k => HO.ROOMS[k].lv.length === 3 && HO.ROOMS[k].lv.every(l => l[0] && typeof l[1] === 'number' && typeof l[2] === 'number' && l[3])), 'eleven rooms, three levels each, with names, costs, days and effects');
  ok(HO.ROOMS.shrine.dark.length === 3, 'the altar has a dark way too');
}
// ---------------------------------------------------------------- 2. founding
{
  let st = mk({ gold: 10 }); ok(!HO.found(st, 'cellar').ok && /нужно 60 зол/.test(HO.found(st, 'cellar').why), 'not enough gold');
  st = mk(); ok(/здесь не найти/.test(HO.found(st, 'cave').why), 'no cave in a city');
  st.combat = { over: false }; ok(/бой/.test(HO.found(st, 'cellar').why), 'not in a fight'); st.combat = null;
  const g0 = st.pc.gold, r = HO.found(st, 'cellar', 'Нора у ручья'); const h = st.ho;
  ok(r.ok && st.pc.gold === g0 - 60 && h.name === 'Нора у ручья' && h.node === 'velgrad' && h.rooms.bed === 1 && h.rooms.stash === 2, 'founded: −60, bedroom 1, the cellar gives a storeroom 2');
  ok(st.journal.some(j => /Убежище «Нора у ручья»/.test(j.s)) && h.log.length === 1, 'in the journal and the log');
  ok(/уже есть/.test(HO.found(st, 'house').why), 'one hideout only');
  ok(HO.here(st) && HO.days(st) === 0, 'the hero is there');
  st.region = 'lower'; ok(HO.here(st), 'anywhere in Вельград counts as home'); st.region = 'mire'; ok(!HO.here(st) && HO.days(st) > 0, 'in Марь: away, ' + HO.days(st) + ' days off');
  ok(/ты не в убежище/.test(HO.rest(st).why) && /ты не в убежище/.test(HO.put(st, 0).why), 'nothing to do there from afar');
  st = mk({ region: 'mire' }); HO.found(st, 'cave'); ok(st.ho.rooms.hidden === 1 && HO.secret(st) === 6, 'a cave comes with a hidden entrance: concealment 4+2');
  st = mk({ region: 'olkhovka' }); ok(HO.sitesHere(st).includes('chapel') && HO.found(st, 'chapel').ok && st.ho.rooms.shrine === 1 && st.ho.shrine === 'light', 'a chapel comes with an altar');
}
// ---------------------------------------------------------------- 3. building
{
  const st = mk(); const h = home(st); const g0 = st.pc.gold;
  let r = HO.build(st, 'hearth'); ok(r.ok && !r.now && h.job && h.job.room === 'hearth' && h.job.ready === 2 && st.pc.gold === g0 - 25, 'the hearth: −25, ready on day 2');
  ok(/уже идёт стройка/.test(HO.build(st, 'yard').why), 'one building at a time');
  day(st); ok(h.rooms.hearth === 1 && !h.job && h.log.some(l => /Готово: очаг и кухня/.test(l.s)), 'a day later the hearth stands');
  ['yard', 'library', 'workshop'].forEach(k => { HO.build(st, k); day(st, 3); });
  ok(h.rooms.yard === 1 && h.rooms.library === 1 && h.rooms.workshop === 1 && HO.slotsUsed(h) === 4, 'four rooms built, four slots used');
  HO.build(st, 'garden'); day(st, 2); ok(HO.slotsUsed(h) === 5, 'cellar is full at five');
  ok(/места больше нет/.test(HO.build(st, 'walls').why), 'no sixth room in a cellar');
  ok(HO.build(st, 'bed').ok && h.job.ready === st.day + 1, 'bedroom and storeroom need no slot');
  day(st); ok(h.rooms.bed === 2, 'beds');
  // a builder: a day sooner; helping: Athletics
  h.gold = 100; HO.hire(st, 'builder'); const nx = HO.next(st, 'hearth'); ok(nx.days === 0, 'with a builder the 1-day kitchen is done at once');
  r = HO.build(st, 'hearth'); ok(r.now && h.rooms.hearth === 2, 'built at once');
  HO.build(st, 'yard'); const rd = h.job.ready; HO.d20 = () => 15; r = HO.help(st); HO.d20 = realD20;
  ok(r.ok && r.win && (h.job ? h.job.ready === rd - 1 : h.rooms.yard === 2), 'helping on the site: a day sooner');
  if (!h.job) HO.build(st, 'library'); ok(/сегодня ты уже работал/.test(HO.help(st).why), 'helping: once a day');
  const poor = mk({ gold: 70 }); home(poor); ok(/нужно 80 зол|нужно 60 зол/.test(HO.build(poor, 'workshop').why) || /нужно/.test(HO.build(poor, 'walls').why), 'no gold, no building');
  // repair
  h.dmg.garden = 1; ok(HO.lvl(h, 'garden') === 0 && HO.built(h, 'garden') === 1, 'a damaged room does not work');
  const cost = HO.repairCost(st, 'garden'); const g1 = st.pc.gold; ok(HO.repair(st, 'garden').ok && st.pc.gold === g1 - cost && !h.dmg.garden, 'repaired for ' + cost);
}
// ---------------------------------------------------------------- 4. rest, food
{
  const st = mk({ lvl: 4 }); const h = home(st); const c = st.pc; c.hp = 5; st.lastLongRest = st.turn;
  ok(/спать ещё рано/.test(HO.rest(st).why), 'a long rest needs time since the last one'); st.lastLongRest = st.turn - 5;
  let d0 = st.day, r = HO.rest(st); ok(r.ok && st.day === d0 + 1 && c.hp === c.hpMax && st.lastLongRest === st.turn, 'a night at home: a day passes, hit points full');
  ok(/движок уже учёл долгий отдых/.test(st.engineNote), 'the master is told not to rest again');
  raise(st, 'bed', 2); st.turn += 5; c.temp = 0; HO.rest(st); ok(c.temp === c.lvl, 'beds: temporary hit points = level: ' + c.temp);
  raise(st, 'bed', 3); st.turn += 5; c.temp = 0; G.E.addCond(c, 'exhausted'); HO.rest(st); ok(c.temp === 2 * c.lvl && !c.cond.includes('exhausted'), 'chambers: twice the level, no exhaustion');
  // the hearth
  ok(/нужен очаг/.test(HO.cook(st).why), 'no hearth, no cooking'); raise(st, 'hearth', 1);
  c.inv = c.inv.filter(i => i.id !== 'rations'); ok(/готовить не из чего/.test(HO.cook(st).why), 'nothing to cook');
  give(st, 'rations', 2); c.temp = 0; r = HO.cook(st); ok(r.ok && c.temp === 3 + Math.ceil(c.lvl / 2) && G.E.findItem(c, 'rations').qty === 1, 'supper from a ration: temp HP ' + c.temp);
  ok(/уже готовил/.test(HO.cook(st).why), 'once a day');
  raise(st, 'hearth', 3); st.day++; c.temp = 0; c.hp = 1; HO.cook(st); ok(c.temp === 8 + c.lvl && c.hp > 1, 'a rich kitchen: more temp HP and healing');
  // the cook feeds after the night
  h.gold = 100; HO.hire(st, 'cook'); st.turn += 5; c.temp = 0; c.inv = c.inv.filter(i => i.id !== 'rations'); r = HO.rest(st);
  ok(c.temp >= 8 + c.lvl && r.ch.some(s => /накормил/.test(s)), 'the cook feeds after the night, no ration needed');
}
// ---------------------------------------------------------------- 5. training, study
{
  const st = mk({ lvl: 3 }); const h = home(st); const c = st.pc; c.xp = G.R.XP[2];
  ok(/нужен тренировочный двор/.test(HO.train(st, 'xp').why), 'no yard'); raise(st, 'yard', 1);
  const span = HO.span(c), x0 = c.xp, t0 = st.turn; let r = HO.train(st, 'xp');
  ok(r.ok && c.xp - x0 === Math.round(span * 0.06) && st.turn === t0 + 2, 'training: 6% of the level (' + (c.xp - x0) + ' of ' + span + '), half a day');
  ok(/уже тренировался/.test(HO.train(st, 'xp').why), 'once a day');
  for (let i = 0; i < 10; i++) { st.day++; HO.train(st, 'xp'); }
  ok(c.xp - x0 === Math.floor(span * 0.25) && /нужен настоящий бой/.test(HO.trainWhy(st, 'xp')), 'training stops at a quarter of the level: ' + (c.xp - x0));
  st.day++; const s = G.SK.ensure(c), p0 = s.prac.athletics || 0; r = HO.train(st, 'athletics'); ok(r.ok && (s.prac.athletics || 0) - p0 === 2 || c.skills.includes('athletics'), 'training a skill: +2 practice');
  st.day++; ok(/этому на дворе не научишься/.test(HO.trainWhy(st, 'arcana')), 'no arcana on the yard');
  // study
  raise(st, 'library', 1); const a0 = s.prac.arcana || 0; r = HO.study(st, 'arcana'); ok(r.ok && (s.prac.arcana || 0) - a0 === 2, 'study: +2 practice');
  ok(/когда будет кабинет \(2 ур/.test(HO.studyWhy(st, 'research')), 'research needs level 2'); raise(st, 'library', 3);
  st.quests.q1 = { title: 'Пропавший обоз', state: 'active', desc: 'Найти обоз.' }; st.engineNote = '';
  r = HO.study(st, 'research', 'q1'); ok(r.ok && /Пропавший обоз/.test(r.send) && /ясную и полезную/.test(st.engineNote), 'research: the master gives a clue to «Пропавший обоз»');
}
// ---------------------------------------------------------------- 6. altar
{
  const st = mk({ lvl: 5 }); const h = home(st); const c = st.pc; raise(st, 'shrine', 2, 'light');
  G.DK.hero(c).corr = 10; c.hp = 1; let r = HO.pray(st); ok(r.ok && G.DK.hero(c).corr === 8 && c.hp > 1, 'prayer: скверна −2 and healing');
  ok(/уже молился/.test(HO.pray(st).why), 'once a day');
  r = HO.turnAltar(st); ok(r.ok && h.shrine === 'dark' && G.DK.hero(c).corr === 11, 'desecrated: скверна +3, the altar is dark');
  st.day++; c.dk.gifts = [Object.keys(G.DK.GIFTS)[0]]; c.res.dk = 0; r = HO.pray(st); ok(r.ok && c.res.dk === G.DK.max(c) && G.DK.hero(c).corr === 12, 'the dark rite: charges full, скверна +1');
  raise(st, 'shrine', 3); st.day++; HO.pray(st); ok(G.DK.ensure(st).bless === 1, 'the sanctum of darkness: blood power for the next fight');
  ok(/святая вода/.test(HO.turnAltar(st).why), 'consecrating needs holy water'); give(st, 'holy_water'); r = HO.turnAltar(st); ok(r.ok && h.shrine === 'light', 'consecrated again');
}
// ---------------------------------------------------------------- 7. garden
{
  const st = mk(); const h = home(st); raise(st, 'garden', 1); st.region = 'mire';
  day(st, 4); ok(Math.abs(h.crop.rations - 2) < 1e-6 && Math.abs(h.crop.herbs - 2) < 1e-6, 'beds: half a ration and herbs a day: ' + JSON.stringify(h.crop));
  raise(st, 'garden', 3); h.gold = 50; st.region = 'gate'; HO.hire(st, 'herbalist'); st.region = 'mire'; day(st, 3);
  ok(h.crop.rations >= 8 && h.crop.potions >= 1.9, 'level 3 with a herbalist: two a day and potions: ' + JSON.stringify(h.crop));
  day(st, 10); ok(h.crop.rations === 10 && h.crop.potions <= 6, 'the crop has a cap');
  ok(/не в убежище/.test(HO.harvest(st).why), 'gathered only at home'); st.region = 'gate';
  const r0 = (G.E.findItem(st.pc, 'rations') || { qty: 0 }).qty; let r = HO.harvest(st);
  ok(r.ok && G.E.findItem(st.pc, 'rations').qty === r0 + 10 && G.E.findItem(st.pc, 'herbs') && G.E.findItem(st.pc, 'healing_potion'), 'the harvest goes to the bag: ' + r.ch.join(', '));
  ok(/пока нечего собирать/.test(HO.harvest(st).why), 'nothing left');
}
// ---------------------------------------------------------------- 8. storeroom
{
  const st = mk(); const h = home(st); const c = st.pc; h.rooms.stash = 1;
  give(st, 'rations', 5); let i = c.inv.findIndex(x => x.id === 'rations'); let r = HO.put(st, i, 2);
  ok(r.ok && G.E.findItem(c, 'rations').qty === 3 && h.stash[0].id === 'rations' && h.stash[0].qty === 2, 'two rations into the storeroom');
  i = c.inv.findIndex(x => x.id === 'rations'); HO.put(st, i); ok(!G.E.findItem(c, 'rations') && h.stash.length === 1 && h.stash[0].qty === 5, 'the rest: one stack of five');
  r = HO.take(st, 0, 1); ok(r.ok && G.E.findItem(c, 'rations').qty === 1 && h.stash[0].qty === 4, 'take one');
  const cr = { id: 'cr_helm', name: 'Шлем', kind: 'gear', qty: 1, eq: false, mname: 'Шлем из черепа', cr: { val: 80, fx: {}, q: 'fine', type: 'helm', mats: ['череп'], day: 1 }, rarity: 'uncommon' }; c.inv.push(cr);
  HO.put(st, c.inv.indexOf(cr)); ok(h.stash.some(x => x === cr) && c.inv.indexOf(cr) < 0, 'a crafted thing goes in whole (name, materials, rarity)');
  HO.take(st, h.stash.indexOf(cr)); ok(c.inv.indexOf(cr) >= 0 && cr.mname === 'Шлем из черепа' && cr.cr.val === 80, 'and comes back the same');
  const eq = c.inv.find(x => x.eq); ok(/сначала сними/.test(HO.put(st, c.inv.indexOf(eq)).why), 'worn things are taken off first');
  c.inv.push({ id: 'q_letter', name: 'Письмо', kind: 'trinket', qty: 1, eq: false, quest: 'q1' }); ok(/ждёт заказчик/.test(HO.put(st, c.inv.length - 1).why), 'quest things stay with the hero');
  for (let k = 0; k < 12; k++) c.inv.push({ id: 'x' + k, name: 'Безделушка ' + k, kind: 'trinket', qty: 1, eq: false });
  let full = ''; for (let k = 0; k < 13; k++) { const j = c.inv.findIndex(x => /^x\d+$/.test(x.id)); if (j < 0) break; const rr = HO.put(st, j); if (!rr.ok) { full = rr.why; break; } }
  ok(/кладовая полна \(12 мест\)/.test(full) && h.stash.length === 12, 'a chest holds 12');
  ok(h.stash.some(x => /^x\d+$/.test(x.id)) && JSON.parse(JSON.stringify(st)).ho.stash.length === 12, 'custom things keep in the save');
  // gold
  c.gold = 100; r = HO.gold(st, 60); ok(r.ok && c.gold === 40 && h.gold === 60, 'gold into the treasury');
  r = HO.gold(st, -1000); ok(r.ok && c.gold === 100 && h.gold === 0, 'all of it back'); ok(!HO.gold(st, -5).ok, 'an empty treasury');
}
// ---------------------------------------------------------------- 9. workers
{
  const st = mk(); const h = home(st);
  ok(/казне убежища должно быть хотя бы 6/.test(HO.hire(st, 'guard').why), 'hiring needs three days of wages in the treasury');
  ok(/сначала нужна постройка: очаг/.test(HO.hire(st, 'cook').why), 'a cook needs a hearth');
  h.gold = 40; let r = HO.hire(st, 'guard'); const w = h.workers.guard;
  ok(r.ok && w && w.name && w.age >= 20 && w.age <= 55 && (w.g === 'f' || w.g === 'm'), 'a guard, adult, with a name: ' + w.name + ', ' + w.age);
  ok(HO.def(st, false) === 1 + 3, 'the guard: defence +3');
  HO.hire(st, 'scout'); ok(/негде спать/.test(HO.hire(st, 'builder').why), 'two workers without guest rooms');
  st.region = 'mire'; const g0 = h.gold; day(st); ok(h.gold === g0 - 4, 'wages: 4 a day from the treasury');
  h.gold = 0; day(st); ok(h.workers.guard && h.workers.guard.unpaid === 1, 'unpaid one day'); day(st); ok(!h.workers.guard && !h.workers.scout && h.log.some(l => /два дня без платы/.test(l.s)), 'two days unpaid: they leave');
  // scout rumours, builder repairs
  st.region = 'gate'; h.gold = 100; raise(st, 'quarters', 1); HO.hire(st, 'scout'); HO.hire(st, 'builder'); h.rooms.walls = 1; h.dmg.walls = 1; st.region = 'mire'; day(st, 3);
  ok(!h.dmg.walls && h.log.some(l => /починил/.test(l.s)), 'the builder mends the walls');
  ok(h.news.some(n => /осведомитель/.test(n.s)), 'the informant brings a rumour every three days');
  st.region = 'gate'; r = HO.fire(st, 'scout'); ok(r.ok && !h.workers.scout, 'paid off');
}
// ---------------------------------------------------------------- 10. companions, residents, guests, feasts
{
  const st = mk({ lvl: 5 }); const h = home(st);
  st.npcRel.marta = 1; st.npcRel.greta = 1;
  const j = G.PT.join(st, G.PT.who(st, 'Марта')); ok(j.ok, 'Марта joins');
  ok(/нужны гостевые комнаты/.test(HO.leaveHere(st, 'Марта').why), 'no guest rooms, nowhere to stay');
  raise(st, 'quarters', 2); let r = HO.leaveHere(st, 'Марта'); ok(r.ok && !G.PT.find(st, 'Марта') && h.home.length === 1 && h.home[0].m, 'Марта stays at home');
  h.home[0].m.hp = 1; st.region = 'mire'; day(st); ok(h.home[0].m.hp === h.home[0].m.max, 'guest rooms 2: she is on her feet');
  st.region = 'gate'; r = HO.callBack(st, 'Марта'); ok(r.ok && G.PT.find(st, 'Марта') && !h.home.length, 'she comes along again');
  st.minor = st.minor || {}; st.minor['Луша'] = { age: 12, note: 'девочка с рынка' };
  ok(/только взрослый/.test(HO.settle(st, 'Луша').why), 'a child cannot live there');
  st.minor['Агния'] = { age: 31, note: 'травница' }; r = HO.settle(st, 'Агния'); ok(r.ok && h.home.some(x => x.name === 'Агния') && /перебраться/.test(r.send), 'Агния, adult, is offered a room (the master plays it)');
  ok(HO.evict(st, 'Агния').ok && !h.home.length, 'and can move out');
  const gs = HO.guests(st).map(e => e.name); ok(gs.includes('Капитан Грета Вдовья') && !gs.includes('Луша') && !gs.includes('Марта'), 'guests: adult acquaintances, not children, not companions: ' + gs.join(', '));
  r = HO.invite(st, 'Капитан Грета Вдовья'); ok(r.ok && /Зову Капитан Грета Вдовья/.test(r.send) && /визит/.test(st.engineNote), 'an invitation goes to the master');
  ok(/кухня/.test(HO.feast(st, ['Капитан Грета Вдовья']).why), 'a feast needs a kitchen'); raise(st, 'hearth', 2);
  const rel0 = st.npcRel.greta, g0 = st.pc.gold; r = HO.feast(st, ['Капитан Грета Вдовья', 'Луша']);
  ok(r.ok && st.npcRel.greta === rel0 + 1 && st.pc.gold === g0 - HO.feastCost(st) && /Грета/.test(r.send) && !/Луша/.test(r.send), 'a feast: relation +1, gold spent, a child is not invited');
  ok(/следующий не раньше дня/.test(HO.feast(st, ['Капитан Грета Вдовья']).why), 'a feast once in seven days');
}
// ---------------------------------------------------------------- 11. raids
{
  HO.raidChance = realChance;
  let st = mk({ lvl: 5 }); let h = home(st);
  ok(HO.raidChance(st) <= 0.06, 'a quiet city hideout is rarely found: ' + HO.raidChance(st).toFixed(3));
  st.rep.widows = -4; st.rep.church = -5; h.heat = 6; ok(HO.raidChance(st) > 0.1, 'enemies and fame make raids likely: ' + HO.raidChance(st).toFixed(3));
  ok(HO.hostile(st).includes('widows') && HO.hostile(st).includes('church'), 'enemies: the factions that hate the hero');
  // away: the defences
  st.region = 'mire'; h.gold = 100; h.stash = [{ id: 'rations', qty: 3 }, { id: 'torch', qty: 1 }]; raise(st, 'workshop', 1);
  HO.d20 = () => 20; let r = HO.raid(st, 'widows', false); ok(r.won && h.gold === 100, 'a raid beaten off by the defences');
  HO.d20 = () => 1; r = HO.raid(st, 'widows', false); HO.d20 = realD20;
  ok(!r.won && h.gold === 70 && h.stash.length === 0 && h.dmg.workshop && h.log.some(l => /разграблено/.test(l.s)), 'a raid that got in: 30% of the gold, two things, the workshop wrecked: ' + r.lost.join('; '));
  ok(h.news.some(n => /разграбили/.test(n.s)), 'the master hears of it');
  raise(st, 'hidden', 3); raise(st, 'stash', 3); delete h.dmg.workshop; h.stash = [{ id: 'torch', qty: 1 }]; HO.d20 = () => 1; r = HO.raid(st, 'widows', false); HO.d20 = realD20;
  ok(h.gold === 70 && h.stash.length === 1, 'the maze keeps the treasury, the vault keeps the things');
  // at home: the next turn starts the fight
  st.region = 'gate'; delete h.dmg.workshop; Object.keys(h.dmg).forEach(k => delete h.dmg[k]);
  r = HO.raid(st, 'widows', true); ok(r.fight && h.fight && !h.fight.started && /налётчики/.test(HO.act0(st)), 'raiders at the door: nothing else to do');
  G.DM.tick(st); ok(Array.isArray(st.travelEnc) && st.travelEnc.length && h.fight.started && /напали/.test(st.history[st.history.length - 1].content), 'the next turn forces the fight: ' + st.travelEnc.join(','));
  G.C.start(st, st.travelEnc); st.travelEnc = null; st.combat.enemies.forEach(e => { e.hp = 0; e.dead = true; }); st.combat.result = 'victory'; st.combat.over = true; G.C.finish(st); st.combat = null;
  ok(!h.fight && h.log.some(l => /отбил убежище сам/.test(l.s)), 'victory: the hero beat them off');
  h.rooms.hidden = 0; HO.raid(st, 'church', true); G.DM.tick(st); G.C.start(st, st.travelEnc); st.travelEnc = null; st.combat.result = 'fled'; st.combat.over = true; h.gold = 50; G.C.finish(st); st.combat = null;
  ok(!h.fight && h.gold < 50, 'fled: the hideout is plundered');
  // the hero walks away with raiders at the door: the defences decide
  HO.raid(st, 'church', true); ok(h.fight, 'raiders again'); G.TV.go(st, 'olkhovka', {}).catch(() => {}); ok(!h.fight, 'leaving by road: settled by the defences');
  // a fight that never came: settled after two turns
  st.region = 'gate'; HO.raid(st, 'church', true); G.DM.tick(st); st.travelEnc = null; st.combat = null; st.turn += 3; G.DM.tick(st); ok(!h.fight, 'a stale raid is settled');
  // raids happen by themselves when days pass
  st = mk({ lvl: 3 }); h = home(st); st.rep.widows = -5; st.rep.bandits = -5; st.rep.church = -5; h.heat = 10; st.region = 'mire'; G.rng = () => 0.001; HO.d20 = () => 20; day(st); G.rng = realRng; HO.d20 = realD20;
  ok(h.log.some(l => /Налёт/.test(l.s)), 'days passing bring raids');
}
HO.raidChance = () => 0;
// ---------------------------------------------------------------- 12. the workshop and crafting
{
  const st = mk({ lvl: 5 }); const h = home(st); give(st, 'torch');
  const spec = { name: 'Шлем из железа', mats: [G.E.findItem(st.pc, 'torch')] };
  const base = G.CF.plan(st, spec).mod; raise(st, 'workshop', 1); ok(G.CF.plan(st, spec).mod === base + 2 && G.CF.plan(st, spec).ws === 2, 'workbench: +2 to the craft roll');
  raise(st, 'workshop', 2); ok(G.CF.plan(st, spec).mod === base + 3, 'workshop: +3');
  raise(st, 'workshop', 3); const p3 = G.CF.plan(st, spec); ok(p3.mod >= base + 4 && p3.kit === 2, 'great workshop: +4 and every tool');
  st.region = 'mire'; ok(G.CF.plan(st, spec).mod === base, 'away from home: no bonus'); st.region = 'gate';
  raise(st, 'workshop', 2); G.CF.day(st).n = 3; ok(G.CF.check(st, spec) === '' && G.CF.perDay(st) === 4, 'four works a day at home');
  G.CF.day(st).n = 4; ok(/сегодня уже 4 работы/.test(G.CF.check(st, spec)), 'the fifth is too many');
  st.region = 'mire'; G.CF.day(st).n = 3; ok(/сегодня уже 3 работы/.test(G.CF.check(st, spec)), 'away: three');
}
// ---------------------------------------------------------------- 13. the master
{
  let st = mk(); let t = turn(st, '[HIDEOUT op=build site=cave]'); ok(!st.ho && /здесь не найти/.test(t.v.rejected.join()), 'no cave in a city, the master is told');
  const g0 = st.pc.gold; t = turn(st, '[HIDEOUT op=build site=house name="Дом у моста"]'); ok(st.ho && st.ho.site === 'house' && st.ho.name === 'Дом у моста' && st.pc.gold === g0 - 160 && st.ho.rooms.hearth === 1, 'the hero settles in the story: a house, paid');
  t = turn(st, '[HIDEOUT op=give site=tower]'); ok(/уже есть/.test(t.v.rejected.join()), 'one hideout');
  t = turn(st, '[HIDEOUT op=heat n=2]'); ok(st.ho.heat >= 3, 'heat');
  st.minor = { 'Агния': { age: 30 } }; t = turn(st, '[HIDEOUT op=guest name="Агния"]'); ok(/гостевые/.test(t.v.rejected.join()), 'no guest rooms');
  st.ho.rooms.quarters = 1; t = turn(st, '[HIDEOUT op=guest name="Агния"]'); ok(st.ho.home.some(x => x.name === 'Агния'), 'Агния moves in');
  t = turn(st, '[HIDEOUT op=leave name="Агния"]'); ok(!st.ho.home.length, 'and out');
  t = turn(st, '[HIDEOUT op=raid by=widows]'); ok(st.ho.fight && st.ho.fight.by === 'widows', 'a raid in the story with the hero at home: the fight comes next turn');
  t = turn(st, '[HIDEOUT op=raid by=widows]'); ok(/налёт уже идёт/.test(t.v.rejected.join()), 'one raid at a time');
  t = turn(st, '[HIDEOUT]'); ok(/op=/.test(t.v.rejected.join()), 'op is needed');
  const st2 = mk({ gold: 0, region: 'mire' }); t = turn(st2, '[HIDEOUT op=give site=tower name="Башня лорда"]'); ok(st2.ho && st2.ho.site === 'tower' && st2.ho.rooms.walls === 1 && st2.pc.gold === 0 && st2.hoGiven, 'a tower as a reward: free');
  st2.ho = null; t = turn(st2, '[HIDEOUT op=give site=house]'); ok(!st2.ho && /уже давали/.test(t.v.rejected.join()), 'a reward once');
  { const s3 = mk(); turn(s3, '[УБЕЖИЩЕ op=build site=подвал]'); ok(s3.ho && s3.ho.site === 'cellar', 'Russian tag and place names: УБЕЖИЩЕ, подвал'); const s4 = mk({ region: 'mire' }); turn(s4, '[ЛОГОВО op=give site=пещера]'); ok(s4.ho && s4.ho.site === 'cave' && s4.pc.gold === 3000, 'ЛОГОВО, пещера, as a reward'); ok(HO.rename(s4, '<img src=x onerror=alert(1)> [ITEM x] Логово').ok && !/[<>\[\]]/.test(s4.ho.name) && /Логово/.test(s4.ho.name), 'a name is cleaned of markup and tags: ' + s4.ho.name); }
  // context
  st = mk({ lvl: 3 }); home(st); raise(st, 'workshop', 2); st.ho.gold = 30; HO.hire(st, 'guard'); st.ho.dmg.workshop = 1; HO.news(st, 'достроено: кухня');
  const ctx = G.PR.context(st);
  ok(/УБЕЖИЩЕ ГЕРОЯ/.test(ctx) && /«Нора» — подвал под заброшенным домом, Вельград/.test(ctx) && /Мастерская 2 \(мастерская, РАЗГРОМЛЕНО\)/.test(ctx) && /сторож/.test(ctx) && /СВЕЖЕЕ ИЗ УБЕЖИЩА[^:]*: достроено: кухня/ && /сторож(иха)?, \d+ л\. Живут/.test(ctx), 'the master sees the hideout');
  ok(ctx.indexOf('УБЕЖИЩЕ ГЕРОЯ') < ctx.indexOf('СОСТОЯНИЕ (истина движка)'), 'before the state');
  ok(/"убежище":"«Нора», подвал, Вельград \(герой здесь\)"/.test(G.PR.state(st)), 'in the state');
  ok(/\[HIDEOUT op=build/.test(G.PR.SYSTEM) && /УБЕЖИЩЕ/.test(G.PR.buildLite(st)[0].content), 'rules for the master; the backup prompt too');
  st.turn += 5; ok(!/СВЕЖЕЕ ИЗ УБЕЖИЩА/.test(G.PR.context(st)), 'old news fades');
}
// ---------------------------------------------------------------- 14. saves, abandoning
{
  const st = mk(); home(st); raise(st, 'yard', 2); st.ho.stash.push({ id: 'torch', qty: 2 }); st.ho.gold = 77;
  const back = G.DM.migrate(JSON.parse(JSON.stringify(G.DM.snapshot(st)))); ok(back.ho && back.ho.rooms.yard === 2 && back.ho.gold === 77 && back.ho.stash[0].qty === 2, 'the hideout survives save and load');
  const bad1 = JSON.parse(JSON.stringify(G.DM.snapshot(st))); bad1.ho.rooms = 'x'; bad1.ho.stash = null; bad1.ho.workers = [1]; bad1.ho.crop = 5; bad1.ho.rooms2 = 1;
  const b1 = G.DM.migrate(bad1); ok(b1.ho && b1.ho.rooms.bed === 1 && Array.isArray(b1.ho.stash) && typeof b1.ho.workers === 'object' && b1.ho.crop.rations === 0, 'a broken hideout is repaired');
  const bad2 = JSON.parse(JSON.stringify(G.DM.snapshot(st))); bad2.ho = { site: 'palace' }; ok(G.DM.migrate(bad2).ho === null, 'an unknown one is dropped');
  st.region = 'mire'; ok(/сначала забери/.test(HO.abandon(st).why), 'cannot abandon from afar with things inside');
  st.region = 'gate'; const g0 = st.pc.gold; const r = HO.abandon(st); ok(r.ok && !st.ho && st.pc.gold === g0 + 77 && G.E.findItem(st.pc, 'torch'), 'abandoned at home: things and gold come along');
  ok(HO.found(st, 'house').ok, 'and a new one can be founded');
}
console.log(bad ? 'V068 FAILED ' + bad + '/' + n : 'V068 OK ' + n + ' checks, 0 failed');
process.exit(bad ? 1 : 0);
