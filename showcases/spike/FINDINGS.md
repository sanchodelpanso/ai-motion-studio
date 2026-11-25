# Spike findings: one knob, one step, one standalone page

Run 2026-11-25. Plan: [PLAN.md](PLAN.md).

## Verdict: go

Every go condition passed: A1, A4, A5, B1, C1, D1 and E2. Of the checks the run could make, 33 passed and none failed; 3 were measured rather than judged. A lesson is now built from the studio's own parts, look and take. A learner drives it, and it runs on a plain static page with nothing of the studio running and with the page allowing only its own scripts.

Two things are still yours to judge, and one needs another machine:

- **F2, live blur:** the blur lab shows three.js's depth of field driven by the f-stop. See [Depth of field](#depth-of-field-f) below.
- **G3, browsers:** the run used Chrome only. Safari and Firefox are untested.
- **F3 on the M1 Air:** frame times were measured on this Mac (M4 Max) only.

## How to run it

| What | Command |
|---|---|
| Build `dist/` | `node --import tsx showcases/spike/build.ts` |
| Serve it as a static host would | `node --import tsx showcases/spike/serve.ts`, then http://127.0.0.1:5391/ (add `--csp` for the strict policy) |
| The full check run | `node --import tsx showcases/spike/check.ts <out-dir>` (pictures and `results.json` land in `<out-dir>`) |
| A picture of one page | `node --import tsx showcases/spike/look.ts <out-dir> 'index.html?step=dial&aperture=f/4'` |

Pages in `dist/`: `index.html` (the lesson, with the "what your LMS would record" panel), `dof.html` (the blur lab), `two.html` (two lessons on one page) and `frame.html` (the lesson in an iframe). `?step=dial&aperture=f/11` on `index.html` opens straight on that state.

## What was built

```
showcases/spike/
  look/daylight.js     the 3D look: Optical Daylight's studio, from the design system's tokens
  parts/lens.js        a 50 mm lens as geometry, nine blades on channel "aperture" (0 = f/1.4 … 1 = f/22)
  parts/lensfx.js      depth of field and exposure over the whole picture, from the same channel (check F1)
  parts/diorama.js     a toy diorama for judging blur: a car near, pines in the middle, a valley photo far off
  scenes/lens.json     one take: an opening move, then rests at 1.6 s, 2.8 s and 4.0 s, one per step
  scenes/dof.json      the diorama, one framing
  lessons/*.json       steps, goals, copy, pins, and which knob drives which channel
  player/              <lesson-player>: element.ts (clock, goals, events, state), stage.ts (the studio's
                       evaluate and Renderer3D), ui.ts (the interface in a shadow root), sound.ts
                       (moved into the app on 2026-11-26: src/lesson/, which build.ts now bundles; ../PLAN.md)
  host/                the demo pages
  build.ts serve.ts check.ts look.ts
  dist/                the built folder (ignored by git)
```

This differs from the plan's sketch: the look, parts, scenes and lessons each have their own folder, and the build is a TypeScript file.

**The host page writes:**

```html
<script type="module" src="player.js"></script>
<lesson-player src="lessons/aperture-spike.json"></lesson-player>
```

**Events** arrive as `lesson-event` on the element. They bubble and cross shadow roots. The types are: `ready`, `step-started`, `input`, `attempt`, `step-passed`, `completed`, `hint`, `hotspot`, `cta` and `reset`.

## Results

### A. The runtime leaves the studio

| # | Result | Measured |
|---|---|---|
| A1 | Pass | The bundle holds `src/mg` (evaluate, render3d, timing, kit, validate) and the parts of `src/storyboard` they import (animatic, kit-figures, generate, sync, types). There is no React and nothing from `tools/`. The only other module is a 0.1 KB constant from `src/voice/engines.ts`, pulled in through `types.ts`. |
| A2 | Pass | `player.js` is 1,002 KB raw and **273 KB gzipped**, against a 350 KB target. By origin, before gzip: three.js 847 KB, studio strings 77 KB, the player 44 KB, `src/mg` 34 KB. three.js can't be tree-shaken, because looks reach it as the whole `THREE` namespace. |
| A3 | Measured | `src/storyboard` adds **77 KB** to the player, mostly `animatic.ts` (2D kit code and prompt strings) and `kit-figures.ts`. Each stage module is about 70 KB, of which **52 KB is the 2D overlay kit**, which a lesson with no on-canvas labels never runs. |
| A4 | Pass | The run used `Content-Security-Policy: script-src 'self'` with zero errors. The build writes each stage as a real module (`export default function (THREE, LINES, MODELS, ADD)`), so nothing calls `new Function`. The host pages keep their scripts in files for the same reason. |
| A5 | Pass | Nothing was requested from another origin, nothing from `/api`, and no request returned 404. |
| A6 | Pass | Fonts, the valley photo (a picture by id, through `__ASSETS`) and the grass (through `MODELS.texture`) all loaded from `dist/assets/` by relative path. The player resolves parts' paths against the lesson's folder, not the host page. Model files (`MODELS.load`) go through the same path but weren't tried. |
| A7 | Pass | Two lessons drew on one page, and each knob moved only its own lesson. Removing one released its WebGL context (`isContextLost()` is true), and the other kept drawing. |
| A8 | Pass | Inside an iframe, the lesson loaded, a key inside it moved the scale, and its sound unlocked. |

