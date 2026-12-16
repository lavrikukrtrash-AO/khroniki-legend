const key = (process.env.GEMINI_API_KEY || '').trim();
async function go(model, extra) {
  const t0 = Date.now();
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', { method: 'POST', headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ model, messages: [{ role: 'user', content: 'Опиши в двух предложениях мрачный город.' }], max_tokens: 1500 }, extra)), signal: AbortSignal.timeout(90000) });
  const t = (await r.text()).split(key).join('***');
  let o = model + ' ' + JSON.stringify(extra) + ' -> ' + r.status + ' ' + (Date.now() - t0) + 'ms';
  try { const j = JSON.parse(t); if (r.ok) o += ' usage=' + JSON.stringify(j.usage) + ' out=' + (j.choices[0].message.content || '').slice(0, 160); else { const e = (j[0] || j).error; o += ' ' + JSON.stringify(e.details || e.message).slice(0, 700); } } catch (e) { o += ' raw=' + t.slice(0, 200); }
  console.log(o);
}
for (const a of process.argv.slice(2)) { const [m, ex] = a.split('|'); await go(m, ex ? JSON.parse(ex) : {}); }
