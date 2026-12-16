
const fs = require('fs'); const f = '/workspace/dnd-quest/src/a8_dm.js'; let s = fs.readFileSync(f, 'utf8');
const endNew = s.indexOf('  G.DM.autosave(st);\n  return { ok: true };\n};') + '  G.DM.autosave(st);\n  return { ok: true };\n};'.length;
const def = s.indexOf('G.DM.fallbackActions = function');
if (endNew < 100 || def < endNew) throw new Error('markers ' + endNew + ' ' + def);
s = s.slice(0, endNew) + '\n' + s.slice(def);
fs.writeFileSync(f, s); console.log('fixed');
