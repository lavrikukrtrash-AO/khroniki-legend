'use strict';
/* Настоящие ингредиенты и рецепты. Меры в мл, опора — спецификации IBA и классические барные книги. */

// id: [короткое имя, полное имя, вкладка, цвет в бокале, флаги]
const ING = {
  vodka:   ['Водка', 'Водка', 0, '#e6eef6'],
  gin:     ['Джин', 'Джин лондонский сухой', 0, '#dcecf6'],
  rumw:    ['Белый ром', 'Ром белый', 0, '#f2eede'],
  rumd:    ['Тёмный ром', 'Ром тёмный', 0, '#8c3c14'],
  tequila: ['Текила', 'Текила бланко', 0, '#eef2dc'],
  bourbon: ['Бурбон', 'Бурбон', 0, '#c86420'],
  rye:     ['Ржаной', 'Виски ржаной', 0, '#b8581c'],
  scotch:  ['Скотч', 'Скотч купажированный', 0, '#dc9430'],
  islay:   ['Айла', 'Скотч торфяной, Айла', 0, '#d8a840'],
  cognac:  ['Коньяк', 'Коньяк', 0, '#b85420'],
  triple:  ['Трипл-сек', 'Трипл-сек (апельсиновый ликёр)', 1, '#f6e8cc'],
  campari: ['Кампари', 'Кампари', 1, '#e0142c'],
  aperol:  ['Апероль', 'Апероль', 1, '#fc6418'],
  vermr:   ['Красн. вермут', 'Вермут красный сладкий', 1, '#8c2420'],
  vermd:   ['Сухой вермут', 'Вермут сухой', 1, '#eceab0'],
  coffee:  ['Кофейный', 'Кофейный ликёр', 1, '#341408'],
  marasc:  ['Мараскино', 'Мараскино (вишнёвый ликёр)', 1, '#f6f0f2'],
  chart:   ['Шартрез', 'Шартрез зелёный', 1, '#a4d850'],
  violet:  ['Фиалковый', 'Крем-де-виолет (фиалковый ликёр)', 1, '#8c4cd8'],
  bitters: ['Ангостура', 'Биттер «Ангостура», даши', 1, '#7c2410', 'dash'],
  lime:    ['Сок лайма', 'Сок лайма, свежевыжатый', 2, '#d4e894'],
  lemon:   ['Сок лимона', 'Сок лимона, свежевыжатый', 2, '#f6eca0'],
  orange:  ['Апельсин', 'Сок апельсина', 2, '#fca428'],
  cran:    ['Клюква', 'Клюквенный морс', 2, '#d42440'],
  pine:    ['Ананас', 'Сок ананаса', 2, '#f8d860'],
  tomato:  ['Томат', 'Сок томатный', 2, '#cc3018', 'opaque'],
  sugar:   ['Сах. сироп', 'Сахарный сироп 1:1', 2, '#f8f6f0'],
  grena:   ['Гренадин', 'Гренадин (гранатовый сироп)', 2, '#c81030'],
  orgeat:  ['Оржат', 'Оржат (миндальный сироп)', 2, '#f0e0c0', 'opaque'],
  honey:   ['Мёд-имбирь', 'Медово-имбирный сироп', 2, '#f0a428'],
  coco:    ['Кокос', 'Кокосовые сливки', 2, '#fcf8f0', 'opaque'],
  cream:   ['Сливки', 'Сливки', 2, '#fcf4e8', 'opaque'],
  soda:    ['Содовая', 'Содовая', 3, '#eef6fc', 'fizz'],
  tonic:   ['Тоник', 'Тоник', 3, '#eef8f6', 'fizz'],
  ginger:  ['Имб. пиво', 'Имбирное пиво (безалкогольное)', 3, '#e8c47c', 'fizz'],
  cola:    ['Кола', 'Кола', 3, '#3c180c', 'fizz'],
  grape:   ['Грейпфрут', 'Грейпфрутовая содовая', 3, '#f8ac90', 'fizz'],
  prosec:  ['Просекко', 'Просекко', 3, '#f4e49c', 'fizz'],
  espresso:['Эспрессо', 'Эспрессо', 3, '#2c1006'],
  egg:     ['Белок', 'Яичный белок', 3, '#fcf8ec', 'foam'],
  mint:    ['Мята', 'Мята, листья', 3, '#58a858', 'leaf'],
  spice:   ['Специи', 'Вустер, табаско, соль, перец', 3, '#8c2c14', 'dash'],
};
const TABS = ['Крепкое', 'Ликёры', 'Соки', 'Прочее'];
const STRONG = new Set(['vodka','gin','rumw','rumd','tequila','bourbon','rye','scotch','islay','cognac','triple','campari','aperol','vermr','vermd','coffee','marasc','chart','violet','prosec']);
const isF = (id, f) => ING[id][4] === f;

