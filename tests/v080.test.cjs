// v0.8.0: every town has its own people (G.FK) and the hero can build a court (G.RL).
// Townsfolk: the roster (unique first names across the land, adults only, no clash with the world's named people, stable across
// save/load, old saves get one without the names already used), the master's context (residents, secrets for the master only,
// free names), renaming a newcomer who takes a name already worn (prose in all cases, tags, the engine note, sticky on later turns),
// a keeper, an unmet resident renamed instead, a local resident met by name, canonical names on [NPC], alias / gender guards,
// conversation cards, hideout hires with free names, residents counted as adults.
// Court: founding, who may serve (child, dead, unmet, faction head, the hero), asking, appointing, moving, dismissing, gifts once a
// day, the days (income, wages, unpaid leaving, orders, events), vassal / sect / hideout posts, the [POST] / [REALM] tags, the
// context block and the backup prompt, save sanitising.
// Usage: node tests/v080.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const FK = G.FK, RL = G.RL, FW = G.FW, DK = G.DK, HO = G.HO;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const cls = 'fighter'; const pc = G.E.newChar({ name: o.name || 'Лиэль', race: 'elf', cls, bg: 'convict', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, o.seed || 7); if (o.node) st.region = G.MAP.NODES[o.node].entry; if (o.gold != null) st.pc.gold = o.gold; return st; };
const turn = (st, raw, prose) => { const p = G.P.parse((prose || 'Проза хода.') + '\n' + (raw || '')); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); st.log.push({ t: 'dm', s: p.prose, chips: ch }); G.NP.scan(st, v, p.prose); return { v, ch, p }; };
const say = async (st, input, reply) => { const real = G.LLM.chat; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); try { await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); } finally { G.LLM.chat = real; } return st.log.filter(l => l.t === 'dm').slice(-1)[0].s; };
const meet = (st, p) => { FK.touch(st, p); G.NP.markMet(st, p.n, p.r); };
const SEC = (st) => st.folk.p.map(p => p.s).filter(Boolean);

