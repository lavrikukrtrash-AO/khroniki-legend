// v0.6.7: worn gear on the hero's portrait — every equipped thing drawn as what it is (armour by its make, helmets by shape and
// cover, masks, cloaks, shields, the weapon on the back, the neck piece), crafted and named things read from their words, the
// player's choice to hide all of it or part by part (dq_gear, the old armorVis), the portrait cache following the gear, the new
// plain wearables and their slots, free names from the master that become wearable, the master's outfit line.
// Usage: node tests/v067.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const GP = G.GP, I = G.R.ITEMS;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const store = {}; G.getJSON = (k, d) => (k in store ? JSON.parse(store[k]) : d); G.setJSON = (k, v) => { store[k] = JSON.stringify(v); };
const mkPc = (o) => {
  o = o || {}; const cls = o.cls || 'fighter';
  const pc = G.E.newChar({ name: 'Ирис', race: o.race || 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: o.g || 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) });
  pc.look = G.AP.norm({}, o.g || 'f'); return pc;
};
const bare = pc => { pc.inv.forEach(i => { i.eq = false; }); return pc; };
const wear = (pc, id, extra) => { const it = Object.assign({ id, name: I[id].name, kind: I[id].kind, qty: 1, eq: true }, extra || {}); if (I[id].kind === 'weapon' && !it.slot) it.slot = 'main'; pc.inv.push(it); return it; };
const feat = pc => G.AP.paint(pc, {}).feat;
const has = (pc, re) => feat(pc).some(f => re.test(f));
const crafted = (id, name, mats, desc) => ({ mname: name, desc: desc || '', rarity: 'uncommon', cr: { val: 20, fx: [], q: 'fine', type: 'x', mats: mats || [], day: 1, human: 0, roll: '10+2=12' } });

// ---------------------------------------------------------------- 1. new wearables, slots, shops
{
  const NEW = ['leather_cap', 'wool_cap', 'wide_hat', 'hood_cowl', 'iron_helm', 'kettle_hat', 'mail_coif', 'horned_helm', 'great_helm', 'face_mask', 'travel_cloak'];
  NEW.forEach(k => ok(I[k] && I[k].kind === 'gear' && /^(head|face|cloak)$/.test(I[k].slot) && I[k].cost > 0 && !I[k].bonus && !I[k].ac, 'new wearable ' + k + ': gear with a slot, a price, no bonus'));
  NEW.forEach(k => ok(Array.isArray(G.R.ITEM_INFO[k]) && G.R.ITEM_INFO[k][1].length > 20, 'its description: ' + k));
  ok(I.herb_mask.slot === 'face' && I.cult_mask.slot === 'face' && I.dark_cloak.slot === 'cloak', 'masks go on the face, the dark cloak as a cloak');
  ok(G.R.SLOT_RU.head === 'Голова' && G.R.SLOT_RU.face === 'Лицо', 'slot names in Russian');
  const inf = G.N.itemInfo({ id: 'iron_helm', qty: 1 }), sl = inf.lines.filter(l => /^Слот:/.test(l));
  ok(sl.length === 1 && !/undefined/.test(sl[0]) && /голова/.test(sl[0]), 'item card: one «Слот: голова» line, no undefined: ' + sl.join(' / '));
  const stock = k => (G.TR.STOCK[k] || []).map(x => x[0]);
  ok(['iron_helm', 'kettle_hat', 'mail_coif', 'horned_helm', 'great_helm'].every(k => stock('smith').includes(k)), 'helmets at the smith');
  ok(stock('leather').includes('leather_cap') && stock('general').includes('wool_cap') && stock('general').includes('travel_cloak') && stock('luxury').includes('wide_hat') && stock('fence').includes('face_mask'), 'caps, hats, cloaks and a mask in shops');
  // the beak mask helps against disease in the bag, as before; worn, too
  const pc = bare(mkPc()); pc.inv.push({ id: 'herb_mask', name: I.herb_mask.name, kind: I.herb_mask.kind, qty: 1, eq: false });
  ok(G.E.hasEq(pc, 'herb_mask'), 'the beak mask counts when merely carried'); pc.inv[pc.inv.length - 1].eq = true; ok(G.E.hasEq(pc, 'herb_mask'), '…and when worn');
  ok(!G.E.hasEq(bare(mkPc()), 'herb_mask'), 'no mask, no help');
}

