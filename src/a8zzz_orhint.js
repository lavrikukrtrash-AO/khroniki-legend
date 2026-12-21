// a8zzz_orhint: v0.6.3.1 (after a8_dm) tells the player why a scene was dimmed when there is no OpenRouter key; see a7zzz_orkey.
// after a turn: the night inside G.DM.run (one-shot scene or the scene's opening) and each turn of an interactive scene
(function () {
var _run = G.DM.run;
if (_run) G.DM.run = function (st) { G.LLM.orNoKey = false; return Promise.resolve(_run.apply(this, arguments)).then(function (r) { G.LLM.orHint(st); return r; }); };
if (G.SC && G.SC.turn) { var _turn = G.SC.turn; G.SC.turn = function (st) { G.LLM.orNoKey = false; return Promise.resolve(_turn.apply(this, arguments)).then(function (r) { G.LLM.orHint(st); return r; }); }; }
})();
