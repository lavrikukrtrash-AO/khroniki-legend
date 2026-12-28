// a8zzzzzzzzzzzzzzzzzzzzzzzzz_bg (v0.9.9): a background the player writes, and the new built-in ones wired into the story.
// - c.bg === 'custom', c.bgx = { name, origin, story, feature, tie, goal, secret, skills[2], kit, from }.
// - A built-in background can be the start: the editor fills in its story, feature, tie and goal, and the player changes them.
// - In play, the story fields can be edited from the hero sheet (skills and starting kit stay as they were). The master is told.
// - The master's context gets one line «ПРЕДЫСТОРИЯ ГЕРОЯ» (the secret is the master's only: NPCs do not know it).
// - The personal story thread, the opening line and the encyclopedia know the new and the custom backgrounds.
(function () {
var R = G.R, B = R.BACKGROUNDS;
var BG = G.BG = {};
BG.LIM = { name: 40, origin: 80, story: 1200, feature: 240, tie: 120, goal: 200, secret: 240 };
BG.FIELDS = ['name', 'origin', 'story', 'feature', 'tie', 'goal', 'secret'];
BG.LABEL = { name: 'Название', origin: 'Откуда родом', story: 'Прошлое', feature: 'Особенность', tie: 'Кто дорог или кому должен', goal: 'Цель', secret: 'Тайна' };
// starting kits for a background of one's own (two keepsakes or tools each; gold differs)
BG.KITS = {
  road: { name: 'Дорожный', gear: ['rations', 'torch'], gold: 12 },
  thief: { name: 'Воровской', gear: ['crowbar', 'dark_cloak'], gold: 10 },
  healer: { name: 'Лекарский', gear: ['healers_kit', 'herbs'], gold: 8 },
  book: { name: 'Книжный', gear: ['ink_quill', 'letter_seal'], gold: 10 },
  faith: { name: 'Святой', gear: ['holy_symbol', 'prayer_book'], gold: 8 },
  hunt: { name: 'Охотничий', gear: ['hunting_trap', 'rations'], gold: 10 },
  noble: { name: 'Благородный', gear: ['fine_clothes', 'signet_ring'], gold: 6 },
  show: { name: 'Артистический', gear: ['disguise_kit', 'lute'], gold: 8 },
  soldier: { name: 'Солдатский', gear: ['war_token', 'dice_set'], gold: 10 },
  water: { name: 'Речной', gear: ['rope', 'ship_compass'], gold: 10 }
};
// player text: no tags for the master ([…]), no markup, one line, capped
BG.clean = function (t, n) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/[\[\]<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); };
BG.kitOf = function (kit) { var m = /^bg:(\w+)$/.exec(kit || ''); if (m && B[m[1]] && !B[m[1]].hidden) return { name: 'как у «' + B[m[1]].name + '»', gear: B[m[1]].gear.slice(), gold: B[m[1]].gold }; return BG.KITS[kit] || null; };
BG.norm = function (x) {
  x = x && typeof x === 'object' ? x : {};
  var o = {}; BG.FIELDS.forEach(function (k) { o[k] = BG.clean(x[k], BG.LIM[k]); });
  if (!o.name) o.name = 'Своя предыстория';
  var sk = []; (Array.isArray(x.skills) ? x.skills : []).forEach(function (s) { if (R.SKILLS[s] && sk.indexOf(s) < 0 && sk.length < 2) sk.push(s); });
  ['perception', 'survival', 'insight', 'athletics'].forEach(function (s) { if (sk.length < 2 && sk.indexOf(s) < 0) sk.push(s); });
  o.skills = sk; o.kit = BG.kitOf(x.kit) ? x.kit : 'road'; o.from = x.from && B[x.from] && !B[x.from].hidden ? x.from : '';
  return o;
};
BG.asBg = function (x) { var o = BG.norm(x), k = BG.kitOf(o.kit); return { name: o.name, skills: o.skills.slice(), gold: k.gold, gear: k.gear.slice(), feature: o.feature, custom: true }; };
BG.name = function (c) { var b = B[c.bg];
  // one's own, made from a built-in one with its name unchanged: the name follows the hero's gender (chosen after the background)
  if (c.bg === 'custom') { var x = BG.norm(c.bgx), t = B[x.from]; if (t && (x.name === t.name || x.name === t.fname)) return G.GN.of(c) === 'f' && t.fname ? t.fname : t.name; return x.name; } if (!b) return ''; return G.GN.of(c) === 'f' && b.fname ? b.fname : b.name; };
// a built-in background as the start of one's own
BG.fromTemplate = function (id, gender) {
  var b = B[id]; if (!b || b.hidden) return BG.norm({});
  var th = b.thread || (G.SG && G.SG.BG && G.SG.BG[id] ? G.SG.BG[id][0] : ''), who = b.who || (G.SG && G.SG.BG_WHO ? G.SG.BG_WHO[id] || '' : '');
  return BG.norm({ name: gender === 'f' && b.fname ? b.fname : b.name, story: b.story || '', feature: b.feature || '', tie: who, goal: th, skills: b.skills, kit: 'bg:' + id, from: id });
};

// ---------------------------------------------------------------- the new keepsakes: weight, what it is, a touch of flavour
if (R.ITEM_INFO) Object.assign(R.ITEM_INFO, {
  witch_charm: [0, 'Оберег из птичьих костей и красной нитки, сплетённый лесной ведьмой. Ценности не имеет, но знахарки узнают его сразу.', 'Кости тихо постукивают, когда рядом кто-то лжёт, — или так кажется.'],
  ship_compass: [0.5, 'Медный корабельный компас с треснувшим стеклом. Стрелка упрямо смотрит не на север, а куда-то в сторону моря.', 'Со дня крушения стрелка ни разу не дрогнула.'],
  pit_belt: [1, 'Широкий кожаный пояс с медной бляхой победителя бойцовских ям. Продать его можно разве что старому бойцу.', 'На бляхе вмятина от чужого кулака.'],
  pilgrim_shell: [0, 'Раковина паломника на шнурке: знак того, кто идёт к святыне. Монастыри и часовни дают такому кров.', 'Края раковины стёрты о сотни дорог.'],
  cult_mark: [0, 'Срезанный с одежды знак секты: вышитый символ, который носят только посвящённые. Опасно показывать.', 'Нитки до сих пор пахнут их курениями.'],
  hunter_notes: [0.5, 'Потрёпанная тетрадь охотника на нечисть: повадки нежити, оборотней и духов, рецепты против них, наброски следов.', 'Последняя страница не дописана.'],
  house_key: [0, 'Тяжёлый железный ключ от дома, которого больше нет. Личная память, ценности не имеет.', 'Бородка ключа почернела от огня.'],
  marked_cards: [0, 'Колода краплёных карт: крап виден только тому, кто знает, куда смотреть. Поймают — бьют.', 'Валет червей потёрт сильнее прочих.'],
  lute: [2, 'Старая лютня с потёртым грифом и одной новой струной. Годится, чтобы петь в трактирах за ужин и ночлег.', 'На деке выцарапаны чьи-то инициалы.'],
  clan_rune: [0.5, 'Половина каменной клановой руны дварфов, расколотой при изгнании. Дварфы узнают её с первого взгляда.', 'Скол острый, будто расколото вчера.'],
  silver_leaf: [0, 'Серебряный лист тонкой эльфийской работы — знак лесного дома Ильвэ. Ювелиры дали бы за него немало, но это память.', 'В тишине лист едва слышно звенит.'],
  spice_box: [1, 'Резной ларец с редкими южными пряностями: шафран, перец, гвоздика. Повар знает им цену, а купец — ещё большую.', 'Под двойным дном что-то перекатывается.'],
  tinker_tools: [2, 'Набор крошечных отвёрток, щипчиков, пружин и линз в кожаном свёртке. Им чинят часы, замки и хитрые механизмы.', 'Одна отвёртка явно сделана под чужую руку.'],
  tribe_tusk: [0, 'Клык на кожаном шнурке — оберег орочьего племени матери. Орки видят в нём кровь старого рода.', 'Клык тёплый, будто живой.'],
  pact_scrap: [0, 'Обрывок древнего договора на коже с печатью из чёрного воска. Подпись прадеда ещё читается.', 'Печать холодна даже у огня.'],
  ancestor_scale: [0, 'Чешуя предка-дракона в серебряной оправе: знак старшинства павшего клана драконорождённых.', 'Чешуя чуть светится в темноте.'],
  parent_letter: [0, 'Письмо от родителя-эльфа, перечитанное столько раз, что бумага стала мягкой, как ткань.', 'Последняя строка написана другими чернилами.']
});

// ---------------------------------------------------------------- a quick draft (the 🎲 button): fits the people, gender-neutral
BG.ORIGIN = {
  human: ['деревня под Ольховкой', 'посад Вельграда', 'рыбацкий хутор у Заводья', 'соляной Сольвыч', 'усадьба обедневшего рыцаря', 'лесной хутор у Кривоборья'],
  elf: ['лесной дом на краю Вельмарки', 'эльфийская община в людском городе', 'роща у старых курганов'],
  dwarf: ['подгорный клан Железной Жилы', 'дварфийский квартал Злотограда', 'заброшенная застава в горах'],
  halfling: ['холмы полуросликов у большого тракта', 'семейный трактир на перекрёстке', 'речная деревушка на сваях'],
  gnome: ['мастерская в Ауреле', 'гномья слобода у соляных копей', 'башня старого алхимика'],
  halforc: ['орочье кочевье за рекой', 'пограничная застава', 'трущобы портового города'],
  tiefling: ['приют при монастыре, где о рогах молчали', 'бродячий табор', 'подвал алхимика, приютившего найдёныша'],
  dragonborn: ['горное гнездовье клана', 'наёмничий лагерь драконорождённых', 'храм драконьих предков'],
  halfelf: ['город людей и эльфийская роща попеременно', 'дом на границе леса', 'торговый город у реки']
};
BG.PAST = ['Детство прошло в работе от зари до зари, пока в один год всё не рухнуло.', 'Ранние годы были тихими и сытыми — тем страшнее оказалась ночь, когда пришли чужие.', 'С юности приходилось полагаться только на себя: на руки, голову и удачу.', 'Ремесло досталось от семьи вместе с долгами и врагами.', 'Был дом, был свой угол и свои люди — теперь от этого осталась одна память.', 'Годы службы научили держать язык за зубами и спать вполглаза.'];
BG.TURN = ['Мор забрал почти всех, кого ты знал, и дорога стала единственным домом.', 'Одна ошибка — и пришлось уходить, не прощаясь.', 'Пожар, суд или чужая месть — и прошлое закрылось, как дверь.', 'Однажды ты увидел то, чего не должен был видеть, и с тех пор за тобой ходят тени.', 'Долг, который нельзя вернуть деньгами, гонит тебя от города к городу.', 'Клятва, данная у постели умирающего, не даёт осесть на одном месте.'];
BG.FEAT = ['Старые связи: в любом городе найдётся кто-то, кто помнит тебя по прошлой жизни и может помочь — или выдать.', 'Глаз ремесленника: ты сразу видишь, где вещь сделана на совесть, а где подделка.', 'Свой среди простых людей: крестьяне, возчики и прислуга говорят с тобой охотнее, чем со стражей.', 'Дорожное чутьё: ты находишь ночлег, воду и короткий путь там, где другие плутают.', 'Язык улиц: ты понимаешь воровской жаргон и знаешь, кому дать монету, чтобы открылась нужная дверь.', 'Знание обрядов: ты помнишь старые молитвы, приметы и обычаи и можешь сойти за своего в любом храме.'];
BG.TIE = ['Сестра Мирослава — пропала в год мора', 'Старый учитель, которому ты обязан жизнью', 'Друг детства, ставший разбойником', 'Должник, сбежавший с твоими деньгами', 'Бывшая возлюбленная, вышедшая за твоего врага', 'Наставник, оставивший тебе незаконченное дело'];
BG.GOAL = ['Найти того, кто разрушил твою прежнюю жизнь, и спросить с него.', 'Собрать денег, чтобы выкупить родной дом.', 'Узнать правду о своём происхождении.', 'Вернуть доброе имя, которое у тебя отняли.', 'Найти лекарство для близкого человека.', 'Стать тем, о ком сложат песни.'];
BG.SECRET = ['На самом деле в той беде виноват ты сам.', 'Ты носишь чужое имя: настоящее разыскивают.', 'Тебе снятся голоса, которые знают будущее.', 'Ты однажды предал друга, и он не знает, кто это был.', 'В твоих жилах есть капля нечеловеческой крови.', 'Ты должен служить тайной силе, когда она позовёт.'];
BG.random = function (race, gender, rng) {
  var r = rng || G.rng, pk = function (a) { return a[Math.floor(r() * a.length) % a.length]; };
  var sk = Object.keys(R.SKILLS), s1 = pk(sk), s2 = pk(sk.filter(function (s) { return s !== s1; }));
  return BG.norm({ name: '', origin: pk(BG.ORIGIN[race] || BG.ORIGIN.human), story: pk(BG.PAST) + ' ' + pk(BG.TURN), feature: pk(BG.FEAT), tie: pk(BG.TIE), goal: pk(BG.GOAL), secret: pk(BG.SECRET), skills: [s1, s2], kit: pk(Object.keys(BG.KITS)) });
};

// ---------------------------------------------------------------- the master's context
BG.ctxLine = function (c) {
  if (!c || c.bg !== 'custom') return '';
  var x = BG.norm(c.bgx), a = [], d = function (t) { return String(t).replace(/[.!…;]+$/, ''); };
  a.push('«' + x.name + '»'); if (x.origin) a.push('родом: ' + x.origin); if (x.story) a.push('прошлое: ' + d(G.PR.cut(x.story, 520))); if (x.feature) a.push('особенность: ' + d(x.feature));
  if (x.tie) a.push('дорогой человек или долг: ' + d(x.tie)); if (x.goal) a.push('цель: ' + d(x.goal));
  return 'ПРЕДЫСТОРИЯ ГЕРОЯ (написал игрок; для мира это правда — вплетай её в сюжет, NPC из прошлого могут появляться): ' + a.join('; ') + '.' + (x.secret ? ' ТАЙНА героя (знаешь только ты; NPC её не знают, раскрывай, только если герой сам расскажет или сюжет к этому подведёт): ' + d(x.secret) + '.' : '');
};
var _ctx = G.GN.context;
G.GN.context = function (c) { var t = _ctx.apply(this, arguments); try { var l = BG.ctxLine(c); if (l) t += '\n' + l; } catch (e) { if (G.DEBUG) throw e; } return t; };
var _gbg = G.GN.bg;
G.GN.bg = function (c) { try { if (c && (c.bg === 'custom' || (B[c.bg] && B[c.bg].fname))) return BG.name(c); } catch (e) { if (G.DEBUG) throw e; } return _gbg.apply(this, arguments); };

// ---------------------------------------------------------------- the opening line, the personal thread
BG.line = function (c) {
  if (!c) return '';
  if (c.bg === 'custom') { var x = BG.norm(c.bgx); if (x.goal) return 'Тебя ведёт одно: ' + x.goal.charAt(0).toLowerCase() + x.goal.slice(1).replace(/[.!…]+$/, '') + '.'; if (x.tie) return 'Из прошлого с тобой идёт одно имя: ' + x.tie.replace(/[.!…]+$/, '') + '.'; return ''; }
  return (B[c.bg] && B[c.bg].line) || '';
};
BG.CUSTOM_LINE = 'Прошлое идёт за тобой по пятам — то самое, о котором знаешь только ты.';
if (G.ST) {
  G.ST.BGL = G.ST.BGL || {}; Object.keys(B).forEach(function (k) { if (B[k].line && !G.ST.BGL[k]) G.ST.BGL[k] = B[k].line; }); G.ST.BGL.custom = BG.CUSTOM_LINE;
  if (G.ST.bgLine) { var _bl = G.ST.bgLine; G.ST.bgLine = function (pc) { if (pc && pc.bg === 'custom') return BG.line(pc) || BG.CUSTOM_LINE; return _bl.apply(this, arguments) || BG.line(pc); }; }
}
var _op = G.W.opening;
G.W.opening = function (pc) { var t = _op.apply(this, arguments); try { var l = BG.line(pc) || (pc && pc.bg === 'custom' ? BG.CUSTOM_LINE : ''); if (l && t.indexOf('\n\n\n\n') >= 0) t = t.replace('\n\n\n\n', '\n\n' + l + '\n\n'); } catch (e) { if (G.DEBUG) throw e; } return t; };
var SG = G.SG;
BG.thread = function (c) {
  if (!c) return null;
  if (c.bg === 'custom') { var x = BG.norm(c.bgx), s = x.goal || (x.tie ? 'Прошлое не отпускает: ' + x.tie : ''); if (!s) return null;
    return { s: s, who: x.tie ? x.tie.split(/[—,(]/)[0].trim() : '', h: 'Личная нить из предыстории, которую написал игрок' + (x.story ? ': ' + G.PR.cut(x.story, 260) : '') + (x.tie ? '; из прошлого — ' + x.tie : '') + '. Вплетай постепенно: слух, письмо, встреча, выбор.' }; }
  var b = B[c.bg]; if (b && b.thread) return { s: b.thread, who: b.who || '', h: b.hint || '' };
  return null;
};
if (SG) {
  var _pers = SG.personal;
  SG.personal = function (st) {
    var r = _pers.apply(this, arguments); if (r) return r;
    try { var p = BG.thread(st.pc); if (!p || SG.ensure(st).th.some(function (t) { return t.src === 'bg'; })) return null; return SG.add(st, { s: p.s, kind: 'personal', h: p.h, src: 'bg', who: p.who }); } catch (e) { if (G.DEBUG) throw e; return null; }
  };
}

// ---------------------------------------------------------------- editing in play (story fields only)
BG.edit = function (st, nx) {
  var c = st.pc; if (!c) return { ok: false, why: 'нет героя' };
  var old = c.bg === 'custom' ? BG.norm(c.bgx) : BG.fromTemplate(c.bg, G.GN.of(c));
  nx = Object.assign({}, nx || {}); var t0 = B[old.from || c.bg];
  if (t0 && nx.name && (nx.name === t0.name || nx.name === t0.fname)) nx.name = old.name; // the template's name in the other gender form is the same name
  var x = BG.norm(Object.assign({}, old, nx, { skills: old.skills, kit: old.kit, from: old.from || (c.bg !== 'custom' ? c.bg : '') }));
  var changed = BG.FIELDS.filter(function (k) { return x[k] !== old[k]; });
  if (!changed.length && c.bg === 'custom') return { ok: true, changed: [] };
  c.bg = 'custom'; c.bgx = x;
  st.journal = st.journal || []; st.journal.push({ t: 'ms', s: 'Предыстория уточнена: «' + x.name + '».' });
  st.history = st.history || []; st.history.push({ role: 'user', content: '[ДВИЖОК] Игрок уточнил предысторию героя (' + changed.map(function (k) { return BG.LABEL[k].toLowerCase(); }).join(', ') + '). Теперь она такая — учитывай её дальше, не пересказывай вслух: ' + BG.ctxLine(c).replace(/^ПРЕДЫСТОРИЯ ГЕРОЯ \([^)]*\): /, '') });
  if (SG) { try { var p = BG.thread(c), th = SG.ensure(st).th.filter(function (t) { return t.src === 'bg' && t.st === 'open'; })[0];
    if (p && th) { th.s = G.PR.cut(p.s, 160); th.h = G.PR.cut(p.h, 400); if (p.who) th.who = G.PR.cut(p.who, 40); th.u = st.turn || 0; }
    else if (p && !SG.ensure(st).th.some(function (t) { return t.src === 'bg'; })) SG.add(st, { s: p.s, kind: 'personal', h: p.h, src: 'bg', who: p.who }); } catch (e) { if (G.DEBUG) throw e; } }
  return { ok: true, changed: changed };
};

// ---------------------------------------------------------------- old saves, the encyclopedia
var _mig = G.DM.migrate;
G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc && r.pc.bg === 'custom') r.pc.bgx = BG.norm(r.pc.bgx); } catch (e) { if (G.DEBUG) throw e; } return r; };
if (G.CX && G.CX.list) {
  var _cl = G.CX.list;
  G.CX.list = function (st, sec) { var out = _cl.apply(this, arguments); if (sec !== 'backgrounds' || !Array.isArray(out)) return out; return out.filter(function (e) { var b = B[e.id]; return b && !b.old && !b.hidden; }).map(function (e) { var b = B[e.id]; if (b.races) e.s = (e.s ? e.s + ' · ' : '') + 'только: ' + b.races.map(function (r) { return R.RACES[r] ? R.RACES[r].name : r; }).join(', '); return e; }); };
}
if (G.CX && G.CX.ART && G.CX.ART.backgrounds) {
  var _ca = G.CX.ART.backgrounds;
  G.CX.ART.backgrounds = function (st, id) { var a = _ca.apply(this, arguments), b = B[id]; if (!a || !b) return a; try { if (b.story) a.b.unshift({ p: b.story }); if (b.races) a.b.push({ note: 'Только для народа: ' + b.races.map(function (r) { return R.RACES[r] ? R.RACES[r].name : r; }).join(', ') + '.' }); if (b.notFor) a.b.push({ note: 'Не для народа: ' + b.notFor.map(function (r) { return R.RACES[r] ? R.RACES[r].name : r; }).join(', ') + '.' }); } catch (e) { if (G.DEBUG) throw e; } return a; };
}
})();
