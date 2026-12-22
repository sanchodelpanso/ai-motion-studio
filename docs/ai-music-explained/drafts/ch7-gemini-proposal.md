Here is the expansion proposal for Chapter 7 (**Back to sound**), checked against [brief.md](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/brief.md), [narration.md](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/narration.md), and [strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-1.jpg)–[strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-4.jpg).

---

## 1. Where a viewer gets lost or under-convinced (ranked)

### Rank 1 — "Layer by layer, it stretches" is named, not shown, and fails to set up Chapter 8's comb fingerprint
- **What happens now:** At `529.60 s` ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-1.jpg)), a small `DECODER` box shows a blue pyramid mislabeled `×2 / ×2 / ×2` (`×8` total, not `×640`). Then `531.60–535.60 s` ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-1.jpg), [strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-2.jpg)) draws four separate polylines (`layer 1`–`layer 4`) in ~6 seconds total (~1.5 s each—violating the 3 s floor), with `50 / s` next to `layer 1` and `32,000 / s` next to `layer 4`.
- **Why it loses the viewer:**
  - The four lanes look like four independent, increasingly jagged graphs—you never see *how* one point turns into many.
  - Nothing shows the real upsampling mechanism: **opening evenly spaced gaps between old points at a fixed step and smoothing a learned curve across them** (`×8 → ×5 → ×4 → ×4`, taking `50 → 400 → 2,000 → 8,000 → 32,000 / s`).
  - **Breaks Chapter 8:** Chapter 8 opens on *"And that stretching step is what gives the whole game away… every stretching layer inside a decoder leaves behind tiny, evenly spaced spikes."* Without seeing **evenly spaced** point insertion here, Chapter 8's periodic comb feels asserted rather than earned.
  - Putting `50 / s` beside `layer 1` is also off by one stage (50/s is the *input*, before layer 1 stretches it to 400/s).

### Rank 2 — The reverse of Chapter 3 (four tokens → four shapes → summed slice) is completely skipped
- **What happens now:** Between `527.60 s` and `531.60 s` ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-1.jpg)), a tiny unreadable cluster drops out of the 36,000-token book into `DECODER`, and a single continuous line (`layer 1`) immediately begins drawing.
- **Why it loses the viewer:** Chapter 3 spent nearly 90 seconds establishing that one slice is **four tokens** peeled apart by subtraction across four tables of 2,048 sound shapes. Skipping how four integers look up their shapes and **add back together** breaks that mental model—and creates a nasty collision where the viewer sees 4 rows in the token book followed by `layer 1–4` in the decoder and mistakes the 4 upsampling layers for the 4 codebook layers.

### Rank 3 — Diffusion "cleans the whole song out of the noise" finishes in under 2 seconds, desynced from its own audio proof
- **What happens now:** At `559.60 s` ([strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-3.jpg)), the grid jumps to dense static. At `561.60 s`, `steps` is on dot 1 of 6 (pure static). By `563.60 s`, `steps` is already at dot 6 of 6 (completely finished spectrogram). Then at `565.60–569.60 s` ([strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-3.jpg), [strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-4.jpg)), when the narration hits the `[pause 2.2 s: static cleans into a second of melody]`, the main canvas is **already 100% clean and nearly frozen**, with a white `IMAGE GENERATOR` clip-art mountain strip underneath.
- **Why it loses the viewer:**
  - Denoising looks like a 1.5-second dissolve, not a mechanism. The viewer never sees *what* emerges first (whole-song verse/chorus silhouette across all 3 minutes at once) vs. later (chords/melody, then crisp texture)—nor why that's structurally opposite to left-to-right writing.
  - Finishing the visual cleaning *before* the static-to-melody audio plays wastes the best sensory proof in the scene.
  - The cartoon mountain strip breaks the channel's concrete-instrument grammar and squeezes the song panel.

### Rank 4 — Why diffusion *still* needs a decoder is asserted in one clause and contradicted by the visual
- **What happens now:** From `563.60–569.60 s` ([strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-3.jpg), [strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-4.jpg)), diffusion resolves into a sharp, finished-looking spectrogram. Then at `569.60–573.60 s` ([strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-4.jpg)), narration suddenly calls it *"the compressed song"*, and a tiny `DECODER` icon spits out a wave in ~2.3 seconds.
- **Why it loses the viewer:**
  - The spectrogram already looks complete; nothing ever showed *why* diffusion didn't denoise 8 million raw wave numbers (Chapter 2's wall) or *what* makes diffusion's output compressed.
  - Flashing a tiny black-box `DECODER` icon for ~2.3 s (under the 3 s floor) right before Chapter 8's *"And that stretching step is what gives the whole game away"* leaves no concrete stretching visual on screen for Chapter 8 to grab.

