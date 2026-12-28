// a8zzzzzz_dark: v0.6.4 dark powers. Seven secret sects, each serving a power that already lives in the world (Тихая Мать, Князь Ворон,
// Соляная дева, Водяной, синий огонь Огнеслава, мёртвый князь Злотограда, Исчадие Бездны).
//  · the hero hears a rumour on coming to their lands; a sect is then «слух» → «известна» → «в её рядах» (ранги 1–3) → «во главе»,
//    or «враг», or «уничтожена»; each keeps its favour (−3..3) toward the hero;
//  · dark gifts: real spells counted by the engine (power grows with the level), charges per long rest, every use adds скверна;
//  · скверна 0–100 with thresholds the world notices (alignment, the church and the inquisition, radiant light burns, the power whispers);
//    cleansing is a costly rite ([CLEANSE]), holy water, a quiet life (it fades by itself only while it is light);
//  · rites (offering, blood, vision, curse) from the «Тьма» tab or in the story ([RITE]);
//  · tags for the master: [CULT], [DARK], [CORRUPT], [CLEANSE], [RITE]; the master sees a «ТЁМНЫЕ СИЛЫ» block;
//  · sect monsters for fights and dark goods at the fence.
// Hard limits stay as everywhere: children are never victims or part of a rite; rites are never sexual.
(function () {
var DK = G.DK = {}, R = G.R, C = G.C, E = G.E;
var lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
var clean = function (s, n) { return String(s || '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f<>"`\[\]«»]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); };
// ranks and titles: «мужская форма|женская форма»
DK.SECTS = {
  mother: { name: 'Дети Тихой Матери', short: 'Тихая Мать', power: 'Тихая Мать — безликая сила хвори и вечного сна', regions: ['sewers', 'lower', 'catacombs'],
    creed: 'смерть — это тишина и покой; хворь — колыбельная Матери, а не кара', signs: 'серые ленты на запястьях, колыбельные в подвалах, знак сомкнутых век мелом на дверях',
    lair: 'затопленная часовня в Клоаке, за решёткой со знаком сомкнутых век', leader: { name: 'Мать Ведана', role: 'жрица Детей Тихой Матери', age: 47 },
    ranks: ['чужак', 'Слушающий|Слушающая', 'Спящий|Спящая', 'Певчий|Певчая', 'Отец Тишины|Мать Тишины'],
    wants: 'чтобы колокол собора смолк, а Чаша гнили осталась целой', price: 'принести в Клоаку вещь умершего от хвори и не мешать певчим',
    rumor: 'в подвалах Нижнего города поют колыбельные Тихой Матери, а умерших от хвори уносят не на кладбище', faction: 'cult', line: 'ql_plague',
    match: /(тих\S* матер|тишин|ведан|mother)/,
    gifts: [{ id: 'mother1', name: 'Слово гнили', form: 'bolt', elem: 'necrotic', rider: 'none', drain: true, desc: 'шёпот, от которого гниёт плоть; часть отнятой жизни переходит к тебе' },
      { id: 'mother2', name: 'Колыбельная', form: 'burst', elem: 'psychic', rider: 'slow', desc: 'тихая песня, от которой враги цепенеют' },
      { id: 'mother3', name: 'Покой Матери', form: 'mend', elem: 'necrotic', desc: 'серый сон затягивает раны' }] },
  crow: { name: 'Братство Чёрного Кургана', short: 'Князь Ворон', power: 'Князь Ворон — древний курганный владыка, проснувшийся мертвец', regions: ['barrows', 'olkhovka', 'monastery'],
    creed: 'мёртвые старше живых и вернут себе землю; кто служит князю при жизни, не сгниёт после', signs: 'вороньи перья в волосах, курганная земля в нательных мешочках, костяные бусы',
    lair: 'разрытый курган на краю Воронова поля, где по ночам горит синий огонь', leader: { name: 'Курганная вдова Морена', role: 'вещунья Братства Чёрного Кургана', age: 58 },
    ranks: ['чужак', 'Копатель|Копательница', 'Носильщик|Плакальщица', 'Страж кургана|Стражница кургана', 'Правая рука князя'],
    wants: 'вернуть князю погребальные дары — меч и Чашу', price: 'принести на курган кровь и разорить церковное кладбище',
    rumor: 'на Вороньем поле по ночам копают — и не грабители: у копателей вороньи перья в волосах', faction: '', line: 'ql_plague',
    match: /(курган|ворон|морен|crow)/,
    gifts: [{ id: 'crow1', name: 'Могильный холод', form: 'bolt', elem: 'cold', rider: 'slow', desc: 'дыхание кургана сковывает врага' },
      { id: 'crow2', name: 'Вороний саван', form: 'veil', desc: 'стая теней укрывает тебя и уносит из боя' },
      { id: 'crow3', name: 'Костяной заслон', form: 'ward', desc: 'кости мёртвых встают щитом' }] },
  choir: { name: 'Певчие Соли', short: 'Соляная дева', power: 'Соляная дева — голос из заколоченного девятого горизонта', regions: ['solvych', 'medyanka'],
    creed: 'соль хранит навечно; кто отдаст голос деве, не умрёт, а станет песней', signs: 'соль на губах и ресницах, пение без слов, белые от соли руки',
    lair: 'старая штольня под Сольвычем, где на стенах выцарапаны ноты', leader: { name: 'Запевала Агафья', role: 'старшая Певчих Соли, вдова шахтёра', age: 44 },
    ranks: ['чужак', 'Слушатель|Слушательница', 'Подголосок', 'Певчий|Певчая', 'Голос девы'],
    wants: 'открыть девятый горизонт и привести деве новые голоса', price: 'спеть в штольне — и оставить там частицу своего голоса',
    rumor: 'в Сольвыче жёны пропавшей смены по ночам ходят к старой штольне и поют без слов', faction: '', line: 'ql_salt',
    match: /(соли|соля|агафь|choir)/, // v0.6.4.2: no bare «певч» — Певчий/Певчая is also a rank of Дети Тихой Матери
    gifts: [{ id: 'choir1', name: 'Песнь девятого горизонта', form: 'burst', elem: 'psychic', rider: 'none', desc: 'пение, от которого у врагов кровь идёт из ушей' },
      { id: 'choir2', name: 'Соляная корка', form: 'ward', desc: 'кожа покрывается солью, как бронёй' },
      { id: 'choir3', name: 'Солёная слеза', form: 'bolt', elem: 'acid', rider: 'blind', desc: 'соль разъедает врагу глаза' }] },
  pool: { name: 'Дети Омута', short: 'Водяной', power: 'Водяной — хозяин омута, которому Заводье платит дань', regions: ['zavodye', 'brodishche', 'belovodye'],
    creed: 'река даёт и река берёт; кто кормит омут, того вода не тронет', signs: 'тина в волосах, рыбья чешуя на оберегах, мокрые следы у порога',
    lair: 'чёрный омут за мельницей, где у старой ивы стоит идол Водяного', leader: { name: 'Омутник Влас', role: 'старший Детей Омута, мельник', age: 61 },
    ranks: ['чужак', 'Рыбарь|Рыбачка', 'Тинник|Тинница', 'Омутник|Омутница', 'Шурин Водяного|Невестка Водяного'],
    wants: 'чтобы дань шла омуту, а не церкви: дары, лодки, а в худой год — «отданный»', price: 'бросить в омут дорогое (золото, оружие) и поклониться идолу',
    rumor: 'в Заводье есть те, кто кормит омут не рыбой, а тем, что дороже', faction: '', line: 'ql_water',
    match: /(омут|водян|pool)/,
    gifts: [{ id: 'pool1', name: 'Хватка омута', form: 'touch', elem: 'cold', rider: 'slow', desc: 'ледяная мокрая хватка тянет врага на дно' },
      { id: 'pool2', name: 'Тина в лёгких', form: 'bolt', elem: 'poison', rider: 'none', desc: 'враг захлёбывается тиной' },
      { id: 'pool3', name: 'Уйти под воду', form: 'veil', desc: 'ты исчезаешь, как камень в омуте' }] },
  coven: { name: 'Ковен Кривого бора', short: 'синий огонь', power: 'синий огонь мага Огнеслава и древняя тьма Кривого бора', regions: ['krivoborye', 'mire', 'ogneslav'],
    creed: 'лес старше церкви; синий огонь меняет достойных — в зверя или в ведьму', signs: 'синие угли в нательных мешочках, волчья шерсть на нитках, кости на ветвях',
    lair: 'поляна с кругом обугленных пней в глубине Кривого бора', leader: { name: 'Ведьма Милава', role: 'старшая ведьма Ковена Кривого бора', age: 63 },
    ranks: ['чужак', 'Травник|Травница', 'Брат ковена|Сестра ковена', 'Знающий|Знающая', 'Хозяин бора|Хозяйка бора'],
    wants: 'снова разжечь синий огонь в Башне Огнеслава и сделать бор своим', price: 'принести с Башни синий уголь или волчью кровь',
    rumor: 'в Кривом бору на поляне с горелыми пнями собираются бабы с синими угольками в нательных мешочках', faction: '', line: 'ql_hound',
    match: /(ковен|ведьм|кривого бор|синего огн|синий огон|милав|coven)/,
    gifts: [{ id: 'coven1', name: 'Сглаз', form: 'bolt', elem: 'psychic', rider: 'mark', desc: 'дурной глаз: следующий удар по цели вернее' },
      { id: 'coven2', name: 'Синий огонь', form: 'bolt', elem: 'fire', rider: 'none', desc: 'холодное синее пламя Огнеслава' },
      { id: 'coven3', name: 'Волчья шкура', form: 'ward', desc: 'на миг ты обрастаешь шерстью и силой зверя' }] },
  crown: { name: 'Орден Мёртвого Венца', short: 'мёртвый князь', power: 'князь Ярополк Злотоградский, мёртвый владыка казны, и его проклятое золото', regions: ['zlotograd', 'capital', 'upper'],
    creed: 'власть не умирает: кто наденет мёртвый венец, будет править и после смерти', signs: 'перстни с черепом под золотым венцом, шёпот на старом наречии',
    lair: 'княжеский подвал под руинами Злотограда — и тайная зала в одном из домов Ауреля', leader: { name: 'Кастелян Збигнев', role: 'магистр Ордена Мёртвого Венца, бывший казначей', age: 55 },
    ranks: ['чужак', 'Писарь|Писарица', 'Стольник|Стольница', 'Кастелян|Кастелянша', 'Магистр венца'],
    wants: 'посадить на трон Вельмарки того, кто служит мёртвому князю', price: 'золото, тайна знатного дома или ключ от чужой двери',
    rumor: 'в руинах Злотограда и в богатых домах Ауреля носят перстни с черепом под золотым венцом', faction: '', line: 'ql_gold',
    match: /(венц|венец|ярополк|збигнев|crown)/,
    gifts: [{ id: 'crown1', name: 'Золотая хворь', form: 'touch', elem: 'necrotic', rider: 'none', drain: true, desc: 'проклятое золото выпивает жизнь' },
      { id: 'crown2', name: 'Венец ужаса', form: 'burst', elem: 'psychic', rider: 'push', desc: 'враги видят мёртвого князя за твоей спиной' },
      { id: 'crown3', name: 'Мёртвый страж', form: 'ward', desc: 'призрачная латная рука закрывает тебя' }] },
  ember: { name: 'Неугасимые', short: 'Исчадие Бездны', power: 'Исчадие Бездны — тварь из-за Пустоши, что торгует пламенем и договорами', regions: ['frontier', 'kurya'],
    creed: 'всё сгорит; кто подпишет договор кровью, будет держать огонь, а не гореть в нём', signs: 'обожжённые ладони, рога, начерченные сажей на лбу, сургучные печати с рогами',
    lair: 'выжженный хутор в Пустоши Двух Знамён, где в погребе горит неугасимый огонь', leader: { name: 'Отец Даромир', role: 'глава Неугасимых, бывший полковой капеллан', age: 50 },
    ranks: ['чужак', 'Искра|Искра', 'Поджигатель|Поджигательница', 'Печатник|Печатница', 'Наместник Исчадия|Наместница Исчадия'],
    wants: 'открыть Исчадию дорогу в Вельмарку через Пограничье', price: 'договор, подписанный кровью, и сожжённый церковный образ',
    rumor: 'в Пограничье находят выжженные хутора, а на дверях — сургучные печати с рогами', faction: '', line: 'ql_convoy',
    match: /(кольц\S* пепл|неугасим|исчади|даромир|ember)/,
    gifts: [{ id: 'ember1', name: 'Огненная печать', form: 'bolt', elem: 'fire', rider: 'blind', desc: 'огненный знак слепит врага' },
      { id: 'ember2', name: 'Адское пламя', form: 'burst', elem: 'fire', rider: 'none', blood: true, desc: 'пламя из-за Пустоши; платишь своей кровью' },
      { id: 'ember3', name: 'Огненный договор', form: 'ward', desc: 'пламя обвивает тебя щитом' }] }
};
DK.IDS = Object.keys(DK.SECTS);
DK.GIFTS = {}; DK.IDS.forEach(function (sid) { DK.SECTS[sid].gifts.forEach(function (g, i) { g.sect = sid; g.rank = i + 1; DK.GIFTS[g.id] = g; }); });
DK.STATES = { rumor: 'слух', known: 'известна', member: 'ты в её рядах', led: 'ты во главе', enemy: 'враг', gone: 'уничтожена' };
DK.STATES_M = { rumor: 'слух', known: 'известна герою', member: 'герой в её рядах', led: 'герой во главе', enemy: 'враг героя', gone: 'уничтожена' };
DK.MAX_GIFTS = 4;
DK.form = function (c, s) { var p = String(s || '').split('|'); return p.length > 1 && G.GN.of(c) === 'f' ? p[1] : p[0]; };
DK.rankName = function (c, S, r) { return DK.form(c, S.ranks[Math.max(0, Math.min(4, r || 0))]); };
DK.w = function (c, m, f) { return G.GN.f(c, m, f, m); };

// ---- state: st.dk = {sects: {id: {st, rank, fav, rites: {kind: day}, day}}, bless, curse}; the hero's own darkness: c.dk = {corr, gifts, marked}
DK.ensure = function (st) {
  if (!st) return null; var d = st.dk; if (!d || typeof d !== 'object' || Array.isArray(d)) d = st.dk = {};
  if (!d.sects || typeof d.sects !== 'object' || Array.isArray(d.sects)) d.sects = {};
  Object.keys(d.sects).forEach(function (k) { var s = d.sects[k]; if (!DK.SECTS[k] || !s || typeof s !== 'object' || !DK.STATES[s.st]) { delete d.sects[k]; return; }
    s.rank = G.clamp(Math.floor(+s.rank || 0), 0, 4); s.fav = G.clamp(Math.floor(+s.fav || 0), -3, 3); if (!s.rites || typeof s.rites !== 'object' || Array.isArray(s.rites)) s.rites = {}; });
  d.fix642 = d.fix642 ? 1 : 0; d.bless = d.bless ? 1 : 0; if (d.curse && (typeof d.curse !== 'object' || Array.isArray(d.curse))) d.curse = null; if (d.curse) d.curse.name = clean(d.curse.name, 40);
  if (st.pc) DK.hero(st.pc);
  return d;
};
DK.hero = function (c) {
  var h = c.dk; if (!h || typeof h !== 'object' || Array.isArray(h)) h = c.dk = {};
  h.corr = G.clamp(Math.floor(+h.corr || 0), 0, 100); if (!Array.isArray(h.gifts)) h.gifts = [];
  h.gifts = h.gifts.filter(function (g, i, a) { return typeof g === 'string' && DK.GIFTS[g] && a.indexOf(g) === i; }).slice(-DK.MAX_GIFTS);
  h.marked = h.marked ? 1 : 0; c.res = c.res || {};
  if (c.res.dk !== undefined) c.res.dk = G.clamp(Math.floor(+c.res.dk || 0), 0, DK.max(c));
  return h;
};
DK.sect = function (st, sid) { var d = DK.ensure(st); return (d && d.sects[sid]) || null; };
DK.touch = function (st, sid) { var d = DK.ensure(st); if (!d.sects[sid]) d.sects[sid] = { st: 'rumor', rank: 0, fav: 0, rites: {}, day: st.day || 1 }; return d.sects[sid]; };
DK.isIn = function (s) { return !!s && (s.st === 'member' || s.st === 'led'); };
DK.resolve = function (x) {
  var s = lc(clean(x, 60)); if (!s) return ''; if (DK.SECTS[s]) return s; var i, d, best = '', at = 1e9;
  for (i = 0; i < DK.IDS.length; i++) { d = DK.SECTS[DK.IDS[i]]; if (lc(d.name) === s || lc(d.short) === s) return DK.IDS[i]; }
  for (i = 0; i < DK.IDS.length; i++) { d = DK.SECTS[DK.IDS[i]]; if (s.indexOf(lc(d.name)) >= 0 || DK.STRICT[DK.IDS[i]].test(s)) return DK.IDS[i]; }
  for (i = 0; i < DK.IDS.length; i++) { var m = s.search(DK.SECTS[DK.IDS[i]].match); if (m >= 0 && m < at) { at = m; best = DK.IDS[i]; } } // «Певчая Тихой Матери»: the earliest keyword wins, not the list order
  return best;
};
// v0.6.4.2: a sect named outright — its name in any case form, or its head. Ordinary words (тишина, вороны, соль, омут) do not count.
DK.STRICT = { mother: /(тих\S* матер|ведан)/, crow: /(черн\S* курган|братств\S* черн|морен)/, choir: /(певчи\S* сол|соляно\S* дев|агафь)/,
  pool: /(дет\S* омут|омутник|(?:^|[^а-яё])влас(?:а|у|ом|е)?(?![а-яё]))/, coven: /(ковен|кривого бор|милав)/, crown: /(мертв\S* венц|орден\S* мертв|збигнев)/, ember: /(кольц\S* пепл|неугасим|даромир)/ };
DK.named = function (t) { var s = lc(t); if (!s.trim()) return []; return DK.IDS.filter(function (sid) { return DK.STRICT[sid].test(s); }); };
DK.JOIN_RE = /(вступ|принять меня|прими(те)? меня|принимай(те)? меня|посвят|посвящ|стать одн|стать их|стать сво|быть с ними|к ним в ряды|в их ряды|присоедин|служить (им|вам|ей|матери|деве|князю|исчадию))/;
// the sect the hero meant: the player's words name exactly one sect and the master's tag names another → the player's
DK.meant = function (text, sid) { var n = DK.named(text); return n.length === 1 && n[0] !== sid ? n[0] : ''; };
DK.mine = function (st) { return DK.IDS.filter(function (sid) { return DK.isIn(DK.sect(st, sid)); }); };
var bare = function (ch) { return ch.map(function (x) { return String(x).replace(/^[☾✧]\s*/, ''); }).join('; '); }; // chips inside one line: no repeated ☾
var jn = function (st, s) { if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: s }); };
var sub = function (st, effs, ch) { G.P.apply(st, { apply: effs, rejected: [] }).forEach(function (x) { if (ch) ch.push(x); }); };

// ---- скверна
DK.TIERS = [
  { at: 0, name: 'чистота', fx: 'тьма ещё не оставила следа, который заметят другие' },
  { at: 20, name: 'тень', fx: 'жрецы и звери чуют холодок, святыни неуютны' },
  { at: 40, name: 'отметина', fx: 'знак тьмы виден чутким: церковь и инквизиция настороже, святая вода жжёт' },
  { at: 60, name: 'одержимость', fx: 'тёмные дары сильнее и чаще, но свет (излучение) ранит вдвое' },
  { at: 80, name: 'край', fx: 'сила шепчет и торгуется, глаза темнеют, тени тянутся к тебе' }];
DK.tier = function (c) { var v = (c && c.dk && c.dk.corr) || 0, t = 0; DK.TIERS.forEach(function (x, i) { if (v >= x.at) t = i; }); return t; };
// changes скверна by n; each threshold crossed upward drags the alignment toward evil, the third marks the hero for the church and the inquisition
DK.corrupt = function (st, n, why, ch) {
  var c = st && st.pc; if (!c) return 0; var h = DK.hero(c), t0 = DK.tier(c), v0 = h.corr; h.corr = G.clamp(v0 + Math.round(+n || 0), 0, 100);
  var dv = h.corr - v0, t1 = DK.tier(c); if (!dv) return 0; ch = ch || [];
  if (dv > 0) {
    ch.push('☾ скверна +' + dv + ' (' + h.corr + '/100)');
    for (var t = t0 + 1; t <= t1; t++) { var T = DK.TIERS[t];
      ch.push('☾ скверна: ' + T.name); jn(st, 'Скверна сгущается — «' + T.name + '»: ' + T.fx + (why ? ' (' + why + ')' : '') + '.');
      sub(st, [{ k: 'align', lc: 0, ge: -1, why: 'скверна' }], ch);
      if (t === 2 && !h.marked) { h.marked = 1; sub(st, [{ k: 'rep', f: 'church', d: -1 }, { k: 'rep', f: 'inquisition', d: -1 }], ch); } }
  } else { ch.push('✧ скверна ' + dv + ' (' + h.corr + '/100)'); if (t1 < t0) { ch.push('✧ скверна отступает: ' + DK.TIERS[t1].name); jn(st, 'Скверна отступает — «' + DK.TIERS[t1].name + '»' + (why ? ' (' + why + ')' : '') + '.'); } }
  if (c.res && c.res.dk !== undefined && c.res.dk > DK.max(c)) c.res.dk = DK.max(c);
  return dv;
};

// ---- dark gifts: spells 'dk_<id>' on the hero's strongest mental ability, their own charges
DK.power = function (c) { return Math.min(5, Math.ceil(Math.max(1, c.lvl || 1) / 2) + (DK.tier(c) >= 3 ? 1 : 0)); };
DK.max = function (c) { var L = c.lvl || 1; return 1 + (L >= 5 ? 1 : 0) + (L >= 11 ? 1 : 0) + (DK.tier(c) >= 3 ? 1 : 0); };
DK.abil = function (c) { return ['cha', 'wis', 'int'].sort(function (a, b) { return E.abilMod(c, b) - E.abilMod(c, a); })[0]; };
DK.bloodCost = function (c) { return Math.max(2, c.lvl || 1); };
DK.sid = function (gid) { return 'dk_' + gid; };
DK.def = function (c, gid) {
  var g = DK.GIFTS[gid]; if (!g || !G.MX) return null; var P = DK.power(c);
  var d = G.MX.def({ name: g.name, form: g.form, elem: g.elem || 'necrotic', rider: g.rider || 'none' }, P, true); d.lvl = 0; d.scale = false; d.sig = true; d.dk = gid; d.name = g.name; return d;
};
DK.register = function (c) { if (!c) return; var h = DK.hero(c); h.gifts.forEach(function (gid) { var d = DK.def(c, gid); if (d) R.SPELLS[DK.sid(gid)] = d; }); if (h.gifts.length && c.res.dk === undefined) c.res.dk = DK.max(c); };
DK.says = function (c, gid) {
  var d = DK.def(c, gid), g = DK.GIFTS[gid]; if (!d) return ''; var P = DK.power(c);
  return G.MX.says(d, P).replace(/^(\d+ круг|заговор) · /, 'сила ' + P + ' круга · ') + (g.drain ? ' · половина урона лечит тебя' : '') + (g.blood ? ' · цена: ' + DK.bloodCost(c) + ' хитов' : '');
};
DK.learn = function (st, gid, ch, how) {
  var c = st.pc, g = DK.GIFTS[gid]; if (!c || !g) return false; var h = DK.hero(c); if (h.gifts.indexOf(gid) >= 0) return false;
  h.gifts.push(gid); var lost = h.gifts.length > DK.MAX_GIFTS ? h.gifts.shift() : null; if (c.res.dk === undefined) c.res.dk = DK.max(c);
  DK.register(c); ch = ch || []; ch.push('☾ тёмный дар: «' + g.name + '»'); if (lost && DK.GIFTS[lost]) ch.push('забыт дар «' + DK.GIFTS[lost].name + '»');
  jn(st, 'Тёмный дар «' + g.name + '» (' + DK.SECTS[g.sect].short + ')' + (how ? ': ' + how : '') + '.');
  return true;
};
// the next gift a sect (or a pact with its power) would give
DK.nextGift = function (st, sid) { var h = DK.hero(st.pc); return (DK.SECTS[sid].gifts.filter(function (g) { return h.gifts.indexOf(g.id) < 0; })[0] || {}).id || ''; };
DK.giftId = function (st, s) {
  var x = lc(clean(s, 60)); if (!x) return ''; if (DK.GIFTS[x]) return x;
  var ids = Object.keys(DK.GIFTS); for (var i = 0; i < ids.length; i++) if (lc(DK.GIFTS[ids[i]].name) === x) return ids[i];
  for (i = 0; i < ids.length; i++) { var n = lc(DK.GIFTS[ids[i]].name); if (x.length >= 4 && (n.indexOf(x) >= 0 || x.indexOf(n) >= 0)) return ids[i]; }
  var sid = DK.resolve(x); return sid ? DK.nextGift(st, sid) : '';
};
DK.cast = function (st, gid, idx) {
  var c = st.pc, cb = st.combat, h = DK.hero(c), g = DK.GIFTS[gid]; if (!cb || cb.over || !g || h.gifts.indexOf(gid) < 0) return [];
  if ((c.res.dk || 0) <= 0) { C.log(cb, 'sys', 'Тьма молчит: дары вернутся после долгого отдыха.'); return []; }
  if (g.blood && c.hp <= DK.bloodCost(c)) { C.log(cb, 'sys', '«' + g.name + '» требует крови, а у тебя её почти не осталось.'); return []; }
  DK.register(c); var a0 = cb.actionUsed, b0 = cb.bonusUsed, snap = cb.enemies.map(function (e) { return e.hp; }), rolls;
  C.log(cb, 'sys', '☾ ' + g.name + ' — ' + DK.SECTS[g.sect].short + '.');
  rolls = G.MX.withAbil(c, DK.abil(c), function () { return C.cast(st, DK.sid(gid), idx) || []; });
  if ((cb.actionUsed && !a0) || (cb.bonusUsed && !b0) || cb.over || !st.combat) { c.res.dk--; DK.paid(st, g, cb, snap); }
  return rolls;
};
DK.paid = function (st, g, cb, snap) {
  var c = st.pc, ch = [];
  if (g.blood) { var bc = DK.bloodCost(c); c.hp = Math.max(1, c.hp - bc); C.log(cb, 'sys', g.name + ': сила берёт плату кровью (−' + bc + ' хитов).'); }
  if (g.drain && snap) { var dealt = 0; cb.enemies.forEach(function (e, i) { if (snap[i] !== undefined && e.hp < snap[i]) dealt += snap[i] - Math.max(0, e.hp); }); var hl = Math.floor(dealt / 2); if (hl > 0) { var got = E.heal(c, hl); if (got) C.log(cb, 'heal', g.name + ': отнятая жизнь переходит к тебе (+' + got + ').'); } }
  DK.corrupt(st, 2, 'тёмный дар', ch); ch.forEach(function (s) { C.log(cb, 'sys', s); });
};
// outside a fight: healing and wards work at once, the rest goes to the story
DK.useOutside = function (st, gid) {
  var c = st.pc, h = DK.hero(c), g = DK.GIFTS[gid]; if (st.combat) return { ok: false, why: 'в бою — кнопкой «☾ Дар»' };
  if (!g || h.gifts.indexOf(gid) < 0) return { ok: false, why: 'нет такого дара' };
  if ((c.res.dk || 0) <= 0) return { ok: false, why: 'тьма молчит до долгого отдыха' };
  if (g.blood && c.hp <= DK.bloodCost(c)) return { ok: false, why: 'дар требует крови, а сил почти нет' };
  var d = DK.def(c, gid), ch = [], say = ''; c.res.dk--; if (g.blood) c.hp = Math.max(1, c.hp - DK.bloodCost(c));
  if (d.t === 'heal') { var got = E.heal(c, G.roll(d.heal).total + E.abilMod(c, DK.abil(c))); say = '☾ «' + g.name + '»: +' + got + ' хитов.'; }
  else if (d.t === 'buff' && d.fx === 'mx_ward') { if (d.ward > (c.temp || 0)) c.temp = d.ward; say = '☾ «' + g.name + '»: ' + d.ward + ' временных хитов.'; }
  DK.corrupt(st, 2, 'тёмный дар', ch);
  if (say) return { ok: true, say: say + (ch.length ? ' ' + bare(ch) + '.' : '') };
  return { ok: true, say: '☾ ' + bare(ch), send: 'Призываю тёмный дар «' + g.name + '» (' + DK.SECTS[g.sect].short + ': ' + g.desc + ').' };
};

// ---- rites: once a day per kind and sect, only for those in the sect's ranks
DK.RITES = { offering: ['Подношение', 'золото секте — расположение растёт'], blood: ['Кровавый обряд', 'своя кровь — +1к4 к атакам в следующем бою'], vision: ['Обряд видения', 'чёрная свеча — сила покажет скрытое'], curse: ['Проклятие', 'враг в следующем бою бьёт с помехой'] };
DK.offerCost = function (st, sid) { var s = DK.sect(st, sid); return 10 + 5 * ((s && s.rank) || 0); };
DK.rite = function (st, sid, kind, o) {
  o = o || {}; var c = st.pc, S = DK.SECTS[sid], s = DK.sect(st, sid); if (!S || !DK.RITES[kind]) return { ok: false, why: 'нет такого обряда' };
  if (!DK.isIn(s)) return { ok: false, why: 'обряды «' + S.name + '» — только для своих' };
  if (st.combat && !o.tag) return { ok: false, why: 'не посреди боя' };
  if (s.rites[kind] === (st.day || 1)) return { ok: false, why: 'этот обряд сегодня уже проведён' };
  var ch = [], send = '', note = '';
  if (kind === 'offering') { var cost = DK.offerCost(st, sid); if ((c.gold || 0) < cost) return { ok: false, why: 'для подношения нужно ' + cost + ' зол.' }; c.gold -= cost; ch.push('−' + cost + ' зол.'); s.fav = Math.min(3, s.fav + 1); ch.push('☾ ' + S.name + ': расположение ' + G.sgn(s.fav)); DK.corrupt(st, 1, 'подношение', ch); note = 'герой принёс подношение «' + S.name + '»'; }
  if (kind === 'blood') { var bc = DK.bloodCost(c) * 2; if (c.hp <= bc) return { ok: false, why: 'крови не хватит: нужно больше ' + bc + ' хитов' }; c.hp -= bc; ch.push('−' + bc + ' хитов (кровь)'); DK.ensure(st).bless = 1; ch.push('☾ сила обряда: +1к4 к атакам в следующем бою'); DK.corrupt(st, 3, 'кровавый обряд', ch); note = 'герой провёл кровавый обряд «' + S.name + '»'; }
  if (kind === 'vision') { if (!o.tag) { if (!E.findItem(c, 'black_candle')) return { ok: false, why: 'нужна чёрная свеча (у скупщика)' }; E.removeItem(c, 'black_candle', 1); ch.push('чёрная свеча сгорела'); } DK.corrupt(st, 2, 'обряд видения', ch);
    send = 'Зажигаю чёрную свечу и провожу обряд видения «' + S.name + '»: прошу ' + S.short + ' показать мне то, что скрыто.'; note = 'обряд видения «' + S.name + '»: дай герою короткое, смутное, но правдивое видение — подсказку к его цели, к взятой линии «Хроник» или к тайне этой секты'; }
  if (kind === 'curse') { var tn = clean(o.target, 40); DK.ensure(st).curse = { name: tn, turn: st.turn || 0, sect: sid }; ch.push('☾ проклятие' + (tn ? ': ' + tn : ' на следующего врага')); sub(st, [{ k: 'align', lc: 0, ge: -1, why: 'проклятие' }], ch); DK.corrupt(st, 4, 'проклятие', ch); note = 'герой проклял ' + (tn || 'своего следующего врага') + ' силой «' + S.name + '»'; }
  s.rites[kind] = st.day || 1; jn(st, '☾ ' + DK.RITES[kind][0] + ' — «' + S.name + '».');
  if (!o.tag && note) st.engineNote = ((st.engineNote || '') + ' ' + note + ' — движок уже учёл обряд, тег [RITE] не ставь; покажи отклик силы.').trim();
  return { ok: true, ch: ch, say: '☾ ' + DK.RITES[kind][0] + ': ' + bare(ch) + '.', send: send };
};
// cleansing that needs no master: holy water (it burns the marked)
DK.holyWater = function (st) {
  var c = st.pc; if (st.combat) return { ok: false, why: 'не посреди боя' }; if (!E.findItem(c, 'holy_water')) return { ok: false, why: 'нужна святая вода (церковная лавка)' };
  if (!DK.hero(c).corr) return { ok: false, why: 'скверны на тебе нет' };
  E.removeItem(c, 'holy_water', 1); var ch = [], burn = '';
  if (DK.tier(c) >= 2) { var dm = G.roll('1d4').total; c.hp = Math.max(1, c.hp - dm); burn = ' Вода шипит на коже (−' + dm + ' хитов).'; }
  DK.corrupt(st, -6, 'святая вода', ch); return { ok: true, say: '✧ Святая вода: ' + bare(ch) + '.' + burn };
};
// a black grimoire teaches a gift of a sect the hero knows of (or any) and burns to ash
DK.readGrimoire = function (st) {
  var c = st.pc; if (st.combat) return { ok: false, why: 'не посреди боя' }; if (!E.findItem(c, 'grimoire_dark')) return { ok: false, why: 'нет чёрного гримуара' };
  var order = { led: 0, member: 1, known: 2, enemy: 3, rumor: 4 }, ids = DK.IDS.slice().sort(function (a, b) { var x = DK.sect(st, a), y = DK.sect(st, b); return (x ? (order[x.st] !== undefined ? order[x.st] : 5) : 6) - (y ? (order[y.st] !== undefined ? order[y.st] : 5) : 6); });
  var gid = ''; ids.forEach(function (sid) { var s = DK.sect(st, sid); if (!gid && !(s && s.st === 'gone')) gid = DK.nextGift(st, sid); }); if (!gid) return { ok: false, why: 'гримуару нечему тебя научить' };
  E.removeItem(c, 'grimoire_dark', 1); var ch = [], g = DK.GIFTS[gid]; DK.learn(st, gid, ch, 'из чёрного гримуара'); var s = DK.touch(st, g.sect); if (s.st === 'rumor') s.st = 'known';
  DK.corrupt(st, 8, 'чёрный гримуар', ch); return { ok: true, say: '☾ Страницы чернеют и осыпаются прахом: ' + bare(ch) + '.' };
};

// ---- what happens to a sect (tags and the engine)
DK.op = function (st, e, ch, rej) {
  var sid = e.sect, S = DK.SECTS[sid]; if (!S) return; var c = st.pc, s = DK.touch(st, sid), was = s.st, rk = function () { return DK.rankName(c, S, s.rank); };
  switch (e.op) {
    case 'reveal': if (was === 'rumor') { s.st = 'known'; ch.push('☾ раскрыта секта «' + S.name + '»'); jn(st, 'Секта «' + S.name + '» раскрыта: ' + S.creed + '.'); } break;
    case 'join': {
      if (was === 'gone') { rej.push('CULT: секта «' + S.name + '» уничтожена'); break; } if (DK.isIn(s)) break;
      if (was === 'enemy' && s.fav < 0) { rej.push('CULT: «' + S.name + '» считает героя врагом — сначала нужно заслужить прощение (favor)'); break; }
      s.st = 'member'; s.rank = Math.max(1, s.rank); s.fav = Math.max(0, s.fav); s.day = st.day || 1;
      ch.push('☾ ' + DK.w(c, 'принят', 'принята') + ' в «' + S.name + '» — ' + rk()); jn(st, 'Посвящение в «' + S.name + '», ранг «' + rk() + '». Цена: ' + S.price + '.');
      sub(st, [{ k: 'align', lc: 0, ge: -1, why: 'служба тьме' }].concat(S.faction && G.W.factions[S.faction] ? [{ k: 'rep', f: S.faction, d: 1 }] : []), ch);
      DK.learn(st, S.gifts[0].id, ch, 'посвящение'); DK.corrupt(st, 5, 'посвящение', ch); break; }
    case 'rank': {
      if (!DK.isIn(s)) { rej.push('CULT rank: герой не в рядах «' + S.name + '»'); break; }
      if (s.st === 'led' || s.rank >= 3) { rej.push('CULT rank: выше только глава секты (op=lead)'); break; }
      s.rank++; ch.push('☾ ' + S.name + ': ранг «' + rk() + '»'); jn(st, '«' + S.name + '»: новый ранг — «' + rk() + '».'); DK.learn(st, S.gifts[s.rank - 1].id, ch, 'ранг «' + rk() + '»'); DK.corrupt(st, 3, 'служба', ch); break; }
    case 'favor': {
      var d = G.clamp(e.d || 0, -2, 2); if (!d) break; s.fav = G.clamp(s.fav + d, -3, 3); if (was === 'rumor') s.st = 'known'; ch.push('☾ ' + S.name + ': расположение ' + G.sgn(s.fav));
      if (s.fav <= -3 && DK.isIn(s)) { s.st = 'enemy'; s.rank = 0; ch.push('☾ ' + DK.w(c, 'изгнан', 'изгнана') + ' из «' + S.name + '» — теперь это враг'); jn(st, '«' + S.name + '» изгоняет героя: теперь это враги.'); } break; }
    case 'leave': {
      if (!DK.isIn(s)) break; s.fav = Math.max(-3, s.fav - 1); s.st = s.fav <= -1 ? 'enemy' : 'known'; s.rank = 0;
      ch.push('☾ ' + DK.w(c, 'ушёл', 'ушла') + ' из «' + S.name + '»' + (s.st === 'enemy' ? ' — теперь это враг' : '')); jn(st, 'Разрыв с «' + S.name + '».'); break; }
    case 'betray': {
      if (was === 'gone') break; s.st = 'enemy'; s.rank = 0; s.fav = -3; if (S.faction && G.W.factions[S.faction]) sub(st, [{ k: 'rep', f: S.faction, d: -2 }], ch);
      ch.push('☾ «' + S.name + '» знает о предательстве — теперь это враг'); jn(st, 'Предательство: «' + S.name + '» не простит.'); break; }
    case 'destroy': {
      if (was === 'gone') break; var inside = DK.isIn(s); s.st = 'gone'; s.rank = 0; s.fav = -3;
      var effs = [{ k: 'rep', f: 'church', d: 1 }, { k: 'rep', f: 'inquisition', d: 1 }, { k: 'xp', n: 50 * Math.max(1, c.lvl || 1) }]; if (S.faction && G.W.factions[S.faction]) effs.push({ k: 'rep', f: S.faction, d: -3 }); if (!inside) effs.push({ k: 'align', lc: 0, ge: 1, why: 'разгромил тьму' });
      ch.push('✧ секта «' + S.name + '» уничтожена'); jn(st, 'Секта «' + S.name + '» уничтожена. ' + S.short + ' лишилась своих рук в этих краях.'); sub(st, effs, ch); DK.corrupt(st, -10, 'разгром секты', ch); break; }
    case 'lead': {
      if (was === 'gone') { rej.push('CULT lead: секты больше нет'); break; } if (s.st === 'led') break;
      var dead = G.DT && G.DT.find(st, S.leader.name);
      if (!(DK.isIn(s) && (s.rank >= 3 || (s.rank >= 2 && dead)))) { rej.push('CULT lead: встать во главе «' + S.name + '» можно с ранга «' + DK.rankName(c, S, 3) + '» (или «' + DK.rankName(c, S, 2) + '», если глава мёртв)'); break; }
      s.st = 'led'; s.rank = 4; s.fav = Math.max(1, s.fav); ch.push('☾ ты во главе «' + S.name + '» — ' + rk()); jn(st, 'Герой встал во главе «' + S.name + '»: ' + rk() + '.');
      DK.learn(st, S.gifts[2].id, ch, 'глава секты'); if (st.power && !st.power.org) sub(st, [{ k: 'org', name: S.name, kind: 'cult' }], ch); DK.corrupt(st, 5, 'власть над сектой', ch); break; }
  }
};

// ---- tags
['CULT', 'SECT', 'КУЛЬТ', 'СЕКТА'].forEach(function (k) { G.P.TAGS[k] = 'CULT'; });
['DARK', 'DARKGIFT', 'ТЕМНЫЙДАР'].forEach(function (k) { G.P.TAGS[k] = 'DARK'; });
['CORRUPT', 'CORRUPTION', 'СКВЕРНА', 'ПОРЧА'].forEach(function (k) { G.P.TAGS[k] = 'CORRUPT'; });
['CLEANSE', 'PURIFY', 'ОЧИЩЕНИЕ'].forEach(function (k) { G.P.TAGS[k] = 'CLEANSE'; });
['RITE', 'RITUAL', 'ОБРЯД', 'РИТУАЛ'].forEach(function (k) { G.P.TAGS[k] = 'RITE'; });
G.P._tn = null;
DK.OPS = { reveal: 'reveal', раскрыть: 'reveal', раскрыта: 'reveal', join: 'join', вступить: 'join', принят: 'join', rank: 'rank', promote: 'rank', ранг: 'rank', favor: 'favor', favour: 'favor', расположение: 'favor', leave: 'leave', уйти: 'leave', betray: 'betray', предать: 'betray', destroy: 'destroy', уничтожить: 'destroy', уничтожена: 'destroy', lead: 'lead', возглавить: 'lead' };
DK.KINDS = { offering: 'offering', подношение: 'offering', дар: 'offering', blood: 'blood', кровь: 'blood', кровавый: 'blood', vision: 'vision', видение: 'vision', curse: 'curse', проклятие: 'curse', порча: 'curse' };
DK.validate = function (st, tags, out) {
  var seen = {}, once = {};
  tags.forEach(function (t) {
    var a = t.args || { _pos: [] }, pos = a._pos || [], p0 = pos[0] || '';
    if (t.tag === 'CULT') {
      var op = DK.OPS[lc(a.op || a.action || a.действие || '')] || '', sect = a.id || a.sect || a.секта || a.культ || a.name || '', d = 0;
      if (!op) Object.keys(a).forEach(function (k) { if (op || k === '_pos' || !DK.OPS[k]) return; op = DK.OPS[k]; var v = String(a[k] || ''); if (/^[+\-]?\d+$/.test(v)) d = +v; else if (!sect && !/^(1|yes|да|true)$/i.test(v)) sect = v; });
      pos.forEach(function (p) { var o = DK.OPS[lc(p)]; if (o && !op) op = o; else if (/^[+\-]\d+$/.test(p)) { if (!d) d = +p; } else if (!sect && DK.resolve(p)) sect = p; });
      if (!d) d = G.P.int(a.delta || a.d || a.n || 0, 0);
      var sid = DK.resolve(sect);
      if (!sid) { out.rejected.push('CULT: неизвестная секта «' + clean(sect, 30) + '» (id: ' + DK.IDS.join(', ') + ')'); return; }
      if (!op) { out.rejected.push('CULT: не указано, что произошло (op=reveal|join|rank|favor|leave|betray|destroy|lead)'); return; }
      if ((op === 'join' || op === 'lead') && st.lastInput) { var want = DK.meant(st.lastInput, sid); if (want) { out.rejected.push('CULT: игрок просился в «' + DK.SECTS[want].name + '» (id=' + want + '), а не в «' + DK.SECTS[sid].name + '» (id=' + sid + ') — движок записал «' + DK.SECTS[want].name + '»; в следующем ответе держись этого'); sid = want; } }
      if (seen[sid + op]) return; seen[sid + op] = 1;
      out.apply.push({ k: 'dk', op: op, sect: sid, d: G.clamp(d, -2, 2) });
    } else if (t.tag === 'DARK') {
      if (once.dark) return; var gid = DK.giftId(st, a.learn || a.gift || a.дар || a.id || a.name || p0);
      if (!gid) { out.rejected.push('DARK: неизвестный дар или секта (id секты: ' + DK.IDS.join(', ') + ')'); return; } once.dark = 1;
      out.apply.push({ k: 'dk', op: 'gift', gift: gid });
    } else if (t.tag === 'CORRUPT') {
      if (once.corr) return; var n = Math.abs(G.P.int(a.n || a.amount || a.delta || a.value || p0, 0)); n = G.clamp(n, 0, 10); if (!n) return; once.corr = 1;
      out.apply.push({ k: 'dk', op: 'corrupt', n: n, why: clean(a.why || a.за || a.note || '', 60) });
    } else if (t.tag === 'CLEANSE') {
      if (once.cl) return; var m = Math.abs(G.P.int(a.n || a.amount || a.value || p0, 10)) || 10; once.cl = 1;
      out.apply.push({ k: 'dk', op: 'cleanse', n: G.clamp(m, 1, 30), why: clean(a.why || a.за || a.note || '', 60) });
    } else if (t.tag === 'RITE') {
      var kind = DK.KINDS[lc(a.kind || a.type || a.вид || p0)] || '', rs = DK.resolve(a.sect || a.секта || a.id || pos[1] || '');
      if (!rs) { var mine = DK.mine(st); if (mine.length === 1) rs = mine[0]; }
      if (!kind) { out.rejected.push('RITE: вид обряда — offering|blood|vision|curse'); return; } if (!rs) { out.rejected.push('RITE: укажи секту (sect=' + DK.IDS.join('|') + ')'); return; }
      if (seen['rite' + kind]) return; seen['rite' + kind] = 1;
      out.apply.push({ k: 'dk', op: 'rite', sect: rs, kind: kind, target: clean(a.target || a.цель || a.on || a.кого || '', 40) });
    }
  });
  return out;
};
var _val = G.P.validate;
G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { if (st && out) DK.validate(st, tags || [], out); } catch (e) { if (G.DEBUG) throw e; } return out; };
DK.applyOne = function (st, e, ch, rej) {
  if (e.op === 'corrupt') DK.corrupt(st, e.n, e.why, ch);
  else if (e.op === 'cleanse') { if (DK.hero(st.pc).corr) DK.corrupt(st, -e.n, e.why || 'очищение', ch); }
  else if (e.op === 'rite') { var r = DK.rite(st, e.sect, e.kind, { tag: true, target: e.target }); if (r.ok) r.ch.forEach(function (x) { ch.push(x); }); else rej.push('RITE: ' + r.why); }
  else if (e.op === 'gift') {
    var g = DK.GIFTS[e.gift], s = DK.sect(st, g.sect); if (s && (s.st === 'gone' || s.st === 'enemy')) { rej.push('DARK: «' + DK.SECTS[g.sect].name + '» не даст дара — ' + DK.STATES_M[s.st]); return; }
    var inside = DK.isIn(s); if (DK.learn(st, e.gift, ch, inside ? 'дар секты' : 'договор с силой')) { s = DK.touch(st, g.sect); if (s.st === 'rumor') s.st = 'known'; DK.corrupt(st, inside ? 3 : 6, 'тёмный дар', ch); }
  } else DK.op(st, e, ch, rej);
};
var _apply = G.P.apply;
G.P.apply = function (st, v) {
  var ch = _apply.apply(this, arguments);
  try { var rej = (v && v.rejected) || []; ((v && v.apply) || []).forEach(function (e) { if (e && e.k === 'dk') DK.applyOne(st, e, ch, rej); }); } catch (x) { if (G.DEBUG) throw x; }
  return ch;
};

// ---- rumours when the hero comes to a sect's land (also at the start of a game)
DK.visit = function (st, ch) {
  var d = DK.ensure(st), r = st.region, out = []; if (!d || !G.W.regions[r]) return out;
  DK.IDS.forEach(function (sid) { var S = DK.SECTS[sid]; if (S.regions.indexOf(r) < 0 || d.sects[sid]) return; DK.touch(st, sid); out.push(sid); jn(st, 'Слух (' + G.W.regions[r].name + '): ' + S.rumor + '.'); if (ch) ch.push('☾ слух: ' + S.rumor); });
  return out;
};
if (G.NP && G.NP.scan) { var _scan = G.NP.scan; G.NP.scan = function (st) { var r = _scan.apply(this, arguments); try { var last = st.log && st.log[st.log.length - 1], ch = []; DK.visit(st, ch); if (ch.length && last && last.t === 'dm') last.chips = (last.chips || []).concat(ch); } catch (e) { if (G.DEBUG) throw e; } return r; }; }
var _ns = G.DM.newState; G.DM.newState = function () { var st = _ns.apply(this, arguments); try { if (st) { DK.visit(st, null); DK.ensure(st).fix642 = 1; } } catch (e) { if (G.DEBUG) throw e; } return st; };
// v0.6.4.2: saves where the hero asked to join one sect and the master's tag joined another (Дети Тихой Матери → Певчие Соли).
// Once per save: a turn whose player line asks to join and names exactly one sect, answered by «принят(а) в «другая»», is moved over —
// the hero is in the sect she asked for (same rank, its gifts in place of the wrong one's), the wrong sect is merely known again.
DK.move = function (st, from, to, ch) {
  var a = DK.sect(st, from), A = DK.SECTS[from], B = DK.SECTS[to], c = st.pc, h = DK.hero(c); if (!A || !B || !DK.isIn(a) || a.st === 'led') return false;
  var b = DK.touch(st, to); if (b.st === 'gone' || (b.st === 'enemy' && b.fav < 0)) return false; var rank = Math.max(1, a.rank || 1);
  if (!DK.isIn(b)) { b.st = 'member'; b.rank = Math.min(3, rank); b.fav = Math.max(0, b.fav, a.fav); b.day = a.day || st.day || 1; }
  for (var i = 0; i < rank && i < A.gifts.length; i++) { var k = h.gifts.indexOf(A.gifts[i].id); if (k < 0) continue; var nid = B.gifts[i] && B.gifts[i].id; if (nid && h.gifts.indexOf(nid) < 0) h.gifts[k] = nid; else h.gifts.splice(k, 1); }
  a.st = 'known'; a.rank = 0; a.fav = 0;
  var fx = []; if (B.faction && G.W.factions[B.faction]) fx.push({ k: 'rep', f: B.faction, d: 1 }); if (A.faction && G.W.factions[A.faction]) fx.push({ k: 'rep', f: A.faction, d: -1 }); if (fx.length) sub(st, fx, ch);
  try { DK.register(c); } catch (e) {}
  jn(st, 'Исправлено: посвящение было записано в «' + A.name + '» по ошибке — герой в рядах «' + B.name + '», ранг «' + DK.rankName(c, B, b.rank) + '».');
  return true;
};
DK.fixWrongJoin = function (st) {
  var d = DK.ensure(st); if (!d || d.fix642 || !st.pc) return 0; d.fix642 = 1; var log = Array.isArray(st.log) ? st.log : [], n = 0;
  log.forEach(function (e, i) { if (!e || e.t !== 'dm' || !Array.isArray(e.chips)) return;
    e.chips.forEach(function (chip) { var m = /принят[аы]? в «([^»]+)»/.exec(String(chip)); if (!m) return; var got = DK.resolve(m[1]); if (!got) return;
      var j = i - 1; while (j >= 0 && j >= i - 4 && !(log[j] && log[j].t === 'pl')) j--; var said = j >= 0 && log[j] && log[j].t === 'pl' ? String(log[j].s || '') : '';
      if (!said || !DK.JOIN_RE.test(lc(said))) return; var want = DK.meant(said, got); if (!want || !DK.isIn(DK.sect(st, got))) return;
      if (DK.move(st, got, want, [])) { n++; var B = DK.SECTS[want], A = DK.SECTS[got];
        log.push({ t: 'sys', s: '☾ Исправлена ошибка: ты ' + DK.w(st.pc, 'просился', 'просилась') + ' в «' + B.name + '», а движок записал посвящение в «' + A.name + '». Теперь ты в рядах «' + B.name + '», а «' + A.name + '» тебе просто известна.' });
        st.engineNote = ((st.engineNote || '') + ' Движок исправил ошибку: герой в рядах «' + B.name + '» [id=' + want + '], а не «' + A.name + '» [id=' + got + '] — прошлое посвящение было записано не туда; веди сцену из этого.').trim(); } }); });
  return n;
};
var _mig = G.DM.migrate; if (_mig) G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { var x = r || s; DK.ensure(x); if (x.pc) DK.register(x.pc); if (r) DK.fixWrongJoin(r); } catch (e) { if (G.DEBUG) throw e; } return r; };

