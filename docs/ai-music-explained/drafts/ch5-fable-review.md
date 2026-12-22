# Chapter 5 review — "Steering with nine words"

## 1. Gemini's items

### Diagnoses, checked against the strips

| # | Gemini's diagnosis | Verdict | What the strips show |
|---|---|---|---|
| 1a | Cross-attention is a binary spotlight; no weights shown | **Overstated** | Rays already differ in thickness and each word has a small fill bar under it (403.7 onward). They are too small to read, and the yellow snap from word to word (robot → 90s → grunge → lullaby → asleep) dominates. The fault is "weights unreadable, no numbers", not "no weights". |
| 1b | Chapter 4's odds bars vanish; nothing shows how a word changes the pick | **Keep** | True: a `NEXT SLICE` wave box replaces the odds bars for the whole scene. This is the biggest gap. |
| 1c | The slice flips grunge → lullaby → asleep inside steps 4,222–4,226; label and ray disagree at 419.7 | **Keep** | True at 409.7 / 411.7 / 413.7. At 419.7 the ray is on `lullaby` and the tag reads `90s grunge`. Also 407.7: `90s` alone gives a flat line, which contradicts `90s grunge` = distortion eight seconds later (Gemini did not list this one). |
| 2 | "A compact list of numbers" is a wall of decimals; words clump on the language-model box; the grid pans away at once | **Keep** | True at 391.7 (pills piled up), 395.7–397.7 (9 × 6 decimals), 399.7 (already leaving). |
| 3a | `SPOKEN` is one row of chips, `SUNG` is four rows; a yellow chip covers the word `light` | **Keep** | True at 439.7–445.7. |
| 3b | Lyrics-in-order and the held note are never shown; only a box on `gone` in the last second | **Keep** | True (445.7 only). |
| 3c | The scene must say MusicGen does not sing | **Overstated** | It is a true fact, but the current narration never claims MusicGen sang. Saying it here opens "then what made our song?", which is the confession at 9:02. Not a picture fault. |
| 4 | `robot` fires a jagged wave, `asleep` a flat line: story words drawn as instruments | **Keep** | True at 405.7 and 413.7. |
| 5 | The music-model panel is a sliver at the right edge; about 10 s of the voice scene goes to a `?` box, a struck-out `+ voice add-on` and an empty lyrics box | **Keep** | True: 389.7–397.7, and 427.7–435.7 (8–10 s). |

### Expansions

| Gemini's item | Verdict | Reason |
|---|---|---|
| A. Opening: pull back from chapter 4's tape, red `X` on the link **and** a red `?` on the slot | **Change** | Chapter 5 must open on its own picture (the chapters join by a pan). Keep the one broken link; drop the `?` — two red marks are two events. |
| A. Lists as signed bars + number, so a column reads as a signature | **Keep** | Makes "list of numbers" readable muted and lets two lists be compared by eye. |
| A. "just like the codec summarized sound" + a summary badge for 3.3 s | **Drop the line, keep the callback in the drawing** | The list is drawn as the same object as chapter 3's summary; saying it costs 2.5 s and the badge is a set-up that lives 3 s and vanishes. |
| A. Zoom into `grunge`, neighbours `punk` / `distorted`, `lullaby` far away, map of dots | **Keep, shortened** | It is the answer to "why numbers". Lists are compared bar for bar first, then become dots, so the map is derived from the list and not a new set-up. |
| A. "Now each word has an address the music model can use" | **Drop** | Closing line that restates the previous one. |
| B. A share on every word, percentages summing to 100, shifting smoothly | **Keep** | True (one attention head; drawn as one) and it replaces the snap. |
| B. "weighted numbers bend the odds bars, boosting the shapes tied to those words" | **Change** | Skips the actual step. Cross-attention's output is the nine lists **mixed in those shares into one list**; that one list goes into the model and the odds move. I draw the mix. "Tied to those words" is left to chapter 6, which owns "it learned what each word pulls the sound toward". |
| B. "Zoom into the next slot:" said by the voice | **Drop** | The camera does it; the voice need not announce it. |
| B. Two real-audio pauses of 1.5 s | **Change** | Too short to hear and under the 3 s floor. The real passages play quietly under the two lines that name them; one 3 s pause follows where the song is heard alone. |
| B. Odds bars with wave tiles under them, a chip dropping into the column | **Keep** | The chapter 4 object returning; this is what connects words to tokens. |
| B. Two far-apart steps (5,820 and 6,940) for guitar and melody | **Keep** | Fixes the 80 ms flip. |
| C. "MusicGen only writes instruments, yet our lullaby has a singer" | **Drop** | See 3c. The creator's opening question stays word for word. Flagged in section 5 as the creator's call. |
| C. "Bark maps their timing" + a ribbon of "timing beats" | **Drop — invented mechanism** | Bark's first stage writes semantic tokens (what is being said), not a timing track. The creator's sentence "typed lyrics go in, and tokens representing a human voice saying them come out" is true as it stands and stays. |
| C. Ghost link from `robot falling asleep` to the lyric line | **Drop** | Asserts where the lyric came from; nothing we have supports it. |
| C. Cut the `?` / `+ voice add-on` strawman and the empty lyrics box | **Keep** | Frees about 8 s for the real mechanism. |
| C. Spoken and sung both drawn as the same chip columns | **Keep** | Fixes the 1-row / 4-row contradiction. |
| C. Style rail tinting the whole width vs a lyric beam marching left to right, sung words greying, the beam staying on `gone` | **Keep, on the chapter's own diagram** | Right idea. I put the lyric words into the same board as the nine words (a second row, same rays) instead of a new "rail" layout. |
| C. 1.8 s real vocal excerpt | **Change to 3 s** | The phrase needs its full length to be heard and for the held `gone` to read. |
| C. "It runs on the same codec tokens" | **Change to picture only** | True in kind (Bark uses EnCodec too, a different configuration). The drawing shows it; the creator's line "doesn't need a separate trick at all" already says it. |
| Factual note: nine words are really 11–13 T5 pieces of 768 numbers | **Keep as a small on-screen truth** | A `768` pill on the list, six cells drawn. No narration. |
| Factual note: stock MusicGen has a 30 s window | **True, outside this chapter** | It touches chapter 4's "look back across the whole song"; for the creator, not for this pass. |

