// a2z_itemstats: v0.5.6 item stats in the engine: equip slots, attunement (max 3), magic bonuses per item, worn effects, comparison, loot
G.IS = {};
G.IS.ATTUNE_MAX = 3;
G.IS.def = function (it) { return it ? G.R.ITEMS[it.id] || null : null; };
G.IS.bonus = function (it) { var d = G.IS.def(it); return it && it.bonus !== undefined ? it.bonus | 0 : (d && d.bonus) || 0; };
G.IS.rarity = function (it) { var d = G.IS.def(it); return (it && it.rarity) || (d && d.rarity) || (it && it.bonus ? G.R.BONUS_RARITY[it.bonus] : null) || 'common'; };
G.IS.value = function (it) { var d = G.IS.def(it); if (!d) return 0; var v = d.cost || 0; if (it.bonus && it.bonus > (d.bonus || 0)) v += G.R.BONUS_VALUE[it.bonus] || 0; return v; };
G.IS.maxBonus = function (lvl) { return lvl >= 11 ? 3 : lvl >= 5 ? 2 : 1; };
G.IS.slotKind = function (it) { var d = G.IS.def(it); if (!d) return null; if (d.kind === 'weapon') return 'weapon'; if (d.kind === 'armor') return 'armor'; if (d.kind === 'shield') return 'shield'; return d.slot || null; };
G.IS.equipable = function (it) { return !!G.IS.slotKind(it); };
// worn: equipped and (if it needs attunement) attuned
G.IS.active = function (c) { return (c.inv || []).filter(function (it) { var d = G.IS.def(it); return it.eq && d && (!d.attune || it.att); }); };
G.IS.attuned = function (c) { return (c.inv || []).filter(function (it) { return it.att; }).length; };
G.IS.sum = function (c, key) { return G.IS.active(c).reduce(function (a, it) { var d = G.IS.def(it); return a + ((d && d.kind === 'gear' && d[key]) || 0); }, 0); };
G.IS.abilBonus = function (c, a) { return G.IS.active(c).reduce(function (s, it) { var d = G.IS.def(it); return s + ((d && d.abil && d.abil[a]) || 0); }, 0); };
G.IS.resists = function (c) { var r = []; G.IS.active(c).forEach(function (it) { (G.IS.def(it).resist || []).forEach(function (x) { if (r.indexOf(x) < 0) r.push(x); }); }); return r; };
G.IS.saveAdv = function (c, vs) { return !!vs && G.IS.active(c).some(function (it) { return (G.IS.def(it).saveAdv || []).indexOf(vs) >= 0; }); };
G.IS.skillAdv = function (c, sk) { return G.IS.active(c).some(function (it) { return (G.IS.def(it).skillAdv || []).indexOf(sk) >= 0; }); };
G.IS.strShort = function (c) { var a = G.E.equipped(c, 'armor'), d = a && G.IS.def(a); return !!(d && d.strReq && c.abil.str < d.strReq); };
G.IS.inSlot = function (c, slot) { for (var i = 0; i < c.inv.length; i++) if (c.inv[i].eq && c.inv[i].slot === slot) return c.inv[i]; return null; };
G.IS.slotFor = function (c, it) { var k = G.IS.slotKind(it); if (k === 'weapon') return 'main'; if (k === 'ring') return !G.IS.inSlot(c, 'ring1') ? 'ring1' : !G.IS.inSlot(c, 'ring2') ? 'ring2' : 'ring1'; return k; };
G.IS.unequip = function (c, it) { if (!it) return; it.eq = false; it.att = false; delete it.slot; };
// equip into a slot; returns {ok, why}
G.IS.equip = function (c, idx, slot) {
  var it = c.inv[idx], d = G.IS.def(it); if (!it || !d || !G.IS.equipable(it)) return { ok: false, why: 'это нельзя надеть' };
  slot = slot || G.IS.slotFor(c, it);
  if (slot === 'off') { if (d.kind !== 'weapon' || (d.props || []).indexOf('light') < 0) return { ok: false, why: 'во вторую руку — только лёгкое оружие' }; var mw = G.E.equipped(c, 'weapon'); if (mw === it) return { ok: false, why: 'оружие уже в основной руке' }; if (mw && (G.IS.def(mw).props || []).indexOf('two') >= 0) return { ok: false, why: 'основное оружие двуручное' }; }
  if (d.attune && !it.att && G.IS.attuned(c) >= G.IS.ATTUNE_MAX) { var old = G.IS.inSlot(c, slot); if (!(old && old.att)) return { ok: false, why: 'уже настроено 3 предмета — сними один' }; }
  if (d.kind === 'weapon' && slot === 'main') { if (it.slot === 'off') G.IS.unequip(c, it); c.inv.forEach(function (o) { if (o !== it && o.eq && o.slot !== 'off' && G.IS.def(o) && G.IS.def(o).kind === 'weapon') G.IS.unequip(c, o); }); if ((d.props || []).indexOf('two') >= 0) c.inv.forEach(function (o) { var od = G.IS.def(o); if (o.eq && od && (od.kind === 'shield' || o.slot === 'off')) G.IS.unequip(c, o); }); }
  else { var cur = G.IS.inSlot(c, slot); if (cur && cur !== it) G.IS.unequip(c, cur); }
  if (slot === 'shield' || slot === 'off') { c.inv.forEach(function (o) { if (o !== it && o.eq && (o.slot === 'shield' || o.slot === 'off' || (G.IS.def(o) && G.IS.def(o).kind === 'shield'))) G.IS.unequip(c, o); }); var mw2 = G.E.equipped(c, 'weapon'); if (mw2 && mw2 !== it && (G.IS.def(mw2).props || []).indexOf('two') >= 0) G.IS.unequip(c, mw2); }
  if (it.eq && it.slot !== slot) G.IS.unequip(c, it);
  it.eq = true; it.slot = slot; if (d.attune) it.att = true;
  return { ok: true };
};
G.IS.fixSlots = function (c) { // migration + after autoEquip: every equipped item has a slot, at most 3 attuned
  var att = 0;
  (c.inv || []).forEach(function (it) { var d = G.IS.def(it); if (!it.eq) { delete it.slot; it.att = false; return; } if (!d || !G.IS.equipable(it)) { it.eq = false; return; }
    if (!it.slot) it.slot = d.kind === 'weapon' ? 'main' : d.kind === 'armor' ? 'armor' : d.kind === 'shield' ? 'shield' : d.slot === 'ring' ? (G.IS.inSlot(c, 'ring1') ? 'ring2' : 'ring1') : d.slot;
    if (d.attune) { if (att < G.IS.ATTUNE_MAX) { it.att = true; att++; } else { it.eq = false; it.att = false; delete it.slot; } } });
};
// average damage (for comparison)
G.IS.avgDice = function (s) { var m = String(s || '').match(/(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?/); if (!m) return 0; return (+m[1]) * (+m[2] + 1) / 2 + (m[3] ? (m[3] === '-' ? -1 : 1) * (+m[4]) : 0); };
G.IS.compare = function (c, it) {
  var d = G.IS.def(it); if (!d || it.eq) return null;
  var k = G.IS.slotKind(it);
  if (k === 'weapon') { var cur = G.E.equipped(c, 'weapon'), a = G.E.weaponStats(c, it), b = cur ? G.E.weaponStats(c, cur) : G.E.weaponStats(c, null); var da = G.IS.avgDice(a.dice) + a.mod, db = G.IS.avgDice(b.dice) + b.mod, dh = a.hit - b.hit; var dd = Math.round((da - db) * 10) / 10; if (!dd && !dh) return { dir: 0, txt: '= как в руке' }; return { dir: dd + dh * 0.5 > 0 ? 1 : -1, txt: (dd ? (dd > 0 ? '↑ +' : '↓ ') + dd + ' урона' : '') + (dh ? (dd ? ', ' : '') + (dh > 0 ? '↑ +' : '↓ ') + dh + ' к попаданию' : '') }; }
  if (k === 'armor' || k === 'shield' || k === 'cloak' || k === 'ring' || k === 'neck') {
    var cl = G.clone(c), idx = c.inv.indexOf(it), base = G.E.ac(c); if (idx < 0) { var cp = G.clone(it); cp.qty = 1; cp.eq = false; cl.inv.push(cp); idx = cl.inv.length - 1; } var r = G.IS.equip(cl, idx); if (!r.ok) return { dir: 0, txt: r.why };
    var ac = G.E.ac(cl), dAc = ac - base, sv = G.E.saveMod(cl, 'con') - G.E.saveMod(c, 'con');
    if (!dAc && !sv) return { dir: 0, txt: k === 'armor' || k === 'shield' ? '= КД не меняется' : 'новый эффект' };
    return { dir: dAc + sv > 0 ? 1 : -1, txt: (dAc ? (dAc > 0 ? '↑ КД +' : '↓ КД ') + dAc : '') + (sv ? (dAc ? ', ' : '') + (sv > 0 ? '↑ спасброски +' : '↓ спасброски ') + sv : '') };
  }
  return null;
};
// item use with charges (amulets); returns text or ''
G.IS.useCharge = function (c, it) { var d = G.IS.def(it); if (!d || !d.charges || !it.eq || (d.attune && !it.att)) return ''; if (it.ch === undefined) it.ch = d.charges; if (it.ch <= 0) return ''; it.ch--; var h = d.heal ? G.roll(d.heal).total : 0; if (h) G.E.heal(c, h); return d.name + ': ' + (h ? '+' + h + ' хитов' : 'заряд потрачен') + ' (зарядов: ' + it.ch + '/' + d.charges + ')'; };
G.IS.recharge = function (c) { (c.inv || []).forEach(function (it) { var d = G.IS.def(it); if (d && d.charges) it.ch = d.charges; }); };
// make a magic instance of a base weapon/armour/shield (from an [ITEM ... bonus=N] tag); bonus clamped by level
G.IS.BASE_RE = [[/кинжал|нож/i, 'dagger'], [/рапир/i, 'rapier'], [/коротк\S* меч/i, 'shortsword'], [/меч|клинок/i, 'longsword'], [/секир/i, 'greataxe'], [/топор/i, 'battleaxe'], [/булав|палиц/i, 'mace'], [/молот/i, 'warhammer'], [/копь/i, 'spear'], [/посох/i, 'quarterstaff'], [/арбалет/i, 'light_crossbow'], [/лук/i, 'longbow'], [/кольчуг/i, 'chain_shirt'], [/кирас/i, 'breastplate'], [/кожан|кожан\S* доспех/i, 'leather'], [/доспех|латы|броня/i, 'chain_shirt'], [/щит/i, 'shield']];
G.IS.baseFor = function (name) { for (var i = 0; i < G.IS.BASE_RE.length; i++) if (G.IS.BASE_RE[i][0].test(name || '')) return G.IS.BASE_RE[i][1]; return null; };
// loot after a won fight: chance by total CR, pool by the strongest CR, capped by level and the existing uncommon/rare quotas
G.IS.loot = function (st, enemies) {
  var c = st.pc, crs = (enemies || []).map(function (e) { return (G.R.MONSTERS[e.key] || {}).cr || 0; }); if (!crs.length) return null;
  var tot = crs.reduce(function (a, b) { return a + b; }, 0), top = Math.max.apply(null, crs);
  if (G.rng() > Math.min(0.6, 0.1 + 0.08 * tot)) return null;
  var tier = G.R.LOOT[0][1]; G.R.LOOT.forEach(function (t) { if (top >= t[0]) tier = t[1]; });
  var mb = G.IS.maxBonus(c.lvl), pool = tier.filter(function (id) { var d = G.R.ITEMS[id]; if (!d) return false; if ((d.bonus || 0) > mb) return false; var rn = G.R.RARITY[d.rarity || 'common'].n; if (rn >= 5 && c.lvl < 15) return false; if (rn >= 3 && c.lvl < 9) return false; if (rn === 2 && (c.lvl < 5 || (st.rareGiven || 0) >= Math.floor(c.lvl / 4))) return false; return true; });
  if (!pool.length) pool = ['healing_potion'];
  var id = pool[Math.floor(G.rng() * pool.length)], d = G.R.ITEMS[id]; G.E.addItem(c, id, 1, true);
  if (d.rarity === 'uncommon') st.uncommonGiven = (st.uncommonGiven || 0) + 1; if (d.rarity === 'rare' || (G.R.RARITY[d.rarity || 'common'].n >= 2)) st.rareGiven = (st.rareGiven || 0) + 1;
  return id;
};
G.IS.migrate = function (c) {
  (c.inv || []).forEach(function (it) { if (it.id === 'cloak_prot' && !it.eq && !(c.inv || []).some(function (o) { return o.eq && o.slot === 'cloak'; })) { it.eq = true; it.slot = 'cloak'; } });
  G.IS.fixSlots(c);
};

// ---- item cards with stats (wraps the v0.5.5 card) ----
G.N.itemInfoBase = G.N.itemInfo;
G.N.ADV_RU = { charm: 'очарования', fear: 'страха', disease: 'болезни', poison: 'яда' };
G.N.itemInfo = function (it) {
  var inf = G.N.itemInfoBase(it), d = G.IS.def(it); inf.rarity = G.IS.rarity(it); inf.rarityRu = (G.R.RARITY[inf.rarity] || G.R.RARITY.common).ru; inf.rarityCol = (G.R.RARITY[inf.rarity] || G.R.RARITY.common).col;
  if (!d) return inf;
  if (it.desc && it.mname) inf.what = it.desc + ' Основа: ' + d.name.toLowerCase() + '.';
  var b = G.IS.bonus(it), L = inf.lines.filter(function (l) { return !/^Редкость/.test(l) && !/^Урон:/.test(l); });
  if (d.kind === 'weapon') L.unshift('Урон: ' + d.dmg + (b ? '+' + b : '') + ', ' + d.type + (b ? ' · магический +' + b + ' к попаданию и урону' : ''));
  if ((d.kind === 'armor' || d.kind === 'shield') && b) L.push('Магическая защита: +' + b + ' к КД');
  if (d.strReq) L.push('Требует Силу ' + d.strReq + ' (иначе помеха на Атлетику и Акробатику)');
  if (d.abil) L.push(Object.keys(d.abil).map(function (a) { return '+' + d.abil[a] + ' ' + G.R.ABIL_RU[a]; }).join(', '));
  if (d.resist) L.push('Сопротивление: ' + d.resist.join(', '));
  if (d.saveAdv) L.push('Преимущество на спасброски от ' + d.saveAdv.map(function (x) { return G.N.ADV_RU[x] || x; }).join(' и '));
  if (d.skillAdv) L.push('Преимущество на проверки: ' + d.skillAdv.map(function (x) { return G.R.SKILLS[x][0]; }).join(', '));
  if (d.charges) L.push('Заряды: ' + (it.ch === undefined ? d.charges : it.ch) + '/' + d.charges + (d.heal ? ' · каждый лечит ' + d.heal : '') + ' · восстанавливаются после долгого отдыха');
  var sk = G.IS.slotKind(it); if (sk) L.push('Слот: ' + ({ weapon: 'рука (лёгкое — можно во вторую)', armor: 'доспех', shield: 'щит', ring: 'кольцо (2 места)', neck: 'шея', cloak: 'плащ', clothes: 'одежда (одна; меняется в «Гардеробе»)' })[sk] + (d.attune ? ' · нужна настройка (не больше 3)' : ''));
  if (it.stolen) L.push('Краденое: купит только скупщик');
  inf.lines = L; inf.price = G.IS.value(it); inf.name = G.N.itemName(it); if (it.desc && !inf.what) inf.what = it.desc;
  return inf;
};
G.N.itemInfoHtmlBase = G.N.itemInfoHtml;
G.N.itemInfoHtml = function (inf, esc) { return '<p style="margin:0 0 4px"><span class="chip" style="color:' + (inf.rarityCol || '#cfc6b0') + ';border-color:' + (inf.rarityCol || '#5a4330') + '">' + esc(inf.rarityRu || 'обычный') + '</span></p>' + G.N.itemInfoHtmlBase(inf, esc); };
// one-line stats for inventory and the trade screen
G.N.statLine = function (it) {
  var d = G.IS.def(it); if (!d) return it.desc ? String(it.desc).slice(0, 60) : 'сюжетная вещь'; var b = G.IS.bonus(it), out = [];
  if (d.kind === 'weapon') out.push(d.dmg + (b ? '+' + b : '') + ' ' + d.type + ((d.props || []).indexOf('two') >= 0 ? ', двуручное' : (d.props || []).indexOf('light') >= 0 ? ', лёгкое' : '') + ((d.props || []).indexOf('ranged') >= 0 ? ', дальнее' : ''));
  else if (d.kind === 'armor') out.push('КД ' + (d.ac + b) + (d.dexMax >= 99 ? '+ЛОВ' : d.dexMax > 0 ? '+ЛОВ (макс ' + d.dexMax + ')' : '') + (d.stealthDis ? ', помеха Скрытности' : '') + (d.strReq ? ', СИЛ ' + d.strReq : ''));
  else if (d.kind === 'shield') out.push('+' + (d.ac + b) + ' КД');
  else if (d.kind === 'potion') out.push(d.heal ? 'лечит ' + d.heal : 'снимает: ' + (G.R.CONDITIONS[d.cures] || d.cures));
  else if (d.kind === 'throw') out.push(d.dmg + ' ' + d.type + ', бросок');
  else { if (d.acBonus) out.push('+' + d.acBonus + ' КД'); if (d.saveBonus) out.push('+' + d.saveBonus + ' спасброски'); if (d.abil) out.push(Object.keys(d.abil).map(function (a) { return '+' + d.abil[a] + ' ' + G.R.ABIL_SHORT[a]; }).join(' ')); if (d.resist) out.push('сопр.: ' + d.resist.join(', ')); if (d.saveAdv || d.skillAdv) out.push('преимущество'); if (d.charges) out.push('заряды ' + (it.ch === undefined ? d.charges : it.ch) + '/' + d.charges); if (!out.length) out.push(G.R.KIND_RU[d.kind] || 'вещь'); }
  var w = (G.R.ITEM_INFO[it.id] || [])[0]; out.push((w !== undefined ? w : 1) + ' фнт'); out.push((G.R.RARITY[G.IS.rarity(it)] || G.R.RARITY.common).ru);
  return out.join(' · ');
};