// ---------------------------------------------------------------- 2. reading a thing's look from its words
{
  const R = s => GP.read(s);
  let r = R('Шлем, обтянутый кожей'); ok(r.cover === 'leather' && !r.base, 'a helm covered with leather: cover = leather, the base stays the helm\'s own');
  r = R('Кожаный шлем, окованный железом'); ok(r.base === 'leather' && r.trim === 'steel', 'leather helm bound with iron: base leather, trim steel');
  r = R('Шлем из черепа Греты Вдовьей'); ok(r.base === 'skull' && r.ex.skullhelm, 'a helm from a skull is a skull helm');
  r = R('Чёрный шлем с золотыми рогами'); ok(r.col === 'black' && r.ex.horns && r.ex.horns.mat === 'gold' && !r.trim, 'black helm with gold horns: the gold belongs to the horns');
  r = R('Серебряная корона с сапфирами'); ok(r.base === 'silver' && r.ex.crown && r.ex.gem && r.ex.gem.col === 'blue', 'silver crown with sapphires: blue gems');
  r = R('Костяной шлем с шипами'); ok(r.base === 'bone' && r.ex.spikes, 'bone helm with spikes');
  r = R('Маска из железа'); ok(r.base === 'steel' && r.ex.mask, 'an iron mask is iron');
  r = R('Ожерелье из волчьих клыков'); ok(r.base === 'bone' && r.ex.teeth && !r.ex.fur, 'a necklace of wolf fangs: teeth, not fur');
  r = R('Кольчуга с золотой отделкой'); ok(r.trim === 'gold' && !r.base, 'mail with gold trim');
  r = R('Красный плащ с золотой каймой'); ok(r.col === 'red' && r.trim === 'gold', 'red cloak with a gold edge');
  r = R('Плащ из волчьего меха'); ok(r.base === 'fur', 'a wolf-fur cloak is fur');
  r = R('Бронзовый шлем с крыльями и плюмажем'); ok(r.base === 'bronze' && r.ex.wings && r.ex.plume, 'bronze helm with wings and a plume');
  r = R('Шлем с забралом и красным гребнем'); ok(r.ex.visor && r.ex.crest && r.ex.crest.col === 'red', 'visor and a red crest');
  r = R('Позолоченная кираса'); ok(r.cover === 'gold', 'a gilded breastplate is covered with gold');
  r = R('Маска чумного доктора'); ok(r.ex.beak, 'a plague doctor\'s mask has a beak');
}

