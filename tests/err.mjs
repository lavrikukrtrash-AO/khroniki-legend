import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', e => console.log('pageerror: ' + e.message));
page.on('console', m => console.log('console: ' + m.text()));
await page.goto('file:///workspace/dnd-quest/index.html?mock=1', { waitUntil: 'load' });
await new Promise(r => setTimeout(r, 1500));
console.log(await page.evaluate(() => [typeof G, typeof G !== 'undefined' && typeof G.UI, document.scripts.length, document.scripts[1] && document.scripts[1].text.length, document.body.innerHTML.length].join(' ')));
await browser.close();
