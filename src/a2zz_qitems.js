// a2zz_qitems: v0.5.8 quest items. A custom item given for a quest is linked to that quest (it.quest = quest id, it.consume = true);
// when the quest is completed the engine takes it away itself ("Отдано: …"); [GIVE "…" to="…"] / [ITEM -"…"] hand-overs find the item by words, not by a name prefix.
G.QI = {};
G.QI.lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
// nouns that usually mean "something to carry to somebody / hand over" (Cyrillic-safe: no \b)
G.QI.WORDS = /(письм|послани|записк|донесен|посылк|пакет|свертк|сверток|свитк|ключ|печат|амулет|реликви|медальон|кулон|пропуск|грамот|жетон|образец|улик|доказательств|реестр|дневник|тетрад|груз|ящик|бочонок|тюк|трофе|перстен|кольцо|склянк с|флакон|шкатулк|карта )/;
G.QI.STOP = ['доста', 'найти', 'прине', 'отнес', 'отдат', 'перед', 'спаст', 'убить', 'идти', 'выяс', 'получ', 'верну', 'узнат', 'помоч', 'нужно', 'надо', 'через', 'чтобы', 'когда', 'после'];
G.QI.stems = function (s) { var out = []; G.QI.lc(s).replace(/[^а-яa-z0-9]+/g, ' ').split(' ').forEach(function (w) { if (w.length < 5) return; var st = w.slice(0, 5); if (G.QI.STOP.indexOf(st) < 0 && out.indexOf(st) < 0) out.push(st); }); return out; };
G.QI.overlap = function (a, b) { var n = 0; a.forEach(function (x) { if (b.indexOf(x) >= 0) n++; }); return n; };
G.QI.isCustom = function (it) { return it && !G.R.ITEMS[it.id] && !it.eq && it.kind !== 'weapon' && it.kind !== 'armor' && it.kind !== 'shield'; };
G.QI.key = function (st, id) { if (!id || !st.quests) return ''; id = String(id); if (st.quests[id]) return id; var ks = Object.keys(st.quests).filter(function (k) { return k.indexOf(id) === 0 || id.indexOf(k) === 0; }); return ks[0] || ''; };
G.QI.active = function (st, skip) { return Object.keys(st.quests || {}).filter(function (k) { return st.quests[k].state === 'active' && (!skip || skip.indexOf(k) < 0); }); };
// which active quest does this new item belong to? ('' = a reward or a plain item). skip = quests completed in the same reply (their items are rewards)
G.QI.pick = function (st, it, explicit, skip) {
  var act = G.QI.active(st, skip); if (explicit) { var k = G.QI.key(st, explicit); return k && act.indexOf(k) >= 0 ? k : ''; }
  if (!act.length || !G.QI.isCustom(it)) return '';
  var is = G.QI.stems(it.name + ' ' + (it.desc || '')), best = '', bs = 0;
  act.forEach(function (k) { var s = G.QI.overlap(is, G.QI.stems(st.quests[k].title + ' ' + k)); if (s > bs) { bs = s; best = k; } });
  if (bs >= 1) return best;
  var loose = act.filter(function (k) { return !st.quests[k].line; }); // v0.6.2d: a «Хроники» line gets items only by name or quest=, never by the delivery-word guess
  return loose.length && G.QI.WORDS.test(G.QI.lc(it.name + ' ')) ? loose[loose.length - 1] : '';
};
G.QI.tag = function (st, it, explicit, keep, skip) { var q = G.QI.pick(st, it, explicit, skip); if (q) { it.quest = q; if (keep) it.keep = true; else delete it.keep; } return q; };
// the best matching item in the inventory for a name the master wrote
G.QI.find = function (c, name, noGear) {
  var t = G.QI.lc(name).replace(/[^а-яa-z0-9]+/g, ' ').trim(), ts = G.QI.stems(name), best = null, bs = 0; if (!t) return null;
  c.inv.forEach(function (x) { if (x.eq || (noGear && ['weapon', 'armor', 'shield'].indexOf(x.kind) >= 0)) return; var n = G.QI.lc(x.name).replace(/[^а-яa-z0-9]+/g, ' ').trim(), s = 0, xs = G.QI.stems(x.name + ' ' + (x.desc || ''));
    if (n === t) s = 5; else if (n.indexOf(t) >= 0 || (n.length >= 4 && t.indexOf(n) >= 0)) s = 3; else s = G.QI.overlap(ts, xs) ? 1 + G.QI.overlap(ts, xs) * 0.5 : 0;
    if (s && x.quest) s += 0.4; if (x.eq) s -= 0.6; if (s > bs) { bs = s; best = x; } });
  return bs >= 1 ? best : null;
};
G.QI.title = function (st, q) { var x = st.quests && st.quests[q]; return x ? (G.N.isId(x.title) ? G.N.humanize(x.title) : x.title) : ''; };
// quest finished: take the quest items (consume), keep the ones marked keep=1; returns the names taken
G.QI.finish = function (st, qid) {
  var c = st.pc, taken = [];
  c.inv.slice().forEach(function (it) { if (it.quest !== qid) return; if (it.keep || it.consume === false) { delete it.quest; delete it.keep; return; } taken.push(G.N.itemName(it)); delete it.quest; c.inv.splice(c.inv.indexOf(it), 1); });
  if (taken.length) st.journal.push({ t: 'quest', s: 'Отдано: ' + taken.join(', ') });
  return taken;
};
// quest failed: the items stay with the hero as ordinary things
G.QI.release = function (st, qid) { st.pc.inv.forEach(function (it) { if (it.quest === qid) { delete it.quest; delete it.keep; } }); };
// hand an item over (by [GIVE] or [ITEM -]); a quest item goes entirely, a plain one by one
G.QI.give = function (st, name, to) {
  var c = st.pc, it = G.QI.find(c, name, true); if (!it) return null; var nm = G.N.itemName(it);
  if (it.quest || (!G.R.ITEMS[it.id])) c.inv.splice(c.inv.indexOf(it), 1); else G.E.removeItem(c, it.id, 1);
  return { name: nm, quest: !!it.quest, to: String(to || '').slice(0, 40) };
};
// saves from before v0.5.8: items of finished quests are removed, items matching an active quest get linked
G.QI.migrate = function (st) {
  if (!st || !st.pc || !st.quests) return [];
  var c = st.pc, gone = [], keys = Object.keys(st.quests);
  c.inv.slice().forEach(function (it) {
    if (!G.QI.isCustom(it)) return;
    if (it.quest) { var qq = st.quests[it.quest]; if (!qq) { delete it.quest; return; } if (qq.state === 'done' && !it.keep && it.consume !== false) { gone.push(it.name); c.inv.splice(c.inv.indexOf(it), 1); } else if (qq.state !== 'active') { delete it.quest; } return; }
    var is = G.QI.stems(it.name + ' ' + (it.desc || '')), word = G.QI.WORDS.test(G.QI.lc(it.name + ' ') + G.QI.lc(it.desc || ''));
    var best = '', bs = 0; keys.forEach(function (k) { var s = G.QI.overlap(is, G.QI.stems(st.quests[k].title + ' ' + k)); if (s > bs || (s === bs && s > 0 && st.quests[k].state === 'active')) { bs = s; best = k; } });
    if (!best) return; var q = st.quests[best];
    if (q.state === 'done' && (bs >= 2 || (bs >= 1 && word))) { gone.push(it.name); c.inv.splice(c.inv.indexOf(it), 1); }
    else if (q.state === 'active' && (bs >= 2 || (bs >= 1 && word))) it.quest = best;
  });
  if (gone.length) { st.journal.push({ t: 'quest', s: 'Убрано из сумки (задание выполнено): ' + gone.join(', ') }); if (st.log) st.log.push({ t: 'sys', s: '🧹 Убрано из сумки (задание уже выполнено): ' + gone.join(', ') }); }
  return gone;
};
