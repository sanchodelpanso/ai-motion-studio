# Object review: analyze, mark, approve, then extract

Today "Lift objects out of scenes" (Objects workspace, canvas looks) goes straight from reading the scenes to writing
library objects and rewriting scenes. This splits it in two, with the creator in between:

1. **Analyze**: a model names the candidate objects and the code that draws each; the studio runs the scene and
   measures where that code draws, so each candidate is a box on the frame.
2. **Review**: the creator approves, discards, or moves/resizes a box; a box snaps to the drawing call that best fits
   it (a wheel stretched over its car becomes the car). No model call.
3. **Extract**: only approved candidates are written as library objects; scenes are rewritten as now.

The model never guesses pixels: it reads code, so boxes come from running the code.

## What exists (read first)

- `src/storyboard/canvas-objects.ts`: types (`CanvasObject`, `ObjectsJob`…), the style block (`withObjects`,
  `withoutObjects`, `keepObjects`, `objectsIn`), prompts (`findPrompt`, `rewritePrompt`, `revisePrompt`), `readFound`.
- `tools/objects-job.ts`: the run (`startObjectsJob`: find → save to `library/objects/<library look>.json` →
  `syncObjects` → rewrite scenes), `reviseObject` / `keepObject` / `putBackObject`.
- `src/storyboard/CanvasObjects.tsx`: the panel (scene picker, run status, objects on the board and in the library,
  `ObjectReviser`). Mounted by `ObjectsPanel.tsx` for canvas looks.
- `tools/vite-storyboard.ts`: routes `/api/storyboards/<id>/objects/(extract|status|cancel|library|sync|revise|keep|put-back)`;
  client in `src/storyboard/api.ts` (`objectsApi`).
- `src/storyboard/animatic.ts`: `animaticSource(style, code, transition)` builds the runnable scene; `__node()` in
  `ANIMATIC_KIT` is how Inspect records kit-drawn parts (only kit helpers, not arbitrary code).
- `src/storyboard/thumbnail.ts` `compileThumbnail` (compile style + code in the page), `tools/animatic-check.ts`
  (`checkAnimaticCode`, `FAKE_CANVAS`, the sandbox on the server).
- `tests/objects-job.test.ts`: scripted-client tests to extend.

## 1. Measuring where code draws (the core, ~0.5 day)

New `src/storyboard/draw-trace.ts`, browser-side (the page has a real canvas; the server's fake canvas has no
geometry):

- `traceContext(c: CanvasRenderingContext2D)`: a Proxy over the context that, for each drawing operation, adds the
  device-space bounds of what it paints to every *open span*. Track the current path's points as they are added
  (moveTo, lineTo, quadraticCurveTo/bezierCurveTo control points, arc/ellipse as their bounding square, rect,
  roundRect) through `getTransform()` at the time each point is added; on `fill`/`stroke` (widen by lineWidth/2 for
  stroke), `fillRect`/`strokeRect`, `fillText`/`strokeText` (measureText + textAlign/baseline), `drawImage`.
  Ignore draws with globalAlpha 0. Normalise to 0..1 of the canvas, as `FrameNode.bounds` does.
- Spans: `__open(id)` / `__close(id)` pushed into globals the instrumented code calls; a span's box is the union of
  everything drawn while open (nested spans all grow).
- `instrument(code, targets)`: returns code with spans inserted:
  - a **named function** (`function hand(…) {` anywhere in the scene, or a style helper): at the top of `draw`'s body
    insert `hand = __wrap('hand', hand);` (function declarations are hoisted, so reassigning works) where `__wrap`
    opens a span per call (id `hand#<n>`, n = call count this frame) and closes it in `finally`.
  - a **line range** [from, to] in the scene: insert `__open('<id>');` before line `from` and `__close('<id>');`
    after line `to`. Check it still compiles (`compileThumbnail`); if not, report the candidate as "not placeable".
- `allCalls(code, style)`: the same wrapping for *every* function the scene defines and every style helper it calls
  (from `definedIn` in canvas-objects.ts), so one frame yields the box of every call: the snapping hierarchy.
- `traceFrame(style, code, s, d, targets)`: compile the instrumented code, draw one frame on an offscreen 1600×900
  canvas through `traceContext`, return `{ spans: { id, name, call, bounds, parent }[] }` (parent = the span open
  when this one opened).

