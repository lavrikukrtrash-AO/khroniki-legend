// a1xy_dress: v0.6.3 the hero's clothes. A style and a colour live in the look (editor in creation and on the sheet, the wardrobe in play,
// the master's [OUTFIT] tag); special outfits are inventory items (noble attire, vestments, inquisitor robes, guard uniform) that unlock their
// style while the hero owns them. Armour from the inventory is drawn over the clothes unless the player hides it on the portrait.
G.DR = {};
// draw: 'tunic' / 'robe' -> G.AP.pxArmor; any other value is an NPC outfit kind drawn by G.NP.pxBody (headgear stays the hero's own)
G.DR.STYLES = [
  { id: 'tunic', name: 'вязаная туника', fname: 'вязаное платье', draw: 'tunic', say: 'тёмная вязаная одежда с кожаными ремешками на рукавах' },
  { id: 'robe', name: 'дорожная мантия', draw: 'robe', say: 'длинная дорожная мантия с поясом' },
  { id: 'peasant', name: 'рубаха и жилет', draw: 'villager', col: '#4a4030', say: 'простая рубаха и жилет, как у селян' },
  { id: 'work', name: 'рабочий фартук', draw: 'apron', col: '#4a2e1c', acc: '#d9d0b4', say: 'рабочая одежда с фартуком' },
  { id: 'smith', name: 'кожаный фартук мастера', draw: 'smith', col: '#5a4028', acc: '#2a2018', say: 'кожаный фартук мастерового, закатанные рукава' },
  { id: 'coat', name: 'дорожный кафтан', draw: 'merchant', col: '#5a3434', acc: '#c9a65a', say: 'добротный дорожный кафтан' },
  { id: 'hunter', name: 'охотничья куртка', draw: 'hunter', col: '#3a4a2a', acc: '#6a5a3a', say: 'потёртая охотничья куртка с перевязью' },
  { id: 'dark', name: 'тёмная неприметная одежда', draw: 'thief', col: '#1c1e22', say: 'тёмная неприметная одежда, в которой легко раствориться в тени' },
  { id: 'cassock', name: 'грубая ряса', draw: 'monk', col: '#5a4a38', say: 'грубая ряса паломника, подпоясанная верёвкой' },
  { id: 'healer', name: 'лекарский балахон', draw: 'healer', col: '#2a4040', acc: '#d8d4c8', say: 'лекарский балахон с белым воротом' },
  { id: 'scholar', name: 'мантия книжника', draw: 'mage', col: '#2a2f4a', say: 'мантия книжника с высоким воротом' },
  { id: 'river', name: 'рыбацкая куртка', draw: 'ferry', col: '#2a3c4a', acc: '#c9b46a', say: 'полосатая рыбацкая куртка речника' },
  { id: 'raider', name: 'кожаная безрукавка', draw: 'bandit', col: '#4a2c1e', say: 'кожаная безрукавка и наручи, как у лихих людей' },
  { id: 'rags', name: 'лохмотья', draw: 'rags', col: '#3a342a', say: 'залатанные лохмотья' },
  // special: worn only while the hero owns the item
  { id: 'noble', name: 'наряд знати', draw: 'noble', col: '#3a2a5a', acc: '#c9a65a', item: 'noble_attire', say: 'богатый наряд знати с золотым шитьём (выглядит как знатная особа)' },
  { id: 'vestments', name: 'облачение священника', draw: 'priest', col: '#d0c8b0', acc: '#c9a65a', item: 'priest_vestments', say: 'облачение священника с епитрахилью (его принимают за служителя церкви)' },
  { id: 'inquisitor', name: 'облачение инквизитора', draw: 'inquisitor', col: '#1c1a1e', acc: '#a82a22', item: 'inquisitor_robes', say: 'чёрное облачение Инквизиции с высоким воротом (одних пугает, других заставляет расступиться)' },
  { id: 'uniform', name: 'мундир городской стражи', draw: 'guard', col: '#2c2c32', acc: '#c9a65a', item: 'guard_uniform', say: 'гамбезон и табард городской стражи (издали его принимают за стражника)' }
];
G.DR.BY = {}; G.DR.STYLES.forEach(function (s) { G.DR.BY[s.id] = s; });
G.DR.COLS = [['auto', 'как обычно', ''], ['charcoal', 'угольный', '#2c2a2e'], ['black', 'чёрный', '#141216'], ['grey', 'серый', '#4a4a50'], ['bone', 'небелёный', '#8a8070'],
  ['brown', 'бурый', '#4a3426'], ['rust', 'ржавый', '#6e3a22'], ['ochre', 'охряной', '#7a5a26'], ['wine', 'винный', '#5a1e24'], ['forest', 'хвойный', '#24382a'],
  ['teal', 'речной', '#1e3a3a'], ['navy', 'тёмно-синий', '#1e2840'], ['violet', 'лиловый', '#3a2448']];
