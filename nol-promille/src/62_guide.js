/* Наставник у стойки: что смешать, как это сделать и что за бутылка в руке */

/* рецепт на стойке вместе с особой просьбой гостя (например, «с белком») */
function pinned() {
  const R = REC[St.pin]; if (!R) return null; const w = St.ev && St.ev.want ? St.ev.want.split(',').map(s => s.trim()).find(p => p.startsWith(St.pin + '+')) : null; if (!w) return R;
  const x = w.split('+')[1]; return { ...R, r: { ...R.r, [x]: (R.opt || {})[x] || 20 } };
}
const inPcs = k => isF(k, 'dash') || isF(k, 'leaf');
/* каких мер хватит, чтобы набрать n мл */
function measures(n) { const out = []; for (let i = JIG.length - 1; i >= 0; i--) while (n >= JIG[i]) { out.push(JIG[i]); n -= JIG[i]; } return out; }
const pressN = n => n === 1 ? 'один раз' : n === 2 ? 'дважды' : n + (n < 5 ? ' раза' : ' раз');
function howPour(k, need) {
  if (inPcs(k)) return `Нажмите на неё ${pressN(need)}.`; const m = measures(need), u = [...new Set(m)];
  return u.length === 1 ? `Мера ${u[0]}, нажмите ${isF(k, 'fizz') || ING[k][2] < 2 ? 'на бутылку' : 'на картинку'} ${pressN(m.length)}.` : 'Сначала мера ' + u.map(v => { const n = m.filter(q => q === v).length; return v + (n > 1 ? ` (${pressN(n)})` : ''); }).join(', потом ') + '.';
}
const whyTech = R => R.m === 'blend' ? 'Кокос густой: гладко выйдет только в блендере.' : R.r.tomato ? 'Томат от встряски вспенится и станет водянистым.' : R.m === 'stir' ? 'Тут одно крепкое: трясти незачем, помутнеет.' : R.r.egg || R.r.cream || R.r.espresso ? 'Встряска даёт плотную пену.' : 'Есть сок: он соединится с крепким только от встряски.';
/* весь путь от пустого бокала до гостя */
function stepsOf(R) {
  const top = R.top || [], late = k => top.includes(k) || (isF(k, 'fizz') && R.m === 'build'), ks = Object.keys(R.r), L = [];
  const pour1 = k => ({ k: 'ing', id: k, t: `${ING[k][0]}: ${unit(k, R.r[k])}`, done: g => (g.mix[k] || 0) >= R.r[k], how: g => (St.tab !== ING[k][2] ? `Вкладка «${TNAMES[ING[k][2]]}». ` : '') + howPour(k, R.r[k] - (g.mix[k] || 0)), why: late(k) && top.length ? 'Пузырьки — только после шейкера, иначе рванёт.' : NOTE[k] });
  const ice = { k: 'ice', t: 'Лёд', done: g => !!g.ice, how: () => 'Нажмите «Лёд» под полкой.', why: 'Холодит, пока гость не спешит.' };
  L.push({ k: 'glass', id: R.g, t: `Бокал: ${GLASS[R.g][0].toLowerCase()}`, done: g => g.g === R.g, how: () => St.tab === 4 ? 'Нажмите на него на полке.' : 'Откройте вкладку «Бокал».', why: GNOTE[R.g] }); if (R.ice && !R.mud) L.push(ice);
  ks.filter(k => !late(k)).forEach(k => L.push(pour1(k))); if (R.mud) { L.push({ k: 'mud', t: 'Прижать мяту', done: g => !!g.mud, how: () => 'Нажмите «Мадлер».', why: ACTN.mud[1] }); if (R.ice) L.push(ice); }
  if (R.m !== 'build') L.push({ k: 'tech', id: R.m, t: TECH[R.m].n + ': ' + { stir: 'размешать', shake: 'взбить', blend: 'в крошку' }[R.m], done: g => g.meth === R.m, how: () => SET.auto ? `Нажмите «${TECH[R.m].n}».` : `«${TECH[R.m].n}», потом «Стоп» в зелёной зоне.`, why: whyTech(R) });
  ks.filter(late).forEach(k => L.push(pour1(k)));
  if (R.d[0] !== 'none') L.push({ k: 'd', id: R.d[0], t: GARN[R.d[0]], done: g => R.d.includes(g.d), how: () => St.tab === 5 ? 'Последний штрих: нажмите на полке.' : 'Последний штрих: откройте вкладку «Декор».', why: DNOTE[R.d[0]] });
  L.push({ k: 'serve', t: 'Готово!', done: () => false, how: () => 'Нажмите «Подать».', why: 'Всё по рецепту. Гость ждёт.' }); return L;
}
/* что сделать прямо сейчас: a — какая кнопка, s — коротко, st — шаг целиком, fix — исправляем ошибку */
function nextStep(R, g) {
  const L = stepsOf(R), fix = (a, t, how) => ({ a, s: how, fix: 1, st: { t, how: () => how, why: a === 'undo' ? 'Стрелка слева внизу. Ошибаться тут бесплатно.' : 'Начнём заново, продукты бесплатные.' }, i: -1, n: L.length }); const back = (t, how) => g.hist.length ? fix('undo', t, how) : fix('sink', t, 'Вылейте и начните заново');
  if (g.mishap) return fix('sink', 'Пузырьки сбежали', 'Вылейте и начните заново');
  if (g.g && g.g !== R.g && volOf(g) > CAP[R.g]) return back('Не тот бокал', 'Отмените и смените бокал');
  for (const k in g.mix) { const nm = ING[k][0].toLowerCase(), mx = R.r[k] || (R.opt || {})[k] || 0; if (!mx) return back('Лишнее: ' + nm, 'Нажмите «Отменить»'); if (g.mix[k] > mx) return back('Перелили: ' + nm, 'Нажмите «Отменить»'); }
  if (g.ice && !R.ice) return { ...fix('ice', 'Лёд здесь не нужен', 'Уберите лёд'), st: { t: 'Лёд здесь не нужен', how: () => 'Нажмите «Лёд» ещё раз, чтобы убрать.', why: GNOTE[R.g] } };
  if (g.meth !== 'build' && g.meth !== R.m) return back(R.m === 'build' ? 'Этот не взбалтывают' : 'Не та техника', 'Нажмите «Отменить»');
  const i = L.findIndex(q => !q.done(g)), st = L[i], res = (a, s) => ({ a, s, st, i, n: L.length });
  if (st.k === 'glass') return St.tab === 4 ? res('gl.' + st.id, `Бокал: ${GLASS[st.id][0].toLowerCase()}`) : res('tab4', 'Вкладка «Бокал»');
  if (st.k === 'ice') return res('ice', 'Положите лёд'); if (st.k === 'mud') return res('mud', 'Прижмите мяту'); if (st.k === 'tech') return res('t.' + st.id, `Нажмите «${TECH[st.id].n}»`);
  if (st.k === 'ing') { const k = st.id, need = R.r[k] - (g.mix[k] || 0); if (St.tab !== ING[k][2]) return res('tab' + ING[k][2], `Вкладка «${TNAMES[ING[k][2]]}»`); if (!inPcs(k)) { const j = JIG.indexOf(measures(need)[0]); if (St.jig !== j) return res('jig' + j, `Мера: ${JIG[j]} мл`); } return res('ing.' + k, `${ING[k][0]}: ещё ${unit(k, need)}`); }
  if (g.meth !== 'build' && g.q < .5 && !Object.keys(g.mix).some(k => isF(k, 'fizz'))) return { a: 't.' + g.meth, s: 'Ещё раз, точнее', st: { t: g.early ? 'Недомешано' : 'Передержано', how: () => 'Повторите: «Стоп» в зелёной зоне.', why: 'Можно и так подать, но чуть хуже.' }, i, n: L.length };
  if (st.k === 'd') return St.tab === 5 ? res('d.' + st.id, GARN[st.id]) : res('tab5', 'Вкладка «Декор»'); return res('serve', 'Готово. Подавайте!');
}

