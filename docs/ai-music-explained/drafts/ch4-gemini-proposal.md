Here is the expansion proposal for Chapter 4 (*The next token*), checked against [brief.md](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/brief.md), [narration.md](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/narration.md), and all five frame strips ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-1.jpg), [strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-2.jpg), [strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-3.jpg), [strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-4.jpg), [strip-5.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-5.jpg)).

---

## 1. Where a viewer gets lost or under-convinced today (ranked)

### 1. The stagger ("delay pattern") is one rushed sentence, never explains *why* it's needed, and has a broken visual ([strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-2.jpg) `343.70–345.70 s`, [strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-3.jpg) `347.70–359.70 s`)
- **Concept gap:** Chapter 3 just established that layer 2 is the leftover after layer 1 (and 3 after 2, 4 after 3). Yet `pick-and-repeat` never connects that dependency to the stagger: a viewer wonders *"why not just predict all 4 tokens of slice 1 in one vertical column?"* Without seeing that layer 2 *cannot* guess until layer 1 of its slice is locked in, the diagonal staircase looks like arbitrary choreography.
- **Visual failure on the strips:** Sequential filling barely runs for 4 seconds (`343.70–347.70 s`) without showing its real cost (`36,000` guesses). Then at `349.70–355.70 s`, cryptic **white dots** populate the upper-left triangle (plus a stray outlined dot sliding along layer 4) while **four yellow picks rise out of a single shared 2,048 grid** instead of four separate tables. Finally, `357.70–359.70 s` jumps to `50 guesses` without visibly linking *1 step = 1 completed slice* back to Chapter 3's 50 slices a second.

### 2. "A transformer reads every token laid down so far and calculates the odds" is a literal black box ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-1.jpg) `327.70–329.70 s`, [strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-2.jpg) `335.70–337.70 s`)
- **Named, not shown:** At `327.70–329.70 s`, the transformer is literally a **white rectangle with the word `transformer` printed on it**, squished into the bottom quarter of a cream screen while an idle 3D ridgeline plot occupies the top half. One chip (`52`) briefly highlights yellow, then arrows shoot up into a grid of anonymous blue squares.
- **Disconnected odds:** At `335.70–337.70 s`, bars rise in clusters across 2,048 tiny pixels, but the viewer never sees **Chapter 3's actual wave-shape tiles**, sees no probabilities, and gets no intuition for *why* those specific shapes climbed high while the rest stayed flat.

### 3. "Spot it and bring it right back" looks like magical copy-paste—and overclaims for MusicGen ([strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-4.jpg) `365.70–377.70 s`, [strip-5.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-5.jpg) `379.70–381.70 s`)
- **Mechanism gap:** At `379.70–381.70 s`, one yellow arc points back to `chorus` and an **identical-looking block of yellow bars** instantly appears to the right of `now` in under 2 seconds. Nothing shows *how* the model notices it's chorus time (matching the lead-in) or *how* that actually brings the chorus back (spiking the odds of those chorus shapes in the 2,048 table, so sampling re-writes the hook rather than copy-pasting it). And we never hear the returning chorus land.
- **Dead motion & factual stretch:** `365.70–367.70 s` wastes 4 seconds re-displaying the 3D ridgeline plot only to vanish it at `369.70 s`, and attributing a 3,000-step (1-minute) lookback to MusicGen conflicts with MusicGen's 30-second (1,500-step) context window (detailed in Section 5).

### 4. "Picks one of the likely candidates" never explains *why* it doesn't just pick #1 ([strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-2.jpg) `339.70–341.70 s`)
- **Under-convinced viewer:** Five white peaks flash, one turns yellow (`339.70 s`), and `1,517` lands in `?` (`341.70 s`)—all in 4.5 seconds. Any attentive viewer immediately asks: *"If one sound shape has the highest probability, why wouldn't it always pick that one?"* Without showing the failure mode of always grabbing #1 (stiff, repeating loops), probabilistic sampling feels arbitrary.

