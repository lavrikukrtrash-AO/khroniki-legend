// a4zzzzzzzz_npcgender: v0.6.8.1 the gender of people the game meets on the way (the master's characters, names from the text).
// Before, a woman got a man's portrait when her role was a masculine word («лекарь», «капитан стражи»), when a masculine word sat
// inside a feminine one («вор» in «воровка», «монах» in «монахиня», «граф» in «графиня», «бандит» in «бандитка»), when her name did
// not end in -а/-я (Любовь, Адель, Ингрид, Ирен), or when the portrait had been made before anything was known about her and then
// stayed that way. Now every source is weighed, the strongest wins:
//   the master's own word: [NPC name=".." g=f|m] (пол=ж|м)                                   100, sure
//   the master's prose: «Агния кивнула», «— бросила Агния», «женщина по имени Агния»          80, sure
//   the name: a title («Сестра», «Мать», «Брат»), a nickname or surname («Беззубая», «Хромой», «Ростова») 70, sure
//   the role's head words: «травница», «вдова кузнеца», «наёмница»; «сын вдовы», «муж хозяйки»   60, sure
//   a given name from the lists (Любовь, Ингрид…; Илья, Гриша…)                             55, sure
//   the look: «женщина», «седая», «высокая»; «с бородой», «мужчина»                           50, sure
//   a given name ending in -а/-я                                                              40
//   a given name ending in a consonant                                                        35
//   a masculine profession word («лекарь», «кузнец», «капитан»): used for women too            30
// A sure answer also repairs a portrait already made with the wrong gender (the face is drawn again, the rest of the save stays).
(function () {
var NP = G.NP, lc = NP.lc;
var W = function (src) { return new RegExp('^(?:' + src + ')$'); };
// ---- given names
NP.FEM_NAMES = W('любовь|нинель|адель|аделаида|рахиль|юдифь|эсфирь|руфь|ассоль|агнес|агнесс|ингрид|астрид|сигрид|гудрид|гудрун|сигрун|альрун|ирен|мирей|мирейль|иветт|жоржетт|бернадетт|беатрис|гвен|гвендолин|эдит|элизабет|элизабэт|маргрет|маргарет|хильдегард|мэри|мэй|кэт|кейт|нелл|изабель|аннабель|мирабель|кларисс|кларис|мюриэль|ариэль|кармен|катрин|кэтрин|жаклин|мадлен|эвелин|каролин|розалин|ивонн|сесиль|люсиль|камиль|элоиз|луиз|гертруд|ирмгард|брунхильд|хильд|рагнхильд|фрейдис|сольвейг|гуннхильд|агнет|мари|натали|софи|жюли|элли|нелли|молли|энни|люси|эмми|келли|долли|салли|ами|маргарет|марго|эсме|рене|аглая|ивет|лилит|шахерезада|зейнаб|гульнар|айгуль|джамиль');
NP.MALE_A = W('илья|фома|никита|кузьма|савва|лука|сила|добрыня|данила|гаврила|емеля|мина|иона|фока|ерёма|ерема|гриша|миша|ваня|петя|коля|толя|федя|сеня|лёва|лева|вова|яша|тёма|тема|паша|стёпа|степа|митя|костя|гоша|боря|сёма|сема|дима|лёша|леша|алёша|алеша|серёжа|сережа|витя|вася|юра|гена|жора|кеша|проша|тиша|прошка|гришка|мишка|ванька|петька|колька|федька|сенька|яшка|пашка|стёпка|степка|митька|костька|гошка|борька|сёмка|семка|димка|лёшка|лешка|витька|васька|юрка|генка|тишка|ерошка|фомка|кузька|савка|лукашка|данилка|гаврилка|емелька|миха|ермола|вавила|фаддея|никола|микола|самсона');
NP.AMBI_NAMES = W('саша|женя|валя|шура|слава|саня|сашка|женька|валька|ким|мишель|ноэль|габриэль|рене|ли|сэм|алекс|крис|чика|ники');
NP.MALE_NAMES = W('игорь|лазарь|василь|ингвар|ингварь|анри|луи|али|мило|бруно|лео|гвидо|петро|данко|марко|отто|гуго|хуго|педро|рикардо|франко|арно|жан|поль|пьер');
// ---- titles and kinship in names and roles
NP.TITLE_F = W('сестра|мать|матушка|мама|мамаша|старуха|бабка|баба|бабушка|тётка|тетка|тётушка|тетушка|королева|госпожа|леди|дама|вдова|вдовушка|хозяйка|атаманша|мадам|фрау|миледи|графиня|баронесса|княгиня|княжна|царица|жрица|ведьма|игуменья|аббатиса|настоятельница|монахиня|послушница|принцесса|герцогиня|маркиза|сеньора|донна|девица|девка|тётя|тетя');
NP.TITLE_M = W('брат|братец|отец|отче|батюшка|дед|дедушка|дедуля|дядька|дядя|старик|король|господин|лорд|сэр|барон|граф|князь|мессир|падре|монсеньор|герцог|маркиз|сеньор|дон|царь|принц|старец|мужик|парень|юноша|отрок');
NP.KIN_F = W('дочь|дочка|жена|жёнка|женка|супруга|сестра|сестрица|мать|мачеха|тётя|тетя|тётка|тетка|бабушка|бабка|внучка|племянница|невеста|вдова|девушка|женщина|старуха|девица|баба|любовница|подруга|сожительница|наложница|кормилица|нянька|няня|мамка|золовка|невестка|свекровь|тёща|теща|кума|сваха');
NP.KIN_M = W('сын|сынок|муж|супруг|брат|братец|отец|отчим|дядя|дядька|дед|дедушка|внук|племянник|жених|вдовец|мужчина|парень|старик|юноша|мужик|любовник|друг|сожитель|кум|сват|зять|тесть|свёкор|свекор|шурин|деверь|пасынок|господин|старец');
// a feminine agent noun or adjective at the head of a role
NP.FEM_WORD = /^(?:[а-яё]{2,}(?:ниц[аеуыю]|ница|ниц|иц[аеуы]|щиц[аеуы]|чиц[аеуы]|тельниц[аеуы]|иха|ихе|иху|ихи|есса|ессы|ессе|иня|ини|ине|иню|ша|шу|ши|ше|истка|истки|истке|антка|ентка|ичка|ичке|ичку|овка|овки|ка|ку|ки)|[а-яё]+(?:ая|яя)|воровка|ворожея|швея|швеи|повитуха|гадалка|кухарка|ведьма|ведьмы|колдунья|колдуньи|игуменья|пряха|ткачиха|прачка|сиделка|сирена|фея|дева|девы|госпожа|госпожи|леди|королева|королевы|принцесса|графиня|баронесса|княгиня|княжна|царица|жрица|жрицы|монахиня|монашка)$/;
NP.FEM_NOT = /^(?:лавка|лавки|кружка|кошка|собака|рука|река|дорога|лодка|корзинка|палка|верёвка|веревка|ступка|бочка|мука|наука|улика|лука|ворона|ветка|сумка|книга|чашка|чаша|каша|ша|ка|ки|ку|улица|улицы|граница|столица|темница|больница|гостиница|звонница|кузница|кузницы|мельница|мельницы|часовня|пшеница|площадь|лестница|лестницы|рукавица|сундука|кожа|рыбалка|охота|работа|обитель|церковь|деревня|телега|повозка|птица|птицы|куница|водица|пуговица|рукавицы|корица|черепица|вереница|страница|пыльца|ресница|ресницы|десница|шея|голова|борода|школа|игла|стрела|сила|могила)$/;
// a masculine profession: a whole word with masculine endings only (so «вор» is not «воровка», «монах» not «монахиня»)
NP.MALE_PROF = /^(?:трактирщик|хозяин|кузнец|купец|охотник|торговец|лавочник|стражник|капитан|лекарь|жрец|священник|инквизитор|монах|послушник|мытарь|барон|граф|лорд|король|князь|скупщик|контрабандист|бандит|разбойник|аптекарь|оружейник|кожевник|маркитант|вор|наёмник|наемник|солдат|старшина|медник|ученик|привратник|паромщик|перевозчик|воин|рыцарь|оруженосец|сержант|десятник|дозорный|караульный|страж|целитель|алхимик|маг|чародей|колдун|волшебник|звездочёт|звездочет|писарь|писец|книжник|переписчик|мельник|пекарь|мясник|рыбак|лодочник|плотник|кожевник|кузнец|гончар|ткач|портной|сапожник|могильщик|гробовщик|палач|судья|советник|канцлер|казначей|приказчик|староста|пастух|крестьянин|селянин|горожанин|нищий|бродяга|беглец|пленник|узник|сектант|культист|еретик|пророк|провидец|знахарь|травник|следопыт|лучник|стрелок|егерь|лесник|проводник|возница|погонщик|кучер|конюх|слуга|лакей|дворецкий|шут|менестрель|бард|певец|музыкант|актёр|актер|кукольник|фокусник|шпион|убийца|головорез|громила|главарь|атаман|предводитель|вожак|мародёр|мародер|налётчик|налетчик|пират|моряк|матрос|боцман|шкипер|наставник|учитель|мастер|подмастерье|хранитель|смотритель|надзиратель|тюремщик|сторож|вахтёр|вахтер|чиновник|мытарь|сборщик|ростовщик|меняла|банкир|ювелир|оценщик|аптекарь|доктор|врач|костоправ|цирюльник|брадобрей)(?:а|у|ом|ем|е|ы|и|ов|ей|ям|ям|ами|ями|ах|ях)?$/;
NP.PREP = /^(?:из|у|с|со|в|во|на|при|от|для|за|под|над|о|об|обо|без|по|к|ко|до|через|среди|возле|около|и|или|что|который|которая|которой|которого|чей|чья)$/;
var words = function (s) { return lc(s).replace(/[«»"“”'().!?…:;]/g, ' ').replace(/[,—–]/g, ' , ').split(/\s+/).filter(Boolean); };

// the name alone: {g, w}
NP.nameG = function (name) {
  var toks = String(name || '').replace(/[«»"“”()]/g, ' ').split(/[\s]+/).filter(Boolean), best = { g: '', w: 0 }, given = null, sur = '';
  var put = function (g, w) { if (w > best.w) best = { g: g, w: w }; };
  toks.forEach(function (t, i) { var l = lc(t).replace(/[^а-яёa-z\-]/g, ''); if (!l) return;
    if (NP.TITLE_F.test(l)) return put('f', 70); if (NP.TITLE_M.test(l)) return put('m', 70);
    if (G.NP.TITLE_W && G.NP.TITLE_W.test(l)) return; // «Капитан», «Доктор»: says nothing
    if (i > 0 || toks.length > 1 && given) { if (/(?:ая|яя)$/.test(l) && l.length > 3) return put('f', 70); if (/(?:ый|ий)$/.test(l) && l.length > 3) return put('m', 70); if (/(?:ой)$/.test(l) && l.length > 3 && given) return put('m', 70);
      if (given && ((/(?:ова|ева|ёва)$/.test(l) && l.length >= 6) || /(?:ская|цкая)$/.test(l))) { sur = 'f'; return; } if (given && ((/(?:ов|ев|ёв|ин|ын)$/.test(l) && l.length >= 5) || /(?:ский|цкий)$/.test(l))) { sur = 'm'; return; } }
    if (!given && /^[А-ЯЁA-Z]/.test(t)) given = l; });
  if (!given) given = lc(toks[0] || '').replace(/[^а-яё\-]/g, '');
  var g0 = given.split('-')[0];
  if (g0) {
    if (NP.AMBI_NAMES.test(g0)) put('', 0);
    else if (NP.MALE_A.test(g0) || NP.MALE_NAMES.test(g0)) put('m', 55);
    else if (NP.FEM_NAMES.test(g0) || /(?:етт|итт|[^ф]рид|рун|хильд|хильда)$/.test(g0)) put('f', 55);
    else if (/[ая]$/.test(g0) && g0.length >= 3) put('f', 40);
    else if (/[бвгджзклмнпрстфхцчшщй]$/.test(g0) && g0.length >= 2) put('m', 35);
  }
  if (sur) { if (!best.g || best.w < 50 && best.g === sur) put(sur, best.g === sur ? 70 : 45); } // «Агния Ростова»: 70; «Ян Сова», «Ян Дубина»: a nickname, the given name stays
  return best;
};
// a role or a description: the head words decide (before a preposition or a comma); «сын вдовы» is a man
NP.roleG = function (role) {
  var ws = words(role), head = [], madj = false;
  for (var i = 0; i < ws.length && head.length < 3; i++) { if (ws[i] === ',' || NP.PREP.test(ws[i])) break; head.push(ws[i]); }
  for (var j = 0; j < head.length; j++) { var x = head[j];
    if (NP.KIN_F.test(x) || NP.TITLE_F.test(x)) return { g: 'f', w: 60 }; if (NP.KIN_M.test(x) || NP.TITLE_M.test(x) || /^ведьмак/.test(x)) return { g: 'm', w: 60 };
    if (NP.MALE_PROF.test(x)) return { g: 'm', w: 30 };
    if (x.length >= 4 && NP.FEM_WORD.test(x) && !NP.FEM_NOT.test(x)) return { g: 'f', w: 60 };
    if (/^[а-яё]{3,}(?:ый|ий)$/.test(x)) madj = true; }
  return madj ? { g: 'm', w: 30 } : { g: '', w: 0 };
};
// the look: «высокая женщина с косой», «седой, с бородой»
NP.lookG = function (look) {
  var t = lc(look), f = 0, m = 0; if (!t) return { g: '', w: 0 };
  if (/(^|[^а-яё])(женщин|девушк|старух|девиц|дама|вдова|баба)/.test(t)) f += 2; if (/(^|[^а-яё])(мужчин|парень|парня|старик|мужик|юнош)/.test(t)) m += 2;
  if (/(бород|усы|усат|щетин|небрит|бакенбард)/.test(t)) m += 2;
  words(t).forEach(function (w) { if (/^[а-яё]{3,}(?:ая|яя)$/.test(w)) f++; else if (/^[а-яё]{3,}(?:ый|ий)$/.test(w)) m++; });
  return f > m ? { g: 'f', w: 50 } : m > f ? { g: 'm', w: 50 } : { g: '', w: 0 };
};
// the master's prose about this name: past-tense verbs that agree with her or him, «женщина по имени …»
var PAST_F = /^[а-яё]{2,}[аеиоуыяё]ла(?:сь)?$/, PAST_M = /^[а-яё]{2,}[аеиоуыяё]л(?:ся)?$/, PAST_X = /^[а-яё]{2,}[аеиоуыяё]л(?:о|и|ось|ись)$/;
var NOT_VERB = /^(?:сила|могила|жила|пила|мила|вила|зала|мала|стола|пола|угла|дела|тела|села|стрела|игла|смола|мгла|скала|похвала|пчела|метла|зола|кабала|пола|ангел|стол|пол|зал|угол|орел|орёл|осел|осёл|котел|котёл|пепел|узел|посол|ствол|вол|кол|дол|подол|пыл|тыл|ил|сокол|павел|михаил|гавриил|даниил|кирилл|самуил|рафаил|уриил|азазел|авел|мигель|гель|туел|быстро|тихо|потом|снова|вдруг|медленно|наконец|только|уже|ещё|еще|сразу|опять|молча|резко|едва|почти|вслед|затем|тут|там|здесь)$/;
var STOP = /^(?:как|что|когда|пока|где|который|которая|которое|которые|чтобы|если|будто|словно|хотя|потому|раз|чем|кто|ты|тебя|тебе|тобой|я|меня|мне|мы|вы|он|она|они|его|её|ее|их|ему|ей|им|но|а|или|либо|зато)$/;
var NOUN_F = /^(?:женщина|девушка|девица|старуха|бабка|баба|вдова|госпожа|дама|хозяйка|незнакомка|чужачка|путница|странница|гостья|воительница|наёмница|наемница)$/, NOUN_M = /^(?:мужчина|парень|старик|мужик|юноша|господин|незнакомец|чужак|путник|странник|гость|дед|старец)$/;
NP.proseG = function (prose, name) {
  var t = String(prose || ''); if (!t || !name) return { g: '', w: 0 };
  var toks0 = String(name).replace(/[«»"“”()]/g, ' ').split(/\s+/).filter(function (x) { return /^[А-ЯЁ]/.test(x) && !(G.NP.TITLE_W && G.NP.TITLE_W.test(lc(x))) && !NP.TITLE_F.test(lc(x)) && !NP.TITLE_M.test(lc(x)); });
  var given = toks0[0]; if (!given || given.length < 2) return { g: '', w: 0 };
  var f = 0, m = 0, ss = NP.sentences(t);
  ss.forEach(function (s) {
    if (s.indexOf(given) < 0) return;
    var ws = s.replace(/[«»"“”()]/g, ' ').replace(/([,;:!?….—–])/g, ' $1 ').split(/\s+/).filter(Boolean);
    for (var i = 0; i < ws.length; i++) { if (ws[i] !== given) continue; // the name itself, in the nominative
      var k, w;
      // after the name: «Агния, помолчав, кивнула», «Агния тихо сказала»
      for (k = i + 1, w = 0; k < ws.length && w < 4; k++) { var x = ws[k], lx = lc(x);
        if (/^[.!?…;:—–]$/.test(x)) break; if (x === ',') continue; if (/^[А-ЯЁ]/.test(x) && k !== i + 1) break; if (STOP.test(lx)) break;
        if (/^(?:и)$/.test(lx)) { if (k + 1 < ws.length && /^[А-ЯЁ]/.test(ws[k + 1])) break; continue; }
        if (NOT_VERB.test(lx)) { w++; continue; }
        if (PAST_F.test(lx)) { f++; break; } if (PAST_X.test(lx)) break; if (PAST_M.test(lx)) { m++; break; } w++; }
      // before the name: «— …, — бросила Агния», «Кивнула Агния», «представилась Агния»
      var p = i - 1, pv = p >= 0 ? lc(ws[p]) : '', pp = p - 1 >= 0 ? ws[p - 1] : '';
      if (pv && !NOT_VERB.test(pv) && (pp === '—' || pp === '–' || p === 0 || /(?:ся|сь)$/.test(pv) && /^(?:представ|назва|отозва|откликну|подписа)/.test(pv))) { if (PAST_F.test(pv)) f++; else if (PAST_M.test(pv) && !PAST_X.test(pv)) m++; }
      // «женщина по имени Агния», «старуха Агния», «высокая Агния», «хромой Ян»
      for (k = i - 1; k >= Math.max(0, i - 4); k--) { var y = lc(ws[k]); if (/^[.!?…;:]$/.test(ws[k])) break;
        if (NOUN_F.test(y)) { f++; break; } if (NOUN_M.test(y)) { m++; break; }
        if (k === i - 1 && /^[а-яё]{3,}(?:ая|яя)$/.test(y)) { f++; break; } if (k === i - 1 && /^[а-яё]{3,}(?:ый|ий|ой)$/.test(y)) { m++; break; }
        if (!/^(?:по|имени|прозвищу|,|назвавш[а-яё]+|звавш[а-яё]+)$/.test(y)) break; }
    }
  });
  return f > m ? { g: 'f', w: 80, n: f } : m > f ? { g: 'm', w: 80, n: m } : { g: '', w: 0 };
};
NP.gNorm = function (v) { var s = lc(String(v == null ? '' : v)).trim(); if (/^(f|ж|жен|женский|женщина|female|woman|girl|fem|she)$/.test(s)) return 'f'; if (/^(m|м|муж|мужской|мужчина|male|man|boy|he)$/.test(s)) return 'm'; return ''; };
// what the save knows about this person: the master's tag, the prose, the role and look in the registries
NP.gInfo = function (st, name) {
  var al = NP.alias(name), out = { tag: '', text: '', role: '', look: '' }; if (!st) return out;
  var r = (st.npcG || {})[al]; if (r) { if (r.tag) out.tag = r.tag; if (r.text) out.text = r.text; }
  var ck = G.CT && G.CT.key ? G.CT.key(name) : lc(name), c = (st.cast || {})[ck] || null; if (!c) Object.keys(st.cast || {}).some(function (k) { if (NP.alias(st.cast[k].name) === al) { c = st.cast[k]; return true; } return false; });
  if (c) { out.role = c.role || ''; out.look = c.look || ''; if (!out.tag && c.g) out.tag = c.g; }
  var mi = (st.minor || {})[name]; if (!mi) Object.keys(st.minor || {}).some(function (k) { if (NP.alias(k) === al) { mi = st.minor[k]; return true; } return false; });
  if (mi) { if (!out.role) out.role = mi.note || ''; if (!out.tag && mi.g) out.tag = mi.g; }
  var me = (st.npcMeta || {})[al]; if (me && !out.role) out.role = me.role || '';
  return out;
};
// the answer for one person: {g, w, sure, why}
NP.genderOf = function (st, who) {
  who = who || {}; var name = String(who.name || ''), al = NP.alias(name), cn = NP.CANON[al];
  if (cn) return { g: cn.g, w: 200, sure: true, why: 'canon' };
  var wn = NP.worldBy ? NP.worldBy(name) : null; if (wn && (wn.n.gender === 'f' || wn.n.gender === 'm')) return { g: wn.n.gender, w: 200, sure: true, why: 'world' };
  var info = NP.gInfo(st, name), cand = [];
  var tag = NP.gNorm(who.gender) || NP.gNorm(info.tag); if (tag) cand.push({ g: tag, w: 100, why: 'tag' });
  if (info.text) cand.push({ g: info.text, w: 80, why: 'text' });
  var n = NP.nameG(name); if (n.g) cand.push({ g: n.g, w: n.w, why: 'name' });
  var role = who.role || info.role, look = who.look || info.look;
  var r = NP.roleG(role); if (r.g) cand.push({ g: r.g, w: r.w, why: 'role' });
  var l = NP.lookG(look); if (l.g) cand.push({ g: l.g, w: l.w, why: 'look' });
  if (wn && wn.n.role) { var wr = NP.roleG(wn.n.role); if (wr.g) cand.push({ g: wr.g, w: wr.w, why: 'world role' }); }
  if (!cand.length) return { g: 'm', w: 0, sure: false, why: 'default' };
  cand.sort(function (a, b) { return b.w - a.w; }); var top = cand[0];
  return { g: top.g, w: top.w, sure: top.w >= 50, why: top.why };
};
// the portrait key: a near spelling of a canonical name is the same person only when it is not the other sex — «Хедвига» is Хедвиг and
// «Гретта» is Грета, but «Казимира» is not King Казимир, «Лазарина» not Лазарь, «Мирослав» not Мирослава, «Мартин» not Марта
var _alias = NP.alias; NP.alias = function (name) {
  var k = _alias.apply(this, arguments), cn = NP.CANON[k]; if (!cn) return k;
  try { var toks = lc(name).replace(/[«»"()]/g, ' ').split(/[\s\-]+/).filter(Boolean), kk = lc(k);
    if (toks.indexOf(kk) >= 0) return k;
    var t = toks.filter(function (x) { return x.length >= 5 && (x.indexOf(kk.slice(0, kk.length - 1)) === 0 || kk.indexOf(x.slice(0, x.length - 1)) === 0); })[0];
    if (t) { var g = NP.nameG(t.charAt(0).toUpperCase() + t.slice(1)).g; if (g && g !== cn.g) return (G.CT && G.CT.key) ? G.CT.key(name) : lc(name); }
  } catch (e) { if (G.DEBUG) throw e; }
  return k;
};
// remember what the master said or wrote
NP.noteG = function (st, name, g, how) {
  if (!st || !name || (g !== 'f' && g !== 'm')) return; var al = NP.alias(name); if (NP.CANON[al]) return;
  st.npcG = st.npcG || {}; var r = st.npcG[al] = st.npcG[al] || {};
  if (how === 'text') { r.nf = (r.nf || 0) + (g === 'f' ? 1 : 0); r.nm = (r.nm || 0) + (g === 'm' ? 1 : 0); r.text = r.nf > r.nm ? 'f' : r.nm > r.nf ? 'm' : ''; if (!r.text) delete r.text; } else r[how] = g;
  var ks = Object.keys(st.npcG); if (ks.length > 160) delete st.npcG[ks[0]];
};
// ---- the portrait: built with the answer; a stored one with a sure answer against it is drawn again
var _build = NP.build; NP.build = function (who) {
  try { who = who || {}; var al = NP.alias(who.name || ''); if (!who.gender && !NP.CANON[al]) { var r = NP.genderOf(NP._st || null, who); who = Object.assign({}, who, { gender: r.g }); var P = _build.call(this, who); if (P && !P.none) P.gs = r.sure ? 1 : 0; return P; } } catch (e) { if (G.DEBUG) throw e; }
  return _build.apply(this, arguments);
};
var _get = NP.get; NP.get = function (st, who) {
  who = who || {}; NP._st = st || null;
  try {
    if (st && who.name) { var al = NP.alias(who.name); st.npcp = st.npcp || {}; var p = st.npcp[al];
      if (p && p.look && !p.none && !p.canon && !NP.CANON[al]) { var r = NP.genderOf(st, who);
        // a face from before v0.6.8.1 (no mark) is checked against everything known once; a marked one changes only on sure word
        var redo = r.g !== p.gender && (p.gs === undefined ? r.w >= 35 : r.sure && (!p.gs || r.w >= 80));
        if (redo) { delete st.npcp[al]; var q = _get.call(this, st, Object.assign({}, who, { gender: r.g })); q.gs = r.sure ? 1 : 0; NP.syncParty(st, al, q.gender); return q; }
        if (p.gs === undefined || (r.sure && !p.gs && r.g === p.gender)) p.gs = r.sure && r.g === p.gender ? 1 : 0; } }
    return _get.apply(this, arguments);
  } catch (e) { if (G.DEBUG) throw e; return _get.apply(this, arguments); } finally { NP._st = null; }
};
// a companion keeps the gender of the face (for «был/была без сознания»)
NP.syncParty = function (st, al, g) { try { (Array.isArray(st.party) ? st.party : []).forEach(function (m) { if (m && NP.alias(m.name) === al) m.g = g; }); } catch (e) {} };
// a name-only guess for code that only has a name (keepers of venues, the dead)
var _fem = G.CT.fem; G.CT.fem = function (name) { var n = NP.nameG(name); if (n.g) return n.g === 'f'; return _fem.apply(this, arguments); };
// after each master turn: what the prose says about the people in it (before the meeting cards draw their faces)
var _scan = NP.scan; NP.scan = function (st, v, prose) {
  try { if (st && v) { var names = {}, add = function (nm) { nm = String(nm || '').trim(); if (nm && NP.nameOk(nm)) names[nm] = 1; };
      (v.apply || []).forEach(function (x) { if (x.name && (x.k === 'minor' || x.k === 'death' || x.k === 'companion' || x.k === 'bond' || x.k === 'intimate')) add(x.name); if (x.k === 'minor' && x.g) NP.noteG(st, x.name, x.g, 'tag'); });
      (v.cast || []).forEach(function (c) { add(c.name); if (c.g) NP.noteG(st, c.name, c.g, 'tag'); });
      try { NP.introIn(st, prose).forEach(function (p) { add(p.name); }); } catch (e) {}
      Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k], f = String(c.name || '').split(/\s+/)[0]; if (f.length >= 3 && String(prose || '').indexOf(f) >= 0) add(c.name); });
      Object.keys(st.minor || {}).forEach(function (k) { var f = String(k).split(/\s+/)[0]; if (f.length >= 3 && String(prose || '').indexOf(f) >= 0) add(k); });
      Object.keys(names).forEach(function (nm) { if (NP.CANON[NP.alias(nm)] || NP.worldBy(nm)) return; var r = NP.proseG(prose, nm); if (r.g) NP.noteG(st, nm, r.g, 'text'); });
  } } catch (e) { if (G.DEBUG) throw e; }
  return _scan.apply(this, arguments);
};
})();
