// a4zzzzzz_npcreg: v0.5.8 «Знакомые»: one list of everybody the hero has met (world NPCs, the master's cast registry, minor names) with a stable portrait each.
G.NP.REG_ROLE = /^(марта|хедвиг)$/;
G.NP.markMet = function (st, name, role) { if (!st || !name) return false; st.npcMet = st.npcMet || {}; var al = G.NP.alias(name); if (role) { st.npcMeta = st.npcMeta || {}; if (!st.npcMeta[al]) st.npcMeta[al] = { name: name, role: role }; } if (st.npcMet[al] === undefined) { st.npcMet[al] = st.turn || 0; return true; } return false; };
G.NP.worldBy = function (name) { var al = G.NP.alias(name), out = null; Object.keys(G.W.npcs).forEach(function (k) { if (!out && (G.W.npcs[k].name === name || G.NP.alias(G.W.npcs[k].name) === al)) out = { id: k, n: G.W.npcs[k] }; }); return out; };
// everybody the hero knows: [{alias, name, role, look, att, rel, bond, facts[], venue, last}]
G.NP.known = function (st) {
  var map = {}, order = [], put = function (o) { var al = G.NP.alias(o.name), e = map[al]; if (!e) { e = map[al] = { alias: al, name: o.name, role: '', look: '', att: '', rel: 0, bond: 0, facts: [], venue: '', last: 0 }; order.push(al); }
    ['role', 'look', 'att', 'venue'].forEach(function (k) { if (o[k] && !e[k]) e[k] = o[k]; }); if (o.rel) e.rel = o.rel; if (o.bond) e.bond = o.bond; (o.facts || []).forEach(function (f) { if (e.facts.indexOf(f) < 0) e.facts.push(f); }); if ((o.last || 0) > e.last) e.last = o.last; if (o.name.length > e.name.length && !G.NP.worldBy(e.name)) e.name = o.name; };
  Object.keys(st.npcRel || {}).forEach(function (k) { var n = G.W.npcs[k]; if (n) put({ name: n.name, role: n.role, rel: st.npcRel[k], bond: (st.bond || {})[k] || 0, facts: st.npcNotes && st.npcNotes[k] ? [st.npcNotes[k]] : [], last: 1 }); });
  Object.keys(st.bond || {}).forEach(function (k) { var n = G.W.npcs[k]; if (n) put({ name: n.name, role: n.role, bond: st.bond[k], last: 1 }); });
  Object.keys(st.npcMet || {}).forEach(function (al) { var w = G.NP.worldBy(al) || Object.keys(G.W.npcs).map(function (k) { return { id: k, n: G.W.npcs[k] }; }).filter(function (x) { return G.NP.alias(x.n.name) === al; })[0]; if (w) put({ name: w.n.name, role: w.n.role, last: st.npcMet[al] }); });
  Object.keys(st.npcMeta || {}).forEach(function (al) { var m = st.npcMeta[al]; put({ name: m.name, role: m.role, last: (st.npcMet || {})[al] || 0 }); });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (c.seed && (!st.npcMet || st.npcMet[G.NP.alias(c.name)] === undefined) && !(c.last > c.first)) return; var w = G.NP.worldBy(c.name); put({ name: w ? w.n.name : c.name, role: w ? w.n.role : c.role, look: c.look, att: c.att, facts: c.facts || [], venue: c.venue ? ((G.CT.venueId(st, c.venue) || {}).name || '') : '', last: c.last || 0 }); });
  Object.keys(st.minor || {}).forEach(function (k) { var m = st.minor[k]; put({ name: k, role: m.note || '', rel: m.rel || 0, bond: m.bond || 0, last: 0, age: m.age }); });
  return order.map(function (al) { return map[al]; }).sort(function (a, b) { return b.last - a.last; });
};
// the master's lines name somebody new -> remember, and add a small «знакомство» card to the story (once per person)
G.NP.scan = function (st, v, prose) {
  if (!st || !v) return; var names = [];
  (v.apply || []).forEach(function (x) { if (x.k === 'npc' && G.W.npcs[x.id]) names.push(G.W.npcs[x.id].name); if (x.k === 'minor' && x.name) names.push(x.name); });
  (v.cast || []).forEach(function (c) { if (c.name) names.push(c.name); });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k], f = String(c.name).split(/\s+/)[0]; if (f.length >= 3) { var stem = f.length > 4 ? f.slice(0, f.length - 1) : f; if (prose.indexOf(stem) >= 0 && new RegExp('(^|[^А-Яа-яё])' + stem.replace(/[.*+?^$()|\[\]\\]/g, '\\$&') + '[а-яё]{0,2}(?![а-яё])').test(prose)) names.push(c.name); } });
  var made = 0; names.forEach(function (nm) { if (made >= 2) return; if (!G.NP.markMet(st, nm)) return;
    var kn = G.NP.known(st).filter(function (e) { return e.alias === G.NP.alias(nm); })[0], who = kn || { name: nm, role: '' }; var p = G.NP.get(st, { name: who.name, role: who.role, look: who.look });
    if (p.none) return; made++; st.log.push({ t: 'npc', alias: G.NP.alias(nm), name: who.name, role: who.role || '' }); });
};
