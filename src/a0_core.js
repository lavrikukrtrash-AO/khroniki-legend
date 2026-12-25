// a0_core: namespace, rng, dice, guarded storage, helpers
'use strict';
var G = (typeof G !== 'undefined') ? G : {};
G.VERSION = '0.9.11';
G.clone = function (o) { try { if (typeof structuredClone === 'function') return structuredClone(o); } catch (e) {} return JSON.parse(JSON.stringify(o)); };
G.clamp = function (v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, v)); };
G.pick = function (rng, arr) { return arr[Math.floor(rng() * arr.length)]; };
// mulberry32 seeded rng
G.makeRng = function (seed) { var a = (seed >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
G.rng = G.makeRng(Date.now() & 0xffffffff);
G.setSeed = function (s) { G.rng = G.makeRng(s); };
G.d = function (n) { return 1 + Math.floor(G.rng() * n); };
// dice expression "2d6+3", "1d8", "4"
G.parseDice = function (expr) {
  var s = String(expr || '').toLowerCase().replace(/к/g, 'd').replace(/\s+/g, '');
  var m = s.match(/^(\d{0,2})d(\d{1,3})([+-]\d{1,3})?$/);
  if (m) return { n: G.clamp(parseInt(m[1] || '1', 10), 1, 20), sides: G.clamp(parseInt(m[2], 10), 2, 100), mod: m[3] ? parseInt(m[3], 10) : 0 };
  var k = s.match(/^([+-]?\d{1,3})$/); if (k) return { n: 0, sides: 0, mod: parseInt(k[1], 10) };
  return null;
};
G.roll = function (expr, crit) {
  var p = typeof expr === 'string' ? G.parseDice(expr) : expr; if (!p) return { total: 0, rolls: [], expr: String(expr) };
  var rolls = []; var n = p.n * (crit ? 2 : 1);
  for (var i = 0; i < n; i++) rolls.push(G.d(p.sides));
  var t = rolls.reduce(function (a, b) { return a + b; }, 0) + p.mod;
  return { total: Math.max(0, t), rolls: rolls, mod: p.mod, expr: (p.n ? (n + 'd' + p.sides) : '') + (p.mod ? (p.mod > 0 ? '+' : '') + p.mod : '') };
};
G.diceMax = function (expr) { var p = G.parseDice(expr); return p ? p.n * p.sides + p.mod : 0; };
G.mod = function (score) { return Math.floor((score - 10) / 2); };
G.sgn = function (n) { return n >= 0 ? '+' + n : String(n); };
G.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
G.uid = function () { return Math.random().toString(36).slice(2, 10); };
// guarded storage (WebView may refuse localStorage)
G.mem = {};
G.memNewer = {}; // keys whose last localStorage write failed (quota): the in-memory copy is newer than the stored one
G.store = {
  get: function (k) { if (G.memNewer[k] && G.mem[k] !== undefined) return G.mem[k]; try { if (typeof localStorage !== 'undefined') { var v = localStorage.getItem(k); if (v !== null) return v; } } catch (e) {} return G.mem[k] === undefined ? null : G.mem[k]; },
  set: function (k, v) { G.mem[k] = v; try { if (typeof localStorage !== 'undefined') { localStorage.setItem(k, v); delete G.memNewer[k]; } return true; } catch (e) { G.memNewer[k] = 1; return false; } },
  del: function (k) { delete G.mem[k]; delete G.memNewer[k]; try { if (typeof localStorage !== 'undefined') localStorage.removeItem(k); } catch (e) {} }
};
G.getJSON = function (k, def) { try { var v = G.store.get(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
G.setJSON = function (k, v) { return G.store.set(k, JSON.stringify(v)); };
// Russian plural
G.plural = function (n, one, few, many) { n = Math.abs(n) % 100; var n1 = n % 10; if (n > 10 && n < 20) return many; if (n1 > 1 && n1 < 5) return few; if (n1 === 1) return one; return many; };
