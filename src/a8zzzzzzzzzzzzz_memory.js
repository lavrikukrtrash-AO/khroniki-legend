// a8zzzzzzzzzzzzz_memory: v0.7.0 the master's memory, as large as the model allows.
// Layers, from the freshest to the oldest:
//  1. the verbatim window: the last K history messages (K by the «Память мастера» setting: 16 / 28 / 44; was 10);
//  2. the master's notes of the last 8 turns (was 4) and the rolling «ЛЕТОПИСЬ» (up to 300 / 450 / 650 words; was 260);
//  3. «КНИГА ХРОНИКИ»: append-only chapters. On a summary turn the master closes the chapter with [CHAPTER title=".." текст]
//     (a dry account of what the hero did and learned, readable by the player); if it does not, the engine writes the chapter
//     itself from the journal of those turns. Chapters are never rewritten, so nothing old is lost to repeated summarising;
//  4. the archive: every exchange that leaves the window is kept (the player's words, engine notes, an excerpt of the master's
//     text), up to 300 exchanges per save. Before each turn the engine searches it for the names and words of this turn and
//     puts up to 3–6 matching old episodes into the context («ВОСПОМИНАНИЯ ПО ТЕМЕ»);
//  5. the engine journal of recent events (facts the engine applied: quests, fights, items, deaths…).
// A model that refuses the prompt as too long gets one retry with a shorter window, and the memory level for that model is
// lowered for later turns. The backup master (16k characters) gets a short digest of the same memory.
(function () {
var MEM = G.MEM = {};
var lc = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е'); };
var cut = function (s, n) { return G.PR.cut(String(s == null ? '' : s).replace(/\s+/g, ' ').trim(), n); };
MEM.LEVELS = {
  std: { k: 16, wide: 34, words: 300, chap: 4500, rec: 3, notes: 6, ru: 'Обычная', about: 'около 8 последних ходов дословно; быстрее и экономнее' },
  big: { k: 28, wide: 56, words: 450, chap: 9000, rec: 4, notes: 8, ru: 'Большая', about: 'около 14 последних ходов дословно, длинная летопись' },
  max: { k: 44, wide: 84, words: 650, chap: 16000, rec: 6, notes: 10, ru: 'Максимальная', about: 'около 22 последних ходов дословно и больше воспоминаний; ход чуть медленнее' }
};
MEM.ORDER = ['std', 'big', 'max'];
MEM.EVERY = 12;      // a summary turn every ~6 player turns beyond the window
MEM.ARCH_MAX = 300;  // archived exchanges kept per save
MEM.CH_MAX = 120;    // chapters kept per save
MEM.pick = function () { var l = G.getJSON('dq_mem', 'big'); return MEM.LEVELS[l] ? l : 'big'; };
MEM.set = function (l) { if (!MEM.LEVELS[l]) return false; G.setJSON('dq_mem', l); var c = G.getJSON('dq_memcap', {}) || {}; delete c[MEM.capKey()]; G.setJSON('dq_memcap', c); return true; };
MEM.capKey = function () { try { var c = G.LLM.cfg(); return c.preset + ':' + (c.model || ''); } catch (e) { return 'x'; } };
MEM.capped = function () { var c = G.getJSON('dq_memcap', {}) || {}; var v = c[MEM.capKey()]; return MEM.LEVELS[v] ? v : ''; };
MEM.setCap = function (l) { var c = G.getJSON('dq_memcap', {}) || {}; c[MEM.capKey()] = l; G.setJSON('dq_memcap', c); };
MEM.level = function () { if (MEM.force && MEM.LEVELS[MEM.force]) return MEM.force; var l = MEM.pick(), cap = MEM.capped(); if (cap && MEM.ORDER.indexOf(cap) < MEM.ORDER.indexOf(l)) l = cap; return l; };
MEM.L = function () { return MEM.LEVELS[MEM.level()]; };
MEM.ensure = function (st) {
  var m = st.mem; if (!m || typeof m !== 'object' || Array.isArray(m)) m = st.mem = {};
  if (!Array.isArray(m.arch)) m.arch = []; if (!Array.isArray(m.ch)) m.ch = []; if (typeof m.chT !== 'number' || !isFinite(m.chT)) m.chT = 0;
  m.arch = m.arch.filter(function (e) { return e && typeof e === 'object'; }); m.ch = m.ch.filter(function (c) { return c && typeof c === 'object' && typeof c.s === 'string'; });
  if (!m.v094) { m.v094 = 1; m.ch.forEach(function (c) { c.s = MEM.cleanText(c.s); }); if (Array.isArray(st.journal)) st.journal = st.journal.filter(function (j) { return !(j && j.t === 'ms' && MEM.CH_LINE_RE.test(String(j.s || ''))); }); } // v0.9.4: old saves
  return m;
};
// ---- the window: G.PR.K follows the level (a test or a caller may still pin it with G.PR.K = n)
var pinK = null;
try { Object.defineProperty(G.PR, 'K', { configurable: true, enumerable: true, get: function () { return pinK != null ? pinK : MEM.L().k; }, set: function (v) { pinK = (v == null ? null : +v); } }); } catch (e) {}
Object.defineProperty(G.PR, 'NOTES_KEEP', { configurable: true, get: function () { return MEM.L().notes; } });
G.PR.win = function (st, wide) { var L = MEM.L(), k = G.PR.K; return wide ? Math.max(k, Math.min(st.history.length, Math.max(L.wide, k + MEM.EVERY + 4))) : k; };
G.DM.needSummary = function (st) { return st.history.length > G.PR.K + MEM.EVERY; };
// ---- stamps: turn / day / place on the player's history message and on new journal lines, so the archive and chapters have dates
MEM.isPlayer = function (x) { return x && x.role === 'user' && /^Игрок:/.test(String(x.content || '')); };
MEM.stamp = function (st) {
  var h = st.history || [], rn = G.W.regions[st.region] ? G.W.regions[st.region].name : '';
  for (var i = h.length - 1; i >= 0; i--) { if (MEM.isPlayer(h[i])) { if (h[i].tn == null) { h[i].tn = st.turn; h[i].d = st.day || 1; h[i].r = rn; } break; } }
  (st.journal || []).forEach(function (j) { if (j && typeof j === 'object' && j.tn == null) { j.tn = st.turn || 0; j.d = st.day || 1; } });
};
// ---- excerpt of a master message: tags out, the sentences with speech, names and numbers first, in their order
MEM.clean = function (s) { return String(s || '').replace(/\[[^\]]{0,600}\]/g, ' ').replace(/\s+/g, ' ').trim(); };
MEM.sentences = function (s) { return String(s || '').match(/[^.!?…]+[.!?…]+[»"]?|[^.!?…]+$/g) || []; };
MEM.excerpt = function (s, n) {
  n = n || 640; var t = MEM.clean(s); if (t.length <= n) return t;
  var ss = MEM.sentences(t).map(function (x, i) { x = x.trim(); var sc = 0; if (/[«»]|^—|\s—\s/.test(x)) sc += 2; if (/[а-яё,;:]\s+[А-ЯЁ][а-яё]{2,}/.test(x)) sc += 2; if (/\d/.test(x)) sc += 1; if (i === 0) sc += 1.5; return { x: x, i: i, sc: sc }; });
  var pick = ss.slice().sort(function (a, b) { return b.sc - a.sc || a.i - b.i; }), out = [], len = 0;
  for (var j = 0; j < pick.length; j++) { if (len + pick[j].x.length + 1 > n) continue; out.push(pick[j]); len += pick[j].x.length + 1; }
  return out.sort(function (a, b) { return a.i - b.i; }).map(function (o) { return o.x; }).join(' ') || cut(t, n);
};
// ---- the archive
MEM.archive = function (st, msgs) {
  var m = MEM.ensure(st), out = [], cur = null, later = (st.history || []).filter(MEM.isPlayer).length, total = msgs.filter(MEM.isPlayer).length, seen = 0;
  var stampOf = function (x) { return { t: x.tn != null ? x.tn : Math.max(0, (st.turn || 0) - (total - seen) - later), d: x.d || 0, r: x.r || '' }; };
  msgs.forEach(function (x) { if (!x) return; var c = String(x.content || '');
    if (MEM.isPlayer(x)) { seen++; var s0 = stampOf(x); cur = { t: s0.t, d: s0.d, r: s0.r, p: cut(c.replace(/^Игрок:\s*/, ''), 240), e: '', m: '' }; out.push(cur); return; }
    if (!cur) { var s1 = stampOf(x); cur = { t: s1.t, d: s1.d, r: s1.r, p: '', e: '', m: '' }; out.push(cur); }
    if (x.role === 'user') { var e = cut(c.replace(/^\[ДВИЖОК\]\s*/, ''), 200); if (e) cur.e = cut((cur.e ? cur.e + ' · ' : '') + e, 280); }
    else { var ex = MEM.excerpt(c, 640); if (ex) cur.m = cur.m ? cut(cur.m + ' ' + ex, 900) : ex; }
  });
  out = out.filter(function (e) { return e.p || e.m; });
  m.arch = m.arch.concat(out); if (m.arch.length > MEM.ARCH_MAX) m.arch = m.arch.slice(-MEM.ARCH_MAX);
  return out;
};
MEM.evict = function (st, keep) {
  var h = st.history || []; if (h.length <= keep) return [];
  var at = h.length - keep; while (at < h.length - 2 && !(h[at].role === 'user')) at++; // the kept block starts with a user message
  var old = h.slice(0, at); st.history = h.slice(at); return MEM.archive(st, old);
};
G.DM.trim = function (st, keep, v) { MEM.stamp(st); var gone = MEM.evict(st, keep); MEM.chapterAt(st, v, gone, true); };
G.DM.cap = function (st, v) { var L = MEM.L(); MEM.stamp(st); if (st.history.length > L.wide + 10) { var gone = MEM.evict(st, G.PR.K + MEM.EVERY); MEM.chapterAt(st, v, gone, false); } else MEM.chapterAt(st, v, [], false); };
// ---- chapters
MEM.STOPW = /^(глава|часть|chapter)\s*\d*[.:]?\s*/i;
MEM.chapterTag = function (v) { var c = v && v.chapter; if (!c) return null; var s = cut(c.s, 1200), t = cut(String(c.title || '').replace(MEM.STOPW, '').replace(/^["«']+|["»']+$/g, ''), 60); if (s.length < 40) return null; return { title: t, s: s }; };
MEM.autoTitle = function (st, js, arch) {
  var q = js.filter(function (j) { return /^(Задание выполнено|Выполнено|Исход|Хроники|Новое задание)/.test(j.s || ''); })[0];
  if (q) { var mm = String(q.s).match(/[:«]\s*«?([^»:]{3,48})»?/); if (mm) return mm[1].trim(); }
  var regs = {}; arch.forEach(function (e) { if (e.r) regs[e.r] = (regs[e.r] || 0) + 1; }); var best = Object.keys(regs).sort(function (a, b) { return regs[b] - regs[a]; })[0];
  return best || (G.W.regions[st.region] ? G.W.regions[st.region].name : 'Дорога');
};
MEM.autoText = function (st, js, arch) {
  var facts = js.map(function (j) { return G.N && G.N.fixText ? G.N.fixText(j.s) : j.s; }).filter(Boolean);
  var lines = facts.length ? facts : arch.map(function (e) { return MEM.sentences(e.m)[0] || ''; }).filter(Boolean);
  var s = lines.join(' · '); if (s.length < 120 && facts.length) s = [s].concat(arch.map(function (e) { return MEM.excerpt(e.m, 200); }).filter(Boolean)).join(' · '); if (s.length < 40) s = arch.map(function (e) { return MEM.excerpt(e.m, 200); }).filter(Boolean).join(' ');
  return cut(s, 700);
};
MEM.chapterAt = function (st, v, gone, summaryTurn) {
  var m = MEM.ensure(st), tag = MEM.chapterTag(v), t1 = st.turn || 0, span = t1 - m.chT; if (span <= 0) return null;
  if (tag && span >= (summaryTurn ? 1 : 3)) return MEM.addChapter(st, tag.title, tag.s, 'master');
  if (!summaryTurn || span < 8) return null;
  var js = (st.journal || []).filter(function (j) { return j && j.tn != null && j.tn > m.chT && j.tn <= t1 && j.t !== 'end'; }), arch = m.arch.filter(function (e) { return e.t > m.chT && e.t <= t1; });
  if (!js.length && !arch.length) return null;
  var title = MEM.autoTitle(st, js, arch), prev = m.ch[m.ch.length - 1]; if (prev && lc(prev.title).indexOf(lc(title)) === 0) title = title + ': день ' + (st.day || 1);
  return MEM.addChapter(st, title, MEM.autoText(st, js, arch), 'engine');
};
// v0.9.4: the master sometimes wraps the chapter's text as text="…" (or текст=«…»): keep the words only
MEM.CH_KEY_RE = /^\s*(?:text|текст|body|s|summary|content|содержание)\s*[=:]\s*/i;
MEM.cleanText = function (s) {
  var t = String(s == null ? '' : s).replace(/[“”„]/g, '"').trim();
  for (var i = 0; i < 3 && MEM.CH_KEY_RE.test(t); i++) t = t.replace(MEM.CH_KEY_RE, '').trim();
  var q = t.match(/^"([\s\S]*)"$/) || t.match(/^«([\s\S]*)»$/) || t.match(/^'([\s\S]*)'$/); if (q) t = q[1].trim();
  else if (/^["«']/.test(t) && !/["»']/.test(t.slice(1))) t = t.slice(1).trim(); // an opening quote left without its pair
  else if (/["»']$/.test(t) && !/["«']/.test(t.slice(0, -1))) t = t.slice(0, -1).trim();
  return t;
};
MEM.CH_LINE_RE = /^Глава \d+ хроники закрыта: /;
MEM.addChapter = function (st, title, s, by) {
  s = MEM.cleanText(s);
  var m = MEM.ensure(st), last = m.ch[m.ch.length - 1], d0 = last ? last.d1 : 1, ch = { n: (last ? last.n : 0) + 1, title: title || ('Глава ' + ((last ? last.n : 0) + 1)), s: s, t0: m.chT + 1, t1: st.turn || 0, d0: d0 || 1, d1: st.day || 1, r: G.W.regions[st.region] ? G.W.regions[st.region].name : '', by: by };
  m.ch.push(ch); m.chT = st.turn || 0; if (m.ch.length > MEM.CH_MAX) m.ch = m.ch.slice(-MEM.CH_MAX);
  // v0.9.4: no «Глава N хроники закрыта» line in the journal — the chapters are the master's memory, not shown to the player
  return ch;
};
MEM.bookBlock = function (st) {
  var m = MEM.ensure(st), L = MEM.L(); if (!m.ch.length) return '';
  var rows = m.ch.map(function (c) { return 'Глава ' + c.n + ' «' + c.title + '» (дни ' + c.d0 + (c.d1 !== c.d0 ? '–' + c.d1 : '') + '): ' + c.s; });
  var size = function () { return rows.reduce(function (a, r) { return a + r.length + 1; }, 0); };
  for (var i = 0; i < rows.length - 2 && size() > L.chap; i++) { var c = m.ch[i]; rows[i] = 'Глава ' + c.n + ' «' + c.title + '»: ' + cut(MEM.sentences(c.s).slice(0, 2).join(' '), 220); }
  for (i = 0; i < rows.length - 2 && size() > L.chap; i++) rows[i] = 'Глава ' + m.ch[i].n + ' «' + m.ch[i].title + '».';
  while (rows.length > 3 && size() > L.chap) rows.shift();
  return 'КНИГА ХРОНИКИ (закрытые главы — всё, что было раньше, по порядку; это канон: не противоречь ему):\n' + rows.join('\n');
};
// ---- recall: old episodes that share names and words with this turn
MEM.STOP = ' тебя тебе твой твоя твои твое твоем твоей этот этого этой этом этих эти тому того такой такая также когда тогда только потом чтобы потому почти очень может могут можно нужно надо будет было были была есть себя свою свой своей сейчас здесь тоже теперь через перед после между около против снова опять кажется говорит сказал сказала спрашивает отвечает делаю иду смотрю хочу буду него нему ними неё нее ними тут там всех всем всего который которая которые которых один одна одно двое ничего никто нечто что-то кто-то где-то игрок мастер движок ход хода ходов ';
MEM.stems = function (s) { var out = []; (lc(s).match(/[a-zа-я0-9]{4,}/g) || []).forEach(function (w) { if (MEM.STOP.indexOf(' ' + w + ' ') >= 0) return; var n = w.length, st = w.slice(0, n <= 5 ? n - 1 : n <= 6 ? 4 : n <= 7 ? 5 : 6); if (out.indexOf(st) < 0) out.push(st); }); return out; };
MEM.names = function (s) { var out = []; (String(s || '').match(/(?:^|[^А-ЯЁа-яё])([А-ЯЁ][а-яё]{2,})/g) || []).forEach(function (w) { var x = MEM.stems(w.replace(/^[^А-ЯЁ]+/, ''))[0]; if (x && out.indexOf(x) < 0) out.push(x); }); return out; };
MEM.query = function (st, text) {
  var parts = [String(text || '')], extra = [];
  try { if (G.DLG && G.DLG.cur) { var c = G.DLG.cur(st); if (c) { parts.push(c.name); extra.push(c.name); } } } catch (e) {}
  var q = MEM.stems(parts.join(' ')), nm = MEM.names(parts.join(' ')).concat(MEM.stems(extra.join(' ')));
  // a lowercase name typed by the player still counts as a name when it is a known person's
  try { if (G.NP && G.NP.known) G.NP.known(st).forEach(function (e) { MEM.stems(e.name).forEach(function (x) { if (q.indexOf(x) >= 0 && nm.indexOf(x) < 0 && x.length >= 4) nm.push(x); }); }); } catch (e2) {}
  return { q: q, nm: nm };
};
MEM.recall = function (st, text, max) {
  var m = MEM.ensure(st), L = MEM.L(); max = max || L.rec; if (!m.arch.length) return [];
  var Q = MEM.query(st, text); if (!Q.q.length) return [];
  var docs = m.arch.map(function (e) { return MEM.stems(e.p + ' ' + e.e + ' ' + e.m); }), N = docs.length, df = {};
  docs.forEach(function (d) { d.forEach(function (w) { df[w] = (df[w] || 0) + 1; }); });
  var scored = docs.map(function (d, i) { var sc = 0, hits = 0, nh = 0; Q.q.forEach(function (w) { if (d.indexOf(w) < 0) return; var idf = Math.log(1 + N / (df[w] || 1)), isN = Q.nm.indexOf(w) >= 0; sc += idf * (isN ? 2.2 : 1); hits++; if (isN) nh++; }); return { i: i, sc: sc + i / (N * 50), hits: hits, nh: nh }; });
  var good = scored.filter(function (s) { return (s.nh >= 1 && s.sc >= 2) || s.hits >= 3; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, max);
  return good.sort(function (a, b) { return a.i - b.i; }).map(function (s) { return m.arch[s.i]; });
};
MEM.recallBlock = function (st, text) {
  var r = MEM.recall(st, text); if (!r.length) return '';
  return 'ВОСПОМИНАНИЯ ПО ТЕМЕ ХОДА (давние эпизоды, которые уже вышли из последних ходов; это было на самом деле — держись этих фактов, имён и обещаний):\n' + r.map(function (e) { return '- [ход ' + e.t + (e.d ? ', день ' + e.d : '') + (e.r ? ', ' + e.r : '') + '] ' + (e.p ? 'Игрок: «' + e.p + '». ' : '') + (e.e ? 'Движок: ' + cut(e.e, 160) + '. ' : '') + (e.m ? 'Мастер: ' + cut(e.m, 520) : ''); }).join('\n');
};
// ---- the engine journal: facts the engine applied lately
MEM.journalBlock = function (st) {
  var j = (st.journal || []).filter(function (x) { return x && x.s; }).slice(-14); if (!j.length) return '';
  return 'ЖУРНАЛ ДВИЖКА (последние события, которые движок применил; это истина): ' + j.map(function (x) { return (x.d ? 'д' + x.d + ': ' : '') + cut(G.N && G.N.fixText ? G.N.fixText(x.s) : x.s, 110); }).join(' | ');
};
// ---- summary request: longer, keeps the durable facts first
G.PR.SUMMARY_ASK_BASE = G.PR.SUMMARY_ASK;
MEM.summaryAsk = function (st) {
  var L = MEM.L(), m = MEM.ensure(st), n = (m.ch.length ? m.ch[m.ch.length - 1].n : 0) + 1;
  return 'Попутно обнови летопись: в самом конце ответа (после [NOTES]) добавь тег [SUMMARY …] — до ' + L.words + ' слов, сухо и по фактам. Порядок: (1) устойчивые факты — кто есть кто (имена, роли, где живут, как относятся к герою), обещания и долги героя и перед героем, враги и союзники, раскрытые тайны, найденные важные вещи, висящие угрозы; (2) события ходов, которые скоро уйдут из памяти (они в последних сообщениях выше); (3) где герой сейчас и что он собирался сделать. Перенеси из старой летописи ВСЕ имена, обещания, долги, тайны и угрозы — сокращай описания, но не факты. ' +
    'Затем добавь тег [CHAPTER title="короткое название" …] — глава ' + n + ' «Книги хроники»: 50–120 слов, в прошедшем времени, от третьего лица, что герой сделал, узнал и решил за эти ходы (это прочтёт игрок: без твоих тайн и планов, без чисел). Это не часть игры, игрок теги не увидит.';
};
G.PR.SUMMARY_ASK = MEM.summaryAsk({ mem: { ch: [] } });
// the DM loop reads G.PR.SUMMARY_ASK as a constant: keep it current before every turn
// ---- the [CHAPTER] tag
G.P.TAGS.CHAPTER = 'CHAPTER'; G.P.TAGS['ГЛАВА'] = 'CHAPTER'; G.P._tn = null;
var _val = G.P.validate; G.P.validate = function (st, tags) { var out = _val.apply(this, arguments); try { (tags || []).forEach(function (t) { if (t.tag !== 'CHAPTER' || !out) return; var a = t.args || { _pos: [] }; var body = String(t.body || '').replace(/[“”„]/g, '"').replace(/(title|название|name)\s*=\s*("[^"]*"|«[^»]*»|'[^']*'|\S+)/i, '').replace(/^[\s:—-]+/, '').trim(); out.chapter = { title: a.title || a.название || a.name || '', s: MEM.cleanText(body) }; }); } catch (e) { if (G.DEBUG) throw e; } return out; };
// block forms: [CHAPTER title=".."]текст[/CHAPTER], or an opening tag with only the title followed by the text before [NOTES]/[SUMMARY]/the end
MEM.prep = function (raw) {
  var t = String(raw || '');
  t = t.replace(/\[\s*(CHAPTER|ГЛАВА)\b([^\[\]]*)\]([\s\S]*?)\[\s*\/\s*(?:CHAPTER|ГЛАВА)\s*\]/gi, function (all, n, args, body) { return '[CHAPTER ' + args.trim() + ' ' + body.replace(/[\[\]]/g, ' ').replace(/\s+/g, ' ').trim() + ']'; });
  t = t.replace(/\[\s*(CHAPTER|ГЛАВА)\b([^\[\]]*)\]\s*([^\[]{40,}?)\s*(?=\[\s*(?:NOTES|ЗАМЕТКИ|NOTE|SUMMARY|ЛЕТОПИСЬ)\b|$)/gi, function (all, n, args, body) { var a = args.trim().replace(/[“”„]/g, '"'); if (a && !/^(title|название|name)\s*=\s*("[^"]*"|«[^»]*»)$/i.test(a)) return all; return '[CHAPTER ' + a + ' ' + body.replace(/\s+/g, ' ').trim() + ']'; });
  return t;
};
var _parse = G.P.parse; G.P.parse = function (raw) { try { if (/\[\s*(CHAPTER|ГЛАВА)\b/i.test(String(raw || ''))) raw = MEM.prep(raw); } catch (e) { if (G.DEBUG) throw e; } return _parse.call(this, raw); };
// ---- context: the book before the state; recall and the journal right before the history
MEM.block = function (st) { var b = MEM.bookBlock(st); return b; };
var _ctx = G.PR.context; G.PR.context = function (st) {
  var s = _ctx.apply(this, arguments);
  try { MEM.ensure(st); var b = MEM.block(st); if (b) { var at = s.indexOf('СОСТОЯНИЕ (истина движка)'); s = at >= 0 ? s.slice(0, at) + b + '\n\n' + s.slice(at) : s + '\n' + b; }
    var tail = [MEM.journalBlock(st), MEM.recallBlock(st, st.lastInput || '')].filter(Boolean).join('\n\n');
    if (tail) { var end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + tail + '\n' + s.slice(end) : s + '\n' + tail; }
  } catch (e) { if (G.DEBUG) throw e; }
  return s;
};
// the old prompt text said «до 170 слов» for the summary
G.PR.SYSTEM = G.PR.SYSTEM.replace(/\[SUMMARY …\] — ТОЛЬКО когда движок просит в конце хода: сжатая летопись \(до 170 слов\)/, '[SUMMARY …] — ТОЛЬКО когда движок просит в конце хода: сжатая летопись (объём скажет движок)') +
  '\n[CHAPTER title="название" …] — ТОЛЬКО когда движок просит вместе с [SUMMARY]: глава «Книги хроники» для игрока (50–120 слов, прошедшее время, третье лицо, без твоих тайн).';
// ---- the backup master: a short digest of the same memory
MEM.lite = function (st) {
  var m = MEM.ensure(st), out = [], last = m.ch[m.ch.length - 1];
  if (last) out.push('ПОСЛЕДНЯЯ ГЛАВА: «' + last.title + '» — ' + cut(last.s, 420));
  var r = MEM.recall(st, st.lastInput || '', 1)[0]; if (r) out.push('ВОСПОМИНАНИЕ: ' + cut((r.p ? 'Игрок: «' + r.p + '». ' : '') + r.m, 420));
  return out.join('\n');
};
// (the backup prompt is assembled with a budget in a8zzzzzzzzzzzzzzz_talk: G.PR.liteFit)
// ---- the DM loop: stamp the turn, keep the summary request current, catch «prompt too long»
var _run = G.DM.run; G.DM.run = function (st) { try { MEM.ensure(st); MEM.stamp(st); G.PR.SUMMARY_ASK = MEM.summaryAsk(st); } catch (e) { if (G.DEBUG) throw e; } var r = _run.apply(this, arguments); return Promise.resolve(r).then(function (x) { try { MEM.stamp(st); } catch (e) {} return x; }); };
MEM.overflow = function (err) { err = String(err || ''); return (G.LLM.CTX_RE && G.LLM.CTX_RE.test(err)) || /HTTP 413/.test(err); };
MEM.shrink = function (msgs) {
  var at = -1; msgs.forEach(function (m, i) { if (m.role === 'user' && /=== КОНЕЦ КОНТЕКСТА/.test(m.content)) at = i; }); if (at < 0) return null;
  var head = msgs.slice(0, at + 2), hist = msgs.slice(at + 2); if (hist.length <= 8) return null;
  var keep = hist.slice(-8); while (keep.length && keep[0].role !== 'user') keep.shift();
  var ctx = head[at]; head[at] = { role: ctx.role, content: ctx.content.replace(/ВОСПОМИНАНИЯ ПО ТЕМЕ ХОДА[\s\S]*?(?=\n=== КОНЕЦ КОНТЕКСТА)/, '').replace(/КНИГА ХРОНИКИ[\s\S]*?(?=\n\nСОСТОЯНИЕ)/, function (b) { return b.slice(0, 2500); }) };
  return G.PR.merge(head.concat(keep));
};
var _call = G.DM.call; G.DM.call = async function (st, msgs, hooks, opts) {
  var r = await _call.apply(this, arguments);
  try { if (r && !r.ok && MEM.overflow(r.error)) { var i = MEM.ORDER.indexOf(MEM.level()); if (i > 0) MEM.setCap(MEM.ORDER[i - 1]); MEM.shrunk = (MEM.shrunk || 0) + 1; var small = MEM.shrink(msgs); if (small) r = await _call.call(this, st, small, hooks, opts); } } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
// ---- saves
var _mig = G.DM.migrate; G.DM.migrate = function (s) { var r = _mig.apply(this, arguments); try { if (r && r.pc) MEM.ensure(r); } catch (e) { if (G.DEBUG) throw e; } return r; };
var _new = G.DM.newState; G.DM.newState = function () { var st = _new.apply(this, arguments); try { MEM.ensure(st); } catch (e) { if (G.DEBUG) throw e; } return st; };
})();
