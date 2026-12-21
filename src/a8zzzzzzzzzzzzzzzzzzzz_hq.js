// a8zzzzzzzzzzzzzzzzzzzz_hq: v0.9.0 the court's headquarters and banner.
//  - Buildings at the seat, paid from the court's treasury and built over days, one at a time: the hall (three levels: room for
//    people and for other buildings), barracks, vault, archive, infirmary, chapel, watchtower and a tavern of the court's own.
//    Each one works every day: room for 12 → 80 people, drill, safer gold, influence, fewer losses, loyalty, strength and early
//    warning of bounty hunters, income and newcomers, and the tavern's games at home. A quartermaster builds cheaper and faster.
//  - The banner: field (plain or divided), two tinctures, a charge in its own tincture and a motto, chosen on the «Двор» screen.
//    The engine writes the blazon in Russian («В червлёном поле серебряный волк») for the master and the pages of the chronicle.
(function () {
var HQ = G.HQ = {}, RL = G.RL;
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); };
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

// ---------------------------------------------------------------- buildings
HQ.B = {
  hall: { ru: 'Штаб', icon: '🏰', max: 3, cost: [25, 60, 120], days: [2, 4, 6], lv: ['Дом собраний', 'Укреплённый штаб', 'Твердыня'], fx: ['места на 25 человек, ещё постройки', 'места на 45 человек, ещё постройки', 'места на 80 человек, все постройки; влияние растёт само'] },
  barracks: { ru: 'Казарма', icon: '⚔', max: 2, cost: [30, 70], days: [3, 5], fx: ['+10 мест; люди учатся бою и без приказа', '+20 мест; учёба вдвое быстрее'] },
  vault: { ru: 'Казнохранилище', icon: '💰', max: 1, cost: [40], days: [3], fx: ['доход +1 в день; воры уносят вдвое меньше'] },
  archive: { ru: 'Архив', icon: '📜', max: 1, cost: [35], days: [3], fx: ['влияние +1 раз в 4 дня; хронист работает лучше'] },
  infirmary: { ru: 'Лазарет', icon: '✚', max: 1, cost: [35], days: [3], fx: ['потери от смуты вдвое меньше; раненые встают быстрее'] },
  chapel: { ru: 'Часовня', icon: '🕯', max: 1, cost: [30], days: [2], fx: ['верность всех слуг +1 раз в 4 дня'] },
  tower: { ru: 'Дозорная башня', icon: '🗼', max: 1, cost: [45], days: [4], fx: ['сила отряда +2; дозор заранее видит охотников за головами'] },
  tavern: { ru: 'Трактир при штабе', icon: '🍺', max: 1, cost: [40], days: [3], fx: ['доход +2 в день; новые люди приходят сами; свои игры в кости и прочее'] }
};
HQ.ORDER = Object.keys(HQ.B);
HQ.CAP = [12, 25, 45, 80]; HQ.SLOTS = [1, 2, 4, 7]; HQ.BCAP = [0, 10, 20];
HQ.get = function (st) { var R = RL.get(st); if (!R) return null; var h = R.hq; if (!h || typeof h !== 'object' || Array.isArray(h)) h = R.hq = { b: {}, q: null };
  if (!h.b || typeof h.b !== 'object' || Array.isArray(h.b)) h.b = {}; Object.keys(h.b).forEach(function (k) { if (!own(HQ.B, k)) delete h.b[k]; else h.b[k] = G.clamp(Math.floor(+h.b[k] || 0), 0, HQ.B[k].max); if (!h.b[k]) delete h.b[k]; });
  if (h.q && (typeof h.q !== 'object' || !own(HQ.B, h.q.k))) h.q = null; if (h.q) { h.q.lv = G.clamp(Math.floor(+h.q.lv || 1), 1, HQ.B[h.q.k].max); h.q.done = Math.floor(+h.q.done || 1); h.q.paid = Math.floor(+h.q.paid || 0); }
  return h; };
