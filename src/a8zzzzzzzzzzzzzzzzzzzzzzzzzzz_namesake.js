// a8…_namesake (v0.9.11): a namesake is another person. «Камергер Владислав Ворон» in the king's line is not Князь Ворон of the barrows:
// the acquaintance list keeps them apart (G.NP.alias, a4zzzzz_npcq), the text where the namesake speaks does not bring the world person
// into the scene (G.NP.worldIn), the «everyone in their own place» guard does not rename the namesake (LOC.misplaced), the bare word
// «Ворон» that stands for the namesake in the same text is not a newcomer with a worn name (FK.newcomers), and old saves where the two
// were merged are taken apart once (G.DM.migrate).
(function () {
  var NP = G.NP, lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
  var CY = 'А-Яа-яЁё';
  var esc = function (w) { return String(w).replace(/[.*+?^$()|\[\]\\{}]/g, '\\$&'); };
  // the namesakes of a world person in this text and here: their full names
  NP.namesakesOf = function (st, prose, full, fulls) {
    var out = []; (fulls || NP.fullNamesIn(prose, st)).forEach(function (n) { if (NP.namesake(n, full) && out.indexOf(n) < 0) out.push(n); });
    var h = NP.namesakeHere(st, full); if (h && out.indexOf(h) < 0) out.push(h);
    return out;
  };
  // the words of the world person's name that no namesake around carries: «Вдовья» of Грета Вдовья next to «Грета Соколова»
  NP.ownWords = function (full, others) {
    var ws = String(full || '').replace(/[,()]/g, ' ').split(/[\s\-]+/).filter(function (w) { return /^[А-ЯЁ]/.test(w) && /[а-яё]/.test(w) && !NP.isTitle(w); });
    var oc = []; others.forEach(function (o) { oc = oc.concat(NP.core(o)); });
    return ws.filter(function (w) { var l = lc(w); return !oc.some(function (x) { return NP.isForm(x, l) || NP.isForm(l, x); }); });
  };
  // is this world person really named in the text, with namesakes about? (their whole name, or a word of theirs nobody else wears)
  NP.distinctIn = function (s, full, others) {
    others.forEach(function (o) { s = s.split(o).join(' … '); }); // the namesake's own full name in the sentence is theirs
    var ff = NP.fullNamesIn ? NP.fullFormRe(full) : null; if (ff && ff.test(s)) return true;
    var own = NP.ownWords(full, others); if (!own.length) return false;
    return new RegExp('(?:^|[^' + CY + '])(?:' + own.map(NP.formRe).join('|') + ')').test(s);
  };
  // the narration of a line of speech: «— Великий князь Ворон ждёт тебя, — говорит Владислав Ворон» → «говорит Владислав Ворон»;
  //  a line that is all speech has none (a name in someone's words is spoken of, not present)
  NP.narration = function (s) { var t = String(s || '').trim(); if (!/^[—–]/.test(t)) return t; var m = /[,!?…]\s*[—–]\s+(.+)$/.exec(t); return m ? m[1] : ''; };
  // ---- the world people in a text: not where the text means a namesake
  var _wi = NP.worldIn; NP.worldIn = function (st, prose) {
    var list = _wi.apply(this, arguments); if (!list.length) return list;
    var fulls = null;
    try {
      return list.filter(function (p) {
        if (fulls === null) fulls = NP.fullNamesIn(prose, st);
        var others = NP.namesakesOf(st, prose, p.name, fulls); if (!others.length) return true;
        return NP.sentences(prose).some(function (s) { if (NP.REPORT_RE.test(s)) return false; s = NP.narration(s); if (!s || !NP.distinctIn(s, p.name, others)) return false;
          var bare = NP.bareLine(s); if (bare === NP.bareLine(p.name) || bare === 'я ' + NP.bareLine(p.name)) return true;
          return NP.MEET_RE.test(lc(s)) || NP.YOU_RE.test(s); });
      });
    } catch (e) { if (G.DEBUG) throw e; return list; }
  };
  // ---- a person named by a short form after the full name in the same text: «— Идём, — говорит Ворон» is Владислав Ворон
  var _ii = NP.introIn; NP.introIn = function (st, prose) {
    var out = _ii.apply(this, arguments); if (!out || !out.length) return out;
    try { var fulls = NP.fullNamesIn(prose, st).map(function (n) { return NP.core(n).length && String(n).split(/\s+/).filter(function (w) { return !NP.isTitle(w); }).join(' '); }).filter(Boolean), seen = {};
      return out.filter(function (o) { var n = NP.core(o.name).length; var big = fulls.filter(function (x) { return NP.core(x).length > n && NP.refersTo(o.name, x) && !NP.worldBy(x); })[0];
        if (big) o.name = big; var k = lc(o.name); if (seen[k]) { if (!o.said) seen[k].said = false; return false; } seen[k] = o; return true; });
    } catch (e) { if (G.DEBUG) throw e; return out; }
  };
  // ---- the newcomers of a turn: a short form of a fuller name in the same text is that person («— Идём, — говорит Ворон» after
  //  «Владислав Ворон кивает»), not someone new who wears a world person's name
  if (G.FK && G.FK.newcomers) {
    var _nc = G.FK.newcomers; G.FK.newcomers = function (st, v, prose) {
      var out = _nc.apply(this, arguments);
      try {
        var fulls = NP.fullNamesIn(prose, st), names = out.map(function (o) { return o.name; }).concat(fulls);
        var node = G.MAP && G.MAP.here ? G.MAP.here(st) : '', cur = st.talk && st.talk.cur; // the people the hero knows here
        Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (c && !c.seed && c.name && (!node || c.node === node)) names.push(c.name); });
        Object.keys(st.minor || {}).forEach(function (k) { var m = st.minor[k]; if (m && (!node || m.node === node)) names.push(k); });
        if (cur && cur.name && cur.region === st.region && (st.turn || 0) - (cur.t || 0) <= 3) names.push(cur.name);
        return out.filter(function (o) {
          var n = NP.core(o.name).length; if (!n) return true;
          var big = names.filter(function (x) { return x !== o.name && NP.core(x).length > n && NP.refersTo(o.name, x) && !NP.worldBy(x); });
          if (!big.length) return true;
          var tgt = out.filter(function (x) { return big.indexOf(x.name) >= 0; })[0]; if (tgt) { if (o.strong) tgt.strong = true; if (o.tag) tgt.tag = true; if (o.role && !tgt.role) tgt.role = o.role; if (o.g && !tgt.g) tgt.g = o.g; if (o.age && !tgt.age) tgt.age = o.age; }
          return false;
        });
      } catch (e) { if (G.DEBUG) throw e; return out; }
    };
  }
  // ---- «everyone in their own place»: a namesake in this place is not the world person far away
  if (G.LOC && G.LOC.misplaced) {
    var _mp = G.LOC.misplaced; G.LOC.misplaced = function (st, v, prose) {
      var out = _mp.apply(this, arguments); if (!out || !out.length) return out;
      try {
        var fulls = NP.fullNamesIn(prose, st);
        return out.filter(function (o) { var others = NP.namesakesOf(st, prose, o.n.name, fulls); if (!others.length) return true;
          return NP.sentences(prose).some(function (s) { return NP.distinctIn(s, o.n.name, others); }); });
      } catch (e) { if (G.DEBUG) throw e; return out; }
    };
  }
  // ---- a bare name that a namesake here wears is that namesake, not the world person far away: a relation, a death, a bond, a companion
  //  («[DEATH name="Ворон"]» after the chamberlain Владислав Ворон fell does not kill the prince); the world person's own whole name
  //  («Князь Ворон») is still theirs
  NP.namesakeFor = function (st, name, wid) {
    var w = G.W.npcs[wid]; if (!w || !st || !name) return ''; if (lc(name) === lc(w.name)) return ''; var ns = NP.namesakeHere(st, w.name); if (!ns || !NP.refersTo(name, ns)) return '';
    var ff = NP.fullFormRe(w.name); return ff && ff.test(' ' + name) ? '' : ns;
  };
  if (G.P && G.P.target) { var _tg = G.P.target; G.P.target = function (a, p0, st) { var t = _tg.apply(this, arguments);
    try { if (t && t.id && !(a && a.id)) { var ns = NP.namesakeFor(st, (a && a.name) || p0, t.id); if (ns) { var b = {}; Object.keys(a || {}).forEach(function (k) { b[k] = a[k]; }); b.name = ns; b._pos = []; delete b.id; if (!b.age) { var mi = (st.minor || {})[ns]; if (mi && mi.age) b.age = mi.age; else { var c = (st.cast || {})[G.CT.key(ns)]; if (c && c.age) b.age = c.age; } } return _tg.call(this, b, '', st); } } } catch (e) { if (G.DEBUG) throw e; }
    return t; }; }
  if (G.PT && G.PT.who) { var _who = G.PT.who; G.PT.who = function (st, name) { var w = _who.apply(this, arguments);
    try { if (w && w.world) { var ns = NP.namesakeFor(st, name, w.world); if (ns) return _who.call(this, st, ns); } } catch (e) { if (G.DEBUG) throw e; } return w; }; }
  if (G.DT && G.DT.ident) { var _id = G.DT.ident; G.DT.ident = function (st, name) { var r = _id.apply(this, arguments);
    try { if (r && r.id) { var ns = NP.namesakeFor(st, name, r.id); if (ns) return _id.call(this, st, ns); } } catch (e) { if (G.DEBUG) throw e; } return r; }; }
  if (G.P && G.P.validate) { var _val = G.P.validate; G.P.validate = function (st, tags) { var out = _val.apply(this, arguments);
    try { if (st && out && out.apply) (tags || []).forEach(function (t) { if (!t || t.tag !== 'NPC') return; var a = t.args || {}; if (a.id) return; var raw = G.P.personName(a.name || (a._pos || [])[0] || ''); if (!raw) return;
      var wid = G.P.npc(raw); if (!wid) return; var ns = NP.namesakeFor(st, raw, wid); if (!ns) return; var wn = G.W.npcs[wid];
      out.apply.forEach(function (x, j) { if (x && x.k === 'npc' && x.id === wid) { var mi = (st.minor || {})[ns] || {}; out.apply[j] = { k: 'minor', name: ns, note: String(x.note || a.role || a.роль || '').slice(0, 100), d: x.d || 0, age: mi.age || 0, g: mi.g || '' }; } });
      (out.cast || []).forEach(function (c) { if (c.name === wn.name) { c.name = ns; c.role = String(a.role || a.роль || ((st.minor || {})[ns] || {}).note || '').slice(0, 80); } }); }); } catch (e) { if (G.DEBUG) throw e; }
    return out; }; }
  // ---- old saves: a namesake merged into a world person's record is taken apart
  NP.healNamesakes = function (st) {
    if (!st || !st.npcMeta) return 0; var fixed = 0, meta = st.npcMeta, met = st.npcMet || (st.npcMet = {});
    Object.keys(meta).forEach(function (al) {
      var m = meta[al]; if (!m || !m.name || !NP.CANON[al]) return; var w = NP.canonWorld(al); if (!w) return;
      var nal = NP.alias(m.name); if (nal === al || !NP.namesake(m.name, w.name)) return;
      var id = w.id, really = !!((st.met || {})[id] || (st.npcRel || {})[id] || (st.bond || {})[id] || (st.dead || {})[id]);
      if (!meta[nal]) meta[nal] = m; delete meta[al];
      if (met[al] !== undefined) { if (met[nal] === undefined) met[nal] = met[al]; if (!really) delete met[al]; }
      // the meeting cards and the talks of that person
      (st.log || []).forEach(function (e, i) { if (!e || e.t !== 'npc' || e.alias !== al) return; var prev = null; for (var j = i - 1; j >= 0 && j >= i - 4; j--) if (st.log[j] && st.log[j].t === 'dm') { prev = st.log[j]; break; }
        var tx = prev ? String(prev.s || '') : ''; if (!really || (tx && tx.indexOf(m.name) >= 0 && !(NP.fullFormRe(w.name) || /$^/).test(tx))) { e.alias = nal; e.name = m.name; if (m.role) e.role = m.role; } });
      var t = st.talk; if (t && t.cur && t.cur.al === al && t.cur.name && NP.alias(t.cur.name) !== al) t.cur.al = nal;
      if (t && t.log && t.log[al] && !really) { t.log[nal] = (t.log[nal] || []).concat(t.log[al]); delete t.log[al]; }
      if (st.npcp && st.npcp[al] && st.npcp[al].name && NP.alias(st.npcp[al].name) !== al) { st.npcp[nal] = st.npcp[al]; delete st.npcp[al]; }
      fixed++;
    });
    return fixed;
  };
  if (G.DM && G.DM.migrate) { var _mig = G.DM.migrate; G.DM.migrate = function (st) { var r = _mig.apply(this, arguments); try { NP.healNamesakes(r || st); } catch (e) { if (G.DEBUG) throw e; } return r; }; }
})();
