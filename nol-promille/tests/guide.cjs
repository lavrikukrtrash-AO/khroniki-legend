// Идём только по подсказкам: каждый рецепт с пустого стакана, потом после случайных ошибок. Итог должен быть идеальным.
// Заодно проверяем, что тексты подсказок помещаются и есть заметка о каждом предмете.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), run = async ([w, h]) => {
    const p = await b.newPage({ viewport: { width: w, height: h } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 200)));
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction('window.READY===true');
    const r = await p.evaluate(() => {
      const bad = [], st = { рецептов: 0, шагов: 0, ошибок_исправлено: 0 }, wide = new Set(); window.requestAnimationFrame = () => 0; SET.crt = false;
      go('bar'); begin({ k: 'night', n: 0 }); for (let i = 0; i < 400 && !(St.ev && St.ev.t === 'order'); i++) advance(St.ev.t === 'choice' ? 0 : undefined);
      for (const k in ING) NOTE[k] || bad.push('нет заметки ' + k); for (const k in GLASS) GNOTE[k] || bad.push('нет заметки ' + k); for (const k in GARN) DNOTE[k] || bad.push('нет заметки ' + k);
      const rnd = (s => () => (s = Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917 >>> 0) / 4294967296)(7), W0 = port ? W - 8 : 394;
      const press = id => { render(); const z = hits.find(q => q.id === id); if (!z) return bad.push('нет кнопки ' + id); if (z.off) return bad.push('кнопка выключена ' + id); const top = hitAt(z.x + z.w / 2, z.y + z.h / 2, q => !q.sc); if (top.id !== id) return bad.push(id + ' закрыта: ' + top.id); z.fn(); };
      const follow = (id, tag) => {
        for (let n = 0; n < 70; n++) {
          T += .5; render(); if (St.tech) { const d = TECH[St.tech.k]; T = St.tech.t + d.d * (d.z[0] + d.z[1]) / 2; render(); if (hintId !== 'stop') bad.push('нет подсказки «Стоп»'); press('stop'); continue; }
          const q = nextStep(pinned(), St.glass); for (const s of [q.st.t + '      ' + 'Весь рецепт     ', q.st.how(St.glass)]) if (textW('s', s) > W0 - 14) wide.add(s); if (textW('x', q.st.why) > W0 - 14) wide.add(q.st.why); if (hintId !== q.a) bad.push(`${id}: подсвечено ${hintId}, а нужно ${q.a}`);
          st.шагов++; if (q.fix) st.ошибок_исправлено++; if (q.a === 'serve') { const j = judge(St.ev.want, St.glass); if (j.kind !== 'perfect' || j.score < 100) bad.push(`${tag} ${id}: ${j.kind} ${j.score} ${JSON.stringify(j.notes)}`); return; } press(q.a);
        } bad.push(`${tag} ${id}: подсказки не довели до конца`);
      };
      const fresh = (id, x) => { St.ev = { ...St.ev, t: 'order', want: id + (x ? '+' + x : ''), ticket: 'проверка' }; St.glass = newGlass(); St.tab = 4; St.pin = id; St.tech = null; };
      for (const id in REC) { st.рецептов++; fresh(id); follow(id, 'чисто'); for (const x of Object.keys(REC[id].opt || {})) { fresh(id, x); follow(id, 'с ' + x); }
        for (let v = 0; v < 3; v++) { fresh(id); if (rnd() < .7) setGlass(Object.keys(GLASS)[rnd() * 8 | 0]); for (let i = 0; i < 1 + rnd() * 5; i++) { St.jig = rnd() * 7 | 0; const q = rnd(); if (q < .75) pour(Object.keys(ING)[rnd() * 39 | 0]); else if (q < .85) { snap(); St.glass.ice ^= 1; } else if (volOf(St.glass)) { startTech(['stir', 'shake', 'blend'][rnd() * 3 | 0]); T += 1.2 + rnd(); stopTech(); } } follow(id, 'после ошибок'); } }
      /* советчик: первый из предложенных рецептов подходит к заказу, где он не загадка */
      let orders = 0; const walk = ns => ns && ns.forEach(n => { if (n.t === 'order') { orders++; const e = { want: n.want, ticket: txt(n.ticket) }; St.clue = 0; const A_ = advise(e); if (!A_.L.length) bad.push('пустой совет: ' + n.want); const fit = A_.L.slice(0, 3).filter(k => { const w = n.want.split(',').map(s => s.trim()).find(p => p.startsWith(k + '+')); return ['perfect'].includes(judge(n.want, perfectGlass(k, w ? { [w.split('+')[1]]: 20 } : null)).kind); }); if (!fit.length || (!A_.q && fit.length < Math.min(3, A_.L.length))) bad.push(`совет не к месту: ${n.want} → ${A_.L.slice(0, 3)}`); if (textW('s', A_.t) > W0 - 30) wide.add(A_.t); Object.values(n.sec).forEach(walk); } else if (n.t === 'if') { walk(n.a); walk(n.b); } else if (n.t === 'choice') n.opts.forEach(o => walk(o.body)); }); NIGHTS.forEach(n => walk(compile(n.text))); st.заказов_с_советом = orders;
      for (const id of [...Object.keys(ING).map(k => 'ing.' + k), ...Object.keys(GLASS).map(k => 'gl.' + k), ...Object.keys(GARN).map(k => 'd.' + k), 't.stir', 't.shake', 't.blend', 'ice', 'mud', 'undo', 'sink', 'serve', 'jig3']) { const [n, q, L] = tipText(id); if (!n || L.some(s => !s || /undefined|null/.test(s))) bad.push('справка ' + id); if (textW('s', n + '  ' + q) > 204) wide.add('справка: ' + n); }
      return { st, bad: bad.slice(0, 12), плохо: bad.length, 'не помещается': [...wide] };
    }); console.log(w + 'x' + h, JSON.stringify(r, null, 1), errs.length ? errs.slice(0, 3) : 'без ошибок'); await p.close();
  }; await Promise.all([[1280, 720], [390, 844], [360, 640]].map(run)); await b.close();
})();
