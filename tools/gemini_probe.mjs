// Probes which models the key can actually call (free tier). Prints only model names, status, latency.
const key = (process.env.GEMINI_API_KEY || '').trim();
const models = process.argv.slice(2);
for (const m of models) {
  const t0 = Date.now();
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', { method: 'POST', headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m, messages: [{ role: 'user', content: 'Ответь одним словом: привет' }], max_tokens: 400 }), signal: AbortSignal.timeout(60000) });
    const t = await r.text(); let extra = '';
    try { const j = JSON.parse(t); if (r.ok) extra = ' out=' + JSON.stringify((j.choices[0].message.content || '').slice(0, 30)) + ' usage=' + JSON.stringify(j.usage && { p: j.usage.prompt_tokens, c: j.usage.completion_tokens, t: j.usage.total_tokens }); else extra = ' err=' + String((j[0] || j).error && (j[0] || j).error.status || '') + ' ' + String(((j[0] || j).error || {}).message || '').replace(key, '***').slice(0, 110); } catch (e) {}
    console.log(m, r.status, (Date.now() - t0) + 'ms' + extra);
  } catch (e) { console.log(m, 'ERR', e.message.slice(0, 60)); }
}