Unit-test it in `src/storyboard/draw-trace.test.ts` with a stub context (or run it in a Playwright page): a nested
`car → wheel` draws, check boxes and parents; transforms (translate/scale/rotate) are applied.

## 2. Analyze run (~0.25 day)

In `canvas-objects.ts`:
- `export interface Candidate { id: string; name: string; means: string; scene: string; at: { fn?: string; lines?: [number, number] }; reuse?: string; status: 'proposed' | 'approved' | 'discarded'; bounds?: Record<string, [number, number, number, number]> }`
  (`bounds` per sampled time, filled by the page; `reuse` = an existing library object it is).
- `analyzePrompt(...)`: like `findPrompt` but asks for names, what each is, and where its code is: the function name
  in the scene if one draws it, else the line range (send the scene code **with line numbers**). No code written.
  Reply `{"candidates": [{"name","means","scene","fn"?,"lines"?: [a,b],"reuse"?}]}`. Small output (~1-2k tokens).
- `readCandidates(raw, scenes, codeLines)`: validate names (camelCase), scene ids, line ranges inside the code, `fn`
  defined in that scene or the style.

In `tools/objects-job.ts`: a `kind: 'analyze' | 'extract'` on the job (or a second small job). Analyze batches the
scenes like find does, saves the candidates on the board look (`look.objectReview?: { at, candidates: Candidate[] }`,
add to `Look2D` in `types.ts`), and ends. Route: `/objects/analyze` (POST), the review rides on the board doc.

## 3. Review UI (~0.5 day)

In `CanvasObjects.tsx`, after an analyze run, a **Review** section per scene:
- The scene frame (draw it as `Specimen` does, at a time on a small scrubber; default the scene's ~60%) with the
  candidates' boxes over it (absolute-positioned divs from `traceFrame` spans of the candidates' targets, computed in
  the page when the review opens; cache per scene+time). Box colour by status; label = name.
- Per candidate: **Approve**, **Discard**, **Scale out** (snap to the parent span in the `allCalls` trace), and the
  box is draggable/resizable (pointer events; corner handles). On release, snap: among all spans of `allCalls` at that
  time, pick the one with the best IoU with the dragged box (ties: the smaller). Its function becomes the
  candidate's `at.fn` (or keep a line range if the best match is the candidate's own span). Name stays editable.
- **Approve all**, and "n approved" with the **Extract** button. Save review changes with a PATCH-like route
  `/objects/review` `{look, candidates}` (validate ids and statuses server-side).

## 4. Extract from the approved list (~0.25 day)

- `startObjectsJob` takes `candidates?: string[]` (approved ids). Its find step becomes "write these objects": a
  prompt that lists each approved candidate with its scene, name, `means` and its code region (the function source, or
  the lines), and asks for the library function only for those (plus `reused` as now). Same checks (`specimenCode`
  draws on its own), same save, sync and rewrite steps; the rewrite step targets the scenes of approved candidates.
- When no review exists, keep today's one-step behaviour (the button stays as "Lift objects out of N scenes").
- Clear `look.objectReview` (or mark extracted) when the run ends.

## 5. Tests

`tests/objects-job.test.ts` with a scripted client:
- analyze returns candidates (one by fn, one by lines, one with a bad line range dropped); they are saved on the look.
- extract with only one approved writes only that object; the discarded one never reaches the prompt.
- review route refuses unknown ids / statuses.
Browser (`tests/*.spec.ts`, run with `CHROME_PATH=/opt/pw-browsers/chromium npx playwright test …`): open Objects on
a board with a stubbed analyze result, see boxes, drag a box over a parent and see it snap, approve, see the count.

## Cost

Analyze reads the scenes once (same input as today's find) and writes a short list; extract reads them again but
writes code only for approved objects. Net: one extra read of the scenes' code, minus the output for what is
discarded. For 4 scenes, ~10-15k extra input tokens. Box moves and snapping are local, no model.

## Notes

- Keep prompts in the repo's prose style (see the existing ones in canvas-objects.ts); comments in the house voice.
- Russian strings go in `src/i18n/ru.ts`.
- Nothing on disk changes during review except `look.objectReview` on the board.