### B. A learner's hand in place of the timeline

| # | Result | Measured |
|---|---|---|
| B1 | Pass | The knob owns `lens.aperture`. The player writes it over the evaluated frame, both at rest and while the take plays. |
| B2 | Pass | A clip that also drives `lens.aperture` stops the build: *knob "aperture" drives lens.aperture, and so does the take's clip "blades-breathe". A channel belongs to the learner or to the take, not both.* |
| B3 | Pass | `evaluate()` costs **6 µs** a call, with validation. The player calls it only when the take's time moves, so turning a knob at rest costs no evaluation. |
| B4 | Pass | **0 frames** were drawn in 2 s idle. A lesson below the fold drew 0 frames while its knob moved, then drew the change once it was scrolled into view. |
| B5 | Pass | Stops ease with the design system's spring: 180 ms, `cubic-bezier(.34, 1.56, .64, 1)`. Without motion it's a 120 ms ease-out. A wheel over the lens turns one stop; elsewhere the page scrolls as usual. |
| B6 | Pass | No audio before a press or key. After one, 3 clicks were scheduled for 3 stops crossed, plus 1 chime on passing. Clicks are synthesised (no sound files), capped so a fast drag never ticks on after the hand stops, and the mute setting is remembered. |
| B7 | Pass | Moving through f/4 at 60 ms a stop to f/8 didn't pass. Stopping on f/8 counted as one attempt and showed *"Too far: that's narrower than f/4"*. Back on f/4, the task passed only after 0.4 s held, with 2 attempts recorded. A wrong stop counts only after the pointer lets go. |

### C. Clips on a trigger

| # | Result | Measured |
|---|---|---|
| C1 | Pass | On a first visit the take plays from 0 s to 1.6 s. Continue plays it to the next resting time; mid-move it was at t = 2.16 s, at rest 2.8 s. |
| C2 | Pass | Going back plays the same stretch in reverse, and it reads as a move back. |
| C3 | Pass | Jumping more than 1.7 s of take (summary to step 1) dissolves in place, 380 ms. Reduced motion uses dissolves for every step change. |
| C4 | Pass | Back pressed during the move to step 3 reversed the camera (t 3.15 → 2.95) and it came to rest at step 2. A second Continue in the same direction speeds the move up instead of stacking it. The knob stays live throughout. |

### D. HTML over the 3D picture

| # | Result | Measured |
|---|---|---|
| D1 | Pass | The pin's dot sat exactly on the projected point mid-move (0.0 px apart). The pin is placed in the same animation frame as the draw, so it can't trail. |
| D2 | Pass after a fix | The run found a real bug: wide open, the pin's point fell on a corner of the opening, so a click there hit the light, not a blade. The anchor moved to the middle of a blade's edge, and a pin now lists which pieces open its tip (`hit`). The label is also a button, for keyboard users. |
| D3 | Pass | At 1280 px (1×), 1440 px (2×), 1920 px (1×) and 2560 px (2×), the canvas matched the screen's pixels (capped at 2400 px across). The thumb sat over its pill within 0.00 px at every size. |
| D4 | Pass | The lesson uses none of the kit's on-canvas text. All text is HTML. |
| D5 | Pass | From the top of the page, 7 Tabs reach the scale, which shows its focus ring. Arrows move it, Enter continues, Escape closes a tip, and the whole lesson completes without a mouse. |

### E. Goals, events, state

| # | Result | Measured |
|---|---|---|
| E1 | Pass | The goals (`visited`, `equals` with `hold`) and the retry messages above or below the target are written only in the lesson's JSON. |
| E2 | Pass | One run sent: `step-started` ×5, `input` ×11, `attempt` ×2, `step-passed` ×2, `completed` ×1. Each step passed once, and the lesson completed once with score, attempts and time. |
| E3 | Pass | After a reload the lesson resumed from saved state on the same step with the same stop, and without replaying the opening move. |
| E4 | Pass | `?step=dial&aperture=f/11` opened on step 2 at f/11 without replaying step 1. The Lesson page can be built on this. |

### F. Depth of field

