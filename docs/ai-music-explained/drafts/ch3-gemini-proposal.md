Here is the review of Chapter 3 based on [brief.md](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/brief.md), [narration.md](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/narration.md), and the nine frame strips ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-1.jpg)–[strip-9.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-9.jpg)).

---

## 1. Where a viewer gets lost or under-convinced (ranked)

### Rank 1 — `how-it-learns`: "Nudges its tables" is a 2-second magic trick ([strip-7.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-7.jpg)–[strip-8.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-8.jpg), 226–244 s)
* **What happens now:** At 222–224 s a pill says `empty` over faint blue waves, yet by 228 s the table is already packed with neat shapes. At 238 s `ERROR` spikes red; two seconds later (240 s), a tiny yellow `nudge` arrow pokes the microscopic table rectangle, nothing inside the table visibly moves, and `ERROR` instantly drops to near zero while `COPY` snaps onto `ORIGINAL`, followed by a 4-second near-static hold (240–244 s).
* **Why viewers aren't convinced:** We never see the codec start **dumb** (random noise producing a mangled rebuild), never zoom inside a table to watch a single shape actually **bend** in response to an error, never feel the difference between one tiny update and millions of iterations, and suddenly drop back to **one** table (`2,048 sound shapes`) right after `leftovers` built four. A 4×5 `tokens` grid also appears at 228 s with no visual connection to the 4 tokens/slice just introduced.

### Rank 2 — `one-slice`: "Compact summary" and "closest match" are asserted, never demonstrated ([strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-3.jpg)–[strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-4.jpg), 170–188 s)
* **What happens now:** At 170 s, `summary` pops into the bottom-left corner as a 7-dot mini-squiggle with zero mechanism showing how `640 numbers` turned into it. From 174–178 s (4 seconds), a scanline sweeps a wall of tiny blue squiggles; the white comparison curve at 176 s is barely legible, and `closest match` simply lights up at 178 s. The camera then bounces out (180–182 s), zooms tight onto `tile 1,409` (184–186 s), and bounces back out (188 s).
* **Why viewers get lost:** A muted viewer thinks the codec just blurred the wave down to 7 dots, has no idea why `1,409` beat its neighbors (we never see a *bad* match rejected vs. a *close* match locked in), and is left wondering what a table entry actually is.

### Rank 3 — `leftovers`: Tables 2–4 rush by without showing addition or how the tables differ, and the audio proof is squandered ([strip-5.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-5.jpg)–[strip-6.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-6.jpg), 194–218 s)
* **What happens now:** The first leftover extraction (198–202 s) is clear, but between 204 s and 210 s (6 seconds), Tables 2, 3, and 4 all snap into place. `ROUGH MATCH` silently morphs into `MATCH · 2 TABLES` without showing Table 2's shape **added** onto Table 1's, and all four table thumbnails look like identical blue-noise squares — you never see that Table 2–4 hold smaller, sharper detail shapes, or *why* the red `leftover` keeps shrinking.
* **Squandered audio proof:** `[🔊 1 table]` at 196 s and `[🔊 4 tables]` at 218 s each get ~1.5–2 seconds in narration gaps (shorter than the 3 s rule), sit 22 seconds apart without narration inviting a comparison, and run a playhead across the single 20 ms slice diagram (which cannot be what the viewer is hearing).

### Rank 4 — `a-book-of-sound` & Ch 2 handoff: Broken `?` payoff, rushed `200 tokens/s`, and unshown arithmetic ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-1.jpg) 128 s; [strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-3.jpg) 162–166 s; [strip-8.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-8.jpg) 246–254 s)
* **What happens now:**
  * 128 s squeezes the spectrogram directly instead of picking up from Chapter 2's new end frame (fixed `0:00–3:00` bar above, yellow brackets squeezing the number ribbon beneath it down to `?`).
  * 162–166 s jumps from `32,000` and `50 slices` to `640 numbers` without visually connecting `1/50 s` (`32,000 ÷ 50 = 640`).
  * 250 s's 4-row × 50-column `200 tokens / s` stamp-out is cut away by 252 s (~2 s on screen, leaving a 75%-empty black frame at 252 s), and 254 s pops an unanchored `36,000 tokens` instead of closing Chapter 2's `?` loop.

