// a8zzzzzzzzzzzzzzz_talk: v0.7.0 conversations that hold together.
//  - The engine follows who the hero is talking to: a person named in the player's words, or the one already in the conversation
//    when the player keeps speaking («спрашиваю», «говорю», a quote, a dash…), or the person who answers in the master's text.
//  - Every exchange with a person is remembered: the day, the hero's words, what the person answered (up to 10 per person).
//  - «СОБЕСЕДНИК СЕЙЧАС» in the master's context: who it is, voice, what they want, their secret (for the master only), how they
//    feel about the hero, what they already told, the past conversations, the threads that bind them to the hero, and «рычаги» —
//    what moves this person (money, fear, faith, family, pride…).
//  - Social checks (Убеждение, Обман, Запугивание) against a known person: the engine adds the person's attitude to the DC and
//    shows it on the roll card (a friend is easier to persuade, an enemy sees through lies; greed makes a bribe easier, fear makes
//    threats work). The master sets the DC by the request alone.
(function () {
var DLG = G.DLG = {};
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var cut = function (s, n) { return G.PR.cut(String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), n); };
var esc = function (w) { return String(w).replace(/[.*+?^$()|\[\]\\{}]/g, '\\$&'); };
DLG.MAX_LOG = 10;
DLG.ensure = function (st) { var t = st.talk; if (!t || typeof t !== 'object' || Array.isArray(t)) t = st.talk = {}; if (!t.log || typeof t.log !== 'object' || Array.isArray(t.log)) t.log = {}; if (t.cur && (typeof t.cur !== 'object' || !t.cur.al)) t.cur = null; return t; };
DLG.TITLE = /^(капитан|доктор|брат|сестра|мать|матушка|отец|старуха|старик|дед|бабка|король|королева|канцлер|атаман|атаманша|паромщица|паромщик|мытарь|гильдмейстер|гильдмейстерша|староста|старостиха|кузнец|смотрительница|смотритель|охотник|охотница|знахарка|знахарь|старшина|медник|старьевщица|старьевщик|старьёвщица|старьёвщик|князь|княгиня|княжна|граф|графиня|ученик|мэтр|барон|баронесса|инквизитор|архидьякон|аббат|аббатиса|сэр|госпожа|господин|мастер|хозяйка|хозяин|тетка|тётка|дядька|дядя)$/i;
DLG.COMMON = /^(сом|рада|крыса|сила|ворон|огнеслав|сторож|мороз|мельник|черный|чёрный|сажа|валь|ростова|вдовья|беззубая|ростислав|кожевник|лекарь|слепой|хромой|рыжий|косой|тихий)$/i;
DLG.tokRe = function (w) { var l = lc(w), stem = l, end = '(?:а|я|у|ю|е|ы|и|ой|ей|ою|ею|ом|ем|ым|им|ь)?'; if (/[аяоеыийь]$/.test(l) && l.length >= 4) stem = l.slice(0, -1); return '(?:^|[^а-яa-z])' + esc(stem) + end + '(?![а-яa-z])'; };
DLG.capRe = function (w) { var stem = w; if (/[аяоеыийь]$/.test(w) && w.length >= 4) stem = w.slice(0, -1); return new RegExp('(?:^|[^А-Яа-яЁё])' + esc(stem.replace(/ё/g, 'е').replace(/е/g, '[её]')) + '(?:а|я|у|ю|е|ы|и|ой|ей|ою|ею|ом|ем|ым|им|ь)?(?![а-яё])'); };
DLG.toks = function (name) { return String(name || '').replace(/[«»"(),.;:!?]/g, ' ').split(/[\s\-]+/).filter(function (w) { return w.length >= 3 && /^[А-ЯЁA-Z]/.test(w) && !DLG.TITLE.test(w); }); };
// the people the hero could be talking to here
DLG.people = function (st) {
  var out = [], seen = {}, dead = st.dead || {}, put = function (name, src, id) { if (!name || (G.NP && G.NP.nameOk && !G.NP.nameOk(name))) return; var al = G.NP ? G.NP.alias(name) : lc(name); if (seen[al]) return; if (id && dead[id]) return; if (G.DT && G.DT.find && G.DT.find(st, name)) return; seen[al] = 1; out.push({ al: al, name: name, src: src, id: id || null }); };
  try { if (G.PT && G.PT.list) G.PT.list(st).forEach(function (p) { put(p.name, 'party', p.id); }); } catch (e) {}
  ((G.W.regions[st.region] || {}).npcs || []).forEach(function (k) { if (G.W.npcs[k]) put(G.W.npcs[k].name, 'world', k); });
  var node = G.MAP ? G.MAP.here(st) : ''; Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (c && (!node || c.node === node)) { var w = G.NP && G.NP.worldBy(c.name); put(w ? w.n.name : c.name, 'cast', w ? w.id : null); } });
  Object.keys(st.minor || {}).forEach(function (k) { put(k, 'minor'); });
  Object.keys(st.met || {}).concat(Object.keys(st.npcRel || {})).concat(DLG.metWorld(st)).forEach(function (k) { if (G.W.npcs[k]) put(G.W.npcs[k].name, 'met', k); });
  return out;
};
// v0.9.1: world people the hero has met (a meeting is kept in npcMet by name), wherever they are now
DLG._wal = null;
DLG.metWorld = function (st) { var nm = st.npcMet || {}; if (!DLG._wal) { var m = Object.create(null); Object.keys(G.W.npcs).forEach(function (k) { m[G.NP ? G.NP.alias(G.W.npcs[k].name) : lc(G.W.npcs[k].name)] = k; }); DLG._wal = m; }
  return Object.keys(nm).map(function (al) { return DLG._wal[al]; }).filter(Boolean); };
DLG.findIn = function (st, text) { // the earliest person named in a text
  var t = String(text || ''), low = lc(t), best = null, bi = 1e9;
  DLG.people(st).forEach(function (p) { DLG.toks(p.name).forEach(function (w) { var m, i = -1;
    if (DLG.COMMON.test(w)) { m = DLG.capRe(w).exec(t); if (m) i = m.index; }
    else { m = new RegExp(DLG.tokRe(w)).exec(low); if (m) i = m.index; }
    if (i >= 0 && i < bi) { bi = i; best = p; } }); });
  return best;
};
DLG.CUE = /(говорю|скажу|сказать|спрашиваю|спрошу|спросить|отвечаю|отвечу|кричу|шепчу|прошу|попрошу|предлагаю|обещаю|соглашаюсь|отказываюсь|рассказываю|расспрашиваю|уточняю|интересуюсь|торгуюсь|угрожаю|благодарю|извиняюсь|возражаю|настаиваю|намекаю|признаюсь|обращаюсь|окликаю|здороваюсь|прощаюсь|киваю|улыбаюсь|усмехаюсь|ему|ей|его|её|ее|него|неё|нее|с ним|с ней|«|"|^\s*—|^\s*-\s|\?)/i;
DLG.cue = function (text) { return DLG.CUE.test(String(text || '')); };
DLG.cur = function (st, maxAge) { var t = DLG.ensure(st), c = t.cur; if (!c) return null; if (c.region !== st.region) return null; if ((st.turn || 0) - c.t > (maxAge == null ? 2 : maxAge)) return null; if ((st.dead || {})[c.id] || (G.DT && G.DT.find && G.DT.find(st, c.name))) return null; return c; };
DLG.set = function (st, p, how) { var t = DLG.ensure(st), c = t.cur; if (c && c.al === p.al && c.region === st.region && (st.turn || 0) - c.t <= 3) { c.t = st.turn || 0; c.n = (c.n || 1) + (c.lt === st.turn ? 0 : 1); c.lt = st.turn || 0; c.how = how; return c; } t.cur = { al: p.al, name: p.name, id: p.id || null, src: p.src, region: st.region, t: st.turn || 0, since: st.turn || 0, n: 1, lt: st.turn || 0, how: how }; return t.cur; };
DLG.before = function (st, text) {
  var p = DLG.findIn(st, text), t = DLG.ensure(st); t.now = null;
  if (p) { DLG.set(st, p, 'name'); t.now = p.al; return p; }
  var c = DLG.cur(st, 2); if (c && DLG.cue(text)) { DLG.set(st, c, 'cue'); t.now = c.al; return c; }
  return null;
};
// what a person said in the master's text
DLG.speech = function (prose) {
  var t = String(prose || ''), seg = [];
  (t.match(/«[^»]{3,400}»/g) || []).forEach(function (q) { seg.push(q.slice(1, -1)); });
  t.split(/\n+/).forEach(function (line) { var l = line.trim(); if (!/^[—–-]\s/.test(l)) return; l = l.replace(/^[—–-]\s*/, '').replace(/([,!?…])?\s+[—–]\s+[а-яё][^—–]*?[.!?…]\s*[—–]\s+/gi, function (m, p) { return (p && p !== ',' ? p : '.') + ' '; }).replace(/([,!?…])?\s+[—–]\s+[а-яё][^—–]*?[.!?…]?$/i, function (m, p) { return p && p !== ',' ? p : '.'; }); if (l.length >= 3) seg.push(l); });
  return cut(seg.join(' / '), 260);
};
DLG.speakerIn = function (st, prose) { // a known person who speaks in the master's text
  var ss = (G.MEM ? G.MEM.sentences(prose) : String(prose || '').split(/[.!?…]+/)), out = null;
  var people = DLG.people(st); if (!people.length) return null;
  for (var i = 0; i < ss.length && !out; i++) { var s = ss[i]; if (!/[«»—]|(говорит|отвечает|бросает|шепчет|спрашивает|усмехается|хмыкает|кивает|цедит|роняет|произносит|добавляет|ворчит|смеётся|смеется|вздыхает)/.test(s)) continue; var p = DLG.findIn(st, s); if (p) out = p; }
  return out;
};
DLG.after = function (st, prose) {
  var t = DLG.ensure(st), sp = DLG.speech(prose), c = null;
  if (t.now) c = t.cur && t.cur.al === t.now && t.cur.t === (st.turn || 0) ? t.cur : null; // spoken to this turn, even if the scene moved on afterwards
  else if (sp && DLG.cue(st.lastInput || '')) { var p = DLG.speakerIn(st, prose); if (p) c = DLG.set(st, p, 'reply'); }
  else if (sp) { var p2 = DLG.speakerIn(st, prose), c0 = DLG.cur(st, 1); if (p2 && c0 && p2.al === c0.al) c = DLG.set(st, p2, 'reply'); }
  if (!c || !sp) return null;
  var l = t.log[c.al] = Array.isArray(t.log[c.al]) ? t.log[c.al] : [], q = cut(st.lastInput || '', 160), last = l[l.length - 1];
  if (last && last.t === st.turn) { last.a = cut(last.a + ' / ' + sp, 300); }
  else l.push({ t: st.turn || 0, d: st.day || 1, q: q, a: sp, r: G.W.regions[st.region] ? G.W.regions[st.region].name : '' });
  if (l.length > DLG.MAX_LOG) t.log[c.al] = l.slice(-DLG.MAX_LOG);
  var ks = Object.keys(t.log); if (ks.length > 70) { ks.sort(function (a, b) { var la = t.log[a], lb = t.log[b]; return ((la[la.length - 1] || {}).t || 0) - ((lb[lb.length - 1] || {}).t || 0); }); delete t.log[ks[0]]; }
  return c;
};
DLG.talks = function (st, al) { var t = DLG.ensure(st); return (t.log[al] || []).slice(); };
// attitude and levers
DLG.rel = function (st, c) { if (c.id && G.W.npcs[c.id]) return { rel: (st.npcRel || {})[c.id] || 0, bond: (st.bond || {})[c.id] || 0 }; var m = (st.minor || {})[c.name]; if (m) return { rel: m.rel || 0, bond: m.bond || 0 }; return { rel: 0, bond: 0 }; };
DLG.mood = function (r, fem) { var a = function (m, f) { return fem ? f : m; }; return r <= -5 ? a('враждебен', 'враждебна') : r <= -2 ? a('неприязнен', 'неприязненна') : r <= -1 ? a('насторожен', 'насторожена') : r <= 0 ? a('нейтрален', 'нейтральна') : r <= 1 ? a('расположен', 'расположена') : r <= 3 ? a('дружелюбен', 'дружелюбна') : a('доверяет герою', 'доверяет герою'); };
DLG.fem = function (st, c) { try { var p = G.NP.get(st, { name: c.name, role: c.role || '' }); if (p && !p.none && p.gender) return p.gender === 'f'; } catch (e) {} return G.CT ? G.CT.fem(c.name) : false; };
DLG.LEVERS = [
  ['money', /(денег|деньг|золот|плат[аиуеы]|богат|выгод|торгу|жад|копит|казн|серебр|наживает|прибыл|сделк|долг)/, 'деньги и выгода'],
  ['fear', /(страх|бои[тш]ся|боится|трус|опасает|прячет|прячется|скрывает|запуган|дрожит)/, 'страх: давление действует'],
  ['faith', /(вер[аыуеой]?(?![а-яё])|бог|свят|молит|церк|солнц|храм|грех|покаян|ересь|проклят)/, 'вера и святыни'],
  ['family', /(сестр|брат[аеу]?(?![а-яё])|дочь|дочер|сын[аеу]?(?![а-яё])|мать|отец|отца|муж[аеу]?(?![а-яё])|жен[аыуе]|семь[яеию]|дет[еяи]|внук|внучк)/, 'семья и близкие'],
  ['revenge', /(мест[ьи]|отомст|ненавид|обид)/, 'месть и старые счёты'],
  ['power', /(власт|влиян|титул|земл[яиюе]|трон|корон|возвыс|должност)/, 'власть и положение'],
  ['knowledge', /(знани|книг|тайн[аыуе]|истин|рукопис|архив|летопис|учён|учен)/, 'знания и тайны'],
  ['freedom', /(свобод|выбраться|сбежать|выход|уйти|вырваться|из этой дыры)/, 'свобода и выход из положения'],
  ['pride', /(гордост|горд|чест[ьи](?![а-яё])|слав[аыуе]|уважени|признани)/, 'честь и гордость: лесть или вызов'],
  ['drink', /(выпивк|вин[оау](?![а-яё])|пьян|трезв|брага|медовух)/, 'выпивка']
];
DLG.levers = function (c, extraText) { var t = lc([c.wants, c.voice, c.role, c.secret, extraText].filter(Boolean).join(' ')), out = []; DLG.LEVERS.forEach(function (l) { if (l[1].test(t)) out.push(l); }); return out; };
DLG.card = function (st, c) { // everything known about a person, in one object
  var w = c.id && G.W.npcs[c.id] ? G.W.npcs[c.id] : null, k = G.CT ? (st.cast || {})[G.CT.key(c.name)] : null, m = (st.minor || {})[c.name] || null;
  var o = { name: c.name, id: c.id, role: w ? w.role : (k ? k.role : (m ? m.note : '')), voice: w ? w.voice : '', wants: w ? w.wants : '', secret: w ? w.secret : '', age: w ? w.age : (k && k.age) || (m && m.age) || 0, look: k ? k.look : '', att: k ? k.att : '', facts: (k ? k.facts : []).slice(-4) };
  if (w && st.npcNotes && st.npcNotes[c.id]) o.facts = o.facts.concat([st.npcNotes[c.id]]);
  var r = DLG.rel(st, c); o.rel = r.rel; o.bond = r.bond; o.fem = DLG.fem(st, o); return o;
};
DLG.block = function (st) {
  var c = DLG.cur(st, 0); if (!c) return '';
  var o = DLG.card(st, c), L = [], lv = DLG.levers(o), talks = DLG.talks(st, c.al).filter(function (x) { return x.t < (st.turn || 0); }).slice(-4);
  var th = G.SG ? G.SG.open(st).filter(function (t) { return t.who && G.NP && G.NP.alias(t.who) === c.al; }) : [];
  L.push('СОБЕСЕДНИК СЕЙЧАС (с ним/ней идёт разговор; ход разговора ' + (c.n || 1) + '): ' + o.name + (o.age ? ' (' + o.age + ' л., ' + (o.fem ? 'ж' : 'м') + ')' : ' (' + (o.fem ? 'ж' : 'м') + ')') + (o.role ? ' — ' + cut(o.role, 120) : '') + '.');
  if (o.voice) L.push('Голос и манера (держи их неизменными): ' + o.voice);
  if (o.look) L.push('Вид: ' + o.look + '.');
  if (o.wants) L.push('Чего хочет: ' + o.wants + '.');
  if (o.secret) L.push('Тайна (знаешь только ты; не выдавай без причины — только при сильном рычаге, ошибке NPC или долгом доверии): ' + o.secret);
  L.push('К герою: ' + DLG.mood(o.rel, o.fem) + (o.rel ? ' (' + G.sgn(o.rel) + ')' : '') + (o.bond ? ', близость ' + o.bond + '/10' : '') + (o.att ? ', «' + o.att + '»' : '') + '.');
  if (lv.length) L.push('Рычаги (что на него/неё действует): ' + lv.map(function (l) { return l[2]; }).join('; ') + '.');
  if (o.facts.length) L.push('Уже сказал(а) герою: ' + o.facts.map(function (f) { return cut(f, 120); }).join(' / ') + '.');
  if (talks.length) L.push('Прошлые разговоры (помнит их и может сослаться): ' + talks.map(function (x) { return 'день ' + x.d + ' — герой: «' + cut(x.q, 90) + '» → ' + (o.fem ? 'она' : 'он') + ': «' + cut(x.a, 150) + '»'; }).join('; ') + '.');
  if (th.length) L.push('Нити с этим человеком: ' + th.map(function (t) { return '#' + t.id + ' ' + cut(t.s, 90); }).join('; ') + '.');
  L.push('Отвечай как этот человек: по существу на каждый вопрос героя (или уклоняйся в образе, с причиной), своим голосом, со своими целями; разговор продолжается с той же реплики.');
  return L.join('\n');
};
DLG.lite = function (st) { var c = DLG.cur(st, 0); if (!c) return ''; var o = DLG.card(st, c), t = DLG.talks(st, c.al).slice(-1)[0]; return cut('СОБЕСЕДНИК: ' + o.name + (o.voice ? ' — ' + o.voice : '') + '; к герою: ' + DLG.mood(o.rel, o.fem) + (t ? '; прошлый разговор: «' + t.a + '»' : ''), 420); };
// social checks: attitude, greed and fear change the DC
DLG.SOCIAL = { persuasion: 1, deception: 1, intimidation: 1 };
DLG.PAY = /(плач[уиу]|заплач|даю|дам|предлагаю|сую|сунуть|подкуп|взятк|монет|золот|серебр|грош)/i;
DLG.mods = function (st, b, text) {
  if (!b || b.tag !== 'CHECK' || !DLG.SOCIAL[b.skill]) return null;
  var c = (b.why && DLG.findIn(st, b.why)) || DLG.cur(st, 0); if (!c) return null;
  var o = DLG.card(st, c), lv = DLG.levers(o).map(function (l) { return l[0]; }), mods = [], first = String(o.name).split(' ').filter(function (w) { return !DLG.TITLE.test(w); })[0] || o.name, add = function (d, why) { if (d) mods.push({ d: d, why: why }); };
  var r = o.rel;
  if (b.skill === 'persuasion') { add(-G.clamp(Math.round(r / 2), -3, 3), 'отношение (' + first + ' ' + DLG.mood(r, o.fem) + ')'); if (o.bond >= 5) add(-1, 'близость'); if (lv.indexOf('money') >= 0 && DLG.PAY.test(text || '')) add(-2, 'жадность: ты платишь'); }
  if (b.skill === 'deception') { if (r <= -3) add(2, first + ' не доверяет тебе'); else if (r >= 4) add(-2, first + ' тебе верит'); if (lv.indexOf('money') >= 0 && DLG.PAY.test(text || '')) add(-1, 'жадность: ты платишь'); }
  if (b.skill === 'intimidation') { if (lv.indexOf('fear') >= 0) add(-2, first + ' боится'); if (lv.indexOf('pride') >= 0) add(1, first + (o.fem ? ' горда' : ' горд') + ' и не терпит угроз'); if (r >= 4) add(1, 'угроза от друга ранит, а не пугает'); }
  mods = mods.filter(function (m) { return m.d; }); if (!mods.length) return null;
  var tot = G.clamp(mods.reduce(function (a, m) { return a + m.d; }, 0), -4, 4); return { tot: tot, list: mods, who: o.name };
};
var _val = G.P.validate; G.P.validate = function (st, tags) {
  var out = _val.apply(this, arguments);
  try { if (st && st.pc && out && out.block && out.block.tag === 'CHECK' && !out.block.mods) { var m = DLG.mods(st, out.block, st.lastInput); if (m) { var dc0 = out.block.dc; out.block.dc = G.clamp(dc0 + m.tot, 5, 25); out.block.dc0 = dc0; out.block.mods = m.list.map(function (x) { return (x.d > 0 ? '+' : '−') + Math.abs(x.d) + ' ' + x.why; }); } } } catch (e) { if (G.DEBUG) throw e; }
  return out;
};
// context
var _ctx = G.PR.context; G.PR.context = function (st) {
  var s = _ctx.apply(this, arguments);
  try { var b = DLG.block(st); if (b) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + b + '\n' + s.slice(end) : s + '\n' + b; }
    // the map, trade and other blocks used to be appended after the end marker: the marker goes last, right before the history
    var m = s.match(/\n?=== КОНЕЦ КОНТЕКСТА[^\n]*===/); if (m && s.slice(m.index + m[0].length).trim()) s = s.slice(0, m.index) + s.slice(m.index + m[0].length) + '\n' + m[0].replace(/^\n/, ''); } catch (e) { if (G.DEBUG) throw e; }
  return s;
};
// the backup master (a 15 200-character cap): before v0.7 the context alone filled the cap and G.PR.fit dropped every recent turn,
// so the backup answered with no history at all. Now the last turns and the story digest (focus, threads, the person spoken to,
// the last chapter, a recalled episode) get their room first, and the long context lines are shortened to fit — never the rules.
G.PR.LITE_MAX = 15200;
G.PR.liteFit = function (st, tail, sys, digest) {
  var hist = (st.history || []).slice(-4).map(function (m) { return { role: m.role, content: G.PR.cut(m.content, 760) }; });
  while (hist.length && hist[0].role === 'assistant') hist.shift();
  if (tail && hist.length) hist[hist.length - 1].content += '\n\n' + tail;
  var hs = hist.reduce(function (a, m) { return a + m.content.length + 20; }, 0), room = G.PR.LITE_MAX - hs - digest.length - 60;
  var shorten = function (text, re, cap) { return text.replace(re, function (line) { return line.length > cap ? G.PR.cut(line, cap) : line; }); };
  var steps = [[/^ЛЕТОПИСЬ:[^\n]*/m, 900], [/^СОСТОЯНИЕ:[^\n]*/m, 1100], [/^- [a-z_]+: [^\n]*/gm, 200], [/^•[^\n]*/gm, 380], [/^ЗАМЕТКИ МАСТЕРА:[^\n]*/m, 200], [/^ПОЛОЖЕНИЕ ГЕРОЯ[^\n]*/m, 300], [/^ПРЕДЫСТОРИЯ ГЕРОЯ[^\n]*/m, 420], [/^Фракции ЗДЕСЬ[^\n]*/m, 320], [/^ЖИТЕЛИ ДРУГИХ МЕСТ[^\n]*/m, 600], [/^МИРОВОЗЗРЕНИЕ ГЕРОЯ:[^\n]*/m, 300], [/^ЛЕТОПИСЬ:[^\n]*/m, 600], [/^СОСТОЯНИЕ:[^\n]*/m, 800], [/^- [a-z_]+: [^\n]*/gm, 130]];
  for (var i = 0; i < steps.length && sys.length > room; i++) sys = shorten(sys, steps[i][0], steps[i][1]);
  while (sys.length > room && hist.length > 2) { var gone = hist.shift(); hs -= gone.content.length + 20; room += gone.content.length + 20; while (hist.length && hist[0].role === 'assistant') { var g2 = hist.shift(); room += g2.content.length + 20; } }
  if (sys.length > room) sys = sys.slice(0, Math.max(4000, room));
  return G.PR.merge([{ role: 'system', content: sys + (digest ? '\n' + digest : '') }].concat(hist));
};
var _lite = G.PR.buildLite; G.PR.buildLite = function (st, tail) {
  var msgs = _lite.apply(this, arguments);
  try { if (!msgs.length || msgs[0].role !== 'system') return msgs;
    var dg = [G.SG ? G.SG.LITE + '\n' + G.SG.lite(st) : '', DLG.LITE + (DLG.lite(st) ? '\n' + DLG.lite(st) : '')].concat((G.PR.LITE_EXTRA || []).map(function (f) { try { return f(st); } catch (e) { return ''; } }), [G.MEM ? G.MEM.lite(st) : '']).filter(Boolean).join('\n');
    msgs = G.PR.liteFit(st, tail, msgs[0].content, G.PR.cut(dg, 2200 + 420 * (G.PR.LITE_EXTRA || []).length));
  } catch (e) { if (G.DEBUG) throw e; }
  return msgs;
};
// the DM loop: who is spoken to before the call, what was answered after it
var _run = G.DM.run; G.DM.run = function (st, hooks, fresh) {
  try { DLG.ensure(st); if (fresh) DLG.before(st, st.lastInput || ''); } catch (e) { if (G.DEBUG) throw e; }
  return Promise.resolve(_run.apply(this, arguments)).then(function (r) {
    try { var last = (st.log || []).filter(function (l) { return l.t === 'dm'; }).slice(-1)[0]; if (last && last.turnTalk !== st.turn) { last.turnTalk = st.turn; DLG.after(st, last.s); } } catch (e) { if (G.DEBUG) throw e; }
    return r;
  });
};
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) DLG.ensure(r); } catch (e) { if (G.DEBUG) throw e; } return r; };
// the rules for the master
DLG.DOC = [
'',
'## ДИАЛОГИ',
'- Разговор с NPC — настоящий разговор, а не справка. NPC отвечает по существу на КАЖДЫЙ вопрос героя: говорит, что знает, или уклоняется в образе и с причиной (страх, выгода, гордость, тайна, приказ). Не пропускай вопросы, не отвечай общими словами.',
'- В разговорном ходе — 2–6 живых реплик NPC (можно до 350 слов, если есть что сказать), между ними жест, взгляд, пауза, дело в руках — 1–2 штриха, не больше. Реплики подписаны: кто говорит, всегда ясно.',
'- Голос неизменен: каждый NPC звучит так же, как в прошлый раз (манера, словечки, обращения из блоков «СОБЕСЕДНИК» и справки о NPC). Грубый остаётся грубым, вежливый — вежливым, пока что-то не изменит его отношение.',
'- У NPC свои цели: он торгуется, ставит условия, просит встречную услугу, задаёт встречные вопросы, проверяет героя, может солгать (и ложь потом всплывёт), может обидеться или уйти, если есть причина. Отношение меняется от слов героя — отметь это [NPC id=… rel=…] или [BOND].',
'- Знания ограничены: NPC знает только то, что мог видеть, слышать или узнать по своему ремеслу. Чего не знает — так и говорит и, если может, называет, кто знает и где его искать (это новая зацепка).',
'- Раскрывай слоями: сначала то, что NPC сказал бы любому; глубже — за доверие, плату, услугу, удачную проверку; тайну — только при сильном рычаге, ошибке NPC или долгой дружбе. Не выкладывай всё в одной реплике.',
'- Память: NPC помнит прошлые разговоры, обещания героя, его поступки и слухи о нём — ссылается на них, спрашивает, выполнено ли обещанное. Обещание героя или просьбу NPC запиши нитью [THREAD …].',
'- В групповой сцене у каждого своя позиция; NPC могут перебивать и спорить друг с другом. Кто не участвует — молчит.',
'- Не заканчивай разговор за героя и не вкладывай ему слов. Ход заканчивается репликой или действием NPC, на которое игрок может ответить.',
'- СЛ социальных проверок (persuasion, deception, intimidation) ставь по трудности самой просьбы; отношение NPC к герою, его жадность или страх движок добавит к СЛ сам и покажет игроку.'
].join('\n');
DLG.LITE = 'ДИАЛОГИ: NPC отвечает на каждый вопрос героя своим неизменным голосом, со своими целями; помнит прошлые разговоры; раскрывает тайны слоями.';
G.PR.SYSTEM = G.PR.SYSTEM.replace('- Каждый ход: 120–250 слов.', '- Каждый ход: 120–250 слов; в разговорном ходе, когда NPC есть что сказать, — до 350 слов.') + '\n' + DLG.DOC;
})();