## 2. What Gemini missed

- **The mix.** The viewer is told weights "bend" the odds but never sees what carries the words into the model. One list, mixed from nine, is the missing object.
- **Odds without the words.** A grey ghost of the odds bars before the mix arrives is what lets a muted viewer see that the words changed something.
- **The new look.** Gemini kept the cream margins, the white `PROMPT` card and the Bark card. The chapter is specified below as full-frame dark, one board.
- **One diagram.** Gemini's proposal has five set-ups (tape + card, grid, map, attention screen, spectrogram + rails). Below, everything happens on one board; the map and the Bark panel are places the camera visits and returns from.
- **Join to chapter 6.** The end picture should hold `grunge`, `lullaby`, `robot` and the sung line together, complete, with nothing in motion that needs resolving.
- **Who wrote the lyric.** A viewer who typed nine words sees six different ones being sung. I did not add a line (unverified for the tool that made this song). If the creator wants it, after the Bark sentence: "In an app like Suno, a language model writes those lyrics first, from the same prompt." (+5.7 s; would need the 3 s pause in `cross-attention` cut to stay in budget.)
- **`90s` on screen, "nineties" in the voice.** Keep `90s` as typed in the prompt; it already is that way.

## 3. Enhanced version

### The board (one picture for the whole chapter)

Full-frame dark navy with the faint grid, no cream anywhere. Top to bottom:

1. **Word row** (top fifth): the nine prompt words as pills, in order, evenly spread across 80 % of the width.
2. **Lists**: under each word, a column of six cells. Each cell is a signed bar left or right of a centre tick, with its number. A small `768` pill sits at the foot of the row (six drawn out of 768).
3. **Shares**: under each list, a horizontal share bar and a percent pill. Rays run from each list down to the centre.
4. **The mix** (centre of the frame): one list of six cells with a yellow outline, each cell a stacked bar whose segments are the words that contributed.
5. **Tape** (bottom third): columns of four chips running left from the centre; the **next slot** at centre, yellow outline. To its right, the **odds bars**: twelve bars, each with its wave tile underneath, a `2,048` pill at the end of the row. Under the tape, a thin strip of the lullaby's real wave with a playhead under the slot. Step counter pill bottom centre.

Flow reads downward: words → lists → shares → mix → odds → chip.

---

### `words-to-numbers` — 2 phases

**Final narration**

1. Wait—there's a catch. (unchanged)
2. Nothing we've built so far has any idea we asked for a grunge lullaby. (unchanged)
3. So before the music starts, our nine words go through a separate language model, which turns each word into a compact list of numbers. (changed: ends at "numbers")
4. Those numbers record what the word means.
5. So words that mean almost the same get almost the same list: grunge sits right beside punk and distorted, and a long way from lullaby.