### 5. Visual-language & continuity breaks with rebuilt Chapters 2–3 ([strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-1.jpg) `315.70–325.70 s`, [strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-4.jpg) `373.70 s`)
- **Hard cut & style break:** Chapter 3 ends (`315.70 s`) on a full-bleed dark navy instrument screen (open book of `36,000 tokens`, wave-tile strip underneath). Frame `317.70 s` hard-cuts to a **cream background** with a half-height dark viewport, drops Chapter 3's 4-chip column without explanation, and leaves the subject cramped at the bottom through `341.70 s`.
- **Sub-3 s flashes:** The ChatGPT words (`The sea`, `323.70 s`) flip to numbers and disappear in ~2 seconds (`325.70 s`). At `373.70 s`, the yellow highlight on `sound` detaches from the yellow box on `tokens` during the red flashback.

---

## 2. What to expand

All three scenes move onto the **full-frame dark navy instrument screen** (matching `315.70 s` and Chapters 2–3), with zero hard cuts and every visual state held at least 3 seconds.

---

### Expansion A — `like-chatgpt`: Replace the white `transformer` box with live reading + zoom into Chapter 3's wave-tile table

- **Idea explained:** Turning music into discrete tokens lets a transformer run the exact same next-token loop as ChatGPT. "Reading" means the empty `?` slot weighs earlier tokens (strong links to key beats/notes, weak links elsewhere) and turns those clues into live odds across all 2,048 sound shapes in the first table—high for shapes that fit, near zero for shapes that clash.
- **New narration (107 syllables, ~26.5 s):**
  > And notice what just happened: the moment music turns into an alphabet, a machine writes it the exact same way ChatGPT writes a sentence. A transformer scans back across every token so far, weighing which earlier beats and notes matter most. From those clues, it scores all 2,048 sound shapes in the first table—not one rigid answer, but live odds for every shape. Shapes that fit climb high; shapes that clash sink near zero.

