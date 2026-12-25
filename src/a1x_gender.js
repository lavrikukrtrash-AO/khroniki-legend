// a1x_gender (v0.5.1): hero gender (Russian grammatical agreement) and the appearance model shared by creation, the sheet editor, the engine texts and the master prompts.
G.GN = {};
G.GN.LIST = { m: 'Мужчина', f: 'Женщина', n: 'Не указывать / иное' };
G.GN.of = function (c) { return c && (c.gender === 'f' || c.gender === 'n') ? c.gender : 'm'; };
// G.GN.f(c, 'вошёл', 'вошла', 'вошло') — third form optional, else the slash form
G.GN.f = function (c, m, f, n) { var g = G.GN.of(c); return g === 'f' ? f : g === 'n' ? (n !== undefined ? n : m) : m; };
G.GN.pron = function (c) { var g = G.GN.of(c); return g === 'f' ? 'она' : g === 'n' ? 'они' : 'он'; };
G.GN.cls = function (c) { var n = G.R.CLASSES[c.cls].name; if (G.GN.of(c) !== 'f') return n; return { fighter: 'Воительница', rogue: 'Плутовка', wizard: 'Волшебница', cleric: 'Жрица', ranger: 'Следопыт', warlock: 'Колдунья' }[c.cls] || n; };
G.GN.bg = function (c) { var n = G.R.BACKGROUNDS[c.bg].name; if (G.GN.of(c) !== 'f') return n; return { acolyte: 'Послушница', deserter: 'Дезертир', leech: 'Ученица чумного лекаря', convict: 'Беглая каторжница', puppeteer: 'Бродячая кукольница', scribe: 'Изгнанная книжница', gravedigger: 'Могильщица', smuggler: 'Речная контрабандистка', noble: 'Опальная дворянка', hunter: 'Лесная охотница', informer: 'Бывшая осведомительница Инквизиции', urchin: 'Чумная сирота' }[c.bg] || n; };
// rewrite engine-written texts composed for a male hero
G.GN.PAIRS = [
  ['заражён', 'заражена'], ['парализован', 'парализована'], ['Ты стабилен', 'Ты стабильна'], ['Ты ушёл', 'Ты ушла'],
  ['построил', 'построила'], ['каким королём ты будешь', 'какой королевой ты будешь'], ['перешёл черту', 'перешла черту'],
  ['ты видел', 'ты видела'], ['как беглеца', 'как беглянку'], ['в тебе своего', 'в тебе свою'], ['запомнит тебя таким', 'запомнит тебя такой']
];
G.GN.fix = function (c, s) {
  s = String(s == null ? '' : s); var g = G.GN.of(c); if (g === 'm' || !s) return s;
  G.GN.PAIRS.forEach(function (p) { if (s.indexOf(p[0]) < 0) return; var to = g === 'f' ? p[1] : (/^(ты|Ты) /.test(p[0]) ? p[0] + '(-а)' : p[0]); s = s.split(p[0]).join(to); });
  return s;
};
// ---- appearance
G.AP = {};
G.AP.MIN_AGE = 18; G.AP.MAX_AGE = 90; G.AP.DEF_AGE = 28; G.AP.MARKS_MAX = 140;
G.AP.FIELDS = [
  { k: 'age', grp: 'base', name: 'Возраст', num: true, opts: [[18, '18'], [22, '22'], [28, '28'], [35, '35'], [45, '45'], [60, '60']] },
  { k: 'body', grp: 'base', name: 'Телосложение', opts: [['thin', 'худощавое'], ['lean', 'стройное'], ['avg', 'обычное'], ['strong', 'крепкое'], ['muscular', 'мускулистое'], ['full', 'полное']] },
  { k: 'height', grp: 'base', name: 'Рост', opts: [['short', 'низкий'], ['mid', 'средний'], ['tall', 'высокий']] },
  { k: 'shoulders', grp: 'base', name: 'Плечи', opts: [['narrow', 'узкие'], ['mid', 'обычные'], ['broad', 'широкие']] }, // v0.9.7
  { k: 'hairColor', grp: 'hair', name: 'Цвет волос', opts: [['black', 'чёрные'], ['dark', 'тёмно-русые'], ['brown', 'каштановые'], ['red', 'рыжие'], ['copper', 'медные'], ['blond', 'светлые'], ['ash', 'пепельные'], ['grey', 'седые'], ['white', 'белые'], ['shaved', 'нет (бритая голова)']] },
  { k: 'hairLen', grp: 'hair', name: 'Длина волос', opts: [['bald', 'наголо'], ['short', 'короткие'], ['mid', 'до плеч'], ['long', 'длинные']] },
  { k: 'hairStyle', grp: 'hair', name: 'Причёска', opts: [['loose', 'распущенные'], ['side', 'на косой пробор'], ['back', 'зачёсанные назад'], ['messy', 'растрёпанные'], ['curly', 'кудри'], ['tail', 'хвост'], ['braid', 'коса'], ['twin', 'две косы'], ['bun', 'пучок'], ['shaved', 'выбритые виски'], ['mohawk', 'ирокез']] },
  { k: 'eyes', grp: 'face', name: 'Цвет глаз', opts: [['brown', 'карие'], ['hazel', 'ореховые'], ['grey', 'серые'], ['blue', 'голубые'], ['green', 'зелёные'], ['amber', 'янтарные'], ['violet', 'фиалковые'], ['black', 'чёрные'], ['odd', 'разные']] },
  { k: 'skin', grp: 'face', name: 'Кожа', opts: [['pale', 'бледная'], ['fair', 'светлая'], ['olive', 'смуглая'], ['tan', 'загорелая'], ['ruddy', 'обветренная'], ['ashen', 'землистая'], ['dark', 'тёмная']] },
  { k: 'face', grp: 'face', name: 'Форма лица', opts: [['plain', 'обычное'], ['oval', 'овальное'], ['round', 'круглое'], ['long', 'вытянутое'], ['sharp', 'острые скулы'], ['square', 'тяжёлая челюсть'], ['broad', 'широкое'], ['soft', 'мягкие черты'], ['gaunt', 'впалые щёки'], ['freckles', 'веснушки'], ['beard', 'борода'], ['stubble', 'щетина']] },
  // v0.9.7: scars and tattoos are two fields (a scar and a tattoo at once); old «tattoo_*» marks move to «tattoo» in G.AP.norm
  { k: 'marks', grp: 'marks', name: 'Шрамы и отметины', opts: [['none', 'нет'], ['scar_face', 'шрам через щёку'], ['scar_brow', 'шрам через бровь'], ['scar_lip', 'шрам на губе'], ['scar_chin', 'шрам на подбородке'], ['claws', 'следы когтей'], ['burns', 'ожоги'], ['brand', 'клеймо каторжника'], ['pox', 'оспины'], ['blind', 'бельмо на глазу'], ['mole', 'родинка']] },
  { k: 'tattoo', grp: 'marks', name: 'Татуировка', opts: [['none', 'нет'], ['face', 'узор на лице'], ['cheek', 'полосы на скулах'], ['brow', 'знак меж бровей'], ['neck', 'на шее'], ['arm', 'на руке']] },
  // v0.6.1.2: finer face details, expression, facial hair apart from the face shape, paint, headwear and small items
  { k: 'eyeShape', grp: 'face', name: 'Разрез глаз', opts: [['almond', 'обычный'], ['big', 'большие глаза'], ['narrow', 'узкий прищур'], ['hooded', 'тяжёлые веки'], ['tilted', 'раскосые']] },
  { k: 'brows', grp: 'face', name: 'Брови', opts: [['natural', 'обычные'], ['thick', 'густые'], ['thin', 'тонкие'], ['arched', 'дугой'], ['frown', 'сведённые']] },
  { k: 'nose', grp: 'face', name: 'Нос', opts: [['straight', 'прямой'], ['hooked', 'с горбинкой'], ['snub', 'курносый'], ['broad', 'широкий'], ['broken', 'перебитый']] },
  { k: 'lips', grp: 'face', name: 'Губы', opts: [['natural', 'обычные'], ['thin', 'тонкие'], ['full', 'полные']] },
  { k: 'mood', grp: 'face', name: 'Выражение лица', opts: [['calm', 'спокойное'], ['smile', 'улыбка'], ['smirk', 'усмешка'], ['stern', 'суровое'], ['angry', 'гневное'], ['cold', 'холодное'], ['sad', 'печальное'], ['weary', 'усталое']] },
  { k: 'beard', grp: 'hair', name: 'Борода и усы', male: true, opts: [['none', 'нет'], ['stubble', 'щетина'], ['moustache', 'усы'], ['goatee', 'бородка'], ['sideburns', 'бакенбарды'], ['short', 'короткая борода'], ['beard', 'борода'], ['forked', 'раздвоенная борода'], ['long', 'длинная борода']] },
  { k: 'paint', grp: 'marks', name: 'Раскраска', opts: [['none', 'нет'], ['kohl', 'подведённые глаза'], ['lips', 'подкрашенные губы'], ['war', 'боевая раскраска'], ['ash', 'пепельный знак на лбу']] },
  { k: 'head', grp: 'marks', name: 'Головной убор', opts: [['none', 'нет'], ['hood', 'капюшон'], ['circlet', 'обруч'], ['kerchief', 'платок'], ['headband', 'повязка на лбу']] },
  { k: 'acc', grp: 'marks', name: 'Украшения и мелочи', multi: 3, opts: [['earring', 'серьга'], ['earrings', 'серьги в обоих ушах'], ['nosering', 'кольцо в носу'], ['amulet', 'амулет на шнурке'], ['chain', 'цепочка'], ['eyepatch', 'повязка на глазу']] }
];
G.AP.GROUPS = [['base', 'Основа', 'Тело'], ['face', 'Лицо'], ['hair', 'Волосы'], ['marks', 'Приметы'], ['tone', 'Оттенки', 'Цвет']];
G.AP.BEARDISH = { beard: 1, stubble: 1, moustache: 1 };
// facial hair actually drawn: the separate field wins, else the old face option (saves before v0.6.1.2, NPC data)
G.AP.facial = function (a) { return a.beard && a.beard !== 'none' ? a.beard : G.AP.BEARDISH[a.face] ? a.face : 'none'; };
G.AP.TONES = [['hair', 'Волосы'], ['skin', 'Кожа'], ['eye', 'Глаза']];
G.AP.DEF = { age: 28, body: 'avg', height: 'mid', shoulders: 'mid', eyeShape: 'almond', tattoo: 'none', hairColor: 'dark', hairLen: 'mid', hairStyle: 'loose', eyes: 'grey', skin: 'fair', face: 'plain', marks: 'none', brows: 'natural', nose: 'straight', lips: 'natural', mood: 'calm', beard: 'none', paint: 'none', head: 'none', acc: [], tone: { hair: 0, skin: 0, eye: 0 }, custom: '' };
G.AP.field = function (k) { return G.AP.FIELDS.filter(function (f) { return f.k === k; })[0]; };
G.AP.label = function (k, v) { var f = G.AP.field(k); if (!f) return String(v); if (f.num) return String(v); if (f.multi) return (Array.isArray(v) ? v : [v]).map(function (x) { var o = f.opts.filter(function (y) { return y[0] === x; })[0]; return o ? o[1] : ''; }).filter(Boolean).join(', '); var o = f.opts.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : ''; };
// v0.6.2.2: a man's untouched hair is short (the shared shoulder-length default with a fringe read as a woman in pixel art)
G.AP.DEF_HAIR = { m: { hairLen: 'short', hairStyle: 'messy' }, f: { hairLen: 'mid', hairStyle: 'loose' } };
G.AP.swapHair = function (look, from, to) {
  var src = G.AP.DEF_HAIR[from === 'm' ? 'm' : 'f'], dst = G.AP.DEF_HAIR[to === 'm' ? 'm' : 'f'];
  if (look && src !== dst && look.hairLen === src.hairLen && look.hairStyle === src.hairStyle) { look.hairLen = dst.hairLen; look.hairStyle = dst.hairStyle; }
  return look;
};
G.AP.age = function (v) { v = parseInt(v, 10); if (!isFinite(v)) v = G.AP.DEF_AGE; return G.clamp(v, G.AP.MIN_AGE, G.AP.MAX_AGE); };
G.AP.cleanCustom = function (s) { return String(s == null ? '' : s).replace(/[\[\]<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, G.AP.MARKS_MAX); };
G.AP.norm = function (a, gender) {
  var o = Object.assign({}, G.AP.DEF, gender === 'm' ? G.AP.DEF_HAIR.m : null, a || {});
  if (typeof o.marks === 'string' && /^tattoo_(face|neck|arm)$/.test(o.marks)) { if (!o.tattoo || o.tattoo === 'none') o.tattoo = o.marks.slice(7); o.marks = 'none'; } // v0.9.7
  G.AP.FIELDS.forEach(function (f) {
    if (f.num) { o[f.k] = G.AP.age(o[f.k]); return; }
    if (f.multi) { var v = o[f.k], arr = Array.isArray(v) ? v : typeof v === 'string' && v ? [v] : [], seen = {};
      o[f.k] = arr.filter(function (x) { if (typeof x !== 'string' || seen[x] || !f.opts.some(function (y) { return y[0] === x; })) return false; seen[x] = 1; return true; }).slice(0, f.multi);
      if (seen.earring && seen.earrings) o[f.k] = o[f.k].filter(function (x) { return x !== 'earring'; });
      return; }
    if (!f.opts.some(function (x) { return x[0] === o[f.k]; })) o[f.k] = G.AP.DEF[f.k];
  });
  var t = o.tone && typeof o.tone === 'object' ? o.tone : {}; o.tone = {}; G.AP.TONES.forEach(function (x) { var v = parseInt(t[x[0]], 10); o.tone[x[0]] = isFinite(v) ? G.clamp(v, -3, 3) : 0; });
  o.custom = G.AP.cleanCustom(o.custom);
  if (o.hairColor === 'shaved') o.hairLen = 'bald';
  if (o.hairLen === 'bald') o.hairStyle = 'loose';
  if (gender === 'f' && (o.face === 'beard' || o.face === 'stubble' || o.face === 'moustache')) o.face = 'plain';
  if (gender === 'f') o.beard = 'none';
  return o;
};
G.AP.years = function (n) { var t = n % 100, u = n % 10; if (t >= 11 && t <= 14) return 'лет'; return u === 1 ? 'год' : u >= 2 && u <= 4 ? 'года' : 'лет'; };
G.AP.PHRASE = {
  brows: { thick: 'густые брови', thin: 'тонкие брови', arched: 'брови дугой', frown: 'брови сведены к переносице' },
  nose: { hooked: 'нос с горбинкой', snub: 'курносый нос', broad: 'широкий нос', broken: 'перебитый нос' },
  lips: { thin: 'тонкие губы', full: 'полные губы' },
  mood: { smile: 'лёгкая улыбка', smirk: 'кривая усмешка', stern: 'суровое выражение лица', angry: 'гневный, тяжёлый взгляд', cold: 'холодный, оценивающий взгляд', sad: 'печальный взгляд', weary: 'усталый вид, тени под глазами' },
  eyeShape: { big: 'большие глаза', narrow: 'узкий прищур', hooded: 'тяжёлые веки', tilted: 'раскосые глаза' },
  shoulders: { narrow: 'узкие плечи', broad: 'широкие плечи' },
  face: { oval: 'овальное лицо', round: 'круглое лицо', long: 'вытянутое лицо', square: 'тяжёлая челюсть', broad: 'широкое лицо', sharp: 'острые скулы', soft: 'мягкие черты', gaunt: 'впалые щёки', freckles: 'веснушки' },
  head: { hood: 'носит капюшон', circlet: 'тонкий обруч на голове', kerchief: 'платок на голове', headband: 'повязка на лбу' },
  eyes: { odd: 'разные глаза (один карий, другой голубой)' }
};
G.AP.describe = function (c) {
  var a = G.AP.norm(c.look, G.GN.of(c)), p = [], PH = G.AP.PHRASE, g = G.GN.of(c);
  var CW = function (k, form) { return G.AP.colWord ? G.AP.colWord(a, k, form) : ''; }; // v0.9.10: the player's own colours, in words
  p.push(a.age + ' ' + G.AP.years(a.age));
  p.push((G.AP.heightWord ? G.AP.heightWord(a) : G.AP.label('height', a.height)) + ' рост');
  var shw = G.AP.shWord ? G.AP.shWord(a) : PH.shoulders[a.shoulders];
  p.push(G.AP.label('body', a.body) + ' телосложение'); if (shw) p.push(shw);
  var fgs = G.AP.FIGSAY ? G.AP.FIGSAY(a, G.GN.of(c)) : ''; if (fgs) p.push(fgs);
  if (a.hairLen === 'bald') p.push('бритая голова');
  else p.push((CW('hair', 'pl') || G.AP.label('hairColor', a.hairColor)) + ' волосы, ' + G.AP.label('hairLen', a.hairLen) + (a.hairStyle !== 'loose' ? ', ' + G.AP.label('hairStyle', a.hairStyle) : ', распущенные'));
  var eA = CW('eye', 'pl'), eB = CW('eye2', 'pl');
  if (!eA && !eB) p.push(PH.eyes[a.eyes] || G.AP.label('eyes', a.eyes) + ' глаза');
  else { eA = eA || (a.eyes === 'odd' ? 'карие' : G.AP.label('eyes', a.eyes)); eB = eB || (a.eyes === 'odd' ? 'голубые' : eA); p.push(eA === eB ? eA + ' глаза' : 'разные глаза (' + eA + ' и ' + eB + ')'); }
  p.push((CW('skin', 'f') || G.AP.label('skin', a.skin)) + ' кожа');
  if (c.race === 'tiefling' && CW('horns', 'pl')) p.push('рога ' + CW('horns', 'pl'));
  if (a.face !== 'plain' && !(G.AP.BEARDISH[a.face] && a.beard !== 'none')) p.push(PH.face[a.face] || G.AP.label('face', a.face));
  if (a.beard !== 'none') p.push(G.AP.label('beard', a.beard));
  if (CW('beard', 'pl')) p.push((a.beard !== 'none' && g !== 'f' ? 'борода и брови ' : 'брови ') + CW('beard', 'pl'));
  ['eyeShape', 'brows', 'nose', 'lips', 'mood'].forEach(function (k) { if (PH[k][a[k]]) p.push(PH[k][a[k]]); });
  if (CW('lips', 'pl')) p.push('губы ' + CW('lips', 'pl'));
  if (G.AP.fineSay) G.AP.fineSay(a, g).forEach(function (x) { p.push(x); });
  if (a.marks !== 'none') p.push(G.AP.label('marks', a.marks));
  if (a.tattoo !== 'none') p.push('татуировка ' + ({ face: 'узором на лице', cheek: 'полосами на скулах', brow: 'знаком меж бровей', neck: 'на шее', arm: 'на руке' })[a.tattoo] + (CW('ink', 'gen') ? ', чернила ' + CW('ink', 'gen') + ' цвета' : ''));
  if (a.paint !== 'none') p.push(a.paint === 'ash' && CW('paint', 'gen') ? 'знак на лбу ' + CW('paint', 'gen') + ' цвета' : G.AP.label('paint', a.paint) + (a.paint === 'war' && CW('paint', 'gen') ? ' ' + CW('paint', 'gen') + ' цвета' : ''));
  if (a.head !== 'none') p.push(PH.head[a.head]);
  if (a.acc.length) p.push(G.AP.label('acc', a.acc));
  if (a.custom) p.push('особые приметы: ' + a.custom);
  return p.join('; ');
};
G.GN.context = function (c) {
  var g = G.GN.of(c), who = g === 'f' ? 'ЖЕНЩИНА (героиня). Обращайся к ней и описывай её в ЖЕНСКОМ роде: «ты вошла», «ты устала», «ты сама», «ты была»; существительные о ней — в женском роде («жрица», «королева», «странница»). NPC тоже обращаются к ней в женском роде («лекарка», «госпожа», «ты пришла»).'
    : g === 'n' ? 'пол не указан. Избегай форм, выдающих пол: настоящее время, безличные обороты («тебе удалось», «тебя охватывает усталость»), обращение по имени; не называй героя ни мужчиной, ни женщиной.'
    : 'МУЖЧИНА. Обращайся к нему и описывай его в МУЖСКОМ роде: «ты вошёл», «ты устал», «ты сам».';
  return 'ПОЛ ГЕРОЯ: ' + who + '\nВНЕШНОСТЬ ГЕРОЯ (взрослый человек): ' + G.AP.describe(c) + '. Пусть NPC и сцены иногда замечают её: взгляды, прозвища, сравнения.';
};
G.GN.anatomy = function (c) {
  var g = G.GN.of(c);
  return g === 'f' ? 'Героиня — взрослая женщина: описывай её тело соответственно (грудь, соски, бёдра, лоно, клитор…), обращайся к ней в женском роде («ты прижалась», «ты выгнулась»).'
    : g === 'n' ? 'Пол героя не указан: не описывай гениталии героя прямо и не используй слова, выдающие пол; сосредоточься на ощущениях, коже, дыхании, руках, губах и на теле партнёра; избегай родовых окончаний прошедшего времени о герое.'
    : 'Герой — взрослый мужчина: описывай его тело соответственно (член, бёдра, грудь…), обращайся к нему в мужском роде.';
};
G.AP.COLORS = { hairColor: { black: '#1b1410', dark: '#4a3322', brown: '#6b4226', red: '#a3451f', copper: '#b8642e', blond: '#c9a95a', ash: '#a8a08e', grey: '#9a9a96', white: '#e8e4da' }, eyes: { brown: '#5a3a1e', hazel: '#7a6030', grey: '#8a9099', blue: '#4f7fb0', green: '#4f8a55', amber: '#c08a2a', violet: '#7a5aa8', black: '#151010', odd: '#5a3a1e' }, skin: { pale: '#f0dccb', fair: '#e6c4a6', olive: '#c99b72', tan: '#b07f52', ruddy: '#d9a58a', ashen: '#b9ab98', dark: '#6e4a33' } };
G.AP.svg = function (c) {
  var a = G.AP.norm(c.look, G.GN.of(c)), g = G.GN.of(c), C = G.AP.COLORS;
  var hair = C.hairColor[a.hairColor] || '#4a3322', eye = C.eyes[a.eyes], skin = C.skin[a.skin] || '#e6c4a6';
  var w = { thin: 30, lean: 34, avg: 38, strong: 44, muscular: 48, full: 50 }[a.body] || 38;
  var top = { short: 70, mid: 58, tall: 46 }[a.height] || 58, cx = 100;
  var faceW = { gaunt: 22, broad: 30, sharp: 24 }[a.face] || 26;
  var s = ['<svg viewBox="0 0 200 260" width="120" height="156" xmlns="http://www.w3.org/2000/svg" aria-label="портрет">',
    '<rect x="0" y="0" width="200" height="260" rx="10" fill="#1c130d"/>',
    '<path d="M' + (cx - w - 14) + ' 260 Q' + (cx - w - 10) + ' ' + (top + 96) + ' ' + cx + ' ' + (top + 88) + ' Q' + (cx + w + 10) + ' ' + (top + 96) + ' ' + (cx + w + 14) + ' 260 Z" fill="#3a2a22" stroke="#5a4332"/>'];
  var bald = a.hairLen === 'bald';
  var hairLong = a.hairLen === 'long' ? top + 110 : a.hairLen === 'mid' ? top + 66 : top + 44;
  if (!bald) s.push('<path d="M' + (cx - faceW - 6) + ' ' + hairLong + ' Q' + (cx - faceW - 12) + ' ' + (top - 12) + ' ' + cx + ' ' + (top - 10) + ' Q' + (cx + faceW + 12) + ' ' + (top - 12) + ' ' + (cx + faceW + 6) + ' ' + hairLong + ' L' + (cx + faceW - 2) + ' ' + hairLong + ' Q' + (cx + faceW + 2) + ' ' + (top + 16) + ' ' + cx + ' ' + (top + 14) + ' Q' + (cx - faceW - 2) + ' ' + (top + 16) + ' ' + (cx - faceW + 2) + ' ' + hairLong + ' Z" fill="' + hair + '"/>');
  s.push('<rect x="' + (cx - 7) + '" y="' + (top + 50) + '" width="14" height="20" fill="' + skin + '"/>');
  s.push('<ellipse cx="' + cx + '" cy="' + (top + 30) + '" rx="' + faceW + '" ry="32" fill="' + skin + '" stroke="#0003"/>');
  if (!bald && a.hairLen !== 'short') s.push('<path d="M' + (cx - faceW) + ' ' + (top + 18) + ' Q' + cx + ' ' + (top - 6) + ' ' + (cx + faceW) + ' ' + (top + 18) + ' Q' + cx + ' ' + (top + 6) + ' ' + (cx - faceW) + ' ' + (top + 18) + ' Z" fill="' + hair + '"/>');
  else if (!bald) s.push('<path d="M' + (cx - faceW) + ' ' + (top + 14) + ' Q' + cx + ' ' + (top - 8) + ' ' + (cx + faceW) + ' ' + (top + 14) + ' L' + (cx + faceW) + ' ' + (top + 6) + ' Q' + cx + ' ' + (top - 12) + ' ' + (cx - faceW) + ' ' + (top + 6) + ' Z" fill="' + hair + '"/>');
  if (a.hairStyle === 'braid' && !bald) s.push('<path d="M' + (cx + faceW - 2) + ' ' + (top + 40) + ' q10 30 2 60" stroke="' + hair + '" stroke-width="7" fill="none" stroke-linecap="round"/>');
  if (a.hairStyle === 'bun' && !bald) s.push('<circle cx="' + cx + '" cy="' + (top - 8) + '" r="9" fill="' + hair + '"/>');
  if (a.hairStyle === 'tail' && !bald) s.push('<path d="M' + (cx - faceW - 4) + ' ' + (top + 26) + ' q-14 30 -6 56" stroke="' + hair + '" stroke-width="8" fill="none" stroke-linecap="round"/>');
  s.push('<circle cx="' + (cx - 10) + '" cy="' + (top + 28) + '" r="3" fill="' + eye + '"/><circle cx="' + (cx + 10) + '" cy="' + (top + 28) + '" r="3" fill="' + eye + '"/>');
  s.push('<path d="M' + (cx - 7) + ' ' + (top + 46) + ' Q' + cx + ' ' + (top + 49) + ' ' + (cx + 7) + ' ' + (top + 46) + '" stroke="#7a3b33" stroke-width="1.6" fill="none"/>');
  if (a.face === 'beard') s.push('<path d="M' + (cx - faceW + 4) + ' ' + (top + 36) + ' Q' + cx + ' ' + (top + 76) + ' ' + (cx + faceW - 4) + ' ' + (top + 36) + ' Q' + cx + ' ' + (top + 56) + ' ' + (cx - faceW + 4) + ' ' + (top + 36) + ' Z" fill="' + hair + '" opacity=".9"/>');
  if (a.face === 'stubble') s.push('<path d="M' + (cx - faceW + 6) + ' ' + (top + 40) + ' Q' + cx + ' ' + (top + 66) + ' ' + (cx + faceW - 6) + ' ' + (top + 40) + '" stroke="' + hair + '" stroke-width="5" opacity=".35" fill="none"/>');
  if (a.face === 'freckles') s.push('<g fill="#9a5a33" opacity=".7"><circle cx="' + (cx - 13) + '" cy="' + (top + 36) + '" r="1"/><circle cx="' + (cx - 9) + '" cy="' + (top + 38) + '" r="1"/><circle cx="' + (cx + 12) + '" cy="' + (top + 36) + '" r="1"/><circle cx="' + (cx + 8) + '" cy="' + (top + 38) + '" r="1"/></g>');
  if (a.marks === 'scar_face') s.push('<path d="M' + (cx + 12) + ' ' + (top + 22) + ' L' + (cx + 16) + ' ' + (top + 44) + '" stroke="#a8554a" stroke-width="2"/>');
  if (a.marks === 'scar_brow') s.push('<path d="M' + (cx - 14) + ' ' + (top + 16) + ' L' + (cx - 6) + ' ' + (top + 34) + '" stroke="#a8554a" stroke-width="2"/>');
  if (a.marks === 'burns') s.push('<path d="M' + (cx - faceW + 2) + ' ' + (top + 34) + ' q6 10 2 20 q8 -4 10 -14 Z" fill="#a0604a" opacity=".55"/>');
  if (a.marks === 'brand') s.push('<text x="' + (cx + 8) + '" y="' + (top + 40) + '" font-size="9" fill="#6b2a22">Ж</text>');
  if (a.marks === 'tattoo_face') s.push('<path d="M' + (cx - 18) + ' ' + (top + 30) + ' l4 3 l-4 3 M' + (cx - 20) + ' ' + (top + 33) + ' l8 0" stroke="#2b3a55" stroke-width="1.3" fill="none"/>');
  if (a.marks === 'tattoo_neck') s.push('<path d="M' + (cx - 6) + ' ' + (top + 62) + ' q6 4 12 0" stroke="#2b3a55" stroke-width="1.6" fill="none"/>');
  if (a.marks === 'tattoo_arm') s.push('<path d="M' + (cx + w - 2) + ' ' + (top + 130) + ' q6 8 0 16 q-6 8 0 16" stroke="#2b3a55" stroke-width="2" fill="none"/>');
  s.push('</svg>');
  return s.join('');
};
