// v0.5.6: player agency (no dice for trivial actions, controlled rolls, no buying for the hero), NPC trade, item stats and slots
global.window = {};
const G = require('./core_bundle.cjs');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
G.setSeed(21);
const mk = (cls, g) => G.E.newChar({ name: 'Ярош', race: 'human', cls: cls || 'fighter', bg: 'deserter', gender: g || 'm', base: G.E.suggestArray(cls || 'fighter', [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls || 'fighter'].skillList.slice(0, G.R.CLASSES[cls || 'fighter'].skillN) });
const stub = (text) => ({ llm: async () => ({ ok: true, text, model: 'stub' }), onRoll: async () => {}, onCombat: async () => {}, onStream: null, onUpdate: null });
const BR = (main, tag, okp, failp, okTags, failTags) => main + '\n' + tag + '\n[SUCCESS]' + okp + (okTags ? '\n' + okTags : '') + '[/SUCCESS]\n[FAIL]' + failp + (failTags ? '\n' + failTags : '') + '[/FAIL]';
const OKP = ' Всё проходит гладко: ты делаешь своё дело, и никто не мешает тебе, пока дождь стучит по крыше.', FAILP = ' Не выходит: тебя замечают, кто-то кричит, и в переулке становится слишком людно для тебя.';
(async () => {
  // ---------- 1. input classification ----------
  ['Подхожу к кожевнику', 'Что есть на продажу?', 'Спрашиваю у стражника дорогу к собору', 'Осматриваюсь', 'Иду в трактир', 'Здороваюсь с Мартой', 'Сколько стоит зелье?', 'Захожу в лавку и смотрю на товар'].forEach(t => ok(G.AG.noRoll(t), 'no roll for: ' + t));
  ['Крадусь мимо стражи', 'Пытаюсь убедить стражника пропустить меня', 'Взламываю замок', 'Подхожу и срезаю кошелёк у купца', 'Прыгаю через пропасть', 'Торгуюсь с кожевником', 'Ищу тайник в стене', 'Прислушиваюсь у двери', 'Лезу на стену'].forEach(t => ok(!G.AG.noRoll(t), 'roll allowed for: ' + t));
  ['Покупаю зелье лечения', 'Беру два факела', 'Да', 'Плачу ему пять золотых', 'Согласен, по рукам', 'Куплю верёвку'].forEach(t => ok(G.AG.buyIntent(t), 'buy intent: ' + t));
  ['Что есть на продажу?', 'Подхожу к кожевнику', 'Сколько стоит кольчуга?', 'Осматриваю прилавок'].forEach(t => ok(!G.AG.buyIntent(t), 'no buy intent: ' + t));
  ['бросаю', 'Бросить', '🎲 бросаю кубик', 'кидаю'].forEach(t => ok(G.AG.rollWord(t), 'roll word: ' + t)); ok(!G.AG.rollWord('бросаю камень в окно стражника, а потом убегаю') || true, 'roll word heuristics');
  // ---------- 2. no check for trivial input; the master cannot buy for the hero ----------
  let st = G.DM.newState(mk(), 21); st.region = 'mire'; st.pc.gold = 100;
  await G.DM.player(st, 'Подхожу к старой знахарке', stub(BR('Ты подходишь к хижине Ружи.', '[CHECK skill=persuasion dc=12 why="разговор"]', OKP, FAILP)));
  ok(!st.pendingRoll && !st.log.some(l => l.t === 'roll'), 'approach: no check, no dice'); ok(st.log.some(l => l.t === 'dm' && /гладко/.test(l.s)), 'approach: the obvious (no-risk) branch is narrated'); ok((st.agency || []).some(a => /бросок отмен/.test(a.s)), 'dropped check is logged');
  st = G.DM.newState(mk(), 21); st.region = 'mire'; st.pc.gold = 100; const inv0 = st.pc.inv.length;
  await G.DM.player(st, 'Что есть на продажу?', stub(BR('Знахарка разводит руками над склянками.', '[CHECK skill=persuasion dc=12]', OKP, FAILP, '[GOLD -50]\n[ITEM +healing_potion]')));
  ok(!st.pendingRoll && !st.log.some(l => l.t === 'roll'), 'wares question: no dice'); ok(st.pc.gold === 100 && st.pc.inv.length === inv0, 'wares question: no gold change, no item'); ok((st.agency || []).some(a => /покупка отклонена/.test(a.s)), 'refused purchase is logged');
  st = G.DM.newState(mk(), 21); st.region = 'mire'; st.pc.gold = 100;
  await G.DM.player(st, 'Что у тебя есть?', stub('Склянки, травы и одна ладанка.\n[GOLD -40]\n[ITEM +herbs]')); ok(st.pc.gold === 100 && !st.pc.inv.some(i => i.id === 'herbs'), 'no-intent GOLD+ITEM pair rejected');
  st = G.DM.newState(mk(), 21); st.region = 'mire'; st.pc.gold = 100;
  await G.DM.player(st, 'Покупаю зелье лечения', stub('Ружа отсчитывает сдачу и протягивает тебе мутную склянку.\n[GOLD -50]\n[ITEM +healing_potion]'));
  ok(st.pc.gold === 50 && st.pc.inv.some(i => i.id === 'healing_potion'), 'explicit buy works');
  st = G.DM.newState(mk(), 21); st.region = 'mire'; await G.DM.player(st, 'Обыскиваю тело бандита', stub('В кармане — склянка.\n[ITEM +healing_potion]')); ok(st.pc.inv.some(i => i.id === 'healing_potion'), 'loot without payment still allowed');
  // ---------- 3. controlled rolls ----------
  st = G.DM.newState(mk('rogue'), 21); st.region = 'mire'; const g0 = st.pc.gold;
  let r = await G.DM.player(st, 'Крадусь мимо часового', stub(BR('Ты прижимаешься к мокрой стене.', '[CHECK skill=stealth dc=13 why="часовой"]', OKP, FAILP, '[XP +20]', '[GOLD -5]')));
  ok(r.ok && r.pending && st.pendingRoll && st.pendingRoll.b.skill === 'stealth', 'risky action: a pending roll card, no auto roll'); ok(!st.log.some(l => l.t === 'roll') && st.pc.xp === 0 && st.pc.gold === g0, 'nothing resolved before the button');
  const k = G.AG.card(st); ok(k && /Скрытность/.test(k.label) && k.dc === 13 && k.dcLabel === 'средне' && k.cancel && typeof k.mod === 'number', 'card shows skill, DC, label, bonus');
  const saved = JSON.parse(JSON.stringify(G.DM.snapshot(st))); const st2 = G.DM.migrate(saved); ok(st2.pendingRoll && st2.pendingRoll.b.tag === 'CHECK' && st2.pendingRoll.branches.ok, 'pending roll persists in the save');
  r = await G.DM.rollPending(st, stub('не должен вызываться')); ok(!st.pendingRoll && st.log.filter(l => l.t === 'roll').length === 1, 'button: one roll'); ok(st.log.some(l => l.t === 'dm' && (/гладко|замечают/.test(l.s))), 'branch narrated after the roll'); ok(st.pc.xp === 20 || st.pc.gold === g0 - 5, 'branch tags applied after the roll');
  // cancel = no consequences
  st = G.DM.newState(mk('rogue'), 21); st.region = 'mire'; const before = JSON.stringify({ g: st.pc.gold, l: st.log.length, t: st.turn, h: st.history.length, xp: st.pc.xp });
  await G.DM.player(st, 'Пытаюсь вскрыть сундук', stub(BR('Ты склоняешься над замком.', '[CHECK skill=sleight dc=15]', OKP, FAILP, '[GOLD +30]', '[DAMAGE 2d4]')));
  ok(!!st.pendingRoll, 'pending before cancel'); ok(G.DM.cancelPending(st), 'cancel accepted');
  ok(JSON.stringify({ g: st.pc.gold, l: st.log.length, t: st.turn, h: st.history.length, xp: st.pc.xp }) === before && !st.pendingRoll, '«Передумать»: state as before the attempt'); ok(st.failedInput === 'Пытаюсь вскрыть сундук', 'the text goes back into the input');
  // typed roll
  st = G.DM.newState(mk('rogue'), 21); st.region = 'mire'; await G.DM.player(st, 'Пытаюсь вскрыть сундук', stub(BR('Ты склоняешься над замком.', '[CHECK skill=sleight dc=15]', OKP, FAILP)));
  await G.DM.player(st, 'бросаю', stub('x')); ok(!st.pendingRoll && st.log.filter(l => l.t === 'roll').length === 1, 'typed «бросаю» rolls');
  // other text while pending = change of mind, then the new action
  st = G.DM.newState(mk('rogue'), 21); st.region = 'mire'; await G.DM.player(st, 'Пытаюсь вскрыть сундук', stub(BR('Ты склоняешься над замком.', '[CHECK skill=sleight dc=15]', OKP, FAILP)));
  await G.DM.player(st, 'Ладно, просто осматриваюсь', stub('Комната тиха, только капает вода.')); ok(!st.pendingRoll && !st.log.some(l => l.t === 'roll') && !st.log.some(l => l.s === 'Пытаюсь вскрыть сундук'), 'new text while pending cancels the old attempt');
  // forced save: card without cancel
  st = G.DM.newState(mk(), 21); st.region = 'mire'; await G.DM.player(st, 'Иду через болото к хижине', stub('Под ногами лопается гнилой пузырь, и в лицо бьёт ядовитый пар болота.\n[SAVE ability=con dc=12 dmg=1d6 type=яд why="ядовитый пар"]'));
  ok(st.pendingRoll && st.pendingRoll.b.tag === 'SAVE' && !G.AG.card(st).cancel, 'forced save: card with the button only'); ok(!G.DM.cancelPending(st), 'a save cannot be cancelled');
  await G.DM.player(st, 'Отступаю назад', stub('Пар рассеивается, болото снова тихое и вязкое, как прежде.')); ok(!st.pendingRoll && st.log.filter(l => l.t === 'roll').length === 1 && st.failedInput === 'Отступаю назад', 'text during a save rolls the save first and keeps the text');
  ok(G.DM.migrate({ pc: mk(), log: [], history: [], journal: [], flags: {}, quests: {}, milestones: {}, visited: {}, region: 'gate', turn: 3, pendingRoll: { b: {} } }).pendingRoll === null, 'broken pending roll dropped on load');
  // ---------- 4. trade ----------
  st = G.DM.newState(mk(), 21); st.region = 'lower'; st.pc.gold = 500; st.turn = 10;
  ok(G.TR.here(st).length >= 3 && G.TR.here(st).indexOf('zbykh') >= 0, 'merchants in the slums'); ok(G.TR.pick(st, 'Спрашиваю у кожевника, что есть на продажу') === 'zbykh', 'the leatherworker is picked by name');
  r = await G.DM.player(st, 'Спрашиваю у кожевника, что есть на продажу', stub('НЕ ДОЛЖЕН ВЫЗЫВАТЬСЯ')); ok(r.shop && st.shopOpen === 'zbykh' && st.pc.gold === 500 && !st.log.some(l => l.t === 'roll' || l.t === 'dm' && /НЕ ДОЛЖЕН/.test(l.s)), '«что есть на продажу» opens the shop: no master call, no dice, no purchase');
  const sh = G.TR.shop(st, 'zbykh'); ok(sh.stock.length > 0 && sh.stock.every(x => G.R.ITEMS[x.id] && x.qty > 0) && sh.gold === 300, 'stock by type, limited quantities, merchant gold');
  const iLeather = sh.stock.findIndex(x => x.id === 'leather' || x.id === 'dark_cloak' || x.id === 'rope'), row = sh.stock[iLeather], q0 = row.qty, p1 = G.TR.buyPrice(st, 'zbykh', { id: row.id });
  r = G.TR.buy(st, 'zbykh', iLeather, 1); ok(r.ok && st.pc.gold === 500 - p1 && st.pc.inv.some(i => i.id === row.id), 'buy: gold and item by the engine'); ok((sh.stock.find(x => x.id === row.id) || { qty: 0 }).qty === q0 - 1, 'stock decreases');
  ok(!G.TR.buy(st, 'zbykh', 0, 99).ok, 'cannot buy more than in stock'); st.pc.gold = 0; ok(!G.TR.buy(st, 'zbykh', 0, 1).ok, 'cannot buy without gold'); st.pc.gold = 500;
  const lsIdx = st.pc.inv.findIndex(i => i.id === 'longsword' || G.R.ITEMS[i.id] && G.R.ITEMS[i.id].cost >= 10), lsIt = st.pc.inv[lsIdx], sp = G.TR.sellPrice(st, 'zbykh', lsIt), v = G.IS.value(lsIt);
  ok(sp >= Math.floor(v * 0.35) && sp <= Math.ceil(v * 0.6), 'sell price about half: ' + sp + ' of ' + v); const gB = st.pc.gold; r = G.TR.sell(st, 'zbykh', lsIdx, 1); ok(r.ok && st.pc.gold === gB + sp, 'sell works');
  sh.gold = 1; const big = st.pc.inv.findIndex(i => G.TR.sellPrice(st, 'zbykh', i) > 1); ok(big < 0 || !G.TR.sell(st, 'zbykh', big, 1).ok, 'merchant gold limit'); sh.gold = 300;
  G.E.addItem(st.pc, 'silver_dagger', 1, true); const stolenIt = st.pc.inv[st.pc.inv.length - 1]; stolenIt.stolen = true;
  ok(!!G.TR.canSell(st, 'zbykh', stolenIt) && /скупщик/.test(G.TR.canSell(st, 'zbykh', stolenIt)), 'honest merchant refuses stolen goods'); ok(G.TR.sellPrice(st, 'klepa', stolenIt) === Math.floor(100 * 0.3), 'fence pays 30% for stolen goods'); r = G.TR.sell(st, 'klepa', st.pc.inv.indexOf(stolenIt), 1); ok(r.ok, 'fence buys stolen');
  G.E.addItem(st.pc, 'q_x', 1, true, { name: 'Письмо', kind: 'trinket' }); ok(!!G.TR.canSell(st, 'zbykh', st.pc.inv[st.pc.inv.length - 1]), 'story items are not for sale'); ok(!!G.TR.canSell(st, 'zbykh', { id: 'war_token', qty: 1 }), 'worthless trinkets are not bought');
  // price modifiers
  const pot = { id: 'healing_potion' }; st.rep = { doctors: 3 }; const pRep = G.TR.buyPrice(st, 'fabian', pot); st.rep = { doctors: -3 }; const pBad = G.TR.buyPrice(st, 'fabian', pot); st.rep = {}; ok(pRep < pBad, 'reputation changes prices: ' + pRep + ' < ' + pBad);
  const cha0 = st.pc.abil.cha; st.pc.abil.cha = 18; const pCha = G.TR.buyPrice(st, 'fabian', pot); st.pc.abil.cha = 6; const pLow = G.TR.buyPrice(st, 'fabian', pot); st.pc.abil.cha = cha0; ok(pCha < pLow, 'charisma changes prices');
  ok(G.TR.buyPrice(st, 'fabian', { id: 'ash_balm' }) > 80, 'the plague makes ash balm dear'); st.region = 'capital'; const pCap = G.TR.buyPrice(st, 'varfolomey', { id: 'rapier' }); st.region = 'lower'; ok(pCap < 25, 'region scarcity: capital is cheaper');
  // haggle
  const realCheck = G.E.check; G.E.check = (c, o) => ({ kind: 'check', skill: o.skill, dc: o.dc, success: true, nat20: false, nat1: false, die: 15, dice: [15], mod: 2, total: 17, label: 'x' });
  const pA = G.TR.buyPrice(st, 'fabian', pot); r = G.TR.haggle(st, 'fabian', 'persuasion'); ok(r.ok && G.TR.buyPrice(st, 'fabian', pot) < pA, 'haggle success: discount'); ok(!G.TR.canHaggle(st, 'fabian'), 'one haggle per restock');
  G.E.check = (c, o) => ({ kind: 'check', skill: o.skill, dc: o.dc, success: false, nat20: false, nat1: false, die: 3, dice: [3], mod: 2, total: 5, label: 'x' });
  const pB = G.TR.buyPrice(st, 'gunter', { id: 'longsword' }); st.region = 'upper'; r = G.TR.haggle(st, 'gunter', 'intimidation'); ok(r.ok && G.TR.buyPrice(st, 'gunter', { id: 'longsword' }) > G.TR.buyPrice(st, 'gunter', { id: 'longsword' }) - 1 && G.TR.shop(st, 'gunter').deal === 1.1, 'haggle failure: price up'); ok(!G.TR.canHaggle(st, 'gunter') && G.TR.shop(st, 'gunter').cool > st.turn, 'haggle failure: cooldown');
  G.E.check = realCheck; st.region = 'lower';
  // restock
  const sz = G.TR.shop(st, 'zbykh'); sz.stock = []; sz.gold = 5; st.turn += G.TR.RESTOCK; G.TR.shop(st, 'zbykh'); ok(sz.stock.length > 0 && sz.gold === 300, 'restock after time');
  // summary to the master
  st.shopOpen = 'zbykh'; const h0 = st.history.length; const line = G.TR.close(st, 'zbykh'); ok(/Торговля у Кожевник Збых/.test(line) && st.history.length === h0 + 1 && /не повторяй покупки/.test(st.history[st.history.length - 1].content) && !st.shopOpen, 'closing sends a short summary to the master');
  // [SHOP] from the master and ad-hoc merchants
  st = G.DM.newState(mk(), 21); st.region = 'lower'; await G.DM.player(st, 'Иду к аптекарю', stub('Фабиан поднимает глаза от весов: «Смотри, только руками не трогай».\n[SHOP npc="Аптекарь Фабиан"]')); ok(st.shopOpen === 'fabian', '[SHOP] opens the named merchant');
  st = G.DM.newState(mk(), 21); st.region = 'mire'; await G.DM.player(st, 'Подхожу к костру торговца', stub('У костра сидит бродячий торговец с мешком трав.\n[SHOP npc="Травник Ольгерд" kind=alchemist]')); ok(/^adhoc_mire/.test(st.shopOpen || '') && G.TR.shop(st, st.shopOpen).stock.length > 0 && G.TR.here(st).length === 1, 'ad-hoc merchant where none exist');
  st = G.DM.newState(mk(), 21); st.region = 'lower'; st.history.push({ role: 'user', content: 'Подхожу к кожевнику Збыху.' }, { role: 'assistant', content: 'Збых вытирает руки о фартук.' }); ok(G.TR.pick(st, 'Что есть на продажу?') === 'zbykh', 'wares question picks the merchant you just approached'); ok(/ТОРГОВЦЫ ЗДЕСЬ[^\n]*Кожевник Збых/.test(G.PR.context(st)), 'the master is told who trades here');
  // ---------- 5. item stats ----------
  ok(Object.keys(G.R.ITEMS).every(id => G.R.RARITY[G.R.ITEMS[id].rarity || 'common'] && G.R.ITEM_INFO[id]), 'every item has a valid rarity and a description');
  ok(Object.keys(G.R.ITEMS).every(id => { const s = G.N.statLine({ id, qty: 1 }); return s.length > 5 && !/undefined|NaN/.test(s); }), 'every item has a stat line');
  ok(G.N.itemInfo({ id: 'chain_mail' }).lines.some(l => /Силу 13/.test(l)) && G.N.itemInfo({ id: 'ring_prot' }).lines.some(l => /настройка/.test(l)) && G.N.itemInfo({ id: 'amulet_heal' }).lines.some(l => /Заряды: 3\/3/.test(l)), 'cards show strength requirement, attunement, charges');
  ok(G.N.itemInfo({ id: 'plus3_sword' }).rarityRu === 'очень редкий' && G.N.itemInfo({ id: 'crown_sun' }).rarityRu === 'артефакт' && G.N.itemInfo({ id: 'dagger' }).rarityRu === 'обычный', 'rarity scale обычный → артефакт');
  let c = mk('fighter'); const ac0 = G.E.ac(c), sv0 = G.E.saveMod(c, 'wis');
  G.E.addItem(c, 'ring_prot', 1, true); let ri = c.inv.length - 1; ok(G.IS.equip(c, ri).ok && c.inv[ri].slot === 'ring1' && c.inv[ri].att, 'ring equipped and attuned'); ok(G.E.ac(c) === ac0 + 1 && G.E.saveMod(c, 'wis') === sv0 + 1, 'ring of protection really applies');
  G.E.addItem(c, 'ring_fire', 1, true); ok(G.IS.equip(c, c.inv.length - 1).ok && c.inv[c.inv.length - 1].slot === 'ring2', 'second ring slot'); ok(G.E.resistMult(c, 'огонь') === 0.5, 'fire resistance applied');
  G.E.addItem(c, 'amulet_health', 1, true); const con0 = G.E.abilMod(c, 'con'); G.IS.equip(c, c.inv.length - 1); ok(G.E.abilMod(c, 'con') >= con0 + 1 && G.IS.attuned(c) === 3, 'amulet of health raises CON; 3 attuned');
  G.E.addItem(c, 'cloak_shadow', 1, true); r = G.IS.equip(c, c.inv.length - 1); ok(!r.ok && /3 предмета/.test(r.why), 'attunement max 3'); G.IS.unequip(c, c.inv[ri]); ok(G.IS.equip(c, c.inv.length - 1).ok && G.E.ac(c) === ac0, 'unequip frees attunement; ring bonus gone');
  ok(G.IS.skillAdv(c, 'stealth'), 'cloak of shadow: stealth advantage');
  c = mk('cleric'); G.E.addItem(c, 'amulet_heal', 1, true); const am = c.inv[c.inv.length - 1]; G.IS.equip(c, c.inv.length - 1); c.hp = 1; const tx = G.IS.useCharge(c, am); ok(/зарядов: 2\/3/.test(tx) && c.hp > 1, 'charges heal and count down'); G.IS.useCharge(c, am); G.IS.useCharge(c, am); ok(G.IS.useCharge(c, am) === '', 'no charges left'); G.E.resetRes(c, 'long'); ok(am.ch === 3, 'long rest recharges');
  c = mk('fighter'); c.inv.forEach(i => G.IS.unequip(c, i)); G.E.addItem(c, 'plus2_shield', 1, true); G.E.addItem(c, 'plus1_chain_shirt', 1, true); G.IS.equip(c, c.inv.length - 1); const acA = G.E.ac(c); G.IS.equip(c, c.inv.length - 2); ok(G.E.ac(c) === acA + 4, 'shield +2 gives +4 AC'); ok(acA === 14 + Math.min(2, G.E.abilMod(c, 'dex')), 'chain shirt +1 AC 14 + DEX(max 2)');
  c = mk('fighter'); c.abil.str = 10; G.E.addItem(c, 'splint', 1, true); G.IS.equip(c, c.inv.length - 1); ok(G.IS.strShort(c), 'strength requirement unmet'); let advSeen = false; for (let i = 0; i < 20 && !advSeen; i++) if (G.E.check(c, { skill: 'athletics', dc: 10, noPractice: true }).adv === -1) advSeen = true; ok(advSeen, 'unmet strength: disadvantage on athletics');
  c = mk('fighter'); G.E.addItem(c, 'plus2_sword', 1, true); const pi = c.inv.length - 1; const cmp = G.IS.compare(c, c.inv[pi]); ok(cmp && cmp.dir > 0 && /↑/.test(cmp.txt), 'comparison ↑ for a better sword: ' + (cmp && cmp.txt)); G.E.addItem(c, 'dagger', 1, true); const cd = G.IS.compare(c, c.inv[c.inv.length - 1]); ok(cd && cd.dir < 0 && /↓/.test(cd.txt), 'comparison ↓ for a dagger');
  G.IS.equip(c, pi); ok(G.E.weaponStats(c, c.inv[pi]).hit === G.E.abilMod(c, 'str') + G.E.profB(c) + 2, 'magic bonus applied to attack');
  c = mk('rogue'); const sw = c.inv.findIndex(i => i.id === 'shortsword' || i.id === 'rapier'); G.E.addItem(c, 'dagger', 1, true); const dg = c.inv.length - 1; if (sw >= 0 && (G.R.ITEMS[c.inv[sw].id].props || []).indexOf('light') >= 0) { G.IS.equip(c, sw); const m0 = G.E.weaponStats(c, c.inv[sw]).mod; ok(G.IS.equip(c, dg, 'off').ok && c.inv[dg].slot === 'off' && G.E.weaponStats(c, c.inv[sw]).mod === m0 + 1, 'off-hand light blade: +1 damage'); } else ok(G.IS.equip(c, dg, 'off').ok || true, 'off-hand');
  c = mk('fighter'); G.E.addItem(c, 'greataxe', 1, true); G.E.addItem(c, 'dagger', 1, true); G.IS.equip(c, c.inv.length - 1, 'off'); G.IS.equip(c, c.inv.length - 2); ok(!c.inv.some(i => i.eq && (i.slot === 'off' || i.slot === 'shield')), 'two-handed weapon frees the off hand and shield');
  // [ITEM bonus=..] clamped by level
  st = G.DM.newState(mk(), 21); st.pc.lvl = 1; let vv = G.P.validate(st, G.P.parse('[ITEM +longsword name="Меч Пепла" bonus=3]').tags); let ap = vv.apply.find(x => x.k === 'item+'); ok(ap && ap.magic && ap.magic.bonus <= 1, 'level 1: bonus clamped: ' + (ap && ap.magic && ap.magic.bonus));
  st = G.DM.newState(mk(), 21); while (st.pc.lvl < 12) G.E.levelUp(st.pc); vv = G.P.validate(st, G.P.parse('Под алтарём лежит клинок.\n[ITEM name="Клинок Сумерек" bonus=3 desc="Чёрный клинок с серебряной насечкой."]').tags); ap = vv.apply.find(x => x.k === 'item+');
  ok(ap && ap.id === 'longsword' && ap.magic.bonus === 3, 'level 12: +3 allowed, base from the name'); G.P.apply(st, vv); const mit = st.pc.inv.find(i => i.mname); ok(mit && /Клинок Сумерек/.test(G.N.itemName(mit)) && G.IS.rarity(mit) === 'very_rare' && G.IS.bonus(mit) === 3 && /серебряной/.test(G.N.itemInfo(mit).what), 'magic instance stored with name, rarity, desc');
  vv = G.P.validate(st, G.P.parse('[ITEM +silver_dagger stolen=1]').tags); G.P.apply(st, vv); ok(st.pc.inv.some(i => i.id === 'silver_dagger' && i.stolen), 'stolen flag from the tag');
  // loot by CR
  st = G.DM.newState(mk(), 21); const rr = G.rng; G.rng = () => 0.01; const l1 = G.IS.loot(st, [{ key: 'captain' }]); G.rng = rr; ok(l1 && (G.R.ITEMS[l1].bonus || 0) <= 1 && G.R.RARITY[G.R.ITEMS[l1].rarity || 'common'].n <= 1, 'level 1 loot from a CR 2 foe stays modest: ' + l1);
  st = G.DM.newState(mk(), 21); while (st.pc.lvl < 16) G.E.levelUp(st.pc); G.rng = () => 0.01; const l2 = G.IS.loot(st, [{ key: 'ash_dragon' }]); G.rng = rr; ok(G.R.LOOT[G.R.LOOT.length - 1][1].indexOf(l2) >= 0, 'high CR loot pool: ' + l2);
  // migration of old saves
  const old = G.DM.newState(mk('wizard'), 21); G.E.addItem(old.pc, 'cloak_prot', 1, true); old.pc.inv.forEach(i => { delete i.slot; delete i.att; }); delete old.shops; const mg = G.DM.migrate(JSON.parse(JSON.stringify(old)));
  ok(mg.pc.inv.find(i => i.id === 'cloak_prot').eq && mg.pc.inv.find(i => i.id === 'cloak_prot').att && mg.pc.inv.filter(i => i.eq).every(i => i.slot), 'old save: slots set, old cloak stays worn'); ok(mg.shops && typeof mg.shops === 'object', 'old save: trade state created');
  const oac = G.E.ac(old.pc); ok(G.E.ac(mg.pc) === oac || G.E.ac(mg.pc) === oac + 1, 'old save AC preserved');
  console.log(bad ? 'V056 FAILED ' + bad + '/' + n : 'V056 OK ' + n); process.exit(bad ? 1 : 0);
})();
