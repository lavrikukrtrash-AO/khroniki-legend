// a8zzzzzzz_fwar: v0.6.5 war on factions. Any faction of the world can be broken and destroyed — never in one turn: each has a
// strength (the big Church 8, the Псы Вдовы 4, the Молчальники 2) and weak points taken from the world (its head, its money, its
// stronghold, its secret). A blow is a deed the hero did in a scene; the death of a faction's head and won fights against its people
// count by themselves. At strength 0 the faction is broken: the hero finishes it (destroyed for good — its shops close, its allies
// turn cold, its rivals warm up) or makes it serve him; or spares it, and it slowly recovers. Дети Тихой Матери are the sect of the
// «Тьма» tab: destroying the faction is destroying the sect. Three factions the world already had people for are added: the band of
// Богдан Чёрный, Ефросинья's marauders and the court of Аурель.
(function () {
var FW = G.FW = {}, R = G.R, C = G.C;
var lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
var clean = function (s, n) { return String(s || '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f<>"`\[\]«»]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 60); };
var jn = function (st, s) { if (Array.isArray(st.journal)) st.journal.push({ t: 'ms', s: s }); };
var sub = function (st, effs, ch) { if (!effs.length) return; G.P.apply(st, { apply: effs, rejected: [] }).forEach(function (x) { if (ch) ch.push(x); }); };
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

G.W.factions.bandits = { name: 'Вольница Богдана Чёрного', desc: 'Крупнейшая банда Пограничья: дезертиры обеих армий, беглые холопы и висельники, три сотни сабель. Держат дороги Пустоши Двух Знамён, берут дань с обозов и слобод. Атаман Богдан хочет стать князем, а не бандитом.' };
G.W.factions.marauders = { name: 'Мародёры Ефросиньи', desc: 'Шайка, что копается в руинах Злотограда: выносит всё, что можно продать, режет чужаков и ищет княжескую казну.' };
G.W.factions.court = { name: 'Королевский двор Вельмарки', desc: 'Двор старого короля Казимира IV в Ауреле. Канцлер Ирена Валь правит от его имени, барон Сторож держит столичную стражу, гвардия Короны стережёт дворец. Двор полон заговоров.' };
G.AL.FACTION.bandits = { cn: 2, ce: 1, cg: 0, nn: 0, ne: 1, ng: -1, ln: -1, lg: -2, le: 0 };
G.AL.FACTION.marauders = { cn: 1, ce: 1, ne: 1, nn: 0, cg: 0, ng: -1, ln: -1, lg: -1, le: 0 };
G.AL.FACTION.court = { ln: 2, lg: 1, le: 1, nn: 0, ng: 0, ne: 0, cn: -1, cg: -1, ce: -2 };

// [id, what, blow, npc]: a weak point is used once; a head's death uses it by itself
// a weak point marked secret (s) is a secret of the «Хроники»: the master knows it, the «Фракции» tab hides it until it is struck
var w = function (l) { return l.map(function (x) { return { id: x[0], t: x[1], n: x[2], npc: x[3] || '', s: !!x[4] }; }); };
FW.F = {
  church: { max: 8, regions: ['upper', 'catacombs', 'monastery'], ally: ['inquisition', 'court'], rival: ['cult', 'barrow', 'doctors'], al: { lc: -1, ge: 0 }, mons: ['plague_knight'],
    weak: w([['head', 'архидьякон Сильвестр: без него собор расколется', 2, 'silvestr'], ['cup', 'Чаша Первого Мора: показать городу, что хворь идёт от причастия', 2, '', 1], ['cathedral', 'Собор Скованного Солнца и катакомбы под ним', 2], ['treasury', 'соборная казна', 1], ['flock', 'паства: проповедь против собора, бунт прихожан, раскол', 1]]),
    strike: 'анафема и награда за голову, проповеди против героя, Инквизиция по следу, в храмах героя не лечат', heir: 'вера не исчезает: остаются сельские попы, монахи и тайные общины, а Инквизиция без Церкви — горстка фанатиков' },
  inquisition: { max: 5, regions: ['upper', 'lower'], ally: ['church'], rival: ['cult', 'doctors'], al: { lc: -1, ge: 0 }, mons: ['flagellant'],
    weak: w([['head', 'брат Ансельм', 2, 'anselm'], ['rash', 'серые пятна под перчаткой Ансельма: инквизитор сам болен хворью', 1, '', 1], ['brothers', 'два десятка братьев: перебить, перекупить, разогнать', 2], ['list', 'список «очищения»: выкрасть или предать огласке', 1], ['pyres', 'костры и запасы смолы для сожжения Нижнего города', 1]]),
    strike: 'обвинение в ереси, засады братьев, костёр для друзей героя', heir: 'уцелевшие братья уходят в столицу и однажды вернутся с новым списком' },
  widows: { max: 4, regions: ['gate'], ally: [], rival: ['river'], al: { lc: 0, ge: 0 }, mons: ['guard', 'mastiff', 'veteran'],
    weak: w([['head', 'капитан Грета Вдовья', 2, 'greta'], ['pay', 'жалованье: маркграф не платит третий месяц — перекупить или распустить роту', 2], ['gate', 'карантинные ворота: отбить или открыть для всех', 1], ['camp', 'казарма и обоз у ворот', 1]]),
    strike: 'ворота закрыты для героя, награда за его голову, наёмники на дорогах', heir: 'без роты ворота стоят открытыми: беженцы уходят в город, а с ними и хворь' },
  doctors: { max: 2, regions: ['lower'], ally: ['silent'], rival: ['inquisition'], al: { lc: 0, ge: -1 }, mons: [],
    weak: w([['head', 'доктор Лазарь Мороз', 2, 'lazar'], ['cellar', 'подвал кожевни и сыворотки, испытанные на живых: предать огласке', 1, '', 1], ['masks', 'лекари в масках: разогнать, запугать', 1]]),
    strike: 'героя не лечат, о нём ползут слухи', heir: 'Нижний город лечат только знахарки и молитва' },
  barrow: { max: 6, regions: ['barrows'], ally: [], rival: ['church'], al: { lc: 0, ge: 1 }, mons: ['wight', 'skeleton'],
    weak: w([['head', 'Князь Ворон', 2, 'voron'], ['cup', 'Чаша — его погребальный дар: вернуть в курган или разбить его мечом или обрядом Ружи', 2, '', 1], ['mounds', 'курганы: запечатать, засыпать, освятить', 1], ['wights', 'курганные стражи и мёртвые дружинники', 1]]),
    strike: 'мертвецы выходят из земли, вороны следят за героем, ему снятся курганы', heir: 'курганы спят; Братство Чёрного Кургана осталось без князя' },
  guild: { max: 6, regions: ['solvych', 'belovodye'], ally: [], rival: ['river'], al: { lc: -1, ge: 0 }, mons: ['thug'],
    weak: w([['head', 'гильдмейстерша Любава Ростова', 2, 'lyubava'], ['chain', 'цепь на реке: разорвать гильдейский запрет', 2], ['grain', 'склады соли и зерна', 1], ['judges', 'купленные судьи и тайная плата инквизиции за «очищение» конкурентов: предать огласке', 1, '', 1]]),
    strike: 'цены для героя растут, наёмные громилы, суды и долговые ямы', heir: 'копи и склады делят старшины и Речное братство; соль дешевеет' },
  river: { max: 4, regions: ['brodishche', 'belovodye', 'zavodye'], ally: [], rival: ['guild', 'widows'], al: { lc: 1, ge: 0 }, mons: [],
    weak: w([['head', 'Сом, старший братства', 2, 'som'], ['depot', 'склад на дне у Пристани Висельников — с чужим товаром и чужими телами', 2, '', 1], ['boats', 'лодки и паромы', 1], ['fords', 'броды: перекрыть или выдать гильдии', 1]]),
    strike: 'переправы для героя закрыты, лодки не возят, в реке всплывает тело', heir: 'перевоз и броды забирает гильдия, контрабанда уходит ниже по реке' },
  silent: { max: 2, regions: ['skit'], ally: ['doctors'], rival: [], al: { lc: 0, ge: -1 }, mons: [],
    weak: w([['head', 'отец Пимен', 2, 'pimen'], ['chronicles', 'летописи скита', 1], ['skit', 'обитель на горе', 1]]),
    strike: 'молчание: двери скита закрыты, травы и знаки не для героя', heir: 'летописи пропали, горы снова безлюдны' },
  bandits: { max: 5, regions: ['frontier', 'kurya'], ally: [], rival: ['court', 'marauders'], al: { lc: 1, ge: 0 }, mons: ['bandit', 'captain', 'veteran', 'warlord'],
    weak: w([['head', 'атаман Богдан Чёрный', 2, 'bogdan'], ['title', 'титул: Богдан продаст свои сабли тому, кто сделает его князем', 2], ['camps', 'станы в Пустоши Двух Знамён', 1], ['tribute', 'дань с обозов и слобод', 1]]),
    strike: 'засады на дорогах, сожжённые обозы, выкуп за пленных', heir: 'сабли расходятся по малым шайкам и наёмным ротам' },
  marauders: { max: 3, regions: ['zlotograd'], ally: [], rival: ['bandits'], al: { lc: 1, ge: 0 }, mons: ['bandit', 'captain'],
    weak: w([['head', 'атаманша Ефросинья', 2, 'efrosinya'], ['vault', 'княжий подвал и казна: опередить их или завалить вход', 1], ['loot', 'склады награбленного в руинах', 1]]),
    strike: 'ловушки в руинах, нож в спину, мародёры на хвосте', heir: 'руины Злотограда снова принадлежат мёртвым и одиночкам вроде Крысы' },
  court: { max: 8, regions: ['capital'], ally: ['church'], rival: ['bandits'], al: { lc: -1, ge: 0 }, mons: ['royal_guard', 'court_mage', 'guard'],
    weak: w([['head', 'канцлер Ирена Валь: фактически правит двором', 2, 'irena'], ['guard', 'барон Ростислав Сторож и столичная стража', 2, 'storozh'], ['plot', 'заговор: барон Сторож травит короля без ведома канцлера — предать огласке', 2, '', 1], ['royal_guard', 'гвардия Короны', 1], ['seal', 'королевская печать и казна', 1]]),
    strike: 'приказ об аресте, наёмные убийцы, конфискация, стража у каждых ворот столицы', heir: 'Вельмарка остаётся без власти: её делят бароны, атаманы и Церковь; король Казимир, если жив, — старик без двора' }
};
FW.IDS = Object.keys(FW.F); // the cult is not here: it is the sect «Дети Тихой Матери» (G.DK)
FW.ALL = Object.keys(G.W.factions);
FW.ST = { calm: 'мир', war: 'война', broken: 'сломлена', vassal: 'подчинена герою', gone: 'уничтожена' };
FW.STRICT = { church: /(церк|скованн\S* солнц|собор)/, inquisition: /(инквиз|пепельн\S* крест|багрян\S* крест)/, cult: /(тих\S* матер|ведан)/, widows: /(пс\S* вдов|грет)/, doctors: /(чумн\S* лекар|лекари|лазар)/,
  barrow: /(курганн\S* (народ|княз)|князь ворон|князя ворон)/, guild: /(солян\S* гильд|гильди|любав)/, river: /(речн\S* братств|контрабанд)/, silent: /(молчальн|скит)/,
  bandits: /(вольниц|богдан|банд\S* погранич)/, marauders: /(ефросин|мародер)/, court: /(королевск\S* двор|двор\S* корол|канцлер|ирен|аурел|двор вельмар)/ };
FW.resolve = function (x) {
  var s = lc(clean(x, 60)); if (!s) return ''; if (own(G.W.factions, s)) return s; var i, best = '', at = 1e9;
  for (i = 0; i < FW.ALL.length; i++) if (lc(G.W.factions[FW.ALL[i]].name) === s) return FW.ALL[i];
  for (i = 0; i < FW.ALL.length; i++) { var re = FW.STRICT[FW.ALL[i]]; if (!re) continue; var m = s.search(re); if (m >= 0 && m < at) { at = m; best = FW.ALL[i]; } }
  return best;
};
FW.name = function (id) { return (G.W.factions[id] || {}).name || id; };
FW.head = function (id) { var F = FW.F[id], h = F && F.weak.filter(function (x) { return x.id === 'head'; })[0]; return h && G.W.npcs[h.npc] ? { id: h.npc, name: G.W.npcs[h.npc].name } : null; };
FW.dead = function (st, npc) { return !!(npc && G.DT && G.DT.byId && G.DT.byId(st, npc)); };

// ---- state: st.fw = { f: { id: { st, str, hits: {weak: day}, day, rday, fday, end } }, q: [chips waiting for a turn] }
FW.ensure = function (st) { // sanitized in place: records handed out by FW.touch stay the live ones
  if (!st) return null; var d = st.fw; if (!d || typeof d !== 'object' || Array.isArray(d)) d = st.fw = {};
  if (!d.f || typeof d.f !== 'object' || Array.isArray(d.f)) d.f = {};
  Object.keys(d.f).forEach(function (k) { var x = d.f[k], F = own(FW.F, k) ? FW.F[k] : null; if (!F || !x || typeof x !== 'object' || Array.isArray(x) || !own(FW.ST, x.st)) { delete d.f[k]; return; }
    if (!x.hits || typeof x.hits !== 'object' || Array.isArray(x.hits)) x.hits = {};
    Object.keys(x.hits).forEach(function (wk) { if (!F.weak.some(function (y) { return y.id === wk; })) delete x.hits[wk]; else x.hits[wk] = Math.floor(+x.hits[wk] || 0); });
    x.str = G.clamp(Math.floor(+x.str || 0), 0, F.max); ['day', 'rday', 'fday', 'end'].forEach(function (f) { x[f] = Math.floor(+x[f] || 0); }); });
  if (!Array.isArray(d.q)) d.q = []; if (d.q.length > 12 || d.q.some(function (x) { return typeof x !== 'string'; })) d.q = d.q.filter(function (x) { return typeof x === 'string'; }).slice(-12);
  return d;
};
FW.get = function (st, id) { var d = FW.ensure(st); return (d && d.f[id]) || null; };
FW.touch = function (st, id) { var d = FW.ensure(st); if (!d.f[id]) d.f[id] = { st: 'calm', str: FW.F[id].max, hits: {}, day: st.day || 1, rday: st.day || 1, fday: 0, end: 0 }; return d.f[id]; };
FW.status = function (st, id) {
  if (id === 'cult') { var s = G.DK && G.DK.sect(st, 'mother'); return s && s.st === 'gone' ? 'gone' : 'calm'; }
  var x = FW.get(st, id); return x ? x.st : 'calm';
};
FW.str = function (st, id) { var x = FW.get(st, id); return x ? x.str : (FW.F[id] ? FW.F[id].max : 0); };
FW.gone = function (st, id) { return FW.status(st, id) === 'gone'; };
FW.left = function (st, id) { var x = FW.get(st, id) || { hits: {} }; return FW.F[id].weak.filter(function (y) { return !own(x.hits, y.id); }); };
FW.weak = function (id, q) {
  var F = FW.F[id], s = lc(clean(q, 80)); if (!F || !s) return null; var hit = F.weak.filter(function (y) { return y.id === s; })[0]; if (hit) return hit;
  hit = F.weak.filter(function (y) { var t = lc(y.t); return (s.length >= 4 && t.indexOf(s) >= 0) || s.indexOf(t.slice(0, 14)) >= 0; })[0]; if (hit) return hit;
  return F.weak.filter(function (y) { if (!y.npc || !G.W.npcs[y.npc]) return false; return lc(G.W.npcs[y.npc].name).split(/\s+/).some(function (p) { return p.length >= 4 && s.indexOf(p.slice(0, p.length - 1)) >= 0; }); })[0] || null;
};
FW.bar = function (st, id) { return FW.str(st, id) + '/' + FW.F[id].max; };

// ---- what happens
FW.war = function (st, id, ch) {
  var x = FW.touch(st, id), F = FW.F[id]; if (x.st === 'war' || x.st === 'broken' || x.st === 'gone') return false;
  x.st = 'war'; x.day = st.day || 1; ch.push('⚔ война с «' + FW.name(id) + '» (сила ' + FW.bar(st, id) + ')');
  jn(st, 'Война с «' + FW.name(id) + '». Их ответ: ' + F.strike + '.');
  sub(st, [{ k: 'rep', f: id, d: -2 }].concat(F.ally.filter(function (a) { return !FW.gone(st, a); }).map(function (a) { return { k: 'rep', f: a, d: -1 }; })), ch);
  return true;
};
FW.blow = function (st, id, wk, why, ch, rej) {
  var x = FW.touch(st, id), F = FW.F[id], n = 1, what = clean(why, 80);
  if (wk) { if (own(x.hits, wk.id)) { if (rej) rej.push('FACTION: слабое место «' + wk.id + '» у «' + FW.name(id) + '» уже использовано — засчитан обычный удар'); } else { n = wk.n; x.hits[wk.id] = st.day || 1; what = wk.t; } }
  x.str = Math.max(0, x.str - n);
  ch.push('⚔ «' + FW.name(id) + '»: ' + (what || 'удар') + ' (сила ' + FW.bar(st, id) + ')');
  if (x.str === 0 && x.st !== 'gone') { x.st = 'broken'; ch.push('⚔ фракция «' + FW.name(id) + '» сломлена — добить, подчинить или пощадить'); jn(st, '«' + FW.name(id) + '» сломлена: люди разбегаются. Добить, подчинить или пощадить — решать герою.'); }
  return n;
};
FW.destroy = function (st, id, ch) {
  var x = FW.touch(st, id), F = FW.F[id], c = st.pc, lvl = Math.max(1, c.lvl || 1), pw = st.power || {};
  x.st = 'gone'; x.str = 0; x.end = st.day || 1;
  ch.push('† фракция «' + FW.name(id) + '» уничтожена');
  jn(st, '«' + FW.name(id) + '» уничтожена героем. ' + F.heir.charAt(0).toUpperCase() + F.heir.slice(1) + '.');
  var effs = [{ k: 'xp', n: 25 * lvl * Math.ceil(F.max / 2) }, { k: 'power', f: pw.org ? F.max * 3 : 0, i: Math.min(10, F.max + 2), t: 0, why: 'падение «' + FW.name(id) + '»' }];
  F.rival.forEach(function (r) { if (!FW.gone(st, r)) effs.push({ k: 'rep', f: r, d: 1 }); });
  F.ally.forEach(function (a) { if (!FW.gone(st, a)) effs.push({ k: 'rep', f: a, d: -1 }); });
  if (F.al.lc || F.al.ge) effs.push({ k: 'align', lc: F.al.lc || 0, ge: F.al.ge || 0, why: 'уничтожение «' + FW.name(id) + '»' });
  sub(st, effs, ch);
  if (id === 'barrow' && G.DK && G.DK.sect(st, 'crow') && G.DK.sect(st, 'crow').st !== 'gone') jn(st, 'Братство Чёрного Кургана осталось без своего князя.');
  if (st.shopOpen && G.TR && G.TR.M[st.shopOpen] && G.TR.M[st.shopOpen].faction === id) st.shopOpen = null;
};
FW.submit = function (st, id, ch) {
  var x = FW.touch(st, id), F = FW.F[id], rep = (st.rep || {})[id] || 0; x.st = 'vassal'; x.str = Math.ceil(F.max / 2); x.rday = st.day || 1;
  ch.push('⚑ фракция «' + FW.name(id) + '» подчинена герою');
  jn(st, '«' + FW.name(id) + '» склонилась перед героем и служит ему — но помнит, как её сломали.');
  sub(st, [{ k: 'power', f: F.max * 5, i: Math.min(10, Math.ceil(F.max / 2) + 2), t: 0, why: '«' + FW.name(id) + '» служит герою' }].concat(rep < 1 ? [{ k: 'rep', f: id, d: 1 - rep }] : []), ch);
};
FW.peace = function (st, id, ch) {
  var x = FW.touch(st, id); if (x.st !== 'war' && x.st !== 'broken') return false; var was = x.st; x.st = 'calm'; x.rday = st.day || 1;
  ch.push((was === 'broken' ? '☮ фракция «' + FW.name(id) + '» пощажена' : '☮ мир с «' + FW.name(id) + '»') + ' (сила ' + FW.bar(st, id) + ')');
  jn(st, was === 'broken' ? 'Герой пощадил сломленную «' + FW.name(id) + '»: она будет медленно собираться с силами.' : 'Мир с «' + FW.name(id) + '».'); return true;
};

// ---- the tag
G.P.TAGS.FACTION = 'FACTION'; G.P.TAGS['ФРАКЦИЯ'] = 'FACTION'; G.P.TAGS.FWAR = 'FACTION'; G.P._tn = null;
FW.OPS = { war: 'war', война: 'war', declare: 'war', против: 'war', blow: 'blow', strike: 'blow', hit: 'blow', raid: 'blow', удар: 'blow', налёт: 'blow', налет: 'blow',
  peace: 'peace', мир: 'peace', truce: 'peace', пощадить: 'peace', spare: 'peace', destroy: 'destroy', уничтожить: 'destroy', добить: 'destroy', crush: 'destroy', submit: 'submit', подчинить: 'submit', vassal: 'submit' };
FW.validate = function (st, tags, out) {
  var seen = {};
  tags.forEach(function (t) {
    if (t.tag !== 'FACTION') return; var a = t.args || { _pos: [] }, pos = a._pos || [];
    var op = FW.OPS[lc(a.op || a.action || a.действие || '')] || '', fid = a.id || a.faction || a.фракция || a.name || '', at = a.at || a.weak || a.target || a.цель || a.место || '';
    var rest = pos.filter(function (p) { var o = FW.OPS[lc(p)]; if (o && !op) { op = o; return false; } return !o; });
    if (!fid && rest.length) fid = rest.join(' '); // «[FACTION Псы Вдовы удар казарма]»: the name may take several words
    var id = FW.resolve(fid);
    if (id && !at && rest.length && fid === rest.join(' ')) rest.some(function (p) { var wk0 = p.length >= 4 && FW.F[id] ? FW.weak(id, p) : null; if (wk0) at = wk0.id; return !!wk0; });
    if (!id) { out.rejected.push('FACTION: неизвестная фракция «' + clean(fid, 30) + '» (id: ' + FW.ALL.join(', ') + ')'); return; }
    if (id === 'cult') { if (op === 'destroy') out.apply.push({ k: 'dk', op: 'destroy', sect: 'mother' }); else out.rejected.push('FACTION: Дети Тихой Матери — секта, для неё [CULT id=mother op=favor|betray|destroy]'); return; }
    if (!op) { out.rejected.push('FACTION: не указано, что произошло (op=war|blow|peace|destroy|submit)'); return; }
    if (seen[id]) return; seen[id] = 1;
    var wk = at ? FW.weak(id, at) : null;
    out.apply.push({ k: 'fw', op: op, f: id, at: wk ? wk.id : '', why: clean(a.why || a.за || a.note || (wk ? '' : at), 80) });
  });
  return out;
};
FW.applyOne = function (st, e, ch, rej) {
  var id = e.f, F = FW.F[id]; if (!F) return; var x = FW.touch(st, id), nm = FW.name(id);
  if (x.st === 'gone') { rej.push('FACTION: «' + nm + '» уже уничтожена — её не возродить'); return; }
  switch (e.op) {
    case 'war': if (!FW.war(st, id, ch)) rej.push('FACTION: с «' + nm + '» и так ' + FW.ST[x.st]); break;
    case 'blow': if (x.st === 'broken') { rej.push('FACTION: «' + nm + '» уже сломлена — op=destroy (добить), op=submit (подчинить) или op=peace (пощадить)'); break; }
      if (x.st !== 'war') FW.war(st, id, ch);
      FW.blow(st, id, e.at ? F.weak.filter(function (y) { return y.id === e.at; })[0] : null, e.why, ch, rej); break;
    case 'peace': if (!FW.peace(st, id, ch)) rej.push('FACTION: с «' + nm + '» нет войны'); break;
    case 'destroy': if (x.st !== 'broken') { rej.push('FACTION: «' + nm + '» ещё не сломлена (сила ' + FW.bar(st, id) + ') — сначала удары по слабым местам: ' + FW.left(st, id).map(function (y) { return y.id; }).join(', ')); break; } FW.destroy(st, id, ch); break;
    case 'submit': if (x.st !== 'broken') { rej.push('FACTION: подчинить можно только сломленную фракцию (сила «' + nm + '» ' + FW.bar(st, id) + ')'); break; } FW.submit(st, id, ch); break;
  }
};
// slow recovery: a faction at peace (or spared, or serving the hero) gets one strength back every five days
FW.tick = function (st) {
  var d = FW.ensure(st), day = st.day || 1; if (!d) return;
  Object.keys(d.f).forEach(function (k) { var x = d.f[k], F = FW.F[k]; if ((x.st !== 'calm' && x.st !== 'vassal') || x.str >= F.max) return; if (day - (x.rday || 0) >= 5) { x.str++; x.rday = day; } });
};
FW.flush = function (st) { var d = FW.ensure(st); if (!d || !d.q.length) return []; var q = d.q.slice(); d.q = []; return q; };

var _val = G.P.validate;
G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { if (st && out) FW.validate(st, tags || [], out); } catch (e) { if (G.DEBUG) throw e; } return out; };
var _apply = G.P.apply;
G.P.apply = function (st, v) {
  try { if (v && Array.isArray(v.apply)) v.apply = v.apply.filter(function (e) { if (e && e.k === 'rep' && FW.gone(st, e.f)) { if (v.rejected) v.rejected.push('REP: «' + FW.name(e.f) + '» уничтожена'); return false; } return true; }); } catch (x) { if (G.DEBUG) throw x; }
  var ch = _apply.apply(this, arguments);
  try { var rej = (v && v.rejected) || []; ((v && v.apply) || []).forEach(function (e) { if (e && e.k === 'fw') FW.applyOne(st, e, ch, rej); }); FW.tick(st); FW.flush(st).forEach(function (s) { ch.push(s); }); } catch (x) { if (G.DEBUG) throw x; }
  return ch;
};

// the head of a faction dies (in a fight, by a tag, in the master's prose): the faction loses its head, whoever did it
if (G.DT && G.DT.mark) { var _mark = G.DT.mark; G.DT.mark = function (st, o) {
  var rec = _mark.apply(this, arguments);
  try { if (rec && rec.id) FW.IDS.forEach(function (id) { var F = FW.F[id], wk = F.weak.filter(function (y) { return y.npc === rec.id; })[0]; if (!wk || FW.gone(st, id)) return; var x = FW.touch(st, id); if (own(x.hits, wk.id) || x.st === 'broken') return;
      var ch = [], hero = /hero|геро/i.test(String(rec.by || '')) || /геро/.test(String(rec.how || ''));
      if (hero && x.st === 'calm') FW.war(st, id, ch); else if (hero && x.st === 'vassal') { x.st = 'war'; x.day = st.day || 1; ch.push('⚔ фракция «' + FW.name(id) + '» восстала против героя'); }
      FW.blow(st, id, wk, '', ch, null); FW.ensure(st).q = FW.ensure(st).q.concat(ch); }); } catch (x) { if (G.DEBUG) throw x; }
  return rec;
}; }
// a won fight against a faction's people in its own land, while at war: one blow a day
if (C && C.finish) { var _cf = C.finish; C.finish = function (st) {
  var cb = st.combat, keys = {}, won = cb && (cb.result === 'victory' || cb.result === 'routed'); if (cb) cb.enemies.forEach(function (e) { if (e.dead || e.fled) keys[e.key] = 1; });
  var res = _cf.apply(this, arguments);
  try { var ch = [];
    if (won) FW.IDS.forEach(function (id) { var x = FW.get(st, id), F = FW.F[id]; if (!x || x.st !== 'war' || F.regions.indexOf(st.region) < 0 || x.fday === (st.day || 1)) return; if (!F.mons.some(function (m) { return keys[m]; })) return;
      x.fday = st.day || 1; FW.blow(st, id, null, 'их люди разбиты в бою', ch, null); });
    ch = FW.flush(st).concat(ch);
    if (ch.length) { var add = ' ' + ch.join('; ') + '.'; if (res && typeof res === 'object') res.summary = (res.summary || '') + add; if (st.lastCombat) st.lastCombat.summary = (st.lastCombat.summary || '') + add; } } catch (x) { if (G.DEBUG) throw x; }
  return res;
}; }
// chips that waited for a turn (a death in the master's prose is found after the effects): onto the last story entry
if (G.NP && G.NP.scan) { var _scan = G.NP.scan; G.NP.scan = function (st) { var r = _scan.apply(this, arguments); try { var q = FW.flush(st), last = st.log && st.log[st.log.length - 1]; if (q.length && last && last.t === 'dm') last.chips = (last.chips || []).concat(q); } catch (e) { if (G.DEBUG) throw e; } return r; }; }

// shops of a destroyed faction are closed
if (G.TR) {
  var _here = G.TR.here; G.TR.here = function (st) { var l = _here.apply(this, arguments); try { if (!st || !st.fw) return l; return l.filter(function (k) { var m = G.TR.M[k]; return !(m && m.faction && FW.gone(st, m.faction)); }); } catch (e) { return l; } };
  // a destroyed faction's merchant is not reopened as a stray stall under the same name
  FW.goneShop = function (st, txt) { var t = G.AG.lc(String(txt || '')); if (!t || !st || !st.fw) return ''; var hit = ''; Object.keys(G.TR.M).some(function (k) { var m = G.TR.M[k]; if (!m.faction || !FW.gone(st, m.faction)) return false; var w = (m.words || []).concat([G.AG.lc(m.name)]); if (w.some(function (x) { return x && x.length >= 4 && t.indexOf(x) >= 0; })) { hit = k; return true; } return false; }); return hit; };
  var _res = G.TR.resolve; if (_res) G.TR.resolve = function (st, o) { try { if (o && o.npc && FW.goneShop(st, o.npc)) return null; } catch (e) {} var id = _res.apply(this, arguments); try { var m = id && G.TR.M[id]; if (m && m.faction && FW.gone(st, m.faction)) return null; } catch (e) {} return id; };
}
// how a faction treats the hero: also war, broken, serving, destroyed
var _re = G.AL.reaction; G.AL.reaction = function (st, f) {
  var s = FW.status(st, f); if (s === 'gone') return '† уничтожена';
  var r = _re.apply(this, arguments); if (!FW.F[f]) return r;
  return s === 'war' ? 'война (сила ' + FW.bar(st, f) + '), ' + r : s === 'broken' ? 'сломлены героем' : s === 'vassal' ? 'подчинены герою, ' + r : r;
};
var _mig = G.DM.migrate; if (_mig) G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r) FW.ensure(r); } catch (e) { if (G.DEBUG) throw e; } return r; };