| # | Result | Measured |
|---|---|---|
| F1 | Pass | A `lensfx` part's `update` writes blur and exposure into `FX`, which the look's `render` reads. The look gets no channel values itself. |
| F2 | **Yours** | See below. |
| F3 | Measured | On this Mac (M4 Max) at 1923 × 1037: 0.47 ms a frame for the lens and 0.66 ms with the blur on, each drawn and finished on the GPU. Not yet measured on the M1 Air. |
| F4 | Pass | Brightness follows the same knob, from bright at f/1.4 through balanced at f/8 to darker at f/22, with no banding visible. It's softened to 0.3 of a real stop per stop, because a full stop per stop washed f/1.4 out. |

### G. Working on it

| # | Result | Measured |
|---|---|---|
| G1 | Pass | The studio's API process kept the same ID through the whole run. Every spike file is outside `src/` and `tools/`, the only folders that restart it. |
| G2 | Pass | One command builds `dist/`, in a few seconds. The full check run takes about two minutes. |
| G3 | **Open** | Only Chrome was run. Safari is the one to watch for sound and WebGL. |
| G4 | Recorded | On a 390 px phone the 960 × 600 card scales to ×0.34, so 15 px type shows at about 5 px. The design system's stacked mobile layout is the fix; it wasn't attempted. |
| G5 | Pass | With WebGL off, the lesson shows *"This lesson needs 3D graphics…"* and keeps its header. |

## Depth of field (F)

Live blur works, is fast, and teaches the point: at f/1.4 the background melts and the car stays sharp, at f/16 the valley is crisp. Judged by eye at 2×:

- **Good:** the background blur is smooth and grows with distance as it should, and the whole blurred diorama draws in 0.66 ms a frame on this Mac.
- **Weak:** a faint light fringe hugs the car where its sharp edge meets the blur. three's `BokehPass` gathers neighbouring pixels without knowing what is in front, so it is a known limitation.
- **Missing:** there are no bokeh highlights (bright points turning into discs), the look photographers notice most.

My recommendation: keep the blur live for the hands-on steps (3, 4, 7, 8), where any stop has to work instantly. Before deciding, try one better depth-of-field shader that knows what is in front, which would remove the fringe. If that fails, use nine pre-rendered stills per scene for hero pictures only. The faint dots in the far photo's sky come from the reference image I cropped, not the renderer.

## Decisions the spike closes

| Decision | Outcome |
|---|---|
| Does a knob or a clip own a channel? | The knob, for the whole lesson. The build refuses a clash. |
| One take with resting times, or a take per transition? | One take. Forward, back, interrupted and sped-up moves all hold. |
| Ship compiled code as a module? | Yes. It runs under `script-src 'self'`. |
| How the HTML layer scales | One fixed 960 × 600 card scaled to its width, as the design system's lesson stage. This works on desktop and tablet; phones need the stacked layout. |
| When the player draws | Only when something moves, and never off screen. |
| Live blur or stills | **Open.** Yours, from the blur lab. |
| Is a lesson a real board in the studio? | Yes, next. Nothing in the spike argues against it. |

## Follow-ups in `src/mg`

The spike left `src/mg` untouched. These are worth doing later, when no runs are going, since editing `src/` restarts the API:

1. **`render3d.ts`: export what compile3D hands a look**, the `LINES` and `ADD` add-ons, or a `link3D(fn)` that takes a built module. The player keeps copies of both today.
2. **`render3d.ts`: let `pick()` skip `userData.noPick`.** The lens's front glass covers its blades, so the player runs its own raycast.
3. **`render3d.ts`: tell listeners when a texture lands**, as it already does for models. The player wraps `MODELS.texture` to redraw.
4. **`source3d.ts`: leave the 2D overlay kit out of a stage that has no kit 2D types.** That saves 52 KB a lesson.
5. **Move `ANIMATIC_KIT` and `TRANSITIONS` out of `animatic.ts` into a small module.** The player bundle would drop about 77 KB of studio prompt strings.
6. **`evaluate.ts`: validate once at load, not on every call.** At 6 µs a call this is low priority.
7. **Pictures by id (`__ASSETS`) are shared by the whole page.** Two lessons using the same id would collide. They should be per stage.

## Notes for the photography lesson

- **The design system's two sources disagree.** The markdown's tokens (teal #3B9AA9, mint #57B192, coral #E58074) differ from the first reference image's swatches (#0D9488, #10B981, #EF4444, which look like Tailwind defaults). The spike follows the markdown.
- **White on the accent teal is 3.3 : 1**, below the design system's own 4.5 : 1 rule at the sizes used: the step badge's numerals and the Continue button's label. A darker teal for filled controls would fix both.
- **All nine full stops are used.** The design system lists eight and leaves out f/2; with it, each stop really halves the light.
- **Step 1 starts at f/4.** Wide open the blades retract almost out of sight, and the pin would point at nothing.
- **Canvas text in parts needs its font loaded first.** A canvas never redraws when a font arrives late, so the player waits for the lesson's fonts before building.
- **Where a pin's label sits is fixed per pin.** That works for the spike's framings. Over ten steps it will need a per-step offset, or placement that avoids the panels.
