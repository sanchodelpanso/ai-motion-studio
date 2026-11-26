# Demystifying Aperture: the lesson as built

Phase 2 of [../PLAN.md](../PLAN.md), on the board `demystifying-aperture`. It follows [lesson-blueprint.md](lesson-blueprint.md) with the creator's six decisions of 2026-11-26:

1. Full stops everywhere, f/1.4 to f/22, with f/2 for the blueprint's f/1.8.
2. The light meter reads ±4 EV around f/5.6.
3. Steps 3 and 4 are active: turn first, the card explains after.
4. One tabletop stage: the lens in front of one toy town, the camera travelling between them. One knob moves the blades and the picture together.
5. Blur: a generated photo with a depth map is tested beside the live 3D blur before choosing.
6. A darker teal (#297B87, 4.9 : 1 with white) on filled buttons and the step badge.

## The stage

One tabletop in the Optical Daylight studio, in mm, the floor at y = 0.

- **The lens** stands at the origin, its glass facing the town (+z).
- **The toy town** (part `toytown`) stands 220 mm farther (z +220), on a felt mat that starts about 370 mm from the lens. The gap gives the lens's own views room in front of it. The town has:
  - a road with a coral and an amber vintage toy car;
  - an orange-and-blue toy train on a loop of track;
  - small houses and pines;
  - toy mountains with snow caps before a painted sky.
- **Lens views** (steps 1, 2, 6) look at the lens, with the studio behind it. Step 6 is three-quarter from above, so the f-numbers on the ring read against its index mark.
- **Photo views** (3, 4, 5, 7, 8, 9) look at the town from between the lens and the town. A viewfinder frame and a live f-stop badge say so.
- **The summary** (10) looks over the lens's shoulder at the town.

**The camera goes through the lens between its views and the photos.** It comes round to the lens's back with the lens in the middle of the picture, in through the back, through the iris's opening (the town shows through it), and out past the glass into the photo, or back the same way. The photo is what the lens sees. Other moves arc up over the town, holding on the old subject and arriving on the new one, so no frame looks at bare floor or passes through anything. [stage.ts](stage.ts) laid the moves out, as keys of the camera's orbit.

**One knob, `aperture`**, drives the blades (`lens.aperture`) and the picture (`fx.aperture`). Its readout names the opening: the 50 mm focal length over the f-number, from 36 mm at f/1.4 to 2.3 mm at f/22.

**The take drives what belongs to the view, never the knob's channels:**
- whether the picture is a photo (`fx.photo`), switched on as the camera comes out past the glass;
- where it focuses (`fx.focus`), on each step's subject;
- whether its light follows the stops (`fx.light`), only in step 5, as the blueprint says ("assuming your other settings stay locked").

**The blur** is the Optical Daylight look's own depth of field. It is a gather that knows depth: each pixel takes the pixels whose circles of confusion reach it, dense within 4 px and spread over the rest. Behind a sharp edge nothing bleeds onto it, and nothing speckles. A circle grows with the opening, 1.4/N of f/1.4's, as a lens's does: f/5.6 a quarter, f/22 a sixteenth, which is sharp. The reticles' sharp/soft thresholds were worked out from those circles at each view's distances, so what they say is what is drawn.

## The steps

| # | Step | View | The learner | Then |
|---|---|---|---|---|
| 1 | Intro to aperture | The lens; one breath of its blades on entry, breathing while pointed at | Points at the lens and clicks or taps it (the Diaphragm blades pin compares them to an eye's iris) | Continue |
| 2 | The f-stop scale | The lens's face | Drags across three stops; the readout gives each opening in mm | "Got it! A smaller f-number means a wider opening." |
| 3 | Shallow focus | Photo: the coral car, pines and peaks behind | Opens up to f/2 or f/1.4 (starts at f/8) | The card explains bokeh; a loupe on the car, to drag to the trees |
| 4 | Deep focus | Photo: the train in the pines, peaks behind | Closes down to f/11–f/22 (starts at f/2) | The card explains; a divider compares with f/2 |
| 5 | Light effects | Photo of the town, its light locked to the stops | Reaches both ends; the meter reads −4 to +4 EV against f/5.6 | "Eight stops from end to end: 256 times the light." |
| 6 | Change the f-stop | The lens three-quarter, curved arrows round it | Turns the ring itself (drag round the lens, scroll, or ← →) from f/1.4 to f/4 | The lens's rim glows mint |
| 7 | Target isolation | Photo: the train close, houses behind | From f/5.6, chooses a way, presses Capture; passes at f/1.4–f/4 | Shutter flash and sound; reticles on the train and a house |
| 8 | Landscape focus | Photo: pines near on the right, the peak above, thirds grid | From f/5.6, chooses a way until both reticles are sharp, captures; passes at f/11–f/22 | Shutter; "Perfect landscape setting!" |
| 9 | Quick check | Photo at a hidden stop: f/1.4, f/5.6 or f/22 at random | Picks the f-stop from three cards | Each answer explains itself; a wrong one can be tried again |
| 10 | Summary | Over the lens's shoulder at the town | Ribbon, trophy, progress to 100%, +100 XP, the mastery checklist | "Next lesson: Shutter speed"; "Sandbox mode"; "Start again" |
| – | Sandbox (not in the rail) | The car; buttons to the lens, the car, the train, the landscape | Turns the aperture freely, with the loupe | Back to the summary |

Copy stays at 30 to 50 words a card, with key terms in bold. Every step works muted: the feedback is text and a mark, with sounds on top.

## What the player gained for it

- **Goals:**
  - `clicked` (a part, or its pin);
  - `visited` with a list of stops;
  - `range` (from, to);
  - `choice` (answer cards, each with its own explanation);
  - `capture: true`, which judges a goal when Capture is pressed instead of after a hold.
- **`reveal: "after"`:** the card waits until the task is done.
- **`cardSide: "right"`.**
- **Knob notes:** a readout's words for each stop.
- **Moves:** short animations of channels only the lesson drives. They play on entry (`enter`), while untouched (`idle`), while a part is pointed at (`hover`), or on a pass (`onPass`). Examples: the breathing blades and the glowing rim.
- **Tools on a step:**
  - `loupe`;
  - `compare` (a snapshot at one stop beside the live picture, with a divider);
  - `meter` (EV);
  - `ring` (drag round a part's axis to turn a knob, with curved arrows until it first turns);
  - `viewfinder` (frame, thirds grid, the live f-stop badge, reticles marked sharp or soft from a stop);
  - `views` (buttons that take the camera to another step's view);
  - `celebrate`.
- **Hidden steps** (not in the rail), reached by a button's `go`.
- **A shutter sound.**

## How it was checked

- **Every state** of every step was rendered from the live app (17 frames) and played through by hand: 28 checks, all passing.
  - The interactions covered: hover, click, the scale's keys, the loupe and divider drags, the ring drag, Capture missing and passing, a wrong and a right quiz answer, completion, the sandbox's views.
- **The camera's whole path** was sampled every 0.4 s.
- **Two reviewer agents** went over the states and the path:
  - one for layout and staging;
  - one for the teaching, the facts and the camera.

  Their must-fix findings were each checked on full-size frames and fixed:
  - a divider over the train;
  - edge speckle in the blur;
  - the ring framed too high;
  - a reticle under the card;
  - the readout and meter disagreeing on light;
  - the sandbox pressing the wrong view;
  - the summary showing the set's backstage;
  - a wrapped button;
  - f/8 and f/22 looking alike in the quiz;
  - turns over bare floor;
  - missions that repeated steps 3 and 4;
  - "the lens's length" for the focal length.

## The blur test (decision 5)

The board `aperture-blur-test` puts the same aperture scale on two pictures, to flip between in the Lesson workspace:

- **Live 3D blur:** the toy town above, blurred by the look.
- **Photo and depth map:**
  - a toy-town photo generated locally (Qwen-Image 2.1 Turbo through mflux, seed 11 of three);
  - its depth estimated by Depth Anything V2 on Core ML ([depth-map.py](depth-map.py));
  - blurred per pixel by the same gather, in disparity ([photoprint.js](photoprint.js)).

The photo reads as a real miniature, but it is a still: the camera cannot travel, and each photo view would need its own photo. The live blur keeps decision 4's one stage. The creator chooses.

## Version 2: golden hour, baked in Blender, camera-first (2026-11-26)

The creator's two reference pictures ([refs-v2/](refs-v2/)) and a design review replaced the light "Optical Daylight" interface and the pastel daylight world:

- **Interface:** the player's new `chrome: "camera"` ([src/lesson/camera.ts](../../src/lesson/camera.ts)). It is dark and camera-first, uses amber and monospace telemetry, and has:
  - a shutter button, with a blackout and a print stamped with EXIF;
  - a live histogram;
  - a picture-in-picture viewfinder on the ring step;
  - a folding reading card;
  - passed tasks that fold so they never contradict the picture.
- **World:** a toy diorama at golden hour, light-baked in Blender. The models are found (Poly Haven, CC0) and generated (TRELLIS, from product shots made to the references).
- **Look:** `golden-diorama`. It draws the bake with no live lights, a nine-sided depth of field and real bokeh for the string lights.
- **Steps:**
  - Light Effects is now a split step on a close train shot, its stops drawn as irises.
  - Step 02 shows a beam of light into the lens.
  - The copy names what the new world shows.

How it is built, baked and checked: [v2/README.md](v2/README.md).