// ---- what the master sees
FW.line = function (st, id) {
  var F = FW.F[id], x = FW.get(st, id) || { st: 'calm', str: F.max, hits: {} }, hd = FW.head(id), here = F.regions.indexOf(st.region) >= 0;
  var t = '• «' + FW.name(id) + '» [id=' + id + ']' + (here ? ' — ЗДЕСЬ' : '') + ': ';
  if (x.st === 'gone') return t + 'УНИЧТОЖЕНА героем (день ' + x.end + '). ' + F.heir.charAt(0).toUpperCase() + F.heir.slice(1) + '. Не возрождай её; уцелевшие — беглецы, мстители или чужие люди.';
  var hs = hd ? ' Глава: ' + hd.name + (FW.dead(st, hd.id) ? ' (†)' : '') + '.' : '';
  var left = FW.left(st, id).map(function (y) { return y.id + ' — ' + y.t + (y.n > 1 ? ' (−' + y.n + ')' : '') + (y.s ? ' [тайна: герой должен её раскрыть]' : ''); }).join('; ');
  var used = F.weak.filter(function (y) { return own(x.hits, y.id); }).map(function (y) { return y.id; });
  var rv = F.rival.filter(function (r) { return !FW.gone(st, r); }).map(function (r) { return '«' + FW.name(r) + '»'; }), al = F.ally.filter(function (r) { return !FW.gone(st, r); }).map(function (r) { return '«' + FW.name(r) + '»'; });
  if (x.st === 'broken') return t + 'СЛОМЛЕНА героем (сила 0): люди разбегаются, глава прячется или мёртв.' + hs + ' Решение героя: добить [FACTION id=' + id + ' op=destroy], подчинить [FACTION id=' + id + ' op=submit] или пощадить [FACTION id=' + id + ' op=peace].';
  if (x.st === 'vassal') return t + 'ПОДЧИНЕНА герою (сила ' + FW.bar(st, id) + '): служит ему, но помнит, как её сломали.' + hs;
  if (x.st === 'war') return t + 'ВОЙНА с героем: сила ' + FW.bar(st, id) + '.' + hs + ' Слабые места: ' + (left || 'все использованы — дальше обычные удары') + '.' + (used.length ? ' Уже ударено: ' + used.join(', ') + '.' : '') + ' Как мстят: ' + F.strike + '.' + (rv.length ? ' Их враги (могут помочь герою): ' + rv.join(', ') + '.' : '') + (al.length ? ' Их союзники (вступятся): ' + al.join(', ') + '.' : '');
  return t + 'сила ' + FW.bar(st, id) + (x.str < F.max ? ' (ослаблена)' : '') + '.' + hs + ' Слабые места: ' + (FW.left(st, id).map(function (y) { return y.id; }).join(', ') || '—') + '.';
};
FW.block = function (st) {
  if (!st || !st.pc) return ''; var pri = { war: 0, broken: 1, vassal: 2, calm: 3, gone: 4 };
  var ids = FW.IDS.filter(function (id) { var x = FW.get(st, id); return (x && (x.st !== 'calm' || x.str < FW.F[id].max)) || FW.F[id].regions.indexOf(st.region) >= 0; });
  if (!ids.length && !FW.gone(st, 'cult')) return '';
  ids.sort(function (a, b) { return pri[FW.status(st, a)] - pri[FW.status(st, b)]; });
  var L = ['ФРАКЦИИ (истина движка; любую можно сломить и уничтожить — ударами по слабым местам, не одним ходом):'].concat(ids.map(function (id) { return FW.line(st, id); }));
  if (FW.gone(st, 'cult')) L.push('• «Дети Тихой Матери» [id=cult]: уничтожены вместе с сектой.');
  return G.PR.cut(L.join('\n'), 2400);
};
FW.lite = function (st) {
  if (!st || !st.pc) return ''; var a = FW.IDS.filter(function (id) { return FW.status(st, id) !== 'calm'; }).map(function (id) { var s = FW.status(st, id); return '«' + FW.name(id) + '» [' + id + ']: ' + FW.ST[s] + (s === 'war' ? ', сила ' + FW.bar(st, id) + ', слабые места ' + FW.left(st, id).map(function (y) { return y.id; }).join('/') : ''); });
  return a.length ? G.PR.cut('ФРАКЦИИ: ' + a.join('; '), 500) : '';
};
var _ctx = G.PR.context;
G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var b = FW.block(st); if (b) { var at = s.indexOf('СОСТОЯНИЕ (истина движка)'); s = at >= 0 ? s.slice(0, at) + b + '\n\n' + s.slice(at) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; } return s; };
var _lite = G.PR.buildLite;
G.PR.buildLite = function (st) { var msgs = _lite.apply(this, arguments); try { var b = FW.lite(st); if (b && msgs.length) { msgs[0] = { role: 'system', content: msgs[0].content + '\n' + b }; msgs = G.PR.merge(G.PR.fit(msgs, 15200)); } } catch (e) { if (G.DEBUG) throw e; } return msgs; };
var _state = G.PR.state;
G.PR.state = function (st) {
  var s = _state.apply(this, arguments); if (!st || !st.pc) return s;
  try { var by = {}; FW.IDS.forEach(function (id) { var x = FW.status(st, id); if (x !== 'calm') (by[x] = by[x] || []).push(FW.name(id) + (x === 'war' || x === 'vassal' ? ' (сила ' + FW.bar(st, id) + ')' : '')); });
    if (!Object.keys(by).length) return s; var o = JSON.parse(s); o.фракции = {}; ['war', 'broken', 'vassal', 'gone'].forEach(function (k) { if (by[k]) o.фракции[{ war: 'война', broken: 'сломлены', vassal: 'подчинены', gone: 'уничтожены' }[k]] = by[k]; });
    return JSON.stringify(o); } catch (x) { return s; }
};
FW.LEGEND = FW.ALL.map(function (id) { return id + ' = «' + FW.name(id) + '»'; }).join(', ');
FW.DOC = 'ФРАКЦИИ И ВОЙНА: любую фракцию мира можно сломить и уничтожить, но не одним ходом. id: ' + FW.LEGEND + '. [FACTION id=<id> op=war] — герой открыто выступил против (репутация падает, её союзники холодеют); [FACTION id=<id> op=blow at=<слабое место> why=".."] — удар, который герой нанёс в сцене: убил или опозорил главу, сжёг склад, перекупил людей, взял крепость, предал огласке тайну (слабые места и сила — в блоке «ФРАКЦИИ»; без at — обычный удар, один за ход). Смерть главы и победы над её людьми в бою движок засчитывает сам. При силе 0 фракция сломлена: [FACTION id=<id> op=destroy] — добить (организации больше нет), [FACTION id=<id> op=submit] — подчинить герою, [FACTION id=<id> op=peace] — пощадить или заключить мир. Пока идёт война, фракция отвечает (засады, награда за голову, закрытые двери, удары по друзьям героя) — вплетай, не каждый ход. Уничтожение — конец организации (глава мёртв или бежал, люди разбежались или перешли к другим), а не резня: дети и непричастные не гибнут. Уничтоженную фракцию не возрождай; её лавки закрыты; правду линий «Хроник» не меняй — её люди остаются в мире беглецами, мстителями или наследниками. Дети Тихой Матери — секта: [CULT id=mother …].';
FW.DOC_LITE = 'ФРАКЦИИ: любую можно сломить ударами и уничтожить (не за ход). [FACTION id=<' + FW.ALL.join('|') + '> op=<war|blow|peace|destroy|submit> at=<слабое место>]; destroy/submit — только при силе 0. Уничтожение — конец организации, не резня мирных.';
G.PR.SYSTEM = G.PR.SYSTEM.replace('[REP faction=<church|inquisition|cult|widows|doctors|barrow>', '[REP faction=<' + FW.ALL.join('|') + '>') + '\n' + FW.DOC;
G.PR.SYSTEM_LITE += '\n' + FW.DOC_LITE;
})();
