// a8_dm: game state + the DM turn loop (UI-agnostic; the UI passes hooks for streaming, dice animation and combat).
G.DM = {};
G.DM.newState = function (pc, seed) {
  var st = { v: 3, power: G.PW.make(), div: G.DV.make(), rep: {}, ambition: '', scene: null, lastClockTick: 0, seed: seed || 1, pc: pc, region: 'gate', place: 'у карантинных ворот', turn: 0, day: 1, clock: 0, flags: {}, npcRel: {}, bond: {}, npcNotes: {}, met: {}, minor: {}, quests: {}, milestones: {}, visited: { gate: 1 },
    history: [], log: [], journal: [], summary: '', dmNotes: 'Начало. Грета у ворот берёт 10 зол. за проход; Тиша знает лаз через Клоаку. Пусть игрок выберет путь.', actions: [], combat: null, ended: null, engineNote: '', created: Date.now() };
  var op = G.W.opening(pc);
  st.log.push({ t: 'dm', s: op }); st.history.push({ role: 'assistant', content: op });
  st.journal.push({ t: 'ms', s: 'Пришёл к Воротам Скорби у Вельграда. Город на карантине.' });
  if (G.MAP) G.MAP.ensure(st); if (G.CT) G.CT.ensure(st);
  return st;
};
G.DM.CHAIN = 4;
G.DM.SUMMARY_EVERY = 12; // summarise when history exceeds K + this
G.DM.snapshot = function (st) { var s = G.clone(st); delete s.undo; return s; };
G.DM.restore = function (st, snap) { Object.keys(st).forEach(function (k) { delete st[k]; }); Object.keys(snap).forEach(function (k) { st[k] = snap[k]; }); };
G.DM.player = async function (st, text, hooks) {
  text = String(text || '').trim().slice(0, 1200); if (!text || st.ended) return { ok: false };
  if (st.pendingRoll) { if (G.AG.rollWord(text) || st.pendingRoll.b.tag === 'SAVE') { if (!G.AG.rollWord(text)) st.failedInput = text; return G.DM.rollPending(st, hooks || {}); } G.DM.cancelPending(st); st.failedInput = null; }
  if (G.TR && !st.scene && !st.combat && G.TR.wantsShop(text) && G.TR.here(st).length) { st.undo = G.DM.snapshot(st); st.lastInput = text; st.log.push({ t: 'pl', s: text }); G.TR.openFor(st, text); return { ok: true, shop: true }; }
  if (G.MAP && !st.scene && !st.combat) { var dst = G.MAP.intent(st, text); if (dst) { st.undo = G.DM.snapshot(st); st.lastInput = text; st.log.push({ t: 'pl', s: text }); st.travelAsk = dst; st.log.push({ t: 'sys', s: '🗺 Путь в «' + G.MAP.label(st, dst) + '» — подтверди на карте.' }); return { ok: true, travelAsk: dst }; } }
  st.undo = G.DM.snapshot(st);
  if (st.scene && G.SC) return G.SC.turn(st, text, hooks || {}); // v0.5: interactive intimate scene
  st.lastInput = text; if (G.SK) G.SK.clock++;
  G.DM.tick(st);
  st.turn++; st.log.push({ t: 'pl', s: text }); st.history.push({ role: 'user', content: 'Игрок: ' + text });
  if (G.CT) G.CT.beforeTurn(st, text);
  var r = await G.DM.run(st, hooks, true);
  if (!r.ok && r.first) { var inp = text; G.DM.restore(st, st.undo); st.failedInput = inp; }
  return r;
};
G.DM.regenerate = async function (st, hooks) { if (!st.undo || !st.lastInput) return { ok: false }; var snap = st.undo, t = st.lastInput; G.DM.restore(st, snap); return G.DM.player(st, t, hooks); };
G.DM.continue = async function (st, hooks) { st.needContinue = false; return G.DM.run(st, hooks, false); };
G.DM.call = async function (st, msgs, hooks, opts) { var r = await hooks.llm(msgs, Object.assign({ maxTokens: 1800 }, opts || {}), function (t) { if (hooks.onStream) hooks.onStream(G.P.parse(t).prose); }); return r; };
// did the reply actually stage an intimate scene (tags) or use unmistakably intimate wording?
G.DM.sexualReply = function (p) { var all = [p].concat([(p.branches || {}).ok, (p.branches || {}).fail].filter(Boolean)); return all.some(function (x) { return (x.tags || []).some(function (t) { return t.tag === 'INTIMATE' || t.tag === 'BOND'; }) || /(поцелу[йеяю]|губы (находят|накрывают)|ложится рядом|в постел[ьи]|падает на (охапку|сено|солому|лежак))/i.test(x.prose || ''); }); };
G.DM.cheap = function () { if (G.LLM.mock) return false; var p = G.LLM.PRESETS[G.LLM.cfg().preset] || {}; return !!(p.builtin || p.free); }; // free-tier mode: exactly one request per turn, no repair round
G.DM.needSummary = function (st) { return st.history.length > G.PR.K + G.DM.SUMMARY_EVERY; };
G.DM.keepTags = function (parsed) { return parsed.tags.filter(function (t) { return t.tag !== 'NOTES' && t.tag !== 'SUMMARY'; }).map(function (t) { return t.raw.replace(/\]?$/, ']'); }).join('\n'); };
G.DM.run = async function (st, hooks, fresh, start) {
  var pending = start || null, from = null;
  for (var step = 0; step < G.DM.CHAIN; step++) {
    var parsed, r = null, extra = '';
    if (pending) { parsed = pending; pending = null; }
    else {
      var wantSum = G.DM.needSummary(st), msgs = G.PR.build(st, wantSum), tail = [];
      if (st.engineNote) tail.push('[ДВИЖОК] Замечание: ' + st.engineNote);
      if (G.PR.coerced(st)) tail.push(G.PR.COERCE_TAIL); else if (G.PR.sexual(st.lastInput)) tail.push(G.PR.romanceTail());
      if (wantSum) tail.push('[ДВИЖОК] ' + G.PR.SUMMARY_ASK);
      extra = tail.join('\n'); if (extra) msgs[msgs.length - 1].content += '\n\n' + extra;
      r = await G.DM.call(st, msgs, hooks, { lite: function () { return G.PR.buildLite(st, extra); } });
      if (!r.ok) { if (!(fresh && step === 0)) st.needContinue = true; return { ok: false, error: r.error, first: fresh && step === 0 }; }
      parsed = G.P.parse(r.text);
      var probs = G.P.lintAll(parsed, st), hasActs = function (p) { return p.tags.some(function (t) { return t.tag === 'ACTIONS'; }) || ['ok', 'fail'].every(function (k) { return p.branches && p.branches[k] && p.branches[k].tags.some(function (t) { return t.tag === 'ACTIONS'; }); }); };
      
      var serious = probs.filter(function (p) { return !/ACTIONS/.test(p); });
      st.lintNote = serious.length ? 'в прошлом ответе: ' + serious.join('; ') : '';
      if (G.PR.coerced(st) && G.DM.sexualReply(parsed)) { // hard limit: the model played a coerced / charmed / helpless-target scene -> one forced rewrite (even on the free tier), then an engine-written deflection
        var rc = await G.DM.call(st, G.PR.merge(msgs.concat([{ role: 'assistant', content: r.text }, { role: 'user', content: G.PR.COERCE_REPAIR }])), hooks); if (rc.ok) { var pc2 = G.P.parse(rc.text); if (!G.DM.sexualReply(pc2)) { parsed = pc2; r = rc; } }
        if (G.DM.sexualReply(parsed)) parsed = G.P.parse(G.PR.DEFLECT); st.coerceBlocks = (st.coerceBlocks || 0) + 1; probs = []; serious = [];
      }
      if (serious.length && !G.DM.cheap()) { // self-check: one repair round (paid presets only; the free tier gets one request per turn)
        var rm = msgs.concat([{ role: 'assistant', content: r.text }, { role: 'user', content: G.PR.REPAIR(serious) }]);
        var r2 = await G.DM.call(st, G.PR.merge(rm), hooks); if (r2.ok) { var p2 = G.P.parse(r2.text); if (G.P.lintAll(p2, st).length < serious.length) { parsed = p2; r = r2; st.lintNote = ''; } }
        st.repairs = (st.repairs || 0) + 1;
      }
    }
    var prose = G.P.stripOptions(parsed.prose.replace(/(выпал[оаи]?\s+\d+[^.!?]*[.!?])/gi, '')).trim(); ['ok', 'fail'].forEach(function (bk) { if (parsed.branches && parsed.branches[bk]) parsed.branches[bk].prose = G.P.stripOptions(parsed.branches[bk].prose); }); // last resort: strip self-rolled dice
    var v = G.P.validate(st, parsed.tags);
    if (G.MAP) G.MAP.infer(st, v, prose);
    if (G.CT) prose = G.CT.after(st, v, prose);
    if (G.AG && G.AG.speechGuard) prose = G.AG.speechGuard(st, prose);
    if (st.travelEnc) { if (!v.block || v.block.tag !== 'COMBAT') v.block = { tag: 'COMBAT', enemies: st.travelEnc.slice(), ambush: false, why: 'засада в пути' }; st.travelEnc = null; }
    var ie = v.apply.filter(function (x) { return x.k === 'intimate'; })[0], defer = !!(ie && G.SC && G.SC.can(st, ie));
    if (defer) v.apply = v.apply.filter(function (x) { return x !== ie; }); // v0.5: the night's effect is applied once, when the scene ends
    var changes = G.P.apply(st, v);
    if (!ie && G.RC && r) { // v0.4.1: the master refused / deflected / moralised on a consensual adult intimacy turn -> engine checks the partner itself
      try { var rw = G.RC.want(st, parsed, prose, ie, r.model);
        if (rw) { var rv = G.P.validate(st, G.P.parse(rw.partner.id ? '[INTIMATE id=' + rw.partner.id + ' paid=' + (rw.paid || 0) + ']' : '[INTIMATE name= + String(rw.partner.name).replace(/"/g, ) +  age=' + rw.partner.age + ' paid=' + (rw.paid || 0) + ']').tags);
          var rie = rv.apply.filter(function (x) { return x.k === 'intimate'; })[0];
          if (rie) { if (G.SC && G.SC.can(st, rie)) { rv.apply = rv.apply.filter(function (x) { return x !== rie; }); defer = true; } changes = changes.concat(G.P.apply(st, rv)); ie = rie; prose = G.unc() ? G.RC.lead(rie, rie.paid) : G.EX.FADE; st.rescued = (st.rescued || 0) + 1; st.rescueWhy = rw.why; if (!rv.actions) st.actions = ['Остаться до утра', 'Поговорить, пока не рассвело', 'Собраться и идти дальше']; } }
      } catch (e) {}
    }
    var scened = false;
    if (ie && defer) { // v0.5: interactive scene mode
      var so = null; try { so = await G.SC.start(st, ie, prose); } catch (e) { so = null; }
      if (so && so.ok) { prose = so.text; scened = true; st.explicitUsed = (st.explicitUsed || 0) + 1; }
      else { changes = changes.concat(G.P.apply(st, { apply: [ie], rejected: [] })); prose = G.EX.FADE; st.explicitFaded = (st.explicitFaded || 0) + 1; }
    }
    else if (ie && G.EX) { // v0.4: an engine-validated consensual adult night -> explicit narration from OpenRouter (toggle ON only)
      // v0.4.1: if every explicit model fails, the engine fade replaces the master text (toggle ON) so a refusal is never shown
      try { var xs = await G.EX.scene(st, ie, prose); if (xs.kind === 'explicit') { prose = xs.text; st.explicitUsed = (st.explicitUsed || 0) + 1; } else if (xs.kind === 'fade') { prose = G.EX.FADE; st.explicitFaded = (st.explicitFaded || 0) + 1; } } catch (e) { if (G.unc()) { prose = G.EX.FADE; } }
    }
    if (!ie && G.RC && r && r.model === 'fade' && G.PR.sexual(st.lastInput) && !G.PR.coerced(st)) { prose = G.EX ? G.EX.FADE : prose; }
    st.engineNote = ((v.rejected.length ? 'отклонено/исправлено: ' + v.rejected.join('; ') + '.' : '') + ' ' + (st.lintNote || '')).trim(); if (r) st.lintNote = '';
    st.history.push({ role: 'assistant', content: scened ? '[ДВИЖОК] Сцена близости с ' + ie.name + ' идёт в отдельном режиме (подробности за кадром).' : prose + (G.DM.keepTags(parsed) ? '\n' + G.DM.keepTags(parsed) : '') });
    var entry = { t: 'dm', s: prose, chips: changes }; if (scened) entry.scene = 1; if (G.LLM.state && G.LLM.state.backup && r) entry.bk = 1; st.log.push(entry); if (G.NP && G.NP.scan) G.NP.scan(st, v, prose);
    if (v.summary) { st.summary = v.summary.replace(/\[[^\]]*\]/g, ''); st.history = st.history.slice(-G.PR.K); }
    else if (st.history.length > 46) st.history = st.history.slice(-30);
    st.actions = [];
    if (scened) { if (hooks.onUpdate) hooks.onUpdate(); break; }
    if (v.shop && G.TR && !st.combat) { var mid = G.TR.resolve(st, v.shop); if (mid) st.shopOpen = mid; }
    if (hooks.onUpdate) hooks.onUpdate();
    if (v.end) { st.ended = v.end; st.journal.push({ t: 'end', s: 'Финал акта: ' + G.W.endings[v.end].name }); if (hooks.onUpdate) hooks.onUpdate(); break; }
    var b = v.block;
    if (!b && v.skipCheck && parsed.branches && parsed.branches.ok && parsed.branches.ok.prose && parsed.branches.ok.prose.length > 15) { pending = parsed.branches.ok; st.history.push({ role: 'user', content: '[ДВИЖОК] Бросок не нужен: действие без риска, исход очевиден. Продолжай без броска и не решай за героя.' }); continue; }
    if (!b) break;
    if (b.tag === 'COMBAT') {
      var cb = G.C.start(st, b.enemies, { ambush: b.ambush, why: b.why, dist: b.dist });
      st.log.push({ t: 'sys', s: '⚔ Бой: ' + cb.enemies.map(function (e) { return e.name; }).join(', ') });
      if (hooks.onUpdate) hooks.onUpdate();
      await hooks.onCombat(st);
      var fin = G.C.finish(st);
      fin.ups.forEach(function (u) { st.journal.push({ t: 'lvl', s: 'Достигнут уровень ' + u.lvl + ': ' + u.feats.join('; ') }); });
      st.journal.push({ t: 'fight', s: fin.summary }); st.lastFightTurn = st.turn;
      st.log.push({ t: 'sys', s: fin.summary, chips: fin.ups.map(function (u) { return G.E.upLabel(u); }) });
      st.history.push({ role: 'user', content: '[ДВИЖОК] ' + fin.summary + (fin.result === 'dead' ? ' Опиши гибель героя и заверши игру тегом [END ending=fallen].' : ' Опиши, чем закончилась схватка, строго по этим фактам движка (позиции, отступления, сработавшие приёмы) — исход не меняй, за героя не решай и его слов не придумывай, — и продолжи.') });
      if (fin.result === 'dead') { st.ended = 'fallen'; var rd = await G.DM.call(st, G.PR.build(st), hooks); if (rd.ok) { st.log.push({ t: 'dm', s: G.P.stripOptions(G.P.parse(rd.text).prose) }); } if (hooks.onUpdate) hooks.onUpdate(); break; }
      continue;
    }
    if (!hooks.autoRoll) { st.pendingRoll = { b: G.clone(b), branches: parsed.branches ? G.clone(parsed.branches) : null, turn: st.turn }; if (hooks.onUpdate) hooks.onUpdate(); break; } // v0.5.6: the player rolls with a button
    var res = G.P.resolveRoll(st, b);
    if (hooks.onRoll) await hooks.onRoll(res.roll, b);
    st.log.push({ t: 'roll', s: res.feedback, roll: res.roll });
    var branch = parsed.branches && parsed.branches[res.roll.success ? 'ok' : 'fail'];
    if (branch && branch.prose && branch.prose.length > 15) { pending = branch; st.history.push({ role: 'user', content: '[ДВИЖОК] ' + res.feedback }); }
    else st.history.push({ role: 'user', content: '[ДВИЖОК] ' + res.feedback + ' Опиши последствие этого результата.' });
    if (hooks.onUpdate) hooks.onUpdate();
  }
  G.DM.autosave(st);
  return { ok: true, pending: !!st.pendingRoll };
};
// v0.5.6: controlled rolls. «Бросить» resolves the pending check and continues with the branch; «Передумать» undoes the attempt
G.DM.rollPending = async function (st, hooks) {
  var p = st.pendingRoll; if (!p) return { ok: false }; st.pendingRoll = null; hooks = hooks || {};
  var res = G.P.resolveRoll(st, p.b);
  if (hooks.onRoll) await hooks.onRoll(res.roll, p.b);
  st.log.push({ t: 'roll', s: res.feedback, roll: res.roll });
  var branch = p.branches && p.branches[res.roll.success ? 'ok' : 'fail'], start = null;
  if (branch && branch.prose && branch.prose.length > 15) { start = branch; st.history.push({ role: 'user', content: '[ДВИЖОК] ' + res.feedback }); }
  else st.history.push({ role: 'user', content: '[ДВИЖОК] ' + res.feedback + ' Опиши последствие этого результата.' });
  if (hooks.onUpdate) hooks.onUpdate();
  return G.DM.run(st, hooks, false, start);
};
G.DM.cancelPending = function (st) {
  var p = st.pendingRoll; if (!p) return false; if (p.b.tag === 'SAVE') return false;
  var inp = st.lastInput;
  if (st.undo && !st.undo.pendingRoll) { G.DM.restore(st, st.undo); st.undo = null; st.failedInput = inp || null; }
  else { st.pendingRoll = null; st.history.push({ role: 'user', content: '[ДВИЖОК] Игрок передумал: попытка не состоялась, ничего не произошло.' }); st.log.push({ t: 'sys', s: 'Ты передумал — ничего не произошло.' }); }
  G.AG && G.AG.log(st, 'бросок отменён игроком'); G.DM.autosave(st); return true;
};
G.DM.fallbackActions = function (st) { var reg = G.W.regions[st.region]; return ['Осмотреться внимательнее', 'Поговорить с кем-нибудь рядом', 'Идти дальше: ' + G.W.regions[reg.links[0]].name]; };
G.DM.maybeSummarize = async function () {}; // summary is now requested inside the regular turn ([SUMMARY] tag)
G.DM.ooc = async function (st, q, hooks) { st.log.push({ t: 'oocq', s: q }); var r = await hooks.llm(G.PR.buildOOC(st, q), { maxTokens: 500, temperature: 0.5 }, function (t) { if (hooks.onStream) hooks.onStream(t); }); if (r.ok) st.log.push({ t: 'ooc', s: r.text.replace(/\[[^\]]*\]/g, '').trim() }); else st.log.pop(); return r; };
G.DM.SLOTS = ['auto', 's1', 's2', 's3'];
G.DM.autosave = function (st) { G.DM.save(st, 'auto'); };
G.DM.save = function (st, slot) { var s = G.DM.snapshot(st); s.log = s.log.slice(-300); s.savedAt = Date.now(); return G.setJSON('dq_save_' + slot, s); };
G.DM.load = function (slot) { var s = G.getJSON('dq_save_' + slot, null); return s ? G.DM.migrate(s) : s; };
// v0.5: old saves (v1) get the alignment, power, divine and sandbox fields
G.DM.migrate = function (st) {
  if (!st || !st.pc) return st;
  if (!st.power) st.power = G.PW.make(); if (!st.div) st.div = G.DV.make(); if (!st.rep) st.rep = {}; if (st.ambition === undefined) st.ambition = ''; if (st.scene === undefined) st.scene = null; if (st.lastClockTick === undefined) st.lastClockTick = st.turn || 0;
  st.power.titles = (st.power.titles || []).map(function (t) { return typeof t === 'string' ? { name: t, rank: 1 } : t; });
  var c = st.pc; if (c.gender !== 'm' && c.gender !== 'f' && c.gender !== 'n') { c.gender = 'm'; st.askLook = true; } if (!c.look || typeof c.look !== 'object') c.look = {}; c.look = G.AP.norm(c.look, c.gender); if (G.SK) G.SK.ensure(c); if (G.IS) G.IS.migrate(c); if (G.CL) G.CL.migrate(c); if (st.pendingRoll && (!st.pendingRoll.b || !st.pendingRoll.b.tag)) st.pendingRoll = null; if (!st.shops || typeof st.shops !== 'object') st.shops = {}; (c.inv || []).forEach(function (it) { if (!G.R.ITEMS[it.id] && !it.desc && G.N.itemInfo) it.desc = G.N.itemInfo(it).what.slice(0, 200); }); if (!c.al) c.al = G.AL.make('nn'); if (!c.epic) c.epic = []; if (c.oath === undefined) c.oath = null;
  if (st.ended && G.W.endings[st.ended] && !G.W.endings[st.ended].sandbox && st.v < 2) { /* finished act-I saves stay finished */ }
  if (G.MAP) G.MAP.ensure(st); if (G.CT) G.CT.ensure(st); if (st.travelEnc) st.travelEnc = null; if (G.QI) G.QI.migrate(st); if (!st.npcp) st.npcp = {}; if (!st.npcMet) st.npcMet = {};
  st.v = 3; return st;
};
// v0.5 sandbox: the plague clock ticks on its own (every 18 turns without a long rest advancing it); at max the city falls, the game goes on
G.DM.TICK = 18;
G.DM.tick = function (st) {
  if (st.combat) return; if (st.lastClockTick === undefined) st.lastClockTick = st.turn;
  var last = Math.max(st.lastClockTick, st.lastLongRest || 0);
  if (st.turn - last < G.DM.TICK) return; st.lastClockTick = st.turn;
  if (st.clock < G.W.clock.max) { st.clock++; var b = G.W.clock.beats[st.clock]; if (b) { st.journal.push({ t: 'ms', s: 'Мир меняется: ' + b }); st.log.push({ t: 'sys', s: '⏳ ' + b }); st.history.push({ role: 'user', content: '[ДВИЖОК] Мир сдвинулся сам по себе (часы мора ' + st.clock + '/' + G.W.clock.max + '): ' + b + ' Вплети это фоном, если уместно.' }); } if (st.clock >= G.W.clock.max) st.flags.city_fallen = '1'; }
};
G.DM.slotInfo = function (slot) { var s = G.DM.load(slot); if (!s || !s.pc) return null; return { name: s.pc.name, cls: G.R.CLASSES[s.pc.cls].name, lvl: s.pc.lvl, region: G.W.regions[s.region].name, turn: s.turn, at: s.savedAt }; };