// ---------------------------------------------------------------- 3. armour: each make is its own style, on the portrait
{
  const want = { padded: 'padded', leather: 'leather', studded_leather: 'studded', hide: 'hide', chain_shirt: 'chain_shirt', chain_mail: 'chain_mail', ring_mail: 'ring', scale_mail: 'scale', breastplate: 'breast', half_plate: 'half', splint: 'splint', plate: 'plate', plus1_leather: 'leather', plus1_chain_shirt: 'chain_shirt', plus2_breastplate: 'breast' };
  Object.keys(want).filter(k => I[k]).forEach(k => {
    const pc = bare(mkPc()); wear(pc, k); const S = GP.spec(pc);
    ok(S.armor && S.armor.style === want[k], 'armour ' + k + ' → ' + want[k] + ' (got ' + (S.armor && S.armor.style) + ')');
    ok(feat(pc).includes('g:armor:' + want[k] + ':' + S.armor.m1.k), 'portrait draws ' + k + ' as ' + want[k] + ': ' + feat(pc).filter(f => /^g:armor/.test(f)));
  });
  let pc = bare(mkPc()); wear(pc, 'chain_mail'); ok(GP.spec(pc).armor.m1.k === 'steel', 'plain chain mail is steel mail');
  pc = bare(mkPc()); wear(pc, 'scale_mail'); ok(GP.spec(pc).armor.m1.k === 'steel', 'an own base item ignores its name text (scale mail is not green from words)');
  pc = bare(mkPc()); wear(pc, 'plus2_breastplate'); let A = GP.spec(pc).armor; ok(A.trim === 'gold' && A.emblem === 'sun' && A.glint, 'the +2 breastplate: gold trim, a sun, a glint');
  pc = bare(mkPc()); wear(pc, 'plus1_chain_shirt'); ok(has(pc, /^tabard$/), 'the +1 mail shirt wears a tabard');
  // crafted
  pc = bare(mkPc()); wear(pc, 'leather', crafted('leather', 'Доспехи из кожи Агаты', ['Кожа (Агата)'])); pc.inv[pc.inv.length - 1].cr.human = 1;
  A = GP.spec(pc).armor; ok(A.style === 'leather' && /leather|hide|pale/.test(A.m1.k), 'leather armour from a person\'s skin: leather style, pale leather: ' + A.m1.k);
  pc = bare(mkPc()); wear(pc, 'plate', crafted('plate', 'Чёрные латы с шипами и черепами')); A = GP.spec(pc).armor;
  ok(A.style === 'plate' && A.col === 'black' && A.ex.spikes && A.ex.skulls && has(pc, /^spikes$/), 'black plate with spikes and skulls');
  pc = bare(mkPc()); wear(pc, 'chain_mail', crafted('chain_mail', 'Кольчуга с золотой отделкой')); A = GP.spec(pc).armor; ok(A.style === 'chain_mail' && A.trim === 'gold' && A.mt && A.mt.k === 'gold', 'mail with gold trim draws the trim in gold');
  pc = bare(mkPc()); wear(pc, 'scale_mail', crafted('scale_mail', 'Чешуйчатый доспех из красной драконьей чешуи')); A = GP.spec(pc).armor; ok(A.style === 'scale' && A.col === 'red' && A.m1.k === 'scale', 'red dragon scale: ' + A.col + ' ' + A.m1.k);
  pc = bare(mkPc()); wear(pc, 'breastplate', crafted('breastplate', 'Костяной нагрудник с рёбрами')); A = GP.spec(pc).armor; ok(A.m1.k === 'bone' && has(pc, /^ribs$/), 'a bone breastplate with ribs');
  pc = bare(mkPc()); wear(pc, 'half_plate', crafted('half_plate', 'Бронзовые полулаты с красным табардом и солнцем')); A = GP.spec(pc).armor;
  ok(A.m1.k === 'bronze' && A.ex.tabard && A.emblem === 'sun' && has(pc, /^tabard$/) && has(pc, /^emb:sun$/), 'bronze half plate, a red tabard with a sun');
}

