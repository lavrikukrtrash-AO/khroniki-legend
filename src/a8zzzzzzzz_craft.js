// a8zzzzzzzz_craft: v0.6.6 crafting. The hero makes anything from what he carries: his own name and description for the thing, any
// items and trophies as materials (taken from beasts and monsters after a won fight, from the bodies of adults who died lately, or
// given by the master). The engine decides what it is (weapon, armour, shield, helmet, cloak, ring, amulet, clothes, potion, bomb,
// arrows, a keepsake), rolls the work (d20 + craft + materials), and sets quality, bonus, properties from the materials, rarity
// (обычный → легендарный) and a price; the thing goes to the inventory and sells for that price. Through the master too:
// [CRAFT name=".." type=.. from="..; .." desc=".."]. Limits: no genitals, breasts or other intimate parts of bodies, and nothing from
// children's remains — names, descriptions and materials with them are refused (also in [ITEM]).
(function () {
var CR = G.CF = {}, I = G.R.ITEMS;
var lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>\[\]{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); };
var has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };

// ---------------------------------------------------------------- base items the rules had no item for
I.cr_helm = { name: 'Шлем', kind: 'gear', slot: 'head', cost: 10, craft: true };
I.cr_cloak = { name: 'Плащ', kind: 'gear', slot: 'cloak', cost: 5, craft: true };
I.cr_ring = { name: 'Кольцо', kind: 'gear', slot: 'ring', cost: 5, craft: true };
I.cr_amulet = { name: 'Амулет', kind: 'gear', slot: 'neck', cost: 5, craft: true };
I.cr_trinket = { name: 'Самоделка', kind: 'trinket', cost: 2, craft: true };
I.cr_trophy = { name: 'Трофей', kind: 'trinket', cost: 1, craft: true };
if (G.R.ITEM_INFO) {
  G.R.ITEM_INFO.cr_helm = [2, 'Шлем, сделанный героем своими руками: защищает голову, а с хорошей работой — и бережёт от ударов.', 'Каждая заклёпка — своя, и каждую помнишь.'];
  G.R.ITEM_INFO.cr_cloak = [1, 'Плащ, сшитый героем своими руками: укрывает от дождя и пепла, а из хорошего материала — и от худшего.', 'Швы неровные, зато свои.'];
  G.R.ITEM_INFO.cr_ring = [0, 'Кольцо, сделанное героем своими руками: носится на пальце, удачная работа бережёт владельца.', 'Металл ещё помнит жар горна.'];
  G.R.ITEM_INFO.cr_amulet = [0, 'Амулет, сделанный героем своими руками: носится на шее; из сильного материала он хранит от бед.', 'Шнурок перетёрся, но держится.'];
  G.R.ITEM_INFO.cr_trinket = [1, 'Вещица, сделанная героем своими руками: память, трофей или подарок; знающий купец даст за неё цену.', 'Такую больше никто не сделает.'];
  G.R.ITEM_INFO.cr_trophy = [1, 'Трофей, снятый с поверженного: материал для мастерской — из него выйдет вещь с особыми свойствами.', 'Пахнет кровью и дорогой.'];
}
// the master never hands out these bases by name («Шлем», «Кольцо»): they exist only for crafted things
var _item = G.P.item; G.P.item = function (s) { var r = _item.apply(this, arguments); return r && I[r] && I[r].craft ? null : r; };

// ---------------------------------------------------------------- limits
// intimate parts of bodies and sexual words; «член гильдии/ордена…» is a member, not a body part
CR.SEX = /(влагалищ|вагин|вульв|клитор|половы\S* (губ|орган)|генитал|vagin|penis|genital|nipple|boob|пизд|п[ие]нис|фалл|хуй|хуя|хуе|хуи|мошонк|яичк|сиськ|титьк|сосок|соск[аиоу]|сосц|женск\S* груд|девичь\S* груд|её груд|ее груд|груд(ь|и|ью) (её|ее|девушк|женщин|девиц|бабы)|лобок|лобк|промежн|анус|анальн|ягодиц|задниц|жоп|срамн|срам([^а-я]|$)|(^|[^а-я])лон[оау]([^а-я]|$)|(^|[^а-я])лоне([^а-я]|$)|интимн|сексуальн|эротич|(^|[^а-я])порн|оргазм|сперм|минет|изнасил|член(?![а-я]*\s+(гильди|братств|орден|совет|семь|сект|отряд|рода|экипаж|общин|клан|культ|банд|двор|стаи)))/;
CR.CHILD = /(ребен|ребён|детей|детск|детя|детьми|дитя|дитят|младен|малыш|мальчик|мальчишк|мальчонк|девочк|девчонк|девчушк|подрост|отрок|отроч|сиротк)/;
CR.REMAINS = /(череп|кост|кож|голов|волос|зуб|сердц|кров|рук[аиу]|кисть|палец|пальц|глаз|скальп|уш[иа]|ухо|прах|тел[оа]|труп|мощ|останк|плоть|жир|сал[оа])/;
CR.bad = function (txt) {
  var t = lc(txt); if (!t) return '';
  if (CR.SEX.test(t)) return 'такое мастерская не делает: без интимных частей тел';
  if (CR.CHILD.test(t) && CR.REMAINS.test(t)) return 'такое мастерская не делает: никаких останков детей';
  return '';
};

