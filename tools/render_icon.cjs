// Renders the launcher icon art with the game's own engraving engine (G.ART) in headless Chrome:
//   android/icon-art-full.png      512 px, composition fills the frame (legacy and round icons, store icon)
//   android/icon-art-adaptive.png  432 px, composition kept inside the central 2/3 (adaptive icon background, Android 8+)
// Usage: node tools/render_icon.cjs   (needs ./build.sh first; then python3 android/gen-icon.py makes the mipmaps)
const path = require('path');
const root = path.resolve(__dirname, '..');
const puppeteer = require(root + '/node_modules/puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 600));
  const out = await p.evaluate(() => {
    const draw = (S, box) => { // box: [x0, y0, size] of the area the composition must fit
      const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), V = G.ART.v, rnd = G.makeRng(2026);
      const X = f => box[0] + f * box[2], Y = f => box[1] + f * box[2], U = box[2];
      G.ART.base(c, S, S, 0.24, 0.34, 0.12, 0);
      G.ART.flow(c, S, S, rnd, { n: Math.round(S * S / 150), steps: 40, step: 3, cx: X(0.5) / S, cy: Y(0.33) / S, pull: 0.22, turb: 0.8, v: [0.5, 0.95], w: [0.6, 1.8], a: [0.4, 0.85] });
      G.ART.flow(c, S, S, rnd, { n: Math.round(S * S / 500), steps: 36, step: 3, cx: X(0.5) / S, cy: Y(0.33) / S, pull: 0.22, turb: 0.8, v: [0, 0.1], w: [1, 2.6], a: [0.4, 0.85] });
      G.ART.sun(c, X(0.5), Y(0.33), U * 0.2, rnd, { dense: 0.9 });
      c.fillStyle = V(0); c.beginPath(); c.moveTo(0, S); c.lineTo(0, Y(0.9)); c.quadraticCurveTo(X(0.5), Y(0.8), S, Y(0.9)); c.lineTo(S, S); c.fill();
      const cz = G.ART.hooded(c, X(0.56), Y(0.97), U * 0.5, rnd, { wind: 1, staff: 'staff', censer: true, reach: 0.42, rim: 0.65 });
      if (cz) G.ART.smoke(c, cz.x, cz.y, U * 0.3, rnd, 0.7, U / 300, 0.55);
      for (let i = 0; i < 26; i++) G.ART.skull(c, X(rnd()), Y(0.9 + rnd() * 0.12), U * (0.035 + rnd() * 0.02), 0.32 + rnd() * 0.15);
      G.ART.vignette(c, S, S, 0.5);
      G.ART.print(c, S, S, 'blood', { seed: 9, period: Math.max(2.2, S / 190) });
      return cv.toDataURL('image/png');
    };
    return { full: draw(512, [0, 0, 512]), adaptive: draw(432, [72, 72, 288]) };
  });
  const fs = require('fs');
  for (const k of ['full', 'adaptive']) fs.writeFileSync(path.join(root, 'android', 'icon-art-' + k + '.png'), Buffer.from(out[k].split(',')[1], 'base64'));
  console.log(errs.length ? errs : 'icon art written: android/icon-art-full.png, android/icon-art-adaptive.png');
  await b.close();
})();