HQ.lv = function (st, k) { var h = HQ.get(st); return h ? h.b[k] || 0 : 0; };
HQ.cap = function (st) { return HQ.CAP[HQ.lv(st, 'hall')] + HQ.BCAP[HQ.lv(st, 'barracks')]; };
HQ.used = function (st) { var h = HQ.get(st); return h ? Object.keys(h.b).filter(function (k) { return k !== 'hall' && h.b[k]; }).length + (h.q && h.q.k !== 'hall' && !h.b[h.q.k] ? 1 : 0) : 0; };
HQ.slots = function (st) { return HQ.SLOTS[HQ.lv(st, 'hall')]; };
HQ.levels = function (st) { var h = HQ.get(st); return h ? Object.keys(h.b).reduce(function (s, k) { return s + h.b[k]; }, 0) : 0; };
HQ.price = function (st, k, lv) { var c = HQ.B[k].cost[lv - 1], q = RL.holder(st, 'own.quartermaster'); return q ? Math.ceil(c * (1 - 0.05 * (1 + q.comp))) : c; };
HQ.time = function (st, k, lv) { var t = HQ.B[k].days[lv - 1], q = RL.holder(st, 'own.quartermaster'); return Math.max(1, t - (q && q.comp >= 2 ? 1 : 0)); };
// can k be built (or raised) now: {ok, why, cost, days, lv}
HQ.can = function (st, k) {
  var R = RL.get(st), h = HQ.get(st); if (!R) return { ok: false, why: 'сначала основай своё дело' }; if (!own(HQ.B, k)) return { ok: false, why: 'нет такой постройки' };
  var cur = h.b[k] || 0, lv = cur + 1, B = HQ.B[k]; if (cur >= B.max) return { ok: false, why: 'уже построено' + (B.max > 1 ? ' до конца' : ''), lv: cur };
  var cost = HQ.price(st, k, lv), days = HQ.time(st, k, lv), o = { cost: cost, days: days, lv: lv };
  if (h.q) return Object.assign(o, { ok: false, why: 'уже идёт стройка: ' + HQ.B[h.q.k].ru.toLowerCase() + ' (до дня ' + h.q.done + ')' });
  if (k !== 'hall' && !cur && HQ.used(st) >= HQ.slots(st)) return Object.assign(o, { ok: false, why: 'нет места: подними штаб, чтобы строить больше (' + HQ.used(st) + '/' + HQ.slots(st) + ')' });
  if (k === 'barracks' && lv === 2 && HQ.lv(st, 'hall') < 2) return Object.assign(o, { ok: false, why: 'вторая казарма — только при укреплённом штабе' });
  if (R.gold < cost) return Object.assign(o, { ok: false, why: 'в казне ' + R.gold + ' зол., нужно ' + cost });
  return Object.assign(o, { ok: true });
};
HQ.build = function (st, k) {
  var c = HQ.can(st, k); if (!c.ok) return c; var R = RL.get(st), h = HQ.get(st), B = HQ.B[k], nm = B.lv ? B.lv[c.lv - 1] : B.ru + (B.max > 1 ? ' ' + ['I', 'II', 'III'][c.lv - 1] : '');
  R.gold -= c.cost; h.q = { k: k, lv: c.lv, done: (st.day || 1) + c.days, paid: c.cost }; var ch = [];
  RL.log(st, 'заложено: ' + nm + ' (' + c.cost + ' зол., ' + c.days + ' ' + G.plural(c.days, 'день', 'дня', 'дней') + ')', ch);
  st.history.push({ role: 'user', content: '[ДВИЖОК] При штабе «' + R.name + '» (' + G.MAP.NODES[R.seat].name + ') заложили: ' + nm + ' — будет готово через ' + c.days + ' ' + G.plural(c.days, 'день', 'дня', 'дней') + '. Можно упомянуть стук топоров и суету, если герой там.' });
  return { ok: true, ch: ch, say: nm + ': стройка началась, готово к дню ' + h.q.done };
};
HQ.cancel = function (st) { var R = RL.get(st), h = HQ.get(st); if (!h || !h.q) return { ok: false, why: 'стройки нет' }; var back = Math.floor((h.q.paid || 0) / 2), nm = HQ.B[h.q.k].ru; R.gold += back; h.q = null; var ch = []; RL.log(st, 'стройка остановлена: ' + nm.toLowerCase() + ' (вернулось ' + back + ' зол.)', ch); return { ok: true, ch: ch, say: 'стройка остановлена, в казну вернулось ' + back + ' зол.' }; };
HQ.name = function (st, k) { var l = HQ.lv(st, k), B = HQ.B[k]; return B.lv ? (l ? B.lv[l - 1] : 'Временный лагерь') : B.ru + (B.max > 1 && l > 1 ? ' ' + ['I', 'II', 'III'][l - 1] : ''); };