### Rank 5 — Composition and pacing drags
- At `529.60 s` ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-1.jpg)), the shrunken token book and decoder sit in a narrow center column with empty left and right thirds.
- At `543.60–549.60 s` ([strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-2.jpg)), `the-other-way` spends ~8 s re-playing left-to-right token generation over a static `Gemini` card, and then keeps three cramped mini-cards pinned across the top edge for the rest of the scene (`555.60–573.60 s`).

---

## 2. What to expand

Keep the two scene IDs (`back-to-sound` and `the-other-way`), giving each **two continuous visual phases** connected by zooms and match moves (zero hard cuts).

---

### Expansion A — `back-to-sound`, Phase 1A: Reverse table lookup & summing the four tokens (callback to Ch. 3)
- **Idea explained:** How four discrete token integers per slice become one continuous `50 / s` slice summary again—the exact inverse of Chapter 3's residual subtraction—clearly separating the 4 *codebook tables* from the 4 *upsampling layers* that follow.
- **Narration (changed/added sentences in bold):**
  > Alright, back to our lullaby. Once the 9,000th guess is locked in, we still only have a silent book of 36,000 tokens. So we hand them to that decoder from earlier. **First, each slice's four tokens pull their shapes back from the tables and add them into one summary—still just 50 points a second.**
