**Voice sync — every animation on its word**

Status: **Design, 29 October 2026; revised the same day after the creator's decisions (VS-12). Steps 1–4 of VS-11 built the same day; the hand trial on SC01, SC27 and SC46 waits for the creator's OK (VS-13).** Checked against `main` at `8db86fd`. Where the build differs from the design above, VS-13 says so. Section IDs (VS-xx) are stable, so comments can refer to them. Like the other plans, it carries no time estimates; the build order is in VS-11.

The revision:

- **retimes the animations themselves, not the clock.** Each animation's window in the code is moved onto its word and its length adjusted. Nothing in a scene plays faster or slower than it was drawn. When a scene still cannot fit within the limits, pauses in the voice are cut (VS-07);
- **adds exact word alignment for Kokoro and the mic**, instead of estimated words (VS-03);
- keeps the lead at 0.15 s before the word;
- **anchors nearly every moment**, so free stretches are rare (VS-06);
- **limits the work to AI Explained V2** (`every-ai-model-explained-2`). It is not a default for other boards.

---

**VS-01 · Outcome and scope**

When the narration says "It didn't", the red line strikes the claim *on* "didn't". It does not land somewhere in the sentence because the drawing happened to be timed that way. That holds for nearly every animation in the scene, not only for the first beat of each sentence. It keeps holding after the voice is made again, after a sentence is reworded, and after the drawing's code is edited by hand.

- **Events.** A list of everything that happens on screen in a scene, with its start and end. It is found by running the drawing's code, so it is exact (VS-04).
- **Exact words.** Every clip gets word times from forced alignment against its known text (VS-03).
- **Anchors.** Nearly every moment on screen is tied to a word. A model proposes them and the creator adjusts them (VS-06).
- **Solver.** It moves each animation onto its word and fits its length to the room before the next one. When a scene runs over even so, it cuts the voice's pauses (VS-07).
- **Baked into the code.** The new windows are written into the scene's code, the way the hand-made `RETIME` tables already are. Every player (Animatic, Review, Editor, MP4 export, thumbnails) plays them with no change. The scene's visual clock is dropped, because the drawing is now timed to the voice itself.

**Not in scope:** other boards; changing what a drawing shows; Blender takes; music sync (ED-10).

---

**VS-02 · What exists today**

| Area | Today | File |
|---|---|---|
| Word timings | Every voice clip's analysis has `words` with start and end. They are exact for ElevenLabs (its alignment), and **estimated** for Kokoro and the mic: placed by character share between the clip's silences. `WordSource` already names `whisper`, but no alignment runs. | `tools/audio-analysis.ts`, `src/editor/analysis.ts`, `renders/voice/<board>/analysis/` |
| Scene layout | `applyMeasuredVoice` lays parts end to end (0.18 s breath, written pauses, lead, tail). | `src/storyboard/voice-timing.ts` |
| Pause cutting | The Editor's condense shortens silences tier by tier (breaths, phrase and word gaps, written pauses, tail), never below `FLOORS` (written pause 0.4 s, transition 0.2 s, breath 0.08 s, …). It is driven by a scene length or ranges in `doc.edit.scenes[id]`. | `src/editor/condense.ts` (`solveScene`) |
| Visual clock | It maps voice time to drawing time. It has one knot per sentence and one per silence. Between knots it holds and then catches up, or, with "Slow evenly", it is linear. | `voice-timing.ts` (`sampleClock`, `visualTime`) |
| Cues | Beats, type and sfx are `[seconds, text, {part, at}]`, a description of the drawing, not its timing. | `src/storyboard/types.ts` |
| Compiling a drawing | `animaticSource` is the single place a drawing is compiled: kit, then style, then the scene's code in its own function scope. A scene's code already carries its shared kits inlined. | `src/storyboard/animatic.ts` |
| Drawing timing | A drawing is `draw(c, s, d)`. Its animations are literal windows in drawing seconds, nearly all through the kit's `seg(s, a, b)` (also inside `pop` and `fade`) or a scene's `sg = (a, b) => seg(s, a, b)`. On V2, about 1,270 `seg`/`sg` calls go through it, against 6 hand-written `(s - n)` terms. 15 scenes play their kit through a `RETIME` table. | `ANIMATIC_KIT`, each look's `scenes[id].code` |

---

**VS-03 · Exact words for every clip**

Estimated words are typically 0.1–0.3 s off within a sentence. That is enough to land on the right word, not on its first syllable. So every clip from Kokoro or the mic gets **forced alignment** against its known text:

