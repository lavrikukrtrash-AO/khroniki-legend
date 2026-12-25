// v0.9.1: the person the hero talks to is that very person.
// Before, a known person who simply spoke in another place («— Десять золотых, — бросает Грета» in Ольховка) was taken for a
// newcomer with a worn name and renamed («Божена»), and the made-up name turned up in «Знакомые» as a new acquaintance.
// Checks: a speaker is not an introduction; a met world person, a met resident and a known person keep their names anywhere;
// the one the player names, the one the hero talks to and the one the master tags by id keep theirs even when not met;
// «Грета Вдовья» / «Капитан Грета» are «Капитан Грета Вдовья»; a met world person is the interlocutor in another town too (the
// «СОБЕСЕДНИК СЕЙЧАС» card); genuine newcomers with a worn name are still renamed (unmet bearer; a tagged stranger of another sex,
// age or nickname) and the rename stays sticky; old saves are healed once (the bogus rename, the made-up acquaintance, the text of
// those turns, the master's note, the undo snapshot), while a real rename survives.
// Usage: node tests/v091.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const FK = G.FK, DLG = G.DLG;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const cls = 'fighter'; const pc = G.E.newChar({ name: o.name || 'Лиэль', race: 'elf', cls, bg: 'convict', gender: o.g || 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); const st = G.DM.newState(pc, o.seed || 7); if (o.region) st.region = o.region; return st; };
let sent = null;
const say = async (st, input, reply) => { const real = G.LLM.chat; G.LLM.chat = async (m) => { sent = m; return { ok: true, text: reply, model: 'm' }; }; try { await G.DM.player(st, input, hooks({ llm: (m, o) => G.LLM.chat(m, o) })); } finally { G.LLM.chat = real; } return st.log.filter(l => l.t === 'dm').slice(-1)[0].s; };
const R = 'Грета Вдовья сплёвывает в грязь и щурится.\n— Десять золотых, мясо, — бросает Грета. — И не торгуйся.\n[NOTES торг]';
const metGreta = async () => { const st = mk(); await say(st, 'Подхожу к Грете', R); st.region = 'olkhovka'; return st; };
const names = (st) => Object.keys(st.npcMet || {}).sort().join(',');

