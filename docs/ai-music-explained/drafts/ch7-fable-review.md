# Chapter 7 "Back to sound" — review of Gemini's proposal and enhanced version

## 1. Gemini's items

### Diagnoses, checked against the strips

| # | Gemini's diagnosis | Verdict | What the strips show |
|---|---|---|---|
| 1 | "Layer by layer, it stretches" is named, not shown; pyramid labelled ×2/×2/×2; `50 / s` sits beside layer 1; breaks chapter 8 | **keep** (one detail overstated) | 529.6 s: the funnel does read ×2 · ×2 · ×2. 531.6–537.6 s: four lanes drawn one after another, each a separate, more jagged line; nothing shows one point becoming many. `50 / s` is pinned to layer 1. The "under 3 s" complaint is overstated: each lane is drawn in about 2 s but stays on screen. |
| 2 | Four tokens → four shapes → one summary is "completely skipped" | **overstated** | True that nothing between 527.6 and 531.6 s shows a lookup. But chapter 3 already said and showed the adding ("adds the match on top"), so only the reverse lookup is missing: one sentence, not a phase. The 4-rows-in-the-book next to `layer 1–4` collision is real and worth fixing. |
| 3 | Diffusion cleans "in under 2 s" and is finished before its audio pause; clip-art image strip | **keep** (number off) | Static is full at 559.6 s, two of six step dots at 561.6 s, six of six and clean at 563.6 s: about 4 s, not under 2. Substance holds: at 565.6–569.6 s the grid is already clean and still while the pause plays, with the `IMAGE GENERATOR` strip under it. |
| 4 | Why diffusion still needs a decoder is asserted; the picture contradicts it | **keep** | 563.6–569.6 s shows a sharp, finished spectrogram; "compressed" is never visible. 571.6–573.6 s: a small decoder icon and a wave that appears in about 2 s. Nothing of the stretching is left on screen for chapter 8. |
| 5 | Composition: narrow centre column, 8 s replay of left-to-right writing, three mini cards along the top | **keep** | 529.6 s: book and funnel in a centre column, both side thirds empty. 543.6–549.6 s: token writing replayed over a static Gemini card. 555.6–573.6 s: three small cards pinned to the top edge. |

### Expansions

| # | Gemini's expansion | Verdict | Reason |
|---|---|---|---|
| A | Reverse lookup and sum, 4 chips facing four 2,048-tile tables | **change** | Keep the idea, at the size of two short sentences. Draw the tables outside the funnel (they are not part of the stretching) so the four tables and the four layers can never be confused. Drop the speaker entering, leaving and re-entering: it stays in one place as state. |
| B | Four stretching layers: "drops evenly spaced gaps and smooths a learned curve across them" | **change** | Keep ×8 · ×5 · ×4 · ×4 and one → few → all on the first layer. Replace the mechanism: a transposed convolution does not smooth; every point stamps the same learned pattern at a fixed step and overlapping stamps add. A layer that truly smoothed would leave no spikes, so "smooths" undercuts chapter 8. Keep each layer as a row that stays (the funnel fills), instead of subdividing one curve in place: chapter 8 needs the layers readable. Drop "adds midrange, then guitar and vocal harmonics" per layer: invented. |
| C | Six denoising passes, new sentence "Pass by pass, the whole verse-and-chorus shape appears together, then chords and melody sharpen", loupe zoom | **change** | Keep: no cursor, every cell changing at once, the last passes landing inside the audio pause, the image strip and the top mini cards gone. Drop the new sentence (5 s for an order of emergence that is a picture choice, not a known fact about this model) and the loupe. Keep the creator's diffusion sentence word for word: Gemini reworded a sentence that works ("block" → "grid", "much like" → "like") for no gain. Pause stays 2.2 s. |
| D | "Yet even diffusion can't sculpt eight million raw numbers. It cleans a compressed map—dozens of slices a second" plus a struck-through number ribbon | **change** | "Can't" is false as said (diffusion on raw waveforms exists) and "dozens of slices a second" is an unpublished figure for Lyria. The ribbon is a 3 s prop with a red strike on something that is not a fault. Keep the point: what is cleaned is compressed. Make it visible from the first frame (the grid is coarse cells) and say it in one sentence with a word the viewer owns: summaries. |
| D end | Decoder "frame locks around the coarse slices", ticks glow | **change** | The chapter must end on the shared funnel drawing with its layers, because chapter 8 opens on it. The camera travels back to the same funnel from scene 1. |
| Leave alone | Opening lines, the 3 s lullaby pause, the confession, the two-scene shape | **keep** | Agreed. One change: the red ✕ on the speaker and on the book-to-song link go (red is for faults); silence is a flat line and a still cone, and the retired book turns grey. |
| Time | 82.7 s | **keep range** | Mine is 84.2 s by the same sum, spent differently: more on the stamp, less on diffusion. |

