// a8zzzzzzzzzz_hideout: v0.6.8 the hero's hideout (убежище). One per hero: a place chosen where the hero stands (a cellar or a house in
// a town, a ruined chapel, an old mill, a forest hut, a cave, a watchtower), then rooms built level by level (1–3) for gold and days:
// bedroom, storeroom, workshop, hearth, garden, training yard, study, shrine (light or dark), defences, concealment, guest rooms.
// What can be done there: sleep safe till morning, keep things and gold in the storeroom, craft with a bonus, cook, train and study
// (experience and practice), pray off скверна or feed the dark gifts at an altar, gather the harvest, help on the building site, repair,
// hire and pay workers (cook, guard, herbalist, builder, informant), leave companions there and take them back, let an adult
// acquaintance live there, invite guests, give a feast. Days pass with rests and roads: wages, harvest, building, rumours, and raids
// by the hero's enemies (fought by the hero when at home, otherwise by the defences). The master sees the hideout and has
// [HIDEOUT op=build|give|raid|heat|guest|leave]. Only adults live or work there; nothing about it touches the content limits.
(function () {
var HO = G.HO = {}, I = G.R.ITEMS, E = G.E;
var clean = function (s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>\[\]{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); };
var lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
var has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
var d20 = function () { return HO.d20(); };
HO.d20 = function () { return 1 + Math.floor(G.rng() * 20); };
var roll = function (x) { return G.roll(x).total; };

// ---------------------------------------------------------------- places to settle (by the kind of place the hero is in)
HO.SITES = {
  cellar: { ru: 'Подвал под заброшенным домом', short: 'подвал', types: ['city', 'town'], cost: 60, slots: 5, secret: 3, def: 1, perk: ['stash', 2], desc: 'Сухой подвал под домом, хозяева которого не вернулись. Вход — люк во дворе, за поленницей.' },
  house: { ru: 'Дом с двором', short: 'дом', types: ['city', 'town', 'village'], cost: 160, slots: 7, secret: 0, def: 2, perk: ['hearth', 1], desc: 'Настоящий дом с печью, двором и крепкими ставнями. Удобно — но соседи знают, где ты живёшь.' },
  chapel: { ru: 'Заброшенная часовня', short: 'часовня', types: ['village', 'hamlet', 'ruins', 'monastery'], cost: 45, slots: 5, secret: 2, def: 1, perk: ['shrine', 1], desc: 'Часовня без священника: алтарь цел, крыша течёт. Святое место — или то, что от него осталось.' },
  mill: { ru: 'Старая мельница', short: 'мельница', types: ['village', 'hamlet'], cost: 70, slots: 6, secret: 1, def: 1, perk: ['garden', 1], desc: 'Мельница у ручья: жернова встали, зато стены толстые, а у плотины есть земля под грядки.' },
  hut: { ru: 'Лесная заимка', short: 'заимка', types: ['wilds', 'hamlet', 'village', 'monastery'], cost: 30, slots: 4, secret: 3, def: 0, perk: ['hearth', 1], desc: 'Охотничья заимка в чаще: сруб, печка, навес. Найти её можно, только если знаешь тропу.' },
  cave: { ru: 'Пещера', short: 'пещера', types: ['wilds', 'ruins'], cost: 15, slots: 4, secret: 4, def: 1, perk: ['hidden', 1], desc: 'Сухая пещера за осыпью: вход не видно с тропы, внутри — родник и место для костра.' },
  tower: { ru: 'Сторожевая башня', short: 'башня', types: ['wilds', 'ruins', 'town'], cost: 120, slots: 6, secret: 1, def: 3, perk: ['walls', 1], desc: 'Брошенная сторожевая башня: камень, винтовая лестница, обзор на всю округу.' }
};
HO.SITE_ORDER = ['cellar', 'house', 'chapel', 'mill', 'hut', 'cave', 'tower'];
// ---------------------------------------------------------------- rooms: three levels each — [name, gold, days, what it gives]
HO.ROOMS = {
  bed: { ru: 'Спальня', ic: '🛏', base: 1, lv: [['лежанки у огня', 0, 0, 'долгий отдых в безопасности, без ночных тревог'], ['кровати', 40, 1, 'после отдыха — временные хиты, равные уровню'], ['покои', 150, 2, 'временные хиты — два уровня, истощение и страх проходят']] },
  stash: { ru: 'Кладовая', ic: '📦', base: 1, lv: [['сундук', 0, 0, 'хранит 12 вещей и золото'], ['кладовая', 50, 1, 'хранит 30 вещей'], ['потайной погреб', 200, 2, 'хранит 80 вещей; налётчики его не находят']] },
  workshop: { ru: 'Мастерская', ic: '⚒', lv: [['верстак', 60, 1, 'ремесло здесь +2 к броску'], ['мастерская', 150, 2, 'ремесло +3 и четыре работы в день'], ['большая мастерская', 400, 3, 'ремесло +4, любые инструменты под рукой']] },
  hearth: { ru: 'Очаг и кухня', ic: '🍲', lv: [['очаг', 25, 1, 'ужин из пайка: временные хиты'], ['кухня', 80, 1, 'горячая еда: больше временных хитов и лечение 1к8; можно устроить пир'], ['кухня с погребом', 200, 2, 'сытная еда: ещё больше хитов, лечение 2к8; пир богаче']] },
  garden: { ru: 'Огород и травы', ic: '🌿', lv: [['грядки', 30, 1, 'паёк и пучок трав раз в два дня'], ['огород', 90, 2, 'паёк и травы каждый день'], ['сад с теплицей', 250, 3, 'ещё и зелье лечения раз в три дня']] },
  yard: { ru: 'Тренировочный двор', ic: '🗡', lv: [['чучело и бревно', 50, 1, 'тренировка: опыт или +2 практики навыка'], ['двор с оружием', 150, 2, 'тренировка: +3 практики, больше опыта'], ['ристалище', 400, 3, 'тренировка: +4 практики, ещё больше опыта']] },
  library: { ru: 'Кабинет', ic: '📜', lv: [['стол и полка', 60, 1, 'учёба: +2 практики навыка'], ['кабинет', 180, 2, 'учёба: +3 практики; можно разузнать о задании'], ['библиотека', 450, 3, 'учёба: +4 практики; разузнать — подробнее']] },
  shrine: { ru: 'Алтарь', ic: '✧', lv: [['алтарь', 40, 1, 'молитва: скверна −1, лечение 1к4'], ['часовня', 120, 2, 'молитва: скверна −2, лечение 1к8'], ['освящённая часовня', 300, 3, 'молитва: скверна −4, лечение 2к8; проходят яд, страх и порча']],
    dark: [['тёмный алтарь', 40, 1, 'обряд: тёмные заряды полностью, скверна +1'], ['алтарь из чёрного камня', 120, 2, 'обряд: ещё расположение своей секты'], ['святилище тьмы', 300, 3, 'обряд: ещё сила крови на следующий бой']] },
  walls: { ru: 'Укрепления', ic: '🛡', lv: [['засовы и частокол', 60, 1, 'защита +2'], ['ловушки и решётки', 160, 2, 'защита +4'], ['бойницы и ров', 400, 3, 'защита +7']] },
  hidden: { ru: 'Маскировка', ic: '🌫', lv: [['скрытый вход', 50, 1, 'скрытность +2'], ['потайной ход', 150, 2, 'скрытность +4'], ['лабиринт ходов', 350, 3, 'скрытность +6; казну при налёте не найти']] },
  quarters: { ru: 'Гостевые комнаты', ic: '🚪', lv: [['комната', 50, 1, 'одно место: спутник или знакомый может жить здесь'], ['гостевые комнаты', 130, 2, 'два места; живущие здесь спутники всегда в силе'], ['флигель', 300, 3, 'четыре места']] }
};
HO.ROOM_ORDER = ['bed', 'stash', 'hearth', 'workshop', 'garden', 'yard', 'library', 'shrine', 'walls', 'hidden', 'quarters'];
HO.STASH_CAP = [0, 12, 30, 80];
HO.WALLS = [0, 2, 4, 7];
HO.HIDDEN = [0, 2, 4, 6];
HO.BEDS = [0, 1, 2, 4];
HO.WS = [0, 2, 3, 4];
HO.PRAC = [0, 2, 3, 4];
HO.XPP = [0, 0.06, 0.09, 0.12]; // share of the level's experience per training
HO.XP_CAP = 0.25;                // training gives at most a quarter of a level's experience per level
HO.YARD_SK = ['athletics', 'acrobatics', 'stealth', 'sleight', 'intimidation', 'perception', 'survival'];
HO.LIB_SK = ['arcana', 'history', 'investigation', 'nature', 'religion', 'medicine', 'insight', 'persuasion'];
// ---------------------------------------------------------------- workers (adults; wages per day from the treasury)
HO.WORKERS = {
  cook: { ru: 'Повар', fru: 'Кухарка', pay: 1, need: 'hearth', fx: 'кормит героя после каждого отдыха в убежище — без пайка' },
  guard: { ru: 'Сторож', fru: 'Сторожиха', pay: 2, fx: 'защита +3; при налёте поднимет тревогу' },
  herbalist: { ru: 'Травник', fru: 'Травница', pay: 1, need: 'garden', fx: 'урожай вдвое' },
  builder: { ru: 'Мастеровой', fru: 'Мастерица', pay: 2, fx: 'стройка на день быстрее; повреждения чинит сам' },
  scout: { ru: 'Осведомитель', fru: 'Осведомительница', pay: 2, fx: 'раз в три дня приносит слух; скрытность +1' }
};
HO.WORKER_ORDER = ['cook', 'guard', 'herbalist', 'builder', 'scout'];
HO.NAMES = { m: ['Ждан', 'Остап', 'Мирон', 'Тихон', 'Лука', 'Савва', 'Добрыня', 'Гордей', 'Фрол', 'Никита'], f: ['Марфа', 'Ульяна', 'Агафья', 'Злата', 'Василиса', 'Прасковья', 'Любава', 'Дарья', 'Ефросинья', 'Олеся'] };
// raiders by enemy (monster keys)
HO.RAIDERS = { church: ['flagellant', 'guard'], inquisition: ['veteran', 'guard', 'mastiff'], widows: ['thug', 'bandit', 'captain'], doctors: ['thug', 'possessed'], barrow: ['skeleton', 'zombie', 'ghoul', 'wight'],
  guild: ['thug', 'assassin'], river: ['bandit', 'drowned'], silent: ['cultist', 'cult_adept'], bandits: ['bandit', 'thug', 'captain'], marauders: ['bandit', 'thug'], court: ['royal_guard', 'guard'], beasts: ['wolf', 'dire_wolf'] };
HO.ENEMY_RU = { beasts: 'звери из чащи', marauders: 'мародёры' };

// ---------------------------------------------------------------- state
HO.get = function (st) { return st && st.ho && typeof st.ho === 'object' && !Array.isArray(st.ho) && st.ho.site ? st.ho : null; };
HO.fix = function (st) {
  var h = st && st.ho; if (!h) return null; if (typeof h !== 'object' || Array.isArray(h) || !HO.SITES[h.site]) { st.ho = null; return null; }
  h.name = clean(h.name, 40) || HO.SITES[h.site].ru; if (!G.MAP.NODES[h.node]) h.node = 'velgrad';
  if (!h.rooms || typeof h.rooms !== 'object') h.rooms = {}; Object.keys(h.rooms).forEach(function (k) { if (!HO.ROOMS[k]) delete h.rooms[k]; else h.rooms[k] = G.clamp(Math.floor(+h.rooms[k] || 0), 0, 3); if (!h.rooms[k]) delete h.rooms[k]; });
  h.rooms.bed = Math.max(1, h.rooms.bed || 0); h.rooms.stash = Math.max(1, h.rooms.stash || 0);
  if (!Array.isArray(h.stash)) h.stash = []; h.stash = h.stash.filter(function (it) { return it && typeof it === 'object' && typeof it.id === 'string' && (it.qty | 0) > 0; });
  h.gold = Math.max(0, Math.floor(+h.gold || 0)); h.heat = G.clamp(+h.heat || 0, 0, 10);
  if (!h.workers || typeof h.workers !== 'object') h.workers = {}; Object.keys(h.workers).forEach(function (k) { var w = h.workers[k]; if (!HO.WORKERS[k] || !w || typeof w !== 'object') delete h.workers[k]; else { w.name = clean(w.name, 24) || HO.WORKERS[k].ru; w.g = w.g === 'f' ? 'f' : 'm'; w.unpaid = Math.max(0, w.unpaid | 0); } });
  if (!Array.isArray(h.home)) h.home = []; h.home = h.home.filter(function (x) { return x && typeof x === 'object' && typeof x.name === 'string' && x.name.trim(); });
  if (!h.dmg || typeof h.dmg !== 'object') h.dmg = {}; Object.keys(h.dmg).forEach(function (k) { if (!h.rooms[k]) delete h.dmg[k]; });
  if (!h.crop || typeof h.crop !== 'object') h.crop = { rations: 0, herbs: 0, potions: 0 }; ['rations', 'herbs', 'potions'].forEach(function (k) { h.crop[k] = G.clamp(+h.crop[k] || 0, 0, 10); });
  if (!h.used || typeof h.used !== 'object') h.used = { d: 0 }; if (!h.tx || typeof h.tx !== 'object') h.tx = { lvl: 0, xp: 0 };
  if (!Array.isArray(h.log)) h.log = []; h.log = h.log.slice(-30); if (!Array.isArray(h.news)) h.news = []; h.news = h.news.slice(-6);
  if (h.job && (typeof h.job !== 'object' || !HO.ROOMS[h.job.room])) h.job = null;
  h.shrine = h.shrine === 'dark' ? 'dark' : 'light'; h.day = Math.max(1, h.day | 0 || 1); h.last = Math.max(h.day, h.last | 0 || h.day);
  if (h.fight && (typeof h.fight !== 'object' || !Array.isArray(h.fight.keys))) h.fight = null;
  return h;
};
HO.lvl = function (h, room) { return h && h.rooms && !h.dmg[room] ? (h.rooms[room] || 0) : 0; };   // a damaged room does not work
HO.built = function (h, room) { return h && h.rooms ? (h.rooms[room] || 0) : 0; };
HO.roomLv = function (h, room) { var R = HO.ROOMS[room]; return room === 'shrine' && h && h.shrine === 'dark' ? R.dark : R.lv; };
HO.roomName = function (h, room) { var L = HO.built(h, room); return L ? HO.roomLv(h, room)[L - 1][0] : ''; };
HO.slotsUsed = function (h) { return Object.keys(h.rooms).filter(function (k) { return !HO.ROOMS[k].base && h.rooms[k]; }).length + (h.job && !HO.ROOMS[h.job.room].base && !h.rooms[h.job.room] ? 1 : 0); };
HO.here = function (st) { var h = HO.get(st); return !!(h && st.region && G.MAP.here(st) === h.node); };
HO.days = function (st) { var h = HO.get(st); if (!h) return 0; if (HO.here(st)) return 0; var rt = G.MAP.route(st, G.MAP.here(st), h.node); return rt ? rt.days : 0; };
HO.place = function (h) { return (G.MAP.NODES[h.node] || {}).name || ''; };
HO.def = function (st, present) { var h = HO.get(st); if (!h) return 0; var s = HO.SITES[h.site]; return s.def + HO.WALLS[HO.lvl(h, 'walls')] + (h.workers.guard ? 3 : 0) + h.home.filter(function (x) { return x.m; }).length + (present ? 2 + Math.floor((st.pc.lvl || 1) / 3) : 0); };
HO.secret = function (st) { var h = HO.get(st); if (!h) return 0; return HO.SITES[h.site].secret + HO.HIDDEN[HO.lvl(h, 'hidden')] + (h.workers.scout ? 1 : 0); };
HO.pay = function (h) { return Object.keys(h.workers).reduce(function (a, k) { return a + HO.WORKERS[k].pay; }, 0); };
HO.beds = function (h) { return HO.BEDS[HO.lvl(h, 'quarters')]; };
HO.maxWorkers = function (h) { return 2 + HO.built(h, 'quarters'); };
HO.stashCap = function (h) { return HO.STASH_CAP[HO.built(h, 'stash')] || 12; };
HO.log = function (st, s, ch) { var h = HO.get(st); if (!h) return; h.log.push({ d: st.day || 1, s: s }); if (h.log.length > 30) h.log.shift(); if (ch) ch.push('🏠 ' + s); };
HO.news = function (st, s) { var h = HO.get(st); if (!h) return; h.news.push({ t: st.turn || 0, s: s }); if (h.news.length > 6) h.news.shift(); };
HO.usedToday = function (st, k) { var h = HO.get(st); if (!h) return false; if (h.used.d !== (st.day || 1)) h.used = { d: st.day || 1 }; return !!h.used[k]; };
HO.use = function (st, k) { var h = HO.get(st); HO.usedToday(st, k); h.used[k] = 1; };
HO.hostile = function (st) {
  return (G.FW ? G.FW.IDS : []).filter(function (f) { if (G.FW.gone && G.FW.gone(st, f)) return false; var s = G.FW.status ? G.FW.status(st, f) : ''; return s === 'war' || ((st.rep || {})[f] || 0) <= -3; });
};

// ---------------------------------------------------------------- settling: where and for how much
HO.can = function (st) { if (!st || !st.pc) return 'нет героя'; if (st.ended) return 'история окончена'; if (st.combat) return 'идёт бой'; if (st.scene) return 'сначала закончи сцену'; if (st.pendingRoll) return 'сначала реши с броском'; return ''; };
HO.sitesHere = function (st) { var n = G.MAP.NODES[G.MAP.here(st)] || {}; return HO.SITE_ORDER.filter(function (k) { return HO.SITES[k].types.indexOf(n.type) >= 0; }); };
HO.found = function (st, site, name, o) {
  o = o || {}; var why = HO.can(st); if (why && !o.tag) return { ok: false, why: why };
  if (HO.get(st)) return { ok: false, why: 'убежище у тебя уже есть — «' + HO.get(st).name + '» (' + HO.place(HO.get(st)) + ')' };
  var S = HO.SITES[site]; if (!S) return { ok: false, why: 'не понял, что за место' };
  if (!o.gift && HO.sitesHere(st).indexOf(site) < 0) return { ok: false, why: S.short + ' здесь не найти — в этом месте подойдёт: ' + (HO.sitesHere(st).map(function (k) { return HO.SITES[k].short; }).join(', ') || 'ничего') };
  var c = st.pc, cost = o.gift ? 0 : S.cost; if ((c.gold || 0) < cost) return { ok: false, why: 'нужно ' + cost + ' зол. (у тебя ' + (c.gold || 0) + ')' };
  c.gold -= cost; name = clean(name, 40) || S.ru;
  var h = st.ho = { site: site, node: G.MAP.here(st), name: name, day: st.day || 1, last: st.day || 1, rooms: { bed: 1, stash: 1 }, stash: [], gold: 0, heat: S.secret <= 1 ? 2 : 1, workers: {}, home: [], dmg: {}, crop: { rations: 0, herbs: 0, potions: 0 }, used: { d: 0 }, tx: { lvl: 0, xp: 0 }, log: [], news: [], job: null, shrine: 'light', fight: null };
  if (S.perk) h.rooms[S.perk[0]] = Math.max(h.rooms[S.perk[0]] || 0, S.perk[1]);
  var ch = []; if (cost) ch.push('−' + cost + ' зол.');
  HO.log(st, (o.gift ? 'Получено убежище' : 'Основано убежище') + ' «' + name + '»: ' + S.ru.toLowerCase() + ', ' + HO.place(h) + '.', ch);
  if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: '🏠 Убежище «' + name + '» — ' + S.ru.toLowerCase() + ' (' + HO.place(h) + ').' });
  return { ok: true, h: h, ch: ch };
};

