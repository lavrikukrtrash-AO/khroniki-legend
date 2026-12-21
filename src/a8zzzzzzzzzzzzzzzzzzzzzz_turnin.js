// a8zzzzzzzzzzzzzzzzzzzzzz_turnin: v0.9.2 «Сдать квест». The player turns in an active quest with a button; the game decides whether it
// is done or failed from the road the hero actually walked.
//  - The engine gathers what the save knows about the quest: its goal, the giver (alive or dead, here or far), the stages of a
//    «Хроники» line, the progress notes, the quest items the hero carries, and what happened since it was taken: the journal, the
//    master's own text of those turns (the window and the archive), sentences that name the quest, its goal or its giver.
//  - From that it makes its own estimate (signs of success and of failure, the work recorded or nothing done at all) and hands the
//    whole file to the master in a turn of its own: the master plays the turn-in and rules with [QUEST done=…] or [QUEST fail=…],
//    judging by what really happened, never by what the player claims.
//  - A «Хроники» line can be counted only from its last stage (the plague: only after the cathedral); a «done» before that is refused.
//  - Whatever the master writes, the quest is closed in that turn: if no ruling came, the engine's estimate decides (a line gets its
//    ending by the words of the story, an ordinary quest a little experience if the master paid nothing).
//  - The result is shown as a line in the story: counted ✔ or not counted ✗, and why.
(function () {
var QV = G.QV = {};
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var cut = function (s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/[\s,;:—-]+$/, '') + '…'; };
var clean = function (s, n) { return cut(String(s == null ? '' : s).replace(/\[[^\]]{0,600}\]/g, ' ').replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, ''), n || 200); };
var sents = function (s) { return String(s || '').match(/[^.!?…]+[.!?…]+[»"]?|[^.!?…]+$/g) || []; };

// words of success and of failure, read in the story's sentences about this quest (never in the player's own words)
// (past and done forms only: «принеси», «найди», «выполни» are requests, not deeds)
QV.OK_RE = /(выполнен|выполнил|сделано|сделал[аи]?(?![а-яё])|справил(ся|ась|ись)|убил[аи]?(?![а-яё])|убит[аоы]?(?![а-яё])|сразил|повержен|зарубил|прикончил|спас(ла|ли|ен|ена|ены)?(?![а-яё])|спас[её]н|освободил|освобожд[её]н|вызволил|нашл[аи](?![а-яё])|наш[её]л(?![а-яё])|найден|отыскал|вернул[аи]?(?![а-яё])|возвращ[её]н|принес(ла|ли)(?![а-яё])|пр[ие]н[её]с(?![а-яё])|доставил|отдал[аи]?(?![а-яё])|передал[аи]?(?![а-яё])|раскрыл|разгадал|выяснил|узнал[аи]? правду|изгнал|уничтожил|уничтожен|победил|договорил(ся|ась|ись)|уговорил|исцелил|вылечил|запечатал|наград|благодарит|благодарю|расплатил|отсчитывает|по рукам|работа сделана)/;
QV.BAD_RE = /(провал|не успел|не успела|опоздал|слишком поздно|сбежал[аи]?(?![а-яё])|скрыл(ся|ась)|упустил|ушёл от|ушел от|потерял[аи]?(?![а-яё])|отказал|сорвал|сорвалось|не удалось|не вышло|бросил[аи]? (дело|задани|поиск)|обманул|предал|пустые руки|пустыми руками|ни с чем|не та(?![а-яё])|не тот(?![а-яё]))/;
// a light stem: one common ending off, then five letters («смена», «смену», «сменой» → «смен»)
QV.ENDS = /(иями|ями|ами|ого|его|ому|ему|ыми|ими|ой|ей|ою|ею|ом|ем|ам|ям|ах|ях|ов|ев|ую|юю|ая|яя|ое|ее|ые|ие|ый|ий|ым|им|их|ых|а|я|у|ю|е|ы|и|о|ь)$/;
QV.STOP = { 'этот': 1, 'того': 1, 'кого': 1, 'чтобы': 1, 'задан': 1, 'квест': 1, 'просит': 1, 'проси': 1, 'нужно': 1, 'найти': 1, 'найди': 1, 'котор': 1, 'когда': 1, 'тольк': 1, 'потом': 1 };
QV.stems = function (s) { return lc(s).split(/[^а-яa-z0-9]+/).filter(function (w) { return w.length >= 4; }).map(function (w) { var b = w.replace(QV.ENDS, ''); return (b.length >= 4 ? b : w).slice(0, 5); }).filter(function (w) { return !QV.STOP[w]; }); };
QV.DELIVER_RE = /(принес|принест|достав|отнес|отнест|верн|передай|передать|добыть|добуд|раздобы)/;

// ---------------------------------------------------------------- what the save knows
QV.quest = function (st, k) { var q = st && st.quests && st.quests[k]; return q && typeof q === 'object' ? q : null; };
QV.title = function (q) { return q ? (G.N && G.N.isId && G.N.isId(q.title) ? G.N.humanize(q.title) : String(q.title || '')) : ''; };
QV.can = function (st, k) {
  var q = QV.quest(st, k); if (!q || q.state !== 'active') return { ok: false, why: 'это задание уже закрыто' };
  if (st.ended) return { ok: false, why: 'история окончена' };
  if (st.combat) return { ok: false, why: 'сначала закончи бой' };
  if (st.scene) return { ok: false, why: 'сначала закончи сцену' };
  if (st.pendingRoll) return { ok: false, why: 'сначала брось кости или передумай' };
  return { ok: true };
};
QV.line = function (st, q) {
  var L = q && q.line && G.QL ? G.QL.get(q.line) : null; if (!L) return null;
  var m = L.stages.length, n = Math.min(Math.max(0, Math.floor(+q.stage || 0)), m - 1);
  var ok = L.plague ? !!((st.milestones && st.milestones.m5_cathedral) || (G.QL.plEndOk && G.QL.plEndOk(st, null))) : n >= m - 1; // v0.9.5: the plague closes once the story got far enough
  return { L: L, n: n, m: m, ok: ok, goal: L.stages[n].goal, need: L.plague ? 'двух нитей, правды о Чаше или катакомб' : 'последнего этапа (' + m + ' из ' + m + ')' };
};
QV.giver = function (st, q) {
  var name = String(q.giver || '').trim(); if (!name && q.line && G.QL) { var L = G.QL.get(q.line); name = L ? G.QL.giverName(L) : ''; } if (!name) return null;
  var dead = !!(G.DT && G.DT.find && G.DT.find(st, name)), w = G.NP && G.NP.worldBy ? G.NP.worldBy(name) : null, here = false;
  if (w) { if ((st.dead || {})[w.id]) dead = true; here = ((G.W.regions[st.region] || {}).npcs || []).indexOf(w.id) >= 0; }
  else { var node = G.MAP ? G.MAP.here(st) : '', F = G.FK ? G.FK.first(name) : name.split(' ')[0], p = G.FK && G.FK.byFirst ? G.FK.byFirst(st, F) : null;
    if (p) here = (p.moved || p.node) === node; else { var m = (st.minor || {})[name]; if (m && m.node) here = m.node === node; } }
  return { name: name, dead: dead, here: here };
};
// the words that name this quest: its title, the giver, the quest items; the goal's words count when two of them meet
//  (the giver's name alone makes a sentence context for the master, not a sign of success or failure)
QV.keys = function (st, q, k) {
  var uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };
  var giver = q.giver || (q.line && G.QL && G.QL.get(q.line) ? G.QL.giverName(G.QL.get(q.line)) : '');
  var gv = QV.stems(String(giver).split(/\s+/).filter(function (w) { return /^[А-ЯЁ]/.test(w) && !(G.DLG && G.DLG.TITLE.test(w)); }).join(' '));
  var items = G.QD && G.QD.items ? G.QD.items(st, k) : [], main = uniq(QV.stems(QV.title(q)).concat(QV.stems(items.join(' '))));
  return { main: main, giver: gv.filter(function (x) { return main.indexOf(x) < 0; }), goal: uniq(QV.stems(q.desc || '')).filter(function (x) { return main.indexOf(x) < 0 && gv.indexOf(x) < 0; }).slice(0, 18) };
};
QV.hits = function (keys, s) { // 2: about the quest itself, 1: only its giver, 0: nothing
  var w = QV.stems(s), n = function (a) { return a.filter(function (x) { return w.indexOf(x) >= 0; }).length; };
  return n(keys.main) >= 1 || n(keys.goal) >= 2 ? 2 : n(keys.giver) >= 1 ? 1 : 0;
};
// the turn the quest was taken: kept since 0.9.2, else the journal's «Новое задание» line (stamped with its turn)
QV.t0 = function (st, q) {
  if (q.tn != null && isFinite(+q.tn)) return +q.tn; var t = lc(QV.title(q)), out = null;
  (st.journal || []).forEach(function (j) { if (out == null && j && j.tn != null && /^(новое задание|взято задание)/i.test(j.s || '') && lc(j.s).indexOf(t) >= 0) out = +j.tn; });
  return out;
};
// what happened since the quest was taken: [{t, d, s, src}] (the master's text, the journal, the notes; never the player's words)
QV.since = function (st, q) {
  var t0 = QV.t0(st, q), d0 = +q.day || 1, out = [], seen = {};
  var after = function (t, d) { return t0 != null && t != null ? t > t0 : (d || 0) >= d0; }; // the turn that gave the quest is not its road
  var put = function (t, d, s, src) { s = clean(s, 2000); if (!s) return; var key = s.slice(0, 80); if (seen[key]) return; seen[key] = 1; out.push({ t: t, d: d, s: s, src: src }); };
  var m = st.mem; if (m && Array.isArray(m.arch)) m.arch.forEach(function (e) { if (e && e.m && after(e.t, e.d)) put(e.t, e.d, e.m, 'arch'); });
  var tn = null, dn = null; (st.history || []).forEach(function (x) { if (!x || typeof x.content !== 'string') return; if (x.role === 'user') { if (x.tn != null) { tn = x.tn; dn = x.d; } return; }
    if (x.role === 'assistant' && tn != null && after(tn, dn)) put(tn, dn, x.content, 'story'); });
  (st.journal || []).forEach(function (j) { if (j && j.s && j.t !== 'lvl' && after(j.tn, j.d)) put(j.tn, j.d, j.s, 'journal'); });
  (Array.isArray(q.notes) ? q.notes : []).forEach(function (n) { if (n && n.s) put(null, n.d, n.s, 'note'); });
  return out;
};
// the engine's own judgement: {verdict, score, why[], facts[], ok[], bad[], line, giver, items}
QV.judge = function (st, k) {
  var q = QV.quest(st, k); if (!q) return null;
  var keys = QV.keys(st, q, k), facts = [], ok = [], bad = [], okS = [], badS = [], strong = 0;
  QV.since(st, q).forEach(function (e) {
    sents(e.s).forEach(function (s0) { var s = s0.trim(); if (s.length < 6) return; var h = e.src === 'note' ? 2 : QV.hits(keys, s); if (!h) return;
      if (e.src === 'journal' && /^(новое задание|задание обновлено|взято задание)/i.test(s)) return;
      var l = lc(s), o = QV.OK_RE.test(l), b = QV.BAD_RE.test(l);
      facts.push({ d: e.d, s: cut(s, 220), src: e.src }); if (h < 2) return; strong++; if (o && !b) { ok.push(s); if (e.src !== 'note') okS.push(s); } else if (b && !o) { bad.push(s); if (e.src !== 'note') badS.push(s); } });
  });
  var line = QV.line(st, q), giver = QV.giver(st, q), items = G.QD && G.QD.items ? G.QD.items(st, k) : [], notes = (Array.isArray(q.notes) ? q.notes : []).length;
  var score = 0, why = [], verdict, pos = [], neg = [];
  // what the story shows (plain quests are judged by this alone)
  if (notes) { score += Math.min(3, notes); pos.push('дело продвигалось (' + (q.notes[q.notes.length - 1] || {}).s + ')'); }
  if (ok.length) { score += Math.min(4, 1 + ok.length); if (okS.length) pos.push('в истории: «' + cut(okS[okS.length - 1], 90) + '»'); } // (a note is quoted once, above)
  if (bad.length) { score -= Math.min(4, 1 + bad.length); neg.push(badS.length ? 'в истории: «' + cut(badS[badS.length - 1], 90) + '»' : 'дело не задалось (' + cut(bad[bad.length - 1], 90) + ')'); }
  if (items.length) { var dl = QV.DELIVER_RE.test(lc(q.desc + ' ' + QV.title(q))); score += dl ? 2 : 1; pos.push('при герое предметы задания: ' + items.join(', ')); }
  if (giver && giver.dead) { score -= 3; neg.push('заказчик (' + giver.name + ') мёртв'); }
  else if (giver && giver.here) { score += 1; pos.push('заказчик на месте'); }
  if (!strong && !notes) { score -= 3; neg.push('с тех пор, как квест взят, по нему ничего не сделано'); }
  if (line) {
    // v0.9.6: a «Хроники» line is counted at its last stage — or when the story plainly got there although the stages lagged behind
    // (the master forgot [QUEST step]): the line's creature beaten or talked down, or the story shows the work done
    var beat = !!(st.flags && st.flags[line.L.id + '_beat']), ev = !line.ok && !line.L.plague && (score >= (line.n >= 1 ? 3 : 4) || (beat && score >= 1));
    verdict = line.ok || ev ? 'done' : 'failed';
    if (line.ok) why.push(line.L.plague ? (st.milestones && st.milestones.m5_cathedral ? 'собор пройден' : 'сюжет мора дошёл до развязки') : 'дело дошло до последнего этапа: «' + line.goal.replace(/\.$/, '') + '»');
    else if (ev) why = ['этапы отстали (сейчас ' + (line.n + 1) + ' из ' + line.m + '), но по истории дело сделано'].concat(beat ? ['противник линии повержен'] : [], pos);
    else why = ['сейчас этап ' + (line.n + 1) + ' из ' + line.m + ' («' + line.goal.replace(/\.$/, '') + '»), а засчитать можно только с ' + line.need].concat(neg);
    score = line.ok ? 3 : ev ? score : -3;
  } else {
    verdict = score >= 2 ? 'done' : 'failed'; why = verdict === 'done' ? pos.concat(neg) : neg.concat(pos);
  }
  return { k: k, title: QV.title(q), verdict: verdict, score: score, strong: strong, why: why, facts: facts.slice(-10), ok: ok.slice(-4), bad: bad.slice(-4), line: line, giver: giver, items: items };
};

// ---------------------------------------------------------------- the turn of the turn-in
QV.TEXT = function (title) { return 'Сдаю квест «' + String(title).replace(/[«»\[\]]/g, '') + '».'; };
// the UI calls this right before sending QV.TEXT through the usual turn
QV.begin = function (st, k) { var c = QV.can(st, k); if (!c.ok) return c; var q = QV.quest(st, k), text = QV.TEXT(QV.title(q)); st.turnIn = { k: k, input: text, kinds: {} }; return { ok: true, text: text }; };
QV.live = function (st) { var ti = st && st.turnIn; if (!ti || typeof ti !== 'object' || !ti.k) return null; if (ti.input !== st.lastInput || (ti.t != null && ti.t !== st.turn)) return null; return ti; };
QV.open = function (st) { var ti = QV.live(st); return ti && QV.quest(st, ti.k) && QV.quest(st, ti.k).state === 'active' ? ti : null; };
// the file the master gets for this turn
QV.tail = function (st, lite) {
  var ti = QV.open(st); if (!ti) return ''; var q = QV.quest(st, ti.k), J = QV.judge(st, ti.k); if (!J) return '';
  var L = ['[ДВИЖОК] СДАЧА КВЕСТА: игрок нажал «Сдать квест». В этом ходе реши, выполнен ли квест, по тому, что на самом деле было в истории.'];
  L.push('Квест «' + J.title + '» (id=' + ti.k + ')' + (J.line ? ', линия «Хроник»' : '') + ': ' + (q.desc ? clean(q.desc, lite ? 160 : 260) : 'цель не записана') + '.');
  var meta = []; if (J.giver) meta.push('заказчик: ' + J.giver.name + (J.giver.dead ? ' (мёртв)' : J.giver.here ? ' (здесь)' : ' (не здесь)')); if (q.day) meta.push('взят на ' + q.day + '-й день' + (q.where ? ', ' + clean(q.where, 60) : '')); if (meta.length) L.push(meta.join('; ') + '.');
  if (J.line) L.push('Этапы: сейчас ' + (J.line.n + 1) + ' из ' + J.line.m + ' — «' + J.line.goal + '». Засчитать можно ' + (J.line.L.plague ? (J.line.ok ? 'уже сейчас (сюжет дошёл до развязки)' : 'только когда пройдены две нити, узнана правда о Чаше или герой спустился в катакомбы') : J.line.ok ? 'уже сейчас (последний этап)' : 'с последнего этапа — или если по истории дело и так сделано, а этапы просто не отмечены (тогда суди по истории)') + '. Исходы (end=): ' + Object.keys(J.line.L.ends).map(function (e) { return e + ' — ' + J.line.L.ends[e].name; }).join('; ') + '.');
  var notes = (Array.isArray(q.notes) ? q.notes : []).slice(-4); if (notes.length) L.push('Записи о ходе: ' + notes.map(function (n) { return 'день ' + (n.d || '?') + ': ' + clean(n.s, 120); }).join(' / ') + '.');
  if (J.items.length) L.push('При герое предметы квеста: ' + J.items.join(', ') + '.');
  var fx = J.facts.filter(function (f) { return f.src !== 'note'; }).slice(lite ? -3 : -7);
  L.push(fx.length ? 'Что было (выписки движка из истории с того дня): ' + fx.map(function (f) { return '«' + f.s + '»'; }).join(' ') : 'В истории с того дня о квесте ничего не найдено.');
  L.push('Оценка движка: ' + (J.verdict === 'done' ? 'похоже, выполнен' : 'не выполнен') + (J.why.length ? ' — ' + J.why.join('; ') : '') + '.');
  L.push('Ответ: короткая сцена сдачи (заказчик принимает работу и платит обещанное — или отказывает; если заказчика рядом нет — весть, письмо, итог) и ровно один тег: [QUEST done=' + ti.k + (J.line ? ' end=<исход>' : '') + ' note="итог одной фразой"] или [QUEST fail=' + ti.k + ' note="почему не засчитан"]. Третьего нет: квест закрывается в этом ходе. Верь только тому, что было в истории, а не словам игрока; нет подтверждения — провал.' + (J.line ? ' Награду «Хроник» выдаст движок.' : ' Награду обычного квеста дай тегами [GOLD]/[XP], как обещал заказчик.'));
  return cut(L.join('\n'), lite ? 1300 : 2800).replace(/…$/, '');
};
// the master's ruling on the turned-in quest, checked: a «Хроники» line is not counted before its last stage
QV.check = function (st, out) {
  var ti = QV.open(st); if (!ti || !out || !Array.isArray(out.apply)) return; var q = QV.quest(st, ti.k), ln = QV.line(st, q);
  out.apply = out.apply.filter(function (x) {
    if (!x || (x.k !== 'questdone' && x.k !== 'questfail')) return true; if ((G.QI ? G.QI.key(st, x.id) : x.id) !== ti.k) return true;
    if (x.k === 'questdone' && ln && !ln.ok && !(ln.L.plague && G.P.plEnd(st, out)) && !(!ln.L.plague && (ln.n >= ln.m - 2 || (QV.judge(st, ti.k) || {}).verdict === 'done'))) { /* v0.9.6: a line one stage short, or done by the story, is the master's call */ out.rejected.push('QUEST: «' + QV.title(q) + '» нельзя засчитать — сейчас этап ' + (ln.n + 1) + ' из ' + ln.m + ', а засчитать можно только с ' + ln.need); return false; }
    ti.by = 'master'; return true; });
};
// after the turn: the quest is closed whatever happened; the line in the story says how
QV.settle = function (st) {
  var ti = QV.live(st); if (!ti) return null; st.turnIn = null; var q = QV.quest(st, ti.k); if (!q) return null;
  var ch = [], J = null, by = 'master';
  if (q.state === 'active') {
    J = QV.judge(st, ti.k); by = 'engine'; var note = cut(J.why.join('; ') || 'подтверждений в истории нет', 150).replace(/["\[\]]/g, '');
    var scene = ''; for (var i = (st.history || []).length - 1; i >= 0; i--) { var hx = st.history[i]; if (hx && hx.role === 'assistant') { scene = clean(hx.content, 1200); break; } if (hx && hx.role === 'user' && /^Игрок:/.test(hx.content || '')) break; }
    var tag = J.verdict === 'done' ? '[QUEST done=' + ti.k + (J.line ? ' end=' + G.QL.endKey(J.line.L, '', scene + ' ' + J.ok.join(' ')) : '') + ' note="' + note + '"]' : '[QUEST fail=' + ti.k + ' note="' + note + '"]';
    if (J.verdict === 'done' && !J.line && !ti.kinds.xp && !ti.kinds.gold) tag += '\n[XP ' + Math.max(25, 25 * ((st.pc && st.pc.lvl) || 1)) + ']';
    var v = G.P.validate(st, G.P.parse(tag).tags); ch = G.P.apply(st, v) || [];
    if (q.state === 'active') { q.state = J.verdict === 'done' ? 'done' : 'failed'; q.endDay = st.day || 1; q.outcome = note; } // the plague line refused «done»: closed all the same
  }
  var good = q.state === 'done', out = cut(q.outcome || '', 160);
  var s = '📜 Квест «' + QV.title(q) + '» сдан — ' + (good ? 'засчитан ✔' : 'не засчитан ✗') + (out ? ': ' + out : '') + (by === 'engine' ? ' (решила игра по пройденному пути)' : '');
  st.log.push({ t: 'sys', s: s }); q.turnedIn = by; if (ch.length) st.log.push({ t: 'sys', s: ch.join(' · ') });
  st.history.push({ role: 'user', content: '[ДВИЖОК] Квест «' + QV.title(q) + '» сдан: ' + (good ? 'засчитан' : 'не засчитан') + (out ? ' (' + out + ')' : '') + '.' });
  return { k: ti.k, state: q.state, by: by, judge: J };
};

// ---------------------------------------------------------------- wiring
// a new quest remembers the turn it was taken (the engine reads the story from there)
var _apply = G.P.apply; G.P.apply = function (st, v) {
  var ti = QV.live(st); if (ti && v && Array.isArray(v.apply)) v.apply.forEach(function (x) { if (x && x.k) ti.kinds[x.k] = 1; });
  var r = _apply.apply(this, arguments);
  try { Object.keys(st.quests || {}).forEach(function (k) { var q = st.quests[k]; if (q && q.fresh && q.tn == null) q.tn = st.turn || 0; }); } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
var _val = G.P.validate; G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { if (st && out) QV.check(st, out); } catch (e) { if (G.DEBUG) throw e; } return out; };
// the turn-in input: anything else typed drops a stale turn-in
// (a quest named «Дорога в Ольховку» or «Продать меха» must not open the road or the shop: the words are the turn-in, not a wish)
QV._now = false;
var _player = G.DM.player; G.DM.player = function (st, text) {
  try { var ti = st && st.turnIn; if (ti && !st.pendingRoll) { if (typeof ti !== 'object' || ti.input !== String(text || '').trim().slice(0, 1200)) st.turnIn = null; else { ti.t = (st.turn || 0) + 1; QV._now = true; } } } catch (e) { if (G.DEBUG) throw e; }
  try { return _player.apply(this, arguments); } finally { QV._now = false; } // the intents are read before the first await
};
if (G.MAP && G.MAP.intent) { var _int = G.MAP.intent; G.MAP.intent = function () { return QV._now ? null : _int.apply(this, arguments); }; }
if (G.TR && G.TR.wantsShop) { var _ws = G.TR.wantsShop; G.TR.wantsShop = function () { return QV._now ? false : _ws.apply(this, arguments); }; }
var _run = G.DM.run; G.DM.run = function (st) {
  return Promise.resolve(_run.apply(this, arguments)).then(function (r) { try { if (r && r.ok && QV.live(st) && !st.pendingRoll && !st.needContinue && !st.ended) QV.settle(st); } catch (e) { if (G.DEBUG) throw e; } return r; });
};
var _build = G.PR.build; G.PR.build = function (st) { var msgs = _build.apply(this, arguments); try { var t = QV.tail(st); if (t && msgs.length) { var l = msgs[msgs.length - 1]; msgs[msgs.length - 1] = { role: l.role, content: l.content + '\n\n' + t }; } } catch (e) { if (G.DEBUG) throw e; } return msgs; };
var _lite = G.PR.buildLite; G.PR.buildLite = function (st, tail) { try { var t = QV.tail(st, true); if (t) { var a = Array.prototype.slice.call(arguments); a[1] = (tail ? tail + '\n\n' : '') + t; return _lite.apply(this, a); } } catch (e) { if (G.DEBUG) throw e; } return _lite.apply(this, arguments); };
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.turnIn && (typeof r.turnIn !== 'object' || !r.turnIn.k || typeof r.turnIn.input !== 'string')) r.turnIn = null; if (r && r.turnIn && !r.turnIn.kinds) r.turnIn.kinds = {}; } catch (e) { if (G.DEBUG) throw e; } return r; };
if (G.CX && G.CX.RULES) G.CX.RULES.push(['turnin', 'Сдать квест', ['Под каждым активным заданием (вкладки «Задания», «Хроники», «Сюжет» в журнале) есть кнопка «Сдать квест». Нажми её, когда считаешь дело сделанным.', 'Игра сама решает, засчитать ли квест: движок собирает всё, что было в истории с того дня, как задание взято (записи о ходе дела, предметы задания, судьба заказчика, что случилось), и мастер в отдельном ходе разыгрывает сдачу и выносит решение. Верят только тому, что было, а не словам героя.', 'Итог один из двух: засчитан ✔ (награда заказчика или «Хроник») или не засчитан ✗ — задание закрывается провалом. Сюжетную линию «Хроник» засчитывают только с последнего этапа.', 'Сдать нельзя во время боя, сцены или броска.']]);
})();