(async () => {
// ---------------------------------------------------------------- 0. basics
{
  ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 1)); })(G.VERSION), 'version 0.9.1+: ' + G.VERSION);
  const a = G.NP.introIn(mk(), '— Десять золотых, — бросает Грета.'), b = G.NP.introIn(mk(), 'Её зовут Агния.');
  ok(a.length === 1 && a[0].said === true, 'a speaker is marked «said», not introduced');
  ok(b.length === 1 && !b[0].said, '«зовут Агния» is an introduction');
  ok(FK.sameName('Грета Вдовья', 'Капитан Грета Вдовья') && FK.sameName('Капитан Грета', 'Капитан Грета Вдовья'), 'a fuller or shorter form is the same name');
  ok(!FK.sameName('Грета', 'Капитан Грета Вдовья') && !FK.sameName('Грета Рыжая', 'Капитан Грета Вдовья'), 'a bare first name or another nickname is not');
  ok(FK.epi('Капитан Грета Вдовья', 'Грета') === 'Вдовья', 'the epithet follows the first name, not the title');
  const st = mk(); st.lastInput = 'Подхожу к Грете и спрашиваю'; ok(FK.inInput(st, 'Грета'), 'a case form in the player words');
  st.lastInput = 'осматриваюсь'; ok(!FK.inInput(st, 'Грета'), 'no name in the player words');
}
// ---------------------------------------------------------------- 1. Грета, met at the gate, in Ольховка
{
  let st = await metGreta();
  ok(st.npcMet['грета'] === 1, 'met at the gate');
  let out = await say(st, 'Спрашиваю Грету, что она тут делает', R);
  ok(/^Грета Вдовья/.test(out) && /бросает Грета/.test(out) && !/Божен/.test(out), 'Ольховка, named by the player: Грета stays Грета: ' + out.slice(0, 90));
  ok(!(st.folk.ren || []).length, 'no rename record');
  ok(names(st) === 'грета', 'no made-up acquaintance: ' + names(st));
  ok(!st.log.some(l => l.t === 'npc' && l.alias !== 'грета'), 'no «знакомство» card for someone else');
  ok(!/ИМЯ:/.test(st.engineNote || ''), 'no name note for the master');
  const c = DLG.cur(st); ok(c && c.id === 'greta' && c.region === 'olkhovka', 'the interlocutor in Ольховка is Грета: ' + JSON.stringify(c));
  const ctx = (sent || []).map(x => x.content).join('\n'), i = ctx.lastIndexOf('СОБЕСЕДНИК СЕЙЧАС');
  ok(i >= 0 && ctx.slice(i, i + 160).indexOf('Капитан Грета Вдовья') >= 0, 'the master gets Грета as the interlocutor');
  out = await say(st, 'Говорю ей: пошли', '— Пошли, — бросает Грета и шагает к мельнице.\n[NOTES x]');
  ok(/бросает Грета/.test(out) && names(st) === 'грета', 'the next turn too: ' + out);
  // without her name in the player's words
  st = await metGreta(); out = await say(st, 'Спрашиваю её, что она тут делает', R);
  ok(/бросает Грета/.test(out) && !(st.folk.ren || []).length && names(st) === 'грета', 'Ольховка, a pronoun: still Грета: ' + out.slice(0, 90));
  // the master tags her by her first name with a trade worded otherwise
  st = await metGreta(); out = await say(st, 'осматриваюсь', 'У колодца стоит Грета.\n— Опять ты, — бросает Грета.\n[NPC name="Грета" role="капитан наёмников"]');
  ok(/бросает Грета/.test(out) && !(st.minor || {})['Грета'] && names(st) === 'грета', 'a bare-name tag with another trade word is still her: ' + out.slice(0, 80));
  // court officer
  st = await metGreta(); st.pc.gold = 200; G.RL.found(st, 'Роза', 'order'); out = await say(st, 'Зову Грету на разговор', R);
  ok(/бросает Грета/.test(out) && !(st.folk.ren || []).length, 'with a court of her own: still Грета');
}
// ---------------------------------------------------------------- 2. not met, but named / tagged / full name
{
  let st = mk({ region: 'olkhovka' });
  let out = await say(st, 'Ищу Грету Вдовью, говорят, она здесь', '— Чего надо? — бросает Грета, не оборачиваясь.\n[NOTES x]');
  ok(/бросает Грета/.test(out) && !(st.folk.ren || []).length, 'the player names her: the name stays: ' + out);
  st = mk({ region: 'olkhovka' });
  out = await say(st, 'осматриваюсь', '— Чего надо? — бросает Грета, капитан с ворот.\n[NPC greta]');
  ok(/бросает Грета/.test(out), 'the master tags the world person by id: the name stays: ' + out);
  st = mk({ region: 'olkhovka' });
  // v0.9.9: a world person the hero never met, put far from home without a word of how, is a local person (each lives in one place)
  out = await say(st, 'осматриваюсь', 'Женщину у костра зовут Грета Вдовья. — Чего уставилась? — бросает Грета Вдовья.');
  ok(!/Грета/.test(out) && /МЕСТО: Капитан Грета Вдовья живёт в «Вельград/.test(st.engineNote || ''), 'v0.9.9: «Грета Вдовья» far from home is a local woman: ' + out.slice(0, 80));
  st = mk({ region: 'olkhovka' });
  out = await say(st, 'осматриваюсь', 'У костра греется Грета Вдовья, капитан с ворот Вельграда. — Чего уставилась? — бросает Грета.');
  ok(/Грета Вдовья/.test(out) && /бросает Грета/.test(out), 'v0.9.9: the master says she came from Velgrad: it is her: ' + out.slice(0, 80));
}
// ---------------------------------------------------------------- 3. a met resident of Вельград speaking in Ольховка
{
  const st = mk(), p = FK.here(st)[0]; FK.touch(st, p); G.NP.markMet(st, p.n, p.r); st.region = 'olkhovka'; const before = names(st);
  const out = await say(st, 'Окликаю ' + (FK.forms(p.f)[3] || p.f), 'Это и правда ' + p.f + '.\n— Не ждал тебя тут, — говорит ' + p.f + '.\n[NOTES x]');
  ok(out.indexOf('говорит ' + p.f) >= 0 && !(st.folk.ren || []).length, 'a met resident keeps the name abroad: ' + out);
  ok(names(st) === before, 'no new acquaintance: ' + names(st));
  const st2 = mk(), q = FK.here(st2)[1]; FK.touch(st2, q); G.NP.markMet(st2, q.n, q.r); st2.region = 'olkhovka';
  const out2 = await say(st2, 'осматриваюсь', '— Вот так встреча, — ворчит ' + q.f + '.\n[NOTES x]');
  ok(out2.indexOf('ворчит ' + q.f) >= 0, 'without being named by the player too: ' + out2);
}
// ---------------------------------------------------------------- 4. genuine newcomers are still renamed
{
  // an unmet world person's name for someone who speaks here: the uniqueness rule
  let st = mk({ region: 'olkhovka' });
  let out = await say(st, 'осматриваюсь', '— Стой, — бросает Грета, стражница у околицы.\n[NOTES x]');
  ok(!/Грета/.test(out) && (st.folk.ren || []).length === 1, 'an unmet bearer: the newcomer gets a free name: ' + out);
  // a tagged stranger plainly not her (another age) while Грета is met
  st = await metGreta();
  out = await say(st, 'иду к реке', 'Прачка Грета полощет бельё у мостков.\n— Чего тебе? — спрашивает Грета.\n[NPC name="Грета" role="прачка" age=19 g=f]');
  const r = (st.folk.ren || [])[0];
  ok(r && r.from === 'Грета' && r.tag === 1 && out.indexOf('Грета') < 0, 'a tagged 19-year-old laundress is someone else: renamed: ' + out.slice(0, 80));
  ok(r && st.minor[r.full] && st.minor[r.full].age === 19, 'the new person keeps her age');
  ok(st.npcMet['грета'] === 1, 'the real Грета stays');
  const nf = r ? r.to : '?';
  out = await say(st, 'смотрю на прачку', '— Река тут злая, — вздыхает Грета.');
  ok(out.indexOf(nf) >= 0 && out.indexOf('Грета') < 0, 'sticky: later turns keep the new name: ' + out);
  out = await say(st, 'Спрашиваю у Греты-капитана, что она думает', '— Не моё дело, — бросает Грета.');
  ok(/бросает Грета/.test(out), 'but the one the player names is Грета: ' + out);
  // another nickname for a met resident
  const s3 = mk(), p = FK.here(s3)[0]; FK.touch(s3, p); G.NP.markMet(s3, p.n, p.r); s3.region = 'olkhovka';
  out = await say(s3, 'осматриваюсь', 'У забора стоит ' + p.f + ' Кривой' + (p.g === 'f' ? 'а' : '') + ', пастух.\n[NPC name="' + p.f + ' Кривой' + (p.g === 'f' ? 'а' : '') + '" role="пастух" g=' + p.g + ']');
  ok(out.indexOf(p.f + ' Кривой') < 0, 'another nickname and trade: renamed: ' + out.slice(0, 80));
}
// ---------------------------------------------------------------- 5. old saves
{
  const st = await metGreta(); st.turn = 3; st.day = 1;
  const bogus = 'Божена Вдовья сплёвывает в грязь и щурится.\n— Десять золотых, мясо, — бросает Божена.';
  st.history.push({ role: 'user', content: 'Игрок: Спрашиваю Грету', tn: 2, d: 1, r: 'Ольховка' }, { role: 'assistant', content: bogus },
    { role: 'user', content: 'Игрок: Говорю: пошли\n[ДВИЖОК] Замечание: отклонено/исправлено: ИМЯ: «Грета» уже носит Капитан Грета Вдовья (Вельград) — новый человек здесь зовётся «Божена»; в тексте исправлено, дальше зови её только так.', tn: 3, d: 1, r: 'Ольховка' },
    { role: 'assistant', content: '— Пошли, — бросает Божена.' });
  st.log.push({ t: 'pl', s: 'Спрашиваю Грету' }, { t: 'dm', s: bogus, chips: [], turnTalk: 2 }, { t: 'npc', alias: 'божена', name: 'Божена', role: '' }, { t: 'dm', s: '— Пошли, — бросает Божена.', chips: [], turnTalk: 3 });
  st.npcMet['божена'] = 2; st.npcMeta = st.npcMeta || {}; st.npcMeta['божена'] = { name: 'Божена', role: '' }; st.npcp = st.npcp || {}; st.npcp['божена'] = { v: 1, name: 'Божена' };
  st.folk.ren.push({ t: 3, node: 'olkhovka', from: 'Грета', to: 'Божена', full: 'Божена' });
  // a real rename elsewhere survives: a laundress with a record of her own
  st.folk.ren.push({ t: 3, node: 'solvych', from: 'Марта', to: 'Ярина', full: 'Ярина', tag: 1 }); st.minor['Ярина'] = { note: 'прачка', rel: 0, bond: 0, age: 30, g: 'f', node: 'solvych' };
  st.engineNote = 'отклонено/исправлено: ИМЯ: «Грета» уже носит Капитан Грета Вдовья (Вельград) — новый человек здесь зовётся «Божена»; в тексте исправлено, дальше зови её только так.';
  st.dmNotes = 'Божена ведёт героиню к мельнице.';
  delete st.folk.heal; st.undo = G.DM.snapshot(st);
  const s2 = G.DM.migrate(JSON.parse(JSON.stringify(st)));
  ok(s2.folk.heal === 1, 'healed once (flag)');
  ok(s2.folk.ren.length === 1 && s2.folk.ren[0].to === 'Ярина', 'the bogus rename goes, the real one stays');
  ok(names(s2) === 'грета', 'the made-up acquaintance goes: ' + names(s2));
  ok(!s2.npcMeta['божена'] && !s2.npcp['божена'], 'its card and portrait go');
  ok(!s2.log.some(l => l.t === 'npc' && l.alias === 'божена'), 'its «знакомство» card goes from the log');
  ok(s2.log.filter(l => l.t === 'dm').slice(-2).every(l => /Грета/.test(l.s) && !/Божен/.test(l.s)), 'the story text gets the real name back');
  ok(s2.history.every(x => !/Божен/.test(x.content) && !/ИМЯ: «Грета»/.test(x.content)), 'history: the real name back, the note gone');
  ok(s2.engineNote === '' && s2.dmNotes === 'Грета ведёт героиню к мельнице.', 'the pending note and the master notes: ' + JSON.stringify([s2.engineNote, s2.dmNotes]));
  ok(JSON.stringify(s2.undo).indexOf('Божен') < 0, 'the undo snapshot is healed too');
  ok(s2.minor['Ярина'] && JSON.stringify(s2).indexOf('Ярина') >= 0, 'a real renamed person stays');
  const s3 = G.DM.migrate(JSON.parse(JSON.stringify(s2))); ok(JSON.stringify(s3.folk) === JSON.stringify(s2.folk), 'a second load changes nothing');
  // a rename from before the bearer was met is kept (may have been a real newcomer)
  const o = mk({ region: 'olkhovka' }); o.folk.ren.push({ t: 2, node: 'olkhovka', from: 'Грета', to: 'Божена', full: 'Божена' }); o.npcMet = o.npcMet || {}; o.npcMet['грета'] = 5; delete o.folk.heal;
  const o2 = G.DM.migrate(JSON.parse(JSON.stringify(o))); ok(o2.folk.ren.length === 1, 'a rename made before meeting the bearer stays');
  // a fresh game
  const f = G.DM.migrate(JSON.parse(JSON.stringify(mk()))); ok(f.folk.heal === 1 && !f.folk.ren.length, 'a new save: nothing to heal');
}
console.log('V091 checks', n, 'failed', bad);
if (bad) { console.log('V091 FAILED'); process.exit(1); } else console.log('V091 OK');
})().catch(e => { console.error(e); process.exit(1); });
