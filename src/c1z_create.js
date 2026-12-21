// c1z_create: v0.6.0 creation additions, kept inside the same 8 steps:
// race step: subrace / dragon ancestry / half-elf +1 picks; class step: level-1 subclass, fighting style, SRD equipment choices;
// stats step: standard array (via the c1 patch); skills step: ranger favoured enemy & terrain.
(function () {
var CR = G.CR, CL = G.CL, R = G.R;
CR.NAMES.dragonborn = ['Кривакс', 'Сорра', 'Тарвен', 'Медраш', 'Арджа']; CR.NAMES.gnome = ['Фиблин', 'Нисси', 'Орсо', 'Варнек', 'Тильда']; CR.NAMES.halfelf = ['Лиран', 'Велена', 'Ирвис', 'Ясмира', 'Дален'];
Object.keys(R.RACES).forEach(function (k) { if (!CR.NAMES[k]) CR.NAMES[k] = CR.NAMES.human; });
var ABS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
CR.rd = function () { var d = CR.d; if (!d || !d.race) return { bonus: {} }; return CL.raceData({ race: d.race, subrace: CL.subOf(d.race, d.subrace), ancestry: d.ancestry || 'red', raceCh: { plus: (d.plus || []).slice() } }); };
var _start = CR.start;
CR.start = function () { _start(); var d = CR.d; d.subrace = null; d.ancestry = 'red'; d.plus = ['con', 'dex']; d.sub = null; d.style = null; d.gear = null; d.fe = null; d.ter = null; CR.render(); };
var chip = function (on, attr, val, txt, tip) { return '<button class="btn small' + (on ? ' red' : '') + '" ' + attr + '="' + val + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + ' style="margin:2px">' + esc(txt) + '</button>'; };
var tag = function (s) { return s.orig ? ' <span class="chip">ориг.</span>' : ' <span class="chip good">SRD</span>'; };
function racePanel(d) {
  var ra = CL.RA[d.race]; if (!ra) return '';
  var h = '<div class="card" id="crx" style="border-color:#cfc3aa"><h3>' + esc(ra.name) + ': уточнение</h3>';
  var subs = Object.keys(ra.subs || {});
  if (subs.length > 1) { var cur = CL.subOf(d.race, d.subrace); h += '<div class="muted" style="font-size:.85em">Подраса</div>' + subs.map(function (s) { return chip(cur === s, 'data-sr', s, ra.subs[s].name + (ra.subs[s].orig ? ' (ориг.)' : ''), (ra.subs[s].traits || []).join('; ')); }).join('');
    var ss = ra.subs[cur]; if (ss) h += '<p style="font-size:.85em;margin:6px 0">' + tag(ss) + ' ' + (ss.traits || []).map(esc).join(' · ') + '</p>'; }
  if (d.race === 'dragonborn') h += '<div class="muted" style="font-size:.85em">Драконий предок (стихия дыхания и сопротивление)</div>' + Object.keys(CL.DRAGON).map(function (k) { return chip(d.ancestry === k, 'data-anc', k, CL.DRAGON[k][0] + ' · ' + CL.DRAGON[k][1]); }).join('');
  if (d.race === 'halfelf') h += '<div class="muted" style="font-size:.85em">+1 к двум характеристикам (кроме ХАР): ' + d.plus.length + '/2</div>' + ABS.filter(function (a) { return a !== 'cha'; }).map(function (a) { return chip(d.plus.indexOf(a) >= 0, 'data-pl', a, R.ABIL_SHORT[a]); }).join('');
  var rd = CR.rd(); h += '<div class="muted" style="font-size:.8em;margin-top:6px">Итог: ' + Object.keys(rd.bonus || {}).map(function (a) { return R.ABIL_SHORT[a] + ' +' + rd.bonus[a]; }).join(', ') + ' · скорость ' + rd.speed + (rd.breathType ? ' · дыхание: ' + rd.breathType + ' (спасбросок ' + R.ABIL_SHORT[rd.breathSave] + ')' : '') + '</div>';
  return h + '</div>';
}
function classPanel(d) {
  var k = d.cls, h = '<div class="card" id="crx" style="border-color:#cfc3aa"><h3>' + esc(R.CLASSES[k].name) + ': выбор</h3>', subs = CL.SUBS[k] || {};
  var sl = CL.SUB_LVL[k];
  if (sl <= 1) { var cur = d.sub && subs[d.sub] ? d.sub : CL.SRD_SUB[k]; h += '<div class="muted" style="font-size:.85em">' + esc(CL.SUB_TITLE[k]) + ' (1 уровень)</div>' + Object.keys(subs).map(function (s) { return chip(cur === s, 'data-sb', s, subs[s].name + (subs[s].orig ? ' (ориг.)' : '')); }).join(''); }
  else h += '<div class="muted" style="font-size:.85em">' + esc(CL.SUB_TITLE[k]) + ' выбирается на ' + sl + ' уровне: ' + Object.keys(subs).map(function (s) { return esc(subs[s].name) + (subs[s].orig ? ' (ориг.)' : ' (SRD)'); }).join(', ') + '</div>';
  if (k === 'fighter') { var st = d.style || 'dueling'; h += '<div class="muted" style="font-size:.85em;margin-top:6px">Боевой стиль</div>' + CL.STYLE_LIST.fighter.map(function (s) { return chip(st === s, 'data-sty', s, CL.STYLES[s][0], CL.STYLES[s][1]); }).join(''); }
  var g = CL.GEAR[k]; if (g) { var gp = d.gear || g.map(function () { return 0; }); h += '<div class="muted" style="font-size:.85em;margin-top:6px">Снаряжение' + (d.gear ? '' : ' (по умолчанию — привычный набор класса)') + '</div>' + g.map(function (grp, i) { return grp.length < 2 ? '<span class="chip">' + esc(grp[0][0]) + '</span>' : '<div>' + grp.map(function (o, j) { return chip(d.gear && gp[i] === j, 'data-gr', i + ':' + j, o[0]); }).join('') + '</div>'; }).join(' '); }
  return h + '</div>';
}
function rangerPanel(d) {
  if (d.cls !== 'ranger') return '';
  var fe = d.fe || 'undead', ter = d.ter || 'swamp';
  return '<div class="card" id="crx2"><h3>Следопыт</h3><div class="muted" style="font-size:.85em">Избранный враг</div>' + Object.keys(CL.FAV_ENEMY).map(function (k) { return chip(fe === k, 'data-fe', k, CL.FAV_ENEMY[k]); }).join('') + '<div class="muted" style="font-size:.85em;margin-top:6px">Исследователь природы</div>' + Object.keys(CL.TERRAIN).map(function (k) { return chip(ter === k, 'data-ter', k, CL.TERRAIN[k]); }).join('') + '</div>';
}
var _render = CR.render;
CR.render = function () {
  var d = CR.d; if (d.plus === undefined) { d.plus = ['con', 'dex']; d.ancestry = d.ancestry || 'red'; }
  var ob = G.UI.app().querySelector('.scroll.pad'), keep = ob && CR._lastStep === d.step ? ob.scrollTop : 0; CR._lastStep = d.step;
  _render(); var app = G.UI.app(), box = app.querySelector('.scroll.pad'); if (!box) return;
  var add = function (html, after) { var w = document.createElement('div'); w.innerHTML = html; var el = w.firstChild; if (after && after.parentNode) after.parentNode.insertBefore(el, after.nextSibling); else box.insertBefore(el, box.firstChild); };
  if (d.step === 0 && d.race) add(racePanel(d), app.querySelector('[data-race="' + d.race + '"]'));
  if (d.step === 1 && d.cls) add(classPanel(d), app.querySelector('[data-cls="' + d.cls + '"]'));
  if (d.step === 5 && d.cls === 'ranger') { var w = document.createElement('div'); w.innerHTML = rangerPanel(d); box.appendChild(w.firstChild); }
  app.querySelectorAll('[data-race]').forEach(function (e) { var o = e.onclick; e.onclick = function () { if (d.race !== e.dataset.race) { d.subrace = null; d.skills = []; CR._focus = true; } o.call(e); }; });
  app.querySelectorAll('[data-sr]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); d.subrace = e.dataset.sr; d.skills = []; CR.render(); }; });
  app.querySelectorAll('[data-anc]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); d.ancestry = e.dataset.anc; CR.render(); }; });
  app.querySelectorAll('[data-pl]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); var a = e.dataset.pl, i = d.plus.indexOf(a); if (i >= 0) d.plus.splice(i, 1); else { d.plus.push(a); if (d.plus.length > 2) d.plus.shift(); } CR.render(); }; });
  app.querySelectorAll('[data-sb]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); d.sub = e.dataset.sb; CR.render(); }; });
  app.querySelectorAll('[data-sty]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); d.style = e.dataset.sty; CR.render(); }; });
  app.querySelectorAll('[data-gr]').forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); var p = e.dataset.gr.split(':'); if (!d.gear) d.gear = CL.GEAR[d.cls].map(function () { return 0; }); d.gear[+p[0]] = +p[1]; CR.render(); }; });
  app.querySelectorAll('[data-fe]').forEach(function (e) { e.onclick = function () { d.fe = e.dataset.fe; CR.render(); }; });
  app.querySelectorAll('[data-ter]').forEach(function (e) { e.onclick = function () { d.ter = e.dataset.ter; CR.render(); }; });
  app.querySelectorAll('[data-cls]').forEach(function (e) { var o = e.onclick; e.onclick = function () { if (d.cls !== e.dataset.cls) { d.sub = null; d.style = null; d.gear = null; d.fe = null; d.ter = null; CR._focus = true; } o.call(e); }; });
  box.scrollTop = keep; var px = app.querySelector('#crx'); if (px && CR._focus) { CR._focus = false; var sel = px.previousSibling; if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'start' }); }
  var ms = app.querySelector('#mStd'); if (ms) ms.onclick = function () { d.method = 'std'; d.base = G.E.suggestArray(d.cls, CL.STD_ARRAY.slice()); d.swap = null; CR.render(); };
};
CR.build = function () {
  var d = CR.d, ch = {};
  if (d.cls === 'fighter' && d.style) ch.style = { fighter: d.style };
  if (d.cls === 'ranger') { ch.fe = [d.fe || 'undead']; ch.terrain = [d.ter || 'swamp']; }
  return G.E.newChar({ name: d.name, race: d.race, subrace: d.subrace, ancestry: d.ancestry, raceCh: d.race === 'halfelf' ? { plus: (d.plus || []).slice(0, 2) } : {}, cls: d.cls, sub: d.sub || undefined, ch: ch, gear: d.gear || undefined, bg: d.bg, align: d.align, gender: d.gender || 'm', look: d.look, base: d.base, skills: d.skills, expertise: d.skills.slice(0, 2) });
};
})();
