/* Состояние, текст, разбор сценария и его исполнение (без графики: этот файл проверяется в Node) */

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* ---------- палитры героя ---------- */
const R6 = s => s.split(' ').map(x => '#' + x);
const SKINS = [['Фарфор', R6('3c2450 76508a b088b4 dcb8cf f6dfe4 fffafa')], ['Светлая', R6('4a1f38 8a3f55 c9727a eda69a fccfb8 fff0df')], ['Загар', R6('3a1a2c 6e3340 a55a50 cf8866 e9ae84 ffd6aa')], ['Бронза', R6('2a1526 4f2836 7c4543 a5664f c78a63 eab488')], ['Тёмная', R6('1a0e1c 32192a 542c32 7a463c a06a50 cc9a74')], ['Андроид', R6('2f2a58 5f5c9a 9c9cd0 cdd3ee edf2fc ffffff')]];
const HAIRC = [['Ночь', R6('0c0c1c 181a30 2a2e4a 434a6c 687498 a8b8d4')], ['Уголь', R6('0c0a10 1c1822 322c38 504858 7c7286 b8b0c4')], ['Каштан', R6('1c0e10 38201c 5c382c 845640 b08058 dcb890')], ['Медь', R6('3a0c14 701c20 b03c24 e07030 f8ac50 ffe49c')], ['Пшеница', R6('4a2820 7c4c2c b07c3c dcac58 f8d888 fff6cc')], ['Пепел', R6('2c2c44 50526c 7c8098 aab0c4 d4d8e6 ffffff')], ['Фуксия', R6('2c1420 6c2454 a83c84 e064b0 ff9cd0 ffd8f0')], ['Бирюза', R6('0a2230 10424e 187070 2ca890 6cdcae c8ffdc')], ['Небо', R6('101c48 1c3c80 2c68b8 4c9ce0 8cd0f8 dcf6ff')], ['Лайм', R6('0c2c1c 185028 2c8034 5cb83c a0e460 e8ffb0')], ['Лаванда', R6('24183c 48306c 74509c a47cc8 d0b0ec f4e4ff')], ['Алый', R6('2c0814 5c0c20 98182c d03038 f86858 ffc0a0')]];
const CLOTH = [['Слива', R6('160e22 281a36 40294c 5c4066 7c5c86 a88cb0')], ['Уголь', R6('0c0c14 1a1a26 2c2c3c 444658 666a80 9ca2b8')], ['Бирюза', R6('0a2230 10424e 187070 2ca890 6cdcae c8ffdc')], ['Янтарь', R6('3c1008 7c2410 b84818 e87c28 ffb04c ffdc90')], ['Вино', R6('24080f 4c1020 7c1c30 ac3044 d8606c f8a8a4')], ['Океан', R6('0c1430 182c58 285088 407cb4 70b0d8 b8e4f4')], ['Лес', R6('0c1c18 18382c 2c5c40 4c8858 80b878 c4e4a8')], ['Молоко', R6('3c3450 70688c a8a0bc d4cce0 f0ecf6 ffffff')], ['Роза', R6('3c1430 74285c b04488 e070b0 f8a4cc ffdcec')], ['Лимон', R6('4c3010 8c6014 c89820 ecc83c fce878 fffcd0')], ['Кирпич', R6('281014 50201c 803828 b05c3c d88c5c f4c494')], ['Мята', R6('14302c 285850 48887c 78b8a4 acdcc8 e4fcf0')]];
const IRIS = [['Янтарь', R6('3c1808 8c4410 d88820 fcc850 fff4c0')], ['Бирюза', R6('0c2c34 14585c 209090 54d8c0 c8fff0')], ['Синий', R6('0c1440 1c3888 3070d0 70b4f8 dcf2ff')], ['Зелёный', R6('0c2414 1c5424 389434 80d060 e4ffc0')], ['Карий', R6('1c0c0c 44201c 7c4028 b87848 f0c898')], ['Серый', R6('1c1c30 444860 7c849c b4bccc f0f4fc')], ['Фиолет', R6('20103c 482478 7c44b8 b484ec ecd8ff')], ['Алый', R6('300810 701020 c02838 f87068 ffd8c8')]];
const LIPS = [['Свои', '#c45c60'], ['Вишня', '#b01c3c'], ['Роза', '#e06c90'], ['Слива', '#702058'], ['Коралл', '#f06850'], ['Чёрный', '#281828']];
const HAIR = [['tail', 'Хвост'], ['bob', 'Каре'], ['long', 'Длинные'], ['wavy', 'Волны'], ['pixie', 'Пикси'], ['slick', 'Зачёс'], ['messy', 'Вихры'], ['curly', 'Кудри'], ['braid', 'Коса'], ['buns', 'Пучки'], ['under', 'Андеркат'], ['buzz', 'Ёжик'], ['bald', 'Без волос']];
const FIT = [['vest', 'Жилет'], ['apron', 'Фартук'], ['jacket', 'Куртка'], ['turtle', 'Водолазка'], ['hoodie', 'Худи'], ['suit', 'Костюм'], ['haori', 'Хаори']];
const LOOKS = ['Мягкое', 'Дерзкое', 'Открытое', 'Спокойное', 'Волевое', 'Тёплое'];
const MARKS = [[null, 'Нет'], ['freckles', 'Веснушки'], ['mole', 'Родинка'], ['scar', 'Шрам'], ['plaster', 'Пластырь'], ['implant', 'Имплант'], ['tears', 'Слёзы-тату']];
const BEARD = [[null, 'Нет'], ['stubble', 'Щетина'], ['stache', 'Усы'], ['goatee', 'Эспаньолка'], ['full', 'Борода']];
const WEAR = [[null, 'Нет'], ['round', 'Круглые'], ['square', 'Оправа'], ['shades', 'Тёмные'], ['patch', 'Повязка'], ['visor', 'Визор'], ['mono', 'Монокль'], ['hairpin', 'Заколка'], ['cat', 'Кошачьи'], ['cap', 'Кепка']];
const EARS = [[null, 'Нет'], ['hoop', 'Кольца'], ['stud', 'Гвоздики'], ['lemon', 'Лимоны'], ['choker', 'Чокер'], ['phones', 'Наушники'], ['scarf', 'Платок']];
const HERO0 = { name: 'Яна', sex: 1, look: 0, skin: 1, hair: 0, hc: 0, tips: 7, iris: 0, fit: 0, c1: 0, c2: 2, lips: 0, mark: 0, beard: 0, wear: 0, ear: 0 };
const HERO1 = { name: 'Марк', sex: 0, look: 3, skin: 1, hair: 6, hc: 2, tips: 2, iris: 1, fit: 0, c1: 1, c2: 3, lips: 0, mark: 0, beard: 0, wear: 0, ear: 0 };
const pick = (r, a) => a[Math.floor(r() * a.length)];
function randomLook(r, sex) {
  const n = a => Math.floor(r() * a.length), hc = n(HAIRC);
  const look = sex ? Math.floor(r() * 3) : 3 + Math.floor(r() * 3);
  return { name: pick(r, HERO_NAMES[sex]), sex, look, skin: Math.floor(r() * 5), hair: sex ? n(HAIR.slice(0, 11)) : pick(r, [1, 3, 4, 5, 6, 7, 10, 11, 12]), hc, tips: r() < .45 ? n(HAIRC) : hc, iris: n(IRIS), fit: n(FIT), c1: n(CLOTH), c2: n(CLOTH), lips: sex && r() < .5 ? n(LIPS) : 0, mark: r() < .4 ? n(MARKS) : 0, beard: !sex && r() < .5 ? n(BEARD) : 0, wear: r() < .4 ? n(WEAR) : 0, ear: r() < .5 ? n(EARS) : 0 };
}

