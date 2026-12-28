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
    plus2_sword: { name: 'Меч Последней Присяги (+2)', kind: 'weapon', dmg: '1d8', type: 'рубящий', props: ['versatile'], bonus: 2, cost: 2000, rarity: 'rare' },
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
    amulet_heal: { name: 'Мощевик Сестры Ирмы', kind: 'gear', slot: 'neck', attune: true, charges: 3, heal: '2d4+2', cost: 700, rarity: 'uncommon' },
    amulet_plague: { name: 'Оберег от хвори', kind: 'gear', slot: 'neck', saveAdv: ['disease'], cost: 300, rarity: 'uncommon' },
    cloak_shadow: { name: 'Плащ Тени', kind: 'gear', slot: 'cloak', attune: true, skillAdv: ['stealth'], cost: 800, rarity: 'uncommon' },
    cloak_ash: { name: 'Плащ Сумерек', kind: 'gear', slot: 'cloak', attune: true, resist: ['некротика'], saveBonus: 1, cost: 1800, rarity: 'rare' },
    crown_sun: { name: 'Венец Скованного Солнца', kind: 'gear', slot: 'neck', attune: true, abil: { wis: 2, cha: 2 }, saveBonus: 2, resist: ['излучение'], cost: 50000, rarity: 'artifact' }
  };
  Object.keys(M).forEach(function (k) { G.R.ITEMS[k] = M[k]; });
  var I = {
    plus1_dagger: [1, 'Тонкий кинжал с рунами вдоль дола: +1 к попаданию и урону.', 'Говорят, он режет тише, чем дышит его хозяин.'],
    plus2_sword: [3, 'Длинный меч, перекованный из клинков павших знаменосцев: +2 к попаданию и урону.', 'Каждая присяга оставила на клинке серый след.'],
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
    amulet_health: [0, 'Янтарный амулет с застывшей пчелой: +2 к Телосложению. Нужна настройка.', 'Пока он на тебе, хвори обходят стороной — почти всегда.'],
    amulet_heal: [0, 'Мощевик с частицей мощей: 3 заряда, каждый лечит 2к4+2 хитов (действие). Заряды возвращаются после долгого отдыха. Нужна настройка.', 'Пахнет воском и чужой молитвой.'],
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
