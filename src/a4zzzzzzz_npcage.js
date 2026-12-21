// a4zzzzzzz_npcage: v0.6.3.2 every NPC shows an age. Sources, most trusted first: the world's fixed age (G.W.npcs), the age the master
// named in [NPC name=… age=…], the portrait's apparent age (labelled «на вид»). A named age also steers the portrait: an old picture that
// disagrees by more than 8 years is redrawn, and a named age under 18 turns it into the silhouette children always get.
(function () {
var NP = G.NP;
NP.yearsRu = function (n) { n = Math.max(0, Math.floor(+n || 0)); var a = n % 100, b = n % 10; return n + ' ' + (a >= 11 && a <= 14 ? 'лет' : b === 1 ? 'год' : b >= 2 && b <= 4 ? 'года' : 'лет'); };
// the age the master gave in a tag: ad-hoc characters (st.minor) and town characters (st.cast)
NP.toldAge = function (st, name) {
  if (!st || !name) return 0; var al = NP.alias(name), m = st.minor || {}, c = st.cast || {}, best = 0;
  Object.keys(m).forEach(function (k) { if (!best && m[k] && m[k].age > 0 && (k === name || NP.alias(k) === al)) best = m[k].age; });
  if (!best) Object.keys(c).forEach(function (k) { if (!best && c[k] && c[k].age > 0 && NP.alias(c[k].name) === al) best = c[k].age; });
  return best;
};
var world = function (name) { var w = NP.worldBy(name); return w && w.n && typeof w.n.age === 'number' ? w.n : null; };
// {n, how: 'world' | 'told' | 'look' | 'child', child, look} or null (beasts, monsters, no name)
NP.ageOf = function (st, e) {
  var name = e && e.name ? String(e.name) : ''; if (!name) return null;
  var p = null; try { p = NP.get(st, e); } catch (x) { p = null; }
  var look = p && !p.none && p.look ? p.look.age || 0 : 0, n = world(name);
  if (n) return { n: n.age, how: 'world', child: n.age < 18, look: n.age > 120 ? look : 0 };
  var t = (e.age > 0 ? e.age : 0) || NP.toldAge(st, name);
  if (t) return { n: t, how: 'told', child: t < 18, look: t > 120 ? look : 0 };
  if (p && p.none === 'child') return { n: 0, how: 'child', child: true };
  if (!p || p.none || !look) return null;
  return { n: look, how: 'look', child: false };
};
NP.ageText = function (a) {
  if (!a) return ''; if (a.how === 'child' && !a.n) return 'ребёнок';
  if (a.how === 'look') return 'на вид около ' + NP.yearsRu(Math.max(20, Math.round(a.n / 5) * 5));
  return NP.yearsRu(a.n) + (a.look ? ' (на вид около ' + Math.round(a.look / 5) * 5 + ')' : '');
};
NP.ageHtml = function (st, e, big) {
  var a = NP.ageOf(st, e); if (!a) return '';
  var tip = a.how === 'world' || a.how === 'told' ? 'возраст' : a.how === 'look' ? 'точный возраст не назван — по виду' : 'ребёнок';
  return '<span class="chip npcage' + (a.how === 'look' ? ' muted' : '') + '" title="' + tip + '" style="' + (big ? '' : 'font-size:.78em;') + 'white-space:nowrap">' + G.esc(NP.ageText(a)) + '</span>';
};
// the portrait follows a named age
var _get = NP.get;
NP.get = function (st, who) {
  if (st && who && who.name && !world(who.name)) {
    var t = who.age > 0 ? who.age : NP.toldAge(st, who.name);
    if (t) {
      if (!(who.age > 0)) who = Object.assign({}, who, { age: t });
      var al = NP.alias(who.name), p = st.npcp && st.npcp[al];
      if (p && !p.canon && p.look && (t < 18 || Math.abs((p.look.age || 0) - Math.min(t, 90)) > 8)) delete st.npcp[al];
    }
  }
  return _get.call(this, st, who);
};
})();
