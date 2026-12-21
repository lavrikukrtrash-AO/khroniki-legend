// a8zzzzzzzzzzz_atlas: v0.6.9 what the map knows about a place. One place to ask «what is there for me?»: quests (the active stage
// «!» and rumours «?»), people the hero has met there (dead ones marked, nobody unmet), merchants, venues, factions and their war
// state, sects heard of, roads out, the hideout. Only what the hero knows: an unknown place («?») gives nothing but its roads,
// and nothing here ever reads an NPC's secret. Used by the interactive map (c0zzz_map) and the encyclopedia (G.CX).
(function () {
var AT = G.AT = {};
var lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
var own = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
var HOME = null;
// where a world NPC lives: the first region that lists them, as a map node
AT.npcNode = function (id) {
  if (!HOME) { HOME = {}; Object.keys(G.W.regions).forEach(function (r) { (G.W.regions[r].npcs || []).forEach(function (n) { if (!HOME[n]) HOME[n] = G.MAP.node(r); }); }); }
  return HOME[id] || '';
};
// the hero has met this world NPC (talked, a relation, a bond, a quest from them, or the meeting pass saw them)
AT.metWorld = function (st, id) {
  var n = G.W.npcs[id]; if (!n || !st) return false;
  if ((st.met && st.met[id]) || own(st.npcRel, id) || (st.bond && st.bond[id])) return true;
  return !!(st.npcMet && own(st.npcMet, G.NP.alias(n.name)));
};
AT.dead = function (st, name) { try { return !!(G.DT && G.DT.find(st, name)); } catch (e) { return false; } };
AT.people = function (st, id) {
  var out = [], seen = {}, put = function (o) { var al = G.NP.alias(o.name); if (!al || seen[al]) return; seen[al] = 1; o.dead = AT.dead(st, o.name); out.push(o); };
  Object.keys(G.W.npcs).forEach(function (k) { if (AT.npcNode(k) === id && AT.metWorld(st, k)) put({ name: G.W.npcs[k].name, role: G.W.npcs[k].role || '', world: k }); });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (!c || c.node !== id || !c.name) return;
    if (c.seed && (!st.npcMet || st.npcMet[G.NP.alias(c.name)] === undefined) && !(c.last > c.first)) return; // a seeded keeper the hero never met
    var w = G.NP.worldBy && G.NP.worldBy(c.name); if (w && !AT.metWorld(st, w.id)) return;
    put({ name: w ? w.n.name : c.name, role: w ? w.n.role || '' : c.role || '', world: w ? w.id : '' }); });
  return out.slice(0, 14);
};
AT.quests = function (st, id) {
  var out = [], here = G.MAP.here(st);
  Object.keys(st.quests || {}).forEach(function (k) { var q = st.quests[k]; if (!q || q.state !== 'active') return; var node = '', text = '';
    var L = q.line && G.QL.get(q.line); if (L) { var s = L.stages[Math.min(q.stage || 0, L.stages.length - 1)]; node = G.QL.node(s.where); text = G.QL.stageText(q); }
    else if (q.where) { node = G.MAP.match(q.where) || ''; text = String(q.notes && q.notes.length ? q.notes[q.notes.length - 1] : q.desc || '').slice(0, 160); }
    if (node === id && G.MAP.known(st, id)) out.push({ kind: '!', key: k, title: q.title || k, text: text, line: q.line || '' }); });
  var lines = G.QL.heard(st).concat(id === here ? G.QL.here(st) : []);
  lines.forEach(function (L) { if (G.QL.node(L.region) !== id || out.some(function (x) { return x.line === L.id; })) return; out.push({ kind: '?', key: L.id, title: L.title, text: L.teaser || '', line: L.id }); });
  return out;
};
AT.merchants = function (st, id) {
  var n = G.MAP.NODES[id]; if (!n || !G.TR || !G.MAP.known(st, id)) return [];
  return Object.keys(G.TR.M).filter(function (k) { return n.regions.indexOf(G.TR.M[k].region) >= 0; }).map(function (k) { var m = G.TR.M[k], d = false; try { d = !!(G.DT && G.DT.shopDead(st, k)); } catch (e) {} return { id: k, name: m.name, type: G.TR.TYPE_RU[m.type] || m.type, closed: d }; });
};
AT.factions = function (st, id) {
  var n = G.MAP.NODES[id]; if (!n || !G.MAP.known(st, id)) return [];
  return (n.factions || []).filter(function (f) { return G.W.factions[f]; }).map(function (f) { var s = G.FW ? G.FW.status(st, f) : 'calm'; return { id: f, name: G.W.factions[f].name, st: s, ru: (G.FW && G.FW.ST[s]) || 'мир' }; });
};
AT.sects = function (st, id) {
  if (!G.DK || !G.MAP.known(st, id)) return [];
  return G.DK.IDS.filter(function (k) { var s = G.DK.sect(st, k); return s && (G.DK.SECTS[k].regions || []).some(function (r) { return G.W.regions[r] && G.MAP.node(r) === id; }); })
    .map(function (k) { var s = G.DK.sect(st, k); return { id: k, name: G.DK.SECTS[k].name, st: s.st, ru: G.DK.STATES[s.st] || s.st }; });
};
AT.venues = function (st, id) {
  if (!G.MAP.known(st, id)) return []; var vis = G.MAP.visitedN(st, id);
  return G.CT.list(st, id).filter(function (v) { return vis || !v.seed; }).map(function (v) { return { name: v.name, kind: G.CT.kindRu(v.kind) }; });
};
AT.roads = function (st, id) {
  return G.MAP.ROADS.filter(function (r) { return (r[0] === id || r[1] === id) && G.MAP.roadVisible(st, r); }).map(function (r) { var to = r[0] === id ? r[1] : r[0]; return { to: to, name: G.MAP.label(st, to), road: r[3] || '', days: r[2], danger: r[4] }; })
    .sort(function (a, b) { return a.days - b.days; });
};
AT.home = function (st, id) { var h = G.HO && G.HO.get(st); return h && h.node === id ? h : null; };
AT.facts = function (st, id) {
  G.MAP.ensure(st); var n = G.MAP.NODES[id]; if (!n || !G.MAP.seen(st, id)) return null; var known = G.MAP.known(st, id);
  return { id: id, known: known, visited: G.MAP.visitedN(st, id), here: id === G.MAP.here(st), quests: AT.quests(st, id), people: known ? AT.people(st, id) : [], merchants: AT.merchants(st, id),
    factions: AT.factions(st, id), sects: AT.sects(st, id), venues: AT.venues(st, id), roads: AT.roads(st, id), home: AT.home(st, id) };
};
// the hero's route to a place as points on the sheet (for the highlighted line); null when no known road leads there
AT.path = function (st, id) {
  var here = G.MAP.here(st), rt = id && id !== here ? G.MAP.route(st, here, id) : null; if (!rt) return null;
  var pts = [{ x: G.MAP.NODES[here].x, y: G.MAP.NODES[here].y }]; rt.legs.forEach(function (l) { var b = G.MAP.NODES[l.to]; pts.push({ x: b.x, y: b.y }); });
  return { pts: pts, days: rt.days, danger: rt.danger, legs: rt.legs };
};
// search the map: a place by its name, a sight, a district, a person met there, a merchant, a venue or a faction
AT.search = function (st, q) {
  q = lc(q).trim(); G.MAP.ensure(st); var ids = Object.keys(G.MAP.NODES).filter(function (k) { return G.MAP.seen(st, k); });
  if (!q) return ids.map(function (k) { return { id: k, why: '' }; });
  var out = [];
  ids.forEach(function (k) { var n = G.MAP.NODES[k], why = ''; if (!G.MAP.known(st, k)) { if ('неизвестное место ?'.indexOf(q) >= 0) out.push({ id: k, why: '' }); return; }
    var p = G.W.PLACES[k];
    if (lc(n.name).indexOf(q) >= 0 || lc(G.MAP.TYPE_RU[n.type]).indexOf(q) >= 0 || lc(G.MAP.PROV[n.prov].name).indexOf(q) >= 0) { out.push({ id: k, why: '' }); return; }
    var found = false, test = function (s, label) { if (found || !s) return; if (lc(s).indexOf(q) >= 0) { found = true; why = label + ': ' + s; } };
    n.regions.forEach(function (r) { var R = G.W.regions[r]; if (R && r !== n.entry) test(R.name, 'район'); });
    ((p && p.sights) || []).concat(n.regions.reduce(function (a, r) { return a.concat((G.W.regions[r] && G.W.regions[r].sights) || []); }, [])).forEach(function (s) { test(s, 'место'); });
    AT.people(st, k).forEach(function (x) { test(x.name, 'знакомый'); });
    AT.merchants(st, k).forEach(function (x) { test(x.name, 'торговец'); });
    AT.venues(st, k).forEach(function (x) { test(x.name, x.kind); });
    AT.factions(st, k).forEach(function (x) { test(x.name, 'фракция'); });
    AT.quests(st, k).forEach(function (x) { test(x.title, 'задание'); });
    if (found) out.push({ id: k, why: why }); });
  return out;
};
// numbers for the map's layers in one pass: danger, quests, merchants, met people, factions at each seen place
AT.marks = function (st) {
  var out = {}; Object.keys(G.MAP.NODES).forEach(function (k) { if (!G.MAP.seen(st, k)) return; var f = AT.facts(st, k);
    out[k] = { known: f.known, danger: G.MAP.NODES[k].danger, q: f.quests.filter(function (x) { return x.kind === '!'; }).length, r: f.quests.filter(function (x) { return x.kind === '?'; }).length,
      m: f.merchants.filter(function (x) { return !x.closed; }).length, p: f.people.filter(function (x) { return !x.dead; }).length, d: f.people.filter(function (x) { return x.dead; }).length,
      f: f.factions, s: f.sects.length, home: !!f.home }; });
  return out;
};
})();