### Rank 5 — `the-codec`: Premature `tokens` label and hard cuts ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-1.jpg)–[strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-2.jpg), 130–160 s)
* **What happens now:** `tokens` and four colored pill blocks appear at 132 s — 54 seconds before the word is defined. At 152→154 s (and 244→246 s) the video hard-cuts instead of zooming through the open hood of `CODEC · MUSICGEN`, and crossing out `44,100` for `32,000` (154–160 s) shows virtually no visible change in the sample ticks beneath the wave.

---

## 2. What to expand

Below are four targeted expansions (plus light visual continuity fixes in `the-codec`). Every expansion zooms into an existing screen rather than inventing a disconnected diagram, and stays clear with the sound off.

### Expansion A — `one-slice`: Zoom into the encoder summary & compare wrong tiles vs. `1,409`
* **Idea explained:** How 640 raw air-pressure numbers become a compact 128-number summary (not a blurred 7-dot mini-wave), and how "closest match" actually rejects bad candidates and locks onto one ID. Also introduces the word **encoder** so `how-it-learns`'s "its other half—called the decoder" clicks immediately.
* **Changed narration (158 syllables ≈ 39.0 s, up from 24.6 s):**
  > Grab just one of those slices—a fiftieth of a second, six hundred forty numbers long. First, the codec's encoder squeezes those six hundred forty numbers down into a compact summary: just one hundred twenty-eight numbers capturing that sliver's pitch, texture, and loudness. Next, it holds that summary up against a reference table of two thousand forty-eight learned sound shapes. Most entries miss by a mile, leaving a wide gap, until one lines up closely. Instead of storing all six hundred forty numbers, it drops them and keeps only that entry's ID—say, tile number one thousand four hundred nine. That single ID is a token.
* **Visual beat second by second (relative to scene start, 0–39 s — two phases):**
  * **Phase 1 — Slice → Encoder → Compact summary (0–17 s)**
    * **0–6 s:** Smooth zoom straight into the yellow-framed `1/50 s` slice from `the-codec`. The single slice fills center screen with sample dots and real signed values scrolling along the bottom (`-0.45  +0.79  +0.07 ...`); tag `32,000 ÷ 50 = 640 numbers` settles to `640 numbers`.
    * **6–12 s:** Camera slides right into the `encoder` funnel (matching the chevron motif inside `CODEC · MUSICGEN`). Four narrowing vertical gates compress the 640 ticks step by step (640 ticks → denser bands → compact vertical bar-profile) so a muted viewer sees progressive compression, not a pop-in.
    * **12–17 s:** Zoom onto the resulting **summary** (`128 numbers`): a glowing yellow horizontal fingerprint-free bar-profile (clean vertical bars of positive/negative heights — visually distinct from the raw waveform, with the tiny decoded shape preview tucked beside it so the link to "sound shape" stays visible).
  * **Phase 2 — Magnifier loupe in Table 1 → Closest match → Token chip (17–39 s)**
    * **17–22 s:** Camera pulls slightly right as the `table 1 · 2,048 sound shapes` grid glides in, keeping the yellow `summary` profile docked cleanly beside a circular **magnifier loupe** zooming into the grid.
    * **22–28 s:** One → few → all comparison inside the loupe:
      * Stops on tile `312` (3 s): overlays the yellow summary bars on tile `312`'s blue bars → tall **red** mismatch deltas shoot out (`gap 8.4`), tile dims grey.
      * Shifts to tile `904` (2.5 s): medium red mismatch (`gap 3.1`), rejected.
      * Scan accelerates rapidly across the grid (leaving faint trail dots), snapping hard onto **tile `1,409`**: yellow and blue bars align cleanly, red deltas shrink to slivers (`gap 0.4`), tile frames in bright yellow (`closest match`).
    * **28–39 s:** Camera glides back smoothly to frame both the slice (`640 numbers` strikes through and folds inward) and tile `1,409`. The yellow frame detaches from tile `1,409`, travels across to replace the folded 640 numbers, and locks into a single bold yellow chip: **`1,409`** with the mono tag **`token`**. (No three-way camera yo-yo.)

---

