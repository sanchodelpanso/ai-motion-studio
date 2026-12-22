# Chapter 6 ("Where it learned") — review of Gemini's proposal and the enhanced version

## 1. Gemini's items

### Diagnoses, checked against the strips

| # | Gemini's diagnosis | Verdict | What the strips show |
|---|---|---|---|
| 1 | Training is a black box: discs fly into a "music model" box with a squiggle | keep | 476–490 s: one disc card, then a particle stream into a box labelled `music model`. Nothing shows a guess, a miss or a correction. Biggest gap in the chapter. |
| 2 | "Pulled both ways" is an unlabelled dot cloud that drops the odds bars, chips and tables | keep | 458–474 s: five dot clusters, a `next guess` ring, yellow ribbons into empty space. The two boxes `lullaby / pulls toward / slow melody / hushed voice` and `grunge / pulls toward / distorted guitars / heavy drums` repeat the narration word for word. The picture implies a point between songs; the model picks one of 2,048 fixed shapes. |
| 2b | "Hard cut" from the search bar to the dot cloud | overstated | Frames are 2 s apart; 456 → 458 could be a dissolve. The pictures are unrelated, which is the real fault. |
| 3 | "Tens of millions" reads small; the filing card covers the stream; a `tens of millions` pill repeats it a third time | keep | 482–490 s: card over half the frame, yellow highlight on the same words, plus the pill top right. |
| 3b | Needs "a century of music" and "billions of nudges" | wrong as a fix | The scale problem is real; both proposed numbers are faulty (see expansions). |
| 4 | Hard cuts at every boundary | overstated | 492 s shows a slide wipe between two panels, not a cut. The others cannot be judged from 2 s strips. |
| 4b | Empty left third at 494 s; lone `sued` pill in an empty right half at 498 s | keep | Both visible. |
| 4c | Every disc goes to Universal, Sony and Warner although the voice says "much of" | keep | 496–502 s: the whole grid ends up as three stacks. |
| 4d | Udio vanishes at 504 s with no state | keep | Card and its three lines are gone between 502 and 504 s. |

### Expansions

