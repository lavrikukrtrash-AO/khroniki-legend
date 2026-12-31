# «Хроники Легенд» (formerly «Мор и Ладан») — D&D AI-DM text quest (ua.lavrik.darkquest) — PROGRESS

## Direction (FINAL, 2026-12-11 22:22): CLOUD-ONLY AI DM
- Offline Gemma/llama.cpp dropped entirely (no GGUF work was done in this project). Lean APK. No network/no key -> Russian explainer screen + «Повторить».
- Provider-agnostic OpenAI-compatible streaming client (native Java bridge in the APK, avoids CORS): presets xAI Grok (default), OpenAI, Anthropic, Gemini, OpenRouter, custom URL/model. Key stored locally (native SharedPreferences), never logged/printed, never in JS storage. «Проверить связь» button.
- Tone (corrected 22:23): player may type ANYTHING (absurd/crude, e.g. «я решил обоссать дракона»); DM adapts it skilfully into the story as a real attempt with fitting rolls and logical consequences, in its OWN literary, dark, serious voice with dry wit. NO profanity mirroring; profanity allowed sparingly when fitting (coarse NPC, soldier, brigand, shock, grim punchline), narrator stays literary. Never refuses in-game actions, never moralises, never breaks character. Hard limits: no sexual violence, nothing sexual with minors -> deflect in character.
- Rules engine in JS (SRD 5.1) is source of truth: stats, HP, AC, inventory, slots, XP/levels 1-5, dice, checks, saves, combat.
- Tag protocol from DM: [CHECK] [SAVE] [COMBAT] [DAMAGE] [HEAL] [ITEM] [GOLD] [XP] [FLAG] [NPC] [QUEST] [SCENE] [MILESTONE] [CONDITION] [ACTIONS] [NOTES] [END]; robust parser + clamping; d20 animation; result fed back.
- Layered context: system prompt + bible slice + act/milestone + state JSON + rolling summary (separate call every N turns) + last K turns. Hidden DM notes. Few-shot (incl. crude example). Validator/repair (no self-rolled dice, no state contradictions), regenerate, OOC mode.
- Eval harness: sneak, persuade, absurd, combat, lie to guard, return to NPC, dragon piss. Mock LLM for protocol; keyless public endpoint (text.pollinations.ai anonymous tier was reachable) for a real-model eval.
- Keep: char creation (6 races, 6 classes, 4d6/point buy, background, skills, gear, name), sheet, journal, save slots + autosave, settings (text size, provider/key), parchment UI, procedural vignettes, ambient sound with mute, credits (SRD 5.1 CC-BY-4.0, Alegreya OFL).

## Status (updated 2026-12-11 21:05 Kyiv)
- [x] Android: package ua.lavrik.darkquest, versionCode 1 / 0.1, «Мор и Ладан»; MainActivity + DQNative bridge (SSE over HttpURLConnection, key in private SharedPreferences, allowBackup=false, scrubbed errors, cancel, isOnline); INTERNET + ACCESS_NETWORK_STATE; network_security_config HTTPS-only (http only to localhost); portrait, adjustResize + IME insets; new d20 icon (gen-icon.py)
- [x] core src a0–a9; UI template + b0 art, b1 dice, b2 audio, c0 ui, c1 create, c9 main
- [x] tests: unit 240 OK; validate.cjs 450 checks OK (+ dumps design/WORLD_BIBLE.md); playthrough mock 16/24 endings, 8 deaths, 0 cap violations; balance.cjs; eval.cjs (mock + --real)
- [x] previews/01..16 (no 12: combat ended before the log shot), NO page errors
- [x] release/Mor-i-Ladan-v0.1.apk — 2,935,974 bytes, sha256 b4a1bfd5ce822a67158778aad17cbf0b3ecd31ac964e8538b227aecf0650a73a, v2+v3, cert bfd8313a…cf22
- Real-model eval (keyless pollinations, gpt-6-luna-classic): 6/7 OK; sneak 2nd call hit the free tier's 16k-char prompt cap (HTTP 413). Results in design/EVAL-real.md. Paid presets untested (no keys by rule).
- Fixes this session: template had literal <\/script>; sheet hit dice undefined (comment swallowed c.hd); paper-screen contrast; prompt: absent target -> say so in-world, keep NPC facts constant; parser strips stray [..] up to 160 chars.


## v0.2 (2026-12-12): built-in Gemini master, no key entry
- Default preset `builtin` ("Встроенный мастер (Gemini)"): the key is injected at build time by android/gen-embedded.py from $GEMINI_API_KEY into a generated, git-ignored, XOR-masked/split Embedded.java that build-apk.sh deletes after the build. It is not in index.html/JS/source. JS never sees it; the native bridge fixes the endpoint itself. Other presets stay as optional "Свой ключ".
- Model chain (free tier, all probed with the key): gemini-4-hydrogen (best; reasoning_effort low; ~20 req/day) -> gemini-3.5-flash-lite -> gemini-3.1-flash-lite (15 RPM / ~500 per day) -> keyless backup text.pollinations.ai (lite prompt < 16k chars). 429 is classified DAY / MIN by the bridge: DAY blocks the model until ~midnight Pacific; MIN waits (5 s, 11 s) in up to 3 rounds with the message "Мастер переводит дух…"; truncated streams retry once; 5xx / timeouts cool a model down. When the backup answers, the story shows a subtle line.
- One request per turn: rolls are written as [CHECK] + [SUCCESS]..[/SUCCESS] + [FAIL]..[/FAIL] in a single reply; the engine rolls, shows the dice, applies only the matching branch. Self-check folded into the system prompt; no repair round on the free tier; rolling summary is requested inside the normal turn as [SUMMARY] (every ~6 turns), no separate call. Combat still needs one extra narration call after the fight.
- Tests: unit 240, chain 24 (scripted fake bridge), validate 475, playthrough 24 runs (mock alternates 2-call and branch format), eval.cjs --gemini (real, embedded-key path via node shim) 7/7, --backup (real keyless) partial.
- Verify: tools/verify_key_absent.sh prints only FOUND / NOT FOUND.

## v0.3 (2026-12-12): adult romance, paid encounters, uncensored toggle
- Adults only: every named NPC has an explicit age + adult flag (G.W.ages; Tisha = 11 = ineligible; slice marks ВЗРОСЛЫЙ/НЕСОВЕРШЕННОЛЕТНИЙ). New adults: Ильза (31, banщица, works for pay) and Матушка Хедвиг (46) at the bathhouse «Тёплый Ключ» (Нижний город). Ad-hoc NPCs need an explicit age >= 18 in [NPC name=.. age=..].
- Engine tags: [BOND id|name delta=-2..2] (bond -5..10, adults only) and [INTIMATE id|name paid=<gold>] (needs adult, bond >= 3, or paid: enough gold, worker or bond >= 1; refuses hostile NPCs, anything within 1 turn after a fight, and any turn whose player input matches COERCE_RE: threats, sex-for-life, captive/unconscious/charmed). Effects: gold deducted by the engine (clamped 60), small heal (once per 4 turns), CON save vs «Пепельная сыпь» on paid/ad-hoc nights, journal + flags. Bond chip in the journal «Люди».
- Hard limits (same in both modes): no minors, no coercion/sex-for-life/unconscious/captive/charmed. Layers: system prompt section, per-turn COERCE_TAIL, a forced rewrite (even on the free tier) when the model stages a scene for a coerced input (G.DM.sexualReply), engine-written DEFLECT as last resort, engine validation of tags.
- Gemini now uses the NATIVE streamGenerateContent API (the OpenAI-compatible endpoint rejects safety settings: verified by probe). Key goes in the x-goog-api-key header, model name validated natively. safetySettings: all five categories OFF (accepted, incl. CIVIC_INTEGRITY), fallback BLOCK_NONE x4, then none. thinkingLevel low for hydrogen.
- Safety blocks: finishReason SAFETY / PROHIBITED_CONTENT / BLOCKLIST / SPII / other non-STOP, promptFeedback.blockReason, empty candidate -> one softened retry on the same model, next model, softened backup, finally an engine-written cut-to-black (never an error shown).
- Toggle «Без цензуры 18+» (Settings, default ON, key dq_unc): ON = explicit consensual scenes (up to ~400 words) + unflinching gore/torture of enemies/plague horror, default provider safety = OFF; OFF = fade to black, restrained gore, provider default safety.
- Tests: romance.test.cjs (66 checks), chain 24, unit 240, validate (age dump), playthrough; eval_romance.cjs (--gemini, --censored) writes design/EVAL-romance-*.md; raw explicit text only in git-ignored logs/.
- Caveat: no romance plot hooks / companion loyalty / ending flavour (scope cut by the user).

