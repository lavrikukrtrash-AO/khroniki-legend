// a2y_skills: v0.5.5 skill progression (practice, improvements, skill points, ASI/feats, tutors). The engine is the source of truth.
G.SK = {};
G.SK.clock = (Date.now() % 1000000) | 0; // bumped once per player turn / combat, so one skill earns practice at most once per turn
G.SK.manual = false;                      // true in the app: ASI and skill points wait for the player's choice (node tests keep the old auto-ASI)
G.SK.THRESH = { prof: 12, exp: 30 };      // practice points needed: untrained -> proficient, proficient -> expertise
G.SK.EXP_TOTAL_CAP = function (lvl) { return 4 + Math.floor(lvl / 2); };
G.SK.caps = function (lvl) { return { prof: 1 + Math.floor(lvl / 4), exp: Math.floor(lvl / 5) }; }; // improvements earned by practice alone
G.SK.PT_LEVELS = [3, 6, 9, 12, 15, 18];                                                                  // levels that grant one skill point

G.SK.DESC = {
  athletics: 'Сила тела в деле: лазание, прыжки, плавание, борьба, выбить дверь, удержать врага. Проверка Силы.',
  acrobatics: 'Ловкость и равновесие: кувырок, удержаться на скользком карнизе, вывернуться из захвата, пройти по бревну. Проверка Ловкости.',
  sleight: 'Ловкие пальцы: срезать кошель, подбросить улику, вскрыть замок, спрятать вещь на себе. Проверка Ловкости.',
  stealth: 'Не быть замеченным: красться, прятаться в тени, пройти мимо стражи. Кольчуга и тяжёлые доспехи мешают. Проверка Ловкости.',
  arcana: 'Знание о магии, заклинаниях, печатях, чудовищах от магии и других мирах. Проверка Интеллекта.',
  history: 'Знание прошлого: королевства, войны, династии, легенды, старые клятвы. Проверка Интеллекта.',
  investigation: 'Внимательный разбор улик: найти потайной механизм, понять, как умер человек, сопоставить показания. Проверка Интеллекта.',
  nature: 'Знание о зверях, травах, погоде, болотах и лесах; отличить съедобное от ядовитого. Проверка Интеллекта.',
  religion: 'Знание обрядов, богов, святынь, нечисти и культов; узнать символ и службу. Проверка Интеллекта.',
  animal: 'Успокоить лошадь, приручить собаку, не дать зверю испугаться и броситься. Проверка Мудрости.',
  insight: 'Чутьё на ложь и намерения: понять, врёт ли собеседник, что он скрывает и чего боится. Проверка Мудрости.',
  medicine: 'Остановить кровь, определить болезнь, стабилизировать умирающего, распознать яд и хворь. Проверка Мудрости.',
  perception: 'Заметить то, что скрыто: шорох, ловушку, засаду, запах дыма, спрятавшегося человека. Проверка Мудрости.',
  survival: 'Идти по следам, найти воду и ночлег, не заблудиться, пережить в дороге и на болоте. Проверка Мудрости.',
  deception: 'Убедительно лгать: подделать личность, блефовать, отвести подозрение, играть роль. Проверка Харизмы.',
  intimidation: 'Заставить бояться: угроза, давление, жёсткий взгляд, демонстрация силы. Проверка Харизмы.',
  performance: 'Сцена и публика: музыка, песня, рассказ, танец, ораторская речь. Проверка Харизмы.',
  persuasion: 'Добрая воля и доводы: договориться, уговорить, торговаться, склонить на свою сторону. Проверка Харизмы.'
};
G.SK.FEATS = {
  tough: { name: 'Крепыш', desc: '+2 хита за каждый уровень (сейчас и дальше). Выживаешь там, где другие падают.', hp: 2 },
  sharpshooter: { name: 'Меткий стрелок', desc: 'Дальнобойное оружие: +1 к попаданию и +1 к урону. Стрела идёт туда, куда смотришь.' },
  duelist: { name: 'Дуэлянт', desc: 'Одноручное оружие ближнего боя: +2 к урону. Победа в бою — это точность, а не размах.' },
  guardian: { name: 'Страж', desc: '+1 к КД, пока на тебе надет доспех. Привычка стоять там, где бьют.' },
  hardy: { name: 'Закалённый', desc: '+1 Телосложение; преимущество на спасброски от яда и болезни. Хворь — не твой хозяин.', abil: { con: 1 } },
  willful: { name: 'Стойкая воля', desc: '+1 Мудрость; преимущество на спасброски от страха и очарования. Тебя трудно сломать словом.', abil: { wis: 1 } },
  gifted: { name: 'Одарённый заклинатель', desc: '+1 к СЛ заклинаний и к атаке заклинаниями. Только для заклинателей.', caster: true },
  skilled: { name: 'Мастер на все руки', desc: 'Три очка навыков: новые владения или мастерство в уже изученных.', pts: 3 },
  scholar: { name: 'Эрудит', desc: '+1 Интеллект и одно очко навыка. Книги окупаются.', abil: { int: 1 }, pts: 1 },
  nimble: { name: 'Проворный', desc: '+1 Ловкость; +1 к КД, пока ты без доспеха. Лёгкий шаг бережёт лучше железа.', abil: { dex: 1 } }
};
G.SK.make = function () { return { prac: {}, last: {}, gotProf: 0, gotExp: 0, pend: { asi: 0, pts: 0 }, feats: [], taught: {}, news: [], asked: '' }; };
G.SK.ensure = function (c) {
  if (!c) return null; var s = c.sk;
  if (!s || typeof s !== 'object') s = c.sk = G.SK.make();
  if (!s.prac || typeof s.prac !== 'object') s.prac = {}; if (!s.last || typeof s.last !== 'object') s.last = {};
  if (!s.pend || typeof s.pend !== 'object') s.pend = { asi: 0, pts: 0 }; s.pend.asi = Math.max(0, s.pend.asi | 0); s.pend.pts = Math.max(0, s.pend.pts | 0);
  if (!Array.isArray(s.feats)) s.feats = []; if (!s.taught || typeof s.taught !== 'object') s.taught = {}; if (!Array.isArray(s.news)) s.news = [];
  s.gotProf = Math.max(0, s.gotProf | 0); s.gotExp = Math.max(0, s.gotExp | 0); if (typeof s.asked !== 'string') s.asked = '';
  s.feats = s.feats.filter(function (f) { return G.SK.FEATS[f]; });
  if (!Array.isArray(c.skills)) c.skills = []; if (!Array.isArray(c.expertise)) c.expertise = [];
  Object.keys(s.prac).forEach(function (k) { if (!G.R.SKILLS[k]) delete s.prac[k]; else s.prac[k] = Math.max(0, s.prac[k] | 0); });
  return s;
};
G.SK.has = function (c, id) { return !!(c && c.sk && c.sk.feats && c.sk.feats.indexOf(id) >= 0); };
G.SK.state = function (c, s) { return c.skills.indexOf(s) < 0 ? 'none' : (c.expertise.indexOf(s) >= 0 ? 'exp' : 'prof'); };
G.SK.need = function (c, s) { var st = G.SK.state(c, s); return st === 'none' ? G.SK.THRESH.prof : st === 'prof' ? G.SK.THRESH.exp : 0; };
// practice points for one check: trivial checks teach nothing, a hard success teaches more, a hard failure still teaches a little
G.SK.points = function (res) {
  if (!res || !res.dc || res.dc < 10) return 0;
  if (res.success) return (res.dc >= 15 || res.nat20 ? 2 : 1);
  return (res.dc >= 13 && !res.nat1 ? 1 : 0);
};
G.SK.practice = function (c, skill, res) {
  var s = G.SK.ensure(c); if (!s || !G.R.SKILLS[skill] || c.dead) return 0;
  var p = G.SK.points(res), need = G.SK.need(c, skill); if (!p || !need) return 0;
  if (s.last[skill] === G.SK.clock) return 0; s.last[skill] = G.SK.clock;
  s.prac[skill] = Math.min(need, (s.prac[skill] || 0) + p);
  G.SK.settle(c); return p;
};
G.SK.addProf = function (c, sk) { if (!G.R.SKILLS[sk] || c.skills.indexOf(sk) >= 0) return false; c.skills.push(sk); return true; };
G.SK.addExp = function (c, sk) { if (c.skills.indexOf(sk) < 0 || c.expertise.indexOf(sk) >= 0 || c.expertise.length >= G.SK.EXP_TOTAL_CAP(c.lvl)) return false; c.expertise.push(sk); return true; };
// turn full practice meters into improvements, within the per-level caps; leftovers wait for the next level
G.SK.settle = function (c) {
  var s = G.SK.ensure(c), cap = G.SK.caps(c.lvl), got = [], again = true, guard = 0;
  while (again && guard++ < 40) { again = false;
    var keys = Object.keys(s.prac).filter(function (k) { return s.prac[k] > 0; });
    for (var i = 0; i < keys.length; i++) { var k = keys[i], need = G.SK.need(c, k), st = G.SK.state(c, k);
      if (!need || s.prac[k] < need) continue;
      if (st === 'none' && s.gotProf < cap.prof) { if (G.SK.addProf(c, k)) { s.gotProf++; s.prac[k] = 0; got.push('Новый навык: ' + G.R.SKILLS[k][0] + ' (владение)'); again = true; } }
      else if (st === 'prof' && s.gotExp < cap.exp) { if (G.SK.addExp(c, k)) { s.gotExp++; s.prac[k] = 0; got.push('Мастерство: ' + G.R.SKILLS[k][0] + ' (двойной бонус)'); again = true; } }
    }
  }
  got.forEach(function (m) { s.news.push(m); });
  return got;
};
G.SK.flush = function (c) { var s = G.SK.ensure(c); var n = s.news.slice(); s.news = []; return n; };
G.SK.pending = function (c) { var s = G.SK.ensure(c); return { asi: s.pend.asi, pts: s.pend.pts, any: s.pend.asi + s.pend.pts > 0 }; };
G.SK.ready = function (c) { // meters that are full but wait for a higher level cap
  var s = G.SK.ensure(c); return Object.keys(s.prac).filter(function (k) { var n = G.SK.need(c, k); return n && s.prac[k] >= n; });
};
// called from G.E.levelUp after the level was raised
G.SK.onLevel = function (c) {
  var s = G.SK.ensure(c);
  if (G.SK.has(c, 'tough')) { c.hpMax += G.SK.FEATS.tough.hp; c.hp += G.SK.FEATS.tough.hp; }
  if (G.SK.PT_LEVELS.indexOf(c.lvl) >= 0) s.pend.pts++;
  return G.SK.settle(c);
};
G.SK.spendPoint = function (c, kind, sk) {
  var s = G.SK.ensure(c); if (s.pend.pts < 1 || !G.R.SKILLS[sk]) return false;
  var ok = kind === 'prof' ? G.SK.addProf(c, sk) : kind === 'exp' ? G.SK.addExp(c, sk) : false;
  if (ok) { s.pend.pts--; delete s.prac[sk]; } return ok;
};
G.SK.takeAsi = function (c, picks) { // picks: ['str'] = +2, ['str','dex'] = +1/+1
  var s = G.SK.ensure(c); if (s.pend.asi < 1 || !picks || !picks.length) return false;
  var two = picks.length === 1, list = two ? [picks[0], picks[0]] : picks.slice(0, 2);
  if (!two && list[0] === list[1]) return false;
  if (list.some(function (a) { return G.R.ABIL.indexOf(a) < 0; })) return false;
  var base = {}; list.forEach(function (a) { base[a] = (base[a] || 0) + 1; });
  if (Object.keys(base).some(function (a) { return c.abil[a] + base[a] > 20; })) return false;
  Object.keys(base).forEach(function (a) { c.abil[a] += base[a]; }); s.pend.asi--; return true;
};
G.SK.canFeat = function (c, id) { var f = G.SK.FEATS[id]; if (!f || G.SK.has(c, id)) return false; if (f.caster && !G.R.CLASSES[c.cls].caster) return false; if (f.abil && Object.keys(f.abil).some(function (a) { return c.abil[a] >= 20; })) return false; return true; };
G.SK.takeFeat = function (c, id) {
  var s = G.SK.ensure(c); if (s.pend.asi < 1 || !G.SK.canFeat(c, id)) return false; var f = G.SK.FEATS[id];
  s.feats.push(id); s.pend.asi--; Object.keys(f.abil || {}).forEach(function (a) { c.abil[a] = Math.min(20, c.abil[a] + f.abil[a]); });
  if (f.pts) s.pend.pts += f.pts; if (f.hp) { var add = f.hp * c.lvl; c.hpMax += add; c.hp += add; } return true;
};
// the app asks for choices; the headless tests keep the old automatic result so older suites stay valid
G.SK.autoResolve = function (c) {
  var s = G.SK.ensure(c), p = G.R.CLASSES[c.cls].primary;
  while (s.pend.asi > 0) { if (!G.SK.takeAsi(c, [p])) { if (!G.SK.takeAsi(c, ['con']) && !G.SK.takeAsi(c, ['dex'])) { s.pend.asi--; } } }
  while (s.pend.pts > 0) { var cand = Object.keys(G.R.SKILLS).filter(function (k) { return c.skills.indexOf(k) < 0; }); if (!cand.length || !G.SK.spendPoint(c, 'prof', cand[0])) { s.pend.pts--; } }
};
// tutors: gold and half a day for practice points in a skill the teacher knows (slums, cathedral, village, monastery)
G.SK.TUTORS = {
  slums: { who: 'Крысолов, бывший вор', skills: ['stealth', 'sleight', 'deception', 'intimidation', 'insight', 'acrobatics'] },
  cathedral: { who: 'брат-наставник из соборной школы', skills: ['religion', 'history', 'medicine', 'persuasion', 'performance', 'investigation'] },
  village: { who: 'старая охотница Олховки', skills: ['survival', 'nature', 'animal', 'perception', 'athletics'] },
  monastery: { who: 'монах-хранитель библиотеки', skills: ['arcana', 'religion', 'history', 'medicine', 'investigation'] }
};
G.SK.TUTOR_GAIN = 6;
G.SK.tutorCost = function (c) { return 25 + 10 * c.lvl; };
G.SK.tutorFor = function (st, sk) { var r = G.W.regions[st.region], t = r && G.SK.TUTORS[r.kind]; return t && t.skills.indexOf(sk) >= 0 ? t : null; };
G.SK.tutor = function (st, sk) {
  var c = st.pc, s = G.SK.ensure(c), t = G.SK.tutorFor(st, sk);
  if (st.combat || st.scene) return { ok: false, why: 'сейчас не время для учёбы' };
  if (!t) return { ok: false, why: 'здесь некому учить этому навыку' };
  if (!G.SK.need(c, sk)) return { ok: false, why: 'в этом навыке ты уже достиг предела практики' };
  if (s.taught[sk] === c.lvl) return { ok: false, why: 'наставник уже дал тебе урок на этом уровне' };
  var cost = G.SK.tutorCost(c); if (c.gold < cost) return { ok: false, why: 'не хватает золота (' + cost + ')' };
  c.gold -= cost; s.taught[sk] = c.lvl; st.turn += 2; var need = G.SK.need(c, sk);
  s.prac[sk] = Math.min(need, (s.prac[sk] || 0) + G.SK.TUTOR_GAIN); var got = G.SK.settle(c);
  var msg = 'Урок: ' + G.R.SKILLS[sk][0] + ' — ' + t.who + ' (−' + cost + ' зол., полдня)'; st.log.push({ t: 'sys', s: msg });
  return { ok: true, msg: msg, got: got };
};
G.SK.line = function (c) { var s = G.SK.ensure(c); return s.feats.map(function (f) { return G.SK.FEATS[f].name; }).join(', '); };
