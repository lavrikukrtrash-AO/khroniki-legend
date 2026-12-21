// c0z_skills: v0.5.5 UI for skills (sheet rows, skill card, tutor), level-up choices (skill points, ASI or feat) and item cards
G.UI.skillToast = function (list) { list.forEach(function (m, i) { setTimeout(function () { G.UI.toast(m, 2600); }, i * 2700); }); };
// called after every game render: practice improvements as toasts, pending choices as one modal per new situation
G.UI.skillPoll = function () {
  var st = G.UI.st; if (!st || !st.pc || !G.SK) return; var c = st.pc, s = G.SK.ensure(c);
  var news = G.SK.flush(c); if (news.length) { news.forEach(function (m) { st.journal.push({ t: 'lvl', s: m }); }); G.UI.skillToast(news); G.DM.autosave(st); }
  if (st.travelAsk && !G.UI.busy && !st.combat && !document.querySelector('.modal')) { var td = st.travelAsk; st.travelAsk = null; G.UI.map(td, true); return; }
  if (st.shopOpen && !G.UI.busy && !st.combat && !document.querySelector('.modal')) { G.UI.trade(st.shopOpen); return; }
  var p = G.SK.pending(c); G.UI.renderUpsBadge();
  if (!p.any || st.combat || st.scene || st.ended || document.querySelector('.modal')) return;
  var key = c.lvl + ':' + p.asi + ':' + p.pts; if (s.asked === key) return; s.asked = key; G.UI.levelUps();
};
G.UI.renderUpsBadge = function () {
  var st = G.UI.st, b = $('#bSheet'); if (!st || !b) return; var p = G.SK.pending(st.pc);
  b.classList.toggle('ups', p.any); b.title = p.any ? 'Есть нераспределённые улучшения' : ''; var av = $('#tAv'); if (av) av.classList.toggle('ups', p.any);
};
G.UI.bonusStr = function (c, s) { return G.sgn(G.E.skillMod(c, s)); };
G.UI.skillRows = function (c) {
  return Object.keys(G.R.SKILLS).map(function (s) {
    var st = G.SK.state(c, s), need = G.SK.need(c, s), pr = G.SK.ensure(c).prac[s] || 0, mark = st === 'exp' ? '◆' : st === 'prof' ? '●' : '○';
    var prog = need ? '<span class="muted" style="font-size:.78em"> · практика ' + pr + '/' + need + '</span>' : '';
    return '<tr class="skrow" data-sk="' + s + '" style="cursor:pointer"><td>' + mark + ' ' + G.R.SKILLS[s][0] + ' <span class="muted">(' + G.R.ABIL_SHORT[G.R.SKILLS[s][1]] + ')</span>' + prog + '</td><td style="text-align:right"><b>' + G.UI.bonusStr(c, s) + '</b> <span class="muted">ⓘ</span></td></tr>';
  }).join('');
};
G.UI.skillCard = function (sk, back) {
  var st = G.UI.st, c = st.pc, R = G.R, ab = R.SKILLS[sk][1], state = G.SK.state(c, sk), need = G.SK.need(c, sk), pr = G.SK.ensure(c).prac[sk] || 0;
  var stName = state === 'exp' ? 'мастерство (двойной бонус мастерства)' : state === 'prof' ? 'владение (бонус мастерства)' : 'нет владения';
  var parts = 'модификатор ' + R.ABIL_SHORT[ab] + ' ' + G.sgn(G.E.abilMod(c, ab)) + (state !== 'none' ? ' + мастерство ' + G.sgn(G.E.profB(c) * (state === 'exp' ? 2 : 1)) : '');
  var cap = G.SK.caps(c.lvl), s = G.SK.ensure(c), next = need ? (state === 'none' ? 'владение' : 'мастерство') : '';
  var blocked = need && pr >= need;
  var meter = need ? '<p>Практика: <b>' + pr + '/' + need + '</b> → ' + next + '</p><div style="height:8px;background:#1d1922;border-radius:4px;overflow:hidden"><div style="height:8px;width:' + Math.round(100 * pr / need) + '%;background:#cfc3aa"></div></div>' + (blocked ? '<p class="muted">Шкала полна, но улучшение ждёт следующего уровня (за практику: владений ' + s.gotProf + '/' + cap.prof + ', мастерств ' + s.gotExp + '/' + cap.exp + ').</p>' : '<p class="muted">Успешные проверки со СЛ 10+ дают очки практики (СЛ 15+ и натуральная 20 — по 2; сильный провал со СЛ 13+ тоже учит). Не больше раза за ход.</p>') : '<p class="muted">Предел практики достигнут.</p>';
  var tutor = G.SK.tutorFor(st, sk), tHtml = '';
  if (tutor && need) { var cost = G.SK.tutorCost(c), done = s.taught[sk] === c.lvl; tHtml = '<h3>Наставник</h3><p>' + esc(tutor.who) + ' учит этому навыку: +' + G.SK.TUTOR_GAIN + ' практики за ' + cost + ' зол. и полдня. Раз в уровень.</p><button class="btn small" id="bTutor"' + (done || c.gold < cost || st.combat ? ' disabled' : '') + '>' + (done ? 'Урок на этом уровне уже был' : c.gold < cost ? 'Не хватает золота' : 'Взять урок') + '</button>'; }
  else if (need) tHtml = '<p class="muted" style="font-size:.85em">Наставники учат в Нижнем городе, Соборе, Олховке и монастыре.</p>';
  var m = G.UI.modal(R.SKILLS[sk][0], '<p class="muted" style="margin:0">' + R.ABIL_RU[ab] + ' · ' + stName + '</p><h2 style="margin:6px 0">' + G.UI.bonusStr(c, sk) + '</h2><p class="muted">' + parts + '</p><p>' + esc(G.SK.DESC[sk]) + '</p>' + meter + tHtml, back);
  var bt = $('#bTutor', m); if (bt) bt.onclick = function () { var r = G.SK.tutor(st, sk); if (!r.ok) { G.UI.toast(r.why); return; } G.DM.autosave(st); G.UI.toast(r.msg); (r.got || []).forEach(function (g) { st.journal.push({ t: 'lvl', s: g }); }); G.SK.flush(c); m.remove(); G.UI.renderTop(); if (r.got && r.got.length) G.UI.skillToast(r.got); G.UI.skillCard(sk, back); };
  return m;
};
G.UI.bindSkillRows = function (root, reopen) {
  root.querySelectorAll('[data-sk]').forEach(function (r) { r.onclick = function () { var sk = r.dataset.sk; G.UI.skillCard(sk, reopen); }; });
};
// ---- level-up choices -------------------------------------------------------------------
G.UI.levelUps = function (view, opt) {
  var st = G.UI.st, c = st.pc, R = G.R, s = G.SK.ensure(c), p = G.SK.pending(c); view = view || 'main'; opt = opt || {};
  document.querySelectorAll('.modal.upsm').forEach(function (x) { x.remove(); });
  var done = function () { G.DM.autosave(st); G.UI.renderTop(); G.UI.renderUpsBadge(); };
  var html = '', m;
  if (view === 'main') {
    if (!p.any) html = '<p>Все улучшения распределены.</p>';
    else html = '<p>Есть что выбрать. Улучшения можно отложить — они не пропадут.</p>' +
      (p.asi ? '<button class="btn" data-v="asi">Характеристики или черта (' + p.asi + ')</button>' : '') + (p.pts ? '<button class="btn" data-v="pts">Очко навыка: владение или мастерство (' + p.pts + ')</button>' : '');
    html += '<h3>Практика</h3><p class="muted" style="font-size:.9em">Навыки растут и сами: успешные проверки копят практику (12 очков — владение, 30 — мастерство). За практику: владений ' + s.gotProf + '/' + G.SK.caps(c.lvl).prof + ', мастерств ' + s.gotExp + '/' + G.SK.caps(c.lvl).exp + ' на этом уровне.</p>';
    if (s.feats.length) html += '<h3>Черты</h3><ul>' + s.feats.map(function (f) { return '<li><b>' + esc(G.SK.FEATS[f].name) + '</b> — ' + esc(G.SK.FEATS[f].desc) + '</li>'; }).join('') + '</ul>';
  } else if (view === 'asi') {
    var mode = opt.mode || 'two', picked = opt.picked || [];
    html = '<p>Выбери: повысить характеристики или взять черту. Осталось: ' + p.asi + '.</p><div class="row"><button class="btn small' + (mode === 'two' ? ' red' : '') + '" data-mode="two">+2 к одной</button><button class="btn small' + (mode === 'one' ? ' red' : '') + '" data-mode="one">+1 и +1 к двум</button></div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0">' +
      R.ABIL.map(function (a) { var inc = mode === 'two' ? 2 : 1, dis = c.abil[a] + (mode === 'two' ? 2 : 1) > 20 || picked.indexOf(a) >= 0; return '<button class="btn small" data-ab="' + a + '"' + (dis ? ' disabled' : '') + '>' + R.ABIL_RU[a] + '<br><b>' + c.abil[a] + '</b> → ' + Math.min(20, c.abil[a] + inc) + (picked.indexOf(a) >= 0 ? ' ✓' : '') + '</button>'; }).join('') + '</div>' +
      (mode === 'one' && picked.length === 1 ? '<p class="muted">Выбрано: ' + R.ABIL_RU[picked[0]] + '. Выбери вторую характеристику.</p>' : '') + '<h3>Черты</h3>' +
      Object.keys(G.SK.FEATS).map(function (id) { var f = G.SK.FEATS[id], ok = G.SK.canFeat(c, id); return '<div class="card" style="margin:6px 0;opacity:' + (ok ? 1 : .5) + '"><b>' + esc(f.name) + '</b><br><span class="muted" style="font-size:.9em">' + esc(f.desc) + '</span><br><button class="btn small" style="margin-top:6px" data-feat="' + id + '"' + (ok ? '' : ' disabled') + '>' + (G.SK.has(c, id) ? 'Уже есть' : ok ? 'Взять черту' : 'Недоступно') + '</button></div>'; }).join('') +
      '<button class="btn small" data-v="main">← назад</button>';
  } else if (view === 'pts') {
    var unt = Object.keys(R.SKILLS).filter(function (k) { return G.SK.state(c, k) === 'none'; }), pro = Object.keys(R.SKILLS).filter(function (k) { return G.SK.state(c, k) === 'prof'; }), expOk = c.expertise.length < G.SK.EXP_TOTAL_CAP(c.lvl);
    html = '<p>Очко навыка: новое <b>владение</b> или <b>мастерство</b>. Осталось: ' + p.pts + '.</p><h3>Новое владение</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">' + unt.map(function (k) { return '<button class="btn small" data-pp="' + k + '">' + R.SKILLS[k][0] + '<br>' + G.sgn(G.E.abilMod(c, R.SKILLS[k][1]) + G.E.profB(c)) + '</button>'; }).join('') + '</div>' +
      '<h3>Мастерство</h3>' + (expOk ? '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">' + pro.filter(function (k) { return c.expertise.indexOf(k) < 0; }).map(function (k) { return '<button class="btn small" data-pe="' + k + '">' + R.SKILLS[k][0] + '<br>' + G.UI.bonusStr(c, k) + ' → ' + G.sgn(G.E.skillMod(c, k) + G.E.profB(c)) + '</button>'; }).join('') + '</div>' : '<p class="muted">Предел мастерства для этого уровня достигнут.</p>') + '<p><button class="btn small" data-v="main">← назад</button></p>';
  }
  m = G.UI.modal(view === 'main' ? 'Улучшения героя' : view === 'asi' ? 'Характеристики и черты' : 'Очко навыка', html); m.classList.add('upsm');
  m.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { G.UI.levelUps(b.dataset.v); }; });
  m.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { G.UI.levelUps('asi', { mode: b.dataset.mode }); }; });
  m.querySelectorAll('[data-ab]').forEach(function (b) { b.onclick = function () { var a = b.dataset.ab;
    if (opt.mode === 'one') { var pk = (opt.picked || []).concat([a]); if (pk.length < 2) { G.UI.levelUps('asi', { mode: 'one', picked: pk }); return; } if (G.SK.takeAsi(c, pk)) { G.UI.toast(G.R.ABIL_RU[pk[0]] + ' и ' + G.R.ABIL_RU[pk[1]] + ' +1'); done(); G.UI.levelUps(G.SK.pending(c).any ? 'main' : 'main'); } }
    else if (G.SK.takeAsi(c, [a])) { G.UI.toast(G.R.ABIL_RU[a] + ' +2'); done(); G.UI.levelUps('main'); } }; });
  m.querySelectorAll('[data-feat]').forEach(function (b) { b.onclick = function () { var id = b.dataset.feat; if (G.SK.takeFeat(c, id)) { G.UI.toast('Черта: ' + G.SK.FEATS[id].name); st.journal.push({ t: 'lvl', s: 'Черта: ' + G.SK.FEATS[id].name }); done(); G.UI.levelUps('main'); } }; });
  m.querySelectorAll('[data-pp]').forEach(function (b) { b.onclick = function () { if (G.SK.spendPoint(c, 'prof', b.dataset.pp)) { G.UI.toast('Новый навык: ' + R.SKILLS[b.dataset.pp][0]); st.journal.push({ t: 'lvl', s: 'Новый навык: ' + R.SKILLS[b.dataset.pp][0] }); done(); G.UI.levelUps('main'); } }; });
  m.querySelectorAll('[data-pe]').forEach(function (b) { b.onclick = function () { if (G.SK.spendPoint(c, 'exp', b.dataset.pe)) { G.UI.toast('Мастерство: ' + R.SKILLS[b.dataset.pe][0]); st.journal.push({ t: 'lvl', s: 'Мастерство: ' + R.SKILLS[b.dataset.pe][0] }); done(); G.UI.levelUps('main'); } }; });
  return m;
};
// ---- item cards ---------------------------------------------------------------------------
G.UI.itemCard = function (it) {
  var inf = G.N.itemInfo(it); return G.UI.modal(inf.name, G.N.itemInfoHtml(inf, esc));
};
G.UI.bindItemInfo = function (root, c) {
  root.querySelectorAll('[data-info]').forEach(function (x) { x.onclick = function (ev) { ev.stopPropagation(); var it = c.inv[+x.dataset.info]; if (it) G.UI.itemCard(it); }; });
};
