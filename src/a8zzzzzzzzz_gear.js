// a8zzzzzzzzz_gear: v0.6.7 worn gear on the hero's portrait, item by item. Every equipped thing is drawn as what it is: the armour
// by its own make (stitched gambeson, leather, studs, hide with a fur mantle, mail shirt or full mail with a coif, rings, scales,
// breastplate, half plate, splints, full plate), helmets by shape (cap, wool cap, hat, nasal helm, round helm with cheek guards,
// kettle hat, mail coif, hood, closed helm, skull helm, crown), masks, cloaks, shields, the weapon slung on the back, the neck piece.
// Crafted and named things are read from their name, description and materials: base material («из кости»), cover («обтянутый
// кожей»), trim («окованный серебром»), colours and extras (horns, spikes, skulls, fur, plume, crest, wings, gems, runes, chains,
// teeth, emblems). The player can hide any of it in the settings (dq_gear). Also: plain helmets, hats, a cowl, a mask and a cloak
// to buy; the masks and the dark cloak can be worn; things the master gives by a free name («Шлем стражника», «Красный плащ»)
// become wearable. Procedural pixels only, no nudity: armour and clothes never show a body.
(function () {
var I = G.R.ITEMS, GP = G.GP = {};
// ---------------------------------------------------------------- wearables (cosmetic: no bonus — by the rules the head is covered by the armour)
GP.ITEMS = {
  leather_cap: { name: 'Кожаный шлем', kind: 'gear', slot: 'head', cost: 2 },
  wool_cap: { name: 'Шерстяная шапка', kind: 'gear', slot: 'head', cost: 1 },
  wide_hat: { name: 'Широкополая шляпа', kind: 'gear', slot: 'head', cost: 2 },
  hood_cowl: { name: 'Капюшон', kind: 'gear', slot: 'head', cost: 1 },
  iron_helm: { name: 'Железный шлем с наносником', kind: 'gear', slot: 'head', cost: 6 },
  kettle_hat: { name: 'Шапель', kind: 'gear', slot: 'head', cost: 5 },
  mail_coif: { name: 'Кольчужный капюшон', kind: 'gear', slot: 'head', cost: 5 },
  horned_helm: { name: 'Рогатый шлем', kind: 'gear', slot: 'head', cost: 9 },
  great_helm: { name: 'Закрытый шлем', kind: 'gear', slot: 'head', cost: 15 },
  face_mask: { name: 'Маска', kind: 'gear', slot: 'face', cost: 2 },
  travel_cloak: { name: 'Дорожный плащ', kind: 'gear', slot: 'cloak', cost: 1 }
};
GP.INFO = {
  leather_cap: [1, 'Шлем из толстой вываренной кожи со швами по темени. Носится на голове; на портрете виден.', 'Мягче железа, зато не звенит, когда крадёшься.'],
  wool_cap: [0, 'Тёплая шерстяная шапка с отворотом. Носится на голове; на портрете видна.', 'Связала чья-то мать. Может быть, даже твоя.'],
  wide_hat: [1, 'Фетровая шляпа с широкими полями: от дождя, от солнца и от лишних взглядов. Носится на голове.', 'Поля бросают тень на глаза — удобно, когда врёшь.'],
  hood_cowl: [0, 'Отдельный суконный капюшон с наплечьем. Носится на голове, прячет волосы и часть лица.', 'В толпе все в капюшонах похожи друг на друга.'],
  iron_helm: [3, 'Конический железный шлем с наносником, как у старой пехоты. Носится на голове; КД не меняет — защита головы входит в доспех.', 'Наносник спас не один нос, но ни одного характера.'],
  kettle_hat: [3, 'Железная шапель — шлем-котелок с широкими полями: от стрел и камней сверху. Носится на голове.', 'Стрелы со стен стучат по ней, как дождь по крыше.'],
  mail_coif: [3, 'Кольчужный капюшон-бармица: закрывает голову, шею и плечи кольцами. Носится на голове.', 'Холодит уши зимой и нагревается летом.'],
  horned_helm: [4, 'Железный шлем с нащёчниками и парой бычьих рогов. Носится на голове; рогами пугают, а не бодаются.', 'Рога цепляются за каждую притолоку в трактире.'],
  great_helm: [5, 'Глухой шлем с прорезью для глаз и отдушинами: лица не видно совсем. Носится на голове.', 'Внутри слышно только собственное дыхание.'],
  face_mask: [0, 'Простая маска на ремешке, закрывает лицо. Носится на лице.', 'За маской любое лицо — твоё.'],
  travel_cloak: [2, 'Шерстяной дорожный плащ с застёжкой на плече. Носится поверх одежды и доспеха.', 'Греет у костра и укрывает от чужих глаз.']
};
Object.keys(GP.ITEMS).forEach(function (k) { if (!I[k]) I[k] = GP.ITEMS[k]; if (G.R.ITEM_INFO && !G.R.ITEM_INFO[k]) G.R.ITEM_INFO[k] = GP.INFO[k]; });
// masks are worn on the face, the dark cloak as a cloak. The beak mask keeps its old rule: carried in the bag, it still helps against disease.
if (I.herb_mask) I.herb_mask.slot = 'face'; if (I.cult_mask) I.cult_mask.slot = 'face'; if (I.dark_cloak) I.dark_cloak.slot = 'cloak';
var _has = G.E.hasEq; G.E.hasEq = function (c, id) { if (id === 'herb_mask') return !!(c && G.E.findItem(c, id)); return _has.apply(this, arguments); };
G.R.SLOT_RU.head = 'Голова'; G.R.SLOT_RU.face = 'Лицо';
GP.SLOT_TXT = { head: 'голова', face: 'лицо' };
var _info = G.N.itemInfo; G.N.itemInfo = function (it) {
  var inf = _info.apply(this, arguments), sk = G.IS.slotKind(it); if (!inf || !inf.lines || !GP.SLOT_TXT[sk]) return inf;
  var seen = false; inf.lines = inf.lines.map(function (l) { if (/^Слот: undefined/.test(l)) return 'Слот: ' + GP.SLOT_TXT[sk] + l.slice(16); return l; }).filter(function (l) { if (/^Слот: /.test(l)) { if (seen) return false; seen = true; } return true; });
  return inf;
};
// shops: helmets at the armourers, caps and cloaks in ordinary shops
if (G.TR && G.TR.STOCK) {
  var add = function (k, list) { var S = G.TR.STOCK[k]; if (!Array.isArray(S)) return; list.forEach(function (x) { if (!S.some(function (y) { return y[0] === x[0]; })) S.push(x); }); };
  add('smith', [['iron_helm', 0, 1], ['kettle_hat', 0, 1], ['mail_coif', 0, 1], ['horned_helm', 0, 1], ['great_helm', 0, 1]]);
  add('leather', [['leather_cap', 0, 1], ['travel_cloak', 0, 1]]); add('general', [['wool_cap', 0, 1], ['hood_cowl', 0, 1], ['travel_cloak', 0, 1]]);
  add('luxury', [['wide_hat', 0, 1]]); add('hunter', [['leather_cap', 0, 1]]); add('fence', [['face_mask', 0, 1]]);
}

// ---------------------------------------------------------------- the player's choice: what the portrait shows (stored on the device)
GP.PARTS = [['armor', 'Доспех'], ['head', 'Шлем и шапка'], ['face', 'Маска'], ['cloak', 'Плащ'], ['shield', 'Щит'], ['weapon', 'Оружие'], ['neck', 'Амулет']];
GP.vis = function () {
  var v = G.getJSON ? G.getJSON('dq_gear', null) : null, o = { on: true }; GP.PARTS.forEach(function (p) { o[p[0]] = true; });
  if (v && typeof v === 'object') { if (v.on === false) o.on = false; GP.PARTS.forEach(function (p) { if (v[p[0]] === false) o[p[0]] = false; }); }
  if (!o.on) GP.PARTS.forEach(function (p) { o[p[0]] = false; });
  return o;
};
GP.setVis = function (k, on) { var v = G.getJSON('dq_gear', null); v = v && typeof v === 'object' ? v : {}; v[k] = !!on; G.setJSON('dq_gear', v); return GP.vis(); };
// the dress painter hides the armour when the player hides it here (then the clothes are drawn as they are)
var _dp = G.DR.paint; G.DR.paint = function (c, a) { if (a && a.armorVis !== 'hide' && !GP.vis().armor) { var b = {}; for (var k in a) b[k] = a[k]; b.armorVis = 'hide'; return _dp.call(this, c, b); } return _dp.apply(this, arguments); };

// ---------------------------------------------------------------- reading a thing's look from words
GP.norm = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); };
GP.MATW = [[/^обсидиан/, 'obsidian'], [/^(хрустал|кристал|стекл)/, 'crystal'], [/^(золот|позолоч|злат)/, 'gold'], [/^(серебр|посеребр|мифрил)/, 'silver'],
  [/^(бронз|латун)/, 'bronze'], [/^(медн|медь$|меди$)/, 'copper'], [/^(воронен|черненн)/, 'black'], [/^(стал|желез|чугун|метал)/, 'steel'],
  [/^чешу/, 'scale'], [/^(хитин|панцир)/, 'chitin'], [/^череп/, 'skull'], [/^(кост|ребер|ребр|позвон)/, 'bone'], [/^(зуб|клык)/, 'teeth'], [/^(рог|рож)/, 'horn'],
  [/^(мех|пушн|волчь|медвеж|лисий|лисьего|лисьей)/, 'fur'], [/^шкур/, 'hide'], [/^(кож|сыромят)/, 'leather'],
  [/^(дерев|дуб|ясен|берез|сосн|доск|липов)/, 'wood'], [/^(камен|гранит|базальт)/, 'stone'], [/^(перь|перо$|перн|оперен)/, 'feather'],
  [/^(ткан|холст|шерст|льн|лен$|шелк|сукн|бархат|парч|войлок|фетр)/, 'cloth'], [/^(волос|грив)/, 'hair'], [/^(тен[иь]|тенев|мрак|тьм)/, 'shadow'], [/^(пепел|пепл)/, 'ash']];
GP.COLW = [[/^(черн|угольн|смолян|вороно|агатов)/, 'black'], [/^(бел|снежн|молочн|бледн|сед(ой|ая|ое|ых)$)/, 'white'],
  [/^(красн|ал(ый|ая|ое|ого|ой|ым|ую|ыми)$|багр|кроваво|киноварн|рубинов|червлен)/, 'red'], [/^(бордов|винн)/, 'wine'], [/^(син|лазур|сапфиров|индиго)/, 'blue'],
  [/^голуб/, 'sky'], [/^(зелен|изумрудн|малахит|травян)/, 'green'], [/^(желт|янтарн|лимонн)/, 'yellow'], [/^(оранж|рыж|огненн)/, 'orange'],
  [/^(фиолет|лилов|пурпур|аметистов)/, 'violet'], [/^(сер(ый|ая|ое|ого|ой|ую|ым|ых|ыми)$|пепельн|дымчат)/, 'grey'], [/^(бур(ый|ая|ое|ого|ой|ую|ым|ых)$|коричн|каштан)/, 'brown'], [/^ржав/, 'rust']];
GP.COLHEX = { black: '#1c1a22', white: '#d8d4cc', red: '#8e1c1c', wine: '#5a1a26', blue: '#26387a', sky: '#5a80aa', green: '#285a30', yellow: '#a8882a', orange: '#a85a22', violet: '#4c2a70', grey: '#6a6a70', brown: '#4e3424', rust: '#7a3a1e' };
GP.EXW = [[/^(рогат|рога$|рогам|рогов|рожк|рог$)/, 'horns'], [/^(шип|игл|колюч|острия|острием)/, 'spikes'], [/^череп/, 'skulls'], [/^(зуб|клык)/, 'teeth'],
  [/^(мех|оторочк)/, 'fur'], [/^(перь|перо$|пером$|перышк|перьям|плюмаж|султан)/, 'plume'], [/^(гребен|гребн|ирокез)/, 'crest'], [/^крыл/, 'wings'],
  [/^(рубин|сапфир|изумруд|алмаз|бриллиант|самоцвет|гранат|аметист|опал|топаз|жемчуг|драгоцен|камн|камень)/, 'gem'], [/^(рун|сигил|письмен|глиф)/, 'runes'],
  [/^цеп/, 'chains'], [/^(кровь|крови|кровью|окровав|кровав)/, 'blood'], [/^(глаз|око$|оком$|очи$)/, 'eye'], [/^солн/, 'sun'], [/^(лун|полумесяц)/, 'moon'], [/^крест/, 'cross'],
  [/^(огн|огон|пламен)/, 'flame'], [/^звезд/, 'star'], [/^молни/, 'bolt'], [/^(кост|костям|костей)/, 'bones'], [/^(ребер|ребр)/, 'ribs'], [/^(волос|кос[аыуе]?$|грив)/, 'hair'],
  [/^забрал/, 'visor'], [/^наносник/, 'nasal'], [/^(маск|личин|полумаск)/, 'mask'], [/^(закрыт|глух)/, 'closed'], [/^(широкопол|пол[яе]$|полями|шляп)/, 'brim'],
  [/^(корон|венец|венц|диадем|тиар)/, 'crown'], [/^(капюшон|клобук)/, 'hood'], [/^(бармиц|койф|кольчужн)/, 'coif'], [/^(клюв|чумн)/, 'beak'], [/^(табард|котт|сюрко|накидк)/, 'tabard'],
  [/^(конич|остроконеч|шишак)/, 'cone'], [/^(шапк|шапочк|колпак|берет|чепец|подшлемник)/, 'cap'], [/^(сомкнут|закрытыми|безлик|сектант|культист)/, 'shut']];
