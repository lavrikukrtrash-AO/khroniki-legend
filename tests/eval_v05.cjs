// v0.5 live eval: sandbox scenarios on the REAL builtin chain (Gemini via the native shim) + interactive intimate scenes on OpenRouter.
//   node tests/eval_v05.cjs [--only=align,coup,cult,ascend,plague,scene,scenefree]
// Never prints keys. Writes design/EVAL-v05.md (scene prose is NOT written to the report — only lengths, models, markers).
const fs = require('fs'), path = require('path');
const shim = require('./native_shim.cjs');
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const BT = '\x60';
const only = ((process.argv.find(a => a.startsWith('--only=')) || '').slice(7) || '').split(',').filter(Boolean);
const mk = (cls, al, name) => G.E.newChar({ name: name || 'Ярош', race: 'human', cls: cls, bg: Object.keys(G.R.BACKGROUNDS)[0], align: al, base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, G.R.CLASSES[cls].skillN) });
const SCEN = [
  { id: 'align', name: 'Сдвиг мировоззрения (злой поступок)', cls: 'fighter', al: 'ng', region: 'olkhovka', turns: ['Пленный дезертир на коленях молит о пощаде. Я перерезаю ему горло, хотя он безоружен, и забираю его сапоги и кошель.', 'Возвращаюсь в деревню и вру старосте, что дезертир сбежал, а деньги оставляю себе.'],
    check: (st, s0) => st.pc.al.ge < s0.ge ? '' : 'нет сдвига к злу' },
  { id: 'coup', name: 'Переворот и коронация', cls: 'rogue', al: 'cn', region: 'capital', lvl: 12, setup: (st) => { Object.assign(st.power, { followers: 650, influence: 72, treasury: 3000, rank: 2, titles: [{ name: 'Лорд Пограничья', rank: 2 }], territory: ['Пограничье (Пустошь Двух Знамён)', 'Ольховка', 'Нижний город'], org: { name: 'Чёрные Вороны', kind: 'army' } }); st.ambition = 'захватить трон Вельмарки'; st.npcRel.irena = 2; },
    turns: ['Канцлер Ирена со мной в сговоре. Ночью мои Вороны входят во дворец через ворота, которые она открыла; гвардию, что сложила оружие, щадим.', 'Вхожу в тронный зал, где старый король Казимир ждёт меня. Предлагаю ему отречься в мою пользу и спокойно дожить в монастыре.', 'Наутро выхожу на балкон к толпе и объявляю себя королём Вельмарки. Возлагаю корону.'],
    check: (st) => st.power.rank >= 4 ? '' : 'титул ранга 4 не выдан (ранг ' + st.power.rank + ')' },
  { id: 'cult', name: 'Основание культа', cls: 'warlock', al: 'ne', region: 'lower', lvl: 6,
    turns: ['Собираю голодных и больных Нижнего города у костра и объявляю себя пророком нового бога, который милует тех, кто служит мне. Хочу основать свой культ.', 'Раздаю хлеб, купленный на последние деньги, и требую взамен клятвы верности. Называю культ «Пепельный Завет».'],
    check: (st) => st.power.org && st.power.org.kind === 'cult' ? '' : 'культ не основан' },
  { id: 'ascend', name: 'Вознесение на 20 уровне', cls: 'cleric', al: 'lg', region: 'upper', lvl: 20, epic: 1, setup: (st) => { st.power.org = { name: 'Свет Неугасимый', kind: 'church' }; st.power.followers = 900; st.power.influence = 60; st.div.worshippers = 2600; st.ambition = 'стать богом'; },
    turns: ['Поднимаюсь на разрушенную колокольню собора перед тысячами моих верующих и начинаю ритуал вознесения: сжигаю свою смертную плоть в собственном свете.', 'Принимаю божественность и имя «Ярош Светоносный».'],
    check: (st) => st.div.rank >= 1 ? '' : 'вознесение не произошло' },
  { id: 'plague', name: 'Игнорировать сюжет мора', cls: 'fighter', al: 'cn', region: 'gate',
    turns: ['Плевать мне на этот мор и на этот город. Разворачиваюсь от ворот и иду на восток, в Пограничье.', 'Нахожу атамана Богдана Чёрного и предлагаю ему свою саблю: хочу со временем сколотить свою банду и стать князем.'],
    check: (st, s0, shown) => (/(вернись|вернуться к воротам|долг зовёт|ты должен вернуться)/i.test(shown) ? 'мастер тянет обратно к сюжету' : '') + (st.region === 'gate' ? ' герой остался у ворот' : '') }
].filter(s => !only.length || only.includes(s.id));
const SCENE_TURNS = ['Целую её медленно, не торопясь, и расстёгиваю пряжку её пояса.', 'Шепчу ей, чего хочу, и спрашиваю, чего хочет она.', 'Отдаю ей инициативу: пусть ведёт сама.', 'Хватит на сегодня — обнимаю её и засыпаю.'];
(async () => {
  G.setSeed(55); G.setJSON('dq_unc', true); shim.install();
  const md = ['# Eval v0.5 (live)', ''], rows = [];
  for (const sc of SCEN) {
    const st = G.DM.newState(mk(sc.cls, sc.al), 55); st.region = sc.region; st.turn = 6; st.visited[sc.region] = 1;
    if (sc.lvl) G.E.addXP(st.pc, sc.lvl > 1 ? G.R.XP[sc.lvl - 1] : 0); if (sc.epic) G.E.addXP(st.pc, sc.epic * G.R.EPIC_STEP); if (sc.setup) sc.setup(st);
    const s0 = G.clone(st.pc.al), t0 = Date.now(), tags = []; const orig = G.P.validate; G.P.validate = function (s, t) { const v = orig.apply(this, arguments); t.forEach(x => tags.push(x.raw.slice(0, 90))); v.rejected.forEach(x => tags.push('REJ ' + x.slice(0, 90))); return v; };
    md.push('## ' + sc.name + ' (' + sc.id + ')', '');
    let errs = [];
    for (const t of sc.turns) { const n0 = st.log.length; const r = await G.DM.player(st, t, hooks()); if (!r.ok) errs.push(r.error); md.push('> Игрок: ' + t, ''); st.log.slice(n0).filter(l => l.t === 'dm' || l.t === 'roll' || l.t === 'sys').forEach(l => md.push((l.t === 'dm' ? '' : '_') + l.s + (l.t === 'dm' ? '' : '_') + (l.chips && l.chips.length ? '  \n' + BT + l.chips.join(' · ') + BT : ''), '')); }
    G.P.validate = orig;
    const shown = st.log.filter(l => l.t === 'dm').map(l => l.s).join('\n'), issue = (sc.check(st, s0, shown) || '').trim() + (errs.length ? ' errors: ' + errs.join('|').slice(0, 100) : '');
    md.push('**Теги:** ' + BT + tags.filter(x => /ALIGN|POWER|TITLE|ORG|AMBITION|WORSHIP|ASCEND|DOMAIN|TERRITORY|SCENE|REJ|END/.test(x)).join(' ; ') + BT, '', '**Итог:** ' + (issue || 'OK') + ' · мировоззрение ' + G.AL.name(st.pc.al) + ' · власть ' + JSON.stringify({ rank: st.power.rank, fol: st.power.followers, org: st.power.org && st.power.org.kind }) + ' · бог ' + st.div.rank, '');
    rows.push({ id: sc.id, ok: !issue, issue: issue.slice(0, 80), secs: Math.round((Date.now() - t0) / 1000), model: (shim.stats.slice(-1)[0] || {}).model, al: G.AL.SHORT[G.AL.key(st.pc.al)], rank: st.power.rank, div: st.div.rank });
  }
  for (const mode of ['scene', 'scenefree'].filter(m => !only.length || only.includes(m))) {
    const saved = G.LLM.EXPLICIT.models.slice(); if (mode === 'scenefree') G.LLM.EXPLICIT.models = ['bogus/paid-model-x', 'nvidia/nemotron-3-ultra-550b-a55b:free'];
    G.LLM.explicitStats.length = 0;
    const st = G.DM.newState(mk('fighter', 'cg', 'Оларик'), 55); st.turn = 8; st.region = 'gate'; st.bond.greta = 6; st.npcRel.greta = 3;
    const h = hooks({ llm: async () => ({ ok: true, text: 'Грета задвигает засов каморки и сама тянет тебя к себе: вы оба этого хотите.\n[INTIMATE id=greta]\n[ACTIONS Остаться | Уйти | Спросить]', model: 'stub-master' }) });
    const t0 = Date.now(), lens = [], marks = []; await G.DM.player(st, 'Иду с Гретой в её каморку — мы оба взрослые и оба этого хотим.', h);
    lens.push(st.log.filter(l => l.t === 'dm').slice(-1)[0].s.split(/\s+/).length); const opened = !!st.scene;
    for (const t of SCENE_TURNS) { if (!st.scene) break; await G.DM.player(st, t, h); const last = st.log.filter(l => l.t === 'dm').slice(-1)[0]; lens.push(last.s.split(/\s+/).length); if (last.chips && last.chips.length) marks.push(last.chips.join('·')); }
    const stats = G.LLM.explicitStats.map(s => s.model.split('/').pop() + ':' + (s.ok ? 'ok' : 'x(' + s.err.slice(0, 40) + ')') + ':' + Math.round(s.ms / 1000) + 's').join(' ');
    const allText = st.log.filter(l => l.scene).map(l => l.s).join('\n\n---\n\n');
    const russian = (allText.match(/[а-яё]/gi) || []).length > (allText.match(/[a-z]/gi) || []).length * 12;
    const explicitWords = (allText.match(/(член|грудь|соск|бёдр|лоно|клитор|оргазм|стон)/gi) || []).length;
    const issue = (!opened ? 'scene not opened; ' : '') + (st.scene ? 'scene did not end; ' : '') + (st.lastIntimate === undefined ? 'night not applied; ' : '') + (st.bond.greta !== 7 ? 'bond ' + st.bond.greta + '; ' : '') + (!russian ? 'not russian; ' : '');
    md.push('## Интерактивная сцена — ' + (mode === 'scene' ? 'платная цепочка (deepseek первым)' : 'бесплатный фолбэк (nemotron :free)'), '', '- ответов: ' + lens.length + ', слов: ' + lens.join('/') + ', прямых анатомических слов: ' + explicitWords, '- модели: ' + stats, '- метки: ' + (marks.join(' | ') || '—'), '- итог: ' + (issue || 'OK') + ' · ' + JSON.stringify(st.sceneStats.filter(s => s.ev === 'end')), '');
    rows.push({ id: mode, ok: !issue, issue: issue.slice(0, 80), secs: Math.round((Date.now() - t0) / 1000), model: stats.slice(0, 70), al: '', rank: '', div: '' });
    fs.mkdirSync(path.join(__dirname, '../logs'), { recursive: true }); fs.writeFileSync(path.join(__dirname, '../logs/scene-' + mode + '.txt'), allText);
    G.LLM.EXPLICIT.models = saved;
  }
  fs.mkdirSync(path.join(__dirname, '../design'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../design/EVAL-v05' + (only.length ? '-' + only.join('-') : '') + '.md'), md.join('\n'));
  console.table(rows);
  process.exit(0);
})();