| Gemini's item | Verdict | Reason |
|---|---|---|
| Keep the search-bar opening | keep | Readable muted, kills the "it looks songs up" idea in 7 s. Change the cards into recordings with captions so the same wall returns as training data and as the labels' catalogue. |
| Open with a match cut out of chapter 5's sung columns | drop | Chapters are joined by a camera pan; chapter 6 opens on its own first picture. |
| Odds bars over a strip of the 2,048 tiles, `lullaby` then `grunge` then both | keep | The right picture: it is the chapter 4 object, and it is the true mechanism (the words change the odds of the next token). |
| Tiles sorted left = soft, right = harsh, with a "hybrid" tile in the middle ("hushed voice over gritty guitar") that wins | change | Invented. One shape is a fiftieth of a second of sound, not a voice or a guitar, and no shape is a blend of two genres. True version: each word alone gives its own odds profile, both together give a third profile, and the song is new because of the order of the picks. |
| New line "one-sided shapes drop back, and the overlap … rises to the top" | drop | Says the invented mechanism aloud. The current sentence ("pulled both ways at once, landing somewhere brand new") is true and stays. |
| Rewrites of the lullaby/grunge sentence ("lifts the odds on gentle chords") | drop | The current sentence works and matches chapter 5's "slow, rocking melody". Keep it word for word. |
| "Nine thousand picks later, it walks a path no song ever took" | change | Right idea, vague words. Say what is the same (the table) and what is new (the order). |
| Training loop on one real recording: hide the next token, guess, reveal, nudge | keep | Mirrors chapter 3's loop; the viewer already owns every object in it. |
| "the same way the codec trained" | change | Not the same task (the codec copies a clip; this model guesses a hidden token). Say "the way the codec learned its shapes". |
| "tagged song", "tags" | change | The model learns from a recording and its text description. "Description" also ties to the prompt words. |
| "the odds are flat and random" | change | Contradicts itself. An untrained model's odds are almost flat. |
| "nudge the weights" | change | "Weights" is never introduced in the video. "The model is nudged" (chapter 3's wording). |
| "One nudge barely moves a thing" held 1.5 s | change | Under 3 s. Use chapter 3's own line and hold a loupe on the bar across two lines. |
| "more than a century of music" + `>100 yrs` ticker | drop | A derived number (it assumes 3-minute recordings and at least 18 million of them) said as fact, next to a real quote. Costs 2 s and is not needed once the wall and the filing carry the scale. |
| "billions of nudges" | change | False as said: a nudge is one correction step and there are far fewer than billions. Billions of guesses is true. |
| Mask "hops" along the ribbon, then a second ribbon tagged `lullaby` | change | In real training every position of the recording is guessed and checked in the same pass. Show the cover run once, then all columns at once. Drop the second ribbon (two events at once). |
| Disc "ocean" with two counters, filing card floating centre-left over it | change | New look: a real document fills the frame on cream paper. One counter, on the word "billions". |
| Remove the `tens of millions` pill | keep | Third repeat of the same words. |
| Leave `the-labels` alone | change | Narration stays word for word. The picture must be re-staged: cream paper full frame, about a third of the catalogue unclaimed, Udio not deleted, licensed catalogues seen flowing into v6. |
| Leave about 30 % of discs outside the three majors | keep | Matches "much of". |
| Running time 95–97 s | keep | Same total here, spent differently. |

## 2. What Gemini missed

- **The look.** Nothing in the proposal is full-frame; the filing stays a card over particles and the labels map stays a dark panel. The chapter needs dark full-frame for the mechanism and cream paper only for the filing and the company cards.
- **One picture for the chapter.** Gemini has four set-ups (search wall, odds bench, training bench, disc ocean, labels map). The wall of recordings can carry all three scenes: it is what the search fails on, what the model learns from, and what the labels own.
- **Why new and not a copy.** The honest answer is the alphabet idea from chapters 3–4: same 2,048 shapes, an order no recording has. Gemini's "overlap" answer replaces it with a false one.
- **The pulls close the loop.** After training, the lines from the words to the odds bars are the same lines that pulled in `never-heard`. Gemini resets them to "untrained" by zooming into a tether, which reads as the lullaby's model being wiped.
- **Four chips a step.** A hidden "token" is a column of four chips; the bars show table 1's chip. Gemini hides one chip of a four-chip column.
- **The end picture.** The chapter must end on one complete picture on cream paper before chapter 7 returns to the dark field.
- **The model drawn is the open one, the scale quoted is Suno's.** The loop is drawn without any company mark, so the filing is not presented as a description of that exact loop.
- **Gemini's legal additions** (filing date 1 August 2024, the trailing "abiding by paywalls" clause, Universal settling with Udio in late 2025) come from outside the brief. They should not reach the screen unless the creator confirms them.

## 3. Enhanced version

The carrying picture: **a wall of recordings** (each a card: disc, a short wave, its description as word pills). Below it, **one guess**: the lullaby's token columns, the empty next column, the odds bars over a strip of table 1's tiles, and the nine prompt words. The camera moves between wall and guess for 68 s, then tilts down to the filing on cream paper and pulls back to the labels map.

### never-heard — dark, full frame, two phases

**Final narration** (122 syllables, 30.1 s)

1. Which brings up the coolest puzzle of all: how can it write a grunge lullaby about a robot when no such song exists? (unchanged) — 30
2. Because it isn't looking up songs to copy—it learned what each word pulls the sound toward. (unchanged) — 22
3. Lullaby tugs toward a slow, rocking melody and a hushed voice; grunge tugs toward distorted guitars and heavy drums. (unchanged) — 30
4. Ask for both, and every single guess gets pulled both ways at once, landing somewhere brand new. (unchanged) — 21
5. Every shape comes from the same table; their order is one no recording has. — 19

**Phase A — the wall (lines 1 and first half of 2, 0–10.4 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "Which" | Full-frame dark field. A wall of recording cards, 4 × 3 large in view and more rows fading off above and below. Each card: a disc, a short wave, two or three description pills (`lullaby` `acoustic`, `grunge` `1993`, `jazz` `trio` …). Top centre: an empty search field. | Still, slow push in | Waves on the cards breathe. |
| "how can it write" | The nine prompt words drop into the field as the same nine pills the viewer knows from chapters 4–5. | Still | On "grunge" every card with a `grunge` pill gets a yellow outline and a small `grunge ✓ lullaby ✗` chip; on "lullaby" the lullaby cards get `lullaby ✓ grunge ✗`. |
| "when no such song" | No card carries both. Outlines fall away, cards dim, a red `0` lands at the right end of the field. | Still | The `0` stays as state. |
| "Because it isn't" | A red stroke crosses the field (existing beat). | Starts travelling down | The wall slides up and shrinks into a band across the top fifth of the frame and stays there, dim. |

**Phase B — one guess (second half of line 2 to line 5, 10.4–30.1 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "it learned" | Centre: the lullaby's real token columns (four chips each, real numbers) running in from the left, ending in one empty column with a yellow pulse. Above the empty column: 24 tiles from table 1 in a row, large, with a faint run of ticks at both ends standing for the rest of the 2,048. Over each tile a slate-blue odds bar. The nine word pills have travelled down from the search field and sit in a row above the bars; thin lines run from each word to the bars. | Settles; the empty column and the bars fill the middle two thirds | Bars sit at a neutral profile. |
| "Lullaby tugs" | `lullaby` pill turns yellow, its lines brighten. The bars re-form into profile L: five or six bars tall, the rest low. | Still | When the bars settle, a thin outline of profile L stays over them. |
| "grunge tugs" | `lullaby` back to slate, `grunge` yellow. Bars re-form into profile G: a different set of bars tall. | Still | A second thin outline, profile G, stays. Both outlines are now state. |
| "Ask for both" | Both pills yellow, both sets of lines bright. The solid bars move to a third profile that follows neither outline: some L bars and some G bars fall, a few bars that were mid-height under both rise highest. | Slow push to the bars | Outlines L and G stay so the difference is visible muted. |
| "landing" | One of the tall bars (not the tallest: chapter 4 said it picks one of the likely ones) flashes yellow; its tile's number becomes a chip and drops into the top of the empty column; three more chips fill the column under it. | Follows the chip down | The next empty column starts to pulse. |
| "Every shape" | Columns keep landing, faster. Each chip leaves from a tile of the same strip, so the strip visibly feeds the whole row. A guess counter runs up to `9,000`. | Pulls back and travels right along the row | The bars flicker to a new profile on every step. |
| "their order" | The finished row compresses into one long strip of chips and rises to the wall band. A scan line passes across the recording cards; each card's own short chip strip shows for an instant beside ours; none matches, no card lights. | Rises with the strip; frame now holds wall band on top, the lullaby's row under it | End state of the scene: the wall, our row beneath it, the red `0` still at the field. |

No "pulls toward" boxes, no instrument names on screen: the voice names the sounds, the picture shows the odds changing.

### all-the-music — dark for the loop, cream paper for the filing, two phases

**Final narration** (154 syllables, 38.0 s). The current first sentence ("Of course, a model only learns what those words do by listening to an enormous amount of music.") is cut: the loop now shows it, and its 26 syllables pay for the loop.

1. It learns those pulls the way the codec learned its shapes. — 12
2. Take one real recording and its description, turn it into tokens, and hide the next one. — 22
3. At first the model's odds are almost flat, so it misses. — 14
4. Then the real token comes out, and the model is nudged: after these words, that shape gets better odds. — 23
5. One nudge changes almost nothing. — 8 (chapter 3's sentence, word for word)
6. So it repeats at every token of every recording—billions of guesses. — 20
7. In a 2024 court filing, Suno put it plainly: its model was trained on tens of millions of recordings—essentially all the music files of reasonable quality on the open internet. (unchanged) — 55

**Phase A — one recording, one hidden column, one nudge (lines 1–6, 0–24.4 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "It learns" | From the end picture of `never-heard`: one card in the wall band (one of the lullaby cards that lit in the search) brightens and comes forward. | Rises to the wall and pushes in on that card until it is the largest thing in frame, left of centre | Our lullaby's row slides out of frame below. The strip of 24 tiles and the bars stay where they were; the bars drop to nothing. |
| "Take one real" | The card: disc, wave, description pills `slow` `acoustic` `lullaby` `soft voice`. The pills lift out and take the place of the nine prompt words above the bars. | Still | On "turn it into tokens" the card's wave runs through a small encoder mark and comes out as a row of four-chip columns, filling left to right across the centre. |
| "hide the next one" | A grey cover drops over the next column and everything to its right. | Pushes in on the covered column and the bars above it | The cover stays. |
| "At first" | The bars rise over the 24 tiles, almost level, jittering by a pixel or two. The lines from the description pills to the bars are hair-thin. | Still | On "misses" a yellow pick lands on one tile at random. |
| "Then the real token" | The cover lifts off one column: the real chips. The top chip's tile, five tiles away from the pick, gets a slate outline. A red bracket spans the gap from the picked tile to the real one. | Still | Red = the miss, and only here. |
| "the model is nudged" | A pulse runs from the real tile up the lines to the description pills. The real tile's bar rises by a few pixels; every other bar sinks by one. A thin outline marks where the bar was. | A loupe opens on the top of that bar | The loupe shows the gap between the old outline and the new top, magnified. |
| "One nudge" | Nothing new: the loupe holds on the small gap. | Still | Loupe on screen 4 s in total across lines 4–5. |
| "So it repeats" | Loupe closes. The cover runs right along the row: at each column a pick, a bracket, a nudge, each bracket shorter than the last; the bars over the tiles sharpen from level to a clear peak and the lines from `lullaby` thicken. Then every column of the row shows its bracket at once. | Slow pull back | The thick lines are the pulls of the last scene; they stay. |
| "of every recording" | The card returns to its place in the wall. Every card in the wall runs the same loop in miniature: red brackets blinking and shrinking over tiny chip rows. | Keeps pulling back: 12 cards, then hundreds, then cards as dots filling the frame | On "billions" a guess counter, top centre, passes `1,000,000,000` and keeps running. |

The 2,048 tiles never change during this phase: only bars and lines move.

**Phase B — the filing (line 7, 24.4–38.0 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "In a 2024" | The field of dots slides off the top as the camera tilts down onto a sheet of paper that fills the frame: the filing itself, cream paper, black type, header with the Suno mark, `COURT FILING`, and `Aug 2024` landing on the word "2024". | Tilt down from the dark field onto the page (a travel, no cut), then settles on the header | The page is the whole frame; no dark panel behind it. |
| "its model was trained" | The paragraph "…the tens of millions of recordings that Suno's model was trained on…" | Pushes in until that paragraph is a third of the frame high | A yellow highlighter stroke crosses "tens of millions of recordings" on the words "tens of millions". |
| "essentially" | The paragraph "…essentially all music files of reasonable quality that are accessible on the open Internet…" | Travels down the page to it | Highlighter crosses it as the voice reads; the first highlight stays visible at the top of the frame. |

No `tens of millions` pill and no counter over the page: the highlighted line of the real document is the number.

### the-labels — cream paper, full frame, one growing map

**Final narration** (114 syllables, 28.1 s; all three sentences unchanged)

1. Unsurprisingly, the labels that own much of that catalog—Universal, Sony, and Warner—sued both Suno and its rival Oodio in June 2024. (unchanged)
2. Since then, the map has split. (unchanged)
3. Warner settled, and in September 2026 Suno launched version 6—trained on licensed music from Warner, BMG, and Believe—and retired its older models, while Universal and Sony are still fighting it out in court. (unchanged)

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "Unsurprisingly" | The filing page shrinks to a small sheet at upper right. The same cream paper is now a desk-sized sheet filling the frame. Centre: the wall of recordings again, printed as a grid of ink discs, large. | Pulls straight back from the page | The filing sheet stays pinned at upper right as state. |
| "Universal, Sony, and Warner" | Three company cards with real logos land in a column on the left, one per name. About two thirds of the discs slide into three stacks beside them; a third of the grid stays in the middle, paler. | Still | Stacks stay beside their owners for the rest of the chapter. |
| "sued both Suno" | Suno's card lands at upper right, on top of the filing sheet's corner; Udio's card under it. Six red lines draw from the three labels to the two companies, with one `sued` tag between the two cards. | Still | `Jun 2024` lands on the word "June". |
| "Since then" | Nothing is deleted. | Travels up and left until Suno, the three labels and the space under Suno fill the frame; Udio and its lines leave by the frame edge | The three red lines to Suno stay. |
| "Warner settled" | Warner's red line turns blue; Warner's card and its stack slide down to the bottom row; `settled` tag on the line. | Still | Two red lines remain, from Universal and Sony. |
| "in September 2026" | A row of model boxes hangs under Suno: `v3.5` `v4` `v4.5` `v5` and an empty dashed slot. `Sep 2026` lands on "September". | Still | On "version 6" the slot fills solid yellow: `v6`. |
| "trained on licensed music" | `BMG` and `Believe` cards land in the bottom row on their names, each taking a stack from the pale unclaimed discs. Blue lines rise from Warner, BMG and Believe to `v6`, and discs travel along them into `v6`. `licensed` tag once, at `v6`. | Slow push toward `v6` and the bottom row | The disc flow keeps running. |
| "and retired" | `v3.5`–`v5` turn grey; `retired` tag under them. | Eases back to the whole map | Grey stays. |
| "while Universal and Sony" | The two red lines pulse; Universal's and Sony's stacks stay beside their cards, none of their discs move. | Still; whole map in frame | End picture. |

### Real and illustrative

- **Real:** the lullaby's token columns (the EnCodec run of the song); the tile waves if they are the table-1 tiles already drawn in chapter 3; the two quoted passages and the date on the filing; the company logos; the `Jun 2024` and `Sep 2026` dates and the model names, as the creator researched them.
- **Illustrative:** the recordings on the wall and their descriptions; the training recording's tokens; every odds profile (L, G, both, the flat start, the sharpened peak); which tile is picked; the size of the nudge; the guess counter beyond "billions"; the number of discs and the two-thirds split; the stacks given to BMG and Believe.

### START and END pictures

**START.** A full-frame dark wall of recordings, each card a disc with its wave and a few description words, with an empty search field top centre. The nine prompt words drop into the field and the wall answers with a red `0`.

**END.** A full-frame cream sheet with the whole dispute on it: Universal and Sony at left with their stacks of discs and two red lines to Suno, the model row under Suno with `v3.5`–`v5` grey and `v6` solid yellow. Along the bottom Warner, BMG and Believe feed discs up blue lines into `v6`, and Suno's filing sheet is pinned behind its card.

## 4. Durations

| Scene | Now | New | Syllables (new) |
|---|---:|---:|---:|
| never-heard | 28.0 s | 30.1 s | 122 |
| all-the-music | 17.1 s | 38.0 s | 154 |
| the-labels | 28.4 s | 28.4 s | 114 |
| **Chapter 6** | **73.5 s** | **96.5 s** | **390** |

Inside the 85–98 s budget. The 4.05 rate is the chapter's present average including the gaps between sentences (298 syllables in 73.5 s). If the recorded clips push past 98 s, cut `all-the-music` line 5 ("One nudge changes almost nothing.", 2 s) and let the loupe hold under line 6.

## 5. Truth check

| Line | True as said? |
|---|---|
| "Every shape comes from the same table; their order is one no recording has." | True. Every token is an index into the fixed tables; a run of 36,000 tokens matching a recording is not a thing that happens by chance. It does not claim the model can never repeat a passage it has memorised, and should not be stretched to. |
| "It learns those pulls the way the codec learned its shapes." | True as a likeness: both start from nonsense and are corrected in small steps against real music. It does not say "the same way", because the tasks differ. |
| "Take one real recording and its description, turn it into tokens, and hide the next one." | True for the open model drawn: it trains on music paired with text, tokenised by the frozen codec, predicting the next step. |
| "At first the model's odds are almost flat, so it misses." | True of an untrained model. |
| "Then the real token comes out, and the model is nudged: after these words, that shape gets better odds." | True: the correction raises the odds of the real token given the text and the tokens before it. |
| "One nudge changes almost nothing." | True; already in chapter 3. |
| "So it repeats at every token of every recording—billions of guesses." | True: tens of millions of recordings at thousands of guesses each is far past a billion. Gemini's "billions of nudges" was not true. |
| Cut: "more than a century of music" | Not used. It holds only on an assumed track length and count. |
| Picture: a "hybrid" shape winning | Not used. No such shape exists; replaced by three odds profiles. |
| Picture: tiles change during the model's training | Not shown. The codec is frozen; only bars and lines move. |
| Unchanged legal lines | Left as written. I could not check, from the files given, the September 2026 version 6 launch, the BMG and Believe licences, the retirement of the older models, or that Universal and Sony are still in court. Sentence 1 names Udio as sued and the last clause does not say against whom Universal and Sony still fight; the picture now keeps Udio out of frame by camera travel instead of deleting it, so it makes no claim either way. |
