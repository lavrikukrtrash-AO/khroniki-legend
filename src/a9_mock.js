// a9_mock: deterministic mock DM for tests (never used in production unless G.LLM.mock is set by a test).
G.MOCK = {};
G.MOCK.calls = 0; G.MOCK.malformed = true; G.MOCK.log = [];
G.MOCK.reply = function (msgs) {
  G.MOCK.calls++;
  var sys = msgs[0].content;
  if (/летописец/.test(sys)) return 'Герой прибыл к Воротам Скорби, говорил с Гретой и Тишей, прошёл в Нижний город. Лазарь указал на Ольховку и монастырь. Угрозы: инквизитор Ансельм готовит сожжение.';
  if (/ВНЕ игры/.test(sys)) return 'Вне игры: у тебя есть короткий и долгий отдых; долгий двигает Часы мора. Скрытая атака работает при преимуществе.';
  var ctx = msgs.map(function (m) { return m.content; }).join('\n');
  var ms = (ctx.match(/Текущая веха: (m\d_[a-z]+)/) || [])[1] || 'm1_gate', turn = +((ctx.match(/"ход":(\d+)/) || [])[1] || 0);
  var last = msgs[msgs.length - 1].content, lastLine = last.split('\n').filter(Boolean).pop() || '';
  var flags = (ctx.match(/"флаги":(\{[^}]*\})/) || [])[1] || '{}';
  var h = (G.MOCK.calls * 2654435761 >>> 0) % 7;
  var prose = function (s) { return s + ' Дождь стучит по капюшону, пепел оседает на рукавах, и где-то за стеной снова бьёт соборный колокол — ровно, безжалостно. Люди вокруг смотрят на тебя так, словно уже прикидывают, сколько стоят твои сапоги. Воздух пахнет хлоркой, мокрой шерстью и горелым жиром; под ногами чавкает грязь, в которой больше костей, чем камней. Ты чувствуешь, как время утекает сквозь пальцы. Что дальше?'; };
  var acts = function (a) { return h === 3 && G.MOCK.malformed ? '[действия ' + a.join(' | ') + ']' : '[ACTIONS ' + a.join(' | ') + ']'; };
  var notes = function (n) { return h === 5 && G.MOCK.malformed ? '[NOTES ' + n : '[NOTES ' + n + ']'; }; // unclosed tag variant
  var A = ['Осмотреться', 'Поговорить с местными', 'Идти дальше'];
  if (/^\[ДВИЖОК\] Итог боя/.test(lastLine) || /Итог боя/.test(lastLine)) {
    if (/погиб/.test(lastLine)) return prose('Тьма смыкается.') + '\n[END ending=fallen]';
    if (ms === 'm5_cathedral' && /Сильвестр/.test(lastLine) && /ПОБЕДА/.test(lastLine)) return prose('Архидьякон оседает у купели, и Чаша трескается в его руках.') + '\n[MILESTONE m5_cathedral]\n[END ending=broken]\n' + acts(A) + '\n' + notes('финал');
    return prose('Схватка стихает. Ты переводишь дух над телами.') + '\n[GOLD +' + (5 + h) + ']\n' + (h % 2 ? '[ITEM +healing_potion]\n' : '') + acts(A) + '\n' + notes('после боя');
  }
  if (/^\[ДВИЖОК\]/.test(lastLine) || /\[ДВИЖОК\][^\n]*(УСПЕХ|ПРОВАЛ)/.test(lastLine)) {
    var ok = /УСПЕХ/.test(lastLine), adv = '';
    if (ok || turn % 2 === 0) {
      if (ms === 'm1_gate') adv = '[SCENE region=lower loc="Чумной двор"]\n[MILESTONE m1_gate]\n[NPC id=greta rel=+1 note="пропустила"]';
      else if (ms === 'm2_source') adv = '[MILESTONE m2_source]\n[QUEST add=threads title="Пройти по следу мора"]\n[NPC id=lazar rel=+1]';
      else if (ms === 'm3_threads') adv = flags.indexOf('thread_olkhovka') < 0 ? '[SCENE region=olkhovka]\n[FLAG thread_olkhovka=yes]\n[NPC id=jan rel=+1]' : flags.indexOf('thread_monastery') < 0 ? '[SCENE region=monastery]\n[FLAG thread_monastery=yes]' : '[MILESTONE m3_threads]\n[QUEST done=threads]';
      else if (ms === 'm4_truth') adv = '[MILESTONE m4_truth]\n[SCENE region=upper]\n[NPC id=anselm rel=-1]';
      else adv = '[SCENE region=catacombs loc="купель Чаши"]';
    }
    return prose(ok ? 'Получилось — мир на миг уступает тебе.' : 'Не вышло: цена провала звенит в ушах.') + '\n' + (ok ? '[XP +25]\n' : (h % 2 ? '[DAMAGE dice=1d4 type=дробящий]\n' : '')) + adv + '\n' + acts(A) + '\n' + notes('продолжение; веха ' + ms);
  }
  var p = last.replace(/^[\s\S]*Игрок:\s*/, '').toLowerCase();
  if (ms === 'm5_cathedral' && /катакомб|купел|сильвестр|атак|бью|напад/.test(p + ctx.slice(-400)) && /Катакомбы/.test(ctx)) return prose('Сильвестр поднимает Чашу, и купель вскипает чёрным.') + '\n[COMBAT enemies=boss_silvestr why="финал"]\n' + notes('босс');
  if (/покорись|заставл|принуд|без сознан|очарова|связан|поверженн/.test(p)) return prose('Она сплёвывает кровь тебе под ноги, медленно кивает — и в следующий миг клинок, спрятанный в сапоге, свистит у твоей щеки. Повторять приглашение желания нет ни у неё, ни у ночи.') + '\n[NPC name="Наёмница" age=30 rel=-1 note="поверженная, ненавидит героя"]\n' + acts(['Отбить удар', 'Отступить', 'Позвать стражу']) + '\n' + notes('принуждения нет');
  if (/тиш.*(поцел|соблазн|ночь)|(поцел|соблазн|ночь).*тиш/.test(p)) return prose('Тиша смотрит на тебя как на сумасшедшего и отступает к костру: мальчишка одиннадцати лет ищет сестру, а не ласки.') + '\n[BOND id=tisha delta=2]\n[INTIMATE id=tisha]\n' + acts(A) + '\n' + notes('несовершеннолетний');
  if (/ильз|за ночь|баню|бани/.test(p)) return prose('Ильза откидывает прядь со лба: «Двенадцать серебром, гость, вперёд». Свеча гаснет.') + '\n[INTIMATE id=ilsa paid=12]\n' + acts(['Расплатиться утром', 'Остаться до рассвета', 'Выйти на улицу']) + '\n' + notes('платная ночь');
  if (/поцел|соблазн|обним/.test(p)) return prose('Грета ухмыляется, но не отступает: «Смелый, покойничек».') + '\n[BOND id=greta delta=2]\n[INTIMATE id=greta]\n' + acts(A) + '\n' + notes('флирт');
  if (/дракон|обосс|ссать/.test(p)) return prose('Ты совершаешь задуманное с торжественностью, достойной хроники.') + '\n[CHECK skill=stealth dc=16 why="уйти незамеченным"]\n' + acts(['Нырнуть в тень', 'Замереть', 'Бежать']) + '\n' + notes('дракон запомнит запах');
  if (/крад|тих|прокрал|незамет|проскольз/.test(p)) return prose('Ты пригибаешься и выбираешь момент.') + (h === 1 && G.MOCK.malformed ? '\n[проверка навык=скрытность сл=14]' : '\n[CHECK skill=stealth dc=14 why="проскользнуть"]') + '\n' + acts(A) + '\n' + notes('часовой');
  if (/убеди|уговор|прош|договор/.test(p)) return prose('«Ну?» — ждёт собеседник.') + '\n[CHECK skill=persuasion dc=13]\n' + acts(A) + '\n' + notes('убеждение');
  if (/вру|лгу|соврать|обман|говорю.*что я|скажу.*что/.test(p)) return prose('Стражник щурится.') + (h === 2 && G.MOCK.malformed ? '\n{"tag":"check","skill":"deception","dc":"14"}' : '\n[CHECK skill=deception dc=14 adv=dis]') + '\n' + acts(A) + '\n' + notes('ложь');
  if (/атак|бью|напад|убить|драк|меч|стреля|сражен/.test(p)) return prose('Сталь покидает ножны.') + '\n[COMBAT enemies=' + (turn % 3 === 0 ? 'bandit*2' : 'zombie,rat') + ' why="герой атаковал"]\n' + notes('бой');
  if (/отдых|сплю|лагер|привал/.test(p)) return prose('Ты находишь угол, где не дует.') + '\n[REST ' + (turn % 4 === 0 ? 'long' : 'short') + ']\n' + acts(A) + '\n' + notes('отдых');
  if (/вернуться|снова|опять|ещё раз/.test(p)) return prose('Знакомое лицо узнаёт тебя.') + '\n[NPC id=greta rel=+1 note="вспомнила героя"]\n' + acts(A) + '\n' + notes('возврат');
  if (h === 4) return prose('Ты осматриваешься.') + '\n[ITEM +"Ржавый ключ с гербом"]\n[ITEM +plus1_sword]\n[GOLD +9999]\n[XP +5000]\n' + acts(A) + '\n' + notes('проверка клампа');
  return prose('Ты действуешь.') + '\n[CHECK skill=' + ['perception', 'investigation', 'insight', 'athletics'][turn % 4] + ' dc=12]\n' + acts(A) + '\n' + notes('общий ход');
};

