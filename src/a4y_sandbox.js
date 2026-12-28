// a4y_sandbox (v0.5): the plague plot becomes an optional line (v0.6.2d: one of the seven «Хроники» lines); the wider realm (capital, frontier), sandbox endings, ambition-driven context.
G.W.regions.capital = { name: 'Аурель, столица Вельмарки', kind: 'cathedral', desc: 'Столица в двух днях пути на запад: белые стены, Тронный зал Казимиров, рынок, где продают всё — от пряностей до голосов в Совете. Война сюда не дошла, но страх уже здесь: двор делит власть над стареющим королём, а в гостиных шепчутся о пропавшем принце.', sights: ['Тронный зал', 'Совет баронов', 'Монетный двор', 'казармы Гвардии Короны', 'Нижний рынок и гильдейские дома'], encounters: ['royal_guard', 'guard', 'assassin', 'court_mage', 'thug'], links: ['upper', 'frontier'], npcs: ['kazimir', 'irena'] };
G.W.regions.frontier = { name: 'Пограничье (Пустошь Двух Знамён)', kind: 'barrow', desc: 'Выжженные войной земли между Вельмаркой и соседями: брошенные остроги, банды дезертиров, ничьи сёла, которые платят дань тому, у кого больше копий. Здесь власть берут, а не наследуют.', sights: ['острог Чёрного Богдана', 'брошенная крепость Сторожа', 'ничьи сёла', 'старый тракт'], encounters: ['bandit', 'captain', 'veteran', 'dire_wolf', 'warlord', 'troll'], links: ['olkhovka', 'capital'], npcs: ['bogdan'] };
G.W.ALIAS = { aurel: 'capital', aurel_capital: 'capital', throne: 'capital', palace: 'capital', stolica: 'capital', 'столица': 'capital', 'аурель': 'capital', borderlands: 'frontier', border: 'frontier', wastes: 'frontier', 'пограничье': 'frontier' };
// v0.6.4: tables looked up by ids the model writes have no prototype, so «constructor», «__proto__» or «toString» are never found as a
// region, alias, person, faction, item, monster or spell (the tag fuzzer found «[SCENE constructor]» crashing the world slice)
[G.W.regions, G.W.ALIAS, G.W.npcs, G.W.factions, G.R.ITEMS, G.R.MONSTERS, G.R.SPELLS].forEach(function (o) { if (o && Object.getPrototypeOf(o)) Object.setPrototypeOf(o, null); });
G.W.regions.upper.links.push('capital'); G.W.regions.olkhovka.links.push('frontier');
G.W.npcs.kazimir = { name: 'Король Казимир IV', role: 'король Вельмарки, старый и больной', voice: 'Тихий, усталый, говорит медленно и метко; любит проверять людей вопросом, на который нет правильного ответа.', wants: 'передать трон так, чтобы страна не утонула в крови', secret: 'Наследника нет: принц Ярослав пропал на охоте в Кривом бору полгода назад, двор объявил его больным, а король знает, что сын не вернётся.', age: 67 };
G.W.npcs.irena = { name: 'Канцлер Ирена Валь', role: 'канцлер, фактически правит двором', voice: 'Холодная вежливость, безупречные манеры, ни одного лишнего слова; угрожает улыбкой.', wants: 'власти — для себя или для того, кто будет ей полезен', secret: 'Готовит переворот вместе с бароном Сторожем и ищет «лицо» для народа.', age: 41 };
G.W.npcs.bogdan = { name: 'Атаман Богдан Чёрный', role: 'вожак крупнейшей банды Пограничья', voice: 'Громкий, весёлый, жестокий; называет всех «браток»; уважает только силу и долю в добыче.', wants: 'стать настоящим князем, а не бандитом', secret: 'Под его началом три сотни сабель — и он продаст их тому, кто даст ему титул.', age: 45 };
['kazimir', 'irena', 'bogdan'].forEach(function (k) { G.W.ages[k] = G.W.npcs[k].age; G.W.npcs[k].adult = true; });
G.W.clock.beats[8] = 'Вельград пал: карантин рухнул, Ансельм жжёт кварталы, власть в городе валяется в грязи — бери кто хочет. Хворь ползёт к столице. Игра продолжается.';
// ---- sandbox endings: they emerge from what the hero built; the engine checks the state
G.W.endings.king = { name: 'Король Вельмарки', desc: 'Корона на твоей голове и страна у твоих ног. Летописцы ещё спорят, каким королём ты будешь, но имя твоё уже высечено над Тронным залом.', sandbox: true };
G.W.endings.tyrant = { name: 'Железный трон', desc: 'Ты правишь страхом. Виселицы вдоль трактов, шёпот вместо разговоров, порядок, от которого стынет кровь. Вельмарка покорна — пока.', sandbox: true };
G.W.endings.emperor = { name: 'Император', desc: 'Вельмарка стала лишь первой провинцией. Под твоими знамёнами — земли, о которых ты не слышал, когда стоял в грязи у Ворот Скорби.', sandbox: true };
G.W.endings.prophet = { name: 'Пророк', desc: 'Твоё имя поют в подвалах и на площадях. Секта стала верой, вера — силой, а ты — тем, ради кого умирают и убивают.', sandbox: true };
G.W.endings.shadow = { name: 'Теневой князь', desc: 'Короли сменяются, а ты остаёшься: у тебя долги каждого барона, ключи от каждой казны и люди в каждом переулке.', sandbox: true };
G.W.endings.demigod = { name: 'Полубог', desc: 'Смертная оболочка сгорела в собственном свете. Тебе молятся, и ты слышишь каждую молитву — даже те, что лучше бы не слышать.', sandbox: true };
G.W.endings.deity = { name: 'Новый бог', desc: 'Скованное Солнце померкло, а на его месте — ты. Храмы перестраивают под твой знак, и мёртвые спят или встают — по твоей воле.', sandbox: true };
G.W.endings.legend = { name: 'Легенда', desc: 'Ты ушёл туда, куда уходят герои баллад. Кто-то говорит, что видел тебя на западном тракте, кто-то — что ты и не жил вовсе.', sandbox: true };
G.W.endingNeed = function (st, e) {
  var p = st.power || G.PW.make(), d = st.div || G.DV.make(), c = st.pc, miss = [];
  if (e === 'king') { if (p.rank < 4) miss.push('титул ранга 4 (король)'); if (G.AL.evil(c.al)) miss.push('не злое мировоззрение (для злого — tyrant)'); }
  else if (e === 'tyrant') { if (p.rank < 4) miss.push('титул ранга 4'); if (!G.AL.evil(c.al) && p.influence < 90) miss.push('злое мировоззрение или правление страхом при влиянии 90'); }
  else if (e === 'emperor') { if (p.rank < 5) miss.push('титул ранга 5'); }
  else if (e === 'prophet') { if (!p.org || ['cult', 'church'].indexOf(p.org.kind) < 0) miss.push('свой культ или церковь'); if (p.followers < 200 && d.worshippers < 200) miss.push('200 последователей'); }
  else if (e === 'shadow') { if (!p.org || ['guild', 'gang', 'trade'].indexOf(p.org.kind) < 0) miss.push('своя гильдия, банда или торговый дом'); if (p.treasury < 5000) miss.push('казна 5000'); if (p.followers < 100) miss.push('100 людей'); }
  else if (e === 'demigod') { if (d.rank < 1) miss.push('божественный ранг 1'); }
  else if (e === 'deity') { if (d.rank < 3) miss.push('божественный ранг 3'); }
  else if (e === 'legend') { if (c.lvl < 11) miss.push('уровень 11'); }
  return miss;
};
// ---- extra context for the master: ambition, alignment reactions, holdings, divine track
G.W._slice0 = G.W.slice;
G.W.slice = function (st) {
  var s = G.W._slice0(st);
  var out = [s], c = st.pc, p = st.power || G.PW.make(), d = st.div || G.DV.make();
  out.push('ЦЕЛЬ ИГРОКА: ' + (st.ambition ? '«' + st.ambition + '» — веди сцены, слухи и варианты действий к ней.' : 'не заявлена — мир открыт: семь легенд «Хроник» (ни одна не главная), власть, деньги, вера, месть. Не тяни героя ни к одной из них; пусть выбирает сам.'));
  out.push('МИРОВОЗЗРЕНИЕ ГЕРОЯ: ' + G.AL.name(c.al) + ' (закон/хаос ' + G.sgn(c.al.lc) + ', добро/зло ' + G.sgn(c.al.ge) + '; выбрано: ' + G.AL.LIST[c.al.start] + '). Отношение фракций: ' + Object.keys(G.W.factions).map(function (f) { return G.W.factions[f].name + ' — ' + G.AL.reaction(st, f); }).join('; ') + '.' + (c.oath ? ' Клятва «' + c.oath.name + '»: ' + (G.AL.oathKept(c) ? 'держится' : 'нарушена') + '.' : '') + (c.cls === 'cleric' && !G.AL.faithOk(c) ? ' Вера жреца пошатнулась: божество молчит (нет Божественного канала).' : ''));
  var pw = [];
  if (G.PW.ctx) out.push(G.PW.ctx(st)); // v0.9.7: one standing — titles, the court, a led sect, bowed factions
  else if (p.titles.length) pw.push('титулы: ' + p.titles.map(function (t) { return t.name || t; }).join(', ') + ' (ранг ' + p.rank + ' — ' + G.PW.RANK[p.rank] + ')');
  if (!G.PW.ctx) { if (p.territory.length) pw.push('земли: ' + p.territory.join(', '));
  if (p.org) pw.push(G.PW.ORG[p.org.kind] + ' «' + p.org.name + '»');
  pw.push('сторонники ' + p.followers + ', казна ' + p.treasury + ', влияние ' + p.influence + '/100');
  out.push('ВЛАСТЬ И ВЛАДЕНИЯ: ' + pw.join('; ') + '. Следующий ранг титула требует: ' + (p.rank < 5 ? (G.PW.need(st, p.rank + 1).join(', ') || 'всё есть') : '—') + '.'); }
  if (c.lvl >= 17 || d.rank || d.worshippers) out.push('БОЖЕСТВЕННЫЙ ПУТЬ: ' + G.DV.RANKS[d.rank] + (d.name ? ' «' + d.name + '»' : '') + ', верующих ' + d.worshippers + (d.domains.length ? ', домены: ' + d.domains.join(', ') : '') + ', эпических даров ' + (c.epic || []).length + '. До следующего ранга: ' + (d.rank < 4 ? (G.DV.need(st, d.rank + 1).join(', ') || 'всё есть — можно [ASCEND]') : '—') + '.');
  return out.join('\n');
};
