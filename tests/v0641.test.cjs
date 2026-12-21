// v0.6.4.1: a reply cut inside a tag («…[NPC id=gre») and continued («ta rel=0 note=…]») was glued with a space: «id=gre ta». The id
// was lost and «ta» became a new acquaintance with a «знакомство» card. Checks: tag-aware glue, the NPC tag repairs a split id and
// takes no stray word or pronoun for a name, «Знакомые» and cards never show a non-name, old saves are cleaned, «— Капитан Грета Вдовья.»
// is a self-introduction.
// Usage: node tests/v0641.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (region, cls, gender) => { cls = cls || 'fighter'; const st = G.DM.newState(G.E.newChar({ name: gender === 'f' ? 'Ирис' : 'Тарас', race: 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: gender || 'm', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }), 1); st.region = region || 'gate'; return st; };
const turn = (st, raw, prose) => { const p = G.P.parse((prose || 'Проза хода.') + '\n' + (raw || '')); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); G.CT.after(st, v, p.prose); st.log.push({ t: 'dm', s: p.prose, chips: ch }); G.NP.scan(st, v, p.prose); return { v, ch, p }; };
const knows = (st, re) => G.NP.known(st).some(e => re.test(e.name));
const cards = (st) => st.log.filter(l => l.t === 'npc').map(l => l.name);
const val = (st, tag) => G.P.validate(st, G.P.parse('Текст. ' + tag).tags);
const SCREEN = '— Я — та, кто решает, сдохнешь ты в этой луже от серой сыпи или пойдёшь сдохнуть где-нибудь в другом месте, писчая душа, — её голос хриплый, прокуренный, режет слух громче карканья ворон на виселице. — Капитан Грета Вдовья. Командую «Псами Вдовы». Мы держим эти ворота уже три недели, пока благородные пастыри прячутся за стенами. Так что если хочешь пройти мимо меня в город, тебе лучше иметь при себе тридцать серебряных кругляшей или дельное предложение, а не праздные вопросы. Ну так что?\n\nМальчишка Тиша у её ног перестаёт ковыряться в золе, поднимает чумазое лицо и исподлобья смотрит на твой фиалковый взгляд, явно прикидывая, чем поживиться, если вы заговорите о чём-то ценном.';

