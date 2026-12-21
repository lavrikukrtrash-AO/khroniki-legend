// v0.6.5: war on factions — any faction can be broken (strength, weak points from the world) and then destroyed, subdued or spared;
// never in one turn. Checks: data, tags, war / blows / broken / destroy / submit / peace / recovery, the head's death and won fights
// as blows, consequences (rep, alignment, xp, influence, followers, closed shops), the cult as the sect, what the master sees, saves,
// the whole pipeline through the mock.
// Usage: node tests/v065.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const FW = G.FW, DK = G.DK;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (region, gender) => { const cls = 'fighter'; const st = G.DM.newState(G.E.newChar({ name: gender === 'm' ? 'Тарас' : 'Ирис', race: 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: gender || 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }), 1); st.region = region || 'gate'; return st; };
const turn = (st, raw, prose) => { const p = G.P.parse((prose || 'Проза хода.') + '\n' + (raw || '')); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); st.log.push({ t: 'dm', s: p.prose, chips: ch }); G.NP.scan(st, v, p.prose); return { v, ch, p }; };
const S = (st, id) => FW.status(st, id), STR = (st, id) => FW.str(st, id);
const fight = (st, keys) => { G.C.start(st, keys); st.combat.enemies.forEach(e => { e.hp = 0; e.dead = true; }); st.combat.result = 'victory'; st.combat.over = true; G.C.finish(st); };