// ---- fights: the blood rite's blessing, a curse, sect people among the enemies
var _cs = C.start;
C.start = function (st) {
  if (st && st.pc) DK.register(st.pc); var cb = _cs.apply(this, arguments);
  try { if (cb) { var d = DK.ensure(st), c = st.pc;
    if (d.bless) { d.bless = 0; c.effects = c.effects || {}; c.effects.bless = 1; C.log(cb, 'sys', '☾ Кровь обряда кипит в жилах: +1к4 к атакам в этом бою.'); }
    if (d.curse) { var tn = lc(d.curse.name), hit = tn ? cb.enemies.filter(function (e) { var en = lc(e.npc ? e.npc.name : e.name); return en.indexOf(tn) >= 0 || tn.indexOf(en) >= 0; })[0] : cb.enemies[0];
      if (hit) { hit.dkCurse = 1; d.curse = null; C.log(cb, 'sys', '☾ Проклятие настигает: ' + hit.name + ' бьёт с помехой весь бой.'); } } } } catch (e) { if (G.DEBUG) throw e; }
  return cb;
};
var _eadv = G.CL.enemyAdv; G.CL.enemyAdv = function (st, e, advs) { var r = _eadv.apply(this, arguments); if (e && e.dkCurse && advs) advs.push(-1); return r; };
var _cf = C.finish;
C.finish = function (st) {
  var cb = st.combat, hits = {}; if (cb) cb.enemies.forEach(function (e) { var m = R.MONSTERS[e.key]; if (m && m.dk && e.dead) hits[m.dk] = (hits[m.dk] || 0) + 1; });
  var res = _cf.apply(this, arguments);
  try { var add = ''; Object.keys(hits).forEach(function (sid) { var S = DK.SECTS[sid]; if (!S) return; var s = DK.touch(st, sid);
      if (s.st === 'rumor') { s.st = 'known'; add += ' На телах — знаки «' + S.name + '»: ' + S.signs + '.'; jn(st, 'Секта «' + S.name + '» раскрыта в бою: ' + S.signs + '.'); }
      if (DK.isIn(s)) { s.fav = Math.max(-3, s.fav - 1); add += ' Убиты люди «' + S.name + '» — секта это запомнит (расположение ' + G.sgn(s.fav) + ').'; } });
    if (add && res) { res.summary = (res.summary || '') + add; if (st.lastCombat) st.lastCombat.summary = res.summary; } } catch (x) { if (G.DEBUG) throw x; }
  return res;
};
// the marked burn in holy light
var _dmg = E.damage; E.damage = function (c, amt, type) { var a = Array.prototype.slice.call(arguments); if (c && c.dk && c.dk.corr >= 60 && amt > 0 && /излуч|радиант|свет|radiant/i.test(String(type || ''))) a[1] = amt * 2; return _dmg.apply(this, a); };
// rests and levels
var _lr = E.longRest; E.longRest = function (c) { var r = _lr.apply(this, arguments); try { if (c && c.dk) { var h = DK.hero(c); if (h.gifts.length) c.res.dk = DK.max(c); if (h.corr > 0 && h.corr < 20) h.corr = Math.max(0, h.corr - 2); } } catch (x) { } return r; };
var _lu = E.levelUp; if (_lu) E.levelUp = function (c) { var r = _lu.apply(this, arguments); try { if (c && c.dk) DK.register(c); } catch (x) { } return r; };

