// a5y_agency: v0.5.6 player agency. No dice for trivial actions, controlled rolls, the master never buys or agrees for the hero.
G.AG = {};
var NL = '(?![а-яёa-z])';
// risky / contested attempts: any of these keeps a [CHECK] (conservative: risk words always win)
G.AG.RISK_RE = new RegExp('(кра(д|ст)|укра|вору|стащ|сре[зж]|обыск|ищу|искать|разыск|взлам|вскры|отмычк|прыг|перепрыг|лез[уть]|залез|карабк|перелез|плыв|переплыв|убега|догон|пряч|спрят|скрыв|скрыт|незамет|бесшумн|тихо|убежд|убеди|уговор|уломат|обман|вру|соврат|солгат|лгу|блеф|угрож|запуг|давлю|надав|подкуп|торгу|сбит[ьи] цен|скидк|атаку|напада|бью|удар|выхват|стреля|метаю|колду|заклина|перевяз|леч[уи] (рану|его|её|раненого)|выслеж|по следам|след[ыа]|ломаю|выбива|выломат|толка|удержива|вырыва|пытаюсь|попыта|попробу|пробую|стараюсь|рискн|рискую|ловушк|тайник|потайн|прислуш|вслуш|вгляд|распозна|вспомина|что я знаю|определ|выпытыва|допрашива|соблазн|танцу|пою|спою|играю на|выступа|прируча|успокаива|осматриваю (рану|тело|труп|замок|сундук|дверь|следы)|изучаю|расшифр|читаю (надпис|руны|свит)|ныря|балансир|бегу)', 'i');
G.AG.TRIVIAL_RE = new RegExp('(подх[оо]ж|подойт|подойд|иду|пойду|пойт|направля|захож|зайт|зайд|вхож|войт|войд|возвраща|отправля|прохож|сажусь|присажива|сесть|осматрива|оглядыва|смотрю|посмотр|разгляд|рассматрива|спрашива|спрос|расспраш|говорю|скажу|сказать|здорова|приветству|интересу|узна[юв]|рассказыва|отвеча|благодар|прощаюсь|жду|ждём|слушаю|кива|улыба|киваю)', 'i');
G.AG.BUY_RE = new RegExp('(купл|купит|покупа|приобрет|беру' + NL + '|возьму|забираю|плачу|заплач|оплач|расплачива|отдаю[^.!?]{0,30}(монет|золот|деньг)|даю[^.!?]{0,30}(монет|золот|деньг)|соглас(ен|на|ны|ен на|на на)|соглаша|по рукам|договорились|сделка|продаю|продам|продат|меняю|обменя|заказыва|закаж|наним|найм|арендую|сниму комнат|снимаю комнат|подкупа|плачу за)', 'i');
G.AG.YES_RE = /^\s*(да|давай|ладно|хорошо|идёт|идет|согласен|согласна|беру|по рукам)[\s.!]*$/i;
G.AG.SHOP_RE = /(что (?:у (?:тебя|вас) )?(?:есть )?(?:на продажу|в продаже|продаёшь|продаешь|продаёте|продаете|продаётся|продается)|что (?:есть|у тебя есть|у вас есть)(?: из товар\S*| купить)?\s*\?|какие (?:у (?:тебя|вас) )?(?:товары|вещи|зелья|товар)|что почём|почём|почем\b|сколько (?:стоит|стоят|просишь)|цен[аыу](?:\s|\?|$)|покажи(?:те)? (?:товар|что есть|свой товар|лавку)|ассортимент|поторговать|торговать|хочу посмотреть товар)/i;
G.AG.ROLL_RE = /^\s*(?:🎲\s*)?(?:бросаю|бросить|бросай|кидаю|кинуть|кидай|бросок|катаю|roll)(?![а-яёa-z])/i;
G.AG.lc = function (t) { return String(t || '').toLowerCase().replace(/ё/g, 'е'); };
G.AG.risky = function (t) { return G.AG.RISK_RE.test(G.AG.lc(t)); };
G.AG.buyIntent = function (t) { var s = G.AG.lc(t); return G.AG.BUY_RE.test(s) || G.AG.YES_RE.test(s); };
G.AG.shopAsk = function (t) { return G.AG.SHOP_RE.test(G.AG.lc(t)) && !G.AG.buyIntent(t); };
G.AG.question = function (t) { return /\?\s*$/.test(String(t || '').trim()) || /^(что|как|где|кто|сколько|почему|зачем|когда|какой|какая|какие|можно ли|есть ли)(?![а-яё])/i.test(G.AG.lc(t).trim()); };
// a plain question, movement, look or talk with no stated risky attempt -> no dice
G.AG.noRoll = function (t) { var s = String(t || ''); if (!s.trim() || G.AG.risky(s)) return false; return G.AG.shopAsk(s) || G.AG.question(s) || G.AG.TRIVIAL_RE.test(G.AG.lc(s)); };
G.AG.rollWord = function (t) { return G.AG.ROLL_RE.test(String(t || '')); };
G.AG.log = function (st, what) { st.agency = st.agency || []; st.agency.push({ turn: st.turn, s: what }); if (st.agency.length > 30) st.agency = st.agency.slice(-30); };
// applied at the end of G.P.validate
G.AG.filter = function (st, out) {
  var inp = st.lastInput || '';
  if (!inp || st.scene) return out;
  if (out.block && out.block.tag === 'CHECK' && G.AG.noRoll(inp)) { out.block = null; out.skipCheck = true; out.rejected.push('CHECK: бросок не нужен — действие без риска'); G.AG.log(st, 'бросок отменён: ' + inp.slice(0, 60)); }
  if (!G.AG.buyIntent(inp)) {
    var hasBuyItem = out.apply.some(function (x) { return x.k === 'item+'; }), hasPay = out.apply.some(function (x) { return x.k === 'gold' && x.n < 0; }), ask = G.AG.shopAsk(inp);
    if ((hasPay && hasBuyItem) || (ask && (hasPay || hasBuyItem))) {
      var drop = out.apply.filter(function (x) { return (x.k === 'gold' && x.n < 0) || x.k === 'item+'; });
      out.apply = out.apply.filter(function (x) { return drop.indexOf(x) < 0; });
      out.rejected.push('покупка отклонена: игрок не говорил, что покупает (только движок или сам игрок решают покупку)'); G.AG.log(st, 'покупка отклонена: ' + inp.slice(0, 60));
    }
  }
  return out;
};
G.AG.DC_LABEL = function (dc) { return dc <= 5 ? 'очень легко' : dc <= 10 ? 'легко' : dc <= 14 ? 'средне' : dc <= 19 ? 'сложно' : dc <= 24 ? 'очень сложно' : 'почти невозможно'; };
// what the roll card shows
G.AG.card = function (st) {
  var p = st.pendingRoll; if (!p) return null; var b = p.b, c = st.pc, R = G.R, label, mod;
  if (b.tag === 'CHECK') { var sk = b.skill && R.SKILLS[b.skill] ? b.skill : null, ab = sk ? R.SKILLS[sk][1] : (b.abil || 'str'); label = sk ? R.SKILLS[sk][0] + ' (' + R.ABIL_SHORT[ab] + ')' : 'Проверка: ' + R.ABIL_RU[ab]; mod = sk ? G.E.skillMod(c, sk) : G.E.abilMod(c, ab); }
  else { label = 'Спасбросок: ' + R.ABIL_RU[b.abil]; mod = G.E.saveMod(c, b.abil); }
  var adv = b.adv > 0 ? 'с преимуществом' : b.adv < 0 ? 'с помехой' : '';
  return { label: label, dc: b.dc, dcLabel: G.AG.DC_LABEL(b.dc), mod: mod, adv: adv, why: b.why || '', save: b.tag === 'SAVE', cancel: b.tag === 'CHECK' && !p.forced, mods: Array.isArray(b.mods) ? b.mods : [], dc0: b.dc0 };
};