/* ---------- состояние ---------- */
const newState = () => ({ v: 1, hero: { ...HERO0 }, own: null, night: 0, money: 300, f: { grach: 0, teta: 0, iskra: 0, savva: 0, exam: 0, truth: 0 }, rel: { tamara: 30, savva: 14 }, rom: {}, met: {}, dr: {}, buy: {}, tree: 1, stats: { n: 0, perfect: 0, tips: 0, cut: 0 }, served: {}, phase: 'night', log: [], snap: null, seed: 1 + Math.floor(Math.random() * 1e9), dated: null });
let S = newState();
const relOf = id => S.rel[id] || 0, romOf = id => S.rom[id] || 0;
const relLevel = id => { let l = 0; REL.forEach((r, i) => { if (relOf(id) >= r[0]) l = i; }); return l; };
const relName = id => S.f.love === id ? 'Вместе' : S.met[id] ? REL[relLevel(id)][1] : REL[0][1];
function addRel(id, n) { if (!id || id === 'hero') return; const a = relLevel(id); S.rel[id] = clamp(relOf(id) + n, 0, 100); return relLevel(id) - a; }
const loveNeed = id => 6 + romOf(id) * 7;
const canDate = id => S.met[id] && romOf(id) >= 1 && relOf(id) >= 18;

