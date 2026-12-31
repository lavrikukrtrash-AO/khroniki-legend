/* Главный цикл */
const DRAW = { title: drawTitle, creator: drawCreator, ask: drawAsk, pages: drawPages, card: drawCard, bar: drawBar, tally: drawTally, home: drawHome, date: drawDate, end: drawEnd };
let last = 0, crtC = null;
function frameTick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000 || .016); if (dt < .015) return; last = now; T += dt; G.dt = dt;
  render();
}
const tick = now => { try { frameTick(now); } catch (e) { console.error(e); if (!G.err) { G.err = 1; } } };
function render() {
  hits = []; post = []; hclip = null; hintId = null; G.digit = null; c.globalAlpha = 1; rect(0, 0, W, H, '#0c0618'); (DRAW[G.mode] || (() => {}))();
  if (G.ov.length) { post = []; const o = G.ov[G.ov.length - 1]; OV[o.k](o); }
  post.forEach(f => f()); drawToasts(); ptr.over = ptr.touch && !ptr.dn ? null : (hitAt(ptr.x, ptr.y, z => !z.sc) || {}).id;
  view.style.cursor = ptr.over && ptr.over !== 'tap' && ptr.over !== 'ov.bg' ? 'pointer' : 'default';
  const a = T - G.t; if (a < .3 && !calm) alpha(1 - a / .3, () => rect(0, 0, W, H, '#08040f'));
  vctx.imageSmoothingEnabled = false; vctx.drawImage(buf, 0, 0, W * K, H * K);
  if (SET.crt && K > 1) { if (!crtC || crtC.width !== W * K || crtC.height !== H * K) { crtC = mk(W * K, H * K); const x = crtC.getContext('2d'); x.fillStyle = 'rgba(6,0,20,.16)'; for (let y = K - 1; y < H * K; y += K) x.fillRect(0, y, W * K, 1); const g = x.createRadialGradient(W * K / 2, H * K / 2, Math.min(W, H) * K * .45, W * K / 2, H * K / 2, Math.hypot(W, H) * K * .56); g.addColorStop(0, 'rgba(4,0,14,0)'); g.addColorStop(1, 'rgba(4,0,14,.34)'); x.fillStyle = g; x.fillRect(0, 0, W * K, H * K); } vctx.drawImage(crtC, 0, 0); }
}
addEventListener('resize', () => { layout(); });
document.addEventListener('visibilitychange', () => { if (Snd.on) { if (document.hidden) Snd.s.x.suspend().catch(() => {}); else Snd.s.x.resume().catch(() => {}); } });

/* Кнопка «Назад» в приложении для Android; 0 — можно выходить */
window.goBack = () => { if (nameBox.on) nameBox.done(); else if (G.ov.length) closeOv(); else if (G.mode === 'title' || G.mode === 'load') return 0; else if (G.esc) G.esc(); else openOv('menu'); return 1; };

async function start(data) {
  Object.assign(SET, store.get('set') || {}); Object.assign(META, store.get('meta') || {}); if (SET.help === true) SET.help = 2; SET.help = +SET.help || 0; layout();
  try { await loadImages(); } catch (e) { document.getElementById('ld').textContent = 'Не удалось загрузить картинки: ' + e.message; return; }
  document.getElementById('ld').remove(); saveSet(); go('title'); if (data && data.save) { store.set('save', data.save); resume(data.save); } window.READY = true; requestAnimationFrame(tick);
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ save: ['bar', 'date', 'home', 'card'].includes(G.mode) && St.sect && St.sect.k !== 'free' ? store.get('save') : null }));
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