### Expansion B — `leftovers`: Real 3.5 s audio A/B proof + zoom into Table 2 showing addition (`1,409 + 832`)
* **Idea explained:** Why one table isn't enough (proved with the viewer's own ears and a spectrogram), what actually lives inside Tables 2–4 (progressively smaller, sharper detail shapes), and why the leftover shrinks (each matched detail shape is **added** onto the previous match).
* **Changed narration (143 syllables ≈ 35.3 s + two 3.5 s audio demos ≈ 42.5 s, up from 30.2 s):**
  > Of course, one rough shape from a fixed table misses the texture and detail. Listen to our lullaby with just that first table. *(3.5 s clean audio: lullaby passage decoded from codebook 1 only)* Hollow and muffled. So the codec measures whatever that rough match leaves behind, and looks that leftover up in a second table—one packed with smaller, sharper detail shapes. Add that match on top of the first, and the curve pulls closer while the leftover shrinks. Then a third table fixes what's still missing, and a fourth catches the finest grit. Each slice becomes four tokens: one broad brushstroke, plus three layers of fine-tuning, each fixing the mistake of the one before it. Now listen with all four. *(3.5 s clean audio: same passage decoded from all 4 codebooks)*
  *(Match "Hollow and muffled" to the exact audible character of your actual 1-codebook EnCodec render—e.g. "Thin and muffled" or "Flat and warbly".)*
* **Visual beat second by second (0–42.5 s — two phases):**
  * **Phase 1 — 1-table audio proof & leftover extraction (0–18.5 s)**
    * **0–5 s:** Smooth dissolve from token `1,409` into the existing `REAL SLICE` (white) vs. `ROUGH MATCH` (blue) screen with `TABLE 1 · 1,409` on the right; red `missing detail` shading fills the gaps between the curves.
    * **5–11.5 s (incl. 3.5 s audio demo):** A clean inset strip of a real 3.5-second lullaby passage opens across the bottom with its live spectrogram and playhead (`🔊 1 table`, yellow border on `TABLE 1`). While the 1-codebook audio plays uninterrupted for 3.5 s, the **upper half of the spectrogram is visibly blank/smeared** (high frequencies missing) so a muted viewer immediately sees what was lost.
    * **11.5–18.5 s:** Inset collapses smoothly; vertical scanline sweeps left-to-right across the red gaps (keeping the strong existing mechanic from 198–202 s), dropping the red difference down into the `leftover` wave below.
  * **Phase 2 — Zoom into Table 2, explicit addition, cascade through Tables 3–4, 4-table proof (18.5–42.5 s)**
    * **18.5–24.5 s:** **Zoom directly into `TABLE 2`** beside a corner preview of `TABLE 1`: contrast is unmistakable — Table 1 tiles are wide, slow arches, while Table 2 tiles are tight, jagged, smaller-amplitude detail wiggles. The red `leftover` slides across and locks onto tile **`832`** (yellow).
    * **24.5–29.5 s:** Pull back as tile **`832`** physically lifts out of Table 2, floats over the main curve with a crisp **`+`** badge (`1,409 + 832`), and **stacks directly onto `ROUGH MATCH`**. As it merges, the blue curve (`MATCH · 2 TABLES`) visibly snaps tighter onto `REAL SLICE`, and the red `leftover` beneath visibly drops to roughly half its height.
    * **29.5–34 s:** Accelerate the same visible stack-and-shrink motion (one → few → all): `TABLE 3` (`1,104`, fine ripples) lifts and adds → leftover shrinks to a thin wiggle; `TABLE 4` (`1,941`, micro-texture) adds → blue `MATCH · 4 TABLES` hugs `REAL SLICE` and `leftover` nearly flatlines.
    * **34–37.5 s:** Keep the existing `broad` (Table 1) + `fine` (Tables 2–4) highlight and dashed upward correction arrows (`4 tokens / slice`).
    * **37.5–42.5 s (incl. 3.5 s audio demo):** The exact same 3.5-second lullaby inset reopens (`🔊 4 tables`, all four tables glowing yellow). As the 4-codebook audio plays uninterrupted for 3.5 s, the upper spectrogram **lights back up** with crisp guitar harmonics and vocal texture right where the 1-table strip was bare.

---