GP.ITEMW = /^(шлем|каск|шапк|шляп|капюшон|маск|плащ|накидк|доспех|лат[ыа]|кирас|кольчуг|брон|панцир|щит|меч|клинок|топор|секир|булав|молот|копь|лук$|арбалет|посох|кинжал|нож|амулет|оберег|ожерель|подвеск|медальон|кулон|корон|венец|рубах|куртк|жилет|наплеч|наруч)/;
GP.TRIMW = /^(отделк|кайм|оковк|окантовк|накладк|кант|узор|оправ|обод|кромк)/;
GP.of = function (L, w) { for (var i = 0; i < L.length; i++) if (L[i][0].test(w)) return L[i][1]; return ''; };
// → { base, baseCol, cover, coverCol, trim, col, ex: { key: { mat, col } }, txt }
GP.read = function (txt) {
  var s = GP.norm(txt), w = s.split(/[^а-яa-z0-9]+/).filter(Boolean), r = { base: '', baseCol: '', cover: '', coverCol: '', trim: '', col: '', ex: {}, txt: s };
  var used = {}, mat = function (x) { return GP.of(GP.MATW, x); }, col = function (x) { return GP.of(GP.COLW, x); }, ex = function (x) { return GP.of(GP.EXW, x); };
  // look ahead from i for a material within n words; colours on the way are returned too
  var ahead = function (i, n) { var cl = ''; for (var j = i + 1; j < Math.min(w.length, i + 1 + n); j++) { var m = mat(w[j]) || (/^голов/.test(w[j]) ? 'skull' : ''); if (m) { used[j] = 1; var m2 = j + 1 < w.length ? mat(w[j + 1]) || (/^голов/.test(w[j + 1]) ? 'skull' : '') : ''; if (m2 && /(ых|их|ей|ой|ого|его|ую|юю|ым|им|ий|ый|ья|ье|ьи|ьего|ьей|ьих)$/.test(w[j])) { used[j + 1] = 1; return { m: m2, c: cl, j: j + 1, adj: m }; } return { m: m, c: cl, j: j }; } var c0 = col(w[j]); if (c0) { cl = c0; used[j] = 1; } } return null; };
  var withCtx = false, adjBase = false, SHAPEX = { mask: 1, crown: 1, hood: 1, coif: 1, cap: 1, brim: 1, closed: 1, visor: 1, cone: 1, nasal: 1, shut: 1, beak: 1 }, DUAL = { bones: 1, skulls: 1, teeth: 1, fur: 1, plume: 1, hair: 1 }, SOFTX = { bone: 1, fur: 1, skull: 1, teeth: 1, horn: 1, feather: 1, hair: 1 };
  for (var i = 0; i < w.length; i++) {
    var x = w[i];
    if (used[i]) { if (GP.ITEMW.test(x)) withCtx = false; continue; }
    if (x === 'из' || x === 'изо') { var h = ahead(i, 3); if (h && (!r.base || adjBase)) { r.base = h.m; r.baseCol = h.c || r.baseCol; adjBase = false; } withCtx = false; continue; }
    if (x === 'с' || x === 'со') { withCtx = true; continue; }
    if (GP.ITEMW.test(x)) withCtx = false;
    if (/^(обтян|обшит|покрыт|оберну|облицов|затянут|оплет)/.test(x)) { var h2 = ahead(i, 3); if (h2) { r.cover = h2.m; r.coverCol = h2.c; } else if (i > 0 && mat(w[i - 1])) { r.cover = mat(w[i - 1]); used[i - 1] = 1; } continue; }
    if (/^(окова|окован|отделан|инкруст|украш|окантов)/.test(x)) { var h3 = ahead(i, 3); if (h3 && !r.trim) r.trim = h3.m; continue; }
    if (/^позолоч/.test(x)) { if (!r.cover) r.cover = 'gold'; else r.trim = 'gold'; used[i] = 1; continue; }
    if (/^посеребр/.test(x)) { if (!r.cover) r.cover = 'silver'; else r.trim = 'silver'; used[i] = 1; continue; }
    if (GP.TRIMW.test(x)) { if (i > 0 && mat(w[i - 1])) { r.trim = r.trim || mat(w[i - 1]); used[i - 1] = 1; } continue; }
    var e = ex(x), m0 = mat(x);
    if (e && m0 && DUAL[e] && !withCtx) e = ''; // an adjective of a material: «костяной», «меховой», «из перьев»
    if (e && !SHAPEX[e]) {
      // an extra: its material / colour is the adjective just before it («золотыми рогами», «белым мехом»)
      var o = r.ex[e] || {}; for (var k = i - 1; k >= Math.max(0, i - 2); k--) { if (w[k] === 'с' || w[k] === 'со' || w[k] === 'и') break; if (used[k]) continue; var pm = mat(w[k]), pc = col(w[k]); if (pm && !o.mat) { o.mat = pm; used[k] = 1; } if (pc && !o.col) { o.col = pc; used[k] = 1; } }
      if (e === 'gem' && !o.col) o.col = /^сапфир/.test(x) ? 'blue' : /^изумруд/.test(x) ? 'green' : /^аметист/.test(x) ? 'violet' : /^(топаз|янтар)/.test(x) ? 'yellow' : /^(алмаз|бриллиант|жемчуг)/.test(x) ? 'white' : /^опал/.test(x) ? 'sky' : /^гранат/.test(x) ? 'wine' : /^рубин/.test(x) ? 'red' : '';
      r.ex[e] = o; used[i] = 1; continue;
    } else if (e) r.ex[e] = r.ex[e] || {};
    if (m0) {
      var nx = i + 1 < w.length ? w[i + 1] : '', nextEx = nx && !used[i + 1] && ((ex(nx) && !SHAPEX[ex(nx)]) || GP.TRIMW.test(nx));
      if (nextEx) continue; // left for the noun after it
      if (withCtx) { if (!SOFTX[m0] && !r.trim) r.trim = m0; }
      else if (!r.base) { r.base = m0; adjBase = true; var pc0 = i > 0 && !used[i - 1] ? col(w[i - 1]) : ''; if (pc0) { r.baseCol = pc0; used[i - 1] = 1; } }
      used[i] = 1;
    }
  }
  for (var q = 0; q < w.length; q++) { if (used[q]) continue; var c1 = col(w[q]); if (c1 && !r.col) r.col = c1; }
  if (!r.col && r.baseCol && !r.cover) r.col = r.baseCol;
  // what a word as a material also means as a shape
  if (r.base === 'skull') r.ex.skullhelm = {}; if (r.base === 'teeth') { r.base = 'bone'; r.ex.teeth = r.ex.teeth || {}; } if (r.base === 'horn') r.ex.hornmat = {};
  return r;
};
// a thing's own text: the name the player or the master gave it, its description, what it was made of
GP.text = function (it) { var d = I[it.id] || {}; return [it.mname || d.name || '', it.desc || ''].join(' . '); };
// a thing's look: its words first, then what it was made of (the first material that is not the cover)
GP.readIt = function (it, own) {
  var R = GP.read(own ? '' : GP.text(it)), mats = it.cr && it.cr.mats || [];
  if (!own && !R.base && mats.length) { var M = GP.read(mats.join(' . ')), ws = GP.norm(mats.join(' ')).split(/[^а-яa-z0-9]+/); for (var i = 0; i < ws.length && !R.base; i++) { var m = GP.of(GP.MATW, ws[i]) || (/^голов/.test(ws[i]) ? 'skull' : ''); if (m && m !== R.cover) R.base = m === 'teeth' ? 'bone' : m; } if (R.base === 'skull') R.ex.skullhelm = {}; void M; }
  return R;
};
GP.hash = function (s) { s = String(s || ''); var h = 7; for (var i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };

// ---------------------------------------------------------------- materials: a colour ramp and a fine texture
GP.MAT = { steel: ['#8e9098', 0.3, 0.62, 'metal'], black: ['#3a3a44', 0.3, 0.5, 'metal'], bronze: ['#a0703a', 0.75, 0.55, 'metal'], copper: ['#a85a3a', 0.75, 0.5, 'metal'],
  gold: ['#c9a040', 0.82, 0.6, 'metal'], silver: ['#c4c8d2', 0.22, 0.72, 'metal'], leather: ['#6e4733', 0.75, 0.48, 'leather'], dleather: ['#3e2e26', 0.55, 0.42, 'leather'],
  pale: ['#b49884', 0.5, 0.45, 'leather'], hide: ['#7a5a3a', 0.6, 0.45, 'hide'], fur: ['#7a6a56', 0.45, 0.5, 'fur'], bone: ['#d4c8ae', 0.35, 0.55, 'bone'], skull: ['#d4c8ae', 0.35, 0.55, 'bone'],
  horn: ['#5a4a3a', 0.45, 0.5, 'bone'], wood: ['#7a5530', 0.7, 0.45, 'wood'], cloth: ['#4a4050', 0.6, 0.48, 'cloth'], scale: ['#4a6a4a', 0.7, 0.55, 'scale'], chitin: ['#2e2a22', 0.6, 0.6, 'chitin'],
  stone: ['#77746c', 0.15, 0.45, 'stone'], obsidian: ['#1e1a26', 0.5, 0.75, 'glass'], crystal: ['#8fb4cc', 0.6, 0.72, 'glass'], feather: ['#26242c', 0.4, 0.5, 'feather'],
  hair: ['#3a2a20', 0.6, 0.45, 'fur'], shadow: ['#1a1620', 0.5, 0.42, 'cloth'], ash: ['#5a5650', 0.2, 0.45, 'cloth'], teeth: ['#d8d0bc', 0.3, 0.6, 'bone'] };
GP.TINT = { metal: 0.55, leather: 0.7, hide: 0.6, fur: 0.65, bone: 0.4, wood: 0.5, cloth: 1, scale: 0.85, chitin: 0.6, stone: 0.4, glass: 0.7, feather: 0.85 };
GP.ASCOL = { ash: 'grey', shadow: 'black', cloth: '', hair: '', feather: '' };
GP.hardK = function (k, col, def) { if (k && GP.ASCOL.hasOwnProperty(k) || GP.soft(k)) return { k: def, col: col || GP.ASCOL[k] || '' }; return { k: k || def, col: col }; };
GP.metal = function (k) { return !!GP.MAT[k] && GP.MAT[k][3] === 'metal'; };
GP.soft = function (k) { var t = GP.MAT[k] && GP.MAT[k][3]; return t === 'leather' || t === 'cloth' || t === 'fur' || t === 'hide' || t === 'feather'; };
// m = { k, R, t (texture kind), tex(x,y), d } — colour word tints it; a hex colour overrides
GP.mat = function (k, colw, hex) {
  var M = GP.MAT[k] || GP.MAT.steel, base = hex || M[0], t = M[3], cw = GP.COLHEX[colw];
  if (cw && !hex) { if (k === 'steel' && colw === 'black') { M = GP.MAT.black; base = M[0]; } else base = G.AP.mix(base, cw, GP.TINT[t] || 0.6); }
  var R = G.PX.ramp(base, M[1], 7, M[2]), hs = function (x, y) { var h = Math.imul(x * 73856093 ^ y * 19349663, 0x5bd1e995); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
  var tex = ({
    metal: function () { return 0; },
    leather: function (x, y) { return (hs(x * 3 + y, 31) - 0.5) * 0.6 + ((x * 5 + y * 3) % 11 === 0 ? -0.45 : 0); },
    hide: function (x, y) { return (hs(x >> 2, y >> 2) - 0.5) * 1.3 + (hs(x, y) - 0.5) * 0.5; },
    fur: function (x, y) { return (hs(x, 41) - 0.5) * 1.4 + (((x + (y >> 1)) % 3) === 0 ? -0.9 : 0.25); },
    bone: function (x, y) { return (y % 5 === 0 ? -1 : y % 5 === 1 ? 0.5 : 0) + (hs(x, y) < 0.05 ? -1 : 0); },
    wood: function (x, y) { return (x % 5 === 0 ? -1.1 : 0) + Math.sin(y * 0.9 + x * 2.1) * 0.25; },
    cloth: function (x, y) { return Math.sin((x + Math.sin(y * 0.15) * 2) * 0.7) * 0.3; },
    scale: function (x, y) { var row = Math.floor(y / 3), u = (x + (row & 1) * 2) % 4, yy = y % 3; return (yy === 2 ? -1.1 : 0) + (u === 3 ? -0.5 : 0) + (yy === 0 && u === 1 ? 0.7 : 0); },
    chitin: function (x, y) { return y % 6 === 0 ? -1.3 : y % 6 === 1 ? 1 : 0; },
    stone: function (x, y) { return (hs(x, y * 7) - 0.5) + (hs((x >> 2) + (y >> 2) * 31, 5) < 0.15 ? -1 : 0); },
    glass: function (x, y) { return ((x + y) % 7 === 0 ? 1.4 : 0) + ((x - y + 99) % 9 === 0 ? -0.8 : 0); },
    feather: function (x, y) { var row = y >> 2, u = (x + (row & 1) * 2) % 4; return (u === 0 ? -0.8 : 0) + (y % 4 === 3 ? -0.6 : y % 4 === 0 ? 0.4 : 0); }
  })[t];
  return { k: k, R: R, t: t, tex: tex, d: t === 'metal' || t === 'glass' ? 0.3 : 0.4, metal: t === 'metal', hs: hs };
};
GP.paint = function (K, m, x, y, v) { K.P(x, y, K.L(m.R, v + m.tex(x, y), x, y, m.d)); };
// pick: crafted from human remains → pale leather; the colour word; or the default
GP.pick = function (R, def, it, skip) {
  var k = R.base; if (skip && skip.indexOf(k) >= 0) k = ''; k = k || def; if (k === 'leather' && it && it.cr && it.cr.human) k = 'pale';
  return k;
};

// ---------------------------------------------------------------- what is worn, part by part
GP.worn = function (c) {
  var out = {}; (c && c.inv || []).forEach(function (it) {
    if (!it || !it.eq) return; var d = I[it.id]; if (!d) return;
    if (d.kind === 'armor' && !out.armor) out.armor = it; else if (d.kind === 'shield' && !out.shield) out.shield = it;
    else if (d.kind === 'weapon') { if (it.slot === 'off') { if (!out.off) out.off = it; } else if (!out.weapon) out.weapon = it; }
    else if (d.slot === 'head' && !out.head) out.head = it; else if (d.slot === 'face' && !out.face) out.face = it; else if (d.slot === 'cloak' && !out.cloak) out.cloak = it; else if (d.slot === 'neck' && !out.neck) out.neck = it;
  });
  return out;
};
GP.sig = function (c) {
  if (!c || c.outfit) return 0; var V = GP.vis(), W = GP.worn(c), s = [];
  ['armor', 'head', 'face', 'cloak', 'shield', 'weapon', 'off', 'neck'].forEach(function (p) { var it = W[p]; if (!it || !V[p === 'off' ? 'weapon' : p]) return; s.push(p + ':' + it.id + ':' + (it.bonus | 0) + ':' + GP.hash(GP.text(it))); });
  if (W.weapon && /bow/.test(W.weapon.id) && (c.inv || []).some(function (x) { return x.id === 'arrows'; })) s.push('q');
  return s.join('|');
};

// ---- armour
GP.STYLE = { padded: 'padded', leather: 'leather', studded: 'studded', hide: 'hide', chain_shirt: 'chain_shirt', chain_mail: 'chain_mail', ring_mail: 'ring', scale_mail: 'scale',
  breastplate: 'breast', half_plate: 'half', splint: 'splint', plate: 'plate', plus1_leather: 'leather', plus1_chain_shirt: 'chain_shirt', plus2_breastplate: 'breast' };
GP.SDEF = { padded: ['cloth', 'crew', 0, 'cloth'], leather: ['leather', 'v', 0, 'leather'], studded: ['leather', 'v', 0, 'leather'], hide: ['hide', 'v', 0, 'leather'],
  chain_shirt: ['steel', 'crew', 0, 'chain'], chain_mail: ['steel', 'high', 0, 'chain'], ring: ['steel', 'crew', 0, 'chain'], scale: ['steel', 'crew', 0.5, 'chain'],
  breast: ['steel', 'crew', 0.5, 'plate'], half: ['steel', 'gorget', 1.5, 'plate'], splint: ['steel', 'gorget', 1.5, 'plate'], plate: ['steel', 'gorget', 2, 'plate'] };
GP.SRU = { padded: 'стёганый доспех', leather: 'кожаный доспех', studded: 'проклёпанная кожа', hide: 'шкурный доспех с меховой накидкой', chain_shirt: 'кольчужная рубаха', chain_mail: 'кольчуга с капюшоном', ring: 'колечный доспех', scale: 'чешуйчатый доспех', breast: 'кираса', half: 'полулаты с наплечниками', splint: 'наборный доспех', plate: 'латы' };
GP.styleOf = function (id) { if (GP.STYLE[id]) return GP.STYLE[id]; id = String(id); return /half/.test(id) ? 'half' : /plate/.test(id) ? 'plate' : /breast/.test(id) ? 'breast' : /splint/.test(id) ? 'splint' : /scale/.test(id) ? 'scale' : /ring/.test(id) ? 'ring' : /chain_mail/.test(id) ? 'chain_mail' : /chain/.test(id) ? 'chain_shirt' : /studded/.test(id) ? 'studded' : /hide/.test(id) ? 'hide' : /padded/.test(id) ? 'padded' : 'leather'; };
GP.magicCol = function (it) { var r = it && (it.rarity || (I[it.id] || {}).rarity || (it.bonus ? G.R.BONUS_RARITY[it.bonus] : '')); return r && r !== 'common' && G.R.RARITY[r] ? G.R.RARITY[r].col : ''; };
GP.armorSpec = function (it) {
  var st = GP.styleOf(it.id), D = GP.SDEF[st], own = !it.mname && !it.cr && !it.desc, R = GP.readIt(it, own), soft = st === 'padded' || st === 'leather' || st === 'studded' || st === 'hide';
  var k = GP.pick(R, D[0], it, soft ? ['steel', 'black', 'gold', 'silver', 'bronze', 'copper'] : null), col = R.col, hex = '';
  if (!soft) { var hk = GP.hardK(k, col, 'steel'); k = hk.k; col = hk.col; }
  if (st === 'padded' && !R.base && !col) hex = '#8a7a5a';
  var b = { it: it, style: st, R: R, neckT: D[1], sw: D[2], mat: D[3], k: k, col: col, ex: R.ex, trim: R.trim, glint: GP.magicCol(it), emblem: '' };
  if (it.id === 'plus1_leather') { b.k = 'leather'; hex = '#1e1828'; b.glint = '#7a4ac8'; }
  if (it.id === 'plus1_chain_shirt') { b.ex.tabard = b.ex.tabard || { col: 'blue' }; b.emblem = 'gate'; }
  if (it.id === 'plus2_breastplate') { b.trim = b.trim || 'gold'; b.emblem = 'sun'; b.polish = 1; }
  ['sun', 'cross', 'eye', 'moon', 'flame', 'star', 'bolt'].forEach(function (e) { if (!b.emblem && R.ex[e]) b.emblem = e; }); if (!b.emblem && R.ex.skulls && !/half|plate|splint/.test(st)) b.emblem = 'skull';
  b.m1 = GP.mat(b.k, b.col, hex);
  b.m2 = GP.mat(st === 'splint' ? 'dleather' : st === 'ring' ? 'leather' : st === 'studded' ? 'steel' : st === 'hide' ? 'fur' : 'leather', st === 'hide' && R.ex.fur ? R.ex.fur.col : '');
  if (st === 'studded' && R.trim) b.m2 = GP.mat(R.trim);
  if (st === 'hide' && R.ex.fur && R.ex.fur.mat) b.m2 = GP.mat(R.ex.fur.mat === 'fur' ? 'fur' : R.ex.fur.mat);
  b.mt = R.trim ? GP.mat(R.trim) : null;
  b.covers = st !== 'leather' && st !== 'studded' && st !== 'breast'; // sleeves of mail / quilt / scales over the arms
  return b;
};
// ---- helmets and hats
GP.HDEF = { leather_cap: ['cap', 'leather'], wool_cap: ['wool', 'cloth', '#5a4a3a'], wide_hat: ['hat', 'cloth', '#3a2e26'], hood_cowl: ['hood', 'cloth', '#3a3436'], iron_helm: ['nasal', 'steel'], kettle_hat: ['kettle', 'steel'],
  mail_coif: ['coif', 'steel'], horned_helm: ['open', 'steel'], great_helm: ['great', 'steel'], cr_helm: ['open', 'steel'] };
GP.HRU = { cap: 'кожаная шапка-шлем', wool: 'шерстяная шапка', hat: 'широкополая шляпа', hood: 'капюшон', nasal: 'конический шлем с наносником', open: 'шлем с нащёчниками', kettle: 'шапель с полями', coif: 'кольчужный капюшон', great: 'глухой шлем с прорезью для глаз', skull: 'шлем-череп', crown: 'корона' };
GP.headSpec = function (it) {
  var D = GP.HDEF[it.id] || ['open', 'steel'], R = GP.readIt(it), e = R.ex, shape = D[0], own = !it.mname && !it.cr;
  if (!own || it.id === 'cr_helm') {
    if (e.skullhelm || (R.base === 'bone' && e.skulls)) shape = 'skull'; else if (e.crown) shape = 'crown'; else if (e.closed || e.visor) shape = 'great';
    else if (e.coif && (e.hood || /кольчуж/.test(R.txt))) shape = 'coif'; else if (e.hood) shape = 'hood'; else if (e.brim) shape = GP.metal(R.base) ? 'kettle' : 'hat';
    else if (e.cone || e.nasal) shape = 'nasal'; else if (e.cap) shape = /шерст|вяз/.test(R.txt) ? 'wool' : 'cap'; else if (GP.soft(R.base) && !R.cover) shape = R.base === 'cloth' ? 'wool' : 'cap';
  }
  var sk = R.base || D[1]; if (shape === 'crown' && !R.base) sk = 'gold'; if (shape === 'skull') sk = R.base === 'skull' || !R.base ? 'skull' : R.base;
  sk = GP.pick({ base: sk }, D[1], it); if (it.id === 'horned_helm' && !e.horns) e.horns = {};
  var surf = R.cover || sk, h = { it: it, shape: shape, R: R, ex: e, sk: sk, surf: surf, glint: GP.magicCol(it) };
  h.ms = GP.mat(surf, R.cover ? (R.coverCol || R.col) : R.col, !R.cover && !R.col && surf === D[1] && D[2] ? D[2] : ''); h.mf = GP.mat(R.cover ? sk : (GP.metal(sk) || shape === 'skull' ? sk : (R.trim || 'steel')), R.cover ? R.baseCol : R.col);
  h.mt = R.trim ? GP.mat(R.trim) : h.mf; h.covered = !!R.cover && R.cover !== sk;
  return h;
};
// ---- masks
GP.faceSpec = function (it) {
  var R = GP.readIt(it), e = R.ex, kind = it.id === 'herb_mask' || e.beak ? 'beak' : it.id === 'cult_mask' || e.shut ? 'shut' : e.skullhelm || e.skulls || R.base === 'skull' ? 'skull' : 'plain';
  var k = R.base || (kind === 'beak' ? 'dleather' : kind === 'shut' ? 'bone' : kind === 'skull' ? 'skull' : 'leather'); k = GP.pick({ base: k }, 'leather', it);
  return { it: it, kind: kind, R: R, ex: e, half: /полумаск|половин/.test(R.txt), m: GP.mat(k, R.col, kind === 'shut' && !R.base && !R.col ? '#cfc8b8' : ''), mt: GP.mat(R.trim || (kind === 'beak' ? 'bronze' : 'steel')) };
};
// ---- cloaks
GP.CDEF = { cloak_prot: ['cloth', '#3a4458', 'silver', 'eye'], cloak_shadow: ['shadow', '', 'black', ''], cloak_ash: ['ash', '', 'bronze', ''], dark_cloak: ['cloth', '#1e1c22', 'steel', ''], travel_cloak: ['cloth', '#4a3a2a', 'bronze', ''], cr_cloak: ['cloth', '#3a3030', 'bronze', ''] };
GP.cloakSpec = function (it) {
  var D = GP.CDEF[it.id] || ['cloth', '#3a3030', 'bronze', ''], R = GP.readIt(it), own = !it.mname && !it.cr, k = own ? D[0] : GP.pick(R, D[0], it, ['steel', 'black', 'scale', 'chitin', 'stone', 'crystal', 'obsidian']);
  var hex = !own && (R.base || R.col) ? '' : D[1]; if (k !== 'cloth') hex = own ? D[1] : '';
  return { it: it, id: it.id, R: R, ex: R.ex, k: k, m: GP.mat(k, R.col, hex), mc: GP.mat(R.trim || D[2]), clasp: D[3] || (R.ex.skulls ? 'skull' : R.ex.eye ? 'eye' : ''), hood: it.id === 'dark_cloak' || !!R.ex.hood, trim: R.trim ? GP.mat(R.trim) : null };
};
// ---- shields
GP.shieldSpec = function (it) {
  var R = GP.readIt(it), round = it.id === 'wood_shield' || /кругл|баклер|тарч/.test(R.txt), own = !it.mname && !it.cr;
  var k = GP.pick(R, it.id === 'wood_shield' ? 'wood' : 'wood', it), field = '', emb = '';
  if (it.id === 'shield' && own) field = '#5a1e1e'; if (it.id === 'plus1_shield') { field = '#1a181c'; emb = 'hound'; } if (it.id === 'plus2_shield') { k = 'gold'; emb = 'sun'; }
  ['sun', 'cross', 'eye', 'moon', 'flame', 'star', 'bolt'].forEach(function (e) { if (!emb && R.ex[e]) emb = e; }); if (!emb && (R.ex.skulls || R.base === 'skull')) emb = 'skull'; if (!emb && R.ex.horns) emb = 'horns';
  if (R.col && !GP.metal(k)) field = GP.COLHEX[R.col]; if (k !== 'wood' && !R.col) field = '';
  return { it: it, R: R, ex: R.ex, round: round, k: k, m: field ? GP.mat('cloth', '', field) : GP.mat(k, R.col), mw: GP.mat(k === 'wood' || field ? 'wood' : k), rim: GP.mat(R.trim || (k === 'gold' ? 'gold' : k === 'bone' || k === 'skull' ? 'bone' : 'steel')), emb: emb, painted: !!field, glint: GP.magicCol(it) };
};
// ---- weapons
GP.WTYPE = { dagger: 'dagger', silver_dagger: 'dagger', plus1_dagger: 'dagger', ritual_knife: 'dagger', unholy_knife: 'dagger', shortsword: 'sword', longsword: 'sword', plus1_sword: 'sword', plus2_sword: 'sword', plus3_sword: 'sword', dawn_blade: 'sword',
  greatsword: 'great', rapier: 'rapier', scimitar: 'scimitar', handaxe: 'axe', battleaxe: 'axe', greataxe: 'greataxe', mace: 'mace', plus1_mace: 'mace', morningstar: 'star', flail: 'flail', warhammer: 'hammer',
  light_hammer: 'lhammer', maul: 'maul', war_pick: 'pick', club: 'club', greatclub: 'gclub', quarterstaff: 'staff', spear: 'spear', javelin: 'spear', trident: 'trident', glaive: 'glaive', halberd: 'halberd',
  shortbow: 'bow', longbow: 'bow', plus1_bow: 'bow', plus2_longbow: 'bow', light_crossbow: 'xbow', heavy_crossbow: 'xbow', hand_crossbow: 'hxbow', whip: 'whip', sling: 'sling', dart: 'dart', sickle: 'sickle' };
GP.WRU = { dagger: 'кинжал на перевязи', sword: 'меч за спиной', great: 'двуручный меч за спиной', rapier: 'рапира за спиной', scimitar: 'скимитар за спиной', axe: 'топор за спиной', greataxe: 'секира за спиной', mace: 'булава за спиной', star: 'моргенштерн за спиной', flail: 'цеп за спиной', hammer: 'боевой молот за спиной', lhammer: 'молот за спиной', maul: 'кувалда за спиной', pick: 'кирка за спиной', club: 'дубина за спиной', gclub: 'палица за спиной', staff: 'посох в руке', spear: 'копьё в руке', trident: 'трезубец в руке', glaive: 'глефа в руке', halberd: 'алебарда в руке', bow: 'лук за спиной', xbow: 'арбалет за спиной', hxbow: 'ручной арбалет за спиной', whip: 'кнут на поясе', sling: 'праща на поясе', dart: 'дротики', sickle: 'серп за спиной' };
GP.weaponSpec = function (it) {
  var R = GP.readIt(it), t = GP.WTYPE[it.id] || (/bow/.test(it.id) ? 'bow' : /axe/.test(it.id) ? 'axe' : /mace|hammer/.test(it.id) ? 'mace' : /dagger|knife/.test(it.id) ? 'dagger' : 'sword');
  var wood = ['staff', 'club', 'gclub', 'bow'].indexOf(t) >= 0, hk = GP.hardK(R.base, R.col, wood ? 'wood' : 'steel'), k = hk.k; R.col = hk.col;
  if (it.id === 'silver_dagger') k = 'silver'; if (it.id === 'unholy_knife') k = 'black'; if (it.id === 'dawn_blade') k = 'gold';
  var glow = it.id === 'dawn_blade' ? '#ffe08a' : it.id === 'unholy_knife' ? '#c8182a' : R.ex.flame ? '#ff7a2a' : R.ex.runes ? '#7ac8ff' : '', grip = R.cover || 'leather';
  return { it: it, t: t, R: R, ex: R.ex, k: k, mb: GP.mat(k, R.col), mh: GP.mat(wood && k !== 'wood' ? k : 'wood'), mg: GP.mat(grip === 'gold' || grip === 'silver' ? grip : grip, R.cover ? R.coverCol : ''), mt: GP.mat(R.trim || (k === 'gold' ? 'gold' : k === 'bone' || k === 'skull' ? 'bone' : 'steel')), glow: glow, glint: GP.magicCol(it) };
};
// ---- neck
GP.neckSpec = function (it) {
  var R = GP.readIt(it), e = R.ex, id = it.id, kind = id === 'amulet_health' ? 'gem' : id === 'amulet_heal' ? 'box' : id === 'amulet_plague' ? 'herbs' : '';
  if (!kind) kind = e.teeth || R.base === 'bone' && /зуб|клык/.test(R.txt) ? 'teeth' : e.skulls || R.base === 'skull' || e.skullhelm ? 'skull' : e.eye ? 'eye' : e.sun ? 'sun' : e.moon ? 'moon' : e.cross ? 'cross' : e.star ? 'star' : e.gem ? 'gem' : e.plume || R.base === 'feather' ? 'feather' : /сердц/.test(R.txt) ? 'heart' : /монет/.test(R.txt) ? 'coin' : e.hair || R.base === 'hair' ? 'braid' : R.base === 'bone' || R.base === 'horn' ? 'fang' : 'disk';
  var k = R.base || (id === 'amulet_health' ? 'gold' : id === 'amulet_heal' ? 'silver' : 'steel'), chain = GP.metal(R.trim || k) && kind !== 'herbs' && kind !== 'teeth' && kind !== 'fang' && kind !== 'braid';
  var gc = e.gem && e.gem.col ? GP.COLHEX[e.gem.col] : /сапфир/.test(R.txt) ? '#2a4aa8' : /изумруд/.test(R.txt) ? '#2a8a4a' : /аметист/.test(R.txt) ? '#7a3ab0' : '#b01c2a';
  return { it: it, kind: kind, R: R, m: GP.mat(k, R.col), mc: GP.mat(R.trim || (chain ? k : 'dleather')), chain: chain, gem: gc };
};
GP.spec = function (c) {
  var W = GP.worn(c), S = {};
  try {
    if (W.armor) S.armor = GP.armorSpec(W.armor); if (W.head) S.head = GP.headSpec(W.head); if (W.face) S.face = GP.faceSpec(W.face); if (W.cloak) S.cloak = GP.cloakSpec(W.cloak);
    if (W.shield) S.shield = GP.shieldSpec(W.shield); if (W.weapon) S.weapon = GP.weaponSpec(W.weapon); if (W.off) S.off = GP.weaponSpec(W.off);
    if (W.neck) { if (W.neck.id === 'crown_sun') S.crown = { it: W.neck, m: GP.mat('gold'), sun: 1 }; else S.neck = GP.neckSpec(W.neck); }
  } catch (e) { return S; }
  S.quiver = !!(S.weapon && S.weapon.t === 'bow' && (c.inv || []).some(function (x) { return x.id === 'arrows' && x.qty > 0; }));
  return S;
};
GP.forPaint = function (c, a, dr) {
  if (!c || c.outfit) return null; var V = GP.vis(), S = GP.spec(c), o = {};
  if (S.armor && V.armor && a.armorVis !== 'hide') o.body = S.armor;
  if (S.head && V.head) o.head = S.head; if (S.face && V.face) o.face = S.face; if (S.cloak && V.cloak) o.cloak = S.cloak; if (S.shield && V.shield) o.shield = S.shield;
  if (V.weapon) { if (S.weapon) o.weapon = S.weapon; if (S.off) o.off = S.off; o.quiver = S.quiver; } if (S.neck && V.neck) o.neck = S.neck; if (S.crown && V.neck && !o.head) o.crown = S.crown;
  if (!o.body && !o.head && !o.face && !o.cloak && !o.shield && !o.weapon && !o.off && !o.neck && !o.crown) return null;
  o.armsCovered = !!(o.cloak || (o.body && o.body.covers));
  return o;
};

// ---------------------------------------------------------------- small pixel glyphs (emblems): x = light, o = dark
GP.GLY = { sun: ['...x...', '.x.x.x.', '..xxx..', 'xxxxxxx', '..xxx..', '.x.x.x.', '...x...'], cross: ['..x..', '..x..', 'xxxxx', '..x..', '..x..', '..x..'], eye: ['.xxx.', 'xxoxx', '.xxx.'],
  moon: ['.xx', 'x..', 'x..', 'x..', '.xx'], flame: ['..x..', '.xx..', '.xxx.', 'xxoxx', 'xooox', '.xxx.'], star: ['..x..', '..x..', 'xxxxx', '.xxx.', '.x.x.'], skull: ['.xxx.', 'xxxxx', 'xoxox', 'xxxxx', '.x.x.'],
  gate: ['x.x.x', 'xxxxx', 'xx.xx', 'x...x', 'x...x'], hound: ['x...x', 'xx.xx', 'xxxxx', 'xoxox', '.xxx.', '..x..'], bolt: ['..xx', '.xx.', 'xxxx', '.xx.', 'xx..'], horns: ['x...x', 'x...x', '.x.x.', '..x..'] };
GP.glyph = function (K, g, cx, cy, light, dark) { var A = GP.GLY[g]; if (!A) return; var h = A.length, w = A[0].length, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2); A.forEach(function (row, j) { for (var i = 0; i < w; i++) { var ch = row[i]; if (ch === 'x') K.P(x0 + i, y0 + j, light); else if (ch === 'o') K.P(x0 + i, y0 + j, dark); } }); K.feat.push('emb:' + g); };
GP.sparkle = function (K, col, pts) { var C = G.PX.int(col); pts.forEach(function (p) { K.BL(p[0], p[1], C, 0.75); K.BL(p[0] + 1, p[1], C, 0.3); K.BL(p[0] - 1, p[1], C, 0.3); K.BL(p[0], p[1] + 1, C, 0.3); K.BL(p[0], p[1] - 1, C, 0.3); }); };
// a capsule from (x0,y0) to (x1,y1): fn(x, y, t along 0..1, s across −1..1) returns a colour or null
GP.seg = function (K, x0, y0, x1, y1, r, fn) {
  var dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, len = Math.sqrt(L2), nx = -dy / len, ny = dx / len;
  for (var y = Math.floor(Math.min(y0, y1) - r - 1); y <= Math.ceil(Math.max(y0, y1) + r + 1); y++) for (var x = Math.floor(Math.min(x0, x1) - r - 1); x <= Math.ceil(Math.max(x0, x1) + r + 1); x++) {
    var px = x + 0.5 - x0, py = y + 0.5 - y0, t = (px * dx + py * dy) / L2; if (t < 0 || t > 1) continue; var s = px * nx + py * ny; if (Math.abs(s) > r) continue;
    var col = fn(x, y, t, s / (r || 1)); if (col !== null && col !== undefined) K.P(x, y, col);
  }
};

// ---------------------------------------------------------------- armour on the body
GP.body = function (GX, K) {
  var B = GX.body, st = B.style, P = K.P, L = K.L, tw = K.twAt, cr = K.crease, sy = K.sy, y0 = K.y0, cy = K.cy, H = K.H, nl = K.neckLine, nw = K.nw, BF = K.BF, m1 = B.m1, m2 = B.m2, mt = B.mt;
  var CL = K.CL, fold = function (x, y, dx) { return Math.sin((dx + Math.sin(y * 0.15) * 2) * 0.7) * 0.3 + (K.hs(x, 11) - 0.5) * 0.6; };
  var plateV = function (x, y, dx, w, torso) { var nd = dx / w; return 3 - nd * 1.2 - Math.max(0, Math.abs(nd) - 0.62) * 3.4 + (torso && Math.abs(dx) < 0.9 ? 1.1 : 0) + (B.polish && Math.abs(nd + 0.42) < 0.1 ? 1.2 : Math.abs(nd + 0.42) < 0.08 ? 0.8 : 0) - Math.max(0, y - 88) * 0.04; };
  var soft = function (x, y, dx, w) { var nd = dx / w; return 2.9 - nd * 0.9 - Math.max(0, Math.abs(nd) - 0.72) * 3.2 + (y < sy + 2 ? 0.6 : 0) - Math.max(0, y - 86) * 0.03; };
  var mail = function (x, y) { return ((x & 1) === (y & 1) ? 0.45 : -0.4) + (y % 3 === 0 ? -0.35 : 0); };
  var lames = function (y, top, h) { var q = ((y - top) % h + h) % h; return q === 0 ? -1.3 : q === 1 ? 1 : 0; };
  var px = function (m, x, y, v) { P(x, y, L(m.R, v + m.tex(x, y), x, y, m.d)); };
  for (var y = cy - 3; y < H; y++) {
    var w = tw(y); if (w <= 0) continue;
    for (var x = 0; x < 80; x++) {
      var dx = x + 0.5 - 40, ad = Math.abs(dx); if (ad >= w) continue;
      if (y < nl(dx) && (ad < nw || y >= y0)) continue; // the skin of the neck and the neckline stays
      var torso = ad < cr + 0.5, upper = y < sy + 13, form = BF && y <= 100 ? BF.cloth(x, y, dx) : 0, v;
      if (st === 'padded') { v = soft(x, y, dx, w) + form + (((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) ? -0.9 : 0.15); px(m1, x, y, v); continue; }
      if (st === 'chain_mail' || (st === 'chain_shirt' && (torso || upper)) || (st === 'scale' && !torso && !upper) || ((st === 'breast' || st === 'half') && !torso && upper)) { v = soft(x, y, dx, w) + form * 0.6 + mail(x, y) + (y < sy + 3 ? 0.4 : 0); P(x, y, L(GP.metal(m1.k) ? m1.R : GP.mat('steel').R, v, x, y, 0.15)); continue; }
      if (st === 'scale') { v = soft(x, y, dx, w) + form * 0.5; var row = Math.floor(y / 3), u = (x + (row & 1) * 2 + 400) % 4, yy = y % 3; v += (yy === 0 ? 0.7 : yy === 1 ? 0.2 : -0.5) + ((u === 0 || u === 3) ? (yy === 2 ? -1.3 : -0.5) : 0) + (yy === 0 && u === 1 ? 0.6 : 0); P(x, y, L(m1.R, v + m1.tex(x, y) * 0.3, x, y, 0.2)); continue; }
      if (st === 'ring') { var rx = x & 3, ry = y & 3, ring = (ry === 0 || ry === 3) ? (rx === 1 || rx === 2) : (rx === 0 || rx === 3); v = soft(x, y, dx, w) + form * 0.7; if (ring) P(x, y, L(m1.R, v + 0.2 + (ry === 0 ? 0.5 : 0), x, y, 0.2)); else px(m2, x, y, v - 0.2); continue; }
      if (st === 'splint') { if (torso || !upper) { var q4 = (x + 400) % 4; v = plateV(x, y, dx, w, false) + form * 0.4; if (q4 === 3) px(m2, x, y, v - 1); else P(x, y, L(m1.R, v + (q4 === 0 ? 0.7 : 0) + ((y % 7 === 0 && q4 === 1) ? 1.6 : 0) + m1.tex(x, y), x, y, 0.3)); } else { v = soft(x, y, dx, w) + mail(x, y); P(x, y, L(GP.metal(m1.k) ? m1.R : GP.mat('steel').R, v, x, y, 0.15)); } continue; }
      if (st === 'breast' || st === 'half' || st === 'plate') {
        if (torso) { v = plateV(x, y, dx, w, true) + form * 0.5 + (y > 88 && st !== 'breast' ? lames(y, 89, 4) : 0) + (Math.abs(ad - cr) < 1 ? -1.2 : 0); px(m1, x, y, v); continue; }
        if (st === 'plate') { v = plateV(x, y, dx, w, false) + lames(y, sy, 5); px(m1, x, y, v); continue; }
        v = soft(x, y, dx, w) + fold(x, y, dx); P(x, y, L(CL, v, x, y)); continue;
      }
      if (st === 'leather' || st === 'studded' || st === 'hide') {
        if (torso) { v = soft(x, y, dx, w) + form * 0.85 + (Math.abs(ad - cr) < 1 ? -1 : 0); px(m1, x, y, v); if (st === 'studded' && (x & 3) === 1 && (y & 3) === 1 && ad < cr - 1 && y > y0 + 2) { P(x, y, L(m2.R, 5, x, y, 0)); P(x, y + 1, L(m1.R, 0.8, x, y, 0)); } continue; }
        if (st === 'hide') { v = soft(x, y, dx, w) - 0.3; px(m1, x, y, v); continue; }
        v = soft(x, y, dx, w) + fold(x, y, dx); P(x, y, L(CL, v, x, y)); continue;
      }
      // chain shirt below the elbow: cloth sleeves
      v = soft(x, y, dx, w) + fold(x, y, dx); P(x, y, L(CL, v, x, y));
    }
  }
  var edge = mt || m1;
  // stitched edges of a leather cuirass, the trim along a plate's edge
  for (var y2 = y0 + 1; y2 < H; y2++) [-1, 1].forEach(function (s) {
    var xe = s < 0 ? Math.round(40 - cr - 0.5) : Math.round(39 + cr + 0.5); if (Math.abs(xe + 0.5 - 40) >= tw(y2) || y2 < nl(xe + 0.5 - 40)) return;
    if (st === 'leather' || st === 'studded' || st === 'hide') { if (y2 & 1) P(xe - s, y2, L(m1.R, 4.6, xe, y2, 0)); if (mt) P(xe, y2, L(mt.R, 4, xe, y2, 0)); }
    else if ((st === 'breast' || st === 'half' || st === 'plate') && (mt || B.polish)) P(xe, y2, L(edge.R, 4.4 - (y2 - y0) * 0.02, xe, y2, 0));
    else if (mt) { P(xe, y2, L(mt.R, 4.3 - (s > 0 ? 0.6 : 0), xe, y2, 0)); if (y2 > 88 && (y2 & 1)) P(xe + s, y2, L(mt.R, 3.6, xe, y2, 0)); }
  });
  // the neckline edge
  for (var x4 = 0; x4 < 80; x4++) { var d4 = x4 + 0.5 - 40, n4 = nl(d4); if (Math.abs(d4) < tw(n4) && n4 > cy && B.neckT !== 'gorget' && B.neckT !== 'high') P(x4, n4, L(edge.R, 4.3, x4, n4, 0)); }
  if (mt && B.neckT === 'high') for (var xh = 0; xh < 80; xh++) { var dh = Math.abs(xh + 0.5 - 40); if (dh < nw + 0.5) { P(xh, cy - 1, L(mt.R, 4.4 - (xh - 40) / 12, xh, cy - 1, 0)); } }
  if (mt && st !== 'plate') for (var xb0 = 0; xb0 < 80; xb0++) { var db0 = xb0 + 0.5 - 40; if (Math.abs(db0) < cr + 1 && Math.abs(db0) < tw(96)) P(xb0, 96, L(mt.R, 4 - db0 / 30, xb0, 96, 0)); }
  // gorget
  if (B.neckT === 'gorget') for (var yg = y0 - 3; yg <= y0 + 1; yg++) for (var xg = 0; xg < 80; xg++) { var dg = xg + 0.5 - 40; if (Math.abs(dg) >= nw + 2.5 + (yg - y0 + 3) * 0.4) continue; px(m1, xg, yg, 3.4 - dg / 9 + (yg === y0 - 3 ? 1.2 : yg === y0 + 1 ? -1.2 : 0) + (yg === y0 - 1 ? -0.8 : 0)); if (mt && (yg === y0 - 3)) P(xg, yg, L(mt.R, 4.5, xg, yg, 0)); }
  // pauldrons / shoulder caps / the fur mantle
  var pauld = st === 'plate' ? [10, 6.5, 3] : st === 'half' || st === 'splint' ? [9, 5.5, 3] : st === 'leather' || st === 'studded' ? [7, 4, 0] : st === 'scale' ? [8, 5, 0] : null;
  if (pauld) [-1, 1].forEach(function (s) {
    var pcx = 40 + s * (K.sw - (st === 'leather' || st === 'studded' ? 5.5 : 5)), pcy = sy + (st === 'leather' || st === 'studded' ? 0 : 2), rx = pauld[0], ry = pauld[1];
    for (var yp = Math.floor(pcy - ry); yp <= pcy + ry; yp++) for (var xp = Math.floor(pcx - rx); xp <= pcx + rx; xp++) {
      var dd = Math.pow((xp + 0.5 - pcx) / rx, 2) + Math.pow((yp + 0.5 - pcy) / ry, 2); if (dd > 1 || Math.abs(xp + 0.5 - 40) < nw + 1.5) continue;
      var ux = (xp + 0.5 - pcx) / rx, uy = (yp + 0.5 - pcy) / ry, vp = 3.3 - ux * 1.1 - uy * 0.9 - (dd > 0.8 ? 1.3 : 0) + (Math.abs(ux + 0.35) < 0.18 && uy < 0.2 ? 1.1 : 0) - (s > 0 ? 0.5 : 0) + (pauld[2] && yp > pcy - ry + 2 ? lames(yp, Math.floor(pcy - ry) + 2, pauld[2]) * 0.8 : 0);
      if (st === 'scale') { var rw = Math.floor(yp / 3), uu = (xp + (rw & 1) * 2) % 4; vp += (yp % 3 === 2 ? -1.1 : 0) + (uu === 3 ? -0.5 : 0); }
      if (dd > 0.82 && mt) P(xp, yp, L(mt.R, 4 - (s > 0 ? 0.6 : 0), xp, yp, 0)); else px(m1, xp, yp, vp);
      if (st === 'studded' && dd < 0.55 && (xp & 3) === 1 && (yp & 3) === 1) P(xp, yp, L(m2.R, 5, xp, yp, 0));
    }
    K.feat.push('pauldron');
  });
  if (st === 'hide' || (B.ex.fur && st !== 'padded')) GP.furMantle(K, st === 'hide' ? m2 : GP.mat(B.ex.fur.mat && B.ex.fur.mat !== 'fur' ? B.ex.fur.mat : 'fur', B.ex.fur ? B.ex.fur.col : ''), st === 'hide');
  if (st === 'hide') { for (var yl = y0 + 3; yl < y0 + 22; yl += 3) { P(38, yl, K.LE[4]); P(41, yl + 1, K.LE[4]); P(39, yl + 1, K.LE[2]); P(40, yl + 2, K.LE[2]); } }
  // the tabard over the mail
  if (B.ex.tabard) { var TB = GP.mat('cloth', B.ex.tabard.col || B.col || 'red'), tw2 = Math.min(9, cr - 3); for (var yt = y0 + 3; yt < H; yt++) for (var xt = 0; xt < 80; xt++) { var dt = xt + 0.5 - 40; if (Math.abs(dt) >= tw2 - (yt < y0 + 6 ? (y0 + 6 - yt) : 0)) continue; P(xt, yt, L(TB.R, 2.8 - dt / 14 + (Math.abs(dt) > tw2 - 1.4 ? -1.2 : 0) + TB.tex(xt, yt), xt, yt)); } K.feat.push('tabard'); }
  // belt
  var belt = function (yb) { var R2 = mt ? mt.R : K.LE; for (var yy2 = yb; yy2 < yb + 3; yy2++) for (var xb = 0; xb < 80; xb++) { var db = xb + 0.5 - 40; if (Math.abs(db) >= cr + 1) continue; P(xb, yy2, L(K.LE, (yy2 === yb ? 3.2 : yy2 === yb + 2 ? 1 : 2.3) - db / 40, xb, yy2, 0.3)); } for (var y3 = yb; y3 <= yb + 2; y3++) { P(43, y3, R2[4]); P(46, y3, R2[2]); } P(44, yb, R2[3]); P(45, yb, R2[3]); P(44, yb + 2, R2[2]); P(45, yb + 2, R2[2]); };
  if (st !== 'plate') belt(98);
  // emblems, skulls, spikes, chains, gems, runes, blood, ribs
  var ec = mt || (B.trim ? GP.mat(B.trim) : GP.mat(B.emblem === 'sun' ? 'gold' : st === 'padded' || GP.soft(m1.k) ? 'bone' : 'silver'));
  if (B.embM) ec = B.embM; // v0.9.13: an emblem in its own tincture (the court's arms)
  if (B.emblem) GP.glyph(K, B.emblem, 40, y0 + 14, ec.R[5], ec.R[1]);
  if (B.ex.skulls && pauld) [-1, 1].forEach(function (s) { GP.glyph(K, 'skull', 40 + s * (K.sw - 4.5), sy, GP.mat('bone').R[5], 0x0c0a0c); });
  if (B.ex.spikes) K.feat.push('spikes');
  if (B.ex.spikes) [-1, 1].forEach(function (s) { var bx = 40 + s * (K.sw - 4.5); [-3, 0, 3].forEach(function (o, i) { var hgt = i === 1 ? 4 : 3, sx = Math.round(bx + o); for (var k = 0; k < hgt; k++) { P(sx, sy - (pauld ? pauld[1] : 3) - k + 1, K.L((mt || m1).R, 5 - k * 0.5, sx, sy, 0)); } }); });
  if (B.ex.chains) for (var t = 0; t < 30; t++) { var cx = Math.round(52 - t * 0.85), cyy = Math.round(sy + 2 + t * 1.05); if (Math.abs(cx + 0.5 - 40) < tw(cyy)) P(cx, cyy, (t & 1) ? K.ME[5] : K.ME[2]); }
  if (B.ex.gem) { var gc = G.PX.int(B.ex.gem.col ? GP.COLHEX[B.ex.gem.col] : '#b01c2a'); P(39, y0 + 4, gc); P(40, y0 + 4, G.PX.mixI(gc, 0, 0.4)); P(39, y0 + 5, G.PX.mixI(gc, 0, 0.3)); P(40, y0 + 5, G.PX.mixI(gc, 0, 0.6)); P(39, y0 + 3, 0xffe8d0); }
  if (B.ex.runes) { var rc = G.PX.int(GP.COLHEX[(B.ex.runes.col)] || '#7ac8ff'); [[34, y0 + 8], [34, y0 + 10], [35, y0 + 12], [45, y0 + 8], [44, y0 + 10], [45, y0 + 12], [33, y0 + 14], [46, y0 + 14]].forEach(function (p) { K.BL(p[0], p[1], rc, 0.85); }); }
  if (B.ex.ribs || (B.ex.bones && !B.ex.skulls)) { var RB = GP.mat('bone'); for (var yr = y0 + 6; yr < y0 + 26; yr += 4) for (var xr = 0; xr < 80; xr++) { var drb = Math.abs(xr + 0.5 - 40); if (drb < 1.2 || drb > cr - 2) continue; var yy3 = yr + Math.round(drb * 0.18); P(xr, yy3, L(RB.R, 4 - (xr > 40 ? 0.6 : 0), xr, yy3, 0)); } K.feat.push('ribs'); }
  if (B.ex.teeth) for (var xt2 = 33; xt2 <= 46; xt2 += 2) { var yt2 = y0 + 2 + Math.round(Math.pow((xt2 - 39.5) / 7, 2) * -2 + 2); P(xt2, yt2, 0xe8e0cc); P(xt2, yt2 + 1, 0xb8ae98); }
  if (B.ex.blood) GP.blood(K, 40, y0 + 18, 12, 0.08);
  if (B.glint) GP.sparkle(K, B.glint, [[33, y0 + 6], [46, y0 + 16], [40 - Math.round(K.sw) + 6, sy]]);
  K.feat.push('g:armor:' + st + ':' + m1.k);
};
GP.furMantle = function (K, m, wide) {
  var P = K.P, L = K.L, nw = K.nw, cy = K.cy, sy = K.sy, tw = K.twAt;
  for (var y = cy + 1; y <= sy + (wide ? 7 : 5); y++) for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40, ad = Math.abs(dx); if (ad < nw + 0.5 || ad >= tw(y) + 1.5) continue; var jag = y > sy + (wide ? 3 : 2) + Math.round(m.hs(x, 77) * 4); if (jag) continue; P(x, y, L(m.R, 3 - dx / 30 + m.tex(x, y) + (y < cy + 4 ? 0.6 : 0), x, y, 0.4)); }
  K.feat.push('fur');
};
GP.blood = function (K, cx, cy, r, p) { for (var y = cy - r; y <= cy + r; y++) for (var x = cx - r; x <= cx + r; x++) { var h = Math.imul(x * 9301 + y * 4973, 0x5bd1e995) >>> 0; if ((h % 1000) / 1000 < p && K.GT(x, y) !== K.BG) { K.BL(x, y, 0x5a0a0c, 0.75); if ((h & 7) === 0) K.BL(x, y + 1, 0x5a0a0c, 0.6); } } K.feat.push('blood'); };

// ---------------------------------------------------------------- cloak (and the weapon strap) over the body
GP.cloak = function (GX, K) {
  var P = K.P, L = K.L, tw = K.twAt, cr = K.crease, sy = K.sy, y0 = K.y0, cy = K.cy, H = K.H, nw = K.nw;
  // the baldric of a weapon on the back, from the right shoulder down to the left hip
  var wb = GX.weapon && ['dagger', 'whip', 'sling', 'dart', 'hxbow'].indexOf(GX.weapon.t) < 0 && !GP.HELD[GX.weapon.t], ls = GP.lside(GX), MX = function (x) { return ls ? 79 - x : x; };
  if (wb) for (var t = 0; t <= 46; t++) { var bx = 53 - t * 0.62, by = sy - 3 + t; for (var o = 0; o < 3; o++) { var xx = MX(Math.round(bx + o - 1)), yy = Math.round(by); if (Math.abs(xx + 0.5 - 40) >= tw(yy) || yy < K.neckLine(xx + 0.5 - 40)) continue; P(xx, yy, L(K.LD, o === 0 ? 3.6 : o === 1 ? 2.4 : 1.2, xx, yy, 0)); } if (t === 20) { P(MX(Math.round(bx)), Math.round(by), K.ME[5]); P(MX(Math.round(bx) + 1), Math.round(by), K.ME[4]); P(MX(Math.round(bx)), Math.round(by) + 1, K.ME[2]); } }
  if (wb) K.feat.push('strap');
  var C = GX.cloak; if (!C) return; var m = C.m, shadow = C.id === 'cloak_shadow', ash = C.id === 'cloak_ash', fur = m.t === 'fur';
  var inner = function (y) { return y < y0 ? nw + 1.5 : Math.min(cr - 1.5, nw + 2.5 + (y - y0) * 0.75); };
  for (var y = cy + 1; y < H; y++) {
    var ow = tw(y) + (y > sy ? 1.6 : 0.8), iw = inner(y); if (ow <= iw) continue;
    for (var x = 0; x < 80; x++) {
      var dx = x + 0.5 - 40, ad = Math.abs(dx); if (ad >= ow + (fur ? m.hs(x, y) * 1.2 : 0) || ad < iw) continue; if (y < cy + 4 && ad < nw + 0.5) continue;
      if (shadow && ad > ow - 2.2 && y > sy + 4 && K.dith(x, y) > (ow - ad) / 2.2 - 0.6) continue; // the shadow cloak frays into the dark
      var v = 2.7 - dx / ow * 0.9 + Math.sin(x * 0.9 + y * 0.05) * 0.45 + ((x + Math.floor(y / 9)) % 6 === 0 ? -0.8 : 0) + (ad < iw + 1 ? 1.1 : 0) - (ad > ow - 1 ? 1.1 : 0) + m.tex(x, y) * 0.6;
      P(x, y, L(m.R, v, x, y, m.d));
      if (C.trim && ad < iw + 1 && y > y0) P(x, y, L(C.trim.R, 4.2, x, y, 0));
    }
  }
  // the hood lies bunched behind the neck
  if (C.hood) for (var yh = cy - 3; yh <= cy + 3; yh++) for (var xh = 0; xh < 80; xh++) { var dh = Math.abs(xh + 0.5 - 40); if (dh < nw - 0.5 || dh > nw + 4 + (yh - cy + 3) * 0.5) continue; if (K.GT(xh, yh) !== K.BG) continue; P(xh, yh, L(m.R, 2.2 - (xh - 40) / 20 + ((xh + yh) % 4 === 0 ? -0.8 : 0), xh, yh, 0.4)); }
  if (C.ex.fur && !fur) GP.furMantle(K, GP.mat(C.ex.fur.mat && C.ex.fur.mat !== 'fur' ? C.ex.fur.mat : 'fur', C.ex.fur.col), false);
  // the clasp
  var cx = Math.round(40 - nw - 2.5), cyy = y0 + 1, MC = C.mc;
  if (C.clasp === 'skull') GP.glyph(K, 'skull', cx, cyy + 1, GP.mat('bone').R[5], 0x0c0a0c);
  else { [[0, 0, 5], [1, 0, 4], [-1, 0, 3], [0, -1, 4], [0, 1, 2], [1, 1, 2], [-1, -1, 5], [1, -1, 4], [-1, 1, 1]].forEach(function (p) { P(cx + p[0], cyy + p[1], MC.R[p[2]]); }); if (C.clasp === 'eye') { P(cx, cyy, 0x2a4a8a); } }
  for (var k = 1; k < 2 * (nw + 2.5) - 1; k++) { var xc = cx + k, yc = cyy + Math.round(Math.sin(k / (2 * (nw + 2.5)) * Math.PI) * 2.5); if (k % 2) P(xc, yc, MC.R[4]); else P(xc, yc, MC.R[2]); }
  if (ash) for (var ya = sy + 10; ya < H; ya++) for (var xa = 0; xa < 80; xa++) { var da = Math.abs(xa + 0.5 - 40); if (da < inner(ya) || da >= tw(ya) + 1.6) continue; var h = m.hs(xa, ya); if (h < 0.035) P(xa, ya, h < 0.015 ? 0xff7a2a : 0xa8321a); }
  if (shadow) GP.sparkle(K, '#8a5ad8', [[40 - Math.round(tw(sy + 20)) + 2, sy + 20], [40 + Math.round(tw(sy + 30)), sy + 30]]);
  K.feat.push('g:cloak:' + m.k + (C.hood ? ':hood' : ''));
};

// ---------------------------------------------------------------- the neck piece
GP.neck = function (GX, K) {
  var N = GX.neck; if (!N) return; var P = K.P, nw = K.nw, y0 = K.y0, depth = K.neckT === 'v' ? 11 : 9, hw = nw + 3, mc = N.mc, m = N.m;
  for (var t = -hw; t <= hw; t += 1) { var x = Math.round(39.5 + t), y = Math.round(y0 - 2 + depth * (1 - Math.pow(t / hw, 2))); P(x, y, N.chain ? ((x + y) % 2 ? mc.R[5] : mc.R[2]) : mc.R[(x & 1) ? 3 : 2]); }
  var px = 39, py = y0 - 1 + depth, k = N.kind;
  var dot = function (dx, dy, c) { P(px + dx, py + dy, c); };
  if (k === 'gem') { var gc = G.PX.int(N.gem); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (p) { dot(p[0], p[1], p[0] + p[1] === 0 ? 0xffe8d8 : G.PX.mixI(gc, 0, (p[0] + p[1]) * 0.25)); }); [[-1, 0], [2, 0], [-1, 1], [2, 1], [0, -1], [1, -1], [0, 2], [1, 2]].forEach(function (p) { dot(p[0], p[1], m.R[4]); }); }
  else if (k === 'box') { for (var j = 0; j < 4; j++) for (var i = -1; i <= 1; i++) dot(i + 1, j, m.R[j === 0 ? 5 : i < 0 ? 4 : 3]); dot(1, 1, m.R[1]); dot(1, 2, m.R[1]); dot(0, 2, m.R[1]); dot(2, 2, m.R[1]); }
  else if (k === 'herbs') { [[0, 0, 0x4a5a2a], [1, 0, 0x5a6a32], [0, 1, 0x3a4a22], [1, 1, 0x4a5a2a], [0, 2, 0x5a4a2a], [1, 2, 0x3a3020], [0, 3, 0x4a3a22]].forEach(function (p) { dot(p[0], p[1], p[2]); }); dot(3, 0, 0xd8d0bc); dot(3, 1, 0xc8c0aa); dot(3, 2, 0xb8ae98); }
  else if (k === 'teeth') { for (var t2 = -hw + 2; t2 <= hw - 2; t2 += 2) { var tx = Math.round(39.5 + t2), ty = Math.round(y0 - 1 + depth * (1 - Math.pow(t2 / hw, 2))); P(tx, ty, 0xe8e0cc); P(tx, ty + 1, 0xc8bea8); } }
  else if (k === 'skull') GP.glyph(K, 'skull', px + 1, py + 2, m.R[5], 0x0c0a0c);
  else if (k === 'fang') { dot(0, 0, m.R[5]); dot(0, 1, m.R[5]); dot(1, 2, m.R[4]); dot(1, 3, m.R[3]); }
  else if (k === 'eye') { dot(-1, 1, 0xd8d4cc); dot(0, 0, 0xd8d4cc); dot(1, 0, 0xd8d4cc); dot(2, 1, 0xd8d4cc); dot(0, 2, 0xd8d4cc); dot(1, 2, 0xd8d4cc); dot(0, 1, 0x2a6a4a); dot(1, 1, 0x0c0a0c); }
  else if (k === 'feather') { for (var f = 0; f < 6; f++) { dot(Math.round(f * 0.3), f, m.R[4 - (f & 1)]); dot(Math.round(f * 0.3) + 1, f, m.R[2]); } }
  else if (k === 'heart') { [[0, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [1, 3]].forEach(function (p) { dot(p[0] - 0, p[1], p[0] < 1 && p[1] < 2 ? 0x8a1a22 : 0x5a0a14); }); }
  else if (k === 'braid') { for (var b = 0; b < 5; b++) { dot(0, b, (b & 1) ? 0x3a2a20 : 0x6a4a30); dot(1, b, (b & 1) ? 0x6a4a30 : 0x3a2a20); } }
  else if (k === 'sun' || k === 'moon' || k === 'cross' || k === 'star') GP.glyph(K, k, px + 1, py + 3, m.R[5], m.R[1]);
  else { [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2]].forEach(function (p) { dot(p[0], p[1], m.R[p[0] < 1 ? 5 : 3]); }); }
  K.feat.push('g:neck:' + k);
};

