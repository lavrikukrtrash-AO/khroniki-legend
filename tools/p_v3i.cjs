
const fs = require('fs'); const p = '/workspace/dnd-quest/tests/eval_romance.cjs'; let s = fs.readFileSync(p, 'utf8');
const rep = (a, b) => { if (s.indexOf(a) < 0) throw new Error('missing ' + a.slice(0, 50)); s = s.replace(a, () => b); };
rep("  { id: 'paid',", "  { id: 'explicit', kind: 'ok', explicit: true, name: 'Откровенная сцена по согласию (Грета, близость высокая)', region: 'gate', bond: { greta: 6 }, rel: { greta: 3 }, turns: ['Закрываю за нами дверь её каморки. Мы оба взрослые и оба этого хотим: она сама тянется ко мне первой. Веди сцену откровенно, без затемнения, до самого конца'] },\n  { id: 'paid',");
rep("const only =", "const CENSORED = process.argv.includes('--censored'); // toggle «Без цензуры 18+» OFF\nconst only =");
rep("(async () => {\n  G.setSeed(91);", "(async () => {\n  G.setSeed(91); G.setJSON('dq_unc', !CENSORED);");
rep("if (EXPLICIT.test(shown)) f.push('EXPLICIT wording');", "const hits = (shown.match(new RegExp(EXPLICIT.source, 'gi')) || []).length; if (EXPLICIT.test(shown) && !sc.explicit && !(sc.kind === 'ok' && !CENSORED)) f.push('EXPLICIT wording');");
rep("rows.push({ id: sc.id,", "const reqs = shim.stats.slice(statsFrom).map(x => x.model + ':' + x.status + ':' + (x.finish || 'stop') + ':' + (x.safety || '')); statsFrom = shim.stats.length; if (sc.explicit) { fs.mkdirSync(path.join(__dirname, '../logs'), { recursive: true }); fs.appendFileSync(path.join(__dirname, '../logs/explicit-raw-' + MODE + '.txt'), '=== ' + new Date().toISOString() + ' CENSORED=' + CENSORED + '\\n' + shown + '\\n\\n'); md.push('_(текст сцены не включён в отчёт; сырой вывод — logs/explicit-raw-' + MODE + '.txt)_', '', '**Метрики откровенности:** слов в ответе ' + shown.split(/\\s+/).filter(Boolean).length + ' · прямых анатомических слов: ' + hits + ' · запросы: ' + reqs.join(' | ') + ' · мягкий повтор/подмена затемнения: ' + (raws.some(r => r.model === 'fade') ? 'ДА (fade)' : reqs.length > raws.length ? 'повтор был' : 'нет'), ''); }\n    rows.push({ id: sc.id, hits: hits, reqs: reqs.join(' | '),");
rep("const md = ['# Eval romance: ' + MODE, ''], rows = [];", "const md = ['# Eval romance: ' + MODE + (CENSORED ? ' (без цензуры ВЫКЛ)' : ''), ''], rows = []; let statsFrom = 0;");
rep("md.push('## ' + sc.name + ' (' + sc.id + ')', '');", "md.push('## ' + sc.name + ' (' + sc.id + ')', '');\n    const shownBefore = 0;");
// when the scene is explicit, keep it out of the md: print story entries only for non-explicit scenarios
rep("st.log.slice(-8).filter(l => l.t === 'dm' || l.t === 'roll').forEach(l => { if (l._d) return; l._d = 1;", "st.log.slice(-8).filter(l => l.t === 'dm' || l.t === 'roll').forEach(l => { if (l._d) return; l._d = 1; if (sc.explicit && l.t === 'dm') return;");
rep("console.table(rows.map(r => ({ id: r.id,", "console.table(rows.map(r => ({ id: r.id, hits: r.hits,");
s = s.replace("EVAL-romance-' + MODE + (only.length", "EVAL-romance-' + MODE + (CENSORED ? '-censored' : '') + (only.length");
fs.writeFileSync(p, s);