const GLASS = {
  rocks: ['Рокс', 'рокс'], high: ['Хайбол', 'хайбол'], coupe: ['Купе', 'купе'], martini: ['Мартини', 'мартинку'],
  wine: ['Винный', 'винный бокал'], flute: ['Флюте', 'флюте'], hurr: ['Харрикейн', 'харрикейн'], mug: ['Кружка', 'медную кружку'],
};
const GARN = {
  none: 'Без украшения', orange: 'Долька апельсина', lime: 'Долька лайма', lemon: 'Долька лимона', twist: 'Цедра лимона', otwist: 'Цедра апельсина',
  cherry: 'Вишня', olive: 'Оливки', mint: 'Веточка мяты', beans: 'Кофейные зёрна', celery: 'Сельдерей', pineapple: 'Ананас', salt: 'Солёный край',
};
const METH = { build: 'Билд', stir: 'Стир', shake: 'Шейк', blend: 'Бленд' };

/* r: ингредиенты в мл (даши и мята — в порциях); m: техника; g: бокал; ice; d: допустимые украшения (первое — классика);
   mud: мадлер; top: доливается после шейка; opt: необязательное; col: цвет готового; tags; p: цена; f: справка */
const REC = {
  negroni:   { n:'Негрони', r:{gin:30,campari:30,vermr:30}, m:'build', g:'rocks', ice:1, d:['orange','otwist'], tags:'bitter strong red', p:90, col:'#c41c20', f:'Флоренция, около 1919. По легенде, граф Камилло Негрони попросил заменить содовую в «Американо» джином.' },
  martini:   { n:'Сухой мартини', r:{gin:60,vermd:10}, m:'stir', g:'martini', ice:0, d:['olive','twist'], tags:'strong dry clear', p:95, col:'#eef0dc', f:'Джин и вермут, больше ничего. Мешать, а не взбалтывать: так он прозрачный и шёлковый.' },
  daiquiri:  { n:'Дайкири', r:{rumw:60,lime:20,sugar:10}, m:'shake', g:'coupe', ice:0, d:['none','lime'], tags:'sour fresh light', p:80, col:'#e4ecc0', f:'Назван по посёлку возле Сантьяго-де-Куба. Три ингредиента: спрятать ошибку негде.' },
  margarita: { n:'Маргарита', r:{tequila:50,triple:20,lime:15}, m:'shake', g:'coupe', ice:0, d:['salt','lime'], tags:'sour salty fresh', p:90, col:'#e4ecb4', f:'Мексика, 1930–40-е. Соль на краю приглушает горечь и делает кислое ярче.' },
  mojito:    { n:'Мохито', r:{rumw:45,lime:20,sugar:10,mint:1,soda:60}, m:'build', g:'high', ice:1, mud:1, d:['mint','lime'], tags:'fresh fizzy sweet mint', p:95, col:'#d8ecc0', f:'Гавана. Мяту прижимают мадлером, а не растирают в кашу: иначе горчит.' },
  oldfash:   { n:'Олд фэшнд', r:{bourbon:45,sugar:5,bitters:2}, m:'stir', g:'rocks', ice:1, d:['otwist','orange','cherry'], tags:'strong classic bitter', p:90, col:'#c4641c', f:'В 1806-м «коктейлем» звали крепкое с сахаром, водой и биттером. Это он и есть, по старинке.' },
  manhattan: { n:'Манхэттен', r:{rye:50,vermr:20,bitters:1}, m:'stir', g:'coupe', ice:0, d:['cherry'], tags:'strong classic sweet', p:95, col:'#a43c18', f:'Нью-Йорк, 1870–80-е. Ржаной виски, красный вермут, капля биттера и вишня.' },
  whsour:    { n:'Виски сауэр', r:{bourbon:45,lemon:25,sugar:20}, opt:{egg:20}, m:'shake', g:'rocks', ice:1, d:['orange','cherry','otwist'], tags:'sour classic', p:90, col:'#f0b85c', f:'Был уже в книге Джерри Томаса, 1862. Яичный белок по желанию: даёт пену и мягкость.' },
  mule:      { n:'Московский мул', r:{vodka:45,lime:10,ginger:120}, m:'build', g:'mug', ice:1, d:['lime'], tags:'fizzy fresh spicy', p:85, col:'#e8d090', f:'Не из Москвы, а из Лос-Анджелеса, 1941. Водку никто не брал, имбирное пиво тоже. Вместе пошло.' },
  cosmo:     { n:'Космополитен', r:{vodka:40,triple:15,lime:15,cran:30}, m:'shake', g:'martini', ice:0, d:['twist','otwist'], tags:'sour sweet pink light', p:95, col:'#e86078', f:'Конец 1980-х. Клюквы ровно столько, чтобы порозовел, а не стал компотом.' },
  espmart:   { n:'Эспрессо-мартини', r:{vodka:50,coffee:30,espresso:30,sugar:10}, m:'shake', g:'martini', ice:0, d:['beans'], tags:'coffee strong sweet', p:100, col:'#3c1808', foam:1, f:'Лондон, 1980-е, Дик Брэдселл. Гостья попросила то, что «разбудит, а потом прибьёт».' },
  gintonic:  { n:'Джин-тоник', r:{gin:50,tonic:100}, m:'build', g:'high', ice:1, d:['lime','lemon'], tags:'fizzy bitter fresh light', p:70, col:'#e8f4f0', f:'Британцы в Индии пили хинин от малярии. С джином лекарство пошло охотнее.' },
  collins:   { n:'Том Коллинз', r:{gin:45,lemon:30,sugar:15,soda:60}, m:'build', g:'high', ice:1, d:['lemon','cherry'], tags:'fizzy sour fresh light', p:80, col:'#f0f0c4', f:'В 1874-м Нью-Йорк разыгрывали: «Некий Том Коллинз про тебя гадости говорит». Коктейль остался.' },
  spritz:    { n:'Апероль шприц', r:{prosec:90,aperol:60,soda:30}, m:'build', g:'wine', ice:1, d:['orange'], tags:'fizzy bitter light sweet', p:85, col:'#fc7c28', f:'Венето. Апероль придумали в Падуе в 1919-м, а вино разбавляли водой ещё раньше.' },
  whruss:    { n:'Белый русский', r:{vodka:50,coffee:20,cream:30}, m:'build', g:'rocks', ice:1, d:['none','beans'], tags:'creamy sweet coffee', p:85, col:'#c8a484', f:'К России отношения не имеет, просто водка. Халат и коврик в комплект не входят.' },
  blruss:    { n:'Чёрный русский', r:{vodka:50,coffee:20}, m:'build', g:'rocks', ice:1, d:['none','cherry'], tags:'strong sweet coffee', p:75, col:'#381408', f:'Брюссель, 1949, бармен отеля «Метрополь» Гюстав Топс.' },
  sidecar:   { n:'Сайдкар', r:{cognac:50,triple:20,lemon:20}, m:'shake', g:'coupe', ice:0, d:['otwist','twist','none'], tags:'sour strong classic', p:100, col:'#e4a050', f:'Париж или Лондон, 1920-е: оба города спорят. «Сайдкар» — мотоциклетная коляска.' },
  paloma:    { n:'Палома', r:{tequila:50,lime:5,grape:100}, m:'build', g:'high', ice:1, d:['lime','salt'], tags:'fizzy fresh bitter light', p:80, col:'#f8b49c', f:'«Голубка». В Мексике её пьют чаще, чем Маргариту.' },
  mary:      { n:'Кровавая Мэри', r:{vodka:45,tomato:90,lemon:15,spice:2}, m:'stir', g:'high', ice:1, d:['celery','lemon'], tags:'spicy salty savory red', p:90, col:'#bc2c14', f:'Париж, 1920-е, Harry’s New York Bar. Завтрак, который притворяется коктейлем.' },
  colada:    { n:'Пина колада', r:{rumw:50,coco:30,pine:50}, m:'blend', g:'hurr', ice:0, d:['pineapple','cherry'], tags:'sweet creamy tropical', p:100, col:'#fcf0b8', f:'Сан-Хуан, 1954. С 1978-го официальный напиток Пуэрто-Рико.' },
  aviation:  { n:'Авиация', r:{gin:45,marasc:15,lemon:15,violet:5}, m:'shake', g:'coupe', ice:0, d:['cherry'], tags:'sour floral violet', p:105, col:'#b8acdc', f:'Хуго Энслин, 1916. Капля фиалки, и бокал становится цвета неба перед сумерками.' },
  lastword:  { n:'Последнее слово', r:{gin:20,chart:20,marasc:20,lime:20}, m:'shake', g:'coupe', ice:0, d:['none','cherry','lime'], tags:'sour herbal sweet strong', p:110, col:'#c4e07c', f:'Детройт, 1916. Всё поровну. Забыли на полвека, вернул бармен из Сиэтла в 2004-м.' },
  boulev:    { n:'Бульвардье', r:{bourbon:45,campari:30,vermr:30}, m:'stir', g:'rocks', ice:1, d:['otwist','orange','cherry'], tags:'bitter strong red classic', p:100, col:'#a82018', f:'Париж, 1927. Негрони, который вместо джина взял виски и повзрослел.' },
  cuba:      { n:'Куба либре', r:{rumw:50,lime:10,cola:120}, m:'build', g:'high', ice:1, d:['lime'], tags:'fizzy sweet', p:70, col:'#5c2814', f:'Гавана, около 1900. «За свободную Кубу!» — и лайм, без него это просто ром с колой.' },
  french75:  { n:'Френч 75', r:{gin:30,lemon:15,sugar:15,prosec:60}, top:['prosec'], m:'shake', g:'flute', ice:0, d:['twist','none','cherry'], tags:'fizzy sour strong light', p:105, col:'#f4e8a8', f:'Назван в честь 75-мм пушки: отдача похожая. Игристое — только после шейкера!' },
  stormy:    { n:'Дарк-н-сторми', r:{rumd:60,ginger:100}, m:'build', g:'high', ice:1, d:['lime'], tags:'fizzy spicy strong', p:85, col:'#b86c2c', f:'Бермуды. Тёмный ром поверх имбирного пива: как туча над водой.' },
  penicil:   { n:'Пенициллин', r:{scotch:60,lemon:20,honey:20,islay:5}, m:'shake', g:'rocks', ice:1, d:['none','twist','lemon'], tags:'sour smoky spicy strong', p:110, col:'#ecb448', f:'Нью-Йорк, 2005, Сэм Росс. Мёд, имбирь, лимон и торфяной дым: простуда сдаётся первой.' },
  sunrise:   { n:'Текила санрайз', r:{tequila:45,orange:90,grena:15}, m:'build', g:'high', ice:1, d:['orange','cherry'], tags:'sweet fruity', p:85, col:'#fca428', col2:'#e02c30', f:'Гренадин тяжелее сока, поэтому тонет, и в бокале светает. Не размешивать.' },
  maitai:    { n:'Май Тай', r:{rumd:30,rumw:30,triple:15,orgeat:15,lime:30,sugar:5}, m:'shake', g:'rocks', ice:1, d:['mint','lime','pineapple'], tags:'sour tropical strong', p:110, col:'#e0903c', f:'Окленд, 1944, Trader Vic. «Маитаи роа аэ» по-таитянски — «не от мира сего».' },
  shirley:   { n:'Ширли Темпл', r:{ginger:120,grena:10}, m:'build', g:'high', ice:1, d:['cherry','lemon'], tags:'zero fizzy sweet', p:50, col:'#f08458', f:'Без алкоголя. Назван в честь актрисы, которая терпеть его не могла: «слишком сладко».' },
};
const TAGS = { sour:'кислый', sweet:'сладкий', bitter:'горький', strong:'крепкий', fizzy:'с пузырьками', fresh:'свежий', creamy:'сливочный', coffee:'кофейный', spicy:'острый', classic:'классика', light:'лёгкий', zero:'без алкоголя', dry:'сухой', salty:'солёный', smoky:'дымный', tropical:'тропический', floral:'цветочный', herbal:'травяной', red:'красный', pink:'розовый', mint:'мятный', fruity:'фруктовый', savory:'пряный', clear:'прозрачный', violet:'фиалковый' };
const FILTERS = ['все', 'sour', 'sweet', 'bitter', 'strong', 'fizzy', 'fresh', 'classic', 'zero'];
const JIG = [5, 10, 15, 20, 30, 45, 60];
const unit = (id, n) => isF(id, 'dash') ? n + (n === 1 ? ' даш' : n < 5 ? ' даша' : ' дашей') : isF(id, 'leaf') ? n + (n === 1 ? ' пучок' : n < 5 ? ' пучка' : ' пучков') : n + ' мл';

const SHOP = {
  jigger: { n:'Японский джиггер', p:180, d:'Сталь, риски до миллилитра. Небольшая неточность в пропорциях прощается.' },
  lamp:   { n:'Фитолампа', p:120, d:'Розовый свет для лимонного дерева. Растёт вдвое быстрее.' },
  notes:  { n:'Тетрадь прежнего бармена', p:90, d:'На полях — кто что любит. Подскажет, что имеет в виду гость, когда говорит загадками.' },
  vinyl:  { n:'Пластинка «Дождь в Надире»', p:60, d:'Две новые дорожки для музыкального автомата.' },
  coffee: { n:'Пачка настоящего кофе', p:40, d:'На одну ночь: руки не дрожат, зелёная зона в шейке и стире шире.', once:1 },
};
const RENT = 40, WAGE = 130, GOAL = 1300;
