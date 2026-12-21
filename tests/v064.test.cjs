// v0.6.4: (1) a person the hero meets is in «Знакомые» at once — a world NPC who speaks or faces the hero in the master's text, a person
// the text introduces by name, everybody a tag names (no cap that skips the fourth); reports and ordinary words are not meetings.
// (2) dark powers: seven sects (rumour → known → ranks → head; enemy; destroyed), dark gifts, скверна with thresholds, rites, tags, fights,
// what the master sees, saves, the mock pipeline.
// Usage: node tests/v064.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (region, cls, gender) => { cls = cls || 'warlock'; const st = G.DM.newState(G.E.newChar({ name: gender === 'f' ? 'Мирослава' : 'Тарас', race: 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: gender || 'm', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }), 1); st.region = region || 'gate'; return st; };
const turn = (st, raw, prose) => { const p = G.P.parse((prose || 'Проза хода.') + '\n' + (raw || '')); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); G.CT.after(st, v, p.prose); st.log.push({ t: 'dm', s: p.prose, chips: ch }); G.NP.scan(st, v, p.prose); return { v, ch, p }; };
const knows = (st, re) => G.NP.known(st).some(e => re.test(e.name));
const DK = G.DK;

(async () => {
  // ---------------------------------------------------------------- meetings
  {
    const st = mk('gate', 'fighter');
    turn(st, '', 'Капитан Грета поднимает на тебя тяжёлый взгляд и говорит: «Десять золотых, покойничек. Или поворачивай».');
    ok(knows(st, /Грета/), 'a world NPC who speaks to the hero is known without a tag');
    ok(st.log.some(l => l.t === 'npc' && /Грета/.test(l.name)), 'and gets a «знакомство» card');
    const st2 = mk('gate', 'fighter');
    turn(st2, '', 'Говорят, Князь Ворон проснулся в кургане и ищет свою Чашу. Ветер несёт пепел вдоль стены.');
    ok(!knows(st2, /Ворон/), 'a rumour about someone is not a meeting');
    turn(st2, '', 'Девушка у колодца поправляет платок и улыбается: «Меня зовут Агния. Ты ведь не здешний?»');
    ok(knows(st2, /^Агния/), 'a person who names herself is known');
    turn(st2, '', '«Проваливай, пока цел», — бросает Прохор и захлопывает ставню.');
    ok(knows(st2, /Прохор/), 'a dialogue attribution introduces a person');
    const before = G.NP.known(st2).length;
    turn(st2, '', 'Сила ветра гнёт ольху к самой земле. Крыса шмыгает под телегу. Рада видеть тебя живым, — говорит стражник.');
    ok(!knows(st2, /Сила|Крыса|^Рада/), 'ordinary words (сила, крыса, рада) are not names');
    ok(G.NP.known(st2).length === before, 'nobody new from ordinary words');
    const st3 = mk('gate', 'fighter'), logN = st3.log.length;
    turn(st3, '[NPC name="Ульяна" role="прачка"]\n[NPC name="Остап" role="лодочник"]\n[NPC name="Злата" role="торговка"]\n[NPC name="Филат" role="нищий"]', 'У реки людно.');
    ok(['Ульяна', 'Остап', 'Злата', 'Филат'].every(x => knows(st3, new RegExp(x))), 'four people tagged in one turn are all known (no cap skips the fourth)');
    ok(st3.log.slice(logN).filter(l => l.t === 'npc').length <= 3, 'at most three «знакомство» cards a turn');
  }
  { // a scenario start: its first contact is known from turn one, quietly (one opening entry), and the sect of that land is a rumour
    const sc = G.ST.LIST.filter(x => x.id === 'solvych')[0];
    if (sc) { const c = G.E.newChar({ name: 'Тарас', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) }), s = G.DM.newState(c, 3, { scenario: 'solvych' });
      ok(knows(s, /Богумил/) && s.log.length === 1, 'scenario start: Богумил is known at once, the opening stays one entry');
      ok(G.DK.sect(s, 'choir') && s.journal.some(j => /Слух \(Сольвыч\)/.test(j.s)), 'scenario start: a rumour of the Singers of Salt'); }
    else ok(false, 'solvych scenario exists');
  }
  // ---------------------------------------------------------------- dark powers: data
  ok(DK.IDS.length === 7, 'seven sects');
  DK.IDS.forEach(id => { const S = DK.SECTS[id];
    ok(S.regions.length && S.regions.every(r => G.W.regions[r]), id + ': regions exist');
    ok(S.gifts.length === 3 && S.ranks.length === 5 && S.leader.age >= 18 && S.leader.name, id + ': 3 gifts, 5 ranks, an adult leader');
    ok(!S.line || G.QL.get(S.line), id + ': its «Хроники» line exists');
    S.gifts.forEach(g => { const d = G.MX.def({ name: g.name, form: g.form, elem: g.elem || 'necrotic', rider: g.rider || 'none' }, 3, true); ok(d && (d.dmg || d.heal || d.ward || d.fx === 'flee'), id + ': gift «' + g.name + '» is a real spell'); });
    ok(DK.resolve(S.name) === id && DK.resolve(id) === id, id + ': resolves by name and id'); });
  const LOOKS = ['zombie', 'ghoul', 'skeleton', 'cultist', 'fanatic', 'bandit', 'captain', 'thug', 'guard', 'veteran', 'wolf', 'rat', 'rats', 'wight', 'shadow', 'flagellant', 'ogre', 'knight', 'boss'];
  Object.keys(DK.MONSTERS).forEach(k => { const m = G.R.MONSTERS[k]; ok(m && LOOKS.indexOf(m.look) >= 0 && DK.SECTS[m.dk] && m.atk.length, 'monster ' + k + ' is valid'); });
  ok(['black_candle', 'cult_mask', 'ritual_knife', 'grimoire_dark', 'bone_charm'].every(k => G.R.ITEMS[k]), 'dark items exist');
  ok(G.TR.STOCK.fence.some(x => x[0] === 'black_candle') && G.TR.STOCK.fence.some(x => x[0] === 'grimoire_dark'), 'the fence sells candles and grimoires');
  ok(G.W.regions.sewers.encounters.indexOf('cult_adept') >= 0 && G.W.regions.frontier.encounters.indexOf('ember_imp') >= 0, 'sect people in the encounter lists');
  { const st = mk('sewers', 'fighter'); const v = G.P.validate(st, G.P.parse('Из тьмы выходят двое.\n[COMBAT enemies=cult_adept*2]').tags); ok(v.block && v.block.enemies[0] === 'cult_adept', 'COMBAT accepts sect people: ' + JSON.stringify(v.block && v.block.enemies)); }

  // ---------------------------------------------------------------- rumours, joining, ranks, leading
  {
    const st = mk('gate');
    ok(!Object.keys(G.DK.ensure(st).sects).length, 'nothing heard at the gate');
    st.region = 'sewers'; turn(st, '[NOTES x]', 'Клоака дышит сыростью.');
    ok(DK.sect(st, 'mother') && DK.sect(st, 'mother').st === 'rumor', 'coming to the sewers: a rumour of the Children of the Silent Mother');
    ok(st.log[st.log.length - 1].chips.some(c => /☾ слух/.test(c)) && st.journal.some(j => /Слух \(Клоака\)/.test(j.s)), 'the rumour is a chip and a journal line');
    turn(st, '[NOTES x]'); ok(st.journal.filter(j => /Слух \(Клоака\)/.test(j.s)).length === 1, 'a rumour comes once');
    const ge0 = st.pc.al.ge, rep0 = (st.rep || {}).cult || 0;
    let r = turn(st, '[CULT id=mother op=join]');
    const s = DK.sect(st, 'mother');
    ok(s.st === 'member' && s.rank === 1, 'joined: member, rank 1');
    ok(st.pc.dk.gifts[0] === 'mother1' && G.R.SPELLS.dk_mother1, 'the first gift is learnt and registered as a spell');
    ok(st.pc.dk.corr === 5 && st.pc.al.ge === ge0 - 1 && st.rep.cult === rep0 + 1, 'joining: скверна 5, alignment toward evil, faction reputation up');
    ok(r.ch.some(c => /принят в «Дети Тихой Матери» — Слушающий/.test(c)), 'chip names the rank');
    r = turn(st, '[CULT id=mother op=lead]'); ok(DK.sect(st, 'mother').st === 'member' && r.v.rejected.some(x => /CULT lead/.test(x)), 'cannot lead at rank 1');
    turn(st, '[CULT rank=+1 id=mother]'); ok(DK.sect(st, 'mother').rank === 2 && st.pc.dk.gifts.indexOf('mother2') >= 0, 'rank 2 gives the second gift');
    turn(st, '[КУЛЬТ id="Дети Тихой Матери" op=rank]'); ok(DK.sect(st, 'mother').rank === 3, 'rank 3 (Russian tag name, sect by its name)');
    r = turn(st, '[CULT id=mother op=rank]'); ok(DK.sect(st, 'mother').rank === 3 && r.v.rejected.some(x => /выше только глава/.test(x)), 'no rank above 3 without leading');
    r = turn(st, '[CULT id=mother op=lead]'); ok(DK.sect(st, 'mother').st === 'led' && DK.sect(st, 'mother').rank === 4, 'rank 3 may lead');
    ok(st.power.org && st.power.org.kind === 'cult' && st.power.org.name === 'Дети Тихой Матери', 'leading the sect makes it the hero\'s organisation');
    ok(st.pc.dk.gifts.indexOf('mother3') >= 0, 'the head has all three gifts');
    r = turn(st, '[CULT id=zzz op=join]\n[CULT id=crow]'); ok(r.v.rejected.some(x => /неизвестная секта/.test(x)) && r.v.rejected.some(x => /не указано, что произошло/.test(x)), 'unknown sect and missing op are refused');
    turn(st, '[CULT crow reveal]'); ok(DK.sect(st, 'crow').st === 'known', 'positional form [CULT crow reveal]');
    turn(st, '[CULT join=pool]'); ok(DK.sect(st, 'pool').st === 'member', 'short form [CULT join=pool]');
  }
  { // a female hero: ranks in the feminine; leading at rank 2 once the leader is dead
    const st = mk('zavodye', 'cleric', 'f'); turn(st, '[CULT id=pool op=join]\n[CULT id=pool op=rank]');
    ok(DK.rankName(st.pc, DK.SECTS.pool, 2) === 'Тинница', 'feminine rank: Тинница');
    let r = turn(st, '[CULT id=pool op=lead]'); ok(DK.sect(st, 'pool').st === 'member', 'rank 2 cannot lead while the leader lives');
    G.DT.mark(st, { name: 'Омутник Влас', how: 'утонул' }); r = turn(st, '[CULT id=pool op=lead]');
    ok(DK.sect(st, 'pool').st === 'led', 'rank 2 may lead once the leader is dead');
    ok(/Омутник Влас \(61 год[^)]*\) — † погиб/.test(DK.block(st)), 'the master sees the leader\'s death');
  }
  { // favour, expulsion, betrayal, destruction
    const st = mk('sewers'); turn(st, '[CULT id=mother op=join]');
    turn(st, '[CULT id=mother favor=-2]'); turn(st, '[CULT id=mother op=favor delta=-2]');
    ok(DK.sect(st, 'mother').st === 'enemy' && DK.sect(st, 'mother').fav === -3, 'favour −3 expels a member: now an enemy');
    let r = turn(st, '[CULT id=mother op=join]'); ok(DK.sect(st, 'mother').st === 'enemy' && r.v.rejected.some(x => /врагом/.test(x)), 'an enemy cannot simply rejoin');
    const rep0 = st.rep.cult; turn(st, '[CULT id=mother op=betray]'); ok(st.rep.cult === Math.max(-3, rep0 - 2), 'betrayal costs faction reputation');
    st.pc.dk.corr = 30; const ch0 = (st.rep.church || 0), xp0 = st.pc.xp; r = turn(st, '[CULT id=mother op=destroy]');
    ok(DK.sect(st, 'mother').st === 'gone' && st.rep.church === ch0 + 1 && st.pc.xp > xp0 && st.pc.dk.corr === 20, 'destroying a sect: gone, church likes it, XP, скверна −10');
    r = turn(st, '[DARK learn=mother]'); ok(r.v.rejected.some(x => /не даст дара/.test(x)), 'a destroyed sect gives no gift');
    r = turn(st, '[RITE kind=offering sect=mother]'); ok(r.v.rejected.some(x => /RITE/.test(x)), 'no rites for a destroyed sect');
  }
  // ---------------------------------------------------------------- gifts by pact, скверна, thresholds
  {
    const st = mk('frontier'); const ge0 = st.pc.al.ge;
    let r = turn(st, '[DARK learn=ember]'); ok(st.pc.dk.gifts[0] === 'ember1' && st.pc.dk.corr === 6 && DK.sect(st, 'ember').st === 'known', 'a pact: the first gift of the Ash Ring, скверна 6, the sect is known');
    r = turn(st, '[DARK gift="Сглаз"]'); ok(st.pc.dk.gifts.indexOf('coven1') >= 0, 'a gift by its name');
    r = turn(st, '[CORRUPT n=40 why="кровь на алтаре"]'); ok(st.pc.dk.corr === 22 && r.ch.some(c => /скверна: тень/.test(c)) && st.pc.al.ge === ge0 - 1, 'CORRUPT is capped at 10; crossing «тень» drags alignment');
    r = turn(st, '[CORRUPT 5]\n[CORRUPT 5]'); ok(st.pc.dk.corr === 27, 'one CORRUPT per turn');
    const ch = (st.rep.church || 0), inq = (st.rep.inquisition || 0);
    turn(st, '[CORRUPT 10]'); turn(st, '[CORRUPT 10]'); ok(st.pc.dk.corr === 47 && st.pc.dk.marked && st.rep.church === ch - 1 && st.rep.inquisition === inq - 1, '«отметина» at 40: the church and the inquisition turn');
    turn(st, '[CLEANSE n=10]'); turn(st, '[CORRUPT 10]'); ok(st.rep.church === ch - 1, 'the mark costs reputation only once');
    st.pc.dk.corr = 65; ok(DK.max(st.pc) === 2 && DK.power(st.pc) === 2, 'at «одержимость» gifts are stronger and more frequent');
    const hp0 = st.pc.hp = st.pc.hpMax; G.E.damage(st.pc, 3, 'излучение', []); ok(hp0 - st.pc.hp === 6, 'radiant light burns double at 60+');
    st.pc.hp = st.pc.hpMax; G.E.damage(st.pc, 3, 'колющий', []); ok(st.pc.hpMax - st.pc.hp === 3, 'other damage is normal');
    const st2 = mk('gate'); G.E.damage(st2.pc, 3, 'излучение', []); ok(st2.pc.hpMax - st2.pc.hp === 3, 'radiant is normal without скверна');
    r = turn(st, '[CLEANSE]'); ok(st.pc.dk.corr === 55 && r.ch.some(c => /отступает/.test(c)), 'CLEANSE defaults to 10 and the tier drops');
    st.pc.dk.corr = 15; G.E.longRest(st.pc); ok(st.pc.dk.corr === 13, 'light скверна fades on a long rest');
    st.pc.dk.corr = 25; G.E.longRest(st.pc); ok(st.pc.dk.corr === 25, 'deeper скверна does not fade by itself');
    const st3 = mk('gate'); const r3 = turn(st3, '[CLEANSE n=20]'); ok(!r3.ch.some(c => /скверна/.test(c)), 'nothing to cleanse: no chip');
    const st4 = mk('gate'); ['mother1', 'crow1', 'pool1', 'coven1', 'ember1'].forEach(g => DK.learn(st4, g, [])); ok(st4.pc.dk.gifts.length === 4 && st4.pc.dk.gifts[0] === 'crow1', 'at most four gifts: the oldest is forgotten');
  }
  // ---------------------------------------------------------------- rites
  {
    const st = mk('sewers'); st.pc.gold = 100; st.pc.hp = st.pc.hpMax = 40;
    let r = DK.rite(st, 'mother', 'offering'); ok(!r.ok && /только для своих/.test(r.why), 'rites only for members');
    let t = turn(st, '[RITE kind=blood sect=mother]'); ok(t.v.rejected.some(x => /только для своих/.test(x)), 'a rite tag for a non-member is refused');
    turn(st, '[CULT id=mother op=join]');
    r = DK.rite(st, 'mother', 'offering'); ok(r.ok && st.pc.gold === 85 && DK.sect(st, 'mother').fav === 1, 'offering: 15 gold at rank 1, favour +1');
    r = DK.rite(st, 'mother', 'offering'); ok(!r.ok && /сегодня/.test(r.why), 'once a day');
    st.day++; r = DK.rite(st, 'mother', 'offering'); ok(r.ok, 'the next day again');
    const hp0 = st.pc.hp; r = DK.rite(st, 'mother', 'blood'); ok(r.ok && st.pc.hp === hp0 - 4 && st.dk.bless === 1, 'blood rite: blood for a blessing');
    ok(/движок уже учёл обряд/.test(st.engineNote), 'the master is told the rite is counted');
    r = DK.rite(st, 'mother', 'vision'); ok(!r.ok && /свеча/.test(r.why), 'vision needs a black candle');
    G.E.addItem(st.pc, 'black_candle', 1); r = DK.rite(st, 'mother', 'vision'); ok(r.ok && r.send && !G.E.findItem(st.pc, 'black_candle'), 'vision burns the candle and goes to the story');
    r = DK.rite(st, 'mother', 'curse', { target: 'Капитан <img src=x onerror=alert(1)> Грета' }); ok(r.ok && st.dk.curse && !/[<>]/.test(st.dk.curse.name), 'curse: target name is cleaned');
    st.lastInput = 'осматриваюсь'; const cb = G.C.start(st, ['zombie', 'bandit'], {});
    ok(st.pc.effects.bless === 1 && st.dk.bless === 0, 'the blessing goes into the next fight');
    ok(st.dk.curse && !cb.enemies.some(e => e.dkCurse), 'a named curse waits for that person');
    cb.over = true; cb.result = 'victory'; G.C.finish(st);
    st.dk.curse = { name: '', turn: 0 }; const cb2 = G.C.start(st, ['bandit'], {}); ok(cb2.enemies[0].dkCurse && !st.dk.curse, 'a curse on «the next enemy» falls on the first one');
    const advs = []; G.CL.enemyAdv(st, cb2.enemies[0], advs); ok(advs.indexOf(-1) >= 0, 'the cursed enemy attacks with disadvantage');
    cb2.over = true; cb2.result = 'victory'; G.C.finish(st);
  }
  // ---------------------------------------------------------------- gifts in and out of a fight, holy water, grimoire, sect people killed
  {
    const st = mk('sewers'); st.pc.hp = st.pc.hpMax = 40; turn(st, '[CULT id=mother op=join]'); DK.learn(st, 'ember2', []); DK.learn(st, 'crow3', []);
    ok(st.pc.res.dk === 1, 'one charge at level 1');
    const cb = G.C.start(st, ['zombie'], {}); const c0 = st.pc.dk.corr; G.DK.cast(st, 'mother1', 0);
    ok(st.pc.res.dk === 0 && st.pc.dk.corr === c0 + 2 && cb.log.some(l => /☾ Слово гнили/.test(l.s || l.t || JSON.stringify(l))), 'a gift in a fight spends a charge and adds скверна');
    G.DK.cast(st, 'mother1', 0); ok(st.pc.res.dk === 0 && cb.log.some(l => /Тьма молчит/.test(JSON.stringify(l))), 'no charges: the darkness is silent');
    st.pc.hp = 10; const snap = [20]; cb.enemies[0].hp = 14; cb.enemies[0].dead = false; DK.paid(st, DK.GIFTS.mother1, cb, snap);
    ok(st.pc.hp === 13, 'a draining gift heals half the damage');
    cb.over = true; cb.result = 'victory'; G.C.finish(st);
    G.E.longRest(st.pc); ok(st.pc.res.dk === 1, 'charges come back on a long rest');
    st.pc.hp = 20; let r = DK.useOutside(st, 'crow3'); ok(r.ok && st.pc.temp >= 8 && /временных/.test(r.say), 'a ward gift outside a fight');
    G.E.longRest(st.pc); r = DK.useOutside(st, 'mother1'); ok(r.ok && /Слово гнили/.test(r.send), 'an attack gift outside a fight goes to the story');
    G.E.longRest(st.pc); st.pc.hp = 20; r = DK.useOutside(st, 'ember2'); ok(r.ok && st.pc.hp === 18, 'a blood gift costs hit points');
    st.pc.dk.corr = 45; r = DK.holyWater(st); ok(!r.ok, 'holy water needs the item'); G.E.addItem(st.pc, 'holy_water', 1); const hp1 = st.pc.hp; r = DK.holyWater(st);
    ok(r.ok && st.pc.dk.corr === 39 && st.pc.hp < hp1, 'holy water cleanses and burns the marked');
    G.E.addItem(st.pc, 'grimoire_dark', 1); const g0 = st.pc.dk.gifts.slice(); r = DK.readGrimoire(st);
    ok(r.ok && st.pc.dk.gifts.length >= g0.length && st.pc.dk.corr === 47 && !G.E.findItem(st.pc, 'grimoire_dark'), 'a grimoire teaches a gift, burns and adds скверна');
    const st2 = mk('gate', 'fighter'); st2.region = 'sewers'; G.DK.visit(st2); st2.lastInput = 'атакую'; const cb3 = G.C.start(st2, ['cult_adept'], {}); cb3.enemies.forEach(e => { e.hp = 0; e.dead = true; }); cb3.over = true; cb3.result = 'victory';
    const fin = G.C.finish(st2); ok(DK.sect(st2, 'mother').st === 'known' && /знаки «Дети Тихой Матери»/.test(fin.summary), 'killing sect people reveals the sect');
    const st3 = mk('sewers', 'fighter'); turn(st3, '[CULT id=mother op=join]'); st3.lastInput = 'атакую'; const cb4 = G.C.start(st3, ['cultist'], {}); cb4.enemies.forEach(e => { e.hp = 0; e.dead = true; }); cb4.over = true; cb4.result = 'victory'; G.C.finish(st3);
    ok(DK.sect(st3, 'mother').fav === -1, 'a member who kills the sect\'s people loses favour');
  }
  // ---------------------------------------------------------------- what the master sees, saves
  {
    const st = mk('sewers'); turn(st, '[CULT id=mother op=join]'); turn(st, '[DARK learn=ember]');
    const ctx = G.PR.context(st), i = ctx.indexOf('ТЁМНЫЕ СИЛЫ'), j = ctx.indexOf('СОСТОЯНИЕ (истина движка)');
    ok(i > 0 && j > i, 'the full context has the dark powers block before the engine state');
    ok(/«Дети Тихой Матери».*— ЗДЕСЬ/.test(ctx) && /Мать Ведана \(47 лет/.test(ctx) && /ГЕРОЙ И ТЬМА: скверна 11\/100/.test(ctx), 'the block: the sect here, its leader with age, the hero\'s скверна');
    ok(/«Кольцо Пепла»/.test(ctx), 'a sect the hero knows of is listed');
    ok(/ТЁМНЫЕ СИЛЫ, КУЛЬТЫ И СЕКТЫ/.test(G.PR.SYSTEM) && /дети никогда не жертвы/.test(G.PR.SYSTEM) && /не бывают сексуальными/.test(G.PR.SYSTEM), 'system prompt: tags and hard limits');
    const L = G.PR.expand(G.PR.SYSTEM_LITE); ok(/ТЬМА:/.test(L) && /\[CULT/.test(L) && L.length < 7200, 'lite system prompt carries the tags and stays small: ' + L.length);
    st.history = [{ role: 'user', content: 'x'.repeat(900) }, { role: 'assistant', content: 'y'.repeat(900) }, { role: 'user', content: 'z'.repeat(400) }]; st.summary = 's'.repeat(1500);
    const lite = G.PR.buildLite(st, 'хвост'), lsz = lite.reduce((a, m) => a + m.content.length, 0); ok(/ТЁМНЫЕ СИЛЫ:/.test(lite[0].content) && lsz < 16000, 'lite request carries the short block and stays under 16k: ' + lsz);
    const sj = JSON.parse(G.PR.state(st)); ok(sj.тьма && /11\/100/.test(sj.тьма.скверна) && sj.тьма.дары.length === 2 && /герой в её рядах/.test(sj.тьма.секты[0]), 'engine state carries the darkness');
    const st0 = mk('gate'); ok(!/ТЁМНЫЕ СИЛЫ/.test(G.PR.context(st0)) && JSON.parse(G.PR.state(st0)).тьма === undefined, 'nothing about the darkness when nothing is there');
    // a broken save
    st.dk = { sects: { bad: { st: 'member' }, mother: { st: 'zzz' }, pool: { st: 'member', rank: 99, fav: -10, rites: 'x' } }, bless: 'yes', curse: 7 };
    st.pc.dk = { corr: 500, gifts: ['nope', 'mother1', 'mother1', 5] }; delete G.R.SPELLS.dk_mother1; st.pc.res.dk = 99;
    const m = G.DM.migrate(JSON.parse(JSON.stringify(st)));
    ok(!m.dk.sects.bad && !m.dk.sects.mother && m.dk.sects.pool.rank === 4 && m.dk.sects.pool.fav === -3 && typeof m.dk.sects.pool.rites === 'object', 'migration cleans sects');
    ok(m.pc.dk.corr === 100 && m.pc.dk.gifts.join() === 'mother1' && m.pc.res.dk <= DK.max(m.pc) && G.R.SPELLS.dk_mother1 && m.dk.bless === 1 && m.dk.curse === null, 'migration cleans the hero\'s darkness and re-registers gifts');
  }
  { // ids like «constructor» / «__proto__» from the model are never found in the lookup tables (the tag fuzzer crashed on them)
    const st = mk('gate', 'fighter'); let threw = '';
    try { turn(st, '[сцена constructor]\n[SCENE __proto__]\n[NPC id=constructor rel=+1]\n[REP faction=constructor delta=1]\n[COMPANION: constructor name=__proto__]\n[CULT id=__proto__ op=join]\n[DARK learn=constructor]\n[RITE kind=toString sect=constructor]'); G.W.slice(st); G.PR.context(st); } catch (e) { threw = e.message; }
    ok(!threw && st.region === 'gate' && !Object.prototype.hasOwnProperty.call(st.rep || {}, 'constructor') && !Object.keys(st.npcRel || {}).length, 'prototype names are refused, nothing crashes: ' + threw);
    ok(G.W.regions.constructor === undefined && G.R.ITEMS.toString === undefined && G.NP.CANON.__proto__ === undefined, 'lookup tables have no prototype');
  }
  // ---------------------------------------------------------------- the whole pipeline with the mock master
  {
    G.LLM.mock = (m) => G.MOCK.reply(m); G.MOCK.malformed = false;
    const st = mk('sewers'); st.pc.hp = st.pc.hpMax = 40; G.DK.visit(st);
    await G.DM.player(st, 'Иду к «Дети Тихой Матери» и прошу принять меня к ним. Готов пройти их испытание.', hooks());
    ok(DK.sect(st, 'mother').st === 'member' && st.pc.dk.gifts[0] === 'mother1', 'pipeline: joining through the master');
    ok(knows(st, /Ведана/), 'pipeline: Мать Ведана, who spoke to the hero, is in «Знакомые» at once');
    await G.DM.player(st, 'провожу кровавый обряд у чаши', hooks()); ok(st.dk.bless === 1, 'pipeline: a blood rite through the master');
    await G.DM.player(st, 'заключаю договор с Исчадием Пепла', hooks()); ok(st.pc.dk.gifts.indexOf('ember1') >= 0 && st.pc.dk.corr >= 18, 'pipeline: a pact gives a gift and скверна: ' + st.pc.dk.corr);
    const c1 = st.pc.dk.corr; await G.DM.player(st, 'прошу священника очистить меня от скверны', hooks()); ok(st.pc.dk.corr === c1 - 10, 'pipeline: cleansing');
    await G.DM.player(st, 'Осторожно расспрашиваю о «Дети Омута»: где они собираются', hooks()); ok(DK.sect(st, 'pool').st === 'known', 'pipeline: learning the truth about another sect');
    await G.DM.player(st, 'сжигаю их логово дотла', hooks()); ok(DK.sect(st, 'mother').st === 'gone', 'pipeline: burning the lair destroys the sect');
  }
  console.log((bad ? 'FAILED ' : 'V064 OK ') + n + (bad ? ' checks, ' + bad + ' failed' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL threw', e && e.stack); process.exit(1); });
