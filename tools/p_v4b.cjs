
const fs = require('fs'); const D = '/workspace/dnd-quest/';
const rep = (f, a, b) => { let s = fs.readFileSync(D + f, 'utf8'); const i = s.indexOf(a); if (i < 0) throw new Error('missing in ' + f + ': ' + a.slice(0, 70)); if (s.indexOf(a, i + 1) >= 0) throw new Error('ambiguous in ' + f + ': ' + a.slice(0, 70)); fs.writeFileSync(D + f, s.replace(a, () => b)); };
const J = 'android/app/src/main/java/ua/lavrik/darkquest/MainActivity.java';
rep(J, 'try { String ek = Embedded.key(); if (ek.length() > 3) s = s.replace(ek, "***"); } catch (Exception ignored) {}', 'try { String ek = Embedded.key(); if (ek.length() > 3) s = s.replace(ek, "***"); } catch (Exception ignored) {}\n            try { String eo = EmbeddedOr.key(); if (eo.length() > 3) s = s.replace(eo, "***"); } catch (Exception ignored) {}');
rep(J, '.replaceAll("AIza[A-Za-z0-9_\\\\-]{20,}", "***");', '.replaceAll("AIza[A-Za-z0-9_\\\\-]{20,}", "***").replaceAll("sk-or-[A-Za-z0-9_\\\\-]{8,}", "***");');
const S = 'tests/native_shim.cjs';
rep(S, "const key = (process.env.GEMINI_API_KEY || '').trim();", "const key = (process.env.GEMINI_API_KEY || '').trim(), orkey = (process.env.OPENROUTER_API_KEY || '').trim();");
rep(S, "const scrub = (s) => { s = String(s || ''); if (key.length > 3) s = s.split(key).join('***'); return", "const scrub = (s) => { s = String(s || ''); if (key.length > 3) s = s.split(key).join('***'); if (orkey.length > 3) s = s.split(orkey).join('***'); return");
rep(S, "        else if (cfg.preset === 'backup') url = BACKUP_URL;", "        else if (cfg.preset === 'orbuiltin') { if (!orkey) return emit(id, 'error', 'NO_KEY'); url = 'https://openrouter.ai/api/v1/chat/completions'; headers.Authorization = 'Bearer ' + orkey; }\n        else if (cfg.preset === 'backup') url = BACKUP_URL;");
rep(S, "hasKey: (p) => p === 'builtin' ? key.length > 0 : p === 'backup',", "hasKey: (p) => p === 'builtin' ? key.length > 0 : p === 'orbuiltin' ? orkey.length > 0 : p === 'backup',");
