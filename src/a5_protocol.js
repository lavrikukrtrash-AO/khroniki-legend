// a5_protocol: robust parsing of DM tags + validation/clamping + application to state.
G.P = {};
G.P.TAGS = { OUTFIT: 'OUTFIT', 'ОДЕЖДА': 'OUTFIT', 'ПЕРЕОДЕТЬСЯ': 'OUTFIT', COMPANION: 'COMPANION', 'СПУТНИК': 'COMPANION', 'КОМПАНЬОН': 'COMPANION', GIVE: 'GIVE', 'ОТДАТЬ': 'GIVE', 'ПЕРЕДАТЬ': 'GIVE', VENUE: 'VENUE', 'ЗАВЕДЕНИЕ': 'VENUE', MAP: 'MAP', 'КАРТА': 'MAP', SHOP: 'SHOP', TRADE: 'SHOP', 'ТОРГОВЛЯ': 'SHOP', 'ЛАВКА': 'SHOP', CHECK: 'CHECK', 'ПРОВЕРКА': 'CHECK', SAVE: 'SAVE', 'СПАСБРОСОК': 'SAVE', COMBAT: 'COMBAT', 'БОЙ': 'COMBAT', ATTACK: 'COMBAT', 'АТАКА': 'COMBAT',
  DAMAGE: 'DAMAGE', 'УРОН': 'DAMAGE', HEAL: 'HEAL', 'ЛЕЧЕНИЕ': 'HEAL', ITEM: 'ITEM', 'ПРЕДМЕТ': 'ITEM', GOLD: 'GOLD', 'ЗОЛОТО': 'GOLD', XP: 'XP', 'ОПЫТ': 'XP',
  FLAG: 'FLAG', 'ФЛАГ': 'FLAG', NPC: 'NPC', 'НПС': 'NPC', 'НИП': 'NPC', QUEST: 'QUEST', 'КВЕСТ': 'QUEST', 'ЗАДАНИЕ': 'QUEST', SCENE: 'SCENE', 'СЦЕНА': 'SCENE',
  MILESTONE: 'MILESTONE', 'ВЕХА': 'MILESTONE', SUMMARY: 'SUMMARY', 'ЛЕТОПИСЬ': 'SUMMARY', CONDITION: 'CONDITION', 'СОСТОЯНИЕ': 'CONDITION', REST: 'REST', 'ОТДЫХ': 'REST', ACTIONS: 'ACTIONS', 'ДЕЙСТВИЯ': 'ACTIONS',
  NOTES: 'NOTES', 'ЗАМЕТКИ': 'NOTES', NOTE: 'NOTES', END: 'END', 'КОНЕЦ': 'END', ROLL: 'CHECK', 'БРОСОК': 'CHECK', BOND: 'BOND', 'БЛИЗОСТЬ': 'BOND', INTIMATE: 'INTIMATE', 'НОЧЬ': 'INTIMATE', ALIGN: 'ALIGN', ALIGNMENT: 'ALIGN', 'МИРОВОЗЗРЕНИЕ': 'ALIGN', POWER: 'POWER', 'ВЛАСТЬ': 'POWER', TITLE: 'TITLE', 'ТИТУЛ': 'TITLE', TERRITORY: 'TERRITORY', LAND: 'TERRITORY', 'ЗЕМЛЯ': 'TERRITORY', ORG: 'ORG', 'ОРГАНИЗАЦИЯ': 'ORG', AMBITION: 'AMBITION', GOAL: 'AMBITION', 'ЦЕЛЬ': 'AMBITION', WORSHIP: 'WORSHIP', 'ВЕРУЮЩИЕ': 'WORSHIP', ASCEND: 'ASCEND', 'ВОЗНЕСЕНИЕ': 'ASCEND', DOMAIN: 'DOMAIN', 'ДОМЕН': 'DOMAIN', MIRACLE: 'MIRACLE', 'ЧУДО': 'MIRACLE', OATH: 'OATH', 'КЛЯТВА': 'OATH', REP: 'REP', 'РЕПУТАЦИЯ': 'REP' };