// ---------------------------------------------------------------- building and upgrading
HO.next = function (st, room) {
  var h = HO.get(st), R = HO.ROOMS[room]; if (!h || !R) return null; var L = HO.built(h, room); if (L >= 3) return null;
  var lv = HO.roomLv(h, room)[L], days = lv[2]; if (h.workers.builder && days > 0) days -= 1;
  return { room: room, lvl: L + 1, name: lv[0], cost: lv[1], days: days, fx: lv[3] };
};
HO.buildWhy = function (st, room, variant) {
  var h = HO.get(st); if (!h) return 'убежища нет'; var w = HO.can(st); if (w) return w; if (!HO.here(st)) return 'строить можно только на месте — убежище в «' + HO.place(h) + '»';
  if (h.fight) return 'у дверей налётчики — сначала разберись с ними';
  var nx = HO.next(st, room); if (!nx) return 'достроено до конца'; if (h.job) return 'уже идёт стройка: ' + HO.ROOMS[h.job.room].ru.toLowerCase() + ' (готово к дню ' + h.job.ready + ')';
  if (h.dmg[room]) return 'сначала почини';
  if (!HO.built(h, room) && !HO.ROOMS[room].base && HO.slotsUsed(h) >= HO.SITES[h.site].slots) return 'места больше нет: в «' + HO.SITES[h.site].short + '» помещается ' + HO.SITES[h.site].slots + ' построек';
  if ((st.pc.gold || 0) < nx.cost) return 'нужно ' + nx.cost + ' зол. (у тебя ' + (st.pc.gold || 0) + ')';
  return '';
};
HO.build = function (st, room, variant) {
  var why = HO.buildWhy(st, room, variant); if (why) return { ok: false, why: why };
  var h = HO.get(st); if (room === 'shrine' && !HO.built(h, room)) h.shrine = variant === 'dark' ? 'dark' : 'light';
  var nx = HO.next(st, room), ch = []; st.pc.gold -= nx.cost; ch.push('−' + nx.cost + ' зол.');
  if (!nx.days) { h.rooms[room] = nx.lvl; HO.done(st, room, nx.lvl, ch); }
  else { h.job = { room: room, lvl: nx.lvl, ready: (st.day || 1) + nx.days, cost: nx.cost }; HO.log(st, 'Стройка: ' + HO.ROOMS[room].ru.toLowerCase() + ' — ' + nx.name + ' (готово к дню ' + h.job.ready + ')', ch); }
  var town = /^(city|town)$/.test((G.MAP.NODES[h.node] || {}).type); h.heat = G.clamp(h.heat + (town ? 0.5 : 0.25), 0, 10);
  return { ok: true, ch: ch, now: !nx.days };
};
HO.done = function (st, room, lvl, ch) {
  var h = HO.get(st); h.rooms[room] = Math.max(h.rooms[room] || 0, lvl); var nm = HO.roomLv(h, room)[lvl - 1];
  HO.log(st, 'Готово: ' + HO.ROOMS[room].ru.toLowerCase() + ' — ' + nm[0] + ' (' + nm[3] + ')', ch); HO.news(st, 'достроено: ' + HO.ROOMS[room].ru.toLowerCase() + ' — ' + nm[0]);
};
HO.repairCost = function (st, room) { var h = HO.get(st), L = HO.built(h, room); if (!L) return 0; var sum = 0; for (var i = 0; i < L; i++) sum += HO.roomLv(h, room)[i][1]; return Math.max(10, Math.round(sum / 4)); };
HO.repair = function (st, room) {
  var h = HO.get(st); if (!h) return { ok: false, why: 'убежища нет' }; var w = HO.can(st); if (w) return { ok: false, why: w }; if (!HO.here(st)) return { ok: false, why: 'чинить можно только на месте' };
  if (!h.dmg[room]) return { ok: false, why: 'тут всё цело' }; var cost = HO.repairCost(st, room); if ((st.pc.gold || 0) < cost) return { ok: false, why: 'на починку нужно ' + cost + ' зол.' };
  st.pc.gold -= cost; delete h.dmg[room]; var ch = ['−' + cost + ' зол.']; HO.log(st, 'Починено: ' + HO.ROOMS[room].ru.toLowerCase(), ch); return { ok: true, ch: ch };
};
// the hero lends a hand on the building site: Atletics; success — a day sooner
HO.help = function (st) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; if (!h.job) return { ok: false, why: 'сейчас ничего не строится' };
  if (HO.usedToday(st, 'help')) return { ok: false, why: 'сегодня ты уже работал на стройке' };
  HO.use(st, 'help'); st.turn = (st.turn || 0) + 2; var c = st.pc, d = d20(), mod = E.skillMod ? E.skillMod(c, 'athletics') : E.abilMod(c, 'str'), tot = d + mod, ch = [], ok = tot >= 12;
  if (ok) { h.job.ready = Math.max(st.day || 1, h.job.ready - 1); ch.push('стройка на день ближе'); } if (G.SK) G.SK.practice(c, 'athletics', { dc: 12, success: ok, nat20: d === 20, nat1: d === 1 });
  HO.log(st, 'Герой работал на стройке (Атлетика ' + d + (mod >= 0 ? '+' : '') + mod + '=' + tot + ' против 12): ' + (ok ? 'дело пошло быстрее' : 'устал, но пользы мало'), ch);
  if (h.job.ready <= (st.day || 1)) { var j = h.job; h.job = null; HO.done(st, j.room, j.lvl, ch); }
  return { ok: true, ch: ch, d: d, tot: tot, win: ok };
};

