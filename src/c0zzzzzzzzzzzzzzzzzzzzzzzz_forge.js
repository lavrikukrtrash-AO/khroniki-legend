// c0zzzzzzzzzzzzzzzzzzzzzzzz_forge: v0.9.13 «Облик снаряжения» — the player reworks the look of the hero's armour, helmet, cloak,
// shield and weapon (G.GL): a live portrait, the price for what really changes, the craftsman (or the court's forge / the hideout's
// workshop — free), a name for the thing. Opened from the sheet («⚒ Облик снаряжения»), the wardrobe and the court's forge.
(function () {
var esc = G.esc, GL = G.GL; if (!GL) return;
var cap = function (s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
var CH = 'display:inline-block;width:auto;flex:0 0 auto;min-height:38px;padding:6px 11px;margin:3px;font-size:.88em';
var lbl = function (s) { return '<div class="lklbl">' + s + '</div>'; };
var row = function (h) { return '<div class="lkrow" style="display:flex;flex-wrap:wrap">' + h + '</div>'; };
var chip = function (attr, on, label, dis) { return '<button class="btn' + (on ? ' red' : '') + '" ' + attr + (dis ? ' disabled title="' + esc(dis) + '"' : '') + ' style="' + CH + '">' + label + '</button>'; };
var sw = function (hex) { return '<span class="lksw" style="background:' + esc(hex) + '"></span>'; };
var hexOf = function (v) { return GL.hex(v) || G.GP.COLHEX[v] || ''; };

G.UI.forge = function (pick) {
  var st = G.UI.st; if (!st || !st.pc) return; var c = st.pc;
  if (st.combat && !st.combat.over) { G.UI.toast('В бою не до кузни — сначала закончи бой.'); return; }
  var list = GL.items(c); if (!list.length) { G.UI.toast('Переделывать нечего: нет ни доспеха, ни шлема, ни плаща, ни щита, ни оружия.'); return; }
  var first = list.filter(function (x) { return x.it.eq; })[0] || list[0];
  var d = { i: typeof pick === 'number' && c.inv[pick] && GL.part(c.inv[pick]) ? pick : first.i };
  var load = function () { var it = c.inv[d.i]; d.L = JSON.parse(JSON.stringify(GL.eff(it))); d.name = it.mname || ''; d.hex = '#7a2a2a'; };
  load();
  var m = G.UI.modal('Облик снаряжения', ''); m.classList.add('forgem'); var body = m.querySelector('.scroll') || m;
  var preview = function () {
    var cl = G.clone(c), it = cl.inv[d.i], p = GL.part(it);
    if (!it.eq) { cl.inv.forEach(function (x) { if (x !== it && GL.part(x) === p && x.eq && !(p === 'weapon' && x.slot === 'off')) x.eq = false; }); it.eq = true; if (p === 'weapon') it.slot = 'main'; }
    it.look = GL.norm(d.L, it); if (!it.look) delete it.look; if (d.name) it.mname = d.name; else delete it.mname;
    if (p === 'armor') { cl.look = Object.assign({}, G.AP.norm(cl.look, G.GN.of(cl)), { armorVis: 'show' }); }
    return cl;
  };
  var draw = function () {
    var y = body.scrollTop, it = c.inv[d.i], p = GL.part(it), L = d.L, pv = preview(), pit = pv.inv[d.i];
    var w = GL.where(st), L0 = GL.eff(it), L1 = GL.norm(L, it) || {}, ch = !GL.same(L0, L1), price = ch && w.ok && !w.free ? GL.price(it, L0, L1) : 0;
    var nameCh = (d.name || '') !== (it.mname || ''), say = GL.say(pit);
    var h = '<div class="lked">';
    h += '<div class="card" style="display:flex;gap:12px;align-items:flex-start;padding:10px"><div class="pxframe" style="flex:0 0 auto;margin:4px">' + G.AP.svg(pv, { size: G.LK.PV }) + '</div><div style="flex:1;min-width:0">' +
      '<div class="lkcap" style="color:var(--bone)">' + esc(G.N.itemName(pit)) + '</div><p style="font-size:.82em;margin:6px 0 0;font-family:\'DQBody\',serif" data-fgsay>' + esc(say ? cap(say) : 'Как есть — без переделки.') + '</p>' +
      '<p style="font-size:.8em;margin:6px 0 0;font-family:\'DQBody\',serif;color:#c9a27a" data-fgwhere>' + (w.ok ? '⚒ ' + esc(cap(w.who)) + (w.free ? ' — даром' : '') : '⚠ ' + esc(cap(w.why))) + '</p>' +
      '<p class="muted" style="font-size:.76em;margin:4px 0 0;font-family:\'DQBody\',serif">Меняется только вид: КД, урон и чары прежние.</p></div></div>';
    h += lbl('Вещь') + row(GL.items(c).map(function (x) { return chip('data-fg-i="' + x.i + '"', x.i === d.i, (x.it.eq ? '✓ ' : '') + esc(G.N.itemName(x.it))); }).join(''));
    h += lbl('Имя вещи') + '<input id="fgName" maxlength="40" placeholder="' + esc((G.R.ITEMS[it.id] || {}).name || '') + '" value="' + esc(d.name) + '" style="width:100%;margin:2px 0 4px">';
    var mats = GL.mats(p, it, L), colRow = function (key, title, none) {
      var cur = L[key] || '', custom = GL.hex(cur), cs = GL.COLS.map(function (k) { return chip('data-fg-c="' + key + '" data-v="' + k + '"', cur === k, sw(G.GP.COLHEX[k]) + GL.COLRU[k]); }).join('');
      return lbl(title) + row(chip('data-fg-c="' + key + '" data-v=""', !cur, none) + cs + '<label class="btn' + (custom ? ' red' : '') + '" style="' + CH + ';cursor:pointer">' + sw(custom || d.hex) + 'свой <input type="color" data-fg-hex="' + key + '" value="' + esc(custom || d.hex) + '" style="width:26px;height:22px;padding:0;border:0;background:none;vertical-align:middle"></label>');
    };
    var exRow = function () { var E = GL.EX[p] || []; if (!E.length) return ''; return lbl('Украшения') + row(E.map(function (e) { var on = (L.ex || []).indexOf(e) >= 0; return chip('data-fg-x="' + e + '"', on, (on ? '✓ ' : '') + GL.EXRU[e]); }).join('')); };
    var finRow = function () { return lbl('Поверхность') + row([['', 'как есть'], ['polish', 'зеркальная полировка'], ['worn', 'следы боёв']].map(function (o) { return chip('data-fg-f="' + o[0] + '"', (L.fin || '') === o[0], o[1]); }).join('')); };
    var arms = GL.armsOf(st), embRow = function (title) {
      var cur = L.emb || ''; return lbl(title) + row(chip('data-fg-e=""', !cur, 'нет') + chip('data-fg-e="arms"', cur === 'arms', '⚜ герб двора', arms ? '' : 'сначала основай своё дело и утверди знамя') +
        GL.EMB.map(function (e) { return chip('data-fg-e="' + e + '"', cur === e, GL.EMBRU[e]); }).join(''));
    };
    if (p === 'armor') {
      var sty = GL.styles(it), s0 = L.style || GL.styleOf(it);
      if (sty.length > 1) h += lbl('Покрой <span class="muted" style="font-size:.85em">(в пределах веса доспеха)</span>') + row(sty.map(function (s) { return chip('data-fg-s="' + s + '"', s0 === s, esc(G.GP.SRU[s] || s)); }).join(''));
    }
    if (p === 'head') { var shs = GL.shapes(it), sh0 = L.shape || GL.shapeOf(it); if (shs.length > 1) h += lbl('Форма') + row(shs.map(function (s) { return chip('data-fg-h="' + s + '"', sh0 === s, esc(G.GP.HRU[s] || s)); }).join('')); }
    if (p === 'shield') h += lbl('Форма') + row(chip('data-fg-r="0"', !L.round, 'треугольный') + chip('data-fg-r="1"', !!L.round, 'круглый'));
    h += lbl(p === 'cloak' ? 'Ткань' : p === 'weapon' ? 'Металл клинка' : 'Основа') + row(mats.map(function (k) { return chip('data-fg-k="' + k + '"', L.k === k, esc(cap(GL.MATRU[k] || k))); }).join(''));
    h += colRow('col', p === 'shield' ? 'Поле щита' : p === 'cloak' ? 'Цвет' : 'Краска', p === 'shield' ? 'не красить' : 'без краски');
    h += lbl(p === 'cloak' ? 'Застёжка' : p === 'shield' ? 'Обод' : p === 'weapon' ? 'Гарда и навершие' : 'Отделка') + row(GL.TRIMS.map(function (t) { return chip('data-fg-t="' + t + '"', (L.trim || '') === t, t ? esc(cap(GL.TRIMRU[t])) : 'простая'); }).join(''));
    if (p === 'armor') {
      var tab = L.tab || '', tcust = GL.hex(tab);
      h += lbl('Табард поверх доспеха') + row(chip('data-fg-tb=""', !tab, 'нет') + chip('data-fg-tb="arms"', tab === 'arms', '⚜ в цветах герба', arms ? '' : 'нужен двор со знаменем') + GL.COLS.map(function (k) { return chip('data-fg-tb="' + k + '"', tab === k, sw(G.GP.COLHEX[k]) + GL.COLRU[k]); }).join('') +
        '<label class="btn' + (tcust ? ' red' : '') + '" style="' + CH + ';cursor:pointer">' + sw(tcust || d.hex) + 'свой <input type="color" data-fg-hex="tab" value="' + esc(tcust || d.hex) + '" style="width:26px;height:22px;padding:0;border:0;background:none;vertical-align:middle"></label>');
      h += embRow('Знак на груди');
    }
    if (p === 'shield') h += embRow('Знак на щите');
    if (p === 'cloak') {
      h += lbl('Знак на застёжке') + row([['', 'нет'], ['eye', 'око'], ['skull', 'череп']].map(function (o) { return chip('data-fg-cl="' + o[0] + '"', (L.clasp || '') === o[0], o[1]); }).join(''));
      h += lbl('Капюшон') + row(chip('data-fg-hd="0"', !L.hood, 'без капюшона') + chip('data-fg-hd="1"', !!L.hood, 'с капюшоном'));
    }
    if (p === 'weapon') {
      h += lbl('Рукоять') + row(GL.GRIPS.map(function (g) { return chip('data-fg-g="' + g + '"', (L.grip || 'leather') === g, esc(cap(GL.MATRU[g]))); }).join(''));
      h += lbl('Гравировка') + row(chip('data-fg-w=""', !L.glow, 'нет') + Object.keys(GL.GLOW).map(function (g) { return chip('data-fg-w="' + g + '"', L.glow === g, esc(cap(GL.GLOWRU[g]))); }).join(''));
    }
    h += exRow(); if (p !== 'cloak') h += finRow();
    var okTxt = ch ? (w.ok ? 'Переделать' + (price ? ' · ' + price + ' зол.' : ' · даром') : 'Здесь не переделать') : nameCh ? 'Дать имя' : 'Без изменений';
    var dis = (!ch && !nameCh) || (ch && !w.ok) || (ch && price > (c.gold || 0));
    h += '<p class="muted" style="font-size:.8em;margin:10px 0 0;font-family:\'DQBody\',serif" data-fgprice>' + (ch ? (w.ok ? (price ? 'Работа: ' + price + ' зол. (у тебя ' + (c.gold || 0) + ')' + (price > (c.gold || 0) ? ' — не хватает' : '') : 'Работа даром') : esc(cap(w.why))) : 'Выбери, что изменить — портрет покажет.') + '</p>';
    h += '<div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px"><button class="btn red" id="fgOk" style="min-height:46px"' + (dis ? ' disabled' : '') + '>' + okTxt + '</button>' + (it.look ? '<button class="btn ghost" id="fgReset" style="min-height:46px">Вернуть прежний вид</button>' : '') + '<button class="btn ghost" id="fgNo" style="min-height:46px">Закрыть</button></div></div>';
    body.innerHTML = h; body.scrollTop = y;
    var on = function (sel, fn) { body.querySelectorAll(sel).forEach(function (b) { b.onclick = function (ev) { if (b.disabled) return; fn(b, ev); draw(); }; }); };
    on('[data-fg-i]', function (b) { d.i = +b.dataset.fgI; load(); });
    on('[data-fg-s]', function (b) { L.style = b.dataset.fgS; var ms = GL.mats('armor', it, L); if (ms.indexOf(L.k) < 0) L.k = ms[0]; });
    on('[data-fg-h]', function (b) { L.shape = b.dataset.fgH; var ms = GL.mats('head', it, L); if (ms.indexOf(L.k) < 0) L.k = ms[0]; });
    on('[data-fg-r]', function (b) { L.round = +b.dataset.fgR; });
    on('[data-fg-k]', function (b) { L.k = b.dataset.fgK; });
    on('[data-fg-c]', function (b) { L[b.dataset.fgC] = b.dataset.v; });
    on('[data-fg-t]', function (b) { L.trim = b.dataset.fgT; });
    on('[data-fg-tb]', function (b) { L.tab = b.dataset.fgTb; if (L.tab === 'arms') L.arms = arms; });
    on('[data-fg-e]', function (b) { L.emb = b.dataset.fgE; if (L.emb === 'arms') L.arms = arms; });
    on('[data-fg-cl]', function (b) { L.clasp = b.dataset.fgCl; });
    on('[data-fg-hd]', function (b) { L.hood = +b.dataset.fgHd; });
    on('[data-fg-g]', function (b) { L.grip = b.dataset.fgG; });
    on('[data-fg-w]', function (b) { L.glow = b.dataset.fgW; });
    on('[data-fg-f]', function (b) { L.fin = b.dataset.fgF; });
    on('[data-fg-x]', function (b) { var e = b.dataset.fgX, a = (L.ex || []).slice(), j = a.indexOf(e); if (j >= 0) a.splice(j, 1); else a.push(e); L.ex = a; });
    body.querySelectorAll('[data-fg-hex]').forEach(function (inp) { inp.onchange = function () { var v = GL.hex(inp.value); if (!v) return; d.hex = v; L[inp.dataset.fgHex] = v; draw(); }; inp.onclick = function (ev) { ev.stopPropagation(); }; });
    var nm = body.querySelector('#fgName'); nm.oninput = function () { d.name = nm.value; var b = body.querySelector('#fgOk'), ch2 = !GL.same(GL.eff(c.inv[d.i]), GL.norm(d.L, c.inv[d.i]) || {}); if (b && !ch2) { var nc = (d.name.trim() || '') !== (c.inv[d.i].mname || ''); b.disabled = !nc; b.textContent = nc ? 'Дать имя' : 'Без изменений'; } };
    nm.onchange = function () { d.name = nm.value.trim(); draw(); };
    body.querySelector('#fgNo').onclick = function () { m.remove(); };
    var rs = body.querySelector('#fgReset'); if (rs) rs.onclick = function () { var r = GL.apply(st, d.i, { look: null }); if (!r.ok) { G.UI.toast(cap(r.why)); return; } G.UI.toast('Вещь снова выглядит как прежде'); load(); after(); draw(); };
    body.querySelector('#fgOk').onclick = function () {
      var o = { name: (nm.value || '').trim() }; if (!GL.same(GL.eff(c.inv[d.i]), GL.norm(d.L, c.inv[d.i]) || {})) o.look = d.L;
      var r = GL.apply(st, d.i, o); if (!r.ok) { G.UI.toast(cap(r.why)); return; } G.UI.toast(r.say); load(); after(); draw();
    };
  };
  var after = function () { if (G.UI.renderTop) G.UI.renderTop(); if (G.UI.renderGame && document.getElementById('story')) G.UI.renderGame(); };
  draw();
  return m;
};
// the sheet and the wardrobe open it
var _sh = G.UI.sheet; G.UI.sheet = function () { var r = _sh.apply(this, arguments); try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || m.querySelector('#bForge')) return r; var at = m.querySelector('#bWard');
  if (at && GL.items(st.pc).length) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bForge" style="margin-top:8px">⚒ Облик снаряжения</button>'); m.querySelector('#bForge').onclick = function () { m.remove(); G.UI.forge(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
// the hero's byname
G.UI.nick = function () {
  var st = G.UI.st; if (!st || !st.pc) return; var c = st.pc, m = G.UI.modal('Прозвище героя', '<p class="muted" style="font-size:.86em;font-family:\'DQBody\',serif">Как героя зовут в народе: «Железная Ирис», «Вороново Крыло», «Сольвычский Лис». Мастер будет звать так, когда это к месту.</p>' +
    '<input id="nkIn" maxlength="30" value="' + esc(c.nick || '') + '" placeholder="без прозвища" style="width:100%;margin:6px 0">' +
    '<div class="row" style="gap:8px;margin-top:8px"><button class="btn red" id="nkOk" style="flex:1">Сохранить</button>' + (c.nick ? '<button class="btn ghost" id="nkDel" style="flex:1">Убрать</button>' : '') + '</div>');
  m.classList.add('nickm');
  var fin = function (r) { if (!r.ok) { G.UI.toast(cap(r.why)); return; } G.UI.toast(cap(r.say)); m.remove(); if (G.DM.autosave) G.DM.autosave(st); if (G.UI.renderGame && document.getElementById('story')) G.UI.renderGame(); };
  m.querySelector('#nkOk').onclick = function () { fin(GL.nick(st, m.querySelector('#nkIn').value)); };
  var dl = m.querySelector('#nkDel'); if (dl) dl.onclick = function () { fin(GL.nick(st, '')); };
  return m;
};
var _sh2 = G.UI.sheet; G.UI.sheet = function () { var r = _sh2.apply(this, arguments); try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || m.querySelector('#bNick')) return r; var at = m.querySelector('#bLook');
  if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bNick" style="margin-top:8px">✎ Прозвище' + (st.pc.nick ? ': «' + esc(st.pc.nick) + '»' : '') + '</button>'); m.querySelector('#bNick').onclick = function () { m.remove(); G.UI.nick(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
var _wd = G.UI.wardrobe; G.UI.wardrobe = function () { var m = _wd.apply(this, arguments); try { var st = G.UI.st; if (!m || !st || !st.pc || !GL.items(st.pc).length) return m; var body = m.querySelector('.scroll') || m;
  var add = function () { if (body.querySelector('#wdForge')) return; var ok = body.querySelector('#wdOk'); if (!ok) return; var rowEl = ok.parentNode; rowEl.insertAdjacentHTML('beforebegin', '<button class="btn" id="wdForge" style="margin-top:10px;width:100%">⚒ Облик снаряжения — металл, краска, герб, шипы…</button>'); body.querySelector('#wdForge').onclick = function () { m.remove(); G.UI.forge(); }; };
  add(); new MutationObserver(add).observe(body, { childList: true }); } catch (e) { if (G.DEBUG) throw e; } return m; };
})();
