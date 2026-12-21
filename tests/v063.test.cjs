// v0.6.3: clothing (wardrobe, OUTFIT tag), anatomy on portraits (figure, forms in place, Adam's apple), companions (COMPANION tag, combat, rests, saves), custom techniques, spells and signature magic.
// Usage: node tests/v063.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const section = (name, fn) => { try { fn(); } catch (e) { bad++; console.log('FAIL', name, 'threw', e && e.stack); } };

// ---------- clothing
section('clothing', () => {
G.setSeed(5);
G.setSeed(5);
const c = G.E.newChar({ name:'Мира', race:'human', cls:'rogue', bg:'acolyte', gender:'f', base:G.E.suggestArray('rogue',[15,14,13,12,10,8]), skills:G.R.CLASSES.rogue.skillList.slice(0,2) });
c.look = G.AP.norm({}, 'f');
const st = G.DM.newState(c, 5);
const tag = (raw) => { const p = G.P.parse('Проза.\n'+raw); const v = G.P.validate(st, p.tags); const r = G.P.apply(st, v); return {v, r}; };
const H = st.pc || st.char || st.hero; ok(!!H, 'hero in state: '+Object.keys(st).filter(k=>typeof st[k]==='object').slice(0,12));
let x = tag('[OUTFIT wear=noble]');
ok(G.DR.cur(H, H.look) !== 'noble', 'noble refused when not owned; cur='+G.DR.cur(H,H.look)+' rej='+JSON.stringify(x.v.rejected));
x = tag('[OUTFIT give=noble]');
ok(H.inv.some(i=>i.id==='noble_attire'), 'give adds noble_attire');
x = tag('[OUTFIT wear="дворянский камзол" col=винный]');
ok(G.DR.cur(H,H.look)==='noble' && H.look.clothCol==='wine', 'wear by words + colour: '+G.DR.cur(H,H.look)+' '+H.look.clothCol);
ok(H.inv.find(i=>i.id==='noble_attire').eq, 'outfit item equipped');
ok(/знат|дворян/i.test(G.AP.describe(H)), 'describe mentions it: '+G.AP.describe(H).slice(-140));
x = tag('[ОДЕЖДА надеть=охотничья]');
ok(G.DR.cur(H,H.look)==='hunter' && !H.inv.find(i=>i.id==='noble_attire').eq, 'plain style takes outfit off: '+G.DR.cur(H,H.look));
// inventory equip / unequip
const idx = H.inv.findIndex(i=>i.id==='noble_attire');
G.IS.equip(H, idx, 'clothes'); ok(H.look.clothes==='noble', 'inventory equip -> noble');
G.IS.unequip(H, H.inv[idx]); ok(H.look.clothes==='hunter', 'inventory unequip -> back to hunter: '+H.look.clothes);
// dropping the item: cur falls back
H.inv[idx].eq = true; H.look.clothes='noble'; H.dressPrev={clothes:'dark'}; H.inv.splice(idx,1);
ok(G.DR.cur(H,H.look)==='dark', 'lost item -> previous style: '+G.DR.cur(H,H.look));
// sanitize / save roundtrip
const s2 = G.DM.sanitize ? G.DM.sanitize(JSON.parse(JSON.stringify(st))) : st;
ok(!!s2, 'sanitize ok');
// tell
G.DR.tell(st,'a'); G.DR.tell(st,'b'); const last = st.history[st.history.length-1];
ok(/Героиня переоделась: b/.test(last.content) && !/переодел(ся|ась): a/.test(st.history[st.history.length-2].content||''), 'tell replaces unsent note');
// bad tags
x = tag('[OUTFIT wear=скафандр]'); ok(x.v.rejected.length>0, 'unknown outfit rejected: '+x.v.rejected);
// armour hide
H.look.armorVis='hide'; const sv=G.AP.svg(H); ok(/dress:/.test(sv), 'portrait carries dress marker');
// portrait differs per style
const seen=new Set(); ['tunic','robe','peasant','work','smith','coat','hunter','dark','cassock','healer','scholar','river','raider','rags'].forEach(s=>{H.look.clothes=s; seen.add(G.AP.svg(H));}); ok(seen.size===14,'14 plain styles distinct: '+seen.size);
});

