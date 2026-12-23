// a8zzzzzzzzzzzzzzzzzzzzzzzz_open (v0.9.8): intimate scenes are written in full, not cut to black.
// - Before: with «Без цензуры 18+» on, a validated night went to the OpenRouter scene models only. With no OpenRouter key (the
//   local APKs carry none), or when those models failed, the engine put its fade in place of the scene — even the main master's own
//   text was thrown away. Mid-scene, one failed reply ended the night with the same fade.
// - Now: when the scene models cannot write it, the main master (the player's own model) gets the same scene request; the fade is
//   left only for the case when every model refused, and the player is told it is a failure, not a rule. A failed reply mid-scene
//   keeps the scene going (write the move again); three failures in a row close it warmly, not with a fade.
// - Both bodies go into the scene request: gender, race, build, chest, muscles, scars, tattoos, the race's features (horns and a
//   tail, tusks, scales, pointed ears).
// - The hard limits stay exactly as they were: adults only, consent, no coercion, no helpless or unconscious partners (G.EX.eligible,
//   G.EX.check, G.SC.violation are untouched).
(function () {
if (!G.EX || !G.SC || !G.LLM) return;
var EX = G.EX, SC = G.SC;

// ---------------------------------------------------------------- the bodies
// what a race's body brings into a scene (sizes are left out on purpose: small peoples are adults like everyone else)
EX.RACE = {
  elf: 'острые чуткие уши, гибкое сухое тело, гладкая кожа почти без волос',
  halfelf: 'чуть заострённые уши, черты двух народов',
  halforc: 'нижние клыки, грубая горячая кожа, тяжёлые мышцы, сила, которую приходится сдерживать',
  tiefling: 'рога, гибкий чуткий хвост, кожа горячее человеческой, глаза без белков',
  dragonborn: 'чешуя (гладкая на груди и животе, жёсткая на плечах и спине), жар тела, гребень, низкий рокот в груди',
  dwarf: 'плотное коренастое тело, широкие ладони, густые волосы на теле'
};
EX.raceName = function (race, g) { var r = G.R.RACES[race]; if (!r) return ''; var n = r.name || race; return G.GN && G.GN.raceName ? G.GN.raceName(race, g) || n : n; };
EX.heroBody = function (st) {
  var c = st.pc, f = EX.RACE[c.race];
  return 'ТЕЛО ГЕРОЯ: ' + G.GN.anatomy(c) + (f ? ' Особенности народа: ' + f + '.' : '');
};
EX.partnerBody = function (st, e) {
  try {
    var info = EX.npcInfo(st, e), p = G.NP.get(st, { name: info.name, role: info.role, age: info.age });
    if (!p || p.none) return '';
    var g = p.gender === 'f' ? 'f' : 'm', ch = G.NP.char(p), d = G.AP.describe(ch).replace(/;?\s*одежда:.*$/, ''), rn = EX.raceName(p.race, g), f = EX.RACE[p.race];
    return 'ТЕЛО ПАРТНЁРА: ' + (g === 'f' ? 'взрослая женщина' : 'взрослый мужчина') + (rn ? ' (' + rn + ')' : '') + '; ' + d + '.' + (f ? ' Особенности народа: ' + f + '.' : '') +
      (g === 'f' ? ' Описывай её тело прямо: грудь, соски, живот, бёдра, лоно, клитор, ягодицы — и то, чем оно отличается от других.' : ' Описывай его тело прямо: плечи, грудь, живот, член, бёдра, ягодицы — и то, чем оно отличается от других.');
  } catch (x) { if (G.DEBUG) throw x; return ''; }
};
EX.BODIES = 'ТЕЛА: учитывай тела участников из описаний — рост, телосложение, грудь, мускулатуру, шрамы, татуировки, волосы, особенности народа (рога, хвост, клыки, чешуя, уши). Они должны ощущаться в сцене: как тело отвечает, где оно сильнее или чувствительнее, как двигается.';
var addBodies = function (sys) { return sys.indexOf('ТЕЛА:') >= 0 ? sys : sys.replace(/\nГРАНИЦЫ:/, '\n' + EX.BODIES + '\nГРАНИЦЫ:'); };
EX.SYSTEM = addBodies(EX.SYSTEM); SC.SYSTEM = addBodies(SC.SYSTEM);
var _build = EX.build;
EX.build = function (st, e) {
  var m = _build.apply(this, arguments);
  try { var pb = EX.partnerBody(st, e), add = EX.heroBody(st) + (pb ? '\n' + pb : ''); if (m[1] && m[1].content.indexOf('\n\nМЕСТО: ') >= 0) m[1] = { role: m[1].role, content: m[1].content.replace('\n\nМЕСТО: ', '\n' + add + '\n\nМЕСТО: ') }; } catch (x) { if (G.DEBUG) throw x; }
  return m;
};
var _ctx = SC.ctx;
SC.ctx = function (st, sc) {
  var t = _ctx.apply(this, arguments);
  try { var pb = EX.partnerBody(st, sc.e), add = EX.heroBody(st) + (pb ? '\n' + pb : ''); if (t.indexOf('\nМЕСТО: ') >= 0) t = t.replace('\nМЕСТО: ', '\n' + add + '\nМЕСТО: '); } catch (x) { if (G.DEBUG) throw x; }
  return t;
};

// ---------------------------------------------------------------- the main master writes the scene when the scene models cannot
// tests opt in with G.LLM.mockMaster(messages) -> text; other mocks never reach the main model from here
EX.MASTER_NOTE = '\n\n(Это отдельная сцена для взрослых, вне обычного хода игры: только проза сцены, без тегов, бросков, вариантов действий и пояснений.)';
EX.viaMaster = async function (messages) {
  if (!G.unc()) return { ok: false, why: 'выключено' };
  if ((G.LLM.mock || G.LLM.mockExplicit) && !G.LLM.mockMaster) return { ok: false, why: 'мастер: тестовый режим' };
  var m = messages.map(function (x) { return { role: x.role, content: x.content }; }), r;
  if (m.length && m[m.length - 1].role === 'user') m[m.length - 1].content += EX.MASTER_NOTE;
  try {
    if (G.LLM.mockMaster) { var t = await G.LLM.mockMaster(m); r = { ok: !!t, text: String(t || ''), model: 'mock' }; }
    else r = await G.LLM.chat(m, { maxTokens: 3000 });
  } catch (x) { return { ok: false, why: 'мастер: ' + String(x && x.message || x).slice(0, 60) }; }
  if (!r || !r.ok || r.model === 'fade') return { ok: false, why: 'мастер: ' + (r && r.model === 'fade' ? 'поставщик отфильтровал' : String(r && r.error || 'нет ответа').slice(0, 60)) };
  var text = EX.clean(r.text), bad = EX.check(text);
  if (bad.length) return { ok: false, why: 'мастер: ' + bad.join('; ') };
  var cfg = G.LLM.cfg ? G.LLM.cfg() : {};
  return { ok: true, text: text, model: 'мастер: ' + (r.model || cfg.model || 'основной'), master: true };
};
var _explicit = G.LLM.explicit;
G.LLM.explicit = async function (messages, deadline) {
  var r = await _explicit.apply(this, arguments);
  if (r && r.ok) return r;
  var mr = await EX.viaMaster(messages, deadline);
  if (mr.ok) { G.LLM.orNoKey = false; (G.LLM.explicitStats = G.LLM.explicitStats || []).push({ model: mr.model, ok: true, ms: 0, err: '' }); return mr; }
  return { ok: false, why: [r && r.why, mr.why].filter(Boolean).join(' | ') };
};

// ---------------------------------------------------------------- the last resort: an honest line, not a silent fade
EX.whyShort = function (why) {
  var w = String(why || ''), out = [];
  if (/NO_KEY/.test(w)) out.push('нет ключа OpenRouter');
  if (/отказ|отфильтр|BLOCK|safety/i.test(w)) out.push('модели отказались');
  if (/юности|согласия/.test(w)) out.push('текст не прошёл проверку границ');
  if (/время вышло|timeout|таймаут/i.test(w)) out.push('время вышло');
  if (!out.length) out.push('нет ответа');
  return out.filter(function (x, i) { return out.indexOf(x) === i; }).join(', ');
};
EX.fadeNote = function (st, why) {
  if (st.orHintTurn === st.turn) return ''; // the missing-key line already says what to do
  st.orHintTurn = st.turn;
  return '❦ Сцену не написал ни один ИИ (' + EX.whyShort(why) + '), поэтому здесь затемнение — это сбой, а не правило игры. Попробуй ещё раз или смени основного мастера на того, кто пишет без отказов (например, xAI Grok).';
};
var _scene = EX.scene;
EX.scene = async function (st) { var r = await _scene.apply(this, arguments); if (r && r.kind === 'fade') st.fadeWhy = r.why || 'нет ответа'; return r; };
var _start = SC.start;
SC.start = async function (st) { var r; try { r = await _start.apply(this, arguments); } catch (x) { st.fadeWhy = 'ошибка'; throw x; } if (!r || !r.ok) st.fadeWhy = (r && r.why) || 'нет ответа'; return r; };
var _run = G.DM.run;
G.DM.run = function (st) {
  st.fadeWhy = '';
  return Promise.resolve(_run.apply(this, arguments)).then(function (r) {
    try { if (st.fadeWhy) { var last = (st.log || []).filter(function (l) { return l.t === 'dm'; }).slice(-1)[0]; if (last && last.s === EX.FADE) { var t = EX.fadeNote(st, st.fadeWhy); if (t) st.log.push({ t: 'sys', s: t }); } } st.fadeWhy = ''; } catch (x) { if (G.DEBUG) throw x; }
    return r;
  });
};
G.LLM.OR_HINT = 'Подробную сцену не написали: нет ключа OpenRouter, а основной мастер отказался. Добавь ключ OpenRouter: «Настройки» → «Мастер (ИИ)» → «Подробные сцены 18+» — или выбери мастера, который пишет без отказов (например, xAI Grok).';
})();