### Expansion C — `how-it-learns`: Start from random noise, zoom into one shape bending, then fast-forward millions of clips
* **Idea explained:** How self-supervised training actually turns four tables of random garbage into sharp, reusable sound shapes — moving **all four tables plus the encoder and decoder** in tiny increments over millions of tries (not one magical 2-second jump).
* **Changed narration (174 syllables ≈ 43.0 s, up from 25.0 s):**
  > And nobody designs those four tables of sound shapes by hand. At the start, every entry is pure random noise. The codec takes a real audio clip, squeezes it into tokens, and hands them to its other half—called the decoder—to rebuild the wave. At first, the copy sounds like garbled static. So the codec measures the mistake and nudges everything slightly—pulling the chosen shapes closer to the real sound, while tuning the encoder and decoder alongside them. One try barely moves the needle. Repeat that loop across millions of clips, and the noise organizes itself into four crisp tables of sound shapes, until the rebuilt copy matches the original. Keep that decoder in mind; it comes back at the end.
* **Visual beat second by second (0–43 s — two phases):**
  * **Phase 1 — Random tables, terrible Attempt #1, and zoomed-in single nudge (0–28 s)**
    * **0–6.5 s:** Zoom from the four tables into one tile being sketched by a yellow pencil (`by hand` + red X, keeping the clean beat from 222–224 s), then dissolve immediately into **all four tables stacked (`TABLE 1–4`, `4 × 2,048`)** filled with chaotic jagged **random static** (`random` pill, grey/noisy).
    * **6.5–15 s:** Camera pulls back to the full training loop: `real clip` (left, `clip #1`) → `encoder` → **4 stacked tables** → **4 vertical token chips** (matching `leftovers`'s exact 4-token-per-slice representation, replacing the unexplained 4×5 grid!) → `decoder` (right) → `COPY` (blue) drops onto `ORIGINAL` (white) at the bottom.
    * **15–18.5 s:** `COPY` is wildly off — messy blue spikes crossing a clean white wave, huge red mismatch shading, and the `ERROR` meter slams to the top (`ERROR 94%`, red).
    * **18.5–28 s:** **Zoom directly into the chosen tile in Table 1** (with `ERROR` meter and a small `ORIGINAL / COPY` inset anchored in view): a yellow feedback pulse travels back from `ERROR` through `decoder`, into the 4 chosen tiles, and into `encoder`. Inside the zoomed tile, the jagged random curve **physically bends a small step** toward the clip's contour; subtle yellow ticks shimmer on `encoder` and `decoder`. Re-run clip #1: `COPY` shifts just a fraction closer and `ERROR` only budges from **`94%` → `86%`** ("barely moves the needle").
  * **Phase 2 — Fast-forward across millions of clips & decoder bookmark (28–43 s)**
    * **28–39 s:** Zoom back out to the full loop as a counter spins up (`clips: 1 → 1,000 → 100,000 → 10,000,000`). Visually transform all four tables in real time as pulses stream across them: Table 1's static smooths into bold broad shapes; Tables 2–4 organize into progressively finer textures; `COPY` tightens smoothly onto `ORIGINAL` while `ERROR` slides down (`86% → 48% → 19% → 4%`, turning cool slate/low).
    * **39–43 s:** Everything else softly dims as the camera glides gently toward the **`decoder`** box, lighting its border yellow and pinning the yellow **bookmark ribbon** onto it (keeping the Ch 7–8 setup without a frozen hold).

---

### Expansion D — `a-book-of-sound` (+ light handoff fixes in `the-codec`): Close Chapter 2's `?` loop and let the math breathe
* **Idea explained:** Explicitly connects `50 × 4 = 200 tokens/s` (160× shorter than 32,000 raw numbers/s) back to Chapter 2's cliffhanger (`0:00–3:00` bar fixed while the number ribbon collapses from millions down to `?` → `36,000 tokens`).
* **Changed narration for `a-book-of-sound` (97 syllables ≈ 24.0 s, up from 16.4 s):**
  > Look at what that buys us. Fifty slices times four tokens each drops one second of music from thirty-two thousand raw numbers down to just two hundred tokens—a hundred and sixty times shorter. Stretch that across our whole three-minute lullaby, and the song stays three minutes long, while those millions of numbers shrink down to thirty-six thousand tokens. Roughly the length of a short book—written in an alphabet of sound.
* **Visual beat second by second (`a-book-of-sound`, 0–24 s — two phases):**
  * **Phase 1 — 1 second: 32,000 numbers → 200 tokens (0–11.5 s)**
    * **0–4 s:** Smooth zoom/match-cut out of the rebuilt wave inside `how-it-learns`'s decoder into a full-width `1 SECOND` blue waveform labeled `32,000 numbers / s` (no hard cut).
    * **4–11.5 s:** Yellow vertical sweep crosses `1 SECOND`, striking out `32,000 numbers / s` and stamping out the **4-row × 50-column** token grid beneath it (keep the strong 250 s graphic, now given a full 7.5 s so it finishes cleanly and stays legible!). Counter lands on **`200 tokens / s`** with a crisp mono sub-label `50 × 4` and a yellow **`160× shorter`** pill.
  * **Phase 2 — Chapter 2 callback (`?` → `36,000 tokens`) → Open book (11.5–24 s)**
    * **11.5–19 s:** Camera zooms out smoothly from that 1-second strip into the **exact Chapter 2 closing frame**: fixed `0:00–3:00` bar locked across the top over our lullaby spectrogram, with the long number ribbon underneath (`7,938,000` stepping briefly through `5,760,000 · 32 kHz` as yellow brackets squeeze it inward — solving the `?` from Chapter 2!). The `?` flips cleanly into glowing yellow **`36,000 tokens`** (`200 / s × 180 s`) while the `0:00–3:00` song bar never budges. (Eliminates the 75%-empty 252 s frame.)
    * **19–24 s:** That compact `36,000 tokens` ribbon folds/fans smoothly into the existing **open book** of blue token dots (258–260 s), with the bottom sound-shape strip updated to `4 tables · 2,048 shapes each`, ready to hand straight into Chapter 4 (`like-chatgpt`).

* **Light visual continuity fixes in `the-codec` (no narration added; stays ~36 s):**
  * **128 s:** Open directly on Chapter 2's fixed `0:00–3:00` bar + yellow brackets squeezing the ribbon to `?`, then morph those brackets into the `helper model / CODEC` box.
  * **132–152 s:** Keep the output chips unlabeled (or tagged `?`) until `one-slice` actually defines **token** — don't reveal the `tokens` pill 54 seconds early.
  * **152→154 s:** Replace the hard cut with a zoom **into the open hood** of `CODEC · MUSICGEN` onto the incoming waveform; when `44,100` strikes out to `32,000`, visibly thin the sample tick marks beneath the wave by ~27% while the wave silhouette barely changes; when the 50 dividers drop at 162–164 s, tag the highlighted slice **`1/50 s`**.

---

## 3. What to leave alone (and why)

* **`the-codec` narration & lineage sequence ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-1.jpg)–[strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-2.jpg), 130–152 s):** The Suno padlock → Jukebox 2020 / MusicLM 2023 / MusicGen 2023 cards → MusicGen lighting up `open` is clear, fast, and visually self-explanatory. Expanding the history or explaining how Jukebox/MusicLM differ internally would stall the chapter before the mechanism starts.
* **The `44,100 → 32,000` sample-rate step ([strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-2.jpg)–[strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-3.jpg), 154–162 s):** Keep the narration as-is. Don't detour into Nyquist frequency math — only make the tick thinning visibly clearer.
* **The first red-gap → `leftover` sweep in `leftovers` ([strip-5.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-5.jpg), 198–202 s):** Sweeping a vertical line across the red shaded error to pull out the bottom `leftover` wave is already the clearest visual beat in the chapter; build around it, don't replace it.
* **The `broad` + `fine` highlight and upward arrows ([strip-6.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-6.jpg), 212–216 s):** Clearly nails "one broad brushstroke, plus three layers of fine-tuning" and transitions smoothly into the 4-table audio playback.
* **The `by hand` red-X beat and `decoder` bookmark motif in `how-it-learns` ([strip-6.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-6.jpg)–[strip-8.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-8.jpg), 222–224 s, 242–244 s):** Both are concise and memorable; keep them as bookends to the expanded training loop.
* **The 4-row token stamp-out (250 s) and open-book closer ([strip-8.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-8.jpg)–[strip-9.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-9.jpg), 258–260 s):** Both designs already work — `200 tokens / s` just needs enough screen time, and the open book is the right bridge into Chapter 4.
* **Everything belonging to later chapters:** Keep next-token probabilities, the 4-layer stagger / 9,000 guesses (Ch 4), prompt cross-attention (Ch 5), decoder upsampling layers (Ch 7), and adversarial/comb artifacts (Ch 8) out of Chapter 3.

