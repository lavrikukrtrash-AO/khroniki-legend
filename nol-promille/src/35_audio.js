/* Музыка и звуки: всё синтезируется на лету */

/* Мелодия: ступени от тональности через пробел, «.» пауза, «-» тянуть; шаг — восьмая. Аккорды: [бас, ноты…] в полутонах от тональности */
const M7 = (r, ...n) => [r, ...n.map(x => r + x)], mj9 = r => M7(r, 4, 7, 11, 14), mn9 = r => M7(r, 3, 7, 10, 14), dm9 = r => M7(r, 4, 10, 14, 17), mn7 = r => M7(r, 3, 7, 10, 15), mj7 = r => M7(r, 4, 7, 11, 16), hdm = r => M7(r, 3, 6, 10, 15), d7a = r => M7(r, 4, 10, 13, 20);
const TRACKS = [
  { n: 'Ноль промилле', bpm: 88, key: 45, sc: [0, 2, 3, 5, 7, 9, 10], ch: [mn9(0), dm9(5), mj9(10 - 12), mj7(3), mn9(0), dm9(5), hdm(2), d7a(7 - 12)], sw: .16, dr: 'k..h s..h k.kh s..h', bass: '0..0.7.0', comp: 'ep', arp: 0, lead: 'sq', mel: '. . 7 . 9 - 8 7 | 5 - - . 4 . 5 . | 7 . . 5 4 - 3 . | 2 - - - . . . . | . . 7 . 9 - 11 9 | 8 - 7 . 5 - 4 . | 6 . 5 . 3 . 2 . | 4 - - - . . . .' },
  { n: 'Лёд и лайм', bpm: 126, key: 43, sc: [0, 2, 4, 5, 7, 9, 11], ch: [mj9(0), mj9(0), mn9(2), dm9(7 - 12), mn7(4), d7a(9 - 12), mn9(2), dm9(7 - 12)], sw: 0, dr: 'k.r. h.r. k.hr .hr.', bass: '0...7..0', comp: 'gt', arp: 0, lead: 'fl', mel: '9 - . 8 . 7 - . | 4 - - - . . 5 4 | 5 - . 7 . 8 - . | 6 - - - . . . . | 9 - . 8 . 7 - . | 10 - . 9 . 7 - . | 5 . 7 . 8 . 5 . | 4 - - - . . . .' },
  { n: 'Неон на мокром', bpm: 74, key: 40, sc: [0, 2, 3, 5, 7, 8, 10], ch: [mn9(0), mj9(8 - 12), mj7(3), dm9(10 - 12)], sw: 0, dr: 'k... s... k.k. s..h', bass: '0.0.0.0.', comp: 'pad', arp: 1, lead: 'sq', mel: '7 - - - 9 - 8 - | 7 - - - . . . . | 9 - - 8 7 - 4 - | 5 - - - . . . . | 11 - - - 9 - 8 - | 7 - 5 - 7 - - - | 4 - - 5 7 - 9 - | 8 - - - . . . .' },
  { n: 'Хинин', bpm: 108, key: 41, sc: [0, 2, 4, 5, 7, 9, 10], ch: [dm9(0), dm9(0), mj9(5), d7a(7 - 12), mn9(9 - 12), dm9(2), mj9(5), dm9(7 - 12)], sw: .1, dr: 'k.hh s.hk .khh s.hh', bass: '0.00.7.5', comp: 'ep', arp: 0, lead: 'sw', mel: '7 . 7 9 . 7 . 5 | 4 - . . 2 . 4 . | 5 . 7 . 9 - 11 . | 10 - - . . . . . | 9 . 9 11 . 9 . 7 | 8 - . . 7 . 5 . | 5 . 7 . 5 . 4 . | 4 - - . . . . .' },
  { n: 'Дождь в Надире', bpm: 64, key: 46, sc: [0, 2, 4, 7, 9], ch: [mj9(0), mn9(9 - 12), mj9(5 - 12), mn7(4 - 12)], sw: 0, dr: '.... .... .... ....', bass: '0.......', comp: 'pno', arp: 2, lead: 'pno', mel: '7 - - - 6 - - - | 5 - - - - - . . | 4 - - 5 7 - - - | 6 - - - - - . . | 9 - - - 7 - - - | 6 - - - 5 - - - | 4 - 2 - 4 - 5 - | 5 - - - - - . .', lock: 'vinyl' },
  { n: 'Последний трамвай', bpm: 96, key: 38, sc: [0, 2, 3, 5, 7, 8, 11], ch: [mn9(0), mn9(5), d7a(7 - 12), mn9(0), mj9(8 - 12), mj7(3), hdm(2), d7a(7 - 12)], sw: .2, dr: 'k..r h..r k..r h.rr', bass: '0.7.0.7.', comp: 'gt', arp: 0, lead: 'fl', mel: '7 - 8 7 . 5 - . | 4 - 5 4 . 3 - . | 6 - 7 6 . 4 - . | 2 - - - . . . . | 9 - . 8 . 7 - . | 7 - . 5 . 4 - . | 5 . 6 . 8 . 6 . | 7 - - - . . . .', lock: 'vinyl' },
  { n: 'Два стакана', bpm: 70, key: 43, sc: [0, 2, 4, 5, 7, 9, 11], ch: [mj9(0), mn9(4 - 12), mj9(5 - 12), dm9(7 - 12), mn9(9 - 12), mn9(2 - 12), mj9(5 - 12), dm9(7 - 12)], sw: .08, dr: 'k... r... k..h r...', bass: '0...7...', comp: 'pno', arp: 2, lead: 'fl', mel: '4 - - 5 7 - - - | 8 - 7 - 6 - - . | 5 - - 7 9 - - - | 8 - - - - - . . | 7 - - 8 9 - - - | 5 - 7 - 8 - - . | 9 - 8 - 7 - 5 - | 4 - - - - - . .', lock: 'date' },
  { n: 'Протокол', bpm: 100, key: 38, sc: [0, 1, 3, 5, 7, 8, 10], ch: [mn7(0), mn7(0), mj7(1), mn7(0), mn7(0), mj7(8 - 12), mj7(1), d7a(7 - 12)], sw: 0, dr: 'k.hh k.hh k.hh s.hh', bass: '00.00.00', comp: 'pad', arp: 1, lead: 'sq', mel: '. . . . . . . . | 7 - - 8 7 - 5 - | . . . . . . . . | 4 - - 3 4 - - - | . . . . . . . . | 9 - - 8 7 - 5 - | 8 - 7 - 5 - 3 - | 6 - - - . . . .', lock: 'friday' },
];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