// ---------------------------------------------------------------- the days
var _day = RL.dayPass; RL.dayPass = function (st, d, ch) {
  var r = _day.apply(this, arguments);
  try { var R = RL.get(st), h = HQ.get(st); if (!R || !h) return r;
    if (h.q && d >= h.q.done) { h.b[h.q.k] = h.q.lv; var nm = HQ.name(st, h.q.k); RL.log(st, 'достроено: ' + nm, ch); RL.news(st, 'при штабе «' + R.name + '» достроили: ' + nm + ' — ' + HQ.B[h.q.k].fx[h.q.lv - 1]); h.q = null; }
    var L = function (k) { return h.b[k] || 0; }, cap = HQ.cap(st);
    if (L('barracks') && d % (L('barracks') >= 2 ? 2 : 3) === 0) R.drill = Math.min(R.members, R.drill + 1);
    if (L('archive') && d % 4 === 0) R.infl = Math.min(100, R.infl + 1);
    if (L('hall') >= 3 && d % 5 === 0) R.infl = Math.min(100, R.infl + 1);
    if (L('chapel') && d % 4 === 0) Object.keys(st.realm.posts).forEach(function (k) { if (k.indexOf('own.') === 0) st.realm.posts[k].loy = Math.min(10, st.realm.posts[k].loy + 1); });
    if (L('tavern') && d % 5 === 0 && R.members < cap) R.members++;
  } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
var _inc = RL.income; RL.income = function (st) { var v = _inc.apply(this, arguments); try { if (RL.get(st)) v += HQ.lv(st, 'vault') + 2 * HQ.lv(st, 'tavern'); } catch (e) { if (G.DEBUG) throw e; } return v; };
var _up = RL.upkeep; RL.upkeep = function (st) { var v = _up.apply(this, arguments); try { if (RL.get(st)) v += Math.floor(HQ.levels(st) / 3); } catch (e) { if (G.DEBUG) throw e; } return v; };
var _pow = RL.power; RL.power = function (st) { var v = _pow.apply(this, arguments); try { if (RL.get(st)) v += 2 * HQ.lv(st, 'tower'); } catch (e) { if (G.DEBUG) throw e; } return v; };

// ---------------------------------------------------------------- the banner
HQ.DIV = { plain: 'Сплошное', pale: 'Рассечённое', fess: 'Пересечённое', bend: 'Скошенное', quarter: 'Четверочастное', chevron: 'Стропило', cross: 'Крест', saltire: 'Косой крест', bordure: 'Кайма', chief: 'Глава' };
HQ.DIV_KEYS = Object.keys(HQ.DIV);
// tincture: noun, masculine, feminine, neuter, locative (neuter), colour
HQ.T = function (n, m, f, ne, lo, c) { return { ru: n, m: m, f: f, n: ne, loc: lo, col: c }; };
HQ.TINC = {
  or: HQ.T('золото', 'золотой', 'золотая', 'золотое', 'золотом', '#d8a82c'), argent: HQ.T('серебро', 'серебряный', 'серебряная', 'серебряное', 'серебряном', '#e4e0d4'),
  gules: HQ.T('червлень', 'червлёный', 'червлёная', 'червлёное', 'червлёном', '#a3282a'), azure: HQ.T('лазурь', 'лазоревый', 'лазоревая', 'лазоревое', 'лазоревом', '#2d4d94'),
  vert: HQ.T('зелень', 'зелёный', 'зелёная', 'зелёное', 'зелёном', '#2d6838'), purpure: HQ.T('пурпур', 'пурпурный', 'пурпурная', 'пурпурное', 'пурпурном', '#6a2e79'),
  sable: HQ.T('чернь', 'чёрный', 'чёрная', 'чёрное', 'чёрном', '#1c1919')
};
HQ.TINC_KEYS = Object.keys(HQ.TINC);
// charge: name, gender (m/f/n)
HQ.CH = { none: ['без фигуры', ''], wolf: ['волк', 'm'], raven: ['ворон', 'm'], rose: ['роза', 'f'], sword: ['меч', 'm'], crown: ['корона', 'f'], tower: ['башня', 'f'], key: ['ключ', 'm'], skull: ['череп', 'm'],
  sun: ['солнце', 'n'], moon: ['месяц', 'm'], star: ['звезда', 'f'], boar: ['вепрь', 'm'], oak: ['дуб', 'm'], fish: ['рыба', 'f'], flame: ['пламя', 'n'], eye: ['око', 'n'], hammer: ['молот', 'm'],
  wheat: ['колос', 'm'], snake: ['змея', 'f'], candle: ['свеча', 'f'], bell: ['колокол', 'm'], stag: ['олень', 'm'], anchor: ['якорь', 'm'] };
HQ.CH_KEYS = Object.keys(HQ.CH);
HQ.fix = function (a, name) {
  a = a && typeof a === 'object' ? a : {}; var h = G.NP && G.NP.hash ? G.NP.hash(String(name || 'знамя')) : 7, pick = function (L, i) { return L[(h >>> i) % L.length]; };
  var o = { d: own(HQ.DIV, a.d) ? a.d : pick(HQ.DIV_KEYS, 1), t1: own(HQ.TINC, a.t1) ? a.t1 : pick(HQ.TINC_KEYS, 3), t2: own(HQ.TINC, a.t2) ? a.t2 : pick(HQ.TINC_KEYS, 7), c: own(HQ.CH, a.c) ? a.c : pick(HQ.CH_KEYS.slice(1), 11), tc: own(HQ.TINC, a.tc) ? a.tc : pick(HQ.TINC_KEYS, 13), m: clean(a.m, 40) };
  if (o.t2 === o.t1) o.t2 = HQ.TINC_KEYS[(HQ.TINC_KEYS.indexOf(o.t1) + 3) % HQ.TINC_KEYS.length];
  if (o.tc === o.t1 && (o.d === 'plain' || o.d === 'bordure' || o.d === 'chief')) o.tc = HQ.TINC_KEYS[(HQ.TINC_KEYS.indexOf(o.t1) + 2) % HQ.TINC_KEYS.length];
  return o;
};
HQ.arms = function (st) { var R = RL.get(st); if (!R) return null; R.arms = HQ.fix(R.arms, R.name); return R.arms; };
HQ.adj = function (t, g) { var T = HQ.TINC[t]; return g === 'f' ? T.f : g === 'n' ? T.n : T.m; };
HQ.blazon = function (a) {
  a = HQ.fix(a); var T1 = HQ.TINC[a.t1], T2 = HQ.TINC[a.t2], C = HQ.CH[a.c], fig = a.c === 'none' ? '' : HQ.adj(a.tc, C[1]) + ' ' + C[0], s;
  switch (a.d) {
    case 'pale': s = 'Щит рассечён: ' + T1.ru + ' и ' + T2.ru + (fig ? '; поверх — ' + fig : ''); break;
    case 'fess': s = 'Щит пересечён: ' + T1.ru + ' и ' + T2.ru + (fig ? '; поверх — ' + fig : ''); break;
    case 'bend': s = 'Щит скошен: ' + T1.ru + ' и ' + T2.ru + (fig ? '; поверх — ' + fig : ''); break;
    case 'quarter': s = 'Щит четверочастный: ' + T1.ru + ' и ' + T2.ru + (fig ? '; поверх — ' + fig : ''); break;
    case 'chevron': s = 'В ' + T1.loc + ' поле ' + T2.n + ' стропило' + (fig ? ', под ним ' + fig : ''); break;
    case 'cross': s = 'В ' + T1.loc + ' поле ' + T2.m + ' крест' + (fig ? ', в средоточии ' + fig : ''); break;
    case 'saltire': s = 'В ' + T1.loc + ' поле ' + T2.m + ' косой крест' + (fig ? ', в средоточии ' + fig : ''); break;
    case 'bordure': s = 'В ' + T1.loc + ' поле в ' + T2.loc.replace(/ом$/, 'ой') + ' кайме' + (fig ? ' ' + fig : ''); break;
    case 'chief': s = 'В ' + T1.loc + ' поле под ' + T2.loc.replace(/ом$/, 'ой') + ' главой' + (fig ? ' ' + fig : ''); break;
    default: s = 'В ' + T1.loc + ' поле' + (fig ? ' ' + fig : ' без фигур');
  }
  return s + (a.m ? '; девиз: «' + a.m + '»' : '') + '.';
};
HQ.setArms = function (st, a) {
  var R = RL.get(st); if (!R) return { ok: false, why: 'сначала основай своё дело' }; var was = HQ.blazon(HQ.arms(st)); R.arms = HQ.fix(a, R.name); var now = HQ.blazon(R.arms); if (now === was) return { ok: true, say: 'знамя без изменений', same: true };
  var ch = []; RL.log(st, 'новое знамя: ' + now, ch); st.history.push({ role: 'user', content: '[ДВИЖОК] Герой утвердил знамя «' + R.name + '»: ' + now + ' Под ним теперь ходят люди героя — описывай его, когда оно в кадре.' });
  return { ok: true, ch: ch, say: 'знамя утверждено' };
};
var _found = RL.found; RL.found = function (st) { var r = _found.apply(this, arguments); try { if (r && r.ok) { HQ.arms(st); HQ.get(st); } } catch (e) { if (G.DEBUG) throw e; } return r; };

// ---------------------------------------------------------------- what the master sees
var _block = RL.block; RL.block = function (st) {
  var s = _block.apply(this, arguments); try { var R = RL.get(st), h = HQ.get(st); if (!s || !R || !h) return s;
    var lf = function (x) { return x.charAt(0).toLowerCase() + x.slice(1); }, built = HQ.ORDER.filter(function (k) { return k !== 'hall' && h.b[k]; }).map(function (k) { return lf(HQ.name(st, k)); });
    var line = 'Штаб: ' + lf(HQ.name(st, 'hall')) + (built.length ? ' — ' + built.join(', ') : '') + (h.q ? '; строится: ' + HQ.B[h.q.k].ru.toLowerCase() + ' (до дня ' + h.q.done + ')' : '') + '; мест на ' + HQ.cap(st) + ' человек' + (R.members >= HQ.cap(st) ? ' (всё занято — новых не принять)' : '') + '. Знамя: ' + HQ.blazon(HQ.arms(st));
    var i = s.indexOf('\n', s.indexOf('\n') + 1); s = i > 0 ? s.slice(0, i) + '\n' + line + s.slice(i) : s + '\n' + line; } catch (e) { if (G.DEBUG) throw e; } return G.PR.cut(s, 2000); };
var _ens = RL.ensure; RL.ensure = function (st) { var r = _ens.apply(this, arguments); try { if (r && r.name) { if (r.arms) r.arms = HQ.fix(r.arms, r.name); if (r.hq) HQ.get(st); } } catch (e) { if (G.DEBUG) throw e; } return r; };
HQ.DOC = [
'',
'## ШТАБ И ЗНАМЯ ДВОРА',
'- В блоке двора строка «Штаб: …; знамя: …» — постройки при месте сбора и знамя героя с гербом. Строит и меняет герб игрок на экране «Двор» (движок считает казну и дни); ты показываешь стройку, людей в казарме, гостей трактира и знамя над штабом, когда они в кадре, но сам не строишь и герб не меняешь.'
].join('\n');
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + HQ.DOC;
if (G.CX && G.CX.RULES) G.CX.RULES.push(['court', 'Двор, штаб и знамя', ['Своё дело — орден, гильдию, роту, братство или общину — можно основать в любом поселении за 30 зол. (экран «🏛 Двор»). Знакомых взрослых можно ставить на должности: умение зависит от ремесла и нрава, согласие — от дружбы, славы и характера. Слуги получают жалованье, бывают верны или ропщут.', 'Место сбора начинается с временного лагеря на 12 человек. Штаб растёт до Твердыни (до 80 человек и 7 построек); постройки — казарма, казнохранилище, архив, лазарет, часовня, дозорная башня, свой трактир — строятся по одной за раз на деньги казны и работают каждый день.', 'Знамя двора собирается во вкладке «Штаб»: поле, деление, цвета, фигура и девиз. Мастер видит герб и описывает знамя, когда оно в кадре.']]);
})();
