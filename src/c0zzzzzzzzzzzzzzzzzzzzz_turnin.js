// c0zzzzzzzzzzzzzzzzzzzzz_turnin: v0.9.2 the «📜 Сдать квест» button under every active quest: «Журнал → Задания», the line's card in
// «Хроники» and «📌 Сейчас главное» in «Сюжет». A confirmation, then a turn of its own: the master plays the turn-in and the game
// rules (G.QV); the story shows «засчитан ✔» or «не засчитан ✗» and why.
(function () {
var esc = G.esc, QV = G.QV;
var btn = function (k) { return '<div class="qvrow"><button class="btn small qvbtn" data-turnin="' + esc(k) + '">📜 Сдать квест</button></div>'; };
G.UI.qvCss = function () { if (document.getElementById('qvcss')) return; var s = document.createElement('style'); s.id = 'qvcss';
  s.textContent = '.qvrow{margin-top:8px;display:flex;justify-content:flex-end}.qvbtn{min-height:34px;padding:6px 14px;font-size:.9em;width:auto;max-width:100%}';
  document.head.appendChild(s); };
// quest cards («Задания»)
var _qc = G.UI.questCard; G.UI.questCard = function (st, k) {
  var h = _qc.apply(this, arguments);
  try { var q = st.quests[k]; if (q && q.state === 'active' && /<\/div>$/.test(h)) h = h.replace(/<\/div>$/, btn(k) + '</div>'); } catch (e) { if (G.DEBUG) throw e; }
  return h;
};
// «📌 Сейчас главное» when it is a quest
if (G.UI.sagaFocusHtml) { var _sf = G.UI.sagaFocusHtml; G.UI.sagaFocusHtml = function (st) {
  var h = _sf.apply(this, arguments);
  try { var f = G.SG && G.SG.focus(st); if (f && f.k === 'q' && st.quests[f.id] && st.quests[f.id].state === 'active' && /<\/div>$/.test(h)) h = h.replace(/<\/div>$/, btn(f.id) + '</div>'); } catch (e) { if (G.DEBUG) throw e; }
  return h;
}; }
// the line's card in «Хроники»
G.UI.qvDecorate = function (m) {
  if (!m || !G.QL) return; var st = G.UI.st; if (!st) return; G.UI.qvCss();
  m.querySelectorAll('.card[data-line]').forEach(function (c) { if (c.querySelector('[data-turnin]')) return; var k = G.QL.owner(st, c.getAttribute('data-line')), q = k && st.quests[k]; if (q && q.state === 'active') c.insertAdjacentHTML('beforeend', btn(k)); });
};
var _j = G.UI.journal; G.UI.journal = function () { var r = _j.apply(this, arguments); try { G.UI.qvDecorate(G.UI.topModal || document.querySelector('.modal:last-of-type')); G.UI.qvCss(); } catch (e) { if (G.DEBUG) throw e; } return r; };
// the button: check, confirm, then the turn
G.UI.turnIn = function (k) {
  var st = G.UI.st; if (!st) return; var q = st.quests && st.quests[k];
  if (G.UI.busy) { G.UI.toast('Мастер ещё пишет — подожди'); return; }
  var c = QV.can(st, k); if (!c.ok) { G.UI.toast('Сдать квест нельзя: ' + c.why); return; }
  var ln = QV.line(st, q), title = QV.title(q);
  var msg = 'Сдать квест «' + title + '»? Игра сама оценит пройденный путь: если цель достигнута — квест засчитают, если нет — он закроется провалом. Вернуть будет нельзя.' + (ln ? ' Это линия «Хроник»: её засчитывают только с последнего этапа (сейчас этап ' + (ln.n + 1) + ' из ' + ln.m + ').' : '');
  G.UI.confirm(msg, function () {
    var b = QV.begin(st, k); if (!b.ok) { G.UI.toast('Сдать квест нельзя: ' + b.why); return; }
    G.UI.closeModals(); G.UI.send(b.text);
  });
};
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('[data-turnin]'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); G.UI.turnIn(b.getAttribute('data-turnin'));
}, true);
})();
