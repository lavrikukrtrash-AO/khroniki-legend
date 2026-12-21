// v0.5.7: new places + country map + travel; venue / NPC continuity; recap leak strip; dialogue agency; portraits
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(57);
const mk = (cls, g, race) => G.E.newChar({ name: 'Ярош', race: race || 'human', cls: cls || 'fighter', bg: 'deserter', gender: g || 'm', base: G.E.suggestArray(cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls || 'fighter'].skillList.slice(0, G.R.CLASSES[cls || 'fighter'].skillN) });
let calls = 0; const stub = (text, extra) => Object.assign({ llm: async () => { calls++; return { ok: true, text: typeof text === 'function' ? text() : text, model: 'stub' }; }, onRoll: async () => {}, onCombat: async (st) => { combats++; st.combat.over = true; st.combat.result = 'win'; st.combat.enemies.forEach(e => { e.hp = 0; }); }, onStream: null, onUpdate: null, autoRoll: true }, extra || {});
let combats = 0;
const norm = s => s.replace(/ap\d+_/g, 'X_');
(async () => {
  // ---------- 1. places ----------
  const P = G.W.PLACES, ids = Object.keys(P);
  ok(ids.length >= 10, 'at least 10 new places: ' + ids.length);
  ok(['city', 'town', 'village', 'hamlet', 'monastery', 'ruins'].every(t => ids.some(k => P[k].type === t)), 'every place type is used');
  ids.forEach(k => { const p = P[k]; ok(p.name && G.MAP.TYPE_RU[p.type] && p.desc.length > 60 && p.mood && p.danger >= 1 && p.danger <= 5 && p.quests.length >= 2 && p.rumours.length >= 2, 'place fields: ' + k);
    ok(G.W.regions[k] && G.W.regions[k].encounters.every(e => G.R.MONSTERS[e] && !G.R.MONSTERS[e].boss), 'region + encounters: ' + k);
    const seeds = G.W.regions[k].npcs; ok(seeds.length >= 1 && seeds.every(x => G.W.npcs[x].adult && G.W.npcs[x].age >= 18), 'adult NPC seeds: ' + k);
    (p.factions || []).forEach(f => ok(G.W.factions[f], 'faction exists ' + f)); });
  ok(ids.filter(k => Object.keys(G.TR.M).some(m => G.TR.M[m].region === k)).length >= 9, 'local merchants in most places');
  ok(Object.keys(G.TR.M).filter(m => G.TR.M[m].region === 'belovodye').length >= 4, 'the river city has a real market');
  ok(Object.keys(G.TR.M).some(m => G.TR.M[m].region === 'zlotograd' && G.TR.M[m].fence), 'fence in the ruins');
  // ---------- 2. map graph ----------
  const N = G.MAP.NODES, seen = new Set(['velgrad']), q = ['velgrad']; while (q.length) { const c = q.shift(); G.MAP.roadsOf(c).forEach(r => { if (!seen.has(r.to)) { seen.add(r.to); q.push(r.to); } }); }
  ok(seen.size === Object.keys(N).length, 'every place is reachable by road');
  ok(Object.keys(N).every(k => N[k].x > 20 && N[k].x < 980 && N[k].y > 20 && N[k].y < 680 && G.MAP.PROV[N[k].prov]), 'map coordinates and provinces');
  ok(G.MAP.ROADS.every(r => N[r[0]] && N[r[1]] && r[2] > 0 && r[2] <= 3 && r[4] >= 1 && r[4] <= 5 && r[3]), 'roads have days, danger and names');
  let st = G.DM.newState(mk(), 57);
  ok(G.MAP.here(st) === 'velgrad' && G.MAP.known(st, 'capital') && !G.MAP.known(st, 'solvych') && !G.MAP.seen(st, 'solvych'), 'new game: known and unknown places');
  let rt = G.MAP.route(st, 'velgrad', 'capital'); ok(rt && rt.days === 2 && rt.legs.length === 2 && rt.legs[0].to === 'brodishche', 'route Вельград → Бродище → Аурель, 2 days');
  ok(!G.MAP.route(st, 'velgrad', 'solvych'), 'no route to an unknown, unseen place');
  ok(G.MAP.seen(st, 'mire') && G.MAP.route(st, 'velgrad', 'olkhovka').days === 0.5, 'half-day road to Ольховка');
  // ---------- 3. typed travel intent ----------
  ok(G.MAP.intent(st, 'Иду в Бродище') === 'brodishche', '«Иду в Бродище» → travel intent');
  ok(G.MAP.intent(st, 'Отправляюсь в столицу, в Аурель') === 'capital', 'travel to the capital by name');
  ok(G.MAP.intent(st, 'Как дойти до Бродища?') === null, 'a question goes to the master');
  ok(G.MAP.intent(st, 'Иду в Нижний город') === null, 'same-place district move is not map travel');
  ok(G.MAP.intent(st, 'Отправляюсь в Сольвыч') === null, 'unknown road → not intercepted');
  ok(G.MAP.intent(st, 'Смотрю на карту Бродища') === null, 'no movement verb → no travel');
  calls = 0; let r = await G.DM.player(st, 'Иду в Бродище', stub('НЕ ДОЛЖЕН ВЫЗЫВАТЬСЯ'));
  ok(r.travelAsk === 'brodishche' && st.travelAsk === 'brodishche' && calls === 0 && st.region === 'gate', 'typed travel asks for confirmation: no master call, no move');
  // ---------- 4. travel ----------
  st = G.DM.newState(mk(), 57); G.E.addItem(st.pc, 'rations', 3, true); const day0 = st.day, t0 = st.turn, rat0 = G.TV.rations(st.pc); const rr = G.rng; G.rng = () => 0.99; calls = 0;
  r = await G.TV.go(st, 'brodishche', stub('Тракт тянется вдоль реки, и к вечеру ты видишь паром Бродища, корчму и костры беженцев.'));
  ok(r.ok && st.region === 'brodishche' && G.MAP.visitedN(st, 'brodishche') && st.visited.brodishche, 'travel moves the hero (engine sets the region)');
  ok(st.day === day0 + 1 && G.TV.rations(st.pc) === rat0 - 1 && st.turn > t0 + 2, 'travel spends a day, a ration and turns');
  ok(st.history.some(h => /Движок уже переместил героя/.test(h.content) && /Бродище/.test(h.content)) && calls === 1, 'the master is told and narrates (one call)');
  ok(G.MAP.seen(st, 'belovodye') && !G.MAP.known(st, 'belovodye'), 'roads from a visited place show «?» places');
  ok(G.MAP.route(st, 'brodishche', 'belovodye'), 'a «?» place next door can be travelled to');
  r = await G.TV.go(st, 'belovodye', stub('Речная дорога выводит к цепи поперёк Белой и пристаням.')); ok(st.region === 'belovodye' && G.MAP.known(st, 'belovodye'), 'arriving reveals the place');
  ok(G.TR.here(st).length >= 4, 'merchants of the new city are here');
  G.rng = rr;
  // half day costs no ration; hunger
  st = G.DM.newState(mk(), 57); st.pc.inv = st.pc.inv.filter(i => i.id !== 'rations'); G.rng = () => 0.99;
  await G.TV.go(st, 'olkhovka', stub('Короткая дорога через пепелище.')); ok(st.region === 'olkhovka' && st.day === 1, 'half day: no ration, same day');
  const hp0 = st.pc.hp; await G.TV.go(st, 'medyanka', stub('Тракт тянется на восток к зелёным крышам Медянки.')); ok(st.region === 'medyanka' && st.pc.hp < hp0 && st.pc.hp >= 1 && st.log.some(l => /голод/.test(l.s)), 'no rations: hunger damage');
  G.rng = rr;
  // encounter: forced combat even if the master forgets [COMBAT]
  st = G.DM.newState(mk(), 57); combats = 0; G.rng = () => 0.0;
  r = await G.TV.go(st, 'mire', stub('Гать скрипит под ногами, туман сгущается.'));
  G.rng = rr; ok(r.ok && combats === 1 && r.travel.enc && r.travel.enc.length >= 1, 'road encounter starts a fight: ' + (r.travel && r.travel.enc));
  ok(r.travel.enc.reduce((a, k) => a + G.R.MONSTERS[k].xp, 0) <= G.P.xpBudget(1) * 1.2 + 1, 'encounter scaled to level');
  st = G.DM.newState(mk(), 57); for (let i = 0; i < 300; i++) { const e = G.TV.encounter(st, { from: 'krivoborye', to: 'ogneslav', days: 1, danger: 5 }); if (e) ok(e.every(k => !G.R.MONSTERS[k].boss), 'no boss on the road'); if (i > 5) break; }
  let hits = 0; for (let i = 0; i < 400; i++) if (G.TV.encounter(st, { from: 'velgrad', to: 'brodishche', days: 1, danger: 1 })) hits++; let hits5 = 0; for (let i = 0; i < 400; i++) if (G.TV.encounter(st, { from: 'krivoborye', to: 'ogneslav', days: 1, danger: 5 })) hits5++;
  ok(hits < hits5, 'dangerous roads meet more often: ' + hits + ' vs ' + hits5);
  st.pendingRoll = { b: { tag: 'CHECK', skill: 'stealth', dc: 12 }, branches: null, turn: 0 }; r = await G.TV.go(st, 'brodishche', stub('x')); ok(!r.ok && st.region === 'gate', 'no travel while a roll is pending');
  // failed master call: travel undone
  st = G.DM.newState(mk(), 57); r = await G.TV.go(st, 'brodishche', { llm: async () => ({ ok: false, error: 'HTTP 503' }), onCombat: async () => {}, autoRoll: true });
  ok(!r.ok && st.region === 'gate' && st.day === 1, 'master unreachable → the trip is not started');
  // ---------- 5. region tags ----------
  st = G.DM.newState(mk(), 57); st.region = 'lower'; st.milestones.m1_gate = 1;
  await G.DM.player(st, 'Иду в Ольховку через ворота', stub('Ты выходишь за ворота и шагаешь по тракту.\n[SCENE region=olkhovka]'));
  ok(st.region === 'lower' || st.travelAsk, 'master cannot move the hero to another place');
  st = G.DM.newState(mk(), 57); st.region = 'lower'; st.milestones.m1_gate = 1;
  await G.DM.player(st, 'Осматриваюсь', stub('Над крышами — дым. Ты бредёшь куда-то.\n[SCENE region=capital]')); ok(st.region === 'lower' && st.travelHint === 'capital', '[SCENE] into another place rejected → travel hint');
  st = G.DM.newState(mk(), 57); st.region = 'lower'; st.milestones.m1_gate = 1;
  await G.DM.player(st, 'Иду в Верхний город', stub('Ты поднимаешься по Соборной лестнице, и Верхний город встречает тебя запахом ладана.')); ok(st.region === 'upper', 'missed [SCENE] inside a place is inferred');
  st = G.DM.newState(mk(), 57); st.region = 'lower'; st.milestones.m1_gate = 1;
  await G.DM.player(st, 'Иду в Верхний город', stub('У лестницы в Верхний город стража не пускает оборванцев.')); ok(st.region === 'lower', 'no inference when the hero is stopped');
  st = G.DM.newState(mk(), 57);
  await G.DM.player(st, 'Иду в Нижний город', stub('Нижний город лежит за цепями, но Грета смотрит на тебя как на мясо.')); ok(st.region === 'gate', 'quarantine gate is not bypassed by inference');
  st = G.DM.newState(mk(), 57); await G.DM.player(st, 'Спрашиваю Грету о дальних местах', stub('Грета сплёвывает: «За Ауреллем — Сольвыч, соляные копи».\n[MAP reveal=solvych]\n[КАРТА Злотоград]'));
  ok(G.MAP.known(st, 'solvych') && G.MAP.known(st, 'zlotograd'), '[MAP reveal] opens places on the map');
  const ctx = G.PR.context(st); ok(/МЕСТО НА КАРТЕ: Вельград/.test(ctx) && /Дороги отсюда: [^\n]*Бродище \(1 дн\./.test(ctx) && /только движок по карте/.test(ctx), 'map context for the master');
  ok(!/Соседние регионы/.test(ctx) && /Районы этого же места/.test(G.W.slice(st)), 'slice lists only districts of the same place for [SCENE]');
  // ---------- 6. migration ----------
  const old = G.DM.newState(mk(), 57); delete old.map; delete old.venues; delete old.cast; old.region = 'olkhovka'; old.visited = { gate: 1, lower: 1, olkhovka: 1, mire: 1 };
  const mg = G.DM.migrate(JSON.parse(JSON.stringify(old))); ok(mg.map && G.MAP.here(mg) === 'olkhovka' && G.MAP.visitedN(mg, 'mire') && G.MAP.visitedN(mg, 'velgrad') && mg.venues && mg.cast, 'old save migrates: map, venues, cast');
  // ---------- 7. continuity: venues + NPCs ----------
  st = G.DM.newState(mk(), 57); st.region = 'lower'; st.milestones.m1_gate = 1;
  ok(G.CT.venueBy(st, 'velgrad', 'Висельный гусь') && st.cast[G.CT.key('Марта Беззубая')], 'canonical tavern and keeper seeded');
  await G.DM.player(st, 'Захожу в ближайший кабак', stub('Ты входишь в трактир «Ржавый крюк». Трактирщик Тихон, одноглазый и седой, протирает кружки.\n[NPC name="Тихон" role="трактирщик «Ржавого крюка»" look="одноглазый, седой" att="настороженно" fact="видел инквизиторов у колодца"]'));
  const rk = G.CT.venueBy(st, 'velgrad', 'Ржавый крюк'); ok(rk && rk.region === 'lower' && rk.keeper === G.CT.key('Тихон'), 'new tavern and its keeper registered');
  ok(st.cast[G.CT.key('Тихон')].facts.length === 1 && st.cast[G.CT.key('Тихон')].look === 'одноглазый, седой', 'NPC look and fact stored');
  await G.DM.player(st, 'Выхожу на улицу и осматриваюсь', stub('Дождь, крики, крысы. Улица пуста.'));
  await G.DM.player(st, 'Возвращаюсь в таверну', stub('Ты снова толкаешь дверь трактира «Висельный гусь». Марта Беззубая машет тебе из-за стойки.'));
  const lastDm = st.log.filter(l => l.t === 'dm').slice(-1)[0].s;
  ok(st.history.some(h => /уже известное место: трактир «Ржавый крюк»/.test(h.content) && /Тихон/.test(h.content)), 'return resolves to the stored venue and tells the master');
  ok(/«Ржавый крюк»/.test(lastDm) && !/Висельный гусь/.test(lastDm), 'a wrong venue name is overwritten on screen');
  ok(/Тихон/.test(st.engineNote) || !/Марта/.test(lastDm), 'wrong keeper flagged or replaced');
  await G.DM.player(st, 'Иду в Ржавый крюк', stub('Ты в «Ржавом крюке». Хозяйка Ганна вытирает стол.')); ok(G.CT.venueBy(st, 'velgrad', 'Ржавый крюк').keeper === G.CT.key('Тихон'), 'keeper is not replaced by a new name');
  // same-gender keeper swap is fixed on screen
  st = G.DM.newState(mk(), 57); st.region = 'lower'; st.milestones.m1_gate = 1;
  await G.DM.player(st, 'Захожу в корчму', stub('Ты заходишь в корчму «Сломанное весло». Хозяйка Дарина ставит кружку на стол.'));
  await G.DM.player(st, 'Ухожу на рынок', stub('Рынок пуст.')); await G.DM.player(st, 'Возвращаюсь обратно в корчму', stub('Корчма «Висельный гусь» гудит. Марта Беззубая подмигивает тебе.'));
  const d2 = st.log.filter(l => l.t === 'dm').slice(-1)[0].s; ok(/Сломанное весло/.test(d2) && /Дарина/.test(d2) && !/Марта/.test(d2), 'same-gender keeper swap corrected: ' + d2.slice(0, 80));
  // NPC registry keeps name and role across turns and saves
  st = G.DM.newState(mk(), 57); st.region = 'lower'; st.milestones.m1_gate = 1;
  await G.DM.player(st, 'Подхожу к кузнецу', stub('У горна стоит кузнец.\n[NPC name="Остромир" role="кузнец Нижнего города" look="рыжая борода" att="дружелюбно"]'));
  await G.DM.player(st, 'Спрашиваю про мечи', stub('Остромир пожимает плечами.\n[NPC name="Остромир" role="стражник" fact="мечи кончились неделю назад"]'));
  const om = st.cast[G.CT.key('Остромир')]; ok(om.role === 'кузнец Нижнего города' && om.facts[0] === 'мечи кончились неделю назад', 'role kept, facts added');
  const saved = JSON.parse(JSON.stringify(G.DM.snapshot(st))); const st2 = G.DM.migrate(saved); ok(st2.cast[G.CT.key('Остромир')].role === 'кузнец Нижнего города' && st2.cast[G.CT.key('Остромир')].name === 'Остромир', 'registry survives save/load');
  const cx2 = G.PR.context(st2); ok(/ЛЮДИ ЗДЕСЬ/.test(cx2) && /Остромир — кузнец Нижнего города/.test(cx2) && /мечи кончились/.test(cx2) && /подписывай именем говорящего/.test(cx2), 'present NPCs injected with role and facts');
  ok(/ЗАВЕДЕНИЯ ЭТОГО МЕСТА[^\n]*Висельный гусь/.test(cx2), 'venues injected');
  await G.DM.player(st, 'Иду в баню', stub('Ты входишь в баню.\n[VENUE name="Тёплый Ключ" kind=bath]')); ok(G.CT.list(st, 'velgrad').filter(v => v.name === 'Тёплый Ключ').length === 1, 'VENUE tag for a known venue does not duplicate');
  // ---------- 8. recap / notes leak ----------
  const leak = 'Ты отступаешь в переулок, сердце колотится.\n\nГерой отступил из схватки, получил рану и вернулся в Нижний город. Часы мора: 1/8. Угроза: заражённый сектор вокруг Собора.';
  let p = G.P.parse(leak); ok(/переулок/.test(p.prose) && !/Герой отступил|Часы мора|Угроза:/.test(p.prose), 'third-person recap stripped');
  p = G.P.parse('Туман сгущается.\nЧасы мора: 2/8\nУгроза: инквизиция у ворот'); ok(p.prose === 'Туман сгущается.', 'status lines stripped');
  p = G.P.parse('Ночь тиха.\n[SUMMARY]\nГерой пришёл к воротам, встретил Грету, заплатил десять золотых и прошёл в Нижний город, где его ждёт Тиша.\n[/SUMMARY]'); ok(p.prose === 'Ночь тиха.' && p.tags.some(t => t.tag === 'SUMMARY' && /Грету/.test(t.body)), 'block-form [SUMMARY] parsed, not shown');
  p = G.P.parse('Ночь тиха.\n[SUMMARY]\nГерой пришёл к воротам и встретил Грету'); ok(p.prose === 'Ночь тиха.', 'unclosed [SUMMARY] block hidden');
  p = G.P.parse('Угроза висит в воздухе, как запах гари. Ты идёшь дальше.'); ok(/Угроза висит/.test(p.prose), 'normal prose with «угроза» kept');
  st = G.DM.newState(mk(), 57); await G.DM.player(st, 'Отступаю', stub(leak)); ok(!/Часы мора|Герой отступил/.test(st.log.filter(l => l.t === 'dm').slice(-1)[0].s), 'recap never reaches the screen in a real turn');
  p = G.P.parse('[SUCCESS]Ты проскальзываешь мимо.\nГерой прошёл мимо стражи. Угроза: патруль.[/SUCCESS][FAIL]Тебя замечают.[/FAIL]'); ok(!/Герой|Угроза/.test(p.branches.ok.prose), 'recap stripped in branches too');
  // ---------- 9. dialogue agency ----------
  st = G.DM.newState(mk(), 57); st.lastInput = 'Подхожу к стойке';
  let g = G.AG.speechGuard(st, 'Тихон поднимает глаза. Ты говоришь: «Налей пива, и покрепче». Он наливает, не спрашивая.'); ok(!/Ты говоришь/.test(g) && /Тихон поднимает/.test(g) && /наливает/.test(g), 'master-written hero line removed');
  g = G.AG.speechGuard(st, '— Ну, бывай, — отвечаешь ты.\nТихон кивает.'); ok(!/отвечаешь ты/.test(g) && /Тихон кивает/.test(g), 'dash-style hero line removed');
  st.lastInput = 'Говорю: налей пива'; g = G.AG.speechGuard(st, 'Ты говоришь: «Налей пива». Тихон наливает.'); ok(/Ты говоришь/.test(g), 'kept when the player wrote speech');
  st.lastInput = 'Подхожу к стойке'; g = G.AG.speechGuard(st, 'Ты подходишь к стойке. Ты говоришь себе, что это плохая идея, но остаёшься.'); ok(/плохая идея/.test(g), 'inner monologue without a quote kept');
  st = G.DM.newState(mk(), 57); await G.DM.player(st, 'Подсаживаюсь к Тише', stub('Тиша косится на тебя. Ты обещаешь: «Я найду твою сестру». Мальчишка всхлипывает.')); ok(!/обещаешь/.test(st.log.filter(l => l.t === 'dm').slice(-1)[0].s) && (st.agency || []).some(a => /реплика за героя/.test(a.s)), 'no promises in the hero\'s mouth in a real turn');
  // ---------- 10. portraits ----------
  // v0.6.7: worn armour is drawn as it is — full mail covers the clothes and the arms — so the option sweep runs without armour
  const base = mk('fighter', 'm'); base.inv.forEach(it => { if ((G.R.ITEMS[it.id] || {}).kind === 'armor') { it.eq = false; delete it.slot; } }); const s0 = norm(G.AP.svg(base));
  ok(s0.length < 12000 && /<image [^>]*href="data:image\/png;base64,/.test(s0) && /image-rendering:pixelated/.test(s0), 'pixel portrait (PNG inside the SVG, crisp pixels), compact: ' + s0.length + ' chars');
  const armed = mk('fighter', 'm'), sA = norm(G.AP.svg(armed));
  G.AP.FIELDS.forEach(f => f.opts.forEach(o => { if (o[0] === base.look[f.k]) return; if (f.k === 'armorVis') { const ca = JSON.parse(JSON.stringify(armed)); ca.look[f.k] = o[0]; ok(norm(G.AP.svg(ca)) !== sA, 'option changes the portrait: ' + f.k + '=' + o[0]); return; } const c = JSON.parse(JSON.stringify(base)); c.look[f.k] = o[0]; if (f.k === 'clothes' && G.DR.isSpecial(o[0])) c.inv = (c.inv || []).concat([{ id: G.DR.BY[o[0]].item }]); ok(norm(G.AP.svg(c)) !== s0, 'option changes the portrait: ' + f.k + '=' + o[0]); }));
  const r0 = s => norm(G.AP.svg(Object.assign(JSON.parse(JSON.stringify(base)), s)));
  ok(r0({ race: 'elf' }) !== s0 && r0({ race: 'tiefling' }) !== r0({ race: 'elf' }) && /data-px="[^"]*\bhorns\b/.test(r0({ race: 'tiefling' })) && /data-px="[^"]*\bears\b/.test(r0({ race: 'elf' })), 'race changes ears / horns');
  ok(r0({ gender: 'f' }) !== s0 && r0({ cls: 'wizard' }) !== s0, 'gender and class (collar, background) change the portrait');
  ok(/width="30" height="39"/.test(G.AP.svg(base, { size: 30 })), 'header size');
  ok(G.AP.norm({ age: 12 }, 'm').age === 18, 'portraits are adults (age clamp 18+)');
  ok(G.AP.FIELDS.length >= 10 && /* v0.6.1.2 added fields */ G.AP.field('hairStyle').opts.some(o => o[0] === 'curly') && G.AP.field('face').opts.some(o => o[0] === 'moustache'), 'new options: curls, moustache');
  { // live-eval regression: the player names a new tavern, the master drifts to the canonical one
    const pc2 = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
    const s2 = G.DM.newState(pc2, 9); s2.region = 'lower'; s2.visited.lower = 1;
    await G.DM.player(s2, 'Захожу в трактир «Ржавый крюк» и спрашиваю трактирщика, как его зовут.', stub('Над дверью скрипит вывеска «Висельный гусь». Внутри пахнет пивом.\n[VENUE name="Ржавый крюк" kind=tavern keeper="старик"]'));
    const v2 = G.CT.venueBy(s2, 'velgrad', 'Ржавый крюк');
    ok(v2 && v2.kind === 'tavern' && v2.region === 'lower', 'a tavern the player names is registered at once');
    ok(s2.history.some(h => /сам назвал новое место: трактир «Ржавый крюк»/.test(h.content) && /НЕ «Висельный гусь»/.test(h.content) && /Марта Беззубая здесь не работает/.test(h.content)), 'the master is told it is not the canonical tavern');
    const d3 = s2.log.filter(l => l.t === 'dm').slice(-1)[0].s; ok(/Ржавый крюк/.test(d3) && !/Висельный гусь/.test(d3), 'the canonical name is overwritten with the player\'s venue: ' + d3.slice(0, 60));
    ok(!v2.keeper, 'a lowercase keeper ("старик") is not registered as a name');
  }
  console.log(bad ? 'V057 FAILED ' + bad + '/' + n : 'V057 OK ' + n); process.exit(bad ? 1 : 0);
})();
