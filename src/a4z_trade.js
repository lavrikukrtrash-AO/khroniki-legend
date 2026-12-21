// a4z_trade: v0.5.6 NPC trade. Merchants by region with typed stock, limited quantities, restocking, gold limits, price modifiers, haggling, fences.
G.TR = {};
G.TR.RESTOCK = 30; G.TR.HAGGLE_COOL = 15;
G.TR.M = {
  dorota: { name: 'Маркитантка Дорота', region: 'gate', type: 'general', faction: 'widows', gold: 250, words: ['маркитант', 'дорот'] },
  zbykh: { name: 'Кожевник Збых', region: 'lower', type: 'leather', gold: 300, words: ['кожевник', 'кожевен', 'збых', 'кожев'] },
  fabian: { name: 'Аптекарь Фабиан', region: 'lower', type: 'alchemist', faction: 'doctors', gold: 400, words: ['аптекар', 'алхимик', 'фабиан', 'зельевар'] },
  klepa: { name: 'Скупщик Клёпа', region: 'lower', type: 'fence', fence: true, gold: 350, words: ['скупщик', 'клеп', 'барыг', 'старьевщ', 'краден'] },
  marta: { name: 'Марта Беззубая (трактир)', region: 'lower', type: 'tavern', gold: 150, words: ['марта', 'трактир', 'гусь', 'корчм'] },
  gunter: { name: 'Оружейник Гюнтер', region: 'upper', type: 'smith', gold: 900, words: ['оружейн', 'кузнец', 'гюнтер', 'бронник', 'оружи'] },
  evstafy: { name: 'Брат-келарь Евстафий', region: 'upper', type: 'temple', faction: 'church', gold: 500, words: ['келар', 'евстаф', 'церковн', 'соборн', 'храм'] },
  zlata: { name: 'Охотница Злата', region: 'olkhovka', type: 'hunter', gold: 200, words: ['охотни', 'злат', 'лучник'] },
  miroslava: { name: 'Сестра Мирослава (травница)', region: 'monastery', type: 'alchemist', faction: 'church', gold: 250, words: ['мирослав', 'травниц', 'сестр'] },
  ugor: { name: 'Контрабандист Угорь', region: 'sewers', type: 'fence', fence: true, gold: 400, words: ['контрабанд', 'угор', 'угря', 'краден'] },
  varfolomey: { name: 'Купец Варфоломей', region: 'capital', type: 'luxury', gold: 3000, words: ['купец', 'варфолом', 'торговец'] },
  okhrim: { name: 'Маркитант Охрим', region: 'frontier', type: 'smith', gold: 600, words: ['маркитант', 'охрим'] }
};
G.TR.TYPE_RU = { general: 'лавка всякой всячины', leather: 'кожевенная лавка', alchemist: 'аптека', fence: 'скупщик (берёт краденое)', tavern: 'трактир', smith: 'оружейная', temple: 'церковная лавка', hunter: 'охотничий прилавок', luxury: 'дорогая лавка' };
G.TR.KIND_WORDS = [[/кож/i, 'leather'], [/аптек|алхим|зель|трав|лекар/i, 'alchemist'], [/скупщ|барыг|краден|контрабанд/i, 'fence'], [/трактир|корчм|таверн/i, 'tavern'], [/оруж|кузн|бронн/i, 'smith'], [/храм|церк|собор|келар/i, 'temple'], [/охот|лучн|стрел/i, 'hunter'], [/купец|ювелир|дорог/i, 'luxury']];
G.TR.STOCK = {
  general: [['rations', 5, 10], ['torch', 3, 6], ['rope', 1, 3], ['lantern', 1, 2], ['healing_potion', 1, 2], ['explorer_pack', 0, 1], ['crowbar', 1, 1], ['shovel', 0, 1], ['dagger', 1, 2], ['arrows', 1, 3], ['bolts', 1, 3], ['herbs', 2, 4], ['traveler_clothes', 1, 2]],
  leather: [['leather', 1, 2], ['studded', 0, 1], ['dark_cloak', 1, 2], ['rope', 1, 2], ['shield', 0, 1], ['plus1_leather', 0, 1], ['hunting_jacket', 0, 1]],
  alchemist: [['healing_potion', 2, 4], ['greater_healing', 0, 1], ['antitoxin', 1, 2], ['ash_balm', 0, 2], ['herbs', 3, 6], ['healers_kit', 1, 3], ['alch_fire', 1, 2], ['herb_mask', 0, 1], ['amulet_plague', 0, 1]],
  fence: [['thieves_tools', 1, 2], ['disguise_kit', 0, 1], ['burglar_pack', 0, 1], ['dagger', 1, 3], ['crowbar', 1, 2], ['dark_cloak', 1, 1], ['silver_dagger', 0, 1], ['cloak_shadow', 0, 1], ['ring_mind', 0, 1], ['guard_uniform', 0, 1], ['inquisitor_robes', 0, 1]],
  tavern: [['rations', 6, 12], ['torch', 2, 4], ['incense', 0, 2]],
  smith: [['dagger', 1, 3], ['shortsword', 1, 2], ['longsword', 1, 2], ['rapier', 0, 1], ['mace', 1, 2], ['handaxe', 1, 2], ['battleaxe', 0, 1], ['warhammer', 0, 1], ['spear', 1, 2], ['greataxe', 0, 1], ['light_crossbow', 0, 1], ['bolts', 1, 3], ['chain_shirt', 0, 1], ['scale_mail', 0, 1], ['breastplate', 0, 1], ['chain_mail', 0, 1], ['splint', 0, 1], ['shield', 1, 2], ['plus1_sword', 0, 1], ['plus1_shield', 0, 1], ['plus1_chain_shirt', 0, 1]],
  temple: [['holy_water', 2, 4], ['holy_symbol', 1, 2], ['prayer_book', 1, 1], ['incense', 3, 6], ['healing_potion', 1, 2], ['herb_mask', 1, 1], ['plus1_mace', 0, 1], ['amulet_heal', 0, 1], ['priest_vestments', 0, 1]],
  hunter: [['shortbow', 1, 1], ['longbow', 0, 1], ['arrows', 3, 6], ['spear', 1, 2], ['handaxe', 1, 2], ['rations', 3, 6], ['rope', 1, 2], ['leather', 0, 1], ['herbs', 2, 4], ['plus1_bow', 0, 1], ['hunting_jacket', 1, 1]],
  luxury: [['rapier', 1, 1], ['breastplate', 1, 1], ['cloak_prot', 0, 1], ['ring_prot', 0, 1], ['ring_fire', 0, 1], ['amulet_health', 0, 1], ['plus2_sword', 0, 1], ['greater_healing', 1, 2], ['silver_dagger', 1, 1], ['spellbook', 0, 1], ['arcane_focus', 1, 1], ['noble_attire', 1, 1], ['traveler_clothes', 1, 1]]
};
// region scarcity: multiplier by item kind ('*' = everything); the plague makes ash balm dear everywhere
G.TR.SCARCE = { gate: { potion: 1.2, weapon: 1.1 }, lower: { armor: 1.1, potion: 1.15 }, upper: { weapon: 0.95, '*': 1.05 }, olkhovka: { ammo: 0.8, weapon: 1.1, armor: 1.3 }, monastery: { potion: 0.9 }, sewers: { '*': 1.2 }, capital: { '*': 0.9 }, frontier: { weapon: 0.9, armor: 0.9, potion: 1.4 } };
G.TR.ITEM_SCARCE = { ash_balm: 1.5 };
G.TR.here = function (st) { var out = Object.keys(G.TR.M).filter(function (k) { return G.TR.M[k].region === st.region; }); Object.keys(st.shops || {}).forEach(function (k) { if (/^adhoc_/.test(k) && st.shops[k].region === st.region && out.indexOf(k) < 0) out.push(k); }); return out; };
G.TR.def = function (st, id) { return G.TR.M[id] || (st.shops && st.shops[id] && st.shops[id].def) || null; };
G.TR.wantsShop = function (t) { var s = G.AG.lc(t); if (G.AG.risky(s)) return false; return G.AG.shopAsk(s) || /(^|\s)(торговать|поторговать|торговля|за прилавок|к прилавку)(?![а-яё])/.test(s); };
G.TR.pick = function (st, text, deep) { var s = G.AG.lc(text), list = G.TR.here(st);
  if (!deep && list.length > 1) { var direct = G.TR.pick(st, text, 1); if (direct && direct !== 'choose') return direct; var h = (st.history || []).slice(-4).reverse(); for (var hi = 0; hi < h.length; hi++) { var hit = G.TR.pick(st, String(h[hi].content || '').slice(0, 1500), 1); if (hit && hit !== 'choose') return hit; } return 'choose'; } var byWord = list.filter(function (k) { var d = G.TR.def(st, k); return (d.words || []).some(function (w) { return s.indexOf(w) >= 0; }); }); if (byWord.length) return byWord[0];
  var kind = null; G.TR.KIND_WORDS.forEach(function (x) { if (!kind && x[0].test(s)) kind = x[1]; }); if (kind) { var bk = list.filter(function (k) { return G.TR.def(st, k).type === kind; })[0]; if (bk) return bk; } return list.length === 1 ? list[0] : (list.length ? 'choose' : null); };
