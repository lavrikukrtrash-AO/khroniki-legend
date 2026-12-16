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
