// a8zzzzzzzzzzzzzzzz_folk: v0.8.0 every town its own people, and no name twice in Вельмарка.
//  - Each of the 17 places gets its residents when a game starts (a city 9–12, a town 7, a village 6, a hamlet, an abbey 4, ruins
//    and wild lands 3): an adult with an age, a trade that fits the place (no second smith where the world already has one), a look,
//    a manner of speech, a character, what they want, a secret (for the master), a small trouble of their own (a hook for a story),
//    and a tie to a neighbour. The roster is stored in the save (it never changes under a saved game).
//  - Names: first names are unique across the whole country — not one resident shares a first name with a person of the world's
//    own data (people, merchants, keepers, sect heads, quest people, scenarios) or with anyone the save already knows.
//  - The master gets «ЖИТЕЛИ» of the place the hero is in and a short list of free names for new people. If it still brings a new
//    person under a name somebody else already carries (a second «Марта» in another town), the engine renames the newcomer — in the
//    tags, the prose (every case form) and the history — and tells the master the new name.
//  - A resident named in the story is met: «Знакомые», a portrait, the age, the place's cast; tags by the first name land on them.
(function () {
var FK = G.FK = {};
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var cut = function (s, n) { return G.PR.cut(String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), n); };
var esc = function (w) { return String(w).replace(/[.*+?^$()|\[\]\\{}]/g, '\\$&'); };
var gf = function (s, g) { return String(s).replace(/\{([^|{}]*)\|([^|{}]*)\}/g, function (a, m, f) { return g === 'f' ? f : m; }); };
var CY = 'А-Яа-яЁё';

// ---------------------------------------------------------------- name pools (by gender and declension)
// c: a man's name on a hard consonant (Стоян: Стояна, Стояну, Стояном, Стояне); ei: on -ей/-ай/-ой (Гордей: Гордея, Гордею…);
// a: on -а (Милена: Милены, Милене, Милену, Миленой); ja: on -я (Дарья: Дарьи, Дарье, Дарью, Дарьей)
FK.POOL = {
  m: { c: ('Бажен Белояр Бережан Болеслав Борислав Боян Братислав Будимир Вадим Венцеслав Витомир Владимир Воислав Володар Всеволод Вышеслав Годимир Горазд Градимир Деян Добромир Доброслав Драгомир ' +
      'Звенислав Златан Зореслав Колояр Ладислав Любомир Любим Людомир Мечислав Милан Мстислав Негомир Остромир Пересвет Путимир Радан Радомир Ратибор Светозар Святослав Станимир Стоян Тихомир ' +
      'Твердислав Ярополк Яромир Ярослав Велизар Здебор Тихон Прохор Елизар Кондрат Назар Панас Филат Харитон Агап Аким Ипат Пахом Ефим Демид Захар Игнат Клим Макар Мартын Никифор Онисим Платон ' +
      'Родион Самсон Трофим Устин Федот Яков Емельян Капитон Кирьян Лукьян Нил Тарас Филипп Гостомысл Бронислав Ведислав Всеслав Годослав Добран Желислав Изяслав Курбат Милорад Мирогост Невзор ' +
      'Радослав Ратмир Славомир Станислав Твердимир Хотен Чеслав Яробор Беримир Велибор Гремислав Доброгост Жирослав Зорян Лучезар Ольгерд Предислав Сбыслав Сновид Томил Хвалимир Ясномир Боримир ' +
      'Буеслав Вячеслав Ростимир Велемир Гордослав Ждислав Лютобор Межамир Остромысл Пребор Радогост Своерад Тверд Уневит Хотимир Ярун Вешняк Будислав').split(' '),
    ei: 'Гордей Матвей Елисей Еремей Андрей Тимофей Дорофей Пантелей Ерофей Корней Мокей Сысой Ермолай Овсей Фаддей Аггей Николай Агей'.split(' ') },
  f: { a: ('Милена Ждана Горислава Дарина Добромила Доброслава Звенислава Зоряна Красава Ладимира Людмила Милослава Млада Неждана Огняна Радмила Ратмира Светлана Славяна Снежана Станислава Цветана ' +
      'Чеслава Ярослава Яромира Беляна Божена Бронислава Веселина Владислава Всеслава Гордана Драгана Желана Заряна Лучезара Любомира Негослава Предслава Рогнеда Росава Руслана Светозара Стояна Улада ' +
      'Хотеслава Ярина Агриппина Акулина Анфиса Глафира Зинаида Капитолина Марфа Матрёна Серафима Фёкла Аграфена Василиса Ульяна Фаина Елена Ирина Марина Степанида Ведислава Велена Гореслава Дарена ' +
      'Зорина Любослава Мирина Милана Пребрана Радослава Сияна Смеяна Тихомира Хвалислава Ясмина Белослава Вояна Дружана Лебедяна Мстислава Остромира Светояра Домна Улита Раиса Христина Татьяна ' +
      'Арина Забела Ольга Голуба Велеслава Миролюба Добрава Жизнеслава Златояра Красимира Ладомира').split(' ').filter(function (n) { return !/ша$|ия$/.test(n); }),
    ja: 'Дарья Прасковья Аксинья Устинья Лукерья Таисья Пелагея Аглая Софья Наталья Марья Анисья Феодосья Ксенья Фотинья Гликерья Маланья Неонилья Евпраксея Арья Василья Ефимья Олимпиадья Татья'.split(' ').filter(function (n) { return !/(Арья|Василья|Олимпиадья|Татья|Евпраксея)$/.test(n); }) }
};
// nicknames that make a full name; they never identify a person by themselves
FK.EPI = {
  m: 'Кремень Бирюк Ворчун Молчун Сухарь Гвоздь Жердь Шило Лапоть Клин Рябой Рыжий Сивый Лысый Косматый Чернобров Белоус Кривонос Долгорук Беспалый Глухарь Чеботарь Бондарь Гончар Коваль Шорник Скорняк Ткач Пасечник Дегтярь Солодовник Возняк Горбыль Кочет Пырей Корень Сокол Ворон Щегол Дятел Ёрш Овсяник Подкова Тёрн Угрюмец'.split(' '),
  f: 'Рябая Рыжая Сивая Синица Ласка Галка Сорока Иголка Горлица Перепёлка Щеглиха Ткачиха Бондарчиха Хохотушка Крапива Полынь Рябина Калина Пасечница Солодиха Дегтяриха Шорничиха Ягода Медуница Кукушка Чернава Белуха Певунья Сизая Вербена Осока Ольха'.split(' ')
};
FK.EPI_SET = {}; FK.EPI.m.concat(FK.EPI.f).forEach(function (e) { FK.EPI_SET[lc(e)] = 1; });

// ---------------------------------------------------------------- declension
FK.cls = function (F) { var f = lc(F); if (/ий$/.test(f)) return 'ii'; if (/[еаоуы]й$/.test(f)) return 'ei'; if (/ь$/.test(f)) return 'soft'; if (/ия$/.test(f)) return 'ia'; if (/я$/.test(f)) return 'ja'; if (/а$/.test(f)) return 'a'; if (/[бвгдзклмнпрстфх]$/.test(f)) return 'c'; return 'x'; };
// case forms: [nom, gen, dat, acc, ins, pre, ins2]
FK.forms = function (F) {
  F = String(F); var k = FK.cls(F), s = F.slice(0, -1), last = F.slice(-1);
  switch (k) {
    case 'c': return [F, F + 'а', F + 'у', F + 'а', F + (/[жшщчц]$/.test(F) ? 'ем' : 'ом'), F + 'е'];
    case 'ei': return [F, s + 'я', s + 'ю', s + 'я', s + 'ем', s + 'е'];
    case 'ii': return [F, s + 'я', s + 'ю', s + 'я', s + 'ем', s + 'и'];
    case 'soft': return [F, s + 'я', s + 'ю', s + 'я', s + 'ем', s + 'е'];
    case 'a': return [F, s + (/[гкхжшщч]$/.test(s) ? 'и' : 'ы'), s + 'е', s + 'у', s + (/[жшщчц]$/.test(s) ? 'ей' : 'ой'), s + 'е', s + (/[жшщчц]$/.test(s) ? 'ею' : 'ою')];
    case 'ja': return [F, s + 'и', s + 'е', s + 'ю', s + 'ей', s + 'е', s + 'ею'];
    case 'ia': return [F, s + 'и', s + 'и', s + 'ю', s + 'ей', s + 'и', s + 'ею'];
    default: return [F];
  }
};
FK.gOfName = function (F) { var k = FK.cls(F); return k === 'a' || k === 'ja' || k === 'ia' ? 'f' : 'm'; };
// every case form of one first name in a text becomes the same case of another (capitalised words only)
FK.reform = function (text, oldF, newF) {
  var a = FK.forms(oldF), b = FK.forms(newF), map = {}; if (a.length < 2 || b.length < 2) { a = [oldF]; b = [newF]; }
  a.forEach(function (o, i) { if (!map[o]) map[o] = b[i] || b[i === 6 ? 4 : 0]; });
  var keys = Object.keys(map).sort(function (x, y) { return y.length - x.length; }); if (!keys.length) return text;
  var re = new RegExp('(^|[^' + CY + '])(' + keys.map(esc).join('|') + ')(?![' + CY + '])', 'g');
  return String(text).replace(re, function (all, p, w) { return p + map[w]; });
};

// ---------------------------------------------------------------- the names the world's own data already uses
FK._corpus = null;
FK.corpus = function () {
  if (FK._corpus) return FK._corpus; var words = Object.create(null), add = function (o) { var s; try { s = typeof o === 'string' ? o : JSON.stringify(o); } catch (e) { return; } (String(s || '').match(/[А-ЯЁ][а-яё]+/g) || []).forEach(function (w) { words[lc(w)] = 1; }); };
  add(G.W.npcs); add(G.W.regions); add(G.W.PLACES || {}); add(G.W.NPCSEED || {}); add(G.W.factions); add(G.TR ? G.TR.M : {}); add(G.CT ? G.CT.SEED : {}); add(G.DK ? G.DK.SECTS : {}); add(G.FW ? G.FW.F : {});
  add(G.QL ? { n: G.QL.NPCS, l: G.QL.LINES } : {}); add(G.SG ? G.SG.BG : {}); add(G.SG ? G.SG.BG_WHO : {}); add(G.ST || {}); add(G.W.opening ? String(G.W.opening.toString()) : '');
  try { add(G.R.MONSTERS); } catch (e) {}
  Object.keys(G.NP.CANON || {}).forEach(function (k) { words[lc(k)] = 1; });
  return (FK._corpus = words);
};
// a candidate first name is free of the static world: none of its case forms is a name there, and it is not a world name ± -а
FK.staticFree = function (F) { var W = FK.corpus(), f = lc(F); if (FK.forms(F).some(function (x) { return W[lc(x)]; })) return false; if (W[f + 'а'] || W[f + 'я']) return false; if (/[ая]$/.test(f) && W[f.slice(0, -1)]) return false; if (FK.EPI_SET[f]) return false; return true; };
// first names in use in this save
FK.first = function (name) { var ws = String(name || '').replace(/[«»"“”()]/g, ' ').split(/[\s\-]+/).filter(function (w) { return /^[А-ЯЁ][а-яё]{1,}/.test(w); }); for (var i = 0; i < ws.length; i++) { if (G.DLG && G.DLG.TITLE.test(ws[i])) continue; if (G.NP.TITLE_W && G.NP.TITLE_W.test(ws[i]) && i < ws.length - 1) continue; return ws[i]; } return ws[0] || ''; };
FK.usedSt = function (st) {
  var u = Object.create(null), put = function (n) { var f = FK.first(n); if (f) u[lc(f)] = n; };
  if (!st) return u;
  Object.keys(st.minor || {}).forEach(put); Object.keys(st.cast || {}).forEach(function (k) { put((st.cast[k] || {}).name); }); Object.keys(st.npcMeta || {}).forEach(function (k) { put((st.npcMeta[k] || {}).name); });
  (st.party || []).forEach(function (m) { put(m && m.name); });
  if (st.ho && typeof st.ho === 'object') { Object.keys(st.ho.workers || {}).forEach(function (k) { put((st.ho.workers[k] || {}).name); }); (st.ho.home || []).forEach(function (x) { put(x && x.name); }); }
  ((st.folk && st.folk.p) || []).forEach(function (r) { put(r.n); });
  if (st.pc) put(st.pc.name);
  return u;
};
FK.isFree = function (st, F, extra, used) { var f = lc(F); if (!FK.staticFree(F)) return false; if ((used || FK.usedSt(st))[f]) return false; if (extra && extra[f]) return false; return true; };
FK.hash = function (s) { return G.NP.hash(String(s)); };
FK.rng = function (seed) { return G.NP.rng(seed >>> 0 || 1); };
FK.shuffle = function (arr, r) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
// a free first name of a gender (and declension class when given), deterministic for a seed
FK.freeName = function (st, g, cls, salt, extra) {
  var used = FK.usedSt(st), P = FK.POOL[g === 'f' ? 'f' : 'm'], keys = cls && P[cls] ? [cls] : Object.keys(P), r = FK.rng(FK.hash(((st && st.seed) || 1) + '|' + (salt || '') + '|' + g + '|' + (cls || '')));
  for (var pass = 0; pass < 2; pass++) { var pool = []; (pass ? Object.keys(P) : keys).forEach(function (k) { pool = pool.concat(P[k]); }); var sh = FK.shuffle(pool, r);
    for (var i = 0; i < sh.length; i++) if (FK.isFree(st, sh[i], extra, used)) return sh[i]; }
  return null;
};
FK.freeList = function (st, node, n) { var out = { f: [], m: [] }, ex = Object.create(null); ['f', 'm'].forEach(function (g) { for (var i = 0; i < n; i++) { var x = FK.freeName(st, g, null, 'free|' + node + '|' + i, ex); if (!x) break; ex[lc(x)] = 1; out[g].push(x); } }); return out; };

// ---------------------------------------------------------------- trades by the kind of place
// 'key|man|woman|skills|age from-to|district (Вельград)'; skills: war coin craft heal faith lore shadow talk law land
FK.T = function (s) { var p = s.split('|'), a = (p[4] || '20-60').split('-'); return { key: p[0], m: p[1], f: p[2], sk: (p[3] || '').split(','), a0: +a[0], a1: +a[1], reg: p[5] || '' }; };
FK.ROLES = {
  city: ['guard|стражник у ворот|стражница у ворот|war|20-50|gate', 'sergeant|десятник городской стражи|десятница городской стражи|war,law|30-55|gate', 'inn|хозяин постоялого двора у рынка|хозяйка постоялого двора у рынка|talk,coin|28-65|lower',
    'smith|кузнец|кузнечных дел мастерица|craft,war|25-60|lower', 'healer|лекарь-цирюльник|травница|heal|25-70|lower', 'scribe|писарь ратуши|переписчица в ратуше|lore,law|22-60|upper', 'beggar|нищий у собора|нищенка у собора|shadow,talk|25-70|upper',
    'trader|торговец сукном|торговка рыбой|coin,talk|25-60|lower', 'boat|лодочник|лодочница|land,shadow|20-55|lower', 'deacon|дьячок|просвирня|faith,lore|22-65|upper', 'cooper|бондарь|ткачиха|craft|22-60|lower',
    'merc|наёмник без нанимателя|наёмница без нанимателя|war,shadow|20-45|lower', 'herald|глашатай|сваха|talk|25-65|upper', 'water|водовоз|прачка|land,talk|20-60|lower', 'carp|плотник|резчица по дереву|craft|20-60|lower',
    'baker|пекарь|пекарша|coin,craft|22-60|lower', 'lender|ростовщик|ростовщица|coin,law|35-70|upper', 'books|книжник|переписчица книг|lore|25-70|upper', 'grave|могильщик|плакальщица|shadow,faith|25-70|lower',
    'lamp|фонарщик|фонарщица|shadow|18-50|lower', 'tale|бродячий сказитель|сказительница|talk,lore|30-75|lower', 'bones|костоправ|повитуха|heal|35-70|lower', 'vet|отставной солдат|вдова сотника|war|40-70|gate',
    'pick|карманник|воровка|shadow|18-40|lower', 'rats|крысолов|крысоловка|shadow,land|20-60|sewers', 'watch|ночной сторож|ночная сторожиха|war,shadow|25-65|upper', 'tax|сборщик подати|приказчица|coin,law|25-60|upper', 'dye|красильщик|красильщица|craft|20-60|lower'],
  capital: ['chamber|камергер|камеристка|talk,law|25-60', 'royal|гвардеец Короны|телохранительница канцлера|war|22-45', 'clerk|придворный писец|фрейлина|law,lore,talk|20-50', 'goldsm|ювелир|ювелирша|craft,coin|30-65', 'spy|соглядатай тайной стражи|подавальщица в дворцовой кухне|shadow,talk|20-50'],
  town: ['guard|стражник|стражница|war|20-50', 'inn|кабатчик|кабатчица|talk,coin|28-65', 'healer|цирюльник|травница|heal|25-70', 'scribe|писарь|писарица|lore,law|22-60', 'trader|торговец|торговка|coin,talk|25-60',
    'carter|возчик|возчица|land,talk|20-55', 'miller|мельник|мельничиха|coin,land|30-65', 'carp|плотник|ткачиха|craft|20-60', 'baker|пекарь|пекарша|coin,craft|22-60', 'beggar|нищий|нищенка|shadow,talk|25-70',
    'deacon|дьячок|просвирня|faith,lore|22-65', 'merc|наёмник|наёмница|war,shadow|20-45', 'tale|сказитель|сказительница|talk,lore|30-75', 'vet|отставной солдат|солдатская вдова|war|40-70', 'smith|кузнец|кузнечных дел мастерица|craft,war|25-60'],
  solvych: ['salt|солевар|солеварка|craft,land|20-55', 'miner|рудокоп|рудокопша|war,land|20-50'],
  medyanka: ['copper|литейщик|литейщица|craft|20-55', 'bell|звонарь|чеканщица|craft,faith|25-60'],
  belovodye: ['clerkg|приказчик гильдии|счетоводка гильдии|coin,law|22-55', 'dock|грузчик на пристани|торговка у пристани|war,land|20-50'],
  village: ['farmer|крестьянин|крестьянка|land|20-65', 'herd|пастух|пастушка|land|18-60', 'miller|мельник|мельничиха|coin,land|30-65', 'bees|бортник|пряха|land,craft|25-70', 'fish|рыбак|рыбачка|land|18-65',
    'smith|кузнец|кузнечиха|craft,war|25-60', 'wise|знахарь|знахарка|heal,faith|35-75', 'widow|бобыль|вдова|talk,land|35-75', 'hunter|охотник|охотница|war,land|20-55', 'deacon|дьячок|просвирня|faith|22-65',
    'carp|плотник|ткачиха|craft|20-60', 'inn|корчмарь|корчмарка|talk,coin|28-65', 'hives|пасечник|пасечница|land,coin|30-70'],
  hamlet: ['coal|углежог|травница|land,heal|20-60', 'hunter|охотник|охотница|war,land|20-55', 'bees|бортник|пряха|land,craft|25-70', 'herd|пастух|пастушка|land|18-60', 'wood|дровосек|ягодница|land,war|20-55',
    'widow|бобыль|вдова|talk,land|35-75', 'runaway|беглый холоп|беглая холопка|shadow,land|20-45'],
  monastery: ['novice|послушник|послушница|faith|19-30', 'copy|монах-переписчик|монахиня-переписчица|lore,faith|30-75', 'mheal|брат-лекарь|сестра-лекарка|heal,faith|30-70', 'pilgrim|паломник|паломница|faith,talk|25-70',
    'porter|привратник|привратница|war,faith|30-65', 'worker|трудник|трудница|craft,land|20-60'],
  ruins: ['treasure|кладоискатель|кладоискательница|shadow,lore|22-55', 'hermit|отшельник|отшельница|faith,lore|40-80', 'convict|беглый каторжник|беглая каторжанка|shadow,war|22-50', 'digger|гробокопатель|гробокопательница|shadow|25-60'],
  wilds: ['herd|пастух|пастушка|land|18-60', 'coal|углежог|углежогова вдова|land|25-65', 'hunter|охотник|охотница|war,land|20-55', 'pilgrim|паломник|паломница|faith,talk|25-70', 'deser|беглый солдат|маркитантка без обоза|war,shadow|22-45',
    'hermit|отшельник|отшельница|faith,lore|40-80', 'wise|знахарь|знахарка|heal,faith|35-75']
};
FK.COUNT = { city: 9, town: 7, village: 6, hamlet: 4, monastery: 4, ruins: 3, wilds: 3 };
FK.COUNT_NODE = { velgrad: 12, capital: 10, belovodye: 9 };
FK.LOOK = {
  m: ['седая борода лопатой', 'шрам через бровь', 'огромные мозолистые руки', 'сутулый и худой', 'рыжая щетина', 'лысина и пышные усы', 'перебитый нос', 'цепкие маленькие глаза', 'лицо в оспинах', 'широкие плечи и бычья шея',
    'длинные сальные волосы', 'серьга в ухе', 'хромает на левую ногу', 'обветренное красное лицо', 'аккуратная бородка клинышком', 'вечно прищуренный взгляд', 'пальцы в чернилах', 'руки в старых ожогах', 'гладко выбритая голова', 'тяжёлая челюсть',
    'светлые льняные кудри', 'чёрная борода с проседью', 'нос крючком', 'глаза разного цвета', 'щербатая улыбка'],
  f: ['толстая русая коса', 'седые волосы под платком', 'веснушки и курносый нос', 'тонкий шрам на щеке', 'тёмные глаза с поволокой', 'крепкие красные руки', 'худая и прямая, как жердь', 'рыжие кудри из-под чепца', 'родинка над губой',
    'морщинистое смешливое лицо', 'пальцы в чернилах', 'обветренное лицо', 'серебряные серьги-кольца', 'плотная и румяная', 'строгий тугой узел волос', 'прищуренный недоверчивый взгляд', 'руки в ожогах от печи', 'хромает, опираясь на палку',
    'бледная, с синевой под глазами', 'высокая и широкоплечая', 'чёрная коса до пояса', 'нос с горбинкой', 'ямочки на щеках', 'короткие, как у мальчишки, волосы', 'громкие стеклянные бусы']
};
FK.VOICE = ['говорит медленно и веско', 'тараторит без остановки', 'ругается через слово', 'шепчет, оглядываясь по сторонам', 'отвечает односложно', 'сыплет поговорками', 'заикается, когда волнуется', 'вечно жалуется на жизнь',
  'смеётся над собственными шутками', 'говорит витиевато, как приказный', 'зовёт всех «милок» и «сердешный»', 'говорит грубо, но честно', 'вставляет церковные слова', 'перебивает и не дослушивает', 'растягивает слова по-южному',
  'торгуется даже в разговоре', 'всё переспрашивает', 'говорит тихо и ласково', 'рубит фразы, как солдат', 'вздыхает перед каждым ответом', 'говорит загадками', 'хвастается без удержу'];
// character: lever words go into the text (the dialogue engine reads them)
FK.TRAIT = {
  greedy: { ru: 'жаден до денег', w: ['скопить денег на собственную лавку', 'вернуть долг ростовщику и больше никогда не брать в долг', 'разбогатеть любой ценой'] },
  coward: { ru: 'боится каждой тени', w: ['чтобы {его|её} не трогали ни стража, ни бандиты', 'уехать подальше от мора и войны', 'найти сильного покровителя, который защитит'] },
  pious: { ru: 'набож{ен|на}, молится по любому поводу', w: ['дожить до чуда и увидеть знамение', 'отмолить старый грех', 'поставить часовню на родном конце'] },
  proud: { ru: 'горд{|а} и обидчив{|а}, дорожит честью', w: ['чтобы {его|её} ремесло признали лучшим в округе', 'смыть позор семьи', 'получить место, достойное {его|её}'] },
  ambit: { ru: 'честолюбив{|а}, мечтает о власти', w: ['выбиться в люди — в старосты, в гильдию, ко двору', 'получить должность и власть над теми, кто смеялся'] },
  curious: { ru: 'любопыт{ен|на}, охоч{|а} до тайн и знаний', w: ['узнать, что на самом деле творится за стенами собора', 'раздобыть запретную книгу', 'увидеть столицу и чужие земли'] },
  family: { ru: 'живёт ради семьи', w: ['найти пропавшего брата', 'вылечить больную мать', 'выдать сестру замуж за хорошего человека'] },
  venge: { ru: 'мститель{ен|на}, ничего не прощает', w: ['отомстить тому, кто разорил {его|её} семью', 'увидеть, как обидчик получит по заслугам'] },
  drink: { ru: 'пьёт: без выпивки и вина день не начинается', w: ['бросить пить — или хотя бы пить в долг', 'найти, кто нальёт без денег'] },
  honest: { ru: 'чест{ен|на} до глупости', w: ['жить по правде и не кланяться ворам', 'добиться справедливого суда'] },
  loyal: { ru: 'вер{ен|на} слову и тем, кто добр к н{ему|ей}', w: ['служить делу, в которое можно верить', 'отплатить добром тому, кто однажды спас {его|её}'] },
  sly: { ru: 'хит{ёр|ра} и себе на уме', w: ['провернуть одну большую сделку и уйти на покой', 'знать всё про всех'] },
  kind: { ru: 'добр{|а} и жалостлив{|а}', w: ['помочь беженцам у ворот', 'чтобы в городе снова смеялись'] },
  grim: { ru: 'угрюм{|а} и нелюдим{|а}', w: ['чтобы {его|её} оставили в покое', 'дожить свой век без чужих бед'] }
};
FK.TRAIT_KEYS = Object.keys(FK.TRAIT);
FK.SECRET = ['тайно доносит Инквизиции на соседей', 'прячет в подполе больного мором родича', 'сбежал{|а} с каторги и живёт под чужим именем', 'долж{ен|на} крупную сумму Речному братству', 'понемногу ворует у хозяина',
  'когда-то ходил{|а} с разбойниками Пограничья', 'нашёл{|ла} в старом погребе клад и никому не сказал{|а}', 'ходит по ночам на сходки тайной секты, но сам{|а} их боится', 'знает, кто поджёг амбар прошлой весной, и молчит',
  'подделывает печати и расписки', 'видел{|а} убийство и молчит из страха', 'на самом деле из знатного рода, лишённого земель', 'тайно влюблён{|а} в человека из враждебной семьи', 'продаёт сведения о караванах разбойникам',
  'носит под одеждой знак запретной веры', 'когда-то бросил{|а} семью в другом краю', 'отравил{|а} собственного обидчика — и никто не догадался', 'скупает краденое для скупщика из Нижнего города', 'служит соглядатаем у одной из гильдий'];
FK.HOOK = ['у {него|неё} пропал брат-подмастерье, взрослый уже парень', 'ищет, кто проводит {его|её} до соседнего села через опасную дорогу', 'кто-то по ночам ломает {его|её} изгородь и пугает скотину', 'задолжал{|а} ростовщику и боится расплаты',
  'хочет вернуть украденный семейный перстень', 'просит передать письмо в другой город', 'ищет редкую траву для больной матери', 'нужен свидетель в споре о меже с соседом', 'ищет пропавшую козу — единственное богатство', 'потерял{|а} ключ от сундука с последними сбережениями',
  'боится старого колодца: оттуда по ночам кто-то зовёт', 'хочет узнать правду о смерти мужа' , 'ищет покупателя на старый дедовский меч', 'вербует людей в ополчение против разбойников', 'просит отвадить от дома назойливого сборщика долгов',
  'хочет уйти из этих мест, но боится дороги', 'у {него|неё} сгорела лавка, и {он|она} уверен{|а}, что это поджог', 'ищет человека, который увёл {его|её} деньги и сбежал', 'ищет, кто прочтёт старое письмо на непонятном языке'];
FK.HOOK_RURAL = /(изгородь|скотин|коз[уы]|меж[еи])/;
FK.HOOK_F = ['хочет узнать правду о смерти мужа'];
FK.HOOK_M = ['хочет узнать правду о смерти жены'];
FK.TIES = ['старые друзья', 'соседи', 'кумовья', 'в ссоре', 'давний долг', 'родня', 'бывшие компаньоны', 'соперники', 'когда-то были помолвлены'];

// ---------------------------------------------------------------- the roster
FK.VER = 1;
FK.typeOf = function (node) { var n = G.MAP.NODES[node]; return n ? n.type : 'village'; };
FK.worldRoles = function (node) { var N = G.MAP.NODES[node], regs = (N && N.regions) || [], out = []; regs.forEach(function (r) { ((G.W.regions[r] || {}).npcs || []).forEach(function (k) { var n = G.W.npcs[k]; if (n) out.push(lc(n.name + ' ' + (n.role || ''))); }); });
  (G.TR ? Object.keys(G.TR.M) : []).forEach(function (k) { var m = G.TR.M[k]; if (regs.indexOf(m.region) >= 0) out.push(lc(m.name)); }); return out.join(' | '); };
FK.deck = function (arr, r) { var d = [], i = 0; return function (ok) { for (var t = 0; t < arr.length * 2; t++) { if (i >= d.length) { d = FK.shuffle(arr, r); i = 0; } var x = d[i++]; if (!ok || ok(x)) return x; } return arr[Math.floor(r() * arr.length)]; }; };
FK.lookFits = function (x, T, age) {
  if (age < 45 && /(сед|морщин|палк)/.test(x)) return false; if (age > 50 && /мальчишки/.test(x)) return false;
  if (/чернил/.test(x)) return T.sk.indexOf('lore') >= 0 || T.sk.indexOf('law') >= 0;
  if (/ожог/.test(x)) return T.sk.indexOf('craft') >= 0;
  if (/(мозолист|красные руки)/.test(x)) return T.sk.indexOf('lore') < 0 && T.sk.indexOf('law') < 0;
  return true;
};
FK.gen = function (st) {
  var seed = (st.seed || 1) ^ FK.hash((st.pc && st.pc.name) || ''), r = FK.rng(seed), ex = Object.create(null), out = [], nodes = Object.keys(G.MAP.NODES);
  var epi = { m: FK.deck(FK.EPI.m, r), f: FK.deck(FK.EPI.f, r) }, usedE = Object.create(null);
  nodes.forEach(function (node) {
    var N = G.MAP.NODES[node], type = N.type, n = FK.COUNT_NODE[node] || FK.COUNT[type] || 3, taken = FK.worldRoles(node), rural = /^(village|hamlet|wilds)$/.test(type);
    var pool = (FK.ROLES[type] || FK.ROLES.village).concat(FK.ROLES[node] || []).map(FK.T).filter(function (T) { var stem = lc(T.m.split(' ')[0]).slice(0, 5), fst = lc(T.f.split(' ')[0]).slice(0, 5); return taken.indexOf(stem) < 0 && taken.indexOf(fst) < 0; });
    var special = (FK.ROLES[node] || []).map(FK.T).filter(function (T) { return pool.some(function (x) { return x.key === T.key; }); }), spKeys = special.map(function (T) { return T.key; });
    var rest = FK.shuffle(pool.filter(function (T) { return spKeys.indexOf(T.key) < 0; }), r);
    var picks = special.concat(rest).slice(0, n), here = [], nf = 0, gs = [];
    picks.forEach(function (T, i) { var g = r() < 0.5 ? 'f' : 'm'; gs.push(g); if (g === 'f') nf++; });
    if (picks.length > 1 && nf === 0) gs[picks.length - 1] = 'f'; if (picks.length > 1 && nf === picks.length) gs[picks.length - 1] = 'm';
    var look = { m: FK.deck(FK.LOOK.m, r), f: FK.deck(FK.LOOK.f, r) }, voice = FK.deck(FK.VOICE, r), trait = FK.deck(FK.TRAIT_KEYS, r), secret = FK.deck(FK.SECRET, r);
    var hook = FK.deck(FK.HOOK.filter(function (h) { return rural || !FK.HOOK_RURAL.test(h); }), r);
    picks.forEach(function (T, i) {
      var g = gs[i], first = FK.freeName(st, g, null, 'res|' + node + '|' + i + '|' + seed, ex); if (!first) return; ex[lc(first)] = 1;
      var age = Math.max(18, T.a0 + Math.floor(r() * (T.a1 - T.a0 + 1)));
      var tk = trait(), TR = FK.TRAIT[tk], e = epi[g](function (x) { return !usedE[x]; }); usedE[e] = 1;
      var h = hook(); if (g === 'm' && FK.HOOK_F.indexOf(h) >= 0) h = FK.HOOK_M[0];
      var regs = N.regions || [N.entry], reg = T.reg && regs.indexOf(T.reg) >= 0 ? T.reg : (N.entry || regs[0]);
      var p = { id: node + '_' + (i + 1), node: node, reg: reg, n: first + ' ' + e, f: first, g: g, a: age, r: g === 'f' ? T.f : T.m, rk: T.key, sk: T.sk.slice(),
        lk: look[g](function (x) { return FK.lookFits(x, T, age); }), v: voice(), tr: tk, ch: gf(TR.ru, g), w: gf(TR.w[Math.floor(r() * TR.w.length)], g),
        s: gf(secret(), g), h: gf(h, g), k: null };
      here.push(p); out.push(p);
    });
    // ties between neighbours
    here.forEach(function (p, i) { if (here.length < 2 || p.k || r() < 0.35) return; var q = here[(i + 1 + Math.floor(r() * (here.length - 1))) % here.length]; if (q === p) return; var t = FK.TIES[Math.floor(r() * FK.TIES.length)]; p.k = { to: q.id, t: t }; if (!q.k) q.k = { to: p.id, t: t }; });
  });
  return out;
};
FK.ensure = function (st) {
  if (!st || !st.pc) return null; var f = st.folk;
  if (!f || typeof f !== 'object' || Array.isArray(f) || !Array.isArray(f.p) || !f.p.length) { f = st.folk = { v: FK.VER, p: [], ren: [] }; f.p = FK.gen(st); }
  if (!Array.isArray(f.ren)) f.ren = []; f.p = f.p.filter(function (p) { return p && typeof p === 'object' && typeof p.n === 'string' && p.id && G.MAP.NODES[p.node]; });
  f.p.forEach(function (p) { p.f = p.f || FK.first(p.n); p.a = Math.max(18, Math.floor(+p.a || 30)); if (p.g !== 'f') p.g = 'm'; if (!Array.isArray(p.sk)) p.sk = []; });
  FK.index(st); return f;
};
// first name → resident, for this save (and a union map for name lookups that get no state)
FK._by = Object.create(null); FK._idx = null;
FK.index = function (st) { var f = st.folk; if (!f) return; if (st.pc) FK._st = st; if (FK._idx === f && f._n === f.p.length) return; var m = Object.create(null); f.p.forEach(function (p) { m[lc(p.f)] = p; }); FK._by = m; Object.defineProperty(f, '_m', { value: m, enumerable: false, configurable: true, writable: true }); Object.defineProperty(f, '_n', { value: f.p.length, enumerable: false, configurable: true, writable: true }); FK._idx = f; };
FK.byFirst = function (st, F) { if (!F) return null; var f = st && st.folk; if (f) { if (!f._m || f._n !== f.p.length) { FK._idx = null; FK.index(st); } return f._m[lc(F)] || null; } return FK._by[lc(F)] || null; };
FK.byName = function (st, name) { var F = FK.first(name); return FK.byFirst(st, F); };
FK.byId = function (st, id) { var f = FK.ensure(st); return f ? f.p.filter(function (p) { return p.id === id; })[0] || null : null; };
FK.dead = function (st, p) { return !!(p && (p.dead || (G.DT && G.DT.find && G.DT.find(st, p.n)))); };
FK.nodeOf = function (p) { return p.moved || p.node; };
FK.at = function (st, node) { var f = FK.ensure(st); return f ? f.p.filter(function (p) { return FK.nodeOf(p) === node && !FK.dead(st, p); }) : []; };
FK.here = function (st) { var node = G.MAP ? G.MAP.here(st) : ''; var l = FK.at(st, node); return l.sort(function (a, b) { return (b.reg === st.region ? 1 : 0) - (a.reg === st.region ? 1 : 0); }); };
FK.met = function (st, p) { return !!(st.npcMet && st.npcMet[G.NP.alias(p.n)] !== undefined); };
FK.rel = function (st, p) { var m = (st.minor || {})[p.n]; return { rel: m ? m.rel || 0 : 0, bond: m ? m.bond || 0 : 0 }; };
FK.nameRe = function (F) { return new RegExp('(?:^|[^' + CY + '])(?:' + FK.forms(F).filter(function (x, i, a) { return a.indexOf(x) === i; }).map(esc).join('|') + ')(?![' + CY + '])'); };
FK.nodeName = function (node) { var N = G.MAP.NODES[node]; return N ? N.name : node; };
FK.worldHere = function (id, node) { var N = G.MAP.NODES[node]; if (!N) return false; return (N.regions || []).some(function (r) { return ((G.W.regions[r] || {}).npcs || []).indexOf(id) >= 0; }); };
FK.worldNode = function (id) { var out = ''; Object.keys(G.MAP.NODES).forEach(function (k) { if (!out && FK.worldHere(id, k)) out = k; }); return out; };
FK.worldByFirst = function (F) { var f = lc(F), out = null; if (!f) return null; Object.keys(G.W.npcs).forEach(function (k) { var n = G.W.npcs[k]; if (!out && lc(FK.first(n.name)) === f) out = { id: k, n: n }; }); return out; };
// a resident by a name as written: the first name, plus nothing but their own nickname or a title
FK.loose = function (st, name) {
  var F = FK.first(name), p = FK.byFirst(st, F); if (!p) return null;
  var words = String(name || '').replace(/[«»"“”(),.]/g, ' ').split(/[\s\-]+/).filter(function (w) { return /^[А-ЯЁ]/.test(w) && w !== F && !(G.DLG && G.DLG.TITLE.test(w)); }), mine = lc(p.n).split(/\s+/);
  return words.every(function (w) { return mine.indexOf(lc(w)) >= 0; }) ? p : null;
};
FK.stem = function (s) { return lc(s).split(/[^а-яa-z]+/).filter(function (w) { return w.length >= 4; }).map(function (w) { return w.slice(0, 5); }); };
FK.roleClash = function (a, b) { var x = FK.stem(a), y = FK.stem(b); if (!x.length || !y.length) return false; return !x.some(function (w) { return y.indexOf(w) >= 0; }); };
FK.party = function (st, F) { var f = lc(F); return (Array.isArray(st.party) ? st.party : []).some(function (m) { return m && lc(FK.first(m.name)) === f; }); };
// v0.9.1: the person the hero speaks to is that very person, not a namesake
// a fuller or a shorter form of one name: «Грета Вдовья», «Капитан Грета» are «Капитан Грета Вдовья» (one bare first name proves nothing)
FK.sameName = function (name, who) { var ws = String(name || '').replace(/[«»"“”(),.]/g, ' ').split(/[\s\-]+/).filter(function (w) { return /^[А-ЯЁ]/.test(w); }), mine = lc(who).replace(/[«»"“”(),.]/g, ' ').split(/[\s\-]+/);
  return ws.length > 1 && ws.every(function (w) { return mine.indexOf(lc(w)) >= 0; }); };
// what follows the first name in a full name: «Вдовья» in «Капитан Грета Вдовья»
FK.epi = function (who, F) { var w = String(who || '').split(/\s+/), i = -1; w.forEach(function (x, j) { if (i < 0 && lc(x) === lc(F)) i = j; }); return (i >= 0 ? w.slice(i + 1) : w.slice(1)).join(' '); };
// the player named this first name (any case) in this turn's words
FK.inInput = function (st, F) { var t = lc(st.lastInput || ''); if (!t || !F) return false; return FK.forms(F).some(function (x) { return new RegExp('(?:^|[^' + CY + '])' + esc(lc(x)) + '(?![' + CY + '])').test(t); }); };
// the one the hero is talking to now carries this first name
FK.talkingTo = function (st, F) { var c = st.talk && st.talk.cur; if (!c || !c.name || c.region !== st.region || (st.turn || 0) - (c.t || 0) > 3) return false; return lc(FK.first(c.name)) === lc(F); };
// the master's tags of this turn point at this world person by id
FK.tagged = function (own, apply, skip) { if (!own || own.kind !== 'world' || !own.id) return false; return (apply || []).some(function (x, j) { return j !== skip && x && x.id === own.id && /^(npc|bond|intimate|companion|death)$/.test(x.k); }); };
FK.guard = function (st, F, own, apply, skip) { return FK.inInput(st, F) ? 'input' : FK.talkingTo(st, F) ? 'talk' : FK.tagged(own, apply, skip) ? 'tag' : ''; };
// the hero already knows the other bearer of the name; the turn they met (0 when unknown), or -1 if not met
FK.metAt = function (st, own) {
  if (!own) return -1; var nm = st.npcMet || {};
  if (own.kind === 'known') return 0;
  if (own.kind === 'folk') { var a = nm[G.NP.alias(own.p.n)]; return a !== undefined ? +a || 0 : -1; }
  if (own.kind === 'world') { var w = G.W.npcs[own.id]; if (!w) return -1; var b = nm[G.NP.alias(w.name)]; if (b !== undefined) return +b || 0;
    return (st.met || {})[own.id] || (st.npcRel || {})[own.id] || (st.bond || {})[own.id] ? 0 : -1; }
  return -1;
};
FK.metOwner = function (st, own) { return FK.metAt(st, own) >= 0; };

// ---------------------------------------------------------------- the master's context
FK.line = function (st, p, full) {
  var fem = p.g === 'f', m = FK.met(st, p), rr = FK.rel(st, p), tie = p.k ? FK.byId(st, p.k.to) : null, reg = G.W.regions[p.reg];
  var s = '• ' + p.n + ' (' + p.a + ' л., ' + (fem ? 'ж' : 'м') + ') — ' + p.r + (reg && (G.MAP.NODES[p.node].regions || []).length > 1 ? ', ' + reg.name : '');
  if (FK.nodeOf(p) !== p.node) s += ', родом из ' + (G.TW ? G.TW.gen(p.node) : FK.nodeName(p.node));
  if (m) s += '; ' + (fem ? 'знакома' : 'знаком') + ' герою' + (rr.rel ? ', отношение ' + G.sgn(rr.rel) : '') + (rr.bond ? ', близость ' + rr.bond : '');
  if (p.post) s += '; служит герою: ' + p.post;
  if (!full) return s + '.';
  s += '. Вид: ' + p.lk + '. Манера: ' + p.v + '. Нрав: ' + p.ch + '. Хочет: ' + p.w + '. Своя беда: ' + p.h + (p.hs === 'ok' ? ' (уже позади)' : p.hs === 'bad' ? ' (стало хуже — нужна помощь)' : '') + '.';
  if (p.wl) s += ' Достаток: ' + (p.wl >= 2 ? 'разбогател' + (fem ? 'а' : '') : p.wl > 0 ? 'дела идут в гору' : p.wl <= -2 ? 'разорил' + (fem ? 'ась' : 'ся') + ', нищает' : 'дела плохи') + '.';
  if (p.nw) s += ' Поселил' + (fem ? 'ась' : 'ся') + ' здесь недавно (день ' + p.nw + ').';
  if (tie && !FK.dead(st, tie)) s += ' С ' + FK.forms(tie.f)[4] + ' ' + tie.n.split(' ').slice(1).join(' ') + ' — ' + p.k.t + '.';
  else if (tie && FK.dead(st, tie)) s += ' ' + tie.n + ' (' + p.k.t + ') — умер' + (tie.g === 'f' ? 'ла' : '') + '.';
  s += ' Тайна (только для тебя): ' + p.s + '.';
  return s;
};
FK.block = function (st) {
  var f = FK.ensure(st); if (!f) return ''; var node = G.MAP.here(st), here = FK.here(st); if (!here.length) return '';
  var L = ['ЖИТЕЛИ — ' + FK.nodeName(node) + ' (свои люди этого места: зови их по именам, держи их голос, нрав и возраст; у каждого имени один владелец на всю страну):'];
  var full = here.filter(function (p) { return p.reg === st.region || FK.met(st, p); }).slice(0, 6), fi = full.map(function (p) { return p.id; });
  if (full.length < 3) here.forEach(function (p) { if (full.length < 3 && fi.indexOf(p.id) < 0) { full.push(p); fi.push(p.id); } });
  full.forEach(function (p) { L.push(FK.line(st, p, true)); });
  var rest = here.filter(function (p) { return fi.indexOf(p.id) < 0; }); if (rest.length) L.push('Ещё здесь живут: ' + rest.map(function (p) { return p.n + ' (' + p.a + ', ' + p.r + ')'; }).join('; ') + '.');
  var fr = FK.freeList(st, node, 3); if (fr.f.length || fr.m.length) L.push('СВОБОДНЫЕ ИМЕНА для новых людей: ж — ' + fr.f.join(', ') + '; м — ' + fr.m.join(', ') + '. Имена жителей, знакомых и людей мира новым людям не давай.');
  return L.join('\n');
};
FK.lite = function (st) {
  var f = FK.ensure(st); if (!f) return ''; var node = G.MAP.here(st), here = FK.here(st); if (!here.length) return '';
  var fr = FK.freeList(st, node, 2), near = here.filter(function (p) { return p.reg === st.region || FK.met(st, p); }).concat(here).filter(function (p, i, a) { return a.indexOf(p) === i; }).slice(0, 5);
  return cut('Здесь живут: ' + near.map(function (p) { return p.n + ' (' + p.a + ', ' + cut(p.r, 26) + ')'; }).join('; ') + '. Свободные имена: ' + fr.f.concat(fr.m).join(', ') + '.', 330);
};
FK.DOC = [
'',
'## ЖИТЕЛИ И ИМЕНА',
'- В каждом месте живут свои люди (блок «ЖИТЕЛИ»): возраст, ремесло, вид, манера речи, нрав, чего хотят, своя беда и тайна. Вводи их в сцены к месту: они работают, торгуют, спорят, просят о помощи, сплетничают друг о друге, помнят героя. Голос, нрав и возраст держи неизменными.',
'- Связи между жителями (друзья, родня, в ссоре, долг) — живые: один рассказывает о другом, просит за него или жалуется на него.',
'- Беда жителя — готовая зацепка: житель может сам попросить героя или о ней ходят слухи. Не навязывай. Тайну раскрывай только через расследование, доверие или рычаг.',
'- Имя одно на всю страну. Ни один человек не повторяется в другом месте, и новому человеку нельзя дать имя того, кто уже есть (жителя, знакомого, человека мира). Житель другого места появляется здесь, только если история его привела, — тогда скажи, почему он здесь.',
'- Нового человека называй свободным именем (подсказка в «СВОБОДНЫЕ ИМЕНА» или своё, которого нет в контексте) и отметь [NPC name="Имя Прозвище" role="…" age=… g=f|m]. Если движок сообщит, что переименовал человека, дальше зови его только новым именем.'
].join('\n');
FK.LITE = 'ЖИТЕЛИ: имя одно на всю страну; новым людям — свободные имена и [NPC name=… age=… g=…].';

// ---------------------------------------------------------------- engine fixes after the master's turn
FK._ren = [];
// who else carries this first name, if that is a conflict for a newcomer here: {who, where, kind}
FK.ownerOf = function (st, N, node) {
  var F = FK.first(N), f = lc(F), full = lc(N).replace(/\s+/g, ' ').trim(); if (!F || F.length < 3) return null;
  if (st.pc && lc(FK.first(st.pc.name)) === f) return null; if (FK.party(st, F)) return null;
  var w = FK.worldByFirst(F); if (w) { if (lc(w.n.name) === full || FK.sameName(N, w.n.name) || FK.worldHere(w.id, node)) return null; return { id: w.id, who: w.n.name, where: FK.nodeName(FK.worldNode(w.id)), kind: 'world', role: w.n.role || '', age: w.n.age || 0, g: w.n.gender || '' }; }
  var p = FK.byFirst(st, F); if (p) { var met = FK.met(st, p), here = FK.nodeOf(p) === node; if (lc(p.n) === full || FK.sameName(N, p.n) || (here && met)) return null; return { who: p.n, where: FK.nodeName(FK.nodeOf(p)), kind: 'folk', p: p, met: met, here: here, role: p.r, age: p.a, g: p.g }; }
  var out = null;
  Object.keys(st.minor || {}).forEach(function (k) { var m = st.minor[k]; if (!out && lc(FK.first(k)) === f && lc(k) !== full && !FK.sameName(N, k) && m && m.node && m.node !== node) out = { who: k, where: FK.nodeName(m.node), kind: 'known', role: m.note || '', age: m.age || 0, g: m.g || '' }; });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (!out && c && !c.seed && lc(FK.first(c.name)) === f && lc(c.name) !== full && !FK.sameName(N, c.name) && c.node && c.node !== node) out = { who: c.name, where: FK.nodeName(c.node), kind: 'known', role: c.role || '', age: c.age || 0, g: c.g || '' }; });
  return out;
};
FK.known = function (st, N) { var k = G.CT.key(N), al = G.NP.alias(N); return !!((st.minor || {})[N] || (st.cast || {})[k] || (st.npcMeta || {})[al] || (st.npcMet || {})[al] !== undefined); };
// the people this turn brings in: [{name, g, role, strong}]
FK.newcomers = function (st, v, prose) {
  var out = [], seen = {}, put = function (name, g, role, strong, tag, age) { name = String(name || '').trim(); if (!name) return; var k = lc(name); age = Math.floor(+age || 0);
    if (seen[k]) { var o = seen[k]; if (strong) o.strong = true; if (tag) o.tag = true; if (role && !o.role) o.role = role; if (g && !o.g) o.g = g; if (age && !o.age) o.age = age; return; }
    seen[k] = { name: name, g: g || '', role: role || '', strong: !!strong, tag: !!tag, age: age }; out.push(seen[k]); };
  (v.apply || []).forEach(function (x) { if (x.k === 'minor' && x.name) put(x.name, x.g, x.note, !!x._new || !FK.known(st, x.name), true, x.age); if ((x.k === 'bond' || x.k === 'intimate') && !x.id && x.name) put(x.name, '', '', false); if (x.k === 'companion' && x.op === 'join' && !x.world && x.name) put(x.name, '', x.role, false); });
  (v.cast || []).forEach(function (c) { if (c.name && !G.NP.worldBy(c.name)) put(c.name, c.g, c.role, !FK.known(st, c.name), true, c.age); });
  (v.venues || []).forEach(function (t) { if (t.keeper) put(String(t.keeper).trim(), '', 'хозя' + (G.CT.fem(t.keeper) ? 'йка' : 'ин'), true, true); });
  try { G.NP.introIn(st, prose).forEach(function (o) { put(o.name, '', o.role, !o.said); }); } catch (e) {} // «— …, — бросает Грета» is Грета speaking, not someone new
  try { var kre = new RegExp(G.CT.KEEPER_RE.source, 'gi'), km; while ((km = kre.exec(String(prose || '')))) { var nm = G.CT.capName(km[2].trim()); if (nm && nm.length >= 3) put(nm, '', km[1].toLowerCase(), true); } } catch (e) {}
  return out;
};
FK.renameOne = function (st, v, prose, o, own, node) {
  var F = FK.first(o.name), g = o.g === 'f' || o.g === 'm' ? o.g : (G.NP.nameG ? G.NP.nameG(F).g : '') || FK.gOfName(F), extra = Object.create(null);
  FK._ren.forEach(function (r) { extra[lc(r[1])] = 1; });
  var prev = (st.folk.ren || []).filter(function (r) { return r.node === node && lc(r.from) === lc(F) && (st.turn || 0) - r.t <= 40; }).slice(-1)[0];
  var nf = prev && FK.isFree(st, prev.to, extra) || (prev && FK.known(st, prev.full)) ? prev.to : FK.freeName(st, g, FK.cls(F), 'ren|' + (st.turn || 0) + '|' + F, extra); if (!nf) return prose;
  // the other bearer's own full name in the same text stays theirs
  var keep = [], epi = FK.epi(own.who, F), forms = FK.forms(F);
  if (epi) { var pre = new RegExp('(^|[^' + CY + '])((?:' + forms.map(esc).join('|') + ')\\s+' + esc(epi.slice(0, Math.max(3, epi.length - 2))) + '[' + CY + ']*)', 'g'); prose = String(prose).replace(pre, function (a, b, c) { keep.push(c); return b + '\u0001' + (keep.length - 1) + '\u0002'; }); }
  prose = FK.reform(prose, F, nf).replace(/\u0001(\d+)\u0002/g, function (a, i) { return keep[+i]; });
  var fix = function (s) { return FK.reform(s, F, nf); }, lf = lc(F);
  (v.apply || []).forEach(function (x) { if (x.name && lc(FK.first(x.name)) === lf && lc(x.name) !== lc(own.who)) { x.name = fix(x.name); if (x.alias) x.alias = G.NP.alias(x.name); if (!x.g && x.k === 'minor') x.g = g; } });
  (v.cast || []).forEach(function (c) { if (c.name && lc(FK.first(c.name)) === lf && lc(c.name) !== lc(own.who)) { c.name = fix(c.name); if (!c.g) c.g = g; } });
  (v.venues || []).forEach(function (t) { if (t.keeper && lc(FK.first(t.keeper)) === lf) t.keeper = fix(t.keeper); });
  var nn = fix(o.name); FK._ren.push([F, nf]);
  var f = st.folk; if (prev && prev.to === nf) { prev.t = st.turn || 0; return prose; } f.ren.push({ t: st.turn || 0, node: node, from: F, to: nf, full: nn, tag: o.tag ? 1 : 0 }); if (f.ren.length > 40) f.ren.shift();
  v.rejected.push('ИМЯ: «' + F + '» уже носит ' + own.who + (own.where ? ' (' + own.where + ')' : '') + ' — новый человек здесь зовётся «' + nn + '»; в тексте исправлено, дальше зови ' + (g === 'f' ? 'её' : 'его') + ' только так');
  if (G.MEM && G.MEM.note) try { G.MEM.note(st, 'имя: «' + o.name + '» → «' + nn + '» (' + FK.nodeName(node) + ')'); } catch (e) {}
  return prose;
};
FK.stickyFor = function (st, F, node) { return (st.folk.ren || []).some(function (r) { return r.tag && r.node === node && lc(r.from) === lc(F) && (st.turn || 0) - r.t <= 40; }); };
FK.fixNames = function (st, v, prose) {
  var f = FK.ensure(st); if (!f || !v) return prose; var node = G.MAP.here(st), done = {}, nc = FK.newcomers(st, v, prose), firsts = Object.create(null);
  nc.forEach(function (o) { var F = FK.first(o.name); if (F) firsts[lc(F)] = 1; });
  nc.forEach(function (o) {
    var F = FK.first(o.name); if (!F || done[lc(F)]) return; var own = FK.ownerOf(st, o.name, node); if (!own) return;
    var clash = o.role && own.role && FK.roleClash(o.role, own.role), sexOff = (o.g === 'f' || o.g === 'm') && own.g && o.g !== own.g, ageOff = !!(o.age && own.age && Math.abs(o.age - own.age) > 8);
    if (own.kind === 'folk' && !own.met) { // nobody has seen that resident yet: the resident takes another name, the newcomer keeps theirs
      done[lc(F)] = 1; if (own.here && !clash && !sexOff) { prose = FK.toResident(st, v, prose, o, own.p); return; }
      FK.renameResident(st, own.p, firsts); return; }
    // the one the hero names or speaks to, or the master tags by id, is that very person: the name stays
    if (FK.guard(st, F, own, v.apply)) { done[lc(F)] = 1; return; }
    // a person the hero already knows keeps their name; only a tagged newcomer who plainly is someone else (sex, age, trade) is renamed
    //  (a trade worded otherwise proves nothing for a bare first name; another nickname or surname does)
    //  a stranger renamed here before by a tag keeps the new name (the sticky pass below)
    if (FK.metOwner(st, own)) { if (o.tag && (sexOff || ageOff || (clash && FK.epi(o.name, F)))) { done[lc(F)] = 1; prose = FK.renameOne(st, v, prose, o, own, node); } else if (!FK.stickyFor(st, F, node)) done[lc(F)] = 1; return; }
    var go = own.kind === 'world' ? (o.strong || clash || sexOff || ageOff || !FK.known(st, o.name)) : (o.strong || clash || sexOff || ageOff);
    if (!go) return; done[lc(F)] = 1; prose = FK.renameOne(st, v, prose, o, own, node);
  });
  // a name already changed here keeps its new form in later turns
  (f.ren || []).forEach(function (r) { if (r.node !== node || (st.turn || 0) - r.t > 40 || done[lc(r.from)]) return; if (!new RegExp('(^|[^' + CY + '])' + esc(r.from)).test(String(prose))) return;
    var own = FK.ownerOf(st, r.from, node); if (!own) return; if (FK.guard(st, r.from, own, v.apply) || (!r.tag && FK.metOwner(st, own))) { done[lc(r.from)] = 1; return; }
    var epi = FK.epi(own.who, r.from); if (epi && String(prose).indexOf(epi.slice(0, Math.max(3, epi.length - 2))) >= 0) return;
    prose = FK.reform(prose, r.from, r.to); FK._ren.push([r.from, r.to]); done[lc(r.from)] = 1;
    var fx = function (s) { return FK.reform(s, r.from, r.to); }; (v.apply || []).forEach(function (x) { if (x.name && lc(FK.first(x.name)) === lc(r.from)) x.name = fx(x.name); }); (v.cast || []).forEach(function (c) { if (c.name && lc(FK.first(c.name)) === lc(r.from)) c.name = fx(c.name); }); });
  return prose;
};
FK.renameResident = function (st, p, extra) {
  var nf = FK.freeName(st, p.g, FK.cls(p.f), 'rres|' + p.id + '|' + (st.turn || 0), extra); if (!nf) return false;
  p.n = nf + p.n.slice(p.f.length); p.f = nf; var f = st.folk; f._n = -1; FK._idx = null; FK.index(st); return true;
};
FK.toResident = function (st, v, prose, o, p) { // a local resident from the context under a changed nickname: it is them
  var lf = lc(p.f), fix = function (x) { return x && lc(FK.first(x)) === lf ? p.n : x; };
  (v.apply || []).forEach(function (x) { if (x.name && lc(FK.first(x.name)) === lf) { x.name = p.n; if (x.k === 'minor') { x.age = p.a; x.g = p.g; } } });
  (v.cast || []).forEach(function (c) { if (c.name && lc(FK.first(c.name)) === lf) { c.name = p.n; c.age = p.a; c.g = p.g; c.role = p.r; } });
  (v.venues || []).forEach(function (t) { t.keeper = fix(t.keeper); });
  return o.name !== p.n && o.name.indexOf(' ') > 0 ? String(prose).split(o.name).join(p.n) : prose;
};
// [NPC name=…] for a newcomer that the protocol took for a world person of another place («Марта», a laundress in Сольвыч) → a new person;
// a tag naming a resident or a world person of this place by first name only → that very person
FK.canon = function (st, tags, out) {
  var node = G.MAP.here(st);
  (tags || []).forEach(function (t) {
    if (t.tag !== 'NPC') return; var a = t.args || {}, raw = G.P.personName(a.name || ((a._pos || [])[0] && !a.id ? a._pos[0] : '')); if (!raw) return;
    var wid = G.P.npc(raw); if (!wid) return; var wn = G.W.npcs[wid]; if (lc(raw) === lc(wn.name) || FK.sameName(raw, wn.name) || FK.worldHere(wid, node) || FK.party(st, FK.first(wn.name))) return;
    var role = String(a.role || a.роль || a.note || a.заметка || ''), age = G.P.int(a.age || a.возраст, 0), gg = G.NP.gNorm ? G.NP.gNorm(a.g || a.пол || a.gender || '') : '';
    var hard = (age && wn.age && Math.abs(age - wn.age) > 8) || (gg && wn.gender && gg !== wn.gender), clash = hard || (role && wn.role && FK.roleClash(role, wn.role));
    if (!clash || lc(FK.first(raw)) !== lc(FK.first(wn.name))) return;
    var i = -1; out.apply.forEach(function (x, j) { if (i < 0 && x.k === 'npc' && x.id === wid) i = j; }); if (i < 0) return; var x = out.apply[i];
    var own = { kind: 'world', id: wid }; if (FK.guard(st, FK.first(wn.name), own, out.apply, i) || (!hard && !FK.epi(raw, FK.first(raw)) && FK.metOwner(st, own))) return;
    out.apply[i] = { k: 'minor', name: raw, note: String(a.note || a.заметка || a.role || a.роль || '').slice(0, 100), d: x.d || 0, age: G.clamp(age, 0, 999), g: gg, _new: 1 };
    (out.cast || []).forEach(function (c) { if (c.name === wn.name) { c.name = raw; c.role = String(a.role || a.роль || '').slice(0, 80); c.age = G.clamp(age, 0, 999); c.g = gg; } });
  });
  var resi = function (name) { var p = FK.loose(st, name); return p && (FK.nodeOf(p) === node || lc(name) === lc(p.n)) ? p : null; };
  out.apply.forEach(function (x, j) {
    if (x.k === 'minor' && x.name) {
      var p = resi(x.name); if (p) { x.name = p.n; x.age = p.a; x.g = p.g; if (!x.note) x.note = p.r; return; }
      var w = FK.worldByFirst(FK.first(x.name)); if (w && FK.worldHere(w.id, node) && !(x.g && w.n.gender && x.g !== w.n.gender) && !x._new && (!G.NP.refersTo || G.NP.refersTo(x.name, w.n.name))) out.apply[j] = { k: 'npc', id: w.id, d: x.d || 0, note: String(x.note || '').slice(0, 80) };
    }
    if ((x.k === 'bond' || x.k === 'intimate') && !x.id && x.name) { var q = resi(x.name); if (q) { x.name = q.n; x.age = q.a; } }
  });
  (out.cast || []).forEach(function (c) { var p = c.name && resi(c.name); if (p) { c.name = p.n; c.age = p.a; c.g = p.g; c.role = p.r; if (!c.look) c.look = p.lk; } });
};
// a resident named in the story is met: the place's cast, «Знакомые», a portrait, the age
FK.touch = function (st, p) {
  if (!p) return; G.CT.addCast(st, { name: p.n, role: p.r, look: p.lk, node: FK.nodeOf(p), age: p.a, g: p.g });
  st.minor = st.minor || {}; var m = st.minor[p.n];
  if (!m) { st.minor[p.n] = { note: p.r, rel: 0, bond: 0, age: p.a, g: p.g, node: p.node }; if (Array.isArray(st.journal)) st.journal.push({ t: 'npc', s: 'Встреча: ' + p.n + ' — ' + p.r + ', ' + FK.nodeName(FK.nodeOf(p)) }); }
  else { m.age = p.a; m.g = p.g; if (!m.node) m.node = p.node; if (!m.note) m.note = p.r; }
  if (!p.met) p.met = st.turn || 1;
};
FK.after = function (st, v, prose) {
  var f = FK.ensure(st); if (!f) return; var node = G.MAP.here(st), ss = G.NP.sentences(prose), named = {};
  (v.apply || []).forEach(function (x) { if (x.k === 'minor' && x.name) { var m = (st.minor || {})[x.name]; if (m && !m.node) m.node = node; var p = FK.loose(st, x.name); if (p) named[p.id] = p; } });
  (v.cast || []).forEach(function (c) { var p = c.name && FK.loose(st, c.name); if (p) named[p.id] = p; });
  f.p.forEach(function (p) { if (named[p.id] || FK.dead(st, p)) return; var local = FK.nodeOf(p) === node; if (!local && String(prose).indexOf(p.n) < 0) return;
    var re = FK.nameRe(p.f); if (ss.some(function (s) { return re.test(s) && !G.NP.REPORT_RE.test(s); })) named[p.id] = p; });
  Object.keys(named).forEach(function (id) { FK.touch(st, named[id]); });
};

// ---------------------------------------------------------------- v0.9.1: old saves
// Before 0.9.1 a known person who merely spoke in another place («— …, — бросает Грета» in Ольховка) was renamed («Божена») and the
// made-up name became an acquaintance of its own. Such a rename (no tag behind it, the real bearer already met by then, no record of
// a person under the new name) is undone once: the record goes, the made-up acquaintance goes, and the text of those turns there
// (log, history, archive, chapters) gets the real name back.
FK.heal = function (st) {
  var f = st.folk; if (!f || f.heal >= 1 || !Array.isArray(f.ren)) return 0; f.heal = 1;
  var hist = Array.isArray(st.history) ? st.history : [], regAt = {}, nodeRegs = function (node) { var N = G.MAP.NODES[node]; return (N && N.regions || []).map(function (r) { return G.W.regions[r] ? G.W.regions[r].name : ''; }).filter(Boolean); };
  hist.forEach(function (x) { if (x && x.role === 'user' && x.tn != null && x.r) regAt[x.tn] = x.r; });
  var rec = function (F) { var lf = lc(F), hit = false; Object.keys(st.minor || {}).forEach(function (k) { if (lc(FK.first(k)) === lf) hit = true; }); Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (c && !c.seed && lc(FK.first(c.name)) === lf) hit = true; });
    (Array.isArray(st.party) ? st.party : []).forEach(function (m) { if (m && lc(FK.first(m.name)) === lf) hit = true; }); return hit; };
  var n = 0;
  f.ren.slice().forEach(function (r) {
    if (!r || r.tag || !r.from || !r.to) return; var own = FK.ownerOf(st, r.from, r.node), at = FK.metAt(st, own); if (!own || at < 0 || at > r.t || rec(r.to)) return;
    f.ren.splice(f.ren.indexOf(r), 1); n++;
    // r.t is the last turn the name was changed; it began after the real person was met (or within the 40-turn window)
    var t0 = at > 0 ? at : Math.max(0, r.t - 40), regs = nodeRegs(r.node), there = function (tn) { var rg = regAt[tn]; return tn >= t0 && (!rg || regs.indexOf(rg) >= 0); }, back = function (s) { return FK.reform(String(s), r.to, r.from); };
    var real = G.NP.alias(own.who), fake = [r.to, r.full].filter(Boolean).map(function (x) { return G.NP.alias(x); }).filter(function (a, i, a2) { return a !== real && a2.indexOf(a) === i; });
    fake.forEach(function (al) { var t = (st.npcMet || {})[al]; if (t === undefined || !there(+t || 0)) return;
      delete st.npcMet[al]; if (st.npcMeta) delete st.npcMeta[al]; if (st.npcp && typeof st.npcp === 'object') delete st.npcp[al];
      if (Array.isArray(st.log)) st.log = st.log.filter(function (l) { return !(l && l.t === 'npc' && l.alias === al); });
      var tk = st.talk; if (tk && tk.log && tk.log[al]) { tk.log[real] = (tk.log[real] || []).concat(tk.log[al]).sort(function (a, b) { return (a.t || 0) - (b.t || 0); }).slice(-(G.DLG ? G.DLG.MAX_LOG : 10)); delete tk.log[al]; }
      if (tk && tk.cur && tk.cur.al === al) tk.cur = null; });
    var noteRe = new RegExp('ИМЯ: «' + esc(r.from) + '» уже носит[^\n]*?«' + esc(r.full || r.to) + '»[^\n]*');
    (st.log || []).forEach(function (l) { if (l && l.t === 'dm' && typeof l.s === 'string' && there(l.turnTalk != null ? l.turnTalk : -1)) l.s = back(l.s); });
    var tn = -1; hist.forEach(function (x) { if (!x || typeof x.content !== 'string') return; if (x.role === 'user' && x.tn != null) tn = x.tn;
      if (x.role === 'assistant' && there(tn)) x.content = back(x.content); else if (x.role === 'user' && there(tn)) x.content = x.content.replace(noteRe, '').replace(/\n{3,}/g, '\n\n'); });
    var m = st.mem; if (m && Array.isArray(m.arch)) m.arch.forEach(function (e) { if (e && there(e.t || 0)) { if (e.m) e.m = back(e.m); if (e.e) e.e = String(e.e).replace(noteRe, '').replace(/^ · | · $/g, ''); } });
    if (m && Array.isArray(m.ch)) m.ch.forEach(function (c) { if (c && (c.t1 || 0) >= t0 && typeof c.s === 'string') c.s = back(c.s); });
    if (typeof st.engineNote === 'string') { var en = st.engineNote.replace(noteRe, '').replace(/:\s*;\s*/, ': ').replace(/;\s*;/g, ';').replace(/;\s*\./g, '.').trim(); st.engineNote = /^отклонено\/исправлено:\s*\.?$/.test(en) ? '' : en; }
    // the master's notes and the long summary: only if no one else under the made-up name is left
    if ((st.npcMet || {})[G.NP.alias(r.to)] === undefined) ['dmNotes', 'summary'].forEach(function (k) { if (typeof st[k] === 'string') st[k] = back(st[k]); });
  });
  return n;
};

// ---------------------------------------------------------------- wiring
G.CT.MAX = 160;
var _cta = G.CT.after; G.CT.after = function (st, v, prose) { try { if (st && st.pc) prose = FK.fixNames(st, v, prose); } catch (e) { if (G.DEBUG) throw e; } return _cta.call(this, st, v, prose); };
var _keep = G.DM.keepTags; G.DM.keepTags = function (parsed) { var s = _keep.apply(this, arguments); try { FK._ren.forEach(function (r) { s = FK.reform(s, r[0], r[1]); }); } catch (e) { if (G.DEBUG) throw e; } return s; };
var _run = G.DM.run; G.DM.run = function (st) { FK._ren = []; try { FK.ensure(st); } catch (e) { if (G.DEBUG) throw e; } return _run.apply(this, arguments); };
var _val = G.P.validate; G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { if (st && st.pc && st.folk && out) FK.canon(st, tags, out); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _scan = G.NP.scan; G.NP.scan = function (st, v, prose) { try { if (st && st.pc && v) FK.after(st, v, prose); } catch (e) { if (G.DEBUG) throw e; } return _scan.apply(this, arguments); };
var _tgt = G.P.target; G.P.target = function (a, p0, st) { var t = _tgt.apply(this, arguments); try { if (t && !t.id && st && st.folk) { var p = FK.loose(st, t.name); if (p && !(G.NP.toldAge && G.NP.toldAge(st, p.n) > 0 && G.NP.toldAge(st, p.n) < 18)) return { id: '', name: p.n, age: p.a, adult: true, trade: false }; } } catch (e) { if (G.DEBUG) throw e; } return t; };
if (G.PT && G.PT.who) { var _who = G.PT.who; G.PT.who = function (st, name) { var w = _who.apply(this, arguments); try { if (w && !w.world && st && st.folk) { var p = FK.loose(st, w.name); if (p) { w.name = p.n; w.alias = G.NP.alias(p.n); w.age = p.a; if (!w.role) w.role = p.r; } } } catch (e) { if (G.DEBUG) throw e; } return w; }; }
// a name with a record of its own in the save (a «Ольга» from before, a companion) is that record, not the resident
FK.own = function (name) { var st = FK._st; if (!st || !name) return false; var n = String(name).trim(); if (st.minor && st.minor[n] && !(st.folk && FK.byName(st, n) && lc(FK.byName(st, n).n) === lc(n))) return true;
  var lst = Array.isArray(st.party) ? st.party : []; for (var i = 0; i < lst.length; i++) if (lst[i] && lst[i].name === n) { var q = FK.byName(st, n); if (!q || lc(q.n) !== lc(n)) return true; } return false; };
FK.lookup = function (name) { if (!FK._idx || FK.own(name)) return null; return FK.loose({ folk: FK._idx }, name); };
var _alias = G.NP.alias; G.NP.alias = function (name) { var k = _alias.apply(this, arguments); try { if (!G.NP.CANON[k]) { var p = FK.lookup(name); if (p) return G.CT.key(p.n); } } catch (e) { if (G.DEBUG) throw e; } return k; };
var _gof = G.NP.genderOf; G.NP.genderOf = function (st, who) { try { var p = who && who.name ? FK.lookup(who.name) : null; if (p) return { g: p.g, w: 200, sure: true, why: 'folk' }; } catch (e) { if (G.DEBUG) throw e; } return _gof.apply(this, arguments); };
if (G.DLG) {
  var _toks = G.DLG.toks; G.DLG.toks = function (name) { try { var p = FK.lookup(name); if (p) return [p.f]; } catch (e) { if (G.DEBUG) throw e; } return _toks.apply(this, arguments); };
  var _ppl = G.DLG.people; G.DLG.people = function (st) { var out = _ppl.apply(this, arguments); try { if (st && st.folk) { var seen = {}; out.forEach(function (o) { seen[o.al] = 1; }); FK.here(st).forEach(function (p) { var al = G.NP.alias(p.n); if (!seen[al]) { seen[al] = 1; out.push({ al: al, name: p.n, src: 'folk', id: null }); } }); } } catch (e) { if (G.DEBUG) throw e; } return out; };
  var _card = G.DLG.card; G.DLG.card = function (st, c) { var o = _card.apply(this, arguments); try { var p = st && st.folk && c && c.name ? FK.loose(st, c.name) : null; if (p) { o.name = p.n; o.role = o.role || p.r; o.voice = p.v + '; нрав: ' + p.ch; o.wants = p.w + '; своя беда: ' + p.h; o.secret = p.s; o.age = p.a; o.look = o.look || p.lk; o.fem = p.g === 'f'; } } catch (e) { if (G.DEBUG) throw e; } return o; };
}
if (G.HO && G.HO.hire) { var _hire = G.HO.hire; G.HO.hire = function (st, k) { var keep = G.HO.NAMES; try { if (st && st.folk) { var ex = Object.create(null), L = { m: [], f: [] }; ['m', 'f'].forEach(function (g) { for (var i = 0; i < 4; i++) { var n = FK.freeName(st, g, null, 'hire|' + k + '|' + (st.day || 1) + '|' + i, ex); if (n) { ex[lc(n)] = 1; L[g].push(n); } } if (!L[g].length) L[g] = keep[g]; }); G.HO.NAMES = L; } return _hire.apply(this, arguments); } finally { G.HO.NAMES = keep; } }; }
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = FK.block(st); if (b) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
G.PR.LITE_EXTRA = (G.PR.LITE_EXTRA || []).concat([function (st) { return FK.LITE + (FK.lite(st) ? '\n' + FK.lite(st) : ''); }]);
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { FK.ensure(st); } catch (e) { if (G.DEBUG) throw e; } return st; };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { FK.ensure(r); FK.heal(r); if (r.undo && typeof r.undo === 'object' && r.undo.pc && r.undo.folk) { FK.heal(r.undo); FK._idx = null; FK.index(r); } } } catch (e) { if (G.DEBUG) throw e; } return r; };
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + FK.DOC;
})();
