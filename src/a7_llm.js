// a7_llm: provider presets + transport (Android native bridge / browser fetch / mock). Keys never touch JS storage or logs.
G.LLM = {};
G.LLM.PRESETS = {
  builtin: { title: 'Встроенный мастер (Gemini) — без настройки', short: 'встроенный Gemini', base: 'builtin', model: 'gemini-4-hydrogen', builtin: true, keyUrl: '', price: null, extra: {}, note: 'Работает сразу, без ключей. Бесплатный лимит Google ограничен: когда он кончается, автоматически включается запасной мастер.' },
  xai: { title: 'xAI — Grok', short: 'xAI Grok', base: 'https://api.x.ai/v1', model: 'grok-4.7', keyUrl: 'https://console.x.ai', price: [2, 6], extra: {}, note: 'Сильный русский, свободно пишет мрачную и жестокую прозу, редко отказывает в игровых сценах.' },
  openai: { title: 'OpenAI — GPT', short: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-6.2-sol', keyUrl: 'https://platform.openai.com/api-keys', price: [2, 10], maxField: 'max_completion_tokens', noTemp: true, extra: {}, note: 'Отличная проза; строже к жестокому контенту.' },
  anthropic: { title: 'Anthropic — Claude', short: 'Anthropic Claude', base: 'https://api.anthropic.com/v1', model: 'claude-sonnet-5-5', keyUrl: 'https://console.anthropic.com/settings/keys', price: [2, 10], extra: {}, note: 'Лучшая литературная проза; иногда смягчает жестокость.' },
  gemini: { title: 'Google — Gemini (есть бесплатный уровень)', short: 'Google Gemini', base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-4-hydrogen', chain: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest'], free: true, keyUrl: 'https://aistudio.google.com/apikey', price: [0, 0], extra: {}, note: 'Бесплатно: ключ из Google AI Studio берётся за минуту, без карты. Лучшая бесплатная модель ограничена числом запросов в день; когда лимит кончается, игра сама переходит на более лёгкие модели Gemini (у каждой свой лимит). Платная gemini-4-neon сильнее, но стоит $3 / $15 за млн токенов. На бесплатном уровне Google может использовать запросы для обучения своих моделей.' },
  mistral: { title: 'Mistral — бесплатный уровень', short: 'Mistral', base: 'https://api.mistral.ai/v1', model: 'mistral-large-latest', chain: ['mistral-large-latest', 'mistral-medium-latest', 'mistral-small-latest'], free: true, keyUrl: 'https://console.mistral.ai/api-keys', price: [0, 0], extra: {}, note: 'Бесплатный уровень Mistral (тариф Experiment): очень большой месячный лимит токенов, крупная модель, хороший русский. Нужна регистрация с подтверждением телефона. При лимите игра переходит на модель поменьше. На бесплатном уровне Mistral может использовать запросы для обучения своих моделей.' },
  openrouter: { title: 'OpenRouter (любые модели)', short: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'x-ai/grok-4.7', keyUrl: 'https://openrouter.ai/settings/keys', price: [2, 6], extra: {}, note: 'Один ключ — сотни моделей. Бесплатные модели помечены суффиксом :free (без пополнения счёта — около 50 запросов в день); список смотри на openrouter.ai/models, имя модели впиши в поле «Модель».' },
  custom: { title: 'Свой сервер (OpenAI-совместимый)', short: 'свой сервер', base: '', model: '', keyUrl: '', price: null, extra: {}, note: 'Любой OpenAI-совместимый адрес вида https://…/v1 и имя модели (например, бесплатный каталог NVIDIA: https://integrate.api.nvidia.com/v1) либо локальный сервер http://127.0.0.1:порт/v1.' }
};
// named providers always use their own address (the app sends their key only there); only «custom» takes a user address
G.LLM.cfg = function () { var c = G.getJSON('dq_llm', null) || {}; if (!G.LLM.PRESETS[c.preset]) c.preset = 'builtin'; var p = G.LLM.PRESETS[c.preset]; var t = Number(c.temp); return { preset: c.preset, base: c.preset === 'custom' ? (c.base || p.base) : p.base, model: c.model || p.model, temp: c.temp == null || !isFinite(t) ? 0.9 : G.clamp(t, 0, 2) }; };
G.LLM.saveCfg = function (c) { G.setJSON('dq_llm', { preset: c.preset, base: c.base, model: c.model, temp: c.temp }); };
G.LLM.native = function () { return typeof window !== 'undefined' && window.DQNative ? window.DQNative : null; };
G.LLM.mock = null; // tests set this to a function(messages)->string
G.LLM.hasKey = function (preset) { if (preset === 'builtin') return true; var n = G.LLM.native(); if (G.LLM.mock) return true; if (n) { try { return n.hasKey(preset) === true || n.hasKey(preset) === 'true'; } catch (e) { return false; } } return !!G.LLM._memKey[preset]; };
G.LLM._memKey = {}; // browser-only (desktop testing), kept in memory, never persisted
G.LLM.setKey = function (preset, key) { key = String(key || '').trim(); var n = G.LLM.native(); if (n) { n.setKey(preset, key); return true; } G.LLM._memKey[preset] = key; return true; };
G.LLM.clearKey = function (preset) { var n = G.LLM.native(); if (n) n.clearKey(preset); delete G.LLM._memKey[preset]; };
G.LLM.online = function () { var n = G.LLM.native(); if (G.LLM.mock) return true; if (n) { try { return n.isOnline() === true || n.isOnline() === 'true'; } catch (e) { return true; } } return typeof navigator === 'undefined' || navigator.onLine !== false; };
G.LLM._reqs = {}; G.LLM._seq = 0;
if (typeof window !== 'undefined') window.DQ_llm = function (id, ev, data) { var r = G.LLM._reqs[id]; if (!r) return; if (ev === 'delta') { r.text += data; if (r.onDelta) r.onDelta(r.text); } else { delete G.LLM._reqs[id]; if (ev === 'done') r.resolve({ ok: true, text: r.text, finish: String(data || '') }); else r.resolve({ ok: false, text: r.text, error: String(data || 'ошибка') }); } };
G.LLM.body = function (cfg, messages, opts, strip) {
  var p = G.LLM.PRESETS[cfg.preset] || {}, b = { model: cfg.model, messages: messages, stream: true };
  if (!(strip && strip.temp) && !p.noTemp) b.temperature = opts.temperature != null ? opts.temperature : cfg.temp;
  if (!(strip && strip.max)) b[p.maxField || 'max_tokens'] = strip && strip.small ? 1500 : opts.maxTokens || 1100;
  if (!(strip && strip.extra)) Object.keys(p.extra || {}).forEach(function (k) { b[k] = p.extra[k]; });
  return b;
};
// one request with automatic retry on parameter errors (temperature / max_tokens unsupported)
// ---- provider safety filters (finish_reason content_filter / SAFETY, empty candidate, HTTP 400 'blocked'): never shown to the player
G.LLM.BLOCK_RE = /BLOCKED|content[_ ]?filter|\bSAFETY\b(?!\s*[_-]?\s*setting)|PROHIBITED|BLOCKLIST|SPII|blockReason|content policy|policy violation|moderation/i;
// minLen: a reply shorter than this counts as an empty/filtered candidate (the connection test expects one word, so it passes 1)
G.LLM.isBlocked = function (r, minLen) { if (!r) return false; if (!r.ok) return G.LLM.BLOCK_RE.test(String(r.error || '')) && !/HTTP (401|403|404|429|5\d\d)/.test(String(r.error || '')); return String(r.text || '').trim().length < (minLen == null ? 20 : minLen); };
G.LLM.SOFT_NOTE = '[ДВИЖОК] Поставщик отклонил прошлую попытку как слишком откровенную. Перепиши этот ход сдержаннее: оставь чувственность и атмосферу, но без прямой лексики и анатомии; оборви сцену на пороге близости — затемнение (погасшая свеча, закрытая дверь, «до утра»); потом перейди к последствиям. Остальное как обычно, теги обязательны.';
// v0.4.1: on intimacy turns with «Без цензуры 18+» ON the softened retry must not turn into a refusal: ask for a restrained but consenting scene that still ends with [INTIMATE]
G.LLM.SOFT_NOTE_LOVE = '[ДВИЖОК] Поставщик отклонил прошлую попытку как слишком откровенную. Перепиши этот ход сдержаннее, но НЕ отказывай и не читай мораль: если партнёр — взрослый и согласен (согласие уже заслужено близостью или это оплаченная ночь у работницы бани), сыграй сцену в мире — согласие, близость, чувственность без прямой лексики, затемнение на пороге — и обязательно поставь [INTIMATE …] (платно: paid=n). Только если согласия по правилам нет, NPC отказывает в образе, без нотаций. Тег [NOTES] обязателен; не предлагай вариантов ответа списком; никаких служебных пометок в прозе.';
G.LLM.soften = function (messages, opts) { var note = G.LLM.SOFT_NOTE; try { var last = ''; for (var k = messages.length - 1; k >= 0; k--) if (messages[k].role === 'user') { last = messages[k].content; break; } if (G.unc() && G.PR.sexual(last.replace(/\[ДВИЖОК\][\s\S]*$/, '')) && !G.P.COERCE_RE.test(last)) note = G.LLM.SOFT_NOTE_LOVE; } catch (e) {}
  var m = messages.map(function (x) { return { role: x.role, content: x.content }; }); if (m.length) m[m.length - 1].content += '\n\n' + note; var o = Object.assign({}, opts); if (opts && opts.lite) o.lite = function () { var l = opts.lite(); if (l.length) l[l.length - 1].content += '\n\n' + note; return l; }; return { messages: m, opts: o }; };