(async () => {
  // ---------------------------------------------------------------- 1. data
  {
    ok(FW.ALL.length === 12 && ['bandits', 'marauders', 'court'].every(k => G.W.factions[k] && G.AL.FACTION[k]), 'twelve factions, three new ones with reactions');
    FW.IDS.forEach(id => { const F = FW.F[id];
      ok(G.W.factions[id] && F.max >= 2 && F.max <= 8, id + ': exists, strength 2..8');
      ok(F.regions.length && F.regions.every(r => G.W.regions[r]), id + ': lands exist');
      ok(F.weak.length >= 3 && new Set(F.weak.map(w => w.id)).size === F.weak.length && F.weak.every(w => w.n >= 1 && w.n <= 2 && w.t.length > 5), id + ': weak points');
      const hd = FW.head(id); ok(hd && G.W.npcs[hd.id] && G.W.npcs[hd.id].adult !== false, id + ': its head is a world NPC: ' + (hd && hd.name));
      ok(F.weak.filter(w => w.npc).every(w => G.W.npcs[w.npc]), id + ': weak-point people exist');
      ok(F.mons.every(m => G.R.MONSTERS[m]), id + ': fighters exist');
      ok(F.ally.concat(F.rival).every(x => G.W.factions[x] && x !== id), id + ': allies and rivals exist');
      ok(F.weak.reduce((a, w) => a + w.n, 0) >= F.max || id === 'church' || id === 'court' || id === 'barrow' || id === 'guild' || id === 'bandits', id + ': weak points can break it (or ordinary blows finish the big ones)');
    });
    ok(!FW.F.cult && FW.ALL.indexOf('cult') >= 0, 'the cult is a faction but not in the war track (it is the sect)');
    ok(/FACTION id=<id> op=war/.test(G.PR.SYSTEM) && /widows = «Псы Вдовы»/.test(G.PR.SYSTEM) && /court = «Королевский двор Вельмарки»/.test(G.PR.SYSTEM), 'the rules carry the tag and the id legend');
    ok(/\[REP faction=<church\|inquisition\|cult\|widows\|doctors\|barrow\|guild\|river\|silent\|bandits\|marauders\|court>/.test(G.PR.SYSTEM), 'REP lists every faction');
    ok(/FACTION id=</.test(G.PR.SYSTEM_LITE) && /не резня мирных/.test(G.PR.SYSTEM_LITE) && /дети и непричастные не гибнут/.test(G.PR.SYSTEM), 'the limits are in both rule sets');
    // secrets of the lines are not in the public text of a weak point
    ok(FW.F.church.weak.find(w => w.id === 'cup').s && FW.F.court.weak.find(w => w.id === 'plot').s && FW.F.doctors.weak.find(w => w.id === 'cellar').s && FW.F.inquisition.weak.find(w => w.id === 'rash').s, 'line secrets are marked secret');
    ok(!/сыпь/.test(FW.F.inquisition.weak.find(w => w.id === 'head').t) && !/Грета/.test(FW.F.church.weak.find(w => w.id === 'treasury').t) && !/Руж/.test(FW.F.barrow.weak.find(w => w.id === 'head').t), 'public weak points carry no secrets');
  }
  // ---------------------------------------------------------------- 2. resolving and tags
  {
    const R = FW.resolve;
    ok(R('Псы Вдовы') === 'widows' && R('псов вдовы') === 'widows' && R('widows') === 'widows' && R('Капитан Грета') === 'widows', 'widows');
    ok(R('Инквизиция') === 'inquisition' && R('Орден Пепельного Креста') === 'inquisition' && R('Церковь') === 'church' && R('Соляная гильдия') === 'guild' && R('Речное братство') === 'river', 'others by name');
    ok(R('Вольница Богдана Чёрного') === 'bandits' && R('мародёры Ефросиньи') === 'marauders' && R('Королевский двор') === 'court' && R('Курганный народ') === 'barrow' && R('Молчальники') === 'silent' && R('Чумные лекари') === 'doctors', 'the new ones and the rest');
    ok(R('Дети Тихой Матери') === 'cult' && R('Братство Чёрного Кургана') === '' && R('') === '' && R('__proto__') === '' && R('constructor') === '', 'the cult; a sect is no faction; prototype names are nothing');
    const st = mk('gate');
    let v = G.P.validate(st, G.P.parse('x [FACTION id=widows op=blow at=pay why="перекупила роту"]').tags); let e = v.apply.find(x => x.k === 'fw');
    ok(e && e.f === 'widows' && e.op === 'blow' && e.at === 'pay', 'key=value form');
    v = G.P.validate(st, G.P.parse('x [ФРАКЦИЯ Псы Вдовы удар казарма]').tags); e = v.apply.find(x => x.k === 'fw'); ok(e && e.f === 'widows' && e.op === 'blow' && e.at === 'camp', 'Russian positional form with a weak point by a word: ' + JSON.stringify(v.apply));
    v = G.P.validate(st, G.P.parse('x [FACTION id=widows op=blow at="капитан Грета"]').tags); ok(v.apply.find(x => x.k === 'fw').at === 'head', 'a weak point by its person');
    v = G.P.validate(st, G.P.parse('x [FACTION id=nobody op=war]').tags); ok(!v.apply.some(x => x.k === 'fw') && /неизвестная фракция/.test(v.rejected.join()), 'unknown faction refused');
    v = G.P.validate(st, G.P.parse('x [FACTION id=widows]').tags); ok(/не указано/.test(v.rejected.join()), 'no op refused');
    v = G.P.validate(st, G.P.parse('x [FACTION id=widows op=blow] [FACTION id=widows op=blow at=pay]').tags); ok(v.apply.filter(x => x.k === 'fw').length === 1, 'one faction entry a turn');
    v = G.P.validate(st, G.P.parse('x [FACTION id=cult op=war]').tags); ok(!v.apply.length && /секта/.test(v.rejected.join()), 'the cult: war goes through [CULT]');
    let threw = false; try { turn(st, '[FACTION id=__proto__ op=war] [FACTION id=constructor op=destroy] [FACTION id=toString op=blow at=__proto__]'); } catch (x) { threw = x; }
    ok(!threw && !Object.prototype.hasOwnProperty.call(st.fw.f, '__proto__') && Object.keys(st.fw.f).length === 0 && ({}).polluted === undefined, 'prototype names do not crash or create anything: ' + threw);
  }
  // ---------------------------------------------------------------- 3. war, blows, broken, destroy
  {
    const st = mk('gate'), xp0 = st.pc.xp, inf0 = st.power.influence;
    let r = turn(st, '[FACTION id=widows op=destroy]');
    ok(S(st, 'widows') === 'calm' && /ещё не сломлена \(сила 4\/4\).*head, pay, gate, camp/.test(r.v.rejected.join()), 'no destroying a whole faction in one turn: ' + r.v.rejected.join());
    r = turn(st, '[FACTION id=widows op=war]');
    ok(S(st, 'widows') === 'war' && st.rep.widows === -2 && r.ch.some(c => /война с «Псы Вдовы» \(сила 4\/4\)/.test(c)), 'war: rep −2, chip');
    r = turn(st, '[FACTION id=widows op=war]'); ok(/и так война/.test(r.v.rejected.join()), 'war twice is refused');
    r = turn(st, '[FACTION id=widows op=blow at=pay]'); ok(STR(st, 'widows') === 2 && r.ch.some(c => /жалованье/.test(c) && /2\/4/.test(c)), 'a strong weak point: −2');
    r = turn(st, '[FACTION id=widows op=blow at=pay]'); ok(STR(st, 'widows') === 1 && /уже использовано/.test(r.v.rejected.join()), 'a used weak point counts as an ordinary blow');
    ok(st.journal.some(j => /Война с «Псы Вдовы»/.test(j.s)), 'journal: the war');
    const shop0 = G.TR.here(st).indexOf('dorota') >= 0;
    r = turn(st, '[FACTION id=widows op=blow why="перебили караул"]'); ok(S(st, 'widows') === 'broken' && STR(st, 'widows') === 0 && r.ch.some(c => /сломлена/.test(c)), 'strength 0: broken');
    r = turn(st, '[FACTION id=widows op=blow]'); ok(/уже сломлена/.test(r.v.rejected.join()), 'no blows on a broken faction');
    const riv0 = st.rep.river || 0;
    r = turn(st, '[FACTION id=widows op=destroy]');
    ok(S(st, 'widows') === 'gone' && r.ch.some(c => /† фракция «Псы Вдовы» уничтожена/.test(c)), 'destroyed');
    ok(st.pc.xp > xp0 && st.power.influence === inf0 + 6 && st.rep.river === riv0 + 1, 'xp, influence +6, the rival (Речное братство) warms up');
    ok(shop0 && G.TR.here(st).indexOf('dorota') < 0 && G.TR.resolve(st, { npc: 'Маркитантка Дорота' }) === null && G.TR.resolve(st, { npc: 'Дорота' }) === null, 'the faction\'s shop (Маркитантка Дорота) is closed and not reopened as a stray stall');
    ok(G.TR.resolve(st, { npc: 'Бродячий лудильщик' }) !== null, 'other stray stalls still open');
    ok(G.AL.reaction(st, 'widows') === '† уничтожена' && /Псы Вдовы — † уничтожена/.test(G.PR.context(st)) , 'reaction everywhere: † уничтожена');
    r = turn(st, '[REP faction=widows delta=1]'); ok(st.rep.widows === -2 && /уничтожена/.test(r.v.rejected.join()), 'no reputation with a destroyed faction');
    r = turn(st, '[FACTION id=widows op=war]'); ok(S(st, 'widows') === 'gone' && /не возродить/.test(r.v.rejected.join()), 'a destroyed faction stays destroyed');
    ok(st.journal.some(j => /уничтожена героем.*Без роты/.test(j.s)), 'journal: the fall and what comes after');
  }
  {
    const st = mk('upper'); const lc0 = st.pc.al.lc, inq0 = st.rep.inquisition || 0, cult0 = st.rep.cult || 0, doc0 = st.rep.doctors || 0;
    for (const w of ['head', 'cup', 'cathedral', 'treasury', 'flock']) turn(st, '[FACTION id=church op=blow at=' + w + ']');
    ok(S(st, 'church') === 'broken', 'the Church: all its weak points break it (8)');
    ok(st.rep.inquisition === inq0 - 1, 'its ally the Inquisition turned cold at the war');
    turn(st, '[FACTION id=church op=destroy]');
    ok(st.pc.al.lc === lc0 - 1 && st.rep.inquisition === inq0 - 2 && st.rep.doctors === doc0 + 1 && st.rep.cult === cult0 + 1, 'destroying the Church: toward chaos, the ally colder, rivals warmer');
    ok(G.TR.here(st).every(k => G.TR.M[k].faction !== 'church'), 'church shops closed');
  }
  // ---------------------------------------------------------------- 4. submit, peace, spare, recovery
  {
    const st = mk('skit'); st.power.org = { name: 'Серые', kind: 'order' }; const f0 = st.power.followers;
    turn(st, '[FACTION id=silent op=blow at=head]'); ok(S(st, 'silent') === 'broken', 'two-strength Молчальники broken by their head');
    let r = turn(st, '[FACTION id=silent op=submit]');
    ok(S(st, 'silent') === 'vassal' && STR(st, 'silent') === 1 && st.power.followers === f0 + 10 && st.rep.silent >= 1 && r.ch.some(c => /подчинена герою/.test(c)), 'subdued: serves the hero, followers +10, rep ≥ 1');
    ok(/подчинены герою/.test(G.AL.reaction(st, 'silent')), 'reaction: subdued');
    r = turn(st, '[FACTION id=silent op=submit]'); ok(/только сломленную/.test(r.v.rejected.join()), 'submit only a broken faction');
    r = turn(st, '[FACTION id=silent op=war]'); ok(S(st, 'silent') === 'war', 'a subdued faction can be fought again');
    const st2 = mk('lower');
    turn(st2, '[FACTION id=doctors op=blow at=masks]'); r = turn(st2, '[FACTION id=doctors op=peace]'); ok(S(st2, 'doctors') === 'calm' && STR(st2, 'doctors') === 1 && r.ch.some(c => /мир с «Чумные лекари»/.test(c)), 'peace keeps the damage');
    r = turn(st2, '[FACTION id=doctors op=peace]'); ok(/нет войны/.test(r.v.rejected.join()), 'peace without war refused');
    st2.day += 4; turn(st2, ''); ok(STR(st2, 'doctors') === 1, 'no recovery before five days');
    st2.day += 1; turn(st2, ''); ok(STR(st2, 'doctors') === 2, 'one strength back after five days of peace');
    turn(st2, '[FACTION id=doctors op=blow at=head]'); ok(S(st2, 'doctors') === 'broken', 'broken'); r = turn(st2, '[FACTION id=doctors op=peace]'); ok(S(st2, 'doctors') === 'calm' && STR(st2, 'doctors') === 0 && r.ch.some(c => /пощажена/.test(c)), 'spared');
    turn(st2, '[FACTION id=doctors op=war]'); st2.day += 10; turn(st2, ''); ok(STR(st2, 'doctors') === 0, 'no recovery at war');
  }
  // ---------------------------------------------------------------- 5. the head's death, won fights
  {
    const st = mk('upper'); let r = turn(st, '[DEATH name="Брат Ансельм" by=hero]');
    ok(S(st, 'inquisition') === 'war' && STR(st, 'inquisition') === 3 && r.ch.some(c => /война с «Орден Пепельного Креста/.test(c)) && r.ch.some(c => /брат Ансельм \(сила 3\/5\)/.test(c)), 'the hero kills the head: war, −2: ' + JSON.stringify(r.ch));
    const st2 = mk('capital'); r = turn(st2, '[DEATH name="Барон Ростислав Сторож"]');
    ok(S(st2, 'court') === 'calm' && STR(st2, 'court') === 6 && r.ch.some(c => /Сторож и столичная стража/.test(c)), 'a weak-point person dies, not by the hero: weakened, no war');
    const st3 = mk('skit'); turn(st3, '[FACTION id=silent op=blow at=skit]'); turn(st3, '[FACTION id=silent op=blow]'); turn(st3, '[FACTION id=silent op=submit]');
    r = turn(st3, '[DEATH name="Отец Пимен" by=hero]'); ok(S(st3, 'silent') === 'broken' && r.ch.some(c => /восстала/.test(c)), 'killing the head of a subdued faction: it rises, and breaks again');
    // a death in the master's prose through the whole turn
    const st4 = mk('frontier'); G.LLM.mock = () => 'Ты вгоняешь клинок атаману Богдану под рёбра, и Богдан Чёрный падает замертво в пыль у костра.'; await G.DM.player(st4, 'Убиваю Богдана', hooks()); G.LLM.mock = null;
    const last = st4.log.filter(e => e.t === 'dm').pop();
    ok(FW.get(st4, 'bandits') && STR(st4, 'bandits') === 3 && last.chips.some(c => /атаман Богдан Чёрный/.test(c)), 'a head killed in prose: the blow shows under the story: ' + JSON.stringify(last.chips));
    // fights
    const st5 = mk('frontier'); fight(st5, ['bandit', 'bandit']); ok(!FW.get(st5, 'bandits') || STR(st5, 'bandits') === 5, 'not at war: a fight is just a fight');
    turn(st5, '[FACTION id=bandits op=war]'); fight(st5, ['bandit', 'bandit']);
    ok(STR(st5, 'bandits') === 4 && /их люди разбиты в бою/.test(st5.lastCombat.summary), 'at war, their land, their people: −1: ' + st5.lastCombat.summary.slice(-90));
    fight(st5, ['bandit']); ok(STR(st5, 'bandits') === 4, 'one such blow a day');
    st5.day++; st5.region = 'gate'; fight(st5, ['bandit']); ok(STR(st5, 'bandits') === 4, 'not in their land: no blow');
    st5.region = 'kurya'; fight(st5, ['wolf']); ok(STR(st5, 'bandits') === 4, 'not their people: no blow');
    fight(st5, ['bandit']); ok(STR(st5, 'bandits') === 3, 'their land (Курья Слобода), their people, a new day: −1');
  }
  // ---------------------------------------------------------------- 6. the cult is the sect
  {
    const st = mk('sewers'); const r = turn(st, '[FACTION id=cult op=destroy]');
    ok(DK.sect(st, 'mother').st === 'gone' && S(st, 'cult') === 'gone' && G.AL.reaction(st, 'cult') === '† уничтожена', 'destroying the faction «Дети Тихой Матери» destroys the sect');
    const st2 = mk('sewers'); turn(st2, '[CULT id=mother op=destroy]'); ok(S(st2, 'cult') === 'gone', 'and the other way round');
    ok(/«Дети Тихой Матери» \[id=cult\]: уничтожены/.test(FW.block(st2)), 'the master sees it');
  }
  // ---------------------------------------------------------------- 7. what the master sees
  {
    const st = mk('gate');
    let b = FW.block(st); ok(/«Псы Вдовы» \[id=widows\] — ЗДЕСЬ: сила 4\/4\. Глава: Капитан Грета Вдовья\. Слабые места: head, pay, gate, camp/.test(b), 'a faction here: strength, head, weak points: ' + b);
    ok(FW.block(mk('olkhovka')) === '', 'nothing to say: no block');
    turn(st, '[FACTION id=widows op=war]'); b = FW.block(st);
    ok(/ВОЙНА с героем: сила 4\/4/.test(b) && /pay — жалованье/.test(b) && /Как мстят: ворота закрыты/.test(b) && /Их враги \(могут помочь герою\): «Речное братство»/.test(b), 'at war: weak points in full, retaliation, who can help');
    const st2 = mk('capital'); turn(st2, '[FACTION id=court op=war]'); ok(/plot — заговор.*\[тайна: герой должен её раскрыть\]/.test(FW.block(st2)), 'a secret weak point is marked for the master');
    ok(/«Королевский двор Вельмарки» \[court\]: война, сила 8\/8/.test(FW.lite(st2)), 'the backup master\'s line');
    const o = JSON.parse(G.PR.state(st2)); ok(o.фракции && /Королевский двор Вельмарки \(сила 8\/8\)/.test(o.фракции.война[0]), 'state: фракции.война');
    ok(/ФРАКЦИИ \(истина движка/.test(G.PR.context(st2)) && G.PR.context(st2).indexOf('ФРАКЦИИ') < G.PR.context(st2).indexOf('СОСТОЯНИЕ (истина движка)'), 'context: the block before the state');
    const lite = G.PR.buildLite(st2).map(m => m.content).join('\n'); ok(/ФРАКЦИИ: «Королевский двор/.test(lite) && lite.length <= 16000, 'lite prompt: the line, size ' + lite.length);
    ok(/Отношение фракций:.*Королевский двор Вельмарки — война \(сила 8\/8\)/.test(G.PR.context(st2)), 'the faction attitudes line shows the war');
  }
  // ---------------------------------------------------------------- 8. saves
  {
    const st = mk('gate'); turn(st, '[FACTION id=widows op=blow at=pay]');
    st.fw.f.bogus = { st: 'war' }; st.fw.f.church = { st: 'zzz' }; st.fw.f.widows.hits.nope = 3; st.fw.f.widows.str = 99; st.fw.q = [1, 'x', null];
    const s2 = G.DM.migrate(JSON.parse(JSON.stringify(st)));
    ok(s2 && !s2.fw.f.bogus && !s2.fw.f.church && s2.fw.f.widows.str === 4 && !('nope' in s2.fw.f.widows.hits) && s2.fw.f.widows.hits.pay && JSON.stringify(s2.fw.q) === '["x"]', 'a broken save is cleaned: ' + JSON.stringify(s2.fw));
    const s3 = G.DM.migrate(Object.assign(JSON.parse(JSON.stringify(mk('gate'))), { fw: 'junk' })); ok(s3 && s3.fw && typeof s3.fw.f === 'object', 'junk fw replaced');
    const old = JSON.parse(JSON.stringify(mk('gate'))); delete old.fw; const s4 = G.DM.migrate(old); ok(s4 && S(s4, 'widows') === 'calm' && STR(s4, 'widows') === 4, 'an old save: all factions at peace and whole');
    // a live record stays live (the bug of re-creating records on every read)
    const st5 = mk('gate'); const x = FW.touch(st5, 'widows'); FW.str(st5, 'widows'); x.str = 1; ok(STR(st5, 'widows') === 1, 'records are not re-created on read');
  }
  // ---------------------------------------------------------------- 9. the whole pipeline through the mock (the tab's own lines)
  {
    G.setJSON('dq_llm', { preset: 'builtin' }); G.LLM.mock = (m) => G.MOCK.reply(m); G.MOCK.malformed = false;
    const st = mk('gate'); const say = t => G.DM.player(st, t, hooks());
    await say('Открыто выступаю против «Псы Вдовы»: больше никаких сделок — я их сломаю.'); ok(S(st, 'widows') === 'war', 'pipeline: war');
    await say('Бью по «Псы Вдовы»: жалованье: маркграф не платит третий месяц — перекупить или распустить роту.'); ok(STR(st, 'widows') === 2, 'pipeline: blow on the pay (−2)');
    await say('Бью по «Псы Вдовы»: казарма и обоз у ворот.'); ok(STR(st, 'widows') === 1, 'pipeline: blow on the camp');
    await say('Бью по «Псы Вдовы»: карантинные ворота: отбить или открыть для всех.'); ok(S(st, 'widows') === 'broken', 'pipeline: broken');
    await say('Добиваю «Псы Вдовы»: их знамя больше не поднимется.'); ok(S(st, 'widows') === 'gone', 'pipeline: destroyed');
    const dm = st.log.filter(e => e.t === 'dm').pop(); ok(dm.chips.some(c => /† фракция «Псы Вдовы» уничтожена/.test(c)) && !/\[FACTION/.test(dm.s), 'pipeline: chip shown, tag hidden');
    const st2 = mk('zlotograd'); const say2 = t => G.DM.player(st2, t, hooks());
    await say2('Бью по «Мародёры Ефросиньи»: атаманша Ефросинья.'); ok(S(st2, 'marauders') === 'war' && STR(st2, 'marauders') === 1, 'pipeline: a first blow starts the war');
    await say2('Бью по «Мародёры Ефросиньи»: склады награбленного в руинах.'); ok(S(st2, 'marauders') === 'broken', 'pipeline: broken');
    await say2('Требую, чтобы «Мародёры Ефросиньи» склонилась передо мной и служила мне.'); ok(S(st2, 'marauders') === 'vassal', 'pipeline: subdued');
    await say2('Открыто выступаю против «Мародёры Ефросиньи»: больше никаких сделок — я их сломаю.'); await say2('Ищу мира с «Мародёры Ефросиньи»: предлагаю переговоры.'); ok(S(st2, 'marauders') === 'calm', 'pipeline: war again, then peace');
  }
  console.log((bad ? 'FAILED ' : 'V065 OK ') + n + (bad ? ' checks, ' + bad + ' failed' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL threw', e && e.stack); process.exit(1); });
