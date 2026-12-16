
const fs = require('fs'); const D = '/workspace/dnd-quest/';
const edit = (f, fn) => { const p = D + f; fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); };
const NORM = "const norm = (cfg, b) => { if (cfg.preset === 'builtin') { const t = b; b = { model: cfg.model, messages: t.contents.map(c => ({ role: c.role === 'model' ? 'assistant' : 'user', content: (t.systemInstruction && c === t.contents[0] ? '' : '') + c.parts[0].text })), nat: t }; } return b; };\n";
edit('tests/chain.test.cjs', s => s.replace("window.DQNative = {", NORM + "window.DQNative = {").replace("b = JSON.parse(body); calls.push({", "b = norm(cfg, JSON.parse(body)); calls.push({").replace("hasExtra: 'reasoning_effort' in b", "hasExtra: !!(b.nat && b.nat.generationConfig.thinkingConfig && b.nat.safetySettings && b.nat.safetySettings.length === 5 && b.nat.safetySettings.every(x => x.threshold === 'OFF'))"));
edit('tests/romance.test.cjs', s => s.replace("window.DQNative = {", NORM + "window.DQNative = {").replace("b = JSON.parse(body); calls.push({ preset: cfg.preset, model: b.model,", "b = norm(cfg, JSON.parse(body)); calls.push({ nat: b.nat, preset: cfg.preset, model: b.model,"));
