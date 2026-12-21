// c0zzzzzzzzzzzzzz_hideout: v0.6.8 the «🏠 Убежище» screen. Without a hideout: the places to settle where the hero stands (and where
// the others can be found), a name, «Обосноваться». With one: the header (where it is, the hero here or how far, defence,
// concealment, how known, treasury and wages, the building site, raiders at the door) and five tabs — «Дом» (everything to do there:
// sleep, cook, train, study, pray or the dark rite, harvest, the workshop, help the builders, a feast, guests), «Стройка» (every
// room, its level, what the next level gives and costs, repair), «Склад» (things and gold), «Люди» (workers, companions left at
// home, adult acquaintances living there), «Летопись». A button on the sheet; a house on the map.
(function () {
var esc = G.esc, HO = G.HO, I = G.R.ITEMS;
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var B = function (attrs, label, why, cls) { return '<button class="btn small' + (cls ? ' ' + cls : '') + '" ' + attrs + (why ? ' disabled title="' + esc(why) + '"' : '') + ' style="margin:4px 6px 0 0;min-height:0;padding:5px 11px">' + label + '</button>'; };
var whyLine = function (why) { return why ? '<div class="muted" style="font-size:.76em;color:#c9a27a" data-howhy>' + esc(cap(why)) + '</div>' : ''; };
var row = function (ic, title, desc, btns, why, data) { return '<div class="card" style="padding:8px 10px;margin:6px 0"' + (data ? ' ' + data : '') + '><div style="display:flex;gap:8px;align-items:flex-start"><div style="font-size:1.25em;line-height:1.2;flex:none">' + ic + '</div><div style="flex:1;min-width:0"><b style="font-size:.92em">' + title + '</b>' + (desc ? '<div class="muted" style="font-size:.8em">' + desc + '</div>' : '') + whyLine(why) + '<div>' + btns + '</div></div></div></div>'; };
var TYPE_RU = { city: 'городах', town: 'городках', village: 'сёлах', hamlet: 'хуторах', monastery: 'обителях', ruins: 'руинах', wilds: 'диких землях' };
G.UI._hoTab = 'home';
// after an action: a toast, a line in the story, a save; «send» goes on to the master as the hero's words
G.UI.hoDone = function (r, m, okText) {
  var st = G.UI.st; if (!r) return; if (!r.ok) { G.UI.toast(cap(r.why || 'не вышло')); return false; }
  var s = okText || r.say || ''; if (r.ch && r.ch.length) s = (s ? s + ': ' : '') + r.ch.map(function (x) { return x.replace(/^🏠 /, ''); }).join(', ');
  if (s) { st.log.push({ t: 'sys', s: '🏠 ' + s }); G.UI.toast(s.length > 140 ? s.slice(0, 139) + '…' : s); }
  if (G.UI.renderTop) G.UI.renderTop(); G.DM.autosave(st);
  if (r.send) { if (m) m.remove(); G.UI.closeModals(); G.UI.send(r.send); return 'sent'; }
  if (document.getElementById('story') && G.UI.renderGame) G.UI.renderGame();
  return true;
};
G.UI.hideout = function (tab) {
  var st = G.UI.st, c = st && st.pc; if (!c) return; HO.fix(st); HO.sync(st);
  if (tab) G.UI._hoTab = tab; document.querySelectorAll('.modal.hideoutm').forEach(function (x) { x.remove(); });
  var m = G.UI.modal('Убежище', ''), body = m.querySelector('.scroll') || m; m.classList.add('hideoutm');
  var redraw = function () { var y = body.scrollTop; body.innerHTML = G.UI.hoHtml(); bind(); body.scrollTop = y; };
  var act = function (r, okText) { var sent = G.UI.hoDone(r, m, okText); if (sent !== 'sent' && document.body.contains(m)) redraw(); return r; };
  var bind = function () {
    var q = function (s) { return body.querySelector(s); }, all = function (s, f) { body.querySelectorAll(s).forEach(function (b) { b.onclick = function () { f(b); }; }); };
    all('[data-hotab]', function (b) { G.UI._hoTab = b.dataset.hotab; redraw(); body.scrollTop = 0; });
    all('[data-hofound]', function (b) { var site = b.dataset.hofound, S = HO.SITES[site], nm = (q('#hoName') && q('#hoName').value || '').trim() || S.ru;
      G.UI.confirm('Обосноваться: ' + S.ru.toLowerCase() + ' («' + nm + '») за ' + S.cost + ' зол.?', function () { act(HO.found(st, site, nm)); }); });
    all('[data-hobuild]', function (b) { var p = b.dataset.hobuild.split(':'); act(HO.build(st, p[0], p[1])); });
    all('[data-horepair]', function (b) { act(HO.repair(st, b.dataset.horepair)); });
    var bind1 = function (sel, f) { var b = q(sel); if (b) b.onclick = f; };
    bind1('#hoRest', function () { var r = act(HO.rest(st), 'Ночь в убежище'); if (r && r.ok && r.fight) { G.UI.toast('Ночью в двери ломятся чужие!'); m.remove(); G.UI.closeModals(); G.UI.send('Просыпаюсь от грохота у дверей убежища и хватаю оружие.'); } });
    bind1('#hoCook', function () { act(HO.cook(st), 'Ужин у очага'); });
    bind1('#hoTrain', function () { act(HO.train(st, q('#hoTrainW').value), 'Тренировка'); });
    bind1('#hoStudy', function () { act(HO.study(st, q('#hoStudyW').value), 'Учёба'); });
    bind1('#hoResearch', function () { act(HO.study(st, 'research', q('#hoResQ') ? q('#hoResQ').value : '')); });
    bind1('#hoPray', function () { act(HO.pray(st), HO.get(st).shrine === 'dark' ? 'Обряд у алтаря' : 'Молитва'); });
    bind1('#hoAltar', function () { var dark = HO.get(st).shrine === 'light'; if (dark) G.UI.confirm('Осквернить алтарь? Скверна +3, молитва сменится тёмным обрядом.', function () { act(HO.turnAltar(st)); }); else act(HO.turnAltar(st)); });
    bind1('#hoHarvest', function () { act(HO.harvest(st), 'Урожай'); });
    bind1('#hoCraft', function () { m.remove(); G.UI.craft(); });
    bind1('#hoHelp', function () { act(HO.help(st), 'Работа на стройке'); });
    bind1('#hoInvite', function () { var v = q('#hoGuest').value; if (v) act(HO.invite(st, v)); });
    bind1('#hoFeast', function () { var names = [].slice.call(body.querySelectorAll('[data-hofeast]:checked')).map(function (x) { return x.value; }); act(HO.feast(st, names)); });
    body.querySelectorAll('[data-hofeast]').forEach(function (x) { x.onchange = function () { var on = body.querySelectorAll('[data-hofeast]:checked'); if (on.length > 3) { x.checked = false; G.UI.toast('На пир — не больше трёх гостей'); } }; });
    all('[data-hoput]', function (b) { var p = b.dataset.hoput.split(':'); act(HO.put(st, +p[0], p[1] ? +p[1] : 0)); });
    all('[data-hotake]', function (b) { var p = b.dataset.hotake.split(':'); act(HO.take(st, +p[0], p[1] ? +p[1] : 0)); });
    all('[data-hogold]', function (b) { var v = b.dataset.hogold, h = HO.get(st), n = v === 'in' ? (c.gold || 0) : v === 'out' ? -h.gold : +v; act(HO.gold(st, n)); });
    all('[data-hohire]', function (b) { act(HO.hire(st, b.dataset.hohire)); });
    all('[data-hofire]', function (b) { var k = b.dataset.hofire, w = HO.get(st).workers[k]; G.UI.confirm('Рассчитать: ' + (w ? w.name : '') + '?', function () { act(HO.fire(st, k)); }); });
    all('[data-holeave]', function (b) { act(HO.leaveHere(st, b.dataset.holeave)); });
    all('[data-hocall]', function (b) { act(HO.callBack(st, b.dataset.hocall)); });
    all('[data-hoevict]', function (b) { var nm = b.dataset.hoevict; G.UI.confirm(nm + ' больше не живёт в убежище?', function () { act(HO.evict(st, nm)); }); });
    bind1('#hoSettle', function () { var v = q('#hoSettleW').value; if (v) act(HO.settle(st, v)); });
    bind1('#hoRename', function () { var b = q('#hoRenameBox'); if (b) b.style.display = b.style.display === 'none' ? 'block' : 'none'; });
    bind1('#hoRenameOk', function () { act(HO.rename(st, q('#hoRenameIn').value), 'Убежище названо: «' + q('#hoRenameIn').value.trim() + '»'); });
    bind1('#hoGo', function () { var h = HO.get(st); m.remove(); G.UI.map(h.node); });
    bind1('#hoFight', function () { m.remove(); G.UI.closeModals(); G.UI.send('Хватаю оружие — у дверей убежища чужие!'); });
    bind1('#hoAbandon', function () { var h = HO.get(st); G.UI.confirm('Бросить убежище «' + h.name + '»? Постройки пропадут' + (HO.here(st) ? '; вещи, золото и спутники уйдут с тобой' : '') + '. Это не отменить.', function () { act(HO.abandon(st), 'Убежище брошено'); }); });
  };
  redraw(); return m;
};
G.UI.hoHtml = function () {
  var st = G.UI.st, c = st.pc, h = HO.get(st); if (!h) return G.UI.hoFoundHtml();
  var S = HO.SITES[h.site], here = HO.here(st), dd = HO.days(st), pay = HO.pay(h), tab = G.UI._hoTab;
  var out = '<div class="card" style="padding:10px"><div style="display:flex;gap:8px;align-items:baseline;justify-content:space-between"><b style="font-size:1.05em">🏠 ' + esc(h.name) + '</b>' + B('id="hoRename"', '✎') + '</div>' +
    '<div id="hoRenameBox" style="display:none;margin-top:6px"><input type="text" id="hoRenameIn" maxlength="40" value="' + esc(h.name) + '" style="width:100%"><div>' + B('id="hoRenameOk"', 'Назвать') + '</div></div>' +
    '<div class="muted" style="font-size:.84em">' + esc(S.ru) + ' · ' + esc(HO.place(h)) + ' · с дня ' + h.day + '</div>' +
    '<div style="font-size:.86em;margin-top:4px">' + (here ? '<span class="chip good">ты здесь</span>' : '<span class="chip">' + (dd ? 'до убежища ' + dd + ' дн. пути' : 'ты далеко') + '</span> ' + B('id="hoGo"', '🗺 Путь туда')) + '</div>' +
    '<div style="font-size:.84em;margin-top:6px" data-hostats>🛡 Защита ' + HO.def(st, false) + ' · 🌫 Скрытность ' + HO.secret(st) + ' · 👁 Известность ' + Math.round(h.heat) + '/10<br>💰 Казна ' + h.gold + ' зол.' + (pay ? ' · жалованье ' + pay + ' зол./день (хватит на ' + Math.floor(h.gold / pay) + ' дн.)' : '') + ' · у тебя ' + (c.gold || 0) + ' зол.</div>' +
    (h.job ? '<div style="font-size:.84em;margin-top:6px" data-hojob>🔨 Строится: ' + esc(HO.ROOMS[h.job.room].ru.toLowerCase()) + ' — ' + esc(HO.roomLv(h, h.job.room)[h.job.lvl - 1][0]) + ' (готово к дню ' + h.job.ready + ', сейчас день ' + (st.day || 1) + ')</div>' : '') +
    (h.fight ? '<div style="margin-top:8px;color:#e07a7a;font-size:.9em" data-hofight>⚔ У дверей налётчики: ' + esc(HO.byName(h.fight.by)) + ' (' + esc(G.TV.encName(h.fight.keys)) + ')</div>' + (here ? B('id="hoFight"', '⚔ К оружию!', '', 'red') : '') : '') + '</div>';
  out += '<div class="tabs" style="padding:6px 0 4px;gap:3px">' + [['home', 'Дом'], ['build', 'Стройка'], ['stash', 'Склад'], ['people', 'Люди'], ['log', 'Летопись']].map(function (t) { return '<button data-hotab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '" style="padding:6px 5px;flex:1 1 auto;font-size:.86em">' + t[1] + '</button>'; }).join('') + '</div>';
  out += '<div data-hopane="' + tab + '">' + (tab === 'build' ? G.UI.hoBuildHtml() : tab === 'stash' ? G.UI.hoStashHtml() : tab === 'people' ? G.UI.hoPeopleHtml() : tab === 'log' ? G.UI.hoLogHtml() : G.UI.hoHomeHtml()) + '</div>';
  out += '<div style="margin-top:14px">' + B('id="hoAbandon"', 'Бросить убежище') + '</div>';
  return out;
};
G.UI.hoFoundHtml = function () {
  var st = G.UI.st, c = st.pc, here = G.MAP.here(st), N = G.MAP.NODES[here] || {}, ok = HO.sitesHere(st), why = HO.can(st);
  var out = note('Убежище — своё место в этом мире: здесь можно спать без страха, хранить вещи и золото, строить мастерскую, кухню, огород, тренировочный двор, кабинет, алтарь, укрепления и комнаты для своих, нанимать работников и оставлять спутников. Пока тебя нет, дни идут: работникам платят из казны, растёт урожай, достраиваются постройки — а враги могут найти дорогу к твоим дверям.') +
    '<div class="card" style="padding:8px 10px;font-size:.86em">Ты сейчас: <b>' + esc(N.name || '') + '</b> (' + esc(G.MAP.TYPE_RU[N.type] || '') + '). Золото: ' + (c.gold || 0) + '.</div>' +
    '<label class="muted" style="font-size:.8em">Как назовёшь убежище</label><input type="text" id="hoName" maxlength="40" placeholder="Например: Нора у Чёрного ручья" style="width:100%;margin-bottom:4px">';
  HO.SITE_ORDER.forEach(function (k) {
    var S = HO.SITES[k], can = ok.indexOf(k) >= 0, w = why || (!can ? 'здесь такого места нет — ' + S.short + ' находится в ' + S.types.map(function (t) { return TYPE_RU[t]; }).join(', ') : (c.gold || 0) < S.cost ? 'нужно ' + S.cost + ' зол.' : '');
    var perk = S.perk ? HO.ROOMS[S.perk[0]].ru.toLowerCase() + ' ' + S.perk[1] + ' ур. сразу' : '';
    out += row({ cellar: '🏚', house: '🏡', chapel: '⛪', mill: '🌾', hut: '🛖', cave: '🪨', tower: '🗼' }[k], esc(S.ru) + ' — ' + S.cost + ' зол.', esc(S.desc) + '<br>Построек: ' + S.slots + ' · скрытность ' + S.secret + ' · защита ' + S.def + (perk ? ' · ' + esc(perk) : ''), B('data-hofound="' + k + '"', 'Обосноваться здесь', w, can && !w ? 'red' : ''), can ? (w || '') : w, 'data-hosite="' + k + '"');
  });
  return out;
};
G.UI.hoHomeHtml = function () {
  var st = G.UI.st, c = st.pc, h = HO.get(st), here = HO.here(st), w0 = HO.act0(st), out = '';
  if (!here) return note('Ты не в убежище — оно в «' + esc(HO.place(h)) + '». Отдыхать, готовить, учиться, молиться и разбирать кладовую можно только на месте; пока тебя нет, дни идут сами: урожай растёт, работникам платят из казны, стройка идёт.') +
    (HO.built(h, 'garden') ? '<div class="card" style="padding:8px 10px;font-size:.86em">🌿 Урожай ждёт: пайков ' + Math.floor(h.crop.rations) + ', трав ' + Math.floor(h.crop.herbs) + (HO.built(h, 'garden') >= 3 ? ', зелий ' + Math.floor(h.crop.potions) : '') + '</div>' : '');
  var wait = HO.restWait(st), B1 = HO.lvl(h, 'bed');
  out += row('🛏', 'Отдохнуть до утра', 'Долгий отдых в безопасности: хиты, ячейки и силы — полностью' + (B1 >= 2 ? '; после сна временные хиты' : '') + (B1 >= 3 ? ', истощение и страх проходят' : '') + (h.workers.cook && HO.lvl(h, 'hearth') ? '; ' + esc(h.workers.cook.name) + ' накормит завтраком' : '') + '. Дни идут: урожай, стройка, жалованье.', B('id="hoRest"', 'Спать до утра', w0 || (wait ? 'спать ещё рано: через ' + wait + ' ход.' : '')), w0 || (wait ? 'спать ещё рано: долгий отдых можно через ' + wait + ' ход.' : ''));
  var hL = HO.lvl(h, 'hearth');
  if (HO.built(h, 'hearth')) { var cw = w0 || (!hL ? 'очаг разгромлен — почини' : HO.usedToday(st, 'cook') ? 'сегодня ты уже готовил' : ''); out += row('🍲', 'Приготовить еду', 'Из пайка (огород, сумка или кладовая): временные хиты' + (hL >= 2 ? ' и лечение' : '') + '; спутникам тоже достанется. Раз в день.', B('id="hoCook"', 'Готовить', cw), cw); }
  if (HO.built(h, 'yard')) { var yL = HO.lvl(h, 'yard'), left = HO.xpLeft(st), tw = w0 || (!yL ? 'двор разгромлен — почини' : HO.usedToday(st, 'train') ? 'сегодня ты уже тренировался' : '');
    out += row('🗡', 'Тренироваться', 'Полдня на дворе. Бой: +' + Math.max(1, Math.min(left, Math.round(HO.span(c) * HO.XPP[Math.max(1, yL)]))) + ' опыта (на этом уровне осталось ' + left + '); или навык: +' + HO.PRAC[Math.max(1, yL)] + ' практики. Раз в день.',
      '<select id="hoTrainW" style="max-width:100%;margin-top:4px"><option value="xp">Бой — опыт</option>' + HO.YARD_SK.map(function (k) { return '<option value="' + k + '">' + esc(G.R.SKILLS[k][0]) + (G.SK && !G.SK.need(c, k) ? ' (предел)' : '') + '</option>'; }).join('') + '</select>' + B('id="hoTrain"', 'Тренироваться', tw), tw); }
  if (HO.built(h, 'library')) { var lL = HO.lvl(h, 'library'), sw = w0 || (!lL ? 'кабинет разгромлен — почини' : HO.usedToday(st, 'study') ? 'сегодня ты уже учился' : ''), qs = Object.keys(st.quests || {}).filter(function (k) { return st.quests[k].state === 'active'; });
    var rw = w0 || (!lL ? 'кабинет разгромлен' : lL < 2 ? 'разузнать — с кабинетом 2 ур.' : HO.usedToday(st, 'research') ? 'сегодня ты уже разузнавал' : '');
    out += row('📜', 'Учиться', 'Полдня над книгами: +' + HO.PRAC[Math.max(1, lL)] + ' практики навыка. Раз в день.' + (lL >= 2 ? ' «Разузнать» — мастер даст подсказку к заданию.' : ''),
      '<select id="hoStudyW" style="max-width:100%;margin-top:4px">' + HO.LIB_SK.map(function (k) { return '<option value="' + k + '">' + esc(G.R.SKILLS[k][0]) + (G.SK && !G.SK.need(c, k) ? ' (предел)' : '') + '</option>'; }).join('') + '</select>' + B('id="hoStudy"', 'Учиться', sw) +
      (lL >= 2 ? '<div style="margin-top:6px"><select id="hoResQ" style="max-width:100%">' + (qs.length ? qs.map(function (k) { return '<option value="' + esc(k) + '">' + esc(st.quests[k].title) + '</option>'; }).join('') : '<option value="">о делах в округе</option>') + '</select>' + B('id="hoResearch"', 'Разузнать', rw) + '</div>' : ''), sw); }
  if (HO.built(h, 'shrine')) { var sL = HO.lvl(h, 'shrine'), dark = h.shrine === 'dark', pw = w0 || (!sL ? 'алтарь разгромлен — почини' : HO.usedToday(st, 'pray') ? (dark ? 'обряд сегодня уже проведён' : 'сегодня ты уже молился') : ''), corr = G.DK ? G.DK.hero(c).corr : 0;
    out += row(dark ? '☾' : '✧', dark ? 'Обряд у тёмного алтаря' : 'Помолиться', dark ? esc(HO.roomLv(h, 'shrine')[Math.max(1, sL) - 1][3]) + '. Раз в день.' : esc(HO.roomLv(h, 'shrine')[Math.max(1, sL) - 1][3]) + (corr ? ' Скверна сейчас: ' + corr + '.' : '') + ' Раз в день.',
      B('id="hoPray"', dark ? 'Провести обряд' : 'Молиться', pw) + B('id="hoAltar"', dark ? 'Освятить алтарь (святая вода)' : 'Осквернить алтарь', w0), pw); }
  if (HO.built(h, 'garden')) { var gw = w0 || (Math.floor(h.crop.rations) + Math.floor(h.crop.herbs) + Math.floor(h.crop.potions) ? '' : 'пока нечего собирать — урожай растёт со временем');
    out += row('🌿', 'Собрать урожай', 'Ждёт: пайков ' + Math.floor(h.crop.rations) + ', трав ' + Math.floor(h.crop.herbs) + (HO.built(h, 'garden') >= 3 ? ', зелий лечения ' + Math.floor(h.crop.potions) : '') + '. ' + esc(HO.roomLv(h, 'garden')[HO.built(h, 'garden') - 1][3]) + (h.workers.herbalist ? '; травница удваивает' : '') + '.', B('id="hoHarvest"', 'Собрать', gw), gw); }
  if (HO.built(h, 'workshop')) { var wL = HO.lvl(h, 'workshop'); out += row('⚒', 'Мастерская', wL ? 'Ремесло здесь +' + HO.WS[wL] + ' к броску' + (wL >= 2 ? ', четыре работы в день' : '') + (wL >= 3 ? ', любые инструменты' : '') + '.' : 'Разгромлена — почини во вкладке «Стройка».', B('id="hoCraft"', '⚒ К верстаку', w0 || (!wL ? 'мастерская разгромлена' : '')), ''); }
  if (h.job) { var jw = w0 || (HO.usedToday(st, 'help') ? 'сегодня ты уже работал на стройке' : ''); out += row('🔨', 'Помочь на стройке', 'Полдня работы руками: Атлетика против 12 — при удаче стройка на день ближе. Раз в день.', B('id="hoHelp"', 'Работать', jw), jw); }
  var gs = HO.guests(st);
  if (hL >= 2) { var fw = w0 || (h.feastDay && (st.day || 1) - h.feastDay < 7 ? 'следующий пир — не раньше дня ' + (h.feastDay + 7) : !gs.length ? 'звать некого: нет знакомых' : '');
    out += row('🎉', 'Устроить пир', 'До трёх знакомых за одним столом: ' + HO.feastCost(st) + ' зол. (сначала из казны), отношения с каждым лучше, и все сыты. Раз в семь дней.',
      (gs.length ? '<div style="max-height:150px;overflow:auto;margin-top:4px">' + gs.map(function (e) { return '<label style="display:block;font-size:.86em;padding:2px 0"><input type="checkbox" data-hofeast value="' + esc(e.name) + '"> ' + esc(e.name) + (e.role ? ' <span class="muted">— ' + esc(String(e.role).slice(0, 40)) + '</span>' : '') + '</label>'; }).join('') + '</div>' : '') + B('id="hoFeast"', 'Устроить пир', fw), fw); }
  var iw = w0 || (!gs.length ? 'звать некого: нет знакомых' : '');
  out += row('🚪', 'Позвать в гости', 'Знакомый взрослый придёт к тебе — мастер сыграет визит.', (gs.length ? '<select id="hoGuest" style="max-width:100%;margin-top:4px">' + gs.map(function (e) { return '<option value="' + esc(e.name) + '">' + esc(e.name) + '</option>'; }).join('') + '</select>' : '') + B('id="hoInvite"', 'Позвать', iw), iw);
  return out;
};
G.UI.hoBuildHtml = function () {
  var st = G.UI.st, h = HO.get(st), S = HO.SITES[h.site], out = note('Каждая постройка растёт до 3-го уровня. Стройка идёт днями (дни идут с долгим отдыхом и в пути); одновременно — одна. В «' + esc(S.short) + '» помещается ' + S.slots + ' построек, кроме спальни и кладовой; занято ' + HO.slotsUsed(h) + '.');
  HO.ROOM_ORDER.forEach(function (k) {
    var R = HO.ROOMS[k], L = HO.built(h, k), LV = HO.roomLv(h, k), nx = HO.next(st, k), w = HO.buildWhy(st, k), dmg = !!h.dmg[k];
    var cur = L ? '<span class="chip' + (dmg ? '' : ' good') + '">' + L + '/3 · ' + esc(LV[L - 1][0]) + (dmg ? ' · разгромлено' : '') + '</span> ' + esc(LV[L - 1][3]) : '<span class="chip">не построено</span>';
    var nxt = nx ? '<div style="font-size:.8em;margin-top:3px">Дальше: <b>' + esc(nx.name) + '</b> — ' + esc(nx.fx) + ' · ' + nx.cost + ' зол., ' + (nx.days ? nx.days + ' дн.' : 'сразу') + '</div>' : '<div class="muted" style="font-size:.8em;margin-top:3px">Достроено до конца.</div>';
    var btns = '';
    if (dmg) btns += B('data-horepair="' + k + '"', 'Починить — ' + HO.repairCost(st, k) + ' зол.', HO.act0(st) || ((st.pc.gold || 0) < HO.repairCost(st, k) ? 'не хватает золота' : ''), 'red');
    if (nx && k === 'shrine' && !L) { var dn = R.dark[0]; btns += B('data-hobuild="shrine:light"', 'Светлый алтарь', w) + B('data-hobuild="shrine:dark"', 'Тёмный алтарь', w); nxt += '<div class="muted" style="font-size:.78em">Тёмный: ' + esc(dn[3]) + '.</div>'; }
    else if (nx) btns += B('data-hobuild="' + k + '"', L ? 'Улучшить' : 'Построить', w, !w ? 'red' : '');
    out += row(R.ic, esc(R.ru), cur + nxt, btns, nx && !dmg ? w : '', 'data-horoom="' + k + '"');
  });
  return out;
};
G.UI.hoStashHtml = function () {
  var st = G.UI.st, c = st.pc, h = HO.get(st), w0 = HO.act0(st), cap0 = HO.stashCap(h), out = '';
  out += '<div class="card" style="padding:8px 10px;font-size:.88em" data-hogoldbox>💰 Казна убежища: <b>' + h.gold + '</b> зол. · у тебя: ' + (c.gold || 0) + ' зол.' + (HO.lvl(h, 'hidden') >= 3 ? ' <span class="muted">(налётчики казну не найдут)</span>' : '') + '<div>' +
    B('data-hogold="10"', '+10', w0) + B('data-hogold="50"', '+50', w0) + B('data-hogold="in"', 'Всё в казну', w0) + B('data-hogold="-10"', '−10', w0) + B('data-hogold="-50"', '−50', w0) + B('data-hogold="out"', 'Всё из казны', w0) + '</div>' + whyLine(w0) + '</div>';
  out += '<h3 style="margin:10px 0 4px;font-size:1em">В кладовой — ' + h.stash.length + '/' + cap0 + (HO.lvl(h, 'stash') >= 3 ? ' <span class="muted" style="font-size:.8em">(погреб: налётчики не находят)</span>' : '') + '</h3>';
  out += h.stash.length ? h.stash.map(function (it, i) { return '<div class="invrow" style="display:flex;gap:8px;align-items:center;padding:5px 2px;border-bottom:1px solid #28232e" data-hostash="' + i + '"><span style="flex:1;font-size:.88em"><span style="color:' + (G.UI.rarCol ? G.UI.rarCol(it) : 'inherit') + '">' + esc(G.N.itemName(it)) + '</span>' + ((it.qty || 1) > 1 ? ' ×' + it.qty : '') + '</span>' + ((it.qty || 1) > 1 ? B('data-hotake="' + i + ':1"', '1', w0) : '') + B('data-hotake="' + i + '"', 'Взять', w0) + '</div>'; }).join('') : note('Пусто.');
  out += '<h3 style="margin:12px 0 4px;font-size:1em">В сумке</h3>';
  var rows = c.inv.map(function (it, i) { if (it.eq || it.quest) return ''; return '<div class="invrow" style="display:flex;gap:8px;align-items:center;padding:5px 2px;border-bottom:1px solid #28232e" data-hobag="' + i + '"><span style="flex:1;font-size:.88em"><span style="color:' + (G.UI.rarCol ? G.UI.rarCol(it) : 'inherit') + '">' + esc(G.N.itemName(it)) + '</span>' + ((it.qty || 1) > 1 ? ' ×' + it.qty : '') + '</span>' + ((it.qty || 1) > 1 ? B('data-hoput="' + i + ':1"', '1', w0) : '') + B('data-hoput="' + i + '"', 'Убрать', w0) + '</div>'; }).join('');
  out += rows || note('Убрать нечего.'); out += note('Надетое сначала сними; вещи, которые ждёт заказчик, держи при себе.');
  return out;
};
G.UI.hoPeopleHtml = function () {
  var st = G.UI.st, c = st.pc, h = HO.get(st), w0 = HO.act0(st), out = '<h3 style="margin:4px 0;font-size:1em">Работники — ' + Object.keys(h.workers).length + '/' + HO.maxWorkers(h) + '</h3>' + note('Платят им каждый день из казны убежища; два дня без платы — уходят. Нанять можно, если в казне есть плата за три дня всем.');
  HO.WORKER_ORDER.forEach(function (k) {
    var W = HO.WORKERS[k], x = h.workers[k], why = '';
    if (!x) { why = w0 || (W.need && !HO.built(h, W.need) ? 'нужна постройка: ' + HO.ROOMS[W.need].ru.toLowerCase() : Object.keys(h.workers).length >= HO.maxWorkers(h) ? 'негде спать — нужны гостевые комнаты' : h.gold < (HO.pay(h) + W.pay) * 3 ? 'в казне нужно ' + (HO.pay(h) + W.pay) * 3 + ' зол.' : ''); }
    out += row({ cook: '🍲', guard: '🛡', herbalist: '🌿', builder: '🔨', scout: '👁' }[k], esc(x ? x.name + ' — ' + (x.g === 'f' ? W.fru : W.ru).toLowerCase() + ', ' + x.age + ' л.' : W.ru + ' / ' + W.fru.toLowerCase()), esc(W.fx) + ' · ' + W.pay + ' зол./день' + (x && x.unpaid ? ' · <span style="color:#e07a7a">без платы ' + x.unpaid + ' дн.</span>' : ''),
      x ? B('data-hofire="' + k + '"', 'Рассчитать', w0) : B('data-hohire="' + k + '"', 'Нанять', why, !why ? 'red' : ''), x ? '' : why, 'data-howorker="' + k + '"');
  });
  var beds = HO.beds(h);
  out += '<h3 style="margin:12px 0 4px;font-size:1em">Живут в убежище — ' + h.home.length + '/' + beds + '</h3>' + note(beds ? 'Спутник может остаться здесь, пока ты в пути' + (HO.lvl(h, 'quarters') >= 2 ? ' — и всегда будет в силе' : '') + '; взрослый знакомый — поселиться, если согласится.' : 'Чтобы здесь кто-то жил, нужны гостевые комнаты (вкладка «Стройка»).');
  h.home.forEach(function (x) { out += row(x.m ? '🗡' : '🏠', esc(x.name), x.m ? 'спутник, оставлен дома' + (x.m.max ? ' · хиты ' + x.m.hp + '/' + x.m.max : '') : 'живёт здесь с дня ' + x.since, x.m ? B('data-hocall="' + esc(x.name) + '"', 'Позвать с собой', w0 || (G.PT.list(st).length >= G.PT.MAX ? 'с тобой уже двое спутников' : '')) : B('data-hoevict="' + esc(x.name) + '"', 'Выселить', w0), ''); });
  var party = G.PT ? G.PT.list(st) : [];
  if (party.length) out += '<div style="margin-top:6px;font-size:.88em">Твои спутники: ' + party.map(function (pm) { return esc(pm.name) + ' ' + B('data-holeave="' + esc(pm.name) + '"', 'Оставить в убежище', w0 || (h.home.length >= beds ? (beds ? 'свободных комнат нет' : 'нужны гостевые комнаты') : '')); }).join(' ') + '</div>';
  var gs = HO.guests(st).filter(function (e) { return !h.home.some(function (x) { return G.NP.alias(x.name) === e.alias; }); }), sw = w0 || (!gs.length ? 'нет подходящих знакомых' : h.home.length >= beds ? (beds ? 'свободных комнат нет' : 'нужны гостевые комнаты') : '');
  out += row('🤝', 'Предложить поселиться', 'Взрослый знакомый может перебраться к тебе — мастер сыграет разговор, а решать будет он сам.', (gs.length ? '<select id="hoSettleW" style="max-width:100%;margin-top:4px">' + gs.map(function (e) { return '<option value="' + esc(e.name) + '">' + esc(e.name) + '</option>'; }).join('') + '</select>' : '') + B('id="hoSettle"', 'Предложить', sw), sw);
  return out;
};
G.UI.hoLogHtml = function () {
  var h = HO.get(G.UI.st); return h.log.length ? h.log.slice().reverse().map(function (l) { return '<div style="font-size:.86em;padding:4px 0;border-bottom:1px solid #28232e" data-holog><span class="muted">День ' + l.d + ':</span> ' + esc(l.s) + '</div>'; }).join('') : note('Пока ничего не случилось.');
};

// the sheet: «🏠 Убежище» after «⚒ Ремесло»
var _sh = G.UI.sheet;
G.UI.sheet = function () {
  var r = _sh.apply(this, arguments);
  try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || st.combat || m.querySelector('#bHome')) return r;
    var at = m.querySelector('#bCraft') || m.querySelector('#bFw') || m.querySelector('#bWard') || m.querySelector('#bLook');
    var h = HO.get(st); if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bHome" style="margin-top:8px">🏠 Убежище' + (h && h.fight ? ' ⚔' : '') + '</button>'); m.querySelector('#bHome').onclick = function () { G.UI.hideout(); }; }
  } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
// the map: a little house where the hideout stands
var _svg = G.UI.mapSvg; G.UI.mapSvg = function (st, sel) {
  var s = _svg.apply(this, arguments); try { var h = HO.get(st), N = h && G.MAP.NODES[h.node]; if (N && s.lastIndexOf('</svg>') > 0) { var x = N.x - 64, y = N.y - 40, col = '#e8c27a';
    var mark = '<g data-homark="1" pointer-events="none"><circle cx="' + x + '" cy="' + (y + 2) + '" r="22" fill="#1a1410" fill-opacity=".75" stroke="' + col + '" stroke-width="2"/><polygon points="' + [x, y - 14, x - 15, y, x + 15, y].join(',') + '" fill="' + col + '" stroke="#1a1410" stroke-width="2"/><rect x="' + (x - 11) + '" y="' + y + '" width="22" height="14" fill="' + col + '" stroke="#1a1410" stroke-width="2"/><rect x="' + (x - 3.5) + '" y="' + (y + 5) + '" width="7" height="9" fill="#1a1410"/></g>';
    s = s.slice(0, s.lastIndexOf('</svg>')) + mark + s.slice(s.lastIndexOf('</svg>')); } } catch (e) {} return s;
};
var _info = G.UI.mapInfo; G.UI.mapInfo = function (st, id) { var s = _info.apply(this, arguments); try { var h = HO.get(st); if (h && id === h.node) s += '<div style="margin-top:4px;color:#e8c27a;font-size:.86em">🏠 Здесь твоё убежище «' + esc(h.name) + '».</div>'; } catch (e) {} return s; };
})();