// ---------- the outfit items have complete cards (the slot line once read «Слот: undefined»)
section('outfit cards', () => {
  Object.keys(G.DR.ITEMS).forEach(id => { const inf = G.N.itemInfo({ id, qty: 1 }), h = G.N.itemInfoHtml(inf, s => String(s)); ok(!/undefined|NaN|\[object/.test(h) && /Вес/.test(h) && /одежда/.test(h), id + ' card: ' + inf.lines.join(' | ')); });
});

// ---------- rescue lines at 0 HP are proper combat log entries (they were plain strings: invisible on screen)
section('rescue log', () => {
  G.setSeed(9); const pc = G.E.newChar({ name: 'Тарас', race: 'human', cls: 'fighter', bg: 'acolyte', gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
  const st = G.DM.newState(pc, 4); G.C.start(st, ['zombie']); const cb = st.combat; pc.res.resolve = 1; pc.hp = 3; const n = cb.log.length;
  G.E.damage(pc, 8, 'дробящий', cb.log);
  const added = cb.log.slice(n);
  ok(pc.hp === 1 && added.length === 1 && typeof added[0] === 'object' && /Упрямство одиночки/.test(added[0].s), 'resolve keeps the hero up and logs an entry: ' + JSON.stringify(added));
  ok(cb.log.every(l => l && typeof l.s === 'string'), 'no plain strings in the combat log');
});

// ---------- anatomy: a figure option, forms between the shoulders and the belt, gendered details, clothed and non-explicit
section('anatomy', () => {
  const mk = (g, look, cls, o) => { G.setSeed(5); const c = G.E.newChar({ name: 'Мира', race: (o && o.race) || 'human', cls: cls || 'rogue', bg: 'acolyte', gender: g, base: G.E.suggestArray(cls || 'rogue', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls || 'rogue'].skillList.slice(0, 2) }); c.look = G.AP.norm(look || {}, g); return c; };
  const feat = c => (G.AP.svg(c).match(/data-px="([^"]*)"/) || [, ''])[1].split(' ');
  const fld = G.AP.field('figure');
  ok(fld && fld.opts.map(o => o[0]).join() === 'soft,mid,bold', 'figure field: ' + JSON.stringify(fld && fld.opts));
  ok(G.AP.norm({}, 'f').figure === 'mid' && G.AP.norm({ figure: 'weird' }, 'm').figure === 'mid', 'figure defaults to mid and rejects junk');
  for (const cls of ['rogue', 'fighter', 'wizard', 'cleric', 'barbarian']) {
    const f = feat(mk('f', {}, cls)), m = feat(mk('m', {}, cls));
    ok(f.includes('bust') && f.includes('waist') && !f.includes('pecs') && !f.includes('adam'), cls + ' woman: bust and waist, no male marks: ' + f.join(' '));
    ok(m.includes('pecs') && !m.includes('bust'), cls + ' man: chest muscles, no bust: ' + m.join(' '));
    // the figure option changes only the torso, below the neck and above the bottom edge: never the face
    for (const g of ['f', 'm']) {
      const A = G.AP.paint(mk(g, { figure: 'soft' }, cls), {}).buf, B = G.AP.paint(mk(g, { figure: 'bold' }, cls), {}).buf, rows = [];
      for (let i = 0; i < 80 * 104; i++) if (A[i] !== B[i]) rows.push(Math.floor(i / 80));
      const lo = Math.min.apply(null, rows), hi = Math.max.apply(null, rows);
      ok(rows.length > 0, cls + ' ' + g + ': soft and bold figures differ');
      if (g === 'f') ok(lo >= 64 && hi <= 100, cls + ' woman: bust and waist sit on the chest and at the belt (rows ' + lo + '..' + hi + ')');
      else ok(lo >= 48 && hi <= 80, cls + ' man: neck and chest only (rows ' + lo + '..' + hi + ')');
    }
  }
  ok(feat(mk('m', {})).includes('adam'), "a man's bare neck shows the Adam's apple");
  ok(!feat(mk('f', {})).includes('adam'), 'a woman has none');
  const neu = feat(mk('n', {}));
  ok(!neu.includes('bust') && !neu.includes('adam'), 'neutral gender: neither bust nor Adam\'s apple: ' + neu.join(' '));
  // the words match the picture
  const dF = G.AP.describe(mk('f', { figure: 'bold' })), dM = G.AP.describe(mk('m', { figure: 'bold' })), dS = G.AP.describe(mk('f', { figure: 'soft' }));
  ok(/формами|фигура/.test(dF) && /мышц/.test(dM) && dS !== dF, 'describe speaks of the figure: ' + [dF, dM, dS].join(' / ').slice(0, 300));
  ok(!/обнаж|голая|голый|сосок|соск/.test([dF, dM, dS].join(' ')), 'descriptions stay non-explicit');
  // bare arms for the smith's sleeves and the sleeveless vest
  ok(G.AP.WAIST_Y === 92 && typeof G.AP.bodyField === 'function' && typeof G.AP.pxBuild === 'function', 'anatomy hooks present');
  // the age clamp still holds for any figure
  const kid = mk('f', { figure: 'bold', age: 9 }); ok(G.AP.norm(kid.look, 'f').age >= 18, 'portraits stay adult: age ' + G.AP.norm(kid.look, 'f').age);
});

// ---------- companions
section('companions', () => {
G.setSeed(7);
const c = G.E.newChar({ name: 'Ярош', race: 'human', cls: 'fighter', bg: 'acolyte', gender: 'm', base: G.E.suggestArray('fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES.fighter.skillList.slice(0, 2) });
G.E.levelUp(c); G.E.levelUp(c); G.E.levelUp(c); G.E.levelUp(c); // level 5
const st = G.DM.newState(c, 5);
const tag = (raw) => { const p = G.P.parse('Проза.\n' + raw); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); return { v, ch }; };
let x = tag('[COMPANION join="Тиша-пепельник"]'); ok(!st.party || !st.party.length, 'child refused: ' + x.v.rejected);
x = tag('[COMPANION join="Король Казимир IV"]'); ok(!G.PT.list(st).length, 'king refused: ' + x.v.rejected);
x = tag('[COMPANION join="Капитан Грета Вдовья"]'); ok(G.PT.list(st).length === 1 && G.PT.list(st)[0].role === 'tank', 'Greta joins as tank: ' + JSON.stringify(G.PT.list(st)[0]) + ' ch=' + JSON.stringify(x.ch));
x = tag('[COMPANION join="Грета"]'); ok(G.PT.list(st).length === 1 && /уже идёт/.test(x.v.rejected.join()), 'no duplicate: ' + x.v.rejected);
x = tag('[СПУТНИК join="Доктор Лазарь Мороз"]'); ok(G.PT.list(st).length === 2 && G.PT.list(st)[1].role === 'healer', 'Lazar joins as healer');
x = tag('[COMPANION join="Охотник Сила"]'); ok(G.PT.list(st).length === 2 && /двое/.test(x.v.rejected.join()), 'third refused: ' + x.v.rejected);
x = tag('[COMPANION join="Йорген" age=15]'); ok(/взросл/.test(x.v.rejected.join()), 'age 15 refused');
// prompt
const ps = G.PR.state(st); ok(/спутники/.test(ps) && /Грета/.test(ps), 'prompt state lists companions');
// combat
G.SK && (G.SK.manual = false);
G.C.start(st, ['bandit', 'bandit', 'zombie']); const cb = st.combat; cb.enemies.forEach(e => { e.hp = e.max = 30; e.zone = 0; });
let rounds = 0; while (!cb.over && rounds < 12) { st.pc.hp = st.pc.hpMax; G.C.enemyTurn(st); rounds++; }
const lines = cb.log.map(l => l.s); const pl = lines.filter(s => /Грета|Лазарь/.test(s));
ok(pl.some(s => /Грета/.test(s) && /урона|промах/.test(s)), 'Greta attacks: ' + pl.filter(s => /^.*Грета —/.test(s)).slice(0, 2).join(' / '));
ok(lines.some(s => /по спутнику/.test(s)), 'enemies strike companions sometimes: ' + lines.filter(s => /по спутнику/.test(s)).length);
console.log('  rounds', rounds, 'over', cb.over, cb.result, 'party', JSON.stringify(G.PT.list(st).map(m => [m.name, m.hp, m.max, m.down])));
// force a down companion and finish
G.PT.list(st)[1].hp = 0; G.PT.list(st)[1].down = true;
cb.enemies.forEach(e => { e.dead = true; e.hp = 0; }); G.C.checkEnd(st); const fin = G.C.finish(st);
ok(/Спутники:/.test(fin.summary) && !G.PT.list(st)[1].down && G.PT.list(st)[1].hp === 1, 'finish: summary + downed companion back at 1 hp: ' + fin.summary.split('Спутники:')[1]);
// healer raises the hero
G.PT.list(st)[0].down = true; G.PT.list(st)[0].hp = 0; st.pc.hp = 0; st.pc.deathSaves = { s: 0, f: 1 };
G.C.start(st, ['bandit']); if (!st.combat.over) { st.combat.enemies[0].zone = 3; G.C.enemyTurn(st); }
ok(st.pc.hp > 0 && st.combat.log.some(l => /поднимает тебя/.test(l.s)), 'healer raises the fallen hero: hp ' + st.pc.hp);
st.combat = null;
// rest
G.PT.list(st).forEach(m => { m.hp = 1; }); tag('[REST long]'); ok(G.PT.list(st).every(m => m.hp === m.max), 'long rest heals companions');
// leave via tag
x = tag('[COMPANION leave="Лазарь" why="ушёл лечить больных"]'); ok(G.PT.list(st).length === 1 && x.ch.some(s => /ушёл/.test(s)), 'leave by tag: ' + x.ch);
// dismiss by player
G.PT.dismiss(st, 'greta'); ok(G.PT.list(st).length === 0 && /отпустил/.test(st.history[st.history.length - 1].content), 'dismiss + note for master');
// sanitize garbage
st.party = [{ name: '<b>Икс</b>', role: 'nope', hp: 'x' }, null, 5, { name: 'Икс' }, { name: 'Зет', role: 'tank', hp: 9999, max: 3 }, { name: 'Ю', role: 'caster' }];
G.DM.sanitize(st); ok(st.party.length === 2 && st.party[0].role === 'support' && st.party[1].hp <= st.party[1].max, 'sanitize: ' + JSON.stringify(st.party.map(m => [m.name, m.role, m.hp, m.max])));
// mock invite
const r = G.MOCK.reply([{ role: 'system', content: 'x' }, { role: 'user', content: 'Я предлагаю Охотник Сила отправиться со мной в путь — стать моим спутником.' }]);
ok(/\[COMPANION join="Охотник Сила"\]/.test(r), 'mock agrees');
});

// ---------- custom techniques, spells, signature magic
section('magic', () => {
G.setSeed(11); G.SK.manual = false;
const mk = (cls, lv) => { const c = G.E.newChar({ name: 'Ива', race: 'human', cls, bg: 'acolyte', gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }); for (let i = 1; i < lv; i++) G.E.levelUp(c); return c; };
// fighter: techniques + signature
const f = mk('fighter', 5), st = G.DM.newState(f, 5); const c = st.pc;
ok(!G.MX.addSpell(c, { name: 'Икс', form: 'bolt', elem: 'fire', lvl: 1 }).ok, 'fighter cannot make spells');
let r = G.MX.addTech(c, { name: 'Волчий укус', open: 'feint', fin: 'trip' }); ok(r.ok, 'tech created');
ok(!G.MX.addTech(c, { name: '<b>x</b>', open: 'feint', fin: 'trip' }).ok, 'bad name refused');
r = G.MX.addTech(c, { name: 'Таран', open: 'rush', fin: 'stun' }); ok(r.ok, 'tech 2');
r = G.MX.setSig(c, { name: 'Пепельная кровь', form: 'burst', elem: 'fire', abil: 'con', rider: 'push' }); ok(r.ok && c.res.sig === G.MX.sigMax(c), 'signature set, uses ' + c.res.sig);
ok(G.MX.sigPower(c) === 3, 'power at level 5 = 3');
const sd = G.R.SPELLS[G.MX.sigId(c)]; ok(sd && sd.lvl === 0 && sd.dmg === '5d6' && sd.rider === 'push', 'sig def: ' + JSON.stringify(sd));
// combat
G.C.start(st, ['bandit', 'bandit', 'zombie']); let cb = st.combat; cb.enemies.forEach(e => { e.hp = e.max = 60; e.zone = 0; }); cb.playerFirst = true; cb.actionUsed = false; cb.bonusUsed = false;
const t0 = c.res.tech; let rolls = G.MX.tech(st, c.mx.tech[0].id, 0);
ok(c.res.tech === t0 - 1 && cb.actionUsed && rolls.length >= 1, 'technique spends use + action, rolls ' + rolls.length);
ok(cb.log.some(l => /Приём «Волчий укус»/.test(l.s)), 'technique logged: ' + cb.log.slice(-3).map(l => l.s).join(' / '));
cb.actionUsed = false; cb.actSpellLvl = 0; cb.bonusSpell = 0; const s0 = c.res.sig, hp0 = cb.enemies.map(e => e.hp);
rolls = G.MX.castSig(st, 0);
ok(c.res.sig === s0 - 1 && cb.enemies.some((e, i) => e.hp < hp0[i]), 'signature burst cast: ' + cb.log.slice(-4).map(l => l.s).join(' / '));
ok(cb.log.some(l => /отлетает/.test(l.s)) || cb.enemies.every((e, i) => e.hp === hp0[i] || e.dead), 'push rider applied');
// no uses
c.res.tech = 0; cb.actionUsed = false; G.MX.tech(st, c.mx.tech[0].id, 0); ok(/короткий отдых/.test(cb.log[cb.log.length - 1].s), 'no uses refused');
st.combat = null;
G.E.shortRest(c); ok(c.res.tech === G.MX.techMax(c), 'short rest restores techniques');
c.res.sig = 0; G.E.longRest(c); ok(c.res.sig === G.MX.sigMax(c), 'long rest restores signature');
// wizard: custom spells
const w = mk('wizard', 5), st2 = G.DM.newState(w, 6), cw = st2.pc;
ok(G.MX.maxCircle(cw) === 3, 'wizard 5 max circle 3: ' + G.MX.maxCircle(cw));
r = G.MX.addSpell(cw, { name: 'Ледяной шип', form: 'bolt', elem: 'cold', lvl: 0 }); ok(r.ok && cw.cantrips.indexOf(r.x.id) >= 0, 'custom cantrip in list');
r = G.MX.addSpell(cw, { name: 'Гроза', form: 'burst', elem: 'lightning', lvl: 3, rider: 'slow' }); ok(r.ok && cw.spells.indexOf(r.x.id) >= 0 && G.R.SPELLS[r.x.id].dmg === '5d6', 'custom 3rd circle burst: ' + G.R.SPELLS[r.x.id].dmg);
ok(!G.MX.addSpell(cw, { name: 'Слишком', form: 'bolt', elem: 'fire', lvl: 4 }).ok, 'circle above slots refused');
ok(!G.MX.addSpell(cw, { name: 'Огненный шар', form: 'bolt', elem: 'fire', lvl: 1 }).ok, 'name of an SRD spell refused');
const gid = r.x.id; const slots0 = cw.slots.slice();
G.C.start(st2, ['bandit', 'bandit']); cb = st2.combat; cb.enemies.forEach(e => { e.hp = e.max = 80; e.zone = 1; }); cb.actionUsed = false; cb.bonusUsed = false; cb.actSpellLvl = 0; cb.bonusSpell = 0;
rolls = G.C.cast(st2, gid, 0); ok(cw.slots[2] === slots0[2] - 1, 'custom spell spends a 3rd circle slot: ' + JSON.stringify(slots0) + '→' + JSON.stringify(cw.slots));
ok(cb.log.some(l => /Гроза/.test(l.s)), 'custom spell logged: ' + cb.log.slice(-3).map(l => l.s).join(' / '));
st2.combat = null;
// mend out of combat
r = G.MX.addSpell(cw, { name: 'Тёплые руки', form: 'mend', elem: 'fire', lvl: 1 }); cw.hp = 3; const u = G.MX.useOutside(st2, 'spell', r.x.id); ok(u.ok && cw.hp > 3, 'heal outside combat: ' + u.say);
ok(!G.MX.addSpell(cw, { name: 'Четвёртое', form: 'bolt', elem: 'fire', lvl: 1 }).ok, 'max 3 custom spells');
// prompt + save roundtrip
ok(/своя_магия/.test(G.PR.state(st2)) && /Гроза/.test(G.PR.state(st2)), 'prompt lists custom magic');
const saved = JSON.parse(JSON.stringify(st2)); saved.pc.spells = saved.pc.spells.filter(x => x.indexOf('cx_') !== 0); saved.pc.mx.tech = [{ name: 'x<script>', open: 'feint', fin: 'nope' }];
const ld = G.DM.migrate(saved); ok(ld.pc.spells.indexOf(gid) >= 0 && ld.pc.mx.tech.length === 0, 'load re-registers custom spells, drops bad techniques');
// level-up keeps them
G.E.levelUp(cw); ok(cw.spells.indexOf(gid) >= 0, 'level-up keeps custom spells');
});

console.log((bad ? 'FAILED ' : 'OK ') + n + ' checks, ' + bad + ' failed');
process.exit(bad ? 1 : 0);
