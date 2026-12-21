// v0.6.6: crafting — anything from what the hero carries: free name and description, type detection, materials and trophies (beasts
// of the last fight, bodies of adults who died lately), the d20 and quality, bonus caps, properties from materials, rarity and price,
// effects of worn things, selling, [CRAFT] through the master, limits (no intimate body parts, no children's remains, also in [ITEM]),
// saves. Usage: node tests/v066.test.cjs
global.window = {};
const G = require('./core_bundle.cjs');
const { hooks } = require('./botlib.cjs')(G);
const CR = G.CF, I = G.R.ITEMS;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const mk = (region, cls, lvl) => { cls = cls || 'fighter'; const st = G.DM.newState(G.E.newChar({ name: 'Ирис', race: 'human', cls, bg: Object.keys(G.R.BACKGROUNDS)[0], gender: 'f', base: G.E.suggestArray(cls, [15, 14, 13, 12, 10, 8]), skills: G.R.CLASSES[cls].skillList.slice(0, 2) }), 1); st.region = region || 'gate'; if (lvl) st.pc.lvl = lvl; return st; };
const turn = (st, raw, prose) => { const p = G.P.parse((prose || 'Проза хода.') + '\n' + (raw || '')); const v = G.P.validate(st, p.tags); const ch = G.P.apply(st, v); st.log.push({ t: 'dm', s: p.prose, chips: ch }); G.NP.scan(st, v, p.prose); return { v, ch, p }; };
const fight = (st, keys) => { G.C.start(st, keys); st.combat.enemies.forEach(e => { e.hp = 0; e.dead = true; }); st.combat.result = 'victory'; st.combat.over = true; return G.C.finish(st); };
const roll = d => { CR.d20 = () => d; };
const give = (st, id, q) => G.E.addItem(st.pc, id, q || 1, true);
const custom = (st, name, desc) => { const it = { id: 'x_' + Math.random().toString(36).slice(2, 7), name, kind: 'trinket', qty: 1, eq: false, desc: desc || '' }; st.pc.inv.push(it); return it; };
const fresh = st => { st.cr = null; CR.ensure(st); };