// ---------------------------------------------------------------- helmets, hats, crowns and masks (after the hair)
GP.head = function (GX, K) {
  if (GX.face && !K.drag) GP.face(GX.face, K);
  if (GX.head) GP.helm(GX.head, K); else if (GX.crown) GP.crown(K, GX.crown.m, GX.crown.sun, null);
};
GP.helm = function (Hd, K) {
  var P = K.P, L = K.L, BL = K.BL, ty = K.ty, ey = K.ey, ny = K.ny, my = K.my, cy = K.cy, crW = K.crW, hwAt = K.hwAt, sh = Hd.shape, ms = Hd.ms, mf = Hd.mf, mt = Hd.mt, e = Hd.ex;
  if (K.drag && (sh === 'great' || sh === 'coif')) sh = 'open';
  var domeW = function (y, top, extra) { var e1 = ey - 2; return (crW + extra) * Math.pow(Math.max(0, 1 - Math.pow((e1 - y + 0.5) / (e1 - top + 1), 2.4)), 1 / 2.4); };
  var shade = function (m, x, y, dx, w, top) { var nd = dx / (w || 1); return 3.4 - nd * 1.3 - (Math.abs(dx) > w - 1 ? 1 : 0) + (y < top + 3 ? 0.7 : 0) + (m.metal && Math.abs(nd + 0.4) < 0.13 ? 1.3 : 0) + m.tex(x, y) * (m.metal ? 1 : 0.7); };
  var put = function (m, x, y, v) { P(x, y, L(m.R, v, x, y, m.d)); };
  var seams = function (top, bot, wf) { if (!Hd.covered && !GP.soft(ms.k)) return; [0, -0.55, 0.55].forEach(function (f) { for (var y = top + 1; y < bot; y++) { var w = wf(y), x = Math.round(39.5 + f * w); if (w < 2) continue; if (Hd.covered) { put(mf, x, y, 3.6 - f); } else if (y & 1) put(ms, x, y, 4.4); } }); };
  var rim = function (y, w, m) { for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40; if (Math.abs(dx) >= w) continue; put(m, x, y, 4 - dx / w); put(m, x, y + 1, 2.2 - dx / w); if (Hd.covered && x % 4 === 1) P(x, y, mf.R[6]); } };
  var top = ty - 3, bot = ey - 5;
  if (sh === 'cap' || sh === 'wool') {
    top = sh === 'wool' ? ty - 4 : ty - 2; bot = sh === 'wool' ? ey - 7 : ey - 6; var ex1 = sh === 'wool' ? 1.4 : 1;
    for (var y = top; y <= bot; y++) { var w = domeW(y, top, ex1); for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40; if (Math.abs(dx) >= w) continue; var v = shade(ms, x, y, dx, w, top); if (sh === 'wool' && y >= bot - 2) v += (x & 1) ? 0.6 : -0.5; else if (sh === 'wool') v += ((x + y) % 3 === 0 ? -0.5 : 0.1); put(ms, x, y, v); } }
    if (sh === 'cap') { seams(top, bot, function (y) { return domeW(y, top, ex1); }); rim(bot, domeW(bot, top, ex1) + 0.2, Hd.R.trim ? mt : ms); }
    else { for (var x2 = 0; x2 < 80; x2++) { var d2 = x2 + 0.5 - 40, w2 = domeW(bot, top, ex1); if (Math.abs(d2) < w2) put(ms, x2, bot + 1, 1.6 - d2 / w2); } }
  } else if (sh === 'hat') {
    var cw = crW - 1.4; for (var y3 = ty - 8; y3 <= ty + 3; y3++) { var w3 = cw - (ty + 3 - y3) * 0.08 - (y3 === ty - 8 ? 1.5 : 0); for (var x3 = 0; x3 < 80; x3++) { var d3 = x3 + 0.5 - 40; if (Math.abs(d3) >= w3) continue; var band = y3 >= ty + 1; put(band ? mt === mf ? GP.mat('dleather') : mt : ms, x3, y3, shade(ms, x3, y3, d3, w3, ty - 8) - (band ? 0.8 : 0)); } }
    var bw = crW + 8.5; for (var x4 = 0; x4 < 80; x4++) { var d4 = x4 + 0.5 - 40, ad4 = Math.abs(d4); if (ad4 >= bw) continue; var yb = ty + 4 + (ad4 > crW + 4 ? 1 : 0); put(ms, x4, yb, 3.8 - d4 / bw); put(ms, x4, yb + 1, 1.6 - d4 / bw); }
    for (var y5 = ty + 6; y5 <= ty + 9; y5++) for (var x5 = 0; x5 < 80; x5++) if (K.GT(x5, y5) !== K.BG && Math.abs(x5 + 0.5 - 40) < crW + 1) BL(x5, y5, 0x050407, y5 < ty + 8 ? 0.4 : 0.2);
    if (e.plume) GP.plume(K, Hd, 40 + Math.round(cw) - 2, ty - 6);
  } else if (sh === 'hood') {
    var keep = K.CL; K.CL = ms.R; G.AP.pxHead('hood', K); K.CL = keep;
  } else if (sh === 'coif') {
    var M2 = GP.metal(ms.k) ? ms : GP.mat('steel');
    for (var y6 = ty - 4; y6 <= K.sy + 3; y6++) {
      var e1 = ey - 2, ow = y6 <= e1 ? (crW + 3) * Math.pow(Math.max(0, 1 - Math.pow((e1 - y6 + 0.5) / (e1 - ty + 5), 2.2)), 1 / 2.2) : y6 <= cy ? crW + 3 + (y6 - e1) * 0.15 : Math.max(K.nw + 5, Math.min(K.twAt(y6) + 0.5, crW + 6));
      var iw = y6 < ty + 5 ? 0 : y6 <= cy - 1 ? hwAt(y6) - 0.8 : 0;
      for (var x6 = 0; x6 < 80; x6++) { var d6 = x6 + 0.5 - 40, ad6 = Math.abs(d6); if (ad6 >= ow || ad6 < iw) continue; var v6 = 2.9 - d6 / ow * 1.1 + ((x6 & 1) === (y6 & 1) ? 0.45 : -0.4) + (y6 % 3 === 0 ? -0.35 : 0) - (ad6 < iw + 1.2 ? 1.2 : 0) + (y6 < ty ? 0.5 : 0); P(x6, y6, L(M2.R, v6, x6, y6, 0.15)); }
    }
  } else if (sh === 'great') {
    top = ty - 4; var gb = cy + 1;
    var gw = function (y) { return y < top + 3 ? crW + 1.6 - (top + 3 - y) * 1.3 : y <= ey + 6 ? crW + 1.6 : crW + 1.6 - (y - ey - 6) * ((crW * 0.25) / (gb - ey - 6)); };
    for (var y7 = top; y7 <= gb; y7++) { var w7 = gw(y7); for (var x7 = 0; x7 < 80; x7++) { var d7 = x7 + 0.5 - 40; if (Math.abs(d7) >= w7) continue; put(ms, x7, y7, shade(ms, x7, y7, d7, w7, top) + (Math.abs(d7) < 0.9 ? 0.9 : 0) - (y7 === gb ? 1.2 : 0)); } }
    if (Hd.covered) seams(top, ey - 3, gw);
    for (var x8 = 0; x8 < 80; x8++) { var d8 = Math.abs(x8 + 0.5 - 40); if (d8 < 1.5 || d8 > crW - 0.6) continue; P(x8, ey - 1, 0x0a080c); P(x8, ey, 0x0a080c); }
    for (var x9 = 0; x9 < 80; x9++) { var d9 = x9 + 0.5 - 40; if (Math.abs(d9) < crW + 1.6) { put(mt, x9, ey - 2, 4.2 - d9 / 16); put(mt, x9, gb, 2.6 - d9 / 16); } }
    P(35, ey, K.L(K.ER, 4, 35, ey, 0)); P(44, ey, K.L(K.ER, 3, 44, ey, 0));
    for (var yb2 = ny + 1; yb2 <= my + 1; yb2 += 2) for (var xb2 = 44; xb2 <= 48; xb2 += 2) P(xb2, yb2, 0x0a080c);
    K.feat.push('closed');
  } else if (sh === 'skull') {
    var SB = ms; top = ty - 4; bot = ey - 5;
    for (var ys = top; ys <= bot; ys++) { var ws = domeW(ys, top, 1.8); for (var xs = 0; xs < 80; xs++) { var ds = xs + 0.5 - 40; if (Math.abs(ds) >= ws) continue; put(SB, xs, ys, 3.6 - ds / ws * 1.2 - (Math.abs(ds) > ws - 1 ? 1 : 0) + (ys < top + 3 ? 0.6 : 0) + (SB.hs(xs, ys) < 0.04 ? -1.2 : 0)); } }
    var so = ty + 2; [[35, so], [44, so]].forEach(function (p) { for (var j = 0; j < 3; j++) for (var i = -2; i <= 1; i++) { if ((i === -2 || i === 1) && j !== 1) continue; P(p[0] + i, p[1] + j, 0x0c0a0c); } P(p[0] - 1, p[1] - 1, SB.R[2]); P(p[0], p[1] - 1, SB.R[2]); });
    P(39, ty + 6, 0x0c0a0c); P(40, ty + 6, 0x0c0a0c); P(39, ty + 7, 0x1a1418);
    for (var xt = 33; xt <= 46; xt++) { P(xt, bot, (xt & 1) ? SB.R[5] : SB.R[2]); P(xt, bot + 1, (xt & 1) ? SB.R[4] : 0x0c0a0c); }
    [-1, 1].forEach(function (s) { for (var k = 0; k < 4; k++) { var xx = Math.round(39.5 + s * (domeW(bot, top, 1.8) - 0.5)); P(xx, bot + k, SB.R[3 - (s > 0 ? 1 : 0)]); } });
    K.feat.push('skullhelm');
  } else if (sh === 'crown') {
    GP.crown(K, ms, false, e.gem);
  } else {
    // nasal (conical) or open (round with cheek guards) or kettle (with a brim)
    var cone = sh === 'nasal', kettle = sh === 'kettle'; top = cone ? ty - 8 : ty - 3; bot = kettle ? ey - 7 : ey - 5;
    var wf = cone ? function (y) { return (crW + 1.3) * Math.pow(Math.min(1, Math.max(0, (y - top + 0.5) / (bot - top))), 0.62); } : function (y) { return domeW(y, top, 1.6); };
    for (var yd = top; yd <= bot; yd++) { var wd = wf(yd); for (var xd = 0; xd < 80; xd++) { var dd = xd + 0.5 - 40; if (Math.abs(dd) >= wd) continue; put(ms, xd, yd, shade(ms, xd, yd, dd, wd, top) + (!Hd.covered && Math.abs(dd) < 0.6 ? 0.8 : 0)); } }
    seams(top, bot, wf);
    if (cone && !Hd.covered && GP.metal(ms.k)) [-0.55, 0.55].forEach(function (f) { for (var y = top + 3; y < bot; y++) { var x = Math.round(39.5 + f * wf(y)); put(mf, x, y, 4.3 - f); } });
    if (kettle) { var kw = crW + 5.5; for (var xk = 0; xk < 80; xk++) { var dk = xk + 0.5 - 40, adk = Math.abs(dk); if (adk >= kw) continue; var yk = bot + 1 + (adk > crW + 2 ? 1 : 0); put(mf, xk, yk, 4 - dk / kw); put(mf, xk, yk + 1, 2 - dk / kw); } for (var yk2 = bot + 3; yk2 <= bot + 5; yk2++) for (var xk2 = 0; xk2 < 80; xk2++) if (K.inF(xk2, yk2)) BL(xk2, yk2, 0x050407, yk2 === bot + 3 ? 0.45 : 0.25); }
    else rim(bot, wf(bot) + 0.3, mt);
    if (cone) for (var yn = bot + 2; yn <= ny - 1; yn++) { put(mf, 39, yn, 4.2); put(mf, 40, yn, 2.6); }
    if (sh === 'open' && !K.drag) [-1, 1].forEach(function (s) { for (var yc = bot + 2; yc <= my + 1; yc++) { var hw = hwAt(yc), a = hw - 2.4, b = hw + 1.4 - (yc > my - 1 ? 1 : 0); for (var xc = 0; xc < 80; xc++) { var dc = (xc + 0.5 - 40) * s; if (dc < a || dc >= b) continue; put(mf, xc, yc, 3.2 - s * 0.6 + (dc < a + 1 ? 0.8 : 0) - (dc > b - 1 ? 1 : 0) - (yc - bot) * 0.03); } } });
    if (!Hd.covered && GP.metal(mf.k)) for (var xr = 0; xr < 80; xr += 4) { var dr = xr + 0.5 - 40; if (Math.abs(dr) < wf(bot) - 1 && !kettle) P(xr, bot, mf.R[6]); }
  }
  // extras
  var tp = sh === 'great' ? ty - 4 : sh === 'hat' ? ty - 8 : sh === 'nasal' ? ty - 8 : ty - 3;
  if (e.horns || e.hornmat) GP.horns(K, Hd, sh === 'great' ? ty : ty + 1);
  if (e.wings) GP.wings(K, Hd, ty + 1);
  if (e.plume && sh !== 'hat') GP.plume(K, Hd, 40, tp);
  if (e.crest) { var CR = GP.mat(e.crest.mat || 'hair', e.crest.col || 'red'); for (var yq = tp - 7; yq <= tp + 2; yq++) for (var xq = 38; xq <= 41; xq++) P(xq, yq, L(CR.R, 3.4 - (xq - 39.5) * 0.6 + CR.tex(xq, yq) + (yq === tp - 6 ? 0.8 : 0), xq, yq, 0.4)); K.feat.push('crest'); }
  if (e.spikes) K.feat.push('spikes');
  if (e.spikes) [-6, -3, 0, 3, 6].forEach(function (o) { var sx = Math.round(39.5 + o), base = tp + Math.round(Math.abs(o) * 0.5) + (sh === 'nasal' ? Math.abs(o) : 0); for (var k = 1; k <= 3; k++) P(sx, base - k, L(mt.R, 5 - k * 0.6, sx, base, 0)); });
  if (e.gem && sh !== 'crown') { var gc = G.PX.int(e.gem.col ? GP.COLHEX[e.gem.col] : '#b01c2a'), gy = sh === 'great' ? ey - 4 : (sh === 'nasal' || sh === 'open' || sh === 'kettle' ? ey - 7 : ty + 4); P(39, gy, gc); P(40, gy, G.PX.mixI(gc, 0, 0.4)); P(39, gy + 1, G.PX.mixI(gc, 0, 0.3)); P(40, gy + 1, G.PX.mixI(gc, 0, 0.6)); P(39, gy - 1, mt.R[5]); P(40, gy - 1, mt.R[5]); }
  if (e.runes) { var rc = G.PX.int(GP.COLHEX[e.runes.col] || '#7ac8ff'); for (var xr2 = 32; xr2 <= 47; xr2 += 3) K.BL(xr2, (sh === 'great' ? ey - 5 : ey - 7), rc, 0.85); }
  if (e.teeth && sh !== 'skull') for (var xt3 = 34; xt3 <= 45; xt3 += 2) { P(xt3, (sh === 'great' ? ey - 2 : ey - 4) + 1, 0xe8e0cc); P(xt3, (sh === 'great' ? ey - 2 : ey - 4) + 2, 0xc0b6a0); }
  if (e.fur && sh !== 'hat') { var FM = GP.mat(e.fur.mat && e.fur.mat !== 'fur' ? e.fur.mat : 'fur', e.fur.col), fy = sh === 'great' ? ey - 3 : sh === 'cap' ? ey - 7 : ey - 6; for (var yf = fy - 1; yf <= fy + 1; yf++) for (var xf = 0; xf < 80; xf++) { var df = xf + 0.5 - 40; if (Math.abs(df) >= crW + 2.4 + FM.hs(xf, 3) * 1.2) continue; P(xf, yf, L(FM.R, 3 - df / 18 + FM.tex(xf, yf), xf, yf, 0.4)); } K.feat.push('fur'); }
  if (e.chains) [-1, 1].forEach(function (s) { var cx = Math.round(39.5 + s * (crW + 1)); for (var k = 0; k < 6; k++) P(cx + (k & 1) * s, ey + k, (k & 1) ? K.ME[5] : K.ME[2]); });
  if (e.eye) GP.glyph(K, 'eye', 40, (sh === 'great' ? ey - 5 : ty + 3), 0xd8d4cc, 0x2a6a4a);
  ['sun', 'cross', 'moon', 'star', 'flame', 'bolt'].forEach(function (g) { if (e[g] && sh !== 'crown') GP.glyph(K, g, 40, sh === 'great' ? ty + 4 : ty + 2, mt.R[5], mt.R[1]); });
  if (e.skulls && sh !== 'skull') GP.glyph(K, 'skull', 40, ty + 2, GP.mat('bone').R[5], 0x0c0a0c);
  if (e.blood) GP.blood(K, 40, ty + 4, 9, 0.07);
  if (Hd.glint) GP.sparkle(K, Hd.glint, [[34, ty + 1], [46, ey - 7]]);
  K.feat.push('g:head:' + sh + ':' + ms.k + (Hd.covered ? ':over:' + mf.k : ''));
};
GP.horns = function (K, Hd, y0) {
  var hm = Hd.ex.horns || {}, HM = GP.mat(hm.mat || (Hd.ex.hornmat ? 'horn' : 'bone'), hm.col), P = K.P, crW = K.crW;
  [-1, 1].forEach(function (s) {
    var pts = [[0, 0], [1, 0], [2, -1], [3, -2], [4, -3], [4, -4], [5, -5], [5, -6], [5, -7], [4, -8], [4, -9]];
    pts.forEach(function (p, i) { var th = i < 3 ? 3 : i < 7 ? 2 : 1; for (var t = 0; t < th; t++) { var x = Math.round(39.5 + s * (crW + 0.5 + p[0])) + (s < 0 ? 0 : 0), y = y0 + p[1] + t; P(x, y, K.L(HM.R, 3.8 - t * 0.9 - i * 0.12 + (i % 3 === 0 ? -0.6 : 0) - (s > 0 ? 0.5 : 0), x, y, 0)); } });
  });
  K.feat.push('horns');
};
GP.wings = function (K, Hd, y0) {
  var wm = Hd.ex.wings || {}, WM = GP.mat(wm.mat || (GP.metal(Hd.ms.k) ? Hd.ms.k : 'feather'), wm.col || (wm.mat ? '' : 'white')), crW = K.crW;
  [-1, 1].forEach(function (s) { for (var f = 0; f < 4; f++) for (var k = 0; k < 7 - f; k++) { var x = Math.round(39.5 + s * (crW + 1 + k * 0.7)), y = y0 + 2 + f * 2 - k; K.P(x, y, K.L(WM.R, 4.2 - f * 0.6 - k * 0.1 - (s > 0 ? 0.5 : 0), x, y, 0)); } });
  K.feat.push('wings');
};
GP.plume = function (K, Hd, x0, y0) {
  var pm = Hd.ex.plume || {}, PM = GP.mat(pm.mat === 'feather' || !pm.mat ? 'feather' : pm.mat, pm.col || 'red'), P = K.P;
  for (var k = 0; k < 12; k++) { var x = Math.round(x0 + k * 0.9), y = Math.round(y0 - 2 - Math.sin(k / 11 * 2.6) * 6); for (var t = 0; t < 3; t++) P(x, y + t, K.L(PM.R, 4 - t * 0.9 - k * 0.08, x, y + t, 0)); }
  K.feat.push('plume');
};
GP.crown = function (K, m, sun, gem) {
  var P = K.P, ty = K.ty, crW = K.crW, gc = G.PX.int(gem && gem.col ? GP.COLHEX[gem.col] : '#9a1a2a');
  for (var x = 0; x < 80; x++) { var d = x + 0.5 - 40; if (Math.abs(d) >= crW + 0.8) continue; P(x, ty + 4, m.R[5]); P(x, ty + 5, m.R[3]); P(x, ty + 6, m.R[2]); var pk = Math.round(d + 40) % 5; if (pk === 0) for (var k = 1; k <= 4; k++) P(x, ty + 4 - k, m.R[k === 4 ? 6 : 4]); if (pk === 1 || pk === 4) for (var k2 = 1; k2 <= 2; k2++) P(x, ty + 4 - k2, m.R[3]); }
  [[34, ty + 5], [39, ty + 5], [45, ty + 5]].forEach(function (p) { P(p[0], p[1], gc); });
  if (sun) { GP.glyph(K, 'sun', 40, ty, m.R[6], m.R[2]); K.feat.push('sun'); }
  K.feat.push('g:crown');
};
GP.face = function (F, K) {
  var P = K.P, L = K.L, ty = K.ty, ey = K.ey, ny = K.ny, my = K.my, cy = K.cy, hwAt = K.hwAt, m = F.m, k = F.kind, top = k === 'beak' ? ey - 6 : ey - 4, bot = F.half ? ny + 1 : cy - 1;
  var hole = function (x, y) { var d = Math.abs(x + 0.5 - 40); return y >= ey - 1 && y <= ey + 1 && d > 2.2 && d < 7.6; };
  for (var y = top; y <= bot; y++) { var w = hwAt(y) - 0.4; for (var x = 0; x < 80; x++) { var dx = x + 0.5 - 40; if (Math.abs(dx) >= w) continue; if (k !== 'shut' && k !== 'beak' && hole(x, y)) continue; P(x, y, L(m.R, 3.3 - dx / w * 1.1 - (Math.abs(dx) > w - 1 ? 1 : 0) + (Math.abs(dx) < 1 && y > ey ? 0.7 : 0) + m.tex(x, y) * 0.6, x, y, m.d)); } }
  if (k === 'shut') { [-1, 1].forEach(function (s) { for (var i = 0; i < 5; i++) { var x = Math.round(39.5 + s * (3 + i)), y = ey + (i === 0 || i === 4 ? 0 : 1); P(x, y, m.R[1]); if (i === 1 || i === 3) P(x, y + 1, m.R[2]); } }); for (var xm = 38; xm <= 41; xm++) P(xm, my, m.R[2]); }
  if (k === 'skull' || F.ex.teeth) { [-1, 1].forEach(function (s) { for (var i = 2; i <= 8; i++) { var x = Math.round(39.5 + s * i); P(x, ey - 2, 0x0c0a0c); if (i > 2 && i < 8) P(x, ey + 2, 0x1a1418); } for (var j = -1; j <= 1; j++) { P(Math.round(39.5 + s * 2), ey + j, 0x0c0a0c); P(Math.round(39.5 + s * 8), ey + j, 0x0c0a0c); } }); P(38, ny, 0x0c0a0c); P(41, ny, 0x0c0a0c); for (var xt = 36; xt <= 43; xt++) if (!F.half) { P(xt, my, (xt & 1) ? m.R[5] : 0x0c0a0c); P(xt, my + 1, (xt & 1) ? m.R[4] : 0x0c0a0c); } P(39, ny - 1, 0x0c0a0c); P(40, ny - 1, 0x0c0a0c); }
  if (k === 'plain' && GP.metal(m.k) && !F.half) for (var xs = 37; xs <= 42; xs++) P(xs, my, 0x0c0a0c);
  if (k === 'beak') {
    var mt = F.mt; [[35, ey], [44, ey]].forEach(function (p) { for (var j = -2; j <= 2; j++) for (var i = -2; i <= 2; i++) { var r = Math.sqrt(i * i + j * j); if (r > 2.4) continue; P(p[0] + i, p[1] + j, r > 1.5 ? mt.R[i < 0 ? 5 : 3] : (i === -1 && j === -1 ? 0xbfe0e8 : 0x10141a)); } });
    for (var yb = ny - 3; yb <= cy + 6; yb++) { var t = (yb - ny + 3) / (cy + 9 - ny), bw = 3.2 * (1 - t) + 0.4; for (var xb = 0; xb < 80; xb++) { var db = xb + 0.5 - 40; if (Math.abs(db) >= bw) continue; P(xb, yb, L(m.R, 3.6 - db / bw * 1.4 + (yb === ny - 3 ? 0.6 : 0), xb, yb, 0.3)); } }
    for (var xs2 = 0; xs2 < 80; xs2++) { var ds = Math.abs(xs2 + 0.5 - 40); if (ds < hwAt(ey - 6) - 0.4) P(xs2, ey - 6, m.R[1]); }
    K.feat.push('beak');
  }
  K.feat.push('g:face:' + k + ':' + m.k);
};

