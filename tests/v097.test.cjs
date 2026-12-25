// v0.9.7: one standing for the hero (the rank and the court are the same thing) and a finer appearance editor.
// - Before: the rank counted titles only — a hero who founded an order, led a sect or bowed a faction stayed «никто».
// - Now: G.PW.standing sums titles, the court, a led sect, bowed factions and lands; the rank never says «никто» while the hero
//   leads something; without a title it stops at 3 (a crown still needs [TITLE]); the master's context, the endings and [TITLE]
//   see the same numbers.
// - The editor: shoulders, eye shape, a tattoo apart from scars, new haircuts / beards / face shapes / moods / scars; every option
//   changes the picture; old saves keep their tattoo; townsfolk get the new features from their own seed.
// Usage: node tests/v097.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (o) => { o = o || {}; const g = o.gender || 'f'; const pc = G.E.newChar({ name: 'Ирис', race: o.race || 'human', cls: o.cls || 'fighter', bg: 'convict', gender: g, base: G.E.suggestArray(o.cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[o.cls || 'fighter'].skillList.slice(0, 2) }); const st = G.DM.newState(pc, 7); st.turn = 5; st.pc.gold = 200; return st; };
const tag = (st, text) => { const p = G.P.parse(text); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); return { v, ch }; };
const PW = G.PW;

