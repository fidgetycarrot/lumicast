# LumiCast 0.25.4

**v0.25.4:** the known-character check always runs, with the description itself counting as the story's text, so it no longer needs a chat open or a Story picked. If Danbooru doesn't answer, a note says so instead of staying silent.


**v0.25.3:** translating in the panel also reads the text of the card picked under Story, so a known character is recognised even when no chat with that card is open.

**v0.25.2 recognises Paige's known characters from the whole story, not just their own look.** The series has to show up in the story's text; for Paige's batch that was only the card's name and the person's own look, so Stark (whose look never says "Frieren") was missed on a card called "Spoils of the Northern Road". Now the card's own text and the whole cast's looks count too.

**v0.25.1 recognises known characters whose tag is just their name.** Fern's tag carries its series in brackets, `fern (sousou no frieren)`, so she was found; Frieren's tag is plain `frieren`, and Danbooru has no link from it to the series, so she was rebuilt from her description instead. LumiCast now asks Danbooru which series tags appear with the character most, and takes the one the story mentions.

**v0.25.0 uses the names NovelAI already knows.** When a character is a known one (Frieren, Fern, Stark…), LumiCast finds their Danbooru character tag and series tag and puts both in **Always**, so NovelAI draws them from what it knows instead of from a rebuilt description. Their face, hair and body are left to the name (only your notes' tags stay beside it), no face is picked for them, and a notice says so. A match only counts when the series shows up in the story's own text: the open chat's card, the card picked under Story, or the card Paige is making. So an original character who shares a name is never swapped for the anime one. Works the same in Paige's batch. Needs Danbooru; on Gelbooru alone nothing changes.

**v0.24.0 lets you say which story a character belongs to.** The Character sheet has a **Story** choice (your character cards, newest first) and a **Role** (main character, recurring, walk-on). When the character comes from a chat's [ooc] reply or its card, Story starts on that chat's card; otherwise it starts on Not set, which sends nothing and leaves Lumi Studio's own link alone. The story goes to Lumi Studio with the sheet, both on Update in Lumi Studio and for Fill from LumiCast, so Lumi Studio 1.46.0 files the face under that story and casts it on the story's first chat. Needs the characters permission to list your cards.

**v0.23.4 tells Lumi Studio which story each Paige character belongs to.** Paige sends a story (the card's id or name, and whether the person is a lead, regular or minor) with each look; LumiCast now passes it on with the sheet, so Lumi Studio 1.46.0 files the face under that story and casts it on the card's first chat.

**v0.23.3 drops tags that only name a face part, and stacked body hair.** `eyelashes`, `lips`, `nose`, `eyebrows`, `teeth`, `ears` and `mouth` only tell NovelAI to draw that part prominently (lashes and lips read feminine), so they are left out; specific tags like `thick eyebrows` stay. Body hair keeps one tag (chest hair first) instead of chest, arm, leg and navel hair together. Sheet phrases with vague words ("straight solid nose") are left out. Your notes' tags are never touched.

**v0.23.2 brings "Copy a character for other apps" back where you'll see it.** The tabs update had put it under Setup; it is now on the Pictures tab. Include still picks just the character, the character with clothes, or everything including pose and place. New: **Weights for** writes weights the NovelAI way (`1.3::tag ::`, the default) or the Anima/SwarmUI way (`(tag:1.3)`), remembered per browser.

**v0.23.1 applies the large-breasts finding to every size ladder.** NovelAI V5 draws size and strength tags bigger than real life, so each is written one step smaller at 1.3: gigantic → huge and huge → large breasts, large → medium breasts, large pectorals → pectorals, huge ass → large ass, muscular → toned (and the male and female forms). A lower step is used only when the tag service confirms it exists; otherwise the tag stays as written. A weight you gave is never changed, and the notices list every step.

**v0.23.0 keeps faces steady and bodies lean, for NovelAI V5.**
- **A face when the description has none.** When a description leaves the face open, LumiCast picks one during the translation you already run: bangs, eye shape, eyebrows, nose and jaw, and at most one mark or makeup detail. The picks are plain everyday features, never loud, and chosen to differ from the other people in this chat's Cast lorebook. They are written into the end of the description as "Added by LumiCast: …", so you can change them, the next translation reads the same face, and Save to Cast lorebook gives the story model the same face. A description that already has LumiCast's picks never gets a second set. The Paige batch does not pick faces; Paige should write them into its cards.
- **A lean body.** At most four tags for the figure; no slim or narrow-waist tags beside a full figure; plain large breasts become medium breasts at 1.3, because V5 draws "large" far past real life; back tags only when the description makes them defining. Phrases on the sheet are for the face and head only, two at most, and a phrase that repeats a tagged item (glasses twice) is left out unless it adds a colour. Every change is listed in the notices. Your notes' tags are never touched, and old sheets stay as they are until you translate again.
- **Attitude.** A new sheet field: a few plain words for how the character comes across ("teasing, confident"). Lumi Studio 1.41.0 reads it to choose expressions and poses; it is never pasted into the prompt. It travels both ways with the rest of the sheet.

**v0.22.4 fixes a Refine suggestion that could delete a trait.** Refine sometimes swaps a tag that isn't a real tag for a phrase in the same words. Lumi Studio saves tags with spaces, so that swap changes nothing, and LumiCast was offering only the removal half. Now the tag stays and a note says why.

**v0.22.3 adds Save to Cast lorebook on the character sheet.** It saves the description you translated to this chat's Cast lorebook as it is, with no model call, so you don't need the [ooc] list to still be open.

**v0.22.2 reads [ooc] replies written with invisible look-alike spaces.** Some presets put a blank Braille cell (⠀) or similar where every space should be. LumiCast now reads those as normal spaces, so the names it gets back match the reply instead of being thrown out.

**v0.22.1 makes the NovelAI cast picture keep people apart better.** People are now listed left to right, the base prompt says that order in one sentence ("From left to right: the femboy with blonde hair, the man with dark hair"), a feminine man opens with `1boy, femboy` instead of `boy, male focus`, and other people are called "another" inside a character's block. Copy all is now the suggested way to use it. This is the form Lumi Studio 1.28.0 tested.

**v0.22.0 is a tidier panel, and you can fix a character from the cast picture.**
- **Four tabs, left to right.** **1 · Get a character** (from your story, or paste a description), **2 · Character** (the sheet, Refine, and sending it to Lumi Studio), **3 · Pictures** (intro card and cast picture) and **Setup** (connection, tag services, and two extras: the prompt for other apps and the tag finder). Each tab starts with one line saying what it's for, a "Working on" line always shows who is loaded, and LumiCast moves you to the Character tab when a character arrives there. The section numbers are gone.
- **Refine from the cast picture.** Under a cast picture, **Refine <name>** loads that person's Lumi Studio sheet into the Character tab with no model call. Fix them in Refine, press Update in Lumi Studio, then **Use the updated looks** back in Pictures puts the new tags into the same staging, also with no model call. Your cast and staging are kept the whole time. Needs Lumi Studio 1.27.8.
- **No hidden model calls.** Loading a character from Lumi Studio no longer writes a MOSS description by itself; press **Write the MOSS description** when you want one.

**v0.21.1 adds Copy all to the cast picture.** It copies the base prompt and every character as one text split by `|`, which NovelAI reads in its main prompt box when no character box is open. Edits you made in the boxes are included; the Undesired Content line keeps its own Copy.

**v0.21.0 adds the cast picture and feedback on a take.**
- **06 / Cast picture.** One picture of up to four of a story's people together, in a place from the card, each doing something of their own. **Find the cast** lists the card's characters (it reads the card if you haven't), this chat's Cast lorebook, the character loaded in LumiCast and your persona; tick who's in. Anyone Lumi Studio (1.27.7 or newer) already has keeps their look from there; everyone else gets a short look from their description. An optional title goes in giant letters behind the group. Two formats: **NovelAI** (a base prompt and one block per character, for its character boxes) or **Plain English** (one prompt for MOSS and similar, kept safe for work).
- **What to keep or change.** Under the intro card and the cast picture: say what you liked and what you didn't, press **Revise**, and the rest of that take stays as it is. A note that starts with "Intro:" in Your notes applies every time.
- **Intro card tweaks.** A feminine man (a sheet with trap or otoko no ko) gets a front or three-quarter camera, `flat chest`, and, with the anatomy switch on, `bulge` added by rule. Names of six letters or more are framed off to one side so more of the name shows.
- Needs one more permission, `personas`, to offer your persona for the cast picture.

**v0.20.0 adds the intro card.** **05 / Intro card** writes a NovelAI V5 prompt for a character introduction picture: the character posed in front of their own name in giant letters, in a place from their story, showing who they are. One model call reads the character sheet, the description, the open chat's card and its latest messages, and picks this character's own camera angle, pose and prop, expression, place, lighting and lettering style; generic poses and close-ups are refused. **Try another** makes a take with a different camera and pose. The style line comes from the Lumi Studio preset the chat uses (Lumi Studio 1.27.6 or newer; otherwise your LumiCast quality tags). Weights are written NovelAI's way, `Text: NAME` is always last, and the Undesired Content additions have their own Copy. **Let anatomy show through clothes (NSFW)** is off by default; off, the sheet's anatomy field is never sent. It changes nothing in the sheet.

**v0.19.0: tag Refine works on the Lumi Studio sheet, for Anima or NovelAI.** "Fixing pictures from" is now **Tags (Anima, NovelAI)** or **MOSS**. In tag mode, Refine no longer rewrites a caption (that only ever fed LumiCast's own copy-and-paste prompt). Instead, when no real booru tag says a trait, it suggests a short plain phrase, such as "thin string-bikini tan lines", which goes to the end of the sheet's appearance field, where LumiCast keeps everything no tag says. Tag adds, removals and weights work as before. Then press Update in Lumi Studio. Tag mode never touches the MOSS description, and MOSS mode never touches tags. A new panel starts in tag mode.

**v0.18.2 says what the buttons make.** The button on each character from a card or an [ooc] reply is now **Make the Studio character**, a name that holds whatever image models Lumi Studio uses next: it always wrote both, the MOSS description and outfit as well as the Anima tags. The panel's header says so too.

**v0.18.0 reads characters from a card.** With a chat open, **Get the characters from this card** in "From your story" reads the chat's character card (description, personality, scenario, first message, examples, a few alternate greetings) and the lorebooks attached to it, and one model call lists every character whose looks it describes, the card's main character first, up to 20. `{{char}}` is read as the card's name; the player (`{{user}}`) is left out. Each entry has an editable description and a button that translates it as usual, MOSS description included. It uses the "Model for [ooc] replies" connection. Very long lorebooks are read up to a limit and you're told when some entries were left out. Sending them all to Lumi Studio and setting up its cast come later.

**v0.17.1 adds three MOSS rules from the Inquisitor test.** A human or humanoid always gets an eye colour and a skin tone, a plain one when the description gives none, since MOSS draws blank white eyes otherwise; LumiCast also warns when a MOSS description names no eyes. Cyborgs lead with their human build and role, and cables and tubes are tied to where they enter (temples, neck collar), never "running from the body", which MOSS draws as a robot torso. Under a hat or hood, scalp implants go at the temples and neck. Refine for MOSS knows these fixes too.

**v0.17.0 gives Refine a MOSS mode.** **Fixing pictures from: MOSS / Anima** at the top of 03 / Refine picks the model your feedback is about; it starts on MOSS and remembers your choice. In MOSS mode Refine works on words, not tags: it suggests a reworded MOSS description and outfit changes one garment at a time (add, remove or reword), each with a short reason, and knows the usual MOSS fixes (grey skin, doll eyes, two coats, baggy trousers, vanishing sleeves, a face showing through a helmet). When the fix belongs in the MOSS negative prompt or a setting, it says so. Its suggestions get the same checks as the MOSS writer. Apply puts them in the MOSS and Outfit boxes; then press Update in Lumi Studio. Each mode keeps its own earlier rounds. Anima mode is unchanged. Notes can say which model they're for ("MOSS: …").

**v0.16.0 writes for MOSS the way that has worked in practice.**
- **The MOSS description follows the tested rules.** A feminine man gets a face that matches his attitude (sharp and noble, or soft and sweet), then a separate sentence that pins the figure and the flat chest together. Skin is living skin: "porcelain", "alabaster" and "chalk-white" become fair skin, since MOSS draws those as grey undead skin. Iris details are "inside the irises", never "around" them. Normal eyes are never "glowing". No smirks, grins or frowns: attitude goes into eye shape and bone structure instead. 35 to 95 words. A character whose outfit has a helmet on gets no MOSS description, so Lumi Studio can hide the face itself.
- **The Outfit field is one whole phrase per garment** ("crimson silk officer coat worn on the shoulders with heavy gold bullion epaulets", "thigh-high black leather boots") instead of tags plus phrases, so MOSS never hears two coats or three pairs of boots. A bare tag stays only when no phrase covers its garment. Never "sleeveless" on corsets and vests.
- **Converting your characters:** when a character comes over with Tweak in LumiCast and has no MOSS description yet, LumiCast writes one straight away, with the outfit as whole garments, in one model call (from this chat's Cast lorebook description when there is one, otherwise from the sheet). The Anima tags are left alone. Check it, then press Update in Lumi Studio. **Write the MOSS description** in the note at the top does it again any time.

**v0.15.0 writes a MOSS description too.** Every translation now also gives the character sheet a **Description for MOSS (plain English)**: face and body only, every lasting fact once, in plain words with no tags or weights. Booru terms such as `trap` become plain description, and it never has anything explicit, since NanoGPT refuses NSFW (explicit words are cut if the model slips one in). It's written in the same model call as the rest, so translation isn't slower. Lumi Studio 1.15.1 or newer takes it through Fill from LumiCast, Tweak and Update in Lumi Studio, and Paige; its MOSS presets use it word for word. Refine still works on the Anima tags only.

**v0.14.0 takes characters from Paige.** When you press Make my card in Paige with "send everyone's looks to LumiCast" ticked, LumiCast translates each character's look (and your persona's) in the background, one at a time, with your saved connection, thinking level, notes and Gelbooru key. Each finished sheet goes straight into Lumi Studio 1.13.1 or newer as a new reusable character or persona. Nobody already there is ever replaced: if the name is taken, it's saved as "Vesper 2" and marked **needs a new name** until you rename it. Paige shows the progress. LumiCast's own panel isn't used and keeps whatever you had in it; while the job runs, its buttons say an operation is already running.

**v0.13.0: your notes win, and full-body pictures stop getting cropped.**
- **Notes are rules.** When a note applies to a character, every tag it asks for is kept exactly as you wrote it. That holds even when two mean the same on Danbooru (`trap` and `otoko no ko`), and even when no booru lists one. They're never merged, trimmed or dropped by the review, and "Where each tag came from" marks them "from your notes". Refine won't suggest removing them unless your feedback names them, and offers them in your spelling.
- **Refine knows what a cropped picture means.** If you say only a face or only the hips came out, it first turns down the body-part tag crowding the prompt, or adds clothes and footwear from the description, before any framing tag.
- **The Anima prompt includes the outfit by default**, plus `standing` when nothing else gives a pose, so a SwarmUI picture has the whole figure to draw. Change Include to "Character only" for the old behaviour. The Lumi Studio sheet is unchanged. For full-body pictures, also use a tall image size in SwarmUI, such as 832×1216.

**v0.12.0 sends a tweaked character straight back.** When a character came from Lumi Studio 1.8.7 or newer, the note at the top has **Update <name> in Lumi Studio**. It saves the six sheet fields into that same character there, empty fields included, and leaves everything else about the character alone. Refine or translate again, then press it; you can send as often as you like. A character that was never saved in Lumi Studio can't be updated this way; save it there and press Tweak in LumiCast again. If you translate a description that no longer names that character, the button goes away so nobody else is sent over them. Fill from LumiCast still works as before.

**v0.11.2 keeps sheets shorter.** Near-duplicates are trimmed: a plain tag is dropped when a more specific one says the same thing (`glasses` beside `round_eyewear`, `piercing` beside `ear_piercing`), the reviewer is told to keep only the one or two tags that say the most about one item, and a field holds at most two entries about one item such as eyewear, piercings or hair tips. Tags that make Anima draw several views or copies of a character (`multiple_views`, `reference_sheet`, `turnaround`, `split_screen`, `2girls`, `twins` and the like) are never used in a translation and never offered by Refine.

**v0.11.1 lets you fix a character after the fact.** If a character doesn't look quite right after a few pictures, open it in Lumi Studio 1.8.5 or newer and choose **Tweak in LumiCast**. Then open LumiCast: the character loads by itself, with a note at the top, and its written description loads too when this chat's Cast lorebook has that character. If LumiCast is holding work that loading would replace, it asks first (**Load it** / **Not now**). Use **03 / Refine** as usual; changes go into the character sheet. Then, back on the same character in Lumi Studio, choose **Fill from LumiCast** and save. Lumi Studio stays the one place each character is kept. If Refine empties a field completely, clear it by hand in Lumi Studio, since Fill never wipes a field.

**v0.10.1 keeps each story's cast with its chat.** The Cast lorebook is now attached to the chat, not the character card, so a character met in one story never turns up when you replay the same card. A new chat starts with an empty cast. A Cast lorebook that 0.10.0 attached to a card moves onto the chat you save from, with its entries, the next time you save. Group chats work too.

**v0.10.0 turns [ooc] answers into lorebook entries.** Ask your story model about someone with a message that starts with `[ooc]` (or `(ooc)`, `OOC:` and similar), for example `[ooc] describe Maren and Tobin`. When the answer arrives, the new **From your story** card says so. Choose **Use the last [ooc] reply**: a model cleans the answer into one plain description per character, dropping the narrator's remarks and voice, and keeping only facts the answer states. Edit each one, then **Save to Cast lorebook** puts it in a lorebook named "Cast · <chat name>", attached to that chat (since 0.10.1), triggered by the character's name and other names. Saving again updates the same entry. **Make the Anima prompt** sends the description straight into a translation. Once saved, you can delete the [ooc] exchange from your chat. Works with any preset. **Model for [ooc] replies** under Connection & tag services lets you use a stronger model for this step. This version needs four more permissions: `chats`, `chat_mutation` (to read the chat), `characters` and `world_books`.

**v0.9.0 is much faster.** Two things made a translation take minutes. First, the model was thinking for as long as your chat settings allow; LumiCast now asks for a short think by default. **Model thinking** under Connection & tag services sets it: **Light** (the default), **Off** (fastest, if your model allows it), or **Same as this connection in Lumiverse**. Second, tags were checked a few at a time; now all of them are checked in about half a dozen requests. While a translation runs, the status line shows which of the three steps it is on and a running clock.

**v0.8.3 is faster at tag lookups and says where the time goes.** Tags are looked up all at once, Danbooru and Gelbooru are asked side by side (each still at its polite pace), and Gelbooru is asked only when Danbooru lacks a tag or knows it by another name. After each translation the status line says how long the model and the tag lookups took.

**v0.8.2 copes with reasoning models.** The reply limit per call is now 16,000 tokens instead of 6,000, an answer a model leaves in its reasoning text or wraps in a sentence is still read, and a failed reply now says which step failed and whether the model ran out of room or sent nothing.

**v0.8.1 plainer captions, and a way to turn them off.** The caption writer now uses only words an image model can draw (colours, shapes, lengths, placement), leaves out roles, moods and impressions such as "goddess" or "presence", never contradicts a kept tag, and skips what a tag already says. Tags such as `abs` are no longer proposed against a stated soft belly. A **Caption** menu in the Anima prompt can drop the caption entirely; the choice is remembered in this browser.

**v0.8.0 gives Refine a memory.** While you work on one character, Refine keeps the last eight rounds: what you said, the suggestions you used and the ones you skipped. The model is told not to offer a skipped change again, and to go further or try something different when a problem comes back. **Earlier rounds** in the Refine card lists them; **Start over** clears them, and a new description starts fresh. This release also fixes the lock on Always include tags, which the 0.5.3 code checked but never actually received.

**v0.7.0 hands characters to Lumi Studio.** LumiCast now shares its latest character sheet with Lumi Studio 1.8.2 or newer. In Lumi Studio, open a new reusable character or persona and choose **Fill from LumiCast**: the sheet fields, and a name guessed from the description's first line, are filled in one step for you to check and save. Edits you make to the sheet in LumiCast are shared too.

**v0.6.0 follows how LumiCast is used.** The Anima prompt is now step 02, open, with the finished prompt and **Copy prompt** at the top and the tag and caption editors folded beneath. A saved **Your quality tags** field goes in front of every prompt exactly as typed. Worth pinning down has its own card under Describe. Refine reads the Anima prompt as well as the sheet. The Lumi Studio character sheet is step 04 and collapses; sections stay open or closed as you left them.

**v0.5.5 keeps a character's height and keeps explicit anatomy separate.** A stated height (`6'8"`, `203 cm`) that is unusually tall becomes `tall_male`, `tall_female` or `tall`, plus "very tall" in the sheet for the very tallest, since a picture shows tall and not a number. Explicitly described genitals and similar anatomy go to a new **Conditional visible anatomy** field, matching Lumi Studio's own, instead of the permanent appearance tags, so they only appear in images that show them. Calling a big man "the giant" no longer suggests the `giant` tag.

**v0.5.1 keeps unverified guesses as words.** A tag the model proposed that neither booru has (`silver_hair`, `violet_eyes`) no longer disappears: the character sheet keeps it as plain words, which Anima can read, unless a tag or a longer phrase already says it. Tags themselves are still only ever verified ones.

**v0.5.0 reorganises the panel around Lumi Studio.** Three numbered steps: **01 Describe**, **02 Lumi Studio character sheet** and **03 Refine**. Gaps are answered inside the sheet card with a **Translate again** button. Your Anima notes moved from the connection settings into Refine. The tag-and-caption prompt, with its **Include** menu, is now the collapsed **Standalone Anima prompt** section, since Lumi Studio does not use it. Refine now reads and edits the sheet, and a count-tag change goes to the Count tag box. Each sheet field has its copy button on its label line, and status messages stay in view while you scroll.

**v0.4.4 adds Test Gelbooru.** A button under the Gelbooru fields makes one lookup and says what happened: accepted, rejected, refused before the key was checked, or never reached. It tests what is typed in the boxes, so you can try credentials before saving them. Gelbooru's combined `&api_key=…&user_id=…` line can now be pasted whole into the key box.

**v0.4.3 tightens the sheet and reports why Gelbooru failed.** Phrases that only restate a tag are dropped and the cap is six per field. A failed Gelbooru lookup now shows its HTTP status, once.

**v0.4.2 keeps `1other` for characters with no stated gender.** The count tag now follows gender, not species: a male android is `1boy`. If `1other` still comes out, "Worth pinning down" says so.

**v0.4.1 lists what is still open.** Above the sheet, "Worth pinning down" names anything that would make the image model guess: a count, hair colour, hair length or eye colour the description never states, and traits it states too vaguely to draw. It is advice only. The Character type field is now **Known facts** and takes any fact you want to add, such as an eye colour.

**v0.4.0 outputs Lumi Studio's character sheet.** Every translation now fills five fields named and formatted the way Lumi Studio's character editor takes them (Count tag, Stable subject phrase, Always include, Permanent appearance tags, Default outfit tags), each with its own copy button. They are comma-separated lists with no sentences, because Lumi Studio splits those fields on commas and writes its own sentence for each character. The sentence-style prompt remains, as the standalone prompt for use without Lumi Studio.

**v0.3.0 adds a feedback loop.** Generate an image, tell LumiCast in words what came out wrong, and it proposes changes you can accept one by one. It also adds saved notes for what you have learned works, emphasis weights in the tags box, and copy buttons for the tags and the detail.

**v0.2.3 adds Character type (now Known facts).** An optional field for what the character is, in your own words (`femboy`, `android`, `werewolf`, `trans woman`). It is treated as true even when the description never says it, takes precedence where the two disagree, and is translated into the matching tag where Danbooru has one and into the caption either way. It is not saved between sessions.

**v0.2.2 looks for type tags.** Danbooru tags that name a kind of character (`android`, `elf`, `trap`, `androgynous`, `tomboy`) steer an image more than any single body tag, and are often stated only as a combination of facts. Extraction now proposes them when the text states those facts, and no longer tags clothing the text says was removed.

**v0.2.1 translates once and lets you switch what is shown.** One run now produces the character-only, character-and-outfit and everything views together, so changing **Include** is instant, costs nothing, and the three views can no longer disagree with each other.

**v0.2.0 is built for reusable character prompts.** Paste a description of a character, including one written mid-scene by a narrator with a personality, and LumiCast returns the character alone: build, hair and face as real booru tags, followed by a short plain caption. Clothing, pose, expression and setting are left out by default so the result can be dropped into any scene; the **Include** menu adds the outfit, or everything. Each trait can now carry several tags, a stated cup size is converted through a fixed table, and one malformed line from a small model no longer discards the whole result. Update LumiCast in Extensions and reload if needed.

A standalone Lumiverse Spindle extension. Paste a character appearance, translate it, review the verified tags and caption, edit the assembled Anima prompt, and copy it. The passages the result was built from stay available for comparison.

This release contains only the manual translator. It has no NPC detection, character storage, watchlists, invented appearances, attribute checklist, or connections to Set Points or Lumi Studio.

## Install from GitHub

Requires **Lumiverse 1.2.5 or later**.

1. Open **Extensions** in Lumiverse and choose **Install from URL** in the add menu.
2. Enter `https://github.com/fidgetycarrot/lumicast`.
3. Grant `generation` and `cors_proxy`, then enable LumiCast.
4. Open **LumiCast** in the sidebar or command palette. Choose a saved generative connection under **Connection & tag services**, save, paste an appearance, optionally fill in **Known facts**, and select **Translate**.

Prebuilt `dist/` files are committed for Lumiverse installation. If the tab does not appear after installation, reload Lumiverse or toggle the extension once.

## Alternative: install the local package

Requires **Lumiverse 1.2.5 or later**. Compatibility was checked against the current 1.2.5 source and SDK 0.6.40; older versions have not been verified.

1. Unzip `lumicast-0.11.0-install.zip`. It contains a folder named `lumicast` with `spindle.json` and `dist/` immediately inside it.
2. On the machine running your Lumiverse **server**, copy that folder into `<DATA_DIR>/extensions/`. The server's default DATA_DIR is `./data`, relative to where Lumiverse runs. For Docker, copy into the volume mounted as the server's data directory. Do not copy it into another extension's folder.
3. As the Lumiverse owner/admin, open **Extensions**, open its add menu, and choose **Import Local**. Enable LumiCast and grant `generation` and `cors_proxy`, plus `chats`, `chat_mutation`, `characters` and `world_books` for [ooc] replies and the Cast lorebook. If the tab does not appear, reload Lumiverse.
4. Open **LumiCast** in the sidebar drawer or find it in the command palette. Expand **Connection & tag services**, choose a saved generative connection, and save.
5. Paste an appearance and select **Translate**. Copy the character sheet fields into Lumi Studio. Source passages appear under **Where each tag came from**. Edit as needed, rebuild, and copy the prompt.

The install ZIP contains prebuilt self-contained bundles and no package manager dependencies. Installation does not need a build step. Lumiverse supports the local layout above and normalizes it into its managed `lumicast/repo` directory. Keep the separate `lumicast/storage` directory intact when updating.

The repository and manifest use `https://github.com/fidgetycarrot/lumicast`. If forking, update `github` and `homepage` and keep the rebuilt `dist/` files committed.

## Connections and models

LumiCast uses Lumiverse's `connections.list/get` and `generate.raw`. It does not read, copy, or store your provider API key. Only the selected connection's configured model is used. Your chat connection and preset are not changed, and no chat history, character cards, persona data, or story files are read.

Create a dedicated translator connection in Lumiverse using OpenRouter, an OpenAI-compatible endpoint, or any supported generative text provider. Choose a fast text model that reliably follows JSON instructions; run the examples in `SMOKE-TESTS.md` before trusting a cheaper model. Switch to a stronger generative model if the result is thin or JSON validation fails. The selector shows actual saved provider/model IDs, rather than a stale hardcoded catalog or prices. Refresh it after changing Connections.

Jev, Decisions, embedding, reranking and moderation models are blocked by recognizable model names. This is a practical guard, not exhaustive capability discovery; a custom-named classifier will still fail the required text/JSON checks. No speculative Luna or Jev endpoint is used. Reasoning settings inherit your saved connection/host settings. Each translation makes **two generation calls** and each refinement makes **one**, with a 16,000 output-token limit per call, since reasoning models spend part of it thinking. There are no automatic paid retries.

## How a translation works

Each translation makes **two generation calls** and a series of tag lookups, and covers every **Include** choice at once.

1. **Extraction.** The model lists each visual fact once, with the passage it came from, a group, up to four candidate booru tags and one plain clause. It is told to tag generously with real Danbooru vocabulary (colour, length and style for hair; build, chest, waist and hips for the body; and so on), because every candidate is checked afterwards. It is asked for a type tag (`android`, `trap`, `tomboy` and the like) only when the text states the facts that make one up. It is told not to fill in anything the text leaves out, not to tag clothing described as removed, and not to tag metaphors, negations, either/or statements or traits in a multi-character description.
2. **Scope.** Groups are `subject`, `body`, `hair`, `face`, `outfit` and `moment`. `moment` covers pose, expression, setting, what a garment is doing right now, and hair that is only arranged that way in the scene. **Include** decides what is shown, and can be changed after translating without another run:

   | Include | Keeps |
   |---|---|
   | Character only (default) | subject, body, hair, face |
   | Character and outfit | the above plus outfit |
   | Everything | all groups, plus `solo` |

   A notice says how many details are hidden. Switching replaces the tag, caption and prompt fields, including manual edits to them. The split is the model's judgement; check it when a description blurs habit and moment.
3. **Dictionary.** Each candidate is looked up on Danbooru. Live general tags pass; nonexistent, deprecated, artist, copyright and character tags are dropped and named in a notice; active aliases resolve to the canonical tag. At most 40 tags are looked up, identity tags first. A lookup failure leaves that tag out and adds a notice.
4. **Review and caption.** The second call sees the traits and the verified tags with the start of each wiki definition. It can remove tags (wrong meaning, exaggeration, metaphor) but cannot add any, and it writes the caption in three pieces: the character, the outfit, and the scene. The panel joins the pieces the chosen **Include** calls for. The character piece is instructed to mention no clothing, pose or setting; that is an instruction to the model, not a guarantee, so read it. If the answer is unusable, the verified tags are kept unreviewed and the caption is assembled from the first-pass clauses, with a notice. A piece that is missing, or cites a number the description never gave, is replaced the same way on its own.
5. **Guards.** Two hair colours, hair lengths, eye colours, subject counts or breast sizes are removed together. A trait named in a genuine contradiction or ambiguity loses its tags and stays in the caption. A malformed uncertainty note is ignored, withholding tags only for a trait it can be traced to; a note about a missing attribute is discarded.
6. **Assembly.** Tags are ordered subject, body, hair, face, outfit, moment. Canonical names use underscores in the editor; the assembled prompt uses lowercase tags with spaces, preserving `score_*` spelling if manually supplied. Tags and caption are separated by a blank line. LumiCast adds no quality, safety, artist or lighting tags of its own. Your saved **quality tags** (in 02 / Anima prompt) go first, exactly as typed and unverified, joined to the tag line, or on their own line when there are no tags.

### Lumi Studio character sheet

Card **02** lays the result out for Lumi Studio 1.8.1's character editor. **Include** only affects the standalone prompt.

| Field | Filled with |
|---|---|
| Count tag | `1girl`, `1boy` or `1other`. |
| Stable subject phrase | Two to five words for who this is, such as `adult male android`. |
| Always include | The type tags, such as `android, trap`. |
| Permanent appearance tags | Verified body, hair and face tags, then plain words for any guess that is not a booru tag, then short phrases for what no tag says (`choppy silver-white hair`), at most eight extras. |
| Default outfit tags | Verified clothing tags, then short clothing phrases. Skip it for a character whose clothes follow the story. |
| Conditional visible anatomy | Explicitly described anatomy that clothing normally covers. Lumi Studio adds it only under the rule you choose there. |

Tags are written with spaces and keep any weight. Phrases come from the review call, which is told to skip anything a kept tag already covers; they are lower-cased, split at any comma, stripped of a leading pronoun, and dropped if they repeat a tag, restate one with a single extra word (`pale porcelain skin` beside `pale skin`), or cite a number the description never gave. Pose, expression, setting and `solo` never appear here. Refine applies its tag changes to these fields as well; a newly added tag lands in Permanent appearance tags.

LumiCast never writes to Lumi Studio. It publishes the sheet, with a name guessed from the description's first line, on Lumiverse's shared RPC pool at `lumicast.sheet.latest` (in memory, readable by other extensions, replaced on every change, gone when Lumiverse restarts). Lumi Studio 1.8.2's **Fill from LumiCast** reads it and fills only the fields LumiCast has values for; nothing is saved until you save there. Each field also has its own copy button.

### Worth pinning down

A reproducible character needs its anchors fixed, and a faithful translator will not fix them for you. After each translation LumiCast lists:

- **Not stated:** man, woman or other; hair colour; hair length; eye colour. These four are checked by plain code against the verified tags and the extracted wording, with no model involved, so the list cannot grow into a general "uncertain" bucket. A colour or length given only in words counts as stated. A bald character is not asked about hair.
- **Vague:** up to four traits the review call judges an artist could not draw without guessing, such as a gradient with no colours named.

Nothing on this list changes the tags, the captions or the sheet, and nothing is filled in. To close a gap, type the fact into the box under the list (it is the same as **Known facts**) and choose **Translate again**, or edit the sheet field yourself. A colour or length you type there counts as stated even if the model files it oddly, and the status line says which gaps closed and which are still open. This is separate from **issues**, which still report only contradictions and either/or statements in the text.

### Refining from a generated image

LumiCast never sees an image. Under **03 / Refine**, say what the image got wrong ("reads too masculine", "eyes came out blue", "no visible seams") and choose **Suggest changes**. One generation call returns a short explanation and a list of proposals: tags to remove, tags to weight, tags to add, and a reworded detail. Tags to remove or weight must already be in your tags box. Tags to add are looked up on Danbooru first; ones that do not exist are dropped and named in a notice, and each survivor is shown with the start of its wiki definition. Refine reads the character sheet and remembers the earlier rounds for the current character. Tags in **Always include** are locked: a suggestion to remove one is set aside with a notice unless your feedback names it, and the model is told to strengthen a weak trait instead of removing a strong one. A reworded caption must keep the current caption's scope. Nothing changes until you tick what you want and choose **Apply selected**, which edits the sheet fields (a count-tag change goes to Count tag, a new tag to Permanent appearance tags) and applies the same tag changes to the standalone prompt, including a count-tag change. A change to a phrase that exists only in the sheet has nothing to change there, and the status line says when no change reached the standalone prompt.

The model is given Anima's published prompting guidance, the current tags and detail, your feedback, the description and Character type from the panel, and your notes. Its suggestions are reasoning from your words, not from the picture, so judge them against what you saw.

### Notes

**Your Anima notes**, a collapsed section inside **03 / Refine**, holds up to 2,000 characters of your own findings: which tags to prefer or add for a kind of character, or a weight that works. Notes are saved with your settings and read on every translation and refinement. A note can cause a tag to be added that the description does not mention; that tag cites the note as its source.

### Weights

Write emphasis in the tags box as `(tag:1.4)`, from 0.1 to 3. **Verify edited tags** checks the bare tag and keeps the weight, and the assembled prompt writes it as `(tag name:1.4)`. During translation a weight is applied only when your notes give that number; LumiCast does not choose weights there. During refinement it may propose one for a trait you said the image ignored, for you to accept or decline. The model card notes that Anima needs higher weights than SDXL.

### Height

A single stated height is converted the way a cup size is. Men from 188 cm (6'2") get `tall_male`, women from 178 cm (5'10") get `tall_female`, and anyone else from 188 cm gets `tall`; from 198 cm (men) or 188 cm (women) the sheet also gets the words "very tall". Shorter heights add nothing, because no tag means "short" without also meaning young or small-built. The same height written twice (`6'8" (203 cm)`) counts once; different heights add nothing. The thresholds are in `src/engine.ts`.

### Cup sizes

Anima knows visual size tags, not cup letters. When the description states one cup size (`B cup`, `d-cup`, `32C`), LumiCast adds one tag from this fixed table, replacing any size the model proposed, and keeps cup letters and numeric measurements out of the caption:

| Stated | Tag |
|---|---|
| AA | `flat_chest` |
| A, B | `small_breasts` |
| C | `medium_breasts` |
| D, DD, DDD, E | `large_breasts` |
| F and up | `huge_breasts` |

The table is `CUP_TAGS` in `src/contracts.ts`; edit it and rebuild if your model reads sizes differently. Several different cup sizes in one description add no tag. Without a cup label, a size the text describes in words goes through review like any other tag.

### What verification means

**A verified tag exists on Danbooru and passed one model's meaning check. That is not measured Anima image fidelity.** The model can still miss a trait, misfile a scene detail as permanent, or pick a tag whose real usage differs from its name. Extracted passages must match your text (allowing for retyped quotes and dashes); a trait that does not is skipped and counted in a notice. Compare the output with your description before relying on it.

This follows the [official Anima model guidance](https://huggingface.co/circlestone-labs/Anima/blob/main/README.md), which supports tags, natural language and combinations, and prefers Gelbooru spellings where they differ.

## Gelbooru

**Test Gelbooru** makes a single `blue_eyes` tag lookup with the credentials in the boxes (or the saved key if the key box is empty) and reports the HTTP status and what it usually means. It shows a returned page's title when there is one, with your key and ID blanked, and never the reply body. Nothing is saved or cached by the test.

Danbooru needs no credentials for these metadata calls. Gelbooru's live API returned HTTP 401 without credentials during development. Optionally enter your Gelbooru numeric user ID and API key, obtained from your own Gelbooru account API access settings.

The key is saved in **per-user extension storage on your Lumiverse server**, not browser storage. It is not encrypted by LumiCast; protect the server data directory and its backups. It is never returned in snapshots or diagnostics. Requests send it only to Gelbooru's fixed HTTPS endpoint. Gelbooru's API requires query-string credentials, so any server/proxy access logs should redact them. Leave the key field blank to retain the saved key, or check the clear option to remove it.

When both services verify an equivalent spelling (including an active Danbooru alias), LumiCast prefers the verified Gelbooru spelling. It does not guess cross-site synonyms. Danbooru remains the alias authority; Gelbooru is checked for exact existence and ambiguity flags. Failed Gelbooru access falls back to verified Danbooru tags with a notice. Authenticated Gelbooru access has not been exercised with a real user key.

## Editing and privacy

- Changing tags marks them unverified. **Verify edited tags** resolves aliases, removes duplicates and incompatible global tags. It checks existence only: manually added tags have not received AI meaning review. Review them against your description yourself.
- Keep nuance and multi-character ownership in the caption. Generic global tags can apply to the wrong character, so conflicting colors are removed together.
- **Rebuild** explicitly replaces the final prompt with the edited tags and detail. **Copy** copies exactly the final field, including manual edits. If clipboard access is unavailable, the field is selected for your usual Copy shortcut.
- Drafts stay in the open tab and are lost on reload. Pasted descriptions, feedback, AI outputs and prompts are not persisted by LumiCast. Your notes are persisted with your settings in per-user extension storage, unencrypted, and are sent to your selected provider with each translation and refinement. Provider-side handling follows your chosen provider's policy. Settings and optional Gelbooru credentials are persisted per user.
- Public metadata caches are memory-only, bounded at 512 responses: positive entries expire after seven days; empty responses after one hour. Failures are not cached as missing tags; HTTP failures briefly pause requests to that host. Requests to each site are serialized with 450 ms spacing (the two sites run side by side), two per live tag on Danbooru, with Gelbooru asked only for tags Danbooru lacks or aliases, so a first translation with many new tags can spend most of a minute on lookups; repeated tags come from the cache.
- A translation has a four-minute limit and supports cancellation. Provider generation is aborted through Spindle. The CORS API has no cancellation signal; a tag lookup wait is capped at 12 seconds and the host applies its own network limits. Cancelling does not retroactively undo provider billing.
- The latest character sheet and the first line of its description are shared with other extensions through Lumiverse's shared RPC pool so Lumi Studio can read them. They stay in memory on the Lumiverse server and are not persisted.
- Frontend replies are scoped to the authenticated user and originating frontend session. Operator installations pass authenticated `userId` to connection and generation calls. Concurrent operations are limited to one per user.

## Build and test the source package

Requires Bun 1.4.2 or newer. Inside the extracted source folder:

```sh
bun install --ignore-scripts
bun run typecheck
bun test
bun run build
bun run smoke:live
```

`build.ts` produces `dist/backend.js` and `dist/frontend.js`. All runtime imports are bundled. Development dependencies are pinned and `bun.lock` is included. The source ZIP excludes `node_modules` and contains no credentials.

`bun run smoke:live` makes real public Danbooru metadata calls. It does not call a paid provider. The optional `scripts/provider-smoke.ts` runs the synthetic descriptions in `tests/fixtures.ts` against an OpenRouter-compatible provider you explicitly configure; see `SMOKE-TESTS.md` for usage and cost scope.

## Architecture and verification

- `contracts.ts`: provider-neutral inputs, output DTOs, trait groups and scope, the cup-size table, dictionary interface and Anima assembly.
- `engine.ts`: the translation and refinement prompts, source grounding, scope filtering, cup conversion, review handling and conflict guards.
- `uncertainty.ts`: bounded annotation normalization, evidence validation and conservative recovery.
- `dictionary.ts`: allowlisted booru metadata transport, alias resolution, caching and credential isolation.
- `backend.ts`: Spindle adapter, user/session routing, settings, permission checks and cancellation.
- `frontend.ts`: drawer UI, bounded RPC, editable fields and clipboard handling.

Future input/output bridges can wrap `Translator` and its DTOs without changing the UI or booru transport. A future optional classifier can review structured candidates behind another adapter; it must not be used as a text generator. No future bridge or NPC feature is implemented in v1.

See `VERIFICATION.md` for tested source revisions, actual check results and remaining live-test limits. Reference repositories were cloned into a separate research directory and were not edited.
