// Node stand-in for the Android DQNative bridge, so the REAL transport path of the game (builtin preset: embedded key -> Gemini model chain ->
// keyless backup) can be exercised from tests. The key comes ONLY from the GEMINI_API_KEY env var, is only sent as an Authorization header to the
// Gemini endpoint and is never printed or stored. Mirrors MainActivity.Bridge (endpoint fixed natively, 429 classification, error scrubbing).
const GEMINI_NATIVE = 'https://generativelanguage.googleapis.com/v1beta', GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/openai', BACKUP_URL = 'https://text.pollinations.ai/openai';
global.window = global.window || {};
const stats = []; // {model, status, ms, usage} — no secrets
exports.stats = stats;
exports.install = function () {
  const key = (process.env.GEMINI_API_KEY || '').trim(), orkey = (process.env.OPENROUTER_API_KEY || '').trim();
  const scrub = (s) => { s = String(s || ''); if (key.length > 3) s = s.split(key).join('***'); if (orkey.length > 3) s = s.split(orkey).join('***'); return s.replace(/AIza[A-Za-z0-9_\-]{20,}/g, '***').slice(0, 300); };
  const emit = (id, ev, data) => window.DQ_llm(id, ev, data);
  window.DQNative = {
    hasKey: (p) => p === 'builtin' ? key.length > 0 : p === 'orbuiltin' ? orkey.length > 0 : p === 'backup',
    setKey() {}, clearKey() {}, cancel() {}, isOnline: () => true,
    chat(id, cfgJson, bodyJson) {
      (async () => {
        const cfg = JSON.parse(cfgJson), body = JSON.parse(bodyJson), t0 = Date.now(); if (cfg.preset !== 'builtin') body.stream = true;
        let url, headers = { 'Content-Type': 'application/json' };
        if (cfg.preset === 'builtin') { if (!key) return emit(id, 'error', 'NO_KEY'); if (!/^[a-z0-9][a-z0-9.\-]{2,59}$/.test(cfg.model || '')) return emit(id, 'error', 'BAD_MODEL'); url = GEMINI_NATIVE + '/models/' + cfg.model + ':streamGenerateContent?alt=sse'; headers['x-goog-api-key'] = key; }
        else if (cfg.preset === 'orbuiltin') { if (!orkey) return emit(id, 'error', 'NO_KEY'); url = 'https://openrouter.ai/api/v1/chat/completions'; headers.Authorization = 'Bearer ' + orkey; }
        else if (cfg.preset === 'backup') url = BACKUP_URL;
        else return emit(id, 'error', 'NO_KEY');
        const timeout = Math.max(10000, Math.min(120000, cfg.timeout || 90000));
        const rec = { model: cfg.model || body.model, status: 0, ms: 0, chars: body.messages ? body.messages.reduce((a, m) => a + m.content.length, 0) : JSON.stringify(body.contents).length + JSON.stringify(body.systemInstruction || '').length, safety: body.safetySettings ? body.safetySettings[0].threshold + 'x' + body.safetySettings.length : 'none' }; stats.push(rec);
        try {
          const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
          rec.status = res.status;
          if (!res.ok) {
            const err = await res.text(); let tag = '';
            if (res.status === 429) { tag = err.includes('PerDay') ? 'DAY ' : err.includes('PerMinute') ? 'MIN ' : ''; const m = err.match(/"retryDelay"\s*:\s*"(\d+)/); if (m) tag += 'retry=' + m[1] + ' '; }
            rec.ms = Date.now() - t0; rec.err = tag; return emit(id, 'error', 'HTTP ' + res.status + ' ' + tag + scrub(err));
          }
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) { const j = await res.json(); rec.usage = j.usage; const t = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || ''; if (t) emit(id, 'delta', t); rec.ms = Date.now() - t0; return emit(id, 'done', ''); }
          const rd = res.body.getReader(), dec = new TextDecoder(); let buf = '', finished = false, got = '';
          for (;;) {
            const x = await rd.read(); if (x.done) break; buf += dec.decode(x.value, { stream: true });
            const lines = buf.split('\n'); buf = lines.pop(); let pend = ''; if (process.env.DQ_DEBUG_SSE) lines.filter(l => l.startsWith('data:')).slice(-2).forEach(l => rec.lastRaw = l.slice(0, 700));
            for (let l of lines) { l = l.trim(); if (!l.startsWith('data:')) continue; const d = l.slice(5).trim(); if (cfg.preset === 'builtin') { try { const j = JSON.parse(d); if (j.promptFeedback && j.promptFeedback.blockReason) { rec.finish = 'PROMPT_' + j.promptFeedback.blockReason; finished = true; } const cd = j.candidates && j.candidates[0]; if (cd) { if (cd.finishReason) { rec.finish = cd.finishReason; finished = true; } ((cd.content && cd.content.parts) || []).forEach(p => { if (!p.thought && typeof p.text === 'string') { pend += p.text; got += p.text; } }); } if (j.usageMetadata) rec.usage = { prompt_tokens: j.usageMetadata.promptTokenCount, completion_tokens: j.usageMetadata.candidatesTokenCount, total_tokens: j.usageMetadata.totalTokenCount }; } catch (e) {} continue; } if (d === '[DONE]') { finished = true; continue; } try { const j = JSON.parse(d); if (j.usage) rec.usage = j.usage; if (j.choices && j.choices[0] && j.choices[0].finish_reason) { rec.finish = j.choices[0].finish_reason; finished = true; } const c = j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content; if (typeof c === 'string') { pend += c; got += c; } } catch (e) {} }
            if (pend) emit(id, 'delta', pend);
          }
          if (cfg.preset === 'builtin' ? (rec.finish && !/^(STOP|MAX_TOKENS)$/.test(rec.finish)) : /content_filter|safety|prohibit|blocklist|spii|recitation/i.test(rec.finish || '')) { rec.err = 'BLOCKED'; rec.ms = Date.now() - t0; return emit(id, 'error', 'BLOCKED ' + rec.finish); }
          rec.ms = Date.now() - t0; if (!finished && cfg.preset === 'builtin') { rec.err = 'TRUNC'; return emit(id, 'error', 'TRUNC поток оборван'); }
          emit(id, 'done', '');
        } catch (e) { rec.ms = Date.now() - t0; rec.status = rec.status || -1; emit(id, 'error', 'NET ' + scrub(e.name === 'TimeoutError' ? 'таймаут' : e.message)); }
      })();
    }
  };
};