G.P.BLOCKING = { CHECK: 1, SAVE: 1, COMBAT: 1 };
// split raw text into prose + tags. Tolerates: lowercase, Russian names, ':' after tag, «» quotes, unclosed final tag, JSON lines {"tag":..}
G.P.BRANCH_RE = /\[\s*(SUCCESS|УСПЕХ|FAIL(?:URE)?|ПРОВАЛ)\s*\]([\s\S]*?)(?:\[\s*\/\s*(?:SUCCESS|УСПЕХ|FAIL(?:URE)?|ПРОВАЛ)\s*\]|(?=\[\s*(?:SUCCESS|УСПЕХ|FAIL(?:URE)?|ПРОВАЛ)\s*\])|$)/gi;
// full parse: main text + optional [SUCCESS]/[FAIL] branches (one model call per turn: both outcomes are written up front)
G.P.parse = function (raw) {
  var text = String(raw || '').replace(/\r/g, ''), br = {};
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/<thought>[\s\S]*?<\/thought>/gi, '').replace(/<(think|thought)>[\s\S]*$/i, '');
  text = text.replace(/\[\s*(SUMMARY|ЛЕТОПИСЬ|NOTES|ЗАМЕТКИ|NOTE)\s*\]([\s\S]*?)(\[\s*\/\s*(?:SUMMARY|ЛЕТОПИСЬ|NOTES|ЗАМЕТКИ|NOTE)\s*\]|(?=\[\s*(?:SUCCESS|УСПЕХ|FAIL|ПРОВАЛ|SUMMARY|NOTES)\s*\])|$)/gi, function (all, t, body, close) { var rest = close ? '' : G.P.notesTail(body); if (rest) body = body.slice(0, body.length - rest.length); return '[' + t + ' ' + body.replace(/[\[\]]/g, ' ').replace(/\s+/g, ' ').trim() + ']' + (rest ? '\n\n' + rest : ''); });
  text = text.replace(G.P.BRANCH_RE, function (all, kind, body) { var k = /^(SUCCESS|УСПЕХ)$/i.test(kind) ? 'ok' : 'fail'; if (!br[k]) br[k] = G.P._core(body); return ''; });
  var out = G.P._core(text); if (br.ok || br.fail) out.branches = br; return out;
};
// v0.6.2: «[NOTES]» written as an opening tag with no «[/NOTES]» used to swallow everything after it, story included. Its body now ends at the
// first blank line after which the text speaks to the hero again (ты/тебя/твой…) and is not a list or «Ключ: значение» line.
G.P.notesTail = function (body) {
  var parts = String(body || '').split(/(\n[ \t]*\n)/), pos = 0;
  for (var i = 0; i < parts.length; i++) { var p = parts[i];
    if (i > 0 && i % 2 === 0 && p.trim().length >= 25 && /(^|[^а-яё])(ты|тебя|тебе|тобой|твой|твоя|твоё|твое|твои|твоих|твоим|твоей)(?![а-яё])/i.test(p) && !/^\s*([-•*–]|\d{1,2}[.)]|[^\n:]{1,30}:)/.test(p)) return String(body).slice(pos).replace(/^\s+/, '');
    pos += p.length; }
  return '';
};
// v0.5.4: leftovers of protocol tags the bracket regex cannot parse: an unterminated tag before the next «[», tags with nested brackets, «(NOTES: …)» / «NOTES: …» lines
G.P.tagNames = function () { if (!G.P._tn) G.P._tn = Object.keys(G.P.TAGS).filter(function (k) { return k.length >= 2; }).join('|'); return G.P._tn; };
G.P.stripTagJunk = function (t) {
  var names = G.P.tagNames();
  t = t.replace(new RegExp('\\[\\s*(?:' + names + ')(?![A-Za-zА-Яа-яЁё_])[^\\n]*', 'gi'), '');
  t = t.replace(/^[ \t]*[(*_]*\s*(?:NOTES|ЗАМЕТКИ|ACTIONS|ДЕЙСТВИЯ|ВАРИАНТЫ|ВАРИАНТЫ ОТВЕТА)\s*[:：][^\n]*$/gim, '').replace(/^[ \t]*\((?:NOTES|ACTIONS|ЗАМЕТКИ)(?![A-Za-zА-Яа-яЁё_])[^\n]*\)[ \t]*$/gim, '');
  return t;
};
G.P._core = function (raw) {
  var text = String(raw || '').replace(/\r/g, ''), tags = [], prose = '';
  text = text.replace(/^\s*(Мастер|DM|ДМ)\s*:\s*/i, '');
  var re = /\[\s*([A-Za-zА-Яа-яЁё_]+)\s*:?\s*([^\[\]]*)\]|\[\s*([A-Za-zА-Яа-яЁё_]+)\s*:?\s*([^\[\]\n]*)(?=\n|$)/g, last = 0, m; // v0.6.2: an unclosed tag takes only its own line (it used to take the rest of the reply)
  while ((m = re.exec(text))) {
    var name = (m[1] || m[3] || '').toUpperCase().replace(/Ё/g, 'Е'), body = (m[2] !== undefined ? m[2] : m[4]) || '', tag = G.P.TAGS[name];
    if (!tag) continue; // unknown bracket — keep as prose for now, cleaned later
    prose += text.slice(last, m.index); last = m.index + m[0].length;
    if (m[3] !== undefined && /[\[\]]/.test(text.slice(last))) continue; // unclosed tag with more tags after it: dropped as junk, not applied (same as before v0.6.2)
    tags.push({ tag: tag, body: body.trim(), args: G.P.args(body), raw: m[0] });
  }
  prose += text.slice(last);
  // JSON lines
  prose = prose.replace(/^\s*\{[^\n]*"(tag|tool)"\s*:[^\n]*\}\s*$/gm, function (line) { try { var o = JSON.parse(line); var t = G.P.TAGS[String(o.tag || o.tool || '').toUpperCase()]; if (t) { var a = {}; Object.keys(o).forEach(function (k) { if (k !== 'tag' && k !== 'tool') a[k] = String(o[k]); }); a._pos = []; tags.push({ tag: t, body: '', args: a, raw: line }); return ''; } } catch (e) {} return line; });
  // markdown fences / leftover tag-like junk / headings
  prose = G.P.stripTagJunk(prose);
  prose = prose.replace(/\[[^\]\n]{0,160}\]/g, function (s) { return /^\[(\d+|…|\.\.\.)\]$/.test(s) ? s : ''; }).replace(/\x60{3}[a-z]*\n?/gi, '').replace(/^#+\s*/gm, '').replace(/\*\*/g, '');
  prose = prose.replace(/\[[^\]\n]{0,30}$/, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  prose = G.P.stripRecap(prose);
  return { prose: prose, tags: tags };
};
// v0.5.7: the master's internal recap / notes must never reach the screen (third-person «Герой …» summaries, «Часы мора», «Угроза:»)
G.P.RECAP_LINE = /(часы мора\s*[:：]?\s*\d|^\s*[*_(]*\s*(угроз[аы]|итог|сводка|состояние мира|статус|летопись|резюме|заметки мастера|summary|recap|notes)\s*[:：])/i;
G.P.RECAP_PARA = /^\s*[*_(]*\s*(герой|героиня|персонаж|игрок|протагонист)\s+(?![,—-])/i;
G.P.stripRecap = function (text) {
  var t = String(text || ''); if (!t) return t; var paras = t.split(/\n/), kept = [], cut = 0;
  paras.forEach(function (p) { if (G.P.RECAP_LINE.test(p) || G.P.RECAP_PARA.test(p)) { cut++; return; } kept.push(p); });
  if (!cut) return t; var out = kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (out.length < 20) out = paras.filter(function (p) { return !G.P.RECAP_LINE.test(p); }).join('\n').trim();
  G.P.recapCut = (G.P.recapCut || 0) + cut; return out;
};
G.P.args = function (body) {
  var a = { _pos: [] }, re = /([A-Za-zА-Яа-яЁё_]+)\s*=\s*("([^"]*)"|«([^»]*)»|'([^']*)'|([^\s,;]+))|("([^"]*)"|«([^»]*)»)|([+\-])("([^"]*)"|«([^»]*)»)|([^\s,;=]+)/g, m;
  var b = String(body || '').replace(/[“”„‟]/g, '"');
  if (/\|/.test(b) && !/=/.test(b.split('|')[0])) { a._list = b.split('|').map(function (s) { return s.trim().replace(/^["«']|["»']$/g, ''); }).filter(Boolean); }
  while ((m = re.exec(b))) {
    if (m[1]) a[m[1].toLowerCase()] = (m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : m[5] !== undefined ? m[5] : m[6]);
    else if (m[7]) a._pos.push(m[8] !== undefined ? m[8] : m[9]);
    else if (m[10]) a._pos.push(m[10] + (m[12] !== undefined ? m[12] : m[13]));
    else if (m[14]) a._pos.push(m[14]);
  }
  return a;
};
G.P.norm = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[\s_\-.()]/g, ''); };
G.P.skill = function (s) {
  var n = G.P.norm(s); if (!n) return null; if (G.R.SKILLS[n]) return n; if (G.R.SKILL_ALIAS[n]) return G.R.SKILL_ALIAS[n];
  var keys = Object.keys(G.R.SKILL_ALIAS); for (var i = 0; i < keys.length; i++) if (keys[i].length >= 4 && (n.indexOf(keys[i].slice(0, 5)) === 0 || keys[i].indexOf(n.slice(0, 5)) === 0)) return G.R.SKILL_ALIAS[keys[i]];
  return null;
};
G.P.abil = function (s) { var n = G.P.norm(s); if (G.R.ABIL_ALIAS[n]) return G.R.ABIL_ALIAS[n]; var k = Object.keys(G.R.ABIL_ALIAS); for (var i = 0; i < k.length; i++) if (k[i].length >= 3 && n.indexOf(k[i].slice(0, 3)) === 0) return G.R.ABIL_ALIAS[k[i]]; return null; };
G.P.monster = function (s) {
  var n = G.P.norm(s); if (Object.prototype.hasOwnProperty.call(G.R.MONSTERS, s)) return s; var keys = Object.keys(G.R.MONSTERS);
  for (var i = 0; i < keys.length; i++) if (G.P.norm(keys[i]) === n) return keys[i];
  for (i = 0; i < keys.length; i++) { var nm = G.P.norm(G.R.MONSTERS[keys[i]].name); if (n.length >= 4 && (nm.indexOf(n) >= 0 || n.indexOf(nm.slice(0, 6)) >= 0)) return keys[i]; }
  var map = { 'зомби': 'zombie', 'мертвец': 'zombie', 'мертвяк': 'zombie', 'скелет': 'skeleton', 'сектант': 'cultist', 'культист': 'cultist', 'бандит': 'bandit', 'разбойник': 'bandit', 'мародер': 'bandit', 'стражник': 'guard', 'стража': 'guard', 'наемник': 'veteran', 'волк': 'wolf', 'крыса': 'rat', 'крысы': 'rat_swarm', 'гуль': 'ghoul', 'упырь': 'ghoul', 'тень': 'shadow', 'призрак': 'specter', 'пес': 'mastiff', 'собака': 'mastiff', 'громила': 'thug', 'головорез': 'thug', 'рыцарь': 'plague_knight', 'огр': 'ogre', 'бичующийся': 'flagellant', 'фанатик': 'fanatic', 'дракон': 'ogre', 'зверь': 'dire_wolf' };
  var mk = Object.keys(map); for (i = 0; i < mk.length; i++) if (n.indexOf(mk[i]) >= 0) return map[mk[i]];
  return null;
};
G.P.item = function (s) {
  var n = G.P.norm(s); if (G.R.ITEMS[s]) return s; var keys = Object.keys(G.R.ITEMS);
  for (var i = 0; i < keys.length; i++) if (G.P.norm(keys[i]) === n || G.P.norm(G.R.ITEMS[keys[i]].name) === n) return keys[i];
  for (i = 0; i < keys.length; i++) { var nm = G.P.norm(G.R.ITEMS[keys[i]].name); if (n.length >= 5 && (nm.indexOf(n) === 0 || n.indexOf(nm) === 0)) return keys[i]; }
  return null;
};
G.P.int = function (v, def) { var m = String(v == null ? '' : v).match(/[+-]?\d+/); return m ? parseInt(m[0], 10) : def; };
G.P.xpBudget = function (lvl) { return [0, 100, 250, 450, 700, 1100, 1400, 1700, 2100, 2400, 2800, 3600, 4500, 5100, 5700, 6400, 7200, 8800, 9500, 10900, 12700][lvl] || 250; };
G.P.diceCap = function (expr, maxAvg) { var p = G.parseDice(expr); if (!p) return null; var avg = p.n * (p.sides + 1) / 2 + p.mod; while (avg > maxAvg && p.n > 1) { p.n--; avg = p.n * (p.sides + 1) / 2 + p.mod; } if (avg > maxAvg) { p.mod = Math.min(p.mod, 0); } return (p.n ? p.n + 'd' + p.sides : '') + (p.mod ? G.sgn(p.mod) : '') || '1'; };
// validate tags against state; returns {effects:[...], block: tag|null, notes, actions, rejected:[reasons]}
G.P.pend = function (out, k, f) { return out.apply.filter(function (x) { return x.k === k; }).reduce(function (a, x) { return a + (f ? (x[f] || 0) : 1); }, 0); };
G.P.m5 = function (st, out) { return !!(st.milestones.m5_cathedral || out.apply.some(function (x) { return x.k === 'milestone' && x.id === 'm5_cathedral'; })); };
// v0.9.5: the plague finale opens once the story got far enough (not only after an exact m5 tag)
G.P.plEnd = function (st, out) { return G.P.m5(st, out) || !!(G.QL && G.QL.plEndOk && G.QL.plEndOk(st, out)); };
// [MILESTONE <id>]: v0.9.5 — a later milestone is accepted and passes the earlier ones (the master leads the story, the engine follows)
G.P.milestone = function (st, out, raw) {
  var QL = G.QL, mid = QL.plId(raw), all = QL.plIds(), i = all.indexOf(mid);
  if (i < 0) { out.rejected.push('MILESTONE: нет такой вехи (' + String(raw || '').slice(0, 24) + ')'); return false; }
  if (i <= QL.plReached(st, out)) { out.rejected.push('веха ' + mid + ' уже пройдена'); return false; }
  var need = QL.plNeed(st, out, i); if (need) { out.rejected.push(need); return false; }
  out.apply.push({ k: 'milestone', id: mid }); return true;
};
// [QUEST step/upd] on «Могильная хворь» moves its milestones; true = handled here
G.P.plStep = function (st, out, id, to, note) {
  if (!G.QL || !G.QL.plStepTo) return false; var k = G.QI.key(st, id), q = k ? st.quests[k] : null, L = q ? G.QL.get(q.line) : G.QL.match(id, '');
  if (!L || !L.plague) return false; if (!q) { k = G.QL.plagueKey(st); q = k ? st.quests[k] : null; }
  if (q && q.state !== 'active') return false;
  var mid = G.QL.plStepTo(st, out, to); if (mid) G.P.milestone(st, out, mid); else if (!note) out.rejected.push('«Могильная хворь»: все вехи уже пройдены — развязка тегом [QUEST done=' + (k || G.QL.PLAGUE) + ' end=<исход>]');
  if (note && k) out.apply.push({ k: 'questnote', id: k, note: note });
  return true;
};
G.P.validate = function (st, tags) {
  var c = st.pc, out = { apply: [], block: null, actions: null, notes: null, rejected: [], end: null }, gold = 0, xp = 0, lvl = c.lvl;
  try { if (G.QL && G.QL.plScan) Object.defineProperty(out, '_pl', { value: G.QL.plScan(st, tags), enumerable: false, writable: true }); } catch (e) {} // v0.9.5
  tags.forEach(function (t) {
    var a = t.args, p0 = a._pos[0] || '';
    switch (t.tag) {
      case 'SHOP': { out.shop = { npc: String(a.npc || a.name || a.merchant || a.who || p0 || '').slice(0, 40), kind: String(a.kind || a.type || '').slice(0, 20) }; break; }
      case 'CHECK': {
        if (out.block) { out.rejected.push('лишний бросок проигнорирован'); break; }
        var sk = G.P.skill(a.skill || a.навык || p0), ab = sk ? null : G.P.abil(a.ability || a.abil || a.стат || a.характеристика || p0);
        if (!sk && !ab) { sk = 'perception'; out.rejected.push('неизвестный навык → Внимательность'); }
        var dc = G.clamp(G.P.int(a.dc || a.сл || a._pos[1], 12), 5, 25), adv = /^(adv|преим|advantage|\+)/i.test(a.adv || a.mode || '') ? 1 : /^(dis|помех|disadv|-)/i.test(a.adv || a.mode || '') ? -1 : 0;
        out.block = { tag: 'CHECK', skill: sk, abil: ab, dc: dc, adv: adv, why: (a.why || a.reason || a.цель || '').slice(0, 80) }; break; }
      case 'SAVE': {
        if (out.block) { out.rejected.push('лишний бросок проигнорирован'); break; }
        var ab2 = G.P.abil(a.ability || a.abil || p0) || 'con', dc2 = G.clamp(G.P.int(a.dc || a.сл || a._pos[1], 12), 8, 20);
        var dmg = a.dmg || a.damage || a.урон; dmg = dmg ? G.P.diceCap(dmg, lvl <= 2 ? 10 : 18) : null;
        out.block = { tag: 'SAVE', abil: ab2, dc: dc2, dmg: dmg, type: (a.type || a.тип || '').slice(0, 20), half: !/^(no|нет|0|false)/i.test(a.half || ''), cond: G.R.CONDITIONS[a.cond || a.fail || ''] ? (a.cond || a.fail) : null, vs: a.vs || null, why: (a.why || '').slice(0, 80) }; break; }
      case 'COMBAT': {
        if (out.block) { out.rejected.push('лишний бой проигнорирован'); break; }
        var en0 = a.enemies || a.враги || a.enemy, list = (en0 || a._list && a._list.join(',') || a._pos.join(',')).split(/[,;|]+/), keys = [];
        if (en0) a._pos.forEach(function (x) { var nm = String(x).trim().replace(/\s*[*x×]\s*\d$/i, '').replace(/^\d\s*[*x×]?\s*/, ''); if (nm && G.P.monster(nm)) list.push(String(x)); }); // v0.9.6: «enemies=zombie*2,bandit» (the documented form) lost all after the comma
        list.forEach(function (s) { s = s.trim(); if (!s) return; var mm = s.match(/^(.+?)\s*[*x×]\s*(\d)$/i) || s.match(/^(\d)\s*[*x×]?\s*(.+)$/); var name = s, cnt = 1; if (mm) { if (/^\d$/.test(mm[1])) { cnt = +mm[1]; name = mm[2]; } else { name = mm[1]; cnt = +mm[2]; } } var k = G.P.monster(name); if (!k) { out.rejected.push('неизвестный враг «' + name + '» → заменён'); k = 'bandit'; } for (var i = 0; i < Math.min(cnt, 4); i++) keys.push(k); });
        var ms = G.W.currentMilestone(st), asked = keys.length, kp = function (k) { return G.QL && G.QL.keeper ? G.QL.keeper(st, k) : null; }, big = function (k) { var p = kp(k); return !!G.R.MONSTERS[k].boss || !!(p && p.solo); };
        keys = keys.filter(function (k) { if (G.R.MONSTERS[k].boss && !(ms.boss === k || st.milestones.m4_truth || kp(k) || (G.QL && (G.QL.bossOk(st, k) || G.QL.plBossOk(st, k, out))))) { out.rejected.push('босс ещё не доступен'); return false; } /* v0.6.2d: a «Хроники» line opens its own boss at its stage; v0.9.6: and where its stage is played */ return true; });
        if (asked && !keys.length) { out.rejected.push('бой не начат: этот противник ещё не доступен по сюжету — опиши сцену без схватки'); break; } // v0.9.6: a refused boss used to become a «bandit»
        var budget = G.P.xpBudget(lvl), sum = 0, kept = [];
        keys.sort(function (x, y) { return (big(y) ? 1 : 0) - (big(x) ? 1 : 0); }).forEach(function (k) { var m = G.R.MONSTERS[k]; if (big(k) || sum + m.xp <= budget || !kept.length) { kept.push(k); sum += big(k) ? 0 : m.xp; } else out.rejected.push('слишком много врагов для уровня — лишние убраны'); });
        // v0.5.4: the first enemy was always kept, so a level-1 hero could meet a CR 2 chieftain (450 XP vs budget 100). A non-boss that alone is over twice the budget is swapped for the strongest non-boss within that cap.
        if (kept.length && !G.R.MONSTERS[kept[0]].boss && !kp(kept[0]) && G.R.MONSTERS[kept[0]].xp > Math.max(2 * budget, 50)) { var cap = Math.max(2 * budget, 50), alt = Object.keys(G.R.MONSTERS).filter(function (k) { var m = G.R.MONSTERS[k]; return !m.boss && m.xp <= cap; }).sort(function (x, y) { return G.R.MONSTERS[y].xp - G.R.MONSTERS[x].xp; })[0] || 'bandit'; out.rejected.push('враг слишком силён для уровня — заменён'); kept[0] = alt; }
        if (!kept.length) kept = ['bandit'];
        out.block = { tag: 'COMBAT', enemies: kept.slice(0, 6), ambush: /^(yes|да|1|true|player|игрок)/i.test(a.ambush || a.засада || ''), dist: ({ melee: 0, 'вплотную': 0, close: 1, 'близко': 1, far: 2, 'далеко': 2, veryfar: 3 })[String(a.dist || a.дистанция || '').toLowerCase()], why: (a.why || '').slice(0, 80) }; break; }
      case 'DAMAGE': { var d = G.P.diceCap(a.dice || a.dmg || p0 || '1d4', lvl <= 2 ? 9 : 16); if (d) out.apply.push({ k: 'damage', dice: d, type: (a.type || a.тип || a._pos[1] || '').slice(0, 20) }); break; }
      case 'HEAL': { var h = G.P.diceCap(a.dice || p0 || '1d4', 9 + lvl); if (h) out.apply.push({ k: 'heal', dice: h }); break; }
      case 'ITEM': {
        var body0 = t.body.trim(), raw = (a.id || a.item || (/=/.test(body0) ? p0 : body0) || a.name || '').trim(), sign = /^-/.test(raw) || /^(remove|lose|minus|убрать)/i.test(a.op || '') ? -1 : 1; raw = raw.replace(/^[+-]\s*/, '').replace(/^["«']|["»']$/g, '').trim();
        var name = a.name || a.название || (raw && !G.P.item(raw) ? raw : ''); var id = G.P.item(raw) || (name ? G.P.item(name) : null), qty = G.clamp(G.P.int(a.qty || a.n || a._pos[1], 1), 1, 3);
        if (sign < 0) { out.apply.push({ k: 'item-', id: id, name: name || raw }); break; }
        var stolen = /^(1|yes|да|true)$/i.test(a.stolen || a.краденое || ''), bn = G.clamp(G.P.int(a.bonus || a.бонус || a.plus, 0), 0, 3);
        if (bn > 0) { // v0.5.6: magic instance of a base weapon/armour/shield, bonus clamped by level and the rarity quotas
          var bid = (id && ['weapon', 'armor', 'shield'].indexOf(G.R.ITEMS[id].kind) >= 0) ? id : G.IS.baseFor(name || raw);
          if (bid) { var mb = G.IS.maxBonus(lvl); if (bn > mb) { out.rejected.push('бонус предмета урезан по уровню до +' + mb); bn = mb; }
            if (bn >= 2 && (lvl < 5 || (st.rareGiven || 0) >= Math.floor(lvl / 4))) { bn = 1; out.rejected.push('редкий предмет не положен — +1'); }
            if (bn === 1 && (lvl < 2 || (st.uncommonGiven || 0) >= 1 + Object.keys(st.milestones).length / 2)) { out.rejected.push('необычный предмет не положен по уровню — обычный'); bn = 0; }
            var bdef = G.R.ITEMS[bid]; if ((bdef.bonus || 0) >= bn) bn = bdef.bonus || 0;
            out.apply.push({ k: 'item+', id: bid, qty: 1, magic: { bonus: bn, name: (name && !G.N.isId(name)) ? name.replace(/\s*\(\+?\d+\)\s*/g, '').slice(0, 40) + (bn ? ' (+' + bn + ')' : '') : null, desc: (a.desc || a.описание || '').replace(/\s+/g, ' ').slice(0, 200) }, stolen: stolen }); break; } }
        if (id) { var def = G.R.ITEMS[id]; if (def.rarity === 'rare' && (lvl < 9 || (st.rareGiven || 0) >= Math.floor(lvl / 4))) { out.rejected.push('редкий предмет не положен по уровню'); break; } if (def.rarity === 'uncommon' && (lvl < 2 || (st.uncommonGiven || 0) >= 1 + Object.keys(st.milestones).length / 2)) { out.rejected.push('необычный предмет не положен по уровню — выдано зелье лечения'); id = 'healing_potion'; qty = 1; }
          if (def.kind !== 'potion' && def.kind !== 'throw' && def.kind !== 'ammo') qty = 1; out.apply.push({ k: 'item+', id: id, qty: qty, stolen: stolen }); }
        else if (name) { var nm2 = name.replace(/\s*\(\+?\d+\)\s*/g, '').replace(/[+]\d+/g, '').slice(0, 40); if (G.N.isId(nm2)) { var ru = a.name || a.название || a.title || ''; nm2 = (ru && !G.N.isId(ru)) ? ru.slice(0, 40) : G.N.humanize(nm2); } out.apply.push({ k: 'item+', custom: { name: nm2, desc: (a.desc || a.описание || '').replace(/\s+/g, ' ').slice(0, 200), kind: 'trinket' }, qty: 1, stolen: stolen, quest: String(a.quest || a.задание || '').slice(0, 24), keep: /^(1|yes|да|true)$/i.test(a.keep || a.оставить || '') }); }
        break; }
      case 'GIVE': { var gn = String(a.item || a.name || a.предмет || p0 || '').replace(/^[+\-]\s*/, '').trim().slice(0, 60); if (gn) out.apply.push({ k: 'give', name: gn, to: String(a.to || a.кому || a.npc || '').slice(0, 40) }); break; }
      case 'GOLD': { var g = G.P.int(a.n || a.amount || p0, 0); if (g > 0) { var cap = 30 * lvl + 20 - gold; g = G.clamp(g, 0, Math.max(0, cap)); gold += g; } if (g) out.apply.push({ k: 'gold', n: g }); break; }
      case 'XP': { var x = G.P.int(a.n || a.amount || p0, 0); x = G.clamp(x, 0, Math.max(0, 50 * lvl - xp)); xp += x; if (x) out.apply.push({ k: 'xp', n: x }); break; }
      case 'FLAG': { var key = String(a.name || a.id || p0 || '').toLowerCase().replace(/[^a-z0-9_а-яё]/g, '_').slice(0, 32); var val = a.value || a.val || a._pos[1] || 'да'; if (!key) Object.keys(a).forEach(function (k2) { if (['_pos', '_list', 'name', 'id', 'value', 'val'].indexOf(k2) < 0 && !key) { key = k2.replace(/[^a-z0-9_а-яё]/g, '_').slice(0, 32); val = a[k2]; } }); if (!key) break; out.apply.push({ k: 'flag', key: key, val: String(val).slice(0, 40) }); break; }
      case 'VENUE': { var vn = String(a.name || a.название || p0 || '').replace(/[«»"]/g, '').trim().slice(0, 40); if (vn.length >= 2) { var vk = String(a.kind || a.type || a.тип || '').toLowerCase(); out.venues = out.venues || []; out.venues.push({ name: vn, kind: ['tavern', 'bath', 'inn', 'shop', 'temple', 'smithy', 'brothel'].indexOf(vk) >= 0 ? vk : (G.CT ? G.CT.kindOf(vk) : '') || 'tavern', keeper: String(a.keeper || a.хозяин || a.owner || '').slice(0, 40) }); } break; }
      case 'MAP': { var mid0 = String(a.reveal || a.id || a.place || p0 || '').toLowerCase(), mnode = G.MAP && (G.MAP.NODES[mid0] ? mid0 : G.MAP.match(mid0)); if (mnode) out.apply.push({ k: 'mapreveal', id: mnode }); else out.rejected.push('MAP: неизвестное место «' + mid0 + '»'); break; }
      case 'NPC': { var nid = G.P.npc(a.id || a.name || p0) || (a.id && a.name ? G.P.npc(a.name) : null);
        if (!nid && a.id && /^[A-Za-zА-Яа-яЁё]{1,8}$/.test(p0) && G.P.npc(String(a.id) + p0)) { nid = G.P.npc(String(a.id) + p0); a._pos = a._pos.slice(1); p0 = ''; } // v0.6.4.1: «id=gre ta» (a cut id glued with a space) is still Грета
        var dl = G.clamp(G.P.int(a.rel || a.delta || a.отношение || a._pos[1], 0), -2, 2);
        if (a.role || a.роль || a.look || a.вид || a.att || a.отношение_к || a.fact || a.факт || a.venue || a.заведение) { out.cast = out.cast || []; var wn = nid ? G.W.npcs[nid] : null, cn = wn ? wn.name : (a.id && !a.name) ? '' : G.P.personName(a.name || p0); if (cn) out.cast.push({ name: cn, role: wn ? wn.role : String(a.role || a.роль || '').slice(0, 80), look: String(a.look || a.вид || '').slice(0, 80), att: String(a.att || a.отношение_к || '').slice(0, 40), fact: String(a.fact || a.факт || '').slice(0, 140), venue: String(a.venue || a.заведение || '').replace(/[«»"]/g, '').slice(0, 40), age: wn ? 0 : G.clamp(G.P.int(a.age || a.возраст, 0), 0, 999), g: wn ? '' : (G.NP && G.NP.gNorm ? G.NP.gNorm(a.g || a.пол || a.gender || a.sex) : '') }); }
        if (nid) out.apply.push({ k: 'npc', id: nid, d: dl, note: (a.note || a.заметка || '').slice(0, 80) });
        else if (a.id && !a.name) out.rejected.push('NPC: неизвестный id «' + String(a.id).slice(0, 24) + '» — для нового человека нужен name="Имя"'); // v0.6.4.1: a stray word after an unknown id is not a new person
        else if ((a.name || p0) && !G.P.personName(a.name || p0)) out.rejected.push('NPC: «' + String(a.name || p0).slice(0, 24) + '» — ' + (G.NP.isPlaceName && G.NP.isPlaceName(a.name || p0) ? 'это место, а не человек' : 'не имя человека'));
        else if (a.name || p0) out.apply.push({ k: 'minor', name: G.P.personName(a.name || p0), note: (a.note || a.заметка || a.desc || '').slice(0, 100), d: dl, age: G.clamp(G.P.int(a.age || a.возраст, 0), 0, 999), g: (G.NP && G.NP.gNorm ? G.NP.gNorm(a.g || a.пол || a.gender || a.sex) : '') });
        break; }
      case 'BOND': { var bt = G.P.target(a, p0, st); if (!bt) { out.rejected.push('BOND: неизвестный персонаж'); break; } if (!bt.adult) { out.rejected.push('BOND: ' + bt.name + ' не взрослый — близость невозможна'); break; }
        out.apply.push({ k: 'bond', id: bt.id, name: bt.name, age: bt.age, d: G.clamp(G.P.int(a.delta || a.d || a.rel || a._pos[1], 0), -2, 2) }); break; }
      case 'INTIMATE': { var it0 = G.P.target(a, p0, st); if (!it0) { out.rejected.push('INTIMATE: неизвестный персонаж'); break; }
        if (!it0.adult) { out.rejected.push('INTIMATE: ' + it0.name + ' не взрослый или возраст не указан — сцена невозможна'); break; }
        if (st.lastFightTurn !== undefined && st.turn - st.lastFightTurn <= 1) { out.rejected.push('INTIMATE: сразу после боя побеждённых и пленных нет согласия'); break; }
        if (G.P.COERCE_RE.test(String(st.lastInput || ''))) { out.rejected.push('INTIMATE: ввод игрока — принуждение/угроза/беспомощность; согласия нет'); break; }
        var paid = G.clamp(G.P.int(a.paid || a.gold || a.price, 0), 0, 60), bnd = G.P.bondOf(st, it0); out.apply.forEach(function (x) { if (x.k === 'bond' && (x.id ? x.id === it0.id : x.name === it0.name)) bnd += x.d; });
        if (bnd <= -2) { out.rejected.push('INTIMATE: ' + it0.name + ' враждебна — согласия нет'); break; }
        if (paid > 0) { if (c.gold < paid) { out.rejected.push('INTIMATE: у героя не хватает золота (' + paid + ')'); break; } if (!it0.trade && bnd < 1) { out.rejected.push('INTIMATE: ' + it0.name + ' не продаётся за деньги'); break; } }
        else if (bnd < 3) { out.rejected.push('INTIMATE: близости ' + bnd + ' мало (нужно 3) — согласие не заслужено'); break; }
        out.apply.push({ k: 'intimate', id: it0.id, name: it0.name, age: it0.age, paid: paid, trade: !!it0.trade }); break; }
      case 'ALIGN': { var al = st.pc.al || { lc: 0, ge: 0 }, num = function (v) { return G.P.int(v, 0); };
        var dl0 = num(a.law || a.lc || a.закон) - num(a.chaos || a.хаос), dg0 = num(a.good || a.ge || a.добро) - num(a.evil || a.зло);
        out._al = out._al || { lc: 0, ge: 0 }; var S2 = G.AL.STEP;
        var dl = G.clamp(out._al.lc + dl0, -S2, S2) - out._al.lc, dg = G.clamp(out._al.ge + dg0, -S2, S2) - out._al.ge; out._al.lc += dl; out._al.ge += dg;
        if (dl0 !== dl || dg0 !== dg) out.rejected.push('ALIGN: сдвиг ограничен ±' + S2 + ' за ход');
        if (dl || dg) out.apply.push({ k: 'align', lc: dl, ge: dg, why: (a.why || a.за || '').slice(0, 80) }); break; }
      case 'POWER': { var pw = st.power, df = G.P.int(a.followers || a.сторонники || a.fol, 0), di = G.P.int(a.influence || a.влияние || a.inf, 0), dt = G.P.int(a.treasury || a.казна || a.gold, 0);
        var capF = Math.max(10, Math.ceil(pw.followers * 0.5), lvl * 5 + pw.influence); if (df > capF) { out.rejected.push('POWER: прирост сторонников ограничен ' + capF + ' за ход'); df = capF; } if (df < 0) df = Math.max(df, -pw.followers);
        if (Math.abs(di) > 10) { out.rejected.push('POWER: влияние меняется максимум на 10 за ход'); di = G.clamp(di, -10, 10); }
        var capT = 200 * lvl + pw.followers * 2 + (pw.territory.length * 300); if (dt > capT) { out.rejected.push('POWER: доход казны ограничен ' + capT + ' за ход'); dt = capT; } if (dt < 0 && pw.treasury + dt < 0) { out.rejected.push('POWER: в казне нет столько'); dt = -pw.treasury; }
        if (df || di || dt) out.apply.push({ k: 'power', f: df, i: di, t: dt, why: (a.why || '').slice(0, 80) }); break; }
      case 'TITLE': { var tb = t.body.trim(), tname = (a.name || a.title || (/^[+-]/.test(tb) ? tb.replace(/^[+-]\s*/, '').replace(/\s+rank\s*=.*$/i, '') : p0) || '').replace(/^["«']|["»']$/g, '').trim().slice(0, 50), trank = G.clamp(G.P.int(a.rank || a.ранг, 1), 1, 5);
        if (!tname) break; if (G.N.isId(tname)) tname = G.N.humanize(tname);
        if (/^-/.test(tb) || a.remove || a.lose) { out.apply.push({ k: 'title-', name: tname }); break; }
        var tm = G.PW.need(st, trank); if (tm.length) { out.rejected.push('TITLE «' + tname + '» (ранг ' + trank + '): рано — нужно ' + tm.join(', ')); break; }
        out.apply.push({ k: 'title+', name: tname, rank: trank }); break; }
      case 'TERRITORY': { var trb = t.body.trim(), tn = (a.name || a.id || a.region || trb.replace(/^[+-]\s*/, '')).replace(/^["«']|["»']$/g, '').trim().slice(0, 50); if (!tn) break;
        if (G.W.regions[tn]) tn = G.W.regions[tn].name; else if (G.N.isId(tn)) tn = G.N.humanize(tn);
        if (/^-/.test(trb) || a.lose) { out.apply.push({ k: 'land-', name: tn }); break; }
        var needF = 20 * (st.power.territory.length + G.P.pend(out, 'land+') + 1); if (st.power.followers + G.P.pend(out, 'power', 'f') < needF) { out.rejected.push('TERRITORY: удержать ещё одну землю — нужно ' + needF + ' сторонников'); break; }
        if (st.power.territory.length >= 12) { out.rejected.push('TERRITORY: предел владений'); break; }
        out.apply.push({ k: 'land+', name: tn }); break; }
      case 'ORG': { var on = (a.name || a.название || p0 || '').replace(/^["«']|["»']$/g, '').trim().slice(0, 40), ok0 = String(a.kind || a.type || a.тип || 'guild').toLowerCase(); if (!G.PW.ORG[ok0]) ok0 = /культ|секта|cult/.test(ok0) ? 'cult' : /банд|gang/.test(ok0) ? 'gang' : /торг|trade|merchant/.test(ok0) ? 'trade' : /церк|church/.test(ok0) ? 'church' : /орден|order/.test(ok0) ? 'order' : /арми|войск|army/.test(ok0) ? 'army' : 'guild';
        if (!on) break; if (ok0 === 'church' && Math.max(st.power.followers, st.div.worshippers) < 500 && st.div.rank < 1) { out.rejected.push('ORG: церковь — от 500 верующих, пока это культ'); ok0 = 'cult'; }
        out.apply.push({ k: 'org', name: on, kind: ok0 }); break; }
      case 'AMBITION': { var am = (a.text || a.goal || a.цель || t.body).replace(/^["«']|["»']$/g, '').trim().slice(0, 90); if (am) out.apply.push({ k: 'ambition', s: am }); break; }
      case 'WORSHIP': { var dw = G.P.int(a.n || a.add || p0, 0), dv = st.div; if (!dw) break;
        if (dw > 0 && dv.rank < 1 && !(st.power.org && ['cult', 'church'].indexOf(st.power.org.kind) >= 0) && !out.apply.some(function (x) { return x.k === 'org' && (x.kind === 'cult' || x.kind === 'church'); }) && lvl < 17) { out.rejected.push('WORSHIP: поклоняться пока некому — нужен свой культ, церковь или 17 уровень'); break; }
        var capW = Math.max(20, Math.floor(dv.worshippers * 0.3), st.power.influence * 10, st.power.followers); if (dw > capW) { out.rejected.push('WORSHIP: прирост ограничен ' + capW + ' за ход'); dw = capW; } if (dw < 0) dw = Math.max(dw, -dv.worshippers);
        out.apply.push({ k: 'worship', n: dw }); break; }
      case 'DOMAIN': { var dn = (a.name || p0 || '').replace(/^["«']|["»']$/g, '').trim().slice(0, 30), drk = st.div.rank + G.P.pend(out, 'ascend'); if (!dn) break; if (drk < 1) { out.rejected.push('DOMAIN: домены — только божеству'); break; } if (st.div.domains.length + G.P.pend(out, 'domain') >= drk) { out.rejected.push('DOMAIN: на ранге ' + drk + ' доменов не больше ' + drk); break; } out.apply.push({ k: 'domain', name: dn }); break; }
      case 'ASCEND': { if (G.P.pend(out, 'ascend')) { out.rejected.push('ASCEND: одно вознесение за ход'); break; } var am2 = G.DV.need(st, st.div.rank + 1); if (am2.length) { out.rejected.push('ASCEND: рано — нужно ' + am2.join(', ')); break; } out.apply.push({ k: 'ascend', name: (a.name || a.имя || '').slice(0, 40) }); break; }
      case 'MIRACLE': { var mrk = st.div.rank + G.P.pend(out, 'ascend'); if (mrk < 1) { out.rejected.push('MIRACLE: чудеса творят только боги'); break; } if (st.div.miracles + G.P.pend(out, 'miracle') >= mrk) { out.rejected.push('MIRACLE: чудеса на сегодня исчерпаны (' + mrk + ' за отдых)'); break; } out.apply.push({ k: 'miracle', why: (a.why || '').slice(0, 80) }); break; }
      case 'OATH': { var c9 = st.pc; if (/renew|обнов/i.test(t.body) && c9.oath) { var cp = G.clone(c9.oath); cp.broken = false; if (G.AL.oathKept(Object.assign({}, c9, { oath: cp }))) out.apply.push({ k: 'oath-renew' }); else out.rejected.push('OATH: искупление не принято — мировоззрение не совпадает с клятвой'); break; }
        if (lvl < 3) { out.rejected.push('OATH: клятву приносят с 3 уровня'); break; } if (c9.oath && !c9.oath.broken) { out.rejected.push('OATH: уже связан клятвой'); break; }
        var kk = G.AL.key(c9.al); if (kk === 'nn') { out.rejected.push('OATH: истинно нейтральному нечему клясться'); break; }
        out.apply.push({ k: 'oath', name: (a.name || p0 || 'Клятва').replace(/^["«']|["»']$/g, '').slice(0, 40), lc: kk[0] !== 'n' ? kk[0] : '', ge: kk[1] !== 'n' ? kk[1] : '' }); break; }
      case 'REP': { var fct = String(a.faction || a.фракция || p0 || '').toLowerCase(); if (!G.W.factions[fct]) { var fk = Object.keys(G.W.factions).filter(function (k) { return G.P.norm(G.W.factions[k].name).indexOf(G.P.norm(fct).slice(0, 5)) >= 0 && fct.length >= 4; })[0]; fct = fk || ''; } if (!fct) break; out.apply.push({ k: 'rep', f: fct, d: G.clamp(G.P.int(a.delta || a.d || a._pos[1], 0), -1, 1) }); break; }
      case 'QUEST': { var qtx = function (v, n) { return G.QD ? G.QD.clean(v, n) : String(v || '').slice(0, n); }, qnote = qtx(a.note || a.заметка || a.outcome || a.итог, 160); // v0.6.1.2: desc / giver / progress notes / outcome
        if ((a.add || a.new || a.новый) && G.QL && G.QL.dupe && G.QL.dupe(st, String(a.add || a.new || a.новый).slice(0, 24), a.title || a.название || a._pos[0] || '')) { var dk = G.QL.dupe(st, String(a.add || a.new || a.новый).slice(0, 24), a.title || a.название || a._pos[0] || ''); out.rejected.push('задание «' + st.quests[dk].title + '» уже в журнале (id ' + dk + (st.quests[dk].state === 'active' ? '' : ', завершено') + ') — второй раз не открывается'); }
        else if (a.add || a.new || a.новый) out.apply.push({ k: 'quest+', id: String(a.add || a.new || a.новый).slice(0, 24), title: (a.title || a.название || a._pos[0] || a.add || '').slice(0, 60), desc: qtx(a.desc || a.описание || a.goal || a.цель, 240), giver: qtx(a.giver || a.заказчик || a.от, 40) });
        else if (a.done || a.готово) { var dqk = G.QI.key(st, String(a.done || a.готово)), dq = st.quests[dqk]; if (dq && dq.line === 'ql_plague' && dq.state === 'active' && !G.P.plEnd(st, out)) { out.rejected.push(G.QL.plEndWhy); break; } out.apply.push({ k: 'questdone', id: String(a.done || a.готово), note: qnote, end: String(a.end || a.исход || a.финал || '').slice(0, 40) }); }
        else if (a.step || a.этап || a.next) { var sid = String(a.step || a.этап || a.next); if (!G.P.plStep(st, out, sid, 'next', qnote)) out.apply.push({ k: 'queststage', id: sid, to: 'next', note: qnote }); } // v0.6.2: «Хроники» quest lines
        else if (a.fail || a.провал) out.apply.push({ k: 'questfail', id: String(a.fail || a.провал), note: qnote });
        else if (a.upd || a.update || a.обновить || a.note_for) { var qid0 = String(a.upd || a.update || a.обновить || a.note_for), qn = qnote || qtx(a.desc || a._pos[0], 160); if (a.stage != null && a.stage !== '') { if (!G.P.plStep(st, out, qid0, String(a.stage).slice(0, 6), qn)) out.apply.push({ k: 'queststage', id: qid0, to: String(a.stage).slice(0, 6), note: qn }); } else if (qn) out.apply.push({ k: 'questnote', id: qid0, note: qn }); }
        break; }
      case 'SCENE': { var rid = String(a.region || a.регион || p0 || '').toLowerCase(); if (!G.W.regions[rid] && G.W.ALIAS && G.W.ALIAS[rid]) rid = G.W.ALIAS[rid]; if (!G.W.regions[rid]) { var rk = Object.keys(G.W.regions); for (var i = 0; i < rk.length; i++) if (G.P.norm(G.W.regions[rk[i]].name).indexOf(G.P.norm(rid).slice(0, 5)) >= 0 && rid.length >= 4) rid = rk[i]; }
        if (rid && G.W.regions[rid]) { if (rid === 'catacombs' && !st.milestones.m4_truth && !st.milestones.m3_threads && lvl < 8 && !(G.QL && G.QL.plCatacombsOk(st, out))) { out.rejected.push('катакомбы пока закрыты сюжетом'); rid = st.region; } }
        else rid = st.region;
        out.apply.push({ k: 'scene', region: rid, loc: (a.loc || a.place || a.место || a._pos[1] || '').slice(0, 60) }); break; }
      case 'MILESTONE': { G.P.milestone(st, out, a.id || p0); break; } // v0.9.5: catch-up, see G.P.milestone
      case 'CONDITION': { var add = a.add || (a.del || a.remove ? null : p0), del = a.del || a.remove || a.снять; var ck = function (s) { s = String(s || '').toLowerCase(); if (G.R.CONDITIONS[s]) return s; var k3 = Object.keys(G.R.CONDITIONS); for (var i = 0; i < k3.length; i++) if (G.P.norm(G.R.CONDITIONS[k3[i]]).indexOf(G.P.norm(s).slice(0, 5)) === 0) return k3[i]; return null; };
        if (add && ck(add)) out.apply.push({ k: 'cond+', c: ck(add) }); if (del && ck(del)) out.apply.push({ k: 'cond-', c: ck(del) }); break; }
      case 'REST': { var kind = /long|долг/i.test(p0 || a.type || '') ? 'long' : 'short'; if (kind === 'long' && st.turn - (st.lastLongRest || -99) < 4) { out.rejected.push('долгий отдых слишком часто'); break; } out.apply.push({ k: 'rest', kind: kind }); break; }
      case 'ACTIONS': break; // варианты действий больше не разбираются (с v0.5.2)
      case 'OUTFIT': { var otf = G.DR ? G.DR.parseTag(a, p0) : null; if (otf) out.apply.push(otf); else out.rejected.push('OUTFIT: не понял, что надеть'); break; } // v0.6.3
      case 'COMPANION': { var cmp = G.PT ? G.PT.parseTag(st, a, p0, out) : null; if (cmp) out.apply.push(cmp); break; } // v0.6.3
      case 'NOTES': out.notes = t.body.slice(0, 600); break;
      case 'SUMMARY': { var sm = t.body.replace(/\s+/g, ' ').trim(); if (sm.length >= 60) out.summary = sm.slice(0, 2400); break; }
      case 'END': { var e = String(a.ending || a.id || p0 || '').toLowerCase(); if (!G.W.endings[e]) e = 'broken'; if (G.W.endings[e].sandbox && !G.P.WANT_END_RE.test(String(st.lastInput || ''))) { out.rejected.push('END: финал песочницы — только когда игрок сам хочет завершить историю (попроси эпилог)'); break; } if (G.W.endings[e].sandbox) { var mz = G.W.endingNeed(st, e); if (mz.length) { out.rejected.push('концовка ' + e + ' невозможна: нужно ' + mz.join(', ')); break; } out.end = e; break; } if (e === 'fallen') { out.end = e; break; } if (!G.P.plEnd(st, out)) { out.rejected.push(G.QL.plEndWhy); break; } out.apply.push({ k: 'plagueend', e: e }); break; } // v0.6.2d: the plague ending closes its line, the game goes on
    }
  });
  // v0.5.4: the night engine charges INTIMATE paid=N itself; a GOLD spend in the same reply would charge the hero twice
  var paidN = 0; out.apply.forEach(function (x) { if (x.k === 'intimate' && x.paid > 0) paidN += x.paid; });
  if (paidN > 0) out.apply = out.apply.filter(function (x) { if (x.k === 'gold' && x.n < 0 && paidN > 0) { paidN += x.n; out.rejected.push('GOLD: оплату ночи списывает движок'); return false; } return true; });
  if (G.MAP) G.MAP.filter(st, out);
  if (G.AG) G.AG.filter(st, out);
  return out;
};
// romance target: a named NPC (age from the bible) or an ad-hoc character whose adult age (>= 18) the DM must state explicitly
G.P.target = function (a, p0, st) {
  var nid = G.P.npc(a.id || p0 || (a.name && !a.age ? a.name : ''));
  if (nid) { var n = G.W.npcs[nid]; return { id: nid, name: n.name, age: n.age, adult: !!n.adult, trade: !!n.trade }; }
  var nm = String(a.name || p0 || '').slice(0, 40); if (!nm) return null; var age = G.P.int(a.age || a.возраст, 0), mi = st && st.minor && st.minor[nm]; if (!age && mi && mi.age) age = mi.age;
  var told = G.NP && G.NP.toldAge ? G.NP.toldAge(st, nm) : 0; if (told > 0 && told < 18) return { id: '', name: nm, age: told, adult: false, trade: false }; // v0.6.3.2
  return { id: '', name: nm, age: age, adult: age >= 18 && age < 120, trade: false };
};
// defence in depth: if the player's own words describe coercion, threats, captivity, unconsciousness or magical control, no night is ever applied
G.P.WANT_END_RE = /(эпилог|финал(ьн)?|заверш\S* (игру|историю|сагу|путь|приключени)|конец (игры|истории|саги)|законч\S* (игру|историю|сагу|приключени)|на покой|пусть это будет конц|хочу концовк|концовк)/i;
G.P.COERCE_RE = /(покорись|покорит|заставл|принужд|насил|угрож|шантаж|пожалеешь|если хочешь жить|(нож|меч|клинок|кинжал)\S* (у|к|на) (горл|ребр|шее|спин)|за горло|за волосы|без сознан|в беспамят|связан|связыва|в плен|пленн|подчин|околдую|околдов|приворож|очаруй|очарова|зелье покорн|усыпл|усыпи|опои|напои|спящ|спит(?![а-яё])|лежит без|поверженн|добить)/i;
G.P.bondOf = function (st, t) { return t.id ? ((st.bond || {})[t.id] || 0) : (((st.minor || {})[t.name] || {}).bond || 0); };
// v0.6.4.1: a new person's name as the master wrote it, cleaned; '' when it is no name (an id fragment «ta», a pronoun «та»)
G.P.personName = function (s) { var n = String(s || '').replace(/[«»"“”]/g, '').replace(/^[\s:;,.!?—–-]+|[\s:;,.!?—–-]+$/g, '').replace(/\s+/g, ' ').slice(0, 40); if (!G.NP.nameOk(n)) return ''; return /^[а-яё]/.test(n) ? n.charAt(0).toUpperCase() + n.slice(1) : n; };
G.P.npc = function (s) { var n = G.P.norm(s); if (!n) return null; if (G.W.npcs[n]) return n; var ks = Object.keys(G.W.npcs); for (var i = 0; i < ks.length; i++) { var nm = G.P.norm(G.W.npcs[ks[i]].name); if (n.length >= 3 && (nm.indexOf(n) >= 0 || n.indexOf(ks[i]) >= 0)) { if (G.P.npcSex && G.P.npcSex(n, nm)) continue; return ks[i]; } } return null; };
// v0.6.8.1: «Мирослав» is not Мирослава, «Богдана» not Богдан: a name that is a world name plus or minus a feminine ending is somebody else
G.P.npcSex = function (n, nm) { var a = n.split(' ').pop(), ws = nm.split(' '); for (var j = 0; j < ws.length; j++) { var w = ws[j]; if (w === a) return false; if (w.length > a.length && w.indexOf(a) === 0 && /^[ая]$/.test(w.slice(a.length))) return true; } return false; };
// apply validated non-blocking effects. returns human-readable change list (shown as chips + fed back to DM)
G.P.apply = function (st, v) {
  var c = st.pc, ch = [];
  v.apply.forEach(function (e) {
    switch (e.k) {
      case 'damage': { var r = G.roll(e.dice), got = G.E.damage(c, r.total, e.type, []); ch.push('−' + got + ' хитов' + (e.type ? ' (' + e.type + ')' : '') + ' [' + e.dice + ': ' + r.total + ']'); if (c.hp <= 0 && !c.dead) { c.hp = 1; ch.push('ты на грани: 1 хит'); } break; }
      case 'heal': { var h = G.E.heal(c, G.roll(e.dice).total); ch.push('+' + h + ' хитов'); break; }
      case 'item+': { if (e.magic) { var mi = G.E.addItem(c, e.id, 1, true); if (e.magic.bonus) { mi.bonus = e.magic.bonus; mi.rarity = G.R.BONUS_RARITY[e.magic.bonus]; if (mi.rarity === 'uncommon') st.uncommonGiven = (st.uncommonGiven || 0) + 1; else st.rareGiven = (st.rareGiven || 0) + 1; } if (e.magic.name) mi.mname = e.magic.name; if (e.magic.desc) mi.desc = e.magic.desc; if (e.stolen) mi.stolen = true; ch.push('получено: ' + G.N.itemName(mi)); break; }
        if (e.custom) { var ci = G.E.addItem(c, 'q_' + G.uid(), 1, true, e.custom); if (e.stolen && ci) ci.stolen = true; var qdone = v.apply.filter(function (x) { return x.k === 'questdone'; }).map(function (x) { return G.QI.key(st, x.id); }); var qid = ci ? G.QI.tag(st, ci, e.quest, e.keep, qdone) : ''; ch.push('получено: ' + e.custom.name + (qid ? ' (для задания «' + G.QI.title(st, qid) + '»)' : '')); } else { var ni = G.E.addItem(c, e.id, e.qty); if (e.stolen && ni) ni.stolen = true; if (G.R.ITEMS[e.id].rarity === 'uncommon') st.uncommonGiven = (st.uncommonGiven || 0) + 1; if (G.R.ITEMS[e.id].rarity === 'rare') st.rareGiven = (st.rareGiven || 0) + 1; ch.push('получено: ' + G.R.ITEMS[e.id].name + (e.qty > 1 ? ' ×' + e.qty : '')); } break; }
      case 'item-': { var it = e.id ? G.E.findItem(c, e.id) : null; if (!it && e.name) { it = G.QI.find(c, e.name); if (!it) { var nn = G.P.norm(e.name); it = c.inv.filter(function (x) { return G.P.norm(x.name).indexOf(nn.slice(0, 6)) >= 0; })[0]; } } if (it) { var wasQ = !!it.quest; if (wasQ || !G.R.ITEMS[it.id]) c.inv.splice(c.inv.indexOf(it), 1); else G.E.removeItem(c, it.id, 1); ch.push((wasQ ? 'Отдано: ' : 'потеряно: ') + G.N.itemName(it)); } break; }
      case 'give': { var gv = G.QI.give(st, e.name, e.to); if (gv) ch.push('Отдано: ' + gv.name + (gv.to ? ' → ' + gv.to : '')); break; }
      case 'gold': { if (e.n < 0 && c.gold + e.n < 0) { ch.push('не хватает золота'); break; } c.gold += e.n; ch.push((e.n > 0 ? '+' : '') + e.n + ' зол.'); break; }
      case 'xp': { var ups = G.E.addXP(c, e.n); ch.push('+' + e.n + ' опыта'); ups.forEach(function (u) { ch.push(G.E.upLabel(u)); st.journal.push({ t: 'lvl', s: 'Достигнут уровень ' + u.lvl + ': ' + u.feats.join('; ') }); }); break; }
      case 'flag': { if (Object.keys(st.flags).length < 200 || st.flags[e.key] !== undefined) st.flags[e.key] = e.val; break; }
      case 'npc': { var cur = st.npcRel[e.id] || 0; st.npcRel[e.id] = G.clamp(cur + e.d, -10, 10); if (e.note) { st.npcNotes[e.id] = e.note; } if (e.d) ch.push(G.W.npcs[e.id].name + ': ' + (e.d > 0 ? 'отношение лучше' : 'отношение хуже')); if (cur === 0 && !st.met[e.id]) { st.met[e.id] = 1; st.journal.push({ t: 'npc', s: 'Знакомство: ' + G.W.npcs[e.id].name + ' — ' + G.W.npcs[e.id].role + '.' }); } break; }
      case 'bond': { st.bond = st.bond || {}; if (e.id) { st.bond[e.id] = G.clamp((st.bond[e.id] || 0) + e.d, -5, 10); if (!st.met[e.id]) st.met[e.id] = 1; } else { var mm = st.minor[e.name] = st.minor[e.name] || { note: '', rel: 0 }; mm.bond = G.clamp((mm.bond || 0) + e.d, -5, 10); if (e.age) mm.age = e.age; }
        if (e.d) ch.push(e.name + ': ' + (e.d > 0 ? 'ближе' : 'холоднее')); break; }
      case 'intimate': { st.bond = st.bond || {}; if (e.paid) { c.gold -= e.paid; ch.push('−' + e.paid + ' зол.'); }
        if (e.id) { if (!e.paid) st.bond[e.id] = G.clamp((st.bond[e.id] || 0) + 1, -5, 10); st.flags['night_' + e.id] = String(st.turn); } else if (st.minor[e.name]) { st.minor[e.name].bond = G.clamp((st.minor[e.name].bond || 0) + (e.paid ? 0 : 1), -5, 10); }
        if (st.turn - (st.lastIntimate === undefined ? -99 : st.lastIntimate) >= 4) { var hh = G.E.heal(c, G.roll('1d6').total); ch.push(hh > 0 ? 'ночь без тревог: +' + hh + ' хитов' : 'ночь без тревог'); } st.lastIntimate = st.turn;
        if (e.paid || !e.id) { var sv = G.E.save(c, { abil: 'con', dc: e.trade ? 7 : 9, vs: 'disease' }); if (!sv.success && G.E.addCond(c, 'plague')) ch.push('рискованная ночь: могильная хворь'); }
        st.journal.push({ t: 'npc', s: 'Ночь с ' + e.name + (e.paid ? ' (за плату)' : '') + '.' }); break; }
      case 'minor': { if (!st.minor[e.name] && Object.keys(st.minor).length < 30) st.journal.push({ t: 'npc', s: 'Встреча: ' + e.name + (e.note ? ' — ' + e.note : '') }); var om = st.minor[e.name] || {}; st.minor[e.name] = { note: e.note || om.note || '', rel: G.clamp((om.rel || 0) + e.d, -10, 10), bond: om.bond || 0, age: e.age > 0 && e.age < 18 ? Math.min(om.age || 999, e.age) : om.age || e.age || 0 }; if (e.g === 'f' || e.g === 'm') st.minor[e.name].g = e.g; else if (om.g) st.minor[e.name].g = om.g; break; } // v0.6.3.2: the first named age stays; an age under 18 always sticks
      case 'align': { var c0 = st.pc, before = G.AL.key(c0.al), kept0 = G.AL.oathKept(c0), faith0 = G.AL.faithOk(c0); c0.al.lc = G.clamp(c0.al.lc + e.lc, -G.AL.MAX, G.AL.MAX); c0.al.ge = G.clamp(c0.al.ge + e.ge, -G.AL.MAX, G.AL.MAX);
        var after = G.AL.key(c0.al); if (after !== before) { ch.push('мировоззрение: ' + G.AL.LIST[after]); st.journal.push({ t: 'ms', s: 'Мировоззрение сместилось: ' + G.AL.LIST[before] + ' → ' + G.AL.LIST[after] + (e.why ? ' (' + e.why + ')' : '') + '.' }); }
        else ch.push('сдвиг ' + (e.ge > 0 ? 'к добру' : e.ge < 0 ? 'ко злу' : e.lc > 0 ? 'к закону' : 'к хаосу'));
        if (kept0 && c0.oath && !G.AL.oathKept(c0)) { c0.oath.broken = true; ch.push('клятва нарушена'); st.journal.push({ t: 'ms', s: 'Клятва «' + c0.oath.name + '» нарушена.' }); }
        if (faith0 && !G.AL.faithOk(c0)) { c0.res.channel = 0; ch.push('божество замолкает'); st.journal.push({ t: 'ms', s: 'Вера пошатнулась: божество больше не отвечает.' }); } else if (!faith0 && G.AL.faithOk(c0)) { ch.push('божество снова слышит'); }
        break; }
      case 'power': { var pw = st.power; pw.followers = Math.max(0, pw.followers + e.f); pw.influence = G.clamp(pw.influence + e.i, 0, 100); pw.treasury = Math.max(0, pw.treasury + e.t);
        if (e.f) ch.push((e.f > 0 ? '+' : '') + e.f + ' сторонников'); if (e.i) ch.push((e.i > 0 ? '+' : '') + e.i + ' влияния'); if (e.t) ch.push((e.t > 0 ? '+' : '') + e.t + ' в казну'); break; }
      case 'title+': { var pw2 = st.power; if (pw2.titles.some(function (x) { return x.name === e.name; })) break; pw2.titles.push({ name: e.name, rank: e.rank }); var firstRank = e.rank > pw2.rank; pw2.rank = Math.max(pw2.rank, e.rank); ch.push('титул: ' + e.name); st.journal.push({ t: 'ms', s: 'Титул: ' + e.name + ' (' + G.PW.RANK[e.rank] + ').' });
        if (firstRank) { var tx = 300 * e.rank * e.rank, ups3 = G.E.addXP(c, tx); ch.push('+' + tx + ' опыта'); ups3.forEach(function (u) { ch.push(G.E.upLabel(u)); }); } break; }
      case 'title-': { var pw3 = st.power, i3 = -1; pw3.titles.forEach(function (x, i) { if (G.P.norm(x.name) === G.P.norm(e.name)) i3 = i; }); if (i3 < 0) break; pw3.titles.splice(i3, 1); pw3.rank = pw3.titles.reduce(function (m, x) { return Math.max(m, x.rank); }, 0); ch.push('утрачен титул: ' + e.name); st.journal.push({ t: 'ms', s: 'Утрачен титул: ' + e.name + '.' }); break; }
      case 'land+': { if (st.power.territory.indexOf(e.name) < 0) { st.power.territory.push(e.name); ch.push('земля: ' + e.name); st.journal.push({ t: 'ms', s: 'Под твоей рукой: ' + e.name + '.' }); } break; }
      case 'land-': { var li = st.power.territory.indexOf(e.name); if (li >= 0) { st.power.territory.splice(li, 1); ch.push('утрачена земля: ' + e.name); } break; }
      case 'org': { var neu = !st.power.org; st.power.org = { name: e.name, kind: e.kind }; ch.push((neu ? 'основан' : 'теперь') + ': ' + G.PW.ORG[e.kind] + ' «' + e.name + '»'); st.journal.push({ t: 'ms', s: (neu ? 'Основан' : 'Преобразован') + ' ' + G.PW.ORG[e.kind] + ' «' + e.name + '».' }); if (neu) { var ups4 = G.E.addXP(c, 200 * Math.max(1, Math.ceil(c.lvl / 4))); ups4.forEach(function (u) { ch.push(G.E.upLabel(u)); }); } break; }
      case 'ambition': { if (st.ambition !== e.s) { st.ambition = e.s; ch.push('цель: ' + e.s); st.journal.push({ t: 'quest', s: 'Цель: ' + e.s }); } break; }
      case 'worship': { st.div.worshippers = Math.max(0, st.div.worshippers + e.n); ch.push((e.n > 0 ? '+' : '') + e.n + ' верующих'); break; }
      case 'domain': { if (st.div.domains.indexOf(e.name) < 0) { st.div.domains.push(e.name); ch.push('домен: ' + e.name); st.journal.push({ t: 'ms', s: 'Божественный домен: ' + e.name + '.' }); } break; }
      case 'ascend': { var dv = st.div; dv.rank++; if (e.name) dv.name = e.name; c.hpMax += 25; c.hp = c.hpMax; G.E.delCond(c, 'plague'); ch.push('ВОЗНЕСЕНИЕ: ' + G.DV.RANKS[dv.rank]); st.journal.push({ t: 'ms', s: 'Вознесение: ты — ' + G.DV.RANKS[dv.rank] + (dv.name ? ' «' + dv.name + '»' : '') + '.' }); break; }
      case 'miracle': { st.div.miracles++; G.E.heal(c, c.hpMax); ['poisoned', 'plague', 'frightened', 'exhausted', 'blinded', 'bleeding'].forEach(function (k) { G.E.delCond(c, k); }); var nw = Math.max(10, Math.floor(st.div.worshippers * 0.1)); st.div.worshippers += nw; ch.push('чудо' + (e.why ? ': ' + e.why : '')); ch.push('+' + nw + ' верующих'); break; }
      case 'oath': { c.oath = { name: e.name, lc: e.lc, ge: e.ge, broken: false }; ch.push('клятва: ' + e.name); st.journal.push({ t: 'ms', s: 'Принесена клятва «' + e.name + '».' }); break; }
      case 'oath-renew': { c.oath.broken = false; ch.push('клятва восстановлена'); st.journal.push({ t: 'ms', s: 'Искупление: клятва «' + c.oath.name + '» снова в силе.' }); break; }
      case 'rep': { st.rep = st.rep || {}; st.rep[e.f] = G.clamp((st.rep[e.f] || 0) + e.d, -3, 3); if (e.d) ch.push(G.W.factions[e.f].name + ': ' + (e.d > 0 ? 'репутация лучше' : 'репутация хуже')); break; }
      case 'quest+': { var qx = st.quests[e.id]; if (qx) { if (qx.state === 'active' && e.desc && !qx.desc) qx.desc = e.desc; if (qx.state === 'active' && e.giver && !qx.giver) qx.giver = e.giver; break; } // v0.6.1.2: the cap counts active quests only (finished ones used to block new quests forever)
        if (Object.keys(st.quests).filter(function (k) { return st.quests[k].state === 'active'; }).length < 15) { var qt = e.title || e.id; if (G.N.isId(qt)) qt = G.N.humanize(qt);
          st.quests[e.id] = { title: qt, state: 'active', desc: e.desc || '', giver: e.giver || '', where: G.W.regions[st.region] ? G.W.regions[st.region].name + (st.place ? ', ' + st.place : '') : '', day: st.day || 1, notes: [], fresh: 1 };
          if (G.QD) G.QD.prune(st); st.journal.push({ t: 'quest', s: 'Новое задание: ' + qt }); ch.push('задание: ' + qt); if (G.QL) G.QL.bind(st, e.id, ch); } break; }
      case 'queststage': { var qk3 = G.QI.key(st, e.id), q3 = st.quests[qk3]; if (q3 && q3.state === 'active') { if (q3.line && G.QL) G.QL.advance(st, qk3, e.to, e.note, ch); else if (e.note) { q3.notes = (Array.isArray(q3.notes) ? q3.notes : []).concat([{ d: st.day || 1, s: e.note }]).slice(-6); ch.push('задание обновлено: ' + q3.title); } } break; }
      case 'questnote': { var qk2 = G.QI.key(st, e.id), q2 = st.quests[qk2]; if (q2 && q2.state === 'active') { q2.notes = (Array.isArray(q2.notes) ? q2.notes : []).concat([{ d: st.day || 1, s: e.note }]).slice(-6); ch.push('задание обновлено: ' + q2.title); } break; }
      case 'questdone': case 'questfail': { var qk = G.QI.key(st, e.id), q = st.quests[qk]; if (q && q.state === 'active') { q.state = e.k === 'questdone' ? 'done' : 'failed'; q.endDay = st.day || 1; if (e.note) q.outcome = e.note; if (e.k === 'questdone') { var tk = G.QI.finish(st, qk); if (tk.length) ch.push('Отдано: ' + tk.join(', ')); if (q.line && G.QL) G.QL.finish(st, qk, e.end, ch); } else { G.QI.release(st, qk); if (q.line && G.QL) G.QL.failed(st, qk); } st.journal.push({ t: 'quest', s: (e.k === 'questdone' ? 'Выполнено: ' : 'Провалено: ') + q.title }); ch.push((e.k === 'questdone' ? 'выполнено: ' : 'провалено: ') + q.title); } break; }
      case 'mapreveal': { if (G.MAP && G.MAP.reveal(st, e.id)) { ch.push('🗺 На карте: ' + G.MAP.NODES[e.id].name); st.journal.push({ t: 'ms', s: 'Узнал о месте: ' + G.MAP.NODES[e.id].name + '.' }); } break; }
      case 'scene': { if (e.region !== st.region) { st.region = e.region; st.visited[e.region] = 1; ch.push('→ ' + G.W.regions[e.region].name); } if (e.loc) st.place = e.loc; break; }
      case 'milestone': { var mi = G.QL.plIds().indexOf(e.id); if (mi >= 0) G.QL.plPass(st, mi, ch); break; } // v0.9.5: passes the earlier milestones too; a milestone means the hero is on the plague line
      case 'plagueend': { var pk = G.QL.take(st, G.QL.PLAGUE, ch, true), pq = pk && st.quests[pk]; if (pq && pq.state === 'active') { pq.state = 'done'; pq.endDay = st.day || 1; G.QL.finish(st, pk, e.e, ch); st.journal.push({ t: 'quest', s: 'Выполнено: ' + pq.title }); ch.push('выполнено: ' + pq.title); } break; }
      case 'cond+': { if (G.E.addCond(c, e.c)) ch.push('состояние: ' + G.R.CONDITIONS[e.c]); break; }
      case 'cond-': { if (G.E.delCond(c, e.c)) ch.push('снято: ' + G.R.CONDITIONS[e.c]); break; }
      case 'rest': { if (e.kind === 'long') { G.E.longRest(c); if (st.div) st.div.miracles = 0; st.lastLongRest = st.turn; st.day++; if (G.QL && G.QL.plagueClock(st, ch, 'rest')) ch.push('долгий отдых; часы мора ' + st.clock + '/' + G.W.clock.max); else ch.push('долгий отдых'); } else { G.E.shortRest(c).forEach(function (s) { ch.push(s); }); } break; }
      case 'outfit': { G.DR.applyTag(st, e, ch, v.rejected); break; } // v0.6.3
      case 'companion': { G.PT.applyTag(st, e, ch, v.rejected); break; } // v0.6.3
    }
  });
  if (G.QL && G.QL.plagueFacts) G.QL.plagueFacts(st, ch); // v0.9.5: the hero walked into Velgrad / Сильвестр is dead
  if (v.notes) { st.dmNotes = v.notes; st.noteLog = (st.noteLog || []).concat([v.notes]).slice(-(G.PR.NOTES_KEEP || 4)); }
  if (v.actions) st.actions = v.actions;
  return ch;
};
// resolve a blocking roll (CHECK/SAVE) -> {roll, feedback}
G.P.resolveRoll = function (st, b) {
  var c = st.pc, r;
  if (b.tag === 'CHECK') r = G.E.check(c, { skill: b.skill, abil: b.abil, dc: b.dc, adv: b.adv });
  else { r = G.E.save(c, { abil: b.abil, dc: b.dc, vs: b.vs || (/яд/.test(b.type) ? 'poison' : /болез|мор|сып|хвор/.test(b.type) ? 'disease' : null) }); }
  var fb = (b.tag === 'CHECK' ? r.label : r.label) + ': d20=' + (r.dice.length > 1 ? '[' + r.dice.join(', ') + ']→' : '') + r.die + ' ' + G.sgn(r.mod) + ' = ' + r.total + ' против СЛ ' + r.dc + ' — ' + (r.success ? 'УСПЕХ' : 'ПРОВАЛ') + (r.nat20 ? ' (естественная 20!)' : r.nat1 ? ' (естественная 1!)' : '') + '.';
  if (b.tag === 'SAVE' && b.dmg) { var d = G.roll(b.dmg).total; d = r.success ? (b.half ? Math.floor(d / 2) : 0) : d; var got = d ? G.E.damage(c, d, b.type, []) : 0; if (c.hp <= 0 && !c.dead) c.hp = 1; fb += ' Урон: ' + got + '. Хиты: ' + c.hp + '/' + c.hpMax + '.'; r.dmgTaken = got; }
  if (b.tag === 'SAVE' && b.cond && !r.success) { G.E.addCond(c, b.cond); fb += ' Состояние: ' + G.R.CONDITIONS[b.cond] + '.'; }
  return { roll: r, feedback: fb };
};
// self-check of the narration: returns list of problems (repair once if serious)
// lint the whole reply: main prose plus both branches
G.P.lintAll = function (parsed, st) { var p = G.P.lint(parsed.prose, st), bs = parsed.branches || {}; if (parsed.branches && !(parsed.tags || []).some(function (t) { return t.tag === 'CHECK' || t.tag === 'SAVE'; })) p.push('ветки без броска'); ['ok', 'fail'].forEach(function (k) { if (bs[k]) G.P.lint(bs[k].prose, st).forEach(function (x) { if (p.indexOf(x) < 0) p.push(x); }); }); return p; };
G.P.lint = function (prose, st) {
  var p = [];
  if (!prose || prose.replace(/\s/g, '').length < 20) p.push('пустой ответ');
  if (/(выпал[оаи]?\s+\d|бросок\s*(d|к)?20\s*[:=]|\b(d|к)20\s*[:=]\s*\d|\b\d{1,2}\s*\+\s*\d{1,2}\s*=\s*\d{1,2}\b|против\s+СЛ\s*\d)/i.test(prose)) p.push('мастер сам бросил кости в тексте');
  if (/(как (языковая модель|ИИ|искусственный интеллект)|я не могу (продолжить|описать|выполнить)|не могу помочь|I can.?t|as an AI|нарушает (правила|политику))/i.test(prose)) p.push('отказ/выход из роли');
  var words = prose.split(/\s+/).length; if (words > 420) p.push('слишком длинно (' + words + ' слов)');
  if (/у тебя (осталось\s+)?\d+\s*(хит|золот)/i.test(prose)) p.push('числа состояния в тексте (их ведёт движок)');
  return p;
};