---

## 4. New running time & scene-by-scene timing sketch

Assuming **~4.05 syllables/s** plus two clean **3.5 s** audio-demo windows in `leftovers`, Chapter 3 grows from **132.0 s (2:12)** to **~184.5 s (~3:04.5)** — **+52.5 s**, right in the middle of the 165–195 s budget.

| Scene ID | Current | Proposed | Delta | Speech + Audio | Visual Phases |
|---|---:|---:|---:|---|---|
| `the-codec` | 35.9 s | **36.0 s** | +0.1 s | ~145 syl (unchanged) | **2 phases:** (1) Ch 2 `?` handoff → Suno lock → Jukebox/MusicLM/MusicGen open hood; (2) zoom inside hood → 44.1k→32k ticks → 50 slices (`1/50 s`) |
| `one-slice` | 24.6 s | **39.0 s** | +14.4 s | 158 syl ÷ 4.05 | **2 phases:** (1) 640 numbers → encoder funnel → 128-number summary; (2) magnifier loupe in Table 1 rejecting misses & locking `1,409` → token chip |
| `leftovers` | 30.2 s | **42.5 s** | +12.3 s | 143 syl ÷ 4.05 (35.3 s) + 2 × 3.5 s audio | **2 phases:** (1) 1-table rough match + 3.5 s audio/spectrogram demo + leftover sweep; (2) zoom into Table 2's fine shapes + explicit `1,409 + 832` addition → Tables 3–4 cascade + 3.5 s 4-table demo |
| `how-it-learns` | 25.0 s | **43.0 s** | +18.0 s | 174 syl ÷ 4.05 | **2 phases:** (1) 4 random-noise tables → terrible Attempt #1 → zoom into one tile bending while encoder & decoder nudge (`ERROR 94%→86%`); (2) fast-forward millions of clips as all 4 tables organize → bookmark `decoder` |
| `a-book-of-sound` | 16.4 s | **24.0 s** | +7.6 s | 97 syl ÷ 4.05 | **2 phases:** (1) 1-second 50×4 = `200 tokens / s` (`160× shorter`) stamp-out; (2) Ch 2 callback (`0:00–3:00` bar fixed, `?` → `36,000 tokens`) → open book |
| **Total** | **132.1 s** | **~184.5 s** | **+52.4 s** | | |