## 2. What Gemini missed

- **The look change.** Its beats still shuffle panels in and out (speaker in, out, in; book "glides off top-left"; ribbon unfurls and retracts). The chapter should be one full-frame dark diagram the camera moves over.
- **The chapter's point is "two ways to write, one way back to sound".** The picture should show two sources wired into the *same* funnel. That is what lets chapter 8 say the fingerprint is in every track.
- **"Smoothing" versus the comb.** See B. The fixed step has to be the thing the viewer remembers; smoothing is the wrong thing to remember.
- **Where the tables sit.** Lookup and sum happen before the decoder's layers. Tables above the funnel mouth, layers inside the yellow outline.
- **What the cleaned grid is.** A grid of summaries, the same object that drops into the funnel in scene 1. Gemini reveals "coarse columns" only by a late zoom into something that looked like a spectrogram.
- **The sound in the pause.** A latent grid cannot be heard without a decoder, so hiss turning into melody is sound design. Fine, but it should be treated as illustrative.
- **Join from chapter 6.** A pan off the cream label map onto the dark field; Gemini wrote "travel/dissolve".
- **Company marks.** A full cream card mid-chapter would break the dark film; Gemini and Lyria come back as small boxed logo tags on the dark field.

## 3. Enhanced version

### The one picture

A single dark field (navy, faint grid), wider than the frame. The camera frames parts of it.

- **Top left: the book.** The token grid as now (pages of four rows), about 45% of the frame wide when the whole diagram is in view.
- **Top centre: the tables.** Four small grids of wave tiles in a column, table 1 on top, each the chapter 3 table drawing at small size. They sit above the funnel mouth, outside its outline.
- **Centre: the decoder.** The shared drawing: dark funnel, yellow outline, narrow at the top, wide at the bottom. Inside, five horizontal rows: row 0 at the mouth, rows 1–4 below, each wider and denser. Under each of rows 1–4 a thin ruler of ticks, one tick where each stamp is set down.
- **Bottom: the wave lane**, leaving the funnel's wide end and running right to **the speaker** (bottom right). Both are there from the first wide view.
- **Under the book (scene 2): the diffusion grid**, the same width as the book, wired to the same funnel mouth by its own line.

---

### Scene `back-to-sound`

**Final narration** (175 syllables = 43.2 s, plus 3 s pause = **46.2 s**)

1. Alright, back to our lullaby. (unchanged)
2. Once the 9,000th guess is locked in, we still only have a silent book of 36,000 tokens. (unchanged)
3. So we hand them to that decoder from earlier. (unchanged)
4. First, each column of four tokens pulls its four shapes out of the tables.
5. Added up, they make one summary a slice: fifty a second.
6. Then the decoder's first layer takes each of those points and stamps a small learned pattern in its place: eight new points for every old one, so fifty a second becomes four hundred.
7. The next three layers do the same with five, four and four: 2,000, 8,000, 32,000 numbers a second.
8. And in every layer, those stamps land evenly spaced.
9. Now it's a real wave that can move your speakers.
10. `[pause 3 s: our lullaby plays again, with no words over it]` (unchanged)

