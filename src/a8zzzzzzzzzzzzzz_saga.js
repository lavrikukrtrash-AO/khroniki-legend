// a8zzzzzzzzzzzzzz_saga: v0.7.0 continuity without rails.
//  - Story threads («нити»): promises, debts, favours, threats, mysteries, grudges, leads, goals and the hero's personal thread from
//    the background. The master opens them with [THREAD add="…" kind=… who="…"] and closes them with [THREAD done=<id>]; the engine
//    keeps them, notices when a thread is touched (its person or its words come up) and tells the master which ones have been silent
//    too long, so old promises come back instead of being forgotten.
//  - Echoes («отголоски»): delayed consequences. [ECHO in=<ходов> "что случится"] from the master, and the engine's own after a
//    named death, a finished quest, a deep grudge or a strong bond. When an echo is due, the master is told to play it out.
//  - Focus: the thread the player follows now. The player pins it (journal «Сюжет»), otherwise it is what the hero did last.
//    The master gets the next step and keeps it alive (news, traces, people), without dragging the hero there.
//  - Tempo: prologue → setup → rising → climax → aftermath, from the hero's progress; each phase has its own advice to the master.
//  - World impulses: every 7–10 calm turns the engine offers one fitting event (a due echo first, then a silent thread, a friend who
//    looks for the hero, the giver of a legend the hero has heard of, a local happening). Never in the middle of a conversation.
// Everything here is data for the master's context and the journal; the player is never moved or decided for.
(function () {
var SG = G.SG = {};
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var cut = function (s, n) { return G.PR.cut(String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), n); };
var clean = function (s, n) { return cut(String(s == null ? '' : s).replace(/[\[\]{}<>]/g, ' ').replace(/^["«'\s]+|["»'\s]+$/g, ''), n); };
SG.KINDS = {
  promise: { ru: 'обещание', icon: '🤝', re: /^(promise|обещ|клятв|слово)/ },
  debt: { ru: 'долг', icon: '💰', re: /^(debt|долг|должен|задолж)/ },
  favor: { ru: 'услуга', icon: '🎁', re: /^(favou?r|услуг|должник|обязан)/ },
  threat: { ru: 'угроза', icon: '⚠', re: /^(threat|danger|угроз|опасн|охот|враг)/ },
  mystery: { ru: 'загадка', icon: '❓', re: /^(myster|secret|загад|тайн|вопрос)/ },
  grudge: { ru: 'обида', icon: '🗡', re: /^(grudge|revenge|vendetta|обид|мест|злоб)/ },
  hook: { ru: 'зацепка', icon: '🧭', re: /^(hook|lead|rumou?r|зацеп|слух|след|наводк)/ },
  goal: { ru: 'цель', icon: '🎯', re: /^(goal|aim|цел|мечт|план)/ },
  personal: { ru: 'личная нить', icon: '✦', re: /^(personal|личн|прошл)/ }
};
SG.kind = function (s) { var x = lc(s).trim(); if (SG.KINDS[x]) return x; var ks = Object.keys(SG.KINDS); for (var i = 0; i < ks.length; i++) if (SG.KINDS[ks[i]].re.test(x)) return ks[i]; return 'hook'; };
SG.MAX_OPEN = 30; SG.MAX_EC = 16;
SG.ensure = function (st) {
  var s = st.saga; if (!s || typeof s !== 'object' || Array.isArray(s)) s = st.saga = {};
  if (!Array.isArray(s.th)) s.th = []; if (!Array.isArray(s.ec)) s.ec = []; if (typeof s.seq !== 'number' || !isFinite(s.seq)) s.seq = 0;
  if (!s.qt || typeof s.qt !== 'object') s.qt = {}; if (!s.qfp || typeof s.qfp !== 'object') s.qfp = {}; if (typeof s.imp !== 'number') s.imp = 0;
  if (s.focus && (typeof s.focus !== 'object' || !s.focus.id)) s.focus = null;
  s.th = s.th.filter(function (t) { return t && typeof t === 'object' && typeof t.s === 'string' && t.id; }); s.ec = s.ec.filter(function (e) { return e && typeof e === 'object' && typeof e.s === 'string' && e.id; });
  return s;
};
SG.open = function (st) { return SG.ensure(st).th.filter(function (t) { return t.st === 'open'; }); };
SG.byId = function (st, id) { id = lc(id).replace(/^#/, '').trim(); return SG.ensure(st).th.filter(function (t) { return t.id === id; })[0] || null; };
SG.stems = function (s) { return G.MEM ? G.MEM.stems(s) : (lc(s).match(/[а-я]{5,}/g) || []).map(function (w) { return w.slice(0, 5); }); };
SG.find = function (st, ref) { // id or the words of an open thread
  var t = SG.byId(st, ref); if (t) return t; var q = SG.stems(ref).filter(function (w) { return w.length >= 4; }); if (!q.length) return null;
  var best = null, bs = 0, need = Math.min(2, q.length); SG.open(st).forEach(function (x) { var d = SG.stems(x.s + ' ' + (x.who || '')), n = q.filter(function (w) { return d.indexOf(w) >= 0; }).length, sc = n / Math.max(2, Math.min(q.length, d.length)); if (n >= need && sc > bs) { bs = sc; best = x; } });
  return bs >= 0.4 ? best : null;
};
SG.add = function (st, o) {
  var s = SG.ensure(st), txt = clean(o.s, 160); if (txt.length < 6) return null;
  var kind = o.kind ? SG.kind(o.kind) : 'hook', dup = SG.find(st, txt); if (dup && (dup.kind === kind || !o.kind)) { dup.u = st.turn || 0; if (o.who && !dup.who) dup.who = clean(o.who, 40); return dup; }
  s.seq++; var t = { id: 't' + s.seq, s: txt, kind: kind, who: clean(o.who || '', 40), hid: !!o.hid, h: clean(o.h || '', 400), t: st.turn || 0, u: st.turn || 0, d: st.day || 1, st: 'open', src: o.src || 'tag' };
  s.th.push(t);
  var open = SG.open(st); if (open.length > SG.MAX_OPEN) { var drop = open.filter(function (x) { return x.kind === 'hook'; })[0] || open[0]; drop.st = 'lost'; drop.end = st.turn || 0; }
  if (s.th.length > 90) s.th = s.th.filter(function (x) { return x.st === 'open'; }).concat(s.th.filter(function (x) { return x.st !== 'open'; }).slice(-40));
  return t;
};
SG.close = function (st, t, how, fail) { if (!t || t.st !== 'open') return false; t.st = fail ? 'fail' : 'done'; t.how = clean(how || '', 160); t.end = st.turn || 0; t.endDay = st.day || 1; var s = SG.ensure(st); if (s.focus && s.focus.k === 't' && s.focus.id === t.id) s.focus = null; return true; };
SG.ecAdd = function (st, o) {
  var s = SG.ensure(st), txt = clean(o.s, 200); if (txt.length < 8) return null;
  var same = s.ec.filter(function (e) { return e.st === 'wait' && lc(e.s) === lc(txt); })[0]; if (same) return same;
  s.seq++; var n = G.clamp(G.P.int(o.in, 5), 1, 60), e = { id: 'e' + s.seq, s: txt, who: clean(o.who || '', 40), due: (st.turn || 0) + n, dueDay: o.days ? (st.day || 1) + G.clamp(G.P.int(o.days, 1), 1, 30) : 0, t: st.turn || 0, st: 'wait', src: o.src || 'tag' };
  s.ec.push(e); var wait = s.ec.filter(function (x) { return x.st === 'wait'; }); if (wait.length > SG.MAX_EC) wait[0].st = 'gone';
  if (s.ec.length > 60) s.ec = s.ec.filter(function (x) { return x.st === 'wait'; }).concat(s.ec.filter(function (x) { return x.st !== 'wait'; }).slice(-20));
  return e;
};
SG.isDue = function (st, e) { return e.st === 'wait' && ((st.turn || 0) >= e.due || (e.dueDay && (st.day || 1) >= e.dueDay)); };
SG.due = function (st) { return SG.ensure(st).ec.filter(function (e) { return SG.isDue(st, e); }); };
// ---- personal threads from the background (visible to the player; the master also gets a private hint)
SG.BG = {
  acolyte: ['Отыскать наставника — брата Ивора: он ушёл в Вельмарку с поручением Скованного Солнца и перестал писать.', 'Ивор жив, но нашёл в старых книгах то, что Церковь прячет, и теперь сам в бегах. Следы — письмо, слух, знак Солнца, выцарапанный на стене, — пусть появляются там, где герой ищет знания или бывает в храмах.'],
  deserter: ['Полк ищет дезертиров. Где-то рядом сержант Вук, который видел, как ты ушёл.', 'Вук (44 года) не простил, но и сам замаран: продаёт казённое оружие. Встреча может кончиться петлёй, шантажом или союзом. Сначала пусть он мелькнёт в слухах, на солдатском постое, в лице за кабацким столом.'],
  leech: ['Учитель-лекарь Ермий оставил тебе недописанный рецепт против могильной хвори и исчез. Где он и чего не хватает в рецепте?', 'В рецепте не хватает одного средства, которое держат те, кто наживается на хвори. Ермий (61 год) жив и скрывается под чужим именем — в Вельграде или в монастыре. Нить может соединиться с линией «Могильная хворь», но не обязана.'],
  convict: ['Долг каторги: Хромой Сыч помог тебе бежать и однажды придёт за платой.', 'Сыч (52 года) потребует услуги, а не денег: что-то вынести, кого-то вытащить или убрать. Его человек найдёт героя в первом крупном поселении. Можно отработать, обмануть или сдать Сыча — у всего своя цена.'],
  puppeteer: ['Труппа «Пёстрый воз» сгинула в голодную зиму, но говорят, кто-то из неё жив и показывает твоих кукол на чужих ярмарках.', 'Выжила Зорица (24 года), младшая актриса труппы; она прибилась к опасным людям и торгует краденым. Ярмарки и переправы — Беловодье, Медянка, Курья Слобода — хорошие места для следа.'],
  scribe: ['Печать отлучённого аббатства: разгадать, за что изгнали братию и что скрыто в её ответе.', 'Аббатство переписывало запрещённую летопись о происхождении Вельмарки; печать — ключ к тайнику. Используй в библиотеках, монастырях, у учёных людей и столичных чиновников; за печатью охотятся и Церковь, и двор.'],
  gravedigger: ['Могила, которую ты закапывал последней, оказалась пустой. Кто вынес тело — и зачем?', 'Тела скупают для тёмных обрядов (свяжи с сектами и некромантами из контекста, если они есть). Пустые могилы, свежие следы волокуш и щедрые «покупатели» пусть попадаются на кладбищах, курганах и у могильщиков.'],
  smuggler: ['Груз, утопленный при облаве, принадлежал Речному братству. Братство считает, что ты должен ему двести золотых.', 'Братство напомнит о долге у воды: в Заводье, на переправах, в портовых кабаках. Долг можно выплатить, отработать или оспорить — облава случилась по доносу, и доносчик ещё жив.'],
  noble: ['Вернуть честь рода: имя твоего отца вычеркнули из гербовника по навету. Кто написал донос?', 'Донос написал человек, который теперь при дворе в Ауреле; доказательства хранит бывший управляющий рода. Перстень открывает двери знати, но и привлекает наёмных убийц.'],
  hunter: ['Зверь, задравший твоего напарника, ушёл в эти края. Его след ещё не остыл.', 'Это не просто зверь: проклятый человек или чудовище, которое можно связать с бедой какой-нибудь местности (волколак в Кривоборье подходит, но не обязательно). Следы: странные отпечатки, разодранная скотина, страх местных.'],
  informer: ['Кто-то из тех, на кого ты писал доносы, выжил — и узнал тебя.', 'Выживший — травник Евсей (47 лет), теперь при силе и деньгах; он может отомстить, шантажировать или простить за цену. Инквизиция тоже помнит, что ты ушёл с её тайнами.'],
  urchin: ['Найти Ласточку — названую сестру по сиротскому приюту, пропавшую в ночь, когда приют сгорел.', 'Ласточке теперь 20 лет; той ночью её увели люди, которые торгуют живым товаром для богатых покупателей. След ведёт через трущобы, Клоаку и тех, кто платит за молчание.']
};
SG.BG_WHO = { acolyte: 'брат Ивор', deserter: 'сержант Вук', leech: 'Ермий', convict: 'Хромой Сыч', smuggler: 'Речное братство', urchin: 'Ласточка' };
SG.personal = function (st) { var bg = st.pc && st.pc.bg, p = SG.BG[bg]; if (!p) return null; if (SG.ensure(st).th.some(function (t) { return t.src === 'bg'; })) return null; return SG.add(st, { s: p[0], kind: 'personal', h: p[1], src: 'bg', who: SG.BG_WHO[bg] || '' }); };
// ---- quests: which one moved last (for the focus) and which ones ended this turn
SG.qfp = function (q) { return (q.state || '') + '|' + (q.stage || 0) + '|' + ((q.notes || []).length) + '|' + (q.outcome ? 1 : 0); };
SG.scanQuests = function (st, changes) {
  var s = SG.ensure(st), ended = [];
  Object.keys(st.quests || {}).forEach(function (k) { var q = st.quests[k]; if (!q) return; var fp = SG.qfp(q), old = s.qfp[k]; if (old !== fp) { s.qt[k] = st.turn || 0; if (old && /^active/.test(old) && q.state !== 'active') ended.push(k); s.qfp[k] = fp; } });
  return ended;
};
// ---- the focus
SG.questStep = function (st, k) {
  var q = st.quests[k]; if (!q) return null; var L = q.line && G.QL ? G.QL.get(q.line) : null, step = '', where = '';
  if (L) { var n = Math.min(q.stage || 0, L.stages.length - 1), sg = L.stages[n]; step = sg.goal || ''; where = sg.where && G.W.regions[sg.where] ? G.W.regions[sg.where].name : ''; }
  else { var nt = Array.isArray(q.notes) && q.notes.length ? q.notes[q.notes.length - 1].s : ''; step = nt || (G.MEM ? G.MEM.sentences(q.desc || '')[0] || '' : q.desc || ''); where = q.where || ''; }
  return { k: 'q', id: k, title: q.title || k, step: cut(step, 160), where: cut(where, 60), line: !!L };
};
SG.focus = function (st) {
  var s = SG.ensure(st), f = s.focus;
  if (f && f.k === 'q' && st.quests[f.id] && st.quests[f.id].state === 'active') { var o = SG.questStep(st, f.id); o.pin = true; return o; }
  if (f && f.k === 't') { var t = SG.byId(st, f.id); if (t && t.st === 'open') return { k: 't', id: t.id, title: t.s, step: t.who ? 'связано с: ' + t.who : '', where: '', kind: t.kind, pin: true }; }
  if (f) s.focus = null;
  var act = Object.keys(st.quests || {}).filter(function (k) { return st.quests[k] && st.quests[k].state === 'active'; });
  if (act.length) { act.sort(function (a, b) { return (s.qt[b] || 0) - (s.qt[a] || 0) || (st.quests[b].line ? 1 : 0) - (st.quests[a].line ? 1 : 0); }); return SG.questStep(st, act[0]); }
  var th = SG.open(st).filter(function (t) { return !t.hid; }).sort(function (a, b) { var pa = /goal|personal|promise/.test(a.kind) ? 1 : 0, pb = /goal|personal|promise/.test(b.kind) ? 1 : 0; return pb - pa || b.u - a.u; })[0];
  if (th) return { k: 't', id: th.id, title: th.s, step: th.who ? 'связано с: ' + th.who : '', where: '', kind: th.kind };
  if (st.ambition) return { k: 'a', id: 'ambition', title: st.ambition, step: '', where: '' };
  return null;
};
SG.pin = function (st, k, id) { var s = SG.ensure(st); if (!k) { s.focus = null; return true; } if (k === 'q' && !(st.quests[id] && st.quests[id].state === 'active')) return false; if (k === 't' && !(SG.byId(st, id) && SG.byId(st, id).st === 'open')) return false; s.focus = { k: k, id: id, pin: true, t: st.turn || 0 }; return true; };
// ---- tempo
SG.PHASES = {
  prolog: ['Пролог', 'покажи мир через героя и его прошлое; дай две-три зацепки разного рода (человек с бедой, слух, опасность, личная нить), ничего не навязывай. Знакомь с людьми, у которых есть своё дело.'],
  setup: ['Завязка', 'углубляй то, за что герой взялся: люди, места и вопросы этой нити; каждая сцена что-то открывает. Новые зацепки — редко и по делу.'],
  rising: ['Нарастание', 'усложняй: соперники действуют, цена растёт, старые нити и обещания возвращаются, решения героя аукаются. Давай выбор, где нет чистого ответа.'],
  climax: ['Кульминация', 'ставки на пределе: собирай нити вместе, противник показывает себя, у ошибок необратимые последствия. Сцены плотные, без воды.'],
  aftermath: ['Развязка', 'покажи последствия сделанного: кто благодарен, кто зол, что изменилось в месте. Дай передышку; из итога пусть прорастёт новая зацепка.']
};
SG.phase = function (st) {
  var s = SG.ensure(st), qs = st.quests || {}, keys = Object.keys(qs), act = keys.filter(function (k) { return qs[k] && qs[k].state === 'active'; }), done = keys.filter(function (k) { return qs[k] && qs[k].state === 'done'; });
  var recentEnd = keys.some(function (k) { return qs[k] && qs[k].state !== 'active' && (s.qt[k] || -99) >= (st.turn || 0) - 4 && (s.qt[k] || 0) > 0; });
  if (recentEnd) return 'aftermath';
  var climax = act.some(function (k) { var q = qs[k], L = q.line && G.QL ? G.QL.get(q.line) : null; return L && (q.stage || 0) >= L.stages.length - 1; });
  if (climax) return 'climax';
  if ((st.turn || 0) <= 5 && !done.length && SG.open(st).filter(function (t) { return t.src !== 'bg'; }).length < 2) return 'prolog';
  if ((st.pc && st.pc.lvl >= 4) || done.length >= 2 || (st.day || 1) >= 8 || act.some(function (k) { return (qs[k].stage || 0) >= 2; })) return 'rising';
  return 'setup';
};
// ---- touching threads: the person or the words of a thread came up in this turn
SG.whoIn = function (who, text) { // a person (or a band) of a thread named in a text, in any case form; short names like «Сыч» or «Вук» too
  var low = lc(text), ws = String(who || '').replace(/[«»"(),.;:!?]/g, ' ').split(/[\s\-]+/).filter(function (w) { return w.length >= 3 && !(G.DLG && G.DLG.TITLE.test(w)); });
  return ws.some(function (w) { if (G.DLG && G.DLG.tokRe) return new RegExp(G.DLG.tokRe(w)).test(low); return low.indexOf(lc(w).slice(0, Math.max(3, w.length - 1))) >= 0; });
};
SG.touch = function (st, text) {
  var d = SG.stems(text), low = lc(text); if (!d.length) return [];
  var hit = []; SG.open(st).forEach(function (t) { var whoHit = t.who && SG.whoIn(t.who, text); var ws = SG.stems(t.s).filter(function (w) { return w.length >= 5; }), n = ws.filter(function (w) { return d.indexOf(w) >= 0; }).length;
    if (whoHit || n >= 2 || low.indexOf('#' + t.id) >= 0) { t.u = st.turn || 0; hit.push(t.id); } });
  return hit;
};
// ---- tags
G.P.TAGS.THREAD = 'THREAD'; G.P.TAGS['НИТЬ'] = 'THREAD'; G.P.TAGS.ECHO = 'ECHO'; G.P.TAGS['ОТГОЛОСОК'] = 'ECHO'; G.P.TAGS['ПОСЛЕДСТВИЕ'] = 'ECHO'; G.P._tn = null;
SG.validate = function (st, tags, out) {
  var ops = [];
  tags.forEach(function (t) {
    if (t.tag !== 'THREAD' && t.tag !== 'ECHO') return; var a = t.args || { _pos: [] }, pos = (a._pos || []).filter(function (x) { return !/=/.test(x); });
    if (t.tag === 'THREAD') {
      var close = a.done || a.close || a.resolve || a.закрыть || a.готово || a.решено, fail = a.fail || a.провал || a.lost, upd = a.upd || a.touch || a.update || a.обновить;
      if (close || fail) { var ref = close || fail, th = SG.find(st, ref); if (!th) { out.rejected.push('THREAD: нить «' + clean(ref, 40) + '» не найдена среди открытых'); return; } ops.push({ op: fail ? 'fail' : 'done', id: th.id, how: a.how || a.note || a.итог || pos[0] || '' }); return; }
      if (upd) { var tu = SG.find(st, upd); if (tu) ops.push({ op: 'upd', id: tu.id, note: a.note || pos[0] || '' }); return; }
      var txt = a.add || a.new || a.text || a.текст || pos.map(function (x) { return x.replace(/^\+/, ''); }).join(' ');
      if (!txt || clean(txt, 160).length < 6) { out.rejected.push('THREAD: add="что именно"'); return; }
      ops.push({ op: 'add', s: txt, kind: a.kind || a.type || a.вид || '', who: a.who || a.npc || a.кто || '', hid: /^(1|yes|да|true)$/i.test(a.hidden || a.secret || a.скрыто || '') });
      return; }
    var dn = a.done || a.close || a.готово; if (dn) { var e0 = SG.ensure(st).ec.filter(function (e) { return e.id === lc(dn).replace(/^#/, '') && e.st === 'wait'; })[0]; if (e0) ops.push({ op: 'ecdone', id: e0.id }); return; }
    var et = a.text || a.what || a.что || pos.join(' '); if (!et || clean(et, 200).length < 8) { out.rejected.push('ECHO: "что случится" и in=<ходов>'); return; }
    ops.push({ op: 'ecadd', s: et, in: a.in || a.через || a.turns || 5, days: a.days || a.d || a.дней || '', who: a.who || a.кто || '' });
  });
  var adds = 0; ops = ops.filter(function (o) { if (o.op === 'add' || o.op === 'ecadd') { adds++; if (adds > 3) { out.rejected.push('THREAD/ECHO: не больше трёх новых за ход'); return false; } } return true; });
  if (ops.length) out.saga = ops;
};
SG.apply = function (st, v, ch) {
  (v.saga || []).forEach(function (o) {
    if (o.op === 'add') { var t = SG.add(st, { s: o.s, kind: o.kind, who: o.who, hid: o.hid }); if (t && t.t === (st.turn || 0) && !t.hid && t.src === 'tag') ch.push('🧵 нить: ' + cut(t.s, 60)); }
    else if (o.op === 'done' || o.op === 'fail') { var th = SG.byId(st, o.id); if (SG.close(st, th, o.how, o.op === 'fail') && !th.hid) { ch.push((o.op === 'fail' ? '✗ нить оборвалась: ' : '✔ нить закрыта: ') + cut(th.s, 60)); st.journal.push({ t: 'quest', s: (o.op === 'fail' ? 'Нить оборвалась: ' : 'Нить закрыта: ') + cut(th.s, 90) + (th.how ? ' — ' + th.how : '') }); } }
    else if (o.op === 'upd') { var tu = SG.byId(st, o.id); if (tu) { tu.u = st.turn || 0; if (o.note) tu.note = clean(o.note, 160); } }
    else if (o.op === 'ecadd') SG.ecAdd(st, { s: o.s, in: o.in, days: o.days, who: o.who });
    else if (o.op === 'ecdone') { var e = SG.ensure(st).ec.filter(function (x) { return x.id === o.id; })[0]; if (e) { e.st = 'done'; e.end = st.turn || 0; } }
  });
};
var _val = G.P.validate; G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { if (st && st.pc && out) SG.validate(st, tags || [], out); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _apply = G.P.apply; G.P.apply = function (st, v) { var ch = _apply.apply(this, arguments); try { if (st && st.pc && v && v.saga) SG.apply(st, v, ch); } catch (e) { if (G.DEBUG) throw e; } return ch; };
// ---- after a turn: touches, the engine's own echoes, expiry
SG.snap = function (st) { return { dead: Object.keys(st.dead || {}), rel: G.clone(st.npcRel || {}), bond: G.clone(st.bond || {}) }; };
SG.after = function (st, before, text) {
  var s = SG.ensure(st), turn = st.turn || 0, h = function (n) { return 3 + ((turn * 7 + n) % 4); };
  SG.touch(st, text);
  SG.scanQuests(st).forEach(function (k, i) { var q = st.quests[k]; if (!q) return; if (q.state === 'done') SG.ecAdd(st, { s: 'Весть о том, чем кончилось «' + cut(q.title, 50) + '»' + (q.outcome ? ' (' + cut(q.outcome, 60) + ')' : '') + ', расходится: кто-то благодарен, кто-то завидует или зол, находятся новые просители', in: h(i), src: 'engine' }); });
  Object.keys(st.dead || {}).forEach(function (k, i) { if (before.dead.indexOf(k) >= 0) return; var d = st.dead[k]; if (!d || !d.name) return; SG.ecAdd(st, { s: 'Гибель ' + cut(d.name, 40) + ' не проходит бесследно: близкие, люди или покровители покойного узнают и действуют (горе, поиск виновного, месть, дележ наследства)', who: d.name, in: h(i + 2), src: 'engine' }); });
  Object.keys(st.npcRel || {}).forEach(function (k, i) { var a = before.rel[k] || 0, b = st.npcRel[k] || 0, n = G.W.npcs[k]; if (!n) return;
    if (b <= -3 && a > -3) SG.ecAdd(st, { s: n.name + ' не забывает обиды и действует против героя по-своему — слухом, доносом, ловушкой или открыто', who: n.name, in: 4 + (turn % 5), src: 'engine' });
    if (b >= 4 && a < 4) SG.ecAdd(st, { s: n.name + ' помнит добро и сам(а) делает шаг навстречу: весть, помощь, просьба о доверии', who: n.name, in: 3 + (turn % 4), src: 'engine' }); });
  Object.keys(st.bond || {}).forEach(function (k) { var a = before.bond[k] || 0, b = st.bond[k] || 0, n = G.W.npcs[k]; if (n && b >= 5 && a < 5) SG.ecAdd(st, { s: n.name + ' ищет повода снова увидеть героя', who: n.name, in: 3 + (turn % 3), src: 'engine' }); });
  s.ec.forEach(function (e) { if (SG.isDue(st, e) && turn - Math.max(e.due, 0) > 8) { e.st = 'gone'; e.end = turn; } });
  SG.open(st).forEach(function (t) { if (t.kind === 'hook' && turn - t.u > 60) { t.st = 'lost'; t.end = turn; } });
};
// ---- world impulses
SG.HAPPEN = [
  'кто-то просит у героя помощи — мелкое, но срочное дело (пропажа, долг, хворь, страх), за которым может тянуться что-то большее',
  'у «{sight}» вспыхивает ссора или драка местных; её можно разнять, использовать или пройти мимо',
  'за героем кто-то следит — тень, взгляд, шаги; кто и зачем, реши по нитям, врагам и фракциям из контекста',
  'гонец, бродяга или попутчик приносит весть из другого края Вельмарки, которая касается знакомых герою людей, мест или легенд',
  'у «{sight}» случается что-то необычное — знамение, находка, странный звук, беда, — и люди вокруг реагируют по-разному',
  'кто-то узнаёт героя по его делам и слухам о нём — с благодарностью, страхом, просьбой или злобой',
  'торговец, бродячий лекарь или сказитель предлагает что-то необычное — вещь, знание, услугу — за свою цену',
  'погода, ночь, колокол, облава или патруль меняют обстановку и заставляют решить, что делать дальше'
];
SG.impulse = function (st) {
  var s = SG.ensure(st), turn = st.turn || 0; if (st.combat || st.scene || st.pendingRoll || turn < 4) return null;
  if (turn - (s.imp || 0) < 7 + (turn % 4)) return null;
  if (G.DLG && G.DLG.cur && G.DLG.cur(st, 1)) return null; // a conversation is going on: no interruptions
  var due = SG.due(st)[0]; if (due) return null; // due echoes are already in the context
  var pick = null, stale = SG.open(st).filter(function (t) { return !t.hid && /promise|debt|threat|grudge|personal|favor/.test(t.kind) && turn - t.u >= 15; }).sort(function (a, b) { return a.u - b.u; })[0];
  if (stale) pick = 'Нить «' + cut(stale.s, 100) + '» (#' + stale.id + ') давно молчит: пусть мир напомнит о ней — человек, весть, след, последствие промедления.';
  if (!pick) { var here = G.MAP ? G.MAP.here(st) : '', friend = Object.keys(st.npcRel || {}).filter(function (k) { var n = G.W.npcs[k]; return n && (st.npcRel[k] >= 3 || (st.bond || {})[k] >= 4) && !(st.dead || {})[k] && (G.W.regions[st.region].npcs || []).indexOf(k) >= 0; })[0];
    if (friend && turn % 2 === 0) pick = G.W.npcs[friend].name + ' сам(а) ищет встречи с героем — у него (неё) свои причины: новость, просьба, предупреждение или просто доверие.'; }
  if (!pick && G.QL) { var heard = G.QL.here(st)[0]; if (heard && G.W.npcs[heard.giver] && turn % 3 !== 0) pick = G.W.npcs[heard.giver].name + ' или человек от него (неё) ищет того, кто возьмётся за дело: ' + cut(heard.teaser || heard.hook || '', 140); }
  if (!pick) { var reg = G.W.regions[st.region] || {}, sights = reg.sights || [], sight = sights.length ? sights[(turn * 3) % sights.length] : 'площади', tpl = SG.HAPPEN[(turn * 5 + String(st.region).length) % SG.HAPPEN.length]; pick = tpl.replace('{sight}', String(sight).replace(/\s*\(.*\)$/, '')) + '.'; }
  s.imp = turn; s.impNow = { t: turn, s: pick }; return pick;
};
// ---- the master's context
SG.age = function (st, t) { var n = (st.turn || 0) - t; return n <= 0 ? 'этот ход' : n === 1 ? 'ход назад' : n + ' ' + (G.CX && G.CX.plural ? G.CX.plural(n, 'ход', 'хода', 'ходов') : 'ходов') + ' назад'; };
SG.block = function (st) {
  var s = SG.ensure(st), out = [], ph = SG.PHASES[SG.phase(st)], f = SG.focus(st), turn = st.turn || 0;
  out.push('ТЕМП ИСТОРИИ: ' + ph[0] + ' — ' + ph[1]);
  if (f) out.push('ФОКУС ИГРОКА (' + (f.pin ? 'игрок сам выбрал эту нить главной' : 'то, чем герой занимался последним') + '): «' + cut(f.title, 120) + '»' + (f.step ? ' — следующий шаг: ' + f.step : '') + (f.where ? ' (где: ' + f.where + ')' : '') + '. Держи эту нить живой: если герой занят ею — веди к следующему шагу ясно и последовательно; если отвлёкся — играй то, что он делает, а нить пусть тлеет и усложняется (соперник опережает, цена растёт, приходит весть). Не тащи героя силой.');
  var open = SG.open(st);
  if (open.length) out.push('НИТИ СЮЖЕТА (открытые; возвращай их в историю, особенно давние; закрывай тегом [THREAD done=<id> how="…"], когда разрешились):\n' + open.slice(-18).map(function (t) { var K = SG.KINDS[t.kind] || SG.KINDS.hook, idle = turn - t.u; return '- #' + t.id + ' [' + K.ru + (t.who ? ' · ' + t.who : '') + (t.hid ? ' · скрыто от героя' : '') + '] ' + t.s + (t.note ? ' (последнее: ' + t.note + ')' : '') + ' — ' + (idle >= 15 ? 'молчит ' + idle + ' ходов, пора напомнить' : 'с хода ' + t.t) + (t.h ? '\n  (только для мастера: ' + t.h + ')' : ''); }).join('\n'));
  var due = SG.due(st), wait = s.ec.filter(function (e) { return e.st === 'wait' && !SG.isDue(st, e); });
  if (due.length || wait.length) out.push('ОТГОЛОСКИ (последствия поступков героя):' + (due.length ? '\n' + due.map(function (e) { return '- #' + e.id + ' ПОРА: ' + e.s + (e.who ? ' (' + e.who + ')' : '') + ' — вплети в ближайшие ходы, когда это логично (если герой далеко — пусть весть догонит его), и отметь [ECHO done=' + e.id + ']'; }).join('\n') : '') + (wait.length ? '\n- ещё ждут своего часа: ' + wait.length + ' (не раскрывай заранее)' : ''));
  if (s.impNow && s.impNow.t === turn) out.push('МИР НЕ СТОИТ НА МЕСТЕ (импульс движка на этот ход; вплети одной-двумя деталями, если сцена позволяет; не обрывай разговор и не решай за героя): ' + s.impNow.s);
  return out.join('\n');
};
SG.lite = function (st) {
  var f = SG.focus(st), open = SG.open(st).slice(-6), due = SG.due(st).slice(0, 2), out = [];
  if (f) out.push('ФОКУС: «' + cut(f.title, 90) + '»' + (f.step ? ' — ' + cut(f.step, 100) : ''));
  if (open.length) out.push('НИТИ: ' + open.map(function (t) { return '#' + t.id + ' ' + cut(t.s, 70); }).join('; '));
  if (due.length) out.push('ПОРА: ' + due.map(function (e) { return '#' + e.id + ' ' + cut(e.s, 90); }).join('; '));
  return cut(out.join('\n'), 900);
};
var _ctx = G.PR.context; G.PR.context = function (st) {
  var s = _ctx.apply(this, arguments);
  try { var b = SG.block(st); if (b) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; }
  return s;
};
// ---- the DM loop
var _run = G.DM.run; G.DM.run = function (st, hooks, fresh) {
  var before = null;
  try { SG.ensure(st); before = SG.snap(st); if (fresh) SG.impulse(st); } catch (e) { if (G.DEBUG) throw e; }
  return Promise.resolve(_run.apply(this, arguments)).then(function (r) {
    try { if (before) { var last = (st.log || []).filter(function (l) { return l.t === 'dm'; }).slice(-1)[0]; SG.after(st, before, (fresh ? (st.lastInput || '') + ' ' : '') + (last ? last.s : '')); } } catch (e) { if (G.DEBUG) throw e; }
    return r;
  });
};
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { SG.ensure(st); SG.personal(st); SG.scanQuests(st); } catch (e) { if (G.DEBUG) throw e; } return st; };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { var had = !!r.saga; SG.ensure(r); if (!had) { SG.personal(r); SG.scanQuests(r); } } } catch (e) { if (G.DEBUG) throw e; } return r; };
// ---- the rules for the master
SG.DOC = [
'',
'## ПОСЛЕДОВАТЕЛЬНОСТЬ, НИТИ И ПОСЛЕДСТВИЯ',
'- Каждый ход продолжает предыдущий: то же время, место и люди, на той же реплике, где остановились. Сцена меняется, только когда её меняет игрок или событие логично вытекает из уже показанного. Никаких скачков, телепортов собеседника и забытых вопросов.',
'- Причина → следствие: что герой сделал, то и аукается — сразу или позже. Если поступок должен вернуться потом, назначь отголосок [ECHO]. Ни одно обещание, долг, обида или спасённая жизнь не исчезает бесследно.',
'- Нити (обещания, долги, услуги, угрозы, загадки, обиды, зацепки, цели) живут в блоке «НИТИ СЮЖЕТА». Возвращай их в историю, особенно давние; не плоди одинаковых; закрывай, когда разрешились. Личная нить героя (из его прошлого) проявляется постепенно, к месту, кусочками.',
'- ФОКУС игрока — главная нить сейчас: веди её ясно, шаг за шагом, чтобы игрок всегда понимал, что дальше и где это искать (через людей, следы и вести в мире, а не через подсказки и списки). Но свобода важнее: если игрок занялся другим — это тоже история, а фокус тлеет и усложняется.',
'- Вариативность: у каждой проблемы несколько путей — сила, слово, хитрость, деньги, магия, связи, отказ. Мир честно отвечает на выбранный путь, и разные пути ведут к разным последствиям. Не повторяй одинаковых сцен, реплик, эпитетов и поворотов; NPC удивляют, но остаются собой.',
'- Взаимодействие: мир откликается на действия героя деталями — предметы можно взять, сломать, использовать; люди замечают, реагируют, вмешиваются, приходят сами. Дай почувствовать, что герой влияет на место.',
'- Темп задан блоком «ТЕМП ИСТОРИИ»: пролог знакомит, завязка углубляет, нарастание усложняет, кульминация собирает нити, развязка показывает последствия.',
'[THREAD add="кратко: что за нить" kind=<promise|debt|favor|threat|mystery|grudge|hook|goal> who="Имя"] — новая нить (обещание героя, долг, чужая просьба, угроза, загадка…); hidden=1 — если герой о ней не знает. [THREAD done=<id> how="чем кончилось"] / [THREAD fail=<id> how="…"] — нить разрешилась или оборвалась. Не больше трёх новых за ход.',
'[ECHO in=<через сколько ходов, 2–40> "что случится" who="Имя"] — отложенное последствие поступка героя (пощажённый бандит вернётся, обманутый торговец донесёт). [ECHO done=<id>] — отголосок сыгран.'
].join('\n');
SG.LITE = 'НИТИ И ПОСЛЕДСТВИЯ: продолжай с того же места; возвращай старые нити; [THREAD add="…" kind=… who="…"] / [THREAD done=<id>]; [ECHO in=<ходов> "что случится"].';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + SG.DOC;
})();