---

## 5. Factual checks (EnCodec / MusicGen)

### Clear errors or misleading claims to fix
1. **"those two thousand forty-eight sound shapes" (`how-it-learns`, plus single-table visuals in [strip-7.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-7.jpg)–[strip-9.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/ch3/strip-9.jpg)):**
   * **Wrong count:** EnCodec's 4 RVQ layers do **not** share one 2,048-entry table. Each residual codebook has its **own separate table of 2,048 entries** (**8,192 learned entries total**), because residuals at layers 2–4 have much smaller magnitudes and different statistics than layer 1. Fix both the narration ("those four tables of sound shapes") and the `how-it-learns` / `a-book-of-sound` visuals (`4 tables · 2,048 shapes each`).
2. **"nudges its tables" (`how-it-learns`):**
   * **Misleading omission:** Training updates the **encoder, all four codebook tables, and the decoder jointly** — not just the tables. (Because discrete argmin lookup isn't differentiable, EnCodec uses straight-through gradient estimation to train encoder + decoder alongside exponential moving average / k-means-style updates + commitment loss to move codebook entries.) Also, the loss isn't pure sample-by-sample waveform subtraction (which makes blurry audio); EnCodec combines time-domain L1 loss, multi-scale mel-spectrogram losses, and an adversarial STFT discriminator. Keep the narration phrasing general ("measures the mistake... tuning the encoder and decoder alongside them") so it stays truthful without needing to explain GANs here.
3. **What lives in the tables & where residual subtraction happens (`one-slice` & `leftovers`):**
   * **Important technical distinction:** Codebook entries are **not** 640-sample raw waveforms; they are **128-dimensional latent vectors** in the encoder's summary space. Residual subtraction (`leftover`) happens on those **128-number summary vectors** (`r₁ = z − q₁`, `r₂ = r₁ − q₂`, ...); the 4 matched vectors are summed (`q₁ + q₂ + q₃ + q₄`) and handed **once** to the decoder, rather than decoding 4 times and subtracting raw air-pressure waves directly.
   * Our Expansion A fixes `one-slice` accurately (640 samples → 128-number summary → nearest match). In `leftovers`, visualizing coarse-to-fine waveform refinement is an effective, intuitive stand-in for what each added codebook contributes once decoded — just avoid narration claiming raw air-pressure samples are subtracted directly (and optionally show a small 128-bar summary residual beside the wave if you want literal precision).

### Accurate numbers & names, with minor nuances worth knowing
4. **32 kHz (32,000 numbers/s):** **Accurate** for original mono MusicGen (Copet et al., 2023), which retrained Meta's EnCodec (originally 24 kHz mono / 48 kHz stereo in Défossez et al., Oct 2022) at 32 kHz mono. *(Note: later MusicGen-Stereo used 2 channels × 4 codebooks = 8 streams / 400 tokens/s, so these numbers specifically match mono MusicGen and Chapter 2's single-wave framing.)*
5. **50 slices/s & 640 numbers/slice:** **Math is exact** (`32,000 ÷ 50 = 640` samples = 20 ms, via strided conv ratios `4 × 5 × 4 × 8 = 640`). *Nuance:* EnCodec doesn't literally scissor the audio into isolated 640-sample chunks — its strided convolutions + LSTM slide overlapping receptive fields across the continuous wave with stride 640, so neighboring context prevents boundary clicks. "Chops every second into 50 tiny slices" is a clean simplification as long as we don't claim slices are processed in isolation.
6. **2,048 entries & 4 residual codebooks:** **Exact** for MusicGen's EnCodec (`K = 4`, `N = 2,048`, 11 bits/token, 2.2 kbps).
7. **200 tokens/s & 36,000 tokens for 3 minutes:** **Exact** (`50 × 4 = 200 tokens/s`; `200 × 180 s = 36,000 tokens`).
   * *Ratio watch-out:* `32,000 → 200` (and `5,760,000 → 36,000`) is **160× shorter**, whereas comparing against Chapter 2's 44.1 kHz (`7,938,000 → 36,000`) is **220.5× shorter** — keep `160×` strictly tied to 32,000→200 so the arithmetic never contradicts itself.
   * *Context-window caveat:* Original 2023 MusicGen was trained on 30-second windows (1,500 steps / 6,000 tokens) and generated longer tracks via sliding windows, though EnCodec itself still yields 36,000 tokens for a 3-minute track.
   * *"Short book" + "alphabet" metaphor:* 36,000 tokens (~27,000 English words at ~1.3 tokens/word) genuinely matches a short book/novella (*Animal Farm* / *Of Mice and Men* ≈ 30k words), whereas 36,000 *letters* would be ~15 pages. The phrasing works fine for general viewers — just avoid tightening "tokens" to "letters".
