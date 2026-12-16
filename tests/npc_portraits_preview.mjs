// previews/npc_portraits_grid.png (canonical NPCs + merchants), npc_portraits_inferred.png (cast NPCs made up by the master: face from role/look text)
import puppeteer from 'puppeteer-core';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage(); await page.setViewport({ width: 1100, height: 3200, deviceScaleFactor: 1.5 });
const perr = []; page.on('pageerror', e => perr.push(e.message));
await page.goto('file://' + root + '/index.html?mock=1', { waitUntil: 'load' }); await new Promise(r => setTimeout(r, 700));
const shotGrid = async (list, file, w) => {
  const html = await page.evaluate((list) => list.map(([name, role, look]) => '<div class="pp" style="display:inline-block;width:150px;margin:4px;text-align:center;color:#e8d4a8;font:11px serif;vertical-align:top">' + G.NP.svg(null, { name, role, look }, 140) + '<div><b>' + name + '</b><br>' + (role || '').slice(0, 34) + '</div></div>').join(''), list);
  await page.evaluate((h, w) => { document.body.innerHTML = '<div id="grid" style="background:#0d0907;padding:8px;width:' + w + 'px">' + h + '</div>'; document.body.style.background = '#0d0907'; }, html, w);
  await new Promise(r => setTimeout(r, 300)); const el = await page.$('#grid'); await el.screenshot({ path: root + '/previews/' + file });
};
const canon = await page.evaluate(() => { const o = []; Object.keys(G.W.npcs).forEach(k => { const n = G.W.npcs[k]; o.push([n.name, n.role, '']); }); Object.keys(G.TR.M).forEach(k => { const m = G.TR.M[k]; if (!/(Склад|Корчма)/.test(m.name) && !o.some(x => G.NP.alias(x[0]) === G.NP.alias(m.name))) o.push([m.name, '', '']); }); [['Тихон', 'трактирщик «Ржавого крюка»', ''], ['Иона', 'трактирщик «Ржавого крюка»', 'старик']].forEach(x => o.push(x)); return o; });
await shotGrid(canon, 'npc_portraits_grid.png', 1060);
await shotGrid([
  ['Гермин', 'городской стражник у ворот', 'коренастый, усатый, усталый'], ['Агнешка', 'торговка рыбой', 'круглолицая, рыжая, веснушки'], ['Вацлав', 'нищий у собора', 'худой, седой, одноглазый'], ['Бригита', 'жрица Матери-Пепла', 'бледная, строгая, чёрные волосы'],
  ['Лукаш', 'купец из столицы', 'полный, с ухоженной бородой'], ['Милана', 'хозяйка постоялого двора', 'светловолосая, добродушная'], ['Стефан', 'кузнец', 'здоровяк, перемазан сажей'], ['Ивор', 'бандит с тракта', 'шрам через бровь, лысый'],
  ['Юстина', 'знатная дама, придворная', 'длинные тёмные волосы, высокая'], ['Корвин', 'инквизитор', 'худой, острые скулы'], ['Эльна', 'охотница', 'коса, зелёные глаза'], ['Гнат', 'лекарь', 'в очках, седой, 60 лет']
], 'npc_portraits_inferred.png', 800);
console.log(perr.length ? 'ERRORS ' + perr.join('|') : 'no errors'); await browser.close();