Line 8 is the hand-off to chapter 8 ("evenly spaced spikes"). If the chapter must lose time, it is the only line that can go (3.2 s), because the picture carries it too.

**Phase 1 — the silent book (0–11.6 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "Alright" | The cream label map of chapter 6 slides out of frame; dark field takes over. The book, full frame, its last columns filling. | Pan right and down off the paper onto the book. No cut. | Columns fill left to right. |
| "9,000th" | The last column locks yellow. Pill `9,000`. | Holds. | Yellow column stays. |
| "silent book" | Whole diagram: book top left, funnel centre (outline dim), wave lane a flat dashed line, speaker cone still and grey. | Pulls back to the full diagram. | Pill changes to `36,000` on its word. Flat lane and still cone are the "silent" state; no red cross. |
| "So we hand" | Funnel outline lights yellow. One column of four chips lifts out of the book, yellow. | Follows the column right, pushing in on the tables and the funnel mouth. | Book stays, top left, a gap where the column was. |

**Phase 2 — four tokens, one summary (11.6–19.8 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "First, each column" | The four chips stacked, numbers readable (top chip `1,409`), each level with its own table. | Tables and mouth fill the frame. | Chips settle beside their tables. |
| "pulls" | In each table one tile lights yellow and slides out to the right: four wave shapes in a column, big and broad at the top, tiny at the bottom. | Holds. | Tables dim, lit tile stays marked. |
| "Added up" | The four shapes slide onto one another and become one shape: the summary, as drawn in chapter 3. It drops through the mouth and lands as one bright stem on row 0. | Tilts down to the mouth. | The reverse of chapter 3's peeling apart. |
| "fifty" | More columns follow at speed; row 0 fills with stems, wide apart, evenly spaced. Pill `50 / s` on the word. | Eases back to show row 0 across the funnel's narrow top. | Row 0 stays lit. Tables stay above the mouth, dim. |

**Phase 3 — the stretch (19.8–40.5 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "Then the decoder's first layer" | Rows 0 and 1 only. Three stems of row 0, far apart. Row 1 empty, its ruler faint. | Pushes in until three stems span the frame. | — |
| "stamps" | The middle stem presses down: a small pattern of points (yellow, 16 points wide, its height scaled by the stem) appears on row 1 under it. | Holds. | One, slowly (about 3 s). |
| "eight new points" | Under row 1, eight ruler slots count off from the stem to its neighbour. Pill `×8` on the word. | Holds. | Then the left and right stems stamp. Where two stamps overlap, the points add and rise. A tick stays on the ruler under each stem. |
| "so fifty" | The stamping runs along the whole row, left to right. Pill `50 / s` → `400 / s` on "four hundred". | Pulls back to the full width of rows 0–1. | Stamps cool from yellow to slate blue. Ruler ticks stay. |
| "The next three layers" | Rows 2, 3 and 4 fill one after another, each stamped from the row above. Pills `×5`, `×4`, `×4` on "five, four and four"; `2,000`, `8,000`, `32,000 / s` on their words. Row 4 is the real wave. | Pulls back and down, following the funnel as it widens: this is why it is a funnel. | A cascade: each row takes about 3 s, starting about 1.5 s after the one above. Every row stays. |
| "And in every layer" | All four rulers pulse yellow once, top to bottom: equal steps in each row, finer row by row. | Whole funnel, central, about 70% of frame height. | Ticks stay softly lit. This frame is the one chapter 8 points back at. |

**Phase 4 — sound (40.5–46.2 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "Now it's a real wave" | Row 4 runs out of the funnel's wide end into the wave lane; the dashed line becomes the live wave. Speaker cone turns yellow and moves; slate-blue rings. | Pulls back to the whole diagram. | — |
| pause 3 s | The lullaby plays. Wave lane scrolls, a yellow column travels along the book in time, data flows down the funnel rows. | Slow drift, no hold. | Play time pill `▶ 2:05` counts up. |

---

### Scene `the-other-way`

**Final narration** (145 syllables = 35.8 s, plus 2.2 s pause = **38.0 s**)

1. Now, I owe you one honest confession. (unchanged)
2. Not every AI music model writes left to right like this—and the one that actually made our lullaby doesn't. (unchanged)
3. A rival family called diffusion—used by Google's Lyria, the model inside Gemini—starts with a full three-minute block of pure static and cleans the whole song out of the noise all at once, much like an AI image generator. (unchanged)
4. `[pause 2.2 s: static cleans into a second of melody]` (unchanged)
5. And what comes out is not a wave: it's summaries, the compressed kind our codec makes.
6. So even there, once the compressed song is ready, a decoder still has to stretch it back into sound. ("Yet" → "So"; otherwise unchanged)

**Phase 1 — not this way (0–9.9 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "Now, I owe you" | Music ducks. The book again; under it the real song's spectrogram strip with a small boxed Gemini logo tag. Funnel visible at the right edge, dim. | Travels up and left from the whole diagram to the book. | Speaker and wave lane leave frame by the camera move only. |
| "Not every" | A white arrow sweeps left to right along the book; columns flash in writing order behind it. | Holds. | One sweep, about 3.5 s. No replay of token-by-token writing. |
| "and the one" | A thin line draws from the book down to the tagged song. | Holds. | — |
| "doesn't" | The line breaks and greys; the book turns grey. | Starts drifting down toward the space under the book. | Book stays in place, retired grey. No red. |

**Phase 2 — all at once (9.9–26.9 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "diffusion" | Yellow term pill `diffusion` on the word. An empty grid frame draws under the book, same width: coarse cells, about 96 across and 16 down, each cell clearly visible. | Pushes in until the grid is central and about 80% of frame width; grey book a thin band above. | The song strip slides up into the grid frame's corner as a tag. |
| "Google's Lyria" | Boxed Lyria logo tag joins the Gemini tag. | Holds. | Tags stay. |
| "starts with" | Every cell fills with static at once and flickers. Ruler `0:00 — 3:00` under the grid on "three-minute". | Holds. | No cursor, no arrow anywhere: the contrast with the sweep 10 s earlier. |
| "and cleans" | Pass 1 to pass 4: at each pass every cell from 0:00 to 3:00 changes in the same instant, a little less random each time. Six step dots, four filled by "generator". | Very slow push. | Each pass about 1.3 s; the cleaning is one event of about 7 s. |
| pause 2.2 s | Passes 5 and 6 land with the sound: hiss giving way to a second of the lullaby. The grid settles; cells are still chunky. | Holds. | Six dots filled. |

**Phase 3 — the same decoder (26.9–38.0 s)**

| Starts on | On screen | Camera | Moves / stays |
|---|---|---|---|
| "And what comes out" | The clean grid, close: a few dozen big cells fill the frame. One column lights yellow. | Pushes into the grid. | — |
| "summaries" | The yellow column lifts out and becomes the summary shape from scene 1, the same drawing. | Holds 1 s, then follows it. | The summary travels right along the grid's own line toward the funnel mouth. |
| "So even there" | The funnel, the same drawing, rows empty, ticks faint. The `×8 ×5 ×4 ×4` and rate pills are gone: those are MusicGen's numbers. | Arrives on the funnel, central and large. | Summaries stream in from the left and fill row 0. |
| "stretch" | Rows 1–4 stamp down in one cascade, the scene 1 motion in 4 s. Ruler ticks light yellow row by row. The wave leaves the wide end. | Slow pull back, funnel stays central. | Ends moving: data flowing down the rows, ticks softly lit. |

---

### Real and illustrative

**Real:** the token grid's values (the song through EnCodec); the four tokens of the chosen column (the chapter 3 slice, `1,409` on top); the wave in row 4, in the wave lane and in the playback; the song's spectrogram strip; the Gemini and Lyria logos; the multipliers 8, 5, 4, 4 and the rates 50 → 400 → 2,000 → 8,000 → 32,000.

**Illustrative:** the tile shapes pulled from the tables and the summed summary; rows 0–3 inside the funnel (in the real decoder each point there is a list of numbers, drawn as one); the stamp pattern (16 points wide is the true width for ×8; its shape is drawn); the diffusion grid's size, its cell values (a coarse mosaic of the real spectrogram stands in for a grid we cannot see), the six steps and the order things clean in; the hiss-to-melody sound; everything inside the funnel in scene 2 (Lyria's decoder is not public).

### Start and end

**START picture.** The camera pans off chapter 6's cream label map onto the dark field and lands on the book of tokens filling the frame, its last column about to lock. No sound source is on screen yet.

**END picture.** The decoder funnel, central and largest, yellow outline, its four stretched rows filled and each row's evenly spaced ticks softly lit, the wave running out of its wide end. Small at the top left, the grey book and the clean diffusion grid are both wired into its mouth.

## 4. Durations

| Scene | Now | New (4.05 syll/s) |
|---|---:|---:|
| `back-to-sound` | 22.7 s | 46.2 s (175 syll = 43.2 s + 3 s) |
| `the-other-way` | 31.6 s | 38.0 s (145 syll = 35.8 s + 2.2 s) |
| **Chapter 7** | **54.3 s** | **84.2 s** |

Inside the 70–85 s budget, at its top. The same sum puts today's chapter at 58.1 s against 54.3 s recorded, so the recorded chapter should land near 79 s.

## 5. Truth check

| Line | True as said? |
|---|---|
| "each column of four tokens pulls its four shapes out of the tables. Added up, they make one summary a slice: fifty a second." | True. The four codebook entries are summed into one vector per frame, 50 frames a second. It happens just before the decoder's layers, which is why the tables are drawn outside the funnel. |
| "the decoder's first layer takes each of those points and stamps a small learned pattern in its place: eight new points for every old one" | True for a transposed convolution with stride 8: every input sets down the same learned kernel, 8 outputs per input, overlapping kernels add. Simplified: each point is really a list of numbers, and ordinary layers sit between the stretching ones. |
| "fifty a second becomes four hundred" | True (50 × 8). |
| "The next three layers do the same with five, four and four: 2,000, 8,000, 32,000 numbers a second." | True for MusicGen's 32 kHz EnCodec: ratios 8, 5, 4, 4 (8 × 5 × 4 × 4 = 640). The brief's "8·5·4·2 = 640" is an arithmetic slip (that is 320, the 24 kHz model), and today's funnel reads ×2 · ×2 · ×2. Gemini caught both. |
| "in every layer, those stamps land evenly spaced" | True: one stamp every stride, always. This is the cause the Deezer paper gives for the spikes. |
| "what comes out is not a wave: it's summaries, the compressed kind our codec makes" | True of latent diffusion: it produces a compressed representation from an autoencoder, with no table lookup. It rests on the creator's existing claim that Lyria in Gemini is diffusion, which I could not verify from these files. |
| "So even there … a decoder still has to stretch it back into sound." | Follows from the line above; same dependency. |
| Gemini: "even diffusion can't sculpt eight million raw numbers" | Not true as said; dropped. |
| Gemini: "dozens of slices a second" | No published figure for Lyria; dropped. |
| Gemini: "smooths a learned curve across them" | Misleading; replaced by stamping. |
| Gemini's fact note: "Lyria 3 / 3.5 / 4 model cards confirm latent diffusion" | Not verifiable here; the version names may be invented. Not used. |
| Chapter 8 hand-off | Gemini's caution stands: the Deezer result is about transposed-convolution decoders and was shown on open codecs, Suno and Udio. Scene 2 shows the stretch in Lyria's decoder as the same motion without numbers; whether our own Gemini-made lullaby carries the spikes is not established by anything in this folder. |
