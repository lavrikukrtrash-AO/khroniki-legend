// a5zz_quests (v0.6.1.2): quest descriptions — cleaning, a fallback description taken from the master's text, pruning of old finished quests, migration of old saves.
G.QD = {};
G.QD.MAX_ACTIVE = 15; G.QD.MAX_ALL = 40;
G.QD.clean = function (v, n) { return String(v == null ? '' : v).replace(/[\[\]<>{}]/g, '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 240); };
G.QD.cut = function (s, n) { s = G.QD.clean(s, 2000); if (s.length <= n) return s; var c = s.slice(0, n - 1), sp = c.lastIndexOf(' '); return (sp > n * 0.6 ? c.slice(0, sp) : c).replace(/[,;:—\-\s]+$/, '') + '…'; };
G.QD.STOP = { 'найти': 1, 'найди': 1, 'нужно': 1, 'этот': 1, 'того': 1, 'кого': 1, 'чтобы': 1, 'задание': 1, 'квест': 1 };
G.QD.stems = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/_/g, ' ').split(/[^a-zа-я0-9]+/).filter(function (w) { return w.length >= 4 && !G.QD.STOP[w]; }).map(function (w) { return w.slice(0, 5); }); };
G.QD.VERB = /(найд|найт|принес|принест|достав|убе[йд]|убит|спас|узна|отнес|верн|выясн|просле|охран|сопровод|добы|добуд|отыщ|разузна|передай|передать|отомст|освобод|вызвол|похорон|сжечь|сожги|укради|украсть|награ|заплач|золот)/i;
// best sentences of the turn text for a quest title: shared words first, a request verb next, else the last two sentences (requests usually close a speech)
G.QD.fromProse = function (prose, title, id) {
  var t = String(prose || '').replace(/\[[^\]]*\]/g, ' ').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim(); if (!t) return '';
  var ss = t.match(/[^.!?…]+(?:[.!?…]+["»”]?|$)/g) || [t]; ss = ss.map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 8; }); if (!ss.length) return '';
  var stems = G.QD.stems(title + ' ' + String(id || '').replace(/[_\d]+/g, ' '));
  var sc = ss.map(function (x) { var xs = G.QD.stems(x), v = 0; stems.forEach(function (s0) { if (xs.indexOf(s0) >= 0) v += 2; }); if (G.QD.VERB.test(x)) v += 2; if (/\s[А-ЯЁ][а-яё]{2,}/.test(x)) v += 1; return v; });
  var best = null; // best window of up to three sentences (240 chars), ties go to the fuller one
  for (var i = 0; i < ss.length; i++) { var tot = 0, len = 0; for (var j = i; j < Math.min(ss.length, i + 3); j++) { if (j > i && len + ss[j].length > 240) break; tot += sc[j]; len += ss[j].length + 1; if (!best || tot > best.t || (tot === best.t && len > best.l)) best = { i: i, j: j, t: tot, l: len }; } }
  var pick;
  if (!best || best.t <= 0) pick = ss.slice(-2);
  else { while (best.j > best.i && sc[best.j] === 0) best.j--; while (best.i < best.j && sc[best.i] === 0) best.i++; pick = ss.slice(best.i, best.j + 1); }
  return G.QD.balance(G.QD.cut(pick.join(' '), 240));
};
// a sentence cut out of dialogue may keep only one of its quote marks
G.QD.balance = function (s) {
  var o = (s.match(/«/g) || []).length, c = (s.match(/»/g) || []).length;
  if (c > o) s = s.replace(/»(?=[^»]*$)/, ''); else if (o > c) s = s.replace(/«(?=[^«]*$)/, '');
  if ((s.match(/"/g) || []).length % 2) s = s.replace(/"(?=[^"]*$)/, '');
  return s.replace(/\s+([.,!?…])/g, '$1').trim();
};
G.QD.fill = function (st, prose) {
  Object.keys(st.quests || {}).forEach(function (k) { var q = st.quests[k]; if (!q || !q.fresh) return; delete q.fresh; if (!q.desc) { q.desc = G.QD.fromProse(prose, q.title, k); if (q.desc) q.auto = 1; } });
};
// keep the journal bounded: drop the oldest finished quests that no item still points at
G.QD.prune = function (st) {
  var ks = Object.keys(st.quests || {}); if (ks.length <= G.QD.MAX_ALL) return;
  var linked = {}; ((st.pc && st.pc.inv) || []).forEach(function (it) { if (it && it.quest) linked[it.quest] = 1; });
  ks.filter(function (k) { return st.quests[k].state !== 'active' && !linked[k]; }).slice(0, ks.length - G.QD.MAX_ALL).forEach(function (k) { delete st.quests[k]; });
};
// saves before v0.6.1.2: take the description from the master's text of the turn that opened the quest
G.QD.migrate = function (st) {
  if (!st || !st.quests || typeof st.quests !== 'object') return;
  Object.keys(st.quests).forEach(function (k) { var q = st.quests[k]; if (!q || typeof q !== 'object') return;
    if (typeof q.title !== 'string' || !q.title) q.title = G.N && G.N.humanize ? G.N.humanize(k) : k;
    if (!Array.isArray(q.notes)) q.notes = []; q.notes = q.notes.filter(function (x) { return x && typeof x.s === 'string'; }).slice(-6);
    ['desc', 'giver', 'where', 'outcome'].forEach(function (f) { if (q[f] != null && typeof q[f] !== 'string') q[f] = ''; });
    if (q.desc === undefined) { var tag = 'задание: ' + q.title, e = (st.log || []).filter(function (x) { return x && x.t === 'dm' && Array.isArray(x.chips) && x.chips.indexOf(tag) >= 0; })[0]; q.desc = e ? G.QD.fromProse(e.s, q.title, k) : ''; if (q.desc) q.auto = 1; }
    delete q.fresh; });
};
// quest items carried for a quest (names), for the journal card
G.QD.items = function (st, k) { return ((st.pc && st.pc.inv) || []).filter(function (it) { return it && it.quest === k; }).map(function (it) { return it.name || (G.R.ITEMS[it.id] && G.R.ITEMS[it.id].name) || it.id; }); };
