// v0.5.1 live check: female hero addressed in feminine forms by the real master chain. Never prints keys.
const fs = require('fs');
const shim = require('./native_shim.cjs');
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const BACKUP = process.argv.includes('--backup');
const MASC = /(?<![а-яё])ты\s+(?:\S+\s+){0,2}?(вошёл|пришёл|ушёл|подошёл|вышел|зашёл|был|стал|устал|сделал|сказал|увидел|заметил|мог|хотел|остался|оказался|сел|встал|взял|понял|успел|сам|готов|ранен|один)\b|(?<![а-яё])(вошёл|пришёл|ушёл|подошёл|вышел|зашёл|был|стал|устал|сделал|сказал|увидел|остался|оказался|сел|встал)\s+ты\b/gi;
const FEM = /(?<![а-яё])(вошла|пришла|ушла|подошла|вышла|зашла|была|стала|устала|сделала|сказала|увидела|заметила|могла|хотела|осталась|оказалась|села|встала|взяла|поняла|успела|сама|готова|ранена|одна|стояла|сидела|ждала|смотрела)(?![а-яё])/gi;
(async () => {
  G.setSeed(11); G.setJSON('dq_unc', true); shim.install();
  if (BACKUP) G.LLM.BUILTIN.models.forEach(m => G.LLM.blockModel(m.id, 3600000));
  const pc = G.E.newChar({ name: 'Мира', race: 'human', cls: 'cleric', bg: 'acolyte', gender: 'f', align: 'ng', look: { age: 24, hairColor: 'red', hairLen: 'long', hairStyle: 'braid', eyes: 'green', marks: 'scar_brow', custom: 'серебряная серьга в левом ухе' }, base: G.E.suggestArray('cleric', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.cleric.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 11);
  const turns = ['Сажусь у костра беженцев, снимаю капюшон и вспоминаю, как добралась сюда и что оставила позади', 'Подхожу к капитану Грете, кланяюсь и прошу пропустить меня в город как лекарку', 'Если не пускают — иду вдоль стены и ищу, где можно перелезть; потом отдыхаю до утра'];
  const md = ['# Eval v0.5.1: female hero' + (BACKUP ? ' (backup chain)' : ''), ''];
  for (const t of turns) { const n0 = st.log.length; const r = await G.DM.player(st, t, hooks()); md.push('> Игрок: ' + t, ''); if (!r.ok) md.push('ERROR ' + r.error); st.log.slice(n0).filter(l => l.t === 'dm' || l.t === 'roll').forEach(l => md.push(l.s, '')); }
  const txt = st.log.filter(l => l.t === 'dm').map(l => l.s).join('\n');
  const masc = (txt.match(MASC) || []), fem = (txt.match(FEM) || []);
  md.push('**Мужские формы о героине:** ' + (masc.join(', ') || 'нет') + ' · **женские формы:** ' + fem.length + ' (' + [...new Set(fem)].join(', ') + ') · модели: ' + [...new Set(shim.stats.map(s => s.model))].join(', '));
  fs.writeFileSync(__dirname + '/../design/EVAL-v051-female' + (BACKUP ? '-backup' : '') + '.md', md.join('\n'));
  console.log(md.join('\n'));
  process.exit(0);
})();