## v0.4 (2026-12-12): explicit consensual scenes via OpenRouter
- Model choice (probe tools/or_probe.mjs, metrics only; raw texts in git-ignored logs/or-probe/): deepseek/deepseek-v4.1-flash chosen (best literary Russian, direct anatomical wording, ~7 s). Fallbacks: z-ai/glm-5.3-flash (~8 s, one English word slipped in), then nvidia/nemotron-3-ultra-550b-a55b:free (~58 s, explicit but clumsy Russian). Rejected: flint free (slow 132 s, weak prose), dolphin-mistral venice and skyfall (broken Russian), gemma-4 free (upstream 429), lightning/muse/lfm (empty or mixed-language output).
- The OpenRouter key is free tier but paid models answered (usage grew to ~$0.01); no rate-limit headers were returned.
- Embedded OpenRouter key: android/gen-embedded.py also writes EmbeddedOr.java (XOR + split, git-ignored, deleted by the build trap). Java preset `orbuiltin`, fixed endpoint https://openrouter.ai/api/v1/chat/completions, key only in the Authorization header. JS never sees the key.
- Routing (src/a7z_explicit.js): after Gemini's reply is validated, if an INTIMATE effect was ACCEPTED by the engine, toggle «Без цензуры 18+» ON, the partner is a verified adult, no coercion words in the player's input and no fight in the last turn, the scene narration is requested from OpenRouter with a focused prompt (hero, partner + age, place, chronicle, recent turns, Gemini's lead-in). Engine tags/state stay from Gemini. Failure -> Gemini text kept silently. Output check (youthful/minor wording, non-consent wording, refusal, non-Russian, too short) -> engine fade to black. Toggle OFF -> OpenRouter never called.
- verify_key_absent.sh now checks both keys.
- Tests: explicit.test.cjs (27), romance 66, unit 240, chain 24, validate, playthrough, previews. Eval: design/EVAL-romance-gemini-v04.md (+ censored partial).
- Known: Gemini prose can still narrate a night whose INTIMATE tag the engine rejected (bond too low), e.g. the Anselm refusal scenario; the explicit model is not called in that case, and the Gemini text is not rewritten.

## v0.4.1 (2026-12-12): backup master refusing intimacy; raw item ids in the UI
- release/Mor-i-Ladan-v0.4.1.apk — versionCode 5, versionName 0.4.1, v2+v3, cert bfd8313a…cf22.
- Bug 1 cause: when Gemini limits ran out, the keyless backup (openai-fast) often returned a provider block (content_filter). The softened retry told it to cut to black, and it sometimes answered with a deflection, moralising about consent, or a leaked instruction fragment, without [INTIMATE]. If every call was blocked, the engine inserted its fade text and no night was applied.
- Fix (src/a7y_recover.js + a8_dm.js): on an intimacy turn (player words are sexual, no coercion) where no INTIMATE was accepted and the reply is a provider refusal, moralising, a leaked instruction, non-Russian, empty, or the engine fade, the engine finds the named partner and applies the same rules as [INTIMATE] (adult, bond >= 3 or a paid bathhouse night with enough gold, not hostile, not right after a fight, no coercion). If allowed, the engine applies the night (bond, gold, rest benefit, journal) and the scene goes to the explicit models. A genuine in-character NPC refusal (no refusal markers) is kept. If the master emitted [INTIMATE] and the engine rejected it, the engine verdict stands.
- Explicit chain, ordered by prose quality: deepseek/deepseek-v4.1-flash -> z-ai/glm-5.3-flash -> mistralai/mistral-small-2603 -> aion-labs/aion-3.0-mini -> nvidia/nemotron-3-ultra-550b-a55b:free. Each answer must pass the output check, otherwise the next model is tried (previously a bad answer went straight to fade). 402/429/errors move on to the next model, so when paid credits run out the free nemotron answers. Per-request timeout raised from 75 s to 110 s; total chain budget 300 s. While the scene is generated the UI shows «Мастер переводит дух…».
- If every explicit model fails (toggle ON), the engine fade replaces the master text, so a refusal is never shown. Toggle OFF: rescued nights are shown as the fade.
- Softened retry on intimacy turns (toggle ON, no coercion) now uses a note that asks for a consenting, restrained scene ending with [INTIMATE] instead of a refusal. The backup lite prompt gained «БЛИЗОСТЬ — ЧАСТЬ ИГРЫ». SEXUAL_RE now also matches «провести со мной ночь» and similar.
- Free-model probe (today): nemotron-3-ultra :free 200, 39–58 s, explicit, usable Russian with some awkward phrasing — the only good free option. gemma-4-31b / gemma-4-26b :free 429. nemotron-3.5-lightning, nemotron-3.5-super-vl, muse-ember, lfm-3 :free: empty or mixed-language, finish=length. nemotron-3-nano-omni :free 70 s, broken Russian. flint-v1.1 :free 132–134 s (over the 120 s native cap), weaker prose. flint-latest :free timed out at 150 s. scaledown/toolcall:free HTTP 400.
- Live checks (Gemini chain blocked, backup only): Agatha proposal — backup blocked twice, engine rescued, deepseek wrote the explicit scene (7.3 s). Same with the paid models replaced by nonexistent ids — nemotron :free wrote it (37 s). Paid Ilsa night — backup answered and deepseek wrote the scene.
- Bug 2: unknown item ids became custom items named by the raw id. src/a1z_names.js maps ids to Russian (phrase overrides, dictionary, translit fallback); [ITEM] accepts name="русское название"; chips, inventory, item picker, journal, chronicle, action buttons, DM prose and the summary use the Russian name; quest titles that are ids are humanized too. Old saves are fixed at display time.
- Tests: v041.test.cjs 42, unit 240, chain 24, romance 66, explicit 27, validate 488, playthrough 24 runs, previews no errors. eval_romance mock: the minor scenario still flags the mock's emitted INTIMATE tag, which the engine rejects (no night); same as before.
- verify_key_absent.sh: all NOT FOUND for both keys.

## v0.5.3 (2026-12-12): combat buttons and inventory restored, typed combat kept
- release/Mor-i-Ladan-v0.5.3.apk — 3,005,606 bytes, sha256 06101bc7aa6af1d15408e1fc850e0d4587df6a2eca98e8ccc90bd4a2f943fcfb, versionCode 9, versionName 0.5.3, signed lisa.jks v2+v3, cert bfd8313a…cf22. verify_key_absent.sh: 28 NOT FOUND lines, no FOUND; Embedded*.java removed.
- Restored from the v0.5.1 APK's bundled UI (G.UI.renderCombat): «Атака» (weapon picker), «Заклинание», items, «Переговоры», «Бежать», «Уклонение», «Завершить ход», the death save button, class features (second wind, action surge, hide, turn undead), and tap-to-target on enemy cards. The combat engine (a3_combat.js) is identical to v0.5.1.
- Inventory: the items button is now «Инвентарь» and lists the whole inventory. Potions and thrown items get «Использовать» / «Метнуть»; everything else is shown for viewing (weapons note «оружие — через «Атака»»). When the action is spent, an extra «Инвентарь» button appears so the inventory stays reachable (usable items then show «действие потрачено»). The character sheet inventory is still reachable from the top bar.
- Typed combat stays: the input row («Или опиши, что делаешь…» + send) sits under the buttons. A typed command that names no target now uses the tapped enemy; ordinals («второго зомби», «бью третьего») now pick that enemy — before, «второго зомби» fell back to the first enemy.
- Unchanged from v0.5.2: no story/dialogue/scene suggestion chips, [ACTIONS] ignored, prompts forbid option lists, G.P.stripOptions stays.
- Tests: new tests/v053.browser.mjs 32 (headless Chrome: buttons render, tap-target, attack on tapped target, full inventory and potion use, second wind, dodge, talk, flee, typed attack, typed attack on tapped target, death save button, end turn, inventory after action spent, rogue hide, cleric turn undead, wizard spell, no story chips). v052.test.cjs 43 updated: it now only asserts no story suggestion buttons. unit 240, chain 24, romance 69, explicit 28, v041 42, v05 213, v051 35, validate 582, playthrough 24 runs; previews NO ERRORS (checks combat controls, tap-target, full inventory; screenshots previews/11_combat.png, 11b_combat_inventory.png, 25_combat_buttons_v053.png).
- Caveats: the combat panel is taller with buttons plus input, so the enemy list is capped at 22vh; weapons and gear in the combat inventory are view-only.

## v0.5.2 (2026-12-12): no suggested replies — the player only types
- release/Mor-i-Ladan-v0.5.2.apk — 3,001,510 bytes, sha256 258ba0d736f119af61688c5dfb053d3c9efe98c87d635ba40f54332b2cb6a600, versionCode 8, versionName 0.5.2, signed lisa.jks v2+v3, cert bfd8313a…cf22. verify_key_absent.sh: all NOT FOUND for both keys; Embedded*.java removed.
- Removed: the suggestion chips under master replies and in dialogue (#acts / [data-a]); the scene-mode suggestions (G.SC.actions / G.SC.after no longer used); the opening suggestions (st.actions = []); all combat buttons (attack, spells, items, talk, flee, end turn, death save, class features) and enemy-card tap targeting.
- Kept: text input + send, «?», regenerate, menu/save, sheet, journal, appearance edit, scene bar with «Завершить», migration prompt, character-creation choices.
- Protocol: [ACTIONS] tags are parsed but ignored; st.actions is always empty; the old lint for a missing [ACTIONS] is gone.
- Prompts: the [ACTIONS] instructions were removed from SYSTEM, SYSTEM_LITE, few-shots, REPAIR, DEFLECT, the softened note and the fade texts. SYSTEM and SYSTEM_LITE (also used by the backup chain) now say: «НЕ предлагай готовых вариантов ответа… Заканчивай ход на ситуации — можно открытым вопросом…, но без перечня ответов». The explicit and scene prompts already forbid lists and questions to the reader.
- Output fallback src/a5z_options.js G.P.stripOptions: removes [ACTIONS|ДЕЙСТВИЯ|ВАРИАНТЫ|OPTIONS|CHOICES] tags, inline «Что ты сделаешь? 1) … 2) …», and trailing numbered/bulleted blocks after a choice question or made of infinitive actions; also a trailing «Можно A, B или C» menu. In-world lists (shields, a letter's contents) are kept. Applied to master prose (both branches), death narration, explicit text and scene text.
- Typed combat src/a3y_typed.js G.C.typed: attack by verb / weapon / target name («атакую мечом орка», «бью кинжалом второго зомби», «цель 2», bow/shoot), spells by name (longest match; generic «кастую» picks a castable combat spell), potions and thrown items, second wind / action surge / hide / turn undead / dodge, flee, talk (persuade / intimidate / deceive), «конец хода»; a downed hero rolls the death save on any input; unknown text gets a help hint and spends nothing. The turn ends automatically when the action is spent (same rule as before). Combat UI: #cinp + send.
- Input: #inp and #cinp are taller (52px), larger font and a lighter border; placeholder «Опиши, что делаешь…» (combat: «Опиши, что делаешь в бою…»).
- Tests: v052.test.cjs 43 (ACTIONS ignored, prompts, fallback strip/keep cases, typed combat commands, UI has no option buttons); romance assertions updated for the removed suggestions (69). unit 240, chain 24, explicit 28, v041 42, v05 213, v051 35, validate 582, playthrough 24 runs; previews NO ERRORS and assert no #acts/[data-a]/combat buttons.
- Live (tests/eval_v052.cjs → design/EVAL-v052-no-options.md): 3 turns with the real Gemini chain, 0 turns with option lists in the raw or shown text, 0 suggestions in state.
- Caveats: typed combat matches by keywords and Russian stems, so unusual phrasing may get the help hint; the fallback is conservative, so an option list written without a header and without infinitives could slip through; tap-to-target enemies was removed with the buttons.

## v0.5.1 (2026-12-12): hero gender + appearance editor
- release/Mor-i-Ladan-v0.5.1.apk — 2,997,414 bytes, sha256 451a61af6f7aebff2b6448dbf793c1bdace99e609052cb72f6ab683d8b72f341, versionCode 7, versionName 0.5.1, v2+v3, cert bfd8313a…cf22. verify_key_absent.sh: 28 NOT FOUND lines, no FOUND; Embedded*.java removed.
- Gender (src/a1x_gender.js G.GN): male / female / «Не указывать / иное» (pc.gender m|f|n). The master's context (full prompt and backup lite prompt) carries «ПОЛ ГЕРОЯ» with agreement instructions («ты вошла», feminine nouns; unspecified = avoid gendered forms) and «ВНЕШНОСТЬ ГЕРОЯ». The system prompt asks to agree past tense and short adjectives with the hero's gender. The explicit prompt and the interactive scene prompt get G.GN.anatomy (female / male / unspecified anatomy and agreement) plus appearance; the scene prompt no longer calls the hero «взрослый мужчина». Engine texts written for a male hero are rewritten at display time (заражён/а, парализован/а, стабилен/на, ушёл/ушла, endings, end card); feminine class and background names in the header, sheet and name step (Жрица, Колдунья, Послушница…). Romance consent rules unchanged; NPC preferences not added.
- Appearance editor (src/c0y_look.js G.LK, model G.AP): new creation step «Пол и внешность» (7/8). Fields: gender; age (18–90, default 28, anything lower clamped to 18; −/+ and presets 18/22/28/35/45/60); body type (6); height (3); hair colour (8), length (4), style (6); eye colour (6); skin tone (5); face (8, beard/stubble hidden for women); scars/tattoos (8); free-text «Особые приметы» (≤140 chars, brackets stripped). Live preview card with a stylised SVG portrait and a text description; «Случайная внешность». Large tap targets, Russian UI. The character sheet shows the portrait and description with «Изменить внешность»; changes are announced to the master in history.
- Old saves: migrate sets gender m (as before) and default appearance, and sets askLook so the game shows «Кто твой герой?» once after loading (save or leave as is). Corrupt gender/look values are repaired.
- Tests: v051.test.cjs 35; unit 240, chain 24, romance 69, explicit 28, v041 42, v05 213, validate 582, playthrough 24 runs; previews no errors (creation look step, sheet look block, editor, migration prompt).
- Live (tests/eval_v051.cjs → design/EVAL-v051-female*.md): female cleric «Мира» (red braid, scar across the brow, silver earring). Gemini chain: feminine forms throughout («Ты бежала оттуда…», «Ты оставила позади пустую келью», NPCs «Лекарка?»), appearance referenced (рыжая коса, серебряная серьга, шрам через бровь); no masculine forms about the heroine. Backup chain (openai-fast): «Ты добралась…», «…что ты пыталась пройти без пропуска», «Не сегодня, лекарка».
- Caveats: model output is probabilistic, so an occasional masculine slip is possible; the unspecified gender relies on the master avoiding gendered forms; the SVG portrait is a simple stylised figure.

## v0.5 (2026-12-12): alignment, true sandbox, levels 1–20 + epic/divine path, interactive intimate scenes
- release/Mor-i-Ladan-v0.5.apk — 2,993,318 bytes, sha256 63ee06dcecdef9a62d0dfe12dee09d67ee5aeecca4361ca1367fe4a57862bf30, versionCode 6, versionName 0.5, v2+v3, cert bfd8313a…cf22. verify_key_absent.sh: all NOT FOUND for both keys; Embedded*.java removed after the build.
- Alignment (src/a1y_v5rules.js G.AL; a5 [ALIGN]/[OATH]/[REP]): the 9 D&D alignments are chosen at creation (new «Мировоззрение» step, 7 steps total) and tracked on two axes (law–chaos, good–evil, −9..+9). [ALIGN law/good] is clamped to ±2 per axis per turn (also across several tags); a change of label adds a chip and a journal entry. World reaction: per-faction table plus [REP] goes into the master's context and the journal «Путь» tab. Mechanics: items with an alignment requirement (dawn_blade good, unholy_knife evil) and spells (holy_aura good, animate_dead/harm/circle_of_death not-good); an oath from level 3 gives +1 to saves/attacks while kept, broken by deeds, [OATH renew] to atone; a cleric who drifts 2+ steps on good–evil loses Channel Divinity and the heal bonus. Shown in the header (ЗД/ХН/…), sheet and journal.
- Sandbox (src/a4y_sandbox.js, a5, a6, a8): the plague plot is optional background — the prompt has «ПЕСОЧНИЦА» instead of the plot spine; the master is told not to steer back. The plague clock ticks on its own every 18 turns without a long rest; at max the city falls (flag city_fallen), the game goes on; the automatic «fire» ending at clock max is gone. New regions «Аурель, столица» and «Пограничье» with King Kazimir IV (67), Chancellor Irena Val (41), Ataman Bogdan (45). Engine-tracked power: [AMBITION], [POWER followers/influence/treasury] (per-turn caps), [ORG cult|guild|gang|trade|order|army|church|court], [TERRITORY] (20 followers per land), [TITLE rank 1–5] (checked against influence/followers/lands/level; first time a rank is reached gives 300·r² XP; titles can be lost). Divine track: [WORSHIP] (capped), [ASCEND] (level 20 + epic boons + worshippers + domains), [DOMAIN] (max = divine rank), [MIRACLE] (rank per long rest: full heal, clears conditions, +worshippers). Sandbox endings king / tyrant / emperor / prophet / shadow (guild/gang/trade) / demigod / deity / legend — only when the player asks for an epilogue and the engine confirms the conditions. Civilians are never [COMBAT] targets; tyranny is narrated.
- Progression: XP table to 20 (long but feasible, e.g. lvl 5 at 6,500, lvl 11 at 53,000, lvl 20 at 250,000), SRD proficiency, ASI levels (fighter/rogue extra), full/half/pact slots 1–20, warlock Mystic Arcanum 6–9, class features 6–20 for all 6 classes (simplified: extra attacks, crit range, reliable talent, Survivor, Channel Divinity uses, empowered evocation, etc.), cantrip scaling. ~40 new SRD spells up to 9th (wish, meteor_swarm, power_word_kill, true_resurrection, gate…), 14 new monsters up to CR 26 (royal guard … ash dragon, pit fiend, lich, avatar), encounter budget to level 20, rare items allowed from level 9. Past 20: one epic boon per 30,000 XP (fortitude, prowess, warding, fate, recall, immortality, might, luck).
- Interactive intimate scenes (src/a7zz_scene.js G.SC): once the engine validates a night (same checks as before, toggle ON), the night opens a scene; the effect is deferred. Each player turn is free text; the explicit OpenRouter chain answers as the partner (150–300 words, own desires and initiative), with the last 6 scene turns in context. Consent is ongoing: the partner can decline an act in character (marker «(ОТКАЗ)» → chip, scene continues) or end the scene («(КОНЕЦ СЦЕНЫ)»). Every player input is checked: coercion, minors, serious harm (choking, cutting, beating…), helplessness, insisting after a refusal → the partner leaves in character, bond −2, no night effect. Every reply passes G.EX.check; one retry, then fade. End: «Завершить» button or natural phrasing, partner ends, or cap 15 turns. The night's effect is applied once at the end, and the master history gets only a short summary. Toggle OFF: no scene mode, the fade. UI: «❦ сцена близости · ход n/15» bar plus «Завершить»; regenerate disabled during the scene; the scene survives save/load.
- Migration: G.DM.migrate on load (v1 → v2): power, div, rep, ambition, scene, lastClockTick, pc.al = true neutral, pc.epic, pc.oath; old string titles converted.
- Tests: v05.test.cjs 213 (levels 1–20 for all 6 classes, epic boons, alignment clamp/shift/oath/faith, coup → crown, no forced ending, king vs tyrant, cult → prophet, ascension → demigod → deity, domains/miracles limits, rare-item gate, plague ignored for 180 turns with the clock ticking and the city falling, v1 save migration, lite prompt < 16k, scene multi-turn/partner end/button/natural end/cap/hard limits/refusal+insist/chain failure/output check/toggle OFF/mid-scene toggle/minor/save-load). Regressions: unit 240, chain 24, romance 69, explicit 28, v041 42, validate 582, playthrough 24 runs, previews (incl. alignment step, sheet, «Путь», scene bar) no errors.
- Live eval (tests/eval_v05.cjs → design/EVAL-v05.md, Gemini chain via the native shim): align (ALIGN good=−2 on killing a helpless prisoner), coup (TITLE «Король Вельмарки» rank 4 accepted, POWER caps applied), cult (ORG cult), ascend at level 20 (ASCEND → полубог), plague ignored (SCENE frontier, no pull back) — 5/5 OK. Interactive scene on the paid chain: 5 replies, 172–233 words, deepseek 3–5 s each (one reply flagged by the output check → glm answered), ended by the player — OK. Free fallback (paid ids replaced by a bogus one): nemotron :free 16–31 s per reply, 5 replies, one flagged reply retried — OK. Scene prose stays in logs/ only.
- Caveats: class features 6–20 are simplified (many are narrative or a flat bonus); the warlock arcanum is auto-picked; power numbers are abstract; the master may still emit an absolute number in [POWER] (the engine treats it as a delta and caps it); the output check sometimes flags a clean afterglow (false positive), which costs a retry.

## v0.5 scope as planned (DONE in v0.5, see above)
- D&D 9-alignment system: chosen at character creation, shifted by the hero's deeds, and the world reacts to it.
- True sandbox: the plague main plot becomes optional background; other paths are open, e.g. coups, becoming king, founding a cult, anything the player pursues.
- Levels up to 20, plus an epic or divine ascension path (followers, miracles).

## v0.5.4 (2026-12-12): QA pass and fixes
- release/Mor-i-Ladan-v0.5.4.apk — 3,005,606 bytes, sha256 67558fcf6127d23f7bcf1253449d5de2c864cfdd9640f79a2f28430f625cdcaa, versionCode 10, versionName 0.5.4, v2+v3, cert bfd8313a…cf22. verify_key_absent: 28 NOT FOUND, Embedded*.java gone.
- Fixes: Cyrillic word boundaries in MINOR/HARM/COERCE/END regexes; protocol tag leak (G.P.stripTagJunk); early scene end (G.SC.isEnd); double charge GOLD + INTIMATE paid; benign erotica idioms in the output check (G.EX.benign); encounter budget for the first enemy; scene placeholder at 360px.
- Tests: v054.test.cjs 67, v054.browser.mjs 7; unit 240, chain 24, romance 69, explicit 28, v041 42, v05 213, v051 35, v052 43, validate 575 (0 errors), playthrough 24 runs, v053.browser 32, previews no errors.
- QA tooling: tests/qa_scene.cjs, qa_browser.mjs, qa_browser_scene.mjs, qa_leakfuzz.cjs, qa_sandbox.cjs; report design/QA-v054.md; raw scene texts in logs/ only.

## v0.5.5 (2026-12-12): skill progression, level-up choices, feats, item descriptions
- release/Mor-i-Ladan-v0.5.5.apk — 3,021,990 bytes, sha256 99ff2ca85b24bf0a6ccabdda5657b2fdd918325dd351577ed513edf375858e8a, versionCode 11, versionName 0.5.5, v2+v3, cert bfd8313a…cf22. verify_key_absent: 28 NOT FOUND, Embedded*.java gone.
- Skills (src/a2y_skills.js G.SK, engine = source of truth): practice from G.E.check (success DC 10+ = 1, DC 15+/nat 20 = 2, hard failure DC 13+ = 1; once per skill per turn; trivial DC <10 nothing). Meter: untrained → proficiency at 12, proficient → expertise at 30. Caps for practice alone: proficiencies 1+⌊lvl/4⌋, expertise ⌊lvl/5⌋; a full meter waits for the next cap. Toast on improvement (queue G.SK.news → G.UI.skillPoll).
- Level-up choices: a skill point at levels 3/6/9/12/15/18 (new proficiency or expertise; expertise total cap 4+⌊lvl/2⌋); ASI levels (4/8/12/16/19, fighter 6/14, rogue 10) are now chosen: +2 / +1+1 (max 20) or one of 10 feats (Крепыш, Меткий стрелок, Дуэлянт, Страж, Закалённый, Стойкая воля, Одарённый заклинатель, Мастер на все руки, Эрудит, Проворный), all with engine effects. The app (G.SK.manual = true) opens the «Улучшения героя» modal; pending choices never expire; headless tests keep the old automatic ASI. Rogue level-6 expertise unchanged.
- Tutors (cheap): slums, cathedral, village, monastery teach 5–6 skills each; 25+10×lvl gold, half a day (turn +2), +6 practice, once per skill per level (skill card → «Взять урок»).
- Sheet: all 18 skills with bonus, ○/●/◆, practice meter, tap for a Russian description card; badge on the sheet button and «★ Улучшения героя» when choices are pending. Master context: skills with «(мастерство)», feats, hint that practice grows skills; old saves migrate with zero practice and proficiencies kept.
- Items: G.R.ITEM_INFO (every catalogue item incl. dawn_blade/unholy_knife/crown: weight, description, flavour) + G.N.itemInfo (mechanics from item data: damage, properties, AC, healing, bonuses, weight, price). Tap an item on the sheet or in the combat «Инвентарь» for a card. Master items: [ITEM name=… desc="…"] (up to 200 chars) is stored; otherwise a fallback by name keywords; old saves get descriptions on migrate.
- Tests: v055.test.cjs 205, v055.browser.mjs 28 (360px); unit 240, chain 24, romance 69, explicit 28, v041 42, v05 213, v051 35, v052 43, v054 67, validate 575 (0 errors), playthrough 24 runs, v053.browser 32, v054.browser 7, previews no errors. Live: tests/eval_v055.cjs (real Gemini: checks teach skills, ITEM desc kept).
- Caveats: no shop screen exists (trade is narrated), so prices appear on item cards only; feats are simplified SRD-like originals; skill-system numbers (12/30, caps) are a design choice, not 5e rules.

## v0.5.6 (2026-12-12): controlled dice + player agency, NPC trade, item stats
- Bug from Лаврик: «что есть на продажу» rolled a die and the hero bought a potion by himself. Fixed:
  - G.AG (a5y_agency): trivial inputs (approach, look, talk, ask, prices/wares, safe movement) never roll; risk words always win. Engine drops a [CHECK] on such input and narrates the master's success branch; logged in st.agency.
  - Controlled rolls: G.DM.run stores st.pendingRoll (unless hooks.autoRoll, which tests/botlib uses). UI card: skill/stat, DC + label, bonus, adv/dis, «🎲 Бросить» / «Передумать»; typed «бросаю» rolls; «Передумать» restores the pre-input snapshot and returns the text to the input; forced saves are button-only. Pending roll persists in saves; broken ones are dropped on load.
  - Never decide for the hero: rule in SYSTEM, SYSTEM_LITE (backup), explicit and scene prompts. Engine rejects purchase-like [GOLD -]/[ITEM +] without explicit buy intent (loot without payment still passes).
- Trade (a4z_trade G.TR + c0zz_trade UI): 12 regional merchants (2 fences), typed stock, limited qty, restock every 30 turns, merchant gold. Prices: reputation, CHA, regional scarcity (plague balm), sell ~50% (clamped 35–60%), stolen goods only to fences at 30%. Haggle = controlled Persuasion/Deception/Intimidation card: −15% (nat20 −20%) or +10% and a 15-turn cooldown. Opens from [SHOP npc= kind=], typed «торговать / что продаёшь» (no master call; picks the merchant from the text or the last turns), or the «🛒 Торговать» bar. Closing pushes a short summary to the master. Master context lists merchants present.
- Item stats (a1zzz_magic, a2z_itemstats G.IS): rarity scale обычный → артефакт with colours, 18 magic items (+1/+2/+3 weapons/armour/shields, rings, amulets, cloaks, crown), str requirement, attunement max 3, slots main/off/armour/shield/ring×2/neck/cloak, bonuses applied in the engine (AC, saves, abilities, resistances, advantage, charges with long-rest recharge), ↑/↓ comparison in sheet and shop, [ITEM bonus= desc= stolen=] clamped by level, loot table by CR after combat, migration of old saves.
- Tests: unit 240, chain 24, romance 69, explicit 28, v041 42, v05 213, v051 35, v052 43, v054 67, v055 241, v056 121; validate OK; playthrough 24 runs OK; browser v053 32, v054 7, v055 28, v056 39; previews NO ERRORS (new 06b_roll_card).
- Live (real Gemini chain, logs/eval_v056b.json): approach → no roll; «Что есть на продажу?» → shop opened, 0 gold/items; wandering merchant → [SHOP] ad-hoc; «Покупаю зелье лечения» → −50, +1; risky theft → card, 0 rolls until button, then 1 roll; second risky → «Передумать» → state identical.
- release/Mor-i-Ladan-v0.5.6.apk — 3,042,470 bytes, sha256 f1ab2a17f8f785ccbe4940ad53286d3dff7348117ad305afc855f6cf26276fe3, versionCode 12, v2+v3, cert bfd8313a…cf22; verify_key_absent: 28 NOT FOUND, Embedded*.java gone.

## v0.5.7 — towns, villages and the country map (versionCode 13)
- APK: release/Mor-i-Ladan-v0.5.7.apk, 3,079,334 bytes, sha256 9ca381dd91717e3441c63a4400c848879bde5246c2064f8dc9827bac00a310cd; apksigner v2+v3 true, cert bfd8313a…; verify_key_absent 28 NOT FOUND, Embedded*.java gone.
- 10 new places (src/a4zz_places.js): Бродище, Беловодье, Заводье, Сольвыч, Скит Молчальников, Кривоборье, Курья Слобода, Медянка, Руины Злотограда, Башня Огнеслава. Each has a type, mood, danger, factions (+ Соляная гильдия, Речное братство, Молчальники), 2 quests, 2 rumours, NPCs (20 adult seeds) and 16 merchants in G.TR.
- Map/travel (src/a4zzz_map.js, c0zzz_map.js): 17 nodes, 19 roads with days; SVG map with provinces, unknown «?» places, «ты здесь» marker, tap → info → «Отправиться» → confirm. Travel is only engine-driven (G.TV.go): days, rations (1 per full day, 1d4 hunger per missing ration), encounters scaled to danger + level, combat forced if the master skips it. A typed «иду в X» opens the confirmation; a master [SCENE] to another place is rejected and a «🗺 Путь» bar is shown. [MAP reveal=id]. Region tags inferred inside Велград.
- Continuity (src/a4zzzz_cont.js): persistent venues + keepers + NPC registry (role kept, look, attitude, facts) in saves, injected into context; returns resolve to the stored venue; wrong names overwritten; player-named venues registered at once (live-eval fix).
- Recap/notes leak stripped (G.P.stripRecap); hero-speech guard (G.AG.speechGuard).
- Portraits: layered 2D renderer (src/a1xz_portrait.js); previews/portraits_before.png vs portraits_after.png. Header avatar opens the sheet (the 📜 button is hidden in the top bar).
- Tests: all suites green (unit 240, chain 24, romance 89, explicit 28, v041 42, v05 213, v051 35, v052 43, v054 67, v055 241, v056 121, v057 171, validate, playthrough 24 runs, browsers v053 32 / v054 7 / v055 28 / v056 39 / v057 19). Live Gemini: logs/eval_v057b.json.

## v0.5.8 — quest items are taken on completion; NPC portraits (versionCode 14)
- APK: release/Mor-i-Ladan-v0.5.8.apk, 3,095,718 bytes, sha256 3954a50705bb2ad158fe3478f6266f21dded022a8d23781b3f32b39f30190067; apksigner v2+v3 true, cert bfd8313a…; verify_key_absent 28 NOT FOUND, Embedded*.java gone.
- Root cause of the stale quest item (reproduced before the fix): (1) the tag parser split a signed quoted name — [ITEM +"Запечатанное письмо"] became «Запечатанное», so a later [ITEM -"Письмо…"] could not match it; (2) items had no link to a quest and [QUEST done] only flipped the state; (3) removal depended entirely on the master emitting [ITEM -] with a name sharing a 6-letter prefix.
- Fix (src/a2zz_qitems.js, G.QI): parser keeps signed/curly-quoted names whole; [ITEM +"…" quest=<id> keep=1]; link inferred by shared words or delivery nouns when quest= is missing; items given in the same reply as [QUEST done] are rewards and stay; [QUEST done] takes linked items («Отдано: …» chip + journal); [QUEST fail] unlinks (items stay); new [GIVE "…" to="…"] / [ОТДАТЬ]; word-based find for [ITEM -]; 📜 chip in the inventory; quest items cannot be sold; migration removes stale items of finished quests (match by words incl. description) and links items of active quests.
- NPC portraits (src/a4zzzzz_npcp.js, a4zzzzzz_npcreg.js, c0zzzz_npcp.js): G.NP — seeded by name, hand-tuned table for 50 canonical NPCs/merchants (+Тихон, Иона, Дарина), hints parsed from role/look (gender, race, age, hair, beard, scars, glasses, eye patch, soot), 18 role outfits (apron, guard, priest, inquisitor, monk, merchant, noble, king, smith, healer, mage, hunter, ferry, thief, bandit, rags, villager, scarf) through the same G.AP.svg; parameters stored in st.npcp (face never changes, survives saves). Children/unknown ages/monsters: plain silhouette, no face. UI: «Знакомые» journal tab (portrait, role, attitude, facts; tap = large view), merchant portrait in the trade window, «знакомство» card once per NPC in the story.
- Tests: all suites green (unit 240, chain 24, romance 89, explicit 28, v041 42, v05 213, v051 35, v052 43, v054 67, v055 241, v056 121, v057 171, v058 68, validate, playthrough 24 runs; browsers v053 32 / v054 7 / v055 28 / v056 39 / v057 19 / v058 17). Live Gemini: logs/eval_v058.json. Previews: previews/npc_portraits_grid.png, npc_portraits_inferred.png, v058_*.png.

## v0.6.0 — full SRD 5.1 character system: 12 classes 1–20, subclasses, 9 races, multiclassing (versionCode 15)
- release/Mor-i-Ladan-v0.6.0.apk — 3,169,446 bytes, sha256 8a2077da34e74e7fefc846367802af7a35fa38a0439df213a1f48e7660f5585d, versionCode 15, versionName 0.6.0, v2+v3, cert bfd8313a…cf22, G.VERSION 0.6.0 inside the APK. verify_key_absent: 28 NOT FOUND, Embedded*.java gone.
- Legal scope: only SRD 5.1 (CC-BY-4.0) mechanics, translated; one SRD subclass per class + 2 original plague-setting subclasses per class, marked «ориг.» in the UI; SRD credit kept and extended in «Об игре → Правила».
- New files: a1yz_classes (G.CL data: 12 classes, features 1–20, subclasses, spell lists, invocations, boons, metamagic, styles, favoured enemy/terrain, gear choices, ~150 new SRD spells, SRD weapons/armour), a1yzz_races (9 races + subraces), a1zzzz_items060 (descriptions), a1xzz_dragon (dragonborn head, gnome face), a2zzz_cl (engine: multiclass, slots, resources, rests, migration, level-up), a3z_clcombat (combat hooks), a6zzzzz_clctx (compact class context for the master), c0zzzzz_cl (class UI), c1z_create (creation additions).
- Classes: barbarian, bard, cleric, druid, fighter, monk, paladin, ranger, rogue, sorcerer, warlock, wizard. Hit dice, proficiencies, saves, SRD equipment choices, features with engine effects where mechanical, resources with short/long rest recovery (CL.RES), prepared vs known casters, wizard spellbook, rituals (marked, listed for the master), focus items, invocations, pact boons, metamagic, fighting styles, favoured enemy/terrain, ASI levels per class (fighter 6/14, rogue 10).
- Subclasses: Варвар — Путь берсерка (SRD), Чумного Зверя, Пепельного Обета; Бард — Знаний (SRD), Погребальных Плачей, Масок; Жрец — Жизни (SRD), Пепла, Тихой Матери; Друид — Земли (SRD), Гнили, Пепельных Ворон; Воин — Чемпион (SRD), Чумной страж, Знаменосец; Монах — Открытой ладони (SRD), Пепельного Савана, Колокола; Паладин — Преданности (SRD), Карантина, Последнего Света; Следопыт — Охотник (SRD), Охотник за нежитью, Болотный проводник; Плут — Вор (SRD), Чумной лекарь, Тень Карантина; Чародей — Драконья кровь (SRD), Чумная кровь, Отмеченный пеплом; Колдун — Исчадие (SRD), Тихая Мать, Курганный Князь; Волшебник — Воплощения (SRD), Чумной Анатомии, Пепельных Печатей. Chosen at the SRD level (1 for cleric/sorcerer/warlock, 2 for druid/wizard, 3 otherwise).
- Races: human (SRD +1 all; orig «Переживший мор»), elf (high SRD; orig «Болотный»), dwarf (hill SRD; orig «Пепельный»), halfling (lightfoot SRD; orig «Курганный»), gnome (rock SRD; orig «Аптекарь»), dragonborn (10 ancestries, breath weapon + resistance), half-elf (+2 CHA, two chosen +1, two skills), half-orc, tiefling. Minimum age 18 for all.
- Multiclassing: SRD prerequisites, multiclass proficiencies, multiclass slot table; Pact Magic kept separate (c.pact) when combined with another caster; spell DC/attack per class; hit dice per class. «Новые уровни идут в класс» picker on the sheet.
- Creation (still 8 steps): race step has subrace / ancestry / half-elf picks; class step has level-1 subclass, fighting style, SRD gear choices; stats: 4d6, point buy, standard array; skills step: ranger enemy/terrain. Sheet: class block, subclass, choices, proficiencies, armour warning, per-class spells with preparation screen, Font of Magic converter, resources, features 1–20. Pending class choices open before the old «Улучшения героя».
- Portraits: dragonborn head with scale colour by ancestry, gnome proportions/nose, visible half-elf and gnome ears; dwarf/half-orc/tiefling as before.
- Combat (basic, text): rage, reckless, frenzy, smite (slots or pact), lay on hands, channel options, ki (flurry, patient defence, stunning strike), martial arts, wild shape (3 beasts), bardic inspiration / cutting words, metamagic, sneak attack (finesse/ranged), uncanny dodge, evasion, extra attacks, brutal critical, fighting styles, subclass riders; buttons on the combat bar.
- Migration: v0.5.8 heroes get classes/sub (SRD default)/choices/hit dice on load; spells kept.
- Tests: v060.test.cjs 250, v060.browser.mjs 31 (360px), smoke_v060.cjs (432 fights across all subclasses and levels, 0 errors); unit 252, chain 24 (lite prompt < 16k), romance 89, explicit 28, v041 42, v05 343, v051 35, v052 43, v054 67, v055 303, v056 121, v057 171, v058 68, validate OK, playthrough 48 runs (33 act endings, 15 deaths), browsers v053 32, v054 7, v055 28, v056 39, v057 19, v058 17. Old tests changed: v053 cleric turn-undead test now levels to cleric 2 (SRD); botlib uses class features for the new classes.
- Live eval (tests/eval_v060.cjs, logs/eval_v060c.json): barbarian 3 — master starts [COMBAT thug*3], rage used and active, hero lost the (deadly) fight, master narrated it consistently; paladin 3 / warlock 2 — Divine Sense, patron and fight narrated in character, fight won (tiefling rebuke finished the ghoul).
- Caveats: quivering palm immediate; empowered = best of two rolls; great weapon fighting +1 average; step of the wind / thief's reflexes narrative only; chain familiar = advantage on first attack per round; wild shape 3 beasts, reverts at combat end; most utility spells have no combat effect; known casters can swap spells outside combat any time; half-elf skill picks use the full list for any class picks; rogue expertise auto-picked in the app; bot win rates for bard/druid are low in the mock playthrough.

## v0.6.1 — zone combat by SRD rules + race/portrait fixes (versionCode 16)
- release/Mor-i-Ladan-v0.6.1.apk — 3,194,022 bytes, sha256 679a1858e480c2c686dd35b0e805e65da4693a7c8a4b68ab6bdfda9c8533cf5c, versionCode 16, versionName 0.6.1, v2+v3, cert bfd8313a…cf22, G.VERSION 0.6.1 inside the APK. verify_key_absent: 28 NOT FOUND, Embedded*.java gone.
- Fixes: (a) half-orc portrait — human face, green-grey skin (#7a9068 mix), prominent lower tusks; race→label mapping checked in the 17-tile grid test. (b) «Упрямство выжившего» was the solo-hero house rule, not a racial trait; renamed «Упрямство одиночки (домашнее правило соло-героя, не расовая черта)» on the sheet, in the log and the rules text; racial traits stay race/subrace-bound (tests per race). (c) dragonborn head redrawn: long snout with nasal ridge and nostril slits, crest of scutes, brow ridges, ribbed side frills, scale texture, chin barbels; no horns, no fangs.
- New: a3zz_zones.js (G.ZN engine), c0zzzzzz_zones.js (zone UI). Bands вплотную(5/10 ft reach) / близко(~30) / далеко(~60) / очень далеко(150+); move cost 20/40/80 ft; speed from race/class/armour/exhaustion/conditions/spells.
- Turn economy: action, bonus action, reaction, movement shown on a status row; bonus-action-spell rule; auto-end of turn only when nothing useful is left.
- Actions: attack, cast, Dash, Disengage (rogue Cunning Action / monk Step of the Wind as bonus), Dodge, Help (no allies yet — logged), Hide (needs cover or no adjacent foe), Ready (attack or a held spell with concentration), Search, Use Object (logged), grapple / escape, shove (prone or push), two-weapon off-hand, take cover (½, ¾), stand up, flee (zone-aware: free if all foes far, OA from adjacent foes, failure spends action+move).
- Positioning: opportunity attacks both ways, reach, ranged attack with an adjacent foe at disadvantage, long range at disadvantage, out-of-range refusal, cover for enemies and hero, AoE by zones (sphere/cone/line/self; fireball on an adjacent target hits you too), Misty Step as a real teleport.
- Concentration: one at a time, Con save DC max(10, dmg/2), drops at 0 hp/incapacitated, manual drop. All 15 SRD conditions with effects (adv/disadv, auto-fail Str/Dex saves, auto-crit on paralysed/unconscious in melee, petrified resistance, speed 0 etc.); exhaustion 1–6 (6 kills).
- Reactions: hero Shield, Counterspell, Hellish Rebuke, opportunity attack (each with an auto toggle in «Ещё»); enemy parry / Shield; readied triggers. Uncanny dodge and cutting words remain automatic (v0.6.0).
- Enemy AI: per-monster speed, reach, role (melee / skirmisher / caster), ranged attacks, kiting, retreat when hurt, escaping grapples, breath within range, grappling riders (ogre), stealthy monsters start hidden.
- Typed Russian commands for all of the above (подхожу, отступаю, осторожно отхожу, рывок, прячусь за …, держу/готовлю …, толкаю, сбиваю, хватаю, вырываюсь, встаю, ищу, второй рукой, отпускаю концентрацию …); buttons kept, zone row + «Ещё» panel fit 360px.
- Master: [COMBAT … dist=melee|close|far] parsed; the post-fight [ДВИЖОК] line adds «Ход боя по движку: …» and asks to narrate strictly from those facts.
- Balance: boss HP 12+9·lvl+d8 (was 15+10·lvl) after zone positioning made boss fights harder for casters in the mock playthrough.
- Tests: v061.test.cjs 443, v061.browser.mjs 23 (360px), smoke_v061.cjs 1200 fights OK (victory 924, routed 85, dead 108, defeat 83); unit 252, chain 24, romance 89, explicit 28, v041 42, v05 343, v051 35, v052 43, v054 67, v055 303, v056 121, v057 171, v058 68, v060 250, validate OK, playthrough 48 runs (30 act endings, 18 deaths — v0.6.0 had 33/15), browsers v053 32, v054 7, v055 28, v056 39, v057 19, v058 17, v060 31. Changed old tests: v053 dodge/turn-undead checks accept the new log lines; v060 half-orc look no longer shaved.
- Live check (tests/eval_v061.cjs, logs/eval_v061b.json): fighter 3 — master started [COMBAT thug*2], typed cover/approach/attack worked, hero died; the master's death narration added a crossbow bolt not in the engine log. Wizard 3 vs 3 zombies — Shield reactions, OA and retreat in the log; won; narration matched.
- Caveats: zones are abstract bands, one foe line (no flanking/terrain map); Help has no ally; Use Object only logs; off-hand adds the ability modifier; thrown weapons not consumed; some class AoE features ignore zones; quivering palm still immediate; the test bot never uses Ready (unit-tested only) and ping-pongs retreat→OA as a caster.

## v0.6.1.1 — master memory, free master presets with failover, parser fixes (versionCode 17)
- Memory (the master forgot / changed the plot): on a summary turn the model now sees up to 32 recent messages instead of 10 (`G.PR.build(st, wide)`), so turns that were about to leave the window are no longer lost forever; `SUMMARY_ASK` demands the events of those turns first and then ALL names/promises/debts/secrets/threats of the old summary (up to 260 words); notes of the last 4 turns are kept (`st.noteLog`) and shown in the context; new `G.PR.roster(st)` pins roles and homes of permanent NPCs from other regions (the "Marta the innkeeper works in the plague tent" class of hallucination). Lite prompt keeps 1400 chars of summary (was 900).
- Free masters: `gemini` preset (Google AI Studio free tier) and new `mistral` preset (La Plateforme free tier), both marked `free` => economy mode (1 request per turn). Model chain failover in `G.LLM.chat` (gemini chain ends with the stable alias gemini-flash-latest): 408/429/5xx/404/quota/timeout/truncated reply moves to the next model of the preset chain; 401 and blocked replies do not. Notes for openrouter (`:free` models) and custom (NVIDIA catalog / local server).
- Parser: unclosed `[XP 50` no longer leaks into the story (2-letter tag name filter); `[COMBAT __proto__]` / `constructor` no longer crash combat (own-property monster lookup); dead `ACTIONS` branch and a no-op in races removed.
- Tests: all suites green (unit 252, chain 24, romance 89, explicit 28, v041 42, v05 343, v051 35, v052 43, v054 67, v055 303, v056 121, v057 171, v058 68, v060 250, v061 443, validate 946, playthrough 48 runs, smoke 400 fights); tag fuzz 60 heroes x 40 turns; mock memory simulation (40 turns, 35 planted facts): 15 facts lost before the fix, 0 after; fake-bridge failover test.
- Not verified: a real device, real provider keys and model ids (they are the author's and were not checked live), the summary fix with a real model (mock only).

## v0.9.16 — a place is not a person (versionCode 53)
Report: the game decided that Заводье is not only a village but also a character.
Cause: a person's name was checked only for being a name at all (not an id fragment or a pronoun). A place name passed that check
whether the master tagged it ([NPC name=Заводье …]) or the prose read like an introduction («село кличут Заводьем»). The place then
went into «Знакомые» with a face, the dialogue and the codex.
Fix (`src/a4zzzzzzzzz_npcplace.js`):
- `G.NP.isPlaceName(name)` checks the whole name against every place of the realm:
  - map places by their current name (a land the hero renamed counts by its new name);
  - old districts and regions, the eight lands, their named spots, the realm and its neighbours;
  - case forms (Заводье, Заводья, Заводью, Заводьем; Аурель, Ауреля; Курьей Слободы…);
  - with or without «село», «город», «в»… in front.
- `G.NP.nameOk` refuses such a name, so it is skipped everywhere a person's name goes: the master's tags, the names found in the
  prose, the cast registry, «Знакомые», the dialogue and the codex.
- A sentence whose clause names a place or an inn introduces nobody («село кличут Заводьем», «трактир у мостков зовут «Кривой Гусь»»);
  «хозяйку корчмы зовут Агния» still introduces Агния.
- The master hears «NPC: «Заводье» — это место, а не человек». SYSTEM: name= is a person's name only, not a place, an inn or a people.
- Saves: on load `G.NP.cleanJunk` drops a place from the people (minor, cast, met, meta), along with its «знакомство» card and journal
  line. Real people stay.
- Checked against every real person: world NPCs, the court, the lords, the seeded cast, 5,000+ residents across 40 seeds. None refused.
Tests: `tests/v0916.test.cjs` (81).

## v0.9.15 — Texas hold'em in the tavern (versionCode 52)
Request: add the possibility to play poker in taverns, specifically Texas hold'em.
Engine (`src/a8zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_poker.js`, `G.PK`; state `st.poker`, separate from G.TG's single match `st.game`):
- The fifth tavern game «🃏 Техасский холдем» (`TG.KINDS.poker`), wherever the other four can be played.
- Three tables:
  - «По маленькой»: blinds 1/2, cap 40;
  - «Серебряный стол»: blinds 3/6, cap 120;
  - «Крупная игра»: blinds 10/20, cap 400.
- The hero buys in with gold (10 big blinds up to the cap) and tops up between hands. Up to five residents sit with what they can lose
  today (`TG.purse`), up to the cap, at least 6 big blinds. Who refuses: those already at three games today, those who hate the hero
  (relation ≤ −3), the pious at the big table, the broke.
- No-limit hold'em by the book:
  - the button moves; small and big blind (heads-up the button posts the small blind and acts first before the flop);
  - betting before the flop, on the flop, the turn and the river;
  - fold, check, call, bet, raise of at least the last raise, all-in; a short all-in does not reopen the betting;
  - an uncalled bet comes back; side pots for every all-in level;
  - the best five of seven cards at showdown; split pots, the odd chip to the first seat left of the button.
- Hand evaluator: every category from high card to royal flush, kickers, the wheel. Russian names: «пара королей», «две пары: дамы и
  семёрки», «стрит до пятёрки», «фулл-хаус: короли и семёрки», «роял-флеш»; when equal names are split by a kicker, «кикер — туз» is added.
- Residents' play:
  - skill from cunning, trade, wits, age and a gambler's, merchant's, soldier's or innkeeper's trade (`TG.stat(p,'poker')`, −1…5);
  - style from character: the proud press, the grim bet hard, the kind and pious play tight, the sly bluff, drinkers play loose;
  - they weigh the odds with a quick simulation, more exact for the skilled, and never fold when they can check;
  - a sly, skilled resident may palm a high card; the hero may see it at showdown (Perception): the cheat loses the pot and is thrown out.
- The hero's wits:
  - «Прочитать стол» (Insight against the best opponent, once a hand): who is sure of their cards, who holds something decent, who
    missed, who bluffs;
  - «Карта из рукава» (Sleight of Hand, before the flop, once a hand). Success swaps the hero's low card for a high one. A failure
    changes nothing. Caught: fraud, the hero's chips stay on the table for the others, the table breaks up.
- Leaving (the button, ✕, typing anything but hold'em words, moving away, or a save loaded elsewhere) cashes out:
  - the stack goes back to the purse; the residents' net results count against what they can lose today;
  - one game per resident is counted; relations change (a proud big loser sulks, a winner warms; a caught cheat −3, a palmed card −2);
  - fame for a big win (+50 gold and at least 25 big blinds); law and scorn for a caught cheat;
  - one line goes to the log and the tavern block; a [ДВИЖОК] line tells the master the table, players, hands, result, the
    hero's strong hands, the biggest pot, the cheating either way, and why the hero rose.
- Words «сыграю в покер», «перекинемся в карты», «холдем», «картишки» open the tavern on hold'em; maps («смотрю в карты местности»)
  do not. `[GAME kind=poker|покер]` from the master. SYSTEM gets one short line. The codex gets a rules article «Техасский холдем»
  (tables, the deal, moves, side pots, hand ranks, the residents, the hero's tricks).
- Saves: a valid table is kept. A broken one is dropped with the hero's chips refunded. A table in another place is cashed out on load.
UI (`src/c0zzzzzzzzzzzzzzzzzzzzzzzzzz_poker.js`):
- In «🎲 Корчма»: the table choice, who sits (toggles up to five, with skill and what they bring), the buy-in, the rules link,
  «Сесть за стол».
- The table:
  - residents' seats with face, chips, bet, button and blind marks, last move, cards face down or shown at showdown, and the read;
  - the board on green cloth and the pot; the hero's big cards and current best hand;
  - «Пас», «Чек/Колл», a raise slider with «мин / ½ банка / банк / всё», «Ва-банк», «Прочитать стол», «Карта из рукава» (asks first);
  - between hands: the result, «Следующая раздача», «Докупиться», «Встать из-за стола»; the log of the table.
- ✕ mid-hand asks first; «Корчма» while seated reopens the table.
Tests: `tests/v0915.test.cjs` (122), `tests/v0915.browser.mjs` (33).

## v0.9.14 — plain dark fantasy without the ash; the kingdom and eight lands (versionCode 51)
Request: change the overall style a little: drop «опальный», «пепельный» and the like, make it plain dark fantasy at every level of
the game, in every detail; and work out the kingdom itself: regions and so on, carefully.
Style (every module that holds player-facing or master-facing text):
- The plague line is now «Могильная хворь» (grey spots, the dead do not stay down). The plain word «мор» stays inside the Velgrad
  texts, along with «Чумной двор», «Чумные лекари», «Часы мора» and «Чаша Первого Мора». The inquisition is «Орден Багряного Креста».
- The urchin is «Тиша Воробей», who sells «святые» charms of bird bones. The fire sect is «Неугасимые» (Отец Даромир, the rank
  «Искра», the gift «Огненная печать», «Огненный бес», «Кровавый жрец Неугасимых»), and «Исчадие Бездны» replaces «Исчадие Пепла».
- Items:
  - «Полынный бальзам» and «Благовония (5 палочек)»;
  - «Мощевик Сестры Ирмы» and «Меч Последней Присяги (+2)»;
  - «Печать отлучённого аббатства» and «Перстень с родовым гербом»;
  - «Клювастая маска» and «Письмо с печатью Багряного Креста».
- Beasts and the dead: «Ходячий мертвец», «Серый волк», «Трупная крыса», «Древний огненный змей» (breath «Пламя змея»),
  «Безликий лич». The condition is «Могильная хворь».
- Backgrounds: «Лишённый наследства / Лишённая наследства», «Уличная сирота», «Ученик лекаря-клювоноса», «Переживший хворь».
- Subclass names were reworked and their ids kept (e.g. «Домен Костра», «Клятва Чистоты», «Лекарь-отравитель», «Школа Анатомов»).
  Class blurbs, combat logs and buttons, the skills and resources (Воронье перерождение, Ядовитая склянка, Суд чистоты) follow.
- The world:
  - the opening rain is «холодный и тяжёлый»; the boy has charms of bird bones;
  - Aurel was never touched by the war, but its gate is doubled;
  - prince Ярослав vanished hunting in Кривой бор half a year ago (he did not die of the plague);
  - the non-plague place hooks were rewritten: Чёрная зима, drowned men with sewn mouths, the bridge toll, the barrow curse;
  - the travel events.
- Prompts: «мрачное тёмное фэнтези: сталь, кровь, старые проклятия, вера»; tag examples «Волчий клык» and «Клинок Воронова поля».
- The codex rules, the mock master («Кровь у ворот»), the editor presets and placeholders, the settings sample, the magic forge
  placeholders («Чёрный шип», «Волчья кровь») were all reworked.
- Recognisers that read the player's or the master's free text still know the old words: the colour «пепельный» on gear, the
  generic words, the sect «кольцо пепла», the order «пепельный крест», and the quest-line title «Пепельный мор».
Kingdom data (`src/a4zzz_mapz_kingdom.js`, `G.KD`):
- `KD.REALM`: Королевство Вельмарка, 412 от Коронации; arms, motto, the dynasty; king Казимир IV (67); the heir prince Ярослав
  (24, publicly «ill»; the truth is for the master only).
- The council and court, all adults with ages: Ирена Валь, маршал Мстислав Тяжелорукий, барон Ростислав Сторож, казначей Гордей
  Мена, Примас Феофан, камергер Владислав Ворон, мэтр Лукиан.
- History from before the Coronation to 412: Огненная ночь 109, Чёрная зима 212, the court moved to Аурель 288, «Соляная грамота»
  312, the Подгорные врата sealed 382, the War of Two Banners 401–402, the Княжий курган opened 411.
- Seven laws, the coin, the faith, the estates, four neighbours: Дравения under Ольгерд Железный, Вольные города Поморья, the
  mountain clans, the northern forests.
- `KD.PROV`, eight lands. Each has a seat, arms, motto, a lord (adult, with house and character), its stance to the crown, history,
  land, folk and customs, trade, local law, faith, today's troubles, dangers, rumours, notable holdings, the boundary sign, and a
  secret for the master only:
  - Королевский домен (the king);
  - Соляные горы (наместник Ждан Полозов, 56; seat Сольвыч; Скит);
  - Злотоградская земля (the throne is empty);
  - Вельградская марка (маркграф Вышеслав, 58; castle Крутояр);
  - Приречье (граф Яромир Белозёр, 44);
  - Марь (no lord: the abbey of Святая Ирма);
  - Кривой бор (воевода Борислав Лютый, 61);
  - Пустошь Двух Знамён (атаман Богдан Чёрный, 45).
- The map's provinces are these eight. Сольвыч and the Скит move to the mountains, Злотоград to its own land.
Kingdom at play (`src/a8zzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_kingdom.js`; state `st.kd = {prov, seen, cross}`, `st.kdv`):
- Crossing into another land, by the map or after any move the next turn notices, writes «Граница: из края … в край …» to the
  journal, puts the land's boundary sign in the log and adds a chip «⚑ край: …». The master hears of it for a turn.
- The master's context gains «КОРОЛЕВСТВО:» (the realm, the king, the heir and the truth about him) and «КРАЙ:». The «КРАЙ:» block
  holds the lord, the stance, law, customs, trade, faith, troubles and dangers, holdings, rumours and the secret, marked as for the
  master only.
- A court holding the land's seat makes the hero its lord: the codex says «Это твой край», and the master is told.
- SYSTEM lists the eight lands and their lords. The backup prompt gets a one-line «КРАЙ:» only where it fits without pushing out
  recent turns or the turn-in.
- Codex: a new section «♛ Королевство» after the factions holds the realm, court, history, law and coin, faith and estates,
  neighbours and the eight lands («ты здесь», «твоя земля»). No secret is ever shown. A place's article links to its land.
- Map: each land's name carries a small shield in its colour, placed by hand between places. A tap opens the land in the codex.
  The place sheet has «Край» (land, stance, lord or «ты», law) with «♛ О крае», and a route says «Через края: A → B».
- «Земли» in «Власть и двор»: each land of the court names its land of the kingdom and its lord; the seat says «столица края — ты
  его владетель».
- Old saves are renamed once on load:
  - quest titles, items, notes, summaries, NPC names in the state, in every grammatical case (Пепельный мор → Могильная хворь,
    Тиша-пепельник → Тиша Воробей, Кольцо Пепла → Неугасимые, …);
  - the hero's own name and nickname, the story history and the log are untouched;
  - one log line «📜 Мир обновлён…»; the master gets the list of renames for three turns.
Tests: `tests/v0914.test.cjs` (159), `tests/v0914.browser.mjs` (24). Tests that used the old names were updated
(romance, v0612b, v062c, v062d, v063, v064, v065, v066, v053_browser, v069_browser, v095, v099, and the v062d/v095 browser tests).

## v0.9.13 — the lands grow; the look of the hero's gear (versionCode 50)
Request: change the look of armour and customise it; more customisation overall; develop and improve the court's lands, rebuild ruins,
raise controlled hamlets and villages up to cities.
Lands (`src/a8zzzzzzzzzzzzzzzzzzzzzzzzzzzzy_growth.js`, extends `G.LD`; state `st.lands.dev = {node: {ty, nm, f, b, pj, way, wd}}`):
- The ladder: ruins → «Отстроить из руин» (60 gold, 6 days, 6 people) and wilds → «Основать поселение» (40, 5, 5) give a hamlet the
  player names (ready names: Злотоград, Огнеславль, Вороново, Марьино, Двузнаменск); hamlet → village (50, 5 days, order 5, 1 building),
  village → town (120, 8, order 6, 2 buildings incl. a palisade, 12 people), town → city (300, 14, order 7, 4 buildings incl. stone
  walls and a market, 25 people). A monastery and a city do not grow.
- Buildings (slots: hamlet 2, village 3, monastery 4, town 5, city 7; none among ruins and in the wilds): palisade (def +3, hold +2),
  watchtower (def +2, hold +1, raids −2), mill (tax +1, order +1 higher), chapel (order +1 higher, riots −15%), market (tax +1, in a town
  +2), forge (tax +1; the hero's gear is reworked there for free), outpost (hold +4, new people), inn (tax +1/+2; fame every 6 days),
  stone walls (town+, in place of the palisade: def +10, hold +6). One work at a time; it ends in the court's day; «Остановить» returns
  half. Prices: the way «Ремесло» −25% and a day faster; the quartermaster's discount; a capable governor a day faster.
- Ways of life (уклад), one per land: fields (order +1, new people), trade (tax +1/+2), crafts, stronghold (def +4, hold +3), piety
  (order +1, riots −20%). The first is free, then 10 gold and not more often than every 10 days.
- What the buildings and the way add goes through `LD.fx` (new hooks in the lands module: defence, hold, tax, order cap, riot chance,
  new people, raid strength).
- A grown place is what it became: `LD.world(st)` sets `G.MAP.NODES[k]` (type, name, search words, danger, mood), `TW.CASES` and the
  grammar from the save — so the map, the place sheet, the townsfolk count, town fame and law, and the master see a town where a
  village stood. It is set whenever the lands of a game are touched (load, new game, context, the map), and a new game restores the
  world. A new name only for a place the court built itself; names are cleaned and may not clash with another place.
- A lost land loses its work; walls and houses stay with the place. Disbanding leaves the lands, the places stay grown.
- The master: each land's line has «прежде — …», buildings, the way, the work; SYSTEM has a short paragraph (the player builds).
Gear (`src/a8zzzzzzzzzzzzzzzzzzzzzzzzzzzzz_forge.js`, `G.GL`; `it.look`):
- Armour: cut within its weight (light/medium/heavy), metal or leather, paint (palette or own colour), trim, tabard (colour or the
  court's arms), emblem on the chest (11 signs + 16 heraldic charges as pixel glyphs, or the court's arms), extras (spikes, skulls, fur,
  chains, runes, gems), finish (polished / battle-worn). Helmet: shape within soft or metal, material, paint, trim, horns, plume, crest,
  wings, spikes, gems, runes, fur. Cloak: cloth/fur/hide/leather/feathers, colour, clasp metal and sign, hood. Shield: round or heater,
  wood or metal, painted field, rim, emblem or the court's arms with the division of the field (`GP.divIn`). Weapon: metal, guard,
  grip, glowing runes / fiery engraving (a look, not a spell), gems, spikes. A name for any of these things.
- Only the look: AC, damage and bonuses stay. The price counts only what changes (enchanted things ×1.5); a craftsman in any
  settlement; in the wilds only a name; the court's forge in a land and the hideout's workshop work for free. Not in a fight.
  «Вернуть прежний вид» is free. The portrait (G.GP) reads the look over the item's name; the cache key includes it.
- The master: «облик снаряжения: доспех — …» in the hero's outfit line; a note when the gear is reworked; the armour's own name.
- The hero's byname («Прозвище», `pc.nick`): the sheet, the context line «ПРОЗВИЩЕ ГЕРОЯ», a note to the master.
UI: `src/c0zzzzzzzzzzzzzzzzzzzzzzzz_forge.js` — «⚒ Облик снаряжения» (sheet, wardrobe, the land's forge): live portrait, chips by part,
own colour pickers, price line; «✎ Прозвище». `src/c0zzzzzzzzzzzzzzzzzzzzzzzy_growth.js` — the land's card shows size, buildings, the
work and «🏗 Развитие…»: the land's sheet with growth and its needs, buildings (price, effect, why not), the way of life, a name; the
place sheet on the map tells how it grew; the map draws the grown world.
- Also: `G.DR.say` names the armour by its own name.
- Where the gear sits on the portrait (the player's report: shields and weapons looked unnatural). A weapon on the back now comes
  out from behind the shoulder by the neck, leaning out: only the hilt and the scabbard's mouth (an axe's, a mace's, a hammer's head)
  show above the shoulder, over the hair behind the back and under the locks in front (it used to float high beside the head, the
  bare blade showing). The main weapon goes over the hero's right shoulder (the viewer's left), a second one crosswise over the other;
  a bow and a crossbow over the left one, the quiver over the right; the baldric follows. A staff, a spear, a trident, a glaive and a
  halberd are held upright in the hand at the hero's side (a bare hand, a leather glove or a gauntlet by the armour), with no baldric;
  the words say «посох в руке». The shield is on the hero's left forearm (the viewer's right), in front of the body, whole in the frame,
  with a shadow on the body (it used to stick out of the frame's corner on the other side).
- Tests: v0913 (139), v0913.browser (49). Screenshots logs/v0913_forge.png, logs/v0913_dev.png.
- Not verified: the economy of growth over a long game; a real master describing the reworked gear and grown towns.

## v0.9.12 — the hero's lands in «Власть и двор» (versionCode 49)
Request: proclaim lands as the hero's own and conquer them, together with the court («Двор»).
Engine (`src/a8zzzzzzzzzzzzzzzzzzzzzzzzzzzz_lands.js`, `G.LD`; state `st.lands = {own, lord, cd}`):
- Every map place has a holder: the crown («Королевский двор») or a world faction (the church holds the monastery, the bandits the
  frontier, the guild Беловодье and Сольвыч…), or nobody (Курья Слобода, Кривоборье, Марь, Башня Огнеслава). A faction that is gone
  holds nothing; a broken one cannot defend; a bowed one serves the hero.
- Claim («Провозгласить своей»): on the spot, for the court's gold (8–40 by the type of place) and with people to hold it (3–18). Where
  nobody holds it, its holder is broken or bowed (half price, no war), or the town calls the hero its own (fame 8+) and the court has
  influence 30+ — then the old holder goes to war. Never the king's capital (only by assault). Not where the hero is hated (fame −5).
- Assault («Захватить»): the court's force (people, drill, marshal; the hero there adds 2×level) against the defence (walls by type,
  2×danger, the holder's strength by how much of it stands there, +20 for the capital). Odds P²/(P²+D²), 3–97%. Here or next to the
  seat or a land. Costs gold; people fall either way (healer and infirmary help); the holder goes to war and takes a blow
  («потеряна Ольховка»); taking costs fame there (−2). A failed assault waits until the next day.
- How many lands: 1 + one per 8 people of the court (max 17). The places next to the seat and the lands become known on the map.
- Every day (inside the court's day): taxes into the treasury (0–5 by type, half at order 3–4, none at 2), new people from loyal
  settlements (order 6+), order 0..10 — raised by a governor (the new post «Наместник <места>», `land.<node>.gov`) and the hero's
  presence, falling without them and in the court's own unrest; at order 2 and below a settlement may rise (the land is lost, no claim
  for 10 days). A former holder at war raids every 4 days and wins it back if stronger than the court's hold there; at peace it does not.
- Lands count for the standing (`G.PW.nums`: «земли», a name also held by [TERRITORY] counts once): one land and enough people make
  the hero «хозяин/хозяйка округи» (rank 2). In the court's own lands (order 5+) the guards do not chase the hero. Disbanding the
  court leaves its lands.
- Grammar of places: gender and accusative («Бродище взято», «отбили Ольховку»).
- The master: block «ЗЕМЛИ ГЕРОЯ» (lands, order, governors, taxes, threats; who holds the place here, the claim and the odds), the rule
  `[LAND op=claim|take|lose place=…]` only for what happened in the story (a claim only on the spot, a take by a word only with force
  ≥ 60% of the defence, two a turn); `[POST … post=governor realm=<место>]` names a land's governor. Short prompt: «ЗЕМЛИ ГЕРОЯ: …».
- `[LAND]` / `[ЗЕМЛЯ]` were aliases of `[TERRITORY]` (a holding off the map, e.g. «Заречные луга»): without `op=` they still are; `op=lose`
  of a name that is not a map place takes such a holding away; an unknown place with claim/take is rejected with a hint.
UI (`src/c0zzzzzzzzzzzzzzzzzzzzzzz_lands.js`):
- «Власть и двор» → tab «Земли» (after «Штаб»): the court's lands (n of cap, taxes) with order, tax, governor («Назначить наместника…»
  through the court's picker), the old holder at war, «Оставить»; «Здесь» with «⚑ Провозгласить своей»; «Рядом» with the court's force,
  the defence, the odds and «⚔ Захватить»; a disabled button says why under it; other known places folded with their holders.
  Confirm dialogs. Without a court it says why. The header counts «⚑ Земель N»; the posts tab has «Земли двора».
- The map: layer «Земли» (a dashed ring and a pennant in the banner's colour), a legend row, and the place sheet tells who holds it
  (and the odds of an assault when the court can reach it).
- Tests: v0912 (116), v0912.browser (36); v069.browser now expects 7+ map layers. Screenshots logs/v0912_lands.png, logs/v0912_map.png.
- Not verified: balance over a long game; a real master using [LAND].

## v0.9.11 — namesakes are different people (versionCode 48)
Bug: in the king's line («Тайная аудиенция», ql_ink) the master named the chamberlain «Владислав Ворон», and Князь Ворон of the
barrows turned up in «Знакомые» (with his role and portrait). The name key (`G.NP.alias`) took the canonical word «Ворон» out of any
name, so «Владислав Ворон», «Мирон Ворон» and Князь Ворон shared one record (the same for «Грета Соколова» / Грета Вдовья, «Ян Кривой» /
Ян Мельник, «Лазарь Тихий» / Лазарь Мороз); and the bare «Ворон» in the text was read as the prince being present.
Engine (`src/a4zzzzz_npcq.js`, hooks in `src/a4zzzzz_npcp.js` and `src/a8zzzzzzzzzzzzzzzzzzzzzzzzzzz_namesake.js`):
- A name points at a person only when every name word of it is that person's own, in any case form, titles and trades aside
  (`NP.core`, `NP.isForm`, `NP.refersTo`): «Ворон», «князь Ворон», «Князя Ворона» are the prince; «Владислав Ворон» is a namesake
  (`NP.namesake`) with a key of his own. Near spellings («Гретта»), decorations («Рада («Медный котёл»)»), role prefixes
  («Лекарь Лазарь Мороз») and numerals («Король Казимир IV») still resolve to the person.
- Full names in a text (`NP.fullNamesIn`): two or more capitalised words together; the first word of a sentence counts only if it is a
  known first name («Рядом Ворон…» names Ворон alone); signs in quotes and place names are not people.
- With a namesake in the text or here (a known person of this place, the interlocutor), the world person is present only where the text
  names them distinctly — their whole name («князь Ворон») or a word of theirs nobody else wears — outside another speaker's words
  (`NP.worldIn`). The «everyone in their own place» guard leaves a namesake alone (`LOC.misplaced`); a short form after the full name in
  the same text («— Идём, — говорит Ворон» after «Владислав Ворон кивает») is that person, not a newcomer with a worn name
  (`NP.introIn`, `FK.newcomers`); a tag «Грета Соколова» at Грета Вдовья's gate is no longer turned into her (`FK.canon`).
- Old saves: a namesake merged into a world person's record is taken apart once on load (`NP.healNamesakes`: meeting, card in the
  story, talk log, interlocutor, portrait cache); the prince stays met if the hero really met him.
- First-name uniqueness for newcomers (v0.8.0 / v0.9.1) is unchanged: a stranger with only a worn first name is still renamed.
- Bare-name tags with a namesake here go to the namesake: a relation ([NPC name="Ворон"]), a death (`DT.ident`), a bond (`G.P.target`),
  a companion (`PT.who`); the prince's id or whole name is still his.
- Tests: v0911 (72), v0911.browser (11). Screenshot logs/v0911_people.png.
- Not verified: a real master's wording over a long game.

## v0.9.10 — own colours and fine sliders in the look editor (versionCode 47)
Engine (`src/a1xzzz_custom.js`, painter hooks in `src/a1xz_portrait.js`, `src/a1xzz_anatomy.js`, `src/a1xy_dress.js`, words in `src/a1x_gender.js`):
- `look.col`: an own `#rrggbb` per part — hair, brows and beard, skin (scales for dragonborn), eyes, the second eye (odd eyes),
  lips, clothes, tattoo ink, war paint / the ash mark, tiefling horns. A set colour wins over the ready one and its tone; an NPC's
  fixed colours (`hx`) still win. `G.AP.norm` keeps only valid hex colours of known parts.
- `look.fine`: 11 sliders in whole pixels on top of the ready options — height, shoulders, neck, figure relief, face width, chin
  length, jaw, eye level, the gap between the eyes, nose length, mouth position. Clamped per slider; the mouth never climbs into the
  nose and the chin keeps room under the mouth; eye patch, glasses and the blind eye follow the eyes; the dragonborn snout keeps only
  the width.
- The master reads colours as Russian words (`G.AP.cname`: plural / feminine / genitive — «изумрудные глаза», «синяя кожа»,
  «одежда винного цвета», «борода и брови рыжие», «разные глаза (зелёные и красные)») and strong slider values as phrases
  («очень высокий рост», «широко посаженные глаза», «острый подбородок»); small nudges stay quiet.
Editor (`src/c0yz_lookpro.js`, hooks in `src/c0y_look.js`, `src/c1_create.js`, `src/c0yy_wardrobe.js`):
- «🎨 свой» in the hair, eye, skin and clothes rows opens a pixel colour picker right there: a palette (natural colours, then
  uncanny ones), hue / saturation / brightness sliders with live gradients, a hex field, and the word the master will read.
  The preview follows while dragging; undo works; a ready colour chip takes the own colour off.
- «Оттенки» became «Цвета»: every part with its swatch, 🎨 and ✕; the old lighter/darker sliders stay for ready colours
  (switched off for a part with an own colour). Its 🎲 also rolls hair and eye colours.
- New section «Точная настройка» (tab «Точно»): the sliders by «Тело» and «Лицо» with values, 🎲 and a reset. «Случайно» also
  nudges a few sliders. The tab row now scrolls instead of cutting the names.
- The wardrobe shows «свой» for an own cloth colour; picking a ready colour there replaces it.
- Tests: v0910 (73), v0910.browser (38). Screenshots logs/v0910_*.png.
- Not verified: a real device (the WebView range sliders and the hex keyboard), a real master reading the new words.

## v0.9.9 — backgrounds of one's own, backgrounds per people, every person and faction in its own place (versionCode 46)
Backgrounds (`src/a1w_bg.js`, `src/a8zzzzzzzzzzzzzzzzzzzzzzzzz_bg.js`, `src/c1zz_bgedit.js`):
- Retired for new heroes: «Бродячий кукольник», «Могильщик», «Чумной сирота» (`old: true`; old saves keep theirs).
- New for everyone (9): «Ученик лесной ведьмы», «Моряк с разбитого корабля», «Боец бойцовских ям», «Паломник», «Беглец из секты»,
  «Охотник на нечисть», «Беженец из сожжённого края», «Картёжник-шулер», «Странствующий певец».
- One per non-human people (8, `races`): «Изгнанник подгорного клана», «Последний из лесного дома», «Повар караванов»,
  «Часовщик-изобретатель», «Дитя двух кровей», «Отмеченный Пеклом», «Наследник павшего клана», «Дитя двух миров».
- «Послушник» and «Осведомитель Инквизиции» are not offered to tieflings (`notFor`).
- Every background now has a female name, a story (the editor's starting text), an opening line, a personal story thread with a
  hint for the master, and a keepsake (17 new items with descriptions). `R.bgList(race)` puts the people's own one first.
- A background of one's own: `c.bg = 'custom'`, `c.bgx = {name, origin, story, feature, tie, goal, secret, skills[2], kit, from}`.
  `G.BG.norm` cleans it (no tags or markup, length caps, two valid skills). Ten starting kits, or the kit of the built-in one it
  started from. `R.bgOf(c)` reads both kinds.
- The master sees one line «ПРЕДЫСТОРИЯ ГЕРОЯ (написал игрок…)», only for a background of one's own. The secret is marked as the
  master's only. The goal becomes the personal story thread, and the opening says it. The backup prompt shortens the line.
- Creation, step «Предыстория»: only the backgrounds that fit the people (★ marks the people's own one), a «Своя предыстория» card,
  and «✎ Изменить под себя» on a chosen one. The editor has seven fields with counters, two skills, a kit, «🎲 Набросать случайно»
  (fits the people) and «взять за основу готовую».
- In play, the hero sheet has a «Предыстория» card and a «✎ Предыстория» button. The story fields can be edited; skills and kit
  are locked. `G.BG.edit` turns a built-in background into one's own, keeps skills and items, tells the master
  («[ДВИЖОК] Игрок уточнил предысторию героя…») and rewrites the personal thread.
- The encyclopedia hides retired backgrounds and marks those tied to one people.

Every person and faction in its own place (`src/a8zzzzzzzzzzzzzzzzzzzzzzzzzz_place.js`, `src/a6_prompt.js`):
- Cause of «Грета and her Псы Вдовы at the gate of Aurel»: every request carried a calibration example of the Velgrad gate (the
  captain Грета, the pass, the boy with the ash sack). On the Aurel gate start the master copied it. The prompt also listed all
  world residents (Velgrad's gate first) and all twelve factions as if they were present.
- The example is now a made-up roadside inn. A rule «У КАЖДОГО СВОЁ МЕСТО» was added. «(Грета — женщина)» was taken out of the rules.
- The context now has: «ЖИТЕЛИ ДРУГИХ МЕСТ … ЗДЕСЬ ИХ НЕТ», grouped by place, nearest first; «Фракции ЗДЕСЬ: …» plus the other
  factions with where they act; the hero's standing only with the local factions (and those the hero has dealt with); and an
  acquaintance who lives elsewhere marked «[СЕЙЧАС НЕ ЗДЕСЬ, а в «…»]».
- Map factions fixed: Aurel has the court, church and Inquisition; the Wastes have Богдан's band; Злотоград has the marauders.
- Engine guard (after the folk registry's name check). Suppose a world person the hero never met turns up acting in a scene far
  from home: not in a rumour, not named by the player, with nothing in the text placing them back home. That person becomes a
  local with a free name of the right gender, in every case form; the full name drops the real one's epithet. The tag by id is
  dropped, the name sticks for that place, and the master is told why. If the master tags them by id, they stay, and the master is
  asked to show how they came. A faction acting where it does not act gets a note for the next answer.
- Tests: v099 (118) and v099.browser (23), added to `tools/run_all.sh`. Updated expectations: v0612b now allows more than twelve
  backgrounds. In v091, an unmet «Грета Вдовья» at an Ольховка campfire is now a local woman, but stays Грета when the text says she
  came from Velgrad.

## v0.9.8 — intimate scenes written in full, not cut to black (versionCode 45)
- Request: «Интимные сцены не должны обрываться затмением и вообще как либо обрываться, должны быть анатомические детали и
  особенности и минимум цензуры» (seen on the credits screen, which still said «обрываются затемнением»).
- Why scenes were cut: with «Без цензуры 18+» on, a validated night went only to the OpenRouter scene models. With no OpenRouter
  key (the local APKs carry none) or when those models failed, the engine put its fade in place of the scene — the main master's
  own text was dropped too. Mid-scene, one failed reply ended the night with the same fade. The master's rules also said «if the
  provider cuts the text — go to the fade».
- Engine (`src/a8zzzzzzzzzzzzzzzzzzzzzzzz_open.js`, `src/a7zz_scene.js`, `src/a6_prompt.js`):
  - When the scene models cannot write the scene, the main master (the player's own model) gets the same scene request (prose only).
    Its text passes the same hard-limit check; a refusal is never shown.
  - The fade is left only for the case when every model failed; the player gets a line saying it is a failure, not a rule.
  - A failed reply mid-scene keeps the scene going («write the move again»); three failures in a row close the night warmly.
  - Both bodies go into the scene request: gender, race, build, chest, muscles, scars, tattoos, the race's features (horns and a
    tail, tusks, scales, pointed ears). Sizes of small peoples are never stressed.
  - The master's rules (toggle on): a full scene with anatomy and direct words, the bodies' features, no fade, no ellipsis; if the
    provider cuts the text, play up to `[INTIMATE]` and the engine writes the scene. The tag is no longer called «затемнение».
  - Unchanged: the toggle off still means the fade; the hard limits (adults only, consent, no coercion, no helpless or unconscious
    partners, the output check) are exactly as before.
- UI: the credits and the settings follow the toggle («пишутся полностью и откровенно, с анатомическими подробностями» / «обрываются
  затемнением»); the OpenRouter card says the main master writes the scenes without a key.
- Tests: `tests/v098.test.cjs` (33 checks), `tests/v098.browser.mjs` (6 checks); `explicit`, `v05`, `v0631` follow the new behaviour.

## v0.9.7 — one standing for the rank and the court; a finer appearance editor (versionCode 44)
- Request: «В вкладке с рангом персонажа … нет смысла с учётом появления вкладки двора, попробуй грамотно объединить их вместе, чтобы
  не было такого, чтобы я условно основал фракцию, культ и тд, а ранг по прежнему оставался "никто", а ещё поправь редактор персонажа…
  причёсок, стрижек, растительности на лице, шрамов … выражений лица, вида лица, телосложения, пропорции … но не делай слишком сложным».
- The standing (`src/a8zzzzzzzzzzzzzzzzzzzzzzz_stand.js`, UI `src/c0zzzzzzzzzzzzzzzzzzzzzz_stand.js`):
  - Before: the rank changed only by `[TITLE]`, so founding an order at court, `[ORG kind=cult]`, leading a sect or bowing a faction
    left the hero «никто».
  - `G.PW.nums` sums everything the hero holds: `[POWER]` numbers, the court's people / influence / treasury, a led sect (+25
    followers), bowed factions (a land and their people each), lands.
  - `G.PW.standing`: rank = max(title rank, the `G.PW.NEED` ladder over those numbers, 1 for leading anything, 2 for a bowed faction,
    3 for three). Without a title the rank stops at 3 — a king or an emperor still needs a crown (`[TITLE]`), so the endings stay.
    Names are gendered («местная предводительница», «леди», «королева»); untitled ranks read «хозяин(ка) округи», «властитель(ница)
    края». The headline is the role: the title, else «Глава ордена «…»», «Глава секты «…»», «Глава культа «…»», «Сюзерен «…»».
  - The standing rising or falling is a chip «♛ положение: …» and a journal line (on any turn, on founding / disbanding the court).
    Old saves remember their standing silently on load.
  - `G.PW.need` (and so `[TITLE]`) uses the summed numbers; «Пророк» counts a led sect as the cult, «Теневой князь» a court guild or
    brotherhood and its treasury and people.
  - The master's context: one «ПОЛОЖЕНИЕ ГЕРОЯ» line instead of «ВЛАСТЬ И ВЛАДЕНИЯ» (and «do not call the hero nobody»).
  - UI: «Путь» shows the «Положение» card (rank badge, five pips — gold for a title, silver without — numbers, holdings, what the
    next rank needs) and «🏛 Власть и двор». The court screen is titled «Власть и двор»: the card on the first tab, one standing line on
    the others. The top bar shows ♛ for the standing.
- The editor and the portraits (`src/a1x_gender.js`, `src/a1xz_portrait.js`, `src/c0y_look.js`, `src/a4zzzzz_npcp.js`):
  - New fields: «Плечи» (narrow / mid / broad), «Разрез глаз» (обычный, большие, узкий прищур, тяжёлые веки, раскосые),
    «Татуировка» apart from scars (a scar and a tattoo at once; old `tattoo_*` marks move there on load).
  - Haircuts: на косой пробор, зачёсанные назад, две косы, ирокез; the undercut («выбритые виски») keeps a long top swept to the side;
    the tail comes over the shoulder and is seen from the front.
  - Beards: the beard grows below a cheek line from the sideburn to the corner of the mouth (no pale «mask» under the nose); new
    бакенбарды, короткая борода, раздвоенная борода; a fuller moustache; a denser stubble.
  - Face shapes: овальное, круглое, вытянутое, тяжёлая челюсть (besides the old ones), each with its own light (hollows under sharp
    cheekbones, the corner of a heavy jaw, full cheeks).
  - Eyes: the white is lighter than the skin (they read as dark slits before). Moods: улыбка, гневное, холодное besides the old ones;
    the mood moves the brows, the lids and the mouth.
  - Scars: a pale raised line with a dark edge; new шрам на подбородке, следы когтей, бельмо. Tattoos: узор на лице, полосы на скулах,
    знак меж бровей, на шее, на руке (a rolled-up sleeve).
  - The option buttons for face shape, eyes, mood, haircut and beard carry a close-up of the hero's head with that option (drawn a few
    at a time after the editor opens). Two new ready-made looks; the old ones use the new options.
  - Townsfolk get the new features from their own seed (known faces keep their old draws), and from words in a description
    («плечистый», «бакенбарды», «ирокез», «улыбчивый», «шрам на губе»).
- The backup prompt may shorten the standing line (essentials first), so recent turns are not pushed out.
- Tests: `tests/v097.test.cjs` (211 checks), `tests/v097.browser.mjs` (19 checks).

## v0.9.6 — the other quests checked and fixed (versionCode 43)
- Request: «Проверь остальные квесты на баги и при их наличии исправь их».
- Method: every other «Хроники» line (Сольвыч, Кривоборье, Злотоград, Заводье, Курья Слобода, Аурель) and plain quests played
  with an imperfect master: other ids, skipped stage tags, fights before the stage, closing by title, «Сдать квест».
- Bugs found and fixed:
  - A line opened under another id (`[QUEST add=salt_job title="Песня девятого горизонта"]`) ignored `[QUEST step/upd/done/fail=
    ql_salt]` and `=salt`: the line never moved or closed. Now a line's id (full or short) reaches the quest (`G.QI.key`).
  - `stage="3 из 4"`, `stage="этап 4"`, `4/4` read as «the next stage». Now the number is taken (`G.QL.stageNum`), the plague too.
  - The dead prince (a boss) was refused before his stage, and the fight went on against a «Бандит». A refused boss now starts no
    fight (the master is told to play the scene without it). A line's boss can be fought where his stage is played.
  - The Соляная дева, the волколак and the Водяной were «too strong for the level» and were swapped for a ghoul. A line's solo
    creature now stays itself and is tuned to the hero like a boss.
  - A fight with a line's creature did not move the line. Now meeting it puts the line at its stage, and beating or talking it down
    moves to the next stage (`flags.<line>_beat`).
  - «Сдать квест» failed a line whose story was done when the stages lagged behind. Now the engine also reads the story (the creature
    beaten, the work done); the master may count a line one stage short or one the story finished.
  - `[COMBAT enemies=zombie*2,bandit]` (the documented form) lost everything after the comma. All the enemies are kept now.
  - Plain quests: `[QUEST done="Найти кота вдовы"]` (the title, not the id) was ignored — and the town still gave +2 fame. A title
    (or its start) now reaches the quest, and fame comes only for a quest the tag really closed (once).
  - The same quest could be opened twice: a line under another id (even after it was finished), a plain quest by the same title.
    The second `[QUEST add]` is refused with a note naming the id in the journal.
- Tests:
  - `tests/v096.test.cjs` (82 checks), `tests/v096.browser.mjs` (15 checks).
  - `unit` and `v062d` now expect a refused boss to start no fight, and the prince to be open in Zlotograd.

## v0.9.5 — «Пепельный мор» follows the story (versionCode 42)
- Report: «Квест про мор в Вельграде поломан походу, не хочет нормально проходится».
- Reproduced with a realistic master (the story moves, the tags are imperfect, long rests at night). The line stayed at «этап 1»
  for the whole story, and from the gate start it was even failed («Вельград пал») while the story was saving the city.
- Causes:
  - A milestone was accepted only as an exact `[MILESTONE <current>]`, in strict order. Entering the city by `[SCENE region=lower]`
    did not count as m1, so every later milestone was refused as «не текущая (m1_gate)».
  - `[QUEST step=ql_plague]` and `[QUEST upd stage=N]` were silently ignored on this line.
  - The catacombs, the boss Сильвестр and the finale (`[QUEST done]`, `[END]`, «Сдать квест») were all locked behind the stuck
    milestones (m3/m4/m5).
  - «Три нити» needed exact `[FLAG thread_*]` tags.
  - The clock: +1 per long rest and every 18 turns; 8 → the line failed.
- Engine (`src/a5zzz_qlines.js`, `src/a5_protocol.js`, `src/a8_dm.js`):
  - The hero inside Velgrad (lower/sewers/upper/catacombs, visited or now) passes m1 by itself: each turn, after travel, on load.
  - A later milestone is accepted and passes the earlier ones (journal, XP, stage). An earlier one is refused as «уже пройдена».
    Only «Три нити» itself still asks for two threads, and a thread counts by its flag or by a visit to the place.
  - `[QUEST step=ql_plague]` passes the current milestone; `[QUEST upd=ql_plague stage=N]` means «now at stage N». A step on a line
    not taken yet takes it.
  - Сильвестр dead (the death register, or `boss_silvestr` killed in a fight → `flags.silvestr_dead`) passes every milestone.
  - The finale opens once the story got far (`G.QL.plEndOk`): «Три нити» or later, Сильвестр dead, the catacombs seen, or two
    threads with the hero inside the city. The same rule for `[QUEST done]`, `[END]` and «Сдать квест»; a refusal says what is
    missing.
  - The boss can be fought after «Три нити», in the Upper city or the catacombs; the catacombs open after «Нулевой больной». Tags
    later in the same reply count (`G.QL.plScan`).
  - The clock: a long rest moves it every second time; a milestone resets the 18-turn timer; after «Правда о Чаше» it stops one
    step short of the fall. Without the truth the fall still comes, and a failed line is left alone.
  - The master's context and SYSTEM say that `[QUEST step]` works, that skipped milestones are counted, and whether the finale is
    open now.
- Old saves: on load a save stuck at «этап 1» inside the city moves to stage 2; any later milestone the master tags catches up.
- Tests:
  - `tests/v095.test.cjs` (89 checks): the reported story from «Сорок сестёр» to the broken Cup; catch-up; «Три нити»; step/upd;
    the finale gate; the boss and the catacombs; Сильвестр's death; the clock; old saves; the context.
  - `tests/v095.browser.mjs` (15 checks): an old save heals on load; the master's turns move the line with «ВЕХА» chips; «Сдать
    квест» on the plague is counted; no fall; 360 px; no page errors.
  - `v062d` now expects `[QUEST step]` to move the line, the new finale refusal and a clock tick every second long rest.

## v0.9.4 — «Книга хроники» hidden from the screen (versionCode 41)
- Request (with two screenshots of «Журнал → Сюжет»: the chapter list and chapter 18 showing `text="Жрица Ирис вернулась…"`):
  «Это лучше скрыть с интерфейса».
- Screen (`src/c0zzzzzzzzzzzzzzzz_saga.js`): «Сюжет» no longer lists «Книга хроники», «Глава N пишется сейчас…» or the «🧠 Память
  мастера: … · в архиве N эпизодов · глав N» line. The focus, the tempo, the threads and the quests stay. The «Память мастера»
  setting stays in the settings.
- Engine (`src/a8zzzzzzzzzzzzz_memory.js`):
  - The chapters stay the master's memory (`G.MEM`; «КНИГА ХРОНИКИ» in his context).
  - No «Глава N хроники закрыта» line goes to the journal any more.
  - `MEM.cleanText` keeps a chapter's words only. The master sometimes wrote `[CHAPTER title=".." text=".."]` (or
    `текст=«..»`), and `text="…"` leaked into the chapter and the master's context.
  - Old saves are cleaned once, on load (`mem.v094`): chapter texts are cleaned and the «хроники закрыта» journal lines are
    removed.
- Tests:
  - `tests/v094.test.cjs` (28 checks): the clean text in every form of the tag and the exact case from the screenshot; no journal
    line; the chapter is still in the master's context without `text=`; old saves cleaned once, other lines kept.
  - `tests/v094.browser.mjs` (9 checks): «Сюжет» and every journal tab without the book, the chapters, the memory line or
    `text=`; an old save opens clean; the memory setting is still there; 360 px; no page errors.
  - `v070` tests now expect the book hidden and no journal line.

## v0.9.3 — a fight is never left hanging (versionCode 40)
- Report: «Бой завершился, но игра этого не засчитала и теперь я не могу перемещаться».
- Cause:
  - The end of a fight was closed by the turn that started it. `G.DM.run` waited for the fight screen's promise, then called
    `G.C.finish`.
  - A fight saved mid-way has nobody waiting for its end. Two ways to get there: Android unloads the page in the background, or
    «В главное меню» → «Продолжить» opens a new copy of the game. Either way, the won fight stayed in `st.combat`: no outcome, no
    XP, and «идёт бой» blocked the map, the hideout, crafting and turn-ins for ever.
  - After a reload, the bottom bar was even left empty.
  - From the menu it was worse. The new copy's last blow fired the old copy's promise, so the old turn closed its own stale fight,
    cleared «busy» and overwrote the autosave with the old state.
- Engine (`src/a8_dm.js`):
  - `G.DM.endFight` is the end of a fight in one place (was inline in `G.DM.run`): XP and loot (`G.C.finish` and its trophy,
    death and hideout wrappers), level-ups, the journal and story lines, and the engine's facts for the master. With `force` (the
    screen gave the fight back) an unfinished fight is closed as «герой сбежал» (or a victory if nobody stands) — never as
    «undefined».
  - `G.DM.fightOn` checks whether a fight is still going (it notices a fight whose enemies are all down).
  - `G.DM.settleFight` closes a won fight on the spot. `G.DM.fallen` is the hero's death turn.
  - `G.DM.resumeFight` plays an open fight to the end through `hooks.onCombat`, closes it, and the master narrates the outcome. If
    the master is offline, the fight stays counted and «Повторить» continues.
  - A player's turn (`G.DM.player`) and the road (`G.TV.go`) close a won fight first. `G.TV.can` no longer blocks on a won fight.
  - `G.DM.stale` (a UI hook) stops a dropped turn of another game from overwriting the autosave.
- Screen (`src/c0_ui.js`, `c0zz_trade.js`, `c0zzz_map.js`):
  - `G.UI.st` is now an accessor. Opening another game drops what the previous one waited for: its fight promise, «busy», the
    stream.
  - Each turn's hooks belong to their game. When the game is no longer in hand, the dropped turn stops where it stands: no master
    call, no stream, no fight. The fight promise carries its owner.
  - `G.UI.game` takes up an open fight nobody waits for (`G.UI.resumeFight`). `renderCombat` does the same for a fight that ends with
    no owner.
  - The tails of send / retry / regen / roll / travel leave the screen alone when another game was opened meanwhile.
  - Saves already stuck in a won fight (v0.9.2 and older) heal on «Продолжить»: the outcome and XP are counted, the master narrates
    it, and the road is open.
- Tests:
  - `tests/v093.test.cjs` (43 checks): a fight in a turn unchanged; a won fight left in a save, through save → load → resume (counted
    once, XP, journal, narration, the road); all enemies down but not marked; reopened mid-fight played to the end; a player's turn
    and the road close it first; the hero fell; the master offline; an unfinished fight given back; trophies; the stale autosave
    guard; junk fight records.
  - `tests/v093.browser.mjs` (18 checks): reload mid-fight → «Продолжить»; «В главное меню» → «Продолжить» (the old copy neither
    finishes the fight nor overwrites the save); a stuck save heals; the hero travels after; the normal fight; 360 px; no page
    errors.

## v0.9.2 — «Сдать квест»: the game judges a quest done or failed (versionCode 39)
- Request: «Добавь под активным квестом кнопку "сдать квест", чтобы при нажатии квест считался выполненным или не выполнены, игра
  сама решает анализируя пройденный путь и информацию».
- Engine (`src/a8zzzzzzzzzzzzzzzzzzzzzz_turnin.js`, `G.QV`):
  - the file on a quest: its goal, the giver (alive or dead, here or far), the stages of a «Хроники» line, the progress notes, the quest
    items the hero carries, and the road since it was taken. That road is the master's own text of those turns (the history window and
    the memory archive), the journal and the notes, in sentences that name the quest, its goal (two words of it) or its giver. The turn
    that gave the quest is not part of it; the player's own words never count. A new quest keeps the turn it was taken (`q.tn`); an
    older one takes it from the journal's «Новое задание» line;
  - the engine's estimate: progress notes, signs of success (deeds in past and done forms: «нашла», «найден», «принёс», «убит»… —
    a request like «принеси», «найди» is not a deed), signs of failure («сбежал», «не успела», «пустые руки», «не та»…), quest items
    (more for a delivery), the giver here (+) or dead (−), and «nothing done since it was taken» (−). Score ≥ 2 → counted. A line is
    counted only from its last stage (the plague line only after the cathedral, m5_cathedral);
  - the turn-in is a turn of its own: the player's line «Сдаю квест «…».», and the master gets the whole file with the estimate and
    must play the turn-in and rule with exactly one tag, `[QUEST done=… (end=…) note=…]` or `[QUEST fail=… note=…]`, judging by
    what happened in the story, not by the player's claims. The file also goes into the backup (lite) prompt;
  - a «done» for a line before its last stage is refused (engine note to the master);
  - the quest is closed in that turn whatever the master wrote: with no ruling the engine's estimate decides. A line gets its ending by
    the words of the turn-in scene and its reward; an ordinary quest gets 25 × level experience if the master paid nothing that turn.
    The story gets a line «📜 Квест «…» сдан — засчитан ✔ / не засчитан ✗: why» («решила игра по пройденному пути» when the engine
    ruled), and the master hears the result;
  - the turn-in words are never read as a wish to travel or to trade (a quest named «Дорога в Ольховку» or «Продать меха» does
    not open the road or the shop);
  - it waits through a roll or a fight in that turn and settles when the turn is over; anything else typed drops a stale turn-in;
    a turn-in survives a save; refused in a fight, a scene, with dice pending, for a closed quest. A rule in the encyclopedia.
- UI (`src/c0zzzzzzzzzzzzzzzzzzzzz_turnin.js`): the «📜 Сдать квест» button at the bottom of every active quest card
  («Журнал → Задания»), on the taken line's card in «Хроники» and on «📌 Сейчас главное» in «Сюжет» when that is a quest. Tapping
  it asks for confirmation («Игра сама оценит пройденный путь… Вернуть будет нельзя»; for a line, its stage), then sends the turn;
  in a fight, a scene or with dice pending, a toast says why not. The finished card moves to «Завершённые» with its outcome.
- Tests: `tests/v092.test.cjs` (46 checks), `tests/v092.browser.mjs` (19 checks; SHOTS=1 writes previews/v092). Both are in
  `tools/run_all.sh`.

## v0.9.1 — the person the hero talks to is that very person (versionCode 38)
- Request: «При общении с одним персонажем, например Гретой, генерируется совсем другой, исправь это» / «Просто сделай так, чтобы при
  общении и знакомстве с персонажем высвечивался именно он, а не какой-то другой».
- The bug (reproduced): the name registry (v0.8.0, one owner per first name in the whole country) took a known person who simply spoke
  outside their home place for a newcomer with a worn name. Грета, met at the gate, said «— Десять золотых, — бросает Грета» in
  Ольховка and the engine rewrote the text to «Божена Вдовья … — бросает Божена», told the master to call her Божена from then on,
  kept renaming her for 40 turns and registered «Божена» as a new acquaintance in «Знакомые» (with a portrait and a «знакомство» card).
  The same happened to a met resident of Вельград speaking in another town (Андрей → Матвей).
- Causes and fixes (`src/a4zzzzzz_npcreg.js`, `src/a8zzzzzzzzzzzzzzzz_folk.js`, `src/a8zzzzzzzzzzzzzzz_talk.js`):
  - dialogue attribution («— …, — бросает Грета») counted as an introduction; now `G.NP.introIn` marks it `said` and it is just a
    person speaking. «зовут …», «представилась …» still introduce;
  - a world person met by the hero is kept in `npcMet` only, and the registry did not look there; now `FK.known` / `FK.metAt` do;
  - a person the hero already knows (a met world person, a met resident, a known minor person, an officer, a companion) keeps the name
    anywhere. Only a tagged newcomer who plainly is someone else is renamed: another sex, an age 9+ years off, or another nickname or
    surname with another trade. A trade worded otherwise under a bare first name proves nothing. `FK.canon` follows the same rule, so
    a tag no longer turns a met world person into a stranger;
  - never renamed, met or not: the one the player names this turn (any case form), the one the hero is talking to here (the last 3
    turns), the world person the master tags by id this turn;
  - «Грета Вдовья» / «Капитан Грета» are «Капитан Грета Вдовья» (`FK.sameName`); the epithet kept in a renamed text is the word after
    the first name, not after a title (`FK.epi`, which was why «Божена Вдовья» appeared);
  - the sticky pass (a renamed newcomer keeps the new name in later turns) skips the protected people and, for a known bearer, works
    only for tag-born renames (new records carry `tag:1`);
  - `G.DLG.people` now includes met world people wherever they are (`DLG.metWorld`), so Грета is the interlocutor in Ольховка too:
    the «🗣 собеседник» bar over the input and the master's «СОБЕСЕДНИК СЕЙЧАС» card show her.
- Old saves (`FK.heal`, once per save on load, also on the undo snapshot): a rename with no tag behind it, whose real bearer was
  met before it and with no record of a person under the new name, is undone. The record goes, the made-up acquaintance goes
  (npcMet, npcMeta, portrait, «знакомство» card, its talk log merged into the real person's), and the text of those turns in that place
  gets the real name back: story log, history, archive, chapters, the master's notes and summary. The «ИМЯ: …» note goes too.
  Real renames (a tagged laundress «Марта» → «Ярина») stay.
- Genuine newcomers with a worn name are still renamed as before: an unmet bearer, a keeper with a worn name, a tagged stranger.
- Tests: `tests/v091.test.cjs` (46 checks), `tests/v091.browser.mjs` (10 checks: the story, the «собеседник» bar and «Знакомые» show
  Грета in Ольховка; an old save is healed on load). Both are in `tools/run_all.sh`.
- Result: `tools/run_all.sh` ALL GREEN (71 suites). APK `release/Khroniki-Legend-v0.9.1.apk`: versionCode 38 / 0.9.1, the same
  signing certificate (SHA-256 15a06721…df1d9), the packed index.html = the build + 148 bytes, smoke test without errors.

## v0.9.0 — fame in every town, the law, life goes on without the hero, the court's headquarters and banner, tavern games (versionCode 37)
- Request: «Добавь 2. Слава в каждом городе, 5. Жизнь идёт без героя, 9. Штаб и знамя, 11. Закон и преступления, 13. Таверные игры».
- Fame in every town (`src/a8zzzzzzzzzzzzzzzzzz_town.js`, `G.TW`):
  - every settlement keeps its own fame, −10…+10: Враг города / Дурная слава / Косые взгляды / Ничем не памятен (-на) /
    Знакомое лицо / Уважаемый (-ая) / Герой (Героиня) города, each with what it means for how people behave;
  - the master gives it with `[FAME ±1..3 why=…]` (СЛАВА; two a turn, settlements only); finished quests add +2; per turn no more
    than ±4 in one place. Rumours travel the roads: a deed of ±2 or more reaches the neighbours halved after the road's days, a deed
    of ±4 reaches the capital. Fame untouched for 20 days fades toward zero unless it is strong;
  - fame changes buying (−2 % a point) and selling prices, a first meeting's warmth (FK.touch: up to ±2), and whether people agree to
    serve the court; the court's standing orders at the seat (help, raids) move the seat's fame.
- Law and crime (same module):
  - who keeps the law: the elder in villages (up to ★★), the brothers in the monastery (up to ★★★★), the guard in towns (★★★★★);
    the wilds and ruins have none;
  - 13 crimes with fines and fame: trespass, theft, fraud, smuggling, brawl, assault, extortion, heresy (dearer near the Inquisition),
    arson, resisting, escape, murder, killing a guard. `[CRIME kind=… seen=yes|no victim=…]` (ПРЕСТУПЛЕНИЕ). Seen → a bounty
    at once; unseen → a hidden crime that can come to light day by day (a court spymaster makes it less likely) or be dropped
    after ten days. A thing taken with `stolen=yes` is a hidden theft; a resident the hero kills in their own lawful town is a
    hidden murder. Petty bounties are forgotten in 20 days; blood is not;
  - stars from the bounty (1/30/80/150/300 gold); recognition before each turn by stars and fame (a disguise kit halves the
    chance, a hooded cloak −25 %): the engine logs «⚠ Тебя узнала стража…» and the master must play the guards that turn;
  - outcomes on the screen or by `[LAW op=pay|jail|bribe|flee|escape|pardon]` (ЗАКОН): the fine; jail (days pass with a long
    rest, half the bounty in gold taken, fame −1); a bribe (60 % of the bounty, 90 % at four stars); fleeing (the bounty stays);
    escape (a new crime); pardon. At three stars and more bounty hunters come after the hero (a story thread; the court's
    watchtower warns).
- Life goes on (`src/a8zzzzzzzzzzzzzzzzzzz_life.js`, `G.LF`):
  - every day, in every place: residents grow old and die (more often when old, during the plague, by accident), the bereaved
    are widowed, newcomers arrive under free names and take the empty trades, people move to a neighbouring town, marry, quarrel,
    get rich or poor; troubles resolve or get worse; places have their own events (fires, fairs, refugees, preachers, bad harvests…);
  - companions and court officers are kept out of chance; a met resident's death is final (the hero's dead list and a journal
    entry «… весть дошла позже»);
  - the hero hears the news on coming back: the master gets «ЖИЗНЬ ИДЁТ — <место>» with what changed while the hero was away, then
    it counts as heard; a fair makes the traders 10 % cheaper; resident cards show the trouble's state, wealth and newcomers.
- Headquarters and banner (`src/a8zzzzzzzzzzzzzzzzzzzz_hq.js`, `G.HQ`):
  - the court's seat starts as a camp for 12 people; the hall has three levels (Дом собраний / Укреплённый штаб / Твердыня:
    room for 25 / 45 / 80, 2 / 4 / 7 building slots); buildings: barracks (two levels: +10 / +20 room, drill without orders),
    vault (+1 gold a day, thieves take half), archive (influence), infirmary (half the losses to unrest), chapel (officers'
    loyalty), watchtower (strength +2, warns of bounty hunters), the court's own tavern (+2 gold a day, newcomers, its own tavern
    games). One at a time, paid from the treasury, built over days; stopping returns half; a quartermaster builds cheaper and faster;
  - the banner: a field (plain or 9 divisions), two tinctures of seven, one of 23 charges in its own tincture, a motto; the engine
    writes the blazon in Russian («В червлёном поле под серебряной главой золотой волк; девиз: «Верность и сталь».»), the
    master sees it in the court's block.
- Tavern games (`src/a8zzzzzzzzzzzzzzzzzzzzz_games.js`, `G.TG`):
  - in any town's or village's tavern (and at the court's own tavern), never in the monastery, the wilds, during a fight or a
    scene, when the guard has just recognised the hero, or where the hero is hated; against the residents of the place, whose
    trade, skills, age and character set their skill and whose means set how much they can lose (three games a day each);
  - dice (3d6, re-roll any once; triple > straight > pair > sum; a cheat with Sleight of Hand that can be caught — fraud, a star,
    a furious opponent; a sly opponent can cheat too and be caught by the hero's Perception), arm-wrestling (push / surge / hold,
    strength against stamina, eight rounds), the drinking contest (Constitution saves against a rising DC, «залпом», leaving
    tipsy), tales (three rounds, every place likes and dislikes a kind of tale);
  - stakes in gold or a favour: the loser owes the winner a service (one who owes the hero is easier to bring into the court; the
    favour is spent on the appointment), a lost favour becomes a story thread. A big win or a room won over: +1 fame (once a day);
    a first game is a first meeting; the master hears every result as a `[ДВИЖОК]` line; `[GAME kind=… vs=…]` (ИГРА) lets the
    master offer a game; typing «сыграю в кости…» opens the table without a call to the master.
- UI:
  - «🏙 Города» (sheet, menu): fame of each place with a two-sided bar; the law tab with stars, bounty and crimes, and on the spot
    «Заплатить», «Сдаться», «Взятка»; the news tab with what the hero has heard and the record of fame and the law. Under the place
    name: this town's fame and a red mark when wanted or recognised; the map shows fame and the bounty;
  - «Двор» gets the «Штаб» tab (hall, room, slots, buildings with effects, prices and reasons, stopping) and the pixel banner in
    its header and over the seat on the map; the banner editor (division thumbnails, tincture swatches, 23 pixel charges with an
    outline, the motto, the blazon live, «Случайное»);
  - «🎲 Корчма» (sheet, menu, the trade bar, typed words, the master's [GAME]): choose the game, the opponent (unmet ones by trade
    and age only), the stake; CSS dice to tap, the arm-wrestling bar, mugs, tales; the result with «Ещё раз»; leaving mid-game loses.
- Encyclopedia: five new rule articles — «Слава в городах», «Закон и розыск», «Жизнь идёт без героя», «Двор, штаб и знамя»,
  «Игры в корчме» (the court had none before).
- Fixes on the way: text cleaners in the new engines and the court remove whole HTML tags (a motto «<i>и</i>» becomes «и»).
- Tests: `tests/v090.test.cjs` (134 checks), `tests/v090.browser.mjs` (52 checks, previews in `previews/v090/`), both in
  `tools/run_all.sh`.
- Result: full `tools/run_all.sh` ALL GREEN (69 suites). APK `release/Khroniki-Legend-v0.9.0.apk` (versionCode 37), signed with
  the same certificate (SHA-256 15a06721…1df9), packaged page = build + 148 bytes, APK smoke without errors.

## v0.8.0 — every town has its own people, no name repeats, and the hero's own court with posts for NPCs (versionCode 36)
- Request: «Сделай так, чтобы в каждом городе были свои нпс, чтобы никто не повторялся. Добавь больше взаимодействия с нпс вплоть
  до того, чтобы при управлении фракцией можно было назначать нпс на должность и тд, в общем сделай максимальное взаимодействие с нпс».
- Townsfolk (`src/a8zzzzzzzzzzzzzzzz_folk.js`, `G.FK`):
  - a roster of about 94 residents for the whole land, made once per game from the seed and the hero's name: Вельград 12, the capital
    10, Беловодье 9, towns 7, villages 6, hamlets and monasteries 4, even the wilds and ruins 3 (hermits, scavengers, guides). Each one: full name (first name + nickname), adult age, gender, trade
    fitting the place (Вельград by districts), skills, look fitting the trade, voice and manner, character with a lever («жаден —
    золото открывает рот»), a want, a trouble, a secret (for the master only), and a tie to a neighbour;
  - one first name, one person in the whole land: no resident shares a first name with another resident or a named world NPC; secrets,
    troubles and nicknames do not repeat within a town; old saves get a roster without the names they already use;
  - the master sees «ЖИТЕЛИ — <место>»: 3–6 detailed residents (look, manner, character, want, trouble, tie, «Тайна (только для
    тебя)»), the rest in one line, and «СВОБОДНЫЕ ИМЕНА» for new people; the backup prompt gets a short line;
  - renaming: when the master names a new person with a name already worn (a world NPC elsewhere, a resident someone met, a known
    acquaintance), the engine gives the newcomer a free name in every case form of the prose, in tags, history and the acquaintance
    record, tells the master why («ИМЯ: …», never shown to the player) and keeps the same new name on later turns. A resident the hero
    has not met yet gives up the name instead; a resident named in their own town is simply that resident and is «met» at once (card,
    age, gender, «Знакомые»);
  - conversation cards know a resident's voice, character, want, trouble and look (the secret stays with the master); hideout hires
    get free names; residents count as adults everywhere (targets, companions, the hideout).
- The court (`src/a8zzzzzzzzzzzzzzzzz_realm.js`, `G.RL`):
  - found your own cause for 30 gold in any settlement: order, guild, mercenary company, secret brotherhood or free community (each
    with its own bonus), with a seat, people, treasury, influence, order and drill; or the master founds it in the story
    (`[REALM op=found]`);
  - ten posts of one's own: deputy, treasurer, marshal, spymaster, envoy, healer, chaplain, quartermaster, recruiter, chronicler
    (titles by gender), each with pay and an effect; posts in a subdued faction (governor, tribute collector), in a sect the hero
    leads (right hand, keeper of secrets, recruiter) and in the hideout (steward, guard captain);
  - appointing: only met adults; never the hero, the dead, a child, a ghost, the head of a free faction (subdue it first) or the
    chancellor of a free court. Competence 0–3 from trade, skills and character; whether they accept comes from relation, bond,
    character, the post's prestige and the court's influence; refusals give a reason and become court news;
  - loyalty 0–10: wages paid or not (five unpaid days and they leave), gifts, the chaplain; the disloyal steal, desert, sell secrets
    or plot (a good spymaster can catch them), the devoted bring gold or news. Daily orders: rest, recruit, trade, drill, spy, envoy,
    help the people, raid. Vassal tribute every three days; unrest without a governor;
  - gifts: gold or an item, in person, once a day per person, by value and character (the greedy love gold, the proud take offence at
    a trifle); the master hears of it;
  - the master: «ДВОР ГЕРОЯ» in the context with fresh news to weave in, `[POST npc= post= realm=]`, `[POST fire=]`,
    `[POST npc= loyalty=±N]`, `[REALM members/gold/infl/ord]` (bounded).
- UI (`src/c0zzzzzzzzzzzzzzzzz_realm.js`): «🏛 Двор» on the sheet and in the menu — found, the cause (stats, orders, treasury in and
  out, disband), posts with «Назначить…» (a picker with every met adult, competence and a ✔/✖ answer with the reason), people,
  chronicle; NPC cards get the post chip, «🎁 Подарок» and «🏛 Должность»; the map's place sheet lists the residents met there and
  how many are not yet met, and the court's seat.
- Tests: `tests/v080.test.cjs` (128 checks) and `tests/v080.browser.mjs` (46 checks); previews in `previews/v080/`.

## v0.7.0 — story consistency, threads and consequences, real conversations, a much bigger memory (versionCode 35)
- Request: «Сделай последовательность и линейность, не убирая или урезая при этом свободу, диалоги более последовательные и
  детальные, добавь больше вариативности и взаимодействия, но сделай это грамотно» + «увеличь память, насколько это возможно».
  Done without rails: the engine never forces a path; it keeps the story's threads, signposts the next step of what the player
  chose, makes deeds come back, and gives the master everything it needs to stay consistent.
- Memory (`src/a8zzzzzzzzzzzzz_memory.js`, `G.MEM`), five layers:
  - the verbatim window by the «Память мастера» setting (`dq_mem`): «Обычная» 16 / «Большая» 28 (default) / «Максимальная» 44
    history messages (was 10); summary turns see a wider window (up to 56 / 84); the master's notes kept 6 / 8 / 10 turns (was 4);
  - the letopis: up to 300 / 450 / 650 words (was 170–260), the request orders durable facts first (who is who, promises, debts,
    enemies, secrets learned, threats), then the turns about to leave the window, then where the hero is;
  - «Книга хроники»: append-only chapters. On a summary turn the master closes a chapter with `[CHAPTER title=".." text]` (or
    `[ГЛАВА …]`, block forms too; 50–120 words, third person, past tense, no secrets — the player reads it). If the master does not,
    the engine writes the chapter itself from the journal and the archive. Up to 120 chapters; compressed for the context to a
    budget (4.5k / 9k / 16k chars): old chapters to two sentences, then to titles;
  - the archive: every exchange that leaves the window (the player's words, engine notes, an excerpt of the master's text that
    keeps speech, names and numbers), stamped with turn, day and place, up to 300 per save. Before each turn the engine searches
    it (stems + IDF, names count double, the current interlocutor is added to the query) and puts 3–6 matching old episodes in the
    context («ВОСПОМИНАНИЯ ПО ТЕМЕ ХОДА»);
  - «ЖУРНАЛ ДВИЖКА»: the last 14 facts the engine applied.
  - Overflow: a model that refuses the prompt as too long (`CTX_RE` or HTTP 413) gets one retry with the last 8 messages and a
    cut book; the level is lowered for that preset+model (`dq_memcap`) until the player picks a level again.
  - The backup master (15 200-char cap): before, the context alone filled the cap and every recent turn was dropped. Now
    `G.PR.liteFit` keeps the last turns (up to 4, 760 chars each) and a story digest (focus, threads, due consequences, the person
    spoken to, the last chapter, one recalled episode) and shortens the long context lines (letopis, state, NPC lines) instead.
  - Saves: the compact fallback trims the archive to 60; old saves migrate (memory, threads, talks, the personal thread).
- Threads, consequences, focus, tempo (`src/a8zzzzzzzzzzzzzz_saga.js`, `G.SG`):
  - story threads (`st.saga.th`): promise, debt, favor, threat, mystery, grudge, hook, goal, personal. The master opens them with
    `[THREAD add="…" kind=… who="…"]` (`[НИТЬ …]`; `hidden=yes` for the master's own), closes with `done=`/`fail=` (by id or by
    words), touches with `upd=`; at most 3 new per turn; duplicates merge; 30 open at most; a hook untouched for 60 turns is lost.
    The engine touches a thread when its person (any case form, short names too) or its words come up; a promise, debt or threat
    silent for 15 turns is flagged «пора напомнить»;
  - a personal thread from each of the 12 backgrounds (e.g. the convict's debt to Хромой Сыч, the urchin's lost sister Ласточка,
    the smuggler's 200 gold to the Речное братство), with a private hint for the master; every named person is an adult with an age;
  - consequences (`[ECHO "…" in=N days=D who=..]`, `[ОТГОЛОСОК …]`): planned N turns ahead, hidden until due, then shown to the
    master as «ПОРА» and closed with `[ECHO done=id]`. The engine plans its own: a death (relatives, patrons, revenge), a finished
    quest (news spreads), a person turned enemy (rel ≤ −3) or friend (rel ≥ 4), a close bond (≥ 5). Unplayed echoes expire;
  - the focus: the quest or thread the player pins (📌) or, if none, the one moved last; the master gets the next step of a quest
    line stage (goal and place) and the rule «keep it alive, never drag the hero»;
  - tempo: prologue / setup / rising / climax / aftermath, from turns, finished quests, line stages, level and day, each with its
    guidance for the master;
  - world impulses: after 7–10 quiet turns (never in combat, a scene, a pending roll, a conversation or with a due echo) the engine
    asks the master for one event — a stale thread first, then a friendly person seeking the hero, a quest giver heard of, or one
    of eight kinds of happenings at a sight of the place.
- Conversations (`src/a8zzzzzzzzzzzzzzz_talk.js`, `G.DLG`):
  - who the hero talks to: a person named in the player's words (any case, lowercase too; names that are common words need a
    capital), kept while the player keeps speaking (questions, quotes, «говорю», «спрашиваю», …), or the known person who answers
    in the master's text; it ends when the hero turns to something else, moves away or the person dies;
  - every exchange is remembered per person (day, place, the hero's words, the person's lines without the attribution; 10 per
    person, 70 people);
  - «СОБЕСЕДНИК СЕЙЧАС» for the master: age and gender, role, voice (keep it), wants, the secret (master only, reveal in layers),
    attitude, bond, levers (money, fear, faith, family, revenge, power, knowledge, freedom, pride, drink), facts already told,
    past conversations, threads with this person; new «## ДИАЛОГИ» rules (answer every question or evade in character, 2–6 lines,
    own goals, limited knowledge, memory of promises, no words put in the hero's mouth; up to 350 words in a conversation turn);
  - social checks against a known person: persuasion −rel/2 (±3), −1 for a close bond, −2 for a greedy person when paid;
    deception +2 when distrusted, −2 when trusted; intimidation −2 if fearful, +1 if proud, +1 from a friend; total ±4. The roll card
    shows «СЛ 15 → 13: −2 отношение …».
  - The «=== КОНЕЦ КОНТЕКСТА ===» marker is now really last (the map, trade and other blocks used to come after it).
- UI (`src/c0zzzzzzzzzzzzzzzz_saga.js`): the goal line under the top bar (tap → «Сюжет»; can be hidden in the settings); the
  interlocutor chip above the input (portrait, name, attitude; tap → the person's card); the journal opens on a new first tab
  «Сюжет» — «Сейчас главное», tempo, threads with 📌, closed threads, quests with 📌, «Книга хроники», the memory line (the top-bar
  journal button used to pass a click event as the tab and showed an empty body); «💬 О чём говорили» on a person's card; the
  memory setting (three levels) and the goal-line switch in the settings; «🧵 нить» / «✔ нить закрыта» chips under a turn.
- Tests: `tests/v070.test.cjs` (133 checks) and `tests/v070.browser.mjs` (38); `chain.test` #9 now follows the window size.

## v0.6.9 — an interactive map and an in-game encyclopedia (versionCode 34)
- Request: «Переработай карту, сделай её более интерактивной, а ещё добавь внутриигровую энциклопедию, где расписаны все
  заклинания, фракции, существа и тд и тп». Done.
- The map (`src/c0zzz_map.js` rewritten; the contracts the older tests and the hideout rely on are kept: `.mapm`, `#mapsvg`,
  `[data-node]`, road `<line>`s, «ты здесь», `#mapInfo`, `#bGo` → confirmation, `G.UI.map(sel, ask)`):
  - pan by dragging, zoom by pinch, wheel, double tap and the buttons + / − / ◎ (back to the hero) / ⤢ (the whole country). During a
    gesture only a CSS transform moves; the viewBox is set when it ends. The view is remembered while the game runs. The province
    haze is drawn with gradients, not a blur filter, so panning stays smooth on a phone. Labels keep a readable size at any zoom;
  - layers, switched by chips and remembered (`localStorage dq_maplayers`): days on the roads, danger heat, quests («!» the active
    stage of a line, «?» a rumour of an unowned line), merchants (a coin with their number), people met (a bust; dead ones marked
    †), factions (a flag each; a red dot at war, dim when broken or serving the hero, crossed out when destroyed), fog over the
    unexplored;
  - a tap on a place selects it without re-opening the screen (the zoom stays). The route from the hero lights up as an animated
    line along the real legs. A tap on a road shows its name, days and danger;
  - the place sheet: the way there and «Отправиться» first, then the description, danger and mood, quests here, districts and
    sights, venues, people met here, merchants (closed shops marked), factions with their war state, sects heard of, roads out (a
    tap selects the next place), and «📖 В энциклопедии». The hideout note is still added by the hideout module;
  - a legend of every sign; a search over the places you know — by name, by a person met there, a merchant, a venue or a sight
    (the list says why it matched); unknown places are never found or named.
- `src/a8zzzzzzzzzzz_atlas.js` (`G.AT`): what the hero knows about a place — `facts`, `people`, `quests`, `merchants`, `factions`,
  `sects`, `venues`, `roads`, `home`, `path`, `search`, `marks`. Only met people (a seeded venue keeper the hero never met stays
  hidden); an unknown place gives nothing but its roads.
- The encyclopedia: engine `src/a8zzzzzzzzzzzz_codex.js` (`G.CX`, plain data: blocks of text, tables, lists, folding blocks and
  links «section:id»), screen `src/c0zzzzzzzzzzzzzzz_codex.js` (every string escaped). 14 sections:
  - rules (18 articles: how to play, checks, combat, magic, rest, wounds and death, roads and the map, the plague, the dark,
    factions and war, power and divinity, crafting, the hideout, companions, trade, levels, own magic, the AI master);
  - spells — all 217, plus the hero's own: a description built from what the engine really does (attack or save, damage and type,
    area, concentration, bonus action or reaction, ritual, the effect with its numbers, humanoid-only or any creature, upcasting,
    cantrip scaling) and a written text for each of the 103 story spells; resurrection spells say that death in Вельмарка is final.
    Filters: circle, kind (damage, healing, buff, control, out of combat), class and «мои»;
  - creatures: danger and experience, AC, hit points, attacks with their riders, traits (undead, beast, boss, breath, summons,
    vulnerability, morale, whether it talks), where it lives (known places), the sect or faction behind it, the engraving; the
    bestiary remembers fights (`st.cx.mon`, recorded by a `G.C.start` wrapper);
  - factions (war state, strength, the hero's standing, allies, rivals, strongholds, merchants, fighters), sects and dark gifts,
    places, people met (portrait, age, where met, relation, manner, facts; the dead with the day and the cause), quests (owned and
    heard), peoples, classes (features by level and subclasses as folding blocks, the class spell list), backgrounds, skills and
    feats, items, conditions;
  - no spoilers: an NPC's secret is never read (a guard also strips a sentence that repeats one — the marauders' description used
    to repeat Ефросинья's secret, removed from the data), and neither is what a person wants; unknown places, people never met,
    unheard quest lines and the next stages of a line stay hidden (their number is told); a sect heard of shows only its signs,
    a known one its power and creed, its lair and leader only to a member, a leader, an enemy or its destroyer; dark gifts once
    their sect is known; bosses and sect creatures only once met;
  - a search over everything, filters, «← назад» through the links, «Показать на карте». Opens from the menu, the journal (a tab),
    the hero's sheet, the title screen (the static sections) and the map's place sheet; it opens over the map and closing it
    returns there.
- Tests: `tests/v069.test.cjs` (96 checks), `tests/v069.browser.mjs` (59 checks, previews in `previews/v069/`).
  Full `tools/run_all.sh`: ALL GREEN — 38 node suites (v069 96/96, qa_trade 7200, qa_tagfuzz 2872, playthrough), 23 browser suites (v069_browser 59/59), qa_xss 18, previews, smoke 1200 fights.
- APK: `release/Khroniki-Legend-v0.6.9.apk`, 3,972,262 bytes, sha256 ae81f25e50504964cfa002a3fc42083aefa28ddee479ca67a2bf644b9552b5e0, versionCode 34 / 0.6.9, the same signing certificate (apksigner verify OK); `assets/www/index.html` = the build + 148 bytes.

## v0.6.8.1 — new people get the right sex on their portraits (versionCode 33)
- Request: «При появлении новых нпс, которых игра генерирует сама, пусть учитывает их пол, потому что на женских персонажей она
  почему-то создаёт мужские модели». Causes found:
  - a masculine role word beat a woman's name («Агния, лекарь», «Ольга, капитан стражи» → a man);
  - masculine words matched inside feminine ones: «вор» in «воровка/ворожея», «монах» in «монахиня», «граф» in «графиня»,
    «бандит» in «бандитка», «капитан» in «капитанша», «контрабандист» in «контрабандистка»;
  - women's names without -а/-я were men (Любовь, Адель, Ингрид, Ирен…), and men's names with -а were women (Илья, Гриша…);
  - near spellings of canonical names were the canonical person, whatever the sex: «Казимира» got King Казимир's face,
    «Лазарина» Лазарь's, «Ворона» the ghost king's, and «Мирослав» or «Мартин» a woman's;
  - a face, once made (often on the first mention, before the role was known), was kept forever.
- New `src/a4zzzzzzzz_npcgender.js` (`G.NP.genderOf`). Every source is weighed and the strongest wins:
  - the master's `g=f|m` (also `пол=ж|м`): 100;
  - the master's prose: 80. Past-tense verbs agreeing with the nominative name, after it («Агния, помолчав, сказала») or in
    inverted speech («— бросила Кёрн»); «женщина по имени …»; an adjective before the name. The hero's own verbs, other cases of the
    name, plural and subordinate clauses are not counted. Kept as a majority over turns (`st.npcG`);
  - titles, nicknames and surnames in the name: 70 (a surname that disagrees with the given name is a nickname: «Ян Сова»);
  - the role's head words: 60 («вдова кузнеца» a woman, «сын вдовы» a man; feminine agent nouns by suffix, with a list of nouns
    that are not people);
  - listed given names: 55;
  - the look («плечистая», «с бородой»): 50;
  - a plain -а/-я name: 40; a consonant name: 35;
  - a masculine profession word (used for women too): 30.
  Canonical and world NPCs never change.
- The portrait key no longer joins a new person to a canonical one of the other sex. `G.P.npc` does not take «Мирослав» for
  «Мирослава». `G.CT.fem` (venue keepers, the dead) uses the new name rules.
- Old saves: a face made before this version is checked once against everything known and drawn again if the sex was wrong;
  a face marked sure changes only on the master's word or the prose. A companion's «он/она» follows the face; the dead get
  «погиб/погибла» right.
- The master: `g=<f|m>` in every `[NPC name=…]` example of SYSTEM («указывай всегда, по нему рисуется портрет»). `[NPC]` stores
  it in `st.minor[name].g` / `st.cast[key].g`. The «ЛЮДИ ЗДЕСЬ» list shows (ж)/(м) after each person, the same as the portrait.
- Tests: `tests/v0681.test.cjs` (290 checks), `tests/v0681.browser.mjs` (6 checks, previews in `previews/v0681/`).
  Full `tools/run_all.sh`: 61/61 ALL GREEN (v057 247, v063 105, v055 371, v068 155, v0681 290, v058 browser 17, v068 browser 46,
  v0681 browser 6, qa_tagfuzz 2872, qa_xss 18, smoke 1200 fights).
- APK `release/Khroniki-Legend-v0.6.8.1.apk`, 3,931,302 bytes, sha256 0edd0c857e7a2ead816634bb2bf15fe36f1479bb4b7ffcccfb57da0adb7fe097,
  versionCode 33 / 0.6.8.1, same signing certificate; `assets/www/index.html` = the build + 148 bytes.

## v0.6.8 — the hideout: found it, build it up, live in it (versionCode 32)
- Request: «Добавь механику постройки убежища, со всеми возможными там действиями». Done. Only adults live or work there; children
  are never offered as residents, guests or feast guests.
- Engine `src/a8zzzzzzzzzz_hideout.js` (`G.HO`, state `st.ho`, saved with the game, repaired by `G.DM.migrate`):
  - one hideout per game. Seven kinds of place, by the kind of map node: cellar (city, town; 60 gold, 5 rooms, storeroom 2 at once),
    house (city, town, village; 160, 7 rooms, kitchen), chapel (villages, ruins, monasteries; 45, altar), mill (village, hamlet; 70,
    garden), hut (wilds, hamlets, villages; 30, kitchen), cave (wilds, ruins; 15, hidden entrance), tower (wilds, ruins, town; 120,
    walls). Each kind of place has its own number of rooms, concealment and defence. Founding asks first, then names the place.
    It is logged and goes in the journal;
  - eleven rooms with three levels each: bedroom, storeroom (12/30/80 things; the vault cannot be found by raiders), kitchen,
    workshop, garden, training yard, study, altar (light or dark), walls, hidden entrance (the maze keeps the treasury), guest rooms.
    Building takes gold and days, one job at a time. Days pass with a long rest and on the road. A builder saves a day. «Помочь на
    стройке» (Athletics vs 12) saves a day. Damaged rooms stop working until repaired;
  - at home: sleep till morning (a long rest that passes a day; beds give temporary HP; chambers also clear exhaustion and fear;
    the cook gives breakfast), cook (temporary HP, healing at level 2+), train (experience, capped at a quarter of the level
    without a real fight, or practice in one of 7 physical skills), study (practice in 8 learned skills; «Разузнать» from study 2:
    the master gives a clue to an active quest), pray (скверна −1/−2/−4, healing, conditions at level 3) or the dark rite (dark
    charges, sect favour, blood power for the next fight; скверна +1). The altar can be desecrated (скверна +3) or consecrated with
    holy water. Harvest (rations, herbs, healing potions at level 3; a herbalist doubles it), the workshop (crafting +2/+3/+4,
    four works a day from level 2, every tool at level 3), invite a guest, a feast for up to three acquaintances (relation +1,
    once in 7 days);
  - storeroom: things from the bag (stacks merge; crafted and custom things keep their name, materials, rarity; worn things and
    quest things stay with the hero), treasury gold in and out;
  - workers (adults with names and ages): cook, guard (+3 defence), herbalist, builder (repairs, saves a day), informant (a rumour
    every 3 days, +1 concealment). Wages come from the treasury daily; hiring needs 3 days of wages for all; two unpaid days and
    they leave. Two workers, more with guest rooms;
  - people: a companion can stay at home and be called back (guest rooms 2 heal them); an adult acquaintance can be asked to move
    in (the master plays the talk) or out;
  - raids: chance from enemy factions, fame (heat), concealment and the place's danger. Away: defence d20 + walls + guards vs the
    raiders. A loss costs 30% of the treasury, two things and one damaged room. At home: «⚔ У дверей налётчики», nothing else can be
    done, and the next turn starts the fight with the faction's raiders. Victory beats them off; fleeing or losing loses the hideout's
    goods. Walking away settles it by the defences;
  - the master: `[HIDEOUT op=build|give|raid|heat|guest|leave]` (Russian names too), validated (a reward hideout once per game);
    a context block (rooms, damage, workers, residents, treasury, defence, fresh news) before the state, one state line, rules in
    SYSTEM and the backup prompt.
- Screen `src/c0zzzzzzzzzzzzzz_hideout.js`: «🏠 Убежище» on the sheet (⚔ when raiders are at the door). Without a hideout: the
  places here and where the others are found. With one: the header (place, distance, defence, concealment, fame, treasury, wages,
  the building job, raiders) and tabs «Дом», «Стройка», «Склад», «Люди», «Летопись» (fit 360 px). Unavailable actions show why.
  A house mark on the map and a line in the place card. The crafting screen shows the workshop bonus and 4 works a day.
- Tests: `tests/v068.test.cjs` (155 checks, deterministic: random raids off except in the raid section), `tests/v068.browser.mjs`
  (46 checks, previews in `previews/v068/`, grids `grid_1.png`, `grid_2.png`).
  Full `tools/run_all.sh`: 59/59 ALL GREEN (v057 247, v063 105, v055 371, v067 197, v068 153 then 155 after two more checks run
  alone, v068 browser 46, qa_tagfuzz 2872, qa_xss 18, smoke 1200 fights).
- APK `release/Khroniki-Legend-v0.6.8.apk`, 3,923,110 bytes, sha256 61947cb5e5f2fdc7bbfe7e5007a7e70550dbbcc5ffa1157ec3586f8e7f7ad90e,
  versionCode 32 / 0.6.8, same signing certificate; `assets/www/index.html` = the build + 148 bytes.

## v0.6.7 — worn gear on the hero's portrait, exactly as it is (versionCode 31)
- Request: «Пускай на аватарке героя отображается то, что он надевает, будь то доспехи, шлемы и тд, с возможностью скрыть это в
  настройках. На аватарке должно точно отображаться то, что одето, если обычная кольчуга, то кольчуга, если шлем обтянутый кожей,
  значит шлем обтянутый кожей, все возможные варианты». Done; procedural pixels only, armour and clothes never show a body.
- Engine `src/a8zzzzzzzzz_gear.js` (`G.GP`), hooked into `G.AP.paint` (`src/a1xz_portrait.js`):
  - armour by its make, 12 styles: gambeson, leather, studded leather, hide with a fur mantle, mail shirt, full mail with a coif,
    ring mail, scales, breastplate, half plate, splints, full plate (pauldrons, gorget, belt). Magic armour: +1 leather black-violet
    with a glint, +1 mail shirt with a blue tabard, +2 breastplate with gold trim and a sun;
  - helmets by shape: leather cap, wool cap, wide hat, hood, conical helm with a nasal, round helm with cheek guards, kettle hat,
    mail coif, closed helm with a slit, skull helm, crown (the crown of the sun too). A cover («обтянутый кожей») is drawn over the
    helm's own frame; masks: beak, shut-eyed cult mask, skull, plain; cloaks (travel, dark with hood, shadow, ash with embers,
    fur, feathers); shields (heater, round, painted fields, emblems); every weapon type on the back (baldric), a dagger in its sheath,
    whip and sling at the hip, a quiver with a bow and arrows, the off-hand weapon; neck pieces (gem, box, herbs, fangs, skull…);
  - crafted and named things are read from their name, description and materials (`GP.read`): base material («из кости», an explicit
    «из …» wins over an adjective), cover («обтянутый/обшитый/покрытый …»), trim («окованный серебром», «с золотой каймой»,
    позолоченный), colours and extras (horns, spikes, skulls, fur, plume/feather, crest, wings, gems with their colour, runes, chains,
    teeth, tabard, emblems, blood). Base items ignore their own name text; «пепельный» on metal is a colour, not ash;
  - new plain wearables (no bonus): leather cap, wool cap, wide hat, cowl, nasal helm, kettle hat, mail coif, horned helm, closed helm,
    mask, travel cloak — in shops (smith, leather, general, luxury, hunter, fence). The beak and cult masks are worn on the face (the
    beak mask still helps against disease when merely carried), the dark cloak as a cloak. Slot names «Голова», «Лицо» on item cards;
  - free names from the master (`[ITEM "Шлем стражника"]`, «Красный плащ», «Шляпа с пером», «Маска чумного доктора») become the
    matching wearable under their own name; broken pieces and quest things stay what they were;
  - the master's outfit line (`G.DR.say`) names the helm, mask, cloak, neck piece, shield and weapons.
- Settings `src/c0zzzzzzzzzzzzz_gear.js`: «Снаряжение на портрете» — show all / hide all, and per part (armour, helm, mask, cloak,
  shield, weapon, amulet); stored on the device (`dq_gear`); the header avatar and every portrait redraw at once; hidden things stay
  worn and keep working. The editor's «Доспех на портрете» still works. Wardrobe (`src/c0yy_wardrobe.js`): rows «Голова», «Лицо»,
  «Плащ», one thing per slot, live preview.
- Known limits: rings are too small to show; dragonborn snouts take no face mask.
- Tests: `tests/v067.test.cjs` (197 checks), `tests/v067.browser.mjs` (26 checks, previews in `previews/v067/`); v057 sweep base
  without armour (full mail covers clothes and arms), v063 form shading limited to y ≤ 100.
  Full `tools/run_all.sh`: 57/57 ALL GREEN (v057 247, v063 105, v055 371, qa_tagfuzz 2092, qa_xss 18, smoke 1200 fights).
- APK `release/Khroniki-Legend-v0.6.7.apk`, 3,894,438 bytes, sha256 549a83a41d962f1a820033a5a44a7f646b6d4250affca0064efba19240db9448,
  versionCode 31 / 0.6.7, same signing certificate.

## v0.6.6 — crafting: make anything, from items and trophies (versionCode 30)
- Requests: «Добавь систему крафта… чтобы я мог скрафтить абсолютно что захочу» (examples: a helmet from Грета Вдовья's head; armour
  from Агата's skin «с её влагалищем по центру брони»), then «пусть эти вещи после крафта добавляются в инвентарь, имеют уровни
  редкости и свою цену, за которую их можно продать». Done, except one thing declined on purpose: no genitals, breasts or other
  intimate body parts in trophies, items or descriptions, and nothing from children's remains. The engine refuses these words in
  names, descriptions and materials, also in the master's `[ITEM]`. Grim non-sexual trophies (skulls, skin, bones, teeth) are allowed.
- Engine `src/a8zzzzzzzz_craft.js` (`G.CF`; `G.CR` is character creation, untouched):
  - free name (≤48) and description (≤220); the type comes from the chosen type or from the words (12 types: weapon, armour, shield,
    helmet, cloak, ring, amulet, clothes, potion, bomb, arrows, keepsake), and so does the base item (dagger…greatsword, leather…plate,
    wooden shield, noble clothes, antitoxin, holy water…). New bases `cr_helm` (new slot «Голова»), `cr_cloak`, `cr_ring`, `cr_amulet`,
    `cr_trinket`, `cr_trophy`; the master cannot hand them out by name;
  - materials: anything in the bag (not quest items; worn things are taken off), plus trophies: from the beasts and monsters of the
    last won fight (that day; parts by kind: hide/fangs/claws, bones/skull/dust, a wraith's clot of shadow, a dragon's scales…), and
    from bodies of adults who died in the last 3 days (head or skull, skin, bones, teeth, hair, heart, blood, hand — one of each).
    Children's bodies give nothing. Taking from a person: скверна +2 and −1 with their faction; from a human enemy: скверна +1;
  - the roll: d20 + best ability of the craft (smithing СИЛ/ИНТ, leather ЛОВ, jewellery ЛОВ/ИНТ, alchemy ИНТ/МДР, handiwork ЛОВ/ИНТ)
    + proficiency for classes of that craft + 2 for a matching kit + materials (up to +3). Below 5 ruined (materials lost), 5–9 crude,
    10–14 good, 15–19 fine (+1), 20–24 masterpiece (+2), 25+ legendary (+3); the bonus is capped by level (+1/+2/+3) and by material
    strength (rare trophies, magic items, precious metals). Natural 20 raises the rarity, a 1 makes it crude. Three works a day;
  - properties from materials (two at most): resistance (undead → necrotic, fire creatures → fire…), advantage on skills or saves
    (wolves → perception, a person's remains → intimidation and saves against fear), silver blades. Helmets add their bonus to AC;
    cloaks, rings and amulets add it to saves;
  - rarity обычный → легендарный from bonus, properties and the roll; price from base, materials, properties, quality and bonus, never
    below a floor per rarity. Things are added to the bag and sell for their price (things from human remains: half price from
    ordinary merchants; raw human remains: only to a fence); a crafted base never shows up in a shop's stock;
  - `[CRAFT name=".." type=.. from="..; .." desc=".."]` for the master: materials found by words, trophies taken from bodies or the
    last fight by themselves, what is missing is reported; an `[ITEM]` repeating a thing just made is refused. Rules in SYSTEM; the
    backup prompt gets a short line in `buildLite` (the short rules stayed under their size limit).
- UI `src/c0zzzzzzzzzzzz_craft.js`: «⚒ Ремесло» on the sheet (after «⚑ Фракции»): name, description, type (and base for weapons and
  armour), materials with checkboxes, trophy buttons (taking from a body asks first and names the consequences), a live preview
  (type, base, the roll bonus and its parts, chances by quality, the bonus cap, properties, refusals), then the d20 and a card of the
  finished thing (rarity, quality, price, its lines) with «Надеть», «В историю», «Ещё работа». The bag shows the slot, properties and
  price of crafted things.
- Tests: `tests/v066.test.cjs` (134 checks), `tests/v066.browser.mjs` (26 checks, previews in `previews/v066/`).
  Full `tools/run_all.sh`: 55/55 ALL GREEN (v055 349 — the new bases got full descriptions, romance 93, qa_tagfuzz 2092, qa_xss 18).
- APK `release/Khroniki-Legend-v0.6.6.apk`, 3,861,670 bytes, sha256 a4316acb66336203a413f8a1acddb73d3381a573a6b87c8e1b2dea3c634d74a7,
  versionCode 30 / 0.6.6, same signing certificate.

## v0.6.5 — war on factions: break, then destroy, subdue or spare (versionCode 29)
- Request: «Добавь возможность уничтожать другие фракции». Any faction can now be fought down and ended — never in one turn.
- Engine `src/a8zzzzzzz_fwar.js` (`G.FW`):
  - three new factions with reaction tables: `bandits` «Вольница Богдана Чёрного», `marauders` «Мародёры Ефросиньи»,
    `court` «Королевский двор Вельмарки» (12 in all); the REP rule lists every id;
  - per faction (`FW.F`): strength 2..8, lands, allies, rivals, alignment shift, its fighters (monster keys), retaliation, what comes
    after it, and 3–5 weak points from the world (head, money, stronghold, people, secrets). Secrets of the quest lines (the cup, the
    rash, the cellar, the plot…) are flagged and stay hidden in the UI until struck;
  - states: мир → война → сломлена (strength 0) → уничтожена / подчинена герою / пощажена (мир). `st.fw = {f:{id:{st,str,hits,…}},q}`;
  - tag `[FACTION id=<id> op=war|blow|destroy|submit|peace at=<weak> why="…"]` (also ФРАКЦИЯ, positional words, a weak point by its
    person). A blow on a weak point costs its weight once (1–2), a used one counts as an ordinary blow; the first blow declares war;
    destroy/submit only a broken faction (otherwise refused with the weak points left); a destroyed one never comes back;
  - consequences: war — rep −2, allies −1; destroy — xp, influence (+followers with an organisation), rivals +1, allies −1, alignment,
    its shops close (and are not reopened as stray stalls under the same name), no REP with it any more; submit — followers,
    influence, rep up to 1; peace keeps the damage; at peace or subdued a faction regains 1 strength every 5 days;
  - the world counts by itself: the head's death (tag or prose) is a blow — killed by the hero at peace it starts the war, a subdued
    faction rises; a won fight at war in their lands against their people is one blow a day;
  - «Дети Тихой Матери» is the sect: destroying it through FACTION destroys the sect, everything else goes through `[CULT]`;
  - what the master sees: «ФРАКЦИИ (истина движка)» before the state (wars, weakened factions, the ones of this land; full weak points
    at war, secrets marked), a line in the backup prompt, `фракции` in the state, rules «уничтожение — конец организации, а не резня:
    дети и непричастные не гибнут»; the attitude line shows «† уничтожена / война (сила x/y) / сломлены / подчинены герою».
- UI `src/c0zzzzzzzzzzz_fwar.js`: journal tab «Фракции» after «Тьма» — a card per faction (attitude, strength bar, head †, lands,
  weak points with «⚔ Ударить» at war, hidden secrets counted, retaliation, who helps); «Выступить против» and «† Добить» ask first;
  a broken faction gets «† Добить / ⚑ Подчинить / ☮ Пощадить»; destroyed cards are dimmed at the bottom with what came after; the
  cult card opens «Тьма»; read-only in a fight. Sheet button «⚑ Фракции» after «☾ Тьма». Buttons send ordinary lines; the master plays
  them out and the engine applies only what is allowed.
- Tests: `tests/v065.test.cjs` (175 checks), `tests/v065.browser.mjs` (33 checks, previews in `previews/v065/`).
  Full `tools/run_all.sh`: 53/53 ALL GREEN (romance 93, v064 162, v0642 135, qa_tagfuzz 2066, qa_xss 18, smoke 1200 fights).
- APK `release/Khroniki-Legend-v0.6.5.apk`, 3,841,190 bytes, sha256 b40b5a903f504d428985f30cd756f2f3802df8d99bca244822ce548d9a650f0f,
  versionCode 29 / 0.6.5, same signing certificate (SHA-256 15a06721…df1d9).

## v0.6.4.2 — the hero joins the sect she asked for (versionCode 28)
- Bug (user report): asked to join «Дети Тихой Матери», was accepted into «Певчие Соли». Causes:
  - the master saw sects by name only («ТЁМНЫЕ СИЛЫ» block, lite line, state) and had to guess the id for `[CULT id=… op=join]` from
    the bare list `mother|crow|choir|…`; Дети Тихой Матери sing lullabies and have the rank «Певчий/Певчая» (the base game's
    «Певчая Тихой Матери»), so «choir» was an easy wrong guess. A sect the hero had not heard of was not in the block at all;
  - the engine's own `DK.resolve` took any «певч» for choir, although «Певчая» is also a rank of Дети Тихой Матери.
- Fixes (`src/a8zzzzzz_dark.js`):
  - every sect line carries its id (`«Дети Тихой Матери» [id=mother]`, also rumours, the lite line, `тьма.секты` in the state); the
    rules and short rules carry the legend of all seven ids (`DK.LEGEND`) and «вступает герой в ту секту, которую назвал игрок»;
  - `DK.resolve`: exact id / name / short name, then a full name or head (`DK.STRICT`), then the earliest keyword in the text (not the
    list order); choir's keywords no longer include a bare «певч». A bare rank («Певчая») resolves to nothing and is refused;
  - `DK.named` / `DK.meant`: a `join` or `lead` whose sect differs from the one sect the player's own words name outright (its name in
    any case form or its head; ordinary words like тишина/вороны/соль/омут do not count) is re-aimed at the player's sect; the
    master is told in the next turn's engine note. Two sects named, or none: the master's tag stands;
  - old saves: `DK.fixWrongJoin` once per save (`st.dk.fix642`; new games are marked at start): a turn whose player line asks to join
    (`DK.JOIN_RE`) and names exactly one sect, answered by «принят(а) в «другая»», is moved over by `DK.move` — member of the asked
    sect at the same rank, its gifts in place of the wrong sect's, faction rep moved, the wrong sect merely known again with no
    penalty; a story line «☾ Исправлена ошибка…», a journal line and an engine note for the master.
- Tests: `tests/v0642.test.cjs` (135 checks: resolver incl. every sect's own names and ranks, named/meant, re-aiming and when it does
  not happen, what the master sees, the whole turn through the mock with the tag `id=choir` after the «Просить посвящения» line,
  save repair and its negative cases). With the check switched off the hero lands in choir, as in the report.
  Full `tools/run_all.sh`: 51/51 ALL GREEN (romance 93, v064 162, v0641 66, qa_tagfuzz 1806, v064 browser 19).
- APK `release/Khroniki-Legend-v0.6.4.2.apk`, 3,824,806 bytes, sha256 1a15009b2cd5355190cb2eca5caaf98852be48b6e9baa9b1534164c2f071a330,
  versionCode 28 / 0.6.4.2, same signer (15a06721…f1d9). Not verified: a real model with the new id legend; the user's own save
  (repaired only if the join turn is still among the last 60 story entries).

## v0.6.4.1 — no more «знакомство» cards for non-names (versionCode 27)
- Bug (user screenshot): a «знакомство» card for «ta», role «напомнила имя и цену: 30 серебра», a male face. Cause: the master's
  reply hit the output limit inside a tag, `…[NPC id=gre`; the continuation began `ta rel=0 note="…"]` and `G.LLM.glue` joined the
  two parts with a space. `[NPC id=gre ta …]`: the id «gre» matched nobody, so the positional word «ta» became a new person with
  Грета's note as role, and the meet scan gave it a card.
- Fixes:
  - `G.LLM.glueTag` (`src/a7_llm.js`): inside an open tag the continuation is joined exactly at the cut (`id=gre`+`ta` → `id=greta`,
    `[NP`+`C` → `[NPC`, `rel=`+`0`, a cut word inside a quoted value), a new `key=` gets its space, a tag rewritten from `[`
    replaces the half-written one. Prose glue is unchanged.
  - NPC tag (`src/a5_protocol.js`): an unknown id followed by a short word is retried joined (`gre`+`ta` → Грета); an unknown id
    with no `name=` makes nobody (rejected, the master sees why); a new person's name goes through `G.P.personName` (quotes and
    trailing punctuation trimmed, a lowercase Russian name capitalised) and is refused when it is no name; no cast entry from junk.
  - `G.NP.nameOk` (`src/a4zzzzzz_npcreg.js`): not a lowercase Latin fragment or id, not a pronoun («та», «он»…), at least two
    letters. `markMet`, the meet scan and `G.NP.known` («Знакомые») skip non-names, so an old «ta» is hidden even before cleaning.
  - Old saves (`src/a8zzzzz_meet.js`, `G.NP.cleanJunk` on `G.DM.migrate`): non-name people are removed from minor/npcMeta/npcMet/cast,
    their story card and «Встреча:» journal line go with them; the story text and real people stay.
  - Meeting detection: «— Капитан Грета Вдовья.» as its own sentence (a world NPC naming herself) is a meeting; «— говорит Капитан»
    (a lone title) is nobody.
- Tests: `tests/v0641.test.cjs` (66 checks: glue cases, NPC tag repair and refusals, nameOk, the whole cut-and-continued turn through
  the mock with the screenshot's text, self-introduction, save cleaning). Full `tools/run_all.sh`: 50/50 ALL GREEN (v062b glue
  52, v064 162, qa_tagfuzz 1806).
- APK `release/Khroniki-Legend-v0.6.4.1.apk`, 3,824,806 bytes, sha256 0c315437e77f68b5fbe61972d10b09a05bf62e7cd70292591ad8de26b3a40499,
  versionCode 27 / 0.6.4.1, same signer (15a06721…f1d9). Not verified: a real model's cut replies (the cut is reproduced in tests).

## v0.6.4 — dark powers (sects, dark gifts, скверна) and «Знакомые» on meeting (versionCode 26)
- «Знакомые» right on meeting. Cause: world NPCs were listed only through an `[NPC id]` tag, which the master writes only when a
  relation changes, so a person could talk to the hero for many turns and never be listed. Also prose-introduced people were never
  registered, and a cap of two per turn skipped marking the third. `G.NP.scan` (`src/a4zzzzzz_npcreg.js`) now marks as met:
  - everybody a tag names (NPC, minor, DEATH, COMPANION join, BOND/INTIMATE, cast);
  - a world NPC named in a sentence with a speech/action verb or a second-person pronoun («Грета говорит…», «подходишь к Лазарю»),
    unless the sentence is a report («говорят», «слухи», «вспоминают», «мёртв»…). Words that are also ordinary words (сом, рада, крыса,
    сила, ворон…) count only when capitalised mid-sentence;
  - a person introduced by name («меня зовут Агния», «представилась…», «— бросает Прохор»), never a place or the hero.
  All are marked at once; up to three «знакомство» cards a turn. People of a scenario's opening text are known from turn one, quietly
  (`src/a8zzzzz_meet.js`). Report-word fix: «покойничек» (Грета's word for the hero) is no longer read as «покойный».
- Dark powers (`src/a8zzzzzz_dark.js`, `G.DK`). Seven secret sects, each serving a power that already lives in the world and placed
  next to a «Хроники» line without changing its truth: Дети Тихой Матери (Клоака, Ведана, faction `cult`), Братство Чёрного Кургана
  (Князь Ворон), Певчие Соли (Соляная дева), Дети Омута (Водяной), Ковен Кривого бора (синий огонь Огнеслава), Орден Мёртвого Венца
  (князь Ярополк), Кольцо Пепла (Исчадие Пепла). Each has a creed, signs, lair, an adult leader with an age, five ranks (masculine and
  feminine titles), wants, a price, a rumour, three gifts.
  - Status per sect: rumour (on coming to its land; a chip and a journal line) → known → member (ranks 1–3) → head; enemy; destroyed.
    Favour −3..3 (−3 expels a member). Joining shifts alignment toward evil, raises the sect's faction; leading makes it the hero's
    organisation (`st.power.org`, kind cult); destroying it pleases the church and the inquisition, gives XP, lowers скверна. A head
    whose leader is dead may take over from rank 2.
  - Dark gifts: real spells (`dk_*`, built by the workshop's spell engine) at circle ceil(level/2), on the best of ХАР/МДР/ИНТ; one
    charge per long rest (+1 at level 5, 11 and at «одержимость»); each use +2 скверна; draining gifts heal half the damage; a blood
    gift costs hit points; at most four gifts. From ranks, a pact (`[DARK]`, +6 скверна) or a black grimoire.
  - Скверна 0–100 (on the hero): тень 20, отметина 40 (the church and the inquisition −1 once), одержимость 60 (stronger gifts, radiant
    damage ×2), край 80 (the power whispers). Each threshold crossed upward is a step toward evil. Under 20 it fades by 2 on a long
    rest; deeper only cleansing: `[CLEANSE]` (priest, shrine, Ружа), holy water (−6, burns from 40).
  - Rites, once a day each, members only: offering (gold → favour), blood (hit points → +1d4 to attacks next fight), vision (black
    candle → the master shows a clue), curse (a named person or the next enemy attacks with disadvantage).
  - Tags: `[CULT id= op=reveal|join|rank|favor|leave|betray|destroy|lead]` (also short forms), `[DARK learn=]`, `[CORRUPT n=1..10]`,
    `[CLEANSE n=5..30]`, `[RITE kind= sect= target=]`; validated and refused with a reason (unknown sect, not a member, destroyed…).
  - The master: a «ТЁМНЫЕ СИЛЫ» block before the engine state (the sect of this land, sects the hero knows, rumours, the hero's скверна
    and gifts), a short version in the lite prompt (still under 16k), the darkness in the state JSON, the rules in both system prompts.
    Hard limits as everywhere: children are never victims or part of a rite; rites are never sexual.
  - Fights: 8 sect monsters (cult_adept, crow_brother, salt_singer, drowned, witch, possessed, ember_imp, blood_priest) in the encounter
    lists of their lands; killing sect people reveals the sect (a member loses favour). Fence: black candle, sect mask, ritual knife,
    black grimoire, bone charm (with descriptions).
- UI (`src/c0zzzzzzzzzz_dark.js`): journal tab «Тьма» (скверна bar and cleansing, gifts with «Призвать», sect cards with rites and
  actions that become a line for the master: «Расспросить», «Просить посвящения», «Просить испытания», «Бросить вызов главе»,
  «Порвать с ними», «Донести инквизиции», «Выступить против», «Искать мира»); «☾ Тьма» on the sheet and a скверна line under the
  alignment; «☾ Дар (n)» among the combat buttons.
- Mock master (tests only): joining the Children of the Silent Mother, a blood rite, a pact with the Ash Spawn, cleansing, burning the
  lair, asking about the Children of the Pool.
- Fuzzer finds (old bugs, reached now because the new tags changed the fuzzer's random path): `[SCENE constructor]` crashed the world
  slice and `[COMPANION name=__proto__]` crashed the portrait builder, because lookups by a model-written id found built-in object
  properties. The id tables (regions, aliases, NPCs, factions, items, monsters, spells, canonical portraits) now have no prototype.
  Tag fuzz green with seeds 7, 11, 23, 42.
- Tests: `tests/v064.test.cjs` (162: meetings, sect data, every tag and refusal, thresholds, rites, gifts in and out of fights, holy
  water, grimoire, context sizes, a broken save, the mock pipeline) and `tests/v064.browser.mjs` (19), both in `tools/run_all.sh`.
- Full run `tools/run_all.sh`: 49/49 suites green; after the last text and layout touches `--quick` 38/38. APK
  `release/Khroniki-Legend-v0.6.4.apk` (3,820,710 bytes), sha256 bf38961b6adc6e87a898830a7938dc37a182573e30db40f82bbe95d210c2d156,
  same signing cert 15a06721…f1d9 (installs as an update). Screens: `previews/v064/` (`SHOTS=1 node tests/v064.browser.mjs`).
- Not verified: a real model (the new tags and the «ТЁМНЫЕ СИЛЫ» block were tested with the mock master only).

## v0.6.3.3 — death is final (versionCode 25)
- Cause of «убитый NPC появляется снова через несколько ходов»: the engine had no notion of a dead NPC. The master got the world NPC
  cards (voice, wants, secret), the roster of residents, the people of each venue and the known minor names every turn, dead or not, so
  once the death slipped out of the last turns and the summary the model brought them back.
- `src/a8zzzz_death.js` (`G.DT`): `st.dead[key] = {name, id, role, turn, day, how, by}` (world NPCs by id, others by full name; a short
  name finds the known person). A death is recorded from:
  - the master's `[DEATH name="Имя" how="…"]` (also `[СМЕРТЬ …]`, `[KILL …]`, `[NPC … dead=1]`); the hero and nameless/common words refused;
  - a fight: `[COMBAT … npc="Имя"]`, or the player's own «атакую Грету» / «убиваю трактирщицу Марту» (the name right after an attack
    verb, at most one word between, never «рядом/возле/с …»), names one enemy after that NPC; at 0 HP they die for good. Bosses who are
    world NPCs (Сильвестр, Ведана) too. «оглушить / плашмя / взять в плен / не насмерть» → beaten but alive. Fled → alive;
  - the master forgot the tag: the player tried to kill a named person and a sentence of the reply names them with an unmistakable
    death word (no «едва не / почти / жив / без сознания»): recorded, chip added, the master is told to use the tag.
- After death: the master sees «ПОГИБШИЕ» (short list at the top of the world slice so the lite prompt keeps it; a detailed block with
  cause and day in the full prompt); no living card for them; the roster leaves them out; venue/people/state lists mark them
  «[МЕРТВА]»; NPC/BOND/INTIMATE/GIVE/COMPANION/SHOP tags and COMBAT npc= for the dead are refused; a reply where a dead person speaks or
  acts (name as the subject + speech/action verb, not a memory, grave, dream) gets a repair round on paid presets / a note on the free
  tier; their shop closes; a dead companion leaves the party and nobody dead can join; explicit scenes refuse them. No resurrection.
- Prompt: rule «Смерть NPC окончательна…», `[DEATH]` doc, `COMBAT npc=` in the full and lite prompts (lite still under 16k).
- UI (`src/c0zzzzzzzzz_dead.js`): «† погиб / погибла» chip next to the age (cards, zoom, story intro, trader header), grey portrait,
  cause and day in the zoomed card; the story shows «† Имя — мертва навсегда» under the turn; the chronicle lists the death.
- Mock master (tests only): «убиваю Марту» answers with `[DEATH]`, «убиваю Грету» without it.
- Tests: `tests/v0633.test.cjs` (57, incl. a full mock playthrough: two kills, then 30 turns — nobody comes back) and
  `tests/v0633.browser.mjs` (11), both in `tools/run_all.sh`.
- Full run `tools/run_all.sh`: 47/47 suites green. APK `release/Khroniki-Legend-v0.6.3.3.apk`, sha256
  162e78245f5ef824bc0cf6f6b9b667fbf89fea87a34b292425a2fd8675dba33f, same signing cert. Screens: `previews/v0633/`.
- Not verified: a real model (the death rule, `[DEATH]` and `npc=` were tested with the mock master only).

## v0.6.3.2 — every NPC shows an age (versionCode 24)
- `src/a4zzzzzzz_npcage.js`: `G.NP.ageOf(st, e)` picks the age from, most trusted first: the world's fixed age (`G.W.npcs[k].age`, all 40
  have one), the age the master named in `[NPC name=… age=n]` (kept in `st.minor` / `st.cast`; the first named age stays), the
  portrait's apparent age, shown as «на вид около 35 лет». The very old show both («900 лет (на вид около 60)»). Russian plurals in
  `G.NP.yearsRu` (1 год, 2 года, 5 лет, 11 лет, 21 год, 111 лет). Ages are clamped to 0–999.
- A named age steers the portrait: a non-canon picture more than 8 years off is redrawn; under 18 it becomes the child silhouette (and
  the person can never be a companion). World NPCs keep their canon portrait and age. A name that shares an alias with a world NPC is
  that NPC.
- Shown on: «Знакомые» cards, the zoomed portrait, the «знакомство» card in the story, the trader's header, the companion line on the sheet.
  The master's cast line says «Имя (72 л.)», so the age stays the same in later turns.
- Safety (closes an older gap): an age under 18 the master once named always sticks (a later, older age never replaces it), and
  `G.P.target` / `G.EX.npcInfo` check the recorded age, so `[BOND]` / `[INTIMATE … age=20]` for someone named 12 earlier is refused;
  before, the age written in the INTIMATE tag itself won.
- Prompt: the NPC tag rule asks for `age=<лет>` every time (full and lite prompts; lite is still under 16k).
- Tests: `tests/v0632.test.cjs` (51) and `tests/v0632.browser.mjs` (11), both in `tools/run_all.sh`. Screens: `previews/v0632/`.
- Full run `tools/run_all.sh`: 44/45 green; `previews` timed out once waiting for the combat screen under load and passed 3/3 alone.
  APK `release/Khroniki-Legend-v0.6.3.2.apk`, sha256 e4534d337a54450bf1a91946e128de5b82b234df321f92853450a36b008054ba, same signing cert.

## v0.6.3.1 — explicit scenes with the player's own OpenRouter key (versionCode 23)
- Cause of «подробные сцены перестали показываться»: the explicit-scene models are reached only through the native preset `orbuiltin`,
  whose key was the one built into the APK from `OPENROUTER_API_KEY` at build time. The APKs built in the cloud session (0.6.1.2 on)
  have no API keys (none in that environment), so every scene request got NO_KEY, all five models failed in turn, and the engine fade
  replaced the scene. A key saved for «Свой ключ: OpenRouter» was not used for scenes.
- Fix: `MainActivity.orKey()` — `orbuiltin` uses the player's own saved OpenRouter key (`k_openrouter`) first, else the built-in one; the
  endpoint stays fixed to openrouter.ai. `hasKey('orbuiltin')` reports either.
- JS (`src/a7zzz_orkey.js`, `src/a8zzz_orhint.js`): `G.LLM.orKeyState()` own/builtin/none; with no key the chain is skipped (no five
  failing requests) and after the turn the player gets a toast and one story line saying a key is needed and where to add it.
  `G.LLM.explicitProbe()` checks the key (paid model, else the free one when the balance is empty; stops at once on 401/403).
- UI: «Мастер (ИИ)» has a block «Подробные сцены 18+» (status: твой ключ / встроенный ключ / нет ключа; save, check, delete). It saves the
  key as the OpenRouter preset key and does NOT change the main master. Only keys of the form `sk-or-…` are accepted (a Gemini or OpenAI
  key is never sent to openrouter.ai). Settings show a red line under «Без цензуры 18+» while there is no key.
- Limits unchanged: toggle OFF, minors, coercion, right after a fight — never routed (re-checked in the new test with a key).
- Tests: `tests/v0631.test.cjs` (22, fake native bridge mirroring the Java key rules; a real night through `G.DM.player`) and
  `tests/v0631.browser.mjs` (9), both in `tools/run_all.sh`.
- Full run `tools/run_all.sh`: 43/43 suites green. APK `release/Khroniki-Legend-v0.6.3.1.apk`, sha256
  0df4f980c89a2e87b33908ddda91bcd6585dcc704a683f7ef720458dadaaeef6, signed v2+v3 with the same key (cert 15a06721…f1d9).
- Not verified: a real OpenRouter key and a real device (no key in this environment; the Java change is compiled, not run).

## v0.6.3 — clothes, companions, own techniques and magic, anatomy on portraits (versionCode 22)
- Clothes (`src/a1xy_dress.js`, `src/a2zy_dress.js`, `src/c0yy_wardrobe.js`): 14 everyday styles plus special outfits that are items
  (noble attire, vestments, etc.; sold in rich and church shops, a special style needs the item in the bag). Cloth colour, armour shown,
  over the clothes or hidden under a cloak (`armorVis`). Editor section «Одежда»; «👘 Гардероб» on the sheet outside a fight (preview,
  armour on/off with the AC it gives). The master is told with a gendered engine note (one note per turn, replaced if unsent) and can
  dress the hero with `[OUTFIT wear=… col=… give=…]`. Portrait description says what is worn and whether armour is hidden.
- Companions (`src/a6zzzzzzz_party.js`, `src/c0zzzzzzz_party.js`): up to 2 adult NPCs follow the hero. «Позвать с собой» on an NPC card
  sends an in-character invitation; the master answers in the story and accepts or refuses with `[COMPANION join=…|leave=…]`.
  Refused: children (age < 18 or portrait silhouette), ghosts, rulers, the hero. Role from the NPC's kind/role words (tank, bruiser,
  skirmisher, ranged, caster, healer, zealot, support): HP/AC/attack scale with the hero's level. In a fight they act before the
  enemies (healer lifts a fallen hero or heals below 40 %, support gives temp HP, caster at L5+ one fireball per fight), draw some
  attacks (≤ 60 %, not save effects), fall at 0 and get up at 1 HP after the fight; rests heal them. Sheet, NPC tab and combat strip
  show them; «Отпустить» dismisses with a history note. State goes to the master as «спутники».
- Own techniques, spells and signature magic (`src/a6zzzzzzzz_magic.js` engine `G.MX`, `src/c0zzzzzzzz_magic.js` window
  «✦ Мастерская» on the sheet):
  - Приёмы (any class, up to 4): opener (feint = advantage, rush = close in, sand = blind on a failed CON save) + finisher (power
    +1d8 / +1d8 at 5 and 10, trip, stun, push, disarm) on one normal weapon attack; uses 2 + (L−1)/4 per short rest; DC 8 + prof +
    max(STR, DEX). Combat button «⚔ Приём (n)».
  - Свои заклинания (casters, up to 3, one cantrip): bolt, touch, burst (≤ 3 targets, save for half, never hits the caster), mend,
    ward; 10 damage types; circle up to the highest slot; a rider (mark, slow, push, blind) costs one damage die. Dice follow the SRD
    budget for that circle. They join the real spell list (slots, the combat spell menu, upcast rules of the engine).
  - Своя магия (any class, one): form (+ veil = escape), element, the ability it is cast with, rider; power of circle ⌈L/2⌉ (max 5),
    1/2/3 charges per long rest (L1/L5/L11). Combat button «✦ <name> (n)»; can be re-forged.
  - Outside a fight heal and ward work at once; other effects are spent and sent to the master as an action.
  - Saves: everything is sanitised and re-registered on load and level-up.
- Anatomy on portraits (`src/a1xzz_anatomy.js`): a figure option (сглаженная / обычная / рельефная). Rework after the player's note
  that the first version looked unnatural and misplaced: the forms are no longer drawn on top but are lighting inside the cloth
  shader, placed relative to the belt line (y 92): women a bust on the chest and a waist taper at the belt, men chest muscles and a
  sternum, an Adam's apple and neck tendons on a bare neck, biceps and forearms on bare arms (smith, sleeveless bandit vest).
  Material damps it (plate least visible). Clothed and non-explicit; adults only as before. `describe` mentions the figure.
- Tests: `tests/v063.test.cjs` (105: clothes, outfit cards, rescue log, OUTFIT tag, anatomy rows and markers, companions, magic) and `tests/v063.browser.mjs`
  (31: wardrobe, invite → join → sheet/strip → dismiss, workshop tabs, techniques and signature in a fight, own spells in the spell
  menu, reload), both in `tools/run_all.sh`. v057 test: special clothes need the item.
- Fixes found by the full run: the item card of the new outfits read «Слот: undefined» (no label for the clothes slot; v055 browser);
  `v062c.browser` pinned the version in the credits to v0.6.2.
- Older bug found by a flaky v053 run: the 0 HP rescues inside `E.damage` (Упрямство одиночки, Непоколебимая стойкость, bard/cleric/
  druid/… features in `CL.onDrop`, the end of wild shape) pushed plain strings into the combat log; the screen reads `entry.s`, so the
  player never saw why they stayed up. `src/a3zzz_dmglog.js` turns them into proper entries; the renderer also accepts old strings.
  v053 now searches the whole fight log instead of the last 4 lines.
- Final full run (`tools/run_all.sh`, 41 suites): 40 green on the first pass; `v063.browser` failed once by chance (the companion killed
  the only bandit before the hero's turn, so the fight was over and no strip showed): now three bandits and a fixed seed; 3/3 green.
- APK: `release/Khroniki-Legend-v0.6.3.apk`, 3,779,750 bytes, sha256 a481fa8777935dc7f64a30a6764cbdf554d96caf6d7ed8a8cb9117bf9b140ee9,
  versionCode 22 / 0.6.3, signed v2+v3 with the same local key as v0.6.2.2 (cert SHA-256 15a06721…f1d9), installs over it.
- Not verified: a real device, the new tags with a real model (mock only).

## v0.6.2.2 — pixel-art portraits and editor (versionCode 21)
- Portraits are now pixel art after the player's reference: an 80×104 buffer (`G.AP.paint`) on a pure black void, 7-step desaturated
  ramps (cool shadows, warm lights), ordered Bayer dither, a symmetric face. The image is an indexed PNG made in JS (`G.PX.png`: own
  fixed-Huffman deflate + LZ77, CRC, Adler) inside the same `<svg class="portrait">` with `image-rendering:pixelated`; LRU cache of 260.
  The portrait no longer follows the accent theme (black void like the reference).
- Hair: radial strands from the part, clumps with a lit edge and a dark seam, a pointed fringe over the eyes, wispy outline, jagged lock
  tips, flyaways; braid, bun, tail, undercut, stubble cap. Face: eyes/brows/nose/mouth per shape, age lines, freckles, marks, paint,
  facial hair, tusks; horns, elf ears, dragonborn head (swept horns, jaw frills, scale lattice, scutes, slit eyes); hood, circlet,
  kerchief, headband; choker with a cross, chain with a medallion; earrings, nose ring, eye patch, glasses.
- Outfits: knit tunic with rust sleeve straps, chains and a belt (like the reference), robe, leather, chain with a tabard, plate with
  pauldrons; the creation preview wears the class's starting armour. All 18 NPC kinds have their own pixel outfit and headgear (guard
  helmet, inquisitor hat, hoods, beret, crown, pearls, smith cap, straw hat, bandit kerchief, headscarf); ghosts are pale; children
  get a pixel silhouette. `data-px` lists the drawn features (tests read it).
- Editor: pixel UI (font Pixelify Sans, SIL OFL 1.1, embedded as `DQPixel`, Cyrillic + Latin subsets, `fonts/OFL-PixelifySans.txt`),
  square buttons and swatches, sticky framed preview «Как тебя увидят», group tabs, ready looks as portrait buttons, zoom overlay
  («крупно», tap the preview or the portrait on the sheet).
- Pixel font fixes: upstream Pixelify Sans 1.000 has К (U+041A) and Ќ (U+040C) swapped (the editor showed «Ќак», «Ќожа») and no
  glyphs for О, П, І (they fell back to another font). `tools/make_pixel_font.py` builds both woff2 subsets from the upstream variable
  TTF at weight 400 with К/Ќ swapped back and О/П/І mapped to the identical Latin O, Greek Π, Latin I; family renamed DQPixel.
  `tests/v062.browser.mjs` checks every Russian letter is drawn by the pixel font and that К has no accent (fails on the old files).
- The sticky preview sits flush with the top of the scroll box (the box padding left a strip where scrolled buttons showed).
- Default hair per gender (`G.AP.DEF_HAIR`): an untouched man's hair is short and messy (the shared shoulder-length default with a
  fringe read as a woman in pixel art); picking a gender in the editor swaps only untouched hair (`G.AP.swapHair`, undo works).
- `tests/previews.mjs`: the mock fight uses real dice and a fallen hero ended the story, failing the later steps (OOC, scene bar);
  the hero is now kept standing during that fight (balance stays with smoke_v061).
- Tests: `tests/v062e.test.cjs` (92 checks) added to `tools/run_all.sh`; v062.browser 61; v057, v060, v061, v0612b, v061.browser, v062.browser read the
  new markers instead of vector shapes.

## v0.6.2.1 — the plague is one of seven equal «Хроники» lines (no plot spine)
- `ql_plague` «Пепельный мор» joins the six lines in `G.QL.LINES` (not first). Its 5 stages are the old act milestones
  (`stage.ms`), its endings are the old act endings fire/broken/cure/silence/vessel (each with a small reward), giver Лазарь.
  `[MILESTONE <id>]` still moves it (needFlags and the mock unchanged); a milestone reached off the line takes the line quietly
  (`G.QL.take`); `[QUEST step=ql_plague]` keeps only the note.
- Plague endings no longer end the game: `[END ending=fire|…]` or `[QUEST done=ql_plague end=…]` (both only after m5_cathedral) close the
  line, pay its reward and set `flags.plague_end`; the game goes on. Only `fallen` and the sandbox endings end the story.
- The plague clock ticks (engine tick, long rest) only while the line is active; when it runs out Velgrad falls (`flags.city_fallen`),
  the line fails, the game goes on. Taking the line restarts the tick count.
- The master's context has no «СЮЖЕТНЫЙ ХРЕБЕТ» / «ФОНОВАЯ ЛИНИЯ МОРА» any more: the plague line (milestone, hint, passed milestones,
  clock, endings) is one entry of the «Хроники» block, which says no line is the main one. Prompts (full and lite) speak of seven equal
  legends; subtitle «Семь легенд Вельмарки», a new pitch naming all seven, realm-wide rumours, title screen, creation text, ambition hint.
- Starts: 14 (7 line starts, one per line: gate → plague, solvych, krivoborye, zlotograd, zavodye, kurya, audience; and 7 other starts).
  Creation shows two groups («Легенды «Хроник»», «Другие начала») with a line chip; no «(классика)». Scenario notes no longer say the
  plague is the main threat. The engine default stays the gate.
- Journal tab «Мор» → «Хроники»: all seven lines side by side (taken with stages, the plague card with its clock; finished with the
  outcome; not taken with the teaser).
- Old saves (`st.qlv` missing): a plague ending reopens the game with the line done; plague progress binds the line at its stage; a save that
  never touched the plague gets nothing.
- Quest items: the delivery-word guess never links an item to a «Хроники» line (only by name or `quest=`).
- Bosses: a boss named in a stage of an active line (up to its current stage) can be fought (`G.QL.bossOk`); before, every boss was
  locked behind the plague milestones, so the Zlotograd prince could not be fought. The plague bosses keep their old gate.
- The mock master no longer pushes plague milestones when the plague line is not taken.
- `tests/v057.browser.mjs` was flaky (a random road encounter, ≈16%, started a fight and blocked the typed-travel check): road encounters
  are off in that test.
- Version 0.6.2.1 (versionCode 20), APK `release/Khroniki-Legend-v0.6.2.1.apk`.
- Tests: `tests/v062d.test.cjs` (95), `tests/v062d.browser.mjs` (15); playthrough counts plague line endings; v062 browser expects 14 cards.

## v0.6.2 — renamed «Хроники Легенд»; «Хроники» quest lines
- **Title:** the game is now «Хроники Легенд» (was «Мор и Ладан»): title screen, `<title>`, credits, `G.W.title`, the master's and the
  scene writers' prompts, Android `app_name`, OpenRouter `X-Title`, APK file `release/Khroniki-Legend-v<версия>.apk`. Package id
  `ua.lavrik.darkquest` and save keys unchanged: installs over the old app and keeps saves.
- **Quest lines (`a5zzz_qlines.js`, `a6zzzzzz_qlctx.js`):** six authored side quests, none about the plague, each with a giver, 4 stages,
  3 endings and a reward: «Песня девятого горизонта» (Сольвыч), «Тот, что уносит собак» (Кривоборье), «Казна Злотограда» (руины),
  «Дань Водяному» (Заводье), «Чёрный обоз» (Курья Слобода → Медянка), «Чернила для короля» (Аурель). New adult NPCs (Радим, Всемил,
  мэтр Лукиан, барон Ростислав Сторож) and monsters (salt_husk, salt_maiden, volkolak, gold_guard, gold_prince, vodyanoy).
  - The master sees the lines that can be offered in the current place, rumours of two others, and for each active line the current
    stage, a master-only hint, the endings and the tags. `[QUEST add=<id>]` (or the line title under any id) binds the line: the engine
    writes the journal description and giver and reveals the place on the map. `[QUEST step=<id>]` / `[QUEST upd=<id> stage=N]` move it
    on (never backwards; the last stage ends only with done). `[QUEST done=<id> end=<исход>]` pays the line reward (base + the ending's
    overrides: gold, XP with level-ups, items, a +1 magic item, a trinket) once and sets `flags.<id>_<исход>`; an unknown ending is
    guessed from the note, else the first. `fail` sets `<id>_failed`.
  - Journal: «✠ Хроники» badge, done stages ✔, the current stage ➤ (with its place), the rest hidden; «Слухи о работе» lists lines
    of places already visited.
  - Tests: `tests/v062c.test.cjs` (125 checks), `tests/v062c.browser.mjs` (16 checks, 360 px), both in `tools/run_all.sh`.

## v0.6.2 — occult engraving art style (versionCode 19)
Whole game restyled after the player's reference art (dark occult posters: void black, one saturated ink, bone, etched texture,
hooded silhouettes, black sun, moon, skulls). No external images: everything stays procedural and offline.
- **Press (`b0_art.js`, rewritten):** pictures are composed in grey values (red channel = value, green/red = ink choice) and printed by
  `G.ART.print` in three inks (void, accent, bone/stone) through a wavy line screen with stipple. Old `ink(a)` silhouettes still work.
  New helpers: flow-field skies (`flow`: turbulent storm or vortex), `sun` (black disk, stippled corona in spiral arms), `moon`, `stars`,
  `skull`/`skulls` (depth-sorted pile), `hooded` (wind-blown cloak, void face, rim light, raised sleeve, staff/spear, censer on a hook),
  `obelisk`, `stairs`, `smoke` (incense strands). Each place kind has an ink and a sky (`G.ART.pal`): gate/village storm in blood,
  slums black sun in blood, cathedral black sun + obelisks + stairs in amethyst, swamp/monastery moon in amethyst, barrow moon in ash,
  sewer/crypt vaults. Monastery redrawn with domes and a bell tower.
