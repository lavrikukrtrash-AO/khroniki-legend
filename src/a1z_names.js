// a1z_names: human-readable Russian names for items the master invents (never show snake_case ids)
G.N = {};
G.N.DICT = {
  ash: 'пепел', ashes: 'пепел', sample: 'образец', samples: 'образцы', church: 'церковный', silver: 'серебро', gold: 'золото', golden: 'золотой', monastery: 'монастырский', keys: 'ключи', key: 'ключ', ring: 'кольцо', letter: 'письмо', letters: 'письма', map: 'карта',
  seal: 'печать', note: 'записка', notes: 'записки', book: 'книга', diary: 'дневник', journal: 'дневник', scroll: 'свиток', scrolls: 'свитки', bone: 'кость', bones: 'кости', skull: 'череп', blood: 'кровь', vial: 'пузырёк', flask: 'фляга', bottle: 'бутыль', coin: 'монета', coins: 'монеты', gem: 'самоцвет', jewel: 'драгоценность',
  amulet: 'амулет', talisman: 'талисман', pendant: 'кулон', necklace: 'ожерелье', relic: 'реликвия', icon: 'икона', cross: 'крест', chalice: 'чаша', cup: 'кубок', candle: 'свеча', candles: 'свечи', herb: 'трава', herbs: 'травы', root: 'корень', flower: 'цветок', mushroom: 'гриб', poison: 'яд', potion: 'зелье',
  dagger: 'кинжал', knife: 'нож', sword: 'меч', axe: 'топор', bow: 'лук', arrow: 'стрела', arrows: 'стрелы', shield: 'щит', armor: 'доспех', cloak: 'плащ', robe: 'ряса', hood: 'капюшон', boots: 'сапоги', gloves: 'перчатки', belt: 'пояс', mask: 'маска', bag: 'сумка', pouch: 'кошель', chest: 'сундук', box: 'шкатулка', sack: 'мешок',
  rope: 'верёвка', torch: 'факел', lantern: 'фонарь', chain: 'цепь', chains: 'цепи', lock: 'замок', shard: 'осколок', fragment: 'обломок', stone: 'камень', crystal: 'кристалл', feather: 'перо', tooth: 'зуб', teeth: 'зубы', claw: 'коготь', scale: 'чешуя', fur: 'мех', hide: 'шкура', cloth: 'ткань', ribbon: 'лента', doll: 'кукла', toy: 'игрушка',
  plague: 'заражённый', cursed: 'проклятый', holy: 'святой', blessed: 'освящённый', ancient: 'древний', old: 'старый', rusty: 'ржавый', broken: 'сломанный', black: 'чёрный', white: 'белый', red: 'красный', dark: 'тёмный', iron: 'железный', copper: 'медный', bronze: 'бронзовый', wooden: 'деревянный', glass: 'стеклянный',
  cult: 'сектантский', cultist: 'сектантский', inquisition: 'инквизиторский', inquisitor: 'инквизиторский', widow: 'вдовий', widows: 'вдовий', barrow: 'курганный', crypt: 'склеп', tomb: 'гробница', grave: 'могильный', dead: 'мёртвый', rat: 'крысиный', wolf: 'волчий', crow: 'вороний', raven: 'вороний',
  pass: 'пропуск', permit: 'пропуск', token: 'жетон', badge: 'знак', signet: 'печатка', banner: 'знамя', flag: 'флаг', document: 'документ', papers: 'бумаги', list: 'список', ledger: 'гроссбух', recipe: 'рецепт', formula: 'формула', serum: 'сыворотка', cure: 'лекарство', medicine: 'лекарство', bandage: 'бинт', balm: 'бальзам', ointment: 'мазь', incense: 'благовония',
  bread: 'хлеб', meat: 'мясо', wine: 'вино', water: 'вода', food: 'еда', rations: 'паёк', pipe: 'трубка', tobacco: 'табак', dice: 'кости', cards: 'карты', mirror: 'зеркало', comb: 'гребень', portrait: 'портрет', painting: 'картина', statue: 'статуэтка', idol: 'идол', figurine: 'фигурка', bell: 'колокольчик', horn: 'рог', whistle: 'свисток',
  the: '', of: '', a: '', an: '', and: 'и', small: 'маленький', large: 'большой', heavy: 'тяжёлый', leather: 'кожаный', piece: 'кусок', bundle: 'свёрток', package: 'свёрток', parcel: 'свёрток', page: 'страница', pages: 'страницы', charm: 'оберег', bead: 'бусина', beads: 'бусы', rosary: 'чётки', prayer: 'молитвенный'
};
G.N.PHRASE = { ash_sample: 'Образец пепла', church_silver: 'Церковное серебро', monastery_keys: 'Ключи монастыря', monastery_key: 'Ключ от монастыря', silver_ring: 'Серебряное кольцо', gold_ring: 'Золотое кольцо', church_seal: 'Церковная печать', holy_relic: 'Святая реликвия', plague_mask: 'Клювастая маска', cult_dagger: 'Сектантский кинжал', old_key: 'Старый ключ', rusty_key: 'Ржавый ключ', blood_vial: 'Пузырёк крови', bone_charm: 'Костяной оберег' };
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