(async () => {
  // ---------------------------------------------------------------- 1. glue inside a tag
  {
    const glue = G.LLM.glue;
    const A = 'Ну так что?\n\n[NPC id=gre';
    let g = glue(A, 'ta rel=0 note="напомнила имя и цену: 30 серебра"]');
    ok(/\[NPC id=greta rel=0 note=/.test(g) && !/gre ta/.test(g), 'cut id joined without a space: ' + JSON.stringify(g.slice(-60)));
    ok(glue('Текст.\n[NPC id=greta', 'rel=0]') === 'Текст.\n[NPC id=greta rel=0]', 'a new key after a finished value gets its space');
    ok(glue('Текст.\n[NPC id=greta rel=', '+1]') === 'Текст.\n[NPC id=greta rel=+1]', 'a value after «=» is joined');
    ok(glue('Текст.\n[NP', 'C id=greta]') === 'Текст.\n[NPC id=greta]', 'a cut tag name is joined');
    ok(glue('Текст.\n[NPC', 'id=greta]') === 'Текст.\n[NPC id=greta]', 'a whole tag name and its first key are spaced');
    ok(glue('Текст.\n[NPC id=greta note="напомнила им', 'я и цену"]') === 'Текст.\n[NPC id=greta note="напомнила имя и цену"]', 'a cut word inside a quoted value is joined');
    ok(glue('Текст.\n[NPC id=greta note="Сказала', ' Да"]') === 'Текст.\n[NPC id=greta note="Сказала Да"]', 'a continuation that brings its own space keeps it');
    g = glue(A, '[NPC id=greta rel=0 note="x"]');
    ok(g === 'Ну так что?\n\n[NPC id=greta rel=0 note="x"]', 'a tag rewritten from «[» replaces the half-written one: ' + JSON.stringify(g));
    ok(glue(A, 'greta rel=0]') === 'Ну так что?\n\n[NPC id=greta rel=0]', 'the cut word repeated in full (as the engine asks) still works');
    ok(glue('Ворота. [NPC id=greta]', 'Грета кивает.') === 'Ворота. [NPC id=greta] Грета кивает.', 'after a closed tag: prose rules');
    ok(glue('Грета смотрит на тебя и подни', 'поднимает руку.') === 'Грета смотрит на тебя и поднимает руку.', 'prose glue unchanged (repeated word)');
    ok(glue('Дождь стихает.', 'Ты идёшь к воротам.') === 'Дождь стихает. Ты идёшь к воротам.', 'prose glue unchanged (new sentence)');
    ok(glue('Цена — [GOLD n=1', '5]') === 'Цена — [GOLD n=15]', 'a number cut in two is one number');
  }
  // ---------------------------------------------------------------- 2. the NPC tag
  {
    const st = mk('gate');
    let v = val(st, '[NPC id=gre ta rel=0 note="напомнила имя и цену: 30 серебра"]');
    ok(v.apply.length === 1 && v.apply[0].k === 'npc' && v.apply[0].id === 'greta' && /напомнила/.test(v.apply[0].note), 'an id split by a space is repaired to Грета: ' + JSON.stringify(v.apply));
    v = val(st, '[NPC id=stranger ta note="x"]');
    ok(!v.apply.some(x => x.k === 'minor') && v.rejected.some(r => /неизвестный id/.test(r)), 'an unknown id with a stray word makes nobody: ' + JSON.stringify(v));
    v = val(st, '[NPC name=ta note="x"]'); ok(!v.apply.length && v.rejected.some(r => /не имя/.test(r)), 'a lowercase Latin fragment is no name');
    v = val(st, '[NPC та note="x"]'); ok(!v.apply.length, 'a pronoun is no name');
    v = val(st, '[NPC name="Он" note="x"]'); ok(!v.apply.length, '«Он» is no name');
    v = val(st, '[NPC name="Дорота" age=34 note="маркитантка"]'); ok(v.apply.length === 1 && v.apply[0].k === 'minor' && v.apply[0].name === 'Дорота' && v.apply[0].age === 34, 'a real new person still works');
    v = val(st, '[NPC name=стражник note="у ворот"]'); ok(v.apply[0] && v.apply[0].name === 'Стражник', 'a lowercase Russian name is capitalised: ' + JSON.stringify(v.apply));
    v = val(st, '[NPC name="Ли" note="лодочник"]'); ok(v.apply[0] && v.apply[0].name === 'Ли', 'a two-letter name is a name');
    v = val(st, '[NPC name="«Дорота»:" note="x"]'); ok(v.apply[0] && v.apply[0].name === 'Дорота', 'quotes and a trailing colon are trimmed');
    v = val(st, '[NPC id=gre ta role="командир у ворот" look="шрам"]'); ok((v.cast || []).length === 1 && v.cast[0].name === 'Капитан Грета Вдовья', 'a repaired id gives Грета\'s card details, not «ta»');
    v = val(st, '[NPC id=unknown_guy role="страж"]'); ok(!(v.cast || []).length, 'an unknown id with details makes no cast entry');
    v = val(st, '[NPC id=captain name="Грета"]'); ok(v.apply[0] && v.apply[0].k === 'npc' && v.apply[0].id === 'greta', 'an unknown id falls back to the given name');
    v = val(st, '[NPC id=greta rel=+1 note="пропустила"]'); ok(v.apply[0] && v.apply[0].id === 'greta' && v.apply[0].d === 1, 'the ordinary form is unchanged');
  }
  // ---------------------------------------------------------------- 3. names in «Знакомые» and on cards
  {
    ['ta', 'gre', 'та', 'Та', 'Он', 'guard_captain', '', 'Х', '  ', '«»', null].forEach(x => ok(!G.NP.nameOk(x), 'not a name: ' + JSON.stringify(x)));
    ['Грета', 'Ян', 'Ли', 'John', 'Капитан Грета Вдовья', 'Стражник', 'Мать Ведана'].forEach(x => ok(G.NP.nameOk(x), 'a name: ' + x));
    const st = mk('gate');
    G.NP.scan(st, { apply: [{ k: 'minor', name: 'ta', note: 'x' }, { k: 'minor', name: 'та', note: 'x' }], cast: [{ name: 'gre', role: 'x' }] }, 'Текст.');
    ok(!cards(st).length && !knows(st, /^(ta|та|gre)$/i), 'scan makes no card for a non-name');
    ok(G.NP.markMet(st, 'ta', '') === false && !(st.npcMet || {}).ta, 'markMet refuses a non-name');
    st.minor.ta = { note: 'напомнила имя и цену', rel: 0, bond: 0, age: 0 };
    ok(!knows(st, /^ta$/), '«Знакомые» never lists a non-name, even one already in the save');
    const h = G.UI && G.UI.npcTab ? G.UI.npcTab(st) : ''; ok(!/>ta</.test(h), 'the tab html has no «ta»');
  }
  // ---------------------------------------------------------------- 4. the whole turn: a reply cut inside the tag and continued
  {
    G.setJSON('dq_llm', { preset: 'builtin' });
    const st = mk('gate', 'warlock', 'f');
    const pre = knows(st, /Грета/);
    let k = 0; const PART = SCREEN + '\n\n[NPC id=gre', REST = 'ta rel=0 note="напомнила имя и цену: 30 серебра"]';
    G.LLM.mock = () => (k++ === 0 ? { text: PART, finish: 'length' } : { text: REST, finish: 'stop' });
    const hooks = { llm: (m, o, onD) => G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })), onStream: () => {} };
    await G.DM.player(st, 'Кто ты такая?', hooks);
    G.LLM.mock = null;
    ok(k === 2, 'the cut reply was continued once');
    ok(!cards(st).some(x => /^(ta|та|gre)$/i.test(x)) && !st.minor.ta && !st.minor['та'], 'no «ta» card, no «ta» person: ' + JSON.stringify(cards(st)) + ' ' + JSON.stringify(Object.keys(st.minor)));
    ok(/напомнила/.test((st.npcNotes || {}).greta || '') || (st.npcRel || {}).greta !== undefined, 'the note reached Грета: ' + JSON.stringify(st.npcNotes));
    ok(knows(st, /Грета/), 'Грета is in «Знакомые»' + (pre ? ' (already from the opening)' : ''));
    ok(!knows(st, /^(ta|та)$/i), '«Знакомые» has no «ta»');
    const dm = st.log.filter(e => e.t === 'dm').pop(); ok(dm && !/\[|gre ta|id=/.test(dm.s) && /Ну так что\?/.test(dm.s), 'the story text is clean');
  }
  // ---------------------------------------------------------------- 5. self-introduction by the full name; a lone title is nobody
  {
    const st = mk('lower');
    delete (st.npcMet || {})['грета']; Object.keys(st.npcMet || {}).forEach(al => { if (/грет/.test(al)) delete st.npcMet[al]; });
    const before = knows(st, /Грета/);
    turn(st, '', SCREEN);
    ok(!before && knows(st, /Грета/), '«— Капитан Грета Вдовья.» in her own speech is a meeting');
    ok(cards(st).some(x => /Грета/.test(x)), 'and gets her own card');
    ok(!knows(st, /^(та|Та|ta)$/), '«я — та, кто решает» is no name');
    const st2 = mk('lower'); Object.keys(st2.npcMet || {}).forEach(al => { if (/грет/.test(al)) delete st2.npcMet[al]; });
    turn(st2, '', 'Говорят, Капитан Грета Вдовья.');
    ok(!knows(st2, /Грета/), 'a rumour with the full name is still no meeting');
    const st3 = mk('lower'); const c0 = cards(st3).length;
    turn(st3, '', '— Проходи, — говорит Капитан, не поднимая глаз. — И не задерживайся.');
    ok(!knows(st3, /^Капитан$/) && cards(st3).length === c0, 'a lone title after «— говорит» is nobody');
    turn(st3, '', '— Тише, — шепчет Прохор, оглядываясь.');
    ok(knows(st3, /Прохор/), 'a name after «— шепчет» still is somebody');
  }
  // ---------------------------------------------------------------- 6. old saves are cleaned on load
  {
    const st = mk('gate');
    st.minor.ta = { note: 'напомнила имя и цену: 30 серебра', rel: 0, bond: 0, age: 0 };
    st.minor['Дорота'] = { note: 'маркитантка', rel: 0, bond: 0, age: 34 };
    st.npcMeta = st.npcMeta || {}; st.npcMet = st.npcMet || {};
    st.npcMeta.ta = { name: 'ta', role: 'напомнила имя и цену: 30 серебра' }; st.npcMet.ta = 3;
    st.npcMeta['дорота'] = { name: 'Дорота', role: 'маркитантка' }; st.npcMet['дорота'] = 2;
    st.log.push({ t: 'dm', s: SCREEN }, { t: 'npc', alias: 'ta', name: 'ta', role: 'напомнила имя и цену: 30 серебра' }, { t: 'npc', alias: 'дорота', name: 'Дорота', role: 'маркитантка' });
    st.journal.push({ t: 'npc', s: 'Встреча: ta — напомнила имя и цену: 30 серебра' }, { t: 'npc', s: 'Встреча: Дорота — маркитантка' });
    const s2 = G.DM.migrate(JSON.parse(JSON.stringify(st)));
    ok(s2 && !s2.minor.ta && !s2.npcMeta.ta && s2.npcMet.ta === undefined, 'the junk person is gone from the save');
    ok(!s2.log.some(l => l.t === 'npc' && l.name === 'ta') && !s2.journal.some(j => /Встреча: ta/.test(j.s)), 'its story card and journal line are gone');
    ok(s2.minor['Дорота'] && s2.log.some(l => l.t === 'npc' && l.name === 'Дорота') && s2.journal.some(j => /Встреча: Дорота/.test(j.s)) && knows(s2, /Дорота/), 'a real person stays');
    ok(s2.log.some(l => l.t === 'dm' && /Ну так что/.test(l.s)), 'the story text stays');
    ok(G.DM.migrate(JSON.parse(JSON.stringify(s2))) && G.NP.cleanJunk(s2) === 0, 'a second load changes nothing');
    ok(G.DM.migrate({ bad: 1 }) === null, 'a broken save is still refused');
  }
  console.log((bad ? 'FAILED ' : 'V0641 OK ') + n + (bad ? ' checks, ' + bad + ' failed' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL threw', e && e.stack); process.exit(1); });
