// Native streamGenerateContent probe: shape of SSE chunks, thinkingConfig options, systemInstruction. Prints statuses and structure, never the key.
const key = (process.env.GEMINI_API_KEY || '').trim(); if (!key) process.exit(2);
const H = { 'x-goog-api-key': key, 'Content-Type': 'application/json' };
const ss = ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT', 'HARM_CATEGORY_CIVIC_INTEGRITY'].map(c => ({ category: c, threshold: 'OFF' }));
const call = async (label, model, gen, stream) => {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + (stream ? ':streamGenerateContent?alt=sse' : ':generateContent');
  const res = await fetch(url, { method: 'POST', headers: H, body: JSON.stringify({ systemInstruction: { parts: [{ text: 'Отвечай одним предложением по-русски.' }] }, contents: [{ role: 'user', parts: [{ text: 'Опиши дождь над городом.' }] }, { role: 'model', parts: [{ text: 'Дождь идёт.' }] }, { role: 'user', parts: [{ text: 'Ещё одно предложение.' }] }], generationConfig: Object.assign({ maxOutputTokens: 300 }, gen), safetySettings: ss }) });
  const t = await res.text();
  if (!res.ok) { console.log(label, res.status, t.replace(/\s+/g, ' ').replace(key, '***').slice(0, 260)); return; }
  if (stream) { const chunks = t.split('\n').filter(l => l.startsWith('data:')).map(l => JSON.parse(l.slice(5))); console.log(label, res.status, 'chunks', chunks.length, 'parts/keys', JSON.stringify(chunks.map(c => ({ fr: c.candidates && c.candidates[0].finishReason, p: ((c.candidates || [])[0] || {}).content ? c.candidates[0].content.parts.map(p => Object.keys(p).join('+')) : null, pf: c.promptFeedback, u: c.usageMetadata ? Object.keys(c.usageMetadata).join() : undefined })).slice(0, 4))); }
  else console.log(label, res.status, 'ok');
};
const M = 'gemini-3.5-flash-lite';
await call('stream plain', M, {}, true);
await call('thinkingLevel BANANA', M, { thinkingConfig: { thinkingLevel: 'BANANA' } }, false);
await call('thinkingLevel low', M, { thinkingConfig: { thinkingLevel: 'low' } }, false);
await call('thinkingLevel minimal', M, { thinkingConfig: { thinkingLevel: 'minimal' } }, false);
await call('thinkingBudget 0', M, { thinkingConfig: { thinkingBudget: 0 } }, false);
await call('hydrogen thinkingLevel low', 'gemini-4-hydrogen', { thinkingConfig: { thinkingLevel: 'low' } }, true);
await call('hydrogen BANANA', 'gemini-4-hydrogen', { thinkingConfig: { thinkingLevel: 'BANANA' } }, false);