// ---------------------------------------------------------------- what is being made
CR.T = {
  weapon: { ru: 'оружие', g: 'smith' }, armor: { ru: 'доспех', g: 'smith' }, shield: { ru: 'щит', g: 'smith' }, helm: { ru: 'шлем', g: 'smith', base: 'cr_helm' },
  cloak: { ru: 'плащ', g: 'leather', base: 'cr_cloak' }, ring: { ru: 'кольцо', g: 'jewel', base: 'cr_ring' }, amulet: { ru: 'амулет', g: 'jewel', base: 'cr_amulet' },
  clothes: { ru: 'одежда', g: 'leather' }, potion: { ru: 'зелье', g: 'alch' }, bomb: { ru: 'бомба', g: 'alch' }, ammo: { ru: 'стрелы', g: 'tinker' }, trinket: { ru: 'вещица', g: 'tinker', base: 'cr_trinket' }
};
CR.ORDER = ['weapon', 'armor', 'shield', 'helm', 'cloak', 'ring', 'amulet', 'clothes', 'potion', 'bomb', 'ammo', 'trinket'];
CR.BONUS_TYPES = ['weapon', 'armor', 'shield', 'helm', 'cloak', 'ring', 'amulet'];
CR.DETECT = [
  [/(шлем|шелом|каск|забрал|маск[аиу]|корон|венц|венец|диадем|обруч)/, 'helm'],
  [/(щит|баклер|павез)/, 'shield'],
  [/(плащ|накидк|манти[яюи]|пелерин|капюшон|балахон)/, 'cloak'],
  [/(кольц|перстен|печатк)/, 'ring'],
  [/(амулет|ожерель|оберег|талисман|кулон|медальон|ладанк|подвеск|бусы|четки|фетиш|гривн)/, 'amulet'],
  [/(зель|эликсир|отвар|настой|снадоб|бальзам|мазь|микстур|противояд|антидот)/, 'potion'],
  [/(бомб|гранат|зажигат|горюч|взрывч|святая вода|святой воды)/, 'bomb'],
  [/(стрел|болт[ыа ]|болтов)/, 'ammo'],
  [/(доспех|брон[яиюе]|латы|латн|кирас|нагрудник|кольчуг|панцир|чешуйчат|полулат|поддоспеш|стеган|куртк|колет|бригантин|гамбезон)/, 'armor'],
  [/(рубах|рубаш|плать|камзол|кафтан|жилет|одежд|штаны|сапог|перчат|наряд|сорочк|туник|ряс[аыу])/, 'clothes']
];
CR.WEAPON = [[/двуручн\S* (меч|клинок)|эспадон|фламберг/, 'greatsword'], [/рапир|шпаг/, 'rapier'], [/сабл|ятаган|скимитар|палаш|катан/, 'scimitar'],
  [/коротк\S* (меч|клинок)|тесак|гладиус/, 'shortsword'], [/кинжал|нож([^н]|$)|стилет|кортик|заточк/, 'dagger'], [/меч|клинок/, 'longsword'],
  [/секир|двуручн\S* топор|бердыш/, 'greataxe'], [/метательн\S* топор|топорик/, 'handaxe'], [/топор/, 'battleaxe'], [/кувалд|двуручн\S* молот/, 'maul'],
  [/молот/, 'warhammer'], [/кирк|клевец|чекан/, 'war_pick'], [/моргенштерн|утренн\S* звезд/, 'morningstar'], [/(^|[^а-я])цеп|кистен/, 'flail'],
  [/булав|шестопер|пернач/, 'mace'], [/палиц/, 'greatclub'], [/дубин/, 'club'], [/алебард/, 'halberd'], [/глеф|(^|[^а-я])кос[аыу]([^а-я]|$)/, 'glaive'],
  [/метательн\S* копь|джавелин|сулиц/, 'javelin'], [/копь|копье|(^|[^а-я])пик[аиу]([^а-я]|$)|рогатин/, 'spear'], [/трезуб|(^|[^а-я])вил[ыа]([^а-я]|$)/, 'trident'],
  [/дротик|сюрикен/, 'dart'], [/кнут|плет[ьи]|(^|[^а-я])бич/, 'whip'], [/серп/, 'sickle'], [/посох|(^|[^а-я])шест([^а-я]|$)/, 'quarterstaff'],
  [/ручн\S* арбалет/, 'hand_crossbow'], [/тяжел\S* арбалет/, 'heavy_crossbow'], [/арбалет/, 'light_crossbow'], [/коротк\S* лук/, 'shortbow'],
  [/(^|[^а-я])лук(|а|ом|и)([^а-я]|$)/, 'longbow'], [/праща|пращ([^а-я]|$)/, 'sling'], [/оружи|клык|коготь|когти|жало|шип/, 'dagger']];
CR.ARMOR = [[/полулат/, 'half_plate'], [/латы|латн|(^|[^а-я])лат([^а-я]|$)/, 'plate'], [/кирас|нагрудник/, 'breastplate'], [/кольчуж\S* (рубах|рубаш)/, 'chain_shirt'],
  [/кольчуг/, 'chain_mail'], [/чешу|панцир/, 'scale_mail'], [/наборн|шинн|пластинчат|бригантин/, 'splint'], [/колечн/, 'ring_mail'], [/клепан/, 'studded'],
  [/стеган|поддоспеш|гамбезон|ватн/, 'padded'], [/шкур|(^|[^а-я])мех/, 'hide'], [/кож|куртк|колет/, 'leather'],
  [/кост|череп|зуб|клык|рог/, 'scale_mail'], [/желез|стал|метал/, 'chain_mail']];
CR.CLOTHES = [[/знатн|дворян|бархат|шелк|парч|бальн/, 'noble_attire'], [/охот/, 'hunting_jacket'], [/ряс|облачен/, 'priest_vestments'], [/./, 'traveler_clothes']];
CR.LEATHER = ['padded', 'leather', 'studded', 'hide'];
CR.match = function (list, t) { for (var i = 0; i < list.length; i++) if (list[i][0].test(t)) return list[i][1]; return ''; };
// which kind of thing and which base item: by the chosen type (if any), the name, the description, then the materials
CR.detect = function (name, desc, matTxt, type, base) {
  var n = lc(name), all = lc(name + ' ' + (desc || '')), m = lc(matTxt || ''), t = has(CR.T, type) ? type : '';
  if (!t) t = CR.match(CR.DETECT, n) || (CR.match(CR.WEAPON.slice(0, -1), n) ? 'weapon' : '') || CR.match(CR.DETECT, all) || (CR.match(CR.WEAPON.slice(0, -1), all) ? 'weapon' : '') || 'trinket';
  var b = '';
  if (t === 'weapon') b = (base && I[base] && I[base].kind === 'weapon' && !I[base].bonus && !I[base].rarity) ? base : (CR.match(CR.WEAPON, n) || CR.match(CR.WEAPON, all) || (/кост|клык|зуб|рог/.test(m) ? 'dagger' : 'shortsword'));
  else if (t === 'armor') b = (base && I[base] && I[base].kind === 'armor' && !I[base].bonus && !I[base].rarity) ? base : (CR.match(CR.ARMOR.slice(0, 12), n) || CR.match(CR.ARMOR, all) || CR.match(CR.ARMOR, m) || 'hide');
  else if (t === 'shield') b = /(дерев|дуб|доск|ясен|берез|липов|сосн|ольх)/.test(all + ' ' + m) ? 'wood_shield' : 'shield';
  else if (t === 'clothes') b = CR.match(CR.CLOTHES, all);
  else if (t === 'potion') b = /противояд|антидот/.test(all) ? 'antitoxin' : 'healing_potion';
  else if (t === 'bomb') b = /свят/.test(all) ? 'holy_water' : /(огн|зажиг|горюч|взрыв|пламен)/.test(all) ? 'alch_fire' : /свят/.test(m) ? 'holy_water' : 'alch_fire';
  else if (t === 'ammo') b = /болт/.test(all) ? 'bolts' : 'arrows';
  else b = CR.T[t].base;
  return { type: t, base: I[b] ? b : 'cr_trinket' };
};
CR.group = function (type, base) { var d = I[base] || {}; if (type === 'armor' && CR.LEATHER.indexOf(base) >= 0) return 'leather'; if (type === 'weapon' && (d.props || []).indexOf('ranged') >= 0) return 'tinker'; return (CR.T[type] || CR.T.trinket).g; };
CR.G = {
  smith: { ru: 'кузнечное дело', ab: ['str', 'int'], cls: ['fighter', 'paladin', 'barbarian', 'cleric'], kits: [] },
  leather: { ru: 'кожевенное дело и шитьё', ab: ['dex'], cls: ['ranger', 'druid', 'rogue', 'barbarian', 'monk'], kits: ['hunting_trap'] },
  jewel: { ru: 'ювелирное дело', ab: ['dex', 'int'], cls: ['wizard', 'sorcerer', 'warlock', 'bard', 'rogue'], kits: ['thieves_tools'] },
  alch: { ru: 'алхимия', ab: ['int', 'wis'], cls: ['wizard', 'cleric', 'druid', 'warlock'], kits: ['herbalism_kit', 'healers_kit', 'herbs'] },
  tinker: { ru: 'ремесло рук', ab: ['dex', 'int'], cls: ['rogue', 'bard', 'ranger', 'monk', 'wizard'], kits: ['thieves_tools'] }
};