/* ---------- промилле ---------- */
const ABV = { vodka: .4, gin: .45, rumw: .4, rumd: .4, tequila: .4, bourbon: .45, rye: .45, scotch: .43, islay: .46, cognac: .4, triple: .4, campari: .25, aperol: .11, vermr: .16, vermd: .18, coffee: .2, marasc: .32, chart: .55, violet: .2, prosec: .11 };
const grams = mix => Object.entries(mix).reduce((s, [k, v]) => s + (ABV[k] || 0) * v * .789, 0);
const tolerance = id => (GUEST[id] || { w: 44 }).w;
const drOf = id => S.dr[id] || 0;
const drLevel = id => { const d = drOf(id); return d < .3 ? 0 : d < .8 ? 1 : d < 1.5 ? 2 : 3; };
const DRN = ['трезв', 'навеселе', 'пьян', 'в хлам'], DRF = ['трезва', 'навеселе', 'пьяна', 'в хлам'];
const FEM = new Set(['iskra', 'teta', 'yuno', 'tamara', 'gvozd', 'ada']);
const isFem = id => id === 'own' ? !!(S.own && S.own.sex) : id === 'hero' ? !!S.hero.sex : FEM.has(id);
const drName = id => (isFem(id) ? DRF : DRN)[drLevel(id)];