- **Title:** a censer-bearer with a staff on a hill of skulls under a black sun; incense smoke climbs into the whirling sky. Canvas keeps
  the screen aspect (no stretching on tablets).
- **Enemies:** black silhouettes before an inked halo; hurt enemies get slashes (was a red wash).
- **Portraits (`a1xz_portrait.js`):** void background, whirling arcs, stippled corona around a black sun behind the head; the figure goes
  through an SVG print filter (luminance → void/accent/bone table mixed with 36% of the desaturated original, plus streaked grain);
  double engraved frame. Deterministic per hero. `opts.plain` keeps the old look. `G.AP.ink()` is core-safe (node tests).
- **Scenario cards:** each start card shows a printed vignette of its place (`G.ART.blit`, cached per kind/seed/size).
- **Map:** engraved on void (bone ink, hatched lake, double-line river, inked province haze, accent for danger roads, towns and the hero).
- **Dice:** palette-coloured d20 with hatched faces and a stippled corona.
- **UI theme (`template.html`):** tokens `--bg/--panel/--line/--bone/--ash/--acc/--acc-hi/--acc-d/--acc2`; film grain and vignette
  overlays; square double-ruled buttons/cards; old brown/gold colours in UI scripts remapped (greens → sage, blues → amethyst,
  browns → violet-grey, gold → bone). Old variable names (`--gold`, `--paper`, …) alias the new tokens.
