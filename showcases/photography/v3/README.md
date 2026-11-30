# Demystifying Aperture, version 3: nine steps, a camera you operate

The creator's design review (2026-11-29) and six mockups asked for a tighter arc: the physical ring taught with the
f-numbers, tasks in the middle stops and not only at the ends, the quiz replaced by two camera briefs, and an ending
made of the learner's own photos. The board is still `demystifying-aperture`; the world is version 2's golden-hour
diorama, unchanged ([../v2/README.md](../v2/README.md)).

## The arc

| # | Step (id) | Task | To explore |
|---|---|---|---|
| 01 | Inside the lens (`inside`) | Drag across the lens: the blades open and close | Four numbered hotspots and a CUTAWAY switch: the barrel cut open, the light's path to the sensor |
| 02 | The inverted scale (`scale`) | Turn the ring on the lens across 3 stops (the scale follows) | The readout toggles the caliper across the opening; the VIEWFINDER card opens large |
| 03 | Shallow focus (`shallow`) | Open to f/1.4–f/2 | Click to focus; SHARP SLICE draws the slice in focus |
| 04 | Deep focus (`deep`) | Stop down to f/16–f/22 | A divider, f/2 against now |
| 05 | The light trade-off (`light`) | In M, both ends of the scale | The M pill switches to A; ZEBRA (also the histogram); a tip on every number of the telemetry |
| 06 | Mission 1 (`isolate`) | f/1.4–f/2, Capture | A readout's label opens a 2× loupe; keepers go to the filmstrip |
| 07 | Mission 2 (`landscape`) | Same view, f/16–f/22, Capture | A filmstrip photo opens with its settings |
| 08 | Mastery: match the blur (`match`) | Match an unlabelled reference (f/4; f/2.8–f/5.6 pass) | TARGET SPLIT (the reference over the left half); after a capture the reference wipes across the shot: a miss says which way and how far in words, a hit reveals the stop |
| 08 | Mastery: the trade-off (`tradeoff`, a second half) | Dusk, M: both checks green (f/5.6–f/8), Capture | ZEBRA |
| 09 | Your portfolio (`portfolio`) | | Any two keepers across a divider; Launch Sandbox Mode |

## How it is laid out

`stage.ts` is the source of the take's camera clips and of `lesson.json`; run it again after changing a view or a
step (`node --import tsx showcases/photography/v3/stage.ts`). Parts and the look are edited on the board.

- **Card:** 1440 × 810 (`size.ts`, the camera chrome's own): the reading panel on the left, the picture (988 × 570)
  with nothing over its foot, the controls in a strip under it.
- **Knobs:** besides `aperture`, two-stop knobs drive the aids: `cutaway` (lens.cut), `caliper` (lens.caliper), `plane`
  (fx.plane), `zebra` (fx.zebra), `mode` (A/M: fx.light), `ghost` (the player's own). `camera.reset` puts them back at
  every step; a step's `hold` keeps one on.
- **Sharp, soft, blurred** are read from the picture, not from a table of stops: a reticle's depth against the focus
  and the stop, by the look's own law (`camera.coc`, `band`), against `camera.sharp` (.002 of the width) and
  `camera.blurred` (.006). Views are placed so that the words turn where the tasks do; a new view needs its depths
  checked (the peaks turn sharp at f/16 in `deep` and the missions; the cabins at f/5.6 in `tradeoff`, which stands far
  enough back for that).
- **A capture** is judged by its stop and then by the picture (`CameraChrome.veto`): a check not holding, a subject the
  focus has left.
- **Photos** are kept as settings (step, stops, focus) and drawn again when shown, so the filmstrip, the reference and
  the portfolio cost nothing to store.
- **The lens** (`parts/lens/lens.js`): shells clipped by two planes through the axis (clipIntersection), caps on the
  cut faces, glass groups, a sensor, the light's path as a sleeve of light. The look has `renderer.localClippingEnabled`.
- **The look** (`golden-diorama`): zebra, the focus slice and dusk in the final pass; a darker studio round the lens.

## Checking

```
node showcases/photography/v3/shots.mjs <dir> [steps] [knob=stop,…]   # each step as it opens
node showcases/photography/v3/play.mjs <dir> [steps]                  # every interaction, as a learner's input
node showcases/photography/v3/autoplay.mjs [dir]                      # the whole lesson by the autopilot, with a real mouse
```

## Where it leaves the brief

- The trade-off's depth check is the train and the cabins behind it, not foreground tracks: no track stands at the
  depth that turns sharp at f/5.6 in that view.
- The filmstrip is in the reading panel on steps 06–08, and a tray under the picture only in the portfolio.
- The lens steps are in a dark studio (mockup 1), not the golden field of mockup 3.
- A missed match does not say how many stops off it was (the brief asked for that): the teaching review found it gave
  the answer away after one try. The stop is revealed on the hit.

## Reviewed

Two reviewers (art direction against the mockups; teaching and interaction) went over 34 states on 2026-11-30; their
must-fixes are in. Left as suggestions: Mission 1 opening with the focus on the cabins (so the focus has to be placed
before opening up), the histogram measured without the zebra's stripes, the car views' big pine.