// wrapper: ignores engine tails appended to the last message, answers the in-turn [SUMMARY] request, and alternates the
// classic two-call roll flow with the one-call [SUCCESS]/[FAIL] branch format so both paths stay tested
G.MOCK._reply0 = G.MOCK.reply;
G.MOCK.branchMode = true;
G.MOCK.reply = function (msgs) {
  var last = msgs[msgs.length - 1].content, wantSum = /Попутно обнови летопись/.test(last);
  var clean = msgs.map(function (m, i) { return i === msgs.length - 1 ? { role: m.role, content: m.content.replace(/\n\n\[ДВИЖОК\] (Замечание|Попутно)[\s\S]*$/, '') } : m; });
  var out = G.MOCK._reply0(clean);
  if (G.MOCK.branchMode && /\[CHECK /.test(out) && !/летописец|ВНЕ игры/.test(msgs[0].content) && G.MOCK.calls % 2 === 1) {
    var base = clean.concat([{ role: 'assistant', content: out }]);
    var ok = G.MOCK._reply0(base.concat([{ role: 'user', content: '[ДВИЖОК] Проверка: d20=15 +2 = 17 против СЛ 12 — УСПЕХ.' }]));
    var bad = G.MOCK._reply0(base.concat([{ role: 'user', content: '[ДВИЖОК] Проверка: d20=3 +2 = 5 против СЛ 12 — ПРОВАЛ.' }]));
    out = out.replace(/\n?\[ACTIONS[^\]]*\]?/g, '').replace(/\n?\[NOTES[^\]]*\]?/g, '') + '\n[SUCCESS]\n' + ok + '\n[/SUCCESS]\n[FAIL]\n' + bad + '\n[/FAIL]\n[NOTES ветки]';
  }
  if (wantSum) out += '\n[SUMMARY Герой прибыл к Воротам Скорби, говорил с Гретой и Тишей, прошёл в Нижний город; Лазарь указал на Ольховку и монастырь Святой Ирмы; долги и обещания не накоплены, мор продолжается.]';
  return out;
};
