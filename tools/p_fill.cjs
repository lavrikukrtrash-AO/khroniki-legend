
const fs = require('fs'); const f = '/workspace/dnd-quest/src/c0_ui.js'; let s = fs.readFileSync(f, 'utf8');
const a = s.indexOf("$('#aiUrl', m).textContent = p.keyUrl || 'свой сервер'; $('#aiPrice', m).textContent = p.price ?");
const b = s.indexOf("var hk = G.LLM.hasKey(k)", a);
if (a < 0 || b < 0) throw new Error('markers'); s = s.slice(0, a) + s.slice(b); fs.writeFileSync(f, s); console.log('ok');