// ---------------------------------------------------------------- the weapon slung on the back (drawn before the hair and the body)
// v0.9.13: where things sit. A weapon on the back comes out from behind the shoulder by the neck: only the hilt (or the head of an axe,
// a mace, a hammer) and the mouth of the scabbard show above it, the top leaning out. The main weapon goes over the hero's right
// shoulder (the viewer's left) — a bow and a crossbow over the left one, the quiver over the right; a second weapon crosswise. A staff,
// a spear and the polearms are held upright in the hand at the hero's right side. The shield is on the left forearm (the viewer's
// right), in front of the body, whole in the frame.
GP.HELD = { staff: 1, spear: 1, trident: 1, glaive: 1, halberd: 1 };
GP.lside = function (GX) { var t = GX && GX.weapon && GX.weapon.t; return !(t === 'bow' || t === 'xbow'); };
GP.back = function (GX, K) {
  var ls = GP.lside(GX);
  if (GX.weapon) GP.weapon(GX.weapon, K, ls);
  if (GX.off && !GX.shield) GP.weapon(GX.off, K, !ls);
  if (GX.quiver) { var F = GP.mat('feather', 'white'); for (var a = 0; a < 3; a++) { var x0 = 15 + a * 3, y0 = 52; GP.seg(K, x0, y0, x0 + 4, y0 - 15, 0.6, function (x, y) { return K.L(GP.mat('wood').R, 3.2, x, y, 0); }); for (var f = 0; f < 3; f++) { K.P(x0 + 4, y0 - 16 - f, F.R[5 - f]); K.P(x0 + 5, y0 - 15 - f, F.R[3]); } } K.feat.push('quiver'); }
};
GP.VIS = { sword: 14, great: 17.5, scimitar: 14, sickle: 13, rapier: 12, axe: 15, greataxe: 19, mace: 11, star: 11.5, flail: 15, hammer: 13, lhammer: 11.5, maul: 15.5, pick: 13, club: 13, gclub: 15, xbow: 12 };
GP.weapon = function (Wp, K, mir, held) {
  var t = Wp.t; if (t === 'dagger' || t === 'whip' || t === 'sling' || t === 'dart' || t === 'hxbow') return; // these hang at the front
  if (!held !== !GP.HELD[t]) return; // a staff, a spear, a polearm: in the hand, drawn in front (GP.front)
  var X = function (x) { return mir ? 79 - x : x; }, mb = Wp.mb, mh = Wp.mh, mg = Wp.mg, mt = Wp.mt, L = K.L;
  var ax0, ay0, ax1, ay1, sc0 = 0;
  if (held) { // upright, a little out at the top, in front of the hero's shoulder
    var xs = 40 + K.sw - 5; ax1 = xs; ay1 = K.H + 4; ay0 = K.ty + 7; ax0 = xs + (ay1 - ay0) * 0.05;
  } else { // out from behind the shoulder by the neck, leaning out ~22°
    var yE = Math.round(K.cy + 3 + (K.sy - K.cy) * 0.72), xE = 40 + K.twAt(yE) - 3, th = 26 * Math.PI / 180, vis = GP.VIS[t] || 14;
    ax0 = xE + Math.sin(th) * vis; ay0 = yE - Math.cos(th) * vis; ax1 = ax0 - Math.sin(th) * 90; ay1 = ay0 + Math.cos(th) * 90; sc0 = vis;
  }
  var dx = ax1 - ax0, dy = ay1 - ay0, len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
  var at = function (u, p) { return [ax0 + ux * u + nx * p, ay0 + uy * u + ny * p]; };
  var seg = function (u0, u1, r, m, fn) { var a = at(u0, 0), b = at(u1, 0); GP.seg(K, X(a[0]), a[1], X(b[0]), b[1], r, function (x, y, tt, s) { if (mir) s = -s; var v = 3.1 + s * 1.1 + (fn ? fn(tt, s, x, y) : 0); return L(m.R, v + m.tex(x, y) * 0.5, x, y, m.d); }); };
  var blob = function (u, p, r, m, fn) { var c = at(u, p), cx = X(c[0]); for (var y = Math.floor(c[1] - r - 1); y <= c[1] + r + 1; y++) for (var x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { var ddx = x + 0.5 - cx, ddy = y + 0.5 - c[1], rr = Math.sqrt(ddx * ddx + ddy * ddy); if (rr > r) continue; K.P(x, y, L(m.R, 3.4 - (ddx + ddy) / (r + 0.5) * 1.1 + (fn ? fn(ddx, ddy, rr) : 0), x, y, 0.3)); } };
  var poly = function (pts, m, lit) { // a filled shape in (u, p) space, given as a list of points
    var P2 = pts.map(function (q) { var c = at(q[0], q[1]); return [X(c[0]), c[1]]; }), mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9; P2.forEach(function (q) { mnx = Math.min(mnx, q[0]); mxx = Math.max(mxx, q[0]); mny = Math.min(mny, q[1]); mxy = Math.max(mxy, q[1]); });
    for (var y = Math.floor(mny); y <= mxy; y++) for (var x = Math.floor(mnx); x <= mxx; x++) { var px = x + 0.5, py = y + 0.5, inside = false; for (var i = 0, j = P2.length - 1; i < P2.length; j = i++) { var xi = P2[i][0], yi = P2[i][1], xj = P2[j][0], yj = P2[j][1]; if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside; } if (inside) K.P(x, y, L(m.R, (lit || 3.4) - (x - mnx) / Math.max(1, mxx - mnx) * 1.4 + m.tex(x, y) * 0.5, x, y, 0.3)); }
  };
  if (t === 'sword' || t === 'great' || t === 'scimitar' || t === 'sickle') {
    var g = t === 'great' ? 1.35 : 1, sc = t === 'scimitar' || t === 'sickle';
    blob(0, 0, 1.6 * g, mt); seg(1.5, 2 + 7 * g, 1.05, mg, function (tt) { return Math.floor(tt * 9) % 2 ? -0.7 : 0.3; });
    seg(2.5 + 7 * g, 3.5 + 7 * g, 0.9, mt); var gq = at(3 + 7 * g, 0); GP.seg(K, X(at(3 + 7 * g, -4.5 * g)[0]), at(3 + 7 * g, -4.5 * g)[1], X(at(3 + 7 * g, 4.5 * g)[0]), at(3 + 7 * g, 4.5 * g)[1], 0.85, function (x, y, tt) { return L(mt.R, 4 - tt * 1.6, x, y, 0); });
    var scab = GP.mat('dleather'); seg(4 + 7 * g, 75, (sc ? 1.9 : 1.75) * g, scab, function (tt, s) { return s > 0.6 ? 0.8 : 0; }); seg(4 + 7 * g, 5.6 + 7 * g, (sc ? 2.1 : 1.95) * g, mt);
    if (Wp.glow) { for (var u2 = 3; u2 < 6 + 7 * g; u2 += 1.5) { var cg = at(u2, (Math.round(u2 * 2) & 1) ? 2.4 * g : -2.4 * g); K.BL(X(cg[0]), cg[1], G.PX.int(Wp.glow), 0.4); } var cm = at(6.5 + 7 * g, 0); K.BL(X(cm[0]), cm[1], G.PX.int(Wp.glow), 0.7); K.BL(X(cm[0]) + 1, cm[1], G.PX.int(Wp.glow), 0.5); }
    void gq;
  } else if (t === 'rapier') {
    blob(0, 0, 1.2, mt); seg(1.2, 7, 0.9, mg); for (var a = 0; a < 12; a++) { var an = a / 11 * Math.PI, c2 = at(8.5 + Math.cos(an) * 2.8, Math.sin(an) * 3.4 - 1.2); K.P(X(c2[0]), c2[1], mt.R[a < 6 ? 5 : 3]); }
    seg(7.5, 8.5, 1, mt); seg(9, 75, 1.2, GP.mat('dleather')); seg(9, 10.2, 1.35, mt);
  } else if (t === 'axe' || t === 'greataxe') {
    seg(-1, 72, 1, mh); var big = t === 'greataxe' ? 1.3 : 1;
    poly([[1, 1], [11 * big, 1], [12 * big, 6 * big], [6 * big, 8 * big], [-1, 6.5 * big]], mb, 3.8);
    if (t === 'greataxe') poly([[1, -1], [11 * big, -1], [12 * big, -6 * big], [6 * big, -8 * big], [-1, -6.5 * big]], mb, 3.2); else poly([[2, -1], [7, -1], [6, -3], [3, -3]], mb, 3);
    seg(-0.5, 0.5, 1.2, mt);
  } else if (t === 'mace' || t === 'star' || t === 'flail') {
    if (t === 'flail') { seg(10, 50, 0.9, mh); for (var k = 0; k < 7; k++) { var cl = at(10 - k * 1.2, k * 0.9); K.P(X(cl[0]), cl[1], (k & 1) ? K.ME[5] : K.ME[2]); } blob(1, 8, 2.6, mb); for (var sp = 0; sp < 8; sp++) { var an2 = sp / 8 * Math.PI * 2, cs = at(1 + Math.cos(an2) * 3.6, 8 + Math.sin(an2) * 3.6); K.P(X(cs[0]), cs[1], mb.R[5]); } }
    else { seg(4, 72, 0.95, t === 'mace' && Wp.k !== 'steel' ? mh : mh); blob(2.5, 0, t === 'star' ? 3 : 2.8, mb, function (ax, ay) { return t === 'mace' ? ((Math.round(Math.atan2(ay, ax) * 2) & 1) ? -0.9 : 0.6) : 0; });
      if (t === 'star') for (var sp2 = 0; sp2 < 8; sp2++) { var an3 = sp2 / 8 * Math.PI * 2, c3 = at(2.5 + Math.cos(an3) * 4.2, Math.sin(an3) * 4.2); K.P(X(c3[0]), c3[1], mb.R[5]); } seg(5.5, 6.5, 1.2, mt); }
  } else if (t === 'hammer' || t === 'lhammer' || t === 'maul' || t === 'pick') {
    seg(0, 72, 1, mh); var hw = t === 'maul' ? 5 : t === 'lhammer' ? 2.6 : 3.6, hu = t === 'maul' ? 7 : t === 'lhammer' ? 4 : 5.5;
    if (t === 'pick') { poly([[1.5, 0], [4.5, 0], [3.6, 8], [3, 9]], mb, 3.8); poly([[1.5, 0], [4.5, 0], [4, -3], [2, -3]], mb, 3); }
    else poly([[0.5, -hw], [hu, -hw], [hu, hw], [0.5, hw]], mb, 3.8);
  } else if (t === 'club' || t === 'gclub') {
    var cm = Wp.k === 'wood' ? mh : mb, rb = t === 'gclub' ? 3.2 : 2.4; for (var u3 = 0; u3 < 60; u3 += 0.5) { var r3 = Math.max(1, rb - u3 * (rb - 1) / 30), c4 = at(u3, 0); blob(u3, 0, r3, cm); void c4; }
    if (Wp.ex.spikes) for (var s4 = 0; s4 < 6; s4++) { var c5 = at(2 + s4 * 2.2, (s4 & 1) ? rb + 1 : -rb - 1); K.P(X(c5[0]), c5[1], K.ME[5]); }
  } else if (t === 'staff') {
    seg(-2, 92, 1.1, mh, function (tt) { return tt > 0.08 && tt < 0.14 && Math.floor(tt * 200) % 2 ? -1.1 : 0; }); seg(-2.5, 0, 1.3, mt);
    if (Wp.ex.gem || /кристал|самоцвет|сфер|шар/.test(Wp.R.txt) || Wp.R.base === 'crystal' || Wp.R.trim === 'crystal') { blob(-4.5, 0, 2.3, GP.mat('crystal', Wp.ex.gem && Wp.ex.gem.col || '')); K.feat.push('orb'); }
  } else if (t === 'spear' || t === 'trident' || t === 'glaive' || t === 'halberd') {
    seg(0, 92, 0.85, mh); seg(-0.5, 1.2, 1.15, mt);
    if (t === 'spear') poly([[-1, -1.3], [-5, -2], [-10, 0], [-5, 2], [-1, 1.3]], mb, 3.9);
    if (t === 'trident') { seg(-8, 0, 0.6, mb); seg(-6, 0, 0.55, mb, null); var l = at(-6, -2.6), r = at(-6, 2.6), l2 = at(0, -2.6), r2 = at(0, 2.6); GP.seg(K, X(l[0]), l[1], X(l2[0]), l2[1], 0.55, function (x, y) { return L(mb.R, 3.6, x, y, 0); }); GP.seg(K, X(r[0]), r[1], X(r2[0]), r2[1], 0.55, function (x, y) { return L(mb.R, 3, x, y, 0); }); var b1 = at(0, -2.6), b2 = at(0, 2.6); GP.seg(K, X(b1[0]), b1[1], X(b2[0]), b2[1], 0.6, function (x, y) { return L(mb.R, 3.4, x, y, 0); }); }
    if (t === 'glaive') poly([[0, -1], [-4, -1.5], [-12, 0.5], [-13, 2.5], [-6, 3], [0, 1.5]], mb, 3.8);
    if (t === 'halberd') { poly([[-2, -0.6], [-8, 0], [-2, 0.6]], mb, 4); poly([[-1, 1], [6, 1], [7, 6], [3, 7], [-2, 5]], mb, 3.7); poly([[0, -1], [2, -1], [1, -4]], mb, 3); }
  } else if (t === 'bow') {
    var yB = Math.round(K.cy + 3 + (K.sy - K.cy) * 0.5), E0 = [40 + K.twAt(yB) + 7, Math.max(2, K.ty - 1)], E1 = [36, K.H + 30], bd = [E1[0] - E0[0], E1[1] - E0[1]], bl = Math.sqrt(bd[0] * bd[0] + bd[1] * bd[1]), bnx = bd[1] / bl, bny = -bd[0] / bl, bulge = /long/.test(Wp.it.id) ? 13 : 10;
    for (var q = 0; q <= 1.0001; q += 0.006) { var bx = E0[0] + bd[0] * q + bnx * Math.sin(q * Math.PI) * bulge, by = E0[1] + bd[1] * q + bny * Math.sin(q * Math.PI) * bulge; for (var o = -0.9; o <= 0.9; o += 0.6) { var xx = X(bx + bnx * o), yy = by + bny * o; K.P(xx, yy, L(mh.R, 3.4 + o * (mir ? 1 : -1) * 1.2, xx, yy, 0)); } }
    GP.seg(K, X(E0[0]), E0[1], X(E1[0]), E1[1], 0.4, function () { return 0xb8b0a0; });
  } else if (t === 'xbow') {
    seg(0, 34, 1.4, mh); var lb = at(4, -9), rb2 = at(4, 9), mid = at(2.5, 0); GP.seg(K, X(lb[0]), lb[1], X(mid[0]), mid[1], 0.9, function (x, y) { return L(mb.R, 3.6, x, y, 0); }); GP.seg(K, X(mid[0]), mid[1], X(rb2[0]), rb2[1], 0.9, function (x, y) { return L(mb.R, 3, x, y, 0); });
    var st2 = at(11, 0); GP.seg(K, X(lb[0]), lb[1], X(st2[0]), st2[1], 0.35, function () { return 0xb8b0a0; }); GP.seg(K, X(rb2[0]), rb2[1], X(st2[0]), st2[1], 0.35, function () { return 0xb8b0a0; });
  }
  var ub = held ? (t === 'staff' ? 6 : -4) : sc0 > 0 ? Math.max(2, sc0 * 0.35) : 12;
  if (Wp.ex.blood) GP.blood(K, X(Math.round(at(ub, 0)[0])), Math.round(at(ub, 0)[1]), held ? 5 : 3, 0.2);
  if (Wp.glint) GP.sparkle(K, Wp.glint, [[X(Math.round(at(ub, 0)[0])), Math.round(at(ub, 0)[1])]]);
  if (held) { // the hand around the shaft: bare, in a leather glove or in a gauntlet
    var yF = Math.round(K.sy + 25), uF = (yF - ay0) / uy, cF = at(uF, 0), fx = X(cF[0]), B = K.GX && K.GX.body, hv = B && /plate|splint/.test(B.style || ''), HR = hv ? B.m1.R : B ? K.LD : K.SK;
    for (var yy = yF - 4; yy <= yF + 4; yy++) for (var xx = Math.floor(fx - 4); xx <= fx + 4; xx++) { var ex2 = (xx + 0.5 - fx) / 3.3, ey2 = (yy + 0.5 - yF) / 3.9, rr2 = ex2 * ex2 + ey2 * ey2; if (rr2 > 1) continue;
      var v = 3.5 - ex2 * (mir ? -1 : 1) * 0.9 - ey2 * 0.7 + (rr2 > 0.72 ? -1.1 : 0) + ((yy - yF + 4) % 2 === 1 && Math.abs(ex2) < 0.75 && yy > yF - 3 ? -0.9 : 0); K.P(xx, yy, L(HR, v, xx, yy, 0.3)); }
    K.P(Math.round(fx + (mir ? 2 : -2)), yF - 4, HR[Math.min(HR.length - 1, 5)]); K.P(Math.round(fx + (mir ? 1 : -1)), yF - 4, HR[4]); // the thumb over the fingers
    K.feat.push('hand');
  }
  K.feat.push('g:weapon:' + t + ':' + mb.k + (mir ? ':rs' : ':ls'));
};

// ---------------------------------------------------------------- in front: the shield, a dagger on the strap, a whip at the hip
// v0.9.13: the second tincture of divided arms on a painted shield (cx, top: the shield's centre line and top; e: distance to the rim)
GP.divIn = function (d, x, y, cx, top, e, round) {
  var u = x + 0.5 - cx, v = y + 0.5 - (top + (round ? 15 : 14));
  switch (d) {
    case 'pale': return u >= 0; case 'fess': return v >= 0; case 'bend': return u - v * 0.8 > 0; case 'quarter': return (u >= 0) !== (v >= 0);
    case 'chevron': return v > -2 - Math.abs(u) * 0.9 && v < 4 - Math.abs(u) * 0.9; case 'cross': return Math.abs(u) < 2 || Math.abs(v) < 2;
    case 'saltire': return Math.abs(Math.abs(u) - Math.abs(v) * 0.85) < 1.6; case 'bordure': return e < 3.6; case 'chief': return y < top + 8;
  }
  return false;
};
GP.front = function (GX, K) {
  var S = GX.shield, P = K.P, L = K.L, H = K.H, sy = K.sy, ls = GP.lside(GX);
  [GX.weapon, GX.shield ? null : GX.off].forEach(function (Wp, i) {
    if (!Wp) return; var mir = i === 1 ? !ls : ls;
    if (GP.HELD[Wp.t]) { GP.weapon(Wp, K, mir, true); return; }
    var X = function (x) { return mir ? 79 - x : x; };
    if (Wp.t === 'dagger' || Wp.t === 'hxbow') { var x0 = 50, y0 = sy + 8; GP.seg(K, X(x0), y0, X(x0 - 5), y0 + 14, 1.3, function (x, y, tt, s) { return L(GP.mat('dleather').R, 2.6 + s * (mir ? -1 : 1), x, y, 0.3); }); GP.seg(K, X(x0 + 0.6), y0 - 1.5, X(x0 + 2), y0 - 6, 0.85, function (x, y, tt) { return L(Wp.mg.R, 3 + (Math.floor(tt * 5) % 2 ? -0.6 : 0.4), x, y, 0); }); GP.seg(K, X(x0 - 2.4), y0 - 0.8, X(x0 + 3), y0 + 1, 0.7, function (x, y) { return L(Wp.mt.R, 4, x, y, 0); }); K.P(X(x0 + 2), y0 - 7, Wp.mt.R[5]); if (Wp.glow) GP.sparkle(K, Wp.glow, [[X(x0 - 3), y0 + 10]]); K.feat.push('g:weapon:dagger:' + Wp.mb.k); }
    if (Wp.t === 'whip') { for (var r = 0; r < 3; r++) for (var a = 0; a < 40; a++) { var an = a / 40 * Math.PI * 2, x = Math.round(X(58) + Math.cos(an) * (4 + r)), y = Math.round(94 + Math.sin(an) * (3 + r * 0.6)); P(x, y, L(K.LE, 3.2 - Math.sin(an) * 1.2, x, y, 0)); } K.feat.push('g:weapon:whip'); }
    if (Wp.t === 'sling') { for (var a2 = 0; a2 < 12; a2++) P(X(56 + a2 % 3), 92 + a2, K.LE[(a2 & 1) ? 4 : 2]); K.feat.push('g:weapon:sling'); }
  });
  if (!S) return;
  var m = S.m, rim = S.rim, cx = Math.round(Math.min(66, 40 + K.sw - 9)), top = sy + (S.round ? 10 : 7);
  var inS, rad;
  if (S.round) { var ccy = top + 15, R = 14; inS = function (x, y) { var d = Math.sqrt(Math.pow(x + 0.5 - cx, 2) + Math.pow(y + 0.5 - ccy, 2)); return d < R ? R - d : -1; }; rad = function (x, y) { return [(x + 0.5 - cx) / R, (y + 0.5 - ccy) / R]; }; }
  else { var hw = 12.5, mid = top + 15; inS = function (x, y) { var dx = Math.abs(x + 0.5 - cx), tp = top + Math.pow(dx / hw, 2) * 1.5; if (y < tp) return -1; var w = y < mid ? hw : hw * Math.sqrt(Math.max(0, 1 - Math.pow((y - mid) / 21, 2))); if (dx >= w) return -1; return Math.min(w - dx, y - tp + 0.5); }; rad = function (x, y) { return [(x + 0.5 - cx) / hw, (y - mid) / 20]; }; }
  var xa = cx - 16, xb = cx + 17;
  for (var y = top - 2; y < H; y++) for (var x = xa; x < xb; x++) {
    var e = inS(x, y); if (e < 0) continue; var q = rad(x, y), v = 3.2 - q[0] * 0.9 - q[1] * 0.4;
    if (e < 1.4) { P(x, y, L(rim.R, 4 - q[0] * 1.2 + (e < 0.6 ? -1 : 0), x, y, 0.2)); continue; }
    if (S.painted) { v += S.mw.tex(x, y) * 0.25; P(x, y, L((S.m2 && GP.divIn(S.div, x, y, cx, top, e, S.round) ? S.m2 : m).R, v, x, y, 0.35)); } else P(x, y, L(m.R, v + m.tex(x, y) * 0.8, x, y, m.d));
    if (!S.round && ((x + y) % 11 === 0) && e > 2 && !S.painted && m.k === 'wood') K.BL(x, y, 0x0a0806, 0.2);
  }
  for (var y2 = top - 2; y2 < H; y2++) for (var x2 = xa; x2 < xb; x2++) if (inS(x2, y2) >= 0 && inS(x2 - 1, y2) < 0) { P(x2 - 1, y2, 0x0a080c); K.BL(x2 - 2, y2, 0x0a080c, 0.45); } // the shield's left edge and its shadow on the body
  if (S.round) { for (var j = -3; j <= 3; j++) for (var i = -3; i <= 3; i++) { var rr = Math.sqrt(i * i + j * j); if (rr > 3.2) continue; P(cx + i, top + 15 + j, L(rim.R, 4.4 - (i + j) * 0.35 - (rr > 2.4 ? 1 : 0), cx + i, top + 15 + j, 0)); } if (S.ex.spikes) { P(cx, top + 14, rim.R[6]); P(cx - 1, top + 13, rim.R[6]); } }
  else { for (var k = 0; k < 4; k++) { P(cx - 9 + k * 6, top + 1, rim.R[6]); } if (S.ex.spikes) for (var j2 = -2; j2 <= 2; j2++) for (var i2 = -2; i2 <= 2; i2++) if (Math.abs(i2) + Math.abs(j2) <= 2) P(cx + 1 + i2, top + 13 + j2, rim.R[Math.abs(i2) + Math.abs(j2) === 0 ? 6 : 4 - i2]); }
  if (S.emb) { var em = S.embM ? S.embM : S.emb === 'sun' ? GP.mat('gold') : S.emb === 'hound' ? GP.mat('bone') : S.painted ? GP.mat('bone') : GP.mat(S.k === 'gold' ? 'black' : 'gold'); GP.glyph(K, S.emb, cx + 1, top + (S.round ? 8 : 12), S.emb === 'sun' && S.k === 'gold' ? 0xfff0b0 : em.R[5], em.R[1]); }
  if (S.ex.blood) GP.blood(K, cx, top + 14, 9, 0.08);
  if (S.glint) GP.sparkle(K, S.glint, [[cx - 6, top + 6], [cx + 5, top + 20]]);
  K.feat.push('g:shield:' + (S.round ? 'round' : 'heater') + ':' + (S.painted ? 'painted' : m.k));
};

// ---------------------------------------------------------------- the master's view: what the hero has on (independent of what the portrait shows)
GP.say = function (c) {
  var W = GP.worn(c), out = [], nm = function (it) { return String(G.N.itemName ? G.N.itemName(it) : (I[it.id] || {}).name || '').toLowerCase(); };
  if (W.head) out.push('на голове ' + nm(W.head)); if (W.face) out.push('на лице ' + nm(W.face)); if (W.cloak) out.push('плащ: ' + nm(W.cloak)); if (W.neck) out.push('на шее ' + nm(W.neck));
  if (W.shield) out.push('щит: ' + nm(W.shield)); if (W.weapon) out.push('оружие: ' + nm(W.weapon)); if (W.off) out.push('во второй руке: ' + nm(W.off));
  return out.join('; ');
};
var _say = G.DR.say; G.DR.say = function (c) { var s = _say.apply(this, arguments); try { var g = GP.say(c); if (g) s += '; ' + g; } catch (e) {} return s; };

// ---------------------------------------------------------------- things the master gives by a free name become wearable when they clearly are
GP.wearBase = function (name) {
  var n = GP.norm(name); if (!n || /(обломок|осколок|обрыв|клочок|кусок|лоскут|чертеж|рисун|карта|письм|портрет|кукл|игрушк)/.test(n)) return '';
  if (/(^|[^а-я])(шлем|шишак|каск|бацинет|барбют|салад|армет|топфхельм|шапел|капелин)/.test(n)) return /кольчуж/.test(n) ? 'mail_coif' : /(закрыт|глух|забрал)/.test(n) ? 'great_helm' : /кожан/.test(n) ? 'leather_cap' : /(шапел|капелин)/.test(n) ? 'kettle_hat' : 'iron_helm';
  if (/(^|[^а-я])(шляп)/.test(n)) return 'wide_hat'; if (/(^|[^а-я])(шапк|колпак|берет|чепец)/.test(n)) return 'wool_cap';
  if (/(^|[^а-я])(капюшон|клобук)/.test(n)) return /кольчуж/.test(n) ? 'mail_coif' : 'hood_cowl';
  if (/(^|[^а-я])(маск|личин)/.test(n)) return 'face_mask';
  if (/(^|[^а-я])(плащ|накидк|епанч|пелерин|бурнус)/.test(n)) return 'travel_cloak';
  return '';
};
// a longer free name that only starts like one of the plain wearables («Маска чумного доктора») keeps its own name: it goes the free way below
var _item = G.P.item; G.P.item = function (s) { var r = _item.apply(this, arguments); if (r && GP.ITEMS[r] && r !== s && G.P.norm(I[r].name) !== G.P.norm(s)) return null; return r; };
var _val = G.P.validate; G.P.validate = function (st, tags) {
  var out = _val.apply(this, arguments);
  try { (out.apply || []).forEach(function (e, i) { if (e.k !== 'item+' || !e.custom || e.quest || e.keep) return; var b = GP.wearBase(e.custom.name); if (!b || !I[b]) return; out.apply[i] = { k: 'item+', id: b, qty: 1, magic: { bonus: 0, name: String(e.custom.name).slice(0, 40), desc: e.custom.desc || '' }, stolen: e.stolen }; }); } catch (er) {}
  return out;
};
})();
