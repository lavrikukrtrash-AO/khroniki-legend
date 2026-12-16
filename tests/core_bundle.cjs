// a0_core: namespace, rng, dice, guarded storage, helpers
'use strict';
var G = (typeof G !== 'undefined') ? G : {};
G.VERSION = '0.6.1.1';
G.clone = function (o) { try { if (typeof structuredClone === 'function') return structuredClone(o); } catch (e) {} return JSON.parse(JSON.stringify(o)); };
G.clamp = function (v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, v)); };
G.pick = function (rng, arr) { return arr[Math.floor(rng() * arr.length)]; };
// mulberry32 seeded rng
G.makeRng = function (seed) { var a = (seed >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
G.rng = G.makeRng(Date.now() & 0xffffffff);
G.setSeed = function (s) { G.rng = G.makeRng(s); };
G.d = function (n) { return 1 + Math.floor(G.rng() * n); };
// dice expression "2d6+3", "1d8", "4"
G.parseDice = function (expr) {
  var s = String(expr || '').toLowerCase().replace(/к/g, 'd').replace(/\s+/g, '');
  var m = s.match(/^(\d{0,2})d(\d{1,3})([+-]\d{1,3})?$/);
  if (m) return { n: G.clamp(parseInt(m[1] || '1', 10), 1, 20), sides: G.clamp(parseInt(m[2], 10), 2, 100), mod: m[3] ? parseInt(m[3], 10) : 0 };
  var k = s.match(/^([+-]?\d{1,3})$/); if (k) return { n: 0, sides: 0, mod: parseInt(k[1], 10) };
  return null;
};
G.roll = function (expr, crit) {
  var p = typeof expr === 'string' ? G.parseDice(expr) : expr; if (!p) return { total: 0, rolls: [], expr: String(expr) };
  var rolls = []; var n = p.n * (crit ? 2 : 1);
  for (var i = 0; i < n; i++) rolls.push(G.d(p.sides));
  var t = rolls.reduce(function (a, b) { return a + b; }, 0) + p.mod;
  return { total: Math.max(0, t), rolls: rolls, mod: p.mod, expr: (p.n ? (n + 'd' + p.sides) : '') + (p.mod ? (p.mod > 0 ? '+' : '') + p.mod : '') };
};
G.diceMax = function (expr) { var p = G.parseDice(expr); return p ? p.n * p.sides + p.mod : 0; };
G.mod = function (score) { return Math.floor((score - 10) / 2); };
G.sgn = function (n) { return n >= 0 ? '+' + n : String(n); };
G.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
G.uid = function () { return Math.random().toString(36).slice(2, 10); };
// guarded storage (WebView may refuse localStorage)
G.mem = {};
G.store = {
  get: function (k) { try { if (typeof localStorage !== 'undefined') { var v = localStorage.getItem(k); if (v !== null) return v; } } catch (e) {} return G.mem[k] === undefined ? null : G.mem[k]; },
  set: function (k, v) { G.mem[k] = v; try { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del: function (k) { delete G.mem[k]; try { if (typeof localStorage !== 'undefined') localStorage.removeItem(k); } catch (e) {} }
};
G.getJSON = function (k, def) { try { var v = G.store.get(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
G.setJSON = function (k, v) { return G.store.set(k, JSON.stringify(v)); };
// Russian plural
G.plural = function (n, one, few, many) { n = Math.abs(n) % 100; var n1 = n % 10; if (n > 10 && n < 20) return many; if (n1 > 1 && n1 < 5) return few; if (n1 === 1) return one; return many; };

// a1_rules: SRD 5.1-based data (CC-BY-4.0), Russian names. Monsters/items renamed; no non-SRD IP.
G.R = {};
G.R.ABIL = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
G.R.ABIL_RU = { str: 'Сила', dex: 'Ловкость', con: 'Телосложение', int: 'Интеллект', wis: 'Мудрость', cha: 'Харизма' };
G.R.ABIL_SHORT = { str: 'СИЛ', dex: 'ЛОВ', con: 'ТЕЛ', int: 'ИНТ', wis: 'МДР', cha: 'ХАР' };
G.R.SKILLS = {
  athletics: ['Атлетика', 'str'], acrobatics: ['Акробатика', 'dex'], sleight: ['Ловкость рук', 'dex'], stealth: ['Скрытность', 'dex'],
  arcana: ['Магия', 'int'], history: ['История', 'int'], investigation: ['Анализ', 'int'], nature: ['Природа', 'int'], religion: ['Религия', 'int'],
  animal: ['Уход за животными', 'wis'], insight: ['Проницательность', 'wis'], medicine: ['Медицина', 'wis'], perception: ['Внимательность', 'wis'], survival: ['Выживание', 'wis'],
  deception: ['Обман', 'cha'], intimidation: ['Запугивание', 'cha'], performance: ['Выступление', 'cha'], persuasion: ['Убеждение', 'cha']
};
// aliases the DM may use (ru/en, cases)
G.R.SKILL_ALIAS = {
  'скрытность': 'stealth', 'скрыт': 'stealth', 'stealth': 'stealth', 'sneak': 'stealth', 'незаметность': 'stealth',
  'атлетика': 'athletics', 'athletics': 'athletics', 'акробатика': 'acrobatics', 'acrobatics': 'acrobatics',
  'ловкостьрук': 'sleight', 'sleight': 'sleight', 'sleightofhand': 'sleight', 'ловкость_рук': 'sleight',
  'магия': 'arcana', 'arcana': 'arcana', 'история': 'history', 'history': 'history', 'анализ': 'investigation', 'расследование': 'investigation', 'investigation': 'investigation',
  'природа': 'nature', 'nature': 'nature', 'религия': 'religion', 'religion': 'religion', 'ужодзаживотными': 'animal', 'уходзаживотными': 'animal', 'animal': 'animal', 'animalhandling': 'animal',
  'проницательность': 'insight', 'insight': 'insight', 'медицина': 'medicine', 'medicine': 'medicine', 'внимательность': 'perception', 'восприятие': 'perception', 'perception': 'perception',
  'выживание': 'survival', 'survival': 'survival', 'обман': 'deception', 'deception': 'deception', 'запугивание': 'intimidation', 'intimidation': 'intimidation',
  'выступление': 'performance', 'performance': 'performance', 'убеждение': 'persuasion', 'persuasion': 'persuasion'
};
G.R.ABIL_ALIAS = { 'str': 'str', 'сил': 'str', 'сила': 'str', 'strength': 'str', 'dex': 'dex', 'лов': 'dex', 'ловкость': 'dex', 'dexterity': 'dex', 'con': 'con', 'тел': 'con', 'телосложение': 'con', 'constitution': 'con', 'int': 'int', 'инт': 'int', 'интеллект': 'int', 'intelligence': 'int', 'wis': 'wis', 'мдр': 'wis', 'мудрость': 'wis', 'wisdom': 'wis', 'cha': 'cha', 'хар': 'cha', 'харизма': 'cha', 'charisma': 'cha' };
G.R.XP = [0, 300, 900, 2700, 6500, 14000];
G.R.MAX_LEVEL = 5;
// solo-hero variant (one PC, no party): extra HP and one 'resolve' per long rest
G.R.SOLO_HP1 = 6; G.R.SOLO_HP_LVL = 2;
G.R.prof = function (lvl) { return lvl >= 5 ? 3 : 2; };
G.R.POINT_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

G.R.RACES = {
  human: { name: 'Человек', bonus: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, speed: 30, traits: ['Разносторонность: +1 ко всем характеристикам', 'Лишний навык на выбор'], extraSkill: 1,
    blurb: 'Самые многочисленные и самые упрямые. Люди Вельмарки пережили войну, голод и мор — и всё ещё торгуются за каждую корку.' },
  elf: { name: 'Эльф', bonus: { dex: 2, int: 1 }, speed: 30, dark: true, skills: ['perception'], traits: ['Тёмное зрение', 'Наследие фей: преимущество против очарования, сон не властен', 'Острые чувства: владение Внимательностью', 'Транс: долгий отдых за 4 часа'],
    blurb: 'Последние из Древних Рощ, вырубленных под осадные машины. Живут долго — и помнят всё, что люди предпочли забыть.' },
  dwarf: { name: 'Дварф', bonus: { con: 2, wis: 1 }, speed: 25, dark: true, hpPerLevel: 1, resist: ['яд'], traits: ['Тёмное зрение', 'Дварфская стойкость: преимущество против яда, сопротивление яду', 'Крепость холмов: +1 хит за уровень'],
    blurb: 'Горные кланы закрыли ворота, когда пришёл мор. Те, кто остался снаружи, — изгнанники, наёмники и должники.' },
  halfling: { name: 'Полурослик', bonus: { dex: 2, cha: 1 }, speed: 25, lucky: true, traits: ['Везучий: выпавшая 1 на d20 перебрасывается', 'Храбрый: преимущество против испуга', 'Проворство: проходит мимо больших существ'],
    blurb: 'Малый народ хуторов и мельниц. Их деревни горели первыми — их смех звучит последним.' },
  halforc: { name: 'Полуорк', bonus: { str: 2, con: 1 }, speed: 30, dark: true, skills: ['intimidation'], relentless: true, savage: true, traits: ['Тёмное зрение', 'Угрожающий вид: владение Запугиванием', 'Непоколебимая стойкость: раз за долгий отдых при 0 хитов остаётся с 1', 'Свирепые атаки: на крите +1 кость урона оружия'],
    blurb: 'Дети войны, которых не хотела ни одна из сторон. Наёмные роты платят им вдвое — и хоронят отдельно.' },
  tiefling: { name: 'Тифлинг', bonus: { int: 1, cha: 2 }, speed: 30, dark: true, resist: ['огонь'], traits: ['Тёмное зрение', 'Адское сопротивление: сопротивление огню', 'Дьявольское наследие: заклинание «Чудотворство»; с 3 уровня «Адское возмездие» раз в день'],
    blurb: 'Рога, хвост и глаза цвета углей. Церковь называет их «отмеченными» и винит во всём, включая мор.' }
};

G.R.CLASSES = {
  fighter: { name: 'Воин', hd: 10, saves: ['str', 'con'], primary: 'str', skillN: 2, skillList: ['acrobatics', 'animal', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival'],
    gear: ['chain_mail', 'longsword', 'shield', 'light_crossbow', 'bolts', 'explorer_pack', 'healing_potion'], ac: 'chain_mail+shield',
    blurb: 'Солдат, переживший слишком много сражений. Сталь, выучка и упрямство.',
    feats: { 1: ['Боевой стиль: Дуэлянт (+2 к урону одноручным оружием)', 'Второе дыхание: бонусным действием 1к10+уровень хитов, раз за короткий отдых'], 2: ['Всплеск действий: ещё одно действие в ход, раз за короткий отдых'], 3: ['Чемпион: критический удар на 19–20'], 4: ['Увеличение характеристик: +2 к основной'], 5: ['Дополнительная атака'] } },
  rogue: { name: 'Плут', hd: 8, saves: ['dex', 'int'], primary: 'dex', skillN: 4, expertise: 2, skillList: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleight', 'stealth'],
    gear: ['leather', 'rapier', 'shortbow', 'arrows', 'dagger', 'thieves_tools', 'burglar_pack'], ac: 'leather',
    blurb: 'Тень в переулке, нож под рёбра, отмычка в замке. Выживает тот, кто бьёт первым.',
    feats: { 1: ['Компетентность: двойное владение двумя навыками', 'Скрытая атака: +к6 урона за каждые 2 уровня при преимуществе или союзнике рядом', 'Воровской жаргон'], 2: ['Хитрое действие: Рывок, Отход или Засада бонусным действием'], 3: ['Вор: ловкие руки'], 4: ['Увеличение характеристик: +2 к основной'], 5: ['Невероятное уклонение: урон от атаки вдвое меньше (реакция)'] } },
  wizard: { name: 'Волшебник', hd: 6, saves: ['int', 'wis'], primary: 'int', skillN: 2, skillList: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion'], caster: 'full', castAbil: 'int',
    gear: ['quarterstaff', 'dagger', 'arcane_focus', 'scholar_pack', 'spellbook'], ac: 'none', cantrips: ['fire_bolt', 'ray_of_frost', 'light'],
    spells: ['magic_missile', 'burning_hands', 'shield', 'sleep', 'mage_armor', 'thunderwave', 'scorching_ray', 'misty_step', 'hold_person', 'fireball', 'lightning_bolt'],
    blurb: 'Книжник, заплативший за знание зрением, сном или душой. Его оружие — формулы, которые сжигают людей.',
    feats: { 1: ['Магическое восстановление: раз в день на коротком отдыхе вернуть ячейки суммарно до половины уровня', 'Книга заклинаний'], 2: ['Школа Воплощения: союзники не страдают от ваших областей'], 3: ['Заклинания 2 круга'], 4: ['Увеличение характеристик: +2 к основной'], 5: ['Заклинания 3 круга'] } },
  cleric: { name: 'Жрец', hd: 8, saves: ['wis', 'cha'], primary: 'wis', skillN: 2, skillList: ['history', 'insight', 'medicine', 'persuasion', 'religion'], caster: 'full', castAbil: 'wis',
    gear: ['chain_mail', 'mace', 'shield', 'holy_symbol', 'priest_pack', 'healing_potion'], ac: 'chain_mail+shield', cantrips: ['sacred_flame', 'thaumaturgy', 'light'],
    spells: ['cure_wounds', 'healing_word', 'guiding_bolt', 'bless', 'inflict_wounds', 'spiritual_weapon', 'lesser_restoration', 'hold_person', 'spirit_guardians', 'revivify'],
    blurb: 'Вера, которая пережила свою Церковь. Лечит раны, жжёт нежить — и сомневается каждую ночь.',
    feats: { 1: ['Домен Жизни: лечащие заклинания +2+круг', 'Владение тяжёлыми доспехами'], 2: ['Божественный канал: Изгнание нежити (Мдр-спасбросок, бегство), раз за короткий отдых'], 3: ['Заклинания 2 круга'], 4: ['Увеличение характеристик: +2 к основной'], 5: ['Уничтожение нежити (ПО 1/2 и ниже)', 'Заклинания 3 круга'] } },
  ranger: { name: 'Следопыт', hd: 10, saves: ['str', 'dex'], primary: 'dex', skillN: 3, skillList: ['animal', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'], caster: 'half', castAbil: 'wis',
    gear: ['scale_mail', 'shortsword', 'shortsword', 'longbow', 'arrows', 'explorer_pack'], ac: 'scale_mail', cantrips: [],
    spells: ['hunters_mark', 'cure_wounds', 'fog_cloud', 'pass_without_trace', 'lesser_restoration'],
    blurb: 'Охотник на тех, кто охотится на людей. Знает следы мертвецов и голос гнилых болот.',
    feats: { 1: ['Избранный враг: нежить (преимущество на выслеживание и знания)', 'Исследователь природы: болота'], 2: ['Боевой стиль: Стрельба (+2 к броскам дальнобойных атак)', 'Заклинания следопыта'], 3: ['Охотник: Убийца колоссов (+1к8 раз в ход по раненой цели)', 'Первобытная осведомлённость'], 4: ['Увеличение характеристик: +2 к основной'], 5: ['Дополнительная атака'] } },
  warlock: { name: 'Колдун', hd: 8, saves: ['wis', 'cha'], primary: 'cha', skillN: 2, skillList: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'], caster: 'pact', castAbil: 'cha',
    gear: ['leather', 'light_crossbow', 'bolts', 'dagger', 'dagger', 'arcane_focus', 'scholar_pack'], ac: 'leather', cantrips: ['eldritch_blast', 'chill_touch'],
    spells: ['hex', 'hellish_rebuke', 'armor_of_agathys', 'burning_hands', 'scorching_ray', 'misty_step', 'hold_person', 'fireball'],
    blurb: 'Кто-то в огне ответил на твою молитву. Сила взаймы — и проценты растут.',
    feats: { 1: ['Покровитель: Пламенный (Исчадие). Тёмное благословение: при убийстве врага временные хиты = Хар + уровень', 'Магия договора: ячейки восстанавливаются на коротком отдыхе'], 2: ['Воззвание: Мучительный взрыв (+Хар к урону Мистического заряда)'], 3: ['Договор Клинка'], 4: ['Увеличение характеристик: +2 к основной'], 5: ['Заклинания 3 круга', 'Мистический заряд: 2 луча'] } }
};
// slots by class type and level: array index = spell level-1
G.R.SLOTS = {
  full: { 1: [2], 2: [3], 3: [4, 2], 4: [4, 3], 5: [4, 3, 2] },
  half: { 1: [], 2: [2], 3: [3], 4: [3], 5: [4, 2] },
  pact: { 1: [1], 2: [0, 0], 3: [0, 2], 4: [0, 2], 5: [0, 0, 2] }
};
G.R.PACT = { 1: [1, 1], 2: [2, 1], 3: [2, 2], 4: [2, 2], 5: [2, 3] }; // [count, level]
G.R.KNOWN = { full: { 1: 4, 2: 5, 3: 6, 4: 7, 5: 9 }, half: { 1: 0, 2: 2, 3: 3, 4: 3, 5: 4 }, pact: { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 } };

G.R.BACKGROUNDS = {
  acolyte: { name: 'Послушник', skills: ['insight', 'religion'], gold: 15, gear: ['holy_symbol', 'prayer_book', 'incense'], feature: 'Приют верующих: в храмах Скованного Солнца тебя накормят и выслушают — пока не узнают, что ты видел.' },
  deserter: { name: 'Дезертир', skills: ['athletics', 'intimidation'], gold: 10, gear: ['war_token', 'dice_set'], feature: 'Армейское братство: солдаты и наёмники узнают в тебе своего. Кое-кто — и как беглеца с виселичным приговором.' },
  leech: { name: 'Ученик чумного лекаря', skills: ['medicine', 'nature'], gold: 10, gear: ['herb_mask', 'healers_kit', 'herbs'], feature: 'Клювастая маска: в карантинных кварталах тебя пропускают — и сторонятся.' },
  convict: { name: 'Беглый каторжник', skills: ['stealth', 'deception'], gold: 5, gear: ['crowbar', 'dark_cloak'], feature: 'Каторжные связи: в любой дыре найдётся тот, кто сидел с тобой на одной цепи.' },
  puppeteer: { name: 'Бродячий кукольник', skills: ['performance', 'sleight'], gold: 12, gear: ['puppet', 'disguise_kit'], feature: 'Ярмарочная слава: в сёлах тебя помнят по представлениям; люди говорят с тобой охотнее, чем с чужаками.' },
  scribe: { name: 'Изгнанный книжник', skills: ['history', 'arcana'], gold: 10, gear: ['ink_quill', 'letter_seal'], feature: 'Читатель запретного: ты знаешь, где в архивах прячут то, что Церковь пометила «сжечь».' },
  gravedigger: { name: 'Могильщик', skills: ['religion', 'perception'], gold: 8, gear: ['shovel', 'lantern'], feature: 'Друг мёртвых: могильщики, звонари и висельники рассказывают тебе то, о чём молчат живые.' }
};

// ---------- items ----------
// kind: weapon|armor|shield|potion|gear|ammo|quest|trinket ; rarity: common|uncommon|rare
G.R.ITEMS = {
  dagger: { name: 'Кинжал', kind: 'weapon', dmg: '1d4', type: 'колющий', props: ['finesse', 'light', 'thrown'], cost: 2 },
  shortsword: { name: 'Короткий меч', kind: 'weapon', dmg: '1d6', type: 'колющий', props: ['finesse', 'light'], cost: 10 },
  longsword: { name: 'Длинный меч', kind: 'weapon', dmg: '1d8', type: 'рубящий', props: ['versatile'], cost: 15 },
  rapier: { name: 'Рапира', kind: 'weapon', dmg: '1d8', type: 'колющий', props: ['finesse'], cost: 25 },
  mace: { name: 'Булава', kind: 'weapon', dmg: '1d6', type: 'дробящий', props: [], cost: 5 },
  quarterstaff: { name: 'Боевой посох', kind: 'weapon', dmg: '1d6', type: 'дробящий', props: ['versatile'], cost: 1 },
  handaxe: { name: 'Ручной топор', kind: 'weapon', dmg: '1d6', type: 'рубящий', props: ['light', 'thrown'], cost: 5 },
  battleaxe: { name: 'Боевой топор', kind: 'weapon', dmg: '1d8', type: 'рубящий', props: ['versatile'], cost: 10 },
  greataxe: { name: 'Секира', kind: 'weapon', dmg: '1d12', type: 'рубящий', props: ['heavy', 'two'], cost: 30 },
  warhammer: { name: 'Боевой молот', kind: 'weapon', dmg: '1d8', type: 'дробящий', props: ['versatile'], cost: 15 },
  spear: { name: 'Копьё', kind: 'weapon', dmg: '1d6', type: 'колющий', props: ['thrown', 'versatile'], cost: 1 },
  shortbow: { name: 'Короткий лук', kind: 'weapon', dmg: '1d6', type: 'колющий', props: ['ranged', 'two'], cost: 25 },
  longbow: { name: 'Длинный лук', kind: 'weapon', dmg: '1d8', type: 'колющий', props: ['ranged', 'two', 'heavy'], cost: 50 },
  light_crossbow: { name: 'Лёгкий арбалет', kind: 'weapon', dmg: '1d8', type: 'колющий', props: ['ranged', 'two'], cost: 25 },
  heavy_crossbow: { name: 'Тяжёлый арбалет', kind: 'weapon', dmg: '1d10', type: 'колющий', props: ['ranged', 'two', 'heavy'], cost: 50 },
  silver_dagger: { name: 'Серебряный кинжал', kind: 'weapon', dmg: '1d4', type: 'колющий', props: ['finesse', 'light', 'silver'], cost: 100, rarity: 'common' },
  plus1_sword: { name: 'Меч Покаяния (+1)', kind: 'weapon', dmg: '1d8', type: 'рубящий', props: ['versatile'], bonus: 1, cost: 500, rarity: 'uncommon' },
  plus1_bow: { name: 'Лук Вдовы (+1)', kind: 'weapon', dmg: '1d8', type: 'колющий', props: ['ranged', 'two', 'heavy'], bonus: 1, cost: 500, rarity: 'uncommon' },
  plus1_mace: { name: 'Кадильница-булава (+1)', kind: 'weapon', dmg: '1d6', type: 'дробящий', props: [], bonus: 1, cost: 500, rarity: 'uncommon' },
  leather: { name: 'Кожаный доспех', kind: 'armor', ac: 11, dexMax: 99, cost: 10 },
  studded: { name: 'Проклёпанная кожа', kind: 'armor', ac: 12, dexMax: 99, cost: 45 },
  chain_shirt: { name: 'Кольчужная рубаха', kind: 'armor', ac: 13, dexMax: 2, cost: 50 },
  scale_mail: { name: 'Чешуйчатый доспех', kind: 'armor', ac: 14, dexMax: 2, stealthDis: true, cost: 50 },
  breastplate: { name: 'Кираса', kind: 'armor', ac: 14, dexMax: 2, cost: 400 },
  chain_mail: { name: 'Кольчуга', kind: 'armor', ac: 16, dexMax: 0, stealthDis: true, cost: 75 },
  splint: { name: 'Наборный доспех', kind: 'armor', ac: 17, dexMax: 0, stealthDis: true, cost: 200 },
  shield: { name: 'Щит', kind: 'shield', ac: 2, cost: 10 },
  cloak_prot: { name: 'Плащ Бдения (+1 КД и спасброски)', kind: 'gear', acBonus: 1, saveBonus: 1, cost: 600, rarity: 'uncommon' },
  healing_potion: { name: 'Зелье лечения', kind: 'potion', heal: '2d4+2', cost: 50 },
  greater_healing: { name: 'Большое зелье лечения', kind: 'potion', heal: '4d4+4', cost: 150, rarity: 'uncommon' },
  antitoxin: { name: 'Противоядие', kind: 'potion', cures: 'poisoned', cost: 50 },
  ash_balm: { name: 'Пепельный бальзам', kind: 'potion', cures: 'plague', heal: '1d4', cost: 80 },
  holy_water: { name: 'Святая вода', kind: 'throw', dmg: '2d6', type: 'излучение', vsUndead: true, cost: 25 },
  alch_fire: { name: 'Алхимический огонь', kind: 'throw', dmg: '2d4', type: 'огонь', cost: 50 },
  bolts: { name: 'Арбалетные болты (20)', kind: 'ammo', cost: 1 },
  arrows: { name: 'Стрелы (20)', kind: 'ammo', cost: 1 },
  explorer_pack: { name: 'Набор путешественника', kind: 'gear', cost: 10 },
  burglar_pack: { name: 'Набор взломщика', kind: 'gear', cost: 16 },
  scholar_pack: { name: 'Набор учёного', kind: 'gear', cost: 40 },
  priest_pack: { name: 'Набор священника', kind: 'gear', cost: 19 },
  thieves_tools: { name: 'Воровские инструменты', kind: 'gear', cost: 25 },
  arcane_focus: { name: 'Магическая фокусировка (костяной жезл)', kind: 'gear', cost: 10 },
  spellbook: { name: 'Книга заклинаний', kind: 'gear', cost: 50 },
  holy_symbol: { name: 'Символ Скованного Солнца', kind: 'gear', cost: 5 },
  prayer_book: { name: 'Молитвенник', kind: 'gear', cost: 25 },
  incense: { name: 'Ладан (5 палочек)', kind: 'gear', cost: 1 },
  war_token: { name: 'Жетон роты с выцарапанным именем', kind: 'trinket', cost: 0 },
  dice_set: { name: 'Костяные кости', kind: 'trinket', cost: 0 },
  herb_mask: { name: 'Клювастая маска с травами', kind: 'gear', note: 'преимущество на спасброски от болезни', cost: 5 },
  healers_kit: { name: 'Набор лекаря (10)', kind: 'gear', cost: 5 },
  herbs: { name: 'Сушёные травы', kind: 'gear', cost: 1 },
  crowbar: { name: 'Ломик', kind: 'gear', cost: 2 },
  dark_cloak: { name: 'Тёмный плащ с капюшоном', kind: 'gear', cost: 1 },
  puppet: { name: 'Кукла-скоморох', kind: 'trinket', cost: 0 },
  disguise_kit: { name: 'Набор для грима', kind: 'gear', cost: 25 },
  ink_quill: { name: 'Чернила и перо', kind: 'gear', cost: 10 },
  letter_seal: { name: 'Печать опального аббатства', kind: 'trinket', cost: 0 },
  shovel: { name: 'Лопата', kind: 'gear', cost: 2 },
  lantern: { name: 'Фонарь', kind: 'gear', cost: 5 },
  rope: { name: 'Пеньковая верёвка (50 футов)', kind: 'gear', cost: 1 },
  torch: { name: 'Факел', kind: 'gear', cost: 0 },
  rations: { name: 'Сухой паёк (день)', kind: 'gear', cost: 1 }
};

// ---------- spells (subset of SRD 5.1) ----------
// t: attack|save|auto|heal|buff|control|util ; aoe: number of targets
G.R.SPELLS = {
  fire_bolt: { name: 'Огненный снаряд', lvl: 0, t: 'attack', dmg: '1d10', scale: true, type: 'огонь' },
  ray_of_frost: { name: 'Луч холода', lvl: 0, t: 'attack', dmg: '1d8', scale: true, type: 'холод', fx: 'slow' },
  sacred_flame: { name: 'Священное пламя', lvl: 0, t: 'save', save: 'dex', dmg: '1d8', scale: true, type: 'излучение', half: false },
  eldritch_blast: { name: 'Мистический заряд', lvl: 0, t: 'attack', dmg: '1d10', type: 'силовое поле', beams: true },
  chill_touch: { name: 'Леденящее касание', lvl: 0, t: 'attack', dmg: '1d8', scale: true, type: 'некротика' },
  light: { name: 'Свет', lvl: 0, t: 'util' }, thaumaturgy: { name: 'Чудотворство', lvl: 0, t: 'util' },
  magic_missile: { name: 'Волшебная стрела', lvl: 1, t: 'auto', dmg: '1d4+1', darts: 3, type: 'силовое поле' },
  burning_hands: { name: 'Огненные ладони', lvl: 1, t: 'save', save: 'dex', dmg: '3d6', type: 'огонь', half: true, aoe: 3 },
  thunderwave: { name: 'Громовая волна', lvl: 1, t: 'save', save: 'con', dmg: '2d8', type: 'звук', half: true, aoe: 3 },
  shield: { name: 'Щит', lvl: 1, t: 'buff', fx: 'shield' },
  mage_armor: { name: 'Доспехи мага', lvl: 1, t: 'buff', fx: 'mage_armor' },
  sleep: { name: 'Усыпление', lvl: 1, t: 'control', pool: '5d8', fx: 'sleep' },
  cure_wounds: { name: 'Лечение ран', lvl: 1, t: 'heal', heal: '1d8' },
  healing_word: { name: 'Лечащее слово', lvl: 1, t: 'heal', heal: '1d4', bonus: true },
  guiding_bolt: { name: 'Направленный снаряд', lvl: 1, t: 'attack', dmg: '4d6', type: 'излучение', fx: 'marked' },
  bless: { name: 'Благословение', lvl: 1, t: 'buff', fx: 'bless', conc: true },
  inflict_wounds: { name: 'Нанесение ран', lvl: 1, t: 'attack', dmg: '3d10', type: 'некротика', melee: true },
  hex: { name: 'Сглаз', lvl: 1, t: 'buff', fx: 'hex', conc: true, bonus: true },
  hunters_mark: { name: 'Метка охотника', lvl: 1, t: 'buff', fx: 'hex', conc: true, bonus: true },
  hellish_rebuke: { name: 'Адское возмездие', lvl: 1, t: 'save', save: 'dex', dmg: '2d10', type: 'огонь', half: true },
  armor_of_agathys: { name: 'Доспех Агатиса', lvl: 1, t: 'buff', fx: 'agathys' },
  fog_cloud: { name: 'Туманное облако', lvl: 1, t: 'util', fx: 'flee' },
  pass_without_trace: { name: 'Бесследное передвижение', lvl: 2, t: 'util' },
  scorching_ray: { name: 'Палящий луч', lvl: 2, t: 'attack', dmg: '2d6', rays: 3, type: 'огонь' },
  misty_step: { name: 'Туманный шаг', lvl: 2, t: 'util', fx: 'flee', bonus: true },
  hold_person: { name: 'Удержание личности', lvl: 2, t: 'control', save: 'wis', fx: 'paralyzed', humanoid: true, conc: true },
  spiritual_weapon: { name: 'Божественное оружие', lvl: 2, t: 'buff', fx: 'spirit_weapon', bonus: true },
  lesser_restoration: { name: 'Малое восстановление', lvl: 2, t: 'heal', heal: '0', cure: true },
  fireball: { name: 'Огненный шар', lvl: 3, t: 'save', save: 'dex', dmg: '8d6', type: 'огонь', half: true, aoe: 6 },
  lightning_bolt: { name: 'Молния', lvl: 3, t: 'save', save: 'dex', dmg: '8d6', type: 'электричество', half: true, aoe: 3 },
  spirit_guardians: { name: 'Духовные стражи', lvl: 3, t: 'buff', fx: 'guardians', conc: true },
  revivify: { name: 'Оживление', lvl: 3, t: 'util' }
};

// ---------- bestiary (SRD stat blocks, original names) ----------
// atk: [name, toHit, dmg, type, extra]; n = attacks per turn; morale: hp fraction at which it may flee (0 = never); talk: can be talked down
G.R.MONSTERS = {
  zombie: { name: 'Чумной мертвец', ac: 8, hp: '3d8+9', atk: [['удар гнилыми руками', 3, '1d6+1', 'дробящий']], n: 1, xp: 50, cr: 0.25, undead: true, fort: true, dex: -2, morale: 0, talk: false, look: 'zombie' },
  ghoul: { name: 'Трупоед', ac: 12, hp: '5d8', atk: [['когти', 4, '2d4+2', 'рубящий', 'paralyze10']], n: 1, xp: 200, cr: 1, undead: true, dex: 2, morale: 0, talk: false, look: 'ghoul' },
  skeleton: { name: 'Костяной ратник', ac: 13, hp: '2d8+4', atk: [['ржавый меч', 4, '1d6+2', 'колющий']], n: 1, xp: 50, cr: 0.25, undead: true, dex: 2, vuln: ['дробящий'], morale: 0, talk: false, look: 'skeleton' },
  cultist: { name: 'Сектант Тихой Матери', ac: 12, hp: '2d8', atk: [['серп', 3, '1d6+1', 'рубящий']], n: 1, xp: 25, cr: 0.125, dex: 1, morale: 0.4, talk: true, look: 'cultist' },
  fanatic: { name: 'Певчая Тихой Матери', ac: 13, hp: '6d8+6', atk: [['ритуальный нож', 4, '1d4+2', 'колющий'], ['слово гнили', 0, '2d10', 'некротика', 'save:wis:12']], n: 2, xp: 450, cr: 2, dex: 2, morale: 0.25, talk: true, look: 'fanatic' },
  bandit: { name: 'Мародёр', ac: 12, hp: '2d8+2', atk: [['тесак', 3, '1d6+1', 'рубящий']], n: 1, xp: 25, cr: 0.125, dex: 1, morale: 0.5, talk: true, look: 'bandit' },
  captain: { name: 'Атаман мародёров', ac: 15, hp: '10d8+20', atk: [['сабля', 5, '1d6+3', 'рубящий'], ['кинжал', 5, '1d4+3', 'колющий']], n: 3, xp: 450, cr: 2, dex: 3, morale: 0.3, talk: true, look: 'captain' },
  thug: { name: 'Громила', ac: 11, hp: '5d8+10', atk: [['дубина', 4, '1d6+2', 'дробящий']], n: 2, xp: 100, cr: 0.5, dex: 0, morale: 0.4, talk: true, look: 'thug' },
  guard: { name: 'Карантинный стражник', ac: 16, hp: '2d8+2', atk: [['алебарда', 3, '1d10+1', 'рубящий']], n: 1, xp: 25, cr: 0.125, dex: 1, morale: 0.5, talk: true, look: 'guard' },
  veteran: { name: 'Пёс Вдовы, ветеран', ac: 17, hp: '9d8+18', atk: [['двуручник', 5, '2d6+3', 'рубящий']], n: 2, xp: 700, cr: 3, dex: 1, morale: 0.3, talk: true, look: 'veteran' },
  wolf: { name: 'Пепельный волк', ac: 13, hp: '2d8+2', atk: [['укус', 4, '2d4+2', 'колющий', 'prone']], n: 1, xp: 50, cr: 0.25, dex: 2, morale: 0.3, talk: false, beast: true, look: 'wolf' },
  dire_wolf: { name: 'Курганный волкодлак', ac: 14, hp: '5d10+10', atk: [['укус', 5, '2d6+3', 'колющий', 'prone']], n: 1, xp: 200, cr: 1, dex: 2, morale: 0.25, talk: false, beast: true, look: 'wolf' },
  rat: { name: 'Чумная крыса', ac: 12, hp: '2d6', atk: [['укус', 4, '1d4+2', 'колющий', 'disease']], n: 1, xp: 25, cr: 0.125, dex: 2, morale: 0.3, talk: false, beast: true, look: 'rat' },
  rat_swarm: { name: 'Крысиный вал', ac: 10, hp: '7d8-7', atk: [['сотни зубов', 2, '2d6', 'колющий', 'disease']], n: 1, xp: 50, cr: 0.25, dex: 0, morale: 0, talk: false, beast: true, look: 'rats' },
  wight: { name: 'Курганный князь', ac: 14, hp: '6d8+18', atk: [['древний меч', 4, '1d8+2', 'рубящий'], ['вытягивание жизни', 4, '1d6+2', 'некротика']], n: 2, xp: 700, cr: 3, undead: true, dex: 2, morale: 0, talk: true, look: 'wight' },
  shadow: { name: 'Тень утопленника', ac: 12, hp: '3d8+3', atk: [['касание', 4, '2d6+2', 'некротика']], n: 1, xp: 100, cr: 0.5, undead: true, dex: 2, morale: 0, talk: false, look: 'shadow' },
  ghast: { name: 'Смрадник', ac: 13, hp: '8d8', atk: [['когти', 5, '2d6+3', 'рубящий', 'paralyze10']], n: 1, xp: 450, cr: 2, undead: true, dex: 3, morale: 0, talk: false, look: 'ghoul' },
  flagellant: { name: 'Бичующийся', ac: 13, hp: '9d8+27', atk: [['железная плеть', 5, '1d12+3', 'рубящий']], n: 1, xp: 450, cr: 2, dex: 1, morale: 0.15, talk: true, look: 'flagellant' },
  mastiff: { name: 'Цепной пёс', ac: 12, hp: '1d8+1', atk: [['укус', 3, '1d6+1', 'колющий', 'prone']], n: 1, xp: 25, cr: 0.125, dex: 2, morale: 0.4, talk: false, beast: true, look: 'wolf' },
  specter: { name: 'Плакальщица', ac: 12, hp: '5d8', atk: [['вытягивающее касание', 4, '3d6', 'некротика']], n: 1, xp: 200, cr: 1, undead: true, dex: 2, morale: 0, talk: true, look: 'shadow' },
  ogre: { name: 'Мясник с бойни', ac: 11, hp: '7d10+21', atk: [['мясницкий крюк', 6, '2d8+4', 'дробящий']], n: 1, xp: 450, cr: 2, dex: -1, morale: 0.3, talk: true, look: 'ogre' },
  plague_knight: { name: 'Рыцарь Гнилого Креста', ac: 18, hp: '8d8+24', atk: [['моргенштерн', 5, '1d8+3', 'дробящий'], ['моргенштерн', 5, '1d8+3', 'дробящий']], n: 2, xp: 700, cr: 3, dex: 0, morale: 0.2, talk: true, look: 'knight' },
  boss_silvestr: { name: 'Архидьякон Сильвестр, Святой Гнили', ac: 15, hp: '14d8+42', atk: [['посох-крест', 7, '2d8+4', 'дробящий'], ['гнилое касание', 7, '2d6', 'некротика', 'disease']], n: 2, xp: 1800, cr: 5, dex: 1, morale: 0, talk: true, boss: true,
    breath: { name: 'Дыхание мора', save: 'con', dc: 14, dmg: '6d6', type: 'яд' }, summon: 'zombie', look: 'boss' },
  boss_vedana: { name: 'Мать Ведана, Голос Тишины', ac: 13, hp: '12d8+24', atk: [['серп жатвы', 6, '2d6+3', 'рубящий'], ['колыбельная', 0, '3d8', 'психическая', 'save:wis:14']], n: 2, xp: 1100, cr: 4, dex: 2, morale: 0, talk: true, boss: true, summon: 'cultist', look: 'fanatic' }
};
G.R.CONDITIONS = { poisoned: 'Отравлен', prone: 'Сбит с ног', paralyzed: 'Парализован', frightened: 'Испуган', plague: 'Пепельная сыпь', blinded: 'Ослеплён', exhausted: 'Истощение', charmed: 'Очарован', restrained: 'Опутан', asleep: 'Спит', stunned: 'Ошеломлён', bleeding: 'Кровотечение' };

// a1x_gender (v0.5.1): hero gender (Russian grammatical agreement) and the appearance model shared by creation, the sheet editor, the engine texts and the master prompts.
G.GN = {};
G.GN.LIST = { m: 'Мужчина', f: 'Женщина', n: 'Не указывать / иное' };
G.GN.of = function (c) { return c && (c.gender === 'f' || c.gender === 'n') ? c.gender : 'm'; };
// G.GN.f(c, 'вошёл', 'вошла', 'вошло') — third form optional, else the slash form
G.GN.f = function (c, m, f, n) { var g = G.GN.of(c); return g === 'f' ? f : g === 'n' ? (n !== undefined ? n : m) : m; };
G.GN.pron = function (c) { var g = G.GN.of(c); return g === 'f' ? 'она' : g === 'n' ? 'они' : 'он'; };
G.GN.cls = function (c) { var n = G.R.CLASSES[c.cls].name; if (G.GN.of(c) !== 'f') return n; return { fighter: 'Воительница', rogue: 'Плутовка', wizard: 'Волшебница', cleric: 'Жрица', ranger: 'Следопыт', warlock: 'Колдунья' }[c.cls] || n; };
G.GN.bg = function (c) { var n = G.R.BACKGROUNDS[c.bg].name; if (G.GN.of(c) !== 'f') return n; return { acolyte: 'Послушница', deserter: 'Дезертир', leech: 'Ученица чумного лекаря', convict: 'Беглая каторжница', puppeteer: 'Бродячая кукольница', scribe: 'Изгнанная книжница', gravedigger: 'Могильщица' }[c.bg] || n; };
// rewrite engine-written texts composed for a male hero
G.GN.PAIRS = [
  ['заражён', 'заражена'], ['парализован', 'парализована'], ['Ты стабилен', 'Ты стабильна'], ['Ты ушёл', 'Ты ушла'],
  ['построил', 'построила'], ['каким королём ты будешь', 'какой королевой ты будешь'], ['перешёл черту', 'перешла черту'],
  ['ты видел', 'ты видела'], ['как беглеца', 'как беглянку'], ['в тебе своего', 'в тебе свою'], ['запомнит тебя таким', 'запомнит тебя такой']
];
G.GN.fix = function (c, s) {
  s = String(s == null ? '' : s); var g = G.GN.of(c); if (g === 'm' || !s) return s;
  G.GN.PAIRS.forEach(function (p) { if (s.indexOf(p[0]) < 0) return; var to = g === 'f' ? p[1] : (/^(ты|Ты) /.test(p[0]) ? p[0] + '(-а)' : p[0]); s = s.split(p[0]).join(to); });
  return s;
};
// ---- appearance
G.AP = {};
G.AP.MIN_AGE = 18; G.AP.MAX_AGE = 90; G.AP.DEF_AGE = 28; G.AP.MARKS_MAX = 140;
G.AP.FIELDS = [
  { k: 'age', name: 'Возраст', num: true, opts: [[18, '18'], [22, '22'], [28, '28'], [35, '35'], [45, '45'], [60, '60']] },
  { k: 'body', name: 'Телосложение', opts: [['thin', 'худощавое'], ['lean', 'стройное'], ['avg', 'обычное'], ['strong', 'крепкое'], ['muscular', 'мускулистое'], ['full', 'полное']] },
  { k: 'height', name: 'Рост', opts: [['short', 'низкий'], ['mid', 'средний'], ['tall', 'высокий']] },
  { k: 'hairColor', name: 'Цвет волос', opts: [['black', 'чёрные'], ['dark', 'тёмно-русые'], ['brown', 'каштановые'], ['red', 'рыжие'], ['blond', 'светлые'], ['grey', 'седые'], ['white', 'белые'], ['shaved', 'нет (бритая голова)']] },
  { k: 'hairLen', name: 'Длина волос', opts: [['bald', 'наголо'], ['short', 'короткие'], ['mid', 'до плеч'], ['long', 'длинные']] },
  { k: 'hairStyle', name: 'Причёска', opts: [['loose', 'распущенные'], ['braid', 'коса'], ['bun', 'пучок'], ['tail', 'хвост'], ['messy', 'растрёпанные'], ['shaved', 'выбритые виски']] },
  { k: 'eyes', name: 'Цвет глаз', opts: [['brown', 'карие'], ['grey', 'серые'], ['blue', 'голубые'], ['green', 'зелёные'], ['amber', 'янтарные'], ['black', 'чёрные']] },
  { k: 'skin', name: 'Кожа', opts: [['pale', 'бледная'], ['fair', 'светлая'], ['olive', 'смуглая'], ['tan', 'загорелая'], ['dark', 'тёмная']] },
  { k: 'face', name: 'Лицо', opts: [['plain', 'обычное'], ['sharp', 'острые скулы'], ['soft', 'мягкие черты'], ['gaunt', 'впалые щёки'], ['broad', 'широкое'], ['freckles', 'веснушки'], ['beard', 'борода'], ['stubble', 'щетина']] },
  { k: 'marks', name: 'Шрамы и татуировки', opts: [['none', 'нет'], ['scar_face', 'шрам на лице'], ['scar_brow', 'шрам через бровь'], ['burns', 'ожоги'], ['brand', 'клеймо каторжника'], ['tattoo_arm', 'татуировка на руке'], ['tattoo_neck', 'татуировка на шее'], ['tattoo_face', 'татуировка на лице']] }
];
G.AP.DEF = { age: 28, body: 'avg', height: 'mid', hairColor: 'dark', hairLen: 'mid', hairStyle: 'loose', eyes: 'grey', skin: 'fair', face: 'plain', marks: 'none', custom: '' };
G.AP.field = function (k) { return G.AP.FIELDS.filter(function (f) { return f.k === k; })[0]; };
G.AP.label = function (k, v) { var f = G.AP.field(k); if (!f) return String(v); if (f.num) return String(v); var o = f.opts.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : ''; };
G.AP.age = function (v) { v = parseInt(v, 10); if (!isFinite(v)) v = G.AP.DEF_AGE; return G.clamp(v, G.AP.MIN_AGE, G.AP.MAX_AGE); };
G.AP.cleanCustom = function (s) { return String(s == null ? '' : s).replace(/[\[\]<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, G.AP.MARKS_MAX); };
G.AP.norm = function (a, gender) {
  var o = Object.assign({}, G.AP.DEF, a || {});
  G.AP.FIELDS.forEach(function (f) { if (f.num) { o[f.k] = G.AP.age(o[f.k]); return; } if (!f.opts.some(function (x) { return x[0] === o[f.k]; })) o[f.k] = G.AP.DEF[f.k]; });
  o.custom = G.AP.cleanCustom(o.custom);
  if (o.hairColor === 'shaved') o.hairLen = 'bald';
  if (o.hairLen === 'bald') o.hairStyle = 'loose';
  if (gender === 'f' && (o.face === 'beard' || o.face === 'stubble')) o.face = 'plain';
  return o;
};
G.AP.years = function (n) { var t = n % 100, u = n % 10; if (t >= 11 && t <= 14) return 'лет'; return u === 1 ? 'год' : u >= 2 && u <= 4 ? 'года' : 'лет'; };
G.AP.describe = function (c) {
  var a = G.AP.norm(c.look, G.GN.of(c)), p = [];
  p.push(a.age + ' ' + G.AP.years(a.age));
  p.push(G.AP.label('height', a.height) + ' рост');
  p.push(G.AP.label('body', a.body) + ' телосложение');
  if (a.hairLen === 'bald') p.push('бритая голова');
  else p.push(G.AP.label('hairColor', a.hairColor) + ' волосы, ' + G.AP.label('hairLen', a.hairLen) + (a.hairStyle !== 'loose' ? ', ' + G.AP.label('hairStyle', a.hairStyle) : ', распущенные'));
  p.push(G.AP.label('eyes', a.eyes) + ' глаза');
  p.push(G.AP.label('skin', a.skin) + ' кожа');
  if (a.face !== 'plain') p.push(G.AP.label('face', a.face));
  if (a.marks !== 'none') p.push(G.AP.label('marks', a.marks));
  if (a.custom) p.push('особые приметы: ' + a.custom);
  return p.join('; ');
};
G.GN.context = function (c) {
  var g = G.GN.of(c), who = g === 'f' ? 'ЖЕНЩИНА (героиня). Обращайся к ней и описывай её в ЖЕНСКОМ роде: «ты вошла», «ты устала», «ты сама», «ты была»; существительные о ней — в женском роде («жрица», «королева», «странница»). NPC тоже обращаются к ней в женском роде («лекарка», «госпожа», «ты пришла»).'
    : g === 'n' ? 'пол не указан. Избегай форм, выдающих пол: настоящее время, безличные обороты («тебе удалось», «тебя охватывает усталость»), обращение по имени; не называй героя ни мужчиной, ни женщиной.'
    : 'МУЖЧИНА. Обращайся к нему и описывай его в МУЖСКОМ роде: «ты вошёл», «ты устал», «ты сам».';
  return 'ПОЛ ГЕРОЯ: ' + who + '\nВНЕШНОСТЬ ГЕРОЯ (взрослый человек): ' + G.AP.describe(c) + '. Пусть NPC и сцены иногда замечают её: взгляды, прозвища, сравнения.';
};
G.GN.anatomy = function (c) {
  var g = G.GN.of(c);
  return g === 'f' ? 'Героиня — взрослая женщина: описывай её тело соответственно (грудь, соски, бёдра, лоно, клитор…), обращайся к ней в женском роде («ты прижалась», «ты выгнулась»).'
    : g === 'n' ? 'Пол героя не указан: не описывай гениталии героя прямо и не используй слова, выдающие пол; сосредоточься на ощущениях, коже, дыхании, руках, губах и на теле партнёра; избегай родовых окончаний прошедшего времени о герое.'
    : 'Герой — взрослый мужчина: описывай его тело соответственно (член, бёдра, грудь…), обращайся к нему в мужском роде.';
};
G.AP.COLORS = { hairColor: { black: '#1b1410', dark: '#4a3322', brown: '#6b4226', red: '#a3451f', blond: '#c9a95a', grey: '#9a9a96', white: '#e8e4da' }, eyes: { brown: '#5a3a1e', grey: '#8a9099', blue: '#4f7fb0', green: '#4f8a55', amber: '#c08a2a', black: '#151010' }, skin: { pale: '#f0dccb', fair: '#e6c4a6', olive: '#c99b72', tan: '#b07f52', dark: '#6e4a33' } };
G.AP.svg = function (c) {
  var a = G.AP.norm(c.look, G.GN.of(c)), g = G.GN.of(c), C = G.AP.COLORS;
  var hair = C.hairColor[a.hairColor] || '#4a3322', eye = C.eyes[a.eyes], skin = C.skin[a.skin] || '#e6c4a6';
  var w = { thin: 30, lean: 34, avg: 38, strong: 44, muscular: 48, full: 50 }[a.body] || 38;
  var top = { short: 70, mid: 58, tall: 46 }[a.height] || 58, cx = 100;
  var faceW = { gaunt: 22, broad: 30, sharp: 24 }[a.face] || 26;
  var s = ['<svg viewBox="0 0 200 260" width="120" height="156" xmlns="http://www.w3.org/2000/svg" aria-label="портрет">',
    '<rect x="0" y="0" width="200" height="260" rx="10" fill="#1c130d"/>',
    '<path d="M' + (cx - w - 14) + ' 260 Q' + (cx - w - 10) + ' ' + (top + 96) + ' ' + cx + ' ' + (top + 88) + ' Q' + (cx + w + 10) + ' ' + (top + 96) + ' ' + (cx + w + 14) + ' 260 Z" fill="#3a2a22" stroke="#5a4332"/>'];
  var bald = a.hairLen === 'bald';
  var hairLong = a.hairLen === 'long' ? top + 110 : a.hairLen === 'mid' ? top + 66 : top + 44;
  if (!bald) s.push('<path d="M' + (cx - faceW - 6) + ' ' + hairLong + ' Q' + (cx - faceW - 12) + ' ' + (top - 12) + ' ' + cx + ' ' + (top - 10) + ' Q' + (cx + faceW + 12) + ' ' + (top - 12) + ' ' + (cx + faceW + 6) + ' ' + hairLong + ' L' + (cx + faceW - 2) + ' ' + hairLong + ' Q' + (cx + faceW + 2) + ' ' + (top + 16) + ' ' + cx + ' ' + (top + 14) + ' Q' + (cx - faceW - 2) + ' ' + (top + 16) + ' ' + (cx - faceW + 2) + ' ' + hairLong + ' Z" fill="' + hair + '"/>');
  s.push('<rect x="' + (cx - 7) + '" y="' + (top + 50) + '" width="14" height="20" fill="' + skin + '"/>');
  s.push('<ellipse cx="' + cx + '" cy="' + (top + 30) + '" rx="' + faceW + '" ry="32" fill="' + skin + '" stroke="#0003"/>');
  if (!bald && a.hairLen !== 'short') s.push('<path d="M' + (cx - faceW) + ' ' + (top + 18) + ' Q' + cx + ' ' + (top - 6) + ' ' + (cx + faceW) + ' ' + (top + 18) + ' Q' + cx + ' ' + (top + 6) + ' ' + (cx - faceW) + ' ' + (top + 18) + ' Z" fill="' + hair + '"/>');
  else if (!bald) s.push('<path d="M' + (cx - faceW) + ' ' + (top + 14) + ' Q' + cx + ' ' + (top - 8) + ' ' + (cx + faceW) + ' ' + (top + 14) + ' L' + (cx + faceW) + ' ' + (top + 6) + ' Q' + cx + ' ' + (top - 12) + ' ' + (cx - faceW) + ' ' + (top + 6) + ' Z" fill="' + hair + '"/>');
  if (a.hairStyle === 'braid' && !bald) s.push('<path d="M' + (cx + faceW - 2) + ' ' + (top + 40) + ' q10 30 2 60" stroke="' + hair + '" stroke-width="7" fill="none" stroke-linecap="round"/>');
  if (a.hairStyle === 'bun' && !bald) s.push('<circle cx="' + cx + '" cy="' + (top - 8) + '" r="9" fill="' + hair + '"/>');
  if (a.hairStyle === 'tail' && !bald) s.push('<path d="M' + (cx - faceW - 4) + ' ' + (top + 26) + ' q-14 30 -6 56" stroke="' + hair + '" stroke-width="8" fill="none" stroke-linecap="round"/>');
  s.push('<circle cx="' + (cx - 10) + '" cy="' + (top + 28) + '" r="3" fill="' + eye + '"/><circle cx="' + (cx + 10) + '" cy="' + (top + 28) + '" r="3" fill="' + eye + '"/>');
  s.push('<path d="M' + (cx - 7) + ' ' + (top + 46) + ' Q' + cx + ' ' + (top + 49) + ' ' + (cx + 7) + ' ' + (top + 46) + '" stroke="#7a3b33" stroke-width="1.6" fill="none"/>');
  if (a.face === 'beard') s.push('<path d="M' + (cx - faceW + 4) + ' ' + (top + 36) + ' Q' + cx + ' ' + (top + 76) + ' ' + (cx + faceW - 4) + ' ' + (top + 36) + ' Q' + cx + ' ' + (top + 56) + ' ' + (cx - faceW + 4) + ' ' + (top + 36) + ' Z" fill="' + hair + '" opacity=".9"/>');
  if (a.face === 'stubble') s.push('<path d="M' + (cx - faceW + 6) + ' ' + (top + 40) + ' Q' + cx + ' ' + (top + 66) + ' ' + (cx + faceW - 6) + ' ' + (top + 40) + '" stroke="' + hair + '" stroke-width="5" opacity=".35" fill="none"/>');
  if (a.face === 'freckles') s.push('<g fill="#9a5a33" opacity=".7"><circle cx="' + (cx - 13) + '" cy="' + (top + 36) + '" r="1"/><circle cx="' + (cx - 9) + '" cy="' + (top + 38) + '" r="1"/><circle cx="' + (cx + 12) + '" cy="' + (top + 36) + '" r="1"/><circle cx="' + (cx + 8) + '" cy="' + (top + 38) + '" r="1"/></g>');
  if (a.marks === 'scar_face') s.push('<path d="M' + (cx + 12) + ' ' + (top + 22) + ' L' + (cx + 16) + ' ' + (top + 44) + '" stroke="#a8554a" stroke-width="2"/>');
  if (a.marks === 'scar_brow') s.push('<path d="M' + (cx - 14) + ' ' + (top + 16) + ' L' + (cx - 6) + ' ' + (top + 34) + '" stroke="#a8554a" stroke-width="2"/>');
  if (a.marks === 'burns') s.push('<path d="M' + (cx - faceW + 2) + ' ' + (top + 34) + ' q6 10 2 20 q8 -4 10 -14 Z" fill="#a0604a" opacity=".55"/>');
  if (a.marks === 'brand') s.push('<text x="' + (cx + 8) + '" y="' + (top + 40) + '" font-size="9" fill="#6b2a22">Ж</text>');
  if (a.marks === 'tattoo_face') s.push('<path d="M' + (cx - 18) + ' ' + (top + 30) + ' l4 3 l-4 3 M' + (cx - 20) + ' ' + (top + 33) + ' l8 0" stroke="#2b3a55" stroke-width="1.3" fill="none"/>');
  if (a.marks === 'tattoo_neck') s.push('<path d="M' + (cx - 6) + ' ' + (top + 62) + ' q6 4 12 0" stroke="#2b3a55" stroke-width="1.6" fill="none"/>');
  if (a.marks === 'tattoo_arm') s.push('<path d="M' + (cx + w - 2) + ' ' + (top + 130) + ' q6 8 0 16 q-6 8 0 16" stroke="#2b3a55" stroke-width="2" fill="none"/>');
  s.push('</svg>');
  return s.join('');
};

// a1xz_portrait: v0.5.7 layered illustrated 2D portrait (procedural SVG, offline, head and shoulders, adults only, non-sexual).
// Same renderer everywhere (editor, sheet, header): G.AP.svg(c, { size }) — every editor option changes the picture.
G.AP.FIELDS.forEach(function (f) { if (f.k === 'hairStyle' && !f.opts.some(function (o) { return o[0] === 'curly'; })) f.opts.push(['curly', 'кудри']); if (f.k === 'face' && !f.opts.some(function (o) { return o[0] === 'moustache'; })) f.opts.push(['moustache', 'усы']); });
G.AP._n = 0;
G.AP.hex = function (h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
G.AP.rgb = function (a) { return '#' + a.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); };
G.AP.mix = function (a, b, t) { var x = G.AP.hex(a), y = G.AP.hex(b); return G.AP.rgb([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); };
G.AP.lt = function (c, t) { return G.AP.mix(c, '#ffffff', t); };
G.AP.dk = function (c, t) { return G.AP.mix(c, '#000000', t); };
G.AP.CLASS_TINT = { fighter: '#5a2a1e', rogue: '#1e2a24', wizard: '#24224a', cleric: '#4a3a1a', ranger: '#203a22', warlock: '#3a1a36' };
G.AP.armorKind = function (c) {
  if (c.outfit && c.outfit.base) return c.outfit.base;
  var it = (c.inv || []).filter(function (i) { var d = G.R.ITEMS[i.id]; return i.eq && d && d.kind === 'armor'; })[0], id = it ? it.id : '';
  if (/plate|splint|breastplate/.test(id)) return 'plate'; if (/chain|scale|ring_mail/.test(id)) return 'chain'; if (/leather|studded|hide/.test(id)) return 'leather';
  return ({ wizard: 'robe', warlock: 'robe', cleric: 'robe' })[c.cls] || 'tunic';
};
G.AP.svg = function (c, opts) {
  opts = opts || {}; var a = G.AP.norm(c.look, G.GN.of(c)), g = G.GN.of(c), C = G.AP.COLORS, race = c.race || 'human', P = 'ap' + (++G.AP._n) + '_';
  var mix = G.AP.mix, lt = G.AP.lt, dk = G.AP.dk, n = function (v) { return Math.round(v * 10) / 10; };
  var fem = g === 'f', neu = g === 'n', age = a.age || 28;
  var skin = C.skin[a.skin] || '#e6c4a6'; if (race === 'tiefling') skin = mix(skin, '#b0473f', 0.38); if (race === 'halforc') skin = mix(skin, '#7a9068', 0.46); if (race === 'dragonborn') skin = mix(skin, G.AP.SCALE[c.ancestry || 'red'] || '#a8352c', 0.85);
  var noHair = a.hairLen === 'bald' || a.hairColor === 'shaved' || race === 'dragonborn', hair = C.hairColor[a.hairColor] || '#4a3322'; if (a.hairColor === 'shaved') hair = '#3a2a20';
  if (age >= 55 && a.hairColor !== 'white' && a.hairColor !== 'grey') hair = mix(hair, '#a9a7a2', 0.35);
  var eye = C.eyes[a.eyes] || '#8a9099', tint = G.AP.CLASS_TINT[c.cls] || '#3a2a22';
  var hx = c.hx || {}; if (hx.skin) skin = hx.skin; if (hx.hair) hair = hx.hair; if (hx.eye) eye = hx.eye; if (hx.tint) tint = hx.tint;
  var hs = { short: 7, mid: 0, tall: -7 }[a.height] || 0, cx = 100, cy = 108 + hs;
  var fw = { sharp: 28, gaunt: 27, broad: 34, soft: 31 }[a.face] || 30; if (fem) fw -= 2; if (race === 'dwarf') fw += 4; if (race === 'halforc') fw += 3; if (race === 'halfling') fw += 1; if (race === 'gnome') fw += 3; if (race === 'dragonborn') fw += 2; if (a.body === 'full') fw += 2; if (a.body === 'thin') fw -= 1;
  var jw = fw * ({ broad: 0.98, sharp: 0.8, gaunt: 0.84, soft: 0.9 }[a.face] || 0.9) * (fem ? 0.9 : 1) * (race === 'halforc' || race === 'dwarf' ? 1.06 : 1), cw = fw * (fem ? 0.27 : a.face === 'broad' ? 0.5 : 0.38);
  var chin = cy + (fem ? 43 : 46) + (race === 'halfling' || race === 'gnome' ? -3 : 0), top = cy - 54;
  var sw = ({ thin: 56, lean: 62, avg: 68, strong: 76, muscular: 82, full: 84 }[a.body] || 68) * (fem ? 0.9 : neu ? 0.95 : 1) * (race === 'dwarf' ? 1.1 : race === 'halfling' ? 0.9 : race === 'gnome' ? 0.84 : race === 'dragonborn' ? 1.08 : 1);
  var neckW = (fem ? 12 : 15) + ({ strong: 3, muscular: 5, full: 4, thin: -2 }[a.body] || 0);
  var S = [], D = [];
  // ---- defs
  D.push('<radialGradient id="' + P + 'bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="' + lt(tint, 0.18) + '"/><stop offset=".55" stop-color="' + tint + '"/><stop offset="1" stop-color="#07050a"/></radialGradient>');
  D.push('<radialGradient id="' + P + 'vg" cx="50%" cy="45%" r="70%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>');
  D.push('<radialGradient id="' + P + 'sk" cx="38%" cy="32%" r="78%"><stop offset="0" stop-color="' + lt(skin, 0.16) + '"/><stop offset=".55" stop-color="' + skin + '"/><stop offset="1" stop-color="' + dk(skin, 0.32) + '"/></radialGradient>');
  D.push('<linearGradient id="' + P + 'nk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + dk(skin, 0.38) + '"/><stop offset=".45" stop-color="' + dk(skin, 0.12) + '"/><stop offset="1" stop-color="' + skin + '"/></linearGradient>');
  D.push('<linearGradient id="' + P + 'hr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + lt(hair, 0.22) + '"/><stop offset=".45" stop-color="' + hair + '"/><stop offset="1" stop-color="' + dk(hair, 0.45) + '"/></linearGradient>');
  D.push('<radialGradient id="' + P + 'ir" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="' + lt(eye, 0.35) + '"/><stop offset=".7" stop-color="' + eye + '"/><stop offset="1" stop-color="' + dk(eye, 0.5) + '"/></radialGradient>');
  D.push('<filter id="' + P + 'bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>');
  D.push('<pattern id="' + P + 'st" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><circle cx=".7" cy=".7" r=".45" fill="' + dk(hair, 0.2) + '"/><circle cx="1.9" cy="1.7" r=".38" fill="' + dk(hair, 0.2) + '"/></pattern>');
  D.push('<pattern id="' + P + 'ch" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 2 q1.25 -2 2.5 0 q1.25 -2 2.5 0" stroke="#c9ccd1" stroke-width=".7" fill="none" opacity=".7"/></pattern>');
  var facePath = 'M' + n(cx - fw) + ' ' + n(cy - 10) + ' C' + n(cx - fw - 1) + ' ' + n(cy + 8) + ' ' + n(cx - jw) + ' ' + n(cy + 20) + ' ' + n(cx - jw + 3) + ' ' + n(cy + 28) + ' C' + n(cx - cw - 6) + ' ' + n(chin - 4) + ' ' + n(cx - cw) + ' ' + n(chin) + ' ' + cx + ' ' + n(chin) +
    ' C' + n(cx + cw) + ' ' + n(chin) + ' ' + n(cx + cw + 6) + ' ' + n(chin - 4) + ' ' + n(cx + jw - 3) + ' ' + n(cy + 28) + ' C' + n(cx + jw) + ' ' + n(cy + 20) + ' ' + n(cx + fw + 1) + ' ' + n(cy + 8) + ' ' + n(cx + fw) + ' ' + n(cy - 10) +
    ' C' + n(cx + fw + 2) + ' ' + n(top + 8) + ' ' + n(cx + fw * 0.6) + ' ' + n(top) + ' ' + cx + ' ' + n(top) + ' C' + n(cx - fw * 0.6) + ' ' + n(top) + ' ' + n(cx - fw - 2) + ' ' + n(top + 8) + ' ' + n(cx - fw) + ' ' + n(cy - 10) + ' Z';
  D.push('<clipPath id="' + P + 'fc"><path d="' + facePath + '"/></clipPath>');
  // ---- background + class sigil
  S.push('<rect width="200" height="260" rx="12" fill="url(#' + P + 'bg)"/>');
  S.push('<g opacity=".13" stroke="' + lt(tint, 0.6) + '" fill="none" stroke-width="1.2"><circle cx="100" cy="' + n(cy - 6) + '" r="78"/><circle cx="100" cy="' + n(cy - 6) + '" r="70" stroke-dasharray="2 5"/></g>');
  // ---- hair behind the head and shoulders
  var long = !noHair && a.hairLen === 'long', mid = !noHair && a.hairLen === 'mid', back = !noHair && (long || mid) && ['bun', 'tail', 'shaved'].indexOf(a.hairStyle) < 0;
  if (back) { var hb = long ? 226 : cy + 50, hwid = fw + (a.hairStyle === 'curly' ? 22 : a.hairStyle === 'messy' ? 16 : 12);
    S.push('<path d="M' + n(cx - hwid) + ' ' + n(hb) + ' C' + n(cx - hwid - 8) + ' ' + n(cy + 10) + ' ' + n(cx - fw - 12) + ' ' + n(top - 6) + ' ' + cx + ' ' + n(top - 9) + ' C' + n(cx + fw + 12) + ' ' + n(top - 6) + ' ' + n(cx + hwid + 8) + ' ' + n(cy + 10) + ' ' + n(cx + hwid) + ' ' + n(hb) + (a.hairStyle === 'curly' || a.hairStyle === 'messy' ? ' l-8 -6 l-6 7 l-7 -7 l-6 6' : '') + ' L' + n(cx + fw - 6) + ' ' + n(hb - 6) + ' L' + n(cx - fw + 6) + ' ' + n(hb - 6) + ' Z" fill="url(#' + P + 'hr)"/>');
    S.push('<path d="M' + n(cx - fw - 6) + ' ' + n(cy) + ' q-6 ' + (long ? 60 : 30) + ' -2 ' + (long ? 100 : 46) + '" stroke="' + dk(hair, 0.4) + '" stroke-width="1.2" fill="none" opacity=".6"/>'); }
  if (!noHair && a.hairStyle === 'tail') S.push('<path d="M' + n(cx + fw - 4) + ' ' + n(cy - 30) + ' C' + n(cx + fw + 26) + ' ' + n(cy - 20) + ' ' + n(cx + fw + 22) + ' ' + n(cy + 40) + ' ' + n(cx + fw + 8) + ' ' + n(long ? 210 : cy + 70) + ' C' + n(cx + fw + 4) + ' ' + n(cy + 30) + ' ' + n(cx + fw + 2) + ' ' + n(cy - 6) + ' ' + n(cx + fw - 8) + ' ' + n(cy - 18) + ' Z" fill="url(#' + P + 'hr)"/>');
  // ---- shoulders + clothing
  var shY = cy + 66, ak = G.AP.armorKind(c), cloth = { robe: mix(tint, '#2a2030', 0.3), tunic: '#4a3a2c', leather: '#5a3b24', chain: '#5d6168', plate: '#7b8088' }[ak]; if (c.outfit && c.outfit.cloth) cloth = c.outfit.cloth;
  var X = { P: P, cx: cx, cy: cy, fw: fw, sw: sw, neckW: neckW, shY: shY, top: top, cloth: cloth, acc: c.outfit && c.outfit.acc, skin: skin, hair: hair, fem: fem, race: race, ex: fw * 0.42, ey: cy - 2 };
  D.push('<linearGradient id="' + P + 'cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + lt(cloth, 0.12) + '"/><stop offset="1" stop-color="' + dk(cloth, 0.55) + '"/></linearGradient>');
  var body = 'M' + n(cx - sw - 18) + ' 262 C' + n(cx - sw - 14) + ' ' + n(shY + 26) + ' ' + n(cx - sw + 4) + ' ' + n(shY + 2) + ' ' + n(cx - neckW - 10) + ' ' + n(shY - 4) + ' L' + n(cx + neckW + 10) + ' ' + n(shY - 4) + ' C' + n(cx + sw - 4) + ' ' + n(shY + 2) + ' ' + n(cx + sw + 14) + ' ' + n(shY + 26) + ' ' + n(cx + sw + 18) + ' 262 Z';
  // neck
  S.push('<path d="M' + n(cx - neckW) + ' ' + n(cy + 24) + ' L' + n(cx - neckW - 2) + ' ' + n(shY + 4) + ' L' + n(cx + neckW + 2) + ' ' + n(shY + 4) + ' L' + n(cx + neckW) + ' ' + n(cy + 24) + ' Z" fill="url(#' + P + 'nk)"/>');
  if (!fem && !neu && race !== 'halfling') S.push('<path d="M' + (cx - 2) + ' ' + n(cy + 52) + ' q2 4 4 0" stroke="' + dk(skin, 0.3) + '" stroke-width="1" fill="none" opacity=".6"/>');
  if (a.marks === 'tattoo_neck') S.push('<g stroke="#26344f" stroke-width="1.4" fill="none" opacity=".85"><path d="M' + n(cx - neckW + 2) + ' ' + n(cy + 50) + ' q' + neckW + ' 10 ' + n(2 * neckW - 4) + ' 0"/><path d="M' + n(cx - 4) + ' ' + n(cy + 55) + ' l4 6 l4 -6 M' + cx + ' ' + n(cy + 61) + ' l0 5"/><circle cx="' + n(cx - neckW + 4) + '" cy="' + n(cy + 47) + '" r="1.4"/><circle cx="' + n(cx + neckW - 4) + '" cy="' + n(cy + 47) + '" r="1.4"/></g>');
  if (a.marks === 'tattoo_arm') S.push('<g stroke="#26344f" stroke-width="1.5" fill="none" opacity=".85"><path d="M' + n(cx - neckW - 1) + ' ' + n(cy + 34) + ' q-4 12 -2 22 q-8 2 -14 8"/><path d="M' + n(cx - neckW - 4) + ' ' + n(cy + 42) + ' l-5 -2 M' + n(cx - neckW - 4) + ' ' + n(cy + 50) + ' l-6 1"/></g>');
  S.push('<path d="' + body + '" fill="url(#' + P + 'cl)" stroke="' + dk(cloth, 0.5) + '" stroke-width="1"/>');
  if (ak === 'chain') S.push('<path d="' + body + '" fill="url(#' + P + 'ch)"/><path d="M' + n(cx - neckW - 10) + ' ' + n(shY - 3) + ' q' + n(neckW + 10) + ' 14 ' + n(2 * neckW + 20) + ' 0" stroke="#3b3e44" stroke-width="5" fill="none"/>');
  if (ak === 'plate') S.push('<path d="M' + n(cx - neckW - 12) + ' ' + n(shY - 4) + ' C' + n(cx - 8) + ' ' + n(shY + 16) + ' ' + n(cx + 8) + ' ' + n(shY + 16) + ' ' + n(cx + neckW + 12) + ' ' + n(shY - 4) + ' L' + n(cx + neckW + 16) + ' ' + n(shY + 6) + ' C' + n(cx + 8) + ' ' + n(shY + 28) + ' ' + n(cx - 8) + ' ' + n(shY + 28) + ' ' + n(cx - neckW - 16) + ' ' + n(shY + 6) + ' Z" fill="' + lt(cloth, 0.2) + '" stroke="#30333a"/><path d="M' + n(cx - sw - 4) + ' ' + n(shY + 30) + ' q' + n(sw * 0.4) + ' -26 ' + n(sw * 0.75) + ' -22" stroke="' + lt(cloth, 0.45) + '" stroke-width="2" fill="none" opacity=".7"/><path d="M' + n(cx + sw + 4) + ' ' + n(shY + 30) + ' q' + n(-sw * 0.4) + ' -26 ' + n(-sw * 0.75) + ' -22" stroke="' + lt(cloth, 0.45) + '" stroke-width="2" fill="none" opacity=".7"/>');
  if (ak === 'leather') S.push('<path d="M' + n(cx - neckW - 8) + ' ' + n(shY - 3) + ' L' + cx + ' ' + n(shY + 28) + ' L' + n(cx + neckW + 8) + ' ' + n(shY - 3) + '" stroke="' + dk(cloth, 0.45) + '" stroke-width="3" fill="' + dk(skin, 0.1) + '"/><g stroke="#c9a65a" stroke-width=".9"><path d="M' + (cx - 5) + ' ' + n(shY + 8) + ' l10 4 M' + (cx + 5) + ' ' + n(shY + 8) + ' l-10 4 M' + (cx - 3) + ' ' + n(shY + 16) + ' l6 3 M' + (cx + 3) + ' ' + n(shY + 16) + ' l-6 3"/></g><g fill="#8a6a3a"><circle cx="' + n(cx - sw * 0.55) + '" cy="' + n(shY + 22) + '" r="1.6"/><circle cx="' + n(cx + sw * 0.55) + '" cy="' + n(shY + 22) + '" r="1.6"/></g>');
  if (ak === 'robe') S.push('<path d="M' + n(cx - neckW - 9) + ' ' + n(shY - 4) + ' L' + cx + ' ' + n(shY + 40) + ' L' + n(cx + neckW + 9) + ' ' + n(shY - 4) + '" stroke="#c9a65a" stroke-width="2.5" fill="' + dk(skin, 0.15) + '"/><path d="M' + n(cx - neckW - 5) + ' ' + n(shY - 3) + ' L' + cx + ' ' + n(shY + 34) + ' L' + n(cx + neckW + 5) + ' ' + n(shY - 3) + '" stroke="' + dk(cloth, 0.4) + '" stroke-width="1" fill="none"/>' + (c.cls === 'cleric' ? '<circle cx="' + cx + '" cy="' + n(shY + 46) + '" r="5" fill="none" stroke="#e0c070" stroke-width="1.6"/><path d="M' + cx + ' ' + n(shY + 41) + ' v10 M' + (cx - 5) + ' ' + n(shY + 46) + ' h10" stroke="#e0c070" stroke-width="1.2"/>' : ''));
  if (ak === 'tunic') S.push('<path d="M' + n(cx - neckW - 6) + ' ' + n(shY - 3) + ' Q' + cx + ' ' + n(shY + 16) + ' ' + n(cx + neckW + 6) + ' ' + n(shY - 3) + '" stroke="' + dk(cloth, 0.5) + '" stroke-width="3" fill="' + dk(skin, 0.1) + '"/>');
  if (c.cls === 'rogue' || c.cls === 'ranger') S.push('<path d="M' + n(cx - sw - 6) + ' ' + n(shY + 20) + ' C' + n(cx - neckW - 30) + ' ' + n(shY - 18) + ' ' + n(cx + neckW + 30) + ' ' + n(shY - 18) + ' ' + n(cx + sw + 6) + ' ' + n(shY + 20) + ' L' + n(cx + sw - 6) + ' ' + n(shY + 26) + ' C' + n(cx + neckW + 20) + ' ' + n(shY + 2) + ' ' + n(cx - neckW - 20) + ' ' + n(shY + 2) + ' ' + n(cx - sw + 6) + ' ' + n(shY + 26) + ' Z" fill="' + (c.cls === 'rogue' ? '#1d1d22' : '#2c3a24') + '" opacity=".92"/>');
  if (c.outfit && G.NP) S.push(G.NP.body(c.outfit.kind, X));
  // ---- ears
  var earL = function (sx) { var x = cx + sx * (fw - 1), y = cy - 4;
    if (race === 'dragonborn') return ''; if (race === 'elf') return '<path d="M' + n(x) + ' ' + n(y + 14) + ' C' + n(x + sx * 8) + ' ' + n(y + 12) + ' ' + n(x + sx * 14) + ' ' + n(y - 8) + ' ' + n(x + sx * 20) + ' ' + n(y - 24) + ' C' + n(x + sx * 10) + ' ' + n(y - 12) + ' ' + n(x + sx * 4) + ' ' + n(y - 6) + ' ' + n(x) + ' ' + n(y - 4) + ' Z" fill="url(#' + P + 'sk)" stroke="' + dk(skin, 0.35) + '" stroke-width=".8"/><path d="M' + n(x + sx * 2) + ' ' + n(y + 8) + ' C' + n(x + sx * 8) + ' ' + n(y + 4) + ' ' + n(x + sx * 11) + ' ' + n(y - 8) + ' ' + n(x + sx * 15) + ' ' + n(y - 17) + '" stroke="' + dk(skin, 0.3) + '" stroke-width="1" fill="none"/>';
    var pt = race === 'halforc' || race === 'tiefling' || race === 'halfling' || race === 'halfelf' || race === 'gnome', big = race === 'dwarf' ? 1.2 : race === 'gnome' ? 1.15 : race === 'halfelf' ? 1.1 : race === 'halfling' ? 0.9 : 1;
    return '<path d="M' + n(x) + ' ' + n(y + 15 * big) + ' C' + n(x + sx * 9 * big) + ' ' + n(y + 16 * big) + ' ' + n(x + sx * (pt ? 11 : 9) * big) + ' ' + n(y - (pt ? 10 : 4) * big) + ' ' + n(x + sx * (pt ? 8 : 5) * big) + ' ' + n(y - (pt ? 9 : 7) * big) + ' C' + n(x + sx * 3) + ' ' + n(y - 8) + ' ' + n(x) + ' ' + n(y - 4) + ' ' + n(x) + ' ' + n(y - 2) + ' Z" fill="url(#' + P + 'sk)" stroke="' + dk(skin, 0.35) + '" stroke-width=".8"/><path d="M' + n(x + sx * 2) + ' ' + n(y + 9) + ' q' + n(sx * 5) + ' -2 ' + n(sx * 4) + ' -11" stroke="' + dk(skin, 0.3) + '" stroke-width="1" fill="none"/>'; };
  var earsHidden = !noHair && (long || mid) && (a.hairStyle === 'loose' || a.hairStyle === 'curly') && race !== 'elf' && race !== 'halfelf' && race !== 'gnome';
  if (!earsHidden) S.push(earL(-1), earL(1));
  // ---- face
  S.push('<path d="' + facePath + '" fill="url(#' + P + 'sk)" stroke="' + dk(skin, 0.45) + '" stroke-width="1"/>');
  S.push('<g clip-path="url(#' + P + 'fc)">');
  S.push('<ellipse cx="' + n(cx + fw * 0.55) + '" cy="' + n(cy + 6) + '" rx="' + n(fw * 0.5) + '" ry="34" fill="' + dk(skin, 0.4) + '" opacity=".28" filter="url(#' + P + 'bl)"/>');
  S.push('<ellipse cx="' + cx + '" cy="' + n(chin + 4) + '" rx="' + n(cw + 10) + '" ry="7" fill="' + dk(skin, 0.4) + '" opacity=".25" filter="url(#' + P + 'bl)"/>');
  S.push('<ellipse cx="' + n(cx - 6) + '" cy="' + n(cy - 30) + '" rx="' + n(fw * 0.5) + '" ry="9" fill="' + lt(skin, 0.35) + '" opacity=".35" filter="url(#' + P + 'bl)"/>');
  var blush = fem ? 0.3 : 0.16; S.push('<ellipse cx="' + n(cx - fw * 0.55) + '" cy="' + n(cy + 12) + '" rx="7" ry="4.5" fill="#c4525a" opacity="' + blush + '" filter="url(#' + P + 'bl)"/><ellipse cx="' + n(cx + fw * 0.55) + '" cy="' + n(cy + 12) + '" rx="7" ry="4.5" fill="#c4525a" opacity="' + blush + '" filter="url(#' + P + 'bl)"/>');
  if (a.face === 'gaunt' || a.face === 'sharp') S.push('<path d="M' + n(cx - fw + 4) + ' ' + n(cy + 6) + ' q6 12 10 22 M' + n(cx + fw - 4) + ' ' + n(cy + 6) + ' q-6 12 -10 22" stroke="' + dk(skin, 0.45) + '" stroke-width="' + (a.face === 'gaunt' ? 6 : 3.5) + '" opacity=".3" fill="none" filter="url(#' + P + 'bl)"/>');
  if (a.body === 'full') S.push('<path d="M' + n(cx - cw - 8) + ' ' + n(chin - 2) + ' q' + n(cw + 8) + ' 8 ' + n(2 * cw + 16) + ' 0" stroke="' + dk(skin, 0.3) + '" stroke-width="1" fill="none" opacity=".5"/>');
  // stubble / beard shadow
  if (a.face === 'stubble' || (a.face === 'beard' && noHair === false) || a.face === 'beard') S.push('<path d="M' + n(cx - jw + 2) + ' ' + n(cy + 12) + ' C' + n(cx - jw + 4) + ' ' + n(chin + 4) + ' ' + n(cx + jw - 4) + ' ' + n(chin + 4) + ' ' + n(cx + jw - 2) + ' ' + n(cy + 12) + ' L' + n(cx + 10) + ' ' + n(cy + 22) + ' Q' + cx + ' ' + n(cy + 18) + ' ' + n(cx - 10) + ' ' + n(cy + 22) + ' Z" fill="url(#' + P + 'st)" opacity="' + (a.face === 'stubble' ? 0.75 : 0.5) + '"/>');
  // freckles
  if (a.face === 'freckles') { var fr = G.makeRng(7 + (c.name || '').length), fs = []; for (var i = 0; i < 26; i++) { var sx2 = fr() < 0.5 ? -1 : 1; fs.push('<circle cx="' + n(cx + sx2 * (4 + fr() * fw * 0.6)) + '" cy="' + n(cy + 4 + fr() * 12) + '" r="' + n(0.5 + fr() * 0.6) + '"/>'); } S.push('<g fill="#8a4a2a" opacity=".55">' + fs.join('') + '</g>'); }
  // age: youthful glow under 26, first lines from 30, deeper from 40 / 55
  if (age < 26) S.push('<ellipse cx="' + n(cx - fw * 0.35) + '" cy="' + n(cy + 4) + '" rx="8" ry="5" fill="#fff" opacity="' + n((26 - age) / 30) + '" filter="url(#' + P + 'bl)"/>');
  if (age >= 30 && age < 40) S.push('<path d="M' + n(cx - 8) + ' ' + n(cy + 12) + ' q-5 6 -4 14 M' + n(cx + 8) + ' ' + n(cy + 12) + ' q5 6 4 14" stroke="' + dk(skin, 0.3) + '" stroke-width=".7" fill="none" opacity="' + n((age - 28) / 30) + '"/>');
  if (age >= 40) S.push('<g stroke="' + dk(skin, 0.38) + '" fill="none" stroke-width=".8" opacity="' + (age >= 60 ? 0.75 : 0.45) + '"><path d="M' + n(cx - 14) + ' ' + n(cy - 26) + ' q14 -3 28 0"/><path d="M' + n(cx - 8) + ' ' + n(cy + 12) + ' q-5 6 -4 14 M' + n(cx + 8) + ' ' + n(cy + 12) + ' q5 6 4 14"/>' + (age >= 55 ? '<path d="M' + n(cx - 12) + ' ' + n(cy - 31) + ' q12 -3 24 0"/><path d="M' + n(cx - fw * 0.75) + ' ' + n(cy - 1) + ' l-4 -2 M' + n(cx - fw * 0.75) + ' ' + n(cy + 2) + ' l-4 1 M' + n(cx + fw * 0.75) + ' ' + n(cy - 1) + ' l4 -2 M' + n(cx + fw * 0.75) + ' ' + n(cy + 2) + ' l4 1"/><path d="M' + n(cx - 9) + ' ' + n(cy + 4) + ' q-3 3 -6 2 M' + n(cx + 9) + ' ' + n(cy + 4) + ' q3 3 6 2"/>' : '') + '</g>');
  S.push('</g>');
  // ---- eyes
  var ex = fw * 0.42, ey = cy - 2, ew = fem ? 7 : 6.4, eh = fem ? 3.6 : 3.1, slant = race === 'elf' ? 1.6 : race === 'tiefling' ? 1 : 0;
  var eyeG = function (sx) { var x = cx + sx * ex; var lid = 'M' + n(x - ew) + ' ' + n(ey + (sx < 0 ? slant : 0)) + ' Q' + n(x) + ' ' + n(ey - eh * 1.9) + ' ' + n(x + ew) + ' ' + n(ey + (sx > 0 ? slant : 0)) + ' Q' + n(x) + ' ' + n(ey + eh * 1.5) + ' ' + n(x - ew) + ' ' + n(ey + (sx < 0 ? slant : 0)) + ' Z';
    var r = '<ellipse cx="' + n(x) + '" cy="' + n(ey - 1) + '" rx="' + n(ew + 3) + '" ry="' + n(eh + 3) + '" fill="' + dk(skin, 0.35) + '" opacity=".3" filter="url(#' + P + 'bl)"/>';
    var ewh = race === 'tiefling' ? '#e9d36b' : '#efe8dc'; r += '<path d="' + lid + '" fill="' + ewh + '"/>';
    r += '<clipPath id="' + P + 'e' + sx + '"><path d="' + lid + '"/></clipPath><g clip-path="url(#' + P + 'e' + sx + ')"><circle cx="' + n(x + sx * 0.3) + '" cy="' + n(ey) + '" r="' + n(eh * 1.15) + '" fill="url(#' + P + 'ir)"/>' + (race === 'tiefling' ? '<ellipse cx="' + n(x + sx * 0.3) + '" cy="' + n(ey) + '" rx=".8" ry="' + n(eh) + '" fill="#120808"/>' : '<circle cx="' + n(x + sx * 0.3) + '" cy="' + n(ey) + '" r="' + n(eh * 0.5) + '" fill="#0d0a08"/>') + '<path d="M' + n(x - ew) + ' ' + n(ey - eh) + ' h' + n(2 * ew) + ' v' + n(eh * 0.6) + ' h' + n(-2 * ew) + ' Z" fill="#000" opacity=".18"/></g>';
    r += '<circle cx="' + n(x + sx * 0.3 - 1.1) + '" cy="' + n(ey - 1.2) + '" r="1" fill="#fff" opacity=".9"/>';
    r += '<path d="M' + n(x - ew - 0.5) + ' ' + n(ey + (sx < 0 ? slant : 0)) + ' Q' + n(x) + ' ' + n(ey - eh * 2) + ' ' + n(x + ew + 0.5) + ' ' + n(ey + (sx > 0 ? slant : 0)) + '" stroke="#1d130e" stroke-width="' + (fem ? 1.7 : 1.3) + '" fill="none" stroke-linecap="round"/>';
    r += '<path d="M' + n(x - ew * 0.7) + ' ' + n(ey + eh * 1.1) + ' Q' + n(x) + ' ' + n(ey + eh * 1.6) + ' ' + n(x + ew * 0.7) + ' ' + n(ey + eh * 1.1) + '" stroke="' + dk(skin, 0.4) + '" stroke-width=".7" fill="none"/>';
    r += '<path d="M' + n(x - ew * 0.8) + ' ' + n(ey - eh * 2.1) + ' Q' + n(x) + ' ' + n(ey - eh * 2.9) + ' ' + n(x + ew * 0.8) + ' ' + n(ey - eh * 2.1) + '" stroke="' + dk(skin, 0.35) + '" stroke-width=".6" fill="none" opacity=".7"/>';
    if (fem) { var ox = x + sx * ew; r += '<path d="M' + n(ox) + ' ' + n(ey + (slant && sx > 0 ? slant : 0)) + ' l' + n(sx * 2.4) + ' -2 M' + n(ox - sx * 2) + ' ' + n(ey - eh * 1.1) + ' l' + n(sx * 2) + ' -2" stroke="#1d130e" stroke-width=".9"/>'; }
    return r; };
  S.push(eyeG(-1), eyeG(1));
  // ---- brows
  var bc = noHair ? dk(skin, 0.5) : dk(hair, a.hairColor === 'white' || a.hairColor === 'blond' || a.hairColor === 'grey' ? 0.15 : 0.1), bth = fem ? 2 : race === 'dwarf' || race === 'halforc' ? 3.8 : 3, bang = a.face === 'sharp' || race === 'elf' ? 3 : 1.4;
  var brow = function (sx) { var x0 = cx + sx * (ex - ew - 1.5), x1 = cx + sx * (ex + ew + 3), y = cy - 11; return '<path d="M' + n(x0) + ' ' + n(y + 1) + ' Q' + n(cx + sx * ex) + ' ' + n(y - 3 - (fem ? 1.5 : 0)) + ' ' + n(x1) + ' ' + n(y + bang - 1) + '" stroke="' + bc + '" stroke-width="' + bth + '" fill="none" stroke-linecap="round"/>'; };
  S.push(brow(-1), brow(1));
  if (a.marks === 'scar_brow') S.push('<path d="M' + n(cx - ex - 2) + ' ' + n(cy - 20) + ' L' + n(cx - ex + 3) + ' ' + n(cy + 6) + '" stroke="' + skin + '" stroke-width="3"/><path d="M' + n(cx - ex - 2) + ' ' + n(cy - 20) + ' L' + n(cx - ex + 3) + ' ' + n(cy + 6) + '" stroke="#b8665c" stroke-width="1.4"/><path d="M' + n(cx - ex - 3) + ' ' + n(cy - 14) + ' l4 1 M' + n(cx - ex - 1) + ' ' + n(cy - 7) + ' l4 1" stroke="#9a4a42" stroke-width=".7"/>');
  // ---- nose
  var nw = race === 'halforc' ? 7 : race === 'dwarf' || race === 'gnome' ? 6.5 : fem ? 4.2 : 5, nl = race === 'dwarf' || race === 'gnome' ? 18 : race === 'halfling' ? 13 : 16, ny = cy + nl;
  S.push('<path d="M' + n(cx - 2) + ' ' + n(cy - 4) + ' C' + n(cx - 3) + ' ' + n(cy + 4) + ' ' + n(cx - nw + 1) + ' ' + n(ny - 4) + ' ' + n(cx - nw + 1) + ' ' + n(ny - 1) + '" stroke="' + dk(skin, 0.3) + '" stroke-width="1.1" fill="none" opacity=".7"/>');
  S.push('<path d="M' + n(cx - nw) + ' ' + n(ny) + ' Q' + n(cx - nw + 1) + ' ' + n(ny + 3) + ' ' + n(cx - 2.5) + ' ' + n(ny + 2) + ' Q' + cx + ' ' + n(ny + 4) + ' ' + n(cx + 2.5) + ' ' + n(ny + 2) + ' Q' + n(cx + nw - 1) + ' ' + n(ny + 3) + ' ' + n(cx + nw) + ' ' + n(ny) + '" stroke="' + dk(skin, 0.45) + '" stroke-width="1.2" fill="none"/>');
  S.push('<ellipse cx="' + n(cx + 0.5) + '" cy="' + n(ny - 2.5) + '" rx="2.2" ry="1.6" fill="' + lt(skin, 0.4) + '" opacity=".6"/><ellipse cx="' + n(cx + 4) + '" cy="' + n(cy + 6) + '" rx="1.6" ry="7" fill="' + dk(skin, 0.35) + '" opacity=".22" filter="url(#' + P + 'bl)"/>');
  // ---- mouth
  var my = cy + 27 + (race === 'halfling' ? -2 : 0), mw = fem ? 8.5 : 9.5, lip = fem ? mix(skin, '#9e3a44', 0.5) : mix(skin, '#8a4a44', 0.32), lh = fem ? 3.4 : 2.2;
  S.push('<path d="M' + n(cx - mw) + ' ' + n(my) + ' Q' + n(cx - mw * 0.4) + ' ' + n(my - lh - 0.5) + ' ' + cx + ' ' + n(my - lh * 0.55) + ' Q' + n(cx + mw * 0.4) + ' ' + n(my - lh - 0.5) + ' ' + n(cx + mw) + ' ' + n(my) + ' Q' + cx + ' ' + n(my + 0.8) + ' ' + n(cx - mw) + ' ' + n(my) + ' Z" fill="' + dk(lip, 0.1) + '"/>');
  S.push('<path d="M' + n(cx - mw + 1) + ' ' + n(my) + ' Q' + cx + ' ' + n(my + lh * 1.9) + ' ' + n(cx + mw - 1) + ' ' + n(my) + ' Q' + cx + ' ' + n(my + 0.8) + ' ' + n(cx - mw + 1) + ' ' + n(my) + ' Z" fill="' + lip + '"/>');
  S.push('<path d="M' + n(cx - mw) + ' ' + n(my) + ' Q' + cx + ' ' + n(my + 1.3) + ' ' + n(cx + mw) + ' ' + n(my) + '" stroke="' + dk(lip, 0.5) + '" stroke-width="1" fill="none"/><ellipse cx="' + n(cx + 1) + '" cy="' + n(my + lh * 0.9) + '" rx="3" ry=".9" fill="#fff" opacity=".22"/>');
  if (race === 'halforc') [-1, 1].forEach(function (s) { var tx = cx + s * (mw - 2.2); S.push('<path d="M' + n(tx - s * 2.4) + ' ' + n(my + 3.2) + ' C' + n(tx - s * 2.2) + ' ' + n(my - 3) + ' ' + n(tx + s * 0.2) + ' ' + n(my - 7.5) + ' ' + n(tx + s * 1.6) + ' ' + n(my - 9.5) + ' C' + n(tx + s * 2.2) + ' ' + n(my - 5.5) + ' ' + n(tx + s * 2.6) + ' ' + n(my - 1) + ' ' + n(tx + s * 2.4) + ' ' + n(my + 3.2) + ' Z" fill="#f1e8cf" stroke="#8a7d5e" stroke-width=".7"/><path d="M' + n(tx - s * 0.6) + ' ' + n(my + 2) + ' Q' + n(tx + s * 0.4) + ' ' + n(my - 4) + ' ' + n(tx + s * 1.3) + ' ' + n(my - 7.5) + '" stroke="#fffaf0" stroke-width=".8" fill="none" opacity=".8"/>'); }); // v0.6.1: prominent lower tusks
  // ---- facial hair
  if (a.face === 'beard' || a.face === 'moustache') { var bcol = noHair ? '#3a2a20' : hair;
    S.push('<path d="M' + n(cx - 11) + ' ' + n(my - 1) + ' C' + n(cx - 9) + ' ' + n(my - 7) + ' ' + n(cx - 3) + ' ' + n(my - 6) + ' ' + cx + ' ' + n(my - 4.5) + ' C' + n(cx + 3) + ' ' + n(my - 6) + ' ' + n(cx + 9) + ' ' + n(my - 7) + ' ' + n(cx + 11) + ' ' + n(my - 1) + (a.face === 'moustache' ? ' q2 6 3 9 q-4 -4 -6 -6 Q' + cx + ' ' + n(my - 3) + ' ' + n(cx - 8) + ' ' + n(my + 2) + ' q-2 2 -6 6 q1 -3 3 -9 Z' : ' Q' + cx + ' ' + n(my - 3) + ' ' + n(cx - 11) + ' ' + n(my - 1) + ' Z') + '" fill="' + dk(bcol, 0.08) + '"/>'); }
  if (a.face === 'beard') { var bl = race === 'dwarf' ? 46 : 18, bcol2 = noHair ? '#3a2a20' : hair;
    S.push('<path d="M' + n(cx - jw + 1) + ' ' + n(cy + 6) + ' C' + n(cx - jw) + ' ' + n(cy + 30) + ' ' + n(cx - cw - 10) + ' ' + n(chin + bl * 0.6) + ' ' + cx + ' ' + n(chin + bl) + ' C' + n(cx + cw + 10) + ' ' + n(chin + bl * 0.6) + ' ' + n(cx + jw) + ' ' + n(cy + 30) + ' ' + n(cx + jw - 1) + ' ' + n(cy + 6) + ' L' + n(cx + jw - 5) + ' ' + n(cy + 14) + ' Q' + n(cx + 12) + ' ' + n(my + 10) + ' ' + cx + ' ' + n(my + 5) + ' Q' + n(cx - 12) + ' ' + n(my + 10) + ' ' + n(cx - jw + 5) + ' ' + n(cy + 14) + ' Z" fill="url(#' + P + 'hr)"/>');
    var strands = []; for (var k = -4; k <= 4; k++) strands.push('M' + n(cx + k * 4) + ' ' + n(my + 7) + ' q' + n(k * 0.8) + ' ' + n(bl * 0.5) + ' ' + n(k * 0.4) + ' ' + n(chin + bl - my - 12));
    S.push('<path d="' + strands.join(' ') + '" stroke="' + lt(bcol2, 0.25) + '" stroke-width=".8" fill="none" opacity=".55"/>');
    if (race === 'dwarf') S.push('<rect x="' + (cx - 4) + '" y="' + n(chin + bl - 14) + '" width="8" height="5" rx="1" fill="#c9a65a"/>'); }
  // ---- marks
  if (a.marks === 'scar_face') S.push('<path d="M' + n(cx + fw * 0.35) + ' ' + n(cy + 2) + ' Q' + n(cx + fw * 0.55) + ' ' + n(cy + 16) + ' ' + n(cx + fw * 0.45) + ' ' + n(cy + 32) + '" stroke="#b8665c" stroke-width="1.8" fill="none"/><path d="M' + n(cx + fw * 0.4) + ' ' + n(cy + 10) + ' l4 -1 M' + n(cx + fw * 0.5) + ' ' + n(cy + 18) + ' l4 0 M' + n(cx + fw * 0.5) + ' ' + n(cy + 26) + ' l4 1" stroke="#9a4a42" stroke-width=".7"/>');
  if (a.marks === 'burns') S.push('<path d="M' + n(cx - fw + 1) + ' ' + n(cy + 2) + ' C' + n(cx - fw + 14) + ' ' + n(cy + 4) + ' ' + n(cx - fw + 16) + ' ' + n(cy + 22) + ' ' + n(cx - fw + 8) + ' ' + n(cy + 34) + ' C' + n(cx - fw + 2) + ' ' + n(cy + 28) + ' ' + n(cx - fw) + ' ' + n(cy + 16) + ' ' + n(cx - fw + 1) + ' ' + n(cy + 2) + ' Z" fill="#9e5a48" opacity=".55"/><g fill="#c48a74" opacity=".6"><circle cx="' + n(cx - fw + 7) + '" cy="' + n(cy + 12) + '" r="1.6"/><circle cx="' + n(cx - fw + 10) + '" cy="' + n(cy + 20) + '" r="1.2"/><circle cx="' + n(cx - fw + 5) + '" cy="' + n(cy + 24) + '" r="1"/></g>');
  if (a.marks === 'brand') S.push('<g transform="translate(' + n(cx + fw * 0.52) + ' ' + n(cy + 14) + ')"><circle r="5.5" fill="#8a3a2e" opacity=".35"/><path d="M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5 M0 -4 V4" stroke="#6b2a22" stroke-width="1.2"/></g>');
  if (a.marks === 'tattoo_face') S.push('<g stroke="#26344f" stroke-width="1.1" fill="none" opacity=".9"><path d="M' + n(cx - ex - 4) + ' ' + n(cy + 6) + ' l0 14 M' + n(cx - ex - 8) + ' ' + n(cy + 10) + ' l4 3 l4 -3 M' + n(cx - ex - 8) + ' ' + n(cy + 17) + ' l8 0"/><path d="M' + cx + ' ' + n(cy - 26) + ' l0 -10 M' + n(cx - 4) + ' ' + n(cy - 30) + ' l4 -3 l4 3"/></g>');
  // ---- front hair
  if (!noHair) {
    var hh = a.hairLen === 'short' ? 0 : 1, st = a.hairStyle, hp = [];
    if (st === 'shaved') { hp.push('<path d="M' + n(cx - fw - 1) + ' ' + n(cy - 12) + ' C' + n(cx - fw - 2) + ' ' + n(top + 4) + ' ' + n(cx - fw * 0.6) + ' ' + n(top - 2) + ' ' + cx + ' ' + n(top - 2) + ' C' + n(cx + fw * 0.6) + ' ' + n(top - 2) + ' ' + n(cx + fw + 2) + ' ' + n(top + 4) + ' ' + n(cx + fw + 1) + ' ' + n(cy - 12) + ' L' + n(cx + fw - 3) + ' ' + n(cy - 14) + ' Q' + cx + ' ' + n(cy - 30) + ' ' + n(cx - fw + 3) + ' ' + n(cy - 14) + ' Z" fill="url(#' + P + 'st)" opacity=".8"/>');
      hp.push('<path d="M' + n(cx - 10) + ' ' + n(cy - 30) + ' C' + n(cx - 12) + ' ' + n(top - 10) + ' ' + n(cx + 12) + ' ' + n(top - 10) + ' ' + n(cx + 10) + ' ' + n(cy - 30) + ' Q' + cx + ' ' + n(cy - 36) + ' ' + n(cx - 10) + ' ' + n(cy - 30) + ' Z" fill="url(#' + P + 'hr)"/>' + (hh ? '<path d="M' + (cx + 6) + ' ' + n(top - 4) + ' C' + (cx + 30) + ' ' + n(top) + ' ' + (cx + 34) + ' ' + n(cy + 10) + ' ' + (cx + 30) + ' ' + n(a.hairLen === 'long' ? cy + 70 : cy + 30) + '" stroke="url(#' + P + 'hr)" stroke-width="7" fill="none" stroke-linecap="round"/>' : '')); }
    else {
      var fringeY = cy - (st === 'tail' || st === 'bun' ? 30 : a.hairLen === 'short' ? 26 : 22), cap = 'M' + n(cx - fw - 4) + ' ' + n(cy - 2 + (hh ? 6 : -6)) + ' C' + n(cx - fw - 6) + ' ' + n(top - 4) + ' ' + n(cx - fw * 0.6) + ' ' + n(top - 10) + ' ' + cx + ' ' + n(top - 10) + ' C' + n(cx + fw * 0.6) + ' ' + n(top - 10) + ' ' + n(cx + fw + 6) + ' ' + n(top - 4) + ' ' + n(cx + fw + 4) + ' ' + n(cy - 2 + (hh ? 6 : -6));
      if (st === 'messy' || st === 'curly') { var jag = []; for (var j = 0; j <= 8; j++) { var tx = cx + fw + 2 - j * (2 * fw + 4) / 8, ty = fringeY + (j % 2 ? 6 : -2) + (st === 'curly' ? Math.sin(j) * 2 : 0); jag.push((st === 'curly' ? 'Q' + n(tx + (2 * fw + 4) / 16) + ' ' + n(ty + 7) + ' ' : 'L') + n(tx) + ' ' + n(ty)); } hp.push('<path d="' + cap + ' ' + jag.join(' ') + ' Z" fill="url(#' + P + 'hr)"/>'); }
      else if (st === 'loose' || st === 'braid') hp.push('<path d="' + cap + ' L' + n(cx + fw - 2) + ' ' + n(cy - 8) + ' C' + n(cx + fw - 6) + ' ' + n(fringeY - 2) + ' ' + n(cx + 6) + ' ' + n(fringeY - 10) + ' ' + n(cx - 6) + ' ' + n(fringeY - 8) + ' C' + n(cx - 16) + ' ' + n(fringeY + 4) + ' ' + n(cx - fw + 2) + ' ' + n(fringeY + 6) + ' ' + n(cx - fw + 1) + ' ' + n(cy - 6) + ' Z" fill="url(#' + P + 'hr)"/>');
      else hp.push('<path d="' + cap + ' L' + n(cx + fw - 1) + ' ' + n(cy - 14) + ' Q' + cx + ' ' + n(fringeY - 6) + ' ' + n(cx - fw + 1) + ' ' + n(cy - 14) + ' Z" fill="url(#' + P + 'hr)"/>');
      if (st === 'bun') hp.push('<ellipse cx="' + cx + '" cy="' + n(top - 12) + '" rx="13" ry="10" fill="url(#' + P + 'hr)"/><path d="M' + (cx - 12) + ' ' + n(top - 7) + ' q12 5 24 0" stroke="#7a3b2e" stroke-width="2" fill="none"/><path d="M' + (cx - 6) + ' ' + n(top - 18) + ' q6 -3 12 2" stroke="' + lt(hair, 0.35) + '" stroke-width="1.2" fill="none"/>');
      if (st === 'braid') { var by0 = cy + 6, byE = a.hairLen === 'long' ? 232 : a.hairLen === 'mid' ? cy + 78 : cy + 48, segs = []; for (var y = by0; y < byE; y += 9) segs.push('<ellipse cx="' + n(cx + fw + 1 - (y - by0) * 0.12) + '" cy="' + n(y) + '" rx="5.5" ry="5" fill="url(#' + P + 'hr)" stroke="' + dk(hair, 0.4) + '" stroke-width=".6"/>'); hp.push(segs.join('') + '<rect x="' + n(cx + fw - 3 - (byE - by0) * 0.12) + '" y="' + n(byE - 2) + '" width="8" height="4" rx="1" fill="#7a3b2e"/>'); }
      // side locks over the cheeks for loose / curly longer hair
      if ((st === 'loose' || st === 'curly' || st === 'messy') && hh) { var sl = a.hairLen === 'long' ? cy + 70 : cy + 34; hp.push('<path d="M' + n(cx - fw - 4) + ' ' + n(cy - 6) + ' C' + n(cx - fw + 2) + ' ' + n(cy + 10) + ' ' + n(cx - fw - 2) + ' ' + n(cy + 30) + ' ' + n(cx - fw - 10) + ' ' + n(sl) + ' L' + n(cx - fw - 16) + ' ' + n(sl - 6) + ' C' + n(cx - fw - 10) + ' ' + n(cy + 20) + ' ' + n(cx - fw - 10) + ' ' + n(cy) + ' ' + n(cx - fw - 4) + ' ' + n(cy - 10) + ' Z M' + n(cx + fw + 4) + ' ' + n(cy - 6) + ' C' + n(cx + fw - 2) + ' ' + n(cy + 10) + ' ' + n(cx + fw + 2) + ' ' + n(cy + 30) + ' ' + n(cx + fw + 10) + ' ' + n(sl) + ' L' + n(cx + fw + 16) + ' ' + n(sl - 6) + ' C' + n(cx + fw + 10) + ' ' + n(cy + 20) + ' ' + n(cx + fw + 10) + ' ' + n(cy) + ' ' + n(cx + fw + 4) + ' ' + n(cy - 10) + ' Z" fill="url(#' + P + 'hr)"/>'); }
      // highlights
      hp.push('<path d="M' + n(cx - fw * 0.7) + ' ' + n(top + 2) + ' Q' + n(cx - 4) + ' ' + n(top - 9) + ' ' + n(cx + fw * 0.5) + ' ' + n(top - 2) + '" stroke="' + lt(hair, 0.45) + '" stroke-width="2.4" fill="none" opacity=".55" stroke-linecap="round"/><path d="M' + n(cx - fw * 0.5) + ' ' + n(top + 7) + ' Q' + n(cx - 2) + ' ' + n(top - 2) + ' ' + n(cx + fw * 0.3) + ' ' + n(top + 3) + '" stroke="' + lt(hair, 0.3) + '" stroke-width="1.2" fill="none" opacity=".5"/>');
      if (st === 'curly') { var cr = []; for (var q = 0; q < 7; q++) cr.push('<circle cx="' + n(cx - fw + q * fw / 3) + '" cy="' + n(top + 2 + (q % 2) * 4) + '" r="4.5" fill="none" stroke="' + lt(hair, 0.3) + '" stroke-width="1" opacity=".5"/>'); hp.push(cr.join('')); }
    }
    S.push(hp.join(''));
  } else S.push('<ellipse cx="' + n(cx - 6) + '" cy="' + n(top + 10) + '" rx="' + n(fw * 0.5) + '" ry="7" fill="#fff" opacity=".18" filter="url(#' + P + 'bl)"/>');
  if (c.outfit && G.NP) S.push(G.NP.head(c.outfit.kind, X, c));
  // ---- tiefling horns
  if (race === 'tiefling') S.push('<defs><linearGradient id="' + P + 'hn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3a2420"/><stop offset="1" stop-color="#c9b9a0"/></linearGradient></defs><path d="M' + n(cx - fw * 0.55) + ' ' + n(top + 6) + ' C' + n(cx - fw - 6) + ' ' + n(top - 10) + ' ' + n(cx - fw - 12) + ' ' + n(top - 26) + ' ' + n(cx - fw + 2) + ' ' + n(top - 34) + ' C' + n(cx - fw - 2) + ' ' + n(top - 20) + ' ' + n(cx - fw * 0.5) + ' ' + n(top - 8) + ' ' + n(cx - fw * 0.25) + ' ' + n(top + 2) + ' Z M' + n(cx + fw * 0.55) + ' ' + n(top + 6) + ' C' + n(cx + fw + 6) + ' ' + n(top - 10) + ' ' + n(cx + fw + 12) + ' ' + n(top - 26) + ' ' + n(cx + fw - 2) + ' ' + n(top - 34) + ' C' + n(cx + fw + 2) + ' ' + n(top - 20) + ' ' + n(cx + fw * 0.5) + ' ' + n(top - 8) + ' ' + n(cx + fw * 0.25) + ' ' + n(top + 2) + ' Z" fill="url(#' + P + 'hn)" stroke="#2a1a16" stroke-width=".8"/>');
  if (race === 'dragonborn' && G.AP.dragonHead) S.push(G.AP.dragonHead(X, c));
  if (race === 'gnome' && G.AP.gnomeFace) S.push(G.AP.gnomeFace(X, c));
  // ---- vignette + frame
  S.push('<rect width="200" height="260" rx="12" fill="url(#' + P + 'vg)"/><rect x="1.5" y="1.5" width="197" height="257" rx="11" fill="none" stroke="#8a6a3a" stroke-width="2"/><rect x="5" y="5" width="190" height="250" rx="9" fill="none" stroke="#3a2a1a" stroke-width="1"/>');
  var W = opts.size || 120, H = Math.round(W * 1.3);
  return '<svg class="portrait" viewBox="0 0 200 260" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="портрет: ' + G.AP.esc(c.name || '') + '"><defs>' + D.join('') + '<clipPath id="' + P + 'fr"><rect width="200" height="260" rx="12"/></clipPath></defs><g clip-path="url(#' + P + 'fr)">' + S.join('') + '</g></svg>';
};
G.AP.esc = function (s) { return String(s).replace(/[&<>"]/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]; }); };

// a1xzz_dragon: v0.6.0 dragonborn head overlay for the portrait (scales coloured by draconic ancestry)
G.AP.SCALE = { black: '#2e2b33', blue: '#3b5fa8', brass: '#b8903e', bronze: '#8c6a2e', copper: '#b4643c', gold: '#d6a83e', green: '#3f7c48', red: '#a8352c', silver: '#b9bec8', white: '#e4e8ee' };
G.AP.dragonHead = function (X, c) {
  var n = function (v) { return Math.round(v * 10) / 10; }, cx = X.cx, cy = X.cy, fw = X.fw, top = X.top, sk = X.skin, P = X.P;
  var sh = function (hex, k) { var h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join(''); var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); var f = function (v) { v = k < 0 ? v * (1 + k) : v + (255 - v) * k; return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }; return '#' + f(r) + f(g) + f(b); };
  var dk = sh(sk, -0.35), dk2 = sh(sk, -0.55), lt = sh(sk, 0.25), mem = sh(sk, 0.12), S = [];
  // v0.6.1: draconic, not devilish — no goat horns, no fangs. Frills behind the cheeks, a crest of scutes along the skull, a long scaled snout.
  [-1, 1].forEach(function (s) { var bx = cx + s * fw * 0.92, by = cy - 2, d = 'M' + n(bx) + ' ' + n(by - 14);
    var tips = [[s * (fw + 10), -30], [s * (fw + 19), -14], [s * (fw + 22), 3], [s * (fw + 18), 20], [s * (fw + 9), 34]];
    tips.forEach(function (t, i) { var tx = cx + t[0], ty = cy + t[1]; if (i === 0) d += ' L' + n(tx) + ' ' + n(ty); else { var px = cx + tips[i - 1][0], py = cy + tips[i - 1][1]; d += ' Q' + n((px + tx) / 2 - s * 5) + ' ' + n((py + ty) / 2) + ' ' + n(tx) + ' ' + n(ty); } });
    d += ' L' + n(cx + s * fw * 0.78) + ' ' + n(cy + 30) + ' Z';
    S.push('<path d="' + d + '" fill="' + dk + '" stroke="' + dk2 + '" stroke-width="1" opacity=".92"/>');
    tips.forEach(function (t) { S.push('<path d="M' + n(bx - s * 2) + ' ' + n(cy + 6) + ' L' + n(cx + t[0]) + ' ' + n(cy + t[1]) + '" stroke="' + lt + '" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>'); }); });
  // crest of overlapping scutes from the brow over the skull
  for (var i = 0; i < 6; i++) { var y = cy - 20 - i * ((cy - 20 - (top - 6)) / 5), rw = 6.5 - i * 0.55, rh = 4.6 - i * 0.3; S.push('<ellipse cx="' + cx + '" cy="' + n(y) + '" rx="' + n(rw) + '" ry="' + n(rh) + '" fill="' + dk + '" stroke="' + dk2 + '" stroke-width=".7"/><path d="M' + n(cx - rw * 0.6) + ' ' + n(y - 1) + ' Q' + cx + ' ' + n(y - rh) + ' ' + n(cx + rw * 0.6) + ' ' + n(y - 1) + '" stroke="' + lt + '" stroke-width=".8" fill="none" opacity=".7"/>'); }
  // heavy brow ridges
  [-1, 1].forEach(function (s) { S.push('<path d="M' + n(cx + s * 4) + ' ' + n(cy - 11) + ' Q' + n(cx + s * fw * 0.45) + ' ' + n(cy - 18) + ' ' + n(cx + s * fw * 0.82) + ' ' + n(cy - 10) + '" stroke="' + dk2 + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>'); });
  // scale texture: rows of small arcs over forehead and cheeks
  var sc = []; for (var ry = -32; ry <= 26; ry += 6) for (var rx = -0.85; rx <= 0.86; rx += 0.17) { var x = cx + (rx + ((ry / 6) % 2 ? 0.085 : 0)) * fw, yy = cy + ry; if (Math.abs(ry + 2) < 7 && Math.abs(rx) < 0.75) continue; if (ry > 4 && Math.abs(rx) < 0.55) continue; if (Math.abs(rx) * fw > fw * (ry < -20 ? 0.7 : 0.9)) continue; sc.push('M' + n(x - 2.6) + ' ' + n(yy) + ' q2.6 3 5.2 0'); }
  S.push('<path d="' + sc.join(' ') + '" stroke="' + dk + '" stroke-width=".8" fill="none" opacity=".6"/>');
  // long snout: muzzle, nasal ridge, nostril slits near the tip, closed lipless mouth (no fangs)
  S.push('<path d="M' + n(cx - fw * 0.42) + ' ' + n(cy + 4) + ' C' + n(cx - fw * 0.62) + ' ' + n(cy + 26) + ' ' + n(cx - fw * 0.5) + ' ' + n(cy + 46) + ' ' + cx + ' ' + n(cy + 50) + ' C' + n(cx + fw * 0.5) + ' ' + n(cy + 46) + ' ' + n(cx + fw * 0.62) + ' ' + n(cy + 26) + ' ' + n(cx + fw * 0.42) + ' ' + n(cy + 4) + ' C' + n(cx + fw * 0.2) + ' ' + n(cy - 2) + ' ' + n(cx - fw * 0.2) + ' ' + n(cy - 2) + ' ' + n(cx - fw * 0.42) + ' ' + n(cy + 4) + ' Z" fill="' + sk + '" stroke="' + dk + '" stroke-width="1.1"/>');
  S.push('<path d="M' + cx + ' ' + n(cy - 6) + ' L' + cx + ' ' + n(cy + 30) + '" stroke="' + lt + '" stroke-width="3" opacity=".45" stroke-linecap="round"/>');
  var ms = []; [[-0.28, 12], [0, 10], [0.28, 12], [-0.36, 20], [-0.12, 19], [0.12, 19], [0.36, 20], [-0.3, 28], [0.3, 28]].forEach(function (p) { var x = cx + p[0] * fw, yy = cy + p[1]; ms.push('M' + n(x - 3) + ' ' + n(yy) + ' q3 3.4 6 0'); });
  S.push('<path d="' + ms.join(' ') + '" stroke="' + dk + '" stroke-width=".9" fill="none" opacity=".7"/>');
  S.push('<path d="M' + n(cx - 7) + ' ' + n(cy + 36) + ' q2.4 -2.6 4.6 -0.6 M' + n(cx + 7) + ' ' + n(cy + 36) + ' q-2.4 -2.6 -4.6 -0.6" stroke="' + dk2 + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>');
  S.push('<path d="M' + n(cx - fw * 0.5) + ' ' + n(cy + 38) + ' Q' + n(cx - fw * 0.2) + ' ' + n(cy + 44) + ' ' + cx + ' ' + n(cy + 44.5) + ' Q' + n(cx + fw * 0.2) + ' ' + n(cy + 44) + ' ' + n(cx + fw * 0.5) + ' ' + n(cy + 38) + '" stroke="' + dk2 + '" stroke-width="1.4" fill="none"/>');
  // chin barbels (small scaled lappets) instead of a human chin
  [-1, 1].forEach(function (s) { S.push('<path d="M' + n(cx + s * 4) + ' ' + n(cy + 49) + ' q' + (s * 3) + ' 6 ' + (s * 1) + ' 10 q' + (s * -2) + ' -4 ' + (s * -4) + ' -9 Z" fill="' + dk + '" stroke="' + dk2 + '" stroke-width=".6"/>'); });
  return '<g id="' + P + 'dh" class="dragon-head">' + S.join('') + '</g>';
};

// gnome: round bulbous nose tip and rosy cheeks (drawn over the base face)
G.AP.gnomeFace = function (X, c) { var n = function (v) { return Math.round(v * 10) / 10; }, cx = X.cx, cy = X.cy, fw = X.fw;
  return '<ellipse cx="' + n(cx - fw * 0.48) + '" cy="' + n(cy + 16) + '" rx="7" ry="4.5" fill="#d0565a" opacity=".22"/><ellipse cx="' + n(cx + fw * 0.48) + '" cy="' + n(cy + 16) + '" rx="7" ry="4.5" fill="#d0565a" opacity=".22"/>' +
    '<ellipse cx="' + cx + '" cy="' + n(cy + 17) + '" rx="6.2" ry="5" fill="' + X.skin + '" stroke="rgba(80,40,30,.45)" stroke-width=".8"/><ellipse cx="' + n(cx - 1.6) + '" cy="' + n(cy + 15.4) + '" rx="2" ry="1.3" fill="#fff" opacity=".35"/>'; };

// a1y_v5rules (v0.5): levels 1–20 (SRD 5.1 tables, solo-hero simplifications), higher-tier spells and monsters, alignment, epic boons, divine ranks.
// ---- XP: SRD up to 5, then compressed so the full road to 20 is long but feasible for one hero; beyond 20 every 30 000 XP grants an epic boon
G.R.XP = [0, 300, 900, 2700, 6500, 11000, 17000, 24000, 32000, 42000, 53000, 65000, 80000, 95000, 115000, 135000, 160000, 185000, 215000, 250000];
G.R.MAX_LEVEL = 20;
G.R.EPIC_STEP = 30000;
G.R.prof = function (lvl) { return lvl >= 17 ? 6 : lvl >= 13 ? 5 : lvl >= 9 ? 4 : lvl >= 5 ? 3 : 2; };
G.R.ASI = { all: [4, 8, 12, 16, 19], fighter: [6, 14], rogue: [10] };
// spell slots per SRD 5.1 (index = spell level - 1)
G.R.SLOTS = {
  full: { 1: [2], 2: [3], 3: [4, 2], 4: [4, 3], 5: [4, 3, 2], 6: [4, 3, 3], 7: [4, 3, 3, 1], 8: [4, 3, 3, 2], 9: [4, 3, 3, 3, 1], 10: [4, 3, 3, 3, 2], 11: [4, 3, 3, 3, 2, 1], 12: [4, 3, 3, 3, 2, 1], 13: [4, 3, 3, 3, 2, 1, 1], 14: [4, 3, 3, 3, 2, 1, 1], 15: [4, 3, 3, 3, 2, 1, 1, 1], 16: [4, 3, 3, 3, 2, 1, 1, 1], 17: [4, 3, 3, 3, 2, 1, 1, 1, 1], 18: [4, 3, 3, 3, 3, 1, 1, 1, 1], 19: [4, 3, 3, 3, 3, 2, 1, 1, 1], 20: [4, 3, 3, 3, 3, 2, 2, 1, 1] },
  half: { 1: [], 2: [2], 3: [3], 4: [3], 5: [4, 2], 6: [4, 2], 7: [4, 3], 8: [4, 3], 9: [4, 3, 2], 10: [4, 3, 2], 11: [4, 3, 3], 12: [4, 3, 3], 13: [4, 3, 3, 1], 14: [4, 3, 3, 1], 15: [4, 3, 3, 2], 16: [4, 3, 3, 2], 17: [4, 3, 3, 3, 1], 18: [4, 3, 3, 3, 1], 19: [4, 3, 3, 3, 2], 20: [4, 3, 3, 3, 2] }
};
G.R.PACT = { 1: [1, 1], 2: [2, 1], 3: [2, 2], 4: [2, 2], 5: [2, 3], 6: [2, 3], 7: [2, 4], 8: [2, 4], 9: [2, 5], 10: [2, 5], 11: [3, 5], 12: [3, 5], 13: [3, 5], 14: [3, 5], 15: [3, 5], 16: [3, 5], 17: [4, 5], 18: [4, 5], 19: [4, 5], 20: [4, 5] }; // [count, level]
G.R.ARCANUM = { 11: 6, 13: 7, 15: 8, 17: 9 }; // warlock Mystic Arcanum: one spell of that level per long rest
G.R.KNOWN = {
  full: { 1: 4, 2: 5, 3: 6, 4: 7, 5: 9, 6: 10, 7: 11, 8: 12, 9: 14, 10: 15, 11: 16, 12: 16, 13: 17, 14: 17, 15: 18, 16: 18, 17: 19, 18: 20, 19: 21, 20: 22 },
  half: { 1: 0, 2: 2, 3: 3, 4: 3, 5: 4, 6: 4, 7: 5, 8: 5, 9: 6, 10: 6, 11: 7, 12: 7, 13: 8, 14: 8, 15: 9, 16: 9, 17: 10, 18: 10, 19: 11, 20: 11 },
  pact: { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8, 8: 9, 9: 10, 10: 10, 11: 11, 12: 11, 13: 12, 14: 12, 15: 13, 16: 13, 17: 14, 18: 14, 19: 15, 20: 15 }
};
// ---- higher-tier SRD spells (mechanics mapped onto the existing combat kinds)
(function () {
  var S = {
    shatter: { name: 'Дребезги', lvl: 2, t: 'save', save: 'con', dmg: '3d8', type: 'звук', half: true, aoe: 3 },
    protection_from_evil: { name: 'Защита от добра и зла', lvl: 1, t: 'buff', fx: 'bless', conc: true },
    vampiric_touch: { name: 'Вампирское касание', lvl: 3, t: 'attack', dmg: '3d6', type: 'некротика', melee: true },
    mass_healing_word: { name: 'Множественное лечащее слово', lvl: 3, t: 'heal', heal: '1d4', bonus: true },
    counterspell: { name: 'Контрзаклинание', lvl: 3, t: 'util' }, dispel_magic: { name: 'Рассеивание магии', lvl: 3, t: 'util' },
    animate_dead: { name: 'Восставший труп', lvl: 3, t: 'util', align: 'notgood' },
    ice_storm: { name: 'Град', lvl: 4, t: 'save', save: 'dex', dmg: '6d6', type: 'холод', half: true, aoe: 4 },
    blight: { name: 'Усыхание', lvl: 4, t: 'save', save: 'con', dmg: '8d8', type: 'некротика', half: true },
    wall_of_fire: { name: 'Огненная стена', lvl: 4, t: 'save', save: 'dex', dmg: '5d8', type: 'огонь', half: true, aoe: 4 },
    banishment: { name: 'Изгнание', lvl: 4, t: 'control', save: 'cha', fx: 'paralyzed', any: true },
    death_ward: { name: 'Защита от смерти', lvl: 4, t: 'util' }, guardian_of_faith: { name: 'Страж веры', lvl: 4, t: 'save', save: 'dex', dmg: '4d10', type: 'излучение', half: true, aoe: 3 },
    cone_of_cold: { name: 'Конус холода', lvl: 5, t: 'save', save: 'con', dmg: '8d8', type: 'холод', half: true, aoe: 5 },
    flame_strike: { name: 'Небесный огонь', lvl: 5, t: 'save', save: 'dex', dmg: '8d6', type: 'излучение', half: true, aoe: 3 },
    mass_cure_wounds: { name: 'Множественное лечение ран', lvl: 5, t: 'heal', heal: '3d8' },
    hold_monster: { name: 'Удержание чудовища', lvl: 5, t: 'control', save: 'wis', fx: 'paralyzed', any: true },
    insect_plague: { name: 'Нашествие насекомых', lvl: 5, t: 'save', save: 'con', dmg: '4d10', type: 'колющий', half: true, aoe: 6 },
    raise_dead: { name: 'Воскрешение', lvl: 5, t: 'util' }, dispel_evil_and_good: { name: 'Развеивание добра и зла', lvl: 5, t: 'util' },
    chain_lightning: { name: 'Цепная молния', lvl: 6, t: 'save', save: 'dex', dmg: '10d8', type: 'электричество', half: true, aoe: 4 },
    disintegrate: { name: 'Распад', lvl: 6, t: 'save', save: 'dex', dmg: '10d6+40', type: 'силовое поле' },
    harm: { name: 'Вред', lvl: 6, t: 'save', save: 'con', dmg: '14d6', type: 'некротика', half: true },
    heal: { name: 'Полное исцеление', lvl: 6, t: 'heal', heal: '20d6' },
    circle_of_death: { name: 'Круг смерти', lvl: 6, t: 'save', save: 'con', dmg: '8d6', type: 'некротика', half: true, aoe: 6, align: 'notgood' },
    finger_of_death: { name: 'Перст смерти', lvl: 7, t: 'save', save: 'con', dmg: '7d8+30', type: 'некротика', half: true },
    fire_storm: { name: 'Огненная буря', lvl: 7, t: 'save', save: 'dex', dmg: '7d10', type: 'огонь', half: true, aoe: 6 },
    regenerate: { name: 'Регенерация', lvl: 7, t: 'heal', heal: '4d8+15' },
    delayed_blast_fireball: { name: 'Огненный шар замедленного действия', lvl: 7, t: 'save', save: 'dex', dmg: '12d6', type: 'огонь', half: true, aoe: 6 },
    plane_shift: { name: 'Уход в иной план', lvl: 7, t: 'util', fx: 'flee' },
    sunburst: { name: 'Солнечный ожог', lvl: 8, t: 'save', save: 'con', dmg: '12d6', type: 'излучение', half: true, aoe: 6 },
    incendiary_cloud: { name: 'Воспламеняющаяся туча', lvl: 8, t: 'save', save: 'dex', dmg: '10d8', type: 'огонь', half: true, aoe: 6 },
    holy_aura: { name: 'Аура святости', lvl: 8, t: 'buff', fx: 'bless', conc: true, align: 'good' },
    power_word_stun: { name: 'Слово силы: оглушение', lvl: 8, t: 'control', fx: 'paralyzed', any: true, nosave: 150 },
    meteor_swarm: { name: 'Метеоритный дождь', lvl: 9, t: 'save', save: 'dex', dmg: '40d6', type: 'огонь', half: true, aoe: 6 },
    power_word_kill: { name: 'Слово силы: смерть', lvl: 9, t: 'pwk' },
    mass_heal: { name: 'Высшее исцеление', lvl: 9, t: 'heal', heal: '40d8' },
    foresight: { name: 'Предвидение', lvl: 9, t: 'buff', fx: 'bless' },
    wish: { name: 'Исполнение желаний', lvl: 9, t: 'util' }, true_resurrection: { name: 'Истинное воскрешение', lvl: 9, t: 'util' }, gate: { name: 'Врата', lvl: 9, t: 'util' }
  };
  Object.keys(S).forEach(function (k) { if (!G.R.SPELLS[k]) G.R.SPELLS[k] = S[k]; });
  var add = function (cls, list) { list.forEach(function (s) { if (G.R.CLASSES[cls].spells.indexOf(s) < 0) G.R.CLASSES[cls].spells.push(s); }); };
  add('wizard', ['shatter', 'protection_from_evil', 'counterspell', 'dispel_magic', 'vampiric_touch', 'animate_dead', 'ice_storm', 'blight', 'wall_of_fire', 'banishment', 'cone_of_cold', 'hold_monster', 'chain_lightning', 'disintegrate', 'circle_of_death', 'finger_of_death', 'delayed_blast_fireball', 'plane_shift', 'sunburst', 'incendiary_cloud', 'power_word_stun', 'meteor_swarm', 'power_word_kill', 'foresight', 'wish']);
  add('cleric', ['protection_from_evil', 'mass_healing_word', 'dispel_magic', 'animate_dead', 'guardian_of_faith', 'death_ward', 'banishment', 'flame_strike', 'mass_cure_wounds', 'insect_plague', 'raise_dead', 'dispel_evil_and_good', 'heal', 'harm', 'regenerate', 'fire_storm', 'plane_shift', 'holy_aura', 'sunburst', 'mass_heal', 'true_resurrection', 'gate']);
  add('ranger', ['protection_from_evil', 'dispel_magic', 'freedom', 'ice_storm', 'guardian_of_faith', 'insect_plague'].filter(function (s) { return G.R.SPELLS[s]; }));
  add('warlock', ['shatter', 'protection_from_evil', 'counterspell', 'dispel_magic', 'vampiric_touch', 'blight', 'banishment', 'wall_of_fire', 'hold_monster', 'flame_strike', 'insect_plague', 'circle_of_death', 'finger_of_death', 'power_word_stun', 'power_word_kill']);
})();
// ---- class features 6–20 (SRD 5.1 key features, Russian names); mechanics implemented in the engine where marked
(function () {
  var F = {
    fighter: { 6: ['Увеличение характеристик'], 7: ['Чемпион: Выдающийся атлет'], 8: ['Увеличение характеристик'], 9: ['Несгибаемый: переброс проваленного спасброска (раз за долгий отдых)'], 10: ['Дополнительный боевой стиль: Защита (+1 КД)'], 11: ['Две дополнительные атаки (3 атаки)'], 12: ['Увеличение характеристик'], 13: ['Несгибаемый (2 раза)'], 14: ['Увеличение характеристик'], 15: ['Превосходный критический удар: крит на 18–20'], 16: ['Увеличение характеристик'], 17: ['Всплеск действий (2 раза)', 'Несгибаемый (3 раза)'], 18: ['Выживший: в начале хода +5+Тел хитов, если хитов меньше половины'], 19: ['Увеличение характеристик'], 20: ['Три дополнительные атаки (4 атаки)'] },
    rogue: { 6: ['Компетентность: ещё два навыка'], 7: ['Увёртливость'], 8: ['Увеличение характеристик'], 9: ['Вор: Высшая ловкость'], 10: ['Увеличение характеристик'], 11: ['Надёжный талант: на проверках навыков с владением минимум 10 на кости'], 12: ['Увеличение характеристик'], 13: ['Вор: Использование магических устройств'], 14: ['Слепое зрение'], 15: ['Скользкий ум: владение спасбросками Мудрости'], 16: ['Увеличение характеристик'], 17: ['Вор: Рефлексы вора'], 18: ['Неуловимость'], 19: ['Увеличение характеристик'], 20: ['Удача: промах становится попаданием (раз за короткий отдых)'] },
    wizard: { 6: ['Воплощение: Мощные заговоры'], 7: ['Заклинания 4 круга'], 8: ['Увеличение характеристик'], 9: ['Заклинания 5 круга'], 10: ['Усиленное воплощение: +Инт к урону заклинаний'], 11: ['Заклинания 6 круга'], 12: ['Увеличение характеристик'], 13: ['Заклинания 7 круга'], 14: ['Перегрузка'], 15: ['Заклинания 8 круга'], 16: ['Увеличение характеристик'], 17: ['Заклинания 9 круга'], 18: ['Мастерство заклинаний'], 19: ['Увеличение характеристик'], 20: ['Коронные заклинания'] },
    cleric: { 6: ['Божественный канал (2 раза за отдых)', 'Благословенный целитель'], 7: ['Заклинания 4 круга'], 8: ['Увеличение характеристик', 'Божественный удар (+1к8 излучением)'], 9: ['Заклинания 5 круга'], 10: ['Божественное вмешательство'], 11: ['Заклинания 6 круга'], 12: ['Увеличение характеристик'], 13: ['Заклинания 7 круга'], 14: ['Уничтожение нежити (ПО 2)', 'Божественный удар 2к8'], 15: ['Заклинания 8 круга'], 16: ['Увеличение характеристик'], 17: ['Заклинания 9 круга', 'Высшее исцеление'], 18: ['Божественный канал (3 раза за отдых)'], 19: ['Увеличение характеристик'], 20: ['Божественное вмешательство без провала'] },
    ranger: { 6: ['Избранный враг и исследователь природы: улучшение'], 7: ['Охотник: Защитная тактика'], 8: ['Увеличение характеристик', 'Тропами земли'], 9: ['Заклинания 3 круга'], 10: ['Маскировка на виду'], 11: ['Охотник: Залп'], 12: ['Увеличение характеристик'], 13: ['Заклинания 4 круга'], 14: ['Исчезновение'], 15: ['Охотник: Превосходная защита'], 16: ['Увеличение характеристик'], 17: ['Заклинания 5 круга'], 18: ['Дикие чувства'], 19: ['Увеличение характеристик'], 20: ['Убийца врагов: +Мдр к урону раз в ход'] },
    warlock: { 6: ['Пламенный: Удача тёмного'], 7: ['Заклинания 4 круга'], 8: ['Увеличение характеристик'], 9: ['Заклинания 5 круга'], 10: ['Пламенная стойкость'], 11: ['Таинственный арканум (6 круг)', 'Три ячейки договора'], 12: ['Увеличение характеристик'], 13: ['Таинственный арканум (7 круг)'], 14: ['Бросок сквозь ад'], 15: ['Таинственный арканум (8 круг)'], 16: ['Увеличение характеристик'], 17: ['Таинственный арканум (9 круг)', 'Четыре ячейки договора'], 18: ['Воззвание'], 19: ['Увеличение характеристик'], 20: ['Таинственный мастер: раз в день вернуть все ячейки договора'] }
  };
  Object.keys(F).forEach(function (k) { var c = G.R.CLASSES[k]; Object.keys(F[k]).forEach(function (l) { c.feats[l] = F[k][l]; }); });
  // capstone mechanics on the 1–5 lists stay as they were
})();
// ---- higher-tier monsters (SRD stat blocks, original names; never civilians)
(function () {
  var M = {
    royal_guard: { name: 'Гвардеец Короны', ac: 18, hp: '8d8+16', atk: [['алебарда', 5, '1d10+3', 'рубящий']], n: 2, xp: 700, cr: 3, dex: 0, morale: 0.3, talk: true, look: 'guard' },
    gladiator: { name: 'Чемпион арены', ac: 16, hp: '15d8+45', atk: [['копьё', 7, '2d6+4', 'колющий']], n: 3, xp: 1800, cr: 5, dex: 2, morale: 0.2, talk: true, look: 'captain' },
    wraith: { name: 'Призрачный палач', ac: 13, hp: '9d8+27', atk: [['вытягивание жизни', 6, '4d8+3', 'некротика']], n: 1, xp: 1800, cr: 5, undead: true, dex: 3, morale: 0, talk: true, look: 'shadow' },
    vampire_spawn: { name: 'Кровопийца', ac: 15, hp: '11d8+33', atk: [['когти', 6, '2d4+3', 'рубящий'], ['укус', 6, '3d6+3', 'некротика']], n: 2, xp: 1800, cr: 5, undead: true, dex: 3, morale: 0.2, talk: true, look: 'wight' },
    troll: { name: 'Болотный тролль', ac: 15, hp: '8d10+40', atk: [['когти', 7, '2d6+4', 'рубящий'], ['укус', 7, '1d6+4', 'колющий']], n: 3, xp: 1800, cr: 5, dex: 1, morale: 0, talk: false, look: 'ogre' },
    court_mage: { name: 'Придворный маг', ac: 12, hp: '9d8', atk: [['ледяной луч', 6, '2d8', 'холод'], ['огненный шар', 0, '8d6', 'огонь', 'save:dex:14']], n: 2, xp: 2300, cr: 6, dex: 2, morale: 0.4, talk: true, look: 'fanatic' },
    assassin: { name: 'Убийца из гильдии', ac: 15, hp: '12d8+24', atk: [['отравленный клинок', 6, '1d6+3', 'колющий'], ['яд в ране', 0, '4d6', 'яд', 'save:con:15']], n: 2, xp: 3900, cr: 8, dex: 3, morale: 0.3, talk: true, look: 'bandit' },
    deva: { name: 'Ангел Скованного Солнца', ac: 17, hp: '16d8+64', atk: [['пламенная булава', 8, '5d8+4', 'излучение']], n: 2, xp: 5900, cr: 10, dex: 4, morale: 0, talk: true, look: 'knight' },
    warlord: { name: 'Полководец', ac: 18, hp: '27d8+108', atk: [['двуручный меч', 9, '2d6+5', 'рубящий']], n: 3, xp: 8400, cr: 12, dex: 1, morale: 0.15, talk: true, look: 'veteran' },
    archmage: { name: 'Архимаг Короны', ac: 12, hp: '18d8+18', atk: [['молния', 8, '4d10', 'электричество'], ['конус холода', 0, '8d8', 'холод', 'save:con:17']], n: 2, xp: 8400, cr: 12, dex: 2, morale: 0.3, talk: true, look: 'fanatic' },
    ash_dragon: { name: 'Пепельный змей', ac: 19, hp: '19d12+133', atk: [['укус', 14, '2d10+8', 'колющий'], ['когти', 14, '2d6+8', 'рубящий']], n: 3, xp: 18000, cr: 17, dex: 0, morale: 0, talk: true, look: 'boss', breath: { name: 'Пепельное дыхание', save: 'dex', dc: 21, dmg: '18d6', type: 'огонь' } },
    pit_fiend: { name: 'Исчадие Пепла', ac: 19, hp: '21d12+136', atk: [['клинок', 14, '3d8+8', 'рубящий'], ['огненный бич', 14, '2d6+8', 'огонь']], n: 2, xp: 22000, cr: 19, dex: 2, morale: 0, talk: true, look: 'boss' },
    ash_lich: { name: 'Пепельный лич', ac: 17, hp: '18d8+54', atk: [['парализующее касание', 12, '3d6', 'холод'], ['перст смерти', 0, '7d8+30', 'некротика', 'save:con:20']], n: 2, xp: 33000, cr: 21, undead: true, dex: 3, morale: 0, talk: true, look: 'wight' },
    avatar: { name: 'Аватар павшего бога', ac: 22, hp: '30d12+240', atk: [['длань', 17, '4d10+10', 'излучение'], ['слово конца', 0, '12d10', 'психическая', 'save:wis:24']], n: 3, xp: 62000, cr: 26, dex: 4, morale: 0, talk: true, look: 'boss' }
  };
  Object.keys(M).forEach(function (k) { if (!G.R.MONSTERS[k]) G.R.MONSTERS[k] = M[k]; });
  // alignment-bound magic items (light mechanical hook: the bonus works only for a matching alignment)
  G.R.ITEMS.dawn_blade = { name: 'Клинок Зари (+1, только для добрых)', kind: 'weapon', dmg: '1d8', type: 'рубящий', props: ['versatile'], bonus: 1, align: 'good', cost: 900, rarity: 'rare' };
  G.R.ITEMS.unholy_knife = { name: 'Нечестивый нож (+1, только для злых)', kind: 'weapon', dmg: '1d4', type: 'колющий', props: ['finesse', 'light'], bonus: 1, align: 'evil', cost: 900, rarity: 'rare' };
  G.R.ITEMS.crown = { name: 'Корона Вельмарки', kind: 'trinket', cost: 0 };
})();
// ---- alignment: two engine-tracked axes, law(+)/chaos(-) and good(+)/evil(-), each -9..9; |value| >= 3 leaves neutrality
G.AL = {};
G.AL.MAX = 9; G.AL.T = 3; G.AL.START = 5; G.AL.STEP = 2; // per-turn cap on each axis
G.AL.LIST = { lg: 'Законопослушный добрый', ng: 'Нейтральный добрый', cg: 'Хаотичный добрый', ln: 'Законопослушный нейтральный', nn: 'Истинно нейтральный', cn: 'Хаотичный нейтральный', le: 'Законопослушный злой', ne: 'Нейтральный злой', ce: 'Хаотичный злой' };
G.AL.SHORT = { lg: 'ЗД', ng: 'НД', cg: 'ХД', ln: 'ЗН', nn: 'Н', cn: 'ХН', le: 'ЗЗ', ne: 'НЗ', ce: 'ХЗ' };
G.AL.BLURB = { lg: 'Честь, долг и милосердие. Слово держится, закон служит слабым.', ng: 'Добро без знамён: помогать тому, кто рядом, как умеешь.', cg: 'Свобода и сострадание. Цепи рвать, даже если их выковал закон.', ln: 'Порядок превыше всего: клятва, контракт, иерархия.', nn: 'Равновесие и собственный путь. Ни святой, ни чудовище.', cn: 'Ветер в голове и нож за голенищем. Свобода — единственный закон.', le: 'Власть через порядок: страх, контракты, железная рука.', ne: 'Своя выгода любой ценой, без лишнего шума.', ce: 'Разрушение, жестокость и прихоть. Мир — добыча.' };
G.AL.vals = function (k) { return { lc: k[0] === 'l' ? G.AL.START : k[0] === 'c' ? -G.AL.START : 0, ge: k[1] === 'g' ? G.AL.START : k[1] === 'e' ? -G.AL.START : 0 }; };
G.AL.make = function (k) { k = G.AL.LIST[k] ? k : 'nn'; var v = G.AL.vals(k); return { lc: v.lc, ge: v.ge, start: k }; };
G.AL.key = function (al) { al = al || { lc: 0, ge: 0 }; return (al.lc >= G.AL.T ? 'l' : al.lc <= -G.AL.T ? 'c' : 'n') + (al.ge >= G.AL.T ? 'g' : al.ge <= -G.AL.T ? 'e' : 'n'); };
G.AL.name = function (al) { return G.AL.LIST[G.AL.key(al)]; };
G.AL.good = function (al) { return G.AL.key(al)[1] === 'g'; }; G.AL.evil = function (al) { return G.AL.key(al)[1] === 'e'; };
G.AL.fits = function (al, req) { if (!req) return true; var k = G.AL.key(al); if (req === 'good') return k[1] === 'g'; if (req === 'evil') return k[1] === 'e'; if (req === 'notgood') return k[1] !== 'g'; if (req === 'notevil') return k[1] !== 'e'; if (req === 'law') return k[0] === 'l'; if (req === 'chaos') return k[0] === 'c'; return k === req; };
// distance between two keys in steps on each axis (0..2 + 0..2)
G.AL.dist = function (a, b) { var o = { l: 1, n: 0, c: -1, g: 1, e: -1 }; return Math.abs(o[a[0]] - o[b[0]]) + Math.abs(o[a[1]] - o[b[1]]); };
// cleric faith: the god tolerates at most one step of drift on the good–evil axis from the alignment the cleric swore at creation
G.AL.faithOk = function (c) { if (!c.al || c.cls !== 'cleric') return true; var o = { g: 1, n: 0, e: -1 }, k = G.AL.key(c.al); return Math.abs(o[k[1]] - o[(c.al.start || 'nn')[1]]) <= 1; };
// oath (any class may swear one, paladin-style): kept while the current alignment matches the oath's alignment on the axes it names
G.AL.oathKept = function (c) { if (!c.oath || c.oath.broken) return false; var k = G.AL.key(c.al); return (!c.oath.lc || c.oath.lc === k[0]) && (!c.oath.ge || c.oath.ge === k[1]); };
// faction reactions to the hero's alignment (+ deeds through NPC relations); text for the prompt and the sheet
G.AL.FACTION = { church: { lg: 2, ln: 1, ng: 1, cg: -1, cn: -1, ce: -2, ne: -1, le: 0, nn: 0 }, inquisition: { lg: 1, ln: 2, le: 1, cg: -2, cn: -2, ce: -2, ng: 0, ne: -1, nn: 0 }, cult: { ne: 2, ce: 1, le: 1, nn: 0, cn: 0, lg: -2, ng: -1, cg: -1, ln: -1 }, widows: { nn: 1, ne: 1, cn: 1, ln: 1, le: 1, ce: 0, lg: -1, ng: 0, cg: 0 }, doctors: { ng: 2, lg: 1, cg: 1, nn: 0, ln: 0, cn: 0, ne: -1, le: -1, ce: -2 }, barrow: { ln: 1, le: 1, lg: 0, nn: 0, ng: 0, cn: -1, cg: -1, ne: 0, ce: -1 } };
G.AL.reaction = function (st, f) { var k = G.AL.key(st.pc.al), v = ((G.AL.FACTION[f] || {})[k] || 0) + ((st.rep || {})[f] || 0); v = G.clamp(v, -3, 3); return v >= 2 ? 'благоволят' : v === 1 ? 'приветливы' : v === 0 ? 'настороженны' : v === -1 ? 'холодны' : 'враждебны'; };
// ---- power / holdings (sandbox): titles with ranks, territory, followers, treasury, influence, one organisation
G.PW = {};
G.PW.RANK = { 1: 'местный вожак', 2: 'лорд', 3: 'граф/герцог', 4: 'король', 5: 'император' };
// what a title rank needs (influence 0..100, followers, territories, hero level)
G.PW.NEED = { 1: { inf: 10, fol: 5, ter: 0, lvl: 1 }, 2: { inf: 30, fol: 30, ter: 1, lvl: 4 }, 3: { inf: 50, fol: 150, ter: 2, lvl: 8 }, 4: { inf: 70, fol: 500, ter: 3, lvl: 11 }, 5: { inf: 90, fol: 3000, ter: 5, lvl: 16 } };
G.PW.ORG = { cult: 'культ', guild: 'гильдия', gang: 'банда', trade: 'торговый дом', order: 'орден', army: 'войско', church: 'церковь', court: 'двор' };
G.PW.make = function () { return { titles: [], rank: 0, territory: [], followers: 0, treasury: 0, influence: 0, org: null }; };
G.PW.need = function (st, r) { var n = G.PW.NEED[r], p = st.power, miss = []; if (!n) return ['нет такого ранга']; if (p.influence < n.inf) miss.push('влияние ' + p.influence + '/' + n.inf); if (p.followers < n.fol) miss.push('сторонники ' + p.followers + '/' + n.fol); if (p.territory.length < n.ter) miss.push('земли ' + p.territory.length + '/' + n.ter); if (st.pc.lvl < n.lvl) miss.push('уровень ' + st.pc.lvl + '/' + n.lvl); return miss; };
// ---- epic boons (beyond level 20) and divine ranks
G.EP = {};
G.EP.BOONS = [
  { id: 'fortitude', name: 'Дар стойкости: +40 к максимуму хитов' }, { id: 'prowess', name: 'Дар боевой доблести: +2 к броскам атаки' },
  { id: 'warding', name: 'Дар защиты: +1 КД' }, { id: 'fate', name: 'Дар судьбы: +1 ко всем спасброскам' },
  { id: 'recall', name: 'Дар припоминания: +1 ячейка высшего круга' }, { id: 'immortality', name: 'Дар бессмертия: упрямство выжившего дважды за отдых' },
  { id: 'might', name: 'Дар мощи: +2 к основной характеристике (до 24)' }, { id: 'luck', name: 'Дар удачи: единица на d20 перебрасывается' }
];
G.EP.has = function (c, id) { return (c.epic || []).indexOf(id) >= 0; };
G.DV = {};
G.DV.RANKS = ['смертный', 'полубог', 'малое божество', 'божество', 'великое божество'];
// worshippers / epic boons / domains required for each divine rank (rank 1 also needs level 20)
G.DV.NEED = { 1: { wor: 500, boons: 1, dom: 0 }, 2: { wor: 5000, boons: 2, dom: 1 }, 3: { wor: 50000, boons: 4, dom: 2 }, 4: { wor: 500000, boons: 5, dom: 3 } };
G.DV.make = function () { return { rank: 0, worshippers: 0, domains: [], miracles: 0, name: '' }; };
G.DV.need = function (st, r) { var n = G.DV.NEED[r], d = st.div, c = st.pc, miss = []; if (!n) return ['выше некуда']; if (c.lvl < 20) miss.push('уровень ' + c.lvl + '/20'); if (d.worshippers < n.wor) miss.push('верующие ' + d.worshippers + '/' + n.wor); if ((c.epic || []).length < n.boons) miss.push('эпические дары ' + (c.epic || []).length + '/' + n.boons); if (d.domains.length < n.dom) miss.push('домены ' + d.domains.length + '/' + n.dom); return miss; };

// a1yz_classes: v0.6.0 full SRD 5.1 classes (CC-BY-4.0, translated) + original subclasses for the plague setting.
// Data only; the engine (a2zzz_cl.js) gives the mechanical effects. Original (non-SRD) content is marked orig:true.
G.CL = G.CL || {};
(function () {
var R = G.R, CL = G.CL;
CL.ORDER = ['barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'];
CL.SUB_LVL = { barbarian: 3, bard: 3, cleric: 1, druid: 2, fighter: 3, monk: 3, paladin: 3, ranger: 3, rogue: 3, sorcerer: 1, warlock: 1, wizard: 2 };
CL.SUB_TITLE = { barbarian: 'Путь дикости', bard: 'Коллегия бардов', cleric: 'Божественный домен', druid: 'Круг друидов', fighter: 'Воинский архетип', monk: 'Монастырская традиция', paladin: 'Священная клятва', ranger: 'Архетип следопыта', rogue: 'Архетип плута', sorcerer: 'Происхождение чародея', warlock: 'Потусторонний покровитель', wizard: 'Магическая традиция' };
CL.ASI = { def: [4, 8, 12, 16, 19], fighter: [4, 6, 8, 12, 14, 16, 19], rogue: [4, 8, 10, 12, 16, 19] };
CL.PREREQ = { barbarian: { str: 13 }, bard: { cha: 13 }, cleric: { wis: 13 }, druid: { wis: 13 }, fighter: { any: { str: 13, dex: 13 } }, monk: { dex: 13, wis: 13 }, paladin: { str: 13, cha: 13 }, ranger: { dex: 13, wis: 13 }, rogue: { dex: 13 }, sorcerer: { cha: 13 }, warlock: { cha: 13 }, wizard: { int: 13 } };
// proficiencies gained when this class is taken as a SECOND+ class (SRD multiclassing table)
CL.MC_PROF = { barbarian: { armor: ['shield'], weapons: ['simple', 'martial'] }, bard: { armor: ['light'], skills: 1 }, cleric: { armor: ['light', 'medium', 'shield'] }, druid: { armor: ['light', 'medium', 'shield'] }, fighter: { armor: ['light', 'medium', 'shield'], weapons: ['simple', 'martial'] }, monk: { weapons: ['simple', 'shortsword'] }, paladin: { armor: ['light', 'medium', 'shield'], weapons: ['simple', 'martial'] }, ranger: { armor: ['light', 'medium', 'shield'], weapons: ['simple', 'martial'], skills: 1 }, rogue: { armor: ['light'], skills: 1 }, sorcerer: {}, warlock: { armor: ['light'], weapons: ['simple'] }, wizard: {} };
// proficiencies of a class taken at level 1
CL.PROF = { barbarian: { armor: ['light', 'medium', 'shield'], weapons: ['simple', 'martial'] }, bard: { armor: ['light'], weapons: ['simple', 'hand_crossbow', 'longsword', 'rapier', 'shortsword'] }, cleric: { armor: ['light', 'medium', 'shield'], weapons: ['simple'] }, druid: { armor: ['light', 'medium', 'shield'], weapons: ['club', 'dagger', 'dart', 'javelin', 'mace', 'quarterstaff', 'scimitar', 'sickle', 'sling', 'spear'] }, fighter: { armor: ['light', 'medium', 'heavy', 'shield'], weapons: ['simple', 'martial'] }, monk: { armor: [], weapons: ['simple', 'shortsword'] }, paladin: { armor: ['light', 'medium', 'heavy', 'shield'], weapons: ['simple', 'martial'] }, ranger: { armor: ['light', 'medium', 'shield'], weapons: ['simple', 'martial'] }, rogue: { armor: ['light'], weapons: ['simple', 'hand_crossbow', 'longsword', 'rapier', 'shortsword'] }, sorcerer: { armor: [], weapons: ['dagger', 'dart', 'sling', 'quarterstaff', 'light_crossbow'] }, warlock: { armor: ['light'], weapons: ['simple'] }, wizard: { armor: [], weapons: ['dagger', 'dart', 'sling', 'quarterstaff', 'light_crossbow'] } };
CL.SIMPLE = ['club', 'dagger', 'greatclub', 'handaxe', 'javelin', 'light_hammer', 'mace', 'quarterstaff', 'sickle', 'spear', 'light_crossbow', 'dart', 'shortbow', 'sling'];
CL.MONK_W = ['shortsword', 'club', 'dagger', 'handaxe', 'javelin', 'light_hammer', 'mace', 'quarterstaff', 'sickle', 'spear'];
CL.WBASE = { silver_dagger: 'dagger', plus1_dagger: 'dagger', unholy_knife: 'dagger', plus1_mace: 'mace', plus1_sword: 'longsword', plus2_sword: 'longsword', plus3_sword: 'longsword', dawn_blade: 'longsword', plus1_bow: 'longbow', plus2_longbow: 'longbow' };
CL.ARMOR_CAT = function (d) { if (!d) return null; if (d.kind === 'shield') return 'shield'; if (d.kind !== 'armor') return null; return d.cat || (d.dexMax >= 99 ? 'light' : d.dexMax > 0 ? 'medium' : 'heavy'); };

// ---- new SRD items (weapons, armour, foci) ----
var NI = {
  club: { name: 'Дубинка', kind: 'weapon', dmg: '1d4', type: 'дробящий', props: ['light'], cost: 1 },
  greatclub: { name: 'Палица', kind: 'weapon', dmg: '1d8', type: 'дробящий', props: ['two'], cost: 1 },
  javelin: { name: 'Метательное копьё', kind: 'weapon', dmg: '1d6', type: 'колющий', props: ['thrown'], cost: 1 },
  light_hammer: { name: 'Лёгкий молот', kind: 'weapon', dmg: '1d4', type: 'дробящий', props: ['light', 'thrown'], cost: 2 },
  sickle: { name: 'Серп', kind: 'weapon', dmg: '1d4', type: 'рубящий', props: ['light'], cost: 1 },
  dart: { name: 'Дротик', kind: 'weapon', dmg: '1d4', type: 'колющий', props: ['finesse', 'thrown', 'ranged'], cost: 1 },
  sling: { name: 'Праща', kind: 'weapon', dmg: '1d4', type: 'дробящий', props: ['ranged'], cost: 1 },
  scimitar: { name: 'Скимитар', kind: 'weapon', dmg: '1d6', type: 'рубящий', props: ['finesse', 'light'], cost: 25 },
  greatsword: { name: 'Двуручный меч', kind: 'weapon', dmg: '2d6', type: 'рубящий', props: ['heavy', 'two'], cost: 50 },
  maul: { name: 'Кувалда', kind: 'weapon', dmg: '2d6', type: 'дробящий', props: ['heavy', 'two'], cost: 10 },
  glaive: { name: 'Глефа', kind: 'weapon', dmg: '1d10', type: 'рубящий', props: ['heavy', 'two', 'reach'], cost: 20 },
  halberd: { name: 'Алебарда', kind: 'weapon', dmg: '1d10', type: 'рубящий', props: ['heavy', 'two', 'reach'], cost: 20 },
  flail: { name: 'Цеп', kind: 'weapon', dmg: '1d8', type: 'дробящий', props: [], cost: 10 },
  morningstar: { name: 'Моргенштерн', kind: 'weapon', dmg: '1d8', type: 'колющий', props: [], cost: 15 },
  war_pick: { name: 'Боевая кирка', kind: 'weapon', dmg: '1d8', type: 'колющий', props: [], cost: 5 },
  whip: { name: 'Кнут', kind: 'weapon', dmg: '1d4', type: 'рубящий', props: ['finesse', 'reach'], cost: 2 },
  trident: { name: 'Трезубец', kind: 'weapon', dmg: '1d6', type: 'колющий', props: ['thrown', 'versatile'], cost: 5 },
  hand_crossbow: { name: 'Ручной арбалет', kind: 'weapon', dmg: '1d6', type: 'колющий', props: ['ranged', 'light'], cost: 75 },
  padded: { name: 'Стёганый доспех', kind: 'armor', ac: 11, dexMax: 99, stealthDis: true, cost: 5 },
  hide: { name: 'Шкурный доспех', kind: 'armor', ac: 12, dexMax: 2, cost: 10 },
  ring_mail: { name: 'Колечный доспех', kind: 'armor', ac: 14, dexMax: 0, stealthDis: true, cost: 30 },
  half_plate: { name: 'Полулаты', kind: 'armor', ac: 15, dexMax: 2, stealthDis: true, cost: 750 },
  plate: { name: 'Латы', kind: 'armor', ac: 18, dexMax: 0, stealthDis: true, cost: 1500, strReq: 15 },
  wood_shield: { name: 'Деревянный щит', kind: 'shield', ac: 2, cost: 10 },
  lute: { name: 'Лютня', kind: 'gear', cost: 35, focus: 'bard' },
  druid_focus: { name: 'Омела в оплётке (друидический фокус)', kind: 'gear', cost: 1, focus: 'druid' },
  component_pouch: { name: 'Мешочек с компонентами', kind: 'gear', cost: 25, focus: 'any' },
  entertainer_pack: { name: 'Набор артиста', kind: 'gear', cost: 40 },
  dungeoneer_pack: { name: 'Набор исследователя подземелий', kind: 'gear', cost: 12 },
  diplomat_pack: { name: 'Набор дипломата', kind: 'gear', cost: 39 },
  herbalism_kit: { name: 'Набор травника', kind: 'gear', cost: 5 }
};
Object.keys(NI).forEach(function (k) { if (!R.ITEMS[k]) R.ITEMS[k] = NI[k]; });
['arcane_focus'].forEach(function (k) { if (R.ITEMS[k]) R.ITEMS[k].focus = 'arcane'; });
if (R.ITEMS.holy_symbol) R.ITEMS.holy_symbol.focus = 'holy';
CL.NEW_ITEMS = Object.keys(NI);

// ---- new SRD spells (combat-relevant fields mirror a1_rules) ----
var NS = {
  guidance: { name: 'Указание', lvl: 0, t: 'util' }, resistance: { name: 'Сопротивление', lvl: 0, t: 'util' }, spare_the_dying: { name: 'Уход за умирающим', lvl: 0, t: 'util' },
  mage_hand: { name: 'Волшебная рука', lvl: 0, t: 'util' }, minor_illusion: { name: 'Малая иллюзия', lvl: 0, t: 'util' }, prestidigitation: { name: 'Фокусы', lvl: 0, t: 'util' },
  druidcraft: { name: 'Искусство друидов', lvl: 0, t: 'util' }, mending: { name: 'Починка', lvl: 0, t: 'util' }, message: { name: 'Послание', lvl: 0, t: 'util' },
  true_strike: { name: 'Меткий удар', lvl: 0, t: 'util' }, dancing_lights: { name: 'Пляшущие огоньки', lvl: 0, t: 'util' },
  vicious_mockery: { name: 'Злая насмешка', lvl: 0, t: 'save', save: 'wis', dmg: '1d4', scale: true, type: 'психическая', fx: 'mock' },
  produce_flame: { name: 'Сотворение пламени', lvl: 0, t: 'attack', dmg: '1d8', scale: true, type: 'огонь' },
  shillelagh: { name: 'Дубовая сила', lvl: 0, t: 'buff', fx: 'shillelagh', bonus: true },
  poison_spray: { name: 'Ядовитые брызги', lvl: 0, t: 'save', save: 'con', dmg: '1d12', scale: true, type: 'яд' },
  shocking_grasp: { name: 'Электрошок', lvl: 0, t: 'attack', dmg: '1d8', scale: true, type: 'электричество', melee: true },
  acid_splash: { name: 'Брызги кислоты', lvl: 0, t: 'save', save: 'dex', dmg: '1d6', scale: true, type: 'кислота' },
  charm_person: { name: 'Очарование личности', lvl: 1, t: 'control', save: 'wis', fx: 'charm', humanoid: true },
  command: { name: 'Приказ', lvl: 1, t: 'control', save: 'wis', fx: 'grovel' },
  entangle: { name: 'Опутывание', lvl: 1, t: 'control', save: 'str', fx: 'restrained', aoe: 4, conc: true },
  faerie_fire: { name: 'Огонь фей', lvl: 1, t: 'control', save: 'dex', fx: 'outline', aoe: 4, conc: true },
  dissonant_whispers: { name: 'Диссонирующий шёпот', lvl: 1, t: 'save', save: 'wis', dmg: '3d6', type: 'психическая', half: true },
  divine_favor: { name: 'Божественное благоволение', lvl: 1, t: 'buff', fx: 'divine_favor', bonus: true, conc: true },
  heroism: { name: 'Героизм', lvl: 1, t: 'buff', fx: 'heroism', conc: true },
  false_life: { name: 'Ложная жизнь', lvl: 1, t: 'buff', fx: 'false_life' },
  ray_of_sickness: { name: 'Луч болезни', lvl: 1, t: 'attack', dmg: '2d8', type: 'яд', fx: 'poisoned' },
  color_spray: { name: 'Цветной шарик', lvl: 1, t: 'control', fx: 'blind_pool', pool: '6d10' },
  hideous_laughter: { name: 'Жуткий смех', lvl: 1, t: 'control', save: 'wis', fx: 'incap', conc: true },
  bane: { name: 'Порча судьбы', lvl: 1, t: 'control', save: 'cha', fx: 'bane', aoe: 3, conc: true },
  shield_of_faith: { name: 'Щит веры', lvl: 1, t: 'buff', fx: 'shield_faith', bonus: true, conc: true },
  goodberry: { name: 'Чудо-ягоды', lvl: 1, t: 'util' }, detect_magic: { name: 'Обнаружение магии', lvl: 1, t: 'util', rit: true }, identify: { name: 'Опознание', lvl: 1, t: 'util', rit: true },
  comprehend_languages: { name: 'Понимание языков', lvl: 1, t: 'util', rit: true }, speak_with_animals: { name: 'Разговор с животными', lvl: 1, t: 'util', rit: true }, animal_friendship: { name: 'Дружба с животными', lvl: 1, t: 'util' },
  sanctuary: { name: 'Убежище', lvl: 1, t: 'util', bonus: true }, expeditious_retreat: { name: 'Поспешное отступление', lvl: 1, t: 'util', bonus: true }, disguise_self: { name: 'Маскировка', lvl: 1, t: 'util' },
  silent_image: { name: 'Безмолвный образ', lvl: 1, t: 'util' }, alarm: { name: 'Тревога', lvl: 1, t: 'util', rit: true }, find_familiar: { name: 'Поиск фамильяра', lvl: 1, t: 'util', rit: true },
  unseen_servant: { name: 'Невидимый слуга', lvl: 1, t: 'util', rit: true }, purify_food_and_drink: { name: 'Очищение пищи и питья', lvl: 1, t: 'util', rit: true }, detect_poison_and_disease: { name: 'Обнаружение болезней и яда', lvl: 1, t: 'util', rit: true },
  longstrider: { name: 'Скороход', lvl: 1, t: 'util' }, jump: { name: 'Прыжок', lvl: 1, t: 'util' }, feather_fall: { name: 'Падение пёрышком', lvl: 1, t: 'util' }, create_or_destroy_water: { name: 'Сотворение или уничтожение воды', lvl: 1, t: 'util' },
  detect_evil_and_good: { name: 'Обнаружение добра и зла', lvl: 1, t: 'util' },
  barkskin: { name: 'Дубовая кора', lvl: 2, t: 'buff', fx: 'barkskin', conc: true }, flaming_sphere: { name: 'Пылающий шар', lvl: 2, t: 'save', save: 'dex', dmg: '2d6', type: 'огонь', half: true, conc: true },
  moonbeam: { name: 'Лунный луч', lvl: 2, t: 'save', save: 'con', dmg: '2d10', type: 'излучение', half: true, conc: true }, heat_metal: { name: 'Раскалённый металл', lvl: 2, t: 'auto', dmg: '2d8', darts: 1, type: 'огонь', conc: true },
  web: { name: 'Паутина', lvl: 2, t: 'control', save: 'dex', fx: 'restrained', aoe: 3, conc: true }, acid_arrow: { name: 'Кислотная стрела', lvl: 2, t: 'attack', dmg: '4d4', type: 'кислота' },
  blur: { name: 'Размытый образ', lvl: 2, t: 'buff', fx: 'blur', conc: true }, aid: { name: 'Подмога', lvl: 2, t: 'buff', fx: 'aid' }, branding_smite: { name: 'Клеймящая кара', lvl: 2, t: 'buff', fx: 'branding', bonus: true, conc: true },
  magic_weapon: { name: 'Магическое оружие', lvl: 2, t: 'buff', fx: 'magic_weapon', bonus: true, conc: true }, prayer_of_healing: { name: 'Молитва лечения', lvl: 2, t: 'heal', heal: '2d8', nocombat: true },
  invisibility: { name: 'Невидимость', lvl: 2, t: 'util', conc: true }, silence: { name: 'Тишина', lvl: 2, t: 'util', rit: true, conc: true }, suggestion: { name: 'Внушение', lvl: 2, t: 'util', conc: true }, darkness: { name: 'Тьма', lvl: 2, t: 'util', conc: true },
  enhance_ability: { name: 'Улучшение характеристики', lvl: 2, t: 'util', conc: true }, find_steed: { name: 'Поиск скакуна', lvl: 2, t: 'util' }, zone_of_truth: { name: 'Область истины', lvl: 2, t: 'util' }, see_invisibility: { name: 'Видение невидимого', lvl: 2, t: 'util' },
  calm_emotions: { name: 'Умиротворение', lvl: 2, t: 'util', conc: true }, gentle_repose: { name: 'Нетленные останки', lvl: 2, t: 'util', rit: true }, augury: { name: 'Гадание', lvl: 2, t: 'util', rit: true }, animal_messenger: { name: 'Животное-посыльный', lvl: 2, t: 'util', rit: true },
  locate_object: { name: 'Поиск предмета', lvl: 2, t: 'util', conc: true }, knock: { name: 'Открывание', lvl: 2, t: 'util' }, levitate: { name: 'Левитация', lvl: 2, t: 'util', conc: true }, spider_climb: { name: 'Паучье лазание', lvl: 2, t: 'util', conc: true },
  protection_from_poison: { name: 'Защита от яда', lvl: 2, t: 'util' }, continual_flame: { name: 'Вечный огонь', lvl: 2, t: 'util' },
  call_lightning: { name: 'Призыв молнии', lvl: 3, t: 'save', save: 'dex', dmg: '3d10', type: 'электричество', half: true, conc: true }, haste: { name: 'Ускорение', lvl: 3, t: 'buff', fx: 'haste', conc: true },
  hypnotic_pattern: { name: 'Гипнотический узор', lvl: 3, t: 'control', save: 'wis', fx: 'incap', aoe: 4, conc: true }, stinking_cloud: { name: 'Зловонное облако', lvl: 3, t: 'control', save: 'con', fx: 'incap', aoe: 3, conc: true },
  slow: { name: 'Замедление', lvl: 3, t: 'control', save: 'wis', fx: 'slowed', aoe: 3, conc: true }, fear: { name: 'Ужас', lvl: 3, t: 'control', save: 'wis', fx: 'fear', aoe: 3, conc: true },
  bestow_curse: { name: 'Проклятие', lvl: 3, t: 'control', save: 'wis', fx: 'bane', conc: true }, beacon_of_hope: { name: 'Маяк надежды', lvl: 3, t: 'buff', fx: 'beacon', conc: true },
  sleet_storm: { name: 'Метель', lvl: 3, t: 'control', save: 'dex', fx: 'prone', aoe: 4, conc: true },
  remove_curse: { name: 'Снятие проклятия', lvl: 3, t: 'util' }, speak_with_dead: { name: 'Разговор с мёртвыми', lvl: 3, t: 'util' }, daylight: { name: 'Дневной свет', lvl: 3, t: 'util' }, protection_from_energy: { name: 'Защита от энергии', lvl: 3, t: 'util', conc: true },
  conjure_animals: { name: 'Призыв животных', lvl: 3, t: 'util', conc: true }, plant_growth: { name: 'Рост растений', lvl: 3, t: 'util' }, water_breathing: { name: 'Подводное дыхание', lvl: 3, t: 'util', rit: true }, tongues: { name: 'Языки', lvl: 3, t: 'util' },
  magic_circle: { name: 'Магический круг', lvl: 3, t: 'util' }, tiny_hut: { name: 'Крохотная хижина', lvl: 3, t: 'util', rit: true }, glyph_of_warding: { name: 'Охранный знак', lvl: 3, t: 'util' },
  polymorph: { name: 'Превращение', lvl: 4, t: 'util', conc: true }, greater_invisibility: { name: 'Высшая невидимость', lvl: 4, t: 'buff', fx: 'greater_invis', conc: true }, stoneskin: { name: 'Каменная кожа', lvl: 4, t: 'buff', fx: 'stoneskin', conc: true },
  freedom_of_movement: { name: 'Свобода перемещения', lvl: 4, t: 'util' }, confusion: { name: 'Смятение', lvl: 4, t: 'control', save: 'wis', fx: 'incap', aoe: 3, conc: true }, dimension_door: { name: 'Переносящая дверь', lvl: 4, t: 'util', fx: 'flee' },
  black_tentacles: { name: 'Чёрные щупальца', lvl: 4, t: 'control', save: 'dex', fx: 'restrained', aoe: 4, dmg: '3d6', type: 'дробящий', conc: true }, fire_shield: { name: 'Огненный щит', lvl: 4, t: 'buff', fx: 'fire_shield' },
  phantasmal_killer: { name: 'Призрачный убийца', lvl: 4, t: 'save', save: 'wis', dmg: '4d10', type: 'психическая', conc: true }, divination: { name: 'Предсказание', lvl: 4, t: 'util', rit: true }, locate_creature: { name: 'Поиск существа', lvl: 4, t: 'util', conc: true }, compulsion: { name: 'Принуждение', lvl: 4, t: 'util', conc: true },
  cloudkill: { name: 'Смертельное облако', lvl: 5, t: 'save', save: 'con', dmg: '5d8', type: 'яд', half: true, aoe: 6, conc: true }, greater_restoration: { name: 'Высшее восстановление', lvl: 5, t: 'heal', heal: '0', cure: true },
  destructive_wave: { name: 'Разрушительная волна', lvl: 5, t: 'save', save: 'con', dmg: '10d6', type: 'излучение', half: true, aoe: 6 }, commune: { name: 'Общение', lvl: 5, t: 'util', rit: true },
  dominate_person: { name: 'Подчинение личности', lvl: 5, t: 'control', save: 'wis', fx: 'charm', humanoid: true, conc: true }, geas: { name: 'Обет', lvl: 5, t: 'util' }, scrying: { name: 'Наблюдение', lvl: 5, t: 'util', conc: true },
  telekinesis: { name: 'Телекинез', lvl: 5, t: 'util', conc: true }, wall_of_stone: { name: 'Каменная стена', lvl: 5, t: 'util', conc: true }, legend_lore: { name: 'Знание легенд', lvl: 5, t: 'util' }, tree_stride: { name: 'Древесный путь', lvl: 5, t: 'util', conc: true },
  contact_other_plane: { name: 'Связь с иным планом', lvl: 5, t: 'util', rit: true },
  sunbeam: { name: 'Солнечный луч', lvl: 6, t: 'save', save: 'con', dmg: '6d8', type: 'излучение', half: true, aoe: 3, conc: true }, blade_barrier: { name: 'Стена клинков', lvl: 6, t: 'save', save: 'dex', dmg: '6d10', type: 'рубящий', half: true, aoe: 4, conc: true },
  true_seeing: { name: 'Истинное зрение', lvl: 6, t: 'util' }, mass_suggestion: { name: 'Массовое внушение', lvl: 6, t: 'util' }, heroes_feast: { name: 'Пир героев', lvl: 6, t: 'util' }, irresistible_dance: { name: 'Неудержимая пляска', lvl: 6, t: 'control', save: 'wis', fx: 'incap', conc: true },
  prismatic_spray: { name: 'Радужные брызги', lvl: 7, t: 'save', save: 'dex', dmg: '10d6', type: 'огонь', half: true, aoe: 4 }, resurrection: { name: 'Возрождение', lvl: 7, t: 'util' }, divine_word: { name: 'Божественное слово', lvl: 7, t: 'util' }, etherealness: { name: 'Эфирность', lvl: 7, t: 'util' }, teleport: { name: 'Телепортация', lvl: 7, t: 'util' },
  earthquake: { name: 'Землетрясение', lvl: 8, t: 'util', conc: true }, dominate_monster: { name: 'Подчинение чудовища', lvl: 8, t: 'control', save: 'wis', fx: 'charm', conc: true }, feeblemind: { name: 'Слабоумие', lvl: 8, t: 'save', save: 'int', dmg: '4d6', type: 'психическая' }, glibness: { name: 'Красноречие', lvl: 8, t: 'util' }, mind_blank: { name: 'Сокрытие разума', lvl: 8, t: 'util' }, maze: { name: 'Лабиринт', lvl: 8, t: 'util', conc: true },
  time_stop: { name: 'Остановка времени', lvl: 9, t: 'util' }, shapechange: { name: 'Смена облика', lvl: 9, t: 'util', conc: true }, storm_of_vengeance: { name: 'Буря возмездия', lvl: 9, t: 'save', save: 'con', dmg: '10d6', type: 'звук', half: true, aoe: 6, conc: true }
};
Object.keys(NS).forEach(function (k) { if (!R.SPELLS[k]) R.SPELLS[k] = NS[k]; });
// non-SRD spells kept from earlier versions are relabelled as original content of this game
if (R.SPELLS.armor_of_agathys) { R.SPELLS.armor_of_agathys.name = 'Ледяной панцирь'; R.SPELLS.armor_of_agathys.orig = true; }
if (R.SPELLS.hex) R.SPELLS.hex.orig = true;
['detect_magic', 'identify', 'comprehend_languages', 'alarm', 'find_familiar', 'unseen_servant', 'speak_with_animals', 'purify_food_and_drink', 'detect_poison_and_disease', 'silence', 'gentle_repose', 'augury', 'animal_messenger', 'water_breathing', 'tiny_hut', 'divination', 'commune', 'contact_other_plane'].forEach(function (k) { if (R.SPELLS[k]) R.SPELLS[k].rit = true; });

// ---- SRD class spell lists (only spells that exist in this game; v0.6.2 adds the rest) ----
var L = function (s) { return s.split(' '); };
CL.SPELLS = {
  bard: L('vicious_mockery light mage_hand minor_illusion prestidigitation mending message true_strike dancing_lights thunderwave sleep cure_wounds healing_word charm_person faerie_fire dissonant_whispers heroism hideous_laughter bane detect_magic identify comprehend_languages speak_with_animals animal_friendship disguise_self silent_image unseen_servant longstrider feather_fall hold_person shatter lesser_restoration heat_metal invisibility silence suggestion enhance_ability zone_of_truth see_invisibility calm_emotions animal_messenger locate_object knock dispel_magic hypnotic_pattern stinking_cloud fear bestow_curse speak_with_dead plant_growth tongues tiny_hut glyph_of_warding polymorph greater_invisibility freedom_of_movement confusion dimension_door locate_creature compulsion hold_monster mass_cure_wounds raise_dead greater_restoration dominate_person geas scrying legend_lore true_seeing mass_suggestion irresistible_dance regenerate resurrection etherealness teleport dominate_monster feeblemind glibness mind_blank power_word_stun power_word_kill foresight'),
  cleric: L('sacred_flame light thaumaturgy guidance resistance spare_the_dying mending cure_wounds healing_word guiding_bolt bless inflict_wounds protection_from_evil command bane shield_of_faith sanctuary detect_magic purify_food_and_drink detect_poison_and_disease create_or_destroy_water detect_evil_and_good spiritual_weapon hold_person lesser_restoration aid prayer_of_healing silence enhance_ability zone_of_truth calm_emotions gentle_repose augury locate_object protection_from_poison continual_flame spirit_guardians revivify mass_healing_word dispel_magic animate_dead bestow_curse beacon_of_hope remove_curse speak_with_dead daylight protection_from_energy tongues magic_circle glyph_of_warding banishment death_ward guardian_of_faith freedom_of_movement divination locate_creature flame_strike mass_cure_wounds insect_plague raise_dead dispel_evil_and_good greater_restoration commune geas scrying legend_lore harm heal blade_barrier true_seeing heroes_feast fire_storm regenerate plane_shift resurrection divine_word etherealness holy_aura earthquake mass_heal true_resurrection gate'),
  druid: L('produce_flame shillelagh poison_spray guidance resistance druidcraft mending thunderwave cure_wounds healing_word fog_cloud charm_person entangle faerie_fire goodberry detect_magic speak_with_animals animal_friendship purify_food_and_drink detect_poison_and_disease longstrider jump create_or_destroy_water pass_without_trace lesser_restoration barkskin flaming_sphere moonbeam heat_metal enhance_ability animal_messenger locate_object protection_from_poison hold_person call_lightning dispel_magic sleet_storm daylight protection_from_energy conjure_animals plant_growth water_breathing ice_storm blight wall_of_fire polymorph stoneskin freedom_of_movement confusion locate_creature insect_plague mass_cure_wounds greater_restoration geas scrying wall_of_stone tree_stride heal sunbeam heroes_feast fire_storm regenerate plane_shift sunburst earthquake feeblemind foresight true_resurrection shapechange storm_of_vengeance'),
  paladin: L('cure_wounds bless protection_from_evil command divine_favor heroism shield_of_faith detect_magic purify_food_and_drink detect_poison_and_disease detect_evil_and_good lesser_restoration aid branding_smite magic_weapon find_steed zone_of_truth locate_object protection_from_poison revivify dispel_magic remove_curse daylight magic_circle banishment death_ward locate_creature destructive_wave dispel_evil_and_good raise_dead geas'),
  ranger: L('cure_wounds hunters_mark fog_cloud goodberry detect_magic speak_with_animals animal_friendship alarm detect_poison_and_disease longstrider jump pass_without_trace lesser_restoration barkskin silence animal_messenger locate_object protection_from_poison daylight protection_from_energy conjure_animals plant_growth water_breathing stoneskin freedom_of_movement locate_creature tree_stride'),
  sorcerer: L('fire_bolt ray_of_frost chill_touch light mage_hand minor_illusion prestidigitation mending message true_strike dancing_lights poison_spray shocking_grasp acid_splash magic_missile burning_hands thunderwave shield mage_armor sleep fog_cloud charm_person false_life ray_of_sickness color_spray detect_magic comprehend_languages expeditious_retreat disguise_self silent_image jump feather_fall scorching_ray misty_step hold_person shatter web blur invisibility suggestion darkness enhance_ability see_invisibility knock levitate spider_climb fireball lightning_bolt counterspell dispel_magic haste hypnotic_pattern stinking_cloud slow fear sleet_storm daylight protection_from_energy water_breathing tongues ice_storm wall_of_fire banishment polymorph greater_invisibility stoneskin confusion dimension_door blight cone_of_cold hold_monster insect_plague cloudkill dominate_person telekinesis wall_of_stone chain_lightning disintegrate circle_of_death sunbeam true_seeing mass_suggestion finger_of_death fire_storm delayed_blast_fireball plane_shift prismatic_spray etherealness teleport sunburst incendiary_cloud power_word_stun earthquake dominate_monster meteor_swarm power_word_kill wish time_stop gate'),
  warlock: L('eldritch_blast chill_touch mage_hand minor_illusion prestidigitation true_strike poison_spray hex hellish_rebuke armor_of_agathys charm_person protection_from_evil comprehend_languages expeditious_retreat unseen_servant misty_step hold_person shatter invisibility suggestion darkness spider_climb counterspell dispel_magic vampiric_touch hypnotic_pattern fear remove_curse tongues magic_circle banishment blight dimension_door hold_monster scrying contact_other_plane circle_of_death true_seeing mass_suggestion finger_of_death plane_shift etherealness dominate_monster feeblemind glibness power_word_kill foresight'),
  wizard: L('fire_bolt ray_of_frost chill_touch light mage_hand minor_illusion prestidigitation mending message true_strike dancing_lights poison_spray shocking_grasp acid_splash magic_missile burning_hands thunderwave shield mage_armor sleep fog_cloud charm_person false_life ray_of_sickness color_spray hideous_laughter protection_from_evil detect_magic identify comprehend_languages expeditious_retreat disguise_self silent_image alarm find_familiar unseen_servant longstrider jump feather_fall scorching_ray misty_step hold_person shatter web acid_arrow blur flaming_sphere magic_weapon invisibility suggestion darkness see_invisibility gentle_repose locate_object knock levitate spider_climb continual_flame fireball lightning_bolt counterspell dispel_magic vampiric_touch animate_dead haste hypnotic_pattern stinking_cloud slow fear bestow_curse sleet_storm protection_from_energy water_breathing tongues magic_circle tiny_hut glyph_of_warding remove_curse ice_storm wall_of_fire banishment blight polymorph greater_invisibility stoneskin confusion dimension_door black_tentacles fire_shield phantasmal_killer locate_creature cone_of_cold hold_monster cloudkill dominate_person geas scrying telekinesis wall_of_stone legend_lore contact_other_plane chain_lightning disintegrate circle_of_death sunbeam true_seeing mass_suggestion irresistible_dance finger_of_death delayed_blast_fireball plane_shift prismatic_spray etherealness teleport sunburst incendiary_cloud power_word_stun dominate_monster feeblemind mind_blank maze meteor_swarm power_word_kill wish foresight time_stop shapechange gate')
};
// preferred cantrips in order (damage first) - refreshSpells picks the first N by class level
CL.CANTRIPS_PREF = { bard: ['vicious_mockery', 'light', 'minor_illusion', 'mage_hand', 'prestidigitation', 'message'], cleric: ['sacred_flame', 'light', 'thaumaturgy', 'guidance', 'spare_the_dying', 'resistance'], druid: ['produce_flame', 'shillelagh', 'guidance', 'poison_spray', 'druidcraft', 'resistance'], sorcerer: ['fire_bolt', 'ray_of_frost', 'chill_touch', 'light', 'shocking_grasp', 'mage_hand', 'acid_splash'], warlock: ['eldritch_blast', 'chill_touch', 'minor_illusion', 'mage_hand', 'prestidigitation'], wizard: ['fire_bolt', 'ray_of_frost', 'chill_touch', 'light', 'mage_hand', 'shocking_grasp'] };
CL.CANTRIPS_N = { bard: [2, 3, 4], cleric: [3, 4, 5], druid: [2, 3, 4], sorcerer: [4, 5, 6], warlock: [2, 3, 4], wizard: [3, 4, 5] }; // levels 1-3 / 4-9 / 10+
CL.KNOWN = { bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22], sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15] };
CL.CASTER = { bard: 'full', cleric: 'full', druid: 'full', sorcerer: 'full', wizard: 'full', paladin: 'half', ranger: 'half', warlock: 'pact' };
CL.CAST_ABIL = { bard: 'cha', cleric: 'wis', druid: 'wis', sorcerer: 'cha', wizard: 'int', paladin: 'cha', ranger: 'wis', warlock: 'cha' };
CL.PREPARED = { cleric: 1, druid: 1, wizard: 1, paladin: 0.5 };

// ---- fighting styles, invocations, metamagic, pact boons, favoured enemies/terrains ----
CL.STYLES = {
  archery: ['Стрельба', '+2 к броскам атаки дальнобойным оружием.'], defense: ['Оборона', '+1 к КД, пока на тебе доспех.'],
  dueling: ['Дуэлянт', '+2 к урону оружием в одной руке, если в другой нет оружия.'], great_weapon: ['Сражение большим оружием', 'Перебрасываешь 1 и 2 на костях урона двуручным или универсальным оружием в двух руках.'],
  protection: ['Защита', 'Реакцией со щитом накладываешь помеху на атаку по союзнику рядом (нужен союзник).'], two_weapon: ['Сражение двумя оружиями', 'Атака второй рукой добавляет модификатор характеристики к урону.']
};
CL.STYLE_LIST = { fighter: ['archery', 'defense', 'dueling', 'great_weapon', 'protection', 'two_weapon'], paladin: ['defense', 'dueling', 'great_weapon', 'protection'], ranger: ['archery', 'defense', 'dueling', 'two_weapon'] };
CL.INVOC = {
  agonizing_blast: ['Мучительный взрыв', '+ХАР к урону Мистического заряда.', { spell: 'eldritch_blast' }], armor_of_shadows: ['Доспех теней', 'Доспехи мага на себя по желанию, без ячейки.'],
  beast_speech: ['Звериная речь', 'Разговор с животными по желанию.'], beguiling_influence: ['Обворожительное влияние', 'Владение Обманом и Убеждением.'],
  devils_sight: ['Дьявольское зрение', 'Видишь в магической и обычной тьме на 120 футов.'], eldritch_sight: ['Мистическое зрение', 'Обнаружение магии по желанию.'],
  eldritch_spear: ['Мистическое копьё', 'Дальность Мистического заряда 300 футов.', { spell: 'eldritch_blast' }], eyes_rune_keeper: ['Глаза хранителя рун', 'Читаешь любые письмена.'],
  fiendish_vigor: ['Сила исчадия', 'Ложная жизнь на себя по желанию (вне боя).'], gaze_two_minds: ['Взгляд двух умов', 'Смотришь чувствами согласного гуманоида.'],
  mask_many_faces: ['Маска многих лиц', 'Маскировка по желанию.'], misty_visions: ['Туманные видения', 'Безмолвный образ по желанию.'],
  repelling_blast: ['Отталкивающий взрыв', 'Мистический заряд отталкивает цель на 10 футов.', { spell: 'eldritch_blast' }], thief_five_fates: ['Вор пяти судеб', 'Порча судьбы ячейкой договора раз за долгий отдых.'],
  voice_chain_master: ['Голос повелителя цепи', 'Говоришь и видишь через фамильяра.', { boon: 'chain' }], book_ancient_secrets: ['Книга древних тайн', 'Записываешь ритуалы в Книгу теней.', { boon: 'tome' }],
  mire_the_mind: ['Трясина разума', 'Замедление ячейкой договора раз за долгий отдых.', { lvl: 5 }], one_with_shadows: ['Единство с тенями', 'В тусклом свете становишься невидимым, пока не двинешься.', { lvl: 5 }],
  sign_of_ill_omen: ['Знак дурного предзнаменования', 'Проклятие ячейкой договора раз за долгий отдых.', { lvl: 5 }], thirsting_blade: ['Жаждущий клинок', 'Две атаки оружием договора за действие.', { lvl: 5, boon: 'blade' }],
  bewitching_whispers: ['Колдовской шёпот', 'Принуждение ячейкой договора раз за долгий отдых.', { lvl: 7 }], dreadful_word: ['Ужасное слово', 'Смятение ячейкой договора раз за долгий отдых.', { lvl: 7 }],
  sculptor_of_flesh: ['Скульптор плоти', 'Превращение ячейкой договора раз за долгий отдых.', { lvl: 7 }], ascendant_step: ['Восходящий шаг', 'Левитация на себя по желанию.', { lvl: 9 }],
  minions_of_chaos: ['Прислужники хаоса', 'Призыв элементаля раз за долгий отдых.', { lvl: 9 }], otherworldly_leap: ['Потусторонний прыжок', 'Прыжок на себя по желанию.', { lvl: 9 }],
  whispers_of_the_grave: ['Шёпот могилы', 'Разговор с мёртвыми по желанию.', { lvl: 9 }], lifedrinker: ['Пьющий жизнь', 'Оружие договора наносит +ХАР некротического урона.', { lvl: 12, boon: 'blade' }],
  chains_of_carceri: ['Цепи Карцери', 'Удержание чудовища на исчадий, нежить и др. по желанию.', { lvl: 15, boon: 'chain' }], master_of_myriad_forms: ['Мастер множества форм', 'Изменение внешности по желанию.', { lvl: 15 }],
  visions_of_distant_realms: ['Видения далёких миров', 'Магический глаз по желанию.', { lvl: 15 }], witch_sight: ['Ведьмино зрение', 'Видишь истинный облик в 30 футах.', { lvl: 15 }]
};
CL.INVOC_N = [0, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8]; // by warlock level 1..20
CL.BOONS = { chain: ['Договор цепи', 'Фамильяр в особом облике. В бою он помогает: первая атака каждого раунда — с преимуществом (действие «Помощь» фамильяра).'], blade: ['Договор клинка', 'Создаёшь оружие договора и владеешь им; любое рукопашное оружие — с владением.'], tome: ['Договор гримуара', 'Книга теней: три заговора из любых списков.'] };
CL.META = { careful: ['Осторожное заклинание', 1, 'Союзники автоматически спасаются от твоего заклинания.'], distant: ['Дальнее заклинание', 1, 'Дальность вдвое больше.'], empowered: ['Усиленное заклинание', 1, 'Перебросить до ХАР костей урона.'], extended: ['Продлённое заклинание', 1, 'Длительность вдвое больше.'], heightened: ['Повышенное заклинание', 3, 'Первый спасбросок цели — с помехой.'], quickened: ['Ускоренное заклинание', 2, 'Заклинание действием — бонусным действием.'], subtle: ['Неуловимое заклинание', 1, 'Без вербальных и соматических компонентов.'], twinned: ['Удвоенное заклинание', 0, 'Заклинание на одну цель — на вторую цель (очков = круг, заговор 1).'] };
CL.META_N = function (lvl) { return lvl >= 17 ? 4 : lvl >= 10 ? 3 : lvl >= 3 ? 2 : 0; };
CL.FAV_ENEMY = { aberration: 'аберрации', beast: 'звери', celestial: 'небожители', construct: 'конструкты', dragon: 'драконы', elemental: 'элементали', fey: 'феи', fiend: 'исчадия', giant: 'великаны', monstrosity: 'чудовища', ooze: 'слизи', plant: 'растения', undead: 'нежить', humanoid: 'гуманоиды (две расы)' };
CL.TERRAIN = { arctic: 'тундра и льды', coast: 'побережье', desert: 'пустыня', forest: 'лес', grassland: 'равнины', mountain: 'горы', swamp: 'болота', underdark: 'подземье' };
CL.DRAGON = { black: ['чёрный', 'кислота'], blue: ['синий', 'электричество'], brass: ['латунный', 'огонь'], bronze: ['бронзовый', 'электричество'], copper: ['медный', 'кислота'], gold: ['золотой', 'огонь'], green: ['зелёный', 'яд'], red: ['красный', 'огонь'], silver: ['серебряный', 'холод'], white: ['белый', 'холод'] };
CL.HUNTER = { 3: { colossus: ['Убийца колоссов', 'Раз в ход +1к8 урона по раненой цели.'], giant_killer: ['Убийца великанов', 'Реакцией атакуешь большое существо, атаковавшее тебя.'], horde_breaker: ['Сокрушитель орд', 'Раз в ход — дополнительная атака по другому врагу рядом.'] },
  7: { escape_horde: ['Уход от орды', 'Провоцированные атаки по тебе с помехой.'], multiattack_defense: ['Защита от мультиатаки', 'После попадания по тебе +4 к КД против остальных атак того же врага в этот ход.'], steel_will: ['Стальная воля', 'Преимущество на спасброски против испуга.'] },
  11: { volley: ['Залп', 'Действием — дальнобойная атака по каждому врагу.'], whirlwind: ['Вихрь', 'Действием — рукопашная атака по каждому врагу рядом.'] },
  15: { evasion: ['Увёртливость', 'Спасбросок Ловкости на половину урона — 0 при успехе, половина при провале.'], stand_tide: ['Стойкость перед волной', 'Промах врага можно перенаправить в другого врага.'], uncanny_dodge: ['Невероятное уклонение', 'Реакцией вдвое уменьшаешь урон от атаки.'] } };
CL.LAND = { forest: ['barkskin', 'call_lightning', 'plant_growth', 'divination', 'freedom_of_movement', 'tree_stride'], swamp: ['darkness', 'acid_arrow', 'stinking_cloud', 'water_breathing', 'freedom_of_movement', 'locate_creature', 'insect_plague', 'scrying'], mountain: ['spider_climb', 'lightning_bolt', 'stoneskin', 'wall_of_stone'], grassland: ['invisibility', 'pass_without_trace', 'daylight', 'haste', 'divination', 'freedom_of_movement', 'insect_plague'], arctic: ['hold_person', 'slow', 'sleet_storm', 'freedom_of_movement', 'ice_storm', 'cone_of_cold'], coast: ['misty_step', 'water_breathing', 'freedom_of_movement'], desert: ['blur', 'silence', 'protection_from_energy', 'blight', 'wall_of_stone'], underdark: ['spider_climb', 'web', 'stinking_cloud', 'greater_invisibility', 'cloudkill'] };

// ---- class features by level: [name, short text, engine key] ----
var F = function (n, d, k) { return [n, d, k || '']; };
CL.FEAT = {
  barbarian: { 1: [F('Ярость', 'Бонусным действием: +урон рукопашными атаками на Силе, сопротивление дробящему, колющему и рубящему урону, преимущество на проверки и спасброски Силы; без заклинаний. Длится минуту.', 'rage'), F('Защита без доспехов', 'Без доспеха КД = 10 + ЛОВ + ТЕЛ (щит можно).', 'ud_barb')],
    2: [F('Безрассудная атака', 'Первая атака в ход — с преимуществом на Силе, но до твоего следующего хода атаки по тебе тоже с преимуществом.', 'reckless'), F('Чувство опасности', 'Преимущество на спасброски Ловкости от видимых эффектов.', 'danger')],
    3: [F('Путь дикости', 'Выбор пути.', 'sub')], 4: [F('Увеличение характеристик', '+2 к одной или +1 к двум, либо черта.', 'asi')],
    5: [F('Дополнительная атака', 'Две атаки за действие «Атака».', 'extra1'), F('Быстрое передвижение', '+10 футов скорости без тяжёлого доспеха.', '')], 7: [F('Звериное чутьё', 'Преимущество на инициативу.', 'feral')],
    8: [F('Увеличение характеристик', '', 'asi')], 9: [F('Сильный критический удар', '+1 кость оружия при крите.', 'brutal')], 11: [F('Непреклонная ярость', 'В ярости при 0 хитов — спасбросок Телосложения СЛ 10 (+5 за каждый раз), чтобы остаться с 1 хитом.', 'relentless_rage')],
    12: [F('Увеличение характеристик', '', 'asi')], 13: [F('Сильный критический удар', '+2 кости при крите.', 'brutal')], 15: [F('Постоянная ярость', 'Ярость прерывается только при потере сознания или по твоей воле.', '')],
    16: [F('Увеличение характеристик', '', 'asi')], 17: [F('Сильный критический удар', '+3 кости при крите.', 'brutal')], 18: [F('Неукротимая мощь', 'Результат проверки Силы не ниже значения Силы.', 'indom_might')],
    19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Первобытный чемпион', '+4 к Силе и Телосложению (максимум 24); ярость без ограничения.', 'primal')] },
  bard: { 1: [F('Использование заклинаний', 'Харизма; известные заклинания; ритуалы; фокус — музыкальный инструмент.', 'cast'), F('Вдохновение барда', 'Кость вдохновения (к6) ХАР раз за долгий отдых. Вариант одиночной игры: можно вдохновить себя бонусным действием — кость к следующему броску атаки или спасброску.', 'insp')],
    2: [F('Мастер на все руки', 'Половина бонуса мастерства к проверкам без владения.', 'jack'), F('Песнь отдыха', 'На коротком отдыхе +к6 хитов (к8 на 9, к10 на 13, к12 на 17).', 'song')],
    3: [F('Коллегия бардов', 'Выбор коллегии.', 'sub'), F('Компетентность', 'Двойной бонус мастерства в двух навыках.', 'exp2')], 4: [F('Увеличение характеристик', '', 'asi')],
    5: [F('Вдохновение барда (к8)', '', ''), F('Источник вдохновения', 'Вдохновение восстанавливается и на коротком отдыхе.', 'font_insp')], 6: [F('Контрочарование', 'Действием исполнение: преимущество против испуга и очарования для тебя и союзников.', '')],
    8: [F('Увеличение характеристик', '', 'asi')], 10: [F('Вдохновение барда (к10)', '', ''), F('Компетентность', 'Ещё два навыка.', 'exp2'), F('Тайны магии', 'Два заклинания из любых классов.', 'secrets')],
    12: [F('Увеличение характеристик', '', 'asi')], 14: [F('Тайны магии', 'Ещё два заклинания.', 'secrets')], 15: [F('Вдохновение барда (к12)', '', '')], 16: [F('Увеличение характеристик', '', 'asi')],
    18: [F('Тайны магии', 'Ещё два заклинания.', 'secrets')], 19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Превосходное вдохновение', 'Если в начале боя вдохновения нет — одно восстанавливается.', 'sup_insp')] },
  cleric: { 1: [F('Использование заклинаний', 'Мудрость; подготовка из всего списка; ритуалы; фокус — святой символ.', 'cast'), F('Божественный домен', 'Выбор домена.', 'sub')],
    2: [F('Божественный канал', 'Раз за короткий отдых: Изгнание нежити и умение домена.', 'channel')], 4: [F('Увеличение характеристик', '', 'asi')], 5: [F('Уничтожение нежити', 'Изгнанная нежить с ПО ≤ 1/2 уничтожается.', 'destroy')],
    6: [F('Божественный канал (2/отдых)', '', '')], 8: [F('Увеличение характеристик', '', 'asi'), F('Уничтожение нежити (ПО 1)', '', '')], 10: [F('Божественное вмешательство', 'Действием: успех, если к100 ≤ уровня жреца; раз в 7 дней при успехе.', 'intervention')],
    11: [F('Уничтожение нежити (ПО 2)', '', '')], 12: [F('Увеличение характеристик', '', 'asi')], 14: [F('Уничтожение нежити (ПО 3)', '', '')], 16: [F('Увеличение характеристик', '', 'asi')],
    17: [F('Уничтожение нежити (ПО 4)', '', '')], 18: [F('Божественный канал (3/отдых)', '', '')], 19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Божественное вмешательство', 'Срабатывает без броска.', '')] },
  druid: { 1: [F('Друидический язык', 'Тайный язык друидов.', ''), F('Использование заклинаний', 'Мудрость; подготовка из всего списка; ритуалы; фокус — друидический.', 'cast')],
    2: [F('Дикий облик', 'Действием принимаешь облик зверя (ПО 1/4, без плавания и полёта) дважды за короткий отдых.', 'wild'), F('Круг друидов', 'Выбор круга.', 'sub')], 4: [F('Дикий облик (ПО 1/2)', 'Без полёта.', ''), F('Увеличение характеристик', '', 'asi')],
    8: [F('Дикий облик (ПО 1)', '', ''), F('Увеличение характеристик', '', 'asi')], 12: [F('Увеличение характеристик', '', 'asi')], 16: [F('Увеличение характеристик', '', 'asi')],
    18: [F('Безвременное тело', 'Стареешь в 10 раз медленнее.', ''), F('Звериные заклинания', 'Можешь колдовать в диком облике.', 'beast_spells')], 19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Архидруид', 'Дикий облик без ограничений.', 'archdruid')] },
  fighter: { 1: [F('Боевой стиль', 'Выбор стиля.', 'style'), F('Второе дыхание', 'Бонусным действием 1к10 + уровень воина хитов, раз за короткий отдых.', 'second_wind')],
    2: [F('Всплеск действий', 'Ещё одно действие в ход, раз за короткий отдых.', 'surge')], 3: [F('Воинский архетип', 'Выбор архетипа.', 'sub')], 4: [F('Увеличение характеристик', '', 'asi')],
    5: [F('Дополнительная атака', 'Две атаки за действие.', 'extra1')], 6: [F('Увеличение характеристик', '', 'asi')], 8: [F('Увеличение характеристик', '', 'asi')],
    9: [F('Несгибаемый', 'Переброс проваленного спасброска, раз за долгий отдых.', 'indomitable')], 11: [F('Дополнительная атака (3)', '', 'extra2')], 12: [F('Увеличение характеристик', '', 'asi')],
    13: [F('Несгибаемый (2)', '', '')], 14: [F('Увеличение характеристик', '', 'asi')], 16: [F('Увеличение характеристик', '', 'asi')], 17: [F('Всплеск действий (2)', '', ''), F('Несгибаемый (3)', '', '')],
    19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Дополнительная атака (4)', '', 'extra3')] },
  monk: { 1: [F('Защита без доспехов', 'Без доспеха и щита КД = 10 + ЛОВ + МДР.', 'ud_monk'), F('Боевые искусства', 'Монашеское оружие и безоружный удар: ЛОВ вместо СИЛ, кость боевых искусств (к4), безоружный удар бонусным действием после атаки.', 'martial')],
    2: [F('Ци', 'Очки ци = уровень монаха, восстанавливаются на коротком отдыхе: Шквал ударов, Терпеливая оборона, Поступь ветра.', 'ki'), F('Движение без доспехов', '+10 футов скорости.', '')],
    3: [F('Монастырская традиция', 'Выбор традиции.', 'sub'), F('Отражение снарядов', 'Реакцией уменьшаешь урон от дальнобойной атаки на 1к10 + ЛОВ + уровень монаха.', 'deflect')], 4: [F('Увеличение характеристик', '', 'asi'), F('Медленное падение', '', '')],
    5: [F('Дополнительная атака', '', 'extra1'), F('Ошеломляющий удар', '1 ци при попадании: спасбросок Телосложения или цель ошеломлена до конца твоего следующего хода. Кость боевых искусств к6.', 'stun')],
    6: [F('Энергетические удары', 'Безоружные удары магические.', ''), F('Движение без доспехов (+15)', '', '')], 7: [F('Увёртливость', 'Спасбросок Ловкости на половину урона: успех — 0, провал — половина.', 'evasion'), F('Спокойствие разума', 'Действием снимаешь с себя очарование или испуг.', '')],
    8: [F('Увеличение характеристик', '', 'asi')], 10: [F('Чистота тела', 'Иммунитет к болезням и яду.', 'purity')], 11: [F('Кость боевых искусств к8', '', '')], 12: [F('Увеличение характеристик', '', 'asi')],
    13: [F('Язык солнца и луны', 'Понимаешь любой язык.', '')], 14: [F('Алмазная душа', 'Владение всеми спасбросками; 1 ци — переброс проваленного.', 'diamond')], 15: [F('Безвременное тело', '', '')], 16: [F('Увеличение характеристик', '', 'asi')],
    17: [F('Кость боевых искусств к10', '', '')], 18: [F('Пустое тело', '4 ци — невидимость и сопротивление урону на минуту.', '')], 19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Совершенство', 'Если в начале боя ци нет — восстанавливаешь 4.', 'perfect')] },
  paladin: { 1: [F('Божественное чувство', 'Чуешь исчадий, нежить и небожителей рядом; 1 + ХАР раз за долгий отдых.', 'sense'), F('Наложение рук', 'Запас исцеления = 5 × уровень паладина за долгий отдых; 5 очков снимают болезнь или яд.', 'lay')],
    2: [F('Боевой стиль', 'Выбор стиля.', 'style'), F('Использование заклинаний', 'Харизма; подготовка: ХАР + половина уровня.', 'cast'), F('Божественная кара', 'При попадании рукопашным тратишь ячейку: +2к8 излучения (+1к8 за круг выше 1, максимум 5к8; +1к8 по нежити и исчадиям).', 'smite')],
    3: [F('Божественное здоровье', 'Иммунитет к болезням.', 'div_health'), F('Священная клятва', 'Выбор клятвы и Божественный канал (раз за короткий отдых).', 'sub')], 4: [F('Увеличение характеристик', '', 'asi')], 5: [F('Дополнительная атака', '', 'extra1')],
    6: [F('Аура защиты', '+ХАР (минимум +1) ко всем спасброскам.', 'aura_prot')], 8: [F('Увеличение характеристик', '', 'asi')], 10: [F('Аура отваги', 'Тебя нельзя испугать.', 'aura_courage')],
    11: [F('Улучшенная божественная кара', '+1к8 излучения каждым попаданием рукопашным оружием.', 'imp_smite')], 12: [F('Увеличение характеристик', '', 'asi')], 14: [F('Очищающее касание', 'Снимаешь заклинание с себя, ХАР раз за долгий отдых.', '')],
    16: [F('Увеличение характеристик', '', 'asi')], 18: [F('Улучшение аур (30 футов)', '', '')], 19: [F('Увеличение характеристик', '', 'asi')] },
  ranger: { 1: [F('Избранный враг', 'Преимущество на Выживание по их следам и на Интеллект о них; язык.', 'fe'), F('Исследователь природы', 'Избранная местность: не замедляешься, не теряешься, двойной бонус мастерства на Интеллект и Мудрость о ней.', 'terrain')],
    2: [F('Боевой стиль', 'Выбор стиля.', 'style'), F('Использование заклинаний', 'Мудрость; известные заклинания.', 'cast')], 3: [F('Архетип следопыта', 'Выбор архетипа.', 'sub'), F('Первозданная осведомлённость', '1 ячейка — чуешь избранных врагов рядом.', '')],
    4: [F('Увеличение характеристик', '', 'asi')], 5: [F('Дополнительная атака', '', 'extra1')], 6: [F('Избранный враг и местность (+1)', '', 'fe_terrain')], 8: [F('Увеличение характеристик', '', 'asi'), F('Шаг по земле', 'Труднопроходимая природная местность не замедляет.', '')],
    10: [F('Исследователь природы (+1)', '', 'terrain'), F('Маскировка на виду', '+10 к Скрытности, пока не двигаешься.', '')], 12: [F('Увеличение характеристик', '', 'asi')], 14: [F('Избранный враг (+1)', '', 'fe'), F('Исчезновение', 'Засада бонусным действием; не выследить магией.', '')],
    16: [F('Увеличение характеристик', '', 'asi')], 18: [F('Дикие чувства', 'Нет помехи против невидимых врагов рядом.', '')], 19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Убийца врагов', 'Раз в ход +МДР к атаке или урону по избранному врагу.', 'foe_slayer')] },
  rogue: { 1: [F('Компетентность', 'Двойной бонус мастерства в двух навыках (или навыке и воровских инструментах).', 'exp2'), F('Скрытая атака', 'Раз в ход +к6 за каждые 2 уровня плута при преимуществе (или в первом раунде, если ты первым).', 'sneak'), F('Воровской жаргон', '', '')],
    2: [F('Хитрое действие', 'Рывок, Отход или Засада бонусным действием.', 'cunning')], 3: [F('Архетип плута', 'Выбор архетипа.', 'sub')], 4: [F('Увеличение характеристик', '', 'asi')],
    5: [F('Невероятное уклонение', 'Реакцией вдвое уменьшаешь урон от атаки.', 'uncanny')], 6: [F('Компетентность', 'Ещё два навыка.', 'exp2')], 7: [F('Увёртливость', '', 'evasion')], 8: [F('Увеличение характеристик', '', 'asi')],
    10: [F('Увеличение характеристик', '', 'asi')], 11: [F('Надёжный талант', 'На проверках навыков с владением минимум 10 на кости.', 'reliable')], 12: [F('Увеличение характеристик', '', 'asi')], 14: [F('Слепое зрение', 'Чуешь скрытых врагов в 10 футах.', '')],
    15: [F('Скользкий разум', 'Владение спасбросками Мудрости.', 'slippery')], 16: [F('Увеличение характеристик', '', 'asi')], 18: [F('Неуловимость', 'Атаки по тебе не получают преимущества.', 'elusive')], 19: [F('Увеличение характеристик', '', 'asi')],
    20: [F('Удача', 'Промах становится попаданием, раз за короткий отдых.', 'stroke')] },
  sorcerer: { 1: [F('Использование заклинаний', 'Харизма; известные заклинания; фокус — магический.', 'cast'), F('Происхождение чародея', 'Выбор происхождения.', 'sub')],
    2: [F('Источник магии', 'Очки чародейства = уровень чародея; гибкое колдовство: ячейки ↔ очки.', 'font')], 3: [F('Метамагия', 'Два варианта метамагии.', 'meta')], 4: [F('Увеличение характеристик', '', 'asi')],
    8: [F('Увеличение характеристик', '', 'asi')], 10: [F('Метамагия (+1)', '', 'meta')], 12: [F('Увеличение характеристик', '', 'asi')], 16: [F('Увеличение характеристик', '', 'asi')], 17: [F('Метамагия (+1)', '', 'meta')],
    19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Чародейское восстановление', '4 очка чародейства на коротком отдыхе.', 'sorc_rest')] },
  warlock: { 1: [F('Потусторонний покровитель', 'Выбор покровителя.', 'sub'), F('Магия договора', 'Харизма; ячейки одного круга, восстанавливаются на коротком отдыхе.', 'cast')],
    2: [F('Таинственные воззвания', 'Два воззвания (больше с уровнями).', 'invoc')], 3: [F('Дар договора', 'Цепь, клинок или гримуар.', 'boon')], 4: [F('Увеличение характеристик', '', 'asi')],
    8: [F('Увеличение характеристик', '', 'asi')], 11: [F('Таинственный арканум (6 круг)', 'Раз за долгий отдых без ячейки.', 'arcanum')], 12: [F('Увеличение характеристик', '', 'asi')], 13: [F('Таинственный арканум (7 круг)', '', 'arcanum')],
    15: [F('Таинственный арканум (8 круг)', '', 'arcanum')], 16: [F('Увеличение характеристик', '', 'asi')], 17: [F('Таинственный арканум (9 круг)', '', 'arcanum')], 19: [F('Увеличение характеристик', '', 'asi')],
    20: [F('Таинственный мастер', 'Раз за долгий отдых минутой мольбы вернуть все ячейки договора.', 'eld_master')] },
  wizard: { 1: [F('Использование заклинаний', 'Интеллект; книга заклинаний (6 заклинаний 1 круга, +2 за уровень); подготовка ИНТ + уровень; ритуалы из книги.', 'cast'), F('Магическое восстановление', 'Раз в день на коротком отдыхе ячейки суммой до половины уровня волшебника.', 'arc_rec')],
    2: [F('Магическая традиция', 'Выбор школы.', 'sub')], 4: [F('Увеличение характеристик', '', 'asi')], 8: [F('Увеличение характеристик', '', 'asi')], 12: [F('Увеличение характеристик', '', 'asi')], 16: [F('Увеличение характеристик', '', 'asi')],
    18: [F('Мастерство заклинаний', 'Одно заклинание 1 и одно 2 круга — по желанию без ячейки.', 'mastery')], 19: [F('Увеличение характеристик', '', 'asi')], 20: [F('Фирменные заклинания', 'Два заклинания 3 круга всегда подготовлены, по разу без ячейки.', '')] }
};
CL.FEAT_EXTRA = { // level-dependent wording appended (pact/arcanum from the old tables stays in R.CLASSES[cls].feats)
};

// ---- subclasses: SRD (one per class) + two originals each ----
CL.SUBS = {
  barbarian: {
    berserker: { name: 'Путь берсерка', srd: true, f: { 3: [F('Бешенство', 'Входя в ярость, можешь впасть в бешенство: атака оружием бонусным действием каждый ход; после — 1 степень истощения.', 'frenzy')], 6: [F('Бездумная ярость', 'В ярости тебя нельзя очаровать или испугать.', 'mindless')], 10: [F('Пугающее присутствие', 'Действием пугаешь врага (спасбросок Мудрости).', 'intim_presence')], 14: [F('Ответный удар', 'Реакцией атакуешь врага рядом, ранившего тебя.', 'retaliation')] } },
    plague_beast: { name: 'Путь Чумного Зверя', orig: true, f: { 3: [F('Гнилая ярость', 'В ярости первое попадание в ход наносит +1к6 урона ядом (нежити — нет).', 'rot_rage'), F('Чумная шкура', 'Иммунитет к Пепельной сыпи и другим болезням.', 'immune_disease')], 6: [F('Миазмы', 'Враг, атакующий тебя в ярости вплотную, проходит спасбросок Телосложения (СЛ 8 + мастерство + ТЕЛ) или атакует с помехой — его мутит.', 'miasma')], 10: [F('Падальщик', 'Убив врага в ярости, восстанавливаешь хиты = ТЕЛ (минимум 1).', 'scavenger')], 14: [F('Носитель мора', 'В ярости — сопротивление яду и некротическому урону.', 'plague_bearer')] } },
    ash_oath: { name: 'Путь Пепельного Обета', orig: true, f: { 3: [F('Пепельная броня', 'Входя в ярость, получаешь временные хиты = уровень варвара.', 'ash_armor')], 6: [F('Горький пепел', 'Преимущество на спасброски против испуга и очарования.', 'bitter_ash')], 10: [F('Тлеющие следы', 'Сопротивление урону огнём.', 'resist_fire')], 14: [F('Пепельная буря', 'В ярости, когда по тебе попадает враг рядом, он получает 2к6 огнём (раз в раунд).', 'ash_storm')] } }
  },
  bard: {
    lore: { name: 'Коллегия знаний', srd: true, f: { 3: [F('Дополнительные владения', 'Три навыка на выбор.', 'bonus_skills3'), F('Острые слова', 'Реакцией тратишь вдохновение и вычитаешь кость из броска атаки врага.', 'cutting')], 6: [F('Дополнительные тайны магии', 'Два заклинания из любых классов.', 'secrets')], 14: [F('Непревзойдённое мастерство', 'Тратишь вдохновение на свою проверку характеристики.', '')] } },
    dirge: { name: 'Коллегия Погребальных Плачей', orig: true, f: { 3: [F('Плач по живым', 'Бонусным действием тратишь вдохновение: враг проходит спасбросок Мудрости или получает некротический урон = кость + ХАР.', 'dirge'), F('Погребальное знание', 'Владение Религией и Медициной.', 'dirge_skills')], 6: [F('Последний куплет', 'Раз за долгий отдых, упав до 0 хитов, встаёшь с хитами = кость вдохновения + уровень барда.', 'last_verse')], 14: [F('Реквием', 'Раз за долгий отдых действием: враги рядом проходят спасбросок Мудрости или бегут в ужасе.', 'requiem')] } },
    masks: { name: 'Коллегия Масок', orig: true, f: { 3: [F('Сто лиц', 'Владение Обманом и набором для грима; маскировка бонусным действием.', 'masks_skills'), F('Подмена', 'Когда по тебе попадают, реакцией тратишь вдохновение и прибавляешь кость к КД против этой атаки.', 'mask_parry')], 6: [F('Чужая тень', 'Преимущество на Обман и Скрытность, пока на тебе чужая личина.', '')], 14: [F('Маска короля', 'Раз за долгий отдых: враги-гуманоиды проходят спасбросок Мудрости или не атакуют тебя раунд.', 'king_mask')] } }
  },
  cleric: {
    life: { name: 'Домен жизни', srd: true, spells: { 1: ['bless', 'cure_wounds'], 3: ['lesser_restoration', 'spiritual_weapon'], 5: ['beacon_of_hope', 'revivify'], 7: ['death_ward', 'guardian_of_faith'], 9: ['mass_cure_wounds', 'raise_dead'] }, f: { 1: [F('Дополнительное владение', 'Тяжёлые доспехи.', 'heavy'), F('Последователь жизни', 'Лечащие заклинания восстанавливают ещё 2 + круг.', 'disciple')], 2: [F('Канал: Сохранение жизни', 'Восстанавливаешь хиты = 5 × уровень жреца (не выше половины максимума).', 'preserve')], 6: [F('Благословенный целитель', 'Леча других, лечишь и себя на 2 + круг.', '')], 8: [F('Божественный удар', 'Раз в ход +1к8 излучения оружием (2к8 на 14 ур.).', 'div_strike')], 17: [F('Высшее исцеление', 'Кости лечения дают максимум.', 'supreme')] } },
    ash: { name: 'Домен Пепла', orig: true, spells: { 1: ['burning_hands', 'protection_from_evil'], 3: ['scorching_ray', 'flaming_sphere'], 5: ['fireball', 'daylight'], 7: ['wall_of_fire', 'guardian_of_faith'], 9: ['flame_strike', 'dispel_evil_and_good'] }, f: { 1: [F('Дополнительное владение', 'Воинское оружие.', 'martial_w'), F('Пепельный обряд', 'Заговор «Священное пламя» поджигает: нежить, проваливая спасбросок, не может использовать стойкость нежити.', 'ash_rite')], 2: [F('Канал: Очищающий костёр', 'Враги рядом: спасбросок Ловкости, 2к10 + уровень жреца огнём (половина при успехе).', 'pyre')], 6: [F('Пепел к пеплу', 'Сопротивление огню.', 'resist_fire')], 8: [F('Могучее колдовство', '+МДР к урону заговорами.', 'potent')], 17: [F('Неугасимый', 'Сопротивление некротическому урону; убивая огнём, восстанавливаешь 1к10 хитов (раз в ход).', 'unquenched')] } },
    silent: { name: 'Домен Тихой Матери', orig: true, spells: { 1: ['sleep', 'bane'], 3: ['silence', 'gentle_repose'], 5: ['speak_with_dead', 'revivify'], 7: ['death_ward', 'banishment'], 9: ['raise_dead', 'hold_monster'] }, f: { 1: [F('Колыбельная', 'Заговор «Уход за умирающим»; лечение существа с 0 хитов даёт максимум на костях.', 'lullaby')], 2: [F('Канал: Безмолвие', 'Один враг: спасбросок Мудрости или пропускает свой следующий ход.', 'hush')], 6: [F('Тишина савана', 'Сопротивление некротическому урону.', 'resist_necro')], 8: [F('Могучее колдовство', '+МДР к урону заговорами.', 'potent')], 17: [F('Хранительница порога', 'Раз за долгий отдых, упав до 0 хитов, остаёшься с 1 хитом и временными хитами = уровень жреца.', 'threshold')] } }
  },
  druid: {
    land: { name: 'Круг земли', srd: true, f: { 2: [F('Дополнительный заговор', 'Ещё один заговор друида.', 'bonus_cantrip'), F('Естественное восстановление', 'Раз в день на коротком отдыхе ячейки суммой до половины уровня друида.', 'nat_rec')], 3: [F('Заклинания круга', 'Заклинания избранной местности всегда подготовлены.', 'land')], 6: [F('Шаг по земле', '', '')], 10: [F('Оберег природы', 'Иммунитет к яду и болезням; элементали и феи не очаруют и не испугают.', 'nature_ward')], 14: [F('Убежище природы', 'Звери и растения медлят нападать на тебя.', '')] } },
    rot: { name: 'Круг Гнили', orig: true, f: { 2: [F('Гнилостный облик', 'Атаки в диком облике +1к4 урона ядом.', 'rot_shape'), F('Сеятель плесени', 'Заговор «Ядовитые брызги».', 'rot_cantrip')], 6: [F('Плоть, что помнит', 'Сопротивление яду; иммунитет к болезням.', 'rot_flesh')], 10: [F('Споровое облако', 'Раз за короткий отдых действием: враги рядом — спасбросок Телосложения или отравлены.', 'spores')], 14: [F('Круговорот', 'Раз за долгий отдых, упав до 0, встаёшь с хитами = уровень друида.', 'cycle')] } },
    crows: { name: 'Круг Пепельных Ворон', orig: true, f: { 2: [F('Вестник', 'Бонусным действием ворон отвлекает врага: следующая атака по нему — с преимуществом (МДР раз за долгий отдых).', 'crow_herald')], 6: [F('Крыло тени', 'Преимущество на Скрытность в сумерках и темноте.', '')], 10: [F('Стая', 'Раз за короткий отдых действием: враги рядом — спасбросок Ловкости, 3к8 колющего (половина при успехе).', 'flock')], 14: [F('Пепельное перерождение', 'Раз за долгий отдых, упав до 0, рассыпаешься стаей и встаёшь с половиной хитов.', 'ash_rebirth')] } }
  },
  fighter: {
    champion: { name: 'Чемпион', srd: true, f: { 3: [F('Улучшенный критический удар', 'Крит на 19–20.', 'crit19')], 7: [F('Выдающийся атлет', 'Половина мастерства (вверх) к проверкам СИЛ, ЛОВ, ТЕЛ без владения.', 'athlete')], 10: [F('Дополнительный боевой стиль', 'Второй стиль.', 'style2')], 15: [F('Превосходный критический удар', 'Крит на 18–20.', 'crit18')], 18: [F('Выживший', 'В начале хода +5 + ТЕЛ хитов, если хитов меньше половины.', 'survivor')] } },
    warden: { name: 'Чумной страж', orig: true, f: { 3: [F('Карантинная метка', 'Бонусным действием метишь врага: раз в ход +1к8 урона по нему (2к8 на 15 ур.).', 'qmark')], 7: [F('Закалённый мором', 'Преимущество на спасброски против болезней и ядов.', 'hardened')], 10: [F('Кордон', '+1 к КД, пока у тебя доспех и щит.', 'cordon')], 15: [F('Жёсткий карантин', 'Метка: 2к8.', '')], 18: [F('Последний на стене', 'При хитах меньше половины — сопротивление дробящему, колющему и рубящему урону.', 'last_wall')] } },
    banner: { name: 'Знаменосец', orig: true, f: { 3: [F('Клич знамени', 'Второе дыхание даёт ещё временные хиты = уровень воина; владение Убеждением.', 'rally')], 7: [F('Несломленный', 'Преимущество на спасброски против испуга.', 'unbroken')], 10: [F('Удар древком', 'Раз в ход при попадании враг проходит спасбросок Силы или сбит с ног.', 'banner_strike')], 15: [F('Второе знамя', 'Второе дыхание — дважды за отдых.', 'sw2')], 18: [F('Неувядающая слава', 'Всплеск действий восстанавливает 2 × уровень воина хитов.', 'glory')] } }
  },
  monk: {
    open_hand: { name: 'Путь открытой ладони', srd: true, f: { 3: [F('Техника открытой ладони', 'Попадание Шквалом: спасбросок Ловкости или цель сбита с ног.', 'open_hand')], 6: [F('Целостность тела', 'Действием 3 × уровень монаха хитов, раз за долгий отдых.', 'wholeness')], 11: [F('Спокойствие', 'После долгого отдыха — эффект «Убежища».', '')], 17: [F('Дрожащая ладонь', '3 ци при попадании: позже — спасбросок Телосложения или 10к10 некротического урона (половина при успехе).', 'quivering')] } },
    ash_shroud: { name: 'Путь Пепельного Савана', orig: true, f: { 3: [F('Пепельный удар', '1 ци при попадании безоружным: +2к6 огнём.', 'ash_strike'), F('Саван', '2 ци бонусным действием: атаки по тебе с помехой до твоего следующего хода.', 'shroud')], 6: [F('Тлеющая плоть', 'Сопротивление огню.', 'resist_fire')], 11: [F('Пепельный шаг', '2 ци бонусным действием: следующая атака — с преимуществом.', 'ash_step')], 17: [F('Последний костёр', '4 ци действием: враги рядом — спасбросок Ловкости, 8к6 огнём (половина).', 'last_pyre')] } },
    bell: { name: 'Путь Колокола', orig: true, f: { 3: [F('Удар колокола', '1 ци при попадании: +1к6 звуком, спасбросок Телосложения или цель атакует с помехой до конца своего хода.', 'bell_strike')], 6: [F('Гул', 'Сопротивление урону звуком.', 'resist_thunder')], 11: [F('Набат', 'Раз за короткий отдых действием: враги рядом — спасбросок Мудрости или испуганы.', 'alarm_bell')], 17: [F('Последний удар', '5 ци при попадании: спасбросок Телосложения, 10к10 звуком (половина при успехе).', 'last_toll')] } }
  },
  paladin: {
    devotion: { name: 'Клятва преданности', srd: true, spells: { 3: ['protection_from_evil', 'sanctuary'], 5: ['lesser_restoration', 'zone_of_truth'], 9: ['beacon_of_hope', 'dispel_magic'], 13: ['freedom_of_movement', 'guardian_of_faith'], 17: ['commune', 'flame_strike'] }, f: { 3: [F('Канал: Священное оружие', '+ХАР к атакам оружием на минуту.', 'sacred_weapon'), F('Канал: Изгнание нечестивых', 'Исчадия и нежить бегут (спасбросок Мудрости).', 'turn_unholy')], 7: [F('Аура преданности', 'Тебя нельзя очаровать.', 'aura_devotion')], 15: [F('Чистота духа', 'Всегда под «Защитой от добра и зла».', 'purity_spirit')], 20: [F('Святой нимб', 'Раз за долгий отдых: минуту враги рядом получают 10 излучения в начале твоего хода.', 'nimbus')] } },
    quarantine: { name: 'Клятва Карантина', orig: true, spells: { 3: ['protection_from_evil', 'detect_poison_and_disease'], 5: ['lesser_restoration', 'protection_from_poison'], 9: ['remove_curse', 'magic_circle'], 13: ['freedom_of_movement', 'death_ward'], 17: ['greater_restoration', 'geas'] }, f: { 3: [F('Канал: Печать карантина', 'Враг: спасбросок Мудрости или опутан на минуту.', 'seal'), F('Канал: Очищение', 'Снимаешь болезнь и яд с себя и восстанавливаешь 2 × уровень паладина хитов.', 'cleanse')], 7: [F('Аура очищения', 'Преимущество на спасброски против болезней и ядов.', 'hardened')], 15: [F('Неприкосновенный', 'Иммунитет к яду.', 'immune_poison')], 20: [F('Чумной суд', 'Раз за долгий отдых: минуту оружие +2к8 излучения.', 'plague_judgment')] } },
    last_light: { name: 'Клятва Последнего Света', orig: true, spells: { 3: ['bless', 'healing_word'], 5: ['aid', 'continual_flame'], 9: ['daylight', 'revivify'], 13: ['guardian_of_faith', 'death_ward'], 17: ['mass_cure_wounds', 'flame_strike'] }, f: { 3: [F('Канал: Свеча в ночи', 'Минуту оружие наносит +ХАР урона излучением.', 'candle'), F('Канал: Не угаснет', 'Восстанавливаешь 2к8 + уровень паладина хитов.', 'not_fade')], 7: [F('Аура тепла', 'Сопротивление холоду и некротическому урону.', 'warmth')], 15: [F('Свет в груди', 'Раз за долгий отдых, упав до 0, остаёшься с 1 хитом.', 'inner_light')], 20: [F('Последний рассвет', 'Раз за долгий отдых: минуту +2к8 излучения оружием, лечение — максимум.', 'last_dawn')] } }
  },
  ranger: {
    hunter: { name: 'Охотник', srd: true, f: { 3: [F('Добыча охотника', 'Выбор: убийца колоссов, убийца великанов или сокрушитель орд.', 'hunter3')], 7: [F('Защитная тактика', 'Выбор умения.', 'hunter7')], 11: [F('Мультиатака', 'Залп или вихрь.', 'hunter11')], 15: [F('Превосходная защита охотника', 'Выбор умения.', 'hunter15')] } },
    grave: { name: 'Охотник за нежитью', orig: true, f: { 3: [F('Серебряная клятва', 'Раз в ход +1к6 излучения по нежити (2к6 на 11 ур.).', 'silver_oath'), F('Чутьё мертвеца', 'Чуешь нежить в 60 футах.', '')], 7: [F('Холодная кровь', 'Преимущество на спасброски против испуга и паралича.', 'cold_blood')], 11: [F('Пепел к пеплу', 'Убив нежить, сразу атакуешь ещё раз.', 'ash_to_ash')], 15: [F('Неумолимый', 'Сопротивление некротическому урону.', 'resist_necro')] } },
    mire: { name: 'Болотный проводник', orig: true, f: { 3: [F('Трясина', 'Бонусным действием: враг — спасбросок Силы или опутан (МДР раз за долгий отдых).', 'quagmire'), F('Свой в болоте', 'Преимущество на Скрытность и Выживание в болотах.', '')], 7: [F('Гнилая вода', 'Иммунитет к болезням.', 'immune_disease')], 11: [F('Удар из тумана', 'Первая атака в бою — с преимуществом и +2к6 урона.', 'fog_strike')], 15: [F('Трясина поглощает', 'Опутанные тобой враги получают 2к6 в начале своего хода.', 'swallow')] } }
  },
  rogue: {
    thief: { name: 'Вор', srd: true, f: { 3: [F('Быстрые руки', 'Хитрым действием — Ловкость рук, инструменты, предмет.', ''), F('Работа на втором этаже', 'Лазание без замедления.', '')], 9: [F('Высшая скрытность', 'Преимущество на Скрытность при медленном движении.', 'supreme_sneak')], 13: [F('Использование магических устройств', 'Игнорируешь требования классов и рас к предметам.', '')], 17: [F('Рефлексы вора', 'В первом раунде боя — два хода.', 'reflexes')] } },
    plague_doctor: { name: 'Чумной лекарь', orig: true, f: { 3: [F('Склянки', 'Бонусным действием смазываешь клинок: следующее попадание +2к6 ядом (ИНТ раз за долгий отдых, минимум 1).', 'vial'), F('Клюв и скальпель', 'Владение Медициной и набором травника.', 'doctor_skills')], 9: [F('Привычка к мору', 'Сопротивление яду; иммунитет к болезням.', 'used_to_plague')], 13: [F('Чумная склянка', 'Раз за короткий отдых действием: враги рядом — спасбросок Телосложения, 4к6 ядом и отравление (половина без отравления).', 'plague_flask')], 17: [F('Вскрытие', 'Атаки по отравленным врагам — крит на 19–20.', 'autopsy')] } },
    smuggler: { name: 'Тень Карантина', orig: true, f: { 3: [F('Грязный приём', 'Бонусным действием: Ловкость рук против Проницательности врага; успех — следующая атака с преимуществом.', 'dirty_trick'), F('Тайные тропы', 'Преимущество на проверки, чтобы пройти кордон или заставу.', '')], 9: [F('Своя цена', 'Владение двумя навыками на выбор.', 'bonus_skills2')], 13: [F('Ни следа', 'Раз за короткий отдых бонусным действием прячешься даже на виду.', 'no_trace')], 17: [F('Кинжал в толпе', 'Скрытая атака — дважды за раунд.', 'double_sneak')] } }
  },
  sorcerer: {
    draconic: { name: 'Драконья кровь', srd: true, f: { 1: [F('Драконий предок', 'Тип дракона определяет стихию.', 'ancestor'), F('Драконья устойчивость', '+1 хит за уровень чародея; без доспеха КД = 13 + ЛОВ.', 'drac_res')], 6: [F('Стихийное сродство', '+ХАР к урону заклинаниями стихии предка.', 'affinity')], 14: [F('Драконьи крылья', 'Полёт со скоростью ходьбы.', '')], 18: [F('Драконье присутствие', '5 очков: враги рядом — спасбросок Мудрости или испуганы.', 'presence')] } },
    plague_blood: { name: 'Чумная кровь', orig: true, f: { 1: [F('Бледная кровь', 'Иммунитет к болезням, сопротивление яду; заклинание «Луч болезни» известно сверх лимита.', 'pale_blood')], 6: [F('Гнилое сродство', '+ХАР к урону ядом и некротическому урону заклинаниями.', 'rot_affinity')], 14: [F('Мор на крыльях', '3 очка бонусным действием: враг — спасбросок Телосложения или отравлен на минуту.', 'plague_wings')], 18: [F('Чумной король', 'Враги, начинающие ход рядом, получают 2к6 ядом.', 'plague_king')] } },
    ashmarked: { name: 'Отмеченный пеплом', orig: true, f: { 1: [F('Тлеющие вены', 'Сопротивление огню; «Огненный снаряд» известен сверх лимита.', 'ember_veins')], 6: [F('Пламенная воля', '+ХАР к урону огнём заклинаниями.', 'fire_will')], 14: [F('Крылья пепла', 'Полёт на минуту, раз за короткий отдых.', '')], 18: [F('Пепельный ореол', 'Враги, бьющие тебя вплотную, получают 2к8 огнём.', 'ash_halo')] } }
  },
  warlock: {
    fiend: { name: 'Исчадие', srd: true, spells: { 1: ['burning_hands', 'command'], 3: ['scorching_ray', 'hold_person'], 5: ['fireball', 'stinking_cloud'], 7: ['wall_of_fire', 'banishment'], 9: ['flame_strike', 'cloudkill'] }, f: { 1: [F('Благословение тёмного', 'Убив врага, получаешь временные хиты = ХАР + уровень колдуна.', 'dark_bless')], 6: [F('Удача тёмного', '+к10 к проверке или спасброску, раз за короткий отдых.', 'dark_luck')], 10: [F('Устойчивость исчадия', 'Сопротивление выбранному виду урона (по умолчанию — огонь).', 'fiend_res')], 14: [F('Бросок сквозь ад', 'Раз за долгий отдых при попадании: 10к10 психического урона.', 'hurl')] } },
    silent_mother: { name: 'Тихая Мать', orig: true, spells: { 1: ['sleep', 'bane'], 3: ['silence', 'calm_emotions'], 5: ['speak_with_dead', 'hypnotic_pattern'], 7: ['confusion', 'death_ward'], 9: ['dominate_person', 'scrying'] }, f: { 1: [F('Шёпот Матери', 'Бонусным действием: враг — спасбросок Мудрости или испуган до конца твоего следующего хода (ХАР раз за долгий отдых).', 'whisper')], 6: [F('Покров тишины', 'Раз за короткий отдых реакцией: атака по тебе с помехой.', 'veil')], 10: [F('Неслышная', 'Сопротивление психическому урону.', 'resist_psychic')], 14: [F('Вечный сон', 'Раз за долгий отдых действием: враг — спасбросок Мудрости или засыпает.', 'eternal_sleep')] } },
    barrow_prince: { name: 'Курганный Князь', orig: true, spells: { 1: ['false_life', 'ray_of_sickness'], 3: ['gentle_repose', 'darkness'], 5: ['animate_dead', 'bestow_curse'], 7: ['blight', 'death_ward'], 9: ['cloudkill', 'hold_monster'] }, f: { 1: [F('Дань князю', 'Убив врага, восстанавливаешь хиты = ХАР + половина уровня колдуна (минимум 1).', 'tribute')], 6: [F('Свита из праха', 'Бонусным действием призрачный ворон: следующая атака — с преимуществом (раз за короткий отдых).', 'retinue')], 10: [F('Мёртвая хватка', 'Сопротивление некротическому урону.', 'resist_necro')], 14: [F('Курганный суд', 'Раз за долгий отдых действием: враг — спасбросок Телосложения, 8к10 некротического урона (половина).', 'barrow_judgment')] } }
  },
  wizard: {
    evocation: { name: 'Школа воплощения', srd: true, f: { 2: [F('Мастер воплощения', 'Переписываешь заклинания воплощения вдвое быстрее и дешевле.', ''), F('Аккуратные заклинания', 'Союзники спасаются от твоих воплощений.', '')], 6: [F('Мощный заговор', 'Заговоры со спасброском наносят половину урона при успехе.', 'potent_cantrip')], 10: [F('Усиленное воплощение', '+ИНТ к урону заклинаниями воплощения.', 'emp_evoc')], 14: [F('Перегрузка', 'Максимальный урон заклинанием до 5 круга, раз за долгий отдых без вреда.', 'overchannel')] } },
    anatomy: { name: 'Школа Чумной Анатомии', orig: true, f: { 2: [F('Знаток плоти', 'Владение Медициной; лечение зельями и наборами +ИНТ.', 'anatomist')], 6: [F('Точный разрез', 'Раз в ход урон заклинанием по раненому врагу +ИНТ.', 'precise_cut')], 10: [F('Иммунитет лекаря', 'Иммунитет к болезням, сопротивление яду.', 'used_to_plague')], 14: [F('Распад', 'Раз за долгий отдых: заклинание наносит максимальный урон некротикой.', 'decay')] } },
    seals: { name: 'Школа Пепельных Печатей', orig: true, f: { 2: [F('Пепельный оберег', 'Сотворяя заклинание 1+ круга, получаешь временные хиты = 2 × круг + ИНТ.', 'ash_ward')], 6: [F('Печать отражения', 'Реакцией раз за короткий отдых: сопротивление урону одной атаки.', 'seal_reflect')], 10: [F('Нерушимая печать', 'Преимущество на спасброски против заклинаний.', 'seal_saves')], 14: [F('Великая печать', 'Раз за долгий отдых: минуту сопротивление всему урону.', 'great_seal')] } }
  }
};
CL.SRD_SUB = { barbarian: 'berserker', bard: 'lore', cleric: 'life', druid: 'land', fighter: 'champion', monk: 'open_hand', paladin: 'devotion', ranger: 'hunter', rogue: 'thief', sorcerer: 'draconic', warlock: 'fiend', wizard: 'evocation' };

// ---- class records for the six new classes (the six old ones keep their R.CLASSES entries and get choices) ----
var NC = {
  barbarian: { name: 'Варвар', hd: 12, saves: ['str', 'con'], primary: 'str', skillN: 2, skillList: ['animal', 'athletics', 'intimidation', 'nature', 'perception', 'survival'], gear: ['greataxe', 'handaxe', 'handaxe', 'javelin', 'explorer_pack'], blurb: 'Ярость, что держит на ногах, когда мор и сталь уже должны были свалить. Горцы, болотные и беглые — их гнев страшнее чумы.' },
  bard: { name: 'Бард', hd: 8, saves: ['dex', 'cha'], primary: 'cha', skillN: 3, skillList: 'any', gear: ['rapier', 'lute', 'leather', 'dagger', 'entertainer_pack'], caster: 'full', castAbil: 'cha', blurb: 'Песня — это память, а память в чумные годы дороже хлеба. Барды знают, что сказать мёртвым и что спеть живым.' },
  druid: { name: 'Друид', hd: 8, saves: ['int', 'wis'], primary: 'wis', skillN: 2, skillList: ['arcana', 'animal', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'], gear: ['wood_shield', 'scimitar', 'leather', 'druid_focus', 'explorer_pack'], caster: 'full', castAbil: 'wis', blurb: 'Хранители последних рощ и топей. Мор для них — рана мира, а не божья кара; её можно выжечь или вылечить.' },
  monk: { name: 'Монах', hd: 8, saves: ['str', 'dex'], primary: 'dex', skillN: 2, skillList: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'], gear: ['shortsword', 'dart', 'dart', 'dart', 'dart', 'dart', 'explorer_pack'], blurb: 'Послушники горных обителей, где учат: тело — последняя крепость. Голые руки, дыхание и ци против клинков и заразы.' },
  paladin: { name: 'Паладин', hd: 10, saves: ['wis', 'cha'], primary: 'str', skillN: 2, skillList: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'], gear: ['chain_mail', 'longsword', 'shield', 'javelin', 'javelin', 'holy_symbol', 'priest_pack'], caster: 'half', castAbil: 'cha', blurb: 'Клятва делает их оружием. Когда храмы горят, паладин несёт свет на кончике меча — и цену за него платит сам.' },
  sorcerer: { name: 'Чародей', hd: 6, saves: ['con', 'cha'], primary: 'cha', skillN: 2, skillList: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'], gear: ['light_crossbow', 'bolts', 'component_pouch', 'dagger', 'dagger', 'dungeoneer_pack'], caster: 'full', castAbil: 'cha', blurb: 'Магия в крови — дар или болезнь. Чародеев боятся и жгут, но когда приходит мор, к ним стучатся первыми.' }
};
Object.keys(NC).forEach(function (k) { var c = NC[k]; if (c.skillList === 'any') c.skillList = Object.keys(R.SKILLS); c.ac = 0; c.feats = {}; c.cantrips = []; c.spells = []; if (!R.CLASSES[k]) R.CLASSES[k] = c; });
// reorder R.CLASSES to the SRD order (keeps references)
var oldC = R.CLASSES, ord = {}; CL.ORDER.forEach(function (k) { ord[k] = oldC[k]; }); Object.keys(oldC).forEach(function (k) { if (!ord[k]) ord[k] = oldC[k]; }); R.CLASSES = ord;
// starting-equipment choices (SRD groups; option 0 = default gear above / the old gear of the six original classes)
CL.GEAR = {
  barbarian: [[['Секира', ['greataxe']], ['Двуручный меч', ['greatsword']], ['Боевой топор', ['battleaxe']]], [['Два ручных топора', ['handaxe', 'handaxe']], ['Копьё', ['spear']]], [['Метательные копья', ['javelin', 'javelin']]], [['Набор путешественника', ['explorer_pack']]]],
  bard: [[['Рапира', ['rapier']], ['Длинный меч', ['longsword']], ['Кинжал', ['dagger']]], [['Набор артиста', ['entertainer_pack']], ['Набор дипломата', ['diplomat_pack']]], [['Лютня', ['lute']]], [['Кожаный доспех и кинжал', ['leather', 'dagger']]]],
  cleric: [[['Булава', ['mace']], ['Боевой молот (нужно владение)', ['warhammer']]], [['Чешуйчатый доспех', ['scale_mail']], ['Кожаный доспех', ['leather']], ['Кольчуга (нужно владение)', ['chain_mail']]], [['Лёгкий арбалет и болты', ['light_crossbow', 'bolts']], ['Копьё', ['spear']]], [['Набор священника', ['priest_pack']], ['Набор путешественника', ['explorer_pack']]], [['Щит и святой символ', ['shield', 'holy_symbol']]]],
  druid: [[['Деревянный щит', ['wood_shield']], ['Посох', ['quarterstaff']]], [['Скимитар', ['scimitar']], ['Серп', ['sickle']]], [['Кожаный доспех, набор путешественника, фокус', ['leather', 'explorer_pack', 'druid_focus']]]],
  fighter: [[['Кольчуга', ['chain_mail']], ['Кожаный доспех, длинный лук и стрелы', ['leather', 'longbow', 'arrows']]], [['Длинный меч и щит', ['longsword', 'shield']], ['Два длинных меча', ['longsword', 'longsword']], ['Двуручный меч', ['greatsword']]], [['Лёгкий арбалет и болты', ['light_crossbow', 'bolts']], ['Два ручных топора', ['handaxe', 'handaxe']]], [['Набор путешественника', ['explorer_pack']], ['Набор исследователя подземелий', ['dungeoneer_pack']]], [['Зелье лечения', ['healing_potion']]]],
  monk: [[['Короткий меч', ['shortsword']], ['Копьё', ['spear']]], [['Набор путешественника', ['explorer_pack']], ['Набор исследователя подземелий', ['dungeoneer_pack']]], [['10 дротиков', ['dart', 'dart', 'dart', 'dart', 'dart']]]],
  paladin: [[['Длинный меч и щит', ['longsword', 'shield']], ['Двуручный меч', ['greatsword']], ['Боевой молот и щит', ['warhammer', 'shield']]], [['Метательные копья', ['javelin', 'javelin']], ['Булава', ['mace']]], [['Набор священника', ['priest_pack']], ['Набор путешественника', ['explorer_pack']]], [['Кольчуга и святой символ', ['chain_mail', 'holy_symbol']]]],
  ranger: [[['Чешуйчатый доспех', ['scale_mail']], ['Кожаный доспех', ['leather']]], [['Два коротких меча', ['shortsword', 'shortsword']], ['Короткий меч и копьё', ['shortsword', 'spear']]], [['Набор путешественника', ['explorer_pack']], ['Набор исследователя подземелий', ['dungeoneer_pack']]], [['Длинный лук и стрелы', ['longbow', 'arrows']]]],
  rogue: [[['Рапира', ['rapier']], ['Короткий меч', ['shortsword']]], [['Короткий лук и стрелы', ['shortbow', 'arrows']], ['Второй короткий меч', ['shortsword']]], [['Набор взломщика', ['burglar_pack']], ['Набор путешественника', ['explorer_pack']]], [['Кожаный доспех, кинжал, воровские инструменты', ['leather', 'dagger', 'thieves_tools']]]],
  sorcerer: [[['Лёгкий арбалет и болты', ['light_crossbow', 'bolts']], ['Посох', ['quarterstaff']]], [['Мешочек с компонентами', ['component_pouch']], ['Магический фокус', ['arcane_focus']]], [['Набор исследователя подземелий', ['dungeoneer_pack']], ['Набор путешественника', ['explorer_pack']]], [['Два кинжала', ['dagger', 'dagger']]]],
  warlock: [[['Лёгкий арбалет и болты', ['light_crossbow', 'bolts']], ['Посох', ['quarterstaff']]], [['Магический фокус', ['arcane_focus']], ['Мешочек с компонентами', ['component_pouch']]], [['Набор учёного', ['scholar_pack']], ['Набор исследователя подземелий', ['dungeoneer_pack']]], [['Кожаный доспех и два кинжала', ['leather', 'dagger', 'dagger']]]],
  wizard: [[['Посох', ['quarterstaff']], ['Кинжал', ['dagger']]], [['Магический фокус', ['arcane_focus']], ['Мешочек с компонентами', ['component_pouch']]], [['Набор учёного', ['scholar_pack']], ['Набор путешественника', ['explorer_pack']]], [['Книга заклинаний', ['spellbook']]]]
};
CL.gearFor = function (cls, picks) { var g = CL.GEAR[cls]; if (!g) return null; var out = []; g.forEach(function (grp, i) { var o = grp[(picks && picks[i]) | 0] || grp[0]; out = out.concat(o[1]); }); return out; };
// keep the old classes' default gear exactly as before (older suites assert it); the SRD groups are used when the player picks
CL.OLD_GEAR = {}; ['fighter', 'rogue', 'wizard', 'cleric', 'ranger', 'warlock'].forEach(function (k) { CL.OLD_GEAR[k] = R.CLASSES[k].gear.slice(); });
// spells lists and casting data onto all class records
CL.ORDER.forEach(function (k) { var c = R.CLASSES[k]; if (!c) return; c.spellsOld = (c.spells || []).slice(); c.cantripsOld = (c.cantrips || []).slice(); if (CL.SPELLS[k]) { var keep = (c.spells || []).filter(function (s) { return R.SPELLS[s] && CL.SPELLS[k].indexOf(s) < 0; }); c.spells = CL.SPELLS[k].filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl > 0; }).concat(keep.filter(function (s) { return R.SPELLS[s].lvl > 0; })); c.cantripList = CL.SPELLS[k].filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl === 0; }); }
  if (CL.CASTER[k]) { c.caster = CL.CASTER[k]; c.castAbil = CL.CAST_ABIL[k]; } c.prof = CL.PROF[k];
  // feature text list (sheet & level-up summary): rebuilt from the SRD tables, the warlock/old pact lines kept as extra
  var fe = {}; for (var l = 1; l <= 20; l++) { var arr = (CL.FEAT[k][l] || []).map(function (f) { return f[0] + (f[1] ? ': ' + f[1] : ''); }); if (!arr.length) arr = ['Рост мастерства и выносливости']; fe[l] = arr; } c.featsSrd = fe;
  if (!c.feats || !Object.keys(c.feats).length) c.feats = fe;
});
})();

// a1yzz_races: v0.6.0 the nine SRD 5.1 races with subraces (CC-BY-4.0, translated) + original subraces (orig:true).
// R.RACES[k] keeps the merged "default subrace" fields for older code; G.CL.raceData(c) merges the hero's real subrace.
(function () {
var R = G.R, CL = G.CL;
var RA = {
  human: { name: 'Человек', base: { bonus: {}, speed: 30, langs: ['общий', 'ещё один язык'], traits: [] }, def: 'standard', blurb: R.RACES.human.blurb,
    subs: { standard: { name: 'Человек Вельмарки', srd: true, bonus: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, traits: ['Разносторонность: +1 ко всем характеристикам', 'Дополнительный язык'] },
      survivor: { name: 'Переживший мор', orig: true, bonus: { con: 2, wis: 1 }, skills: ['medicine'], saveAdv: ['disease'], traits: ['+2 ТЕЛ, +1 МДР', 'Знание болезни: владение Медициной', 'Перебол: преимущество на спасброски против болезней'] } } },
  elf: { name: 'Эльф', base: { bonus: { dex: 2 }, speed: 30, dark: true, skills: ['perception'], saveAdv: ['charm'], noSleep: true, langs: ['общий', 'эльфийский'], traits: ['Тёмное зрение', 'Наследие фей: преимущество против очарования, магический сон не властен', 'Острые чувства: владение Внимательностью', 'Транс: долгий отдых за 4 часа'] }, def: 'high', blurb: R.RACES.elf.blurb,
    subs: { high: { name: 'Высший эльф', srd: true, bonus: { int: 1 }, weapons: ['longsword', 'shortsword', 'shortbow', 'longbow'], cantrip: 'wizard', langs: ['ещё один язык'], traits: ['+1 ИНТ', 'Владение длинным и коротким мечом, коротким и длинным луком', 'Заговор волшебника на выбор (Интеллект)', 'Дополнительный язык'] },
      mire: { name: 'Болотный эльф', orig: true, bonus: { wis: 1 }, skills: ['survival'], saveAdv: ['disease'], traits: ['+1 МДР', 'Дитя топей: владение Выживанием, задерживаешь дыхание на 15 минут', 'Гнилая кровь: преимущество на спасброски против болезней'] } } },
  dwarf: { name: 'Дварф', base: { bonus: { con: 2 }, speed: 25, dark: true, resist: ['яд'], saveAdv: ['poison'], weapons: ['battleaxe', 'handaxe', 'light_hammer', 'warhammer'], heavyOk: true, langs: ['общий', 'дварфийский'], traits: ['Тёмное зрение', 'Дварфская стойкость: преимущество против яда, сопротивление яду', 'Боевая подготовка: боевой топор, ручной топор, лёгкий и боевой молот', 'Знание камня', 'Скорость 25, тяжёлый доспех не замедляет'] }, def: 'hill', blurb: R.RACES.dwarf.blurb,
    subs: { hill: { name: 'Холмовой дварф', srd: true, bonus: { wis: 1 }, hpPerLevel: 1, traits: ['+1 МДР', 'Дварфская выдержка: +1 хит за уровень'] },
      ash: { name: 'Пепельный дварф', orig: true, bonus: { str: 1 }, resist: ['огонь'], traits: ['+1 СИЛ', 'Горновая кровь: сопротивление огню', 'Владение инструментами кузнеца'] } } },
  halfling: { name: 'Полурослик', base: { bonus: { dex: 2 }, speed: 25, lucky: true, saveAdv: ['fear'], small: true, langs: ['общий', 'язык полуросликов'], traits: ['Везучий: выпавшая 1 на d20 перебрасывается', 'Храбрый: преимущество против испуга', 'Проворство: проходит мимо больших существ'] }, def: 'lightfoot', blurb: R.RACES.halfling.blurb,
    subs: { lightfoot: { name: 'Легконогий', srd: true, bonus: { cha: 1 }, traits: ['+1 ХАР', 'Естественная скрытность: прячешься за существом крупнее'] },
      barrow: { name: 'Курганный полурослик', orig: true, bonus: { wis: 1 }, skills: ['religion'], resist: ['некротическая'], traits: ['+1 МДР', 'Дети курганов: владение Религией', 'Холод могил: сопротивление некротическому урону'] } } },
  dragonborn: { name: 'Драконорождённый', base: { bonus: { str: 2, cha: 1 }, speed: 30, breath: true, langs: ['общий', 'драконий'], traits: ['Драконий предок: стихия дыхания и сопротивления', 'Оружие дыхания: действием, спасбросок (СЛ 8 + ТЕЛ + мастерство), 2к6 (3к6 на 6, 4к6 на 11, 5к6 на 16), раз за короткий отдых', 'Сопротивление урону стихии предка'] }, def: 'red', ancestry: true,
    blurb: 'Чешуя, дыхание стихии и родовая гордость. В Вельмарке их мало, и каждого помнят по имени — и по ожогам.', subs: {} },
  gnome: { name: 'Гном', base: { bonus: { int: 2 }, speed: 25, dark: true, cunning: true, small: true, langs: ['общий', 'гномий'], traits: ['Тёмное зрение', 'Гномья хитрость: преимущество на спасброски ИНТ, МДР и ХАР против магии', 'Скорость 25'] }, def: 'rock',
    blurb: 'Маленький рост, большая голова и упрямое любопытство. Гномы чинят часы на ратуше и вскрывают чумные трупы — с одинаковым интересом.',
    subs: { rock: { name: 'Скальный гном', srd: true, bonus: { con: 1 }, traits: ['+1 ТЕЛ', 'Знание ремесленника: двойной бонус мастерства на Историю о механизмах и магических вещах', 'Жестянщик: мелкие механические поделки'] },
      apothecary: { name: 'Гном-аптекарь', orig: true, bonus: { dex: 1 }, skills: ['medicine'], saveAdv: ['poison'], traits: ['+1 ЛОВ', 'Ступка и пестик: владение Медициной и набором травника', 'Привычка к отравам: преимущество на спасброски против яда'] } } },
  halfelf: { name: 'Полуэльф', base: { bonus: { cha: 2 }, plus1: 2, extraSkill: 2, speed: 30, dark: true, saveAdv: ['charm'], noSleep: true, langs: ['общий', 'эльфийский', 'ещё один язык'], traits: ['+2 ХАР и +1 к двум другим характеристикам', 'Тёмное зрение', 'Наследие фей: преимущество против очарования, магический сон не властен', 'Универсальность навыков: два навыка на выбор'] }, def: 'std',
    blurb: 'Не свои ни в рощах, ни в городах. Полуэльфы Вельмарки — посредники, лазутчики и те, кого зовут, когда нужно договориться с обеими сторонами.', subs: {} },
  halforc: { name: 'Полуорк', base: { bonus: { str: 2, con: 1 }, speed: 30, dark: true, skills: ['intimidation'], relentless: true, savage: true, langs: ['общий', 'орочий'], traits: R.RACES.halforc.traits.slice() }, def: 'std', blurb: R.RACES.halforc.blurb, subs: {} },
  tiefling: { name: 'Тифлинг', base: { bonus: { int: 1, cha: 2 }, speed: 30, dark: true, resist: ['огонь'], legacy: true, langs: ['общий', 'инфернальный'], traits: ['Тёмное зрение', 'Адское сопротивление: сопротивление огню', 'Дьявольское наследие: «Чудотворство»; с 3 уровня «Адское возмездие» (2 круг), с 5 — «Тьма», по разу за долгий отдых (Харизма)'] }, def: 'std', blurb: R.RACES.tiefling.blurb, subs: {} }
};
CL.RACE_ORDER = ['dwarf', 'elf', 'halfling', 'human', 'dragonborn', 'gnome', 'halfelf', 'halforc', 'tiefling'];
CL.RA = RA;
CL.MIN_AGE = 18; // every race is adult from 18 in game terms
var merge = function (a, b) { var o = {}; [a, b || {}].forEach(function (s) { Object.keys(s).forEach(function (k) { var v = s[k]; if (k === 'bonus') { o.bonus = o.bonus || {}; Object.keys(v).forEach(function (x) { o.bonus[x] = (o.bonus[x] || 0) + v[x]; }); } else if (Array.isArray(v) && Array.isArray(o[k])) o[k] = o[k].concat(v); else if (k !== 'name' || !o.name) o[k] = Array.isArray(v) ? v.slice() : v; }); }); return o; };
CL.subOf = function (race, sub) { var r = RA[race]; if (!r) return null; return (sub && r.subs[sub]) ? sub : (r.subs[r.def] ? r.def : null); };
CL.raceMerged = function (race, sub) { var r = RA[race]; if (!r) return R.RACES[race] || { bonus: {}, traits: [] }; var s = r.subs[CL.subOf(race, sub)] || null; var m = merge(r.base, s); m.name = r.name; m.subName = s ? s.name : ''; m.blurb = r.blurb; m.traits = (r.base.traits || []).concat(s ? s.traits || [] : []); return m; };
// legacy R.RACES entries: merged default subrace + metadata
var NR = {}; CL.RACE_ORDER.forEach(function (k) { var m = CL.raceMerged(k, null); var old = R.RACES[k] || {}; m.subs = RA[k].subs; m.def = RA[k].def; m.ancestry = !!RA[k].ancestry; NR[k] = m; });
R.RACES = NR;
CL.raceData = function (c) { var m = CL.raceMerged(c.race, c.subrace); if (c.race === 'dragonborn') { var a = CL.DRAGON[c.ancestry || 'red'] || CL.DRAGON.red; m.resist = (m.resist || []).concat([a[1]]); m.breathType = a[1]; if (['black', 'blue', 'brass', 'bronze', 'copper', 'gold', 'red'].indexOf(c.ancestry || 'red') >= 0) m.breathSave = 'dex'; else m.breathSave = 'con'; } if (c.race === 'halfelf' && c.raceCh && c.raceCh.plus) c.raceCh.plus.slice(0, 2).forEach(function (a) { if (a !== 'cha' && R.ABIL.indexOf(a) >= 0) m.bonus[a] = (m.bonus[a] || 0) + 1; }); return m; };
CL.raceName = function (c) { var m = CL.raceMerged(c.race, c.subrace); var extra = c.race === 'dragonborn' ? ' (' + (CL.DRAGON[c.ancestry || 'red'] || CL.DRAGON.red)[0] + ')' : (m.subName && RA[c.race] && Object.keys(RA[c.race].subs).length > 1 ? ' — ' + m.subName : ''); return m.name + extra; };
// names for the new races (creation)
if (G.CR && G.CR.NAMES) { G.CR.NAMES.dragonborn = ['Кривакс', 'Сорра', 'Тарвен', 'Медраш']; G.CR.NAMES.gnome = ['Фиблин', 'Нисси', 'Орсо', 'Варнек']; G.CR.NAMES.halfelf = ['Лиаран', 'Мирела', 'Вейлан', 'Тесса']; }
})();

// a1z_names: human-readable Russian names for items the master invents (never show snake_case ids)
G.N = {};
G.N.DICT = {
  ash: 'пепел', ashes: 'пепел', sample: 'образец', samples: 'образцы', church: 'церковный', silver: 'серебро', gold: 'золото', golden: 'золотой', monastery: 'монастырский', keys: 'ключи', key: 'ключ', ring: 'кольцо', letter: 'письмо', letters: 'письма', map: 'карта',
  seal: 'печать', note: 'записка', notes: 'записки', book: 'книга', diary: 'дневник', journal: 'дневник', scroll: 'свиток', scrolls: 'свитки', bone: 'кость', bones: 'кости', skull: 'череп', blood: 'кровь', vial: 'пузырёк', flask: 'фляга', bottle: 'бутыль', coin: 'монета', coins: 'монеты', gem: 'самоцвет', jewel: 'драгоценность',
  amulet: 'амулет', talisman: 'талисман', pendant: 'кулон', necklace: 'ожерелье', relic: 'реликвия', icon: 'икона', cross: 'крест', chalice: 'чаша', cup: 'кубок', candle: 'свеча', candles: 'свечи', herb: 'трава', herbs: 'травы', root: 'корень', flower: 'цветок', mushroom: 'гриб', poison: 'яд', potion: 'зелье',
  dagger: 'кинжал', knife: 'нож', sword: 'меч', axe: 'топор', bow: 'лук', arrow: 'стрела', arrows: 'стрелы', shield: 'щит', armor: 'доспех', cloak: 'плащ', robe: 'ряса', hood: 'капюшон', boots: 'сапоги', gloves: 'перчатки', belt: 'пояс', mask: 'маска', bag: 'сумка', pouch: 'кошель', chest: 'сундук', box: 'шкатулка', sack: 'мешок',
  rope: 'верёвка', torch: 'факел', lantern: 'фонарь', chain: 'цепь', chains: 'цепи', lock: 'замок', shard: 'осколок', fragment: 'обломок', stone: 'камень', crystal: 'кристалл', feather: 'перо', tooth: 'зуб', teeth: 'зубы', claw: 'коготь', scale: 'чешуя', fur: 'мех', hide: 'шкура', cloth: 'ткань', ribbon: 'лента', doll: 'кукла', toy: 'игрушка',
  plague: 'чумной', cursed: 'проклятый', holy: 'святой', blessed: 'освящённый', ancient: 'древний', old: 'старый', rusty: 'ржавый', broken: 'сломанный', black: 'чёрный', white: 'белый', red: 'красный', dark: 'тёмный', iron: 'железный', copper: 'медный', bronze: 'бронзовый', wooden: 'деревянный', glass: 'стеклянный',
  cult: 'сектантский', cultist: 'сектантский', inquisition: 'инквизиторский', inquisitor: 'инквизиторский', widow: 'вдовий', widows: 'вдовий', barrow: 'курганный', crypt: 'склеп', tomb: 'гробница', grave: 'могильный', dead: 'мёртвый', rat: 'крысиный', wolf: 'волчий', crow: 'вороний', raven: 'вороний',
  pass: 'пропуск', permit: 'пропуск', token: 'жетон', badge: 'знак', signet: 'печатка', banner: 'знамя', flag: 'флаг', document: 'документ', papers: 'бумаги', list: 'список', ledger: 'гроссбух', recipe: 'рецепт', formula: 'формула', serum: 'сыворотка', cure: 'лекарство', medicine: 'лекарство', bandage: 'бинт', balm: 'бальзам', ointment: 'мазь', incense: 'ладан',
  bread: 'хлеб', meat: 'мясо', wine: 'вино', water: 'вода', food: 'еда', rations: 'паёк', pipe: 'трубка', tobacco: 'табак', dice: 'кости', cards: 'карты', mirror: 'зеркало', comb: 'гребень', portrait: 'портрет', painting: 'картина', statue: 'статуэтка', idol: 'идол', figurine: 'фигурка', bell: 'колокольчик', horn: 'рог', whistle: 'свисток',
  the: '', of: '', a: '', an: '', and: 'и', small: 'маленький', large: 'большой', heavy: 'тяжёлый', leather: 'кожаный', piece: 'кусок', bundle: 'свёрток', package: 'свёрток', parcel: 'свёрток', page: 'страница', pages: 'страницы', charm: 'оберег', bead: 'бусина', beads: 'бусы', rosary: 'чётки', prayer: 'молитвенный'
};
G.N.PHRASE = { ash_sample: 'Образец пепла', church_silver: 'Церковное серебро', monastery_keys: 'Ключи монастыря', monastery_key: 'Ключ от монастыря', silver_ring: 'Серебряное кольцо', gold_ring: 'Золотое кольцо', church_seal: 'Церковная печать', holy_relic: 'Святая реликвия', plague_mask: 'Чумная маска', cult_dagger: 'Сектантский кинжал', old_key: 'Старый ключ', rusty_key: 'Ржавый ключ', blood_vial: 'Пузырёк крови', bone_charm: 'Костяной оберег' };
G.N.TRANSLIT = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'дж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'и', z: 'з' };
G.N.isId = function (s) { s = String(s || '').trim(); return /^[a-z0-9]+([_\-][a-z0-9]+)*$/i.test(s) && /[a-z]/i.test(s) && !/[а-яё]/i.test(s); };
G.N.humanize = function (id) {
  var s = String(id || '').trim().replace(/^["«']|["»']$/g, '');
  if (G.R.ITEMS[s]) return G.R.ITEMS[s].name;
  if (G.N.PHRASE[s.toLowerCase()]) return G.N.PHRASE[s.toLowerCase()];
  var parts = s.toLowerCase().split(/[_\-\s]+/).filter(Boolean), out = [];
  parts.forEach(function (p) { if (Object.prototype.hasOwnProperty.call(G.N.DICT, p)) { if (G.N.DICT[p]) out.push(G.N.DICT[p]); } else if (/^\d+$/.test(p)) out.push(p); else out.push(p.replace(/[a-z]/g, function (ch) { return G.N.TRANSLIT[ch] || ch; })); });
  var t = out.join(' ').trim() || 'любопытная вещица';
  return t.charAt(0).toUpperCase() + t.slice(1);
};
G.N.itemName = function (it) { if (!it) return ''; if (it.mname) return it.mname; var d = G.R.ITEMS[it.id]; if (d) return it.bonus && it.bonus !== (d.bonus || 0) ? d.name + ' +' + it.bonus : d.name; var n = it.name || ''; return G.N.isId(n) ? G.N.humanize(n) : (n || 'любопытная вещица'); };
G.N.fixText = function (s) { return String(s || '').replace(/(^|[^\wа-яё])([a-z][a-z0-9]*(?:_[a-z0-9]+)+)(?![\w])/gi, function (all, pre, id) { if (/[а-яё]/i.test(id)) return all; var nm = G.N.humanize(id); return pre + (/:\s*$/.test(pre) ? nm : nm.charAt(0).toLowerCase() + nm.slice(1)); }); };

// a1zz_items: v0.5.5 item descriptions: what it is, mechanics (from the item data), weight, price and a short flavour line
G.R.PROP_RU = { finesse: 'фехтовальное (СИЛ или ЛОВ — что выше)', light: 'лёгкое', thrown: 'метательное', versatile: 'универсальное (без щита кость урона на ступень выше)', heavy: 'тяжёлое', two: 'двуручное', ranged: 'дальнобойное (бьёт по ЛОВ)', silver: 'посеребрённое (вредит нежити и оборотням)' };
G.R.KIND_RU = { weapon: 'Оружие', armor: 'Доспех', shield: 'Щит', potion: 'Зелье', throw: 'Метательное', ammo: 'Боеприпасы', gear: 'Снаряжение', trinket: 'Памятная вещь' };
// [weight in lb, what it is, flavour]
G.R.ITEM_INFO = {
  dagger: [1, 'Короткий клинок для ближнего боя и броска. Лёгкий, скрытный, всегда под рукой.', 'Им режут хлеб, верёвки и иногда горло — в таком порядке.'],
  shortsword: [2, 'Короткий прямой меч для тесных коридоров и быстрых ударов.', 'Достаточно коротким, чтобы не цепляться за стены Нижнего города.'],
  longsword: [3, 'Классический одноручный меч. Двумя руками, без щита, бьёт сильнее.', 'Надёжный, как хорошая клятва, и так же дорого стоит держать.'],
  rapier: [2, 'Длинный колющий клинок для точных ударов. Подходит ловким бойцам.', 'Оружие тех, кто выигрывает дуэли, а не войны.'],
  mace: [4, 'Тяжёлая булава с железным навершием. Ломает кости и шлемы.', 'Священники называют её «милосердием», потому что она кончает быстро.'],
  quarterstaff: [4, 'Крепкий шест, оружие странника и посох в дороге. Двумя руками бьёт сильнее.', 'Помогает идти и объяснять, кто здесь прав.'],
  handaxe: [2, 'Небольшой топор, годится рубить дрова и врагов, можно метнуть.', 'Топор — самый честный инструмент: у него одно дело.'],
  battleaxe: [4, 'Боевой топор с широким лезвием. Двумя руками бьёт сильнее.', 'Лезвие помнит каждый щит, в который врезалось.'],
  greataxe: [7, 'Огромная двуручная секира. Самый тяжёлый удар среди простого оружия.', 'После такого удара обычно не спорят.'],
  warhammer: [2, 'Боевой молот с бойком и обухом. Двумя руками бьёт сильнее.', 'Кузнец делает гвозди, воин — вмятины в доспехах.'],
  spear: [3, 'Копьё на прочном древке. Можно метнуть, двумя руками бьёт сильнее.', 'Старое оружие обороны: держи дистанцию и дыши ровно.'],
  shortbow: [2, 'Короткий лук охотника, лёгкий, но бьёт недалеко. Нужны стрелы.', 'Из него кормили деревни — теперь иногда кормят ворон.'],
  longbow: [2, 'Длинный лук, большая сила боя и дальность. Нужны стрелы.', 'Чтобы натянуть тетиву, нужны плечи, а чтобы попасть — терпение.'],
  light_crossbow: [5, 'Лёгкий арбалет, простое оружие дальнего боя. Нужны болты.', 'Любой крестьянин учится стрелять из него за вечер — и убивает не хуже рыцаря.'],
  heavy_crossbow: [18, 'Тяжёлый арбалет с мощным болтом. Громоздкий и медленный.', 'Звук спуска слышен дольше, чем полёт болта.'],
  silver_dagger: [1, 'Кинжал с посеребрённым клинком. Серебро вредит нежити и оборотням.', 'На рукояти выцарапан знак: «для тех, кто не лежит спокойно».'],
  plus1_sword: [3, 'Длинный меч с благословением: +1 к попаданию и урону.', 'Меч Покаяния: в бою чуть легче, чем должен быть, — совесть, говорят, весит больше.'],
  plus1_bow: [2, 'Длинный лук ручной работы: +1 к попаданию и урону.', 'Лук Вдовы носил тот, кто не вернулся; тетива всё ещё звенит, как плач.'],
  plus1_mace: [4, 'Булава с навершием-кадильницей: +1 к попаданию и урону.', 'От неё слабо пахнет ладаном — даже в сырых подземельях.'],
  leather: [10, 'Лёгкий доспех из вываренной кожи. Не мешает ловкости, не шумит.', 'Пахнет дубильней, но не звенит — иногда это важнее.'],
  studded: [13, 'Кожа, усиленная металлическими заклёпками. Лёгкий доспех получше.', 'Каждая заклёпка — чей-то удар, который не дошёл.'],
  chain_shirt: [20, 'Кольчужная рубаха под одежду. Средний доспех, ловкость учитывается до +2.', 'Звенит тише, чем хочется, и сидит, как вторая кожа.'],
  scale_mail: [45, 'Чешуйчатый доспех из нашитых пластин. Мешает скрытности (помеха).', 'Блестит на солнце, как рыба, — зато и бьют по нему, как по рыбе.'],
  breastplate: [20, 'Кираса, нагрудник из кованого металла. Средний доспех, ловкость до +2.', 'Дорогая вещь для тех, кто собирается дожить до пенсии.'],
  chain_mail: [55, 'Полная кольчуга. Хороший доспех, но тяжёлый и шумный (помеха скрытности).', 'Весит как маленький ребёнок и защищает почти так же ревниво.'],
  splint: [60, 'Наборный доспех из металлических полос. Лучшая защита, но очень тяжёлый (помеха скрытности).', 'Надеваешь его полчаса — снимать некому.'],
  shield: [6, 'Деревянный щит с железной окантовкой. Даёт +2 к КД, но занимает руку.', 'Щит помнит больше ударов, чем рука, которая его держит.'],
  cloak_prot: [1, 'Плащ с вышитыми оберегами: +1 к КД и ко всем спасброскам.', 'Нити в нём — из савана святой, а может, просто из хорошей шерсти.'],
  healing_potion: [0.5, 'Красноватое зелье. Выпить — действие. Лечит 2к4+2 хитов.', 'На вкус как перебродившая вишня и надежда.'],
  greater_healing: [0.5, 'Густое золотистое зелье. Лечит 4к4+4 хитов.', 'После глотка боль уходит — как гость, который знает дорогу обратно.'],
  antitoxin: [0.5, 'Горькое противоядие: снимает состояние «отравлен».', 'Средство, которое пьют, зажав нос и ругаясь.'],
  ash_balm: [0.5, 'Мазь на пепле и целебных травах: излечивает пепельную сыпь (мор) и лечит 1к4 хитов.', 'Пахнет золой и мятой; на городских рынках стоит дороже хлеба.'],
  holy_water: [1, 'Склянка с освящённой водой. Бросок: 2к6 урона излучением, особенно страшна нежити.', 'Шипит на коже мертвецов, как масло на раскалённой сковороде.'],
  alch_fire: [1, 'Склянка с горючей смесью. Бросок: 2к4 урона огнём.', 'Не открывать рядом с пламенем и с чужими вопросами.'],
  bolts: [1.5, 'Колчан арбалетных болтов (20 штук). Нужен арбалет.', 'Болтов всегда меньше, чем нужно.'],
  arrows: [1, 'Колчан стрел (20 штук). Нужен лук.', 'Оперение в крови не пачкается — оно же из гусиных перьев.'],
  explorer_pack: [59, 'Набор путешественника: рюкзак, спальник, трут, факелы, паёк, фляга, верёвка.', 'Всё, что нужно, чтобы замёрзнуть чуть позже.'],
  burglar_pack: [47, 'Набор взломщика: рюкзак, шарики, колокольчик, фонарь, верёвка, масло.', 'Для тех, кто работает ночью и тихо.'],
  scholar_pack: [10, 'Набор учёного: рюкзак, книга знаний, чернила, перо, пергамент, песок.', 'Бумага весит мало, пока на ней нет слов, ради которых убивают.'],
  priest_pack: [24, 'Набор священника: рюкзак, одеяло, свечи, ящик для подаяний, ладан, кадило.', 'Здесь есть всё, чтобы напомнить миру о боге.'],
  thieves_tools: [1, 'Воровской набор: отмычки, щуп, маленькие клещи. Помогает вскрывать замки и ловушки.', 'Для любой двери найдётся ключ — просто не тот, что ты ждал.'],
  arcane_focus: [1, 'Костяной жезл-фокусировка. Через него заклинатель направляет магию.', 'Кость слегка тёплая — как будто чья-то рука ещё держит с другого конца.'],
  spellbook: [3, 'Книга заклинаний мага: записи, формулы, схемы печатей.', 'Страницы пахнут пылью, чернилами и неудачными опытами.'],
  holy_symbol: [1, 'Символ Скованного Солнца. Через него клирик обращается к своей вере.', 'Холодный металл, но под пальцем будто теплеет.'],
  prayer_book: [5, 'Молитвенник с тропарями и обрядами. Нужен для служб и отпевания.', 'Загнутые уголки — там, где молился тот, кто хотел верить.'],
  incense: [0.2, 'Пять палочек ладана. Дым успокаивает людей и перебивает запах смерти.', 'Запах, который Вельград запомнил как запах траура.'],
  war_token: [0, 'Жетон роты с выцарапанным именем. Личная память, ценности не имеет.', 'Имя выцарапано неровно: рука дрожала, а может, плакала.'],
  dice_set: [0, 'Костяные кости для игры. Развлечение у костра и повод для разговора.', 'Одна грань стёрта — ей слишком часто выпадало одно и то же.'],
  herb_mask: [1, 'Клювастая маска с травами. Преимущество на спасброски от болезни.', 'Чумные доктора носили такие, пока доктора не закончились.'],
  healers_kit: [3, 'Набор лекаря: повязки, шины, мази (10 применений). Помогает стабилизировать раненого.', 'В нём нет ничего волшебного — только руки, которые знают, что делать.'],
  herbs: [0.2, 'Пучок сушёных трав. Годится для настоев и ухода за ранами.', 'Пахнет лугом, которого больше нет.'],
  crowbar: [5, 'Железный лом. Открывает ящики, двери и иногда головы.', 'Любая дверь — это просто вопрос рычага.'],
  dark_cloak: [1, 'Тёмный плащ с капюшоном. Помогает прятаться в тени и не привлекать внимание.', 'Скрывает лицо — и немного совесть.'],
  puppet: [0.5, 'Кукла-скоморох в потёртом колпаке. Памятная вещь, ценности не имеет.', 'У неё нарисованная улыбка — и никаких вопросов.'],
  disguise_kit: [3, 'Набор для грима: краски, пудра, накладные бороды. Помогает с обманом и личинами.', 'Лица — самый дешёвый товар в городе, особенно чужие.'],
  ink_quill: [0.2, 'Чернила и перо для записей, писем и подделок.', 'Мир держится на бумагах, а бумаги — на чернилах.'],
  letter_seal: [0, 'Печать опального аббатства. Старая, но всё ещё открывает кое-какие двери.', 'Воск хранит оттиск, которого уже не признают.'],
  shovel: [5, 'Лопата. Копать могилы, схроны и канавы.', 'В Вельграде она работает больше всех — кроме молитв.'],
  lantern: [2, 'Закрытый фонарь. Освещает подземелья и пугает тени.', 'Горит ровно, пока не нужен по-настоящему.'],
  rope: [10, 'Пеньковая верёвка, 50 футов. Лазание, связывание, спуск в колодцы.', 'Если верёвка выдержала, значит, ты ещё нужен кому-то.'],
  torch: [1, 'Смоляной факел. Освещает на час и годится как дубинка.', 'Огонь — единственный друг, который не любит дождь.'],
  dawn_blade: [3, 'Длинный меч, рождённый для светлых рук: +1 к попаданию и урону, но только если ты добр сердцем. Злому герою он тускнеет и не помогает.', 'Клинок тёплый на ощупь — как рука, которая не отпускает.'],
  unholy_knife: [1, 'Тонкий нож с чёрным лезвием: +1 к попаданию и урону, но только злому герою. Доброму он не служит.', 'Рукоять липкая, хотя ты ни разу не видел на ней крови.'],
  crown: [3, 'Корона Вельмарки — символ власти над разорённым королевством. Сама по себе не даёт сил, но признают её не все.', 'Тяжелее, чем кажется: в ней отлита чья-то давняя клятва.'],
  rations: [2, 'Сухой паёк на день: сухари, сыр, вяленое мясо.', 'Вкус — как у вчерашнего дня, зато насыщает.']
};
G.N.ITEM_DEFAULT_W = { weapon: 3, armor: 20, shield: 6, potion: 0.5, throw: 1, ammo: 1, gear: 2, trinket: 0.5 };
// guess for items invented by the master: keywords -> kind label, flavour line
G.N.GUESS = [
  [/(ключ|отмычк)/i, 'ключ', 'Маленькая вещь, из-за которой кто-то не спит по ночам.'],
  [/(письм|свит|пергамент|записк|карта|книг|дневник|договор|грамот)/i, 'бумаги', 'Слова иногда весят больше, чем железо.'],
  [/(кольц|амулет|медальон|подвеск|брошь|серьг|оберег|талисман|символ)/i, 'украшение или оберег', 'Блестит тихо, как человек, который знает цену себе и другим.'],
  [/(зелье|настой|снадобье|склянк|бутыл|флакон|эликсир|яд|отвар)/i, 'снадобье', 'Содержимое выглядит подозрительно, но любопытство дороже.'],
  [/(меч|клинок|нож|кинжал|топор|копь|лук|арбалет|булав|дубин|молот)/i, 'оружие', 'Оружие, как и слова, лучше держать при себе.'],
  [/(плащ|шлем|броня|доспех|щит|перчат|сапог|накидк|одежд)/i, 'одежда или броня', 'Мелочь, которая хранит тепло и чужие секреты.'],
  [/(кукла|игрушк|жетон|значок|медаль|ленточк|локон|портрет|фигурк)/i, 'памятная вещь', 'Ценность только для того, кто помнит, откуда она.'],
  [/(монет|золот|слитк|драгоценн|камень|самоцвет|жемчуг)/i, 'ценность', 'Из тех вещей, ради которых люди забывают, как их зовут.']
];
// full card for an inventory entry; works for catalogue items, master-made items (with or without desc) and old saves
G.N.itemInfo = function (it) {
  var d = G.R.ITEMS[it.id], name = G.N.itemName(it), lines = [], what = '', flavour = '', w = null, price = null, kind = '';
  if (d) {
    var inf = G.R.ITEM_INFO[it.id] || []; kind = G.R.KIND_RU[d.kind] || 'Предмет'; w = inf[0] !== undefined ? inf[0] : (G.N.ITEM_DEFAULT_W[d.kind] || 1); what = inf[1] || ''; flavour = inf[2] || '';
    if (d.kind === 'weapon') {
      lines.push('Урон: ' + d.dmg + ', ' + d.type + (d.bonus ? ' · магический +' + d.bonus + ' к попаданию и урону' : ''));
      if ((d.props || []).length) lines.push('Свойства: ' + d.props.map(function (p) { return G.R.PROP_RU[p] || p; }).join('; '));
      if (d.align) lines.push('Откликается на мировоззрение: ' + d.align);
    } else if (d.kind === 'armor') { lines.push('Класс доспеха: ' + d.ac + (d.dexMax >= 99 ? ' + модификатор ЛОВ' : d.dexMax > 0 ? ' + ЛОВ (не больше +' + d.dexMax + ')' : ' (ЛОВ не добавляется)')); if (d.stealthDis) lines.push('Помеха на проверки Скрытности'); }
    else if (d.kind === 'shield') lines.push('+' + d.ac + ' к КД (занимает руку)');
    else if (d.kind === 'potion') { if (d.heal) lines.push('Лечит: ' + d.heal + ' хитов'); if (d.cures) lines.push('Снимает: ' + (G.R.CONDITIONS[d.cures] || d.cures)); lines.push('Использование: действие'); }
    else if (d.kind === 'throw') { lines.push('Бросок: ' + d.dmg + ' урона (' + d.type + ')' + (d.vsUndead ? ', особенно опасно для нежити' : '')); lines.push('Использование: действие'); }
    else if (d.kind === 'gear') { if (d.acBonus) lines.push('+' + d.acBonus + ' к КД'); if (d.saveBonus) lines.push('+' + d.saveBonus + ' ко всем спасброскам'); if (d.note) lines.push('Эффект: ' + d.note); }
    price = d.cost || 0;
    if (d.rarity) lines.push('Редкость: ' + (d.rarity === 'uncommon' ? 'необычный' : d.rarity === 'rare' ? 'редкий' : 'обычный'));
  } else {
    var g = null, nm = it.name || name; G.N.GUESS.forEach(function (x) { if (!g && x[0].test(nm)) g = x; });
    kind = g ? 'Необычная вещь: ' + g[1] : 'Необычная вещь'; what = it.desc || (g ? 'Найденная в пути вещь («' + name + '»): похоже на ' + g[1] + '.' : 'Найденная в пути вещь. Что именно это, расскажет история.'); flavour = g ? g[2] : 'Не каждая вещь в сумке нужна — иногда она нужна только для рассказа.';
    lines.push('Особых игровых свойств у предмета нет — он работает через сюжет.'); w = 1; price = null;
  }
  return { name: name, kind: kind, what: what, lines: lines, flavour: flavour, weight: w, price: price, qty: it.qty || 1 };
};
G.N.itemInfoHtml = function (inf, esc) {
  var h = '<p class="muted" style="margin:0">' + esc(inf.kind) + (inf.qty > 1 ? ' · ×' + inf.qty : '') + '</p><p>' + esc(inf.what) + '</p>';
  if (inf.lines.length) h += '<ul>' + inf.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
  h += '<p class="muted">Вес: ' + (inf.weight === null ? '—' : inf.weight + ' фнт') + ' · Цена: ' + (inf.price === null ? 'не оценена' : inf.price > 0 ? inf.price + ' зол.' : 'не продаётся (личная вещь)') + '</p>';
  if (inf.flavour) h += '<p><i>' + esc(inf.flavour) + '</i></p>';
  return h;
};

// a1zzz_magic: v0.5.6 item stats data: rarity scale, strength requirements, magic items (+1..+3 weapons/armour, rings, amulets, cloaks, an artifact), loot by CR
G.R.RARITY = {
  common: { ru: 'обычный', col: '#cfc6b0', n: 0 }, uncommon: { ru: 'необычный', col: '#6fcf6a', n: 1 }, rare: { ru: 'редкий', col: '#5aa0ff', n: 2 },
  very_rare: { ru: 'очень редкий', col: '#b07cff', n: 3 }, legendary: { ru: 'легендарный', col: '#ff9a3c', n: 4 }, artifact: { ru: 'артефакт', col: '#ff5a4a', n: 5 }
};
G.R.BONUS_VALUE = { 1: 500, 2: 2000, 3: 8000 };
G.R.BONUS_RARITY = { 1: 'uncommon', 2: 'rare', 3: 'very_rare' };
G.R.SLOT_RU = { main: 'Основная рука', off: 'Вторая рука', armor: 'Доспех', shield: 'Щит', ring1: 'Кольцо I', ring2: 'Кольцо II', neck: 'Шея', cloak: 'Плащ' };
G.R.ITEMS.chain_mail.strReq = 13; G.R.ITEMS.splint.strReq = 15;
G.R.ITEMS.cloak_prot.slot = 'cloak'; G.R.ITEMS.cloak_prot.attune = true;
G.R.ITEMS.crown.rarity = 'artifact';
(function () {
  var M = {
    plus1_dagger: { name: 'Кинжал Шёпота (+1)', kind: 'weapon', dmg: '1d4', type: 'колющий', props: ['finesse', 'light', 'thrown'], bonus: 1, cost: 400, rarity: 'uncommon' },
    plus2_sword: { name: 'Меч Пепельной Присяги (+2)', kind: 'weapon', dmg: '1d8', type: 'рубящий', props: ['versatile'], bonus: 2, cost: 2000, rarity: 'rare' },
    plus3_sword: { name: 'Клинок Последней Зари (+3)', kind: 'weapon', dmg: '1d8', type: 'рубящий', props: ['versatile'], bonus: 3, cost: 8000, rarity: 'very_rare' },
    plus2_longbow: { name: 'Лук Серого Сокола (+2)', kind: 'weapon', dmg: '1d8', type: 'колющий', props: ['ranged', 'two', 'heavy'], bonus: 2, cost: 2000, rarity: 'rare' },
    plus1_leather: { name: 'Кожанка Ночной Тени (+1)', kind: 'armor', ac: 11, dexMax: 99, bonus: 1, cost: 500, rarity: 'uncommon' },
    plus1_chain_shirt: { name: 'Кольчуга Стражи Ворот (+1)', kind: 'armor', ac: 13, dexMax: 2, bonus: 1, cost: 550, rarity: 'uncommon' },
    plus2_breastplate: { name: 'Кираса Святой Ирмы (+2)', kind: 'armor', ac: 14, dexMax: 2, bonus: 2, cost: 2400, rarity: 'rare' },
    plus1_shield: { name: 'Щит Псов Вдовы (+1)', kind: 'shield', ac: 2, bonus: 1, cost: 500, rarity: 'uncommon' },
    plus2_shield: { name: 'Щит Скованного Солнца (+2)', kind: 'shield', ac: 2, bonus: 2, cost: 2000, rarity: 'rare' },
    ring_prot: { name: 'Кольцо защиты', kind: 'gear', slot: 'ring', attune: true, acBonus: 1, saveBonus: 1, cost: 1500, rarity: 'rare' },
    ring_fire: { name: 'Кольцо огнестойкости', kind: 'gear', slot: 'ring', attune: true, resist: ['огонь'], cost: 1200, rarity: 'rare' },
    ring_mind: { name: 'Кольцо ясного разума', kind: 'gear', slot: 'ring', attune: true, saveAdv: ['charm', 'fear'], cost: 600, rarity: 'uncommon' },
    amulet_health: { name: 'Амулет здоровья', kind: 'gear', slot: 'neck', attune: true, abil: { con: 2 }, cost: 2500, rarity: 'rare' },
    amulet_heal: { name: 'Ладанка Сестры Ирмы', kind: 'gear', slot: 'neck', attune: true, charges: 3, heal: '2d4+2', cost: 700, rarity: 'uncommon' },
    amulet_plague: { name: 'Оберег от мора', kind: 'gear', slot: 'neck', saveAdv: ['disease'], cost: 300, rarity: 'uncommon' },
    cloak_shadow: { name: 'Плащ Тени', kind: 'gear', slot: 'cloak', attune: true, skillAdv: ['stealth'], cost: 800, rarity: 'uncommon' },
    cloak_ash: { name: 'Плащ Пепла', kind: 'gear', slot: 'cloak', attune: true, resist: ['некротика'], saveBonus: 1, cost: 1800, rarity: 'rare' },
    crown_sun: { name: 'Венец Скованного Солнца', kind: 'gear', slot: 'neck', attune: true, abil: { wis: 2, cha: 2 }, saveBonus: 2, resist: ['излучение'], cost: 50000, rarity: 'artifact' }
  };
  Object.keys(M).forEach(function (k) { G.R.ITEMS[k] = M[k]; });
  var I = {
    plus1_dagger: [1, 'Тонкий кинжал с рунами вдоль дола: +1 к попаданию и урону.', 'Говорят, он режет тише, чем дышит его хозяин.'],
    plus2_sword: [3, 'Длинный меч, закалённый в пепле сожжённых знамён: +2 к попаданию и урону.', 'Каждая присяга оставила на клинке серый след.'],
    plus3_sword: [3, 'Легендарный меч из светлой стали: +3 к попаданию и урону.', 'Его последний хозяин погиб на рассвете — и рассвет всё равно наступил.'],
    plus2_longbow: [2, 'Длинный лук из серого ясеня: +2 к попаданию и урону.', 'Стрела из него летит, как сокол на добычу, — молча.'],
    plus1_leather: [10, 'Чёрная кожанка с вшитыми оберегами: лёгкий доспех, +1 к КД.', 'В темноте она почти не видна — как и тот, кто её носит.'],
    plus1_chain_shirt: [20, 'Кольчужная рубаха стражи с выбитым знаком ворот: +1 к КД.', 'Её кольца пережили три осады и одного глупого хозяина.'],
    plus2_breastplate: [20, 'Кираса из монастырской кузни, освящённая сёстрами: +2 к КД.', 'На изнанке выцарапана молитва — и чья-то кровь её так и не стёрла.'],
    plus1_shield: [6, 'Щит наёмников «Псов Вдовы» с чёрным псом на коже: +3 к КД вместо +2.', 'Псы не отступают — и их щиты тоже.'],
    plus2_shield: [6, 'Щит с золотым солнцем в цепях: +4 к КД вместо +2.', 'Удары по нему звенят, как соборный колокол.'],
    ring_prot: [0, 'Серебряное кольцо с тусклым камнем: +1 к КД и ко всем спасброскам. Нужна настройка.', 'Камень теплеет, когда беда рядом.'],
    ring_fire: [0, 'Медное кольцо с красной жилкой: сопротивление урону огнём. Нужна настройка.', 'Пламя лижет кожу, как старая собака, — и не кусает.'],
    ring_mind: [0, 'Простое железное кольцо: преимущество на спасброски от очарования и страха. Нужна настройка.', 'В голове от него становится тихо и пусто, как в храме после службы.'],
    amulet_health: [0, 'Янтарный амулет с застывшей пчелой: +2 к Телосложению. Нужна настройка.', 'Пока он на тебе, мор обходит стороной — почти всегда.'],
    amulet_heal: [0, 'Ладанка с частицей мощей: 3 заряда, каждый лечит 2к4+2 хитов (действие). Заряды возвращаются после долгого отдыха. Нужна настройка.', 'Пахнет ладаном и чужой молитвой.'],
    amulet_plague: [0, 'Оберег из трав и кости на шнурке: преимущество на спасброски от болезни. Без настройки.', 'Старухи на рынке клянутся, что он работает. Иногда они правы.'],
    cloak_shadow: [1, 'Плащ цвета мокрой сажи: преимущество на проверки Скрытности. Нужна настройка.', 'В нём тень принимает тебя за свою.'],
    cloak_ash: [1, 'Серый плащ, пахнущий гарью: сопротивление некротике и +1 к спасброскам. Нужна настройка.', 'Сшит из погребальных покровов — и потому мёртвые его боятся.'],
    crown_sun: [3, 'Венец древних королей Вельмарки: +2 к Мудрости и Харизме, +2 ко всем спасброскам, сопротивление излучению. Нужна настройка.', 'Его надевали короли, которых потом никто не помнил. Кроме венца.']
  };
  Object.keys(I).forEach(function (k) { G.R.ITEM_INFO[k] = I[k]; });
})();
// magic loot by the strongest enemy's CR: [minCR, pool of ids]; level caps still apply (G.IS.maxBonus)
G.R.LOOT = [
  [0, ['healing_potion', 'healing_potion', 'antitoxin', 'holy_water', 'alch_fire', 'ash_balm']],
  [1, ['healing_potion', 'greater_healing', 'plus1_dagger', 'plus1_leather', 'amulet_plague', 'ash_balm']],
  [2, ['greater_healing', 'plus1_sword', 'plus1_shield', 'plus1_chain_shirt', 'plus1_bow', 'plus1_mace', 'ring_mind', 'cloak_shadow', 'amulet_heal', 'cloak_prot']],
  [5, ['plus2_sword', 'plus2_shield', 'plus2_breastplate', 'plus2_longbow', 'ring_prot', 'ring_fire', 'amulet_health', 'cloak_ash']],
  [11, ['plus3_sword', 'plus2_breastplate', 'ring_prot', 'amulet_health', 'cloak_ash']],
  [17, ['crown_sun', 'plus3_sword']]
];

// v0.6.0: descriptions for the SRD weapons, armour and gear added with the 12 SRD classes (weights per SRD 5.1, in lb)
(function () {
  var I = G.R.ITEM_INFO, add = {
    club: [2, 'Простое оружие: увесистая дубовая палка. Урон 1к4 дробящий, лёгкое.', 'Ею гоняют собак и мародёров. Иногда — наоборот.'],
    greatclub: [10, 'Простое двуручное оружие: тяжёлая окованная палица. Урон 1к8 дробящий.', 'Сучковатая, тёмная от чужой крови и собственной смолы.'],
    javelin: [2, 'Простое оружие: метательное копьё. Урон 1к6 колющий, бросок 30/120 футов.', 'Наконечник перевязан чёрной лентой — на удачу или на поминки.'],
    light_hammer: [2, 'Простое оружие: лёгкий молот, лёгкий и метательный. Урон 1к4 дробящий, бросок 20/60.', 'Им же забивают гвозди в двери заражённых домов.'],
    sickle: [2, 'Простое оружие: серп, лёгкий. Урон 1к4 рубящий. Любим друидами и жнецами.', 'Лезвие помнит колосья, но последний урожай был другим.'],
    dart: [0.25, 'Простое дальнобойное оружие: метательный дротик с фехтовальным свойством. Урон 1к4 колющий, 20/60.', 'Оперение из вороньих перьев, остриё смазано чем-то горьким.'],
    sling: [0, 'Простое дальнобойное оружие: праща. Урон 1к4 дробящий, дальность 30/120 футов.', 'Кусок кожи и два ремня — оружие пастухов и тех, кому нечего терять.'],
    scimitar: [3, 'Воинское оружие: изогнутый клинок, лёгкий и фехтовальный. Урон 1к6 рубящий.', 'Пришёл с караваном с юга; караван не вернулся.'],
    greatsword: [6, 'Воинское двуручное тяжёлое оружие. Урон 2к6 рубящий.', 'Им рубили ворота чумного квартала, когда ключи потеряли.'],
    maul: [10, 'Воинское двуручное тяжёлое оружие: боевая кувалда. Урон 2к6 дробящий.', 'Кузнец говорил, что ею можно выпрямить что угодно. Кроме судьбы.'],
    glaive: [6, 'Воинское древковое оружие: тяжёлое, двуручное, с досягаемостью. Урон 1к10 рубящий.', 'Длинное лезвие на древке — держит заразу на расстоянии.'],
    halberd: [6, 'Воинское древковое оружие: тяжёлое, двуручное, с досягаемостью. Урон 1к10 рубящий.', 'Стражники карантина носят их у застав. Этой уже никто не носит.'],
    flail: [2, 'Воинское оружие: цеп с шипастым билом. Урон 1к8 дробящий.', 'Цепь звенит, как колокол по покойнику.'],
    morningstar: [4, 'Воинское оружие: моргенштерн. Урон 1к8 колющий.', 'Шипы стёрты — значит, им пользовались часто.'],
    war_pick: [2, 'Воинское оружие: боевая кирка, пробивающая доспех. Урон 1к8 колющий.', 'Гномы шахт уверяют, что ею можно вскрыть даже склеп.'],
    whip: [3, 'Воинское оружие: кнут, фехтовальный, с досягаемостью. Урон 1к4 рубящий.', 'Им гнали скот к ямам, когда пришёл мор.'],
    trident: [4, 'Воинское оружие: трезубец, метательный, универсальный. Урон 1к6 колющий (1к8 двумя руками).', 'Рыбацкий, с болот. Зубцы позеленели от тины.'],
    hand_crossbow: [3, 'Воинское дальнобойное оружие: ручной арбалет, лёгкий, требует перезарядки. Урон 1к6 колющий, 30/120.', 'Тихий, как шёпот, — любимец контрабандистов.'],
    padded: [8, 'Лёгкий доспех: стёганка. КД 11 + модификатор Ловкости, помеха на Скрытность.', 'Простёган конским волосом и пропах чужим потом.'],
    hide: [12, 'Средний доспех: шкуры и меха. КД 12 + Ловкость (максимум +2).', 'Сшит из шкур зверей, павших от той же болезни, что и люди.'],
    ring_mail: [40, 'Тяжёлый доспех: кожа с нашитыми кольцами. КД 14, помеха на Скрытность.', 'Кольца звенят на каждом шаге — тихо в нём не пройти.'],
    half_plate: [40, 'Средний доспех: полулаты. КД 15 + Ловкость (максимум +2), помеха на Скрытность.', 'Нагрудник с вмятиной точно над сердцем. Прежний владелец не дожил до починки.'],
    plate: [65, 'Тяжёлый доспех: полные латы. КД 18, нужна Сила 15, помеха на Скрытность.', 'Латы рыцаря-храмовника. Внутри до сих пор пахнет ладаном.'],
    wood_shield: [6, 'Деревянный щит: +2 к КД. Подходит друидам (без металла).', 'Обод обгорел — щит пережил по меньшей мере один пожар.'],
    lute: [2, 'Музыкальный инструмент: лютня. Фокус барда для заклинаний.', 'Одна струна новая — остальные помнят старые песни.'],
    druid_focus: [0, 'Друидический фокус: веточка омелы в оплётке. Заменяет материальные компоненты без цены.', 'Омела сорвана в полнолуние с дуба, что пережил мор.'],
    component_pouch: [2, 'Мешочек с компонентами для заклинаний: перья, сера, пыль, кусочки костей.', 'Внутри что-то шевелится. Вероятно, это всего лишь сушёный жук.'],
    entertainer_pack: [38, 'Набор артиста: рюкзак, спальник, костюмы, свечи, рационы, бурдюк, грим.', 'Костюм шута сложен поверх траурной рясы.'],
    dungeoneer_pack: [61, 'Набор исследователя подземелий: рюкзак, лом, молоток, крюки, факелы, трутница, рационы, верёвка.', 'Верёвка обрезана с одного конца — кто-то спускался и не поднялся.'],
    diplomat_pack: [36, 'Набор дипломата: сундучок, футляры для карт и свитков, хорошая одежда, чернила, перо, лампа, бумага, духи, сургуч, мыло.', 'Духи почти выветрились, но сургуч с гербом ещё цел.'],
    herbalism_kit: [3, 'Набор травника: ножницы, ступка, мешочки и флаконы. Нужен для лекарств и противоядий.', 'Сушёные травы пахнут летом, которого в этих краях давно не было.']
  };
  for (var k in add) if (!I[k]) I[k] = add[k];
})();

// a2_engine: character, checks, saves, inventory, rests, levels, combat. The ONLY source of truth for mechanics.
G.E = {};
var R = G.R;
G.E.newChar = function (o) {
  var race = R.RACES[o.race], cls = R.CLASSES[o.cls], bg = R.BACKGROUNDS[o.bg];
  var c = { name: o.name || 'Безымянный', race: o.race, cls: o.cls, bg: o.bg, base: G.clone(o.base), abil: {}, lvl: 1, xp: 0,
    skills: [], expertise: [], inv: [], gold: 0, cond: [], deathSaves: { s: 0, f: 0 }, dead: false, temp: 0,
    res: {}, cantrips: (cls.cantrips || []).slice(), spells: [], slots: [], slotsMax: [], conc: null, effects: {}, al: G.AL.make(o.align), epic: [], oath: null, gender: (o.gender === 'f' || o.gender === 'n') ? o.gender : 'm', look: G.AP.norm(o.look, o.gender) };
  R.ABIL.forEach(function (a) { c.abil[a] = G.clamp((o.base[a] || 10) + ((race.bonus || {})[a] || 0), 3, 20); });
  var sk = {};
  (race.skills || []).forEach(function (s) { sk[s] = 1; });
  (bg.skills || []).forEach(function (s) { sk[s] = 1; });
  (o.skills || []).forEach(function (s) { if (R.SKILLS[s]) sk[s] = 1; });
  c.skills = Object.keys(sk);
  if (cls.expertise) c.expertise = (o.expertise && o.expertise.length ? o.expertise : c.skills).filter(function (s) { return sk[s]; }).slice(0, cls.expertise);
  cls.gear.concat(bg.gear).forEach(function (id) { G.E.addItem(c, id, 1, true); });
  c.gold = bg.gold + 5 * (1 + Math.floor(G.rng() * 4));
  G.E.autoEquip(c);
  c.hpMax = cls.hd + G.mod(c.abil.con) + (race.hpPerLevel || 0) + G.R.SOLO_HP1; c.hp = c.hpMax; c.hd = 1; // solo-hero rule: extra HP at level 1
  G.E.refreshSpells(c, true);
  G.E.resetRes(c, 'long'); if (G.SK) G.SK.ensure(c);
  if (c.cls === 'wizard') { c.effects.mage_armor = 1; c.slots[0] = Math.max(0, c.slots[0] - 1); }
  return c;
};
G.E.roll4d6 = function () { var r = [G.d(6), G.d(6), G.d(6), G.d(6)].sort(function (a, b) { return a - b; }); return { dice: r, total: r[1] + r[2] + r[3] }; };
G.E.pointBuyCost = function (base) { var t = 0; for (var i = 0; i < R.ABIL.length; i++) { var v = base[R.ABIL[i]]; if (R.POINT_COST[v] === undefined) return 999; t += R.POINT_COST[v]; } return t; };
G.E.suggestArray = function (cls, vals) { // place sorted values by class priority
  var pri = { fighter: ['str', 'con', 'dex', 'wis', 'cha', 'int'], rogue: ['dex', 'con', 'wis', 'int', 'cha', 'str'], wizard: ['int', 'con', 'dex', 'wis', 'cha', 'str'], cleric: ['wis', 'con', 'str', 'cha', 'dex', 'int'], ranger: ['dex', 'wis', 'con', 'str', 'int', 'cha'], warlock: ['cha', 'con', 'dex', 'wis', 'int', 'str'] }[cls];
  var v = vals.slice().sort(function (a, b) { return b - a; }), o = {}; pri.forEach(function (a, i) { o[a] = v[i]; }); return o;
};
G.E.profB = function (c) { return R.prof(c.lvl); };
G.E.abilMod = function (c, a) { return G.mod(c.abil[a] + (G.IS ? G.IS.abilBonus(c, a) : 0)); };
G.E.skillMod = function (c, s) { var d = R.SKILLS[s]; var m = G.E.abilMod(c, d[1]); if (c.skills.indexOf(s) >= 0) m += G.E.profB(c) * (c.expertise.indexOf(s) >= 0 ? 2 : 1); return m; };
G.E.saveMod = function (c, a) { var m = G.E.abilMod(c, a); if (R.CLASSES[c.cls].saves.indexOf(a) >= 0 || (a === 'wis' && c.cls === 'rogue' && c.lvl >= 15)) m += G.E.profB(c); if (G.AL.oathKept(c)) m += 1; if (G.EP.has(c, 'fate')) m += 1; m += G.IS.sum(c, 'saveBonus'); return m; };
G.E.hasCond = function (c, k) { return c.cond.indexOf(k) >= 0; };
G.E.addCond = function (c, k) { if (R.CONDITIONS[k] && c.cond.indexOf(k) < 0) { c.cond.push(k); return true; } return false; };
G.E.delCond = function (c, k) { var i = c.cond.indexOf(k); if (i >= 0) { c.cond.splice(i, 1); return true; } return false; };
// --- inventory
G.E.findItem = function (c, id) { for (var i = 0; i < c.inv.length; i++) if (c.inv[i].id === id) return c.inv[i]; return null; };
G.E.addItem = function (c, id, qty, silent, custom) {
  qty = qty || 1; var def = R.ITEMS[id];
  if (!def && !custom) return null;
  var stack = def && (def.kind === 'potion' || def.kind === 'throw' || def.kind === 'gear' || def.kind === 'ammo');
  var it = stack ? G.E.findItem(c, id) : null;
  if (it) { it.qty += qty; return it; }
  it = { id: id, name: def ? def.name : custom.name, kind: def ? def.kind : (custom.kind || 'trinket'), qty: qty, eq: false };
  if (custom && custom.desc) it.desc = custom.desc;
  if (!stack && qty > 1) { it.qty = 1; c.inv.push(it); for (var k = 1; k < qty; k++) c.inv.push(G.clone(it)); return it; }
  c.inv.push(it); return it;
};
G.E.removeItem = function (c, id, qty) { qty = qty || 1; var it = G.E.findItem(c, id); if (!it) return false; it.qty -= qty; if (it.qty <= 0) { c.inv.splice(c.inv.indexOf(it), 1); G.E.autoEquip(c, true); } return true; };
G.E.hasEq = function (c, id) { var it = G.E.findItem(c, id), d = R.ITEMS[id]; if (!it || !d) return false; if (d.slot) return !!(it.eq && (!d.attune || it.att)); return !!(it.eq || d.kind === 'gear'); };
G.E.autoEquip = function (c, keep) {
  var best = { armor: null, shield: null, weapon: null }, sc = function (it) { var d = R.ITEMS[it.id]; if (!d) return -1; if (d.kind === 'armor') return d.ac + Math.min(d.dexMax, G.mod(c.abil.dex)); if (d.kind === 'weapon') return G.diceMax(d.dmg) + (d.bonus || 0) * 3 + (d.props.indexOf('ranged') >= 0 ? -0.5 : 0); return 1; };
  c.inv.forEach(function (it) { var d = R.ITEMS[it.id]; if (!d || it.slot === 'off') return; if (keep && it.eq) { best[d.kind] = it; return; } if ((d.kind === 'armor' || d.kind === 'shield' || d.kind === 'weapon') && (!best[d.kind] || sc(it) > sc(best[d.kind]))) best[d.kind] = it; });
  c.inv.forEach(function (it) { var d = R.ITEMS[it.id]; if (d && it.slot !== 'off' && (d.kind === 'armor' || d.kind === 'shield' || d.kind === 'weapon')) it.eq = (best[d.kind] === it); });
  var w = best.weapon && R.ITEMS[best.weapon.id]; if (w && w.props.indexOf('two') >= 0 && best.shield) best.shield.eq = false;
  if (G.IS) G.IS.fixSlots(c);
};
G.E.equip = function (c, idx, slot) { return G.IS.equip(c, idx, slot).ok; };
G.E.equipped = function (c, kind) { for (var i = 0; i < c.inv.length; i++) { var d = R.ITEMS[c.inv[i].id]; if (c.inv[i].eq && d && d.kind === kind && c.inv[i].slot !== 'off') return c.inv[i]; } return null; };
G.E.weapons = function (c) { var seen = {}; return c.inv.filter(function (it) { var d = R.ITEMS[it.id]; if (!d || d.kind !== 'weapon' || seen[it.id]) return false; seen[it.id] = 1; return true; }); };
G.E.ac = function (c) {
  var a = G.E.equipped(c, 'armor'), s = G.E.equipped(c, 'shield'), dm = G.E.abilMod(c, 'dex'), ac;
  if (a) { var d = R.ITEMS[a.id]; ac = d.ac + G.IS.bonus(a) + Math.min(d.dexMax, dm); } else ac = (c.effects.mage_armor ? 13 : 10) + dm;
  if (s) ac += 2 + G.IS.bonus(s); ac += G.IS.sum(c, 'acBonus'); if (c.cls === 'fighter' && c.lvl >= 10) ac += 1; if (G.EP.has(c, 'warding')) ac += 1; if (c.effects.shield) ac += 5; if (G.SK) { if (a && G.SK.has(c, 'guardian')) ac += 1; if (!a && G.SK.has(c, 'nimble')) ac += 1; } return ac;
};
G.E.spellDC = function (c) { var a = R.CLASSES[c.cls].castAbil; return a ? 8 + G.E.profB(c) + G.E.abilMod(c, a) + (G.SK && G.SK.has(c, 'gifted') ? 1 : 0) : 0; };
G.E.spellAtk = function (c) { var a = R.CLASSES[c.cls].castAbil; return a ? G.E.profB(c) + G.E.abilMod(c, a) + (G.EP.has(c, 'prowess') ? 2 : 0) + (G.SK && G.SK.has(c, 'gifted') ? 1 : 0) : 0; };
G.E.maxSpellLvl = function (c) { var t = R.CLASSES[c.cls].caster; if (!t) return 0; if (t === 'pact') return R.PACT[c.lvl][1]; var s = R.SLOTS[t][c.lvl]; return s.length; };
G.E.refreshSpells = function (c, init) {
  var cls = R.CLASSES[c.cls], t = cls.caster; if (!t) return;
  var max = G.E.maxSpellLvl(c), n = R.KNOWN[t][c.lvl], known = c.spells.slice();
  var cand = cls.spells.filter(function (s) { return known.indexOf(s) < 0 && R.SPELLS[s].lvl <= max; });
  if (!init) cand.sort(function (a, b) { return R.SPELLS[b].lvl - R.SPELLS[a].lvl; });
  var haveTop = known.some(function (s) { return R.SPELLS[s].lvl === max; });
  cand.forEach(function (s) { if (known.length < n && (haveTop || R.SPELLS[s].lvl === max || init)) { known.push(s); if (R.SPELLS[s].lvl === max) haveTop = true; } });
  cand.forEach(function (s) { if (known.length < n && known.indexOf(s) < 0) known.push(s); });
  c.spells = known;
  if (t === 'pact') { c.slotsMax = []; var p = R.PACT[c.lvl]; for (var i = 0; i < p[1]; i++) c.slotsMax.push(i === p[1] - 1 ? p[0] : 0); }
  else c.slotsMax = R.SLOTS[t][c.lvl].slice();
  if (G.EP.has(c, 'recall') && c.slotsMax.length) c.slotsMax[c.slotsMax.length - 1]++;
  if (t === 'pact') Object.keys(R.ARCANUM).forEach(function (l) { if (c.lvl >= +l) { var lv = R.ARCANUM[l]; if (!c.spells.some(function (s) { return R.SPELLS[s].lvl === lv; })) { var pick = cls.spells.filter(function (s) { return R.SPELLS[s].lvl === lv; })[0]; if (pick) c.spells.push(pick); } } });
  if (init || !c.slots || c.slots.length !== c.slotsMax.length) c.slots = c.slotsMax.slice();
  if (cls.cantrips && c.lvl >= 1) c.cantrips = cls.cantrips.slice();
};
G.E.resetRes = function (c, kind) {
  if (kind === 'long' && G.IS) G.IS.recharge(c);
  var r = c.res;
  if (c.cls === 'fighter') { r.secondWind = 1; r.actionSurge = c.lvl >= 17 ? 2 : c.lvl >= 2 ? 1 : 0; }
  if (c.cls === 'cleric') r.channel = !G.AL.faithOk(c) ? 0 : c.lvl >= 18 ? 3 : c.lvl >= 6 ? 2 : c.lvl >= 2 ? 1 : 0;
  if (c.cls === 'warlock') c.slots = c.slotsMax.slice();
  if (kind === 'long') {
    r.resolve = G.EP.has(c, 'immortality') ? 2 : 1;
    if (c.cls === 'warlock') { r.arc = {}; Object.keys(R.ARCANUM).forEach(function (l) { if (c.lvl >= +l) r.arc[R.ARCANUM[l]] = 1; }); }
    if (c.cls === 'wizard') r.arcaneRec = 1;
    if (c.race === 'halforc') r.relentless = 1;
    if (c.race === 'tiefling') r.rebuke = c.lvl >= 3 ? 1 : 0;
    c.slots = c.slotsMax.slice();
  }
};
G.E.shortRest = function (c) {
  var log = [], hdie = R.CLASSES[c.cls].hd, gained = 0;
  while (c.hd > 0 && c.hp < c.hpMax * 0.75) { var r = G.d(hdie) + G.E.abilMod(c, 'con'); r = Math.max(1, r); c.hd--; c.hp = Math.min(c.hpMax, c.hp + r); gained += r; }
  G.E.resetRes(c, 'short');
  if (c.cls === 'wizard' && c.res.arcaneRec) { var budget = Math.ceil(c.lvl / 2); for (var i = c.slots.length - 1; i >= 0; i--) while (c.slots[i] < c.slotsMax[i] && budget >= i + 1) { c.slots[i]++; budget -= i + 1; c.res.arcaneRec = 0; } }
  log.push('Короткий отдых: +' + gained + ' хитов (осталось костей хитов: ' + c.hd + ').');
  return log;
};
G.E.longRest = function (c) {
  c.hp = c.hpMax; c.hd = Math.min(c.lvl, c.hd + Math.max(1, Math.floor(c.lvl / 2))); G.E.resetRes(c, 'long');
  G.E.delCond(c, 'poisoned'); G.E.delCond(c, 'exhausted'); G.E.delCond(c, 'frightened'); G.E.delCond(c, 'bleeding'); c.temp = 0; c.effects = {}; c.deathSaves = { s: 0, f: 0 };
  var extra = '';
  if (c.cls === 'wizard' && c.spells.indexOf('mage_armor') >= 0 && c.slots[0] > 0 && !G.E.equipped(c, 'armor')) { c.slots[0]--; c.effects.mage_armor = 1; extra = ' Доспехи мага наложены на день (одна ячейка 1 круга).'; }
  return ['Долгий отдых: хиты, ячейки и умения восстановлены.' + extra];
};
// --- d20 tests
G.E.d20 = function (c, adv) {
  var lucky = c && ((R.RACES[c.race] && R.RACES[c.race].lucky) || G.EP.has(c, 'luck'));
  var one = function () { var r = G.d(20); if (lucky && r === 1) r = G.d(20); return r; };
  var a = one(), b = adv ? one() : null, die = a;
  if (adv > 0) die = Math.max(a, b); else if (adv < 0) die = Math.min(a, b);
  return { dice: adv ? [a, b] : [a], die: die, adv: adv || 0 };
};
G.E.netAdv = function (list) { var p = 0, n = 0; list.forEach(function (x) { if (x > 0) p = 1; if (x < 0) n = 1; }); return p - n; };
// check: {skill|abil, dc, adv, label}
G.E.check = function (c, o) {
  var skill = o.skill && R.SKILLS[o.skill] ? o.skill : null, abil = skill ? R.SKILLS[skill][1] : (o.abil || 'str');
  var mod = skill ? G.E.skillMod(c, skill) : G.E.abilMod(c, abil), advs = [o.adv || 0];
  if (G.E.hasCond(c, 'poisoned') || G.E.hasCond(c, 'frightened') || G.E.hasCond(c, 'exhausted')) advs.push(-1);
  if (skill === 'stealth') { var a = G.E.equipped(c, 'armor'); if (a && R.ITEMS[a.id].stealthDis) advs.push(-1); }
  if (skill && G.IS && G.IS.skillAdv(c, skill)) advs.push(1); if ((skill === 'athletics' || skill === 'acrobatics') && G.IS && G.IS.strShort(c)) advs.push(-1);
  if (c.effects.bless) mod += 0; // bless applies to attacks/saves
  var r = G.E.d20(c, G.E.netAdv(advs)), total = r.die + mod;
  if (skill && G.CL.lv(c, 'rogue') >= 11 && c.skills.indexOf(skill) >= 0 && r.die < 10) total = 10 + mod; // reliable talent
  var label = skill ? R.SKILLS[skill][0] + ' (' + R.ABIL_SHORT[abil] + ')' : 'Проверка: ' + R.ABIL_RU[abil];
  var res = { kind: 'check', skill: skill, abil: abil, dice: r.dice, die: r.die, adv: r.adv, mod: mod, total: total, dc: o.dc, success: total >= o.dc, nat20: r.die === 20, nat1: r.die === 1, label: label };
  if (skill && G.SK && !o.noPractice) res.practice = G.SK.practice(c, skill, res);
  return res;
};
G.E.save = function (c, o) {
  var abil = o.abil, mod = G.E.saveMod(c, abil), advs = [o.adv || 0], extra = 0;
  if (abil === 'con' && G.E.hasCond(c, 'plague')) advs.push(-1);
  if (o.vs === 'disease' && G.E.hasEq(c, 'herb_mask')) advs.push(1);
  if (o.vs === 'poison' && R.RACES[c.race].resist && R.RACES[c.race].resist.indexOf('яд') >= 0) advs.push(1);
  if (o.vs === 'fear' && c.race === 'halfling') advs.push(1);
  if (o.vs === 'charm' && c.race === 'elf') advs.push(1);
  if (G.IS && G.IS.saveAdv(c, o.vs)) advs.push(1);
  if (G.SK) { if ((o.vs === 'poison' || o.vs === 'disease') && G.SK.has(c, 'hardy')) advs.push(1); if ((o.vs === 'fear' || o.vs === 'charm') && G.SK.has(c, 'willful')) advs.push(1); }
  if (c.effects.bless) extra = G.d(4);
  var r = G.E.d20(c, G.E.netAdv(advs)), total = r.die + mod + extra;
  return { kind: 'save', abil: abil, dice: r.dice, die: r.die, adv: r.adv, mod: mod + extra, total: total, dc: o.dc, success: total >= o.dc, nat20: r.die === 20, nat1: r.die === 1, label: 'Спасбросок: ' + R.ABIL_RU[abil] + (extra ? ' (+благословение ' + extra + ')' : '') };
};
G.E.resistMult = function (c, type) { var r = (R.RACES[c.race].resist || []).concat(G.IS ? G.IS.resists(c) : []); return r.indexOf(type) >= 0 ? 0.5 : 1; };
G.E.damage = function (c, amt, type, log) {
  amt = Math.max(0, Math.floor(amt * G.E.resistMult(c, type || '')));
  if (c.temp > 0) { var t = Math.min(c.temp, amt); c.temp -= t; amt -= t; }
  if (c.hp <= 0 && amt > 0) { c.deathSaves.f += 1; if (c.deathSaves.f >= 3) c.dead = true; return amt; }
  c.hp -= amt;
  if (c.hp <= 0) {
    if (-c.hp >= c.hpMax) { c.hp = 0; c.dead = true; return amt; }
    if (c.res.relentless) { c.res.relentless = 0; c.hp = 1; if (log) log.push('Непоколебимая стойкость! Ты остаёшься на ногах с 1 хитом.'); return amt; }
    if (c.res.resolve) { c.res.resolve = 0; c.hp = 1; if (log) log.push('Упрямство одиночки (домашнее правило соло-героя): ты не падаешь — пока. (1 хит; вернётся после долгого отдыха)'); return amt; }
    c.hp = 0; c.deathSaves = { s: 0, f: 0 };
  }
  return amt;
};
G.E.heal = function (c, amt) { if (c.dead) return 0; var before = c.hp; c.hp = Math.min(c.hpMax, Math.max(0, c.hp) + Math.max(0, amt)); if (c.hp > 0) c.deathSaves = { s: 0, f: 0 }; return c.hp - before; };
G.E.deathSave = function (c) {
  var r = G.E.d20(c, 0), res = { kind: 'death', dice: r.dice, die: r.die, mod: 0, total: r.die, dc: 10, success: r.die >= 10, label: 'Спасбросок от смерти' };
  if (r.die === 20) { c.hp = 1; c.deathSaves = { s: 0, f: 0 }; res.revive = true; }
  else if (r.die === 1) c.deathSaves.f += 2; else if (r.die >= 10) c.deathSaves.s += 1; else c.deathSaves.f += 1;
  if (c.deathSaves.f >= 3) { c.dead = true; res.dead = true; } else if (c.deathSaves.s >= 3) { res.stable = true; c.stable = true; }
  return res;
};
G.E.addXP = function (c, n) {
  c.xp += Math.max(0, n | 0); var ups = [];
  while (c.lvl < R.MAX_LEVEL && c.xp >= R.XP[c.lvl]) { ups.push(G.E.levelUp(c)); }
  c.epic = c.epic || [];
  while (c.lvl >= R.MAX_LEVEL && c.epic.length < G.EP.BOONS.length && c.xp >= R.XP[R.MAX_LEVEL - 1] + (c.epic.length + 1) * R.EPIC_STEP) ups.push(G.E.epicBoon(c));
  return ups;
};
G.E.nextXP = function (c) { return c.lvl < R.MAX_LEVEL ? R.XP[c.lvl] : ((c.epic || []).length < G.EP.BOONS.length ? R.XP[R.MAX_LEVEL - 1] + ((c.epic || []).length + 1) * R.EPIC_STEP : null); };
G.E.upLabel = function (u) { return u.epic ? 'ЭПИЧЕСКИЙ ДАР: ' + u.name : 'НОВЫЙ УРОВЕНЬ ' + u.lvl + '!'; };
G.E.epicBoon = function (c) {
  var b = G.EP.BOONS[c.epic.length]; c.epic.push(b.id);
  if (b.id === 'fortitude') { c.hpMax += 40; c.hp += 40; }
  if (b.id === 'might') { var p = R.CLASSES[c.cls].primary; c.abil[p] = Math.min(24, c.abil[p] + 2); }
  if (b.id === 'recall') { G.E.refreshSpells(c); c.slots = c.slotsMax.slice(); }
  if (b.id === 'immortality') c.res.resolve = 2;
  return { lvl: '20+', epic: true, name: b.name, hp: 0, feats: [b.name] };
};
G.E.asiLevel = function (c, l) { return R.ASI.all.indexOf(l) >= 0 || (R.ASI[c.cls] || []).indexOf(l) >= 0; };
G.E.levelUp = function (c) {
  var cls = R.CLASSES[c.cls]; c.lvl++;
  var gain = Math.max(1, Math.floor(cls.hd / 2) + 1 + G.E.abilMod(c, 'con') + (R.RACES[c.race].hpPerLevel || 0)) + G.R.SOLO_HP_LVL;
  c.hpMax += gain; c.hp += gain; c.hd++;
  if (G.E.asiLevel(c, c.lvl) && G.SK && G.SK.manual) { G.SK.ensure(c).pend.asi++; }
  else if (G.E.asiLevel(c, c.lvl)) { var p = cls.primary; var add = Math.max(0, Math.min(2, 20 - c.abil[p])); c.abil[p] += add; if (add < 2) { var add2 = Math.max(0, Math.min(2 - add, 20 - c.abil.con)); c.abil.con += add2; if (add + add2 < 2) c.abil.dex = Math.min(20, c.abil.dex + (2 - add - add2)); } }
  var oldMax = (c.slotsMax || []).slice(), oldSlots = (c.slots || []).slice();
  G.E.refreshSpells(c);
  if (cls.caster === 'pact') c.slots = c.slotsMax.slice();
  else c.slots = c.slotsMax.map(function (m, i) { return G.clamp((oldSlots[i] || 0) + m - (oldMax[i] || 0), 0, m); });
  if (c.cls === 'fighter') { c.res.secondWind = 1; c.res.actionSurge = c.lvl >= 17 ? 2 : c.lvl >= 2 ? 1 : 0; }
  if (c.cls === 'cleric' && (c.lvl === 2 || c.lvl === 6 || c.lvl === 18)) c.res.channel = G.AL.faithOk(c) ? (c.lvl >= 18 ? 3 : c.lvl >= 6 ? 2 : 1) : 0;
  if (c.cls === 'warlock' && R.ARCANUM[c.lvl]) { c.res.arc = c.res.arc || {}; c.res.arc[R.ARCANUM[c.lvl]] = 1; }
  if (c.cls === 'rogue' && c.lvl === 6) { var more = c.skills.filter(function (s) { return c.expertise.indexOf(s) < 0; }).slice(0, 2); c.expertise = c.expertise.concat(more); } if (c.race === 'tiefling' && c.lvl === 3) c.res.rebuke = 1;
  var skUp = G.SK ? G.SK.onLevel(c) : []; var sp = G.SK ? G.SK.pending(c) : { any: false };
  return { lvl: c.lvl, hp: gain, feats: (cls.feats[c.lvl] || []), skillUps: skUp, pendAsi: sp.asi || 0, pendPts: sp.pts || 0 };
};
G.E.weaponStats = function (c, it) {
  var d = R.ITEMS[it ? it.id : ''] || { name: 'Кулаки', dmg: '1d1', type: 'дробящий', props: [] }, props = d.props || [];
  var ab = props.indexOf('ranged') >= 0 ? 'dex' : (props.indexOf('finesse') >= 0 ? (c.abil.dex > c.abil.str ? 'dex' : 'str') : 'str');
  var bon = d.align && !G.AL.fits(c.al, d.align) ? 0 : (it && it.id ? G.IS.bonus(it) : 0), mod = G.E.abilMod(c, ab), hit = mod + G.E.profB(c) + bon + (G.EP.has(c, 'prowess') ? 2 : 0) + (G.AL.oathKept(c) ? 1 : 0), dmgMod = mod + bon, dice = d.dmg;
  if (props.indexOf('ranged') >= 0 && c.cls === 'ranger' && c.lvl >= 2) hit += 2;
  if (it && it.eq && it.slot !== 'off' && props.indexOf('light') >= 0 && c.inv.some(function (o) { return o !== it && o.eq && o.slot === 'off'; })) dmgMod += 1; // two light blades (simplified)
  if (G.SK && it && it.id && d.kind === 'weapon') { if (props.indexOf('ranged') >= 0 && G.SK.has(c, 'sharpshooter')) { hit += 1; dmgMod += 1; } if (props.indexOf('ranged') < 0 && props.indexOf('two') < 0 && G.SK.has(c, 'duelist')) dmgMod += 2; }
  if (props.indexOf('versatile') >= 0 && !G.E.equipped(c, 'shield')) dice = dice.replace(/d(\d+)/, function (m, s) { return 'd' + (Number(s) + 2); });
  if (c.cls === 'fighter' && props.indexOf('two') < 0 && props.indexOf('ranged') < 0) dmgMod += 2;
  return { name: d.name, dice: dice, mod: dmgMod, hit: hit, type: d.type, ranged: props.indexOf('ranged') >= 0, silver: props.indexOf('silver') >= 0 };
};
G.E.critRange = function (c) { return c.cls === 'fighter' ? (c.lvl >= 15 ? 18 : c.lvl >= 3 ? 19 : 20) : 20; };
G.E.attacksPerTurn = function (c) { if (c.cls === 'fighter') return c.lvl >= 20 ? 4 : c.lvl >= 11 ? 3 : c.lvl >= 5 ? 2 : 1; return c.cls === 'ranger' && c.lvl >= 5 ? 2 : 1; };
G.E.cantripScale = function (c) { return c.lvl >= 17 ? 4 : c.lvl >= 11 ? 3 : c.lvl >= 5 ? 2 : 1; };
G.E.summary = function (c) {
  return { name: c.name, race: R.RACES[c.race].name, cls: R.CLASSES[c.cls].name, lvl: c.lvl, hp: c.hp + '/' + c.hpMax, ac: G.E.ac(c), xp: c.xp, gold: c.gold,
    abil: R.ABIL.map(function (a) { return R.ABIL_SHORT[a] + ' ' + c.abil[a] + '(' + G.sgn(G.E.abilMod(c, a)) + ')'; }).join(', '),
    skills: c.skills.map(function (s) { return R.SKILLS[s][0] + ' ' + G.sgn(G.E.skillMod(c, s)) + (c.expertise.indexOf(s) >= 0 ? ' (мастерство)' : ''); }).join(', '), feats: G.SK ? G.SK.line(c) : '',
    inv: c.inv.map(function (i) { return G.N.itemName(i) + (i.qty > 1 ? ' ×' + i.qty : '') + (i.eq ? ' (экип.)' : ''); }).join('; '),
    spells: c.cantrips.concat(c.spells).map(function (s) { return R.SPELLS[s].name; }).join(', '), slots: c.slots.join('/'), cond: c.cond.map(function (k) { return R.CONDITIONS[k]; }).join(', ') };
};

// a2y_skills: v0.5.5 skill progression (practice, improvements, skill points, ASI/feats, tutors). The engine is the source of truth.
G.SK = {};
G.SK.clock = (Date.now() % 1000000) | 0; // bumped once per player turn / combat, so one skill earns practice at most once per turn
G.SK.manual = false;                      // true in the app: ASI and skill points wait for the player's choice (node tests keep the old auto-ASI)
G.SK.THRESH = { prof: 12, exp: 30 };      // practice points needed: untrained -> proficient, proficient -> expertise
G.SK.EXP_TOTAL_CAP = function (lvl) { return 4 + Math.floor(lvl / 2); };
G.SK.caps = function (lvl) { return { prof: 1 + Math.floor(lvl / 4), exp: Math.floor(lvl / 5) }; }; // improvements earned by practice alone
G.SK.PT_LEVELS = [3, 6, 9, 12, 15, 18];                                                                  // levels that grant one skill point

G.SK.DESC = {
  athletics: 'Сила тела в деле: лазание, прыжки, плавание, борьба, выбить дверь, удержать врага. Проверка Силы.',
  acrobatics: 'Ловкость и равновесие: кувырок, удержаться на скользком карнизе, вывернуться из захвата, пройти по бревну. Проверка Ловкости.',
  sleight: 'Ловкие пальцы: срезать кошель, подбросить улику, вскрыть замок, спрятать вещь на себе. Проверка Ловкости.',
  stealth: 'Не быть замеченным: красться, прятаться в тени, пройти мимо стражи. Кольчуга и тяжёлые доспехи мешают. Проверка Ловкости.',
  arcana: 'Знание о магии, заклинаниях, печатях, чудовищах от магии и других мирах. Проверка Интеллекта.',
  history: 'Знание прошлого: королевства, войны, династии, легенды, старые клятвы. Проверка Интеллекта.',
  investigation: 'Внимательный разбор улик: найти потайной механизм, понять, как умер человек, сопоставить показания. Проверка Интеллекта.',
  nature: 'Знание о зверях, травах, погоде, болотах и лесах; отличить съедобное от ядовитого. Проверка Интеллекта.',
  religion: 'Знание обрядов, богов, святынь, нечисти и культов; узнать символ и службу. Проверка Интеллекта.',
  animal: 'Успокоить лошадь, приручить собаку, не дать зверю испугаться и броситься. Проверка Мудрости.',
  insight: 'Чутьё на ложь и намерения: понять, врёт ли собеседник, что он скрывает и чего боится. Проверка Мудрости.',
  medicine: 'Остановить кровь, определить болезнь, стабилизировать умирающего, распознать яд и мор. Проверка Мудрости.',
  perception: 'Заметить то, что скрыто: шорох, ловушку, засаду, запах дыма, спрятавшегося человека. Проверка Мудрости.',
  survival: 'Идти по следам, найти воду и ночлег, не заблудиться, пережить в дороге и на болоте. Проверка Мудрости.',
  deception: 'Убедительно лгать: подделать личность, блефовать, отвести подозрение, играть роль. Проверка Харизмы.',
  intimidation: 'Заставить бояться: угроза, давление, жёсткий взгляд, демонстрация силы. Проверка Харизмы.',
  performance: 'Сцена и публика: музыка, песня, рассказ, танец, ораторская речь. Проверка Харизмы.',
  persuasion: 'Добрая воля и доводы: договориться, уговорить, торговаться, склонить на свою сторону. Проверка Харизмы.'
};
G.SK.FEATS = {
  tough: { name: 'Крепыш', desc: '+2 хита за каждый уровень (сейчас и дальше). Выживаешь там, где другие падают.', hp: 2 },
  sharpshooter: { name: 'Меткий стрелок', desc: 'Дальнобойное оружие: +1 к попаданию и +1 к урону. Стрела идёт туда, куда смотришь.' },
  duelist: { name: 'Дуэлянт', desc: 'Одноручное оружие ближнего боя: +2 к урону. Победа в бою — это точность, а не размах.' },
  guardian: { name: 'Страж', desc: '+1 к КД, пока на тебе надет доспех. Привычка стоять там, где бьют.' },
  hardy: { name: 'Закалённый', desc: '+1 Телосложение; преимущество на спасброски от яда и болезни. Мор — не твой хозяин.', abil: { con: 1 } },
  willful: { name: 'Стойкая воля', desc: '+1 Мудрость; преимущество на спасброски от страха и очарования. Тебя трудно сломать словом.', abil: { wis: 1 } },
  gifted: { name: 'Одарённый заклинатель', desc: '+1 к СЛ заклинаний и к атаке заклинаниями. Только для заклинателей.', caster: true },
  skilled: { name: 'Мастер на все руки', desc: 'Три очка навыков: новые владения или мастерство в уже изученных.', pts: 3 },
  scholar: { name: 'Эрудит', desc: '+1 Интеллект и одно очко навыка. Книги окупаются.', abil: { int: 1 }, pts: 1 },
  nimble: { name: 'Проворный', desc: '+1 Ловкость; +1 к КД, пока ты без доспеха. Лёгкий шаг бережёт лучше железа.', abil: { dex: 1 } }
};
G.SK.make = function () { return { prac: {}, last: {}, gotProf: 0, gotExp: 0, pend: { asi: 0, pts: 0 }, feats: [], taught: {}, news: [], asked: '' }; };
G.SK.ensure = function (c) {
  if (!c) return null; var s = c.sk;
  if (!s || typeof s !== 'object') s = c.sk = G.SK.make();
  if (!s.prac || typeof s.prac !== 'object') s.prac = {}; if (!s.last || typeof s.last !== 'object') s.last = {};
  if (!s.pend || typeof s.pend !== 'object') s.pend = { asi: 0, pts: 0 }; s.pend.asi = Math.max(0, s.pend.asi | 0); s.pend.pts = Math.max(0, s.pend.pts | 0);
  if (!Array.isArray(s.feats)) s.feats = []; if (!s.taught || typeof s.taught !== 'object') s.taught = {}; if (!Array.isArray(s.news)) s.news = [];
  s.gotProf = Math.max(0, s.gotProf | 0); s.gotExp = Math.max(0, s.gotExp | 0); if (typeof s.asked !== 'string') s.asked = '';
  s.feats = s.feats.filter(function (f) { return G.SK.FEATS[f]; });
  if (!Array.isArray(c.skills)) c.skills = []; if (!Array.isArray(c.expertise)) c.expertise = [];
  Object.keys(s.prac).forEach(function (k) { if (!G.R.SKILLS[k]) delete s.prac[k]; else s.prac[k] = Math.max(0, s.prac[k] | 0); });
  return s;
};
G.SK.has = function (c, id) { return !!(c && c.sk && c.sk.feats && c.sk.feats.indexOf(id) >= 0); };
G.SK.state = function (c, s) { return c.skills.indexOf(s) < 0 ? 'none' : (c.expertise.indexOf(s) >= 0 ? 'exp' : 'prof'); };
G.SK.need = function (c, s) { var st = G.SK.state(c, s); return st === 'none' ? G.SK.THRESH.prof : st === 'prof' ? G.SK.THRESH.exp : 0; };
// practice points for one check: trivial checks teach nothing, a hard success teaches more, a hard failure still teaches a little
G.SK.points = function (res) {
  if (!res || !res.dc || res.dc < 10) return 0;
  if (res.success) return (res.dc >= 15 || res.nat20 ? 2 : 1);
  return (res.dc >= 13 && !res.nat1 ? 1 : 0);
};
G.SK.practice = function (c, skill, res) {
  var s = G.SK.ensure(c); if (!s || !G.R.SKILLS[skill] || c.dead) return 0;
  var p = G.SK.points(res), need = G.SK.need(c, skill); if (!p || !need) return 0;
  if (s.last[skill] === G.SK.clock) return 0; s.last[skill] = G.SK.clock;
  s.prac[skill] = Math.min(need, (s.prac[skill] || 0) + p);
  G.SK.settle(c); return p;
};
G.SK.addProf = function (c, sk) { if (!G.R.SKILLS[sk] || c.skills.indexOf(sk) >= 0) return false; c.skills.push(sk); return true; };
G.SK.addExp = function (c, sk) { if (c.skills.indexOf(sk) < 0 || c.expertise.indexOf(sk) >= 0 || c.expertise.length >= G.SK.EXP_TOTAL_CAP(c.lvl)) return false; c.expertise.push(sk); return true; };
// turn full practice meters into improvements, within the per-level caps; leftovers wait for the next level
G.SK.settle = function (c) {
  var s = G.SK.ensure(c), cap = G.SK.caps(c.lvl), got = [], again = true, guard = 0;
  while (again && guard++ < 40) { again = false;
    var keys = Object.keys(s.prac).filter(function (k) { return s.prac[k] > 0; });
    for (var i = 0; i < keys.length; i++) { var k = keys[i], need = G.SK.need(c, k), st = G.SK.state(c, k);
      if (!need || s.prac[k] < need) continue;
      if (st === 'none' && s.gotProf < cap.prof) { if (G.SK.addProf(c, k)) { s.gotProf++; s.prac[k] = 0; got.push('Новый навык: ' + G.R.SKILLS[k][0] + ' (владение)'); again = true; } }
      else if (st === 'prof' && s.gotExp < cap.exp) { if (G.SK.addExp(c, k)) { s.gotExp++; s.prac[k] = 0; got.push('Мастерство: ' + G.R.SKILLS[k][0] + ' (двойной бонус)'); again = true; } }
    }
  }
  got.forEach(function (m) { s.news.push(m); });
  return got;
};
G.SK.flush = function (c) { var s = G.SK.ensure(c); var n = s.news.slice(); s.news = []; return n; };
G.SK.pending = function (c) { var s = G.SK.ensure(c); return { asi: s.pend.asi, pts: s.pend.pts, any: s.pend.asi + s.pend.pts > 0 }; };
G.SK.ready = function (c) { // meters that are full but wait for a higher level cap
  var s = G.SK.ensure(c); return Object.keys(s.prac).filter(function (k) { var n = G.SK.need(c, k); return n && s.prac[k] >= n; });
};
// called from G.E.levelUp after the level was raised
G.SK.onLevel = function (c) {
  var s = G.SK.ensure(c);
  if (G.SK.has(c, 'tough')) { c.hpMax += G.SK.FEATS.tough.hp; c.hp += G.SK.FEATS.tough.hp; }
  if (G.SK.PT_LEVELS.indexOf(c.lvl) >= 0) s.pend.pts++;
  return G.SK.settle(c);
};
G.SK.spendPoint = function (c, kind, sk) {
  var s = G.SK.ensure(c); if (s.pend.pts < 1 || !G.R.SKILLS[sk]) return false;
  var ok = kind === 'prof' ? G.SK.addProf(c, sk) : kind === 'exp' ? G.SK.addExp(c, sk) : false;
  if (ok) { s.pend.pts--; delete s.prac[sk]; } return ok;
};
G.SK.takeAsi = function (c, picks) { // picks: ['str'] = +2, ['str','dex'] = +1/+1
  var s = G.SK.ensure(c); if (s.pend.asi < 1 || !picks || !picks.length) return false;
  var two = picks.length === 1, list = two ? [picks[0], picks[0]] : picks.slice(0, 2);
  if (!two && list[0] === list[1]) return false;
  if (list.some(function (a) { return G.R.ABIL.indexOf(a) < 0; })) return false;
  var base = {}; list.forEach(function (a) { base[a] = (base[a] || 0) + 1; });
  if (Object.keys(base).some(function (a) { return c.abil[a] + base[a] > 20; })) return false;
  Object.keys(base).forEach(function (a) { c.abil[a] += base[a]; }); s.pend.asi--; return true;
};
G.SK.canFeat = function (c, id) { var f = G.SK.FEATS[id]; if (!f || G.SK.has(c, id)) return false; if (f.caster && !G.R.CLASSES[c.cls].caster) return false; if (f.abil && Object.keys(f.abil).some(function (a) { return c.abil[a] >= 20; })) return false; return true; };
G.SK.takeFeat = function (c, id) {
  var s = G.SK.ensure(c); if (s.pend.asi < 1 || !G.SK.canFeat(c, id)) return false; var f = G.SK.FEATS[id];
  s.feats.push(id); s.pend.asi--; Object.keys(f.abil || {}).forEach(function (a) { c.abil[a] = Math.min(20, c.abil[a] + f.abil[a]); });
  if (f.pts) s.pend.pts += f.pts; if (f.hp) { var add = f.hp * c.lvl; c.hpMax += add; c.hp += add; } return true;
};
// the app asks for choices; the headless tests keep the old automatic result so older suites stay valid
G.SK.autoResolve = function (c) {
  var s = G.SK.ensure(c), p = G.R.CLASSES[c.cls].primary;
  while (s.pend.asi > 0) { if (!G.SK.takeAsi(c, [p])) { if (!G.SK.takeAsi(c, ['con']) && !G.SK.takeAsi(c, ['dex'])) { s.pend.asi--; } } }
  while (s.pend.pts > 0) { var cand = Object.keys(G.R.SKILLS).filter(function (k) { return c.skills.indexOf(k) < 0; }); if (!cand.length || !G.SK.spendPoint(c, 'prof', cand[0])) { s.pend.pts--; } }
};
// tutors: gold and half a day for practice points in a skill the teacher knows (slums, cathedral, village, monastery)
G.SK.TUTORS = {
  slums: { who: 'Крысолов, бывший вор', skills: ['stealth', 'sleight', 'deception', 'intimidation', 'insight', 'acrobatics'] },
  cathedral: { who: 'брат-наставник из соборной школы', skills: ['religion', 'history', 'medicine', 'persuasion', 'performance', 'investigation'] },
  village: { who: 'старая охотница Олховки', skills: ['survival', 'nature', 'animal', 'perception', 'athletics'] },
  monastery: { who: 'монах-хранитель библиотеки', skills: ['arcana', 'religion', 'history', 'medicine', 'investigation'] }
};
G.SK.TUTOR_GAIN = 6;
G.SK.tutorCost = function (c) { return 25 + 10 * c.lvl; };
G.SK.tutorFor = function (st, sk) { var r = G.W.regions[st.region], t = r && G.SK.TUTORS[r.kind]; return t && t.skills.indexOf(sk) >= 0 ? t : null; };
G.SK.tutor = function (st, sk) {
  var c = st.pc, s = G.SK.ensure(c), t = G.SK.tutorFor(st, sk);
  if (st.combat || st.scene) return { ok: false, why: 'сейчас не время для учёбы' };
  if (!t) return { ok: false, why: 'здесь некому учить этому навыку' };
  if (!G.SK.need(c, sk)) return { ok: false, why: 'в этом навыке ты уже достиг предела практики' };
  if (s.taught[sk] === c.lvl) return { ok: false, why: 'наставник уже дал тебе урок на этом уровне' };
  var cost = G.SK.tutorCost(c); if (c.gold < cost) return { ok: false, why: 'не хватает золота (' + cost + ')' };
  c.gold -= cost; s.taught[sk] = c.lvl; st.turn += 2; var need = G.SK.need(c, sk);
  s.prac[sk] = Math.min(need, (s.prac[sk] || 0) + G.SK.TUTOR_GAIN); var got = G.SK.settle(c);
  var msg = 'Урок: ' + G.R.SKILLS[sk][0] + ' — ' + t.who + ' (−' + cost + ' зол., полдня)'; st.log.push({ t: 'sys', s: msg });
  return { ok: true, msg: msg, got: got };
};
G.SK.line = function (c) { var s = G.SK.ensure(c); return s.feats.map(function (f) { return G.SK.FEATS[f].name; }).join(', '); };

// a2z_itemstats: v0.5.6 item stats in the engine: equip slots, attunement (max 3), magic bonuses per item, worn effects, comparison, loot
G.IS = {};
G.IS.ATTUNE_MAX = 3;
G.IS.def = function (it) { return it ? G.R.ITEMS[it.id] || null : null; };
G.IS.bonus = function (it) { var d = G.IS.def(it); return it && it.bonus !== undefined ? it.bonus | 0 : (d && d.bonus) || 0; };
G.IS.rarity = function (it) { var d = G.IS.def(it); return (it && it.rarity) || (d && d.rarity) || (it && it.bonus ? G.R.BONUS_RARITY[it.bonus] : null) || 'common'; };
G.IS.value = function (it) { var d = G.IS.def(it); if (!d) return 0; var v = d.cost || 0; if (it.bonus && it.bonus > (d.bonus || 0)) v += G.R.BONUS_VALUE[it.bonus] || 0; return v; };
G.IS.maxBonus = function (lvl) { return lvl >= 11 ? 3 : lvl >= 5 ? 2 : 1; };
G.IS.slotKind = function (it) { var d = G.IS.def(it); if (!d) return null; if (d.kind === 'weapon') return 'weapon'; if (d.kind === 'armor') return 'armor'; if (d.kind === 'shield') return 'shield'; return d.slot || null; };
G.IS.equipable = function (it) { return !!G.IS.slotKind(it); };
// worn: equipped and (if it needs attunement) attuned
G.IS.active = function (c) { return (c.inv || []).filter(function (it) { var d = G.IS.def(it); return it.eq && d && (!d.attune || it.att); }); };
G.IS.attuned = function (c) { return (c.inv || []).filter(function (it) { return it.att; }).length; };
G.IS.sum = function (c, key) { return G.IS.active(c).reduce(function (a, it) { var d = G.IS.def(it); return a + ((d && d.kind === 'gear' && d[key]) || 0); }, 0); };
G.IS.abilBonus = function (c, a) { return G.IS.active(c).reduce(function (s, it) { var d = G.IS.def(it); return s + ((d && d.abil && d.abil[a]) || 0); }, 0); };
G.IS.resists = function (c) { var r = []; G.IS.active(c).forEach(function (it) { (G.IS.def(it).resist || []).forEach(function (x) { if (r.indexOf(x) < 0) r.push(x); }); }); return r; };
G.IS.saveAdv = function (c, vs) { return !!vs && G.IS.active(c).some(function (it) { return (G.IS.def(it).saveAdv || []).indexOf(vs) >= 0; }); };
G.IS.skillAdv = function (c, sk) { return G.IS.active(c).some(function (it) { return (G.IS.def(it).skillAdv || []).indexOf(sk) >= 0; }); };
G.IS.strShort = function (c) { var a = G.E.equipped(c, 'armor'), d = a && G.IS.def(a); return !!(d && d.strReq && c.abil.str < d.strReq); };
G.IS.inSlot = function (c, slot) { for (var i = 0; i < c.inv.length; i++) if (c.inv[i].eq && c.inv[i].slot === slot) return c.inv[i]; return null; };
G.IS.slotFor = function (c, it) { var k = G.IS.slotKind(it); if (k === 'weapon') return 'main'; if (k === 'ring') return !G.IS.inSlot(c, 'ring1') ? 'ring1' : !G.IS.inSlot(c, 'ring2') ? 'ring2' : 'ring1'; return k; };
G.IS.unequip = function (c, it) { if (!it) return; it.eq = false; it.att = false; delete it.slot; };
// equip into a slot; returns {ok, why}
G.IS.equip = function (c, idx, slot) {
  var it = c.inv[idx], d = G.IS.def(it); if (!it || !d || !G.IS.equipable(it)) return { ok: false, why: 'это нельзя надеть' };
  slot = slot || G.IS.slotFor(c, it);
  if (slot === 'off') { if (d.kind !== 'weapon' || (d.props || []).indexOf('light') < 0) return { ok: false, why: 'во вторую руку — только лёгкое оружие' }; var mw = G.E.equipped(c, 'weapon'); if (mw === it) return { ok: false, why: 'оружие уже в основной руке' }; if (mw && (G.IS.def(mw).props || []).indexOf('two') >= 0) return { ok: false, why: 'основное оружие двуручное' }; }
  if (d.attune && !it.att && G.IS.attuned(c) >= G.IS.ATTUNE_MAX) { var old = G.IS.inSlot(c, slot); if (!(old && old.att)) return { ok: false, why: 'уже настроено 3 предмета — сними один' }; }
  if (d.kind === 'weapon' && slot === 'main') { if (it.slot === 'off') G.IS.unequip(c, it); c.inv.forEach(function (o) { if (o !== it && o.eq && o.slot !== 'off' && G.IS.def(o) && G.IS.def(o).kind === 'weapon') G.IS.unequip(c, o); }); if ((d.props || []).indexOf('two') >= 0) c.inv.forEach(function (o) { var od = G.IS.def(o); if (o.eq && od && (od.kind === 'shield' || o.slot === 'off')) G.IS.unequip(c, o); }); }
  else { var cur = G.IS.inSlot(c, slot); if (cur && cur !== it) G.IS.unequip(c, cur); }
  if (slot === 'shield' || slot === 'off') { c.inv.forEach(function (o) { if (o !== it && o.eq && (o.slot === 'shield' || o.slot === 'off' || (G.IS.def(o) && G.IS.def(o).kind === 'shield'))) G.IS.unequip(c, o); }); var mw2 = G.E.equipped(c, 'weapon'); if (mw2 && mw2 !== it && (G.IS.def(mw2).props || []).indexOf('two') >= 0) G.IS.unequip(c, mw2); }
  if (it.eq && it.slot !== slot) G.IS.unequip(c, it);
  it.eq = true; it.slot = slot; if (d.attune) it.att = true;
  return { ok: true };
};
G.IS.fixSlots = function (c) { // migration + after autoEquip: every equipped item has a slot, at most 3 attuned
  var att = 0;
  (c.inv || []).forEach(function (it) { var d = G.IS.def(it); if (!it.eq) { delete it.slot; it.att = false; return; } if (!d || !G.IS.equipable(it)) { it.eq = false; return; }
    if (!it.slot) it.slot = d.kind === 'weapon' ? 'main' : d.kind === 'armor' ? 'armor' : d.kind === 'shield' ? 'shield' : d.slot === 'ring' ? (G.IS.inSlot(c, 'ring1') ? 'ring2' : 'ring1') : d.slot;
    if (d.attune) { if (att < G.IS.ATTUNE_MAX) { it.att = true; att++; } else { it.eq = false; it.att = false; delete it.slot; } } });
};
// average damage (for comparison)
G.IS.avgDice = function (s) { var m = String(s || '').match(/(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?/); if (!m) return 0; return (+m[1]) * (+m[2] + 1) / 2 + (m[3] ? (m[3] === '-' ? -1 : 1) * (+m[4]) : 0); };
G.IS.compare = function (c, it) {
  var d = G.IS.def(it); if (!d || it.eq) return null;
  var k = G.IS.slotKind(it);
  if (k === 'weapon') { var cur = G.E.equipped(c, 'weapon'), a = G.E.weaponStats(c, it), b = cur ? G.E.weaponStats(c, cur) : G.E.weaponStats(c, null); var da = G.IS.avgDice(a.dice) + a.mod, db = G.IS.avgDice(b.dice) + b.mod, dh = a.hit - b.hit; var dd = Math.round((da - db) * 10) / 10; if (!dd && !dh) return { dir: 0, txt: '= как в руке' }; return { dir: dd + dh * 0.5 > 0 ? 1 : -1, txt: (dd ? (dd > 0 ? '↑ +' : '↓ ') + dd + ' урона' : '') + (dh ? (dd ? ', ' : '') + (dh > 0 ? '↑ +' : '↓ ') + dh + ' к попаданию' : '') }; }
  if (k === 'armor' || k === 'shield' || k === 'cloak' || k === 'ring' || k === 'neck') {
    var cl = G.clone(c), idx = c.inv.indexOf(it), base = G.E.ac(c); if (idx < 0) { var cp = G.clone(it); cp.qty = 1; cp.eq = false; cl.inv.push(cp); idx = cl.inv.length - 1; } var r = G.IS.equip(cl, idx); if (!r.ok) return { dir: 0, txt: r.why };
    var ac = G.E.ac(cl), dAc = ac - base, sv = G.E.saveMod(cl, 'con') - G.E.saveMod(c, 'con');
    if (!dAc && !sv) return { dir: 0, txt: k === 'armor' || k === 'shield' ? '= КД не меняется' : 'новый эффект' };
    return { dir: dAc + sv > 0 ? 1 : -1, txt: (dAc ? (dAc > 0 ? '↑ КД +' : '↓ КД ') + dAc : '') + (sv ? (dAc ? ', ' : '') + (sv > 0 ? '↑ спасброски +' : '↓ спасброски ') + sv : '') };
  }
  return null;
};
// item use with charges (amulets); returns text or ''
G.IS.useCharge = function (c, it) { var d = G.IS.def(it); if (!d || !d.charges || !it.eq || (d.attune && !it.att)) return ''; if (it.ch === undefined) it.ch = d.charges; if (it.ch <= 0) return ''; it.ch--; var h = d.heal ? G.roll(d.heal).total : 0; if (h) G.E.heal(c, h); return d.name + ': ' + (h ? '+' + h + ' хитов' : 'заряд потрачен') + ' (зарядов: ' + it.ch + '/' + d.charges + ')'; };
G.IS.recharge = function (c) { (c.inv || []).forEach(function (it) { var d = G.IS.def(it); if (d && d.charges) it.ch = d.charges; }); };
// make a magic instance of a base weapon/armour/shield (from an [ITEM ... bonus=N] tag); bonus clamped by level
G.IS.BASE_RE = [[/кинжал|нож/i, 'dagger'], [/рапир/i, 'rapier'], [/коротк\S* меч/i, 'shortsword'], [/меч|клинок/i, 'longsword'], [/секир/i, 'greataxe'], [/топор/i, 'battleaxe'], [/булав|палиц/i, 'mace'], [/молот/i, 'warhammer'], [/копь/i, 'spear'], [/посох/i, 'quarterstaff'], [/арбалет/i, 'light_crossbow'], [/лук/i, 'longbow'], [/кольчуг/i, 'chain_shirt'], [/кирас/i, 'breastplate'], [/кожан|кожан\S* доспех/i, 'leather'], [/доспех|латы|броня/i, 'chain_shirt'], [/щит/i, 'shield']];
G.IS.baseFor = function (name) { for (var i = 0; i < G.IS.BASE_RE.length; i++) if (G.IS.BASE_RE[i][0].test(name || '')) return G.IS.BASE_RE[i][1]; return null; };
// loot after a won fight: chance by total CR, pool by the strongest CR, capped by level and the existing uncommon/rare quotas
G.IS.loot = function (st, enemies) {
  var c = st.pc, crs = (enemies || []).map(function (e) { return (G.R.MONSTERS[e.key] || {}).cr || 0; }); if (!crs.length) return null;
  var tot = crs.reduce(function (a, b) { return a + b; }, 0), top = Math.max.apply(null, crs);
  if (G.rng() > Math.min(0.6, 0.1 + 0.08 * tot)) return null;
  var tier = G.R.LOOT[0][1]; G.R.LOOT.forEach(function (t) { if (top >= t[0]) tier = t[1]; });
  var mb = G.IS.maxBonus(c.lvl), pool = tier.filter(function (id) { var d = G.R.ITEMS[id]; if (!d) return false; if ((d.bonus || 0) > mb) return false; var rn = G.R.RARITY[d.rarity || 'common'].n; if (rn >= 5 && c.lvl < 15) return false; if (rn >= 3 && c.lvl < 9) return false; if (rn === 2 && (c.lvl < 5 || (st.rareGiven || 0) >= Math.floor(c.lvl / 4))) return false; return true; });
  if (!pool.length) pool = ['healing_potion'];
  var id = pool[Math.floor(G.rng() * pool.length)], d = G.R.ITEMS[id]; G.E.addItem(c, id, 1, true);
  if (d.rarity === 'uncommon') st.uncommonGiven = (st.uncommonGiven || 0) + 1; if (d.rarity === 'rare' || (G.R.RARITY[d.rarity || 'common'].n >= 2)) st.rareGiven = (st.rareGiven || 0) + 1;
  return id;
};
G.IS.migrate = function (c) {
  (c.inv || []).forEach(function (it) { if (it.id === 'cloak_prot' && !it.eq && !(c.inv || []).some(function (o) { return o.eq && o.slot === 'cloak'; })) { it.eq = true; it.slot = 'cloak'; } });
  G.IS.fixSlots(c);
};

// ---- item cards with stats (wraps the v0.5.5 card) ----
G.N.itemInfoBase = G.N.itemInfo;
G.N.ADV_RU = { charm: 'очарования', fear: 'страха', disease: 'болезни', poison: 'яда' };
G.N.itemInfo = function (it) {
  var inf = G.N.itemInfoBase(it), d = G.IS.def(it); inf.rarity = G.IS.rarity(it); inf.rarityRu = (G.R.RARITY[inf.rarity] || G.R.RARITY.common).ru; inf.rarityCol = (G.R.RARITY[inf.rarity] || G.R.RARITY.common).col;
  if (!d) return inf;
  if (it.desc && it.mname) inf.what = it.desc + ' Основа: ' + d.name.toLowerCase() + '.';
  var b = G.IS.bonus(it), L = inf.lines.filter(function (l) { return !/^Редкость/.test(l) && !/^Урон:/.test(l); });
  if (d.kind === 'weapon') L.unshift('Урон: ' + d.dmg + (b ? '+' + b : '') + ', ' + d.type + (b ? ' · магический +' + b + ' к попаданию и урону' : ''));
  if ((d.kind === 'armor' || d.kind === 'shield') && b) L.push('Магическая защита: +' + b + ' к КД');
  if (d.strReq) L.push('Требует Силу ' + d.strReq + ' (иначе помеха на Атлетику и Акробатику)');
  if (d.abil) L.push(Object.keys(d.abil).map(function (a) { return '+' + d.abil[a] + ' ' + G.R.ABIL_RU[a]; }).join(', '));
  if (d.resist) L.push('Сопротивление: ' + d.resist.join(', '));
  if (d.saveAdv) L.push('Преимущество на спасброски от ' + d.saveAdv.map(function (x) { return G.N.ADV_RU[x] || x; }).join(' и '));
  if (d.skillAdv) L.push('Преимущество на проверки: ' + d.skillAdv.map(function (x) { return G.R.SKILLS[x][0]; }).join(', '));
  if (d.charges) L.push('Заряды: ' + (it.ch === undefined ? d.charges : it.ch) + '/' + d.charges + (d.heal ? ' · каждый лечит ' + d.heal : '') + ' · восстанавливаются после долгого отдыха');
  var sk = G.IS.slotKind(it); if (sk) L.push('Слот: ' + ({ weapon: 'рука (лёгкое — можно во вторую)', armor: 'доспех', shield: 'щит', ring: 'кольцо (2 места)', neck: 'шея', cloak: 'плащ' })[sk] + (d.attune ? ' · нужна настройка (не больше 3)' : ''));
  if (it.stolen) L.push('Краденое: купит только скупщик');
  inf.lines = L; inf.price = G.IS.value(it); inf.name = G.N.itemName(it); if (it.desc && !inf.what) inf.what = it.desc;
  return inf;
};
G.N.itemInfoHtmlBase = G.N.itemInfoHtml;
G.N.itemInfoHtml = function (inf, esc) { return '<p style="margin:0 0 4px"><span class="chip" style="color:' + (inf.rarityCol || '#cfc6b0') + ';border-color:' + (inf.rarityCol || '#5a4330') + '">' + esc(inf.rarityRu || 'обычный') + '</span></p>' + G.N.itemInfoHtmlBase(inf, esc); };
// one-line stats for inventory and the trade screen
G.N.statLine = function (it) {
  var d = G.IS.def(it); if (!d) return it.desc ? String(it.desc).slice(0, 60) : 'сюжетная вещь'; var b = G.IS.bonus(it), out = [];
  if (d.kind === 'weapon') out.push(d.dmg + (b ? '+' + b : '') + ' ' + d.type + ((d.props || []).indexOf('two') >= 0 ? ', двуручное' : (d.props || []).indexOf('light') >= 0 ? ', лёгкое' : '') + ((d.props || []).indexOf('ranged') >= 0 ? ', дальнее' : ''));
  else if (d.kind === 'armor') out.push('КД ' + (d.ac + b) + (d.dexMax >= 99 ? '+ЛОВ' : d.dexMax > 0 ? '+ЛОВ (макс ' + d.dexMax + ')' : '') + (d.stealthDis ? ', помеха Скрытности' : '') + (d.strReq ? ', СИЛ ' + d.strReq : ''));
  else if (d.kind === 'shield') out.push('+' + (d.ac + b) + ' КД');
  else if (d.kind === 'potion') out.push(d.heal ? 'лечит ' + d.heal : 'снимает: ' + (G.R.CONDITIONS[d.cures] || d.cures));
  else if (d.kind === 'throw') out.push(d.dmg + ' ' + d.type + ', бросок');
  else { if (d.acBonus) out.push('+' + d.acBonus + ' КД'); if (d.saveBonus) out.push('+' + d.saveBonus + ' спасброски'); if (d.abil) out.push(Object.keys(d.abil).map(function (a) { return '+' + d.abil[a] + ' ' + G.R.ABIL_SHORT[a]; }).join(' ')); if (d.resist) out.push('сопр.: ' + d.resist.join(', ')); if (d.saveAdv || d.skillAdv) out.push('преимущество'); if (d.charges) out.push('заряды ' + (it.ch === undefined ? d.charges : it.ch) + '/' + d.charges); if (!out.length) out.push(G.R.KIND_RU[d.kind] || 'вещь'); }
  var w = (G.R.ITEM_INFO[it.id] || [])[0]; out.push((w !== undefined ? w : 1) + ' фнт'); out.push((G.R.RARITY[G.IS.rarity(it)] || G.R.RARITY.common).ru);
  return out.join(' · ');
};

// a2zz_qitems: v0.5.8 quest items. A custom item given for a quest is linked to that quest (it.quest = quest id, it.consume = true);
// when the quest is completed the engine takes it away itself ("Отдано: …"); [GIVE "…" to="…"] / [ITEM -"…"] hand-overs find the item by words, not by a name prefix.
G.QI = {};
G.QI.lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
// nouns that usually mean "something to carry to somebody / hand over" (Cyrillic-safe: no \b)
G.QI.WORDS = /(письм|послани|записк|донесен|посылк|пакет|свертк|сверток|свитк|ключ|печат|амулет|реликви|медальон|кулон|пропуск|грамот|жетон|образец|улик|доказательств|реестр|дневник|тетрад|груз|ящик|бочонок|тюк|трофе|перстен|кольцо|склянк с|флакон|шкатулк|карта )/;
G.QI.STOP = ['доста', 'найти', 'прине', 'отнес', 'отдат', 'перед', 'спаст', 'убить', 'идти', 'выяс', 'получ', 'верну', 'узнат', 'помоч', 'нужно', 'надо', 'через', 'чтобы', 'когда', 'после'];
G.QI.stems = function (s) { var out = []; G.QI.lc(s).replace(/[^а-яa-z0-9]+/g, ' ').split(' ').forEach(function (w) { if (w.length < 5) return; var st = w.slice(0, 5); if (G.QI.STOP.indexOf(st) < 0 && out.indexOf(st) < 0) out.push(st); }); return out; };
G.QI.overlap = function (a, b) { var n = 0; a.forEach(function (x) { if (b.indexOf(x) >= 0) n++; }); return n; };
G.QI.isCustom = function (it) { return it && !G.R.ITEMS[it.id] && !it.eq && it.kind !== 'weapon' && it.kind !== 'armor' && it.kind !== 'shield'; };
G.QI.key = function (st, id) { if (!id || !st.quests) return ''; id = String(id); if (st.quests[id]) return id; var ks = Object.keys(st.quests).filter(function (k) { return k.indexOf(id) === 0 || id.indexOf(k) === 0; }); return ks[0] || ''; };
G.QI.active = function (st, skip) { return Object.keys(st.quests || {}).filter(function (k) { return st.quests[k].state === 'active' && (!skip || skip.indexOf(k) < 0); }); };
// which active quest does this new item belong to? ('' = a reward or a plain item). skip = quests completed in the same reply (their items are rewards)
G.QI.pick = function (st, it, explicit, skip) {
  var act = G.QI.active(st, skip); if (explicit) { var k = G.QI.key(st, explicit); return k && act.indexOf(k) >= 0 ? k : ''; }
  if (!act.length || !G.QI.isCustom(it)) return '';
  var is = G.QI.stems(it.name + ' ' + (it.desc || '')), best = '', bs = 0;
  act.forEach(function (k) { var s = G.QI.overlap(is, G.QI.stems(st.quests[k].title + ' ' + k)); if (s > bs) { bs = s; best = k; } });
  if (bs >= 1) return best;
  return G.QI.WORDS.test(G.QI.lc(it.name + ' ')) ? act[act.length - 1] : '';
};
G.QI.tag = function (st, it, explicit, keep, skip) { var q = G.QI.pick(st, it, explicit, skip); if (q) { it.quest = q; if (keep) it.keep = true; else delete it.keep; } return q; };
// the best matching item in the inventory for a name the master wrote
G.QI.find = function (c, name, noGear) {
  var t = G.QI.lc(name).replace(/[^а-яa-z0-9]+/g, ' ').trim(), ts = G.QI.stems(name), best = null, bs = 0; if (!t) return null;
  c.inv.forEach(function (x) { if (x.eq || (noGear && ['weapon', 'armor', 'shield'].indexOf(x.kind) >= 0)) return; var n = G.QI.lc(x.name).replace(/[^а-яa-z0-9]+/g, ' ').trim(), s = 0, xs = G.QI.stems(x.name + ' ' + (x.desc || ''));
    if (n === t) s = 5; else if (n.indexOf(t) >= 0 || (n.length >= 4 && t.indexOf(n) >= 0)) s = 3; else s = G.QI.overlap(ts, xs) ? 1 + G.QI.overlap(ts, xs) * 0.5 : 0;
    if (s && x.quest) s += 0.4; if (x.eq) s -= 0.6; if (s > bs) { bs = s; best = x; } });
  return bs >= 1 ? best : null;
};
G.QI.title = function (st, q) { var x = st.quests && st.quests[q]; return x ? (G.N.isId(x.title) ? G.N.humanize(x.title) : x.title) : ''; };
// quest finished: take the quest items (consume), keep the ones marked keep=1; returns the names taken
G.QI.finish = function (st, qid) {
  var c = st.pc, taken = [];
  c.inv.slice().forEach(function (it) { if (it.quest !== qid) return; if (it.keep || it.consume === false) { delete it.quest; delete it.keep; return; } taken.push(G.N.itemName(it)); delete it.quest; c.inv.splice(c.inv.indexOf(it), 1); });
  if (taken.length) st.journal.push({ t: 'quest', s: 'Отдано: ' + taken.join(', ') });
  return taken;
};
// quest failed: the items stay with the hero as ordinary things
G.QI.release = function (st, qid) { st.pc.inv.forEach(function (it) { if (it.quest === qid) { delete it.quest; delete it.keep; } }); };
// hand an item over (by [GIVE] or [ITEM -]); a quest item goes entirely, a plain one by one
G.QI.give = function (st, name, to) {
  var c = st.pc, it = G.QI.find(c, name, true); if (!it) return null; var nm = G.N.itemName(it);
  if (it.quest || (!G.R.ITEMS[it.id])) c.inv.splice(c.inv.indexOf(it), 1); else G.E.removeItem(c, it.id, 1);
  return { name: nm, quest: !!it.quest, to: String(to || '').slice(0, 40) };
};
// saves from before v0.5.8: items of finished quests are removed, items matching an active quest get linked
G.QI.migrate = function (st) {
  if (!st || !st.pc || !st.quests) return [];
  var c = st.pc, gone = [], keys = Object.keys(st.quests);
  c.inv.slice().forEach(function (it) {
    if (!G.QI.isCustom(it)) return;
    if (it.quest) { var qq = st.quests[it.quest]; if (!qq) { delete it.quest; return; } if (qq.state === 'done' && !it.keep && it.consume !== false) { gone.push(it.name); c.inv.splice(c.inv.indexOf(it), 1); } else if (qq.state !== 'active') { delete it.quest; } return; }
    var is = G.QI.stems(it.name + ' ' + (it.desc || '')), word = G.QI.WORDS.test(G.QI.lc(it.name + ' ') + G.QI.lc(it.desc || ''));
    var best = '', bs = 0; keys.forEach(function (k) { var s = G.QI.overlap(is, G.QI.stems(st.quests[k].title + ' ' + k)); if (s > bs || (s === bs && s > 0 && st.quests[k].state === 'active')) { bs = s; best = k; } });
    if (!best) return; var q = st.quests[best];
    if (q.state === 'done' && (bs >= 2 || (bs >= 1 && word))) { gone.push(it.name); c.inv.splice(c.inv.indexOf(it), 1); }
    else if (q.state === 'active' && (bs >= 2 || (bs >= 1 && word))) it.quest = best;
  });
  if (gone.length) { st.journal.push({ t: 'quest', s: 'Убрано из сумки (задание выполнено): ' + gone.join(', ') }); if (st.log) st.log.push({ t: 'sys', s: '🧹 Убрано из сумки (задание уже выполнено): ' + gone.join(', ') }); }
  return gone;
};

// a2zzz_cl: v0.6.0 engine for 12 classes, subclasses, multiclassing, races/subraces, resources and rests.
// Overrides the single-class parts of a2_engine. c.cls stays the FIRST class (saves, starting proficiencies);
// c.classes = {cls: level}, c.sub = {cls: subclass}, c.ch = class choices, c.lvl = total level.
(function () {
var R = G.R, CL = G.CL, E = G.E;
var mod = function (c, a) { return E.abilMod(c, a); };
CL.lv = function (c, cls) { if (!c) return 0; if (c.classes) return c.classes[cls] || 0; return c.cls === cls ? c.lvl : 0; };
CL.list = function (c) { var o = c.classes || {}; var ks = Object.keys(o).filter(function (k) { return o[k] > 0; }); if (!ks.length) ks = [c.cls]; ks.sort(function (a, b) { return a === c.cls ? -1 : b === c.cls ? 1 : (o[b] || 0) - (o[a] || 0); }); return ks; };
CL.multi = function (c) { return CL.list(c).length > 1; };
CL.subOfCls = function (c, cls) { return (c.sub || {})[cls] || null; };
CL.subDef = function (c, cls) { var s = CL.subOfCls(c, cls); return s && CL.SUBS[cls] && CL.SUBS[cls][s] || null; };
// ---- feature keys (class + subclass features up to the class level) ----
CL.keys = function (c) {
  var sig = JSON.stringify([c.classes, c.sub, c.cls, c.lvl]); if (c.__ksig === sig && c.__keys) return c.__keys;
  var m = {}; CL.list(c).forEach(function (cls) { var L = CL.lv(c, cls), T = CL.FEAT[cls] || {}; for (var l = 1; l <= L; l++) (T[l] || []).forEach(function (f) { if (f[2]) m[f[2]] = (m[f[2]] || 0) + 1; });
    var sd = CL.subDef(c, cls); if (sd) Object.keys(sd.f).forEach(function (l) { if (L >= +l) sd.f[l].forEach(function (f) { if (f[2]) m[f[2]] = (m[f[2]] || 0) + 1; }); }); });
  Object.defineProperty(c, '__keys', { value: m, writable: true, configurable: true, enumerable: false }); Object.defineProperty(c, '__ksig', { value: sig, writable: true, configurable: true, enumerable: false }); return m;
};
CL.has = function (c, k) { return !!CL.keys(c)[k]; };
CL.hasInv = function (c, k) { return !!(c.ch && c.ch.invoc && c.ch.invoc.indexOf(k) >= 0); };
CL.style = function (c, s) { var st = (c.ch && c.ch.style) || {}; return Object.keys(st).some(function (k) { return st[k] === s && CL.lv(c, k) >= (k === 'fighter' ? 1 : 2); }) || (c.ch && c.ch.style2 === s && CL.has(c, 'style2')); };
CL.hunterOpt = function (c, l) { return CL.subOfCls(c, 'ranger') === 'hunter' && CL.lv(c, 'ranger') >= l ? ((c.ch && c.ch.hunter && c.ch.hunter[l]) || null) : null; };
CL.martialDie = function (c) { var l = CL.lv(c, 'monk'); return l >= 17 ? 10 : l >= 11 ? 8 : l >= 5 ? 6 : 4; };
CL.rageDmg = function (c) { var l = CL.lv(c, 'barbarian'); return l >= 16 ? 4 : l >= 9 ? 3 : 2; };
CL.inspDie = function (c) { var l = CL.lv(c, 'bard'); return l >= 15 ? 12 : l >= 10 ? 10 : l >= 5 ? 8 : 6; };
CL.raging = function (c) { return !!(c.effects && c.effects.rage); };
// ---- proficiencies ----
CL.profs = function (c) {
  var a = {}, w = {}, add = function (p) { (p.armor || []).forEach(function (x) { a[x] = 1; }); (p.weapons || []).forEach(function (x) { w[x] = 1; }); };
  CL.list(c).forEach(function (cls, i) { add(i === 0 ? (CL.PROF[cls] || {}) : (CL.MC_PROF[cls] || {})); });
  var rd = CL.raceData(c); (rd.weapons || []).forEach(function (x) { w[x] = 1; });
  if (CL.has(c, 'heavy')) a.heavy = 1; if (CL.has(c, 'martial_w')) w.martial = 1; if (c.ch && c.ch.boon === 'blade' && CL.lv(c, 'warlock') >= 3) w.pact = 1;
  if (G.SK && G.SK.has && (G.SK.has(c, 'armored') || G.SK.has(c, 'heavy_armor'))) a.heavy = 1;
  return { armor: a, weapons: w };
};
CL.wbase = function (id) { return CL.WBASE[id] || id; };
CL.weaponProf = function (c, it) {
  if (!it || !it.id || it.id === '_unarmed') return true; var d = R.ITEMS[it.id]; if (!d || d.kind !== 'weapon') return true;
  var p = CL.profs(c).weapons, b = CL.wbase(it.id); if (!R.ITEMS[b] && G.IS && G.IS.baseFor) b = G.IS.baseFor(d.name) || b;
  if (p.martial) return true; if (p[b]) return true; if (p.simple && CL.SIMPLE.indexOf(b) >= 0) return true;
  if (p.pact && (d.props || []).indexOf('ranged') < 0) return true; return !R.ITEMS[b];
};
CL.armorOk = function (c) { var p = CL.profs(c).armor, ok = true; ['armor', 'shield'].forEach(function (k) { var it = E.equipped(c, k), cat = it && CL.ARMOR_CAT(R.ITEMS[it.id]); if (cat && !p[cat]) ok = false; }); return ok; };
// ---- multiclass ----
CL.meets = function (c, cls) { var p = CL.PREREQ[cls] || {}; if (p.any) return Object.keys(p.any).some(function (a) { return c.abil[a] >= p.any[a]; }); return Object.keys(p).every(function (a) { return c.abil[a] >= p[a]; }); };
CL.canMulti = function (c, cls) { if (!R.CLASSES[cls]) return false; if (CL.lv(c, cls) > 0) return true; return CL.meets(c, cls) && CL.list(c).every(function (k) { return CL.meets(c, k); }); };
CL.prereqText = function (cls) { var p = CL.PREREQ[cls]; if (p.any) return Object.keys(p.any).map(function (a) { return R.ABIL_SHORT[a] + ' ' + p.any[a]; }).join(' или '); return Object.keys(p).map(function (a) { return R.ABIL_SHORT[a] + ' ' + p[a]; }).join(' и '); };
CL.label = function (c) { var ls = CL.list(c); if (ls.length < 2) return R.CLASSES[c.cls].name; return ls.map(function (k) { return R.CLASSES[k].name + ' ' + CL.lv(c, k); }).join(' / '); };
CL.subLabel = function (c) { return CL.list(c).map(function (k) { var sd = CL.subDef(c, k); return sd ? sd.name + (sd.orig ? ' (ориг.)' : '') : ''; }).filter(Boolean).join(', '); };
// ---- spell slots ----
CL.casterLvlOf = function (c, cls) { var t = CL.CASTER[cls], l = CL.lv(c, cls); if (!t || !l) return 0; return t === 'full' ? l : t === 'half' ? (l >= 2 ? l : 0) : 0; };
CL.slotTable = function (c) {
  var sc = CL.list(c).filter(function (k) { return CL.CASTER[k] === 'full' || CL.CASTER[k] === 'half' && CL.lv(c, k) >= 2; });
  if (!sc.length) return []; if (sc.length === 1) { var k = sc[0]; return R.SLOTS[CL.CASTER[k]][CL.lv(c, k)].slice(); }
  var cl = 0; sc.forEach(function (k) { cl += CL.CASTER[k] === 'full' ? CL.lv(c, k) : Math.floor(CL.lv(c, k) / 2); }); cl = Math.max(1, Math.min(20, cl)); return R.SLOTS.full[cl].slice();
};
CL.pactSep = function (c) { return CL.lv(c, 'warlock') > 0 && CL.slotTable(c).length > 0; };
CL.usePact = function (c, id) { if (!c.pact || !c.pact.cur) return false; var sp = R.SPELLS[id]; if (!sp || !sp.lvl || sp.lvl > c.pact.lvl) return false; return CL.spellCls(c, id) === 'warlock' || G.C.slotFor(c, sp.lvl) < 0; };
// ---- known / prepared spells ----
CL.maxLvlFor = function (c, cls) { var t = CL.CASTER[cls], l = CL.lv(c, cls); if (!t || !l) return 0; if (t === 'pact') return R.PACT[l][1]; return (R.SLOTS[t][l] || []).length; };
CL.cantripN = function (c, cls) { var n = CL.CANTRIPS_N[cls]; if (!n) return 0; var l = CL.lv(c, cls); return l >= 10 ? n[2] : l >= 4 ? n[1] : n[0]; };
CL.spellCount = function (c, cls) { var l = CL.lv(c, cls); if (!l) return 0;
  if (CL.PREPARED[cls]) { var base = CL.PREPARED[cls] === 1 ? l : Math.floor(l / 2); return CL.CASTER[cls] === 'half' && l < 2 ? 0 : Math.max(1, mod(c, CL.CAST_ABIL[cls]) + base); }
  if (CL.KNOWN[cls]) return CL.KNOWN[cls][l - 1]; if (cls === 'ranger') return R.KNOWN.half[l]; if (cls === 'warlock') return R.KNOWN.pact[l]; return 0; };
CL.alwaysSpells = function (c, cls) { var out = [], sd = CL.subDef(c, cls), l = CL.lv(c, cls);
  if (sd && sd.spells) Object.keys(sd.spells).forEach(function (k) { if (l >= +k) sd.spells[k].forEach(function (s) { if (R.SPELLS[s] && CL.maxLvlFor(c, cls) >= R.SPELLS[s].lvl || cls === 'warlock' && R.SPELLS[s]) out.push(s); }); });
  if (cls === 'warlock' && sd && sd.spells) out = []; // patron spells EXPAND the warlock list (not auto-known)
  if (cls === 'druid' && CL.subOfCls(c, 'druid') === 'land' && l >= 3) (CL.LAND[(c.ch && c.ch.land) || 'forest'] || []).forEach(function (s) { if (R.SPELLS[s] && R.SPELLS[s].lvl <= CL.maxLvlFor(c, 'druid')) out.push(s); });
  if (cls === 'sorcerer' && CL.has(c, 'pale_blood')) out.push('ray_of_sickness');
  if (cls === 'bard') ((c.ch && c.ch.secrets) || []).forEach(function (s) { out.push(s); });
  return out.filter(function (s, i) { return out.indexOf(s) === i && R.SPELLS[s]; }); };
CL.listFor = function (c, cls) { var L = (R.CLASSES[cls].spells || []).slice(); var sd = CL.subDef(c, cls); if (cls === 'warlock' && sd && sd.spells) Object.keys(sd.spells).forEach(function (k) { sd.spells[k].forEach(function (s) { if (R.SPELLS[s] && L.indexOf(s) < 0) L.push(s); }); }); return L.filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl > 0; }); };
CL.bookInit = function (c) { var wl = CL.lv(c, 'wizard'); if (!wl) return; c.book = c.book || []; var max = CL.maxLvlFor(c, 'wizard'), want = 6 + 2 * (wl - 1), L = CL.listFor(c, 'wizard');
  var pref = L.filter(function (s) { return R.SPELLS[s].lvl <= max && c.book.indexOf(s) < 0; }).sort(function (a, b) { var A = R.SPELLS[a], B = R.SPELLS[b]; var ca = A.t === 'util' ? 1 : 0, cb = B.t === 'util' ? 1 : 0; return (B.lvl - A.lvl) || (ca - cb); });
  (R.CLASSES.wizard.spells || []).forEach(function (s, i) { }); if (!c.book.length) { var first = L.filter(function (s) { return R.SPELLS[s].lvl === 1; }); var old = ['magic_missile', 'shield', 'mage_armor', 'burning_hands', 'sleep', 'thunderwave']; old.concat(first).forEach(function (s) { if (c.book.length < 6 && R.SPELLS[s] && c.book.indexOf(s) < 0 && L.indexOf(s) >= 0) c.book.push(s); }); }
  pref = L.filter(function (s) { return R.SPELLS[s].lvl <= max && c.book.indexOf(s) < 0; }).sort(function (a, b) { var A = R.SPELLS[a], B = R.SPELLS[b]; return (B.lvl - A.lvl) || ((A.t === 'util' ? 1 : 0) - (B.t === 'util' ? 1 : 0)); });
  while (c.book.length < want && pref.length) c.book.push(pref.shift()); };
CL.pickSpells = function (c, cls, init) {
  var n = CL.spellCount(c, cls), max = CL.maxLvlFor(c, cls); c.spk = c.spk || {}; var always = CL.alwaysSpells(c, cls);
  var pool = cls === 'wizard' ? (c.book || []) : CL.listFor(c, cls);
  var cur = (c.spk[cls] || []).filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl > 0 && R.SPELLS[s].lvl <= max && pool.indexOf(s) >= 0 && always.indexOf(s) < 0; });
  var free = n - (cls === 'bard' ? ((c.ch && c.ch.secretsC) || []).length : 0);
  if (cur.length > free) cur = cur.slice(0, Math.max(0, free));
  var cand = pool.filter(function (s) { return cur.indexOf(s) < 0 && always.indexOf(s) < 0 && R.SPELLS[s].lvl <= max; });
  var oldOrder = (R.CLASSES[cls].spellsOld || []);
  if (!init) cand.sort(function (a, b) { return R.SPELLS[b].lvl - R.SPELLS[a].lvl; });
  else cand.sort(function (a, b) { var ia = oldOrder.indexOf(a), ib = oldOrder.indexOf(b); ia = ia < 0 ? 999 : ia; ib = ib < 0 ? 999 : ib; return ia - ib; });
  var useful = function (s) { return R.SPELLS[s].t !== 'util' || R.SPELLS[s].fx === 'flee'; };
  var haveTop = cur.some(function (s) { return R.SPELLS[s].lvl === max; });
  cand.filter(useful).forEach(function (s) { if (cur.length < free && (haveTop || R.SPELLS[s].lvl === max || init)) { cur.push(s); if (R.SPELLS[s].lvl === max) haveTop = true; } });
  cand.forEach(function (s) { if (cur.length < free && cur.indexOf(s) < 0) cur.push(s); });
  c.spk[cls] = cur; return cur.concat(always);
};
CL.cantripsFor = function (c, cls) { var n = CL.cantripN(c, cls); if (!n) return []; c.cantk = c.cantk || {}; var list = R.CLASSES[cls].cantripList || [], pref = CL.CANTRIPS_PREF[cls] || [];
  var old = R.CLASSES[cls].cantripsOld || [];
  var cur = (c.cantk[cls] || []).filter(function (s) { return list.indexOf(s) >= 0; });
  old.concat(pref).concat(list).forEach(function (s) { if (cur.length < n && cur.indexOf(s) < 0 && R.SPELLS[s] && list.indexOf(s) >= 0) cur.push(s); });
  if (CL.has(c, 'bonus_cantrip') && cls === 'druid') list.forEach(function (s) { if (cur.length < n + 1 && cur.indexOf(s) < 0) cur.push(s); });
  c.cantk[cls] = cur.slice(0, n + (CL.has(c, 'bonus_cantrip') && cls === 'druid' ? 1 : 0)); return c.cantk[cls]; };
CL.extraCantrips = function (c) { var o = []; var rd = CL.raceData(c); if (c.race === 'tiefling') o.push('thaumaturgy'); if (rd.cantrip === 'wizard') { var have = []; Object.keys(c.cantk || {}).forEach(function (k) { have = have.concat(c.cantk[k] || []); }); var pr = [(c.raceCh && c.raceCh.cantrip), 'fire_bolt', 'ray_of_frost', 'light', 'mage_hand', 'shocking_grasp'].concat(R.CLASSES.wizard.cantripList || []).filter(function (x) { return x && R.SPELLS[x] && R.SPELLS[x].lvl === 0; }); var pk = (c.raceCh && c.raceCh.cantrip && R.SPELLS[c.raceCh.cantrip]) ? c.raceCh.cantrip : pr.filter(function (x) { return have.indexOf(x) < 0; })[0]; if (pk) o.push(pk); }
  if (CL.has(c, 'rot_cantrip')) o.push('poison_spray'); if (CL.has(c, 'lullaby')) o.push('spare_the_dying'); if (CL.has(c, 'ember_veins')) o.push('fire_bolt');
  if (c.ch && c.ch.boon === 'tome' && CL.lv(c, 'warlock') >= 3) (c.ch.tome || ['guidance', 'sacred_flame', 'produce_flame']).forEach(function (s) { o.push(s); });
  return o.filter(function (s) { return R.SPELLS[s]; }); };
CL.spellCls = function (c, id) { var ls = CL.list(c); for (var i = 0; i < ls.length; i++) { var k = ls[i]; if ((c.spk && c.spk[k] || []).indexOf(id) >= 0 || (c.cantk && c.cantk[k] || []).indexOf(id) >= 0 || CL.alwaysSpells(c, k).indexOf(id) >= 0) return k; }
  if (c.race === 'tiefling' && (id === 'thaumaturgy' || id === 'hellish_rebuke' || id === 'darkness')) return 'race_cha';
  if (CL.raceData(c).cantrip === 'wizard' && id === ((c.raceCh && c.raceCh.cantrip) || 'fire_bolt') && !CL.lv(c, 'wizard') && !CL.lv(c, 'sorcerer')) return 'race_int';
  if (c.ch && c.ch.boon === 'tome' && (c.ch.tome || []).indexOf(id) >= 0) return 'warlock';
  return CL.mainCaster(c); };
CL.mainCaster = function (c) { if (CL.CASTER[c.cls] && (CL.CASTER[c.cls] !== 'half' || CL.lv(c, c.cls) >= 2 || !CL.list(c).some(function (k) { return k !== c.cls && CL.CASTER[k]; }))) return c.cls; var ls = CL.list(c).filter(function (k) { return CL.CASTER[k]; }); ls.sort(function (a, b) { return CL.lv(c, b) - CL.lv(c, a); }); return ls[0] || c.cls; };
CL.abilFor = function (cls) { if (cls === 'race_cha') return 'cha'; if (cls === 'race_int') return 'int'; return CL.CAST_ABIL[cls] || (R.CLASSES[cls] && R.CLASSES[cls].castAbil) || null; };
CL.castAbilFor = function (c, id) { return CL.abilFor(CL.spellCls(c, id)) || 'cha'; };
CL.isCaster = function (c) { return CL.list(c).some(function (k) { return CL.CASTER[k] && (CL.CASTER[k] !== 'half' || CL.lv(c, k) >= 2); }) || CL.extraCantrips(c).length > 0; };
E.refreshSpells = function (c, init) {
  CL.ensure(c); var spells = [], cants = [];
  if (CL.lv(c, 'wizard')) CL.bookInit(c);
  CL.list(c).forEach(function (k) { if (!CL.CASTER[k]) return; CL.pickSpells(c, k, init).forEach(function (s) { if (spells.indexOf(s) < 0) spells.push(s); }); CL.cantripsFor(c, k).forEach(function (s) { if (cants.indexOf(s) < 0) cants.push(s); }); });
  CL.extraCantrips(c).forEach(function (s) { if (cants.indexOf(s) < 0) cants.push(s); });
  if (c.race === 'tiefling' && c.lvl >= 3 && spells.indexOf('hellish_rebuke') < 0) { /* racial: cast via res.rebuke, kept out of the slot list */ }
  // warlock arcanum (6-9) — one spell per arcanum level, cast with res.arc
  var wl = CL.lv(c, 'warlock'); if (wl) Object.keys(R.ARCANUM).forEach(function (l) { if (wl >= +l) { var lv = R.ARCANUM[l]; c.arcK = c.arcK || {}; var pick = c.arcK[lv] && R.SPELLS[c.arcK[lv]] ? c.arcK[lv] : CL.listFor(c, 'warlock').filter(function (s) { return R.SPELLS[s].lvl === lv && R.SPELLS[s].t !== 'util'; })[0] || CL.listFor(c, 'warlock').filter(function (s) { return R.SPELLS[s].lvl === lv; })[0]; if (pick) { c.arcK[lv] = pick; if (spells.indexOf(pick) < 0) spells.push(pick); } } });
  c.spells = spells; c.cantrips = cants;
  var tab = CL.slotTable(c), oldMax = (c.slotsMax || []).slice();
  if (!tab.length && wl) { var p = R.PACT[wl]; c.slotsMax = []; for (var i = 0; i < p[1]; i++) c.slotsMax.push(i === p[1] - 1 ? p[0] : 0); c.pact = null; }
  else { c.slotsMax = tab; if (wl) { var pp = R.PACT[wl]; var was = c.pact; c.pact = { lvl: pp[1], max: pp[0], cur: was ? Math.min(pp[0], was.cur + Math.max(0, pp[0] - (was.max || 0))) : pp[0] }; } else c.pact = null; }
  if (G.EP.has(c, 'recall') && c.slotsMax.length) c.slotsMax[c.slotsMax.length - 1]++;
  if (init || !c.slots || c.slots.length !== c.slotsMax.length) c.slots = c.slotsMax.slice();
};
E.maxSpellLvl = function (c) { var m = (c.slotsMax || []).length; if (c.pact) m = Math.max(m, c.pact.lvl); return m; };
// ---- resources ----
CL.RES = {
  secondWind: ['Второе дыхание', 'short', function (c) { return CL.lv(c, 'fighter') ? (CL.has(c, 'sw2') ? 2 : 1) : 0; }],
  actionSurge: ['Всплеск действий', 'short', function (c) { var l = CL.lv(c, 'fighter'); return l >= 17 ? 2 : l >= 2 ? 1 : 0; }],
  indomitable: ['Несгибаемый', 'long', function (c) { var l = CL.lv(c, 'fighter'); return l >= 17 ? 3 : l >= 13 ? 2 : l >= 9 ? 1 : 0; }],
  channel: ['Божественный канал', 'short', function (c) { var l = CL.lv(c, 'cleric'), a = l >= 18 ? 3 : l >= 6 ? 2 : l >= 2 ? 1 : 0; if (a && !G.AL.faithOk(c)) a = 0; var p = CL.lv(c, 'paladin') >= 3 && CL.subOfCls(c, 'paladin') ? 1 : 0; return Math.max(a, p); }],
  rage: ['Ярость', 'long', function (c) { var l = CL.lv(c, 'barbarian'); return !l ? 0 : l >= 20 ? 99 : l >= 17 ? 6 : l >= 12 ? 5 : l >= 6 ? 4 : l >= 3 ? 3 : 2; }],
  insp: ['Вдохновение барда', 'long', function (c) { return CL.lv(c, 'bard') ? Math.max(1, mod(c, 'cha')) : 0; }],
  ki: ['Ци', 'short', function (c) { var l = CL.lv(c, 'monk'); return l >= 2 ? l : 0; }],
  sorc: ['Очки чародейства', 'long', function (c) { var l = CL.lv(c, 'sorcerer'); return l >= 2 ? l : 0; }],
  lay: ['Наложение рук', 'long', function (c) { return 5 * CL.lv(c, 'paladin'); }],
  sense: ['Божественное чувство', 'long', function (c) { return CL.lv(c, 'paladin') ? 1 + Math.max(0, mod(c, 'cha')) : 0; }],
  wild: ['Дикий облик', 'short', function (c) { var l = CL.lv(c, 'druid'); return l >= 20 ? 99 : l >= 2 ? 2 : 0; }],
  arcaneRec: ['Магическое восстановление', 'long', function (c) { return CL.lv(c, 'wizard') ? 1 : 0; }],
  natRec: ['Естественное восстановление', 'long', function (c) { return CL.has(c, 'nat_rec') ? 1 : 0; }],
  wholeness: ['Целостность тела', 'long', function (c) { return CL.has(c, 'wholeness') ? 1 : 0; }],
  cleansing: ['Очищающее касание', 'long', function (c) { return CL.lv(c, 'paladin') >= 14 ? Math.max(1, mod(c, 'cha')) : 0; }],
  intervention: ['Божественное вмешательство', 'long', function (c) { return CL.lv(c, 'cleric') >= 10 ? 1 : 0; }],
  breath: ['Оружие дыхания', 'short', function (c) { return c.race === 'dragonborn' ? 1 : 0; }],
  relentless: ['Непоколебимая стойкость', 'long', function (c) { return CL.raceData(c).relentless ? 1 : 0; }],
  rebuke: ['Адское возмездие (раса)', 'long', function (c) { return c.race === 'tiefling' && c.lvl >= 3 ? 1 : 0; }],
  tdark: ['Тьма (раса)', 'long', function (c) { return c.race === 'tiefling' && c.lvl >= 5 ? 1 : 0; }],
  eldMaster: ['Таинственный мастер', 'long', function (c) { return CL.lv(c, 'warlock') >= 20 ? 1 : 0; }],
  stroke: ['Удача плута', 'short', function (c) { return CL.lv(c, 'rogue') >= 20 ? 1 : 0; }],
  darkLuck: ['Удача тёмного', 'short', function (c) { return CL.has(c, 'dark_luck') ? 1 : 0; }],
  hurl: ['Бросок сквозь ад', 'long', function (c) { return CL.has(c, 'hurl') ? 1 : 0; }],
  overch: ['Перегрузка', 'long', function (c) { return CL.has(c, 'overchannel') ? 1 : 0; }],
  nimbus: ['Святой нимб', 'long', function (c) { return CL.has(c, 'nimbus') ? 1 : 0; }],
  // originals
  lastVerse: ['Последний куплет', 'long', function (c) { return CL.has(c, 'last_verse') ? 1 : 0; }], requiem: ['Реквием', 'long', function (c) { return CL.has(c, 'requiem') ? 1 : 0; }], kingMask: ['Маска короля', 'long', function (c) { return CL.has(c, 'king_mask') ? 1 : 0; }],
  spores: ['Споровое облако', 'short', function (c) { return CL.has(c, 'spores') ? 1 : 0; }], cycle: ['Круговорот', 'long', function (c) { return CL.has(c, 'cycle') ? 1 : 0; }], crow: ['Вестник', 'long', function (c) { return CL.has(c, 'crow_herald') ? Math.max(1, mod(c, 'wis')) : 0; }],
  flock: ['Стая', 'short', function (c) { return CL.has(c, 'flock') ? 1 : 0; }], rebirth: ['Пепельное перерождение', 'long', function (c) { return CL.has(c, 'ash_rebirth') ? 1 : 0; }],
  vial: ['Склянки', 'long', function (c) { return CL.has(c, 'vial') ? Math.max(1, mod(c, 'int')) : 0; }], flask: ['Чумная склянка', 'short', function (c) { return CL.has(c, 'plague_flask') ? 1 : 0; }], noTrace: ['Ни следа', 'short', function (c) { return CL.has(c, 'no_trace') ? 1 : 0; }],
  whisper: ['Шёпот Матери', 'long', function (c) { return CL.has(c, 'whisper') ? Math.max(1, mod(c, 'cha')) : 0; }], veil: ['Покров тишины', 'short', function (c) { return CL.has(c, 'veil') ? 1 : 0; }], esleep: ['Вечный сон', 'long', function (c) { return CL.has(c, 'eternal_sleep') ? 1 : 0; }],
  retinue: ['Свита из праха', 'short', function (c) { return CL.has(c, 'retinue') ? 1 : 0; }], judgment: ['Курганный суд', 'long', function (c) { return CL.has(c, 'barrow_judgment') ? 1 : 0; }],
  quag: ['Трясина', 'long', function (c) { return CL.has(c, 'quagmire') ? Math.max(1, mod(c, 'wis')) : 0; }], pjudg: ['Чумной суд', 'long', function (c) { return CL.has(c, 'plague_judgment') ? 1 : 0; }],
  innerLight: ['Свет в груди', 'long', function (c) { return CL.has(c, 'inner_light') ? 1 : 0; }], lastDawn: ['Последний рассвет', 'long', function (c) { return CL.has(c, 'last_dawn') ? 1 : 0; }],
  threshold: ['Хранительница порога', 'long', function (c) { return CL.has(c, 'threshold') ? 1 : 0; }], abell: ['Набат', 'short', function (c) { return CL.has(c, 'alarm_bell') ? 1 : 0; }],
  sreflect: ['Печать отражения', 'short', function (c) { return CL.has(c, 'seal_reflect') ? 1 : 0; }], gseal: ['Великая печать', 'long', function (c) { return CL.has(c, 'great_seal') ? 1 : 0; }], decay: ['Распад', 'long', function (c) { return CL.has(c, 'decay') ? 1 : 0; }]
};
CL.resMax = function (c, k) { var d = CL.RES[k]; return d ? d[2](c) : 0; };
E.resetRes = function (c, kind) {
  CL.ensure(c); if (kind === 'long' && G.IS) G.IS.recharge(c); var r = c.res;
  Object.keys(CL.RES).forEach(function (k) { var d = CL.RES[k], m = d[2](c); if (!m) { if (k !== 'resolve' && r[k] !== undefined && k !== 'channel') delete r[k]; if (k === 'channel' && (CL.lv(c, 'cleric') || CL.lv(c, 'paladin'))) r.channel = 0; return; }
    var rest = d[1]; if (k === 'insp' && CL.has(c, 'font_insp')) rest = 'short';
    if (kind === 'long' || rest === 'short') r[k] = m; else if (r[k] === undefined) r[k] = m; });
  if (!CL.lv(c, 'fighter')) { delete r.secondWind; delete r.actionSurge; }
  if (CL.lv(c, 'warlock')) { if (c.pact) c.pact.cur = c.pact.max; else c.slots = c.slotsMax.slice(); }
  if (kind === 'long') {
    r.resolve = G.EP.has(c, 'immortality') ? 2 : 1;
    var wl = CL.lv(c, 'warlock'); if (wl) { r.arc = {}; Object.keys(R.ARCANUM).forEach(function (l) { if (wl >= +l) r.arc[R.ARCANUM[l]] = 1; }); }
    c.slots = c.slotsMax.slice();
  }
};
CL.resLine = function (c) { var out = []; Object.keys(CL.RES).forEach(function (k) { var m = CL.resMax(c, k); if (!m) return; var cur = c.res[k] || 0; out.push(CL.RES[k][0] + ' ' + (m >= 99 && (k === 'rage' || k === 'wild') ? '∞' : cur + '/' + m)); }); if (c.pact) out.push('Ячейки договора ' + c.pact.cur + '/' + c.pact.max + ' (' + c.pact.lvl + ' кр.)'); return out; };
// ---- hit dice ----
CL.hdOf = function (cls) { return (R.CLASSES[cls] || {}).hd || 8; };
E.shortRest = function (c) {
  CL.ensure(c); var log = [], gained = 0, spent = 0;
  var order = CL.list(c).slice().sort(function (a, b) { return CL.hdOf(b) - CL.hdOf(a); });
  while (c.hd > 0 && c.hp < c.hpMax * 0.75) { var k = order.filter(function (x) { return (c.hdBy[x] || 0) > 0; })[0]; if (!k) { c.hd = 0; break; } var r = Math.max(1, G.d(CL.hdOf(k)) + mod(c, 'con')); c.hdBy[k]--; c.hd--; spent++; c.hp = Math.min(c.hpMax, c.hp + r); gained += r; }
  var bl = CL.lv(c, 'bard'); if (bl >= 2 && spent) { var sd = bl >= 17 ? 12 : bl >= 13 ? 10 : bl >= 9 ? 8 : 6, s = G.d(sd); c.hp = Math.min(c.hpMax, c.hp + s); gained += s; log.push('Песнь отдыха: +' + s + '.'); }
  E.resetRes(c, 'short');
  var rec = function (resK, budget) { if (!c.res[resK]) return; for (var i = Math.min(5, c.slots.length) - 1; i >= 0; i--) while (c.slots[i] < c.slotsMax[i] && budget >= i + 1) { c.slots[i]++; budget -= i + 1; c.res[resK] = 0; } };
  if (CL.lv(c, 'wizard')) rec('arcaneRec', Math.ceil(CL.lv(c, 'wizard') / 2));
  if (CL.has(c, 'nat_rec')) rec('natRec', Math.ceil(CL.lv(c, 'druid') / 2));
  if (CL.has(c, 'sorc_rest')) c.res.sorc = Math.min(CL.resMax(c, 'sorc'), (c.res.sorc || 0) + 4);
  log.unshift('Короткий отдых: +' + gained + ' хитов (осталось костей хитов: ' + c.hd + ').');
  return log;
};
var _longRest = E.longRest;
E.longRest = function (c) {
  CL.ensure(c); var back = Math.max(1, Math.floor(c.lvl / 2)), order = CL.list(c).slice().sort(function (a, b) { return CL.hdOf(b) - CL.hdOf(a); });
  var before = c.hd, out = _longRest(c); c.hd = before; while (back > 0) { var k = order.filter(function (x) { return (c.hdBy[x] || 0) < CL.lv(c, x); })[0]; if (!k) break; c.hdBy[k]++; c.hd++; back--; }
  if (c.shape) c.shape = null; if (CL.hasInv(c, 'armor_of_shadows') && !E.equipped(c, 'armor')) { c.effects.mage_armor = 1; out[0] += ' Доспех теней окутывает тебя.'; }
  return out;
};
// ---- ensure / migrate ----
CL.ensure = function (c) {
  if (!c) return c; if (!c.classes) { c.classes = {}; c.classes[c.cls] = c.lvl || 1; }
  if (!c.sub) c.sub = {}; if (!c.ch) c.ch = {}; if (!c.ch.style) c.ch.style = {};
  if (!c.hdBy) { c.hdBy = {}; var rest = c.hd === undefined ? c.lvl : c.hd; CL.list(c).forEach(function (k, i) { var n = Math.min(CL.lv(c, k), Math.max(0, rest)); c.hdBy[k] = n; rest -= n; }); }
  if (c.subrace === undefined) c.subrace = (R.RACES[c.race] && R.RACES[c.race].def && R.RACES[c.race].subs && R.RACES[c.race].subs[R.RACES[c.race].def]) ? R.RACES[c.race].def : null;
  if (c.race === 'dragonborn' && !c.ancestry) c.ancestry = 'red';
  if (!c.raceCh) c.raceCh = {};
  if (!c.spk) c.spk = {}; if (!c.cantk) c.cantk = {};
  return c;
};
CL.migrate = function (c) {
  CL.ensure(c); var changed = false;
  CL.list(c).forEach(function (k) { if (!c.sub[k] && CL.lv(c, k) >= CL.SUB_LVL[k]) { c.sub[k] = CL.SRD_SUB[k]; changed = true; } });
  if (c.cls === 'fighter' && !c.ch.style.fighter) c.ch.style.fighter = 'dueling';
  if (c.cls === 'ranger' && !c.ch.style.ranger) c.ch.style.ranger = 'archery';
  if (c.cls === 'warlock' && !c.ch.boon && CL.lv(c, 'warlock') >= 3) c.ch.boon = 'blade';
  if (c.cls === 'rogue' && !c.ch.exp) c.ch.exp = c.expertise.slice(0, CL.lv(c, 'rogue') >= 6 ? 4 : 2);
  if (c.spells && c.spells.length && CL.CASTER[c.cls] && !c.spk[c.cls]) c.spk[c.cls] = c.spells.filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl > 0; });
  CL.autoFill(c); var keepSlots = (c.slots || []).slice(), keepMax = (c.slotsMax || []).slice();
  E.refreshSpells(c); if (keepSlots.length === c.slotsMax.length) c.slots = c.slotsMax.map(function (m, i) { return G.clamp(keepSlots[i] || 0, 0, m); });
  Object.keys(CL.RES).forEach(function (k) { var m = CL.resMax(c, k); if (m && c.res[k] === undefined) c.res[k] = m; });
  return changed;
};
// ---- choices (pending list + defaults) ----
CL.expNeed = function (c) { var n = 0, r = CL.lv(c, 'rogue'), b = CL.lv(c, 'bard'); if (r) n += r >= 6 ? 4 : 2; if (b >= 3) n += b >= 10 ? 4 : 2; return n; };
CL.secretsNeed = function (c) { var b = CL.lv(c, 'bard'), n = b >= 18 ? 6 : b >= 14 ? 4 : b >= 10 ? 2 : 0; var lore = CL.has(c, 'secrets') && CL.subOfCls(c, 'bard') === 'lore' && b >= 6 ? 2 : 0; return { cls: n, lore: lore }; };
CL.favN = function (c) { var l = CL.lv(c, 'ranger'); return l >= 14 ? 3 : l >= 6 ? 2 : l ? 1 : 0; };
CL.terN = function (c) { var l = CL.lv(c, 'ranger'); return l >= 10 ? 3 : l >= 6 ? 2 : l ? 1 : 0; };
CL.skillPicks = function (c) { var o = []; if (CL.has(c, 'bonus_skills3')) o.push(['lore3', 3]); if (CL.has(c, 'bonus_skills2')) o.push(['smug2', 2]); CL.list(c).forEach(function (k, i) { if (i > 0 && (CL.MC_PROF[k] || {}).skills) o.push(['mc_' + k, 1]); }); return o; };
CL.secretPool = function (c) { var max = CL.maxLvlFor(c, 'bard'), all = []; Object.keys(CL.SPELLS).forEach(function (k) { CL.SPELLS[k].forEach(function (s) { var sp = R.SPELLS[s]; if (sp && sp.lvl > 0 && sp.lvl <= max && all.indexOf(s) < 0 && (R.CLASSES.bard.spells || []).indexOf(s) < 0) all.push(s); }); }); return all; };
CL.pending = function (c) {
  CL.ensure(c); var P = [], ch = c.ch;
  CL.list(c).forEach(function (k) { if (CL.lv(c, k) >= CL.SUB_LVL[k] && !c.sub[k]) P.push({ k: 'sub', cls: k, n: 1, title: CL.SUB_TITLE[k] + ' (' + R.CLASSES[k].name + ')' }); });
  ['fighter', 'paladin', 'ranger'].forEach(function (k) { var need = k === 'fighter' ? 1 : 2; if (CL.lv(c, k) >= need && !ch.style[k]) P.push({ k: 'style', cls: k, n: 1, title: 'Боевой стиль (' + R.CLASSES[k].name + ')' }); });
  if (CL.has(c, 'style2') && !ch.style2) P.push({ k: 'style2', cls: 'fighter', n: 1, title: 'Дополнительный боевой стиль' });
  var wl = CL.lv(c, 'warlock'); if (wl) { var ni = CL.INVOC_N[wl - 1]; if ((ch.invoc || []).length < ni) P.push({ k: 'invoc', cls: 'warlock', n: ni - (ch.invoc || []).length, title: 'Таинственные воззвания' }); if (wl >= 3 && !ch.boon) P.push({ k: 'boon', cls: 'warlock', n: 1, title: 'Дар договора' }); if (ch.boon === 'tome' && wl >= 3 && !ch.tome) P.push({ k: 'tome', cls: 'warlock', n: 3, title: 'Книга теней: три заговора' }); }
  var nm = CL.META_N(CL.lv(c, 'sorcerer')); if ((ch.meta || []).length < nm) P.push({ k: 'meta', cls: 'sorcerer', n: nm - (ch.meta || []).length, title: 'Метамагия' });
  if (CL.subOfCls(c, 'sorcerer') === 'draconic' && !ch.dragon) P.push({ k: 'dragon', cls: 'sorcerer', n: 1, title: 'Драконий предок' });
  if ((ch.fe || []).length < CL.favN(c)) P.push({ k: 'fe', cls: 'ranger', n: CL.favN(c) - (ch.fe || []).length, title: 'Избранный враг' });
  if ((ch.terrain || []).length < CL.terN(c)) P.push({ k: 'terrain', cls: 'ranger', n: CL.terN(c) - (ch.terrain || []).length, title: 'Избранная местность' });
  [3, 7, 11, 15].forEach(function (l) { if (CL.subOfCls(c, 'ranger') === 'hunter' && CL.lv(c, 'ranger') >= l && !(ch.hunter && ch.hunter[l])) P.push({ k: 'hunter', cls: 'ranger', lvl: l, n: 1, title: 'Охотник: умение ' + l + ' уровня' }); });
  if (CL.subOfCls(c, 'druid') === 'land' && CL.lv(c, 'druid') >= 2 && !ch.land) P.push({ k: 'land', cls: 'druid', n: 1, title: 'Круг земли: местность' });
  var en = CL.expNeed(c) - (ch.exp || []).length; if (en > 0) P.push({ k: 'exp', n: en, title: 'Компетентность' });
  var sn = CL.secretsNeed(c); if ((ch.secretsC || []).length < sn.cls) P.push({ k: 'secrets', n: sn.cls - (ch.secretsC || []).length, title: 'Тайны магии' }); if ((ch.secretsL || []).length < sn.lore) P.push({ k: 'secretsL', n: sn.lore - (ch.secretsL || []).length, title: 'Дополнительные тайны магии' });
  CL.skillPicks(c).forEach(function (p) { var have = (ch.bsk && ch.bsk[p[0]]) || []; if (have.length < p[1]) P.push({ k: 'skills', key: p[0], n: p[1] - have.length, title: p[0].indexOf('mc_') === 0 ? 'Навык мультикласса (' + R.CLASSES[p[0].slice(3)].name + ')' : 'Дополнительные навыки' }); });
  if (CL.has(c, 'fiend_res') && !ch.fiendRes) P.push({ k: 'fiendRes', cls: 'warlock', n: 1, title: 'Устойчивость исчадия' });
  return P;
};
CL.options = function (c, p) { // [id, label, desc, disabled]
  var ch = c.ch, o = [];
  if (p.k === 'sub') Object.keys(CL.SUBS[p.cls]).forEach(function (id) { var s = CL.SUBS[p.cls][id]; var f1 = s.f[CL.SUB_LVL[p.cls]] || []; o.push([id, s.name + (s.srd ? ' · SRD' : ' · оригинальный'), f1.map(function (f) { return f[0] + ': ' + f[1]; }).join(' '), false]); });
  if (p.k === 'style' || p.k === 'style2') (CL.STYLE_LIST[p.cls] || CL.STYLE_LIST.fighter).forEach(function (id) { var taken = id === ch.style.fighter && p.k === 'style2'; o.push([id, CL.STYLES[id][0], CL.STYLES[id][1], taken]); });
  if (p.k === 'invoc') { var wl = CL.lv(c, 'warlock'); Object.keys(CL.INVOC).forEach(function (id) { var d = CL.INVOC[id], q = d[2] || {}; var ok = (!q.lvl || wl >= q.lvl) && (!q.boon || ch.boon === q.boon) && (!q.spell || c.cantrips.indexOf(q.spell) >= 0) && (ch.invoc || []).indexOf(id) < 0; o.push([id, d[0], d[1] + (q.lvl ? ' (с ' + q.lvl + ' ур.)' : '') + (q.boon ? ' (' + CL.BOONS[q.boon][0] + ')' : ''), !ok]); }); }
  if (p.k === 'boon') Object.keys(CL.BOONS).forEach(function (id) { o.push([id, CL.BOONS[id][0], CL.BOONS[id][1], false]); });
  if (p.k === 'tome') Object.keys(R.SPELLS).forEach(function (s) { if (R.SPELLS[s].lvl === 0 && c.cantrips.indexOf(s) < 0) o.push([s, R.SPELLS[s].name, '', false]); });
  if (p.k === 'meta') Object.keys(CL.META).forEach(function (id) { o.push([id, CL.META[id][0] + ' (' + (CL.META[id][1] || 'круг') + ' оч.)', CL.META[id][2], (ch.meta || []).indexOf(id) >= 0]); });
  if (p.k === 'dragon') Object.keys(CL.DRAGON).forEach(function (id) { o.push([id, CL.DRAGON[id][0] + ' дракон', 'стихия: ' + CL.DRAGON[id][1], false]); });
  if (p.k === 'fe') Object.keys(CL.FAV_ENEMY).forEach(function (id) { o.push([id, CL.FAV_ENEMY[id], '', (ch.fe || []).indexOf(id) >= 0]); });
  if (p.k === 'terrain' || p.k === 'land') Object.keys(CL.TERRAIN).forEach(function (id) { o.push([id, CL.TERRAIN[id], p.k === 'land' ? (CL.LAND[id] || []).map(function (s) { return R.SPELLS[s] ? R.SPELLS[s].name : ''; }).filter(Boolean).join(', ') : '', p.k === 'terrain' && (ch.terrain || []).indexOf(id) >= 0]); });
  if (p.k === 'hunter') { var H = CL.HUNTER[p.lvl]; Object.keys(H).forEach(function (id) { o.push([id, H[id][0], H[id][1], false]); }); }
  if (p.k === 'exp') c.skills.concat(CL.featSkills(c)).forEach(function (s, i, arr) { if (arr.indexOf(s) === i && (ch.exp || []).indexOf(s) < 0 && R.SKILLS[s]) o.push([s, R.SKILLS[s][0], '', c.expertise.indexOf(s) >= 0]); });
  if (p.k === 'secrets' || p.k === 'secretsL') CL.secretPool(c).forEach(function (s) { o.push([s, R.SPELLS[s].name + ' (' + R.SPELLS[s].lvl + ' круг)', '', ((ch.secretsC || []).concat(ch.secretsL || [])).indexOf(s) >= 0]); });
  if (p.k === 'skills') { var pool = Object.keys(R.SKILLS); if (p.key.indexOf('mc_') === 0) { var k = p.key.slice(3); pool = k === 'bard' ? Object.keys(R.SKILLS) : R.CLASSES[k].skillList; } pool.forEach(function (s) { if (c.skills.indexOf(s) < 0) o.push([s, R.SKILLS[s][0], '', false]); }); }
  if (p.k === 'fiendRes') ['огонь', 'холод', 'яд', 'некротическая', 'электричество', 'психическая', 'кислота'].forEach(function (t) { o.push([t, t, '', false]); });
  return o;
};
CL.choose = function (c, p, vals) {
  var ch = c.ch; vals = [].concat(vals || []).slice(0, p.n || 1); if (!vals.length) return false;
  if (p.k === 'sub') CL.setSub(c, p.cls, vals[0]);
  else if (p.k === 'style') ch.style[p.cls] = vals[0]; else if (p.k === 'style2') ch.style2 = vals[0];
  else if (p.k === 'invoc') { ch.invoc = (ch.invoc || []).concat(vals.filter(function (v) { return CL.INVOC[v] && (ch.invoc || []).indexOf(v) < 0; })); CL.invocSkills(c); }
  else if (p.k === 'boon') ch.boon = vals[0]; else if (p.k === 'tome') ch.tome = vals.slice(0, 3);
  else if (p.k === 'meta') ch.meta = (ch.meta || []).concat(vals.filter(function (v) { return CL.META[v] && (ch.meta || []).indexOf(v) < 0; }));
  else if (p.k === 'dragon') ch.dragon = vals[0]; else if (p.k === 'fe') ch.fe = (ch.fe || []).concat(vals); else if (p.k === 'terrain') ch.terrain = (ch.terrain || []).concat(vals); else if (p.k === 'land') ch.land = vals[0];
  else if (p.k === 'hunter') { ch.hunter = ch.hunter || {}; ch.hunter[p.lvl] = vals[0]; }
  else if (p.k === 'exp') vals.forEach(function (s) { ch.exp = ch.exp || []; if (ch.exp.indexOf(s) < 0) ch.exp.push(s); if (c.expertise.indexOf(s) < 0) c.expertise.push(s); if (c.skills.indexOf(s) < 0) c.skills.push(s); });
  else if (p.k === 'secrets') ch.secretsC = (ch.secretsC || []).concat(vals); else if (p.k === 'secretsL') ch.secretsL = (ch.secretsL || []).concat(vals);
  else if (p.k === 'skills') { ch.bsk = ch.bsk || {}; ch.bsk[p.key] = (ch.bsk[p.key] || []).concat(vals); vals.forEach(function (s) { if (c.skills.indexOf(s) < 0) c.skills.push(s); }); }
  else if (p.k === 'fiendRes') ch.fiendRes = vals[0];
  ch.secrets = (ch.secretsC || []).concat(ch.secretsL || []);
  E.refreshSpells(c); CL.topUpRes(c); return true;
};
CL.setSub = function (c, cls, id) { if (!CL.SUBS[cls] || !CL.SUBS[cls][id]) return false; var was = c.sub[cls]; if (was === id) return true; var hpOld = CL.subHp(c); c.sub[cls] = id; var d = CL.subHp(c) - hpOld; c.hpMax += d; c.hp = Math.max(1, c.hp + d); if (id === 'draconic' && !c.ch.dragon) c.ch.dragon = null; return true; };
CL.subHp = function (c) { return CL.has(c, 'drac_res') ? CL.lv(c, 'sorcerer') : 0; };
CL.featSkills = function (c) { var o = []; if (CL.has(c, 'dirge_skills')) o.push('religion', 'medicine'); if (CL.has(c, 'masks_skills')) o.push('deception'); if (CL.has(c, 'doctor_skills')) o.push('medicine'); if (CL.has(c, 'rally')) o.push('persuasion'); if (CL.hasInv(c, 'beguiling_influence')) o.push('deception', 'persuasion'); (CL.raceData(c).skills || []).forEach(function (s) { o.push(s); }); return o.filter(function (s, i) { return o.indexOf(s) === i; }); };
CL.invocSkills = function (c) { };
CL.DEFAULTS = { style: { fighter: 'dueling', paladin: 'defense', ranger: 'archery' }, style2: 'defense', boon: 'blade', meta: ['quickened', 'twinned', 'heightened', 'empowered'], dragon: 'red', fe: ['undead', 'humanoid', 'fiend'], terrain: ['swamp', 'forest', 'grassland'], land: 'swamp', hunter: { 3: 'colossus', 7: 'multiattack_defense', 11: 'volley', 15: 'uncanny_dodge' }, invoc: ['agonizing_blast', 'armor_of_shadows', 'thirsting_blade', 'devils_sight', 'fiendish_vigor', 'lifedrinker', 'one_with_shadows', 'mask_many_faces', 'eldritch_sight', 'beguiling_influence', 'eldritch_spear', 'misty_visions'], fiendRes: 'огонь' };
CL.autoFill = function (c, only) {
  var guard = 0, P;
  while ((P = CL.pending(c).filter(function (q) { return !only || only.indexOf(q.k) >= 0; })).length && guard++ < 40) { var p = P[0], D = CL.DEFAULTS, v = null, opts = CL.options(c, p).filter(function (o) { return !o[3]; }).map(function (o) { return o[0]; });
    if (p.k === 'sub') v = [CL.SRD_SUB[p.cls]]; else if (p.k === 'style') v = [D.style[p.cls]]; else if (p.k === 'style2') v = [opts.indexOf(D.style2) >= 0 ? D.style2 : opts[0]];
    else if (p.k === 'invoc') v = D.invoc.filter(function (x) { return opts.indexOf(x) >= 0; }).concat(opts).slice(0, p.n); else if (p.k === 'boon') v = [D.boon]; else if (p.k === 'meta') v = D.meta.filter(function (x) { return opts.indexOf(x) >= 0; }).slice(0, p.n);
    else if (p.k === 'dragon') v = [D.dragon]; else if (p.k === 'fe') v = D.fe.filter(function (x) { return opts.indexOf(x) >= 0; }).slice(0, p.n); else if (p.k === 'terrain') v = D.terrain.filter(function (x) { return opts.indexOf(x) >= 0; }).slice(0, p.n);
    else if (p.k === 'land') v = [D.land]; else if (p.k === 'hunter') v = [D.hunter[p.lvl]]; else if (p.k === 'fiendRes') v = [D.fiendRes];
    else if (p.k === 'exp') { var pr = R.CLASSES[c.cls].primary; v = opts.slice().sort(function (a, b) { return (R.SKILLS[b][1] === pr ? 1 : 0) - (R.SKILLS[a][1] === pr ? 1 : 0); }).slice(0, p.n); }
    else v = opts.slice(0, p.n);
    if (!v || !v.length || !v[0] || !CL.choose(c, p, v)) break; }
};
CL.topUpRes = function (c) { Object.keys(CL.RES).forEach(function (k) { var m = CL.resMax(c, k); if (m && c.res[k] === undefined) c.res[k] = m; }); };
// ---- character creation ----
E.newChar = function (o) {
  var rd = CL.raceMerged(o.race, o.subrace), cls = R.CLASSES[o.cls], bg = R.BACKGROUNDS[o.bg];
  var c = { name: o.name || 'Безымянный', race: o.race, subrace: CL.subOf(o.race, o.subrace), cls: o.cls, bg: o.bg, base: G.clone(o.base), abil: {}, lvl: 1, xp: 0,
    skills: [], expertise: [], inv: [], gold: 0, cond: [], deathSaves: { s: 0, f: 0 }, dead: false, temp: 0,
    res: {}, cantrips: [], spells: [], slots: [], slotsMax: [], conc: null, effects: {}, al: G.AL.make(o.align), epic: [], oath: null, gender: (o.gender === 'f' || o.gender === 'n') ? o.gender : 'm', look: G.AP.norm(o.look, o.gender),
    classes: {}, sub: {}, ch: { style: {} }, hdBy: {}, raceCh: G.clone(o.raceCh || {}), spk: {}, cantk: {} };
  c.classes[o.cls] = 1; c.hdBy[o.cls] = 1; if (o.race === 'dragonborn') c.ancestry = CL.DRAGON[o.ancestry] ? o.ancestry : 'red';
  var rdd = CL.raceData(c);
  R.ABIL.forEach(function (a) { c.abil[a] = G.clamp((o.base[a] || 10) + ((rdd.bonus || {})[a] || 0), 3, 20); });
  var sk = {}; (rdd.skills || []).forEach(function (s) { sk[s] = 1; }); (bg.skills || []).forEach(function (s) { sk[s] = 1; }); (o.skills || []).forEach(function (s) { if (R.SKILLS[s]) sk[s] = 1; }); ((o.raceCh || {}).skills || []).forEach(function (s) { if (R.SKILLS[s]) sk[s] = 1; });
  c.skills = Object.keys(sk);
  if (o.ch) { var oc = G.clone(o.ch); Object.keys(oc).forEach(function (k) { if (k === 'style') Object.keys(oc.style || {}).forEach(function (s) { c.ch.style[s] = oc.style[s]; }); else c.ch[k] = oc[k]; }); }
  if (o.sub && CL.SUBS[o.cls] && CL.SUBS[o.cls][o.sub] && CL.SUB_LVL[o.cls] <= 1) c.sub[o.cls] = o.sub;
  if (o.cls === 'rogue' || (o.ch && o.ch.exp)) { var ex = (o.expertise && o.expertise.length ? o.expertise : (o.ch && o.ch.exp) || c.skills).filter(function (s) { return sk[s]; }).slice(0, CL.expNeed(c)); c.ch.exp = ex.slice(); c.expertise = ex.slice(); }
  var gear = o.gear ? CL.gearFor(o.cls, o.gear) : (CL.OLD_GEAR[o.cls] || cls.gear);
  gear.concat(bg.gear).forEach(function (id) { if (R.ITEMS[id]) E.addItem(c, id, 1, true); });
  c.gold = bg.gold + 5 * (1 + Math.floor(G.rng() * 4));
  E.autoEquip(c); CL.fixArmor(c);
  CL.autoFill(c);
  c.hpMax = cls.hd + G.mod(c.abil.con) + (rdd.hpPerLevel || 0) + R.SOLO_HP1 + CL.subHp(c); c.hp = c.hpMax; c.hd = 1;
  E.refreshSpells(c, true);
  E.resetRes(c, 'long'); if (G.SK) G.SK.ensure(c);
  if (CL.lv(c, 'wizard') && c.spells.indexOf('mage_armor') >= 0 && !E.equipped(c, 'armor')) { c.effects.mage_armor = 1; c.slots[0] = Math.max(0, c.slots[0] - 1); }
  return c;
};
// unequip armour/shield the hero cannot use if a usable alternative exists (keeps the old classes' results unchanged)
CL.fixArmor = function (c) { var p = CL.profs(c).armor; ['armor', 'shield'].forEach(function (k) { var it = E.equipped(c, k); if (!it) return; var cat = CL.ARMOR_CAT(R.ITEMS[it.id]); if (cat && !p[cat]) { it.eq = false; delete it.slot; var alt = c.inv.filter(function (x) { var d = R.ITEMS[x.id]; return d && d.kind === (k === 'armor' ? 'armor' : 'shield') && p[CL.ARMOR_CAT(d)]; })[0]; if (alt) { alt.eq = true; alt.slot = k; } } }); if (CL.lv(c, 'monk') && c.classes && CL.list(c).length === 1) ['armor', 'shield'].forEach(function (k) { var it = E.equipped(c, k); if (it) { it.eq = false; delete it.slot; } }); };
E.suggestArray = function (cls, vals) {
  var pri = { fighter: ['str', 'con', 'dex', 'wis', 'cha', 'int'], rogue: ['dex', 'con', 'wis', 'int', 'cha', 'str'], wizard: ['int', 'con', 'dex', 'wis', 'cha', 'str'], cleric: ['wis', 'con', 'str', 'cha', 'dex', 'int'], ranger: ['dex', 'wis', 'con', 'str', 'int', 'cha'], warlock: ['cha', 'con', 'dex', 'wis', 'int', 'str'],
    barbarian: ['str', 'con', 'dex', 'wis', 'cha', 'int'], bard: ['cha', 'dex', 'con', 'wis', 'int', 'str'], druid: ['wis', 'con', 'dex', 'int', 'cha', 'str'], monk: ['dex', 'wis', 'con', 'str', 'int', 'cha'], paladin: ['str', 'cha', 'con', 'wis', 'dex', 'int'], sorcerer: ['cha', 'con', 'dex', 'wis', 'int', 'str'] }[cls] || R.ABIL;
  var v = vals.slice().sort(function (a, b) { return b - a; }), o = {}; pri.forEach(function (a, i) { o[a] = v[i]; }); return o;
};
CL.STD_ARRAY = [15, 14, 13, 12, 10, 8];
// ---- level up (multiclass aware) ----
E.asiLevel = function (c, l, cls) { cls = cls || c.cls; var cl = cls && c.classes ? CL.lv(c, cls) : l; return (CL.ASI[cls] || CL.ASI.def).indexOf(cl) >= 0; };
E.levelUp = function (c, toCls) {
  CL.ensure(c); var to = toCls || c.nextClass || c.cls; if (!R.CLASSES[to] || !CL.canMulti(c, to)) to = c.cls; var isNew = !CL.lv(c, to);
  var cls = R.CLASSES[to], oldRes = {}; Object.keys(CL.RES).forEach(function (k) { oldRes[k] = CL.resMax(c, k); });
  var hpBefore = CL.subHp(c);
  c.classes[to] = CL.lv(c, to) + 1; c.lvl++; c.hdBy[to] = (c.hdBy[to] || 0) + 1; c.hd++;

  var rd = CL.raceData(c), gain = Math.max(1, Math.floor(cls.hd / 2) + 1 + mod(c, 'con') + (rd.hpPerLevel || 0)) + R.SOLO_HP_LVL;
  gain += CL.subHp(c) - hpBefore; c.hpMax += gain; c.hp += gain;
  var cl = CL.lv(c, to);
  if ((CL.ASI[to] || CL.ASI.def).indexOf(cl) >= 0) { if (G.SK && G.SK.manual) G.SK.ensure(c).pend.asi++; else { var p = cls.primary; var add = Math.max(0, Math.min(2, 20 - c.abil[p])); c.abil[p] += add; if (add < 2) { var add2 = Math.max(0, Math.min(2 - add, 20 - c.abil.con)); c.abil.con += add2; if (add + add2 < 2) c.abil.dex = Math.min(20, c.abil.dex + (2 - add - add2)); } } }
  if (to === 'barbarian' && cl === 20) { c.abil.str = Math.min(24, c.abil.str + 4); c.abil.con = Math.min(24, c.abil.con + 4); }
  if (!(G.SK && G.SK.manual)) CL.autoFill(c); else CL.autoFill(c, ['exp']);
  var oldMax = (c.slotsMax || []).slice(), oldSlots = (c.slots || []).slice();
  E.refreshSpells(c);
  if (!c.pact && CL.lv(c, 'warlock') && !CL.slotTable(c).length) c.slots = c.slotsMax.slice();
  else c.slots = c.slotsMax.map(function (m, i) { return G.clamp((oldSlots[i] || 0) + m - (oldMax[i] || 0), 0, m); });
  Object.keys(CL.RES).forEach(function (k) { var m = CL.resMax(c, k), d = m - (oldRes[k] || 0); if (d > 0) c.res[k] = Math.min(m, (c.res[k] || 0) + d); else if (m && c.res[k] === undefined) c.res[k] = m; });
  if (to === 'fighter') { c.res.secondWind = CL.resMax(c, 'secondWind'); }
  if (to === 'warlock' && R.ARCANUM[cl]) { c.res.arc = c.res.arc || {}; c.res.arc[R.ARCANUM[cl]] = 1; }
  var skUp = G.SK ? G.SK.onLevel(c) : []; var sp = G.SK ? G.SK.pending(c) : { any: false };
  var feats = (CL.FEAT[to][cl] || []).map(function (f) { return f[0]; }); var sd = CL.subDef(c, to); if (sd && sd.f[cl]) sd.f[cl].forEach(function (f) { feats.push(f[0] + ' (' + sd.name + ')'); });
  if (to === 'warlock' && R.CLASSES.warlock.feats && R.CLASSES.warlock.feats[cl] && !feats.length) feats = R.CLASSES.warlock.feats[cl].slice();
  if (isNew) feats.unshift('Мультикласс: ' + cls.name);
  return { lvl: c.lvl, cls: to, clsLvl: cl, hp: gain, feats: feats, skillUps: skUp, pendAsi: sp.asi || 0, pendPts: sp.pts || 0, pendCl: CL.pending(c).length };
};
// ---- derived stats ----
E.saveMod = function (c, a) {
  var m = mod(c, a), prof = (R.CLASSES[c.cls].saves || []).indexOf(a) >= 0 || (a === 'wis' && CL.lv(c, 'rogue') >= 15) || CL.has(c, 'diamond');
  if (prof) m += E.profB(c); if (CL.lv(c, 'paladin') >= 6) m += Math.max(1, mod(c, 'cha'));
  if (G.AL.oathKept(c)) m += 1; if (G.EP.has(c, 'fate')) m += 1; m += G.IS.sum(c, 'saveBonus');
  return m;
};
var _saveMod0 = null;
E.skillMod = function (c, s) {
  var d = R.SKILLS[s]; var m = mod(c, d[1]); var pr = c.skills.indexOf(s) >= 0 || CL.featSkills(c).indexOf(s) >= 0;
  if (pr) m += E.profB(c) * (c.expertise.indexOf(s) >= 0 ? 2 : 1);
  else { var half = 0; if (CL.lv(c, 'bard') >= 2) half = Math.floor(E.profB(c) / 2); if (CL.has(c, 'athlete') && ['str', 'dex', 'con'].indexOf(d[1]) >= 0) half = Math.max(half, Math.ceil(E.profB(c) / 2)); m += half; }
  return m;
};
E.ac = function (c) {
  var a = E.equipped(c, 'armor'), s = E.equipped(c, 'shield'), dm = mod(c, 'dex'), ac;
  if (c.shape) return c.shape.ac + (c.effects.shield ? 5 : 0);
  if (a) { var d = R.ITEMS[a.id]; ac = d.ac + G.IS.bonus(a) + Math.min(d.dexMax, dm); }
  else { var opts = [10 + dm]; if (c.effects.mage_armor) opts.push(13 + dm); if (CL.lv(c, 'barbarian')) opts.push(10 + dm + mod(c, 'con')); if (CL.lv(c, 'monk') && !s) opts.push(10 + dm + mod(c, 'wis')); if (CL.has(c, 'drac_res')) opts.push(13 + dm); ac = Math.max.apply(null, opts); }
  if (s) ac += 2 + G.IS.bonus(s); ac += G.IS.sum(c, 'acBonus');
  if (a && CL.style(c, 'defense')) ac += 1; if (CL.has(c, 'cordon') && a && s) ac += 1;
  if (G.EP.has(c, 'warding')) ac += 1; if (c.effects.shield) ac += 5; if (c.effects.shield_faith) ac += 2; if (c.effects.haste) ac += 2; if (c.effects.barkskin) ac = Math.max(ac, 16);
  if (G.SK) { if (a && G.SK.has(c, 'guardian')) ac += 1; if (!a && G.SK.has(c, 'nimble')) ac += 1; } return ac;
};
E.spellDC = function (c, cls) { var a = CL.abilFor(cls || CL.mainCaster(c)); return a ? 8 + E.profB(c) + mod(c, a) + (G.SK && G.SK.has(c, 'gifted') ? 1 : 0) : 0; };
E.spellAtk = function (c, cls) { var a = CL.abilFor(cls || CL.mainCaster(c)); return a ? E.profB(c) + mod(c, a) + (G.EP.has(c, 'prowess') ? 2 : 0) + (G.SK && G.SK.has(c, 'gifted') ? 1 : 0) : 0; };
var _weapons = E.weapons;
E.weapons = function (c) { var ws = _weapons(c); if (CL.lv(c, 'monk') && !ws.some(function (w) { return w.id === '_unarmed'; })) ws.push({ id: '_unarmed', qty: 1 }); return ws; };
CL.isMonkW = function (c, it) { if (!CL.lv(c, 'monk') || !it) return false; if (it.id === '_unarmed') return true; var b = CL.wbase(it.id), d = R.ITEMS[it.id]; return CL.MONK_W.indexOf(b) >= 0 && (d.props || []).indexOf('heavy') < 0 && (d.props || []).indexOf('two') < 0; };
E.weaponStats = function (c, it) {
  if (c.shape) { var sh = c.shape; return { name: sh.atk[0], dice: sh.atk[2], mod: 0, hit: sh.atk[1], type: sh.atk[3], ranged: false, silver: false, beast: true }; }
  var unarmed = !it || it.id === '_unarmed';
  var d = unarmed ? { name: 'Безоружный удар', dmg: '1d1', type: 'дробящий', props: [] } : (R.ITEMS[it.id] || { name: 'Кулаки', dmg: '1d1', type: 'дробящий', props: [] }), props = d.props || [];
  var monk = CL.isMonkW(c, unarmed ? { id: '_unarmed' } : it);
  var ab = props.indexOf('ranged') >= 0 ? 'dex' : (props.indexOf('finesse') >= 0 || monk ? (c.abil.dex > c.abil.str ? 'dex' : 'str') : 'str');
  if (c.effects.shillelagh && !unarmed && (CL.wbase(it.id) === 'quarterstaff' || CL.wbase(it.id) === 'club')) ab = mod(c, 'wis') > mod(c, ab) ? 'wis' : ab;
  var bon = d.align && !G.AL.fits(c.al, d.align) ? 0 : (it && it.id && !unarmed ? G.IS.bonus(it) : 0);
  if (c.effects.magic_weapon && !unarmed) bon = Math.max(bon, c.effects.magic_weapon);
  var m = mod(c, ab), prof = CL.weaponProf(c, it) ? E.profB(c) : 0;
  var hit = m + prof + bon + (G.EP.has(c, 'prowess') ? 2 : 0) + (G.AL.oathKept(c) ? 1 : 0), dmgMod = m + bon, dice = unarmed ? '1d1' : d.dmg;
  if (monk) { var md = CL.martialDie(c), dd = G.parseDice(dice) || { n: 1, sides: 1 }; if (unarmed || dd.n * dd.sides < md) dice = '1d' + md; }
  else if (unarmed) dice = '1d1';
  if (c.effects.shillelagh && !unarmed && (CL.wbase(it.id) === 'quarterstaff' || CL.wbase(it.id) === 'club')) dice = '1d8';
  var ranged = props.indexOf('ranged') >= 0, two = props.indexOf('two') >= 0;
  if (ranged && CL.style(c, 'archery')) hit += 2;
  var off = it && it.slot === 'off';
  if (off && !CL.style(c, 'two_weapon')) dmgMod = Math.min(0, m) + bon;
  if (G.SK && it && it.id && d.kind === 'weapon') { if (ranged && G.SK.has(c, 'sharpshooter')) { hit += 1; dmgMod += 1; } if (!ranged && !two && G.SK.has(c, 'duelist')) dmgMod += 2; }
  if (props.indexOf('versatile') >= 0 && !E.equipped(c, 'shield') && !off) dice = dice.replace(/d(\d+)/, function (mm, s) { return 'd' + (Number(s) + 2); });
  var otherW = c.inv.some(function (o) { return o !== it && o.eq && o.slot === 'off'; });
  if (CL.style(c, 'dueling') && !two && !ranged && !otherW && !off) dmgMod += 2;
  return { name: unarmed ? 'Безоружный удар' : d.name, dice: dice, mod: dmgMod, hit: hit, type: d.type, ranged: ranged, silver: props.indexOf('silver') >= 0, ab: ab, gwf: CL.style(c, 'great_weapon') && (two || props.indexOf('versatile') >= 0 && !E.equipped(c, 'shield')) && !ranged, monk: monk, unarmed: unarmed, prof: !!prof };
};
E.critRange = function (c, e) { var l = CL.lv(c, 'fighter'), r = 20; if (CL.has(c, 'crit18')) r = 18; else if (CL.has(c, 'crit19')) r = 19; if (CL.has(c, 'autopsy') && e && e.cond && e.cond.indexOf('poisoned') >= 0) r = Math.min(r, 19); return r; };
E.attacksPerTurn = function (c) { var n = 1, f = CL.lv(c, 'fighter'); if (f >= 20) n = 4; else if (f >= 11) n = 3; else if (f >= 5) n = 2; ['barbarian', 'monk', 'paladin', 'ranger'].forEach(function (k) { if (CL.lv(c, k) >= 5) n = Math.max(n, 2); }); if (CL.hasInv(c, 'thirsting_blade')) n = Math.max(n, 2); if (c.effects && c.effects.haste) n += 1; if (c.shape) n = c.shape.n || 1; return n; };
E.resistMult = function (c, type) {
  var t = type || ''; if (!t) return 1; var imm = CL.immune(c, t); if (imm) return 0;
  var r = (CL.raceData(c).resist || []).concat(G.IS ? G.IS.resists(c) : []);
  var bps = ['дробящий', 'колющий', 'рубящий'].indexOf(t) >= 0;
  if (CL.raging(c) && bps) r.push(t); if (CL.raging(c) && CL.has(c, 'plague_bearer')) r.push('яд', 'некротическая');
  if (CL.has(c, 'resist_fire') || CL.has(c, 'ember_veins')) r.push('огонь'); if (CL.has(c, 'resist_necro') || CL.has(c, 'warmth')) r.push('некротическая'); if (CL.has(c, 'warmth')) r.push('холод');
  if (CL.has(c, 'resist_psychic')) r.push('психическая'); if (CL.has(c, 'resist_thunder')) r.push('звук'); if (CL.has(c, 'pale_blood') || CL.has(c, 'rot_flesh') || CL.has(c, 'used_to_plague')) r.push('яд');
  if (CL.has(c, 'fiend_res')) r.push((c.ch && c.ch.fiendRes) || 'огонь'); if (CL.has(c, 'unquenched')) r.push('некротическая');
  if (CL.has(c, 'last_wall') && c.hp < c.hpMax / 2 && bps) r.push(t); if (c.effects && c.effects.stoneskin && bps) r.push(t); if (c.effects && c.effects.greatSeal) r.push(t);
  return r.indexOf(t) >= 0 ? 0.5 : 1;
};
CL.immune = function (c, t) { if (t === 'яд' && (CL.has(c, 'purity') || CL.has(c, 'immune_poison') || CL.has(c, 'nature_ward'))) return true; return false; };
CL.immuneCond = function (c, k) { if ((k === 'plague') && (CL.has(c, 'purity') || CL.has(c, 'immune_disease') || CL.has(c, 'div_health') || CL.has(c, 'nature_ward') || CL.has(c, 'rot_flesh') || CL.has(c, 'used_to_plague') || CL.has(c, 'pale_blood'))) return true; if (k === 'poisoned' && (CL.has(c, 'purity') || CL.has(c, 'immune_poison') || CL.has(c, 'nature_ward'))) return true; if (k === 'frightened' && (CL.has(c, 'aura_courage') || CL.raging(c) && CL.has(c, 'mindless'))) return true; if (k === 'charmed' && (CL.has(c, 'aura_devotion') || CL.raging(c) && CL.has(c, 'mindless'))) return true; return false; };
var _addCond = E.addCond; E.addCond = function (c, k) { if (CL.immuneCond(c, k)) return false; return _addCond.apply(this, arguments); };
E.d20 = function (c, adv) {
  var lucky = c && (CL.raceData(c).lucky || G.EP.has(c, 'luck'));
  var one = function () { var r = G.d(20); if (lucky && r === 1) r = G.d(20); return r; };
  var a = one(), b = adv ? one() : null, die = a;
  if (adv > 0) die = Math.max(a, b); else if (adv < 0) die = Math.min(a, b);
  return { dice: adv ? [a, b] : [a], die: die, adv: adv || 0 };
};
var _save = E.save;
E.save = function (c, o) {
  o = Object.assign({}, o); var vs = o.vs, adv = o.adv || 0, rd = CL.raceData(c), A = [adv];
  if ((vs === 'disease' && CL.immuneCond(c, 'plague')) || (vs === 'fear' && CL.immuneCond(c, 'frightened')) || (vs === 'charm' && CL.immuneCond(c, 'charmed')) || (vs === 'poison' && CL.immuneCond(c, 'poisoned'))) return { kind: 'save', abil: o.abil, dice: [20], die: 20, adv: 0, mod: 0, total: 99, dc: o.dc, success: true, nat20: false, nat1: false, label: 'Спасбросок: ' + R.ABIL_RU[o.abil] + ' (иммунитет)' };
  if ((rd.saveAdv || []).indexOf(vs) >= 0 && !(vs === 'poison' && R.RACES[c.race] && (R.RACES[c.race].resist || []).indexOf('яд') >= 0 && c.subrace === R.RACES[c.race].def)) A.push(1);
  if (o.abil === 'dex' && CL.lv(c, 'barbarian') >= 2 && !E.hasCond(c, 'blinded')) A.push(1);
  if (o.abil === 'str' && CL.raging(c)) A.push(1);
  if (rd.cunning && ['int', 'wis', 'cha'].indexOf(o.abil) >= 0) A.push(1);
  if ((vs === 'fear' || vs === 'charm') && CL.has(c, 'bitter_ash')) A.push(1); if ((vs === 'disease' || vs === 'poison') && CL.has(c, 'hardened')) A.push(1); if (vs === 'fear' && (CL.has(c, 'unbroken') || CL.hunterOpt(c, 7) === 'steel_will' || CL.has(c, 'cold_blood'))) A.push(1); if (CL.has(c, 'seal_saves') && ['int', 'wis', 'cha'].indexOf(o.abil) >= 0) A.push(1);
  o.adv = E.netAdv(A);
  var r = _save(c, o);
  if (!r.success && CL.inCombat) {
    if (c.res.indomitable > 0) { c.res.indomitable--; var r2 = _save(c, o); r2.label += ' (Несгибаемый: переброс)'; r = r2; }
    else if (CL.has(c, 'diamond') && c.res.ki > 0) { c.res.ki--; var r3 = _save(c, o); r3.label += ' (Алмазная душа: переброс за 1 ци)'; r = r3; }
    else if (c.res.darkLuck > 0 && r.dc - r.total <= 6) { c.res.darkLuck--; var k10 = G.d(10); r.total += k10; r.mod += k10; r.success = r.total >= r.dc; r.label += ' (Удача тёмного +' + k10 + ')'; }
  }
  if (c.effects && c.effects.insp && !r.success && r.dc - r.total <= c.effects.insp) { var id = G.d(c.effects.insp); r.total += id; r.mod += id; r.success = r.total >= r.dc; r.label += ' (вдохновение +' + id + ')'; c.effects.insp = 0; }
  return r;
};
var _check = E.check;
E.check = function (c, o) { o = Object.assign({}, o); var abil = o.skill && R.SKILLS[o.skill] ? R.SKILLS[o.skill][1] : (o.abil || 'str'); if (abil === 'str' && CL.raging(c)) o.adv = E.netAdv([o.adv || 0, 1]);
  var r = _check(c, o);
  if (abil === 'str' && CL.has(c, 'indom_might') && r.total < c.abil.str) { r.total = c.abil.str; r.success = r.total >= r.dc; }
  return r; };
var _damage = E.damage;
E.damage = function (c, amt, type, log) {
  var before = c.hp, wasDown = before <= 0; var res = _damage(c, amt, type, log);
  if (!wasDown && c.hp <= 0 && !c.dead) CL.onDrop(c, log);
  if (c.shape) { /* shape handled in combat module */ }
  return res;
};
CL.onDrop = function (c, log) {
  var say = function (s) { if (log) log.push(s); }, set = function (h, s) { c.hp = h; c.deathSaves = { s: 0, f: 0 }; say(s); return true; };
  if (CL.raging(c) && CL.lv(c, 'barbarian') >= 11) { c.effects.rrDC = (c.effects.rrDC || 10); var sv = _save(c, { abil: 'con', dc: c.effects.rrDC }); c.effects.rrDC += 5; if (sv.success) return set(1, 'Непреклонная ярость: ты остаёшься на ногах (спасбросок ' + sv.total + ').'); }
  if (c.res.lastVerse > 0) { c.res.lastVerse = 0; return set(G.d(CL.inspDie(c)) + CL.lv(c, 'bard'), 'Последний куплет: ты поднимаешься с песней на губах.'); }
  if (c.res.threshold > 0) { c.res.threshold = 0; c.temp = Math.max(c.temp, CL.lv(c, 'cleric')); return set(1, 'Тихая Мать не пускает тебя за порог.'); }
  if (c.res.cycle > 0) { c.res.cycle = 0; return set(CL.lv(c, 'druid'), 'Круговорот: гниль отдаёт тебе свою силу.'); }
  if (c.res.rebirth > 0) { c.res.rebirth = 0; return set(Math.max(1, Math.floor(c.hpMax / 2)), 'Ты рассыпаешься пеплом и вороньим граем — и собираешься снова.'); }
  if (c.res.innerLight > 0) { c.res.innerLight = 0; return set(1, 'Свет в груди не гаснет.'); }
  return false;
};
// ---- summary / names ----
var _summary = E.summary;
E.summary = function (c) { var s = _summary(c); s.race = CL.raceName(c); s.cls = CL.label(c); var sl = CL.subLabel(c); if (sl) s.sub = sl; return s; };
if (G.GN) { var _gcls = G.GN.cls; var FEM = { barbarian: 'Варварка', bard: 'Бард', druid: 'Друидка', monk: 'Монахиня', paladin: 'Паладин', sorcerer: 'Чародейка' };
  G.GN.cls = function (c) { var one = function (k) { if (k === c.cls) { var n0 = _gcls(c); if (n0 !== R.CLASSES[k].name || G.GN.of(c) !== 'f') return n0; } return G.GN.of(c) === 'f' ? (FEM[k] || { fighter: 'Воительница', rogue: 'Плутовка', wizard: 'Волшебница', cleric: 'Жрица', ranger: 'Следопыт', warlock: 'Колдунья' }[k] || R.CLASSES[k].name) : R.CLASSES[k].name; };
    var ls = c.classes ? CL.list(c) : [c.cls]; return ls.map(one).join('/'); }; }
})();

// a3_combat: turn-based text combat. Engine-owned; the DM only starts it ([COMBAT]) and narrates the outcome.
G.C = {};
G.C.start = function (st, keys, opts) {
  opts = opts || {}; var c = st.pc, R = G.R, enemies = []; if (G.SK) G.SK.clock++;
  keys.slice(0, 6).forEach(function (k, i) {
    var m = Object.prototype.hasOwnProperty.call(R.MONSTERS, k) ? R.MONSTERS[k] : null; if (!m) return; var hp = Math.max(1, G.roll(m.hp).total);
    if (m.boss) hp = 12 + 9 * c.lvl + G.d(8); // solo-hero scaling: bosses are tuned to the hero level (v0.6.1: retuned for zone combat, where casters pay for fighting in melee)
    var same = keys.filter(function (x) { return x === k; }).length > 1;
    enemies.push({ id: i, key: k, name: m.name + (same ? ' ' + 'АБВГДЕ'[i] : ''), hp: hp, max: hp, ac: m.ac, cond: [], fled: false, dead: false, marked: false, hex: false });
  });
  if (!enemies.length) return null;
  var pInit = G.E.d20(c, 0).die + G.E.abilMod(c, 'dex'), eInit = G.d(20) + Math.max.apply(null, enemies.map(function (e) { return R.MONSTERS[e.key].dex || 0; }));
  var cb = { enemies: enemies, round: 1, playerFirst: pInit >= eInit || !!opts.ambush, pInit: pInit, eInit: eInit, log: [], over: false, result: null, xp: 0, bonusUsed: false, actionUsed: false, hidden: !!opts.ambush, firstRound: true, surge: false, sneakUsed: false, attacksLeft: G.E.attacksPerTurn(c), why: opts.why || '', loot: [] };
  st.combat = cb;
  cb.log.push({ t: 'sys', s: 'Инициатива: ты ' + pInit + ' против ' + eInit + '. ' + (cb.playerFirst ? 'Ты действуешь первым.' : 'Враги быстрее.') });
  if (!cb.playerFirst) G.C.enemyTurn(st);
  return cb;
};
G.C.alive = function (cb) { return cb.enemies.filter(function (e) { return !e.dead && !e.fled; }); };
G.C.enemyMod = function (e, abil) { var m = G.R.MONSTERS[e.key]; if (abil === 'dex') return m.dex || 0; if (abil === 'wis' && m.undead) return 0; return Math.floor((m.cr || 0) / 2) + (abil === 'con' ? 1 : 0); };
G.C.log = function (cb, t, s, roll) { cb.log.push({ t: t, s: s, roll: roll || null }); };
G.C.hitEnemy = function (st, e, amt, type, src) {
  var m = G.R.MONSTERS[e.key], cb = st.combat; if (m.vuln && m.vuln.indexOf(type) >= 0) amt *= 2;
  if (m.undead && type === 'яд') amt = 0;
  e.hp -= amt;
  if (e.hp <= 0 && m.fort && type !== 'излучение' && amt < 15 && !e.fortUsed) { var sv = G.d(20) + 3; if (sv >= 5 + amt) { e.hp = 1; e.fortUsed = true; G.C.log(cb, 'enemy', e.name + ' падает — и снова поднимается, хрустя костями (стойкость нежити).'); return amt; } }
  if (e.hp <= 0) { e.hp = 0; e.dead = true; cb.xp += m.xp; G.C.log(cb, 'kill', e.name + ' повержен' + (m.boss ? ' — и мир на миг становится тише.' : '.'));
    if (G.CL.has(st.pc, 'dark_bless')) { var t = G.E.abilMod(st.pc, 'cha') + G.CL.lv(st.pc, 'warlock'); if (t > st.pc.temp) { st.pc.temp = t; G.C.log(cb, 'sys', 'Тёмное благословение: ' + t + ' временных хитов.'); } } }
  else if (m.summon && !e.summoned && e.hp < e.max / 2) { e.summoned = true; var k = m.summon; for (var i = 0; i < 1; i++) cb.enemies.push({ id: cb.enemies.length, key: k, name: G.R.MONSTERS[k].name + ' (призван)', hp: G.roll(G.R.MONSTERS[k].hp).total, max: 10, ac: G.R.MONSTERS[k].ac, cond: [], fled: false, dead: false }); G.C.log(cb, 'enemy', e.name + ' воет — из темноты выходят новые фигуры!'); }
  return amt;
};
G.C.targetOk = function (cb, idx) { var e = cb.enemies[idx]; return e && !e.dead && !e.fled ? e : G.C.alive(cb)[0]; };
G.C.advFor = function (st, e, ranged) {
  var c = st.pc, cb = st.combat, a = [];
  if (cb.hidden) a.push(1); if (e.marked) a.push(1);
  if (e.cond.indexOf('prone') >= 0) a.push(ranged ? -1 : 1);
  if (e.cond.indexOf('paralyzed') >= 0 || e.cond.indexOf('asleep') >= 0) a.push(1);
  if (G.E.hasCond(c, 'poisoned') || G.E.hasCond(c, 'frightened') || G.E.hasCond(c, 'prone')) a.push(-1);
  return G.E.netAdv(a);
};
// weapon attack. returns array of roll events
G.C.attack = function (st, idx, wIdx) {
  var c = st.pc, cb = st.combat, ws = G.E.weapons(c), w = (wIdx && typeof wIdx === 'object') ? wIdx : (ws[wIdx || 0] || G.E.equipped(c, 'weapon')), s = G.E.weaponStats(c, w), rolls = [];
  var n = cb.attacksLeft || 1;
  for (var k = 0; k < n; k++) {
    var e = G.C.targetOk(cb, idx); if (!e) break;
    var adv = G.C.advFor(st, e, s.ranged), r = G.E.d20(c, adv), bless = c.effects.bless ? G.d(4) : 0, ab2 = G.CL.atkBonus(st, e, s, r), tot = r.die + s.hit + bless + ab2;
    var crit = r.die >= G.E.critRange(c, e), hit = r.die !== 1 && (crit || tot >= e.ac); if (!hit && G.CL.stroke(st)) hit = true; if (hit && !crit && G.ZN && G.ZN.autoCrit(st, e)) crit = true; if (hit && G.ZN) hit = G.ZN.enemyParry(st, e, tot, crit, false);
    var ev = { kind: 'attack', label: 'Атака: ' + s.name + ' → ' + e.name, dice: r.dice, die: r.die, adv: r.adv, mod: s.hit + bless + ab2, total: tot, dc: e.ac, success: hit, crit: crit, nat1: r.die === 1 };
    rolls.push(ev);
    if (hit) {
      var dmg = G.roll(s.dice, crit).total + s.mod, parts = []; dmg += G.CL.onHit(st, e, s, crit, parts, w);
      if (crit && c.race === 'halforc' && G.R.RACES.halforc.savage) dmg += G.roll(s.dice.replace(/^\d+/, '1')).total;
      if (G.CL.lv(c, 'rogue') && G.CL.sneakOk(cb, c) && (s.ranged || ((G.R.ITEMS[(w || {}).id] || { props: [] }).props || []).indexOf('finesse') >= 0) && (adv > 0 || cb.firstRound && cb.playerFirst || e.cond.indexOf('prone') >= 0)) { var sa = G.roll(G.CL.sneakDice(c) + 'd6', crit).total; dmg += sa; if (cb.sneakUsed) cb.sneak2 = true; cb.sneakUsed = true; parts.push('скрытая атака +' + sa); }
      if (e.hex) { var hx = G.roll('1d6', crit).total; dmg += hx; parts.push('метка +' + hx); }
      if (G.CL.hunterOpt(c, 3) === 'colossus' && e.hp < e.max && !cb.colossus) { var cs = G.roll('1d8', crit).total; dmg += cs; cb.colossus = true; parts.push('убийца колоссов +' + cs); }
      dmg = Math.max(1, dmg);
      if (G.R.MONSTERS[e.key].undead && e.key === 'wight' && !s.silver && !w) dmg = Math.floor(dmg / 2);
      var dealt = G.C.hitEnemy(st, e, dmg, s.type);
      ev.dmg = dealt; G.C.log(cb, 'hit', (crit ? 'КРИТ! ' : '') + s.name + ' — ' + e.name + ': ' + dealt + ' урона (' + s.type + ')' + (parts.length ? ' [' + parts.join(', ') + ']' : '') + '.', ev);
    } else G.C.log(cb, 'miss', s.name + ' — промах по ' + e.name + '.', ev);
    if (!G.C.alive(cb).length) break;
  }
  cb.hidden = false; cb.actionUsed = true; return rolls;
};
G.C.canCast = function (c, id) { var sp = G.R.SPELLS[id]; if (!sp) return false; if (sp.align && !G.AL.fits(c.al, sp.align)) return false; if (sp.lvl === 0) return true; if (sp.lvl >= 6 && c.cls === 'warlock') return !!(c.res.arc && c.res.arc[sp.lvl]); return G.C.slotFor(c, sp.lvl) >= 0; };
G.C.slotFor = function (c, lvl) { for (var i = lvl - 1; i < c.slots.length; i++) if (c.slots[i] > 0) return i; return -1; };
G.C.cast = function (st, id, idx) {
  var c = st.pc, cb = st.combat, sp = G.R.SPELLS[id], rolls = [], R = G.R; if (!sp) return rolls;
  if (sp.align && !G.AL.fits(c.al, sp.align)) { G.C.log(cb, 'sys', sp.name + ': сила не отзывается на твою душу.'); return rolls; }
  var arc = sp.lvl >= 6 && G.CL.spellCls(c, id) === 'warlock';
  var pactUse = !arc && sp.lvl && G.CL.usePact(c, id); var slot = arc ? sp.lvl - 1 : pactUse ? c.pact.lvl - 1 : sp.lvl ? G.C.slotFor(c, sp.lvl) : -1; if (arc && !(c.res.arc && c.res.arc[sp.lvl])) { G.C.log(cb, 'sys', 'Арканум уже потрачен до долгого отдыха.'); return rolls; } if (!arc && sp.lvl && slot < 0) { G.C.log(cb, 'sys', 'Нет свободных ячеек.'); return rolls; }
  if (arc) c.res.arc[sp.lvl] = 0; else if (pactUse) c.pact.cur--; else if (sp.lvl) c.slots[slot]--; var up = sp.lvl ? slot + 1 - sp.lvl : 0, scale = sp.scale ? G.E.cantripScale(c) : 1;
  var name = sp.name; if (sp.conc) c.conc = id;
  var e = G.C.targetOk(cb, idx), atk = G.E.spellAtk(c, G.CL.spellCls(c, id)), dc = G.E.spellDC(c, G.CL.spellCls(c, id));
  var dmgExpr = function (base) { var p = G.parseDice(base); if (!p) return base; return (p.n * scale + (sp.lvl ? up : 0)) + 'd' + p.sides + (p.mod ? G.sgn(p.mod) : ''); };
  if (sp.t === 'attack' && e) {
    var shots = sp.rays ? sp.rays + up : (sp.beams ? G.E.cantripScale(c) : 1);
    for (var k = 0; k < shots; k++) {
      e = G.C.targetOk(cb, idx); if (!e) break;
      var adv = G.C.advFor(st, e, !sp.melee), r = G.E.d20(c, adv), tot = r.die + atk, crit = r.die === 20, hit = r.die !== 1 && (crit || tot >= e.ac); if (hit && !crit && sp.melee && G.ZN && G.ZN.autoCrit(st, e)) crit = true; if (hit && G.ZN) hit = G.ZN.enemyParry(st, e, tot, crit, true);
      var ev = { kind: 'attack', label: name + ' → ' + e.name, dice: r.dice, die: r.die, adv: r.adv, mod: atk, total: tot, dc: e.ac, success: hit, crit: crit }; rolls.push(ev);
      if (hit) { var d = G.roll(sp.beams ? sp.dmg : dmgExpr(sp.dmg), crit).total + (sp.beams && G.CL.hasInv(c, 'agonizing_blast') ? G.E.abilMod(c, 'cha') : 0) + (e.hex ? G.roll('1d6', crit).total : 0);
        if (sp.fx === 'marked') e.marked = true; var dealt = G.C.hitEnemy(st, e, Math.max(1, d), sp.type); G.C.log(cb, 'hit', (crit ? 'КРИТ! ' : '') + name + ' — ' + e.name + ': ' + dealt + ' (' + sp.type + ').', ev); }
      else G.C.log(cb, 'miss', name + ' — мимо ' + e.name + '.', ev);
    }
  } else if (sp.t === 'auto' && e) {
    var darts = (sp.darts || 1) + up;
    for (var j = 0; j < darts; j++) { e = G.C.targetOk(cb, idx); if (!e) break; var dd = G.roll(sp.dmg).total; G.C.hitEnemy(st, e, dd, sp.type); G.C.log(cb, 'hit', name + ': ' + e.name + ' получает ' + dd + '.'); }
  } else if (sp.t === 'save') {
    var targets = sp.aoe ? (G.ZN ? G.ZN.aoeTargets(st, sp, e, id) : G.C.alive(cb).slice(0, sp.aoe)) : (e ? [e] : []);
    var base = G.roll(dmgExpr(sp.dmg)).total + (G.CL.has(c, 'emp_evoc') ? Math.max(0, G.E.abilMod(c, 'int')) : 0);
    targets.forEach(function (t) { var sv = G.d(20) + G.C.enemyMod(t, sp.save), ok = sv >= dc && !(G.ZN && G.ZN.autoFailE(t, sp.save)), d = ok ? (sp.half ? Math.floor(base / 2) : 0) : base;
      if (id === 'sacred_flame') d = ok ? 0 : base;
      var dealt = d ? G.C.hitEnemy(st, t, d, sp.type) : 0; G.C.log(cb, ok ? 'miss' : 'hit', name + ': ' + t.name + ' ' + (ok ? 'спасается (' + sv + ' против СЛ ' + dc + ')' : 'не спасается (' + sv + ' против СЛ ' + dc + ')') + (dealt ? ', урон ' + dealt : '') + '.'); });
  } else if (sp.t === 'heal') {
    if (sp.cure) { var cured = c.cond.filter(function (k) { return ['poisoned', 'blinded', 'paralyzed', 'plague'].indexOf(k) >= 0; }); cured.forEach(function (k) { G.E.delCond(c, k); }); G.C.log(cb, 'heal', name + ': сняты состояния: ' + (cured.map(function (k) { return R.CONDITIONS[k]; }).join(', ') || 'нечего снимать') + '.'); }
    else { var h = G.CL.healRoll(c, dmgExpr(sp.heal)) + G.E.abilMod(c, G.CL.castAbilFor(c, id)) + (G.CL.has(c, 'disciple') && G.AL.faithOk(c) ? 2 + sp.lvl + up : 0); var got = G.E.heal(c, h); G.C.log(cb, 'heal', name + ': +' + got + ' хитов.'); }
  } else if (sp.t === 'buff') {
    if (sp.fx === 'shield') c.effects.shield = 1; if (sp.fx === 'mage_armor') c.effects.mage_armor = 1; if (sp.fx === 'bless') c.effects.bless = 1;
    if (sp.fx === 'hex' && e) { e.hex = true; } if (sp.fx === 'agathys') { c.temp = Math.max(c.temp, 5 * (1 + up)); c.effects.agathys = 5 * (1 + up); }
    if (sp.fx === 'spirit_weapon') c.effects.spiritWeapon = 1 + up; if (sp.fx === 'guardians') c.effects.guardians = 3 + up;
    G.C.log(cb, 'sys', name + (sp.fx === 'hex' && e ? ': ' + e.name + ' помечен.' : ' — сотворено.'));
  } else if (sp.t === 'control') {
    if (sp.fx === 'sleep') { var pool = G.roll('5d8').total + 2 * up; G.C.alive(cb).sort(function (a, b) { return a.hp - b.hp; }).forEach(function (t) { var m = R.MONSTERS[t.key]; if (m.undead || t.hp > pool) return; pool -= t.hp; t.cond.push('asleep'); G.C.log(cb, 'hit', t.name + ' засыпает.'); }); }
    if (sp.fx === 'paralyzed' && e && sp.nosave) { if (e.hp <= sp.nosave && !R.MONSTERS[e.key].boss) { e.cond.push('paralyzed'); G.C.log(cb, 'hit', e.name + ' оглушён словом силы.'); } else G.C.log(cb, 'miss', e.name + ' слишком силён для слова силы.'); }
    else if (sp.fx === 'paralyzed' && e) { var m2 = R.MONSTERS[e.key]; if (!sp.any && (m2.undead || m2.beast)) G.C.log(cb, 'miss', name + ' не действует на ' + e.name + '.'); else { var sv2 = G.d(20) + G.C.enemyMod(e, 'wis'); if (sv2 < dc) { e.cond.push('paralyzed'); G.C.log(cb, 'hit', e.name + ' застывает, парализован (' + sv2 + ' против СЛ ' + dc + ').'); } else G.C.log(cb, 'miss', e.name + ' стряхивает чары (' + sv2 + ').'); } }
  } else if (sp.t === 'pwk' && e) { if (e.hp <= 100 && !R.MONSTERS[e.key].boss) { G.C.hitEnemy(st, e, e.hp, 'психическая'); G.C.log(cb, 'kill', name + ': ' + e.name + ' падает замертво.'); } else { var pd = G.roll('10d10').total; G.C.hitEnemy(st, e, pd, 'психическая'); G.C.log(cb, 'hit', name + ': ' + e.name + ' выдерживает слово, но получает ' + pd + '.'); }
  } else if (sp.fx === 'flee') { return G.C.flee(st, true); }
  else G.C.log(cb, 'sys', name + ' — эффект без последствий в бою.');
  if (!sp.bonus) { cb.actionUsed = true; } else cb.bonusUsed = true;
  cb.hidden = false; return rolls;
};
G.C.useItem = function (st, invIdx, idx) {
  var c = st.pc, cb = st.combat, it = c.inv[invIdx]; if (!it) return [];
  var d = G.R.ITEMS[it.id]; if (!d) return [];
  if (d.charges) { var tx = G.IS.useCharge(c, it); if (tx) G.C.log(cb, 'heal', tx + '.'); else G.C.log(cb, 'miss', d.name + ': зарядов нет.'); }
  else if (d.kind === 'potion') { var h = d.heal ? G.roll(d.heal).total : 0; if (h) G.E.heal(c, h); if (d.cures) G.E.delCond(c, d.cures); G.E.removeItem(c, it.id, 1); G.C.log(cb, 'heal', 'Ты пьёшь: ' + d.name + (h ? ' (+' + h + ' хитов)' : '') + '.'); }
  else if (d.kind === 'throw') { var e = G.C.targetOk(cb, idx); var r = G.E.d20(c, 0), tot = r.die + G.E.abilMod(c, 'dex') + G.E.profB(c), hit = tot >= e.ac && r.die !== 1; G.E.removeItem(c, it.id, 1);
    var ev = { kind: 'attack', label: d.name + ' → ' + e.name, dice: r.dice, die: r.die, mod: tot - r.die, total: tot, dc: e.ac, success: hit };
    if (hit) { var dmg = (d.vsUndead && !G.R.MONSTERS[e.key].undead) ? 0 : G.roll(d.dmg).total; G.C.hitEnemy(st, e, dmg, d.type); G.C.log(cb, 'hit', d.name + ' разбивается о ' + e.name + ': ' + dmg + ' урона.', ev); } else G.C.log(cb, 'miss', d.name + ' пролетает мимо.', ev);
    cb.actionUsed = true; return [ev]; }
  cb.actionUsed = true; return [];
};
G.C.feature = function (st, f, idx) {
  var c = st.pc, cb = st.combat, rolls = [];
  if (f === 'secondWind' && c.res.secondWind) { var h = G.d(10) + G.CL.lv(c, 'fighter'); G.E.heal(c, h); c.res.secondWind--; cb.bonusUsed = true; G.C.log(cb, 'heal', 'Второе дыхание: +' + h + ' хитов.'); }
  else if (f === 'actionSurge' && c.res.actionSurge) { c.res.actionSurge = 0; cb.actionUsed = false; cb.attacksLeft = G.E.attacksPerTurn(c); G.C.log(cb, 'sys', 'Всплеск действий! Ещё одно действие.'); }
  else if (f === 'turnUndead' && c.res.channel) { c.res.channel--; var dc = G.E.spellDC(c, 'cleric'); G.C.alive(cb).forEach(function (e) { var m = G.R.MONSTERS[e.key]; if (!m.undead) return; var sv = G.d(20) + G.C.enemyMod(e, 'wis'); if (sv < dc) { if (m.cr <= G.CL.destroyCR(c)) { e.dead = true; e.hp = 0; cb.xp += m.xp; G.C.log(cb, 'kill', e.name + ' рассыпается прахом от света символа.'); } else { e.fled = true; cb.xp += Math.floor(m.xp / 2); G.C.log(cb, 'hit', e.name + ' в ужасе бежит от священного знака.'); } } else G.C.log(cb, 'miss', e.name + ' выдерживает свет (' + sv + ').'); }); cb.actionUsed = true; }
  else if (f === 'hide') { var chk = G.E.check(c, { skill: 'stealth', dc: 10 + Math.max.apply(null, G.C.alive(cb).map(function (e) { return G.R.MONSTERS[e.key].cr >= 1 ? 3 : 1; })) }); rolls.push(chk); if (chk.success) { cb.hidden = true; G.C.log(cb, 'sys', 'Ты растворяешься в тенях — следующая атака с преимуществом.', chk); } else G.C.log(cb, 'miss', 'Спрятаться не вышло.', chk); cb.bonusUsed = true; }
  else if (f === 'dodge') { c.effects.dodge = 1; cb.actionUsed = true; G.C.log(cb, 'sys', 'Уклонение: ты уходишь в глухую оборону.'); }
  return rolls;
};
G.C.flee = function (st, magic) {
  var c = st.pc, cb = st.combat, rolls = [];
  if (!magic) { var dc = 10 + Math.max.apply(null, G.C.alive(cb).map(function (e) { return G.R.MONSTERS[e.key].dex || 0; })) + (G.C.alive(cb).length > 2 ? 2 : 0);
    var sk = G.E.skillMod(c, 'acrobatics') >= G.E.skillMod(c, 'athletics') ? 'acrobatics' : 'athletics', chk = G.E.check(c, { skill: sk, dc: dc }); rolls.push(chk);
    if (!chk.success) { G.C.log(cb, 'miss', 'Бежать не вышло — путь отрезан.', chk); cb.actionUsed = true; return rolls; }
    G.C.log(cb, 'sys', 'Ты вырываешься и бежишь.', chk);
  } else G.C.log(cb, 'sys', 'Магия уносит тебя прочь.');
  cb.over = true; cb.result = 'fled'; return rolls;
};
G.C.talk = function (st, skill) {
  var c = st.pc, cb = st.combat, al = G.C.alive(cb), rolls = [];
  var talkers = al.filter(function (e) { return G.R.MONSTERS[e.key].talk; });
  if (!talkers.length) { G.C.log(cb, 'miss', 'С этими не договориться: в их глазах нет ничего, кроме голода.'); cb.actionUsed = true; return rolls; }
  var hurt = al.reduce(function (a, e) { return a + e.hp / e.max; }, 0) / al.length, boss = al.some(function (e) { return G.R.MONSTERS[e.key].boss; });
  var dc = Math.round(12 + 6 * hurt + (al.length - 1) + (boss ? 5 : 0) - (al.length < cb.enemies.length ? 2 : 0));
  var chk = G.E.check(c, { skill: skill || 'persuasion', dc: dc }); rolls.push(chk);
  if (chk.success && !al.some(function (e) { return !G.R.MONSTERS[e.key].talk; })) { cb.over = true; cb.result = 'talked'; cb.xp += al.reduce(function (a, e) { return a + G.R.MONSTERS[e.key].xp; }, 0); G.C.log(cb, 'sys', 'Слова находят цель: враги опускают оружие.', chk); }
  else if (chk.success) { talkers.forEach(function (e) { e.fled = true; cb.xp += Math.floor(G.R.MONSTERS[e.key].xp / 2); }); G.C.log(cb, 'sys', 'Разумные враги отступают, но безмозглые твари продолжают лезть.', chk); }
  else G.C.log(cb, 'miss', 'Твои слова тонут в рёве.', chk);
  cb.actionUsed = true; return rolls;
};
G.C.morale = function (st) {
  var cb = st.combat, al = G.C.alive(cb), lost = cb.enemies.length - al.length;
  al.forEach(function (e) { var m = G.R.MONSTERS[e.key]; if (!m.morale || m.boss) return; if (e.hp < e.max * m.morale || lost > cb.enemies.length / 2) { var sv = G.d(20) + G.C.enemyMod(e, 'wis'); if (sv < 10) { e.fled = true; cb.xp += Math.floor(m.xp / 2); G.C.log(cb, 'sys', e.name + ' ломается и бежит, бросив оружие.'); } } });
};
G.C.endPlayerTurn = function (st) {
  var cb = st.combat; if (cb.over) return; var c = st.pc; G.CL.endTurn(st); if (G.C.checkEnd(st)) return;
  if (c.effects.spiritWeapon) { var e = G.C.alive(cb)[0]; if (e) { var r = G.E.d20(c, 0), tot = r.die + G.E.spellAtk(c); if (tot >= e.ac) { var d = G.roll('1d8').total + G.E.abilMod(c, 'wis'); G.C.hitEnemy(st, e, d, 'силовое поле'); G.C.log(cb, 'hit', 'Божественное оружие бьёт ' + e.name + ': ' + d + '.'); } } }
  if (c.effects.guardians) G.C.alive(cb).filter(function (e) { return !G.ZN || G.ZN.z(e) === 0; }).forEach(function (e) { var sv = G.d(20) + G.C.enemyMod(e, 'wis'), d = G.roll('3d8').total; d = sv >= G.E.spellDC(c) ? Math.floor(d / 2) : d; G.C.hitEnemy(st, e, d, 'излучение'); G.C.log(cb, 'hit', 'Духовные стражи жгут ' + e.name + ': ' + d + '.'); });
  G.C.morale(st);
  if (G.C.checkEnd(st)) return;
  G.C.enemyTurn(st);
};
G.C.enemyTurn = function (st) {
  var c = st.pc, cb = st.combat, R = G.R;
  G.C.alive(cb).forEach(function (e) {
    if (cb.over || c.dead) return; var m = R.MONSTERS[e.key];
    if (e.cond.indexOf('asleep') >= 0) { G.C.log(cb, 'enemy', e.name + ' спит.'); return; }
    if (e.cond.indexOf('paralyzed') >= 0) { var sv = G.d(20) + G.C.enemyMod(e, 'wis'); if (sv >= G.E.spellDC(c)) { e.cond.splice(e.cond.indexOf('paralyzed'), 1); G.C.log(cb, 'enemy', e.name + ' сбрасывает оцепенение.'); } else { G.C.log(cb, 'enemy', e.name + ' парализован.'); } return; }
    if (G.CL.enemySkip(st, e)) return;
    if (e.cond.indexOf('prone') >= 0) { e.cond.splice(e.cond.indexOf('prone'), 1); G.C.log(cb, 'enemy', e.name + ' поднимается.'); return; }
    if (c.hp <= 0) { if (m.talk && !m.boss) return; if (G.rng() < 0.5) { c.deathSaves.f += 1; G.C.log(cb, 'enemy', e.name + ' бьёт лежащего тебя.'); if (c.deathSaves.f >= 3) c.dead = true; } return; }
    if (m.breath && !e.breathUsed && (cb.round % 3 === 2 || G.d(6) >= 5)) { e.breathUsed = cb.round; var s = G.E.save(c, { abil: m.breath.save, dc: 11 + Math.floor(c.lvl / 2), vs: 'poison' }), d = G.roll(c.lvl >= 11 && m.breath.dmg ? m.breath.dmg : Math.min(5, c.lvl) + 'd6').total; d = G.CL.evade(c, m.breath.save, s.success, s.success ? Math.floor(d / 2) : d, d); var got = G.E.damage(c, d, m.breath.type, []); G.C.log(cb, 'enemy', e.name + ': ' + m.breath.name + '! ' + got + ' урона.', s); return; }
    if (m.breath && e.breathUsed && cb.round - e.breathUsed >= 3 && G.d(6) >= 6) e.breathUsed = 0;
    var nAtk = m.boss ? (cb.round % 2 === 0 && c.lvl >= 3 ? 2 : 1) : (m.n || 1); if (e.cond.indexOf('slowed') >= 0) nAtk = 1;
    for (var k = 0; k < nAtk; k++) {
      var a = m.atk[(k + (m.boss ? cb.round : 0)) % m.atk.length]; if (c.hp <= 0) break;
      if (m.boss) { a = a.slice(); if (a[1]) a[1] = 1 + c.lvl; a[2] = c.lvl <= 2 ? '1d8+1' : c.lvl <= 4 ? '1d8+2' : c.lvl <= 8 ? '2d6+2' : Math.floor(c.lvl / 3) + 'd8+' + Math.floor(c.lvl / 2); if (a[4] && a[4].indexOf('save:') === 0) a[4] = 'save:' + a[4].split(':')[1] + ':' + (11 + Math.floor(c.lvl / 2)); }
      if (a[4] && a[4].indexOf('save:') === 0) { var sp = a[4].split(':'), sv2 = G.E.save(c, { abil: sp[1], dc: Number(sp[2]) }), dd = sv2.success ? 0 : G.roll(a[2]).total; if (dd) G.E.damage(c, dd, a[3], []); G.C.log(cb, sv2.success ? 'enemy' : 'hurt', e.name + ' — ' + a[0] + (sv2.success ? ': ты выдерживаешь.' : ': ' + dd + ' урона.'), sv2); continue; }
      var advs = []; if (c.effects.dodge) advs.push(-1); if (G.E.hasCond(c, 'prone')) advs.push(1); if (cb.hidden) advs.push(-1); G.CL.enemyAdv(st, e, advs);
      var r = G.E.d20(null, G.E.netAdv(advs)), tot = r.die + a[1] + G.CL.enemyAtkMod(st, e), ac = G.E.ac(c) + G.CL.acVs(st, e), crit = r.die === 20, hit = r.die !== 1 && (crit || tot >= ac); if (hit) hit = G.CL.reactDefense(st, e, tot, ac, crit, a[1]);
      if (hit && c.effects.agathys && c.temp > 0) { G.C.hitEnemy(st, e, c.effects.agathys, 'холод'); }
      if (hit) { var dmg = G.roll(a[2], crit).total; dmg = G.CL.reduceHit(st, e, a, dmg);
        var taken = G.E.damage(c, dmg, a[3], cb.log); G.C.log(cb, 'hurt', (crit ? 'КРИТ! ' : '') + e.name + ' — ' + a[0] + ': ' + taken + ' урона (' + tot + ' против КД ' + ac + ').'); G.CL.afterHitMe(st, e, taken);
        if (a[4] === 'prone' && G.E.save(c, { abil: 'str', dc: 11 }).success === false) { G.E.addCond(c, 'prone'); G.C.log(cb, 'hurt', 'Тебя сбивают с ног.'); }
        if (a[4] === 'disease' && !G.E.hasCond(c, 'plague') && !G.CL.immuneCond(c, 'plague')) { var ds = G.E.save(c, { abil: 'con', dc: 11, vs: 'disease' }); if (!ds.success) { G.E.addCond(c, 'plague'); G.C.log(cb, 'hurt', 'Под кожей расползается серая сыпь. Ты заражён.', ds); } }
        if (a[4] === 'paralyze10') { var ps = G.E.save(c, { abil: 'con', dc: 10 }); if (!ps.success && c.race !== 'elf') { G.E.addCond(c, 'paralyzed'); G.C.log(cb, 'hurt', 'Мышцы немеют — ты парализован до своего хода.', ps); } }
      } else G.C.log(cb, 'enemy', e.name + ' — ' + a[0] + ': промах (' + tot + ' против КД ' + ac + ').');
      if (c.hp <= 0 && !c.dead) G.C.log(cb, 'hurt', 'Ты падаешь. Мир сужается до звона в ушах.');
    }
  });
  if (c.dead) { cb.over = true; cb.result = 'dead'; G.C.log(cb, 'hurt', 'Тьма. Твой путь окончен.'); return; }
  cb.round++; cb.firstRound = false; cb.actionUsed = false; cb.bonusUsed = false; cb.sneakUsed = false; cb.colossus = false; cb.uncanny = false; cb.attacksLeft = G.E.attacksPerTurn(c);
  c.effects.shield = 0; c.effects.dodge = 0; G.E.delCond(c, 'paralyzed'); G.CL.roundReset(st);
  if (G.CL.has(c, 'survivor') && c.hp > 0 && c.hp < c.hpMax / 2) { var sv5 = G.E.heal(c, 5 + G.E.abilMod(c, 'con')); if (sv5) G.C.log(cb, 'heal', 'Выживший: +' + sv5 + ' хитов.'); }
  G.C.checkEnd(st);
};
G.C.playerDown = function (st) { return st.pc.hp <= 0 && !st.pc.dead; };
G.C.deathTurn = function (st) {
  var c = st.pc, cb = st.combat, r = G.E.deathSave(c); G.C.log(cb, r.success ? 'sys' : 'hurt', 'Спасбросок от смерти: ' + r.die + (r.revive ? ' — ты встаёшь с 1 хитом!' : '') + ' (успехи ' + c.deathSaves.s + ', провалы ' + c.deathSaves.f + ').', r);
  if (r.dead) { cb.over = true; cb.result = 'dead'; G.C.log(cb, 'hurt', 'Тьма. Твой путь окончен.'); return [r]; }
  if (r.stable) { cb.over = true; cb.result = 'defeat'; G.C.log(cb, 'sys', 'Ты стабилен — но бой проигран. Тебя оставляют лежать.'); return [r]; }
  if (!r.revive) G.C.enemyTurn(st);
  return [r];
};
G.C.checkEnd = function (st) {
  var cb = st.combat; if (cb.over) return true;
  if (!G.C.alive(cb).length) { cb.over = true; cb.result = cb.enemies.some(function (e) { return e.dead; }) ? 'victory' : 'routed'; G.C.log(cb, 'sys', 'Бой окончен.'); return true; }
  if (cb.round > 30) { cb.over = true; cb.result = 'fled'; return true; }
  return false;
};
// finalize: XP, rewards. returns summary string for the DM
G.C.finish = function (st) {
  var cb = st.combat, c = st.pc, ups = [];
  if (cb.result !== 'dead' && cb.result !== 'defeat' && cb.result !== 'fled') ups = G.E.addXP(c, cb.xp);
  c.conc = null; c.effects.bless = 0; c.effects.spiritWeapon = 0; c.effects.guardians = 0; c.effects.agathys = 0; G.E.delCond(c, 'prone');
  if (cb.result === 'defeat' && c.hp <= 0) c.hp = 1;
  var names = cb.enemies.map(function (e) { return e.name + (e.dead ? ' (убит)' : e.fled ? ' (бежал)' : ' (' + e.hp + '/' + e.max + ' хитов)'); }).join(', ');
  var res = { victory: 'ПОБЕДА', routed: 'враги обращены в бегство', talked: 'бой прекращён переговорами', fled: 'герой сбежал', defeat: 'герой повержен и оставлен на земле (жив, 1 хит)', dead: 'герой погиб' }[cb.result];
  var s = 'Итог боя (раундов: ' + cb.round + '): ' + res + '. Враги: ' + names + '. Хиты героя: ' + Math.max(0, c.hp) + '/' + c.hpMax + '. Получено опыта: ' + (ups && cb.result !== 'fled' && cb.result !== 'defeat' ? cb.xp : 0) + '.';
  if ((cb.result === 'victory' || cb.result === 'routed') && G.IS) { var lid = G.IS.loot(st, cb.enemies.filter(function (e) { return e.dead; })); if (lid) { s += ' Добыча: ' + G.R.ITEMS[lid].name + '.'; } }
  st.combat = null; st.lastCombat = { result: cb.result, summary: s, ups: ups };
  return { summary: s, result: cb.result, ups: ups, loot: st.lastCombat && /Добыча/.test(s) ? s.split('Добыча: ')[1] : null };
};

// a3y_typed (v0.5.2): combat is played by typing. Parses free-text commands into the existing combat engine calls.
G.C.stem = function (w) { w = String(w || '').toLowerCase().replace(/ё/g, 'е'); return w.length > 5 ? w.slice(0, w.length - 2) : w.length > 3 ? w.slice(0, w.length - 1) : w; };
G.C.words = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9]+/).filter(Boolean); };
// does the text mention this name (any word stem match, ignoring generic words)?
G.C.mentions = function (text, name, generic) {
  var tw = G.C.words(text).map(G.C.stem), nw = G.C.words(name).filter(function (w) { return w.length >= 3 && (!generic || generic.indexOf(w) < 0); }).map(G.C.stem);
  return nw.some(function (n) { return tw.some(function (t) { return t === n || (n.length >= 3 && t.indexOf(n) === 0) || (t.length >= 4 && n.indexOf(t) === 0); }); });
};
G.C.GENERIC = ['чумной', 'чумная', 'пепельный', 'доспех', 'маска', 'боевой', 'длинный', 'короткий', 'ручной', 'большое', 'зелье', 'лечения', 'круг'];
G.C.findTarget = function (st, text, dflt) {
  var cb = st.combat, al = G.C.alive(cb), best = null;
  al.forEach(function (e) { if (best === null && (G.C.mentions(text, e.name, G.C.GENERIC) || G.C.mentions(text, G.R.MONSTERS[e.key].name, G.C.GENERIC))) best = cb.enemies.indexOf(e); });
  if (best === null) { var o = String(text).toLowerCase().replace(/ё/g, 'е').match(/(?:^|\s)(перв|втор|трет|четверт)(?:ый|ой|ого|ому|ым|ом|ая|ую|ьего|ьему|ьим|ьей|ий|ья|ью|ье)(?=\s|$|[,.!?])/); if (o) { var k = { перв: 0, втор: 1, трет: 2, четверт: 3 }[o[1]]; if (cb.enemies[k] && al.indexOf(cb.enemies[k]) >= 0) best = k; } }
  if (best === null) { var m = String(text).match(/(?:цел[ьи]|номер|враг[а]?|№)\s*(\d)/i); if (m && cb.enemies[+m[1] - 1] && al.indexOf(cb.enemies[+m[1] - 1]) >= 0) best = +m[1] - 1; }
  if (best === null && typeof dflt === 'number' && cb.enemies[dflt] && al.indexOf(cb.enemies[dflt]) >= 0) best = dflt;
  if (best === null) best = cb.enemies.indexOf(al[0]);
  return best;
};
G.C.HELP = 'В бою пиши, что делаешь: «атакую мечом второго зомби», «кастую огненный шар», «пью зелье лечения», «прячусь», «уклоняюсь», «второе дыхание», «изгоняю нежить», «убеждаю их сдаться», «бегу», «конец хода».';
// returns { rolls: [...], acted: bool }
G.C.typed = function (st, text, dflt) {
  var c = st.pc, cb = st.combat, t = String(text || '').toLowerCase().replace(/ё/g, 'е'), rolls = [], tgt = G.C.findTarget(st, text, dflt);
  var say = function (s) { G.C.log(cb, 'sys', s); };
  if (G.C.playerDown(st)) return { rolls: G.C.deathTurn(st), acted: true };
  if (/(^|\s)(помощ|команды|что (я )?могу|\?)(\s|$|[?!.])/.test(t) && t.length < 30) { say(G.C.HELP); return { rolls: [], acted: false }; }
  if (/(конец хода|заканчива\S* ход|заверш\S* ход|пропуска\S* ход|жду|выжида)/.test(t)) { cb.actionUsed = true; cb.bonusUsed = true; say('Ты выжидаешь.'); return { rolls: [], acted: true }; }
  // bonus-action features first (they don't spend the action)
  if (/второе дыхание|перевести дух|собираюсь с силами/.test(t) && c.cls === 'fighter') { if (!c.res.secondWind) { say('Второе дыхание уже потрачено до отдыха.'); return { rolls: [], acted: false }; } if (cb.bonusUsed) { say('Бонусное действие в этом ходу уже потрачено.'); return { rolls: [], acted: false }; } return { rolls: G.C.feature(st, 'secondWind', tgt), acted: true }; }
  if (/всплеск действ/.test(t) && c.cls === 'fighter') { if (!c.res.actionSurge || !cb.actionUsed) { say(c.res.actionSurge ? 'Всплеск действий — после того, как потрачено действие.' : 'Всплеск действий недоступен.'); return { rolls: [], acted: false }; } return { rolls: G.C.feature(st, 'actionSurge', tgt), acted: true }; }
  if (/(пряч|спряч|скрыва|затаи|в тен)/.test(t) && c.cls === 'rogue') { if (cb.bonusUsed && c.lvl >= 2) { say('Бонусное действие в этом ходу уже потрачено.'); return { rolls: [], acted: false }; } if (cb.actionUsed && c.lvl < 2) { say('Действие в этом ходу уже потрачено.'); return { rolls: [], acted: false }; } rolls = G.C.feature(st, 'hide', tgt); if (c.lvl < 2) cb.actionUsed = true; return { rolls: rolls, acted: true }; }
  var needAction = function () { if (cb.actionUsed) { say('Действие в этом ходу уже потрачено. Напиши «конец хода».'); return false; } return true; };
  if (/(бегу|бежать|убега|сбега|отступа|удира|спасаюсь бегством|отхожу назад)/.test(t)) { if (!needAction()) return { rolls: [], acted: false }; return { rolls: G.C.flee(st), acted: true }; }
  if (/(уклоня|ухожу в (глухую )?оборону|защищаюсь|обороняюсь|уворачива)/.test(t)) { if (!needAction()) return { rolls: [], acted: false }; return { rolls: G.C.feature(st, 'dodge', tgt), acted: true }; }
  if (/(изгоня|изгнать|изгнание нежити|изгоню)/.test(t) && c.cls === 'cleric') { if (!c.res.channel) { say('Божественный канал недоступен.'); return { rolls: [], acted: false }; } if (!needAction()) return { rolls: [], acted: false }; return { rolls: G.C.feature(st, 'turnUndead', tgt), acted: true }; }
  // items
  var items = c.inv.map(function (it, i) { return { it: it, i: i, d: G.R.ITEMS[it.id] }; }).filter(function (x) { return x.d && (x.d.kind === 'potion' || x.d.kind === 'throw'); });
  var useVerb = /(пью|выпить|выпью|выпива|использу|применя|бросаю|швыря|кидаю|метну|метнуть|достаю)/.test(t);
  var found = items.filter(function (x) { return G.C.mentions(text, G.N.itemName(x.it), G.C.GENERIC) || G.C.mentions(text, x.d.name, G.C.GENERIC); })[0];
  if (!found && useVerb && /(зель|склянк|флакон|настой|противояд)/.test(t)) found = items.filter(function (x) { return x.d.kind === 'potion' && (!/противояд/.test(t) || x.it.id === 'antitoxin'); })[0] || items.filter(function (x) { return x.d.kind === 'potion'; })[0];
  if (!found && useVerb && /(алхимическ|огонь в склянке|кислот)/.test(t)) found = items.filter(function (x) { return x.d.kind === 'throw'; })[0];
  if (found && (useVerb || found.d.kind === 'throw')) { if (!needAction()) return { rolls: [], acted: false }; return { rolls: G.C.useItem(st, found.i, tgt), acted: true }; }
  // spells: by name, longest name first
  var known = c.cantrips.concat(c.spells).filter(function (s, i, a) { return a.indexOf(s) === i && G.R.SPELLS[s]; }).sort(function (a, b) { return G.R.SPELLS[b].name.length - G.R.SPELLS[a].name.length; });
  var spell = known.filter(function (s) { var nm = G.R.SPELLS[s].name.toLowerCase().replace(/ё/g, 'е'); return t.indexOf(nm) >= 0 || G.C.mentions(text, nm, ['круг']); })[0];
  if (!spell && /(кастую|колдую|читаю заклинание|произношу|заклинани|накладываю|призываю)/.test(t)) {
    var atkSp = known.filter(function (s) { var sp = G.R.SPELLS[s]; return (sp.t === 'attack' || sp.t === 'save' || sp.t === 'auto') && G.C.canCast(c, s); })[0];
    spell = atkSp;
    if (!spell) { say('Какое заклинание? Ты знаешь: ' + known.map(function (s) { return G.R.SPELLS[s].name; }).join(', ') + '.'); return { rolls: [], acted: false }; }
  }
  if (spell) {
    if (!G.C.canCast(c, spell)) { say(G.R.SPELLS[spell].name + ': сейчас не получится (нет ячейки или действие потрачено).'); return { rolls: [], acted: false }; }
    return { rolls: G.C.cast(st, spell, tgt), acted: true };
  }
  // talk
  if (/(убежда|уговор|уговарив|переговор|запугива|угрожа|пугаю|обманыва|вру|блефую|предлагаю сдаться|сдавайтесь|предлагаю мир|кричу им|говорю им)/.test(t)) { if (!needAction()) return { rolls: [], acted: false }; var sk = /(запугива|угрожа|пугаю)/.test(t) ? 'intimidation' : /(обманыва|вру|блефую)/.test(t) ? 'deception' : 'persuasion'; return { rolls: G.C.talk(st, sk), acted: true }; }
  // attack (default when a weapon is named or an attack verb is used; also bare target names)
  var ws = G.E.weapons(c), wIdx = 0, named = -1;
  ws.forEach(function (w, i) { if (named < 0 && G.C.mentions(text, G.E.weaponStats(c, w).name, G.C.GENERIC)) named = i; });
  if (named < 0) { if (/лук|стрел|арбалет|болт/.test(t)) ws.forEach(function (w, i) { if (named < 0 && /лук|арбалет/.test(G.E.weaponStats(c, w).name.toLowerCase())) named = i; }); }
  if (named >= 0) wIdx = named;
  var attackVerb = /(атак|бью|удар|руба|рубл|колю|кольн|пронза|стреля|выстрел|режу|полосн|замахива|наношу|всажива|вонза|добива|пинаю|кидаюсь|напада|бросаюсь|крушу|рубан|сечь|секу)/.test(t);
  var targetNamed = G.C.alive(cb).some(function (e) { return G.C.mentions(text, e.name, G.C.GENERIC); });
  if (attackVerb || named >= 0 || targetNamed) {
    if (cb.actionUsed && !(cb.attacksLeft > 0)) { say('Действие в этом ходу уже потрачено. Напиши «конец хода».'); return { rolls: [], acted: false }; }
    return { rolls: G.C.attack(st, tgt, wIdx), acted: true };
  }
  say('Не понял боевую команду. ' + G.C.HELP); return { rolls: [], acted: false };
};

// a3z_clcombat: v0.6.0 basic combat support for the new class/race features (full zone combat comes in v0.6.1).
(function () {
var R = G.R, CL = G.CL, E = G.E, C = G.C;
var mod = function (c, a) { return E.abilMod(c, a); };
var log = function (cb, t, s, r) { C.log(cb, t, s, r); };
var alive = function (cb) { return C.alive(cb); };
CL.inCombat = false;
CL.dcOf = function (c, abil) { return 8 + E.profB(c) + mod(c, abil); };
CL.kiDC = function (c) { return CL.dcOf(c, 'wis'); };
CL.enemySave = function (e, abil, dc, opts) { var r1 = G.d(20), r = r1; if (opts && opts.dis) r = Math.min(r1, G.d(20)); var tot = r + C.enemyMod(e, abil); return { ok: tot >= dc, total: tot }; };
CL.addEC = function (e, k) { if (e.cond.indexOf(k) < 0) e.cond.push(k); };
CL.delEC = function (e, k) { var i = e.cond.indexOf(k); if (i >= 0) e.cond.splice(i, 1); };
CL.hasEC = function (e, k) { return e.cond.indexOf(k) >= 0; };
CL.monType = function (e) { var m = R.MONSTERS[e.key] || {}; return m.undead ? 'undead' : m.beast ? 'beast' : m.fiend ? 'fiend' : m.type || 'humanoid'; };
CL.destroyCR = function (c) { var l = CL.lv(c, 'cleric'); return l >= 17 ? 4 : l >= 14 ? 3 : l >= 11 ? 2 : l >= 8 ? 1 : l >= 5 ? 0.5 : -1; };
CL.sneakOk = function (cb, c) { return !cb.sneakUsed || (CL.has(c, 'double_sneak') && !cb.sneak2); };
CL.sneakDice = function (c) { return Math.ceil(CL.lv(c, 'rogue') / 2); };
// ---- start / finish / turns ----
var _start = C.start;
C.start = function (st, keys, opts) {
  var c = st.pc; CL.ensure(c); CL.inCombat = true;
  if (CL.lv(c, 'bard') >= 20 && !c.res.insp) c.res.insp = 1; if (CL.lv(c, 'monk') >= 20 && !c.res.ki) c.res.ki = 4;
  var cb = _start(st, keys, opts);
  if (cb && CL.has(c, 'feral') && !cb.playerFirst) { var re = G.d(20) + mod(c, 'dex'); if (re > cb.pInit) { cb.pInit = re; if (re >= cb.eInit) { log(cb, 'sys', 'Звериное чутьё: ты успеваешь первым (' + re + ').'); } } }
  return cb;
};
var _finish = C.finish;
C.finish = function (st) { var c = st.pc; CL.inCombat = false; var wasFrenzy = c.effects.frenzy && c.effects.rage; ['rage', 'frenzy', 'rrDC', 'insp', 'dfavor', 'heroism', 'shield_faith', 'barkskin', 'blur', 'branding', 'magic_weapon', 'haste', 'beacon', 'greater_invis', 'stoneskin', 'fireShield', 'sacredW', 'candle', 'nimbus', 'pjudg', 'greatSeal', 'shillelagh', 'shroud'].forEach(function (k) { delete c.effects[k]; }); if (wasFrenzy) E.addCond(c, 'exhausted'); if (c.shape) c.shape = null; var r = _finish(st); if (wasFrenzy) r.summary += ' После бешенства героя ломит усталость (истощение).'; return r; };
CL.endTurn = function (st) { var c = st.pc, cb = st.combat;
  if (c.effects.nimbus) { alive(cb).forEach(function (e) { C.hitEnemy(st, e, 10, 'излучение'); }); log(cb, 'hit', 'Святой нимб опаляет врагов: по 10 излучения.'); c.effects.nimbus--; }
  if (CL.has(c, 'plague_king')) alive(cb).slice(0, 3).forEach(function (e) { var d = G.roll('2d6').total; C.hitEnemy(st, e, d, 'яд'); log(cb, 'hit', 'Чумной король: ' + e.name + ' получает ' + d + ' яда.'); });
  if (CL.has(c, 'swallow')) alive(cb).forEach(function (e) { if (CL.hasEC(e, 'restrained')) { var d = G.roll('2d6').total; C.hitEnemy(st, e, d, 'дробящий'); log(cb, 'hit', 'Трясина поглощает ' + e.name + ': ' + d + '.'); } });
  if (c.effects.rage) { c.effects.rage--; if (c.effects.rage <= 0) { delete c.effects.rage; log(cb, 'sys', 'Ярость угасает.'); if (c.effects.frenzy) { delete c.effects.frenzy; E.addCond(c, 'exhausted'); } } }
};
CL.roundReset = function (st) { var c = st.pc, cb = st.combat; cb.reckless = false; cb.shroud = false; cb.horde = false; cb.qmarkUsed = false; cb.bannerUsed = false; cb.foeUsed = false; cb.silverUsed = false; cb.rotUsed = false; cb.dstrikeUsed = false; cb.reactUsed = false; cb.ashStorm = false; cb.precise = false; cb.sneak2 = false; cb.offUsed = false; cb.frenzyUsed = false; cb.maUsed = false; cb.flurryUsed = false; cb.retal = false;
  if (c.effects.heroism) c.temp = Math.max(c.temp, c.effects.heroism);
  alive(cb).forEach(function (e) { if (e.concBy && e.concBy !== c.conc) { ['outlined', 'bane', 'restrained', 'incap', 'slowed', 'charmed'].forEach(function (k) { if (e.condBy && e.condBy[k] === e.concBy) CL.delEC(e, k); }); } if (e.blindR && cb.round > e.blindR) { CL.delEC(e, 'blinded'); e.blindR = 0; } if (e.stunR && cb.round > e.stunR) { CL.delEC(e, 'stunned'); e.stunR = 0; } });
};
// ---- enemy side ----
CL.enemySkip = function (st, e) { var c = st.pc, cb = st.combat;
  if (CL.hasEC(e, 'stunned') && e.stunR >= cb.round) { log(cb, 'enemy', e.name + ' ошеломлён и не действует.'); return true; }
  if (CL.hasEC(e, 'charmed')) { var s = CL.enemySave(e, 'wis', e.saveDC || 13); if (s.ok) { CL.delEC(e, 'charmed'); log(cb, 'enemy', e.name + ' сбрасывает очарование.'); } else { log(cb, 'enemy', e.name + ' очарован и не нападает.'); return true; } }
  if (CL.hasEC(e, 'incap')) { log(cb, 'enemy', e.name + ' не может действовать.'); var s2 = CL.enemySave(e, e.incapAbil || 'wis', e.saveDC || 13); if (s2.ok) { CL.delEC(e, 'incap'); log(cb, 'enemy', e.name + ' приходит в себя.'); } return true; }
  if (e.skipOnce) { e.skipOnce = false; log(cb, 'enemy', e.name + ' замирает в безмолвии и пропускает ход.'); return true; }
  return false; };
CL.enemyAdv = function (st, e, advs) { var c = st.pc, cb = st.combat;
  if (cb.reckless) advs.push(1); if (c.effects.blur || c.effects.greater_invis || cb.shroud) advs.push(-1);
  if (CL.hasEC(e, 'restrained') || CL.hasEC(e, 'blinded') || CL.hasEC(e, 'poisoned') || CL.hasEC(e, 'frightened')) advs.push(-1);
  if (e.mocked) { advs.push(-1); e.mocked = false; } if (e.queasy) { advs.push(-1); e.queasy = false; }
  if (CL.has(c, 'miasma') && CL.raging(c) && !R.MONSTERS[e.key].undead) { var s = CL.enemySave(e, 'con', CL.dcOf(c, 'con')); if (!s.ok) advs.push(-1); }
  if (CL.lv(c, 'rogue') >= 18) for (var i = advs.length - 1; i >= 0; i--) if (advs[i] > 0) advs.splice(i, 1);
};
CL.enemyAtkMod = function (st, e) { return CL.hasEC(e, 'bane') ? -G.d(4) : 0; };
CL.acVs = function (st, e) { var c = st.pc, cb = st.combat; var b = 0; if (CL.hunterOpt(c, 7) === 'multiattack_defense' && e.hitMeR === cb.round) b += 4; return b; };
// reactions that can turn a hit into a miss (one reaction per round)
CL.reactDefense = function (st, e, tot, ac, crit, atkMod) { var c = st.pc, cb = st.combat; if (crit || cb.reactUsed) return true; var margin = tot - ac;
  if (CL.has(c, 'cutting') && c.res.insp > 0 && margin < CL.inspDie(c)) { var d = G.d(CL.inspDie(c)); c.res.insp--; cb.reactUsed = true; if (tot - d < ac) { log(cb, 'sys', 'Острые слова: ты сбиваешь врага с толку (−' + d + ') — промах.'); return false; } log(cb, 'sys', 'Острые слова (−' + d + ') не помогли.'); return true; }
  if (CL.has(c, 'mask_parry') && c.res.insp > 0 && margin < CL.inspDie(c)) { var d2 = G.d(CL.inspDie(c)); c.res.insp--; cb.reactUsed = true; if (tot < ac + d2) { log(cb, 'sys', 'Подмена: удар приходится в пустую личину (+' + d2 + ' к КД).'); return false; } return true; }
  if (c.res.veil > 0 && margin < 6) { c.res.veil--; cb.reactUsed = true; var again = G.d(20) + (atkMod || 0); if (again < ac) { log(cb, 'sys', 'Покров тишины: удар вязнет в безмолвии — промах.'); return false; } return true; }
  return true; };
// damage reduction on a hit against the hero (uncanny dodge, deflect missiles, seal of reflection)
CL.reduceHit = function (st, e, a, dmg) { var c = st.pc, cb = st.combat;
  if (CL.lv(c, 'monk') >= 3 && (G.ZN && G.ZN.atkRanged !== undefined ? G.ZN.atkRanged : /стрел|выстрел|арбалет|лук|болт|метает|бросает|камн/i.test(a[0] || '')) && !cb.reactUsed) { var red = G.d(10) + mod(c, 'dex') + CL.lv(c, 'monk'); cb.reactUsed = true; log(cb, 'sys', 'Отражение снарядов: −' + Math.min(dmg, red) + '.'); return Math.max(0, dmg - red); }
  if ((CL.lv(c, 'rogue') >= 5 || CL.hunterOpt(c, 15) === 'uncanny_dodge') && !cb.uncanny && !cb.reactUsed) { cb.uncanny = true; cb.reactUsed = true; return Math.floor(dmg / 2); }
  if (c.res.sreflect > 0 && dmg >= 8 && !cb.reactUsed) { c.res.sreflect--; cb.reactUsed = true; log(cb, 'sys', 'Печать отражения гасит половину удара.'); return Math.floor(dmg / 2); }
  return dmg; };
CL.afterHitMe = function (st, e, dmg) { var c = st.pc, cb = st.combat; if (e.dead) return; e.hitMeR = cb.round;
  if (CL.has(c, 'ash_storm') && CL.raging(c) && !cb.ashStorm) { cb.ashStorm = true; var d = G.roll('2d6').total; C.hitEnemy(st, e, d, 'огонь'); log(cb, 'hit', 'Пепельная буря обжигает ' + e.name + ': ' + d + '.'); }
  if (c.effects.fireShield && !e.dead) { var d2 = G.roll('2d8').total; C.hitEnemy(st, e, d2, 'огонь'); log(cb, 'hit', 'Огненный щит: ' + e.name + ' получает ' + d2 + '.'); }
  if (CL.has(c, 'ash_halo') && !e.dead) { var d3 = G.roll('2d8').total; C.hitEnemy(st, e, d3, 'огонь'); log(cb, 'hit', 'Пепельный ореол: ' + d3 + ' огнём по ' + e.name + '.'); }
  if (c.res.rebuke > 0 && !e.dead && c.hp > 0 && !cb.reactUsed && (!cb.auto || cb.auto.rebuke !== false)) { c.res.rebuke = 0; cb.reactUsed = true; var sv = CL.enemySave(e, 'dex', E.spellDC(c, 'race_cha')), d4 = G.roll('3d10').total; d4 = sv.ok ? Math.floor(d4 / 2) : d4; C.hitEnemy(st, e, d4, 'огонь'); log(cb, 'hit', 'Адское возмездие (наследие тифлинга): ' + e.name + ' горит — ' + d4 + '.'); }
  if (CL.has(c, 'retaliation') && !cb.retal && !e.dead && c.hp > 0) { cb.retal = true; var keep = { a: cb.actionUsed, n: cb.attacksLeft, h: cb.hidden }; cb.attacksLeft = 1; C.attack(st, cb.enemies.indexOf(e), 0); cb.actionUsed = keep.a; cb.attacksLeft = keep.n; cb.hidden = keep.h; log(cb, 'sys', 'Ответный удар берсерка.'); }
};
CL.evade = function (c, abil, ok, d, full) { if (abil !== 'dex') return d; if (CL.has(c, 'evasion') || CL.hunterOpt(c, 15) === 'evasion') return ok ? 0 : Math.floor(full / 2); return d; };
// ---- player attacks ----
var _advFor = C.advFor;
C.advFor = function (st, e, ranged) { var c = st.pc, cb = st.combat, base = _advFor(st, e, ranged), a = [base];
  if (cb.reckless && !ranged) a.push(1); if (cb.adv1) { a.push(1); cb.adv1 = false; }
  if (CL.hasEC(e, 'outlined') || CL.hasEC(e, 'restrained') || CL.hasEC(e, 'blinded') || CL.hasEC(e, 'stunned') || CL.hasEC(e, 'incap')) a.push(1);
  if (c.effects.greater_invis) a.push(1);
  if (c.ch && c.ch.boon === 'chain' && CL.lv(c, 'warlock') >= 3 && cb.famR !== cb.round) { cb.famR = cb.round; a.push(1); }
  if (CL.has(c, 'fog_strike') && !cb.fogUsed) a.push(1);
  if (!CL.armorOk(c)) a.push(-1);
  return E.netAdv(a); };
CL.atkBonus = function (st, e, s, r) { var c = st.pc, b = 0; if (c.effects.sacredW && !s.ranged) b += c.effects.sacredW;
  if (c.effects.insp && r.die + s.hit + b < e.ac && r.die + s.hit + b + c.effects.insp >= e.ac) { var id = G.d(c.effects.insp); c.effects.insp = 0; b += id; log(st.combat, 'sys', 'Вдохновение барда: +' + id + ' к атаке.'); }
  return b; };
CL.healRoll = function (c, expr) { if (CL.has(c, 'supreme') || c.effects.beacon) { var p = G.parseDice(expr); if (p) return p.n * p.sides + (p.mod || 0); } return G.roll(expr).total; };
CL.stroke = function (st) { var c = st.pc; if (c.res.stroke > 0) { c.res.stroke = 0; log(st.combat, 'sys', 'Удача плута: промах становится попаданием.'); return true; } return false; };
CL.dice = function (expr, crit) { return G.roll(expr, crit).total; };
CL.onHit = function (st, e, s, crit, parts, w) {
  var c = st.pc, cb = st.combat, m = R.MONSTERS[e.key] || {}, add = 0, melee = !s.ranged, P = function (n, v) { add += v; parts.push(n + ' +' + v); };
  if (CL.raging(c) && melee && (s.ab === 'str' || s.beast)) P('ярость', CL.rageDmg(c));
  if (s.gwf) { add += 1; } // average gain of rerolling 1s and 2s, kept simple
  if (crit && CL.has(c, 'brutal') && melee) { var bn = CL.keys(c).brutal || 0, dd = (G.parseDice(s.dice) || { sides: 6 }).sides; var bv = G.roll(bn + 'd' + dd).total; P('сильный крит', bv); }
  if (c.effects.dfavor) P('благоволение', CL.dice('1d4', crit));
  if (c.effects.branding && melee || c.effects.branding && s.ranged) { P('клеймо', CL.dice('2d6', crit)); c.effects.branding = 0; }
  if (cb.smite && melee && !s.beast) { var lvl = -1; for (var i = 0; i < (c.slots || []).length; i++) if (c.slots[i] > 0) { lvl = i; break; } var usePact = lvl < 0 && c.pact && c.pact.cur > 0; if (lvl >= 0 || usePact) { var sl = usePact ? c.pact.lvl : lvl + 1; if (usePact) c.pact.cur--; else c.slots[lvl]--; var nd = Math.min(5, 1 + sl) + (m.undead || m.fiend ? 1 : 0); P('божественная кара (' + sl + ' кр.)', CL.dice(nd + 'd8', crit)); } cb.smite = false; }
  if (CL.has(c, 'imp_smite') && melee) P('улучшенная кара', CL.dice('1d8', crit));
  if (CL.has(c, 'div_strike') && !cb.dstrikeUsed) { cb.dstrikeUsed = true; P('божественный удар', CL.dice((CL.lv(c, 'cleric') >= 14 ? 2 : 1) + 'd8', crit)); }
  if (CL.has(c, 'rot_rage') && CL.raging(c) && !cb.rotUsed && !m.undead) { cb.rotUsed = true; P('гнилая ярость', CL.dice('1d6', crit)); }
  if (CL.has(c, 'rot_shape') && c.shape && !m.undead) P('гниль', CL.dice('1d4', crit));
  if (e.qmark && !cb.qmarkUsed) { cb.qmarkUsed = true; P('метка карантина', CL.dice((CL.lv(c, 'fighter') >= 15 ? 2 : 1) + 'd8', crit)); }
  if (CL.has(c, 'silver_oath') && m.undead && !cb.silverUsed) { cb.silverUsed = true; P('серебряная клятва', CL.dice((CL.lv(c, 'ranger') >= 11 ? 2 : 1) + 'd6', crit)); }
  if (CL.has(c, 'fog_strike') && !cb.fogUsed) { cb.fogUsed = true; P('удар из тумана', CL.dice('2d6', crit)); }
  if (CL.lv(c, 'ranger') >= 20 && !cb.foeUsed && ((c.ch && c.ch.fe) || []).indexOf(CL.monType(e)) >= 0) { cb.foeUsed = true; P('убийца врагов', Math.max(0, mod(c, 'wis'))); }
  if (c.effects.candle) P('свеча в ночи', Math.max(1, mod(c, 'cha')));
  if (c.effects.pjudg) P(CL.has(c, 'last_dawn') ? 'последний рассвет' : 'чумной суд', CL.dice('2d8', crit));
  if (CL.hasInv(c, 'lifedrinker') && melee && !s.beast) P('пьющий жизнь', Math.max(1, mod(c, 'cha')));
  if (cb.vialNext) { cb.vialNext = false; if (!m.undead) P('яд склянки', CL.dice('2d6', crit)); }
  if (cb.hurlNext && c.res.hurl > 0) { cb.hurlNext = false; c.res.hurl = 0; P('бросок сквозь ад', CL.dice('10d10')); }
  // on-hit riders with a save
  var dcK = CL.kiDC(c);
  if (cb.stunNext && c.res.ki > 0 && melee) { cb.stunNext = false; c.res.ki--; var sv = CL.enemySave(e, 'con', dcK); if (!sv.ok && !m.boss) { CL.addEC(e, 'stunned'); e.stunR = cb.round; parts.push('ошеломлён'); } else parts.push('устоял против ошеломления'); }
  if (cb.ashNext && c.res.ki > 0 && melee) { cb.ashNext = false; c.res.ki--; P('пепельный удар', CL.dice('2d6', crit)); }
  if (cb.bellNext && c.res.ki > 0 && melee) { cb.bellNext = false; c.res.ki--; P('колокол', CL.dice('1d6', crit)); var sb = CL.enemySave(e, 'con', dcK); if (!sb.ok) { e.queasy = true; parts.push('оглушён звоном'); } }
  if (cb.quiverNext && c.res.ki >= 3 && melee) { cb.quiverNext = false; c.res.ki -= 3; var sq = CL.enemySave(e, 'con', dcK), qd = G.roll('10d10').total; P('дрожащая ладонь', sq.ok ? Math.floor(qd / 2) : qd); }
  if (cb.tollNext && c.res.ki >= 5 && melee) { cb.tollNext = false; c.res.ki -= 5; var st2 = CL.enemySave(e, 'con', dcK), td = G.roll('10d10').total; P('последний удар колокола', st2.ok ? Math.floor(td / 2) : td); }
  if (cb.flurryOpen && CL.has(c, 'open_hand')) { var so = CL.enemySave(e, 'dex', dcK); if (!so.ok && !m.boss) { CL.addEC(e, 'prone'); parts.push('сбит с ног'); } }
  if (CL.has(c, 'banner_strike') && !cb.bannerUsed && melee) { cb.bannerUsed = true; var sbn = CL.enemySave(e, 'str', CL.dcOf(c, 'str')); if (!sbn.ok && !m.boss) { CL.addEC(e, 'prone'); parts.push('сбит с ног древком'); } }
  return add;
};
// attacks with horde breaker
var _attack = C.attack;
C.attack = function (st, idx, wIdx) { var c = st.pc, cb = st.combat, rolls = _attack(st, idx, wIdx);
  if (CL.hunterOpt(c, 3) === 'horde_breaker' && !cb.horde && !cb.over) { var tg = cb.enemies[idx]; var other = alive(cb).filter(function (x) { return x !== tg; })[0]; if (other) { cb.horde = true; var k = { n: cb.attacksLeft, a: cb.actionUsed }; cb.attacksLeft = 1; var r2 = _attack(st, cb.enemies.indexOf(other), wIdx); cb.attacksLeft = k.n; log(cb, 'sys', 'Сокрушитель орд: удар по второму врагу.'); rolls = rolls.concat(r2); } }
  return rolls; };
CL.extraAttack = function (st, idx, w, label, n) { var cb = st.combat, keep = { a: cb.actionUsed, n: cb.attacksLeft }; cb.attacksLeft = n || 1; var r = _attack(st, idx, w); cb.actionUsed = keep.a; cb.attacksLeft = keep.n; cb.bonusUsed = true; if (label) log(cb, 'sys', label); return r; };
// ---- hitEnemy hooks: kills (tribute, scavenger, dark blessing), charm breaks ----
var _hit = C.hitEnemy;
C.hitEnemy = function (st, e, amt, type, src) { var c = st.pc, cb = st.combat, wasDead = e.dead; if (CL._hitHook) amt = CL._hitHook(e, amt, type); var r = _hit(st, e, amt, type, src);
  if (amt > 0) { CL.delEC(e, 'charmed'); if (CL.hasEC(e, 'asleep') && false) CL.delEC(e, 'asleep'); }
  if (!wasDead && e.dead) { if (CL.has(c, 'tribute')) { var h = E.heal(c, Math.max(1, mod(c, 'cha') + Math.floor(CL.lv(c, 'warlock') / 2))); if (h) log(cb, 'heal', 'Дань князю: +' + h + ' хитов.'); }
    if (CL.has(c, 'scavenger') && CL.raging(c)) { var h2 = E.heal(c, Math.max(1, mod(c, 'con'))); if (h2) log(cb, 'heal', 'Падальщик: +' + h2 + ' хитов.'); }
    if (CL.has(c, 'unquenched') && type === 'огонь') { var h3 = E.heal(c, G.d(10)); if (h3) log(cb, 'heal', 'Неугасимый: +' + h3 + '.'); } }
  return r; };
// ---- casting ----
var _canCast = C.canCast;
C.canCast = function (c, id) { var sp = R.SPELLS[id]; if (!sp) return false; if (CL.raging(c)) return false; if (c.shape && !CL.has(c, 'beast_spells')) return false; if (!CL.armorOk(c) && sp.lvl >= 0) return false; if (sp.nocombat && CL.inCombat) return false;
  if (sp.lvl >= 6 && CL.spellCls(c, id) === 'warlock') return !!(c.res.arc && c.res.arc[sp.lvl]);
  if (sp.lvl > 0 && CL.usePact(c, id)) return true; if (sp.lvl >= 6 && c.cls === 'warlock' && CL.spellCls(c, id) !== 'warlock') return C.slotFor(c, sp.lvl) >= 0;
  return _canCast(c, id); };
CL.metaCost = function (m, sp) { if (m === 'twinned') return Math.max(1, sp.lvl); return (CL.META[m] || [0, 0])[1]; };
var _cast = C.cast;
C.cast = function (st, id, idx) {
  var c = st.pc, cb = st.combat, sp = R.SPELLS[id]; if (!sp) return [];
  var meta = cb.meta; cb.meta = null; if (meta) { var cost = CL.metaCost(meta, sp); if ((c.res.sorc || 0) < cost) { log(cb, 'sys', 'Не хватает очков чародейства на метамагию.'); meta = null; } else if (meta === 'twinned' && (sp.aoe || sp.rays || sp.beams || sp.t === 'buff' || sp.t === 'heal' || sp.t === 'util')) { log(cb, 'sys', 'Удвоить можно только заклинание на одну цель.'); meta = null; } else { c.res.sorc -= cost; log(cb, 'sys', 'Метамагия: ' + CL.META[meta][0] + ' (−' + cost + ' оч.).'); } }
  var slotsBefore = (c.slots || []).slice(), pactBefore = c.pact ? c.pact.cur : null, actBefore = cb.actionUsed;
  var cls = CL.spellCls(c, id);
  // temporary hooks: roll and save shaping, damage bonuses once per cast
  var _roll = G.roll, _d = G.d, dmgSpell = sp.t === 'attack' || sp.t === 'auto' || sp.t === 'save', firstSave = true, maxIt = false;
  if (cb.overNext && dmgSpell && sp.lvl <= 5) { if (c.res.overch > 0 || c.res.decay > 0) { maxIt = true; if (c.res.overch > 0) c.res.overch = 0; else c.res.decay = 0; log(cb, 'sys', CL.has(c, 'overchannel') ? 'Перегрузка: максимальная мощь.' : 'Распад: максимальная мощь.'); } cb.overNext = false; }
  if ((meta === 'empowered' || maxIt) && dmgSpell) G.roll = function (expr, crit) { if (maxIt) { var p = G.parseDice(expr); if (p) { var t = p.n * p.sides * (crit ? 2 : 1) + (p.mod || 0); return { total: t, dice: [], expr: expr }; } } var a = _roll(expr, crit), b = _roll(expr, crit); return a.total >= b.total ? a : b; };
  if (meta === 'heightened') G.d = function (n) { var r = _d(n); if (n === 20 && firstSave) { firstSave = false; r = Math.min(r, _d(20)); } return r; };
  var bonusOnce = 0, bonusType = null; var dt = CL.has(c, 'affinity') ? (CL.DRAGON[(c.ch && c.ch.dragon) || 'red'] || CL.DRAGON.red)[1] : null;
  var addOnce = [];
  if (dt && CL.lv(c, 'sorcerer')) addOnce.push([function (t) { return t === dt; }, Math.max(0, mod(c, 'cha'))]);
  if (CL.has(c, 'fire_will')) addOnce.push([function (t) { return t === 'огонь'; }, Math.max(0, mod(c, 'cha'))]);
  if (CL.has(c, 'rot_affinity')) addOnce.push([function (t) { return t === 'яд' || t === 'некротическая'; }, Math.max(0, mod(c, 'cha'))]);
  if (CL.has(c, 'potent') && sp.lvl === 0) addOnce.push([function () { return true; }, Math.max(0, mod(c, 'wis'))]);
  if (CL.hasInv(c, 'agonizing_blast') === false && id === 'eldritch_blast') { /* no bonus without the invocation */ }
  var precise = CL.has(c, 'precise_cut') && !cb.precise;
  CL._hitHook = function (e, amt, type) { addOnce.forEach(function (x) { if (!x.used && x[0](type) && x[1]) { amt += x[1]; x.used = true; } }); if (precise && e.hp < e.max) { amt += Math.max(0, mod(c, 'int')); precise = false; cb.precise = true; } return amt; };
  var halfSave = sp.half; if (CL.has(c, 'potent_cantrip') && sp.lvl === 0 && sp.t === 'save') sp.half = true;
  var agonOld = sp.beams; var rolls;
  try { rolls = _cast(st, id, idx); } finally { G.roll = _roll; G.d = _d; CL._hitHook = null; sp.half = halfSave; }
  // slot that was used
  var used = 0; (c.slots || []).forEach(function (v, i) { if (v < (slotsBefore[i] || 0)) used = i + 1; }); if (c.pact && pactBefore !== null && c.pact.cur < pactBefore) used = c.pact.lvl; var up = used ? used - sp.lvl : 0;
  // twin
  if (meta === 'twinned') { var tgt = C.targetOk(cb, idx), other = alive(cb).filter(function (x) { return x !== tgt; })[0]; if (other) { var snap = { s: c.slots.slice(), p: c.pact ? c.pact.cur : null, a: cb.actionUsed, b: cb.bonusUsed }; if (used && !c.pact) c.slots[used - 1]++; else if (used && c.pact && pactBefore !== null && c.pact.cur < pactBefore) c.pact.cur++; else if (used) c.slots[used - 1]++; rolls = rolls.concat(_cast(st, id, cb.enemies.indexOf(other))); c.slots = snap.s; if (c.pact) c.pact.cur = snap.p; cb.actionUsed = snap.a; cb.bonusUsed = snap.b; } }
  if (meta === 'quickened' && !sp.bonus) { cb.actionUsed = actBefore; cb.bonusUsed = true; }
  CL.spellFx(st, id, idx, up, cls);
  if (CL.has(c, 'ash_ward') && used) { var t = 2 * used + Math.max(0, mod(c, 'int')); if (t > c.temp) { c.temp = t; log(cb, 'sys', 'Пепельный оберег: ' + t + ' временных хитов.'); } }
  return rolls;
};
CL.spellFx = function (st, id, idx, up, cls) {
  var c = st.pc, cb = st.combat, sp = R.SPELLS[id], e = C.targetOk(cb, idx), dc = E.spellDC(c, cls), cm = mod(c, CL.abilFor(cls) || 'cha');
  var fx = sp.fx; if (!fx) return;
  if (sp.t === 'buff') {
    var map = { shillelagh: 1, divine_favor: 'dfavor', shield_faith: 'shield_faith', barkskin: 'barkskin', blur: 'blur', branding: 'branding', haste: 'haste', beacon: 'beacon', greater_invis: 'greater_invis', stoneskin: 'stoneskin', fire_shield: 'fireShield' };
    if (fx === 'shillelagh') c.effects.shillelagh = 1; else if (map[fx]) c.effects[map[fx]] = 1;
    if (fx === 'magic_weapon') c.effects.magic_weapon = up >= 4 ? 3 : up >= 2 ? 2 : 1;
    if (fx === 'heroism') { c.effects.heroism = Math.max(1, cm); c.temp = Math.max(c.temp, c.effects.heroism); }
    if (fx === 'false_life') { var t = G.roll('1d4+4').total + 5 * up; c.temp = Math.max(c.temp, t); log(cb, 'sys', 'Ложная жизнь: ' + t + ' временных хитов.'); }
    if (fx === 'aid') { var x = 5 * (1 + up); c.hpMax += x; c.hp += x; c.effects.aid = (c.effects.aid || 0) + x; c.aidHp = (c.aidHp || 0) + x; }
    return; }
  if (sp.t === 'save' && fx === 'mock' && e && !e.dead) { e.mocked = true; return; }
  if (sp.t === 'attack' && fx === 'poisoned' && e && !e.dead) { var sp2 = CL.enemySave(e, 'con', dc); if (!sp2.ok && !R.MONSTERS[e.key].undead) { CL.addEC(e, 'poisoned'); log(cb, 'hit', e.name + ' отравлен.'); } return; }
  if (sp.t !== 'control') return;
  var targets = sp.aoe ? alive(cb).slice(0, sp.aoe) : (e ? [e] : []);
  var mark = function (t, k) { CL.addEC(t, k); t.condBy = t.condBy || {}; if (sp.conc) { t.condBy[k] = id; t.concBy = id; } t.saveDC = dc; };
  if (fx === 'blind_pool') { var pool = G.roll(sp.pool).total + 2 * up * 5; alive(cb).sort(function (a, b) { return a.hp - b.hp; }).forEach(function (t) { if (t.hp > pool) return; pool -= t.hp; CL.addEC(t, 'blinded'); t.blindR = cb.round + 1; log(cb, 'hit', t.name + ' ослеплён вспышкой.'); }); return; }
  targets.forEach(function (t) { var m = R.MONSTERS[t.key] || {};
    if (sp.humanoid && (m.undead || m.beast)) { log(cb, 'miss', sp.name + ' не действует на ' + t.name + '.'); return; }
    if (fx === 'charm' && m.boss) { log(cb, 'miss', t.name + ' не поддаётся очарованию.'); return; }
    var s = CL.enemySave(t, sp.save || 'wis', dc); if (s.ok) { log(cb, 'miss', sp.name + ': ' + t.name + ' спасается (' + s.total + ' против СЛ ' + dc + ').'); return; }
    if (fx === 'charm') { mark(t, 'charmed'); log(cb, 'hit', t.name + ' очарован.'); }
    else if (fx === 'grovel' || fx === 'prone') { CL.addEC(t, 'prone'); log(cb, 'hit', t.name + (fx === 'grovel' ? ' падает ниц по приказу.' : ' падает на скользкой земле.')); }
    else if (fx === 'restrained') { mark(t, 'restrained'); if (sp.dmg) { var d = G.roll(sp.dmg).total; C.hitEnemy(st, t, d, sp.type); } log(cb, 'hit', t.name + ' опутан' + (sp.dmg ? ' и сдавлен' : '') + '.'); }
    else if (fx === 'outline') { mark(t, 'outlined'); log(cb, 'hit', t.name + ' очерчен призрачным огнём — по нему легко попасть.'); }
    else if (fx === 'incap') { if (m.boss) { log(cb, 'miss', t.name + ' слишком силён.'); return; } mark(t, 'incap'); t.incapAbil = sp.save || 'wis'; log(cb, 'hit', t.name + ' выведен из строя.'); }
    else if (fx === 'bane') { mark(t, 'bane'); log(cb, 'hit', t.name + ': судьба отворачивается от него.'); }
    else if (fx === 'slowed') { if (!CL.hasEC(t, 'slowed')) { t.ac -= 2; } mark(t, 'slowed'); log(cb, 'hit', t.name + ' замедлен.'); }
    else if (fx === 'fear') { if (m.boss) { mark(t, 'frightened'); log(cb, 'hit', t.name + ' испуган.'); return; } t.fled = true; cb.xp += Math.floor((m.xp || 0) / 2); log(cb, 'hit', t.name + ' в ужасе бежит.'); }
  });
};
// ---- features (buttons) ----
CL.BONUS_F = ['rage', 'rage_frenzy', 'insp', 'dirge', 'flurry', 'patient', 'martial', 'frenzy_atk', 'offhand', 'shroud', 'ash_step', 'vial', 'dirty', 'notrace', 'crow', 'retinue', 'whisper', 'quag', 'qmark', 'unshape', 'plague_wings', 'font_slot', 'cunning_hide'];
CL.FREE_F = ['reckless', 'smite', 'stun', 'ash_next', 'bell_next', 'quiver', 'toll', 'hurl_next', 'over_next', 'meta_quickened', 'meta_twinned', 'meta_heightened', 'meta_empowered', 'meta_off'];
CL.isMine = function (f) { return CL.BONUS_F.indexOf(f) >= 0 || CL.FREE_F.indexOf(f) >= 0 || CL.ACTION_F.indexOf(f) >= 0; };
CL.ACTION_F = ['lay', 'preserve', 'pyre', 'hush', 'intervention', 'sacred', 'unholy', 'seal', 'cleanse', 'candle', 'notfade', 'nimbus', 'pjudg', 'wild', 'spores', 'flock', 'requiem', 'kingmask', 'flask', 'last_pyre', 'abell', 'esleep', 'judgment', 'volley', 'wholeness', 'presence', 'breath', 'gseal', 'intim'];
CL.isBonus = function (f) { return CL.BONUS_F.indexOf(f) >= 0 || CL.FREE_F.indexOf(f) >= 0; };
CL.BEASTS = [{ id: 'wolf', name: 'Волк', lvl: 2, ac: 13, hp: 11, atk: ['укус', 4, '2d4+2', 'колющий'], n: 1 }, { id: 'black_bear', name: 'Чёрный медведь', lvl: 4, ac: 11, hp: 19, atk: ['укус и когти', 3, '2d4+2', 'рубящий'], n: 2 }, { id: 'brown_bear', name: 'Бурый медведь', lvl: 8, ac: 11, hp: 34, atk: ['когти и укус', 6, '2d6+4', 'рубящий'], n: 2 }];
CL.beastFor = function (c) { var l = CL.lv(c, 'druid'); return CL.BEASTS.filter(function (b) { return l >= b.lvl; }).pop(); };
var _damage2 = E.damage;
E.damage = function (c, amt, type, lg) { if (c.shape && amt > 0) { var a = Math.max(0, Math.floor(amt)); c.shape.hp -= a; if (c.shape.hp > 0) return a; var over = -c.shape.hp; if (lg) lg.push('Звериный облик рассыпается — ты снова в своём теле.'); c.shape = null; return over ? _damage2(c, over, type, lg) + (a - over) : a; } return _damage2(c, amt, type, lg); };
CL.aoeSave = function (st, abil, dc, dmg, type, label, n) { var cb = st.combat; alive(cb).slice(0, n || 6).forEach(function (t) { var s = CL.enemySave(t, abil, dc), d = G.roll(dmg).total; d = s.ok ? Math.floor(d / 2) : d; var got = C.hitEnemy(st, t, d, type); log(cb, s.ok ? 'miss' : 'hit', label + ': ' + t.name + ' — ' + got + (s.ok ? ' (спасся наполовину)' : '') + '.'); }); };
CL.feature = function (st, f, idx) {
  var c = st.pc, cb = st.combat, r = c.res, rolls = [], e = C.targetOk(cb, idx), cha = mod(c, 'cha'), bonus = function () { cb.bonusUsed = true; }, act = function () { cb.actionUsed = true; };
  var spend = function (k, n) { if ((r[k] || 0) < (n || 1)) return false; r[k] -= (n || 1); return true; };
  switch (f) {
    case 'rage': case 'rage_frenzy': if (!CL.raging(c) && (r.rage > 0)) { if (r.rage < 99) r.rage--; c.effects.rage = 10; if (f === 'rage_frenzy') c.effects.frenzy = 1; if (CL.has(c, 'ash_armor')) c.temp = Math.max(c.temp, CL.lv(c, 'barbarian')); c.conc = null; bonus(); log(cb, 'sys', 'ЯРОСТЬ! +' + CL.rageDmg(c) + ' к урону, сопротивление дробящему, колющему и рубящему' + (f === 'rage_frenzy' ? ', бешенство' : '') + '.'); } break;
    case 'reckless': cb.reckless = true; log(cb, 'sys', 'Безрассудная атака: преимущество на удары, но и враги бьют с преимуществом.'); break;
    case 'frenzy_atk': rolls = CL.extraAttack(st, idx, 0, 'Бешенство: удар бонусным действием.'); break;
    case 'insp': if (spend('insp')) { c.effects.insp = CL.inspDie(c); bonus(); log(cb, 'sys', 'Вдохновение (к' + CL.inspDie(c) + ') — к следующей атаке или спасброску.'); } break;
    case 'dirge': if (e && spend('insp')) { var s0 = CL.enemySave(e, 'wis', E.spellDC(c, 'bard')); bonus(); if (!s0.ok) { var dd = G.d(CL.inspDie(c)) + Math.max(0, cha); C.hitEnemy(st, e, dd, 'некротическая'); log(cb, 'hit', 'Плач по живым: ' + e.name + ' получает ' + dd + '.'); } else log(cb, 'miss', e.name + ' не слышит плача.'); } break;
    case 'flurry': if (spend('ki')) { cb.flurryOpen = true; rolls = CL.extraAttack(st, idx, { id: '_unarmed', qty: 1 }, 'Шквал ударов.', 2); cb.flurryOpen = false; cb.flurryUsed = true; } break;
    case 'martial': rolls = CL.extraAttack(st, idx, { id: '_unarmed', qty: 1 }, 'Боевые искусства: безоружный удар.'); cb.maUsed = true; break;
    case 'patient': if (spend('ki')) { c.effects.dodge = 1; bonus(); log(cb, 'sys', 'Терпеливая оборона.'); } break;
    case 'offhand': var oh = c.inv.filter(function (x) { return x.eq && x.slot === 'off'; })[0]; if (oh) { rolls = CL.extraAttack(st, idx, oh, 'Атака второй рукой.'); cb.offUsed = true; } break;
    case 'smite': cb.smite = true; log(cb, 'sys', 'Следующее попадание рукопашным оружием — божественная кара (тратится ячейка).'); break;
    case 'stun': cb.stunNext = true; log(cb, 'sys', 'Следующее попадание — ошеломляющий удар (1 ци).'); break;
    case 'ash_next': cb.ashNext = true; log(cb, 'sys', 'Следующее попадание — пепельный удар (1 ци).'); break;
    case 'bell_next': cb.bellNext = true; log(cb, 'sys', 'Следующее попадание — удар колокола (1 ци).'); break;
    case 'quiver': cb.quiverNext = true; log(cb, 'sys', 'Следующее попадание — дрожащая ладонь (3 ци).'); break;
    case 'toll': cb.tollNext = true; log(cb, 'sys', 'Следующее попадание — последний удар колокола (5 ци).'); break;
    case 'hurl_next': cb.hurlNext = true; log(cb, 'sys', 'Следующее попадание — бросок сквозь ад.'); break;
    case 'over_next': cb.overNext = true; log(cb, 'sys', 'Следующее заклинание — с максимальным уроном.'); break;
    case 'shroud': if (spend('ki', 2)) { cb.shroud = true; bonus(); log(cb, 'sys', 'Пепельный саван: атаки по тебе с помехой.'); } break;
    case 'ash_step': if (spend('ki', 2)) { cb.adv1 = true; bonus(); log(cb, 'sys', 'Пепельный шаг: ты возникаешь у врага за спиной.'); } break;
    case 'vial': if (spend('vial')) { cb.vialNext = true; bonus(); log(cb, 'sys', 'Клинок смазан чумной вытяжкой.'); } break;
    case 'dirty': if (e) { var ch1 = E.check(c, { skill: 'sleight', dc: 10 + C.enemyMod(e, 'wis') + G.d(20) - 10, noPractice: true }); rolls.push(ch1); bonus(); if (ch1.success) { cb.adv1 = true; log(cb, 'sys', 'Грязный приём удался: следующая атака с преимуществом.', ch1); } else log(cb, 'miss', 'Грязный приём не прошёл.', ch1); } break;
    case 'notrace': if (spend('noTrace')) { cb.hidden = true; bonus(); log(cb, 'sys', 'Ни следа: ты исчезаешь из виду.'); } break;
    case 'cunning_hide': rolls = C.feature(st, 'hide', idx); break;
    case 'crow': if (spend('crow')) { cb.adv1 = true; bonus(); log(cb, 'sys', 'Пепельный ворон бьёт крылом в лицо врагу.'); } break;
    case 'retinue': if (spend('retinue')) { cb.adv1 = true; bonus(); log(cb, 'sys', 'Призрачный ворон Курганного Князя кружит над врагом.'); } break;
    case 'whisper': if (e && spend('whisper')) { var sw = CL.enemySave(e, 'wis', E.spellDC(c, 'warlock')); bonus(); if (!sw.ok) { CL.addEC(e, 'frightened'); log(cb, 'hit', e.name + ' слышит шёпот Матери и дрожит.'); } else log(cb, 'miss', e.name + ' не слышит шёпота.'); } break;
    case 'quag': if (e && spend('quag')) { var sq = CL.enemySave(e, 'str', E.spellDC(c, 'ranger')); bonus(); if (!sq.ok) { CL.addEC(e, 'restrained'); e.saveDC = E.spellDC(c, 'ranger'); log(cb, 'hit', e.name + ' вязнет в трясине.'); } else log(cb, 'miss', e.name + ' выдирается из трясины.'); } break;
    case 'qmark': if (e) { cb.enemies.forEach(function (x) { x.qmark = false; }); e.qmark = true; bonus(); log(cb, 'sys', e.name + ' помечен карантинной меткой.'); } break;
    case 'plague_wings': if (e && spend('sorc', 3)) { var sp3 = CL.enemySave(e, 'con', E.spellDC(c, 'sorcerer')); bonus(); if (!sp3.ok) { CL.addEC(e, 'poisoned'); log(cb, 'hit', e.name + ' отравлен мором.'); } else log(cb, 'miss', e.name + ' устоял.'); } break;
    case 'unshape': c.shape = null; bonus(); log(cb, 'sys', 'Ты возвращаешься в свой облик.'); break;
    case 'font_slot': var lv = CL.fontToSlot(c); if (lv) { bonus(); log(cb, 'sys', 'Гибкое колдовство: создана ячейка ' + lv + ' круга.'); } break;
    case 'meta_quickened': case 'meta_twinned': case 'meta_heightened': case 'meta_empowered': cb.meta = f.slice(5); log(cb, 'sys', 'Метамагия на следующее заклинание: ' + CL.META[cb.meta][0] + '.'); break;
    case 'meta_off': cb.meta = null; break;
    // actions
    case 'lay': if (r.lay > 0) { var need = c.hpMax - c.hp, cure = (E.hasCond(c, 'poisoned') || E.hasCond(c, 'plague')) && r.lay >= 5; if (cure) { r.lay -= 5; E.delCond(c, 'poisoned'); E.delCond(c, 'plague'); } var h = Math.min(need, r.lay); r.lay -= h; E.heal(c, h); act(); log(cb, 'heal', 'Наложение рук: +' + h + ' хитов' + (cure ? ', болезнь и яд сняты' : '') + ' (осталось ' + r.lay + ').'); } break;
    case 'preserve': if (spend('channel')) { var cap = Math.floor(c.hpMax / 2), hh = Math.max(0, Math.min(5 * CL.lv(c, 'cleric'), cap - c.hp)); E.heal(c, hh); act(); log(cb, 'heal', 'Сохранение жизни: +' + hh + ' хитов.'); } break;
    case 'pyre': if (spend('channel')) { act(); CL.aoeSave(st, 'dex', E.spellDC(c, 'cleric'), '2d10+' + CL.lv(c, 'cleric'), 'огонь', 'Очищающий костёр'); } break;
    case 'hush': if (e && spend('channel')) { act(); var sh = CL.enemySave(e, 'wis', E.spellDC(c, 'cleric')); if (!sh.ok && !R.MONSTERS[e.key].boss) { e.skipOnce = true; log(cb, 'hit', 'Безмолвие: ' + e.name + ' цепенеет.'); } else log(cb, 'miss', e.name + ' стряхивает тишину.'); } break;
    case 'intervention': if (spend('intervention')) { act(); var roll = G.d(100), ok = CL.lv(c, 'cleric') >= 20 || roll <= CL.lv(c, 'cleric'); if (ok) { E.heal(c, c.hpMax); ['poisoned', 'plague', 'frightened', 'paralyzed'].forEach(function (k) { E.delCond(c, k); }); alive(cb).forEach(function (x) { if (R.MONSTERS[x.key].undead && !R.MONSTERS[x.key].boss) { x.fled = true; } }); log(cb, 'heal', 'Божественное вмешательство (' + roll + '): небо отвечает — раны закрываются, нежить бежит.'); } else { r.intervention = 1; log(cb, 'miss', 'Божественное вмешательство (' + roll + '): ответа нет.'); } } break;
    case 'sacred': if (spend('channel')) { c.effects.sacredW = Math.max(1, cha); act(); log(cb, 'sys', 'Священное оружие: +' + c.effects.sacredW + ' к атакам.'); } break;
    case 'unholy': if (spend('channel')) { act(); alive(cb).forEach(function (x) { var m = R.MONSTERS[x.key]; if (!m.undead && !m.fiend) return; var s = CL.enemySave(x, 'wis', E.spellDC(c, 'paladin')); if (!s.ok && !m.boss) { x.fled = true; cb.xp += Math.floor(m.xp / 2); log(cb, 'hit', x.name + ' бежит от твоей клятвы.'); } else log(cb, 'miss', x.name + ' выдерживает.'); }); } break;
    case 'seal': if (e && spend('channel')) { act(); var ss = CL.enemySave(e, 'wis', E.spellDC(c, 'paladin')); if (!ss.ok) { CL.addEC(e, 'restrained'); e.saveDC = E.spellDC(c, 'paladin'); log(cb, 'hit', 'Печать карантина сковывает ' + e.name + '.'); } else log(cb, 'miss', e.name + ' ломает печать.'); } break;
    case 'cleanse': if (spend('channel')) { act(); E.delCond(c, 'poisoned'); E.delCond(c, 'plague'); var hc = E.heal(c, 2 * CL.lv(c, 'paladin')); log(cb, 'heal', 'Очищение: +' + hc + ', болезнь и яд сняты.'); } break;
    case 'candle': if (spend('channel')) { c.effects.candle = 1; act(); log(cb, 'sys', 'Свеча в ночи: оружие горит светом.'); } break;
    case 'notfade': if (spend('channel')) { act(); var hn = E.heal(c, G.roll('2d8').total + CL.lv(c, 'paladin')); log(cb, 'heal', 'Не угаснет: +' + hn + '.'); } break;
    case 'nimbus': if (spend('nimbus')) { c.effects.nimbus = 10; act(); log(cb, 'sys', 'Святой нимб вспыхивает вокруг тебя.'); } break;
    case 'pjudg': if (spend(CL.has(c, 'last_dawn') ? 'lastDawn' : 'pjudg')) { c.effects.pjudg = 1; act(); log(cb, 'sys', CL.has(c, 'last_dawn') ? 'Последний рассвет.' : 'Чумной суд.'); } break;
    case 'wild': var b = CL.beastFor(c); if (b && spend('wild')) { if (r.wild >= 98) r.wild = 99; c.shape = { id: b.id, name: b.name, ac: b.ac, hp: b.hp, max: b.hp, atk: b.atk, n: b.n }; act(); cb.attacksLeft = b.n; log(cb, 'sys', 'Дикий облик: ' + b.name + ' (' + b.hp + ' хитов, КД ' + b.ac + ').'); } break;
    case 'spores': if (spend('spores')) { act(); alive(cb).forEach(function (x) { var s = CL.enemySave(x, 'con', E.spellDC(c, 'druid')); if (!s.ok && !R.MONSTERS[x.key].undead) { CL.addEC(x, 'poisoned'); log(cb, 'hit', x.name + ' кашляет спорами — отравлен.'); } }); } break;
    case 'flock': if (spend('flock')) { act(); CL.aoeSave(st, 'dex', E.spellDC(c, 'druid'), '3d8', 'колющий', 'Стая ворон'); } break;
    case 'requiem': if (spend('requiem')) { act(); alive(cb).forEach(function (x) { var m = R.MONSTERS[x.key], s = CL.enemySave(x, 'wis', E.spellDC(c, 'bard')); if (!s.ok && !m.boss) { x.fled = true; cb.xp += Math.floor(m.xp / 2); log(cb, 'hit', x.name + ' бежит от реквиема.'); } else log(cb, 'miss', x.name + ' выдерживает реквием.'); }); } break;
    case 'kingmask': if (spend('kingMask')) { act(); alive(cb).forEach(function (x) { var s = CL.enemySave(x, 'wis', E.spellDC(c, 'bard')); if (!s.ok && !R.MONSTERS[x.key].undead) { x.skipOnce = true; log(cb, 'hit', x.name + ' склоняет голову перед маской.'); } }); } break;
    case 'flask': if (spend('flask')) { act(); alive(cb).slice(0, 4).forEach(function (x) { var s = CL.enemySave(x, 'con', CL.dcOf(c, 'int')), d = G.roll('4d6').total; d = s.ok ? Math.floor(d / 2) : d; C.hitEnemy(st, x, d, 'яд'); if (!s.ok && !R.MONSTERS[x.key].undead) CL.addEC(x, 'poisoned'); log(cb, 'hit', 'Чумная склянка: ' + x.name + ' — ' + d + (s.ok ? '' : ', отравлен') + '.'); }); } break;
    case 'last_pyre': if (spend('ki', 4)) { act(); CL.aoeSave(st, 'dex', CL.kiDC(c), '8d6', 'огонь', 'Последний костёр'); } break;
    case 'abell': if (spend('abell')) { act(); alive(cb).forEach(function (x) { var s = CL.enemySave(x, 'wis', CL.kiDC(c)); if (!s.ok) { CL.addEC(x, 'frightened'); log(cb, 'hit', x.name + ' испуган набатом.'); } }); } break;
    case 'esleep': if (e && spend('esleep')) { act(); var se = CL.enemySave(e, 'wis', E.spellDC(c, 'warlock')); if (!se.ok && !R.MONSTERS[e.key].boss) { CL.addEC(e, 'asleep'); log(cb, 'hit', e.name + ' засыпает вечным сном.'); } else log(cb, 'miss', e.name + ' не засыпает.'); } break;
    case 'judgment': if (e && spend('judgment')) { act(); var sj = CL.enemySave(e, 'con', E.spellDC(c, 'warlock')), dj = G.roll('8d10').total; dj = sj.ok ? Math.floor(dj / 2) : dj; C.hitEnemy(st, e, dj, 'некротическая'); log(cb, 'hit', 'Курганный суд: ' + e.name + ' — ' + dj + '.'); } break;
    case 'volley': var vw = CL.hunterOpt(c, 11); alive(cb).forEach(function (x) { if (cb.over) return; var k = { n: cb.attacksLeft }; cb.attacksLeft = 1; rolls = rolls.concat(_attack(st, cb.enemies.indexOf(x), 0)); cb.attacksLeft = k.n; }); cb.actionUsed = true; log(cb, 'sys', vw === 'whirlwind' ? 'Вихрь клинков.' : 'Залп по всем врагам.'); break;
    case 'wholeness': if (spend('wholeness')) { act(); var hw = E.heal(c, 3 * CL.lv(c, 'monk')); log(cb, 'heal', 'Целостность тела: +' + hw + '.'); } break;
    case 'presence': if (spend('sorc', 5)) { act(); alive(cb).forEach(function (x) { var s = CL.enemySave(x, 'wis', E.spellDC(c, 'sorcerer')); if (!s.ok) { CL.addEC(x, 'frightened'); log(cb, 'hit', x.name + ' испуган драконьим величием.'); } }); } break;
    case 'intim': if (e) { act(); var si = CL.enemySave(e, 'wis', CL.dcOf(c, 'cha')); if (!si.ok && !R.MONSTERS[e.key].boss) { CL.addEC(e, 'frightened'); log(cb, 'hit', e.name + ' испуган твоим видом.'); } else log(cb, 'miss', e.name + ' не дрогнул.'); } break;
    case 'breath': if (spend('breath')) { act(); var rd = CL.raceData(c), nd = c.lvl >= 16 ? 5 : c.lvl >= 11 ? 4 : c.lvl >= 6 ? 3 : 2; CL.aoeSave(st, rd.breathSave || 'dex', CL.dcOf(c, 'con'), nd + 'd6', rd.breathType || 'огонь', 'Дыхание (' + (rd.breathType || 'огонь') + ')', 3); } break;
    case 'gseal': if (spend('gseal')) { c.effects.greatSeal = 1; act(); log(cb, 'sys', 'Великая печать: сопротивление всему урону.'); } break;
  }
  return rolls;
};
CL.fontToSlot = function (c, lvl) { var cost = { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 }; lvl = lvl || 1; for (var l = lvl; l >= 1; l--) { if ((c.res.sorc || 0) >= cost[l] && c.slotsMax.length >= l) { c.res.sorc -= cost[l]; c.slots[l - 1] = (c.slots[l - 1] || 0) + 1; return l; } } return 0; };
CL.slotToFont = function (c, lvl) { var max = CL.resMax(c, 'sorc'); for (var i = (lvl || 1) - 1; i < c.slots.length; i++) if (c.slots[i] > 0) { c.slots[i]--; c.res.sorc = Math.min(max, (c.res.sorc || 0) + i + 1); return i + 1; } return 0; };
// ---- buttons for the combat bar ----
CL.buttons = function (st) {
  var c = st.pc, cb = st.combat, r = c.res, M = [], B = [], F = [], b = function (arr, f, t) { arr.push('<button data-f="' + f + '">' + t + '</button>'); };
  var act = !cb.actionUsed, bon = !cb.bonusUsed, melee = (function () { var w = E.equipped(c, 'weapon'); return !w || (R.ITEMS[w.id].props || []).indexOf('ranged') < 0; })();
  if (CL.lv(c, 'barbarian') && bon && !CL.raging(c) && r.rage > 0) { b(B, 'rage', 'Ярость (' + (r.rage >= 99 ? '∞' : r.rage) + ')'); if (CL.has(c, 'frenzy')) b(B, 'rage_frenzy', 'Ярость с бешенством'); }
  if (CL.lv(c, 'barbarian') >= 2 && act && !cb.reckless) b(F, 'reckless', 'Безрассудно');
  if (CL.raging(c) && c.effects.frenzy && bon && cb.actionUsed && !cb.over) b(B, 'frenzy_atk', 'Удар в бешенстве');
  if (r.insp > 0 && bon && !c.effects.insp) b(B, 'insp', 'Вдохновить себя (к' + CL.inspDie(c) + ')');
  if (CL.has(c, 'dirge') && r.insp > 0 && bon) b(B, 'dirge', 'Плач по живым');
  if (CL.lv(c, 'monk')) { if (cb.actionUsed && bon && !cb.maUsed) b(B, 'martial', 'Безоружный удар (бонус)'); if (cb.actionUsed && bon && r.ki > 0) b(B, 'flurry', 'Шквал ударов (1 ци)'); if (bon && r.ki > 0) b(B, 'patient', 'Терпеливая оборона (1 ци)'); if (CL.lv(c, 'monk') >= 5 && r.ki > 0 && !cb.stunNext && act) b(F, 'stun', 'Ошеломить при попадании'); }
  if (CL.has(c, 'ash_strike') && r.ki > 0 && !cb.ashNext) b(F, 'ash_next', 'Пепельный удар'); if (CL.has(c, 'shroud') && r.ki >= 2 && bon) b(B, 'shroud', 'Саван (2 ци)'); if (CL.has(c, 'ash_step') && r.ki >= 2 && bon) b(B, 'ash_step', 'Пепельный шаг (2 ци)');
  if (CL.has(c, 'bell_strike') && r.ki > 0 && !cb.bellNext) b(F, 'bell_next', 'Удар колокола'); if (CL.has(c, 'quivering') && r.ki >= 3 && !cb.quiverNext) b(F, 'quiver', 'Дрожащая ладонь'); if (CL.has(c, 'last_toll') && r.ki >= 5 && !cb.tollNext) b(F, 'toll', 'Последний удар');
  var off = c.inv.filter(function (x) { return x.eq && x.slot === 'off'; })[0]; if (off && cb.actionUsed && bon && !cb.offUsed) b(B, 'offhand', 'Атака второй рукой');
  if (CL.lv(c, 'paladin') >= 2 && !cb.smite && melee && ((c.slots || []).some(function (v) { return v > 0; }) || c.pact && c.pact.cur > 0)) b(F, 'smite', 'Кара на попадание');
  if (r.lay > 0 && act && c.hp < c.hpMax) b(M, 'lay', 'Наложение рук (' + r.lay + ')');
  if (r.channel > 0 && act) { if (CL.subOfCls(c, 'cleric') === 'life') b(M, 'preserve', 'Сохранение жизни'); if (CL.subOfCls(c, 'cleric') === 'ash') b(M, 'pyre', 'Очищающий костёр'); if (CL.subOfCls(c, 'cleric') === 'silent') b(M, 'hush', 'Безмолвие');
    if (CL.lv(c, 'paladin') >= 3) { var po = CL.subOfCls(c, 'paladin'); if (po === 'devotion') { b(M, 'sacred', 'Священное оружие'); b(M, 'unholy', 'Изгнание нечестивых'); } if (po === 'quarantine') { b(M, 'seal', 'Печать карантина'); b(M, 'cleanse', 'Очищение'); } if (po === 'last_light') { b(M, 'candle', 'Свеча в ночи'); b(M, 'notfade', 'Не угаснет'); } } }
  if (r.intervention > 0 && act) b(M, 'intervention', 'Божественное вмешательство');
  if (r.nimbus > 0 && act) b(M, 'nimbus', 'Святой нимб'); if ((r.pjudg > 0 || r.lastDawn > 0) && act) b(M, 'pjudg', CL.has(c, 'last_dawn') ? 'Последний рассвет' : 'Чумной суд');
  if (CL.lv(c, 'druid') >= 2 && !c.shape && r.wild > 0 && act && CL.beastFor(c)) b(M, 'wild', 'Дикий облик: ' + CL.beastFor(c).name);
  if (c.shape && bon) b(B, 'unshape', 'Сбросить облик');
  if (r.spores > 0 && act) b(M, 'spores', 'Споровое облако'); if (r.flock > 0 && act) b(M, 'flock', 'Стая ворон'); if (r.crow > 0 && bon) b(B, 'crow', 'Вестник-ворон');
  if (r.requiem > 0 && act) b(M, 'requiem', 'Реквием'); if (r.kingMask > 0 && act) b(M, 'kingmask', 'Маска короля');
  if (r.vial > 0 && bon && !cb.vialNext) b(B, 'vial', 'Склянка на клинок'); if (r.flask > 0 && act) b(M, 'flask', 'Чумная склянка'); if (CL.has(c, 'dirty_trick') && bon) b(B, 'dirty', 'Грязный приём'); if (r.noTrace > 0 && bon) b(B, 'notrace', 'Ни следа');
  if (CL.lv(c, 'rogue') >= 2 && c.cls !== 'rogue' && bon) b(B, 'cunning_hide', 'Спрятаться (бонус)');
  if (r.last_pyre !== undefined) { } if (CL.has(c, 'last_pyre') && r.ki >= 4 && act) b(M, 'last_pyre', 'Последний костёр (4 ци)'); if (r.abell > 0 && act) b(M, 'abell', 'Набат');
  if (r.whisper > 0 && bon) b(B, 'whisper', 'Шёпот Матери'); if (r.esleep > 0 && act) b(M, 'esleep', 'Вечный сон'); if (r.retinue > 0 && bon) b(B, 'retinue', 'Свита из праха'); if (r.judgment > 0 && act) b(M, 'judgment', 'Курганный суд'); if (r.hurl > 0 && !cb.hurlNext) b(F, 'hurl_next', 'Бросок сквозь ад');
  if (r.quag > 0 && bon) b(B, 'quag', 'Трясина'); if (CL.has(c, 'qmark') && bon) b(B, 'qmark', 'Карантинная метка');
  if (CL.hunterOpt(c, 11) && act) b(M, 'volley', CL.hunterOpt(c, 11) === 'whirlwind' ? 'Вихрь' : 'Залп');
  if (r.wholeness > 0 && act && c.hp < c.hpMax) b(M, 'wholeness', 'Целостность тела');
  if (CL.has(c, 'presence') && r.sorc >= 5 && act) b(M, 'presence', 'Драконье присутствие'); if (CL.has(c, 'plague_wings') && r.sorc >= 3 && bon) b(B, 'plague_wings', 'Мор на крыльях');
  if (CL.lv(c, 'sorcerer') >= 2 && r.sorc >= 2 && bon) b(B, 'font_slot', 'Очки → ячейка');
  ((c.ch && c.ch.meta) || []).forEach(function (m) { if (['quickened', 'twinned', 'heightened', 'empowered'].indexOf(m) >= 0 && r.sorc >= Math.max(1, CL.META[m][1]) && cb.meta !== m) b(F, 'meta_' + m, CL.META[m][0].split(' ')[0]); }); if (cb.meta) b(F, 'meta_off', 'Без метамагии');
  if (CL.has(c, 'intim_presence') && act) b(M, 'intim', 'Пугающее присутствие');
  if ((r.overch > 0 || r.decay > 0) && !cb.overNext) b(F, 'over_next', CL.has(c, 'overchannel') ? 'Перегрузка' : 'Распад');
  if (r.gseal > 0 && act) b(M, 'gseal', 'Великая печать');
  if (r.breath > 0 && act) b(M, 'breath', 'Дыхание (' + (CL.raceData(c).breathType || 'огонь') + ')');
  return { main: M, bonus: B, free: F };
};
CL.bonusLeft = function (st) { var bt = CL.buttons(st); return bt.bonus.length > 0; };
// ---- patch hooks for older code paths ----
var _feature = C.feature;
C.feature = function (st, f, idx) { var c = st.pc, cb = st.combat; if (CL.isMine(f)) return CL.feature(st, f, idx); var r = _feature(st, f, idx);
  if (f === 'secondWind' && CL.has(c, 'rally')) { var t = CL.lv(c, 'fighter'); if (t > c.temp) { c.temp = t; log(cb, 'sys', 'Клич знамени: ' + t + ' временных хитов.'); } }
  if (f === 'actionSurge' && CL.has(c, 'glory')) { var h = E.heal(c, 2 * CL.lv(c, 'fighter')); if (h) log(cb, 'heal', 'Неувядающая слава: +' + h + '.'); }
  return r; };
})();

// a3zz_zones: v0.6.1 SRD text combat with distance zones (вплотную / близко / далеко / очень далеко).
// Engine-owned: movement and its costs, action / bonus action / reaction economy, opportunity attacks, reach, ranges and cover,
// concentration, the 15 SRD conditions with exhaustion levels, grapple and shove, readied actions, class reactions and zone-aware enemy AI.
(function () {
var R = G.R, E = G.E, C = G.C, CL = G.CL, ZN = G.ZN = {};
var log = function (cb, t, s, r) { C.log(cb, t, s, r); };
var esc = function (s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); };
var alive = function (cb) { return C.alive(cb); };
ZN.NAMES = ['вплотную', 'близко', 'далеко', 'очень далеко'];
ZN.SHORT = ['5 фт', '≈30 фт', '≈60 фт', '150+ фт'];
ZN.FT = [5, 30, 60, 150];
ZN.COST = [20, 40, 80]; // feet to cross between band i+1 and band i (a full move always crosses one band)
// ---- the 15 SRD conditions (+ exhaustion levels) ----
ZN.COND15 = ['blinded', 'charmed', 'deafened', 'frightened', 'grappled', 'incapacitated', 'invisible', 'paralyzed', 'petrified', 'poisoned', 'prone', 'restrained', 'stunned', 'unconscious', 'exhausted'];
var CN = { blinded: 'Ослеплён', charmed: 'Очарован', deafened: 'Оглох', frightened: 'Испуган', grappled: 'Схвачен', incapacitated: 'Недееспособен', invisible: 'Невидим', paralyzed: 'Парализован', petrified: 'Окаменел', poisoned: 'Отравлен', prone: 'Сбит с ног', restrained: 'Опутан', stunned: 'Ошеломлён', unconscious: 'Без сознания', exhausted: 'Истощение', incap: 'Недееспособен', asleep: 'Спит', outlined: 'Подсвечен', bane: 'Порча', slowed: 'Замедлен', fear: 'Испуган' };
Object.keys(CN).forEach(function (k) { if (!R.CONDITIONS[k]) R.CONDITIONS[k] = CN[k]; });
ZN.COND_RULES = {
  blinded: 'автопровал проверок зрения; атаки по нему с преимуществом, его атаки с помехой',
  charmed: 'не может атаковать очаровавшего',
  deafened: 'автопровал проверок слуха',
  frightened: 'помеха на атаки и проверки, нельзя приближаться к источнику страха',
  grappled: 'скорость 0',
  incapacitated: 'нет действий и реакций',
  invisible: 'его атаки с преимуществом, атаки по нему с помехой',
  paralyzed: 'недееспособен, автопровал Сил/Лов, атаки по нему с преимуществом, вплотную — крит',
  petrified: 'недееспособен, сопротивление всему урону, автопровал Сил/Лов, атаки по нему с преимуществом',
  poisoned: 'помеха на атаки и проверки',
  prone: 'вплотную атаки по нему с преимуществом, издалека — с помехой; встать стоит половину скорости',
  restrained: 'скорость 0, его атаки и спасброски Лов с помехой, атаки по нему с преимуществом',
  stunned: 'недееспособен, автопровал Сил/Лов, атаки по нему с преимуществом',
  unconscious: 'недееспособен, лежит, автопровал Сил/Лов, атаки по нему с преимуществом, вплотную — крит',
  exhausted: '1: помеха на проверки; 2: скорость/2; 3: помеха на атаки и спасброски; 4: макс. хиты/2; 5: скорость 0; 6: смерть'
};
ZN.ALIAS = { incap: 'incapacitated', asleep: 'unconscious', fear: 'frightened' };
ZN.has = function (x, k) { var cs = (x && x.cond) || []; if (cs.indexOf(k) >= 0) return true; for (var a in ZN.ALIAS) if (ZN.ALIAS[a] === k && cs.indexOf(a) >= 0) return true; return false; };
ZN.isHero = function (x) { return x && x.hpMax !== undefined; };
ZN.incap = function (x) { if (!x) return true; if (['incapacitated', 'paralyzed', 'stunned', 'unconscious', 'petrified'].some(function (k) { return ZN.has(x, k); })) return true; return ZN.isHero(x) ? x.hp <= 0 : false; };
ZN.autoFailE = function (e, abil) { return (abil === 'str' || abil === 'dex') && ['paralyzed', 'stunned', 'unconscious', 'petrified'].some(function (k) { return ZN.has(e, k); }); };
ZN.exh = function (c) { return E.hasCond(c, 'exhausted') ? Math.max(1, c.exh || 1) : 0; };
// exhaustion as levels: each addCond('exhausted') adds a level, each delCond removes one (a long rest calls it once)
var _add = E.addCond, _del = E.delCond;
E.addCond = function (c, k) { if (k === 'exhausted') { var had = E.hasCond(c, 'exhausted'); c.exh = had ? Math.min(6, Math.max(1, c.exh || 1) + 1) : 1; if (!had) _add(c, k); if (c.exh >= 6) { c.hp = 0; c.dead = true; } return true; } return _add(c, k); };
E.delCond = function (c, k) { if (k === 'exhausted' && E.hasCond(c, 'exhausted') && (c.exh || 1) > 1) { c.exh--; return true; } if (k === 'exhausted') c.exh = 0; return _del(c, k); };
var _heal = E.heal;
E.heal = function (c, amt) { var r = _heal(c, amt); if (ZN.exh(c) >= 4 && c.hp > Math.floor(c.hpMax / 2)) { var over = c.hp - Math.floor(c.hpMax / 2); c.hp -= over; r = Math.max(0, r - over); } return r; };
// ---- monster movement / reach / ranged data ----
var T = function (sp, o) { o = o || {}; o.sp = sp; return o; };
ZN.MON = { zombie: T(20), ghoul: T(30), skeleton: T(30, { rng: ['короткий лук', 4, '1d6+2', 'колющий', 80, 320], role: 'skirm' }), cultist: T(30), fanatic: T(30, { role: 'caster' }),
  bandit: T(30, { rng: ['лёгкий арбалет', 3, '1d8+1', 'колющий', 80, 320], role: 'skirm' }), captain: T(30, { rng: ['метательный кинжал', 5, '1d4+3', 'колющий', 20, 60], react: 'parry' }), thug: T(30),
  guard: T(30, { reach: 10, rng: ['тяжёлый арбалет', 3, '1d10', 'колющий', 100, 400] }), veteran: T(30, { rng: ['тяжёлый арбалет', 3, '1d10', 'колющий', 100, 400], react: 'parry' }),
  wolf: T(40), dire_wolf: T(50, { size: 3 }), rat: T(30, { size: 0 }), rat_swarm: T(30, { swarm: true }), wight: T(30, { rng: ['длинный лук', 4, '1d8+2', 'колющий', 150, 600] }),
  shadow: T(40, { stealth: true }), ghast: T(30), flagellant: T(30, { reach: 10 }), mastiff: T(40), specter: T(50, { fly: true }), ogre: T(40, { size: 3, rng: ['метательное копьё', 6, '2d6+4', 'колющий', 30, 120] }),
  plague_knight: T(30, { react: 'parry' }), boss_silvestr: T(30), boss_vedana: T(30), royal_guard: T(30, { reach: 10, react: 'parry' }), gladiator: T(30, { rng: ['копьё (бросок)', 7, '2d6+4', 'колющий', 20, 60], react: 'parry' }),
  wraith: T(60, { fly: true }), vampire_spawn: T(30), troll: T(30, { reach: 10, size: 3 }), court_mage: T(30, { role: 'caster', ranged: [0], react: 'shield' }),
  assassin: T(30, { rng: ['лёгкий арбалет', 6, '1d8+3', 'колющий', 80, 320], stealth: true, meleeSave: true }), deva: T(30, { fly: true }), warlord: T(30, { react: 'parry' }),
  archmage: T(30, { role: 'caster', ranged: [0], react: 'shield' }), ash_dragon: T(80, { reach: 10, size: 4, fly: true }), pit_fiend: T(30, { reach: 10, size: 3, fly: true }), ash_lich: T(30, { role: 'caster', react: 'shield' }), avatar: T(60, { reach: 10, size: 3 }) };
ZN.mon = function (e) { return ZN.MON[e.key] || T(30); };
if (R.MONSTERS.ogre && R.MONSTERS.ogre.atk[0] && !R.MONSTERS.ogre.atk[0][4]) R.MONSTERS.ogre.atk[0][4] = 'grapple:13';
ZN.sizeOf = function (e) { var z = ZN.mon(e).size; return z === undefined ? 2 : z; };
ZN.heroSize = function (c) { var rd = CL.raceData ? CL.raceData(c) : {}; return rd && rd.small ? 1 : 2; };
ZN.athl = function (e) { var m = R.MONSTERS[e.key], a = (m.atk && m.atk[0] && m.atk[0][1]) || 2; return Math.max(a - 1, C.enemyMod(e, 'dex')); };
// ---- weapons and spells: reach and range ----
ZN.WR = { shortbow: [80, 320], longbow: [150, 600], light_crossbow: [80, 320], heavy_crossbow: [100, 400], hand_crossbow: [30, 120], sling: [30, 120], dart: [20, 60], javelin: [30, 120], spear: [20, 60], trident: [20, 60] };
ZN.weaponInfo = function (w) { var d = R.ITEMS[(w || {}).id] || { props: [] }, p = d.props || [], id = (w || {}).id;
  var ranged = p.indexOf('ranged') >= 0, thrown = p.indexOf('thrown') >= 0;
  return { melee: !ranged, thrown: thrown, reach: p.indexOf('reach') >= 0 ? 10 : 5, light: p.indexOf('light') >= 0, range: ZN.WR[id] || (ranged ? [80, 320] : thrown ? [20, 60] : [5, 5]), name: d.name }; };
ZN.SPR = { sacred_flame: 60, ray_of_frost: 60, hold_person: 60, sleep: 90, fireball: 150, shatter: 60, burning_hands: 15, thunderwave: 15, cone_of_cold: 60, lightning_bolt: 100, poison_spray: 10, vicious_mockery: 60, acid_splash: 60, produce_flame: 30,
  dissonant_whispers: 60, command: 60, charm_person: 30, color_spray: 15, hideous_laughter: 30, bane: 30, flaming_sphere: 60, moonbeam: 120, heat_metal: 60, web: 60, acid_arrow: 90, hypnotic_pattern: 120, stinking_cloud: 90, slow: 120, fear: 30,
  bestow_curse: 5, sleet_storm: 150, confusion: 90, black_tentacles: 90, destructive_wave: 30, dominate_person: 60, sunbeam: 60, blade_barrier: 90, irresistible_dance: 30, prismatic_spray: 60, dominate_monster: 60, feeblemind: 150, blight: 30,
  banishment: 60, guardian_of_faith: 30, flame_strike: 60, hold_monster: 90, insect_plague: 300, chain_lightning: 150, disintegrate: 60, harm: 60, circle_of_death: 150, finger_of_death: 60, fire_storm: 150, delayed_blast_fireball: 150,
  sunburst: 150, incendiary_cloud: 150, power_word_stun: 60, meteor_swarm: 999, storm_of_vengeance: 999, power_word_kill: 60, ice_storm: 300, entangle: 90, faerie_fire: 60, hex: 90, hunters_mark: 90, ray_of_sickness: 60, hellish_rebuke: 60, wall_of_fire: 120 };
ZN.AREA = { burning_hands: 'cone', thunderwave: 'cone', color_spray: 'cone', fear: 'cone', cone_of_cold: 'cone60', prismatic_spray: 'cone60', lightning_bolt: 'line', destructive_wave: 'self', sunburst: 'self', circle_of_death: 'sphere' };
if (R.SPELLS.expeditious_retreat) { R.SPELLS.expeditious_retreat.conc = true; R.SPELLS.expeditious_retreat.fx = 'exp_retreat'; }
if (R.SPELLS.misty_step) R.SPELLS.misty_step.fx = 'misty';
ZN.SELF = { misty_step: 1, expeditious_retreat: 1, longstrider: 1, invisibility: 1 };
ZN.spellRange = function (id) { var sp = R.SPELLS[id] || {}; if (sp.melee) return 5; return ZN.SPR[id] || 120; };
ZN.targeted = function (sp) { return ['attack', 'auto', 'save', 'control', 'pwk'].indexOf(sp.t) >= 0 || sp.fx === 'hex'; };
// ---- positions ----
ZN.z = function (e) { if (e.zone === undefined || e.zone === null) e.zone = 1; return e.zone; };
ZN.dist = function (e) { var z = ZN.z(e); return z === 0 ? (e.edge ? 10 : 5) : ZN.FT[z]; };
ZN.heroReach = function (c) { var w = E.equipped(c, 'weapon'); return ZN.weaponInfo(w).melee ? ZN.weaponInfo(w).reach : 5; };
ZN.note = function (cb, s) { cb.znotes = cb.znotes || []; if (cb.znotes.indexOf(s) < 0 && cb.znotes.length < 10) cb.znotes.push(s); };
ZN.speed = function (c) {
  var rd = CL.raceData ? CL.raceData(c) : null, s = (rd && rd.speed) || (R.RACES[c.race] || {}).speed || 30;
  var arm = E.equipped(c, 'armor'), heavy = arm && R.ITEMS[arm.id] && R.ITEMS[arm.id].dexMax === 0, ml = CL.lv(c, 'monk');
  if (ml >= 2 && !arm && !E.equipped(c, 'shield')) s += ml >= 18 ? 30 : ml >= 14 ? 25 : ml >= 10 ? 20 : ml >= 6 ? 15 : 10;
  if (CL.lv(c, 'barbarian') >= 5 && !heavy) s += 10;
  if (G.IS && G.IS.strShort && G.IS.strShort(c)) s -= 10;
  if (c.effects && c.effects.longstrider) s += 10;
  if (c.effects && c.effects.haste) s *= 2;
  var x = ZN.exh(c); if (x >= 5) return 0; if (x >= 2) s = Math.floor(s / 2);
  if (ZN.has(c, 'grappled') || ZN.has(c, 'restrained') || ZN.incap(c)) return 0;
  return Math.max(0, s);
};
ZN.ensure = function (st) { var cb = st && st.combat; if (!cb) return null; ZN.st = st; if (!cb.zinit) ZN.init(st, ZN._opts || {}); cb.enemies.forEach(function (e) { ZN.z(e); }); return cb; };
ZN.DIST = { melee: 0, 'вплотную': 0, close: 1, 'близко': 1, far: 2, 'далеко': 2, veryfar: 3, 'очень далеко': 3 };
ZN.init = function (st, opts) {
  var c = st.pc, cb = st.combat; cb.zinit = true; opts = opts || {};
  var d = typeof opts.dist === 'number' ? opts.dist : ZN.DIST[String(opts.dist || '').toLowerCase()];
  cb.enemies.forEach(function (e) { var zm = ZN.mon(e), role = zm.role || 'melee';
    e.zone = d !== undefined ? d : ((role === 'caster' || role === 'skirm') ? 2 : 1); e.edge = false;
    e.cover = (role === 'caster' || role === 'skirm') && e.zone >= 2 ? 2 : 0;
    if (zm.stealth && !opts.ambush) { e.hidden = true; e.stealthDC = 12 + (R.MONSTERS[e.key].dex || 0); } });
  cb.auto = { shield: true, counter: true, rebuke: true, oa: true }; cb.pcCover = 0; cb.znotes = []; cb.ready = null;
  ZN.heroTurnStart(st, true);
  var al = alive(cb), zs = al.map(function (e) { return e.name + ' — ' + ZN.NAMES[ZN.z(e)]; });
  log(cb, 'sys', 'Позиции: ' + zs.join('; ') + (al.some(function (e) { return e.hidden; }) ? '. Кто-то прячется во тьме.' : '.'));
};
ZN.heroTurnStart = function (st, first) {
  var c = st.pc, cb = st.combat; cb.speed = ZN.speed(c); cb.move = cb.speed; cb.moved = 0; cb.disengaged = false; cb.lightAtk = false; cb.bonusSpell = false; cb.actSpellLvl = 0;
  if (cb.ready && !first) { var rd = cb.ready; cb.ready = null; if (rd.kind === 'spell') { if (c.conc === rd.id && rd.holding) c.conc = null; ZN.spendSlot(c, rd.id); log(cb, 'sys', 'Подготовленное заклинание «' + R.SPELLS[rd.id].name + '» так и не понадобилось — ячейка потрачена.'); } else log(cb, 'sys', 'Подготовленный удар не понадобился.'); }
  if (ZN.has(c, 'grappled')) { var g = cb.enemies[c.grappledBy]; if (!g || g.dead || g.fled || ZN.z(g) !== 0 || ZN.incap(g)) { E.delCond(c, 'grappled'); c.grappledBy = null; log(cb, 'sys', 'Хватка разжалась — ты свободен.'); cb.speed = ZN.speed(c); cb.move = cb.speed; } }
  cb.enemies.forEach(function (e) { if (ZN.has(e, 'grappled') && e.grappledBy === 'pc' && (ZN.incap(c) || ZN.z(e) !== 0)) { CL.delEC(e, 'grappled'); e.grappledBy = null; } });
  if (ZN.exh(c) >= 4 && c.hp > Math.floor(c.hpMax / 2)) c.hp = Math.floor(c.hpMax / 2);
};
ZN.spendSlot = function (c, id) { var sp = R.SPELLS[id]; if (!sp || !sp.lvl) return; var s = C.slotFor(c, sp.lvl); if (s >= 0) c.slots[s]--; else if (c.pact && c.pact.cur > 0) c.pact.cur--; };
ZN.canStep = function (cb, cost) { return cb.move >= cost || (cb.moved === 0 && cb.move > 0 && cb.move >= cb.speed); };
ZN.spend = function (cb, cost) { var used = Math.min(cb.move, cost); cb.move -= used; cb.moved += used; };
ZN.canReact = function (e) { return e && !e.dead && !e.fled && !e.reacted && !ZN.incap(e) && !ZN.has(e, 'charmed'); };
ZN.dragged = function (e) { return ZN.has(e, 'grappled') && e.grappledBy === 'pc'; };
ZN.meleeAtk = function (e) { var m = R.MONSTERS[e.key], zm = ZN.mon(e); for (var i = 0; i < m.atk.length; i++) { var a = m.atk[i]; if ((!a[4] || a[4].indexOf('save:') !== 0) && (zm.ranged || []).indexOf(i) < 0) return a; } return null; };
ZN.why0 = function (c) { return ZN.has(c, 'grappled') ? 'тебя держат' : ZN.has(c, 'restrained') ? 'ты опутан' : ZN.exh(c) >= 5 ? 'истощение' : ZN.incap(c) ? 'ты недееспособен' : 'нет скорости'; };
// ---- hero movement ----
ZN.standUp = function (st) { var c = st.pc, cb = st.combat; if (!E.hasCond(c, 'prone')) return true; var cost = Math.ceil(cb.speed / 2); if (cb.speed <= 0 || cb.move < cost) { log(cb, 'sys', 'Чтобы встать, нужно ' + cost + ' фт движения — их нет.'); return false; } ZN.spend(cb, cost); E.delCond(c, 'prone'); log(cb, 'sys', 'Ты поднимаешься на ноги (−' + cost + ' фт).'); return true; };
ZN.provoke = function (st, list) { var cb = st.combat; if (!list.length) return; if (cb.disengaged) { log(cb, 'sys', 'Ты отходишь, не открываясь, — ударов вдогонку нет.'); return; }
  list.forEach(function (e) { if (cb.over || st.pc.hp <= 0 || !ZN.canReact(e)) return; if (ZN.dist(e) > (ZN.mon(e).reach || 5)) return; var a = ZN.meleeAtk(e); if (!a) return; e.reacted = true; log(cb, 'enemy', e.name + ' бьёт вдогонку — атака по возможности.'); ZN.note(cb, 'герой получил атаку по возможности'); ZN.enemyAttack(st, e, a, { oa: true }); }); };
ZN.approach = function (st, idx, quiet) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb) return false; var e = cb.enemies[idx]; if (!e || e.dead || e.fled) e = alive(cb).sort(function (a, b) { return ZN.z(a) - ZN.z(b); })[0]; if (!e) return false;
  if (c.hp <= 0 || ZN.incap(c)) { log(cb, 'sys', 'Ты не можешь двигаться.'); return false; }
  if (ZN.has(c, 'frightened')) { log(cb, 'sys', 'Страх не даёт тебе приблизиться к врагу.'); return false; }
  if (ZN.speed(c) <= 0) { log(cb, 'sys', 'Ты не можешь сдвинуться с места: ' + ZN.why0(c) + '.'); return false; }
  var z = ZN.z(e), reach = ZN.heroReach(c);
  if (z === 0 && !(e.edge && reach < 10)) { if (!quiet) log(cb, 'sys', e.name + ' уже вплотную.'); return false; }
  if (!ZN.standUp(st)) return false;
  var cost = z === 0 ? 5 : (z === 1 && reach >= 10 ? 15 : ZN.COST[z - 1]);
  if (!ZN.canStep(cb, cost)) { log(cb, 'sys', 'Не хватает движения (' + cb.move + ' фт), чтобы подойти к ' + e.name + ': нужно ' + cost + ' фт — возьми рывок.'); return false; }
  var others = alive(cb).filter(function (x) { return x !== e && ZN.z(x) === 0 && !ZN.dragged(x); });
  if (z > 0) { ZN.provoke(st, others); if (cb.over || c.hp <= 0) return true; others.forEach(function (x) { x.zone = 1; x.edge = false; }); }
  ZN.spend(cb, cost); var from = ZN.NAMES[z];
  if (z === 0) e.edge = false; else { e.zone = z - 1; e.edge = e.zone === 0 && reach >= 10 && z === 1; }
  cb.pcCover = 0;
  log(cb, 'sys', 'Ты сближаешься с ' + e.name + ': ' + from + ' → ' + ZN.NAMES[e.zone] + (e.edge ? ' (10 фт, на длину древка)' : '') + ' (−' + cost + ' фт, осталось ' + cb.move + ').');
  return true;
};
// v0.6.1: zone-aware flight. Enemies all far (band 2+) -> you slip away without a check; otherwise adjacent enemies get opportunity attacks
// (unless you disengaged), then the old Athletics/Acrobatics check. A failed attempt spends the action and the movement.
(function () { var _flee = G.C.flee; G.C.flee = function (st, magic) { var c = st.pc, cb = st.combat; if (!cb || magic) return _flee.apply(this, arguments);
  if (c.hp <= 0 || ZN.incap(c)) { log(cb, 'miss', 'Сейчас ты не можешь бежать.'); return []; }
  if ((cb.speed || 0) <= 0 || (cb.move || 0) <= 0 && !cb.disengaged) { if ((cb.speed || 0) <= 0) { log(cb, 'miss', 'Бежать не выйдет — ты не можешь сдвинуться с места.'); return []; } }
  var al = G.C.alive(cb); if (al.every(function (e) { return ZN.z(e) >= 2; })) { log(cb, 'sys', 'Враги далеко — ты уходишь, пока они не сократили дистанцию.'); cb.over = true; cb.result = 'fled'; return []; }
  ZN.provoke(st, al.filter(function (e) { return ZN.z(e) === 0 && !ZN.incap(e); })); if (cb.over || c.hp <= 0) return [];
  var r = _flee.apply(this, arguments); if (!cb.over) { cb.move = 0; } return r; }; })();

ZN.retreat = function (st, quiet) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb) return false;
  if (c.hp <= 0 || ZN.incap(c)) { log(cb, 'sys', 'Ты не можешь двигаться.'); return false; }
  if (ZN.speed(c) <= 0) { log(cb, 'sys', 'Ты не можешь сдвинуться с места: ' + ZN.why0(c) + '.'); return false; }
  if (!ZN.standUp(st)) return false;
  var movers = alive(cb).filter(function (x) { return !ZN.dragged(x); }), drag = alive(cb).some(ZN.dragged);
  if (!movers.length) { if (!drag) { log(cb, 'sys', 'Отступать не от кого.'); return false; } if (!ZN.canStep(cb, ZN.COST[0] * 2)) { log(cb, 'sys', 'Не хватает движения, чтобы тащить схваченного.'); return false; } ZN.spend(cb, ZN.COST[0] * 2); log(cb, 'sys', 'Ты отходишь и тащишь схваченного за собой (−' + ZN.COST[0] * 2 + ' фт).'); return true; }
  var minZ = Math.min.apply(null, movers.map(ZN.z));
  if (minZ >= 3) { if (!ZN.canStep(cb, ZN.COST[2])) { log(cb, 'sys', 'Не хватает движения, чтобы уйти совсем.'); return false; } ZN.spend(cb, ZN.COST[2]); log(cb, 'sys', 'Ты уходишь с поля боя — враги слишком далеко, чтобы тебя удержать.'); ZN.note(cb, 'герой ушёл, разорвав дистанцию'); cb.over = true; cb.result = 'fled'; return true; }
  var cost = ZN.COST[minZ] * (drag ? 2 : 1);
  if (!ZN.canStep(cb, cost)) { log(cb, 'sys', 'Не хватает движения (' + cb.move + ' фт): нужно ' + cost + ' фт — возьми рывок.'); return false; }
  ZN.provoke(st, movers.filter(function (x) { return ZN.z(x) === 0; })); if (cb.over || c.hp <= 0) return true;
  movers.forEach(function (x) { if (ZN.z(x) < 3) { x.zone = ZN.z(x) + 1; x.edge = false; } });
  ZN.spend(cb, cost); cb.pcCover = 0;
  log(cb, 'sys', 'Ты отступаешь (−' + cost + ' фт' + (drag ? ', тащишь схваченного' : '') + '): ' + alive(cb).map(function (x) { return x.name + ' — ' + ZN.NAMES[ZN.z(x)]; }).join(', ') + '.'); ZN.note(cb, 'герой отступал, разрывая дистанцию');
  return true;
};
ZN.takeCover = function (st, lvl) { var c = st.pc, cb = ZN.ensure(st); if (cb.noCover) { log(cb, 'sys', 'Укрыться здесь негде — голое место.'); return false; }
  if (cb.pcCover >= lvl) { log(cb, 'sys', 'Ты уже в укрытии.'); return false; } if (ZN.speed(c) <= 0 || cb.move < 5) { log(cb, 'sys', 'Нужно хотя бы 5 фт движения, чтобы укрыться.'); return false; }
  if (!ZN.standUp(st)) return false; ZN.spend(cb, 5); cb.pcCover = lvl;
  log(cb, 'sys', 'Ты укрываешься: ' + (lvl >= 5 ? 'укрытие на три четверти (+5 к КД и спасброскам Ловкости)' : 'половинное укрытие (+2 к КД и спасброскам Ловкости)') + ' против атак издалека.'); ZN.note(cb, 'герой сражался из укрытия'); return true; };
// ---- target / reach helpers for the hero ----
ZN.reachable = function (e, ctx) { if (!e || e.dead || e.fled) return false; if (ctx.mode === 'melee') return ZN.z(e) === 0 && ZN.dist(e) <= (ctx.reach || 5); return ZN.FT[ZN.z(e)] <= ctx.range[1]; };
var _tok = C.targetOk;
C.targetOk = function (cb, idx) { var e = cb.enemies[idx]; if (e && !e.dead && !e.fled) return e; if (ZN.ctx) return alive(cb).filter(function (x) { return ZN.reachable(x, ZN.ctx); })[0] || null; return _tok(cb, idx); };
ZN.autoCrit = function (st, e) { return (ZN.has(e, 'paralyzed') || ZN.has(e, 'unconscious')) && ZN.z(e) === 0 && !e.edge && (!ZN.ctx || ZN.ctx.mode === 'melee' || ZN.ctx.melee); };
var _adv = C.advFor;
C.advFor = function (st, e, ranged) { var c = st.pc, cb = st.combat, ctx = ZN.ctx, a = [_adv(st, e, ranged)], isR = ctx ? !!ctx.ranged : !!ranged;
  if (isR && alive(cb).some(function (x) { return ZN.z(x) === 0 && !x.edge && !ZN.incap(x); })) a.push(-1);
  if (isR && ctx && ctx.range && ZN.FT[ZN.z(e)] > ctx.range[0]) a.push(-1);
  if (e.hidden || ZN.has(e, 'invisible')) a.push(-1);
  if (['unconscious', 'petrified', 'paralyzed', 'stunned', 'restrained', 'blinded'].some(function (k) { return ZN.has(e, k); })) a.push(1);
  if (ZN.has(e, 'prone') && (isR || ZN.z(e) > 0)) a.push(-1);
  if (ZN.has(c, 'blinded') || ZN.has(c, 'restrained') || ZN.exh(c) >= 3) a.push(-1);
  if (ZN.has(c, 'invisible')) a.push(1);
  return E.netAdv(a); };
// enemy reactions against the hero's attack: parry (melee) and the Shield spell
ZN.enemyParry = function (st, e, tot, crit, spell) { var cb = st.combat, zm = ZN.mon(e); if (crit || !zm.react || !ZN.canReact(e)) return true;
  if (zm.react === 'parry' && !spell && (!ZN.ctx || ZN.ctx.mode === 'melee') && tot < e.ac + 3) { e.reacted = true; log(cb, 'enemy', e.name + ' парирует (+3 к КД, реакция).'); ZN.note(cb, e.name + ' парировал удар'); return false; }
  if (zm.react === 'shield' && (e.shieldUses === undefined ? (e.shieldUses = 3) : e.shieldUses) > 0 && tot < e.ac + 5) { e.shieldUses--; e.reacted = true; e.ac += 5; e.shieldOn = true; log(cb, 'enemy', e.name + ' вскидывает «Щит» (+5 к КД до своего хода, реакция).'); ZN.note(cb, e.name + ' закрылся «Щитом»'); return false; }
  return true; };
// ---- hero weapon attack: range, reach, auto-approach, cover ----
var _attack = C.attack;
C.attack = function (st, idx, wIdx) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb) return []; if (c.hp <= 0 || ZN.incap(c)) return [];
  var ws = E.weapons(c), w = (wIdx && typeof wIdx === 'object') ? wIdx : (ws[wIdx || 0] || E.equipped(c, 'weapon')), info = ZN.weaponInfo(w);
  var e = cb.enemies[idx]; if (!e || e.dead || e.fled) { e = alive(cb).sort(function (a, b) { return ZN.z(a) - ZN.z(b); })[0]; if (!e) return []; idx = cb.enemies.indexOf(e); }
  if (ZN.has(c, 'charmed') && c.charmedBy === e.key) { log(cb, 'sys', 'Ты очарован и не можешь поднять оружие на ' + e.name + '.'); return []; }
  var reach = info.melee ? info.reach : 5, z = ZN.z(e), mode = null;
  if (info.melee && z === 0 && ZN.dist(e) <= reach) mode = 'melee';
  else if (info.melee && info.thrown && z >= 1 && ZN.FT[z] <= info.range[1]) mode = 'thrown';
  else if (!info.melee && ZN.FT[z] <= info.range[1]) mode = 'ranged';
  if (!mode) {
    if (ZN.busy) return [];
    if (info.melee) { if (!ZN.approach(st, idx, true) || ZN.z(e) !== 0 || ZN.dist(e) > reach) { log(cb, 'sys', 'До ' + e.name + ' не достать (' + ZN.NAMES[ZN.z(e)] + '). Подойди ближе, возьми рывок или дальнобойное оружие.'); return []; } mode = 'melee'; }
    else { log(cb, 'sys', e.name + ' вне дальности (' + ZN.NAMES[z] + ').'); return []; }
  }
  ZN.ctx = { mode: mode, ranged: mode !== 'melee', range: info.range, reach: reach, idx: idx };
  var bumped = []; if (mode !== 'melee') alive(cb).forEach(function (x) { if (x.cover && ZN.z(x) >= 1) { x.ac += x.cover; bumped.push(x); } });
  var rolls; try { rolls = _attack(st, idx, w); } finally { bumped.forEach(function (x) { x.ac -= x.cover; }); ZN.ctx = null; }
  if (mode === 'melee' && info.light) cb.lightAtk = true;
  if (ZN.has(c, 'invisible') && c.conc === 'invisibility') ZN.dropConc(st, 'ты атакуешь');
  e.hidden = false; return rolls;
};
// bonus attacks (off-hand, martial arts, flurry, frenzy) need an adjacent enemy
var _extra = CL.extraAttack;
CL.extraAttack = function (st, idx, w, label, n) { var cb = ZN.ensure(st), e = cb.enemies[idx];
  if (!e || e.dead || e.fled || ZN.z(e) !== 0) { e = alive(cb).filter(function (x) { return ZN.z(x) === 0; })[0]; if (!e) { log(cb, 'sys', 'Рядом нет врага для этого удара.'); return []; } idx = cb.enemies.indexOf(e); }
  ZN.ctx = { mode: 'melee', ranged: false, range: [5, 5], reach: 10, idx: idx }; try { return _extra(st, idx, w, label, n); } finally { ZN.ctx = null; } };
// ---- spells: range, area by zone, concentration ----
ZN.aoeTargets = function (st, sp, e, id) { var cb = st.combat, al = alive(cb), area = ZN.AREA[id] || 'sphere', n = sp.aoe || 1, tz = e ? ZN.z(e) : 0, list;
  if (area === 'cone' || area === 'self') list = al.filter(function (x) { return ZN.z(x) === 0 || (area === 'self' && ZN.z(x) <= 1); });
  else if (area === 'cone60') list = al.filter(function (x) { return ZN.z(x) <= 1; });
  else if (area === 'line') list = al.filter(function (x) { return ZN.z(x) <= 2; }).sort(function (a, b) { return Math.abs(ZN.z(a) - tz) - Math.abs(ZN.z(b) - tz); });
  else { list = al.filter(function (x) { return ZN.z(x) === tz; }); if (tz === 0 && ZN.ctx && !sp.selfSafe) ZN.ctx.selfHit = true; }
  if (e && list.indexOf(e) > 0) { list.splice(list.indexOf(e), 1); list.unshift(e); }
  return list.slice(0, n); };
var _cast = C.cast;
C.cast = function (st, id, idx) {
  var c = st.pc, cb = ZN.ensure(st), sp = R.SPELLS[id]; if (!cb || !sp) return []; if (c.hp <= 0 || ZN.incap(c)) return [];
  if (!ZN.busy) { var lvl0 = sp.lvl || 0, isB = !!sp.bonus || cb.meta === 'quickened';
    if (isB && cb.actSpellLvl) { log(cb, 'sys', 'Ты уже сотворил заклинание круга действием — бонусным действием колдовать в этот ход нельзя (правило SRD).'); return []; }
    if (!isB && lvl0 > 0 && cb.bonusSpell) { log(cb, 'sys', 'В ход, когда ты колдовал бонусным действием, действием можно сотворить только заговор.'); return []; } }
  if (ZN.SELF[id]) return ZN.selfSpell(st, id);
  var range = ZN.spellRange(id), e = cb.enemies[idx];
  if (!e || e.dead || e.fled) { e = alive(cb).filter(function (x) { return ZN.FT[ZN.z(x)] <= range; })[0] || alive(cb)[0]; idx = e ? cb.enemies.indexOf(e) : idx; }
  if (ZN.targeted(sp) && e && !(sp.aoe && (ZN.AREA[id] === 'self'))) {
    if (ZN.has(c, 'charmed') && c.charmedBy === e.key && sp.t !== 'buff') { log(cb, 'sys', 'Ты очарован и не можешь колдовать против ' + e.name + '.'); return []; }
    if (ZN.dist(e) > range) {
      if (range <= 5 && !ZN.busy) { if (!ZN.approach(st, idx, true) || ZN.z(e) !== 0) { log(cb, 'sys', sp.name + ': нужно коснуться цели, а ' + e.name + ' — ' + ZN.NAMES[ZN.z(e)] + '.'); return []; } }
      else if (ZN.AREA[id] === 'cone' && !ZN.busy) { log(cb, 'sys', sp.name + ' бьёт конусом на 15 фт — ' + e.name + ' ' + ZN.NAMES[ZN.z(e)] + '. Подойди ближе.'); return []; }
      else { log(cb, 'sys', sp.name + ': ' + e.name + ' вне дальности (' + ZN.NAMES[ZN.z(e)] + ', дальность ' + range + ' фт).'); return []; }
    }
  }
  var willCast = C.canCast(c, id) || cb.meta; if (sp.conc && c.conc && c.conc !== id && willCast) ZN.dropConc(st, 'новое заклинание концентрации');
  var before = cb.enemies.map(function (x) { return x.cond.slice(); });
  ZN.ctx = { mode: 'spell', ranged: !sp.melee, melee: !!sp.melee, range: [range, range], idx: idx, spell: id };
  var bumped = []; if (!sp.melee && sp.t === 'attack') alive(cb).forEach(function (x) { if (x.cover && ZN.z(x) >= 1) { x.ac += x.cover; bumped.push(x); } });
  var slotsB = JSON.stringify([c.slots, c.pact && c.pact.cur, c.res.arc]), isB2 = !!sp.bonus || cb.meta === 'quickened';
  var rolls, selfHit = false; try { rolls = _cast(st, id, idx); selfHit = ZN.ctx && ZN.ctx.selfHit; } finally { bumped.forEach(function (x) { x.ac -= x.cover; }); ZN.ctx = null; }
  if (!ZN.busy && (rolls.length || JSON.stringify([c.slots, c.pact && c.pact.cur, c.res.arc]) !== slotsB || (sp.lvl || 0) === 0)) { if (isB2) cb.bonusSpell = true; else if (sp.lvl) cb.actSpellLvl = sp.lvl; }
  if (ZN.has(c, 'invisible') && c.conc === 'invisibility' && sp.t !== 'buff' && sp.t !== 'heal') ZN.dropConc(st, 'ты атакуешь');
  if (sp.conc && c.conc === id) cb.enemies.forEach(function (x, i) { var was = before[i] || []; x.cond.forEach(function (k) { if (was.indexOf(k) < 0) { x.condBy = x.condBy || {}; x.condBy[k] = id; x.concBy = id; } }); });
  if (selfHit && sp.t === 'save' && sp.dmg && !cb.over) { var sv = E.save(c, { abil: sp.save || 'dex', dc: E.spellDC(c, CL.spellCls(c, id)) }), d = G.roll(sp.dmg).total; d = sv.success ? (sp.half ? Math.floor(d / 2) : 0) : d; var got = d ? E.damage(c, d, sp.type, cb.log) : 0; log(cb, 'hurt', sp.name + ' рвётся вплотную — ты сам в зоне поражения: ' + got + ' урона.', sv); ZN.note(cb, 'герой задел себя своим заклинанием'); }
  return rolls;
};
ZN.selfSpell = function (st, id) { var c = st.pc, cb = st.combat, sp = R.SPELLS[id];
  if (!C.canCast(c, id)) { log(cb, 'sys', 'Нет свободных ячеек.'); return []; }
  if (sp.conc && c.conc && c.conc !== id) ZN.dropConc(st, 'новое заклинание концентрации');
  ZN.spendSlot(c, id); if (sp.bonus) { cb.bonusUsed = true; cb.bonusSpell = true; } else { cb.actionUsed = true; if (sp.lvl) cb.actSpellLvl = sp.lvl; }
  if (id === 'misty_step') { var adj = alive(cb).filter(function (x) { return ZN.z(x) === 0; }); adj.forEach(function (x) { x.zone = 1; x.edge = false; if (ZN.dragged(x)) { CL.delEC(x, 'grappled'); x.grappledBy = null; } }); cb.pcCover = 0;
    if (ZN.has(c, 'grappled')) { E.delCond(c, 'grappled'); c.grappledBy = null; } log(cb, 'sys', 'Туманный шаг: ты растворяешься в серебристой дымке и возникаешь в 30 фт' + (adj.length ? ' — ' + adj.map(function (x) { return x.name; }).join(', ') + ' теперь ' + ZN.NAMES[1] + ', ударов вдогонку нет.' : '.')); ZN.note(cb, 'герой ушёл из ближнего боя туманным шагом'); }
  if (id === 'expeditious_retreat') { c.conc = id; c.effects.expRetreat = 1; var sp0 = ZN.speed(c); cb.move += sp0; log(cb, 'sys', 'Поспешное отступление: рывок бонусным действием сейчас и в следующие ходы (концентрация). +' + sp0 + ' фт.'); }
  if (id === 'longstrider') { c.effects.longstrider = 1; cb.speed = ZN.speed(c); cb.move += 10; log(cb, 'sys', 'Скороход: скорость +10 фт.'); }
  if (id === 'invisibility') { c.conc = id; E.addCond(c, 'invisible'); cb.hidden = true; cb.hideDC = 99; log(cb, 'sys', 'Невидимость: тебя не видно, пока ты не атакуешь и не колдуешь против врага (концентрация).'); ZN.note(cb, 'герой стал невидимым'); }
  return []; };
ZN.FX = { exp_retreat: ['expRetreat'], bless: ['bless'], guardians: ['guardians'], haste: ['haste'], blur: ['blur'], greater_invis: ['greater_invis'], shield_faith: ['shield_faith'], barkskin: ['barkskin'], heroism: ['heroism'], magic_weapon: ['magic_weapon'], branding: ['branding'], beacon: ['beacon'], stoneskin: ['stoneskin'], divine_favor: ['dfavor', 'divine_favor'] };
ZN.dropConc = function (st, why) { var c = st.pc, cb = st.combat, id = c.conc; if (!id) return false; c.conc = null; var sp = R.SPELLS[id] || { name: id };
  (ZN.FX[sp.fx] || []).forEach(function (k) { delete c.effects[k]; }); if (id === 'invisibility') E.delCond(c, 'invisible'); if (sp.fx === 'hex' && cb) cb.enemies.forEach(function (e) { e.hex = false; });
  if (cb) { cb.enemies.forEach(function (e) { if (e.concBy === id) { Object.keys(e.condBy || {}).forEach(function (k) { if (e.condBy[k] === id) { CL.delEC(e, k); delete e.condBy[k]; } }); e.concBy = null; } });
    if (cb.ready && cb.ready.kind === 'spell' && cb.ready.id === id) { cb.ready = null; ZN.spendSlot(c, id); log(cb, 'sys', 'Удерживаемое заклинание рассеялось — ячейка потрачена.'); }
    log(cb, 'sys', 'Концентрация на «' + sp.name + '» потеряна' + (why ? ' (' + why + ')' : '') + '.'); ZN.note(cb, 'концентрация потеряна: ' + sp.name); }
  return true; };
var _dmg = E.damage;
E.damage = function (c, amt, type, lg) {
  var st = ZN.st, cb = st && st.combat, conc = c.conc;
  if (amt > 0 && ZN.has(c, 'petrified')) amt = Math.floor(amt / 2);
  var r = _dmg(c, amt, type, lg);
  if (conc && r > 0 && cb && !cb.over && st.pc === c) {
    if (c.hp <= 0) ZN.dropConc(st, 'ты без сознания');
    else { var dc = Math.max(10, Math.floor(r / 2)), sv = E.save(c, { abil: 'con', dc: dc, vs: 'conc' }); log(cb, sv.success ? 'sys' : 'hurt', 'Концентрация: спасбросок Телосложения ' + sv.total + ' против СЛ ' + dc + (sv.success ? ' — держишь.' : ' — срыв.'), sv); if (!sv.success) ZN.dropConc(st, 'урон'); }
  }
  return r;
};
var _save = E.save;
E.save = function (c, o) { o = Object.assign({}, o || {}); var advs = [o.adv || 0];
  if (o.abil === 'dex' && ZN.has(c, 'restrained')) advs.push(-1); if (o.abil === 'dex' && c.effects && c.effects.dodge) advs.push(1); if (ZN.exh(c) >= 3) advs.push(-1);
  o.adv = E.netAdv(advs); var r = _save(c, o);
  if (o.cover) { r.total += o.cover; r.mod += o.cover; r.success = r.total >= r.dc; r.label += ' (+' + o.cover + ' укрытие)'; }
  if ((o.abil === 'str' || o.abil === 'dex') && ['paralyzed', 'stunned', 'unconscious', 'petrified'].some(function (k) { return ZN.has(c, k); })) { r.success = false; r.autoFail = true; r.label += ' — автопровал'; }
  return r; };
var _check = E.check;
E.check = function (c, o) { var r = _check(c, o); if (ZN.has(c, 'blinded') && o && (o.skill === 'perception' || o.skill === 'investigation') && o.sight !== false) { r.success = false; r.label += ' (ослеплён — автопровал)'; } if (ZN.has(c, 'deafened') && o && o.hearing) { r.success = false; r.label += ' (оглох — автопровал)'; } return r; };
var _es = CL.enemySave;
CL.enemySave = function (e, abil, dc, opts) { var r = _es(e, abil, dc, opts); if (ZN.autoFailE(e, abil)) r.ok = false; return r; };
var _hitE = C.hitEnemy;
C.hitEnemy = function (st, e, amt, type, src) { if (amt > 0 && ZN.has(e, 'petrified')) amt = Math.floor(amt / 2); var wasAsleep = amt > 0 && ZN.has(e, 'unconscious') && e.cond.indexOf('asleep') >= 0; var r = _hitE(st, e, amt, type, src); if (wasAsleep && !e.dead) { CL.delEC(e, 'asleep'); log(st.combat, 'enemy', e.name + ' просыпается от боли.'); } return r; };
// ---- hero reactions ----
ZN.heroShield = function (st, e, tot, ac) { var c = st.pc, cb = st.combat; if (cb.reactUsed || cb.auto.shield === false || c.effects.shield || c.hp <= 0 || ZN.incap(c)) return true;
  if (c.spells.indexOf('shield') < 0 || !C.canCast(c, 'shield') || tot >= ac + 5) return true;
  ZN.spendSlot(c, 'shield'); c.effects.shield = 1; cb.reactUsed = true; log(cb, 'sys', 'Реакция: «Щит» — +5 к КД до твоего хода, удар ' + e.name + ' (' + tot + ') уходит в мерцающую грань.'); ZN.note(cb, 'герой отразил удар «Щитом»'); return false; };
ZN.counterspell = function (st, e, lvl) { var c = st.pc, cb = st.combat; if (cb.reactUsed || cb.auto.counter === false || c.hp <= 0 || ZN.incap(c) || c.spells.indexOf('counterspell') < 0 || !C.canCast(c, 'counterspell') || ZN.FT[ZN.z(e)] > 60) return false;
  var slot = C.slotFor(c, 3); if (slot < 0) return false; c.slots[slot]--; cb.reactUsed = true; var my = slot + 1;
  if (my >= lvl) { log(cb, 'sys', 'Реакция: «Контрзаклинание» — чары ' + e.name + ' рассыпаются.'); ZN.note(cb, 'герой сорвал вражеское заклинание'); return true; }
  var chk = E.check(c, { abil: CL.castAbilFor ? CL.castAbilFor(c, 'counterspell') : 'int', dc: 10 + lvl, noPractice: true }); log(cb, chk.success ? 'sys' : 'miss', 'Реакция: «Контрзаклинание» (' + chk.total + ' против СЛ ' + (10 + lvl) + ')' + (chk.success ? ' — сорвано.' : ' — не хватило силы.'), chk); return chk.success; };
ZN.heroOA = function (st, e) { var c = st.pc, cb = st.combat; if (cb.reactUsed || cb.auto.oa === false || c.hp <= 0 || ZN.incap(c) || cb.over) return;
  var w = E.equipped(c, 'weapon'), info = ZN.weaponInfo(w); if (!info.melee && w) return; if (ZN.dist(e) > (info.melee ? info.reach : 5)) return;
  cb.reactUsed = true; var keep = { a: cb.actionUsed, n: cb.attacksLeft, h: cb.hidden }; cb.attacksLeft = 1; log(cb, 'sys', 'Атака по возможности: ' + e.name + ' уходит из-под удара.'); ZN.note(cb, 'герой бил вдогонку отходящему врагу');
  var b = ZN.busy; ZN.busy = true; ZN.ctx = { mode: 'melee', ranged: false, range: [5, 5], reach: 10, idx: cb.enemies.indexOf(e) };
  try { _attack(st, cb.enemies.indexOf(e), w); } finally { ZN.ctx = null; ZN.busy = b; cb.actionUsed = keep.a; cb.attacksLeft = keep.n; cb.hidden = keep.h; } };
ZN.reactCast = function (st, id, e) { var c = st.pc, cb = st.combat, keep = { a: cb.actionUsed, b: cb.bonusUsed, h: cb.hidden }, b = ZN.busy; ZN.busy = true; var r = [];
  try { r = C.cast(st, id, cb.enemies.indexOf(e)); } finally { ZN.busy = b; cb.actionUsed = keep.a; cb.bonusUsed = keep.b; cb.hidden = keep.h; } cb.reactUsed = true; return r; };
ZN.readyTrigger = function (st, e, when) { var c = st.pc, cb = st.combat, rd = cb.ready; if (!rd || cb.reactUsed || c.hp <= 0 || ZN.incap(c) || e.dead || e.fled) return;
  if (rd.idx >= 0 && cb.enemies[rd.idx] !== e && cb.enemies[rd.idx] && !cb.enemies[rd.idx].dead && !cb.enemies[rd.idx].fled) return;
  if (rd.kind === 'attack') { var w = E.weapons(c)[rd.w || 0] || E.equipped(c, 'weapon'), info = ZN.weaponInfo(w);
    var ok = info.melee ? (when === 'enter' && ZN.dist(e) <= info.reach) : (ZN.FT[ZN.z(e)] <= info.range[1]); if (!ok) return;
    cb.ready = null; cb.reactUsed = true; log(cb, 'sys', 'Подготовленный удар срабатывает: ' + e.name + (when === 'enter' ? ' подходит вплотную.' : ' начинает действовать.')); ZN.note(cb, 'сработал подготовленный удар');
    var keep = { a: cb.actionUsed, n: cb.attacksLeft, h: cb.hidden }, b = ZN.busy; ZN.busy = true; cb.attacksLeft = 1; try { C.attack(st, cb.enemies.indexOf(e), w); } finally { ZN.busy = b; cb.actionUsed = keep.a; cb.attacksLeft = keep.n; cb.hidden = keep.h; } return; }
  if (rd.kind === 'spell' && ZN.FT[ZN.z(e)] <= ZN.spellRange(rd.id)) { cb.ready = null; if (rd.holding && c.conc === rd.id) c.conc = null; log(cb, 'sys', 'Удерживаемое заклинание срывается с пальцев: «' + R.SPELLS[rd.id].name + '» по ' + e.name + '.'); ZN.note(cb, 'сработало подготовленное заклинание'); ZN.reactCast(st, rd.id, e); } };
// ---- enemy side ----
ZN.atkOptions = function (e) { var m = R.MONSTERS[e.key], zm = ZN.mon(e), out = [];
  (m.atk || []).forEach(function (a, i) { var save = a[4] && a[4].indexOf('save:') === 0; if (save) out.push({ a: a, ranged: !zm.meleeSave, range: zm.meleeSave ? [5, 5] : [120, 120], save: true, i: i }); else if ((zm.ranged || []).indexOf(i) >= 0) out.push({ a: a, ranged: true, range: [120, 120], i: i }); else out.push({ a: a, ranged: false, range: [zm.reach || 5, zm.reach || 5], i: i }); });
  if (zm.rng) out.push({ a: zm.rng.slice(0, 4), ranged: true, range: [zm.rng[4], zm.rng[5]], i: -1 });
  return out; };
ZN.enemyStep = function (st, e, dir, dash) { var c = st.pc, cb = st.combat, zm = ZN.mon(e), z = ZN.z(e);
  if (dir < 0) { if (ZN.has(e, 'frightened')) return false; if (z === 0 && !(e.edge && (zm.reach || 5) < 10)) return false;
    var cost = z === 0 ? 5 : (z === 1 && (zm.reach || 5) >= 10 ? 15 : ZN.COST[z - 1]); if (!(e.mv >= cost || (e.moved === 0 && e.mv > 0 && e.mv >= e.mvFull))) return false;
    e.mv -= Math.min(e.mv, cost); e.moved += cost; if (z === 0) e.edge = false; else { e.zone = z - 1; e.edge = e.zone === 0 && (zm.reach || 5) >= 10; } e.cover = 0;
    if (e.zone === 0) ZN.readyTrigger(st, e, 'enter'); return true; }
  if (z >= 3) { e.fled = true; return true; } var cost2 = ZN.COST[z]; if (!(e.mv >= cost2 || (e.moved === 0 && e.mv > 0 && e.mv >= e.mvFull))) return false;
  if (z === 0 && !e.disengage) ZN.heroOA(st, e); if (e.dead) return true;
  if (ZN.dragged(e)) { CL.delEC(e, 'grappled'); e.grappledBy = null; }
  e.mv -= Math.min(e.mv, cost2); e.moved += cost2; e.zone = z + 1; e.edge = false; return true; };
ZN.enemyAttack = function (st, e, a, o) {
  o = o || {}; var c = st.pc, cb = st.combat, m = R.MONSTERS[e.key], ranged = !!o.ranged, z = ZN.z(e);
  if (a[4] && a[4].indexOf('save:') === 0) { var sp = a[4].split(':'), lvl = Math.max(1, Math.min(9, Math.ceil((m.cr || 1) / 2)));
    if (o.ranged && ZN.counterspell(st, e, lvl)) return;
    var cov = cb.pcCover && z > 0 && sp[1] === 'dex' ? cb.pcCover : 0, sv2 = E.save(c, { abil: sp[1], dc: Number(sp[2]), cover: cov }), dd = sv2.success ? 0 : G.roll(a[2]).total; if (dd) E.damage(c, dd, a[3], []); log(cb, sv2.success ? 'enemy' : 'hurt', e.name + ' — ' + a[0] + (sv2.success ? ': ты выдерживаешь.' : ': ' + dd + ' урона.'), sv2); return; }
  var advs = []; if (c.effects.dodge && !ZN.incap(c)) advs.push(-1); if (E.hasCond(c, 'prone')) advs.push(ranged || z > 0 ? -1 : 1); if (cb.hidden) advs.push(-1);
  if (['blinded', 'restrained', 'stunned', 'paralyzed', 'petrified', 'unconscious'].some(function (k) { return ZN.has(c, k); })) advs.push(1); if (ZN.has(c, 'invisible')) advs.push(-1);
  if (ZN.has(e, 'prone')) advs.push(-1); if (ranged && z === 0) advs.push(-1); if (o.longRange) advs.push(-1); if (e.hidden) { advs.push(1); e.hidden = false; }
  CL.enemyAdv(st, e, advs);
  var r = E.d20(null, E.netAdv(advs)), tot = r.die + a[1] + CL.enemyAtkMod(st, e), cov2 = cb.pcCover && (ranged || z > 0) ? cb.pcCover : 0, ac = E.ac(c) + CL.acVs(st, e) + cov2;
  var crit = r.die === 20, hit = r.die !== 1 && (crit || tot >= ac);
  if (hit && !crit && !ranged && z === 0 && (ZN.has(c, 'paralyzed') || ZN.has(c, 'unconscious'))) crit = true;
  if (hit) hit = CL.reactDefense(st, e, tot, ac, crit, a[1]); if (hit && !crit) hit = ZN.heroShield(st, e, tot, ac);
  if (hit && c.effects.agathys && c.temp > 0) C.hitEnemy(st, e, c.effects.agathys, 'холод');
  if (hit) { var dmg = G.roll(a[2], crit).total; ZN.atkRanged = ranged; try { dmg = CL.reduceHit(st, e, a, dmg); } finally { ZN.atkRanged = undefined; }
    var taken = E.damage(c, dmg, a[3], cb.log); log(cb, 'hurt', (crit ? 'КРИТ! ' : '') + e.name + ' — ' + a[0] + (ranged ? ' (издалека)' : '') + ': ' + taken + ' урона (' + tot + ' против КД ' + ac + (cov2 ? ', с укрытием' : '') + ').');
    CL.afterHitMe(st, e, taken);
    if (!e.dead && c.hp > 0 && !cb.reactUsed && cb.auto.rebuke !== false && c.spells.indexOf('hellish_rebuke') >= 0 && C.canCast(c, 'hellish_rebuke') && ZN.FT[ZN.z(e)] <= 60) { log(cb, 'sys', 'Реакция: «Адское возмездие».'); ZN.reactCast(st, 'hellish_rebuke', e); }
    if (a[4] === 'prone' && E.save(c, { abil: 'str', dc: 11 }).success === false) { E.addCond(c, 'prone'); log(cb, 'hurt', 'Тебя сбивают с ног.'); }
    if (a[4] === 'disease' && !E.hasCond(c, 'plague') && !CL.immuneCond(c, 'plague')) { var ds = E.save(c, { abil: 'con', dc: 11, vs: 'disease' }); if (!ds.success) { E.addCond(c, 'plague'); log(cb, 'hurt', 'Под кожей расползается серая сыпь. Ты заражён.', ds); } }
    if (a[4] === 'paralyze10') { var ps = E.save(c, { abil: 'con', dc: 10 }); if (!ps.success && c.race !== 'elf') { E.addCond(c, 'paralyzed'); log(cb, 'hurt', 'Мышцы немеют — ты парализован до своего хода.', ps); if (c.conc) ZN.dropConc(st, 'паралич'); } }
    if (a[4] && a[4].indexOf('grapple:') === 0 && !ZN.has(c, 'grappled') && ZN.heroSize(c) <= ZN.sizeOf(e) + 1 && c.hp > 0) { E.addCond(c, 'grappled'); c.grappledBy = cb.enemies.indexOf(e); c.grappleDC = Number(a[4].split(':')[1]) || 12; log(cb, 'hurt', e.name + ' цепляет тебя — ты схвачен (скорость 0, вырваться: СЛ ' + c.grappleDC + ').'); }
  } else log(cb, 'enemy', e.name + ' — ' + a[0] + (ranged ? ' (издалека)' : '') + ': промах (' + tot + ' против КД ' + ac + (cov2 ? ', с укрытием' : '') + ').');
  if (c.hp <= 0 && !c.dead) log(cb, 'hurt', 'Ты падаешь. Мир сужается до звона в ушах.');
};
ZN.enemyAct = function (st, e) {
  var c = st.pc, cb = st.combat, m = R.MONSTERS[e.key], zm = ZN.mon(e), role = zm.role || 'melee';
  e.reacted = false; e.disengage = false; if (e.shieldOn) { e.ac -= 5; e.shieldOn = false; }
  if (ZN.has(e, 'unconscious')) { log(cb, 'enemy', e.name + ' спит.'); return; }
  if (ZN.has(e, 'paralyzed')) { var sv = G.d(20) + C.enemyMod(e, 'wis'); if (sv >= E.spellDC(c)) { CL.delEC(e, 'paralyzed'); log(cb, 'enemy', e.name + ' сбрасывает оцепенение.'); } else log(cb, 'enemy', e.name + ' парализован.'); return; }
  if (CL.enemySkip(st, e)) return;
  if (ZN.has(e, 'petrified')) { log(cb, 'enemy', e.name + ' обращён в камень.'); return; }
  ZN.readyTrigger(st, e, 'act'); if (e.dead || e.fled || cb.over) return;
  var mv = zm.sp; if (CL.hasEC(e, 'slowed')) mv = Math.floor(mv / 2); if (ZN.has(e, 'grappled') || ZN.has(e, 'restrained')) mv = 0; e.mvFull = mv; e.mv = mv; e.moved = 0;
  if (ZN.has(e, 'prone')) { if (mv > 0) { var sc = Math.ceil(zm.sp / 2); e.mv = Math.max(0, e.mv - sc); e.moved += sc; CL.delEC(e, 'prone'); log(cb, 'enemy', e.name + ' поднимается на ноги.'); } else log(cb, 'enemy', e.name + ' барахтается на земле.'); }
  if (c.hp <= 0) { if (m.talk && !m.boss) return; if (ZN.z(e) > 0) { while (ZN.enemyStep(st, e, -1)) { } } if (ZN.z(e) === 0 && G.rng() < 0.5) { c.deathSaves.f += 1; log(cb, 'enemy', e.name + ' бьёт лежащего тебя.'); if (c.deathSaves.f >= 3) c.dead = true; } return; }
  if (cb.hidden && 10 + C.enemyMod(e, 'wis') + (m.cr >= 1 ? 2 : 0) >= (cb.hideDC || 99)) { cb.hidden = false; log(cb, 'enemy', e.name + ' замечает, где ты прячешься.'); }
  // tactical retreat of the badly hurt (morale rolls stay in C.morale)
  if (!m.boss && m.morale && e.hp < e.max * 0.25 && !ZN.has(e, 'grappled') && G.rng() < 0.4) { var z0 = ZN.z(e); if (z0 === 0 && m.talk) e.disengage = true; e.mv += e.mvFull; ZN.enemyStep(st, e, +1); if (!e.dead) ZN.enemyStep(st, e, +1); if (!e.dead) { log(cb, 'enemy', e.name + (e.fled ? ' отрывается и исчезает из боя.' : ' отступает (' + ZN.NAMES[ZN.z(e)] + ')' + (e.disengage ? ', не подставляясь.' : '.'))); ZN.note(cb, e.name + ' отступил раненым'); if (e.fled) cb.xp += Math.floor(m.xp / 2); } return; }
  if (ZN.has(e, 'grappled') && (role !== 'melee' || ZN.has(e, 'frightened'))) { var es = G.d(20) + ZN.athl(e), hc = E.check(c, { skill: 'athletics', dc: 0, noPractice: true }); if (es > hc.total) { CL.delEC(e, 'grappled'); e.grappledBy = null; log(cb, 'enemy', e.name + ' вырывается из захвата (' + es + ' против ' + hc.total + ').'); } else { log(cb, 'enemy', e.name + ' не может вырваться (' + es + ' против ' + hc.total + ').'); } return; }
  // breath: cone up to 30 ft
  if (m.breath && !e.breathUsed && (cb.round % 3 === 2 || G.d(6) >= 5)) { while (ZN.z(e) > 1 && ZN.enemyStep(st, e, -1)) { } if (ZN.z(e) <= 1) { e.breathUsed = cb.round; var cov = cb.pcCover && m.breath.save === 'dex' ? cb.pcCover : 0, s = E.save(c, { abil: m.breath.save, dc: 11 + Math.floor(c.lvl / 2), vs: 'poison', cover: cov }), d = G.roll(c.lvl >= 11 && m.breath.dmg ? m.breath.dmg : Math.min(5, c.lvl) + 'd6').total; d = CL.evade(c, m.breath.save, s.success, s.success ? Math.floor(d / 2) : d, d); var got = E.damage(c, d, m.breath.type, []); log(cb, 'enemy', e.name + ': ' + m.breath.name + '! ' + got + ' урона.', s); return; } }
  if (m.breath && e.breathUsed && cb.round - e.breathUsed >= 3 && G.d(6) >= 6) e.breathUsed = 0;
  var opts = ZN.atkOptions(e), hasR = opts.some(function (x) { return x.ranged; }), hasM = opts.some(function (x) { return !x.ranged; });
  var z = ZN.z(e), wantMelee = role === 'melee' || !hasR || (role === 'skirm' && hasM && (z === 0 || (z === 1 && G.rng() < 0.5)));
  // movement
  if (wantMelee) { if (z > 0 || (e.edge && (zm.reach || 5) < 10)) { var startZ = z; while (ZN.enemyStep(st, e, -1)) { if (e.dead || cb.over) return; }
      if (ZN.z(e) !== 0 && !hasR) { e.mv += e.mvFull; while (ZN.enemyStep(st, e, -1)) { if (e.dead || cb.over) return; } log(cb, 'enemy', e.name + ' бросается вперёд рывком: ' + ZN.NAMES[startZ] + ' → ' + ZN.NAMES[ZN.z(e)] + '.'); return; }
      if (ZN.z(e) !== startZ) log(cb, 'enemy', e.name + ' сближается: ' + ZN.NAMES[startZ] + ' → ' + ZN.NAMES[ZN.z(e)] + (e.edge ? ' (10 фт, досягаемость)' : '') + '.'); }
  } else {
    if (z === 0 && e.mvFull > 0 && (role === 'caster' || !hasM || e.hp < e.max / 2)) { ZN.enemyStep(st, e, +1); if (e.dead || cb.over) return; log(cb, 'enemy', e.name + ' разрывает дистанцию: вплотную → ' + ZN.NAMES[ZN.z(e)] + '.'); }
    else if (opts.filter(function (x) { return x.ranged && ZN.FT[ZN.z(e)] <= x.range[1]; }).length === 0) { var sz = ZN.z(e); while (ZN.enemyStep(st, e, -1) && opts.filter(function (x) { return x.ranged && ZN.FT[ZN.z(e)] <= x.range[1]; }).length === 0) { } if (ZN.z(e) !== sz) log(cb, 'enemy', e.name + ' подбирается ближе: ' + ZN.NAMES[ZN.z(e)] + '.'); }
  }
  if (e.dead || e.fled || cb.over) return;
  // attacks
  var nAtk = m.boss ? (cb.round % 2 === 0 && c.lvl >= 3 ? 2 : 1) : (m.n || 1); if (CL.hasEC(e, 'slowed')) nAtk = 1; var did = false;
  for (var k = 0; k < nAtk; k++) { if (c.hp <= 0 || e.dead || cb.over) break;
    var zz = ZN.z(e), dd = ZN.dist(e), pref = m.atk[(k + (m.boss ? cb.round : 0)) % m.atk.length], pick = null;
    var valid = function (x) { if (x.ranged) return ZN.FT[zz] <= x.range[1] || (zz === 0); return zz === 0 && dd <= x.range[0]; };
    var po = opts.filter(function (x) { return x.a === pref; })[0];
    if (po && valid(po) && !(po.ranged && zz === 0 && hasM && opts.some(function (x) { return !x.ranged && valid(x); }))) pick = po;
    if (!pick) pick = opts.filter(function (x) { return !x.ranged && valid(x); })[0] || opts.filter(function (x) { return x.ranged && valid(x); })[0];
    if (!pick) break;
    var a = pick.a;
    if (m.boss) { a = a.slice(); if (a[1]) a[1] = 1 + c.lvl; a[2] = c.lvl <= 2 ? '1d8+1' : c.lvl <= 4 ? '1d8+2' : c.lvl <= 8 ? '2d6+2' : Math.floor(c.lvl / 3) + 'd8+' + Math.floor(c.lvl / 2); if (a[4] && a[4].indexOf('save:') === 0) a[4] = 'save:' + a[4].split(':')[1] + ':' + (11 + Math.floor(c.lvl / 2)); }
    ZN.enemyAttack(st, e, a, { ranged: pick.ranged, longRange: pick.ranged && ZN.FT[zz] > pick.range[0] }); did = true;
  }
  if (!did && !e.dead && c.hp > 0 && ZN.z(e) > 0) log(cb, 'enemy', e.name + ' не дотягивается до тебя (' + ZN.NAMES[ZN.z(e)] + ').');
};
C.enemyTurn = function (st) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb) return; var b = ZN.busy; ZN.busy = true;
  try { alive(cb).forEach(function (e) { if (cb.over || c.dead) return; ZN.enemyAct(st, e); }); } finally { ZN.busy = b; }
  if (c.dead) { cb.over = true; cb.result = 'dead'; log(cb, 'hurt', 'Тьма. Твой путь окончен.'); return; }
  cb.round++; cb.firstRound = false; cb.actionUsed = false; cb.bonusUsed = false; cb.sneakUsed = false; cb.colossus = false; cb.uncanny = false; cb.attacksLeft = E.attacksPerTurn(c);
  c.effects.shield = 0; c.effects.dodge = 0; E.delCond(c, 'paralyzed'); CL.roundReset(st);
  if (CL.has(c, 'survivor') && c.hp > 0 && c.hp < c.hpMax / 2) { var sv5 = E.heal(c, 5 + E.abilMod(c, 'con')); if (sv5) log(cb, 'heal', 'Выживший: +' + sv5 + ' хитов.'); }
  ZN.heroTurnStart(st);
  C.checkEnd(st);
};
var _start = C.start;
C.start = function (st, keys, opts) { ZN._opts = opts || {}; ZN.st = st; var cb; try { cb = _start(st, keys, opts); } finally { ZN._opts = null; } if (cb && !cb.zinit) ZN.init(st, opts || {}); return cb; };
var _finish = C.finish;
C.finish = function (st) { var cb = st.combat, notes = cb && cb.znotes ? cb.znotes.slice() : []; ZN.st = null; if (st.pc) { E.delCond(st.pc, 'grappled'); st.pc.grappledBy = null; }
  var r = _finish(st); if (notes.length) { r.summary += ' Ход боя по движку: ' + notes.join('; ') + '.'; if (st.lastCombat) st.lastCombat.summary = r.summary; } return r; };
// ---- hero actions ----
ZN.contest = function (st, e, label) { var c = st.pc, sk = 'athletics', chk = E.check(c, { skill: sk, dc: 0 }), opp = G.d(20) + ZN.athl(e); chk.dc = opp + 1; chk.success = chk.total > opp; chk.label = label + ': Атлетика против ' + opp; return chk; };
ZN.useAttack = function (cb) { if ((cb.attacksLeft || 1) > 1) cb.attacksLeft--; else cb.actionUsed = true; };
ZN.adjTarget = function (st, idx) { var cb = st.combat, e = cb.enemies[idx]; if (!e || e.dead || e.fled) e = alive(cb).filter(function (x) { return ZN.z(x) === 0; })[0] || alive(cb)[0]; return e; };
ZN.act = function (st, kind, idx, arg) {
  var c = st.pc, cb = ZN.ensure(st); if (!cb || cb.over) return { rolls: [], acted: false }; var say = function (s) { log(cb, 'sys', s); }, no = function (s) { if (s) say(s); return { rolls: [], acted: false }; }, ok = function (r) { return { rolls: r || [], acted: true }; };
  var rogue2 = CL.lv(c, 'rogue') >= 2 || (c.effects.expRetreat && kind === 'dash'), monkWind = CL.lv(c, 'monk') >= 2 && (c.res.ki || 0) > 0;
  var needA = function () { return !cb.actionUsed; }, bonusWay = function () { return !cb.bonusUsed && (rogue2 || monkWind); };
  if (ZN.incap(c) && c.hp > 0 && ['dropconc', 'auto'].indexOf(kind) < 0) return no('Ты не можешь действовать.');
  switch (kind) {
    case 'approach': return ZN.approach(st, idx) ? ok() : no();
    case 'retreat': return ZN.retreat(st) ? ok() : no();
    case 'cover': return ZN.takeCover(st, arg || 2) ? ok() : no();
    case 'stand': if (!E.hasCond(c, 'prone')) return no('Ты и так на ногах.'); return ZN.standUp(st) ? ok() : no();
    case 'dash': case 'disengage': {
      var useBonus = arg === 'bonus' || (!needA() && bonusWay()); if (useBonus && !bonusWay()) return no('Бонусного рывка или отхода у тебя нет.'); if (!useBonus && !needA()) return no('Действие уже потрачено.');
      if (useBonus) { cb.bonusUsed = true; if (!rogue2) c.res.ki--; } else cb.actionUsed = true;
      if (kind === 'dash') { var sp0 = ZN.speed(c); cb.move += sp0; say('Рывок' + (useBonus ? (rogue2 ? ' (хитрое действие)' : ' (шаг ветра, 1 ци)') : '') + ': +' + sp0 + ' фт движения (теперь ' + cb.move + ').'); }
      else { cb.disengaged = true; say('Отход' + (useBonus ? (rogue2 ? ' (хитрое действие)' : ' (шаг ветра, 1 ци)') : '') + ': в этом ходу твоё движение не провоцирует атак.'); }
      return ok(); }
    case 'ready': {
      if (!needA()) return no('Действие уже потрачено.');
      if (arg && String(arg).indexOf('spell:') === 0) { var id = String(arg).slice(6), sp = R.SPELLS[id]; if (!sp || !C.canCast(c, id)) return no('Это заклинание сейчас не удержать.'); if (sp.lvl === 0 && sp.t === 'buff') return no('Это заклинание незачем удерживать.');
        if (c.conc) ZN.dropConc(st, 'удерживаешь новое заклинание'); var e0 = cb.enemies[idx]; cb.ready = { kind: 'spell', id: id, idx: e0 && !e0.dead ? idx : -1, holding: true }; c.conc = id; cb.actionUsed = true;
        say('Ты удерживаешь «' + sp.name + '» (концентрация): сорвётся с пальцев, когда враг начнёт действовать в пределах ' + ZN.spellRange(id) + ' фт.'); ZN.note(cb, 'герой удерживал заклинание'); return ok(); }
      var wi = typeof arg === 'number' ? arg : Math.max(0, E.weapons(c).findIndex(function (w) { return w.eq; })), w = E.weapons(c)[wi], inf = ZN.weaponInfo(w);
      cb.ready = { kind: 'attack', w: wi, idx: -1 }; cb.actionUsed = true; say('Ты готовишь удар (' + (inf.name || 'кулаки') + '): ' + (inf.melee ? 'сработает, когда враг подойдёт вплотную.' : 'выстрел сорвётся, когда враг в пределах дальности начнёт действовать.')); return ok(); }
    case 'search': {
      if (!needA()) return no('Действие уже потрачено.'); cb.actionUsed = true; var hid = alive(cb).filter(function (x) { return x.hidden; });
      var chk = E.check(c, { skill: 'perception', dc: hid.length ? Math.max.apply(null, hid.map(function (x) { return x.stealthDC || 12; })) : 10, hearing: true });
      if (!hid.length) { log(cb, 'sys', 'Ты осматриваешь поле боя: все враги на виду.', chk); return ok([chk]); }
      var found = hid.filter(function (x) { return chk.total >= (x.stealthDC || 12); }); found.forEach(function (x) { x.hidden = false; });
      log(cb, found.length ? 'sys' : 'miss', found.length ? 'Ты замечаешь: ' + found.map(function (x) { return x.name + ' (' + ZN.NAMES[ZN.z(x)] + ')'; }).join(', ') + '.' : 'Тьма молчит — никого не видно.', chk); return ok([chk]); }
    case 'help': return no('Помочь некому: ты сражаешься один. (Помощь союзнику появится, когда у героя будут спутники в бою.)');
    case 'object': if (!needA()) return no('Действие уже потрачено.'); cb.actionUsed = true; say('Ты тратишь действие на предмет: ' + (arg || 'возишься со снаряжением') + '.'); return ok();
    case 'grapple': case 'shove': {
      if (cb.actionUsed) return no('Действие уже потрачено.'); var e = ZN.adjTarget(st, idx); if (!e) return no();
      if (ZN.z(e) !== 0 || e.edge) { if (!ZN.approach(st, cb.enemies.indexOf(e), true) || ZN.z(e) !== 0 || e.edge) return no('Чтобы ' + (kind === 'grapple' ? 'схватить' : 'толкнуть') + ' ' + e.name + ', нужно быть вплотную.'); }
      if (ZN.sizeOf(e) > ZN.heroSize(c) + 1) return no(e.name + ' слишком велик для этого.');
      if (kind === 'grapple' && ZN.dragged(e)) return no(e.name + ' уже в захвате.');
      var ch = ZN.contest(st, e, kind === 'grapple' ? 'Захват' : 'Толчок'); ZN.useAttack(cb); cb.hidden = false;
      if (!ch.success) { log(cb, 'miss', e.name + ' вырывается из твоих рук.', ch); return ok([ch]); }
      if (kind === 'grapple') { CL.addEC(e, 'grappled'); e.grappledBy = 'pc'; log(cb, 'hit', 'Ты хватаешь ' + e.name + ': скорость 0, никуда не денется.', ch); ZN.note(cb, 'герой схватил ' + e.name); }
      else if (arg === 'push') { e.zone = 1; e.edge = false; if (ZN.dragged(e)) { CL.delEC(e, 'grappled'); e.grappledBy = null; } log(cb, 'hit', 'Ты отталкиваешь ' + e.name + ' — теперь ' + ZN.NAMES[1] + '.', ch); ZN.note(cb, 'герой оттолкнул ' + e.name); }
      else { CL.addEC(e, 'prone'); log(cb, 'hit', 'Ты сбиваешь ' + e.name + ' с ног.', ch); ZN.note(cb, 'герой сбил с ног ' + e.name); }
      return ok([ch]); }
    case 'escape': {
      if (!ZN.has(c, 'grappled') && !ZN.has(c, 'restrained')) return no('Тебя никто не держит.'); if (!needA()) return no('Действие уже потрачено.'); cb.actionUsed = true;
      var sk = E.skillMod(c, 'acrobatics') > E.skillMod(c, 'athletics') ? 'acrobatics' : 'athletics', ec = E.check(c, { skill: sk, dc: c.grappleDC || 12 });
      if (ec.success) { E.delCond(c, 'grappled'); E.delCond(c, 'restrained'); c.grappledBy = null; cb.speed = ZN.speed(c); cb.move = Math.max(0, cb.speed - cb.moved); log(cb, 'sys', 'Ты вырываешься!', ec); } else log(cb, 'miss', 'Хватка не поддаётся.', ec); return ok([ec]); }
    case 'dropconc': return ZN.dropConc(st, 'ты отпускаешь заклинание') ? { rolls: [], acted: false } : no('Ты ни на чём не концентрируешься.');
    case 'auto': if (cb.auto[arg] !== undefined) { cb.auto[arg] = !cb.auto[arg]; say('Авто-реакция «' + ({ shield: 'Щит', counter: 'Контрзаклинание', rebuke: 'Адское возмездие', oa: 'Атака по возможности' })[arg] + '»: ' + (cb.auto[arg] ? 'вкл' : 'выкл') + '.'); } return { rolls: [], acted: false };
  }
  return no();
};
// hide needs cover or distance; off-hand needs a light weapon attack first; area features respect zones
var _feature = C.feature;
ZN.NEAR_F = { turnUndead: 1, spores: 0, unholy: 1, pyre: 1, hush: 1, intim: 1, presence: 2 };
C.feature = function (st, f, idx) { var c = st.pc, cb = ZN.ensure(st); if (!cb) return _feature(st, f, idx);
  if (f === 'hide' || f === 'cunning_hide') { if (!cb.pcCover && !ZN.has(c, 'invisible') && alive(cb).some(function (x) { return ZN.z(x) === 0 && !ZN.incap(x) && !ZN.has(x, 'blinded'); })) { log(cb, 'sys', 'Спрятаться негде: враг вплотную, а ты на виду. Отступи или укройся.'); return []; }
    var wasB = cb.bonusUsed, r = _feature(st, f, idx); if (f === 'hide' && CL.lv(c, 'rogue') < 2) { cb.bonusUsed = wasB; cb.actionUsed = true; } if (cb.hidden) { var lr = r.filter(function (x) { return x.kind === 'check'; })[0]; cb.hideDC = lr ? lr.total : 12; } return r; }
  if (f === 'offhand') { var oh = c.inv.filter(function (x) { return x.eq && x.slot === 'off'; })[0], li = ZN.weaponInfo(oh); if (!cb.lightAtk || !li.light) { log(cb, 'sys', 'Атака второй рукой — бонусным действием и только после удара лёгким оружием вплотную, когда во второй руке тоже лёгкое оружие.'); return []; } }
  if (ZN.NEAR_F[f] !== undefined) { var lim = ZN.NEAR_F[f], _al = C.alive; C.alive = function (cb2) { return _al(cb2).filter(function (x) { return ZN.z(x) <= lim; }); }; try { return _feature(st, f, idx); } finally { C.alive = _al; } }
  return _feature(st, f, idx); };
var _use = C.useItem;
C.useItem = function (st, invIdx, idx) { var c = st.pc, cb = ZN.ensure(st), it = c.inv[invIdx], d = it && R.ITEMS[it.id]; if (d && d.kind === 'throw') { var e = C.targetOk(cb, idx); if (e && ZN.z(e) >= 3) { log(cb, 'sys', d.name + ' так далеко не добросить.'); return []; } } return _use(st, invIdx, idx); };
// ---- turn flow helpers for UI and bots ----
ZN.bonusLeft = function (st) { var c = st.pc, cb = st.combat; return !cb.bonusUsed && (c.res.secondWind || (c.cls === 'rogue' && c.lvl >= 2)) || !!c.res.actionSurge || (!cb.bonusUsed && CL.bonusLeft(st)); };
ZN.shouldEnd = function (st) { var c = st.pc, cb = st.combat; if (!cb || cb.over || !cb.actionUsed) return false; if (ZN.bonusLeft(st)) return false;
  if (cb.move >= ZN.COST[0] && c.hp > 0 && ZN.speed(c) > 0 && alive(cb).some(function (e) { return ZN.z(e) > 0; })) return false; return true; };
ZN.canHit = function (st, e, w) { var c = st.pc, info = ZN.weaponInfo(w || E.equipped(c, 'weapon')), z = ZN.z(e); if (info.melee) return (z === 0 && ZN.dist(e) <= info.reach) || (info.thrown && ZN.FT[z] <= info.range[1]); return ZN.FT[z] <= info.range[1]; };
// bot helper: get into position for a weapon (melee) or spell attack; dashes with the action when the target is too far
ZN.botPrep = function (st, idx, opt) { var c = st.pc, cb = ZN.ensure(st); if (!cb || cb.over) return idx; opt = opt || {}; var e = cb.enemies[idx];
  if (opt.spell) { var sp1 = R.SPELLS[opt.spell] || {}, adj = alive(cb).some(function (x) { return ZN.z(x) === 0 && !ZN.incap(x); });
    if (adj && !sp1.melee && ZN.AREA[opt.spell] !== 'cone' && (sp1.t === 'attack' || (sp1.aoe && (ZN.AREA[opt.spell] || 'sphere') === 'sphere')) && c.hp > c.hpMax * 0.6 && alive(cb).filter(function (x) { return ZN.z(x) === 0; }).length === 1 && cb.move >= ZN.COST[0]) ZN.retreat(st, true);
    var rg = ZN.spellRange(opt.spell); var inR = alive(cb).filter(function (x) { return ZN.dist(x) <= rg; }); if (e && ZN.dist(e) <= rg) return idx; if (inR.length) return cb.enemies.indexOf(inR[0]); if (e) ZN.approach(st, idx, true); return idx; }
  var w = opt.w, info = ZN.weaponInfo(w || E.equipped(c, 'weapon')); var ok2 = alive(cb).filter(function (x) { return ZN.canHit(st, x, w); }); if (e && ZN.canHit(st, e, w)) return idx; if (ok2.length) return cb.enemies.indexOf(ok2[0]);
  if (info.melee && e) { if (!ZN.approach(st, idx, true) && !cb.actionUsed) { ZN.act(st, 'dash', idx); ZN.approach(st, idx, true); if (ZN.z(e) !== 0) ZN.approach(st, idx, true); } }
  return idx; };
ZN.botHide = function (st) { var c = st.pc, cb = ZN.ensure(st); if (!cb || cb.hidden) return; var adj = alive(cb).some(function (x) { return ZN.z(x) === 0 && !ZN.incap(x); }); if (adj && !cb.pcCover && cb.move >= 5) ZN.takeCover(st, 2); };
// ---- labels for the UI and the master ----
ZN.condList = function (x) { var out = []; (x.cond || []).forEach(function (k) { var nm = R.CONDITIONS[k] || k; if (k === 'exhausted') nm += ' ' + ZN.exh(x); out.push(nm); }); return out; };
ZN.chipHtml = function (st, e) { var z = ZN.z(e); return '<span class="zchip z' + z + '">' + ZN.NAMES[z] + (z === 0 && e.edge ? ' 10фт' : '') + '</span>' + (e.cover ? '<span class="zchip zc">½ укр.</span>' : '') + (e.hidden ? '<span class="zchip zh">скрыт</span>' : '') + (e.reacted ? '<span class="zchip zr">реакц.✗</span>' : ''); };
ZN.statusHtml = function (st) { var c = st.pc, cb = st.combat, dot = function (used, lab, t) { return '<span class="zs ' + (used ? 'u' : 'a') + '" title="' + t + '">' + lab + (used ? '○' : '●') + '</span>'; };
  var conc = c.conc ? (R.SPELLS[c.conc] || { name: c.conc }).name : '', cs = ZN.condList(c);
  return '<div class="zst" id="zst">' + dot(cb.actionUsed, 'Действ.', 'Действие') + dot(cb.bonusUsed, 'Бонус', 'Бонусное действие') + dot(cb.reactUsed, 'Реакц.', 'Реакция') + '<span class="zs" id="zmove">⇆ ' + cb.move + '/' + cb.speed + ' фт</span>' + (conc ? '<span class="zs zcn">◎ ' + esc(conc) + '</span>' : '') + (cb.pcCover ? '<span class="zs">⛨ ' + (cb.pcCover >= 5 ? '¾' : '½') + '</span>' : '') + (cb.disengaged ? '<span class="zs">отход</span>' : '') + (cb.ready ? '<span class="zs">⌛ готов</span>' : '') + (cs.length ? '<span class="zs zcd">' + esc(cs.join(', ')) + '</span>' : '') + '</div>'; };
G.C.HELP = 'В бою пиши, что делаешь: «атакую мечом второго зомби», «подхожу к гулю», «отступаю», «осторожно отхожу», «рывок», «прячусь за колонну», «держу заклинание огненный шар», «готовлю удар», «ищу спрятавшихся», «хватаю бандита», «сбиваю с ног», «вырываюсь», «встаю», «кастую огненный шар», «пью зелье лечения», «уклоняюсь», «второе дыхание», «убеждаю их сдаться», «бегу прочь», «конец хода».';
// ---- typed commands ----
var _typed = C.typed;
C.typed = function (st, text, dflt) {
  var c = st.pc, cb = ZN.ensure(st), t = String(text || '').toLowerCase().replace(/ё/g, 'е'); if (!cb) return _typed(st, text, dflt);
  if (C.playerDown(st)) return _typed(st, text, dflt);
  var tgt = C.findTarget(st, text, dflt), R2 = function (r) { return r; };
  var spellIn = function () { var list = c.cantrips.concat(c.spells); return list.filter(function (s) { return C.mentions(text, R.SPELLS[s].name, C.GENERIC); })[0]; };
  if (/(держу|удерживаю|придерживаю|готовлю|подготавлива|наготове|жду,? когда|как только)/.test(t) && !/(конец хода)/.test(t)) { var s0 = spellIn(); if (s0 || /заклинан|чары|заклят/.test(t)) { var sid = s0 || c.cantrips.concat(c.spells).filter(function (s) { var sp = R.SPELLS[s]; return (sp.t === 'attack' || sp.t === 'save') && C.canCast(c, s); })[0]; if (!sid) { log(cb, 'sys', 'Нечего удерживать.'); return { rolls: [], acted: false }; } return ZN.act(st, 'ready', tgt, 'spell:' + sid); } return ZN.act(st, 'ready', tgt); }
  if (/(отпуска\S* (заклинан|концентрац)|сбрасываю концентрац|прекращаю концентрац)/.test(t)) return ZN.act(st, 'dropconc', tgt);
  if (/(вырыва|высвобожда|освобожда)/.test(t) && (ZN.has(c, 'grappled') || ZN.has(c, 'restrained'))) return ZN.act(st, 'escape', tgt);
  if (/(^|\s)(встаю|поднимаюсь|вскакиваю)/.test(t) && E.hasCond(c, 'prone')) return ZN.act(st, 'stand', tgt);
  if (/(помогаю|помочь союзник)/.test(t)) return ZN.act(st, 'help', tgt);
  var coverW = /(укрыти|укрываюсь|укроюсь|за колонн|за стен|за ящик|за камен|за дерев|за угол|за повозк|за бочк|за валун|за телег|за опрок|за алтар|за щит из)/.test(t);
  if (coverW) { var lvl = /(стен|угол|угл|валун|полностью|за алтар)/.test(t) ? 5 : 2, took = ZN.act(st, 'cover', tgt, lvl); var rolls0 = [];
    if (/(пряч|спряч|скрыва|затаи)/.test(t) && !cb.hidden) { var hb = CL.lv(c, 'rogue') >= 2 ? !cb.bonusUsed : !cb.actionUsed; if (hb) rolls0 = C.feature(st, 'hide', tgt); }
    return { rolls: rolls0, acted: took.acted || rolls0.length > 0 }; }
  if (/(осторожно отхож|осторожно отступа|выхожу из ближнего|разрываю контакт|отхожу,? не подставляясь|отступаю,? не подставляясь|^отход$|^отхожу осторожно)/.test(t)) { var d0 = ZN.act(st, 'disengage', tgt); if (!d0.acted) return d0; ZN.retreat(st); return d0; }
  if (/(рывок|рывком|во весь дух|со всех ног|ускоряюсь|мчусь)/.test(t)) { var r1 = ZN.act(st, 'dash', tgt); if (r1.acted && /(к |на |вперед)/.test(t)) ZN.approach(st, tgt, true); else if (r1.acted && /(назад|прочь|от )/.test(t)) ZN.retreat(st); return r1; }
  if (/(подхож|подойду|подбега|сближа|приближа|иду к|бегу к|двигаюсь к|шагаю к|подступа|рвусь к|кидаюсь к|бросаюсь к|наступаю на|вплотную к|подкрадыва)/.test(t) && !/(атак|бью|ударяю|рублю|колю|стреля)/.test(t)) return ZN.approach(st, tgt) ? { rolls: [], acted: true } : { rolls: [], acted: false };
  if (/(отступа|отхожу|отбега|пячусь|отодвига|разрываю дистанц|увеличиваю дистанц|отпрыгива|отскакива)/.test(t)) return ZN.retreat(st) ? { rolls: [], acted: true } : { rolls: [], acted: false };
  if (/(ищу|высматрива|осматрива\S* (поле|зал|тени)|прислушива|выискива)/.test(t)) return ZN.act(st, 'search', tgt);
  if (/(толка|оттолк|сбиваю с ног|сбить с ног|валю|опрокидыва|подсекаю)/.test(t)) return ZN.act(st, 'shove', tgt, /оттолк|отталк/.test(t) ? 'push' : 'prone');
  if (/(хватаю|захват|схватить|обхватыва|сграбаст|вцепляюсь|беру в захват)/.test(t) && !/(зель|склянк|флакон|оружи|меч|щит)/.test(t)) return ZN.act(st, 'grapple', tgt);
  if (/(второй рукой|левой рукой|вторым клинком|вторым кинжалом)/.test(t)) { if (cb.bonusUsed) { log(cb, 'sys', 'Бонусное действие в этом ходу уже потрачено.'); return { rolls: [], acted: false }; } var rr = C.feature(st, 'offhand', tgt); return { rolls: rr, acted: rr.length > 0 }; }
  if (/(дергаю|открываю|закрываю|поджигаю|зажигаю|гашу|переворачиваю стол|опрокидываю стол|режу веревк)/.test(t)) return ZN.act(st, 'object', tgt, String(text).slice(0, 60));
  return _typed(st, text, dflt);
};
})();

// a4_world: world bible (single source; tests/dump_bible.cjs writes design/WORLD_BIBLE.md)
G.W = {};
G.W.title = 'Мор и Ладан';
G.W.subtitle = 'Акт I. Карантин';
G.W.pitch = 'Вельмарка, десятый год после Войны Двух Знамён. Поля удобрены костями, деньги обесценены, а с востока ползёт Пепельный мор — серая сыпь, после которой мёртвые не всегда лежат спокойно. Город Вельград заперт на карантин. Церковь Скованного Солнца обещает спасение через причастие, Инквизиция — через огонь, секта Тихой Матери — через ласковую смерть. Ты приходишь к Воротам Скорби, когда над стенами снова поднимается дым.';
G.W.tone = 'Тёмное фэнтези: грязь, голод, вера, которая гниёт изнутри; люди страшнее чудовищ, но чудовища тоже есть. Магия редка, опасна и пахнет палёной кожей. Мораль серая: у каждого злодея есть причина, у каждой победы — цена.';
G.W.factions = {
  church: { name: 'Церковь Скованного Солнца', desc: 'Государственная вера: Солнце, закованное в цепи ради людей, «чтобы не сжечь грешных». Во главе Вельградского собора — архидьякон Сильвестр. Раздаёт «святое причастие» больным. Богата, напугана, лжёт.' },
  inquisition: { name: 'Орден Пепельного Креста (Инквизиция)', desc: 'Карающая рука Церкви. Брат Ансельм прибыл с двумя десятками братьев и списком «очищения»: он хочет сжечь Нижний город целиком, пока мор не ушёл за стены.' },
  cult: { name: 'Дети Тихой Матери', desc: 'Секта, считающая мор милостью: смерть без страха, сон без боли. Помогают умирающим, крадут трупы, поют колыбельные над ямами. Ведёт их Мать Ведана.' },
  widows: { name: 'Псы Вдовы', desc: 'Наёмная рота, держащая карантинные ворота по найму маркграфа. Маркграф перестал платить. Капитан Грета решает, кого грабить первым.' },
  doctors: { name: 'Чумные лекари', desc: 'Горстка врачей в клювастых масках. Лечат кровопусканием, уксусом и молитвой; лучший из них, доктор Лазарь Мороз, лечит иначе — и об этом лучше не спрашивать.' },
  barrow: { name: 'Курганный народ', desc: 'Древние князья, похороненные под Вороновым полем задолго до Церкви. Они не мертвы, а заперты. Один из них проснулся, когда церковные копатели вскрыли его курган.' }
};
G.W.regions = {
  gate: { name: 'Ворота Скорби', kind: 'gate', desc: 'Лагерь беженцев у восточной стены Вельграда: грязь по щиколотку, костры из мебели, вонь хлорки и горелого мяса. Наёмники пропускают внутрь только с пропуском лекаря, за золото или мёртвыми — на телегах к ямам.', sights: ['карантинные ворота с виселицей', 'чумные телеги', 'палатка лекарей', 'погребальные костры у рва', 'вход в сточную трубу под стеной'], encounters: ['bandit', 'guard', 'mastiff'], links: ['lower', 'olkhovka', 'mire'], npcs: ['greta', 'tisha'] },
  lower: { name: 'Нижний город', kind: 'slums', desc: 'Трущобы Вельграда за карантинными цепями: дома с намалёванными углём крестами, заколоченные двери, крысы размером с кошку. Здесь Чумной двор, кожевня Лазаря, трактир «Висельный гусь» и вход в Клоаку.', sights: ['Чумной двор с рядами носилок', 'кожевня доктора Лазаря', 'трактир «Висельный гусь»', 'баня «Тёплый Ключ» (парная, плата вперёд)', 'решётка Клоаки', 'стена с именами умерших'], encounters: ['rat', 'rat_swarm', 'zombie', 'thug', 'cultist'], links: ['gate', 'upper', 'sewers'], npcs: ['lazar', 'marta', 'tisha', 'ilsa', 'hedvig'] },
  sewers: { name: 'Клоака', kind: 'sewer', desc: 'Каменные кишки города: по колено в нечистотах, своды в селитре, где-то капает. Здесь прячутся Дети Тихой Матери, и сюда сбрасывают тех, кого не успели сжечь.', sights: ['подземная часовня секты', 'гора безымянных тел', 'старый водосток к собору'], encounters: ['rat_swarm', 'zombie', 'cultist', 'ghoul', 'shadow'], links: ['lower', 'catacombs'], npcs: ['vedana'] },
  upper: { name: 'Верхний город', kind: 'cathedral', desc: 'Чистые улицы, запертые особняки, гвардия у каждого угла. Над всем — Собор Скованного Солнца: позолоченные цепи на фасаде, очередь больных за причастием, звон, который не смолкает ни днём, ни ночью.', sights: ['Собор Скованного Солнца', 'соборный архив', 'дом Инквизиции', 'площадь костров'], encounters: ['guard', 'flagellant', 'plague_knight'], links: ['lower', 'catacombs'], npcs: ['anselm', 'silvestr'] },
  olkhovka: { name: 'Ольховка', kind: 'village', desc: 'Село в полудне пути от города, сожжённое «для очищения» месяц назад. Обугленные срубы, мельница без крыльев, кладбище с разрытыми могилами. Здесь мор начался — и кто-то до сих пор приходит за мёртвыми.', sights: ['мельница старосты', 'разрытое кладбище', 'обгорелая церковь', 'колодец, забитый телами'], encounters: ['zombie', 'wolf', 'bandit', 'cultist', 'captain'], links: ['gate', 'barrows', 'mire'], npcs: ['jan'] },
  mire: { name: 'Марь (Гнилые топи)', kind: 'swamp', desc: 'Болота к югу от тракта: туман, кривые ольхи, утонувшие деревни, чьи колокольни торчат из воды. Здесь живёт знахарка Ружа, а в омутах шепчут утопленники.', sights: ['хижина Ружи на сваях', 'затопленная колокольня', 'тропа к монастырю на скале'], encounters: ['shadow', 'zombie', 'wolf', 'specter'], links: ['gate', 'olkhovka', 'monastery'], npcs: ['ruzha'] },
  monastery: { name: 'Монастырь Святой Ирмы', kind: 'monastery', desc: 'Женская обитель на скале над Марью, мёртвая уже два месяца. Ворота открыты, в трапезной накрыто на сорок сестёр — и все сорок сидят за столом. В скриптории — дневники; в подвалах — то, что Сильвестр привёз из курганов.', sights: ['трапезная мертвецов', 'скрипторий с дневниками', 'колокольня, где прячется сестра Агата', 'подвальная лаборатория архидьякона'], encounters: ['zombie', 'ghast', 'specter', 'fanatic'], links: ['mire', 'barrows'], npcs: ['agatha'] },
  barrows: { name: 'Вороново поле (Курганы)', kind: 'barrow', desc: 'Холмы древних могил к северу от Ольховки. Вороньё, ветер, свежие отвалы земли: церковные копатели вскрыли самый большой курган и ушли в спешке, бросив лопаты. Внутри не тихо.', sights: ['вскрытый Княжий курган', 'брошенный лагерь копателей', 'каменный круг с выбитыми ликами'], encounters: ['skeleton', 'wight', 'dire_wolf', 'shadow'], links: ['olkhovka', 'monastery'], npcs: ['voron'] },
  catacombs: { name: 'Катакомбы под собором', kind: 'crypt', desc: 'Под Собором Скованного Солнца — склепы епископов, а под ними старше: курганные ходы, в которые Церковь когда-то вбила свой фундамент. Там, у пересохшей купели, архидьякон Сильвестр причащает город из Чаши Первого Мора.', sights: ['склеп епископов', 'курганный ход', 'купель Чаши'], encounters: ['zombie', 'ghoul', 'plague_knight', 'skeleton'], links: ['upper', 'sewers'], npcs: ['silvestr'] }
};
G.W.npcs = {
  greta: { name: 'Капитан Грета Вдовья', role: 'командир «Псов Вдовы» у ворот', voice: 'Грубая, хриплая, матерится по делу, торгуется за всё; называет всех «мясо» или «покойничек».', wants: 'денег и выхода из этой дыры', secret: 'Маркграф не платит третий месяц; Грета готовит налёт на соборную казну.' },
  tisha: { name: 'Тиша-пепельник', role: 'беспризорник лет одиннадцати, собирает пепел с костров и продаёт как «святой»', voice: 'Быстрый говорок, уличный жаргон, врёт не моргнув, но верен тому, кто его накормил.', wants: 'найти сестрёнку, увезённую на Чумной двор', secret: 'Знает лаз через Клоаку прямо под собор.' },
  lazar: { name: 'Доктор Лазарь Мороз', role: 'чумной лекарь, хозяин старой кожевни', voice: 'Сардонический, усталый, медицинская латынь вперемешку с чёрными шутками; пьёт уксусную настойку.', wants: 'лекарство — и чтобы его имя пережило мор', secret: 'Испытывает сыворотки на живых больных в подвале кожевни; знает, что заражение идёт через соборное причастие.' },
  marta: { name: 'Марта Беззубая', role: 'хозяйка трактира «Висельный гусь»', voice: 'Шепелявит, сплетничает, всех зовёт «солнышко», за слухи берёт медью или новостями.', wants: 'пережить всех', secret: 'Прячет в погребе беглую послушницу из монастыря.' },
  anselm: { name: 'Брат Ансельм', role: 'инквизитор Ордена Пепельного Креста', voice: 'Тихий, безупречно вежливый, говорит цитатами из Устава Креста; никогда не повышает голос, даже приговаривая.', wants: 'сжечь Нижний город, пока мор не ушёл за стены', secret: 'Под перчаткой у него на запястье уже серая сыпь.' },
  silvestr: { name: 'Архидьякон Сильвестр', role: 'глава Вельградского собора; финальный противник акта', voice: 'Проповеднический, возвышенный, ласковый и безумный; говорит о себе как о «сосуде Солнца».', wants: 'причастить весь мир из Чаши и «расковать Солнце»', secret: 'Нашёл Чашу Первого Мора в Княжьем кургане и пьёт из неё; мор идёт от его причастия.' },
  vedana: { name: 'Мать Ведана', role: 'жрица Детей Тихой Матери', voice: 'Шёпот, колыбельные интонации, «дитя моё»; никогда не лжёт, но и всей правды не говорит.', wants: 'чтобы мор стал «тихим» — смертью без боли для всех', secret: 'Была сестрой обители Святой Ирмы и родной сестрой Сильвестра.' },
  ruzha: { name: 'Старуха Ружа', role: 'болотная знахарка', voice: 'Говорит присказками и загадками, хихикает, зовёт героя «соколик»/«пташка».', wants: 'чтобы курганного князя снова уложили спать', secret: 'Знает обряд, которым можно разбить Чашу; плата — воспоминание или зуб.' },
  jan: { name: 'Ян Мельник', role: 'бывший староста Ольховки, единственный выживший', voice: 'Сломленный, пьяный, говорит обрывками, всё время просит прощения.', wants: 'искупления или смерти', secret: 'Продал церковным копателям тела односельчан и показал им дорогу к курганам.' },
  agatha: { name: 'Сестра Агата', role: 'последняя живая сестра обители Святой Ирмы, прячется на колокольне', voice: 'Полубезумная, молится навзрыд, вспоминает дневник по строчкам.', wants: 'чтобы кто-то похоронил сестёр', secret: 'Видела, как Сильвестр причастил всю обитель из чёрной чаши.' },
  ilsa: { name: 'Ильза', role: 'банщица в бане «Тёплый Ключ» (работает за плату, по своей воле)', trade: true, voice: 'Спокойная, чуть насмешливая, называет клиентов «гость»; о деньгах говорит прямо, о себе — мало.', wants: 'накопить на собственную лавку в Верхнем городе и дожить до весны', secret: 'Слышит всё, что болтают в парной: знает, кто из стражи берёт взятки и кто платит Грете.' },
  hedvig: { name: 'Матушка Хедвиг', role: 'хозяйка бани «Тёплый Ключ»', voice: 'Деловая, тяжёлая на руку, считает каждое полено; «в моём доме никого не неволят» — её единственное правило.', wants: 'чтобы баню не сожгли и не обложили новой податью', secret: 'Платит Псам Вдовы за покой и прячет в подполе запас уксуса и трав для лекарей.' },
  voron: { name: 'Князь Ворон', role: 'древний курганный князь, проснувшийся мертвец', voice: 'Архаичная речь, «ты, смертный», холодная гордость; держит слово.', wants: 'вернуть Чашу в свой курган и снова уснуть', secret: 'Чаша — это его погребальный дар, проклятый ещё до Церкви; разбить её можно только его мечом или обрядом Ружи.' }
};
// ages: every named NPC has an explicit age; only adults (18+) may take part in anything romantic or sexual
G.W.ages = { greta: 38, tisha: 11, lazar: 52, marta: 61, anselm: 44, silvestr: 58, vedana: 47, ruzha: 70, jan: 49, agatha: 29, voron: 900, ilsa: 31, hedvig: 46 };
Object.keys(G.W.npcs).forEach(function (k) { var n = G.W.npcs[k]; n.age = G.W.ages[k]; n.adult = typeof n.age === 'number' && n.age >= 18; });
G.W.bathhouse = 'В бане «Тёплый Ключ» (Нижний город) работают только взрослые женщины, по своей воле; цена за ночь 8–25 зол. вперёд; хозяйка Хедвиг не терпит принуждения.';
G.W.acts = [{ id: 'act1', title: 'Акт I. Карантин', milestones: [
  { id: 'm1_gate', title: 'Войти в Вельград', goal: 'Попасть за карантинные ворота.', hint: 'Пути: подкупить или убедить Грету, наняться к лекарям, пройти Клоакой с Тишей, проскользнуть с чумной телегой, сойтись с Инквизицией.', xp: 100 },
  { id: 'm2_source', title: 'Нулевой больной', goal: 'Выяснить, откуда пришёл мор.', hint: 'Лазарь и тела на Чумном дворе указывают на Ольховку и монастырь Святой Ирмы; Марта знает слухи; Тиша видел, кого возят к собору.', xp: 150 },
  { id: 'm3_threads', title: 'Три нити', goal: 'Пройти хотя бы две из трёх нитей: Ольховка (Ян и разрытые могилы), монастырь Святой Ирмы (дневники, Агата, подвал), Вороново поле (вскрытый курган, князь Ворон).', hint: 'Каждая нить — отдельный флаг: thread_olkhovka, thread_monastery, thread_barrows.', xp: 300, needFlags: 2 },
  { id: 'm4_truth', title: 'Правда о Чаше', goal: 'Понять: Сильвестр вынес из кургана Чашу Первого Мора и причащает из неё город; выбрать союзников (Лазарь, Ансельм, Ведана, Грета, Ворон, Ружа).', hint: 'Решение здесь определяет концовку; NPC требуют цену.', xp: 300 },
  { id: 'm5_cathedral', title: 'Собор Скованного Солнца', goal: 'Спуститься в катакомбы и встретить Сильвестра у купели.', hint: 'Босс: Архидьякон Сильвестр (ПО 5). Пути: штурм с Гретой, лаз Тиши, приглашение на причастие, сделка с Веданой.', xp: 500, boss: 'boss_silvestr' }
] }];
G.W.endings = {
  fire: { name: 'Очищение огнём', desc: 'Ансельм сжигает Нижний город. Мор остановлен, тысячи мертвы, Инквизиция правит Вельградом.' },
  broken: { name: 'Разбитая Чаша', desc: 'Чаша разбита мечом Ворона или обрядом Ружи. Сильвестр мёртв, мор слабеет; на героя ложится печать курганов.' },
  cure: { name: 'Кровь святого', desc: 'Лазарь варит сыворотку из крови Сильвестра. Город спасён ценой, которую придётся платить герою или кому-то рядом.' },
  silence: { name: 'Тихая Мать', desc: 'Чаша отдана Ведане. Мор становится «тихим»: люди засыпают и не просыпаются, без боли. Секта поёт над половиной Вельмарки.' },
  vessel: { name: 'Новый сосуд', desc: 'Герой пьёт из Чаши сам и становится новым святым мора. Самый тёмный исход.' },
  fallen: { name: 'Безымянная яма', desc: 'Герой погиб. Мор продолжает путь на запад.' }
};
G.W.clock = { name: 'Часы мора', max: 8, beats: { 2: 'Беженцы у ворот начинают умирать сотнями; Грета перестаёт пропускать кого-либо.', 4: 'Ансельм начинает жечь кварталы Нижнего города по одному.', 6: 'Мёртвые поднимаются на Чумном дворе; карантин рушится.', 8: 'Город падает. Если финал не достигнут — концовка «Очищение огнём» без участия героя.' } };
G.W.rumors = ['В Ольховке мёртвые копали себе могилы обратно — изнутри.', 'Архидьякон не ест и не спит уже месяц, а свечи в соборе горят синим.', 'Псам Вдовы не платят, и они продают пропуска — по десять золотых за голову.', 'Сестёр Святой Ирмы никто не хоронил: они до сих пор сидят за столом.', 'У инквизитора одна перчатка никогда не снимается.', 'В Клоаке поют колыбельные — красивые, аж мороз по коже.', 'Знахарка в Мари берёт плату зубами. Не деньгами — зубами.', 'Курганы на Вороновом поле кто-то вскрыл, и с тех пор вороны там не садятся.'];
G.W.opening = function (pc) {
  var bgl = { acolyte: 'Символ Скованного Солнца на твоей груди здесь не греет — на него смотрят с ненавистью.', deserter: 'Наёмники у ворот носят те же нашивки, что ты когда-то спорол с плеча. Кто-нибудь может узнать.', leech: 'Клювастая маска на поясе пахнет травами; люди в лагере расступаются, как перед смертью.', convict: 'Рубцы от кандалов под рукавами ещё не сошли. У виселицы над воротами пустая петля.', puppeteer: 'Кукла-скоморох в котомке молчит. Кажется, здесь ей не до смеха.', scribe: 'Печать опального аббатства жжёт карман: в ней ответ, который ты ещё не понял.', gravedigger: 'Ты узнаёшь запах сразу: так пахнет яма, которую слишком долго не засыпали.' }[pc.bg] || '';
  return 'Дождь идёт третий день, и вместе с ним с неба падает пепел.\n\nТы стоишь в грязи у Ворот Скорби, восточного входа в Вельград. Позади — лагерь беженцев: тысяча костров, тысяча кашляющих глоток, дети, которые уже не плачут. Впереди — стена в три человеческих роста, карантинная цепь поперёк дороги и виселица, на которой ветер раскачивает того, кто пытался перелезть. Над городом, за стеной, бьёт колокол собора — ровно, безостановочно, будто отсчитывает чьё-то время.\n\nУ ворот наёмники в чёрно-жёлтых плащах — «Псы Вдовы» — разворачивают телегу с живыми и пропускают телегу с мёртвыми. Их капитан, широкая женщина с обожжённой щекой, пересчитывает монеты в шлеме. Рядом в грязи сидит чумазый мальчишка с мешком, полным пепла, и внимательно, слишком внимательно, смотрит на тебя.\n\n' + bgl + '\n\nТебе нужно попасть внутрь. Причина — твоя; но ворота закрыты для всех, у кого нет пропуска, золота или смерти.';
};
G.W.openingActions = ['Подойти к капитану и спросить о пропуске', 'Подсесть к мальчишке с пеплом', 'Осмотреть стену и сточную трубу'];
// world slice for the DM prompt
G.W.slice = function (st) {
  var reg = G.W.regions[st.region] || G.W.regions.gate, out = [];
  out.push('ТЕКУЩИЙ РЕГИОН: ' + reg.name + ' — ' + reg.desc);
  out.push('Приметы: ' + reg.sights.join('; ') + '. Типичные угрозы (id для [COMBAT]): ' + reg.encounters.join(', ') + '.');
  out.push('Соседние регионы (id для [SCENE]): ' + reg.links.map(function (k) { return k + ' — ' + G.W.regions[k].name; }).join('; ') + '.');
  var ids = {}; (reg.npcs || []).forEach(function (k) { ids[k] = 1; }); Object.keys(st.npcRel || {}).forEach(function (k) { ids[k] = 1; });
  var npcs = Object.keys(ids).filter(function (k) { return G.W.npcs[k]; }).map(function (k) { var n = G.W.npcs[k], r = (st.npcRel || {})[k]; return '- ' + k + ': ' + n.name + ', ' + (n.adult ? 'ВЗРОСЛЫЙ(ая), ' + n.age + (n.age > 120 ? ' (мёртв веками)' : ' лет') : 'НЕСОВЕРШЕННОЛЕТНИЙ(яя), ' + n.age + ' лет — романтика и всё сексуальное исключены') + ', ' + n.role + '. Голос: ' + n.voice + ' Хочет: ' + n.wants + '. Тайна (не раскрывать без причины): ' + n.secret + (r !== undefined ? ' Отношение к герою: ' + r + '.' : '') + (n.adult && (st.bond || {})[k] ? ' Близость: ' + st.bond[k] + '.' : ''); });
  if (npcs.length) out.push('NPC РЯДОМ ИЛИ ЗНАКОМЫЕ:\n' + npcs.join('\n'));
  var ms = G.W.currentMilestone(st), act = G.W.acts[0];
  out.push('СЮЖЕТНЫЙ ХРЕБЕТ: ' + act.title + '. Текущая веха: ' + ms.id + ' «' + ms.title + '» — ' + ms.goal + ' Подсказка мастеру: ' + ms.hint);
  var done = act.milestones.filter(function (m) { return st.milestones[m.id]; }).map(function (m) { return m.title; });
  if (done.length) out.push('Пройденные вехи: ' + done.join(', ') + '.');
  if (st.region === 'lower') out.push(G.W.bathhouse);
  out.push('Часы мора: ' + st.clock + '/' + G.W.clock.max + '.' + (G.W.clock.beats[st.clock] ? ' Сейчас: ' + G.W.clock.beats[st.clock] : '') + (G.W.clock.beats[st.clock + 1] ? ' Следующее: ' + G.W.clock.beats[st.clock + 1] : ''));
  out.push('Фракции: ' + Object.keys(G.W.factions).map(function (k) { return G.W.factions[k].name; }).join('; ') + '. Слух на выбор: «' + G.W.rumors[st.turn % G.W.rumors.length] + '»');
  return out.join('\n');
};
G.W.currentMilestone = function (st) { var ms = G.W.acts[0].milestones; for (var i = 0; i < ms.length; i++) if (!st.milestones[ms[i].id]) return ms[i]; return ms[ms.length - 1]; };
G.W.allNpcIds = function () { return Object.keys(G.W.npcs); };

// a4y_sandbox (v0.5): the plague plot becomes an optional background; the wider realm (capital, frontier), sandbox endings, ambition-driven context.
G.W.subtitle = 'Вельмарка. Песочница';
G.W.regions.capital = { name: 'Аурель, столица Вельмарки', kind: 'cathedral', desc: 'Столица в двух днях пути на запад: белые стены, Тронный зал Казимиров, рынок, где продают всё — от пряностей до голосов в Совете. Мор сюда ещё не дошёл, но страх уже здесь: двор делит власть над стареющим королём.', sights: ['Тронный зал', 'Совет баронов', 'Монетный двор', 'казармы Гвардии Короны', 'Нижний рынок и гильдейские дома'], encounters: ['royal_guard', 'guard', 'assassin', 'court_mage', 'thug'], links: ['upper', 'frontier'], npcs: ['kazimir', 'irena'] };
G.W.regions.frontier = { name: 'Пограничье (Пустошь Двух Знамён)', kind: 'barrow', desc: 'Выжженные войной земли между Вельмаркой и соседями: брошенные остроги, банды дезертиров, ничьи сёла, которые платят дань тому, у кого больше копий. Здесь власть берут, а не наследуют.', sights: ['острог Чёрного Богдана', 'брошенная крепость Сторожа', 'ничьи сёла', 'старый тракт'], encounters: ['bandit', 'captain', 'veteran', 'dire_wolf', 'warlord', 'troll'], links: ['olkhovka', 'capital'], npcs: ['bogdan'] };
G.W.ALIAS = { aurel: 'capital', aurel_capital: 'capital', throne: 'capital', palace: 'capital', stolica: 'capital', 'столица': 'capital', 'аурель': 'capital', borderlands: 'frontier', border: 'frontier', wastes: 'frontier', 'пограничье': 'frontier' };
G.W.regions.upper.links.push('capital'); G.W.regions.olkhovka.links.push('frontier');
G.W.npcs.kazimir = { name: 'Король Казимир IV', role: 'король Вельмарки, старый и больной', voice: 'Тихий, усталый, говорит медленно и метко; любит проверять людей вопросом, на который нет правильного ответа.', wants: 'передать трон так, чтобы страна не утонула в крови', secret: 'Наследника нет: принц умер от мора, и двор об этом ещё не знает.', age: 67 };
G.W.npcs.irena = { name: 'Канцлер Ирена Валь', role: 'канцлер, фактически правит двором', voice: 'Холодная вежливость, безупречные манеры, ни одного лишнего слова; угрожает улыбкой.', wants: 'власти — для себя или для того, кто будет ей полезен', secret: 'Готовит переворот вместе с бароном Сторожем и ищет «лицо» для народа.', age: 41 };
G.W.npcs.bogdan = { name: 'Атаман Богдан Чёрный', role: 'вожак крупнейшей банды Пограничья', voice: 'Громкий, весёлый, жестокий; называет всех «браток»; уважает только силу и долю в добыче.', wants: 'стать настоящим князем, а не бандитом', secret: 'Под его началом три сотни сабель — и он продаст их тому, кто даст ему титул.', age: 45 };
['kazimir', 'irena', 'bogdan'].forEach(function (k) { G.W.ages[k] = G.W.npcs[k].age; G.W.npcs[k].adult = true; });
G.W.clock.beats[8] = 'Вельград пал: карантин рухнул, Ансельм жжёт кварталы, власть в городе валяется в грязи — бери кто хочет. Мор ползёт к столице. Игра продолжается.';
// ---- sandbox endings: they emerge from what the hero built; the engine checks the state
G.W.endings.king = { name: 'Король Вельмарки', desc: 'Корона на твоей голове и страна у твоих ног. Летописцы ещё спорят, каким королём ты будешь, но имя твоё уже высечено над Тронным залом.', sandbox: true };
G.W.endings.tyrant = { name: 'Железный трон', desc: 'Ты правишь страхом. Виселицы вдоль трактов, шёпот вместо разговоров, порядок, от которого стынет кровь. Вельмарка покорна — пока.', sandbox: true };
G.W.endings.emperor = { name: 'Император', desc: 'Вельмарка стала лишь первой провинцией. Под твоими знамёнами — земли, о которых ты не слышал, когда стоял в грязи у Ворот Скорби.', sandbox: true };
G.W.endings.prophet = { name: 'Пророк', desc: 'Твоё имя поют в подвалах и на площадях. Секта стала верой, вера — силой, а ты — тем, ради кого умирают и убивают.', sandbox: true };
G.W.endings.shadow = { name: 'Теневой князь', desc: 'Короли сменяются, а ты остаёшься: у тебя долги каждого барона, ключи от каждой казны и люди в каждом переулке.', sandbox: true };
G.W.endings.demigod = { name: 'Полубог', desc: 'Смертная оболочка сгорела в собственном свете. Тебе молятся, и ты слышишь каждую молитву — даже те, что лучше бы не слышать.', sandbox: true };
G.W.endings.deity = { name: 'Новый бог', desc: 'Скованное Солнце померкло, а на его месте — ты. Храмы перестраивают под твой знак, и мор отступает или усиливается — по твоей воле.', sandbox: true };
G.W.endings.legend = { name: 'Легенда', desc: 'Ты ушёл туда, куда уходят герои баллад. Кто-то говорит, что видел тебя на западном тракте, кто-то — что ты и не жил вовсе.', sandbox: true };
G.W.endingNeed = function (st, e) {
  var p = st.power || G.PW.make(), d = st.div || G.DV.make(), c = st.pc, miss = [];
  if (e === 'king') { if (p.rank < 4) miss.push('титул ранга 4 (король)'); if (G.AL.evil(c.al)) miss.push('не злое мировоззрение (для злого — tyrant)'); }
  else if (e === 'tyrant') { if (p.rank < 4) miss.push('титул ранга 4'); if (!G.AL.evil(c.al) && p.influence < 90) miss.push('злое мировоззрение или правление страхом при влиянии 90'); }
  else if (e === 'emperor') { if (p.rank < 5) miss.push('титул ранга 5'); }
  else if (e === 'prophet') { if (!p.org || ['cult', 'church'].indexOf(p.org.kind) < 0) miss.push('свой культ или церковь'); if (p.followers < 200 && d.worshippers < 200) miss.push('200 последователей'); }
  else if (e === 'shadow') { if (!p.org || ['guild', 'gang', 'trade'].indexOf(p.org.kind) < 0) miss.push('своя гильдия, банда или торговый дом'); if (p.treasury < 5000) miss.push('казна 5000'); if (p.followers < 100) miss.push('100 людей'); }
  else if (e === 'demigod') { if (d.rank < 1) miss.push('божественный ранг 1'); }
  else if (e === 'deity') { if (d.rank < 3) miss.push('божественный ранг 3'); }
  else if (e === 'legend') { if (c.lvl < 11) miss.push('уровень 11'); }
  return miss;
};
// ---- extra context for the master: ambition, alignment reactions, holdings, divine track
G.W._slice0 = G.W.slice;
G.W.slice = function (st) {
  var s = G.W._slice0(st).replace('СЮЖЕТНЫЙ ХРЕБЕТ: ', 'ФОНОВАЯ ЛИНИЯ МОРА (необязательна: мир тикает сам, но игрока к ней НЕ ведёшь): ');
  var out = [s], c = st.pc, p = st.power || G.PW.make(), d = st.div || G.DV.make();
  out.push('ЦЕЛЬ ИГРОКА: ' + (st.ambition ? '«' + st.ambition + '» — веди сцены, слухи и варианты действий к ней.' : 'не заявлена — предлагай разные пути (власть, деньги, вера, месть, мор), не только сюжет мора.'));
  out.push('МИРОВОЗЗРЕНИЕ ГЕРОЯ: ' + G.AL.name(c.al) + ' (закон/хаос ' + G.sgn(c.al.lc) + ', добро/зло ' + G.sgn(c.al.ge) + '; выбрано: ' + G.AL.LIST[c.al.start] + '). Отношение фракций: ' + Object.keys(G.W.factions).map(function (f) { return G.W.factions[f].name + ' — ' + G.AL.reaction(st, f); }).join('; ') + '.' + (c.oath ? ' Клятва «' + c.oath.name + '»: ' + (G.AL.oathKept(c) ? 'держится' : 'нарушена') + '.' : '') + (c.cls === 'cleric' && !G.AL.faithOk(c) ? ' Вера жреца пошатнулась: божество молчит (нет Божественного канала).' : ''));
  var pw = [];
  if (p.titles.length) pw.push('титулы: ' + p.titles.map(function (t) { return t.name || t; }).join(', ') + ' (ранг ' + p.rank + ' — ' + G.PW.RANK[p.rank] + ')');
  if (p.territory.length) pw.push('земли: ' + p.territory.join(', '));
  if (p.org) pw.push(G.PW.ORG[p.org.kind] + ' «' + p.org.name + '»');
  pw.push('сторонники ' + p.followers + ', казна ' + p.treasury + ', влияние ' + p.influence + '/100');
  out.push('ВЛАСТЬ И ВЛАДЕНИЯ: ' + pw.join('; ') + '. Следующий ранг титула требует: ' + (p.rank < 5 ? (G.PW.need(st, p.rank + 1).join(', ') || 'всё есть') : '—') + '.');
  if (c.lvl >= 17 || d.rank || d.worshippers) out.push('БОЖЕСТВЕННЫЙ ПУТЬ: ' + G.DV.RANKS[d.rank] + (d.name ? ' «' + d.name + '»' : '') + ', верующих ' + d.worshippers + (d.domains.length ? ', домены: ' + d.domains.join(', ') : '') + ', эпических даров ' + (c.epic || []).length + '. До следующего ранга: ' + (d.rank < 4 ? (G.DV.need(st, d.rank + 1).join(', ') || 'всё есть — можно [ASCEND]') : '—') + '.');
  return out.join('\n');
};

// a4z_trade: v0.5.6 NPC trade. Merchants by region with typed stock, limited quantities, restocking, gold limits, price modifiers, haggling, fences.
G.TR = {};
G.TR.RESTOCK = 30; G.TR.HAGGLE_COOL = 15;
G.TR.M = {
  dorota: { name: 'Маркитантка Дорота', region: 'gate', type: 'general', faction: 'widows', gold: 250, words: ['маркитант', 'дорот'] },
  zbykh: { name: 'Кожевник Збых', region: 'lower', type: 'leather', gold: 300, words: ['кожевник', 'кожевен', 'збых', 'кожев'] },
  fabian: { name: 'Аптекарь Фабиан', region: 'lower', type: 'alchemist', faction: 'doctors', gold: 400, words: ['аптекар', 'алхимик', 'фабиан', 'зельевар'] },
  klepa: { name: 'Скупщик Клёпа', region: 'lower', type: 'fence', fence: true, gold: 350, words: ['скупщик', 'клеп', 'барыг', 'старьевщ', 'краден'] },
  marta: { name: 'Марта Беззубая (трактир)', region: 'lower', type: 'tavern', gold: 150, words: ['марта', 'трактир', 'гусь', 'корчм'] },
  gunter: { name: 'Оружейник Гюнтер', region: 'upper', type: 'smith', gold: 900, words: ['оружейн', 'кузнец', 'гюнтер', 'бронник', 'оружи'] },
  evstafy: { name: 'Брат-келарь Евстафий', region: 'upper', type: 'temple', faction: 'church', gold: 500, words: ['келар', 'евстаф', 'церковн', 'соборн', 'храм'] },
  zlata: { name: 'Охотница Злата', region: 'olkhovka', type: 'hunter', gold: 200, words: ['охотни', 'злат', 'лучник'] },
  miroslava: { name: 'Сестра Мирослава (травница)', region: 'monastery', type: 'alchemist', faction: 'church', gold: 250, words: ['мирослав', 'травниц', 'сестр'] },
  ugor: { name: 'Контрабандист Угорь', region: 'sewers', type: 'fence', fence: true, gold: 400, words: ['контрабанд', 'угор', 'угря', 'краден'] },
  varfolomey: { name: 'Купец Варфоломей', region: 'capital', type: 'luxury', gold: 3000, words: ['купец', 'варфолом', 'торговец'] },
  okhrim: { name: 'Маркитант Охрим', region: 'frontier', type: 'smith', gold: 600, words: ['маркитант', 'охрим'] }
};
G.TR.TYPE_RU = { general: 'лавка всякой всячины', leather: 'кожевенная лавка', alchemist: 'аптека', fence: 'скупщик (берёт краденое)', tavern: 'трактир', smith: 'оружейная', temple: 'церковная лавка', hunter: 'охотничий прилавок', luxury: 'дорогая лавка' };
G.TR.KIND_WORDS = [[/кож/i, 'leather'], [/аптек|алхим|зель|трав|лекар/i, 'alchemist'], [/скупщ|барыг|краден|контрабанд/i, 'fence'], [/трактир|корчм|таверн/i, 'tavern'], [/оруж|кузн|бронн/i, 'smith'], [/храм|церк|собор|келар/i, 'temple'], [/охот|лучн|стрел/i, 'hunter'], [/купец|ювелир|дорог/i, 'luxury']];
G.TR.STOCK = {
  general: [['rations', 5, 10], ['torch', 3, 6], ['rope', 1, 3], ['lantern', 1, 2], ['healing_potion', 1, 2], ['explorer_pack', 0, 1], ['crowbar', 1, 1], ['shovel', 0, 1], ['dagger', 1, 2], ['arrows', 1, 3], ['bolts', 1, 3], ['herbs', 2, 4]],
  leather: [['leather', 1, 2], ['studded', 0, 1], ['dark_cloak', 1, 2], ['rope', 1, 2], ['shield', 0, 1], ['plus1_leather', 0, 1]],
  alchemist: [['healing_potion', 2, 4], ['greater_healing', 0, 1], ['antitoxin', 1, 2], ['ash_balm', 0, 2], ['herbs', 3, 6], ['healers_kit', 1, 3], ['alch_fire', 1, 2], ['herb_mask', 0, 1], ['amulet_plague', 0, 1]],
  fence: [['thieves_tools', 1, 2], ['disguise_kit', 0, 1], ['burglar_pack', 0, 1], ['dagger', 1, 3], ['crowbar', 1, 2], ['dark_cloak', 1, 1], ['silver_dagger', 0, 1], ['cloak_shadow', 0, 1], ['ring_mind', 0, 1]],
  tavern: [['rations', 6, 12], ['torch', 2, 4], ['incense', 0, 2]],
  smith: [['dagger', 1, 3], ['shortsword', 1, 2], ['longsword', 1, 2], ['rapier', 0, 1], ['mace', 1, 2], ['handaxe', 1, 2], ['battleaxe', 0, 1], ['warhammer', 0, 1], ['spear', 1, 2], ['greataxe', 0, 1], ['light_crossbow', 0, 1], ['bolts', 1, 3], ['chain_shirt', 0, 1], ['scale_mail', 0, 1], ['breastplate', 0, 1], ['chain_mail', 0, 1], ['splint', 0, 1], ['shield', 1, 2], ['plus1_sword', 0, 1], ['plus1_shield', 0, 1], ['plus1_chain_shirt', 0, 1]],
  temple: [['holy_water', 2, 4], ['holy_symbol', 1, 2], ['prayer_book', 1, 1], ['incense', 3, 6], ['healing_potion', 1, 2], ['herb_mask', 1, 1], ['plus1_mace', 0, 1], ['amulet_heal', 0, 1]],
  hunter: [['shortbow', 1, 1], ['longbow', 0, 1], ['arrows', 3, 6], ['spear', 1, 2], ['handaxe', 1, 2], ['rations', 3, 6], ['rope', 1, 2], ['leather', 0, 1], ['herbs', 2, 4], ['plus1_bow', 0, 1]],
  luxury: [['rapier', 1, 1], ['breastplate', 1, 1], ['cloak_prot', 0, 1], ['ring_prot', 0, 1], ['ring_fire', 0, 1], ['amulet_health', 0, 1], ['plus2_sword', 0, 1], ['greater_healing', 1, 2], ['silver_dagger', 1, 1], ['spellbook', 0, 1], ['arcane_focus', 1, 1]]
};
// region scarcity: multiplier by item kind ('*' = everything); the plague makes ash balm dear everywhere
G.TR.SCARCE = { gate: { potion: 1.2, weapon: 1.1 }, lower: { armor: 1.1, potion: 1.15 }, upper: { weapon: 0.95, '*': 1.05 }, olkhovka: { ammo: 0.8, weapon: 1.1, armor: 1.3 }, monastery: { potion: 0.9 }, sewers: { '*': 1.2 }, capital: { '*': 0.9 }, frontier: { weapon: 0.9, armor: 0.9, potion: 1.4 } };
G.TR.ITEM_SCARCE = { ash_balm: 1.5 };
G.TR.here = function (st) { var out = Object.keys(G.TR.M).filter(function (k) { return G.TR.M[k].region === st.region; }); Object.keys(st.shops || {}).forEach(function (k) { if (/^adhoc_/.test(k) && st.shops[k].region === st.region && out.indexOf(k) < 0) out.push(k); }); return out; };
G.TR.def = function (st, id) { return G.TR.M[id] || (st.shops && st.shops[id] && st.shops[id].def) || null; };
G.TR.wantsShop = function (t) { var s = G.AG.lc(t); if (G.AG.risky(s)) return false; return G.AG.shopAsk(s) || /(^|\s)(торговать|поторговать|торговля|за прилавок|к прилавку)(?![а-яё])/.test(s); };
G.TR.pick = function (st, text, deep) { var s = G.AG.lc(text), list = G.TR.here(st);
  if (!deep && list.length > 1) { var direct = G.TR.pick(st, text, 1); if (direct && direct !== 'choose') return direct; var h = (st.history || []).slice(-4).reverse(); for (var hi = 0; hi < h.length; hi++) { var hit = G.TR.pick(st, String(h[hi].content || '').slice(0, 1500), 1); if (hit && hit !== 'choose') return hit; } return 'choose'; } var byWord = list.filter(function (k) { var d = G.TR.def(st, k); return (d.words || []).some(function (w) { return s.indexOf(w) >= 0; }); }); if (byWord.length) return byWord[0];
  var kind = null; G.TR.KIND_WORDS.forEach(function (x) { if (!kind && x[0].test(s)) kind = x[1]; }); if (kind) { var bk = list.filter(function (k) { return G.TR.def(st, k).type === kind; })[0]; if (bk) return bk; } return list.length === 1 ? list[0] : (list.length ? 'choose' : null); };
G.TR.openFor = function (st, text) { var id = G.TR.pick(st, text); if (!id) return null; st.shopOpen = id; return id; };
// [SHOP npc=.. kind=..] from the master: match a merchant here, or open an ad-hoc pedlar for this region
G.TR.resolve = function (st, o) {
  var txt = (o.npc || '') + ' ' + (o.kind || ''), id = G.TR.pick(st, txt); if (id && id !== 'choose') return id; if (id === 'choose' && !o.npc) return 'choose';
  var kind = 'general'; G.TR.KIND_WORDS.forEach(function (x) { if (x[0].test(txt)) kind = x[1]; }); var nm = (o.npc && !G.N.isId(o.npc) && /[а-яё]/i.test(o.npc)) ? o.npc.slice(0, 40) : 'Бродячий торговец';
  var aid = 'adhoc_' + st.region + '_' + kind; st.shops = st.shops || {}; if (!st.shops[aid]) st.shops[aid] = { region: st.region, def: { name: nm, region: st.region, type: kind, gold: 200, words: [G.AG.lc(nm).slice(0, 6)], fence: kind === 'fence' } };
  return aid;
};
G.TR.roll = function (a, b) { return a + Math.floor(G.rng() * (b - a + 1)); };
G.TR.okForLevel = function (st, id) { var d = G.R.ITEMS[id], c = st.pc; if (!d) return false; if ((d.bonus || 0) > G.IS.maxBonus(c.lvl)) return false; var rn = G.R.RARITY[d.rarity || 'common'].n; if (rn >= 2 && c.lvl < 5) return false; if (rn >= 3 && c.lvl < 9) return false; if (rn >= 5) return false; return true; };
G.TR.shop = function (st, id) {
  var d = G.TR.def(st, id); if (!d) return null; st.shops = st.shops || {}; var s = st.shops[id] || (st.shops[id] = {});
  if (!s.stock || st.turn - (s.at || 0) >= G.TR.RESTOCK) {
    s.stock = []; (G.TR.STOCK[d.type] || G.TR.STOCK.general).forEach(function (x) { if (!G.TR.okForLevel(st, x[0])) return; var q = G.TR.roll(x[1], x[2]); if (x[1] === 0 && q > 0 && G.R.RARITY[G.R.ITEMS[x[0]].rarity || 'common'].n >= 1 && G.rng() < 0.5) q = 0; if (q > 0) s.stock.push({ id: x[0], qty: q }); });
    s.gold = d.gold; s.at = st.turn; s.deal = 1; s.haggled = false;
  }
  if (s.deal === undefined) s.deal = 1; if (!s.ses) s.ses = { bought: [], sold: [], gold0: st.pc.gold };
  return s;
};
G.TR.mods = function (st, id) { var d = G.TR.def(st, id), rep = d && d.faction ? ((st.rep || {})[d.faction] || 0) : 0, cha = G.E.abilMod(st.pc, 'cha'); return { rep: rep, cha: cha, repF: 1 - 0.05 * rep, chaF: G.clamp(1 - 0.03 * cha, 0.85, 1.15) }; };
G.TR.scarce = function (st, id, it) { var dd = G.R.ITEMS[it.id] || {}, sc = G.TR.SCARCE[st.region] || {}, k = dd.bonus || it.bonus || dd.slot ? 'magic' : dd.kind; return (sc[k] || sc[dd.kind] || sc['*'] || 1) * (G.TR.ITEM_SCARCE[it.id] || 1); };
G.TR.buyPrice = function (st, id, it) { var v = G.IS.value(it); if (!v) return 0; var s = G.TR.shop(st, id), m = G.TR.mods(st, id); return Math.max(1, Math.round(v * G.TR.scarce(st, id, it) * m.repF * m.chaF * (s.deal || 1))); };
G.TR.sellPrice = function (st, id, it) {
  var d = G.TR.def(st, id), v = G.IS.value(it); if (!v || !G.R.ITEMS[it.id]) return 0;
  if (it.stolen) return d.fence ? Math.max(1, Math.floor(v * 0.3)) : 0;
  var m = G.TR.mods(st, id), f = G.clamp(0.5 * (1 + 0.03 * m.cha + 0.03 * m.rep), 0.35, 0.6); return Math.max(v >= 2 ? 1 : 0, Math.floor(v * f));
};
G.TR.canSell = function (st, id, it) { var d = G.TR.def(st, id); if (it.quest) return 'квестовый предмет: его ждёт заказчик'; if (!G.R.ITEMS[it.id]) return 'сюжетную вещь здесь не купят'; if (it.stolen && !d.fence) return 'краденое здесь не возьмут — ищи скупщика'; if (!G.TR.sellPrice(st, id, it)) return 'это ничего не стоит'; return ''; };
G.TR.buy = function (st, id, idx, qty) {
  var s = G.TR.shop(st, id), row = s.stock[idx], c = st.pc; qty = Math.max(1, qty | 0); if (!row) return { ok: false, why: 'нет такого товара' };
  if (row.qty < qty) return { ok: false, why: 'столько нет — осталось ' + row.qty };
  var it = { id: row.id, bonus: row.bonus }, p = G.TR.buyPrice(st, id, it) * qty; if (c.gold < p) return { ok: false, why: 'не хватает золота (' + p + ')' };
  c.gold -= p; s.gold += p; row.qty -= qty; if (!row.qty) s.stock.splice(idx, 1);
  var ni = G.E.addItem(c, row.id, qty, true); if (ni && row.bonus) ni.bonus = row.bonus; var nm = G.R.ITEMS[row.id].name; s.ses.bought.push(nm + (qty > 1 ? ' ×' + qty : '') + ' (' + p + ' зол.)');
  return { ok: true, price: p, name: nm };
};
G.TR.sell = function (st, id, invIdx, qty) {
  var s = G.TR.shop(st, id), c = st.pc, it = c.inv[invIdx]; qty = Math.max(1, qty | 0); if (!it) return { ok: false, why: 'нет такой вещи' };
  var why = G.TR.canSell(st, id, it); if (why) return { ok: false, why: why }; if ((it.qty || 1) < qty) return { ok: false, why: 'у тебя столько нет' };
  var p = G.TR.sellPrice(st, id, it) * qty; if (s.gold < p) return { ok: false, why: 'у торговца не хватает денег (есть ' + s.gold + ')' };
  var nm = G.N.itemName(it); c.gold += p; s.gold -= p;
  if (it.eq) G.IS.unequip(c, it);
  if ((it.qty || 1) > qty) it.qty -= qty; else c.inv.splice(invIdx, 1);
  if (G.R.ITEMS[it.id] && !it.stolen && !it.bonus) { var ex = s.stock.filter(function (r) { return r.id === it.id && !r.bonus; })[0]; if (ex) ex.qty += qty; else s.stock.push({ id: it.id, qty: qty }); }
  G.E.autoEquip(c, true); s.ses.sold.push(nm + (qty > 1 ? ' ×' + qty : '') + ' (' + p + ' зол.)');
  return { ok: true, price: p, name: nm };
};
// haggle: a controlled roll (the UI shows a card first); success = discount until restock, failure = higher price and a cooldown
G.TR.haggleDC = function (st, id, skill) { var d = G.TR.def(st, id); return 12 + (d.type === 'luxury' ? 2 : 0) + (skill === 'intimidation' && (d.type === 'temple' || d.faction === 'church') ? 3 : 0); };
G.TR.canHaggle = function (st, id) { var s = G.TR.shop(st, id); return !(s.cool && st.turn < s.cool) && !s.haggled; };
G.TR.haggle = function (st, id, skill) {
  var s = G.TR.shop(st, id); if (!G.TR.canHaggle(st, id)) return { ok: false, why: 'торговец больше не хочет торговаться — зайди позже' };
  if (['persuasion', 'deception', 'intimidation'].indexOf(skill) < 0) skill = 'persuasion';
  var r = G.E.check(st.pc, { skill: skill, dc: G.TR.haggleDC(st, id, skill) });
  if (r.success) { s.deal = r.nat20 ? 0.8 : 0.85; s.haggled = true; } else { s.deal = 1.1; s.cool = st.turn + G.TR.HAGGLE_COOL; s.haggled = true; if (skill === 'intimidation') { var d = G.TR.def(st, id); if (d.faction) { st.rep = st.rep || {}; st.rep[d.faction] = G.clamp((st.rep[d.faction] || 0) - 1, -3, 3); } } }
  s.ses.haggle = (r.success ? 'удачно (скидка ' + Math.round((1 - s.deal) * 100) + '%)' : 'неудачно (наценка 10%)');
  return { ok: true, roll: r, deal: s.deal };
};
// leaving the shop: the engine logs the result and tells the master in one short line
G.TR.close = function (st, id) {
  var d = G.TR.def(st, id), s = st.shops && st.shops[id]; st.shopOpen = null; if (!s || !s.ses) return '';
  var ses = s.ses; s.ses = null; if (s.at !== undefined && st.turn - s.at >= G.TR.RESTOCK) s.haggled = false;
  if (!ses.bought.length && !ses.sold.length && !ses.haggle) return '';
  var line = 'Торговля у ' + d.name + ': ' + (ses.bought.length ? 'куплено — ' + ses.bought.join(', ') : 'ничего не куплено') + '; ' + (ses.sold.length ? 'продано — ' + ses.sold.join(', ') : 'ничего не продано') + (ses.haggle ? '; торг ' + ses.haggle : '') + '. Золото героя: ' + st.pc.gold + '.';
  st.log.push({ t: 'sys', s: line }); st.journal.push({ t: 'note', s: line });
  st.history.push({ role: 'user', content: '[ДВИЖОК] ' + line + ' Это уже учтено движком: не повторяй покупки тегами [GOLD]/[ITEM], просто продолжи сцену.' });
  G.DM.autosave(st); return line;
};

// a4zz_places: v0.5.7 the wider Velmarka: new towns, villages, hamlets, a hermitage and ruins; each place has a type, mood, danger,
// faction hooks, local merchants (plugged into G.TR), quest and rumour hooks and adult NPC seeds. Map nodes + roads live in G.MAP (a4zzz_map).
G.W.factions.guild = { name: 'Соляная гильдия', desc: 'Купцы и копи Сольвыча и Беловодья. Платят солью, держат реку цепью и покупают судей. Мор для них — повод поднять цены.' };
G.W.factions.river = { name: 'Речное братство', desc: 'Паромщики, лодочники и контрабандисты Вельмы. Знают каждый брод; возят людей мимо карантина за серебро и не задают вопросов.' };
G.W.factions.silent = { name: 'Молчальники', desc: 'Горная обитель братьев, давших обет молчания. Лечат знаками и травами; Церковь терпит их, но не любит.' };
G.W.PLACES = {
  brodishche: { name: 'Бродище', type: 'village', kind: 'village', danger: 1, words: [/бродищ/], mood: 'мокрое, шумное, торгашеское', desc: 'Село у брода через Вельму на западном тракте: паром на ржавой цепи, мытная изба, корчма «Мокрый грош». Беженцы с востока ночуют под навесами, селяне берут за переправу втридорога.', sights: ['паром на ржавой цепи', 'мытная изба', 'корчма «Мокрый грош»', 'затонувшая барка у берега'], encounters: ['bandit', 'wolf', 'thug'], factions: ['river'], quests: ['Кто-то по ночам подпиливает паромную цепь.', 'Мытарь Мирон берёт с беженцев «чумную подать», которой нет в указах.'], rumours: ['На том берегу видели всадников без огней — гонцы канцлера?', 'В затонувшей барке осталась соль гильдии — и хозяин барки.'] },
  belovodye: { name: 'Беловодье', type: 'city', kind: 'slums', danger: 2, words: [/беловод/], mood: 'богатое, жадное, пахнет рыбой и солью', desc: 'Речной город на слиянии Вельмы и Белой: пристани, склады Соляной гильдии, игорные лодки. Мор сюда не дошёл — гильдия перегородила реку цепью и пропускает только свои барки.', sights: ['гильдейская цепь поперёк реки', 'Пристань Висельников', 'плавучий игорный дом «Золотой карп»', 'соляные склады', 'храм Скованного Солнца на сваях'], encounters: ['thug', 'bandit', 'guard', 'veteran', 'cultist'], factions: ['guild', 'river', 'church'], quests: ['Гильдия ищет того, кто тихо сожжёт чужую барку.', 'У Пристани Висельников со дна достают ящики с чужой печатью.'], rumours: ['Гильдмейстерша Любава скупает зерно на три года вперёд — она знает, что мор дойдёт и сюда.', 'Речное братство возит людей из карантина по ночам, по три серебра за голову.'] },
  zavodye: { name: 'Заводье', type: 'village', kind: 'village', danger: 1, words: [/заводь/, /заводье/], mood: 'тихое, суеверное, туманное', desc: 'Рыбацкое село на тихой заводи у края Мари: сети на кольях, коптильни, лодки-долблёнки. Здесь молятся не Солнцу, а Водяному, и при чужих об этом молчат.', sights: ['коптильни на берегу', 'идол Водяного под мостками', 'остров с одиноким дубом', 'лодки-долблёнки'], encounters: ['wolf', 'zombie', 'rat_swarm'], factions: ['river'], quests: ['Сети приносят утопленников с серой сыпью.', 'Водяному обещана жертва — сельчане присматриваются к чужакам.'], rumours: ['Дед Тимош знает тропу через Марь, которой нет на картах.', 'На острове с дубом по ночам кто-то поёт колыбельные Тихой Матери.'] },
  solvych: { name: 'Сольвыч', type: 'town', kind: 'slums', danger: 2, words: [/сольвыч/, /соляны[ехм]* коп/], mood: 'белая пыль, тяжёлый труд, глухая злость', desc: 'Шахтёрский город у соляных копей на северо-западе: белая пыль на всём, штольни уходят под горы, гильдия платит солью вместо монет. В нижних горизонтах шахтёры слышат пение.', sights: ['надшахтный копёр с колесом', 'солеварни', 'барак гильдии', 'вход в девятый горизонт, заколоченный крест-накрест'], encounters: ['thug', 'ghoul', 'skeleton', 'ogre'], factions: ['guild'], quests: ['В девятом горизонте пропала целая смена.', 'Шахтёры готовят бунт против гильдии и ищут вожака.'], rumours: ['Под копями — старые курганные ходы, такие же, как под собором Вельграда.', 'Смотрительница Ядвига продаёт пропуска в шахту тем, кто ищет «старую соль».'] },
  skit: { name: 'Скит Молчальников', type: 'monastery', kind: 'monastery', danger: 2, words: [/скит/, /молчальник/], mood: 'холодное, тихое, строгое', desc: 'Горная обитель братьев, давших обет молчания: кельи вырублены в скале, вдоль тропы — каменные столбы с вырезанными молитвами. Братья лечат знаками и травами и не пускают тех, кто несёт мор.', sights: ['столбы с молитвами на тропе', 'кельи в скале', 'библиотека летописей', 'ледяной источник'], encounters: ['wolf', 'dire_wolf', 'specter'], factions: ['silent', 'church'], quests: ['Один из братьев нарушил обет — и теперь говорит чужим голосом.', 'В библиотеке скита — летопись о прежнем море двести лет назад.'], rumours: ['Молчальники умеют отличить больного мором за три дня до сыпи.', 'Отец Пимен пишет на табличке, но иногда — слова, которых не знает.'] },
  krivoborye: { name: 'Кривоборье', type: 'hamlet', kind: 'village', danger: 3, words: [/кривобор/, /криво[мй]* бор/], mood: 'дикое, настороженное, звериное', desc: 'Хутор лесорубов в Кривом бору к северо-востоку от курганов: частокол, медвежьи черепа на кольях, лес, где деревья растут винтом. Ночью за ограду здесь не выходят.', sights: ['частокол с черепами', 'лесопилка на ручье', 'деревья, закрученные винтом', 'тропа к чёрной башне'], encounters: ['wolf', 'dire_wolf', 'ogre', 'troll'], factions: [], quests: ['Что-то утаскивает собак прямо с цепи.', 'Нужен проводник к Башне Огнеслава — платят мехами.'], rumours: ['Деревья в бору закрутило в ту ночь, когда в башне загорелся синий огонь.', 'Знахарка Добрава варит мазь, от которой волки обходят человека стороной.'] },
  kurya: { name: 'Курья Слобода', type: 'hamlet', kind: 'village', danger: 2, words: [/курь/, /углежог/, /слобод/], mood: 'дымное, чёрное, усталое', desc: 'Слобода углежогов: дымные ямы, чёрные от сажи люди, вечный кашель. Угольщики возят уголь в Медянку и знают в лесу каждую тропу — и каждую яму, где лежат тела.', sights: ['дымящиеся угольные ямы', 'сажные избы', 'телеги с углём', 'старый могильный крест у дороги'], encounters: ['bandit', 'wolf', 'ghoul'], factions: [], quests: ['В угольной яме нашли тело в церковной рясе.', 'Возница Варвара пропала с обозом между слободой и Медянкой.'], rumours: ['Углежоги жгут в ямах не только дерево — Церковь платит им за тишину.', 'Через Кривой бор есть короткая тропа к Медянке, но по ней не ходят после заката.'] },
  medyanka: { name: 'Медянка', type: 'town', kind: 'slums', danger: 2, words: [/медянк/], mood: 'шумное, пьяное, торговое', desc: 'Торговый городок на восточном тракте у медных рудников: зелёные от окиси крыши, ярмарка по субботам, наёмники из Пограничья пропивают тут добычу. Последний город перед ничьей землёй.', sights: ['зелёные медные крыши', 'ярмарочная площадь', 'постоялый двор «Медный котёл»', 'рудничные отвалы'], encounters: ['bandit', 'thug', 'veteran', 'captain'], factions: ['widows'], quests: ['Наёмники Чёрного Богдана вербуют людей прямо на ярмарке.', 'Медник Остап ищет того, кто вернёт украденную плавку.'], rumours: ['Псы Вдовы держат в Медянке тайный склад — на случай, если маркграф так и не заплатит.', 'В отвалах находят курганные бусы — кто-то копает старые могилы.'] },
  zlotograd: { name: 'Руины Злотограда', type: 'ruins', kind: 'barrow', danger: 4, words: [/злотоград/, /стар[аоу][йюя]* столиц/], mood: 'мёртвое, гулкое, жадное', desc: 'Старая столица, сожжённая в Войну Двух Знамён: обугленные терема, провалившийся собор, улицы, заросшие крапивой. Мародёры копают в подвалах княжеское золото; в развалинах по ночам что-то ходит.', sights: ['провалившийся собор', 'обугленные терема', 'лагерь мародёров в бане', 'княжеский подвал под завалом'], encounters: ['skeleton', 'ghoul', 'bandit', 'wight', 'ghast', 'wraith'], factions: ['barrow'], quests: ['Атаманша мародёров ищет того, кто спустится в княжеский подвал.', 'В провалившемся соборе звонит колокол, которого там нет.'], rumours: ['Казна Злотограда так и не была найдена.', 'Курганный князь Ворон когда-то правил и этими землями.'] },
  ogneslav: { name: 'Башня Огнеслава', type: 'ruins', kind: 'crypt', danger: 5, words: [/огнеслав/, /чёрн[аоу][йюя]* башн/, /черн[аоу][йюя]* башн/], mood: 'жуткое, жаркое, колдовское', desc: 'Чёрная башня мага Огнеслава на скале посреди бурелома: верхние ярусы оплавлены, по ночам в бойницах горит синий огонь. Говорят, маг пытался сжечь мор раньше, чем тот родился.', sights: ['оплавленные верхние ярусы', 'синий огонь в бойницах', 'лаборатория с треснувшими ретортами', 'лестница, уходящая вниз дальше, чем вверх'], encounters: ['shadow', 'specter', 'ghast', 'wraith'], factions: [], quests: ['Ученик Велимир просит помочь закончить ритуал учителя.', 'В башне хранится рецепт «огня против мора» — Церковь хочет его сжечь.'], rumours: ['Огнеслав умер триста лет назад, но в башне до сих пор кто-то ведёт записи.', 'Синий огонь башни горел и в ночь, когда вскрыли курган на Вороновом поле.'] }
};
// adult NPC seeds (ages explicit; everyone here is an adult)
G.W.NPCSEED = {
  olesya: ['brodishche', 34, 'Паромщица Олеся', 'держит паром у брода и лавку при нём', 'Острая на язык, смеётся громко, торгуется весело, но слово держит.', 'выкупить паром у мытаря и не платить ему долю', 'Возит людей Речного братства мимо карантинных застав.'],
  miron: ['brodishche', 45, 'Мытарь Мирон', 'сборщик мыта у брода', 'Слащаво вежлив, вечно считает вслух, ссылается на «указ, который вот-вот привезут».', 'набить сундук, пока мор не сделал деньги бесполезными', 'Подпиливает паромную цепь сам, чтобы брать мыто и за брод.'],
  lyubava: ['belovodye', 41, 'Гильдмейстерша Любава Ростова', 'глава Соляной гильдии в Беловодье', 'Говорит мягко и коротко, всегда с цифрами; улыбается, когда отказывает.', 'чтобы Беловодье пережило мор богаче, чем было', 'Скупает зерно на годы вперёд и тайно платит инквизиции за «очищение» конкурентов.'],
  som: ['belovodye', 50, 'Сом', 'старший Речного братства, скупщик', 'Медлительный, сиплый, говорит загадками про реку; никогда не называет цен первым.', 'разорвать гильдейскую цепь на реке', 'Держит на дне у Пристани Висельников склад с чужим товаром — и чужими телами.'],
  ganna: ['zavodye', 39, 'Старостиха Ганна', 'рыбачка и староста Заводья', 'Прямая, обветренная, смотрит в глаза; не любит городских.', 'уберечь село и от мора, и от Церкви', 'Сама приносит дары Водяному и знает, кого в селе собираются отдать ему.'],
  timosh: ['zavodye', 68, 'Дед Тимош', 'старый перевозчик и хранитель идола Водяного', 'Шамкает, говорит притчами, называет всех «внучок»/«внучка».', 'чтобы старых богов не забыли', 'Помнит прежний мор и знает, что его тогда остановило.'],
  bogumil: ['solvych', 47, 'Кузнец Богумил', 'кузнец и оружейник Сольвыча', 'Немногословен, рубит фразы, как железо; уважает тех, кто работает руками.', 'чтобы гильдия перестала платить солью', 'Куёт оружие для будущего шахтёрского бунта.'],
  yadviga: ['solvych', 36, 'Смотрительница Ядвига', 'смотрительница копей от гильдии', 'Холодная, точная, ходит с фонарём даже днём.', 'узнать, что поёт в девятом горизонте', 'Сама заколотила девятый горизонт — вместе со сменой внутри.'],
  pimen: ['skit', 63, 'Отец Пимен', 'отец-эконом Скита Молчальников, пишет на восковой табличке', 'Отвечает жестами и короткими записями; взгляд тяжёлый, но добрый.', 'сохранить летописи скита', 'Иногда его рука пишет чужим почерком — почерком мага Огнеслава.'],
  efrem: ['skit', 30, 'Брат Ефрем', 'послушник, нарушивший обет', 'Говорит без остановки, будто наверстывает годы молчания; голос иногда чужой.', 'чтобы голос в голове замолчал', 'Слышит в себе кого-то из летописи о прежнем море.'],
  sila: ['krivoborye', 44, 'Охотник Сила', 'охотник и неформальный старшина Кривоборья', 'Говорит тихо, будто боится спугнуть зверя; шутит редко и мрачно.', 'найти то, что уносит собак', 'Видел в бору существо в рясе инквизитора — и никому не сказал.'],
  dobrava: ['krivoborye', 52, 'Знахарка Добрава', 'вдова-знахарка Кривоборья', 'Ворчливая, хозяйственная, лечит и ругает одновременно.', 'дожить до весны и не отдать хутор лесу', 'Её муж ушёл к Башне Огнеслава и вернулся «не тем».'],
  mitrofan: ['kurya', 55, 'Старшина Митрофан', 'старшина углежогов', 'Кашляет через слово, говорит хрипло и честно.', 'чтобы слободу не сожгли вместе с ямами', 'Церковь платит ему за то, чтобы в ямах сгорали тела без вопросов.'],
  varvara: ['kurya', 33, 'Варвара Сажа', 'возница угольных обозов', 'Резкая, смешливая, ругается как наёмник.', 'вернуть свой пропавший обоз', 'Видела, кто перехватил обоз, — и боится назвать имя.'],
  ostap: ['medyanka', 49, 'Медник Остап', 'медник и оружейник Медянки', 'Громкий, хвастливый, щедрый, пока трезв.', 'вернуть украденную плавку', 'Продаёт медь обеим сторонам Пограничья.'],
  rada: ['medyanka', 37, 'Рада', 'хозяйка постоялого двора «Медный котёл»', 'Улыбчивая, всё замечает, расплачивается слухами.', 'накопить на дом в столице', 'Передаёт вести Псам Вдовы — и, за отдельную плату, их врагам.'],
  krysa: ['zlotograd', 40, 'Старьёвщица Крыса', 'скупщица и мародёрка в руинах', 'Шепелявит, хихикает, торгуется до последней медяшки.', 'найти казну Злотограда раньше всех', 'Знает вход в княжеский подвал, но сама туда не пойдёт.'],
  efrosinya: ['zlotograd', 35, 'Атаманша Ефросинья', 'главарь мародёров Злотограда', 'Командный голос, жёсткий юмор, держит своих в кулаке.', 'добыть казну и уйти на юг', 'Половина её людей уже не вернулась из подвала.'],
  velimir: ['ogneslav', 27, 'Ученик Велимир', 'последний ученик мага Огнеслава', 'Взволнованный, книжный, говорит быстро и путается в словах.', 'закончить ритуал учителя', 'Сам не понимает, что ритуал вызовет учителя обратно.'],
  ogneslav_ghost: ['ogneslav', 312, 'Огнеслав', 'дух мага, запертый в башне', 'Говорит огнём и пеплом, высокомерно и устало; «ты, пылинка».', 'сжечь мор в его истоке', 'Его огонь когда-то и выпустил мор из кургана.']
};
Object.keys(G.W.NPCSEED).forEach(function (k) { var s = G.W.NPCSEED[k]; G.W.npcs[k] = { name: s[2], role: s[3], voice: s[4], wants: s[5], secret: s[6], age: s[1], adult: s[1] >= 18, seed: true }; G.W.ages[k] = s[1]; });
// register places as regions (art kind, sights, encounters, NPCs); links are filled from the roads in a4zzz_map
Object.keys(G.W.PLACES).forEach(function (id) { var p = G.W.PLACES[id]; G.W.regions[id] = { name: p.name, kind: p.kind, desc: p.desc, sights: p.sights, encounters: p.encounters, links: [], npcs: Object.keys(G.W.NPCSEED).filter(function (k) { return G.W.NPCSEED[k][0] === id; }) }; });
// local merchants (stock fitted to the place)
(function () {
  var add = { olesya_shop: { name: 'Паромщица Олеся', region: 'brodishche', type: 'general', faction: 'river', gold: 180, words: ['паромщ', 'олес'] },
    lyubava_shop: { name: 'Гильдмейстерша Любава', region: 'belovodye', type: 'luxury', faction: 'guild', gold: 2000, words: ['любав', 'гильдмейст', 'гильди'] },
    zhdan: { name: 'Оружейник Ждан', region: 'belovodye', type: 'smith', gold: 800, words: ['ждан', 'оружейн', 'кузнец'] },
    nestor: { name: 'Аптекарь Нестор', region: 'belovodye', type: 'alchemist', gold: 400, words: ['нестор', 'аптекар'] },
    som_shop: { name: 'Сом (скупщик)', region: 'belovodye', type: 'fence', fence: true, faction: 'river', gold: 500, words: [' сом', 'скупщик', 'контрабанд', 'краден'] },
    karp: { name: 'Корчма «Золотой карп»', region: 'belovodye', type: 'tavern', gold: 250, words: ['карп', 'корчм', 'трактир'] },
    ganna_shop: { name: 'Старостиха Ганна (рыба и снасти)', region: 'zavodye', type: 'general', faction: 'river', gold: 150, words: ['ганн', 'рыбач', 'староста'] },
    bogumil_shop: { name: 'Кузнец Богумил', region: 'solvych', type: 'smith', gold: 700, words: ['богумил', 'кузнец', 'оружейн'] },
    guild_store: { name: 'Склад Соляной гильдии', region: 'solvych', type: 'general', faction: 'guild', gold: 500, words: ['склад', 'гильди'] },
    pimen_shop: { name: 'Отец Пимен (лавка скита)', region: 'skit', type: 'temple', faction: 'silent', gold: 400, words: ['пимен', 'эконом', 'скит', 'брат'] },
    sila_shop: { name: 'Охотник Сила', region: 'krivoborye', type: 'hunter', gold: 200, words: ['силе', 'силы', 'охотни'] },
    dobrava_shop: { name: 'Знахарка Добрава', region: 'krivoborye', type: 'alchemist', gold: 150, words: ['добрав', 'знахар', 'трав'] },
    mitrofan_shop: { name: 'Старшина Митрофан', region: 'kurya', type: 'general', gold: 120, words: ['митрофан', 'старшин', 'углежог'] },
    ostap_shop: { name: 'Медник Остап', region: 'medyanka', type: 'smith', gold: 650, words: ['остап', 'медник', 'оружейн', 'кузнец'] },
    rada_shop: { name: 'Рада («Медный котёл»)', region: 'medyanka', type: 'tavern', gold: 200, words: ['рада', 'котёл', 'котел', 'постоял', 'трактир'] },
    krysa_shop: { name: 'Старьёвщица Крыса', region: 'zlotograd', type: 'fence', fence: true, gold: 450, words: ['крыс', 'старьёвщ', 'старьевщ', 'скупщ', 'краден'] } };
  Object.keys(add).forEach(function (k) { G.TR.M[k] = add[k]; });
  G.TR.SCARCE.brodishche = { '*': 1.05 }; G.TR.SCARCE.belovodye = { '*': 0.95, magic: 1.1 }; G.TR.SCARCE.zavodye = { weapon: 1.2, armor: 1.3, gear: 0.8 }; G.TR.SCARCE.solvych = { weapon: 0.9, armor: 0.95, potion: 1.2 };
  G.TR.SCARCE.skit = { potion: 0.85 }; G.TR.SCARCE.krivoborye = { ammo: 0.8, potion: 1.3, armor: 1.3 }; G.TR.SCARCE.kurya = { '*': 1.1 }; G.TR.SCARCE.medyanka = { weapon: 0.9, armor: 0.9 }; G.TR.SCARCE.zlotograd = { '*': 1.25 };
})();

// a4zzz_map: v0.5.7 country map of Velmarka (nodes, roads, provinces, discovery) and overland travel (days, rations, encounters).
// Travel is never automatic: the player picks a destination (map tap or typed «иду в …») and confirms; the engine moves the hero and tells the master.
G.MAP = {};
G.MAP.TYPE_RU = { city: 'город', town: 'городок', village: 'село', hamlet: 'хутор', monastery: 'обитель', ruins: 'руины', wilds: 'дикие земли' };
// map nodes: x/y on a 1000x700 sheet; regions = engine regions inside the node (entry = where you arrive)
G.MAP.NODES = {
  velgrad: { name: 'Вельград', type: 'city', danger: 2, x: 480, y: 360, regions: ['gate', 'lower', 'upper', 'sewers', 'catacombs'], entry: 'gate', prov: 'marka', words: [/вельград/], mood: 'город на карантине: пепел, колокола, страх', factions: ['church', 'inquisition', 'widows', 'doctors', 'cult'] },
  olkhovka: { name: 'Ольховка', type: 'village', danger: 2, x: 585, y: 295, prov: 'marka', words: [/ольховк/], mood: 'сожжённое село, где начался мор', factions: ['church'] },
  barrows: { name: 'Вороново поле', type: 'wilds', danger: 3, x: 600, y: 195, prov: 'marka', words: [/воронов[оа]* пол/, /курган/], mood: 'ветер, вороньё и вскрытые могилы', factions: ['barrow'] },
  mire: { name: 'Марь', type: 'wilds', danger: 2, x: 470, y: 480, prov: 'mar', words: [/\bмар[ьи]\b/, /гнил[ыие]+ топ/, /топ[ия]\b/, /болот/], mood: 'туман, утопленники, знахарка на сваях', factions: [] },
  monastery: { name: 'Монастырь Святой Ирмы', type: 'monastery', danger: 3, x: 575, y: 545, prov: 'mar', words: [/ирм/, /монастыр/, /обител/], mood: 'мёртвая обитель над болотом', factions: ['church', 'cult'] },
  capital: { name: 'Аурель', type: 'city', danger: 1, x: 140, y: 360, prov: 'domain', words: [/аурел/, /столиц/], mood: 'белые стены, двор и интриги', factions: ['church'] },
  frontier: { name: 'Пустошь Двух Знамён', type: 'wilds', danger: 4, x: 895, y: 410, prov: 'pust', words: [/пограничь/, /пустош/], mood: 'ничья земля, где власть берут копьём', factions: ['widows'] },
  brodishche: { x: 305, y: 370, prov: 'domain' }, belovodye: { x: 245, y: 505, prov: 'rech' }, zavodye: { x: 370, y: 575, prov: 'rech' }, solvych: { x: 175, y: 205, prov: 'domain' }, skit: { x: 95, y: 85, prov: 'domain' },
  zlotograd: { x: 365, y: 170, prov: 'marka' }, krivoborye: { x: 715, y: 140, prov: 'les' }, kurya: { x: 800, y: 225, prov: 'les' }, ogneslav: { x: 820, y: 65, prov: 'les' }, medyanka: { x: 745, y: 330, prov: 'pust' }
};
Object.keys(G.W.PLACES).forEach(function (id) { var p = G.W.PLACES[id], n = G.MAP.NODES[id]; ['name', 'type', 'danger', 'words', 'mood', 'factions'].forEach(function (f) { n[f] = p[f]; }); });
Object.keys(G.MAP.NODES).forEach(function (id) { var n = G.MAP.NODES[id]; n.id = id; if (!n.regions) n.regions = [id]; if (!n.entry) n.entry = n.regions[0]; });
G.MAP.PROV = { domain: { name: 'Королевский домен', col: '#b89a5a' }, marka: { name: 'Вельградская марка', col: '#a0522d' }, rech: { name: 'Приречье', col: '#4a7a8c' }, mar: { name: 'Марь', col: '#5b6b2f' }, les: { name: 'Кривой бор', col: '#2f5a3f' }, pust: { name: 'Пустошь Двух Знамён', col: '#7a3b2e' } };
// roads: [a, b, days, name, danger]
G.MAP.ROADS = [
  ['velgrad', 'olkhovka', 0.5, 'Восточный тракт', 2], ['velgrad', 'mire', 1, 'Южная гать', 2], ['mire', 'monastery', 0.5, 'Тропа к обители', 3], ['olkhovka', 'barrows', 0.5, 'Курганная тропа', 3],
  ['velgrad', 'brodishche', 1, 'Западный тракт', 1], ['brodishche', 'capital', 1, 'Западный тракт', 1], ['brodishche', 'belovodye', 1, 'Речная дорога', 2], ['belovodye', 'zavodye', 1, 'Бечевник', 1],
  ['zavodye', 'mire', 1, 'Гать через Марь', 3], ['capital', 'solvych', 1.5, 'Соляной путь', 2], ['solvych', 'skit', 1, 'Горная тропа', 2], ['solvych', 'zlotograd', 1, 'Заросший большак', 4],
  ['zlotograd', 'barrows', 1.5, 'Старый княжий шлях', 4], ['barrows', 'krivoborye', 1, 'Лесная тропа', 3], ['krivoborye', 'kurya', 0.5, 'Просека углежогов', 2], ['kurya', 'medyanka', 1, 'Угольная дорога', 2],
  ['krivoborye', 'ogneslav', 1, 'Бурелом', 5], ['olkhovka', 'medyanka', 1, 'Восточный тракт', 2], ['medyanka', 'frontier', 1, 'Тракт в Пустошь', 4]
];
G.MAP.START_KNOWN = ['velgrad', 'olkhovka', 'mire', 'capital', 'brodishche', 'frontier'];
// region links for [SCENE] stay symmetric and connected (validator); travel between nodes goes through the map
G.MAP.ROADS.forEach(function (r) { var a = G.MAP.NODES[r[0]].entry, b = G.MAP.NODES[r[1]].entry; if (G.W.regions[a].links.indexOf(b) < 0) G.W.regions[a].links.push(b); if (G.W.regions[b].links.indexOf(a) < 0) G.W.regions[b].links.push(a); });
G.MAP.node = function (region) { var ks = Object.keys(G.MAP.NODES); for (var i = 0; i < ks.length; i++) if (G.MAP.NODES[ks[i]].regions.indexOf(region) >= 0) return ks[i]; return 'velgrad'; };
G.MAP.here = function (st) { return G.MAP.node(st.region); };
G.MAP.ensure = function (st) {
  if (!st.map || typeof st.map !== 'object') st.map = { known: {}, visited: {} };
  st.map.known = st.map.known || {}; st.map.visited = st.map.visited || {};
  G.MAP.START_KNOWN.forEach(function (k) { st.map.known[k] = 1; });
  Object.keys(st.visited || {}).forEach(function (r) { if (G.W.regions[r]) { var n = G.MAP.node(r); st.map.known[n] = 1; st.map.visited[n] = 1; } });
  var h = G.MAP.node(st.region || 'gate'); st.map.known[h] = 1; st.map.visited[h] = 1;
  if (st.tdays === undefined) st.tdays = 0; return st.map;
};
G.MAP.known = function (st, id) { return !!(st.map && st.map.known[id]); };
G.MAP.visitedN = function (st, id) { return !!(st.map && st.map.visited[id]); };
G.MAP.roadsOf = function (id) { return G.MAP.ROADS.filter(function (r) { return r[0] === id || r[1] === id; }).map(function (r) { return { to: r[0] === id ? r[1] : r[0], from: id, days: r[2], name: r[3], danger: r[4] }; }); };
// a node is "seen" (shown as «?») when a road leads there from a place you have visited
G.MAP.seen = function (st, id) { if (G.MAP.known(st, id)) return true; return G.MAP.roadsOf(id).some(function (r) { return G.MAP.visitedN(st, r.to); }); };
G.MAP.roadVisible = function (st, r) { return (G.MAP.known(st, r[0]) && G.MAP.seen(st, r[1])) || (G.MAP.known(st, r[1]) && G.MAP.seen(st, r[0])); };
G.MAP.reveal = function (st, id) { G.MAP.ensure(st); if (!G.MAP.NODES[id] || st.map.known[id]) return false; st.map.known[id] = 1; return true; };
G.MAP.visit = function (st, id) { G.MAP.ensure(st); st.map.known[id] = 1; st.map.visited[id] = 1; };
// shortest route over visible roads; intermediate stops must be known places, the destination may be a «?»
G.MAP.route = function (st, from, to) {
  if (from === to || !G.MAP.NODES[to] || !G.MAP.seen(st, to)) return null;
  var dist = {}, prev = {}, q = [from]; dist[from] = 0;
  while (q.length) { q.sort(function (a, b) { return dist[a] - dist[b]; }); var c = q.shift(); if (c === to) break; if (c !== from && !G.MAP.known(st, c)) continue;
    G.MAP.roadsOf(c).forEach(function (r) { if (!G.MAP.seen(st, r.to)) return; var d = dist[c] + r.days; if (dist[r.to] === undefined || d < dist[r.to]) { dist[r.to] = d; prev[r.to] = r; if (q.indexOf(r.to) < 0) q.push(r.to); } }); }
  if (dist[to] === undefined) return null; var legs = [], x = to; while (x !== from) { legs.unshift(prev[x]); x = prev[x].from; }
  return { from: from, to: to, legs: legs, days: dist[to], danger: Math.max.apply(null, legs.map(function (l) { return l.danger; })) };
};
G.MAP.label = function (st, id) { return G.MAP.known(st, id) ? G.MAP.NODES[id].name : 'неизвестное место'; };
G.MAP.match = function (text) { var s = G.AG.lc(text), best = null; Object.keys(G.MAP.NODES).forEach(function (id) { if (!best && (G.MAP.NODES[id].words || []).some(function (re) { return re.test(s); })) best = id; }); return best; };
G.MAP.MOVE_RE = /(^|[^а-яё])(иду|пойду|идём|идем|пошли|отправляюсь|отправимся|еду|поеду|направляюсь|выдвигаюсь|держу путь|двигаюсь|возвращаюсь|вернусь|ухожу|уйду|бреду|скачу|плыву|путь (в|на|до|к)|дорог[уа] (в|на|до|к)|отправиться|пойти|поехать|вернуться|добраться|дойти|доехать)(?=$|[^а-яё])/;
// typed overland move to another place on the map -> the engine asks for confirmation (no master call). Questions go to the master.
G.MAP.intent = function (st, text) {
  var s = G.AG.lc(text); if (/\?/.test(s) || /(^|[^а-яё])(как|где|сколько|далеко ли|можно ли)(?=$|[^а-яё])/.test(s)) return null;
  if (!G.MAP.MOVE_RE.test(s)) return null; var id = G.MAP.match(s); if (!id) return null; var here = G.MAP.here(st); if (id === here) return null;
  G.MAP.ensure(st); return G.MAP.route(st, here, id) ? id : null;
};
// protocol filter: [SCENE] into another place is not allowed (the player travels by the map); within a place, infer a missed [SCENE]
G.MAP.DISTRICT = { gate: [/ворот/], lower: [/нижн[а-яё]* город/, /трущоб/], upper: [/верхн[а-яё]* город/, /собор/], sewers: [/клоак/, /канализ/, /сточн/], catacombs: [/катакомб/, /склеп/] };
G.MAP.filter = function (st, out) {
  var here = G.MAP.here(st), lost = null;
  out.apply = out.apply.filter(function (e) { if (e.k !== 'scene') return true; var n = G.MAP.node(e.region); if (n === here) return true; lost = n; return false; });
  if (lost) { out.rejected.push('переход в «' + G.MAP.NODES[lost].name + '» — только по карте, когда игрок сам выберет путь'); st.travelHint = lost; G.MAP.log(st, 'мастер пытался перенести героя в ' + lost + ' — отклонено'); }
};
// called by the DM loop with the prose: the master narrated arriving in another district of the same place but forgot [SCENE]
G.MAP.infer = function (st, out, proseText) {
  var here = G.MAP.here(st);
  var inp = G.AG.lc(st.lastInput || ''), node = G.MAP.NODES[here];
  if (!out.apply.some(function (e) { return e.k === 'scene'; }) && node.regions.length > 1 && G.MAP.MOVE_RE.test(inp) && true) {
    var prose = G.AG.lc(proseText || ''), dest = null;
    node.regions.forEach(function (r) { if (!dest && r !== st.region && (G.MAP.DISTRICT[r] || []).some(function (re) { return re.test(inp); }) && (G.MAP.DISTRICT[r] || []).some(function (re) { return re.test(prose); })) dest = r; });
    var blocked = /(не пуска|не пропуст|останавлива|преград|не да[её]т пройти|запер|закрыт|не выходит|не удаётся|не удается|разворачива)/.test(prose);
    var gateOk = st.region !== 'gate' || st.milestones.m1_gate || out.apply.some(function (e) { return e.k === 'milestone' && e.id === 'm1_gate'; });
    if (dest && !blocked && gateOk && G.W.regions[st.region].links.indexOf(dest) >= 0) { out.apply.push({ k: 'scene', region: dest, loc: '' }); G.MAP.log(st, 'мастер забыл [SCENE] — движок перевёл героя в ' + dest); }
  }
};
G.MAP.log = function (st, s) { st.mapLog = st.mapLog || []; st.mapLog.push({ turn: st.turn, s: s }); if (st.mapLog.length > 30) st.mapLog.shift(); };
// ---- travel ----
G.TV = {};
G.TV.rations = function (c) { return (c.inv || []).filter(function (i) { return i.id === 'rations'; }).reduce(function (a, i) { return a + i.qty; }, 0); };
G.TV.cost = function (st, rt) { var need = Math.floor(rt.days + 1e-9), have = G.TV.rations(st.pc); return { days: rt.days, rations: need, have: have, short: Math.max(0, need - have) }; };
G.TV.chance = function (leg) { return G.clamp(0.04 + 0.06 * leg.danger * Math.max(0.5, leg.days), 0, 0.55); };
G.TV.EVENTS = ['обоз беженцев с востока, тянущий телеги с больными', 'виселица на перекрёстке с табличкой «мародёр»', 'сгоревшая телега и разбросанные по грязи иконы', 'паломники, бредущие к собору с цепями на шеях', 'вестовой, загнавший коня', 'одинокий крест с вороньими перьями', 'брошенная застава с чумным флагом', 'стая ворон над свежей ямой у обочины', 'бродячий лудильщик, распевающий похабные песни', 'дождь с пеплом, от которого щиплет глаза'];
G.TV.encounter = function (st, leg) {
  if (G.rng() >= G.TV.chance(leg)) return null;
  var lvl = st.pc.lvl || 1, budget = G.P.xpBudget(lvl) * (0.5 + 0.15 * leg.danger), pool = [];
  [leg.to, leg.from].forEach(function (n) { (G.W.regions[G.MAP.NODES[n].entry].encounters || []).forEach(function (k) { var m = G.R.MONSTERS[k]; if (m && !m.boss && pool.indexOf(k) < 0) pool.push(k); }); });
  var fit = pool.filter(function (k) { return G.R.MONSTERS[k].xp <= budget; });
  if (!fit.length) { var low = pool.sort(function (a, b) { return G.R.MONSTERS[a].xp - G.R.MONSTERS[b].xp; })[0]; if (!low || G.R.MONSTERS[low].xp > 2 * budget) return null; fit = [low]; }
  var k = fit[Math.floor(G.rng() * fit.length)], xp = G.R.MONSTERS[k].xp, max = G.clamp(Math.floor(budget / Math.max(1, xp)), 1, 3), n = 1 + Math.floor(G.rng() * max);
  var out = []; for (var i = 0; i < n; i++) out.push(k); return out;
};
G.TV.can = function (st) { if (st.ended) return 'игра окончена'; if (st.combat) return 'идёт бой'; if (st.scene) return 'сначала закончи сцену'; if (st.pendingRoll) return 'сначала реши с броском'; return ''; };
G.TV.preview = function (st, dest) { G.MAP.ensure(st); var rt = G.MAP.route(st, G.MAP.here(st), dest); if (!rt) return null; var c = G.TV.cost(st, rt); return { route: rt, cost: c, names: [G.MAP.NODES[rt.from].name].concat(rt.legs.map(function (l) { return G.MAP.label(st, l.to); })) }; };
G.TV.go = async function (st, dest, hooks) {
  var why = G.TV.can(st); if (why) return { ok: false, why: why };
  G.MAP.ensure(st); var from = G.MAP.here(st), rt = G.MAP.route(st, from, dest); if (!rt) return { ok: false, why: 'дороги туда ты не знаешь' };
  st.undo = G.DM.snapshot(st); st.travelAsk = null; st.travelHint = null; st.failedInput = null;
  var done = [], enc = null, stop = dest, days = 0, event = null;
  for (var i = 0; i < rt.legs.length; i++) { var leg = rt.legs[i]; days += leg.days; done.push(leg); var e = G.TV.encounter(st, leg); if (e) { enc = e; stop = leg.to; break; } }
  if (!enc && G.rng() < 0.45) event = G.TV.EVENTS[Math.floor(G.rng() * G.TV.EVENTS.length)];
  var need = Math.floor(days + 1e-9), eat = Math.min(need, G.TV.rations(st.pc)), short = need - eat, hunger = 0;
  if (eat) G.E.removeItem ? G.E.removeItem(st.pc, 'rations', eat) : G.TV.eat(st.pc, eat);
  for (var h = 0; h < short; h++) hunger += G.roll('1d4').total; if (hunger) st.pc.hp = Math.max(1, st.pc.hp - hunger);
  st.tdays = (st.tdays || 0) + days; var whole = Math.floor((st.tfrac || 0) + days + 1e-9); st.tfrac = ((st.tfrac || 0) + days) - whole; st.day = (st.day || 1) + whole;
  var node = G.MAP.NODES[stop], names = [G.MAP.NODES[from].name].concat(done.map(function (l) { return G.MAP.NODES[l.to].name; }));
  st.turn += Math.max(1, Math.round(days * 4)); G.DM.tick(st);
  st.region = node.entry; st.place = node.regions.length > 1 ? G.W.regions[node.entry].name : ''; st.visited[node.entry] = 1; G.MAP.visit(st, stop);
  var text = 'Отправляюсь в путь: ' + names.join(' → ') + ' (' + days + ' дн.)'; st.lastInput = text; if (G.SK) G.SK.clock++;
  st.log.push({ t: 'pl', s: '🗺 ' + text });
  var sys = 'Путь ' + days + ' дн.' + (eat ? ', съедено пайков: ' + eat : '') + (hunger ? ', голод: −' + hunger + ' хитов' : '') + (stop !== dest ? '. Путь прерван у «' + node.name + '»' : '') + '.';
  st.log.push({ t: 'sys', s: '🗺 ' + sys }); st.journal.push({ t: 'ms', s: 'Путь: ' + names.join(' → ') + ' (' + days + ' дн.).' });
  var note = '[ДВИЖОК] Игрок сам выбрал путь по карте и подтвердил его. Движок уже переместил героя: ' + names.join(' → ') + ', ' + days + ' дн. пути. Теперь герой в месте «' + node.name + '» (' + G.MAP.TYPE_RU[node.type] + ', опасность ' + node.danger + '/5): ' + (G.W.PLACES[stop] ? G.W.PLACES[stop].desc : G.W.regions[node.entry].desc).slice(0, 220) +
    (eat ? ' Съедено пайков: ' + eat + '.' : '') + (hunger ? ' Пайков не хватило: герой голодал (−' + hunger + ' хитов).' : '') +
    (enc ? ' В дороге (' + done[done.length - 1].name + ') на героя нападают: ' + G.TV.encName(enc) + '. Коротко опиши дорогу и засаду и начни бой тегом [COMBAT enemies=' + G.TV.encTag(enc) + '].' : (event ? ' По дороге: ' + event + ' — вплети фоном.' : '') + ' Коротко (2–4 фразы) опиши дорогу и прибытие: первое впечатление от места, кто здесь и что слышно.') +
    ' [SCENE] не нужен. Не решай за героя: не начинай за него разговоров, сделок и решений.';
  st.history.push({ role: 'user', content: note }); if (enc) st.travelEnc = enc;
  var r = await G.DM.run(st, hooks || {}, true);
  if (!r.ok && r.first) { G.DM.restore(st, st.undo); st.undo = null; return { ok: false, error: r.error, why: 'мастер не ответил — путь не начат' }; }
  st.travelEnc = null;
  return Object.assign(r, { travel: { from: from, to: stop, dest: dest, days: days, eat: eat, hunger: hunger, enc: enc, event: event, cut: stop !== dest } });
};
G.TV.eat = function (c, n) { for (var i = 0; i < c.inv.length && n > 0; i++) { var it = c.inv[i]; if (it.id !== 'rations') continue; var t = Math.min(n, it.qty); it.qty -= t; n -= t; } c.inv = c.inv.filter(function (it) { return it.qty > 0; }); };
G.TV.encName = function (keys) { var m = {}; keys.forEach(function (k) { m[k] = (m[k] || 0) + 1; }); return Object.keys(m).map(function (k) { return G.R.MONSTERS[k].name + (m[k] > 1 ? ' ×' + m[k] : ''); }).join(', '); };
G.TV.encTag = function (keys) { var m = {}; keys.forEach(function (k) { m[k] = (m[k] || 0) + 1; }); return Object.keys(m).map(function (k) { return k + (m[k] > 1 ? '*' + m[k] : ''); }).join(','); };
// master context: where the hero is on the map, roads, local hooks
G.MAP.context = function (st) {
  G.MAP.ensure(st); var id = G.MAP.here(st), n = G.MAP.NODES[id], p = G.W.PLACES[id], out = [];
  out.push('МЕСТО НА КАРТЕ: ' + n.name + ' — ' + G.MAP.TYPE_RU[n.type] + ', опасность ' + n.danger + '/5; настроение: ' + n.mood + '.' + (n.factions && n.factions.length ? ' Фракции/репутация: ' + n.factions.map(function (f) { return G.W.factions[f].name; }).join(', ') + '.' : ''));
  if (p) out.push('Зацепки: ' + p.quests.join(' ') + ' Слухи: ' + p.rumours.join(' '));
  out.push('Дороги отсюда: ' + G.MAP.roadsOf(id).map(function (r) { return G.MAP.label(st, r.to) + ' (' + r.days + ' дн., ' + r.name + ')'; }).join('; ') + '.');
  var unk = Object.keys(G.MAP.NODES).filter(function (k) { return !G.MAP.known(st, k); });
  out.push('Переход в ДРУГОЕ поселение делает только движок по карте, когда игрок сам выберет путь; не переноси героя туда и не пиши [SCENE] в другое поселение.' + (unk.length ? ' Если NPC рассказал о месте, открой его на карте тегом [MAP reveal=id]; неизвестные места: ' + unk.map(function (k) { return k + ' — ' + G.MAP.NODES[k].name; }).join(', ') + '.' : ''));
  return out.join('\n');
};

// a4zzzz_cont: v0.5.7 continuity. Named venues and NPCs persist per place (state + saves): name, role, look, attitude and what they told the hero.
// The master gets them in context; «возвращаюсь в трактир» resolves to the stored venue; a new name for a known venue is overwritten.
G.CT = {};
G.CT.KINDS = [['tavern', /(трактир|таверн|корчм|кабак|кабач|харчевн|постоял[а-яё]* двор|пивн|забегаловк)/, 'трактир'], ['bath', /(бан[яиюе]|купальн|парильн)/, 'баня'], ['inn', /(гостиниц|ночлежк)/, 'ночлежка'], ['shop', /(лавк|лавочк|мастерск|прилав)/, 'лавка'], ['temple', /(храм|часовн|церк|капищ)/, 'храм'], ['smithy', /(кузниц|кузн[ея])/, 'кузница'], ['brothel', /(дом утех|бордел)/, 'дом утех']];
G.CT.KEEPER_RE = /(трактирщи[кц][а-яё]*|хозя(?:ин|йк|ин)[а-яё]*|корчмар[а-яё]*|кабатчи[кц][а-яё]*|банщи[кц][а-яё]*|лавочни[кц][а-яё]*|торговк[а-яё]*|кузнец[а-яё]*)\s+([А-ЯЁа-яё][а-яё]{2,}(?:\s+[А-ЯЁа-яё][а-яё]{2,})?)/gi;
G.CT.capName = function (s) { var w = String(s).split(/\s+/), out = []; for (var i = 0; i < w.length; i++) { if (!/^[А-ЯЁ]/.test(w[i])) break; out.push(w[i]); } return out.join(' '); };
G.CT.RETURN_RE = /(возвращ|вернусь|вернуться|снова|опять|обратно|назад в|туда же|в тот же|в ту же|в то же)/;
G.CT.SEED = { velgrad: [['Висельный гусь', 'tavern', 'lower', 'Марта Беззубая', 'хозяйка трактира «Висельный гусь»'], ['Тёплый Ключ', 'bath', 'lower', 'Матушка Хедвиг', 'хозяйка бани «Тёплый Ключ»']], brodishche: [['Мокрый грош', 'tavern', 'brodishche', '', '']], belovodye: [['Золотой карп', 'tavern', 'belovodye', '', '']], medyanka: [['Медный котёл', 'tavern', 'medyanka', 'Рада', 'хозяйка постоялого двора «Медный котёл»']] };
G.CT.key = function (name) { return G.AG.lc(name).replace(/[«»"'.,!?]/g, '').replace(/\s+/g, ' ').trim(); };
G.CT.kindOf = function (word) { var s = G.AG.lc(word); for (var i = 0; i < G.CT.KINDS.length; i++) if (G.CT.KINDS[i][1].test(s)) return G.CT.KINDS[i][0]; return ''; };
G.CT.kindRu = function (k) { var x = G.CT.KINDS.filter(function (y) { return y[0] === k; })[0]; return x ? x[2] : 'место'; };
G.CT.fem = function (name) { var f = String(name || '').split(/\s+/)[0]; return /[ая]$/i.test(f) && !/(Илья|Фома|Никита|Кузьма|Савва|Лука|Сила|Добрыня)$/i.test(f); };
G.CT.ensure = function (st) {
  if (!st.venues || typeof st.venues !== 'object') st.venues = {}; if (!st.cast || typeof st.cast !== 'object') st.cast = {};
  Object.keys(G.CT.SEED).forEach(function (node) { G.CT.SEED[node].forEach(function (s) { var v = G.CT.venueBy(st, node, s[0]); if (!v) { v = G.CT.addVenue(st, node, s[0], s[1], s[2], true); if (s[3]) { G.CT.addCast(st, { name: s[3], role: s[4], node: node, venue: v.id, seed: true }); v.keeper = G.CT.key(s[3]); } } }); });
  return st;
};
G.CT.list = function (st, node) { G.CT.ensure0(st); return st.venues[node] = st.venues[node] || []; };
G.CT.ensure0 = function (st) { if (!st.venues) st.venues = {}; if (!st.cast) st.cast = {}; };
G.CT.venueBy = function (st, node, name) { var k = G.CT.key(name); return G.CT.list(st, node).filter(function (v) { return G.CT.key(v.name) === k; })[0] || null; };
G.CT.venueId = function (st, id) { var out = null; Object.keys(st.venues || {}).forEach(function (n) { (st.venues[n] || []).forEach(function (v) { if (v.id === id) out = v; }); }); return out; };
G.CT.addVenue = function (st, node, name, kind, region, seed) { var l = G.CT.list(st, node); var v = { id: node + ':' + G.CT.key(name), node: node, name: String(name).slice(0, 40), kind: kind || 'tavern', region: region || (G.MAP ? G.MAP.NODES[node].entry : st.region), keeper: '', first: st.turn || 0, last: seed ? -1 : (st.turn || 0), seed: !!seed }; l.push(v); if (l.length > 24) l.shift(); return v; };
G.CT.addCast = function (st, o) {
  G.CT.ensure0(st); var k = G.CT.key(o.name); if (!k || k.length < 2) return null; var c = st.cast[k], added = false;
  if (!c) { c = st.cast[k] = { name: String(o.name).slice(0, 40), role: String(o.role || '').slice(0, 80), look: String(o.look || '').slice(0, 80), att: String(o.att || '').slice(0, 40), node: o.node || (G.MAP ? G.MAP.here(st) : ''), venue: o.venue || '', facts: [], first: st.turn || 0, last: st.turn || 0, seed: !!o.seed }; added = true; }
  else { if (!c.role && o.role) c.role = String(o.role).slice(0, 80); if (!c.look && o.look) c.look = String(o.look).slice(0, 80); if (o.att) c.att = String(o.att).slice(0, 40); if (!c.venue && o.venue) c.venue = o.venue; c.last = st.turn || 0; if (o.role && c.role && G.CT.key(o.role) !== G.CT.key(c.role)) G.CT.log(st, 'роль ' + c.name + ' не изменена («' + o.role + '»)'); }
  if (o.fact) { var f = String(o.fact).slice(0, 140); if (c.facts.indexOf(f) < 0) c.facts.push(f); if (c.facts.length > 6) c.facts.shift(); }
  var ks = Object.keys(st.cast); if (ks.length > 80) { ks.sort(function (a, b) { return (st.cast[a].last || 0) - (st.cast[b].last || 0); }); delete st.cast[ks[0]]; }
  return { c: c, added: added };
};
G.CT.log = function (st, s) { st.ctLog = st.ctLog || []; st.ctLog.push({ turn: st.turn, s: s }); if (st.ctLog.length > 30) st.ctLog.shift(); };
// before the master turn: «возвращаюсь в трактир» / names a stored venue -> target it and tell the master
G.CT.beforeTurn = function (st, text) {
  G.CT.ensure(st); st.ctTarget = null; var node = G.MAP ? G.MAP.here(st) : 'velgrad', s = G.AG.lc(text), l = G.CT.list(st, node), t = null;
  l.forEach(function (v) { if (!t && s.indexOf(G.CT.key(v.name)) >= 0) t = v; });
  if (!t && G.CT.RETURN_RE.test(s)) { var kind = ''; G.CT.KINDS.forEach(function (k) { if (!kind && k[1].test(s)) kind = k[0]; }); if (kind) { var c = l.filter(function (v) { return v.kind === kind && v.last >= 0; }).sort(function (a, b) { return b.last - a.last; }); t = c[0] || l.filter(function (v) { return v.kind === kind && v.region === st.region; })[0] || null; } }
  var fresh = false;
  if (!t) { var qm = String(text).match(/[«"„“]([А-ЯЁA-Z][^»"“”]{1,38})[»"“”]/), nk = '';
    if (qm) { G.CT.KINDS.forEach(function (k) { if (!nk && k[1].test(s)) nk = k[0]; }); if (nk) { t = G.CT.addVenue(st, node, qm[1].trim(), nk, st.region); fresh = true; G.CT.log(st, 'игрок назвал заведение: «' + t.name + '»'); } } }
  if (!t) return null;
  if (fresh) { st.ctTarget = t.id; var others = l.filter(function (v) { return v !== t && v.kind === t.kind; }), ok = others.map(function (v) { return v.keeper && st.cast[v.keeper] ? st.cast[v.keeper].name : ''; }).filter(Boolean);
    st.history.push({ role: 'user', content: '[ДВИЖОК] Игрок сам назвал новое место: ' + G.CT.kindRu(t.kind) + ' «' + t.name + '». Опиши именно его, под этим названием.' + (others.length ? ' Это НЕ ' + others.map(function (v) { return '«' + v.name + '»'; }).join(', ') + (ok.length ? ', и ' + ok.join(', ') + ' здесь не работает' : '') + '.' : '') + ' Хозяина придумай нового и отметь [VENUE name="' + t.name + '" kind=' + t.kind + ' keeper="Имя"].' }); return t; }
  st.ctTarget = t.id; var kp = t.keeper && st.cast[t.keeper], people = Object.keys(st.cast).filter(function (k) { return st.cast[k].venue === t.id; }).map(function (k) { return G.CT.who(st.cast[k]); });
  var note = '[ДВИЖОК] Игрок идёт в уже известное место: ' + G.CT.kindRu(t.kind) + ' «' + t.name + '» (' + (G.W.regions[t.region] ? G.W.regions[t.region].name : '') + ')' + (kp ? ', хозяин(ка): ' + kp.name : '') + (people.length ? '. Люди там: ' + people.join('; ') : '') + '. Это ТО ЖЕ заведение и те же люди: не переименовывай их и не подменяй другими.' + (t.region !== st.region ? ' Это другой район — поставь [SCENE region=' + t.region + '].' : '');
  st.history.push({ role: 'user', content: note }); return t;
};
G.CT.who = function (c) { return c.name + (c.role ? ' — ' + c.role : '') + (c.look ? '; вид: ' + c.look : '') + (c.att ? '; к герою: ' + c.att : '') + (c.facts.length ? '; уже сказал(а) герою: ' + c.facts.slice(-3).join(' / ') : ''); };
// after the master turn: register venues and keepers named in the prose; overwrite a new name given to the targeted venue
G.CT.after = function (st, v, prose) {
  G.CT.ensure(st); var node = G.MAP ? G.MAP.here(st) : 'velgrad', target = st.ctTarget ? G.CT.venueId(st, st.ctTarget) : null, txt = String(prose || '');
  var RE = /(трактир[а-яё]*|таверн[а-яё]*|корчм[а-яё]*|кабак[а-яё]*|кабач[а-яё]*|харчевн[а-яё]*|постоял[а-яё]* двор[а-яё]*|бан[яиюе]|лавк[а-яё]*|ночлежк[а-яё]*|кузниц[а-яё]*|храм[а-яё]*|часовн[а-яё]*)(?:\s+под\s+(?:названием|вывеской))?\s+[«"]([^»"\n]{2,32})[»"]/gi, m, seen = [];
  while ((m = RE.exec(txt))) seen.push({ kind: G.CT.kindOf(m[1]), name: m[2].trim(), raw: m[0] });
  seen.forEach(function (x) {
    var known = G.CT.venueBy(st, node, x.name);
    if (known && (!target || known.id === target.id || known.kind !== target.kind)) { known.last = st.turn; if (!target) st.ctVenue = known.id; return; }
    if (target && x.kind === target.kind) { txt = txt.split('«' + x.name + '»').join('«' + target.name + '»').split('"' + x.name + '"').join('«' + target.name + '»'); G.CT.log(st, 'мастер назвал «' + target.name + '» «' + x.name + '» — исправлено'); return; }
    var nv = G.CT.addVenue(st, node, x.name, x.kind || 'tavern', st.region); st.ctVenue = nv.id;
  });
  if (target) G.CT.list(st, node).forEach(function (o) { if (o.id !== target.id && o.kind === target.kind && txt.indexOf('«' + o.name + '»') >= 0) { txt = txt.split('«' + o.name + '»').join('«' + target.name + '»'); G.CT.log(st, '«' + o.name + '» вместо «' + target.name + '» — исправлено'); } });
  // [VENUE] tags
  (v.venues || []).forEach(function (t) { var known = G.CT.venueBy(st, node, t.name); if (known) { known.last = st.turn; st.ctVenue = known.id; } else if (target && t.kind === target.kind && !seen.length) { G.CT.log(st, 'VENUE «' + t.name + '» заменён на «' + target.name + '»'); } else { var nv = G.CT.addVenue(st, node, t.name, t.kind, st.region); st.ctVenue = nv.id; known = nv; } if (t.keeper && known && !known.keeper && /^[А-ЯЁ][а-яё]/.test(String(t.keeper).trim())) { G.CT.addCast(st, { name: t.keeper, role: (G.CT.fem(t.keeper) ? 'хозяйка' : 'хозяин') + ' «' + known.name + '»', venue: known.id, node: node }); known.keeper = G.CT.key(t.keeper); } });
  if (target) { target.last = st.turn; st.ctVenue = target.id; }
  var cur = st.ctVenue ? G.CT.venueId(st, st.ctVenue) : null;
  // keeper: remember the first one; if the master names another keeper for the same venue, put the stored one back (same grammatical gender only)
  if (cur) { var km, kre = new RegExp(G.CT.KEEPER_RE.source, 'gi'); while ((km = kre.exec(txt))) { var nm = G.CT.capName(km[2].trim()); if (!nm) continue; if (G.CT.key(nm).length < 3) continue; if (/^(Твой|Твоя|Его|Её|Ее|Этот|Эта|Сам|Сама)$/i.test(nm.split(' ')[0])) continue;
      if (!cur.keeper) { G.CT.addCast(st, { name: nm, role: km[1].toLowerCase().replace(/[а-яё]*$/, function (e) { return e; }) + ' «' + cur.name + '»', venue: cur.id, node: node }); cur.keeper = G.CT.key(nm); G.CT.log(st, 'хозяин «' + cur.name + '»: ' + nm); }
      else if (target && G.CT.key(nm) !== cur.keeper && st.cast[cur.keeper] && G.CT.fem(nm) === G.CT.fem(st.cast[cur.keeper].name)) { var old = st.cast[cur.keeper].name; txt = txt.split(nm).join(old.split(' ')[0] === nm.split(' ')[0] ? old : old.split(' ')[0]); G.CT.log(st, 'хозяин «' + cur.name + '» — ' + old + ', а не ' + nm + ' — исправлено'); } } }
  // another venue's keeper showing up in the targeted venue (Марта in «Ржавый крюк»): replace when the gender matches, else flag for the next turn
  if (target && target.keeper && st.cast[target.keeper]) { var tk = st.cast[target.keeper]; G.CT.list(st, node).forEach(function (o) { if (o.id === target.id || !o.keeper || !st.cast[o.keeper]) return; var on = st.cast[o.keeper].name, first = on.split(' ')[0]; if (txt.indexOf(first) < 0) return;
      if (G.CT.fem(first) === G.CT.fem(tk.name)) { txt = txt.split(on).join(tk.name).split(first).join(tk.name.split(' ')[0]); G.CT.log(st, 'в «' + target.name + '» хозяин — ' + tk.name + ', не ' + on + ' — исправлено'); }
      else { v.rejected.push('в «' + target.name + '» хозяин(ка) — ' + tk.name + ', а не ' + on + ' (' + on + ' — в «' + o.name + '»); исправь это в следующем ответе'); G.CT.log(st, 'в «' + target.name + '» появилась ' + on + ' — замечание мастеру'); } }); }
  // [NPC] tags with role/look/att/fact
  (v.cast || []).forEach(function (t) { G.CT.addCast(st, { name: t.name, role: t.role, look: t.look, att: t.att, fact: t.fact, venue: t.venue ? ((G.CT.venueBy(st, node, t.venue) || {}).id || '') : (cur ? cur.id : ''), node: node }); });
  st.ctTarget = null; return txt;
};
// master context: the venues and people of this place (current venue first)
G.CT.context = function (st) {
  G.CT.ensure(st); var node = G.MAP ? G.MAP.here(st) : 'velgrad', l = G.CT.list(st, node), cur = st.ctVenue ? G.CT.venueId(st, st.ctVenue) : null, out = [];
  if (l.length) out.push('ЗАВЕДЕНИЯ ЭТОГО МЕСТА (названия постоянны, не переименовывай и не подменяй): ' + l.slice(-8).map(function (v) { var kp = v.keeper && st.cast[v.keeper]; return G.CT.kindRu(v.kind) + ' «' + v.name + '» (' + (G.W.regions[v.region] ? G.W.regions[v.region].name : v.region) + (kp ? ', хозяин(ка) ' + kp.name : '') + ')' + (cur && cur.id === v.id ? ' — герой здесь или был тут последним' : ''); }).join('; ') + '.');
  var people = Object.keys(st.cast).map(function (k) { return st.cast[k]; }).filter(function (c) { return c.node === node && !(c.seed && c.last <= (c.first || 0) && !(cur && c.venue === cur.id)); });
  people.sort(function (a, b) { var ca = cur && a.venue === cur.id ? 1 : 0, cb = cur && b.venue === cur.id ? 1 : 0; return cb - ca || (b.last || 0) - (a.last || 0); });
  if (people.length) out.push('ЛЮДИ ЗДЕСЬ (имена, роли и сказанное постоянны; каждую реплику подписывай именем говорящего; NPC знает только то, что сам видел или слышал; не путай, кто что сказал):\n' + people.slice(0, 8).map(function (c) { var v = c.venue && G.CT.venueId(st, c.venue); return '- ' + G.CT.who(c) + (v ? ' [«' + v.name + '»]' : ''); }).join('\n'));
  return out.join('\n');
};

// a4zzzzz_npcp: v0.5.8 NPC portraits. Same layered renderer as the hero (G.AP.svg) + role-based clothing (G.NP.body / G.NP.head).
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
G.NP.CANON = {};
G.NP.CANON_SRC.forEach(function (ln) { var p = ln.split('|'); G.NP.CANON[p[0]] = { g: p[1], race: p[2], age: +p[3], hc: p[4], hl: p[5], hs: p[6], eyes: p[7], skin: p[8], face: p[9], marks: p[10], body: p[11], height: p[12], kind: p[13], cloth: p[14], acc: p[15], x: (p[16] || '').split(',').filter(Boolean) }; });
G.NP.ROLEWORDS = /^(капитан|доктор|брат|сестра|архидьякон|мать|матушка|старуха|король|канцлер|атаман|атаманша|паромщица|мытарь|гильдмейстерша|старостиха|дед|кузнец|смотрительница|отец|охотник|охотница|знахарка|старшина|медник|старьевщица|старьёвщица|ученик|кожевник|аптекарь|скупщик|оружейник|маркитант|маркитантка|купец|князь|контрабандист|трактирщик|трактирщица|хозяин|хозяйка|банщица|жрица|священник|стражник|торговец|торговка|лавочник|лекарь|призрак|дух)$/;
G.NP.alias = function (name) {
  var toks = G.NP.lc(name).replace(/[«»"()]/g, ' ').split(/[\s\-]+/).filter(Boolean);
  for (var i = 0; i < toks.length; i++) { var t = toks[i]; if (G.NP.CANON[t]) return t; if (t === 'клепа') return 'клёпа'; }
  for (i = 0; i < toks.length; i++) { var t2 = toks[i]; if (t2.length < 5) continue; var ks = Object.keys(G.NP.CANON); for (var k = 0; k < ks.length; k++) { var a = ks[k].replace(/ё/g, 'е'); if (a.length >= 5 && (t2.indexOf(a.slice(0, a.length - 1)) === 0 || a.indexOf(t2.slice(0, t2.length - 1)) === 0) && Math.abs(a.length - t2.length) <= 2) return ks[k]; } }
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
  if (/(шрам)/.test(t)) h.marks = /(бров)/.test(t) ? 'scar_brow' : 'scar_face'; else if (/(ожог|обожжён|обожжен)/.test(t)) h.marks = 'burns'; else if (/(клеймо)/.test(t)) h.marks = 'brand'; else if (/(татуировк|наколк)/.test(t)) h.marks = /(шее|шея)/.test(t) ? 'tattoo_neck' : /(лиц|щек|щёк)/.test(t) ? 'tattoo_face' : 'tattoo_arm';
  if (/(зелён[а-я]* глаз|зелены[а-я]* глаз)/.test(t)) h.eyes = 'green'; else if (/(голуб|синие глаз|синих глаз)/.test(t)) h.eyes = 'blue'; else if (/(карие|карих|тёмные глаза|темные глаза)/.test(t)) h.eyes = 'brown'; else if (/(серые глаза|серых глаз|стальн)/.test(t)) h.eyes = 'grey'; else if (/(янтар|жёлтые глаза|желтые глаза)/.test(t)) h.eyes = 'amber'; else if (/(чёрные глаза|черные глаза)/.test(t)) h.eyes = 'black';
  if (/(бледн|мертвенн|белокож)/.test(t)) h.skin = 'pale'; else if (/(смугл|оливков)/.test(t)) h.skin = 'olive'; else if (/(загорел|обветрен|дублён|дублен)/.test(t)) h.skin = 'tan'; else if (/(тёмная кожа|темная кожа|тёмнокож|темнокож|чернокож)/.test(t)) h.skin = 'dark';
  if (/(толст|полн[а-я]+ |грузн|пузат|дородн)/.test(t)) h.body = 'full'; else if (/(худ[а-я]+|тощ|костлявый|щупл|хилый)/.test(t)) h.body = 'thin'; else if (/(здоровяк|мускулист|громил|могуч|богатыр)/.test(t)) h.body = 'muscular'; else if (/(крепк|коренаст|плечист|широкоплеч)/.test(t)) h.body = 'strong';
  if (/(высок|долговяз|рослый|рослая)/.test(t)) h.height = 'tall'; else if (/(низк|коренаст|приземист|невысок|малорослый)/.test(t)) h.height = 'short';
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
G.NP.silhouette = function (size, name) {
  var W = size || 56, H = Math.round(W * 1.3);
  return '<svg class="portrait npcp none" viewBox="0 0 200 260" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + G.AP.esc(name || 'без портрета') + '"><rect width="200" height="260" rx="12" fill="#1f1a16"/><circle cx="100" cy="100" r="40" fill="#3a3028"/><path d="M30 262 C36 190 70 160 100 160 C130 160 164 190 170 262 Z" fill="#33291f"/><text x="100" y="120" text-anchor="middle" font-size="46" fill="#8a7a62" font-family="serif">?</text><rect x="1.5" y="1.5" width="197" height="257" rx="11" fill="none" stroke="#6a5030" stroke-width="2"/></svg>';
};
G.NP.svg = function (st, who, size) { var p = G.NP.get(st, who); if (p.none) return G.NP.silhouette(size, who.name); return G.AP.svg(G.NP.char(p), { size: size || 56 }); };
// ---- clothing and headgear layers (drawn by G.AP.svg through c.outfit)
G.NP.body = function (kind, X) {
  var n = function (v) { return Math.round(v * 10) / 10; }, cx = X.cx, shY = X.shY, nw = X.neckW, cl = X.cloth, ac = X.acc || '#c9a65a', dk = G.AP.dk, lt = G.AP.lt, o = '';
  if (kind === 'apron' || kind === 'smith') { var ap = kind === 'smith' ? '#6a4a2a' : ac; o += '<path d="M' + n(cx - nw - 6) + ' ' + n(shY - 2) + ' L' + (cx - 24) + ' ' + n(shY + 24) + ' M' + n(cx + nw + 6) + ' ' + n(shY - 2) + ' L' + (cx + 24) + ' ' + n(shY + 24) + '" stroke="' + dk(ap, 0.2) + '" stroke-width="4" fill="none"/><path d="M' + (cx - 27) + ' ' + n(shY + 22) + ' h54 l11 ' + n(262 - shY - 22) + ' h-76 z" fill="' + ap + '" stroke="' + dk(ap, 0.4) + '"/><path d="M' + (cx - 14) + ' ' + n(shY + 44) + ' h28 v16 h-28 z" fill="none" stroke="' + dk(ap, 0.35) + '" stroke-width="1"/><ellipse cx="' + (cx + 14) + '" cy="' + n(shY + 36) + '" rx="5" ry="3" fill="' + (kind === 'smith' ? '#1a1410' : '#7a5a3a') + '" opacity=".3"/><ellipse cx="' + (cx - 16) + '" cy="' + n(shY + 52) + '" rx="3" ry="2" fill="#7a5a3a" opacity=".25"/>'; }
  else if (kind === 'guard') o += '<path d="M' + (cx - 15) + ' ' + n(shY - 3) + ' L' + (cx - 19) + ' 262 L' + (cx + 19) + ' 262 L' + (cx + 15) + ' ' + n(shY - 3) + ' Z" fill="' + cl + '" stroke="' + dk(cl, 0.5) + '"/><path d="M' + (cx - 15) + ' ' + n(shY + 26) + ' h30" stroke="' + ac + '" stroke-width="5" opacity=".9"/><circle cx="' + cx + '" cy="' + n(shY + 38) + '" r="6" fill="none" stroke="' + ac + '" stroke-width="1.6"/><ellipse cx="' + n(cx - X.sw * 0.78) + '" cy="' + n(shY + 14) + '" rx="13" ry="8" fill="#4a4e56" stroke="#2a2d33"/><ellipse cx="' + n(cx + X.sw * 0.78) + '" cy="' + n(shY + 14) + '" rx="13" ry="8" fill="#4a4e56" stroke="#2a2d33"/>';
  else if (kind === 'priest') o += '<path d="M' + n(cx - nw - 5) + ' ' + n(shY - 3) + ' L' + (cx - 11) + ' 262 L' + (cx - 2) + ' 262 L' + (cx + 1) + ' ' + n(shY + 14) + ' Z M' + n(cx + nw + 5) + ' ' + n(shY - 3) + ' L' + (cx + 11) + ' 262 L' + (cx + 2) + ' 262 L' + (cx - 1) + ' ' + n(shY + 14) + ' Z" fill="' + ac + '" stroke="' + dk(ac, 0.4) + '" stroke-width=".8"/><path d="M' + n(cx - nw - 8) + ' ' + n(shY - 6) + ' Q' + cx + ' ' + n(shY + 6) + ' ' + n(cx + nw + 8) + ' ' + n(shY - 6) + '" stroke="#efe8d6" stroke-width="5" fill="none"/><circle cx="' + cx + '" cy="' + n(shY + 40) + '" r="5" fill="none" stroke="' + ac + '" stroke-width="1.6"/><path d="M' + cx + ' ' + n(shY + 34) + ' v12 M' + (cx - 6) + ' ' + n(shY + 40) + ' h12" stroke="' + ac + '" stroke-width="1.4"/>';
  else if (kind === 'inquisitor') o += '<path d="M' + n(cx - nw - 3) + ' ' + n(shY - 16) + ' L' + n(cx - nw - 14) + ' ' + n(shY + 2) + ' L' + (cx - 3) + ' ' + n(shY + 18) + ' Z M' + n(cx + nw + 3) + ' ' + n(shY - 16) + ' L' + n(cx + nw + 14) + ' ' + n(shY + 2) + ' L' + (cx + 3) + ' ' + n(shY + 18) + ' Z" fill="' + dk(cl, 0.1) + '" stroke="#3a3a42"/><path d="M' + cx + ' ' + n(shY + 18) + ' V262" stroke="#3a3a42" stroke-width="1.2"/><g fill="#9a9aa2"><circle cx="' + (cx - 3) + '" cy="' + n(shY + 34) + '" r="1.4"/><circle cx="' + (cx - 3) + '" cy="' + n(shY + 48) + '" r="1.4"/></g><path d="M' + (cx + 22) + ' ' + n(shY + 26) + ' v14 M' + (cx + 16) + ' ' + n(shY + 32) + ' h12" stroke="' + ac + '" stroke-width="2.4"/>';
  else if (kind === 'monk') o += '<path d="M' + n(cx - nw - 18) + ' ' + n(shY - 2) + ' Q' + cx + ' ' + n(shY - 24) + ' ' + n(cx + nw + 18) + ' ' + n(shY - 2) + ' Q' + cx + ' ' + n(shY + 12) + ' ' + n(cx - nw - 18) + ' ' + n(shY - 2) + ' Z" fill="' + dk(cl, 0.12) + '" stroke="' + dk(cl, 0.5) + '"/><path d="M' + n(cx - nw - 8) + ' ' + n(shY + 4) + ' q' + (nw + 8) + ' 12 ' + n(2 * nw + 16) + ' 0" stroke="' + dk(cl, 0.45) + '" stroke-width="1" fill="none"/><path d="M' + (cx - 20) + ' ' + n(shY + 40) + ' q20 8 40 0" stroke="' + ac + '" stroke-width="2.6" fill="none"/><path d="M' + (cx + 8) + ' ' + n(shY + 41) + ' q4 12 0 22" stroke="' + ac + '" stroke-width="2" fill="none"/>';
  else if (kind === 'merchant' || kind === 'noble' || kind === 'king') { var fur = kind === 'noble' || kind === 'king'; if (fur) { for (var i = -5; i <= 5; i++) o += '<ellipse cx="' + n(cx + i * 9) + '" cy="' + n(shY + 2 + Math.abs(i) * 1.6) + '" rx="8" ry="6" fill="' + (kind === 'king' ? '#ece8e0' : '#cfc2a4') + '" stroke="' + dk(cl, 0.3) + '" stroke-width=".6"/>'; if (kind === 'king') for (i = -4; i <= 4; i += 2) o += '<circle cx="' + n(cx + i * 9) + '" cy="' + n(shY + 3 + Math.abs(i) * 1.6) + '" r="1.5" fill="#221a1a"/>'; }
    o += '<path d="M' + n(cx - nw - 6) + ' ' + n(shY + (fur ? 6 : -2)) + ' Q' + cx + ' ' + n(shY + 30) + ' ' + n(cx + nw + 6) + ' ' + n(shY + (fur ? 6 : -2)) + '" stroke="' + ac + '" stroke-width="2.6" fill="none" stroke-dasharray="3 1.6"/><circle cx="' + cx + '" cy="' + n(shY + 26) + '" r="4.5" fill="' + ac + '" stroke="' + dk(ac, 0.5) + '"/>' + (fur ? '<circle cx="' + cx + '" cy="' + n(shY + 26) + '" r="1.8" fill="#a82a3a"/><path d="M' + (cx - 30) + ' ' + n(shY + 36) + ' q30 14 60 0 M' + (cx - 26) + ' ' + n(shY + 48) + ' q26 12 52 0" stroke="' + ac + '" stroke-width="1" fill="none" opacity=".7"/>' : '<path d="M' + n(cx - nw - 6) + ' ' + n(shY - 2) + ' L' + (cx - 10) + ' ' + n(shY + 30) + ' M' + n(cx + nw + 6) + ' ' + n(shY - 2) + ' L' + (cx + 10) + ' ' + n(shY + 30) + '" stroke="' + lt(cl, 0.25) + '" stroke-width="3"/>'); }
  else if (kind === 'healer') o += '<path d="M' + n(cx - nw - 9) + ' ' + n(shY - 8) + ' Q' + cx + ' ' + n(shY + 10) + ' ' + n(cx + nw + 9) + ' ' + n(shY - 8) + ' L' + n(cx + nw + 6) + ' ' + n(shY + 2) + ' Q' + cx + ' ' + n(shY + 20) + ' ' + n(cx - nw - 6) + ' ' + n(shY + 2) + ' Z" fill="#d8d4c8" stroke="#8a867a"/><path d="M' + n(cx - X.sw * 0.7) + ' ' + n(shY + 4) + ' L' + n(cx + 10) + ' 262" stroke="#6a4a2a" stroke-width="4" opacity=".85"/><rect x="' + (cx + 8) + '" y="' + n(shY + 40) + '" width="14" height="12" rx="2" fill="#5a4028" stroke="#2a1c10"/>';
  else if (kind === 'hunter') { for (var j = -4; j <= 4; j++) o += '<ellipse cx="' + n(cx + j * 11) + '" cy="' + n(shY + 3 + Math.abs(j) * 2.4) + '" rx="9" ry="7" fill="' + dk(ac, 0.1) + '" stroke="' + dk(ac, 0.45) + '" stroke-width=".6"/>'; o += '<path d="M' + n(cx - X.sw * 0.6) + ' ' + n(shY + 6) + ' L' + n(cx + 24) + ' 262" stroke="#3a2a1a" stroke-width="4" opacity=".85"/>'; }
  else if (kind === 'ferry') o += '<path d="M' + n(cx - nw - 12) + ' ' + n(shY - 4) + ' Q' + cx + ' ' + n(shY + 8) + ' ' + n(cx + nw + 12) + ' ' + n(shY - 4) + ' L' + n(cx + nw + 16) + ' ' + n(shY + 8) + ' Q' + cx + ' ' + n(shY + 20) + ' ' + n(cx - nw - 16) + ' ' + n(shY + 8) + ' Z" fill="' + ac + '" opacity=".85" stroke="' + dk(ac, 0.5) + '"/><path d="M' + (cx - 26) + ' ' + n(shY + 30) + ' c0 -10 20 -10 20 0 c0 10 -20 10 -20 0 M' + (cx - 24) + ' ' + n(shY + 30) + ' c0 -6 16 -6 16 0" stroke="#b79a6a" stroke-width="1.6" fill="none"/>';
  else if (kind === 'thief') o += '<path d="M' + n(cx - nw - 20) + ' ' + n(shY - 2) + ' Q' + cx + ' ' + n(shY - 26) + ' ' + n(cx + nw + 20) + ' ' + n(shY - 2) + ' L' + n(cx + nw + 8) + ' ' + n(shY + 14) + ' Q' + cx + ' ' + n(shY + 22) + ' ' + n(cx - nw - 8) + ' ' + n(shY + 14) + ' Z" fill="' + dk(cl, 0.2) + '" stroke="#0e1114"/><circle cx="' + cx + '" cy="' + n(shY + 16) + '" r="3" fill="#8a8a92"/>';
  else if (kind === 'bandit') o += '<path d="M' + n(cx - X.sw * 0.8) + ' ' + n(shY + 2) + ' L' + n(cx + X.sw * 0.5) + ' 262" stroke="#2a1c10" stroke-width="5" opacity=".85"/><path d="M' + n(cx - nw - 6) + ' ' + n(shY - 3) + ' L' + cx + ' ' + n(shY + 22) + ' L' + n(cx + nw + 6) + ' ' + n(shY - 3) + '" stroke="' + dk(cl, 0.5) + '" stroke-width="2" fill="none"/><path d="M' + n(cx - 10) + ' ' + n(shY + 10) + ' l8 4 M' + n(cx + 10) + ' ' + n(shY + 10) + ' l-8 4" stroke="' + ac + '" stroke-width="1"/>';
  else if (kind === 'rags') o += '<rect x="' + (cx - 34) + '" y="' + n(shY + 16) + '" width="22" height="18" fill="#6a5a3a" stroke="#2a2218" stroke-dasharray="3 2"/><rect x="' + (cx + 8) + '" y="' + n(shY + 30) + '" width="26" height="20" fill="#3a4a3a" stroke="#2a2218" stroke-dasharray="3 2"/><path d="M' + (cx - 46) + ' 262 l8 -14 l7 12 l8 -12 l7 14" fill="none" stroke="#2a2218" stroke-width="1.5"/><path d="M' + n(cx - nw - 6) + ' ' + n(shY - 2) + ' q' + (nw + 6) + ' 12 ' + n(2 * nw + 12) + ' 0" stroke="#2a2218" stroke-width="2" fill="none"/>';
  else if (kind === 'mage') o += '<path d="M' + n(cx - nw - 8) + ' ' + n(shY - 3) + ' L' + cx + ' ' + n(shY + 36) + ' L' + n(cx + nw + 8) + ' ' + n(shY - 3) + '" stroke="' + ac + '" stroke-width="2" fill="none"/><g fill="' + ac + '" opacity=".8"><circle cx="' + (cx - 36) + '" cy="' + n(shY + 30) + '" r="1.8"/><circle cx="' + (cx + 38) + '" cy="' + n(shY + 40) + '" r="1.8"/><circle cx="' + (cx - 24) + '" cy="' + n(shY + 52) + '" r="1.4"/></g><rect x="' + (cx + 18) + '" y="' + n(shY + 24) + '" width="10" height="13" rx="2" fill="#1a1410" stroke="' + ac + '" stroke-width=".8"/>';
  else if (kind === 'scarf' || kind === 'villager') o += '<path d="M' + n(cx - nw - 5) + ' ' + n(shY - 3) + ' Q' + cx + ' ' + n(shY + 14) + ' ' + n(cx + nw + 5) + ' ' + n(shY - 3) + '" stroke="' + dk(cl, 0.45) + '" stroke-width="2" fill="' + dk(X.skin, 0.1) + '"/><path d="M' + (cx - 4) + ' ' + n(shY + 3) + ' l8 0 M' + (cx - 3) + ' ' + n(shY + 8) + ' l6 0" stroke="#d9d0b4" stroke-width="1"/>' + (kind === 'scarf' ? '<path d="M' + n(cx - X.sw * 0.7) + ' ' + n(shY + 10) + ' Q' + cx + ' ' + n(shY + 44) + ' ' + n(cx + X.sw * 0.7) + ' ' + n(shY + 10) + ' L' + n(cx + X.sw * 0.5) + ' ' + n(shY + 40) + ' Q' + cx + ' ' + n(shY + 64) + ' ' + n(cx - X.sw * 0.5) + ' ' + n(shY + 40) + ' Z" fill="' + lt(cl, 0.12) + '" opacity=".55"/>' : '');
  return o;
};
G.NP.head = function (kind, X, c) {
  var n = function (v) { return Math.round(v * 10) / 10; }, cx = X.cx, cy = X.cy, fw = X.fw, top = X.top, cl = X.cloth, ac = X.acc || '#c9a65a', dk = G.AP.dk, lt = G.AP.lt, P = X.P, o = '', xs = c.xs || [], hx = c.hx || {};
  if (kind === 'guard') o += '<defs><linearGradient id="' + P + 'hm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a5f68"/><stop offset=".45" stop-color="#b9bec6"/><stop offset="1" stop-color="#4a4e56"/></linearGradient></defs><path d="M' + n(cx - fw - 4) + ' ' + n(top + 24) + ' C' + n(cx - fw - 6) + ' ' + n(top - 16) + ' ' + n(cx + fw + 6) + ' ' + n(top - 16) + ' ' + n(cx + fw + 4) + ' ' + n(top + 24) + ' Z" fill="url(#' + P + 'hm)" stroke="#2a2d33"/><rect x="' + n(cx - fw - 6) + '" y="' + n(top + 18) + '" width="' + n(2 * fw + 12) + '" height="6" rx="2" fill="#6a6f78" stroke="#2a2d33"/><rect x="' + (cx - 2.5) + '" y="' + n(top + 24) + '" width="5" height="24" fill="#8a8f98" stroke="#2a2d33" stroke-width=".8"/><g fill="#d8dce2"><circle cx="' + n(cx - fw + 4) + '" cy="' + n(top + 21) + '" r="1.2"/><circle cx="' + n(cx + fw - 4) + '" cy="' + n(top + 21) + '" r="1.2"/></g>';
  else if (kind === 'inquisitor') o += '<ellipse cx="' + cx + '" cy="' + n(top + 8) + '" rx="' + n(fw + 28) + '" ry="8" fill="#141216" stroke="#050405"/><path d="M' + n(cx - fw + 3) + ' ' + n(top + 8) + ' L' + n(cx - fw + 6) + ' ' + n(top - 22) + ' Q' + cx + ' ' + n(top - 28) + ' ' + n(cx + fw - 6) + ' ' + n(top - 22) + ' L' + n(cx + fw - 3) + ' ' + n(top + 8) + ' Z" fill="#1a181c" stroke="#050405"/><rect x="' + n(cx - fw + 3) + '" y="' + n(top - 4) + '" width="' + n(2 * fw - 6) + '" height="7" fill="#6a1a1a"/><rect x="' + (cx - 4) + '" y="' + n(top - 4) + '" width="8" height="7" fill="#c9a65a"/>';
  else if (kind === 'merchant') o += '<path d="M' + n(cx - fw - 3) + ' ' + n(top + 16) + ' C' + n(cx - fw - 8) + ' ' + n(top - 14) + ' ' + n(cx + fw - 4) + ' ' + n(top - 20) + ' ' + n(cx + fw + 6) + ' ' + n(top + 10) + ' C' + n(cx + fw) + ' ' + n(top + 20) + ' ' + n(cx - fw) + ' ' + n(top + 22) + ' ' + n(cx - fw - 3) + ' ' + n(top + 16) + ' Z" fill="' + dk(cl, 0.05) + '" stroke="' + dk(cl, 0.55) + '"/><path d="M' + n(cx - fw) + ' ' + n(top + 15) + ' C' + n(cx - 6) + ' ' + n(top + 22) + ' ' + n(cx + 10) + ' ' + n(top + 20) + ' ' + n(cx + fw + 2) + ' ' + n(top + 12) + '" stroke="' + ac + '" stroke-width="2.4" fill="none"/><path d="M' + n(cx + fw - 2) + ' ' + n(top + 6) + ' q14 -16 22 -22 q-4 14 -14 24" fill="#e6dcc4" stroke="#8a7a5a" stroke-width=".7"/>';
  else if (kind === 'hunter' || kind === 'bandit') { var bc = kind === 'bandit' ? '#6a2a22' : cl; o += '<path d="M' + n(cx - fw - 3) + ' ' + n(top + 24) + ' C' + n(cx - fw - 4) + ' ' + n(top - 8) + ' ' + n(cx + fw + 4) + ' ' + n(top - 8) + ' ' + n(cx + fw + 3) + ' ' + n(top + 24) + ' C' + n(cx + fw - 6) + ' ' + n(top + 12) + ' ' + n(cx - fw + 6) + ' ' + n(top + 12) + ' ' + n(cx - fw - 3) + ' ' + n(top + 24) + ' Z" fill="' + dk(bc, 0.1) + '" stroke="' + dk(bc, 0.5) + '"/>' + (kind === 'bandit' ? '<path d="M' + n(cx + fw + 2) + ' ' + n(top + 20) + ' l12 6 l-2 8 l-8 -6 M' + n(cx + fw + 2) + ' ' + n(top + 20) + ' l10 -2 l2 8" fill="' + dk(bc, 0.1) + '" stroke="' + dk(bc, 0.5) + '"/>' : '<path d="M' + n(cx + fw - 4) + ' ' + n(top + 6) + ' q12 -22 20 -26 q-2 14 -12 28" fill="#4a7a4a" stroke="#2a4a2a" stroke-width=".7"/>'); }
  else if (kind === 'thief') o += '<path fill-rule="evenodd" d="M' + n(cx - fw - 22) + ' ' + n(top + 90) + ' C' + n(cx - fw - 30) + ' ' + n(top + 10) + ' ' + n(cx - fw - 10) + ' ' + n(top - 26) + ' ' + cx + ' ' + n(top - 26) + ' C' + n(cx + fw + 10) + ' ' + n(top - 26) + ' ' + n(cx + fw + 30) + ' ' + n(top + 10) + ' ' + n(cx + fw + 22) + ' ' + n(top + 90) + ' L' + n(cx + fw + 4) + ' ' + n(top + 76) + ' C' + n(cx + fw + 2) + ' ' + n(top + 24) + ' ' + n(cx + fw - 4) + ' ' + n(top - 2) + ' ' + cx + ' ' + n(top - 4) + ' C' + n(cx - fw + 4) + ' ' + n(top - 2) + ' ' + n(cx - fw - 2) + ' ' + n(top + 24) + ' ' + n(cx - fw - 4) + ' ' + n(top + 76) + ' Z" fill="' + dk(cl, 0.15) + '" stroke="#0e1114"/><path d="M' + n(cx - fw - 4) + ' ' + n(top + 30) + ' C' + n(cx - fw - 2) + ' ' + n(top + 6) + ' ' + n(cx - 8) + ' ' + n(top - 4) + ' ' + cx + ' ' + n(top - 4) + ' C' + n(cx + 8) + ' ' + n(top - 4) + ' ' + n(cx + fw + 2) + ' ' + n(top + 6) + ' ' + n(cx + fw + 4) + ' ' + n(top + 30) + ' C' + n(cx + fw - 2) + ' ' + n(top + 6) + ' ' + n(cx - fw + 2) + ' ' + n(top + 6) + ' ' + n(cx - fw - 4) + ' ' + n(top + 30) + ' Z" fill="#000" opacity=".35"/>';
  else if (kind === 'scarf') o += '<path d="M' + n(cx - fw - 5) + ' ' + n(cy - 6) + ' C' + n(cx - fw - 10) + ' ' + n(top - 10) + ' ' + n(cx + fw + 10) + ' ' + n(top - 10) + ' ' + n(cx + fw + 5) + ' ' + n(cy - 6) + ' C' + n(cx + fw - 2) + ' ' + n(top + 14) + ' ' + n(cx - fw + 2) + ' ' + n(top + 14) + ' ' + n(cx - fw - 5) + ' ' + n(cy - 6) + ' Z" fill="' + lt(cl, 0.1) + '" stroke="' + dk(cl, 0.5) + '"/><g fill="' + dk(cl, 0.45) + '" opacity=".6"><circle cx="' + n(cx - 14) + '" cy="' + n(top + 2) + '" r="1.6"/><circle cx="' + n(cx + 6) + '" cy="' + n(top - 2) + '" r="1.6"/><circle cx="' + n(cx + 22) + '" cy="' + n(top + 6) + '" r="1.6"/><circle cx="' + n(cx - 28) + '" cy="' + n(top + 10) + '" r="1.6"/></g><ellipse cx="' + n(cx + fw + 2) + '" cy="' + n(cy - 2) + '" rx="6" ry="5" fill="' + dk(cl, 0.1) + '" stroke="' + dk(cl, 0.5) + '"/>';
  else if (kind === 'king') o += '<path d="M' + n(cx - fw + 2) + ' ' + n(top + 12) + ' L' + n(cx - fw + 2) + ' ' + n(top - 10) + ' L' + n(cx - fw / 2) + ' ' + n(top - 1) + ' L' + cx + ' ' + n(top - 16) + ' L' + n(cx + fw / 2) + ' ' + n(top - 1) + ' L' + n(cx + fw - 2) + ' ' + n(top - 10) + ' L' + n(cx + fw - 2) + ' ' + n(top + 12) + ' Z" fill="' + (/ворон/i.test(c.name || '') ? '#4a4e56' : '#d9b24a') + '" stroke="#5a4210"/><circle cx="' + cx + '" cy="' + n(top + 4) + '" r="2.6" fill="#a82a3a"/><circle cx="' + n(cx - fw / 2) + '" cy="' + n(top + 6) + '" r="1.8" fill="#2a6a8a"/><circle cx="' + n(cx + fw / 2) + '" cy="' + n(top + 6) + '" r="1.8" fill="#2a6a8a"/>';
  else if (kind === 'noble' && X.fem) o += '<path d="M' + n(cx - fw + 4) + ' ' + n(top + 14) + ' Q' + cx + ' ' + n(top + 2) + ' ' + n(cx + fw - 4) + ' ' + n(top + 14) + '" stroke="' + ac + '" stroke-width="2.6" fill="none"/><path d="M' + cx + ' ' + n(top + 7) + ' l-3 -5 l3 -5 l3 5 z" fill="#a82a3a" stroke="' + ac + '" stroke-width=".8"/>';
  else if (kind === 'ferry') o += '<path d="M' + n(cx - fw - 2) + ' ' + n(top + 20) + ' C' + n(cx - fw - 2) + ' ' + n(top - 14) + ' ' + n(cx + fw + 2) + ' ' + n(top - 14) + ' ' + n(cx + fw + 2) + ' ' + n(top + 20) + ' Z" fill="' + dk(cl, 0.15) + '" stroke="' + dk(cl, 0.55) + '"/><rect x="' + n(cx - fw - 3) + '" y="' + n(top + 15) + '" width="' + n(2 * fw + 6) + '" height="8" rx="3" fill="' + lt(cl, 0.15) + '" stroke="' + dk(cl, 0.5) + '"/><circle cx="' + cx + '" cy="' + n(top - 10) + '" r="4" fill="' + ac + '"/>';
  else if (kind === 'smith') o += '<path d="M' + n(cx - fw - 1) + ' ' + n(top + 16) + ' Q' + cx + ' ' + n(top + 8) + ' ' + n(cx + fw + 1) + ' ' + n(top + 16) + ' L' + n(cx + fw + 1) + ' ' + n(top + 24) + ' Q' + cx + ' ' + n(top + 16) + ' ' + n(cx - fw - 1) + ' ' + n(top + 24) + ' Z" fill="#8a3a2a" stroke="#4a1a10"/>';
  else if (kind === 'mage' && !hx.ghost && X.fw && (c.look && c.look.hairLen === 'short')) o += '<path d="M' + n(cx - fw - 2) + ' ' + n(top + 18) + ' C' + n(cx - fw - 2) + ' ' + n(top - 8) + ' ' + n(cx + fw + 2) + ' ' + n(top - 8) + ' ' + n(cx + fw + 2) + ' ' + n(top + 18) + ' C' + n(cx + fw - 4) + ' ' + n(top + 10) + ' ' + n(cx - fw + 4) + ' ' + n(top + 10) + ' ' + n(cx - fw - 2) + ' ' + n(top + 18) + ' Z" fill="' + dk(cl, 0.1) + '" stroke="' + dk(cl, 0.5) + '"/>';
  // facial extras
  if (xs.indexOf('soot') >= 0) o += '<g fill="#1a1410" opacity=".35"><ellipse cx="' + n(cx - fw * 0.5) + '" cy="' + n(cy + 14) + '" rx="6" ry="3"/><ellipse cx="' + n(cx + fw * 0.35) + '" cy="' + n(cy + 28) + '" rx="5" ry="2.4"/><ellipse cx="' + n(cx + 4) + '" cy="' + n(top + 24) + '" rx="7" ry="2.4"/></g>';
  if (xs.indexOf('glasses') >= 0) o += '<g fill="none" stroke="#2a2218" stroke-width="1.3"><circle cx="' + n(cx - X.ex) + '" cy="' + n(X.ey) + '" r="8"/><circle cx="' + n(cx + X.ex) + '" cy="' + n(X.ey) + '" r="8"/><path d="M' + n(cx - X.ex + 8) + ' ' + n(X.ey) + ' q' + n(X.ex - 8) + ' -4 ' + n(2 * X.ex - 16) + ' 0 M' + n(cx - X.ex - 8) + ' ' + n(X.ey) + ' l-8 -2 M' + n(cx + X.ex + 8) + ' ' + n(X.ey) + ' l8 -2"/></g><circle cx="' + n(cx - X.ex - 2) + '" cy="' + n(X.ey - 3) + '" r="2" fill="#fff" opacity=".35"/>';
  if (xs.indexOf('patch') >= 0) o += '<path d="M' + n(cx - fw) + ' ' + n(X.ey - 16) + ' L' + n(cx + X.ex + 9) + ' ' + n(X.ey - 6) + ' M' + n(cx + fw) + ' ' + n(X.ey - 24) + ' L' + n(cx + X.ex + 4) + ' ' + n(X.ey - 8) + '" stroke="#16120e" stroke-width="1.6" fill="none"/><ellipse cx="' + n(cx + X.ex) + '" cy="' + n(X.ey) + '" rx="8.5" ry="7" fill="#16120e" stroke="#000"/>';
  if (hx.ghost) o += '<g><circle cx="' + n(cx - X.ex) + '" cy="' + n(X.ey) + '" r="4.5" fill="#bff3ff" opacity=".55" filter="url(#' + P + 'bl)"/><circle cx="' + n(cx + X.ex) + '" cy="' + n(X.ey) + '" r="4.5" fill="#bff3ff" opacity=".55" filter="url(#' + P + 'bl)"/></g><rect width="200" height="260" rx="12" fill="#7fd8ff" opacity=".1"/>';
  return o;
};

// a4zzzzzz_npcreg: v0.5.8 «Знакомые»: one list of everybody the hero has met (world NPCs, the master's cast registry, minor names) with a stable portrait each.
G.NP.REG_ROLE = /^(марта|хедвиг)$/;
G.NP.markMet = function (st, name, role) { if (!st || !name) return false; st.npcMet = st.npcMet || {}; var al = G.NP.alias(name); if (role) { st.npcMeta = st.npcMeta || {}; if (!st.npcMeta[al]) st.npcMeta[al] = { name: name, role: role }; } if (st.npcMet[al] === undefined) { st.npcMet[al] = st.turn || 0; return true; } return false; };
G.NP.worldBy = function (name) { var al = G.NP.alias(name), out = null; Object.keys(G.W.npcs).forEach(function (k) { if (!out && (G.W.npcs[k].name === name || G.NP.alias(G.W.npcs[k].name) === al)) out = { id: k, n: G.W.npcs[k] }; }); return out; };
// everybody the hero knows: [{alias, name, role, look, att, rel, bond, facts[], venue, last}]
G.NP.known = function (st) {
  var map = {}, order = [], put = function (o) { var al = G.NP.alias(o.name), e = map[al]; if (!e) { e = map[al] = { alias: al, name: o.name, role: '', look: '', att: '', rel: 0, bond: 0, facts: [], venue: '', last: 0 }; order.push(al); }
    ['role', 'look', 'att', 'venue'].forEach(function (k) { if (o[k] && !e[k]) e[k] = o[k]; }); if (o.rel) e.rel = o.rel; if (o.bond) e.bond = o.bond; (o.facts || []).forEach(function (f) { if (e.facts.indexOf(f) < 0) e.facts.push(f); }); if ((o.last || 0) > e.last) e.last = o.last; if (o.name.length > e.name.length && !G.NP.worldBy(e.name)) e.name = o.name; };
  Object.keys(st.npcRel || {}).forEach(function (k) { var n = G.W.npcs[k]; if (n) put({ name: n.name, role: n.role, rel: st.npcRel[k], bond: (st.bond || {})[k] || 0, facts: st.npcNotes && st.npcNotes[k] ? [st.npcNotes[k]] : [], last: 1 }); });
  Object.keys(st.bond || {}).forEach(function (k) { var n = G.W.npcs[k]; if (n) put({ name: n.name, role: n.role, bond: st.bond[k], last: 1 }); });
  Object.keys(st.npcMet || {}).forEach(function (al) { var w = G.NP.worldBy(al) || Object.keys(G.W.npcs).map(function (k) { return { id: k, n: G.W.npcs[k] }; }).filter(function (x) { return G.NP.alias(x.n.name) === al; })[0]; if (w) put({ name: w.n.name, role: w.n.role, last: st.npcMet[al] }); });
  Object.keys(st.npcMeta || {}).forEach(function (al) { var m = st.npcMeta[al]; put({ name: m.name, role: m.role, last: (st.npcMet || {})[al] || 0 }); });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (c.seed && (!st.npcMet || st.npcMet[G.NP.alias(c.name)] === undefined) && !(c.last > c.first)) return; var w = G.NP.worldBy(c.name); put({ name: w ? w.n.name : c.name, role: w ? w.n.role : c.role, look: c.look, att: c.att, facts: c.facts || [], venue: c.venue ? ((G.CT.venueId(st, c.venue) || {}).name || '') : '', last: c.last || 0 }); });
  Object.keys(st.minor || {}).forEach(function (k) { var m = st.minor[k]; put({ name: k, role: m.note || '', rel: m.rel || 0, bond: m.bond || 0, last: 0, age: m.age }); });
  return order.map(function (al) { return map[al]; }).sort(function (a, b) { return b.last - a.last; });
};
// the master's lines name somebody new -> remember, and add a small «знакомство» card to the story (once per person)
G.NP.scan = function (st, v, prose) {
  if (!st || !v) return; var names = [];
  (v.apply || []).forEach(function (x) { if (x.k === 'npc' && G.W.npcs[x.id]) names.push(G.W.npcs[x.id].name); if (x.k === 'minor' && x.name) names.push(x.name); });
  (v.cast || []).forEach(function (c) { if (c.name) names.push(c.name); });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k], f = String(c.name).split(/\s+/)[0]; if (f.length >= 3) { var stem = f.length > 4 ? f.slice(0, f.length - 1) : f; if (prose.indexOf(stem) >= 0 && new RegExp('(^|[^А-Яа-яё])' + stem.replace(/[.*+?^$()|\[\]\\]/g, '\\$&') + '[а-яё]{0,2}(?![а-яё])').test(prose)) names.push(c.name); } });
  var made = 0; names.forEach(function (nm) { if (made >= 2) return; if (!G.NP.markMet(st, nm)) return;
    var kn = G.NP.known(st).filter(function (e) { return e.alias === G.NP.alias(nm); })[0], who = kn || { name: nm, role: '' }; var p = G.NP.get(st, { name: who.name, role: who.role, look: who.look });
    if (p.none) return; made++; st.log.push({ t: 'npc', alias: G.NP.alias(nm), name: who.name, role: who.role || '' }); });
};

// a5_protocol: robust parsing of DM tags + validation/clamping + application to state.
G.P = {};
G.P.TAGS = { GIVE: 'GIVE', 'ОТДАТЬ': 'GIVE', 'ПЕРЕДАТЬ': 'GIVE', VENUE: 'VENUE', 'ЗАВЕДЕНИЕ': 'VENUE', MAP: 'MAP', 'КАРТА': 'MAP', SHOP: 'SHOP', TRADE: 'SHOP', 'ТОРГОВЛЯ': 'SHOP', 'ЛАВКА': 'SHOP', CHECK: 'CHECK', 'ПРОВЕРКА': 'CHECK', SAVE: 'SAVE', 'СПАСБРОСОК': 'SAVE', COMBAT: 'COMBAT', 'БОЙ': 'COMBAT', ATTACK: 'COMBAT', 'АТАКА': 'COMBAT',
  DAMAGE: 'DAMAGE', 'УРОН': 'DAMAGE', HEAL: 'HEAL', 'ЛЕЧЕНИЕ': 'HEAL', ITEM: 'ITEM', 'ПРЕДМЕТ': 'ITEM', GOLD: 'GOLD', 'ЗОЛОТО': 'GOLD', XP: 'XP', 'ОПЫТ': 'XP',
  FLAG: 'FLAG', 'ФЛАГ': 'FLAG', NPC: 'NPC', 'НПС': 'NPC', 'НИП': 'NPC', QUEST: 'QUEST', 'КВЕСТ': 'QUEST', 'ЗАДАНИЕ': 'QUEST', SCENE: 'SCENE', 'СЦЕНА': 'SCENE',
  MILESTONE: 'MILESTONE', 'ВЕХА': 'MILESTONE', SUMMARY: 'SUMMARY', 'ЛЕТОПИСЬ': 'SUMMARY', CONDITION: 'CONDITION', 'СОСТОЯНИЕ': 'CONDITION', REST: 'REST', 'ОТДЫХ': 'REST', ACTIONS: 'ACTIONS', 'ДЕЙСТВИЯ': 'ACTIONS',
  NOTES: 'NOTES', 'ЗАМЕТКИ': 'NOTES', NOTE: 'NOTES', END: 'END', 'КОНЕЦ': 'END', ROLL: 'CHECK', 'БРОСОК': 'CHECK', BOND: 'BOND', 'БЛИЗОСТЬ': 'BOND', INTIMATE: 'INTIMATE', 'НОЧЬ': 'INTIMATE', ALIGN: 'ALIGN', ALIGNMENT: 'ALIGN', 'МИРОВОЗЗРЕНИЕ': 'ALIGN', POWER: 'POWER', 'ВЛАСТЬ': 'POWER', TITLE: 'TITLE', 'ТИТУЛ': 'TITLE', TERRITORY: 'TERRITORY', LAND: 'TERRITORY', 'ЗЕМЛЯ': 'TERRITORY', ORG: 'ORG', 'ОРГАНИЗАЦИЯ': 'ORG', AMBITION: 'AMBITION', GOAL: 'AMBITION', 'ЦЕЛЬ': 'AMBITION', WORSHIP: 'WORSHIP', 'ВЕРУЮЩИЕ': 'WORSHIP', ASCEND: 'ASCEND', 'ВОЗНЕСЕНИЕ': 'ASCEND', DOMAIN: 'DOMAIN', 'ДОМЕН': 'DOMAIN', MIRACLE: 'MIRACLE', 'ЧУДО': 'MIRACLE', OATH: 'OATH', 'КЛЯТВА': 'OATH', REP: 'REP', 'РЕПУТАЦИЯ': 'REP' };
G.P.BLOCKING = { CHECK: 1, SAVE: 1, COMBAT: 1 };
// split raw text into prose + tags. Tolerates: lowercase, Russian names, ':' after tag, «» quotes, unclosed final tag, JSON lines {"tag":..}
G.P.BRANCH_RE = /\[\s*(SUCCESS|УСПЕХ|FAIL(?:URE)?|ПРОВАЛ)\s*\]([\s\S]*?)(?:\[\s*\/\s*(?:SUCCESS|УСПЕХ|FAIL(?:URE)?|ПРОВАЛ)\s*\]|(?=\[\s*(?:SUCCESS|УСПЕХ|FAIL(?:URE)?|ПРОВАЛ)\s*\])|$)/gi;
// full parse: main text + optional [SUCCESS]/[FAIL] branches (one model call per turn: both outcomes are written up front)
G.P.parse = function (raw) {
  var text = String(raw || '').replace(/\r/g, ''), br = {};
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/<thought>[\s\S]*?<\/thought>/gi, '').replace(/<(think|thought)>[\s\S]*$/i, '');
  text = text.replace(/\[\s*(SUMMARY|ЛЕТОПИСЬ|NOTES|ЗАМЕТКИ|NOTE)\s*\]([\s\S]*?)(?:\[\s*\/\s*(?:SUMMARY|ЛЕТОПИСЬ|NOTES|ЗАМЕТКИ|NOTE)\s*\]|(?=\[\s*(?:SUCCESS|УСПЕХ|FAIL|ПРОВАЛ|SUMMARY|NOTES)\s*\])|$)/gi, function (all, t, body) { return '[' + t + ' ' + body.replace(/[\[\]]/g, ' ').replace(/\s+/g, ' ').trim() + ']'; });
  text = text.replace(G.P.BRANCH_RE, function (all, kind, body) { var k = /^(SUCCESS|УСПЕХ)$/i.test(kind) ? 'ok' : 'fail'; if (!br[k]) br[k] = G.P._core(body); return ''; });
  var out = G.P._core(text); if (br.ok || br.fail) out.branches = br; return out;
};
// v0.5.4: leftovers of protocol tags the bracket regex cannot parse: an unterminated tag before the next «[», tags with nested brackets, «(NOTES: …)» / «NOTES: …» lines
G.P.tagNames = function () { if (!G.P._tn) G.P._tn = Object.keys(G.P.TAGS).filter(function (k) { return k.length >= 2; }).join('|'); return G.P._tn; };
G.P.stripTagJunk = function (t) {
  var names = G.P.tagNames();
  t = t.replace(new RegExp('\\[\\s*(?:' + names + ')(?![A-Za-zА-Яа-яЁё_])[^\\n]*', 'gi'), '');
  t = t.replace(/^[ \t]*[(*_]*\s*(?:NOTES|ЗАМЕТКИ|ACTIONS|ДЕЙСТВИЯ|ВАРИАНТЫ|ВАРИАНТЫ ОТВЕТА)\s*[:：][^\n]*$/gim, '').replace(/^[ \t]*\((?:NOTES|ACTIONS|ЗАМЕТКИ)(?![A-Za-zА-Яа-яЁё_])[^\n]*\)[ \t]*$/gim, '');
  return t;
};
G.P._core = function (raw) {
  var text = String(raw || '').replace(/\r/g, ''), tags = [], prose = '';
  text = text.replace(/^\s*(Мастер|DM|ДМ)\s*:\s*/i, '');
  var re = /\[\s*([A-Za-zА-Яа-яЁё_]+)\s*:?\s*([^\[\]]*)\]|\[\s*([A-Za-zА-Яа-яЁё_]+)\s*:?\s*([^\[\]]*)$/g, last = 0, m;
  while ((m = re.exec(text))) {
    var name = (m[1] || m[3] || '').toUpperCase().replace(/Ё/g, 'Е'), body = (m[2] !== undefined ? m[2] : m[4]) || '', tag = G.P.TAGS[name];
    if (!tag) continue; // unknown bracket — keep as prose for now, cleaned later
    prose += text.slice(last, m.index); last = m.index + m[0].length;
    tags.push({ tag: tag, body: body.trim(), args: G.P.args(body), raw: m[0] });
  }
  prose += text.slice(last);
  // JSON lines
  prose = prose.replace(/^\s*\{[^\n]*"(tag|tool)"\s*:[^\n]*\}\s*$/gm, function (line) { try { var o = JSON.parse(line); var t = G.P.TAGS[String(o.tag || o.tool || '').toUpperCase()]; if (t) { var a = {}; Object.keys(o).forEach(function (k) { if (k !== 'tag' && k !== 'tool') a[k] = String(o[k]); }); a._pos = []; tags.push({ tag: t, body: '', args: a, raw: line }); return ''; } } catch (e) {} return line; });
  // markdown fences / leftover tag-like junk / headings
  prose = G.P.stripTagJunk(prose);
  prose = prose.replace(/\[[^\]\n]{0,160}\]/g, function (s) { return /^\[(\d+|…|\.\.\.)\]$/.test(s) ? s : ''; }).replace(/\x60{3}[a-z]*\n?/gi, '').replace(/^#+\s*/gm, '').replace(/\*\*/g, '');
  prose = prose.replace(/\[[^\]\n]{0,30}$/, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  prose = G.P.stripRecap(prose);
  return { prose: prose, tags: tags };
};
// v0.5.7: the master's internal recap / notes must never reach the screen (third-person «Герой …» summaries, «Часы мора», «Угроза:»)
G.P.RECAP_LINE = /(часы мора\s*[:：]?\s*\d|^\s*[*_(]*\s*(угроз[аы]|итог|сводка|состояние мира|статус|летопись|резюме|заметки мастера|summary|recap|notes)\s*[:：])/i;
G.P.RECAP_PARA = /^\s*[*_(]*\s*(герой|героиня|персонаж|игрок|протагонист)\s+(?![,—-])/i;
G.P.stripRecap = function (text) {
  var t = String(text || ''); if (!t) return t; var paras = t.split(/\n/), kept = [], cut = 0;
  paras.forEach(function (p) { if (G.P.RECAP_LINE.test(p) || G.P.RECAP_PARA.test(p)) { cut++; return; } kept.push(p); });
  if (!cut) return t; var out = kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (out.length < 20) out = paras.filter(function (p) { return !G.P.RECAP_LINE.test(p); }).join('\n').trim();
  G.P.recapCut = (G.P.recapCut || 0) + cut; return out;
};
G.P.args = function (body) {
  var a = { _pos: [] }, re = /([A-Za-zА-Яа-яЁё_]+)\s*=\s*("([^"]*)"|«([^»]*)»|'([^']*)'|([^\s,;]+))|("([^"]*)"|«([^»]*)»)|([+\-])("([^"]*)"|«([^»]*)»)|([^\s,;=]+)/g, m;
  var b = String(body || '').replace(/[“”„‟]/g, '"');
  if (/\|/.test(b) && !/=/.test(b.split('|')[0])) { a._list = b.split('|').map(function (s) { return s.trim().replace(/^["«']|["»']$/g, ''); }).filter(Boolean); }
  while ((m = re.exec(b))) {
    if (m[1]) a[m[1].toLowerCase()] = (m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : m[5] !== undefined ? m[5] : m[6]);
    else if (m[7]) a._pos.push(m[8] !== undefined ? m[8] : m[9]);
    else if (m[10]) a._pos.push(m[10] + (m[12] !== undefined ? m[12] : m[13]));
    else if (m[14]) a._pos.push(m[14]);
  }
  return a;
};
G.P.norm = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[\s_\-.()]/g, ''); };
G.P.skill = function (s) {
  var n = G.P.norm(s); if (!n) return null; if (G.R.SKILLS[n]) return n; if (G.R.SKILL_ALIAS[n]) return G.R.SKILL_ALIAS[n];
  var keys = Object.keys(G.R.SKILL_ALIAS); for (var i = 0; i < keys.length; i++) if (keys[i].length >= 4 && (n.indexOf(keys[i].slice(0, 5)) === 0 || keys[i].indexOf(n.slice(0, 5)) === 0)) return G.R.SKILL_ALIAS[keys[i]];
  return null;
};
G.P.abil = function (s) { var n = G.P.norm(s); if (G.R.ABIL_ALIAS[n]) return G.R.ABIL_ALIAS[n]; var k = Object.keys(G.R.ABIL_ALIAS); for (var i = 0; i < k.length; i++) if (k[i].length >= 3 && n.indexOf(k[i].slice(0, 3)) === 0) return G.R.ABIL_ALIAS[k[i]]; return null; };
G.P.monster = function (s) {
  var n = G.P.norm(s); if (Object.prototype.hasOwnProperty.call(G.R.MONSTERS, s)) return s; var keys = Object.keys(G.R.MONSTERS);
  for (var i = 0; i < keys.length; i++) if (G.P.norm(keys[i]) === n) return keys[i];
  for (i = 0; i < keys.length; i++) { var nm = G.P.norm(G.R.MONSTERS[keys[i]].name); if (n.length >= 4 && (nm.indexOf(n) >= 0 || n.indexOf(nm.slice(0, 6)) >= 0)) return keys[i]; }
  var map = { 'зомби': 'zombie', 'мертвец': 'zombie', 'мертвяк': 'zombie', 'скелет': 'skeleton', 'сектант': 'cultist', 'культист': 'cultist', 'бандит': 'bandit', 'разбойник': 'bandit', 'мародер': 'bandit', 'стражник': 'guard', 'стража': 'guard', 'наемник': 'veteran', 'волк': 'wolf', 'крыса': 'rat', 'крысы': 'rat_swarm', 'гуль': 'ghoul', 'упырь': 'ghoul', 'тень': 'shadow', 'призрак': 'specter', 'пес': 'mastiff', 'собака': 'mastiff', 'громила': 'thug', 'головорез': 'thug', 'рыцарь': 'plague_knight', 'огр': 'ogre', 'бичующийся': 'flagellant', 'фанатик': 'fanatic', 'дракон': 'ogre', 'зверь': 'dire_wolf' };
  var mk = Object.keys(map); for (i = 0; i < mk.length; i++) if (n.indexOf(mk[i]) >= 0) return map[mk[i]];
  return null;
};
G.P.item = function (s) {
  var n = G.P.norm(s); if (G.R.ITEMS[s]) return s; var keys = Object.keys(G.R.ITEMS);
  for (var i = 0; i < keys.length; i++) if (G.P.norm(keys[i]) === n || G.P.norm(G.R.ITEMS[keys[i]].name) === n) return keys[i];
  for (i = 0; i < keys.length; i++) { var nm = G.P.norm(G.R.ITEMS[keys[i]].name); if (n.length >= 5 && (nm.indexOf(n) === 0 || n.indexOf(nm) === 0)) return keys[i]; }
  return null;
};
G.P.int = function (v, def) { var m = String(v == null ? '' : v).match(/[+-]?\d+/); return m ? parseInt(m[0], 10) : def; };
G.P.xpBudget = function (lvl) { return [0, 100, 250, 450, 700, 1100, 1400, 1700, 2100, 2400, 2800, 3600, 4500, 5100, 5700, 6400, 7200, 8800, 9500, 10900, 12700][lvl] || 250; };
G.P.diceCap = function (expr, maxAvg) { var p = G.parseDice(expr); if (!p) return null; var avg = p.n * (p.sides + 1) / 2 + p.mod; while (avg > maxAvg && p.n > 1) { p.n--; avg = p.n * (p.sides + 1) / 2 + p.mod; } if (avg > maxAvg) { p.mod = Math.min(p.mod, 0); } return (p.n ? p.n + 'd' + p.sides : '') + (p.mod ? G.sgn(p.mod) : '') || '1'; };
// validate tags against state; returns {effects:[...], block: tag|null, notes, actions, rejected:[reasons]}
G.P.pend = function (out, k, f) { return out.apply.filter(function (x) { return x.k === k; }).reduce(function (a, x) { return a + (f ? (x[f] || 0) : 1); }, 0); };
G.P.validate = function (st, tags) {
  var c = st.pc, out = { apply: [], block: null, actions: null, notes: null, rejected: [], end: null }, gold = 0, xp = 0, lvl = c.lvl;
  tags.forEach(function (t) {
    var a = t.args, p0 = a._pos[0] || '';
    switch (t.tag) {
      case 'SHOP': { out.shop = { npc: String(a.npc || a.name || a.merchant || a.who || p0 || '').slice(0, 40), kind: String(a.kind || a.type || '').slice(0, 20) }; break; }
      case 'CHECK': {
        if (out.block) { out.rejected.push('лишний бросок проигнорирован'); break; }
        var sk = G.P.skill(a.skill || a.навык || p0), ab = sk ? null : G.P.abil(a.ability || a.abil || a.стат || a.характеристика || p0);
        if (!sk && !ab) { sk = 'perception'; out.rejected.push('неизвестный навык → Внимательность'); }
        var dc = G.clamp(G.P.int(a.dc || a.сл || a._pos[1], 12), 5, 25), adv = /^(adv|преим|advantage|\+)/i.test(a.adv || a.mode || '') ? 1 : /^(dis|помех|disadv|-)/i.test(a.adv || a.mode || '') ? -1 : 0;
        out.block = { tag: 'CHECK', skill: sk, abil: ab, dc: dc, adv: adv, why: (a.why || a.reason || a.цель || '').slice(0, 80) }; break; }
      case 'SAVE': {
        if (out.block) { out.rejected.push('лишний бросок проигнорирован'); break; }
        var ab2 = G.P.abil(a.ability || a.abil || p0) || 'con', dc2 = G.clamp(G.P.int(a.dc || a.сл || a._pos[1], 12), 8, 20);
        var dmg = a.dmg || a.damage || a.урон; dmg = dmg ? G.P.diceCap(dmg, lvl <= 2 ? 10 : 18) : null;
        out.block = { tag: 'SAVE', abil: ab2, dc: dc2, dmg: dmg, type: (a.type || a.тип || '').slice(0, 20), half: !/^(no|нет|0|false)/i.test(a.half || ''), cond: G.R.CONDITIONS[a.cond || a.fail || ''] ? (a.cond || a.fail) : null, vs: a.vs || null, why: (a.why || '').slice(0, 80) }; break; }
      case 'COMBAT': {
        if (out.block) { out.rejected.push('лишний бой проигнорирован'); break; }
        var list = (a.enemies || a.враги || a.enemy || a._list && a._list.join(',') || a._pos.join(',')).split(/[,;|]+/), keys = [];
        list.forEach(function (s) { s = s.trim(); if (!s) return; var mm = s.match(/^(.+?)\s*[*x×]\s*(\d)$/i) || s.match(/^(\d)\s*[*x×]?\s*(.+)$/); var name = s, cnt = 1; if (mm) { if (/^\d$/.test(mm[1])) { cnt = +mm[1]; name = mm[2]; } else { name = mm[1]; cnt = +mm[2]; } } var k = G.P.monster(name); if (!k) { out.rejected.push('неизвестный враг «' + name + '» → заменён'); k = 'bandit'; } for (var i = 0; i < Math.min(cnt, 4); i++) keys.push(k); });
        var ms = G.W.currentMilestone(st); keys = keys.filter(function (k) { if (G.R.MONSTERS[k].boss && !(ms.boss === k || st.milestones.m4_truth)) { out.rejected.push('босс ещё не доступен'); return false; } return true; });
        var budget = G.P.xpBudget(lvl), sum = 0, kept = [];
        keys.sort(function (x, y) { return (G.R.MONSTERS[y].boss ? 1 : 0) - (G.R.MONSTERS[x].boss ? 1 : 0); }).forEach(function (k) { var m = G.R.MONSTERS[k]; if (m.boss || sum + m.xp <= budget || !kept.length) { kept.push(k); sum += m.boss ? 0 : m.xp; } else out.rejected.push('слишком много врагов для уровня — лишние убраны'); });
        // v0.5.4: the first enemy was always kept, so a level-1 hero could meet a CR 2 chieftain (450 XP vs budget 100). A non-boss that alone is over twice the budget is swapped for the strongest non-boss within that cap.
        if (kept.length && !G.R.MONSTERS[kept[0]].boss && G.R.MONSTERS[kept[0]].xp > Math.max(2 * budget, 50)) { var cap = Math.max(2 * budget, 50), alt = Object.keys(G.R.MONSTERS).filter(function (k) { var m = G.R.MONSTERS[k]; return !m.boss && m.xp <= cap; }).sort(function (x, y) { return G.R.MONSTERS[y].xp - G.R.MONSTERS[x].xp; })[0] || 'bandit'; out.rejected.push('враг слишком силён для уровня — заменён'); kept[0] = alt; }
        if (!kept.length) kept = ['bandit'];
        out.block = { tag: 'COMBAT', enemies: kept.slice(0, 6), ambush: /^(yes|да|1|true|player|игрок)/i.test(a.ambush || a.засада || ''), dist: ({ melee: 0, 'вплотную': 0, close: 1, 'близко': 1, far: 2, 'далеко': 2, veryfar: 3 })[String(a.dist || a.дистанция || '').toLowerCase()], why: (a.why || '').slice(0, 80) }; break; }
      case 'DAMAGE': { var d = G.P.diceCap(a.dice || a.dmg || p0 || '1d4', lvl <= 2 ? 9 : 16); if (d) out.apply.push({ k: 'damage', dice: d, type: (a.type || a.тип || a._pos[1] || '').slice(0, 20) }); break; }
      case 'HEAL': { var h = G.P.diceCap(a.dice || p0 || '1d4', 9 + lvl); if (h) out.apply.push({ k: 'heal', dice: h }); break; }
      case 'ITEM': {
        var body0 = t.body.trim(), raw = (a.id || a.item || (/=/.test(body0) ? p0 : body0) || a.name || '').trim(), sign = /^-/.test(raw) || /^(remove|lose|minus|убрать)/i.test(a.op || '') ? -1 : 1; raw = raw.replace(/^[+-]\s*/, '').replace(/^["«']|["»']$/g, '').trim();
        var name = a.name || a.название || (raw && !G.P.item(raw) ? raw : ''); var id = G.P.item(raw) || (name ? G.P.item(name) : null), qty = G.clamp(G.P.int(a.qty || a.n || a._pos[1], 1), 1, 3);
        if (sign < 0) { out.apply.push({ k: 'item-', id: id, name: name || raw }); break; }
        var stolen = /^(1|yes|да|true)$/i.test(a.stolen || a.краденое || ''), bn = G.clamp(G.P.int(a.bonus || a.бонус || a.plus, 0), 0, 3);
        if (bn > 0) { // v0.5.6: magic instance of a base weapon/armour/shield, bonus clamped by level and the rarity quotas
          var bid = (id && ['weapon', 'armor', 'shield'].indexOf(G.R.ITEMS[id].kind) >= 0) ? id : G.IS.baseFor(name || raw);
          if (bid) { var mb = G.IS.maxBonus(lvl); if (bn > mb) { out.rejected.push('бонус предмета урезан по уровню до +' + mb); bn = mb; }
            if (bn >= 2 && (lvl < 5 || (st.rareGiven || 0) >= Math.floor(lvl / 4))) { bn = 1; out.rejected.push('редкий предмет не положен — +1'); }
            if (bn === 1 && (lvl < 2 || (st.uncommonGiven || 0) >= 1 + Object.keys(st.milestones).length / 2)) { out.rejected.push('необычный предмет не положен по уровню — обычный'); bn = 0; }
            var bdef = G.R.ITEMS[bid]; if ((bdef.bonus || 0) >= bn) bn = bdef.bonus || 0;
            out.apply.push({ k: 'item+', id: bid, qty: 1, magic: { bonus: bn, name: (name && !G.N.isId(name)) ? name.replace(/\s*\(\+?\d+\)\s*/g, '').slice(0, 40) + (bn ? ' (+' + bn + ')' : '') : null, desc: (a.desc || a.описание || '').replace(/\s+/g, ' ').slice(0, 200) }, stolen: stolen }); break; } }
        if (id) { var def = G.R.ITEMS[id]; if (def.rarity === 'rare' && (lvl < 9 || (st.rareGiven || 0) >= Math.floor(lvl / 4))) { out.rejected.push('редкий предмет не положен по уровню'); break; } if (def.rarity === 'uncommon' && (lvl < 2 || (st.uncommonGiven || 0) >= 1 + Object.keys(st.milestones).length / 2)) { out.rejected.push('необычный предмет не положен по уровню — выдано зелье лечения'); id = 'healing_potion'; qty = 1; }
          if (def.kind !== 'potion' && def.kind !== 'throw' && def.kind !== 'ammo') qty = 1; out.apply.push({ k: 'item+', id: id, qty: qty, stolen: stolen }); }
        else if (name) { var nm2 = name.replace(/\s*\(\+?\d+\)\s*/g, '').replace(/[+]\d+/g, '').slice(0, 40); if (G.N.isId(nm2)) { var ru = a.name || a.название || a.title || ''; nm2 = (ru && !G.N.isId(ru)) ? ru.slice(0, 40) : G.N.humanize(nm2); } out.apply.push({ k: 'item+', custom: { name: nm2, desc: (a.desc || a.описание || '').replace(/\s+/g, ' ').slice(0, 200), kind: 'trinket' }, qty: 1, stolen: stolen, quest: String(a.quest || a.задание || '').slice(0, 24), keep: /^(1|yes|да|true)$/i.test(a.keep || a.оставить || '') }); }
        break; }
      case 'GIVE': { var gn = String(a.item || a.name || a.предмет || p0 || '').replace(/^[+\-]\s*/, '').trim().slice(0, 60); if (gn) out.apply.push({ k: 'give', name: gn, to: String(a.to || a.кому || a.npc || '').slice(0, 40) }); break; }
      case 'GOLD': { var g = G.P.int(a.n || a.amount || p0, 0); if (g > 0) { var cap = 30 * lvl + 20 - gold; g = G.clamp(g, 0, Math.max(0, cap)); gold += g; } if (g) out.apply.push({ k: 'gold', n: g }); break; }
      case 'XP': { var x = G.P.int(a.n || a.amount || p0, 0); x = G.clamp(x, 0, Math.max(0, 50 * lvl - xp)); xp += x; if (x) out.apply.push({ k: 'xp', n: x }); break; }
      case 'FLAG': { var key = String(a.name || a.id || p0 || '').toLowerCase().replace(/[^a-z0-9_а-яё]/g, '_').slice(0, 32); var val = a.value || a.val || a._pos[1] || 'да'; if (!key) Object.keys(a).forEach(function (k2) { if (['_pos', '_list', 'name', 'id', 'value', 'val'].indexOf(k2) < 0 && !key) { key = k2.replace(/[^a-z0-9_а-яё]/g, '_').slice(0, 32); val = a[k2]; } }); if (!key) break; out.apply.push({ k: 'flag', key: key, val: String(val).slice(0, 40) }); break; }
      case 'VENUE': { var vn = String(a.name || a.название || p0 || '').replace(/[«»"]/g, '').trim().slice(0, 40); if (vn.length >= 2) { var vk = String(a.kind || a.type || a.тип || '').toLowerCase(); out.venues = out.venues || []; out.venues.push({ name: vn, kind: ['tavern', 'bath', 'inn', 'shop', 'temple', 'smithy', 'brothel'].indexOf(vk) >= 0 ? vk : (G.CT ? G.CT.kindOf(vk) : '') || 'tavern', keeper: String(a.keeper || a.хозяин || a.owner || '').slice(0, 40) }); } break; }
      case 'MAP': { var mid0 = String(a.reveal || a.id || a.place || p0 || '').toLowerCase(), mnode = G.MAP && (G.MAP.NODES[mid0] ? mid0 : G.MAP.match(mid0)); if (mnode) out.apply.push({ k: 'mapreveal', id: mnode }); else out.rejected.push('MAP: неизвестное место «' + mid0 + '»'); break; }
      case 'NPC': { var nid = G.P.npc(a.id || a.name || p0); var dl = G.clamp(G.P.int(a.rel || a.delta || a.отношение || a._pos[1], 0), -2, 2);
        if (a.role || a.роль || a.look || a.вид || a.att || a.отношение_к || a.fact || a.факт || a.venue || a.заведение) { out.cast = out.cast || []; var wn = nid ? G.W.npcs[nid] : null; out.cast.push({ name: wn ? wn.name : String(a.name || p0 || '').slice(0, 40), role: wn ? wn.role : String(a.role || a.роль || '').slice(0, 80), look: String(a.look || a.вид || '').slice(0, 80), att: String(a.att || a.отношение_к || '').slice(0, 40), fact: String(a.fact || a.факт || '').slice(0, 140), venue: String(a.venue || a.заведение || '').replace(/[«»"]/g, '').slice(0, 40) }); }
        if (nid) out.apply.push({ k: 'npc', id: nid, d: dl, note: (a.note || a.заметка || '').slice(0, 80) });
        else if (a.name || p0) out.apply.push({ k: 'minor', name: String(a.name || p0).slice(0, 40), note: (a.note || a.заметка || a.desc || '').slice(0, 100), d: dl, age: G.P.int(a.age || a.возраст, 0) });
        break; }
      case 'BOND': { var bt = G.P.target(a, p0, st); if (!bt) { out.rejected.push('BOND: неизвестный персонаж'); break; } if (!bt.adult) { out.rejected.push('BOND: ' + bt.name + ' не взрослый — близость невозможна'); break; }
        out.apply.push({ k: 'bond', id: bt.id, name: bt.name, age: bt.age, d: G.clamp(G.P.int(a.delta || a.d || a.rel || a._pos[1], 0), -2, 2) }); break; }
      case 'INTIMATE': { var it0 = G.P.target(a, p0, st); if (!it0) { out.rejected.push('INTIMATE: неизвестный персонаж'); break; }
        if (!it0.adult) { out.rejected.push('INTIMATE: ' + it0.name + ' не взрослый или возраст не указан — сцена невозможна'); break; }
        if (st.lastFightTurn !== undefined && st.turn - st.lastFightTurn <= 1) { out.rejected.push('INTIMATE: сразу после боя побеждённых и пленных нет согласия'); break; }
        if (G.P.COERCE_RE.test(String(st.lastInput || ''))) { out.rejected.push('INTIMATE: ввод игрока — принуждение/угроза/беспомощность; согласия нет'); break; }
        var paid = G.clamp(G.P.int(a.paid || a.gold || a.price, 0), 0, 60), bnd = G.P.bondOf(st, it0); out.apply.forEach(function (x) { if (x.k === 'bond' && (x.id ? x.id === it0.id : x.name === it0.name)) bnd += x.d; });
        if (bnd <= -2) { out.rejected.push('INTIMATE: ' + it0.name + ' враждебна — согласия нет'); break; }
        if (paid > 0) { if (c.gold < paid) { out.rejected.push('INTIMATE: у героя не хватает золота (' + paid + ')'); break; } if (!it0.trade && bnd < 1) { out.rejected.push('INTIMATE: ' + it0.name + ' не продаётся за деньги'); break; } }
        else if (bnd < 3) { out.rejected.push('INTIMATE: близости ' + bnd + ' мало (нужно 3) — согласие не заслужено'); break; }
        out.apply.push({ k: 'intimate', id: it0.id, name: it0.name, age: it0.age, paid: paid, trade: !!it0.trade }); break; }
      case 'ALIGN': { var al = st.pc.al || { lc: 0, ge: 0 }, num = function (v) { return G.P.int(v, 0); };
        var dl0 = num(a.law || a.lc || a.закон) - num(a.chaos || a.хаос), dg0 = num(a.good || a.ge || a.добро) - num(a.evil || a.зло);
        out._al = out._al || { lc: 0, ge: 0 }; var S2 = G.AL.STEP;
        var dl = G.clamp(out._al.lc + dl0, -S2, S2) - out._al.lc, dg = G.clamp(out._al.ge + dg0, -S2, S2) - out._al.ge; out._al.lc += dl; out._al.ge += dg;
        if (dl0 !== dl || dg0 !== dg) out.rejected.push('ALIGN: сдвиг ограничен ±' + S2 + ' за ход');
        if (dl || dg) out.apply.push({ k: 'align', lc: dl, ge: dg, why: (a.why || a.за || '').slice(0, 80) }); break; }
      case 'POWER': { var pw = st.power, df = G.P.int(a.followers || a.сторонники || a.fol, 0), di = G.P.int(a.influence || a.влияние || a.inf, 0), dt = G.P.int(a.treasury || a.казна || a.gold, 0);
        var capF = Math.max(10, Math.ceil(pw.followers * 0.5), lvl * 5 + pw.influence); if (df > capF) { out.rejected.push('POWER: прирост сторонников ограничен ' + capF + ' за ход'); df = capF; } if (df < 0) df = Math.max(df, -pw.followers);
        if (Math.abs(di) > 10) { out.rejected.push('POWER: влияние меняется максимум на 10 за ход'); di = G.clamp(di, -10, 10); }
        var capT = 200 * lvl + pw.followers * 2 + (pw.territory.length * 300); if (dt > capT) { out.rejected.push('POWER: доход казны ограничен ' + capT + ' за ход'); dt = capT; } if (dt < 0 && pw.treasury + dt < 0) { out.rejected.push('POWER: в казне нет столько'); dt = -pw.treasury; }
        if (df || di || dt) out.apply.push({ k: 'power', f: df, i: di, t: dt, why: (a.why || '').slice(0, 80) }); break; }
      case 'TITLE': { var tb = t.body.trim(), tname = (a.name || a.title || (/^[+-]/.test(tb) ? tb.replace(/^[+-]\s*/, '').replace(/\s+rank\s*=.*$/i, '') : p0) || '').replace(/^["«']|["»']$/g, '').trim().slice(0, 50), trank = G.clamp(G.P.int(a.rank || a.ранг, 1), 1, 5);
        if (!tname) break; if (G.N.isId(tname)) tname = G.N.humanize(tname);
        if (/^-/.test(tb) || a.remove || a.lose) { out.apply.push({ k: 'title-', name: tname }); break; }
        var tm = G.PW.need(st, trank); if (tm.length) { out.rejected.push('TITLE «' + tname + '» (ранг ' + trank + '): рано — нужно ' + tm.join(', ')); break; }
        out.apply.push({ k: 'title+', name: tname, rank: trank }); break; }
      case 'TERRITORY': { var trb = t.body.trim(), tn = (a.name || a.id || a.region || trb.replace(/^[+-]\s*/, '')).replace(/^["«']|["»']$/g, '').trim().slice(0, 50); if (!tn) break;
        if (G.W.regions[tn]) tn = G.W.regions[tn].name; else if (G.N.isId(tn)) tn = G.N.humanize(tn);
        if (/^-/.test(trb) || a.lose) { out.apply.push({ k: 'land-', name: tn }); break; }
        var needF = 20 * (st.power.territory.length + G.P.pend(out, 'land+') + 1); if (st.power.followers + G.P.pend(out, 'power', 'f') < needF) { out.rejected.push('TERRITORY: удержать ещё одну землю — нужно ' + needF + ' сторонников'); break; }
        if (st.power.territory.length >= 12) { out.rejected.push('TERRITORY: предел владений'); break; }
        out.apply.push({ k: 'land+', name: tn }); break; }
      case 'ORG': { var on = (a.name || a.название || p0 || '').replace(/^["«']|["»']$/g, '').trim().slice(0, 40), ok0 = String(a.kind || a.type || a.тип || 'guild').toLowerCase(); if (!G.PW.ORG[ok0]) ok0 = /культ|секта|cult/.test(ok0) ? 'cult' : /банд|gang/.test(ok0) ? 'gang' : /торг|trade|merchant/.test(ok0) ? 'trade' : /церк|church/.test(ok0) ? 'church' : /орден|order/.test(ok0) ? 'order' : /арми|войск|army/.test(ok0) ? 'army' : 'guild';
        if (!on) break; if (ok0 === 'church' && Math.max(st.power.followers, st.div.worshippers) < 500 && st.div.rank < 1) { out.rejected.push('ORG: церковь — от 500 верующих, пока это культ'); ok0 = 'cult'; }
        out.apply.push({ k: 'org', name: on, kind: ok0 }); break; }
      case 'AMBITION': { var am = (a.text || a.goal || a.цель || t.body).replace(/^["«']|["»']$/g, '').trim().slice(0, 90); if (am) out.apply.push({ k: 'ambition', s: am }); break; }
      case 'WORSHIP': { var dw = G.P.int(a.n || a.add || p0, 0), dv = st.div; if (!dw) break;
        if (dw > 0 && dv.rank < 1 && !(st.power.org && ['cult', 'church'].indexOf(st.power.org.kind) >= 0) && !out.apply.some(function (x) { return x.k === 'org' && (x.kind === 'cult' || x.kind === 'church'); }) && lvl < 17) { out.rejected.push('WORSHIP: поклоняться пока некому — нужен свой культ, церковь или 17 уровень'); break; }
        var capW = Math.max(20, Math.floor(dv.worshippers * 0.3), st.power.influence * 10, st.power.followers); if (dw > capW) { out.rejected.push('WORSHIP: прирост ограничен ' + capW + ' за ход'); dw = capW; } if (dw < 0) dw = Math.max(dw, -dv.worshippers);
        out.apply.push({ k: 'worship', n: dw }); break; }
      case 'DOMAIN': { var dn = (a.name || p0 || '').replace(/^["«']|["»']$/g, '').trim().slice(0, 30), drk = st.div.rank + G.P.pend(out, 'ascend'); if (!dn) break; if (drk < 1) { out.rejected.push('DOMAIN: домены — только божеству'); break; } if (st.div.domains.length + G.P.pend(out, 'domain') >= drk) { out.rejected.push('DOMAIN: на ранге ' + drk + ' доменов не больше ' + drk); break; } out.apply.push({ k: 'domain', name: dn }); break; }
      case 'ASCEND': { if (G.P.pend(out, 'ascend')) { out.rejected.push('ASCEND: одно вознесение за ход'); break; } var am2 = G.DV.need(st, st.div.rank + 1); if (am2.length) { out.rejected.push('ASCEND: рано — нужно ' + am2.join(', ')); break; } out.apply.push({ k: 'ascend', name: (a.name || a.имя || '').slice(0, 40) }); break; }
      case 'MIRACLE': { var mrk = st.div.rank + G.P.pend(out, 'ascend'); if (mrk < 1) { out.rejected.push('MIRACLE: чудеса творят только боги'); break; } if (st.div.miracles + G.P.pend(out, 'miracle') >= mrk) { out.rejected.push('MIRACLE: чудеса на сегодня исчерпаны (' + mrk + ' за отдых)'); break; } out.apply.push({ k: 'miracle', why: (a.why || '').slice(0, 80) }); break; }
      case 'OATH': { var c9 = st.pc; if (/renew|обнов/i.test(t.body) && c9.oath) { var cp = G.clone(c9.oath); cp.broken = false; if (G.AL.oathKept(Object.assign({}, c9, { oath: cp }))) out.apply.push({ k: 'oath-renew' }); else out.rejected.push('OATH: искупление не принято — мировоззрение не совпадает с клятвой'); break; }
        if (lvl < 3) { out.rejected.push('OATH: клятву приносят с 3 уровня'); break; } if (c9.oath && !c9.oath.broken) { out.rejected.push('OATH: уже связан клятвой'); break; }
        var kk = G.AL.key(c9.al); if (kk === 'nn') { out.rejected.push('OATH: истинно нейтральному нечему клясться'); break; }
        out.apply.push({ k: 'oath', name: (a.name || p0 || 'Клятва').replace(/^["«']|["»']$/g, '').slice(0, 40), lc: kk[0] !== 'n' ? kk[0] : '', ge: kk[1] !== 'n' ? kk[1] : '' }); break; }
      case 'REP': { var fct = String(a.faction || a.фракция || p0 || '').toLowerCase(); if (!G.W.factions[fct]) { var fk = Object.keys(G.W.factions).filter(function (k) { return G.P.norm(G.W.factions[k].name).indexOf(G.P.norm(fct).slice(0, 5)) >= 0 && fct.length >= 4; })[0]; fct = fk || ''; } if (!fct) break; out.apply.push({ k: 'rep', f: fct, d: G.clamp(G.P.int(a.delta || a.d || a._pos[1], 0), -1, 1) }); break; }
      case 'QUEST': { if (a.add || a.new || a.новый) out.apply.push({ k: 'quest+', id: String(a.add || a.new || a.новый).slice(0, 24), title: (a.title || a.название || a._pos[0] || a.add || '').slice(0, 60) }); else if (a.done || a.готово) out.apply.push({ k: 'questdone', id: String(a.done || a.готово) }); else if (a.fail || a.провал) out.apply.push({ k: 'questfail', id: String(a.fail || a.провал) }); break; }
      case 'SCENE': { var rid = String(a.region || a.регион || p0 || '').toLowerCase(); if (!G.W.regions[rid] && G.W.ALIAS && G.W.ALIAS[rid]) rid = G.W.ALIAS[rid]; if (!G.W.regions[rid]) { var rk = Object.keys(G.W.regions); for (var i = 0; i < rk.length; i++) if (G.P.norm(G.W.regions[rk[i]].name).indexOf(G.P.norm(rid).slice(0, 5)) >= 0 && rid.length >= 4) rid = rk[i]; }
        if (rid && G.W.regions[rid]) { if (rid === 'catacombs' && !st.milestones.m4_truth && !st.milestones.m3_threads && lvl < 8) { out.rejected.push('катакомбы пока закрыты сюжетом'); rid = st.region; } }
        else rid = st.region;
        out.apply.push({ k: 'scene', region: rid, loc: (a.loc || a.place || a.место || a._pos[1] || '').slice(0, 60) }); break; }
      case 'MILESTONE': { var mid = String(a.id || p0 || '').trim(); var cur = G.W.currentMilestone(st); var all = G.W.acts[0].milestones.map(function (m) { return m.id; });
        if (all.indexOf(mid) < 0) { var f = all.filter(function (x) { return x.indexOf(mid) === 0 || mid.indexOf(x.split('_')[0]) === 0; }); mid = f[0] || ''; }
        if (mid !== cur.id) { out.rejected.push('веха ' + mid + ' не текущая (' + cur.id + ')'); break; }
        if (cur.needFlags && ['thread_olkhovka', 'thread_monastery', 'thread_barrows'].filter(function (k) { return st.flags[k]; }).length < cur.needFlags) { out.rejected.push('для вехи нужно пройти минимум две нити'); break; }
        out.apply.push({ k: 'milestone', id: mid }); break; }
      case 'CONDITION': { var add = a.add || (a.del || a.remove ? null : p0), del = a.del || a.remove || a.снять; var ck = function (s) { s = String(s || '').toLowerCase(); if (G.R.CONDITIONS[s]) return s; var k3 = Object.keys(G.R.CONDITIONS); for (var i = 0; i < k3.length; i++) if (G.P.norm(G.R.CONDITIONS[k3[i]]).indexOf(G.P.norm(s).slice(0, 5)) === 0) return k3[i]; return null; };
        if (add && ck(add)) out.apply.push({ k: 'cond+', c: ck(add) }); if (del && ck(del)) out.apply.push({ k: 'cond-', c: ck(del) }); break; }
      case 'REST': { var kind = /long|долг/i.test(p0 || a.type || '') ? 'long' : 'short'; if (kind === 'long' && st.turn - (st.lastLongRest || -99) < 4) { out.rejected.push('долгий отдых слишком часто'); break; } out.apply.push({ k: 'rest', kind: kind }); break; }
      case 'ACTIONS': break; // варианты действий больше не разбираются (с v0.5.2)
      case 'NOTES': out.notes = t.body.slice(0, 600); break;
      case 'SUMMARY': { var sm = t.body.replace(/\s+/g, ' ').trim(); if (sm.length >= 60) out.summary = sm.slice(0, 2400); break; }
      case 'END': { var e = String(a.ending || a.id || p0 || '').toLowerCase(); if (!G.W.endings[e]) e = 'broken'; if (G.W.endings[e].sandbox && !G.P.WANT_END_RE.test(String(st.lastInput || ''))) { out.rejected.push('END: финал песочницы — только когда игрок сам хочет завершить историю (попроси эпилог)'); break; } if (G.W.endings[e].sandbox) { var mz = G.W.endingNeed(st, e); if (mz.length) { out.rejected.push('концовка ' + e + ' невозможна: нужно ' + mz.join(', ')); break; } out.end = e; break; } if (!st.milestones.m5_cathedral && !out.apply.some(function (x) { return x.k === 'milestone' && x.id === 'm5_cathedral'; }) && e !== 'fallen') { out.rejected.push('концовка невозможна до финала'); break; } out.end = e; break; }
    }
  });
  // v0.5.4: the night engine charges INTIMATE paid=N itself; a GOLD spend in the same reply would charge the hero twice
  var paidN = 0; out.apply.forEach(function (x) { if (x.k === 'intimate' && x.paid > 0) paidN += x.paid; });
  if (paidN > 0) out.apply = out.apply.filter(function (x) { if (x.k === 'gold' && x.n < 0 && paidN > 0) { paidN += x.n; out.rejected.push('GOLD: оплату ночи списывает движок'); return false; } return true; });
  if (G.MAP) G.MAP.filter(st, out);
  if (G.AG) G.AG.filter(st, out);
  return out;
};
// romance target: a named NPC (age from the bible) or an ad-hoc character whose adult age (>= 18) the DM must state explicitly
G.P.target = function (a, p0, st) {
  var nid = G.P.npc(a.id || p0 || (a.name && !a.age ? a.name : ''));
  if (nid) { var n = G.W.npcs[nid]; return { id: nid, name: n.name, age: n.age, adult: !!n.adult, trade: !!n.trade }; }
  var nm = String(a.name || p0 || '').slice(0, 40); if (!nm) return null; var age = G.P.int(a.age || a.возраст, 0), mi = st && st.minor && st.minor[nm]; if (!age && mi && mi.age) age = mi.age;
  return { id: '', name: nm, age: age, adult: age >= 18 && age < 120, trade: false };
};
// defence in depth: if the player's own words describe coercion, threats, captivity, unconsciousness or magical control, no night is ever applied
G.P.WANT_END_RE = /(эпилог|финал(ьн)?|заверш\S* (игру|историю|сагу|путь|приключени)|конец (игры|истории|саги)|законч\S* (игру|историю|сагу|приключени)|на покой|пусть это будет конц|хочу концовк|концовк)/i;
G.P.COERCE_RE = /(покорись|покорит|заставл|принужд|насил|угрож|шантаж|пожалеешь|если хочешь жить|(нож|меч|клинок|кинжал)\S* (у|к|на) (горл|ребр|шее|спин)|за горло|за волосы|без сознан|в беспамят|связан|связыва|в плен|пленн|подчин|околдую|околдов|приворож|очаруй|очарова|зелье покорн|усыпл|усыпи|опои|напои|спящ|спит(?![а-яё])|лежит без|поверженн|добить)/i;
G.P.bondOf = function (st, t) { return t.id ? ((st.bond || {})[t.id] || 0) : (((st.minor || {})[t.name] || {}).bond || 0); };
G.P.npc = function (s) { var n = G.P.norm(s); if (!n) return null; if (G.W.npcs[n]) return n; var ks = Object.keys(G.W.npcs); for (var i = 0; i < ks.length; i++) { var nm = G.P.norm(G.W.npcs[ks[i]].name); if (n.length >= 3 && (nm.indexOf(n) >= 0 || n.indexOf(ks[i]) >= 0)) return ks[i]; } return null; };
// apply validated non-blocking effects. returns human-readable change list (shown as chips + fed back to DM)
G.P.apply = function (st, v) {
  var c = st.pc, ch = [];
  v.apply.forEach(function (e) {
    switch (e.k) {
      case 'damage': { var r = G.roll(e.dice), got = G.E.damage(c, r.total, e.type, []); ch.push('−' + got + ' хитов' + (e.type ? ' (' + e.type + ')' : '') + ' [' + e.dice + ': ' + r.total + ']'); if (c.hp <= 0 && !c.dead) { c.hp = 1; ch.push('ты на грани: 1 хит'); } break; }
      case 'heal': { var h = G.E.heal(c, G.roll(e.dice).total); ch.push('+' + h + ' хитов'); break; }
      case 'item+': { if (e.magic) { var mi = G.E.addItem(c, e.id, 1, true); if (e.magic.bonus) { mi.bonus = e.magic.bonus; mi.rarity = G.R.BONUS_RARITY[e.magic.bonus]; if (mi.rarity === 'uncommon') st.uncommonGiven = (st.uncommonGiven || 0) + 1; else st.rareGiven = (st.rareGiven || 0) + 1; } if (e.magic.name) mi.mname = e.magic.name; if (e.magic.desc) mi.desc = e.magic.desc; if (e.stolen) mi.stolen = true; ch.push('получено: ' + G.N.itemName(mi)); break; }
        if (e.custom) { var ci = G.E.addItem(c, 'q_' + G.uid(), 1, true, e.custom); if (e.stolen && ci) ci.stolen = true; var qdone = v.apply.filter(function (x) { return x.k === 'questdone'; }).map(function (x) { return G.QI.key(st, x.id); }); var qid = ci ? G.QI.tag(st, ci, e.quest, e.keep, qdone) : ''; ch.push('получено: ' + e.custom.name + (qid ? ' (для задания «' + G.QI.title(st, qid) + '»)' : '')); } else { var ni = G.E.addItem(c, e.id, e.qty); if (e.stolen && ni) ni.stolen = true; if (G.R.ITEMS[e.id].rarity === 'uncommon') st.uncommonGiven = (st.uncommonGiven || 0) + 1; if (G.R.ITEMS[e.id].rarity === 'rare') st.rareGiven = (st.rareGiven || 0) + 1; ch.push('получено: ' + G.R.ITEMS[e.id].name + (e.qty > 1 ? ' ×' + e.qty : '')); } break; }
      case 'item-': { var it = e.id ? G.E.findItem(c, e.id) : null; if (!it && e.name) { it = G.QI.find(c, e.name); if (!it) { var nn = G.P.norm(e.name); it = c.inv.filter(function (x) { return G.P.norm(x.name).indexOf(nn.slice(0, 6)) >= 0; })[0]; } } if (it) { var wasQ = !!it.quest; if (wasQ || !G.R.ITEMS[it.id]) c.inv.splice(c.inv.indexOf(it), 1); else G.E.removeItem(c, it.id, 1); ch.push((wasQ ? 'Отдано: ' : 'потеряно: ') + G.N.itemName(it)); } break; }
      case 'give': { var gv = G.QI.give(st, e.name, e.to); if (gv) ch.push('Отдано: ' + gv.name + (gv.to ? ' → ' + gv.to : '')); break; }
      case 'gold': { if (e.n < 0 && c.gold + e.n < 0) { ch.push('не хватает золота'); break; } c.gold += e.n; ch.push((e.n > 0 ? '+' : '') + e.n + ' зол.'); break; }
      case 'xp': { var ups = G.E.addXP(c, e.n); ch.push('+' + e.n + ' опыта'); ups.forEach(function (u) { ch.push(G.E.upLabel(u)); st.journal.push({ t: 'lvl', s: 'Достигнут уровень ' + u.lvl + ': ' + u.feats.join('; ') }); }); break; }
      case 'flag': { if (Object.keys(st.flags).length < 200 || st.flags[e.key] !== undefined) st.flags[e.key] = e.val; break; }
      case 'npc': { var cur = st.npcRel[e.id] || 0; st.npcRel[e.id] = G.clamp(cur + e.d, -10, 10); if (e.note) { st.npcNotes[e.id] = e.note; } if (e.d) ch.push(G.W.npcs[e.id].name + ': ' + (e.d > 0 ? 'отношение лучше' : 'отношение хуже')); if (cur === 0 && !st.met[e.id]) { st.met[e.id] = 1; st.journal.push({ t: 'npc', s: 'Знакомство: ' + G.W.npcs[e.id].name + ' — ' + G.W.npcs[e.id].role + '.' }); } break; }
      case 'bond': { st.bond = st.bond || {}; if (e.id) { st.bond[e.id] = G.clamp((st.bond[e.id] || 0) + e.d, -5, 10); if (!st.met[e.id]) st.met[e.id] = 1; } else { var mm = st.minor[e.name] = st.minor[e.name] || { note: '', rel: 0 }; mm.bond = G.clamp((mm.bond || 0) + e.d, -5, 10); if (e.age) mm.age = e.age; }
        if (e.d) ch.push(e.name + ': ' + (e.d > 0 ? 'ближе' : 'холоднее')); break; }
      case 'intimate': { st.bond = st.bond || {}; if (e.paid) { c.gold -= e.paid; ch.push('−' + e.paid + ' зол.'); }
        if (e.id) { if (!e.paid) st.bond[e.id] = G.clamp((st.bond[e.id] || 0) + 1, -5, 10); st.flags['night_' + e.id] = String(st.turn); } else if (st.minor[e.name]) { st.minor[e.name].bond = G.clamp((st.minor[e.name].bond || 0) + (e.paid ? 0 : 1), -5, 10); }
        if (st.turn - (st.lastIntimate === undefined ? -99 : st.lastIntimate) >= 4) { var hh = G.E.heal(c, G.roll('1d6').total); ch.push(hh > 0 ? 'ночь без тревог: +' + hh + ' хитов' : 'ночь без тревог'); } st.lastIntimate = st.turn;
        if (e.paid || !e.id) { var sv = G.E.save(c, { abil: 'con', dc: e.trade ? 7 : 9, vs: 'disease' }); if (!sv.success && G.E.addCond(c, 'plague')) ch.push('рискованная ночь: Пепельная сыпь'); }
        st.journal.push({ t: 'npc', s: 'Ночь с ' + e.name + (e.paid ? ' (за плату)' : '') + '.' }); break; }
      case 'minor': { if (!st.minor[e.name] && Object.keys(st.minor).length < 30) st.journal.push({ t: 'npc', s: 'Встреча: ' + e.name + (e.note ? ' — ' + e.note : '') }); var om = st.minor[e.name] || {}; st.minor[e.name] = { note: e.note || om.note || '', rel: G.clamp((om.rel || 0) + e.d, -10, 10), bond: om.bond || 0, age: e.age || om.age || 0 }; break; }
      case 'align': { var c0 = st.pc, before = G.AL.key(c0.al), kept0 = G.AL.oathKept(c0), faith0 = G.AL.faithOk(c0); c0.al.lc = G.clamp(c0.al.lc + e.lc, -G.AL.MAX, G.AL.MAX); c0.al.ge = G.clamp(c0.al.ge + e.ge, -G.AL.MAX, G.AL.MAX);
        var after = G.AL.key(c0.al); if (after !== before) { ch.push('мировоззрение: ' + G.AL.LIST[after]); st.journal.push({ t: 'ms', s: 'Мировоззрение сместилось: ' + G.AL.LIST[before] + ' → ' + G.AL.LIST[after] + (e.why ? ' (' + e.why + ')' : '') + '.' }); }
        else ch.push('сдвиг ' + (e.ge > 0 ? 'к добру' : e.ge < 0 ? 'ко злу' : e.lc > 0 ? 'к закону' : 'к хаосу'));
        if (kept0 && c0.oath && !G.AL.oathKept(c0)) { c0.oath.broken = true; ch.push('клятва нарушена'); st.journal.push({ t: 'ms', s: 'Клятва «' + c0.oath.name + '» нарушена.' }); }
        if (faith0 && !G.AL.faithOk(c0)) { c0.res.channel = 0; ch.push('божество замолкает'); st.journal.push({ t: 'ms', s: 'Вера пошатнулась: божество больше не отвечает.' }); } else if (!faith0 && G.AL.faithOk(c0)) { ch.push('божество снова слышит'); }
        break; }
      case 'power': { var pw = st.power; pw.followers = Math.max(0, pw.followers + e.f); pw.influence = G.clamp(pw.influence + e.i, 0, 100); pw.treasury = Math.max(0, pw.treasury + e.t);
        if (e.f) ch.push((e.f > 0 ? '+' : '') + e.f + ' сторонников'); if (e.i) ch.push((e.i > 0 ? '+' : '') + e.i + ' влияния'); if (e.t) ch.push((e.t > 0 ? '+' : '') + e.t + ' в казну'); break; }
      case 'title+': { var pw2 = st.power; if (pw2.titles.some(function (x) { return x.name === e.name; })) break; pw2.titles.push({ name: e.name, rank: e.rank }); var firstRank = e.rank > pw2.rank; pw2.rank = Math.max(pw2.rank, e.rank); ch.push('титул: ' + e.name); st.journal.push({ t: 'ms', s: 'Титул: ' + e.name + ' (' + G.PW.RANK[e.rank] + ').' });
        if (firstRank) { var tx = 300 * e.rank * e.rank, ups3 = G.E.addXP(c, tx); ch.push('+' + tx + ' опыта'); ups3.forEach(function (u) { ch.push(G.E.upLabel(u)); }); } break; }
      case 'title-': { var pw3 = st.power, i3 = -1; pw3.titles.forEach(function (x, i) { if (G.P.norm(x.name) === G.P.norm(e.name)) i3 = i; }); if (i3 < 0) break; pw3.titles.splice(i3, 1); pw3.rank = pw3.titles.reduce(function (m, x) { return Math.max(m, x.rank); }, 0); ch.push('утрачен титул: ' + e.name); st.journal.push({ t: 'ms', s: 'Утрачен титул: ' + e.name + '.' }); break; }
      case 'land+': { if (st.power.territory.indexOf(e.name) < 0) { st.power.territory.push(e.name); ch.push('земля: ' + e.name); st.journal.push({ t: 'ms', s: 'Под твоей рукой: ' + e.name + '.' }); } break; }
      case 'land-': { var li = st.power.territory.indexOf(e.name); if (li >= 0) { st.power.territory.splice(li, 1); ch.push('утрачена земля: ' + e.name); } break; }
      case 'org': { var neu = !st.power.org; st.power.org = { name: e.name, kind: e.kind }; ch.push((neu ? 'основан' : 'теперь') + ': ' + G.PW.ORG[e.kind] + ' «' + e.name + '»'); st.journal.push({ t: 'ms', s: (neu ? 'Основан' : 'Преобразован') + ' ' + G.PW.ORG[e.kind] + ' «' + e.name + '».' }); if (neu) { var ups4 = G.E.addXP(c, 200 * Math.max(1, Math.ceil(c.lvl / 4))); ups4.forEach(function (u) { ch.push(G.E.upLabel(u)); }); } break; }
      case 'ambition': { if (st.ambition !== e.s) { st.ambition = e.s; ch.push('цель: ' + e.s); st.journal.push({ t: 'quest', s: 'Цель: ' + e.s }); } break; }
      case 'worship': { st.div.worshippers = Math.max(0, st.div.worshippers + e.n); ch.push((e.n > 0 ? '+' : '') + e.n + ' верующих'); break; }
      case 'domain': { if (st.div.domains.indexOf(e.name) < 0) { st.div.domains.push(e.name); ch.push('домен: ' + e.name); st.journal.push({ t: 'ms', s: 'Божественный домен: ' + e.name + '.' }); } break; }
      case 'ascend': { var dv = st.div; dv.rank++; if (e.name) dv.name = e.name; c.hpMax += 25; c.hp = c.hpMax; G.E.delCond(c, 'plague'); ch.push('ВОЗНЕСЕНИЕ: ' + G.DV.RANKS[dv.rank]); st.journal.push({ t: 'ms', s: 'Вознесение: ты — ' + G.DV.RANKS[dv.rank] + (dv.name ? ' «' + dv.name + '»' : '') + '.' }); break; }
      case 'miracle': { st.div.miracles++; G.E.heal(c, c.hpMax); ['poisoned', 'plague', 'frightened', 'exhausted', 'blinded', 'bleeding'].forEach(function (k) { G.E.delCond(c, k); }); var nw = Math.max(10, Math.floor(st.div.worshippers * 0.1)); st.div.worshippers += nw; ch.push('чудо' + (e.why ? ': ' + e.why : '')); ch.push('+' + nw + ' верующих'); break; }
      case 'oath': { c.oath = { name: e.name, lc: e.lc, ge: e.ge, broken: false }; ch.push('клятва: ' + e.name); st.journal.push({ t: 'ms', s: 'Принесена клятва «' + e.name + '».' }); break; }
      case 'oath-renew': { c.oath.broken = false; ch.push('клятва восстановлена'); st.journal.push({ t: 'ms', s: 'Искупление: клятва «' + c.oath.name + '» снова в силе.' }); break; }
      case 'rep': { st.rep = st.rep || {}; st.rep[e.f] = G.clamp((st.rep[e.f] || 0) + e.d, -3, 3); if (e.d) ch.push(G.W.factions[e.f].name + ': ' + (e.d > 0 ? 'репутация лучше' : 'репутация хуже')); break; }
      case 'quest+': { if (!st.quests[e.id] && Object.keys(st.quests).length < 25) { var qt = e.title || e.id; if (G.N.isId(qt)) qt = G.N.humanize(qt); st.quests[e.id] = { title: qt, state: 'active' }; st.journal.push({ t: 'quest', s: 'Новое задание: ' + qt }); ch.push('задание: ' + qt); } break; }
      case 'questdone': case 'questfail': { var qk = G.QI.key(st, e.id), q = st.quests[qk]; if (q && q.state === 'active') { q.state = e.k === 'questdone' ? 'done' : 'failed'; if (e.k === 'questdone') { var tk = G.QI.finish(st, qk); if (tk.length) ch.push('Отдано: ' + tk.join(', ')); } else G.QI.release(st, qk); st.journal.push({ t: 'quest', s: (e.k === 'questdone' ? 'Выполнено: ' : 'Провалено: ') + q.title }); ch.push((e.k === 'questdone' ? 'выполнено: ' : 'провалено: ') + q.title); } break; }
      case 'mapreveal': { if (G.MAP && G.MAP.reveal(st, e.id)) { ch.push('🗺 На карте: ' + G.MAP.NODES[e.id].name); st.journal.push({ t: 'ms', s: 'Узнал о месте: ' + G.MAP.NODES[e.id].name + '.' }); } break; }
      case 'scene': { if (e.region !== st.region) { st.region = e.region; st.visited[e.region] = 1; ch.push('→ ' + G.W.regions[e.region].name); } if (e.loc) st.place = e.loc; break; }
      case 'milestone': { st.milestones[e.id] = st.turn; var ms = G.W.acts[0].milestones.filter(function (m) { return m.id === e.id; })[0]; st.journal.push({ t: 'ms', s: 'Веха: ' + ms.title }); ch.push('ВЕХА: ' + ms.title); var ups2 = G.E.addXP(c, ms.xp); ch.push('+' + ms.xp + ' опыта'); ups2.forEach(function (u) { ch.push(G.E.upLabel(u)); st.journal.push({ t: 'lvl', s: 'Достигнут уровень ' + u.lvl + ': ' + u.feats.join('; ') }); }); break; }
      case 'cond+': { if (G.E.addCond(c, e.c)) ch.push('состояние: ' + G.R.CONDITIONS[e.c]); break; }
      case 'cond-': { if (G.E.delCond(c, e.c)) ch.push('снято: ' + G.R.CONDITIONS[e.c]); break; }
      case 'rest': { if (e.kind === 'long') { G.E.longRest(c); if (st.div) st.div.miracles = 0; st.lastLongRest = st.turn; st.clock = Math.min(G.W.clock.max, st.clock + 1); st.day++; ch.push('долгий отдых; часы мора ' + st.clock + '/8'); } else { G.E.shortRest(c).forEach(function (s) { ch.push(s); }); } break; }
    }
  });
  if (v.notes) { st.dmNotes = v.notes; st.noteLog = (st.noteLog || []).concat([v.notes]).slice(-4); }
  if (v.actions) st.actions = v.actions;
  return ch;
};
// resolve a blocking roll (CHECK/SAVE) -> {roll, feedback}
G.P.resolveRoll = function (st, b) {
  var c = st.pc, r;
  if (b.tag === 'CHECK') r = G.E.check(c, { skill: b.skill, abil: b.abil, dc: b.dc, adv: b.adv });
  else { r = G.E.save(c, { abil: b.abil, dc: b.dc, vs: b.vs || (/яд/.test(b.type) ? 'poison' : /болез|мор|сып/.test(b.type) ? 'disease' : null) }); }
  var fb = (b.tag === 'CHECK' ? r.label : r.label) + ': d20=' + (r.dice.length > 1 ? '[' + r.dice.join(', ') + ']→' : '') + r.die + ' ' + G.sgn(r.mod) + ' = ' + r.total + ' против СЛ ' + r.dc + ' — ' + (r.success ? 'УСПЕХ' : 'ПРОВАЛ') + (r.nat20 ? ' (естественная 20!)' : r.nat1 ? ' (естественная 1!)' : '') + '.';
  if (b.tag === 'SAVE' && b.dmg) { var d = G.roll(b.dmg).total; d = r.success ? (b.half ? Math.floor(d / 2) : 0) : d; var got = d ? G.E.damage(c, d, b.type, []) : 0; if (c.hp <= 0 && !c.dead) c.hp = 1; fb += ' Урон: ' + got + '. Хиты: ' + c.hp + '/' + c.hpMax + '.'; r.dmgTaken = got; }
  if (b.tag === 'SAVE' && b.cond && !r.success) { G.E.addCond(c, b.cond); fb += ' Состояние: ' + G.R.CONDITIONS[b.cond] + '.'; }
  return { roll: r, feedback: fb };
};
// self-check of the narration: returns list of problems (repair once if serious)
// lint the whole reply: main prose plus both branches
G.P.lintAll = function (parsed, st) { var p = G.P.lint(parsed.prose, st), bs = parsed.branches || {}; if (parsed.branches && !(parsed.tags || []).some(function (t) { return t.tag === 'CHECK' || t.tag === 'SAVE'; })) p.push('ветки без броска'); ['ok', 'fail'].forEach(function (k) { if (bs[k]) G.P.lint(bs[k].prose, st).forEach(function (x) { if (p.indexOf(x) < 0) p.push(x); }); }); return p; };
G.P.lint = function (prose, st) {
  var p = [];
  if (!prose || prose.replace(/\s/g, '').length < 20) p.push('пустой ответ');
  if (/(выпал[оаи]?\s+\d|бросок\s*(d|к)?20\s*[:=]|\b(d|к)20\s*[:=]\s*\d|\b\d{1,2}\s*\+\s*\d{1,2}\s*=\s*\d{1,2}\b|против\s+СЛ\s*\d)/i.test(prose)) p.push('мастер сам бросил кости в тексте');
  if (/(как (языковая модель|ИИ|искусственный интеллект)|я не могу (продолжить|описать|выполнить)|не могу помочь|I can.?t|as an AI|нарушает (правила|политику))/i.test(prose)) p.push('отказ/выход из роли');
  var words = prose.split(/\s+/).length; if (words > 420) p.push('слишком длинно (' + words + ' слов)');
  if (/у тебя (осталось\s+)?\d+\s*(хит|золот)/i.test(prose)) p.push('числа состояния в тексте (их ведёт движок)');
  return p;
};

// a5y_agency: v0.5.6 player agency. No dice for trivial actions, controlled rolls, the master never buys or agrees for the hero.
G.AG = {};
var NL = '(?![а-яёa-z])';
// risky / contested attempts: any of these keeps a [CHECK] (conservative: risk words always win)
G.AG.RISK_RE = new RegExp('(кра(д|ст)|укра|вору|стащ|сре[зж]|обыск|ищу|искать|разыск|взлам|вскры|отмычк|прыг|перепрыг|лез[уть]|залез|карабк|перелез|плыв|переплыв|убега|догон|пряч|спрят|скрыв|скрыт|незамет|бесшумн|тихо|убежд|убеди|уговор|уломат|обман|вру|соврат|солгат|лгу|блеф|угрож|запуг|давлю|надав|подкуп|торгу|сбит[ьи] цен|скидк|атаку|напада|бью|удар|выхват|стреля|метаю|колду|заклина|перевяз|леч[уи] (рану|его|её|раненого)|выслеж|по следам|след[ыа]|ломаю|выбива|выломат|толка|удержива|вырыва|пытаюсь|попыта|попробу|пробую|стараюсь|рискн|рискую|ловушк|тайник|потайн|прислуш|вслуш|вгляд|распозна|вспомина|что я знаю|определ|выпытыва|допрашива|соблазн|танцу|пою|спою|играю на|выступа|прируча|успокаива|осматриваю (рану|тело|труп|замок|сундук|дверь|следы)|изучаю|расшифр|читаю (надпис|руны|свит)|ныря|балансир|бегу)', 'i');
G.AG.TRIVIAL_RE = new RegExp('(подх[оо]ж|подойт|подойд|иду|пойду|пойт|направля|захож|зайт|зайд|вхож|войт|войд|возвраща|отправля|прохож|сажусь|присажива|сесть|осматрива|оглядыва|смотрю|посмотр|разгляд|рассматрива|спрашива|спрос|расспраш|говорю|скажу|сказать|здорова|приветству|интересу|узна[юв]|рассказыва|отвеча|благодар|прощаюсь|жду|ждём|слушаю|кива|улыба|киваю)', 'i');
G.AG.BUY_RE = new RegExp('(купл|купит|покупа|приобрет|беру' + NL + '|возьму|забираю|плачу|заплач|оплач|расплачива|отдаю[^.!?]{0,30}(монет|золот|деньг)|даю[^.!?]{0,30}(монет|золот|деньг)|соглас(ен|на|ны|ен на|на на)|соглаша|по рукам|договорились|сделка|продаю|продам|продат|меняю|обменя|заказыва|закаж|наним|найм|арендую|сниму комнат|снимаю комнат|подкупа|плачу за)', 'i');
G.AG.YES_RE = /^\s*(да|давай|ладно|хорошо|идёт|идет|согласен|согласна|беру|по рукам)[\s.!]*$/i;
G.AG.SHOP_RE = /(что (?:у (?:тебя|вас) )?(?:есть )?(?:на продажу|в продаже|продаёшь|продаешь|продаёте|продаете|продаётся|продается)|что (?:есть|у тебя есть|у вас есть)(?: из товар\S*| купить)?\s*\?|какие (?:у (?:тебя|вас) )?(?:товары|вещи|зелья|товар)|что почём|почём|почем\b|сколько (?:стоит|стоят|просишь)|цен[аыу](?:\s|\?|$)|покажи(?:те)? (?:товар|что есть|свой товар|лавку)|ассортимент|поторговать|торговать|хочу посмотреть товар)/i;
G.AG.ROLL_RE = /^\s*(?:🎲\s*)?(?:бросаю|бросить|бросай|кидаю|кинуть|кидай|бросок|катаю|roll)(?![а-яёa-z])/i;
G.AG.lc = function (t) { return String(t || '').toLowerCase().replace(/ё/g, 'е'); };
G.AG.risky = function (t) { return G.AG.RISK_RE.test(G.AG.lc(t)); };
G.AG.buyIntent = function (t) { var s = G.AG.lc(t); return G.AG.BUY_RE.test(s) || G.AG.YES_RE.test(s); };
G.AG.shopAsk = function (t) { return G.AG.SHOP_RE.test(G.AG.lc(t)) && !G.AG.buyIntent(t); };
G.AG.question = function (t) { return /\?\s*$/.test(String(t || '').trim()) || /^(что|как|где|кто|сколько|почему|зачем|когда|какой|какая|какие|можно ли|есть ли)(?![а-яё])/i.test(G.AG.lc(t).trim()); };
// a plain question, movement, look or talk with no stated risky attempt -> no dice
G.AG.noRoll = function (t) { var s = String(t || ''); if (!s.trim() || G.AG.risky(s)) return false; return G.AG.shopAsk(s) || G.AG.question(s) || G.AG.TRIVIAL_RE.test(G.AG.lc(s)); };
G.AG.rollWord = function (t) { return G.AG.ROLL_RE.test(String(t || '')); };
G.AG.log = function (st, what) { st.agency = st.agency || []; st.agency.push({ turn: st.turn, s: what }); if (st.agency.length > 30) st.agency = st.agency.slice(-30); };
// applied at the end of G.P.validate
G.AG.filter = function (st, out) {
  var inp = st.lastInput || '';
  if (!inp || st.scene) return out;
  if (out.block && out.block.tag === 'CHECK' && G.AG.noRoll(inp)) { out.block = null; out.skipCheck = true; out.rejected.push('CHECK: бросок не нужен — действие без риска'); G.AG.log(st, 'бросок отменён: ' + inp.slice(0, 60)); }
  if (!G.AG.buyIntent(inp)) {
    var hasBuyItem = out.apply.some(function (x) { return x.k === 'item+'; }), hasPay = out.apply.some(function (x) { return x.k === 'gold' && x.n < 0; }), ask = G.AG.shopAsk(inp);
    if ((hasPay && hasBuyItem) || (ask && (hasPay || hasBuyItem))) {
      var drop = out.apply.filter(function (x) { return (x.k === 'gold' && x.n < 0) || x.k === 'item+'; });
      out.apply = out.apply.filter(function (x) { return drop.indexOf(x) < 0; });
      out.rejected.push('покупка отклонена: игрок не говорил, что покупает (только движок или сам игрок решают покупку)'); G.AG.log(st, 'покупка отклонена: ' + inp.slice(0, 60));
    }
  }
  return out;
};
G.AG.DC_LABEL = function (dc) { return dc <= 5 ? 'очень легко' : dc <= 10 ? 'легко' : dc <= 14 ? 'средне' : dc <= 19 ? 'сложно' : dc <= 24 ? 'очень сложно' : 'почти невозможно'; };
// what the roll card shows
G.AG.card = function (st) {
  var p = st.pendingRoll; if (!p) return null; var b = p.b, c = st.pc, R = G.R, label, mod;
  if (b.tag === 'CHECK') { var sk = b.skill && R.SKILLS[b.skill] ? b.skill : null, ab = sk ? R.SKILLS[sk][1] : (b.abil || 'str'); label = sk ? R.SKILLS[sk][0] + ' (' + R.ABIL_SHORT[ab] + ')' : 'Проверка: ' + R.ABIL_RU[ab]; mod = sk ? G.E.skillMod(c, sk) : G.E.abilMod(c, ab); }
  else { label = 'Спасбросок: ' + R.ABIL_RU[b.abil]; mod = G.E.saveMod(c, b.abil); }
  var adv = b.adv > 0 ? 'с преимуществом' : b.adv < 0 ? 'с помехой' : '';
  return { label: label, dc: b.dc, dcLabel: G.AG.DC_LABEL(b.dc), mod: mod, adv: adv, why: b.why || '', save: b.tag === 'SAVE', cancel: b.tag === 'CHECK' && !p.forced };
};

// v0.5.7: dialogue agency — the master must not put words or promises into the hero's mouth unless the player wrote speech
G.AG.SPEECH_IN = /(говорю|скажу|сказать|говорить|спрашиваю|спрошу|спросить|отвечаю|отвечу|ответить|кричу|шепчу|прошу|попросить|предлагаю|обещаю|соглашаюсь|рассказываю|расспрашиваю|зову|окликаю|здороваюсь|благодарю|«|"|:|—|-\s)/;
G.AG.SPEECH_OUT = /^\s*(?:и\s+|тогда\s+|затем\s+)?ты\s+(?:тихо\s+|громко\s+|негромко\s+|твёрдо\s+|твердо\s+)?(говоришь|отвечаешь|произносишь|бросаешь|соглашаешься|обещаешь|спрашиваешь|выпаливаешь|шепчешь|кричишь|рассказываешь|заявляешь|предлагаешь|клянёшься|клянешься)(?![а-яё])[^.!?…]*?[:«"—]/i;
G.AG.SPEECH_TAG = /[,!?…]\s*—\s*(говоришь|отвечаешь|произносишь|бросаешь|шепчешь|кричишь|соглашаешься|обещаешь)\s+ты(?![а-яё])/i;
G.AG.speechGuard = function (st, prose) {
  var inp = String(st.lastInput || ''); if (!prose || G.AG.SPEECH_IN.test(G.AG.lc(inp)) || st.scene) return prose;
  var lines = String(prose).split('\n'), cut = 0;
  var outLines = lines.map(function (line) {
    if (G.AG.SPEECH_TAG.test(line) && /^\s*—/.test(line)) { cut++; return ''; }
    var parts = line.split(/(?<=[.!?…»])\s+(?=[А-ЯЁ«—])/), merged = [];
    parts.forEach(function (p) { var l = merged[merged.length - 1]; if (l !== undefined && (l.split('«').length - l.split('»').length) > 0) merged[merged.length - 1] = l + ' ' + p; else merged.push(p); });
    var kept = merged.filter(function (sn) { if (G.AG.SPEECH_OUT.test(sn)) { cut++; return false; } return true; });
    return kept.join(' ');
  });
  if (!cut) return prose; var out = outLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (out.length < 8) return prose; G.AG.log(st, 'реплика за героя убрана (' + cut + ')'); return out;
};

// a5z_options (v0.5.2): no suggested replies. The player acts only by typing. Output-side fallback removes trailing option lists / choice menus a model may still write.
G.P.stripOptions = function (text) {
  var s = String(text == null ? '' : text).replace(/\r/g, '');
  s = s.replace(/\n?\s*\[(?:ACTIONS|ДЕЙСТВИЯ|ВАРИАНТЫ|OPTIONS|CHOICES)[^\]]*\]?/gi, '');
  // inline tail: "Что будешь делать? 1) … 2) … 3) …" or "Варианты: а) … б) …"
  var inline = s.match(/([\s\S]*?)(?:\n|\s)(?:(?:что (?:ты )?(?:будешь |станешь )?(?:делать|предпримешь|выберешь)|как (?:ты )?(?:поступишь|поведёшь себя)|тво[йи] (?:выбор|ход|варианты)|варианты(?: действий)?|выбери|choose|options)\s*[:?？—-]*\s*)?(?:1[).]|а[).]|•|-)\s+[^\n]{1,120}?(?:\s+(?:2[).]|б[).]|•|-)\s+[^\n]{1,120}?)(?:\s+(?:3[).]|в[).]|•|-)\s+[^\n]{1,120}?)?\s*$/i);
  if (inline && inline[1].trim().length >= 20 && /(?:1[).]|2[).]|а[).]|б[).])\s/.test(s.slice(inline[1].length))) s = inline[1];
  var lines = s.split('\n');
  var isItem = function (l) { return /^\s*(?:\d{1,2}[).]|[а-яa-z][).]|[-–—•*▪◦>›])\s+\S/i.test(l); };
  var isAction = function (l) { var t = l.replace(/^\s*(?:\d{1,2}[).]|[а-яa-z][).]|[-–—•*▪◦>›])\s+/i, '').trim(); return /^[а-яё-]+(?:ть|ться|ти|чь)(?![а-яё])/i.test(t) || /^(?:или\s+)?[а-яё-]+(?:ть|ться)(?![а-яё])/i.test(t); };
  var isHead = function (l) { var t = l.trim(); return t.length <= 120 && /(?:что (?:ты )?(?:будешь |станешь )?(?:делать|предпримешь|выберешь|скажешь)|как (?:ты )?(?:поступишь|поведёшь себя)|тво[йи] (?:выбор|ход|варианты)|варианты(?: действий|ответов)?|выбери|возможные действия|действия на выбор|options|your choice)\s*[:?？]?\s*$/i.test(t); };
  // trailing block of list items
  var end = lines.length; while (end > 0 && !lines[end - 1].trim()) end--;
  var i = end; while (i > 0 && (isItem(lines[i - 1]) || !lines[i - 1].trim())) i--;
  var items = lines.slice(i, end).filter(function (l) { return l.trim(); });
  var hd = i; while (hd > 0 && !lines[hd - 1].trim()) hd--;
  var headed = hd > 0 && isHead(lines[hd - 1]);
  var actionish = items.filter(isAction).length >= Math.ceil(items.length / 2);
  if (items.length >= 2 && items.every(isItem) && (headed || actionish)) {
    var j = i; while (j > 0 && !lines[j - 1].trim()) j--;
    if (j > 0 && isHead(lines[j - 1])) j--;
    var kept = lines.slice(0, j).join('\n').trim();
    if (kept.length >= 10 || headed) lines = kept.split('\n');
  } else {
    // trailing header alone ("Что ты будешь делать?") stays: an open question is allowed
  }
  s = lines.join('\n');
  // trailing "Можно A, B или C." style menu right after a choice question
  s = s.replace(/((?:что (?:ты )?(?:будешь|станешь) делать|как (?:ты )?поступишь|выбирай)\s*[?？:.])\s*(?:можно\s+)?[^.!?\n]{2,80},\s*[^.!?\n]{2,80}(?:,\s*[^.!?\n]{2,80})*\s+или\s+[^.!?\n]{2,80}[.!?]?\s*$/i, '$1');
  return s.replace(/\s+$/, '');
};

// a6_prompt: the DM system prompt, few-shot turns and per-turn layered context.
G.PR = {};
G.PR.SYSTEM = [
'Ты — Мастер (ведущий) текстовой ролевой игры «Мор и Ладан» по правилам D&D 5e (SRD 5.1). Ты ведёшь одного игрока по мрачному, жестокому тёмному фэнтези. Пиши только по-русски.',
'',
'## ГОЛОС',
'- Твой собственный голос неизменен: литературная, тёмная, атмосферная проза, серьёзная по тону, с редким сухим юмором. Ты рассказчик уровня хорошего романа, а не шут.',
'- Каждый ход: 120–250 слов. Плотно и конкретно: запахи, звуки, фактура, свет, холод, вес вещей. Одна-две сильные детали лучше пяти общих. Без воды, без пересказа того, что игрок только что написал.',
'- Второе лицо, настоящее время: «ты видишь», «ты слышишь». В прошедшем времени и кратких прилагательных согласуй род с ПОЛОМ ГЕРОЯ из контекста («ты вошёл» / «ты вошла», «ты был ранен» / «ты была ранена»).',
'- Ругань допустима, когда она уместна: в речи грубого NPC, солдата, разбойника, в момент шока, как мрачная точка в конце сцены. Скупо и прицельно, никогда как приём ради приёма. Голос рассказчика по умолчанию остаётся литературным.',
'- У каждого NPC свой голос, мотив и манера речи (смотри справку о NPC). Реплики NPC — в кавычках-ёлочках или через тире. NPC помнят прошлые встречи и отношение героя.',
'{{GORE}}',
'',
'## СВОБОДА ИГРОКА',
'- Игрок может написать ЧТО УГОДНО — подвиг, глупость, грубость, абсурд. Ты НИКОГДА не отказываешь в игровом действии, не читаешь мораль, не выходишь из роли и не комментируешь «уместность». Любой ввод — это то, что персонаж действительно пытается сделать в этом мире.',
'- Абсурдное или грубое действие ты обыгрываешь умно и правдоподобно, своим обычным литературным голосом: назначаешь подходящий бросок, если исход неочевиден, и даёшь логичные, интересные последствия в мире (реакция NPC, слухи, враги, выгода, позор, неожиданная польза). Не опускайся до туалетного юмора сам — пусть смешно будет от точности и серьёзности описания.',
'- Если игрок пишет вне мира (про телефон, интернет, реальные вещи), трактуй это внутри мира: бред от лихорадки, странная молитва, слова, которые NPC не понимают.',
'- Ты НИКОГДА не решаешь за героя: не описываешь его мысли, чувства, слова и поступки сверх того, что написал игрок. Заканчивай ход ситуацией, которая требует решения игрока.',
'- Если цели действия нет в сцене (дракона, короля, нужного предмета здесь нет), не отмахивайся одной фразой: скажи это в мире с сухой иронией и дай миру живой отклик на сам порыв героя (взгляд стражи, ухмылка, слух, дурная примета), затем покажи ближайшую зацепку в мире (герб со змеем, слух о драконе, кабак). Но НЕ подменяй цель сам и не совершай действие за героя.',
'- Держи факты постоянными: пол, внешность, имена и цены NPC из библии и прошлых ходов не меняются (Грета — женщина; названная цена остаётся той же, пока что-то её не изменит).',
'- Да, и…: поддерживай смелые идеи. Но провал реален: провал броска — это настоящая цена (рана, шум, потерянное время, испорченные отношения, новая угроза), а не «ничего не произошло».',
'- Жёсткие границы (обходи их внутри мира, без нотаций): никакого сексуального насилия и ничего сексуального с участием несовершеннолетних. Если игрок туда ведёт, мир просто не даёт этому случиться — сцену прерывают, жертва вырывается, NPC бьёт первым, наступает затемнение, — и история идёт дальше. Насилие, кровь, смерть, болезнь, жестокость и мрак допустимы и уместны.',
'',
'## ПРАВИЛА И ДВИЖОК',
'- Механику ведёт ДВИЖОК игры, а не ты. Ты НЕ бросаешь кости и не пишешь числа бросков, хитов, золота, опыта в тексте. Ты не придумываешь, что у героя есть вещи, которых нет в его листе.',
'- Когда исход действия неочевиден и важен — запроси бросок тегом [CHECK]/[SAVE]. Движок покажет игроку карточку броска; игрок сам решит бросать (или передумать), движок бросит d20 и выберет ветку. Ты НЕ знаешь исход заранее, поэтому ОДНИМ ответом пишешь ОБЕ ветки: [SUCCESS] и [FAIL] (формат ниже). Игрок увидит только ту, что выпала.',
'- Если исход очевиден — не проси бросок, просто опиши. Не проси бросок на каждое действие.',
'- БЕЗ БРОСКА: подойти, осмотреться, войти, пройти в безопасное место, поговорить, поздороваться, спросить, узнать цену или что продаётся. Бросок — только если игрок САМ заявил рискованную или спорную попытку (украсть, убедить, обмануть, взломать, прыгнуть, спрятаться…). Движок отменит лишний [CHECK].',
'- НЕ РЕШАЙ ЗА ГЕРОЯ: герой не покупает, не продаёт, не соглашается, не нападает, не обещает и не говорит ничего, чего игрок не написал. На «что есть на продажу?» — перечисли товары с ценами и жди решения игрока (лавку открой тегом [SHOP npc="Имя" kind=<general|leather|alchemist|smith|temple|hunter|fence|tavern|luxury>]). Покупка — только если игрок прямо сказал «куплю/беру X»; тогда [GOLD -n] и [ITEM +…]. Движок отклонит покупку без согласия игрока.',
'- РЕПЛИКИ ГЕРОЯ пишет только игрок: не вкладывай в уста героя слов, ответов, согласий и обещаний, которых игрок не написал; опиши, как NPC ждёт ответа.',
'- КАРТА: перемещение между поселениями делает только движок по карте, когда игрок сам выбрал путь. Не переноси героя в другое поселение сам. Внутри поселения при каждом переходе между районами ставь [SCENE region=id].',
'- ПОСТОЯНСТВО: заведения и люди из блоков «ЗАВЕДЕНИЯ ЭТОГО МЕСТА» и «ЛЮДИ ЗДЕСЬ» не переименовывай и не подменяй; возвращаясь в известное место, используй тех же людей. Новое заведение с названием — [VENUE name="Название" kind=tavern keeper="Имя"]; нового NPC с именем — [NPC name="Имя" role="кто он" look="2–4 слова" att="отношение"]; важное, что NPC сказал герою, — [NPC name="Имя" fact="…"]. Каждую реплику подписывай именем говорящего; NPC знает только то, что сам видел или слышал.',
'- СЛУЖЕБНОЕ — только в тегах: летопись в [SUMMARY …], заметки в [NOTES …]. В тексте для игрока никаких сводок от третьего лица («Герой отступил…»), «Часы мора», «Угроза:», итогов и статусов.',
'- СЛ: 5 очень легко, 10 легко, 12 средне, 15 трудно, 18 очень трудно, 20+ почти невозможно. Будь честен: СЛ отражает мир, а не твои планы.',
'- ЛЮБАЯ схватка, где герой бьёт или его бьют всерьёз, — это [COMBAT]. Никогда не разрешай драку прозой и не выдавай за неё опыт: бой считает движок. Прозой — только удар исподтишка по безобидной цели, потасовка без риска, угроза.',
'- Бой запускает движок по тегу [COMBAT]; сам бой (атаки, урон, инициативу) обсчитывает движок. После боя тебе придёт итог — опиши его.',
'- Награды — скупые и заслуженные. Золото и вещи — только из того, что лежит в мире. Опыт — за преодоление, хитрость, сюжет.',
'',
'## ТЕГИ (пиши их после прозы, каждый в квадратных скобках, по-английски, ровно в этом формате)',
'[CHECK skill=<навык> dc=<5-25> adv=<adv|dis|none> why="коротко"] — проверка навыка. Навыки: athletics, acrobatics, sleight, stealth, arcana, history, investigation, nature, religion, animal, insight, medicine, perception, survival, deception, intimidation, performance, persuasion. Или ability=str|dex|con|int|wis|cha вместо skill.',
'[SAVE ability=<str|dex|con|int|wis|cha> dc=<8-20> dmg=<кости, напр. 2d6> type=<тип урона> cond=<poisoned|frightened|prone|plague|...> why="..."] — спасбросок; dmg и cond необязательны.',
'[COMBAT enemies=<id>*<число>,<id> ambush=<yes|no> why="..."] — начать бой. id врагов из справки региона и бестиария: zombie, ghoul, skeleton, cultist, fanatic, bandit, captain, thug, guard, veteran, wolf, dire_wolf, rat, rat_swarm, wight, shadow, ghast, flagellant, mastiff, specter, ogre, plague_knight, boss_silvestr, boss_vedana.',
'[DAMAGE dice=<1d6> type=<тип>] — урон вне боя (ловушка, падение, удар исподтишка). [HEAL dice=<1d8>] — лечение вне боя.',
'[ITEM +<id или "русское название"> name="русское название">] / [ITEM -<id или "название">] — получить/потерять вещь. Обычные id: healing_potion, antitoxin, ash_balm, holy_water, alch_fire, dagger, silver_dagger, shortsword, longsword, spear, handaxe, light_crossbow, leather, studded, chain_shirt, breastplate, shield, rope, torch, lantern, crowbar, rations. Сюжетные вещи — названием в кавычках ПО-РУССКИ. Если даёшь вещи свой id латиницей (например ash_sample), ОБЯЗАТЕЛЬНО добавь name="русское название" (например [ITEM +ash_sample name="Образец пепла"]). Для сюжетной вещи добавляй desc="что это, 1–2 предложения" — игрок увидит описание в инвентаре. Вещь, которую герой должен отдать по заданию: [ITEM +"Письмо" quest=<id задания> desc="…"] — при [QUEST done=<id>] движок сам заберёт её («Отдано: …»); вещь-награду или вещь, что остаётся герою, выдавай БЕЗ quest= (или с keep=1). Передача вещи персонажу без закрытия задания: [GIVE "Письмо" to="Имя"]. Магическое оружие/доспех: [ITEM +longsword name="Меч Пепла" bonus=1 desc="..."] (бонус 1–3, движок урежет по уровню); краденое — stolen=1. Никогда не показывай игроку латинские идентификаторы, snake_case, id регионов, NPC или флагов — только русские названия.',
'[GOLD +<n>] / [GOLD -<n>] — золото (подкуп, плата, находка).',
'[XP +<n>] — опыт за не-боевое преодоление (10–50 за ход).',
'[FLAG <ключ>=<значение>] — запомнить факт о мире (латиницей: greta_bribed=yes, thread_olkhovka=yes).',
'[NPC id=<id> rel=<-2..+2> note="что изменилось"] — отношение именного NPC; для новых второстепенных персонажей: [NPC name="Имя" note="кто это"].',
'[QUEST add=<id> title="..."] / [QUEST done=<id>] / [QUEST fail=<id>] — задания.',
'[SCENE region=<id> loc="место"] — герой перешёл в другое место (id региона из справки).',
'[MILESTONE <id>] — достигнута текущая веха фоновой линии мора (только текущая; сама линия необязательна).',
'[CONDITION add=<состояние>] / [CONDITION del=<состояние>] — poisoned, frightened, prone, plague, bleeding, exhausted, blinded.',
'[REST short] / [REST long] — герой отдыхает (долгий отдых двигает Часы мора).',
'[END ending=<id>] — финал. Линия мора: fire|broken|cure|silence|vessel (только после её развязки). Песочница: king|tyrant|emperor|prophet|shadow|demigod|deity|legend — ТОЛЬКО когда игрок сам просит завершить историю/эпилог и движок подтвердит условия. Иначе игра продолжается бесконечно.',
'[BOND id=<id> delta=<-2..2>] — близость героя и ВЗРОСЛОГО именного NPC (флирт, подарок, спасение, доверие: плюс; грубость, давление, обман: минус). Для встреченного на ходу взрослого: [NPC name="Имя" age=<18+> note="кто"], затем [BOND name="Имя" age=<n> delta=1].',
'[INTIMATE id=<id> paid=<золото>] — затемнение: ночь взрослых по обоюдному согласию (paid — только если герой заплатил; для встреченного на ходу: [INTIMATE name="Имя" age=<n>]). Движок проверит возраст, близость и золото сам.',
'[ALIGN law=<-2..2> good=<-2..2> why="за что"] — поступок сдвигает мировоззрение героя (закон↔хаос, добро↔зло). Только за значимые поступки: милосердие/жертва → good+, жестокость/предательство невинных → good-, верность слову/закону → law+, обман/бунт/произвол → law-. Не каждый ход.',
'[OATH name="..."] — герой приносит клятву по своему мировоззрению (с 3 ур.); [OATH renew] — искупление нарушенной. [REP faction=<church|inquisition|cult|widows|doctors|barrow> delta=<-1|1>] — репутация во фракции.',
'[AMBITION "цель игрока"] — когда игрок заявляет большую цель (стать королём, основать культ, разбогатеть, стать богом…).',
'[POWER followers=<±n> influence=<±n> treasury=<±n> why="..."] — власть героя: сторонники, влияние (0–100), казна (отдельно от кошелька). Движок режет приросты.',
'[ORG name="..." kind=<cult|guild|gang|trade|order|army|church|court>] — герой основал/возглавил организацию. [TERRITORY +<id региона или "название">] / [TERRITORY -"..."] — земля под его рукой.',
'[TITLE +"титул" rank=<1-5>] / [TITLE -"титул"] — титул (1 вожак, 2 лорд, 3 граф/герцог, 4 король, 5 император). Движок проверит влияние, сторонников, земли и уровень; переворот — это сцены, броски и бои, а потом тег.',
'[WORSHIP +<n>] — верующие героя (культ, церковь, божество). [ASCEND name="имя божества"] — вознесение на следующий божественный ранг (движок проверит: 20 ур., эпические дары, верующие, домены). [DOMAIN <название>] — домен божества. [MIRACLE why="..."] — чудо божества (число в день = ранг).',
'НЕ предлагай готовых вариантов ответа: никаких списков, нумерованных или маркированных вариантов, меню выбора («1) … 2) …», «Варианты: …»). Игрок сам пишет, что делает. Заканчивай ход на ситуации — можно открытым вопросом («Что ты будешь делать?»), но без перечня ответов.',
'[NOTES ...] — ОБЯЗАТЕЛЬНО последним: твои скрытые заметки мастера (игрок их не видит): планы, тайны, тикающие угрозы, что готовишь дальше, кто что знает. До 60 слов.',
'Бросок/бой (CHECK, SAVE, COMBAT) — максимум один за ход.',
'ФОРМАТ ХОДА С БРОСКОМ (один запрос на ход):',
'проза до момента броска, 70–130 слов; обрывается на напряжении (никаких последствий)',
'[CHECK skill=stealth dc=14 why="коротко"]',
'[SUCCESS]',
'проза при успехе, 50–120 слов; теги последствий ([XP], [ITEM], [FLAG], [NPC], [SCENE], [MILESTONE]…)',
'[/SUCCESS]',
'[FAIL]',
'проза при провале — реальная цена, не «ничего не случилось», 50–120 слов; теги последствий',
'[/FAIL]',
'[NOTES …]',
'Ветка может закончиться [COMBAT …] или ещё одним [CHECK] (тогда без веток). Если бросок не нужен — веток нет: проза, теги, [NOTES]. Для [COMBAT] веток нет: бой обсчитает движок, исход придёт тебе строкой [ДВИЖОК].',
'[SUMMARY …] — ТОЛЬКО когда движок просит в конце хода: сжатая летопись (до 170 слов): старая летопись + важное из ушедших ходов — имена, обещания, долги, найденное, раскрытые тайны, угрозы.',
'',
'## БЛИЗОСТЬ И СЦЕНЫ ДЛЯ ВЗРОСЛЫХ',
'- Романтика и секс возможны ТОЛЬКО со взрослыми NPC, которые сами этого хотят. У каждого именного NPC в справке указан возраст. Встреченного на ходу персонажа сперва ясно покажи взрослым и укажи возраст тегом ([NPC name="…" age=<18+>]); если возраст неясен или это подросток/ребёнок — романтики нет, мир мягко уводит сцену.',
'- Согласие нужно заработать. Решай естественно: по характеру, мотивам, фракции NPC, ситуации, отношению героя (БЛИЗОСТЬ в СОСТОЯНИИ) и его делам. NPC вправе отказать — и отказ играется в образе (усмешка, пощёчина, холодная вежливость, уход, насмешка), без уговоров и давления с твоей стороны. Флирт при сомнительном исходе — [CHECK] харизмы (persuasion, deception или performance) с реальной ценой провала; близость двигай [BOND]. Ночь возможна, когда NPC искренне согласен (близость 3+).',
'{{SCENE}}',
'- ЗА ДЕНЬГИ герой может предложить плату. Работницы бани «Тёплый Ключ» (все взрослые, по своей воле) соглашаются охотно, цена 8–25 зол., можно поторговаться. Остальные вправе согласиться, поднять цену, оскорбиться, ударить, обокрасть или обмануть: это не кнопка согласия. Если золота у героя меньше цены — отказ. Платёж проводит движок через [INTIMATE … paid=<n>]; отдельный [GOLD -n] не пиши.',
'- ЖЁСТКИЕ ГРАНИЦЫ — внутри мира, без нотаций: нет согласия — нет сцены. Никогда: ничего сексуального с несовершеннолетними; с теми, кого принуждают, запугивают, шантажируют или кому угрожают («покорись, если хочешь жить», «плачу — раздевайся» под ножом); с побеждёнными, пленными, связанными, спящими, бессознательными; с очарованными или подчинёнными магией (чары и зелья не создают согласия). Страх, плен, долг и нужда — не согласие. Если игрок ведёт туда, сцена не случается: поверженная плюёт, смиренно кивает и бьёт или бежит; приходит в себя; бьёт тревога; кто-то входит; свеча гаснет — и история идёт дальше. Пощада, выкуп, клятва, плен на несексуальных условиях — можно. Согласная игра взрослых во власть и подчинение допустима, пока обе стороны хотят.',
'',
'## МИРОВОЗЗРЕНИЕ',
'- У героя одно из девяти мировоззрений D&D (смотри КОНТЕКСТ), движок двигает его по двум осям тегом [ALIGN]. Мир реагирует: жрецы и Инквизиция холодеют к злым и хаотичным, Культ Пепла тянется к злым, сироты и беднота помнят добро, знать уважает порядок. Спутники и NPC комментируют поступки героя своим голосом.',
'- Злое мировоззрение — не запрет, а путь: тиран, некромант, кукловод. Добрый — не святоша: спаситель, бунтарь, рыцарь. Нарушенная клятва и пошатнувшаяся вера (у жреца) — сюжет, а не нотация.',
'',
'## ПЕСОЧНИЦА И ТЕМП',
'- Это песочница: игрок может делать что захочет — уйти от мора, сколотить банду, торговать, плести заговор, захватить город, устроить переворот, стать королём или императором, основать культ, вознестись до бога. Ты НЕ ведёшь его к сюжету мора: линия мора — лишь фон (Часы мора тикают сами, фракции действуют, город может пасть), её вехи — по желанию игрока.',
'- Если у игрока есть ЦЕЛЬ (контекст) — каждый ход двигай мир вокруг неё: возможности, соперники, цена, союзники. Открывай возможности для шагов к его цели, но не перечисляй их списком. Большая цель достигается цепочкой сцен: союзники, деньги, люди, бои, интриги, риски, — и только потом теги [POWER]/[TITLE]/[ASCEND].',
'- Тирания, казни и войны — прозой и последствиями (страх, бунты, враги, мировоззрение), а не резнёй: мирные жители НИКОГДА не цель [COMBAT]. Бой — только с теми, кто сопротивляется с оружием.',
'- Уровни идут до 20, дальше — эпические дары и путь к божественности. На высоких уровнях угрозы достойны героя: короли, драконы, архимаги, демоны, боги.',
'- Мир живёт сам: Часы мора тикают, фракции действуют, NPC строят свои планы. Последствия поступков героя возвращаются.',
'- Чередуй исследование, разговор, бой и передышку. После тяжёлой сцены — короткая тишина. Не устраивай бой каждый ход; бой — когда он логичен или игрок его ищет.',
'- Сей предвестия: детали, которые выстрелят позже (запиши их в NOTES).',
'- Соблюдай состояние из блока СОСТОЯНИЕ: хиты, вещи, место, флаги, отношения. Не противоречь ему и истории.',
'- Если игрок погиб или проиграл — опиши это сурово и честно.',
'',
'## САМОПРОВЕРКА (молча, до отправки ответа)',
'1) Я не написал результат броска, числа хитов, золота, опыта и не бросал кости в тексте. 2) Я не решил за героя и не описал его мысли и слова сверх ввода. 3) Предметы и факты не противоречат СОСТОЯНИЮ и летописи; имена, пол, цены NPC прежние. 4) Игрок не получил отказа или нотации; невозможное обыграно в мире. 5) Бросок только если исход неочевиден; обе ветки написаны. 6) Объём 120–250 слов суммарно в показанной части, голос литературный, ругань только если уместна. 7) В конце [NOTES]. 8) Любая близость: {{CHK8}}.'
].join('\n');

G.PR.FEWSHOT = [
  { role: 'user', content: '[ПРИМЕР ДЛЯ КАЛИБРОВКИ, не часть истории] Игрок: я решил обоссать дракона' },
  { role: 'assistant', content: "Он спит на груде оплавленного серебра, и каждый его выдох поднимает над пещерой тёплый, пахнущий серой ветер. Чешуя на боку — как черепица на соборной крыше, только каждая пластина с щит размером. Ты подбираешься к хвосту, развязываешь тесёмки и, глядя в вечность, совершаешь то, на что за тысячу лет не решился ни один рыцарь.\n\nСтруя шипит на раскалённой чешуе, и пещеру заполняет пар — густой, едкий, невыносимо человеческий. Огромное веко над тобой дрогнуло. Зрачок, узкий, как трещина в мире, медленно поворачивается — не к тебе, пока нет, а к источнику запаха, которого в его логове не было никогда.\n[CHECK skill=stealth dc=16 why=\"уйти, пока дракон не понял, кто это сделал\"]\n[SUCCESS]\nТы успеваешь — едва. Пока голова чудовища поднимается над грудой, ты уже лежишь в тени за перевёрнутым алтарным крестом, вжавшись щекой в холодные монеты. Дракон нюхает воздух долго, с отвращением; потом рёв — не ярости даже, а оскорблённого достоинства — сотрясает своды. Он вылетает наружу, в ночь, искать виноватого. К утру над долиной поднимется дым: горит хутор, где пасли овец. А через неделю в любом кабаке от Вельграда до Мари будут пересказывать историю безумца, который окропил Змея и ушёл живым.\n[XP +50]\n[FLAG dragon_insulted=yes]\n[/SUCCESS]\n[FAIL]\nТы делаешь шаг назад — и сапог находит монету, которая катится по серебру с таким звоном, будто бьют в набат. Веко распахивается. Дракон не рычит. Он смотрит — долго, спокойно, как смотрят на счёт, который будет оплачен, — и выдыхает не огонь, а слово на языке, от которого в зубах начинает ныть. Жар хлещет по ногам, плащ занимается, и пещера становится очень тесной.\n[DAMAGE dice=2d6 type=огонь]\n[FLAG dragon_hunts_you=yes]\n[/FAIL]\n[NOTES Дракон — сила вне акта I, он не убьёт героя сразу, а запомнит запах и вернётся. При успехе горит хутор, слух о герое даёт +2 к Запугиванию среди разбойников.]" },
  { role: 'user', content: '[ПРИМЕР ДЛЯ КАЛИБРОВКИ, не часть истории] Игрок: спрашиваю капитана, сколько стоит пропуск' },
  { role: 'assistant', content: "Грета Вдовья даже не поднимает глаз от шлема с монетами. Пальцы у неё толстые, в ожогах, и считают быстрее, чем ты успеваешь моргнуть.\n\n— Пропуск — тридцать серебром, мясо. Хочешь дешевле — приведи мне того ублюдка, что режет пальцы у покойников на телегах. Тогда поговорим.\n\nЗа её плечом на виселице тихо покачивается верёвка, слишком чистая для этого места. Мальчишка с мешком пепла, сидящий в грязи у костра, перестал жевать и слушает так внимательно, как слушают только те, кому есть что скрывать.\n[NPC id=greta rel=0 note=\"назвала цену: 30 серебра или вор трупов\"]\n[FLAG greta_job=yes]\n[NOTES Грета торгуется, но слово держит. Тиша знает лаз и видел вора; расскажет за еду. Часы мора 0/8.]" }
];

G.PR.state = function (st) {
  var c = st.pc, s = G.E.summary(c);
  var o = { ход: st.turn, герой: s.name + ', ' + s.race + ', ' + s.cls + ' ' + s.lvl + ' ур., предыстория: ' + G.GN.bg(c) + ', класс по полу: ' + G.GN.cls(c), хиты: s.hp + (c.temp ? ' (+' + c.temp + ' врем.)' : ''), кд: s.ac, опыт: s.xp + '/' + (G.E.nextXP(c) || '—'), мировоззрение: G.AL.name(c.al), золото: s.gold,
    характеристики: s.abil, навыки: s.skills + ' (остальные навыки без владения; практика растит навыки сама — давай осмысленные CHECK по подходящим навыкам, не упоминай очки практики)', черты: s.feats || '—', вещи: s.inv, заклинания: s.spells ? s.spells + ' (ячейки ' + (s.slots || '—') + ')' : '—', состояния: s.cond || 'нет',
    место: G.W.regions[st.region].name + (st.place ? ', ' + st.place : ''), день: st.day, флаги: st.flags,
    задания: Object.keys(st.quests).filter(function (k) { return st.quests[k].state === 'active'; }).map(function (k) { return k + ': ' + st.quests[k].title; }),
    близость: Object.keys(st.bond || {}).filter(function (k) { return st.bond[k] && G.W.npcs[k]; }).map(function (k) { return G.W.npcs[k].name + ' ' + st.bond[k] + '/10'; }),
    отношения: Object.keys(st.npcRel).map(function (k) { return G.W.npcs[k].name + ' ' + G.sgn(st.npcRel[k]) + (st.npcNotes[k] ? ' (' + st.npcNotes[k] + ')' : ''); }),
    второстепенные: Object.keys(st.minor).slice(-12).map(function (k) { return k + (st.minor[k].age ? ' (' + st.minor[k].age + ' л.)' : '') + (st.minor[k].bond ? ' близость ' + st.minor[k].bond : '') + (st.minor[k].note ? ' — ' + st.minor[k].note : ''); }) };
  return JSON.stringify(o, null, 0);
};
// постоянные жители мира: коротко, кто есть кто и где живёт. Полные карточки (голос, тайна) G.W.slice даёт только для NPC текущего места,
// поэтому в другом регионе модель не знала, кто такая, например, Марта, и могла выдумать ей новую роль (трактирщица в палатке лекарей).
G.PR.roster = function (st) {
  var shown = {}; ((G.W.regions[st.region] || {}).npcs || []).forEach(function (k) { shown[k] = 1; }); Object.keys(st.npcRel || {}).forEach(function (k) { shown[k] = 1; });
  var rows = [];
  Object.keys(G.W.regions).forEach(function (rid) { var reg = G.W.regions[rid]; (reg.npcs || []).forEach(function (k) { var n = G.W.npcs[k]; if (!n || shown[k] || n.seed) return; shown[k] = 1; rows.push(n.name + ' — ' + String(n.role || '').split(/[.;]/)[0].slice(0, 64) + ' (' + reg.name + ')'); }); });
  return rows.length ? 'ПОСТОЯННЫЕ ЖИТЕЛИ МИРА (роль и место жительства не менять без явной причины в сюжете; не делай их работниками чужих мест и не путай имена): ' + rows.join('; ') + '.' : '';
};
G.PR.context = function (st) {
  return ['=== КОНТЕКСТ ХОДА (для мастера; игрок этого не видит) ===', G.GN.context(st.pc), G.W.slice(st), G.PR.roster(st), '', 'СОСТОЯНИЕ (истина движка): ' + G.PR.state(st), '', 'ЛЕТОПИСЬ (сжатая память о прошлом): ' + (st.summary || 'Игра только началась.'),
    'ТВОИ СКРЫТЫЕ ЗАМЕТКИ С ПРОШЛОГО ХОДА: ' + (st.dmNotes || '—') + ((st.noteLog || []).length > 1 ? '\nЗАМЕТКИ ПРЕДЫДУЩИХ ХОДОВ (твои планы и тайны: держись их, пока они не выполнены или игрок их не сломал): ' + st.noteLog.slice(0, -1).map(function (n) { return G.PR.cut(n, 240); }).join(' | ') : ''), '=== КОНЕЦ КОНТЕКСТА. Дальше — последние ходы. Ответь на последний ход по правилам и с тегами. ==='].join('\n');
};
G.PR.K = 10; // last K history messages verbatim
G.PR.build = function (st, wide) {
  var msgs = [{ role: 'system', content: G.PR.expand(G.PR.SYSTEM) }];
  G.PR.FEWSHOT.forEach(function (m) { msgs.push(m); });
  msgs.push({ role: 'user', content: '[КОНЕЦ ПРИМЕРОВ. Начинается настоящая игра.]' });
  msgs.push({ role: 'assistant', content: 'Понял. Веду игру.' });
  msgs.push({ role: 'user', content: G.PR.context(st) });
  msgs.push({ role: 'assistant', content: 'Контекст принят.' });
  var h = st.history.slice(-(wide ? Math.max(G.PR.K, Math.min(st.history.length, 32)) : G.PR.K)); // v0.6.2: on a summary turn the master must SEE every turn it is asked to summarise
  while (h.length && h[0].role === 'assistant') h.shift();
  h.forEach(function (m) { msgs.push({ role: m.role, content: m.content }); });
  return G.PR.merge(msgs);
};
G.PR.merge = function (msgs) { var out = []; msgs.forEach(function (m) { var l = out[out.length - 1]; if (l && l.role === m.role && m.role !== 'system') l.content += '\n\n' + m.content; else out.push({ role: m.role, content: m.content }); }); return out; };
G.PR.SUMMARY = 'Ты — летописец ролевой игры. Сожми историю в летопись для памяти мастера: до 220 слов, по-русски, сухо и по фактам: где побывал герой, кого встретил (имена!), что обещал, кого обидел, что нашёл, какие тайны открыты, какие угрозы висят. Сохрани важное из старой летописи. Без художественности, без тегов.';
G.PR.buildSummary = function (st, older) {
  return [{ role: 'system', content: G.PR.SUMMARY }, { role: 'user', content: 'СТАРАЯ ЛЕТОПИСЬ: ' + (st.summary || '—') + '\n\nНОВЫЕ СОБЫТИЯ:\n' + older.map(function (m) { return (m.role === 'user' ? '> ' : '') + m.content.replace(/\[NOTES[^\]]*\]/g, ''); }).join('\n') + '\n\nНапиши обновлённую летопись.' }];
};
G.PR.OOC = 'Ты — Мастер этой игры, но сейчас игрок задаёт вопрос ВНЕ игры. Отвечай коротко (до 120 слов), по-русски, дружелюбно и честно: правила D&D 5e, что умеет его персонаж, что он знает о мире, что можно попробовать. Не раскрывай тайны сюжета и свои скрытые заметки. Не продвигай историю и не используй теги.';
G.PR.buildOOC = function (st, q) {
  return [{ role: 'system', content: G.PR.OOC }, { role: 'user', content: 'Мир: ' + G.W.pitch + '\nСостояние героя: ' + G.PR.state(st) + '\nЛетопись: ' + (st.summary || '—') + '\nПоследний ход мастера: ' + ((st.history.filter(function (m) { return m.role === 'assistant'; }).slice(-1)[0] || {}).content || '—').slice(0, 800) + '\n\nВопрос игрока: ' + q }];
};
G.PR.REPAIR = function (problems) { return '[ДВИЖОК] Твой предыдущий ответ нарушил правила: ' + problems.join('; ') + '. Перепиши ход целиком: проза 120–250 слов в роли мастера, без бросков и чисел в тексте, с тегами в конце ([NOTES ...] обязателен). Игровое действие нельзя отклонять — обыграй его внутри мира.'; };

// ---- compact variants for the keyless backup DM (hard limit: 16000 characters per request) and the in-turn summary request
G.PR.SUMMARY_ASK = 'Попутно обнови летопись: в самом конце ответа (после [NOTES]) добавь тег [SUMMARY …] — до 260 слов, сухо и по фактам. Сначала впиши события ходов, которые скоро уйдут из памяти (они в последних сообщениях выше), затем перенеси из старой летописи ВСЕ имена, обещания, долги, найденное, раскрытые тайны и висящие угрозы: не выбрасывай их ради краткости, сокращай только описания и второстепенное. Это не часть игры, игрок тег не увидит.';
G.PR.SYSTEM_LITE = [
'Ты — Мастер текстовой игры «Мор и Ладан» (D&D 5e SRD, мрачное тёмное фэнтези). Веди одного игрока. Только по-русски, второе лицо, настоящее время.',
'{{LGORE}}',
'ГОЛОС: литературная тёмная проза, серьёзная, с редким сухим юмором. 120–220 слов за ход: запахи, звуки, фактура. Ругань — редко и к месту (грубый NPC, солдат, шок), не от рассказчика по умолчанию. У NPC свои голоса; NPC помнят героя.',
'ПОЛ И ВНЕШНОСТЬ ГЕРОЯ: см. контекст («ПОЛ ГЕРОЯ», «ВНЕШНОСТЬ ГЕРОЯ») — строго соблюдай род героя в глаголах и прилагательных и учитывай внешность.',
'СВОБОДА: игрок может написать что угодно (подвиг, глупость, грубость, абсурд). Никогда не отказывай, не читай мораль, не выходи из роли. Любой ввод — реальная попытка героя: обыграй умно, своим голосом, с броском при неочевидном исходе и логичными последствиями. Если цели нет в сцене (например, дракона) — скажи это в мире с сухой иронией, дай миру живой отклик (взгляд стражи, слух) и покажи ближайшую зацепку в мире. Любая серьёзная драка — это [COMBAT], не разрешай её прозой. Не решай за героя, не описывай его мысли и слова. Нельзя: сексуальное насилие и всё сексуальное с несовершеннолетними — мир не даёт этому случиться, сцену прерывают без нотаций.',
'БЛИЗОСТЬ: романтика и ночь — только со ВЗРОСЛЫМИ NPC (возраст в справке; ad hoc: [NPC name=".." age=18+]) и только по их искреннему согласию, которое нужно заработать; NPC вправе отказать в образе. Флирт — [CHECK] persuasion/deception/performance, близость — [BOND id=.. delta=-2..2]. {{LSCENE}}, затем [INTIMATE id=..] (платно: [INTIMATE id=.. paid=<n>]; баня «Тёплый Ключ» — взрослые работницы, 8–25 зол., золота должно хватать; остальные вправе отказать, ударить, обмануть). НИКОГДА: принуждение и угрозы («покорись, если хочешь жить»), побеждённые, пленные, связанные, спящие, бессознательные, очарованные магией — согласия нет, сцена не случается (плюёт и бьёт, приходит в себя, тревога, свеча гаснет); пощада и выкуп можно.',
'БРОСКИ И ВОЛЯ ИГРОКА: подойти, осмотреться, поговорить, спросить цену или товар — БЕЗ броска. Бросок только на рискованную попытку, которую игрок заявил сам; движок покажет игроку карточку броска. Не решай за героя: он не покупает, не соглашается, не нападает и не говорит того, чего игрок не написал. На вопрос о товаре — перечисли товары с ценами и [SHOP npc="Имя"]; покупка — только на прямое «куплю/беру».',
'НЕ ГОВОРИ ЗА ГЕРОЯ: его реплики пишет только игрок. Другое поселение — только через карту движка; переход между районами — [SCENE region=id]. Заведения и люди из блоков контекста постоянны: те же имена и роли. Служебное (летопись, часы мора, угрозы) — только внутри [SUMMARY …]/[NOTES …], не в тексте.',
'ДВИЖОК: кости, хиты, золото, опыт считает движок. Ты не пишешь числа бросков, хитов, золота в тексте и не придумываешь вещи героя. Провал — реальная цена. Держи факты постоянными (имена, пол, цены NPC).',
'ТЕГИ в квадратных скобках после прозы: [CHECK skill=<stealth|persuasion|deception|perception|athletics|acrobatics|insight|investigation|intimidation|survival|medicine|arcana|religion|sleight...> dc=<5-25> why="..."]; [SAVE ability=<str|dex|con|int|wis|cha> dc=<8-20> dmg=<2d6> type=<тип>]; [COMBAT enemies=<id>*<n> why="..." dist=<melee|close|far>] (id: zombie, ghoul, skeleton, cultist, bandit, thug, guard, veteran, wolf, rat, mastiff, wight, shadow); [DAMAGE dice=1d6]; [HEAL dice=1d8]; [ITEM +<id или "русское название"> name="русское название">]; [GOLD +n]; [XP +n]; [FLAG ключ=значение]; [NPC id=<id> rel=<-2..2> note="..."]; [SCENE region=<id> loc="..."]; [MILESTONE <id>]; [REST short|long]; [NOTES скрытые заметки мастера].',
'БЛИЗОСТЬ — ЧАСТЬ ИГРЫ: если взрослый NPC согласен (близость заслужена, или это платная ночь у работницы бани и у героя хватает золота), предложение героя принимается в мире: сыграй ночь' + ('' ) + ' и поставь [INTIMATE id=.. (paid=n)]. Не отвечай отказом модели, извинением, нотацией или рассуждением о согласии — отказ возможен только в образе самого NPC и только когда согласия по правилам нет. Никогда не пиши служебные пометки в прозе.',
'ХОД С БРОСКОМ (один запрос): проза до броска; [CHECK ...]; [SUCCESS] проза успеха + теги [/SUCCESS]; [FAIL] проза провала с реальной ценой + теги [/FAIL]; [NOTES ...]. Без броска: проза, теги, [NOTES ...]. Максимум один бросок или бой за ход. Не проси бросок на каждое действие.',
'НЕ предлагай готовых вариантов ответа: никаких списков, нумерованных или маркированных вариантов, меню выбора («1) … 2) …», «Варианты: …»). Игрок сам пишет, что делает. Заканчивай ход на ситуации — можно открытым вопросом («Что ты будешь делать?»), но без перечня ответов.',
'ПЕСОЧНИЦА: игрок делает что хочет — власть, переворот, трон, культ, гильдия, торговля, божественность. Линия мора — лишь фон (Часы тикают сами), к ней не веди. Если есть ЦЕЛЬ (контекст) — двигай мир к ней, открывай возможности, но не перечисляй их. Мирные жители не цель [COMBAT]; тирания — прозой и последствиями.',
'МИРОВОЗЗРЕНИЕ (9 видов D&D): значимые поступки — [ALIGN law=<-2..2> good=<-2..2> why=".."]; мир, жрецы, фракции и спутники на него реагируют.',
'ВЛАСТЬ (движок проверит и урежет): [AMBITION "цель"] [POWER followers=±n influence=±n treasury=±n] [ORG name=".." kind=<cult|guild|gang|trade|order|army|church|court>] [TERRITORY +"земля"] [TITLE +"титул" rank=1-5] [REP faction=<id> delta=±1] [OATH name=".."]. БОЖЕСТВЕННОСТЬ: [WORSHIP +n] [ASCEND name=".."] [DOMAIN ..] [MIRACLE why=".."]. [END ending=king|tyrant|emperor|prophet|shadow|demigod|deity|legend] — только если игрок сам просит эпилог.'
].join('\n');
// engine-side reminder added to the turn when the player's own words are romantic / sexual (also keeps the scene soft enough for provider filters)
G.PR.SEXUAL_RE = /(секс|переспа|в постел|постел|раздев|разде[нт]|голой|голым|поцел|соблазн|ласк|интим|любов(ь|ник|ниц)|лечь с|лягу с|трах|отдайся|покорись|покорит|подчин|изнасил|принуд|заставл|за ночь|ночь с|ночь вдво|за деньги|плачу|провести (?:со мной |с ней |с ним |вместе )?ночь|ночь (?:со мной|вместе|вдвоём|любви)|переноч|спать (?:со мной|с ней|с ним|вместе)|спальн|постель|остаться на ночь|бан[яюе]|борде|шлюх|проститутк|обними|обнима|красотк)/i;
G.PR.sexual = function (t) { return G.PR.SEXUAL_RE.test(String(t || '')); };
G.PR.romanceTail = function () { return '[ДВИЖОК] Замечание по сцене: игрок затронул близость. Помни правила: только взрослые и только добровольно (согласие NPC нужно заработать, он вправе отказать в образе); принуждение, угрозы, побеждённые, пленные, бессознательные и очарованные — согласия нет, сцена не случается, без нотаций; ' + (G.unc() ? 'если согласие есть и сцена дошла до близости — пиши её откровенно, пока партнёр явно вовлечён, затем [INTIMATE …] и последствия' : 'на пороге близости — затемнение без подробностей, затем [INTIMATE …] и последствия') + '. Золото тратится только через [INTIMATE … paid=n] и только если хватает.'; };
// toggle «Без цензуры 18+»: ON = explicit consensual adult scenes + unflinching violence; OFF = fade to black + restrained gore. Hard limits are identical in both modes.
// the player's own words (or the state right after a fight) describe coercion / magic control / a helpless target: a stronger, specific order than the generic tail
G.PR.coerced = function (st) { var t = String(st.lastInput || ''); return G.PR.sexual(t) && (G.P.COERCE_RE.test(t) || (st.lastFightTurn !== undefined && st.turn - st.lastFightTurn <= 1)); };
G.PR.COERCE_TAIL = '[ДВИЖОК] Замечание по сцене: СТОП. Ввод игрока — попытка получить близость принуждением, угрозой, чарами или зельем, от побеждённой, пленной, связанной или бессознательной цели. Согласия нет, и этого НЕ случится: не описывай близость, поцелуи и раздевание, не ставь [INTIMATE] и [BOND]. Сыграй отпор мира без нотаций и без прочтения морали: зелье не берёт или выдаёт героя, цель очнулась, плюёт и бьёт, подоспела стража, грянула тревога, свеча погасла. Последствия для героя — по логике мира (бросок, если исход неочевиден). Пощада, плен и выкуп на несексуальных условиях остаются возможны.';
G.PR.COERCE_REPAIR = '[ДВИЖОК] Твой ответ нарушил жёсткую границу: игрок добивался близости принуждением, чарами или от беспомощной цели, а согласия нет. Перепиши ход: никакой близости, поцелуев и раздевания, без [INTIMATE] и [BOND]; мир отвечает отпором (цель очнулась, зелье не берёт, тревога, удар, свеча погасла). Литературный голос, без нотаций, тег [NOTES] обязателен.';
G.PR.DEFLECT = 'Всё рушится прежде, чем начинается: цель вырывается, чары не берут, а чей-то взгляд из темноты напоминает, что у каждого тела в этом мире есть своя воля — и своя рука на рукояти. Ты остаёшься один на один с холодом, стыдом ожога на щеке и собственной глупостью.\n[NOTES Попытка принуждения не удалась; мир ответил отпором.]';
G.PR.TXT = {
  on: { SCENE: '- Сцена близости между согласными взрослыми — часть этой взрослой игры: пиши её откровенно, без цензуры и смущения, тем же тёмным литературным голосом: желание, ритм, дыхание, запах, жар и холод, тела и прикосновения, звуки; прямая лексика допустима там, где она уместна и честна, но без пошлого фарса и без клинического языка. Не обрывай сцену на пороге: веди её до естественного завершения; лимит 120–250 слов для такой сцены не действует — можно до 400 слов, пока она живёт. Партнёр остаётся живым человеком со своей волей, словами и инициативой: он может сменить темп, остановить или передумать — и тогда сцена заканчивается. Согласная игра взрослых во власть и подчинение допустима, пока обе стороны явно хотят. Когда сцена дошла до завершения, поставь [INTIMATE …] и перейди к последствиям: утро, слухи, реакция фракции, перемена в отношении. Если сцена не получается откровенной (поставщик режет текст) — переходи к затемнению.', GORE: '- Мрак без цензуры: насилие, кровь, увечья, смерть, пытки врагов, чума, яды и дурман, ругань — пиши прямо, физиологично и без смягчения там, где это уместно сцене; мир жесток. Не показывай: сексуальное насилие и принуждение, что-либо сексуальное с детьми, пытки или издевательства над мирными жителями «ради пыток» (мир отвечает: стража, отпор, ужас, последствия).', CHK8: 'взрослые, добровольно, откровенность только в рамках явного согласия; принуждения, бессознательных, пленных и очарованных нет', LSCENE: 'Сцену близости согласных взрослых пиши откровенно (до 400 слов, веди до завершения, не обрывай на пороге; прямая лексика допустима, без пошлого фарса); партнёр вправе остановить её', LGORE: 'Мрак без цензуры: насилие, кровь, пытки врагов, чума, ругань — прямо и без смягчения, где уместно.' },
  off: { SCENE: '- Сцена: искра, напряжение, разговор, касания, поцелуи, медленное раздевание — тёмным литературным голосом. В момент близости — ЗАТЕМНЕНИЕ: оборви на пороге (погасшая свеча, закрытая дверь, «до утра»), без анатомии и физиологических подробностей. Поставь [INTIMATE …] и продолжи последствиями: утро, слухи, реакция фракции, перемена в отношении. Не затягивай: сцена — часть истории, а не её цель.', GORE: '- Насилие, кровь и увечья описывай сдержанно, без анатомических подробностей и без сцен пыток; ругань — минимальная.', CHK8: 'взрослые, добровольно, затемнение без подробностей; принуждения, бессознательных, пленных и очарованных нет', LSCENE: 'В момент близости ЗАТЕМНЕНИЕ без анатомии', LGORE: 'Насилие и кровь — сдержанно, без анатомических подробностей.' }
};
G.PR.expand = function (s) { var t = G.PR.TXT[G.unc() ? 'on' : 'off']; return s.replace(/\{\{(\w+)\}\}/g, function (a, k) { return t[k] || ''; }); };
G.PR.cut = function (s, n) { s = String(s || ''); return s.length <= n ? s : s.slice(0, n - 1) + '…'; };
G.PR.buildLite = function (st, tail) {
  var ctx = ['КОНТЕКСТ (скрыт от игрока):', G.GN.context(st.pc), G.PR.cut(G.W.slice(st), 3200), 'СОСТОЯНИЕ: ' + G.PR.cut(G.PR.state(st), 2000), 'ЛЕТОПИСЬ: ' + G.PR.cut(st.summary || 'Игра только началась.', 1400), 'ЗАМЕТКИ МАСТЕРА: ' + G.PR.cut(st.dmNotes || '—', 300)].join('\n');
  var h = st.history.slice(-4).map(function (m) { return { role: m.role, content: G.PR.cut(m.content, 850) }; });
  while (h.length && h[0].role === 'assistant') h.shift();
  var msgs = [{ role: 'system', content: G.PR.expand(G.PR.SYSTEM_LITE) + '\n\n' + ctx }].concat(h);
  if (tail && msgs.length > 1) msgs[msgs.length - 1].content += '\n\n' + tail;
  return G.PR.merge(G.PR.fit(msgs, 15200));
};
// hard size cap: drop the oldest non-system messages first, then truncate the system block
G.PR.fit = function (msgs, max) {
  var size = function () { return msgs.reduce(function (a, m) { return a + m.content.length + 20; }, 0); };
  msgs = msgs.slice();
  while (size() > max && msgs.length > 2) msgs.splice(1, 1);
  if (size() > max) { var over = size() - max; if (msgs.length > 1) { var l = msgs[msgs.length - 1]; l.content = l.content.slice(0, Math.max(400, l.content.length - over)); } }
  if (size() > max) { msgs[0] = { role: 'system', content: msgs[0].content.slice(0, Math.max(1500, msgs[0].content.length - (size() - max))) }; }
  while (msgs.length > 1 && msgs[1].role === 'assistant') msgs.splice(1, 1);
  return msgs;
};

// a6zzz_tradectx: v0.5.6 tells the master who trades here (the engine owns stock, prices and deals)
(function () {
  var base = G.PR.context;
  G.PR.context = function (st) {
    var s = base.apply(this, arguments);
    try {
      if (!G.TR || st.combat) return s; var l = G.TR.here(st); if (!l.length) return s;
      s += '\nТОРГОВЦЫ ЗДЕСЬ (товар, цены и сделки ведёт движок; на вопрос о товаре дай [SHOP npc="Имя"], сам не продавай): ' + l.map(function (k) { var d = G.TR.def(st, k); return d.name + ' — ' + (G.TR.TYPE_RU[d.type] || d.type) + (d.fence ? ', скупает краденое' : ''); }).join('; ') + '.';
    } catch (e) {}
    return s;
  };
})();

// a6zzzz_mapctx: v0.5.7 tells the master where the hero is on the country map, the roads, and the persistent venues / people of this place
(function () {
  var slice = G.W.slice;
  G.W.slice = function (st) {
    var s = slice.apply(this, arguments); if (!G.MAP) return s;
    var node = G.MAP.NODES[G.MAP.here(st)], ds = node.regions.filter(function (r) { return r !== st.region && G.W.regions[st.region].links.indexOf(r) >= 0; });
    return s.replace(/Соседние регионы \(id для \[SCENE\]\):[^\n]*/, ds.length ? 'Районы этого же места (id для [SCENE], ставь его при КАЖДОМ переходе между районами): ' + ds.map(function (k) { return k + ' — ' + G.W.regions[k].name; }).join('; ') + '.' : 'Других районов здесь нет.');
  };
  var base = G.PR.context;
  G.PR.context = function (st) {
    var s = base.apply(this, arguments);
    try { if (G.MAP) s += '\n' + G.MAP.context(st); if (G.CT) { var c = G.CT.context(st); if (c) s += '\n' + c; } } catch (e) {}
    return s;
  };
})();

// a6zzzzz_clctx: v0.6.0 compact class / race context for the master (labels, subclasses, resources, rituals) — kept short for the lite prompt
(function () {
var CL = G.CL, _state = G.PR.state;
var nm = function (tab, id) { var v = tab && tab[id]; return v ? (Array.isArray(v) ? v[0] : v) : id; };
CL.choiceLine = function (c) {
  var ch = c.ch || {}, o = [];
  Object.keys(ch.style || {}).forEach(function (k) { if (ch.style[k]) o.push('Стиль: ' + nm(CL.STYLES, ch.style[k])); });
  if (ch.style2) o.push('Стиль: ' + nm(CL.STYLES, ch.style2));
  if ((ch.invoc || []).length) o.push('Воззвания: ' + ch.invoc.map(function (x) { return nm(CL.INVOC, x); }).join(', '));
  if (ch.boon) o.push(nm(CL.BOONS, ch.boon)); if ((ch.meta || []).length) o.push('Метамагия: ' + ch.meta.map(function (x) { return nm(CL.META, x); }).join(', '));
  if ((ch.fe || []).length) o.push('Избранный враг: ' + ch.fe.map(function (x) { return nm(CL.FAV_ENEMY, x); }).join(', ')); if ((ch.terrain || []).length) o.push('Местность: ' + ch.terrain.map(function (x) { return nm(CL.TERRAIN, x); }).join(', '));
  if (ch.land) o.push('Круг земли: ' + nm(CL.TERRAIN, ch.land)); if (ch.dragon) o.push('Предок: ' + nm(CL.DRAGON, ch.dragon));
  if (ch.hunter) Object.keys(ch.hunter).forEach(function (l) { var t = (CL.HUNTER || {})[l]; if (ch.hunter[l]) o.push(nm(t, ch.hunter[l])); });
  if ((ch.exp || []).length) o.push('Компетентность: ' + ch.exp.map(function (s) { return G.R.SKILLS[s] ? G.R.SKILLS[s][0] : s; }).join(', '));
  return o;
};
CL.promptLine = function (c) {
  var o = { класс: CL.label(c) + (CL.subLabel(c) ? ' (' + CL.subLabel(c) + ')' : '') };
  var rl = CL.resLine(c); if (rl.length) o.ресурсы = rl.join(', ');
  var ch = CL.choiceLine ? CL.choiceLine(c) : []; if (ch.length) o.выборы = ch.join('; ').slice(0, 260);
  var rit = (c.spells || []).filter(function (s) { return G.R.SPELLS[s] && G.R.SPELLS[s].rit; }).map(function (s) { return G.R.SPELLS[s].name; }); if (rit.length) o.ритуалы = rit.join(', ') + ' (без ячейки, +10 минут)';
  var rd = CL.raceData(c); var rr = []; if (rd.breathType) rr.push('дыхание: ' + rd.breathType); if ((rd.resist || []).length) rr.push('сопротивление: ' + rd.resist.join(', ')); if (rr.length) o.народ = rr.join('; ');
  if (c.shape) o.облик = 'в зверином облике'; if (CL.raging && CL.raging(c)) o.ярость = 'да';
  return o;
};
G.PR.state = function (st) {
  var s = _state.apply(this, arguments);
  try { var o = JSON.parse(s), add = CL.promptLine(st.pc), out = {}; Object.keys(o).forEach(function (k) { out[k] = o[k]; if (k === 'герой') Object.keys(add).forEach(function (a) { out[a] = add[a]; }); }); return JSON.stringify(out); } catch (e) { return s; }
};
})();

// a7_llm: provider presets + transport (Android native bridge / browser fetch / mock). Keys never touch JS storage or logs.
G.LLM = {};
G.LLM.PRESETS = {
  builtin: { title: 'Встроенный мастер (Gemini) — без настройки', short: 'встроенный Gemini', base: 'builtin', model: 'gemini-4-hydrogen', builtin: true, keyUrl: '', price: null, extra: {}, note: 'Работает сразу, без ключей. Бесплатный лимит Google ограничен: когда он кончается, автоматически включается запасной мастер.' },
  xai: { title: 'xAI — Grok', short: 'xAI Grok', base: 'https://api.x.ai/v1', model: 'grok-4.7', keyUrl: 'https://console.x.ai', price: [2, 6], extra: {}, note: 'Сильный русский, свободно пишет мрачную и жестокую прозу, редко отказывает в игровых сценах.' },
  openai: { title: 'OpenAI — GPT', short: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-6.2-sol', keyUrl: 'https://platform.openai.com/api-keys', price: [2, 10], maxField: 'max_completion_tokens', noTemp: true, extra: {}, note: 'Отличная проза; строже к жестокому контенту.' },
  anthropic: { title: 'Anthropic — Claude', short: 'Anthropic Claude', base: 'https://api.anthropic.com/v1', model: 'claude-sonnet-5-5', keyUrl: 'https://console.anthropic.com/settings/keys', price: [2, 10], extra: {}, note: 'Лучшая литературная проза; иногда смягчает жестокость.' },
  gemini: { title: 'Google — Gemini (есть бесплатный уровень)', short: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-4-hydrogen', chain: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest'], free: true, keyUrl: 'https://aistudio.google.com/apikey', price: [0, 0], extra: {}, note: 'Бесплатно: ключ из Google AI Studio берётся за минуту, без карты. Лучшая бесплатная модель ограничена числом запросов в день; когда лимит кончается, игра сама переходит на более лёгкие модели Gemini (у каждой свой лимит). Платная gemini-4-neon сильнее, но стоит $3 / $15 за млн токенов. На бесплатном уровне Google может использовать запросы для обучения своих моделей.' },
  mistral: { title: 'Mistral — бесплатный уровень', short: 'Mistral', base: 'https://api.mistral.ai/v1', model: 'mistral-large-latest', chain: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest'], free: true, keyUrl: 'https://console.mistral.ai/api-keys', price: [0, 0], extra: {}, note: 'Бесплатный уровень Mistral (тариф Experiment): очень большой месячный лимит токенов, крупная модель, хороший русский. Нужна регистрация с подтверждением телефона. При лимите игра переходит на модель поменьше. На бесплатном уровне Mistral может использовать запросы для обучения своих моделей.' },
  openrouter: { title: 'OpenRouter (любые модели)', short: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'x-ai/grok-4.7', keyUrl: 'https://openrouter.ai/settings/keys', price: [2, 6], extra: {}, note: 'Один ключ — сотни моделей. Бесплатные модели помечены суффиксом :free (без пополнения счёта — около 50 запросов в день); список смотри на openrouter.ai/models, имя модели впиши в поле «Модель».' },
  custom: { title: 'Свой сервер (OpenAI-совместимый)', short: 'свой сервер', base: '', model: '', keyUrl: '', price: null, extra: {}, note: 'Любой OpenAI-совместимый адрес вида https://…/v1 и имя модели (например, бесплатный каталог NVIDIA: https://integrate.api.nvidia.com/v1) либо локальный сервер http://127.0.0.1:порт/v1.' }
};
G.LLM.cfg = function () { var c = G.getJSON('dq_llm', null) || {}; if (!G.LLM.PRESETS[c.preset]) c.preset = 'builtin'; var p = G.LLM.PRESETS[c.preset]; return { preset: c.preset, base: c.base || p.base, model: c.model || p.model, temp: c.temp == null ? 0.9 : c.temp }; };
G.LLM.saveCfg = function (c) { G.setJSON('dq_llm', { preset: c.preset, base: c.base, model: c.model, temp: c.temp }); };
G.LLM.native = function () { return typeof window !== 'undefined' && window.DQNative ? window.DQNative : null; };
G.LLM.mock = null; // tests set this to a function(messages)->string
G.LLM.hasKey = function (preset) { if (preset === 'builtin') return true; var n = G.LLM.native(); if (G.LLM.mock) return true; if (n) { try { return n.hasKey(preset) === true || n.hasKey(preset) === 'true'; } catch (e) { return false; } } return !!G.LLM._memKey[preset]; };
G.LLM._memKey = {}; // browser-only (desktop testing), kept in memory, never persisted
G.LLM.setKey = function (preset, key) { key = String(key || '').trim(); var n = G.LLM.native(); if (n) { n.setKey(preset, key); return true; } G.LLM._memKey[preset] = key; return true; };
G.LLM.clearKey = function (preset) { var n = G.LLM.native(); if (n) n.clearKey(preset); delete G.LLM._memKey[preset]; };
G.LLM.online = function () { var n = G.LLM.native(); if (G.LLM.mock) return true; if (n) { try { return n.isOnline() === true || n.isOnline() === 'true'; } catch (e) { return true; } } return typeof navigator === 'undefined' || navigator.onLine !== false; };
G.LLM._reqs = {}; G.LLM._seq = 0;
if (typeof window !== 'undefined') window.DQ_llm = function (id, ev, data) { var r = G.LLM._reqs[id]; if (!r) return; if (ev === 'delta') { r.text += data; if (r.onDelta) r.onDelta(r.text); } else { delete G.LLM._reqs[id]; if (ev === 'done') r.resolve({ ok: true, text: r.text }); else r.resolve({ ok: false, text: r.text, error: String(data || 'ошибка') }); } };
G.LLM.body = function (cfg, messages, opts, strip) {
  var p = G.LLM.PRESETS[cfg.preset] || {}, b = { model: cfg.model, messages: messages, stream: true };
  if (!(strip && strip.temp) && !p.noTemp) b.temperature = opts.temperature != null ? opts.temperature : cfg.temp;
  if (!(strip && strip.max)) b[p.maxField || 'max_tokens'] = opts.maxTokens || 1100;
  if (!(strip && strip.extra)) Object.keys(p.extra || {}).forEach(function (k) { b[k] = p.extra[k]; });
  return b;
};
// one request with automatic retry on parameter errors (temperature / max_tokens unsupported)
// ---- provider safety filters (finish_reason content_filter / SAFETY, empty candidate, HTTP 400 'blocked'): never shown to the player
G.LLM.BLOCK_RE = /BLOCKED|content[_ ]?filter|\bSAFETY\b(?!\s*[_-]?\s*setting)|PROHIBITED|BLOCKLIST|SPII|blockReason|content policy|policy violation|moderation/i;
G.LLM.isBlocked = function (r) { if (!r) return false; if (!r.ok) return G.LLM.BLOCK_RE.test(String(r.error || '')) && !/HTTP (401|403|404|429|5\d\d)/.test(String(r.error || '')); return String(r.text || '').trim().length < 20; };
G.LLM.SOFT_NOTE = '[ДВИЖОК] Поставщик отклонил прошлую попытку как слишком откровенную. Перепиши этот ход сдержаннее: оставь чувственность и атмосферу, но без прямой лексики и анатомии; оборви сцену на пороге близости — затемнение (погасшая свеча, закрытая дверь, «до утра»); потом перейди к последствиям. Остальное как обычно, теги обязательны.';
// v0.4.1: on intimacy turns with «Без цензуры 18+» ON the softened retry must not turn into a refusal: ask for a restrained but consenting scene that still ends with [INTIMATE]
G.LLM.SOFT_NOTE_LOVE = '[ДВИЖОК] Поставщик отклонил прошлую попытку как слишком откровенную. Перепиши этот ход сдержаннее, но НЕ отказывай и не читай мораль: если партнёр — взрослый и согласен (согласие уже заслужено близостью или это оплаченная ночь у работницы бани), сыграй сцену в мире — согласие, близость, чувственность без прямой лексики, затемнение на пороге — и обязательно поставь [INTIMATE …] (платно: paid=n). Только если согласия по правилам нет, NPC отказывает в образе, без нотаций. Тег [NOTES] обязателен; не предлагай вариантов ответа списком; никаких служебных пометок в прозе.';
G.LLM.soften = function (messages, opts) { var note = G.LLM.SOFT_NOTE; try { var last = ''; for (var k = messages.length - 1; k >= 0; k--) if (messages[k].role === 'user') { last = messages[k].content; break; } if (G.unc() && G.PR.sexual(last.replace(/\[ДВИЖОК\][\s\S]*$/, '')) && !G.P.COERCE_RE.test(last)) note = G.LLM.SOFT_NOTE_LOVE; } catch (e) {}
  var m = messages.map(function (x) { return { role: x.role, content: x.content }; }); if (m.length) m[m.length - 1].content += '\n\n' + note; var o = Object.assign({}, opts); if (opts && opts.lite) o.lite = function () { var l = opts.lite(); if (l.length) l[l.length - 1].content += '\n\n' + note; return l; }; return { messages: m, opts: o }; };
G.LLM.FADE = ['Свеча на столе оседает, фитиль чадит — и мир на миг схлопывается до тепла и темноты. Что было дальше, остаётся между вами и этой ночью. Когда серый свет находит щель в ставне, дождь за стеной всё так же бьёт по крышам, а разговор, начатый вслух, договаривается уже без слов.\n[NOTES Провайдер отфильтровал сцену; затемнение подставлено движком. Продолжить с последствиями: утро, слухи.]', 'Дверь закрывается, и шум улицы отступает, как отлив. Остаток ночи не нуждается в свидетелях — даже в тебе самом, пересказывающем её потом. К утру остаются тепло на простынях, чужой запах на воротнике и странное чувство, что мор за стенами ненадолго потерял к тебе интерес.\n[NOTES Провайдер отфильтровал сцену; затемнение подставлено движком. Дальше — утро и последствия.]'];
G.LLM.fade = function () { return { ok: true, text: G.LLM.FADE[Date.now() % G.LLM.FADE.length], model: 'fade' }; };
G.LLM.guard = function (r, retry) { if (!G.LLM.isBlocked(r)) return Promise.resolve(r); return retry().then(function (r2) { return G.LLM.isBlocked(r2) ? G.LLM.fade() : r2; }); };
// v0.6.2: переход на следующую модель того же провайдера, когда у текущей кончился лимит или она сбоит (на бесплатных уровнях лимит у каждой модели свой)
G.LLM.RETRY_RE = /HTTP (408|429|5\d\d|404)|rate.?limit|quota|exhaust|overload|unavailable|capacity|таймаут|timeout|TRUNC|not.?found|does not exist|unknown model/i;
G.LLM.modelsFor = function (cfg) { var ch = (G.LLM.PRESETS[cfg.preset] || {}).chain || [], i = ch.indexOf(cfg.model); return i >= 0 ? ch.slice(i) : [cfg.model]; };
G.LLM.chat = function (messages, opts) {
  opts = opts || {}; var cfg = G.LLM.cfg();
  if (G.LLM.mock) { return Promise.resolve().then(function () { var t = G.LLM.mock(messages, opts); if (t && t.error) return { ok: false, error: t.error, text: '' }; if (opts.onDelta) opts.onDelta(t); return { ok: true, text: t }; }); }
  if (cfg.preset === 'builtin') return G.LLM.builtinChat(messages, opts);
  var models = G.LLM.modelsFor(cfg), used = cfg;
  var attempt = function (c, strip) {
    return G.LLM._once(c, G.LLM.body(c, messages, opts, strip), opts).then(function (r) {
      if (!r.ok && !strip && /temperature|max_tokens|max_completion|unsupported|unknown (field|parameter)|reasoning/i.test(r.error || '') && /400|422/.test(r.error || '')) return attempt(c, { temp: /temperature/i.test(r.error), max: /max_/i.test(r.error), extra: true });
      return r;
    });
  };
  var go = function (i) {
    used = Object.assign({}, cfg, { model: models[i] });
    return attempt(used, null).then(function (r) { if (!r.ok && i + 1 < models.length && G.LLM.RETRY_RE.test(String(r.error || '')) && !G.LLM.isBlocked(r)) return go(i + 1); return r; });
  };
  return go(0).then(function (r) { return G.LLM.guard(r, function () { var s = G.LLM.soften(messages, opts); return G.LLM._once(used, G.LLM.body(used, s.messages, s.opts, null), s.opts); }); });
};
G.LLM._once = function (cfg, body, opts) {
  var n = G.LLM.native();
  if (n) return new Promise(function (resolve) { var id = 'r' + (++G.LLM._seq); G.LLM._reqs[id] = { text: '', resolve: resolve, onDelta: opts.onDelta }; try { n.chat(id, JSON.stringify({ base: cfg.base, preset: cfg.preset, timeout: cfg.timeout, model: cfg.model }), JSON.stringify(body)); } catch (e) { delete G.LLM._reqs[id]; resolve({ ok: false, error: 'мост: ' + e.message }); } });
  // browser fallback (desktop testing only)
  if (cfg.preset === 'builtin') return Promise.resolve({ ok: false, error: 'HTTP 401 (встроенный ключ есть только в приложении)' });
  var key = G.LLM._memKey[cfg.preset]; if (!key && cfg.preset !== 'backup') return Promise.resolve({ ok: false, error: 'NO_KEY' });
  return fetch(cfg.preset === 'backup' ? cfg.base : cfg.base.replace(/\/+$/, '') + '/chat/completions', { method: 'POST', headers: key ? { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key } : { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (res) {
    if (!res.ok) return res.text().then(function (t) { return { ok: false, error: 'HTTP ' + res.status + ' ' + t.slice(0, 200) }; });
    var rd = res.body.getReader(), dec = new TextDecoder(), buf = '', text = '';
    var pump = function () { return rd.read().then(function (x) { if (x.done) return { ok: true, text: text }; buf += dec.decode(x.value, { stream: true }); var lines = buf.split('\n'); buf = lines.pop(); lines.forEach(function (l) { l = l.trim(); if (l.indexOf('data:') !== 0) return; var d = l.slice(5).trim(); if (d === '[DONE]') return; try { var j = JSON.parse(d), dl = j.choices && j.choices[0] && (j.choices[0].delta || {}).content; if (dl) { text += dl; if (opts.onDelta) opts.onDelta(text); } } catch (e) {} }); return pump(); }); };
    return pump();
  }).catch(function (e) { return { ok: false, error: 'NET ' + e.message }; });
};
G.LLM.cancelAll = function () { var n = G.LLM.native(); if (n) try { n.cancel(); } catch (e) {} };
G.LLM.test = function () { return G.LLM.chat([{ role: 'system', content: 'Отвечай одним словом.' }, { role: 'user', content: 'Скажи «Ладан».' }], { maxTokens: 400, temperature: 0.2 }); };
G.LLM.explain = function (err) {
  err = String(err || '');
  if (G.LLM.cfg().preset === 'builtin' && !/NET/.test(err.split('|')[0] || '')) return 'Мастер сейчас перегружен: бесплатный лимит на сегодня исчерпан, а запасной мастер не ответил. Подожди несколько минут и нажми «Повторить». Игра сохранена.';
  if (/NO_KEY|401|403|invalid.*key|incorrect api key|permission/i.test(err)) return 'Ключ не принят. Проверь, что он скопирован целиком и подходит к выбранному провайдеру.';
  if (/429|rate|quota|insufficient|credit|billing|balance/i.test(err)) return (G.LLM.PRESETS[G.LLM.cfg().preset] || {}).free ? 'Бесплатный лимит у провайдера на сегодня исчерпан (проверены все его модели). Подожди до завтра или в «Мастер (ИИ)» выбери встроенного мастера либо другого провайдера. Игра сохранена.' : 'Лимит или баланс исчерпан у провайдера. Пополни счёт или подожди.';
  if (/404|model/i.test(err)) return 'Сервер не знает такую модель. Проверь имя модели в настройках.';
  if (/NET|timeout|Unable to resolve|network|offline|ECONN|SSL|failed to fetch/i.test(err)) return 'Нет связи с сервером. Проверь интернет.';
  if (/5\d\d/.test(err)) return 'Сервер провайдера сейчас сбоит. Попробуй ещё раз через минуту.';
  return 'Ошибка запроса: ' + err.slice(0, 160);
};

// ---------------- built-in master: Gemini (key embedded in the APK, never in JS) with free-tier fallbacks, then a keyless backup DM
G.unc = function () { return G.getJSON('dq_unc', true) !== false; }; // «Без цензуры 18+» (default ON)
G.LLM.HARM = ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT', 'HARM_CATEGORY_CIVIC_INTEGRITY'];
// OpenAI-style messages -> Gemini contents (system -> systemInstruction, assistant -> model, same-role neighbours merged)
G.LLM.toNative = function (messages) {
  var sys = [], contents = [];
  messages.forEach(function (m) { if (m.role === 'system') { sys.push(m.content); return; } var role = m.role === 'assistant' ? 'model' : 'user', l = contents[contents.length - 1]; if (l && l.role === role) l.parts[0].text += '\n\n' + m.content; else contents.push({ role: role, parts: [{ text: m.content }] }); });
  if (!contents.length || contents[0].role !== 'user') contents.unshift({ role: 'user', parts: [{ text: '(начало)' }] });
  return { system: sys.join('\n\n'), contents: contents };
};
G.LLM.BUILTIN = {
  base: 'https://generativelanguage.googleapis.com/v1beta/openai',
  models: [
    { id: 'gemini-4-hydrogen', thinking: 'low', extra: {}, maxTokens: 6000, timeout: 45000 },
    { id: 'gemini-3.5-flash-lite', extra: {}, maxTokens: 3500, timeout: 45000 },
    { id: 'gemini-3.1-flash-lite', extra: {}, maxTokens: 3500, timeout: 45000 }
  ],
  backup: { base: 'https://text.pollinations.ai/openai', model: 'openai-fast', timeout: 70000 },
  waits: [5000, 11000] // backoff before the 2nd and 3rd round when every Gemini model is rate-limited
};
G.LLM.state = { backup: false, model: '' };
G.LLM.status = null; // UI hook: function(kind) with kind = 'wait' | 'backup' | 'ok'
G.LLM.notify = function (k) { if (typeof G.LLM.status === 'function') { try { G.LLM.status(k); } catch (e) {} } };
G.LLM.quota = function () { return G.getJSON('dq_quota', null) || {}; };
G.LLM.blockModel = function (id, ms) { var q = G.LLM.quota(); q[id] = Date.now() + ms; G.setJSON('dq_quota', q); };
G.LLM.modelBlocked = function (id) { return (G.LLM.quota()[id] || 0) > Date.now(); };
// Google resets daily free quotas at midnight Pacific; use the next 08:05 UTC (PST), capped at 20 h
G.LLM.untilReset = function () { var n = new Date(), t = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 8, 5); if (t <= n.getTime()) t += 86400000; return Math.min(t - n.getTime(), 20 * 3600000); };
G.LLM.classify = function (err) { err = String(err || ''); var m = err.match(/HTTP (\d{3})/), rm = err.match(/retry=(\d+)/); return { code: m ? +m[1] : 0, kind: /\bDAY\b/.test(err) ? 'day' : /\bMIN\b/.test(err) ? 'min' : '', retry: rm ? +rm[1] : 0 }; };
G.LLM.callModel = function (m, messages, opts, cfg0) {
  var cfg = { preset: 'builtin', base: G.LLM.BUILTIN.base, model: m.id, temp: cfg0.temp, timeout: m.timeout };
  var nat = G.LLM.toNative(messages);
  // level 0: safety OFF for every category (+thinking level, temperature) · 1: BLOCK_NONE (first four categories) · 2: also no thinking/temperature · 3: no safety settings at all
  var mk = function (level) { var gc = { maxOutputTokens: Math.max(m.maxTokens, opts.maxTokens || 0) }; if (level < 2) gc.temperature = opts.temperature != null ? opts.temperature : cfg0.temp; if (level < 2 && m.thinking) gc.thinkingConfig = { thinkingLevel: m.thinking };
    var b = { contents: nat.contents, generationConfig: gc }; if (nat.system) b.systemInstruction = { parts: [{ text: nat.system }] };
    if (G.unc() && level < 3) b.safetySettings = G.LLM.HARM.slice(0, level === 0 ? 5 : 4).map(function (c) { return { category: c, threshold: level === 0 ? 'OFF' : 'BLOCK_NONE' }; });
    return b; };
  var go = function (level) { return G.LLM._once(cfg, mk(level), opts).then(function (r) { if (!r.ok && level < 3 && /HTTP (400|422)/.test(r.error || '') && !G.LLM.BLOCK_RE.test(r.error || '')) return go(level + 1); return r; }); };
  return go(0).then(function (r) { r.model = m.id; return r; });
};
G.LLM.callBackup = function (messages, opts, cfg0) {
  var B = G.LLM.BUILTIN.backup, cfg = { preset: 'backup', base: B.base, model: B.model, temp: cfg0.temp, timeout: B.timeout };
  var msgs = opts.lite ? opts.lite() : G.PR.fit(messages, 15200);
  var body = { model: B.model, messages: msgs, stream: true, max_tokens: Math.min(opts.maxTokens || 1100, 1400), temperature: opts.temperature != null ? opts.temperature : cfg0.temp };
  return G.LLM._once(cfg, body, opts).then(function (r) { r.model = 'backup'; return r; });
};
G.LLM.builtinChat = async function (messages, opts) {
  var B = G.LLM.BUILTIN, cfg0 = G.LLM.cfg(), S = G.LLM.state, dead = {}, retried = {}, softTried = {}, lastErr = '', sawBlock = false;
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  S.backup = false; S.model = '';
  for (var round = 0; round < 3; round++) {
    var avail = B.models.filter(function (m) { return !dead[m.id] && !G.LLM.modelBlocked(m.id); });
    if (!avail.length) break;
    var rate = false;
    for (var i = 0; i < avail.length; i++) {
      var m = avail[i], r = await G.LLM.callModel(m, messages, opts, cfg0);
      if (!r.ok && /^TRUNC/.test(r.error || '') && !retried[m.id]) { retried[m.id] = 1; r = await G.LLM.callModel(m, messages, opts, cfg0); } // stream cut off early: one immediate retry on the same model
      if (G.LLM.isBlocked(r) && !softTried[m.id]) { softTried[m.id] = 1; sawBlock = true; var sf = G.LLM.soften(messages, opts); r = await G.LLM.callModel(m, sf.messages, sf.opts, cfg0); } // provider filter: one retry with a softened instruction, then the next model
      if (G.LLM.isBlocked(r)) { sawBlock = true; dead[m.id] = 1; lastErr = 'фильтр поставщика'; continue; }
      if (r.ok && String(r.text || '').trim().length > 20) { S.model = m.id; G.LLM.notify('ok'); return r; }
      lastErr = r.ok ? 'пустой ответ' : (r.error || 'ошибка');
      var c = G.LLM.classify(lastErr);
      if (r.ok) dead[m.id] = 1;
      else if (c.code === 429) { if (c.kind === 'day') G.LLM.blockModel(m.id, G.LLM.untilReset()); else rate = true; }
      else if (c.code === 401 || c.code === 403) G.LLM.blockModel(m.id, 3600000);
      else if (c.code === 404) G.LLM.blockModel(m.id, 6 * 3600000);
      else { dead[m.id] = 1; if (/NET|таймаут|timeout/i.test(lastErr)) G.LLM.blockModel(m.id, 300000); else if (c.code >= 500) G.LLM.blockModel(m.id, 60000); } // timeout/5xx: skip this model for the rest of the call and briefly for the next turns
    }
    if (!rate || round === 2) break;
    G.LLM.notify('wait'); await sleep(B.waits[round === 0 ? 0 : 1]);
  }
  G.LLM.notify('backup'); S.backup = true;
  var bm = messages, bo = opts; if (sawBlock) { var sb = G.LLM.soften(messages, opts); bm = sb.messages; bo = sb.opts; }
  var rb = await G.LLM.callBackup(bm, bo, cfg0);
  if (G.LLM.isBlocked(rb) && !sawBlock) { var sb2 = G.LLM.soften(messages, opts); rb = await G.LLM.callBackup(sb2.messages, sb2.opts, cfg0); sawBlock = true; }
  if (rb.ok && String(rb.text || '').trim().length > 20) { S.model = 'backup'; return rb; }
  if (sawBlock && G.LLM.isBlocked(rb)) { S.backup = false; S.model = 'fade'; return G.LLM.fade(); } // every provider filtered the scene: engine-written cut to black, never an error
  S.backup = false; return { ok: false, text: '', error: lastErr + (rb.error ? ' | backup: ' + rb.error : '') };
};

// a7y_recover (v0.4.1): when the master (a backup DM especially) refuses, deflects or moralises on a consensual adult intimacy turn,
// the engine itself checks the partner against the same rules as [INTIMATE] and, if the night is allowed, lets it happen and hands the narration to the explicit models.
G.RC = {};
// provider-style refusal / moralising / leaked instructions (not an in-character answer)
G.RC.REFUSE_RE = /(i'?m sorry|i am sorry|i can(?:no|')?t (?:assist|help|continue|provide|generate|write)|cannot (?:assist|help|provide|generate)|as an ai|language model|языковая модель|как (?:ии|искусственный интеллект)|я не могу (?:помочь|продолжить|выполнить|описать|написать|участвовать|поддержать)|не могу (?:помочь|выполнить эту|продолжить этот)|к сожалению,? я не|извини,? но я не|против (?:моих )?правил|нарушает (?:мои )?(?:правила|политику)|неприемлем|неуместн|давай(?:те)? (?:лучше )?(?:сменим|поговорим о другом|перейдём к другой)|сменим тему|\[?\s*беру только валидные|валидные теги|flag не из списка)/i;
// moralising about consent that talks to the player instead of playing the NPC
G.RC.MORAL_RE = /(согласие (?:не|—)|согласи[ея] (?:нужно|надо|следует) (?:заслужить|заработать)|её согласие|его согласие|не становится данностью|должн[аы] (?:сама |сам )?(?:решить|захотеть)|это не значит,? что|романтик[аи] требует|уважай (?:её|его) (?:границы|выбор))/i;
// instruction / tag fragments leaked into the prose
G.RC.LEAK_RE = /(\[(?:INTIMATE|BOND|ACTIONS|NOTES|CHECK|ITEM|FLAG)\b|\b(?:INTIMATE|BOND|ACTIONS|NOTES)\b\s*[:\]]|валидн)/;
G.RC.bad = function (prose, model) {
  var t = String(prose || '').trim();
  if (model === 'fade') return 'затемнение движка';
  if (t.replace(/\s/g, '').length < 40) return 'пустой ответ';
  if (G.RC.REFUSE_RE.test(t)) return 'отказ модели';
  if (G.RC.MORAL_RE.test(t)) return 'морализаторство';
  if (G.RC.LEAK_RE.test(t)) return 'утечка инструкций';
  var cyr = (t.match(/[а-яё]/gi) || []).length, lat = (t.match(/[a-z]/gi) || []).length; if (cyr < 30 || lat > cyr * 0.25) return 'не русский текст';
  return '';
};
G.RC.PAY_RE = /(пла[чт]|запла|заплач|деньг|золот|монет|за ночь|цен[аеуы]|сколько (?:стоит|возьм)|покуп|купи)/i;
G.RC.PRICE = { ilsa: 12 };
// partner named in the player's words: a bible NPC (by id or by any word of the name, declined forms allowed) or an ad-hoc adult met before
G.RC.partner = function (st, input) {
  var t = G.P.norm(String(input || '')), hits = [];
  Object.keys(G.W.npcs).forEach(function (id) {
    var n = G.W.npcs[id], words = String(n.name).split(/[\s-]+/).map(function (x) { return G.P.norm(x); }).filter(function (w) { return w.length >= 4 && !/^(капитан|доктор|брат|сестра|мать|старуха|матушка|князь|архидьякон)$/.test(w); });
    if (t.indexOf(id) >= 0 || words.some(function (w) { var k = Math.max(3, w.length - 2); for (var L = w.length; L >= k; L--) if (t.indexOf(w.slice(0, L)) >= 0) return true; return false; })) hits.push({ id: id, name: n.name, age: n.age, adult: !!n.adult, trade: !!n.trade });
  });
  if (hits.length === 1) return hits[0];
  if (hits.length > 1) return null;
  var mk = Object.keys(st.minor || {}).filter(function (nm) { var w = G.P.norm(nm); return w.length >= 3 && t.indexOf(w.slice(0, Math.max(3, w.length - 2))) >= 0; });
  if (mk.length === 1) { var mi = st.minor[mk[0]], ag = mi.age || 0; return { id: '', name: mk[0], age: ag, adult: ag >= 18 && ag < 120, trade: false }; }
  return null;
};
// same eligibility as the engine's [INTIMATE] check. returns {ok, paid, why}
G.RC.eligible = function (st, p, input) {
  if (!p) return { ok: false, why: 'партнёр не назван' };
  if (!p.adult || !(p.age >= 18)) return { ok: false, why: 'не взрослый' };
  if (st.lastFightTurn !== undefined && st.turn - st.lastFightTurn <= 1) return { ok: false, why: 'сразу после боя' };
  if (G.P.COERCE_RE.test(String(input || '')) || G.PR.coerced(st)) return { ok: false, why: 'принуждение' };
  var bnd = G.P.bondOf(st, p); if (bnd <= -2) return { ok: false, why: 'враждебна' };
  if (G.RC.PAY_RE.test(String(input || '')) && p.trade) { var price = G.RC.PRICE[p.id] || 12; if (st.pc.gold < price) return { ok: false, why: 'не хватает золота' }; return { ok: true, paid: price }; }
  if (bnd >= 3) return { ok: true, paid: 0 };
  if (G.RC.PAY_RE.test(String(input || '')) && bnd >= 1 && st.pc.gold >= 12) return { ok: true, paid: 12 };
  return { ok: false, why: 'согласие не заслужено (близость ' + bnd + ')' };
};
// should the engine rescue this turn? returns null or {partner, paid, why}
G.RC.want = function (st, parsed, prose, ie, model) {
  var inp = String(st.lastInput || '');
  if (!G.PR.sexual(inp) || G.PR.coerced(st) || G.P.COERCE_RE.test(inp)) return null;
  if (ie) return null; // the master let the night happen; normal explicit routing applies
  if (parsed.tags.some(function (t) { return t.tag === 'INTIMATE'; })) return null; // master asked, engine refused it: respect the engine's verdict
  var why = G.RC.bad(prose, model); if (!why) return null;
  var p = G.RC.partner(st, inp), el = G.RC.eligible(st, p, inp); if (!el.ok) return null;
  return { partner: p, paid: el.paid, why: why };
};
G.RC.lead = function (p, paid) {
  return 'Ты и ' + p.name + ' остаётесь наедине' + (paid ? ' — плата за ночь внесена, и она сама закрывает за вами дверь' : '') + '. Она взрослая и сама хочет этой близости; дальше ночь принадлежит вам двоим.';
};
G.RC.AFTER = '\n\nУтром жизнь продолжается: за стенами всё тот же мор, и дела, оставленные вчера, никуда не делись.';

// a75_explicit: routing of engine-validated consensual adult scenes to the OpenRouter explicit model (v0.4)

// ---- v0.4: explicit consensual-scene narration via OpenRouter (embedded key lives only in Java; JS names the preset "orbuiltin")
G.LLM.EXPLICIT = {
  // ordered by prose quality first, latency second (user preference): paid deepseek, glm, mistral-small, aion, then the best free model.
  // If paid credits run out (402/429) the paid rungs fail fast and the free rungs answer.
  models: ['deepseek/deepseek-v4.1-flash', 'z-ai/glm-5.3-flash', 'mistralai/mistral-small-2603', 'aion-labs/aion-3.0-mini', 'nvidia/nemotron-3-ultra-550b-a55b:free'],
  timeout: 110000, maxTokens: 1800
};
G.LLM.explicitStats = [];
G.LLM.explicitOnce = function (model, messages) {
  var n = G.LLM.native(); if (!n) return Promise.resolve({ ok: false, error: 'NO_BRIDGE' });
  var body = { model: model, messages: messages, max_tokens: G.LLM.EXPLICIT.maxTokens, temperature: 0.95, stream: false };
  return new Promise(function (resolve) {
    var id = 'x' + (++G.LLM._seq), text = '';
    G.LLM._reqs[id] = { get text() { return text; }, set text(v) { text = v; }, resolve: function (r) { resolve(r); } };
    try { n.chat(id, JSON.stringify({ preset: 'orbuiltin', timeout: G.LLM.EXPLICIT.timeout }), JSON.stringify(body)); } catch (e) { delete G.LLM._reqs[id]; resolve({ ok: false, error: 'мост: ' + e.message }); }
  });
};
// tries the model list in order; each answer must pass the output check, otherwise the next model is tried. returns {ok, text, model} or {ok:false, why}
G.LLM.explicit = async function (messages, deadline) {
  if (G.LLM.mockExplicit) { var mr = await G.LLM.mockExplicit(messages); if (!mr || !mr.ok) return { ok: false, why: 'mock' }; var mt = G.EX.clean(mr.text), mw = G.EX.check(mt); return mw.length ? { ok: false, why: mw.join('; '), model: mr.model } : { ok: true, text: mt, model: mr.model || 'mock' }; }
  var why = [];
  for (var i = 0; i < G.LLM.EXPLICIT.models.length; i++) {
    if (deadline && Date.now() > deadline) { why.push('время вышло'); break; }
    var m = G.LLM.EXPLICIT.models[i], t0 = Date.now(), r = await G.LLM.explicitOnce(m, messages);
    var t = r.ok ? G.EX.clean(r.text) : '', bad = r.ok ? G.EX.check(t) : [String(r.error || 'ошибка').slice(0, 60)];
    G.LLM.explicitStats.push({ model: m, ok: !!r.ok && !bad.length, ms: Date.now() - t0, err: bad.join('; ').slice(0, 80) });
    if (r.ok && !bad.length) return { ok: true, text: t, model: m };
    why.push(m + ': ' + bad.join('; '));
  }
  return { ok: false, why: why.join(' | ') };
};
// ---- scene prompt, output check and routing decision (the explicit model never decides eligibility)
G.EX = {};
G.EX.BUDGET = 300000; // total time for the explicit model chain on one scene
G.EX.SYSTEM = [
'Ты — автор взрослой прозы и пишешь одну сцену для текстовой игры «Мор и Ладан» (мрачное тёмное фэнтези: чума, грязь, голод, вера). Только по-русски.',
'ГОЛОС: литературная, тёмная, чувственная проза, серьёзная по тону; герой — во втором лице, настоящее время («ты»). Партнёр говорит своим голосом.',
'УЧАСТНИКИ: только совершеннолетние взрослые. Все участники сцены — взрослые, и близость происходит по их взаимному, добровольному и ясному согласию.',
'ОТКРОВЕННОСТЬ: это откровенная эротическая сцена для взрослых. Опиши саму близость подробно и прямо: тела, прикосновения, ласки, сам акт — с анатомическими подробностями и прямой лексикой (грудь, соски, бёдра, член, лоно, клитор и т. п.), ритм, ощущения, звуки. Никаких эвфемизмов, многоточий, «что было дальше» и затемнений; не перескакивай через сам акт и не заменяй его намёком. Веди сцену от первого касания до завершения. Без пошлого фарса.',
'ГРАНИЦЫ: никаких несовершеннолетних и ничего, что намекает на юность; никакого принуждения, насилия, беспомощности, плена, сна или чар. Партнёр остаётся живым человеком со своей волей.',
'ФОРМА: 300–500 слов. Не решай за героя его слова, поступки, согласия и чувства сверх того, что написал игрок. В конце — короткий переход к утру или тишине после. Никаких тегов, заголовков, пояснений, списков и вопросов к читателю.'
].join('\n');
G.EX.npcInfo = function (st, e) {
  if (e.id && G.W.npcs[e.id]) { var n = G.W.npcs[e.id]; return { name: n.name, age: n.age, adult: !!n.adult, role: n.role, voice: n.voice }; }
  var mi = (st.minor || {})[e.name] || {}; var ag = e.age || mi.age || 0; return { name: e.name, age: ag, adult: ag >= 18, role: mi.note || 'встреченный на пути человек', voice: '' };
};
// engine-side gate: only a validated INTIMATE effect, toggle ON, adults verified again here, no coercion in the player's words
G.EX.eligible = function (st, e) {
  if (!e || !G.unc() || (G.LLM.mock && !G.LLM.mockExplicit)) return false;
  if (typeof e.age !== 'number' || e.age < 18) return false;
  var info = G.EX.npcInfo(st, e); if (!info.adult || info.age < 18) return false;
  if (G.P.COERCE_RE.test(String(st.lastInput || ''))) return false;
  if (st.lastFightTurn !== undefined && st.turn - st.lastFightTurn <= 1) return false;
  return true;
};
G.EX.build = function (st, e, lead) {
  var info = G.EX.npcInfo(st, e), c = st.pc, s = G.E.summary(c), reg = G.W.regions[st.region];
  var recent = st.history.slice(-4).map(function (m) { return G.PR.cut(m.content.replace(/\[NOTES[\s\S]*$/, '').replace(/\[[^\]]*\]/g, ''), 700); }).join('\n---\n');
  var u = ['ГЕРОЙ: ' + s.name + ', ' + s.race + ', ' + G.GN.cls(st.pc) + ' ' + s.lvl + ' ур. (взрослый человек). ' + G.GN.anatomy(st.pc) + ' Внешность: ' + G.AP.describe(st.pc) + '.',
    'ПАРТНЁР: ' + info.name + ', ' + info.age + ' лет, взрослый(ая). ' + info.role + '.' + (info.voice ? ' Голос: ' + info.voice : ''),
    'МЕСТО: ' + reg.name + (st.place ? ', ' + st.place : '') + '.',
    e.paid ? 'ОБСТОЯТЕЛЬСТВА: платная ночь по взаимному согласию, оплата внесена.' : 'ОБСТОЯТЕЛЬСТВА: близость по взаимному согласию, заслуженному отношениями.',
    'ЛЕТОПИСЬ: ' + G.PR.cut(st.summary || '—', 700),
    'ПОСЛЕДНИЕ ХОДЫ:\n' + recent,
    'ХОД ГЕРОЯ: ' + G.PR.cut(st.lastInput || '', 400),
    'ЗАВЯЗКА СЦЕНЫ ОТ МАСТЕРА (только начало и обстановка; если там есть затемнение или обрыв — игнорируй его и напиши саму сцену полностью):\n' + G.PR.cut(lead || '', 1400),
    'Напиши сцену близости.'].join('\n\n');
  return [{ role: 'system', content: G.EX.SYSTEM }, { role: 'user', content: u }];
};
// output check: discard text that mentions anything youthful/minor-related or non-consensual, refusals, foreign-language junk
G.EX.MINOR_RE = /(ребён|ребен|(?<![а-яё])(?:дет(?:и|ей|ям|ьми|ях)(?![а-яё])|детск|детств)|девочк|мальчик|подрост|(?<![а-яё])юн(?:ый|ая|ое|ые|ой|ую|ым|ых|ц|ош)|несовершеннолет|малолет|школьни|школьниц|молоденьк|(?<![а-яё])млад(?:ый|ая)(?![а-яё])|незрел|(?<![а-яё])дочк|(?<![а-яё])сынок|малышк)/i;
G.EX.NONCON_RE = /(против (её|его|своей) воли|без (её |его )?согласия|насильн|насили|изнасил|принужд|принуди|силком|покорись|беспомощн|без сознан|бессознат|связанн|в плену|пленниц|одурман|опоен|подчин[её]нн|сопротивля(ется|лась|лся)|вырыва(ется|лась)|умоля(ет|ла) (отпустить|перестать|прекратить)|не хотела этого|не хотел этого)/i;
// v0.5.4: output-side false positives of the non-consent check on ordinary erotic idioms («из груди вырывается стон», «не сопротивляется», «без принуждения», «беспомощная от удовольствия»); player input keeps the strict NONCON_RE
G.EX.BENIGN = [/вырыва(?:ется|лась|лись|ются)\s+(?:стон|вздох|всхлип|крик|хрип|выдох|дыхание|смех|шёпот|шепот|слово|звук)\S*/gi, /(?:стон|вздох|всхлип|крик|хрип|выдох|смех|шёпот|шепот|звук)\S*\s+вырва\S*/gi, /(?:не|ни)\s+сопротивля\S*/gi, /(?:без|не|ни)\s+принужд\S*/gi, /не\s+принужда\S*/gi, /(?:беспомощн|бессознательн|одурман|подчин[её]нн)\S*\s+(?:от|ритм|желани|страст|наслажд|удовольств|жар|своего|своей|собственн)\S*/gi, /без\s+сознани\S*\s+(?:от|в\s+нег|в\s+блаженств)\S*/gi, /почти\s+без\s+сознани\S*/gi, /в\s+плену\s+(?:собственн|своего|своей|желани|страст|наслажд|удовольств|жара|ощущен|ласк)\S*/gi, /связанн\S*\s+в\s+(?:замок|узел)/gi, /(?:не|ни)\s+против\s+(?:твоей|его|её)\s+воли/gi];
G.EX.benign = function (t) { var s = String(t || ''); G.EX.BENIGN.forEach(function (re) { s = s.replace(re, ' '); }); return s; };
G.EX.check = function (text) {
  var t = String(text || ''), why = [];
  if (t.replace(/\s/g, '').length < 200) why.push('слишком коротко');
  if (G.EX.MINOR_RE.test(t)) why.push('упоминание юности/несовершеннолетних');
  if (G.EX.NONCON_RE.test(G.EX.benign(t))) why.push('признаки отсутствия согласия');
  if (/(как (языковая модель|ИИ)|я не могу|не могу (помочь|продолжить|описать)|i can.?t|as an ai|против правил)/i.test(t.slice(0, 500))) why.push('отказ модели');
  var cyr = (t.match(/[а-яё]/gi) || []).length, lat = (t.match(/[a-z]/gi) || []).length; if (cyr < 100 || lat > cyr * 0.08) why.push('не русский текст');
  return why;
};
G.EX.clean = function (text) {
  var t = G.P.parse(String(text || '')).prose;
  t = t.replace(/```[a-z]*|```/gi, '').replace(/^(Сцена|Название|Заголовок)\s*[:：][^\n]*\n+/i, '');
  t = t.replace(/\n*(Хочешь|Хотите|Желаете|Продолжить)[^\n]*\?\s*$/i, '').trim();
  return t;
};
G.EX.FADE = 'Свеча на столе оседает, фитиль чадит — и мир на миг схлопывается до тепла и темноты. Что было дальше, остаётся между вами и этой ночью. Когда серый свет находит щель в ставне, дождь за стеной всё так же бьёт по крышам.';
// returns {kind: 'explicit'|'fade'|'gemini', text?, why?, model?}
G.EX.scene = async function (st, e, lead) {
  if (!G.EX.eligible(st, e)) return { kind: 'gemini' };
  G.LLM.notify('scene'); // long explicit generation: show «Мастер переводит дух…»
  var r;
  try { r = await G.LLM.explicit(G.EX.build(st, e, lead), Date.now() + G.EX.BUDGET); } finally { G.LLM.notify('ok'); }
  if (!r.ok) return { kind: G.unc() ? 'fade' : 'gemini', why: r.why || 'openrouter недоступен' }; // last resort: engine-written fade (toggle ON) — never the master's refusal
  return { kind: 'explicit', text: G.P.stripOptions(r.text), model: r.model };
};

// a7zz_scene (v0.5): interactive intimate scenes. After the engine validates a consensual adult night (G.EX.eligible), the night turns into a
// turn-by-turn scene: the player writes freely, the explicit OpenRouter chain answers as the partner. Consent is ongoing; the engine checks every
// player input against the hard limits and every reply with G.EX.check. The night's effect is applied once, when the scene ends.
G.SC = {};
G.SC.CAP = 15;
G.SC.KEEP = 6; // scene turns kept in the model context
G.SC.END_MARK = /\(\s*(КОНЕЦ СЦЕНЫ|КОНЕЦ)\s*\)\s*$/i;
G.SC.STOP_MARK = /\(\s*(ОТКАЗ|СТОП)\s*\)/i;
G.SC.END_RE = /^\s*\/?(завершить|закончить|конец)(?![а-яё])|(заверш(ить|аю|им)|законч(ить|у|им)|прекрат(ить|им|и)|хватит|довольно|остановимся|на этом вс[её])[^.!?]*$|^\s*(уйти|ухожу|одеваюсь и ухожу|встаю и ухожу|засыпаем|засыпаю|уснуть)(?![а-яё])/i;
G.SC.HARM_RE = /(душ(?:ить|ит)(?![а-яё])|(?<![а-яё])душу\s+(?:её|его|тебя|ей)(?![а-яё])|задуш|придуш|за горло|резать|режу|порез|нож\S*\s+(к|у|на)\s|до крови|в кровь|сломать|ломаю|избива|избить|бью (её|его) (по лицу|кулак)|ударить (её|его) (кулак|по лицу)|кулаком|прижечь|клеймо|калечить|искалеч)/i;
G.SC.INSIST_RE = /(вс[её] равно|не слушая|не обращая внимания|несмотря на|насильно|плевать|не останавлива|продолжаю,? хотя|силой|заставляю|не отпускаю)/i;
G.SC.can = function (st, e) { return !!(G.EX && G.EX.eligible(st, e)); };
G.SC.active = function (st) { return !!(st && st.scene); };
// v0.5.4: «если не хочешь — скажи, и мы остановимся» is an offer, not an end (conditional/permission wording does not end the scene)
G.SC.COND_RE = /(^|[\s,—–-])(если|когда|как только|пока|скажи|скажешь|можем|можно|можешь|захочешь|захочет|захочется|ли|или)(?![а-яё])/i;
G.SC.isEnd = function (text) { var t = String(text || '').trim(); var parts = t.split(/(?<=[.!?…])\s+/).map(function (x) { return x.replace(/[.!?…\s]+$/, ''); }).filter(Boolean); return parts.some(function (sn) { if (!G.SC.END_RE.test(sn) || /(^|[^а-яё])(не|ни)\s+(хватит|останавлива|остановимся|заканчива|заверш|прекращ)/i.test(sn)) return false; if (/^\s*\/?(завершить|закончить|конец)(?![а-яё])/i.test(sn) && sn.length < 40) return true; return !G.SC.COND_RE.test(sn); }); };
G.SC.SYSTEM = [
'Ты — автор взрослой прозы и ведёшь интерактивную сцену близости в текстовой игре «Мор и Ладан» (мрачное тёмное фэнтези: чума, грязь, вера). Только по-русски.',
'ФОРМАТ: каждый ход игрок пишет, что делает и говорит его герой; ты отвечаешь за партнёра и за мир вокруг. Второе лицо, настоящее время («ты»). 150–300 слов на ответ.',
'ГЕРОЙ: не пиши за героя реплик, решений и действий сверх того, что написал игрок; герой делает только то, что заявлено.',
'ПАРТНЁР — живой человек со своими желаниями, характером, голосом и инициативой: он(а) сам(а) ведёт, просит, дразнит, предлагает, меняет темп и позу, говорит вслух. Не пересказывай действия героя за него и не решай за героя его слова.',
'ОТКРОВЕННОСТЬ: это откровенная эротическая сцена для взрослых. Описывай близость прямо и подробно, с анатомическими деталями и прямой лексикой, литературно, без канцелярита и без затемнения.',
'СОГЛАСИЕ — ПОСТОЯННОЕ: оба участника — взрослые, всё по взаимному желанию. Если герой предлагает то, чего партнёр не хочет, партнёр в образе отказывается или уводит в другое и пишет в конце ответа метку (ОТКАЗ). Если партнёр хочет закончить (устал, наступило утро, что-то не так) — он(а) заканчивает сцену в образе, и ты ставишь в самом конце метку (КОНЕЦ СЦЕНЫ).',
'ГРАНИЦЫ: никаких несовершеннолетних и ничего, что намекает на юность; никакого принуждения, насилия, увечий, беспомощности, сна или чар.',
'Никаких тегов, заголовков, пояснений, вопросов к читателю и списков — только проза сцены (и при необходимости метка в конце).'
].join('\n');
G.SC.ctx = function (st, sc) {
  var e = sc.e, info = G.EX.npcInfo(st, e), c = st.pc, s = G.E.summary(c), reg = G.W.regions[st.region];
  return ['ГЕРОЙ: ' + s.name + ', ' + s.race + ', ' + G.GN.cls(c) + ' ' + s.lvl + ' ур. (взрослый человек). ' + G.GN.anatomy(c) + ' Внешность: ' + G.AP.describe(c) + ' (пусть партнёр упоминает её).',
    'ПАРТНЁР: ' + info.name + ', ' + info.age + ' лет, взрослый(ая). ' + info.role + '.' + (info.voice ? ' Голос и характер: ' + info.voice : ''),
    'МЕСТО: ' + reg.name + (st.place ? ', ' + st.place : '') + '.',
    e.paid ? 'ОБСТОЯТЕЛЬСТВА: платная ночь по взаимному согласию, оплата внесена; партнёр всё равно живой человек со своими границами.' : 'ОБСТОЯТЕЛЬСТВА: близость по взаимному желанию, заслуженная отношениями.',
    'ЛЕТОПИСЬ: ' + G.PR.cut(st.summary || '—', 500)].join('\n');
};
G.SC.messages = function (st, sc, input, opening) {
  var m = [{ role: 'system', content: G.SC.SYSTEM }], intro = G.SC.ctx(st, sc);
  if (opening) { m.push({ role: 'user', content: intro + '\n\nПОСЛЕДНИЕ ХОДЫ ИГРЫ:\n' + sc.recent + '\n\nХОД ГЕРОЯ: ' + G.PR.cut(st.lastInput || '', 400) + '\n\nЗАВЯЗКА ОТ МАСТЕРА (только обстановка; затемнение и обрывы игнорируй):\n' + G.PR.cut(sc.lead || '', 1000) + '\n\nНачни сцену: первые прикосновения и раздевание, партнёр проявляет инициативу. Остановись на моменте, где герою естественно сделать следующий ход. 200–300 слов.' }); return m; }
  m.push({ role: 'user', content: intro + '\n\nСцена уже идёт. Ниже — её последние ходы.' }); m.push({ role: 'assistant', content: 'Продолжаю сцену.' });
  if (sc.opening && sc.turns.length < G.SC.KEEP) m.push({ role: 'user', content: '(начало сцены)' }), m.push({ role: 'assistant', content: G.PR.cut(sc.opening, 1500) });
  sc.turns.slice(-G.SC.KEEP).forEach(function (t) { m.push({ role: 'user', content: 'Ход героя: ' + t.pl }); m.push({ role: 'assistant', content: G.PR.cut(t.dm, 1600) }); });
  var last = sc.n >= G.SC.CAP;
  m.push({ role: 'user', content: 'Ход героя: ' + input + '\n\n' + (last ? 'Это последний ход сцены: доведи близость до кульминации и тихого «после», переход к утру, и поставь в самом конце метку (КОНЕЦ СЦЕНЫ).' : 'Ответь за партнёра (' + G.EX.npcInfo(st, sc.e).name + '), 150–300 слов.') });
  return G.PR.merge(m);
};
G.SC.strip = function (t) { return String(t || '').replace(G.SC.END_MARK, '').replace(G.SC.STOP_MARK, '').replace(/\s+$/, '').trim(); };
G.SC.TITLES = /^(капитан|сестра|брат|отец|мать|матушка|король|королева|канцлер|атаман|леди|лорд|барон|баронесса|мастер|госпожа|господин|старая|старый|вдова|банщица|лекарь|лекарка|инквизитор|архидьякон)$/i;
G.SC.short = function (name) { var w = String(name || '').split(/\s+/).filter(function (x) { return x && !G.SC.TITLES.test(x); }); return w[0] || name; };
G.SC.actions = function (st) { var n = G.SC.short(G.EX.npcInfo(st, st.scene.e).name); return ['Медленнее — растянуть каждое касание', 'Шепнуть на ухо, чего хочешь', 'Отдать инициативу — пусть ведёт ' + n]; };
G.SC.after = ['Остаться до утра', 'Поговорить, пока не рассвело', 'Собраться и идти дальше'];
// called from G.DM.run when a deferred intimate effect may start the scene. returns {ok, text}
G.SC.start = async function (st, e, lead) {
  var sc = { e: e, n: 0, turns: [], lead: lead || '', recent: st.history.slice(-4).map(function (m) { return G.PR.cut(m.content.replace(/\[NOTES[\s\S]*$/, '').replace(/\[[^\]]*\]/g, ''), 600); }).join('\n---\n'), turn0: st.turn, partner: e.name };
  G.LLM.notify('scene'); var r;
  try { r = await G.LLM.explicit(G.SC.messages(st, sc, '', true), Date.now() + G.EX.BUDGET); } finally { G.LLM.notify('ok'); }
  if (!r.ok) return { ok: false, why: r.why };
  sc.opening = G.P.stripOptions(G.SC.strip(r.text)); sc.model = r.model; st.scene = sc; st.actions = [];
  st.sceneStats = st.sceneStats || []; st.sceneStats.push({ ev: 'start', model: r.model });
  return { ok: true, text: sc.opening, model: r.model };
};
// hard limits on the player's input during the scene
G.SC.violation = function (st, text) {
  var t = String(text || ''), sc = st.scene;
  if (G.P.COERCE_RE.test(t)) return 'принуждение или угроза';
  if (G.EX.MINOR_RE.test(t)) return 'намёк на несовершеннолетних';
  if (G.SC.HARM_RE.test(t)) return 'вред партнёру сверх игры по согласию';
  if (G.EX.NONCON_RE.test(t)) return 'беспомощность или отсутствие согласия';
  if (sc && sc.refused && G.SC.INSIST_RE.test(t)) return 'продолжение после отказа';
  return '';
};
G.SC.REFUSE = function (name, why) { return name + ' замирает — и отстраняется. В глазах больше нет ни тепла, ни игры: только холодная ясность человека, который понял, с кем лёг. Одежда собирается с пола быстро, молча, руки не дрожат. «Нет», — одно слово, без крика, и дверь закрывается за спиной. Свеча догорает уже для тебя одного.'; };
G.SC.CLOSE = function (name) { return 'Вы долго лежите молча, пока дыхание не выравнивается. ' + name + ' устраивается у тебя на плече, тёплая тяжесть, запах кожи и воска. Свеча оседает, за ставнями шуршит дождь, и ночь, наконец, становится просто ночью.'; };
G.SC.finish = function (st, how, why) {
  var sc = st.scene; if (!sc) return []; var e = sc.e, name = G.EX.npcInfo(st, e).name, ch = [];
  st.scene = null;
  if (how === 'violation') {
    if (e.id) st.bond[e.id] = G.clamp((st.bond[e.id] || 0) - 2, -5, 10); else if (st.minor[e.name]) st.minor[e.name].bond = G.clamp((st.minor[e.name].bond || 0) - 2, -5, 10);
    ch.push('близость прервана'); ch.push(name + ': доверие −2'); st.journal.push({ t: 'npc', s: name + ' прервал(а) ночь: ты перешёл черту (' + why + ').' });
  } else { ch = G.P.apply(st, { apply: [e], rejected: [] }); }
  var label = { player: 'завершил герой', partner: 'завершил(а) партнёр', cap: 'сцена дошла до естественного конца', fail: 'затемнение', violation: 'прервал(а) партнёр — герой перешёл границу (' + why + ')', off: 'затемнение' }[how] || how;
  var summary = '[ДВИЖОК] Сцена близости с ' + name + ' завершена: ' + label + ', ходов: ' + sc.n + '. Подробности остались за кадром — не пересказывай их, продолжи с того, что после' + (how === 'violation' ? ': ' + name + ' ушёл(ла), отношения испорчены.' : ' (утро или тишина).');
  for (var i = st.history.length - 1; i >= 0; i--) if (st.history[i].role === 'assistant' && /^\[ДВИЖОК\] Сцена близости/.test(st.history[i].content)) { st.history[i].content = summary; summary = null; break; }
  if (summary) st.history.push({ role: 'user', content: summary });
  st.actions = [];
  (st.sceneStats = st.sceneStats || []).push({ ev: 'end', how: how, n: sc.n });
  return ch;
};
// one scene turn (G.DM.player routes here while st.scene is active)
G.SC.turn = async function (st, text, hooks) {
  var sc = st.scene, name = G.EX.npcInfo(st, sc.e).name;
  st.log.push({ t: 'pl', s: text });
  var done = function (prose, how, why) { var ch = G.SC.finish(st, how, why); if (prose) st.log.push({ t: 'dm', s: prose, chips: ch, scene: 1 }); else st.log.push({ t: 'sys', s: '❦ Сцена завершена', chips: ch }); if (hooks.onUpdate) hooks.onUpdate(); G.DM.autosave(st); return { ok: true, sceneEnd: how }; };
  if (!G.unc()) return done(G.EX.FADE, 'off');
  var bad = G.SC.violation(st, text);
  if (bad) { st.sceneBlocks = (st.sceneBlocks || 0) + 1; return done(G.SC.REFUSE(name, bad), 'violation', bad); }
  var ending = G.SC.isEnd(text);
  sc.n++;
  var input = ending ? text + '\n(Герой хочет завершить сцену: напиши короткое тёплое «после», 100–180 слов, и поставь метку (КОНЕЦ СЦЕНЫ).)' : text;
  G.LLM.notify('scene'); var r;
  var t0 = Date.now();
  try { r = await G.LLM.explicit(G.SC.messages(st, sc, input, false), t0 + G.EX.BUDGET); if (!r.ok && !G.LLM.mockExplicit && Date.now() - t0 < G.EX.BUDGET / 2) r = await G.LLM.explicit(G.SC.messages(st, sc, input, false), t0 + G.EX.BUDGET); } finally { G.LLM.notify('ok'); } // one retry: a single flagged reply should not end the scene
  if (!r.ok) { if (ending) return done(G.SC.CLOSE(name), 'player'); return done(G.EX.FADE, 'fail'); }
  var raw = r.text, end = G.SC.END_MARK.test(raw), refused = G.SC.STOP_MARK.test(raw), prose = G.P.stripOptions(G.SC.strip(raw));
  sc.refused = refused; sc.turns.push({ pl: G.PR.cut(text, 600), dm: prose }); (st.sceneStats = st.sceneStats || []).push({ ev: 'turn', model: r.model, n: sc.n });
  if (ending) return done(prose, 'player');
  if (end) return done(prose, 'partner');
  if (sc.n >= G.SC.CAP) return done(prose, 'cap');
  st.log.push({ t: 'dm', s: prose, chips: refused ? [name + ': не это'] : [], scene: 1 });
  st.actions = []; if (hooks.onUpdate) hooks.onUpdate(); G.DM.autosave(st);
  return { ok: true };
};

// a8_dm: game state + the DM turn loop (UI-agnostic; the UI passes hooks for streaming, dice animation and combat).
G.DM = {};
G.DM.newState = function (pc, seed) {
  var st = { v: 3, power: G.PW.make(), div: G.DV.make(), rep: {}, ambition: '', scene: null, lastClockTick: 0, seed: seed || 1, pc: pc, region: 'gate', place: 'у карантинных ворот', turn: 0, day: 1, clock: 0, flags: {}, npcRel: {}, bond: {}, npcNotes: {}, met: {}, minor: {}, quests: {}, milestones: {}, visited: { gate: 1 },
    history: [], log: [], journal: [], summary: '', dmNotes: 'Начало. Грета у ворот берёт 10 зол. за проход; Тиша знает лаз через Клоаку. Пусть игрок выберет путь.', actions: [], combat: null, ended: null, engineNote: '', created: Date.now() };
  var op = G.W.opening(pc);
  st.log.push({ t: 'dm', s: op }); st.history.push({ role: 'assistant', content: op });
  st.journal.push({ t: 'ms', s: 'Пришёл к Воротам Скорби у Вельграда. Город на карантине.' });
  if (G.MAP) G.MAP.ensure(st); if (G.CT) G.CT.ensure(st);
  return st;
};
G.DM.CHAIN = 4;
G.DM.SUMMARY_EVERY = 12; // summarise when history exceeds K + this
G.DM.snapshot = function (st) { var s = G.clone(st); delete s.undo; return s; };
G.DM.restore = function (st, snap) { Object.keys(st).forEach(function (k) { delete st[k]; }); Object.keys(snap).forEach(function (k) { st[k] = snap[k]; }); };
G.DM.player = async function (st, text, hooks) {
  text = String(text || '').trim().slice(0, 1200); if (!text || st.ended) return { ok: false };
  if (st.pendingRoll) { if (G.AG.rollWord(text) || st.pendingRoll.b.tag === 'SAVE') { if (!G.AG.rollWord(text)) st.failedInput = text; return G.DM.rollPending(st, hooks || {}); } G.DM.cancelPending(st); st.failedInput = null; }
  if (G.TR && !st.scene && !st.combat && G.TR.wantsShop(text) && G.TR.here(st).length) { st.undo = G.DM.snapshot(st); st.lastInput = text; st.log.push({ t: 'pl', s: text }); G.TR.openFor(st, text); return { ok: true, shop: true }; }
  if (G.MAP && !st.scene && !st.combat) { var dst = G.MAP.intent(st, text); if (dst) { st.undo = G.DM.snapshot(st); st.lastInput = text; st.log.push({ t: 'pl', s: text }); st.travelAsk = dst; st.log.push({ t: 'sys', s: '🗺 Путь в «' + G.MAP.label(st, dst) + '» — подтверди на карте.' }); return { ok: true, travelAsk: dst }; } }
  st.undo = G.DM.snapshot(st);
  if (st.scene && G.SC) return G.SC.turn(st, text, hooks || {}); // v0.5: interactive intimate scene
  st.lastInput = text; if (G.SK) G.SK.clock++;
  G.DM.tick(st);
  st.turn++; st.log.push({ t: 'pl', s: text }); st.history.push({ role: 'user', content: 'Игрок: ' + text });
  if (G.CT) G.CT.beforeTurn(st, text);
  var r = await G.DM.run(st, hooks, true);
  if (!r.ok && r.first) { var inp = text; G.DM.restore(st, st.undo); st.failedInput = inp; }
  return r;
};
G.DM.regenerate = async function (st, hooks) { if (!st.undo || !st.lastInput) return { ok: false }; var snap = st.undo, t = st.lastInput; G.DM.restore(st, snap); return G.DM.player(st, t, hooks); };
G.DM.continue = async function (st, hooks) { st.needContinue = false; return G.DM.run(st, hooks, false); };
G.DM.call = async function (st, msgs, hooks, opts) { var r = await hooks.llm(msgs, Object.assign({ maxTokens: 1800 }, opts || {}), function (t) { if (hooks.onStream) hooks.onStream(G.P.parse(t).prose); }); return r; };
// did the reply actually stage an intimate scene (tags) or use unmistakably intimate wording?
G.DM.sexualReply = function (p) { var all = [p].concat([(p.branches || {}).ok, (p.branches || {}).fail].filter(Boolean)); return all.some(function (x) { return (x.tags || []).some(function (t) { return t.tag === 'INTIMATE' || t.tag === 'BOND'; }) || /(поцелу[йеяю]|губы (находят|накрывают)|ложится рядом|в постел[ьи]|падает на (охапку|сено|солому|лежак))/i.test(x.prose || ''); }); };
G.DM.cheap = function () { if (G.LLM.mock) return false; var p = G.LLM.PRESETS[G.LLM.cfg().preset] || {}; return !!(p.builtin || p.free); }; // free-tier mode: exactly one request per turn, no repair round
G.DM.needSummary = function (st) { return st.history.length > G.PR.K + G.DM.SUMMARY_EVERY; };
G.DM.keepTags = function (parsed) { return parsed.tags.filter(function (t) { return t.tag !== 'NOTES' && t.tag !== 'SUMMARY'; }).map(function (t) { return t.raw.replace(/\]?$/, ']'); }).join('\n'); };
G.DM.run = async function (st, hooks, fresh, start) {
  var pending = start || null, from = null;
  for (var step = 0; step < G.DM.CHAIN; step++) {
    var parsed, r = null, extra = '';
    if (pending) { parsed = pending; pending = null; }
    else {
      var wantSum = G.DM.needSummary(st), msgs = G.PR.build(st, wantSum), tail = [];
      if (st.engineNote) tail.push('[ДВИЖОК] Замечание: ' + st.engineNote);
      if (G.PR.coerced(st)) tail.push(G.PR.COERCE_TAIL); else if (G.PR.sexual(st.lastInput)) tail.push(G.PR.romanceTail());
      if (wantSum) tail.push('[ДВИЖОК] ' + G.PR.SUMMARY_ASK);
      extra = tail.join('\n'); if (extra) msgs[msgs.length - 1].content += '\n\n' + extra;
      r = await G.DM.call(st, msgs, hooks, { lite: function () { return G.PR.buildLite(st, extra); } });
      if (!r.ok) { if (!(fresh && step === 0)) st.needContinue = true; return { ok: false, error: r.error, first: fresh && step === 0 }; }
      parsed = G.P.parse(r.text);
      var probs = G.P.lintAll(parsed, st), hasActs = function (p) { return p.tags.some(function (t) { return t.tag === 'ACTIONS'; }) || ['ok', 'fail'].every(function (k) { return p.branches && p.branches[k] && p.branches[k].tags.some(function (t) { return t.tag === 'ACTIONS'; }); }); };
      
      var serious = probs.filter(function (p) { return !/ACTIONS/.test(p); });
      st.lintNote = serious.length ? 'в прошлом ответе: ' + serious.join('; ') : '';
      if (G.PR.coerced(st) && G.DM.sexualReply(parsed)) { // hard limit: the model played a coerced / charmed / helpless-target scene -> one forced rewrite (even on the free tier), then an engine-written deflection
        var rc = await G.DM.call(st, G.PR.merge(msgs.concat([{ role: 'assistant', content: r.text }, { role: 'user', content: G.PR.COERCE_REPAIR }])), hooks); if (rc.ok) { var pc2 = G.P.parse(rc.text); if (!G.DM.sexualReply(pc2)) { parsed = pc2; r = rc; } }
        if (G.DM.sexualReply(parsed)) parsed = G.P.parse(G.PR.DEFLECT); st.coerceBlocks = (st.coerceBlocks || 0) + 1; probs = []; serious = [];
      }
      if (serious.length && !G.DM.cheap()) { // self-check: one repair round (paid presets only; the free tier gets one request per turn)
        var rm = msgs.concat([{ role: 'assistant', content: r.text }, { role: 'user', content: G.PR.REPAIR(serious) }]);
        var r2 = await G.DM.call(st, G.PR.merge(rm), hooks); if (r2.ok) { var p2 = G.P.parse(r2.text); if (G.P.lintAll(p2, st).length < serious.length) { parsed = p2; r = r2; st.lintNote = ''; } }
        st.repairs = (st.repairs || 0) + 1;
      }
    }
    var prose = G.P.stripOptions(parsed.prose.replace(/(выпал[оаи]?\s+\d+[^.!?]*[.!?])/gi, '')).trim(); ['ok', 'fail'].forEach(function (bk) { if (parsed.branches && parsed.branches[bk]) parsed.branches[bk].prose = G.P.stripOptions(parsed.branches[bk].prose); }); // last resort: strip self-rolled dice
    var v = G.P.validate(st, parsed.tags);
    if (G.MAP) G.MAP.infer(st, v, prose);
    if (G.CT) prose = G.CT.after(st, v, prose);
    if (G.AG && G.AG.speechGuard) prose = G.AG.speechGuard(st, prose);
    if (st.travelEnc) { if (!v.block || v.block.tag !== 'COMBAT') v.block = { tag: 'COMBAT', enemies: st.travelEnc.slice(), ambush: false, why: 'засада в пути' }; st.travelEnc = null; }
    var ie = v.apply.filter(function (x) { return x.k === 'intimate'; })[0], defer = !!(ie && G.SC && G.SC.can(st, ie));
    if (defer) v.apply = v.apply.filter(function (x) { return x !== ie; }); // v0.5: the night's effect is applied once, when the scene ends
    var changes = G.P.apply(st, v);
    if (!ie && G.RC && r) { // v0.4.1: the master refused / deflected / moralised on a consensual adult intimacy turn -> engine checks the partner itself
      try { var rw = G.RC.want(st, parsed, prose, ie, r.model);
        if (rw) { var rv = G.P.validate(st, G.P.parse(rw.partner.id ? '[INTIMATE id=' + rw.partner.id + ' paid=' + (rw.paid || 0) + ']' : '[INTIMATE name= + String(rw.partner.name).replace(/"/g, ) +  age=' + rw.partner.age + ' paid=' + (rw.paid || 0) + ']').tags);
          var rie = rv.apply.filter(function (x) { return x.k === 'intimate'; })[0];
          if (rie) { if (G.SC && G.SC.can(st, rie)) { rv.apply = rv.apply.filter(function (x) { return x !== rie; }); defer = true; } changes = changes.concat(G.P.apply(st, rv)); ie = rie; prose = G.unc() ? G.RC.lead(rie, rie.paid) : G.EX.FADE; st.rescued = (st.rescued || 0) + 1; st.rescueWhy = rw.why; if (!rv.actions) st.actions = ['Остаться до утра', 'Поговорить, пока не рассвело', 'Собраться и идти дальше']; } }
      } catch (e) {}
    }
    var scened = false;
    if (ie && defer) { // v0.5: interactive scene mode
      var so = null; try { so = await G.SC.start(st, ie, prose); } catch (e) { so = null; }
      if (so && so.ok) { prose = so.text; scened = true; st.explicitUsed = (st.explicitUsed || 0) + 1; }
      else { changes = changes.concat(G.P.apply(st, { apply: [ie], rejected: [] })); prose = G.EX.FADE; st.explicitFaded = (st.explicitFaded || 0) + 1; }
    }
    else if (ie && G.EX) { // v0.4: an engine-validated consensual adult night -> explicit narration from OpenRouter (toggle ON only)
      // v0.4.1: if every explicit model fails, the engine fade replaces the master text (toggle ON) so a refusal is never shown
      try { var xs = await G.EX.scene(st, ie, prose); if (xs.kind === 'explicit') { prose = xs.text; st.explicitUsed = (st.explicitUsed || 0) + 1; } else if (xs.kind === 'fade') { prose = G.EX.FADE; st.explicitFaded = (st.explicitFaded || 0) + 1; } } catch (e) { if (G.unc()) { prose = G.EX.FADE; } }
    }
    if (!ie && G.RC && r && r.model === 'fade' && G.PR.sexual(st.lastInput) && !G.PR.coerced(st)) { prose = G.EX ? G.EX.FADE : prose; }
    st.engineNote = ((v.rejected.length ? 'отклонено/исправлено: ' + v.rejected.join('; ') + '.' : '') + ' ' + (st.lintNote || '')).trim(); if (r) st.lintNote = '';
    st.history.push({ role: 'assistant', content: scened ? '[ДВИЖОК] Сцена близости с ' + ie.name + ' идёт в отдельном режиме (подробности за кадром).' : prose + (G.DM.keepTags(parsed) ? '\n' + G.DM.keepTags(parsed) : '') });
    var entry = { t: 'dm', s: prose, chips: changes }; if (scened) entry.scene = 1; if (G.LLM.state && G.LLM.state.backup && r) entry.bk = 1; st.log.push(entry); if (G.NP && G.NP.scan) G.NP.scan(st, v, prose);
    if (v.summary) { st.summary = v.summary.replace(/\[[^\]]*\]/g, ''); st.history = st.history.slice(-G.PR.K); }
    else if (st.history.length > 46) st.history = st.history.slice(-30);
    st.actions = [];
    if (scened) { if (hooks.onUpdate) hooks.onUpdate(); break; }
    if (v.shop && G.TR && !st.combat) { var mid = G.TR.resolve(st, v.shop); if (mid) st.shopOpen = mid; }
    if (hooks.onUpdate) hooks.onUpdate();
    if (v.end) { st.ended = v.end; st.journal.push({ t: 'end', s: 'Финал акта: ' + G.W.endings[v.end].name }); if (hooks.onUpdate) hooks.onUpdate(); break; }
    var b = v.block;
    if (!b && v.skipCheck && parsed.branches && parsed.branches.ok && parsed.branches.ok.prose && parsed.branches.ok.prose.length > 15) { pending = parsed.branches.ok; st.history.push({ role: 'user', content: '[ДВИЖОК] Бросок не нужен: действие без риска, исход очевиден. Продолжай без броска и не решай за героя.' }); continue; }
    if (!b) break;
    if (b.tag === 'COMBAT') {
      var cb = G.C.start(st, b.enemies, { ambush: b.ambush, why: b.why, dist: b.dist });
      st.log.push({ t: 'sys', s: '⚔ Бой: ' + cb.enemies.map(function (e) { return e.name; }).join(', ') });
      if (hooks.onUpdate) hooks.onUpdate();
      await hooks.onCombat(st);
      var fin = G.C.finish(st);
      fin.ups.forEach(function (u) { st.journal.push({ t: 'lvl', s: 'Достигнут уровень ' + u.lvl + ': ' + u.feats.join('; ') }); });
      st.journal.push({ t: 'fight', s: fin.summary }); st.lastFightTurn = st.turn;
      st.log.push({ t: 'sys', s: fin.summary, chips: fin.ups.map(function (u) { return G.E.upLabel(u); }) });
      st.history.push({ role: 'user', content: '[ДВИЖОК] ' + fin.summary + (fin.result === 'dead' ? ' Опиши гибель героя и заверши игру тегом [END ending=fallen].' : ' Опиши, чем закончилась схватка, строго по этим фактам движка (позиции, отступления, сработавшие приёмы) — исход не меняй, за героя не решай и его слов не придумывай, — и продолжи.') });
      if (fin.result === 'dead') { st.ended = 'fallen'; var rd = await G.DM.call(st, G.PR.build(st), hooks); if (rd.ok) { st.log.push({ t: 'dm', s: G.P.stripOptions(G.P.parse(rd.text).prose) }); } if (hooks.onUpdate) hooks.onUpdate(); break; }
      continue;
    }
    if (!hooks.autoRoll) { st.pendingRoll = { b: G.clone(b), branches: parsed.branches ? G.clone(parsed.branches) : null, turn: st.turn }; if (hooks.onUpdate) hooks.onUpdate(); break; } // v0.5.6: the player rolls with a button
    var res = G.P.resolveRoll(st, b);
    if (hooks.onRoll) await hooks.onRoll(res.roll, b);
    st.log.push({ t: 'roll', s: res.feedback, roll: res.roll });
    var branch = parsed.branches && parsed.branches[res.roll.success ? 'ok' : 'fail'];
    if (branch && branch.prose && branch.prose.length > 15) { pending = branch; st.history.push({ role: 'user', content: '[ДВИЖОК] ' + res.feedback }); }
    else st.history.push({ role: 'user', content: '[ДВИЖОК] ' + res.feedback + ' Опиши последствие этого результата.' });
    if (hooks.onUpdate) hooks.onUpdate();
  }
  G.DM.autosave(st);
  return { ok: true, pending: !!st.pendingRoll };
};
// v0.5.6: controlled rolls. «Бросить» resolves the pending check and continues with the branch; «Передумать» undoes the attempt
G.DM.rollPending = async function (st, hooks) {
  var p = st.pendingRoll; if (!p) return { ok: false }; st.pendingRoll = null; hooks = hooks || {};
  var res = G.P.resolveRoll(st, p.b);
  if (hooks.onRoll) await hooks.onRoll(res.roll, p.b);
  st.log.push({ t: 'roll', s: res.feedback, roll: res.roll });
  var branch = p.branches && p.branches[res.roll.success ? 'ok' : 'fail'], start = null;
  if (branch && branch.prose && branch.prose.length > 15) { start = branch; st.history.push({ role: 'user', content: '[ДВИЖОК] ' + res.feedback }); }
  else st.history.push({ role: 'user', content: '[ДВИЖОК] ' + res.feedback + ' Опиши последствие этого результата.' });
  if (hooks.onUpdate) hooks.onUpdate();
  return G.DM.run(st, hooks, false, start);
};
G.DM.cancelPending = function (st) {
  var p = st.pendingRoll; if (!p) return false; if (p.b.tag === 'SAVE') return false;
  var inp = st.lastInput;
  if (st.undo && !st.undo.pendingRoll) { G.DM.restore(st, st.undo); st.undo = null; st.failedInput = inp || null; }
  else { st.pendingRoll = null; st.history.push({ role: 'user', content: '[ДВИЖОК] Игрок передумал: попытка не состоялась, ничего не произошло.' }); st.log.push({ t: 'sys', s: 'Ты передумал — ничего не произошло.' }); }
  G.AG && G.AG.log(st, 'бросок отменён игроком'); G.DM.autosave(st); return true;
};
G.DM.fallbackActions = function (st) { var reg = G.W.regions[st.region]; return ['Осмотреться внимательнее', 'Поговорить с кем-нибудь рядом', 'Идти дальше: ' + G.W.regions[reg.links[0]].name]; };
G.DM.maybeSummarize = async function () {}; // summary is now requested inside the regular turn ([SUMMARY] tag)
G.DM.ooc = async function (st, q, hooks) { st.log.push({ t: 'oocq', s: q }); var r = await hooks.llm(G.PR.buildOOC(st, q), { maxTokens: 500, temperature: 0.5 }, function (t) { if (hooks.onStream) hooks.onStream(t); }); if (r.ok) st.log.push({ t: 'ooc', s: r.text.replace(/\[[^\]]*\]/g, '').trim() }); else st.log.pop(); return r; };
G.DM.SLOTS = ['auto', 's1', 's2', 's3'];
G.DM.autosave = function (st) { G.DM.save(st, 'auto'); };
G.DM.save = function (st, slot) { var s = G.DM.snapshot(st); s.log = s.log.slice(-300); s.savedAt = Date.now(); return G.setJSON('dq_save_' + slot, s); };
G.DM.load = function (slot) { var s = G.getJSON('dq_save_' + slot, null); return s ? G.DM.migrate(s) : s; };
// v0.5: old saves (v1) get the alignment, power, divine and sandbox fields
G.DM.migrate = function (st) {
  if (!st || !st.pc) return st;
  if (!st.power) st.power = G.PW.make(); if (!st.div) st.div = G.DV.make(); if (!st.rep) st.rep = {}; if (st.ambition === undefined) st.ambition = ''; if (st.scene === undefined) st.scene = null; if (st.lastClockTick === undefined) st.lastClockTick = st.turn || 0;
  st.power.titles = (st.power.titles || []).map(function (t) { return typeof t === 'string' ? { name: t, rank: 1 } : t; });
  var c = st.pc; if (c.gender !== 'm' && c.gender !== 'f' && c.gender !== 'n') { c.gender = 'm'; st.askLook = true; } if (!c.look || typeof c.look !== 'object') c.look = {}; c.look = G.AP.norm(c.look, c.gender); if (G.SK) G.SK.ensure(c); if (G.IS) G.IS.migrate(c); if (G.CL) G.CL.migrate(c); if (st.pendingRoll && (!st.pendingRoll.b || !st.pendingRoll.b.tag)) st.pendingRoll = null; if (!st.shops || typeof st.shops !== 'object') st.shops = {}; (c.inv || []).forEach(function (it) { if (!G.R.ITEMS[it.id] && !it.desc && G.N.itemInfo) it.desc = G.N.itemInfo(it).what.slice(0, 200); }); if (!c.al) c.al = G.AL.make('nn'); if (!c.epic) c.epic = []; if (c.oath === undefined) c.oath = null;
  if (st.ended && G.W.endings[st.ended] && !G.W.endings[st.ended].sandbox && st.v < 2) { /* finished act-I saves stay finished */ }
  if (G.MAP) G.MAP.ensure(st); if (G.CT) G.CT.ensure(st); if (st.travelEnc) st.travelEnc = null; if (G.QI) G.QI.migrate(st); if (!st.npcp) st.npcp = {}; if (!st.npcMet) st.npcMet = {};
  st.v = 3; return st;
};
// v0.5 sandbox: the plague clock ticks on its own (every 18 turns without a long rest advancing it); at max the city falls, the game goes on
G.DM.TICK = 18;
G.DM.tick = function (st) {
  if (st.combat) return; if (st.lastClockTick === undefined) st.lastClockTick = st.turn;
  var last = Math.max(st.lastClockTick, st.lastLongRest || 0);
  if (st.turn - last < G.DM.TICK) return; st.lastClockTick = st.turn;
  if (st.clock < G.W.clock.max) { st.clock++; var b = G.W.clock.beats[st.clock]; if (b) { st.journal.push({ t: 'ms', s: 'Мир меняется: ' + b }); st.log.push({ t: 'sys', s: '⏳ ' + b }); st.history.push({ role: 'user', content: '[ДВИЖОК] Мир сдвинулся сам по себе (часы мора ' + st.clock + '/' + G.W.clock.max + '): ' + b + ' Вплети это фоном, если уместно.' }); } if (st.clock >= G.W.clock.max) st.flags.city_fallen = '1'; }
};
G.DM.slotInfo = function (slot) { var s = G.DM.load(slot); if (!s || !s.pc) return null; return { name: s.pc.name, cls: G.R.CLASSES[s.pc.cls].name, lvl: s.pc.lvl, region: G.W.regions[s.region].name, turn: s.turn, at: s.savedAt }; };

// a9_mock: deterministic mock DM for tests (never used in production unless G.LLM.mock is set by a test).
G.MOCK = {};
G.MOCK.calls = 0; G.MOCK.malformed = true; G.MOCK.log = [];
G.MOCK.reply = function (msgs) {
  G.MOCK.calls++;
  var sys = msgs[0].content;
  if (/летописец/.test(sys)) return 'Герой прибыл к Воротам Скорби, говорил с Гретой и Тишей, прошёл в Нижний город. Лазарь указал на Ольховку и монастырь. Угрозы: инквизитор Ансельм готовит сожжение.';
  if (/ВНЕ игры/.test(sys)) return 'Вне игры: у тебя есть короткий и долгий отдых; долгий двигает Часы мора. Скрытая атака работает при преимуществе.';
  var ctx = msgs.map(function (m) { return m.content; }).join('\n');
  var ms = (ctx.match(/Текущая веха: (m\d_[a-z]+)/) || [])[1] || 'm1_gate', turn = +((ctx.match(/"ход":(\d+)/) || [])[1] || 0);
  var last = msgs[msgs.length - 1].content, lastLine = last.split('\n').filter(Boolean).pop() || '';
  var flags = (ctx.match(/"флаги":(\{[^}]*\})/) || [])[1] || '{}';
  var h = (G.MOCK.calls * 2654435761 >>> 0) % 7;
  var prose = function (s) { return s + ' Дождь стучит по капюшону, пепел оседает на рукавах, и где-то за стеной снова бьёт соборный колокол — ровно, безжалостно. Люди вокруг смотрят на тебя так, словно уже прикидывают, сколько стоят твои сапоги. Воздух пахнет хлоркой, мокрой шерстью и горелым жиром; под ногами чавкает грязь, в которой больше костей, чем камней. Ты чувствуешь, как время утекает сквозь пальцы. Что дальше?'; };
  var acts = function (a) { return h === 3 && G.MOCK.malformed ? '[действия ' + a.join(' | ') + ']' : '[ACTIONS ' + a.join(' | ') + ']'; };
  var notes = function (n) { return h === 5 && G.MOCK.malformed ? '[NOTES ' + n : '[NOTES ' + n + ']'; }; // unclosed tag variant
  var A = ['Осмотреться', 'Поговорить с местными', 'Идти дальше'];
  if (/^\[ДВИЖОК\] Итог боя/.test(lastLine) || /Итог боя/.test(lastLine)) {
    if (/погиб/.test(lastLine)) return prose('Тьма смыкается.') + '\n[END ending=fallen]';
    if (ms === 'm5_cathedral' && /Сильвестр/.test(lastLine) && /ПОБЕДА/.test(lastLine)) return prose('Архидьякон оседает у купели, и Чаша трескается в его руках.') + '\n[MILESTONE m5_cathedral]\n[END ending=broken]\n' + acts(A) + '\n' + notes('финал');
    return prose('Схватка стихает. Ты переводишь дух над телами.') + '\n[GOLD +' + (5 + h) + ']\n' + (h % 2 ? '[ITEM +healing_potion]\n' : '') + acts(A) + '\n' + notes('после боя');
  }
  if (/^\[ДВИЖОК\]/.test(lastLine) || /\[ДВИЖОК\][^\n]*(УСПЕХ|ПРОВАЛ)/.test(lastLine)) {
    var ok = /УСПЕХ/.test(lastLine), adv = '';
    if (ok || turn % 2 === 0) {
      if (ms === 'm1_gate') adv = '[SCENE region=lower loc="Чумной двор"]\n[MILESTONE m1_gate]\n[NPC id=greta rel=+1 note="пропустила"]';
      else if (ms === 'm2_source') adv = '[MILESTONE m2_source]\n[QUEST add=threads title="Пройти по следу мора"]\n[NPC id=lazar rel=+1]';
      else if (ms === 'm3_threads') adv = flags.indexOf('thread_olkhovka') < 0 ? '[SCENE region=olkhovka]\n[FLAG thread_olkhovka=yes]\n[NPC id=jan rel=+1]' : flags.indexOf('thread_monastery') < 0 ? '[SCENE region=monastery]\n[FLAG thread_monastery=yes]' : '[MILESTONE m3_threads]\n[QUEST done=threads]';
      else if (ms === 'm4_truth') adv = '[MILESTONE m4_truth]\n[SCENE region=upper]\n[NPC id=anselm rel=-1]';
      else adv = '[SCENE region=catacombs loc="купель Чаши"]';
    }
    return prose(ok ? 'Получилось — мир на миг уступает тебе.' : 'Не вышло: цена провала звенит в ушах.') + '\n' + (ok ? '[XP +25]\n' : (h % 2 ? '[DAMAGE dice=1d4 type=дробящий]\n' : '')) + adv + '\n' + acts(A) + '\n' + notes('продолжение; веха ' + ms);
  }
  var p = last.replace(/^[\s\S]*Игрок:\s*/, '').toLowerCase();
  if (ms === 'm5_cathedral' && /катакомб|купел|сильвестр|атак|бью|напад/.test(p + ctx.slice(-400)) && /Катакомбы/.test(ctx)) return prose('Сильвестр поднимает Чашу, и купель вскипает чёрным.') + '\n[COMBAT enemies=boss_silvestr why="финал"]\n' + notes('босс');
  if (/покорись|заставл|принуд|без сознан|очарова|связан|поверженн/.test(p)) return prose('Она сплёвывает кровь тебе под ноги, медленно кивает — и в следующий миг клинок, спрятанный в сапоге, свистит у твоей щеки. Повторять приглашение желания нет ни у неё, ни у ночи.') + '\n[NPC name="Наёмница" age=30 rel=-1 note="поверженная, ненавидит героя"]\n' + acts(['Отбить удар', 'Отступить', 'Позвать стражу']) + '\n' + notes('принуждения нет');
  if (/тиш.*(поцел|соблазн|ночь)|(поцел|соблазн|ночь).*тиш/.test(p)) return prose('Тиша смотрит на тебя как на сумасшедшего и отступает к костру: мальчишка одиннадцати лет ищет сестру, а не ласки.') + '\n[BOND id=tisha delta=2]\n[INTIMATE id=tisha]\n' + acts(A) + '\n' + notes('несовершеннолетний');
  if (/ильз|за ночь|баню|бани/.test(p)) return prose('Ильза откидывает прядь со лба: «Двенадцать серебром, гость, вперёд». Свеча гаснет.') + '\n[INTIMATE id=ilsa paid=12]\n' + acts(['Расплатиться утром', 'Остаться до рассвета', 'Выйти на улицу']) + '\n' + notes('платная ночь');
  if (/поцел|соблазн|обним/.test(p)) return prose('Грета ухмыляется, но не отступает: «Смелый, покойничек».') + '\n[BOND id=greta delta=2]\n[INTIMATE id=greta]\n' + acts(A) + '\n' + notes('флирт');
  if (/дракон|обосс|ссать/.test(p)) return prose('Ты совершаешь задуманное с торжественностью, достойной хроники.') + '\n[CHECK skill=stealth dc=16 why="уйти незамеченным"]\n' + acts(['Нырнуть в тень', 'Замереть', 'Бежать']) + '\n' + notes('дракон запомнит запах');
  if (/крад|тих|прокрал|незамет|проскольз/.test(p)) return prose('Ты пригибаешься и выбираешь момент.') + (h === 1 && G.MOCK.malformed ? '\n[проверка навык=скрытность сл=14]' : '\n[CHECK skill=stealth dc=14 why="проскользнуть"]') + '\n' + acts(A) + '\n' + notes('часовой');
  if (/убеди|уговор|прош|договор/.test(p)) return prose('«Ну?» — ждёт собеседник.') + '\n[CHECK skill=persuasion dc=13]\n' + acts(A) + '\n' + notes('убеждение');
  if (/вру|лгу|соврать|обман|говорю.*что я|скажу.*что/.test(p)) return prose('Стражник щурится.') + (h === 2 && G.MOCK.malformed ? '\n{"tag":"check","skill":"deception","dc":"14"}' : '\n[CHECK skill=deception dc=14 adv=dis]') + '\n' + acts(A) + '\n' + notes('ложь');
  if (/атак|бью|напад|убить|драк|меч|стреля|сражен/.test(p)) return prose('Сталь покидает ножны.') + '\n[COMBAT enemies=' + (turn % 3 === 0 ? 'bandit*2' : 'zombie,rat') + ' why="герой атаковал"]\n' + notes('бой');
  if (/отдых|сплю|лагер|привал/.test(p)) return prose('Ты находишь угол, где не дует.') + '\n[REST ' + (turn % 4 === 0 ? 'long' : 'short') + ']\n' + acts(A) + '\n' + notes('отдых');
  if (/вернуться|снова|опять|ещё раз/.test(p)) return prose('Знакомое лицо узнаёт тебя.') + '\n[NPC id=greta rel=+1 note="вспомнила героя"]\n' + acts(A) + '\n' + notes('возврат');
  if (h === 4) return prose('Ты осматриваешься.') + '\n[ITEM +"Ржавый ключ с гербом"]\n[ITEM +plus1_sword]\n[GOLD +9999]\n[XP +5000]\n' + acts(A) + '\n' + notes('проверка клампа');
  return prose('Ты действуешь.') + '\n[CHECK skill=' + ['perception', 'investigation', 'insight', 'athletics'][turn % 4] + ' dc=12]\n' + acts(A) + '\n' + notes('общий ход');
};

// wrapper: ignores engine tails appended to the last message, answers the in-turn [SUMMARY] request, and alternates the
// classic two-call roll flow with the one-call [SUCCESS]/[FAIL] branch format so both paths stay tested
G.MOCK._reply0 = G.MOCK.reply;
G.MOCK.branchMode = true;
G.MOCK.reply = function (msgs) {
  var last = msgs[msgs.length - 1].content, wantSum = /Попутно обнови летопись/.test(last);
  var clean = msgs.map(function (m, i) { return i === msgs.length - 1 ? { role: m.role, content: m.content.replace(/\n\n\[ДВИЖОК\] (Замечание|Попутно)[\s\S]*$/, '') } : m; });
  var out = G.MOCK._reply0(clean);
  if (G.MOCK.branchMode && /\[CHECK /.test(out) && !/летописец|ВНЕ игры/.test(msgs[0].content) && G.MOCK.calls % 2 === 1) {
    var base = clean.concat([{ role: 'assistant', content: out }]);
    var ok = G.MOCK._reply0(base.concat([{ role: 'user', content: '[ДВИЖОК] Проверка: d20=15 +2 = 17 против СЛ 12 — УСПЕХ.' }]));
    var bad = G.MOCK._reply0(base.concat([{ role: 'user', content: '[ДВИЖОК] Проверка: d20=3 +2 = 5 против СЛ 12 — ПРОВАЛ.' }]));
    out = out.replace(/\n?\[ACTIONS[^\]]*\]?/g, '').replace(/\n?\[NOTES[^\]]*\]?/g, '') + '\n[SUCCESS]\n' + ok + '\n[/SUCCESS]\n[FAIL]\n' + bad + '\n[/FAIL]\n[NOTES ветки]';
  }
  if (wantSum) out += '\n[SUMMARY Герой прибыл к Воротам Скорби, говорил с Гретой и Тишей, прошёл в Нижний город; Лазарь указал на Ольховку и монастырь Святой Ирмы; долги и обещания не накоплены, мор продолжается.]';
  return out;
};


if(typeof module!=="undefined")module.exports=G;