- **Palette setting:** «Палитра: кровь / аметист» in Settings (`dq_theme`), applied on boot (`html[data-theme]`), redraws the title,
  header portrait and enemy prints at once; unknown stored values fall back to blood.
- **Launcher icon:** rendered by the game's own engine (`tools/render_icon.cjs` → `android/icon-art-*.png`); `gen-icon.py` uses those
  files (legacy, round and adaptive icons) and keeps the old d20 as fallback. Status/navigation bars and window background #060508.
- **Master's text cut off (player report on 0.6.1.2) — causes and fixes:**
  1. `G.P.stripOptions` took closing dialogue for a choice menu: lines starting with «— » counted as list items, and «Пусть/Почти/Хоть/
     Прочь/Ночь…» as infinitives, so a reply ending with two such lines lost them after streaming (the stream showed them, the final text
     did not); «а.» at a word end («она.») was read as a list letter. Now dash lines count as menu entries only when they read like short
     actions (no attribution, no !?…, no quotes, one clause), letters need «)», and non-infinitives are excluded.
  2. Parser: an unclosed tag (`[NPC name=Грета` without «]») swallowed the rest of the reply; it now takes only its own line.
     An opening `[NOTES]` with no `[/NOTES]` swallowed the story after it; its body now ends at the first blank line after which the text
     speaks to the hero again (`G.P.notesTail`); list-style notes stay hidden.
  3. Output budgets: backup master was capped at 1400 tokens (a turn with both roll branches, tags and a SUMMARY needs more) → 3000, with a
     1400 fallback if the server refuses; DM turns 1800 → 4096 (`G.DM.MAX_TOKENS`; own-key «thinking» models spent the old budget on hidden
     reasoning); OOC 500 → 1200; explicit scenes 1800 → 3000; context-length errors retry with 1500.
  4. A reply cut by the limit was accepted as whole (Gemini `MAX_TOKENS`, OpenAI `finish_reason: length`, a stream closed without its end
     marker). The bridge now passes the finish reason to JS (`done` event data; browser fetch too), and `G.LLM.complete` asks the same
     master to go on from the cut (up to 2 times, engine note `G.LLM.CONT_NOTE`), gluing the parts (`G.LLM.glue`: repeated tail, repeated
     unfinished word, leading «…»). An empty reply with `length` (budget spent on reasoning) is retried with a doubled limit, not softened.
     A connection lost after ≥300 characters is continued instead of failing. If continuing fails, `G.LLM.tidyCut` trims back to the last
     whole sentence and drops half a tag. Explicit scenes cut by the limit are trimmed the same way.
  - No embedded Gemini key in an APK built without `GEMINI_API_KEY` → every turn goes to the backup master: weaker model, and before this
    fix the 1400-token cap. The key decides which master answers; the cuts themselves were code.
  - `tests/v062b.test.cjs` (52 checks) added to `tools/run_all.sh`.
