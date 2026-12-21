// v0.6.8.1: the gender of people the game meets on the way. Names (feminine names without -а, masculine names with -а, titles,
// nicknames, surnames), role head words (feminine forms; masculine words no longer hidden inside feminine ones; «сын вдовы»),
// the look, the master's prose («бросила Кёрн»), [NPC g=f|m]; the order of trust; near spellings of canonical names that are the
// other sex («Казимира» is not King Казимир); old portraits with the wrong sex drawn again; companions, the dead, the master's list.
// Usage: node tests/v0681.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const NP = G.NP;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = () => { const st = G.DM.newState(G.E.newChar({ name: 'Ирис', race: 'human', cls: 'fighter', bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) }), 1); st.region = 'gate'; st.turn = 5; return st; };
const turn = (st, prose, tags) => { const p = G.P.parse(prose + '\n' + (tags || '')); const v = G.P.validate(st, p.tags); G.P.apply(st, v); G.CT.after(st, v, prose); G.NP.scan(st, v, prose); st.turn++; return v; };
const gOf = (name, role, look, st) => NP.genderOf(st || null, { name, role: role || '', look: look || '' });

// ---------------------------------------------------------------- 1. names
{
  const F = ['Агния', 'Ольга', 'Ингрид', 'Астрид', 'Любовь', 'Адель', 'Нинель', 'Ирен', 'Иветт', 'Мари', 'Беатрис', 'Гудрун', 'Сигрун', 'Рахиль', 'Эсфирь', 'Марго', 'Хельга', 'Сестра Тереза', 'Мать Евдокия', 'Вдова Хельга', 'Агния Ростова', 'Тамара Хромая', 'Рыжая Зоя', 'Госпожа Ирмгард'];
  const M = ['Прохор', 'Зоран', 'Ульрих', 'Илья', 'Фома', 'Никита', 'Гриша', 'Ваня', 'Петька', 'Кузьма', 'Брат Фома', 'Отец Евлампий', 'Ян Хромой', 'Иван Петров', 'Игорь', 'Лазарь', 'Анри', 'Бруно', 'Старик Мирон', 'Тарн Косой'];
  F.forEach(x => ok(NP.nameG(x).g === 'f', 'a woman by name: ' + x + ' ' + JSON.stringify(NP.nameG(x))));
  M.forEach(x => ok(NP.nameG(x).g === 'm', 'a man by name: ' + x + ' ' + JSON.stringify(NP.nameG(x))));
  ['Саша', 'Женя', 'Валя'].forEach(x => ok(!NP.nameG(x).g, 'either: ' + x));
  ok(NP.nameG('Ян Сова').g === 'm' && NP.nameG('Ян Дубина').g === 'm', 'a nickname that looks like a woman\'s surname does not change a man');
  ok(NP.nameG('Сестра Тереза').w >= 50 && NP.nameG('Ингрид').w >= 50 && NP.nameG('Агния').w < 50, 'titles and listed names are sure; a plain -а is a guess');
  ok(G.CT.fem('Ингрид') && G.CT.fem('Любовь') && !G.CT.fem('Илья') && !G.CT.fem('Гриша') && G.CT.fem('Агния') && !G.CT.fem('Прохор'), 'G.CT.fem (venue keepers, the dead) knows these names too');
}
// ---------------------------------------------------------------- 2. role words
{
  const F = ['наёмница', 'воровка', 'ворожея', 'монахиня', 'графиня', 'бандитка', 'капитанша', 'контрабандистка', 'солдатка', 'стражница', 'ученица', 'целительница', 'колдунья', 'травница', 'старая травница', 'вдова кузнеца', 'жена мельника', 'дочь старосты', 'хозяйка рынка', 'певица', 'жрица Солнца', 'сектантка', 'повитуха', 'кухарка из трактира'];
  const M = ['сын вдовы', 'муж трактирщицы', 'брат травницы', 'отец хозяйки', 'вдовец', 'ведьмак'];
  const MW = ['лекарь', 'капитан стражи', 'кузнец', 'хозяин рынка', 'стражник у ворот', 'наёмник', 'вор', 'монах', 'бандит', 'старый кузнец'];
  F.forEach(x => ok(NP.roleG(x).g === 'f' && NP.roleG(x).w >= 60, 'a woman by role: ' + x + ' ' + JSON.stringify(NP.roleG(x))));
  M.forEach(x => ok(NP.roleG(x).g === 'm' && NP.roleG(x).w >= 60, 'a man by role (the head word decides): ' + x + ' ' + JSON.stringify(NP.roleG(x))));
  MW.forEach(x => ok(NP.roleG(x).g === 'm' && NP.roleG(x).w < 50, 'a masculine profession word, weak: ' + x + ' ' + JSON.stringify(NP.roleG(x))));
  ok(!NP.roleG('из лавки').g && !NP.roleG('у мельницы').g && !NP.roleG('').g, 'places and empty roles say nothing');
  ok(NP.lookG('высокая, худая, с косой').g === 'f' && NP.lookG('седой, с бородой').g === 'm' && NP.lookG('женщина в сером').g === 'f' && !NP.lookG('в плаще').g, 'the look');
}
// ---------------------------------------------------------------- 3. the order of trust
{
  ok(gOf('Агния', 'лекарь').g === 'f', 'a woman\'s name beats a masculine profession: Агния, лекарь');
  ok(gOf('Ольга', 'капитан стражи').g === 'f' && gOf('Ингрид', 'стражник').g === 'f' && gOf('Ирен', 'кузнец').g === 'f', 'Ольга the captain, Ингрид the guard, Ирен the smith');
  ok(gOf('Сажа', 'наёмница').g === 'f' && gOf('Крот', 'травница').g === 'f', 'a feminine role beats a nickname');
  ok(gOf('Илья', 'кузнец').g === 'm' && gOf('Прохор', 'хозяин рынка').g === 'm' && gOf('Гриша', 'стражник').g === 'm', 'men stay men');
  ok(gOf('Агния', '', 'седой, с бородой').g === 'm', 'a beard in the look beats a plain -а name');
  ok(NP.genderOf(null, { name: 'Прохор', gender: 'f' }).g === 'f' && NP.genderOf(null, { name: 'Агния', gender: 'ж' }).g === 'f', 'the master\'s word beats everything (f, ж)');
  // canonical people never change
  Object.keys(NP.CANON).forEach(k => { const c = NP.CANON[k]; ok(NP.genderOf(null, { name: k.charAt(0).toUpperCase() + k.slice(1), role: c.g === 'f' ? 'кузнец' : 'травница' }).g === c.g, 'canonical ' + k + ' keeps ' + c.g); });
  Object.keys(G.W.npcs).forEach(id => { const w = G.W.npcs[id], a = NP.alias(w.name); if (NP.CANON[a]) ok(NP.get(null, { name: w.name, role: w.role }).gender === NP.CANON[a].g, 'world NPC ' + w.name + ' as before'); });
}
// ---------------------------------------------------------------- 4. the master's prose
{
  const P = (t, nm) => NP.proseG(t, nm).g;
  ok(P('— Уходи, — бросила Кёрн и отвернулась.', 'Кёрн') === 'f', 'inverted speech: бросила Кёрн');
  ok(P('Кёрн кивнул и вышел.', 'Кёрн') === 'm', 'Кёрн кивнул');
  ok(P('Сажа, помолчав, сказала: — Ладно.', 'Сажа') === 'f', 'a participle between the name and the verb');
  ok(P('Женщина по имени Сажа поднимает взгляд.', 'Сажа') === 'f' && P('Мужчина по имени Агния смеётся.', 'Агния') === 'm', '«женщина по имени»');
  ok(P('Высокая Ирен смотрит на тебя.', 'Ирен') === 'f' && P('Хромой Тарн сплюнул.', 'Тарн') === 'm', 'an adjective before the name');
  ok(P('Ты встретил Ирен у ворот.', 'Ирен') === '', 'the hero\'s own verb is not hers');
  ok(P('Ты видишь, как Ирен улыбается, а потом ты встал.', 'Ирен') === '' && P('Тарн смотрит на тебя, и ты кивнула.', 'Тарн') === '', 'the hero\'s verbs after «ты» / «как» do not count');
  ok(P('Ты отдал письмо Агнии. Прохор кивнул.', 'Агния') === '', 'another case of the name is not the subject');
  ok(P('Агния и Прохор ушли.', 'Агния') === '' && P('Агния смотрит, как Прохор встал.', 'Агния') === '', 'plural and another man\'s clause');
  ok(P('Сила Тарна велика. Тарн молча ушёл.', 'Тарн') === 'm', '«сила» is not a verb');
  ok(P('Капитан Ольга обернулась.', 'Капитан Ольга') === 'f', 'a title is skipped to the given name');
}
// ---------------------------------------------------------------- 5. canonical names and near spellings
{
  ['Казимира', 'Лазарина', 'Мирослав', 'Мартин', 'Ворона'].forEach(x => ok(!NP.CANON[NP.alias(x)], 'not the canonical person of the other sex: ' + x + ' → ' + NP.alias(x)));
  [['Хедвига', 'хедвиг'], ['Гретта', 'грета'], ['Ильзе', 'ильза'], ['Ирены', 'ирена']].forEach(([x, k]) => ok(NP.alias(x) === k, 'a near spelling of the same person: ' + x + ' → ' + NP.alias(x)));
  Object.keys(NP.CANON).forEach(k => ok(NP.alias(k.charAt(0).toUpperCase() + k.slice(1)) === k, 'canonical key unchanged: ' + k));
  const st = mk(); ok(NP.get(st, { name: 'Казимира', role: 'травница' }).gender === 'f' && !NP.get(st, { name: 'Казимира' }).canon, 'Казимира the herbalist has her own female face');
  ok(G.P.npc('Казимир') === 'kazimir' && G.P.npc('Казимира') === null && G.P.npc('greta') === 'greta' && G.P.npc('Вдовья') === 'greta', 'world NPC lookup: Казимир yes, Казимира no');
  ok(G.P.npcSex('мирослав', 'мирослава') && !G.P.npcSex('грета', 'капитан грета вдовья'), 'a world name plus a feminine ending is somebody else');
}
// ---------------------------------------------------------------- 6. the whole turn
{
  const st = mk();
  turn(st, 'У стойки сидит Ингрид — наёмница в потёртой куртке. — Чего уставился? — бросила Ингрид.', '[NPC name="Ингрид" role="наёмница" age=30]');
  ok(NP.get(st, { name: 'Ингрид' }).gender === 'f', 'Ингрид, наёмница: a woman');
  turn(st, 'Лекарь Агния подняла голову от склянок. — Входи, — сказала Агния.', '[NPC name="Агния" role="лекарь" age=40]');
  ok(NP.get(st, { name: 'Агния' }).gender === 'f' && st.npcG['агния'].text === 'f', 'Агния the healer: a woman, the prose agrees');
  turn(st, '— Уходи, — бросила Кёрн и отвернулась.', '[NPC name="Кёрн" age=33 note="стражник у ворот"]');
  ok(NP.get(st, { name: 'Кёрн' }).gender === 'f', 'Кёрн (a consonant name, «стражник» in the note): the prose says she');
  turn(st, 'Седой Борута стоит у ворот.', '[NPC name="Борута" g=m age=60 note="старик"]');
  ok(NP.get(st, { name: 'Борута' }).gender === 'm' && st.minor['Борута'].g === 'm', 'g=m: Борута is a man, kept in the record');
  turn(st, 'Тень у колодца.', '[NPC name="Тень" пол=ж age=25 note="воровка"]');
  ok(st.minor['Тень'] && st.minor['Тень'].g === 'f' && NP.get(st, { name: 'Тень' }).gender === 'f', 'пол=ж');
  turn(st, 'За прилавком стоит Мирт.', '[NPC name="Мирт" g=f role="кузнец" look="плечистая, в кожаном фартуке" age=35]');
  const ck = G.CT.key('Мирт'); ok(st.cast[ck] && st.cast[ck].g === 'f' && NP.get(st, { name: 'Мирт' }).gender === 'f', 'a cast member with g=f: the smith Мирт is a woman');
  ok(/Мирт[^\n]*\(ж\)/.test(G.CT.context(st)), 'the master\'s list of people marks her (ж)');
  turn(st, 'За прилавком стоит Мирт. — Беру, — сказал Мирт.', '');
  ok(NP.get(st, { name: 'Мирт' }).gender === 'f', 'the master\'s tag beats a stray masculine verb later');
  // a child is still a silhouette, whatever the gender
  turn(st, 'У ворот девочка Луша.', '[NPC name="Луша" g=f age=10 note="девочка"]');
  ok(NP.get(st, { name: 'Луша', age: 10 }).none === 'child', 'a child: no face');
  ok(/g=<f\|m>/.test(G.PR.SYSTEM), 'the master is told to write g=<f|m>');
  const back = G.DM.migrate(JSON.parse(JSON.stringify(G.DM.snapshot(st)))); ok(back.npcG && back.npcG[NP.alias('Кёрн')] && back.npcG[NP.alias('Кёрн')].text === 'f' && back.minor['Борута'].g === 'm', 'kept in the save');
}
// ---------------------------------------------------------------- 7. old saves: wrong faces drawn again, companions, the dead
{
  const st = mk(); st.minor['Агния'] = { note: 'лекарь', age: 40 }; st.npcp = { 'агния': NP.build({ name: 'Агния', role: 'лекарь', gender: 'm' }) }; delete st.npcp['агния'].gs;
  ok(NP.get(st, { name: 'Агния' }).gender === 'f', 'an old male face for Агния the healer is drawn again as a woman');
  st.npcp['прохор'] = NP.build({ name: 'Прохор', role: 'хозяин', gender: 'm' }); delete st.npcp['прохор'].gs; const pf = st.npcp['прохор'];
  ok(NP.get(st, { name: 'Прохор', role: 'хозяин' }) === pf, 'a right face stays the same object');
  const sure = NP.build({ name: 'Зоя', role: 'травница' }); st.npcp['зоя'] = sure; ok(sure.gender === 'f' && sure.gs === 1, 'a new face remembers that it was sure');
  ok(NP.get(st, { name: 'Зоя', role: 'кузнец' }).gender === 'f', 'a weaker word later does not flip a sure face');
  NP.noteG(st, 'Зоя', 'm', 'tag'); ok(NP.get(st, { name: 'Зоя' }).gender === 'm', 'the master\'s explicit word does');
  // a companion follows the face
  const s3 = mk(); s3.minor['Ольга'] = { note: 'капитан стражи', age: 35 }; s3.npcp = { 'ольга': NP.build({ name: 'Ольга', role: 'капитан', gender: 'm' }) }; delete s3.npcp['ольга'].gs;
  s3.party = [{ alias: 'ольга', name: 'Ольга', g: 'm', role: 'tank', kind: 'guard', hp: 10, max: 10 }]; NP.get(s3, { name: 'Ольга' });
  ok(s3.party[0].g === 'f', 'the companion Ольга becomes «она» in the engine\'s texts');
  const s4 = mk(); s4.npcRel = s4.npcRel || {}; s4.minor['Ингрид'] = { note: 'наёмник', age: 30 };
  const j = G.PT.join(s4, G.PT.who(s4, 'Ингрид')); ok(j.ok && j.m.g === 'f', 'a new companion Ингрид is «она»');
  // the dead
  const s5 = mk(); s5.minor['Агния'] = { note: 'лекарь', age: 40 }; ok(G.DT.label(s5, { name: 'Агния', role: 'лекарь' }) === 'погибла', 'Агния the healer «погибла»');
  ok(G.DT.label(s5, { name: 'Прохор', role: 'кузнец' }) === 'погиб', 'Прохор «погиб»');
}
console.log(bad ? 'V0681 FAILED ' + bad + '/' + n : 'V0681 OK ' + n + ' checks, 0 failed');
process.exit(bad ? 1 : 0);
