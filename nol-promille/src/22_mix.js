/* Стакан и его оценка */
const newGlass = () => ({ g: null, ice: 0, mix: {}, order: [], post: {}, meth: 'build', q: 1, d: 'none', mud: 0, mishap: 0, hist: [] });
const volOf = gl => Object.entries(gl.mix).reduce((s, [k, v]) => s + (isF(k, 'dash') ? v : isF(k, 'leaf') ? 0 : v), 0);
const CAP = { rocks: 180, high: 300, coupe: 170, martini: 170, wine: 320, flute: 170, hurr: 300, mug: 260 };

/* Сходство стакана с рецептом: 0..100 и список замечаний */
function scoreRecipe(id, gl, tol = 0) {
  const R = REC[id], out = []; let s = 100; const hit = (n, m) => { s -= n; if (m) out.push([n, m]); };
  const all = { ...R.r }, opt = R.opt || {};
  for (const k in gl.mix) if (!(k in all) && !(k in opt)) hit(gl.mix[k] <= 10 ? 22 : 34, `лишнее: ${ING[k][0].toLowerCase()}`);
  for (const k in all) {
    const a = gl.mix[k] || 0, r = all[k];
    if (!a) { hit(38, `нет: ${ING[k][0].toLowerCase()}`); continue; }
    const d = Math.max(0, Math.abs(a - r) / r - tol - 1e-6), w = d <= .1 ? 0 : d <= .26 ? 5 : d <= .55 ? 13 : 24;
    if (w) hit(w, `${ING[k][0].toLowerCase()}: ${a > r ? 'много' : 'мало'}, нужно ${unit(k, r)}`);
  }
  if (gl.meth !== R.m) hit(R.m === 'build' ? (gl.meth === 'stir' ? 3 : 14) : gl.meth === 'build' ? 20 : 16, `техника: ${METH[R.m].toLowerCase()}`);
  if (gl.meth !== 'build' && gl.q < 1) hit(gl.q < .5 ? 10 : 5, gl.early ? 'недомешано' : 'передержано, вода от льда');
  if (gl.g !== R.g) hit(8, `бокал: ${GLASS[R.g][0].toLowerCase()}`);
  if (!!gl.ice !== !!R.ice) hit(12, R.ice ? 'нет льда' : 'лишний лёд');
  if (!R.d.includes(gl.d)) hit(gl.d === 'none' ? 4 : 6, gl.d === 'none' ? `украшение: ${GARN[R.d[0]].toLowerCase()}` : 'другое украшение');
  if (R.mud && !gl.mud) hit(8, 'мяту не прижали');
  if (gl.mishap) hit(22, 'пузырьки в шейкере');
  else if (R.top) for (const k of R.top) if (gl.mix[k] && !gl.post[k]) hit(18, `${ING[k][0].toLowerCase()} доливают после шейка`);
  return { id, s: Math.max(0, Math.round(s)), out };
}
const tasteTol = () => S.buy.jigger ? .12 : 0;
function bestRecipe(gl) { let b = null; for (const id in REC) { const r = scoreRecipe(id, gl, tasteTol()); if (!b || r.s > b.s) b = r; } return b; }

/* Итог: ok / perfect / mid / bad / alt / zero */
function judge(want, gl, alts = []) {
  const g = grams(gl.mix), lemon = !!gl.mix.lemon || gl.d === 'lemon' || gl.d === 'twist', b = bestRecipe(gl), base = { grams: g, lemon: lemon, rec: b.s >= 50 ? b.id : null, score: b.s, notes: b.out };
  const rate = r => ({ ...base, rec: r.id, score: r.s, notes: r.out, kind: r.s >= 95 ? 'perfect' : r.s >= 78 ? 'ok' : r.s >= 52 ? 'mid' : 'bad' });
  const n = Object.keys(gl.mix).length; if (!n) return { ...base, kind: 'bad', score: 0, rec: null, notes: [[100, 'стакан пуст']] };
  const parts = want.split(',').map(s => s.trim()); let best = null;
  for (const p of parts) {
    if (p === 'any') { const r = rate(b); if (!best || r.score > best.score) best = r; continue; }
    if (p.startsWith('tag:')) {
      const t = p.slice(4).split('+');
      if (t[0] === 'zero' && g > 0) return { ...base, kind: 'bad', notes: [[50, 'в стакане есть спирт']] };
      let m = null; for (const id in REC) if (t.every(x => REC[id].tags.split(' ').includes(x))) { const r = scoreRecipe(id, gl, tasteTol()); if (!m || r.s > m.s) m = r; }
      if (m && m.s >= 52 && (!best || m.s > best.score)) best = rate(m);
      if (t[0] === 'zero' && (!m || m.s < 52)) return { ...base, rec: null, kind: 'zero', notes: [] };
      continue;
    }
    const [id, plus] = p.split('+'), r = scoreRecipe(id, gl, tasteTol()); if (plus && !gl.mix[plus]) { r.s -= 14; r.out.push([14, `нет: ${ING[plus][0].toLowerCase()}`]); }
    if (!best || r.s > best.score) best = rate(r);
  }
  if ((!best || best.score < 52 || (b.s > best.score + 12)) && b.s >= 65 && alts.includes(b.id)) return { ...rate(b), kind: 'alt' };
  if (best && best.kind !== 'bad') return best;
  return { ...(best || base), kind: 'bad', notes: best ? best.notes : [[60, b.s >= 65 ? `это ${REC[b.id].n}, просили другое` : 'не похоже на заказ']] };
}
/* Идеальный стакан по рецепту (для подсказок и проверок) */
const perfectGlass = (id, extra) => { const R = REC[id], g = newGlass(); g.g = R.g; g.ice = R.ice; g.mix = { ...R.r, ...(extra || {}) }; g.meth = R.m; g.d = R.d[0]; g.mud = R.mud || 0; (R.top || []).forEach(k => g.post[k] = 1); return g; };
const wantRecipe = want => { const p = want.split(',')[0].trim(); if (p === 'any') return null; if (p.startsWith('tag:')) { const t = p.slice(4).split('+'); return Object.keys(REC).find(id => t.every(x => REC[id].tags.split(' ').includes(x))); } return p.split('+')[0]; };
