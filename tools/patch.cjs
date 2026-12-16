// tiny patch helper: node tools/patch.cjs file < JSON [[old,new],...]
const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const ops = JSON.parse(fs.readFileSync(0, 'utf8'));
for (const [a, b] of ops) { if (!s.includes(a)) { console.error('MISSING in ' + f + ': ' + a.slice(0, 80)); process.exit(1); } s = s.replace(a, () => b); }
fs.writeFileSync(f, s); console.log('patched', f, ops.length);
