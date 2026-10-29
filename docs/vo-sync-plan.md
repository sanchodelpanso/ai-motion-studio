**Voice sync — every animation on its word**

Status: **Design for review, 29 October 2026.** Checked against `main` at `bd12cac`. Nothing is built yet. Section IDs (VS-xx) are stable, so comments can refer to them. Like the other plans, it carries no time estimates; the build order is in VS-11, and the decisions waiting for the creator are in VS-12.

---

**VS-01 · Outcome and scope**

When the narration says "It didn't", the red line strikes the claim *on* "didn't". It does not land somewhere in the sentence because the drawing happened to be timed that way. That holds for every animation the narration refers to, not only for the first beat of each sentence. It keeps holding after the voice is made again, after a sentence is reworded, and after the drawing's code is edited by hand.

- **Events.** A list of everything that happens on screen in a scene, with its start and end. It is worked out from the drawing's code, so it is exact.
- **Anchors.** Each event that the narration refers to is tied to a word. A model proposes the anchors and the creator adjusts them.
- **Solver.** It retimes the drawing so each anchored event lands on its word. Animations keep their speed: the time is found in the quiet stretches between them.
- **No change to playback.** The solver writes the scene's existing `visualClocks`, so the Animatic, Review, Editor and MP4 export play the result unchanged.

**Not in scope:** changing what a drawing shows, Blender takes (they keep their clocks as today), music sync (ED-10), and the Russian dub (removed).

---

**VS-02 · What exists today**