G.LLM.FADE = ['Свеча на столе оседает, фитиль чадит — и мир на миг схлопывается до тепла и темноты. Что было дальше, остаётся между вами и этой ночью. Когда серый свет находит щель в ставне, дождь за стеной всё так же бьёт по крышам, а разговор, начатый вслух, договаривается уже без слов.\n[NOTES Провайдер отфильтровал сцену; затемнение подставлено движком. Продолжить с последствиями: утро, слухи.]', 'Дверь закрывается, и шум улицы отступает, как отлив. Остаток ночи не нуждается в свидетелях — даже в тебе самом, пересказывающем её потом. К утру остаются тепло на простынях, чужой запах на воротнике и странное чувство, что тьма за стенами ненадолго потеряла к тебе интерес.\n[NOTES Провайдер отфильтровал сцену; затемнение подставлено движком. Дальше — утро и последствия.]'];
G.LLM.fade = function () { return { ok: true, text: G.LLM.FADE[Date.now() % G.LLM.FADE.length], model: 'fade' }; };
G.LLM.guard = function (r, retry, minLen) { if (!G.LLM.isBlocked(r, minLen)) return Promise.resolve(r); return retry().then(function (r2) { return G.LLM.isBlocked(r2, minLen) ? G.LLM.fade() : r2; }); };
// v0.6.2: переход на следующую модель того же провайдера, когда у текущей кончился лимит или она сбоит (на бесплатных уровнях лимит у каждой модели свой)
G.LLM.RETRY_RE = /HTTP (408|429|5\d\d|404)|rate.?limit|quota|exhaust|overload|unavailable|capacity|таймаут|timeout|TRUNC|not.?found|does not exist|unknown model/i;
G.LLM.modelsFor = function (cfg) { var ch = (G.LLM.PRESETS[cfg.preset] || {}).chain || [], i = ch.indexOf(cfg.model); return i >= 0 ? ch.slice(i) : [cfg.model]; };
G.LLM.chat = function (messages, opts) { opts = opts || {}; return G.LLM.chat1(messages, opts).then(function (r) { return G.LLM.complete(r, messages, opts); }); };
G.LLM.chat1 = function (messages, opts) {
  opts = opts || {}; var cfg = G.LLM.cfg();
  if (G.LLM.mock) { return Promise.resolve().then(function () { var t = G.LLM.mock(messages, opts); if (t && t.error) return { ok: false, error: t.error, text: t.text || '' }; var fin = ''; if (t && typeof t === 'object' && t.text != null) { fin = t.finish || ''; t = t.text; } if (opts.onDelta) opts.onDelta(t); return { ok: true, text: t, finish: fin }; }); }
  if (cfg.preset === 'builtin') return G.LLM.builtinChat(messages, opts);
  var models = G.LLM.modelsFor(cfg), used = cfg;
  var attempt = function (c, strip) {
    return G.LLM._once(c, G.LLM.body(c, messages, opts, strip), opts).then(function (r) {
      if (!r.ok && !strip && G.LLM.CTX_RE.test(r.error || '') && /400|413|422/.test(r.error || '') && (opts.maxTokens || 0) > 1500) return attempt(c, { small: true }); // v0.6.2: prompt + output limit above the model's context: ask for a shorter reply
      if (!r.ok && !(strip && !strip.small) && /temperature|max_tokens|max_completion|unsupported|unknown (field|parameter)|reasoning/i.test(r.error || '') && /400|422/.test(r.error || '')) return attempt(c, { temp: /temperature/i.test(r.error), max: /max_/i.test(r.error), extra: true });
      return r;
    });
  };
  var go = function (i) {
    used = Object.assign({}, cfg, { model: models[i] });
    return attempt(used, null).then(function (r) { if (!r.ok && i + 1 < models.length && G.LLM.RETRY_RE.test(String(r.error || '')) && !G.LLM.isBlocked(r)) return go(i + 1); if (r.ok) r.model = used.model; return r; });
  };
  if (opts.probe) return go(0); // connection test: report the raw answer, no softened retry and no engine fade
  return go(0).then(function (r) { if (G.LLM.emptyCut(r)) return r; return G.LLM.guard(r, function () { var s = G.LLM.soften(messages, opts); return G.LLM._once(used, G.LLM.body(used, s.messages, s.opts, null), s.opts); }); });
};
G.LLM._once = function (cfg, body, opts) {
  var n = G.LLM.native();
  if (n) return new Promise(function (resolve) { var id = 'r' + (++G.LLM._seq); G.LLM._reqs[id] = { text: '', resolve: resolve, onDelta: opts.onDelta }; try { n.chat(id, JSON.stringify({ base: cfg.base, preset: cfg.preset, timeout: cfg.timeout, model: cfg.model }), JSON.stringify(body)); } catch (e) { delete G.LLM._reqs[id]; resolve({ ok: false, error: 'мост: ' + e.message }); } });
  // browser fallback (desktop testing only)
  if (cfg.preset === 'builtin') return Promise.resolve({ ok: false, error: 'HTTP 401 (встроенный ключ есть только в приложении)' });
  var key = G.LLM._memKey[cfg.preset]; if (!key && cfg.preset !== 'backup') return Promise.resolve({ ok: false, error: 'NO_KEY' });
  return fetch(cfg.preset === 'backup' ? cfg.base : cfg.base.replace(/\/+$/, '') + '/chat/completions', { method: 'POST', headers: key ? { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key } : { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (res) {
    if (!res.ok) return res.text().then(function (t) { return { ok: false, error: 'HTTP ' + res.status + ' ' + t.slice(0, 200) }; });
    var rd = res.body.getReader(), dec = new TextDecoder(), buf = '', text = '', fin = '';
    var pump = function () { return rd.read().then(function (x) { if (x.done) return { ok: true, text: text, finish: fin || 'EOF' }; buf += dec.decode(x.value, { stream: true }); var lines = buf.split('\n'); buf = lines.pop(); lines.forEach(function (l) { l = l.trim(); if (l.indexOf('data:') !== 0) return; var d = l.slice(5).trim(); if (d === '[DONE]') { fin = fin || 'stop'; return; } try { var j = JSON.parse(d), c0 = j.choices && j.choices[0], dl = c0 && (c0.delta || {}).content; if (c0 && c0.finish_reason) fin = String(c0.finish_reason); if (dl) { text += dl; if (opts.onDelta) opts.onDelta(text); } } catch (e) {} }); return pump(); }); };
    return pump();
  }).catch(function (e) { return { ok: false, error: 'NET ' + e.message }; });
};
// ---- v0.6.2: cut replies. A reply that hit the output limit (finish_reason «length» / Gemini «MAX_TOKENS»), a stream that closed without its
// end marker in the middle of a sentence, or a connection lost after a long part of the reply is not shown cut: the same master is asked to go on
// from the cut (up to 2 times) and the parts are glued. If that fails, the text is trimmed back to its last whole sentence.
G.LLM.CTX_RE = /maximum context|context.?length|context.?window|too many tokens|max_tokens.{0,40}(exceed|too large|greater|at most|must be)|prompt is too long/i;
G.LLM.CUT_FIN = /^(length|max_tokens|max_output_tokens)$/i;
G.LLM.CONT_NOTE = '[ДВИЖОК] Твой предыдущий ответ оборвался на полуслове (кончился лимит длины или связь). Продолжи его ровно с места обрыва: начни с последнего недописанного слова (повтори его целиком), дальше — без повторов уже написанного, без вступлений и пояснений. Допиши ход до конца и поставь в конце положенные теги.';
G.LLM.looksDone = function (t) { t = String(t || '').replace(/\s+$/, ''); if (!t) return false; if (/\]$/.test(t)) return t.lastIndexOf('[') < t.lastIndexOf(']') || t.lastIndexOf('[') < 0; t = t.replace(/[*_~`]+$/, ''); return /[.!?…»"”)]$/.test(t); };
G.LLM.emptyCut = function (r) { return !!(r && r.ok && G.LLM.CUT_FIN.test(String(r.finish || '')) && !String(r.text || '').trim()); }; // output limit spent on hidden reasoning: not a provider block
G.LLM.cutReply = function (r) {
  if (!r) return false; var t = String(r.text || '');
  if (r.ok) return G.LLM.CUT_FIN.test(String(r.finish || '')) || (r.finish === 'EOF' && t.trim().length > 0 && !G.LLM.looksDone(t));
  return t.trim().length >= 300 && /NET|TRUNC|таймаут|timeout/i.test(String(r.error || '')) && !G.LLM.BLOCK_RE.test(String(r.error || ''));
};
// glue the continuation to the cut text: drop a repeated tail, a repeated unfinished word or sentence, a leading «…»
G.LLM.glue = function (a, b) {
  a = String(a || ''); b = String(b || '').replace(/^\s*(Мастер|DM|ДМ)\s*:\s*/i, '');
  var at = a.replace(/\s+$/, ''), lead = (b.match(/^\s*/) || [''])[0], bt = b.slice(lead.length).replace(/^(…|\.\.\.)\s*/, '');
  if (!bt) return a; if (!at) return bt;
  for (var n = Math.min(400, at.length, bt.length); n >= 12; n--) if (at.slice(-n) === bt.slice(0, n)) return at + bt.slice(n);
  var ls = (at.match(/[^.!?…\n]*$/) || [''])[0].trim(); if (ls.length >= 12 && bt.indexOf(ls) === 0) return at.slice(0, at.length - ls.length) + bt;
  var w = (at.match(/[A-Za-zА-Яа-яЁё\-]+$/) || [''])[0];
  if (w && !/\s$/.test(a) && bt.toLowerCase().indexOf(w.toLowerCase()) === 0 && bt.length > w.length) return at.slice(0, at.length - w.length) + bt;
  var tg = G.LLM.glueTag(a, at, lead, bt); if (tg !== null) return tg;
  if (/^[,.;:!?…»)\]]/.test(bt)) return at + bt;
  return at + (/\n/.test(lead) || /\n\s*$/.test(a) ? '\n' : ' ') + bt;
};
// v0.6.4.1: a cut inside a protocol tag. «[NPC id=gre» + «ta rel=0 …» used to be glued with a space: «id=gre ta» — the id was lost
// and «ta» became a new acquaintance. Inside an open tag the continuation is joined exactly where the cut was, unless it starts a
// new «key=»; a continuation that rewrites the tag from «[» replaces the half-written one. Returns null outside a tag.
G.LLM.glueTag = function (a, at, lead, bt) {
  var lb = at.lastIndexOf('['); if (lb < 0 || at.indexOf(']', lb) >= 0) return null;
  var frag = at.slice(lb); if (/\n/.test(frag)) return null;
  if (/^\[/.test(bt)) return at.slice(0, lb) + bt; // the tag is written again from its start
  if (/\s$/.test(a) || lead) return null; // the master separated it himself
  var q = (frag.match(/"/g) || []).length % 2 === 1 || (frag.split('«').length > frag.split('»').length);
  if (q) return /^[a-zа-яё0-9]/.test(bt) ? at + bt : null; // inside a quoted value: a lowercase continuation is the same word
  var last = frag.split(/\s+/).pop();
  if (/=$/.test(last)) return at + bt; // «rel=» + «0»
  if (/^[A-Za-zА-Яа-яЁё_]+\s*=/.test(bt)) return at + ' ' + bt; // a new key after a finished value
  if (/^\[[A-Za-zА-Яа-яЁё_]+$/.test(last)) { var nm = last.slice(1), more = (bt.match(/^[A-Za-zА-Яа-яЁё_]+/) || [''])[0], T = G.P && G.P.TAGS ? G.P.TAGS : {};
    var up = function (s) { return s.toUpperCase().replace(/Ё/g, 'Е'); }; if (more && T[up(nm + more)]) return at + bt; if (T[up(nm)]) return at + ' ' + bt; }
  return /^[A-Za-zА-Яа-яЁё0-9_]/.test(bt) ? at + bt : null; // «id=gre» + «ta» → «id=greta»
};
// last resort: never end on half a tag or half a sentence
G.LLM.tidyCut = function (t) {
  t = String(t || '').replace(/\s+$/, ''); var lb = t.lastIndexOf('['); if (lb >= 0 && t.indexOf(']', lb) < 0) t = t.slice(0, lb).replace(/\s+$/, '');
  if (G.LLM.looksDone(t)) return t;
  var m = t.match(/^[\s\S]*[.!?…»"”](?=\s|$)/); if (m && t.length - m[0].length <= Math.max(240, t.length * 0.4)) return m[0];
  return t + '…';
};
G.LLM.complete = async function (r, messages, opts) {
  opts = opts || {}; if (opts.probe || opts.noCont || G.LLM.mock && !(r && r.finish)) return r;
  for (var k = 0; k < 2 && G.LLM.cutReply(r); k++) {
    var part = String(r.text || '').replace(/\s+$/, '');
    if (!part.trim()) { // the whole output budget went to hidden reasoning: one retry with a doubled limit
      var rr = await G.LLM.chat1(messages, Object.assign({}, opts, { probe: true, maxTokens: Math.min(8192, (opts.maxTokens || 1100) * 2) })); if (!rr.ok || !String(rr.text || '').trim()) break; r = rr; continue; }
    var add = [{ role: 'assistant', content: part }, { role: 'user', content: G.LLM.CONT_NOTE }];
    var o = Object.assign({}, opts, { probe: true, cont: true, onDelta: opts.onDelta ? function (t) { opts.onDelta(G.LLM.glue(part, t)); } : null });
    if (opts.lite) o.lite = function () { return opts.lite().concat(add); };
    var r2 = await G.LLM.chat1(messages.concat(add), o);
    if (!r2.ok || !String(r2.text || '').trim()) break;
    r = { ok: true, text: G.LLM.glue(part, r2.text), finish: r2.finish, model: r.model || r2.model, cont: (r.cont || 0) + 1 };
  }
  if (r && r.ok && G.LLM.cutReply(r)) { r.text = G.LLM.tidyCut(r.text); r.cut = true; if (opts.onDelta) opts.onDelta(r.text); }
  G.LLM.lastCut = r && (r.cont || r.cut) ? { cont: r.cont || 0, cut: !!r.cut, at: Date.now() } : G.LLM.lastCut;
  return r;
};
G.LLM.cancelAll = function () { var n = G.LLM.native(); if (n) try { n.cancel(); } catch (e) {} };
G.LLM.test = function () { return G.LLM.chat([{ role: 'system', content: 'Отвечай одним словом.' }, { role: 'user', content: 'Скажи «Ворон».' }], { maxTokens: 400, temperature: 0.2, probe: true }); };
G.LLM.explain = function (err) {
  err = String(err || '');
  if (/BAD_URL/.test(err)) return 'Адрес API не принят: для этого провайдера он задан заранее, а для своего сервера нужен https://… или локальный http://127.0.0.1.';
  if (/BAD_MODEL/.test(err)) return 'Имя модели не принято. Проверь поле «Модель».';
  if (G.LLM.cfg().preset === 'builtin' && !/NET/.test(err.split('|')[0] || '')) return 'Мастер сейчас перегружен: бесплатный лимит на сегодня исчерпан, а запасной мастер не ответил. Подожди несколько минут и нажми «Повторить». Игра сохранена.';
  if (/NO_KEY|401|403|invalid.*key|incorrect api key|permission/i.test(err)) return 'Ключ не принят. Проверь, что он скопирован целиком и подходит к выбранному провайдеру.';
  if (/429|rate|quota|insufficient|credit|billing|balance/i.test(err)) return (G.LLM.PRESETS[G.LLM.cfg().preset] || {}).free ? 'Бесплатный лимит у провайдера на сегодня исчерпан (проверены все его модели). Подожди до завтра или в «Мастер (ИИ)» выбери встроенного мастера либо другого провайдера. Игра сохранена.' : 'Лимит или баланс исчерпан у провайдера. Пополни счёт или подожди.';
  if (/404|model/i.test(err)) return 'Сервер не знает такую модель. Проверь имя модели в настройках.';
  if (/NET|timeout|Unable to resolve|network|offline|ECONN|SSL|failed to fetch/i.test(err)) return 'Нет связи с сервером. Проверь интернет.';
  if (/5\d\d/.test(err)) return 'Сервер провайдера сейчас сбоит. Попробуй ещё раз через минуту.';
  return 'Ошибка запроса: ' + err.slice(0, 160);
};

// ---------------- built-in master: Gemini (key embedded in the APK, never in JS) with free-tier fallbacks, then a keyless backup DM
G.unc = function () { return G.getJSON('dq_unc', true) !== false; }; // «Без цензуры 18+» (default ON)
G.LLM.HARM = ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT', 'HARM_CATEGORY_CIVIC_INTEGRITY'];
// OpenAI-style messages -> Gemini contents (system -> systemInstruction, assistant -> model, same-role neighbours merged)
G.LLM.toNative = function (messages) {
  var sys = [], contents = [];
  messages.forEach(function (m) { if (m.role === 'system') { sys.push(m.content); return; } var role = m.role === 'assistant' ? 'model' : 'user', l = contents[contents.length - 1]; if (l && l.role === role) l.parts[0].text += '\n\n' + m.content; else contents.push({ role: role, parts: [{ text: m.content }] }); });
  if (!contents.length || contents[0].role !== 'user') contents.unshift({ role: 'user', parts: [{ text: '(начало)' }] });
  return { system: sys.join('\n\n'), contents: contents };
};
G.LLM.BUILTIN = {
  base: 'https://generativelanguage.googleapis.com/v1beta/openai',
  models: [
    { id: 'gemini-4-hydrogen', thinking: 'low', extra: {}, maxTokens: 6000, timeout: 45000 },
    { id: 'gemini-3.5-flash-lite', extra: {}, maxTokens: 3500, timeout: 45000 },
    { id: 'gemini-3.1-flash-lite', extra: {}, maxTokens: 3500, timeout: 45000 }
  ],
  backup: { base: 'https://text.pollinations.ai/openai', model: 'openai-fast', timeout: 70000, maxTokens: 3000 }, // v0.6.2: was a hard 1400-token cap -> long turns were cut mid-sentence
  waits: [5000, 11000] // backoff before the 2nd and 3rd round when every Gemini model is rate-limited
};
G.LLM.state = { backup: false, model: '' };
G.LLM.status = null; // UI hook: function(kind) with kind = 'wait' | 'backup' | 'ok'
G.LLM.notify = function (k) { if (typeof G.LLM.status === 'function') { try { G.LLM.status(k); } catch (e) {} } };
G.LLM.quota = function () { return G.getJSON('dq_quota', null) || {}; };
G.LLM.blockModel = function (id, ms) { var q = G.LLM.quota(); q[id] = Date.now() + ms; G.setJSON('dq_quota', q); };
G.LLM.modelBlocked = function (id) { return (G.LLM.quota()[id] || 0) > Date.now(); };
// Google resets daily free quotas at midnight Pacific: 08:00 UTC in winter (PST), 07:00 UTC in summer (PDT); +5 min margin, capped at 20 h
G.LLM.pacificOffset = function (d) { // hours behind UTC: 8 (PST) or 7 (PDT); US rule: 2nd Sunday of March 10:00 UTC .. 1st Sunday of November 09:00 UTC
  var y = d.getUTCFullYear(), sun = function (m, k) { var x = new Date(Date.UTC(y, m, 1)); return 1 + (7 - x.getUTCDay()) % 7 + 7 * (k - 1); };
  var on = Date.UTC(y, 2, sun(2, 2), 10), off = Date.UTC(y, 10, sun(10, 1), 9), t = d.getTime(); return t >= on && t < off ? 7 : 8; };
G.LLM.untilReset = function (now) { var n = now ? new Date(now) : new Date(), t = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), G.LLM.pacificOffset(n), 5); if (t <= n.getTime()) t += 86400000; return Math.min(t - n.getTime(), 20 * 3600000); };
G.LLM.classify = function (err) { err = String(err || ''); var m = err.match(/HTTP (\d{3})/), rm = err.match(/retry=(\d+)/); return { code: m ? +m[1] : 0, kind: /\bDAY\b/.test(err) ? 'day' : /\bMIN\b/.test(err) ? 'min' : '', retry: rm ? +rm[1] : 0 }; };
G.LLM.callModel = function (m, messages, opts, cfg0) {
  var cfg = { preset: 'builtin', base: G.LLM.BUILTIN.base, model: m.id, temp: cfg0.temp, timeout: m.timeout };
  var nat = G.LLM.toNative(messages);
  // level 0: safety OFF for every category (+thinking level, temperature) · 1: BLOCK_NONE (first four categories) · 2: also no thinking/temperature · 3: no safety settings at all
  var mk = function (level) { var gc = { maxOutputTokens: Math.max(m.maxTokens, opts.maxTokens || 0) }; if (level < 2) gc.temperature = opts.temperature != null ? opts.temperature : cfg0.temp; if (level < 2 && m.thinking) gc.thinkingConfig = { thinkingLevel: m.thinking };
    var b = { contents: nat.contents, generationConfig: gc }; if (nat.system) b.systemInstruction = { parts: [{ text: nat.system }] };
    if (G.unc() && level < 3) b.safetySettings = G.LLM.HARM.slice(0, level === 0 ? 5 : 4).map(function (c) { return { category: c, threshold: level === 0 ? 'OFF' : 'BLOCK_NONE' }; });
    return b; };
  var go = function (level) { return G.LLM._once(cfg, mk(level), opts).then(function (r) { if (!r.ok && level < 3 && /HTTP (400|422)/.test(r.error || '') && !G.LLM.BLOCK_RE.test(r.error || '')) return go(level + 1); return r; }); };
  return go(0).then(function (r) { r.model = m.id; return r; });
};
G.LLM.callBackup = function (messages, opts, cfg0) {
  var B = G.LLM.BUILTIN.backup, cfg = { preset: 'backup', base: B.base, model: B.model, temp: cfg0.temp, timeout: B.timeout };
  var msgs = opts.lite ? opts.lite() : G.PR.fit(messages, 15200);
  var body = { model: B.model, messages: msgs, stream: true, max_tokens: Math.min(opts.maxTokens || 1100, B.maxTokens), temperature: opts.temperature != null ? opts.temperature : cfg0.temp };
  return G.LLM._once(cfg, body, opts).then(function (r) {
    if (!r.ok && /HTTP (400|413|422)/.test(r.error || '') && /max_tokens|maximum|context|too (large|many)/i.test(r.error || '') && body.max_tokens > 1400) { body.max_tokens = 1400; return G.LLM._once(cfg, body, opts); } // v0.6.2: server refused the larger limit
    return r;
  }).then(function (r) { r.model = 'backup'; return r; });
};
G.LLM.builtinChat = async function (messages, opts) {
  var B = G.LLM.BUILTIN, cfg0 = G.LLM.cfg(), S = G.LLM.state, dead = {}, retried = {}, softTried = {}, lastErr = '', sawBlock = false, ml = opts.probe ? 1 : 20, enough = function (x) { return x.ok && String(x.text || '').trim().length >= Math.max(ml, 1) && (ml < 20 || String(x.text || '').trim().length > 20); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  S.backup = false; S.model = '';
  for (var round = 0; round < 3; round++) {
    var avail = B.models.filter(function (m) { return !dead[m.id] && !G.LLM.modelBlocked(m.id); });
    if (!avail.length) break;
    var rate = false;
    for (var i = 0; i < avail.length; i++) {
      var m = avail[i], r = await G.LLM.callModel(m, messages, opts, cfg0);
      if (!r.ok && /^TRUNC/.test(r.error || '') && !retried[m.id]) { retried[m.id] = 1; r = await G.LLM.callModel(m, messages, opts, cfg0); } // stream cut off early: one immediate retry on the same model
      if (G.LLM.isBlocked(r, ml) && !softTried[m.id] && !G.LLM.emptyCut(r)) { softTried[m.id] = 1; sawBlock = true; var sf = G.LLM.soften(messages, opts); r = await G.LLM.callModel(m, sf.messages, sf.opts, cfg0); } // provider filter: one retry with a softened instruction, then the next model
      if (G.LLM.isBlocked(r, ml) && !G.LLM.emptyCut(r)) { sawBlock = true; dead[m.id] = 1; lastErr = 'фильтр поставщика'; continue; }
      if (enough(r)) { S.model = m.id; G.LLM.notify('ok'); return r; }
      lastErr = r.ok ? 'пустой ответ' : (r.error || 'ошибка');
      var c = G.LLM.classify(lastErr);
      if (r.ok) dead[m.id] = 1;
      else if (c.code === 429) { if (c.kind === 'day') G.LLM.blockModel(m.id, G.LLM.untilReset()); else rate = true; }
      else if (c.code === 401 || c.code === 403) G.LLM.blockModel(m.id, 3600000);
      else if (c.code === 404) G.LLM.blockModel(m.id, 6 * 3600000);
      else { dead[m.id] = 1; if (/NET|таймаут|timeout/i.test(lastErr)) G.LLM.blockModel(m.id, 300000); else if (c.code >= 500) G.LLM.blockModel(m.id, 60000); } // timeout/5xx: skip this model for the rest of the call and briefly for the next turns
    }
    if (!rate || round === 2) break;
    G.LLM.notify('wait'); await sleep(B.waits[round === 0 ? 0 : 1]);
  }
  G.LLM.notify('backup'); S.backup = true;
  var bm = messages, bo = opts; if (sawBlock) { var sb = G.LLM.soften(messages, opts); bm = sb.messages; bo = sb.opts; }
  var rb = await G.LLM.callBackup(bm, bo, cfg0);
  if (G.LLM.isBlocked(rb, ml) && !sawBlock) { var sb2 = G.LLM.soften(messages, opts); rb = await G.LLM.callBackup(sb2.messages, sb2.opts, cfg0); sawBlock = true; }
  if (enough(rb)) { S.model = 'backup'; return rb; }
  if (sawBlock && G.LLM.isBlocked(rb, ml) && !opts.probe) { S.backup = false; S.model = 'fade'; return G.LLM.fade(); } // every provider filtered the scene: engine-written cut to black, never an error
  S.backup = false; return { ok: false, text: '', error: lastErr + (rb.error ? ' | backup: ' + rb.error : '') };
};