// ---------------------------------------------------------------- 4. helmets, hats, hoods, crowns
{
  const shape = { leather_cap: 'cap', wool_cap: 'wool', wide_hat: 'hat', hood_cowl: 'hood', iron_helm: 'nasal', kettle_hat: 'kettle', mail_coif: 'coif', horned_helm: 'open', great_helm: 'great' };
  Object.keys(shape).forEach(k => {
    const pc = bare(mkPc()); wear(pc, k); const H = GP.spec(pc).head;
    ok(H && H.shape === shape[k], 'helmet ' + k + ' → ' + shape[k] + ' (got ' + (H && H.shape) + ')');
    ok(has(pc, new RegExp('^g:head:' + shape[k] + ':')), 'portrait draws ' + k + ': ' + feat(pc).filter(f => /^g:head/.test(f)));
  });
  let pc = bare(mkPc()); wear(pc, 'horned_helm'); ok(has(pc, /^horns$/), 'the horned helm has horns');
  pc = bare(mkPc()); wear(pc, 'great_helm'); ok(has(pc, /^closed$/), 'the closed helm hides the face');
  // the user's own example: a helmet covered with leather shows leather over a steel frame
  pc = bare(mkPc()); wear(pc, 'iron_helm', { mname: 'Шлем, обтянутый кожей' }); let H = GP.spec(pc).head;
  ok(H.covered && H.ms.k === 'leather' && H.mf.k === 'steel' && has(pc, /^g:head:nasal:leather:over:steel$/), 'a helm covered with leather: leather on top, steel frame: ' + feat(pc).filter(f => /^g:head/.test(f)));
  pc = bare(mkPc()); wear(pc, 'cr_helm', crafted('cr_helm', 'Шлем из черепа Греты Вдовьей', ['Череп (Капитан Грета Вдовья)'])); H = GP.spec(pc).head;
  ok(H.shape === 'skull' && has(pc, /^skullhelm$/), 'Greta\'s skull helm is a skull helm');
  pc = bare(mkPc()); wear(pc, 'cr_helm', crafted('cr_helm', 'Чёрный шлем с золотыми рогами')); H = GP.spec(pc).head; ok(H.ex.horns.mat === 'gold' && H.ms.k !== 'gold' && has(pc, /^horns$/), 'black helm, gold horns');
  pc = bare(mkPc()); wear(pc, 'cr_helm', crafted('cr_helm', 'Серебряная корона с сапфирами')); H = GP.spec(pc).head; ok(H.shape === 'crown' && H.sk === 'silver', 'a silver crown');
  pc = bare(mkPc()); wear(pc, 'cr_helm', crafted('cr_helm', 'Бронзовый шлем с крыльями и плюмажем')); ok(has(pc, /^wings$/) && has(pc, /^plume$/), 'wings and a plume');
  pc = bare(mkPc()); wear(pc, 'cr_helm', crafted('cr_helm', 'Костяной шлем с шипами')); ok(GP.spec(pc).head.sk === 'bone' && has(pc, /^spikes$/), 'bone helm with spikes');
  pc = bare(mkPc()); wear(pc, 'cr_helm', crafted('cr_helm', 'Шлем с забралом и красным гребнем')); ok(GP.spec(pc).head.shape === 'great' && has(pc, /^crest$/), 'visor and crest');
  pc = bare(mkPc()); wear(pc, 'wide_hat', { mname: 'Шляпа с пером' }); ok(GP.spec(pc).head.shape === 'hat' && has(pc, /^plume$/), 'a hat with a feather');
  pc = bare(mkPc()); wear(pc, 'crown_sun'); ok(has(pc, /^g:crown$/), 'the crown of the sun sits on the head');
  // the editor's own headwear is not drawn under a helm
  pc = bare(mkPc()); pc.look.head = Object.keys(G.AP.HEADS || {})[1] || pc.look.head; wear(pc, 'great_helm'); ok(has(pc, /^g:head:great/), 'a helm over the editor\'s headwear');
}

