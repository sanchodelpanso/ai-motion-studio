# Spike plan: one knob, one step, one standalone page

Written 2026-11-25. Status: done the same day, verdict go. Results, measurements and follow-ups: [FINDINGS.md](FINDINGS.md). The files ended up laid out a little differently from the sketch below; FINDINGS.md lists them as built.

## What the spike is for

We want interactive lessons to be made the same way as videos (parts, look, takes) and exported as a bundle that runs on any web page. A read of the code on 2026-11-25 says the runtime separates cleanly from the studio. The spike proves that by building the smallest real thing, and answers the open design questions before the photography lesson is built on top of them.

**What gets built:** a lens with moving aperture blades, driven by an HTML slider, inside a two-step mini lesson, exported to a static folder and running with the studio switched off.

**Not in the spike:** the ten-step lesson, dioramas, a finished lens, voice, the Lesson page in the app, phone layout, SCORM, visual polish. The lens only needs to be good enough to judge motion.

## How the pieces fit

The existing runtime, reused as it is:

| Piece | Where | What it does |
|---|---|---|
| Part | `build(p, x)` and `update(obj, p, ch, x)` | Draws from fixed params and named channels |
| Evaluate | [src/mg/evaluate.ts](../../src/mg/evaluate.ts) | Turns (take, time) into every part's channel values and the camera. Pure, keeps nothing between calls |
| Renderer | [src/mg/render3d.ts](../../src/mg/render3d.ts) | `new Renderer3D(canvas, compiled)` then `.frame(state)`. Has `pick`, `project`, `groundPoint` |
| Source | [src/mg/source3d.ts](../../src/mg/source3d.ts) | Look code plus every part, joined into one source string |
| Timing | [src/mg/time.ts](../../src/mg/time.ts) | Lays clips out. Works without a voice |

The new piece is the player. On each frame it does this:

1. Evaluate the take at the lesson's current time. This gives the camera and every channel a clip drives.
2. Overwrite the channels the learner owns with the learner's values.
3. Hand the frame to the renderer.
4. Position the HTML layer (cards, controls, pinned labels) over the canvas.

The lesson follows one rule: **steps hold, clips play between them, knobs are live within them.**

### Files in the spike

The spike uses the same shape as a 3D look's example scene ([scripts/mg3d-frames.ts](../../scripts/mg3d-frames.ts) reads it), so it needs no board:

```
showcases/spike/
  PLAN.md            this file
  FINDINGS.md        written at the end
  lens/
    look.js          a minimal 3D look: light, ground, tone
    lens.js          the lens part, channel "aperture" 0 → 1
    scene.json       { seq, defs }: the camera, the lens, the clips
  lesson.json        steps, goals, copy, which control drives which channel
  player/            the player source (TypeScript)
  build.mjs          builds dist/
  dist/              the exported bundle (ignored by git)
```

### What the host page writes

```html
<script type="module" src="player.js"></script>
<lesson-player src="lesson.json"></lesson-player>
```

The element sends one kind of event, `lesson-event`, with a `type` of `step-started`, `input`, `attempt`, `step-passed` or `completed`.

### Lesson data, as a sketch

```json
{
  "stage": { "scene": "scene.json", "frame": [1600, 900] },
  "knobs": {
    "aperture": { "stops": ["f/1.4","f/2","f/2.8","f/4","f/5.6","f/8","f/11","f/16","f/22"],
                  "drives": "lens.aperture", "start": "f/1.4" }
  },
  "steps": [
    { "id": "scale", "at": 2.0, "card": "Drag across at least three stops.",
      "controls": ["aperture"], "goal": { "visited": { "knob": "aperture", "distinct": 3 } },
      "passed": "Smaller f-number, wider opening." },
    { "id": "dial", "at": 5.0, "card": "Set the lens to f/4.",
      "controls": ["aperture"], "goal": { "equals": { "knob": "aperture", "value": "f/4", "hold": 0.4 } },
      "passed": "Spot on: f/4." }
  ]
}
```

`at` is the step's resting time on the take. Moving to a step plays the take from where it is to that time.

## Order of work

Each stage ends with something to look at. No tests are written: each check is one real run.

| # | Stage | Done when |
|---|---|---|
| 1 | Lens part and minimal look. Nine blades forming an iris, one channel `aperture`. A take with two camera framings. | Frames drawn through the existing page (`mg3d:frames` path) show the iris open, half and closed |
| 2 | Player core. Loads the scene, compiles it, draws on a canvas in a plain page served by Vite. | The lens shows in a page that imports nothing from the app's React code |
| 3 | The knob. A stepped HTML slider drives `aperture`, with easing between stops, a click sound per stop, and arrow keys. | Dragging feels immediate and the blades settle smoothly |
| 4 | Steps, goals, events. Two steps, a card, a Continue button, pass feedback, and an event log printed by the host page. | Both goals pass and fail correctly, and the log shows every event once |
| 5 | Clip on step change. The camera travels between framings. One label pinned to the blades and one clickable hotspot. | The label stays on the blades through the move, and the hotspot responds |
| 6 | Export. `build.mjs` writes `dist/`. Opened from a plain static server with the studio stopped. | The lesson runs with no request to `/api` and no dev server |
| 7 | Depth-of-field test. A throwaway scene: three objects near, middle and far, blur driven by the same knob. | We can say "live blur" or "pre-rendered stills" for the dioramas |
| 8 | Measure and write `FINDINGS.md`. | Every check below has a result, and every decision has an answer |

