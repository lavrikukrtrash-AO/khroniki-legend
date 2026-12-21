// c9_main: boot + Android host hooks
(function () {
  if (typeof document === 'undefined') return;
  window.ZH_HOST = {
    back: function () { var m = document.querySelectorAll('.modal'); if (m.length) { m[m.length - 1].remove(); return 'pause'; } if (document.getElementById('dice').style.display === 'flex') return 'pause'; if (G.UI.st && document.getElementById('story')) { G.DM.autosave(G.UI.st); G.UI.title(); return 'pause'; } return 'exit'; },
    pause: function () { try { if (G.UI.st) G.DM.autosave(G.UI.st); G.AUD.pause(); } catch (e) {} },
    save: function () { try { if (G.UI.st) G.DM.autosave(G.UI.st); } catch (e) {} },
    resume: function () { G.AUD.resume(); }
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) window.ZH_HOST.pause(); else window.ZH_HOST.resume(); });
  var boot = function () {
    G.SK.manual = true; G.UI.applyFs(); G.UI.applyTheme(); G.AUD.init();
    var q = location.search || '';
    if (/mock=1/.test(q)) { G.LLM.mock = function (m) { return G.MOCK.reply(m); }; }
    G.UI.title();
    document.addEventListener('pointerdown', function once() { G.AUD.start(); document.removeEventListener('pointerdown', once); });
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot, boot); else boot();
})();
