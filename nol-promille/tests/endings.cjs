// Сколько из случайных прохождений приводит к каждой концовке: node endings.cjs [прогонов]
const fs = require('fs'), D = __dirname + '/../src/';
const src = ['00_data', '10_story', '11_love', '20_core'].map(f => fs.readFileSync(D + f + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n');
new Function(src + ';globalThis.X={run,compile,NIGHTS,newState,beforeFriday,finale,ENDINGS,set S(v){S=v},get S(){return S}}')();
const out = {}, N = +process.argv[2] || 600;
for (let i = 1; i <= N; i++) {
  let a = i * 7919; const r = () => (a = a * 16807 % 2147483647) / 2147483647, q = (i % 10) / 10; X.S = X.newState(); X.S.seed = i; const greedy = i % 3 === 0;
  for (let n = 0; n < 5; n++) { if (n === 4) X.beforeFriday(); X.S.night = n; const g = X.run(X.compile(X.NIGHTS[n].text)); let v; for (;;) { const e = g.next(v); v = undefined; if (e.done) break; const y = e.value; if (y.t === 'enter') X.S.cur = y.who;
    if (y.t === 'choice') { const op = y.opts.map((o, j) => o.open ? j : -1).filter(j => j >= 0), deal = op.find(j => /deal/.test(JSON.stringify(y.opts[j].body))); v = greedy && deal != null ? deal : greedy ? op[op.length - 1] : op[Math.floor(r() * op.length)]; }
    if (y.t === 'order') v = { kind: r() < q ? 'perfect' : r() < .5 ? 'ok' : 'bad', rec: null, score: 90, grams: 16, lemon: 1 }; } X.S.money += 90; X.S.tree++; X.S.dr = {}; }
  const f = X.finale(); out[f] = (out[f] || 0) + 1;
}
console.log(out, 'нет:', Object.keys(X.ENDINGS).filter(k => !out[k]).join(' ') || '—');