// ---------------------------------------------------------------- trophies
// parts a person's body gives (one of each group per body). Nothing intimate is on the list.
CR.PPARTS = [['head', 'голова', 'head'], ['skull', 'череп', 'head'], ['skin', 'кожа', 'skin'], ['bones', 'кости', 'bones'], ['teeth', 'зубы', 'teeth'], ['hair', 'волосы', 'hair'], ['heart', 'сердце', 'heart'], ['blood', 'кровь', 'blood'], ['hand', 'рука', 'hand']];
CR.MON = {
  incorporeal: { keys: ['shadow', 'specter', 'wraith'], parts: ['сгусток тени'], fx: { resist: 'некротика' } },
  dragon: { keys: ['ash_dragon'], parts: ['чешуя', 'клык', 'сердце', 'кровь'], fx: { resist: 'огонь' } },
  fiend: { keys: ['pit_fiend', 'ember_imp'], parts: ['рог', 'кровь', 'тлеющее сердце'], fx: { resist: 'огонь' } },
  celestial: { keys: ['deva', 'avatar'], parts: ['перо', 'светлая кровь'], fx: { resist: 'излучение' } },
  salt: { keys: ['salt_husk', 'salt_maiden', 'salt_singer'], parts: ['соляная корка', 'кости'], fx: { saveAdv: 'disease' } },
  water: { keys: ['vodyanoy', 'drowned'], parts: ['чешуя', 'зубы', 'тина'], fx: { resist: 'холод' } },
  giant: { keys: ['ogre', 'troll'], parts: ['кожа', 'кости', 'зубы', 'кровь'], fx: { skillAdv: 'athletics' } },
  rat: { keys: ['rat', 'rat_swarm'], parts: ['шкурки', 'хвосты'], fx: { skillAdv: 'stealth' } },
  hound: { keys: ['wolf', 'dire_wolf', 'mastiff', 'volkolak'], parts: ['шкура', 'клыки', 'когти'], fx: { skillAdv: 'perception' } },
  witch: { keys: ['witch', 'possessed', 'blood_priest', 'cult_adept', 'crow_brother'], parts: ['череп', 'кости', 'волосы', 'кожа', 'зубы'], fx: { saveAdv: 'charm' }, human: true }
};
CR.monKind = function (key) {
  var m = G.R.MONSTERS[key]; if (!m) return null; var k = Object.keys(CR.MON).filter(function (x) { return CR.MON[x].keys.indexOf(key) >= 0; })[0];
  if (k) return CR.MON[k];
  if (m.undead) return { parts: ['череп', 'кости', 'прах'], fx: { resist: 'некротика' } };
  if (m.beast) return { parts: ['шкура', 'клыки', 'когти'], fx: { skillAdv: 'survival' } };
  return { parts: ['череп', 'кости', 'зубы', 'волосы', 'кожа'], fx: { skillAdv: 'intimidation' }, human: true };
};
CR.monScore = function (cr) { cr = +cr || 0; return cr >= 15 ? 4 : cr >= 6 ? 3 : cr >= 3 ? 2 : cr >= 1 ? 1 : 0; };
// which faction a world person belongs to (their head or a weak point of the faction)
CR.npcFaction = function (id) {
  if (!id || !G.FW) return ''; var f = ''; G.FW.IDS.some(function (x) { var F = G.FW.F[x], hd = G.FW.head(x); if ((hd && hd.id === id) || F.weak.some(function (w) { return w.npc === id; })) { f = x; return true; } return false; }); return f;
};
CR.isHead = function (id) { return !!(id && G.FW && G.FW.IDS.some(function (x) { var hd = G.FW.head(x); return hd && hd.id === id; })); };
// a dead person is a child: never a trophy
CR.child = function (st, rec) {
  if (!rec) return true; var w = rec.id && G.W.npcs[rec.id]; if (w && (w.adult === false || (typeof w.age === 'number' && w.age < 18))) return true;
  var a = G.NP && G.NP.ageOf ? G.NP.ageOf(st, { name: rec.name }) : null; if (a && (a.child || (a.n && a.n < 18))) return true;
  return CR.CHILD.test(lc(rec.name + ' ' + (rec.role || '')));
};
CR.ensure = function (st) {
  var x = st.cr; if (!x || typeof x !== 'object' || Array.isArray(x)) x = st.cr = {};
  if (!x.days || typeof x.days !== 'object') x.days = { d: 0, n: 0 };
  if (!x.took || typeof x.took !== 'object' || Array.isArray(x.took)) x.took = {};
  if (x.fresh && (typeof x.fresh !== 'object' || !Array.isArray(x.fresh.list))) x.fresh = null;
  if (x.fresh) { x.fresh.list = x.fresh.list.filter(function (k) { return typeof k === 'string' && has(G.R.MONSTERS, k); }).slice(0, 12); if (!x.fresh.took || typeof x.fresh.took !== 'object') x.fresh.took = {}; }
  if (!Array.isArray(x.recent)) x.recent = []; x.recent = x.recent.filter(function (r) { return r && typeof r.n === 'string'; }).slice(-6);
  x.made = Math.max(0, x.made | 0);
  Object.keys(x.took).forEach(function (k) { if (!Array.isArray(x.took[k])) delete x.took[k]; });
  return x;
};
CR.CORPSE_DAYS = 3;
// bodies of adults who died lately (the hero can still reach them) with the parts not yet taken
CR.corpses = function (st) {
  var d = st.dead || {}, x = CR.ensure(st), out = [];
  Object.keys(d).forEach(function (k) { var r = d[k]; if (!r || typeof r !== 'object' || !r.name) return; if ((st.day || 1) - (r.day || 0) > CR.CORPSE_DAYS || CR.child(st, r)) return;
    var took = x.took['p:' + k] || [], parts = CR.PPARTS.filter(function (p) { return took.indexOf(p[2]) < 0; }); if (parts.length) out.push({ key: k, rec: r, name: r.name, parts: parts }); });
  return out;
};
// beasts and monsters from the last won fight (that day only)
CR.freshList = function (st) {
  var x = CR.ensure(st), f = x.fresh; if (!f || f.day !== (st.day || 1)) return [];
  return f.list.map(function (k) { var mk = CR.monKind(k), took = f.took[k] || []; return { key: k, name: G.R.MONSTERS[k].name, parts: mk.parts.filter(function (p) { return took.indexOf(p) < 0; }), mk: mk }; }).filter(function (e) { return e.parts.length; });
};
var fxList = function (o) { return o ? [o] : []; };
CR.take = function (st, src, key, part, ch) {
  ch = ch || []; var c = st.pc, x = CR.ensure(st), it = null, why = '';
  if (st.combat) return { ok: false, why: 'сначала закончи бой' };
  if (src === 'mon') {
    var e = CR.freshList(st).filter(function (y) { return y.key === key; })[0]; if (!e || e.parts.indexOf(part) < 0) return { ok: false, why: 'этого трофея уже нет' };
    var m = G.R.MONSTERS[key], sc = CR.monScore(m.cr);
    it = { id: 'cr_trophy', name: cap(part) + ' (' + m.name + ')', kind: 'trinket', qty: 1, eq: false, desc: 'Трофей: ' + part + ', снято с врага «' + m.name + '».', tr: { src: 'mon', key: key, part: part, score: sc, fx: fxList(e.mk.fx), human: !!e.mk.human, val: Math.round(3 + (m.cr || 0) * 8) } };
    it.mname = it.name; (x.fresh.took[key] = x.fresh.took[key] || []).push(part);
    if (e.mk.human) { if (G.DK && G.DK.corrupt) G.DK.corrupt(st, 1, 'трофей с человеческого тела', ch); }
  } else if (src === 'npc') {
    var cp = CR.corpses(st).filter(function (y) { return y.key === key; })[0], pp = cp && cp.parts.filter(function (p) { return p[0] === part || p[1] === part; })[0];
    if (CR.bad(part)) return { ok: false, why: CR.bad(part) }; if (!cp || !pp) return { ok: false, why: 'с этого тела такого уже не взять' };
    var r = cp.rec, world = !!(r.id && G.W.npcs[r.id]), head = CR.isHead(r.id), f = CR.npcFaction(r.id);
    it = { id: 'cr_trophy', name: cap(pp[1]) + ' (' + r.name + ')', kind: 'trinket', qty: 1, eq: false, desc: 'Трофей: ' + pp[1] + ' — ' + r.name + '. Человеческие останки.', tr: { src: 'npc', key: key, id: r.id || '', part: pp[0], score: head ? 3 : world ? 2 : 1, fx: [{ skillAdv: 'intimidation' }, { saveAdv: 'fear' }], human: true, npc: r.name, val: head ? 60 : world ? 25 : 8 } };
    it.mname = it.name; (x.took['p:' + key] = x.took['p:' + key] || []).push(pp[2]);
    if (G.DK && G.DK.corrupt) G.DK.corrupt(st, 2, 'осквернение тела', ch);
    if (f && G.FW && !G.FW.gone(st, f)) { ch.push.apply(ch, G.P.apply(st, { apply: [{ k: 'rep', f: f, d: -1 }], rejected: [] }) || []); ch.push('«' + G.FW.name(f) + '» не простят того, что стало с телом: ' + r.name); }
    if (Array.isArray(st.journal)) st.journal.push({ t: 'npc', s: '⚒ С тела: ' + r.name + ' — взято: ' + pp[1] + '.' });
  } else return { ok: false, why: 'нет такого трофея' };
  c.inv.push(it); ch.unshift('⚒ трофей: ' + it.name);
  return { ok: true, it: it, chips: ch };
};