class Synth {
  constructor(ctx) {
    const x = this.x = ctx, G_ = v => { const g = x.createGain(); g.gain.value = v; return g; };
    this.out = G_(.9); const cp = x.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 3; this.out.connect(cp); cp.connect(x.destination);
    this.mus = G_(.5); this.sfx = G_(.7); this.mus.connect(this.out); this.sfx.connect(this.out);
    this.dl = x.createDelay(1); this.dl.delayTime.value = .33; const fb = G_(.32), lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; this.send = G_(.5); this.send.connect(this.dl); this.dl.connect(lp); lp.connect(fb); fb.connect(this.dl); lp.connect(this.mus);
    const n = this.nz = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = n.getChannelData(0), r = rng(7); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    /* реверберация: затухающий шум */
    const ir = x.createBuffer(2, x.sampleRate * 1.6, x.sampleRate); for (let c_ = 0; c_ < 2; c_++) { const e = ir.getChannelData(c_); for (let i = 0; i < e.length; i++) e[i] = (r() * 2 - 1) * Math.pow(1 - i / e.length, 3.2); }
    this.rv = x.createConvolver(); this.rv.buffer = ir; this.rs = G_(.22); this.rs.connect(this.rv); this.rv.connect(this.mus);
  }
  env(g, t, a, v, d, s, l, r) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v * s), t + a + d); g.gain.setValueAtTime(Math.max(.0002, v * s), Math.max(t + a + d, t + l)); g.gain.exponentialRampToValueAtTime(.0001, Math.max(t + a + d, t + l) + r); }
  osc(type, f, t, end, to, det = 0) { const o = this.x.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; }
  note(k, m, t, l, v) {
    const x = this.x, f = mtof(m), g = x.createGain(); let end = t + l + .5; g.connect(this.mus);
    if (k === 'ep') { this.env(g, t, .006, v, .5, .3, l, .25); this.osc('sine', f, t, end, g); const m2 = x.createGain(); m2.gain.setValueAtTime(f * 1.4, t); m2.gain.exponentialRampToValueAtTime(f * .12, t + .35); const o = this.osc('sine', f, t, end, g); this.osc('sine', f * 2.002, t, end, m2); m2.connect(o.frequency); g.connect(this.rs); }
    else if (k === 'pno') { end = t + l + 1.4; this.env(g, t, .004, v, .7, .25, l, 1.1); const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(700, t + .8); lp.connect(g); this.osc('triangle', f, t, end, lp); this.osc('sine', f * 2, t, end, lp); this.osc('triangle', f, t, end, lp, 5); g.connect(this.rs); g.connect(this.send); }
    else if (k === 'pad') { end = t + l + 1; this.env(g, t, .3, v * .62, .4, .8, l, .8); const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .6; lp.connect(g); this.osc('sawtooth', f, t, end, lp, -7); this.osc('sawtooth', f, t, end, lp, 8); g.connect(this.rs); }
    else if (k === 'gt') { this.env(g, t, .004, v * 1.2, .22, .12, Math.min(l, .25), .16); const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.connect(g); this.osc('triangle', f, t, end, lp); this.osc('sawtooth', f, t, end, lp, 4); g.connect(this.rs); }
    else if (k === 'bass') { this.env(g, t, .008, v, .2, .5, l, .07); const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(760, t); lp.frequency.exponentialRampToValueAtTime(240, t + .25); lp.connect(g); this.osc('triangle', f, t, end, lp); this.osc('sawtooth', f, t, end, lp); }
    else if (k === 'arp') { this.env(g, t, .004, v, .12, .15, .08, .12); const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.connect(g); this.osc('square', f, t, t + .5, lp); g.connect(this.send); }
    else { /* голоса мелодии: sq, sw, fl */
      this.env(g, t, k === 'fl' ? .05 : .012, v, .25, .6, l, .18); const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = k === 'sw' ? 1700 : k === 'fl' ? 1500 : 2100; lp.connect(g);
      const o = this.osc(k === 'fl' ? 'triangle' : k === 'sw' ? 'sawtooth' : 'square', f, t, end, lp), vb = x.createGain(); vb.gain.setValueAtTime(0, t); vb.gain.linearRampToValueAtTime(f * .006, t + .35); this.osc('sine', 5.2, t, end, vb); vb.connect(o.frequency); if (k === 'fl') this.osc('sine', f * 2, t, end, lp); g.connect(this.send); g.connect(this.rs);
    }
  }
  noise(t, l, v, type, f, q = 1, to = this.mus, f2) { const s = this.x.createBufferSource(); s.buffer = this.nz; s.loop = true; const b = this.x.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + l); b.Q.value = q; const g = this.x.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0002, t + l); s.connect(b); b.connect(g); g.connect(to); s.start(t, (t * 7.3) % 1.4); s.stop(t + l + .02); }
  drum(k, t, v = 1) {
    if (k === 'k') { const g = this.x.createGain(); g.connect(this.mus); g.gain.setValueAtTime(.55 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .24); const o = this.osc('sine', 120, t, t + .26, g); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(44, t + .11); }
    else if (k === 's') { this.noise(t, .16, .2 * v, 'highpass', 1400); this.noise(t, .1, .16 * v, 'bandpass', 230, 2); }
    else if (k === 'h') this.noise(t, .045, .09 * v, 'highpass', 7400);
    else if (k === 'r') { this.noise(t, .03, .16 * v, 'bandpass', 1900, 6); this.noise(t, .05, .05 * v, 'highpass', 6000); }
  }
  /* одна шестнадцатая трека */
  step(tr, i, t) {
    const s16 = 60 / tr.bpm / 4, bar = Math.floor(i / 16), k = i % 16, sw = k % 2 ? s16 * tr.sw * 2 : 0, ch = tr.ch[bar % tr.ch.length], root = tr.key, tt = t + sw, intro = bar < 2, full = Math.floor(bar / 8) % 4 !== 3;
    if (!tr._d) { tr._d = tr.dr.replace(/ /g, ''); tr._m = tr.mel.split('|').map(b => b.trim().split(/\s+/)); }
    if (!intro && tr._d[k] !== '.') this.drum(tr._d[k], tt, .9); if (k % 4 === 2 && !intro && tr._d !== '................' && tr._d[k] === '.') this.drum('h', tt, .5);
    if (k % 2 === 0) { const b = tr.bass[(k / 2) % 8]; if (b && b !== '.') { let l = 1; while (k / 2 + l < 8 && tr.bass[k / 2 + l] === '.') l++; this.note('bass', root + ch[0] - 12 + (+b === 7 ? 7 : +b === 5 ? 5 : 0) + (ch[0] < -8 ? 12 : 0), tt, Math.min(l, 3) * 2 * s16 * .85, .34); } }
    const C_ = ch.slice(1).map(n => { let m = root + 12 + n; while (m > root + 29) m -= 12; while (m < root + 13) m += 12; return m; });
    if (tr.comp === 'pad' ? k === 0 : tr.comp === 'gt' ? 'x..x..x...x.x...'[k] === 'x' : tr.comp === 'pno' ? k === 0 || k === 10 : k === 0 || k === 6 || (k === 11 && bar % 2)) { const l = tr.comp === 'pad' ? 15 : tr.comp === 'pno' ? 8 : k ? 3 : 5; C_.forEach((n, j) => this.note(tr.comp, n, tt + (tr.comp === 'pno' ? j * .025 : 0), l * s16, (tr.comp === 'pno' ? .09 : .075) * (k ? .75 : 1))); }
    if (tr.arp && k % tr.arp === 0 && !intro) { const o = tr.arp === 2 ? [0, 2, 1, 3, 2, 0, 3, 1] : [0, 1, 2, 3, 2, 1, 3, 2]; if (tr.arp === 1 || k % 4 === 2) this.note('arp', C_[o[(k / tr.arp) % 8]] + 12, tt, s16, .035); }
    if (bar >= 4 && full && k % 2 === 0) { const b = tr._m[bar % tr._m.length], n = b[k / 2]; if (n !== '.' && n !== '-' && n != null) { let l = 1; for (let j = k / 2 + 1; j < 8 && b[j] === '-'; j++) l++; const N = +n, sc = tr.sc, m = root + 24 + sc[N % sc.length] + 12 * Math.floor(N / sc.length) - (sc.length === 7 ? 12 : 0); this.note(tr.lead, m, tt, l * 2 * s16 * .92, tr.lead === 'pno' ? .15 : tr.lead === 'fl' ? .12 : .062); } }
  }
  /* эффекты */
  fx(n, o = {}) {
    const x = this.x, t = x.currentTime + .01, S_ = this.sfx, bl = (f, l, v, type = 'square', f2, d = 0) => { const g = x.createGain(); g.connect(S_); g.gain.setValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(.0003, t + d + l); const q = this.osc(type, f, t + d, t + d + l + .02, g); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + d + l); };
    switch (n) {
      case 'tick': bl(1300, .03, .05); break; case 'ok': bl(660, .07, .07); bl(990, .1, .07, 'square', 0, .06); break; case 'back': bl(520, .08, .06, 'square', 330); break; case 'no': bl(180, .14, .09, 'square', 120); break;
      case 'talk': bl(o.f || 420, .035, .035, o.w || 'square', (o.f || 420) * .92); break;
      case 'pour': { const l = clamp((o.ml || 30) / 60, .25, 1) * .8; this.noise(t, l, .22, 'bandpass', 700, 1.4, S_, 1500); for (let i = 0; i < l * 14; i++) bl(500 + Math.random() * 700, .05, .035, 'sine', 900 + Math.random() * 500, i / 14); break; }
      case 'dash': bl(900, .05, .1, 'sine', 500); bl(1000, .05, .08, 'sine', 560, .09); break;
      case 'ice': [2600, 3400, 2100].forEach((f, i) => bl(f + Math.random() * 300, .06, .07, 'triangle', f * .8, i * .06 + Math.random() * .02)); break;
      case 'shake': for (let i = 0; i < 2; i++) { this.noise(t + i * .11, .08, .3, 'bandpass', 2600 + i * 600, 1.2, S_); } break;
      case 'stir': bl(3100, .05, .03, 'triangle', 2700); this.noise(t, .1, .05, 'bandpass', 3400, 3, S_); break; case 'blend': this.noise(t, .16, .16, 'bandpass', 900, 2, S_); bl(150, .16, .08, 'sawtooth', 165); break;
      case 'muddle': this.noise(t, .12, .22, 'lowpass', 500, 1, S_); break; case 'glass': bl(2300, .22, .08, 'triangle'); bl(3450, .16, .05, 'sine'); break;
      case 'serve': bl(1800, .3, .08, 'triangle'); this.noise(t, .1, .2, 'lowpass', 400, 1, S_); break; case 'fizz': this.noise(t, .9, .3, 'highpass', 4200, 1, S_, 9000); break;
      case 'perfect': [0, 4, 7, 12, 16].forEach((s, i) => bl(523 * Math.pow(2, s / 12), .2, .07, 'square', 0, i * .07)); break; case 'good': [0, 5, 9].forEach((s, i) => bl(523 * Math.pow(2, s / 12), .16, .06, 'square', 0, i * .08)); break; case 'bad': [3, 0, -4].forEach((s, i) => bl(262 * Math.pow(2, s / 12), .2, .07, 'square', 0, i * .12)); break;
      case 'coin': bl(988, .06, .06); bl(1319, .22, .06, 'square', 0, .06); break; case 'heart': bl(660, .12, .07, 'triangle', 880); bl(990, .24, .07, 'triangle', 1320, .12); break; case 'level': [0, 4, 7, 11].forEach((s, i) => bl(440 * Math.pow(2, s / 12), .24, .06, 'triangle', 0, i * .09)); break;
      case 'door': bl(1568, .5, .07, 'triangle'); bl(1245, .7, .07, 'triangle', 0, .16); break; case 'sink': this.noise(t, .5, .2, 'bandpass', 900, 1, S_, 300); break;
      case 'crowd': this.noise(t, 3, .3, 'bandpass', 700, .6, S_, 1300); this.noise(t + .5, 2.6, .22, 'bandpass', 1500, .6, S_); break; case 'hic': bl(300, .09, .08, 'triangle', 640); break; case 'water': bl(700, .1, .05, 'sine', 1100); bl(820, .1, .05, 'sine', 1300, .1); break;
    }
  }
}
const Snd = {
  s: null, on: false, tr: 0, i: 0, next: 0, vol: { m: .6, s: .7 }, rain: null, want: 0,
  start() { if (this.on) { if (this.s && this.s.x.state === 'suspended') this.s.x.resume().catch(() => {}); return; } try { const C_ = window.AudioContext || window.webkitAudioContext; if (!C_) return; this.s = new Synth(new C_()); this.on = true; this.s.x.resume && this.s.x.resume().catch(() => {}); this.apply(); this.next = this.s.x.currentTime + .15; this.i = 0; this.mkRain(); setInterval(() => this.pump(), 50); } catch (e) { this.on = false; } },
  apply() { if (!this.on) return; this.s.mus.gain.value = this.vol.m * .8; this.s.sfx.gain.value = this.vol.s; if (this.rain) this.rain.gain.value = this.vol.s * .045; },
  mkRain() { const x = this.s.x, b = x.createBufferSource(); b.buffer = this.s.nz; b.loop = true; const f = x.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .4; this.rain = x.createGain(); b.connect(f); f.connect(this.rain); this.rain.connect(this.s.out); b.start(); this.apply(); },
  pump() { if (!this.on || this.s.x.state !== 'running') return; const x = this.s.x, now = x.currentTime; if (this.next < now - .3) this.next = now + .06; if (this.want !== this.tr) { this.tr = this.want; this.i = 0; this.next = now + .12; } if (this.vol.m <= 0) { this.next = now + .06; return; } const tr = TRACKS[this.tr]; while (this.next < now + .22) { this.s.step(tr, this.i++, this.next); this.next += 60 / tr.bpm / 4; } },
  play(i) { this.want = i; }, fx(n, o) { if (this.on && this.vol.s > 0 && this.s.x.state === 'running') try { this.s.fx(n, o); } catch (e) {} },
};
/* Голоса: у каждого гостя своя высота и тембр «печатной машинки» */
const VOICE = { iskra: [620, 'square'], teta: [540, 'sine'], grach: [190, 'square'], yuno: [500, 'triangle'], krein: [240, 'triangle'], savva: [210, 'sawtooth'], tamara: [320, 'square'], marko: [230, 'triangle'], gvozd: [380, 'square'], ada: [430, 'triangle'], boris: [280, 'square'], own: [400, 'triangle'], hero: [360, 'triangle'] };