8. **"millions of real audio clips" (`how-it-learns`):** **Accurate for training crops** — MusicGen's 32 kHz EnCodec trained on ~20,000 hours (~400k licensed tracks) sampled as millions of short ~1-second training clips. Just keep the word "clips" (not "millions of songs").
9. **"basically an MP3 that taught itself how to compress" (`the-codec`):** **Good intuitive hook, one watch-out:** Unlike MP3 (hand-crafted psychoacoustic masking + variable-length entropy coding to shrink *file size* on disk), EnCodec learns RVQ to shrink **sequence length** into a fixed-rate grid of discrete token IDs so a transformer can predict them. Fine to keep as the opening analogy as long as the chapter keeps visual emphasis on shrinking the ribbon length, not megabytes.
10. **Dates & names — OpenAI Jukebox (2020), Google MusicLM (2023), Meta MusicGen (2023):**
    * **All three names and dates are accurate:** Jukebox (Dhariwal et al., Apr/May 2020), MusicLM (Agostinelli et al., Jan 2023), MusicGen (Copet et al., Jun 2023).
    * *Lineage nuances (not needed on screen, good to keep clean):* Jukebox used a 3-level hierarchical multi-rate VQ-VAE (not RVQ); MusicLM used Google's **SoundStream** (2021, which introduced RVQ) plus w2v-BERT semantic tokens; MusicGen simplified this to a single-stage transformer over Meta's **EnCodec** (2022). Calling MusicGen's "insides completely open" accurately covers its architecture, code, and weights (though its licensed training audio dataset was not released).
