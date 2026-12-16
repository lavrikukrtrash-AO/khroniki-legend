// a3y_typed (v0.5.2): combat is played by typing. Parses free-text commands into the existing combat engine calls.
G.C.stem = function (w) { w = String(w || '').toLowerCase().replace(/ё/g, 'е'); return w.length > 5 ? w.slice(0, w.length - 2) : w.length > 3 ? w.slice(0, w.length - 1) : w; };
G.C.words = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9]+/).filter(Boolean); };
// does the text mention this name (any word stem match, ignoring generic words)?
G.C.mentions = function (text, name, generic) {
  var tw = G.C.words(text).map(G.C.stem), nw = G.C.words(name).filter(function (w) { return w.length >= 3 && (!generic || generic.indexOf(w) < 0); }).map(G.C.stem);
  return nw.some(function (n) { return tw.some(function (t) { return t === n || (n.length >= 3 && t.indexOf(n) === 0) || (t.length >= 4 && n.indexOf(t) === 0); }); });
};
G.C.GENERIC = ['чумной', 'чумная', 'пепельный', 'доспех', 'маска', 'боевой', 'длинный', 'короткий', 'ручной', 'большое', 'зелье', 'лечения', 'круг'];
G.C.findTarget = function (st, text, dflt) {
  var cb = st.combat, al = G.C.alive(cb), best = null;
  al.forEach(function (e) { if (best === null && (G.C.mentions(text, e.name, G.C.GENERIC) || G.C.mentions(text, G.R.MONSTERS[e.key].name, G.C.GENERIC))) best = cb.enemies.indexOf(e); });
  if (best === null) { var o = String(text).toLowerCase().replace(/ё/g, 'е').match(/(?:^|\s)(перв|втор|трет|четверт)(?:ый|ой|ого|ому|ым|ом|ая|ую|ьего|ьему|ьим|ьей|ий|ья|ью|ье)(?=\s|$|[,.!?])/); if (o) { var k = { перв: 0, втор: 1, трет: 2, четверт: 3 }[o[1]]; if (cb.enemies[k] && al.indexOf(cb.enemies[k]) >= 0) best = k; } }
  if (best === null) { var m = String(text).match(/(?:цел[ьи]|номер|враг[а]?|№)\s*(\d)/i); if (m && cb.enemies[+m[1] - 1] && al.indexOf(cb.enemies[+m[1] - 1]) >= 0) best = +m[1] - 1; }
  if (best === null && typeof dflt === 'number' && cb.enemies[dflt] && al.indexOf(cb.enemies[dflt]) >= 0) best = dflt;
  if (best === null) best = cb.enemies.indexOf(al[0]);
  return best;
};
G.C.HELP = 'В бою пиши, что делаешь: «атакую мечом второго зомби», «кастую огненный шар», «пью зелье лечения», «прячусь», «уклоняюсь», «второе дыхание», «изгоняю нежить», «убеждаю их сдаться», «бегу», «конец хода».';
// returns { rolls: [...], acted: bool }
G.C.typed = function (st, text, dflt) {
  var c = st.pc, cb = st.combat, t = String(text || '').toLowerCase().replace(/ё/g, 'е'), rolls = [], tgt = G.C.findTarget(st, text, dflt);
  var say = function (s) { G.C.log(cb, 'sys', s); };
  if (G.C.playerDown(st)) return { rolls: G.C.deathTurn(st), acted: true };
  if (/(^|\s)(помощ|команды|что (я )?могу|\?)(\s|$|[?!.])/.test(t) && t.length < 30) { say(G.C.HELP); return { rolls: [], acted: false }; }
  if (/(конец хода|заканчива\S* ход|заверш\S* ход|пропуска\S* ход|жду|выжида)/.test(t)) { cb.actionUsed = true; cb.bonusUsed = true; say('Ты выжидаешь.'); return { rolls: [], acted: true }; }
  // bonus-action features first (they don't spend the action)
  if (/второе дыхание|перевести дух|собираюсь с силами/.test(t) && c.cls === 'fighter') { if (!c.res.secondWind) { say('Второе дыхание уже потрачено до отдыха.'); return { rolls: [], acted: false }; } if (cb.bonusUsed) { say('Бонусное действие в этом ходу уже потрачено.'); return { rolls: [], acted: false }; } return { rolls: G.C.feature(st, 'secondWind', tgt), acted: true }; }
  if (/всплеск действ/.test(t) && c.cls === 'fighter') { if (!c.res.actionSurge || !cb.actionUsed) { say(c.res.actionSurge ? 'Всплеск действий — после того, как потрачено действие.' : 'Всплеск действий недоступен.'); return { rolls: [], acted: false }; } return { rolls: G.C.feature(st, 'actionSurge', tgt), acted: true }; }
  if (/(пряч|спряч|скрыва|затаи|в тен)/.test(t) && c.cls === 'rogue') { if (cb.bonusUsed && c.lvl >= 2) { say('Бонусное действие в этом ходу уже потрачено.'); return { rolls: [], acted: false }; } if (cb.actionUsed && c.lvl < 2) { say('Действие в этом ходу уже потрачено.'); return { rolls: [], acted: false }; } rolls = G.C.feature(st, 'hide', tgt); if (c.lvl < 2) cb.actionUsed = true; return { rolls: rolls, acted: true }; }
  var needAction = function () { if (cb.actionUsed) { say('Действие в этом ходу уже потрачено. Напиши «конец хода».'); return false; } return true; };
  if (/(бегу|бежать|убега|сбега|отступа|удира|спасаюсь бегством|отхожу назад)/.test(t)) { if (!needAction()) return { rolls: [], acted: false }; return { rolls: G.C.flee(st), acted: true }; }
  if (/(уклоня|ухожу в (глухую )?оборону|защищаюсь|обороняюсь|уворачива)/.test(t)) { if (!needAction()) return { rolls: [], acted: false }; return { rolls: G.C.feature(st, 'dodge', tgt), acted: true }; }
  if (/(изгоня|изгнать|изгнание нежити|изгоню)/.test(t) && c.cls === 'cleric') { if (!c.res.channel) { say('Божественный канал недоступен.'); return { rolls: [], acted: false }; } if (!needAction()) return { rolls: [], acted: false }; return { rolls: G.C.feature(st, 'turnUndead', tgt), acted: true }; }
  // items
  var items = c.inv.map(function (it, i) { return { it: it, i: i, d: G.R.ITEMS[it.id] }; }).filter(function (x) { return x.d && (x.d.kind === 'potion' || x.d.kind === 'throw'); });
  var useVerb = /(пью|выпить|выпью|выпива|использу|применя|бросаю|швыря|кидаю|метну|метнуть|достаю)/.test(t);
  var found = items.filter(function (x) { return G.C.mentions(text, G.N.itemName(x.it), G.C.GENERIC) || G.C.mentions(text, x.d.name, G.C.GENERIC); })[0];
  if (!found && useVerb && /(зель|склянк|флакон|настой|противояд)/.test(t)) found = items.filter(function (x) { return x.d.kind === 'potion' && (!/противояд/.test(t) || x.it.id === 'antitoxin'); })[0] || items.filter(function (x) { return x.d.kind === 'potion'; })[0];
  if (!found && useVerb && /(алхимическ|огонь в склянке|кислот)/.test(t)) found = items.filter(function (x) { return x.d.kind === 'throw'; })[0];
  if (found && (useVerb || found.d.kind === 'throw')) { if (!needAction()) return { rolls: [], acted: false }; return { rolls: G.C.useItem(st, found.i, tgt), acted: true }; }
  // spells: by name, longest name first
  var known = c.cantrips.concat(c.spells).filter(function (s, i, a) { return a.indexOf(s) === i && G.R.SPELLS[s]; }).sort(function (a, b) { return G.R.SPELLS[b].name.length - G.R.SPELLS[a].name.length; });
  var spell = known.filter(function (s) { var nm = G.R.SPELLS[s].name.toLowerCase().replace(/ё/g, 'е'); return t.indexOf(nm) >= 0 || G.C.mentions(text, nm, ['круг']); })[0];
  if (!spell && /(кастую|колдую|читаю заклинание|произношу|заклинани|накладываю|призываю)/.test(t)) {
    var atkSp = known.filter(function (s) { var sp = G.R.SPELLS[s]; return (sp.t === 'attack' || sp.t === 'save' || sp.t === 'auto') && G.C.canCast(c, s); })[0];
    spell = atkSp;
    if (!spell) { say('Какое заклинание? Ты знаешь: ' + known.map(function (s) { return G.R.SPELLS[s].name; }).join(', ') + '.'); return { rolls: [], acted: false }; }
  }
  if (spell) {
    if (!G.C.canCast(c, spell)) { say(G.R.SPELLS[spell].name + ': сейчас не получится (нет ячейки или действие потрачено).'); return { rolls: [], acted: false }; }
    return { rolls: G.C.cast(st, spell, tgt), acted: true };
  }
  // talk
  if (/(убежда|уговор|уговарив|переговор|запугива|угрожа|пугаю|обманыва|вру|блефую|предлагаю сдаться|сдавайтесь|предлагаю мир|кричу им|говорю им)/.test(t)) { if (!needAction()) return { rolls: [], acted: false }; var sk = /(запугива|угрожа|пугаю)/.test(t) ? 'intimidation' : /(обманыва|вру|блефую)/.test(t) ? 'deception' : 'persuasion'; return { rolls: G.C.talk(st, sk), acted: true }; }
  // attack (default when a weapon is named or an attack verb is used; also bare target names)
  var ws = G.E.weapons(c), wIdx = 0, named = -1;
  ws.forEach(function (w, i) { if (named < 0 && G.C.mentions(text, G.E.weaponStats(c, w).name, G.C.GENERIC)) named = i; });
  if (named < 0) { if (/лук|стрел|арбалет|болт/.test(t)) ws.forEach(function (w, i) { if (named < 0 && /лук|арбалет/.test(G.E.weaponStats(c, w).name.toLowerCase())) named = i; }); }
  if (named >= 0) wIdx = named;
  var attackVerb = /(атак|бью|удар|руба|рубл|колю|кольн|пронза|стреля|выстрел|режу|полосн|замахива|наношу|всажива|вонза|добива|пинаю|кидаюсь|напада|бросаюсь|крушу|рубан|сечь|секу)/.test(t);
  var targetNamed = G.C.alive(cb).some(function (e) { return G.C.mentions(text, e.name, G.C.GENERIC); });
  if (attackVerb || named >= 0 || targetNamed) {
    if (cb.actionUsed && !(cb.attacksLeft > 0)) { say('Действие в этом ходу уже потрачено. Напиши «конец хода».'); return { rolls: [], acted: false }; }
    return { rolls: G.C.attack(st, tgt, wIdx), acted: true };
  }
  say('Не понял боевую команду. ' + G.C.HELP); return { rolls: [], acted: false };
};