- **Visual beat (second by second, 0.0–26.5 s):**
  - **0.0–3.2 s (match zoom from Ch 3's book):** Stay on Chapter 3's open book (`315.70 s`). Camera zooms straight into one line of tokens on the page, resolving the tiny blue cells into a clean central row of dark token chips (`1,409`, `832`, `1,104`, `1,941`, `377`, `1,630`, `52`, `1,288`, `940`)—with the other three layers subtly visible as dim ghost rows beneath them so we don't contradict Chapter 3—ending in a glowing yellow dashed `?` chip.
  - **3.2–9.1 s (Phase 1 — ChatGPT parallel, given full breathing room):** The music row nudges slightly below center. Directly above it, a `ChatGPT` pill fades in and types a short sentence (`The robot drifts off to` + `?`, held clearly readable through `6.0 s`), then each word smoothly flips into dark mono token chips (`791`, `5,312`, `574`, `19,327`, `323`, `?`) locked column-for-column above the music chips (`6.0–9.1 s`). Both rows pulse their `?` together, then the text row glides up and dissolves out.
  - **9.1–15.5 s (Phase 2 — what "reading" looks like; no white box):** The music token row settles into the lower third (generous size, centered). From the `?` slot, thin arcs fan leftward to every earlier chip. Most stay dim slate-blue; three or four—the beat pulse four chips back, the ringing chord, the rising note right before `?`—thicken and glow bright yellow, with light pulses flowing rightward from those highlighted chips back into `?`.
  - **15.5–21.2 s (the 2,048 table + red-slashed rigid answer):** The glowing stream from `?` travels up into the upper-central workspace, unfolding **Chapter 3's grid of 2,048 sound-shape tiles** (`table 1 · 2,048` small mono pill) tilted in clean perspective. At `18.0–21.2 s`, a single stark white vertical spike shoots up out of one tile (`not one rigid answer`) and gets crossed out by a crisp red slash (`red = fault`).
  - **21.2–26.5 s (live odds + camera zoom into the wave tiles):** The white spike drops; probability bars rise across the 2,048 grid—a handful climbing tall while most stay flat near zero. At `23.4–26.5 s`, the camera **pushes in (zoom)** onto one active neighborhood of the grid so the squares resolve into **Chapter 3's actual small wave-shape tiles**: three tall blue-yellow bars carry crisp wave shapes and live odds (`1,517 · 19%`, `804 · 14%`, `2,011 · 9%`), while neighboring jagged/clashing wave tiles sit nearly flat (`0.01%`).

---

### Expansion B — `pick-and-repeat` (Phase 1): Show *why* it samples instead of always grabbing #1

- **Idea explained:** Always choosing the single highest-probability bar traps an autoregressive model in repetitive loops. Drawing at random among the likely candidates, weighted by their odds, keeps the music alive and moving.
- **New narration (41 syllables, ~10.1 s):**
  > Always grabbing the top bar traps a song in stiff, repeating loops. Instead, it picks among the likely candidates—weighted by their odds—drops it in place, and asks again.

- **Visual beat (second by second, 0.0–10.1 s):**
  - **0.0–3.9 s (stay zoomed into the wave tiles — zero cut):** A rigid bracket clamps onto the single tallest bar (`1,517 · 19%`). Down in the token strip below, `1,517` drops into `?`, the next step snaps straight onto `804`, then right back into `1,517 → 804 → 1,517`—a tiny red fault loop circles the stuck repeat (`stiff, repeating loops`).
  - **3.9–10.1 s (weighted sampling + advance):** The red loop clears. The near-zero tiles dim to retired grey while the top cluster of likely wave tiles glows bright white. A weighted selector sweeps smoothly across the glowing peaks—spending more beat over taller bars—and settles in **bright yellow on the second-tallest candidate (`804 · 14%`)**, proving visually it isn't always #1. The `804` chip detaches from its wave tile, drops into the `?` slot (turning slate-blue as it locks in), `?` shifts one slot right, and fresh attention arcs fire to recalculate the bars.

---

### Expansion C — `pick-and-repeat` (Phase 2): Unpack the 4-layer dependency, the stagger assembly line, and why 50 guesses = 1 second

- **Idea explained:** Because each layer in a slice fixes the leftover of the layer above it (Chapter 3), lower layers have to wait for upper layers of the *same* slice. Doing them sequentially takes 4 steps per slice (`36,000` guesses). Staggering each layer one step behind the layer above lets MusicGen predict all 4 tables in a single step—finishing 1 complete slice every step, so 50 slices/second = 50 guesses/second, and 3 minutes = `9,000`.
- **New narration (137 syllables + 1.0 s pause, ~34.9 s):**
  > Remember: each slice is four stacked tokens, each fixing the one above it—so lower layers have to wait. In order, that's four steps a slice: 36,000 for our song. With a clever stagger, though, MusicGen predicts all four layers at once. While layer one starts slice four, layer two fixes slice three, layer three fixes slice two, and layer four finishes slice one—each one step behind, with the layers above it already locked in. One step finishes one slice: 50 slices a second now take 50 guesses, and our three-minute lullaby takes 9,000. [pause 1 s: the counter holds on 9,000]

- **Visual beat (second by second, 10.1–45.0 s):**
  - **10.1–16.5 s (pull back to Chapter 3's 4-chip column + show the blocker):** Camera pulls smoothly out from the zoomed tiles and the single row of chips, revealing the **4-row slice grid** (`layer 1` to `layer 4`, each vertical column = 1 slice, recalling Chapter 3's 4-chip stack). Highlight `slice 1` with a yellow outline. Small downward dependency arrows connect `L1 → L2 → L3 → L4`; when `L2–L4` briefly try to fire at the same time as `L1`, they flicker red and stall (`wait`), then light up one by one top-to-bottom (`L1`, then `L2`, then `L3`, then `L4`) as `L1` locks in first.
  - **16.5–20.2 s (cost of sequential order):** `slice 2` fills top-to-bottom the same slow way (`step 5, 6, 7, 8`) while a dark mono counter in the upper right ticks `4 steps / slice` → projects out to `36,000 guesses` in muted slate.
  - **20.2–24.6 s (stagger transformation + 4 separate tables):** The grid clears cleanly and **zooms in on the first 4 slice columns** (labeled `slice 1`–`slice 4` subtly beneath). Above them sit **four stacked, compact dark probability strips** (one for each of the 4 EnCodec tables, replacing the inaccurate single grid—still cleanly centered). In rapid 1-2-3-4 ramp-up beats, `L1` fills slices 1–3, `L2` fills slices 1–2, `L3` fills slice 1—leaving the crisp `/` **yellow diagonal active frontier** with **zero mysterious white dots**.
  - **24.6–36.2 s (the assembly-line walkthrough):** As the narrator names each layer, a focused yellow highlight steps down the diagonal one cell at a time, flashing the matching table strip above and lighting the short downward arrows inside each column to show its upper layers are **already locked in blue**:
    - `layer 1` starts `slice 4` (table 1 flashes),
    - `layer 2` fixes `slice 3` (arrow from locked `slice 3 / L1`; table 2 flashes),
    - `layer 3` fixes `slice 2` (arrows from locked `slice 2 / L1–L2`; table 3 flashes),
    - `layer 4` finishes `slice 1` (arrows from locked `slice 1 / L1–L3`; table 4 flashes; `slice 1` flashes crisp complete!).
    Then all **four table strips flash simultaneously** on one beat: all 4 yellow cells lock in together, and the `/` diagonal advances smoothly right (`slice 5/4/3/2`, then `6/5/4/3`)—one completed slice column turning crisp blue on every single beat.
  - **36.2–40.2 s (compress to 1 second = 50 guesses):** Camera zooms out horizontally so the columns pack tightly across a `1 second` bracket (`50 slices` beneath), the yellow diagonal racing smoothly to the right edge as the counter climbs cleanly to glowing yellow **`50 guesses`**.
  - **40.2–45.0 s (pull out to 3 minutes = 9,000 guesses):** Camera pulls all the way out to the full `3 minutes` bracket—4 rows of real EnCodec token bars sweeping across our lullaby—while the counter spins up to glowing yellow **`9,000 guesses`**, holding from `44.0–45.0 s` with a subtle live pulse along the active leading edge (no frozen hold).

---

### Expansion D — `close-enough`: Replace copy-paste with lead-in matching → odds spike → real chorus audio

- **Idea explained:** At 50 steps/second, a full-song token model holds the entire 3-minute track in one window, shrinking a 1-minute gap from 2.5 million raw numbers (Chapter 2) to just `3,000 steps`. "Bringing the chorus back" isn't copy-paste: when the same lead-in returns, attention matches the earlier lead-in, checks what tokens followed it, and spikes those chorus shapes' odds in the 2,048 table—writing the hook back in naturally.
- **New narration (86 syllables + 1.8 s audio payoff, ~23.0 s):**
  > Even better: at 50 steps a second, a full-song token model holds the whole track in one window. That chorus from a minute ago isn't two and a half million numbers away—it's just 3,000 steps back. When the same lead-in returns, it spots the match, checks what followed, and spikes the odds on those chorus shapes—writing the hook right back in. [pause 1.8 s: the chorus tokens lay down live as the real chorus briefly plays]

- **Visual beat (second by second, 0.0–23.0 s):**
  - **0.0–6.4 s (Phase 1 — seamless full-track view; cut the stray 3D ridgeline):** Stay directly on the 4-layer token bar track from `pick-and-repeat` (the `9,000` counter dissolves out; the real spectrogram of our lullaby slides cleanly into view below `tokens`). The yellow playhead (`now`) sits about 75% across the track (just past the second verse's lead-in). A wide fan of faint slate-blue attention arcs opens leftward from `now` across the entire song so far—visibly using the exact same arc language introduced in `like-chatgpt`.
  - **6.4–10.0 s (Chapter 2 wall callback, fixed alignment):** The `chorus` region a minute back highlights yellow (locked identically across both `tokens` and `sound`). A red dashed arc fires left from `now` and stretches off the left edge of the frame (`2,646,000 numbers` red pill—held cleanly for 3.6 s so a muted viewer catches it).
  - **10.0–13.6 s (collapsed to 3,000 steps):** The red arc retracts; one bold glowing yellow arc bridges `now` back to `chorus`, tagged `3,000 steps` above and `chorus |--- 1 minute ---| now` beneath.
  - **13.6–17.0 s (Phase 2 — spotting the lead-in):** Camera zooms subtly toward the span from `chorus` to `now`. Two crisp matching yellow brackets pulse together on the **short lead-in right before `now`** and the **identical lead-in right before the first `chorus`**, connected by bright yellow arcs. The arc head then hops one beat rightward—locking directly onto the opening tokens of the first chorus (`checks what followed`).
  - **17.0–23.0 s (odds spike + live chorus regeneration + real audio):** A circular/rounded **magnifier loupe** opens cleanly at `now`, revealing a miniature view of the **2,048 probability bars**. As bright yellow pulses stream along the arc from the first chorus into the loupe, the chorus shapes' bars **shoot sharply upward**. Beat by beat, golden token bars drop in to the right of `now` (with subtle bar-height variations relative to the first chorus—visibly *regenerated*, not copy-pasted!) while the real spectrogram fills in beneath. Over the final **1.8 s (`21.2–23.0 s`)**, the real audio of our lullaby's returning chorus swells briefly in sync with the moving playhead, setting up Chapter 5's immediate interruption (*"Wait—there's a catch..."*).

---

## 3. What to leave alone, and why

- **The 3-scene spine (`like-chatgpt` → `pick-and-repeat` → `close-enough`):** The logical arc—*how one next-token distribution works → how sampling and staggering scale to 9,000 guesses → how compression solves Chapter 2's long-range memory wall*—is already the cleanest sequence. Keep all three scene IDs.
- **The ChatGPT sentence → token-number parallel (`like-chatgpt`, [strip-1.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-1.jpg) `323.70–325.70 s`):** Stacking text tokens directly over audio tokens is an instant, jargon-free aha. Keep the visual idea—just move it onto the dark screen and hold it >3 s.
- **The single white bar + red slash (`like-chatgpt`, [strip-2.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-2.jpg) `331.70–333.70 s`):** Instantly communicates "not one rigid answer" even with sound off, and uses red strictly for a rejected/fault state.
- **The `50 guesses` (`1 second`) → `9,000 guesses` (`3 minutes`) zoom-out and 1-second hold (`pick-and-repeat`, [strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-3.jpg) `357.70–361.70 s`, [strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-4.jpg) `363.70 s`):** Strong pacing payoff that echoes Chapter 1 (*"9,000 tiny guesses"*) and sets up Chapter 5 (*"at every one of those 9,000 steps"*).
- **The red dashed `2,646,000 numbers` flashback snapping into the yellow `3,000 steps` arc (`close-enough`, [strip-4.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-4.jpg) `373.70–377.70 s`):** Direct visual payoff to Chapter 2's wall. Keep it intact (with the `sound`/`tokens` boxes properly aligned).
- **What stays out of Chapter 4:** Do not explain prompt steering/cross-attention (Chapter 5), training datasets / how the transformer learns its weights (Chapter 6), or decoding tokens back into audio (Chapter 7).

---

## 4. New running time & scene-by-scene timing sketch

- **Current Chapter 4:** `66.0 s` (`5:15.7–6:21.7`)
- **Proposed Chapter 4:** **`94.5 s`** (`5:15.7–6:50.2`, **+28.5 s** — dead-center of the 85–100 s budget; total spoken count = 371 syllables at ~4.05 syl/s = 91.6 s + 2.8 s explicit pauses/audio)

| Scene ID | Visual phases | Old time | New time | Delta | Syllables + pauses | Timing breakdown (local) |
|---|---|---:|---:|---:|---|---|
| **`like-chatgpt`** | **2 phases:** (1) Book zoom & ChatGPT token parallel; (2) Attention reading + 2,048 wave-tile zoom | 21.9 s | **26.5 s** | +4.6 s | 107 syl (~26.4 s) | `0.0–9.1 s` Phase 1 (book → chips + ChatGPT parallel)<br>`9.1–15.5 s` Phase 2a (attention arcs weighing past tokens)<br>`15.5–21.2 s` Phase 2b (table 1 grid + red-slashed spike)<br>`21.2–26.5 s` Phase 2c (odds bars + zoom into wave tiles) |
| **`pick-and-repeat`** | **2 phases:** (1) Why sample (greedy loop vs. weighted pick); (2) 4-layer dependency, stagger assembly line, `50` → `9,000` | 26.9 s | **45.0 s** | +18.1 s | 178 syl (~44.0 s) + 1.0 s pause | `0.0–3.9 s` Phase 1a (greedy #1 loop fault)<br>`3.9–10.1 s` Phase 1b (weighted pick + chip drop)<br>`10.1–20.2 s` Phase 2a (pull back to 4 layers, wait rule, `36,000`)<br>`20.2–36.2 s` Phase 2b (4 tables + stagger `slice 4→1` walk)<br>`36.2–40.2 s` Phase 2c (`1 second` / `50 guesses`)<br>`40.2–45.0 s` Phase 2d (`3 minutes` / `9,000` + 1.0 s hold) |
| **`close-enough`** | **2 phases:** (1) Full-track window + `2,646,000` → `3,000` collapse; (2) Lead-in match → odds loupe → chorus audio | 17.1 s | **23.0 s** | +5.9 s | 86 syl (~21.2 s) + 1.8 s audio | `0.0–6.4 s` Phase 1a (whole-track window + attention fan)<br>`6.4–10.0 s` Phase 1b (red `2,646,000 numbers` flashback)<br>`10.0–13.6 s` Phase 1c (yellow `3,000 steps` / `1 minute` arc)<br>`13.6–17.0 s` Phase 2a (lead-in match → check what followed)<br>`17.0–23.0 s` Phase 2b (odds loupe spikes + chorus writes & plays 1.8 s) |
| **Total** | **6 visual phases across 3 scenes** | **66.0 s** | **94.5 s** | **+28.5 s** | **371 syl + 2.8 s** | **5:15.7–6:50.2** |

---

## 5. Factual checks

1. **MusicGen's 30-second context window vs. "look back across the whole song … 3,000 steps back" (judgment & fix):**
   - **Fact:** Meta's MusicGen (Copet et al., 2023) is trained on **30-second audio segments** = **1,500 steps** at 50 Hz. For tracks longer than 30 seconds, it slides a 30-second window forward with overlap (~10–20 s), so MusicGen itself **cannot** attend 1 minute (3,000 steps) back.
   - **Problem in current script:** Because `pick-and-repeat` names `MusicGen` and `close-enough` immediately says *"the transformer can look back across the whole song so far … 3,000 steps back"*, a viewer naturally reads that as a claim about MusicGen. By contrast, the *architecture family*—a causal token transformer over compressed codec tokens, as scaled up in full-song systems—easily holds 3,000–9,000 steps in a single attention window.
   - **Recommended wording (zero hedge, zero aside):** Shift the subject cleanly at the start of `close-enough` from *"the transformer"* to **"a full-song token model"**:
     > *"Even better: at 50 steps a second, a full-song token model holds the whole track in one window. That chorus from a minute ago isn't two and a half million numbers away—it's just 3,000 steps back."*
     This stays completely true, flows without a parenthetical caveat, and connects directly back to Chapter 3 (*"big apps like Suno... core recipe traces back to... MusicGen"*) and Chapter 9 (*"a token model"*).
   - *(Optional explicit variant, if you want to surface MusicGen's 30 s limit directly without hedging: `"MusicGen's open model keeps 30 seconds in view; a full-song token model holds the whole track in one window."` — adds ~2.5 s and stays purely declarative, though I recommend the tighter version above so momentum stays on the wall being solved.)*

2. **One shared 2,048 table vs. four separate tables (bug in current visuals & ambiguous narration):**
   - **Fact:** EnCodec uses **4 distinct RVQ codebooks** (each with 2,048 entries), and MusicGen's transformer has **4 separate linear output heads** producing **4 separate 2,048-way probability distributions** simultaneously at each step.
   - **Bug today:** [strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-3.jpg) (`351.70–359.70 s`) draws all 4 simultaneous yellow picks rising out of **one shared 2,048 grid**.
   - **Fix in proposal:** Specify `"in the first table"` in `like-chatgpt`, and show **four stacked probability strips** firing in parallel above the staggered grid in `pick-and-repeat`.

3. **Delay-pattern geometry, cryptic white dots, and `9,000` vs. `9,003` steps:**
   - **Fact:** Under MusicGen's delay pattern `(0, 1, 2, 3)`, at step $t$ the transformer outputs `L1(slice t)`, `L2(slice t-1)`, `L3(slice t-2)`, and `L4(slice t-3)` simultaneously; each layer sees all coarser layers of *its own slice* predicted at prior steps and summed into the step-$t$ input embedding. Generating $T$ slices takes $T + 3$ forward steps (53 steps for 1 s; **9,003 steps** for 3 minutes, accounting for the 3-step ramp-up/flush).
   - **Bug today:** [strip-3.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-3.jpg) (`349.70–355.70 s`) draws slice-aligned columns (active `/` diagonal) *while* scattering unexplained white dots across the upper-left triangle. In a slice-aligned view, there are no pad tokens on the left (pad tokens sit in the *lower-left* triangle only in a step-aligned view).
   - **Fix in proposal:** Keep slice-aligned columns (matching Chapter 3's 4-chip column), remove the white dots entirely, and animate the clean 3-step ramp-up into the `/` diagonal. Rounding `9,003` to `"9,000 guesses"` and the steady-state rate to `"50 guesses a second"` is a 0.03% rounding that stays accurate and matches Chapters 1, 5, 7, and 9.

4. **Sampling (`top-k = 250`) and greedy repetition:**
   - **Fact:** MusicGen samples independently from each of the 4 heads' distributions using **top-k sampling (`k = 250`, temperature `1.0`)** by default (plus classifier-free guidance when text-conditioned, which belongs to Chapter 5). Greedy argmax (always taking #1) causes degenerate repetition loops in autoregressive audio and language models.
   - **Check:** Our proposed phrasing (*"Always grabbing the top bar traps a song in stiff, repeating loops. Instead, it picks among the likely candidates—weighted by their odds"*) is accurate without overloading the viewer with `250` alongside `2,048`, `50`, `36,000`, `9,000`, and `3,000`. Dimming the near-zero tiles while glowing the top candidate cluster visually reflects top-k truncation cleanly.

5. **`2,646,000 numbers` vs. EnCodec's 32 kHz input rate:**
   - **Fact:** 1 minute at Chapter 2's raw CD rate (44,100 Hz) = **2,646,000 numbers** (*"two and a half million numbers"*). At MusicGen's 32,000 Hz input rate, 1 minute is **1,920,000 numbers**.
   - **Check:** Keeping `"two and a half million numbers"` and the `2,646,000 numbers` pill is **correct** because it directly compares back to Chapter 2's raw-audio wall (44.1 kHz), not EnCodec's downsampled input—just make sure the visual flashback evokes Chapter 2's raw-number ribbon rather than EnCodec's 32 kHz slices.

6. **Spatial clustering on the 2,048 grid & non-cloning chorus return:**
   - **Fact:** Codebook indices in EnCodec are unordered, so probable tokens wouldn't naturally form neat 2D Gaussian hills unless the grid is sorted by acoustic similarity; showing similar-looking wave tiles grouped together when we zoom in makes that illustrative ordering visually honest.
   - **Fact:** Self-attention regenerates the chorus token-by-token by raising the logits of the matching chorus shapes, rather than copying a slice block verbatim—so the returning yellow token bars in `close-enough` (`17.0–23.0 s`) should show slight, realistic variations compared to the first chorus instead of the verbatim clone currently drawn at [strip-5.jpg](file:///private/tmp/claude-501/s/771527727756/scratchpad/rest/ch4/strip-5.jpg) `381.70 s`.