// ---------------------------------------------------------------- materials
CR.PRECIOUS = /(золот|серебр|самоцвет|рубин|изумруд|сапфир|алмаз|жемчуг|янтар|мифрил|адамант|метеорит|лунн\S* стал)/;
CR.HOLY = ['holy_water', 'holy_symbol', 'prayer_book', 'priest_pack', 'incense', 'priest_vestments'];
CR.DARK = ['cult_mask', 'black_candle', 'grimoire_dark', 'unholy_knife', 'bone_charm'];
// a custom item that names a dead person («Голова Греты Вдовьей», handed out by the master)
CR.deadIn = function (st, txt) {
  var t = lc(txt), d = st.dead || {}, hit = null, TITLES = /^(капитан|сестра|брат|отец|мать|матушка|барон|баронесса|канцлер|архидьякон|атаман|атаманша|старуха|старик|лекарь|доктор|мастер|госпожа|господин|король|королева|княжна|князь|граф|графиня|мельник|кузнец|трактирщик|трактирщица|маркитантка|вдова)$/;
  Object.keys(d).some(function (k) { var r = d[k]; if (!r || !r.name) return false; var toks = lc(r.name).replace(/[^а-яa-z\s-]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 4 && !TITLES.test(w); });
    if (toks.some(function (w) { return t.indexOf(w.slice(0, Math.max(4, w.length - 2))) >= 0; })) { hit = r; return true; } return false; });
  return hit;
};
CR.mat = function (st, it) {
  var d = I[it.id], nm = G.N.itemName(it), t = lc(nm + ' ' + (it.desc || '')), o = { it: it, name: nm, score: 0, fx: [], human: false, val: 0, silver: false, dark: false, npc: '', trophy: !!it.tr };
  if (it.tr) { o.score = it.tr.score | 0; o.fx = (it.tr.fx || []).slice(); o.human = !!it.tr.human; o.val = it.tr.val | 0; o.npc = it.tr.npc || ''; }
  else {
    o.val = G.IS.value(it) || (d ? 0 : 5);
    if (d) { var rn = (G.R.RARITY[G.IS.rarity(it)] || G.R.RARITY.common).n; o.score += Math.min(4, rn + ((it.bonus | 0) > rn ? 1 : 0));
      (d.resist || []).forEach(function (r) { o.fx.push({ resist: r }); }); (d.saveAdv || []).forEach(function (r) { o.fx.push({ saveAdv: r }); }); (d.skillAdv || []).forEach(function (r) { o.fx.push({ skillAdv: r }); });
      if ((d.props || []).indexOf('silver') >= 0) o.silver = true; }
    if (it.cr && it.cr.fx) { (it.cr.fx.resist || []).forEach(function (r) { o.fx.push({ resist: r }); }); (it.cr.fx.saveAdv || []).forEach(function (r) { o.fx.push({ saveAdv: r }); }); (it.cr.fx.skillAdv || []).forEach(function (r) { o.fx.push({ skillAdv: r }); }); if (it.cr.fx.silver) o.silver = true; o.human = o.human || !!it.cr.human; }
    if (!d || d.kind === 'trinket') { var r = CR.deadIn(st, t); if (r && CR.REMAINS.test(t) && !CR.child(st, r)) { o.human = true; o.npc = r.name; o.score = Math.max(o.score, CR.isHead(r.id) ? 3 : r.id && G.W.npcs[r.id] ? 2 : 1); o.fx.push({ skillAdv: 'intimidation' }); o.val = Math.max(o.val, 10); } }
  }
  if (CR.PRECIOUS.test(t)) o.score += 1; if (/серебр/.test(t)) o.silver = true;
  if (CR.HOLY.indexOf(it.id) >= 0 || /(свят|освящ|молитв|реликви)/.test(t)) o.fx.push({ saveAdv: 'fear' });
  if (CR.DARK.indexOf(it.id) >= 0 || /(проклят|скверн|кровав\S* обряд)/.test(t)) { o.dark = true; o.fx.push({ resist: 'психическая' }); }
  o.score = Math.min(4, o.score);
  return o;
};
// word stems for matching materials: 4 letters of longer words, 3 of four-letter ones («кожа/кожи», «Агата/Агаты», «череп/черепа»)
CR.STOP = ['для', 'над', 'под', 'это', 'тот', 'его', 'еще', 'ещё', 'или', 'как', 'все', 'всё', 'при', 'про'];
CR.stems = function (s) { var out = []; lc(s).replace(/[^а-яa-z0-9]+/g, ' ').split(' ').forEach(function (w) { if (w.length < 3 || CR.STOP.indexOf(w) >= 0) return; var x = w.length >= 5 ? w.slice(0, 4) : w.length === 4 ? w.slice(0, 3) : w; if (out.indexOf(x) < 0) out.push(x); }); return out; };
// the hero's items chosen as materials: by inventory index (UI) or by words (the master's [CRAFT from=".."])
CR.byWords = function (st, words, used) {
  var c = st.pc, w = lc(words).replace(/[«»"']/g, ' ').replace(/\s+/g, ' ').trim(); if (!w) return null; var stems = CR.stems(w), best = null, bs = 0;
  c.inv.forEach(function (it) { if (used.indexOf(it) >= 0) return; var n = lc(G.N.itemName(it) + ' ' + (it.name || '') + ' ' + (it.desc || '')), s = G.QI.overlap(stems, CR.stems(n)); if (n.indexOf(w) >= 0) s += 3; if (s > bs) { bs = s; best = it; } });
  return bs >= Math.min(2, stems.length) && bs >= 1 ? best : null;
};
CR.findTrophy = function (st, words) {
  var w = lc(words), out = null;
  CR.corpses(st).some(function (cp) { var r = CR.deadIn({ dead: { x: cp.rec } }, w); if (!r) return false; var p = cp.parts.filter(function (pp) { return w.indexOf(pp[1].slice(0, 4)) >= 0 || (pp[0] === 'head' && /голов/.test(w)) || (pp[0] === 'skull' && /череп/.test(w)); })[0]; if (p) { out = { src: 'npc', key: cp.key, part: p[0] }; return true; } return false; });
  if (!out) CR.freshList(st).some(function (e) { var mn = lc(e.name).split(/\s+/).filter(function (x) { return x.length >= 4; }); if (!mn.some(function (x) { return w.indexOf(x.slice(0, 4)) >= 0; })) return false; var p = e.parts.filter(function (pp) { return w.indexOf(lc(pp).slice(0, 4)) >= 0; })[0]; if (p) { out = { src: 'mon', key: e.key, part: p }; return true; } return false; });
  return out;
};

// ---------------------------------------------------------------- the plan, the roll, the price
CR.QUAL = { ruin: { ru: 'испорчено', min: -99 }, crude: { ru: 'грубая работа', min: 5 }, good: { ru: 'добротная работа', min: 10 }, fine: { ru: 'тонкая работа', min: 15 }, master: { ru: 'шедевр мастера', min: 20 }, legend: { ru: 'легендарная работа', min: 25 } };
CR.PER_DAY = 3;
CR.FX_RU = function (f) { if (f.resist) return 'сопротивление: ' + f.resist; if (f.saveAdv) return 'преимущество на спасброски от ' + ((G.N.ADV_RU || {})[f.saveAdv] || f.saveAdv); if (f.skillAdv) return 'преимущество: ' + ((G.R.SKILLS[f.skillAdv] || [f.skillAdv])[0]); if (f.silver) return 'серебро: ранит тех, кого берёт только серебро'; return ''; };
CR.plan = function (st, spec) {
  var c = st.pc, mats = (spec.mats || []).map(function (it) { return CR.mat(st, it); }), matTxt = mats.map(function (m) { return m.name; }).join(', ');
  var dt = CR.detect(spec.name, spec.desc, matTxt, spec.type, spec.base), g = CR.group(dt.type, dt.base), G0 = CR.G[g];
  var ab = G0.ab.slice().sort(function (a, b) { return G.E.abilMod(c, b) - G.E.abilMod(c, a); })[0], am = G.E.abilMod(c, ab), prof = G0.cls.indexOf(c.cls) >= 0 ? G.E.profB(c) : 0;
  var kit = G0.kits.some(function (k) { return c.inv.some(function (it) { return it.id === k; }); }) ? 2 : 0, ms = Math.min(6, mats.reduce(function (a, m) { return a + m.score; }, 0));
  // properties the materials give (two at most; weapons take only silver)
  var fx = [], seen = {}; mats.forEach(function (m) { m.fx.forEach(function (f) { var k = JSON.stringify(f); if (!seen[k]) { seen[k] = 1; fx.push(f); } }); });
  if (mats.some(function (m) { return m.silver; })) fx.unshift({ silver: true });
  if (dt.type === 'weapon') fx = fx.filter(function (f) { return f.silver; }).slice(0, 1);
  else if (['armor', 'shield', 'helm', 'cloak', 'ring', 'amulet', 'clothes'].indexOf(dt.type) >= 0) fx = fx.filter(function (f) { return !f.silver; }).slice(0, 2);
  else fx = [];
  var mb = CR.BONUS_TYPES.indexOf(dt.type) >= 0 ? Math.min(G.IS.maxBonus(c.lvl), ms >= 5 ? 3 : ms >= 3 ? 2 : ms >= 1 ? 1 : 0) : (dt.type === 'potion' ? (ms >= 1 ? 1 : 0) : 0);
  return { type: dt.type, base: dt.base, group: g, groupRu: G0.ru, ab: ab, am: am, prof: prof, kit: kit, ms: ms, mod: am + prof + kit + Math.min(3, ms), maxBonus: mb, fx: fx, mats: mats, human: mats.some(function (m) { return m.human; }), dark: mats.some(function (m) { return m.dark; }) };
};
CR.d20 = function () { return 1 + Math.floor(G.rng() * 20); };
CR.quality = function (d, total) { if (total < 5) return 'ruin'; if (d === 1) return 'crude'; return total >= 25 ? 'legend' : total >= 20 ? 'master' : total >= 15 ? 'fine' : total >= 10 ? 'good' : 'crude'; };
CR.RAR = ['common', 'uncommon', 'rare', 'very_rare', 'legendary'];
CR.FLOOR = { common: 0, uncommon: 60, rare: 300, very_rare: 1500, legendary: 5000 }; // a thing of that rarity is never worth less
CR.price = function (p, base, bonus, fx, q, rar, qty) {
  var d = I[base] || {}, mv = p.mats.reduce(function (a, m) { return a + (m.val || 0); }, 0), qm = { crude: 0.5, good: 1, fine: 1.2, master: 1.5, legend: 2 }[q] || 1;
  // the work (base, materials, properties) scales with quality; the magic bonus has its own price; a legendary thing is worth half again
  var v = ((d.cost || 2) * (qty || 1) + mv * 0.6 + fx.length * 120 * (1 + bonus)) * qm + (G.R.BONUS_VALUE[bonus] || 0);
  if (rar === 'legendary') v *= 1.5;
  return Math.max(1, Math.round(v), CR.FLOOR[rar] || 0);
};
CR.day = function (st) { var x = CR.ensure(st); if (x.days.d !== (st.day || 1)) x.days = { d: st.day || 1, n: 0 }; return x.days; };
CR.check = function (st, spec) {
  var c = st && st.pc; if (!c) return 'нет героя'; if (st.ended) return 'история окончена'; if (st.combat) return 'в бою не до ремесла'; if (st.scene) return 'сейчас не до ремесла';
  var name = clean(spec.name, 48); if (name.length < 2) return 'назови вещь'; if (!(spec.mats || []).length) return 'выбери хотя бы один материал';
  var b = CR.bad(name + ' ' + clean(spec.desc, 220)); if (b) return b;
  for (var i = 0; i < spec.mats.length; i++) { var m = spec.mats[i]; if (c.inv.indexOf(m) < 0) return 'материала уже нет'; if (m.quest) return '«' + G.N.itemName(m) + '» ждёт заказчик — не на материал'; b = CR.bad(G.N.itemName(m) + ' ' + (m.desc || '')); if (b) return b; }
  if (CR.day(st).n >= CR.PER_DAY) return 'сегодня уже ' + CR.PER_DAY + ' работы — руки не держат инструмент, отдохни до завтра';
  return '';
};
CR.make = function (st, spec) {
  var why = CR.check(st, spec); if (why) return { ok: false, why: why };
  var c = st.pc, x = CR.ensure(st), name = clean(spec.name, 48), desc = clean(spec.desc, 220), p = CR.plan(st, Object.assign({}, spec, { name: name, desc: desc })), ch = [];
  var d = Math.max(1, Math.min(20, CR.d20() | 0)), total = d + p.mod, q = CR.quality(d, total);
  CR.day(st).n++;
  // the materials go into the work whatever comes of it
  var used = p.mats.map(function (m) { return m.name; });
  var wasEq = false; p.mats.forEach(function (m) { var it = m.it, i = c.inv.indexOf(it); if (i < 0) return; if (it.eq) { wasEq = true; G.IS.unequip(c, it); } if ((it.qty || 1) > 1) it.qty--; else c.inv.splice(i, 1); });
  if (wasEq) G.E.autoEquip(c, true);
  var roll = { d: d, mod: p.mod, total: total, parts: { ab: p.ab, am: p.am, prof: p.prof, kit: p.kit, ms: p.ms } };
  if (q === 'ruin') {
    ch.push('⚒ работа испорчена: «' + name + '» не вышло (бросок ' + d + ' + ' + p.mod + ' = ' + total + '), материалы пропали');
    st.log.push({ t: 'sys', s: '⚒ Не вышло: «' + name + '» — материалы испорчены (бросок ' + d + ' + ' + p.mod + ' = ' + total + ').' });
    return { ok: true, ruined: true, q: q, roll: roll, chips: ch, plan: p };
  }
  var bonus = q === 'crude' || q === 'good' ? 0 : Math.min(p.maxBonus, { fine: 1, master: 2, legend: 3 }[q]);
  var fx = q === 'crude' ? [] : p.fx.slice(), base = p.base, qty = 1;
  if (p.type === 'potion' && base === 'healing_potion' && (bonus >= 1 || q === 'master' || q === 'legend')) base = 'greater_healing';
  if (p.type === 'potion') bonus = 0;
  if (p.type === 'bomb') qty = q === 'crude' ? 1 : q === 'good' ? 2 : 3;
  if (p.type === 'ammo') qty = q === 'crude' ? 5 : q === 'good' ? 10 : 20;
  if (CR.BONUS_TYPES.indexOf(p.type) < 0) bonus = 0;
  var rn = bonus + (fx.length >= 2 || (fx.length && !bonus) ? 1 : 0);
  if (p.type === 'trinket') rn = { crude: 0, good: 0, fine: 0, master: 1, legend: 2 }[q] + (p.ms >= 3 ? 1 : 0);
  if (p.type === 'potion') rn = base === 'greater_healing' ? 1 : 0;
  if (q === 'crude') rn = 0; if (d === 20 && q !== 'crude') rn++; rn = G.clamp(rn, 0, 4);
  var rar = CR.RAR[rn], val = CR.price(p, base, bonus, fx, q, rar, qty), def = I[base];
  var f = { resist: [], saveAdv: [], skillAdv: [], save: 0, silver: false };
  fx.forEach(function (o) { if (o.resist && f.resist.indexOf(o.resist) < 0) f.resist.push(o.resist); if (o.saveAdv && f.saveAdv.indexOf(o.saveAdv) < 0) f.saveAdv.push(o.saveAdv); if (o.skillAdv && f.skillAdv.indexOf(o.skillAdv) < 0) f.skillAdv.push(o.skillAdv); if (o.silver) f.silver = true; });
  if (p.type === 'cloak' || p.type === 'ring' || p.type === 'amulet') f.save = bonus;
  var it = { id: base, name: def.name, kind: def.kind, qty: qty, eq: false, mname: name + (bonus ? ' +' + bonus : ''), desc: desc || (cap(CR.T[p.type].ru) + ' работы героя из: ' + used.join(', ') + '.'), rarity: rar,
    cr: { val: Math.max(1, Math.round(val / qty)), fx: f, q: q, type: p.type, mats: used.slice(0, 6), day: st.day || 1, human: p.human, roll: d + '+' + p.mod + '=' + total } };
  if (bonus) it.bonus = bonus;
  c.inv.push(it); x.made++; x.recent.push({ n: name, turn: st.turn || 0 }); x.recent = x.recent.slice(-6);
  var rr = (G.R.RARITY[rar] || G.R.RARITY.common).ru;
  ch.push('⚒ создано: «' + it.mname + '»' + (qty > 1 ? ' ×' + qty : '') + ' — ' + CR.QUAL[q].ru + ', ' + rr + ', цена ' + it.cr.val * qty + ' зол.');
  ch.push('бросок ' + d + (d === 20 ? ' (natural 20!)' : d === 1 ? ' (единица)' : '') + ' + ' + p.mod + ' = ' + total);
  fx.forEach(function (o) { ch.push('свойство: ' + CR.FX_RU(o)); });
  if (p.mats.some(function (m) { return m.human && !m.trophy; }) && G.DK && G.DK.corrupt) G.DK.corrupt(st, 2, 'ремесло из человеческих останков', ch);
  if (p.dark && G.DK && G.DK.corrupt) G.DK.corrupt(st, 1, 'тёмные материалы', ch);
  st.log.push({ t: 'sys', s: '⚒ Создано: «' + it.mname + '»' + (qty > 1 ? ' ×' + qty : '') + ' — ' + CR.T[p.type].ru + ', ' + CR.QUAL[q].ru + ', ' + rr + ', цена ' + it.cr.val * qty + ' зол. (бросок ' + d + ' + ' + p.mod + ' = ' + total + ').' });
  if (Array.isArray(st.journal)) st.journal.push({ t: 'item', s: '⚒ Сделано своими руками: «' + it.mname + '» (' + rr + ') из: ' + used.join(', ') + '.' });
  if (Array.isArray(st.history) && !spec.fromTag) st.history.push({ role: 'user', content: '[ДВИЖОК] Герой сделал в мастерской «' + it.mname + '» (' + CR.T[p.type].ru + ', ' + CR.QUAL[q].ru + ', ' + rr + ') из: ' + used.join(', ') + '. Вещь уже у героя — не выдавай её снова через ITEM.' + (p.human ? ' Вещь из человеческих останков: люди шарахаются, стража и святоши смотрят косо.' : '') });
  return { ok: true, it: it, q: q, roll: roll, chips: ch, plan: p, rarity: rar, val: it.cr.val * qty };
};
// a preview for the workshop: what it will be, the bonus to the roll, chances by quality
CR.preview = function (st, spec) {
  var p = CR.plan(st, spec), need = { good: 10, fine: 15, master: 20, legend: 25 }, ch = {};
  Object.keys(need).forEach(function (k) { var t = need[k] - p.mod; ch[k] = Math.round(100 * G.clamp((21 - Math.max(2, t)) / 20, 0, 1)); });
  var fxv = p.fx; return { plan: p, chance: ch, why: CR.check(st, spec), baseName: (I[p.base] || {}).name || '', fx: fxv.map(CR.FX_RU) };
};

// ---------------------------------------------------------------- items: effects, value, info
var active = function (c) { return G.IS.active(c).filter(function (it) { return it.cr && it.cr.fx; }); };
var _sum = G.IS.sum; G.IS.sum = function (c, key) { var s = _sum.apply(this, arguments); if (key === 'acBonus' || key === 'saveBonus') active(c).forEach(function (it) { if (key === 'acBonus' && it.slot === 'head') s += (it.bonus | 0); if (key === 'saveBonus') s += (it.cr.fx.save | 0); }); return s; };
var _res = G.IS.resists; G.IS.resists = function (c) { var r = _res.apply(this, arguments); active(c).forEach(function (it) { (it.cr.fx.resist || []).forEach(function (x) { if (r.indexOf(x) < 0) r.push(x); }); }); return r; };
var _sa = G.IS.saveAdv; G.IS.saveAdv = function (c, vs) { return _sa.apply(this, arguments) || (!!vs && active(c).some(function (it) { return (it.cr.fx.saveAdv || []).indexOf(vs) >= 0; })); };
var _ka = G.IS.skillAdv; G.IS.skillAdv = function (c, sk) { return _ka.apply(this, arguments) || active(c).some(function (it) { return (it.cr.fx.skillAdv || []).indexOf(sk) >= 0; }); };
var _val = G.IS.value; G.IS.value = function (it) { if (it && it.cr && typeof it.cr.val === 'number') return it.cr.val; if (it && it.tr && typeof it.tr.val === 'number') return it.tr.val; return _val.apply(this, arguments); };
var _ws = G.E.weaponStats; G.E.weaponStats = function (c, it) { var r = _ws.apply(this, arguments); if (it && it.cr && it.cr.fx && it.cr.fx.silver) r.silver = true; return r; };
var _info = G.N.itemInfo; G.N.itemInfo = function (it) {
  var inf = _info.apply(this, arguments); if (!it || (!it.cr && !it.tr && !(I[it.id] || {}).craft)) return inf;
  var L = (inf.lines || []).filter(function (l) { return !/^Слот: undefined/.test(l); });
  if (it.slot === 'head' || (I[it.id] || {}).slot === 'head') L.push('Слот: голова');
  if (it.cr) { var f = it.cr.fx || {};
    L.unshift('Сделано героем: ' + (CR.QUAL[it.cr.q] || CR.QUAL.good).ru + (it.cr.roll ? ' (бросок ' + it.cr.roll + ')' : ''));
    if ((I[it.id] || {}).slot === 'head' && it.bonus) L.push('Защита: +' + it.bonus + ' к КД');
    if (f.save) L.push('+' + f.save + ' ко всем спасброскам');
    (f.resist || []).forEach(function (x) { L.push('Сопротивление: ' + x); }); (f.saveAdv || []).forEach(function (x) { L.push('Преимущество на спасброски от ' + ((G.N.ADV_RU || {})[x] || x)); });
    (f.skillAdv || []).forEach(function (x) { L.push('Преимущество на проверки: ' + ((G.R.SKILLS[x] || [x])[0])); }); if (f.silver) L.push('Серебро: ранит тех, кого берёт только серебро');
    if ((it.cr.mats || []).length) L.push('Материалы: ' + it.cr.mats.join(', '));
    if (it.cr.human) L.push('Из человеческих останков: обычные торговцы берут за полцены');
    inf.what = it.desc || inf.what; }
  if (it.tr) { L = ['Трофей — материал для мастерской']; if (it.tr.human) L.push('Человеческие останки: купит только скупщик'); (it.tr.fx || []).forEach(function (o) { L.push('Даст вещи: ' + CR.FX_RU(o)); }); inf.what = it.desc || inf.what; }
  inf.lines = L; inf.price = G.IS.value(it); return inf;
};
var _sl = G.N.statLine; if (_sl) G.N.statLine = function (it) {
  var s = _sl.apply(this, arguments); if (!it) return s;
  if (it.tr) return 'трофей' + (it.tr.human ? ' · останки' : '') + ' · ' + it.tr.val + ' зол.';
  if (it.cr) { var f = it.cr.fx || {}, add = []; if ((I[it.id] || {}).slot === 'head' && it.bonus) add.push('КД +' + it.bonus); if (f.save) add.push('спасброски +' + f.save); (f.resist || []).forEach(function (x) { add.push('сопр. ' + x); }); (f.skillAdv || []).forEach(function (x) { add.push('преим. ' + ((G.R.SKILLS[x] || [x])[0])); }); (f.saveAdv || []).forEach(function (x) { add.push('преим. от ' + ((G.N.ADV_RU || {})[x] || x)); }); if (f.silver) add.push('серебро');
    add.push('цена ' + it.cr.val + ' зол.'); return (s && s !== 'сюжетная вещь' ? s + ' · ' : '') + add.join(' · '); }
  return s;
};
// selling: human remains only to a fence; things made of them fetch half from ordinary merchants; a crafted base never lands in stock
if (G.TR) {
  var _can = G.TR.canSell; G.TR.canSell = function (st, id, it) { var w = _can.apply(this, arguments); if (w) return w; var d = G.TR.def(st, id); if (it && it.tr && it.tr.human && !(d && d.fence)) return 'человеческие останки купит только скупщик'; return w; };
  var _sp = G.TR.sellPrice; G.TR.sellPrice = function (st, id, it) { var p = _sp.apply(this, arguments), d = G.TR.def(st, id); if (p && it && it.cr && it.cr.human && !(d && d.fence)) p = Math.max(1, Math.floor(p / 2)); return p; };
  var _sell = G.TR.sell; G.TR.sell = function (st, id, idx) { var it = st && st.pc && st.pc.inv[idx], mine = !!(it && (it.cr || it.tr)); var r = _sell.apply(this, arguments); if (r && r.ok && mine) { var s = G.TR.shop(st, id); if (s && Array.isArray(s.stock)) s.stock = s.stock.filter(function (x) { return !(I[x.id] || {}).craft; }); } return r; };
}

// ---------------------------------------------------------------- fights leave trophies
if (G.C && G.C.finish) { var _cf = G.C.finish; G.C.finish = function (st) {
  var cb = st && st.combat, won = cb && (cb.result === 'victory' || cb.result === 'routed'), keys = [];
  if (cb) cb.enemies.forEach(function (e) { if (e.dead && keys.indexOf(e.key) < 0 && has(G.R.MONSTERS, e.key)) keys.push(e.key); });
  var res = _cf.apply(this, arguments);
  try { if (won && keys.length) { var x = CR.ensure(st); x.fresh = { day: st.day || 1, turn: st.turn || 0, list: keys.slice(0, 12), took: {} }; var add = ' Трофеи с поверженных можно снять в «⚒ Ремесле» (сегодня).'; if (res && typeof res === 'object' && typeof res.summary === 'string') res.summary += add; if (st.lastCombat && typeof st.lastCombat.summary === 'string' && st.lastCombat !== res) st.lastCombat.summary += add; } } catch (e) { if (G.DEBUG) throw e; }
  return res;
}; }

// ---------------------------------------------------------------- the master: [CRAFT], limits in [ITEM], no double grants
G.P.TAGS.CRAFT = 'CRAFT'; G.P.TAGS['КРАФТ'] = 'CRAFT'; G.P.TAGS['РЕМЕСЛО'] = 'CRAFT'; G.P.TAGS['СМАСТЕРИТЬ'] = 'CRAFT'; G.P._tn = null;
CR.typeKey = function (s) { s = lc(s).trim(); if (!s) return ''; if (has(CR.T, s)) return s; var k = ''; CR.ORDER.some(function (t) { if (lc(CR.T[t].ru).indexOf(s.slice(0, 4)) === 0 || s.indexOf(lc(CR.T[t].ru).slice(0, 4)) === 0) { k = t; return true; } return false; }); return k || CR.match(CR.DETECT, s) || ''; };
CR.validate = function (st, tags, out) {
  var one = false;
  tags.forEach(function (t) {
    if (t.tag !== 'CRAFT') return; var a = t.args || { _pos: [] }, pos = (a._pos || []).filter(function (x) { return !/=/.test(x); });
    if (one) { out.rejected.push('CRAFT: одна работа за ход'); return; }
    var name = clean(a.name || a.название || a.item || a.вещь || pos[0] || '', 48).replace(/^["«'„“]+|["»'“”]+$/g, '').trim(), from = String(a.from || a.из || a.mats || a.материалы || a.материал || pos.slice(1).join(' ') || '');
    if (name.length < 2) { out.rejected.push('CRAFT: не названа вещь'); return; }
    if (!from.trim()) { out.rejected.push('CRAFT: не указано, из чего (from="…")'); return; }
    var bad = CR.bad(name + ' ' + (a.desc || a.описание || '') + ' ' + from); if (bad) { out.rejected.push('CRAFT: ' + bad); return; }
    one = true; out.apply.push({ k: 'craft', name: name, type: CR.typeKey(a.type || a.тип || a.kind || ''), from: from.slice(0, 200), desc: clean(a.desc || a.описание || '', 220) });
  });
  // limits and doubles in [ITEM]
  out.apply = out.apply.filter(function (e) {
    if (!e || e.k !== 'item+') return true; var nm = (e.custom ? e.custom.name + ' ' + (e.custom.desc || '') : '') + (e.magic ? ' ' + (e.magic.name || '') + ' ' + (e.magic.desc || '') : '');
    var b = CR.bad(nm); if (b) { out.rejected.push('ITEM: ' + b); return false; }
    var x = st.cr, rn = (e.custom && e.custom.name) || (e.magic && e.magic.name) || ''; if (rn && x && Array.isArray(x.recent)) { var s = G.QI.stems(rn), hit = x.recent.filter(function (r) { return (st.turn || 0) - r.turn <= 2 && (lc(r.n) === lc(rn).replace(/\s*\+\d+$/, '') || G.QI.overlap(s, G.QI.stems(r.n)) >= 2); })[0]; if (hit) { out.rejected.push('ITEM: «' + hit.n + '» уже сделан в мастерской'); return false; } }
    return true; });
};
CR.applyOne = function (st, e, ch, rej) {
  var used = [], miss = [];
  String(e.from).split(/\s*[;,]\s*|\s+и\s+|\s*\+\s*/).map(function (w) { return w.trim(); }).filter(function (w) { return w.length >= 3; }).slice(0, 6).forEach(function (w) {
    var it = CR.byWords(st, w, used); if (!it) { var tp = CR.findTrophy(st, w); if (tp) { var r = CR.take(st, tp.src, tp.key, tp.part, ch); if (r.ok) it = r.it; } }
    if (it) used.push(it); else miss.push(w); });
  if (!used.length) { rej.push('CRAFT: у героя нет ничего из «' + e.from + '» — не сделано'); return; }
  if (miss.length) rej.push('CRAFT: не нашлось «' + miss.join('», «') + '» — сделано из того, что есть');
  var r2 = CR.make(st, { name: e.name, desc: e.desc, type: e.type, mats: used, fromTag: true }); if (!r2.ok) { rej.push('CRAFT: ' + r2.why); return; }
  r2.chips.forEach(function (s) { ch.push(s); });
};
var _val2 = G.P.validate; G.P.validate = function (st, tags) { var out = _val2.apply(this, arguments); try { if (st && st.pc && out) CR.validate(st, tags || [], out); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _apply = G.P.apply; G.P.apply = function (st, v) {
  var ch = _apply.apply(this, arguments);
  try { var rej = (v && v.rejected) || []; ((v && v.apply) || []).forEach(function (e) { if (e && e.k === 'craft') CR.applyOne(st, e, ch, rej); }); } catch (x) { if (G.DEBUG) throw x; }
  return ch;
};
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { if (r.cr) CR.ensure(r); (r.pc.inv || []).forEach(function (it) { if (it && it.cr && (typeof it.cr !== 'object' || typeof it.cr.val !== 'number')) delete it.cr; if (it && it.tr && (typeof it.tr !== 'object' || typeof it.tr.val !== 'number')) delete it.tr; if (it && it.cr && it.cr.fx) { var f = it.cr.fx; ['resist', 'saveAdv', 'skillAdv'].forEach(function (k) { if (!Array.isArray(f[k])) f[k] = []; }); f.save = G.clamp(f.save | 0, 0, 3); } if (it && it.rarity && !G.R.RARITY[it.rarity]) delete it.rarity; }); } } catch (e) { if (G.DEBUG) throw e; } return r; };

// what the master is told
CR.DOC = 'РЕМЕСЛО: герой может сделать любую вещь из того, что несёт (мастерская движка: качество, бонус, свойства, редкость и цену считает движок). Если игрок в сцене мастерит вещь — [CRAFT name="Название" type=<weapon|armor|shield|helm|cloak|ring|amulet|clothes|potion|bomb|ammo|trinket> from="материал; материал" desc="как выглядит"]; материалы — из его инвентаря или трофеев (с тел павших взрослых и убитых зверей). Не выдавай сделанное через ITEM. Трофеи с павших (череп, кожа, кости, зубы) — мрачно и без смакования. НИКОГДА: половые органы, грудь и другие интимные части тел — ни в трофеях, ни в вещах, ни в описаниях; останки детей — никогда.';
CR.LITE = 'РЕМЕСЛО: игрок мастерит вещь — [CRAFT name=".." type=<weapon|armor|helm|ring|amulet|potion|trinket> from="материал; материал"]; качество и цену считает движок. Никаких интимных частей тел и останков детей.';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + CR.DOC;
var _lite = G.PR.buildLite; G.PR.buildLite = function (st) { var msgs = _lite.apply(this, arguments); try { if (msgs.length) { msgs[0] = { role: 'system', content: msgs[0].content + '\n' + CR.LITE }; msgs = G.PR.merge(G.PR.fit(msgs, 15200)); } } catch (e) { if (G.DEBUG) throw e; } return msgs; };
})();
