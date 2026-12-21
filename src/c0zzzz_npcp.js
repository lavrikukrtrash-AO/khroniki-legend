// c0zzzz_npcp: v0.5.8 NPC portraits in the UI: «Знакомые» tab (portrait, role, attitude, facts), trade window header, «знакомство» card in the story.
G.UI.npcFace = function (who, size) { return G.NP.svg(G.UI.st, who, size || 56); };
G.UI.npcAtt = function (e) { var out = []; if (e.att) out.push(e.att); if (e.rel) out.push((e.rel > 0 ? 'друг ' : 'враг ') + G.sgn(e.rel)); if (e.bond) out.push('♥ ' + e.bond); return out; };
G.UI.npcCard = function (e) {
  var st = G.UI.st, att = G.UI.npcAtt(e);
  return '<div class="card npccard" data-alias="' + esc(e.alias) + '" style="display:flex;gap:10px;align-items:flex-start"><div class="npcface" data-face="' + esc(e.alias) + '" style="flex:0 0 64px;cursor:pointer">' + G.UI.npcFace(e, 64) + '</div><div style="flex:1;min-width:0"><b>' + esc(e.name) + '</b>' + (G.NP.ageHtml ? ' ' + G.NP.ageHtml(G.UI.st, e) : '') + (e.role ? '<br><span class="muted">' + esc(e.role) + '</span>' : '') +
    (att.length ? '<br>' + att.map(function (a) { return '<span class="chip' + (/^враг/.test(a) ? ' bad' : /^друг|♥/.test(a) ? ' good' : '') + '">' + esc(a) + '</span>'; }).join(' ') : '') + (e.venue ? '<br><span class="muted" style="font-size:.82em">📍 ' + esc(e.venue) + '</span>' : '') +
    (e.facts.length ? '<ul style="margin:6px 0 0;padding-left:16px;font-size:.85em">' + e.facts.slice(-4).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') + '</div></div>';
};
G.UI.npcTab = function (st) {
  var list = G.NP.known(st); if (!list.length) return '<p class="muted">Ты ещё никого толком не знаешь. Люди, с которыми ты поговоришь, появятся здесь — с лицом, ролью и тем, что они тебе рассказали.</p>';
  return '<p class="muted" style="font-size:.82em;margin-top:0">Знакомых: ' + list.length + '. Нажми на портрет, чтобы рассмотреть.</p>' + list.map(G.UI.npcCard).join('');
};
G.UI.npcBind = function (root) {
  root.querySelectorAll('[data-face],[data-npcintro]').forEach(function (el) { el.onclick = function () { var al = el.dataset.face || el.dataset.npcintro, e = G.NP.known(G.UI.st).filter(function (x) { return x.alias === al; })[0] || { alias: al, name: al, role: '', facts: [] }; var p = G.NP.get(G.UI.st, e); G.UI.modal(e.name, '<div style="text-align:center">' + (p.none ? '' : G.NP.svg(G.UI.st, e, 220)) + '</div><p style="text-align:center"><b>' + esc(e.name) + '</b>' + (G.NP.ageHtml ? '<br>' + G.NP.ageHtml(G.UI.st, e, true) : '') + '<br><span class="muted">' + esc(e.role || '') + '</span></p>' + (G.UI.npcAtt(e).length ? '<p style="text-align:center">' + G.UI.npcAtt(e).map(esc).join(' · ') + '</p>' : '') + (e.facts.length ? '<ul>' + e.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') + (G.UI.npcMore ? G.UI.npcMore(e) : '')); }; });
};
G.UI.npcIntro = function (l) {
  return '<div class="npcintro" data-npcintro="' + esc(l.alias) + '" style="display:flex;gap:10px;align-items:center;margin:2px 0 12px;padding:6px 8px;border:1px solid #342d3c;border-radius:8px;background:#131116;cursor:pointer">' + G.UI.npcFace({ name: l.name, role: l.role }, 44) + '<div style="min-width:0"><span class="muted" style="font-size:.74em">знакомство</span><br><b>' + esc(l.name) + '</b>' + (G.NP.ageHtml ? ' ' + G.NP.ageHtml(G.UI.st, { name: l.name, role: l.role }) : '') + (l.role ? '<br><span class="muted" style="font-size:.82em">' + esc(l.role) + '</span>' : '') + '</div></div>';
};
G.UI.npcHead = function (st, id, d) {
  var nm = String(d.name || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim(), role = G.TR.TYPE_RU[d.type] || '', who;
  if (/^(Склад|Корчма|Трактир|Лавка)/.test(nm)) { var q = nm.match(/«([^»]+)»/); who = { name: (d.type === 'tavern' ? 'Хозяин' : 'Приказчик') + (q ? ' «' + q[1] + '»' : ''), role: d.type === 'tavern' ? 'хозяин корчмы' : 'приказчик гильдии' }; } else who = { name: nm, role: role };
  var kn = G.NP.known(st).filter(function (e) { return e.alias === G.NP.alias(who.name); })[0]; if (kn) who = { name: kn.name, role: kn.role || who.role, look: kn.look }; G.NP.markMet(st, who.name, who.role);
  return '<div style="display:flex;gap:10px;align-items:center;margin-bottom:6px" data-npcintro="' + esc(G.NP.alias(who.name)) + '">' + G.NP.svg(st, who, 56) + '<div style="min-width:0"><b>' + esc(who.name) + '</b>' + (G.NP.ageHtml ? ' ' + G.NP.ageHtml(st, who) : '') + '<br><span class="muted" style="font-size:.82em">' + esc(who.role || '') + '</span></div></div>';
};