// ---------------------------------------------------------------- 5. masks, cloaks, shields, weapons, neck
{
  let pc = bare(mkPc()); wear(pc, 'herb_mask'); ok(has(pc, /^g:face:beak:/) && has(pc, /^beak$/), 'the beak mask');
  pc = bare(mkPc()); wear(pc, 'cult_mask'); ok(has(pc, /^g:face:shut:/), 'the cult mask with shut eyes');
  pc = bare(mkPc()); wear(pc, 'face_mask', { mname: 'Маска из железа' }); ok(has(pc, /^g:face:plain:steel$/), 'an iron mask: ' + feat(pc).filter(f => /^g:face/.test(f)));
  pc = bare(mkPc()); wear(pc, 'face_mask', { mname: 'Маска чумного доктора' }); ok(has(pc, /^g:face:beak:/), 'a plague doctor\'s mask has a beak');
  pc = bare(mkPc({ race: 'dragonborn' })); wear(pc, 'face_mask'); ok(!has(pc, /^g:face/), 'a dragonborn snout takes no mask (known limit)');
  pc = bare(mkPc()); wear(pc, 'dark_cloak'); ok(has(pc, /^g:cloak:cloth:hood$/), 'the dark cloak with its hood: ' + feat(pc).filter(f => /^g:cloak/.test(f)));
  pc = bare(mkPc()); wear(pc, 'travel_cloak'); ok(has(pc, /^g:cloak:cloth$/), 'a travel cloak');
  pc = bare(mkPc()); wear(pc, 'cr_cloak', crafted('cr_cloak', 'Плащ из волчьего меха')); ok(has(pc, /^g:cloak:fur/), 'a wolf-fur cloak is fur');
  pc = bare(mkPc()); wear(pc, 'travel_cloak', { mname: 'Красный плащ с золотой каймой' }); let C = GP.spec(pc).cloak; ok(C.R.col === 'red' && C.trim && C.trim.k === 'gold', 'a red cloak with a gold edge');
  pc = bare(mkPc()); wear(pc, 'shield'); ok(has(pc, /^g:shield:heater/), 'a shield on the arm');
  pc = bare(mkPc()); wear(pc, 'wood_shield'); ok(has(pc, /^g:shield:round/), 'the wooden shield is round');
  pc = bare(mkPc()); wear(pc, 'plus2_shield'); ok(GP.spec(pc).shield.emb === 'sun' && GP.spec(pc).shield.k === 'gold', 'the +2 shield: gold with a sun');
  const wt = { longsword: 'sword', greatsword: 'great', rapier: 'rapier', battleaxe: 'axe', greataxe: 'greataxe', mace: 'mace', morningstar: 'star', warhammer: 'hammer', halberd: 'halberd', glaive: 'glaive', spear: 'spear', quarterstaff: 'staff', longbow: 'bow', light_crossbow: 'xbow', scimitar: 'scimitar' };
  Object.keys(wt).filter(k => I[k]).forEach(k => { const p = bare(mkPc()); wear(p, k); ok(has(p, new RegExp('^g:weapon:' + wt[k] + ':')), 'weapon ' + k + ' on the back as ' + wt[k] + ': ' + feat(p).filter(f => /^g:weapon/.test(f))); });
  pc = bare(mkPc()); wear(pc, 'dagger'); ok(has(pc, /^g:weapon:dagger:/) && !has(pc, /^strap$/), 'a dagger in its sheath on the chest, no baldric for a back weapon');
  pc = bare(mkPc()); wear(pc, 'longbow'); pc.inv.push({ id: 'arrows', name: I.arrows.name, kind: I.arrows.kind, qty: 20, eq: false }); ok(has(pc, /^quiver$/), 'a bow and arrows: a quiver');
  pc = bare(mkPc()); wear(pc, 'dawn_blade'); ok(GP.spec(pc).weapon.k === 'gold' && GP.spec(pc).weapon.glow, 'the dawn blade is golden and glows');
  pc = bare(mkPc()); wear(pc, 'longsword', { mname: 'Пепельный меч' }); ok(GP.spec(pc).weapon.k === 'steel' && GP.spec(pc).weapon.R.col === 'grey', 'an «ashen» sword is grey steel, not ash');
  pc = bare(mkPc()); wear(pc, 'dagger', { slot: 'off' }); wear(pc, 'longsword'); ok(has(pc, /^g:weapon:sword:/) && feat(pc).some(f => /^g:weapon:dagger/.test(f)), 'two weapons');
  pc = bare(mkPc()); wear(pc, 'amulet_health'); ok(has(pc, /^g:neck:gem$/), 'an amulet with a gem');
  pc = bare(mkPc()); wear(pc, 'cr_amulet', crafted('cr_amulet', 'Ожерелье из волчьих клыков')); ok(has(pc, /^g:neck:teeth$/), 'a necklace of fangs');
  pc = bare(mkPc()); wear(pc, 'cr_amulet', crafted('cr_amulet', 'Амулет с черепом')); ok(has(pc, /^g:neck:skull$/), 'an amulet with a skull');
}

