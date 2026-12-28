// c0_ui: screens (title, AI setup, character creation, game, combat, sheet, journal, saves, settings, credits)
G.UI = { st: null, busy: false, ooc: false, stream: null };
// v0.9.3: the game in hand. Opening another one (a save, «Продолжить», a new hero) drops what the previous one was waiting for — its
// master's turn, its fight — so the old turn can neither finish the new game's fight nor clear its «busy» nor overwrite its save
(function () { var cur = null; Object.defineProperty(G.UI, 'st', { configurable: true, enumerable: true, get: function () { return cur; }, set: function (v) { if (v !== cur) { G.UI.combatDone = null; G.UI.busy = false; G.UI.combatBusy = false; G.UI.stream = null; } cur = v; } }); })();
G.DM.stale = function (st) { return !!G.UI.st && !!st && st !== G.UI.st; };
var $ = function (s, r) { return (r || document).querySelector(s); };
var esc = G.esc;
G.UI.app = function () { return document.getElementById('app'); };
G.DM.onSaveFail = function (slot) { if (G.UI._saveWarned) return; G.UI._saveWarned = true; G.UI.toast('Не удалось сохранить игру: память телефона для сохранений заполнена. Сотри ненужный слот в «Сохранения».', 6000); };
G.UI.toast = function (s, ms) { var d = document.createElement('div'); d.className = 'toast'; d.textContent = s; document.body.appendChild(d); setTimeout(function () { d.remove(); }, ms || 2600); };
G.UI.applyTheme = function () { document.documentElement.setAttribute('data-theme', G.ART.theme()); };
G.UI.applyFs = function () { var fs = G.getJSON('dq_fs', 17); document.documentElement.style.setProperty('--fs', fs + 'px'); };
G.UI.modal = function (title, html, onClose) { var m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="mhead"><h2>' + esc(title) + '</h2><button class="ibtn" data-x>✕</button></div><div class="scroll pad">' + html + '</div>'; document.body.appendChild(m); m.querySelector('[data-x]').onclick = function () { m.remove(); if (onClose) onClose(); }; G.UI.topModal = m; return m; };
G.UI.closeModals = function () { document.querySelectorAll('.modal').forEach(function (m) { m.remove(); }); };
// ---------------- title
G.UI.title = function () {
  G.UI.closeModals(); var auto = G.DM.slotInfo('auto');
  G.UI.app().innerHTML = '<div class="screen"><canvas id="titlec" width="720" height="1280"></canvas><div class="scroll over pad" style="display:flex;flex-direction:column;justify-content:flex-end">' +
    '<div class="center" style="margin-bottom:auto;padding-top:12vh"><h1>Хроники Легенд</h1><div class="orn tt" style="color:var(--acc-hi);text-shadow:0 1px 0 #000,0 0 8px #000">✠ Семь легенд Вельмарки ✠</div><p class="muted" style="color:var(--bone2);font-style:italic;max-width:420px;margin:14px auto;text-shadow:0 1px 2px #000,0 0 10px #000">Семь земель — семь легенд. Какая из них станет твоей, решаешь ты. Мастер ждёт твоего слова.</p></div>' +
    (auto && !auto.broken ? '<button class="btn red" id="bCont">Продолжить — ' + esc(auto.name) + ', ' + esc(auto.cls) + ' ' + auto.lvl + ' ур.</button>' : '') + (auto && auto.broken ? '<p class="muted center" style="color:#d0c4ac;background:rgba(6,6,7,.72);padding:8px 10px;border-radius:8px">Автосохранение повреждено и не загружается. Его можно стереть в «Загрузить».</p>' : '') +
    '<button class="btn" id="bNew">Новая игра</button><button class="btn" id="bLoad">Загрузить</button><button class="btn" id="bAI">Мастер (ИИ)</button><div class="row"><button class="btn ghost" id="bSet">Настройки</button><button class="btn ghost" id="bCred">Титры</button></div></div></div>';
  var cv = $('#titlec'), tk = Math.min(1.5, 720 / Math.max(1, innerWidth), 1400 / Math.max(1, innerHeight)); cv.width = Math.round(innerWidth * tk); cv.height = Math.round(innerHeight * tk); G.ART.title(cv);
  if (auto && !auto.broken) $('#bCont').onclick = function () { G.UI.loadSlot('auto'); };
  $('#bNew').onclick = function () { if (auto && !auto.broken) G.UI.confirm('Новая игра заменит автосохранение героя «' + auto.name + '». Чтобы не потерять его, сначала загрузи героя и сохрани в свободный слот (Меню → Сохранения). Всё равно начать новую игру?', function () { G.CR.start(); }); else G.CR.start(); }; $('#bLoad').onclick = G.UI.saves; $('#bAI').onclick = function () { G.UI.aiSetup(); }; $('#bSet').onclick = G.UI.settings; $('#bCred').onclick = G.UI.credits;
};
G.UI.loadSlot = function (slot) {
  var s = null; try { s = G.DM.load(slot); } catch (e) { s = null; G.UI.toast('Сохранение повреждено и не загружается'); return; }
  if (!s) { G.UI.toast(G.store.get('dq_save_' + slot) ? 'Сохранение повреждено и не загружается' : 'Слот пуст'); return; }
  var prev = G.UI.st; G.UI.st = s; G.UI.closeModals();
  G.UI.gate(function () { try { G.UI.game(); } catch (e) { G.UI.st = prev; G.UI.title(); G.UI.toast('Не удалось открыть сохранение: ' + String(e && e.message || e).slice(0, 80)); return; } if (s.askLook && G.UI.lookEditor) G.UI.lookEditor({ migrate: true }); });
};
// requires key + network before play
G.UI.gate = function (next) {
  var cfg = G.LLM.cfg();
  if (!G.LLM.hasKey(cfg.preset)) return G.UI.needKey('nokey', next);
  if (!G.LLM.online()) return G.UI.needKey('offline', next);
  next();
};
G.UI.needKey = function (why, next) {
  var p = G.LLM.PRESETS[G.LLM.cfg().preset];
  var html = why === 'offline' ? '<h2>Нет связи</h2><p>Мастер этой игры — большая языковая модель в облаке. Чтобы он мог вести историю, телефону нужен интернет (Wi‑Fi или мобильные данные).</p><p class="muted">Игра сохранена — ничего не потеряется.</p>'
    : '<h2>Мастеру нужен ключ</h2><p>Историю ведёт нейросеть в облаке. Для неё нужен <b>твой личный API‑ключ</b> провайдера — он хранится только на этом телефоне и отправляется только выбранному провайдеру.</p><ol><li>Открой сайт провайдера (сейчас выбран <b>' + esc(p.short || p.title) + '</b>) и создай ключ. <b>Бесплатно:</b> Google AI Studio или Mistral, карта не нужна. Для лучшей прозы — платный xAI Grok.</li><li>Для платного провайдера пополни баланс (обычно хватает $5 на много часов игры).</li><li>Вставь ключ в разделе «Мастер (ИИ)» и нажми «Проверить связь».</li></ol>';
  G.UI.app().innerHTML = '<div class="screen paper"><div class="scroll pad">' + html + '<button class="btn red" id="bRetry">Повторить</button>' + (why === 'offline' ? '' : '<button class="btn" id="bBuilt">Играть со встроенным мастером</button><button class="btn" id="bAI">Мастер (ИИ)</button>') + '<button class="btn ghost" id="bBack">В меню</button></div></div>';
  if (why !== 'offline') $('#bBuilt').onclick = function () { var c = G.LLM.cfg(); G.LLM.saveCfg({ preset: 'builtin', base: '', model: '', temp: c.temp }); G.UI.gate(next); };
  $('#bRetry').onclick = function () { G.UI.gate(next); }; if (why !== 'offline') $('#bAI').onclick = function () { G.UI.aiSetup(function () { G.UI.gate(next); }); }; $('#bBack').onclick = G.UI.title;
};
// ---------------- AI setup
G.UI.aiSetup = function (after) {
  var cfg = G.LLM.cfg(), P = G.LLM.PRESETS;
  var opts = Object.keys(P).map(function (k) { return '<option value="' + k + '"' + (k === cfg.preset ? ' selected' : '') + '>' + esc(k === 'builtin' ? P[k].title : 'Свой ключ: ' + P[k].title) + '</option>'; }).join('');
  var m = G.UI.modal('Мастер (ИИ)', '<p class="muted">Игра работает онлайн: историю ведёт облачная модель. По умолчанию играет встроенный мастер — ничего вводить не нужно. Хочешь другого — выбери «Свой ключ» и вставь ключ провайдера (он хранится только на телефоне).</p>' +
    '<label>Мастер</label><select id="aiP">' + opts + '</select><div id="aiNote" class="muted" style="margin:6px 0 10px;font-size:.88em"></div>' +
    '<div id="aiAdv"><label>Модель</label><input type="text" id="aiM" autocomplete="off" spellcheck="false"><label style="margin-top:8px;display:block">Адрес API (base URL)</label><input type="text" id="aiB" autocomplete="off" spellcheck="false">' +
    '<label style="margin-top:8px;display:block">API‑ключ <span id="aiHas" class="chip"></span></label><input type="password" id="aiK" placeholder="вставь ключ сюда" autocomplete="off" spellcheck="false"></div>' +
    '<div class="row"><button class="btn small" id="aiSave">Сохранить</button><button class="btn small" id="aiTest">Проверить связь</button><button class="btn small ghost" id="aiDel">Удалить ключ</button></div>' +
    '<div id="aiRes" class="card" style="display:none"></div><label>Креативность (температура): <b id="aiTv"></b></label><input type="range" id="aiT" min="0.3" max="1.2" step="0.05" style="width:100%">' +
    '<div class="card" id="aiCard"><b>Где взять ключ:</b> <span id="aiUrl"></span><br><span class="muted" style="font-size:.85em">Цена за 1 млн токенов (вход/выход): <span id="aiPrice"></span>. Час игры ≈ 60 запросов ≈ 0,4 млн входных и 0,04 млн выходных токенов.</span></div>' +
    '<div class="card" id="orCard"><b>Подробные сцены 18+</b> <span id="orHas" class="chip"></span><p class="muted" style="font-size:.85em;margin:6px 0">Откровенные сцены согласных взрослых пишут отдельные модели через OpenRouter; без ключа их пишет основной мастер (если его поставщик режет такие тексты — будет затемнение). Если в этой сборке нет встроенного ключа, вставь сюда свой ключ OpenRouter (openrouter.ai → Keys, начинается с sk-or-). Основной мастер не меняется. Ключ хранится только на телефоне и уходит только на openrouter.ai; он же подходит для мастера «Свой ключ: OpenRouter». Сначала пробуются платные модели — они списывают небольшую сумму с баланса OpenRouter; если баланса нет, отвечает бесплатная модель, медленнее.</p>' +
    '<input type="password" id="orK" placeholder="ключ OpenRouter: sk-or-…" autocomplete="off" spellcheck="false"><div class="row"><button class="btn small" id="orSave">Сохранить</button><button class="btn small" id="orTest">Проверить</button><button class="btn small ghost" id="orDel">Удалить</button></div><div id="orRes" class="muted" style="font-size:.85em;margin-top:4px"></div></div>', after);
  var fill = function () { var k = $('#aiP', m).value, p = P[k], c = G.LLM.cfg(); var same = c.preset === k; $('#aiM', m).value = same ? c.model : p.model; $('#aiB', m).value = same ? c.base : p.base; $('#aiB', m).readOnly = k !== 'custom'; $('#aiB', m).style.opacity = k !== 'custom' ? '.6' : ''; $('#aiNote', m).textContent = p.note; var hk = G.LLM.hasKey(k), bi = !!p.builtin; $('#aiAdv', m).style.display = bi ? 'none' : 'block'; $('#aiDel', m).style.display = bi ? 'none' : ''; $('#aiHas', m).textContent = bi ? 'встроенный' : (hk ? 'ключ сохранён' : 'нет ключа'); $('#aiHas', m).className = 'chip ' + (hk ? 'good' : 'bad'); var card = $('#aiCard', m); if (!card.dataset.orig) card.dataset.orig = card.innerHTML; if (bi) card.innerHTML = '<b>Ключ не нужен.</b><br><span class="muted" style="font-size:.85em">Встроенный мастер — Google Gemini на бесплатном уровне, лимит общий для всех игроков и невелик (порядка десятков ходов в день); когда он кончается, включается запасной мастер, попроще. Собственный ключ (бесплатный Google или Mistral — без карты, или платный) даёт отдельный лимит.</span>'; else { card.innerHTML = card.dataset.orig; $('#aiUrl', m).textContent = p.keyUrl || 'свой сервер'; $('#aiPrice', m).textContent = p.free ? 'бесплатно в пределах лимита провайдера (оплата не нужна)' : p.price ? '$' + p.price[0] + ' / $' + p.price[1] + ' (≈ $' + (0.4 * p.price[0] + 0.04 * p.price[1]).toFixed(2) + ' за час)' : '—'; } };
  var save = function () { var k = $('#aiP', m).value; G.LLM.saveCfg({ preset: k, model: $('#aiM', m).value.trim() || P[k].model, base: k === 'custom' ? ($('#aiB', m).value.trim() || P[k].base) : P[k].base, temp: parseFloat($('#aiT', m).value) }); var key = $('#aiK', m).value.trim(); if (key) { G.LLM.setKey(k, key); $('#aiK', m).value = ''; } fill(); };
  $('#aiP', m).onchange = fill; $('#aiT', m).value = cfg.temp; $('#aiTv', m).textContent = cfg.temp; $('#aiT', m).oninput = function () { $('#aiTv', m).textContent = this.value; };
  $('#aiSave', m).onclick = function () { save(); G.UI.toast('Сохранено'); };
  $('#aiDel', m).onclick = function () { G.LLM.clearKey($('#aiP', m).value); fill(); G.UI.toast('Ключ удалён'); };
  $('#aiTest', m).onclick = function () { save(); var r = $('#aiRes', m); r.style.display = 'block'; r.textContent = 'Проверяю…'; var t0 = Date.now(); G.LLM.test().then(function (x) { r.innerHTML = x.ok ? '<b style="color:#a6c69c">Связь есть.</b> ' + (x.model ? (x.model === 'backup' ? 'Отвечает запасной мастер. ' : 'Модель: ' + esc(x.model) + '. ') : '') + 'Ответ: «' + esc((x.text || '').trim().slice(0, 40)) + '» за ' + ((Date.now() - t0) / 1000).toFixed(1) + ' с.' : '<b style="color:#ff7881">Не получилось.</b> ' + esc(G.LLM.explain(x.error)); }); };
  fill();
  // v0.6.3.1: the key for the explicit scenes, stored as the OpenRouter preset's key; the main master stays as it is
  var orFill = function () { var o = G.LLM.orKeyState ? G.LLM.orKeyState() : 'none', h = $('#orHas', m); h.textContent = o === 'own' ? 'твой ключ' : o === 'builtin' ? 'встроенный ключ' : 'нет ключа'; h.className = 'chip ' + (o === 'none' ? 'bad' : 'good'); $('#orDel', m).style.display = o === 'own' ? '' : 'none'; };
  var orSave = function () { var k = $('#orK', m).value.trim(); if (!k) return true; if (!G.LLM.OR_KEY_RE.test(k)) { G.UI.toast('Это не похоже на ключ OpenRouter: он начинается с sk-or-. Ключ не сохранён.'); return false; } G.LLM.setKey('openrouter', k); $('#orK', m).value = ''; orFill(); fill(); G.UI.toast('Ключ для сцен сохранён'); return true; };
  $('#orSave', m).onclick = function () { if (!$('#orK', m).value.trim()) { G.UI.toast('Вставь ключ OpenRouter'); return; } orSave(); };
  $('#orDel', m).onclick = function () { G.LLM.clearKey('openrouter'); orFill(); fill(); $('#orRes', m).textContent = ''; G.UI.toast('Ключ для сцен удалён'); };
  $('#orTest', m).onclick = function () { if (!orSave()) return; var r = $('#orRes', m); if (G.LLM.orKeyState() === 'none') { r.textContent = 'Сначала вставь ключ.'; return; } r.textContent = 'Проверяю… (если ответит бесплатная модель, это может занять до минуты)'; G.LLM.explicitProbe().then(function (x) { r.innerHTML = x.ok ? '<b style="color:#a6c69c">Связь есть.</b> Ответила модель ' + esc(x.model) + (x.free ? ' (бесплатная: платные недоступны — скорее всего, на балансе нет денег; сцены будут медленнее).' : '.') : '<b style="color:#ff7881">Не получилось.</b> ' + esc(G.LLM.explain(x.error)); }); };
  orFill();
};
// ---------------- settings
G.UI.settings = function () {
  var fs = G.getJSON('dq_fs', 17);
  var m = G.UI.modal('Настройки', '<label>Размер текста: <b id="fsv">' + fs + '</b></label><input type="range" id="fs" min="14" max="24" step="1" value="' + fs + '" style="width:100%"><p class="p-dm" style="margin-top:10px">Дождь идёт третий день, холодный и тяжёлый, и вода в колеях красна от глины.</p>' +
    '<button class="btn" id="unc">' + (G.unc() ? 'Без цензуры 18+: включено' : 'Без цензуры 18+: выключено') + '</button><p class="muted" style="margin:2px 0 10px">Включено: сцены близости согласных взрослых пишутся полностью и откровенно, с анатомическими подробностями и без затемнения; жестокость без смягчения. Выключено: затемнение и сдержанная кровь. Запреты (несовершеннолетние, принуждение, беспомощные) действуют всегда.</p>' + (G.LLM.orKeyState && G.LLM.orKeyState() === 'none' ? '<p class="muted" id="orWarn" style="margin:-6px 0 10px;color:#ff8890">Сейчас нет ключа OpenRouter: подробные сцены пишет основной мастер — если его поставщик режет такие тексты, будет затемнение. Ключ OpenRouter даёт модели, которые пишут без отказов: «Мастер (ИИ)» → «Подробные сцены 18+».</p>' : '') + '<button class="btn" id="thm">' + (G.ART.theme() === 'amethyst' ? 'Палитра: аметист' : 'Палитра: кровь') + '</button><p class="muted" style="margin:2px 0 10px">Цвет акцента в интерфейсе, на заставке и в портретах: кроваво-красный или фиолетовый.</p><button class="btn" id="snd">' + (G.AUD.on ? 'Звук: включён' : 'Звук: выключен') + '</button><button class="btn" id="ai">Мастер (ИИ)</button><button class="btn ghost" id="cr">Титры и лицензии</button>');
  $('#fs', m).oninput = function () { $('#fsv', m).textContent = this.value; G.setJSON('dq_fs', +this.value); G.UI.applyFs(); };
  $('#unc', m).onclick = function () { var on = !G.unc(); G.setJSON('dq_unc', on); this.textContent = on ? 'Без цензуры 18+: включено' : 'Без цензуры 18+: выключено'; };
  $('#thm', m).onclick = function () { var t = G.ART.theme() === 'amethyst' ? 'blood' : 'amethyst'; G.setJSON('dq_theme', t); G.UI.applyTheme(); this.textContent = t === 'amethyst' ? 'Палитра: аметист' : 'Палитра: кровь'; var tc = document.getElementById('titlec'); if (tc) G.ART.title(tc); G.UI.redrawArt(); };
  $('#snd', m).onclick = function () { var on = G.AUD.toggle(); this.textContent = on ? 'Звук: включён' : 'Звук: выключен'; };
  $('#ai', m).onclick = function () { G.UI.aiSetup(); }; $('#cr', m).onclick = G.UI.credits;
};
G.UI.credits = function () {
  G.UI.modal('Титры', '<h3>Хроники Легенд — v' + G.VERSION + '</h3><p>Игра, сюжет, мир и код: собственная разработка для Андрея Лавринца (Лаврик). Все иллюстрации и звуки генерируются кодом.</p>' +
    '<h3>18+</h3><p>Игра для взрослых: мрак, насилие и романтика со взрослыми персонажами по обоюдному согласию; ' + (G.unc() ? 'интимные сцены пишутся полностью и откровенно, с анатомическими подробностями (настройка «Без цензуры 18+» включена)' : 'интимные сцены обрываются затемнением (настройка «Без цензуры 18+» выключена)') + '. Принуждения, несовершеннолетних и беспомощных персонажей в таких сценах нет.</p>' +
    '<h3>Правила</h3><p>This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.</p><p class="muted">Названия существ, предметов и мира изменены; использованы только механики SRD 5.1. Вариант «герой‑одиночка» (доп. хиты, Упрямство одиночки) — домашнее правило. Классы, подклассы с пометкой SRD, народы, заклинания и правила мультикласса — из SRD 5.1 (перевод). Подклассы и подрасы с пометкой «ориг.» — оригинальный контент этой игры, не из SRD.</p>' +
    '<h3>Шрифты</h3><p>Alegreya и Alegreya SC — © The Alegreya Project Authors, SIL Open Font License 1.1.</p><h3>Мастер</h3><p>Историю пишет облачная языковая модель: по умолчанию встроенный мастер на Google Gemini (бесплатный уровень), при исчерпании лимита — запасной бесплатный сервис Pollinations; можно подключить и свой ключ провайдера. Тексты твоих ходов отправляются этим сервисам. Механику (кости, хиты, бой) считает сама игра.</p>');
};
// ---------------- saves
G.UI.saves = function () {
  var info = {};
  var rows = G.DM.SLOTS.map(function (s) { var i = info[s] = G.DM.slotInfo(s); return '<div class="card"><b>' + (s === 'auto' ? 'Автосохранение' : 'Слот ' + s.slice(1)) + '</b><br>' + (i && i.broken ? '<span style="color:#cfc3aa">Сохранение повреждено и не загружается.</span>' : i ? esc(i.name) + ', ' + esc(i.cls) + ' ' + i.lvl + ' ур. · ' + esc(i.region) + ' · ход\u00a0' + i.turn + '<br><span class="muted">' + new Date(i.at || 0).toLocaleString('ru-RU') + (i.compact ? ' · сжатое (мало памяти)' : '') + '</span>' : '<span class="muted">пусто</span>') +
    '<div class="row">' + (i && !i.broken ? '<button class="btn small" data-load="' + s + '">Загрузить</button>' : '') + (G.UI.st && s !== 'auto' ? '<button class="btn small" data-save="' + s + '">Сохранить сюда</button>' : '') + (i && (s !== 'auto' || i.broken) ? '<button class="btn small ghost" data-del="' + s + '">Стереть</button>' : '') + '</div></div>'; }).join('');
  var m = G.UI.modal('Сохранения', rows);
  var label = function (s) { var i = info[s]; return i && !i.broken ? '«' + i.name + '», ' + i.lvl + ' ур., ход ' + i.turn : 'повреждённое сохранение'; };
  m.querySelectorAll('[data-load]').forEach(function (b) { b.onclick = function () { G.UI.loadSlot(b.dataset.load); }; });
  m.querySelectorAll('[data-save]').forEach(function (b) { b.onclick = function () { var slot = b.dataset.save, write = function () { var ok = G.DM.save(G.UI.st, slot); G.UI.toast(ok ? 'Сохранено' : 'Не удалось сохранить: не хватает памяти. Сотри ненужный слот и попробуй ещё раз.', ok ? 2600 : 5000); m.remove(); G.UI.saves(); }; if (info[slot]) G.UI.confirm('Перезаписать слот ' + slot.slice(1) + ' (' + label(slot) + ')?', write); else write(); }; });
  m.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { var slot = b.dataset.del; G.UI.confirm('Стереть ' + (slot === 'auto' ? 'автосохранение' : 'слот ' + slot.slice(1)) + ' (' + label(slot) + ')? Это нельзя отменить.', function () { G.store.del('dq_save_' + slot); m.remove(); G.UI.saves(); }); }; });
};
// ---------------- game
G.UI.game = function () {
  var st = G.UI.st; G.UI.closeModals(); G.AUD.start();
  G.UI.app().innerHTML = '<div class="screen"><div id="top"><div id="tAv" title="Лист персонажа" style="flex:none;line-height:0;cursor:pointer"></div><div style="flex:1;min-width:0"><div class="nm" id="tNm"></div><div class="hpbar"><i id="tHp"></i></div></div><div id="tStat" style="font-size:.8em;color:#bcb09b;text-align:right;white-space:nowrap"></div><button class="ibtn" id="bMap" title="Карта">🗺</button><button class="ibtn" id="bSheet" title="Лист">📜</button><button class="ibtn" id="bJour" title="Журнал">📖</button><button class="ibtn" id="bMenu" title="Меню">☰</button></div>' +
    '<div class="scroll" id="sc"><canvas id="vig" width="720" height="270"></canvas><div id="regName" class="tt center" style="margin-top:8px;color:#cfc3aa"></div><div id="story"></div></div><div id="bottom"></div></div>';
  $('#bSheet').onclick = G.UI.sheet; $('#tAv').onclick = G.UI.sheet; $('#bMap').onclick = function () { G.UI.map(); }; $('#bJour').onclick = G.UI.journal; $('#bMenu').onclick = G.UI.menu;
  G.UI.lastRegion = null; G.UI.renderGame(true);
  if (st.combat) { if (G.UI.busy || G.UI.combatDone) { if (!st.combat.over) G.UI.renderCombat(); } else G.UI.resumeFight(); } // v0.9.3: reopened mid-fight
};
G.UI.renderTop = function () { var st = G.UI.st, c = st.pc; if (G.UI.renderAvatar) G.UI.renderAvatar(); $('#tNm').textContent = c.name + ' · ' + G.GN.cls(c) + ' ' + c.lvl + (c.al ? ' · ' + G.AL.SHORT[G.AL.key(c.al)] : '') + (st.div && st.div.rank ? ' · ✦' + st.div.rank : G.PW.standing && st.power ? (G.PW.standing(st).rank ? ' · ♛' + G.PW.standing(st).rank : '') : st.power && st.power.rank ? ' · ♛' + st.power.rank : ''); $('#tHp').style.width = Math.max(0, 100 * c.hp / c.hpMax) + '%'; $('#tStat').innerHTML = '♥ ' + Math.max(0, c.hp) + '/' + c.hpMax + (c.temp ? '+' + c.temp : '') + '<br>КД ' + G.E.ac(c) + ' · ' + c.gold + ' зол.'; };
G.UI.renderGame = function (scroll) {
  var st = G.UI.st; if (!st || !$('#story')) return; G.UI.renderTop();
  if (G.UI.lastRegion !== st.region) { G.UI.lastRegion = st.region; var cv = $('#vig'); G.ART.scene(cv, G.W.regions[st.region].kind, st.region.length + 1); $('#regName').textContent = G.W.regions[st.region].name + (st.place ? ' · ' + st.place : ''); }
  else $('#regName').textContent = G.W.regions[st.region].name + (st.place ? ' · ' + st.place : '');
  var h = st.log.slice(-80).map(G.UI.entry).join('');
  if (G.UI.stream !== null) h += '<p class="p-dm cursor' + (G.UI.stream ? '' : ' wait') + '">' + esc(G.UI.stream || G.UI.waitMsg()) + '</p>';
  if (st.combat && !st.combat.over) h += '<div class="p-sys">' + st.combat.log.slice(-14).map(function (l) { return '<div style="color:' + ({ hit: '#d5cab3', kill: '#cfc3aa', miss: '#79698b', hurt: '#ff8890', heal: '#a6c69c', enemy: '#cfc3aa' }[l.t] || '#beb29d') + '">' + esc(G.GN.fix(st.pc, typeof l === 'string' ? l : l.s)) + '</div>'; }).join('') + '</div>';
  if (st.ended) h += '<div class="card center"><h2>' + esc(G.W.endings[st.ended].name) + '</h2><p>' + esc(G.GN.fix(st.pc, G.W.endings[st.ended].desc)) + '</p><p class="muted">' + G.GN.fix(st.pc, (G.W.endings[st.ended].sandbox ? 'Твоя история завершена — так, как ты её построил.' : 'История завершена. Вельмарка запомнит тебя таким.')) + '</p><button class="btn" id="bEndMenu">В главное меню</button></div>';
  $('#story').innerHTML = h;
  if ($('#bEndMenu')) $('#bEndMenu').onclick = G.UI.title;
  document.querySelectorAll('[data-retry]').forEach(function (b) { b.onclick = G.UI.retry; }); if (G.UI.npcBind) G.UI.npcBind($('#story') || document);
  if (!st.combat || st.combat.over) G.UI.renderInput();
  var sc = $('#sc'); if (scroll !== false) requestAnimationFrame(function () { sc.scrollTop = sc.scrollHeight; });
  if (G.UI.skillPoll) G.UI.skillPoll();
};
G.UI.entry = function (l) {
  var chips = (l.chips || []).map(function (c) { return '<span class="chip' + (/^−|потер|хуже|ПРОВАЛ|не хват|провален/.test(c) ? ' bad' : /УРОВЕНЬ|ВЕХА|\+/.test(c) ? ' good' : '') + '">' + esc(G.GN.fix(G.UI.st && G.UI.st.pc, G.N.fixText(c))) + '</span>'; }).join('');
  switch (l.t) {
    case 'dm': return '<p class="p-dm">' + esc(G.GN.fix(G.UI.st && G.UI.st.pc, G.N.fixText(l.s))) + '</p>' + (l.bk ? '<div class="bkline">· запасной мастер подхватил ход — бесплатный лимит исчерпан ·</div>' : '') + (chips ? '<div style="margin:-6px 0 12px">' + chips + '</div>' : '');
    case 'pl': return '<div class="p-pl">' + esc(l.s) + '</div>';
    case 'roll': return '<div class="p-roll">🎲 ' + esc(l.s).replace(/(УСПЕХ)/, '<b class="ok">$1</b>').replace(/(ПРОВАЛ)/, '<b class="no">$1</b>') + '</div>';
    case 'npc': return G.UI.npcIntro(l);
    case 'oocq': return '<div class="p-oocq">❓ ' + esc(l.s) + '</div>';
    case 'ooc': return '<div class="p-ooc"><b>Мастер (вне игры):</b> ' + esc(l.s) + '</div>';
    case 'err': return '<div class="card"><b style="color:#ff7881">Мастер не ответил.</b> ' + esc(l.s) + '<button class="btn small red" data-retry>Повторить</button></div>';
    default: return '<div class="p-sys">' + esc(G.N.fixText(l.s)) + (chips ? '<br>' + chips : '') + '</div>';
  }
};
G.UI.renderInput = function () {
  var st = G.UI.st, b = $('#bottom'); if (!b) return;
  if (st.ended) { b.innerHTML = '<button class="btn" id="bT">В меню</button>'; $('#bT').onclick = G.UI.title; return; }
  var scn = st.scene ? '<div id="scenebar" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;font-size:.82em;opacity:.85;border-top:1px solid rgba(207,195,170,.25)"><span>❦ сцена близости · ход ' + (st.scene.n + 1) + '/' + G.SC.CAP + '</span><button class="btn small ghost" id="bEndSc"' + (G.UI.busy ? ' disabled' : '') + '>Завершить</button></div>' : '';
    var trb = (!st.scene && !st.pendingRoll && G.TR.here(st).length) ? '<div id="tradebar" style="display:flex;align-items:center;gap:8px;padding:2px 8px;font-size:.8em"><span class="muted" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Здесь торгуют: ' + G.TR.here(st).map(function (k) { return esc(G.TR.def(st, k).name); }).join(', ') + '</span><button class="btn small" id="bTrade"' + (G.UI.busy ? ' disabled' : '') + '>🛒 Торговать</button></div>' : '';
    var tvb = (!st.scene && !st.pendingRoll && st.travelHint && G.MAP.NODES[st.travelHint] && G.MAP.here(st) !== st.travelHint) ? '<div id="travelbar" style="display:flex;align-items:center;gap:8px;padding:2px 8px;font-size:.8em"><span class="muted" style="flex:1;min-width:0">Мастер ведёт тебя в «' + esc(G.MAP.label(st, st.travelHint)) + '»? Решай сам.</span><button class="btn small" id="bTravelHint">🗺 Путь</button><button class="btn small ghost" id="bTravelNo">✕</button></div>' : '';
    b.innerHTML = scn + (st.pendingRoll ? G.UI.rollCardHtml(st) : tvb + trb) + '<div id="inrow"><button class="ibtn tog' + (G.UI.ooc ? ' on' : '') + '" id="bOoc" title="Вопрос мастеру вне игры">?</button><textarea id="inp" rows="1" enterkeyhint="send" placeholder="' + (G.UI.busy ? 'Мастер пишет…' : st.scene ? 'Опиши, что делаешь…' : G.UI.ooc ? 'Вопрос мастеру вне игры…' : 'Опиши, что делаешь…') + '"' + (G.UI.busy ? ' disabled' : '') + '></textarea><button class="ibtn tog" id="bRegen" title="Переписать ответ мастера"' + (G.UI.busy || !st.undo || st.scene ? ' disabled' : '') + '>↻</button><button class="send" id="bSend"' + (G.UI.busy ? ' disabled' : '') + '>➤</button></div>';
    var inp = $('#inp'); if (st.failedInput && !G.UI.busy) { inp.value = st.failedInput; }
  inp.oninput = function () { inp.style.height = 'auto'; inp.style.height = Math.min(120, inp.scrollHeight) + 'px'; };
  $('#bSend').onclick = function () { G.UI.send(inp.value); };
  inp.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); G.UI.send(inp.value); } };
  if ($('#bTravelHint')) { $('#bTravelHint').onclick = function () { G.UI.map(st.travelHint); }; $('#bTravelNo').onclick = function () { st.travelHint = null; G.UI.renderGame(); }; }
  G.UI.bindRollCard(); if ($('#bTrade')) $('#bTrade').onclick = function () { var l = G.TR.here(st); if (l.length === 1) { st.shopOpen = l[0]; G.UI.trade(l[0]); } else G.UI.tradeChoose(); };
  $('#bOoc').onclick = function () { G.UI.ooc = !G.UI.ooc; G.UI.renderInput(); };
  $('#bRegen').onclick = G.UI.regen;
  if ($('#bEndSc')) $('#bEndSc').onclick = function () { G.UI.send('/завершить'); };
};
G.UI.wait = false;
G.UI.powerLine = function (st) { var pw = st.power || G.PW.make(), dv = st.div || G.DV.make(), a = []; a.push('Ранг: ' + (pw.rank ? G.PW.RANK[pw.rank] : 'никто')); if (pw.titles.length) a.push('Титулы: ' + esc(pw.titles.map(function (t) { return t.name || t; }).join(', '))); if (pw.territory.length) a.push('Земли: ' + esc(pw.territory.join(', '))); if (pw.org) a.push(G.PW.ORG[pw.org.kind] + ' «' + esc(pw.org.name) + '»'); a.push('Сторонники ' + pw.followers + ' · казна ' + pw.treasury + ' · влияние ' + pw.influence + '/100'); if (dv.rank) a.push('✦ ' + G.DV.RANKS[dv.rank]); return a.join('<br>'); };
G.UI.waitMsg = function () { return (G.UI.wait || G.UI.scene) ? 'Мастер переводит дух…' : 'Мастер размышляет…'; };
G.LLM.status = function (k) { G.UI.wait = (k === 'wait'); G.UI.scene = (k === 'scene'); if (k === 'scene') { var c0 = document.querySelector('#story .cursor'); if (c0 && !G.UI.stream) c0.textContent = G.UI.waitMsg(); } else if (k === 'ok') { var c1 = document.querySelector('#story .cursor.wait'); if (c1 && !G.UI.stream) c1.textContent = G.UI.waitMsg(); } var cur = document.querySelector('#story .cursor.wait'); if (cur) cur.textContent = G.UI.waitMsg(); };
G.UI.hooks = function () {
  var st0 = G.UI.st, live = function () { return G.UI.st === st0; }, never = function () { return new Promise(function () {}); }; // v0.9.3
  return { llm: function (m, o, onD) { if (!live()) return never(); return G.LLM.chat(m, Object.assign({}, o, { onDelta: onD })); },
    onStream: function (t) { if (!live()) return; G.UI.stream = t; var s = $('#story'); if (!s) return; var cur = s.querySelector('.cursor'); if (cur) { cur.textContent = t || G.UI.waitMsg(); cur.className = 'p-dm cursor' + (t ? '' : ' wait'); var sc = $('#sc'); sc.scrollTop = sc.scrollHeight; } else G.UI.renderGame(); },
    onRoll: function (roll) { if (!live()) return never(); G.UI.stream = null; G.UI.renderGame(); return G.DICE.show(roll).then(function () { G.UI.stream = ''; }); },
    onCombat: function () { if (!live()) return never(); G.UI.stream = null; return new Promise(function (res) { G.UI.combatDone = { st: st0, res: res }; G.UI.renderGame(); G.UI.renderCombat(); }); },
    onUpdate: function () { if (live()) G.UI.renderGame(); } };
};
G.UI.send = async function (text) {
  var st = G.UI.st; text = String(text || '').trim(); if (!text || G.UI.busy) return;
  if (!G.LLM.online()) { st.failedInput = text; G.UI.needKey('offline', G.UI.game); return; }
  st.failedInput = null; G.UI.busy = true; G.UI.stream = ''; G.UI.renderGame();
  var r;
  try { r = G.UI.ooc ? await G.DM.ooc(st, text, G.UI.hooks()) : await G.DM.player(st, text, G.UI.hooks()); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; }
  if (G.UI.st !== st) return; // v0.9.3: another game was opened meanwhile
  G.UI.busy = false; G.UI.stream = null;
  if (!r.ok && /NO_KEY/.test(r.error || '')) { G.UI.needKey('nokey', G.UI.game); return; }
  if (!r.ok) { st.log.push({ t: 'err', s: G.LLM.explain(r.error) }); }
  else st.log = st.log.filter(function (l) { return l.t !== 'err'; });
  G.DM.autosave(st); G.UI.renderGame();
};
G.UI.retry = async function () { var st = G.UI.st; if (G.UI.busy) return; st.log = st.log.filter(function (l) { return l.t !== 'err'; }); if (st.needContinue) { if (!G.LLM.online()) { G.UI.needKey('offline', G.UI.game); return; } G.UI.busy = true; G.UI.stream = ''; G.UI.renderGame(); var r; try { r = await G.DM.continue(st, G.UI.hooks()); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; } if (G.UI.st !== st) return; G.UI.busy = false; G.UI.stream = null; if (!r.ok) st.log.push({ t: 'err', s: G.LLM.explain(r.error) }); G.DM.autosave(st); G.UI.renderGame(); } else if (st.failedInput) G.UI.send(st.failedInput); else G.UI.renderGame(); };
G.UI.regen = async function () { var st = G.UI.st; if (G.UI.busy || !st.undo) return; if (!G.LLM.online()) { G.UI.needKey('offline', G.UI.game); return; } G.UI.busy = true; G.UI.stream = ''; G.UI.renderGame(); var r; try { r = await G.DM.regenerate(st, G.UI.hooks()); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; } if (G.UI.st !== st) return; G.UI.busy = false; G.UI.stream = null; if (!r.ok) st.log.push({ t: 'err', s: G.LLM.explain(r.error || 'нет ответа') }); G.DM.autosave(st); G.UI.renderGame(); };
// v0.9.3: a fight nobody waits for (the game was reopened mid-fight, or the fight was won after that) is played to the end and closed
// the normal way: the outcome, XP and loot are counted, the master narrates it, and the map no longer says «идёт бой»
G.UI.resumeFight = async function () {
  var st = G.UI.st; if (!st || !st.combat || G.UI.busy || st.ended) return;
  G.UI.busy = true; G.UI.stream = null; var r;
  try { r = await G.DM.resumeFight(st, G.UI.hooks()); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; }
  if (G.UI.st !== st) return;
  G.UI.busy = false; G.UI.stream = null;
  if (!r.ok && r.error && !r.open) st.log.push({ t: 'err', s: G.LLM.explain(r.error) });
  G.DM.autosave(st); G.UI.renderGame(); if (st.combat && !st.combat.over && !G.UI.combatDone) G.UI.renderCombat();
};
// ---------------- combat
G.UI.tgt = 0;
// v0.5.3: combat buttons of v0.5.1 restored (attack, spell, inventory, talk, flee, end turn, death save, class features, tap-to-target) plus the typed input of v0.5.2.
G.UI.renderCombat = function () {
  var st = G.UI.st, cb = st.combat, c = st.pc, b = $('#bottom'); if (!cb || !b) return;
  if (cb.over) { var done = G.UI.combatDone; b.innerHTML = ''; if (done && done.st === st) { G.UI.combatDone = null; done.res(); } else if (!G.UI.busy) { G.UI.combatDone = null; setTimeout(G.UI.resumeFight, 0); } return; } // v0.9.3: nobody waits (reopened mid-fight) → G.UI.resumeFight
  var al = G.C.alive(cb); if (!cb.enemies[G.UI.tgt] || cb.enemies[G.UI.tgt].dead || cb.enemies[G.UI.tgt].fled) G.UI.tgt = cb.enemies.indexOf(al[0]);
  var en = cb.enemies.map(function (e, i) { return '<div class="enemy' + (i === G.UI.tgt ? ' tg' : '') + (e.dead || e.fled ? ' dead' : '') + '" data-t="' + i + '"><canvas width="88" height="88" data-look="' + G.R.MONSTERS[e.key].look + '" data-hurt="' + (e.hp < e.max / 2 ? 1 : 0) + '"></canvas><div style="flex:1"><div>' + esc(e.name) + (e.dead ? ' ✝' : e.fled ? ' (бежал)' : '') + (e.cond.length ? ' <span class="chip">' + e.cond.map(function (k) { return G.R.CONDITIONS[k]; }).join(',') + '</span>' : '') + '</div><div class="hpbar"><i style="width:' + (100 * Math.max(0, e.hp) / e.max) + '%"></i></div></div><div class="muted" style="font-size:.8em">КД ' + e.ac + '</div></div>'; }).join('');
  var btns;
  if (G.C.playerDown(st)) btns = '<button class="red" id="cDeath" style="grid-column:span 3">Спасбросок от смерти (' + c.deathSaves.s + '✓ ' + c.deathSaves.f + '✗)</button>';
  else {
    var bonus = [];
    if (c.res.secondWind && !cb.bonusUsed) bonus.push('<button data-f="secondWind">Второе дыхание</button>');
    if (c.cls === 'rogue' && c.lvl >= 2 && !cb.bonusUsed) bonus.push('<button data-f="hide">Спрятаться (бонус)</button>');
    if (c.res.actionSurge && cb.actionUsed) bonus.push('<button data-f="actionSurge">Всплеск действий</button>');
    var main = cb.actionUsed ? [] : ['<button class="red" id="cAtk">Атака</button>', (G.CL.isCaster(c) && (c.cantrips.length || c.spells.length) ? '<button id="cSpell">Заклинание</button>' : ''), '<button id="cItem">Инвентарь</button>', (c.res.channel && G.CL.lv(c, 'cleric') >= 2 ? '<button data-f="turnUndead">Изгнать нежить</button>' : ''), (c.cls === 'rogue' && c.lvl < 2 ? '<button data-f="hide">Спрятаться</button>' : ''), '<button data-f="dodge">Уклонение</button>', '<button id="cTalk">Переговоры</button>', '<button id="cFlee">Бежать</button>']; var xb = G.CL.buttons(st); main = main.concat(cb.actionUsed ? [] : xb.main); bonus = bonus.concat(xb.bonus).concat(xb.free);
    btns = main.concat(bonus).filter(Boolean).join('') + (cb.actionUsed ? '<button id="cInv">Инвентарь</button>' : '') + (cb.actionUsed || bonus.length ? '<button id="cEnd" style="grid-column:span 3">Завершить ход</button>' : '');
  }
  b.innerHTML = '<div class="tt" style="font-size:.85em;color:#cfc3aa">Раунд ' + cb.round + (cb.hidden ? ' · ты в тени' : '') + '</div><div style="max-height:22vh;overflow:auto">' + en + '</div><div class="cbtn">' + btns + '</div><div id="inrow" style="margin-top:6px"><textarea id="cinp" rows="1" placeholder="' + (G.C.playerDown(st) ? 'Или напиши что угодно — спасбросок от смерти' : 'Или опиши, что делаешь…') + '"></textarea><button class="send" id="cSend">➤</button></div>';
  b.querySelectorAll('canvas[data-look]').forEach(function (cv, i) { G.ART.enemy(cv, cv.dataset.look, cb.enemies[i] && cb.enemies[i].hp < cb.enemies[i].max / 2); });
  b.querySelectorAll('[data-t]').forEach(function (d) { d.onclick = function () { G.UI.tgt = +d.dataset.t; G.UI.renderCombat(); }; });
  var after = async function (rolls) { G.UI.renderGame(false); if (rolls && rolls.length) { await G.DICE.show(rolls[0], { fast: true }); if (rolls.some(function (r) { return r.success; })) G.AUD.hit(); } G.UI.combatStep(); };
  if ($('#cDeath')) $('#cDeath').onclick = async function () { var r = G.C.deathTurn(st); G.UI.renderGame(false); await G.DICE.show(r[0]); G.UI.combatStep(true); };
  if ($('#cAtk')) $('#cAtk').onclick = function () { var ws = G.E.weapons(c); if (ws.length <= 1) return after(G.C.attack(st, G.UI.tgt, 0)); G.UI.pick('Чем бить?', ws.map(function (w, i) { var s = G.E.weaponStats(c, w); return [s.name + ' (' + G.sgn(s.hit) + ', ' + s.dice + G.sgn(s.mod) + ')', i]; }), function (i) { after(G.C.attack(st, G.UI.tgt, i)); }); };
  if ($('#cSpell')) $('#cSpell').onclick = function () { var list = c.cantrips.concat(c.spells).filter(function (s) { return G.R.SPELLS[s].t !== 'util' || G.R.SPELLS[s].fx === 'flee'; }); G.UI.pick('Заклинание (ячейки: ' + (c.slots.join('/') || '—') + ')', list.map(function (s) { var sp = G.R.SPELLS[s]; return [sp.name + (sp.lvl ? ' (' + sp.lvl + ' круг)' : ' (заговор)') + (sp.bonus ? ' — бонус' : ''), s, !G.C.canCast(c, s)]; }), function (s) { var bonusSp = G.R.SPELLS[s].bonus; var r = G.C.cast(st, s, G.UI.tgt); if (bonusSp && !cb.over) { G.UI.renderGame(false); G.UI.renderCombat(); if (r.length) G.DICE.show(r[0], { fast: true }); return; } after(r); }); };
  var openInv = function () {
    var canAct = !cb.actionUsed;
    var rows = c.inv.map(function (it, i) { var d = G.R.ITEMS[it.id], usable = !!(d && (d.kind === 'potion' || d.kind === 'throw' || (d.charges && it.eq))); return { it: it, i: i, d: d, usable: usable }; });
    var html = rows.length ? rows.map(function (x) {
      var nm = G.UI.itemNameHtml(x.it, x.i) + (x.it.qty > 1 ? ' ×' + x.it.qty : '') + (x.it.eq ? ' <span class="chip good">надето</span>' : '');
      var inf = G.N.itemInfo(x.it), desc = '<br><span class="muted" style="font-size:.8em">' + esc(G.N.statLine(x.it)) + '</span><br><span class="muted" style="font-size:.78em">' + esc(inf.what.length > 90 ? inf.what.slice(0, 88).replace(/\s+\S*$/, '') + '…' : inf.what) + '</span>';
      var btn = x.usable ? (canAct ? '<button class="btn small" data-cuse="' + x.i + '">' + (x.d.kind === 'throw' ? 'Метнуть' : x.d.kind === 'potion' ? 'Выпить' : 'Использовать') + '</button>' : '<span class="muted" style="font-size:.8em">действие потрачено</span>') : (x.d && x.d.kind === 'weapon' ? '<span class="muted" style="font-size:.8em">оружие — через «Атака»</span>' : '<span class="muted" style="font-size:.8em">только осмотр</span>');
      return '<div class="invrow" data-inv="' + x.i + '" style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding:8px 4px;border-bottom:1px solid #28232e"><div style="flex:1">' + nm + desc + '</div><div>' + btn + '</div></div>';
    }).join('') : '<p class="muted">Сумка пуста.</p>';
    var m = G.UI.modal('Инвентарь' + (canAct ? '' : ' (действие в этом ходу уже потрачено)'), html + '<p class="muted" style="font-size:.8em;margin-top:8px">Золото: ' + c.gold + '</p>');
    G.UI.bindItemInfo(m, c);
    m.querySelectorAll('[data-cuse]').forEach(function (x) { x.onclick = function () { m.remove(); after(G.C.useItem(st, +x.dataset.cuse, G.UI.tgt)); }; });
  };
  if ($('#cItem')) $('#cItem').onclick = openInv;
  if ($('#cInv')) $('#cInv').onclick = openInv;
  if ($('#cTalk')) $('#cTalk').onclick = function () { G.UI.pick('Как говорить?', [['Убеждение ' + G.sgn(G.E.skillMod(c, 'persuasion')), 'persuasion'], ['Запугивание ' + G.sgn(G.E.skillMod(c, 'intimidation')), 'intimidation'], ['Обман ' + G.sgn(G.E.skillMod(c, 'deception')), 'deception']], function (s) { after(G.C.talk(st, s)); }); };
  if ($('#cFlee')) $('#cFlee').onclick = function () { after(G.C.flee(st)); };
  if ($('#cEnd')) $('#cEnd').onclick = function () { G.C.endPlayerTurn(st); G.UI.renderGame(false); G.UI.renderCombat(); };
  b.querySelectorAll('[data-f]').forEach(function (x) { x.onclick = function () { var f = x.dataset.f, r = G.C.feature(st, f, G.UI.tgt); if (f === 'secondWind' || f === 'hide' && c.lvl >= 2 || f === 'actionSurge' || G.CL.isBonus(f)) { G.UI.renderGame(false); G.UI.renderCombat(); if (r.length) G.DICE.show(r[0], { fast: true }); return; } after(r); }; });
  var ci = $('#cinp');
  if (ci) {
    ci.oninput = function () { ci.style.height = 'auto'; ci.style.height = Math.min(120, ci.scrollHeight) + 'px'; };
    ci.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); G.UI.combatTyped(ci.value); } };
    $('#cSend').onclick = function () { G.UI.combatTyped(ci.value); };
  }
};
G.UI.combatTyped = async function (text) {
  var st = G.UI.st, cb = st.combat; text = String(text || '').trim(); if (!cb || cb.over || !text || G.UI.combatBusy) return;
  G.UI.combatBusy = true;
  st.log.push({ t: 'pl', s: text });
  var res;
  try { res = G.C.typed(st, text, G.UI.tgt); } catch (e) { res = { rolls: [], acted: false }; G.C.log(cb, 'sys', 'Не понял боевую команду. ' + G.C.HELP); }
  G.UI.renderGame(false);
  var rolls = res.rolls || [];
  if (rolls.length) { await G.DICE.show(rolls[0], { fast: true }); if (rolls.some(function (r) { return r.success; })) G.AUD.hit(); }
  G.UI.combatBusy = false;
  if (!cb.over && res.acted && !G.C.playerDown(st) && G.ZN.shouldEnd(st)) G.C.endPlayerTurn(st);
  G.DM.autosave(st);
  G.UI.renderTop(); G.UI.renderGame(false); G.UI.renderCombat();
};
G.UI.combatStep = function (death) {
  var st = G.UI.st, cb = st.combat; if (!cb) return;
  if (!death && !cb.over && G.ZN.shouldEnd(st)) G.C.endPlayerTurn(st);
  G.UI.renderTop(); G.UI.renderGame(false); G.UI.renderCombat();
};
G.UI.pick = function (title, items, cb) { var m = G.UI.modal(title, items.map(function (it, i) { return '<button class="btn" data-i="' + i + '"' + (it[2] ? ' disabled' : '') + '>' + esc(it[0]) + '</button>'; }).join('')); m.querySelectorAll('[data-i]').forEach(function (b) { b.onclick = function () { m.remove(); cb(items[+b.dataset.i][1]); }; }); };
// ---------------- sheet / journal / menu
G.UI.sheet = function () {
  var st = G.UI.st, c = st.pc, R = G.R, cls = R.CLASSES[c.cls];
  var ab = R.ABIL.map(function (a) { return '<div><span class="muted" style="font-size:.75em">' + R.ABIL_RU[a] + '</span><b>' + c.abil[a] + '</b>' + G.sgn(G.E.abilMod(c, a)) + ' · спас ' + G.sgn(G.E.saveMod(c, a)) + '</div>'; }).join('');
  var sk = G.UI.skillRows(c);
  var inv = c.inv.map(function (it, i) { var d = R.ITEMS[it.id], eqable = d && G.IS.equipable(it), use = d && ((d.kind === 'potion' && !st.combat) || (d.charges && it.eq && !st.combat)), offOk = d && d.kind === 'weapon' && (d.props || []).indexOf('light') >= 0 && !it.eq; return '<tr><td>' + G.UI.itemNameHtml(it, i) + (it.qty > 1 ? ' ×' + it.qty : '') + (it.eq ? ' <span class="chip good">' + esc(G.R.SLOT_RU[it.slot] || 'надето') + '</span>' : '') + (it.stolen ? ' <span class="chip bad">краденое</span>' : '') + (it.quest ? ' <span class="chip" title="Квестовый предмет">📜 ' + esc(G.QI.title(st, it.quest) || 'задание') + '</span>' : '') + '<br><span class="muted" style="font-size:.78em">' + esc(G.N.statLine(it)) + '</span>' + (eqable && !it.eq ? G.UI.cmpHtml(c, it) : '') + '</td><td style="text-align:right">' + (eqable && !it.eq && !st.combat ? '<button class="btn small" data-eq="' + i + '">Надеть</button>' : '') + (offOk && !st.combat ? '<button class="btn small" data-off="' + i + '">Во 2-ю руку</button>' : '') + (eqable && it.eq && !st.combat ? '<button class="btn small" data-uneq="' + i + '">Снять</button>' : '') + (use ? '<button class="btn small" data-use="' + i + '">' + (d.charges ? 'Использовать' : 'Выпить') + '</button>' : '') + '</td></tr>'; }).join('');
  var spells = G.CL.isCaster(c) ? '<h3>Заклинания</h3><p>Ячейки: ' + (c.slotsMax.length ? c.slots.map(function (v, i) { return (i + 1) + ' кр.: ' + v + '/' + c.slotsMax[i]; }).join(', ') : 'пока нет') + ' · СЛ ' + G.E.spellDC(c) + ' · атака ' + G.sgn(G.E.spellAtk(c)) + (c.pact && c.pact.max ? ' · договор ' + c.pact.cur + '/' + c.pact.max + ' (' + c.pact.lvl + ' кр.)' : '') + '</p>' + G.UI.clSpellBox(c) + '<p>' + c.cantrips.concat(c.spells).map(function (s) { var sp = R.SPELLS[s]; return '<span class="chip">' + sp.name + (sp.lvl ? ' ' + sp.lvl : '') + '</span>'; }).join('') + '</p>' : '';
  var feats = G.UI.clFeats(c);
  var res = G.CL.resLine(c); res.push('Упрямство одиночки (домашнее правило соло-героя, не расовая черта): ' + (c.res.resolve ? 'готово' : 'потрачено'));
  var xpN = G.E.nextXP(c), pw = st.power || G.PW.make(), dv = st.div || G.DV.make();
  var extra = '<h3>Мировоззрение</h3><p>' + (c.al ? G.AL.name(c.al) + ' <span class="muted">(закон/хаос ' + G.sgn(c.al.lc) + ', добро/зло ' + G.sgn(c.al.ge) + '; начато: ' + G.AL.LIST[c.al.start] + ')</span>' : '—') + (c.oath ? '<br>Клятва «' + esc(c.oath.name) + '»: ' + (G.AL.oathKept(c) ? 'держится' : 'нарушена') : '') + '</p>' + ((c.epic || []).length ? '<h3>Эпические дары</h3><ul>' + c.epic.map(function (k) { return '<li>' + esc((G.EP.BOONS.filter(function (b) { return b.id === k; })[0] || { name: k }).name) + '</li>'; }).join('') + '</ul>' : '') + (pw.rank || pw.followers || pw.org || dv.rank || dv.worshippers ? '<h3>Власть</h3><p>' + G.UI.powerLine(st) + '</p>' : '');
  var m = G.UI.modal('Лист персонажа', '<h2>' + esc(c.name) + '</h2><p>' + esc(G.CL.raceName(c)) + ' · ' + G.GN.cls(c) + ' ' + c.lvl + ' ур. · ' + G.GN.bg(c) + '</p><div class="grid3" style="margin:8px 0"><div class="card center">♥ ' + Math.max(0, c.hp) + '/' + c.hpMax + '</div><div class="card center">КД ' + G.E.ac(c) + '</div><div class="card center">Опыт ' + c.xp + (xpN ? '/' + xpN : '') + '</div></div>' +
    '<p>Бонус мастерства ' + G.sgn(G.E.profB(c)) + ' · Кости хитов: ' + G.CL.hdLine(c) + ' · Золото: ' + c.gold + (c.cond.length ? ' · Состояния: ' + c.cond.map(function (k) { return R.CONDITIONS[k]; }).join(', ') : '') + '</p><p class="muted">' + res.join(' · ') + '</p>' +
    extra + G.UI.clBox(c, st) + '<h3>Внешность</h3><div style="display:flex;gap:14px;align-items:flex-start"><div class="pxframe" data-pxzoom style="cursor:zoom-in;margin:6px;flex:0 0 auto">' + G.AP.svg(c) + '</div><p style="font-size:.9em;margin:0;flex:1">' + esc(G.GN.LIST[G.GN.of(c)]) + ' · ' + esc(G.AP.describe(c)) + '<br><button class="btn small" id="bLook" style="margin-top:8px">✎ Изменить внешность</button>' + (!st.combat ? ' <button class="btn small" id="bWard" style="margin-top:8px">👘 Гардероб</button>' : '') + (G.UI.workshop && !st.combat ? ' <button class="btn small" id="bMx" style="margin-top:8px">✦ Мастерская</button>' : '') + '</p></div>' + (G.UI.partyBox ? G.UI.partyBox(st, true) : '') + '<div class="abil">' + ab + '</div><h3>Навыки</h3>' + (G.SK.pending(c).any ? '<p><button class="btn small red" id="bUps">★ Улучшения героя: ' + (G.SK.pending(c).asi + G.SK.pending(c).pts + (G.SK.pending(c).cl || 0)) + '</button></p>' : (G.SK.ready(c).length ? '<p class="muted" style="font-size:.85em">Практика полна: ' + G.SK.ready(c).map(function (k) { return R.SKILLS[k][0]; }).join(', ') + ' — улучшение придёт на следующем уровне.</p>' : '')) + '<p class="muted" style="font-size:.82em;margin:0 0 4px">Нажми на навык: описание, практика, наставник. ○ нет владения · ● владение · ◆ мастерство</p><table class="st">' + sk + '</table>' + spells + G.UI.slotsHtml(c) + '<h3>Снаряжение</h3><table class="st">' + inv + '</table><h3>Умения</h3><ul>' + feats.join('') + R.RACES[c.race].traits.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '<li>' + esc((R.bgOf ? R.bgOf(c) : R.BACKGROUNDS[c.bg]).feature || '') + '</li></ul>' +
    (!st.combat ? '<div class="row"><button class="btn small" id="rShort">Короткий отдых</button><button class="btn small" id="rLong">Долгий отдых</button></div><p class="muted" style="font-size:.8em">Отдых — это действие в мире: мастер решит, удалось ли отдохнуть спокойно.</p>' : ''));
  G.UI.bindSkillRows(m); G.UI.bindItemInfo(m, c); G.UI.clBind(m, st); if (m.querySelector('#bUps')) m.querySelector('#bUps').onclick = function () { m.remove(); G.UI.levelUps(); };
  if (m.querySelector('#bLook')) m.querySelector('#bLook').onclick = function () { m.remove(); G.UI.lookEditor({ fromSheet: true }); };
  if (m.querySelector('#bWard')) m.querySelector('#bWard').onclick = function () { m.remove(); G.UI.wardrobe(); }; if (m.querySelector('#bMx')) m.querySelector('#bMx').onclick = function () { m.remove(); G.UI.workshop(); };
  m.querySelectorAll('[data-eq]').forEach(function (b) { b.onclick = function () { var r = G.IS.equip(c, +b.dataset.eq); if (!r.ok) { G.UI.toast(r.why); return; } G.DM.autosave(st); m.remove(); G.UI.sheet(); G.UI.renderTop(); }; });
  m.querySelectorAll('[data-off]').forEach(function (b) { b.onclick = function () { var r = G.IS.equip(c, +b.dataset.off, 'off'); if (!r.ok) { G.UI.toast(r.why); return; } G.DM.autosave(st); m.remove(); G.UI.sheet(); G.UI.renderTop(); }; });
  m.querySelectorAll('[data-uneq]').forEach(function (b) { b.onclick = function () { G.IS.unequip(c, c.inv[+b.dataset.uneq]); G.DM.autosave(st); m.remove(); G.UI.sheet(); G.UI.renderTop(); }; });
  m.querySelectorAll('[data-use]').forEach(function (b) { b.onclick = function () { var it = c.inv[+b.dataset.use], d = R.ITEMS[it.id]; if (d.charges) { var tx = G.IS.useCharge(c, it); st.log.push({ t: 'sys', s: tx || (d.name + ': зарядов нет') }); G.DM.autosave(st); m.remove(); G.UI.sheet(); G.UI.renderGame(); return; } var h = d.heal ? G.roll(d.heal).total : 0; G.E.heal(c, h); if (d.cures) G.E.delCond(c, d.cures); G.E.removeItem(c, it.id, 1); st.log.push({ t: 'sys', s: 'Ты пьёшь: ' + d.name + (h ? ' (+' + h + ' хитов)' : '') }); m.remove(); G.UI.sheet(); G.UI.renderGame(); }; });
  if ($('#rShort', m)) $('#rShort', m).onclick = function () { m.remove(); G.UI.send('Делаю короткий привал: перевязываю раны и перевожу дух (около часа).'); };
  if ($('#rLong', m)) $('#rLong', m).onclick = function () { m.remove(); G.UI.send('Ищу безопасное место и устраиваюсь на долгий отдых до утра.'); };
};
// v0.6.1.2: quest cards — description, who gave it, where and when, progress notes, carried quest items, outcome; finished quests fold away
G.UI.questCard = function (st, k) {
  var x = st.quests[k], title = G.N.isId(x.title) ? G.N.humanize(x.title) : x.title, act = x.state === 'active', icon = { active: '➤', done: '✔', failed: '✗' }[x.state] || '•';
  var meta = [x.giver ? 'от: ' + esc(x.giver) : '', x.where ? esc(x.where) : '', x.day ? 'день ' + x.day + (x.endDay && !act ? '–' + x.endDay : '') : ''].filter(Boolean).join(' · ');
  var items = G.QD ? G.QD.items(st, k) : [], notes = Array.isArray(x.notes) ? x.notes : [];
  var inner = (meta ? '<div class="muted" style="font-size:.8em;margin-top:2px">' + meta + '</div>' : '') +
    (x.desc ? '<p style="margin:6px 0 0;font-size:.92em">' + esc(G.N.fixText ? G.N.fixText(x.desc) : x.desc) + (x.auto ? ' <span class="muted" style="font-size:.8em" title="описание взято из рассказа мастера">(из рассказа)</span>' : '') + '</p>' : '<p class="muted" style="margin:6px 0 0;font-size:.85em">Описания нет: мастер дал задание без подробностей.</p>') +
    (G.UI.qlStages ? G.UI.qlStages(st, x) : '') +
    (notes.length ? '<div style="margin-top:6px;font-size:.85em">' + notes.map(function (nn) { return '<div>• <span class="muted">день ' + (nn.d || '?') + ':</span> ' + esc(nn.s) + '</div>'; }).join('') + '</div>' : '') +
    (items.length ? '<div style="margin-top:6px;font-size:.85em">🎒 ' + esc(items.join(', ')) + '</div>' : '') +
    (x.outcome ? '<div style="margin-top:6px;font-size:.88em"><b>' + (x.state === 'failed' ? 'Чем кончилось:' : 'Итог:') + '</b> ' + esc(x.outcome) + '</div>' : '');
  var badge = x.line ? ' <span class="chip" style="font-size:.7em;vertical-align:middle" title="Сюжетный квест «Хроник»: этапы и награду ведёт движок">✠ Хроники</span>' : '';
  if (act) return '<div class="card" data-quest="' + esc(k) + '"><b>' + icon + ' ' + esc(title) + '</b>' + badge + inner + '</div>';
  return '<details class="card" data-quest="' + esc(k) + '" style="opacity:.85"><summary style="cursor:pointer;min-height:32px">' + icon + ' ' + esc(title) + badge + '</summary>' + inner + '</details>';
};
G.UI.questTab = function (st) {
  var ks = Object.keys(st.quests || {}).filter(function (k) { return st.quests[k] && typeof st.quests[k] === 'object'; });
  var rum = G.UI.qlHeard ? G.UI.qlHeard(st) : '';
  if (!ks.length) return '<p class="muted">Пока нет заданий. Их дают люди, которых ты встретишь: спрашивай, слушай, соглашайся.</p>' + rum;
  var act = ks.filter(function (k) { return st.quests[k].state === 'active'; }), fin = ks.filter(function (k) { return st.quests[k].state !== 'active'; }).reverse();
  return '<p class="muted" style="font-size:.85em;margin:0 0 6px">Активных: ' + act.length + (fin.length ? ' · завершено: ' + fin.length : '') + '</p>' +
    (act.length ? act.map(function (k) { return G.UI.questCard(st, k); }).join('') : '<p class="muted">Активных заданий нет.</p>') +
    rum + (fin.length ? '<h3 style="margin-top:14px">Завершённые</h3>' + fin.map(function (k) { return G.UI.questCard(st, k); }).join('') : '');
};
// v0.6.2: «Хроники» — stages of a quest line (done ✔, current ➤, the rest hidden) and work people talk about in places already visited
G.UI.qlStages = function (st, x) {
  var L = x.line && G.QL && G.QL.get(x.line); if (!L) return '';
  var n = x.state === 'active' ? Math.min(x.stage || 0, L.stages.length - 1) : (x.state === 'done' ? L.stages.length : (x.stage || 0)), rows = [];
  L.stages.forEach(function (S, i) { if (i < n) rows.push('<div>✔ <span class="muted">' + esc(S.goal) + '</span></div>'); else if (i === n && x.state === 'active') rows.push('<div>➤ <b>' + esc(S.goal) + '</b>' + (S.where && S.where !== st.region ? ' <span class="muted">(' + esc(G.QL.placeName(S.where)) + ')</span>' : '') + '</div>'); });
  var left = x.state === 'active' ? L.stages.length - n - 1 : 0;
  var clock = L.plague && x.state === 'active' ? '<div class="muted">⏳ ' + esc(G.W.clock.name) + ': ' + st.clock + '/' + G.W.clock.max + ' — пока линия идёт, время работает против Вельграда</div>' : '';
  return '<div style="margin-top:6px;font-size:.86em">' + rows.join('') + (left > 0 ? '<div class="muted">…ещё ' + left + ' ' + (left === 1 ? 'этап' : 'этапа') + '</div>' : '') + clock + '</div>';
};
// v0.6.2d: the «Хроники» board — seven equal lines: taken (stages, the plague clock for the plague line), finished (outcome), not taken (teaser)
G.UI.chronicles = function (st) {
  if (!G.QL) return '';
  var rank = function (L) { var k = G.QL.owner(st, L.id), q = k && st.quests[k]; return !q ? 1 : q.state === 'active' ? 0 : 2; };
  var lines = G.QL.LINES.slice().sort(function (a, b) { return rank(a) - rank(b); });
  var h = '<h3>Семь легенд «Хроник»</h3><p class="muted" style="font-size:.85em;margin:0 0 6px">Ни одна не главная: берись за любую, когда найдёшь её в мире, — или живи своей целью.</p>';
  h += lines.map(function (L) {
    var k = G.QL.owner(st, L.id), q = k && st.quests[k], place = '<span class="muted" style="font-size:.8em">· ' + esc(G.QL.placeName(L.region)) + '</span>';
    if (!q) return '<div class="card" data-line="' + esc(L.id) + '" style="opacity:.9">○ <b>' + esc(L.title) + '</b> ' + place + '<p style="margin:4px 0 0;font-size:.88em">' + esc(L.teaser) + '</p></div>';
    if (q.state === 'active') return '<div class="card sel" data-line="' + esc(L.id) + '">➤ <b>' + esc(L.title) + '</b> ' + place + G.UI.qlStages(st, q) + '</div>';
    return '<div class="card" data-line="' + esc(L.id) + '" style="opacity:.85">' + (q.state === 'done' ? '✔' : '✗') + ' <b>' + esc(L.title) + '</b> ' + place + (q.outcome ? '<div style="margin-top:4px;font-size:.88em">' + esc(q.outcome) + '</div>' : '') + '</div>';
  }).join('');
  return h + '<p class="muted" style="font-size:.85em">День ' + st.day + '</p>' + st.journal.filter(function (j) { return j.t === 'ms' || j.t === 'lvl' || j.t === 'end'; }).map(function (j) { return '<div class="p-sys">' + esc(j.s) + '</div>'; }).join('');
};
G.UI.qlHeard = function (st) {
  var l = G.QL ? G.QL.heard(st) : []; if (!l.length) return '';
  return '<h3 style="margin-top:14px">Слухи о работе</h3>' + l.map(function (L) { return '<div class="card" style="opacity:.9"><b>✠ ' + esc(L.title) + '</b> <span class="muted" style="font-size:.8em">· ' + esc(G.QL.placeName(L.region)) + '</span><p style="margin:4px 0 0;font-size:.88em">' + esc(L.teaser) + '</p></div>'; }).join('');
};
G.UI.journal = function (tab) {
  var st = G.UI.st; tab = tab || 'power';
  var tabs = [['power', 'Путь'], ['story', 'Хроники'], ['quests', 'Задания'], ['npc', 'Знакомые'], ['chron', 'Летопись'], ['log', 'Вся история']];
  var body = '';
  if (tab === 'story') body = G.UI.chronicles(st); // v0.6.2d: all seven «Хроники» lines side by side; the plague is one of them
  if (tab === 'power') { var pw = st.power || G.PW.make(), dv = st.div || G.DV.make(), c = st.pc;
    body = '<div class="card"><b>Цель:</b> ' + esc(st.ambition || 'не заявлена — делай что хочешь: любая из семи легенд «Хроник», власть, золото, вера, месть') + '</div>' +
      (G.UI.standHtml ? G.UI.standHtml(st, true) : '<h3>Власть</h3><p>' + G.UI.powerLine(st) + '</p>' + (pw.rank < 5 ? '<p class="muted" style="font-size:.85em">До ранга «' + G.PW.RANK[pw.rank + 1] + '»: ' + esc(G.PW.need(st, pw.rank + 1).join(', ') || 'всё готово') + '</p>' : '')) +
      '<h3>Мировоззрение</h3><p>' + G.AL.name(c.al) + '</p><p class="muted" style="font-size:.85em">' + Object.keys(G.W.factions).map(function (f) { return esc(G.W.factions[f].name) + ': ' + G.AL.reaction(st, f); }).join('<br>') + '</p>' +
      '<h3>Божественный путь</h3><p>' + G.DV.RANKS[dv.rank] + (dv.name ? ' «' + esc(dv.name) + '»' : '') + ' · верующих ' + dv.worshippers + (dv.domains.length ? ' · домены: ' + esc(dv.domains.join(', ')) : '') + ' · эпических даров ' + (c.epic || []).length + '</p>' + (dv.rank < 4 ? '<p class="muted" style="font-size:.85em">До ранга «' + G.DV.RANKS[dv.rank + 1] + '»: ' + esc(G.DV.need(st, dv.rank + 1).join(', ') || 'всё готово — вознесение возможно') + '</p>' : ''); }
  if (tab === 'quests') body = G.UI.questTab(st);
  if (tab === 'npc') body = G.UI.npcTab(st);
  if (tab === 'chron') body = '<p>' + esc(G.N.fixText(st.summary) || 'Летопись появится после нескольких ходов: мастер сам сжимает прошлое, чтобы ничего не забыть.') + '</p><h3>События</h3>' + st.journal.slice().reverse().map(function (j) { return '<div class="p-sys">' + esc(G.N.fixText(j.s)) + '</div>'; }).join('');
  if (tab === 'log') body = st.log.map(G.UI.entry).join('');
  G.UI.closeModals(); var m = G.UI.modal('Журнал', '<div class="tabs" style="padding:0 0 8px">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' + body);
  m.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { G.UI.journal(b.dataset.tab); }; }); G.UI.npcBind(m);
  var bc = m.querySelector('#bStandCourt'); if (bc) bc.onclick = function () { if (G.UI.court) G.UI.court(); };
};
G.UI.menu = function () {
  var m = G.UI.modal('Меню', '<button class="btn" id="mSave">Сохранения</button><button class="btn" id="mAI">Мастер (ИИ)</button><button class="btn" id="mSet">Настройки</button><button class="btn" id="mSnd">' + (G.AUD.on ? '🔊 Звук включён' : '🔇 Звук выключен') + '</button><button class="btn ghost" id="mCred">Титры</button><button class="btn red" id="mExit">В главное меню</button>');
  $('#mSave', m).onclick = function () { m.remove(); G.UI.saves(); }; $('#mAI', m).onclick = function () { m.remove(); G.UI.aiSetup(); }; $('#mSet', m).onclick = function () { m.remove(); G.UI.settings(); };
  $('#mSnd', m).onclick = function () { var on = G.AUD.toggle(); this.textContent = on ? '🔊 Звук включён' : '🔇 Звук выключен'; }; $('#mCred', m).onclick = G.UI.credits;
  $('#mExit', m).onclick = function () { G.DM.autosave(G.UI.st); m.remove(); G.UI.title(); };
};