Syllables: 4 + 21 + 33 + 9 + 32 = **99 → 24.4 s**

**Phase 1 — the board, unconnected (lines 1–3)**

| Starts on | On screen | Camera | Moves / state |
|---|---|---|---|
| "Wait" | START picture: tape writing in the lower third, odds bars flickering over the next slot, chips dropping in, counter running (`step 4,213 / 9,000`). Top: the nine words in the typed prompt box from chapter 1, large, centred. Nothing joins top and bottom. | Arrives by the pan from chapter 4, then still | Tape keeps writing |
| "Nothing" | A dashed link grows from the prompt box down toward the slot, stops halfway, its end turns red with a small `×`. | Still | Odds bars keep flickering, unaffected. The broken link stays until line 3. |
| "grunge lullaby" | `grunge` and `lullaby` turn yellow in the box. | Still | — |
| "So before" | The tape empties right to left, counter rolls back to `step 0 / 9,000`, odds bars flatten to an even grey row. The broken link fades. | Still | State: nothing written yet |
| "nine words" | The prompt box opens into the word row: the nine pills spread across the top. A thin gate bar tagged `T5` sits just under the row. | Still | Words pass through the gate left to right, 0.25 s apart |
| "compact list" | Under each word its six cells fill top to bottom as bars with numbers. `768` pill on "numbers". | Still | State: nine lists, complete, lit slate-blue |

**Phase 2 — inside one list (lines 4–5)**

| Starts on | On screen | Camera | Zoom reveals / moves |
|---|---|---|---|
| "Those numbers" | `grunge` and its list, central, a third of the frame high. | Zooms into the `grunge` column; the others slide off both sides | Bars and numbers readable at full size |
| "So words" | Two lists slide in at its right: `punk`, `distorted` (grey-blue pills: not in the prompt). | Still | Bars line up row by row with `grunge`; thin yellow ties join each matching pair of bars, top to bottom |
| "grunge sits" | The three lists shrink to three dots, each keeping its word, a finger-width apart. Dark field, no axes. | Eases back | Dot distance = how different the bars were |
| "a long way" | Far left: `lullaby` (yellow) with `gentle` and `hush` beside it. A thin measuring line stretches between the two groups. The other seven prompt words are yellow dots scattered between. | Travels left across the field, ending wide enough to hold both groups | State: map with both groups and the line; holds into the next scene's first words |

