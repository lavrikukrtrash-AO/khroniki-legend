// a4zzzzzzzzz_npcplace: v0.9.16 a place is not a person. The master sometimes tags a town or a village as somebody
// ([NPC name=Заводье]), or the prose «это село кличут Заводьем» reads like an introduction, and the place turned up in «Знакомые»
// with a face. A name that is a place of the realm is never a person: a map place (by its name now, after the hero renamed a land
// too), an old district or region, a land (province), its named spots, the realm itself and its neighbours. In any case form
// (Заводье, Заводья, Заводью, Заводьем), with or without «село», «город», «в». G.NP.nameOk refuses it, so the tags, the names found
// in the text, «Знакомые», the dialogue and the codex all skip it, and a save that already holds such a «person» is cleaned on load
// (G.NP.cleanJunk). NP.isPlaceName is the whole name; NP.isPlace (a4zzzzz_npcq) stays one word. A sentence that names a place or an inn («село зовут…», «трактир кличут…») introduces nobody.
(function () {
var NP = G.NP, lc = function (s) { return NP.lc(s).replace(/[«»"“”'()]/g, ' ').replace(/[,.;:!?]/g, ' ').replace(/\s+/g, ' ').trim(); };
// the case forms of one word of a place name (lower case, ё as е)
NP.plForms = function (w) {
  var o = {}, add = function (x) { if (x) o[x] = 1; }, s1 = w.slice(0, -1), s2 = w.slice(0, -2); add(w);
  if (w.length < 3) return o;
  if (/(ая|яя)$/.test(w)) ['ой', 'ую', 'ою', 'ей', 'юю', 'ею'].forEach(function (e) { add(s2 + e); });
  else if (/(ый|ий|ой|ое|ее)$/.test(w)) ['ого', 'его', 'ому', 'ему', 'ым', 'им', 'ом', 'ем'].forEach(function (e) { add(s2 + e); });
  else if (/(ые|ие)$/.test(w) && w.length > 4) ['ых', 'их', 'ым', 'им', 'ыми', 'ими'].forEach(function (e) { add(s2 + e); });
  if (/[еоё]$/.test(w)) ['а', 'я', 'у', 'ю', 'ом', 'ем', 'е', 'и'].forEach(function (e) { add(s1 + e); });
  else if (/а$/.test(w)) ['ы', 'и', 'е', 'у', 'ой', 'ою'].forEach(function (e) { add(s1 + e); });
  else if (/я$/.test(w)) ['и', 'е', 'ю', 'ей', 'ею'].forEach(function (e) { add(s1 + e); });
  else if (/ь$/.test(w)) ['я', 'ю', 'ем', 'е', 'и', 'ью'].forEach(function (e) { add(s1 + e); });
  else if (/й$/.test(w)) ['я', 'ю', 'ем', 'е'].forEach(function (e) { add(s1 + e); });
  else if (/[ыи]$/.test(w)) ['ей', 'ам', 'ям', 'ами', 'ями', 'ах', 'ях', 'ов'].forEach(function (e) { add(s1 + e); });
  else if (/[бвгджзклмнпрстфхцчшщ]$/.test(w)) ['а', 'у', 'ом', 'ем', 'е', 'ы', 'и', 'ов', 'ам', 'ах'].forEach(function (e) { add(w + e); });
  return o;
};
// every name a place of the realm goes by: [{name, words:[{form:1}…]}]
NP.plNames = function () {
  var out = [];
  if (G.MAP && G.MAP.NODES) Object.keys(G.MAP.NODES).forEach(function (k) { out.push(G.MAP.NODES[k].name); });
  if (G.W && G.W.regions) Object.keys(G.W.regions).forEach(function (k) { out.push(G.W.regions[k].name); });
  if (G.KD) { var R = G.KD.REALM || {}; out.push(R.name, String(R.name || '').replace(/^Королевство\s+/, ''));
    (R.neighbours || []).forEach(function (n) { out.push(n[0]); });
    Object.keys(G.KD.PROV || {}).forEach(function (k) { var P = G.KD.PROV[k]; out.push(P.name); (P.holdings || []).forEach(function (h) { out.push(h[0]); }); }); }
  var all = []; out.forEach(function (n) { String(n || '').split(/[(),]/).forEach(function (x) { x = x.trim(); if (x.length >= 3 && /^[А-ЯЁ]/.test(x)) all.push(x); }); });
  return all;
};
NP.plList = function () {
  var names = NP.plNames(), sig = names.join('|'); if (NP._plx && NP._plx.sig === sig) return NP._plx.list;
  var seen = {}, list = []; names.forEach(function (n) { var l = lc(n); if (!l || seen[l]) return; seen[l] = 1; list.push({ name: n, words: l.split(' ').map(NP.plForms) }); });
  NP._plx = { sig: sig, list: list }; return list;
};
NP.PLACE_PRE = /^(?:(?:в|во|из|у|к|ко|на|под|за|до|от|с|со|по)\s+)?(?:(?:город|городок|городе|города|село|селе|сельцо|деревня|деревне|деревушка|посёлок|поселок|посад|хутор|слобода|крепость|замок|острог|застава|монастырь|обитель|урочище|край|земля|княжество|королевство|графство|марка|провинция|столица|река|остров)\s+)?/;
// is this name a place of the realm?
NP.isPlaceName = function (name) {
  var s = lc(name); if (!s) return false; var cands = [s], b = s.replace(NP.PLACE_PRE, ''); if (b && b !== s) cands.push(b);
  var ps = NP.plList();
  return cands.some(function (c) { var ws = c.split(' '); return ps.some(function (p) { return p.words.length === ws.length && p.words.every(function (f, i) { return f[ws[i]]; }); }); });
};
var _ok = NP.nameOk;
NP.nameOk = function (name) { if (!_ok.apply(this, arguments)) return false; try { if (NP.isPlaceName(name)) return false; } catch (e) { if (G.DEBUG) throw e; } return true; };
// «село зовут Заводье», «трактир кличут «Кривой Гусь»», «это место называют…»: a place or an inn, not a person
NP.PLACE_INTRO = /(?:^|[^а-яё])(?:село|сельцо|деревню|деревня|деревеньку|деревушку|место|местечко|город|городок|хутор|слободу|край|урочище|остров|реку|речку|озеро|болото|топь|лес|бор|гору|холм|улицу|площадь|корчму|корчма|трактир|таверну|таверна|харчевню|харчевня|кабак|постоялый двор|заведение|переулок|мост|башню|замок|крепость|монастырь|часовню|храм|лодку|корабль|судно)(?![а-яё])/;
var _intro = NP.introIn;
NP.introIn = function (st, prose) {
  var out = _intro.apply(this, arguments), t = String(prose || '');
  return out.filter(function (p) {
    if (NP.isPlaceName(p.name)) return false;
    var i = -1, re = new RegExp('(?:зовут|кличут|называют|прозвали|нарекли|по имени|по прозвищу)\\s+(?:меня\\s+|его\\s+|её\\s+|ее\\s+|как\\s+)?«?' + NP.esc(p.name), 'g'), m, place = false;
    while ((m = re.exec(t))) { i = m.index; var clause = NP.lc(t.slice(Math.max(0, i - 60), i)).split(/[.!?…\n—;:,]/).pop(); if (NP.PLACE_INTRO.test(clause)) place = true; else return true; } // the clause before the verb names a place or an inn
    return !place;
  });
};
// the master's cast registry never takes a place either
if (G.CT && G.CT.addCast) { var _add = G.CT.addCast; G.CT.addCast = function (st, o) { if (o && o.name && !o.seed && NP.isPlaceName(o.name)) return null; return _add.apply(this, arguments); }; }
})();
