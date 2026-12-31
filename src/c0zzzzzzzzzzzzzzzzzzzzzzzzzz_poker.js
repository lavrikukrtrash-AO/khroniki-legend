// c0zzzzzzzzzzzzzzzzzzzzzzzzzz_poker: v0.9.15 the hold'em table on screen.
//  - In «🎲 Корчма» the fifth game «🃏 Техасский холдем»: the table (blinds and the cap), who sits down (up to five of the residents
//    here: how they play, what they bring), the buy-in, a link to the rules; «Сесть за стол».
//  - The table: the residents' seats (face, chips, bet, the button and the blinds, their last move, their cards face down or shown at
//    showdown, what the hero read in their faces), the board, the pot, the hero's cards and best hand; the moves (пас, чек/колл,
//    ставка/рейз with a slider and quick sizes, ва-банк), «Прочитать стол», «Карта из рукава»; between hands the result, the next
//    hand, the top-up and «Встать из-за стола». ✕ in the middle of a hand asks first: the chips already bet stay in the pot.
(function () {
var esc = G.esc, PK = G.PK, TG = G.TG, FK = G.FK; if (!PK || !G.UI || !G.UI.tavern) return;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var B = function (attrs, label, why, cls, style) { return '<button class="btn small' + (cls ? ' ' + cls : '') + '" ' + attrs + (why ? ' disabled title="' + esc(why) + '"' : '') + ' style="margin:4px 6px 0 0;min-height:0;padding:6px 12px;' + (style || '') + '">' + label + '</button>'; };
var ON = ';border-color:#e8c27a;background:#2a2218;color:#e8cfa0';
var SKILL = ['новичок', 'новичок', 'так себе', 'умеет', 'игрок', 'хитрый игрок', 'шулер-мастер'];
var VS = function (s) { return String(s).replace(/([♠♥♦♣])/g, '$1\uFE0E'); };
// a card: c ≥ 0 the face, -1 its back, null an empty place on the board
G.UI.pkCard = function (c, sz) {
  var W = { s: 24, m: 34, l: 46 }[sz || 'm'], H = Math.round(W * 1.4), fs = { s: 11, m: 14, l: 18 }[sz || 'm'], base = 'display:inline-flex;flex-direction:column;align-items:center;justify-content:center;vertical-align:middle;width:' + W + 'px;height:' + H + 'px;margin:0 2px;border-radius:' + (W > 30 ? 6 : 4) + 'px;';
  if (c == null) return '<span class="pkc pke" style="' + base + 'border:1px dashed #5a4a36;opacity:.6"></span>';
  if (c < 0) return '<span class="pkc pkb" style="' + base + 'background:repeating-linear-gradient(45deg,#5a1616 0 3px,#2c0a0a 3px 6px);border:1px solid #9a6a42;box-shadow:0 1px 2px #000a"></span>';
  var r = PK.RANKS[PK.rank(c) - 2], su = PK.SUITS[PK.suit(c)];
  return '<span class="pkc" data-card="' + r + su + '" style="' + base + 'background:#efe6d2;border:1px solid #6b5a3e;color:' + (PK.red(c) ? '#b3261e' : '#1b1b1b') + ';font:700 ' + fs + 'px/1 Georgia,\'Times New Roman\',serif;box-shadow:0 1px 3px #000c">' + r + '<span style="font-size:1.1em;margin-top:1px">' + su + '\uFE0E</span></span>';
};
G.UI._pk = { lv: 'low', ids: null, buy: 0 };
G.UI._pkp = { amt: 0, hand: -1 };

// ---------------------------------------------------------------- the tavern: the fifth game
var _setup = G.UI.tgSetupHtml; G.UI.tgSetupHtml = function (st) {
  var U = G.UI._tg; if (U.kind !== 'poker') return _setup.apply(this, arguments);
  var html = _setup.apply(this, arguments), at = html.indexOf('<h3 style="margin:10px 0 4px">С кем</h3>'), out = at >= 0 ? html.slice(0, at) : html; if (at < 0) return out;
  var P = G.UI._pk, c = st.pc; if (!PK.LEVELS[P.lv]) P.lv = 'low';
  out += '<h3 style="margin:10px 0 4px">Стол</h3><div data-pklevels>' + PK.LEVEL_KEYS.map(function (k) { var L = PK.LEVELS[k], w = PK.can(st, k), on = P.lv === k;
    return '<button class="btn small" data-pklv="' + k + '"' + (w.ok ? '' : ' disabled title="' + esc(w.why) + '"') + ' style="display:block;width:100%;text-align:left;margin:4px 0;padding:6px 10px;min-height:0' + (on ? ON : '') + '"><b>' + esc(L.ru) + '</b> · блайнды ' + L.sb + '/' + L.bb + ' · взнос до ' + L.cap + ' зол.<br><span class="muted" style="font-size:.84em">' + esc(w.ok ? L.fx : cap(w.why)) + '</span></button>'; }).join('') + '</div>';
  var ops = PK.opps(st, P.lv), okIds = ops.filter(function (o) { return o.ok; }).map(function (o) { return o.p.id; });
  if (!Array.isArray(P.ids)) P.ids = okIds.slice(0, 3); P.ids = P.ids.filter(function (id) { return okIds.indexOf(id) >= 0; }).slice(0, PK.MAXOPP);
  out += '<h3 style="margin:10px 0 4px">Кто сядет <span class="muted" style="font-size:.7em">(до ' + PK.MAXOPP + ', выбрано ' + P.ids.length + ')</span></h3>';
  out += ops.map(function (o) { var p = o.p, on = P.ids.indexOf(p.id) >= 0, sk = PK.skill(p), why = o.ok ? (!on && P.ids.length >= PK.MAXOPP ? 'за столом нет мест' : '') : o.why;
    return '<button data-pkseat="' + esc(p.id) + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + ' class="btn small" style="display:flex;gap:8px;align-items:center;width:100%;text-align:left;margin:4px 0;padding:5px 8px;min-height:0' + (on ? ON : '') + '"><span style="flex:none;width:18px;text-align:center">' + (on ? '✓' : '') + '</span><span style="flex:none;line-height:0">' + G.UI.npcFace({ name: p.n }, 32) + '</span><span style="flex:1;min-width:0;font-size:.86em"><b>' + esc(G.UI.tgName(st, p)) + '</b>' + (FK.met(st, p) ? ' <span class="muted">· ' + esc(p.r) + '</span>' : '') + '<br><span class="muted">' + SKILL[G.clamp(sk + 1, 0, 6)] + (o.ok ? ' · принесёт ' + o.chips + ' зол.' : ' · ' + esc(o.why)) + '</span></span></button>'; }).join('');
  var buys = PK.buys(st, P.lv); if (buys.indexOf(P.buy) < 0) P.buy = buys.length ? buys[Math.min(1, buys.length - 1)] : 0;
  out += '<h3 style="margin:10px 0 4px">Взнос <span class="muted" style="font-size:.7em">(у тебя ' + (c.gold || 0) + ' зол.)</span></h3><div data-pkbuys>' + (buys.length ? buys.map(function (v) { return B('data-pkbuy="' + v + '"', v + ' зол.', '', '', P.buy === v ? ON.slice(1) : ''); }).join('') : note('Не хватает денег даже на малый взнос.')) + '</div>';
  out += note('Две карты в руку, пять на стол; ставки без лимита, побочные банки при ва-банке. Фишки — твоё золото: встанешь — вернутся в кошель. Можно «прочитать стол» и рискнуть «картой из рукава».') + B('data-cx="rules:poker"', '📖 Правила и комбинации');
  var why = !PK.can(st, P.lv).ok ? PK.can(st, P.lv).why : !P.ids.length ? 'выбери, с кем играть' : !P.buy ? 'не хватает денег' : '';
  out += '<button class="btn" data-pksit="1" style="width:100%;margin-top:10px"' + (why ? ' disabled' : '') + '>🃏 Сесть за стол</button>' + (why ? '<div class="muted" style="font-size:.78em;color:#c9a27a;margin-top:4px">' + esc(cap(why)) + '</div>' : '');
  return out;
};
var _tav = G.UI.tavern; G.UI.tavern = function (kind, vs) {
  var st = G.UI.st; if (st && st.poker) return G.UI.poker();
  var m = _tav.apply(this, arguments); if (!m) return m; var body = m.querySelector('.scroll') || m;
  body.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pklv],[data-pkseat],[data-pkbuy],[data-pksit],[data-cx]'); if (!b || b.disabled || G.UI._tg.kind !== 'poker') return; var P = G.UI._pk;
    if (b.dataset.cx) { if (G.UI.codex) G.UI.codex(b.dataset.cx); return; }
    if (b.dataset.pklv) { P.lv = b.dataset.pklv; P.ids = null; P.buy = 0; }
    if (b.dataset.pkseat) { var id = b.dataset.pkseat, i = (P.ids || []).indexOf(id); P.ids = P.ids || []; if (i >= 0) P.ids.splice(i, 1); else if (P.ids.length < PK.MAXOPP) P.ids.push(id); }
    if (b.dataset.pkbuy) P.buy = +b.dataset.pkbuy;
    if (b.dataset.pksit) { var r = PK.sit(st, { lv: P.lv, ids: P.ids, buy: P.buy }); if (!r.ok) { G.UI.toast(cap(r.why)); return; } m.remove(); G.DM.autosave(st); if (G.UI.renderTop) G.UI.renderTop(); G.UI.poker(); return; }
    var kb = body.querySelector('[data-tgk="poker"]'); if (kb) kb.click();
  });
  return m;
};