Stages 1–6 are the proof. Stage 7 is independent and can run at any point after stage 3.

## Points to check

Each has a way to check it and what counts as a pass. Targets are working numbers to argue with, not measurements.

### A. The runtime leaves the studio

| # | Check | How | Pass |
|---|---|---|---|
| A1 | The player bundles without the app | Bundle `player/` with esbuild and read the module list | No React, no `tools/`, no voice or agent code |
| A2 | Bundle size | Gzip `dist/player.js` | Target under 350 KB with three.js inside. Record the real figure |
| A3 | What `animatic.ts` drags in | [flat.ts](../../src/mg/flat.ts) imports the 2D kit string from the 1,154-line [animatic.ts](../../src/storyboard/animatic.ts). See how much of it survives in the bundle | If it is more than a few KB, list the constants to split out. Do not split in the spike |
| A4 | No code built from strings at run time | `compile3D` uses `new Function`. A site with a strict content security policy blocks that. Have `build.mjs` write the compiled look and parts as a real module file instead | The exported page runs with the header `Content-Security-Policy: script-src 'self'` |
| A5 | No server needed | Stop the studio, serve `dist/` with `python3 -m http.server` | Network panel shows only files from `dist/` |
| A6 | Assets travel with it | Use one picture (`__ASSETS`) and one model or texture (`MODELS`) in the lens scene | Both load from `dist/assets/` by relative path |
| A7 | Two lessons on one page | Put two `<lesson-player>` elements on a page. The renderer keeps module-level caches for models and textures | Both run, neither affects the other, removing one frees its WebGL context |
| A8 | Inside an iframe | Embed the page in an iframe on a second page | Works, including sound after a click inside the frame |

### B. A learner's hand in place of the timeline

