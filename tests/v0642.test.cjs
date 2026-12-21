// v0.6.4.2: the hero asked to join «Дети Тихой Матери» and was accepted into «Певчие Соли». The master saw sect names but had to
// guess the ids (mother sings lullabies and has the rank «Певчая» → «choir»), and the engine's own resolver took any «певч» for
// choir. Checks: ids in every sect line, an id legend in the rules, a resolver with no «певч» clash, a join checked against the
// player's words, the whole turn through the mock, and a one-time repair of saves where the join went to the wrong sect.
// Usage: node tests/v0642.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const DK = G.DK;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (region, cls, gender) => { cls = cls || 'warlock'; const st = G.DM.newState(G.E.newChar({ name: gender === 'm' ? 'Тарас' : 'Ирис', race: 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: gender || 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }), 1); st.region = region || 'gate'; return st; };
const val = (st, input, tag) => { st.lastInput = input; return G.P.validate(st, G.P.parse('Текст. ' + tag).tags); };
const joinLine = (sid) => 'Иду к «' + DK.SECTS[sid].name + '» и прошу принять меня к ним. Готова пройти их испытание и заплатить их цену.'; // the «Просить посвящения» button
const isIn = (st, sid) => DK.isIn(DK.sect(st, sid));

(async () => {
  // ---------------------------------------------------------------- 1. resolver
  {
    const R = DK.resolve;
    ok(R('Певчая Тихой Матери') === 'mother', '«Певчая Тихой Матери» (the base game fanatic) is mother');
    ok(R('Певчие Соли') === 'choir' && R('певчая соли') === 'choir' && R('Запевала Агафья') === 'choir' && R('Соляная дева') === 'choir', 'choir by its own names');
    ok(R('Дети Тихой Матери') === 'mother' && R('детей тихой матери') === 'mother' && R('Мать Ведана') === 'mother' && R('Тихая Мать') === 'mother', 'mother by its own names');
    ok(R('Певчая') === '' && R('певчие') === '', 'a bare rank «Певчая» is no sect (both sects have it)');
    ok(R('choir') === 'choir' && R('Mother') === 'mother' && R(' crow ') === 'crow', 'ids, any case');
    ok(R('Братство Чёрного Кургана') === 'crow' && R('Ковен Кривого бора') === 'coven' && R('Орден Мёртвого Венца') === 'crown' && R('Кольцо Пепла') === 'ember' && R('Дети Омута') === 'pool', 'every other sect by name');
    DK.IDS.forEach(sid => { const S = DK.SECTS[sid]; ok(R(S.name) === sid && R(S.leader.name) === sid, sid + ': name and head resolve to it'); });
    // the sects' own texts no longer point at another sect
    DK.IDS.forEach(sid => { const S = DK.SECTS[sid]; [S.name, S.short, S.leader.name].concat(S.ranks.slice(1).join('|').split('|')).forEach(t => { const r = R(t); ok(r === '' || r === sid, sid + ': «' + t + '» → ' + r); }); });
  }
  // ---------------------------------------------------------------- 2. a sect named outright
  {
    ok(DK.named('В подвале тишина, вороны кричат, щепоть соли, тёмный омут, власть и курган за рекой.').length === 0, 'ordinary words name no sect');
    ok(JSON.stringify(DK.named('Мать Ведана и Запевала Агафья')) === '["mother","choir"]', 'two heads, two sects');
    ok(JSON.stringify(DK.named('Омутник Влас')) === '["pool"]' && JSON.stringify(DK.named('к Власу')) === '["pool"]' && !DK.named('власть').length, 'Влас, not «власть»');
    DK.IDS.forEach(sid => ok(JSON.stringify(DK.named(joinLine(sid))) === JSON.stringify([sid]), 'the join button line names exactly ' + sid));
    ok(DK.JOIN_RE.test(joinLine('mother').toLowerCase()) && DK.JOIN_RE.test('хочу вступить к ним') && !DK.JOIN_RE.test('осторожно расспрашиваю о них'), 'join words');
  }
  // ---------------------------------------------------------------- 3. the join checked against the player's words
  {
    const st = mk('solvych');
    let v = val(st, joinLine('mother'), '[CULT id=choir op=join]');
    const e = v.apply.find(x => x.k === 'dk' && x.op === 'join');
    ok(e && e.sect === 'mother', 'the player asked for mother, the tag said choir → mother: ' + JSON.stringify(v.apply));
    ok(v.rejected.some(r => /Дети Тихой Матери/.test(r) && /Певчие Соли/.test(r)), 'the master is told: ' + JSON.stringify(v.rejected));
    const ch = G.P.apply(st, v);
    ok(isIn(st, 'mother') && !isIn(st, 'choir'), 'the hero is in Дети Тихой Матери, not Певчие Соли');
    ok(ch.some(c => /принята в «Дети Тихой Матери» — Слушающая/.test(c)), 'the chip says so: ' + JSON.stringify(ch));
    ok(DK.hero(st.pc).gifts[0] === 'mother1', 'and the gift is mother\'s');
    const st2 = mk('solvych');
    v = val(st2, 'Да. Я готова пройти испытание.', '[CULT id=choir op=join]'); ok(v.apply.find(x => x.k === 'dk').sect === 'choir' && !v.rejected.length, 'no sect in the player\'s words → the master\'s choice stands');
    v = val(st2, 'Отказываю Матери Ведане и прошу Запевалу Агафью принять меня.', '[CULT id=choir op=join]'); ok(v.apply.find(x => x.k === 'dk').sect === 'choir', 'two sects named → the master\'s choice stands');
    v = val(st2, joinLine('choir'), '[CULT id=choir op=join]'); ok(v.apply.find(x => x.k === 'dk').sect === 'choir' && !v.rejected.length, 'the right tag is left alone');
    v = val(st2, joinLine('mother'), '[CULT id=mother op=join]'); ok(v.apply.find(x => x.k === 'dk').sect === 'mother' && !v.rejected.length, 'mother asked, mother tagged');
    v = val(st2, joinLine('mother'), '[CULT id=choir op=reveal]'); ok(v.apply.find(x => x.k === 'dk').sect === 'choir', 'only join / lead are re-aimed, a reveal is the master\'s');
    v = val(st2, 'Бросаю вызов главе «Дети Омута»: отныне секта пойдёт за мной.', '[CULT id=mother op=lead]'); ok(v.apply.find(x => x.k === 'dk').sect === 'pool', 'lead is re-aimed too');
    v = val(st2, '', '[CULT sect="Певчая Тихой Матери" op=reveal]'); ok(v.apply.find(x => x.k === 'dk').sect === 'mother', 'a tag naming the sect by «Певчая Тихой Матери» is mother');
    v = val(st2, '', '[CULT id=Певчая op=join]'); ok(!v.apply.some(x => x.k === 'dk') && v.rejected.some(r => /неизвестная секта/.test(r)), 'a bare rank in a tag is refused, not guessed');
  }
  // ---------------------------------------------------------------- 4. what the master sees
  {
    const st = mk('solvych'); DK.touch(st, 'mother').st = 'known';
    const b = DK.block(st);
    ok(/«Певчие Соли» \[id=choir\]/.test(b) && /«Дети Тихой Матери» \[id=mother\]/.test(b), 'every sect line carries its id');
    ok(/mother = «Дети Тихой Матери»/.test(G.PR.SYSTEM) && /choir = «Певчие Соли»/.test(G.PR.SYSTEM) && /ту секту, которую назвал игрок/.test(G.PR.SYSTEM), 'the rules carry the id legend');
    ok(/mother = «Дети Тихой Матери»/.test(G.PR.SYSTEM_LITE) && DK.IDS.every(sid => G.PR.SYSTEM_LITE.indexOf(sid + ' = «') >= 0), 'the short rules too');
    ok(/«Певчие Соли» \[choir\] здесь/.test(DK.lite(st)) && /«Дети Тихой Матери» \[mother\]/.test(DK.lite(st)), 'the backup master\'s line carries ids: ' + DK.lite(st));
    const ctx = G.PR.context(st); ok(/\[id=choir\]/.test(ctx), 'the context has them');
    DK.applyOne(st, { k: 'dk', op: 'join', sect: 'mother' }, [], []);
    ok(/Дети Тихой Матери \[mother\]: герой в её рядах/.test(G.PR.state(st)), 'the state line too: ' + JSON.parse(G.PR.state(st)).тьма.секты);
    const st3 = mk('solvych'); DK.touch(st3, 'crow'); const b3 = DK.block(st3); ok(/«Братство Чёрного Кургана» \[crow\]/.test(b3), 'rumours carry ids');
  }
  // ---------------------------------------------------------------- 5. the whole turn through the mock
  {
    G.setJSON('dq_llm', { preset: 'builtin' });
    const st = mk('solvych'); DK.touch(st, 'mother').st = 'known';
    G.LLM.mock = () => 'Запевала Агафья долго слушает тебя, потом кивает и касается твоего лба солёными пальцами. — Теперь ты слушаешь вместе с нами.\n[CULT id=choir op=join]';
    const hooks = { llm: (m, o, onD) => G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })), onStream: () => {} };
    await G.DM.player(st, joinLine('mother'), hooks);
    G.LLM.mock = null;
    ok(isIn(st, 'mother') && !isIn(st, 'choir'), 'pipeline: the hero who asked for mother is in mother');
    const dm = st.log.filter(e => e.t === 'dm').pop(); ok(dm && dm.chips.some(c => /Дети Тихой Матери/.test(c)) && !dm.chips.some(c => /Певчие Соли/.test(c)), 'pipeline chips: ' + JSON.stringify(dm && dm.chips));
    ok(/Дети Тихой Матери/.test(st.engineNote || '') && /\[?id=mother/.test(st.engineNote || ''), 'the next turn is told: ' + st.engineNote);
  }
  // ---------------------------------------------------------------- 6. repair of an old save
  {
    const mkBug = () => { const st = mk('solvych'); delete st.dk.fix642; DK.touch(st, 'mother').st = 'known'; DK.touch(st, 'choir');
      const ch = [], rej = []; DK.applyOne(st, { k: 'dk', op: 'join', sect: 'choir' }, ch, rej);
      st.log.push({ t: 'pl', s: joinLine('mother') }, { t: 'dm', s: 'Запевала Агафья принимает тебя.', chips: ch }); return st; };
    const st = mkBug(); const corr0 = DK.hero(st.pc).corr, al0 = st.pc.al.ge, cult0 = (st.rep || {}).cult || 0;
    ok(isIn(st, 'choir') && DK.hero(st.pc).gifts.indexOf('choir1') >= 0, 'precondition: the old bug put the hero in choir with choir\'s gift');
    const s2 = G.DM.migrate(JSON.parse(JSON.stringify(st)));
    ok(isIn(s2, 'mother') && DK.sect(s2, 'mother').rank === 1 && !isIn(s2, 'choir') && DK.sect(s2, 'choir').st === 'known', 'on load: in mother, rank 1; choir merely known');
    const h = DK.hero(s2.pc); ok(h.gifts.indexOf('mother1') >= 0 && h.gifts.indexOf('choir1') < 0, 'mother\'s gift instead of choir\'s: ' + JSON.stringify(h.gifts));
    ok(h.corr === corr0 && s2.pc.al.ge === al0, 'скверна and alignment unchanged (both were dark joins)');
    ok(((s2.rep || {}).cult || 0) === cult0 + 1, 'mother\'s faction (cult) counts the hero now');
    ok(s2.log.some(l => l.t === 'sys' && /Исправлена ошибка/.test(l.s) && /Дети Тихой Матери/.test(l.s)), 'the player sees a line about the fix');
    ok(s2.journal.some(j => /Исправлено: посвящение/.test(j.s)) && /Дети Тихой Матери/.test(s2.engineNote || ''), 'journal and the master are told');
    ok(G.R.SPELLS['dk_mother1'] && s2.dk.fix642 === 1, 'gift spell registered, repair marked done');
    const s3 = G.DM.migrate(JSON.parse(JSON.stringify(s2))); ok(isIn(s3, 'mother') && s3.log.filter(l => l.t === 'sys' && /Исправлена ошибка/.test(l.s)).length === 1, 'a second load changes nothing');
    // later the hero leaves mother and joins choir on purpose: the old log line must not move her back
    DK.applyOne(s3, { k: 'dk', op: 'leave', sect: 'mother' }, [], []); DK.applyOne(s3, { k: 'dk', op: 'join', sect: 'choir' }, [], []);
    const s4 = G.DM.migrate(JSON.parse(JSON.stringify(s3))); ok(isIn(s4, 'choir') && !isIn(s4, 'mother'), 'a later choice is respected');
    // saves that are fine stay as they are
    const ok1 = mk('solvych'); delete ok1.dk.fix642; let ch = []; DK.applyOne(ok1, { k: 'dk', op: 'join', sect: 'choir' }, ch, []); ok1.log.push({ t: 'pl', s: joinLine('choir') }, { t: 'dm', s: '…', chips: ch });
    ok(isIn(G.DM.migrate(JSON.parse(JSON.stringify(ok1))), 'choir'), 'asked for choir, in choir: untouched');
    const ok2 = mk('solvych'); delete ok2.dk.fix642; ch = []; DK.applyOne(ok2, { k: 'dk', op: 'join', sect: 'choir' }, ch, []); ok2.log.push({ t: 'pl', s: 'Да, согласна.' }, { t: 'dm', s: '…', chips: ch });
    ok(isIn(G.DM.migrate(JSON.parse(JSON.stringify(ok2))), 'choir'), 'no sect in the player\'s line: untouched');
    const ok3 = mk('solvych'); delete ok3.dk.fix642; ch = []; DK.applyOne(ok3, { k: 'dk', op: 'join', sect: 'choir' }, ch, []); ok3.log.push({ t: 'pl', s: 'Осторожно расспрашиваю о «Дети Тихой Матери».' }, { t: 'dm', s: '…', chips: ch });
    ok(isIn(G.DM.migrate(JSON.parse(JSON.stringify(ok3))), 'choir'), 'a line that asks about mother but does not ask to join: untouched');
    ok(mk('gate').dk.fix642 === 1, 'a new game never needs the repair');
    const mb = mkBug(); DK.sect(mb, 'mother').st = 'gone'; ok(isIn(G.DM.migrate(JSON.parse(JSON.stringify(mb))), 'choir'), 'the asked-for sect is destroyed: no move');
  }
  console.log((bad ? 'FAILED ' : 'V0642 OK ') + n + (bad ? ' checks, ' + bad + ' failed' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL threw', e && e.stack); process.exit(1); });
