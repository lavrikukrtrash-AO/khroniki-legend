// a4zzzzz_npcq (v0.9.11): namesakes are different people.
// A name points at a person only when every name word of it is that person's own (any case form; titles and role words aside):
// «Ворон», «князь Ворон», «Князя Ворона» are Князь Ворон; «Владислав Ворон» is someone else, a namesake, because «Владислав» is not
// his. Likewise «Грета» and «Капитан Грета» are Грета Вдовья, «Грета Соколова» is not. Used by the acquaintance list and the portrait
// key (G.NP.alias); the text checks and the tag guards built on it are in a8…_namesake.js. A bare word that a namesake in the same
// text (or one the hero knows here) also carries — «Владислав Ворон кивает. — Идём, — говорит Ворон.» — is that namesake.
(function () {
  var NP = G.NP, lc = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
  var words = function (re) { return String(re && re.source || '').replace(/^\^\(|\)\$$/g, '').split('|').map(lc).filter(function (w) { return w && /^[а-яa-z]+$/.test(w); }); };
  NP.HONOR = ['господин', 'госпожа', 'мастер', 'мэтр', 'сэр', 'леди', 'лорд', 'князь', 'княгиня', 'княжна', 'граф', 'графиня', 'барон', 'баронесса', 'герцог', 'герцогиня', 'сударь', 'сударыня', 'камергер', 'старый', 'старая', 'молодой', 'молодая',
    'i', 'ii', 'iii', 'iv', 'v', 'vi', 'первый', 'первая', 'второй', 'вторая', 'третий', 'третья', 'четвертый', 'четвертая', 'пятый',
    'батюшка', 'дядя', 'дядька', 'тетка', 'тетя', 'бабка', 'бабушка', 'дедушка', 'старец', 'святой', 'святая', 'преподобный', 'мастерица', 'величество', 'высочество', 'светлость', 'милость',
    'пан', 'пани', 'панна', 'сир', 'вдова', 'юный', 'юная', 'королева', 'королевич', 'царь', 'царица', 'епископ', 'аббат', 'аббатиса', 'приор', 'настоятель', 'настоятельница', 'инквизитор', 'магистр', 'командор', 'сержант', 'лейтенант', 'воевода', 'боярин', 'боярыня', 'староста', 'лекарь', 'жрец', 'жрица'];
  NP.ROLESTEM = ['хозяйк', 'паромщиц', 'старостих', 'гильдмейстерш', 'матушк', 'сестр', 'знахарк', 'старух', 'жриц', 'банщиц', 'торговк', 'трактирщиц', 'лавочниц', 'маркитантк', 'старьевщиц', 'атаманш', 'воительниц', 'ведьм', 'госпож', 'королев', 'баронесс', 'прислужниц', 'служанк', 'кухарк', 'травниц', 'рыбачк', 'охотниц', 'смотрительниц'];
  NP.ROLEMALE = ['трактирщик', 'хозяин', 'кузнец', 'купец', 'охотник', 'торговец', 'лавочник', 'старик', 'дед', 'отец', 'брат', 'стражник', 'капитан', 'лекарь', 'жрец', 'священник', 'инквизитор', 'монах', 'послушник', 'мытарь', 'барон', 'граф', 'лорд', 'король', 'князь', 'скупщик', 'контрабандист', 'бандит', 'разбойник', 'аптекарь', 'оружейник', 'кожевник', 'маркитант', 'наемник', 'солдат', 'старшина', 'медник', 'ученик', 'привратник', 'паромщик', 'перевозчик', 'камергер', 'канцлер', 'атаман', 'доктор', 'архидьякон', 'мэтр'];
  NP._skip = null;
  NP.skipWords = function () { if (!NP._skip) { var s = Object.create(null); words(NP.TITLE_W).concat(words(NP.ROLEWORDS), NP.HONOR).forEach(function (w) { s[w] = 1; }); NP._skip = s; } return NP._skip; };
  var E1 = ['а', 'я', 'у', 'ю', 'е', 'ом', 'ем', 'ой', 'ей', 'ою', 'ею', 'ы', 'и', 'ым', 'им', 'ь'], EA = ['ая', 'яя', 'ой', 'ей', 'ую', 'юю'], EY = ['ый', 'ий', 'ой', 'ого', 'его', 'ому', 'ему', 'ым', 'им', 'ом', 'ем'];
  // t is a case form of the name word base (both lower-case): Ворон / Ворона / Вороном, Грета / Грету, Лазарь / Лазаря, Вдовья / Вдовьей
  NP.isForm = function (t, base) {
    t = lc(t); base = lc(base); if (!t || !base) return false; if (t === base) return true;
    var tail = function (stem, ends) { return t.length > stem.length && t.indexOf(stem) === 0 && ends.indexOf(t.slice(stem.length)) >= 0; };
    if (/(ая|яя)$/.test(base) && base.length >= 4 && tail(base.slice(0, -2), EA)) return true;
    if (/(ый|ий|ой)$/.test(base) && base.length >= 4 && tail(base.slice(0, -2), EY)) return true;
    if (tail(base, E1)) return true;
    if (/[аяоеиыйь]$/.test(base) && base.length >= 3 && tail(base.slice(0, -1), E1)) return true;
    return false;
  };
  // a word of some world person's own name is a name, never a title («Вдовья», «Мельник», «Сторож»)
  NP.worldWords = function () { if (NP._ww && NP._wwN === Object.keys(G.W.npcs).length) return NP._ww; var m = Object.create(null); Object.keys(G.W.npcs).forEach(function (k) { String(G.W.npcs[k].name).replace(/[,()]/g, ' ').split(/[\s\-]+/).forEach(function (w) { if (/^[А-ЯЁ]/.test(w)) m[lc(w)] = 1; }); }); NP._wwN = Object.keys(G.W.npcs).length; return (NP._ww = m); };
  NP._tc = Object.create(null);
  NP.isTitle = function (t) {
    var l = lc(t); if (NP._tc[l] !== undefined) return NP._tc[l]; var s = NP.skipWords(), r = false;
    if (s[l]) r = true; else if (!NP.worldWords()[l] && !NP.CANON[l]) {
      for (var w in s) if (w.length >= 4 && NP.isForm(l, w)) { r = true; break; }
      if (!r) r = NP.ROLEMALE.some(function (w) { return NP.isForm(l, w); }) || NP.ROLESTEM.some(function (w) { return l.indexOf(w) === 0 && l.length - w.length <= 3; });
    }
    return (NP._tc[l] = r);
  };
  // the words that make the name (capitalised words when the name has capitals; titles, role words and ordinals aside)
  NP._coreC = Object.create(null); NP._coreN = 0;
  NP.core = function (name) {
    var key = String(name || ''); var hit = NP._coreC[key]; if (hit) return hit.slice();
    var out = NP.core0(key); if (++NP._coreN > 4000) { NP._coreC = Object.create(null); NP._coreN = 0; } NP._coreC[key] = out; return out.slice();
  };
  NP.core0 = function (name) {
    var raw = String(name || '').replace(/\([^)]*\)/g, ' ').replace(/«[^»]*»/g, ' ').replace(/[«»"“”'(),.;:!?]/g, ' ').split(/[\s\-]+/).filter(Boolean), caps = /[А-ЯЁA-Z]/.test(String(name || ''));
    return raw.filter(function (w) { return (!caps || /^[А-ЯЁA-Z]/.test(w)) && /[а-яёa-z]/i.test(w) && !NP.isTitle(w); }).map(lc);
  };
  // the mention names that very person (every name word of the mention is theirs)
  NP.refersTo = function (mention, full) { var a = NP.core(mention), b = NP.core(full); if (!a.length || !b.length) return false; return a.every(function (x) { return b.some(function (y) { return NP.isForm(x, y); }); }); };
  // two names that share a name word yet neither is a form of the other: namesakes («Владислав Ворон» / «Князь Ворон»)
  //  (one way: «Ворон» is a short form of «Владислав Ворон», but «Владислав Ворон» is not Князь Ворон)
  NP.namesake = function (a, b) { var x = NP.core(a), y = NP.core(b); if (!x.length || !y.length) return false; var share = x.some(function (p) { return y.some(function (q) { return NP.isForm(p, q) || NP.isForm(q, p); }); }); return share && !NP.refersTo(a, b); };
  // the world person whose own name carries this canonical portrait key
  NP._cw = null;
  NP.canonWorld = function (key) {
    if (!NP._cw || NP._cwN !== Object.keys(G.W.npcs).length) { var m = Object.create(null); Object.keys(G.W.npcs).forEach(function (k) { var n = G.W.npcs[k]; NP.core(n.name).forEach(function (t) { if (NP.CANON[t] && !m[t]) m[t] = { id: k, name: n.name }; }); }); NP._cw = m; NP._cwN = Object.keys(G.W.npcs).length; }
    return NP._cw[lc(key)] || null;
  };
  //  (tok: the word of the name taken for that key by a near spelling, «Гретта» for грета)
  NP.canonOk = function (name, key, tok) { var w = NP.canonWorld(key); if (!w) return true; if (!tok) return NP.refersTo(name, w.name);
    var a = NP.core(name), b = NP.core(w.name), t = lc(tok), k = lc(key); if (!a.length) return false;
    return a.every(function (x) { return x === t || x === k || b.some(function (y) { return NP.isForm(x, y); }); }); };
  // ---- in a text: two or more capitalised words standing together are one person's full name («Владислав Ворон»)
  NP.places = function () { if (NP._pl) return NP._pl; var p = []; Object.keys(G.W.regions || {}).forEach(function (k) { String(G.W.regions[k].name).split(/\s+/).forEach(function (w) { if (/^[А-ЯЁ]/.test(w)) p.push(lc(w)); }); }); if (G.MAP && G.MAP.NODES) Object.keys(G.MAP.NODES).forEach(function (k) { String(G.MAP.NODES[k].name).split(/\s+/).forEach(function (w) { if (/^[А-ЯЁ]/.test(w)) p.push(lc(w)); }); });
    var m = Object.create(null); p.forEach(function (w) { m[w] = 1; }); return (NP._pl = m); };
  NP.isPlace = function (w) { var l = lc(w), pl = NP.places(); if (pl[l]) return true; if (/(град|граде|града|граду|градом|ске|ска|ском|ского|ской|ья|ье|ов|ове|ова|ино|ине|ина)$/.test(l) && l.length > 6) { for (var k in pl) if (k.length >= 5 && l.indexOf(k.slice(0, k.length - 2)) === 0) return true; } return false; };
  // a word that is a person's first name for sure (the name pools, the world, the people the hero knows)
  NP.NAMEW = null;
  NP.isNameWord = function (w, st) {
    if (!NP.NAMEW) { var m = Object.create(null), add = function (x) { if (x) m[lc(x)] = 1; }; Object.keys(NP.CANON).forEach(add); Object.keys(NP.worldWords()).forEach(add);
      try { var P = G.FK && G.FK.POOL; if (P) ['m', 'f'].forEach(function (g) { Object.keys(P[g] || {}).forEach(function (c) { (P[g][c] || []).forEach(add); }); }); } catch (e) {}
      if (G.FK) NP.NAMEW = m; else return !!m[lc(w)]; }
    var l = lc(w); if (NP.NAMEW[l] || NP.NAMEW[l + 'а'] || (/а$/.test(l) && NP.NAMEW[l.slice(0, -1)])) return true; // Владислав / Владислава
    if (l.length >= 5 && /(слав|мир|мил|бор|рад|гост|полк|мысл|вит|дан|ольд|берт|фрид|гард)(а|я)?$/.test(l)) return true; // the make of a name
    if (st) { var hit = false, chk = function (nm) { if (!hit && nm) NP.core(nm).forEach(function (x) { if (x === l) hit = true; }); }; Object.keys(st.cast || {}).forEach(function (k) { chk(st.cast[k] && st.cast[k].name); }); Object.keys(st.minor || {}).forEach(chk); Object.keys(st.npcMeta || {}).forEach(function (k) { chk(st.npcMeta[k] && st.npcMeta[k].name); }); if (hit) return true; }
    return false;
  };
  NP.fullNamesIn = function (text, st) {
    var out = [], ss = NP.sentences ? NP.sentences(text) : String(text || '').split(/[.!?…\n]+/), mid = Object.create(null), mr = /[а-яё,;:)]\s+([А-ЯЁ][а-яё]+)/g, mm;
    while ((mm = mr.exec(String(text || '')))) mid[lc(mm[1])] = 1; // a word that wears a capital inside a sentence too is a name
    ss.forEach(function (s) { var re = /[А-ЯЁ][а-яё]+(?:[ \-][А-ЯЁ][а-яё]+)+/g, m; while ((m = re.exec(s))) {
      var pre = s.slice(0, m.index); if (/[«"“„]\s*$/.test(pre)) continue; // «Чёрный Ворон» in quotes: a sign, a song, a ship
      var ws = m[0].split(/[ \-]/), first = !/[А-Яа-яЁёA-Za-z0-9]/.test(pre.replace(/[—–]\s*[^—–]*?[,!?…]\s*[—–]\s*$/, ''));
      // the first word of a sentence wears a capital anyway: «Рядом Ворон точит меч» names Ворон, «Владислав Ворон кивает» names both words
      if (first && !NP.isTitle(ws[0]) && !mid[lc(ws[0])] && !NP.isNameWord(ws[0], st)) ws = ws.slice(1);
      ws = ws.filter(function (w) { return !NP.isPlace(w); }); if (NP.core(ws.join(' ')).length >= 2) out.push(ws.join(' ')); } });
    return out;
  };
  // a namesake of this person is in the text (a fuller name with one of their words that is not theirs) — and their own full name is not
  NP.namesakeIn = function (text, full) {
    var t = String(text || ''); if (!t) return ''; var own = NP.core(full); if (!own.length) return '';
    if (/\s/.test(String(full).trim()) && lc(t).indexOf(lc(full)) >= 0) return ''; // «Князь Ворон» himself is named
    var hit = ''; NP.fullNamesIn(t).forEach(function (n) { if (!hit && NP.namesake(n, full)) hit = n; }); return hit;
  };
  // every case form of a whole name, titles in any letter case: «Князь Ворон», «князя Ворона»
  NP._ffc = Object.create(null);
  NP.fullFormRe = function (full) { var k = String(full || ''); if (NP._ffc[k]) return NP._ffc[k]; var ws = k.replace(/[,()]/g, ' ').split(/[\s\-]+/).filter(function (w) { return /^[А-ЯЁ]/.test(w) && /[а-яё]/.test(w); });
    var re = ws.length >= 2 ? new RegExp('(?:^|[^А-Яа-яЁё])' + ws.map(function (w) { var f = NP.formRe ? NP.formRe(w) : NP.esc(w); return '[' + w.charAt(0) + w.charAt(0).toLowerCase() + ']' + f.replace(/^\\?./, ''); }).join('[\\s\\-]+')) : null;
    return (NP._ffc[k] = re); };
  // a namesake the hero knows (not a world person) who is here or is the one the hero is talking to
  NP.namesakeHere = function (st, full) {
    if (!st) return ''; var node = G.MAP && G.MAP.here ? G.MAP.here(st) : '', cur = st.talk && st.talk.cur, out = '';
    var test = function (nm, here) { if (out || !nm || !here) return; if (NP.namesake(nm, full) && !(NP.worldBy && NP.worldBy(nm))) out = nm; };
    if (cur && cur.name && cur.region === st.region && (st.turn || 0) - (cur.t || 0) <= 3) test(cur.name, true);
    Object.keys(st.cast || {}).forEach(function (k) { var c = st.cast[k]; if (c && !c.seed) test(c.name, !node || c.node === node); });
    Object.keys(st.minor || {}).forEach(function (k) { var m = st.minor[k]; test(k, m && (!node || m.node === node)); });
    return out;
  };
  NP.namesakeNear = function (st, text, full) { return NP.namesakeIn(text, full) || NP.namesakeHere(st, full); };
})();
