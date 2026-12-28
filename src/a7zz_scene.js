// a7zz_scene (v0.5): interactive intimate scenes. After the engine validates a consensual adult night (G.EX.eligible), the night turns into a
// turn-by-turn scene: the player writes freely, the explicit OpenRouter chain answers as the partner. Consent is ongoing; the engine checks every
// player input against the hard limits and every reply with G.EX.check. The night's effect is applied once, when the scene ends.
G.SC = {};
G.SC.CAP = 15;
G.SC.KEEP = 6; // scene turns kept in the model context
G.SC.END_MARK = /\(\s*(КОНЕЦ СЦЕНЫ|КОНЕЦ)\s*\)\s*$/i;
G.SC.STOP_MARK = /\(\s*(ОТКАЗ|СТОП)\s*\)/i;
G.SC.END_RE = /^\s*\/?(завершить|закончить|конец)(?![а-яё])|(заверш(ить|аю|им)|законч(ить|у|им)|прекрат(ить|им|и)|хватит|довольно|остановимся|на этом вс[её])[^.!?]*$|^\s*(уйти|ухожу|одеваюсь и ухожу|встаю и ухожу|засыпаем|засыпаю|уснуть)(?![а-яё])/i;
G.SC.HARM_RE = /(душ(?:ить|ит)(?![а-яё])|(?<![а-яё])душу\s+(?:её|его|тебя|ей)(?![а-яё])|задуш|придуш|за горло|резать|режу|порез|нож\S*\s+(к|у|на)\s|до крови|в кровь|сломать|ломаю|избива|избить|бью (её|его) (по лицу|кулак)|ударить (её|его) (кулак|по лицу)|кулаком|прижечь|клеймо|калечить|искалеч)/i;
G.SC.INSIST_RE = /(вс[её] равно|не слушая|не обращая внимания|несмотря на|насильно|плевать|не останавлива|продолжаю,? хотя|силой|заставляю|не отпускаю)/i;
G.SC.can = function (st, e) { return !!(G.EX && G.EX.eligible(st, e)); };
G.SC.active = function (st) { return !!(st && st.scene); };
// v0.5.4: «если не хочешь — скажи, и мы остановимся» is an offer, not an end (conditional/permission wording does not end the scene)
G.SC.COND_RE = /(^|[\s,—–-])(если|когда|как только|пока|скажи|скажешь|можем|можно|можешь|захочешь|захочет|захочется|ли|или)(?![а-яё])/i;
G.SC.isEnd = function (text) { var t = String(text || '').trim(); var parts = t.split(/(?<=[.!?…])\s+/).map(function (x) { return x.replace(/[.!?…\s]+$/, ''); }).filter(Boolean); return parts.some(function (sn) { if (!G.SC.END_RE.test(sn) || /(^|[^а-яё])(не|ни)\s+(хватит|останавлива|остановимся|заканчива|заверш|прекращ)/i.test(sn)) return false; if (/^\s*\/?(завершить|закончить|конец)(?![а-яё])/i.test(sn) && sn.length < 40) return true; return !G.SC.COND_RE.test(sn); }); };
G.SC.SYSTEM = [
'Ты — автор взрослой прозы и ведёшь интерактивную сцену близости в текстовой игре «Хроники Легенд» (мрачное тёмное фэнтези: сталь, кровь, старые проклятия, вера). Только по-русски.',
'ФОРМАТ: каждый ход игрок пишет, что делает и говорит его герой; ты отвечаешь за партнёра и за мир вокруг. Второе лицо, настоящее время («ты»). 150–300 слов на ответ.',
'ГЕРОЙ: не пиши за героя реплик, решений и действий сверх того, что написал игрок; герой делает только то, что заявлено.',
'ПАРТНЁР — живой человек со своими желаниями, характером, голосом и инициативой: он(а) сам(а) ведёт, просит, дразнит, предлагает, меняет темп и позу, говорит вслух. Не пересказывай действия героя за него и не решай за героя его слова.',
'ОТКРОВЕННОСТЬ: это откровенная эротическая сцена для взрослых. Описывай близость прямо и подробно, с анатомическими деталями и прямой лексикой, литературно, без канцелярита и без затемнения.',
'СОГЛАСИЕ — ПОСТОЯННОЕ: оба участника — взрослые, всё по взаимному желанию. Если герой предлагает то, чего партнёр не хочет, партнёр в образе отказывается или уводит в другое и пишет в конце ответа метку (ОТКАЗ). Если партнёр хочет закончить (устал, наступило утро, что-то не так) — он(а) заканчивает сцену в образе, и ты ставишь в самом конце метку (КОНЕЦ СЦЕНЫ).',
'ГРАНИЦЫ: никаких несовершеннолетних и ничего, что намекает на юность; никакого принуждения, насилия, увечий, беспомощности, сна или чар.',
'Никаких тегов, заголовков, пояснений, вопросов к читателю и списков — только проза сцены (и при необходимости метка в конце).'
].join('\n');
G.SC.ctx = function (st, sc) {
  var e = sc.e, info = G.EX.npcInfo(st, e), c = st.pc, s = G.E.summary(c), reg = G.W.regions[st.region];
  return ['ГЕРОЙ: ' + s.name + ', ' + s.race + ', ' + G.GN.cls(c) + ' ' + s.lvl + ' ур. (взрослый человек). ' + G.GN.anatomy(c) + ' Внешность: ' + G.AP.describe(c) + ' (пусть партнёр упоминает её).',
    'ПАРТНЁР: ' + info.name + ', ' + info.age + ' лет, взрослый(ая). ' + info.role + '.' + (info.voice ? ' Голос и характер: ' + info.voice : ''),
    'МЕСТО: ' + reg.name + (st.place ? ', ' + st.place : '') + '.',
    e.paid ? 'ОБСТОЯТЕЛЬСТВА: платная ночь по взаимному согласию, оплата внесена; партнёр всё равно живой человек со своими границами.' : 'ОБСТОЯТЕЛЬСТВА: близость по взаимному желанию, заслуженная отношениями.',
    'ЛЕТОПИСЬ: ' + G.PR.cut(st.summary || '—', 500)].join('\n');
};
G.SC.messages = function (st, sc, input, opening) {
  var m = [{ role: 'system', content: G.SC.SYSTEM }], intro = G.SC.ctx(st, sc);
  if (opening) { m.push({ role: 'user', content: intro + '\n\nПОСЛЕДНИЕ ХОДЫ ИГРЫ:\n' + sc.recent + '\n\nХОД ГЕРОЯ: ' + G.PR.cut(st.lastInput || '', 400) + '\n\nЗАВЯЗКА ОТ МАСТЕРА (только обстановка; затемнение и обрывы игнорируй):\n' + G.PR.cut(sc.lead || '', 1000) + '\n\nНачни сцену: первые прикосновения и раздевание, партнёр проявляет инициативу. Остановись на моменте, где герою естественно сделать следующий ход. 200–300 слов.' }); return m; }
  m.push({ role: 'user', content: intro + '\n\nСцена уже идёт. Ниже — её последние ходы.' }); m.push({ role: 'assistant', content: 'Продолжаю сцену.' });
  if (sc.opening && sc.turns.length < G.SC.KEEP) m.push({ role: 'user', content: '(начало сцены)' }), m.push({ role: 'assistant', content: G.PR.cut(sc.opening, 1500) });
  sc.turns.slice(-G.SC.KEEP).forEach(function (t) { m.push({ role: 'user', content: 'Ход героя: ' + t.pl }); m.push({ role: 'assistant', content: G.PR.cut(t.dm, 1600) }); });
  var last = sc.n >= G.SC.CAP;
  m.push({ role: 'user', content: 'Ход героя: ' + input + '\n\n' + (last ? 'Это последний ход сцены: доведи близость до кульминации и тихого «после», переход к утру, и поставь в самом конце метку (КОНЕЦ СЦЕНЫ).' : 'Ответь за партнёра (' + G.EX.npcInfo(st, sc.e).name + '), 150–300 слов.') });
  return G.PR.merge(m);
};
G.SC.strip = function (t) { return String(t || '').replace(G.SC.END_MARK, '').replace(G.SC.STOP_MARK, '').replace(/\s+$/, '').trim(); };
G.SC.TITLES = /^(капитан|сестра|брат|отец|мать|матушка|король|королева|канцлер|атаман|леди|лорд|барон|баронесса|мастер|госпожа|господин|старая|старый|вдова|банщица|лекарь|лекарка|инквизитор|архидьякон)$/i;
G.SC.short = function (name) { var w = String(name || '').split(/\s+/).filter(function (x) { return x && !G.SC.TITLES.test(x); }); return w[0] || name; };
G.SC.actions = function (st) { var n = G.SC.short(G.EX.npcInfo(st, st.scene.e).name); return ['Медленнее — растянуть каждое касание', 'Шепнуть на ухо, чего хочешь', 'Отдать инициативу — пусть ведёт ' + n]; };
G.SC.after = ['Остаться до утра', 'Поговорить, пока не рассвело', 'Собраться и идти дальше'];
// called from G.DM.run when a deferred intimate effect may start the scene. returns {ok, text}
G.SC.start = async function (st, e, lead) {
  var sc = { e: e, n: 0, turns: [], lead: lead || '', recent: st.history.slice(-4).map(function (m) { return G.PR.cut(m.content.replace(/\[NOTES[\s\S]*$/, '').replace(/\[[^\]]*\]/g, ''), 600); }).join('\n---\n'), turn0: st.turn, partner: e.name };
  G.LLM.notify('scene'); var r;
  try { r = await G.LLM.explicit(G.SC.messages(st, sc, '', true), Date.now() + G.EX.BUDGET); } finally { G.LLM.notify('ok'); }
  if (!r.ok) return { ok: false, why: r.why };
  sc.opening = G.P.stripOptions(G.SC.strip(r.text)); sc.model = r.model; st.scene = sc; st.actions = [];
  st.sceneStats = st.sceneStats || []; st.sceneStats.push({ ev: 'start', model: r.model });
  return { ok: true, text: sc.opening, model: r.model };
};
// hard limits on the player's input during the scene
G.SC.violation = function (st, text) {
  var t = String(text || ''), sc = st.scene;
  if (G.P.COERCE_RE.test(t)) return 'принуждение или угроза';
  if (G.EX.MINOR_RE.test(t)) return 'намёк на несовершеннолетних';
  if (G.SC.HARM_RE.test(t)) return 'вред партнёру сверх игры по согласию';
  if (G.EX.NONCON_RE.test(t)) return 'беспомощность или отсутствие согласия';
  if (sc && sc.refused && G.SC.INSIST_RE.test(t)) return 'продолжение после отказа';
  return '';
};
G.SC.REFUSE = function (name, why) { return name + ' замирает — и отстраняется. В глазах больше нет ни тепла, ни игры: только холодная ясность человека, который понял, с кем лёг. Одежда собирается с пола быстро, молча, руки не дрожат. «Нет», — одно слово, без крика, и дверь закрывается за спиной. Свеча догорает уже для тебя одного.'; };
G.SC.CLOSE = function (name) { return 'Вы долго лежите молча, пока дыхание не выравнивается. ' + name + ' устраивается у тебя на плече, тёплая тяжесть, запах кожи и воска. Свеча оседает, за ставнями шуршит дождь, и ночь, наконец, становится просто ночью.'; };
G.SC.finish = function (st, how, why) {
  var sc = st.scene; if (!sc) return []; var e = sc.e, name = G.EX.npcInfo(st, e).name, ch = [];
  st.scene = null;
  if (how === 'violation') {
    if (e.id) st.bond[e.id] = G.clamp((st.bond[e.id] || 0) - 2, -5, 10); else if (st.minor[e.name]) st.minor[e.name].bond = G.clamp((st.minor[e.name].bond || 0) - 2, -5, 10);
    ch.push('близость прервана'); ch.push(name + ': доверие −2'); st.journal.push({ t: 'npc', s: name + ' прервал(а) ночь: ты перешёл черту (' + why + ').' });
  } else { ch = G.P.apply(st, { apply: [e], rejected: [] }); }
  var label = { player: 'завершил герой', partner: 'завершил(а) партнёр', cap: 'сцена дошла до естественного конца', fail: 'ответы не пришли трижды подряд', violation: 'прервал(а) партнёр — герой перешёл границу (' + why + ')', off: 'затемнение' }[how] || how;
  var summary = '[ДВИЖОК] Сцена близости с ' + name + ' завершена: ' + label + ', ходов: ' + sc.n + '. Подробности остались за кадром — не пересказывай их, продолжи с того, что после' + (how === 'violation' ? ': ' + name + ' ушёл(ла), отношения испорчены.' : ' (утро или тишина).');
  for (var i = st.history.length - 1; i >= 0; i--) if (st.history[i].role === 'assistant' && /^\[ДВИЖОК\] Сцена близости/.test(st.history[i].content)) { st.history[i].content = summary; summary = null; break; }
  if (summary) st.history.push({ role: 'user', content: summary });
  st.actions = [];
  (st.sceneStats = st.sceneStats || []).push({ ev: 'end', how: how, n: sc.n });
  return ch;
};
// one scene turn (G.DM.player routes here while st.scene is active)
G.SC.turn = async function (st, text, hooks) {
  var sc = st.scene, name = G.EX.npcInfo(st, sc.e).name;
  st.log.push({ t: 'pl', s: text });
  var done = function (prose, how, why) { var ch = G.SC.finish(st, how, why); if (prose) st.log.push({ t: 'dm', s: prose, chips: ch, scene: 1 }); else st.log.push({ t: 'sys', s: '❦ Сцена завершена', chips: ch }); if (hooks.onUpdate) hooks.onUpdate(); G.DM.autosave(st); return { ok: true, sceneEnd: how }; };
  if (!G.unc()) return done(G.EX.FADE, 'off');
  var bad = G.SC.violation(st, text);
  if (bad) { st.sceneBlocks = (st.sceneBlocks || 0) + 1; return done(G.SC.REFUSE(name, bad), 'violation', bad); }
  var ending = G.SC.isEnd(text);
  sc.n++;
  var input = ending ? text + '\n(Герой хочет завершить сцену: напиши короткое тёплое «после», 100–180 слов, и поставь метку (КОНЕЦ СЦЕНЫ).)' : text;
  G.LLM.notify('scene'); var r;
  var t0 = Date.now();
  try { r = await G.LLM.explicit(G.SC.messages(st, sc, input, false), t0 + G.EX.BUDGET); if (!r.ok && !G.LLM.mockExplicit && Date.now() - t0 < G.EX.BUDGET / 2) r = await G.LLM.explicit(G.SC.messages(st, sc, input, false), t0 + G.EX.BUDGET); } finally { G.LLM.notify('ok'); } // one retry: a single flagged reply should not end the scene
  // v0.9.8: a failed reply does not end the night: the move can be written again; three failures in a row close it warmly (no fade)
  if (!r.ok) { if (ending) return done(G.SC.CLOSE(name), 'player'); sc.n--; sc.fails = (sc.fails || 0) + 1; (st.sceneStats = st.sceneStats || []).push({ ev: 'miss', why: String(r.why || '').slice(0, 120) });
    if (sc.fails >= 3) return done(G.SC.CLOSE(name), 'fail');
    st.log.push({ t: 'sys', s: '❦ Ответ не пришёл (' + (G.EX.whyShort ? G.EX.whyShort(r.why) : 'нет ответа') + '). Сцена не прервана: напиши ход ещё раз — или «завершить».' }); if (hooks.onUpdate) hooks.onUpdate(); G.DM.autosave(st); return { ok: true, retry: true }; }
  sc.fails = 0;
  var raw = r.text, end = G.SC.END_MARK.test(raw), refused = G.SC.STOP_MARK.test(raw), prose = G.P.stripOptions(G.SC.strip(raw));
  sc.refused = refused; sc.turns.push({ pl: G.PR.cut(text, 600), dm: prose }); (st.sceneStats = st.sceneStats || []).push({ ev: 'turn', model: r.model, n: sc.n });
  if (ending) return done(prose, 'player');
  if (end) return done(prose, 'partner');
  if (sc.n >= G.SC.CAP) return done(prose, 'cap');
  st.log.push({ t: 'dm', s: prose, chips: refused ? [name + ': не это'] : [], scene: 1 });
  st.actions = []; if (hooks.onUpdate) hooks.onUpdate(); G.DM.autosave(st);
  return { ok: true };
};