/* ---------- текст ---------- */
const forms = (s, sex, osex) => s.replace(/<(°?)([^|<>]*)\|°?([^|<>]*)>/g, (_, g, m, f) => (g ? osex : sex) ? f : m);
function txt(s) {
  const n = S.hero.name, o = S.own ? S.own.name : 'Гость';
  return forms(s, S.hero.sex, S.own ? S.own.sex : 0).replace(/%n/g, n).replace(/%N/g, n.toUpperCase()).replace(/%o/g, o);
}
const VOW = 'аеёиоуыэюяАЕЁИОУЫЭЮЯ', isV = c => VOW.includes(c);
const syll = w => w.replace(/([аеёиоуыэюя])(?=[бвгджзйклмнпрстфхцчшщ][аеёиоуыэюя])/gi, '$1-');
const stretch = (w, n) => { for (let i = w.length - 1; i >= 0; i--) if (isV(w[i])) return w.slice(0, i + 1) + ('-' + w[i].toLowerCase()).repeat(n) + w.slice(i + 1); return w; };
const mapWords = (s, fn) => { let i = 0; return s.replace(/[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g, w => fn(w, i++)); };
const endAdd = (s, a) => s.replace(/([.!?…]+)$/, (m) => ', ' + a + m);

/* Речь пьяного гостя: у каждого своя */
function slur(id, s, lvl) {
  if (lvl < 1 || s === '…' || s.length < 4) return s;
  const r = rng(hash(id + s) + lvl), hic = (t, w) => { const p = t.split(' '); if (p.length < 3) return t; const k = 1 + Math.floor(r() * (p.length - 1)); p.splice(k, 0, w); return p.join(' '); };
  const some = (t, k, f, min = 4) => mapWords(t, w => w.length >= min && r() < k ? f(w) : w);
  const slack = t => lvl >= 3 ? hic(some(t, .22, w => stretch(w, 1)), '…ик…') : t;
  switch (id) {
    case 'iskra': return lvl === 1 ? some(s, .22, w => w.toUpperCase()) : lvl === 2 ? s.toUpperCase().replace(/\./g, '!') : hic(some(s.toUpperCase(), .3, w => stretch(w, 2).toUpperCase()), 'ИК!');
    case 'grach': { const k = [0, .16, .34, .5][lvl]; const t = s.replace(/([а-яё,]) (?=[а-яё])/gi, (m, a) => r() < k ? a.replace(',', '') + '… ' : m); return lvl >= 3 ? some(t, .15, w => stretch(w, 1)) : t; }
    case 'teta': { const t = some(s, [0, .06, .14, .24][lvl], w => (w[0] + '-').repeat(lvl > 1 ? 2 : 1) + w.toLowerCase()); return t + [` [хмель: ${20 + hash(s) % 20}%]`, ` [хмель: ${50 + hash(s) % 25}%]`, ' [хмель: 146%]'][lvl - 1]; }
    case 'yuno': { const t = lvl > 1 ? some(s, .2 + .12 * lvl, w => stretch(w, lvl - 1)) : s; return lvl === 1 ? t.replace(/([.!?])$/, '$1 ♪') : '♪ ' + (lvl === 3 ? hic(t, 'ля-ля') : t) + ' ♪'; }
    case 'krein': { let n = 0; return mapWords(s, w => w.length > (lvl === 3 ? 4 : 6) && (lvl > 1 || n++ < 1) ? syll(w) : w); }
    case 'savva': { const t = lvl > 1 ? some(s, .12 * lvl, w => stretch(w, 1)) : s; return slack(r() < .75 ? endAdd(t, 'голубчик') : t) + (lvl > 1 && r() < .6 ? ' Ха-ха!' : ''); }
    case 'tamara': { const w = pick(r, lvl > 2 ? ['Штормит…', 'Крен на левый борт…', 'Кто трогал горизонт?'] : ['Так держать!', 'Полный вперёд!', 'Семь футов!', 'Отдать концы!']); return r() < .4 + lvl * .15 ? (r() < .5 ? w + ' ' + s : s + ' ' + w) : slack(s); }
    case 'marko': { const v = ['па-дам', 'ба-ду', 'ша-ба-да', 'дзынь', 'ду-ва']; let t = s.replace(/, /g, m => r() < .25 + lvl * .2 ? `, ${pick(r, v)}, ` : m); if (t === s || lvl > 1) t += ' ' + pick(r, ['Па-дам.', 'Ба-да-ба.', 'Ша-ба-да…']); return lvl > 2 ? some(t, .2, w => stretch(w, 1)) : t; }
    case 'gvozd': { const t = lvl > 1 ? some(s, .1 * lvl, w => stretch(w, 1)) : s; return t + (r() < .35 + lvl * .15 ? ' ' + pick(r, lvl > 1 ? ['Люблю вас всех…', '*шмыг*', 'Эх, родные…'] : ['Эх…', 'Душа-то поёт.']) : ''); }
    case 'ada': { const n = ['(прим.: ик)', '(прим.: устно)', '(прим.: очень)', '(прим.: не для протокола)', '(см. выше)']; const t = s.replace(/, /g, m => r() < .2 * lvl ? ` ${pick(r, n)}, ` : m); return t === s || lvl > 2 ? s.replace(/([.!?…]+)$/, m => ` ${pick(r, n)}${m}`) : t; }
    case 'boris': return pick(r, lvl > 1 ? ['АКЦИЯ! ', 'ТОЛЬКО СЕГОДНЯ: ', 'Б-Б-БЕСПЛАТНО! '] : ['РЕКЛАМНАЯ ПАУЗА. ', 'ДЗЫНЬ! ', '']) + some(s, .1 * lvl, w => (w[0] + '-').repeat(2) + w.toUpperCase());
    default: return slack(lvl > 1 ? some(s, .18, w => stretch(w, 1)) : s.replace(/\.$/, '…'));
  }
}

/* ---------- разбор сценария ---------- */
const WHOID = c => c === 'o' ? 'own' : (WHO[c] || [])[0];
function parseScript(src) {
  const L = src.split('\n').map(s => s.trim()).filter(Boolean); let i = 0;
  const err = m => { throw new Error(`сценарий, «${L[i]}»: ${m}`); };
  const who = c => WHOID(c) || err('кто это: ' + c);
  function block(stop) {
    const out = [];
    while (i < L.length) {
      const l = L[i];
      if (stop && stop(l)) return out;
      i++;
      if (l[0] === '*') out.push({ t: 'say', who: null, text: l.slice(1).trim() });
      else if (l === '-') out.push({ t: 'leave', who: null });
      else if (/^-[a-z]$/.test(l)) out.push({ t: 'leave', who: who(l[1]) });
      else if (l[0] === '+') { const [w, p] = l.slice(1).split(' '); out.push({ t: 'enter', who: who(w), pos: p || 'center' }); }
      else if (l[0] === '?') {
        const m = l.match(/^\?(\w+) ([^|]+?)(?: \| (.*))?$/) || err('заказ'); const o = { t: 'order', id: m[1], want: m[2].trim(), ticket: m[3] || '', sec: {}, alt: [] };
        while (L[i] !== '=end') {
          const h = (L[i] || '').match(/^=(\w+)(?: (.*))?$/) || err('ждал =секцию'); i++;
          const b = block(x => /^=\w+/.test(x)); if (h[1] === 'alt') o.alt.push([h[2].split(',').map(x => x.trim()), b]); else o.sec[h[1]] = b;
        }
        i++; out.push(o);
      } else if (l === '{}' || l === '{else}' || l === '[]') { i--; err('лишняя закрывающая метка'); }
      else if (l[0] === '{') {
        const n = { t: 'if', c: l.slice(1, -1).trim(), a: null, b: [] };
        n.a = block(x => x === '{}' || x === '{else}'); if (L[i] === '{else}') { i++; n.b = block(x => x === '{}'); } if (L[i] !== '{}') err('нет {}'); i++; out.push(n);
      } else if (l[0] === '[') {
        i--; const n = { t: 'choice', opts: [] };
        while (L[i] !== '[]') {
          const m = (L[i] || '').match(/^\[(?:♥(\w) )?(.+)\]$/) || err('вариант'); i++;
          n.opts.push({ love: m[1] ? who(m[1]) : null, text: m[2], body: block(x => x[0] === '[') });
        }
        i++; out.push(n);
      } else if (l[0] === '!') { const [op, a, b] = l.slice(1).split(' '); if (!['flag', 'add', 'rel', 'dr', 'sfx', 'tut', 'love'].includes(op)) err('команда'); out.push({ t: 'op', op, a: op === 'rel' || op === 'dr' ? who(a) : a, b }); }
      else if (l[0] === '@') { const [op, a, b] = l.slice(1).split(' '); out.push({ t: 'sub', op, a: op === 'more' ? who(a) : a, b }); }
      else {
        const m = l.match(/^([a-z])(?:\.(\w+))? (.+)$/) || err('не понял строку'); out.push({ t: 'say', who: who(m[1]), ex: m[2] || 'norm', text: m[3] });
      }
    }
    if (stop) err('блок не закрыт'); return out;
  }
  return block(null);
}
function test(c) {
  return c.split('&&').every(p => {
    p = p.trim(); let m; const val = k => k.startsWith('rel.') ? relOf(WHOID(k[4])) : k.startsWith('rom.') ? romOf(WHOID(k[4])) : k.startsWith('dr.') ? drLevel(WHOID(k[3])) : +S.f[k] || (S.f[k] ? 1 : 0);
    if (m = p.match(/^([\w.]+)>=(\d+)$/)) return val(m[1]) >= +m[2];
    if (m = p.match(/^love=(\w+)$/)) return S.f.love === m[1];
    return p[0] === '!' ? !val(p.slice(1)) : !!val(p);
  });
}

/* ---------- исполнение ---------- */
const CACHE = new Map();
const compile = s => { if (!CACHE.has(s)) CACHE.set(s, parseScript(s)); return CACHE.get(s); };
const SCRIPT = { mood: { perfect: 8, ok: 6, alt: 5, zero: 4, mid: 2, bad: -3, cut: 4 } };

function* run(nodes) {
  for (const n of nodes) switch (n.t) {
    case 'say': if (n.who && n.who !== 'hero') S.cur = n.who; yield { t: 'say', who: n.who, ex: n.ex, text: n.who && n.who !== 'hero' && !n.raw ? slur(n.who, txt(n.text), drLevel(n.who)) : txt(n.text), dr: n.who ? drLevel(n.who) : 0 }; break;
    case 'enter': S.met[n.who] = 1; S.cur = n.who; yield { t: 'enter', who: n.who, pos: n.pos }; break;
    case 'leave': yield { t: 'leave', who: n.who }; break;
    case 'if': yield* run(test(n.c) ? n.a : n.b); break;
    case 'op': yield* op(n); break;
    case 'choice': {
      const k = yield { t: 'choice', opts: n.opts.map(o => ({ text: txt(o.text), love: o.love, open: !o.love || relOf(o.love) >= loveNeed(o.love) })) };
      const o = n.opts[k]; if (o.love) { S.rom[o.love] = romOf(o.love) + 1; addRel(o.love, 8); yield { t: 'heart', who: o.love }; }
      yield* run(o.body); break;
    }
    case 'order': {
      const res = yield { t: 'order', who: n.who || null, want: n.want, ticket: txt(n.ticket) };
      const k = settle(res, n); yield { t: 'served', res, key: k };
      const alt = k === 'alt' && n.alt.find(a => a[0].includes(res.rec));
      const body = alt ? alt[1] : k === 'perfect' ? n.sec.perfect || n.sec.ok : n.sec[k] || (k === 'cut' ? null : k === 'zero' ? n.sec.ok : k === 'alt' ? n.sec.mid : n.sec.mid) || null;
      if (body) yield* run(body); else if (k === 'cut' && S.cur && MORE[S.cur]) yield { t: 'say', who: S.cur, ex: MORE[S.cur].ex[0], text: txt(MORE[S.cur].cut), dr: drLevel(S.cur) };
      break;
    }
    case 'sub': yield* sub(n); break;
  }
}
function* op(n) {
  const { a, b } = n;
  if (n.op === 'flag') S.f[a] = 1;
  else if (n.op === 'add') { S.f[a] = (+S.f[a] || 0) + +b; if (GUEST[a]) addRel(a, 5 * b); }
  else if (n.op === 'rel') { const d = addRel(a, +b); if (d) yield { t: 'level', who: a, d }; }
  else if (n.op === 'love') { S.f.love = a; addRel(a, 25); yield { t: 'heart', who: a, big: 1 }; }
  else if (n.op === 'dr') S.dr[a] = b[0] === '=' ? +b.slice(1) : Math.max(drOf(a), +b);
  else yield { t: n.op, name: a };
}
/* Расчёт за стакан: деньги, отношения, промилле */
function settle(res, n) {
  const w = S.cur; let k = res.kind; S.stats.n++;
  if (k === 'cut') { S.stats.cut++; if (w) { S.dr[w] = Math.max(0, drOf(w) - .35); addRel(w, 4); } return k; }
  if (w) { S.dr[w] = drOf(w) + (res.grams || 0) / tolerance(w); addRel(w, SCRIPT.mood[k] || 0); }
  const tip = { perfect: 32, ok: 18, alt: 16, zero: 10, mid: 6, bad: 0 }[k] || 0;
  S.money += tip; S.stats.tips += tip; res.tip = tip;
  if (k === 'perfect') S.stats.perfect++;
  if (res.rec && k !== 'bad') S.served[res.rec] = Math.max(S.served[res.rec] || 0, res.score);
  if (res.lemon && S.tree >= 5) S.f.usedlemon = 1; else if (n.id === 'e3') S.f.usedlemon = 0;
  return k;
}
function* sub(n) {
  if (n.op === 'more') { const m = MORE[n.a]; if (m) yield* more(n.a, m); }
  else if (n.op === 'love') { const l = S.f.love; if (l && LOVE_FRI[l]) yield* run(compile(LOVE_FRI[l])); }
  else if (n.op === 'own' && S.own) yield* run(compile(ownVisit(+n.a)));
}
const guestMore = id => id === 'own' ? (t => ({ ask: t.more, ex: ['smile', 'laugh', 'warm'], ok: [t.ok, t.ok, t.ok], mid: t.mid, bad: t.bad, cut: t.cut, no: t.no }))(TEMPER[S.own.temper]) : MORE[id];
/* «Ещё по одной»: гость просит добавку, пока хозяин стойки согласен */
function* more(id, m, max = 3) {
  const r = rng(hash(id + S.night) + S.seed);
  for (let i = 0; i < max; i++) {
    const l = drLevel(id), a = Math.min(l, 2), fav = pick(r, favOf(id));
    if (i && r() < .35 && l < 2) break;
    const say = (t, ex) => ({ t: 'say', who: id, ex: ex || m.ex[a], text: txt(t), dr: drLevel(id) });
    yield say(m.ask[a]);
    const c = yield { t: 'choice', opts: [{ text: 'Налить: ' + REC[fav].n.toLowerCase(), open: true }, { text: l >= 2 ? 'Хватит на сегодня. Воды' : 'Может, хватит', open: true }] };
    if (c === 1) { if (l >= 2) { S.stats.cut++; S.dr[id] = drOf(id) - .3; addRel(id, 6); yield { t: 'served', res: { kind: 'cut' }, key: 'cut' }; yield say(m.cut); } else yield say(m.no); return; }
    const res = yield { t: 'order', want: fav, ticket: `«${REC[fav].n}». ${drLevel(id) > 1 ? 'Можно налить, можно остановить: гость уже хорош.' : 'Повторить.'}` };
    const k = settle(res, { id: 'more' }); yield { t: 'served', res, key: k };
    if (k === 'cut') { yield say(m.cut); return; }
    yield say(k === 'bad' ? m.bad : k === 'mid' ? m.mid : m.ok[Math.min(drLevel(id), 2)]);
    if (drLevel(id) >= 3 && l < 3) addRel(id, -2);
  }
}
const favOf = id => id === 'own' ? ownFav() : GUEST[id].fav;
const ownFav = () => { const f = Object.keys(REC).filter(k => REC[k].tags.split(' ').includes(S.own.fav)); return f.length ? f : ['gintonic']; };
const OWNFAV = [['sour', 'кислое'], ['sweet', 'сладкое'], ['bitter', 'горькое'], ['strong', 'крепкое'], ['fizzy', 'с пузырьками'], ['fresh', 'свежее'], ['creamy', 'сливочное'], ['classic', 'классику'], ['zero', 'без алкоголя']];
function ownVisit(k) {
  const o = S.own, t = TEMPER[o.temper], f = (OWNFAV.find(x => x[0] === o.fav) || OWNFAV[0])[1], fem = o.sex;
  return `* ${k ? 'Дверь открывается, и на пороге знакомое лицо.' : 'Заходит кто-то новый. Стряхивает дождь, оглядывается, выбирает место у стены.'}
+o
o.${t.hiEx} ${t.hi[k]}
${k ? `y.warm %o! ${fem ? 'Рада' : 'Рад'} видеть.`.replace(/Рада|Рад/, 'Рад<|а>') : `y.smile Добрый вечер. Как вас записать?\no.${t.hiEx} %o. ${fem ? 'Просто заходила' : 'Просто заходил'} мимо. Раз сто.`}
o.norm Мне бы что-нибудь ${f}. На ваш вкус.
?ow${k} tag:${o.fav} | «Что-нибудь ${f}. На ваш вкус». Любой такой коктейль.
=ok
o.laugh ${t.ok}
=mid
o.norm ${t.mid}
=bad
o.sad ${t.bad}
=end
o.${k ? 'warm' : 'smile'} ${t.talk[k]}
[${k ? 'Приходите ещё' : 'Посидеть рядом, пока тихо'}]
!rel o 7
y.warm ${k ? 'Приходите ещё. Ваше место у стены.' : 'Пока тихо, постою рядом. Рассказывайте.'}
o.smile ${t.talk[2]}
[♥o ${t.flirt[0]}]
y.smile ${t.flirt[0].replace(/([^?!.])$/, '$1.')}
o.shy ${t.flirt[1]}
[Вернуться к бокалам]
o.norm …Да. Конечно. Работа.
[]
@more o
o.smile ${t.bye}
-
`;
}
MORE_OWN: { Object.defineProperty(MORE, 'own', { get: () => S.own ? guestMore('own') : null, enumerable: false }); }

/* Свободная смена: случайные гости и заказы */
function* freeShift(seed, n = 5) {
  const r = rng(seed), pool = Object.keys(GUEST).concat(S.own ? ['own', 'own'] : []), seen = new Set(); let last = null;
  const phr = [['sour'], ['sweet'], ['bitter'], ['strong'], ['fizzy'], ['fresh'], ['creamy'], ['classic'], ['spicy'], ['zero'], ['sour', 'strong'], ['fizzy', 'fresh'], ['bitter', 'red'], ['sweet', 'coffee'], ['strong', 'classic'], ['sour', 'light']];
  for (let i = 0; i < n; i++) {
    let id; do id = pick(r, pool); while (seen.has(id) && seen.size < 9); seen.add(id); S.cur = id; S.dr[id] = r() < .3 ? .3 + r() * .7 : 0; S.met[id] = 1;
    const m = guestMore(id), t = id === 'own' ? TEMPER[S.own.temper] : null;
    yield { t: 'enter', who: id, pos: 'center' };
    const tk = t ? [t.hiEx, pick(r, t.hi)] : pick(r, TALK[id]), say = (ex, s) => ({ t: 'say', who: id, ex, text: slur(id, txt(s), drLevel(id)), dr: drLevel(id) });
    yield say(tk[0], tk[1]);
    const kind = r(); let want, line, tick;
    if (kind < .4) { want = pick(r, favOf(id)); line = pick(r, ['%d, пожалуйста.', 'Мне бы %d.', 'Сегодня пусть будет %d.', '%d. Как умеете только вы.']).replace('%d', REC[want].n); tick = `«${REC[want].n}».`; }
    else if (kind < .55) { want = favOf(id).join(','); line = 'Мне как всегда.'; tick = `«Как всегда». ${t ? 'Любит ' + OWNFAV.find(x => x[0] === S.own.fav)[1] : 'Любит: ' + GUEST[id].like.toLowerCase()}.`; }
    else { const g = pick(r, phr); want = 'tag:' + g.join('+'); const w = g.map(x => TAGS[x].replace(/ый$/, 'ое').replace(/жий$/, 'жее').replace(/ий$/, 'ое').replace('классика', 'классическое')).join(' и '); line = pick(r, ['Что-нибудь %d. На ваш вкус.', 'Хочу, чтобы в стакане было %d.', 'Сегодня настроение на %d.']).replace('%d', w); tick = `«Что-нибудь ${w}».`; }
    yield say('norm', line);
    const res = yield { t: 'order', want, ticket: tick }, k = settle(res, { id: 'free' }); yield { t: 'served', res, key: k };
    yield { t: 'say', who: id, ex: k === 'bad' ? m.ex[0] : m.ex[Math.min(2, Math.max(1, drLevel(id)))], text: txt(k === 'cut' ? m.cut : k === 'bad' ? m.bad : k === 'mid' ? m.mid : m.ok[Math.min(2, drLevel(id))]), dr: drLevel(id) };
    if (k !== 'cut' && r() < .6) yield* more(id, m, 2);
    if (S.f.love === id) { yield { t: 'say', who: id, ex: m.ex[2], text: 'После закрытия домой вместе?', dr: drLevel(id) }; yield { t: 'say', who: 'hero', ex: 'warm', text: 'После закрытия домой вместе.', dr: 0 }; }
    yield { t: 'leave', who: null };
  }
}

/* Финал */
function finale() {
  const f = S.f, pass = f.exam >= 4 && (f.fee || f.friends);
  return f.deal && f.truth < 2 ? 'lab' : f.truth >= 2 ? pass ? 'live' : 'under' : pass ? 'quiet' : 'closed';
}
function beforeFriday() {
  const f = S.f; f.fee = S.money >= GOAL ? 1 : 0; f.ripe = S.tree >= 5 ? 1 : 0;
  f.friends = !f.fee && Object.keys(GUEST).filter(k => relOf(k) >= 28).length >= 3 ? 1 : 0;
}
