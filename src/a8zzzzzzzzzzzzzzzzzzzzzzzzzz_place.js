// a8zzzzzzzzzzzzzzzzzzzzzzzzzz_place (v0.9.9): every person and every faction has its own place.
// Before: the master saw one example scene at the Velgrad gate in every request (Грета, the pass, the boy with the ash sack), the full
// list of world residents (Velgrad's gate first) and all twelve factions as if present; at Aurel's gate it then put «Капитан Грета
// Вдовья» and her «Псы Вдовы» there too. Now:
// - the example scene is a made-up inn (a6_prompt), and a rule says each resident and faction lives in its own place;
// - the residents of other places are grouped by place, nearest first, under «ЖИТЕЛИ ДРУГИХ МЕСТ … здесь их нет»;
// - acquaintances listed among the nearby NPCs say where they really are when it is not here;
// - the factions line names the factions of this place, and the others with where they act (heard of here, not present);
// - the map's faction lists are fixed (Aurel: the court; the Wastes: Богдан's band; Злотоград: the marauders);
// - engine guard: a world resident the hero has never met, placed by the master in a scene far from home (speaking, standing, acting;
//   not a rumour, not news from their own place, not someone the player named), becomes a local person with a free name in the
//   text, their full name and tag included; the master is told why; the new name stays for this place (the folk registry).
(function () {
var LOC = G.LOC = {};
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var esc = function (w) { return String(w).replace(/[.*+?^$()|\[\]\\{}]/g, '\\$&'); };
var CY = 'А-Яа-яЁё';
var N = G.MAP.NODES;
// ---- map data: who acts where
if (N.capital) N.capital.factions = ['court', 'church', 'inquisition'];
if (N.frontier) N.frontier.factions = ['bandits'];
if (N.zlotograd) N.zlotograd.factions = ['marauders', 'barrow'];
if (N.olkhovka) N.olkhovka.factions = ['church', 'inquisition'];
if (N.mire) N.mire.factions = ['cult'];
// where a faction acts: the places on the map
LOC.factionNodes = function (f) { return Object.keys(N).filter(function (k) { return (N[k].factions || []).indexOf(f) >= 0; }); };
LOC.seat = function (f) { var ns = LOC.factionNodes(f); if (ns.length >= 5) return 'по всему королевству'; return ns.map(function (k) { return N[k].name; }).join(', ') || 'нигде поблизости'; };
LOC.node = function (st) { try { return G.MAP.here(st) || ''; } catch (e) { return ''; } };
LOC.local = function (f, node) { return !!(N[node] && (N[node].factions || []).indexOf(f) >= 0); };
// the place on the map a world resident lives in
LOC.homeNode = function (id) { var out = ''; Object.keys(N).forEach(function (k) { if (!out && (N[k].regions || [k]).some(function (r) { return ((G.W.regions[r] || {}).npcs || []).indexOf(id) >= 0; })) out = k; }); return out; };
LOC.homeName = function (id) { var k = LOC.homeNode(id), regs = []; if (!k) return ''; Object.keys(G.W.regions).forEach(function (r) { if (((G.W.regions[r] || {}).npcs || []).indexOf(id) >= 0 && (N[k].regions || []).length > 1) regs.push(G.W.regions[r].name); }); return N[k].name + (regs.length ? ' (' + regs.join(', ') + ')' : ''); };
LOC.here = function (id, node) { return !!node && LOC.homeNode(id) === node || (G.FK && G.FK.worldHere ? G.FK.worldHere(id, node) : false); };
LOC.dist = function (a, b) { var A = N[a], B = N[b]; if (!A || !B) return 9999; return Math.sqrt(Math.pow(A.x - B.x, 2) + Math.pow(A.y - B.y, 2)); };

// ---- the residents of other places
LOC.dead = function (st) { try { return G.DT && G.DT.ensure ? G.DT.ensure(st) || {} : {}; } catch (e) { return {}; } };
G.PR.roster = function (st) {
  var node = LOC.node(st), d = LOC.dead(st), shown = {}, groups = {};
  ((G.W.regions[st.region] || {}).npcs || []).forEach(function (k) { shown[k] = 1; }); Object.keys(st.npcRel || {}).forEach(function (k) { shown[k] = 1; });
  Object.keys(G.W.npcs).forEach(function (k) { var n = G.W.npcs[k]; if (!n || n.seed || shown[k] || d[k]) return; var h = LOC.homeNode(k); if (!h || h === node) return;
    (groups[h] = groups[h] || []).push(n.name + ' (' + G.PR.cut(String(n.role || '').split(/[.;(]/)[0].trim(), 60) + ')'); });
  var keys = Object.keys(groups).sort(function (a, b) { return LOC.dist(node, a) - LOC.dist(node, b); });
  if (!keys.length) return '';
  return 'ЖИТЕЛИ ДРУГИХ МЕСТ (каждый живёт в своём месте и сейчас там; ЗДЕСЬ ИХ НЕТ — не выводи их в сцену и не давай местным их имена, должности и приметы; встретить их можно, придя туда, или если сюжет явно приведёт кого-то сюда — тогда покажи, как он добрался; погибшие сюда не входят): ' + keys.map(function (k) { return N[k].name + ' — ' + groups[k].join(', '); }).join('; ') + '.';
};

// ---- the region slice: acquaintances who are elsewhere, factions of this place
var _slice = G.W.slice;
G.W.slice = function (st) {
  var s = _slice.apply(this, arguments);
  try {
    var node = LOC.node(st); if (!node) return s;
    s = s.replace(/^- ([a-z_0-9]+): ([^\n]*)$/gm, function (a, k, rest) { if (!G.W.npcs[k] || LOC.here(k, node)) return a; var nm = G.W.npcs[k].name; if (G.FK && G.FK.party && G.FK.party(st, G.FK.first(nm))) return a;
      var h = LOC.homeName(k); return h ? '- ' + k + ': [СЕЙЧАС НЕ ЗДЕСЬ, а в «' + h + '»] ' + rest : a; });
    s = s.replace(/^Фракции: [^\n]*?\. Слух на выбор:/m, function () { return LOC.factionLine(st, node) + ' Слух на выбор:'; });
    s = s.replace(/Отношение фракций: [^.\n]*\./, function () { return LOC.repLine(st, node); });
  } catch (e) { if (G.DEBUG) throw e; }
  return s;
};
LOC.factionLine = function (st, node) {
  var all = Object.keys(G.W.factions), here = all.filter(function (f) { return LOC.local(f, node); }), far = all.filter(function (f) { return here.indexOf(f) < 0; });
  return 'Фракции ЗДЕСЬ: ' + (here.length ? here.map(function (f) { return G.W.factions[f].name; }).join('; ') : 'нет своих — только местные люди') + '. Другие фракции (их людей здесь нет, сюда доходят лишь вести; не ставь их отряды и людей в эту сцену без явной причины в сюжете): ' + far.map(function (f) { return G.W.factions[f].name + ' — ' + LOC.seat(f); }).join('; ') + '.';
};

// the hero's standing: the factions of this place first, then those the hero has dealt with (the others are named only in the line above)
LOC.repLine = function (st, node) {
  var all = Object.keys(G.W.factions), rep = st.rep || {}, here = all.filter(function (f) { return LOC.local(f, node); }), dealt = all.filter(function (f) { return here.indexOf(f) < 0 && rep[f]; });
  var row = function (f) { return G.W.factions[f].name + ' — ' + G.AL.reaction(st, f); };
  return 'Отношение фракций: ' + (here.length ? 'здесь — ' + here.map(row).join('; ') : 'своих фракций здесь нет') + (dealt.length ? '; издалека — ' + dealt.map(row).join('; ') : '') + '.';
};

// ---- the guard: a world resident put far from home
// present in the scene: speaks, stands, acts — in a sentence that is not a rumour and does not place them back home
LOC.PRESENT_RE = /(сто[ия]т|стоял|сид[ия]т|сидел|держ[иа]т|держал|ж[её]т\b|ждал|встреча|пересчитыва|смотр[ия]т|смотрел|гляд[ия]т|кива|ухмыля|усмеха|улыба|хмур|говор[ия]т|сказал|бросает|бросил|отвеча|ответил|спрашива|спросил|подход|подош|выход|вышел|выш[её]л|шага|маш[еу]т|махнул|оклика|окликнул|прегражда|протягива|протянул|бер[её]т|взял|сме[её]тся|рассмеял|крич|шепч|шепнул|ворч|буркн|цед|рычит|загоражива|оборачива|поворачива|поднима|рядом|перед тобой|возле тебя|у тебя за спиной)/i;
LOC.WORD = /^(Ворон|Сом|Сила|Рада|Крыса|Ян)$/;
LOC.sentences = function (text) { return String(text || '').replace(/\[[^\]\n]*\]/g, ' ').replace(/([.!?…])\s+/g, '$1\n').split(/\n+/).filter(Boolean); };
LOC.homeRe = function (id) {
  var k = LOC.homeNode(id), parts = []; if (!k) return null;
  (N[k].words || []).forEach(function (w) { if (w && w.source) parts.push(w.source); });
  var word = function (name) { var ws = lc(name).split(/[^а-яa-z]+/).filter(function (w) { return w.length >= 4 && !/^(город|ворот|поле|руины|скит|монастыр|святой|святого|пустошь)/.test(w); }).sort(function (a, b) { return b.length - a.length; }); return ws[0] ? esc(ws[0].slice(0, Math.max(5, ws[0].length - 2))) : ''; };
  (N[k].regions || [k]).forEach(function (r) { var R = G.W.regions[r]; if (R && R.name) parts.push(word(R.name)); }); parts.push(word(N[k].name));
  parts = parts.filter(Boolean);
  return parts.length ? new RegExp(parts.join('|'), 'i') : null;
};
LOC.misplaced = function (st, v, prose) {
  var FK = G.FK, node = LOC.node(st), out = []; if (!FK || !node) return out;
  var ss = LOC.sentences(prose), intro = {}, d = LOC.dead(st), c = st.pc || {}, b0 = G.R.BACKGROUNDS[c.bg] || {};
  var own = JSON.stringify(c.bg === 'custom' ? c.bgx || {} : { t: b0.thread, w: b0.who, h: b0.hint });
  try { (G.NP.introIn(st, prose) || []).forEach(function (o) { intro[lc(FK.first(o.name))] = 1; }); } catch (e) {}
  Object.keys(G.W.npcs).forEach(function (k) {
    var n = G.W.npcs[k]; if (!n || n.seed || d[k] || LOC.here(k, node) || !LOC.homeNode(k)) return;
    var F = FK.first(n.name); if (!F || F.length < 3) return;
    if (st.pc && lc(FK.first(st.pc.name)) === lc(F)) return;
    if (FK.party(st, F) || FK.inInput(st, F) || FK.talkingTo(st, F)) return;
    if (FK.metOwner(st, { id: k, who: n.name, kind: 'world' })) return;
    var p = FK.byFirst(st, F); if (p && FK.nodeOf(p) === node) return; // a resident of this place has that name: theirs
    if (own.indexOf(F) >= 0) return; // a name from the hero's own past (a brother Мирон) is that person, not the world's
    // the name itself (the nominative: the one who acts), not «от канцлера Ирены» or «о Грете»; a name that is also a word
    // («Крыса», «Сила», «Рада») counts only inside a sentence, where the capital letter makes it a name
    var re = new RegExp('(^|[^' + CY + '])' + esc(F) + '(?![' + CY + '])', 'g'), home = LOC.homeRe(k), word = LOC.WORD.test(F);
    var hits = ss.filter(function (s) { re.lastIndex = 0; var m, any = false; while ((m = re.exec(s))) { var at = m.index + m[1].length; if (!word || /[A-Za-zА-Яа-яЁё0-9]/.test(s.slice(0, at))) { any = true; break; } } return any; }); if (!hits.length) return;
    // the text says where they came from (their own place named next to them): the master means them, on purpose
    if (home && hits.some(function (s) { return home.test(s); })) return;
    var present = hits.some(function (s) { return !G.NP.REPORT_RE.test(s) && (LOC.PRESENT_RE.test(s) || intro[lc(F)]); });
    if (!present) return;
    var tagged = (v && v.apply || []).some(function (x) { return x && x.id === k; });
    if (tagged) { if (v) { v.rejected = v.rejected || []; v.rejected.push('МЕСТО: ' + n.name + ' живёт в «' + LOC.homeName(k) + '»; раз ' + (G.NP.genderOf(st, { name: n.name, id: k }).g === 'f' ? 'она' : 'он') + ' здесь, в следующем ответе покажи, как и зачем добрался сюда, — иначе это ошибка: здесь свои люди'); } return; }
    out.push({ id: k, F: F, n: n });
  });
  return out;
};
LOC.fix = function (st, v, prose) {
  var FK = G.FK, list = LOC.misplaced(st, v, prose); if (!list.length) return prose;
  var node = LOC.node(st), f = FK.ensure(st); if (!f) return prose; f.ren = f.ren || [];
  var extra = Object.create(null); (FK._ren || []).forEach(function (r) { extra[lc(r[1])] = 1; });
  list.forEach(function (o) {
    var F = o.F, n = o.n, g = n.gender === 'f' || n.gender === 'm' ? n.gender : (function () { try { var r = G.NP.genderOf(st, { name: n.name, role: n.role, id: o.id }); if (r && (r.g === 'f' || r.g === 'm')) return r.g; } catch (e) {} return FK.gOfName(F); })();
    var prev = f.ren.filter(function (r) { return r.node === node && lc(r.from) === lc(F); }).slice(-1)[0];
    var nf = prev ? prev.to : FK.freeName(st, g, FK.cls(F), 'loc|' + o.id + '|' + node, extra); if (!nf) return;
    extra[lc(nf)] = 1;
    // the full name loses the epithet that belongs to the real one (Грета Вдовья → Гореслава), then every case form is changed
    var epi = FK.epi(n.name, F), forms = FK.forms(F).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort(function (a, b) { return b.length - a.length; });
    if (epi) { var stem = esc(epi.split(/\s+/)[0].slice(0, Math.max(3, epi.split(/\s+/)[0].length - 2))); prose = String(prose).replace(new RegExp('(^|[^' + CY + '])(' + forms.map(esc).join('|') + ')\\s+' + stem + '[' + CY + ']*', 'g'), '$1$2'); }
    prose = FK.reform(prose, F, nf);
    var fix = function (s) { return FK.reform(String(s), F, nf); };
    if (v) {
      v.apply = (v.apply || []).filter(function (x) { return !(x && x.id === o.id); });
      (v.apply || []).forEach(function (x) { if (x && x.name && lc(FK.first(x.name)) === lc(F)) { x.name = fix(x.name); if (x.alias) x.alias = G.NP.alias(x.name); } });
      (v.cast || []).forEach(function (c) { if (c && c.name && lc(FK.first(c.name)) === lc(F)) c.name = fix(c.name); });
      (v.venues || []).forEach(function (t) { if (t && t.keeper && lc(FK.first(t.keeper)) === lc(F)) t.keeper = fix(t.keeper); });
      v.rejected = v.rejected || [];
      v.rejected.push('МЕСТО: ' + n.name + ' живёт в «' + LOC.homeName(o.id) + '» и сейчас там, а не здесь; человек в этой сцене — местный, ' + (g === 'f' ? 'её' : 'его') + ' зовут «' + nf + '» (в тексте исправлено). Здесь свои люди и свои фракции');
    }
    FK._ren = FK._ren || []; FK._ren.push([F, nf]);
    if (prev) prev.t = st.turn || 0; else { f.ren.push({ t: st.turn || 0, node: node, from: F, to: nf, full: nf, tag: 0, loc: 1 }); if (f.ren.length > 40) f.ren.shift(); }
    if (G.MEM && G.MEM.note) try { G.MEM.note(st, 'место: «' + n.name + '» не в «' + FK.nodeName(node) + '» → «' + nf + '»'); } catch (e) {}
  });
  return prose;
};
// after the folk registry's own name check (a newcomer with another trade who takes a worn name is renamed there, with its note);
// this pass catches the world resident themselves: the full name, the bare name in a scene, the boy by the fire
// the text names their own place next to them («Грета Вдовья, капитан с ворот Вельграда»): the master brought them here on purpose
LOC.explained = function (id, prose) { var n = G.W.npcs[id], F = n && G.FK ? G.FK.first(n.name) : '', home = LOC.homeRe(id); if (!F || !home) return false;
  var fs = G.FK.forms(F).filter(Boolean).map(esc).join('|'), re = new RegExp('(^|[^' + CY + '])(' + fs + ')(?![' + CY + '])'); return LOC.sentences(prose).some(function (s) { return re.test(s) && home.test(s); }); };
if (G.FK && G.FK.fixNames) {
  var _fix = G.FK.fixNames;
  G.FK.fixNames = function (st, v, prose) { LOC._prose = prose; try { prose = _fix.apply(this, arguments); } finally { LOC._prose = null; } try { if (st && st.pc && v) { prose = LOC.fix(st, v, prose); LOC.factions(st, v, prose); } } catch (e) { if (G.DEBUG) throw e; } return prose; };
  var _own = G.FK.ownerOf;
  G.FK.ownerOf = function (st, N, node) { var o = _own.apply(this, arguments); try { if (o && o.kind === 'world' && LOC._prose && LOC.explained(o.id, LOC._prose)) return null; } catch (e) { if (G.DEBUG) throw e; } return o; };
}
// a faction put where it does not act: the text stays, the master is asked to fix it in the next answer
LOC.FRE = { inquisition: /инквизи|пепельн\S* крест|багрян\S* крест/i, cult: /тих\S* матер/i, widows: /пс(ы|ов|ам|ами|ах) вдов/i, barrow: /курганн\S* народ/i, guild: /соля\S* гильди/i, river: /речн\S* братств/i, silent: /молчальник/i, bandits: /вольниц|люд\S* богдан/i, marauders: /мародёр\S* ефросин|люд\S* ефросин/i, court: /королевск\S* двор/i };
LOC.factions = function (st, v, prose) {
  var node = LOC.node(st); if (!node) return; var ss = LOC.sentences(prose), seen = [];
  Object.keys(LOC.FRE).forEach(function (f) { if (!G.W.factions[f] || LOC.local(f, node)) return; var re = LOC.FRE[f];
    var hit = ss.some(function (s) { return re.test(s) && !G.NP.REPORT_RE.test(s) && LOC.PRESENT_RE.test(s) && !/(вест|письм|гонец|гонца|посланн|слыш|рассказ|прислал)/i.test(s); });
    if (hit) seen.push(f); });
  if (!seen.length) return; v.rejected = v.rejected || [];
  seen.forEach(function (f) { v.rejected.push('ФРАКЦИЯ: «' + G.W.factions[f].name + '» действует в: ' + LOC.seat(f) + '; в «' + (N[node] ? N[node].name : node) + '» её людей нет. В следующем ответе здесь местные (стража, банды, люди этого места); если они правда пришли сюда — покажи, зачем и как'); });
};
})();