| Area | Today | File |
|---|---|---|
| Word timings | Every voice clip's analysis has `words` with start and end. They are exact for ElevenLabs (its alignment), and **estimated** for Kokoro and the mic: placed by character share between the clip's silences. `WordSource` already names `whisper`, but no Whisper alignment runs. | `tools/audio-analysis.ts`, `src/editor/analysis.ts`, `renders/voice/<board>/analysis/` |
| Scene layout | `applyMeasuredVoice` lays parts end to end (0.18 s breath, written pauses, lead, tail). | `src/storyboard/voice-timing.ts` |
| Visual clock | It maps voice time to drawing time. It has one knot per sentence (at the first beat anchored to that part, else the sentence's old start) and one per silence. Between knots it holds and then catches up, or, with "Slow evenly" (`fill: 'stretch'`), it is linear. | `voice-timing.ts` (`sampleClock`, `visualTime`) |
| Cues | Beats, type and sfx are `[seconds, text, {part, at}]`. Several cues on one part are spread evenly across it (`anchoredTimes`). They are a description of the drawing, not its timing. | `src/storyboard/types.ts` |
| Drawing timing | A drawing is `draw(c, s, d)`. Its animations are literal windows in drawing seconds, nearly all through the kit's `seg(s, a, b)` (also inside `pop` and `fade`) or a scene's `sg = (a, b) => seg(s, a, b)`. On AI Explained V2, about 1,270 `seg`/`sg` calls go through it (660 in scene code, 610 in shared kits), against 6 hand-written `(s - n)` terms. 15 scenes play their kit through a `RETIME` table. | `src/storyboard/animatic.ts` (`ANIMATIC_KIT`), each look's `scenes[id].code` and `shared` |

---

**VS-03 · Why it drifts**

SC27 is an example. The drawing strikes the claim at `strike: sg(6.15, 6.75)`, so 6.15 s after the scene's start *in the drawing*. The clock pins the drawing to the voice only where a sentence starts. Inside "It didn't." the strike plays wherever 6.15 s falls once the scene's sentences are laid out. After a re-voice that can be half a second early, or land in the following pause.

The longer a sentence is, and the more happens inside it (SC25's terminal, SC46's search loop, SC57's tiles), the further the drift goes.

---

**VS-04 · Events: found by running the code**

Reading the code would miss timing that is computed, that lives in a kit, or that goes through `RETIME`. So the extractor **runs** each scene's drawing instead:

1. Compile the scene the way the player does (look style + kit + shared kits + scene code), with two changes:
   - **`seg` is replaced by a recording one.** Every `seg(` in the source is given a site number when it is compiled (`__seg(site, s, a, b)`). Each call reports its site, its arguments and the value it returned. The calls inside `pop` and `fade` report under the kit's own site.
   - **The canvas is a stub** (a `Proxy` whose methods do nothing), so no pixels are drawn.
2. Step `draw` through the scene at 60 steps a second of **drawing time**: the `s` that `draw` receives, outside any `RETIME`.
3. For each site, and each distinct `[a, b]` it was called with, the **event** starts at the first `s` where the value leaves 0 and ends where it first reaches 1. Because this is measured from `s` outside, a `RETIME` table or a kit's own clock is already folded in.
4. **Name** each event from the code around its site. The extractor parses it with `acorn`:
   - The key it sits under (`group.strike`, `chart.drop`, `bars.nv`).
   - The function it is in (`g27Frame`, `sc57`).
   - The nearest comment above it.
   - A model can rewrite these as a short plain description later (VS-06).
5. **Group** events that start within 0.1 s of each other and come from the same parent key into one *moment* (for example a card's frame, title and shadow). An anchor ties a moment, and everything in it moves together.

What it does not catch:

- **Ambient motion** (`o.t = s`, loops, pulses). It is not an event: it keeps running at its own pace, which is what the no-frozen-frames rule wants.
- **Hand-written time math** (6 terms on V2) and `land(s, t)` (raw `s - t`). The extractor lists these as **unmanaged**. The fix is to rewrite them through `seg` once, by hand.
- **Code that branches on `Math.random()`.** The kit seeds it, so a run gives the same events each time.

A typical scene gives 20–60 events, or 8–25 moments.

---

**VS-05 · Data structure**

On each scene, next to `beats` and `visualClocks`:

```ts
interface SceneSync {
  /** codeKey of the drawing the events were found in; a different code means the events are found again (VS-08). */
  code: string;
  events: SyncEvent[];
  anchors: SyncAnchor[];
  /** What the last solve did: how far each anchor landed from its word, and what it had to drop. Written, never read back. */
  solved?: { at: number; landed: { event: string; error: number }[]; dropped: { event: string; why: string }[] };
}
interface SyncEvent {
  id: string;            // stable within the code: `${site}:${a}-${b}`, e.g. "s412:6.15-6.75"
  from: number; to: number;   // drawing seconds
  name: string;          // "group.strike" (from the code)
  what?: string;         // "red line strikes the claim" (model-written, VS-06)
  moment?: string;       // the moment it moves with (VS-04 step 5)
  site: { fn: string; line: number };
}
interface SyncAnchor {
  event: string;         // an event or a moment
  part: string;          // narration part id
  word: number;          // index of the word in that part's text
  said: string;          // the word itself, to find it again when the sentence is reworded
  edge: 'start' | 'end'; // which end of the event lands on the word (default start)
  lead: number;          // seconds the event starts before the word (default 0.15: motion leads the word slightly)
  by: 'hand' | 'model';
  confidence?: number;   // the model's, 0..1
}
```

Words are counted the way the voice analysis counts them (the part's text split on spaces), so `word` indexes straight into the clip's `words`.

---

**VS-06 · Anchoring: the model proposes, the creator adjusts**

There is one model call per scene. It runs on the board's engine and model, at the effort the creator set; it never lowers the effort. It receives:

- the scene's narration, each sentence with its words numbered;
- its events and moments, each with its time, its name, its comment and two lines of code around its site;
- its beats and on-screen type (the plan's own description of what happens when).

It returns JSON for each moment: either anchored to one word with an edge and a confidence, or left free. It also returns the short `what` description for each event.

The rules in the prompt:

- Anchor only where a word refers to what happens on screen: the noun, number or verb it shows ("strikes" → the strike, "2004" → the photo, "100 billion" → the drop).
- Most moments stay free and ride between their neighbours.
- Keep the drawing's order. If two anchors would cross, keep the one whose word is the clearer match.
- An event that sets up the next sentence anchors to that sentence's first word, never to the end of the one before.

Anchors come back with `by: 'model'`. The creator's own anchors are `by: 'hand'`, and the model never changes them. A run again keeps hand anchors and replaces model anchors only. Cost on V2: 64 calls, each about 3–8k tokens in.

---

**VS-07 · The clock solver**

This is a pure function in `src/storyboard/sync.ts`, with tests. Its inputs are the events, the anchors, the scene's laid-out parts with their clips' word times, and the drawing's own length `D`. Its output is `VisualClock.points` plus the `solved` report.

1. **Targets.** Each anchor's voice time is: `part.start + word.start (or word.end) − lead`. Words are trimmed and cut the way the Editor plays them (`cutClip`), so the target matches what is heard.
2. **Knots.** `(0, 0)`, then each anchor's `(event edge in drawing time, target)`, then `(D, scene duration)`. The first and last knots are fixed, so cuts that open on the scene before's exact last frame stay pixel-matched.
3. **Order.** Sort the knots by drawing time and keep the heaviest subset whose voice times also increase, at least 0.05 s apart. This is a weighted longest increasing subsequence, O(n log n). Weights are hand 3, model 1 + confidence. Every knot left out goes into `dropped` with the reason ("crosses 'Alphabet' anchor").
4. **Segments.** Between two knots, the drawing span `[d0, d1]` must play in the voice span `[v0, v1]`. *Busy* is the union of the events in it; *quiet* is the rest.
   - **More voice than drawing:** the extra time is spread over the quiet spans in proportion to their length. They play slowly, never frozen, because ambient motion keeps moving. If the segment has no quiet span, the whole segment slows evenly, down to 0.5× at most. Beyond that, the busy spans slow too, and the segment is reported as "stretched".
   - **Less voice than drawing:** the quiet spans shrink first, down to 0.15 s each. Then the busy spans speed up evenly, to 1.5× at most. If that is still too long, the weakest anchor in the segment is dropped, and the segment is solved again with its neighbour.
5. **Output.** A piecewise-linear map with points at every span edge, with `fill: 'stretch'` (it is already shaped, so `sampleClock` adds no holds). It is written for the current code's `codeKey`.

The parameters are lead 0.15 s, quiet floor 0.15 s, speed-up 1.5×, slow-down 0.5×, minimum knot gap 0.05 s. They are board settings with these defaults, not per scene.

**Precision.** Exact word times (ElevenLabs) put an event within a frame or two. Kokoro's estimated words are typically off by 0.1–0.3 s within a sentence. That is good enough to land on the right word, not on its first syllable. VS-12 asks whether to add forced alignment.

---

**VS-08 · When something changes**

| Change | What happens |
|---|---|
| Voice made again | `applyMeasuredVoice` calls the solver for every scene with `sync`, instead of building sentence-start knots for it. A scene without `sync` is laid out as today. |
| Sentence reworded | Each anchor finds its word again by `said` in the new text: the same word nearest its old index, else the most similar word. If there is none, the anchor is set aside as `lost`, the creator sees it, and the solver ignores it. |
| Sentence removed | Its anchors are `lost`. Their events ride free. |
| Drawing code edited | Events are found again. Old events are matched to new ones by site name + name + the nearest time, and their anchors carry over. Unmatched anchors are `lost`. |
| "Slow evenly" | It does not apply to a synced scene: the solver already slows only the quiet spans. |
| Editor scene length or trims (ED-04) | The solver works on the laid-out, trimmed parts, so it sees the cut as played. |

---

**VS-09 · In the app**

- **Beat panel:** each sentence shows the moments anchored to its words as small tags under the word ("strike ▸ didn't"). Free moments are drawn dimmer between the sentences. A tag can be dragged onto another word, or off to set it free, which writes a `hand` anchor. A tag that landed off its word by more than 0.1 s shows the error. `lost` anchors are listed at the top of the scene.
- **Buttons:** "Sync this scene" and "Sync the board". These run extraction, the model, then the solver. "Solve again" runs the solver alone, for example after a hand change.
- **Chat parity:** the in-app chat gets the same three operations as tools (find events, anchor, solve), and it mirrors any rule the creator states into `renders/chats/<board>/decisions.json`.
- **API:** `POST /api/storyboards/<board>/sync {scene?, step: 'events' | 'anchor' | 'solve'}`, and `PATCH … {anchors}` for hand edits.

---

**VS-10 · Checks**

- **Solver tests.** Anchors in order land exactly. Crossing anchors drop the lighter one. Extra time goes to quiet spans only. Speed-up stops at the cap and drops an anchor beyond it. The first and last frames are unchanged. Every result is monotone.
- **Extractor tests.** A stub scene with known `seg` windows, one that plays its kit through `RETIME`, and one with `pop` and `fade`.
- **On a board:** for each anchored event, render the frame at its word's time through `visualTime` and the frame 0.2 s before. The event must be under way at the word and not yet started 0.2 s earlier. Every cut is pixel-diffed against the scene before's last frame (must stay at 0.00%). A table lists every scene's anchors, errors and drops.

---

**VS-11 · Build order**

1. **The solver** (`sync.ts`) and its tests. These are pure and can be checked alone.
2. **The extractor** (`tools/look2d/events.ts`): the recording `seg`, the stub canvas, naming, moments; with tests. Run it over V2 and read the event lists.
3. **A hand trial on three scenes** (SC01, SC27, SC46): anchors written here in chat, then solve, then frames at the words shown to the creator. **Stop for the creator's OK.**
4. **Model anchoring** (VS-06) on the same three scenes, compared with the hand anchors.
5. **Hook into `applyMeasuredVoice`**, and re-attach anchors after edits (VS-08).
6. **Beat-panel tags, dragging, and the buttons** (VS-09), plus the API and chat tools.
7. **Sync the whole of V2**, then the cut check and the report (VS-10).

Steps 1–2 touch nothing that plays. Step 5 changes how synced scenes play, and only those. Edits under `src/` and `tools/` restart the API, so they are made when no job is running.

---

**VS-12 · Decisions for the creator**

1. **Word precision for Kokoro and the mic.** Accept estimated words (±0.1–0.3 s), or add forced alignment for local voices: whisper.cpp or WhisperX run once per clip, writing exact words into the analysis. This adds a local install. ElevenLabs needs neither.
2. **Lead.** Should motion start 0.15 s before its word (it reads as "on the word"), land exactly on it, or start after it?
3. **Speed limits.** Speed-up 1.5× and slow-down 0.5×: too loose or too tight?
4. **What is anchored.** Only what the narration names (the default), or every moment, so free stretches are rare?
5. **Scope.** AI Explained V2 only for now, or make it the default for every new board, so new runs are synced as they are drawn?