G.DR.COLSAY = { charcoal: 'угольно-серого цвета', black: 'чёрного цвета', grey: 'серого цвета', bone: 'цвета небелёного льна', brown: 'бурого цвета', rust: 'ржаво-рыжего цвета', ochre: 'охряного цвета', wine: 'винного цвета', forest: 'хвойно-зелёного цвета', teal: 'цвета речной воды', navy: 'тёмно-синего цвета', violet: 'лилового цвета' };
G.AP.COLORS.clothCol = {}; G.DR.COLS.forEach(function (x) { if (x[2]) G.AP.COLORS.clothCol[x[0]] = x[2]; });
// look fields + editor group
G.AP.FIELDS.push({ k: 'clothes', grp: 'dress', name: 'Одежда', opts: [['auto', 'по классу']].concat(G.DR.STYLES.map(function (s) { return [s.id, s.name]; })) });
G.AP.FIELDS.push({ k: 'clothCol', grp: 'dress', name: 'Цвет одежды', opts: G.DR.COLS.map(function (x) { return [x[0], x[1]]; }) });
G.AP.FIELDS.push({ k: 'armorVis', grp: 'dress', name: 'Доспех на портрете', opts: [['show', 'показывать'], ['hide', 'скрыть']] });
G.AP.DEF.clothes = 'auto'; G.AP.DEF.clothCol = 'auto'; G.AP.DEF.armorVis = 'show';
(function () { var ix = -1; G.AP.GROUPS.forEach(function (g, i) { if (g[0] === 'tone') ix = i; }); if (!G.AP.GROUPS.some(function (g) { return g[0] === 'dress'; })) G.AP.GROUPS.splice(ix < 0 ? G.AP.GROUPS.length : ix, 0, ['dress', 'Одежда']); })();
// special outfits as items (kind 'clothes', slot 'clothes'): G.R.ITEMS, descriptions in G.R.ITEM_INFO (a1zz_items) are added there
G.DR.ITEMS = {
  noble_attire: { name: 'Наряд знати', kind: 'clothes', slot: 'clothes', style: 'noble', cost: 40 },
  priest_vestments: { name: 'Облачение священника', kind: 'clothes', slot: 'clothes', style: 'vestments', cost: 15 },
  inquisitor_robes: { name: 'Облачение инквизитора', kind: 'clothes', slot: 'clothes', style: 'inquisitor', cost: 60, rarity: 'uncommon' },
  guard_uniform: { name: 'Мундир городской стражи', kind: 'clothes', slot: 'clothes', style: 'uniform', cost: 20 },
  traveler_clothes: { name: 'Добротная дорожная одежда', kind: 'clothes', slot: 'clothes', style: 'coat', cost: 4 },
  hunting_jacket: { name: 'Охотничья куртка', kind: 'clothes', slot: 'clothes', style: 'hunter', cost: 5 }
};
Object.keys(G.DR.ITEMS).forEach(function (k) { if (!G.R.ITEMS[k]) G.R.ITEMS[k] = G.DR.ITEMS[k]; });
G.DR.INFO = {
  noble_attire: [3, 'Камзол или платье знати: бархат, золотое шитьё, кружево. Надетый, открывает стиль «наряд знати»: в нём героя принимают за знатную особу.', 'Чужое богатство сидит хорошо, пока никто не спросит про родословную.'],
  priest_vestments: [3, 'Облачение священника с епитрахилью. Надетое, открывает стиль «облачение священника»: в нём героя принимают за служителя церкви.', 'Ткань пахнет ладаном и чужими исповедями.'],
  inquisitor_robes: [4, 'Чёрное облачение Инквизиции с высоким воротом. Надетое, открывает стиль «облачение инквизитора»: одни расступаются, другие начинают задавать вопросы.', 'Носить его безопасно ровно до встречи с настоящим инквизитором.'],
  guard_uniform: [6, 'Гамбезон и табард городской стражи. Надетый, открывает стиль «мундир городской стражи»: издали героя принимают за стражника. Не доспех: КД не меняет.', 'Табард велик в плечах — прежний хозяин был крупнее.'],
  traveler_clothes: [4, 'Крепкая дорожная одежда: кафтан, шерстяные штаны, плащ. Надетая, сменяет стиль одежды на «дорожный кафтан».', 'В ней не стыдно ни в трактире, ни у костра.'],
  hunting_jacket: [3, 'Охотничья куртка с перевязью. Надетая, сменяет стиль одежды на «охотничья куртка».', 'Пахнет лесом, дымом и чуть-чуть кровью.']
};
// ---- queries
G.DR.name = function (id, g) { var s = G.DR.BY[id]; if (!s) return 'одежда по классу'; return g === 'f' && s.fname ? s.fname : s.name; };
G.DR.owned = function (c, id) { var s = G.DR.BY[id]; if (!s) return id === 'auto'; if (!s.item) return true; return (c && c.inv || []).some(function (it) { return it && it.id === s.item; }); };
// the style the hero really wears: an unowned special outfit (sold, given away) falls back to what was worn before it
G.DR.cur = function (c, a) {
  a = a || G.AP.norm(c.look, G.GN.of(c)); var id = a.clothes;
  if (id !== 'auto' && !G.DR.owned(c, id)) { var p = c.dressPrev && c.dressPrev.clothes; id = p && G.DR.owned(c, p) && p !== id ? p : 'auto'; }
  return id;
};
G.DR.autoStyle = function (c) { return ({ wizard: 'robe', warlock: 'robe', cleric: 'robe' })[c && c.cls] || 'tunic'; };
// equipped armour as the portrait draws it ('' = none)
G.DR.armorDraw = function (c) {
  var it = (c.inv || []).filter(function (i) { var d = G.R.ITEMS[i.id]; return i.eq && d && d.kind === 'armor'; })[0], id = it ? it.id : '';
  if (!id) return ''; if (/plate|splint|breastplate/.test(id)) return 'plate'; if (/chain|scale|ring_mail/.test(id)) return 'chain'; return 'leather';
};
G.DR.armorItem = function (c) { return (c.inv || []).filter(function (i) { var d = G.R.ITEMS[i.id]; return i.eq && d && d.kind === 'armor'; })[0] || null; };
// what the painter draws for the hero: { arm, kind?, cloth, acc, style }
G.DR.paint = function (c, a) {
  var real = G.DR.armorDraw(c), id = G.DR.cur(c, a), s = G.DR.BY[id], col = (a.col && a.col.cloth) || G.AP.COLORS.clothCol[a.clothCol] || '';
  if (real && a.armorVis !== 'hide') return { arm: real, cloth: col, style: id };
  if (!s) return { arm: G.DR.autoStyle(c), cloth: col, style: 'auto' };
  if (s.draw === 'tunic' || s.draw === 'robe') return { arm: s.draw, cloth: col, style: id };
  return { arm: 'tunic', kind: s.draw, cloth: col || s.col, acc: s.acc || '#8a7a5a', style: id };
};
// one line for the master / the sheet: what the hero wears
G.DR.say = function (c, a) {
  a = a || G.AP.norm(c.look, G.GN.of(c)); var id = G.DR.cur(c, a), s = G.DR.BY[id] || G.DR.BY[G.DR.autoStyle(c)], col = a.col && a.col.cloth && G.AP.colWord ? G.AP.colWord(a, 'cloth', 'gen') + ' цвета' : G.DR.COLSAY[a.clothCol];
  var out = 'одежда: ' + s.say + (col ? ', ' + col : ''), ar = G.DR.armorItem(c);
  if (ar) out += (a.armorVis === 'hide' ? '; под одеждой и плащом скрыт доспех (со стороны не видно): ' : '; поверх надет доспех: ') + String((ar.mname && G.N.itemName ? G.N.itemName(ar) : '') || (G.R.ITEMS[ar.id] || {}).name || 'доспех').toLowerCase();
  return out;
};
(function () {
  var _desc = G.AP.describe;
  G.AP.describe = function (c) { var s = _desc.apply(this, arguments); if (!c || c.outfit) return s; try { return s + '; ' + G.DR.say(c); } catch (e) { return s; } };
})();
