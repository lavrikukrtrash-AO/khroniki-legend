// a6zzzzzz_qlctx (v0.6.2): «Хроники» quest lines in the master's context — lines that can be offered here, the active lines with their
// current stage, endings and tag syntax, and rumours of work elsewhere. The lite prompt (backup master) gets the active lines and offers only.
(function () {
  var cut = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  G.QL.context = function (st, lite) {
    var out = [], act = G.QL.active(st), here = G.QL.here(st);
    act.forEach(function (k) {
      var q = st.quests[k], L = G.QL.get(q.line);
      if (L.plague) { out.push(plague(st, k, L, lite)); return; }
      var n = Math.min(q.stage || 0, L.stages.length - 1), S = L.stages[n], fin = n === L.stages.length - 1;
      var ends = Object.keys(L.ends).map(function (e) { return e + ' — ' + L.ends[e].name + (lite ? '' : ' (' + L.ends[e].dm + ')'); }).join('; ');
      out.push('• Идёт «' + L.title + '» (id ' + k + '), этап ' + (n + 1) + '/' + L.stages.length + ': ' + S.goal + (S.where && S.where !== st.region ? ' Где: ' + G.QL.placeName(S.where) + '.' : '') +
        ' Мастеру: ' + (lite ? cut(S.dm, 260) : S.dm) + (fin ? ' Это последний этап: когда герой решит дело — [QUEST done=' + k + ' end=<исход> note="как кончилось"].' : ' Этап пройден по сюжету → [QUEST step=' + k + ' note="что сделал герой"]' + (lite ? '' : '; проскочил сразу несколько — [QUEST upd=' + k + ' stage=<номер этапа, на котором он теперь>]') + '.') + ' Исходы: ' + ends + '.');
    });
    here.forEach(function (L) { out.push('• Можно получить здесь: «' + L.title + '» (id ' + L.id + ', заказчик ' + (G.QL.giverName(L) || '—') + ', уровень героя от ' + L.lvl + '): ' + L.hook + ' Предлагай через людей и события, не навязывай; когда герой берётся — [QUEST add=' + L.id + ' title="' + L.title + '"] (описание, этапы и награду впишет движок).'); });
    if (!lite) G.QL.rumours(st, 2).forEach(function (L) { out.push('• Слух о работе в другом месте (можно обронить в разговоре, не настаивая): «' + L.title + '» — ' + G.QL.placeName(L.region) + ': ' + L.teaser); });
    if (!out.length) return '';
    return 'СЮЖЕТНЫЕ ЗАДАНИЯ «ХРОНИК» (семь равноправных авторских линий, ни одна не главная: не тяни героя к той, за которую он не брался; движок ведёт этапы и сам выдаёт награду за финал — не дублируй её тегами GOLD/XP/ITEM):\n' + out.join('\n');
  };
  // v0.6.2d: the plague line keeps its milestones ([MILESTONE <id>]) and its clock; it is shown in the same block as the other lines
  var plague = function (st, k, L, lite) {
    var ms = G.W.acts[0].milestones, n = Math.min(q0(st, k), L.stages.length - 1), cur = ms[n], all = !!st.milestones[ms[ms.length - 1].id];
    var done = ms.filter(function (m) { return st.milestones[m.id]; }).map(function (m) { return m.title; });
    var ck = G.W.clock, beat = ck.beats[st.clock], next = ck.beats[st.clock + 1];
    var ends = Object.keys(L.ends).map(function (e) { return e + ' — ' + L.ends[e].name + (lite ? '' : ' (' + L.ends[e].dm + ')'); }).join('; ');
    return '• Идёт «' + L.title + '» (id ' + k + '), этап ' + (n + 1) + '/' + L.stages.length + '. Текущая веха: ' + cur.id + ' «' + cur.title + '»' + (all ? ' (пройдена — дело за развязкой)' : '') + ' — ' + cur.goal +
      (L.stages[n].where && L.stages[n].where !== st.region ? ' Где: ' + G.QL.placeName(L.stages[n].where) + '.' : '') + ' Мастеру: ' + (lite ? cut(cur.hint, 260) : cur.hint) +
      (all ? '' : ' Веху засчитывай тегом [MILESTONE ' + cur.id + '] (или [QUEST step=' + k + ']); если герой по сюжету уже дальше — ставь ту веху, до которой дошло, пропущенные движок засчитает сам.') + (done.length ? ' Пройдено: ' + done.join(', ') + '.' : '') +
      ' Часы мора ' + st.clock + '/' + ck.max + ' (тикают, пока линия идёт)' + (beat ? '; сейчас: ' + (lite ? cut(beat, 120) : beat) : '') + (next && !lite ? '; дальше: ' + next : '') + '.' +
      ' Развязка' + (G.QL.plEndOk && G.QL.plEndOk(st, null) ? ' уже доступна — когда герой решит судьбу города' : ' — когда сюжет дойдёт до неё (две нити, правда о Чаше, катакомбы или Сильвестр мёртв)') + ': [QUEST done=' + k + ' end=<исход>] (или [END ending=<исход>]); игра после неё продолжается. Исходы: ' + ends + '.';
  };
  var q0 = function (st, k) { return st.quests[k].stage || 0; };
  var base = G.PR.context;
  G.PR.context = function (st) { var s = base.apply(this, arguments); try { var q = G.QL.context(st, false); if (q) s = s.replace('=== КОНЕЦ КОНТЕКСТА.', q + '\n=== КОНЕЦ КОНТЕКСТА.'); } catch (e) {} return s; };
  var lite = G.PR.buildLite;
  G.PR.buildLite = function (st, tail) {
    var msgs = lite.apply(this, arguments); try { var q = G.QL.context(st, true); if (q && msgs.length) { msgs[0] = { role: 'system', content: msgs[0].content + '\n' + q }; msgs = G.PR.merge(G.PR.fit(msgs, 15200)); } } catch (e) {} return msgs;
  };
})();
