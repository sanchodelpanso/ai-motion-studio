# Chapter 3 ("Sound becomes an alphabet"): review of Gemini's proposal and the enhanced version

Chapter 3 grows from 132 s to about **181 s**. The narration of `the-codec` is unchanged; the other four scenes are rewritten. No scene is added.

## 1. Gemini's items

### Diagnoses, checked against the strips

| Gemini's diagnosis | Strips | Verdict |
| --- | --- | --- |
| Rank 1: the table is `empty` at 222–224 and full by 226–228; `ERROR` is tall at 238 and near zero at 240 with one `nudge`; one table after four; an unexplained token grid | All visible as described | **Keep.** The "4-second near-static hold" at 240–244 is overstated: the wave still moves, but nothing new happens. |
| Rank 2: `summary` pops in with no mechanism; the scan and `closest match` take 4 s; the camera goes out, in, out (180–188) | All visible | **Keep.** |
| Rank 3: tables 2–4 arrive in 6 s (204–210); all thumbnails look alike; the speaker tags at 196 and 218 are brief, far apart, and the playhead runs over a 20 ms slice | All visible | **Keep**, with one correction: the leftover does shrink on screen (202 → 210). What is missing is the addition that causes it. |
| Rank 4: 128 s squeezes the spectrogram, not the ribbon; 640 is never tied to 1/50 s; the 200-token grid lasts about 2 s; 252 s is three-quarters empty; `36,000` appears unanchored | All visible | **Keep.** The 128 s frame also contradicts chapter 2's new ending, where the song does not squeeze. |
| Rank 5: `tokens` is labelled at 132 s, 54 s before the word is defined; hard cuts at 152→154 and 244→246; no visible change at 44,100 → 32,000 | Label and the unchanged ticks are visible | **Keep**, but the two "hard cuts" cannot be confirmed from frames 2 s apart. Treat them as transitions to check. |

### Expansions

