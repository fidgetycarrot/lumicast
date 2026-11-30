# Verification — October 11, 2026

## Sources inspected

- [Lumiverse](https://github.com/prolix-oc/Lumiverse/tree/b1a68d9e32e2a2480a0d5ae71422566845f2657b), version 1.2.5, commit `b1a68d9e32e2a2480a0d5ae71422566845f2657b`.
- [Lumi Studio](https://github.com/fidgetycarrot/lumidraw-studio/tree/1a74a99d356f49d9992cd24bb3ff3389709cc45a), version 1.8.1, commit `1a74a99d356f49d9992cd24bb3ff3389709cc45a`: manifest and frontend/backend conventions only.
- Accessible local Set Points 0.1.11 source: user/session-scoped messaging, saved connections and drawer conventions only.
- SDK `lumiverse-spindle-types` 0.6.40, matching Lumiverse's pinned dependency.
- [Official Anima model guidance](https://huggingface.co/circlestone-labs/Anima/blob/main/README.md), [Danbooru API](https://danbooru.donmai.us/wiki_pages/help:api), [Gelbooru API](https://gelbooru.com/index.php?page=wiki&s=view&id=18780).

Verified real calls: `ui.registerDrawerTab`, `dom.addStyle`, `sendToBackend`, `onBackendMessage`, `onFrontendMessage`, `sendToFrontend` with `frontendSessionId`, `connections.list/get(userId)`, `generate.raw({type:'raw',connection_id,provider,model,userId,messages,parameters,signal})`, `cors(url,init)`, `permissions.has`, `userStorage.getJson/setJson` with authenticated user scope.

The host implementation confirms generation requires explicit `userId` for operator-scoped installs. The local installer reads `<DATA_DIR>/extensions/<identifier>/spindle.json` or its nested `repo` layout and registers it through Import Local.

## Completed checks

- TypeScript strict typecheck against the pinned SDK: passed.
- 46 automated tests, 283 assertions: passed. Nine challenging description fixtures plus malformed JSON, fabricated evidence, unsupported model names, nonexistent/deprecated tags, alias/cache behavior, Gelbooru failure, edited tags, RPC expiry, cancellation, per-user secret isolation and failure preservation.
- Production frontend/backend bundle build: passed.
- Current Lumiverse `detectDangerousBackendCapabilities` scanner, extracted unchanged from the pinned source: backend accepted with zero declared capabilities.
- Manifest entry existence and package structure checks: passed.
- Real public Danbooru requests rerun for v0.1.2: exact `blue_eyes`, wiki definition, active `gray_hair → grey_hair` alias, `heterochromia` prefix search and nonexistent-tag rejection passed. Additional exact metadata checks verified `hoodie`, `leggings`, `black_hair` and `bored`.
- Bun's default HTTP client was challenged by Danbooru; an honest `LumiCast/0.1.2 (tag metadata client)` header succeeded and is used in production CORS requests.
- Real Gelbooru request without credentials: HTTP 401. The extension's authenticated response parsing and fallback path were tested with controlled fixtures.
- Browser-rendered standalone frontend preview: paste → Translate → editable tag, source wording and prompt fields visibly populated. This used a clearly labeled fixture response, not a live provider. Preview screenshot supplied separately.

## Not completed

- Installation and generation inside an authenticated live Lumiverse session. The local server responded with authentication required; no existing extension installation was changed.
- Real paid provider generation: no provider key/authorized authenticated connection was supplied to this development run. Automated engine/UI tests use controlled model responses, so they validate handling rather than a model's linguistic accuracy.
- Authenticated Gelbooru access with a real account key.
- Actual Anima image rendering, fidelity benchmarking or model-specific tag performance. Dictionary count/existence does not establish image quality.
- Older Lumiverse versions. The minimum is conservatively set to the inspected current version.

The package is ready to install locally and includes live provider smoke instructions for these remaining checks. The initial local package was prepared before GitHub publication. Publication adds a new standalone repository; existing repositories/extensions were not modified. No PR is needed for an initial standalone repository.

## v0.1.1 correction

v0.1.0 omitted `provider` and `model` from raw-generation input. Although `connection_id` resolves the connection credentials, the inspected host `prepareRawCall` uses `input.model` for the provider request instead of inheriting `connection.model`. This left the model name blank. SDK 0.6.40 also omits these runtime fields from its request interface, despite showing them in its raw-generation examples.

v0.1.1 explicitly passes the saved provider and model on both calls. A direct DeepSeek regression requires `deepseek` / `deepseek-v4-pro`, the connection ID and authenticated user ID for extraction and review; the test would reject the old request. Errors now expose a fixed category and validated HTTP status with the generation step, while suppressing upstream text. A real paid DeepSeek request remains untested by this development run.

## v0.1.2 correction

The v0.1.1 engine assembled every extracted quote into the prompt, even when tags already covered it. This preserved grounding but also repeated attributes and narrator personality. v0.1.2 adds proposed compact visual clauses to extraction and independently reviews them in the existing second generation call. Reviewed coverage can suppress prose only for facts assigned to a retained tag. Every literal quote remains in a separate evidence DTO and the expandable source panel. Unapproved paraphrases use literal source wording with a notice; no extra paid call or retry is added.

New controlled regressions cover chatty narration with repeated frame descriptors, cup measurement, approximate hair length, clip/loose strands, soft adult facial features, oversized sleeves and visibly wet clothing without inferred causes; unapproved/invented paraphrases; invalid coverage IDs; restoring prose after conflict removal; bare cup measurements incorrectly proposed as visual size tags; and UI source-quote retention outside the assembled prompt. These validate the engine's handling of supplied model responses. They do not demonstrate a live model's accuracy on the user's original description.

Typecheck, all 37 tests (213 assertions), production build, current host backend scanner and package layout checks passed. Real paid generation with the revised prompts remains untested by this development run. The user's original character name and explicit story excerpt are not included in the public fixtures; the new fixture is synthetic.

## v0.1.3 correction

The v0.1.2 parser threw `Invalid uncertainty evidence.` for any note with a category other than the two literal allowed values, a non-array quote, or an evidence array outside a one-to-four length. The user's reported message establishes a failure in that guard; the original provider response was not available, so its exact offending field is not known. Controlled reproductions cover each shape rather than assuming one cause.

v0.1.3 requests existing trait IDs for genuine issues and uses an empty issues list in the schema example, avoiding the previous placeholder value `ambiguity or contradiction`. It normalizes single quotes/issue objects and kind casing while still grounding evidence. Malformed notes withhold affected tag and compact-detail approvals; unlocatable failures withhold all review approvals and retain exact extracted details. Missing-attribute annotations are ignored. No paid retry, extra generation call, or unsafe acceptance of unverified tags was added.

Strict typecheck, 46 tests (283 assertions), production build, host backend scanner and package layout checks passed. Regression coverage includes direct DeepSeek adapter/UI handling of a quote returned as a string, trait-ID references, all previous fatal uncertainty shapes, fabricated anchors, missing-attribute filtering, real contradictions involving visible absence, localized/global fallback, and preserving source details when approvals are withheld. These use controlled responses and do not establish the revised prompts' live DeepSeek accuracy.

Public tag verification was not repeated for v0.1.3; the dictionary logic is unchanged from the preceding release and its controlled tests pass. The live metadata checks listed above refer to the v0.1.2 run.

## v0.2.0 redesign

The first live runs on a narrator-voiced, mid-scene description produced one tag per fact at most, a "caption" made of disconnected source fragments, a cup letter that Anima cannot use, and scene details (pose, wet clothing) mixed into what was meant to be a reusable character prompt. An earlier run returned only literal source quotes and no tags; the response was not captured, but that output matches the old path where an untraceable uncertainty note withheld every approval.

v0.2.0 changes the contract rather than patching it: traits carry a group and up to four candidate tags; the default scope keeps subject, body, hair and face only; the review call may remove verified tags but not add them, and writes the caption; a single stated cup size maps to one tag through `CUP_TAGS`; ungrounded traits, malformed tags and unusable review output degrade with a notice instead of voiding the run. The dictionary now looks up the tag before the alias table, so a live tag costs two requests instead of three. The v0.1.x guarantees that every source quote reached the prompt, and that prose was either reviewer-approved or literal, no longer hold; the README section "What verification means" states what remains.

Strict typecheck, 53 tests (345 assertions) and the production build passed. Coverage added: the three scopes on one narrated scene, out-of-scope traits never reaching the review call, tag ordering, quote/dash drift, per-trait skipping, drop-only review, unusable review output, caption number guard, cup parsing (including "a cup of coffee" and "I cup her face") and conversion, tag cap and wiki trimming, localized uncertainty, and the tag-first lookup.

Not done in this development run: no generation call was made with the new prompts on any provider, and Danbooru was not reachable from the build environment, so neither the prompts' behaviour on DeepSeek nor the example tags named in the extraction prompt were checked live. Tags the model proposes are verified at run time by the extension itself. The host backend scanner was not re-run. Treat the first translations in Lumiverse as the real test.

## v0.2.1: one run, every scope

In v0.2.0 the scope was applied before review, so each **Include** choice needed its own two generation calls, and three runs on the same description returned different tag sets (a build tag present in one view and absent in the next). v0.2.1 extracts, verifies and reviews everything once and returns a view per scope; the panel switches between them locally. The review call writes the caption in three pieces (character, outfit, scene) that the views join. Because the reviewer now sees outfit and scene traits, keeping them out of the character piece rests on its instructions rather than on filtered input.

Strict typecheck, 54 tests (359 assertions) and the production build passed, including: all three views from two calls, identical shared tags across views, per-piece caption fallback, an empty view instead of a failed run, and switching in the panel after an edit without a further generation call. As before, no live provider or Danbooru call was made from the build environment.

## v0.2.2: type tags

A live run on a male android described with a deliberately feminine figure returned `1boy` and `android` with accurate body tags, but not `otoko_no_ko`, because no single passage says it and extraction was told to tag only what the text says outright. It also tagged underwear the text said had been ripped away, and `barefoot` beside `thighhighs`. v0.2.2 asks extraction for a type tag when the text states its component facts, tells it to give removed clothing no trait and to use `no_shoes` for stockings without shoes, and tells review to keep type tags on that basis and drop tags for clothing no longer worn.

These are prompt changes; the engine is unchanged. Typecheck, 55 tests and the build passed, but those use controlled responses and cannot show that a live model now finds the tag. A synthetic fixture with `required` tags was added so `scripts/provider-smoke.ts` fails if a live model misses `android` or `otoko_no_ko`. That script was not run here.

## v0.2.3: Character type

Some facts that decide how a character should look are never written in a description (the android run's source text does not contain a word for the character's presentation). v0.2.3 adds an optional Character type field, at most 300 characters, sent to extraction as `stated` and grounded together with the description so the model can quote it as evidence. It is not sent to the review call and is not persisted.

Typecheck, 56 tests and the build passed with controlled responses. How a live model maps a stated type to tags, and which of those tags exist on Danbooru, was not tested here.

## v0.2.4: canonical spelling for the feminine-male type tag

A live run in Lumiverse showed the tag source line `trap · Danbooru · alias: otoko_no_ko`: the model proposed `otoko_no_ko`, and Danbooru's alias table resolved it to `trap`. Danbooru's live tag is therefore `trap`, the reverse of what the v0.2.2 notes and prompts assumed. The alias handling produced the right tag regardless. v0.2.4 names `trap` in the prompts, the README and the fixtures, and the provider smoke fixture now requires `trap`, which a live lookup can return, where it previously required a name that only ever appears as an alias. Typecheck, 56 tests and the build passed.

## v0.3.0: refinement, notes, weights, copy buttons

Adds `Translator.refine` (one generation call; removals and weights limited to current tags; additions verified against the dictionary; nothing applied without the user's selection), a `notes` setting sent to extraction and refinement and grounded as quotable evidence, weighted tags `(tag:1.4)` through parsing, verification and assembly, and copy buttons for the tags and the detail. During translation a model-supplied weight is kept only when that number appears in the user's notes.

The Anima guidance in the refinement prompt paraphrases the model card read on October 11, 2026 (training on tags and captions, Gelbooru preference, tag dropout, weights needing higher values than SDXL). The repair heuristics in that prompt (look for a competing tag, then weight, then restate in the caption) are the author's reasoning and have not been measured against Anima output.

Strict typecheck, 61 tests (422 assertions) and the production build passed, including a panel test from translation through suggestion, selection and rebuild. All use controlled responses: no refinement was run against a live provider, and no image was generated.

## v0.4.0: Lumi Studio character sheet

Lumi Studio 1.8.1 (`fidgetycarrot/lumidraw-studio`, commit `1a74a99`) was read to see what a saved character must look like. Its character editor has separate Count tag, Stable subject phrase, Always include, Permanent appearance tags and Default outfit tags fields; `coreTags` splits those values on commas, semicolons and newlines but not on full stops; and `coreIdentityFor` builds each character's introduction from the prompt name, the subject phrase and scene position, and refuses to generate when a saved identity collides with banned tags. LumiCast's sentence captions would therefore be cut at their commas into fragments spanning sentence boundaries. Only that identity path was traced in the compiled bundle; how every fragment is rendered in the final prompt was not.

v0.4.0 adds a `sheet` to each translation with those five fields, built from the verified tags by group plus short phrases the review call writes for what no tag covers. Typecheck, 63 tests (433 assertions) and the build passed. Nothing was pasted into or generated through Lumi Studio in this run, and Lumi Studio itself was not modified.

## v0.4.1: gaps

A sheet for one character carried a lip phrase with no colours, because the source said only "gradient lips"; an earlier character had no eye colour at all. Both leave the image model to guess, which defeats a saved identity. v0.4.1 adds an advisory `gaps` list: four fixed anchors checked in code (count, hair colour, hair length, eye colour) and up to four vague traits named by the review call. Gaps never alter tags, captions or the sheet; a test asserts the output is identical with and without them. The roadmap's rule that missing information is not uncertainty still holds for `issues`.

The colour and length word lists are finite, so an unusual colour word stated only in prose could be reported as not stated. Typecheck, 64 tests (442 assertions) and the build passed, with controlled responses only.

## v0.4.2: count tag for humanoids

A live run tagged a male android `1other`, and the user reports that Anima draws humanoids less reliably with that tag. The extraction prompt now ties the count tag to stated gender and pronouns and reserves `1other` for characters with neither, or for non-humanoid creatures. The tag is not overridden in code, since pronouns in a description can belong to someone else; a remaining `1other` is listed under "Worth pinning down". Typecheck, 65 tests and the build passed with controlled responses.

## v0.4.3: Gelbooru status, duplicate notice, tighter sheet

A live run with saved Gelbooru credentials showed "Gelbooru lookup failed" twice. The duplicate was a bug: the selected view's notice array is shared with the top-level result, so service notices were appended to it twice. The failure itself is the first real evidence about authenticated Gelbooru access, which earlier notes list as never exercised; its cause is unknown because the notice discarded the HTTP status. v0.4.3 reports the status and what it usually means. No Gelbooru request was made from the build environment, so the cause is still undiagnosed.

The same run produced nineteen appearance entries, several restating a tag. Sheet phrases are now dropped when they are a kept tag plus at most one extra word, the cap is six, and the prompts name that pattern. Extraction is also told that flushing, blushing and anything dried on the skin belong to the scene, and review that a tag must match in meaning and not only in wording. Typecheck, 65 tests and the build passed with controlled responses.

## v0.4.4: Gelbooru connection test

Adds `testGelbooru` and a settings button for it, because the cause of the user's failing Gelbooru lookups could not be told from a notice. It distinguishes rejected credentials (401), a refusal before authentication (403), rate limiting, other statuses, an empty or non-JSON 200, a JSON reply without the requested tag, a timeout, and a request that never left the Lumiverse server. Saving and testing now accept Gelbooru's combined `&api_key=…&user_id=…` line in either box, a likely cause of a rejected key.

Typecheck, 68 tests (509 assertions) and the build passed. The tests assert that no message contains the key, the user ID or the reply body. Gelbooru's live reply to an authenticated request has still not been seen from the build environment, so the 200-with-JSON branch follows its documented shape, not an observed one.

## v0.5.0: panel reorganised

The panel had grown one feature at a time. It is now three numbered steps (Describe, Lumi Studio character sheet, Refine) with the standalone prompt, its Include menu, and the tag lookup collapsed below. Gaps carry an inline box that mirrors Known facts and a Translate again button. Notes moved into Refine and save through a notes-only action that leaves the connection and Gelbooru settings untouched. Refine now sends the sheet entries (free phrases that are not tag-shaped are left out of the request) and routes count-tag changes to the Count tag field.

Typecheck, 69 tests (522 assertions) and the build passed. The built panel was also rendered in headless Chromium at 520 px wide with a fixture translation and a fixture refinement, with no page errors; the sticky status line was checked there. That preview used canned backend replies, not Lumiverse.

## v0.5.1: unverified guesses become words

A live run reported `silver_hair` and `violet_eyes` as not live and dropped them, losing the hair and eye colour from the sheet unless the reviewer happened to write a phrase. The user noted that Anima reads plain words. Unverified proposals for subject, body, hair, face and outfit traits now enter the matching sheet field as plain words, ahead of the reviewer's phrases, skipped when a kept tag or longer phrase in that field already contains all their words, with at most eight extras per field. Scene-only guesses are still left out. The standalone tag list is unchanged: it still holds only verified tags. Notices say which way each guess went, and say "booru" since a guess is checked against Gelbooru too when it is configured. Typecheck, 70 tests and the build passed with controlled responses.

## v0.5.2: refine and the standalone prompt

The user saw no change in the standalone prompt after applying refinements. A panel test reproduced one cause: a count-tag change (`1girl` to `1boy`) was routed to the sheet's Count tag field and skipped for the standalone tag list. Changes to sheet-only phrases, which the standalone list never contains, also left it untouched without saying so. Count changes now apply to both, and the status line says whether anything reached the standalone prompt. The live run's exact suggestions were not seen, so which cause applied there is not known. Typecheck, 70 tests and the build passed.

## v0.5.3: refine keeps the character

A live refinement for "android features are weak" proposed removing `trap`, the character's defining type tag, and a replacement caption that brought in scene details (flushing, residue, missing underwear) the character-only caption had left out. Its other proposals (weight `android`, add `robot_joints` and `mechanical_parts`, weight the eye phrase) were reasonable. The sheet's Always include entries are now sent as `locked`; a removal of a locked tag is dropped in code unless the feedback contains the tag's words. The prompt also tells the model to strengthen the weak trait instead of removing the strong one, and to keep the caption's scope; the caption rule is an instruction only. Typecheck, 71 tests and the build passed with controlled responses.

## v0.5.4: answering a gap

The user typed a hair and eye colour into the gap box, chose Translate again, and saw nothing change. The run's output was not available. Two plausible causes were addressed: the anchor checks read only hair and face traits, so a stated fact the model filed under another group left the same gaps standing; and a re-run gave no sign of what it settled. The checks now also read Known facts directly, and the status line reports which gaps closed and which remain. If the button itself did not fire, this release would not fix that; the status line now makes the difference visible. Typecheck, 72 tests and the build passed.

## v0.5.5: height, anatomy, figurative "giant"

Reading a persona description before its run showed three predictable failures: the character's defining size was given only as `6'8" (203 cm)`, which the number rule discards; the text calls him "the giant" figuratively; and explicit anatomy would have been filed under body, putting it in Lumi Studio's permanent appearance tags and so in every image. Lumi Studio 1.8.1 has a separate "Conditional visible anatomy" field for this. v0.5.5 adds `heightCm` and a fixed tall conversion, an `anatomy` group that belongs to the scene scope and fills a new sheet field, and a prompt example for the figurative "giant". Typecheck, 74 tests and the build passed with controlled responses. The tag names `tall_male` and `tall_female` are checked live at run time; if one does not exist, it reaches the sheet as plain words.

## v0.6.0: built around the actual workflow

The user described their routine: translate, glance over the result, copy the standalone Anima prompt with their own quality tags into SwarmUI, generate, and refine when needed. The standalone prompt was a collapsed section at the bottom. v0.6.0 makes it step 02 with the finished prompt first, adds a saved `quality` setting prefixed by `withQuality` (unverified, as typed), moves gaps to their own card, has Refine read the prompt's tags alongside the sheet, collapses the sheet to step 04, and remembers which sections are open in browser storage (wrapped so the panel works without it). Typecheck, 76 tests (565 assertions) and the build passed; the panel was re-rendered in headless Chromium with no page errors.

## v0.7.0: handoff to Lumi Studio

The user found copying six fields between two extensions, one panel at a time, tedious. Lumiverse 1.2.5 provides `spindle.rpcPool` for cross-extension state. LumiCast now publishes `SharedSheet` (sheet fields, a name from `nameFrom`, the description's first line, a timestamp and the user ID) at `lumicast.sheet.latest` with an open read policy, after each translation, refinement and sheet edit. Lumi Studio 1.8.2 (`fidgetycarrot/lumidraw-studio`, commit `126d175`) adds Fill from LumiCast; see its release note. Lumi Studio's `frontend.js` and `backend.js` are its source (loaded directly, no build step), so the change was made there.

LumiCast: typecheck, 78 tests (576 assertions) and the build passed, including a panel test of publishing, re-publishing after edits, and the failure message. Lumi Studio: both files pass `node --check`; its backend request was exercised against a stubbed Lumiverse, and its panel in headless Chromium with a stub host. The two have not yet been run together in a live Lumiverse, which is the remaining check: that the host passes the same user ID to both extensions and that a fresh `rpcPool` read returns the published value.

## v0.7.1

After Apply selected, the status line claimed the Anima prompt was updated even when it had not been rebuilt (the tags box held unverified hand edits). It now says so and points to Verify edited tags and Rebuild. Typecheck, 79 tests and the build passed.

## v0.8.0: Refine memory, and the lock that was never sent

Each refinement used to be independent, so a long back-and-forth on a hard character could repeat declined suggestions or retry a weight the user had already found too weak. The panel now records each round (feedback, suggestions applied, suggestions left unapplied when the next round starts) and sends up to eight; the engine keeps the last six after cleaning, and the prompt says to avoid declined changes and to escalate or change approach when a problem returns. The memory lives in the open tab, resets on a new description or Start over, and is not saved.

While adding this, the backend was found not to pass `locked` to `Translator.refine`: the 0.5.3 protection for Always include tags was implemented and tested in the engine but never reached it from the panel. The integration test for 0.5.3 only checked an empty lock, so it did not catch this. The backend now passes `locked` and `history`, and a new panel-to-engine test asserts both arrive. Typecheck, 81 tests (594 assertions) and the build passed.

## v0.8.1: captions that fight the tags

A live prompt for a full-figured character paired `abs, toned` with a caption saying "a soft belly over real strength", and the caption carried undrawable impressions ("fertility goddess", "weight and presence", "a knowing curve to her mouth") and a "faint living-green undertone" likely to be drawn as green skin. The review prompt now limits captions to drawable words, forbids repeating or contradicting kept tags, and warns about tints; extraction and review both treat muscle-definition tags against a stated soft belly as a contradiction. These are prompt changes, untested against a live model. A Caption menu (tags and a short caption, or tags only) is applied in one place for display, rebuild, refinement and quality-tag changes, and is remembered in browser storage. Typecheck, 82 tests and the build passed.

## v0.8.2: replies cut off or empty

After a Lumiverse staging update, every connection the user tried (two OpenRouter, one direct DeepSeek) failed with "The model returned empty or truncated text" after a long wait, while chat and the Gelbooru test worked. The single message could not say which call failed or why. The reading of Lumiverse's staging diff found no change to raw generation that would explain it, so the cause is not established. v0.8.2 raises the per-call output limit from 6,000 to 16,000 tokens (reasoning tokens count against it), returns a reply left in the reasoning field when content is empty, reads JSON wrapped in prose, and reports the stage and the kind of failure. Typecheck, tests and the build passed; a panel-to-backend test covers each reply shape.

## v0.22.0: tabs, Refine from the cast picture, no automatic MOSS call

The user found the long page clunky and wanted to refine characters seen in a cast picture without losing the cast or spending model calls. The panel's sections keep their place in the page (so nothing about their behaviour changes) and gain a `data-tab` and a CSS order; a tab bar sets `data-show` on the root, and CSS shows only that tab's sections. `castPicture` now returns each Lumi Studio member's whole sheet with its id and hand-over time; **Refine <name>** feeds it to the existing loader, so Update in Lumi Studio works (Lumi Studio 1.27.8 accepts an update for a character it handed over in a lookup; run against a fake host, including a refused stale time). `castRebuild` rebuilds the stored staging with fresh looks and makes no model call. The anatomy field travels with the sheet for saving back but is still never sent to the cast or intro model unless the intro switch is on. Loading from Lumi Studio no longer triggers the MOSS write. Not verified live: how the tabs look inside Lumiverse's drawer. Typecheck, 127 tests and the build passed.

## v0.21.0: cast picture, Revise, femboy and long-name tweaks

Live results on the intro card (a femboy elf, NovelAI V5): the picture was good, but the name's middle was hidden by a centred figure, the camera was side-on, and the anatomy switch, though on, added nothing. Now: names of six letters or more add `off-center, character on right side`; a sheet with trap/otoko no ko drops side and behind cameras, adds `flat chest`, adds `breasts` to Undesired Content and, with the switch on, `bulge`; Revise sends the cleaned take and the feedback. `src/group.ts` stages up to four people in one model call and builds either a NovelAI base prompt plus one block per character, or plain-English paragraphs (MOSS descriptions where a sheet has one, booru terms reworded, nothing explicit). Saved looks come from `lumidraw_studio.lumicast.library` (Lumi Studio 1.27.7, run against a fake host; anatomy is never handed over); people the model adds are dropped; the cap is enforced in the panel and the backend. `castRoster` (no model call) lists the Cast lorebook and the active persona. Not verified live: NovelAI's handling of the character blocks (pasted by hand into its character boxes), and how well four people hold together. Typecheck, 127 tests and the build passed.

## v0.20.0: intro card

From the user's handoff brief (a hand-written NovelAI V5 test with one character spelled the name and placed it behind her; generic poses came out flat) and his asks: every character their own pose, place and camera, action stories allowed when the story is one, and an NSFW switch for anatomy showing through clothes. `src/intro.ts`: the `INTRO` prompt returns seven slots; code drops close-up framings, generic poses, layout tags, weights, anything after "Text:", and explicit words unless the switch is on; the name is the typed one, else a nickname sharing its start with the character's name, else the first name; Anima weights become `w::tag ::`; `Text: NAME` is last. The anatomy field is sent only with the switch on. Context (card, last six messages) and the style line (`lumidraw_studio.lumicast.style`, Lumi Studio 1.27.6, run against a fake host) are best effort. Not verified live: how a live model varies the pictures, and NovelAI's rendering beyond the user's one test. Typecheck, 124 tests and the build passed.

## v0.19.0: tag Refine for the sheet

The user now generates with NovelAI (tag-based, like Anima) through Lumi Studio and noticed that tag Refine's "new caption" never reached Lumi Studio, and that it offered nothing when no Danbooru tag fit (tan lines). The REFINE prompt now covers Anima and NovelAI, no longer receives or returns a caption, and returns up to three short phrases; code keeps phrases of 2 to 10 words, lower-cased, without underscores, brackets or commas, and not already present. The panel adds a ticked phrase to the end of the appearance field; tag changes are unchanged. Mode labels changed, and the default without a saved choice is tag mode. Tests cover the prompt input (no caption), phrase cleaning and duplicates, and applying a phrase in the panel. Typecheck, 120 tests and the build passed.

## v0.18.0: characters from a card

`cardRead` takes the active chat's card (`characters.get`), its text fields with `{{char}}` replaced by the card's name, and the enabled entries of its attached lorebooks (LumiCast's own Cast books skipped), within 60,000 characters of input, and sends them to a new `CARD` prompt on the [ooc] connection. `parseCast` (now with a limit of 20 and a `main` flag) keeps only names that appear in the card text. The panel lists them main first; card entries have no Save to Cast lorebook, since the card already informs the story model. Tests: the input sent (fields, replaced `{{char}}`, kept `{{user}}`, enabled lore only), names not in the card dropped, the order, translating one, and the error messages. Not verified on a live card. Typecheck, 120 tests and the build passed.

## v0.17.1: eyes, cyborg cables, headgear

From the user's live A/B test on a 40K cyborg Inquisitor: an unstated eye colour gave blank white eyes; "cables running from her body" gave an exposed robot torso over the armour; scalp implants under a hat dropped the hat. `MOSS_RULES` now requires an eye colour and skin tone for humans and humanoids (a plain default when unstated; the only fact it may add), leads cyborgs with their human build, anchors cables at entry points, and moves scalp implants to the temples and neck under headgear. `cleanMoss` warns when the text names no eyes. `REFINE_MOSS` lists the three failures. Typecheck, 118 tests and the build passed.

## v0.17.0: Refine for MOSS

A new `refineMoss` call (prompt `REFINE_MOSS`, sharing `MOSS_RULES` and `OUTFIT_RULES`) receives the MOSS description, the outfit items, feedback, description, known facts, notes and that mode's history, and returns a replacement description and outfit add/remove/change. Code keeps only removals and changes that name a current item, cleans new garment wording with `cleanOutfit` (a "sleeveless" corset loses the word), cleans the description with `cleanMoss` (expression and explicit phrases are now cut as phrases, not whole clauses), and proposes emptying the description when the outfit ends with a helmet on. The panel's mode switch is remembered per browser; each mode has its own rounds, and switching closes an open round as turned down. Tests cover the engine call, a helmet, the empty-input error, and the panel end to end. Not verified live. Typecheck, 117 tests and the build passed.

## v0.16.0: MOSS rules from live testing, whole-garment outfits, conversion from Lumi Studio

From the user's two notes of live MOSS A/B testing (Lumi Studio 1.15.2): the old prompt example made every feminine man look sweet; porcelain/alabaster skin went grey and undead; "around the irises" painted veins on the cheeks; "glowing" eyes became doll eyes; a saved smirk fought scene expressions; tags plus phrases in the outfit made Lumi Studio say "He wears" each item, so MOSS drew two coats; "sleeveless" on a corset spread to other people's armour; a helmeted character's face description showed through the helmet. Now one rule set (`src/moss.ts`) feeds both the review step and a new one-call rewrite for a saved sheet (`mossify`), and code enforces what it can: explicit and expression clauses cut, dead-skin words become "fair", "around the irises" becomes "inside", "glowing" removed before "eyes", empty under a worn helmet (Lumi Studio's own helmet test), lower-case start, no invented numbers. Outfit phrases replace the bare tags whose garment noun they name (with synonyms such as breeches/pants, footwear/boots, epaulettes/epaulets, vest/corset); uncovered tags stay. A character from Lumi Studio with an empty MOSS box is rewritten automatically once on arrival; explicit anatomy is never sent to that call. Not verified live: how a live model follows these rules. Typecheck, 114 tests and the build passed.

## v0.15.0: Description for MOSS

Lumi Studio 1.15.0 added `profile.mossDescription` ("face and body only, each trait once", used as "Name, <text>." by MOSS presets). The review call now also returns `moss`. Code keeps it plain (underscores removed, at most 1,500 characters), drops it when it cites a number the description never gave, cuts any comma-separated part or sentence with an explicit word (a fixed list: genitals, nipples, nude and the like) with a notice, and lower-cases a leading "A"/"An" so it reads after the name. It travels as `sheet.moss` through the shared sheet, Get from / Update in Lumi Studio and the Paige path; Lumi Studio 1.15.1 reads it. Grounded in the user's MOSS prompting guide (prose first, every fact once, no weights or booru-only terms, repeat the description verbatim). Not verified live: how well a live model writes it, and how MOSS draws from it. Typecheck, 107 tests and the build passed.
## v0.14.3: Paige progress and rate limits

The status shared with Paige now carries every name in the batch, the translator's current step, when the batch started and a heartbeat (`updatedAt`), so Paige can show progress and tell working from stuck. A RATE_LIMIT from the provider is waited out (20 s, then 60 s, counted down in the status) and tried again before the look is marked as failed; each retry gets a fresh 240 s limit. Tests cover two rate limits then success, and three in a row giving up with the reason. Typecheck, 108 tests and the build passed.

## v0.14.2: Paige's batch runs with LumiCast's own permissions

The user hit "Grant LumiCast generation and CORS proxy permissions" from Make my card in Paige. In Lumiverse's worker runtime (`src/spindle/worker-runtime.ts`), a shared RPC handler runs inside an AsyncLocalStorage scope holding only the read's effective permissions, `[]` for `requires: []`; `permissions.has` and every host call made from that async context, including the background translation started from it, carry that scope. `paige.start` now only checks and queues the job, and a loop started at setup (outside any scope, plus `AsyncLocalStorage.snapshot()` where available) runs it. Setup problems (permissions, no connection) are reported through `paige.status.error`. The test host now scopes handler calls with AsyncLocalStorage the same way; the old code fails it with the user's exact message, the new code passes. Typecheck, 106 tests and the build passed.

## v0.14.1: name clashes reported

Lumi Studio 1.13.1 never replaces an entry from Paige; a taken name comes back as `{name:'Vesper 2', clashWith:'Vesper'}`. LumiCast passes that into Paige's progress as a plain sentence. Tested against a fake host. Typecheck, tests and the build passed.

## v0.14.0: characters from Paige

Paige 0.1.0 publishes `{version:1, sessionId, userId, card, characters:[{name, aliases, kind, description}]}` at `paige.cast` with `rpcPool.sync`, then reads `lumicast.paige.start`. LumiCast registers that endpoint with `rpcPool.handle`: it refuses any requester but `paige`, reads `paige.cast`, loads that user's settings, answers at once, and translates each look in the background with its own 240-second limit, so one slow look doesn't stop the rest. Each sheet is published at `paige.sheet` and Lumi Studio's `lumidraw_studio.lumicast.add` is read to save it; progress is published at `paige.status` for Paige to show. The translator helpers (settings loading, dictionary, model caller, connection check) moved out of the panel's message handler so this job can use them; the panel's behaviour is unchanged. Tests run the job against a fake host: two looks into Lumi Studio with the user's connection, the requester check, no shared looks, no connection, and Lumi Studio missing. Not verified live. Typecheck, 106 tests and the build passed.

## v0.13.0: notes as rules, cropped pictures, outfit by default

Live reports: a note asking for both `trap` and `otoko no ko` produced only `(trap:1.4)` in translations, while Refine offered otoko no ko at once; and a character-only prompt for a bottom-heavy figure came out as a face and a butt, which `full body:1.3` from Refine did not fix. A hand-written prompt that added the outfit, footwear, `standing`, `flat chest`, `solo` and `(huge ass:0.7)` worked. Translation lost the note tag either to alias merging (otoko_no_ko is a Danbooru alias of trap) or to the review step's near-duplicate trimming; which one was not established. Now a trait whose evidence is quoted from the notes and not from the description or known facts marks its tags as the user's: kept in the requested spelling, never merged, exempt from review drops, uncertainty, conflict removal and tidy, source "Notes". Refine sets aside removal of a tag the notes name (word-bounded, underscores or spaces) unless the feedback names it, and offers a note-named addition as written. The Refine prompt now says what to do for cropped or partial pictures. The standalone prompt defaults to Character and outfit and adds `standing` outside the Everything scope when no pose tag is present; the sheet never gets it. Whether the model reliably gives a note its own trait is not verified live. Typecheck, 103 tests and the build passed.

## v0.12.0: Update in Lumi Studio

LumiCast's `toStudio` publishes `{version:1, id, kind, sentAt, userId, sheet}` at `lumicast.tweak.result` and then reads Lumi Studio's on-demand endpoint `lumidraw_studio.lumicast.apply` (Lumi Studio 1.8.7). Per Lumiverse's shared RPC pool docs, reading a `handle()` endpoint runs the owner's handler and passes the requester's extension id; Lumi Studio accepts only `lumicast`, only for its own latest send (same id, kind and send time), only for the same user, runs its usual profile checks, saves the six fields and tells its panel. Lumi Studio's side was run against a fake host (refusals and a matching save). LumiCast tests: no id (never saved) refused with a plain message, the exact payload and policy, Lumi Studio's answer and refusal shown, an older Lumi Studio named, and the button removed when a translation no longer names the character. Not verified live. Typecheck, 101 tests and the build passed.

## v0.11.2: fewer near-duplicates, no layout tags

Prompted by a live Lumi Studio sheet for "Riley" with three eyewear tags, two piercing entries and two hair-tip entries, and a picture with Riley twice side by side. The sheet itself was not available here, so the rules are general: `tidy()` drops layout and multi-character tags (a fixed list of Danbooru general tags) and a plain tag implied by a more specific kept tag (glasses/eyewear by `*_eyewear`, piercing, earrings, tattoo, horns by their `*_` forms); sheet fields allow two entries per item (eyewear, piercing, tips, earrings, tattoo, scar, freckles, horns), tags first; the review prompt asks for the one or two most telling tags per item; Refine skips layout tags with a notice. Whether long tag lists by themselves push Anima toward a sheet layout is not established; the layout tags are a known cause. Tests cover a Riley-like sheet and Refine. Typecheck, 100 tests and the build passed.

## v0.11.1: a character sent from Lumi Studio loads on its own

In live use the Get from Lumi Studio button under Describe went unnoticed: it looked like a step of LumiCast's own process, so a sent character seemed never to arrive. Lumi Studio's own log showed the hand-off working (`lumicast_send published lumidraw_studio.lumicast.tweak; read-back ok`, Lumi Studio 1.10.6). The button is gone. While the LumiCast panel is on screen it asks the backend every 3 seconds (`studioWaiting`, an in-memory pool read with no lorebook lookup), and also when the window regains focus or becomes visible. A send it hasn't handled yet loads by itself when nothing would be lost; otherwise a note at the top asks first with Load it / Not now. Work counted as "would be lost": a Refine answer not applied, typed Refine feedback, a description not yet translated, or a translation made in LumiCast. Each send is handled once, remembered in browser storage. Another user's send is never offered. The handoff itself was also run through Lumiverse's own shared RPC pool code (`src/spindle/shared-rpc-pool.service.ts`, prolix-oc/Lumiverse 3ca135a): Lumi Studio's sync and LumiCast's read meet at the same endpoint. Tests: the panel test now covers auto-loading into an empty panel, not reloading the same send, asking while a Refine answer waits, Not now, Load it, and another user's send. Checked in headless Chromium at desktop and phone width. Typecheck, 98 tests and the build passed. Not yet verified live.

## v0.11.0: characters back from Lumi Studio

Lumi Studio 1.8.5 (`lumicast_send`) publishes `{version:1, sheet, name, anchor, userId, sentAt}` at `lumidraw_studio.lumicast.tweak` with `rpcPool.sync`; that case was run against a fake host. LumiCast's `fromStudio` reads it with `rpcPool.read`, refuses another user's character and unknown formats, and looks the name up in the active chat's Cast lorebook (by entry comment, then by key) for the description, dropping the "[Name's appearance]" heading. Tests run the panel end to end: nothing sent yet, a character loaded with its lorebook description, Refine sending the sheet tags and description, Apply changing the sheet only and sharing it for Fill from LumiCast, and another user's character refused. Not verified live. Typecheck, 98 tests and the build passed.

## v0.10.1: Cast lorebook per chat

Checked in the Lumiverse source (1.2.5 main and current staging): a chat's lorebooks are `chat.metadata.chat_world_book_ids`, read by prompt assembly; the Spindle `chats.update` handler replaces metadata whole and prunes world-info state when that list changes; and `collectWorldInfoSources` skips a book id it has already added, so a book attached to both the card and the chat is used once. LumiCast now reads the chat fresh, appends its book id to `chat_world_book_ids` and keeps every other metadata key. A Cast book on the card is detached from the card and attached to the chat only when it is the one this chat uses or the chat has none; another chat's Cast book on the card is left alone. Tests cover a new chat book, other metadata kept, a second save updating in place, the move from the card with its entries, and a book attached both ways. Not verified live. Typecheck, 97 tests and the build passed.

## v0.10.0: [ooc] replies to a Cast lorebook

Built against the Spindle SDK 0.6.40 types: `chats.getActive`, `chat.getMessages` (chat_mutation), `characters.get/update` with `world_book_ids`, `world_books.get/create` and `world_books.entries.list/create/update`, and the `GENERATION_ENDED` event. Tests run the panel and backend against a fake host: an [ooc] reply announced by the event (no model call until asked), cleanup with the question and answer passed as data, names and other names that do not appear in the reply dropped, a new "Cast · <card>" book created once and attached to the active chat's card, the entry keyed by name and other names and found again by its comment so a second save updates it, the description sent into a translation, and plain errors for no open chat, no [ooc] message, an unanswered one and missing permissions. Not verified on a live Lumiverse: whether `getActive` and the event behave as typed on the user's staging build, how group chats (no single card) behave beyond the error message, and how a live model handles narrator chatter. Typecheck, 96 tests and the build passed.

## v0.9.0: thinking level, batched lookups, live progress

The user reported about five minutes per translation. Two causes were found in the code. (1) Every model call inherited the connection's or user's reasoning settings, which for a roleplay setup can mean long thinking on each of the two calls; the Spindle SDK's per-request `reasoning` override is now sent: `{source:'custom', apiReasoning:true, effort:'low'}` by default, `{source:'off'}` for Off, nothing for "Same as this connection". (2) Each candidate tag cost two to four Danbooru requests at 450 ms spacing, plus Gelbooru, so 40 candidates could take a minute or more. `resolveMany` now uses Danbooru's `search[name_comma]`, `search[antecedent_name_comma]` and `search[title_comma]` list filters and Gelbooru's `names` list. `search[title_comma]` on wiki_pages was confirmed live against Danbooru (it returned exactly the three titles asked for); the tags and alias list filters could not be fetched from this environment (robots or proxy refusals) and are assumed to follow the same Danbooru search convention. A reply containing rows that were not asked for is treated as "list filter ignored", and LumiCast then looks every name up on its own as before, so a wrong assumption costs speed, not correctness. Tests check that batched answers equal one-by-one answers with and without Gelbooru (aliases, deprecated and character tags, cup sizes, Gelbooru-only tags, invalid names), that the fallback works when list filters are ignored, and that a Danbooru outage fails names the same way. Whether Lumiverse staging honours the reasoning override for this provider is not verified here; the timing line will show the effect. Typecheck, 91 tests and the build passed.

## v0.8.3: lookup speed and timing

Translations became slow once Gelbooru credentials started working: every tag also queried Gelbooru, and all requests for both sites waited in one serialized queue, one tag at a time. Now each site has its own queue and pause, candidates are resolved concurrently and used in prompt order, and Gelbooru is consulted only when Danbooru has no live tag of that name or resolves it through an alias (the cases where the spellings can differ). Each translation reports its model time, lookup time and total. Whether the model or the lookups dominated the user's slow run is not known; the new timing line will show it. Typecheck, tests and the build passed.


## v0.22.1: cast picture in Lumi Studio's tested NovelAI form

- Tested (fake host): people sorted left to right by their place; base prompt gains the "From left to right" sentence; a feminine man opens `1boy, femboy` with no `male focus`; bare place tags are dropped from blocks when the sentence carries them; names of other people in a block become "another".
- The four-person notice now recommends Copy all.
- Not tested: live NovelAI results. The form is copied from Lumi Studio 1.28.0, which was tested live in the other chat.

## v0.22.2: invisible look-alike spaces

- Cause confirmed: with U+2800 between words, "Dina Placeholder" from the model did not match "Dina⠀Placeholder" in the reply, so the name check dropped every character and the panel said none were found.
- Fix: chat text is read with blank Braille cells, Hangul fillers and odd-width spaces turned into spaces and zero-width characters removed; the same happens inside every name and tag check.
- Tested (unit): a fully Braille-spaced [ooc] question and reply is found, its character is kept, and aliases match.

## v0.22.3: Save to Cast lorebook from the sheet

- Tested (fake host): after Make the Studio character, the sheet's Save to Cast lorebook writes the description under the character's name with no generation call; a repeated name line at the top is dropped.

## v0.22.4: no bare removal from a same-words swap

- Cause confirmed from the code: a phrase identical to an existing sheet item is dropped as a duplicate, so a "swap bright_hazel_eyes for 'bright hazel eyes'" reached the panel as a removal only.
- Fix: a removal whose tag matches a suggested phrase word for word is withdrawn with a notice; the Refine prompt also says tags are saved with spaces and must not be swapped for the same words.
- Tested (unit): that case gives no proposals and the notice; an already-present phrase with no removal is still dropped quietly.

## v0.23.0: picked faces, lean body, attitude

- Tested (unit): face picks are asked for only when the panel asks and the description has no "Added by LumiCast:" yet; picks are grounded, so their tags pass the quote check; expressions, body words, numbers and loud features (paint, tattoos, piercings, glow, heterochromia) are cut from picks; other Cast lorebook characters are passed, without the one being translated; attitude is cleaned to at most six short items.
- Tested (unit): slim words go beside a full figure; large or big breasts become medium at 1.3 unless the user weighted them; a fifth figure tag and later are left out; the user's notes tags are untouched; sheet phrases skip figure words, keep two at most, and drop a repeat of a tagged item unless it adds a colour.
- Tested (fake host): the panel writes the picks into the description, shows Attitude, and a second Translate asks for no new picks; attitude goes to Lumi Studio with the sheet.
- Not tested: live model picks and live NovelAI pictures. Suggested check: Dina on a known seed, before and after.

## v0.23.1: one step down on every size ladder

- Tested (unit): huge breasts → large at 1.3 and muscular female → toned at 1.3 when those tags exist; huge ass stays when large ass is not a live tag; muscular male → toned male at 1.3 on the height fixture; without lookups only large → medium is applied.
- Not tested on real pictures except large breasts; the others follow the same pattern.

## v0.23.2: copy box on Pictures, weights for NovelAI

- Tested (fake host): the copied prompt writes weights as 1.4::tag :: by default and as (tag:1.4) after choosing Anima or SwarmUI, rebuilding on the switch.

## v0.23.3: part-only tags, body hair, vague phrases

- Cause confirmed from a real sheet: eyelashes and lips are real tags, so they passed the dictionary check; nothing limited body hair; the phrase rule did not exclude vague words.
- Tested (unit): eyelashes and lips go with a notice; chest hair stays and navel, arm and leg hair go; a user's own body-hair tag counts as the one kept; "straight solid nose" goes and "square jaw" stays.

## v0.23.4: story link for Paige characters

- Cause: LumiCast read Paige's looks without their story object, so it never reached lumicast.paige.sheet.
- Tested (fake host): each look's story goes out on paige.sheet; card_name is read as cardName; an unknown role is dropped; a look with no story (and no batch story) sends none.

## v0.24.0: Story and Role on the sheet

- Tested (fake host): cards listed newest first after Not set; Not set sends no story; picking a card and role sends {cardId, cardName, role} on sheet.latest; reading the open chat's [ooc] reply selects that chat's card; loading a character from Lumi Studio resets both to Not set.
- Not tested live. Lumi Studio 1.46.0 reads the story on updates (tweak.result); its Fill from LumiCast path (sheet.latest) needs to read shared.story too.

## v0.25.0: known characters by name

- Tested (unit, fake Danbooru): frieren found by name with its series from an active implication; fern_(sousou_no_frieren) found with its series from the qualifier; an original Fern in another story is not matched; names under three letters are not looked up; the series must be a copyright tag.
- Tested (unit): a known character gets the name and series tags first in Always, an empty appearance apart from notes tags, no face picks and no gaps; without story text nothing is looked up.
- Not tested live: Danbooru is not reachable from the build machine, so the tag search with name_matches and category, and tag_implications, are written to Danbooru's documented API but unchecked against real answers.

## v0.25.1: plain character tags

- Cause (from Eric's Lumi Studio data): Fern from the same Paige batch came through as `fern (sousou no frieren), sousou no frieren`, so the name search, story check and copyright check work live; Frieren did not. The only step unique to a plain tag is the implication lookup, and Danbooru does not usually imply a series from a character tag.
- Fix: when neither a qualifier nor an implication gives the series, Danbooru's related tags (copyright category) are read in either answer shape, and the first one the story mentions and that is a copyright tag is used. The request helper now accepts that object answer, which it rejected before.
- Tested (unit, fake Danbooru): himmel with no implication gets sousou_no_frieren from related tags when the story mentions Frieren, and nothing when it does not; both answer shapes are read.
- Not tested live: the related_tag endpoint's exact parameters; both the plain and search[] forms are sent.

## v0.25.2: story text for Paige's batch

- Cause (from Eric's data): the card "Spoils of the Northern Road" mentions Frieren 13 times, but the batch's story text was only that name and each person's look; Stark, whose Danbooru tag carries the series in brackets, was not matched while Fern (whose look mentions Frieren) was.
- Fix: the batch's story text adds the card's name, scenario and description (read by the card id Paige sends, when the card exists) and every look in the batch.
- Tested (fake host): Stark's look without "Frieren" is matched through Fern's look in the same batch.

## v0.25.3: the picked Story card's text

- The panel sends the picked card's id; the backend adds that card's name, scenario and description to the story text. Typechecked and covered by the existing panel tests; the card read is best effort.

## v0.25.4: the name check always runs

- Replayed Eric's real Danbooru answers (tags search for frieren*, related_tag for frieren) through BooruDictionary.known: it returns frieren / sousou_no_frieren. So the lookup works; on his Tweak run it most likely never ran, because the check needed story text from an open chat or a Story pick, and loading from Lumi Studio resets Story.
- Fix: the description always counts as story text, so the check always runs; a failed check adds a notice.
- Tested (unit): a known name is found from the description alone; an original name builds as usual; a thrown lookup gives the notice.
