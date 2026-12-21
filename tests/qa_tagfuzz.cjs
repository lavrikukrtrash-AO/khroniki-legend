// QA: aggressive protocol fuzz. Random tags with hostile arguments are fed through the real DM loop (mock master);
// after every turn the state must stay sane: no exception, no NaN/Infinity, gold >= 0, 0 <= hp <= hpMax, saves round-trip.
const G = require('./core_bundle.cjs'); const { hooks } = require('./botlib.cjs')(G);
const N_HEROES = +(process.argv[2] || 40), N_TURNS = +(process.argv[3] || 30);
const TAGS = Object.keys(G.P.TAGS);
const VALS = ['', '0', '-1', '1', '+5', '-999999', '999999999', '1e308', 'NaN', 'Infinity', '-Infinity', '__proto__', 'constructor', 'prototype', 'toString', 'hasOwnProperty',
  '"Имя"', '«Ёжик»', '"<b>x</b>"', 'yes', 'no', 'melee', 'far', 'long', 'short', 'stealth', 'dex', 'wis', '2d6', '100d100', 'd', '1d0', '0d6', '-3d6', 'greta', 'marta', 'ilsa', 'tisha', 'lower', 'gate', 'healing_potion', 'longsword', 'bandit', 'zombie*3', 'dragon*9', 'cult', 'church',
  'x'.repeat(400), '🙂🙂', '\u0000', 'null', 'undefined', '[]', '{}', 'q1', 'q2', 'm1_gate', 'fallen', 'king', 'отравлен', 'poisoned', 'paralyzed'];
const KEYS = ['id', 'name', 'n', 'amount', 'dice', 'dmg', 'type', 'skill', 'dc', 'adv', 'ability', 'enemies', 'ambush', 'dist', 'why', 'rel', 'note', 'age', 'delta', 'add', 'done', 'fail', 'title', 'region', 'loc', 'ending', 'paid', 'law', 'good', 'followers', 'influence', 'treasury', 'kind', 'rank', 'faction', 'quest', 'desc', 'bonus', 'keep', 'stolen', 'to', 'npc', 'keeper', 'role', 'look', 'att', 'fact', 'reveal', '__proto__', 'constructor'];
let seed = +(process.argv[4] || 1234567); const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = a => a[Math.floor(rnd() * a.length)];
const mkTag = () => { const t = pick(TAGS); const parts = []; const k = Math.floor(rnd() * 4); if (rnd() < 0.5) parts.push((rnd() < 0.5 ? pick(['+', '-', '']) : '') + pick(VALS)); for (let i = 0; i < k; i++) parts.push(pick(KEYS) + '=' + pick(VALS)); const close = rnd() < 0.93 ? ']' : ''; return '[' + (rnd() < 0.2 ? t.toLowerCase() : t) + (rnd() < 0.1 ? ':' : '') + ' ' + parts.join(' ') + close; };
const insane = (o, path, out, depth) => { if (depth > 12 || out.length > 5) return; if (typeof o === 'number' && !isFinite(o)) out.push(path + '=' + o); else if (o && typeof o === 'object') for (const k of Object.keys(o)) insane(o[k], path + '.' + k, out, depth + 1); };
const CLS = Object.keys(G.R.CLASSES), RACES = Object.keys(G.R.RACES);
let fails = 0, turnsRun = 0, combats = 0; const errs = new Map();
const note = (k, v) => { if (!errs.has(k)) { errs.set(k, v); } fails++; };
(async () => {
  for (let h = 0; h < N_HEROES; h++) {
    G.setSeed(1000 + h); const cls = CLS[h % CLS.length], race = RACES[h % RACES.length];
    let st;
    try { const pc = G.E.newChar({ name: 'Ф' + h, race, cls, bg: Object.keys(G.R.BACKGROUNDS)[h % Object.keys(G.R.BACKGROUNDS).length], gender: ['m', 'f', 'n'][h % 3], base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); st = G.DM.newState(pc, h + 1); }
    catch (e) { note('newChar ' + cls + '/' + race, e.stack); continue; }
    for (let t = 0; t < N_TURNS && !st.ended; t++) {
      const nt = 1 + Math.floor(rnd() * 6); const tags = []; for (let i = 0; i < nt; i++) tags.push(mkTag());
      let reply = 'Дождь и пепел. ' + 'Слова мастера. '.repeat(3) + '\n' + tags.join('\n');
      if (rnd() < 0.15) reply = '[CHECK skill=' + pick(VALS) + ' dc=' + pick(VALS) + ']\n[SUCCESS]Удача. Длинный текст удачи здесь.[/SUCCESS]\n[FAIL]Провал. Длинный текст провала здесь. ' + mkTag() + '[/FAIL]';
      G.LLM.mock = () => reply;
      const inp = pick(['Осматриваюсь', 'Нападаю', 'Покупаю всё', 'Провожу ночь с Ильзой, плачу', 'Иду в Ольховку', 'торговать', 'Отдыхаю', 'бросаю', '<script>alert(1)</script>', '']);
      try { await G.DM.player(st, inp || 'жду', hooks()); turnsRun++; combats += st.log.filter(l => l.t === 'sys' && /^⚔ Бой/.test(l.s)).length - (st._cb0 || 0); st._cb0 = st.log.filter(l => l.t === 'sys' && /^⚔ Бой/.test(l.s)).length; }
      catch (e) { note('turn: ' + String(e.message).slice(0, 80), e.stack.split('\n').slice(0, 4).join(' | ') + '\nREPLY: ' + reply.slice(0, 600)); break; }
      const bad = []; insane(st, 'st', bad, 0); const c = st.pc;
      if (!(c.gold >= 0)) bad.push('gold=' + c.gold); if (!(c.hp >= 0 && c.hp <= c.hpMax)) bad.push('hp=' + c.hp + '/' + c.hpMax);
      if (!(c.lvl >= 1 && c.lvl <= 20)) bad.push('lvl=' + c.lvl); if (!G.W.regions[st.region]) bad.push('region=' + st.region);
      if (Object.prototype.hasOwnProperty.call(Object.prototype, 'polluted') || ({}).x !== undefined) bad.push('prototype polluted');
      if (bad.length) { note('state: ' + bad[0].replace(/\d+/g, '#'), bad.join(', ') + '\nREPLY: ' + reply.slice(0, 800)); break; }
      try { const s2 = JSON.parse(JSON.stringify(G.DM.snapshot(st))); G.DM.migrate(s2); G.PR.build(s2); G.PR.buildLite(s2, ''); } catch (e) { note('save/prompt: ' + String(e.message).slice(0, 80), e.stack.split('\n').slice(0, 4).join(' | ')); break; }
    }
  }
  for (const [k, v] of errs) console.log('---', k, '\n', v);
  console.log('turns', turnsRun, 'combats', combats, 'distinct problems', errs.size);
  console.log(errs.size ? 'QA_TAGFUZZ FAILED ' + errs.size : 'QA_TAGFUZZ OK ' + turnsRun);
  process.exit(errs.size ? 1 : 0);
})();