// ---- sect people for fights, dark goods
DK.MONSTERS = {
  cult_adept: { name: 'Посвящённый культа', ac: 12, hp: '4d8', atk: [['ритуальный серп', 4, '1d6+2', 'рубящий'], ['тёмное слово', 0, '2d6', 'некротика', 'save:wis:12']], n: 1, xp: 100, cr: 0.5, dex: 1, morale: 0.35, talk: true, look: 'cultist', dk: 'mother' },
  crow_brother: { name: 'Брат Чёрного Кургана', ac: 15, hp: '5d8+10', atk: [['курганный клинок', 5, '1d8+3', 'рубящий'], ['могильный холод', 4, '1d8', 'холод']], n: 2, xp: 450, cr: 2, dex: 1, morale: 0.2, talk: true, look: 'knight', dk: 'crow' },
  salt_singer: { name: 'Певчая Соли', ac: 12, hp: '5d8', atk: [['соляной нож', 4, '1d4+2', 'колющий'], ['песнь горизонта', 0, '2d6', 'психическая', 'save:wis:12']], n: 1, xp: 200, cr: 1, dex: 2, morale: 0.3, talk: true, look: 'cultist', dk: 'choir' },
  drowned: { name: 'Утопленник омута', ac: 10, hp: '4d8+8', atk: [['мокрая хватка', 3, '1d8+1', 'дробящий']], n: 1, xp: 100, cr: 0.5, undead: true, dex: -1, morale: 0, talk: false, look: 'zombie', dk: 'pool' },
  witch: { name: 'Ведьма ковена', ac: 12, hp: '6d8', atk: [['посох', 3, '1d6', 'дробящий'], ['сглаз', 0, '2d8', 'психическая', 'save:wis:13']], n: 1, xp: 450, cr: 2, dex: 2, morale: 0.3, talk: true, look: 'fanatic', dk: 'coven' },
  possessed: { name: 'Одержимый мёртвым венцом', ac: 11, hp: '5d8+10', atk: [['скрюченные пальцы', 4, '1d8+2', 'рубящий']], n: 2, xp: 200, cr: 1, dex: 0, morale: 0, talk: false, look: 'flagellant', dk: 'crown' },
  ember_imp: { name: 'Огненный бес', ac: 13, hp: '3d6+3', atk: [['жало', 5, '1d4+3', 'колющий'], ['огненный плевок', 4, '2d6', 'огонь']], n: 1, xp: 200, cr: 1, dex: 3, morale: 0.2, talk: true, look: 'shadow', dk: 'ember' },
  blood_priest: { name: 'Кровавый жрец Неугасимых', ac: 13, hp: '8d8+8', atk: [['жертвенный нож', 5, '1d6+3', 'колющий'], ['кровавая печать', 0, '3d8', 'некротика', 'save:con:13']], n: 2, xp: 700, cr: 3, dex: 2, morale: 0.25, talk: true, look: 'fanatic', dk: 'ember' }
};
Object.keys(DK.MONSTERS).forEach(function (k) { if (!R.MONSTERS[k]) R.MONSTERS[k] = DK.MONSTERS[k]; });
['cultist', 'fanatic', 'boss_vedana'].forEach(function (k) { if (R.MONSTERS[k]) R.MONSTERS[k].dk = 'mother'; });
DK.ENC = { sewers: ['cult_adept'], catacombs: ['cult_adept'], barrows: ['crow_brother'], solvych: ['salt_singer'], zavodye: ['drowned'], krivoborye: ['witch'], mire: ['witch'], zlotograd: ['possessed'], frontier: ['ember_imp', 'blood_priest'], kurya: ['ember_imp'] };
Object.keys(DK.ENC).forEach(function (r) { var reg = G.W.regions[r]; if (!reg || !Array.isArray(reg.encounters)) return; DK.ENC[r].forEach(function (k) { if (reg.encounters.indexOf(k) < 0) reg.encounters.push(k); }); });
DK.ITEMS = {
  black_candle: { name: 'Чёрная свеча', kind: 'gear', cost: 5, desc: 'Свеча из сала и могильной земли. Нужна для обряда видения.' },
  cult_mask: { name: 'Маска сектанта', kind: 'gear', cost: 20, desc: 'Безликая маска с сомкнутыми веками: в ней тебя примут за своего на сборище.' },
  ritual_knife: { name: 'Ритуальный нож', kind: 'weapon', dmg: '1d4', type: 'колющий', props: ['finesse', 'light', 'thrown'], cost: 15, desc: 'Чёрное лезвие с выжженными знаками.' },
  grimoire_dark: { name: 'Чёрный гримуар', kind: 'gear', cost: 150, desc: 'Запретная книга: прочти её (журнал → «Тьма»), и тьма научит тебя дару. Страницы сгорят.' },
  bone_charm: { name: 'Костяной оберег', kind: 'trinket', cost: 25, desc: 'Знак сектанта: кость на шнурке, исписанная мелкими рунами.' }
};
DK.INFO = {
  black_candle: [0.5, 'Чёрная свеча из сала и могильной земли. Нужна для обряда видения: её огонь показывает то, что скрыто.', 'Горит без дыма, и пламя у неё клонится не от ветра, а к тебе.'],
  cult_mask: [1, 'Безликая маска сектанта с сомкнутыми веками. В ней на сборище тебя примут за своего.', 'Изнутри пахнет чужим дыханием и воском.'],
  ritual_knife: [1, 'Ритуальный нож с чёрным лезвием: лёгкий, точный, годится для броска. В бою — как кинжал.', 'Знаки на клинке выжжены, а не выбиты: кто-то держал его в огне и шептал.'],
  grimoire_dark: [3, 'Запретная книга сект. Прочти её в журнале, во вкладке «Тьма»: тьма научит тебя дару, а страницы сгорят.', 'Переплёт тёплый, как кожа живого, и чуть влажный.'],
  bone_charm: [0.1, 'Костяной оберег сектанта на шнурке, исписанный мелкими рунами. Знак своего среди своих.', 'Кость слишком гладкая, будто её долго носили во рту.']
};
Object.keys(DK.ITEMS).forEach(function (k) { if (!R.ITEMS[k]) R.ITEMS[k] = DK.ITEMS[k]; if (R.ITEM_INFO && !R.ITEM_INFO[k]) R.ITEM_INFO[k] = DK.INFO[k]; });
if (G.TR && G.TR.STOCK && Array.isArray(G.TR.STOCK.fence)) [['black_candle', 1, 3], ['cult_mask', 0, 1], ['ritual_knife', 0, 1], ['grimoire_dark', 0, 1], ['bone_charm', 0, 1]].forEach(function (x) { if (!G.TR.STOCK.fence.some(function (y) { return y[0] === x[0]; })) G.TR.STOCK.fence.push(x); });

