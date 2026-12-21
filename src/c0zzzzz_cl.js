// c0zzzzz_cl: v0.6.0 class UI — level-up class choices, multiclass picker, spell preparation, class block on the sheet (360px friendly)
(function () {
var CL = G.CL, R = G.R, E = G.E;
var PL = { sub: function (p) { return CL.SUB_TITLE[p.cls] || 'Подкласс'; }, style: 'Боевой стиль', style2: 'Второй боевой стиль', invoc: 'Таинственные воззвания', boon: 'Дар договора', meta: 'Метамагия', dragon: 'Драконий предок', fe: 'Избранный враг', terrain: 'Исследователь природы', land: 'Круг земли: местность', hunter: 'Добыча охотника', exp: 'Компетентность', fiendRes: 'Тёмная стойкость', secretsC: 'Тайны магии', secretsL: 'Тайны магии', secrets: 'Тайны магии', bsk: 'Владение навыками', tome: 'Книга теней: заговоры' };
var plabel = function (p) { var l = PL[p.k]; return (typeof l === 'function' ? l(p) : l || p.k) + ' · ' + R.CLASSES[p.cls].name; };
CL.hdLine = function (c) { return CL.list(c).map(function (k) { return (c.hdBy[k] !== undefined ? c.hdBy[k] : c.hd) + '/' + CL.lv(c, k) + 'к' + CL.hdOf(k); }).join(' + '); };
var _pend = G.SK.pending;
G.SK.pending = function (c) { var r = _pend.apply(this, arguments); try { r.cl = CL.pending(c).length; if (r.cl) r.any = true; } catch (e) { r.cl = 0; } return r; };
var _ups = G.UI.levelUps;
G.UI.levelUps = function () {
  var c = G.UI.st.pc, n = CL.pending(c).length;
  if (n && !_pend(c).any) return G.UI.clChoices(function () { if (G.UI.renderTop) G.UI.renderTop(); });
  var r = _ups.apply(this, arguments);
  if (n) { var ms = document.querySelectorAll('.modal'), m = ms[ms.length - 1], sc = m && m.querySelector('.scroll'); if (sc && !sc.querySelector('#bCl2')) { var d = document.createElement('p'); d.innerHTML = '<button class="btn small red" id="bCl2">★ Выборы класса: ' + n + '</button>'; sc.insertBefore(d, sc.firstChild); d.firstChild.onclick = function () { m.remove(); G.UI.clChoices(function () { G.UI.levelUps(); }); }; } }
  return r;
};
G.UI.clChoices = function (done) {
  var st = G.UI.st, c = st.pc, P = CL.pending(c); if (!P.length) { if (done) done(); return; }
  var p = P[0], n = p.n || 1, opts = CL.options(c, p), sel = [];
  var draw = function () {
    return '<p class="muted" style="font-size:.85em">Осталось выборов: ' + P.length + '. Выбери: ' + n + '.</p>' + opts.map(function (o) { var on = sel.indexOf(o[0]) >= 0; return '<button class="btn small' + (on ? ' red' : '') + '" data-clo="' + esc(o[0]) + '"' + (o[3] ? ' disabled' : '') + ' style="width:100%;text-align:left;margin:3px 0"><b>' + esc(o[1]) + '</b>' + (o[2] ? '<br><span class="muted" style="font-size:.8em">' + esc(o[2]) + '</span>' : '') + '</button>'; }).join('') + '<div id="bottom"><button class="btn red" id="clOk"' + (sel.length === Math.min(n, opts.filter(function (o) { return !o[3]; }).length) ? '' : ' disabled') + '>Подтвердить</button></div>';
  };
  var m = G.UI.modal(plabel(p), draw());
  var bind = function () {
    m.querySelectorAll('[data-clo]').forEach(function (b) { b.onclick = function () { var v = b.dataset.clo, i = sel.indexOf(v); if (i >= 0) sel.splice(i, 1); else { sel.push(v); if (sel.length > n) sel.shift(); } m.querySelector('.scroll').innerHTML = draw(); bind(); }; });
    var ok = m.querySelector('#clOk'); if (ok) ok.onclick = function () { CL.choose(c, p, sel.slice()); E.refreshSpells(c); CL.topUpRes(c); G.DM.autosave(st); m.remove(); G.UI.clChoices(done); };
  };
  bind();
};
G.UI.clFeats = function (c) {
  var out = [];
  CL.list(c).forEach(function (k) { var l = CL.lv(c, k), sd = CL.subDef(c, k), multi = CL.list(c).length > 1;
    for (var i = 1; i <= l; i++) { ((CL.FEAT[k] || {})[i] || []).forEach(function (f) { if (f[2] === 'sub' || f[2] === 'asi') return; out.push('<li><b>' + esc(f[0]) + '</b>' + (multi ? ' <span class="muted">(' + esc(R.CLASSES[k].name) + ' ' + i + ')</span>' : '') + ' — <span style="font-size:.88em">' + esc(f[1]) + '</span></li>'); });
      if (sd && sd.f && sd.f[i]) sd.f[i].forEach(function (f) { out.push('<li><b>' + esc(f[0]) + '</b> <span class="chip' + (sd.orig ? '' : ' good') + '">' + esc(sd.name) + (sd.orig ? ' · ориг.' : '') + '</span> — <span style="font-size:.88em">' + esc(f[1]) + '</span></li>'); }); } });
  return out;
};
var ARM = { light: 'лёгкие', medium: 'средние', heavy: 'тяжёлые', shield: 'щиты' };
G.UI.clBox = function (c, st) {
  var ls0 = CL.list(c), gn = (G.GN && G.GN.cls ? G.GN.cls(c) : CL.label(c)).split('/'), lab = ls0.length < 2 ? gn[0] : ls0.map(function (k, i) { return (gn[i] || R.CLASSES[k].name) + ' ' + CL.lv(c, k); }).join(' / '); // feminine class names, as in the header
  var h = '<h3>Класс</h3><p>' + esc(lab) + (CL.subLabel(c) ? ' · ' + esc(CL.subLabel(c)) : '') + '</p>';
  var P = CL.pending(c); if (P.length) h += '<p><button class="btn small red" id="bCl">★ Выборы класса: ' + P.length + '</button></p>';
  var cl = CL.choiceLine(c); if (cl.length) h += '<p style="font-size:.85em">' + cl.map(esc).join(' · ') + '</p>';
  var pr = CL.profs(c); h += '<p class="muted" style="font-size:.8em">Доспехи: ' + (Object.keys(pr.armor || {}).map(function (k) { return ARM[k] || k; }).join(', ') || 'нет') + ' · оружие: ' + (Object.keys(pr.weapons || {}).map(function (k) { return k === 'simple' ? 'простое' : k === 'martial' ? 'воинское' : (R.ITEMS[k] ? R.ITEMS[k].name.toLowerCase() : k); }).join(', ') || 'нет') + '</p>';
  if (!CL.armorOk(c)) h += '<p class="bad" style="font-size:.85em">⚠ Надет доспех или щит без владения: помеха на броски СИЛ/ЛОВ, заклинания недоступны.</p>';
  if (c.lvl < 20 && !st.combat) { var cur = c.nextClass && CL.canMulti(c, c.nextClass) ? c.nextClass : c.cls;
    h += '<div class="muted" style="font-size:.8em">Новые уровни идут в класс (мультикласс по правилам SRD):</div><div>' + CL.ORDER.map(function (k) { var okm = CL.canMulti(c, k); return '<button class="btn small' + (cur === k ? ' red' : '') + '" data-nc="' + k + '"' + (okm ? '' : ' disabled title="' + esc('Нужно: ' + CL.prereqText(k)) + '"') + ' style="margin:2px">' + esc(R.CLASSES[k].name) + (CL.lv(c, k) ? ' ' + CL.lv(c, k) : '') + '</button>'; }).join('') + '</div>'; }
  return h;
};
G.UI.clSpellBox = function (c) {
  var st = G.UI.st, h = '';
  CL.list(c).forEach(function (k) { if (!CL.CASTER[k] || !CL.maxLvlFor(c, k) && !CL.cantripN(c, k)) return; var n = CL.spellCount(c, k), have = (c.spk[k] || []).length;
    h += '<p style="font-size:.85em">' + esc(R.CLASSES[k].name) + ': ' + (CL.PREPARED[k] ? 'подготовлено' : 'известно') + ' ' + have + '/' + n + (k === 'wizard' ? ' · в книге ' + (c.book || []).length : '') + ' · СЛ ' + E.spellDC(c, k) + ' · атака ' + G.sgn(E.spellAtk(c, k)) + (n && !st.combat ? ' <button class="btn small" data-prep="' + k + '">' + (CL.PREPARED[k] ? 'Подготовить' : 'Сменить') + '</button>' : '') + '</p>'; });
  var rit = c.spells.filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].rit; }); if (rit.length) h += '<p class="muted" style="font-size:.8em">Ритуалы (без ячейки, +10 минут): ' + rit.map(function (s) { return esc(R.SPELLS[s].name); }).join(', ') + '</p>';
  if (CL.lv(c, 'sorcerer') >= 2 && !st.combat) h += '<p style="font-size:.85em">Источник магии: ' + (c.res.sorc || 0) + ' оч. ' + [1, 2, 3, 4, 5].filter(function (l) { return c.slotsMax[l - 1]; }).map(function (l) { return '<button class="btn small" data-f2s="' + l + '">оч.→' + l + '</button><button class="btn small" data-s2f="' + l + '">' + l + '→оч.</button>'; }).join('') + '</p>';
  return h;
};
G.UI.clPrep = function (k) {
  var st = G.UI.st, c = st.pc, max = CL.maxLvlFor(c, k), always = CL.alwaysSpells(c, k), n = CL.spellCount(c, k) - (k === 'bard' ? ((c.ch && c.ch.secretsC) || []).length : 0);
  var pool = (k === 'wizard' ? (c.book || []) : CL.listFor(c, k)).filter(function (s) { return R.SPELLS[s] && R.SPELLS[s].lvl > 0 && R.SPELLS[s].lvl <= max && always.indexOf(s) < 0; }).sort(function (a, b) { return R.SPELLS[a].lvl - R.SPELLS[b].lvl || (R.SPELLS[a].name < R.SPELLS[b].name ? -1 : 1); });
  var sel = (c.spk[k] || []).filter(function (s) { return pool.indexOf(s) >= 0; });
  var draw = function () { var lv = 0, h = '<p class="muted" style="font-size:.85em">' + (CL.PREPARED[k] ? 'Подготовка после долгого отдыха' : 'Известные заклинания') + ': ' + sel.length + '/' + n + '.' + (always.length ? ' Всегда подготовлены: ' + always.map(function (s) { return esc(R.SPELLS[s].name); }).join(', ') + '.' : '') + '</p>';
    pool.forEach(function (s) { var sp = R.SPELLS[s]; if (sp.lvl !== lv) { lv = sp.lvl; h += '<div class="muted" style="font-size:.8em;margin-top:6px">' + lv + ' круг</div>'; } var on = sel.indexOf(s) >= 0; h += '<button class="btn small' + (on ? ' red' : '') + '" data-ps="' + s + '" style="margin:2px">' + esc(sp.name) + (sp.rit ? ' (р)' : '') + (sp.conc ? ' ◔' : '') + '</button>'; });
    return h + '<div id="bottom"><button class="btn red" id="psOk">Сохранить</button></div>'; };
  var m = G.UI.modal('Заклинания: ' + R.CLASSES[k].name, draw());
  var bind = function () { m.querySelectorAll('[data-ps]').forEach(function (b) { b.onclick = function () { var s = b.dataset.ps, i = sel.indexOf(s); if (i >= 0) sel.splice(i, 1); else if (sel.length < n) sel.push(s); else { G.UI.toast('Лимит: ' + n); return; } m.querySelector('.scroll').innerHTML = draw(); bind(); }; });
    m.querySelector('#psOk').onclick = function () { c.spk[k] = sel.slice(); E.refreshSpells(c); G.DM.autosave(st); m.remove(); G.UI.sheet(); }; };
  bind();
};
G.UI.clBind = function (m, st) {
  var c = st.pc, re = function () { G.DM.autosave(st); m.remove(); G.UI.sheet(); if (G.UI.renderTop) G.UI.renderTop(); };
  var b = m.querySelector('#bCl'); if (b) b.onclick = function () { m.remove(); G.UI.clChoices(function () { G.UI.sheet(); }); };
  m.querySelectorAll('[data-nc]').forEach(function (x) { x.onclick = function () { c.nextClass = x.dataset.nc === c.cls ? null : x.dataset.nc; re(); }; });
  m.querySelectorAll('[data-prep]').forEach(function (x) { x.onclick = function () { m.remove(); G.UI.clPrep(x.dataset.prep); }; });
  m.querySelectorAll('[data-f2s]').forEach(function (x) { x.onclick = function () { var t = CL.fontToSlot(c, +x.dataset.f2s); if (t) G.UI.toast(String(t)); re(); }; });
  m.querySelectorAll('[data-s2f]').forEach(function (x) { x.onclick = function () { var t = CL.slotToFont(c, +x.dataset.s2f); if (t) G.UI.toast(String(t)); re(); }; });
};
})();