// v0.5.7: dialogue agency — the master must not put words or promises into the hero's mouth unless the player wrote speech
G.AG.SPEECH_IN = /(говорю|скажу|сказать|говорить|спрашиваю|спрошу|спросить|отвечаю|отвечу|ответить|кричу|шепчу|прошу|попросить|предлагаю|обещаю|соглашаюсь|рассказываю|расспрашиваю|зову|окликаю|здороваюсь|благодарю|«|"|:|—|-\s)/;
G.AG.SPEECH_OUT = /^\s*(?:и\s+|тогда\s+|затем\s+)?ты\s+(?:тихо\s+|громко\s+|негромко\s+|твёрдо\s+|твердо\s+)?(говоришь|отвечаешь|произносишь|бросаешь|соглашаешься|обещаешь|спрашиваешь|выпаливаешь|шепчешь|кричишь|рассказываешь|заявляешь|предлагаешь|клянёшься|клянешься)(?![а-яё])[^.!?…]*?[:«"—]/i;
G.AG.SPEECH_TAG = /[,!?…]\s*—\s*(говоришь|отвечаешь|произносишь|бросаешь|шепчешь|кричишь|соглашаешься|обещаешь)\s+ты(?![а-яё])/i;
G.AG.speechGuard = function (st, prose) {
  var inp = String(st.lastInput || ''); if (!prose || G.AG.SPEECH_IN.test(G.AG.lc(inp)) || st.scene) return prose;
  var lines = String(prose).split('\n'), cut = 0;
  var outLines = lines.map(function (line) {
    if (G.AG.SPEECH_TAG.test(line) && /^\s*—/.test(line)) { cut++; return ''; }
    var parts = line.split(/(?<=[.!?…»])\s+(?=[А-ЯЁ«—])/), merged = [];
    parts.forEach(function (p) { var l = merged[merged.length - 1]; if (l !== undefined && (l.split('«').length - l.split('»').length) > 0) merged[merged.length - 1] = l + ' ' + p; else merged.push(p); });
    var kept = merged.filter(function (sn) { if (G.AG.SPEECH_OUT.test(sn)) { cut++; return false; } return true; });
    return kept.join(' ');
  });
  if (!cut) return prose; var out = outLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (out.length < 8) return prose; G.AG.log(st, 'реплика за героя убрана (' + cut + ')'); return out;
};
