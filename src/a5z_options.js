// a5z_options (v0.5.2): no suggested replies. The player acts only by typing. Output-side fallback removes trailing option lists / choice menus a model may still write.
G.P.stripOptions = function (text) {
  var s = String(text == null ? '' : text).replace(/\r/g, '');
  s = s.replace(/\n?[ \t]*\[(?:ACTIONS|ДЕЙСТВИЯ|ВАРИАНТЫ|OPTIONS|CHOICES)[^\]\n]*\]?/gi, '');
  // inline tail: "Что будешь делать? 1) … 2) … 3) …" or "Варианты: а) … б) …"
  var inline = s.match(/([\s\S]*?)(?:\n|\s)(?:(?:что (?:ты )?(?:будешь |станешь )?(?:делать|предпримешь|выберешь)|как (?:ты )?(?:поступишь|поведёшь себя)|тво[йи] (?:выбор|ход|варианты)|варианты(?: действий)?|выбери|choose|options)\s*[:?？—-]*\s*)?(?:1[).]|а\)|•|-)\s+[^\n]{1,120}?(?:\s+(?:2[).]|б\)|•|-)\s+[^\n]{1,120}?)(?:\s+(?:3[).]|в\)|•|-)\s+[^\n]{1,120}?)?\s*$/i);
  if (inline && inline[1].trim().length >= 20 && /(?:^|[\s(])(?:1[).]|2[).]|а\)|б\))\s/.test(s.slice(inline[1].length))) s = inline[1]; // v0.6.2: «а.» at a word end («она.») is not a list letter
  var lines = s.split('\n');
  var isItem = function (l) { return /^\s*(?:\d{1,2}[).]|[а-яa-z]\)|[-–—•*▪◦>›])\s+\S/i.test(l); };
  var body = function (l) { return l.replace(/^\s*(?:\d{1,2}[).]|[а-яa-z]\)|[-–—•*▪◦>›])\s+/i, '').trim(); };
  // v0.6.2: «Пусть…», «Почти…», «Прочь…», «Хоть…» and nouns in -ость/-асть are not infinitives (closing dialogue lines were taken for a menu and cut)
  var NOT_INF = /^(?:или\s+)?(?:пусть|хоть|чуть|опять|путь|мать|ночь|полночь|дочь|прочь|почти|(?:от|в|за)?пусти|прости|смерть|часть|власть|страсть|плоть|сеть|нить|суть|жуть|речь|желчь|сволочь|мелочь|горечь|память|степь|честь|месть|весть|лесть|есть|[а-яё]*(?:ость|асть|есть|ять|десять|дцать))(?![а-яё])/i;
  var isAction = function (l) { var t = body(l); if (NOT_INF.test(t)) return false; return /^[а-яё-]+(?:ть|ться|ти|чь)(?![а-яё])/i.test(t) || /^(?:или\s+)?[а-яё-]+(?:ть|ться)(?![а-яё])/i.test(t); };
  // a dash line is Russian dialogue unless it reads like a short menu entry: no attribution («, — говорит»), no !?…, no quotes, one clause
  var isDash = function (l) { return /^\s*[-–—]\s/.test(l); };
  var isDialog = function (l) { var t = body(l); return /[,!?…]\s*[-–—]\s|[!?…«»"„“]|[.!?…]\s+\S/.test(t) || t.length > 100; };
  var isHead = function (l) { var t = l.trim(); return t.length <= 120 && /(?:что (?:ты )?(?:будешь |станешь )?(?:делать|предпримешь|выберешь|скажешь)|как (?:ты )?(?:поступишь|поведёшь себя)|тво[йи] (?:выбор|ход|варианты)|варианты(?: действий|ответов)?|выбери|возможные действия|действия на выбор|options|your choice)\s*[:?？]?\s*$/i.test(t); };
  // trailing block of list items
  var end = lines.length; while (end > 0 && !lines[end - 1].trim()) end--;
  var i = end; while (i > 0 && (isItem(lines[i - 1]) || !lines[i - 1].trim())) i--;
  var items = lines.slice(i, end).filter(function (l) { return l.trim(); });
  var hd = i; while (hd > 0 && !lines[hd - 1].trim()) hd--;
  var headed = hd > 0 && isHead(lines[hd - 1]);
  var actionish = items.filter(isAction).length >= Math.ceil(items.length / 2);
  var dashes = items.filter(isDash), dashOk = !dashes.length || (!dashes.some(isDialog) && (headed || dashes.every(isAction)));
  if (items.length >= 2 && items.every(isItem) && (headed || actionish) && dashOk) {
    var j = i; while (j > 0 && !lines[j - 1].trim()) j--;
    if (j > 0 && isHead(lines[j - 1])) j--;
    var kept = lines.slice(0, j).join('\n').trim();
    if (kept.length >= 10 || headed) lines = kept.split('\n');
  } else {
    // trailing header alone ("Что ты будешь делать?") stays: an open question is allowed
  }
  s = lines.join('\n');
  // trailing "Можно A, B или C." style menu right after a choice question
  s = s.replace(/((?:что (?:ты )?(?:будешь|станешь) делать|как (?:ты )?поступишь|выбирай)\s*[?？:.])\s*(?:можно\s+)?[^.!?\n]{2,80},\s*[^.!?\n]{2,80}(?:,\s*[^.!?\n]{2,80})*\s+или\s+[^.!?\n]{2,80}[.!?]?\s*$/i, '$1');
  return s.replace(/\s+$/, '');
};
