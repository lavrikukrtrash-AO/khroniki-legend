// a4zzzzz_npcp: v0.5.8 NPC portraits (v0.6.2.2: pixel art). Same renderer as the hero (G.AP.svg) + role-based clothing and headgear (G.NP.pxBody / G.NP.pxHead).
// Deterministic: seeded by the NPC name; hand-tuned table for the canonical NPCs and merchants; the parameters are stored per NPC in st.npcp so the face never changes.
// Adults only (age >= 18, shown 18+), head and shoulders, non-sexual. Children / unknown ages / monsters get a plain silhouette, never a face.
G.NP = {};
G.NP.lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
G.NP.hash = function (s) { var h = 2166136261; s = G.NP.lc(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
G.NP.rng = function (seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// ---- hand-tuned canonical NPCs: alias|gender|race|age|hairColor|hairLen|hairStyle|eyes|skin|face|marks|body|height|outfit|cloth|accent|extras
G.NP.CANON_SRC = [
  'марта|f|human|61|grey|mid|bun|brown|olive|gaunt|none|avg|short|apron|#6a4a3a|#d9d0b4|',
  'хедвиг|f|human|46|brown|long|braid|grey|fair|soft|none|full|mid|apron|#7a3a4a|#e6dcc4|',
  'ильза|f|human|31|blond|mid|loose|blue|fair|soft|none|lean|mid|villager|#b9ae92|#d9d0b4|',
  'грета|f|human|38|black|short|messy|brown|olive|sharp|scar_brow|strong|tall|guard|#2c2c32|#c9a65a|',
  'лазарь|m|human|52|grey|short|loose|grey|pale|gaunt|none|thin|tall|healer|#2a3a3a|#d8d4c8|',
  'ансельм|m|human|44|black|short|loose|grey|pale|sharp|none|lean|tall|inquisitor|#1c1a1e|#a82a22|',
  'сильвестр|m|human|58|white|mid|loose|blue|pale|gaunt|none|avg|mid|priest|#d9d0b8|#c9a65a|',
  'ведана|f|human|47|grey|long|loose|grey|pale|sharp|none|lean|mid|priest|#3a4a48|#8fb0a8|',
  'ружа|f|human|70|white|long|messy|green|olive|gaunt|none|thin|short|scarf|#4a5a3a|#8a7a4a|',
  'ян|m|human|49|grey|short|messy|brown|tan|stubble|none|lean|mid|villager|#5a4a34|#8a7a5a|',
  'агата|f|human|29|brown|mid|bun|blue|pale|gaunt|none|thin|mid|monk|#3a3a40|#c9b48a|',
  'ворон|m|human|60|white|long|loose|grey|pale|gaunt|none|lean|tall|king|#241f2a|#7a7f88|ghost',
  'казимир|m|human|67|white|mid|loose|grey|pale|beard|none|thin|mid|king|#6a1f2a|#c9a65a|',
  'ирена|f|human|41|black|long|bun|grey|pale|sharp|none|lean|tall|noble|#2a2f4a|#c9a65a|',
  'богдан|m|human|45|black|short|messy|brown|olive|beard|scar_brow|strong|tall|bandit|#4a2a22|#8a6a3a|',
  'олеся|f|human|34|brown|mid|braid|grey|tan|freckles|none|lean|mid|ferry|#3a5060|#c9b46a|',
  'мирон|m|human|45|dark|short|loose|brown|fair|plain|none|full|mid|merchant|#5a4a2a|#c9a65a|',
  'любава|f|human|41|red|long|bun|green|fair|sharp|none|lean|tall|noble|#14504a|#c9a65a|',
  'сом|m|human|50|grey|bald|loose|grey|olive|stubble|scar_face|strong|mid|thief|#2a3a40|#6a7a80|',
  'ганна|f|human|39|blond|mid|braid|blue|tan|broad|none|strong|mid|scarf|#6a7a5a|#c9b46a|',
  'тимош|m|human|68|white|long|loose|grey|tan|beard|none|thin|short|ferry|#4a4a3a|#a89a6a|',
  'богумил|m|human|47|black|short|loose|brown|tan|beard|burns|muscular|mid|smith|#4a3a2a|#2a2018|soot',
  'ядвига|f|human|36|dark|short|tail|grey|pale|sharp|none|lean|mid|guard|#244a4a|#c9a65a|',
  'пимен|m|human|63|grey|short|loose|grey|pale|beard|none|thin|mid|monk|#4a4036|#c9b48a|glasses',
  'ефрем|m|human|30|brown|short|messy|brown|fair|stubble|none|lean|mid|monk|#5a5040|#c9b48a|',
  'сила|m|human|44|dark|mid|tail|green|tan|beard|scar_face|strong|tall|hunter|#3a4a2a|#6a5a3a|',
  'добрава|f|human|52|grey|long|braid|green|olive|soft|none|avg|short|scarf|#5a4a5a|#a89a6a|',
  'митрофан|m|human|55|grey|short|messy|brown|fair|stubble|burns|strong|mid|villager|#2e2c2a|#6a6a6a|soot',
  'варвара|f|human|33|black|mid|tail|brown|fair|sharp|none|lean|mid|hunter|#3a3a3c|#6a5a3a|soot',
  'остап|m|human|49|red|short|loose|green|fair|beard|none|muscular|mid|smith|#7a4a2a|#2a2018|soot',
  'рада|f|human|37|red|mid|loose|green|olive|freckles|none|avg|mid|apron|#2a5a4a|#e6dcc4|',
  'крыса|f|human|40|black|mid|messy|brown|olive|gaunt|scar_face|thin|short|rags|#4a3a30|#6a5a4a|',
  'ефросинья|f|human|35|red|long|braid|green|fair|sharp|scar_brow|strong|tall|bandit|#3a2a2a|#8a3a2a|',
  'велимир|m|human|27|brown|short|messy|blue|pale|plain|none|lean|mid|mage|#2a2f4a|#c9a65a|glasses',
  'огнеслав|m|human|75|white|long|loose|blue|pale|gaunt|none|thin|tall|mage|#23304a|#9fe8ff|ghost',
  'дорота|f|human|42|brown|mid|bun|brown|fair|soft|none|full|mid|merchant|#6a3a3a|#c9a65a|',
  'збых|m|human|45|black|short|messy|brown|tan|stubble|none|strong|mid|smith|#6a4a2a|#3a2a1a|',
  'фабиан|m|human|54|grey|short|loose|grey|pale|plain|none|thin|tall|healer|#2a4a4a|#d8d4c8|glasses',
  'радим|m|human|41|white|short|messy|grey|pale|gaunt|none|lean|mid|villager|#d9d0b4|#8a8a8a|',
  'всемил|m|human|48|dark|short|messy|brown|tan|beard|scar_face|strong|tall|villager|#3a3028|#6a5a3a|',
  'лукиан|m|human|52|brown|short|loose|brown|pale|moustache|none|full|mid|healer|#2a2a4a|#c9a65a|glasses',
  'ростислав|m|human|50|grey|short|loose|brown|tan|moustache|scar_brow|strong|tall|guard|#3a2a2a|#c9a65a|',
  'клёпа|m|human|40|dark|short|messy|brown|olive|gaunt|scar_brow|lean|short|thief|#3a3430|#6a5a4a|patch',
  'гюнтер|m|human|50|blond|short|loose|blue|fair|beard|none|muscular|tall|smith|#3a3a40|#2a2018|soot',
  'евстафий|m|human|57|grey|short|loose|brown|fair|soft|none|full|mid|monk|#6a4a30|#c9b48a|',
  'злата|f|human|29|blond|long|braid|green|fair|plain|none|lean|mid|hunter|#3a5a3a|#6a5a3a|',
  'мирослава|f|human|33|brown|mid|bun|brown|fair|soft|none|avg|mid|monk|#5a6a5a|#c9b48a|',
  'угорь|m|human|36|black|short|messy|brown|olive|sharp|tattoo_neck|lean|mid|thief|#22303a|#6a7a80|',
  'варфоломей|m|human|55|grey|mid|loose|brown|fair|soft|none|full|mid|noble|#5a2a4a|#c9a65a|',
  'охрим|m|human|48|brown|short|loose|brown|tan|beard|none|strong|mid|merchant|#4a5a3a|#c9a65a|',
  'ждан|m|human|40|brown|short|loose|brown|fair|stubble|none|strong|mid|smith|#4a3a3a|#2a2018|soot',
  'нестор|m|human|58|white|short|loose|blue|pale|moustache|none|thin|mid|healer|#3a3a4a|#d8d4c8|glasses',
  'тихон|m|human|58|grey|short|loose|brown|fair|stubble|scar_face|full|mid|apron|#5a4636|#d9d0b4|',
  'иона|m|human|60|white|short|loose|grey|fair|beard|none|avg|short|apron|#4a4a3a|#d9d0b4|',
  'дарина|f|human|40|brown|mid|bun|green|fair|soft|none|full|mid|apron|#6a3a3a|#e6dcc4|'
];
G.NP.CANON = Object.create(null); // v0.6.4: no prototype — a name like «__proto__» is not a canonical portrait
G.NP.CANON_SRC.forEach(function (ln) { var p = ln.split('|'); G.NP.CANON[p[0]] = { g: p[1], race: p[2], age: +p[3], hc: p[4], hl: p[5], hs: p[6], eyes: p[7], skin: p[8], face: p[9], marks: p[10], body: p[11], height: p[12], kind: p[13], cloth: p[14], acc: p[15], x: (p[16] || '').split(',').filter(Boolean) }; });
G.NP.ROLEWORDS = /^(капитан|доктор|брат|сестра|архидьякон|мать|матушка|старуха|король|канцлер|атаман|атаманша|паромщица|мытарь|гильдмейстерша|старостиха|дед|кузнец|смотрительница|отец|охотник|охотница|знахарка|старшина|медник|старьевщица|старьёвщица|ученик|кожевник|аптекарь|скупщик|оружейник|маркитант|маркитантка|купец|князь|контрабандист|трактирщик|трактирщица|хозяин|хозяйка|банщица|жрица|священник|стражник|торговец|торговка|лавочник|лекарь|призрак|дух)$/;
G.NP.alias = function (name) {
  var toks = G.NP.lc(name).replace(/[«»"()]/g, ' ').split(/[\s\-]+/).filter(Boolean);
  // v0.9.11: a canonical (world) name counts only when the whole name is that person's: «Владислав Ворон» is not Князь Ворон (G.NP.canonOk)
  var ok = function (key, tok) { return !G.NP.canonOk || G.NP.canonOk(name, key, tok); };
  for (var i = 0; i < toks.length; i++) { var t = toks[i]; if (G.NP.CANON[t] && ok(t)) return t; if (t === 'клепа' && ok('клёпа')) return 'клёпа'; }
  for (i = 0; i < toks.length; i++) { var t2 = toks[i]; if (t2.length < 5) continue; var ks = Object.keys(G.NP.CANON); for (var k = 0; k < ks.length; k++) { var a = ks[k].replace(/ё/g, 'е'); if (a.length >= 5 && (t2.indexOf(a.slice(0, a.length - 1)) === 0 || a.indexOf(t2.slice(0, t2.length - 1)) === 0) && Math.abs(a.length - t2.length) <= 2 && ok(ks[k], t2)) return ks[k]; } }
  return (G.CT && G.CT.key) ? G.CT.key(name) : G.NP.lc(name);
};
// ---- reading hints from the role / look text
G.NP.FEM = /(хозяйк|паромщиц|старостих|гильдмейстерш|матушк|мать|сестр|знахарк|старух|жриц|банщиц|торговк|трактирщиц|лавочниц|маркитантк|старьевщиц|атаманш|воительниц|дама|дамы|ведьм|вдов|девушк|женщин|госпож|королев|баронесс|прислужниц|служанк|повариха|кухарк|травниц|швеи?|швея|рыбачк|охотниц)/;
G.NP.MALE = /(трактирщик|хозяин|кузнец|купец|охотник|торговец|лавочник|старик|дед|отец|брат|мужчин|стражник|капитан|лекарь|жрец|священник|инквизитор|монах|послушник|мытарь|барон|граф|лорд|король|князь|скупщик|контрабандист|бандит|разбойник|аптекарь|оружейник|кожевник|маркитант|вор|наёмник|наемник|солдат|старшина|медник|ученик|привратник|паромщик|перевозчик)/;
G.NP.RACES = [[/эльф/, 'elf'], [/гном|дварф/, 'dwarf'], [/полурос|хоббит/, 'halfling'], [/полуорк/, 'halforc'], [/тифлинг|рогат/, 'tiefling']];
G.NP.KINDS = [ // role words -> outfit kind (first match wins)
  [/(инквизитор)/, 'inquisitor'], [/(король|королев|князь|правител)/, 'king'], [/(барон|граф|лорд|дворянин|знать|знатн|канцлер|вельмож|придвор|гильдмейст|нобил|господин|госпожа)/, 'noble'],
  [/(архидьякон|священник|жрец|жриц|епископ|проповедник|патриарх|иерей)/, 'priest'], [/(монах|послушник|брат-|сестра |сестр[аы]\b|келарь|эконом|отец |скит|обител|настоятел|травниц)/, 'monk'],
  [/(стражник|страж|караул|капитан|солдат|наёмник|наемник|охранник|воин|дозорн|ополч|смотрител|десятник|сержант)/, 'guard'],
  [/(трактирщ|корчм|кабатчи|хозяйк|хозяин|повар|кухар|банщи|пекар|постоял)/, 'apron'], [/(кузнец|оружейн|бронник|кожевн|кожевник|медник|плотник|углежог|мастеровой)/, 'smith'],
  [/(лекарь|лекар|аптекар|алхимик|целител|врач|знахар|костоправ)/, 'healer'], [/(маг|чародей|колдун|волшебник|алхимик|ученик|звездочёт|книжник|писец|писарь|переписчик)/, 'mage'],
  [/(охотник|охотниц|следопыт|егерь|лесник|возниц|погонщик|стрелок|лучник)/, 'hunter'], [/(паромщ|перевозчик|рыбак|рыбачк|лодочник|бурлак|речник|речного)/, 'ferry'],
  [/(купец|торговец|торговк|маркитант|лавочник|менял|мытарь|мыто|приказчик|скупщик|казначей)/, 'merchant'],
  [/(вор |вора|контрабанд|шпион|убийц|лазутчик|головорез|барыг)/, 'thief'], [/(бандит|разбойник|мародёр|мародер|атаман|главарь|налётчик|налетчик)/, 'bandit'],
  [/(нищ|бродяг|попрошай|старьёвщ|старьевщ|оборван|беспризорн|беженц|гробовщик|могильщик)/, 'rags'], [/(староста|старостих|крестьян|селянин|деревенск|пастух|земледел|поселянин|слуга|служанк|прислуг)/, 'villager']
];
G.NP.TINT = { apron: '#4a2e1c', guard: '#232830', priest: '#2a2a3a', inquisitor: '#220f12', monk: '#2e2a22', merchant: '#2e2a1a', noble: '#2a1a3a', king: '#2e1218', smith: '#2e2218', healer: '#1a2c2c', mage: '#1a1e38', hunter: '#1c2e1e', ferry: '#1a2c3a', thief: '#161a1e', bandit: '#2e1a14', rags: '#2a2620', villager: '#2e2a1e', scarf: '#2c2e20' };
G.NP.hintsOf = function (text) {
  var t = G.NP.lc(text), h = {}, m;
  G.NP.RACES.forEach(function (r) { if (r[0].test(t)) h.race = r[1]; });
  if (/(седой|седая|седые|седеющ|седина)/.test(t)) h.hc = 'grey'; else if (/(белоснежн|белые волосы|белых волос|белоголов)/.test(t)) h.hc = 'white'; else if (/(рыж|огненн)/.test(t)) h.hc = 'red'; else if (/(светловолос|русые|русая|белокур|блонд|светлые волосы)/.test(t)) h.hc = 'blond'; else if (/(черноволос|чёрные волосы|черные волосы|смоляные|вороные)/.test(t)) h.hc = 'black'; else if (/(каштанов)/.test(t)) h.hc = 'brown'; else if (/(темноволос|тёмные волосы|темные волосы)/.test(t)) h.hc = 'dark';
  if (/(лыс|бритоголов|безволос)/.test(t)) { h.hl = 'bald'; h.hc = 'shaved'; } else if (/(длинн[а-я]* ([а-я]+ )?волос|длинноволос|длинная коса|длинные косы)/.test(t)) h.hl = 'long'; else if (/(коротк[а-я]* ([а-я]+ )?(волос|стриж)|стрижен|ёжик|ежик)/.test(t)) h.hl = 'short';
  if (/(коса|косу|косой|косы)/.test(t)) h.hs = 'braid'; else if (/(пучок|пучке)/.test(t)) h.hs = 'bun'; else if (/(хвост)/.test(t)) h.hs = 'tail'; else if (/(растрёпан|растрепан|лохмат|всклокоч)/.test(t)) h.hs = 'messy'; else if (/(кудр|курчав)/.test(t)) h.hs = 'curly';
  if (/(бород|усат[а-я]* и бород)/.test(t)) h.face = 'beard'; else if (/(щетин|небрит)/.test(t)) h.face = 'stubble'; else if (/(усы|усат)/.test(t)) h.face = 'moustache'; else if (/(веснушк)/.test(t)) h.face = 'freckles'; else if (/(худое лицо|впалые|измождён|изможден|костлявый|осунув)/.test(t)) h.face = 'gaunt'; else if (/(скулы|острые черты|резкие черты)/.test(t)) h.face = 'sharp'; else if (/(круглолиц|широкое лицо|скуласт)/.test(t)) h.face = 'broad'; else if (/(мягкие черты|добродушн|пухлощёк|пухлощек)/.test(t)) h.face = 'soft';
  if (/(бакенбард)/.test(t)) h.beard = 'sideburns'; if (/(ирокез)/.test(t)) h.hs = 'mohawk'; if (/(улыб|весел|весёл|приветлив)/.test(t)) h.mood = 'smile'; if (/(раскос)/.test(t)) h.eyeShape = 'tilted'; if (/(плечист|широкоплеч)/.test(t)) h.shoulders = 'broad';
  if (/(шрам)/.test(t)) h.marks = /(бров)/.test(t) ? 'scar_brow' : /(губ)/.test(t) ? 'scar_lip' : /(подбород)/.test(t) ? 'scar_chin' : 'scar_face'; else if (/(когт)/.test(t)) h.marks = 'claws'; else if (/(бельм|слеп[а-я]* на (один|левый|правый) глаз)/.test(t)) h.marks = 'blind'; else if (/(ожог|обожжён|обожжен)/.test(t)) h.marks = 'burns'; else if (/(клеймо)/.test(t)) h.marks = 'brand'; else if (/(татуировк|наколк)/.test(t)) h.marks = /(шее|шея)/.test(t) ? 'tattoo_neck' : /(лиц|щек|щёк)/.test(t) ? 'tattoo_face' : 'tattoo_arm';
  if (/(зелён[а-я]* глаз|зелены[а-я]* глаз)/.test(t)) h.eyes = 'green'; else if (/(голуб|синие глаз|синих глаз)/.test(t)) h.eyes = 'blue'; else if (/(карие|карих|тёмные глаза|темные глаза)/.test(t)) h.eyes = 'brown'; else if (/(серые глаза|серых глаз|стальн)/.test(t)) h.eyes = 'grey'; else if (/(янтар|жёлтые глаза|желтые глаза)/.test(t)) h.eyes = 'amber'; else if (/(чёрные глаза|черные глаза)/.test(t)) h.eyes = 'black';
  if (/(бледн|мертвенн|белокож)/.test(t)) h.skin = 'pale'; else if (/(смугл|оливков)/.test(t)) h.skin = 'olive'; else if (/(загорел|обветрен|дублён|дублен)/.test(t)) h.skin = 'tan'; else if (/(тёмная кожа|темная кожа|тёмнокож|темнокож|чернокож)/.test(t)) h.skin = 'dark';
  if (/(толст|полн[а-я]+ |грузн|пузат|дородн)/.test(t)) h.body = 'full'; else if (/(худ[а-я]+|тощ|костлявый|щупл|хилый)/.test(t)) h.body = 'thin'; else if (/(здоровяк|мускулист|громил|могуч|богатыр)/.test(t)) h.body = 'muscular'; else if (/(крепк|коренаст|плечист|широкоплеч)/.test(t)) h.body = 'strong';
  if (/(высок|долговяз|рослый|рослая)/.test(t)) h.height = 'tall'; else if (/(низк|коренаст|приземист|невысок|малорослый)/.test(t)) h.height = 'short';
  if (/(горбин|орлин[а-я]* нос)/.test(t)) h.nose = 'hooked'; else if (/(курнос|вздёрнут[а-я]* нос|вздернут[а-я]* нос)/.test(t)) h.nose = 'snub'; else if (/(перебит[а-я]* нос|сломан[а-я]* нос|свёрнут[а-я]* нос|свернут[а-я]* нос)/.test(t)) h.nose = 'broken';
  if (/(серьг|серёжк|сережк)/.test(t)) h.acc = ['earring'];
  if (/(угрюм|суров|хмур)/.test(t)) h.mood = 'stern'; else if (/(устал|измождён|изможден)/.test(t)) h.mood = 'weary'; else if (/(ухмыл|усмеш|насмешлив)/.test(t)) h.mood = 'smirk'; else if (/(печальн|грустн|скорбн)/.test(t)) h.mood = 'sad';
  if (/(очк|пенсне|монокль)/.test(t)) h.x = (h.x || []).concat('glasses'); if (/(одноглаз|повязк[аи]? на глаз|без глаза)/.test(t)) h.x = (h.x || []).concat('patch');
  if (/(сажа|сажей|копот|перемазан)/.test(t)) h.x = (h.x || []).concat('soot');
  if ((m = t.match(/(\d{2})\s*(?:лет|года|год)|(?:лет|возраст)[^\d]{0,6}(\d{2})/))) { var a = +(m[1] || m[2]); if (a >= 18 && a <= 120) h.age = a; } else if (/(старик|старух|древн|дряхл|глубок[а-я]* стар|седобород)/.test(t)) h.age = 66; else if (/(пожил|немолод|в годах|седеющ)/.test(t)) h.age = 54; else if (/(средних лет|зрел)/.test(t)) h.age = 42; else if (/(молод|юн[а-я]+ |молоденьк|юнош|девушк)/.test(t)) h.age = 22;
  if (FEMX(t)) h.g = 'f'; else if (G.NP.MALE.test(t)) h.g = 'm';
  function FEMX(s) { return G.NP.FEM.test(s) && !/(трактирщик |хозяин )/.test(s); }
  return h;
};
G.NP.wb = function (re) { return new RegExp('(^|[^а-яё])(?:' + re.source + ')'); };
G.NP.FEM = G.NP.wb(G.NP.FEM); G.NP.MALE = G.NP.wb(G.NP.MALE); G.NP.KINDS.forEach(function (k) { k[0] = G.NP.wb(k[0]); });
G.NP.NOFACE = /(ребён|ребен|дитя|дети|малыш|мальчишк|девчонк|подросток|отрок|беспризорник лет|годовал|школьник)/;
G.NP.MONSTER = /(зомби|скелет|упыр|тварь|чудовищ|монстр|гончая|нежить|вурдалак|труп|волк$|стая|мор-тварь|бес$)/;
G.NP.pickOpt = function (arr, r) { return arr[Math.floor(r() * arr.length) % arr.length]; };
// build the full parameter set of one NPC from what is known about them (hand-tuned entry first, then text hints, then the name seed for the rest)
G.NP.build = function (who) {
  var name = String(who.name || '').trim(), text = [name, who.role || '', who.look || ''].join(' ');
  if (G.NP.NOFACE.test(G.NP.lc(text)) || (who.age && who.age < 18)) return { none: 'child', name: name };
  if (G.NP.MONSTER.test(G.NP.lc(who.role || ''))) return { none: 'monster', name: name };
  var al = G.NP.alias(name), cn = G.NP.CANON[al], r = G.NP.rng(G.NP.hash(al + '|' + name)), hint = G.NP.hintsOf((who.role || '') + ' ' + (who.look || '') + ' ' + name), lcn = G.NP.lc(name);
  var P = { v: 1, name: name, alias: al, canon: !!cn };
  var fem = cn ? cn.g === 'f' : (hint.g ? hint.g === 'f' : G.NP.FEM.test(G.NP.lc(who.role || '') + ' ' + lcn) ? true : (G.CT && G.CT.fem ? G.CT.fem(name.replace(/^[А-ЯЁа-яё]+\s+(?=[А-ЯЁ])/, '')) : false));
  P.gender = who.gender || (fem ? 'f' : 'm');
  P.race = cn ? cn.race : (hint.race || 'human');
  var age = cn ? cn.age : (hint.age || (who.age && who.age >= 18 ? who.age : 0)) || (26 + Math.floor(r() * 30)); if (who.age && who.age >= 18 && !cn) age = who.age;
  var L = { age: G.clamp(age, 18, 90) };
  var g = P.gender, men = g !== 'f', hairs = ['black', 'dark', 'brown', 'brown', 'red', 'blond', 'dark'], lens = men ? ['short', 'short', 'short', 'mid'] : ['mid', 'long', 'long', 'mid'], styles = men ? ['loose', 'loose', 'messy', 'tail', 'curly'] : ['loose', 'braid', 'bun', 'braid', 'tail'];
  var eyesA = ['brown', 'brown', 'grey', 'blue', 'green', 'amber'], skinsA = ['fair', 'fair', 'olive', 'tan', 'pale', 'tan'], facesA = men ? ['plain', 'plain', 'sharp', 'broad', 'stubble', 'beard', 'gaunt', 'soft', 'moustache'] : ['plain', 'soft', 'sharp', 'freckles', 'plain', 'broad'], bodyA = ['avg', 'avg', 'lean', 'strong', 'thin', 'full'], hA = ['mid', 'mid', 'short', 'tall'];
  var rr = [r(), r(), r(), r(), r(), r(), r(), r(), r(), r()]; // fixed number of draws -> stable whatever the hints are
  var hc = cn ? cn.hc : hint.hc || G.NP.pickOpt(hairs, function () { return rr[0]; }); if (!cn && !hint.hc && L.age >= 60) hc = rr[8] < 0.7 ? 'grey' : 'white'; else if (!cn && !hint.hc && L.age >= 48 && rr[8] < 0.5) hc = 'grey';
  L.hairColor = hc; L.hairLen = cn ? cn.hl : hint.hl || G.NP.pickOpt(lens, function () { return rr[1]; }); L.hairStyle = cn ? cn.hs : hint.hs || G.NP.pickOpt(styles, function () { return rr[2]; });
  L.eyes = cn ? cn.eyes : hint.eyes || G.NP.pickOpt(eyesA, function () { return rr[3]; }); L.skin = cn ? cn.skin : hint.skin || G.NP.pickOpt(skinsA, function () { return rr[4]; });
  L.face = cn ? cn.face : hint.face || G.NP.pickOpt(facesA, function () { return rr[5]; }); if (g === 'f' && (L.face === 'beard' || L.face === 'stubble' || L.face === 'moustache')) L.face = 'plain';
  L.marks = cn ? cn.marks : hint.marks || (rr[9] < 0.12 ? 'scar_face' : 'none'); L.body = cn ? cn.body : hint.body || G.NP.pickOpt(bodyA, function () { return rr[6]; }); L.height = cn ? cn.height : hint.height || G.NP.pickOpt(hA, function () { return rr[7]; });
  // v0.6.1.2: finer face details from a separate seed (the draws above stay as they were, so known faces do not change shape)
  var rx = G.NP.rng(G.NP.hash(al + '|x|' + name)), xr = [rx(), rx(), rx(), rx(), rx(), rx()], pk = function (arr, i) { return G.NP.pickOpt(arr, function () { return xr[i]; }); };
  L.brows = pk(['natural', 'natural', 'natural', 'thick', 'thin', 'arched', 'frown'], 0); L.nose = hint.nose || pk(['straight', 'straight', 'straight', 'hooked', 'snub', 'broad', 'broken'], 1);
  L.lips = pk(['natural', 'natural', 'thin', 'full'], 2); L.mood = hint.mood || pk(['calm', 'calm', 'calm', 'stern', 'weary', 'smirk', 'sad'], 3);
  if (hint.acc) L.acc = hint.acc; else if (xr[4] < (g === 'f' ? 0.3 : 0.1)) L.acc = [xr[5] < 0.5 ? 'earrings' : 'earring'];
  // v0.9.7: the new editor features for townsfolk too (from a third seed, so the draws above keep every known face as it was)
  var ry = G.NP.rng(G.NP.hash(al + '|y|' + name)), yr = [ry(), ry(), ry(), ry()], pk2 = function (arr, i) { return G.NP.pickOpt(arr, function () { return yr[i]; }); };
  L.eyeShape = hint.eyeShape || pk2(['almond', 'almond', 'almond', 'hooded', 'narrow', 'big', 'tilted'], 0); L.shoulders = hint.shoulders || pk2(['mid', 'mid', 'mid', 'narrow', 'broad'], 1);
  if (!hint.mood && yr[2] < 0.22) L.mood = pk2(['smile', 'smile', 'cold', 'angry'], 3);
  if (L.hairStyle === 'loose' && !cn && !hint.hs && yr[2] > 0.8) L.hairStyle = g === 'f' ? 'side' : 'back';
  if (!cn && g !== 'f' && !hint.face && (L.face === 'beard' || L.face === 'stubble') && yr[3] < 0.5) { L.beard = yr[3] < 0.2 ? 'short' : yr[3] < 0.35 ? 'sideburns' : 'goatee'; L.face = 'plain'; }
  if (!cn && !hint.face && L.face === 'plain' && yr[1] > 0.7) L.face = pk2(['oval', 'round', 'long', 'square'], 2);
  if (hint.beard && g !== 'f') { L.beard = hint.beard; if (G.AP.BEARDISH[L.face]) L.face = 'plain'; }
  if (L.marks === 'tattoo_arm' || L.marks === 'tattoo_neck' || L.marks === 'tattoo_face') { L.tattoo = L.marks.slice(7); L.marks = 'none'; }
  P.look = G.AP.norm(L, g);
  // clothing from the role
  var kind = cn ? cn.kind : '', rt = G.NP.lc((who.role || '') + ' ' + name + ' ' + (who.venueKind || ''));
  if (!kind) { for (var i = 0; i < G.NP.KINDS.length; i++) if (G.NP.KINDS[i][0].test(rt + ' ')) { kind = G.NP.KINDS[i][1]; break; } if (!kind) kind = g === 'f' && rr[3] < 0.5 ? 'scarf' : 'villager'; if (kind === 'villager' && g === 'f' && rr[2] < 0.4) kind = 'scarf'; }
  var pal = ['#5a4a34', '#4a5a3a', '#5a3a3a', '#3a4a5a', '#6a5a3a', '#4a3a5a', '#3a5a52', '#6a4a2a'], cloth = cn ? cn.cloth : { guard: '#2c2c32', priest: '#d0c8b0', inquisitor: '#1c1a1e', monk: '#5a4a38', merchant: '#6a3a3a', noble: '#3a2a5a', king: '#6a1f2a', smith: '#5a4028', healer: '#2a4040', mage: '#2a2f4a', hunter: '#3a4a2a', thief: '#2a2f34', bandit: '#4a2a22', rags: '#4a3c30' }[kind] || pal[Math.floor(rr[4] * pal.length) % pal.length];
  P.outfit = { kind: kind, cloth: cloth, acc: cn ? cn.acc : { guard: '#c9a65a', priest: '#c9a65a', inquisitor: '#a82a22', merchant: '#c9a65a', noble: '#c9a65a', king: '#c9a65a', apron: '#d9d0b4', smith: '#2a2018', healer: '#d8d4c8', ferry: '#c9b46a', hunter: '#6a5a3a' }[kind] || '#8a7a5a', base: { guard: 'chain', priest: 'robe', inquisitor: 'tunic', monk: 'robe', mage: 'robe', hunter: 'leather', smith: 'leather', bandit: 'leather', thief: 'leather', noble: 'tunic', king: 'tunic', healer: 'tunic', merchant: 'tunic', apron: 'tunic', rags: 'tunic', ferry: 'tunic', villager: 'tunic', scarf: 'tunic' }[kind] || 'tunic' };
  var xs = cn ? cn.x.slice() : (hint.x || []).slice(); if (kind === 'smith' && !cn && rr[5] < 0.5) xs.push('soot');
  P.x = xs; P.hx = { tint: G.NP.TINT[kind] };
  if (xs.indexOf('ghost') >= 0) { P.hx = { tint: '#10202e', skin: '#9fb5c8', eye: '#9fe8ff', hair: '#dfe8f0', ghost: true }; }
  if (/(призрак|дух\b|мертвец|покойник|неупокоен)/.test(G.NP.lc(who.role || '')) && !P.hx.ghost) P.hx = { tint: '#10202e', skin: '#9fb5c8', eye: '#9fe8ff', ghost: true };
  return P;
};
// stored parameters (st.npcp[alias]): the face never changes once made
G.NP.get = function (st, who) {
  var al = G.NP.alias(who.name || ''); if (!st) return G.NP.build(who); st.npcp = st.npcp || {};
  var p = st.npcp[al]; if (p && (p.look || p.none)) return p;
  p = G.NP.build(who); st.npcp[al] = p; var ks = Object.keys(st.npcp); if (ks.length > 120) delete st.npcp[ks[0]]; return p;
};
G.NP.char = function (p) { return { name: p.name, race: p.race || 'human', gender: p.gender || 'm', cls: '', inv: [], look: p.look, outfit: p.outfit, hx: p.hx || {}, xs: p.x || [] }; };
// faceless placeholder (children, beasts): a dim pixel bust with a question mark, no features
G.NP.silhouette = function (size, name) {
  var r = G.PX.cached('silhouette', function () {
    var W = G.PX.W, H = G.PX.H, b = new Int32Array(W * H).fill(0x060508), P = function (x, y, c) { if (x >= 0 && y >= 0 && x < W && y < H) b[y * W + x] = c; }, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var dh = Math.pow((x + 0.5 - 40) / 13, 2) + Math.pow((y + 0.5 - 32) / 16, 2), tw = y > 50 ? Math.min(36, 8 + (y - 50) * 2.4) : 0; if (dh < 1 || (y > 46 && Math.abs(x + 0.5 - 40) < (y < 52 ? 5 : tw))) P(x, y, G.PX.BAY[((y & 3) << 2) | (x & 3)] < 3 ? 0x1c1820 : 0x141117); }
    ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'].forEach(function (row, j) { for (var i = 0; i < 5; i++) if (row[i] === '#') { P(36 + i * 2, 22 + j * 2, 0x6a6270); P(37 + i * 2, 22 + j * 2, 0x6a6270); P(36 + i * 2, 23 + j * 2, 0x4a4450); P(37 + i * 2, 23 + j * 2, 0x4a4450); } });
    return G.PX.png(b, W, H);
  });
  return G.PX.wrap(r, size || 56, 'portrait npcp none', name || 'без портрета');
};
G.NP.svg = function (st, who, size) { var p = G.NP.get(st, who); if (p.none) return G.NP.silhouette(size, who.name); return G.AP.svg(G.NP.char(p), { size: size || 56 }); };
// ---- clothing and headgear for the pixel portrait (called by G.AP.paint through c.outfit.kind)
G.NP.PXNECK = { apron: ['v', 6], guard: ['crew', 2], priest: ['high', 0], inquisitor: ['high', 0], monk: ['wrap', 6], merchant: ['v', 7], noble: ['high', 0], king: ['crew', 3], smith: ['crew', 3], healer: ['wrap', 6], mage: ['high', 0], hunter: ['v', 7], ferry: ['crew', 2], thief: ['crew', 2], bandit: ['v', 8], rags: ['v', 9], villager: ['v', 6], scarf: ['crew', 2] };
G.NP.PXMAT = { apron: 'knit', guard: 'chain', priest: 'cloth', inquisitor: 'fine', monk: 'rough', merchant: 'fine', noble: 'fine', king: 'fine', smith: 'knit', healer: 'cloth', mage: 'cloth', hunter: 'leather', ferry: 'cloth', thief: 'leather', bandit: 'leather', rags: 'rough', villager: 'knit', scarf: 'knit' };
G.NP.pxBody = function (kind, K) {
  var P = K.P, L = K.L, GT = K.GT, M = K.M, tw = K.twAt, sy = K.sy, y0 = K.y0, cy = K.cy, nw = K.nw, cr = K.crease, H = K.H, LE = K.LE, ME = K.ME, GO = K.GO, AC = K.AC, CL = K.CL, SK = K.SK, hs = K.hs;
  var inT = function (x, y) { return Math.abs(x + 0.5 - 40) < tw(y); };
  var area = function (y1, y2, fx, fn) { for (var y = y1; y <= y2 && y < H; y++) for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40; if (!inT(x, y) || !fx(dx, y)) continue; fn(x, y, dx); } };
  var line = function (x1, y1, x2, y2, fn) { var n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (var i = 0; i <= n; i++) { var x = Math.round(x1 + (x2 - x1) * i / n), y = Math.round(y1 + (y2 - y1) * i / n); if (inT(x, y)) fn(x, y, i); } };
  var belt = function (yb, R) { area(yb, yb + 2, function (dx) { return Math.abs(dx) < cr; }, function (x, y) { P(x, y, L(R, y === yb ? 4 : y === yb + 2 ? 1.5 : 3, x, y, 0.3)); }); };
  var rope = function (yb) { var R = K.ramp('#8a7a5a', 0.4); area(yb, yb + 1, function (dx) { return Math.abs(dx) < cr; }, function (x, y) { P(x, y, R[(x + y) % 3 === 0 ? 1 : 4]); }); for (var t = 0; t < 9; t++) P(44 + (t & 1), yb + 2 + t, R[t % 2 ? 2 : 4]); };
  var diag = function (R, fromRight) { for (var t = 0; t < 46; t++) { var x = fromRight ? Math.round(53 - t * 0.62) : Math.round(26 + t * 0.62), y = sy - 3 + t; if (Math.abs(x + 0.5 - 40) < tw(y) - 1) { P(x, y, R[4]); P(x + (fromRight ? 1 : -1), y, R[2]); P(x - (fromRight ? 1 : -1), y, R[1]); } } };
  var fur = function (R, y1, depth, wid) { area(y1, y1 + depth + 4, function (dx, y) { var ad = Math.abs(dx), bot = y1 + depth - ad * (depth / wid) + (hs(Math.round(dx * 3), 51) * 2.2); return ad < wid && y <= bot + 3 && y >= y1 - (ad < nw ? 0 : 1); }, function (x, y, dx) { P(x, y, L(R, 3.4 - dx / 30 + (hs(x, y) - 0.5) * 2.2 - (y - y1) * 0.08, x, y, 0.2)); }); };
  if (kind === 'apron' || kind === 'smith') {
    var R = kind === 'smith' ? LE : AC.map(function (c) { return K.mixI(c, 0x3a3634, 0.45); });
    if (kind === 'smith') area(sy + 7, H - 1, function (dx) { return Math.abs(dx) > cr + 1; }, function (x, y, dx) { var ad = Math.abs(dx), w = tw(y), u = (ad - cr - 1) / Math.max(1, w - cr - 1); P(x, y, y === sy + 7 ? L(CL, 3.6, x, y, 0) : L(SK, 1.9 - dx / 40 + Math.sin(u * 3.1) * 0.8 - (y < sy + 9 ? 0.8 : 0) - (ad > w - 1.5 ? 1 : 0) - (y - sy) * 0.03 + (K.BF ? K.BF.arm(x, y, dx) : 0), x, y)); });
    area(y0 + 5, H - 1, function (dx, y) { return Math.abs(dx) < 6 + (y - y0 - 5) * 0.12; }, function (x, y, dx) { var hw = 6 + (y - y0 - 5) * 0.12; P(x, y, L(R, 2.8 - dx / 10 - (Math.abs(dx) > hw - 1 ? 1.2 : 0) + Math.sin(dx * 1.1 + 1) * 0.35 + (kind === 'smith' && y % 7 === 0 ? -0.8 : 0) - (y - y0) * 0.012, x, y)); });
    [0, 1].forEach(function (s) { line(s ? 46 : 33, y0 + 5, s ? 44 : 35, y0 - 2, function (x, y) { P(x, y, R[s ? 2 : 3]); }); });
    if (kind === 'apron') { area(90, 91, function (dx) { return Math.abs(dx) < cr; }, function (x, y) { P(x, y, R[y === 90 ? 2 : 1]); }); P(48, 92, R[3]); P(49, 93, R[2]); P(47, 93, R[3]); }
  } else if (kind === 'guard') {
    area(y0 + 2, H - 1, function (dx, y) { return Math.abs(dx) < 9 - Math.max(0, y0 + 5 - y); }, function (x, y, dx) { P(x, y, L(CL, 3 - dx / 14 - (Math.abs(dx) > 7.6 ? 1.4 : 0), x, y)); });
    for (var y = y0 + 9; y <= y0 + 17; y++) { P(39, y, AC[4]); P(40, y, AC[3]); } for (var x = 36; x <= 43; x++) P(x, y0 + 12, AC[x < 40 ? 4 : 3]);
    [0, 1].forEach(function (s) { for (var yy = sy - 3; yy <= sy + 4; yy++) for (var xx = 0; xx < 40; xx++) { var cx = 40 - K.sw + 4, dd = Math.pow((xx + 0.5 - cx) / 6.5, 2) + Math.pow((yy + 0.5 - sy) / 4.5, 2); if (dd > 1) continue; var X = s ? M(xx) : xx; P(X, yy, L(ME, 4 - (yy - sy) * 0.3 - (dd > 0.7 ? 1.4 : 0) - s * 0.6, X, yy, 0.2)); } });
    belt(92, LE);
  } else if (kind === 'priest' || kind === 'mage' || kind === 'inquisitor') {
    var collar = kind === 'priest' ? K.ramp('#d8d4c8', 0.2) : kind === 'mage' ? AC : K.ramp('#5a1418', 0.7);
    area(cy - 2, y0 + 3, function (dx, y) { var ad = Math.abs(dx); return ad < nw + 1.5 + (y - cy + 2) * (kind === 'inquisitor' ? 0.9 : 0.35); }, function (x, y, dx) { var ad = Math.abs(dx), edge = ad > nw + 0.5 + (y - cy + 2) * (kind === 'inquisitor' ? 0.9 : 0.35); P(x, y, edge || y === cy - 2 ? L(collar, 4 - dx / 20, x, y, 0) : L(CL, 2.2 - dx / 10, x, y)); });
    if (kind === 'priest') { [0, 1].forEach(function (s) { area(y0 + 3, H - 1, function (dx) { return s ? dx > 3 && dx < 6 : dx < -3 && dx > -6; }, function (x, y) { P(x, y, L(AC, 3.6 - (s ? 0.6 : 0), x, y, 0)); }); var xc = s ? 44 : 35; P(xc, 90, AC[6]); P(xc - 1, 91, AC[6]); P(xc, 91, AC[6]); P(xc + 1, 91, AC[6]); P(xc, 92, AC[6]); }); }
    if (kind === 'mage') { for (var y2 = y0 + 3; y2 < H; y2++) { P(39, y2, y2 % 4 === 0 ? AC[6] : AC[2]); P(40, y2, y2 % 4 === 2 ? AC[5] : AC[1]); } P(39, y0 + 6, 0xbfe6ff); P(40, y0 + 6, 0x7ab0e0); P(39, y0 + 7, 0x5a80b0); P(40, y0 + 7, 0x3a5a90); }
    if (kind === 'inquisitor') { for (var y3 = y0 + 4; y3 < H; y3 += 4) { P(39, y3, ME[5]); P(40, y3, ME[3]); } area(y0 + 3, H - 1, function (dx) { return Math.abs(dx) < 1; }, function (x, y) { if (y % 4) P(x, y, CL[0]); }); }
    if (kind !== 'priest') rope(kind === 'mage' ? 91 : 200);
  } else if (kind === 'monk') { rope(88); }
  else if (kind === 'merchant' || kind === 'king') {
    fur(kind === 'king' ? K.ramp('#e8e4dc', 0.1) : K.ramp('#7a6650', 0.5), y0 - 3, kind === 'king' ? 9 : 5, nw + 11);
    if (kind === 'king') { area(y0 - 3, y0 + 12, function () { return true; }, function (x, y) { var c = GT(x, y), rgb = G.PX.rgb(c); if (rgb[0] > 150 && hs(x >> 1, y >> 1) < 0.12 && (x + y) % 3 === 0) { P(x, y, 0x141016); P(x, y + 1, 0x141016); } }); }
    for (var t = -7; t <= 7; t++) { var cx = Math.round(39.5 + t), cy2 = Math.round(y0 + (kind === 'king' ? 8 : 6) + 6 * (1 - Math.pow(t / 7, 2))); P(cx, cy2, (cx + cy2) % 2 ? GO[5] : GO[2]); }
    var md = y0 + (kind === 'king' ? 15 : 13); P(39, md, GO[5]); P(40, md, GO[4]); P(39, md + 1, GO[3]); P(40, md + 1, GO[2]); P(38, md, GO[3]); P(41, md, GO[2]);
  } else if (kind === 'noble') {
    area(cy - 1, cy + 4, function (dx, y) { return Math.abs(dx) < nw + 3.5 - Math.abs(y - cy - 1.5) * 0.6; }, function (x, y) { P(x, y, (x + (y & 1)) % 2 ? 0xd8d4cc : 0x8a8680); });
    for (var y4 = y0 + 3; y4 < H; y4 += 4) for (var x4 = 0; x4 < 80; x4++) { var d4 = x4 + 0.5 - 40; if (Math.abs(d4) < 7 && ((x4 + y4) % 8 === 0)) P(x4, y4, AC[3]); } area(y0 + 2, H - 1, function (dx) { return Math.abs(Math.abs(dx) - 7.5) < 0.6; }, function (x, y) { P(x, y, y % 2 ? AC[4] : AC[2]); });
    area(sy - 3, sy + 3, function (dx) { return Math.abs(dx) > K.sw - 7; }, function (x, y) { P(x, y, L(CL, 4 - (y - sy) * 0.4, x, y, 0.2)); if ((x + y) % 3 === 0) P(x, y, AC[4]); });
  } else if (kind === 'healer') {
    diag(LE, true); area(cy + 2, y0 + 1, function (dx) { return Math.abs(dx) < nw + 2; }, function (x, y, dx) { if (y === y0 + 1 || Math.abs(dx) > nw + 0.5) P(x, y, 0xb8b4aa); });
    for (var y5 = 92; y5 < 100; y5++) for (var x5 = 22; x5 < 30; x5++) if (inT(x5, y5)) P(x5, y5, L(LE, 3 - (y5 - 92) * 0.2 + (y5 === 92 ? 1 : 0), x5, y5));
  } else if (kind === 'hunter') {
    fur(K.ramp('#4a3e30', 0.5), y0 - 3, 4, K.sw - 2);
    diag(LE, false);
    [[53, sy - 7], [55, sy - 8], [57, sy - 7]].forEach(function (p) { for (var k = 0; k < 4; k++) P(p[0], p[1] + k, k === 0 ? 0xd8d0c0 : k < 3 ? 0x9a9284 : 0x4a3a2a); });
    belt(93, LE);
  } else if (kind === 'ferry') {
    area(sy, H - 1, function (dx) { return true; }, function (x, y, dx) { if ((x * 3 + (y >> 2)) % 9 === 0) P(x, y, L(CL, 4.4, x, y, 0)); });
    var RP = K.ramp('#9a8a6a', 0.45); for (var t2 = 0; t2 < 40; t2++) { var x6 = Math.round(54 - t2 * 0.6), y6 = sy - 4 + t2; if (Math.abs(x6 + 0.5 - 40) < tw(y6) - 1) for (var k2 = -1; k2 <= 1; k2++) P(x6 + k2, y6, RP[(t2 + k2 + 3) % 3 === 0 ? 1 : 4 - Math.abs(k2)]); }
  } else if (kind === 'thief') {
    diag(K.ramp('#2a2420', 0.4), true);
    [[46, sy + 2], [41, sy + 10]].forEach(function (p) { for (var k = 0; k < 4; k++) P(p[0], p[1] + k, k === 0 ? ME[5] : ME[2]); P(p[0] - 1, p[1] + 1, ME[4]); P(p[0] + 1, p[1] + 1, ME[3]); });
    belt(92, K.ramp('#2a2420', 0.4));
  } else if (kind === 'bandit') {
    var BR = K.ramp('#6a2a22', 0.6);
    // v0.6.3: a sleeveless leather vest — bare arms below the shoulder seam (muscle shading comes from a1xzz_anatomy)
    area(sy + 3, H - 1, function (dx) { return Math.abs(dx) > cr + 1; }, function (x, y, dx) { var ad = Math.abs(dx), w = tw(y), u = (ad - cr - 1) / Math.max(1, w - cr - 1); P(x, y, y === sy + 3 ? LE[4] : L(SK, 1.9 - dx / 40 + Math.sin(u * 3.1) * 0.8 - (y < sy + 5 ? 1.1 : 0) - (ad > w - 1.5 ? 1 : 0) - (ad < cr + 2 ? 0.8 : 0) - (y - sy) * 0.03 + (K.BF ? K.BF.arm(x, y, dx) : 0), x, y)); });
    area(cy + 1, y0 + 9, function (dx, y) { return Math.abs(dx) < nw + 2.5 - Math.max(0, y - y0) * 0.85; }, function (x, y, dx) { P(x, y, L(BR, 3.4 - dx / 10 + ((x + y * 2) % 5 === 0 ? 1.2 : 0), x, y)); });
    diag(LE, false); [0, 1, 2].forEach(function (k) { var x = 29 + k * 4, y = sy + 2 + Math.round(k * 4 / 0.62); P(x, y, LE[5]); P(x + 1, y, LE[4]); P(x, y + 1, LE[2]); P(x + 1, y + 1, LE[1]); });
  } else if (kind === 'rags') {
    [[27, sy + 8, 7, 6, '#5a5040'], [45, sy + 18, 6, 7, '#3e3a44'], [33, 88, 8, 5, '#4a3a30']].forEach(function (p) { var R = K.ramp(p[4], 0.5); for (var y = p[1]; y < p[1] + p[3]; y++) for (var x = p[0]; x < p[0] + p[2]; x++) { if (!inT(x, y)) continue; var edge = x === p[0] || y === p[1] || x === p[0] + p[2] - 1 || y === p[1] + p[3] - 1; P(x, y, edge ? ((x + y) % 2 ? R[5] : R[1]) : L(R, 2.8 + (hs(x, y) - 0.5), x, y)); } });
    for (var k3 = 0; k3 < 7; k3++) { var x7 = 26 + Math.floor(hs(k3, 61) * 28), y7 = sy + 4 + Math.floor(hs(k3, 62) * 30); if (inT(x7, y7)) { P(x7, y7, 0x070608); P(x7, y7 + 1, CL[0]); } }
    rope(91);
  } else if (kind === 'villager') {
    area(y0 + 1, H - 1, function (dx) { var ad = Math.abs(dx); return ad > 4 && ad < cr; }, function (x, y, dx) { P(x, y, L(AC.map(function (c) { return K.mixI(c, 0x1a1614, 0.55); }), 3 - dx / 16 - (Math.abs(Math.abs(dx) - 4.5) < 0.6 ? 1.4 : 0), x, y)); });
    for (var k4 = 0; k4 < 3; k4++) { P(38, y0 + 2 + k4 * 3, LE[2]); P(41, y0 + 2 + k4 * 3, LE[2]); P(39, y0 + 3 + k4 * 3, LE[4]); P(40, y0 + 3 + k4 * 3, LE[4]); }
  } else if (kind === 'scarf') {
    area(y0 - 2, y0 + 18, function (dx, y) { return Math.abs(dx) < (K.sw + 1) - (y - y0 + 2) * 1.5; }, function (x, y, dx) { P(x, y, L(AC, 3 - dx / 25 + ((x + y) % 4 === 0 ? 0.8 : 0) - (y > y0 + 14 ? 0.6 : 0), x, y)); });
    for (var k5 = 0; k5 < 5; k5++) P(38 + (k5 % 4), y0 + 19 + (k5 >> 2), AC[k5 % 2 ? 2 : 4]);
  }
};
G.NP.pxHead = function (kind, K) {
  var P = K.P, L = K.L, ty = K.ty, ey = K.ey, cy = K.cy, crW = K.crW, hwAt = K.hwAt, ME = K.ME, GO = K.GO, CL = K.CL, AC = K.AC;
  var dome = function (R, top, bot, extra, fn) { for (var y = top; y <= bot; y++) { var e1 = ey - 2, w = (crW + extra) * Math.pow(Math.max(0, 1 - Math.pow((e1 - y + 0.5) / (e1 - top + 1), 2.4)), 1 / 2.4); for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40; if (Math.abs(dx) >= w) continue; P(x, y, fn ? fn(x, y, dx, w) : L(R, 3.6 - dx / w * 1.2 - (Math.abs(dx) > w - 1 ? 1 : 0) + (y < top + 3 ? 0.8 : 0), x, y, 0.3)); } } };
  var brim = function (R, y, hw, v) { for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40; if (Math.abs(dx) >= hw) continue; P(x, y, L(R, v - dx / hw, x, y, 0)); P(x, y + 1, L(R, v - 2.2, x, y + 1, 0)); } };
  if (kind === 'guard') { dome(ME, ty - 3, ty + 6, 1.6); brim(ME, ty + 6, crW + 2.5, 4); for (var y = ty + 7; y <= ey + 2; y++) { P(39, y, ME[5]); P(40, y, ME[3]); } [[33, ty + 2], [46, ty + 2], [39, ty - 1]].forEach(function (p) { P(p[0], p[1], ME[6]); }); }
  else if (kind === 'inquisitor') { var HT = K.ramp('#1a1418', 0.5); for (var y2 = ty - 7; y2 <= ty + 3; y2++) { var w2 = crW + 0.5 - (ty + 3 - y2) * 0.12; for (var x2 = 0; x2 < 80; x2++) { var d2 = x2 + 0.5 - 40; if (Math.abs(d2) < w2) P(x2, y2, L(HT, 3 - d2 / w2 - (y2 === ty - 7 ? -0.8 : 0), x2, y2)); } } for (var x3 = 0; x3 < 80; x3++) { var d3 = x3 + 0.5 - 40; if (Math.abs(d3) < crW + 0.5) P(x3, ty + 1, HT[1]); } P(39, ty + 1, ME[5]); P(40, ty + 1, ME[4]); brim(HT, ty + 3, crW + 9, 3.4); }
  else if (kind === 'monk' || kind === 'thief' || (kind === 'hunter') || (kind === 'mage' && K.a.hairLen === 'short')) { G.AP.pxHead('hood', K); if (kind === 'thief') for (var y4 = ty + 3; y4 <= ey; y4++) for (var x4 = 0; x4 < 80; x4++) if (K.inF(x4, y4) && Math.abs(x4 + 0.5 - 40) > K.hwAt(y4) - 2.5) K.BL(x4, y4, 0x070608, 0.55); }
  else if (kind === 'merchant') { for (var y5 = ty - 5; y5 <= ty + 3; y5++) { var w5 = (crW + 2.5) * Math.sqrt(Math.max(0, 1 - Math.pow((y5 - ty + 1) / 4.5, 2))); for (var x5 = 0; x5 < 80; x5++) { var d5 = x5 + 0.5 - 42; if (Math.abs(d5) < w5) P(x5, y5, L(AC, 3.2 - d5 / w5 + (y5 < ty - 2 ? 0.7 : 0) - (y5 === ty + 3 ? 1.4 : 0), x5, y5)); } } }
  else if (kind === 'king') { for (var x6 = 0; x6 < 80; x6++) { var d6 = x6 + 0.5 - 40; if (Math.abs(d6) >= crW + 0.8) continue; P(x6, ty + 4, GO[5]); P(x6, ty + 5, GO[3]); P(x6, ty + 6, GO[2]); var pk = Math.round(d6 + 40) % 5; if (pk === 0) for (var k = 1; k <= 4; k++) P(x6, ty + 4 - k, GO[k === 4 ? 6 : 4]); if (pk === 1 || pk === 4) for (var k2 = 1; k2 <= 2; k2++) P(x6, ty + 4 - k2, GO[3]); } [[34, ty + 5], [39, ty + 5], [45, ty + 5]].forEach(function (p) { P(p[0], p[1], 0x9a1a2a); }); }
  else if (kind === 'noble' && K.fem) { for (var x7 = 0; x7 < 80; x7++) { var d7 = x7 + 0.5 - 40; if (Math.abs(d7) >= crW + 1) continue; if (x7 % 2 === 0) P(x7, ty + 3, 0xe8e4dc); } P(39, ty + 2, 0x6a8ab0); P(40, ty + 2, 0x4a6a90); }
  else if (kind === 'smith') { dome(K.ramp('#2e2620', 0.4), ty - 2, ty + 5, 1.2, function (x, y, dx, w) { return L(K.ramp('#2e2620', 0.4), 3 - dx / w + ((x + y) % 3 === 0 ? -0.7 : 0.2) - (y === ty + 5 ? 1 : 0), x, y); }); }
  else if (kind === 'ferry') { var ST = K.ramp('#9a8a5a', 0.45); for (var y8 = ty - 7; y8 <= ty + 4; y8++) { var w8 = (y8 - ty + 7) * 1.55 + 1; for (var x8 = 0; x8 < 80; x8++) { var d8 = x8 + 0.5 - 40; if (Math.abs(d8) < w8) P(x8, y8, L(ST, 3.6 - d8 / w8 * 1.2 + ((x8 + y8 * 2) % 4 === 0 ? -1 : 0) - (y8 === ty + 4 ? 1.6 : 0), x8, y8)); } } }
  else if (kind === 'bandit') G.AP.pxHead('kerchief', K);
  else if (kind === 'scarf') { var SC = AC; for (var y9 = ty - 3; y9 <= cy + 4; y9++) { var ow = y9 < ty + 4 ? (crW + 2.5) * Math.sqrt(Math.max(0, 1 - Math.pow((ty + 4 - y9) / 7.5, 2))) : y9 <= cy ? Math.max(hwAt(y9), 0) + 2.5 : K.nw + 3, iw = y9 < ty + 5 ? 0 : y9 <= cy - 1 ? hwAt(y9) - 0.8 : 0; for (var x9 = 0; x9 < 80; x9++) { var d9 = x9 + 0.5 - 40, ad = Math.abs(d9); if (ad >= ow || ad < iw) continue; P(x9, y9, L(SC, 3.2 - d9 / ow + ((x9 + y9) % 4 === 0 ? 0.7 : 0) - (ad < iw + 1 ? 1.3 : 0), x9, y9)); } } }
};
