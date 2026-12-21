// c0zzzzzzzz_magic: v0.6.3 the «Мастерская приёмов» window (techniques, custom spells, signature magic), its button on the sheet and the combat buttons.
(function () {
var esc = G.esc;
var chips = function (attr, list, cur, dis) { return '<div class="lkrow" style="display:flex;flex-wrap:wrap">' + list.map(function (o) { var off = dis && dis(o[0]); return '<button class="btn' + (cur === o[0] ? ' red' : '') + '" data-' + attr + '="' + o[0] + '" style="' + G.LK.CHIP + '"' + (off ? ' disabled' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
var pairs = function (obj, keys) { return (keys || Object.keys(obj)).map(function (k) { return [k, obj[k][0]]; }); };
var lbl = function (s) { return '<div class="lklbl">' + s + '</div>'; };
var note = function (s) { return '<p class="muted" style="font-size:.82em;margin:4px 0 8px;font-family:\'DQBody\',serif">' + s + '</p>'; };
var card = function (title, sub, btns) { return '<div class="card" style="display:flex;gap:8px;align-items:center;padding:8px 10px"><div style="flex:1;min-width:0"><b>' + esc(title) + '</b><br><span class="muted" style="font-size:.82em">' + esc(sub) + '</span></div>' + btns + '</div>'; };
G.UI.workshop = function (tab) {
  var st = G.UI.st, c = st && st.pc, MX = G.MX; if (!c) return; if (st.combat && !st.combat.over) { G.UI.toast('В бою не до мастерской — приёмы и своя магия на кнопках боя.'); return; } MX.register(c);
  var d = G.UI._wsd = G.UI._wsd || { tab: 'tech', name: '', open: 'feint', fin: 'power', form: 'bolt', elem: 'fire', lvl: 1, rider: 'none', gname: '', gform: 'bolt', gelem: 'fire', abil: 'cha', grider: 'none' };
  if (tab) d.tab = tab; if (d.lvl > MX.maxCircle(c)) d.lvl = MX.maxCircle(c);
  var m = G.UI.modal('Мастерская приёмов', ''), body = m.querySelector('.scroll') || m, inCombat = !!st.combat;
  var draw = function () {
    var y = body.scrollTop, x = MX.ensure(c), h = '<div class="lked"><div class="tabs" style="padding:0 0 8px">' + [['tech', 'Приёмы'], ['spell', 'Заклинания'], ['sig', 'Своя магия']].map(function (t) { return '<button data-wst="' + t[0] + '" class="' + (d.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (d.tab === 'tech') {
      h += note('Приём — один удар оружием с зачином и добиванием, по обычным правилам атаки. Тратит действие и одно применение. Применений: <b>' + (c.res.tech || 0) + '/' + MX.techMax(c) + '</b>, они возвращаются после короткого отдыха. Сложность спасбросков: ' + MX.dc(c) + '.');
      h += x.tech.map(function (t) { return card(t.name, MX.OPEN[t.open][0] + ' → ' + MX.FIN[t.fin][0] + (MX.OPEN[t.open][1] ? ' · ' + MX.OPEN[t.open][1] : '') + ' · ' + MX.FIN[t.fin][1], '<button class="btn small ghost" data-wsdel="tech:' + t.id + '">✕</button>'); }).join('');
      if (x.tech.length < MX.MAX_TECH) {
        h += lbl('Новый приём') + '<input type="text" id="wsName" autocomplete="off" maxlength="32" placeholder="Имя приёма, например «Волчий укус»" value="' + esc(d.name) + '" style="width:100%;box-sizing:border-box">';
        h += lbl('Зачин') + chips('wso', pairs(MX.OPEN), d.open) + lbl('Добивание (если удар попал)') + chips('wsf', pairs(MX.FIN), d.fin);
        h += note((MX.OPEN[d.open][1] ? MX.OPEN[d.open][0] + ': ' + MX.OPEN[d.open][1] + '. ' : '') + MX.FIN[d.fin][0] + ': ' + MX.FIN[d.fin][1] + '.') + '<button class="btn red" id="wsMake" style="min-height:46px">Создать приём</button>';
      } else h += note('Приёмов уже ' + MX.MAX_TECH + ' — удали один, чтобы придумать новый.');
    }
    if (d.tab === 'spell') {
      if (!MX.canSpells(c)) h += note('Свои заклинания создают заклинатели: волшебники, жрецы, колдуны и другие, у кого есть ячейки. Тебе доступна <b>своя магия</b> — на соседней вкладке.');
      else {
        h += note('Своё заклинание — настоящее заклинание в твоём списке: тратит ячейки и сотворяется из меню «Заклинание» в бою. Сила рассчитана как у заклинаний того же круга; довесок стоит одной кости урона.');
        h += x.spells.map(function (s) { return card(s.name, MX.says(MX.def(s, s.lvl, false), s.lvl), (!inCombat ? '<button class="btn small" data-wsuse="spell:' + s.id + '">Применить</button>' : '') + '<button class="btn small ghost" data-wsdel="spell:' + s.id + '">✕</button>'); }).join('');
        if (x.spells.length < MX.MAX_SPELLS) {
          var dmgF = d.form !== 'mend' && d.form !== 'ward', top = MX.maxCircle(c), circles = []; for (var i = 0; i <= top; i++) circles.push([String(i), i ? i + ' круг' : 'заговор']);
          if (d.lvl === 0 && d.form !== 'bolt' && d.form !== 'touch') d.lvl = 1;
          h += lbl('Новое заклинание') + '<input type="text" id="wsName" autocomplete="off" maxlength="32" placeholder="Имя, например «Пепельный шип»" value="' + esc(d.name) + '" style="width:100%;box-sizing:border-box">';
          h += lbl('Форма') + chips('wsform', pairs(MX.FORM, ['bolt', 'touch', 'burst', 'mend', 'ward']), d.form);
          if (dmgF) h += lbl('Стихия') + chips('wselem', pairs(MX.ELEM), d.elem);
          h += lbl('Круг') + chips('wslvl', circles, String(d.lvl), function (k) { return k === '0' && (d.form !== 'bolt' && d.form !== 'touch' || x.spells.some(function (s) { return s.lvl === 0; })); });
          if (dmgF) h += lbl('Довесок') + chips('wsrid', pairs(MX.RIDER), d.rider, function (k) { return k === 'mark' && d.form === 'burst'; });
          h += note('Получится: ' + esc(MX.says(MX.def({ name: '', form: d.form, elem: d.elem, rider: dmgF ? d.rider : 'none' }, d.lvl, false), d.lvl)) + '.') + '<button class="btn red" id="wsMake" style="min-height:46px">Создать заклинание</button>';
        } else h += note('Своих заклинаний уже ' + MX.MAX_SPELLS + '.');
      }
    }
    if (d.tab === 'sig') {
      var P = MX.sigPower(c);
      h += note('Своя магия — один уникальный дар героя, для любого класса. Сила растёт с уровнем: сейчас как заклинание <b>' + P + ' круга</b> (до 5-го). Зарядов на долгий отдых: <b>' + MX.sigMax(c) + '</b>. Ты сам решаешь, откуда она берётся, — от этой характеристики считаются попадание и сложность спасброска.');
      if (x.sig) h += card(x.sig.name + ' · ' + G.R.ABIL_RU[x.sig.abil], MX.says(MX.def(x.sig, P, true), P) + ' · заряды ' + (c.res.sig || 0) + '/' + MX.sigMax(c), (!inCombat ? '<button class="btn small" data-wsuse="sig:1">Применить</button>' : '') + '<button class="btn small ghost" data-wsdel="sig:1">✕</button>');
      var dmgG = ['mend', 'ward', 'veil'].indexOf(d.gform) < 0;
      h += lbl(x.sig ? 'Перековать свою магию' : 'Создать свою магию') + '<input type="text" id="wsGName" autocomplete="off" maxlength="32" placeholder="Имя, например «Пепельная кровь»" value="' + esc(d.gname) + '" style="width:100%;box-sizing:border-box">';
      h += lbl('Форма') + chips('wsgform', pairs(MX.FORM), d.gform);
      if (dmgG) h += lbl('Стихия') + chips('wsgelem', pairs(MX.ELEM), d.gelem);
      h += lbl('Откуда сила') + chips('wsabil', MX.ABIL.map(function (k) { return [k, G.R.ABIL_RU[k] + ' ' + G.sgn(G.E.abilMod(c, k))]; }), d.abil);
      if (dmgG) h += lbl('Довесок') + chips('wsgrid', pairs(MX.RIDER), d.grider, function (k) { return k === 'mark' && d.gform === 'burst'; });
      h += note('Получится: ' + esc(MX.says(MX.def({ name: '', form: d.gform, elem: d.gelem, rider: dmgG ? d.grider : 'none' }, P, true), P)) + '.') + '<button class="btn red" id="wsSig" style="min-height:46px">' + (x.sig ? 'Перековать' : 'Создать') + '</button>';
    }
    h += '</div>';
    body.innerHTML = h; body.scrollTop = y;
    var keep = function () { var n = body.querySelector('#wsName'), g = body.querySelector('#wsGName'); if (n) d.name = n.value; if (g) d.gname = g.value; };
    var on = function (sel, fn) { body.querySelectorAll(sel).forEach(function (b) { b.onclick = function () { keep(); fn(b); draw(); }; }); };
    on('[data-wst]', function (b) { d.tab = b.dataset.wst; });
    on('[data-wso]', function (b) { d.open = b.dataset.wso; }); on('[data-wsf]', function (b) { d.fin = b.dataset.wsf; });
    on('[data-wsform]', function (b) { d.form = b.dataset.wsform; if (d.form === 'burst' && d.rider === 'mark') d.rider = 'none'; });
    on('[data-wselem]', function (b) { d.elem = b.dataset.wselem; }); on('[data-wslvl]', function (b) { d.lvl = +b.dataset.wslvl; }); on('[data-wsrid]', function (b) { d.rider = b.dataset.wsrid; });
    on('[data-wsgform]', function (b) { d.gform = b.dataset.wsgform; if (d.gform === 'burst' && d.grider === 'mark') d.grider = 'none'; });
    on('[data-wsgelem]', function (b) { d.gelem = b.dataset.wsgelem; }); on('[data-wsabil]', function (b) { d.abil = b.dataset.wsabil; }); on('[data-wsgrid]', function (b) { d.grider = b.dataset.wsgrid; });
    on('[data-wsdel]', function (b) { var p = b.dataset.wsdel.split(':'); MX.remove(c, p[0], p[1]); G.DM.autosave(st); });
    var done = function (r, ok) { if (!r.ok) { G.UI.toast(r.why); return; } G.UI.toast(ok); d.name = ''; d.gname = ''; G.DM.autosave(st); };
    var mk = body.querySelector('#wsMake'); if (mk) mk.onclick = function () { keep(); var r = d.tab === 'tech' ? MX.addTech(c, { name: d.name, open: d.open, fin: d.fin }) : MX.addSpell(c, { name: d.name, form: d.form, elem: d.elem, lvl: d.lvl, rider: d.form === 'mend' || d.form === 'ward' ? 'none' : d.rider }); done(r, d.tab === 'tech' ? 'Приём готов' : 'Заклинание записано в твой список'); draw(); };
    var sg = body.querySelector('#wsSig'); if (sg) sg.onclick = function () { keep(); var r = MX.setSig(c, { name: d.gname, form: d.gform, elem: d.gelem, abil: d.abil, rider: ['mend', 'ward', 'veil'].indexOf(d.gform) < 0 ? d.grider : 'none' }); done(r, 'Своя магия выкована'); draw(); };
    body.querySelectorAll('[data-wsuse]').forEach(function (b) { b.onclick = function () { var p = b.dataset.wsuse.split(':'), r = MX.useOutside(st, p[0], p[1]); if (!r.ok) { G.UI.toast(r.why); return; } G.DM.autosave(st);
      if (r.say) { st.log.push({ t: 'sys', s: r.say }); G.UI.toast(r.say); G.UI.renderTop(); G.UI.renderGame(); draw(); }
      if (r.send) { m.remove(); G.UI.send(r.send); } }; });
  };
  draw(); return m;
};
// combat: «⚔ Приём» and the signature magic next to the usual buttons
var _rc = G.UI.renderCombat;
G.UI.renderCombat = function () {
  _rc.apply(this, arguments);
  var st = G.UI.st, cb = st && st.combat, b = document.getElementById('bottom'); if (!cb || cb.over || !b || G.C.playerDown(st)) return; var c = st.pc, x = G.MX.ensure(c), box = b.querySelector('.cbtn'); if (!box || box.querySelector('[data-mx]') || cb.actionUsed) return;
  var add = []; if (x.tech.length) add.push('<button data-mx="tech"' + ((c.res.tech || 0) <= 0 ? ' disabled' : '') + '>⚔ Приём (' + (c.res.tech || 0) + ')</button>');
  if (x.sig) add.push('<button data-mx="sig"' + ((c.res.sig || 0) <= 0 ? ' disabled' : '') + '>✦ ' + esc(x.sig.name) + ' (' + (c.res.sig || 0) + ')</button>');
  if (!add.length) return; var end = box.querySelector('#cEnd'); if (end) end.insertAdjacentHTML('beforebegin', add.join('')); else box.insertAdjacentHTML('beforeend', add.join(''));
  var after = async function (rolls) { G.UI.renderGame(false); if (rolls && rolls.length) { await G.DICE.show(rolls[0], { fast: true }); if (rolls.some(function (r) { return r.success; })) G.AUD.hit(); } G.UI.combatStep(); };
  box.querySelectorAll('[data-mx]').forEach(function (btn) { btn.onclick = function () {
    if (btn.dataset.mx === 'sig') return after(G.MX.castSig(st, G.UI.tgt));
    G.UI.pick('Приём (осталось ' + (c.res.tech || 0) + ')', x.tech.map(function (t) { return [t.name + ' — ' + G.MX.OPEN[t.open][0] + ' → ' + G.MX.FIN[t.fin][0], t.id]; }), function (id) { after(G.MX.tech(st, id, G.UI.tgt)); });
  }; });
};
})();
