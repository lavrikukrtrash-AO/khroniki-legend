// a4zzzzzz_npcreg: v0.5.8 «Знакомые»: one list of everybody the hero has met (world NPCs, the master's cast registry, minor names) with a stable portrait each.
G.NP.REG_ROLE = /^(марта|хедвиг)$/;
// v0.6.4.1: what can be a person's name in «Знакомые» and on a «знакомство» card. Not a lowercase Latin fragment or id («ta», «gre» —
// what was left of «id=greta» after a cut reply was glued with a space), not a pronoun («та», «он»), at least two letters.
G.NP.PRONOUN = /^(та|тот|те|то|тут|там|он|она|оно|они|я|ты|мы|вы|кто|что|это|эта|этот|эти|сам|сама|сами|никто|некто|кто-то|все|всё|себя|него|неё|нее|ему|ей|им|их|его|её|ее|мне|меня|тебя|тебе|нас|вас|нам|вам)$/i;
G.NP.nameOk = function (name) { var s = String(name == null ? '' : name).replace(/[«»"“”']/g, '').trim(); if (!s) return false;
  if (s.replace(/[^A-Za-zА-Яа-яЁё]/g, '').length < 2) return false; if (/^[a-z0-9_\-]+$/.test(s)) return false; if (G.NP.PRONOUN.test(s)) return false; return true; };
G.NP.markMet = function (st, name, role) { if (!st || !name || !G.NP.nameOk(name)) return false; st.npcMet = st.npcMet || {}; var al = G.NP.alias(name); role = String(role || '').trim();
  st.npcMeta = st.npcMeta || {}; var m = st.npcMeta[al]; if (!m && (role || !G.NP.worldBy(name))) st.npcMeta[al] = { name: String(name).slice(0, 40), role: role.slice(0, 80) }; else if (m && !m.role && role) m.role = role.slice(0, 80); // v0.6.4: a person met without a role is listed too
  if (st.npcMet[al] === undefined) { st.npcMet[al] = st.turn || 0; return true; } return false; };
G.NP.worldBy = function (name) { var al = G.NP.alias(name), out = null; Object.keys(G.W.npcs).forEach(function (k) { if (!out && (G.W.npcs[k].name === name || G.NP.alias(G.W.npcs[k].name) === al)) out = { id: k, n: G.W.npcs[k] }; }); return out; };
// everybody the hero knows: [{alias, name, role, look, att, rel, bond, facts[], venue, last}]
G.NP.known = function (st) {
  var map = {}, order = [], put = function (o) { if (!G.NP.nameOk(o.name)) return; var al = G.NP.alias(o.name), e = map[al]; if (!e) { e = map[al] = { alias: al, name: o.name, role: '', look: '', att: '', rel: 0, bond: 0, facts: [], venue: '', last: 0 }; order.push(al); }
    ['role', 'look', 'att', 'venue'].forEach(function (k) { if (o[k] && !e[k]) e[k] = o[k]; }); if (o.age > 0 && !e.age) e.age = o.age; if (o.rel) e.rel = o.rel; if (o.bond) e.bond = o.bond; (o.facts || []).forEach(function (f) { if (e.facts.indexOf(f) < 0) e.facts.push(f); }); if ((o.last || 0) > e.last) e.last = o.last; if (o.name.length > e.name.length && !G.NP.worldBy(e.name)) e.name = o.name; };
  Object.keys(st.npcRel || {}).forEach(function (k) { var n = G.W.npcs[k]; if (n) put({ name: n.name, role: n.role, rel: st.npcRel[k], bond: (st.bond || {})[k] || 0, facts: st.npcNotes && st.npcNotes[k] ? [st.npcNotes[k]] : [], last: 1 }); });
  Object.keys(st.bond || {}).forEach(function (k) { var n = G.W.npcs[k]; if (n) put({ name: n.name, role: n.role, bond: st.bond[k], last: 1 }); });
  Object.keys(st.npcMet || {}).forEach(function (al) { var w = G.NP.worldBy(al) || Object.keys(G.W.npcs).map(function (k) { return { id: k, n: G.W.npcs[k] }; }).filter(function (x) { return G.NP.alias(x.n.name) === al; })[0]; if (w) put({ name: w.n.name, role: w.n.role, last: st.npcMet[al] }); });
  Object.keys(st.npcMeta || {}).forEach(function (al) { var m = st.npcMeta[al]; put({ name: m.name, role: m.role, last: (st.npcMet || {})[al] || 0 }); });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (c.seed && (!st.npcMet || st.npcMet[G.NP.alias(c.name)] === undefined) && !(c.last > c.first)) return; var w = G.NP.worldBy(c.name); put({ name: w ? w.n.name : c.name, role: w ? w.n.role : c.role, look: c.look, att: c.att, facts: c.facts || [], venue: c.venue ? ((G.CT.venueId(st, c.venue) || {}).name || '') : '', last: c.last || 0 }); });
  Object.keys(st.minor || {}).forEach(function (k) { var m = st.minor[k]; put({ name: k, role: m.note || '', rel: m.rel || 0, bond: m.bond || 0, last: 0, age: m.age }); });
  return order.map(function (al) { return map[al]; }).sort(function (a, b) { return b.last - a.last; });
};
// v0.6.4: who the hero has just met. Everybody a tag names; a world NPC who acts, speaks or is face to face with the hero in the
// master's text (the master tags world NPCs only when a relation changes, so Грета could talk for twenty turns and never be listed);
// a person the text introduces by name («меня зовут Агния», «представилась Агния», «— бросает Прохор»). All of them are marked met at
// once (the old cap of two per turn stopped the third from being marked at all); up to three «знакомство» cards per turn.
G.NP.TITLE_W = /^(капитан|доктор|брат|сестра|мать|матушка|отец|старуха|старик|дед|король|королева|канцлер|атаман|атаманша|паромщица|мытарь|гильдмейстерша|старостиха|кузнец|смотрительница|охотник|охотница|знахарка|старшина|медник|старьевщица|старьёвщица|ученик|мэтр|барон|архидьякон|князь|скупщик|iv)$/i;
G.NP.COMMON_W = /^(сом|рада|крыса|сила|ворон|огнеслав|сторож|мороз|мельник|черный|чёрный|сажа|валь|ростова|вдовья|беззубая|ростислав)$/i; // ordinary words too: only a capital letter mid-sentence makes them a name
G.NP.MEET_RE = /(говорит|сказал|ответил|отвечает|спрашивает|спросил|кивает|кивнул|улыба|смеет|смеёт|засмеял|хохоч|шепчет|прошептал|шепнул|кричит|крикнул|усмеха|ухмыл|хмык|фырка|подходит|подош|входит|вош[её]л|вошла|протягивает|протянул|машет|махнул|хмурит|нахмурил|вздыхает|вздохнул|подмигив|оборачива|обернул|встречает|встретил|ждет|ждёт|зовет|зовёт|наливает|налил|кладет|кладёт|бросает|бросил|поднимает|поднял|стоит|сидит|смотрит|посмотрел|глядит|щурит|сплевыва|сплёвыва|ворчит|бормочет|качает|пожимает|тянет|берет|берёт|взял|считает|молчит|отводит|указывает|показывает|трогает|хватает|отталкивает|преграждает|требует|предлагает|просит|велит|приказывает|рассказывает|объясняет|перебивает|цедит|рычит|произносит|окликает|окликнул|замечает|заметил|встает|встаёт|выходит|вышел|вышла|появляется|появился|появилась|ведет|ведёт|провожает|открывает|протягивает|прячет|отвечает)/;
G.NP.YOU_RE = /(^|[^а-яё])(ты|тебя|тебе|тобой|твой|твоя|твоё|твое|твои|твоих|твоим|твоей)(?![а-яё])/i;
G.NP.REPORT_RE = /(говорят,|говорят что|слухи|слух[аиу]?(?![а-яё])|по слухам|рассказывают о|болтают|судачат|вспомина|когда-то|давным-давно|при жизни|в легендах|в песнях|покойн(?:ый|ая|ое|ого|ой|ому|ым|ые|ых|ик|ика|ику|иком|ики|иков|ица|ицы)(?![а-яё])|мёртв|мертв|умер|погиб|похоронен|могил)/i;
G.NP.esc = function (w) { return String(w).replace(/[.*+?^$()|\[\]\\{}]/g, '\\$&'); };
// every case form of a capitalised name word: Грета → Грета|Грету|Греты|Грете|Гретой; Лазарь → Лазаря|Лазарем…
G.NP.formRe = function (w) { var stem = w, end = '(?:а|я|у|ю|е|ом|ем|ым|им|ой|ей|ы|и)?'; if (/[аяоеыийь]$/.test(w) && w.length >= 4) { stem = w.slice(0, -1); end = '(?:а|я|у|ю|е|ы|и|ой|ей|ою|ею|ом|ем|ь)?'; } return G.NP.esc(stem) + end + '(?![а-яё])'; };
G.NP.worldPats = function () {
  if (G.NP._wp) return G.NP._wp; var out = [];
  Object.keys(G.W.npcs).forEach(function (k) { var n = G.W.npcs[k], words = String(n.name).replace(/[,()]/g, ' ').split(/[\s\-]+/).filter(function (w) { return w.length >= 2 && /^[А-ЯЁ]/.test(w) && !G.NP.TITLE_W.test(w); });
    var sure = words.filter(function (w) { return !G.NP.COMMON_W.test(w); }), weak = words.filter(function (w) { return G.NP.COMMON_W.test(w); });
    out.push({ id: k, name: n.name, role: n.role || '', sure: sure.length ? new RegExp('(?:^|[^А-Яа-яЁё])(?:' + sure.map(G.NP.formRe).join('|') + ')') : null, weak: weak.length ? new RegExp('[а-яё,:;)»"]\\s+(?:' + weak.map(G.NP.formRe).join('|') + ')') : null, full: /\s/.test(String(n.name).trim()) ? new RegExp(G.NP.esc(n.name)) : null }); }); // a one-word full name (Рада, Сом) is just the word
  return (G.NP._wp = out);
};
G.NP.bareLine = function (s) { return G.NP.lc(s).replace(/[—–\-«»"“”.!?…,:;()]/g, ' ').replace(/\s+/g, ' ').trim(); };
G.NP.sentences = function (t) { return String(t || '').replace(/\n+/g, ' \n ').match(/[^.!?…\n]+[.!?…]*/g) || []; };
// world NPCs present in this text: named in a sentence where they act or speak, or where the hero deals with them
G.NP.worldIn = function (st, prose) {
  var ss = G.NP.sentences(prose), out = []; if (!ss.length) return out;
  G.NP.worldPats().forEach(function (p) { if (G.DT && G.DT.byId && G.DT.byId(st, p.id)) return;
    var hit = ss.some(function (s) { if (!((p.full && p.full.test(s)) || (p.sure && p.sure.test(s)) || (p.weak && p.weak.test(s)))) return false; if (G.NP.REPORT_RE.test(s)) return false;
      if (p.full && p.full.test(s)) { var bare = G.NP.bareLine(s); if (bare === G.NP.bareLine(p.name) || bare === 'я ' + G.NP.bareLine(p.name)) return true; } // «— Капитан Грета Вдовья.»: she names herself
      return G.NP.MEET_RE.test(G.NP.lc(s)) || G.NP.YOU_RE.test(s); });
    if (hit) out.push(p); });
  return out;
};
// a person introduced by name in the text: «зовут Агния», «представилась Агния», «по имени Прохор», «— …, — бросает Прохор»
G.NP.INTRO_RES = [
  /(?:^|[^а-яё])зовут\s+(?:меня\s+|его\s+|её\s+|ее\s+)?«?([А-ЯЁ][а-яё]{2,}(?:\s+[А-ЯЁ][а-яё]{2,})?)/g,
  /(?:представля\S*ся|представил\S*|назвал(?:ся|ась)|назвался|кличут|по имени|по прозвищу)\s+(?:как\s+)?«?([А-ЯЁ][а-яё]{2,}(?:\s+[А-ЯЁ][а-яё]{2,})?)/g,
  /[,!?…]\s*—\s*(?:говорит|сказал[аи]?|отвечает|ответил[аи]?|бросает|бросил[аи]?|ворчит|бормочет|шепчет|кричит|усмехается|хмыкает|спрашивает|спросил[аи]?|произносит|цедит|рычит|смеётся|смеется|вздыхает|добавляет|добавил[аи]?|окликает)\s+([А-ЯЁ][а-яё]{2,}(?:\s+[А-ЯЁ][а-яё]{2,})?)/g
];
G.NP.NOT_NAME = /^(Ты|Он|Она|Они|Оно|Мы|Вы|Я|Тот|Та|Те|Этот|Эта|Кто|Никто|Старик|Старуха|Стражник|Стражница|Мальчишка|Девчонка|Девушка|Женщина|Мужчина|Хозяин|Хозяйка|Трактирщик|Трактирщица|Солнце|Бог|Господь|Мать|Матерь|Отец|Церковь|Инквизиция|Орден|Город|Вельград|Аурель|Тень|Голос|Смерть|Мор|Сама|Сам|Себя|Ничего|Всё|Все|Только|Просто|Тихо|Здесь|Там|Да|Нет|Ладно|Хорошо|Скажи|Слушай|Гляди|Смотри|Иди|Пошёл|Пошла)$/;
G.NP.introIn = function (st, prose) {
  var t = String(prose || ''), out = [], seen = {}, places = {};
  Object.keys(G.W.regions || {}).forEach(function (k) { places[G.NP.lc(G.W.regions[k].name).split(' ')[0]] = 1; }); if (G.MAP) Object.keys(G.MAP.NODES).forEach(function (k) { places[G.NP.lc(G.MAP.NODES[k].name).split(' ')[0]] = 1; });
  G.NP.INTRO_RES.forEach(function (re, ri) { re.lastIndex = 0; var m; while ((m = re.exec(t))) { var nm = m[1].trim(), first = nm.split(' ')[0];
    if (G.NP.NOT_NAME.test(first) || places[G.NP.lc(first)] || (st.pc && G.NP.alias(st.pc.name) === G.NP.alias(nm))) continue;
    if (nm.indexOf(' ') < 0 && (G.NP.TITLE_W.test(nm) || G.NP.ROLEWORDS.test(G.NP.lc(nm)))) continue; // «— говорит Капитан» names nobody
    var key = G.NP.lc(nm); if (seen[key]) continue; seen[key] = 1;
    var before = t.slice(Math.max(0, m.index - 40), m.index + m[0].length - nm.length), rw = (before.match(/([а-яё]{4,})\s*$/i) || [])[1] || '', role = rw && (G.NP.FEM.test(G.NP.lc(rw)) || G.NP.MALE.test(G.NP.lc(rw))) ? G.NP.lc(rw) : '';
    out.push({ name: nm, role: role, said: ri === 2 }); } }); // said: only a speaker («— …, — бросает Грета»), not an introduction
  return out;
};
G.NP.scan = function (st, v, prose) {
  if (!st || !v) return; prose = String(prose || ''); var names = [], seen = {}, push = function (nm, role) { nm = String(nm || '').trim(); if (!nm || !G.NP.nameOk(nm)) return; var al = G.NP.alias(nm); if (seen[al]) return; seen[al] = 1; names.push({ name: nm, role: role || '' }); };
  (v.apply || []).forEach(function (x) { if (x.k === 'npc' && G.W.npcs[x.id]) push(G.W.npcs[x.id].name, G.W.npcs[x.id].role); if ((x.k === 'minor' || x.k === 'death' || (x.k === 'companion' && x.op === 'join')) && x.name) push(x.name, x.note || x.role || ''); if ((x.k === 'bond' || x.k === 'intimate') && (x.id || x.name)) push(x.id && G.W.npcs[x.id] ? G.W.npcs[x.id].name : x.name, ''); });
  (v.cast || []).forEach(function (c) { if (c.name) push(c.name, c.role); });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k], f = String(c.name).split(/\s+/)[0]; if (f.length < 3 || !/^[А-ЯЁ]/.test(f) || prose.indexOf(f.slice(0, 3)) < 0) return;
    var re = G.NP.COMMON_W.test(f) ? new RegExp('[а-яё,:;)»"]\\s+' + G.NP.formRe(f)) : new RegExp('(?:^|[^А-Яа-яЁё])' + G.NP.formRe(f)); // «Рада видеть…» at the start of a sentence is not Рада
    if (G.NP.sentences(prose).some(function (x) { return re.test(x) && !G.NP.REPORT_RE.test(x); })) push(c.name, c.role); });
  try { G.NP.worldIn(st, prose).forEach(function (p) { push(p.name, p.role); }); } catch (e) {}
  try { G.NP.introIn(st, prose).forEach(function (p) { if (!G.NP.worldBy(p.name) || G.NP.worldBy(p.name).n.name === p.name) push(p.name, p.role); }); } catch (e) {}
  var made = 0; names.forEach(function (o) { var nm = o.name, w = G.NP.worldBy(nm), fresh = G.NP.markMet(st, nm, w ? w.n.role : o.role);
    if (!fresh || made >= 3) return;
    var kn = G.NP.known(st).filter(function (e) { return e.alias === G.NP.alias(nm); })[0], who = kn || { name: nm, role: o.role || '' }; var p = G.NP.get(st, { name: who.name, role: who.role, look: who.look });
    if (p.none) return; made++; st.log.push({ t: 'npc', alias: G.NP.alias(nm), name: who.name, role: String(who.role || '').trim() }); });
};
