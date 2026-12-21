// a8zzzzz_meet: v0.6.4 the people of the opening text (Грета and Тиша at the gate, a scenario's first contact) are met from turn one.
(function () {
var _ns = G.DM.newState;
G.DM.newState = function () {
  var st = _ns.apply(this, arguments);
  // marked met quietly: the opening stays one entry (no «знакомство» cards), the people are in «Знакомые» from turn one
  try { if (st && G.NP && G.NP.scan) { var log = st.log.slice(), n0 = st.log.length; log.forEach(function (e) { if (e && e.t === 'dm' && e.s) G.NP.scan(st, { apply: [], cast: [] }, e.s); }); st.log.length = n0; } } catch (e) { if (G.DEBUG) throw e; }
  return st;
};
})();
// v0.6.4.1: saves made before the fix can hold a «знакомство» with a non-name («ta» — what was left of «[NPC id=greta …]» after a cut
// reply was glued with a space). On load such people are dropped from «Знакомые», the story card and the journal line go with them.
G.NP.cleanJunk = function (st) {
  if (!st) return 0; var bad = Object.create(null), n = 0, ok = G.NP.nameOk;
  Object.keys(st.minor || {}).forEach(function (k) { if (!ok(k)) { bad[G.NP.alias(k)] = 1; bad[k] = 1; delete st.minor[k]; n++; } });
  Object.keys(st.npcMeta || {}).forEach(function (al) { var m = st.npcMeta[al] || {}; if (!ok(m.name)) { bad[al] = 1; delete st.npcMeta[al]; n++; } });
  Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k] || {}; if (!ok(c.name)) { bad[G.NP.alias(c.name || k)] = 1; delete st.cast[k]; n++; } });
  Object.keys(st.npcMet || {}).forEach(function (al) { if (bad[al] || (!(st.npcMeta || {})[al] && !G.NP.worldBy(al) && !ok(al))) { delete st.npcMet[al]; n++; } });
  if (Array.isArray(st.log)) st.log = st.log.filter(function (e) { return !(e && e.t === 'npc' && (bad[e.alias] || !ok(e.name))); });
  if (Array.isArray(st.journal)) st.journal = st.journal.filter(function (j) { var m = j && j.t === 'npc' && /^Встреча: (.*?)(?: — |$)/.exec(String(j.s || '')); return !(m && (bad[m[1]] || !ok(m[1]))); });
  return n;
};
(function () { var _mig = G.DM.migrate; if (_mig) G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r) G.NP.cleanJunk(r); } catch (e) { if (G.DEBUG) throw e; } return r; }; })();