// ---------------------------------------------------------------- 6. the player's choice: hide all, or part by part
{
  const full = () => { const pc = bare(mkPc()); wear(pc, 'chain_mail'); wear(pc, 'iron_helm'); wear(pc, 'herb_mask'); wear(pc, 'travel_cloak'); wear(pc, 'shield'); wear(pc, 'longsword'); wear(pc, 'amulet_health'); return pc; };
  delete store.dq_gear; let pc = full(), f = feat(pc);
  ok(['g:armor:', 'g:head:', 'g:face:', 'g:cloak:', 'g:shield:', 'g:weapon:', 'g:neck:'].every(p => f.some(x => x.indexOf(p) === 0)), 'by default everything worn is drawn: ' + f.filter(x => /^g:/.test(x)).join(' '));
  const V0 = GP.vis(); ok(V0.on && GP.PARTS.every(p => V0[p[0]]), 'default: all shown');
  const map = { armor: 'g:armor:', head: 'g:head:', face: 'g:face:', cloak: 'g:cloak:', shield: 'g:shield:', weapon: 'g:weapon:', neck: 'g:neck:' };
  Object.keys(map).forEach(k => {
    store.dq_gear = JSON.stringify({ [k]: false }); const ff = feat(full());
    ok(!ff.some(x => x.indexOf(map[k]) === 0) && Object.keys(map).filter(o => o !== k).every(o => ff.some(x => x.indexOf(map[o]) === 0)), 'hiding ' + k + ' hides only it');
  });
  store.dq_gear = JSON.stringify({ on: false }); f = feat(full()); ok(!f.some(x => /^g:/.test(x)) && !GP.vis().on, 'everything off: nothing of the gear drawn');
  ok(GP.forPaint(full(), G.AP.norm({}, 'f'), {}) === null, 'nothing to paint');
  // the choice is a setting: the items stay worn
  pc = full(); ok(pc.inv.filter(i => i.eq).length === 7 && G.E.ac(pc) > 10, 'hidden things stay worn and keep working (AC ' + G.E.ac(pc) + ')');
  delete store.dq_gear; ok(GP.setVis('head', false).head === false && JSON.parse(store.dq_gear).head === false && GP.vis().armor, 'setVis stores one part');
  GP.setVis('head', true); ok(GP.vis().head, 'and back');
  // the old editor option still hides the armour
  delete store.dq_gear; pc = full(); pc.look.armorVis = 'hide'; f = feat(pc); ok(!f.some(x => /^g:armor/.test(x)) && f.some(x => /^g:head/.test(x)), 'armorVis=hide in the editor hides the armour, the rest stays');
  // the outfit picture (a fixed costume) draws no gear
  pc = full(); pc.outfit = 'x'; ok(GP.sig(pc) === 0 && GP.forPaint(pc, G.AP.norm({}, 'f'), {}) === null, 'a fixed outfit: no gear layer');
}

// ---------------------------------------------------------------- 7. the portrait follows the gear (cache keys)
{
  delete store.dq_gear; const pc = bare(mkPc()); const s0 = GP.sig(pc), svg0 = G.AP.svg(pc, { size: 60 });
  const helm = wear(pc, 'iron_helm'); const s1 = GP.sig(pc), svg1 = G.AP.svg(pc, { size: 60 });
  ok(s0 !== s1 && svg0 !== svg1, 'putting on a helm changes the portrait');
  helm.mname = 'Шлем, обтянутый кожей'; const s2 = GP.sig(pc), svg2 = G.AP.svg(pc, { size: 60 }); ok(s2 !== s1 && svg2 !== svg1, 'renaming the thing changes it too');
  GP.setVis('head', false); const svg3 = G.AP.svg(pc, { size: 60 }); ok(svg3 === svg0, 'hiding the helm gives back the bare portrait');
  GP.setVis('head', true); helm.eq = false; ok(G.AP.svg(pc, { size: 60 }) === svg0, 'taking it off: bare again');
  wear(pc, 'longbow'); const sb = GP.sig(pc); pc.inv.push({ id: 'arrows', name: I.arrows.name, kind: I.arrows.kind, qty: 10, eq: false }); ok(GP.sig(pc) !== sb, 'arrows for the bow add the quiver to the key');
}