// ---------------------------------------------------------------- what is done at home (only when there)
HO.act0 = function (st) { var h = HO.get(st); if (!h) return 'убежища нет'; var w = HO.can(st); if (w) return w; if (!HO.here(st)) return 'ты не в убежище — оно в «' + HO.place(h) + '»'; if (h.fight) return 'у дверей налётчики — сначала разберись с ними'; return ''; };
HO.restWait = function (st) { return Math.max(0, 4 - ((st.turn || 0) - (st.lastLongRest == null ? -99 : st.lastLongRest))); };
HO.meal = function (st, L, ch, free) { // food: temporary hit points and some healing (the hero and the companions with him)
  var c = st.pc, lv = c.lvl || 1, tmp = L >= 3 ? 8 + lv : L >= 2 ? 5 + lv : 3 + Math.ceil(lv / 2), heal = L >= 3 ? roll('2d8') : L >= 2 ? roll('1d8') : 0;
  if (heal) { var hb = c.hp; c.hp = Math.min(c.hpMax, c.hp + heal); if (c.hp > hb) ch.push('+' + (c.hp - hb) + ' хитов'); }
  if ((c.temp || 0) < tmp) { c.temp = tmp; ch.push('временные хиты ' + tmp); }
  if (G.PT) G.PT.list(st).forEach(function (m) { if (!m.down) m.hp = Math.min(m.max, m.hp + Math.ceil(m.max / 4)); });
  return tmp;
};
HO.rest = function (st) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var wait = HO.restWait(st); if (wait) return { ok: false, why: 'спать ещё рано — долгий отдых можно через ' + wait + ' ход.' };
  var ch = [], c = st.pc, v = { apply: [{ k: 'rest', kind: 'long' }], rejected: [], notes: null, actions: null, block: null };
  var got = G.P.apply(st, v) || [], ev = []; got.forEach(function (s) { (/^🏠/.test(s) ? ev : ch).push(s); });
  var B = HO.lvl(h, 'bed'), lv = c.lvl || 1;
  if (B >= 2) { var t = B >= 3 ? 2 * lv : lv; if ((c.temp || 0) < t) { c.temp = t; ch.push('выспался: временные хиты ' + t); } }
  if (B >= 3) ['exhausted', 'frightened', 'fear'].forEach(function (k) { if (E.delCond(c, k)) ch.push('снято: ' + G.R.CONDITIONS[k]); });
  if (h.workers.cook && HO.lvl(h, 'hearth')) { HO.meal(st, HO.lvl(h, 'hearth'), ch, true); ch.push(h.workers.cook.name + ' накормил' + (h.workers.cook.g === 'f' ? 'а' : '') + ' завтраком'); }
  h.home.forEach(function (x) { if (x.m) { x.m.hp = x.m.max; x.m.down = false; } });
  HO.log(st, 'Ночь в убежище: ' + ch.join(', '), null);
  HO.sync(st, ev); ev.forEach(function (s) { ch.push(s); });
  st.engineNote = ((st.engineNote || '') + ' Герой провёл ночь в своём убежище «' + h.name + '» (' + HO.SITES[h.site].ru.toLowerCase() + ') — движок уже учёл долгий отдых, [REST] не ставь; начни с утра в убежище.').trim();
  return { ok: true, ch: ch, fight: !!h.fight };
};
HO.cook = function (st) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var L = HO.lvl(h, 'hearth'); if (!L) return { ok: false, why: 'нужен очаг' };
  if (HO.usedToday(st, 'cook')) return { ok: false, why: 'сегодня ты уже готовил' };
  var c = st.pc, src = '';
  if (h.crop.rations >= 1) { h.crop.rations -= 1; src = 'с огорода'; } else if (E.findItem(c, 'rations')) { E.removeItem(c, 'rations', 1); src = 'паёк из сумки'; }
  else { var si = h.stash.filter(function (x) { return x.id === 'rations'; })[0]; if (si) { si.qty--; if (si.qty <= 0) h.stash.splice(h.stash.indexOf(si), 1); src = 'паёк из кладовой'; } }
  if (!src) return { ok: false, why: 'готовить не из чего: нужен паёк (в сумке, в кладовой или с огорода)' };
  HO.use(st, 'cook'); st.turn = (st.turn || 0) + 1; var ch = []; HO.meal(st, L, ch);
  HO.log(st, 'Ужин у очага (' + src + '): ' + ch.join(', '), null); return { ok: true, ch: ch };
};
HO.trainWhy = function (st, what) {
  var h = HO.get(st), w = HO.act0(st); if (w) return w; if (!HO.lvl(h, 'yard')) return 'нужен тренировочный двор'; if (HO.usedToday(st, 'train')) return 'сегодня ты уже тренировался';
  if (what !== 'xp' && HO.YARD_SK.indexOf(what) < 0) return 'этому на дворе не научишься';
  if (what === 'xp' && HO.xpLeft(st) <= 0) return 'на этом уровне двор больше ничему не научит — нужен настоящий бой';
  if (what !== 'xp' && G.SK && !G.SK.need(st.pc, what)) return 'в этом навыке практика уже на пределе';
  return '';
};
HO.span = function (c) { var L = c.lvl || 1; return Math.max(100, (G.R.XP[L] || G.R.XP[G.R.XP.length - 1]) - (G.R.XP[L - 1] || 0)); };
HO.xpLeft = function (st) { var h = HO.get(st), c = st.pc; if (!h || (c.lvl || 1) >= 20) return 0; if (h.tx.lvl !== c.lvl) h.tx = { lvl: c.lvl, xp: 0 }; return Math.max(0, Math.floor(HO.span(c) * HO.XP_CAP) - h.tx.xp); };
HO.practice = function (st, sk, n, who) {
  var c = st.pc, s = G.SK.ensure(c), need = G.SK.need(c, sk); if (!need) return 0; var b = s.prac[sk] || 0; s.prac[sk] = Math.min(need, b + n); var got = G.SK.settle(c); return { pts: s.prac[sk] - b, got: got };
};
HO.train = function (st, what) {
  var why = HO.trainWhy(st, what); if (why) return { ok: false, why: why };
  var h = HO.get(st), c = st.pc, L = HO.lvl(h, 'yard'), ch = []; HO.use(st, 'train'); st.turn = (st.turn || 0) + 2;
  if (what === 'xp') { var n = Math.max(1, Math.min(HO.xpLeft(st), Math.round(HO.span(c) * HO.XPP[L]))); h.tx.xp += n; ch.push('+' + n + ' опыта'); E.addXP(c, n).forEach(function (u) { ch.push(E.upLabel(u)); if (Array.isArray(st.journal)) st.journal.push({ t: 'lvl', s: 'Достигнут уровень ' + u.lvl + ': ' + u.feats.join('; ') }); }); HO.log(st, 'Тренировка с оружием: +' + n + ' опыта', null); }
  else { var r = HO.practice(st, what, HO.PRAC[L]); ch.push(G.R.SKILLS[what][0] + ': +' + r.pts + ' практики'); HO.log(st, 'Тренировка: ' + G.R.SKILLS[what][0] + ' (+' + r.pts + ' практики)', null); }
  return { ok: true, ch: ch };
};
HO.studyWhy = function (st, what) {
  var h = HO.get(st), w = HO.act0(st); if (w) return w; var L = HO.lvl(h, 'library'); if (!L) return 'нужен кабинет';
  if (what === 'research') { if (L < 2) return 'разузнавать можно, когда будет кабинет (2 ур.)'; if (HO.usedToday(st, 'research')) return 'сегодня ты уже разузнавал'; return ''; }
  if (HO.usedToday(st, 'study')) return 'сегодня ты уже учился'; if (HO.LIB_SK.indexOf(what) < 0) return 'этому книги не научат';
  if (G.SK && !G.SK.need(st.pc, what)) return 'в этом навыке практика уже на пределе';
  return '';
};
HO.study = function (st, what, quest) {
  var why = HO.studyWhy(st, what); if (why) return { ok: false, why: why };
  var h = HO.get(st), L = HO.lvl(h, 'library'), ch = [];
  if (what === 'research') {
    var qs = Object.keys(st.quests || {}).filter(function (k) { return st.quests[k].state === 'active'; }), q = quest && st.quests[quest] && st.quests[quest].state === 'active' ? quest : qs[0];
    HO.use(st, 'research'); st.turn = (st.turn || 0) + 2;
    var about = q ? '«' + st.quests[q].title + '»' : 'о делах в округе', deep = L >= 3;
    st.engineNote = ((st.engineNote || '') + ' Герой полдня просидел в кабинете своего убежища над записями и картами, разузнавая ' + (q ? 'о задании ' + about : about) + '. Дай ' + (deep ? 'одну ясную и полезную' : 'одну короткую') + ' правдивую подсказку, вытекающую из уже известного (имя, место, слабость, связь) — без новых тегов задания.').trim();
    HO.log(st, 'Разузнавал ' + (q ? 'о задании ' + about : about), null);
    return { ok: true, ch: ['записи и карты'], send: 'Сажусь в кабинете убежища над записями и картами — разузнаю ' + (q ? 'всё о задании ' + about : 'о делах в округе') + '.' };
  }
  HO.use(st, 'study'); st.turn = (st.turn || 0) + 2; var r = HO.practice(st, what, HO.PRAC[L]); ch.push(G.R.SKILLS[what][0] + ': +' + r.pts + ' практики');
  HO.log(st, 'Учёба: ' + G.R.SKILLS[what][0] + ' (+' + r.pts + ' практики)', null); return { ok: true, ch: ch };
};
HO.pray = function (st) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var L = HO.lvl(h, 'shrine'); if (!L) return { ok: false, why: 'нужен алтарь' };
  if (HO.usedToday(st, 'pray')) return { ok: false, why: h.shrine === 'dark' ? 'обряд сегодня уже проведён' : 'сегодня ты уже молился' };
  var c = st.pc, ch = [], DK = G.DK; HO.use(st, 'pray'); st.turn = (st.turn || 0) + 1;
  if (h.shrine === 'dark') {
    if (DK) { var hh = DK.hero(c); if (hh.gifts.length) { c.res.dk = DK.max(c); ch.push('☾ тёмные заряды: ' + c.res.dk); } else ch.push('☾ алтарь молчит: тёмных даров у тебя нет'); }
    if (L >= 2 && DK) DK.mine(st).forEach(function (sid) { var s = DK.sect(st, sid); if (s) { s.fav = Math.min(3, (s.fav || 0) + 1); ch.push('☾ ' + DK.SECTS[sid].name + ': расположение ' + G.sgn(s.fav)); } });
    if (L >= 3 && DK) { DK.ensure(st).bless = 1; ch.push('☾ сила крови: +1к4 к атакам в следующем бою'); }
    if (DK) DK.corrupt(st, 1, 'обряд у тёмного алтаря', ch);
    HO.log(st, 'Обряд у тёмного алтаря: ' + ch.join(', '), null); return { ok: true, ch: ch };
  }
  var n = [0, 1, 2, 4][L], heal = roll(['', '1d4', '1d8', '2d8'][L]);
  if (DK && DK.hero(c).corr) DK.corrupt(st, -n, 'молитва в убежище', ch);
  var hb = c.hp; c.hp = Math.min(c.hpMax, c.hp + heal); if (c.hp > hb) ch.push('+' + (c.hp - hb) + ' хитов');
  if (L >= 3) ['poisoned', 'frightened', 'fear', 'bane'].forEach(function (k) { if (E.delCond(c, k)) ch.push('снято: ' + G.R.CONDITIONS[k]); });
  if (!ch.length) ch.push('тишина и покой');
  HO.log(st, 'Молитва у алтаря: ' + ch.join(', '), null); return { ok: true, ch: ch };
};
// turn the altar: desecrate it (скверна +3) or consecrate it again (holy water)
HO.turnAltar = function (st) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; if (!HO.built(h, 'shrine')) return { ok: false, why: 'алтаря нет' }; var c = st.pc, ch = [];
  if (h.shrine === 'light') { h.shrine = 'dark'; if (G.DK) G.DK.corrupt(st, 3, 'осквернение алтаря', ch); HO.log(st, 'Алтарь осквернён: теперь это ' + HO.roomName(h, 'shrine'), ch); return { ok: true, ch: ch }; }
  if (!E.findItem(c, 'holy_water')) return { ok: false, why: 'чтобы освятить алтарь, нужна святая вода' };
  E.removeItem(c, 'holy_water', 1); h.shrine = 'light'; ch.push('святая вода истрачена'); HO.log(st, 'Алтарь освящён: теперь это ' + HO.roomName(h, 'shrine'), ch); return { ok: true, ch: ch };
};
HO.harvest = function (st) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; if (!HO.built(h, 'garden')) return { ok: false, why: 'огорода нет' };
  var c = st.pc, ch = [], got = 0; [['rations', 'rations'], ['herbs', 'herbs'], ['potions', 'healing_potion']].forEach(function (p) { var n = Math.floor(h.crop[p[0]] + 1e-9); if (n > 0 && I[p[1]]) { E.addItem(c, p[1], n, true); h.crop[p[0]] -= n; got += n; ch.push(I[p[1]].name + ' ×' + n); } });
  if (!got) return { ok: false, why: 'пока нечего собирать — урожай растёт со временем (дни идут с отдыхом и в пути)' };
  HO.log(st, 'Собран урожай: ' + ch.join(', '), null); return { ok: true, ch: ch };
};
// ---- the storeroom: things and gold (only at home)
HO.free = function (it) { return !!it && !!I[it.id] && !it.mname && !it.cr && !it.tr && !it.magic && !it.desc && !it.bonus && !it.rarity && !it.quest && (!it.name || it.name === I[it.id].name); }; // a plain stack: merges with the same
HO.put = function (st, idx, n) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var c = st.pc, it = c.inv[idx]; if (!it) return { ok: false, why: 'вещи нет' };
  if (it.eq) return { ok: false, why: 'сначала сними «' + G.N.itemName(it) + '»' }; if (it.quest) return { ok: false, why: '«' + G.N.itemName(it) + '» ждёт заказчик — держи при себе' };
  n = Math.max(1, Math.min(it.qty || 1, n || it.qty || 1)); var same = HO.free(it) ? h.stash.filter(function (x) { return x.id === it.id && HO.free(x); })[0] : null;
  if (!same && h.stash.length >= HO.stashCap(h)) return { ok: false, why: 'кладовая полна (' + HO.stashCap(h) + ' мест) — расширь её' };
  if (n >= (it.qty || 1)) { c.inv.splice(idx, 1); if (same) same.qty += n; else h.stash.push(it); }
  else { it.qty -= n; if (same) same.qty += n; else { var cp = JSON.parse(JSON.stringify(it)); cp.qty = n; cp.eq = false; h.stash.push(cp); } }
  return { ok: true, say: 'В кладовую: ' + G.N.itemName(it) + (n > 1 ? ' ×' + n : '') };
};
HO.take = function (st, sidx, n) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var it = h.stash[sidx]; if (!it) return { ok: false, why: 'вещи нет' }; var c = st.pc;
  n = Math.max(1, Math.min(it.qty || 1, n || it.qty || 1)); var same = HO.free(it) ? c.inv.filter(function (x) { return x.id === it.id && HO.free(x) && !x.eq; })[0] : null;
  if (n >= (it.qty || 1)) { h.stash.splice(sidx, 1); it.eq = false; if (same) same.qty += n; else c.inv.push(it); }
  else { it.qty -= n; if (same) same.qty += n; else { var cp = JSON.parse(JSON.stringify(it)); cp.qty = n; cp.eq = false; c.inv.push(cp); } }
  return { ok: true, say: 'Из кладовой: ' + G.N.itemName(it) + (n > 1 ? ' ×' + n : '') };
};
HO.gold = function (st, n) { // n > 0: into the treasury; n < 0: out of it
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var c = st.pc; n = Math.round(+n || 0); if (!n) return { ok: false, why: 'сколько?' };
  if (n > 0) { n = Math.min(n, c.gold || 0); if (!n) return { ok: false, why: 'у тебя нет золота' }; c.gold -= n; h.gold += n; return { ok: true, say: 'В казну убежища: ' + n + ' зол.' }; }
  n = Math.min(-n, h.gold); if (!n) return { ok: false, why: 'казна пуста' }; h.gold -= n; c.gold = (c.gold || 0) + n; return { ok: true, say: 'Из казны: ' + n + ' зол.' };
};
// ---- workers
HO.hire = function (st, k) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var W = HO.WORKERS[k]; if (!W) return { ok: false, why: 'нет такой работы' };
  if (h.workers[k]) return { ok: false, why: 'уже нанят' + (h.workers[k].g === 'f' ? 'а' : '') + ': ' + h.workers[k].name }; if (W.need && !HO.built(h, W.need)) return { ok: false, why: 'сначала нужна постройка: ' + HO.ROOMS[W.need].ru.toLowerCase() };
  if (Object.keys(h.workers).length >= HO.maxWorkers(h)) return { ok: false, why: 'работникам негде спать: больше ' + HO.maxWorkers(h) + ' не поместится (гостевые комнаты дают место)' };
  var need = (HO.pay(h) + W.pay) * 3; if (h.gold < need) return { ok: false, why: 'в казне убежища должно быть хотя бы ' + need + ' зол. — плата за три дня всем работникам' };
  var g = G.rng() < 0.5 ? 'f' : 'm', L = HO.NAMES[g], used = Object.keys(h.workers).map(function (x) { return h.workers[x].name; }), pool = L.filter(function (n) { return used.indexOf(n) < 0; }), nm = pool[Math.floor(G.rng() * pool.length)] || L[0];
  h.workers[k] = { name: nm, g: g, age: 20 + Math.floor(G.rng() * 36), since: st.day || 1, unpaid: 0 };
  h.heat = G.clamp(h.heat + 0.3, 0, 10); var ch = []; HO.log(st, 'Нанят' + (g === 'f' ? 'а' : '') + ': ' + nm + ' — ' + (g === 'f' ? W.fru : W.ru).toLowerCase() + ' (' + W.pay + ' зол. в день)', ch);
  return { ok: true, ch: ch, w: h.workers[k] };
};
HO.fire = function (st, k) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var x = h.workers[k]; if (!x) return { ok: false, why: 'никого нет' };
  delete h.workers[k]; var ch = []; HO.log(st, 'Рассчитан' + (x.g === 'f' ? 'а' : '') + ': ' + x.name, ch); return { ok: true, ch: ch };
};
// ---- who lives there: companions left at home, adult acquaintances
HO.adult = function (st, name) { var w = G.PT ? G.PT.who(st, name) : null; if (!w) return false; if (w.world) return !!w.adult; return !(w.age && w.age < 18) && !((st.minor || {})[name] && (st.minor[name].age || 0) && st.minor[name].age < 18); };
HO.dead = function (st, name) { return !!(G.DT && G.DT.find && G.DT.find(st, name)); };
HO.leaveHere = function (st, name) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; if (h.home.length >= HO.beds(h)) return { ok: false, why: HO.beds(h) ? 'свободных комнат нет' : 'жить здесь негде — нужны гостевые комнаты' };
  var m = G.PT && G.PT.leave(st, name, 'остался в убежище'); if (!m) return { ok: false, why: 'такого спутника нет' };
  h.home.push({ name: m.name, m: m, since: st.day || 1 }); var ch = []; HO.log(st, m.name + ' остаётся в убежище', ch);
  st.engineNote = ((st.engineNote || '') + ' ' + m.name + ' остался жить в убежище героя и больше не идёт с ним (движок уже учёл; [COMPANION] не ставь).').trim(); return { ok: true, ch: ch };
};
// who lives there, by a full or short name («Марта» finds «Марта Беззубая»); comp: true — a companion left at home, false — a resident
HO.homeFind = function (h, name, comp) {
  var a = G.NP.alias(String(name || '')); if (!a) return null; var pool = h.home.filter(function (y) { return comp ? !!y.m : !y.m; });
  return pool.filter(function (y) { return y.name === name || G.NP.alias(y.name) === a || (y.m && (y.m.alias === a || y.m.world === name)); })[0] ||
    pool.filter(function (y) { var b = G.NP.alias(y.name); return a.length >= 3 && (b.indexOf(a + ' ') === 0 || b.indexOf(' ' + a) >= 0); })[0] || null;
};
HO.callBack = function (st, name) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var x = HO.homeFind(h, name, true); if (!x) return { ok: false, why: 'такого спутника здесь нет' };
  if (HO.dead(st, x.name)) { h.home.splice(h.home.indexOf(x), 1); return { ok: false, why: x.name + ' мёртв' }; }
  if (G.PT.list(st).length >= G.PT.MAX) return { ok: false, why: 'с тобой уже двое спутников' };
  h.home.splice(h.home.indexOf(x), 1); x.m.since = st.turn || 0; G.PT.list(st).push(x.m); G.PT.calc(st, x.m); var ch = []; HO.log(st, x.name + ' снова идёт с героем', ch);
  st.engineNote = ((st.engineNote || '') + ' ' + x.name + ' снова идёт с героем из убежища (движок уже учёл; [COMPANION] не ставь).').trim(); return { ok: true, ch: ch };
};
HO.settle = function (st, name, o) {
  o = o || {}; var h = HO.get(st); if (!h) return { ok: false, why: 'убежища нет' }; if (!o.tag) { var w = HO.act0(st); if (w) return { ok: false, why: w }; }
  name = clean(name, 40).replace(/["«»]/g, ''); if (name.length < 2) return { ok: false, why: 'кого?' };
  if (h.home.some(function (y) { return G.NP.alias(y.name) === G.NP.alias(name); })) return { ok: false, why: name + ' уже живёт здесь' };
  if (h.home.length >= HO.beds(h)) return { ok: false, why: HO.beds(h) ? 'свободных комнат нет' : 'жить здесь негде — нужны гостевые комнаты' };
  if (!HO.adult(st, name)) return { ok: false, why: 'жить в убежище может только взрослый' }; if (HO.dead(st, name)) return { ok: false, why: name + ' мёртв' };
  if (G.PT && G.PT.find(st, name)) return { ok: false, why: name + ' идёт с тобой спутником — оставь в убежище через список спутников' };
  h.home.push({ name: name, since: st.day || 1 }); h.heat = G.clamp(h.heat + 0.5, 0, 10); var ch = []; HO.log(st, name + ' теперь живёт в убежище', ch);
  if (!o.tag) st.engineNote = ((st.engineNote || '') + ' ' + name + ' по согласию переехал(а) жить в убежище героя «' + h.name + '» (движок уже учёл).').trim();
  return { ok: true, ch: ch, send: o.tag ? '' : 'Предлагаю ' + name + ' перебраться жить ко мне в убежище «' + h.name + '».' };
};
HO.evict = function (st, name, o) {
  o = o || {}; var h = HO.get(st); if (!h) return { ok: false, why: 'убежища нет' }; var x = HO.homeFind(h, name, false); if (!x) return { ok: false, why: 'такого жильца нет' };
  h.home.splice(h.home.indexOf(x), 1); var ch = []; HO.log(st, x.name + ' больше не живёт в убежище', ch); return { ok: true, ch: ch };
};
// guests: who can be asked (adult, alive acquaintances, not already companions)
HO.guests = function (st) { return G.NP.known(st).filter(function (e) { return e && e.name && HO.adult(st, e.name) && !HO.dead(st, e.name) && !(G.PT && G.PT.find(st, e.name)) && (!st.pc || G.NP.alias(st.pc.name) !== e.alias); }).slice(0, 30); };
HO.invite = function (st, name) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; name = clean(name, 40); if (!HO.guests(st).some(function (e) { return e.name === name; })) return { ok: false, why: 'позвать можно только живого взрослого знакомого' };
  h.heat = G.clamp(h.heat + 0.5, 0, 10); HO.log(st, 'В гости позван' + ': ' + name, null);
  st.engineNote = ((st.engineNote || '') + ' Герой позвал ' + name + ' к себе в убежище «' + h.name + '» (' + HO.SITES[h.site].ru.toLowerCase() + '). Сыграй визит: придёт ли, с чем, о чём заговорит; убежище описывай по списку построек из контекста.').trim();
  return { ok: true, ch: [], send: 'Зову ' + name + ' к себе в убежище «' + h.name + '» — посидеть и поговорить.' };
};
HO.feastCost = function (st) { return 15 + 5 * (st.pc.lvl || 1); };
HO.feast = function (st, names) {
  var h = HO.get(st), w = HO.act0(st); if (w) return { ok: false, why: w }; var L = HO.lvl(h, 'hearth'); if (L < 2) return { ok: false, why: 'для пира нужна кухня (очаг 2 ур.)' };
  if (h.feastDay && (st.day || 1) - h.feastDay < 7) return { ok: false, why: 'пир был недавно — следующий не раньше дня ' + (h.feastDay + 7) };
  var ok = HO.guests(st).map(function (e) { return e.name; }); names = (names || []).map(function (n) { return clean(n, 40); }).filter(function (n, i, a) { return ok.indexOf(n) >= 0 && a.indexOf(n) === i; }).slice(0, 3);
  if (!names.length) return { ok: false, why: 'позови хотя бы одного знакомого (до трёх)' };
  var cost = HO.feastCost(st), c = st.pc, ch = []; if ((c.gold || 0) + h.gold < cost) return { ok: false, why: 'на пир нужно ' + cost + ' зол.' };
  var fromT = Math.min(h.gold, cost); h.gold -= fromT; c.gold -= cost - fromT; ch.push('−' + cost + ' зол.' + (fromT ? ' (казна ' + fromT + ')' : ''));
  names.forEach(function (n) { var id = G.P.npc ? G.P.npc(n) : null; if (id && G.W.npcs[id]) { st.npcRel[id] = G.clamp((st.npcRel[id] || 0) + 1, -10, 10); if (st.met) st.met[id] = 1; ch.push(G.W.npcs[id].name + ': отношение лучше'); } else if (st.minor && st.minor[n]) { st.minor[n].rel = G.clamp((st.minor[n].rel || 0) + 1, -10, 10); ch.push(n + ': отношение лучше'); } });
  h.feastDay = st.day || 1; h.heat = G.clamp(h.heat + 1, 0, 10); HO.meal(st, L, ch);
  HO.log(st, 'Пир в убежище: ' + names.join(', '), null);
  st.engineNote = ((st.engineNote || '') + ' Герой устроил пир в своём убежище «' + h.name + '» для: ' + names.join(', ') + '. Движок уже учёл: отношения с ними стали лучше, еда съедена — теги [NPC]/[REL] за пир не ставь. Сыграй застолье: тосты, разговоры, чья-то тайна.').trim();
  return { ok: true, ch: ch, send: 'Устраиваю пир в убежище «' + h.name + '» и зову: ' + names.join(', ') + '.' };
};
HO.rename = function (st, name) { var h = HO.get(st); if (!h) return { ok: false, why: 'убежища нет' }; name = clean(name, 40); if (name.length < 2) return { ok: false, why: 'назови хоть как-нибудь' }; h.name = name; return { ok: true }; };
HO.abandon = function (st) {
  var h = HO.get(st); if (!h) return { ok: false, why: 'убежища нет' }; var w = HO.can(st); if (w) return { ok: false, why: w };
  if (!HO.here(st) && (h.stash.length || h.gold || h.home.some(function (x) { return x.m; }))) return { ok: false, why: 'в убежище остались вещи, золото или спутники — сначала забери их (на месте)' };
  if (HO.here(st)) { h.stash.forEach(function (it) { it.eq = false; st.pc.inv.push(it); }); st.pc.gold = (st.pc.gold || 0) + h.gold; h.home.forEach(function (x) { if (x.m && G.PT.list(st).length < G.PT.MAX) G.PT.list(st).push(x.m); }); }
  if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: '🏠 Убежище «' + h.name + '» брошено.' });
  st.ho = null; st.engineNote = ((st.engineNote || '') + ' Герой бросил своё убежище «' + h.name + '» — его больше нет.').trim(); return { ok: true };
};

