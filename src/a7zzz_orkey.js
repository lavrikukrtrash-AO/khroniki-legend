// a7zzz_orkey: v0.6.3.1 explicit scenes with the player's own OpenRouter key.
// The explicit-scene models (G.LLM.EXPLICIT) are reached through the native preset "orbuiltin". Its key is the player's own OpenRouter key from
// the settings if one is saved, else the key built into the APK (MainActivity.orKey). A build without a built-in key and a player without their
// own key used to fail all five models in turn and fall back to the fade silently; now the chain is skipped and the player is told why.
(function () {
G.LLM.OR_KEY_RE = /^sk-or-[A-Za-z0-9_\-]{16,}$/; // OpenRouter keys look like sk-or-v1-…; anything else is not sent to openrouter.ai
// 'own' (the player's key is saved), 'builtin' (the APK carries one), 'none'
G.LLM.orKeyState = function () {
  if (G.LLM.mock || G.LLM.mockExplicit) return 'builtin';
  if (!G.LLM.native()) return G.LLM._memKey.openrouter ? 'own' : 'none';
  if (G.LLM.hasKey('openrouter')) return 'own';
  return G.LLM.hasKey('orbuiltin') ? 'builtin' : 'none';
};
G.LLM.orNoKey = false;
var _explicit = G.LLM.explicit;
G.LLM.explicit = function (messages, deadline) {
  if (!G.LLM.mockExplicit && G.LLM.native() && G.LLM.orKeyState() === 'none') { G.LLM.orNoKey = true; return Promise.resolve({ ok: false, why: 'NO_KEY: нет ключа OpenRouter' }); }
  return Promise.resolve(_explicit.apply(this, arguments)).then(function (r) { if (r && !r.ok && /NO_KEY/.test(r.why || '')) G.LLM.orNoKey = true; return r; });
};
// one short request down the model list: is the key accepted, and which model answers (a paid one, or the free one when the balance is empty)
G.LLM.explicitProbe = async function () {
  if (G.LLM.orKeyState() === 'none') return { ok: false, error: 'NO_KEY' };
  var M = G.LLM.EXPLICIT.models, first = '';
  for (var i = 0; i < M.length; i++) {
    var r = await G.LLM.explicitOnce(M[i], [{ role: 'user', content: 'Ответь одним словом по-русски: готов.' }]);
    if (r.ok && String(r.text || '').trim()) return { ok: true, model: M[i], free: /:free$/.test(M[i]), tried: i };
    var err = String(r.error || 'нет ответа'); if (!first) first = err;
    if (/NO_KEY|401|403|invalid.*key|unauthori/i.test(err)) return { ok: false, error: err };
  }
  return { ok: false, error: first || 'нет ответа' };
};
G.LLM.OR_HINT = 'Подробная сцена не написана: для неё нужен ключ OpenRouter. Добавь его: «Настройки» → «Мастер (ИИ)» → «Подробные сцены 18+». Основной мастер при этом не меняется.';
G.LLM.orHint = function (st) {
  if (!G.LLM.orNoKey) return; G.LLM.orNoKey = false; if (!st || !Array.isArray(st.log)) return;
  if (G.UI && G.UI.toast) G.UI.toast(G.LLM.OR_HINT, 7000);
  if (st.orHintTurn !== st.turn) { st.orHintTurn = st.turn; st.log.push({ t: 'sys', s: '❦ ' + G.LLM.OR_HINT }); }
};
})();
