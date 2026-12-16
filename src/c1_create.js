// c1_create: character creation wizard
G.CR = { d: null };
G.CR.NAMES = { human: ['Ратмир', 'Беляна', 'Ждан', 'Ольга', 'Игнат'], elf: ['Аэлирен', 'Сильваэ', 'Тэранис'], dwarf: ['Борвин', 'Гримда', 'Торгар'], halfling: ['Мирко', 'Флёна', 'Тобиас'], halforc: ['Грош', 'Ургаша', 'Дран'], tiefling: ['Мора', 'Каин', 'Скорбь'] };
G.CR.start = function () { G.CR.d = { step: 0, race: null, cls: null, method: 'roll', rolls: null, base: null, bg: null, align: 'nn', gender: null, look: null, skills: [], name: '' }; G.CR.render(); };
G.CR.steps = ['Народ', 'Класс', 'Характеристики', 'Предыстория', 'Мировоззрение', 'Навыки', 'Пол и внешность', 'Имя'];
G.CR.LAST = G.CR.steps.length - 1;
G.CR.render = function () {
  var d = G.CR.d, R = G.R, body = '', can = false;
  if (d.step === 0) { body = Object.keys(R.RACES).map(function (k) { var r = R.RACES[k]; return '<div class="card' + (d.race === k ? ' sel' : '') + '" data-race="' + k + '"><h3>' + r.name + '</h3><div class="muted" style="font-size:.85em">' + Object.keys(r.bonus).map(function (a) { return R.ABIL_SHORT[a] + ' +' + r.bonus[a]; }).join(', ') + ' · скорость ' + r.speed + '</div><p style="margin:6px 0">' + esc(r.blurb) + '</p><div style="font-size:.85em">' + r.traits.map(esc).join(' · ') + '</div></div>'; }).join(''); can = !!d.race; }
  if (d.step === 1) { body = Object.keys(R.CLASSES).map(function (k) { var c = R.CLASSES[k]; return '<div class="card' + (d.cls === k ? ' sel' : '') + '" data-cls="' + k + '"><h3>' + c.name + '</h3><div class="muted" style="font-size:.85em">Кость хитов к' + c.hd + ' · спасброски ' + c.saves.map(function (a) { return R.ABIL_SHORT[a]; }).join(', ') + (c.caster ? ' · заклинатель' : '') + '</div><p style="margin:6px 0">' + esc(c.blurb) + '</p><div style="font-size:.85em">' + c.feats[1].map(esc).join(' · ') + '</div></div>'; }).join(''); can = !!d.cls; }
  if (d.step === 2) {
    if (!d.base) G.CR.reroll(d.method === 'roll');
    var rb = G.CR.rd().bonus || {};
    var rowsA = R.ABIL.map(function (a) { var b = d.base[a], f = b + (rb[a] || 0); return '<tr data-ab="' + a + '" class="' + (d.swap === a ? 'sel' : '') + '"><td>' + R.ABIL_RU[a] + '</td><td style="text-align:center">' + (d.method === 'buy' ? '<button class="btn small" data-m="' + a + '">−</button>' : '') + '<b>' + b + '</b>' + (d.method === 'buy' ? '<button class="btn small" data-p="' + a + '">+</button>' : '') + '</td><td style="text-align:center">' + (rb[a] ? '+' + rb[a] : '') + '</td><td style="text-align:right"><b>' + f + '</b> (' + G.sgn(G.mod(f)) + ')</td></tr>'; }).join('');
    var cost = G.E.pointBuyCost(d.base);
    body = '<div class="row"><button class="btn small' + (d.method === 'roll' ? ' red' : '') + '" id="mRoll">4к6 (броски)</button><button class="btn small' + (d.method === 'buy' ? ' red' : '') + '" id="mBuy">Покупка очков</button><button class="btn small' + (d.method === 'std' ? ' red' : '') + '" id="mStd">Стандартный набор</button></div>' +
      (d.method === 'std' ? '<p class="muted" style="font-size:.88em">Стандартный набор 15, 14, 13, 12, 10, 8 расставлен под класс. Нажми на две строки, чтобы поменять их местами.</p>' : d.method === 'roll' ? '<p class="muted" style="font-size:.88em">Брошено 4к6, отброшена меньшая кость: ' + d.rolls.map(function (r) { return '<span class="chip">' + r.dice.join('·') + ' → <b>' + r.total + '</b></span>'; }).join('') + '<br>Значения расставлены под класс. Нажми на две строки, чтобы поменять их местами.</p><button class="btn small" id="reroll">🎲 Перебросить</button>' : '<p>Очки: <b>' + (27 - cost) + '</b> из 27 (значения 8–15).</p>') +
      '<table class="st"><tr class="muted"><td></td><td style="text-align:center">база</td><td style="text-align:center">народ</td><td style="text-align:right">итог</td></tr>' + rowsA + '</table>';
    can = d.method !== 'buy' || cost <= 27;
  }
  if (d.step === 3) { body = Object.keys(R.BACKGROUNDS).map(function (k) { var b = R.BACKGROUNDS[k]; return '<div class="card' + (d.bg === k ? ' sel' : '') + '" data-bg="' + k + '"><h3>' + b.name + '</h3><div class="muted" style="font-size:.85em">Навыки: ' + b.skills.map(function (s) { return R.SKILLS[s][0]; }).join(', ') + ' · ' + b.gold + ' зол. · ' + b.gear.map(function (g) { return R.ITEMS[g].name; }).join(', ') + '</div><p style="margin:6px 0;font-size:.9em">' + esc(b.feature) + '</p></div>'; }).join(''); can = !!d.bg; }
  if (d.step === 4) { body = '<p class="muted" style="font-size:.88em">Мировоззрение — не клетка: поступки будут сдвигать его по двум осям (закон↔хаос, добро↔зло), а мир — реагировать.</p>' + Object.keys(G.AL.LIST).map(function (k) { return '<div class="card' + (d.align === k ? ' sel' : '') + '" data-al="' + k + '"><h3>' + G.AL.LIST[k] + '</h3><div class="muted" style="font-size:.85em">' + esc(G.AL.BLURB[k] || '') + '</div></div>'; }).join(''); can = !!d.align; }
  if (d.step === 5) {
    var cls = R.CLASSES[d.cls], fixed = (G.CR.rd().skills || []).concat(R.BACKGROUNDS[d.bg].skills), n = cls.skillN + (G.CR.rd().extraSkill || 0);
    var list = (G.CR.rd().extraSkill || 0) > 0 ? cls.skillList.concat(Object.keys(R.SKILLS).filter(function (s) { return cls.skillList.indexOf(s) < 0; })) : cls.skillList;
    d.skills = d.skills.filter(function (s) { return fixed.indexOf(s) < 0; });
    body = '<p>Выбери навыков: <b>' + (n - d.skills.length) + '</b> из ' + n + '. Уже есть от народа и предыстории: ' + fixed.map(function (s) { return '<span class="chip good">' + R.SKILLS[s][0] + '</span>'; }).join('') + (cls.expertise ? '<br><span class="muted" style="font-size:.85em">Плут: первые два выбранных навыка получат компетентность (двойной бонус).</span>' : '') + '</p><div class="grid2">' +
      list.filter(function (s) { return fixed.indexOf(s) < 0; }).map(function (s) { var on = d.skills.indexOf(s) >= 0; return '<button class="btn small' + (on ? ' red' : '') + '" data-sk="' + s + '" style="width:100%">' + R.SKILLS[s][0] + ' <span class="muted">' + R.ABIL_SHORT[R.SKILLS[s][1]] + '</span></button>'; }).join('') + '</div>';
    can = d.skills.length === n;
  }
  if (d.step === 6) { if (!d.look) d.look = G.AP.norm(null, d.gender); body = '<div id="lkBox">' + G.LK.html({ gender: d.gender, look: d.look, cls: d.cls, race: d.race }) + '</div>'; can = !!d.gender; }
  if (d.step === 7) {
    if (!d.name) d.name = G.pick(G.rng, G.CR.NAMES[d.race]);
    var pc = G.CR.build(); var s = G.E.summary(pc);
    body = '<label>Имя героя</label><input type="text" id="nm" maxlength="24" value="' + esc(d.name) + '"><button class="btn small ghost" id="rn">Случайное имя</button><div class="card"><h3>' + esc(s.race) + ' · ' + esc(G.GN.cls(pc)) + ' · ' + esc(G.GN.LIST[G.GN.of(pc)]) + '</h3><p style="font-size:.88em"><b>Внешность:</b> ' + esc(G.AP.describe(pc)) + '</p><p>♥ ' + s.hp + ' · КД ' + s.ac + ' · ' + s.gold + ' зол.</p><p style="font-size:.88em">' + esc(s.abil) + '</p><p style="font-size:.88em"><b>Навыки:</b> ' + esc(s.skills) + '</p><p style="font-size:.88em"><b>Снаряжение:</b> ' + esc(s.inv) + '</p>' + (s.spells ? '<p style="font-size:.88em"><b>Заклинания:</b> ' + esc(s.spells) + '</p>' : '') + '</div>';
    can = true;
  }
  G.UI.app().innerHTML = '<div class="screen"><div class="mhead"><button class="ibtn" id="back">‹</button><h2>' + G.CR.steps[d.step] + ' <span class="muted" style="font-size:.6em">' + (d.step + 1) + '/' + G.CR.steps.length + '</span></h2></div><div class="scroll pad">' + body + '</div><div id="bottom"><button class="btn red" id="next"' + (can ? '' : ' disabled') + '>' + (d.step === G.CR.LAST ? 'Начать историю' : 'Далее') + '</button></div></div>';
  var app = G.UI.app();
  $('#back').onclick = function () { if (d.step === 0) G.UI.title(); else { d.step--; G.CR.render(); } };
  $('#next').onclick = function () { if (d.step === G.CR.LAST) { d.name = ($('#nm').value || d.name).trim().slice(0, 24) || d.name; G.CR.finish(); } else { d.step++; G.CR.render(); } };
  app.querySelectorAll('[data-race]').forEach(function (e) { e.onclick = function () { d.race = e.dataset.race; d.name = ''; G.CR.render(); }; });
  app.querySelectorAll('[data-cls]').forEach(function (e) { e.onclick = function () { if (d.cls !== e.dataset.cls) { d.cls = e.dataset.cls; d.base = null; d.skills = []; } G.CR.render(); }; });
  app.querySelectorAll('[data-al]').forEach(function (e) { e.onclick = function () { d.align = e.dataset.al; G.CR.render(); }; });
  app.querySelectorAll('[data-bg]').forEach(function (e) { e.onclick = function () { d.bg = e.dataset.bg; G.CR.render(); }; });
  app.querySelectorAll('[data-sk]').forEach(function (e) { e.onclick = function () { var s = e.dataset.sk, i = d.skills.indexOf(s); var n = R.CLASSES[d.cls].skillN + (G.CR.rd().extraSkill || 0); if (i >= 0) d.skills.splice(i, 1); else if (d.skills.length < n) d.skills.push(s); G.CR.render(); }; });
  if ($('#mRoll')) { $('#mRoll').onclick = function () { d.method = 'roll'; G.CR.reroll(true); G.CR.render(); }; $('#mBuy').onclick = function () { d.method = 'buy'; G.CR.reroll(false); G.CR.render(); }; }
  if ($('#reroll')) $('#reroll').onclick = function () { G.CR.reroll(true); G.CR.render(); if (G.AUD) G.AUD.dice(); };
  app.querySelectorAll('[data-p]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); var a = e.dataset.p; if (d.base[a] < 15) { d.base[a]++; if (G.E.pointBuyCost(d.base) > 27) d.base[a]--; } G.CR.render(); }; });
  app.querySelectorAll('[data-m]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); var a = e.dataset.m; if (d.base[a] > 8) d.base[a]--; G.CR.render(); }; });
  if (d.method !== 'buy') app.querySelectorAll('[data-ab]').forEach(function (e) { e.onclick = function () { var a = e.dataset.ab; if (!d.swap) d.swap = a; else { var t = d.base[a]; d.base[a] = d.base[d.swap]; d.base[d.swap] = t; d.swap = null; } G.CR.render(); }; });
  if (d.step === 6 && $('#lkBox')) G.LK.bind($('#lkBox'), d, function () { G.CR.render(); });
  if ($('#rn')) $('#rn').onclick = function () { d.name = G.pick(G.rng, G.CR.NAMES[d.race]); G.CR.render(); };
};
G.CR.reroll = function (roll) { var d = G.CR.d; if (roll) { d.rolls = []; for (var i = 0; i < 6; i++) d.rolls.push(G.E.roll4d6()); d.base = G.E.suggestArray(d.cls, d.rolls.map(function (r) { return r.total; })); } else d.base = G.E.suggestArray(d.cls, [15, 14, 13, 12, 10, 8]); d.swap = null; };
G.CR.build = function () { var d = G.CR.d; return G.E.newChar({ name: d.name, race: d.race, cls: d.cls, bg: d.bg, align: d.align, gender: d.gender || 'm', look: d.look, base: d.base, skills: d.skills, expertise: d.skills.slice(0, 2) }); };
G.CR.finish = function () { var pc = G.CR.build(); G.UI.st = G.DM.newState(pc, Date.now() & 0xffff); G.DM.autosave(G.UI.st); G.UI.gate(function () { G.UI.game(); }); };