G.TR.openFor = function (st, text) { var id = G.TR.pick(st, text); if (!id) return null; st.shopOpen = id; return id; };
// [SHOP npc=.. kind=..] from the master: match a merchant here, or open an ad-hoc pedlar for this region
G.TR.resolve = function (st, o) {
  var txt = (o.npc || '') + ' ' + (o.kind || ''), id = G.TR.pick(st, txt); if (id && id !== 'choose') return id; if (id === 'choose' && !o.npc) return 'choose';
  var kind = 'general'; G.TR.KIND_WORDS.forEach(function (x) { if (x[0].test(txt)) kind = x[1]; }); var nm = (o.npc && !G.N.isId(o.npc) && /[а-яё]/i.test(o.npc)) ? o.npc.slice(0, 40) : 'Бродячий торговец';
  var aid = 'adhoc_' + st.region + '_' + kind; st.shops = st.shops || {}; if (!st.shops[aid]) st.shops[aid] = { region: st.region, def: { name: nm, region: st.region, type: kind, gold: 200, words: [G.AG.lc(nm).slice(0, 6)], fence: kind === 'fence' } };
  return aid;
};
G.TR.roll = function (a, b) { return a + Math.floor(G.rng() * (b - a + 1)); };
G.TR.okForLevel = function (st, id) { var d = G.R.ITEMS[id], c = st.pc; if (!d) return false; if ((d.bonus || 0) > G.IS.maxBonus(c.lvl)) return false; var rn = G.R.RARITY[d.rarity || 'common'].n; if (rn >= 2 && c.lvl < 5) return false; if (rn >= 3 && c.lvl < 9) return false; if (rn >= 5) return false; return true; };
G.TR.shop = function (st, id) {
  var d = G.TR.def(st, id); if (!d) return null; st.shops = st.shops || {}; var s = st.shops[id] || (st.shops[id] = {});
  if (!s.stock || st.turn - (s.at || 0) >= G.TR.RESTOCK) {
    s.stock = []; (G.TR.STOCK[d.type] || G.TR.STOCK.general).forEach(function (x) { if (!G.TR.okForLevel(st, x[0])) return; var q = G.TR.roll(x[1], x[2]); if (x[1] === 0 && q > 0 && G.R.RARITY[G.R.ITEMS[x[0]].rarity || 'common'].n >= 1 && G.rng() < 0.5) q = 0; if (q > 0) s.stock.push({ id: x[0], qty: q }); });
    s.gold = d.gold; s.at = st.turn; s.deal = 1; s.haggled = false;
  }
  if (s.deal === undefined) s.deal = 1; if (!s.ses) s.ses = { bought: [], sold: [], gold0: st.pc.gold };
  return s;
};
G.TR.mods = function (st, id) { var d = G.TR.def(st, id), rep = d && d.faction ? ((st.rep || {})[d.faction] || 0) : 0, cha = G.E.abilMod(st.pc, 'cha'); return { rep: rep, cha: cha, repF: 1 - 0.05 * rep, chaF: G.clamp(1 - 0.03 * cha, 0.85, 1.15) }; };
G.TR.scarce = function (st, id, it) { var dd = G.R.ITEMS[it.id] || {}, sc = G.TR.SCARCE[st.region] || {}, k = dd.bonus || it.bonus || dd.slot ? 'magic' : dd.kind; return (sc[k] || sc[dd.kind] || sc['*'] || 1) * (G.TR.ITEM_SCARCE[it.id] || 1); };
G.TR.buyPrice = function (st, id, it) { var v = G.IS.value(it); if (!v) return 0; var s = G.TR.shop(st, id), m = G.TR.mods(st, id); return Math.max(1, Math.round(v * G.TR.scarce(st, id, it) * m.repF * m.chaF * (s.deal || 1))); };
G.TR.sellPrice = function (st, id, it) {
  var d = G.TR.def(st, id), v = G.IS.value(it); if (!v || !G.R.ITEMS[it.id]) return 0;
  if (it.stolen) return d.fence ? Math.max(1, Math.floor(v * 0.3)) : 0;
  var m = G.TR.mods(st, id), f = G.clamp(0.5 * (1 + 0.03 * m.cha + 0.03 * m.rep), 0.35, 0.6); return Math.max(v >= 2 ? 1 : 0, Math.floor(v * f));
};
G.TR.canSell = function (st, id, it) { var d = G.TR.def(st, id); if (it.quest) return 'квестовый предмет: его ждёт заказчик'; if (!G.R.ITEMS[it.id]) return 'сюжетную вещь здесь не купят'; if (it.stolen && !d.fence) return 'краденое здесь не возьмут — ищи скупщика'; if (!G.TR.sellPrice(st, id, it)) return 'это ничего не стоит'; return ''; };
G.TR.buy = function (st, id, idx, qty) {
  var s = G.TR.shop(st, id), row = s.stock[idx], c = st.pc; qty = Math.max(1, qty | 0); if (!row) return { ok: false, why: 'нет такого товара' };
  if (row.qty < qty) return { ok: false, why: 'столько нет — осталось ' + row.qty };
  var it = { id: row.id, bonus: row.bonus }, p = G.TR.buyPrice(st, id, it) * qty; if (c.gold < p) return { ok: false, why: 'не хватает золота (' + p + ')' };
  c.gold -= p; s.gold += p; row.qty -= qty; if (!row.qty) s.stock.splice(idx, 1);
  var ni = G.E.addItem(c, row.id, qty, true); if (ni && row.bonus) ni.bonus = row.bonus; var nm = G.R.ITEMS[row.id].name; s.ses.bought.push(nm + (qty > 1 ? ' ×' + qty : '') + ' (' + p + ' зол.)');
  return { ok: true, price: p, name: nm };
};
G.TR.sell = function (st, id, invIdx, qty) {
  var s = G.TR.shop(st, id), c = st.pc, it = c.inv[invIdx]; qty = Math.max(1, qty | 0); if (!it) return { ok: false, why: 'нет такой вещи' };
  var why = G.TR.canSell(st, id, it); if (why) return { ok: false, why: why }; if ((it.qty || 1) < qty) return { ok: false, why: 'у тебя столько нет' };
  var p = G.TR.sellPrice(st, id, it) * qty; if (s.gold < p) return { ok: false, why: 'у торговца не хватает денег (есть ' + s.gold + ')' };
  var nm = G.N.itemName(it); c.gold += p; s.gold -= p;
  if (it.eq) G.IS.unequip(c, it);
  if ((it.qty || 1) > qty) it.qty -= qty; else c.inv.splice(invIdx, 1);
  if (G.R.ITEMS[it.id] && !it.stolen && !it.bonus) { var ex = s.stock.filter(function (r) { return r.id === it.id && !r.bonus; })[0]; if (ex) ex.qty += qty; else s.stock.push({ id: it.id, qty: qty }); }
  G.E.autoEquip(c, true); s.ses.sold.push(nm + (qty > 1 ? ' ×' + qty : '') + ' (' + p + ' зол.)');
  return { ok: true, price: p, name: nm };
};
// haggle: a controlled roll (the UI shows a card first); success = discount until restock, failure = higher price and a cooldown
G.TR.haggleDC = function (st, id, skill) { var d = G.TR.def(st, id); return 12 + (d.type === 'luxury' ? 2 : 0) + (skill === 'intimidation' && (d.type === 'temple' || d.faction === 'church') ? 3 : 0); };
G.TR.canHaggle = function (st, id) { var s = G.TR.shop(st, id); return !(s.cool && st.turn < s.cool) && !s.haggled; };
G.TR.haggle = function (st, id, skill) {
  var s = G.TR.shop(st, id); if (!G.TR.canHaggle(st, id)) return { ok: false, why: 'торговец больше не хочет торговаться — зайди позже' };
  if (['persuasion', 'deception', 'intimidation'].indexOf(skill) < 0) skill = 'persuasion';
  var r = G.E.check(st.pc, { skill: skill, dc: G.TR.haggleDC(st, id, skill) });
  if (r.success) { s.deal = r.nat20 ? 0.8 : 0.85; s.haggled = true; } else { s.deal = 1.1; s.cool = st.turn + G.TR.HAGGLE_COOL; s.haggled = true; if (skill === 'intimidation') { var d = G.TR.def(st, id); if (d.faction) { st.rep = st.rep || {}; st.rep[d.faction] = G.clamp((st.rep[d.faction] || 0) - 1, -3, 3); } } }
  s.ses.haggle = (r.success ? 'удачно (скидка ' + Math.round((1 - s.deal) * 100) + '%)' : 'неудачно (наценка 10%)');
  return { ok: true, roll: r, deal: s.deal };
};
// leaving the shop: the engine logs the result and tells the master in one short line
G.TR.close = function (st, id) {
  var d = G.TR.def(st, id), s = st.shops && st.shops[id]; st.shopOpen = null; if (!s || !s.ses) return '';
  var ses = s.ses; s.ses = null; if (s.at !== undefined && st.turn - s.at >= G.TR.RESTOCK) s.haggled = false;
  if (!ses.bought.length && !ses.sold.length && !ses.haggle) return '';
  var line = 'Торговля у ' + d.name + ': ' + (ses.bought.length ? 'куплено — ' + ses.bought.join(', ') : 'ничего не куплено') + '; ' + (ses.sold.length ? 'продано — ' + ses.sold.join(', ') : 'ничего не продано') + (ses.haggle ? '; торг ' + ses.haggle : '') + '. Золото героя: ' + st.pc.gold + '.';
  st.log.push({ t: 'sys', s: line }); st.journal.push({ t: 'note', s: line });
  st.history.push({ role: 'user', content: '[ДВИЖОК] ' + line + ' Это уже учтено движком: не повторяй покупки тегами [GOLD]/[ITEM], просто продолжи сцену.' });
  G.DM.autosave(st); return line;
};
