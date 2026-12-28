// a5zzz_qlines (v0.6.2): «Хроники» — authored quest lines beyond the plague. Each line has a giver, a place, 3–4 stages, several endings
// and a reward. The master offers them through the world (context in a6zzzzzz_qlctx); the engine fills the journal entry, tracks the stage
// ([QUEST step=<id>] / [QUEST upd=<id> stage=N]), shows the next place on the map and pays the reward on [QUEST done=<id> end=<исход>].
G.QL = {};
// new adult NPCs the lines need (ages explicit)
G.QL.NPCS = {
  radim: ['solvych', 41, 'Радим, брат кузнеца', 'забойщик девятого горизонта, пропал вместе со сменой', 'Говорит нараспев, будто сквозь сон; путает дни; пальцы белые от соли.', 'чтобы песня не кончалась', 'Смена сама пробила стену в древний зал — Радим ударил первым.'],
  vsemil: ['krivoborye', 48, 'Всемил', 'муж знахарки Добравы, лесоруб', 'Молчаливый, говорит отрывисто, прячет руки в рукава; днём добр, к вечеру мрачнеет.', 'остаться человеком', 'Бывший брат Ордена Багряного Креста, дезертир. У Башни Огнеслава его коснулся синий огонь: по ночам он волколак, а травы Добравы больше не держат зверя.'],
  lukian: ['capital', 52, 'Мэтр Лукиан', 'придворный лекарь и составитель чернил для королевской канцелярии', 'Учтивый, говорит много и красиво, сыплет латынью; потеет, когда врёт.', 'расплатиться с долгами и уехать за море', 'Подмешивает в королевские чернила медленный яд: король слюнит палец, перелистывая указы. Платит ему барон Сторож.'],
  storozh: ['capital', 50, 'Барон Ростислав Сторож', 'член Королевского совета, начальник столичной стражи', 'Солдафонская прямота, громкий смех, тяжёлая рука на плече собеседника.', 'посадить на трон удобного человека и самому стоять за ним', 'Союзник канцлера Ирены, но потерял терпение: травит короля без её ведома, чтобы ускорить переворот.']
};
G.QL.LINES = [
  { id: 'ql_salt', title: 'Песня девятого горизонта', region: 'solvych', giver: 'bogumil', lvl: 2,
    teaser: 'В Сольвыче из заколоченного девятого горизонта по ночам слышно пение. Кузнец Богумил ищет того, кто спустится за пропавшей сменой.',
    hook: 'Кузнец Богумил ищет смельчака: в девятом горизонте пропала смена, среди них его брат Радим. Гильдия твердит про обвал, но из-за досок по ночам поют.',
    desc: 'Кузнец Богумил просит спуститься в заколоченный девятый горизонт соляных копей Сольвыча и узнать, что стало с пропавшей сменой и его братом Радимом. Обещает плату, а гильдия обещает неприятности тем, кто сунется.',
    stages: [
      { goal: 'Попасть в девятый горизонт.', where: 'solvych', dm: 'Вход заколочен крест-накрест. Пути: пропуск смотрительницы Ядвиги (она продаёт пропуска «за старую соль» и сама заколотила горизонт со сменой внутри — при нажиме Проницательностью или Запугиванием выдаст это), взлом досок под носом у стражи гильдии, старая вентиляционная штольня, о которой знает Богумил.' },
      { goal: 'Найти пропавшую смену.', where: 'solvych', dm: 'Глубже — белые коридоры, стены в кристаллах, капает рапа. Смена жива: двенадцать шахтёров стоят в древнем зале с курганным алтарём и поют, не чувствуя ни голода, ни боли, кожа в соляной корке. Радим среди них. Если их будить силой — нападут (salt_husk). Зал старше Церкви.' },
      { goal: 'Встретить Соляную деву.', where: 'solvych', dm: 'Хозяйка зала — Соляная дева (salt_maiden), дух копей, древняя княжна, погребённая в соли. Смена пробила стену в её гробницу, и она забрала их «в певчие». С ней можно говорить: она хочет, чтобы её зал не трогали и вернули украденную гильдией погребальную соль. Можно сражаться: тогда смена очнётся, но двое умрут.' },
      { goal: 'Подняться наверх и решить, что скажет Сольвыч.', where: 'solvych', dm: 'Наверху ждут Богумил, Ядвига и гильдия. Правда о том, что Ядвига заколотила смену по приказу гильдии, подожжёт бунт (Богумил давно куёт оружие). Гильдия предложит деньги за молчание и за то, чтобы горизонт запечатали навсегда.' }
    ],
    ends: {
      free: { name: 'Смена спасена', words: /спас|освобод|вывел|договор|умиротвор/, dm: 'Дева отпустила смену в обмен на покой зала; шахтёры живы.' },
      revolt: { name: 'Соляной бунт', words: /бунт|восстан|правд/, dm: 'Правда вышла наверх: шахтёры с Богумилом поднялись против гильдии.', reward: { magic: { id: 'warhammer', bonus: 1, name: 'Молот Богумила', desc: 'Кован для бунта: на бойке выбито «Соль — не плата».' } } },
      seal: { name: 'Горизонт запечатан', words: /запечат|замур|молчан|гильди/, dm: 'Горизонт заложен камнем вместе с Девой — и теми, кого не вывели. Гильдия платит щедро и помнит услугу.', reward: { gold: 300, trinket: null } }
    },
    reward: { gold: 150, xp: 450, trinket: { name: 'Соляной оберег', desc: 'Кристалл соли с девятого горизонта на шнурке. В тишине чуть слышно поёт.' } } },

  { id: 'ql_hound', title: 'Тот, что уносит собак', region: 'krivoborye', giver: 'sila', lvl: 2,
    teaser: 'В Кривоборье что-то по ночам утаскивает собак прямо с цепи. Охотник Сила обещает меха тому, кто выследит зверя.',
    hook: 'Охотник Сила ищет помощника: в Кривоборье что-то по ночам уносит собак с цепи, и на частоколе остаются клочья чёрной ткани.',
    desc: 'Охотник Сила из Кривоборья просит выследить того, кто по ночам утаскивает собак с цепи. Он платит мехами и серебром и, похоже, знает больше, чем говорит.',
    stages: [
      { goal: 'Осмотреть места пропаж.', where: 'krivoborye', dm: 'У частокола следы: босые человечьи ступни, через десяток шагов они становятся волчьими. На кольях клочья чёрной рясы с выцветшим багряным крестом. Сила видел в бору «существо в рясе инквизитора» и молчал: боится, что приедет Орден и сожжёт хутор.' },
      { goal: 'Расспросить знахарку Добраву.', where: 'krivoborye', dm: 'Добрава ворчит и путается в показаниях. Её муж Всемил днём рубит лес и ни на что не годен к вечеру; запасы аконита и волчьей мази у неё тают. Правда (выведывается Проницательностью, Медициной или обыском): Всемил — бывший брат Ордена, дезертир; у Башни Огнеслава его коснулся синий огонь, и по ночам он волколак. Травы держали зверя, но перестали.' },
      { goal: 'Выследить зверя в бору.', where: 'krivoborye', dm: 'Логово — у деревьев, закрученных винтом, в бурой яме под корнями: собачьи кости, ряса, нательный крест Ордена. Охота ночью (Выживание, Скрытность) или засада с приманкой. Волколак (volkolak) силён, но в человеческом облике узнаёт Добраву и её голос.' },
      { goal: 'Решить судьбу Всемила.', where: 'krivoborye', dm: 'Пути: убить зверя; отпустить его глубже в бор под клятву не трогать хутор; найти лекарство — Добрава знает: нужен синий цветок, что растёт только у подножия Башни Огнеслава (опасный поход по бурелому) и ночь у ледяного источника.' }
    ],
    ends: {
      cure: { name: 'Зверь изгнан', words: /излеч|исцел|вылеч|цвет|снял/, dm: 'Синий цветок и обряд Добравы выжгли зверя: Всемил снова человек, и хутор у героя в долгу.', reward: { xp: 600 } },
      kill: { name: 'Зверь убит', words: /убил|убит|прикончил|застрел|мёртв|мертв/, dm: 'Волколак убит. Сила расплатился мехами; Добрава не простит.' },
      exile: { name: 'Зверь ушёл в бор', words: /отпуст|ушёл|ушел|изгнал|клятв/, dm: 'Всемил ушёл в глубь Кривого бора и дал слово не трогать хутор. Надолго ли — неизвестно.' }
    },
    reward: { gold: 80, xp: 400, items: [{ id: 'silver_dagger', qty: 1 }, { id: 'healing_potion', qty: 2 }] } },

  { id: 'ql_gold', title: 'Казна Злотограда', region: 'zlotograd', giver: 'efrosinya', lvl: 4,
    teaser: 'В руинах Злотограда атаманша мародёров Ефросинья ищет того, кто спустится в княжеский подвал. Казну старой столицы так и не нашли.',
    hook: 'Атаманша Ефросинья ищет охотника за кладом: её люди не вернулись из княжеского подвала под завалом, а казна старой столицы так и лежит там.',
    desc: 'Атаманша мародёров Ефросинья предлагает долю, если ты спустишься в княжеский подвал Злотограда и вынесешь казну, которую не нашли со времён Войны Двух Знамён. Половина её людей оттуда не вернулась.',
    stages: [
      { goal: 'Найти вход в княжеский подвал.', where: 'zlotograd', dm: 'Завал над подвалом разбирать неделю. Старьёвщица Крыса знает лаз через провалившийся собор, но сама туда не пойдёт; цена — доля, редкая вещь или услуга (вытащить из подвала кольцо её покойного мужа).' },
      { goal: 'Пройти подвал.', where: 'zlotograd', dm: 'Ловушки: проваленные плиты, ложные двери, звон колокола, которого нет (иллюзия, сбивает с пути; Мудрость/Проницательность). В коридорах — тела людей Ефросиньи и мёртвая дружина в ржавых кольчугах (gold_guard), что встаёт, если тронуть золото.' },
      { goal: 'Войти в сокровищницу князя.', where: 'zlotograd', dm: 'На троне из сундуков сидит мёртвый князь Ярополк Злотоградский (gold_prince), держит венец старой столицы. Он помнит, как город сожгли, и не отдаст казну «мародёрам». С ним можно говорить: он отпустит того, кто поклянётся отвезти его венец законному королю в Аурель, и отдаст часть золота. Иначе бой.' },
      { goal: 'Разделить добычу.', where: 'zlotograd', dm: 'Ефросинья ждёт у выхода с десятком людей. Можно поделить честно, обмануть её и уйти со всем (её люди станут врагами), или увезти венец в Аурель королю Казимиру, оставив мародёрам меньше.' }
    ],
    ends: {
      share: { name: 'Честный делёж', words: /подел|дол[яю]|честн/, dm: 'Казна поделена; Ефросинья уходит на юг и помнит героя добром.', reward: { gold: 450 } },
      betray: { name: 'Вся казна себе', words: /обман|предал|всё себе|все себе|забрал всё|забрал все/, dm: 'Герой ушёл с казной; Ефросинья и её люди теперь охотятся за ним.', reward: { gold: 900 } },
      crown: { name: 'Венец для короля', words: /венец|корол|аурел|казимир/, dm: 'Венец Злотограда доставлен в Аурель. Король Казимир помнит, кто вернул короне старую столицу; при дворе это весит больше золота.', reward: { gold: 200, xp: 900, trinket: { name: 'Перстень с печатью Злотограда', desc: 'Дар короля Казимира за возвращённый венец. При дворе открывает двери.' } } }
    },
    reward: { xp: 700 } },

  { id: 'ql_water', title: 'Дань Водяному', region: 'zavodye', giver: 'timosh', lvl: 3,
    teaser: 'В Заводье сети приходят пустыми, лодки тонут, а селяне косо смотрят на чужаков: говорят, Водяному обещана жертва.',
    hook: 'Дед Тимош шепчет герою: староста с мужиками решили отдать Водяному чужака, и выбор падает на тебя. Старик против крови и просит найти другой выход.',
    desc: 'Дед Тимош предупредил: Заводье собирается отдать Водяному жертву, и чужак подходит лучше всех. Узнай, почему Водяной гневается, и найди выход без крови, пока выход не нашли за тебя.',
    stages: [
      { goal: 'Узнать, почему гневается Водяной.', where: 'zavodye', dm: 'Сети пустые, рыба всплывает брюхом вверх, вода у мостков солоноватая. Старостиха Ганна носит дары и знает больше: с весны барки Соляной гильдии из Беловодья сливают в Белую отработанную рапу, и солёная вода идёт в заводь. Сельчане видят только гнев Водяного.' },
      { goal: 'Встретить Водяного на острове с дубом.', where: 'zavodye', dm: 'Водяной говорит раз в луну, у одинокого дуба на острове. Тимош отвезёт на долблёнке, если герой не пойдёт с ножом за пазухой. Ночью из воды выходят утопленники-стражи. Водяной (vodyanoy) огромен, оброс тиной, отравлен солью и зол; он требует жизнь за жизнь — за каждую сгнившую рыбу.' },
      { goal: 'Найти, чем успокоить Водяного.', where: 'zavodye', dm: 'Выходы: остановить слив рапы — ехать в Беловодье к приказчикам Соляной гильдии (подкуп, угроза, доказательства для гильдмейстерши Любавы); обряд Тимоша с подменой — соломенная кукла в одежде героя и серебряный колокол из затонувшей церкви в Мари (передышка на год); или бой с Водяным.' },
      { goal: 'Вернуться к Водяному с ответом.', where: 'zavodye', dm: 'Водяной принимает ответ, если вода станет пресной или подмена убедительна; иначе нападает. Сельчане ждут на берегу с верёвками — если герой вернётся ни с чем, они попробуют исполнить старый уговор.' }
    ],
    ends: {
      pact: { name: 'Вода очищена', words: /очист|слив|рап|гильди|договор|уговор|мир/, dm: 'Слив рапы прекращён, вода снова пресная; Водяной принял мир, и Заводье считает героя своим.', reward: { xp: 600 } },
      slain: { name: 'Водяной убит', words: /убил|убит|прикончил|мёртв|мертв/, dm: 'Водяной убит. Вода станет чистой, когда гильдия перестанет сливать рапу, но рыба ушла, а Тимош горюет: старый бог мёртв.' },
      deceive: { name: 'Подменная жертва', words: /кукл|подмен|обман|колокол/, dm: 'Водяной принял подмену. Год покоя — а потом он вернётся за долгом.' }
    },
    reward: { gold: 60, xp: 450, trinket: { name: 'Чешуйчатый амулет Водяного', desc: 'Тёмная чешуя размером с ладонь. Говорят, с ней не тонут.' } } },

  { id: 'ql_convoy', title: 'Чёрный обоз', region: 'kurya', giver: 'mitrofan', lvl: 2,
    teaser: 'Между Курьей Слободой и Медянкой пропала возница Варвара Сажа вместе с угольным обозом. Старшина углежогов Митрофан ищет её.',
    hook: 'Старшина Митрофан просит найти Варвару Сажу: её угольный обоз не дошёл до Медянки, а слободе нечем платить подати.',
    desc: 'Старшина углежогов Митрофан просит найти возницу Варвару Сажу и её обоз, пропавшие на угольной дороге между Курьей Слободой и Медянкой. Слобода заплатит, чем сможет.',
    stages: [
      { goal: 'Найти место, где пропал обоз.', where: 'kurya', dm: 'В версте от слободы телеги свёрнуты в лес, лошади зарублены, уголь рассыпан. Под углём — пустые гнёзда в днищах: в обозе тайно везли медные слитки. Следы двух отрядов: сапоги рудничной стражи Медянки и подковы пограничных коней.' },
      { goal: 'Найти Варвару Сажу.', where: 'kurya', dm: 'Варвара прячется на заброшенной смолокурне у Кривого бора, раненая. Она видела налётчиков: люди медника Остапа вместе с всадниками Чёрного Богдана. Назвать Остапа она боится: он хозяин половины Медянки. Говорит, если герой докажет, что её не выдадут.' },
      { goal: 'Разобраться, кто стоит за налётом.', where: 'medyanka', dm: 'В Медянке Остап шумно ищет «вора», что украл его плавку, и даже обещает награду. Правда: он сам спрятал плавку под углём Варвары, чтобы продать медь Богдану мимо гильдейской подати, а потом инсценировал налёт. Доказательства: клеймо на слитках, книга Остапа, слова Рады из «Медного котла» (она продаёт вести всем, за плату).' },
      { goal: 'Помешать сделке у рудничных отвалов.', where: 'medyanka', dm: 'Ночью у отвалов люди Остапа передают медь всадникам Богдана. Можно перехватить сделку, выдать Остапа ярмарке и старосте, взять с него долю за молчание или помочь людям Богдана довести обоз до Пустоши.' }
    ],
    ends: {
      justice: { name: 'Остап разоблачён', words: /разоблач|суд|ярмарк|выдал|правд/, dm: 'Остап разоблачён перед всей ярмаркой, медь возвращена, Варвара получила свои телеги и плату.', reward: { xp: 550 } },
      blackmail: { name: 'Доля за молчание', words: /шантаж|молч|дол[яю]/, dm: 'Герой промолчал за долю. Остап платит и запоминает; Варвара уезжает из слободы.', reward: { gold: 350 } },
      bogdan: { name: 'Медь для Богдана', words: /богдан|пустош|атаман/, dm: 'Медь ушла в Пустошь под охраной героя. Атаман Богдан Чёрный теперь считает его своим человеком.', reward: { gold: 250 } }
    },
    reward: { gold: 70, xp: 400 } },

  { id: 'ql_ink', title: 'Чернила для короля', region: 'capital', giver: 'kazimir', lvl: 3,
    teaser: 'В Ауреле король Казимир чахнет на глазах. При дворе шепчут, что старик ищет человека со стороны, который не служит ни одной партии.',
    hook: 'Король Казимир через доверенного камергера ищет чужака без связей при дворе: ему всё хуже, и он не верит ни лекарям, ни совету.',
    desc: 'Король Казимир IV тайно поручил узнать, почему ему всё хуже: лекари разводят руками, дегустатор жив и здоров. Найди причину и того, кто за ней стоит, и не попадись людям, которым правда невыгодна.',
    stages: [
      { goal: 'Получить тайную аудиенцию у короля.', where: 'capital', dm: 'Пути ко двору: через канцлера Ирену Валь (она захочет знать, о чём речь), через кухню и прислугу, через гвардию барона Сторожа, через камергера, который и ищет чужака. Король говорит наедине и проверяет героя вопросом без правильного ответа.' },
      { goal: 'Понять, как яд попадает к королю.', where: 'capital', dm: 'Еда и вино чисты: дегустатор жив. Яд в чернилах королевской канцелярии: король слюнит палец, перелистывая указы. Чернила составляет придворный лекарь мэтр Лукиан. Улики: синие кончики пальцев короля, склянка в лаборатории Лукиана, книга заказов (Расследование, Медицина, Ловкость рук).' },
      { goal: 'Выйти на заказчика.', where: 'capital', dm: 'Лукиан в долгах и трус: на нажим он назовёт барона Сторожа, начальника столичной стражи и союзника Ирены. Ирена о яде не знает: ей нужен живой король до переворота. Барон узнает о расследовании и пошлёт убийц (assassin) или предложит герою денег.' },
      { goal: 'Решить, кому отдать правду.', where: 'capital', dm: 'Пути: рассказать королю (барон и Лукиан падут, двор перетряхнут); отдать доказательства Ирене (она избавится от барона и станет сильнее, герой — её человек); продать молчание барону. Король спросит, чего герой хочет в награду.' }
    ],
    ends: {
      king: { name: 'Король спасён', words: /корол|казимир|спас/, dm: 'Яд найден, Лукиан и барон Сторож арестованы. Король Казимир у героя в долгу и не забывает долгов.', reward: { gold: 300, xp: 700, trinket: { name: 'Королевская грамота', desc: 'Грамота за подписью Казимира IV: «Податель сего действует по воле короля».' } } },
      irena: { name: 'Козырь канцлера', words: /ирен|канцлер/, dm: 'Доказательства у Ирены Валь: барон Сторож исчез, а канцлер теперь доверяет герою — и держит его на крючке.', reward: { gold: 250 } },
      sold: { name: 'Проданное молчание', words: /продал|молч|барон|сторож|деньг/, dm: 'Барон Сторож заплатил за молчание. Король всё слабее, и в Ауреле назревает буря.', reward: { gold: 600, xp: 300 } }
    },
    reward: { xp: 500 } }
];
// v0.6.2d: the plague is no longer the spine of the game but one of the seven «Хроники» lines. Its stages are the old act milestones
// ([MILESTONE <id>] still moves it, so the needFlags rule and the mock keep working), its endings are the old act endings, and
// finishing it no longer ends the game. The plague clock ticks only while the hero is on this line.
G.QL.PLAGUE = 'ql_plague';
(function () {
  var where = { m1_gate: 'gate', m2_source: 'lower', m3_threads: 'olkhovka', m4_truth: 'upper', m5_cathedral: 'catacombs' };
  var words = { fire: /огн|сжег|сожж|ансельм|инквиз|очищ/, broken: /разби|расколо|ворон|руж/, cure: /лекар|сыворот|кров|лазар|исцел/, silence: /тих|ведан|колыбел|секта|сон/, vessel: /сосуд|выпил|испил|пьет|святой мор|святой хвор/ };
  var rew = {
    fire: { gold: 350 },
    broken: { trinket: { name: 'Печать курганов', desc: 'Холодный знак на ладони, похожий на воронье крыло. Курганные князья помнят того, кто разбил Чашу.' } },
    cure: { trinket: { name: 'Склянка сыворотки Лазаря', desc: 'Мутная бурая жидкость с запахом железа и уксуса. Последняя из первой партии.' } },
    silence: { trinket: { name: 'Колыбельная Тихой Матери', desc: 'Листок с колыбельной, написанной рукой Веданы. Кто её напоёт, уснёт без боли.' } },
    vessel: { trinket: { name: 'Чаша Первого Мора', desc: 'Тёмная курганная чаша. Пустая, но тёплая, и пальцы сами тянутся её наполнить.' } }
  };
  var ends = {}; ['fire', 'broken', 'cure', 'silence', 'vessel'].forEach(function (k) { var E = G.W.endings[k]; ends[k] = { name: E.name, words: words[k], dm: E.desc, reward: rew[k] }; });
  G.QL.LINES.splice(3, 0, { id: G.QL.PLAGUE, title: 'Могильная хворь', region: 'gate', giver: 'lazar', lvl: 1, plague: true,
    teaser: 'Вельград заперт на карантин: могильная хворь косит Нижний город, а колокол собора не смолкает ни днём ни ночью. Чумной лекарь Лазарь ищет того, кто докопается, откуда пришла зараза.',
    hook: 'У Ворот Скорби и в Нижнем городе только и говорят о хвори: лекарь-клювонос Лазарь Мороз ищет того, кто пройдёт за карантин и выяснит, откуда пришла хворь. Город запирают всё крепче, Инквизиция грозит огнём.',
    desc: 'Вельград заперт на карантин: могильная хворь, после которой мёртвые не всегда лежат спокойно. Пробраться за ворота, найти, откуда пришла зараза, и решить судьбу города: спасти, сжечь или отдать тем, кто считает хворь милостью.',
    stages: G.W.acts[0].milestones.map(function (m) { return { goal: m.title + ': ' + m.goal, where: where[m.id] || 'gate', dm: m.hint, ms: m.id }; }),
    ends: ends, reward: { gold: 200 } });
})();
G.QL.BY = {}; G.QL.LINES.forEach(function (L) { G.QL.BY[L.id] = L; });
// register NPCs (same shape as the place seeds) and the line monsters
Object.keys(G.QL.NPCS).forEach(function (k) { var s = G.QL.NPCS[k]; if (G.W.npcs[k]) return; G.W.npcs[k] = { name: s[2], role: s[3], voice: s[4], wants: s[5], secret: s[6], age: s[1], adult: s[1] >= 18, seed: true }; G.W.ages[k] = s[1]; var rg = G.W.regions[s[0]]; if (rg) { if (!Array.isArray(rg.npcs)) rg.npcs = []; if (rg.npcs.indexOf(k) < 0) rg.npcs.push(k); } });
(function () {
  var M = {
    salt_husk: { name: 'Просоленный шахтёр', ac: 12, hp: '4d8+4', atk: [['кирка', 4, '1d8+2', 'колющий']], n: 4, xp: 100, cr: 0.5, dex: 0, morale: 0, talk: false, look: 'zombie' },
    salt_maiden: { name: 'Соляная дева', ac: 14, hp: '9d8+18', atk: [['соляное касание', 5, '2d8+2', 'некротика'], ['песнь копей', 5, '1d10+2', 'психическая']], n: 1, xp: 700, cr: 3, dex: 2, morale: 0, talk: true, summon: 'salt_husk', look: 'shadow' },
    volkolak: { name: 'Волколак в чёрной рясе', ac: 13, hp: '9d8+18', atk: [['укус', 5, '2d6+3', 'колющий', 'prone'], ['когти', 5, '2d4+3', 'рубящий']], n: 1, xp: 700, cr: 3, dex: 3, morale: 0.2, talk: false, look: 'wolf' },
    gold_guard: { name: 'Мёртвый дружинник Злотограда', ac: 16, hp: '5d8+10', atk: [['ржавый меч', 4, '1d8+2', 'рубящий']], n: 4, xp: 200, cr: 1, undead: true, dex: 0, morale: 0, talk: false, look: 'knight' },
    gold_prince: { name: 'Князь Ярополк Злотоградский', ac: 16, hp: '12d8+36', atk: [['меч-кладенец', 6, '2d8+3', 'рубящий'], ['золотой взгляд', 6, '2d6', 'некротика']], n: 1, xp: 1100, cr: 4, undead: true, dex: 1, morale: 0, talk: true, boss: true, summon: 'gold_guard', look: 'wight' },
    vodyanoy: { name: 'Водяной', ac: 14, hp: '10d10+30', atk: [['хватка утопленника', 6, '2d8+4', 'дробящий', 'prone'], ['ил в глотку', 6, '2d6', 'яд']], n: 1, xp: 1100, cr: 4, dex: 1, morale: 0, talk: true, summon: 'zombie', look: 'ogre' }
  };
  G.QL.MON = {}; Object.keys(M).forEach(function (k) { G.QL.MON[k] = 1; if (!G.R.MONSTERS[k]) G.R.MONSTERS[k] = M[k]; }); // v0.9.6: G.QL.MON — creatures that belong to a line
})();
G.QL.get = function (id) { return G.QL.BY[id] || null; };
G.QL.norm = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim(); };
G.QL.giverName = function (L) { var n = G.W.npcs[L.giver]; return n ? n.name : ''; };
G.QL.placeName = function (region) { var r = G.W.regions[region]; return r ? r.name : region; };
G.QL.node = function (region) { return G.MAP ? G.MAP.node(region) : region; };
// a quest the master opened is one of the lines: same id (with or without «ql_»), or the line title
G.QL.match = function (id, title) {
  var k = String(id || '').toLowerCase(); if (G.QL.BY[k]) return G.QL.BY[k]; if (G.QL.BY['ql_' + k]) return G.QL.BY['ql_' + k];
  var t = G.QL.norm(title); if (t.length < 6) return null;
  for (var i = 0; i < G.QL.LINES.length; i++) { var lt = G.QL.norm(G.QL.LINES[i].title); if (t === lt || t.indexOf(lt) === 0 || (t.length >= 10 && lt.indexOf(t) === 0)) return G.QL.LINES[i]; }
  return null;
};
G.QL.owner = function (st, lineId) { var ks = Object.keys(st.quests || {}); for (var i = 0; i < ks.length; i++) { var q = st.quests[ks[i]]; if (q && q.line === lineId) return ks[i]; } return ''; };
G.QL.reveal = function (st, region, ch) { if (!G.MAP || !region || !G.W.regions[region]) return; var n = G.MAP.node(region); if (G.MAP.reveal(st, n) && ch) ch.push('🗺 На карте: ' + G.MAP.NODES[n].name); };
// called after [QUEST add=…]: a matching line fills the journal entry and starts at stage 1
G.QL.bind = function (st, k, ch, quiet) {
  var q = st.quests[k]; if (!q || q.line || q.state !== 'active') return false;
  var L = G.QL.match(k, q.title); if (!L || G.QL.owner(st, L.id)) return false;
  q.line = L.id; q.stage = L.plague ? G.QL.plagueStage(st) : 0; q.title = L.title; q.desc = L.desc; delete q.auto; q.giver = G.QL.giverName(L) || q.giver; q.where = G.QL.placeName(L.region);
  if (!st.met) st.met = {}; if (L.giver && !quiet) st.met[L.giver] = 1;
  if (L.plague) st.lastClockTick = st.turn || 0; // the plague clock starts when the hero takes the line
  st.journal.push({ t: 'quest', s: L.title + ': ' + L.stages[q.stage].goal });
  G.QL.reveal(st, L.stages[q.stage].where || L.region, ch); return true;
};
// the hero takes a line without [QUEST add] (a start scenario, a reached plague milestone, an old save, an ending tag)
G.QL.take = function (st, id, ch, quiet) {
  var L = G.QL.get(id); if (!L) return ''; var k = G.QL.owner(st, id); if (k) return k;
  k = st.quests[id] ? id + '_' + G.uid().slice(0, 4) : id;
  st.quests[k] = { title: L.title, state: 'active', desc: '', giver: '', where: '', day: st.day || 1, notes: [] };
  if (!G.QL.bind(st, k, ch, quiet)) { delete st.quests[k]; return ''; }
  st.journal.push({ t: 'quest', s: 'Новое задание: ' + L.title }); if (ch) ch.push('задание: ' + L.title);
  return k;
};
// ---- the plague line: stage = the first milestone not reached yet; the clock runs only while the line is active
G.QL.plagueKey = function (st) { return G.QL.owner(st, G.QL.PLAGUE); };
G.QL.plagueOn = function (st) { var k = G.QL.plagueKey(st); return !!(k && st.quests[k].state === 'active'); };
G.QL.plagueStage = function (st) { var ms = G.W.acts[0].milestones, n = 0; while (n < ms.length && (st.milestones || {})[ms[n].id]) n++; return Math.min(n, ms.length - 1); };
G.QL.plagueSync = function (st, ch) {
  var k = G.QL.plagueKey(st), q = k && st.quests[k], L = G.QL.get(G.QL.PLAGUE); if (!q || q.state !== 'active') return;
  var n = G.QL.plagueStage(st); if (n <= (q.stage || 0)) return; q.stage = n;
  st.journal.push({ t: 'quest', s: L.title + ': ' + L.stages[n].goal }); if (ch) ch.push('задание «' + L.title + '»: этап ' + (n + 1) + ' из ' + L.stages.length);
  G.QL.reveal(st, L.stages[n].where, ch);
};
// the clock reached its end: Velgrad falls and the line is lost; the game goes on
G.QL.plagueFall = function (st, ch) {
  if (st.clock < G.W.clock.max) return false; st.flags.city_fallen = '1';
  var k = G.QL.plagueKey(st), q = k && st.quests[k]; if (!q || q.state !== 'active') return false;
  q.state = 'failed'; q.endDay = st.day || 1; q.outcome = 'Вельград пал: карантин рухнул, хворь ушла за стены.'; G.QL.failed(st, k);
  st.journal.push({ t: 'quest', s: 'Провалено: ' + q.title + ' — Вельград пал.' }); if (ch) ch.push('провалено: ' + q.title);
  return true;
};
// +1 on the plague clock (engine tick or a long rest); only while the line is active.
// v0.9.5: a long rest moves it only every second time, and once the truth about the Cup is known (m4) it stops one step short of the fall
G.QL.plagueClock = function (st, ch, why) {
  if (!G.QL.plagueOn(st) || st.clock >= G.W.clock.max) return false;
  if (why === 'rest') { st.plRests = (st.plRests || 0) + 1; if (st.plRests % 2) return false; }
  if (G.QL.plCapped(st)) return false;
  st.clock++; G.QL.plagueFall(st, ch); return true;
};
// ---- v0.9.5: the plague line follows the story. A later milestone passes the earlier ones, entering the city passes m1, Сильвестр's death
// passes them all, [QUEST step/upd] moves the line like [MILESTONE], and the boss, the catacombs and the finale open once the story got there
G.QL.PL = { CITY: ['lower', 'sewers', 'upper', 'catacombs'], THREADS: { thread_olkhovka: 'olkhovka', thread_monastery: 'monastery', thread_barrows: 'barrows' } };
G.QL.plIds = function () { return G.W.acts[0].milestones.map(function (m) { return m.id; }); };
// the milestone a tag names: «m3_threads», «m3», «threads»
G.QL.plId = function (s) {
  s = String(s || '').trim().toLowerCase().replace(/^["«']|["»']$/g, ''); var all = G.QL.plIds(); if (!s) return ''; if (all.indexOf(s) >= 0) return s;
  var f = all.filter(function (x) { var p = x.split('_'); return x.indexOf(s) === 0 || s.indexOf(p[0] + '_') === 0 || s === p[0] || (s.length >= 4 && p[1] === s); }); return f[0] || '';
};
// milestone ids and regions the tags of this reply mention (a SCENE or MILESTONE may come after the tag that needs it)
G.QL.plScan = function (st, tags) {
  var all = G.QL.plIds(), o = { max: -1, regions: [] };
  (tags || []).forEach(function (t) {
    var a = (t && t.args) || {}, p0 = (a._pos || [])[0] || '';
    if (t.tag === 'MILESTONE') o.max = Math.max(o.max, all.indexOf(G.QL.plId(a.id || p0)));
    else if (t.tag === 'SCENE') { var r = String(a.region || a.регион || p0 || '').toLowerCase(); if (!G.W.regions[r] && G.W.ALIAS && G.W.ALIAS[r]) r = G.W.ALIAS[r]; if (G.W.regions[r]) o.regions.push(r); }
  });
  return o;
};
// the furthest milestone reached (index, -1 = none), with the ones queued in this reply
G.QL.plReached = function (st, out) {
  var all = G.QL.plIds(), n = -1, m = st.milestones || {}; all.forEach(function (id, i) { if (m[id]) n = i; });
  ((out && out.apply) || []).forEach(function (e) { if (e && e.k === 'milestone') n = Math.max(n, all.indexOf(e.id)); });
  return n;
};
G.QL.plPend = function (out, test) { return !!out && (((out.apply || []).some(function (e) { return e && e.k === 'scene' && test(e.region); })) || (!!out._pl && out._pl.regions.some(test))); };
// threads behind the hero: the thread flag, or he has been to the place
G.QL.plThreads = function (st, out) {
  var T = G.QL.PL.THREADS, v = st.visited || {}, f = st.flags || {};
  return Object.keys(T).filter(function (k) { var r = T[k]; return f[k] || v[r] || st.region === r || G.QL.plPend(out, function (x) { return x === r; }) || ((out && out.apply) || []).some(function (e) { return e && e.k === 'flag' && e.key === k; }); }).length;
};
G.QL.plInCity = function (st, out) { var C = G.QL.PL.CITY, v = st.visited || {}; var inC = function (r) { return C.indexOf(r) >= 0; }; return inC(st.region) || C.some(function (r) { return v[r]; }) || G.QL.plPend(out, inC); };
G.QL.plSilvestrDead = function (st) {
  if ((st.flags || {}).silvestr_dead) return true; var d = st.dead && typeof st.dead === 'object' ? st.dead : {};
  return Object.keys(d).some(function (k) { var r = d[k]; return !!r && (k === 'silvestr' || r.id === 'silvestr' || /архидьякон\s+сильвестр/i.test(String(r.name || ''))); });
};
// after the truth about the Cup the clock never reaches the fall: the finale stays playable
G.QL.plCapped = function (st) { return G.QL.plReached(st) >= 3 && st.clock >= G.W.clock.max - 1; };
// what a milestone still needs ('' = can be reached now). Only «Три нити» itself asks for two threads; a later milestone passes it anyway
G.QL.plNeed = function (st, out, i) {
  if (i === 2) { var n = G.QL.plThreads(st, out); if (n < 2) return 'для вехи «Три нити» нужно пройти минимум две нити из трёх (Ольховка, монастырь Святой Ирмы, курганы); пройдено: ' + n; }
  return '';
};
// can the line be closed now? the story must have got far enough: «Три нити» or later, Сильвестр dead, the catacombs seen,
// or the hero inside the city with two threads behind him
G.QL.plEndOk = function (st, out) {
  var n = Math.max(G.QL.plReached(st, out), out && out._pl ? out._pl.max : -1);
  if (n >= 2 || G.QL.plSilvestrDead(st)) return true;
  if ((st.visited || {}).catacombs || st.region === 'catacombs' || G.QL.plPend(out, function (r) { return r === 'catacombs'; })) return true;
  return G.QL.plInCity(st, out) && G.QL.plThreads(st, out) >= 2;
};
G.QL.plEndWhy = '«Могильную хворь» ещё рано завершать: сначала пройти хотя бы две нити (Ольховка, монастырь Святой Ирмы, курганы), узнать правду о Чаше или спуститься в катакомбы';
// the boss of the line can be fought once the hero is near him: «Три нити» passed, the Upper city or the catacombs, or the truth in this reply
G.QL.plBossOk = function (st, k, out) {
  if (k !== 'boss_silvestr') return false; var near = function (r) { return r === 'upper' || r === 'catacombs'; };
  return G.QL.plReached(st, out) >= 2 || (out && out._pl && out._pl.max >= 3) || near(st.region) || G.QL.plPend(out, near);
};
// the catacombs open after «Нулевой больной» (or a later milestone in this reply)
G.QL.plCatacombsOk = function (st, out) { return G.QL.plReached(st, out) >= 1 || (!!out && !!out._pl && out._pl.max >= 2); };
// pass every milestone up to index i (journal, XP, the line's stage); returns how many were passed
G.QL.plPass = function (st, i, ch) {
  var ms = G.W.acts[0].milestones, c = st.pc, got = 0; if (!st.milestones) st.milestones = {}; i = Math.min(i, ms.length - 1);
  for (var j = 0; j <= i; j++) {
    var m = ms[j]; if (st.milestones[m.id]) continue; st.milestones[m.id] = Math.max(1, st.turn || 0); got++;
    st.journal.push({ t: 'ms', s: 'Веха: ' + m.title }); if (ch) ch.push('ВЕХА: ' + m.title);
    if (c && m.xp) { var ups = G.E.addXP(c, m.xp); if (ch) ch.push('+' + m.xp + ' опыта'); ups.forEach(function (u) { if (ch) ch.push(G.E.upLabel(u)); st.journal.push({ t: 'lvl', s: 'Достигнут уровень ' + u.lvl + ': ' + u.feats.join('; ') }); }); }
  }
  if (got) { st.lastClockTick = st.turn || 0; if (!G.QL.plagueKey(st)) G.QL.take(st, G.QL.PLAGUE, ch, true); G.QL.plagueSync(st, ch); }
  return got;
};
// facts the engine sees for itself: the hero is inside Velgrad (m1); Сильвестр is dead (everything up to m5)
G.QL.plagueFacts = function (st, ch) {
  if (!st || !st.pc || !G.QL.plagueOn(st)) return 0; var own = !ch, got = 0; ch = ch || [];
  if (G.QL.plSilvestrDead(st)) got += G.QL.plPass(st, 4, ch);
  else if (!(st.milestones || {}).m1_gate && G.QL.plInCity(st)) got += G.QL.plPass(st, 0, ch);
  if (own && got && Array.isArray(st.log)) ch.forEach(function (s) { st.log.push({ t: 'sys', s: s }); });
  return got;
};
// [QUEST step=ql_plague] → the current milestone is reached; [QUEST upd=ql_plague stage=N] → the hero is now at stage N, so the
// milestones before it are reached (stage N of the line = milestone N is the one being worked on). Returns the milestone id or ''
G.QL.plStepTo = function (st, out, to) {
  var all = G.QL.plIds(), n = G.QL.plReached(st, out), sn = G.QL.stageNum(to), i = sn == null ? n + 1 : sn - 2;
  i = Math.min(i, all.length - 1); return i >= 0 && i > n ? all[i] : '';
};
// [QUEST step=<id>] (next stage) or [QUEST upd=<id> stage=N] (stage N, counted from 1); never backwards; the finale is [QUEST done]
G.QL.advance = function (st, k, to, note, ch) {
  var q = st.quests[k], L = q && G.QL.get(q.line); if (!L || q.state !== 'active') return false;
  if (L.plague) { if (note) G.QL.note(q, st, note); return false; } // the plague line moves by milestones (v0.9.5: [QUEST step/upd] become [MILESTONE] in validate)
  var last = L.stages.length - 1, cur = q.stage || 0, sn = G.QL.stageNum(to), n = sn == null ? cur + 1 : sn - 1; // v0.9.6: «3 из 4», «этап 4» used to read as «next»
  n = Math.min(n, last); if (n <= cur) { if (note) G.QL.note(q, st, note); return false; }
  q.stage = n; if (note) G.QL.note(q, st, note);
  st.journal.push({ t: 'quest', s: L.title + ': ' + L.stages[n].goal });
  if (ch) ch.push('задание «' + L.title + '»: этап ' + (n + 1) + ' из ' + L.stages.length);
  G.QL.reveal(st, L.stages[n].where, ch); return true;
};
G.QL.note = function (q, st, s) { q.notes = (Array.isArray(q.notes) ? q.notes : []).concat([{ d: st.day || 1, s: String(s).slice(0, 160) }]).slice(-6); };
G.QL.endKey = function (L, key, text) {
  key = G.QL.norm(key).replace(/\s+/g, '_'); if (L.ends[key]) return key;
  var ks = Object.keys(L.ends), t = G.QL.norm(key + ' ' + (text || ''));
  for (var i = 0; i < ks.length; i++) if (G.QL.norm(L.ends[ks[i]].name) === G.QL.norm(key)) return ks[i];
  for (var j = 0; j < ks.length; j++) if (L.ends[ks[j]].words && L.ends[ks[j]].words.test(t)) return ks[j];
  return ks[0];
};
// [QUEST done=<id> end=<исход>]: outcome, flags and the reward of the line (base reward + the ending's overrides); null removes a base reward
G.QL.finish = function (st, k, key, ch) {
  var q = st.quests[k], L = q && G.QL.get(q.line); if (!L || q.qlPaid) return false;
  var E = G.QL.endKey(L, key, q.outcome), end = L.ends[E]; q.qlPaid = 1; q.end = E; q.stage = L.stages.length;
  q.outcome = end.name + (q.outcome ? ' — ' + q.outcome : '');
  var R = Object.assign({}, L.reward || {}, end.reward || {}), c = st.pc, got = [];
  if (R.gold) { c.gold += R.gold; got.push('+' + R.gold + ' зол.'); }
  if (R.xp) { var ups = G.E.addXP(c, R.xp); got.push('+' + R.xp + ' опыта'); ups.forEach(function (u) { if (ch) ch.push(G.E.upLabel(u)); st.journal.push({ t: 'lvl', s: 'Достигнут уровень ' + u.lvl + ': ' + u.feats.join('; ') }); }); }
  (R.items || []).forEach(function (x) { if (G.R.ITEMS[x.id] && G.E.addItem(c, x.id, x.qty || 1, true)) got.push(G.R.ITEMS[x.id].name + (x.qty > 1 ? ' ×' + x.qty : '')); });
  if (R.magic && G.R.ITEMS[R.magic.id]) { var mi = G.E.addItem(c, R.magic.id, 1, true); if (mi) { mi.bonus = R.magic.bonus || 1; mi.rarity = G.R.BONUS_RARITY[mi.bonus]; if (R.magic.name) mi.mname = R.magic.name; if (R.magic.desc) mi.desc = R.magic.desc; got.push(R.magic.name || G.R.ITEMS[R.magic.id].name); } }
  if (R.trinket) { var ti = G.E.addItem(c, 'q_' + G.uid(), 1, true, { name: R.trinket.name, desc: R.trinket.desc, kind: 'trinket' }); if (ti) got.push(R.trinket.name); }
  st.flags[L.id + '_' + E] = 1; if (L.plague) st.flags.plague_end = E;
  if (ch) ch.push('итог «' + L.title + '»: ' + end.name + (got.length ? ' (' + got.join(', ') + ')' : ''));
  st.journal.push({ t: 'quest', s: L.title + ' — ' + end.name + '.' });
  return true;
};
// a boss named in a stage of an active line, up to its current stage («(gold_prince)» in the stage hint), can be fought
G.QL.bossOk = function (st, k) { return G.QL.active(st).some(function (qk) { var q = st.quests[qk], L = G.QL.get(q.line), n = Math.min(q.stage || 0, L.stages.length - 1); return L.stages.slice(0, n + 1).some(function (S) { return String(S.dm).indexOf('(' + k + ')') >= 0; }); }); };
G.QL.failed = function (st, k) { var q = st.quests[k], L = q && G.QL.get(q.line); if (L) st.flags[L.id + '_failed'] = 1; };
// lines that can be offered here, active lines, rumours of lines elsewhere
G.QL.here = function (st) { var here = G.QL.node(st.region); return G.QL.LINES.filter(function (L) { return G.QL.node(L.region) === here && !G.QL.owner(st, L.id); }); };
G.QL.active = function (st) { return Object.keys(st.quests || {}).filter(function (k) { var q = st.quests[k]; return q && q.line && q.state === 'active' && G.QL.get(q.line); }); };
G.QL.rumours = function (st, n) { var here = G.QL.node(st.region), l = G.QL.LINES.filter(function (L) { return G.QL.node(L.region) !== here && !G.QL.owner(st, L.id); }); if (!l.length) return []; var out = [], s = (st.turn || 0) % l.length; for (var i = 0; i < Math.min(n || 2, l.length); i++) out.push(l[(s + i) % l.length]); return out; };
// the journal's «work people talk about»: lines of places the hero has been to, not taken yet
G.QL.heard = function (st) { return G.QL.LINES.filter(function (L) { return !G.QL.owner(st, L.id) && st.visited && st.visited[L.region]; }); };
G.QL.stageText = function (q) { var L = G.QL.get(q.line); if (!L) return ''; var n = Math.min(q.stage || 0, L.stages.length - 1); return 'этап ' + (n + 1) + ' из ' + L.stages.length + ': ' + L.stages[n].goal; };
// v0.9.5: Сильвестр killed in a fight closes the way to the finale for good (the death register may not know the monster's name)
(function () {
  var _fin = G.C.finish;
  G.C.finish = function (st) {
    var cb = st && st.combat; try { if (cb && (cb.enemies || []).some(function (e) { return e && e.key === 'boss_silvestr' && e.dead; })) st.flags.silvestr_dead = '1'; } catch (x) { if (G.DEBUG) throw x; }
    var res = _fin.apply(this, arguments);
    try { if (st && st.flags && st.flags.silvestr_dead) G.QL.plagueFacts(st); } catch (x) { if (G.DEBUG) throw x; }
    return res;
  };
})();

// ---- v0.9.6: the other «Хроники» lines follow the story too
// the stage number a tag gives: «3», «3 из 4», «этап 4», «4/4»; null = the next stage
G.QL.stageNum = function (to) { if (to == null || to === '' || to === 'next') return null; var m = String(to).match(/\d+/); return m ? Math.max(1, +m[0]) : null; };
// a line's id works wherever its quest key is asked for: [QUEST step=ql_salt] or [QUEST done=salt] reach the line even when the master
// opened it under another id ([QUEST add=salt_job title="Песня девятого горизонта"])
(function () {
  var _key = G.QI.key;
  G.QI.key = function (st, id) {
    var k = _key.apply(this, arguments); if (k || !id || !st || !st.quests) return k; var L = G.QL.match(String(id).trim().toLowerCase(), ''); if (L) return G.QL.owner(st, L.id);
    return G.QL.byTitle(st, id); // [QUEST done="Найти кота вдовы"]: the title instead of the id
  };
})();
// a line's own creature (the Соляная дева, the волколак, the dead prince, the Водяной…) met where its stage is played: {k, L, n, solo}
G.QL.OWN = {};
G.QL.LINES.forEach(function (L) { if (L.plague) return; L.stages.forEach(function (S, i) { (String(S.dm).match(/\(([a-z_]+)\)/g) || []).forEach(function (m) { var k = m.slice(1, -1); if (G.QL.MON[k] && !G.QL.OWN[k]) G.QL.OWN[k] = { line: L.id, n: i }; }); }); });
G.QL.keeper = function (st, key) {
  var o = G.QL.OWN[key]; if (!o || !st) return null; var k = G.QL.owner(st, o.line), q = k && st.quests[k]; if (!q || q.state !== 'active') return null;
  var L = G.QL.get(o.line); if (G.QL.node(st.region) !== G.QL.node(L.stages[o.n].where || L.region)) return null;
  var m = G.R.MONSTERS[key] || {}; return { k: k, L: L, n: o.n, solo: (m.n || 1) === 1 };
};
// a fight with a line's creature: the line is at least at that creature's stage; a solo one is tuned to the hero like a boss (it used to be
// swapped for a ghoul when it was «too strong for the level», and the story's Соляная дева became a ghoul on the screen)
(function () {
  var _start = G.C.start;
  G.C.start = function (st, keys, opts) {
    var cb = _start.apply(this, arguments); if (!cb) return cb;
    try {
      var ch = [];
      cb.enemies.forEach(function (e) {
        var kp = G.QL.keeper(st, e.key); if (!kp) return; e.ql = kp.L.id;
        if (kp.solo && !G.R.MONSTERS[e.key].boss) { var cap = 12 + 9 * st.pc.lvl + G.d(8); if (e.hp > cap) e.hp = e.max = cap; }
        if ((st.quests[kp.k].stage || 0) < kp.n) G.QL.advance(st, kp.k, kp.n + 1, null, ch);
      });
      ch.forEach(function (s) { st.log.push({ t: 'sys', s: s }); });
    } catch (x) { if (G.DEBUG) throw x; }
    return cb;
  };
  // beaten or talked down, a solo creature of the line closes its stage
  var _fin = G.C.finish;
  G.C.finish = function (st) {
    var cb = st && st.combat, done = [];
    try { if (cb && cb.result !== 'dead' && cb.result !== 'fled' && cb.result !== 'defeat') cb.enemies.forEach(function (e) { var kp = e.ql && G.QL.keeper(st, e.key); if (kp && kp.solo && (e.dead || cb.result === 'talked')) done.push(kp); }); } catch (x) { if (G.DEBUG) throw x; }
    var res = _fin.apply(this, arguments);
    try {
      var ch = []; done.forEach(function (kp) { st.flags[kp.L.id + '_beat'] = 1; if ((st.quests[kp.k].stage || 0) < kp.n + 1) G.QL.advance(st, kp.k, Math.min(kp.n + 2, kp.L.stages.length), null, ch); });
      ch.forEach(function (s) { st.log.push({ t: 'sys', s: s }); });
    } catch (x) { if (G.DEBUG) throw x; }
    return res;
  };
})();
// a quest named by its title: the active one first; the exact title, or the start of a long one
G.QL.byTitle = function (st, s) {
  var t = G.QL.norm(s); if (t.length < 4) return ''; var ks = Object.keys(st.quests || {}), hit = '', part = '';
  ks.forEach(function (k) { var q = st.quests[k]; if (!q || typeof q !== 'object') return; var qt = G.QL.norm(q.title); var better = function (cur) { return !cur || (q.state === 'active' && st.quests[cur].state !== 'active'); };
    if (qt === t) { if (better(hit)) hit = k; } else if (t.length >= 8 && qt.length >= 8 && (qt.indexOf(t) === 0 || t.indexOf(qt) === 0) && better(part)) part = k; });
  return hit || part;
};
// a quest already in the journal is not opened a second time: a line under another id (active or finished), a plain quest by its title (active)
G.QL.dupe = function (st, id, title) {
  var L = G.QL.match(id, title); if (L) { var k = G.QL.owner(st, L.id); return k && k !== id ? k : ''; }
  if (st.quests[id]) return ''; var t = G.QL.norm(title || (G.N && G.N.isId && G.N.isId(id) ? G.N.humanize(id) : id)); if (t.length < 4) return '';
  var ks = Object.keys(st.quests || {}); for (var i = 0; i < ks.length; i++) { var q = st.quests[ks[i]]; if (q && q.state === 'active' && G.QL.norm(q.title) === t) return ks[i]; }
  return '';
};
