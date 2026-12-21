// a4zzzz_cont: v0.5.7 continuity. Named venues and NPCs persist per place (state + saves): name, role, look, attitude and what they told the hero.
// The master gets them in context; «возвращаюсь в трактир» resolves to the stored venue; a new name for a known venue is overwritten.
G.CT = {};
G.CT.KINDS = [['tavern', /(трактир|таверн|корчм|кабак|кабач|харчевн|постоял[а-яё]* двор|пивн|забегаловк)/, 'трактир'], ['bath', /(бан[яиюе]|купальн|парильн)/, 'баня'], ['inn', /(гостиниц|ночлежк)/, 'ночлежка'], ['shop', /(лавк|лавочк|мастерск|прилав)/, 'лавка'], ['temple', /(храм|часовн|церк|капищ)/, 'храм'], ['smithy', /(кузниц|кузн[ея])/, 'кузница'], ['brothel', /(дом утех|бордел)/, 'дом утех']];
G.CT.KEEPER_RE = /(трактирщи[кц][а-яё]*|хозя(?:ин|йк|ин)[а-яё]*|корчмар[а-яё]*|кабатчи[кц][а-яё]*|банщи[кц][а-яё]*|лавочни[кц][а-яё]*|торговк[а-яё]*|кузнец[а-яё]*)\s+([А-ЯЁа-яё][а-яё]{2,}(?:\s+[А-ЯЁа-яё][а-яё]{2,})?)/gi;
G.CT.capName = function (s) { var w = String(s).split(/\s+/), out = []; for (var i = 0; i < w.length; i++) { if (!/^[А-ЯЁ]/.test(w[i])) break; out.push(w[i]); } return out.join(' '); };
G.CT.RETURN_RE = /(возвращ|вернусь|вернуться|снова|опять|обратно|назад в|туда же|в тот же|в ту же|в то же)/;
G.CT.SEED = { velgrad: [['Висельный гусь', 'tavern', 'lower', 'Марта Беззубая', 'хозяйка трактира «Висельный гусь»'], ['Тёплый Ключ', 'bath', 'lower', 'Матушка Хедвиг', 'хозяйка бани «Тёплый Ключ»']], brodishche: [['Мокрый грош', 'tavern', 'brodishche', '', '']], belovodye: [['Золотой карп', 'tavern', 'belovodye', '', '']], medyanka: [['Медный котёл', 'tavern', 'medyanka', 'Рада', 'хозяйка постоялого двора «Медный котёл»']] };
G.CT.key = function (name) { return G.AG.lc(name).replace(/[«»"'.,!?]/g, '').replace(/\s+/g, ' ').trim(); };
G.CT.kindOf = function (word) { var s = G.AG.lc(word); for (var i = 0; i < G.CT.KINDS.length; i++) if (G.CT.KINDS[i][1].test(s)) return G.CT.KINDS[i][0]; return ''; };
G.CT.kindRu = function (k) { var x = G.CT.KINDS.filter(function (y) { return y[0] === k; })[0]; return x ? x[2] : 'место'; };
G.CT.fem = function (name) { var f = String(name || '').split(/\s+/)[0]; return /[ая]$/i.test(f) && !/(Илья|Фома|Никита|Кузьма|Савва|Лука|Сила|Добрыня)$/i.test(f); };
G.CT.ensure = function (st) {
  if (!st.venues || typeof st.venues !== 'object') st.venues = {}; if (!st.cast || typeof st.cast !== 'object') st.cast = {};
  Object.keys(G.CT.SEED).forEach(function (node) { G.CT.SEED[node].forEach(function (s) { var v = G.CT.venueBy(st, node, s[0]); if (!v) { v = G.CT.addVenue(st, node, s[0], s[1], s[2], true); if (s[3]) { G.CT.addCast(st, { name: s[3], role: s[4], node: node, venue: v.id, seed: true }); v.keeper = G.CT.key(s[3]); } } }); });
  return st;
};
G.CT.list = function (st, node) { G.CT.ensure0(st); return st.venues[node] = st.venues[node] || []; };
G.CT.ensure0 = function (st) { if (!st.venues) st.venues = {}; if (!st.cast) st.cast = {}; };
G.CT.venueBy = function (st, node, name) { var k = G.CT.key(name); return G.CT.list(st, node).filter(function (v) { return G.CT.key(v.name) === k; })[0] || null; };
G.CT.venueId = function (st, id) { var out = null; Object.keys(st.venues || {}).forEach(function (n) { (st.venues[n] || []).forEach(function (v) { if (v.id === id) out = v; }); }); return out; };
G.CT.addVenue = function (st, node, name, kind, region, seed) { var l = G.CT.list(st, node); var v = { id: node + ':' + G.CT.key(name), node: node, name: String(name).slice(0, 40), kind: kind || 'tavern', region: region || (G.MAP ? G.MAP.NODES[node].entry : st.region), keeper: '', first: st.turn || 0, last: seed ? -1 : (st.turn || 0), seed: !!seed }; l.push(v); if (l.length > 24) l.shift(); return v; };
G.CT.addCast = function (st, o) {
  G.CT.ensure0(st); var k = G.CT.key(o.name); if (!k || k.length < 2) return null; var c = st.cast[k], added = false;
  if (!c) { c = st.cast[k] = { name: String(o.name).slice(0, 40), role: String(o.role || '').slice(0, 80), look: String(o.look || '').slice(0, 80), att: String(o.att || '').slice(0, 40), node: o.node || (G.MAP ? G.MAP.here(st) : ''), venue: o.venue || '', facts: [], first: st.turn || 0, last: st.turn || 0, seed: !!o.seed }; added = true; }
  else { if (!c.role && o.role) c.role = String(o.role).slice(0, 80); if (!c.look && o.look) c.look = String(o.look).slice(0, 80); if (o.att) c.att = String(o.att).slice(0, 40); if (!c.venue && o.venue) c.venue = o.venue; c.last = st.turn || 0; if (o.role && c.role && G.CT.key(o.role) !== G.CT.key(c.role)) G.CT.log(st, 'роль ' + c.name + ' не изменена («' + o.role + '»)'); }
  if ((o.g === 'f' || o.g === 'm') && !c.seed) c.g = o.g;
  if (o.age > 0 && (!(c.age > 0) || o.age < 18)) c.age = Math.min(c.age > 0 ? c.age : 999, Math.floor(o.age)); // the first named age stays; under 18 always sticks
  if (o.fact) { var f = String(o.fact).slice(0, 140); if (c.facts.indexOf(f) < 0) c.facts.push(f); if (c.facts.length > 6) c.facts.shift(); }
  var ks = Object.keys(st.cast); if (ks.length > (G.CT.MAX || 80)) { ks.sort(function (a, b) { return (st.cast[a].last || 0) - (st.cast[b].last || 0); }); delete st.cast[ks[0]]; }
  return { c: c, added: added };
};
G.CT.log = function (st, s) { st.ctLog = st.ctLog || []; st.ctLog.push({ turn: st.turn, s: s }); if (st.ctLog.length > 30) st.ctLog.shift(); };
// before the master turn: «возвращаюсь в трактир» / names a stored venue -> target it and tell the master
G.CT.beforeTurn = function (st, text) {
  G.CT.ensure(st); st.ctTarget = null; var node = G.MAP ? G.MAP.here(st) : 'velgrad', s = G.AG.lc(text), l = G.CT.list(st, node), t = null;
  l.forEach(function (v) { if (!t && s.indexOf(G.CT.key(v.name)) >= 0) t = v; });
  if (!t && G.CT.RETURN_RE.test(s)) { var kind = ''; G.CT.KINDS.forEach(function (k) { if (!kind && k[1].test(s)) kind = k[0]; }); if (kind) { var c = l.filter(function (v) { return v.kind === kind && v.last >= 0; }).sort(function (a, b) { return b.last - a.last; }); t = c[0] || l.filter(function (v) { return v.kind === kind && v.region === st.region; })[0] || null; } }
  var fresh = false;
  if (!t) { var qm = String(text).match(/[«"„“]([А-ЯЁA-Z][^»"“”]{1,38})[»"“”]/), nk = '';
    if (qm) { G.CT.KINDS.forEach(function (k) { if (!nk && k[1].test(s)) nk = k[0]; }); if (nk) { t = G.CT.addVenue(st, node, qm[1].trim(), nk, st.region); fresh = true; G.CT.log(st, 'игрок назвал заведение: «' + t.name + '»'); } } }
  if (!t) return null;
  if (fresh) { st.ctTarget = t.id; var others = l.filter(function (v) { return v !== t && v.kind === t.kind; }), ok = others.map(function (v) { return v.keeper && st.cast[v.keeper] ? st.cast[v.keeper].name : ''; }).filter(Boolean);
    st.history.push({ role: 'user', content: '[ДВИЖОК] Игрок сам назвал новое место: ' + G.CT.kindRu(t.kind) + ' «' + t.name + '». Опиши именно его, под этим названием.' + (others.length ? ' Это НЕ ' + others.map(function (v) { return '«' + v.name + '»'; }).join(', ') + (ok.length ? ', и ' + ok.join(', ') + ' здесь не работает' : '') + '.' : '') + ' Хозяина придумай нового и отметь [VENUE name="' + t.name + '" kind=' + t.kind + ' keeper="Имя"].' }); return t; }
  st.ctTarget = t.id; var kp = t.keeper && st.cast[t.keeper], people = Object.keys(st.cast).filter(function (k) { return st.cast[k].venue === t.id; }).map(function (k) { return G.CT.who(st.cast[k]); });
  var note = '[ДВИЖОК] Игрок идёт в уже известное место: ' + G.CT.kindRu(t.kind) + ' «' + t.name + '» (' + (G.W.regions[t.region] ? G.W.regions[t.region].name : '') + ')' + (kp ? ', хозяин(ка): ' + kp.name : '') + (people.length ? '. Люди там: ' + people.join('; ') : '') + '. Это ТО ЖЕ заведение и те же люди: не переименовывай их и не подменяй другими.' + (t.region !== st.region ? ' Это другой район — поставь [SCENE region=' + t.region + '].' : '');
  st.history.push({ role: 'user', content: note }); return t;
};
G.CT.who = function (c) { return c.name + (c.age > 0 ? ' (' + c.age + ' л.)' : '') + (c.role ? ' — ' + c.role : '') + (c.look ? '; вид: ' + c.look : '') + (c.att ? '; к герою: ' + c.att : '') + (c.facts.length ? '; уже сказал(а) герою: ' + c.facts.slice(-3).join(' / ') : ''); };
// after the master turn: register venues and keepers named in the prose; overwrite a new name given to the targeted venue
G.CT.after = function (st, v, prose) {
  G.CT.ensure(st); var node = G.MAP ? G.MAP.here(st) : 'velgrad', target = st.ctTarget ? G.CT.venueId(st, st.ctTarget) : null, txt = String(prose || '');
  var RE = /(трактир[а-яё]*|таверн[а-яё]*|корчм[а-яё]*|кабак[а-яё]*|кабач[а-яё]*|харчевн[а-яё]*|постоял[а-яё]* двор[а-яё]*|бан[яиюе]|лавк[а-яё]*|ночлежк[а-яё]*|кузниц[а-яё]*|храм[а-яё]*|часовн[а-яё]*)(?:\s+под\s+(?:названием|вывеской))?\s+[«"]([^»"\n]{2,32})[»"]/gi, m, seen = [];
  while ((m = RE.exec(txt))) seen.push({ kind: G.CT.kindOf(m[1]), name: m[2].trim(), raw: m[0] });
  seen.forEach(function (x) {
    var known = G.CT.venueBy(st, node, x.name);
    if (known && (!target || known.id === target.id || known.kind !== target.kind)) { known.last = st.turn; if (!target) st.ctVenue = known.id; return; }
    if (target && x.kind === target.kind) { txt = txt.split('«' + x.name + '»').join('«' + target.name + '»').split('"' + x.name + '"').join('«' + target.name + '»'); G.CT.log(st, 'мастер назвал «' + target.name + '» «' + x.name + '» — исправлено'); return; }
    var nv = G.CT.addVenue(st, node, x.name, x.kind || 'tavern', st.region); st.ctVenue = nv.id;
  });
  if (target) G.CT.list(st, node).forEach(function (o) { if (o.id !== target.id && o.kind === target.kind && txt.indexOf('«' + o.name + '»') >= 0) { txt = txt.split('«' + o.name + '»').join('«' + target.name + '»'); G.CT.log(st, '«' + o.name + '» вместо «' + target.name + '» — исправлено'); } });
  // [VENUE] tags
  (v.venues || []).forEach(function (t) { var known = G.CT.venueBy(st, node, t.name); if (known) { known.last = st.turn; st.ctVenue = known.id; } else if (target && t.kind === target.kind && !seen.length) { G.CT.log(st, 'VENUE «' + t.name + '» заменён на «' + target.name + '»'); } else { var nv = G.CT.addVenue(st, node, t.name, t.kind, st.region); st.ctVenue = nv.id; known = nv; } if (t.keeper && known && !known.keeper && /^[А-ЯЁ][а-яё]/.test(String(t.keeper).trim())) { G.CT.addCast(st, { name: t.keeper, role: (G.CT.fem(t.keeper) ? 'хозяйка' : 'хозяин') + ' «' + known.name + '»', venue: known.id, node: node }); known.keeper = G.CT.key(t.keeper); } });
  if (target) { target.last = st.turn; st.ctVenue = target.id; }
  var cur = st.ctVenue ? G.CT.venueId(st, st.ctVenue) : null;
  // keeper: remember the first one; if the master names another keeper for the same venue, put the stored one back (same grammatical gender only)
  if (cur) { var km, kre = new RegExp(G.CT.KEEPER_RE.source, 'gi'); while ((km = kre.exec(txt))) { var nm = G.CT.capName(km[2].trim()); if (!nm) continue; if (G.CT.key(nm).length < 3) continue; if (/^(Твой|Твоя|Его|Её|Ее|Этот|Эта|Сам|Сама)$/i.test(nm.split(' ')[0])) continue;
      if (!cur.keeper) { G.CT.addCast(st, { name: nm, role: km[1].toLowerCase().replace(/[а-яё]*$/, function (e) { return e; }) + ' «' + cur.name + '»', venue: cur.id, node: node }); cur.keeper = G.CT.key(nm); G.CT.log(st, 'хозяин «' + cur.name + '»: ' + nm); }
      else if (target && G.CT.key(nm) !== cur.keeper && st.cast[cur.keeper] && G.CT.fem(nm) === G.CT.fem(st.cast[cur.keeper].name)) { var old = st.cast[cur.keeper].name; txt = txt.split(nm).join(old.split(' ')[0] === nm.split(' ')[0] ? old : old.split(' ')[0]); G.CT.log(st, 'хозяин «' + cur.name + '» — ' + old + ', а не ' + nm + ' — исправлено'); } } }
  // another venue's keeper showing up in the targeted venue (Марта in «Ржавый крюк»): replace when the gender matches, else flag for the next turn
  if (target && target.keeper && st.cast[target.keeper]) { var tk = st.cast[target.keeper]; G.CT.list(st, node).forEach(function (o) { if (o.id === target.id || !o.keeper || !st.cast[o.keeper]) return; var on = st.cast[o.keeper].name, first = on.split(' ')[0]; if (txt.indexOf(first) < 0) return;
      if (G.CT.fem(first) === G.CT.fem(tk.name)) { txt = txt.split(on).join(tk.name).split(first).join(tk.name.split(' ')[0]); G.CT.log(st, 'в «' + target.name + '» хозяин — ' + tk.name + ', не ' + on + ' — исправлено'); }
      else { v.rejected.push('в «' + target.name + '» хозяин(ка) — ' + tk.name + ', а не ' + on + ' (' + on + ' — в «' + o.name + '»); исправь это в следующем ответе'); G.CT.log(st, 'в «' + target.name + '» появилась ' + on + ' — замечание мастеру'); } }); }
  // [NPC] tags with role/look/att/fact
  (v.cast || []).forEach(function (t) { G.CT.addCast(st, { name: t.name, role: t.role, look: t.look, att: t.att, fact: t.fact, age: t.age, g: t.g, venue: t.venue ? ((G.CT.venueBy(st, node, t.venue) || {}).id || '') : (cur ? cur.id : ''), node: node }); });
  st.ctTarget = null; return txt;
};
// v0.6.8.1: (ж)/(м) after a person, the same as the portrait, so the master writes her as a woman when she is drawn as one
G.CT.sexMark = function (st, c) { try { if (!G.NP || !G.NP.get) return ''; var p = G.NP.get(st, { name: c.name, role: c.role, look: c.look, age: c.age }); return p && !p.none ? (p.gender === 'f' ? ' (ж)' : ' (м)') : ''; } catch (e) { return ''; } };
// master context: the venues and people of this place (current venue first)
G.CT.context = function (st) {
  G.CT.ensure(st); var node = G.MAP ? G.MAP.here(st) : 'velgrad', l = G.CT.list(st, node), cur = st.ctVenue ? G.CT.venueId(st, st.ctVenue) : null, out = [];
  if (l.length) out.push('ЗАВЕДЕНИЯ ЭТОГО МЕСТА (названия постоянны, не переименовывай и не подменяй): ' + l.slice(-8).map(function (v) { var kp = v.keeper && st.cast[v.keeper]; return G.CT.kindRu(v.kind) + ' «' + v.name + '» (' + (G.W.regions[v.region] ? G.W.regions[v.region].name : v.region) + (kp ? ', хозяин(ка) ' + kp.name : '') + ')' + (cur && cur.id === v.id ? ' — герой здесь или был тут последним' : ''); }).join('; ') + '.');
  var people = Object.keys(st.cast).map(function (k) { return st.cast[k]; }).filter(function (c) { return c.node === node && !(c.seed && c.last <= (c.first || 0) && !(cur && c.venue === cur.id)); });
  people.sort(function (a, b) { var ca = cur && a.venue === cur.id ? 1 : 0, cb = cur && b.venue === cur.id ? 1 : 0; return cb - ca || (b.last || 0) - (a.last || 0); });
  if (people.length) out.push('ЛЮДИ ЗДЕСЬ (имена, роли и сказанное постоянны; каждую реплику подписывай именем говорящего; NPC знает только то, что сам видел или слышал; не путай, кто что сказал):\n' + people.slice(0, 8).map(function (c) { var v = c.venue && G.CT.venueId(st, c.venue); return '- ' + G.CT.who(c) + G.CT.sexMark(st, c) + (v ? ' [«' + v.name + '»]' : ''); }).join('\n'));
  return out.join('\n');
};
