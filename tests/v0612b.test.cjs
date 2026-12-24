// v0.6.1.2 (part 2): new backgrounds, appearance fields + editor, quest descriptions, starting scenarios
global.window = {};
const G = require('./core_bundle.cjs'); G.UI = {}; G.esc = G.esc || (s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
eval(require('fs').readFileSync(__dirname + '/../src/c0y_look.js', 'utf8'));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { G.setSeed(5); return G.E.newChar(Object.assign({ name: 'Мира', race: 'human', cls: 'rogue', bg: 'acolyte', gender: 'm', base: G.E.suggestArray('rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.rogue.skillList.slice(0, 4) }, o || {})); };
const turn = (st, text) => { const v = G.P.validate(st, G.P.parse(text).tags); const ch = G.P.apply(st, v); G.QD.fill(st, G.P.parse(text).prose); return { v, ch }; };

// ---------- backgrounds
const NEW = ['smuggler', 'noble', 'hunter', 'informer', 'urchin'];
ok(Object.keys(G.R.BACKGROUNDS).length >= 12, 'twelve backgrounds (v0.9.9: more, a few retired for new heroes)');
NEW.forEach(b => {
  const d = G.R.BACKGROUNDS[b];
  ok(d && d.skills.length === 2 && d.skills.every(s => G.R.SKILLS[s]) && d.feature.length > 40 && d.gear.every(g => G.R.ITEMS[g] && G.R.ITEM_INFO[g]), 'background data ' + b);
  const c = mk({ bg: b }); ok(d.gear.every(g => c.inv.some(i => i.id === g)), 'starting gear ' + b);
  ok(G.GN.bg(mk({ bg: b, gender: 'f' })) !== d.name && /[а-я]/.test(G.GN.bg(mk({ bg: b, gender: 'f' }))), 'feminine name ' + b);
  const op = G.W.opening(c); ok(op.indexOf(d.name) < 0 && op.split('\n\n').length >= 5, 'gate opening line ' + b);
  ok(G.ST.BGL[b] && G.ST.BGL[b].length > 30, 'scenario line ' + b);
  const st = G.DM.newState(c, 3); ok(JSON.stringify(G.PR.state(st)).indexOf(d.feature.slice(0, 20)) >= 0, 'feature reaches the master ' + b);
});
ok(Object.keys(G.R.BACKGROUNDS).every(b => G.ST.BGL[b]), 'every background has a place-neutral line');
ok(['smuggler_token', 'signet_ring', 'informer_badge', 'plague_map'].every(i => G.R.ITEMS[i].cost === 0), 'keepsakes are worth nothing to traders');

// ---------- appearance
const A = G.AP.norm({ acc: ['earring', 'earrings', 'bogus', 'amulet', 'chain', 'eyepatch'], tone: { hair: 9, skin: -7, eye: 'x' }, brows: 'zzz', mood: 'smirk' }, 'm');
ok(A.acc.length <= 3 && A.acc.indexOf('bogus') < 0 && !(A.acc.indexOf('earring') >= 0 && A.acc.indexOf('earrings') >= 0), 'multi field: valid, unique, capped, earring/earrings exclusive: ' + A.acc);
ok(A.tone.hair === 3 && A.tone.skin === -3 && A.tone.eye === 0, 'tones clamped');
ok(A.brows === 'natural' && A.mood === 'smirk', 'unknown option falls back, known kept');
ok(G.AP.norm({ acc: 'nosering' }).acc.join() === 'nosering', 'a single string becomes a list');
ok(G.AP.norm({ beard: 'long', face: 'moustache' }, 'f').beard === 'none' && G.AP.norm({ beard: 'long', face: 'moustache' }, 'f').face === 'plain', 'no facial hair for a heroine');
ok(G.AP.facial({ beard: 'none', face: 'beard' }) === 'beard' && G.AP.facial({ beard: 'goatee', face: 'beard' }) === 'goatee', 'facial hair: field wins, old face option still drawn');
const legacy = mk({ look: { face: 'beard' } }), modern = mk({ look: { face: 'plain', beard: 'beard' } });
const strip = s => s.replace(/ap\d+_/g, 'X_');
ok(strip(G.AP.svg(legacy)) === strip(G.AP.svg(modern)), 'an old «face: beard» save draws the same beard as the new field');
const D = G.AP.describe(mk({ look: { nose: 'hooked', brows: 'thick', mood: 'weary', head: 'hood', acc: ['amulet', 'earring'], paint: 'kohl', beard: 'goatee', eyes: 'odd', marks: 'pox' } }));
ok(/нос с горбинкой/.test(D) && /густые брови/.test(D) && /усталый вид/.test(D) && /капюшон/.test(D) && /амулет/.test(D) && /серьга/.test(D) && /подведённые глаза/.test(D) && /бородка/.test(D) && /разные глаза/.test(D) && /оспины/.test(D), 'description covers the new details: ' + D);
ok(G.AP.describe(mk()).indexOf('нос') < 0 && G.AP.describe(mk()).indexOf('брови') < 0, 'plain defaults add nothing to the description');
const base = mk(), s0 = strip(G.AP.svg(base));
['brows', 'nose', 'lips', 'mood', 'beard', 'paint', 'head', 'acc'].forEach(k => G.AP.field(k).opts.forEach(o => { if (o[0] === base.look[k] || (Array.isArray(base.look[k]) && !base.look[k].length && false)) return; const c = JSON.parse(JSON.stringify(base)); c.look[k] = G.AP.field(k).multi ? [o[0]] : o[0]; if (JSON.stringify(G.AP.norm(c.look, 'm')[k]) === JSON.stringify(G.AP.norm(base.look, 'm')[k])) return; ok(strip(G.AP.svg(c)) !== s0, 'portrait changes: ' + k + '=' + o[0]); }));
ok(strip(G.AP.svg(mk({ look: { tone: { hair: 2 } } }))) !== s0 && strip(G.AP.svg(mk({ look: { tone: { skin: -2 } } }))) !== s0 && strip(G.AP.svg(mk({ look: { tone: { eye: 3 } } }))) !== s0, 'tone sliders change the portrait');
ok(/data-px="[^"]*\bodd\b/.test(G.AP.svg(mk({ look: { eyes: 'odd' } }))) && !/\bodd\b/.test(G.AP.svg(mk({ look: { eyes: 'blue' } })).match(/data-px="([^"]*)"/)[1]), 'odd eyes get a second iris colour');
['dwarf', 'gnome', 'halfling', 'elf', 'halforc', 'tiefling', 'dragonborn'].forEach(r => { const s = G.AP.svg(mk({ race: r, look: { head: 'hood', acc: ['earrings', 'amulet', 'eyepatch'], beard: 'long', mood: 'sad', paint: 'war', nose: 'broken' } })); ok(/^<svg/.test(s) && !/NaN|undefined/.test(s), 'full kit renders for ' + r); });
// editor
let html = G.LK.html({ gender: 'f', look: {}, cls: 'rogue', race: 'human' }, {});
ok(G.AP.GROUPS.every(g => html.indexOf('id="lkg_' + g[0] + '"') >= 0) && /data-lk-preset="veteran"/.test(html) && /data-lk-undo/.test(html) && /data-lk-tone="hair"/.test(html) && /data-lk-m="acc"/.test(html), 'editor: sections, presets, undo, tones, multi-select');
ok(!/data-lk-f="beard"/.test(html) && !/data-lk-v="beard"/.test(html) && !/data-lk-v="stubble"/.test(html), 'editor: no facial hair for a heroine');
html = G.LK.html({ gender: 'm', look: { face: 'beard' }, cls: 'rogue', race: 'human' }, {});
ok(/class="btn red" data-lk-f="beard" data-lk-v="beard"/.test(html) && !/data-lk-f="face" data-lk-v="beard"/.test(html), 'editor: an old face beard shows up in the facial hair row');
ok(/disabled aria-label="отменить"/.test(html), 'undo disabled without history');
ok(/data-lk-v="odd" style="[^"]*"><span style="[^"]*linear-gradient/.test(G.LK.html({ gender: 'm', look: {} }, {})), 'odd eyes chip shows two colours');
ok(/Выбери пол героя/.test(G.LK.html({ gender: null, look: {} }, {})) && !/class="btn red" data-lk-g/.test(G.LK.html({ gender: null, look: {} }, {})), 'creation: no gender preselected until chosen');
for (let i = 0; i < 200; i++) { const f = G.AP.FIELDS[i % G.AP.FIELDS.length]; const v = G.LK.randField(f, 'f'); if (f.k === 'beard') ok(v === 'none', 'random: no beard for a heroine'); if (f.multi) ok(Array.isArray(v) && v.length <= f.multi, 'random multi in range'); }
ok(G.LK.PRESETS.every(p => { const L = G.AP.norm(Object.assign({}, G.AP.DEF, p[2]), 'm'); return Object.keys(p[2]).every(k => JSON.stringify(L[k]) === JSON.stringify(p[2][k])); }), 'presets use valid options only');
// NPC portraits get the new details deterministically
const np1 = G.NP.build({ name: 'Гаврила', role: 'стражник', look: 'угрюмый, с перебитым носом и серьгой' }), np2 = G.NP.build({ name: 'Гаврила', role: 'стражник', look: 'угрюмый, с перебитым носом и серьгой' });
ok(JSON.stringify(np1.look) === JSON.stringify(np2.look) && np1.look.nose === 'broken' && np1.look.mood === 'stern' && np1.look.acc.indexOf('earring') >= 0, 'NPC hints: nose, mood, earring; stable');
const moods = {}; for (let i = 0; i < 60; i++) moods[G.NP.build({ name: 'Житель' + i, role: 'селянин' }).look.mood] = 1; ok(Object.keys(moods).length >= 3, 'NPC faces vary: ' + Object.keys(moods));

// ---------- quests
let st = G.DM.newState(mk(), 4);
let r = turn(st, 'Старик хватает тебя за рукав.\n[QUEST add=well title="Колодец" desc="Старик Ефим просит проверить, кто по ночам отравляет колодец у часовни. Обещает пять золотых." giver="старик Ефим"]');
let q = st.quests.well; ok(q && q.desc.indexOf('Ефим') >= 0 && q.giver === 'старик Ефим' && q.where.indexOf('Ворота Скорби') === 0 && q.day === 1 && !q.fresh && !q.auto, 'desc, giver, place and day stored');
r = turn(st, 'Сторож мнётся у ворот. «Слушай. Мой сын ушёл в Клоаку за крысоловом и не вернулся. Найди его, а? Я заплачу чем смогу». Он отворачивается.\n[QUEST add=son title="Сын сторожа"]');
ok(st.quests.son.auto === 1 && /Клоак/.test(st.quests.son.desc) && /Найди/.test(st.quests.son.desc) && st.quests.son.desc.length <= 240, 'fallback description from the text: ' + st.quests.son.desc);
ok(((st.quests.son.desc.match(/«/g) || []).length === (st.quests.son.desc.match(/»/g) || []).length), 'fallback keeps quote marks balanced');
r = turn(st, 'x\n[QUEST add=empty title="Пусто"]'); ok(typeof st.quests.empty.desc === 'string', 'a one-word turn does not break the fallback');
for (let i = 0; i < 8; i++) turn(st, 'Ты узнаёшь новое.\n[QUEST upd=well note="заметка ' + i + '"]');
ok(st.quests.well.notes.length === 6 && st.quests.well.notes[5].s === 'заметка 7' && st.quests.well.notes[0].d === 1, 'progress notes: last six kept');
r = turn(st, 'Готово.\n[QUEST done=well note="Отравителем оказался мельник; Ефим заплатил."]');
ok(st.quests.well.state === 'done' && /мельник/.test(st.quests.well.outcome) && st.quests.well.endDay === 1, 'outcome stored on completion');
r = turn(st, 'Готово.\n[QUEST upd=well note="поздно"]'); ok(st.quests.well.notes.length === 6, 'no notes on a finished quest');
r = turn(st, 'x\n[QUEST add=son title="Другое" desc="другое описание"]'); ok(st.quests.son.title === 'Сын сторожа' && st.quests.son.desc.indexOf('другое') < 0, 'adding an existing quest keeps it (desc kept)');
st.quests.bare = { title: 'Без описания', state: 'active', desc: '' }; turn(st, 'x\n[QUEST add=bare title="Без описания" desc="Теперь с описанием."]'); ok(st.quests.bare.desc === 'Теперь с описанием.', 'a repeated add fills a missing description');
turn(st, 'x\n[QUEST add=evil title="Зло" desc="<b>жирный</b> {y}" giver="<i>кто</i>"]'); ok(st.quests.evil && !/[<>{}]/.test(st.quests.evil.desc + st.quests.evil.giver), 'desc / giver cleaned of markup');
ok(G.QD.clean('a [ITEM +x] b\u0007c', 50) === 'a ITEM +x b c', 'clean drops brackets and control characters');
// the cap counts active quests only
st = G.DM.newState(mk(), 4); for (let i = 0; i < 30; i++) { turn(st, 'x\n[QUEST add=q' + i + ' title="Задание ' + i + '" desc="d"]'); turn(st, 'x\n[QUEST done=q' + i + ']'); }
turn(st, 'x\n[QUEST add=fresh title="Новое" desc="d"]'); ok(st.quests.fresh && st.quests.fresh.state === 'active', 'finished quests no longer block new ones (was a hard cap of 25 in all)');
for (let i = 0; i < 20; i++) turn(st, 'x\n[QUEST add=a' + i + ' title="Активное ' + i + '" desc="d"]');
ok(Object.keys(st.quests).filter(k => st.quests[k].state === 'active').length === 15, 'at most 15 active quests');
ok(Object.keys(st.quests).length <= G.QD.MAX_ALL + 1, 'old finished quests are pruned: ' + Object.keys(st.quests).length);
// a finished quest still pointed at by an item survives pruning
st = G.DM.newState(mk(), 4); turn(st, 'x\n[QUEST add=keepme title="Хранимое" desc="d"]'); turn(st, 'x\n[QUEST done=keepme]'); G.E.addItem(st.pc, 'q_keep', 1, true, { name: 'Печать', kind: 'trinket' }).quest = 'keepme'; // e.g. an older save
for (let i = 0; i < 45; i++) { turn(st, 'x\n[QUEST add=z' + i + ' title="З ' + i + '" desc="d"]'); turn(st, 'x\n[QUEST done=z' + i + ']'); }
ok(st.quests.keepme, 'a finished quest an item still points at is not pruned');
// prompt + migration
st = G.DM.newState(mk(), 4); turn(st, 'x\n[QUEST add=well title="Колодец" desc="Проверить отравленный колодец у часовни."]'); turn(st, 'x\n[QUEST upd=well note="следы ведут к мельнице"]');
const ctx = JSON.stringify(G.PR.state(st)); ok(/Колодец — Проверить отравленный колодец/.test(ctx) && /последнее: следы ведут к мельнице/.test(ctx), 'master sees description and the last note');
ok(/desc=/.test(G.PR.SYSTEM ? String(G.PR.SYSTEM) : '') || /desc=\\"1–2 предложения/.test(require('fs').readFileSync(__dirname + '/../src/a6_prompt.js', 'utf8')), 'protocol docs ask for desc=');
const old = G.DM.newState(mk(), 4); old.quests = { ferry: { title: 'Паром', state: 'active' }, odd: { title: 5, state: 'done', notes: 'x' } };
old.log.push({ t: 'dm', s: 'Олеся вздыхает. «Цепь опять лопнула. Найди, кто подпиливает паромную цепь, и я перевезу тебя бесплатно».', chips: ['задание: Паром'] });
const mig = G.DM.migrate(JSON.parse(JSON.stringify(old)));
ok(/цепь/.test(mig.quests.ferry.desc) && mig.quests.ferry.auto === 1 && Array.isArray(mig.quests.ferry.notes), 'old save: description recovered from the turn that gave the quest');
ok(typeof mig.quests.odd.title === 'string' && Array.isArray(mig.quests.odd.notes) && mig.quests.odd.desc === '', 'old save: broken quest fields repaired');
// UI card (escaping)
if (typeof G.UI.questTab !== 'function') { global.esc = G.esc; }

// ---------- starting scenarios
ok(G.ST.LIST.length >= 8 && G.ST.LIST[0].id === 'gate', 'eight starts, classic first');
ok(G.DM.newState(mk(), 4).region === 'gate' && G.DM.newState(mk(), 4).scenario === 'gate' && G.DM.newState(mk(), 4, { scenario: 'nope' }).region === 'gate', 'default and unknown start = the gate');
G.ST.LIST.forEach(sc => {
  const c = mk({ bg: 'hunter', gender: 'f' }), g0 = c.gold, s = G.DM.newState(c, 9, { scenario: sc.id });
  ok(G.W.regions[s.region] && s.scenario === sc.id && s.log.length === 1 && s.history.length === 1 && s.journal.length >= 1, sc.id + ': region and fresh logs');
  if (sc.id === 'gate') return;
  ok(s.region === sc.region && s.visited[sc.region] && s.map && s.map.visited[G.MAP.node(sc.region)], sc.id + ': visited + map');
  ok(s.log[0].s.indexOf(G.ST.BGL.hunter) >= 0 && s.log[0].s.length > 500 && !/\[|\]/.test(s.log[0].s), sc.id + ': opening with background line');
  const qk = Object.keys(s.quests); ok(qk.length === 1 && s.quests[qk[0]].desc.length > 60 && s.quests[qk[0]].state === 'active' && s.quests[qk[0]].where, sc.id + ': first quest with description');
  ok(s.dmNotes.length > 80 && /Начало/.test(s.dmNotes), sc.id + ': notes for the master');
  (sc.met || []).forEach(k => ok(s.met[k] && G.W.npcs[k], sc.id + ': met ' + k));
  ok(s.pc.gold === g0 + (sc.gold || 0), sc.id + ': gold');
  const sv = G.DM.migrate(JSON.parse(JSON.stringify(s))); ok(sv && sv.region === s.region && sv.scenario === sc.id && sv.quests[qk[0]].desc === s.quests[qk[0]].desc, sc.id + ': survives save/load');
  ok(!/\b(пришёл|сказал|нашёл|понял|сам)\b/.test(s.log[0].s), sc.id + ': opening avoids gendered past forms');
  const p = JSON.stringify(G.PR.state(s)); ok(p.indexOf(G.W.regions[sc.region].name) >= 0, sc.id + ': master state names the region');
});
const low = G.DM.newState(mk(), 4, { scenario: 'lower' }); ok(low.milestones.m1_gate && G.W.currentMilestone(low).id === 'm2_source', 'inside the city: the gate milestone counts as reached');
const cap = G.DM.newState(mk(), 4, { scenario: 'capital' }); const letter = cap.pc.inv.find(i => i.quest === 'irena_letter'); ok(letter && /Пепельного/.test(letter.name), 'capital start: quest letter in the bag, linked to its quest');
const fr = G.DM.newState(mk(), 4, { scenario: 'frontier' }); ok(fr.npcRel.bogdan === 1, 'frontier start: the ataman likes the hero');
const seen = {}; for (let i = 0; i < 200; i++) seen[G.ST.random()] = 1; ok(Object.keys(seen).length === G.ST.LIST.length, 'random start covers all');
// milestone on turn 0 counts
const m0 = G.DM.newState(mk(), 4); m0.turn = 0; G.P.apply(m0, G.P.validate(m0, G.P.parse('x\n[MILESTONE m1_gate]').tags)); ok(G.W.currentMilestone(m0).id === 'm2_source', 'a milestone reached on turn 0 is not lost');

console.log(bad ? 'V0612B FAILED ' + bad + '/' + n : 'V0612B OK ' + n); process.exit(bad ? 1 : 0);
