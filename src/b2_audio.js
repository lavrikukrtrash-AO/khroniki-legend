// b2_audio: procedural ambient (wind, rain, distant bell) + dice/ui clicks. WebAudio only, no files.
G.AUD = { ctx: null, on: true, nodes: null };
G.AUD.init = function () { G.AUD.on = G.store.get('dq_sound') !== 'off'; };
G.AUD.start = function () {
  if (!G.AUD.on) return; try {
    if (!G.AUD.ctx) G.AUD.ctx = new (window.AudioContext || window.webkitAudioContext)();
    var a = G.AUD.ctx; if (a.state === 'suspended') a.resume(); if (G.AUD.nodes) return;
    var master = a.createGain(); master.gain.value = 0.0; master.connect(a.destination); master.gain.linearRampToValueAtTime(0.5, a.currentTime + 3);
    var len = a.sampleRate * 4, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0), last = 0; for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    var wind = a.createBufferSource(); wind.buffer = buf; wind.loop = true; var lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; var wg = a.createGain(); wg.gain.value = 0.35; wind.connect(lp); lp.connect(wg); wg.connect(master); wind.start();
    var lfo = a.createOscillator(); lfo.frequency.value = 0.07; var lg = a.createGain(); lg.gain.value = 220; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    var rb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), rd = rb.getChannelData(0); for (i = 0; i < rd.length; i++) rd[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 1 : 0.25);
    var rain = a.createBufferSource(); rain.buffer = rb; rain.loop = true; var hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500; var rg = a.createGain(); rg.gain.value = 0.05; rain.connect(hp); hp.connect(rg); rg.connect(master); rain.start();
    G.AUD.nodes = { master: master, wind: wind, rain: rain, lfo: lfo };
    G.AUD.bellTimer = setInterval(function () { if (G.AUD.on && Math.random() < 0.6) G.AUD.bell(); }, 14000);
    setTimeout(function () { G.AUD.bell(); }, 2500);
  } catch (e) {}
};
G.AUD.bell = function () { try { var a = G.AUD.ctx, m = G.AUD.nodes && G.AUD.nodes.master; if (!a || !m) return; var t = a.currentTime, f0 = 110 + Math.random() * 6; [1, 2.0, 2.4, 3.0, 4.2].forEach(function (k, i) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = f0 * k; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 / (i + 1), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 6 - i); o.connect(g); g.connect(m); o.start(t); o.stop(t + 6.5); }); } catch (e) {} };
G.AUD.dice = function () { try { if (!G.AUD.on || !G.AUD.ctx) return; var a = G.AUD.ctx, t = a.currentTime; for (var i = 0; i < 6; i++) { var o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = 600 + Math.random() * 900; var tt = t + i * 0.09 + Math.random() * 0.03; g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.12, tt + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.06); o.connect(g); g.connect(a.destination); o.start(tt); o.stop(tt + 0.08); } } catch (e) {} };
G.AUD.hit = function () { try { if (!G.AUD.on || !G.AUD.ctx) return; var a = G.AUD.ctx, t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.32); } catch (e) {} };
G.AUD.toggle = function () { G.AUD.on = !G.AUD.on; G.store.set('dq_sound', G.AUD.on ? 'on' : 'off'); if (!G.AUD.on && G.AUD.nodes) { try { G.AUD.nodes.master.gain.value = 0; G.AUD.nodes.wind.stop(); G.AUD.nodes.rain.stop(); } catch (e) {} G.AUD.nodes = null; clearInterval(G.AUD.bellTimer); } else G.AUD.start(); return G.AUD.on; };
G.AUD.pause = function () { try { if (G.AUD.ctx) G.AUD.ctx.suspend(); } catch (e) {} };
G.AUD.resume = function () { try { if (G.AUD.ctx && G.AUD.on) G.AUD.ctx.resume(); } catch (e) {} };
