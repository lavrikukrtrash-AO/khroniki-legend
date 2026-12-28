// a9_mock: deterministic mock DM for tests (never used in production unless G.LLM.mock is set by a test).
G.MOCK = {};
G.MOCK.calls = 0; G.MOCK.malformed = true; G.MOCK.log = [];
G.MOCK.reply = function (msgs) {
  G.MOCK.calls++;
  var sys = msgs[0].content;
  if (/летописец/.test(sys)) return 'Герой прибыл к Воротам Скорби, говорил с Гретой и Тишей, прошёл в Нижний город. Лазарь указал на Ольховку и монастырь. Угрозы: инквизитор Ансельм готовит сожжение.';
  if (/ВНЕ игры/.test(sys)) return 'Вне игры: у тебя есть короткий и долгий отдых; долгий восстанавливает силы (а если ты ведёшь линию «Могильная хворь», ещё и двигает Часы мора). Скрытая атака работает при преимуществе.';
  var ctx = msgs.map(function (m) { return m.content; }).join('\n');
  var ms = (ctx.match(/Текущая веха: (m\d_[a-z]+)/) || [])[1] || '', /* v0.6.2d: off the plague line the mock does not push the plague */ turn = +((ctx.match(/"ход":(\d+)/) || [])[1] || 0);
  var last = msgs[msgs.length - 1].content, lastLine = last.split('\n').filter(Boolean).pop() || '';
  var flags = (ctx.match(/"флаги":(\{[^}]*\})/) || [])[1] || '{}';
  var h = (G.MOCK.calls * 2654435761 >>> 0) % 7;
  var prose = function (s) { return s + ' Дождь стучит по капюшону, холод пробирает до костей, и где-то за стеной снова бьёт соборный колокол — ровно, безжалостно. Люди вокруг смотрят на тебя так, словно уже прикидывают, сколько стоят твои сапоги. Воздух пахнет хлоркой, мокрой шерстью и горелым жиром; под ногами чавкает грязь, в которой больше костей, чем камней. Ты чувствуешь, как время утекает сквозь пальцы. Что дальше?'; };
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
      if (!ms) adv = '';
      else if (ms === 'm1_gate') adv = '[SCENE region=lower loc="Чумной двор"]\n[MILESTONE m1_gate]\n[NPC id=greta rel=+1 note="пропустила"]';
      else if (ms === 'm2_source') adv = '[MILESTONE m2_source]\n[QUEST add=threads title="Пройти по следу хвори" desc="Лазарь просит выяснить, откуда пришла зараза: следы ведут в Ольховку, в монастырь Святой Ирмы и к курганам на Вороновом поле." giver="Лазарь"]\n[NPC id=lazar rel=+1]';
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
  // v0.6.3.3: killing a named NPC outside a fight — Марта with the tag, Грета without it (the engine reads the death from the text)
  if (/(убиваю|прикончу|казню|зарежу)[^.]*март/.test(p)) return prose('Нож входит под рёбра. Марта Беззубая хватается за стойку, оседает на пол «Висельного гуся» и испускает дух.') + '\n[DEATH name="Марта Беззубая" how="зарезана героем в трактире"]\n' + notes('смерть Марты');
  if (/(убиваю|прикончу|казню|зарежу)[^.]*грет/.test(p)) return prose('Клинок находит щель в кольчуге. Грета оседает в грязь у ворот и испускает дух.') + '\n' + notes('смерть Греты');
  if (/атак|бью|напад|убить|драк|меч|стреля|сражен/.test(p)) return prose('Сталь покидает ножны.') + '\n[COMBAT enemies=' + (turn % 3 === 0 ? 'bandit*2' : 'zombie') + ' why="герой атаковал"]\n' + notes('бой');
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
  if (wantSum) out += '\n[SUMMARY Герой прибыл к Воротам Скорби, говорил с Гретой и Тишей, прошёл в Нижний город; Лазарь указал на Ольховку и монастырь Святой Ирмы; долги и обещания не накоплены, хворь продолжается.]';
  if (wantSum && G.MOCK.calls % 2 === 0) out += '\n[CHAPTER title="Кровь у ворот" Герой пришёл к Воротам Скорби, торговался с капитаном Гретой о пропуске, расспрашивал беженцев и узнал о лазе через Клоаку. Город за стеной молчал, а колокол собора бил без устали.]';
  return out;
};
// v0.6.3: an invitation to come along — the mock person agrees ([COMPANION join]); the engine still checks who may join
G.MOCK._reply1 = G.MOCK.reply;
G.MOCK.reply = function (msgs) {
  var lastM = msgs[msgs.length - 1], last = lastM.content, sys = msgs[0].content;
  if (lastM.role === 'user' && !/летописец|ВНЕ игры/.test(sys)) {
    var mm = last.match(/Зову с собой: «(.+?), пойдёшь со мной/) || last.match(/предлагаю (.+?) отправиться со мной/);
    if (mm) { G.MOCK.calls++; var nm = mm[1].replace(/["«»]/g, '').trim(); return '«Пойду, — отвечает ' + nm + ' после долгой паузы. — Одному в такие времена не выжить, а вдвоём — может, и выйдет.» Вы собираетесь в дорогу вместе.\n[COMPANION join="' + nm + '"]\n[ACTIONS Идти дальше | Расспросить спутника | Осмотреться]\n[NOTES спутник]'; }
  }
  return G.MOCK._reply1(msgs);
};
// v0.6.4: the dark sects — fixed phrasings the tests use: asking to join the Children of the Silent Mother, a blood rite, a pact with the
// Ash Spawn, cleansing, burning the lair, asking about the Children of the Pool
G.MOCK._reply2 = G.MOCK.reply;
G.MOCK.reply = function (msgs) {
  var lastM = msgs[msgs.length - 1], sys = msgs[0].content, p = String(lastM.content || '').toLowerCase().replace(/\n\n\[движок\] (замечание|попутно)[\s\S]*$/, '');
  var pr = function (s) { return s + ' Сырость липнет к коже, где-то капает вода, и в темноте кто-то тихо поёт без слов — колыбельную, которой не учат детей.'; };
  if (lastM.role === 'user' && !/летописец|ВНЕ игры/.test(sys)) {
    var hit = function (out) { G.MOCK.calls++; return out; };
    if (/прошу принять меня/.test(p) && /тих\S* матер/.test(p)) return hit(pr('Мать Ведана долго смотрит на тебя из-под капюшона, потом вкладывает в ладонь серую ленту. «Слушай тишину. Теперь ты один из нас».') + '\n[CULT id=mother op=join]\n[NOTES герой принят к Детям Тихой Матери]');
    if (/кровав\S* обряд/.test(p)) return hit(pr('Ты режешь ладонь над чашей, и кровь уходит в камень, будто её ждали.') + '\n[RITE kind=blood sect=mother]\n[NOTES кровавый обряд]');
    if (/договор с исчади/.test(p)) return hit(pr('Сургуч шипит, печать с рогами впечатывается в бумагу — и в твою ладонь.') + '\n[DARK learn=ember]\n[CORRUPT n=4 why="договор с Исчадием"]\n[NOTES договор подписан]');
    if (/очист/.test(p) && /скверн/.test(p)) return hit(pr('Священник долго читает над тобой, и холод под рёбрами нехотя отступает.') + '\n[CLEANSE n=10 why="обряд в соборе"]\n[NOTES очищение]');
    if (/сжигаю (их )?логово/.test(p)) return hit(pr('Огонь берёт затопленную часовню с трёх сторон; певчие разбегаются по тоннелям, а знак сомкнутых век трескается от жара.') + '\n[CULT id=mother op=destroy]\n[NOTES секта разгромлена]');
    if (/расспрашиваю о «дети омута»/.test(p)) return hit(pr('Старый рыбак сплёвывает в воду: «Дети Омута? Кормят Водяного тем, что дороже рыбы. Мельник у них за старшего».') + '\n[CULT id=pool op=reveal]\n[NOTES правда о Детях Омута]');
  }
  return G.MOCK._reply2(msgs);
};
// v0.6.5: war on factions — the lines of the «Фракции» tab
G.MOCK._reply3 = G.MOCK.reply;
G.MOCK.reply = function (msgs) {
  var lastM = msgs[msgs.length - 1], sys = msgs[0].content, p = String(lastM.content || '').toLowerCase().replace(/\n\n\[движок\] (замечание|попутно)[\s\S]*$/, '');
  if (lastM.role === 'user' && !/летописец|ВНЕ игры/.test(sys) && G.FW) {
    var hit = function (s, tag) { G.MOCK.calls++; return s + ' Весть об этом расходится быстрее, чем ты успеваешь вытереть руки: в корчмах шепчутся, кто-то запирает ставни, кто-то точит нож.\n' + tag; };
    var m = /выступаю против «([^»]+)»/.exec(p), id = m && G.FW.resolve(m[1]);
    if (id) return hit('Ты больше не прячешься: твоё имя теперь знают те, кому ты встал поперёк горла.', '[FACTION id=' + id + ' op=war]');
    m = /бью по «([^»]+)»(?:: ([^.\n]+))?/.exec(p); id = m && G.FW.resolve(m[1]);
    if (id) { var wk = G.FW.F[id] && m[2] ? G.FW.weak(id, m[2]) : null; return hit('Удар приходится туда, где больнее всего; к утру об этом знает каждый их человек.', '[FACTION id=' + id + ' op=blow' + (wk ? ' at=' + wk.id : '') + ']'); }
    m = /добиваю «([^»]+)»/.exec(p); id = m && G.FW.resolve(m[1]);
    if (id) return hit('Последние из них бегут или сдают оружие; над их знаменем больше никто не встанет.', '[FACTION id=' + id + ' op=destroy]');
    m = /требую, чтобы «([^»]+)» склонил/.exec(p); id = m && G.FW.resolve(m[1]);
    if (id) return hit('Они склоняют головы — без любви, но и без ножа за спиной. Пока.', '[FACTION id=' + id + ' op=submit]');
    m = /(?:ищу мира с|щажу) «([^»]+)»/.exec(p); id = m && G.FW.resolve(m[1]);
    if (id) return hit('Переговоры идут долго и зло, но кончаются рукопожатием.', '[FACTION id=' + id + ' op=peace]');
  }
  return G.MOCK._reply3(msgs);
};
// v0.6.6: «Мастерю «X» из …» → the master's [CRAFT]
G.MOCK._reply4 = G.MOCK.reply;
G.MOCK.reply = function (msgs) {
  var lastM = msgs[msgs.length - 1], sys = msgs[0].content, p = String(lastM.content || '').replace(/\n\n\[движок\] (замечание|попутно)[\s\S]*$/i, '');
  if (lastM.role === 'user' && !/летописец|ВНЕ игры/.test(sys) && G.CF) {
    var m = /(?:мастерю|кую|выковываю|шью|делаю|создаю|вырезаю|изготавливаю|скрафчу|крафчу)\s+«([^»]+)»\s+из\s+([^.\n]+)/i.exec(p);
    if (m) { G.MOCK.calls++; return 'Ты раскладываешь материалы на верстаке и берёшься за работу; к вечеру вещь обретает форму.\n[CRAFT name="' + m[1].replace(/"/g, '') + '" from="' + m[2].replace(/"/g, '').replace(/\s+и\s+/g, '; ') + '"]'; }
  }
  return G.MOCK._reply4(msgs);
};

// v0.7.0: the mock keeps the hero's promises as threads (the engine still validates them)
G.MOCK._reply7 = G.MOCK.reply;
G.MOCK.reply = function (msgs) {
  var out = G.MOCK._reply7(msgs), lastM = msgs[msgs.length - 1], sys = msgs[0].content;
  if (lastM.role === 'user' && !/летописец|ВНЕ игры/.test(sys)) { var mm = lastM.content.match(/Игрок: обещаю ([А-ЯЁ][а-яё]+)[а-яё]* ([^\n]{6,80})/); if (mm && !/\[THREAD/.test(out)) out = out.replace(/(\[NOTES)/, '[THREAD add="' + mm[2].replace(/["\[\]]/g, '') + '" kind=promise who="' + mm[1] + '"]\n$1'); }
  return out;
};
