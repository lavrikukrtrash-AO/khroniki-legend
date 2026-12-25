// c0yy_wardrobe: v0.6.3 the wardrobe in play — change clothes and colour, put armour on or off, hide it on the portrait; the master is told.
// v0.6.7: also headgear, masks and cloaks from the bag (one per slot); all of it shows on the portrait.
G.UI.wardrobe = function () {
  var st = G.UI.st; if (!st || !st.pc) return; var c = st.pc;
  if (st.combat && !st.combat.over) { G.UI.toast('В бою не переодеваются — сначала закончи бой.'); return; }
  var L0 = G.AP.norm(c.look, G.GN.of(c)), d = { clothes: G.DR.cur(c, L0), clothCol: L0.clothCol, armorVis: L0.armorVis, eq: {}, own: (L0.col || {}).cloth || '', ownOn: !!(L0.col || {}).cloth }; // v0.9.10: the player's own cloth colour from the editor
  var WSL = [['head', 'Голова'], ['face', 'Лицо'], ['cloak', 'Плащ']], wslot = function (it) { var df = G.IS.def(it); return df && df.kind === 'armor' ? 'armor' : df && WSL.some(function (x) { return x[0] === df.slot; }) ? df.slot : ''; };
  c.inv.forEach(function (it, i) { if (wslot(it)) d.eq[i] = !!it.eq; });
  var m = G.UI.modal('Гардероб', ''), body = m.querySelector('.scroll') || m;
  var preview = function () {
    var cl = G.clone(c); cl.look = Object.assign(G.AP.norm(cl.look, G.GN.of(cl)), { clothes: d.clothes, clothCol: d.clothCol, armorVis: d.armorVis }); cl.look.col = Object.assign({}, cl.look.col); if (d.ownOn && d.own) cl.look.col.cloth = d.own; else delete cl.look.col.cloth;
    cl.inv.forEach(function (it, i) { if (d.eq[i] !== undefined) it.eq = d.eq[i]; else if (G.IS.def(it) && G.IS.def(it).kind === 'clothes') it.eq = G.IS.def(it).style === d.clothes; });
    return cl;
  };
  var CH = G.LK.CHIP, g = G.GN.of(c);
  var draw = function () {
    var pv = preview(), y = body.scrollTop;
    var styles = G.AP.field('clothes').opts.filter(function (o) { return G.DR.owned(c, o[0]); });
    var armors = c.inv.map(function (it, i) { return [it, i]; }).filter(function (x) { var df = G.IS.def(x[0]); return df && df.kind === 'armor'; });
    var h = '<div class="lked">' +
      '<div class="card" style="display:flex;gap:12px;align-items:flex-start;padding:10px"><div class="pxframe" style="flex:0 0 auto;margin:4px">' + G.AP.svg(pv, { size: G.LK.PV }) + '</div>' +
      '<div style="flex:1;min-width:0"><div class="lkcap" style="color:var(--bone)">Как ты выглядишь</div><p style="font-size:.84em;margin:6px 0 0;font-family:\'DQBody\',serif">' + G.esc(G.DR.say(pv)) + '</p><p style="font-size:.84em;margin:6px 0 0;font-family:\'DQBody\',serif">КД: ' + G.E.ac(pv) + (G.E.ac(pv) !== G.E.ac(c) ? ' (сейчас ' + G.E.ac(c) + ')' : '') + '</p></div></div>';
    h += '<div class="lklbl">Что надеть</div><div class="lkrow" style="display:flex;flex-wrap:wrap">' + styles.map(function (o) { var s = G.DR.BY[o[0]]; return '<button class="btn' + (d.clothes === o[0] ? ' red' : '') + '" data-wd-s="' + o[0] + '" style="' + CH + '">' + (s && s.item ? '★ ' : '') + (o[0] === 'auto' ? 'по классу (' + G.DR.name(G.DR.autoStyle(c), g) + ')' : G.DR.name(o[0], g)) + '</button>'; }).join('') + '</div>';
    var locked = G.DR.STYLES.filter(function (s) { return s.item && !G.DR.owned(c, s.id); });
    if (locked.length) h += '<p class="muted" style="font-size:.78em;margin:2px 0 0;font-family:\'DQBody\',serif">★ особые наряды открываются, когда они есть в вещах. Пока нет: ' + locked.map(function (s) { return s.name; }).join(', ') + '. Их продают в дорогих и церковных лавках, у скупщиков, их можно найти или получить по сюжету.</p>';
    h += '<div class="lklbl">Цвет</div><div class="lkrow" style="display:flex;flex-wrap:wrap">' + (d.own ? '<button class="btn' + (d.ownOn ? ' red' : '') + '" data-wd-own style="' + CH + '"><span class="lksw" style="background:' + d.own + '"></span>свой</button>' : '') + G.DR.COLS.map(function (x) { return '<button class="btn' + (d.clothCol === x[0] && !d.ownOn ? ' red' : '') + '" data-wd-c="' + x[0] + '" style="' + CH + '">' + G.LK.swatch('clothCol', x[0]) + x[1] + '</button>'; }).join('') + '</div>';
    h += '<div class="lklbl">Доспех</div>';
    if (!armors.length) h += '<p class="muted" style="font-size:.84em;font-family:\'DQBody\',serif">Доспехов в вещах нет.</p>';
    else h += '<div class="lkrow" style="display:flex;flex-wrap:wrap">' + armors.map(function (x) { var on = d.eq[x[1]]; return '<button class="btn' + (on ? ' red' : '') + '" data-wd-a="' + x[1] + '" style="' + CH + '">' + (on ? '✓ ' : '') + G.esc(G.N.itemName(x[0])) + ' — ' + (on ? 'надет' : 'снят') + '</button>'; }).join('') + '</div><p class="muted" style="font-size:.78em;margin:2px 0 0;font-family:\'DQBody\',serif">Без доспеха КД ниже, зато легче идти и проще сойти за своего. Надеть доспех — несколько минут, в бою нельзя.</p>';
    WSL.forEach(function (sl) {
      var list = c.inv.map(function (it, i) { return [it, i]; }).filter(function (x) { return wslot(x[0]) === sl[0]; }); if (!list.length) return;
      h += '<div class="lklbl">' + sl[1] + '</div><div class="lkrow" style="display:flex;flex-wrap:wrap">' + list.map(function (x) { var on = d.eq[x[1]]; return '<button class="btn' + (on ? ' red' : '') + '" data-wd-w="' + x[1] + '" style="' + CH + '">' + (on ? '✓ ' : '') + G.esc(G.N.itemName(x[0])) + '</button>'; }).join('') + '</div>';
    });
    h += '<div class="lklbl">Доспех на портрете</div><div class="lkrow" style="display:flex;flex-wrap:wrap">' + [['show', 'показывать'], ['hide', 'скрыть (носить под плащом)']].map(function (o) { return '<button class="btn' + (d.armorVis === o[0] ? ' red' : '') + '" data-wd-v="' + o[0] + '" style="' + CH + '">' + o[1] + '</button>'; }).join('') + '</div>';
    h += '<p class="muted" style="font-size:.78em;margin:2px 0 0;font-family:\'DQBody\',serif">Что из надетого рисовать на портрете (шлем, плащ, щит, оружие…), выбирается в «Настройках».</p>';
    h += '<div class="row" style="margin-top:12px"><button class="btn red" id="wdOk" style="min-height:46px">Переодеться</button><button class="btn ghost" id="wdNo" style="min-height:46px">Отмена</button></div></div>';
    body.innerHTML = h; body.scrollTop = y;
    body.querySelectorAll('[data-wd-s]').forEach(function (b) { b.onclick = function () { d.clothes = b.dataset.wdS; draw(); }; });
    body.querySelectorAll('[data-wd-c]').forEach(function (b) { b.onclick = function () { d.clothCol = b.dataset.wdC; d.ownOn = false; draw(); }; });
    var ow = body.querySelector('[data-wd-own]'); if (ow) ow.onclick = function () { d.ownOn = true; draw(); };
    body.querySelectorAll('[data-wd-v]').forEach(function (b) { b.onclick = function () { d.armorVis = b.dataset.wdV; draw(); }; });
    body.querySelectorAll('[data-wd-a]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.wdA, on = !d.eq[i]; Object.keys(d.eq).forEach(function (k) { if (wslot(c.inv[+k]) === 'armor') d.eq[k] = false; }); d.eq[i] = on; draw(); }; });
    body.querySelectorAll('[data-wd-w]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.wdW, sl = wslot(c.inv[i]), on = !d.eq[i]; Object.keys(d.eq).forEach(function (k) { if (wslot(c.inv[+k]) === sl) d.eq[k] = false; }); d.eq[i] = on; draw(); }; });
    body.querySelector('#wdNo').onclick = function () { m.remove(); };
    body.querySelector('#wdOk').onclick = function () { var r = G.UI.wardrobeApply(st, d); m.remove(); if (r) G.UI.toast(r); if (G.UI.renderTop) G.UI.renderTop(); if (G.UI.renderGame && document.getElementById('story')) G.UI.renderGame(); };
  };
  draw();
  return m;
};
// apply the wardrobe choice: armour first (equip / unequip), then the clothes; one line in the story and one note for the master
G.UI.wardrobeApply = function (st, d) {
  var c = st.pc, before = G.DR.say(c) + '|' + G.AP.norm(c.look, G.GN.of(c)).armorVis;
  Object.keys(d.eq).forEach(function (k) { var i = +k, it = c.inv[i]; if (!it) return; if (d.eq[k] && !it.eq) G.IS.equip(c, i); else if (!d.eq[k] && it.eq) G.IS.unequip(c, it); });
  if (d.own !== undefined && c.look && c.look.col) { c.look.col = Object.assign({}, c.look.col); if (d.ownOn && d.own) c.look.col.cloth = d.own; else delete c.look.col.cloth; }
  var r = G.DR.wear(c, d.clothes, d.clothCol); if (!r.ok) return r.why;
  c.look.armorVis = d.armorVis === 'hide' ? 'hide' : 'show';
  var now = G.DR.say(c); if (now + '|' + c.look.armorVis === before) return '';
  if (before.split('|')[0] !== now) { st.log.push({ t: 'sys', s: '👘 ' + G.GN.f(c, 'Ты переоделся', 'Ты переоделась', 'Ты переодеваешься') + ': ' + now.replace(/^одежда: /, '') + '.' }); G.DR.tell(st, now); }
  G.DM.autosave(st); return 'Готово';
};