// ---------------------------------------------------------------- the table
G.UI.pkHtml = function (st) {
  var T = st.poker; if (!T) return ''; var L = PK.LEVELS[T.lv], hi = PK.hero(T), H = T.seats[hi], lg = PK.legal(st), U = G.UI._pkp, c = st.pc, out = '';
  var win = {}; if (T.res) T.res.pots.forEach(function (p) { var share = Math.floor(p.amt / p.win.length); p.win.forEach(function (i) { win[i] = (win[i] || 0) + share; }); });
  var badge = function (i) { var b = []; if (T.street !== 'idle' && i === T.dealer) b.push('Д'); if (T.street !== 'idle' && T.street !== 'done' && i === T.sbI) b.push('МБ'); if (T.street !== 'idle' && T.street !== 'done' && i === T.bbI) b.push('ББ');
    return b.map(function (x) { return '<span style="display:inline-block;font-size:.72em;padding:0 4px;margin-left:3px;border:1px solid #c9a27a;border-radius:8px;color:#e8cfa0">' + x + '</span>'; }).join(''); };
  out += '<div class="muted" style="font-size:.8em" data-pkhead>«' + esc(L.ru) + '» · блайнды ' + T.sb + '/' + T.bb + ' · раздача ' + T.hand + ' · в кошеле ' + (c.gold || 0) + ' зол.</div>';
  out += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px" data-pkseats>' + T.seats.map(function (s, i) { if (i === hi) return ''; var p = FK.byId(st, s.id), w = win[i];
    var cards = s.cards.length ? s.cards.map(function (x) { return G.UI.pkCard(s.show ? x : -1, 's'); }).join('') : '';
    var stat = s.out ? 'ушёл' + (p && p.g === 'f' ? 'а' : '') + ' из-за стола' : s.last || '';
    return '<div class="card" data-pkopp="' + i + '" style="padding:5px 6px;margin:0;font-size:.8em;line-height:1.35;' + (s.out ? 'opacity:.4;' : s.fold ? 'opacity:.6;' : '') + (w ? 'border-color:#e8c27a;box-shadow:0 0 8px #e8c27a55;' : '') + '">' +
      '<div style="display:flex;gap:5px;align-items:center"><span style="flex:none;line-height:0">' + G.UI.npcFace({ name: s.n }, 28) + '</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(s.n) + '"><b>' + esc(p ? p.f : s.n) + '</b>' + badge(i) + '</span></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:3px"><span>' + cards + '</span><span style="text-align:right">🪙 ' + s.stack + (s.bet ? '<br><span style="color:#e8c27a">ставка ' + s.bet + '</span>' : '') + '</span></div>' +
      '<div class="muted" style="min-height:1.2em">' + esc(stat) + (w ? ' <b style="color:#9fd09a">+' + w + '</b>' : '') + (T.res && T.res.hands[i] ? '<br>' + esc(T.res.hands[i]) : '') + '</div>' +
      (T.read && T.read.who[i] ? '<div style="color:#c9a27a">👁 ' + esc(T.read.who[i]) + '</div>' : '') + '</div>'; }).join('') + '</div>';
  var bets = T.seats.reduce(function (a, s) { return a + s.bet; }, 0), pot = PK.pot(T);
  out += '<div style="text-align:center;margin:10px 0 4px;padding:8px 0;border-radius:40px;background:radial-gradient(ellipse at center,#1d3322 0%,#132018 70%,transparent 100%)" data-pkboard>' + [0, 1, 2, 3, 4].map(function (k) { return G.UI.pkCard(T.board[k] != null ? T.board[k] : null, 'm'); }).join('') +
    '<div style="font-size:.86em;margin-top:4px" data-pkpot>' + (T.street === 'done' || T.street === 'idle' ? (T.res ? 'Банк разыгран' : 'Ждут раздачи') : 'Банк: <b>' + pot + '</b>' + (bets ? ' <span class="muted">(на кону в этом круге ' + bets + ')</span>' : '')) + '</div></div>';
  var hn = H.cards.length ? PK.eval(H.cards.concat(T.board)).name : '';
  out += '<div class="card" style="padding:6px 8px;margin:0;' + (win[hi] ? 'border-color:#e8c27a;box-shadow:0 0 8px #e8c27a55;' : '') + (H.fold ? 'opacity:.7;' : '') + '" data-pkme><div style="display:flex;gap:8px;align-items:center"><span data-pkmycards>' + (H.cards.length ? H.cards.map(function (x) { return G.UI.pkCard(x, 'l'); }).join('') : G.UI.pkCard(null, 'l') + G.UI.pkCard(null, 'l')) + '</span>' +
    '<span style="flex:1;font-size:.86em;line-height:1.45"><b>Ты</b>' + badge(hi) + '<br>🪙 ' + H.stack + (H.bet ? ' · <span style="color:#e8c27a">ставка ' + H.bet + '</span>' : '') + (hn ? '<br><span style="color:#e8cfa0" data-pkhand>' + esc(cap(hn)) + '</span>' : '') + (H.fold && T.street !== 'idle' ? '<br><span class="muted">ты сбросил' + (c.gender === 'f' ? 'а' : '') + ' карты</span>' : '') + (win[hi] ? '<br><b style="color:#9fd09a">+' + win[hi] + '</b>' : '') + '</span></div></div>';
  if (lg) {
    if (U.hand !== T.hand + ':' + T.street) { U.hand = T.hand + ':' + T.street; U.amt = lg.raise ? lg.raise.min : 0; }
    var callLabel = lg.check ? 'Чек' : lg.toCall >= H.stack ? 'Ва-банк ' + lg.toCall : 'Колл ' + lg.toCall;
    out += '<div style="margin-top:8px" data-pkacts>' + B('data-pka="fold"', 'Пас') + B('data-pka="' + (lg.check ? 'check' : 'call') + '"', callLabel, '', 'red');
    if (lg.raise) { U.amt = G.clamp(U.amt || lg.raise.min, lg.raise.min, lg.raise.max);
      out += '<div class="card" style="padding:6px 8px;margin:6px 0 0"><div style="display:flex;align-items:center;gap:8px"><input type="range" id="pkAmt" min="' + lg.raise.min + '" max="' + lg.raise.max + '" step="1" value="' + U.amt + '" style="flex:1"><b id="pkAmtV" style="min-width:3em;text-align:right">' + U.amt + '</b></div>' +
        '<div>' + B('data-pkq="min"', 'мин') + B('data-pkq="half"', '½ банка') + B('data-pkq="pot"', 'банк') + B('data-pkq="max"', 'всё') + '</div>' +
        B('data-pka="raise"', (lg.bet ? 'Поставить ' : 'Повысить до ') + '<span id="pkAmtB">' + U.amt + '</span>', '', 'red', 'width:100%;margin-right:0') + '</div>'; }
    else out += B('data-pka="allin"', 'Ва-банк ' + (H.bet + H.stack));
    out += '<div style="margin-top:4px">' + B('data-pkw="read"', '👁 Прочитать стол', T.read ? 'в этой раздаче уже' : '') + (T.street === 'pre' ? B('data-pkw="sleeve"', '🂠 Карта из рукава', T.sleeve ? 'в этой раздаче уже пробовал' + (c.gender === 'f' ? 'а' : '') : '') : '') + '</div></div>';
  } else {
    if (T.res) out += '<div class="card" style="padding:8px 10px;margin:8px 0 0;text-align:center;border-color:#c9a27a;font-size:.88em" data-pkres>' + T.res.pots.map(function (p, k) { return (T.res.pots.length > 1 ? (k ? 'Побочный банк ' : 'Основной банк ') : 'Банк ') + p.amt + ' — ' + p.win.map(function (i) { return i === hi ? '<b style="color:#9fd09a">тебе</b>' : esc(PK.nm(st, T, i)); }).join(' и ') + (p.win.length > 1 ? ' пополам' : '') + (T.res.hands[p.win[0]] ? ' <span class="muted">(' + esc(T.res.hands[p.win[0]]) + ')</span>' : ''); }).join('<br>') + '</div>';
    if (T.caught) out += '<div class="card" style="padding:8px 10px;margin:8px 0 0;text-align:center;border-color:#e0716a;color:#e0716a" data-pkscandal>«Шулер!» Стол вскочил, твои фишки остались на нём.</div>';
    var room = T.cap - H.stack, canRe = !T.caught && room > 0 && (c.gold || 0) > 0;
    out += '<div style="display:flex;flex-wrap:wrap;margin-top:6px" data-pkbetween>' + (!T.over && H.stack > 0 ? B('data-pkn="1"', T.hand ? '▶ Следующая раздача' : '▶ Первая раздача', '', 'red') : '') +
      (canRe ? B('data-pkrb="1"', 'Докупиться (+' + Math.min(room, c.gold || 0) + ')') : '') + B('data-pkl="1"', 'Встать из-за стола') + '</div>';
    if (T.over && !T.caught) out += note(T.seats.every(function (s) { return s.id === 'hero' || s.out || s.stack <= 0; }) ? 'Соперники разорены — стол твой. Пора вставать.' : 'Стол разошёлся.');
    else if (H.stack <= 0 && !T.caught) out += note('Фишки кончились: докупись или вставай.');
  }
  out += '<div class="card" style="padding:6px 10px;margin-top:8px;font-size:.8em;line-height:1.5;max-height:180px;overflow:auto" data-pklog>' + T.log.slice(-12).map(function (l) { return '<div' + (/^— Раздача/.test(l) ? ' style="color:#e8cfa0;margin-top:3px"' : '') + '>' + esc(VS(l)) + '</div>'; }).join('') + '</div>';
  return out;
};
G.UI.poker = function () {
  var st = G.UI.st; if (!st || !st.poker) return null; var T = st.poker;
  document.querySelectorAll('.modal.pokerm,.modal.tavernm').forEach(function (x) { x.remove(); });
  var m = G.UI.modal('🃏 Холдем · ' + cap(T.place || 'корчма'), ''); m.classList.add('pokerm'); var body = m.querySelector('.scroll') || m;
  var draw = function () { if (!st.poker) { m.remove(); return; } body.innerHTML = G.UI.pkHtml(st); var lg = body.querySelector('[data-pklog]'); if (lg) lg.scrollTop = lg.scrollHeight;
    var r = body.querySelector('#pkAmt'); if (r) r.oninput = function () { G.UI._pkp.amt = +r.value; body.querySelector('#pkAmtV').textContent = r.value; body.querySelector('#pkAmtB').textContent = r.value; }; };
  var done = function (r) { if (r && !r.ok) G.UI.toast(cap(r.why || 'не вышло')); G.DM.autosave(st); if (G.UI.renderTop) G.UI.renderTop(); draw(); };
  var leave = function () { var r = PK.leave(st); m.remove(); G.DM.autosave(st); if (r.ok) G.UI.toast(r.line, 4500); if (G.UI.renderGame) G.UI.renderGame(); };
  var X = m.querySelector('[data-x]'); X.onclick = function () { var t = st.poker; if (!t) { m.remove(); return; } var mid = t.street !== 'idle' && t.street !== 'done' && !PK.H(t).fold && PK.H(t).in > 0;
    if (mid) G.UI.confirm('Встать посреди раздачи? Поставленные ' + PK.H(t).in + ' зол. останутся в банке.', leave); else leave(); };
  body.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled || !st.poker) return; var d = b.dataset, T2 = st.poker;
    if (d.pka) { var lg = PK.legal(st); done(PK.act(st, d.pka, d.pka === 'raise' ? G.UI._pkp.amt : undefined)); return; }
    if (d.pkq) { var g = PK.legal(st); if (!g || !g.raise) return; var after = g.pot + g.toCall, v = d.pkq === 'min' ? g.raise.min : d.pkq === 'max' ? g.raise.max : T2.high + (d.pkq === 'half' ? Math.round(after / 2) : after);
      G.UI._pkp.amt = G.clamp(v, g.raise.min, g.raise.max); draw(); return; }
    if (d.pkw === 'read') { done(PK.readTable(st)); return; }
    if (d.pkw === 'sleeve') { G.UI.confirm('Подсунуть карту из рукава? Поймают — шулерство: фишки останутся на столе, стража узнает.', function () { done(PK.sleeveCard(st)); }); return; }
    if (d.pkn) { done(PK.deal(st)); return; }
    if (d.pkrb) { done(PK.rebuy(st)); return; }
    if (d.pkl) { leave(); return; }
  });
  draw(); return m;
};
})();