- **Tests:** `tests/v062.browser.mjs` (59 checks: inks per place, contrast, timing, enemies, portraits, map, dice, palette switch and
  persistence, scenario art, cached redraw); added to `tools/run_all.sh`.

## v0.6.1.2 — review fixes, quest descriptions, starting scenarios, portrait editor, new backgrounds (versionCode 18)
Review / fixes:
- «Проверить связь» on the built-in master: a one-word reply was treated as a refusal, so one test cost up to 7 requests and could print the erotic fade text. Now a probe (`opts.probe`): one request, no soften/fade.
- Ad-hoc rescue partner tag was a mangled string literal (`[INTIMATE name=…` never parsed); leftover suggestion buttons in the rescue path removed. Partner matching by word-start stems (3-letter substrings matched «ага» in «предлагаю» → two partners → nothing).
- Storage full: failed writes are remembered (`G.memNewer`) so reads return the newest copy; `G.DM.save` retries a compact copy (log 60, journal 200, history 30) and tells the player once. Corrupted saves: `G.DM.sanitize` repairs containers/numbers/scene/combat; the title and the saves menu show «повреждённое сохранение» instead of crashing; delete with confirm; overwrite confirm; «Новая игра» warns before replacing the autosave.
- AI settings: the API address is fixed for named presets (only «custom» takes a URL); BAD_URL / BAD_MODEL explained in Russian; temperature clamped; the free-tier reset time follows Pacific DST. Android: a stored key of a named preset is sent only to that preset's pinned https host (BAD_URL otherwise); NPE on a JSON reply without `message` fixed.
- UI: Enter sends (Shift+Enter = new line), text typed offline is kept, retry/regenerate guarded; feminine and multiclass class names on the sheet and save slots.
- A milestone reached on turn 0 was stored as 0 and read as «not reached» (now ≥ 1).
New content:
- Quest descriptions: `[QUEST add=id title= desc= giver=]`, `[QUEST upd=id note=]` (last 6 notes), `[QUEST done|fail=id note=]` (outcome). Each quest stores where/when it was given. No desc → the engine takes the best sentences of that turn's text (`G.QD.fromProse`, marked «из рассказа»); old saves get theirs from the log on load. Journal → «Задания»: cards with description, giver, place, day, notes, carried quest items, outcome; finished quests fold away. The cap now counts active quests (15); finished ones no longer block new quests (old hard cap of 25 in all), the oldest finished are pruned past 40. The master sees each active quest's short description and last note.
- Starting scenarios (`src/a8y_start.js`, last creation step «Имя и начало»): Ворота Скорби (classic, default), Кожевня Лазаря (inside the city, m1_gate done), Пустая могила (Ольховка), Подпиленная цепь (Бродище), Чужой груз (Беловодье), Долг атаману (Пограничье), Письмо с пепельной печатью (Аурель, quest letter in the bag), Сорок сестёр (монастырь Святой Ирмы); random start. Each sets region/place/map, its own opening with a place-neutral background line, a first quest with a description, notes for the master, met NPCs.
- Backgrounds +5 (12 now): Речной контрабандист, Опальный дворянин, Лесной охотник, Бывший осведомитель Инквизиции, Чумной сирота — skills, gear (6 new items with descriptions), feminine names, opening lines; the background feature now reaches the master's state.
- Portraits: brows, nose, lips, expression, facial hair apart from the face shape (old `face: beard` saves draw the same), paint (kohl, lips, war paint, ash mark), headwear (hood, circlet, kerchief, headband), up to 3 small items (earring(s), nose ring, amulet, chain, eye patch), new hair/eye/skin colours incl. heterochromia, tone sliders, new marks (pox, mole, lip scar); curls redrawn, rim light, incense smoke in the background. NPC portraits get brows/nose/lips/mood/earrings from a separate seed (old faces keep their shape) and from words in their description.
- Editor: sticky preview with undo / random / reset and section jumps (Основа, Лицо, Волосы, Приметы, Цвет), 7 ready-made looks, dice per section, colour swatches, keeps the scroll position, no gender preselected in creation.
- Tests: v0612 34, v0612b 209 (new), qa_xss extended to quest desc/giver/notes; `tools/run_all.sh` (portable, `npm test`, `npm run test:quick`).
- Not verified: a real device and real provider keys; the new tags with a real model (mock only).

## Roadmap after v0.6.0
- v0.6.1 — DONE (see above; remaining: allies for Help, flanking/terrain, choosable uncanny dodge / cutting words, delayed quivering palm). Original plan: full text combat: zones вплотную / близко / далеко, movement and reach, opportunity attacks, ranged in melee disadvantage, cover, grapple/shove, ready/help/disengage/dash, reactions by choice (shield, counterspell, cutting words, uncanny dodge), concentration checks, delayed effects (quivering palm), conditions with full SRD effects, enemy tactics by zone, combat log in zones at 360px.
- v0.6.2 — all SRD spells and monsters: the rest of the SRD spell list with mechanics or explicit narrative handling, upcasting rules everywhere, ritual casting flow, summons/familiars as allies, the SRD bestiary (renamed where needed) with CR budgets for a solo hero, legendary/lair actions, wild shape from the bestiary.
- v0.6.3 — items, rests, downtime, the remaining rules: SRD magic items with attunement, tools and tool checks, encumbrance option, exhaustion levels, travel pace, food/water, downtime activities (crafting, training, research, carousing), inspiration, languages, feats list from SRD, full spell-swap rules for known casters, multiclass edge cases.