**Data.** Illustrative: all list values, the neighbours and distances. Real: `T5`, `768`. Set the six numbers so `90s` and `grunge` look alike and `lullaby` opposes them (today's grid is random).

---

### `cross-attention` — 3 phases

**Final narration**

1. Then, at every one of those 9,000 steps, the music model glances over at those nine words and decides which ones matter right now. (unchanged)
2. Each word gets a share of its attention.
3. It mixes the nine lists in exactly those shares, and the mix is what tilts the odds for the next token.
4. When the next slice is a distorted guitar, the model leans heavily on nineties grunge. (unchanged)
5. When the slow, rocking melody comes in, lullaby takes the wheel. (unchanged)
6. [pause 3 s: the real lullaby plays alone across a passage where the guitar gives way to the melody; the tape writes at real speed and the shares slide]
7. Researchers call this cross-attention, and it's how a handful of words can steer 36,000 tokens. (unchanged, moved to the end)

Syllables: 33 + 10 + 25 + 22 + 16 + 26 = **132 → 32.6 s, + 3 s pause = 35.6 s**

**Phase 1 — shares (lines 1–2)**

| Starts on | On screen | Camera | Moves / state |
|---|---|---|---|
| "Then" | The dots fly back up into their nine columns; the full board returns. | Pulls back from the map to the whole board | Tape starts writing, counter runs up from 0 and slows at `step 1,204` |
| "glances" | Nine thin rays rise from the next slot to the nine lists. | Still | All equal for half a second |
| "decides" | Rays take different thickness and brightness. | Still | — |
| "Each word" | Share bar and percent pill under every list: a 2, 90s 14, grunge 22, lullaby 31, about 2, a 2, robot 9, falling 7, asleep 11. | Still | Counter ticks one step every 0.5 s; on each tick the percents shift by a point or two. No word ever snaps to yellow alone. |

**Phase 2 — the mix and the odds (line 3)**

| Starts on | On screen | Camera | Zoom reveals / moves |
|---|---|---|---|
| "It mixes" | Centre of the board. A copy of each list slides down its ray, its bars scaled by its share (`lullaby`'s copy large, `a`'s almost nothing). The nine copies stack into one column: the mix. | Zooms to the band between the shares and the slot | Each mix cell is a stacked bar; the segments keep a tick of their word's position, `lullaby`'s segment yellow |
| "the mix" | Odds bars at right of the slot, shown first as a grey ghost outline (the odds with no words). The mix slides down into the slot's entry. | Drifts down to hold mix, slot and odds bars together | Bars leave their ghost outlines: four rise, the rest sink. The outlines stay as the comparison. |
| "next token" | The chip under one of the tall bars (`1,409`) lifts off and drops into the top place of the slot. | Still | State: mix, moved odds, one chip placed |

**Phase 3 — two moments of the real song (lines 4–7)**

| Starts on | On screen | Camera | Moves / state |
|---|---|---|---|
| "When the next" | Counter spins to `step 5,820`; the real-wave strip under the tape scrolls to a guitar passage. Real passage plays quietly under the voice. | Back to the whole board | — |
| "leans heavily" | Shares slide: 90s 29, grunge 41, lullaby 9, robot 7, asleep 6, falling 5, about 1, a 1, a 1. The mix refills, mostly `grunge` and `90s` segments. | Still | Odds: the jagged wave tiles rise past their ghosts, smooth ones sink; a jagged chip drops in |
| "When the slow" | Counter to `step 6,940`; wave strip scrolls to a melody passage, which plays quietly. | Still | — |
| "lullaby takes" | Shares slide: lullaby 52, asleep 12, grunge 9, falling 9, robot 8, 90s 6, about 2, a 1, a 1. | Still | Odds flip: smooth tiles up, jagged down; a smooth chip drops in |
| pause 3 s | Song alone at full level. The tape writes at real speed (50 columns a second, streaming), the shares slide continuously between the two states. | Still | The first time the viewer sees it run and not step |
| "Researchers" | Pill `cross-attention` beside the rays, on its word. | Starts pulling back | — |
| "36,000" | The tape shrinks into the complete ribbon of the song, the book of tokens from chapter 3, counter reads `36,000` on the word. The nine words and their rays stay above it, now over the whole song. | Pulled fully back | State: nine words over the whole book |

**Data.** Real: the two song passages (audio, wave strip, and the chip numbers written at those passages, from the EnCodec run). Illustrative: every share, the mix values, which bars rise, step numbers. If the song has no passage where guitar gives way to melody, cut line 6 (the chapter drops to 89 s).

---

### `the-voice` — 3 phases

**Final narration**

1. Now, you heard a singer in our lullaby, so you might be wondering: where does that voice come from? (unchanged)
2. Turns out a voice doesn't need a separate trick at all. (unchanged)
3. Suno's open speech model, Bark, shows the idea clearly: typed lyrics go in, and tokens representing a human voice saying them come out. (unchanged)
4. A singing voice is just more tokens, steered by the lyrics the same way. (unchanged)
5. The difference is timing: style words pull on every step, lyrics take turns, and a held note keeps one word in charge.
6. [pause 3 s: the real sung line "Oh the white light has gone" plays alone]

Syllables: 24 + 14 + 36 + 17 + 27 = **118 → 29.1 s, + 3 s pause = 32.1 s**

**Phase 1 — the voice is already in the tape (lines 1–2)**

| Starts on | On screen | Camera | Zoom reveals / moves |
|---|---|---|---|
| "Now, you heard" | The wave strip under the ribbon opens upward into the song's real spectrogram, filling the lower two thirds. The vocal band lights yellow in its three phrases; a playhead crosses them. | Still, whole board | Word row stays on top, dimmed to 50 % |
| "where does" | The first phrase. | Zooms into the first vocal phrase until it fills the lower two thirds | — |
| "Turns out" | The phrase's slices drop out of the spectrogram into columns of four chips directly beneath it: the same chips, the same four rows, real numbers. No second lane, no add-on. | Still | Columns fall left to right in 2.5 s. State: phrase and its columns, stacked. |

**Phase 2 — Bark (line 3)**

| Starts on | On screen | Camera | Moves / state |
|---|---|---|---|
| "Suno's" | Left of the phrase, on the same dark field: a model block carrying the real Bark / Suno mark and a `2023` pill. | Pans left until Bark is at centre-left and the phrase is still half in frame at right | — |
| "typed lyrics" | Six word pills type in at Bark's left edge: Oh · the · white · light · has · gone. | Still | Pills enter Bark one after another |
| "tokens" | Chip columns come out of Bark's right side in six short bursts, one per word, each burst under a small copy of its word. | Still | State: a spoken row of chip columns, short |

**Phase 3 — lyrics take turns (lines 4–6)**

| Starts on | On screen | Camera | Moves / state |
|---|---|---|---|
| "A singing voice" | The spoken row rides right and parks above the lullaby's sung columns. Same six words, the sung row about three times longer; a yellow pitch line runs over the sung row. | Pans back right to the phrase, Bark leaves at left | — |
| "steered by" | The six lyric pills rise to the top and sit as a second row under the nine words. Rays from the slot now reach both rows. | Pulls back to the whole board | Spoken row fades out |
| "style words" | Playhead steps through the phrase. All nine style rays stay lit, steady, the whole time. | Still | — |
| "lyrics take turns" | One lyric ray lit at a time: Oh → the → white → light → has. A word that has been sung turns grey. | Still | Columns fill under the playhead |
| "a held note" | The ray stays on `gone` while the pitch line runs flat and column after column lands under it; a `46 slices` pill counts up. | Still | `gone` stays yellow |
| pause 3 s | The real phrase plays; the playhead runs it once at real speed, the lyric words lighting in turn. | Eases back the last few percent to the END picture | — |

**Data.** Real: spectrogram, the vocal phrase's audio, its chip numbers, the pitch line, the length of `gone`. Illustrative: Bark's output chips (Bark's own codec stacks eight tables at 75 slices a second; drawn as the viewer's four-chip columns), the lyric rays, `46`. Optional and better: run Bark on the line and play its spoken result under "saying them come out".

---

### START and END pictures

**START.** Full-frame dark: the tape writes itself across the lower third with odds bars over the next slot and the counter running, the nine words sit large in their typed box at the top. Nothing joins the two.

**END.** The whole board, complete: the nine words with their lists and steady rays, the six lyric words in a second row with `gone` lit and the rest grey, the tape of four-chip columns below with the real spectrogram and its yellow voice band underneath. `grunge`, `lullaby`, `robot` and the sung line are all in frame for chapter 6's first sentence.

## 4. Durations

| Scene | Now | New |
|---|---:|---:|
| `words-to-numbers` | 17.2 s | 24.4 s |
| `cross-attention` | 24.9 s | 35.6 s |
| `the-voice` | 22.3 s | 32.1 s |
| **Chapter** | **64.4 s** | **92.1 s** |

Budget is 80–95 s. Gemini: 90.1 s. First cut if needed: the 3 s pause in `cross-attention` (89.1 s).

## 5. Truth check

| Line | True as said? |
|---|---|
| "…which turns each word into a compact list of numbers." (shortened) | True. MusicGen uses a frozen T5 encoder. Dropping "the music model can actually understand" removes the one loose part (T5 never saw audio; MusicGen learns to read its output). |
| "Those numbers record what the word means." | True for a text encoder's output. |
| "Words that mean almost the same get almost the same list: grunge sits right beside punk and distorted, and a long way from lullaby." | True as a property of such encoders. The named neighbours are illustrative; I did not measure them in T5. |
| "Each word gets a share of its attention." | True. Real models have many heads and layers; drawn as one. |
| "It mixes the nine lists in exactly those shares, and the mix is what tilts the odds for the next token." | True: cross-attention outputs a weighted sum of the word vectors (after a learned projection), which is added to the model's state before the odds are computed. |
| "leans heavily on nineties grunge" / "lullaby takes the wheel" (unchanged) | The creator's lines. The mechanism is true; which word leads at which moment is illustrative. |
| "Suno's open speech model, Bark… tokens representing a human voice saying them come out." (unchanged) | True. Bark is published as text-to-audio and is mainly speech; "speech model" is fair. It goes text → semantic tokens → EnCodec tokens. |
| "A singing voice is just more tokens, steered by the lyrics the same way." (unchanged) | True in kind. Bark feeds text as a prefix and not through cross-attention; both are attention over the words. |
| "Style words pull on every step, lyrics take turns, and a held note keeps one word in charge." | True as behaviour of lyric-conditioned token models (OpenAI's Jukebox showed attention moving along the lyrics in order). How Suno's closed model does it is not public. |

Not changed, for the creator:
- MusicGen's released models were trained with vocals removed and do not sing. The narration never says they do, and the confession at 9:02 covers what made the lullaby. Gemini's "MusicGen only writes instruments" is true but lands 100 s before that confession.
- Stock MusicGen looks back 30 s, not the whole song (chapter 4).
- "9,000 steps" and "36,000 tokens" are right for 3 minutes at 50 slices and 4 tables.
