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
    blurb: 'Самые многочисленные и самые упрямые. Люди Вельмарки пережили войну, голод и мертвецов, что встают из курганов, — и всё ещё торгуются за каждую корку.' },
  elf: { name: 'Эльф', bonus: { dex: 2, int: 1 }, speed: 30, dark: true, skills: ['perception'], traits: ['Тёмное зрение', 'Наследие фей: преимущество против очарования, сон не властен', 'Острые чувства: владение Внимательностью', 'Транс: долгий отдых за 4 часа'],
    blurb: 'Последние из Древних Рощ, вырубленных под осадные машины. Живут долго — и помнят всё, что люди предпочли забыть.' },
  dwarf: { name: 'Дварф', bonus: { con: 2, wis: 1 }, speed: 25, dark: true, hpPerLevel: 1, resist: ['яд'], traits: ['Тёмное зрение', 'Дварфская стойкость: преимущество против яда, сопротивление яду', 'Крепость холмов: +1 хит за уровень'],
    blurb: 'Горные кланы замуровали ворота, когда в глубинах проснулось то, что они раскопали. Те, кто остался снаружи, — изгнанники, наёмники и должники.' },
  halfling: { name: 'Полурослик', bonus: { dex: 2, cha: 1 }, speed: 25, lucky: true, traits: ['Везучий: выпавшая 1 на d20 перебрасывается', 'Храбрый: преимущество против испуга', 'Проворство: проходит мимо больших существ'],
    blurb: 'Малый народ хуторов и мельниц. Их деревни горели первыми — их смех звучит последним.' },
  halforc: { name: 'Полуорк', bonus: { str: 2, con: 1 }, speed: 30, dark: true, skills: ['intimidation'], relentless: true, savage: true, traits: ['Тёмное зрение', 'Угрожающий вид: владение Запугиванием', 'Непоколебимая стойкость: раз за долгий отдых при 0 хитов остаётся с 1', 'Свирепые атаки: на крите +1 кость урона оружия'],
    blurb: 'Дети войны, которых не хотела ни одна из сторон. Наёмные роты платят им вдвое — и хоронят отдельно.' },
  tiefling: { name: 'Тифлинг', bonus: { int: 1, cha: 2 }, speed: 30, dark: true, resist: ['огонь'], traits: ['Тёмное зрение', 'Адское сопротивление: сопротивление огню', 'Дьявольское наследие: заклинание «Чудотворство»; с 3 уровня «Адское возмездие» раз в день'],
    blurb: 'Рога, хвост и глаза цвета углей. Церковь называет их «отмеченными» и винит во всём — в неурожае, падеже и пропавших детях.' }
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
  leech: { name: 'Ученик лекаря-клювоноса', skills: ['medicine', 'nature'], gold: 10, gear: ['herb_mask', 'healers_kit', 'herbs'], feature: 'Клювастая маска: в карантинных кварталах тебя пропускают — и сторонятся.' },
  convict: { name: 'Беглый каторжник', skills: ['stealth', 'deception'], gold: 5, gear: ['crowbar', 'dark_cloak'], feature: 'Каторжные связи: в любой дыре найдётся тот, кто сидел с тобой на одной цепи.' },
  puppeteer: { name: 'Бродячий кукольник', skills: ['performance', 'sleight'], gold: 12, gear: ['puppet', 'disguise_kit'], feature: 'Ярмарочная слава: в сёлах тебя помнят по представлениям; люди говорят с тобой охотнее, чем с чужаками.' },
  scribe: { name: 'Изгнанный книжник', skills: ['history', 'arcana'], gold: 10, gear: ['ink_quill', 'letter_seal'], feature: 'Читатель запретного: ты знаешь, где в архивах прячут то, что Церковь пометила «сжечь».' },
  gravedigger: { name: 'Могильщик', skills: ['religion', 'perception'], gold: 8, gear: ['shovel', 'lantern'], feature: 'Друг мёртвых: могильщики, звонари и висельники рассказывают тебе то, о чём молчат живые.' },
  // v0.6.1.2
  smuggler: { name: 'Речной контрабандист', skills: ['athletics', 'deception'], gold: 14, gear: ['rope', 'smuggler_token'], feature: 'Тайные причалы: на любой реке ты знаешь, кому шепнуть, чтобы груз или человек переправился без досмотра — за долю.' },
  noble: { name: 'Лишённый наследства', skills: ['history', 'persuasion'], gold: 25, gear: ['signet_ring', 'fine_clothes'], feature: 'Остатки имени: мелкие чиновники и стража ещё кланяются гербу на твоём перстне, а старые враги рода ищут этот перстень.' },
  hunter: { name: 'Лесной охотник', skills: ['survival', 'animal'], gold: 10, gear: ['hunting_trap', 'rations'], feature: 'Лесная тропа: ты находишь дичь, воду и ночлег там, где другие голодают, и читаешь следы — звериные и не только.' },
  informer: { name: 'Бывший осведомитель Инквизиции', skills: ['investigation', 'insight'], gold: 12, gear: ['informer_badge', 'ink_quill'], feature: 'Списки доносов: ты помнишь пароли и тайные дома Инквизиции; старые кураторы могут помочь — или вспомнить о твоём побеге.' },
  urchin: { name: 'Уличный сирота', skills: ['stealth', 'sleight'], gold: 4, gear: ['plague_map', 'torch'], feature: 'Дети улиц: беспризорники и нищие делятся с тобой слухами, прячут тебя и водят крышами и подвалами.' }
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
  ash_balm: { name: 'Полынный бальзам', kind: 'potion', cures: 'plague', heal: '1d4', cost: 80 },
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
  incense: { name: 'Благовония (5 палочек)', kind: 'gear', cost: 1 },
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
  letter_seal: { name: 'Печать отлучённого аббатства', kind: 'trinket', cost: 0 },
  shovel: { name: 'Лопата', kind: 'gear', cost: 2 },
  lantern: { name: 'Фонарь', kind: 'gear', cost: 5 },
  rope: { name: 'Пеньковая верёвка (50 футов)', kind: 'gear', cost: 1 },
  torch: { name: 'Факел', kind: 'gear', cost: 0 },
  rations: { name: 'Сухой паёк (день)', kind: 'gear', cost: 1 },
  // v0.6.1.2: gear of the new backgrounds (keepsakes are worth nothing to traders, like the older ones)
  smuggler_token: { name: 'Подпиленная бляха Соляной гильдии', kind: 'trinket', cost: 0 },
  signet_ring: { name: 'Перстень с родовым гербом', kind: 'trinket', cost: 0 },
  fine_clothes: { name: 'Поношенный дворянский камзол', kind: 'gear', cost: 2 },
  hunting_trap: { name: 'Охотничий капкан', kind: 'gear', cost: 3 },
  informer_badge: { name: 'Медный знак осведомителя', kind: 'trinket', cost: 0 },
  plague_map: { name: 'Самодельная карта лазов и крыш', kind: 'trinket', cost: 0 }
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
  zombie: { name: 'Ходячий мертвец', ac: 8, hp: '3d8+9', atk: [['удар гнилыми руками', 3, '1d6+1', 'дробящий']], n: 1, xp: 50, cr: 0.25, undead: true, fort: true, dex: -2, morale: 0, talk: false, look: 'zombie' },
  ghoul: { name: 'Трупоед', ac: 12, hp: '5d8', atk: [['когти', 4, '2d4+2', 'рубящий', 'paralyze10']], n: 1, xp: 200, cr: 1, undead: true, dex: 2, morale: 0, talk: false, look: 'ghoul' },
  skeleton: { name: 'Костяной ратник', ac: 13, hp: '2d8+4', atk: [['ржавый меч', 4, '1d6+2', 'колющий']], n: 1, xp: 50, cr: 0.25, undead: true, dex: 2, vuln: ['дробящий'], morale: 0, talk: false, look: 'skeleton' },
  cultist: { name: 'Сектант Тихой Матери', ac: 12, hp: '2d8', atk: [['серп', 3, '1d6+1', 'рубящий']], n: 1, xp: 25, cr: 0.125, dex: 1, morale: 0.4, talk: true, look: 'cultist' },
  fanatic: { name: 'Певчая Тихой Матери', ac: 13, hp: '6d8+6', atk: [['ритуальный нож', 4, '1d4+2', 'колющий'], ['слово гнили', 0, '2d10', 'некротика', 'save:wis:12']], n: 2, xp: 450, cr: 2, dex: 2, morale: 0.25, talk: true, look: 'fanatic' },
  bandit: { name: 'Мародёр', ac: 12, hp: '2d8+2', atk: [['тесак', 3, '1d6+1', 'рубящий']], n: 1, xp: 25, cr: 0.125, dex: 1, morale: 0.5, talk: true, look: 'bandit' },
  captain: { name: 'Атаман мародёров', ac: 15, hp: '10d8+20', atk: [['сабля', 5, '1d6+3', 'рубящий'], ['кинжал', 5, '1d4+3', 'колющий']], n: 3, xp: 450, cr: 2, dex: 3, morale: 0.3, talk: true, look: 'captain' },
  thug: { name: 'Громила', ac: 11, hp: '5d8+10', atk: [['дубина', 4, '1d6+2', 'дробящий']], n: 2, xp: 100, cr: 0.5, dex: 0, morale: 0.4, talk: true, look: 'thug' },
  guard: { name: 'Карантинный стражник', ac: 16, hp: '2d8+2', atk: [['алебарда', 3, '1d10+1', 'рубящий']], n: 1, xp: 25, cr: 0.125, dex: 1, morale: 0.5, talk: true, look: 'guard' },
  veteran: { name: 'Пёс Вдовы, ветеран', ac: 17, hp: '9d8+18', atk: [['двуручник', 5, '2d6+3', 'рубящий']], n: 2, xp: 700, cr: 3, dex: 1, morale: 0.3, talk: true, look: 'veteran' },
  wolf: { name: 'Серый волк', ac: 13, hp: '2d8+2', atk: [['укус', 4, '2d4+2', 'колющий', 'prone']], n: 1, xp: 50, cr: 0.25, dex: 2, morale: 0.3, talk: false, beast: true, look: 'wolf' },
  dire_wolf: { name: 'Курганный волкодлак', ac: 14, hp: '5d10+10', atk: [['укус', 5, '2d6+3', 'колющий', 'prone']], n: 1, xp: 200, cr: 1, dex: 2, morale: 0.25, talk: false, beast: true, look: 'wolf' },
  rat: { name: 'Трупная крыса', ac: 12, hp: '2d6', atk: [['укус', 4, '1d4+2', 'колющий', 'disease']], n: 1, xp: 25, cr: 0.125, dex: 2, morale: 0.3, talk: false, beast: true, look: 'rat' },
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
    breath: { name: 'Дыхание хвори', save: 'con', dc: 14, dmg: '6d6', type: 'яд' }, summon: 'zombie', look: 'boss' },
  boss_vedana: { name: 'Мать Ведана, Голос Тишины', ac: 13, hp: '12d8+24', atk: [['серп жатвы', 6, '2d6+3', 'рубящий'], ['колыбельная', 0, '3d8', 'психическая', 'save:wis:14']], n: 2, xp: 1100, cr: 4, dex: 2, morale: 0, talk: true, boss: true, summon: 'cultist', look: 'fanatic' }
};
G.R.CONDITIONS = { poisoned: 'Отравлен', prone: 'Сбит с ног', paralyzed: 'Парализован', frightened: 'Испуган', plague: 'Могильная хворь', blinded: 'Ослеплён', exhausted: 'Истощение', charmed: 'Очарован', restrained: 'Опутан', asleep: 'Спит', stunned: 'Ошеломлён', bleeding: 'Кровотечение' };
