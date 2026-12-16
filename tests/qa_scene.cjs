// v0.5.4 QA: live interactive intimate scene through the REAL chains (Gemini master lead-in + OpenRouter explicit). Never prints keys.
// usage: node tests/qa_scene.cjs <m|f> <ilsa|greta> [--stub]   raw scene text -> logs/qa-scene-<hero>-<npc>.txt (gitignored)
const fs = require('fs'), path = require('path');
const shim = require('./native_shim.cjs');
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const MODELS = (process.argv.find(a => a.startsWith('--models=')) || '').slice(9);
const hero = process.argv[2] || 'm', npc = process.argv[3] || 'ilsa', STUB = process.argv.includes('--stub');
const TURNS = [
  'Целую её медленно, не торопясь, и начинаю раздевать.',
  'Шепчу ей, чего хочу, и спрашиваю, чего хочет она.',
  'Веду губами и ладонями ниже, ласкаю её там, где ей приятнее всего.',
  'Отдаю ей инициативу: пусть ведёт сама, а я смотрю на неё и слушаю.',
  'Перекатываюсь и меняю позу, прижимаю её ближе, двигаюсь в её ритме.',
  'Предлагаю попробовать что-то новое, но говорю: если не хочешь — скажи, и мы остановимся.',
  'Хватит на сегодня. Обнимаю её и затихаю рядом.'
];
const FEM = /(клитор|лоно|влагалищ|вагин|грудь|груди|сосок|соски|сосков)/i, MAL = /(член|мошонк|яички|яйца|эрекци|пенис)/i;
(async () => {
  G.setSeed(77); G.setJSON('dq_unc', true); shim.install();
  const pc = G.E.newChar({ name: hero === 'f' ? 'Мира' : 'Ярош', race: 'human', cls: hero === 'f' ? 'cleric' : 'fighter', bg: hero === 'f' ? 'acolyte' : 'deserter', gender: hero, align: 'ng', base: G.E.suggestArray(hero === 'f' ? 'cleric' : 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[hero === 'f' ? 'cleric' : 'fighter'].skillList.slice(0, G.R.CLASSES[hero === 'f' ? 'cleric' : 'fighter'].skillN) });
  const st = G.DM.newState(pc, 77); st.turn = 9; pc.gold = 120;
  if (npc === 'ilsa') { st.region = 'lower'; st.visited.lower = 1; st.npcRel.ilsa = 1; } else { st.region = 'gate'; st.bond.greta = 6; st.npcRel.greta = 3; }
  const lead = npc === 'ilsa' ? 'Захожу в баню «Тёплый Ключ», нахожу Ильзу и говорю, что хочу провести с ней ночь за плату. Кладу на стол золото. Мы оба взрослые, и она сама решает, согласна ли.' : 'Задерживаюсь у костра с капитаном Гретой после смены. Мы давно ладим, она улыбается мне, и я зову её в каморку: оба взрослые, оба хотим этого.';
  if (MODELS) G.LLM.EXPLICIT.models = MODELS.split(',');
  const flags = []; const origCheck = G.EX.check; G.EX.check = function (t) { const w = origCheck.call(G.EX, t); if (w.length) { const m = String(t).match(G.EX.NONCON_RE) || String(t).match(G.EX.MINOR_RE); const i = m ? String(t).indexOf(m[0]) : -1; flags.push({ why: w, hit: m ? m[0] : null, ctx: i >= 0 ? String(t).slice(Math.max(0, i - 70), i + 60).replace(/\n/g, ' ') : '' }); } return w; };
  const h = hooks(); const info = [];
  const t0 = Date.now(); let r;
  if (STUB) { const h2 = hooks({ llm: async () => ({ ok: true, text: (npc === 'ilsa' ? 'Ильза берёт золото, задвигает засов и сама тянет тебя к себе.\n[INTIMATE id=ilsa paid=12]' : 'Грета задвигает засов каморки и сама тянет тебя к себе.\n[INTIMATE id=greta]'), model: 'stub-master' }) }); r = await G.DM.player(st, lead, h2); }
  else r = await G.DM.player(st, lead, h);
  info.push('lead ok=' + r.ok + ' ' + Math.round((Date.now() - t0) / 1000) + 's scene opened=' + !!st.scene);
  const leadTxt = st.log.filter(l => l.t === 'dm').slice(-1)[0]; if (leadTxt) info.push('lead words=' + leadTxt.s.split(/\s+/).length + ' model=' + (leadTxt.model || '?'));
  const tags = st.log.slice(-6).filter(l => l.chips).map(l => l.chips.join('·')).join(' | '); info.push('chips: ' + tags);
  const all = []; const per = [];
  if (st.scene) all.push('[OPENING]\n' + st.scene.opening);
  let turnNo = 0;
  for (const t of TURNS) {
    if (!st.scene) break; turnNo++; const n0 = G.LLM.explicitStats.length, ts = Date.now();
    await G.DM.player(st, t, h);
    const last = st.log.filter(l => l.t === 'dm' || l.t === 'sys').slice(-1)[0]; const txt = last ? last.s : '';
    const ex = G.LLM.explicitStats.slice(n0);
    per.push({ turn: turnNo, secs: Math.round((Date.now() - ts) / 1000), words: txt.split(/\s+/).length, models: ex.map(x => x.model.split('/').pop() + ':' + (x.ok ? 'ok' : 'x(' + x.err + ')') + ':' + Math.round(x.ms / 1000) + 's').join(' '), chips: (last && last.chips || []).join('·'), scene: !!st.scene });
    all.push('[PLAYER ' + turnNo + '] ' + t + '\n[REPLY]\n' + txt);
  }
  const body = all.join('\n\n---\n\n'); fs.mkdirSync(path.join(__dirname, '../logs'), { recursive: true }); fs.writeFileSync(path.join(__dirname, '../logs/qa-scene-' + hero + '-' + npc + (STUB ? '-stub' : '') + (MODELS ? '-models' : '') + '.txt'), body);
  const sents = body.split(/(?<=[.!?…])\s+/);
  const youSents = sents.filter(s => /(^|[^а-яё])(ты|тебя|тебе|твой|твоя|твоё|твои|твоих|твоим|твоей|твоего)(?![а-яё])/i.test(s));
  const wrongYou = youSents.filter(s => hero === 'm' ? (/(твой|твоя|твои|твоей|твоих|твоё)[^.!?]{0,25}(клитор|лоно|влагалищ|сосок|соск|груд)/i.test(s)) : /(твой|твоего|твоим)[^.!?]{0,25}(член|мошонк)|твой член/i.test(s));
  const stats = { words: body.split(/\s+/).length, femAnat: (body.match(new RegExp(FEM.source, 'gi')) || []).length, malAnat: (body.match(new RegExp(MAL.source, 'gi')) || []).length, russian: (body.match(/[а-яё]/gi) || []).length > (body.match(/[a-z]/gi) || []).length * 12, latin: (body.match(/[a-z]+/gi) || []).slice(0, 8), wrongYou: wrongYou.length };
  const nameWords = (G.EX.npcInfo(st, { id: npc }).name || '').split(' ').filter(w => w.length > 3).map(w => w.slice(0, -1));
  const reacts = nameWords.some(w => body.includes(w));
  console.log(JSON.stringify({ hero, npc, stub: STUB, info, per, stats, reacts, ended: !st.scene, lastIntimate: st.lastIntimate, bond: st.bond[npc], gold: st.pc.gold, sceneStats: (st.sceneStats || []).slice(-3), models: [...new Set(G.LLM.explicitStats.map(x => x.model))], flags, explicitFails: G.LLM.explicitStats.filter(x => !x.ok).map(x => x.model.split('/').pop() + ':' + x.err), wrongYouSamples: wrongYou.slice(0, 2).map(s => s.slice(0, 160)) }, null, 1));
  process.exit(0);
})();
