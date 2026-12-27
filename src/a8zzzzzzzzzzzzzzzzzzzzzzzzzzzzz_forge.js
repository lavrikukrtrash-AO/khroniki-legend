// a8zzzzzzzzzzzzzzzzzzzzzzzzzzzzz_forge: v0.9.13 the look of the hero's gear, chosen by the player («Облик снаряжения»).
//  - Armour: its cut within its weight (a chain shirt can be reworked into scales, not into plate), the metal or leather, a paint or
//    tint (a palette colour or the player's own), the trim, a tabard (a colour or the court's arms), an emblem on the chest (signs,
//    the charges of heraldry or the court's arms), extras (spikes, skulls, fur, chains, runes, gems) and a finish (polished or
//    battle-worn). Helmets: shape within soft or metal, material, colour, trim, horns, plume, crest, wings, spikes, gems, runes, fur.
//    Cloaks: cloth or fur, colour, clasp metal and sign, a hood, fur collar. Shields: round or heater, wood or metal, a painted field,
//    the rim, an emblem or the court's arms (with the division of the field). Weapons: the blade's metal, the guard, the grip,
//    runes that glow, gems, spikes. Any item can get its own name.
//  - Only the look changes: armour class, damage and bonuses stay as they are. The work is paid by the hero to a craftsman in any
//    settlement; in the wilds only a name can be given. A forge in one of the court's lands (G.LD) does it for free; so does the
//    hero's own workshop in the hideout.
//  - it.look = { k, col, trim, ex: [...], emb, arms, tab, fin, style, shape, round, hood, clasp, grip, glow }: the portrait (G.GP)
//    reads it over what the item's name says; the master is told what the hero's gear looks like now.
(function () {
var GP = G.GP; if (!GP) return;
var GL = G.GL = {};
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var clean = function (s, n) { return String(s == null ? '' : s).replace(/<\/?[a-z][^>]*>/gi, '').replace(/[<>\[\]{}"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); };
var I = G.R.ITEMS;

// ---------------------------------------------------------------- the heraldic charges as small pixel glyphs (x light, o dark)
var GLY = {
  ch_raven: ['..xx.', '.xxox', 'xxxx.', '.xxx.', 'x.x..'], ch_rose: ['.x.x.', 'xxxxx', '.xox.', 'xxxxx', '.x.x.', '..x..'], ch_sword: ['..x..', '..x..', '..x..', '..x..', 'xxxxx', '..x..', '..x..'],
  ch_crown: ['x.x.x', 'xxxxx', 'xoxox', 'xxxxx'], ch_tower: ['x.x.x', 'xxxxx', '.xxx.', '.xox.', '.xxx.'], ch_key: ['.xx.', 'x..x', '.xx.', '..x.', '..xx', '..x.', '..xx'],
  ch_boar: ['.....x', '.xxxx.', 'xxxxxx', 'xoxxx.', '.x..x.'], ch_oak: ['.xxx.', 'xxxxx', 'xxxxx', '.xxx.', '..x..', '..x..'], ch_fish: ['.xx..x', 'xxoxxx', '.xx..x'],
  ch_hammer: ['xxxxx', 'xxxxx', '..x..', '..x..', '..x..'], ch_wheat: ['..x..', '.xxx.', 'x.x.x', '.xxx.', '..x..', '..x..'], ch_snake: ['.xxx', 'x...', '.xx.', '...x', 'xxx.'],
  ch_candle: ['..x..', '..x..', '.xxx.', '.xxx.', '.xxx.', 'xxxxx'], ch_bell: ['..x..', '.xxx.', '.xxx.', 'xxxxx', '..x..'], ch_stag: ['x.x.x.x', '.xx.xx.', '..xxx..', '..xox..', '...x...'],
  ch_anchor: ['..x..', '.xxx.', '..x..', '..x..', 'x.x.x', '.xxx.']
};
Object.keys(GLY).forEach(function (k) { if (!GP.GLY[k]) GP.GLY[k] = GLY[k]; });
// a charge of the court's arms → a glyph
GL.CHG = { wolf: 'hound', raven: 'ch_raven', rose: 'ch_rose', sword: 'ch_sword', crown: 'ch_crown', tower: 'ch_tower', key: 'ch_key', skull: 'skull', sun: 'sun', moon: 'moon', star: 'star',
  boar: 'ch_boar', oak: 'ch_oak', fish: 'ch_fish', flame: 'flame', eye: 'eye', hammer: 'ch_hammer', wheat: 'ch_wheat', snake: 'ch_snake', candle: 'ch_candle', bell: 'ch_bell', stag: 'ch_stag', anchor: 'ch_anchor' };

// ---------------------------------------------------------------- what can be chosen
GL.PARTS = [['armor', 'Доспех'], ['head', 'Шлем'], ['cloak', 'Плащ'], ['shield', 'Щит'], ['weapon', 'Оружие']];
GL.MATRU = { steel: 'сталь', black: 'воронёная сталь', bronze: 'бронза', copper: 'медь', silver: 'серебрение', gold: 'позолота', bone: 'кость', obsidian: 'обсидиан', chitin: 'хитин', crystal: 'хрусталь',
  leather: 'кожа', dleather: 'тёмная кожа', hide: 'шкура', cloth: 'сукно', fur: 'мех', feather: 'перья', wood: 'дерево' };
GL.MATADJ = { steel: 'стальной', black: 'воронёной стали', bronze: 'бронзовый', copper: 'медный', silver: 'посеребрённый', gold: 'позолоченный', bone: 'костяной', obsidian: 'обсидиановый', chitin: 'хитиновый', crystal: 'хрустальный',
  leather: 'кожаный', dleather: 'из тёмной кожи', hide: 'из шкур', cloth: 'суконный', fur: 'меховой', feather: 'из перьев', wood: 'деревянный' };
GL.MCOST = { steel: 2, black: 3, bronze: 3, copper: 3, silver: 6, gold: 9, bone: 4, obsidian: 8, chitin: 5, crystal: 9, leather: 2, dleather: 2, hide: 2, cloth: 1, fur: 3, feather: 3, wood: 1 };
GL.HARD = ['steel', 'black', 'bronze', 'copper', 'silver', 'gold', 'bone', 'obsidian', 'chitin'];
GL.SOFTM = ['leather', 'dleather', 'hide', 'cloth'];
GL.COLRU = { black: 'чёрный', white: 'белый', red: 'алый', wine: 'винный', blue: 'синий', sky: 'голубой', green: 'зелёный', yellow: 'жёлтый', orange: 'рыжий', violet: 'лиловый', grey: 'серый', brown: 'бурый', rust: 'ржавый' };
GL.COLGEN = { black: 'чёрного', white: 'белого', red: 'алого', wine: 'винного', blue: 'синего', sky: 'голубого', green: 'зелёного', yellow: 'жёлтого', orange: 'рыжего', violet: 'лилового', grey: 'серого', brown: 'бурого', rust: 'ржавого' };
GL.COLS = Object.keys(GL.COLRU);
GL.TRIMS = ['', 'gold', 'silver', 'bronze', 'copper', 'black', 'bone'];
GL.TRIMRU = { gold: 'золотая', silver: 'серебряная', bronze: 'бронзовая', copper: 'медная', black: 'воронёная', bone: 'костяная' };
GL.EXRU = { spikes: 'шипы', skulls: 'черепа', fur: 'мех', chains: 'цепи', runes: 'руны', gem: 'самоцветы', horns: 'рога', plume: 'плюмаж', crest: 'гребень', wings: 'крылья' };
GL.EX = { armor: ['spikes', 'skulls', 'fur', 'chains', 'runes', 'gem'], head: ['horns', 'plume', 'crest', 'wings', 'spikes', 'gem', 'runes', 'fur'], cloak: ['fur'], shield: ['spikes'], weapon: ['gem', 'spikes'] };
GL.MANAGED = ['spikes', 'skulls', 'fur', 'chains', 'runes', 'gem', 'horns', 'plume', 'crest', 'wings', 'blood', 'tabard', 'teeth', 'bones', 'ribs'];
GL.EMB = ['sun', 'moon', 'star', 'cross', 'eye', 'flame', 'skull', 'bolt', 'hound', 'gate', 'horns'].concat(Object.keys(GLY));
GL.EMBRU = { sun: 'солнце', moon: 'месяц', star: 'звезда', cross: 'крест', eye: 'око', flame: 'пламя', skull: 'череп', bolt: 'молния', hound: 'волк', gate: 'врата', horns: 'рога',
  ch_raven: 'ворон', ch_rose: 'роза', ch_sword: 'меч', ch_crown: 'корона', ch_tower: 'башня', ch_key: 'ключ', ch_boar: 'вепрь', ch_oak: 'дуб', ch_fish: 'рыба', ch_hammer: 'молот', ch_wheat: 'колос',
  ch_snake: 'змея', ch_candle: 'свеча', ch_bell: 'колокол', ch_stag: 'олень', ch_anchor: 'якорь', arms: 'герб двора' };
GL.FINRU = { polish: 'зеркальная полировка', worn: 'следы боёв' };
// armour cuts by weight: light, medium, heavy (D&D) — a cut only changes within its weight
GL.CLS = { padded: 'L', leather: 'L', studded: 'L', hide: 'M', chain_shirt: 'M', scale: 'M', breast: 'M', half: 'M', ring: 'H', chain_mail: 'H', splint: 'H', plate: 'H' };
GL.SID = { padded: 'padded', leather: 'leather', studded: 'studded', hide: 'hide', chain_shirt: 'chain_shirt', chain_mail: 'chain_mail', ring: 'ring_mail', scale: 'scale_mail', breast: 'breastplate', half: 'half_plate', splint: 'splint', plate: 'plate' };
GL.SOFTSTYLE = { padded: 1, leather: 1, studded: 1, hide: 1 };
GL.HSOFT = ['cap', 'wool', 'hat', 'hood']; GL.HMETAL = ['nasal', 'open', 'kettle', 'coif', 'great'];
GL.GLOW = { runes: '#7ac8ff', flame: '#ff7a2a' }; GL.GLOWRU = { runes: 'светящиеся руны', flame: 'огненная гравировка' };
GL.GRIPS = ['leather', 'dleather', 'cloth', 'silver', 'gold'];
GL.WOODEN = { staff: 1, club: 1, gclub: 1, bow: 1 };

// ---------------------------------------------------------------- what part an item is
GL.part = function (it) {
  var d = it && I[it.id]; if (!d) return '';
  if (d.kind === 'armor') return 'armor'; if (d.kind === 'shield') return 'shield'; if (d.kind === 'weapon') return 'weapon'; if (d.slot === 'head') return 'head'; if (d.slot === 'cloak') return 'cloak';
  return '';
};
GL.items = function (c) { return (c && c.inv || []).map(function (it, i) { return { it: it, i: i, p: GL.part(it) }; }).filter(function (x) { return x.p; }); };
GL.hex = function (s) { return typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : ''; };
GL.colOk = function (v) { return v === '' || own(GL.COLRU, v) || !!GL.hex(v); };
GL.styleOf = function (it) { return GP.styleOf(it.id); };
GL.styles = function (it) { var s0 = GL.styleOf(it), c = GL.CLS[s0]; return Object.keys(GL.CLS).filter(function (s) { return GL.CLS[s] === c; }); };
GL.mats = function (p, it, L) {
  if (p === 'armor') { var s = (L && L.style) || GL.styleOf(it); return GL.SOFTSTYLE[s] ? (s === 'padded' ? ['cloth', 'leather', 'dleather'] : s === 'hide' ? ['hide', 'leather', 'dleather'] : ['leather', 'dleather', 'hide']) : GL.HARD; }
  if (p === 'head') { var sh = (L && L.shape) || GL.shapeOf(it); return GL.HSOFT.indexOf(sh) >= 0 ? ['leather', 'dleather', 'cloth', 'fur'] : GL.HARD; }
  if (p === 'cloak') return ['cloth', 'fur', 'hide', 'dleather', 'feather'];
  if (p === 'shield') return ['wood', 'steel', 'black', 'bronze', 'silver', 'gold', 'bone'];
  if (p === 'weapon') { var t = GP.weaponSpec(it).t; return (GL.WOODEN[t] ? ['wood'] : []).concat(['steel', 'black', 'bronze', 'copper', 'silver', 'gold', 'bone', 'obsidian', 'crystal']); }
  return [];
};
GL.shapeOf = function (it) { var d = GP.HDEF[it.id]; var h = GP.headSpec(Object.assign({}, it, { look: null })); return h.shape || (d ? d[0] : 'open'); };
GL.shapes = function (it) { var s = GL.shapeOf(it); return GL.HSOFT.indexOf(s) >= 0 ? GL.HSOFT : GL.HMETAL.indexOf(s) >= 0 ? GL.HMETAL : [s]; };
GL.charge = function (a) { return a && GL.CHG[a.c] ? GL.CHG[a.c] : ''; };
GL.tinc = function (t) { var T = G.HQ && G.HQ.TINC[t]; return T ? T.col : ''; };
GL.tmat = function (t) { return t === 'or' ? GP.mat('gold') : t === 'argent' ? GP.mat('silver') : GP.mat('cloth', '', GL.tinc(t) || '#a3282a'); };
GL.armsOf = function (st) { try { var a = G.HQ && G.RL && G.RL.get(st) ? G.HQ.arms(st) : null; return a ? { d: a.d, t1: a.t1, t2: a.t2, c: a.c, tc: a.tc } : null; } catch (e) { return null; } };

// ---------------------------------------------------------------- a look: clean it
GL.norm = function (L, it) {
  if (!L || typeof L !== 'object' || Array.isArray(L)) return null; var p = GL.part(it); if (!p) return null; var o = {};
  var mats = GL.mats(p, it, { style: own(GL.CLS, L.style) && GL.styles(it).indexOf(L.style) >= 0 ? L.style : '', shape: L.shape });
  if (p === 'armor' && own(GL.CLS, L.style) && GL.styles(it).indexOf(L.style) >= 0 && L.style !== GL.styleOf(it)) o.style = L.style;
  if (p === 'head' && typeof L.shape === 'string' && GL.shapes(it).indexOf(L.shape) >= 0) o.shape = L.shape;
  mats = GL.mats(p, it, o);
  if (typeof L.k === 'string' && mats.indexOf(L.k) >= 0) o.k = L.k;
  if (L.col !== undefined && GL.colOk(L.col)) o.col = GL.hex(L.col) || L.col;
  if (L.trim !== undefined && GL.TRIMS.indexOf(L.trim) >= 0) o.trim = L.trim;
  if (Array.isArray(L.ex)) o.ex = L.ex.filter(function (e, i, A) { return (GL.EX[p] || []).indexOf(e) >= 0 && A.indexOf(e) === i; });
  if (L.arms && typeof L.arms === 'object' && G.HQ) { var a = L.arms; if (own(G.HQ.TINC, a.t1) && own(G.HQ.TINC, a.t2) && own(G.HQ.TINC, a.tc) && own(G.HQ.CH, a.c) && own(G.HQ.DIV, a.d)) o.arms = { d: a.d, t1: a.t1, t2: a.t2, c: a.c, tc: a.tc }; }
  if ((p === 'armor' || p === 'shield') && L.emb !== undefined && (L.emb === '' || (L.emb === 'arms' && o.arms) || GL.EMB.indexOf(L.emb) >= 0)) o.emb = L.emb;
  if (p === 'armor' && L.tab !== undefined && (L.tab === '' || (L.tab === 'arms' && o.arms) || GL.colOk(L.tab))) o.tab = GL.hex(L.tab) || L.tab;
  if ((p === 'armor' || p === 'head' || p === 'shield' || p === 'weapon') && (L.fin === '' || own(GL.FINRU, L.fin))) o.fin = L.fin;
  if (p === 'shield' && L.round !== undefined) o.round = L.round ? 1 : 0;
  if (p === 'cloak') { if (L.hood !== undefined) o.hood = L.hood ? 1 : 0; if (L.clasp !== undefined && /^(|eye|skull)$/.test(L.clasp)) o.clasp = L.clasp; }
  if (p === 'weapon') { if (typeof L.grip === 'string' && GL.GRIPS.indexOf(L.grip) >= 0) o.grip = L.grip; if (L.glow !== undefined && (L.glow === '' || own(GL.GLOW, L.glow))) o.glow = L.glow; }
  if (o.arms && o.emb !== 'arms' && o.tab !== 'arms') delete o.arms;
  return Object.keys(o).length ? o : null;
};
GL.colKey = function (v) { var h = GL.hex(v); if (h) { GP.COLHEX[h] = h; return h; } return own(GL.COLRU, v) ? v : ''; };

// ---------------------------------------------------------------- the portrait reads the look
var _ri = GP.readIt; GP.readIt = function (it, ownT) {
  var R = _ri.apply(this, arguments), L = it && it.look; if (!L || typeof L !== 'object') return R;
  try {
    if (L.k) { R.base = L.k; R.cover = ''; R.coverCol = ''; R.baseCol = ''; }
    if (L.col !== undefined) R.col = GL.colKey(L.col);
    if (L.trim !== undefined) R.trim = L.trim || '';
    if (Array.isArray(L.ex)) { GL.MANAGED.forEach(function (e) { if (e !== 'tabard') delete R.ex[e]; }); L.ex.forEach(function (e) { R.ex[e] = {}; }); delete R.ex.skullhelm; }
    if (L.fin === 'worn') R.ex.blood = {}; else if (L.fin !== undefined) delete R.ex.blood;
    if (L.tab !== undefined) delete R.ex.tabard;
  } catch (e) { if (G.DEBUG) throw e; }
  return R;
};
var embSet = function (b, L, key, keyM) {
  if (L.emb === undefined) return; if (!L.emb) { b[key] = ''; return; }
  if (L.emb === 'arms' && L.arms) { b[key] = GL.CHG[L.arms.c] || ''; b[keyM] = GL.tmat(L.arms.tc); return; }
  b[key] = L.emb;
};
var _as = GP.armorSpec; GP.armorSpec = function (it) {
  var L = it && it.look, b;
  if (L && L.style && GL.SID[L.style] && GL.CLS[L.style] === GL.CLS[GP.styleOf(it.id)]) { b = _as.call(this, Object.assign({}, it, { id: GL.SID[L.style] })); b.it = it; } else b = _as.apply(this, arguments);
  if (!L) return b;
  try {
    embSet(b, L, 'emblem', 'embM');
    if (L.tab !== undefined) { if (!L.tab) delete b.ex.tabard; else if (L.tab === 'arms' && L.arms) b.ex.tabard = { col: GL.colKey(GL.tinc(L.arms.t1)) }; else b.ex.tabard = { col: GL.colKey(L.tab) }; }
    if (L.fin === 'polish') b.polish = 1; else if (L.fin !== undefined) delete b.polish;
  } catch (e) { if (G.DEBUG) throw e; }
  return b;
};
var _hs = GP.headSpec; GP.headSpec = function (it) {
  var h = _hs.apply(this, arguments), L = it && it.look; if (!L) return h;
  try { if (L.shape) h.shape = L.shape; if (Array.isArray(L.ex) && L.ex.indexOf('horns') < 0) delete h.ex.horns; if (L.fin === 'polish' && h.ms && h.ms.metal) h.glint = h.glint || '#e8e4dc'; } catch (e) { if (G.DEBUG) throw e; }
  return h;
};
var _cs = GP.cloakSpec; GP.cloakSpec = function (it) {
  var c = _cs.apply(this, arguments), L = it && it.look; if (!L) return c;
  try { var D = GP.CDEF[it.id] || ['cloth', '#3a3030', 'bronze', ''];
    if (L.k || L.col !== undefined) { c.k = L.k || c.k; var ck = L.col !== undefined ? GL.colKey(L.col) : c.R.col; c.m = GP.mat(c.k, ck, !L.k && !ck && c.k === D[0] && c.k === 'cloth' ? D[1] : ''); }
    if (L.trim !== undefined) { c.mc = GP.mat(L.trim || D[2]); c.trim = L.trim ? GP.mat(L.trim) : null; }
    if (L.hood !== undefined) c.hood = !!L.hood; if (L.clasp !== undefined) c.clasp = L.clasp;
  } catch (e) { if (G.DEBUG) throw e; }
  return c;
};
var _ss = GP.shieldSpec; GP.shieldSpec = function (it) {
  var s = _ss.apply(this, arguments), L = it && it.look; if (!L) return s;
  try {
    if (L.round !== undefined) s.round = !!L.round;
    embSet(s, L, 'emb', 'embM');
    if (L.emb === 'arms' && L.arms) { var a = L.arms; s.painted = true; s.m = GP.mat('cloth', '', GL.tinc(a.t1)); s.mw = GP.mat('wood'); s.m2 = a.d === 'plain' ? null : GP.mat('cloth', '', GL.tinc(a.t2)); s.div = a.d; if (!L.trim) s.rim = GP.mat(a.t2 === 'or' ? 'gold' : a.t2 === 'argent' ? 'silver' : 'steel'); }
    if (L.fin === 'polish' && !s.painted) s.glint = s.glint || '#e8e4dc';
  } catch (e) { if (G.DEBUG) throw e; }
  return s;
};
var _ws = GP.weaponSpec; GP.weaponSpec = function (it) {
  var w = _ws.apply(this, arguments), L = it && it.look; if (!L) return w;
  try { if (L.grip) w.mg = GP.mat(L.grip); if (L.glow !== undefined) w.glow = L.glow ? GL.GLOW[L.glow] : (it.id === 'dawn_blade' ? '#ffe08a' : it.id === 'unholy_knife' ? '#c8182a' : ''); if (L.fin === 'polish') w.glint = w.glint || '#e8e4dc'; } catch (e) { if (G.DEBUG) throw e; }
  return w;
};
// the portrait's cache key: a new look is a new picture
var _sig = GP.sig; GP.sig = function (c) {
  var s = _sig.apply(this, arguments); if (!s) return s; try { var W = GP.worn(c), add = ['armor', 'head', 'cloak', 'shield', 'weapon', 'off'].map(function (p) { return W[p] && W[p].look ? p + '~' + GP.hash(JSON.stringify(W[p].look)) : ''; }).filter(Boolean).join('|'); return add ? s + '|' + add : s; } catch (e) { return s; }
};

// ---------------------------------------------------------------- in words (the master; the sheet)
GL.colWord = function (v) { var h = GL.hex(v); if (h) { var n = G.AP && G.AP.cname ? G.AP.cname(h, 'cloth') : null; return n && n.gen ? n.gen : 'особого'; } return GL.COLGEN[v] || ''; };
GL.say = function (it) {
  var L = it && it.look, p = GL.part(it); if (!L || !p) return ''; var out = [];
  if (L.style) out.push('перекованный как ' + (GP.SRU[L.style] || L.style));
  if (L.shape) out.push('форма: ' + (GP.HRU[L.shape] || L.shape));
  if (L.k) out.push(GL.MATRU[L.k] || L.k);
  if (L.col) out.push((p === 'shield' ? 'поле ' : p === 'cloak' ? '' : 'краска ') + GL.colWord(L.col) + ' цвета');
  if (L.trim) out.push((GL.TRIMRU[L.trim] || L.trim) + ' отделка');
  if (L.tab) out.push(L.tab === 'arms' ? 'табард в цветах герба двора' : 'табард ' + GL.colWord(L.tab) + ' цвета');
  if (L.emb) out.push((p === 'shield' ? 'на щите — ' : 'на груди — ') + (L.emb === 'arms' && L.arms && G.HQ ? 'герб двора (' + G.HQ.blazon(L.arms).replace(/; девиз.*$/, '').replace(/\.$/, '').toLowerCase() + ')' : GL.EMBRU[L.emb] || L.emb));
  if (L.ex && L.ex.length) out.push(L.ex.map(function (e) { return GL.EXRU[e] || e; }).join(', '));
  if (L.fin) out.push(GL.FINRU[L.fin]);
  if (L.round) out.push('круглый'); if (L.hood) out.push('с капюшоном'); if (L.clasp) out.push('застёжка со знаком: ' + (GL.EMBRU[L.clasp] || L.clasp));
  if (L.grip) out.push('рукоять: ' + (GL.MATRU[L.grip] || L.grip));
  if (L.glow) out.push(GL.GLOWRU[L.glow] + ' (украшение, не чары)');
  return out.join(', ');
};
var _gsay = GP.say; GP.say = function (c) {
  var s = _gsay.apply(this, arguments); try { var W = GP.worn(c), a = G.AP.norm(c.look, G.GN.of(c)), out = [];
    [['armor', 'доспех'], ['head', 'шлем'], ['cloak', 'плащ'], ['shield', 'щит'], ['weapon', 'оружие']].forEach(function (x) { var it = W[x[0]]; if (!it || !it.look) return; if (x[0] === 'armor' && a.armorVis === 'hide') return; var w = GL.say(it); if (w) out.push(x[1] + ' — ' + w); });
    if (out.length) s = (s ? s + '; ' : '') + 'облик снаряжения: ' + out.join('; '); } catch (e) { if (G.DEBUG) throw e; }
  return s;
};

// ---------------------------------------------------------------- the work: where, what it costs
GL.where = function (st) {
  var k = G.MAP.here(st); if (G.LD && G.LD.smithHere && G.LD.smithHere(st)) return { ok: true, free: true, who: 'кузня твоей земли' };
  try { if (G.HO && G.HO.here && G.HO.here(st)) { var h = G.HO.get(st); if (h && G.HO.lvl(h, 'workshop')) return { ok: true, free: true, who: 'твоя мастерская в убежище' }; } } catch (e) { if (G.DEBUG) throw e; }
  if (G.TW && G.TW.settled(k)) return { ok: true, free: false, who: 'местные мастера' };
  return { ok: false, why: 'в глуши нет ни кузнеца, ни портного — переделать вещь можно в любом поселении (дать имя можно и здесь)' };
};
GL.same = function (a, b) { return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); };
GL.price = function (it, L0, L1) {
  L0 = L0 || {}; L1 = L1 || {}; var c = 0, d = function (f) { return !GL.same(L0[f], L1[f]); };
  if (d('style')) c += 8; if (d('shape')) c += 4; if (d('k')) c += L1.k ? GL.MCOST[L1.k] || 2 : 1; if (d('col')) c += 1; if (d('trim')) c += L1.trim ? (L1.trim === 'gold' ? 5 : L1.trim === 'silver' ? 4 : 2) : 0;
  if (d('tab')) c += L1.tab ? 2 : 0; if (d('emb') || (L1.emb === 'arms' && d('arms'))) c += L1.emb ? (L1.emb === 'arms' ? 3 : 2) : 0; if (d('fin')) c += L1.fin ? 1 : 0;
  var e0 = L0.ex || [], e1 = L1.ex || []; e1.forEach(function (e) { if (e0.indexOf(e) < 0) c += e === 'gem' ? 6 : 2; });
  if (d('round')) c += 3; if (d('hood')) c += 1; if (d('clasp')) c += L1.clasp ? 1 : 0; if (d('grip')) c += L1.grip === 'gold' ? 4 : L1.grip === 'silver' ? 3 : 1; if (d('glow')) c += L1.glow ? 10 : 0;
  var B = I[it.id] || {}; if (it.bonus || B.rarity && B.rarity !== 'common') c = Math.ceil(c * 1.5); // the master is careful with an enchanted thing
  return c;
};
// apply: o = { look, name }: {ok, why, cost, say}
GL.apply = function (st, idx, o) {
  var c = st && st.pc; if (!c) return { ok: false, why: 'нет героя' }; if (st.combat && !st.combat.over) return { ok: false, why: 'в бою не до кузни — сначала закончи бой' };
  var it = c.inv[idx]; if (!it || !GL.part(it)) return { ok: false, why: 'эту вещь не переделать' }; o = o || {};
  var L0 = GL.eff(it), L1 = o.look === undefined ? L0 : o.look === null ? null : GL.norm(o.look, it), nm = o.name !== undefined ? clean(o.name, 40) : undefined;
  var reset = o.look === null && !!it.look, lookCh = reset || (o.look !== undefined && o.look !== null && !GL.same(L0, L1)), nameCh = nm !== undefined && nm !== (it.mname || '') && !(nm === '' && !it.mname);
  if (!lookCh && !nameCh) return { ok: false, why: 'ничего не изменилось' };
  var cost = 0, w = null;
  if (lookCh) { w = GL.where(st); if (!w.ok) return { ok: false, why: w.why }; cost = w.free || reset ? 0 : GL.price(it, L0, L1); if ((c.gold || 0) < cost) return { ok: false, why: 'работа стоит ' + cost + ' зол., у тебя ' + (c.gold || 0), cost: cost }; }
  var before = G.N.itemName(it);
  if (lookCh) { c.gold = (c.gold || 0) - cost; if (L1) it.look = L1; else delete it.look; }
  if (nameCh) { if (nm) it.mname = nm; else delete it.mname; }
  var now = G.N.itemName(it), desc = GL.say(it), msg = '⚒ ' + (lookCh ? (w && w.free ? 'Даром переделали' : 'Мастера переделали') + ' вещь «' + before + '»' + (cost ? ' за ' + cost + ' зол.' : '') : 'Новое имя вещи') + (nameCh ? ' — теперь это «' + now + '»' : '') + (lookCh && desc ? ': ' + desc : '') + '.';
  if (Array.isArray(st.log)) st.log.push({ t: 'sys', s: msg });
  if (Array.isArray(st.history)) st.history.push({ role: 'user', content: '[ДВИЖОК] Герой ' + (lookCh ? 'отдал мастерам переделать снаряжение — ' : 'дал вещи имя — ') + '«' + now + '»' + (nameCh && before !== now ? ' (прежде: ' + before + ')' : '') + (desc ? ': ' + desc : '') + '. Только облик: свойства вещи прежние. Описывай героя так.' });
  if (G.DM.autosave) try { G.DM.autosave(st); } catch (e) {}
  return { ok: true, cost: cost, say: (lookCh ? 'Готово' + (cost ? ' — ' + cost + ' зол.' : '') : 'Имя дано') };
};
GL.cur = function (it, L) {
  var p = GL.part(it), clone = Object.assign({}, it, { look: L && Object.keys(L).length ? L : null }), o = { p: p };
  try {
    if (p === 'armor') { var b = GP.armorSpec(clone); o.k = b.k; o.col = b.R.col || ''; o.trim = b.trim || ''; o.style = b.style; o.emb = b.emblem || ''; o.tab = b.ex.tabard ? (b.ex.tabard.col || 'red') : ''; o.ex = (GL.EX.armor).filter(function (e) { return !!b.ex[e]; }); o.fin = b.polish ? 'polish' : b.ex.blood ? 'worn' : ''; }
    if (p === 'head') { var h = GP.headSpec(clone); o.k = h.sk; o.col = h.R.col || ''; o.trim = h.R.trim || ''; o.shape = h.shape; o.ex = GL.EX.head.filter(function (e) { return !!h.ex[e]; }); o.fin = h.ex.blood ? 'worn' : ''; }
    if (p === 'cloak') { var cl = GP.cloakSpec(clone); o.k = cl.k; o.col = (L && L.col !== undefined) ? L.col : cl.R.col || ''; o.trim = (L && L.trim !== undefined) ? L.trim : cl.R.trim || ''; o.hood = cl.hood ? 1 : 0; o.clasp = cl.clasp || ''; o.ex = GL.EX.cloak.filter(function (e) { return !!cl.ex[e]; }); }
    if (p === 'shield') { var s = GP.shieldSpec(clone); o.k = s.k; o.col = s.R.col || ''; o.trim = s.R.trim || ''; o.round = s.round ? 1 : 0; o.emb = s.emb || ''; o.ex = GL.EX.shield.filter(function (e) { return !!s.ex[e]; }); o.fin = s.ex.blood ? 'worn' : ''; }
    if (p === 'weapon') { var w = GP.weaponSpec(clone); o.k = w.k; o.col = w.R.col || ''; o.trim = w.R.trim || ''; o.t = w.t; o.ex = GL.EX.weapon.filter(function (e) { return !!w.ex[e]; }); o.fin = w.ex.blood ? 'worn' : ''; o.glow = L && L.glow !== undefined ? L.glow : ''; o.grip = L && L.grip || ''; }
  } catch (e) { if (G.DEBUG) throw e; }
  if (L && L.emb === 'arms') o.emb = 'arms'; if (L && L.tab === 'arms') o.tab = 'arms';
  return o;
};
// the look the item has now (its own look, or what its name and make give), as a clean look: the editor starts from it, the price counts from it
GL.eff = function (it, L) { var o = GL.cur(it, L === undefined ? it.look : L); delete o.p; delete o.t; if (L === undefined && it.look && it.look.arms) o.arms = it.look.arms; else if (L && L.arms) o.arms = L.arms; return GL.norm(o, it) || {}; };
// ---------------------------------------------------------------- the hero's byname («Железная Ирис», «Вороново Крыло»): the player's choice, the master uses it
GL.nickOk = function (s) { var v = clean(s, 30).replace(/[^A-Za-zА-Яа-яЁё0-9' -]/g, '').replace(/\s+/g, ' ').trim(); return v.length >= 2 ? v : ''; };
GL.nick = function (st, s) {
  var c = st && st.pc; if (!c) return { ok: false, why: 'нет героя' }; var v = s ? GL.nickOk(s) : ''; if (s && !v) return { ok: false, why: 'прозвище — от 2 букв' };
  if ((c.nick || '') === v) return { ok: false, why: 'ничего не изменилось' }; var was = c.nick || ''; if (v) c.nick = v; else delete c.nick;
  if (Array.isArray(st.log)) st.log.push({ t: 'sys', s: v ? '✎ Прозвище героя: «' + v + '»' : '✎ Прозвище забыто' });
  if (Array.isArray(st.history)) st.history.push({ role: 'user', content: '[ДВИЖОК] ' + (v ? 'У героя теперь прозвище «' + v + '»' + (was ? ' (прежде «' + was + '»)' : '') + ': так его зовут те, кто о нём слышал. Можно звать так, когда это к месту.' : 'Игрок убрал прозвище героя' + (was ? ' «' + was + '»' : '') + ': больше так не зови.') });
  return { ok: true, say: v ? 'прозвище: «' + v + '»' : 'прозвище убрано' };
};
var _ctx = G.PR.context; G.PR.context = function (st) { var s = _ctx.apply(this, arguments); try { var n = st && st.pc && st.pc.nick ? GL.nickOk(st.pc.nick) : ''; if (n) { var line = 'ПРОЗВИЩЕ ГЕРОЯ: «' + n + '» — так героя зовут люди, кто о нём слышал.', end = s.indexOf('=== КОНЕЦ КОНТЕКСТА'); s = end >= 0 ? s.slice(0, end) + line + '\n' + s.slice(end) : s + '\n' + line; } } catch (e) { if (G.DEBUG) throw e; } return s; };
var _mig = G.DM.migrate; G.DM.migrate = function (x) { var r = _mig.apply(this, arguments); try { if (r && r.pc) { if (r.pc.nick !== undefined) { var n = GL.nickOk(r.pc.nick); if (n) r.pc.nick = n; else delete r.pc.nick; }
  (r.pc.inv || []).forEach(function (it) { if (it && it.look !== undefined) { var L = GL.norm(it.look, it); if (L) it.look = L; else delete it.look; } }); } } catch (e) { if (G.DEBUG) throw e; } return r; };
GL.DOC = 'Облик снаряжения героя (металл, краска, отделка, табард, герб, шипы, имя вещи) выбирает игрок в «Гардеробе» → «Облик снаряжения»; движок сообщит. Это только вид: свойства вещи прежние. Описывай героя так, как сказано в «облике снаряжения».';
G.PR.SYSTEM = G.PR.SYSTEM + '\n' + GL.DOC;
})();
