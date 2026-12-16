// Validates GEMINI_API_KEY (env). Prints only status codes and model names.
const key = (process.env.GEMINI_API_KEY || '').trim();
console.log('env present:', key.length > 0, 'length:', key.length);
if (!key) process.exit(2);
const H = { 'x-goog-api-key': key, 'Content-Type': 'application/json' };
const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: H });
console.log('list status', r.status);
if (!r.ok) { const t = await r.text(); console.log(t.replace(key, '***').slice(0, 200)); process.exit(1); }
const j = await r.json();
const ms = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', ''));
console.log(ms.join(', '));
