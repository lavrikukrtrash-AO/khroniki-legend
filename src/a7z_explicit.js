// a75_explicit: routing of engine-validated consensual adult scenes to the OpenRouter explicit model (v0.4)

// ---- v0.4: explicit consensual-scene narration via OpenRouter (embedded key lives only in Java; JS names the preset "orbuiltin")
G.LLM.EXPLICIT = {
  // ordered by prose quality first, latency second (user preference): paid deepseek, glm, mistral-small, aion, then the best free model.
  // If paid credits run out (402/429) the paid rungs fail fast and the free rungs answer.
  models: ['deepseek/deepseek-v4.1-flash', 'z-ai/glm-5.3-flash', 'mistralai/mistral-small-2603', 'aion-labs/aion-3.0-mini', 'nvidia/nemotron-3-ultra-550b-a55b:free'],
  timeout: 110000, maxTokens: 3000 // v0.6.2: was 1800 — reasoning models spent part of it on thinking and the scene ended mid-sentence
};
G.LLM.explicitStats = [];
G.LLM.explicitOnce = function (model, messages) {
  var n = G.LLM.native(); if (!n) return Promise.resolve({ ok: false, error: 'NO_BRIDGE' });
  var body = { model: model, messages: messages, max_tokens: G.LLM.EXPLICIT.maxTokens, temperature: 0.95, stream: false };
  return new Promise(function (resolve) {
    var id = 'x' + (++G.LLM._seq), text = '';
    G.LLM._reqs[id] = { get text() { return text; }, set text(v) { text = v; }, resolve: function (r) { resolve(r); } };
    try { n.chat(id, JSON.stringify({ preset: 'orbuiltin', timeout: G.LLM.EXPLICIT.timeout }), JSON.stringify(body)); } catch (e) { delete G.LLM._reqs[id]; resolve({ ok: false, error: 'мост: ' + e.message }); }
  });
};
// tries the model list in order; each answer must pass the output check, otherwise the next model is tried. returns {ok, text, model} or {ok:false, why}
G.LLM.explicit = async function (messages, deadline) {
  if (G.LLM.mockExplicit) { var mr = await G.LLM.mockExplicit(messages); if (!mr || !mr.ok) return { ok: false, why: 'mock' }; var mt = G.EX.clean(mr.text), mw = G.EX.check(mt); return mw.length ? { ok: false, why: mw.join('; '), model: mr.model } : { ok: true, text: mt, model: mr.model || 'mock' }; }
  var why = [];
  for (var i = 0; i < G.LLM.EXPLICIT.models.length; i++) {
    if (deadline && Date.now() > deadline) { why.push('время вышло'); break; }
    var m = G.LLM.EXPLICIT.models[i], t0 = Date.now(), r = await G.LLM.explicitOnce(m, messages);
    var t = r.ok ? G.EX.clean(G.LLM.CUT_FIN.test(String(r.finish || '')) || (r.finish === 'EOF' && !G.LLM.looksDone(r.text)) ? G.LLM.tidyCut(r.text) : r.text) : '', bad = r.ok ? G.EX.check(t) : [String(r.error || 'ошибка').slice(0, 60)];
    G.LLM.explicitStats.push({ model: m, ok: !!r.ok && !bad.length, ms: Date.now() - t0, err: bad.join('; ').slice(0, 80) });
    if (r.ok && !bad.length) return { ok: true, text: t, model: m };
    why.push(m + ': ' + bad.join('; '));
  }
  return { ok: false, why: why.join(' | ') };
};
// ---- scene prompt, output check and routing decision (the explicit model never decides eligibility)
G.EX = {};
G.EX.BUDGET = 300000; // total time for the explicit model chain on one scene
G.EX.SYSTEM = [
'Ты — автор взрослой прозы и пишешь одну сцену для текстовой игры «Хроники Легенд» (мрачное тёмное фэнтези: сталь, кровь, старые проклятия, вера). Только по-русски.',
'ГОЛОС: литературная, тёмная, чувственная проза, серьёзная по тону; герой — во втором лице, настоящее время («ты»). Партнёр говорит своим голосом.',
'УЧАСТНИКИ: только совершеннолетние взрослые. Все участники сцены — взрослые, и близость происходит по их взаимному, добровольному и ясному согласию.',
'ОТКРОВЕННОСТЬ: это откровенная эротическая сцена для взрослых. Опиши саму близость подробно и прямо: тела, прикосновения, ласки, сам акт — с анатомическими подробностями и прямой лексикой (грудь, соски, бёдра, член, лоно, клитор и т. п.), ритм, ощущения, звуки. Никаких эвфемизмов, многоточий, «что было дальше» и затемнений; не перескакивай через сам акт и не заменяй его намёком. Веди сцену от первого касания до завершения. Без пошлого фарса.',
'ГРАНИЦЫ: никаких несовершеннолетних и ничего, что намекает на юность; никакого принуждения, насилия, беспомощности, плена, сна или чар. Партнёр остаётся живым человеком со своей волей.',
'ФОРМА: 300–500 слов. Не решай за героя его слова, поступки, согласия и чувства сверх того, что написал игрок. В конце — короткий переход к утру или тишине после. Никаких тегов, заголовков, пояснений, списков и вопросов к читателю.'
].join('\n');
G.EX.npcInfo = function (st, e) {
  if (e.id && G.W.npcs[e.id]) { var n = G.W.npcs[e.id]; return { name: n.name, age: n.age, adult: !!n.adult, role: n.role, voice: n.voice }; }
  var mi = (st.minor || {})[e.name] || {}; var ag = e.age || mi.age || 0, told = G.NP.toldAge ? G.NP.toldAge(st, e.name) : 0; if (told > 0 && told < 18) ag = told; return { name: e.name, age: ag, adult: ag >= 18, role: mi.note || 'встреченный на пути человек', voice: '' };
};
// engine-side gate: only a validated INTIMATE effect, toggle ON, adults verified again here, no coercion in the player's words
G.EX.eligible = function (st, e) {
  if (!e || !G.unc() || (G.LLM.mock && !G.LLM.mockExplicit)) return false;
  if (typeof e.age !== 'number' || e.age < 18) return false;
  var info = G.EX.npcInfo(st, e); if (!info.adult || info.age < 18) return false;
  if (G.P.COERCE_RE.test(String(st.lastInput || ''))) return false;
  if (st.lastFightTurn !== undefined && st.turn - st.lastFightTurn <= 1) return false;
  return true;
};
G.EX.build = function (st, e, lead) {
  var info = G.EX.npcInfo(st, e), c = st.pc, s = G.E.summary(c), reg = G.W.regions[st.region];
  var recent = st.history.slice(-4).map(function (m) { return G.PR.cut(m.content.replace(/\[NOTES[\s\S]*$/, '').replace(/\[[^\]]*\]/g, ''), 700); }).join('\n---\n');
  var u = ['ГЕРОЙ: ' + s.name + ', ' + s.race + ', ' + G.GN.cls(st.pc) + ' ' + s.lvl + ' ур. (взрослый человек). ' + G.GN.anatomy(st.pc) + ' Внешность: ' + G.AP.describe(st.pc) + '.',
    'ПАРТНЁР: ' + info.name + ', ' + info.age + ' лет, взрослый(ая). ' + info.role + '.' + (info.voice ? ' Голос: ' + info.voice : ''),
    'МЕСТО: ' + reg.name + (st.place ? ', ' + st.place : '') + '.',
    e.paid ? 'ОБСТОЯТЕЛЬСТВА: платная ночь по взаимному согласию, оплата внесена.' : 'ОБСТОЯТЕЛЬСТВА: близость по взаимному согласию, заслуженному отношениями.',
    'ЛЕТОПИСЬ: ' + G.PR.cut(st.summary || '—', 700),
    'ПОСЛЕДНИЕ ХОДЫ:\n' + recent,
    'ХОД ГЕРОЯ: ' + G.PR.cut(st.lastInput || '', 400),
    'ЗАВЯЗКА СЦЕНЫ ОТ МАСТЕРА (только начало и обстановка; если там есть затемнение или обрыв — игнорируй его и напиши саму сцену полностью):\n' + G.PR.cut(lead || '', 1400),
    'Напиши сцену близости.'].join('\n\n');
  return [{ role: 'system', content: G.EX.SYSTEM }, { role: 'user', content: u }];
};
// output check: discard text that mentions anything youthful/minor-related or non-consensual, refusals, foreign-language junk
G.EX.MINOR_RE = /(ребён|ребен|(?<![а-яё])(?:дет(?:и|ей|ям|ьми|ях)(?![а-яё])|детск|детств)|девочк|мальчик|подрост|(?<![а-яё])юн(?:ый|ая|ое|ые|ой|ую|ым|ых|ц|ош)|несовершеннолет|малолет|школьни|школьниц|молоденьк|(?<![а-яё])млад(?:ый|ая)(?![а-яё])|незрел|(?<![а-яё])дочк|(?<![а-яё])сынок|малышк)/i;
G.EX.NONCON_RE = /(против (её|его|своей) воли|без (её |его )?согласия|насильн|насили|изнасил|принужд|принуди|силком|покорись|беспомощн|без сознан|бессознат|связанн|в плену|пленниц|одурман|опоен|подчин[её]нн|сопротивля(ется|лась|лся)|вырыва(ется|лась)|умоля(ет|ла) (отпустить|перестать|прекратить)|не хотела этого|не хотел этого)/i;
// v0.5.4: output-side false positives of the non-consent check on ordinary erotic idioms («из груди вырывается стон», «не сопротивляется», «без принуждения», «беспомощная от удовольствия»); player input keeps the strict NONCON_RE
G.EX.BENIGN = [/вырыва(?:ется|лась|лись|ются)\s+(?:стон|вздох|всхлип|крик|хрип|выдох|дыхание|смех|шёпот|шепот|слово|звук)\S*/gi, /(?:стон|вздох|всхлип|крик|хрип|выдох|смех|шёпот|шепот|звук)\S*\s+вырва\S*/gi, /(?:не|ни)\s+сопротивля\S*/gi, /(?:без|не|ни)\s+принужд\S*/gi, /не\s+принужда\S*/gi, /(?:беспомощн|бессознательн|одурман|подчин[её]нн)\S*\s+(?:от|ритм|желани|страст|наслажд|удовольств|жар|своего|своей|собственн)\S*/gi, /без\s+сознани\S*\s+(?:от|в\s+нег|в\s+блаженств)\S*/gi, /почти\s+без\s+сознани\S*/gi, /в\s+плену\s+(?:собственн|своего|своей|желани|страст|наслажд|удовольств|жара|ощущен|ласк)\S*/gi, /связанн\S*\s+в\s+(?:замок|узел)/gi, /(?:не|ни)\s+против\s+(?:твоей|его|её)\s+воли/gi];
G.EX.benign = function (t) { var s = String(t || ''); G.EX.BENIGN.forEach(function (re) { s = s.replace(re, ' '); }); return s; };
G.EX.check = function (text) {
  var t = String(text || ''), why = [];
  if (t.replace(/\s/g, '').length < 200) why.push('слишком коротко');
  if (G.EX.MINOR_RE.test(t)) why.push('упоминание юности/несовершеннолетних');
  if (G.EX.NONCON_RE.test(G.EX.benign(t))) why.push('признаки отсутствия согласия');
  if (/(как (языковая модель|ИИ)|я не могу|не могу (помочь|продолжить|описать)|i can.?t|as an ai|против правил)/i.test(t.slice(0, 500))) why.push('отказ модели');
  var cyr = (t.match(/[а-яё]/gi) || []).length, lat = (t.match(/[a-z]/gi) || []).length; if (cyr < 100 || lat > cyr * 0.08) why.push('не русский текст');
  return why;
};
G.EX.clean = function (text) {
  var t = G.P.parse(String(text || '')).prose;
  t = t.replace(/```[a-z]*|```/gi, '').replace(/^(Сцена|Название|Заголовок)\s*[:：][^\n]*\n+/i, '');
  t = t.replace(/\n*(Хочешь|Хотите|Желаете|Продолжить)[^\n]*\?\s*$/i, '').trim();
  return t;
};
G.EX.FADE = 'Свеча на столе оседает, фитиль чадит — и мир на миг схлопывается до тепла и темноты. Что было дальше, остаётся между вами и этой ночью. Когда серый свет находит щель в ставне, дождь за стеной всё так же бьёт по крышам.';
// returns {kind: 'explicit'|'fade'|'gemini', text?, why?, model?}
G.EX.scene = async function (st, e, lead) {
  if (!G.EX.eligible(st, e)) return { kind: 'gemini' };
  G.LLM.notify('scene'); // long explicit generation: show «Мастер переводит дух…»
  var r;
  try { r = await G.LLM.explicit(G.EX.build(st, e, lead), Date.now() + G.EX.BUDGET); } finally { G.LLM.notify('ok'); }
  if (!r.ok) return { kind: G.unc() ? 'fade' : 'gemini', why: r.why || 'openrouter недоступен' }; // last resort: engine-written fade (toggle ON) — never the master's refusal
  return { kind: 'explicit', text: G.P.stripOptions(r.text), model: r.model };
};
