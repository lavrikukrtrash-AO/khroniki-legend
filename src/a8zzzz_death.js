// a8zzzz_death: v0.6.3.3 death is final. A named NPC who dies stays dead for the whole playthrough: st.dead[key] = {name, id, role,
// turn, day, how, by}. A death is recorded from: the master's [DEATH name=…] (or [NPC … dead=1]); a fight against a named NPC
// ([COMBAT … npc="Имя"], or the player's own «атакую Грету», or a boss who is a person) that ends with them at 0 hit points; an
// unmistakable death in the master's text right after the player tried to kill that person (the master forgot the tag).
// Then: the master sees a «ПОГИБШИЕ» block and no living card for them, the people/venue/roster lists mark them dead, tags that treat
// them as alive are refused, a text where a dead person speaks or acts gets a repair note, their shop closes, they leave the party
// and can never join, romance and scenes with them are impossible. There is no resurrection.
(function () {
var DT = G.DT = {};
var lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
DT.ensure = function (st) { if (!st.dead || typeof st.dead !== 'object' || Array.isArray(st.dead)) st.dead = {}; return st.dead; };
DT.clean = function (s) { return String(s || '').replace(/["«»\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); };
DT.list = function (st) { var d = DT.ensure(st); return Object.keys(d).map(function (k) { return d[k]; }).sort(function (a, b) { return (a.turn || 0) - (b.turn || 0); }); };
// titles and common words that are not a person's name (a «капитан» in the player's line is not necessarily Грета)
DT.TITLE = /^(капитан|доктор|брат|сестра|мать|матушка|отец|старуха|старик|дед|король|королева|канцлер|атаман|атаманша|паромщица|мытарь|гильдмейстерша|старостиха|кузнец|смотрительница|охотник|охотница|знахарка|старшина|медник|старьевщица|ученик|мэтр|барон|архидьякон|князь|скупщик|маркитант|маркитантка|кожевник|аптекарь|оружейник|купец|контрабандист|хозяин|хозяйка|трактирщик|трактирщица|святой|гнили|тишины|голос|iv|брат-келарь)$/;
DT.nameWords = function (name) { return lc(DT.clean(name)).replace(/[,()]/g, ' ').split(/[\s\-]+/).filter(function (w) { return w.length >= 2 && !DT.TITLE.test(w) && /^[а-яa-z]/.test(w); }); };
// a name word in any case form: «Грета» → грета|грету|греты|грете|гретой…; «Лазарь» → лазаря|лазарем…
DT.wordRe = function (w) {
  w = lc(w).replace(/[.*+?^$()|\[\]\\{}]/g, '\\$&'); var stem = w, end = '(?:а|я|у|ю|е|ом|ем|ым|им|ой|ей|ы|и)?';
  if (/[аяоеыийь]$/.test(w) && w.length >= 4) { stem = w.slice(0, -1); end = '(?:а|я|у|ю|е|ы|и|ой|ей|ою|ею|ом|ем|ь)?'; }
  return '(?:^|[^а-яa-z])' + stem + end + '(?![а-яa-z])';
};
DT.nameRe = function (name) { var ws = DT.nameWords(name); return ws.length ? new RegExp(ws.map(DT.wordRe).join('|'), 'i') : null; };
// nominative only (the subject of a sentence): «Грета говорит», not «о Грете»
DT.nomRe = function (name) { var ws = DT.nameWords(name); return ws.length ? new RegExp(ws.map(function (w) { return '(?:^|[^а-яa-z])' + lc(w).replace(/[.*+?^$()|\[\]\\{}]/g, '\\$&') + '(?![а-яa-z])'; }).join('|'), 'i') : null; };
DT.sentences = function (t) { return String(t || '').replace(/\n+/g, ' . ').match(/[^.!?…]+[.!?…]*/g) || []; };
// who a name means: a world NPC (the protocol's own matching), someone known under a longer form of it, else the name as given
DT.ident = function (st, name) {
  name = DT.clean(name); if (name.length < 2) return null;
  var nid = G.P.npc(name); if (nid && G.W.npcs[nid]) return { key: nid, id: nid, name: G.W.npcs[nid].name, role: G.W.npcs[nid].role || '' };
  var k = G.CT.key(name), one = k.split(' ').length === 1, hit = null;
  var people = [];
  Object.keys(st.cast || {}).forEach(function (c) { if (st.cast[c] && st.cast[c].name) people.push({ name: st.cast[c].name, role: st.cast[c].role || '' }); });
  Object.keys(st.minor || {}).forEach(function (m) { people.push({ name: m, role: (st.minor[m] || {}).note || '' }); });
  people.forEach(function (p) { if (!hit && G.CT.key(p.name) === k) hit = p; });
  if (!hit && one && k.length >= 3) { var c2 = {}; people.forEach(function (p) { var pk = G.CT.key(p.name); if (pk.split(' ').indexOf(k) >= 0 && !c2[pk]) c2[pk] = p; }); var ck = Object.keys(c2); if (ck.length === 1) hit = c2[ck[0]]; }
  return { key: G.CT.key(hit ? hit.name : name), id: '', name: hit ? hit.name : name, role: hit ? hit.role : '' };
};
DT.find = function (st, name) {
  if (!st || !name) return null; var d = DT.ensure(st); if (!Object.keys(d).length) return null;
  var id = DT.ident(st, name); if (!id) return null; if (d[id.key]) return d[id.key];
  var k = G.CT.key(DT.clean(name)), w = k.split(' '), out = null;
  Object.keys(d).forEach(function (x) { if (out) return; var r = d[x], rk = G.CT.key(r.name); if (rk === k || (w.length === 1 && w[0].length >= 3 && !r.id && rk.split(' ').indexOf(w[0]) >= 0)) out = r; });
  return out;
};
DT.byId = function (st, id) { return id ? (DT.ensure(st)[id] || null) : null; };
DT.isHero = function (st, name) { return !!(st && st.pc && name && G.CT.key(st.pc.name) === G.CT.key(DT.clean(name))); };
DT.fem = function (st, rec) { try { var p = G.NP.get(st, { name: rec.name, role: rec.role || '' }); if (p && !p.none && p.gender) return p.gender === 'f'; } catch (e) {} return G.CT.fem(rec.name) || /(хозяйк|паромщиц|старостих|гильдмейстерш|матушк|мать|сестр|знахарк|старух|жриц|вдов|атаманш|охотниц|смотрительниц|старьевщиц|канцлер.*ирена)/i.test(lc(rec.role + ' ' + rec.name)); };
DT.w = function (st, rec, m, f) { return DT.fem(st, rec) ? f : m; };
DT.label = function (st, rec) { return DT.w(st, rec, 'погиб', 'погибла'); };
// record a death; returns the record, or null (no name, the hero, already dead)
DT.mark = function (st, o) {
  var id = DT.ident(st, o && o.name); if (!id || DT.isHero(st, id.name)) return null; var d = DT.ensure(st);
  if (d[id.key] || DT.find(st, id.name)) return null;
  var rec = d[id.key] = { name: id.name, id: id.id, role: String(id.role || '').split(/[.;]/)[0].slice(0, 70), turn: st.turn || 0, day: st.day || 0, how: '', by: String(o.by || '').slice(0, 30) };
  var how = String(o.how || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  rec.how = how === '@fight' ? DT.w(st, rec, 'убит героем в бою', 'убита героем в бою') : how === '@hero' ? DT.w(st, rec, 'убит героем', 'убита героем') : how;
  if (G.PT) { var m = G.PT.find(st, rec.name); if (m) { var L = G.PT.list(st), i = L.indexOf(m); if (i >= 0) L.splice(i, 1); } }
  if (st.shopOpen && G.TR && DT.shopDead(st, st.shopOpen)) st.shopOpen = null;
  if (Array.isArray(st.journal)) st.journal.push({ t: 'npc', s: '† ' + rec.name + ' — ' + DT.label(st, rec) + (rec.how ? ': ' + rec.how : '') + '. Смерть окончательна.' });
  return rec;
};
DT.chip = function (st, rec) { return '† ' + rec.name + ' — ' + DT.w(st, rec, 'мёртв', 'мертва') + ' навсегда'; };

// ---- tags
G.P.TAGS.DEATH = 'DEATH'; G.P.TAGS.DEAD = 'DEATH'; G.P.TAGS.KILL = 'DEATH'; G.P.TAGS.KILLED = 'DEATH'; G.P.TAGS['СМЕРТЬ'] = 'DEATH'; G.P.TAGS['УБИТ'] = 'DEATH'; G.P.TAGS['УБИТА'] = 'DEATH'; G.P.TAGS['ПОГИБ'] = 'DEATH'; G.P.TAGS['ПОГИБЛА'] = 'DEATH'; G.P.TAGS['МЕРТВ'] = 'DEATH';
G.P._tn = null;
DT.deadArg = function (a) { return /^(1|yes|да|true)$/i.test(a.dead || a.died || a.мертв || a.умер || a.погиб || '') || /^(dead|мертв|мертва|убит|убита|погиб|погибла|умер|умерла)$/i.test(lc(a.status || a.статус || '')); };
var _val = G.P.validate;
G.P.validate = function (st, tags) {
  var deaths = [], cnpc = '';
  (tags || []).forEach(function (t) { var a = t.args || { _pos: [] };
    if (t.tag === 'DEATH') deaths.push({ name: a.name || a.id || a.who || a.кто || a.имя || (a._pos || [])[0] || '', how: a.how || a.cause || a.причина || a.как || a.note || '', by: a.by || a.killer || a.кем || a.убийца || '' });
    else if (t.tag === 'NPC' && DT.deadArg(a)) deaths.push({ name: a.name || a.id || (a._pos || [])[0] || '', how: a.how || a.cause || a.причина || a.note || '', by: a.by || '' });
    else if (t.tag === 'COMBAT') cnpc = a.npc || a.нпс || a.boss || a.босс || a.leader || a.who || a.кто || a.name || cnpc; });
  var out = _val.apply(this, arguments);
  try { DT.filter(st, out, deaths, cnpc); } catch (e) { if (G.DEBUG) throw e; }
  return out;
};
DT.filter = function (st, out, deaths, cnpc) {
  if (!st) return out; var deadNow = function (n) { return DT.find(st, n); }, say = function (rec, what) { out.rejected.push(what + ': ' + rec.name + ' ' + DT.w(st, rec, 'мёртв', 'мертва') + ' (смерть окончательна)'); };
  if (Object.keys(DT.ensure(st)).length) {
    out.apply = out.apply.filter(function (x) { var rec = null;
      if (x.k === 'npc') rec = DT.byId(st, x.id); else if (x.k === 'minor') rec = deadNow(x.name);
      else if (x.k === 'bond' || x.k === 'intimate') rec = x.id ? DT.byId(st, x.id) : deadNow(x.name);
      else if (x.k === 'give' && x.to) rec = deadNow(x.to);
      else if (x.k === 'companion' && x.op === 'join') rec = deadNow(x.name);
      if (rec) { say(rec, x.k === 'npc' || x.k === 'minor' ? 'NPC' : x.k.toUpperCase()); return false; } return true; });
    if (out.cast) out.cast = out.cast.filter(function (c) { var rec = deadNow(c.name); if (rec) { say(rec, 'NPC'); return false; } return true; });
    if (out.shop && out.shop.npc) { var sr = deadNow(out.shop.npc); if (sr) { say(sr, 'SHOP'); out.shop = null; } }
  }
  var seen = {};
  (deaths || []).forEach(function (o) {
    var nm = DT.clean(o.name); if (!nm) { out.rejected.push('DEATH: не указано, кто погиб'); return; }
    if (DT.isHero(st, nm)) { out.rejected.push('DEATH: судьбу героя решает бой, не тег'); return; }
    var id = DT.ident(st, nm); if (!id) return;
    if (!id.id && !/^[А-ЯЁA-Z]/.test(nm) && !(st.cast && st.cast[id.key]) && !(st.minor && st.minor[id.name])) { out.rejected.push('DEATH: нужно имя персонажа («' + nm + '»)'); return; }
    if (deadNow(id.name) || seen[id.key]) return; seen[id.key] = 1;
    out.apply.push({ k: 'death', name: id.name, how: DT.clean(o.how).slice(0, 80), by: DT.clean(o.by).slice(0, 30) });
  });
  if (out.block && out.block.tag === 'COMBAT' && cnpc) {
    var cn = DT.clean(cnpc), cr = deadNow(cn);
    if (cr) say(cr, 'COMBAT'); else if (cn && !DT.isHero(st, cn) && !(G.PT && G.PT.find(st, cn))) { var ci = DT.ident(st, cn); if (ci) { out.block.npc = ci.name; st._combatNpc = { turn: st.turn || 0, name: ci.name }; } }
  }
  return out;
};
var _apply = G.P.apply;
G.P.apply = function (st, v) {
  var ch = _apply.apply(this, arguments);
  (v && v.apply || []).forEach(function (x) { if (x.k !== 'death') return; var rec = DT.mark(st, { name: x.name, how: x.how, by: x.by }); if (rec) ch.push(DT.chip(st, rec)); });
  return ch;
};

// ---- fights: a named NPC among the enemies dies for good at 0 hit points (unless the hero fought to subdue)
DT.KILL_RE = /(убива|убью|убить|убей|прикончи|прикончу|добива|добью|добить|зареж|зарез|заколо|заколю|задуш|казн|обезглав|перереж|перерез|пристрел|застрел|отрав|сжига|сожг|сожж|повеш|вешаю|утоп|сверну\S* шею|сворачиваю шею|снес\S* голов|сношу голов|руби\S* голов|пронза|проткну|насмерть|расправ)/;
DT.ATTACK_RE = /(атаку|атакова|напада|напад|бью|ударю|ударить|бросаюсь на|кидаюсь на|набрасываюсь|стреля|выстрел|рублю|режу|колю|бьюсь с|сражаюсь с|вызываю на бой|на поединок)/;
DT.NONLETHAL_RE = /(оглуш|вырубит|вырубаю|выруби|не убива|не насмерть|без убийств|живым|живой|живьем|живьём|взять в плен|беру в плен|в плен|плашмя|обезоруж|пощаж|пощад|только проучить|проучу|до первой крови)/;
// «атакую Грету», «убиваю трактирщицу Марту», «стреляю в Ружу»: the person named right after an attack verb (one word between at most,
// never a «рядом / возле / с» — «атакую зомби рядом с Гретой» is not about Грета)
DT.target = function (st, text) {
  var s = lc(text); if (!s || !(DT.KILL_RE.test(s) || DT.ATTACK_RE.test(s))) return null;
  var cands = [], add = function (name, role) { if (name && !DT.isHero(st, name) && !DT.find(st, name)) cands.push({ name: name, role: role || '' }); };
  ((G.W.regions[st.region] || {}).npcs || []).forEach(function (k) { var n = G.W.npcs[k]; if (n) add(n.name, n.role); });
  try { G.NP.known(st).forEach(function (e) { add(e.name, e.role); }); } catch (e) {}
  var verb = '(?:' + DT.KILL_RE.source.slice(1, -1) + '|' + DT.ATTACK_RE.source.slice(1, -1) + ')[а-я]*', best = null;
  cands.forEach(function (c) { if (best) return; var ws = DT.nameWords(c.name); for (var i = 0; i < ws.length; i++) { var re = new RegExp(verb + '(?:\\s+(?!(?:рядом|возле|около|вместе|у|с|со|при|за|перед|позади|мимо)(?![а-я]))[а-я]+)?\\s+' + DT.wordRe(ws[i]).replace('(?:^|[^а-яa-z])', ''), 'i'); if (re.test(s)) { best = c; return; } } });
  return best;
};
var _start = G.C.start;
G.C.start = function (st, keys, opts) {
  var cb = _start.apply(this, arguments); if (!cb) { st._combatNpc = null; return cb; }
  try {
    var want = st._combatNpc && st._combatNpc.turn === (st.turn || 0) ? st._combatNpc.name : ''; st._combatNpc = null;
    if (!want) { var t = DT.target(st, st.lastInput); if (t) want = t.name; }
    cb.nonlethal = DT.NONLETHAL_RE.test(lc(st.lastInput));
    cb.enemies.forEach(function (e) { var m = G.R.MONSTERS[e.key]; if (!m || !m.boss) return; var nm = String(m.name).split(',')[0].trim(); if (nm.split(' ').length >= 2 && /^[А-ЯЁ]/.test(nm)) { var id = DT.ident(st, nm); if (id) e.npc = { name: id.name, boss: true }; } });
    if (want) { var wid = DT.ident(st, want);
      if (wid && !cb.enemies.some(function (e) { return e.npc && G.CT.key(e.npc.name) === G.CT.key(wid.name); }) && !DT.find(st, wid.name) && !DT.isHero(st, wid.name) && !(G.PT && G.PT.find(st, wid.name))) {
        var pool = cb.enemies.filter(function (e) { return !e.npc; }), talk = pool.filter(function (e) { return G.R.MONSTERS[e.key] && G.R.MONSTERS[e.key].talk; }), pick = talk[0] || pool[0];
        if (pick) { pick.npc = { name: wid.name }; pick.name = wid.name; } } }
  } catch (x) { if (G.DEBUG) throw x; }
  return cb;
};
var _finish = G.C.finish;
G.C.finish = function (st) {
  var cb = st.combat, killed = [], spared = [];
  if (cb) cb.enemies.forEach(function (e) { if (!e.npc || !e.dead) return; if (cb.nonlethal && !e.npc.boss) spared.push(e); else killed.push(e); });
  var res = _finish.apply(this, arguments);
  try {
    var add = '';
    killed.forEach(function (e) { var rec = DT.mark(st, { name: e.npc.name, how: '@fight', by: 'hero' }); if (rec) add += ' ' + rec.name + ' ' + DT.w(st, rec, 'мёртв', 'мертва') + ' — окончательно: больше не появится ' + DT.w(st, rec, 'живым', 'живой') + ', не говорит и не действует.'; });
    spared.forEach(function (e) { var rec = { name: e.npc.name, role: '' }; res.summary = res.summary.split(e.name + ' (убит)').join(e.name + ' (' + DT.w(st, rec, 'повержен', 'повержена') + ', без сознания, ' + DT.w(st, rec, 'жив', 'жива') + ')'); add += ' Герой бил не насмерть: ' + e.name + ' ' + DT.w(st, rec, 'жив', 'жива') + ', без сознания.'; });
    if (add) { res.summary += add; if (st.lastCombat) st.lastCombat.summary = res.summary; }
  } catch (x) { if (G.DEBUG) throw x; }
  return res;
};

// ---- the master forgot [DEATH]: the player tried to kill someone and the text plainly says that person is dead
DT.DEATH_RE = /(умер|умира|мертв|погиб|испуска\S* дух|испусти\S* дух|бездыхан|замертво|труп|больше не дыш|перестал\S* дышать|перестает дышать|перестаёт дышать|последн\S* вздох|жизнь (покида|уходит|ушла)|глаза стекленеют|остекленевш|затих\S* навсегда|навеки затих|отдал\S* богу душу|голова катится|обезглавлен)/;
DT.NOTDEAD_RE = /(не умер|не мертв|не погиб|едва не|чуть не|почти|будто|словно|как будто|притвор|жив[аоы]?(?![а-я])|ещ[её] дыш|дышит|без сознания|оглуш|сознание|беспамят|если |может умереть|умрет|умрёт|умрешь|умрёшь|умереть|грозит смерть|насмерть не)/;
DT.proseDeaths = function (st, v, prose) {
  var inp = lc(st.lastInput || ''); if (!inp || !(DT.KILL_RE.test(inp) || DT.ATTACK_RE.test(inp))) return [];
  var named = {}; (v && v.apply || []).forEach(function (x) { if (x.k === 'death') named[G.CT.key(x.name)] = 1; });
  var cands = [], add = function (name, role) { if (name && !named[G.CT.key(name)] && !DT.isHero(st, name) && !DT.find(st, name)) cands.push({ name: name, role: role || '' }); };
  ((G.W.regions[st.region] || {}).npcs || []).forEach(function (k) { var n = G.W.npcs[k]; if (n) add(n.name, n.role); });
  try { G.NP.known(st).forEach(function (e) { add(e.name, e.role); }); } catch (e) {}
  var out = [], ss = DT.sentences(lc(prose));
  cands.forEach(function (c) { var re = DT.nameRe(c.name); if (!re || !re.test(inp)) return;
    if (ss.some(function (s) { return re.test(s) && DT.DEATH_RE.test(s) && !DT.NOTDEAD_RE.test(s); })) out.push(c); });
  return out;
};
if (G.NP && G.NP.scan) { var _scan = G.NP.scan;
  G.NP.scan = function (st, v, prose) {
    try { var found = DT.proseDeaths(st, v, prose), last = st.log && st.log[st.log.length - 1];
      found.forEach(function (c) { var rec = DT.mark(st, { name: c.name, how: '@hero', by: 'hero' }); if (!rec) return; if (last && last.t === 'dm') { last.chips = (last.chips || []).concat([DT.chip(st, rec)]); }
        st.engineNote = ((st.engineNote || '') + ' движок записал: ' + rec.name + ' ' + DT.label(st, rec) + ' — смерть окончательна; в следующий раз сам ставь [DEATH name="' + rec.name + '" how="…"].').trim(); });
    } catch (e) { if (G.DEBUG) throw e; }
    return _scan.apply(this, arguments);
  }; }

// ---- a dead person speaking or acting in the master's text: one repair (paid presets) or a note for the next turn
DT.ALIVE_RE = /(говорит|сказал|ответил|отвечает|спрашивает|спросил|кивает|кивнул|улыба|смеется|смеётся|засмеял|шепчет|прошептал|шепнул|кричит|крикнул|усмеха|ухмыля|подходит|подош|входит|вош[её]л|вошла|протягивает|протянул|машет|махнул|хмурится|нахмурил|вздыхает|вздохнул|подмигива|оборачивается|обернул|встречает|встретил|ждет тебя|ждёт тебя|зовет|зовёт|наливает|налил|кладет|кладёт|целует|обнимает|бросает тебе|поднимает (голову|глаза|взгляд))/;
DT.DEADCTX_RE = /(мертв|умер|погиб|убит|тело|труп|могил|похорон|памят|призрак|дух[аеу]?(?![а-я])|тень|вспомина|помнишь|вспомн|при жизни|когда-то|раньше|покойн|гроб|прах|смерт|бывш|сон|снится|приснил|видени|бред|мерещ)/;
DT.aliveIn = function (st, text) {
  var dl = DT.list(st); if (!dl.length || !text) return []; var ss = DT.sentences(lc(text)), out = [];
  dl.forEach(function (rec) { var re = DT.nomRe(rec.name); if (!re) return; if (ss.some(function (s) { return re.test(s) && DT.ALIVE_RE.test(s) && !DT.DEADCTX_RE.test(s); })) out.push(rec); });
  return out;
};
var _lintAll = G.P.lintAll;
G.P.lintAll = function (parsed, st) {
  var p = _lintAll.apply(this, arguments);
  try { if (st && parsed) { var txt = [parsed.prose].concat(['ok', 'fail'].map(function (k) { return parsed.branches && parsed.branches[k] ? parsed.branches[k].prose : ''; })).join('\n');
    DT.aliveIn(st, txt).forEach(function (rec) { p.push(rec.name + ' ' + DT.label(st, rec) + ' раньше (смерть окончательна) — ' + DT.w(st, rec, 'он', 'она') + ' не может говорить, действовать или появляться ' + DT.w(st, rec, 'живым', 'живой') + '; перепиши без ' + DT.w(st, rec, 'него', 'неё') + ' или упомяни только как ' + DT.w(st, rec, 'погибшего', 'погибшую')); }); } } catch (e) { if (G.DEBUG) throw e; }
  return p;
};

// ---- what the master is told
DT.block = function (st, max) {
  var dl = DT.list(st); if (!dl.length) return ''; dl = dl.slice(-(max || 24));
  return 'ПОГИБШИЕ — СМЕРТЬ ОКОНЧАТЕЛЬНА (мертвы навсегда: не появляются живыми ни через сколько ходов, не говорят, не действуют, не «выжили чудом», не воскресают, не возвращаются двойниками или под другим именем; о них можно только вспоминать, найти тело, могилу, их вещи, услышать о смерти; их место и дела переходят к другим людям с НОВЫМИ именами; задание, завязанное на погибшего, веди через других или закрой [QUEST fail=…]): ' +
    dl.map(function (r) { return '† ' + r.name + (r.role ? ' (' + r.role + ')' : '') + ' — ' + (r.how || DT.label(st, r)) + (r.day ? ', день ' + r.day : ''); }).join('; ') + '.';
};
// «Грета» in any engine list -> «Грета [МЕРТВА]» (exact full names only; the ПОГИБШИЕ block itself is left as is)
DT.annotate = function (st, s) {
  var dl = DT.list(st); if (!dl.length || !s) return s;
  dl.forEach(function (r) { if (!r.name || r.name.length < 3) return; var tag = ' [' + DT.w(st, r, 'МЁРТВ', 'МЕРТВА') + ']', out = '', i = 0, j;
    while ((j = s.indexOf(r.name, i)) >= 0) { var after = s.slice(j + r.name.length, j + r.name.length + 8), before = s.slice(Math.max(0, j - 2), j); out += s.slice(i, j) + r.name; if (!/^ \[М[ЁЕ]РТВ/.test(after) && before !== '† ' && !/^[а-яё]/i.test(after)) out += tag; i = j + r.name.length; }
    s = out + s.slice(i); });
  return s;
};
// short form (names only) for the top of the world slice: the lite prompt cuts the slice to 3200 characters, so it goes first
DT.short = function (st, max) { var dl = DT.list(st); if (!dl.length) return ''; dl = dl.slice(-(max || 20)); return 'ПОГИБШИЕ (мертвы навсегда: живыми не появляются, не говорят, не действуют): ' + dl.map(function (r) { return '† ' + r.name; }).join('; ') + '.'; };
var _slice = G.W.slice;
G.W.slice = function (st) {
  var s = _slice.apply(this, arguments);
  try { var d = DT.ensure(st); if (!Object.keys(d).length) return s;
    var L = s.split('\n').filter(function (l) { var m = l.match(/^- ([a-z_]+): /); return !(m && d[m[1]]); }); // no living card (voice, wants, secret) for the dead
    L = L.filter(function (l, i) { return !(l === 'NPC РЯДОМ ИЛИ ЗНАКОМЫЕ:' && !/^- /.test(L[i + 1] || '')); });
    s = DT.short(st, 20) + '\n' + DT.annotate(st, L.join('\n'));
  } catch (e) { if (G.DEBUG) throw e; }
  return s;
};
// the full prompt also gets the detailed block (how and when), right before the engine state
var _context = G.PR.context;
G.PR.context = function (st) {
  var s = _context.apply(this, arguments);
  try { var b = DT.block(st, 24); if (b) { var at = s.indexOf('СОСТОЯНИЕ (истина движка)'); s = at >= 0 ? s.slice(0, at) + b + '\n\n' + s.slice(at) : s + '\n' + b; } } catch (e) { if (G.DEBUG) throw e; }
  return s;
};
G.PR.roster = (function (base) { return function (st) {
  var d = DT.ensure(st); if (!Object.keys(d).length) return base.apply(this, arguments);
  var shown = {}; ((G.W.regions[st.region] || {}).npcs || []).forEach(function (k) { shown[k] = 1; }); Object.keys(st.npcRel || {}).forEach(function (k) { shown[k] = 1; });
  var rows = [];
  Object.keys(G.W.regions).forEach(function (rid) { var reg = G.W.regions[rid]; (reg.npcs || []).forEach(function (k) { var n = G.W.npcs[k]; if (!n || shown[k] || n.seed || d[k]) return; shown[k] = 1; rows.push(n.name + ' — ' + String(n.role || '').split(/[.;]/)[0].slice(0, 64) + ' (' + reg.name + ')'); }); });
  return rows.length ? 'ПОСТОЯННЫЕ ЖИТЕЛИ МИРА (роль и место жительства не менять без явной причины в сюжете; не делай их работниками чужих мест и не путай имена; погибшие сюда не входят): ' + rows.join('; ') + '.' : '';
}; })(G.PR.roster);
var _state = G.PR.state;
G.PR.state = function (st) { var s = _state.apply(this, arguments); try { s = DT.annotate(st, s); } catch (e) {} return s; };
if (G.CT) {
  var _ctx = G.CT.context; G.CT.context = function (st) { var s = _ctx.apply(this, arguments); try { s = DT.annotate(st, s); } catch (e) {} return s; };
  var _bt = G.CT.beforeTurn; G.CT.beforeTurn = function (st) { var n = st.history ? st.history.length : 0, r = _bt.apply(this, arguments);
    try { for (var i = n; i < (st.history || []).length; i++) if (st.history[i].role === 'user') st.history[i].content = DT.annotate(st, st.history[i].content); } catch (e) {} return r; };
}
// (the lite prompt gets the ПОГИБШИЕ block through G.W.slice)

// ---- shops, companions, romance
DT.shopPerson = function (st, id) { var d = G.TR.def(st, id); if (!d) return ''; var nm = String(d.name || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim(); return /^(Склад|Корчма|Трактир|Лавка|Бродячий)/.test(nm) ? '' : nm; };
DT.shopDead = function (st, id) { var nm = DT.shopPerson(st, id); return nm ? DT.find(st, nm) : null; };
if (G.TR) {
  var _here = G.TR.here; G.TR.here = function (st) { var l = _here.apply(this, arguments); if (!Object.keys(DT.ensure(st)).length) return l; return l.filter(function (k) { return !DT.shopDead(st, k); }); };
  var _res = G.TR.resolve; G.TR.resolve = function (st, o) { if (o && o.npc && DT.find(st, o.npc)) return null; var id = _res.apply(this, arguments); return id && id !== 'choose' && DT.shopDead(st, id) ? null : id; };
}
if (G.PT) { var _can = G.PT.canJoin; G.PT.canJoin = function (st, w) { if (w && w.name && DT.find(st, w.name)) return { ok: false, why: 'мёртвые не встают в строй' }; return _can.apply(this, arguments); }; }
if (G.EX && G.EX.eligible) { var _el = G.EX.eligible; G.EX.eligible = function (st, e) { if (e && ((e.id && DT.byId(st, e.id)) || (e.name && DT.find(st, e.name)))) return false; return _el.apply(this, arguments); }; }
var _mig = G.DM.migrate; if (_mig) G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { DT.ensure(r || s); } catch (e) {} return r; };
})();
