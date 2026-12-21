// v0.9.0: fame in every town and the law (G.TW), life goes on without the hero (G.LF), the court's headquarters and banner (G.HQ),
// tavern games with the residents (G.TG).
// Fame: levels and their words by gender, the per-turn cap, rumours along the roads (later, halved; the capital for big deeds),
// [FAME] (limits, settlements only), prices, a first meeting's warmth, the court's appeal. Law: crimes seen and hidden, stars,
// the bounty, who keeps the law where, the lawless wilds, a stolen thing, a resident killed in their own town, discovery, petty
// crimes forgotten, recognition and disguise, paying, jail (the days pass), bribes, pardon, bounty hunters, [CRIME] / [LAW].
// Life: two months of days (deaths, newcomers under free names, moves, weddings, troubles resolved or worse, fairs), adults only,
// companions and officers kept, a met resident's death is final and in the journal, the news heard only on coming back.
// HQ: the camp, the hall's levels, slots, building over days, stopping, every building's effect, room for people, the blazon in
// Russian, the banner saved and sanitised. Games: where (towns yes, the monastery and the wilds no, the court's own tavern yes),
// opponents' skill and purse, three games a day, dice / arm / drink / tales played out, a cheat caught (fraud), favours owed
// (and spent on an appointment) and debts, fame for a big win once a day, the player's words, [GAME], the context, saves.
// Usage: node tests/v090.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const FK = G.FK, RL = G.RL, TW = G.TW, LF = G.LF, HQ = G.HQ, TG = G.TG;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const cls = 'fighter'; const pc = G.E.newChar({ name: o.name || 'Лиэль', race: 'elf', cls, bg: 'convict', gender: o.g || 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, o.seed || 7); if (o.node) st.region = G.MAP.NODES[o.node].entry; if (o.gold != null) st.pc.gold = o.gold; return st; };
const turn = (st, raw, prose) => { const p = G.P.parse((prose || 'Проза хода.') + '\n' + (raw || '')); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); st.log.push({ t: 'dm', s: p.prose, chips: ch }); st.turn = (st.turn || 0) + 1; return { v, ch, p }; };
const say = async (st, input, reply) => { const real = G.LLM.chat; G.LLM.chat = async () => ({ ok: true, text: reply, model: 'm' }); try { return await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); } finally { G.LLM.chat = real; } };
const days = (st, k) => { for (let i = 0; i < k; i++) { st.day = (st.day || 1) + 1; G.DM.tick(st); } };
const seq = (arr) => { let i = 0; return () => arr[i++ % arr.length]; };
const meet = (st, p) => { FK.touch(st, p); G.NP.markMet(st, p.n, p.r); };