// ---- what the master is told
DK.where = function (S) { return S.regions.map(function (r) { return (G.W.regions[r] || {}).name; }).filter(Boolean).join(', '); };
DK.status = function (st, sid) {
  var S = DK.SECTS[sid], s = DK.sect(st, sid), c = st.pc;
  var t = !s ? 'герой о ней не знает' : s.st === 'rumor' ? 'герой слышал только слух' : s.st === 'known' ? 'герой знает о ней' : s.st === 'member' ? 'герой в её рядах: ранг «' + DK.rankName(c, S, s.rank) + '» (' + s.rank + '/4)' : s.st === 'led' ? 'герой — глава секты (' + DK.rankName(c, S, 4) + ')' : s.st === 'enemy' ? 'секта считает героя врагом' : 'уничтожена героем';
  return t + (s && s.st !== 'gone' ? ', расположение ' + G.sgn(s.fav) : '');
};
DK.line = function (st, sid, full) {
  var S = DK.SECTS[sid], s = DK.sect(st, sid), c = st.pc, here = S.regions.indexOf(st.region) >= 0, dead = G.DT && G.DT.find(st, S.leader.name);
  var t = '• «' + S.name + '» [id=' + sid + '] (' + S.power + ')' + (here ? ' — ЗДЕСЬ' : '') + '; края: ' + DK.where(S) + '. ';
  if (s && s.st === 'gone') return t + 'Уничтожена: остатки прячутся, мстят или ищут нового главу.';
  if (full) t += 'Вера: ' + S.creed + '. Знаки: ' + S.signs + '. Логово: ' + S.lair + '. Глава: ' + S.leader.name + ' (' + (G.NP.yearsRu ? G.NP.yearsRu(S.leader.age) : S.leader.age) + ', ' + S.leader.role + ')' + (dead ? ' — † погиб(ла), секта ищет нового главу' : '') + '. Хотят: ' + S.wants + '. Цена за вход: ' + S.price + '. Ранги: ' + S.ranks.slice(1).map(function (r) { return DK.form(c, r); }).join(' → ') + '. ';
  return t + 'Статус: ' + DK.status(st, sid) + '.';
};
DK.heroLine = function (st) {
  var c = st.pc, h = DK.hero(c), d = DK.ensure(st), a = []; if (!h.corr && !h.gifts.length && !d.bless && !d.curse) return '';
  a.push('скверна ' + h.corr + '/100 — «' + DK.TIERS[DK.tier(c)].name + '» (' + DK.TIERS[DK.tier(c)].fx + ')');
  if (h.gifts.length) a.push('тёмные дары: ' + h.gifts.map(function (g) { return '«' + DK.GIFTS[g].name + '»'; }).join(', ') + ' (зарядов ' + (c.res.dk || 0) + '/' + DK.max(c) + ')');
  if (d.bless) a.push('после кровавого обряда: в следующем бою +1к4 к атакам'); if (d.curse) a.push('проклятие лежит на: ' + (d.curse.name || 'следующем враге'));
  return 'ГЕРОЙ И ТЬМА: ' + a.join('; ') + '.';
};
DK.block = function (st) {
  if (!st || !st.pc) return ''; var pri = { led: 0, member: 1, enemy: 2, known: 3, rumor: 5, gone: 6 };
  var ids = DK.IDS.filter(function (sid) { var s = DK.sect(st, sid); return DK.SECTS[sid].regions.indexOf(st.region) >= 0 || (s && s.st !== 'rumor'); });
  ids.sort(function (a, b) { var x = DK.sect(st, a), y = DK.sect(st, b), hx = DK.SECTS[a].regions.indexOf(st.region) >= 0 ? -1 : 0, hy = DK.SECTS[b].regions.indexOf(st.region) >= 0 ? -1 : 0; return (hx + (x ? pri[x.st] : 4)) - (hy + (y ? pri[y.st] : 4)); });
  var rum = DK.IDS.filter(function (sid) { var s = DK.sect(st, sid); return s && s.st === 'rumor' && ids.indexOf(sid) < 0; }), hl = DK.heroLine(st);
  if (!ids.length && !rum.length && !hl) return '';
  var L = ['ТЁМНЫЕ СИЛЫ (тайные секты мира — живые люди со своими целями; с ними можно говорить, торговаться, вступить, служить, предать, сдать инквизиции, уничтожить или возглавить; выдавай их знаками и слухами, правду — когда герой её добыл; правду линий «Хроник» не меняй, сектантов вплетай рядом как соперников, попутчиков или ложный след):'];
  ids.forEach(function (sid, i) { L.push(DK.line(st, sid, i < 3)); });
  if (rum.length) L.push('Слухи (герой не знает правды): ' + rum.map(function (sid) { return '«' + DK.SECTS[sid].name + '» [' + sid + ']'; }).join(', ') + '.');
  if (hl) L.push(hl);
  return G.PR.cut(L.join('\n'), 2800);
};
// short form for the keyless backup master (it has a hard size limit)
DK.lite = function (st) {
  if (!st || !st.pc) return ''; var here = DK.IDS.filter(function (sid) { return DK.SECTS[sid].regions.indexOf(st.region) >= 0; }), mine = DK.IDS.filter(function (sid) { var s = DK.sect(st, sid); return s && s.st !== 'rumor' && here.indexOf(sid) < 0; }), hl = DK.heroLine(st);
  if (!here.length && !mine.length && !hl) return '';
  var a = here.map(function (sid) { var S = DK.SECTS[sid]; return '«' + S.name + '» [' + sid + '] здесь (' + S.short + '; знаки: ' + S.signs + '; глава ' + S.leader.name + '; ' + DK.status(st, sid) + ')'; })
    .concat(mine.slice(0, 3).map(function (sid) { return '«' + DK.SECTS[sid].name + '» [' + sid + ']: ' + DK.status(st, sid); }));
  return G.PR.cut('ТЁМНЫЕ СИЛЫ: ' + a.join('; ') + (hl ? ' ' + hl : ''), 700);
};
var _ctx = G.PR.context;
G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = DK.block(st); if (b) { var at = s.indexOf('СОСТОЯНИЕ (истина движка)'); s = at >= 0 ? s.slice(0, at) + b + '\n\n' + s.slice(at) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
var _lite = G.PR.buildLite;
G.PR.buildLite = function (st) { var msgs = _lite.apply(this, arguments); try { var b = DK.lite(st); if (b && msgs.length) { msgs[0] = { role: 'system', content: msgs[0].content + '\n' + b }; msgs = G.PR.merge(G.PR.fit(msgs, 15200)); } } catch (e) { if (G.DEBUG) throw e; } return msgs; };
var _state = G.PR.state;
G.PR.state = function (st) {
  var s = _state.apply(this, arguments); if (!st || !st.pc) return s;
  try { var h = DK.hero(st.pc), mine = DK.IDS.filter(function (sid) { var x = DK.sect(st, sid); return x && x.st !== 'rumor'; }); if (!h.corr && !h.gifts.length && !mine.length) return s;
    var o = JSON.parse(s); o.тьма = { скверна: h.corr + '/100 ' + DK.TIERS[DK.tier(st.pc)].name };
    if (h.gifts.length) o.тьма.дары = h.gifts.map(function (g) { return DK.GIFTS[g].name; });
    if (mine.length) o.тьма.секты = mine.map(function (sid) { var x = DK.sect(st, sid); return DK.SECTS[sid].name + ' [' + sid + ']: ' + DK.STATES_M[x.st] + (x.rank && DK.isIn(x) ? ', ' + DK.rankName(st.pc, DK.SECTS[sid], x.rank) : ''); });
    return JSON.stringify(o); } catch (x) { return s; }
};
DK.LEGEND = DK.IDS.map(function (sid) { return sid + ' = «' + DK.SECTS[sid].name + '»'; }).join(', '); // v0.6.4.2: the master no longer guesses ids (mother sings lullabies and has «Певчая» rank — it was taken for choir)
DK.DOC = 'ТЁМНЫЕ СИЛЫ, КУЛЬТЫ И СЕКТЫ: в мире семь тайных сект (блок «ТЁМНЫЕ СИЛЫ» в контексте: вера, знаки, логово, глава, чего хотят, цена). Это люди со своими целями, а не просто враги: с ними можно говорить, торговаться, вступить, подняться в рангах, предать, сдать инквизиции, уничтожить или возглавить. Вплетай их в сцены их краёв знаками и слухами, не навязывай; вступает герой только по воле игрока и через испытание и цену. Секты и их id (бери id только отсюда или из [id=…] в блоке, не по смыслу слова): ' + DK.LEGEND + '. Вступает герой в ту секту, которую назвал игрок. Теги: [CULT id=<mother|crow|choir|pool|coven|crown|ember> op=<reveal|join|rank|favor|leave|betray|destroy|lead> delta=±1] — reveal: герой узнал правду о секте; join: принят после испытания; rank: повышен за службу; favor: расположение секты изменилось; leave / betray: ушёл / предал; destroy: секта разгромлена (логово взято, глава мёртв или сломлен); lead: герой встал во главе. [DARK learn=<название дара или id секты>] — сила одарила героя (договор или милость); [CORRUPT n=1..10 why=".."] — скверна от тёмного деяния (кровь, договор, осквернение); [CLEANSE n=5..30 why=".."] — очищение: дорогой обряд жреца, святыня, обряд Ружи, искупление (не даром); [RITE kind=<offering|blood|vision|curse> sect=<id> target="Имя"] — обряд, который герой провёл в сцене. Тёмные дары и скверну считает движок (в бою — кнопка «☾ Дар»). Скверну чуют жрецы, инквизиция и звери; с отметиной святая вода жжёт, а сильная скверна шепчет герою. Сектанты для [COMBAT]: cultist, fanatic, cult_adept, blood_priest, possessed, drowned, witch, ember_imp, crow_brother, salt_singer. Границы те же: дети никогда не жертвы и не участники обрядов; обряды не бывают сексуальными.';
DK.DOC_LITE = 'ТЬМА: тайные секты — люди со своими целями (блок «ТЁМНЫЕ СИЛЫ»). id: ' + DK.LEGEND + '. [CULT id=<mother|crow|choir|pool|coven|crown|ember> op=<reveal|join|rank|favor|leave|betray|destroy|lead>] [DARK learn=<дар>] [CORRUPT n=1..10] [CLEANSE n=5..30] [RITE kind=<offering|blood|vision|curse> sect=<id>]. Дети не бывают жертвами; обряды не сексуальны.';
G.PR.SYSTEM += '\n' + DK.DOC; G.PR.SYSTEM_LITE += '\n' + DK.DOC_LITE;
})();
