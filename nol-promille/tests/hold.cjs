// Долгое нажатие открывает справку и ничего не наливает; короткое наливает. Справка мышью, кнопка «Назад», старые сохранения.
const { chromium } = require('playwright'), path = require('path'), url = 'file://' + path.resolve(__dirname, '../index.html');
const toOrder = () => { go('bar'); begin({ k: 'night', n: 0 }); for (let i = 0; i < 400 && !(St.ev && St.ev.t === 'order'); i++) advance(St.ev.t === 'choice' ? 0 : undefined); setGlass('high'); St.tab = 0; };
const at = id => { const z = hits.find(q => q.id === id), r = document.getElementById('c').getBoundingClientRect(); return [r.left + (z.x + z.w / 2) * r.width / W, r.top + (z.y + z.h / 2) * r.height / H]; };
(async () => {
  const b = await chromium.launch(), out = {}, errs = [], open = async o => { const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 200))); await p.goto(url); await p.waitForFunction('window.READY===true'); return p; };
  { const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), d = await p.context().newCDPSession(p), touch = (type, q) => d.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] });
    await p.evaluate(toOrder); await p.waitForTimeout(150); const q = await p.evaluate(at, 'ing.gin'), g = () => p.evaluate(() => ({ gin: St.glass.mix.gin || 0, tip: TIP.held ? TIP.id : null }));
    await touch('touchStart', q); await p.waitForTimeout(650); const a = await g(); await touch('touchEnd'); await p.waitForTimeout(120); const c = await g(); await p.waitForTimeout(3000); const e = await g(); await touch('touchStart', q); await p.waitForTimeout(80); await touch('touchEnd'); await p.waitForTimeout(150); const f = await g();
    out.палец = a.tip === 'ing.gin' && !a.gin && c.tip === 'ing.gin' && !c.gin && !e.tip && f.gin > 0 ? 'верно' : JSON.stringify([a, c, e, f]);
    out.назад = await p.evaluate(() => { const r = []; r.push(goBack(), G.ov.length); r.push(goBack(), G.ov.length); go('title'); r.push(goBack()); newGame(); render(); r.push(goBack(), G.mode); return r.join() === '1,1,1,0,0,1,title' ? 'верно' : r.join(); });
    out.старое = await p.evaluate(() => { go('creator', { cr: { who: 'hero', h: { ...HERO0, hair: 12 }, tab: 1, next: 'own?' } }); render(); return HAIR[G.cr.h.hair][1]; }); }
  { const p = await open({ viewport: { width: 1280, height: 720 } }); await p.evaluate(toOrder); await p.waitForTimeout(150); await p.mouse.move(...await p.evaluate(at, 'ing.gin')); await p.waitForTimeout(800); out.мышь = await p.evaluate(() => TIP.id === 'ing.gin' && !St.glass.mix.gin ? 'верно' : 'нет справки'); }
  console.log(out, errs.length ? errs.slice(0, 4) : 'без ошибок'); await b.close();
})();