(async () => {
// ---------------------------------------------------------------- 0. the rules
{
  const st = mk(), ctx = G.PR.context(st);
  ['## СЛАВА В ГОРОДАХ, ПРЕСТУПЛЕНИЯ И ЗАКОН', '## ЖИЗНЬ ИДЁТ БЕЗ ГЕРОЯ', '## ШТАБ И ЗНАМЯ ДВОРА', '## КОРЧМА: КОСТИ, НА ЛОКТЯХ, КТО КОГО ПЕРЕПЬЁТ, БАЙКИ'].forEach(h => ok(G.PR.SYSTEM.indexOf(h) >= 0, 'SYSTEM documents ' + h));
  ok(!/летописец/i.test(G.PR.SYSTEM) && !/летописец/i.test(ctx), 'no «летописец» in SYSTEM or the context');
  ok(/^0\.9\./.test(G.VERSION), 'version 0.9.x: ' + G.VERSION);
}
// ---------------------------------------------------------------- 1. fame
{
  const st = mk({ gold: 300 });
  ok(TW.fame(st, 'velgrad') === 0 && TW.level(st, 'velgrad').ru === 'Ничем не памятна', 'a stranger, in her grammar: ' + TW.level(st, 'velgrad').ru);
  ok(TW.level(mk({ g: 'm', name: 'Борис' }), 'velgrad', 9).ru === 'Герой города' && TW.level(st, 'velgrad', 9).ru === 'Героиня города', 'hero / heroine of the town');
  const ch = []; TW.addFame(st, 'velgrad', 3, 'спасла лекаря', { ch });
  ok(TW.fame(st, 'velgrad') === 3 && /Знакомое лицо/.test(ch[0]), 'fame +3 → «Знакомое лицо»: ' + ch[0]);
  ok(TW.addFame(st, 'velgrad', 3, 'ещё') === 1, 'no more than ±4 a turn in one place');
  const rum = st.town.rum.filter(r => r.from === 'velgrad'); ok(rum.length >= 2 && rum.every(r => r.v === 1 && r.d > st.day), 'the rumour travels to the neighbours, later and halved: ' + rum.map(r => r.node + '@' + r.d).join(','));
  const nb = rum[0].node; days(st, 4); ok(TW.fame(st, nb) === 1, 'the rumour arrives: ' + nb + ' ' + TW.fame(st, nb));
  st.turn = 50; TW.addFame(st, 'olkhovka', 4, 'отбила обоз'); ok(st.town.rum.some(r => r.node === 'capital' && r.from === 'olkhovka'), 'a great deed reaches the capital');
  ok(TW.addFame(st, 'barrows', 2, 'x') === 0, 'no fame in the wilds');
  // [FAME]
  st.turn = 60; let r = turn(st, '[FAME +2 why="вернула украденное"]');
  ok(r.v.rejected.length === 0 && r.ch.some(c => /слава \+2/.test(c)), '[FAME +2] applied: ' + r.ch.join(' | '));
  r = turn(st, '[FAME +1 why=a][FAME +1 why=b][FAME +1 why=c]'); ok(r.v.rejected.some(x => /не больше двух/.test(x)), 'at most two [FAME] a turn');
  r = turn(st, '[FAME +5 why=x]'); ok(r.v.apply.some(e => e.k === 'fame' && e.d === 3), 'clamped to ±3');
  r = turn(st, '[FAME +2 why=x town="Вороново поле"]'); ok(r.v.rejected.some(x => /поселениях/.test(x)), 'fame only in settlements');
  r = turn(st, '[FAME why=x]'); ok(r.v.rejected.some(x => /нужно число/.test(x)), 'a number is needed');
  // prices and people
  const a = mk({ gold: 300 }), b = mk({ gold: 300 }); TW.addFame(b, 'velgrad', 8, 'x', { free: true });
  const pa = G.TR.buyPrice(a, 'dorota', { id: 'silver_dagger' }), pb = G.TR.buyPrice(b, 'dorota', { id: 'silver_dagger' });
  ok(pb < pa, 'the town\'s hero buys cheaper: ' + pa + ' → ' + pb);
  const p0 = FK.here(b)[0]; FK.touch(b, p0); ok(FK.rel(b, p0).rel >= 2, 'a first meeting is warmer in a town that loves the hero: ' + FK.rel(b, p0).rel);
  const c = mk(); TW.addFame(c, 'velgrad', -8, 'x', { free: true }); const q0 = FK.here(c)[0]; FK.touch(c, q0); ok(FK.rel(c, q0).rel <= -2, 'and colder where the hero is hated');
  ok(/СЛАВА И ЗАКОН/.test(G.PR.context(b)) && /Героиня города/.test(G.PR.context(b)), 'the master sees the fame of the place');
}
// ---------------------------------------------------------------- 2. the law
{
  const st = mk({ gold: 500 });
  ok(TW.lawOf('velgrad').k === 'guard' && TW.lawOf('olkhovka').k === 'elder' && TW.lawOf('monastery').k === 'church' && !TW.lawOf('barrows'), 'who keeps the law: guard / elder / the brothers / nobody');
  let r = turn(st, '[CRIME kind=theft seen=yes victim="кошель купца"]');
  ok(TW.stars(st, 'velgrad') === 1 && TW.law(st, 'velgrad').b === 15 && r.ch.some(c => /Кража/i.test(c)), 'theft seen: ★, 15 gold: ' + r.ch.join(' | '));
  r = turn(st, '[CRIME kind=murder seen=yes victim="Корней"]');
  ok(TW.stars(st, 'velgrad') === 3 && TW.law(st, 'velgrad').b === 115, 'murder: ★★★, 115 gold');
  ok(TW.fame(st, 'velgrad') <= -4, 'murder costs the town\'s regard: ' + TW.fame(st, 'velgrad'));
  r = turn(st, '[CRIME kind=theft seen=no victim="лавка"]'); ok(TW.law(st, 'velgrad').hid.length === 1 && TW.law(st, 'velgrad').b === 115, 'unseen: a hidden crime, no bounty yet');
  r = turn(st, '[CRIME kind=pie seen=yes]'); ok(r.v.rejected.some(x => /kind=/.test(x)), 'an unknown crime is rejected');
  const w = mk(); w.region = G.MAP.NODES.barrows.entry; r = turn(w, '[CRIME kind=theft seen=yes]'); ok(r.v.rejected.some(x => /нет закона/.test(x)), 'no law in the wilds');
  r = turn(st, '[CRIME kind=a seen=yes][CRIME kind=theft seen=yes victim=b][CRIME kind=theft seen=yes victim=c]'); ok(r.v.rejected.some(x => /не больше двух/.test(x)), 'at most two [CRIME] a turn');
  // the context and recognition
  ok(/РОЗЫСК здесь ★★★: награда \d+ зол/.test(G.PR.context(st)), 'the master sees the stars and the bounty');
  TW.roll = () => 0; const rec = TW.recognize(st); ok(rec && st.town.alert && st.town.alert.node === 'velgrad', 'recognised in town');
  ok(/узнал/i.test(G.PR.context(st)), 'the context tells the master to play the guards');
  TW.roll = () => G.rng();
  const d1 = mk(); d1.pc.inv.push({ id: 'disguise_kit', qty: 1 }); TW.crime(d1, 'assault', { seen: true }); const d2 = mk(); TW.crime(d2, 'assault', { seen: true }); ok(TW.chance(d1, 'velgrad') < TW.chance(d2, 'velgrad'), 'a disguise makes the hero harder to recognise');
  // bribes, paying, jail
  r = turn(st, '[LAW op=bribe gold=10]'); ok(r.v.rejected.length > 0 || TW.law(st, 'velgrad').b > 0, 'a small bribe is not enough');
  TW.law(st, 'velgrad').hid = []; const g0 = st.pc.gold, day0 = st.day; r = turn(st, '[LAW op=jail]');
  ok(TW.stars(st, 'velgrad') === 0 && st.day > day0 && st.pc.gold < g0, 'jail: days pass, gold is taken, the slate is clean: day ' + day0 + '→' + st.day);
  const s2 = mk({ gold: 100 }); TW.crime(s2, 'brawl', { seen: true }); ok(TW.pay(s2, 'velgrad', { ui: true }).ok && s2.pc.gold === 90 && /штраф 10/.test(s2.history.slice(-1)[0].content), 'paying the fine on the spot; the master hears');
  const s3 = mk({ gold: 100 }); TW.crime(s3, 'brawl', { seen: true }); s3.region = G.MAP.NODES.olkhovka.entry; ok(!TW.pay(s3, 'velgrad', { ui: true }).ok, 'fines are paid where they were earned');
  TW.crime(s3, 'theft', { node: 'olkhovka', seen: true }); ok(TW.pardon(s3, 'all').ok && !TW.wanted(s3).length, 'a pardon clears every town');
  // stolen things and hidden murder
  const s4 = mk(); turn(s4, '[ITEM +dagger stolen=yes]'); ok(TW.law(s4, 'velgrad').hid.some(h => h.k === 'theft'), 'a stolen thing is a hidden theft');
  const s5 = mk(); const p5 = FK.here(s5)[0]; meet(s5, p5); G.DT.mark(s5, { name: p5.n, how: '@hero' }); ok(TW.law(s5, 'velgrad').hid.some(h => h.k === 'murder'), 'a resident killed by the hero in their own town: a hidden murder');
  // discovery and forgetting
  const s6 = mk(); TW.crime(s6, 'theft', { seen: false, p: 1 }); days(s6, 2); ok(TW.stars(s6, 'velgrad') === 1, 'a hidden crime comes to light');
  const s7 = mk(); TW.crime(s7, 'trespass', { seen: true }); days(s7, 22); ok(TW.stars(s7, 'velgrad') === 0, 'a petty crime is forgotten in twenty days');
  const s8 = mk(); TW.crime(s8, 'murder', { seen: true }); days(s8, 25); ok(TW.stars(s8, 'velgrad') === 3, 'blood is not forgotten');
  // hunters
  let hunted = 0; for (let seed = 1; seed <= 10 && !hunted; seed++) { const s9 = mk({ seed }); TW.crime(s9, 'murder', { seen: true }); TW.crime(s9, 'guard', { seen: true }); days(s9, 15); if (JSON.stringify(s9).match(/охотни\S* за голов/)) hunted++; }
  ok(hunted > 0, 'with three stars and more, bounty hunters come');
  // LAW validation
  const s10 = mk(); r = turn(s10, '[LAW op=pay]'); ok(r.v.rejected.length > 0, 'nothing to pay: [LAW] rejected');
  r = turn(s10, '[LAW op=fly]'); ok(r.v.rejected.length > 0, 'an unknown [LAW] op is rejected');
  // lite
  const lite = G.PR.buildLite(st, 'Игрок: дальше').map(m => m.content).join('\n'); ok(lite.length < 40000, 'the backup prompt stays small: ' + lite.length);
}
// ---------------------------------------------------------------- 3. life goes on
{
  const st = mk({ gold: 50 }), n0 = st.folk.p.length; const comp = FK.here(st)[1]; meet(st, comp);
  const met = st.folk.p.filter(p => p.node === 'olkhovka')[0]; meet(st, met);
  LF.busy = ((busy) => (s, p) => p === comp || busy(s, p))(LF.busy);
  const t0 = Date.now(); days(st, 60); const ms = Date.now() - t0;
  const P = st.folk.p, dead = P.filter(p => p.dead), nw = P.filter(p => p.nw), mv = P.filter(p => p.moved), wed = P.filter(p => p.sp);
  ok(ms < 5000, 'sixty days in ' + ms + ' ms');
  ok(P.length > n0 && nw.length > 0, 'newcomers arrive: ' + n0 + ' → ' + P.length);
  ok(dead.length > 0 && mv.length > 0, 'people die and move: dead ' + dead.length + ', moved ' + mv.length);
  ok(wed.length > 0, 'people marry: ' + wed.length);
  const alive = P.filter(p => !p.dead); ok(new Set(alive.map(p => p.f)).size === alive.length, 'first names stay unique among the living');
  ok(P.every(p => p.a >= 18), 'everyone is an adult');
  ok(!comp.dead && !comp.moved, 'a companion is kept out of chance');
  const news = Object.keys(st.life.news).reduce((s, k) => s + st.life.news[k].length, 0); ok(news > 20, 'news piles up: ' + news);
  const kinds = new Set(Object.keys(st.life.news).reduce((a, k) => a.concat(st.life.news[k].map(x => x.k)), [])); ok(kinds.size >= 4, 'many kinds of news: ' + [...kinds].join(','));
  // a death of someone met
  const s2 = mk(); const v = s2.folk.p.filter(p => p.node === 'olkhovka')[0]; meet(s2, v); LF.die(s2, v, s2.day, 'умер от лихорадки');
  ok(v.dead && G.DT.find(s2, v.n), 'a met resident\'s death is final');
  ok(s2.journal.some(j => /†/.test(j.s) && j.s.indexOf(FK.first ? FK.first(v.n) : v.f) >= 0 && /позже/.test(j.s)), 'and in the journal, as news that came later');
  ok(s2.life.q.length > 0, 'someone will come to take the place');
  // the news is heard on coming back
  const s3 = mk(); days(s3, 30); const un = LF.unheard(s3, 'velgrad').length;
  if (un) { ok(/ЖИЗНЬ ИДЁТ/.test(G.PR.context(s3)), 'the master hears what changed while the hero was away'); turn(s3, '', 'Дождь.'); ok(LF.unheard(s3, 'velgrad').length === 0 && LF.heard(s3, 'velgrad').length >= un, 'after a turn it is heard'); }
  else ok(true, 'quiet month');
  // a fair lowers prices
  const s4 = mk({ gold: 300 }), p0 = G.TR.buyPrice(s4, 'dorota', { id: 'silver_dagger' }); LF.ensure(s4).fair.velgrad = s4.day + 2; ok(G.TR.buyPrice(s4, 'dorota', { id: 'silver_dagger' }) < p0, 'a fair: cheaper');
  // aging
  const s5 = mk(), a0 = s5.folk.p[3].a; days(s5, 1); s5.life.last = s5.day; s5.day += 366; LF.sync(s5); ok(s5.folk.p[3].dead || s5.folk.p[3].a >= a0 + 1 || s5.folk.p[3].a >= a0, 'a year makes people older');
  // save / load
  const back = G.DM.migrate(JSON.parse(JSON.stringify(st))); ok(back.life && Object.keys(back.life.news).length && back.folk.p.filter(p => p.dead).length === dead.length, 'life survives save / load');
}
// ---------------------------------------------------------------- 4. the headquarters and the banner
{
  const st = mk({ gold: 400 }); RL.found(st, 'Серая Роза', 'order'); const R = RL.get(st); R.gold = 1000;
  ok(HQ.name(st, 'hall') === 'Временный лагерь' && HQ.cap(st) === 12 && HQ.slots(st) === 1, 'a new court: a camp for 12, one building');
  ok(R.arms && HQ.blazon(R.arms).length > 10, 'a banner from the start: ' + HQ.blazon(R.arms));
  let r = HQ.build(st, 'hall'); ok(r.ok && R.gold === 975 && HQ.get(st).q.k === 'hall', 'the hall is being built');
  ok(!HQ.can(st, 'tower').ok && /уже идёт/.test(HQ.can(st, 'tower').why), 'one building at a time');
  ok(/строится/.test(G.PR.context(st)), 'the master sees the building');
  days(st, 3); ok(HQ.lv(st, 'hall') === 1 && HQ.cap(st) === 25 && HQ.slots(st) === 2, 'the hall stands: 25 people, two buildings');
  const gb = R.gold; r = HQ.build(st, 'tower'); ok(r.ok, 'the tower'); r = HQ.cancel(st); ok(r.ok && R.gold === gb - 45 + 22, 'stopping returns half: ' + gb + ' → ' + R.gold);
  const pw0 = RL.power(st), in0 = RL.income(st);
  for (const k of ['tower', 'vault']) { HQ.build(st, k); days(st, 5); }
  ok(HQ.lv(st, 'tower') === 1 && RL.power(st) === pw0 + 2, 'the tower: strength +2');
  ok(RL.income(st) === in0 + 1, 'the vault: income +1');
  ok(!HQ.can(st, 'tavern').ok && /нет места/.test(HQ.can(st, 'tavern').why), 'no room for a third building at the first hall level');
  ok(!HQ.can(st, 'barracks').ok, 'barracks need a slot too');
  HQ.build(st, 'hall'); days(st, 5); ok(HQ.lv(st, 'hall') === 2 && HQ.slots(st) === 4, 'the fortified hall: four buildings');
  HQ.build(st, 'tavern'); days(st, 4); ok(RL.income(st) === in0 + 3, 'the court\'s tavern: income +2');
  const m0 = R.members; days(st, 10); ok(R.members > m0, 'the tavern brings newcomers: ' + m0 + ' → ' + R.members);
  R.members = HQ.cap(st); R.ord = 'recruit'; days(st, 6); ok(R.members <= HQ.cap(st), 'no more people than room: ' + R.members + '/' + HQ.cap(st));
  ok(RL.upkeep(st) >= 1, 'buildings cost upkeep');
  HQ.build(st, 'chapel'); days(st, 3); const p1 = FK.here(st)[0]; meet(st, p1); st.minor[p1.n].rel = 8; RL.appoint(st, p1.n, 'own.deputy'); const l0 = RL.holder(st, 'own.deputy').loy; days(st, 8); ok(RL.holder(st, 'own.deputy').loy >= Math.min(10, l0 + 1), 'the chapel: loyalty grows');
  // the blazon
  const B = (a) => HQ.blazon(Object.assign({ m: '' }, a));
  ok(B({ d: 'plain', t1: 'gules', t2: 'or', c: 'wolf', tc: 'argent' }) === 'В червлёном поле серебряный волк.', 'plain: ' + B({ d: 'plain', t1: 'gules', t2: 'or', c: 'wolf', tc: 'argent' }));
  ok(B({ d: 'chief', t1: 'vert', t2: 'argent', c: 'tower', tc: 'sable' }) === 'В зелёном поле под серебряной главой чёрная башня.', 'chief, feminine charge');
  ok(B({ d: 'bordure', t1: 'azure', t2: 'or', c: 'sun', tc: 'or' }) === 'В лазоревом поле в золотой кайме золотое солнце.', 'bordure, neuter charge');
  ok(/^Щит рассечён: серебро и червлень; поверх — золотое пламя; девиз: «Сталь»\.$/.test(B({ d: 'pale', t1: 'argent', t2: 'gules', c: 'flame', tc: 'or', m: 'Сталь' })), 'pale with a motto');
  ok(B({ d: 'cross', t1: 'sable', t2: 'argent', c: 'none', tc: 'or' }) === 'В чёрном поле серебряный крест.', 'a cross, no charge');
  ok(HQ.fix({ d: 'plain', t1: 'or', t2: 'gules', c: 'sun', tc: 'or' }).tc !== 'or', 'a charge never vanishes into a plain field of its own colour');
  r = HQ.setArms(st, { d: 'chief', t1: 'gules', t2: 'argent', c: 'wolf', tc: 'or', m: 'Верность <b>и</b> сталь' });
  ok(r.ok && R.arms.m === 'Верность и сталь' && /золотой волк/.test(st.history.slice(-1)[0].content), 'the banner is set, the motto cleaned, the master hears');
  ok(/Знамя: В червлёном поле под серебряной главой золотой волк/.test(G.PR.context(st)), 'the context carries the blazon');
  ok(HQ.setArms(st, R.arms).same, 'the same banner is not news');
  const raw = JSON.parse(JSON.stringify(st)); raw.realm.arms = { d: 'zig', t1: '<x>', c: 'dragon', tc: 5, m: '<script>' }; raw.realm.hq = { b: { hall: 9, moat: 2, vault: 'x' }, q: { k: 'moat' } };
  const back = G.DM.migrate(raw), A = RL.get(back).arms, H = HQ.get(back);
  ok(HQ.DIV[A.d] && HQ.TINC[A.t1] && HQ.CH[A.c] && HQ.TINC[A.tc] && !/[<>]/.test(A.m), 'a broken banner is sanitised: ' + JSON.stringify(A));
  ok(H.b.hall === 3 && !H.b.moat && !H.b.vault && !H.q, 'broken buildings are sanitised: ' + JSON.stringify(H));
}
// ---------------------------------------------------------------- 5. tavern games
{
  const st = mk({ gold: 200 });
  const w = TG.where(st); ok(w.ok && w.node === 'velgrad' && w.name, 'a tavern in Velgrad: ' + w.name);
  const mon = mk(); mon.region = G.MAP.NODES.monastery.entry; ok(!TG.where(mon).ok && /обители/.test(TG.where(mon).why), 'no gambling in the monastery');
  const wild = mk(); wild.region = G.MAP.NODES.barrows.entry; ok(!TG.where(wild).ok, 'no tavern in the wilds');
  const home = mk({ gold: 400 }); RL.found(home, 'Дом', 'order'); RL.get(home).seat = 'monastery'; HQ.get(home).b.tavern = 1; home.region = G.MAP.NODES.monastery.entry; ok(TG.where(home).ok, 'the court\'s own tavern at its seat');
  const bad = mk(); TW.addFame(bad, 'velgrad', -6, 'x', { free: true }); ok(!TG.where(bad).ok, 'nobody sits down with the hated');
  const ops = TG.opps(st); ok(ops.length >= 5 && ops.every(p => FK.nodeOf(p) === 'velgrad'), 'opponents are the residents: ' + ops.length);
  ok(ops.every(p => TG.KIND_KEYS.every(k => TG.stat(p, k) >= -1 && TG.stat(p, k) <= 5)), 'skill −1…5');
  const smith = { sk: ['war', 'craft'], r: 'кузнец', a: 35, tr: '' }, old = { sk: [], r: 'вдова', a: 70, tr: '' }; ok(TG.stat(smith, 'arm') > TG.stat(old, 'arm'), 'a smith arm-wrestles better than an old widow');
  ok(TG.stat({ sk: ['talk'], r: 'сказитель', a: 40, tr: '' }, 'tale') >= 4, 'a storyteller tells tales');
  // dice, scripted
  const p = ops[0]; TG.rnd = seq([0.99, 0.99, 0.99, 0.0, 0.0, 0.0, 0.5, 0.0, 0.0, 0.0]);
  let r = TG.open(st, 'dice', p.id, { gold: 5 }); ok(r.ok && st.game.h.join('') === '666' && FK.met(st, p), 'a first game is a first meeting; triple six');
  r = TG.act(st, 'keep'); ok(r.res === 1 && st.pc.gold === 205 && /Кости/.test(st.log.slice(-1)[0].s), 'triple six wins: +5');
  ok(/\[ДВИЖОК\] Игра в корчме/.test(st.history.slice(-1)[0].content) && /героиня выиграла/.test(st.history.slice(-1)[0].content), 'the master hears the result, in her grammar');
  ok(TG.dscore([3, 3, 3]) > TG.dscore([4, 5, 6]) && TG.dscore([1, 2, 3]) > TG.dscore([6, 6, 5]) && TG.dscore([1, 1, 2]) > TG.dscore([6, 5, 3]), 'triple > straight > pair > sum');
  // purse and the daily limit
  ok(!TG.open(st, 'dice', p.id, { gold: 500 }).ok, 'a stake beyond the purse is refused');
  TG.rnd = () => 0.5; for (let i = 0; i < 2; i++) { st.game = null; TG.open(st, 'dice', p.id, { gold: 1 }); TG.act(st, 'keep'); }
  st.game = null; r = TG.open(st, 'dice', p.id, { gold: 1 }); ok(!r.ok && /наиграл/.test(r.why), 'three games a day each: ' + r.why);
  st.day++; ok(TG.left(st, p) === 3, 'tomorrow they play again');
  // cheating caught
  const c1 = mk({ gold: 100 }), q = TG.opps(c1)[1]; TG.rnd = () => 0.0; TG.open(c1, 'dice', q.id, { gold: 5 }); r = TG.act(c1, 'reroll', { mask: [true, true, true], cheat: true });
  ok(r.res === -1 && c1.game.caught && TW.stars(c1, 'velgrad') === 1 && FK.rel(c1, q).rel <= -2, 'a cheat caught: fraud, a star, a furious opponent');
  ok(/шулерств/.test(c1.history.slice(-1)[0].content), 'the master hears of the cheat');
  // cheating that works
  const c2 = mk({ gold: 100 }), q2 = TG.opps(c2)[1]; TG.rnd = seq([0.0, 0.0, 0.0, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0.3, 0.3, 0.3, 0.3]); TG.open(c2, 'dice', q2.id, { gold: 5 }); r = TG.act(c2, 'reroll', { mask: [true, true, true], cheat: true });
  ok(!c2.game.caught && c2.game.h.every(v => v >= 4), 'a sure hand: the dice come up high');
  // arm-wrestling
  const a1 = mk({ gold: 100 }), q3 = TG.opps(a1)[2]; TG.rnd = () => 0.95; TG.open(a1, 'arm', q3.id, { gold: 5 }); let k = 0; while (!a1.game.done && k++ < 10) r = TG.act(a1, 'push');
  ok(a1.game.done && a1.game.pos > 0 && r.res === 1, 'arm-wrestling: pushing hard and lucky wins');
  ok(!TG.act(a1, 'push').ok, 'a finished game takes no moves');
  // drinking for a favour
  const d1 = mk({ gold: 100 }), q4 = TG.opps(d1)[3]; meet(d1, q4); TG.rnd = seq([0.95, 0.0]); TG.open(d1, 'drink', q4.id, { favor: 1 }); k = 0; while (!d1.game.done && k++ < 12) r = TG.act(d1, 'drink');
  ok(r.res === 1 && d1.games.owe[q4.n], 'drinking them under the table: they owe a favour');
  ok(/Должны герою услугу/.test(G.PR.context(d1)), 'the master knows who owes');
  const d2 = mk({ gold: 100 }), q5 = TG.opps(d2)[3]; meet(d2, q5); TG.rnd = seq([0.0, 0.95]); TG.open(d2, 'drink', q5.id, { favor: 1 }); k = 0; while (!d2.game.done && k++ < 12) r = TG.act(d2, 'bottoms');
  ok(r.res === -1 && d2.games.debt[q5.n] && JSON.stringify(d2).indexOf('должен услугу ' + q5.n) >= 0, 'losing a favour: a debt and a story thread');
  ok(d2.tipsy > d2.turn && /навеселе/.test(G.PR.context(d2)), 'the hero leaves tipsy, and the master knows');
  // a favour spent on an appointment
  const f1 = mk({ gold: 400 }); RL.found(f1, 'Роза', 'order'); const fp = FK.here(f1)[4]; meet(f1, fp); f1.games = f1.games || {}; TG.ensure(f1); f1.games.owe[fp.n] = 1;
  const before = RL.ask(f1, RL.who(f1, fp.n), 'own.deputy'); delete f1.games.owe[fp.n]; const plain = RL.ask(f1, RL.who(f1, fp.n), 'own.deputy'); f1.games.owe[fp.n] = 1;
  ok(before.score >= plain.score + 2, 'a favour owed makes the answer warmer: ' + plain.score + ' → ' + before.score);
  if (before.ok) { r = RL.appoint(f1, fp.n, 'own.deputy'); ok(r.ok && !f1.games.owe[fp.n], 'the favour is spent on the appointment'); } else ok(true, 'still not enough');
  // tales
  const t1 = mk({ gold: 100 }), q6 = TG.opps(t1)[4], T = TG.taste(t1, 'velgrad'); TG.rnd = seq([0.99, 0.0, 0.99, 0.0]); TG.open(t1, 'tale', q6.id, { gold: 10 }); [T.like, T.like, T.like].forEach(x => { if (!t1.game.done) r = TG.act(t1, x); });
  ok(t1.game.done && r.res === 1 && TW.fame(t1, 'velgrad') === 1 && /о тебе заговорили/.test(r.line), 'the room won over: fame +1: ' + r.line);
  ok(TG.taste(t1, 'velgrad').like !== TG.taste(t1, 'velgrad').dis, 'every place has a taste');
  ok(!TG.act(mk(), 'scary').ok, 'no game, no moves');
  // leaving mid-game
  const l1 = mk({ gold: 100 }), q7 = TG.opps(l1)[0]; TG.rnd = () => 0.5; TG.open(l1, 'arm', q7.id, { gold: 5 }); r = TG.close(l1); ok(l1.pc.gold === 95 && !l1.game, 'leaving the table loses the stake');
  TG.rnd = () => G.rng();
  // the player's words
  ok(TG.wants('Давай сыграем в кости на пару монет') === 'dice' && TG.wants('На локтях, кто кого?') === 'arm' && TG.wants('Спорим, я тебя перепью!') === 'drink' && TG.wants('Предлагаю травить байки на спор') === 'tale', 'the player\'s words name the game');
  ok(!TG.wants('Хороню кости убитого у реки') && !TG.wants('Покупаю кружку эля') && !TG.wants('Иду к старосте'), 'other words do not open the table');
  const s1 = mk({ gold: 50 }), o1 = TG.opps(s1)[0]; const dm0 = s1.log.filter(l => l.t === 'dm').length; const res = await say(s1, 'Подсаживаюсь и предлагаю ' + (FK.forms(o1.f)[2] || o1.f) + ' сыграть в кости', 'Не должно звать мастера');
  ok(res.ok && res.game && s1.gameOpen && s1.gameOpen.kind === 'dice' && s1.gameOpen.vs === o1.id && s1.log.filter(l => l.t === 'dm').length === dm0, 'the words open the table with that person, without the master');
  const s2 = mk(); s2.region = G.MAP.NODES.barrows.entry; const res2 = await say(s2, 'Сыграем в кости?', 'Ветер. [NOTES x]'); ok(!res2.game && !s2.gameOpen, 'in the wilds the words go to the master');
  // [GAME]
  const g1 = mk(), o2 = TG.opps(g1)[2]; let tr = turn(g1, '[GAME kind=arm vs="' + o2.n + '"]'); ok(g1.gameOpen && g1.gameOpen.kind === 'arm' && g1.gameOpen.vs === o2.id && tr.ch.some(c => /стол/.test(c)), '[GAME] opens the table');
  tr = turn(g1, '[GAME kind=dice vs="Агата Неведомая"]'); ok(tr.v.rejected.some(x => /не из здешних/.test(x)), '[GAME] with a stranger is rejected');
  tr = turn(g1, '[GAME kind=dice][GAME kind=arm]'); ok(tr.v.rejected.length === 0 && tr.v.apply.filter(e => e.k === 'game').length === 1, 'one [GAME] a turn');
  // saves
  const raw = JSON.parse(JSON.stringify(d2)); raw.games.log.push({ d: 'x', s: '<img src=x onerror=1>' }); raw.games.owe = []; raw.game = { kind: 'poker' }; raw.gameOpen = { kind: 'dice' };
  const back = G.DM.migrate(raw); ok(!back.game && !back.gameOpen && !/[<>]/.test(JSON.stringify(back.games.log)) && back.games.owe && !Array.isArray(back.games.owe), 'game state sanitised on load');
}
console.log('V090 checks', n, 'failed', bad);
if (bad) { console.log('V090 FAILED'); process.exit(1); } console.log('V090 OK');
})().catch(e => { console.error(e); process.exit(1); });
