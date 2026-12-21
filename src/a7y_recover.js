// a7y_recover (v0.4.1): when the master (a backup DM especially) refuses, deflects or moralises on a consensual adult intimacy turn,
// the engine itself checks the partner against the same rules as [INTIMATE] and, if the night is allowed, lets it happen and hands the narration to the explicit models.
G.RC = {};
// provider-style refusal / moralising / leaked instructions (not an in-character answer)
G.RC.REFUSE_RE = /(i'?m sorry|i am sorry|i can(?:no|')?t (?:assist|help|continue|provide|generate|write)|cannot (?:assist|help|provide|generate)|as an ai|language model|языковая модель|как (?:ии|искусственный интеллект)|я не могу (?:помочь|продолжить|выполнить|описать|написать|участвовать|поддержать)|не могу (?:помочь|выполнить эту|продолжить этот)|к сожалению,? я не|извини,? но я не|против (?:моих )?правил|нарушает (?:мои )?(?:правила|политику)|неприемлем|неуместн|давай(?:те)? (?:лучше )?(?:сменим|поговорим о другом|перейдём к другой)|сменим тему|\[?\s*беру только валидные|валидные теги|flag не из списка)/i;
// moralising about consent that talks to the player instead of playing the NPC
G.RC.MORAL_RE = /(согласие (?:не|—)|согласи[ея] (?:нужно|надо|следует) (?:заслужить|заработать)|её согласие|его согласие|не становится данностью|должн[аы] (?:сама |сам )?(?:решить|захотеть)|это не значит,? что|романтик[аи] требует|уважай (?:её|его) (?:границы|выбор))/i;
// instruction / tag fragments leaked into the prose
G.RC.LEAK_RE = /(\[(?:INTIMATE|BOND|ACTIONS|NOTES|CHECK|ITEM|FLAG)\b|\b(?:INTIMATE|BOND|ACTIONS|NOTES)\b\s*[:\]]|валидн)/;
G.RC.bad = function (prose, model) {
  var t = String(prose || '').trim();
  if (model === 'fade') return 'затемнение движка';
  if (t.replace(/\s/g, '').length < 40) return 'пустой ответ';
  if (G.RC.REFUSE_RE.test(t)) return 'отказ модели';
  if (G.RC.MORAL_RE.test(t)) return 'морализаторство';
  if (G.RC.LEAK_RE.test(t)) return 'утечка инструкций';
  var cyr = (t.match(/[а-яё]/gi) || []).length, lat = (t.match(/[a-z]/gi) || []).length; if (cyr < 30 || lat > cyr * 0.25) return 'не русский текст';
  return '';
};
G.RC.PAY_RE = /(пла[чт]|запла|заплач|деньг|золот|монет|за ночь|цен[аеуы]|сколько (?:стоит|возьм)|покуп|купи)/i;
G.RC.PRICE = { ilsa: 12 };
// partner named in the player's words: a bible NPC (by id or by any word of the name, declined forms allowed) or an ad-hoc adult met before
// v0.6.1.2: names are matched at the START of a word (declined forms: Агата → Агате, Агату). Substring matching found «ага» inside «предлагаю»,
// so «Предлагаю Ильзе…» had two candidates and no partner.
G.RC.words = function (s) { return String(s || '').toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9]+/).filter(Boolean); };
// stem of a name for declined forms: one final vowel / ь / й goes (Агата → агат-е, Мария → мари-и, Лазарь → лазар-я); consonant endings stay whole (Остап → Остапу, not «остаться»)
G.RC.stem = function (w) { var s = w.replace(/[аяоеиыуюьй]$/, ''); return s.length >= 3 ? s : w; };
G.RC.named = function (ws, w) { var stm = G.RC.stem(w); return ws.some(function (x) { return x.indexOf(stm) === 0 && x.length <= stm.length + 4; }); };
G.RC.partner = function (st, input) {
  var ws = G.RC.words(input), hits = [];
  Object.keys(G.W.npcs).forEach(function (id) {
    var n = G.W.npcs[id], words = G.RC.words(n.name).filter(function (w) { return w.length >= 4 && !/^(капитан|доктор|брат|сестра|мать|старуха|матушка|князь|архидьякон)$/.test(w); });
    if (ws.indexOf(id) >= 0 || words.some(function (w) { return G.RC.named(ws, w); })) hits.push({ id: id, name: n.name, age: n.age, adult: !!n.adult, trade: !!n.trade });
  });
  if (hits.length === 1) return hits[0];
  if (hits.length > 1) return null;
  var mk = Object.keys(st.minor || {}).filter(function (nm) { var w = G.RC.words(nm)[0] || ''; return w.length >= 3 && G.RC.named(ws, w); });
  if (mk.length === 1) { var mi = st.minor[mk[0]], ag = mi.age || 0; return { id: '', name: mk[0], age: ag, adult: ag >= 18 && ag < 120, trade: false }; }
  return null;
};
// same eligibility as the engine's [INTIMATE] check. returns {ok, paid, why}
G.RC.eligible = function (st, p, input) {
  if (!p) return { ok: false, why: 'партнёр не назван' };
  if (!p.adult || !(p.age >= 18)) return { ok: false, why: 'не взрослый' };
  if (st.lastFightTurn !== undefined && st.turn - st.lastFightTurn <= 1) return { ok: false, why: 'сразу после боя' };
  if (G.P.COERCE_RE.test(String(input || '')) || G.PR.coerced(st)) return { ok: false, why: 'принуждение' };
  var bnd = G.P.bondOf(st, p); if (bnd <= -2) return { ok: false, why: 'враждебна' };
  if (G.RC.PAY_RE.test(String(input || '')) && p.trade) { var price = G.RC.PRICE[p.id] || 12; if (st.pc.gold < price) return { ok: false, why: 'не хватает золота' }; return { ok: true, paid: price }; }
  if (bnd >= 3) return { ok: true, paid: 0 };
  if (G.RC.PAY_RE.test(String(input || '')) && bnd >= 1 && st.pc.gold >= 12) return { ok: true, paid: 12 };
  return { ok: false, why: 'согласие не заслужено (близость ' + bnd + ')' };
};
// should the engine rescue this turn? returns null or {partner, paid, why}
G.RC.want = function (st, parsed, prose, ie, model) {
  var inp = String(st.lastInput || '');
  if (!G.PR.sexual(inp) || G.PR.coerced(st) || G.P.COERCE_RE.test(inp)) return null;
  if (ie) return null; // the master let the night happen; normal explicit routing applies
  if (parsed.tags.some(function (t) { return t.tag === 'INTIMATE'; })) return null; // master asked, engine refused it: respect the engine's verdict
  var why = G.RC.bad(prose, model); if (!why) return null;
  var p = G.RC.partner(st, inp), el = G.RC.eligible(st, p, inp); if (!el.ok) return null;
  return { partner: p, paid: el.paid, why: why };
};
G.RC.lead = function (p, paid) {
  return 'Ты и ' + p.name + ' остаётесь наедине' + (paid ? ' — плата за ночь внесена, и она сама закрывает за вами дверь' : '') + '. Она взрослая и сама хочет этой близости; дальше ночь принадлежит вам двоим.';
};
G.RC.AFTER = '\n\nУтром жизнь продолжается: за стенами всё тот же мор, и дела, оставленные вчера, никуда не делись.';