// ---------------------------------------------------------------- the days: wages, harvest, building, rumours, raids
HO.sync = function (st, ch) {
  var h = HO.get(st); if (!h) return; ch = ch || []; var day = st.day || 1; if (h.last >= day) return; var from = h.last + 1; if (day - from > 30) from = day - 30;
  for (var d = from; d <= day; d++) { HO.dayPass(st, d, d === day, ch); if (!HO.get(st)) return; }
  h.last = day;
};
HO.dayPass = function (st, d, lastDay, ch) {
  var h = HO.get(st);
  // building
  if (h.job && d >= h.job.ready) { var j = h.job; h.job = null; HO.done(st, j.room, j.lvl, ch); }
  // wages
  var pay = HO.pay(h);
  if (pay) { if (h.gold >= pay) { h.gold -= pay; Object.keys(h.workers).forEach(function (k) { h.workers[k].unpaid = 0; }); }
    else Object.keys(h.workers).forEach(function (k) { var x = h.workers[k]; x.unpaid++; if (x.unpaid >= 2) { delete h.workers[k]; HO.log(st, x.name + ' ушл' + (x.g === 'f' ? 'а' : '') + ': два дня без платы', ch); HO.news(st, 'ушёл неоплаченный работник: ' + x.name); } }); }
  // a builder mends a damaged room
  if (h.workers.builder) { var dk = Object.keys(h.dmg)[0]; if (dk) { delete h.dmg[dk]; HO.log(st, h.workers.builder.name + ' починил' + (h.workers.builder.g === 'f' ? 'а' : '') + ': ' + HO.ROOMS[dk].ru.toLowerCase(), ch); } }
  // harvest
  var gL = HO.lvl(h, 'garden'); if (gL) { var k = h.workers.herbalist ? 2 : 1, r = gL >= 2 ? 1 : 0.5; h.crop.rations = Math.min(10, h.crop.rations + r * k); h.crop.herbs = Math.min(10, h.crop.herbs + r * k); if (gL >= 3) h.crop.potions = Math.min(6, h.crop.potions + k / 3); }
  // companions at home are on their feet with guest rooms of level 2
  if (HO.lvl(h, 'quarters') >= 2) h.home.forEach(function (x) { if (x.m) { x.m.hp = x.m.max; x.m.down = false; } });
  // rumours
  if (h.workers.scout && (d - (h.workers.scout.since || 0)) % 3 === 0) HO.news(st, 'осведомитель ' + h.workers.scout.name + ' принёс слух — придумай короткий правдивый слух о делах в округе или о взятом задании');
  // how known the place is: it fades unless people come and go
  var base = Object.keys(h.workers).length * 0.3 + h.home.length * 0.3; h.heat = Math.max(Math.min(base, 10), h.heat - 0.25 * (1 + HO.lvl(h, 'hidden')));
  // raids
  if (!h.fight) { var p = HO.raidChance(st); if (G.rng() < p) HO.raid(st, null, lastDay && !HO._road && HO.here(st), ch); }
};
HO.raidChance = function (st) {
  var h = HO.get(st); if (!h) return 0; var n = G.MAP.NODES[h.node] || {}, threat = Math.min(3, HO.hostile(st).length), dg = n.danger || 1;
  return G.clamp(0.01 * dg + 0.015 * h.heat + 0.04 * threat - 0.012 * HO.secret(st), dg >= 2 ? 0.005 : 0, 0.3);
};
HO.raiders = function (st, by) {
  var lvl = st.pc.lvl || 1, budget = G.P.xpBudget(lvl) * 0.8, pool = (HO.RAIDERS[by] || HO.RAIDERS.marauders).filter(function (k) { return G.R.MONSTERS[k]; });
  var fit = pool.filter(function (k) { return G.R.MONSTERS[k].xp <= budget; }); if (!fit.length) fit = [pool.sort(function (a, b) { return G.R.MONSTERS[a].xp - G.R.MONSTERS[b].xp; })[0]];
  var k = fit[Math.floor(G.rng() * fit.length)], max = G.clamp(Math.floor(budget / Math.max(1, G.R.MONSTERS[k].xp)), 1, 4), n = 1 + Math.floor(G.rng() * max), out = [];
  for (var i = 0; i < n; i++) out.push(k); return out;
};
HO.byName = function (by) { return HO.ENEMY_RU[by] || ('«' + (G.FW && G.FW.name ? G.FW.name(by) : by) + '»'); };
HO.raid = function (st, by, present, ch) {
  var h = HO.get(st); if (!h) return null; ch = ch || [];
  if (!by) { var hs = HO.hostile(st); by = hs.length && G.rng() < 0.75 ? hs[Math.floor(G.rng() * hs.length)] : ((G.MAP.NODES[h.node] || {}).type === 'wilds' && G.rng() < 0.5 ? 'beasts' : 'marauders'); }
  var keys = HO.raiders(st, by), who = HO.byName(by);
  if (present) { h.fight = { by: by, keys: keys, day: st.day || 1, started: 0 }; HO.log(st, 'Ночью к убежищу пришли враги: ' + who + (h.workers.guard ? ' — ' + h.workers.guard.name + ' поднял' + (h.workers.guard.g === 'f' ? 'а' : '') + ' тревогу' : ''), ch); return { fight: true, by: by, keys: keys }; }
  var threat = Math.min(3, HO.hostile(st).length), dc = 8 + Math.floor((st.pc.lvl || 1) / 2) + 2 * threat + ((G.MAP.NODES[h.node] || {}).danger || 1), d = d20(), tot = d + HO.def(st, false), won = tot >= dc;
  if (won) { h.heat = G.clamp(h.heat + 1, 0, 10); HO.log(st, 'Налёт: ' + who + ' — отбились (защита ' + d + '+' + HO.def(st, false) + '=' + tot + ' против ' + dc + ')', ch); HO.news(st, 'на убежище напали ' + who + ', защитники отбились'); return { won: true, by: by }; }
  return HO.loss(st, by, 'защита ' + d + '+' + HO.def(st, false) + '=' + tot + ' против ' + dc, ch);
};
HO.loss = function (st, by, how, ch) {
  var h = HO.get(st), who = HO.byName(by), lost = [];
  if (HO.lvl(h, 'hidden') < 3 && h.gold) { var g = Math.ceil(h.gold * 0.3); h.gold -= g; lost.push(g + ' зол. из казны'); }
  if (HO.lvl(h, 'stash') < 3 && h.stash.length) { for (var i = 0; i < 2 && h.stash.length; i++) { var j = Math.floor(G.rng() * h.stash.length), it = h.stash[j]; lost.push(G.N.itemName(it) + ((it.qty || 1) > 1 ? ' ×' + it.qty : '')); h.stash.splice(j, 1); } }
  var rs = Object.keys(h.rooms).filter(function (k) { return !HO.ROOMS[k].base && !h.dmg[k]; }); if (rs.length) { var rk = rs[Math.floor(G.rng() * rs.length)]; h.dmg[rk] = 1; lost.push('разгромлено: ' + HO.ROOMS[rk].ru.toLowerCase()); }
  h.heat = Math.max(0, h.heat - 2);
  HO.log(st, 'Налёт: ' + who + ' — убежище разграблено' + (how ? ' (' + how + ')' : '') + (lost.length ? ': ' + lost.join(', ') : ''), ch); HO.news(st, 'на убежище напали ' + who + ' и разграбили его' + (lost.length ? ': ' + lost.join(', ') : ''));
  return { won: false, by: by, lost: lost };
};
// a pending raid that never came to blows (the hero left, or no fight started): the defences decide
HO.settleFight = function (st, present, ch) {
  var h = HO.get(st); if (!h || !h.fight) return null; var f = h.fight; h.fight = null; ch = ch || [];
  var threat = Math.min(3, HO.hostile(st).length), dc = 8 + Math.floor((st.pc.lvl || 1) / 2) + 2 * threat + ((G.MAP.NODES[h.node] || {}).danger || 1), df = HO.def(st, present), d = d20(), tot = d + df;
  if (tot >= dc) { h.heat = G.clamp(h.heat + 1, 0, 10); HO.log(st, 'Налёт: ' + HO.byName(f.by) + ' — отбились (защита ' + d + '+' + df + '=' + tot + ' против ' + dc + ')', ch); return { won: true }; }
  return HO.loss(st, f.by, 'защита ' + d + '+' + df + '=' + tot + ' против ' + dc, ch);
};
if (G.TV && G.TV.go) { var _go = G.TV.go; G.TV.go = function (st) {
  var h = HO.get(st); if (h && h.fight && !h.fight.started && !G.TV.can(st)) { try { HO.settleFight(st, false); } catch (e) { if (G.DEBUG) throw e; } } // the hero walks away: the defences hold or not
  HO._road = true; try { return _go.apply(this, arguments); } finally { HO._road = false; }
}; }
// a raid with the hero at home: the next turn starts the fight (like an ambush on the road)
var _tick = G.DM.tick; G.DM.tick = function (st) {
  var r = _tick.apply(this, arguments);
  try { var h = HO.fix(st); if (h) { HO.sync(st); if (h.fight && h.fight.started && !st.combat && (st.turn || 0) - h.fight.started >= 2) HO.settleFight(st, true);
    if (h.fight && !h.fight.started && !st.combat && !HO._road && HO.here(st)) { h.fight.started = st.turn || 1; st.travelEnc = h.fight.keys.slice();
    st.history.push({ role: 'user', content: '[ДВИЖОК] На убежище героя «' + h.name + '» напали: ' + HO.byName(h.fight.by) + ' (' + G.TV.encName(h.fight.keys) + ') ломятся в двери. Коротко опиши, как герой встречает их у входа, и начни бой тегом [COMBAT enemies=' + G.TV.encTag(h.fight.keys) + '].' }); } } } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
if (G.C && G.C.finish) { var _cf = G.C.finish; G.C.finish = function (st) {
  var cb = st && st.combat, h = HO.get(st), res = _cf.apply(this, arguments);
  try { if (h && h.fight && h.fight.started && cb) { var won = cb.result === 'victory' || cb.result === 'routed' || cb.result === 'talked', f = h.fight; h.fight = null;
    if (won) { h.heat = G.clamp(h.heat + 1, 0, 10); HO.log(st, 'Налёт: ' + HO.byName(f.by) + ' — герой отбил убежище сам'); }
    else HO.loss(st, f.by, 'герой не удержал вход'); } } catch (e) { if (G.DEBUG) throw e; }
  return res;
}; }

// ---------------------------------------------------------------- crafting at home: a bonus to the roll, more works a day, every tool
if (G.CF) {
  var CF = G.CF, _plan = CF.plan; CF.plan = function (st, spec) {
    var p = _plan.apply(this, arguments); try { var h = HO.get(st), L = h && HO.here(st) ? HO.lvl(h, 'workshop') : 0; if (L) { p.ws = HO.WS[L]; p.mod += p.ws; if (L >= 3 && !p.kit) { p.kit = 2; p.mod += 2; } } } catch (e) {} return p;
  };
  CF.perDay = function (st) { var h = HO.get(st); return CF.PER_DAY + (h && HO.here(st) && HO.lvl(h, 'workshop') >= 2 ? 1 : 0); };
  var _chk = CF.check; CF.check = function (st, spec) {
    var r = _chk.apply(this, arguments); try { if (r && /работы — руки/.test(r)) { var lim = CF.perDay(st); if (CF.day(st).n < lim) { var save = CF.PER_DAY; CF.PER_DAY = 99; try { r = _chk.apply(this, arguments); } finally { CF.PER_DAY = save; } } else r = 'сегодня уже ' + lim + ' работы — руки не держат инструмент, отдохни до завтра'; } } catch (e) {} return r;
  };
}

// ---------------------------------------------------------------- the master: [HIDEOUT], what it sees
G.P.TAGS.HIDEOUT = 'HIDEOUT'; G.P.TAGS['УБЕЖИЩЕ'] = 'HIDEOUT'; G.P.TAGS['ЛОГОВО'] = 'HIDEOUT'; G.P._tn = null;
HO.siteKey = function (s) { s = lc(s).trim(); if (HO.SITES[s]) return s; var k = ''; HO.SITE_ORDER.some(function (x) { var S = HO.SITES[x]; if (s && (lc(S.short).indexOf(s.slice(0, 4)) === 0 || s.indexOf(lc(S.short).slice(0, 4)) >= 0)) { k = x; return true; } return false; }); return k || (/(дом|изб)/.test(s) ? 'house' : /(погреб|подвал)/.test(s) ? 'cellar' : /(храм|церк)/.test(s) ? 'chapel' : /(хижин|избушк|сторожк)/.test(s) ? 'hut' : /(грот|нор)/.test(s) ? 'cave' : /(форт|крепост|замок)/.test(s) ? 'tower' : ''); };
HO.validate = function (st, tags, out) {
  var one = {};
  tags.forEach(function (t) {
    if (t.tag !== 'HIDEOUT') return; var a = t.args || { _pos: [] }, pos = (a._pos || []).filter(function (x) { return !/=/.test(x); }), op = lc(a.op || a.действие || pos[0] || '').trim();
    op = /^(build|строй|постро|основ)/.test(op) ? 'build' : /^(give|дар|подар|награ|получ)/.test(op) ? 'give' : /^(raid|налет|напад|штурм)/.test(op) ? 'raid' : /^(heat|слух|извест)/.test(op) ? 'heat' : /^(guest|посел|жиль|засел)/.test(op) ? 'guest' : /^(leave|выеха|высел|съеха)/.test(op) ? 'leave' : '';
    if (!op) { out.rejected.push('HIDEOUT: op=<build|give|raid|heat|guest|leave>'); return; }
    if (one[op]) { out.rejected.push('HIDEOUT: одно ' + op + ' за ход'); return; } one[op] = 1;
    var h = HO.get(st), e = { k: 'hideout', op: op };
    if (op === 'build' || op === 'give') { if (h) { out.rejected.push('HIDEOUT: убежище у героя уже есть («' + h.name + '») — новое не нужно'); return; } e.site = HO.siteKey(a.site || a.место || a.type || pos[1] || ''); e.name = clean(String(a.name || a.название || '').replace(/^["«']+|["»']+$/g, ''), 40);
      if (op === 'give' && st.hoGiven) { out.rejected.push('HIDEOUT: убежище в награду уже давали'); return; }
      if (!e.site) e.site = op === 'give' ? 'house' : (HO.sitesHere(st)[0] || ''); if (!e.site) { out.rejected.push('HIDEOUT: здесь негде обосноваться'); return; } }
    else { if (!h) { out.rejected.push('HIDEOUT: у героя нет убежища'); return; }
      if (op === 'raid') { e.by = lc(a.by || a.кто || a.faction || pos[1] || '').trim(); if (G.FW && G.FW.resolve) e.by = G.FW.resolve(e.by) || (HO.RAIDERS[e.by] ? e.by : 'marauders'); if (h.fight) { out.rejected.push('HIDEOUT: налёт уже идёт'); return; } }
      if (op === 'heat') e.n = G.clamp(G.P.int(a.n || a.d || pos[1], 1), -3, 3);
      if (op === 'guest' || op === 'leave') { e.name = clean(String(a.name || a.who || a.имя || pos[1] || '').replace(/["«»]/g, ''), 40); if (e.name.length < 2) { out.rejected.push('HIDEOUT: кто (name="…")?'); return; } } }
    out.apply.push(e);
  });
};
HO.applyOne = function (st, e, ch, rej) {
  var r;
  if (e.op === 'build' || e.op === 'give') { r = HO.found(st, e.site, e.name, { tag: true, gift: e.op === 'give' }); if (!r.ok) { rej.push('HIDEOUT: ' + r.why); return; } if (e.op === 'give') st.hoGiven = 1; r.ch.forEach(function (s) { ch.push(s); }); return; }
  var h = HO.get(st); if (!h) return;
  if (e.op === 'raid') { HO.raid(st, e.by, HO.here(st), ch); return; } // at home: the fight starts with the next turn
  if (e.op === 'heat') { h.heat = G.clamp(h.heat + e.n, 0, 10); return; }
  if (e.op === 'guest') { r = HO.settle(st, e.name, { tag: true }); if (!r.ok) rej.push('HIDEOUT: ' + r.why); else r.ch.forEach(function (s) { ch.push(s); }); return; }
  if (e.op === 'leave') { r = HO.evict(st, e.name, { tag: true }); if (!r.ok) rej.push('HIDEOUT: ' + r.why); else r.ch.forEach(function (s) { ch.push(s); }); }
};
var _val = G.P.validate; G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { if (st && st.pc && out) HO.validate(st, tags || [], out); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _apply = G.P.apply; G.P.apply = function (st, v) {
  var ch = _apply.apply(this, arguments);
  try { var rej = (v && v.rejected) || []; ((v && v.apply) || []).forEach(function (e) { if (e && e.k === 'hideout') HO.applyOne(st, e, ch, rej); }); if (HO.get(st)) { HO.fix(st); HO.sync(st, ch); } } catch (x) { if (G.DEBUG) throw x; }
  return ch;
};
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.ho) HO.fix(r); } catch (e) { if (G.DEBUG) throw e; } return r; };

HO.block = function (st) {
  var h = HO.get(st); if (!h) return ''; HO.fix(st); var S = HO.SITES[h.site], here = HO.here(st), dd = HO.days(st);
  var rooms = HO.ROOM_ORDER.filter(function (k) { return HO.built(h, k); }).map(function (k) { return HO.ROOMS[k].ru + ' ' + HO.built(h, k) + ' (' + HO.roomName(h, k) + (h.dmg[k] ? ', РАЗГРОМЛЕНО' : '') + ')'; });
  var L = ['УБЕЖИЩЕ ГЕРОЯ (истина движка; строит и улучшает его игрок на своём экране «🏠 Убежище»): «' + h.name + '» — ' + S.ru.toLowerCase() + ', ' + HO.place(h) + (here ? ' (герой сейчас в этой местности)' : ' (герой далеко: ' + (dd ? dd + ' дн. пути' : 'в другом месте') + ')') + '.',
    'Постройки: ' + rooms.join('; ') + (h.shrine === 'dark' && HO.built(h, 'shrine') ? ' — алтарь тёмный' : '') + '.' + (h.job ? ' Строится: ' + HO.ROOMS[h.job.room].ru.toLowerCase() + ' ' + h.job.lvl + ' (готово к дню ' + h.job.ready + ').' : ''),
    'Работники: ' + (Object.keys(h.workers).map(function (k) { var x = h.workers[k]; return x.name + ' — ' + (x.g === 'f' ? HO.WORKERS[k].fru : HO.WORKERS[k].ru).toLowerCase() + ', ' + x.age + ' л'; }).join('; ') || 'нет') + '. Живут: ' + (h.home.map(function (x) { return x.name + (x.m ? ' (спутник, оставлен дома)' : ''); }).join(', ') || 'никто') + '.',
    'Казна ' + h.gold + ' зол., в кладовой ' + h.stash.length + ' вещ.; защита ' + HO.def(st, false) + ', скрытность ' + HO.secret(st) + ', известность ' + Math.round(h.heat) + '/10.' + (h.fight ? ' СЕЙЧАС у дверей налётчики: ' + HO.byName(h.fight.by) + '.' : '')];
  var fresh = h.news.filter(function (n) { return (st.turn || 0) - n.t <= 1; }).map(function (n) { return n.s; }); if (fresh.length) L.push('СВЕЖЕЕ ИЗ УБЕЖИЩА (вплети, если уместно): ' + fresh.join('; ') + '.');
  return G.PR.cut(L.join('\n'), 1400);
};
HO.lite = function (st) { var h = HO.get(st); if (!h) return ''; return G.PR.cut('УБЕЖИЩЕ: «' + h.name + '» — ' + HO.SITES[h.site].short + ', ' + HO.place(h) + '; постройки: ' + HO.ROOM_ORDER.filter(function (k) { return HO.built(h, k); }).map(function (k) { return HO.ROOMS[k].ru.toLowerCase() + ' ' + HO.built(h, k); }).join(', ') + '.', 400); };
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = HO.block(st); if (b) { var at = s.indexOf('СОСТОЯНИЕ (истина движка)'); s = at >= 0 ? s.slice(0, at) + b + '\n\n' + s.slice(at) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
var _state = G.PR.state; G.PR.state = function (st) { var s = _state.apply(this, arguments); try { var h = HO.get(st); if (h) { var o = JSON.parse(s); o.убежище = '«' + h.name + '», ' + HO.SITES[h.site].short + ', ' + HO.place(h) + (HO.here(st) ? ' (герой здесь)' : ''); s = JSON.stringify(o); } } catch (e) {} return s; };
HO.DOC = 'УБЕЖИЩЕ: у героя может быть одно своё убежище (движок ведёт постройки, кладовую, работников, урожай и налёты; строит и улучшает его игрок на экране «🏠 Убежище» — сам постройки не выдумывай и не меняй, описывай по списку из контекста). [HIDEOUT op=build site=<cellar|house|chapel|mill|hut|cave|tower> name="Название"] — только если герой в сцене сам решил обосноваться здесь (движок возьмёт плату и проверит, есть ли тут такое место); [HIDEOUT op=give site=<…> name=".."] — убежище в награду (ключ от дома, брошенная башня от лорда), один раз за игру; [HIDEOUT op=raid by=<фракция>] — враги в сюжете нашли убежище и напали; [HIDEOUT op=heat n=1] — о нём узнали лишние люди (n=-1 — следы заметены); [HIDEOUT op=guest name="Имя"] — взрослый знакомый по согласию переехал жить в убежище; [HIDEOUT op=leave name="Имя"] — съехал.';
HO.LITE = 'УБЕЖИЩЕ: [HIDEOUT op=<build|give|raid|heat|guest|leave> site=<cellar|house|chapel|mill|hut|cave|tower> name=".."]; постройки ведёт движок и игрок.';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + HO.DOC;
var _lite = G.PR.buildLite; G.PR.buildLite = function (st) { var msgs = _lite.apply(this, arguments); try { if (msgs.length) { var b = HO.lite(st); msgs[0] = { role: 'system', content: msgs[0].content + '\n' + HO.LITE + (b ? '\n' + b : '') }; msgs = G.PR.merge(G.PR.fit(msgs, 15200)); } } catch (e) { if (G.DEBUG) throw e; } return msgs; };
})();
