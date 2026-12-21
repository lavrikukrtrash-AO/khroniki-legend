// c0zzzzzzzzzz_dark: v0.6.4 dark powers in the UI — the «Тьма» tab of the journal (скверна, dark gifts, sects with their rites and
// actions), a «☾ Тьма» button on the sheet, «☾ Дар» among the combat buttons.
(function () {
var esc = G.esc, DK = G.DK;
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var card = function (title, sub, btns) { return '<div class="card" style="display:flex;gap:8px;align-items:center;padding:8px 10px"><div style="flex:1;min-width:0"><b>' + esc(title) + '</b><br><span class="muted" style="font-size:.82em">' + esc(sub) + '</span></div>' + (btns || '') + '</div>'; };
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var btn = function (attr, val, label, off, red) { return '<button class="btn small' + (red ? ' red' : '') + '" data-' + attr + '="' + esc(val) + '"' + (off ? ' disabled' : '') + ' style="margin:4px 4px 0 0">' + label + '</button>'; };
// what the hero says when a sect button is pressed (the master plays it out)
G.UI.darkSay = function (st, sid, act) {
  var S = DK.SECTS[sid], s = DK.sect(st, sid), c = st.pc, f = function (m, w) { return G.GN.f(c, m, w, m); };
  switch (act) {
    case 'seek': return 'Осторожно расспрашиваю о «' + S.name + '»: где они собираются и как к ним подойти.';
    case 'join': return 'Иду к «' + S.name + '» и прошу принять меня к ним. ' + f('Готов', 'Готова') + ' пройти их испытание и заплатить их цену.';
    case 'report': return 'Иду к инквизиции и рассказываю всё, что знаю о «' + S.name + '».';
    case 'destroy': return 'Хочу покончить с «' + S.name + '»' + (DK.isIn(s) ? ': веду людей к их логову — ' + S.lair : ': ищу их логово') + '.';
    case 'rank': return 'Прошу у «' + S.name + '» нового испытания, чтобы подняться выше.';
    case 'lead': return 'Бросаю вызов главе «' + S.name + '»: отныне секта пойдёт за мной.';
    case 'leave': return 'Говорю «' + S.name + '», что ухожу от них и больше им не служу.';
    case 'peace': return 'Ищу способ помириться с «' + S.name + '»: предлагаю плату и службу.';
    case 'gather': return 'Созываю «' + S.name + '» на тайное сборище и говорю, чего хочу от них.';
  }
  return '';
};
G.UI.sectCard = function (st, sid, inCombat) {
  var S = DK.SECTS[sid], s = DK.sect(st, sid), c = st.pc; if (!s) return '';
  var cls = s.st === 'enemy' ? ' bad' : DK.isIn(s) ? ' good' : '', b = [], h = '';
  h += '<div class="card" data-sect="' + sid + '"><b>☾ ' + esc(S.name) + '</b> <span class="chip' + cls + '">' + esc(DK.STATES[s.st]) + '</span>' + (s.st !== 'rumor' && s.st !== 'gone' ? ' <span class="muted" style="font-size:.8em">расположение ' + G.sgn(s.fav) + '</span>' : '');
  h += '<div class="muted" style="font-size:.8em;margin-top:2px">' + esc(cap(S.short)) + ' · ' + esc(DK.where(S)) + '</div>';
  if (s.st === 'rumor') { h += '<p style="margin:6px 0 0;font-size:.9em">Слух: ' + esc(S.rumor) + '.</p>'; b.push(btn('dksay', sid + ':seek', 'Расспросить')); }
  else if (s.st === 'gone') h += '<p class="muted" style="margin:6px 0 0;font-size:.9em">Секта разгромлена. ' + esc(cap(S.short)) + ' лишилась своих рук в этих краях.</p>';
  else {
    h += '<p style="margin:6px 0 0;font-size:.9em"><b>Во что верят:</b> ' + esc(S.creed) + '.<br><b>Знаки:</b> ' + esc(S.signs) + '.</p>';
    if (DK.isIn(s)) {
      var dead = G.DT && G.DT.find(st, S.leader.name), nx = s.st === 'led' ? null : S.gifts[s.rank];
      h += '<p style="margin:6px 0 0;font-size:.9em"><b>Ранг:</b> «' + esc(DK.rankName(c, S, s.rank)) + '» (' + s.rank + '/4)' + (nx ? ' · следующий дар — «' + esc(nx.name) + '» на ранге «' + esc(DK.rankName(c, S, s.rank + 1)) + '»' : '') + '<br><b>Логово:</b> ' + esc(S.lair) + '.<br><b>Глава:</b> ' + (s.st === 'led' ? 'ты' : esc(S.leader.name) + ', ' + esc(G.NP.yearsRu ? G.NP.yearsRu(S.leader.age) : S.leader.age) + (dead ? ' — † мёртв(а)' : '')) + '<br><b>Чего хотят:</b> ' + esc(S.wants) + '.</p>';
      if (!inCombat) {
        h += '<div class="lklbl" style="margin-top:8px">Обряды (раз в день каждый)</div>';
        Object.keys(DK.RITES).forEach(function (k) { var R0 = DK.RITES[k], done = s.rites[k] === (st.day || 1), lab = R0[0] + (k === 'offering' ? ' (' + DK.offerCost(st, sid) + ' зол.)' : k === 'blood' ? ' (' + DK.bloodCost(c) * 2 + ' хитов)' : k === 'vision' ? ' (чёрная свеча)' : '');
          b.push(btn('dkrite', sid + ':' + k, esc(lab), done || (k === 'offering' && (c.gold || 0) < DK.offerCost(st, sid)) || (k === 'blood' && c.hp <= DK.bloodCost(c) * 2) || (k === 'vision' && !G.E.findItem(c, 'black_candle')))); });
        h += '<div>' + b.join('') + '</div>' + note(Object.keys(DK.RITES).map(function (k) { return DK.RITES[k][0] + ': ' + DK.RITES[k][1]; }).join(' · ')); b = [];
        if (s.st === 'member' && s.rank < 3) b.push(btn('dksay', sid + ':rank', 'Просить испытания'));
        if (s.st === 'member' && s.rank >= 2) b.push(btn('dksay', sid + ':lead', 'Бросить вызов главе'));
        if (s.st === 'led') b.push(btn('dksay', sid + ':gather', 'Созвать сборище'));
        b.push(btn('dksay', sid + ':leave', 'Порвать с ними')); b.push(btn('dksay', sid + ':report', 'Сдать инквизиции'));
      }
    } else if (!inCombat) {
      if (s.st === 'known') b.push(btn('dksay', sid + ':join', 'Просить посвящения', false, true));
      if (s.st === 'enemy') b.push(btn('dksay', sid + ':peace', 'Искать мира'));
      b.push(btn('dksay', sid + ':report', 'Донести инквизиции')); b.push(btn('dksay', sid + ':destroy', 'Выступить против'));
    }
  }
  if (b.length && !inCombat) h += '<div style="margin-top:4px">' + b.join('') + '</div>';
  return h + '</div>';
};
G.UI.darkTab = function (st) {
  var c = st.pc, h = DK.hero(c), t = DK.tier(c), T = DK.TIERS[t], inCombat = !!st.combat, out = '';
  out += '<h3>Скверна</h3><div class="card" data-dkcorr><div style="display:flex;justify-content:space-between;align-items:baseline"><b>☾ ' + esc(cap(T.name)) + '</b><span class="muted">' + h.corr + '/100</span></div>' +
    '<div style="height:8px;border:1px solid var(--line2,#3f3748);margin:7px 0;position:relative"><div style="position:absolute;left:0;top:0;bottom:0;width:' + h.corr + '%;background:var(--acc,#961a23)"></div>' + [20, 40, 60, 80].map(function (p) { return '<div style="position:absolute;left:' + p + '%;top:-3px;bottom:-3px;border-left:1px solid var(--bone2,#bcb09b);opacity:.5"></div>'; }).join('') + '</div>' +
    '<div style="font-size:.86em">' + esc(cap(T.fx)) + '.</div>' + (t < 4 ? '<div class="muted" style="font-size:.8em;margin-top:4px">Дальше — «' + esc(DK.TIERS[t + 1].name) + '» с ' + DK.TIERS[t + 1].at + ': ' + esc(DK.TIERS[t + 1].fx) + '.</div>' : '') +
    (h.corr && !inCombat ? '<div>' + btn('dkclean', 'water', '✧ Омыться святой водой', !G.E.findItem(c, 'holy_water')) + btn('dkclean', 'seek', '✧ Искать очищения') + '</div>' : '') + '</div>';
  out += note('Скверна растёт от тёмных даров, обрядов и договоров, тянет мировоззрение ко злу, и её чуют жрецы и инквизиция. Пока она не дошла до «тени», за долгие отдыхи сходит сама; глубже — только очищение: святая вода, жрец, святыня, обряд знахарки.');
  out += '<h3>Тёмные дары</h3>';
  if (!h.gifts.length) out += note('Даров пока нет. Их дают секты своим (за посвящение и новые ранги), договор с тёмной силой или чёрный гримуар.');
  else {
    out += note('Сила — как у заклинания <b>' + DK.power(c) + ' круга</b>, от характеристики «' + esc(G.R.ABIL_RU[DK.abil(c)]) + '». Зарядов: <b>' + (c.res.dk || 0) + '/' + DK.max(c) + '</b>, они возвращаются после долгого отдыха. Каждый призыв добавляет 2 скверны.');
    out += h.gifts.map(function (gid) { var g = DK.GIFTS[gid]; return card(g.name + ' · ' + DK.SECTS[g.sect].short, DK.says(c, gid) + ' — ' + g.desc, !inCombat ? '<button class="btn small" data-dkuse="' + gid + '"' + ((c.res.dk || 0) <= 0 ? ' disabled' : '') + '>Призвать</button>' : ''); }).join('');
  }
  if (G.E.findItem(c, 'grimoire_dark') && !inCombat) out += '<button class="btn" data-dkgrim="1" style="margin-top:6px">📕 Читать чёрный гримуар</button>';
  out += '<h3>Культы и секты</h3>';
  var pri = { led: 0, member: 1, enemy: 2, known: 3, rumor: 4, gone: 5 }, ids = DK.IDS.filter(function (sid) { return DK.sect(st, sid); }).sort(function (a, b) { return pri[DK.sect(st, a).st] - pri[DK.sect(st, b).st]; });
  if (!ids.length) out += note('О тайных сектах пока ничего не слышно. Слухи придут сами, когда окажешься в их краях.');
  out += ids.map(function (sid) { return G.UI.sectCard(st, sid, inCombat); }).join('');
  var hid = DK.IDS.length - ids.length; if (hid > 0) out += note('Ещё ' + hid + ' ' + (hid === 1 ? 'тайна ждёт' : hid < 5 ? 'тайны ждут' : 'тайн ждут') + ' в других краях.');
  return out;
};
G.UI.darkBind = function (m) {
  var st = G.UI.st, c = st.pc, re = function () { G.DM.autosave(st); G.UI.renderTop(); G.UI.renderGame(); G.UI.journal('dark'); };
  var say = function (r) { if (!r.ok) { G.UI.toast(r.why); return false; } if (r.say) { st.log.push({ t: 'sys', s: r.say }); G.UI.toast(r.say, 3600); } return true; };
  var send = function (text) { G.DM.autosave(st); G.UI.closeModals(); G.UI.send(text); };
  m.querySelectorAll('[data-dksay]').forEach(function (b) { b.onclick = function () { var p = b.dataset.dksay.split(':'), t = G.UI.darkSay(st, p[0], p[1]); if (t) send(t); }; });
  m.querySelectorAll('[data-dkuse]').forEach(function (b) { b.onclick = function () { var r = DK.useOutside(st, b.dataset.dkuse); if (!say(r)) return; if (r.send) send(r.send); else re(); }; });
  m.querySelectorAll('[data-dkrite]').forEach(function (b) { b.onclick = function () { var p = b.dataset.dkrite.split(':'), go = function (target) { var r = DK.rite(st, p[0], p[1], { target: target }); if (!say(r)) return; if (r.send) send(r.send); else re(); };
    if (p[1] !== 'curse') return go('');
    var ppl = []; try { G.NP.known(st).forEach(function (e) { if (e && e.name && !(G.DT && G.DT.find(st, e.name)) && !(G.PT && G.PT.find(st, e.name))) ppl.push([e.name, e.name]); }); } catch (x) { }
    G.UI.pick('Кого проклясть?', [['Следующего врага в бою', '']].concat(ppl.slice(0, 12)), go); }; });
  m.querySelectorAll('[data-dkclean]').forEach(function (b) { b.onclick = function () { if (b.dataset.dkclean === 'seek') return send('Ищу того, кто снимет с меня скверну: жреца, святыню или знающую знахарку.'); if (say(DK.holyWater(st))) re(); }; });
  m.querySelectorAll('[data-dkgrim]').forEach(function (b) { b.onclick = function () { if (say(DK.readGrimoire(st))) re(); }; });
};
// the journal: a «Тьма» tab after «Знакомые»
var addTab = function (m, on) {
  var tabs = m && m.querySelector('.tabs'); if (!tabs || tabs.querySelector('[data-tab="dark"]')) return;
  if (on) tabs.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
  var npc = tabs.querySelector('[data-tab="npc"]'), html = '<button data-tab="dark" class="' + (on ? 'on' : '') + '">Тьма</button>';
  if (npc) npc.insertAdjacentHTML('afterend', html); else tabs.insertAdjacentHTML('beforeend', html);
  var db = tabs.querySelector('[data-tab="dark"]'); db.onclick = function () { G.UI.journal('dark'); };
  if (on) tabs.scrollLeft = Math.max(0, db.offsetLeft - tabs.offsetLeft - 40); // the active tab in view on a narrow screen
};
var _j = G.UI.journal;
G.UI.journal = function (tab) {
  var st = G.UI.st; if (tab !== 'dark' || !st || !st.pc) { var r = _j.apply(this, arguments); addTab(G.UI.topModal, false); return r; }
  _j.call(this, 'power'); var m = G.UI.topModal, sc = m && m.querySelector('.scroll'), tabs = sc && sc.querySelector('.tabs'); if (!tabs) return;
  Array.prototype.slice.call(sc.childNodes).forEach(function (n) { if (n !== tabs) n.remove(); });
  tabs.insertAdjacentHTML('afterend', '<div data-dkbody>' + G.UI.darkTab(st) + '</div>'); addTab(m, true); G.UI.darkBind(m);
};
// the sheet: a button next to the workshop and a line under the alignment
var _sh = G.UI.sheet;
G.UI.sheet = function () {
  var r = _sh.apply(this, arguments);
  try { var st = G.UI.st, m = G.UI.topModal, c = st && st.pc; if (!m || !c) return r; var h = DK.hero(c);
    if (h.corr || h.gifts.length) { var al = Array.prototype.slice.call(m.querySelectorAll('h3')).filter(function (x) { return x.textContent === 'Мировоззрение'; })[0], p = al && al.nextElementSibling;
      if (p) p.insertAdjacentHTML('beforeend', '<br><span data-dkline>☾ Скверна ' + h.corr + '/100 — ' + esc(DK.TIERS[DK.tier(c)].name) + (h.gifts.length ? ' · тёмных даров ' + h.gifts.length + ', зарядов ' + (c.res.dk || 0) + '/' + DK.max(c) : '') + '</span>'); }
    if (!st.combat && !m.querySelector('#bDark')) { var at = m.querySelector('#bMx') || m.querySelector('#bWard') || m.querySelector('#bLook'); if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bDark" style="margin-top:8px">☾ Тьма</button>'); m.querySelector('#bDark').onclick = function () { m.remove(); G.UI.journal('dark'); }; } }
  } catch (e) { if (G.DEBUG) throw e; }
  return r;
};
// a fight: «☾ Дар»
var _rc = G.UI.renderCombat;
G.UI.renderCombat = function () {
  _rc.apply(this, arguments);
  var st = G.UI.st, cb = st && st.combat, b = document.getElementById('bottom'); if (!cb || cb.over || !b || G.C.playerDown(st)) return;
  var c = st.pc, h = DK.hero(c), box = b.querySelector('.cbtn'); if (!box || box.querySelector('[data-dk]') || cb.actionUsed || !h.gifts.length) return;
  var html = '<button data-dk="1"' + ((c.res.dk || 0) <= 0 ? ' disabled' : '') + '>☾ Дар (' + (c.res.dk || 0) + ')</button>', end = box.querySelector('#cEnd');
  if (end) end.insertAdjacentHTML('beforebegin', html); else box.insertAdjacentHTML('beforeend', html);
  var after = async function (rolls) { G.UI.renderGame(false); if (rolls && rolls.length) { await G.DICE.show(rolls[0], { fast: true }); if (rolls.some(function (r) { return r.success; })) G.AUD.hit(); } G.UI.combatStep(); };
  box.querySelector('[data-dk]').onclick = function () {
    if (h.gifts.length === 1) return after(DK.cast(st, h.gifts[0], G.UI.tgt));
    G.UI.pick('Тёмный дар (зарядов ' + (c.res.dk || 0) + ')', h.gifts.map(function (gid) { return [DK.GIFTS[gid].name + ' — ' + DK.says(c, gid), gid]; }), function (gid) { after(DK.cast(st, gid, G.UI.tgt)); });
  };
};
})();