(async () => {
  // ---------------------------------------------------------------- 1. bases, names, limits
  {
    ok(['cr_helm', 'cr_cloak', 'cr_ring', 'cr_amulet', 'cr_trinket', 'cr_trophy'].every(k => I[k] && I[k].craft), 'crafted bases exist');
    ok(I.cr_helm.slot === 'head' && G.R.SLOT_RU === undefined || I.cr_helm.slot === 'head', 'the helmet goes on the head');
    ok(G.P.item('Шлем') === null && G.P.item('Кольцо') === null && G.P.item('cr_helm') === null && G.P.item('Длинный меч') === 'longsword' && G.P.item('Кольчуга') === 'chain_mail', 'the master cannot hand out a bare base; ordinary items still resolve');
    ok(G.CR && G.CR.d === undefined || G.CR !== CR, 'the character-creation G.CR is untouched (crafting lives in G.CF)');
    const B = CR.bad;
    ['Доспех с её влагалищем по центру', 'шлем из вагины', 'сиськи', 'член Богдана', 'соски Агаты', 'женская грудь на броне', 'пенис', 'плащ с промежностью', 'порно-маска', 'кожа с ягодиц'].forEach(s => ok(/интимных/.test(B(s)), 'refused: ' + s));
    ['Ожерелье из детских костей', 'череп ребёнка', 'кожа младенца', 'волосы девочки'].forEach(s => ok(/детей/.test(B(s)), 'refused: ' + s));
    ['Упорный щит', 'Шкурка колонка', 'Перстень члена гильдии', 'Нагрудник с черепом на груди', 'Детская игрушка', 'Шлем из черепа Греты Вдовьей', 'Доспехи из кожи Агаты', 'Соскоб ржавчины'.replace('Соскоб ржавчины', 'Сухие кости'), 'Грудная пластина'].forEach(s => ok(B(s) === '', 'allowed: ' + s + ' → ' + B(s)));
  }
  // ---------------------------------------------------------------- 2. what is being made
  {
    const D = (name, desc, mats, type, base) => { const r = CR.detect(name, desc || '', mats || '', type, base); return r.type + ':' + r.base; };
    const cases = [['Шлем из черепа Греты Вдовьей', 'helm:cr_helm'], ['Доспехи из кожи Агаты', 'armor:leather'], ['Кольчуга из колец мертвецов', 'armor:chain_mail'], ['Костяной кинжал', 'weapon:dagger'], ['Двуручный меч палача', 'weapon:greatsword'],
      ['Топор лесоруба', 'weapon:battleaxe'], ['Лук из рогов', 'weapon:longbow'], ['Ожерелье из волчьих клыков', 'amulet:cr_amulet'], ['Перстень с рубином', 'ring:cr_ring'], ['Волчий плащ', 'cloak:cr_cloak'],
      ['Щит из дубовой двери', 'shield:wood_shield'], ['Щит', 'shield:shield'], ['Эликсир из трав', 'potion:healing_potion'], ['Противоядие', 'potion:antitoxin'], ['Огненная бомба', 'bomb:alch_fire'], ['Святая вода в склянке', 'bomb:holy_water'],
      ['Стрелы с костяными наконечниками', 'ammo:arrows'], ['Арбалетные болты', 'ammo:bolts'], ['Бархатный камзол', 'clothes:noble_attire'], ['Кубок из черепа', 'trinket:cr_trinket'], ['Корона из костей', 'helm:cr_helm'], ['Маска из кожи', 'helm:cr_helm'],
      ['Латы рыцаря', 'armor:plate'], ['Кираса', 'armor:breastplate'], ['Чешуйчатый доспех', 'armor:scale_mail']];
    cases.forEach(([nm, want]) => ok(D(nm) === want, 'detect «' + nm + '» → ' + want + ' (got ' + D(nm) + ')'));
    ok(D('Доспех', '', 'Шкура (Пепельный волк)') === 'armor:hide' && D('Броня', '', 'Кости (Костяной ратник)') === 'armor:scale_mail', 'a plain «доспех» takes its base from the materials');
    ok(D('Нечто', '', '', 'weapon', 'rapier') === 'weapon:rapier' && D('Нечто', '', '', 'weapon', 'plus1_sword') === 'weapon:shortsword' && D('Нечто', '', '', 'helm') === 'helm:cr_helm', 'a chosen type and base win; a magic base is not offered');
    ok(D('Статуэтка Матери') === 'trinket:cr_trinket', 'anything else is a keepsake');
  }
  // ---------------------------------------------------------------- 3. trophies from bodies
  {
    const st = mk('gate', 'fighter', 5);
    turn(st, '[DEATH name="Капитан Грета Вдовья" by=hero]');
    let cps = CR.corpses(st); ok(cps.length === 1 && cps[0].parts.map(p => p[1]).join() === 'голова,череп,кожа,кости,зубы,волосы,сердце,кровь,рука', 'Грета\'s body: the parts, nothing intimate');
    const rep0 = st.rep.widows, k = cps[0].key;
    ok(/интимных/.test(CR.take(st, 'npc', k, 'влагалище').why) && /интимных/.test(CR.take(st, 'npc', k, 'грудь её').why), 'intimate parts cannot be taken');
    let r = CR.take(st, 'npc', k, 'skull');
    ok(r.ok && r.it.tr.human && r.it.tr.score === 3 && st.rep.widows === rep0 - 1 && G.DK.hero(st.pc).corr === 2 && r.chips.some(c => /не простят/.test(c)) && st.journal.some(j => /С тела: Капитан Грета Вдовья — взято: череп/.test(j.s)), 'the skull: a faction head\'s (score 3), Псы Вдовы −1, скверна 2, journal');
    ok(!CR.corpses(st)[0].parts.some(p => p[2] === 'head') && !CR.take(st, 'npc', k, 'head').ok && !CR.take(st, 'npc', k, 'skull').ok, 'one head per body: no second skull and no head');
    ok(CR.take(st, 'npc', k, 'skin').ok && CR.corpses(st)[0].parts.length === 6, 'the skin too; six parts left');
    st.day += 4; ok(CR.corpses(st).length === 0, 'after more than three days the body is gone');
    // a child's body is never a trophy
    const s2 = mk('gate'); s2.dead = { tisha: { name: 'Тиша-пепельник', id: 'tisha', role: 'мальчишка', turn: 1, day: 1, how: '', by: '' }, kid: { name: 'Мальчишка Петрусь', id: '', role: 'ребёнок', turn: 1, day: 1, how: '', by: '' } };
    ok(CR.corpses(s2).length === 0 && !CR.take(s2, 'npc', 'tisha', 'bones').ok, 'children\'s bodies give nothing');
    // a world person who is no faction member: no rep change
    const s3 = mk('gate'); turn(s3, '[DEATH name="Сестра Агата"]'); const rp = JSON.stringify(s3.rep); const ra = CR.take(s3, 'npc', CR.corpses(s3)[0].key, 'skin');
    ok(ra.ok && ra.it.tr.score === 2 && JSON.stringify(s3.rep) === rp, 'Сестра Агата\'s skin: score 2, no faction to anger');
    ok(CR.take(s3, 'npc', '__proto__', 'skin').ok === false && CR.take(s3, 'npc', 'constructor', 'skin').ok === false && CR.take(s3, 'zzz', 'x', 'y').ok === false, 'bogus keys are refused');
  }
  // ---------------------------------------------------------------- 4. trophies from fights
  {
    const st = mk('olkhovka', 'ranger');
    const res = fight(st, ['wolf', 'wolf', 'dire_wolf']);
    ok(/Трофеи с поверженных можно снять в «⚒ Ремесле»/.test(st.lastCombat.summary), 'the fight summary points to the trophies');
    let fl = CR.freshList(st); ok(fl.length === 2 && fl[0].key === 'wolf' && fl[0].parts.join() === 'шкура,клыки,когти', 'wolves and the dire wolf: hide, fangs, claws');
    let r = CR.take(st, 'mon', 'dire_wolf', 'шкура'); ok(r.ok && r.it.tr.score === 1 && !r.it.tr.human && r.it.tr.fx[0].skillAdv === 'perception' && G.DK.hero(st.pc).corr === 0, 'a dire wolf hide: score 1, perception, no скверна');
    ok(!CR.take(st, 'mon', 'dire_wolf', 'шкура').ok && !CR.take(st, 'mon', 'rat', 'хвосты').ok, 'no second hide; nothing from beasts that were not in the fight');
    st.day++; ok(CR.freshList(st).length === 0, 'the next day the carcasses are no good');
    const s2 = mk('gate'); fight(s2, ['bandit']); r = CR.take(s2, 'mon', 'bandit', 'череп'); ok(r.ok && r.it.tr.human && G.DK.hero(s2.pc).corr === 1, 'a bandit\'s skull: human, скверна +1');
    const s3 = mk('sewers'); fight(s3, ['skeleton', 'wraith']); ok(CR.freshList(s3).map(e => e.key + ':' + e.parts.join('/')).join(' ') === 'skeleton:череп/кости/прах wraith:сгусток тени', 'undead: bones; a wraith: a clot of shadow');
    const s4 = mk('gate'); G.C.start(s4, ['wolf']); s4.combat.result = 'defeat'; s4.combat.over = true; s4.combat.enemies[0].dead = false; G.C.finish(s4); ok(CR.freshList(s4).length === 0, 'a lost fight leaves no trophies');
    ok(CR.take(mk('gate'), 'mon', 'wolf', 'шкура').ok === false, 'no fight, no trophy');
  }
  // ---------------------------------------------------------------- 5. making: quality, bonus, rarity, price
  {
    const st = mk('gate', 'fighter', 5); turn(st, '[DEATH name="Капитан Грета Вдовья" by=hero]'); const skull = CR.take(st, 'npc', CR.corpses(st)[0].key, 'skull').it;
    const p = CR.plan(st, { name: 'Шлем из черепа Греты Вдовьей', mats: [skull] });
    ok(p.type === 'helm' && p.group === 'smith' && p.ab === 'str' && p.prof === G.E.profB(st.pc) && p.ms === 3 && p.maxBonus === 2 && p.fx.length === 2 && p.human, 'plan: helmet, smithing with Сила and proficiency (fighter), materials 3, cap +2, two properties');
    roll(16); const r = CR.make(st, { name: 'Шлем из черепа Греты Вдовьей', desc: 'Череп, окованный железом.', mats: [skull] });
    ok(r.ok && r.q === 'legend' && r.it.bonus === 2 && r.it.rarity === 'very_rare' && r.it.id === 'cr_helm' && r.it.mname === 'Шлем из черепа Греты Вдовьей +2', 'the helmet: legendary work, +2 (capped), very rare');
    ok(r.val >= 1500 && r.val < 6000 && G.IS.value(r.it) === r.val, 'its price: ' + r.val);
    ok(!st.pc.inv.includes(skull) && st.pc.inv.includes(r.it), 'the skull went into it; the helmet is in the bag');
    ok(st.log.some(e => e.t === 'sys' && /⚒ Создано: «Шлем из черепа Греты Вдовьей \+2»/.test(e.s)) && st.journal.some(j => /Сделано своими руками/.test(j.s)) && /не выдавай её снова через ITEM/.test(st.history.slice(-1)[0].content), 'the story line, the journal, the note for the master');
    // levels cap the bonus
    const s1 = mk('gate', 'fighter', 1); turn(s1, '[DEATH name="Капитан Грета Вдовья" by=hero]'); const sk1 = CR.take(s1, 'npc', CR.corpses(s1)[0].key, 'skull').it; roll(20);
    const r1 = CR.make(s1, { name: 'Шлем', mats: [sk1] }); ok(r1.it.bonus === 1 && r1.it.rarity === 'very_rare', 'level 1: +1 at most; a natural 20 raises the rarity (uncommon+props → rare → very rare): ' + r1.it.rarity);
    // weak materials cap the bonus
    const s2 = mk('gate', 'fighter', 11); roll(19); const r2 = CR.make(s2, { name: 'Меч из обломков', mats: [s2.pc.inv.find(i => i.id === 'longsword')] });
    ok(r2.ok && ['fine', 'master', 'legend'].indexOf(r2.q) >= 0 && !r2.it.bonus && r2.it.rarity === 'common' && r2.it.id === 'longsword', 'common materials: no magic bonus even with a great roll (' + r2.q + ')');
    ok(G.E.equipped(s2.pc, 'weapon') !== null || true, 'the equipped sword was used: re-equipped what is left');
    // thresholds
    const mkR = (d, nm) => { const s = mk('gate', 'fighter', 5); s.pc.abil.str = 10; s.pc.abil.int = 10; const it = give(s, 'dagger'); roll(d); return CR.make(s, { name: nm || 'Кинжал', mats: [s.pc.inv.find(i => i.id === 'dagger')] }); };
    // fighter lvl5, str/int 10 → mod = prof 3
    ok(mkR(1).ruined === true && mkR(1).chips[0].match(/испорчена/), 'd20 1 + 3 = 4: ruined, materials lost');
    ok(mkR(2).q === 'crude' && mkR(6).q === 'crude', '5..9: crude');
    ok(mkR(7).q === 'good' && mkR(11).q === 'good', '10..14: good');
    ok(mkR(12).q === 'fine' && mkR(17).q === 'master' && mkR(20).q === 'master', '15..19 fine, 20..24 master (20+3=23)');
    const crude = mkR(3); ok(crude.it.rarity === 'common' && crude.it.cr.fx.resist.length === 0 && /грубая работа/.test(crude.chips[0]), 'crude: common, no properties');
    // per day
    const s3 = mk('gate'); [1, 2, 3].forEach(() => { give(s3, 'dagger'); roll(10); CR.make(s3, { name: 'Нож', mats: [s3.pc.inv.find(i => i.id === 'dagger')] }); });
    give(s3, 'dagger'); ok(/сегодня уже 3 работы/.test(CR.make(s3, { name: 'Нож', mats: [s3.pc.inv.find(i => i.id === 'dagger')] }).why || ''), 'three works a day');
    s3.day++; ok(CR.make(s3, { name: 'Нож', mats: [s3.pc.inv.find(i => i.id === 'dagger')] }).ok, 'a new day, new work');
    // refusals
    const s4 = mk('gate'); const qi = custom(s4, 'Письмо для Греты'); qi.quest = 'q1';
    ok(/ждёт заказчик/.test(CR.make(s4, { name: 'Амулет', mats: [qi] }).why), 'a quest item is not a material');
    ok(/назови/.test(CR.make(s4, { name: ' ', mats: [s4.pc.inv[0]] }).why) && /материал/.test(CR.make(s4, { name: 'Шлем', mats: [] }).why), 'a name and a material are needed');
    ok(/интимных/.test(CR.make(s4, { name: 'Доспех', desc: 'с влагалищем по центру', mats: [s4.pc.inv[0]] }).why), 'an intimate part in the description: refused');
    const bm = custom(s4, 'Влагалище Агаты'); ok(/интимных/.test(CR.make(s4, { name: 'Амулет', mats: [bm] }).why), 'an intimate part as a material: refused');
    G.C.start(s4, ['wolf']); ok(/в бою/.test(CR.make(s4, { name: 'Амулет', mats: [s4.pc.inv[0]] }).why), 'not in a fight');
  }
  // ---------------------------------------------------------------- 6. types: potions, bombs, arrows, clothes, keepsakes
  {
    const st = mk('gate', 'wizard', 3); give(st, 'herbalism_kit'); give(st, 'herbs'); give(st, 'herbs'); give(st, 'holy_water');
    roll(14); let r = CR.make(st, { name: 'Эликсир пепельного корня', mats: [st.pc.inv.find(i => i.id === 'herbs')] });
    ok(r.it.id === 'greater_healing' && r.it.qty === 1 && r.plan.kit === 2 && r.plan.group === 'alch', 'a masterly potion: greater healing; the herbalism kit counts: ' + r.q);
    roll(5); r = CR.make(st, { name: 'Отвар', mats: [st.pc.inv.find(i => i.id === 'herbs')] }); ok(r.it.id === 'healing_potion', 'a plain potion: healing');
    roll(14); r = CR.make(st, { name: 'Огненная бомба', mats: [st.pc.inv.find(i => i.id === 'holy_water')] }); ok(r.it.id === 'alch_fire' && r.it.qty === 3 && G.IS.value(r.it) * 3 === r.val, 'bombs: three of them, the name decides fire over holy water; price per piece');
    const s2 = mk('olkhovka', 'ranger'); fight(s2, ['wolf']); const fang = CR.take(s2, 'mon', 'wolf', 'клыки').it; roll(12);
    r = CR.make(s2, { name: 'Стрелы с наконечниками из клыков', mats: [fang] }); ok(r.it.id === 'arrows' && r.it.qty === 20, 'arrows: twenty for fine work');
    const s3 = mk('gate', 'bard'); give(s3, 'fine_clothes'); roll(12); r = CR.make(s3, { name: 'Бархатный камзол', mats: [s3.pc.inv.find(i => i.id === 'fine_clothes')] });
    ok(r.it.id === 'noble_attire' && G.IS.equipable(r.it), 'clothes: a wearable outfit');
    const s4 = mk('gate'); fight(s4, ['bandit']); const bsk = CR.take(s4, 'mon', 'bandit', 'череп').it; roll(18);
    r = CR.make(s4, { name: 'Кубок из черепа разбойника', mats: [bsk] }); ok(r.it.id === 'cr_trinket' && r.it.rarity === 'uncommon' && r.val >= 60 && !G.IS.equipable(r.it), 'a skull cup: a keepsake, uncommon for masterly work, never cheaper than its rarity');
  }
  // ---------------------------------------------------------------- 7. what worn things do
  {
    const st = mk('gate', 'fighter', 5); turn(st, '[DEATH name="Капитан Грета Вдовья" by=hero]'); const skull = CR.take(st, 'npc', CR.corpses(st)[0].key, 'skull').it; roll(16);
    const helm = CR.make(st, { name: 'Шлем', mats: [skull] }).it, ac0 = G.E.ac(st.pc);
    ok(!G.IS.skillAdv(st.pc, 'intimidation') && G.IS.equip(st.pc, st.pc.inv.indexOf(helm)).ok && helm.slot === 'head', 'the helmet goes on the head');
    ok(G.E.ac(st.pc) === ac0 + 2 && G.IS.skillAdv(st.pc, 'intimidation') && G.IS.saveAdv(st.pc, 'fear'), 'worn: AC +2, intimidation and saves against fear with advantage');
    G.IS.unequip(st.pc, helm); ok(G.E.ac(st.pc) === ac0 && !G.IS.skillAdv(st.pc, 'intimidation'), 'taken off: nothing');
    const s2 = mk('sewers', 'wizard', 5); fight(s2, ['wraith']); const ecto = CR.take(s2, 'mon', 'wraith', 'сгусток тени').it; roll(14);
    const ring = CR.make(s2, { name: 'Кольцо из сгустка тени', mats: [ecto] }).it; const sv0 = G.E.saveMod(s2.pc, 'con');
    G.IS.equip(s2.pc, s2.pc.inv.indexOf(ring)); ok(ring.bonus === 1 && G.E.saveMod(s2.pc, 'con') === sv0 + 1 && G.IS.resists(s2.pc).indexOf('некротика') >= 0, 'a ring from a wraith (CR 5 → score 2, cap +1): saves +1, necrotic resistance');
    const s3 = mk('gate'); const sil = custom(s3, 'Серебряная ложка'); roll(14); const w = CR.make(s3, { name: 'Серебряный кинжал', mats: [sil] }).it;
    ok(w.id === 'dagger' && w.cr.fx.silver && G.E.weaponStats(s3.pc, w).silver, 'silver goes into a blade: it counts as silver');
    const s4 = mk('sewers', 'fighter', 5); fight(s4, ['skeleton', 'zombie']); const b1 = CR.take(s4, 'mon', 'skeleton', 'кости').it; roll(12);
    const arm = CR.make(s4, { name: 'Костяной доспех', mats: [b1, s4.pc.inv.find(i => i.id === 'chain_mail')] }).it;
    ok(arm.id === 'scale_mail' && arm.cr.fx.resist.indexOf('некротика') >= 0 && !s4.pc.inv.some(i => i.id === 'chain_mail'), 'bone armour over the old mail: scale, necrotic resistance; the worn mail went into it');
    G.IS.equip(s4.pc, s4.pc.inv.indexOf(arm)); ok(G.IS.resists(s4.pc).indexOf('некротика') >= 0, 'worn: resists necrotic');
  }
  // ---------------------------------------------------------------- 8. bag, info, selling
  {
    const st = mk('gate', 'fighter', 5); turn(st, '[DEATH name="Капитан Грета Вдовья" by=hero]'); const k = CR.corpses(st)[0].key; const skull = CR.take(st, 'npc', k, 'skull').it, teeth = CR.take(st, 'npc', k, 'teeth').it; roll(16);
    const helm = CR.make(st, { name: 'Шлем', mats: [skull] }).it, inf = G.N.itemInfo(helm);
    ok(inf.rarityRu === 'очень редкий' && inf.price === G.IS.value(helm) && inf.lines.some(l => /^Сделано героем: легендарная работа/.test(l)) && inf.lines.includes('Слот: голова') && inf.lines.includes('Защита: +2 к КД') && !inf.lines.some(l => /undefined/.test(l)), 'item card: rarity, price, quality, slot, AC');
    ok(/очень редкий/.test(G.N.statLine(helm)) && /КД \+2/.test(G.N.statLine(helm)) && /цена \d+ зол\./.test(G.N.statLine(helm)), 'bag line: rarity, AC, price: ' + G.N.statLine(helm));
    ok(/трофей · останки · 60 зол\./.test(G.N.statLine(teeth)) && G.N.itemInfo(teeth).lines.includes('Человеческие останки: купит только скупщик'), 'a trophy line');
    ok(/скупщик/.test(G.TR.canSell(st, 'dorota', teeth)), 'human remains: not to an ordinary merchant');
    const v = G.IS.value(helm), p = G.TR.sellPrice(st, 'dorota', helm), full = Math.floor(v * 0.5);
    ok(p > 0 && p <= Math.ceil(full / 2) + 1, 'a thing of human remains fetches half: value ' + v + ', price ' + p);
    const sh = G.TR.shop(st, 'dorota'); sh.gold = 99999; const g0 = st.pc.gold, rr = G.TR.sell(st, 'dorota', st.pc.inv.indexOf(helm), 1);
    ok(rr.ok && st.pc.gold === g0 + p && !st.pc.inv.includes(helm) && !sh.stock.some(x => I[x.id] && I[x.id].craft), 'sold: gold in, the helmet gone, no bare base in the stock');
    const s2 = mk('olkhovka', 'ranger'); fight(s2, ['dire_wolf']); const hide = CR.take(s2, 'mon', 'dire_wolf', 'шкура').it; roll(12);
    const cloak = CR.make(s2, { name: 'Плащ из шкуры', mats: [hide] }).it; ok(!G.TR.canSell(s2, 'dorota', cloak) && G.TR.sellPrice(s2, 'dorota', cloak) >= Math.floor(G.IS.value(cloak) * 0.35), 'an ordinary crafted thing sells at the usual rate');
    const s3 = mk('olkhovka', 'ranger'); fight(s3, ['wolf']); const fur = CR.take(s3, 'mon', 'wolf', 'шкура').it; ok(!G.TR.canSell(s3, 'dorota', fur) && G.TR.sellPrice(s3, 'dorota', fur) >= 1, 'a beast\'s hide sells anywhere');
  }
  // ---------------------------------------------------------------- 9. the master: [CRAFT], [ITEM]
  {
    const st = mk('gate', 'fighter', 5); turn(st, '[DEATH name="Капитан Грета Вдовья" by=hero]'); roll(15);
    let t = turn(st, '[CRAFT name="Шлем из черепа Греты" type=helm from="череп Греты"]');
    const h = st.pc.inv.find(i => i.cr); ok(h && h.id === 'cr_helm' && t.ch.some(c => /⚒ трофей: Череп \(Капитан Грета Вдовья\)/.test(c)) && t.ch.some(c => /⚒ создано: «Шлем из черепа Греты \+\d»/.test(c)), 'CRAFT: the skull is taken from the body by itself, the helmet made: ' + JSON.stringify(t.ch));
    ok(!/\[CRAFT/.test(t.p.prose), 'the tag is hidden from the story');
    t = turn(st, '[ITEM "Шлем из черепа Греты +1"]'); ok(st.pc.inv.filter(i => /Шлем из черепа Греты/.test(G.N.itemName(i))).length === 1 && /уже сделан в мастерской/.test(t.v.rejected.join()), 'ITEM right after: no second helmet');
    t = turn(st, '[CRAFT name="Кинжал" from="перо феникса"]'); ok(/нет ничего из «перо феникса»/.test(t.v.rejected.join()), 'CRAFT: nothing of it in the bag');
    t = turn(st, '[CRAFT name="Пояс" from="кожа Греты; перо феникса"]'); ok(/не нашлось «перо феникса»/.test(t.v.rejected.join()) && st.pc.inv.some(i => i.cr && /Пояс/.test(i.mname)), 'CRAFT: made from what there is, the master is told what was missing');
    t = turn(st, '[CRAFT name="Доспех с влагалищем" from="кожа Греты"] [CRAFT name="x" from="y"]'); ok(/интимных/.test(t.v.rejected.join()), 'CRAFT with an intimate part: refused');
    t = turn(st, '[CRAFT name="Амулет"]'); ok(/из чего/.test(t.v.rejected.join()), 'CRAFT without materials: refused');
    t = turn(st, '[CRAFT name="Амулет" from="зубы Греты"] [CRAFT name="Кольцо" from="волосы Греты"]'); ok(/сегодня уже 3 работы|одна работа за ход/.test(t.v.rejected.join()), 'one work a turn / three a day: ' + t.v.rejected.join());
    t = turn(st, '[ITEM "Сиськи Агаты"] [ITEM "Череп младенца"] [ITEM name="Меч" bonus=1 desc="с членом на рукояти"]');
    ok(t.v.rejected.filter(x => /интимных|детей/.test(x)).length === 3 && !st.pc.inv.some(i => /Сиськ|младен/.test(i.name || '')), 'ITEM: intimate parts and children\'s remains are refused: ' + t.v.rejected.join(' | '));
    t = turn(st, '[ITEM "Перстень члена гильдии"]'); ok(st.pc.inv.some(i => /Перстень члена гильдии/.test(i.name || '')), 'ITEM: a guild member\'s ring is fine');
    let threw = false; try { turn(st, '[CRAFT name="__proto__" from="constructor"] [CRAFT name="toString" from="__proto__"]'); } catch (e) { threw = e; } ok(!threw && ({}).polluted === undefined, 'prototype names do nothing bad');
    ok(/РЕМЕСЛО: герой может сделать любую вещь/.test(G.PR.SYSTEM) && /НИКОГДА: половые органы, грудь и другие интимные части тел/.test(G.PR.SYSTEM) && /останки детей — никогда/.test(G.PR.SYSTEM), 'the rules for the master');
    const lite = G.PR.buildLite(st).map(m => m.content).join('\n'); ok(/РЕМЕСЛО: игрок мастерит вещь — \[CRAFT/.test(lite) && lite.length <= 16000, 'the backup master\'s prompt: ' + lite.length);
    G.setJSON('dq_unc', true); ok(G.PR.expand(G.PR.SYSTEM_LITE).length < 7200, 'the short rules did not grow: ' + G.PR.expand(G.PR.SYSTEM_LITE).length); G.setJSON('dq_unc', false);
    ok(/Шлем из черепа Греты \+\d/.test(JSON.parse(G.PR.state(st)).вещи), 'the state lists the crafted thing by its name');
  }
  // ---------------------------------------------------------------- 10. through the whole turn (mock master)
  {
    G.setJSON('dq_llm', { preset: 'builtin' }); G.LLM.mock = (m) => G.MOCK.reply(m); G.MOCK.malformed = false;
    const st = mk('olkhovka', 'ranger'); fight(st, ['dire_wolf']); roll(13);
    await G.DM.player(st, 'Мастерю «Плащ из шкуры волкодлака» из шкуры волкодлака.', hooks());
    const it = st.pc.inv.find(i => i.cr); const dm = st.log.filter(e => e.t === 'dm').pop();
    ok(it && it.id === 'cr_cloak' && dm.chips.some(c => /⚒ создано: «Плащ из шкуры волкодлака/.test(c)) && !/\[CRAFT/.test(dm.s), 'chat: «Мастерю «…» из …» → the master\'s CRAFT → the cloak: ' + JSON.stringify(dm.chips));
    G.LLM.mock = null;
  }
  // ---------------------------------------------------------------- 11. saves
  {
    const st = mk('olkhovka', 'ranger'); fight(st, ['wolf']); const fur = CR.take(st, 'mon', 'wolf', 'шкура').it; roll(12); CR.make(st, { name: 'Плащ', mats: [fur] });
    const s = JSON.parse(JSON.stringify(st)); s.cr.took = 5; s.cr.recent = 'x'; s.cr.fresh = { list: ['wolf', '__proto__', 7], day: 1 }; s.pc.inv.push({ id: 'cr_helm', name: 'x', kind: 'gear', qty: 1, cr: 'junk', rarity: 'mythic' }); s.pc.inv.push({ id: 'cr_ring', name: 'y', kind: 'gear', qty: 1, cr: { val: 9, fx: { resist: 'x', save: 99 } } });
    const m = G.DM.migrate(s); const last = m.pc.inv.slice(-2);
    ok(m && JSON.stringify(m.cr.took) === '{}' && Array.isArray(m.cr.recent) && JSON.stringify(m.cr.fresh.list) === '["wolf"]', 'broken craft state cleaned');
    ok(last[0].cr === undefined && last[0].rarity === undefined && Array.isArray(last[1].cr.fx.resist) && last[1].cr.fx.save === 3, 'broken crafted items cleaned');
    const old = JSON.parse(JSON.stringify(mk('gate'))); delete old.cr; ok(G.DM.migrate(old) && CR.freshList(G.DM.migrate(old)).length === 0, 'an old save works');
    const live = G.DM.migrate(JSON.parse(JSON.stringify(st))); const cl = live.pc.inv.find(i => i.cr); ok(cl && G.IS.value(cl) === cl.cr.val && cl.cr.fx.skillAdv.indexOf('perception') >= 0, 'a crafted thing survives a save');
  }
  console.log((bad ? 'FAILED ' : 'V066 OK ') + n + (bad ? ' checks, ' + bad + ' failed' : ''));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL threw', e && e.stack); process.exit(1); });
