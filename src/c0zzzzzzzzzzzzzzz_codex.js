// c0zzzzzzzzzzzzzzz_codex: v0.6.9 the encyclopedia screen. Home: a search over everything and the sections with their counts;
// a section: its entries with filters (spells by circle, kind and class; creatures by kind; items by kind; skills or feats) and a
// search inside it; an article: a creature's engraving or a person's portrait, a description, a table, lists, folding blocks and
// links to other articles («← назад» walks back). Opens from the menu, the journal, the hero's sheet, the title screen and the
// map's place sheet («📖 В энциклопедии»); a link «Показать на карте» opens the map on that place. Every string is escaped.
(function () {
var CX = G.CX;
G.UI.codexCss = function () {
  if (document.getElementById('cxcss')) return; var c = document.createElement('style'); c.id = 'cxcss';
  c.textContent = '.cxnav{display:flex;gap:6px;align-items:center;margin:0 0 8px}.cxnav button{min-height:36px;padding:6px 10px;background:var(--panel);color:var(--bone);border:1px solid var(--line2);border-radius:2px}.cxnav .cxcrumb{flex:1;min-width:0;font-size:.8em;color:var(--ash);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#cxq{width:100%;box-sizing:border-box;padding:10px;background:var(--panel);color:var(--bone);border:1px solid var(--line2);border-radius:2px;font-size:.95em;margin:0 0 8px}' +
    '.cxgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.cxtile{text-align:left;padding:10px 9px;background:var(--panel);color:var(--bone);border:1px solid var(--line);border-radius:2px;min-height:78px}.cxtile:active{border-color:var(--acc)}' +
    '.cxtile .ic{color:var(--acc-hi);font-size:1.15em;margin-right:4px}.cxtile b{font-size:.95em}.cxtile .n{float:right;font-size:.75em;color:var(--ash)}.cxtile .d{display:block;font-size:.72em;color:var(--ash);margin-top:4px;line-height:1.25}' +
    '.cxrow{display:block;width:100%;text-align:left;padding:8px 10px;margin:0 0 4px;background:var(--panel);color:var(--bone);border:1px solid var(--line);border-radius:2px}.cxrow:active{border-color:var(--acc)}.cxrow span{display:block;font-size:.76em;color:var(--ash);margin-top:2px}' +
    '.cxf{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px;align-items:center}.cxf .lb{font-size:.72em;color:var(--ash);letter-spacing:1px;text-transform:uppercase;margin-right:2px}.cxf button{font-size:.76em;padding:4px 8px;min-height:30px;background:var(--panel);color:var(--ash);border:1px solid var(--line);border-radius:2px}.cxf button.on{color:var(--bone);border-color:var(--acc);background:var(--acc-d)}' +
    '.cxart h2{margin:2px 0 0;font-size:1.25em}.cxart .sub{color:var(--ash);font-size:.84em;margin:2px 0 8px}.cxart p{margin:6px 0;line-height:1.42}.cxart h4{margin:12px 0 4px;font-size:.76em;letter-spacing:2px;text-transform:uppercase;color:var(--ash)}' +
    '.cxart ul{margin:4px 0;padding-left:18px}.cxart li{margin:3px 0;line-height:1.35}.cxkv{width:100%;border-collapse:collapse;font-size:.88em;margin:6px 0}.cxkv td{border-bottom:1px solid var(--line);padding:5px 4px;vertical-align:top}.cxkv td:first-child{color:var(--ash);width:38%}' +
    '.cxart details{border:1px solid var(--line);border-radius:2px;margin:4px 0;padding:6px 8px;background:rgba(14,12,17,.6)}.cxart summary{cursor:pointer;font-size:.92em}.cxart .cxnote{font-size:.84em;color:var(--ash);font-style:italic}' +
    '.cxpic{display:flex;justify-content:center;margin:4px 0 6px}.cxpic canvas,.cxpic svg{border:1px solid var(--line2);background:#0b0a0d}.cxl{cursor:pointer}.chip.cxl[disabled]{opacity:.6;cursor:default}.cxempty{color:var(--ash);font-size:.9em;margin:10px 0}';
  document.head.appendChild(c);
};
var esc2 = function (s) { return G.esc(s); };
G.UI.codexBlock = function (b) {
  var h = '';
  if (b.h) h += '<h4>' + esc2(b.h) + '</h4>';
  if (b.p) h += '<p>' + esc2(b.p) + '</p>';
  if (b.kv) h += '<table class="cxkv">' + b.kv.map(function (r) { return '<tr><td>' + esc2(r[0]) + '</td><td>' + esc2(r[1]) + '</td></tr>'; }).join('') + '</table>';
  if (b.ul) h += '<ul>' + b.ul.map(function (x) { return '<li>' + esc2(x) + '</li>'; }).join('') + '</ul>';
  if (b.links) h += '<div>' + b.links.map(function (l) { return '<button class="chip cxl"' + (l.r ? ' data-cx="' + esc2(l.r) + '"' : ' disabled') + (l.s ? ' title="' + esc2(l.s) + '"' : '') + '>' + esc2(l.t) + '</button>'; }).join('') + '</div>';
  if (b.note) h += '<p class="cxnote">' + esc2(b.note) + '</p>';
  if (b.det) h += '<details><summary>' + esc2(b.det) + '</summary>' + (b.b || []).map(G.UI.codexBlock).join('') + '</details>';
  return h;
};
// what the hero would see: the encyclopedia of the running game, or the static parts on the title screen
var gst = function () { var st = G.UI.st; return st && st.pc ? st : null; };
G.UI.codexHtml = function (v) {
  var st = gst(), h = '', S = v.sec ? CX.sec(v.sec) : null;
  var nav = '<div class="cxnav">' + (v.depth ? '<button data-cxback title="Назад">←</button>' : '') + (v.sec ? '<button data-cx="" title="Все разделы">☰</button>' : '') + '<span class="cxcrumb">' + (S ? esc2(S.t) : 'Все разделы') + '</span></div>';
  if (!v.sec) {
    h += nav + '<input id="cxq" type="search" placeholder="Поиск: заклинание, существо, фракция, место…" autocomplete="off" value="' + esc2(v.q || '') + '"><div id="cxres">' + G.UI.codexHome(st, v.q) + '</div>';
    return h;
  }
  if (!v.id) {
    var F = CX.FILTERS[v.sec] || [], f = v.f || {};
    h += nav + '<div class="cxart"><h2>' + esc2(S.ic + ' ' + S.t) + '</h2><div class="sub">' + esc2(S.d) + '</div></div>';
    F.forEach(function (fl) { h += '<div class="cxf"><span class="lb">' + esc2(fl[1]) + '</span><button data-cxf="' + fl[0] + '=" class="' + (!f[fl[0]] ? 'on' : '') + '">все</button>' + fl[2].map(function (o) { return '<button data-cxf="' + fl[0] + '=' + esc2(o[0]) + '" class="' + (f[fl[0]] === o[0] ? 'on' : '') + '">' + esc2(o[1]) + '</button>'; }).join('') + '</div>'; });
    h += '<input id="cxq" type="search" placeholder="Найти в разделе…" autocomplete="off" value="' + esc2(v.q || '') + '"><div id="cxres">' + G.UI.codexRows(st, v) + '</div>';
    return h;
  }
  var a = CX.entry(st, v.sec, v.id);
  if (!a) return nav + '<p class="cxempty">Об этом ты пока ничего не знаешь.</p>';
  h += nav + '<div class="cxart">';
  if (a.art && a.art.look) h += '<div class="cxpic"><canvas width="132" height="132" data-look="' + esc2(a.art.look) + '"></canvas></div>';
  if (a.art && a.art.npc && st) { try { h += '<div class="cxpic">' + G.NP.svg(st, a.art.npc, 96) + '</div>'; } catch (e) {} }
  h += '<h2>' + esc2(a.t) + '</h2><div class="sub">' + esc2(a.s || '') + '</div>' + (a.b || []).map(G.UI.codexBlock).join('') + '</div>';
  return h;
};
G.UI.codexHome = function (st, q) {
  if (q && q.trim().length >= 2) { var r = CX.search(st, q, 80); return r.length ? r.map(function (x) { return '<button class="cxrow" data-cx="' + esc2(x.sec + ':' + x.id) + '"><b>' + esc2(x.t) + '</b><span>' + esc2(x.s) + '</span></button>'; }).join('') : '<p class="cxempty">Ничего не нашлось.</p>'; }
  var n = CX.counts(st);
  return '<div class="cxgrid">' + CX.SECTIONS.map(function (S) { return '<button class="cxtile" data-cx="' + S.id + '"><span class="n">' + (n[S.id] || 0) + '</span><span class="ic">' + S.ic + '</span><b>' + esc2(S.t) + '</b><span class="d">' + esc2(S.d) + '</span></button>'; }).join('') + '</div>' +
    (st ? '' : '<p class="cxempty">Места, знакомые, задания и культы появятся, когда начнётся игра.</p>');
};
G.UI.codexRows = function (st, v) {
  var l = CX.filtered(st, v.sec, v.f, v.q);
  if (!l.length) return '<p class="cxempty">' + (CX.list(st, v.sec).length ? 'Под фильтр ничего не подходит.' : v.sec === 'sects' ? 'О тайных культах ты пока не слышал.' : v.sec === 'people' ? 'Ты ещё ни с кем не познакомился.' : 'Пока здесь пусто — узнаешь в пути.') + '</p>';
  var more = '';
  if (v.sec === 'monsters') { var hid = Object.keys(G.R.MONSTERS).length - CX.list(st, 'monsters').length; if (hid > 0) more = '<p class="cxempty">Ещё ' + hid + ' ' + CX.plural(hid, 'существо появится', 'существа появятся', 'существ появятся') + ' здесь, когда ты их встретишь.</p>'; }
  if (v.sec === 'quests' && st) { var hidQ = G.QL.LINES.filter(function (L) { return !G.QL.owner(st, L.id) && G.QL.heard(st).indexOf(L) < 0; }).length; if (hidQ) more = '<p class="cxempty">Ещё ' + hidQ + ' ' + CX.plural(hidQ, 'легенда ждёт', 'легенды ждут', 'легенд ждут') + ' — о них узнают в пути.</p>'; }
  return '<div class="muted" style="font-size:.76em;margin:0 0 4px">' + l.length + ' ' + CX.plural(l.length, 'статья', 'статьи', 'статей') + '</div>' + l.map(function (e) { return '<button class="cxrow" data-cx="' + esc2(v.sec + ':' + e.id) + '"><b>' + esc2(e.t) + '</b>' + (e.s ? '<span>' + esc2(e.s) + '</span>' : '') + '</button>'; }).join('') + more;
};
G.UI.codexDraw = function (m) {
  var v = m._view, box = m.querySelector('#cxbody'); box.innerHTML = G.UI.codexHtml(v);
  var sc = m.querySelector('.scroll'); if (sc && !v.keep) sc.scrollTop = 0; v.keep = false;
  box.querySelectorAll('canvas[data-look]').forEach(function (cv) { try { G.ART.enemy(cv, cv.dataset.look, false); } catch (e) {} });
  G.UI.codexBind(m);
};
G.UI.codexBind = function (m) {
  var box = m.querySelector('#cxbody');
  box.querySelectorAll('[data-cx]').forEach(function (b) { b.onclick = function () { G.UI.codexGo(m, b.dataset.cx); }; });
  var bk = box.querySelector('[data-cxback]'); if (bk) bk.onclick = function () { var p = m._stack.pop(); if (p) { m._view = p; p.keep = false; G.UI.codexDraw(m); } };
  box.querySelectorAll('[data-cxf]').forEach(function (b) { b.onclick = function () { var kv = b.dataset.cxf.split('='), v = m._view; v.f = Object.assign({}, v.f || {}); v.f[kv[0]] = kv.slice(1).join('='); v.keep = true; G.UI.codexDraw(m); }; });
  var q = box.querySelector('#cxq'); if (q) q.oninput = function () { var v = m._view; v.q = q.value; var res = box.querySelector('#cxres'); res.innerHTML = v.sec ? G.UI.codexRows(gst(), v) : G.UI.codexHome(gst(), v.q); res.querySelectorAll('[data-cx]').forEach(function (b) { b.onclick = function () { G.UI.codexGo(m, b.dataset.cx); }; }); };
};
G.UI.codexGo = function (m, ref, fresh) {
  var r = CX.ref(ref);
  if (r.sec === 'map') { if (G.UI.st && G.UI.st.pc && G.UI.map) G.UI.map(r.id); return; }
  if (r.sec && !CX.sec(r.sec)) r = { sec: '', id: '', f: null };
  var v = { sec: r.sec, id: r.id, f: r.f || {}, q: '' };
  if (!fresh && m._view) { m._stack.push(m._view); if (m._stack.length > 40) m._stack.shift(); }
  v.depth = m._stack.length; m._view = v; G.UI.codexDraw(m);
};
G.UI.codex = function (ref) {
  G.UI.codexCss(); var m = document.querySelector('.modal.cxm');
  if (!m) { m = G.UI.modal('Энциклопедия', '<div id="cxbody"></div>'); m.classList.add('cxm'); m._stack = []; G.UI.codexGo(m, ref || '', true); return m; }
  document.body.appendChild(m); G.UI.topModal = m; // over the map or the journal it was opened from
  G.UI.codexGo(m, ref || '', !m._view); return m;
};
// entry points: the menu, the journal, the hero's sheet, the title screen
var _menu = G.UI.menu;
G.UI.menu = function () { var r = _menu.apply(this, arguments); try { var m = G.UI.topModal, at = m && m.querySelector('#mSave'); if (at && !m.querySelector('#mCodex')) { at.insertAdjacentHTML('beforebegin', '<button class="btn" id="mCodex">📚 Энциклопедия</button>'); m.querySelector('#mCodex').onclick = function () { m.remove(); G.UI.codex(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
var _jr = G.UI.journal;
G.UI.journal = function () { var r = _jr.apply(this, arguments); try { var m = G.UI.topModal, tabs = m && m.querySelector('.tabs'); if (tabs && !tabs.querySelector('[data-cxopen]')) { tabs.insertAdjacentHTML('beforeend', '<button data-cxopen="1">📚 Энциклопедия</button>'); tabs.querySelector('[data-cxopen]').onclick = function () { G.UI.codex(); }; } } catch (e) { if (G.DEBUG) throw e; } return r; };
var _sh = G.UI.sheet;
G.UI.sheet = function () { var r = _sh.apply(this, arguments); try { var st = G.UI.st, m = G.UI.topModal; if (!m || !st || !st.pc || m.querySelector('#bCodex')) return r;
  var at = m.querySelector('#bHome') || m.querySelector('#bFw') || m.querySelector('#bDark') || m.querySelector('#bMx') || m.querySelector('#bWard') || m.querySelector('#bLook');
  if (at) { at.insertAdjacentHTML('afterend', ' <button class="btn small" id="bCodex" style="margin-top:8px">📚 Энциклопедия</button>'); m.querySelector('#bCodex').onclick = function () { G.UI.codex(); }; }
  // the hero's spells in the sheet open their articles
  var c = st.pc, by = {}; (c.cantrips || []).concat(c.spells || []).forEach(function (k) { var sp = G.R.SPELLS[k]; if (sp) by[sp.name + (sp.lvl ? ' ' + sp.lvl : '')] = k; });
  m.querySelectorAll('span.chip').forEach(function (ch) { var k = by[ch.textContent]; if (!k || ch.dataset.cx) return; ch.dataset.cx = 'spells:' + k; ch.classList.add('cxl'); ch.style.textDecoration = 'underline dotted'; ch.onclick = function () { G.UI.codex('spells:' + k); }; });
  } catch (e) { if (G.DEBUG) throw e; } return r; };
var _title = G.UI.title;
if (_title) G.UI.title = function () { var r = _title.apply(this, arguments); try { var app = G.UI.app && G.UI.app(); if (app && !app.querySelector('#bCodexT')) { var last = app.querySelector('#bAI'); if (last) { last.insertAdjacentHTML('afterend', '<button class="btn" id="bCodexT">📚 Энциклопедия</button>'); app.querySelector('#bCodexT').onclick = function () { G.UI.codex(); }; } } } catch (e) { if (G.DEBUG) throw e; } return r; };
})();
