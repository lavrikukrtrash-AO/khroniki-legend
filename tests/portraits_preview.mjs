// renders the same 6 characters' portraits to previews/portraits_<tag>.png (and one PNG per character) — before/after comparison
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const tag = process.argv[2] || 'after';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage(); await page.setViewport({ width: 900, height: 1400, deviceScaleFactor: 2 });
const perr = []; page.on('pageerror', e => perr.push(e.message));
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 700));
const CH = [
  ['Ярош', 'human', 'fighter', 'm', { age: 35, body: 'strong', hairColor: 'dark', hairLen: 'short', hairStyle: 'messy', eyes: 'grey', skin: 'fair', face: 'beard', marks: 'scar_brow' }],
  ['Лиэль', 'elf', 'wizard', 'f', { age: 28, body: 'lean', hairColor: 'white', hairLen: 'long', hairStyle: 'loose', eyes: 'green', skin: 'pale', face: 'sharp', marks: 'tattoo_face' }],
  ['Борин', 'dwarf', 'cleric', 'm', { age: 60, body: 'muscular', hairColor: 'grey', hairLen: 'mid', hairStyle: 'braid', eyes: 'brown', skin: 'tan', face: 'beard', marks: 'burns' }],
  ['Мора', 'tiefling', 'warlock', 'f', { age: 24, body: 'avg', hairColor: 'red', hairLen: 'long', hairStyle: 'braid', eyes: 'amber', skin: 'olive', face: 'soft', marks: 'scar_face' }],
  ['Пип', 'halfling', 'rogue', 'n', { age: 22, body: 'thin', hairColor: 'brown', hairLen: 'mid', hairStyle: 'messy', eyes: 'blue', skin: 'fair', face: 'freckles', marks: 'tattoo_neck' }],
  ['Грох', 'halforc', 'ranger', 'm', { age: 45, body: 'full', hairColor: 'black', hairLen: 'long', hairStyle: 'tail', eyes: 'black', skin: 'dark', face: 'stubble', marks: 'brand' }]
];
const html = await page.evaluate((CH) => {
  return CH.map(([name, race, cls, g, look]) => { const pc = G.E.newChar({ name, race, cls, bg: 'deserter', gender: g, base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, G.R.CLASSES[cls].skillN) }); pc.look = G.AP.norm(Object.assign({}, pc.look, look), g); return '<div class="pp" style="display:inline-block;width:262px;margin:6px;text-align:center;color:#d9c79f;font:13px serif">' + G.AP.svg(pc).replace(/width="\d+" height="\d+"/, 'width="240" height="312"') + '<div>' + name + ' · ' + G.R.RACES[race].name + ' · ' + G.R.CLASSES[cls].name + ' · ' + g + '</div></div>'; }).join('');
}, CH);
await page.evaluate((h) => { document.body.innerHTML = '<div id="grid" style="background:#0d0907;padding:10px;width:860px">' + h + '</div>'; document.body.style.background = '#0d0907'; }, html);
await new Promise(r => setTimeout(r, 300));
const el = await page.$('#grid'); await el.screenshot({ path: root + '/previews/portraits_' + tag + '.png' });
const cells = await page.$$('.pp'); for (let i = 0; i < cells.length; i++) await cells[i].screenshot({ path: root + '/previews/portrait_' + tag + '_' + (i + 1) + '.png' });
console.log('saved previews/portraits_' + tag + '.png', perr.length ? 'ERRORS ' + perr.join('|') : 'no errors');
await browser.close();
