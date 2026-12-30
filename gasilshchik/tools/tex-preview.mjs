import { paintAll, TS } from '../src/game/textures.js'; import { MATS } from '../src/level/mats.js'; import { writeFileSync } from 'fs';
const t = Date.now(), d = paintAll(); console.log('ms', Date.now() - t, MATS.length); writeFileSync(process.argv[2], d); 
