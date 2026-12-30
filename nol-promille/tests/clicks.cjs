// Настоящие касания или мышь в реальном времени: первая ночь, коктейль, перезагрузка страницы.
// node clicks.cjs WxH touch|mouse
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [w, h] = process.argv[2].split('x').map(Number), touch = process.argv[3] === 'touch', b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 200)));
  const url = 'file://' + path.resolve(__dirname, '../index.html'), end = Date.now() + 50000;
  await p.goto(url); await p.waitForFunction('window.READY===true');
  const at = id => p.evaluate(id => { const z = hits.find(q => q.id === id), r = document.getElementById('c').getBoundingClientRect(); return z && !z.off ? [r.left + (z.x + z.w / 2) * r.width / W, r.top + (z.y + z.h / 2) * r.height / H] : null; }, id);
  const hit = async id => { const q = await at(id); if (!q) return false; if (touch) await p.touchscreen.tap(...q); else await p.mouse.click(...q); await p.waitForTimeout(45); return true; };
  const st = () => p.evaluate(() => ({ m: G.mode, ov: G.ov.length, ev: St.ev && St.ev.t, line: St.line && St.line.text, hint: hintId, tech: !!St.tech, n: S && S.stats.n, perf: S && S.stats.perfect, money: S && S.money, want: St.ev && St.ev.t === 'order' ? wantRecipe(St.ev.want) || 'daiquiri' : null, pin: St.pin, ids: hits.map(z => z.id), drag: hits.some(z => z.id === 'stop') }));
  const cd = await p.evaluate(() => hits.map(z => z.id)); await hit(cd.includes('tt0') ? 'tt0' : 'tt1');
  let miss = 0, reload = null, served = 0, taps = 0, name = false;
  while (Date.now() < end) {
    const s = await st(); taps++;
    if (s.m === 'creator') { if (!name) { name = true; await hit('cr.n'); await p.keyboard.press('Control+A'); await p.keyboard.type('Рита'); await p.keyboard.press('Enter'); await p.waitForTimeout(100); name = await p.evaluate(() => G.cr.h.name); } await hit('cr.ok'); continue; }
    if (s.m === 'ask') { await hit(s.ids.filter(i => /^a\d/.test(i)).pop()); continue; }
    if (s.m === 'bar' && s.ev === 'order') {
      if (s.pin !== s.want) { await p.evaluate(k => { St.pin = k; }, s.want); await p.waitForTimeout(60); continue; }
      if (s.tech) { await p.waitForFunction(() => !St.tech || (T - St.tech.t) / TECH[St.tech.k].d > .62, null, { timeout: 9000 }); await hit('stop'); continue; }
      if (s.hint) { if (!await hit(s.hint)) miss++; if (s.hint === 'serve') { served++; if (served === 2 && !reload) { const a = await st(); await p.reload(); await p.waitForFunction('window.READY===true'); await p.waitForTimeout(400); await hit('tt0'); await p.waitForTimeout(400); const c = await st(); reload = `до: ${a.n} бокал., ${a.money} кр. → после: ${c.m}, ${c.n} бокал., ${c.money} кр.`; } } } else { miss++; await hit('serve'); }
      continue;
    }
    if (s.ev === 'choice') { await hit(s.ids.find(i => /^ch\d/.test(i))); continue; }
    if (s.m === 'tally' || s.m === 'home') break;
    if (!await hit('tap')) await hit(s.ids.find(i => /ok|next|ta/.test(i)));
  }
  const s = await st(), fps = await p.evaluate(() => new Promise(r => { let n = 0, q = 0; const t0 = performance.now(), f = () => { const a = performance.now(); render(); q += performance.now() - a; if (++n < 60) requestAnimationFrame(f); else r(`${(q / n).toFixed(1)} мс на кадр`); }; requestAnimationFrame(f); }));
  console.log(process.argv.slice(2).join(' '), { режим: s.m, подано: s.n, идеальных: s.perf, промахов: miss, имя: name, reload, fps, scroll: await p.evaluate(() => document.documentElement.scrollWidth > innerWidth) }, errs.length ? errs.slice(0, 4) : 'без ошибок'); await b.close();
})();