| Item | Verdict | Why |
| --- | --- | --- |
| A. Encoder funnel, 640 → summary | **Keep, change** | The funnel is true (four squeezing stages) and names the encoder, which makes "its other half, the decoder" land later. Drop "capturing pitch, texture, and loudness": the summary's numbers have no such meanings. Put `128 numbers` on a pill and leave it out of the voice. |
| A. Rejected shapes before the match | **Keep, change** | Showing two misses and then the fit is the right proof. The 2.5 s stop on shape 904 breaks the 3 s rule, and the loupe docked beside the summary puts the subject off-centre. Zoom into the table and overlay the summary on each shape. |
| A. "tile number 1,409" | **Change** | The narration uses three names for one thing: entry, tile, sound shape. Use "shape" only; chapter 4 says "sound shapes". |
| B. Audio proof with one table, then four | **Keep, change** | It is the most convincing beat in the chapter. Gemini criticises the 22 s gap between the two clips and then proposes about 26 s. Play one table early as the problem, then at the end play the same passage starting on one table and switching to four mid-phrase. |
| B. "Hollow and muffled" | **Drop** | The voice describes a sound nobody has checked, and the viewer hears it anyway. |
| B. Spectrogram with a blank upper half | **Change** | The four tables are not frequency bands, so a blank top half is invented. Draw the real spectrograms of the two real renders. |
| B. Zoom into table 2, `1,409 + 832` stacking | **Keep** | This is the missing cause of the shrinking leftover. Tables 3 and 4 need one continuous move, since "a third time, and a fourth" is under 3 s. |
| C. Start from noise, one nudge, then millions | **Keep, trim** | Right structure (one → all). Cut from 43 s to about 39 s. Change "pure random noise" to "nonsense": EnCodec seeds its tables from the first batch, so they are meaningless but not random static. Change "until the rebuilt copy matches the original": it never matches exactly, and chapter 8's fingerprint depends on that. Drop `ERROR 94%`: use the bar alone. |
| C. Four token chips in place of the 4×5 grid | **Keep** | Ties the training loop to `leftovers`. |
| D. `50 × 4`, "a hundred and sixty times shorter" | **Keep** | True for 32,000 → 200. |
| D. Return to chapter 2's frame, `?` → `36,000` | **Keep** | This is the payoff of chapter 2's last frame. |
| D. Ribbon stepping through `5,760,000 · 32 kHz` | **Drop** | A third large number for no gain. The ribbon runs 7,938,000 → 36,000. |
| `the-codec` fixes (open on chapter 2's frame, unlabelled chips, zoom through the box, thinner ticks) | **Keep** | No re-voice needed. |

### Factual claims

- **Each table is separate (4 × 2,048 = 8,192 entries).** True, and worth fixing: "those two thousand forty-eight sound shapes" in `how-it-learns` is wrong for four tables.
- **Entries are 128-number vectors in the summary's space, not 640-sample waves, and the leftover is subtracted there.** True. Gemini then leaves `leftovers` as a wave-domain "stand-in". That is avoidable: draw the summary as a curve through its numbers, draw each shape the same way, and label the white curve in `leftovers` as the summary. Then the picture is the real mechanism, and the viewer needs no extra term.
- **Training moves the encoder, the tables and the decoder together.** True. One clause covers it. Straight-through estimation, the mel loss and the discriminator are not needed by a general viewer.
- **"Pulling the chosen shapes closer to the real sound."** Close: each chosen shape moves toward the summaries it was matched to. Worded that way below.
- **32 kHz, 640, 50, 2,048, 4, 200, 36,000, the dates and names.** All correct. The notes on the 30 s training window, stereo MusicGen and SoundStream stay off screen.
- **Chapter 4 and 7.** Gemini takes nothing from chapter 4. The audio clips use the decoder before it is named, which the current cut already does; the decoder's stretching stays in chapter 7.

## 2. What Gemini missed

1. **Why four small tables beat one big one.** Four tables of 2,048 describe 2,048⁴ ≈ 17.6 trillion different slices. One sentence makes residual tables feel necessary and not arbitrary.
2. **The callback to chapter 2's sliver.** Chapter 2 showed 44 stems in a thousandth of a second. At 32,000 the same sliver holds 32. That zoom shows the lighter rate; thinning a full second's ticks by 27% does not.
3. **Composition faults in the current frames.** 172 s (slice and summary clipped at the left edge), 226 s (a pan caught mid-way with `ORIGINAL` cut off), 256 s (the number over a grey book). Each needs a move that keeps the subject centred.
4. **The book should show the four layers.** Each column of the book is one slice with four chips, so `50 × 4` stays visible. The strip under it reads `4 tables × 2,048`.
5. **No stills during the audio.** The playhead and the real spectrogram draw while the clips play.

## 3. Enhanced version

Chapter 3 runs about **181 s** (was 132 s, +49 s), 2:03.3–5:04.5 after chapter 2's rebuild. Times are from the scene start, at 4.05 syllables a second.

### `the-codec` — 35.9 s (narration unchanged), two phases

> That's the job of a helper model called a codec—basically an MP3 that taught itself how to compress. Now, big apps like Suno keep their exact architecture under lock and key. But the core recipe traces back to OpenAI's Jukebox in two thousand twenty, Google's Music L-M, and Meta's Music-Gen in two thousand twenty-three. Because Music-Gen's insides are completely open, let's pop the hood on that one. Instead of forty-four thousand one hundred, Music-Gen listens at a slightly lighter thirty-two thousand numbers a second, and chops every second into 50 tiny slices.

| Cue | Time | On screen |
| --- | --- | --- |
| "That's the job" | 0.0–3.5 | Chapter 2's last frame carries over: waveform, fixed `0:00 ━━ 3:00` bar, squeezed ribbon ending on `?`. A box draws itself around the squeeze, centred: the long ribbon enters on the left, a short one leaves toward `?`. Tag `codec`. |
| "basically an MP3" | 3.5–6.8 | `≈ MP3` file icon above the box, then `self-taught`. The chips leaving the box carry no label. |
| "Now, big apps" | 6.8–11.5 | The Suno logo tag lands on the box. A shutter closes over its inside and the padlock appears. |
| "But the core recipe" | 11.5–21.5 | Three cards arrive one at a time, each over 3 s: Jukebox 2020, MusicLM 2023, MusicGen 2023, with dashed lines down to the box. |
| "Because" | 21.5–25.5 | The first two cards turn grey. MusicGen gets `open`, the padlock releases and the shutter lifts. **The camera pushes in through the box** onto the wave entering it. |
| "Instead of" | 25.5–32.8 | One second of the real wave, centred, with `44,100` above it. **Zoom into a `0.001 s` sliver**: chapter 2's 44 stems. `44,100` is struck and `32,000` lights; the stems respace to 32. Pull back to the full second. |
| "and chops" | 32.8–35.9, carried into the next scene | Fifty dividers fall left to right over the `1 SECOND` ruler. Pill `50 slices`. One slice near the centre turns yellow, tagged `1/50 s`. |

### `one-slice` — 36.5 s (148 syllables), two phases

> Grab just one of those slices: a fiftieth of a second, six hundred forty numbers. The first half of the codec, the encoder, squeezes them in stages into a summary—a much shorter list that describes how this sliver sounds. Then it carries that summary along a table of two thousand forty-eight ready-made summaries, called sound shapes, and measures the gap to each one. Most miss by a mile. One almost fits. So instead of six hundred forty numbers, the codec keeps only where that shape sits in the table: shape number one thousand four hundred nine. That single number is a token.

| Cue | Time | On screen |
| --- | --- | --- |
| "Grab" | 0.0–5.4 | **One zoom into the yellow slice** until it fills the frame: the curve with its sample dots, real signed values running under it. Pill `32,000 ÷ 50` settles to `640 numbers`. |
| "The first half" | 5.4–14.3 | The dots flow right through four narrowing gates tagged `encoder`. A count rolls down at each gate and ends on `128 numbers`. They come out as a short row of values with a curve drawn through them: the `summary`, yellow. **Zoom in on it**, centred. |
| "Then it carries" | 14.3–21.5 | The table slides in and the **camera zooms into it** until five shapes span the frame. Each shape is the same kind of curve. The yellow summary lies over shape `312`: wide red fill between the two, gap bar tall, the shape dims. This stop lasts 3.5 s. |
| "and measures" | 21.5–25.7 | It moves to shape `904`: a medium red gap for 3 s. On "Most miss", the camera pulls back and the summary races along the rows, the gap bar flickering high, leaving dim shapes behind. |
| "One almost fits" | 25.7–28.0, state held through the next beat | It lands on shape `1,409`. The red fill is a sliver and the gap bar is short. Yellow frame; tag `closest`. |
| "So instead" | 28.0–34.3 | One pull back to slice and table together, slice on the left, table on the right, the pair centred. `640 numbers` is struck and the slice folds shut. A line runs from shape 1,409 to its row and column, and the number `1,409` travels to where the slice was. |
| "That single number" | 34.3–36.5, carried through the dissolve | The chip `1,409` gets the tag `token`. This is the first time the word is on screen. |

### `leftovers` — 45.8 s (151 syllables + 8.5 s of song), two phases

> One shape from a fixed table is only a rough fit. Here is our lullaby rebuilt from first-table tokens alone. *(3.5 s of song)* So the codec subtracts the match from the summary, and what remains is a leftover: everything the first shape missed. It looks that leftover up in a second table, whose shapes are smaller, and adds the match on top. The fit tightens and the leftover shrinks. A third table does it again, then a fourth. Each slice is now four tokens: one broad stroke, and three corrections, each fixing what the one before it missed. Four small tables, stacked this way, can spell out seventeen trillion different slices. Now hear all four. *(5 s of song)*

| Cue | Time | On screen |
| --- | --- | --- |
| "One shape" | 0.0–3.2 | The summary (white, tag `SUMMARY`) and shape 1,409 (blue, `MATCH · 1 TABLE`) lie over each other, large and centred. `TABLE 1 · 1,409` sits on the right. Red fills the gaps. |
| "Here is" | 3.2–10.7 | A strip of the real song opens across the lower half: a 3.5 s passage and the real spectrogram of the one-table render, drawn as the playhead crosses it. Tag `table 1 only`. The clip plays after the sentence ends. |
| "So the codec" | 10.7–17.9 | The strip closes. A scanline crosses the curves and the red gaps drop to a second lane as the `leftover` curve. This is the current 198–202 s beat, kept. |
| "It looks" | 17.9–23.8 | **Zoom into `TABLE 2`** with a corner of table 1 still in view: table 1 holds wide, tall curves; table 2 holds small, tight ones. The leftover slides over and locks to shape `832`. |
| "and adds" / "The fit tightens" | 23.8–28.3 | Pull back. Shape 832 lifts out with a `+` and settles onto the blue curve, which now reads `MATCH · 2 TABLES` and sits closer to white. The leftover lane drops to about half height. |
| "A third table" | 28.3–34.5 | One continuous move through the next sentence's start: `TABLE 3 · 1,104` adds, then `TABLE 4 · 1,941`. The blue curve hugs the white one and the leftover is nearly flat. |
| "one broad stroke" | 34.5–37.2, state held through the next beat | Table 1 is tagged `broad`, tables 2–4 `fine`, with the dashed arrows from each table to the one above. Four chips stand in a column: `4 tokens / slice`. |
| "Four small tables" | 37.2–41.9 | The four chips spin through other values like a combination lock, and a counter under them climbs to `17,592,186,044,416`. |
| "Now hear" | 41.9–45.8 + the clip | The song strip reopens on the same passage. It starts on `table 1 only` for 2 s, then tables 2, 3 and 4 light in turn and the real four-table spectrogram draws over the first for the last 3 s. |

### `how-it-learns` — 39.5 s (160 syllables), two phases

> And nobody draws those shapes by hand. At the start, all four tables hold nonsense. The codec takes a real clip of music, squeezes it into tokens, and hands them to its other half, the decoder, which rebuilds the wave. The first copy is a mess. So the codec measures how far off it is and nudges everything a little: each chosen shape moves toward the summary it stands in for, and the encoder and decoder shift with it. One nudge changes almost nothing. Millions of clips later, the nonsense has become four tables of useful shapes, and the copy comes back sounding like the original. Keep that decoder in mind; it comes back at the end.

| Cue | Time | On screen |
| --- | --- | --- |
| "And nobody" | 0.0–4.7 | Zoom from the four tables into one shape being drawn by a pencil; red cross, tag `by hand`. On "At the start", pull back to all four tables, their shapes now jagged scribble, tag `untrained`. |
| "The codec takes" | 4.7–13.1 | Pull back to the loop, centred as one row: `clip 1` → `encoder` → four tables → a column of four chips → `decoder`. Below the row, `ORIGINAL` (white) is drawn first, then `COPY` (blue) as the decoder emits it. |
| "The first copy" | 13.1–19.5 | The copy is spikes across the original, the red fill is large, and the `ERROR` bar fills. On "So the codec", a yellow pulse runs back from the bar through decoder, tables and encoder. |
| "each chosen shape" | 19.5–26.2 | **Zoom into one chosen shape in table 1**, with the yellow summary beside it. The scribble bends one small step toward the summary. Small yellow ticks mark the encoder and decoder at the frame's sides. |
| "One nudge" | 26.2–28.2, joined to the next beat | Pull back to the loop. The copy is barely closer and the `ERROR` bar drops by a notch. |
| "Millions of clips" | 28.2–36.3 | A counter runs `clips 1 → 10,000,000` as pulses stream round the loop. Table 1's scribble settles into broad shapes, tables 2–4 into finer ones. The copy closes on the original and the `ERROR` bar sinks low, but not to zero. |
| "Keep that decoder" | 36.3–39.5, carried into the next scene | The rest dims as the camera drifts to the `decoder` box. Its border turns yellow and the bookmark ribbon pins on. |

### `a-book-of-sound` — 23.5 s (95 syllables), two phases

> Look at what that buys us. Fifty slices, four tokens each: one second of music drops from thirty-two thousand numbers to two hundred tokens, a hundred and sixty times shorter. And across our whole lullaby, the song stays three minutes long while its list shrinks from millions of numbers to thirty-six thousand tokens. Roughly the length of a short book—written in an alphabet of sound.

| Cue | Time | On screen |
| --- | --- | --- |
| "Look" | 0.0–3.5 | The camera pulls out of the decoder's rebuilt wave into the full `1 SECOND` wave, centred, with `32,000 numbers / s`. |
| "Fifty slices" | 3.5–11.1 | A yellow line sweeps the second and stamps a column of four chips under each slice: 50 columns, 4 rows. `32,000` is struck, and `200 tokens / s` lands with `50 × 4`. On "a hundred", pill `160× shorter`. The grid stays for the whole beat. |
| "And across" | 11.1–19.3 | **Zoom out to chapter 2's closing frame**: waveform, fixed `0:00 ━━ 3:00` bar, and the ribbon with its `?`. The second we just made is one cell of that ribbon. The count runs from `7,938,000` down, and `?` turns into `36,000 tokens`. The bar does not move. |
| "Roughly" | 19.3–23.5 | The short ribbon folds into the open book, each column a slice of four chips. Under it: `4 tables × 2,048` with a strip of shapes, one yellow. This hands to chapter 4. |

### Durations

| Scene | Now | New |
| --- | ---: | ---: |
| `the-codec` | 35.9 s | 35.9 s |
| `one-slice` | 24.6 s | 36.5 s |
| `leftovers` | 30.2 s | 45.8 s |
| `how-it-learns` | 25.0 s | 39.5 s |
| `a-book-of-sound` | 16.4 s | 23.5 s |
| **Chapter** | **132.1 s** | **181.2 s** |

### Truth check on the new lines

- "squeezes them in stages into a summary": the encoder has four downsampling stages (8 × 5 × 4 × 4 = 640) and outputs 128 numbers per slice.
- "ready-made summaries, called sound shapes" and "measures the gap to each one": table entries are vectors in the summary's space, and the match is the nearest one.
- "subtracts the match from the summary … adds the match on top": this is residual quantization as it runs.
- "whose shapes are smaller": leftovers are smaller than what they are left over from, so later tables hold smaller entries.
- "seventeen trillion": 2,048⁴ = 17,592,186,044,416.
- "all four tables hold nonsense": the tables are seeded from an untrained encoder's output.
- "each chosen shape moves toward the summary it stands in for": the tables update as a running average of the summaries matched to each entry.
- "sounding like the original": close, not identical, which leaves room for chapter 8.
- The two song clips need real renders of the lullaby through MusicGen's EnCodec with one table and with four. The lullaby itself comes from another model, which chapter 7 says; encoding it here is still accurate.