| # | Check | How | Pass |
|---|---|---|---|
| B1 | Knob overrides a channel | Evaluate, then overwrite `lens.aperture` from state | The blades follow the slider with the take paused and while it plays |
| B2 | Who owns a channel | A clip and a knob both name the same channel. Proposed rule: a channel listed under `knobs` belongs to the learner for the whole lesson, and the build refuses a take that also drives it | The build reports the clash by name |
| B3 | Cost per frame | `evaluate` validates the whole take on every call ([evaluate.ts:92](../../src/mg/evaluate.ts#L92)). Time 1,000 calls | Under 1 ms each. If not, note the fix (validate once at load) for after the spike |
| B4 | Drawing only when needed | Draw on state change, while a clip plays, or while a part asks for ambient motion. Stop when the tab is hidden or the element is off screen | CPU near zero when nothing moves; no drawing while scrolled out of view |
| B5 | Easing between stops | The slider snaps to stops and the shown value eases to the target | No jump at a stop, no lag that feels like delay |
| B6 | Sound | One click per stop crossed, unlocked by the first press, with a mute control | No sound before a gesture, no doubled or late clicks when dragging fast |
| B7 | Passing only on purpose | The `equals` goal needs the value held for 0.4 s | Dragging through f/4 does not pass; stopping on it does |

### C. Clips on a trigger

| # | Check | How | Pass |
|---|---|---|---|
| C1 | One take, steps as resting times | Step change plays the take from the current time to the step's `at` | The camera travels, lands and holds |
| C2 | Going back | Play the same stretch in reverse (evaluate is pure, so this is free) | It reads as a move back, not a rewind of unrelated motion. If it looks wrong, fall back to a short dissolve |
| C3 | Jumping | Go from step 1 to a far step directly | A short dissolve, never an instant switch |
| C4 | Interrupting | Press Continue during a move, and drag the knob during a move | The move finishes or skips cleanly; the knob stays live throughout |

### D. HTML over the 3D picture

| # | Check | How | Pass |
|---|---|---|---|
| D1 | Pinned label | Position a DOM label with `renderer.project()` in the same frame as the draw | No visible trailing behind the camera move |
| D2 | Hotspot | Click the blades, resolve with `renderer.pick()` | The right part answers; a click beside it does not |
| D3 | Scaling | A fixed 1600 × 900 stage scaled to its container, with the DOM layer scaled with it | Sharp text and correct alignment at 1280, 1440, 1920 and 2560 wide, and on a 2× display |
| D4 | No canvas text | The lesson uses none of the kit's on-canvas text, tag or flow types | Nothing breaks when a scene has none of them |
| D5 | Keyboard | Slider with arrow keys, Continue with Enter, a visible focus mark | The whole spike can be completed without a mouse |

D5 is the opposite of the studio's own rule (no focus rings, no Tab walking). That rule is for the app. A lesson published on a public site needs keyboard access.

### E. Goals, events, state

| # | Check | How | Pass |
|---|---|---|---|
| E1 | Goals as data | `visited` and `equals`, written only in `lesson.json` | Changing the goal needs no code change |
| E2 | Events | The host page listens and prints | One `step-started`, one `step-passed` per step, one `completed`, attempts counted |
| E3 | State is one plain object | Save it to `localStorage`, reload | The lesson returns to the same step with the same knob values |
| E4 | Start in any state | Open the page with a state in the URL | It opens on step 2 at f/11 without replaying step 1. The later Lesson page depends on this |

### F. Depth of field

The renderer already offers three.js's blur pass to look code (`BokehPass`, [render3d.ts:111](../../src/mg/render3d.ts#L111)). It is a simple effect, so judge it by eye, not by reputation.

| # | Check | How | Pass |
|---|---|---|---|
| F1 | Look code can read a knob | A look's `render(renderer, scene, camera)` gets no channel values. Try a small `lensfx` part whose `update` writes blur and exposure into variables the look reads | Blur and brightness follow the slider |
| F2 | Picture quality | Compare f/1.4, f/4 and f/16 against the reference picture's toy-car scene | You decide. Look for halos round near objects and for a flat, uniform blur |
| F3 | Speed | Frame time at 1600 × 900 on a 2× display, on this Mac and on the M1 Air | Holds 60 frames a second on the M1 Air |
| F4 | Exposure | Brightness from the same knob through the renderer's exposure | Smooth from bright to dark, no banding |

If F2 or F3 fails, the dioramas use nine pre-rendered stills per scene, one per stop, cross-faded, with brightness applied on top. The stills are single frames, so they do not count as overnight renders.

### G. Working on it

| # | Check | How | Pass |
|---|---|---|---|
| G1 | Edits here leave the API alone | Edit a `.ts` file under `showcases/` while the studio runs | No API restart, no running job cut |
| G2 | One command to build | `node showcases/spike/build.mjs` | `dist/` is complete and current |
| G3 | Browsers | Chrome, Safari and Firefox on the Mac | The spike completes in all three. Safari is the one to watch for sound and WebGL |
| G4 | Phone, once | Open on a phone and an iPad | Record what breaks. Nothing is fixed in the spike |
| G5 | No WebGL | Disable WebGL in the browser | A plain message, not a blank box |

## Decisions the spike must close

| Decision | Leaning | Settled by |
|---|---|---|
| Does a knob or a clip own a channel? | The knob, for the whole lesson; the build refuses a clash | B1, B2 |
| One take with resting times, or a take per transition? | One take | C1–C4 |
| Live blur or pre-rendered stills for the dioramas? | Stills, unless live blur looks right | F1–F4 |
| Ship compiled code as a module, not a string? | Yes | A4 |
| How the HTML layer scales with the stage | One scaled 1600 × 900 box | D3 |
| When the player draws | Only on change, clip or ambient motion | B4 |
| Is a lesson a real board in the studio? | Yes, after the spike. The Lesson page, the chat and the Objects studio all need it | Experience from stages 1–6 |

## Risks

- **A site's security policy blocks the player.** Covered by A4. If the module export does not work, lessons can only be embedded through an iframe we host.
- **Looks are written for video.** The v3 look is about 94 KB of code with video-only effects. Each lesson needs its own light look, which is why the spike writes a minimal one.
- **The stage is not always 3D.** The software-simulation showcases need an HTML mock as the stage. The spike does not cover that. Keep the player's stage behind one small interface (draw a frame, pick, project) so an HTML stage can be added.
- **Changing `src/mg` restarts the API.** The spike changes nothing there. Any fix it finds (B3, A3) is listed in the findings and applied afterwards, when no runs are going.

## Go or no-go

**Go** if A1, A4, A5, B1, C1, D1 and E2 pass. That means a lesson can be built from parts and takes, driven by a learner, and run on someone else's page. The photography lesson starts next, as a real board.

**Rethink** if the player cannot be bundled without large parts of the studio (A1), or if the knob and the take cannot share a frame cleanly (B1, C4). The fallback is a narrower part contract and a small renderer written for lessons, reusing only the part code.

## After the spike

1. Apply the fixes the findings list in `src/mg`.
2. Make lessons a board kind, with `lesson.json` beside the takes.
3. Build the photography lesson, first as one stage with ten tasks.
4. Build the Lesson page in the app from what was awkward in step 3.
