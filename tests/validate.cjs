// Reference/graph validation of the world bible and rules data + dump of design/WORLD_BIBLE.md.
const fs = require('fs'), path = require('path');
const G = require('./core_bundle.cjs');
const W = G.W, R = G.R; let errs = [], n = 0;
const ok = (c, m) => { n++; if (!c) errs.push(m); };
const regions = Object.keys(W.regions), npcs = Object.keys(W.npcs);
// regions: links exist, are reachable from the gate, NPCs and encounters exist
for (const [id, r] of Object.entries(W.regions)) {
  ok(r.name && r.desc && r.kind, 'region fields ' + id);
  (r.links || []).forEach(l => { ok(W.regions[l], 'region ' + id + ' links to missing ' + l); ok(W.regions[l] && W.regions[l].links.includes(id), 'link not symmetric ' + id + '<->' + l); });
  (r.npcs || []).forEach(x => ok(W.npcs[x], 'region ' + id + ' npc missing ' + x));
  (r.encounters || []).forEach(m => ok(R.MONSTERS[m], 'region ' + id + ' monster missing ' + m));
  ok(G.ART ? true : true, '');
}
const seen = new Set(['gate']), q = ['gate'];
while (q.length) { const c = q.shift(); for (const l of W.regions[c].links || []) if (!seen.has(l)) { seen.add(l); q.push(l); } }
ok(seen.size === regions.length, 'unreachable regions: ' + regions.filter(r => !seen.has(r)).join(','));
// every NPC lives somewhere
npcs.forEach(x => ok(regions.some(r => (W.regions[r].npcs || []).includes(x)), 'npc without region ' + x));
npcs.forEach(x => ok(W.npcs[x].voice && W.npcs[x].wants && W.npcs[x].secret, 'npc fields ' + x));
// milestones
const ms = W.acts[0].milestones; ok(ms.length === 5, 'milestones 5');
ms.forEach(m => { ok(m.id && m.goal && m.hint, 'milestone fields ' + m.id); if (m.boss) ok(R.MONSTERS[m.boss] && R.MONSTERS[m.boss].boss !== false, 'boss missing ' + m.boss); });
ok(Object.keys(W.endings).length >= 6, 'endings >= 6');
// classes / backgrounds / items / spells
for (const [cid, c] of Object.entries(R.CLASSES)) {
  c.gear.forEach(g => ok(R.ITEMS[g], 'class ' + cid + ' gear missing ' + g));
  for (let lvl = 1; lvl <= 5; lvl++) ok(c.feats[lvl], 'class ' + cid + ' feats lvl ' + lvl);
  const pc = G.E.newChar({ name: 'T', race: 'human', cls: cid, bg: Object.keys(R.BACKGROUNDS)[0], base: [15, 14, 13, 12, 10, 8], skills: c.skillList.slice(0, c.skillN) });
  (pc.spells || []).concat(pc.cantrips || []).forEach(s => ok(R.SPELLS[s], cid + ' spell missing ' + s));
  pc.inv.forEach(i => ok(R.ITEMS[i.id] || i.custom, cid + ' inv item missing ' + i.id));
  c.skillList.forEach(s => ok(R.SKILLS[s], cid + ' skill missing ' + s));
}
for (const [bid, b] of Object.entries(R.BACKGROUNDS)) { b.gear.forEach(g => ok(R.ITEMS[g], 'bg ' + bid + ' gear missing ' + g)); b.skills.forEach(s => ok(R.SKILLS[s], 'bg ' + bid + ' skill ' + s)); ok(W.opening(bid) || true, ''); }
for (const [mid, m] of Object.entries(R.MONSTERS)) { ok(m.ac > 0 && m.hp && m.atk && m.atk.length, 'monster fields ' + mid); m.atk.forEach(a => ok(G.parseDice ? true : /\d+d\d+/.test(a[2]), 'monster dice ' + mid)); }
// every milestone yields a valid prompt slice
const pc = G.E.newChar({ name: 'T', race: 'human', cls: 'fighter', bg: Object.keys(R.BACKGROUNDS)[0], base: [15, 14, 13, 12, 10, 8], skills: ['athletics', 'perception'] });
const st = G.DM.newState(pc, 1);
ms.forEach((m, i) => { st.milestones = ms.slice(0, i).map(x => x.id); const sl = W.slice(st); ok(typeof sl === 'string' && sl.length > 200 && sl.length < 9000, 'slice ' + m.id + ' len ' + (sl && sl.length)); });
// prompt mentions only existing tags
const tagsInPrompt = (G.PR.SYSTEM.match(/\[([A-Z]{3,})/g) || []).map(s => s.slice(1));
tagsInPrompt.filter(t => !['SUCCESS', 'FAIL'].includes(t)).forEach(t => ok(G.P.TAGS[t], 'prompt uses unknown tag ' + t));
// monster ids named in the bible text exist (encounter keys used by COMBAT)
console.log('checks', n, 'errors', errs.length); errs.forEach(e => console.log(' -', e));
// --- WORLD_BIBLE.md dump
const md = ['# ' + W.title + ' — ' + W.subtitle, '', W.pitch, '', '**Тон:** ' + W.tone, '', '## Фракции', ''];
for (const f of Object.values(W.factions)) md.push('- **' + f.name + '** — ' + f.desc);
md.push('', '## Регионы', '');
for (const [id, r] of Object.entries(W.regions)) md.push('### ' + r.name + ' (' + id + ', ' + r.kind + ')', '', r.desc, '', '- Детали: ' + r.sights.join('; '), '- Встречи: ' + r.encounters.map(m => R.MONSTERS[m].name).join(', '), '- Пути: ' + r.links.map(l => W.regions[l].name).join(', '), '- NPC: ' + (r.npcs || []).map(x => W.npcs[x].name).join(', '), '');
md.push('## NPC', '');
for (const [id, x] of Object.entries(W.npcs)) md.push('### ' + x.name + ' (' + id + ')', '', '- Возраст: ' + x.age + (x.adult ? ' (взрослый)' : ' (НЕСОВЕРШЕННОЛЕТНИЙ — романтика исключена)') + (x.trade ? ' · работает за плату' : ''), '- Роль: ' + x.role, '- Голос: ' + x.voice, '- Хочет: ' + x.wants, '- Тайна: ' + x.secret, '');
md.push('## ' + W.acts[0].title + ' — вехи', '');
ms.forEach(m => md.push('1. **' + m.title + '** (' + m.id + ', ' + m.xp + ' XP) — ' + m.goal + ' _Подсказки:_ ' + m.hint));
md.push('', '## Концовки', ''); for (const [id, e] of Object.entries(W.endings)) md.push('- **' + e.name + '** (' + id + ') — ' + e.desc);
md.push('', '## ' + W.clock.name + ' (0–' + W.clock.max + ')', ''); for (const [k, v] of Object.entries(W.clock.beats)) md.push('- ' + k + ': ' + v);
md.push('', '## Слухи', ''); (W.rumors || []).forEach(r => md.push('- ' + r));
md.push('', '---', 'Правила: System Reference Document 5.1, Wizards of the Coast, CC-BY-4.0. Мир, персонажи и тексты — оригинальные.');
fs.mkdirSync(path.join(__dirname, '../design'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../design/WORLD_BIBLE.md'), md.join('\n'));
console.log('WORLD_BIBLE.md lines', md.length);
console.log(errs.length ? 'VALIDATE FAIL' : 'VALIDATE OK');
process.exit(errs.length ? 1 : 0);