- **Visual beat (second by second, relative to scene start):**
  - `0:00.0–0:04.2` (*"Alright, back to our lullaby. Once the 9,000th guess is locked in,"*): Smooth travel/dissolve from Chapter 6's label map into the full-frame dark navy token book; columns finish filling left-to-right, locking the 9,000th column in yellow with mono pill `9,000 ✓`.
  - `0:04.2–0:08.4` (*"we still only have a silent book of 36,000 tokens."*): Book glides slightly left as the dark speaker enters right, wired up, with red `✕` over the silent cone; pill shifts to `36,000 tokens`.
  - `0:08.4–0:11.6` (*"So we hand them to that decoder from earlier."*): Muted speaker exits right; the dark yellow-outlined **DECODER** funnel rises into the right half beside the token book (filling the frame cleanly—no empty thirds). One active column of 4 chips detaches in yellow from the book and glides toward the funnel as the camera zooms smoothly onto that single column.
  - `0:11.6–0:16.0` (*"First, each slice's four tokens pull their shapes back from the tables"*): Full-frame zoom reveals that single slice as Chapter 3's **column of four numbered dark pills** (e.g., `1,409`, `312`, `1,887`, `94`) on the left, facing compact grids of the **four 2,048-shape wave-tile tables** (broad strokes in table 1 down to tiny fine wiggles in table 4). One tile lights up yellow in each table, pops forward out of its grid, and slides right into a vertical stack of four wave shapes.
  - `0:16.0–0:19.5` (*"and add them into one summary—still just 50 points a second."*): The four wave shapes compress vertically and **sum** into one composite summary bar (exact visual inverse of Chapter 3's subtraction). Camera eases back slightly as neighboring summed slices appear beside it—a sparse row of evenly spaced yellow stems marching along the timeline, tagged `50 / s`.

---

### Expansion B — `back-to-sound`, Phase 1B: Inside the four stretching layers (fixed-step gap insertion & smoothing → Ch. 8 setup)
- **Idea explained:** What "stretching" physically is: four transposed-convolution stages (`×8`, `×5`, `×4`, `×4` = `×640`) that each open **evenly spaced gaps at a fixed step** between existing points and sweep a learned curve across them (`50 → 400 → 2,000 → 8,000 → 32,000 / s`), creating the exact periodic spacing Chapter 8's comb detector exploits.
- **Narration (replacing *"Layer by layer, it stretches those 50 slices a second back out into 32,000 numbers a second—"*):**
  > **Then four stretching layers unpack them. The first drops evenly spaced gaps—eight slots per point—and smooths a learned curve across them: 50 becomes 400. Three more layers repeat that fixed step—2,000, 8,000, 32,000 numbers a second—** until it's a real wave that can move your speakers. [pause 3 s: our lullaby plays again, with no words over it]
- **Visual beat (second by second, relative to scene start):**
  - `0:19.5–0:21.7` (*"Then four stretching layers unpack them."*): Without cutting, the yellow outline of the **DECODER** expands to frame the whole screen around our `50 / s` stems. Camera zooms into a magnified ~1/25-second window holding 3 bright yellow stems spaced wide apart on faint vertical grid lines. Along the bottom margin, four small mono stage pills appear and stay visible for the entire stretch (`×8` · `×5` · `×4` · `×4`), with `×8` lighting yellow; live rate pill top-right reads `50 / s`.
  - `0:21.7–0:24.7` (*"The first drops evenly spaced gaps—eight slots per point—"*): Between each adjacent pair of yellow stems, **7 hollow yellow ticks** snap open at rigid, equal spacing (1 stem + 7 gaps = 8 regular sub-slots per step). The metronomic rhythm of the ticks is front-and-center—readable muted.
  - `0:24.7–0:28.4` (*"and smooths a learned curve across them: 50 becomes 400."*): A translucent yellow sliding filter bracket (showing a small learned bell/wave kernel) sweeps smoothly left-to-right across the ticks; as it passes, each hollow tick lifts into a real point and joins into a slate-blue curve. The rate pill ticks up from `50 / s` to `400 / s`.
  - `0:28.4–0:34.6` (*"Three more layers repeat that fixed step—2,000, 8,000, 32,000 numbers a second—"*): Staying on the **same central curve** (no slide-switching—so nothing vanishes under 3 s), three consecutive in-place subdivide-and-smooth passes ripple across the wave as each bottom pill lights yellow in turn:
    - `0:28.4–0:30.6` (`×5` lit): 4 evenly spaced yellow ticks pulse open in every gap; yellow sweep smooths midrange contours; counter hits `2,000 / s`.
    - `0:30.6–0:32.6` (`×4` lit): 3 evenly spaced ticks pulse open per gap; sweep adds crisp guitar/vocal harmonics; counter hits `8,000 / s`.
    - `0:32.6–0:34.6` (`×4` lit): final 3 ticks per gap snap open and smooth into the real dense EnCodec waveform of our lullaby; counter locks yellow on `32,000 / s`.
  - `0:34.6–0:37.5` (*"until it's a real wave that can move your speakers."*): Camera smoothly pulls out from the magnified sliver into the full playing wave + 3D waterfall spectrogram (`▶ 2:05`), gliding left as the dark speaker enters right—now with a pulsing yellow woofer cone and slate-blue sound rings.
  - `0:37.5–0:40.5` (`[pause 3 s]`): Real lullaby audio plays cleanly over the live moving waveform, waterfall ridges (`▶ 2:05 → 2:08`), and pulsing speaker.

---

### Expansion C — `the-other-way`, Phase 2A: Step-by-step parallel denoising synced with audio (replacing the 1.5 s dissolve & cartoon strip)
- **Idea explained:** How diffusion writes *all three minutes simultaneously*—broad verse/chorus architecture emerging everywhere first, then chords and melody, then fine texture—making the contrast with left-to-right token writing visually self-evident without a clip-art mountain strip, and syncing the static-to-melody audio with the final visual clearing passes.
- **Narration (changed/added sentences in bold):**
  > Now, I owe you one honest confession. Not every AI music model writes left to right like this—and the one that actually made our lullaby doesn't. A rival family called diffusion—used by Google's Lyria **inside Gemini—starts with a full three-minute grid of static and cleans the whole song out of the noise all at once, like an AI image generator. Pass by pass, the whole verse-and-chorus shape appears together, then chords and melody sharpen out of the hiss.** [pause 2.4 s: static cleans into a second of our lullaby's melody, synced to a zoomed loupe]
- **Visual beat (second by second, relative to scene start):**
  - `0:00.0–0:06.2` (*"Now, I owe you one honest confession. Not every AI music model writes left to right like this—"*): Match-dissolve from the live lullaby wave into the compact left-to-right token grid actively stamping columns left-to-right (yellow cursor + white rightward arrow) in the upper half; below it sits the real lullaby mini-spectrogram paired with a clean `Gemini` badge (tighter composition, ~6 s instead of ~10 s).
  - `0:06.2–0:09.9` (*"and the one that actually made our lullaby doesn't."*): Red downward link snaps into a red `✕`; the left-to-right token grid dims to grey and glides off top-left (retiring cleanly instead of squatting in a top corner).
  - `0:09.9–0:15.3` (*"A rival family called diffusion—used by Google's Lyria inside Gemini—"*): The main dark navy instrument frame expands to fill the center of the screen, tagged cleanly at top with `Lyria · Gemini` and yellow `diffusion`, and a subtle `0:00 — 3:00` time ruler below. Faint grid cells shimmer across the full 3-minute canvas.
  - `0:15.3–0:23.5` (*"starts with a full three-minute grid of static and cleans the whole song out of the noise all at once, like an AI image generator."*): The full 3-minute grid floods with live crackling Gaussian noise (`pass 0 / 6` mono pill bottom-right—no left-to-right cursor anywhere). At `0:18.0` (`pass 1 / 6`) and `0:21.0` (`pass 2 / 6`), a full-width yellow sweep washes **uniformly across all three minutes at once**: harsh noise softens everywhere from intro to outro simultaneously, like an out-of-focus picture beginning to form (no cartoon mountain icons needed).
  - `0:23.5–0:27.2` (*"Pass by pass, the whole verse-and-chorus shape appears together,"*): `pass 3 / 6` washes across the whole grid; broad macro energy blocks emerge in parallel across the timeline—quiet intro, first verse, bright loud chorus block, second verse, second loud chorus block, quiet outro—visually proving the ending forms at the same time as the start.
  - `0:27.2–0:29.9` (*"then chords and melody sharpen out of the hiss."*): `pass 4 / 6` resolves harmonic bands, vertical drum hits, and vocal pitch contours across the full 3-minute canvas. At `0:28.5`, a yellow magnifier loupe locks onto a ~2-second hook of our lullaby and zooms smoothly in.
  - `0:29.9–0:32.3` (`[pause 2.4 s: audio of static cleaning into our lullaby's melody]`): Inside the enlarged loupe, `pass 5 / 6` → `pass 6 / 6` animate in exact lockstep with the audio: granular speckles dissolve in real time right as the hiss clears into crisp guitar and vocal melody, with a live playhead sweeping across the snippet.

---

### Expansion D — `the-other-way`, Phase 2B: Why diffusion still needs a decoder (zoom into coarse slices → stretching handoff to Ch. 8)
- **Idea explained:** Even diffusion hits Chapter 2's 8-million-number wall, so it cleans a **compressed temporal map** (dozens of slices a second)—meaning a decoder still has to run the exact same fixed-step stretching to turn those coarse slices into speaker-ready sound.
- **Narration (changed/added sentences in bold):**
  > **Yet even diffusion can't sculpt eight million raw numbers. It cleans a compressed map—dozens of slices a second—so a decoder still has to stretch it back into sound.**
- **Visual beat (second by second, relative to scene start):**
  - `0:32.3–0:35.5` (*"Yet even diffusion can't sculpt eight million raw numbers."*): Holding on our cleaned 2-second loupe in the upper center, a ghosted strip of Chapter 2's ultra-dense raw number ribbon (`~8,000,000`) unfurls across the bottom edge—greyed out and struck through in red—instantly recalling why raw-sample generation is impossible without cutting away.
  - `0:35.5–0:39.0` (*"It cleans a compressed map—dozens of slices a second—"*): The greyed raw ribbon retracts as the camera zooms deep **into** the cleaned Lyria snippet itself: what looked smooth from far away breaks apart under magnification into **coarse, chunky vertical slice columns** separated by clear intervals (mono pill `compressed`—no invented exact Hz rate for Lyria).
  - `0:39.0–0:42.2` (*"so a decoder still has to stretch it back into sound."*): The yellow-outlined **DECODER** frame locks smoothly around those coarse slices (direct visual match cut to Phase 1B). **Evenly spaced yellow gaps snap open between the coarse points**, the yellow smoothing curve sweeps across them, and the dense slate-blue lullaby waveform unfolds across the full width of the frame—leaving the evenly spaced stretching ticks softly glowing in yellow as Chapter 8 immediately enters on *"And that stretching step is what gives the whole game away."*

---

## 3. What to leave alone (and why)

- **The opening transition & silent-book-to-muted-speaker setup** (`back-to-sound`, `521.60–527.60 s` in [strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-1.jpg); *"Alright, back to our lullaby… So we hand them to that decoder from earlier."*): Cleanly re-anchors the viewer after Chapter 6's legal detour without a chapter title, and the red-`✕` speaker makes "silent tokens" immediately readable muted.
- **The live lullaby playback & 3-second silent pause** (`back-to-sound`, `539.60–541.60 s` in [strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-2.jpg)): The glowing yellow pulsing woofer, radiating sound rings, waterfall spectrogram, and 3 seconds of uninterrupted real audio are the emotional payoff of Chapters 2–7. Keep verbatim.
- **The "honest confession" opening lines & red-`✕` rejection of left-to-right writing** (`the-other-way`, `543.60–553.60 s` in [strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-2.jpg)–[strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-3.jpg)): Transparently acknowledging that the demo track came from Gemini/Lyria builds credibility; only tighten its opening duration (~6 s) and let the retired token grid exit the frame afterward.
- **The static-to-melody audio pause**: Keep the sound effect (expanded slightly from 2.2 s to 2.4 s); only fix its visual sync so the viewer watches the loupe clear in real time alongside the sound.
- **The two-scene structure and exact exit bridge into Chapter 8**: The arc (*decode MusicGen → twist: Lyria uses diffusion → twist-back: even diffusion needs a stretching decoder → Ch. 8: that step leaves the fingerprint*) is tight; adding a third scene would dilute the punchline.

---

## 4. New running time and scene-by-scene timing sketch

Calibrated at **4.05 syllables / s**, Chapter 7 grows from **54.3 s** to **~82.7 s** (**+28.4 s**, squarely inside the 70–85 s budget):

| Scene ID | Phase | Syllables | Speech | Audio pause | Phase total | Cumulative |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `back-to-sound` | **Phase 1A:** Silent book → 4 chips fetch & sum shapes (`50 / s`) | 79 | 19.5 s | — | 19.5 s | `0:00.0–0:19.5` |
| `back-to-sound` | **Phase 1B:** Fixed-step stretch (`×8, ×5, ×4, ×4` → `32,000 / s`) → live lullaby | 73 | 18.0 s | 3.0 s | 21.0 s | `0:19.5–0:40.5` |
| **`back-to-sound` subtotal** | *(was 22.7 s → +17.8 s)* | **152** | **37.5 s** | **3.0 s** | **40.5 s** | **`0:00.0–0:40.5`** |
| `the-other-way` | **Phase 2A:** Confession → 3-min parallel denoising (passes 0→6) + synced loupe | 121 | 29.9 s | 2.4 s | 32.3 s | `0:40.5–1:12.8` |
| `the-other-way` | **Phase 2B:** 8M-number wall → zoom to coarse slices → decoder stretch into Ch. 8 | 40 | 9.9 s | — | 9.9 s | `1:12.8–1:22.7` |
| **`the-other-way` subtotal** | *(was 31.6 s → +10.6 s)* | **161** | **39.8 s** | **2.4 s** | **42.2 s** | **`0:40.5–1:22.7`** |
| **Chapter 7 total** | *(was 54.3 s → +28.4 s)* | **313** | **77.3 s** | **5.4 s** | **82.7 s** | **`0:00.0–1:22.7`** |

---

## 5. Factual checks

1. **EnCodec 32 kHz upsampling strides — arithmetic/model mix-up in both the brief and `strip-1.jpg`:**
   - **Brief note correction:** `8 · 5 · 4 · 2 = 320`, not `640`. `[8, 5, 4, 2]` (stride 320) is the **24 kHz** EnCodec (`24,000 / 320 = 75 Hz`). MusicGen's **32 kHz** EnCodec (`facebook/encodec_32khz`, 50 slices/s) actually uses **`upsampling_ratios = [8, 5, 4, 4]`** (`8 × 5 × 4 × 4 = 640`; `32,000 / 640 = 50 Hz`), applied in forward order by `SEANetDecoder` (`50 → 400 → 2,000 → 8,000 → 32,000 / s`).
   - **Existing strip bug:** `strip-1.jpg` at `529.60 s` labels the decoder pyramid `×2 / ×2 / ×2` (= `×8` total), and `533.60 s` tags `layer 1` as `50 / s` instead of `400 / s`. Both must be fixed to `×8, ×5, ×4, ×4` (`50 → 400 → 2,000 → 8,000 → 32,000 / s`).
   - **Abstraction note for our visual:** Each `ConvTranspose1d` mathematically inserts `stride - 1` zeros between points and convolves with a learned kernel (which directly causes the spectral aliasing peaks in Deezer's ISMIR 2025 paper). However, intermediate layers operate on multi-channel hidden feature tensors (not 1D PCM audio) before a final `Conv1d` projects to 1 channel at 32 kHz. Drawing them as "points" gaining evenly spaced gaps and only calling the final output "32,000 numbers a second" keeps the visual abstraction honest.

2. **Residual codebooks summing back together:**
   - **Accurate.** In EnCodec's 4-level RVQ, decoding retrieves one vector from each of the 4 tables (size 2,048) and sums those 4 vectors element-wise (`z_q = e_1 + e_2 + e_3 + e_4`) into one 50 Hz latent vector. Because they sum in latent ("summary") space—not raw waveform space—phrasing it as *"add them into one summary"* (consistent with Chapter 3's *"ready-made summaries, called sound shapes"*) is technically faithful.

3. **Google's Lyria / Gemini as a diffusion model, and "made our lullaby":**
   - **Accurate for Lyria 3+ inside Gemini, with two checks to verify:**
     - Google DeepMind's Lyria 3 / 3.5 / 4 model cards confirm the architecture uses **latent diffusion applied to temporal audio latents** (paired with transformer conditioning). Earlier Lyria 1 (2023) was not a pure latent-diffusion model, so tying the claim to *"Google's Lyria inside Gemini"* is accurate because the Gemini app runs Lyria 3+.
     - **Track length check:** Initial Gemini Lyria 3 Clip outputs were 30 seconds, while Lyria 3 Pro / 3.5 in Gemini produces ~3-minute songs. Since the real lullaby plays past `2:05–2:07` in [strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-2.jpg), verify the lullaby was indeed generated with full-length Lyria 3 Pro / 3.5 in Gemini so *"three-minute grid"* matches the actual demo track.

4. **Latent diffusion needing a decoder — and a crucial caution for Chapter 8:**
   - **True that latent diffusion requires a decoder:** Because Lyria 3 denoises compressed temporal audio latents (not raw 48 kHz samples), a neural decoder/vocoder must upsample the latents back into PCM audio.
   - **Do not fabricate Lyria's exact latent rate or stride numbers:** Google has not published Lyria 3's exact decoder strides or latent Hz, so our script deliberately says *"dozens of slices a second"* and labels the zoomed grid `compressed` rather than reusing MusicGen's `50 / s` or `×8, ×5, ×4, ×4`.
   - **Watch the handoff into Chapter 8 ([narration.md](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/narration.md), `the-mark`):** Deezer's ISMIR 2025 paper (*"A Fourier Explanation of AI-music Artifacts"*) specifically derives comb spikes from **transposed-convolution** upsamplers (and tested open codecs + Suno/Udio, not Lyria 3; Google also adds an intentional **SynthID** watermark). Not every possible upsampler leaves identical comb spikes (e.g., non-transposed upsampling or iSTFT heads behave differently). Chapter 7's wording (*"so a decoder still has to stretch it back into sound"*) stays completely accurate; just double-check in Chapter 8 whether your actual Gemini/Lyria lullaby exhibits comb spikes before displaying our lullaby's own spectrum as proof of transposed-conv peaks.

5. **"Like an AI image generator" (and the spectrogram trap):**
   - **Sound analogy:** Modern image generators (Stable Diffusion, Imagen, Flux) are likewise *latent* diffusion models—denoising a compressed 2D latent grid in parallel and decoding it with a VAE upsampler.
   - **Visual correction:** Current [strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-3.jpg)–[strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch7/strip-4.jpg) make diffusion look like it denoises a high-res *spectrogram image* (2022 Riffusion-style). Visualizing Lyria's canvas as a **compressed 2D time-by-features grid** that zooms into coarse vertical slice columns is both truer to temporal audio latents and makes the need for a decoder self-evident.