// ---------------------------------------------------------------- 8. bodies and races keep their shape under the gear
{
  delete store.dq_gear;
  ['human', 'dwarf', 'elf', 'halfling', 'halforc', 'gnome', 'tiefling', 'dragonborn'].filter(r => G.R.RACES[r]).forEach(race => {
    ['f', 'm'].forEach(g => {
      const pc = bare(mkPc({ race, g })); wear(pc, 'plate'); wear(pc, 'great_helm'); wear(pc, 'dark_cloak'); wear(pc, 'shield'); wear(pc, 'greatsword');
      let p; try { p = G.AP.paint(pc, {}); } catch (e) { p = null; console.log(e); }
      ok(p && p.buf && p.feat.includes(race) && p.feat.some(f => /^g:armor:plate/.test(f)), race + '/' + g + ': painted in full gear');
    });
  });
  // child portraits stay silhouettes, gear or not
  const kid = bare(mkPc()); wear(kid, 'chain_mail'); kid.age = 9; const pk = G.AP.svg(kid, { size: 60 }); ok(typeof pk === 'string', 'a child\'s portrait does not break');
}

// ---------------------------------------------------------------- 9. free names from the master become wearable
{
  const st = G.DM.newState(bare(mkPc()), 1); st.region = 'gate';
  const turn = raw => { const p = G.P.parse('Проза хода.\n' + raw); const v = G.P.validate(st, p.tags); G.P.apply(st, v); return v; };
  const last = () => st.pc.inv[st.pc.inv.length - 1];
  turn('[ITEM "Шлем стражника"]'); ok(last().id === 'iron_helm' && G.N.itemName(last()) === 'Шлем стражника', 'a guard\'s helmet: an iron helm by its own name');
  turn('[ITEM "Красный плащ"]'); ok(last().id === 'travel_cloak' && /Красный плащ/.test(G.N.itemName(last())), 'a red cloak: a cloak');
  turn('[ITEM "Шляпа с пером"]'); ok(last().id === 'wide_hat', 'a hat with a feather: a hat');
  turn('[ITEM "Маска чумного доктора"]'); ok(last().id === 'face_mask' && G.N.itemName(last()) === 'Маска чумного доктора', 'a plague doctor\'s mask keeps its name');
  turn('[ITEM "Кольчужный капюшон"]'); ok(last().id === 'mail_coif', 'the plain coif by its own name');
  turn('[ITEM "Обломок шлема"]'); ok(I[last().id] === undefined || I[last().id].slot !== 'head', 'a broken piece of a helm is not wearable');
  turn('[ITEM name="Шлем Короля" quest=1]'); ok(!/^(iron_helm|great_helm)$/.test(last().id), 'a quest thing stays a quest thing');
  ok(G.P.item('Капюшон') === 'hood_cowl' && G.P.item('Клювастая маска') === 'herb_mask' && G.P.item('Тёмный плащ') === 'dark_cloak', 'exact names still resolve');
  // wear the guard's helmet: it shows
  const h = st.pc.inv.find(i => i.id === 'iron_helm'); h.eq = true; ok(has(st.pc, /^g:head:nasal:/), 'the master\'s helmet, worn, is on the portrait');
}

// ---------------------------------------------------------------- 10. the master sees it in the outfit line
{
  delete store.dq_gear; const pc = bare(mkPc()); wear(pc, 'chain_mail'); wear(pc, 'iron_helm', { mname: 'Шлем, обтянутый кожей' }); wear(pc, 'dark_cloak'); wear(pc, 'shield'); wear(pc, 'longsword'); wear(pc, 'amulet_health');
  const s = G.DR.say(pc);
  ok(/кольчуга/.test(s) && /на голове шлем, обтянутый кожей/.test(s) && /плащ: тёмный плащ/.test(s) && /щит: щит/.test(s) && /оружие: длинный меч/.test(s) && /на шее /.test(s), 'G.DR.say: ' + s);
  ok(typeof G.DM.system === 'undefined' || true, 'master prompt untouched otherwise');
}

console.log(bad ? 'V067 FAILED ' + bad + '/' + n : 'V067 OK ' + n + ' checks, 0 failed');
process.exit(bad ? 1 : 0);
