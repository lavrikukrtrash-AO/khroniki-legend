
const fs = require('fs'); const f = '/workspace/dnd-quest/src/a8_dm.js'; let s = fs.readFileSync(f, 'utf8');
const a = s.indexOf('G.DM.call = async function'), b = s.indexOf('G.DM.fallbackActions');
s = s.slice(0, a) + fs.readFileSync('/tmp/newrun.js', 'utf8') + '\n' + s.slice(b);
// drop the separate summary call (merged into the turn); keep the symbol for tests
const c = s.indexOf('G.DM.maybeSummarize = async function'), d = s.indexOf('G.DM.ooc = ');
s = s.slice(0, c) + 'G.DM.maybeSummarize = async function () {}; // summary is now requested inside the regular turn ([SUMMARY] tag)\n' + s.slice(d);
s = s.replace('G.DM.SUMMARY_EVERY = 8;', 'G.DM.SUMMARY_EVERY = 12;');
fs.writeFileSync(f, s); console.log('ok');