- A new `tools/voice/align.py` runs the alignment step of WhisperX: a wav2vec2 phoneme model, CTC-aligned to the sentence's text. **No transcription** is done, because the text is known. That makes it fast and immune to mishearing.
- It runs once per clip, after the clip is made or recorded. It writes `clip-<id>.align.json` beside the WAV, the same file ElevenLabs' alignment uses. The analysis then reads exact words from it (`source: 'whisper'`) instead of estimating them.
- It installs into its own Python environment, like `xtts.py`'s. The models are about 360 MB, downloaded once.
- If alignment fails on a clip, the analysis falls back to estimated words for that clip, and the sync report marks every anchor on it as "estimated".

---

**VS-04 · Events: found by running the code**

Reading the code would miss timing that is computed, that lives in a kit, or that goes through `RETIME`. So the extractor **runs** each scene's drawing instead:

1. Compile the scene the way the player does, with two changes:
   - **Each `seg(` call in the scene's code is given a site number** (`__seg(site, s, a, b)`). Each call reports its site, its arguments and the value it returned. The calls inside `pop` and `fade` report through the site that calls them.
   - **The canvas is a stub** (a `Proxy` whose methods do nothing), so no pixels are drawn.
2. Step `draw` through the scene at 60 steps a second of drawing time.
3. For each site, and each distinct `[a, b]` it was called with, the **event** starts at the first `s` where the value leaves 0 and ends where it first reaches 1. Because this is measured from the `s` that `draw` receives, a `RETIME` table or a kit's own clock is already folded in.
4. **Name** each event from the code around its site. The extractor parses it with `acorn`:
   - The key it sits under (`group.strike`, `chart.drop`).
   - The function it is in (`g27Frame`, `sc57`).
   - The nearest comment above it.