// ---------------------------------------------------------------- 0. basics
{
  ok((function (v) { v = String(v).split('.').map(Number); return v[0] > 0 || (v[1] > 9 || (v[1] === 9 && v[2] >= 7)); })(G.VERSION), 'version 0.9.7+: ' + G.VERSION);
  ['standing', 'nums', 'holds', 'ladder', 'track', 'ctx', 'short', 'rankName'].forEach(k => ok(typeof PW[k] === 'function', 'G.PW.' + k));
  const st = mk(); const s = PW.standing(st);
  ok(s.rank === 0 && s.name === 'никто' && !s.head && PW.short(st) === 'никто', 'a new hero is nobody');
  ok(st.power.srank === 0, 'a new game remembers the standing (0)');
}
// ---------------------------------------------------------------- 1. the court counts: founding an order makes the hero someone
{
  const st = mk();
  const r = G.RL.found(st, 'Серая Роза', 'order');
  const s = PW.standing(st);
  ok(r.ok && s.rank === 1 && s.name === 'местная предводительница' && s.head === 'Глава ордена «Серая Роза»', 'an order founded: rank 1, «Глава ордена»: ' + JSON.stringify([s.rank, s.name, s.head]));
  ok(r.ch.some(c => /♛ положение: местная предводительница — Глава ордена «Серая Роза»/.test(c)), 'founding shows the standing chip: ' + r.ch.join(' | '));
  ok(st.journal.some(j => /Положение героя: местная предводительница/.test(j.s)), 'and a journal line');
  ok(s.list.some(x => /орден «Серая Роза» \(людей 3\)/.test(x)) && s.n.fol === 3 && s.n.gold === 15, 'holds and numbers include the court: ' + JSON.stringify(s.n));
  const m = mk({ gender: 'm' }); G.RL.found(m, 'Сталь', 'company'); const sm = PW.standing(m);
  ok(sm.name === 'местный вожак' && sm.head === 'Глава наёмной роты «Сталь»', 'a man, a company: ' + sm.name + ' / ' + sm.head);
  // the court grows: the ladder (G.PW.NEED) over the summed numbers
  const R = G.RL.get(st); R.members = 40; R.infl = 35; st.power.territory = ['Ворота Скорби']; st.pc.lvl = 5;
  const s2 = PW.standing(st); ok(s2.rank === 2 && s2.name === 'хозяйка округи' && !s2.titled, 'people, influence, a land and level 4+: rank 2 without a title — «хозяйка округи»: ' + s2.name);
  const r2 = tag(st, '[POWER influence=1]'); ok(r2.ch.some(c => /♛ положение: хозяйка округи/.test(c)), 'the rise shows on the next turn: ' + r2.ch.join(' | '));
  R.members = 5000; R.infl = 100; st.power.territory = ['a', 'b', 'c', 'd', 'e']; st.pc.lvl = 20;
  const s3 = PW.standing(st); ok(s3.rank === 3 && s3.name === 'властительница края' && s3.next.rank === 4 && s3.next.miss.some(x => /титул «королева»/.test(x)), 'without a title the rank stops at 3; the next asks for a crown: ' + JSON.stringify(s3.next));
  // disbanding: the standing falls
  const st2 = mk(); G.RL.found(st2, 'Тень', 'brotherhood'); const d = G.RL.disband(st2);
  ok(d.ok && PW.standing(st2).rank === 0 && d.ch.some(c => /положение утрачено/.test(c)), 'disbanded: the standing is gone: ' + d.ch.join(' | '));
}
// ---------------------------------------------------------------- 2. an organisation, a sect, bowed factions, titles
{
  const st = mk(); const r = tag(st, '[ORG name="Певчие Пепла" kind=cult]');
  ok(PW.standing(st).rank === 1 && PW.standing(st).head === 'Глава культа «Певчие Пепла»' && r.ch.some(c => /♛ положение/.test(c)), 'a cult founded by [ORG]: rank 1, «Глава культа»');
  const s2 = mk(); G.DK.ensure(s2); s2.dk.sects.mother = { st: 'led', rank: 4, fav: 1, rites: {} };
  const ss = PW.standing(s2); ok(ss.rank === 1 && /Глава секты «Дети Тихой Матери»/.test(ss.head) && ss.n.fol === 25, 'a led sect: rank 1, «Глава секты», 25 followers: ' + JSON.stringify([ss.rank, ss.head, ss.n.fol]));
  s2.power.org = { name: 'Дети Тихой Матери', kind: 'cult' }; ok(PW.standing(s2).list.filter(x => /Тихой Матери/.test(x)).length === 1, 'the sect and its [ORG] are not counted twice');
  const s3 = mk(); G.FW.touch(s3, 'widows').st = 'vassal';
  const sv = PW.standing(s3); ok(sv.rank === 2 && /Сюзеренка «Псы Вдовы»/.test(sv.head) && sv.n.ter === 1 && sv.n.fol === 40, 'one bowed faction: rank 2, a land and its people: ' + JSON.stringify([sv.rank, sv.head, sv.n]));
  G.FW.touch(s3, 'silent').st = 'vassal'; G.FW.touch(s3, 'bandits').st = 'vassal'; ok(PW.standing(s3).rank === 3, 'three bowed factions: rank 3');
  const s4 = mk(); s4.power.titles = [{ name: 'Королева Вельмарки', rank: 4 }]; s4.power.rank = 4;
  const st4 = PW.standing(s4); ok(st4.rank === 4 && st4.name === 'королева' && st4.titled && st4.head === 'Королева Вельмарки', 'a crown: rank 4 «королева», the title is the headline');
  const s5 = mk(); s5.power.titles = [{ name: 'Барон Ольховый', rank: 2 }]; s5.power.rank = 2; G.RL.found(s5, 'Серая Роза', 'order');
  ok(PW.standing(s5).head === 'Барон Ольховый' && PW.standing(s5).name === 'леди', 'a title wins the headline over the court; titled names are gendered');
}
// ---------------------------------------------------------------- 3. [TITLE], the endings and the master's context use the same numbers
{
  const st = mk(); st.pc.lvl = 4; G.RL.found(st, 'Серая Роза', 'order'); const R = G.RL.get(st); R.members = 30; R.infl = 30; st.power.territory = ['Ворота Скорби'];
  ok(st.power.followers === 0 && PW.need(st, 2).length === 0, 'the court\'s people count for a title: ' + PW.need(st, 2).join(', '));
  const r = tag(st, '[TITLE name="Хозяйка Ворот" rank=2]'); ok(!r.v.rejected.length && st.power.rank === 2, 'a rank-2 title is accepted on the court\'s numbers: ' + r.v.rejected.join('; '));
  const p = mk(); G.DK.ensure(p); p.dk.sects.mother = { st: 'led', rank: 4, fav: 1, rites: {} }; p.power.followers = 180;
  ok(G.W.endingNeed(p, 'prophet').length === 0, '«Пророк»: a led sect is the cult, its people count: ' + G.W.endingNeed(p, 'prophet').join(', '));
  const sh = mk(); G.RL.found(sh, 'Золотая Рука', 'guild'); G.RL.get(sh).gold = 5000; G.RL.get(sh).members = 100;
  ok(G.W.endingNeed(sh, 'shadow').length === 0, '«Теневой князь»: a guild at court, its treasury and people: ' + G.W.endingNeed(sh, 'shadow').join(', '));
  ok(G.W.endingNeed(sh, 'king').length > 0, 'a crown still needs a title');
  const ctx = G.W.slice(st);
  ok(/ПОЛОЖЕНИЕ ГЕРОЯ/.test(ctx) && /ранг 2 — леди/.test(ctx) && /Не называй героя «никем»/.test(ctx) && /Следующий ранг \(3/.test(ctx), 'the master sees the standing: ' + (ctx.match(/ПОЛОЖЕНИЕ ГЕРОЯ[^\n]*/) || [''])[0].slice(0, 200));
  ok(!/летописец/i.test(ctx) && !/ВЛАСТЬ И ВЛАДЕНИЯ/.test(ctx), 'one standing line, nothing forbidden in the context');
  const nob = mk(); ok(/ПОЛОЖЕНИЕ ГЕРОЯ: никто \(ни титула, ни своего дела\)/.test(G.W.slice(nob)) && G.PW.ctx(nob).length < 160, 'a nobody is told as one, in a short line: ' + G.PW.ctx(nob).length);
}
{ // the backup prompt (a hard cap): a leader's long standing line is shortened, essentials first, and recent turns stay
  const st = mk(); st.region = 'gate'; G.RL.found(st, 'Серая Роза', 'order'); G.FW.touch(st, 'widows').st = 'vassal'; G.DK.ensure(st); st.dk.sects.mother = { st: 'led', rank: 4, fav: 1, rites: {} };
  for (let i = 0; i < 30; i++) st.history.push({ role: 'user', content: 'Игрок: действие ' + i + ' ' + 'слово '.repeat(80) }, { role: 'assistant', content: 'Проза мастера. '.repeat(120) });
  st.history.push({ role: 'user', content: 'Игрок: спрашиваю Грету про вора' }); st.summary = 'Летопись '.repeat(450); st.dmNotes = 'н'.repeat(600);
  const lite = G.PR.buildLite(st, '[ДВИЖОК] хвост'), sys = lite[0].content;
  ok(lite.length >= 3 && /спрашиваю Грету/.test(lite[lite.length - 1].content), 'backup prompt: recent turns kept with a leader: ' + lite.map(m => m.role + ':' + m.content.length).join(' '));
  ok(/ПОЛОЖЕНИЕ ГЕРОЯ: ранг 2 — [^\n]*Глава ордена «Серая Роза»[^\n]*Не называй героя «никем»/.test(sys), 'backup prompt: the rank, the role and the rule survive the cut');
}
// ---------------------------------------------------------------- 4. old saves: the standing is remembered silently
{
  const st = mk(); G.RL.found(st, 'Серая Роза', 'order'); delete st.power.srank; const j0 = st.journal.length;
  const st2 = G.DM.migrate(JSON.parse(JSON.stringify(st)));
  ok(st2.power.srank === 1, 'migrate: the standing a save already has is remembered: ' + st2.power.srank);
  const r = tag(st2, '[POWER influence=1]'); ok(!r.ch.some(c => /♛/.test(c)), 'no «rose» chip after loading');
}
// ---------------------------------------------------------------- 5. the editor: new fields and options
{
  const F = k => G.AP.field(k), has = (k, v) => !!F(k) && F(k).opts.some(o => o[0] === v);
  ok(has('shoulders', 'broad') && has('eyeShape', 'tilted') && has('tattoo', 'cheek'), 'new fields: shoulders, eye shape, tattoo');
  ok(['side', 'back', 'twin', 'mohawk', 'curly'].every(v => has('hairStyle', v)) && ['sideburns', 'short', 'forked'].every(v => has('beard', v)), 'new haircuts and beards');
  ok(['oval', 'round', 'long', 'square'].every(v => has('face', v)) && ['smile', 'angry', 'cold'].every(v => has('mood', v)) && ['scar_chin', 'claws', 'blind'].every(v => has('marks', v)), 'new face shapes, moods, scars');
  ok(!has('marks', 'tattoo_face') && F('hairStyle').opts.filter(o => o[0] === 'curly').length === 1, 'tattoos left the scars field; curly listed once');
  const a = G.AP.norm({ marks: 'tattoo_neck' }, 'm'); ok(a.marks === 'none' && a.tattoo === 'neck', 'an old «tattoo_neck» save keeps its tattoo: ' + a.marks + '/' + a.tattoo);
  const b = G.AP.norm({ marks: 'tattoo_face', tattoo: 'arm' }, 'm'); ok(b.tattoo === 'arm' && b.marks === 'none', 'a chosen tattoo is not overwritten');
  ok(G.AP.norm({ beard: 'forked' }, 'f').beard === 'none', 'no beard for a heroine');
  const D = G.AP.describe({ gender: 'm', look: { shoulders: 'broad', eyeShape: 'narrow', mood: 'smile', face: 'square', tattoo: 'cheek', marks: 'claws', beard: 'sideburns', hairStyle: 'mohawk' } });
  ok(/широкие плечи/.test(D) && /узкий прищур/.test(D) && /лёгкая улыбка/.test(D) && /тяжёлая челюсть/.test(D) && /татуировка полосами на скулах/.test(D) && /следы когтей/.test(D) && /бакенбарды/.test(D) && /ирокез/.test(D), 'the master hears every new feature: ' + D);
}
// ---------------------------------------------------------------- 6. every option changes the picture
{
  const pc = (g, look, race) => ({ gender: g, look: G.AP.norm(look, g), cls: 'fighter', race: race || 'human', inv: [] });
  const uri = s => (s.match(/href="([^"]+)"/) || [])[1];
  const feat = s => ((s.match(/data-px="([^"]*)"/) || [])[1] || '').split(' ');
  ['face', 'eyeShape', 'mood', 'hairStyle', 'beard', 'marks', 'tattoo', 'shoulders'].forEach(k => {
    const g = 'm', base = { hairLen: 'mid', hairStyle: k === 'hairStyle' ? 'loose' : 'messy' };
    const b0 = uri(G.AP.svg(pc(g, Object.assign({}, base)))), seen = {};
    G.AP.field(k).opts.forEach(o => { if (k === 'face' && G.AP.BEARDISH[o[0]]) return; const lk = Object.assign({}, base); lk[k] = o[0]; const s = G.AP.svg(pc(g, lk)), u = uri(s);
      ok(!/NaN/.test(s) && u, k + '=' + o[0] + ' renders');
      if (o[0] !== G.AP.DEF[k] && !(k === 'hairStyle' && o[0] === 'loose') && !(k === 'shoulders' && o[0] === 'mid')) ok(u !== b0, k + '=' + o[0] + ' changes the picture');
      seen[u] = (seen[u] || 0) + 1; });
    ok(Object.values(seen).every(v => v === 1), k + ': no two options draw the same picture');
  });
  const f = s => feat(G.AP.svg(pc('m', s)));
  ok(f({ hairLen: 'mid', hairStyle: 'mohawk' }).includes('mohawk') && f({ hairLen: 'mid', hairStyle: 'shaved' }).includes('undercut') && f({ hairLen: 'long', hairStyle: 'twin' }).includes('twin') && f({ hairLen: 'long', hairStyle: 'tail' }).includes('tail'), 'feature marks: mohawk, undercut, twin braids, tail');
  ok(['sideburns', 'short', 'forked', 'long'].every(bd => f({ beard: bd }).includes('beard:' + bd)), 'feature marks for the beards');
  ok(f({ tattoo: 'neck' }).includes('tattoo') && f({ tattoo: 'arm' }).includes('tattoo'), 'the neck and arm tattoos are drawn');
  ['dwarf', 'elf', 'halforc', 'tiefling', 'gnome', 'dragonborn', 'halfling'].forEach(r => ['mohawk', 'twin', 'side', 'back'].forEach(h => { const s = G.AP.svg(pc('m', { hairStyle: h, hairLen: 'long', beard: 'forked', mood: 'angry', eyeShape: 'big', face: 'long', tattoo: 'cheek', marks: 'claws' }, r)); ok(!/NaN/.test(s) && /data:image\/png/.test(s), r + ' ' + h + ' renders'); }));
  // a beard leaves the cheeks: no pale band under the nose (the old «mask»): the skin under the eyes stays skin, the jaw is hair
  const P1 = G.AP.paint(pc('m', { beard: 'beard', hairLen: 'short' })), P0 = G.AP.paint(pc('m', { beard: 'none', hairLen: 'short' }));
  const W = G.PX.W, at = (p, x, y) => p.buf[y * W + x];
  let ey = 0; for (let y = 20; y < 50 && !ey; y++) if (at(P0, 34, y) === 0x100b0e) ey = y + 1; // the lash line → the eye row
  ok(ey > 0 && at(P1, 33, ey + 4) === at(P0, 33, ey + 4) && at(P1, 30, ey + 13) !== at(P0, 30, ey + 13), 'the beard grows below the cheek line (cheek skin kept, jaw covered)');
  // the head close-up for the editor buttons
  const th = G.AP.svg(pc('m', { mood: 'smile' }), { head: 'face', size: 44 }); ok(/class="pxhead"/.test(th) && /viewBox="62 60 76 76"/.test(th) && /width="44"/.test(th), 'a face close-up for the option buttons');
  ok(/viewBox="38 4 124 124"/.test(G.AP.svg(pc('m', {}), { head: 'head' })), 'a head close-up');
}
// ---------------------------------------------------------------- 7. townsfolk get the new features, stable
{
  const a1 = G.NP.build({ name: 'Гаврила', role: 'стражник', look: 'угрюмый, с перебитым носом и серьгой' }), a2 = G.NP.build({ name: 'Гаврила', role: 'стражник', look: 'угрюмый, с перебитым носом и серьгой' });
  ok(JSON.stringify(a1.look) === JSON.stringify(a2.look) && a1.look.mood === 'stern', 'NPC looks are stable and keep their hints');
  const seen = { eyeShape: {}, shoulders: {}, mood: {}, face: {} };
  for (let i = 0; i < 120; i++) { const L = G.NP.build({ name: 'Житель' + i, role: 'селянин' }).look; Object.keys(seen).forEach(k => { seen[k][L[k]] = 1; }); }
  ok(Object.keys(seen.eyeShape).length >= 4 && Object.keys(seen.shoulders).length === 3 && seen.mood.smile && Object.keys(seen.face).length >= 6, 'townsfolk vary in the new features: ' + JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, Object.keys(v)]))));
  const h = G.NP.build({ name: 'Бронислав', role: 'кузнец', look: 'плечистый, с бакенбардами и ирокезом, улыбчивый, шрам на губе' });
  ok(h.look.shoulders === 'broad' && h.look.beard === 'sideburns' && h.look.hairStyle === 'mohawk' && h.look.mood === 'smile' && h.look.marks === 'scar_lip', 'NPC description hints: ' + JSON.stringify([h.look.shoulders, h.look.beard, h.look.hairStyle, h.look.mood, h.look.marks]));
  const t = G.NP.build({ name: 'Угорь', role: 'вор' }); ok(t.look.tattoo === 'neck' && t.look.marks === 'none', 'a known NPC with a neck tattoo keeps it: ' + t.look.tattoo);
}
console.log(bad ? 'V097 FAILED ' + bad + '/' + n : 'V097 OK ' + n);
process.exit(bad ? 1 : 0);