(async () => {
// ---------------------------------------------------------------- 1. the roster
{
  const st = mk(), f = st.folk;
  ok(f && Array.isArray(f.p) && f.p.length >= 80, 'a roster for the whole land: ' + (f && f.p.length));
  const firsts = f.p.map(p => p.f); ok(new Set(firsts).size === firsts.length, 'no first name repeats anywhere');
  ok(f.p.every(p => p.a >= 18), 'every resident is an adult with an age: min ' + Math.min(...f.p.map(p => p.a)));
  ok(f.p.every(p => p.g === 'm' || p.g === 'f'), 'every resident has a gender');
  ok(f.p.every(p => p.n && p.r && p.lk && p.v && p.ch && p.w && p.s && p.h), 'each has a name, trade, look, voice, character, want, secret, trouble');
  const world = Object.keys(G.W.npcs).map(k => FK.first(G.W.npcs[k].name)).filter(Boolean);
  ok(firsts.every(x => world.indexOf(x) < 0), 'no resident shares a first name with a named world NPC');
  const by = {}; f.p.forEach(p => { (by[p.node] = by[p.node] || []).push(p); });
  const towns = Object.keys(G.MAP.NODES).filter(k => /^(city|town|village|capital|monastery)$/.test(G.MAP.NODES[k].type));
  ok(towns.every(k => (by[k] || []).length >= 3), 'every settlement has its own people: ' + towns.filter(k => !(by[k] || []).length).join(','));
  ok((by.velgrad || []).length >= 10, 'Вельград is the busiest: ' + (by.velgrad || []).length);
  Object.keys(by).forEach(k => { const s = by[k].map(p => p.s), h = by[k].map(p => p.h); if (new Set(s).size !== s.length || new Set(h).size !== h.length) ok(false, k + ': secrets/troubles repeat within a town'); });
  ok(Object.keys(by).every(k => new Set(by[k].map(p => p.n)).size === by[k].length), 'no two neighbours share a full name');
  ok(f.p.filter(p => p.k).every(p => FK.byId(st, p.k.to)), 'ties point to real residents');
  const st2 = mk(); ok(JSON.stringify(st2.folk.p.map(p => p.n)) === JSON.stringify(f.p.map(p => p.n)), 'same seed and hero → the same people');
  const st3 = mk({ name: 'Тарас' }); ok(JSON.stringify(st3.folk.p.map(p => p.n)) !== JSON.stringify(f.p.map(p => p.n)), 'another hero → other people');
  // save / load
  const raw = JSON.stringify(st); ok(raw.indexOf('"_m"') < 0 && raw.indexOf('"_n"') < 0, 'the index is not saved');
  const back = G.DM.migrate(JSON.parse(raw)); ok(back.folk.p.length === f.p.length && back.folk.p[5].n === f.p[5].n && FK.byFirst(back, f.p[5].f), 'save/load keeps the people and their index');
  // an old save without residents: names already used are kept out
  const old = JSON.parse(raw); delete old.folk; const taken = f.p[0].f; old.minor = { [taken + ' Рябая']: { note: 'торговка', rel: 1, age: 40, g: f.p[0].g } };
  const mig = G.DM.migrate(old); ok(mig.folk && mig.folk.p.length >= 80, 'an old save gets residents');
  ok(!mig.folk.p.some(p => p.f === taken), 'a name already used in the old save is not handed to a resident: ' + taken);
  const fl = FK.freeList(st, 'velgrad', 4), fa = fl.f.concat(fl.m); ok(fl.f.length === 4 && fl.m.length === 4 && fa.every(x => FK.isFree(st, x)) && fa.every(x => firsts.indexOf(FK.first(x)) < 0), 'free names are really free: ' + fa.join(','));
}
// ---------------------------------------------------------------- 2. the master's context
{
  const st = mk(), ctx = G.PR.context(st), here = FK.here(st);
  ok(ctx.indexOf('ЖИТЕЛИ — ') >= 0 && ctx.indexOf('СВОБОДНЫЕ ИМЕНА') >= 0, 'context: residents and free names');
  ok(ctx.indexOf('ЖИТЕЛИ — ') < ctx.indexOf('=== КОНЕЦ КОНТЕКСТА'), 'the residents block sits inside the context');
  ok(here.length >= 5 && here.every(p => ctx.indexOf(p.n) >= 0), 'every local resident is named for the master');
  ok(/Тайна \(только для тебя\)/.test(ctx), 'secrets are marked for the master only');
  ok(G.PR.SYSTEM.indexOf('## ЖИТЕЛИ И ИМЕНА') >= 0 && G.PR.SYSTEM.indexOf('## ДВОР ГЕРОЯ') >= 0, 'SYSTEM documents residents and the court');
  ok(!/летописец/i.test(G.PR.SYSTEM) && !/летописец/i.test(ctx), 'no «летописец» in SYSTEM or the context (the summary trigger)');
  const far = st.folk.p.find(p => p.node === 'kurya'); ok(far && ctx.indexOf(far.n) < 0, 'people of other towns are not listed here');
  const lite = FK.lite(st); ok(lite.length <= 330 && lite.indexOf(here[0].n) >= 0, 'the short block for the backup prompt: ' + lite.length);
}
// ---------------------------------------------------------------- 3. renaming a newcomer who takes a worn name
{
  let st = mk({ node: 'solvych' });
  const marta = G.W.npcs.marta; ok(marta && FK.first(marta.name) === 'Марта', 'Марта is a named world NPC');
  let out = await say(st, 'иду к реке', 'Прачка Марта полощет бельё у мостков. — Чего тебе, путница? — спрашивает Марта. Ты протягиваешь Марте монету, и Марту это смягчает.\n[NPC name="Марта" role="прачка" age=34 g=f]');
  const nm = Object.keys(st.minor).find(k => /прачк/.test(st.minor[k].note || ''));
  ok(nm && FK.first(nm) !== 'Марта', 'the washerwoman got a new name: ' + nm);
  ok(out.indexOf('Марта') < 0 && out.indexOf('Марте') < 0 && out.indexOf('Марту') < 0, 'all case forms replaced in the prose: ' + out.slice(0, 160));
  const F = FK.first(nm || 'x'), forms = FK.forms(F); ok(out.indexOf(forms[2]) >= 0 && out.indexOf(forms[3]) >= 0, 'the new name is declined (' + forms[2] + ', ' + forms[3] + ')');
  ok(/ИМЯ: «Марта» уже носит/.test(st.engineNote || ''), 'the master is told why (engine note)');
  ok(st.history.slice(-1)[0].content.indexOf('name="Марта"') < 0, 'history keeps the renamed tag');
  ok(st.minor[nm] && st.minor[nm].age === 34 && st.minor[nm].g === 'f', 'the new person keeps age and gender');
  ok(!st.log.some(l => l.t !== 'user' && /ИМЯ:/.test(l.s || '')), 'the engine note is not shown to the player');
  out = await say(st, 'спрашиваю про реку', '— Река тут злая, — вздыхает Марта.');
  ok(out.indexOf(F) >= 0 && out.indexOf('Марта') < 0, 'sticky: a later turn says the same new name: ' + out);
  // a keeper named in passing
  st = mk({ node: 'brodishche' });
  out = await say(st, 'захожу в корчму', 'Трактирщица Марта наливает тебе эля и вытирает руки о передник. — Пей, — говорит она.');
  ok(out.indexOf('Марта') < 0 && /Трактирщица [А-ЯЁ]/.test(out), 'a keeper with a worn name is renamed: ' + out.slice(0, 80));
  // a newcomer taking an unmet far resident's name: the resident is renamed instead
  st = mk(); const far = st.folk.p.find(p => p.node === 'kurya'), was = far.n, ff = far.f;
  out = await say(st, 'осматриваюсь', 'У ворот стоит ' + ff + ' Кривая, торговка пирогами. — Пирожки! — кричит ' + ff + ' Кривая.\n[NPC name="' + ff + ' Кривая" role="торговка пирогами" age=40 g=' + far.g + ']');
  ok(out.indexOf(ff + ' Кривая') >= 0 && st.minor[ff + ' Кривая'], 'the newcomer keeps the name the master gave');
  ok(far.n !== was && FK.first(far.n) !== ff && FK.byFirst(st, FK.first(far.n)) === far, 'the unmet far resident got a new name: ' + was + ' → ' + far.n);
  ok(new Set(st.folk.p.map(p => p.f)).size === st.folk.p.length, 'names stay unique after the swap');
  // a met resident keeps the name: the newcomer is renamed
  st = mk(); const far2 = st.folk.p.find(p => p.node === 'kurya'); meet(st, far2); const was2 = far2.n;
  out = await say(st, 'осматриваюсь', 'У ворот стоит ' + far2.f + ' Кривая, торговка пирогами.\n[NPC name="' + far2.f + ' Кривая" role="торговка пирогами" age=40 g=' + far2.g + ']');
  ok(far2.n === was2 && out.indexOf(far2.f + ' Кривая') < 0, 'a met resident keeps the name; the newcomer is renamed: ' + out.slice(0, 80));
}
// ---------------------------------------------------------------- 4. meeting a local resident by name
{
  const st = mk(), loc = FK.here(st)[0];
  ok(!FK.met(st, loc), 'not met yet');
  const out = await say(st, 'осматриваюсь', 'Мимо проходит ' + loc.f + '. — Чего уставилась? — бросает ' + loc.f + ' и сплёвывает.');
  ok(out.indexOf(loc.f) >= 0, 'a local resident is not renamed');
  ok(FK.met(st, loc), 'named in a scene → met');
  ok(st.minor[loc.n] && st.minor[loc.n].age === loc.a && st.minor[loc.n].g === loc.g, 'the acquaintance record carries the full name, age and gender');
  ok(G.NP.known(st).some(e => e.name === loc.n), 'the resident is in «Знакомые»');
  ok(G.NP.alias(loc.f) === G.NP.alias(loc.n), 'the first name is an alias of the resident');
  ok(G.NP.genderOf(st, { name: loc.f }).g === loc.g, 'gender of the first name comes from the resident');
  const card = G.DLG.card ? G.DLG.card(st, { name: loc.n }) : null;
  ok(!card || (JSON.stringify(card).indexOf(loc.v) >= 0 || JSON.stringify(card).indexOf(loc.ch) >= 0), 'the conversation card knows the voice / character');
  const t = G.P.target({ npc: loc.f }, null, st); ok(!t || t.adult !== false, 'a resident is an adult target');
  // a minor that names a local resident is folded into them
  const loc2 = FK.here(st)[1]; const r = turn(st, '[NPC name="' + loc2.f + '" role="' + loc2.r + '"]', loc2.f + ' кивает тебе.');
  ok(!st.minor[loc2.f] && (st.minor[loc2.n] || FK.met(st, loc2)), '[NPC] with a resident\'s first name → that resident: ' + Object.keys(st.minor).join(','));
  ok(!r.v.rejected.some(x => /ИМЯ:/.test(x)), 'no rename for the resident themself');
  // an independent minor record keeps its own gender (the guard)
  st.minor['Ольга Седая'] = { note: 'знахарка', rel: 0, age: 60, g: 'f' };
  ok(G.NP.genderOf(st, { name: 'Ольга Седая' }).g === 'f', 'an independent acquaintance is not mapped onto a resident');
}
// ---------------------------------------------------------------- 5. the hideout hires free names
{
  const st = mk({ gold: 3000 }); st.region = 'gate'; const r = HO.found(st, 'cellar', 'Нора'); ok(r.ok, 'hideout founded');
  st.ho.gold = 500; const names = [];
  ['guard', 'cook', 'smith', 'healer'].forEach(k => { const h = HO.hire(st, k); if (h.ok) names.push(h.w.name); });
  ok(names.length >= 1, 'hired: ' + names.join(', '));
  ok(names.every(x => !st.folk.p.some(p => p.f === FK.first(x)) && !Object.keys(G.W.npcs).some(k => FK.first(G.W.npcs[k].name) === FK.first(x))), 'hired workers get names nobody wears');
  ok(Array.isArray(HO.NAMES.m) && HO.NAMES.m.length > 4, 'the stock name list is restored after hiring');
}
// ---------------------------------------------------------------- 6. founding the court
{
  let st = mk({ gold: 10 });
  ok(RL.slots(st).length === 0, 'no posts before founding');
  ok(/нужно 30 зол/.test(RL.found(st, 'Серая Роза', 'order').why), 'founding costs 30 gold');
  st.pc.gold = 100; st.region = G.MAP.NODES.kurgan ? G.MAP.NODES.kurgan.entry : st.region;
  if (G.MAP.NODES.kurgan && /^(ruins|wilds)$/.test(G.MAP.NODES.kurgan.type)) ok(/в глуши/.test(RL.found(st, 'Серая Роза', 'order').why || ''), 'not in the wilds');
  st = mk({ gold: 100 });
  ok(!RL.found(st, 'аб', 'order').ok, 'a name needs three letters');
  const r = RL.found(st, '«Серая <b>Роза</b>»', 'guild'); ok(r.ok && st.pc.gold === 70, 'founded for 30 gold');
  const R = RL.get(st); ok(R.name.indexOf('«') < 0 && R.kind === 'guild' && R.seat === G.MAP.here(st) && R.members === 3 && R.gold === 15, 'the court: ' + JSON.stringify({ n: R.name, k: R.kind, m: R.members, g: R.gold }));
  ok(RL.slots(st).filter(k => k.indexOf('own.') === 0).length === 10, 'ten posts of one\'s own');
  ok(!RL.found(st, 'Второе', 'order').ok, 'only one court');
  ok(st.history.slice(-1)[0].content.indexOf('[ДВИЖОК] Герой основал') === 0, 'the master hears of it');
  ok(RL.title('own.treasurer', 'f') === 'Казначей' && RL.title('own.scribe', 'f') === 'Хронистка' && RL.title('own.scribe', 'm') === 'Хронист', 'titles by gender');
  ok(RL.postKey(st, 'казначей') === 'own.treasurer' && RL.postKey(st, 'Хронистка') === 'own.scribe' && RL.postKey(st, 'marshal') === 'own.marshal', 'post names in Russian and English resolve');
}
// ---------------------------------------------------------------- 7. who may serve, asking, appointing
{
  const st = mk({ gold: 100 }); RL.found(st, 'Серая Роза', 'order');
  const loc = FK.here(st); loc.slice(0, 5).forEach(p => meet(st, p));
  ok(/не знаком/.test(RL.who(st, FK.here(st)[6].n).why), 'an unmet resident cannot be asked');
  ok(/взрослых/.test(RL.who(st, 'Тиша').why || ''), 'a child is never appointed');
  ok(/сам герой/.test(RL.who(st, st.pc.name).why || ''), 'not the hero');
  const ppl = loc.slice(0, 5).map(p => RL.who(st, p.n));
  ok(ppl.every(P => P && P.res && P.adult && !P.why), 'met residents can be asked');
  ok(ppl.every(P => RL.comp(st, P, 'own.marshal') >= 0 && RL.comp(st, P, 'own.marshal') <= 3), 'competence 0–3');
  const soldier = loc.slice(0, 5).find(p => /солдат|страж|наёмн/.test(p.r));
  if (soldier) ok(RL.comp(st, RL.who(st, soldier.n), 'own.marshal') >= 2, 'a soldier is good as marshal: ' + soldier.r);
  // a cold stranger refuses, a friend accepts
  const P0 = loc[0]; st.minor[P0.n].rel = -4;
  let a = RL.appoint(st, P0.n, 'own.deputy'); ok(!a.ok && a.refused && /не доверяет/.test(a.why), 'a hostile person refuses: ' + a.why);
  ok(RL.get(st).news.some(x => /отказал/.test(x.s)), 'the refusal is court news');
  st.minor[P0.n].rel = 3; a = RL.appoint(st, P0.n, 'own.deputy'); ok(a.ok && RL.holder(st, 'own.deputy').name === P0.n, 'a friend takes the post');
  ok(P0.post && /Заместител/.test(P0.post), 'the resident remembers the post');
  ok(st.history.slice(-1)[0].content.indexOf('[ДВИЖОК] Герой назначил ' + P0.n) === 0, 'the master hears of the appointment');
  ok(RL.postOf(st, P0.f) === 'own.deputy', 'the post is found by the first name too');
  a = RL.appoint(st, P0.n, 'own.marshal'); ok(!a.ok && /уже служит/.test(a.why), 'one post per person');
  a = RL.appoint(st, P0.n, 'own.marshal', { move: true }); ok(a.ok && !RL.holder(st, 'own.deputy') && RL.holder(st, 'own.marshal').name === P0.n, 'moving to another post');
  const P1 = loc[1]; st.minor[P1.n].rel = 4; a = RL.appoint(st, P1.n, 'own.marshal'); ok(a.ok && RL.holder(st, 'own.marshal').name === P1.n && !RL.postOf(st, P0.n), 'a new holder replaces the old one');
  a = RL.dismiss(st, 'own.marshal'); ok(a.ok && !RL.holder(st, 'own.marshal') && !P1.post, 'dismissal frees the post');
  ok(!RL.dismiss(st, 'own.marshal').ok, 'nothing to dismiss twice');
  // a world NPC: the head of a free faction refuses; the dead cannot serve
  const head = FW.head && FW.IDS.map(f => FW.head(f)).find(h => h && G.W.npcs[h.id]);
  if (head) { G.NP.markMet(st, G.W.npcs[head.id].name, ''); st.met = st.met || {}; st.met[head.id] = 1; ok(/глава/.test(RL.who(st, G.W.npcs[head.id].name).why || ''), 'a faction head serves only their own cause: ' + G.W.npcs[head.id].name); }
  const P2 = loc[2]; st.minor[P2.n].rel = 5; RL.appoint(st, P2.n, 'own.treasurer', { tag: true });
  G.DT.mark ? G.DT.mark(st, P2.n) : (st.dead = st.dead || {}, st.dead[G.NP.alias(P2.n)] = { name: P2.n, d: st.day });
  if (G.DT.find(st, P2.n)) { RL.clean(st, []); ok(!RL.holder(st, 'own.treasurer'), 'the dead leave their post'); ok(/мёртв|мертва/.test(RL.who(st, P2.n).why), 'the dead cannot be appointed'); }
}
// ---------------------------------------------------------------- 8. gifts
{
  const st = mk({ gold: 200 }), loc = FK.here(st); meet(st, loc[0]); meet(st, loc[1]);
  const r0 = RL.rel(st, RL.who(st, loc[0].n)).rel;
  let g = RL.gift(st, loc[0].n, { gold: 30 }); ok(g.ok && g.d >= 2 && st.pc.gold === 170, 'a gift of 30 gold: ' + g.say);
  ok(RL.rel(st, RL.who(st, loc[0].n)).rel === r0 + g.d, 'the relation rises by the gift');
  ok(/отношение теперь/.test(g.say), 'the message says the new relation');
  g = RL.gift(st, loc[0].n, { gold: 30 }); ok(!g.ok && /уже получил/.test(g.why) && st.pc.gold === 170, 'one gift a day per person');
  st.day = 2; g = RL.gift(st, loc[0].n, { gold: 1 }); ok(g.ok, 'the next day — again');
  ok(st.history.slice(-1)[0].content.indexOf('[ДВИЖОК] Герой подарил') === 0, 'the master hears of the gift');
  const far = st.folk.p.find(p => p.node === 'kurya'); meet(st, far); g = RL.gift(st, far.n, { gold: 5 }); ok(!g.ok && /не здесь/.test(g.why), 'gifts only in person');
  const it = G.E.addItem ? (G.E.addItem(st.pc, 'potion_heal', 1), st.pc.inv.findIndex(x => x && !x.eq && !x.quest)) : -1;
  if (it >= 0) { const n0 = st.pc.inv.length; g = RL.gift(st, loc[1].n, { idx: it }); ok(g.ok, 'an item as a gift: ' + (g.say || g.why)); }
  ok(!RL.gift(st, 'Тиша', { gold: 5 }).ok, 'no gifts to a child through the court');
}
// ---------------------------------------------------------------- 9. the days
{
  const st = mk({ gold: 500 }); RL.found(st, 'Серая Роза', 'company'); const R = RL.get(st);
  const loc = FK.here(st); loc.slice(0, 4).forEach(p => { meet(st, p); st.minor[p.n].rel = 5; });
  RL.appoint(st, loc[0].n, 'own.treasurer'); RL.appoint(st, loc[1].n, 'own.recruiter');
  ok(RL.wages(st) === RL.def('own.treasurer').pay + RL.def('own.recruiter').pay, 'wages are the sum of the posts');
  ok(RL.income(st) >= 1, 'income: ' + RL.income(st));
  RL.give(st, 100); ok(R.gold === 115 && st.pc.gold === 370, 'gold into the treasury');
  ok(RL.setOrder(st, 'recruit').ok && R.ord === 'recruit', 'the order: recruit');
  ok(!RL.setOrder(st, 'nonsense').ok, 'an unknown order is refused');
  const m0 = R.members; for (let d = 2; d <= 9; d++) { st.day = d; G.DM.tick(st); }
  ok(R.members > m0, 'recruiting adds people: ' + m0 + ' → ' + R.members);
  ok(RL.holder(st, 'own.treasurer') && RL.holder(st, 'own.treasurer').unpaid === 0, 'paid officers stay');
  // the treasury runs dry: officers leave after five unpaid days
  RL.give(st, -R.gold); R.ord = 'rest'; R.members = 1; RL.dismiss(st, 'own.treasurer'); RL.dismiss(st, 'own.recruiter'); RL.appoint(st, loc[2].n, 'own.deputy'); RL.appoint(st, loc[3].n, 'own.marshal'); ok(RL.holder(st, 'own.deputy') && RL.holder(st, 'own.marshal'), 'two costly officers'); for (let d = 10; d <= 20; d++) { st.day = d; G.DM.tick(st); }
  ok(!RL.holder(st, 'own.deputy') && !RL.holder(st, 'own.marshal'), 'unpaid officers leave (five days at most)');
  ok(R.news.some(x => /без жалованья|сбежал|пропало/.test(x.s)) || R.log.some(x => /снят|ушёл|ушла/.test(x.s)), 'leaving is news');
  ok(R.log.length <= 40 && R.news.length <= 12, 'logs are capped: ' + R.log.length + '/' + R.news.length);
  // a sync after a long absence is bounded
  st.day = 200; const t0 = Date.now(); G.DM.tick(st); ok(R.last === 200 && Date.now() - t0 < 1000, 'a long gap is processed in bounded time');
}
// ---------------------------------------------------------------- 10. vassal, sect and hideout posts
{
  const st = mk({ gold: 3000 }); const f = 'silent';
  turn(st, '[FACTION id=silent op=blow at=head]'); turn(st, '[FACTION id=silent op=submit]');
  ok(FW.status(st, f) === 'vassal', 'Молчальники subdued');
  ok(RL.slots(st).indexOf('vas.' + f + '.governor') >= 0 && RL.slots(st).indexOf('vas.' + f + '.collector') >= 0, 'a vassal faction opens governor and collector posts');
  const loc = FK.here(st); meet(st, loc[0]); st.minor[loc[0].n].rel = 6;
  const a = RL.appoint(st, loc[0].n, 'vas.' + f + '.governor'); ok(a.ok, 'a governor appointed: ' + (a.why || ''));
  const g0 = st.pc.gold; for (let d = 2; d <= 7; d++) { st.day = d; G.DM.tick(st); }
  ok(st.pc.gold > g0, 'tribute flows (no court of one\'s own → to the hero): ' + g0 + ' → ' + st.pc.gold);
  turn(st, '[FACTION id=silent op=war]'); RL.sync(st, []); st.day = 8; G.DM.tick(st);
  ok(!RL.holder(st, 'vas.' + f + '.governor'), 'the post goes when the faction is no longer subdued');
  // the hideout
  st.region = 'gate'; HO.found(st, 'cellar', 'Нора'); ok(RL.slots(st).indexOf('home.steward') >= 0 && RL.slots(st).indexOf('home.guardcap') >= 0, 'the hideout opens a steward and a guard captain');
  // a sect led
  if (DK && DK.sect(st, 'mother')) { DK.sect(st, 'mother').st = 'led'; ok(RL.slots(st).some(k => k.indexOf('sect.mother.') === 0), 'a led sect opens its posts'); }
}
// ---------------------------------------------------------------- 11. the master's tags
{
  const st = mk({ gold: 100 }), loc = FK.here(st); loc.slice(0, 3).forEach(p => meet(st, p));
  let r = turn(st, '[REALM op=found name="Братство Пепла" kind=brotherhood]'); ok(RL.get(st) && RL.get(st).name === 'Братство Пепла' && RL.get(st).kind === 'brotherhood' && st.pc.gold === 100, '[REALM op=found] founds for free (story)');
  r = turn(st, '[POST npc="' + loc[0].n + '" post=казначей]'); ok(RL.holder(st, 'own.treasurer') && RL.holder(st, 'own.treasurer').name === loc[0].n && r.ch.some(c => /🏛/.test(c)), '[POST] appoints');
  r = turn(st, '[POST npc="' + loc[1].f + '" post="тайных дел мастер"]'); ok(RL.holder(st, 'own.spymaster') && RL.holder(st, 'own.spymaster').name === loc[1].n, '[POST] by first name and a Russian post name');
  r = turn(st, '[POST npc="' + loc[0].n + '" loyalty=+2]'); ok(RL.holder(st, 'own.treasurer').loy >= 6, '[POST loyalty=]');
  r = turn(st, '[POST fire="' + loc[0].n + '"]'); ok(!RL.holder(st, 'own.treasurer'), '[POST fire=]');
  r = turn(st, '[POST fire="Никто Никтович"]'); ok(r.v.rejected.some(x => /POST/.test(x)), 'firing a stranger is rejected');
  r = turn(st, '[POST npc="Тиша" post=казначей]'); ok(!RL.holder(st, 'own.treasurer') && r.v.rejected.some(x => /взрослых/.test(x)), 'a child is rejected by the tag too');
  r = turn(st, '[POST npc="' + loc[2].n + '" post=император]'); ok(r.v.rejected.length > 0, 'an unknown post is rejected');
  const m0 = RL.get(st).members; r = turn(st, '[REALM members=+2 infl=+3 gold=+5]'); ok(RL.get(st).members === m0 + 2 && RL.get(st).infl === 5, '[REALM] adjusts');
  r = turn(st, '[REALM members=+500 gold=+99999]'); ok(RL.get(st).members <= m0 + 2 + 20 && RL.get(st).gold < 99999, '[REALM] adjustments are bounded');
}
// ---------------------------------------------------------------- 12. the context, the backup prompt, saves
{
  const st = mk({ gold: 100 }); RL.found(st, 'Серая Роза', 'order'); const loc = FK.here(st); meet(st, loc[0]); st.minor[loc[0].n].rel = 5; RL.appoint(st, loc[0].n, 'own.deputy');
  for (let i = 0; i < 60; i++) st.history.push({ role: 'user', content: 'Игрок: ход ' + i + ' ' + 'слово '.repeat(40) }, { role: 'assistant', content: 'Мастер: ответ ' + i + ' ' + 'текст '.repeat(120) });
  const ctx = G.PR.context(st); ok(ctx.indexOf('ДВОР ГЕРОЯ') >= 0 && ctx.indexOf('Серая Роза') >= 0 && ctx.indexOf(loc[0].n) >= 0, 'the court block in the context');
  const lite = G.PR.buildLite(st, 'Игрок: дальше'); const all = lite.map(m => m.content).join('\n');
  ok(all.length <= 15200, 'the backup prompt stays within its cap: ' + all.length);
  ok(all.indexOf('ДВОР:') >= 0 && all.indexOf('Здесь живут') >= 0, 'the backup prompt keeps the court and residents');
  ok(all.indexOf('ответ 59') >= 0, 'the backup prompt still holds the latest turn');
  // secrets never reach the player's log
  const secrets = SEC(st); ok(!st.log.some(l => secrets.some(s => String(l.s || '').indexOf(s) >= 0)), 'no resident secret in the player log');
  // a tampered save is sanitised
  const raw = JSON.parse(JSON.stringify(st)); raw.realm.posts['own.deputy'].name = '<img src=x onerror=alert(1)>'; raw.realm.posts['bogus.key'] = { name: 'X' }; raw.realm.gold = 'много'; raw.realm.members = -5;
  const back = G.DM.migrate(raw); const B = RL.get(back);
  ok(!back.realm.posts['bogus.key'], 'unknown post keys dropped');
  ok(typeof B.gold === 'number' && B.gold >= 0 && B.members >= 1, 'numbers sanitised: ' + B.gold + '/' + B.members);
  ok(!/[<>]/.test(JSON.stringify(back.realm)), 'no markup survives in the court');
}

console.log('V080 checks', n, 'failed', bad);
if (bad) { console.log('V080 FAILED'); process.exit(1); } console.log('V080 OK');
})().catch(e => { console.error(e); process.exit(1); });