5. **Group** events that start within 0.1 s of each other and come from the same parent key into one *moment* (a card's frame, title and shadow). An anchor ties a moment, and everything in it moves together.

What it does not catch:

- **Ambient motion** (`o.t = s`, loops, pulses). It is not an event: it runs in real time and keeps the picture alive.
- **Hand-written time math** (6 terms on V2) and `land(s, t)` (raw `s - t`). The extractor lists these as **unmanaged**. They are rewritten through `seg` once, by hand, before that scene is synced.

A typical scene gives 20–60 events, or 8–25 moments.

---

**VS-05 · Data structure**

On each scene, next to `beats`:

```ts
interface SceneSync {
  /** codeKey of the drawing the events were found in (the code before any sync was baked into it, VS-08). */
  code: string;
  events: SyncEvent[];
  anchors: SyncAnchor[];
  /** The last solve: each moment's window before and after, the pauses it cut, what it could not fit. Written, never read back. */
  solved?: {
    at: number;
    moved: { moment: string; from: [number, number]; to: [number, number] }[];
    cut: { gap: string; from: number; to: number }[];
    unfit: { moment: string; why: string }[];
  };
}
interface SyncEvent {
  id: string;            // stable within the code: `${site}:${a}-${b}`, e.g. "s412:6.15-6.75"
  from: number; to: number;   // drawing seconds, as drawn
  name: string;          // "group.strike" (from the code)
  what?: string;         // "red line strikes the claim" (model-written, VS-06)
  moment: string;        // the moment it moves with (VS-04 step 5)
  site: { fn: string; line: number };
}
interface SyncAnchor {
  moment: string;
  part: string;          // narration part id
  word: number;          // index of the word in that part's text
  said: string;          // the word itself, to find it again when the sentence is reworded
  edge: 'start' | 'end'; // which end of the moment lands on the word (default start)
  lead: number;          // seconds the moment starts before the word: 0.15
  by: 'hand' | 'model';
  confidence?: number;   // the model's, 0..1
}
```

Words are counted the way the voice analysis counts them (the part's text split on spaces), so `word` indexes straight into the clip's aligned `words`.

**Baked into the code.** The solver writes the new windows at the top of the scene's code as a generated block:

```js
// ===== voice sync (generated, do not edit: the creator's anchors are in the plan; solved 2026-10-30) =====
const __SYNC = { "s412:6.15-6.75": [7.02, 7.48], "s413:6.7-7.3": [7.44, 8.04], /* … */ };
const __seg = (site, s, a, b) => { const w = __SYNC[site + ':' + a + '-' + b]; return w ? seg(s, w[0], w[1]) : seg(s, a, b); };
// ===== end of voice sync =====
```

Every `seg(` in the scene's own code becomes `__seg(<site>, `. A sync run first strips the block and turns `__seg(<n>, ` back into `seg(`, so it always starts from the drawing as drawn, and syncing again never compounds. Hand edits to the scene's code go into the drawing as drawn; VS-08 says how.

---

**VS-06 · Anchoring: the model proposes, the creator adjusts**

There is one model call per scene. It runs on the board's engine and model, at the effort the creator set; it never lowers the effort. It receives:

- the scene's narration, each sentence with its words numbered;
- its moments, each with its time, its events' names and comments, and two lines of code around each site;
- its beats and on-screen type (the plan's own description of what happens when).

It returns JSON: for **every** moment, one word with an edge and a confidence. It also returns the short `what` description for each event.

The rules in the prompt:

- **Anchor every moment that the narration can carry.**
  - Prefer the word that names what appears: the noun, number or verb it shows ("strikes" → the strike, "2004" → the photo, "100 billion" → the drop).
  - Otherwise prefer the word where the thought that the moment belongs to begins: a card's frame on the sentence's first word, a camera move on the clause it leads into.
- Leave a moment free only when no sentence carries it, such as a settle at the very end or a hold in a written pause. Free moments are reported, and should be rare.
- Keep the drawing's order. If two anchors would cross, keep the one whose word is the clearer match, and move the other to a word on the right side.
- An event that sets up the next sentence anchors to that sentence's first word, never to the end of the one before.

Anchors come back with `by: 'model'`. The creator's own anchors are `by: 'hand'`, and the model never changes them. A run again keeps hand anchors and replaces model anchors only. Cost on V2: 64 calls, each about 3–8k tokens in.

---

**VS-07 · The solver: move and fit the animations, cut pauses when over**

This is a pure function in `src/storyboard/sync.ts`, with tests. Its inputs are the moments, the anchors, and the scene's laid-out parts with their clips' aligned words. Its output is each event's new window, the pauses to cut, and the `solved` report. The scene's time becomes the voice's time: the drawing is timed to the voice, not mapped onto it.

1. **Targets.** Each anchored moment's start is `part.start + word.start − lead` (or its end is `… + word.end`, for `edge: 'end'`). Words are trimmed the way the Editor plays them (`cutClip`), so the target matches what is heard.
2. **Order.** Sort the anchored moments by their drawn start, and keep the heaviest subset whose targets also increase. This is a weighted longest increasing subsequence, O(n log n). Weights are hand 3, model 1 + confidence. Every anchor left out goes into `unfit`, with the anchor it crossed.
3. **Place.**
   - Each anchored moment starts on its target. Its events keep their offsets inside the moment.
   - A free moment is placed in proportion between its anchored neighbours, as it was drawn.
   - The scene's first moment keeps time 0 if it was drawn at 0, so the scene still opens on the scene before's exact last frame.
4. **Fit lengths.** Each moment keeps its drawn length unless the room before the next moment says otherwise:
   - **Too little room** (it would run into the next moment further than it was drawn to overlap): shorten it, down to 0.6× its drawn length and never under 0.2 s.
   - **Too much room** (the still time after it would pass 1.0 s with nothing moving except ambient motion): lengthen it, up to 1.6×, so its motion carries the gap.

   Inside a moment, every event's window is scaled by the same factor about the moment's start, so the moment keeps its shape.
5. **Over the limit: cut pauses.** Two cases.
   - **Still too much room.** A still stretch remains over 1.0 s even at 1.6×. The voice's silences in that stretch are shortened: breaths and gaps first, then the written pause, through the Editor's condense, down to its `FLOORS`. The cuts are written as `doc.edit.scenes[id].gaps`, exactly like hand pause edits, so the Editor shows them and the creator can undo any one. The scene is laid out again and solved again, at most three passes. Whatever is still over is reported.
   - **Still too little room.** A moment does not fit even at 0.6×. First the weaker of the two anchors that squeeze it is dropped, so it rides free. If it still does not fit, the voice waits: the gap before the next sentence is lengthened by what is missing, in `gaps`. That is the one case where the scene grows, and it is reported.
6. **Write.**
   - The new windows go into the scene's code as the `__SYNC` block (VS-05), saved through the look's code save.
   - The cut pauses go into `doc.edit`.
   - The scene's visual clock for that code is removed: its drawing time is now its voice time.
   - The scene's last frame is the drawing's settled end state, as before. A scene after it still opens on that frame, and the cut check (VS-10) confirms it.

The parameters are lead 0.15 s, shortest 0.6× and 0.2 s, longest 1.6×, still limit 1.0 s, at most three passes. They are constants in `sync.ts`, set for V2.

---

**VS-08 · When something changes**

| Change | What happens |
|---|---|
| Voice made again | The clips are aligned (VS-03). `applyMeasuredVoice` lays the scene out. Then the solver runs again from the drawing as drawn, writes a new `__SYNC` block, and drops the clock. Pause cuts the solver made earlier are recomputed; hand pause edits are kept. |
| Sentence reworded | Each anchor finds its word again by `said` in the new text: the same word nearest its old index, else the most similar word. If there is none, the anchor is set aside as `lost`, the creator sees it, and its moment rides free until it is anchored again. |
| Sentence removed | Its anchors are `lost`. |
| Drawing code edited by hand | The edit is made on the drawing as drawn: the code page shows it with the sync block stripped, and saving re-syncs it. Events are found again. Old events are matched to new ones by name + site function + the nearest drawn time, and their anchors carry over. Unmatched anchors are `lost`. |
| A `RETIME` table in the scene | It stays. It is part of the drawing as drawn, and the events are measured through it (VS-04 step 3). |
| "Slow evenly" | It does not apply to a synced scene, which has no clock. |

---

**VS-09 · In the app**

- **Beat panel:** each sentence shows the moments anchored to its words as small tags under the word ("strike ▸ didn't"). The few free moments are drawn dimmer between the sentences. A tag can be dragged onto another word, which writes a `hand` anchor, and the scene is solved again at once. Pauses the solver cut are marked on the timeline, as Editor pause edits are. `lost` and `unfit` anchors are listed at the top of the scene.
- **Buttons, on V2 only:** "Sync this scene" and "Sync the board". These run extraction, the model, then the solver. "Solve again" runs the solver alone.
- **Chat parity:** the in-app chat gets the same three operations as tools (find events, anchor, solve). Rules the creator states are mirrored into `renders/chats/every-ai-model-explained-2/decisions.json`.
- **API:** `POST /api/storyboards/<board>/sync {scene?, step: 'align' | 'events' | 'anchor' | 'solve'}`, and `PATCH … {anchors}` for hand edits. It refuses other boards.

---

**VS-10 · Checks**

- **Solver tests.**
  - Anchored moments start on their words.
  - Crossing anchors drop the lighter one.
  - Lengths stay within 0.6–1.6× and 0.2 s.
  - A still stretch over 1.0 s cuts pauses, never below the floors.
  - An unfittable moment drops an anchor before the voice waits.
  - The first frame is unchanged, and the windows keep the drawing's order.
  - Solving twice gives the same code.
- **Extractor tests.** A stub scene with known `seg` windows, one that plays its kit through `RETIME`, and one with `pop` and `fade`. Stripping and re-baking leaves the code unchanged.
- **Alignment.** On ten V2 clips, aligned word starts are compared with the waveform's onsets (they should be within 0.05 s).
- **On V2:**
  - For each anchored moment, render the frame at its word's time and the frame 0.2 s before. The moment must be under way at the word and not yet started 0.2 s earlier.
  - Every cut is pixel-diffed against the scene before's last frame (must stay at 0.00%).
  - The report lists every scene's anchors, the lengths changed, the pauses cut, and what did not fit, plus the board's length before and after.

---

**VS-11 · Build order**

1. **The solver** (`sync.ts`) and its tests. These are pure and can be checked alone.
2. **The extractor** (`tools/look2d/events.ts`): site numbering, the recording `seg`, the stub canvas, naming, moments, strip and bake; with tests. Run it over V2 and read the event lists.
3. **Alignment** (`tools/voice/align.py` + its environment); the analysis reads the aligned words. Align V2's clips.
4. **A hand trial on three scenes** (SC01, SC27, SC46): anchors written here in chat, then solve and bake, then frames at the words shown to the creator. **Stop for the creator's OK.**
5. **Model anchoring** (VS-06) on the same three scenes, compared with the hand anchors.
6. **Re-sync after a voice job, a reword or a code edit** (VS-08).
7. **Beat-panel tags, dragging, and the buttons** (VS-09), plus the API and chat tools.
8. **Sync the whole of V2**, then the cut check and the report (VS-10).

Steps 1–3 change nothing that plays. Edits under `src/` and `tools/` restart the API, so they are made when no job is running.

---

**VS-12 · The creator's decisions (29 October 2026)**

1. **Word precision:** add forced alignment for Kokoro and the mic (VS-03).
2. **Lead:** motion starts 0.15 s before its word.
3. **Fitting:** adjust the animations' own lengths rather than speeding up or slowing down playback. Cut pauses when a scene is over the limit (VS-07 steps 4–5).
   - *Read as:* "over the limit" is a still stretch that is too long even after the animations are lengthened, and cutting pauses fixes it. The opposite case (too little voice for an animation even at its shortest) drops an anchor, and only then makes the voice wait.
   - Correct this if that is not what was meant.
4. **What is anchored:** nearly every moment; free stretches are rare (VS-06).
5. **Scope:** AI Explained V2 only.

---

**VS-13 · As built, and the hand trial (29 October 2026)**

Steps 1–4 of VS-11 are built. Where the build differs from the design above:

- **Events come from the kit, not from renumbered `seg(` calls (VS-04, VS-05).** Much of a scene's timing is outside its own `seg` calls. `camera()` turns keyframes into windows, and `kin`, `typeOn`, `pop`, `land`, `shake` and `spring` all keep time inside the kit. So the kit's time helpers now go through one lookup, `__warp`. When a scene's code sets the table `__sync`, each helper plays the window that the table gives for the window it was drawn in, in scene seconds (a call on a clock of its own, `s - t`, by that clock's offset). Without a table, every helper takes the same path as before, so frames are bit-identical (tested).
  - The extractor records every window the helpers are asked about, by running the drawing (tools/look2d/events.ts).
  - The bake is one generated block at the top of the scene's own code. No other line changes, and stripping the block gives the drawing as drawn.
  - `camera()` breaks on its eased progress, not its raw keyframe time, when a table is set. `kin` and `typeOn` guard their start on their windows.
- **One new kit helper, `since(s, t, t1)`.** It returns the seconds since `t` and follows the window `t..t1` when a sync moves it. It is for motion that runs on from a moment, such as a loop or a belt. It is listed in the kit's docs for new drawings.
- **Names come from rolldown's parser.** The repo's TypeScript is 7.0 (the native compiler), whose package has no JavaScript API. `rolldown/parseAst` gives an ESTree tree. Comments are read from the lines above.
- **Frozen frames are measured, not inferred.** A stretch counts as frozen only where the drawing, run with its sync, draws identical frames. Frames are hashed every 0.1 s on the canvas that draws nothing. A loop, a pulse or a belt counts as motion.
- **Pause cuts (VS-07 step 5) are made only where they clear a stretch.** A frozen stretch over the limit is cut only if the silences in it can take the whole overshoot, down to the Editor's floors. Breaths are not shaved for no visible gain. Cuts go through the Editor's `sceneGap` op, so they show there and can be undone.
- **The sync data lives in `storyboards/sync/<board>.json`, not on each scene (VS-05).** That file holds the events, moments, anchors and the last solve. The board is 160 MB already.
- **Alignment runs in the XTTS environment (VS-03).** It already had torch 2.14 and torchaudio 2.11, so no new environment was needed. The model is wav2vec2 base 960h (360 MB, downloaded once). Words from it are labelled `aligned`. 16 clips took 2.2 s, including loading the model. Only the trial scenes' clips are aligned so far.
- **Raw time in a drawing is rewritten once, by hand (VS-04).** SC46 had six such lines: the scanner's belt clock, its fade, the pipe's point count, the deep-research loop, and the deep-panel and city guards. Each now goes through `seg` or `since`. All 1,126 frames (30 a second) draw identically to before with no sync.

**The trial.** There were 41 hand anchors: SC01 10, SC27 15, SC46 16. In a few cases a word names an event inside a moment, such as SC01's 1% slice after its card slides in. That event and the ones after it become a moment of their own, for that word (`splitMoments`).

| | SC01 | SC27 | SC46 |
|---|---|---|---|
| Moments landed on their word | 10 of 10 | 15 of 15 | 16 of 16 |
| Frozen stretches over 1 s left | 5 | none | none |
| Pause cuts | the 1.5 s visual pause after "snapped." to 0.55 s (scene 35.55 → 34.60 s) | none | none |
| Cut into the scene | (first scene) | identical | 0.06%, as before the sync |
| Cut out of the scene | 0.00% | identical | 0.84%, as before the sync |

- **Where SC01 still stands still:** 8.9–10.2 s and 11.9–13.1 s ("…590 billion dollars—the largest one-day drop in US history"), 14.3–15.3 s, 17.1–22.6 s ("a crash that size takes a scandal or a collapsed quarter. Instead, the trigger was a free AI model, quietly released by a"), and 24.0–25.6 s.
  - The narration there names nothing the drawing shows. A sync cannot fill it: the drawing needs a beat of its own for those words.
- **Known gap until step 6:** a voice job or an Editor edit re-lays the cut and gives every drawing a clock again, synced ones too. A synced scene then falls back to sentence-level sync until it is solved again.

---

**VS-14 · Re-solving, and shortening a sentence from the Editor (29 October 2026)**

**Re-solve after a change (VS-11 step 6) is built** (tools/voice-sync.ts).
- **When it runs:** after every voice job (awaited, so the job only counts as done once synced scenes are back on their words) and after every Editor commit (in the background, so the Editor saves at once).
- **What triggers a scene:** a synced scene is solved again when its voice, its drawing or a clock changed since its last solve.
- **What it does:**
  - Each anchor finds its word again (`reattachAnchors`). A short word such as "one" or "it" counts only beside a word it stood beside before, so it can't jump into another phrase; otherwise it is set aside as `lost`.
  - The scene's new clips are aligned.
  - The windows are baked again, and the clocks the layout gave it are dropped.
- **Saving:** all re-solved scenes go in one write. No drawing versions pile up, because only the generated block changes.
- **Speed:** SC01, SC27 and SC46 took 5.2 s.

**Shortening a sentence**, at the creator's request.
- **The drag:** in the Editor, dragging a sentence's edge in sets how long it should run.
  - The sentence's tail shows hatched, with the target, for example "→ 4.2 s".
  - Letting go writes a comment on that narration line (`Finding.shorten: {part, seconds}`), in the same thread as the beat panel's comments.
  - Dragging again moves the target (`retarget`), and dragging back out to the full length lets it go.
  - A drag stops at 40% of the sentence's length.
  - Alt-drag still trims the audio.
- **The button:** "Shorten N sentences" in the Editor's toolbar runs every open request (tools/shorten.ts, `POST /api/storyboards/<board>/shorten`):
  1. One model call rewrites them all, on the board's engine, model and effort. Each sentence gets a character budget from its own clip's pace in this voice, and the words its animations land on in their phrases ("nearly [one] percent").
  2. The rewrites go straight into the plan as one revision, which is undone from the plan's history.
  3. The changed sentences are spoken again with the board's voice (local engines only; with the mic or ElevenLabs, they wait in the Voice tab) and measured. A sentence still more than 10% over its time gets one more try.
  4. Each comment is resolved with what it became and how long it runs.
  5. Synced scenes are re-solved on the new words.
- **Checked end to end** on a test board, which was put back afterwards. A 7.0 s sentence asked to run 5 s was rewritten and spoken in 19 s, and runs 4.3 s.

---

**VS-15 · The whole of V2 synced by hand anchors (30 October 2026)**

Step 8 of VS-11 is done on the narration of revision 321, without model anchoring (step 5): agents wrote the anchors, scene by scene, as the trial did.
- **The route:** `POST /api/storyboards/<board>/sync {scene, anchors: [{moment, part, word, edge?, lead?}], drawn?, dry?}` (tools/voice-sync.ts `syncScene`). It finds the drawing's events, puts the anchors on their words, solves, and saves the baked code as a drawing version, drops the scene's clock and keeps the sync in the store. It runs in the same per-board queue as `resyncBoard`, so several agents can sync at once without overwriting the store or the board. `drawn` overrides the drawing's length where its clock no longer says it (a drawing re-timed by hand). `{resync: true}` solves again every synced scene whose voice, drawing or clock changed (after a shared module edit).
- **Before syncing, raw time went through the kit.** `cityCam` and `cam10` ease each leg on its own `seg` window and add the legs up, so legs the solver moves into each other blend instead of jumping. Gates, typing and step counters in about thirty shared modules and many scenes now use `seg`/`since`; each rewrite was checked frame-identical without a sync. Ambient clocks that a next scene opens on run on `s × target ÷ d`, so they end on that phase whatever the scene's length.
- **Result:** 64 of 64 scenes synced, 696 anchors, none dropped or lost; every cut 0.97% or less (SC49→50 was 11.34%); no clocks left on current drawings. Stills of about 1 s remain in SC55, SC57 (two) and SC59.
- **Gaps found:** `findEvents` can't see drawing on an offscreen canvas; a zero-length `since(s, T) > 0` gate is invisible to it (use `>= 0` or a short `seg`); `seg()` fed a progress instead of a time makes junk events; the solver leaves stills of exactly 1.0 s, which the frame check flags.