/* Что подойдёт к заказу: { t: заголовок, s: пояснение, L: рецепты, q: загадка ещё не раскрыта } */
function advise(e) {
  const parts = e.want.split(',').map(s => s.trim()), tag = parts.find(p => p.startsWith('tag:')), low = e.ticket.toLowerCase(), key = S.cur;
  const rank = L => L.sort((a, b) => (favOf(key) || []).includes(b) - (favOf(key) || []).includes(a) || Object.keys(REC[a].r).length - Object.keys(REC[b].r).length);
  if (tag) { const t = tag.slice(4).split('+'), L = rank(Object.keys(REC).filter(id => t.every(x => REC[id].tags.split(' ').includes(x)))); return { t: 'Просят: ' + t.map(x => TAGS[x]).join(', '), s: 'Подойдёт любой из этих:', L, tag: t[0] }; }
  if (parts[0] === 'any') return { t: 'Выбирайте сами', s: 'Обычно этот гость рад:', L: (favOf(key) || ['gintonic', 'daiquiri', 'negroni']).slice() };
  const ids = parts.map(p => p.split('+')[0]), named = ids.length > 1 || low.includes(REC[ids[0]].n.toLowerCase().slice(0, 5)); if (named || S.buy.notes || St.clue) return { t: ids.length > 1 ? 'Как обычно' : named ? 'Просят: ' + REC[ids[0]].n : 'Похоже на «' + REC[ids[0]].n + '»', s: 'Нажмите, и я проведу по шагам:', L: ids };
  /* загадка: сначала вкус, потом три кандидата */
  const T_ = REC[ids[0]].tags.split(' '), near = Object.keys(REC).filter(k => k !== ids[0]).map(k => [k, REC[k].tags.split(' ').filter(x => T_.includes(x)).length + (hash(k + e.ticket) % 7) / 10]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(q => q[0]), L = [ids[0], ...near].sort((a, b) => hash(a + e.ticket) - hash(b + e.ticket));
  return { t: 'Гость говорит загадкой', s: 'По вкусу: ' + T_.map(x => TAGS[x]).join(', '), L, q: 1 };
}
const helpOn = () => St.tut ? 2 : SET.help;
const GH = 44;
/* карточка наставника на стойке под гостем */
function guideCard(x, y, w) {
  const e = St.ev, R = pinned(), bg = { bg: '#1a0d30', ln: '#c89040', in: 0 };
  if (helpOn() < 2) { btn('gd.on', 'Подсказки', x + w - 82, y + GH - 20, 80, 18, () => { SET.help = 2; saveSet(); }, { f: 'x', ic: 'star', q: 0 }); return; }
  panel(x, y, w, GH, bg); btn('gd.off', '×', x + w - 20, y + 4, 16, 16, () => { SET.help = R ? 1 : 0; saveSet(); toast('Вернуть: кнопка «Подсказки»', 'star', UI.am); }, { f: 's' });
  if (!R) {
    const A_ = advise(e), n = A_.L.slice(0, 3), bw = Math.min(118, (w - 66) / n.length - 3); text('s', A_.t, x + 8, y + 2, UI.am); if (drLevel(S.cur) >= 2) A_.s = 'Гость уже хорош. Можно и воды.'; const tx = x + 8 + textW('s', A_.t) + 8; if (textW('x', A_.s) < x + w - 24 - tx) text('x', A_.s, tx, y + 5, UI.dim);
    n.forEach((k, i) => { const nm = REC[k].n; btn('gp.' + i, nm, x + 7 + i * (bw + 3), y + 21, bw, 18, () => { St.pin = k; sfx('ok'); if (A_.q) St.clue = 1; }, { f: textW('s', nm) < bw - 8 ? 's' : 'x', on: n.length === 1, ln: '#8a5cc0', q: 1 }); });
    btn('gp.more', 'Книга', x + w - 50, y + 21, 44, 18, () => { if (A_.tag && FILTERS.includes(A_.tag)) (G.bk || (G.bk = { id: n[0] })).f = A_.tag; openOv('book', { pick: 1 }); }, { f: 'x' }); return;
  }
  btn('gd.how', 'Весь рецепт', x + w - 88, y + 4, 66, 16, () => openOv('how'), { f: 'x' });
  if (St.tech) { text('s', TECH[St.tech.k].n + ': ждём зелёную зону', x + 8, y + 2, UI.am); para('s', 'Стрелка ползёт вправо. Нажмите «Стоп», пока она на зелёном.', x + 8, y + 16, w - 104, UI.tx, { lh: 11 }); return; }
  const q = nextStep(R, St.glass), st = q.st; text('s', (q.i >= 0 ? `${q.i + 1}/${q.n}  ` : '') + st.t, x + 8, y + 2, q.fix ? '#ff9c7c' : UI.am); text('s', st.how(St.glass), x + 8, y + 14, '#fff'); const wy = St.tut && st.k === 'ing' && !volOf(St.glass) ? (ptr.touch ? 'Подержите палец на бутылке: расскажу, что в ней.' : 'Наведите на бутылку: расскажу, что в ней.') : st.why, f = textW('s', wy) < w - 16 ? 's' : 'x'; text(f, wy, x + 8, y + (f === 's' ? 26 : 29), '#b8a0dc');
  if (q.i >= 0) { const sw = (w - 8) / q.n; for (let i = 0; i < q.n; i++) rect(x + 4 + i * sw, y + GH - 4, sw - 2, 2, i < q.i ? '#6cf0a0' : i === q.i ? UI.am : '#3c2660'); }
}
/* указатель: рука с вытянутым пальцем */
const HAND = ['...11.....', '..1221....', '..1221....', '..122111..', '..12212211', '1112212221', '1222222221', '.122222221', '..12222221', '..1222221.', '...122221.', '...111111.'];
function handAt(x, y, w, h) {
  const b = calm ? 0 : Math.round(Math.abs(Math.sin(T * 4)) * 4), X = Math.round(clamp(x + w / 2 - 4, 1, W - 12)), Y = Math.round(Math.min(y + h - Math.min(10, h * .4), H - 13) + b);
  HAND.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') rect(X + i, Y + j, 1, 1, r[i] === '1' ? '#3a1408' : '#ffe8c0'); });
}

/* Справка о предмете: навести мышь или подержать палец */
const TIP = { id: null, t: 0, z: null, held: 0 };
const TIPOK = /^(ing\.|gl\.|d\.|t\.|ice$|mud$|undo$|sink$|serve$|jig)/;
function tipText(id) {
  const [p, k] = id.split('.'); if (p === 'ing') { const R = pinned(), g = St.glass, use = Object.keys(REC).filter(r => k in REC[r].r).map(r => REC[r].n), L = [NOTE[k]]; if (R) L.push(R.r[k] ? `В «${R.n}» нужно ${unit(k, R.r[k])}, налито ${g.mix[k] || 0}.` : `В «${R.n}» не идёт.`); else L.push('Идёт в: ' + use.slice(0, 4).join(', ') + (use.length > 4 ? ` и ещё ${use.length - 4}` : '') + '.'); if (isF(k, 'fizz')) L.push('С газом: наливают последним.'); return [ING[k][1].replace(/ \(.*\)/, ''), ABV[k] ? `${Math.round(ABV[k] * 100)}%` : 'без спирта', L]; }
  if (p === 'gl') return [GLASS[k][0], CAP[k] + ' мл', [GNOTE[k]]]; if (p === 'd') return [GARN[k], '', [DNOTE[k]]]; if (p.startsWith('jig')) return ['Мера', JIG[+p.slice(3)] + ' мл', ['Столько льётся за одно нажатие на бутылку.']]; const a = ACTN[k || p]; return [a[0], '', [a[1]]];
}
function guideTip() {
  const id = ptr.touch ? (ptr.dn && ptr.moved < 8 ? ptr.id : null) : ptr.dn ? null : ptr.over;
  if (ptr.touch && TIP.held) { if (!ptr.dn && !TIP.up) TIP.up = T; if (TIP.up && (T - TIP.up > 2.6 || ptr.dn)) { TIP.held = 0; TIP.id = null; } }
  if (!TIP.held) { if (!id || !TIPOK.test(id) || St.tech) { TIP.id = null; return; } if (TIP.id !== id) { TIP.id = id; TIP.t = T; } if (T - TIP.t < (ptr.touch ? .38 : .55)) return; if (ptr.touch) { TIP.held = 1; TIP.up = 0; ptr.id = null; sfx('tick'); } }
  const z = hits.find(q => q.id === TIP.id); if (!z) return; const [n, r, L] = tipText(TIP.id), w = Math.min(220, W - 12), h = 24 + L.reduce((a, s) => a + paraH('s', s, w - 16), 0) + 2, x = clamp(z.x + z.w / 2 - w / 2, 4, W - w - 4), y = z.y - h - 5 > 2 ? z.y - h - 5 : Math.min(H - h - 4, z.y + z.h + 5);
  post.push(() => { panel(x, y, w, h, { bg: '#241040', ln: UI.am, in: 0 }); text('s', n, x + 8, y + 2, UI.am); if (r) text('s', r, x + w - 8, y + 2, UI.cy, { al: 'r' }); let yy = y + 18; for (const s of L) yy += para('s', s, x + 8, yy, w - 16, UI.tx); });
}
OV.how = function () {
  const R = pinned(); if (!R) { closeOv(); return; } const g = St.glass || newGlass(), L = stepsOf(R), cur = L.findIndex(q => !q.done(g)), rows = port ? L.length * 26 : Math.ceil(L.length / 2) * 26, rl = RULES.reduce((a, s) => a + paraH('s', s, (port ? 330 : 540) - 40), 0), [x, y, w, h] = box(port ? 352 : 560, 38 + rows + 24 + rl + 12, R.n);
  let yy = y + 34; const cw = port ? w - 24 : (w - 24) / 2, half = Math.ceil(L.length / 2); L.forEach((q, i) => { const X = x + 12 + (port ? 0 : i < half ? 0 : cw), Y = yy + (port ? i : i % half) * 26, ok = q.done(g); panel(X, Y + 1, 16, 16, { bg: ok ? '#1c5a3c' : i === cur ? '#6c4410' : '#24163f', ln: ok ? '#6cf0a0' : i === cur ? UI.am : '#5a3c8c', in: 0 }); text('s', ok ? '✓' : String(i + 1), X + 8, Y + 1, '#fff', { al: 'c' }); text('s', q.k === 'serve' ? 'Подать гостю' : q.t, X + 22, Y - 2, ok ? '#a0e8c0' : UI.tx); const s = q.k === 'serve' ? 'Чем точнее, тем больше чаевые.' : q.why; text('x', s, X + 22, Y + 11, '#a890d0'); });
  yy += rows + 2; text('x', 'ПРАВИЛА СТОЙКИ', x + 12, yy, UI.hi); yy += 12; RULES.forEach(s => { rect(x + 14, yy + 6, 3, 3, UI.am); yy += para('s', s, x + 24, yy, w - 40, '#d8c4f0'); });
};
