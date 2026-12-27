# Pencil: the channel's design system, in 3D

Plan, written 2026-12-11 for the creator's review. **Nothing is built and no code is written.** It answers four asks: plan the channel's design language ahead of time, list every reusable object the videos will need, move the Pencil drawing v2 look onto the WebGL motion graph, and make every video a 3D world by default. It also answers whether the app needs a Design system page (yes: PS-12).

Sections are numbered PS-01 to PS-17 so comments can name them. Decisions waiting on you are in PS-17.

---

## PS-01 · Summary

1. **One design system, id `pencil`.** It holds everything the channel's videos share: tokens, materials, primitives, components, patterns, scene templates, motion presets, camera shots, type, rules. A look only says how things are drawn. The system says what exists and how it is used.
2. **Every scene is a 3D world.** All takes are `dim: '3d'`. Things are meshes placed in world units, and the camera is a real camera. The default view stays what v2 shows: front-on, orthographic, small centred subject on one ground line. The difference is that the camera can now push in, orbit to a three-quarter view, tip to a plan view or travel, with no restaging.
3. **Canvas code stays, as ink on faces.** The pencil fill, type, code panes and charts are still drawn by canvas code, printed onto the faces of 3D things. This is the same split Ledger got on 8 Dec (ink printed on a 3D page) and it keeps the fidelity that made canvas win over the scene graph.
4. **Most of the stack exists.** The motion graph already plays 3D takes from components (`build` / `update`), 3D looks can own their render passes (the Drafting look already draws an ink line this way), and a 3D design system already joins a look under the name `DS` (the Studio system). What is missing: a pencil renderer, components that live in the library instead of in one board, templates, and a page to browse it all.
5. **The one real risk is the pencil finish on moving 3D things.** Strokes can swim, stretch or flicker when the camera moves. Phase 0 is a two-day test of three ways to draw it, judged against v2's own pictures, before anything else is built (PS-05, PS-14).
6. **Build order follows the videos.** The whole catalogue is planned here (about 110 items), but each item is built when the first video needs it, and proven in a pilot scene before the rest of that video is staged.

---

## PS-02 · What exists today, and what is missing

| Layer | Exists | Where | Missing for this plan |
|---|---|---|---|
| Pencil drawing v2 as a 2D look | Spec, palette, 23 canvas helpers (`pfill`, `pbox`, `block`, `ground`, `smudge`, `mascot`, `chip`, `title`, `focus`, `flow`…), 10 sample scenes | `library/looks/penil-drawing.json`, version v2 | It is 2D only: no depth, no camera |
| 3D takes in the motion graph | A take is nodes and clips as data; each component builds its object once and updates it from channels; word-anchored clips; carry between takes; camera cuts | `src/mg/types.ts`, `src/mg/render3d.ts` | Nothing |
| 3D looks | Palette `P`, knobs `TUNE`, `setup`, a custom `render` (passes), a 2D label style over the picture | `library/looks3d/<id>/` (20 looks) | A `pencil` look |
| An ink line in WebGL | Normal and depth prepass, then a line shader pass | `library/looks3d/drafting/look.js` | Wobble, the heavier lower-right pass, line boil |
| Flat ink in a 3D world | Canvas drawing printed on the page, physical things as meshes | `library/looks3d/ledger/` | Pencil texture; prints on any face, not only the page |
| 3D design system | Tokens, themes, code under `DS`, baked type, a catalogue script | `library/systems3d/studio/`, `tools/motion/systems3d.ts` | A `pencil` system; components, patterns and templates as part of a system |
| Components | Params, channels, poses, moves, `extends`, parts with wiring | `ComponentDef` in `src/mg/types.ts` | They live per board; a second video gets them by copying files |
| Browsing components | The Objects tab's Studio: catalogue, live viewport with rig, versions, chat | `src/storyboard/ComponentStudio.tsx` | It shows one board's components, not the library's |
| Rules | A rulebook per video, used by chats, fixers and reviewers | `storyboards/motion/<board>/look/rules.json` | Rules the whole channel shares |
| A flat character on a 3D rig | Look-test from 11 Dec | `scripts/bean/` | The box character |

---

## PS-03 · The layers

Each layer only knows the ones under it.

| # | Layer | Holds | Lives in |
|---|---|---|---|
| 5 | **Video** (a board) | Its takes, its story-only parts, its lane | `storyboards/motion/<board>/` |
| 4 | **Simulations** | Code that runs the mechanism and writes a trace of events (PS-10) | `library/sims/<id>/` |
| 3 | **Design system `pencil`** | Tokens, themes, `DS` code, components, patterns, templates, moves, shots, rules, catalogue | `library/systems3d/pencil/` |
| 2 | **3D look `pencil`** | The renderer: paper, the pencil passes, the outline, smudges, `P`, `TUNE`, the label style | `library/looks3d/pencil/` |
| 1 | **Motion graph, 3D path** | Nodes, clips, clock, camera, word anchors, export | `src/mg/` (exists) |

A board opts in with one line in its project, the way the Studio system already works:

`"look": { "library": "pencil", "dim": "3d", "system": { "id": "pencil", "theme": "every-x" } }`

**The three themes are the three lanes.** A theme changes only the hero colour family (hero, lit stroke, shade stroke). Decided 11 Dec: AI mechanisms sage green, system maps cobalt blue, Every X the look's orange. Everything else is identical across lanes.

---

## PS-04 · The design language

### What never changes

Taken from the v2 spec and kept word for word where possible.

- **Medium:** coloured pencil and graphite on warm paper. Every fill shows pencil strokes and paper tooth. No flat vector fills, gradients, gloss, glow or neon.
- **Form:** soft, chunky, rounded boxes with toy proportions. Anything can be built from a rounded box, a cylinder, a slab and a tube.
- **Line:** a thin graphite outline closed round every shape, slightly wobbly, heavier on the lower right.
- **Light:** from the upper left. Shading is hard pencil bands in a darker tone of the same colour: a lighter strip on the top and left, a ragged dark band on the right and bottom.
- **Shadow:** a flat hatched graphite smudge under a thing. Never coloured, never soft.
- **Ground:** one hand-ruled line. The rest is empty paper.
- **Colour:** graphite, putty grey, near-black chips, cream, and **one** hero colour. The hero colour marks the one thing to watch.
- **Composition:** sparse and centred. 60–80% of the frame is paper. A crowd is a tidy row or grid of identical units.
- **Type:** cream mono on near-black chips; heavy condensed graphite caps for a title; spaced mono caps in grey for a caption.
- **Beat:** appear → act → focus → hold. The line boils only while a thing acts.

### What 3D adds, as rules

| Rule | Why |
|---|---|
| **Front-on is home.** A take starts and ends on the front orthographic view unless it has a reason not to | It is the look the creator picked; the other views are for moments |
| **Flat or isometric, orthographic, for the whole series.** A move into 3D perspective only when the content needs it (an FPV ride, a fly-over of a city). Creator, 11 Dec: "for whole series we mostly preserve flat or isometric perspective" | Keeps the flat, squashed toy proportions; the sorting set's 24 mm three-quarter shots are re-staged to this |
| **Depth is shown by faces, not by lighting.** Turned to three-quarter, a box shows a lit top face and a banded right face, as v2's own notes describe | No gradients or speculars |
| **Paper belongs to the screen, the ground line to the world.** Paper tooth never slides; the ground line and smudges move with the camera | Paper is the medium; the line is a thing |
| **One world per video.** The camera travels between places; things change state in place; nothing is swapped while the camera is away | Your standing 3D rules from 5 Nov |
| **No hard cuts inside a take.** Travel, a match cut or a dissolve | Standing rule |
| **Software and code are flat prints on cards or screens** standing in the world | "Show the real artifact", and text stays sharp |
| **Screen-fixed drawing is for chips and captions only.** The subject is never drawn on the overlay | Otherwise the camera can't move round it |

### Channel rules the system enforces

These already stand and become part of the system's rulebook (PS-11): no people or hands (a tool moves by itself); readable with the sound off; no caption repeating the narration; real logos on a putty plaque; nothing on screen under 3 seconds; no frozen frames; no chapter headers; numbers only need to be plausible.

---

## PS-05 · The pencil renderer

What the 3D look `pencil` has to draw, and how.

| Part of the finish | In 3D |
|---|---|
| Paper | A screen-fixed layer under everything: tone, fibres, specks. One texture, never re-drawn |
| Fill with pencil strokes | **The open question: see the three candidates below** |
| Shading bands | Chosen per face from its direction to the light, in two or three hard steps with a ragged edge. No lights, no shadow maps |
| Outline | From a prepass of object ids, normals and depth (as Drafting does), displaced by seeded noise for the wobble, drawn twice with the second pass offset down-right |
| Line boil | The outline's noise seed steps about 8 times a second, per object, only while one of its channels is moving |
| Contact smudge | A hatched decal on the ground under each thing, made from its footprint |
| Ground line | A world object: one long ruled line, slightly uneven |
| Wash (a change of state) | A second layer of strokes fading in over the same face, putty → hero |
| Chips, captions, title | Corner chips on the screen layer; labels that belong to a thing are world tags that face the camera |

**Three ways to draw the fill.** Each has a known weakness, so phase 0 tests all three on the same scene.

| | How | Good at | Weak at |
|---|---|---|---|
| **A. Printed faces** | v2's own `pfill` canvas code paints each face into a texture | Identical to v2 at the front view; no new drawing code | Blurs on a deep zoom unless re-printed larger; a texture per distinct face |
| **B. Object-space shader** | Stroke textures mapped onto the object, blended between stroke sizes by distance | Stable under any camera move; cheap for crowds | Strokes may stretch on turned faces; has to be tuned to look like v2 |
| **C. Screen-space shader, anchored per object** | Strokes drawn in screen space but pinned to each object's centre | Strokes always look hand-drawn at one size | Strokes slide over a surface while it rotates |

My expectation is A for hero things and cards, B for crowds and small repeated units, but that is a guess until the test.

**The test (phase 0):** one scene with a box, a column row, the box character, a card with code, a chip and the ground line, in the orange theme. Six pictures per candidate: the front view beside v2's own reference pictures, three-quarter, plan, a push-in to 4×, and two frames from a slow orbit to show swimming. Pass means: at the front view you can't tell it from the v2 pictures at full size; nothing swims or flickers in the orbit; a 4× push-in stays sharp; 200 units play smoothly.

**Phase 0 result (2026-12-11).** Built as a test page, `scripts/pencil3d/` (README there); pictures in `renders/pencil3d/` (`sheet.jpg`, `details.jpg`, `orbit-A|B|C.mp4`).

| | A printed faces | B object-space strokes | C screen-space strokes |
|---|---|---|---|
| Front view against v2 | closest: the fill is v2's own code | close; the GLSL copy of v2's fill differs in stroke placement | close, as B |
| Orbit | strokes stay on the faces | strokes stay on the faces | strokes slide over a turning face |
| 4× push-in | sharp only when reprinted at 4×; strokes grow 4× (a magnified drawing) | sharp; strokes keep their pencil size, a finer level fading in | sharp; strokes keep their size; grain looks pixelated |
| 200 units | 4.9 ms a frame, 60 face textures (5 sizes shared) | 4.4 ms, no textures | 4.1 ms, no textures |

Shared by all three and settled by the test: the outline as a pass over an id buffer, wobbled by world-anchored noise that keeps one size on screen; a line between two faces of one thing that fades in as both faces turn to the camera (a hard cut-off made it pop on and off in the orbit); paper, ground line and contact smudges drawn by v2's own code on a screen-fixed layer under the 3D picture; eyes, code and labels printed by v2's code onto decals.

**Picked at Gate A (creator, 2026-12-11): B for every fill**, with A's printing kept for what is drawn, not filled (faces, code, labels). C is out: its strokes swim. Still different from v2 at full size: the line is a little steadier; the home camera's 5° tilt shows a thin lit top strip on boxes.

**Phase 1 result (2026-12-11).** The 3D look `library/looks3d/pencil/` and the system `library/systems3d/pencil/` (its `guide.md` says how they fit) draw on the app's own 3D player, no test page. The look reuses v2's canvas code through a loader (`kit2d` in `look.json`), so paper, ground line, smudges, arrows and loops are v2's own drawing; fills are B's shader; the outline is antialiased (the app draws at the shown size, with no supersampling). The home shot's pitch is 0 as in v2, so the lit top strip is gone. The three lane themes, the tier 1 finishes except `DS.model`, and the type baked in JetBrains Mono and Roboto Condensed are built. The catalogue (`catalogue/`, four pages, drawn in each theme on no board) is in `renders/system/pencil/`: `sheet-every-x|ai|systems.jpg` and `v2-vs-3d.jpg` (v2's drawing above the three lanes). Not yet exercised: anything moving (fades, washes, boil, drawing marks on): phase 2's pilot is the first take that plays. Of the three lanes, cobalt reads the most vivid beside the pencil palette.

**Phase 2 pilot (2026-12-11, at Gate B).** Scene 1 of video 1 is staged on the pencil look and system: board `every-sorting-algorithm-raced`, take `the-race@pencil`, 23.7 s, voiced. Its plans and the review of the built scene are in `docs/sorting/` (`plan.md`, `plans/01-the-race.md`). It is the first take that plays on the system: eight lanes of 32 columns, one comparison a tick, from `scripts/sorting/sim/sorts.js`. It needed three additions:
- solid standing cards, `DS.printFront(…, { solid: true })`: the outline pass skipped prints, so geometry behind a card drew its outline over it;
- `DS.picReady` for prints that draw a board picture;
- `DS.bars`, instanced columns with one copy per lane.

**Gate B passed 2026-12-11**: the creator approved the pilot as built. **The rest of PS-13 is built** (11 Dec) in the
sorting board's own tier (PS-11), each piece shown in a sample take and through the four-reviewer review:
the parts stage (array-ops), mascot, chart (chart-stage), recap (recap-board, scoreboard-row), title (title-card) and
stopwatch; the presets of PS-08 and the templates every-x-item, side-by-side, meet-the-stage, recap-board and
next-video (scripts/sorting/kit.mjs); and `DS.model` in the pencil system (`src/25-model.js`), tested on a Blender
stopwatch (PS-15). Details and samples: docs/sorting/plan.md, "Video 1's set". Phase 4 started 11 Dec: script v2 (docs/sorting/script.md,
12 chapters, reviewed) waits for the creator's read; then the voice and a pilot of chapters 2–3.

**Other renderer facts.** Drawing is deterministic (seeded noise only), so an exported frame is the same every time. **WebGL is the final picture for this look**: there is no Blender pass to match, and Blender is used only to model a complex mesh. Budget: smooth playback at 1600 × 900 in the app, repeated units drawn as instances, a print re-painted only when its content changes (never every frame).

---

## PS-06 · Tokens

One file, `tokens.json`. A part asks for a role or a token and never writes a colour or a line width of its own. Values start from v2's.

| Group | Tokens |
|---|---|
| **Colour roles** | `paper`, `paperCalm` (cream), `line` (graphite), `hero`, `heroLit`, `heroShade`, `rest` (putty), `restShade`, `chip` (near-black), `chipText` (cream), `muted` (captions), `wrong` (rust), `far` (dimmed putty) |
| **Themes** | `ai`, `systems`, `every-x`: each sets `hero`, `heroLit`, `heroShade` only |
| **Line** | weight, wobble, second-pass offset and strength, boil rate |
| **Stroke** | lay-in length and angle, shading stroke angle, band widths (right 16%, bottom 14%), tooth strength, edge darkening |
| **Form** | corner radius by size (`s`, `m`, `l`), bevel, unit sizes (a cell, a column width, a card), toy proportions (how squat a box is) |
| **Lift** | `rest`, `lifted` (a thing picked up), `float`; each with its smudge strength |
| **Space** | the unit grid, gaps in a row, the ground line's height in the home frame, safe margins, corner positions for chips |
| **Type** | the three faces (mono, condensed heavy, mono caps), sizes by role, chip padding and radius |
| **Motion** | appear 0.55 s, act 0.6–1.2 s, focus 0.5 s, hold ≥ 1 s, hop height, squash amount, camera travel minimum 1.2 s, eases |
| **Camera** | named shots (PS-09), lens limits, orbit limits |
| **Meaning** | hero = active or the one to watch; putty = at rest; a wash = a state change; rust = a cost or a wrong turn; a deeper wash or a count of units = a quantity |

**Open point on meaning:** v2 uses rust both as the orange's shade and as "wrong". With a green or blue hero, "wrong" needs its own answer. I propose rust stays "wrong" in every lane, used rarely, so the one-hero-colour rule bends only for a fault.

---

## PS-07 · The catalogue

Everything reusable, in five tiers. The last column says where each is first needed (video numbers from the quarter plan). Items marked ★ are needed by three or more videos and are the core.

### Tier 1: primitives and finishes (in `DS`, used by every component)

| Item | What |
|---|---|
| ★ `DS.block` | a rounded box with pencil faces; the base of nearly everything |
| ★ `DS.slab`, `DS.plate` | a thin box: a card, a tray floor, a layer |
| ★ `DS.cyl`, `DS.pill` | a drum, a token, a button |
| ★ `DS.tube`, `DS.wire` | a pipe, a cable, a link |
| ★ `DS.print` | canvas ink on a face (type, code, a chart, a screen) |
| ★ `DS.ground`, `DS.smudge` | the ruled line and the contact smudge |
| ★ `DS.wash` | the state-change layer on any face |
| ★ `DS.many` | one unit drawn many times as instances |
| ★ `DS.text`, `DS.chip`, `DS.tag`, `DS.caption`, `DS.title` | type, baked as outlines |
| ★ `DS.arrow`, `DS.dash`, `DS.bracket`, `DS.loop` | graphite marks: an arrow, a dashed path, a bracket, the hand-drawn focus loop |
| `DS.puff`, `DS.squiggle` | a small burst at a moment; a scribble |
| `DS.model` | a GLB from Blender, given the pencil finish |

### Tier 2: components (things)

**Data**

| Component | Channels | First needed |
|---|---|---|
| ★ `cell` (a value in a box) | in, wash, lift, value | 1, 4, 9 |
| ★ `column` (a value as a height) | in, wash, lift, height | 1 |
| ★ `token` (a word tile) | in, wash, lift | 3, 9 |
| ★ `packet` (a small thing that travels) | in, along, wash | 2, 6 |
| `pixel-tile`, `image-tile` | in, noise, reveal | 5, 7, 8 |
| `page`, `page-stack` | in, count | 3 |
| `key`, `badge` (an auth token) | in, wash | 2, 10 |

**Structure**

| Component | Channels | First needed |
|---|---|---|
| ★ `row` (a tray of cells or columns, with indexes) | in, slots, order | 1, 4, 9 |
| ★ `node` and `edge` | in, wash, weight | 3, 4 |
| ★ `stack` (layers that separate) | in, explode, count | 4, 6, 10 |
| ★ `grid` (rows × columns of one unit) | in, fill, wash-from | 5, 7 |
| `tree`, `linked-list`, `bucket-table`, `tube-queue` | in, grow, wash | 4 |
| `ring-stack` (privilege rings) | in, explode, wash | 10 |
| `window-frame` (a bracket that slides along a row) | in, at, width | 1, 9 |

**Machines**

| Component | Channels | First needed |
|---|---|---|
| ★ `server` | in, busy, wash | 2, 6 |
| ★ `database` (a drum; opens to show rows) | in, open, wash | 2, 6 |
| ★ `processor` (CPU, GPU, memory: one family) | in, wash, cores | 7, 10 |
| ★ `queue` (a conveyor) | in, run, load | 2, 6 |
| ★ `gate` (a door, a limiter, a shield) | in, open, wash | 2, 10 |
| `cache-shelf`, `load-balancer`, `container`, `pod`, `rack`, `registry` | in, open, wash, count | 2, 6 |
| `network` (layers of nodes, edges with weights) | in, forward, wash | 3 |
| `denoiser` (an hourglass block) | in, run | 5 |

**Devices and screens**

| Component | Channels | First needed |
|---|---|---|
| ★ `phone` | in, wake, screen | all, if the phone opening is taken |
| ★ `screen-card` (a window, a monitor, a pane) | in, content | 2, 6, 8, 10 |
| ★ `code-card` (real code or SQL, one line highlighted) | in, line, type-on | 2, 4, 6, 10 |
| `laptop`, `game-window`, `chat-pane` | in, content | 8, 9, 10 |
| `taxi`, `map-tile`, `pin` | in, along | 2 |

**Reading and measuring**

| Component | Channels | First needed |
|---|---|---|
| ★ `meter` (a counter with a label) | in, value | all |
| ★ `chart` (ruled axes; bars, a curve or dots) | in, draw, value | 1, 3, 7 |
| ★ `pointer` (a marker with a letter: i, j, pivot) | in, at | 1, 4, 9 |
| ★ `stepper` (a strip of steps, one lit) | in, at | 5, 8, 10 |
| `bar-gauge`, `dial`, `slider`, `toggle`, `stopwatch` | in, value | 3, 7, 8 |
| `lens` (a round magnifier that moves by itself) | in, at, zoom | 7, 8 |
| `scoreboard-row` | in, rank, value | 1, 4 |

**Words and marks**

| Component | Channels | First needed |
|---|---|---|
| ★ `chip-label` (corner chip, optional ✦) | in | all |
| ★ `title-card`, `caption` | in, hatch | all |
| ★ `tag`, `flow`, `focus` (the motion graph's built-in label, path and focus loop, drawn in the pencil label style) | in, grey, draw | all |
| ★ `compare-bracket`, `swap-arc` | in, draw | all |
| ★ `logo-plaque` (a real logo on a putty tile) | in | 2, 6, 10 |

**Characters**

| Component | Channels, poses | First needed |
|---|---|---|
| ★ `box-mascot` | in, look-at, blink, squash, hop; poses: stand, look up, puzzled, tired, glad | 1, then all |
| `box-worker` (a small identical unit for crowds) | in, busy, wash | 6, 7 |

### Tier 3: patterns (set pieces made of components, with their own channels)

| Pattern | Made of | First needed |
|---|---|---|
| ★ `lane-race` | lanes, a row each, a finish line, meters, a scoreboard | 1, 4 |
| ★ `array-ops` | a row, pointers, compare-bracket, swap-arc, an aux row | 1, 4 |
| ★ `system-map` | machines on the ground, flows, packets, tags | 2, 6, 10 |
| ★ `pipeline` | stages in a line, a packet passing through, a stepper | 2, 5, 6 |
| ★ `compare-pair` | two identical things side by side, one washed | all |
| ★ `crowd-grid` | a grid of one unit, washed in a wave | 5, 7 |
| ★ `chart-stage` | a chart with the box mascot for scale and a meter | 1, 3, 7 |
| `layer-explode` | a stack opening in order and closing in reverse | 6, 10 |
| `token-stream` | tokens entering a window-frame, attention lines | 3, 9 |
| `train-loop` | a network, a loss chart, a dial turning | 3 |
| `denoise-strip` | image tiles from noise to picture along a stepper | 5 |
| `settings-bench` | one framed picture, a slider or toggle, a lens, an fps meter | 8 |
| `request-trip` | a phone, a packet, a system-map, and the answer coming back | 2 |

### Tier 4: scene templates (a whole take with slots)

A template is a take written as data with named slots: which things, which words they land on, and the camera move. Filling one is editing data, not writing code.

| Template | What happens | Slots |
|---|---|---|
| ★ `opening-claim` | the title's claim on screen and spoken in the first 5 seconds | the claim, the hero thing |
| `opening-phone` | a phone on the ground line; the camera dives into its screen (your idea from 10 Dec) | the app on the screen, where the dive lands |
| ★ `meet-the-stage` | the stage, the input and the meter appear once, for the rest of the video | stage pattern, input |
| ★ `every-x-item` | the same stage; one item's name chip; its mechanism runs; the meter settles | item name, simulation trace |
| ★ `side-by-side` | two runs on the same input | the two traces |
| ★ `zoom-into` | the camera pushes into one part, which opens | the part, what is inside |
| ★ `recap-board` | every item's result on one board | rows |
| ★ `next-video` | the last line and what leads into the next video of the lane | the lead-in thing |

### Tier 5: motion presets and camera shots

In PS-08 and PS-09.

### Count

| Tier | Items | Core (★) |
|---|---|---|
| Primitives and finishes | 24 | 21 |
| Components | 65 | 31 |
| Patterns | 13 | 7 |
| Templates | 8 | 7 |
| **Total** | **110** | **66** |

Video 1 needs about 43 of them, nearly all core (PS-13).

---

## PS-08 · Motion presets

A preset is a named animation on a component's channels, already supported as `moves` on a component. They are what makes two videos move alike.

| Preset | What it does | Length |
|---|---|---|
| `appear` | the outline pencils on, then the fill floods in | 0.55 s |
| `vanish` | the fill lifts, then the line | 0.35 s |
| `act` | the one thing that moves this beat; its line boils | 0.6–1.2 s |
| `focus` | a hand-drawn loop in the hero colour circles it | 0.5 s |
| `hold` | everything still; no boil | ≥ 1 s |
| `wash` | a second layer of strokes: rest → hero, or hero → rest | 0.5 s |
| `hop`, `squash`, `tilt`, `settle` | cut-out moves of a whole part | 0.3–0.6 s |
| `lift-swap` | two things lift, trade places along arcs, and land | 0.8 s |
| `travel` | a packet rides a dashed path | by distance |
| `count-up` | a meter ticks to a value | 0.6 s |
| `wave` | a wash crossing a row or a grid, unit by unit | by count |
| `explode`, `close` | layers apart in order, back in reverse | 1.2 s |
| `blink`, `look-at`, `react` | the mascot's small moves | — |

Every preset lands on a word through the existing word anchors. A simulation's trace (PS-10) picks presets and their order.

---

## PS-09 · Camera

Named shots are tokens. A take asks for a shot by name; the numbers live in one place.

| Shot | View | Used for |
|---|---|---|
| `home` | front, orthographic, subject small on the ground line | the default; where a take starts and ends |
| `close` | front, orthographic, subject fills half the frame | one thing acting |
| `three-quarter` | yaw 30–40°, pitch 20–30°, orthographic | showing depth, a stack, a machine |
| `iso` | yaw 45°, pitch 35°, orthographic | a system map, a town of parts |
| `plan` | straight down | a layout, a board, routes |
| `low` | from just above the ground line, long lens | a hero moment, a tower |
| `dive` | a perspective push into a thing that opens | the phone opening, zoom-into |

Moves between shots: `push`, `pull`, `orbit`, `track` (follow one thing), `rise` (home → iso or plan). Each has a minimum length and an ease from the tokens. Depth of field is off by default; pencil drawings have none.

---

## PS-10 · Simulations

The quarter plan's rule 3 says a simulation carries the middle of every video. The system gives it one shape.

- A simulation is self-contained code with no drawing in it: sorting algorithms, data-structure operations, a tiny network's training, denoising steps.
- It takes an input and writes a **trace**: a list of events such as compare(i, j), swap(i, j), set(i, value), done.
- A pattern has an adapter that turns a trace into clips: compare → `compare-bracket` and `focus`, swap → `lift-swap`, and so on. The meter counts events.
- Pace is set after: all events in N seconds, or the events of one stretch landing on a word.
- The same simulation code can later run live on the interactive website, as the quarter plan asks.

Planned: `sorting` (video 1), `structures` (4), `tiny-net` (3), `denoise` (5), `scheduler` (6), `matrix` (7), `context` (9).

---

## PS-11 · Where it all lives, and how a video uses it

```
library/looks3d/pencil/          the renderer: look.js, look.json, labels.js, examples/
library/systems3d/pencil/
  system.json  tokens.json  rules.json  guide.md
  themes/      ai.json  systems.json  every-x.json
  src/         the DS code: core, finishes, shapes, print, type, marks, states
  components/  <type>/<type>.js + <type>.json      (new: a system owns components)
  patterns/    <type>.json                         (components made of parts)
  templates/   <id>.json                           (takes with slots)
  moves/       <id>.json
  catalogue/   the pages that draw every item
  glyphs/      baked type
library/sims/<id>/               simulations
```

**Three tiers of component, nearest wins:** a take's own one-off → the video's own → the system's. The first two exist today. The system tier is new and is what ends the copying between boards.

**How a thing moves between tiers.** A new thing is built in the video that needs it first. When a second video needs it, it is **promoted** to the system. A video that needs it different **forks** it, and the page shows that fork as drift (PS-12).

**Old videos stay as they were.** A board follows the system's latest version while it is in production. When a video is published its board is frozen: it keeps a snapshot of the system as it was, so re-exporting it next year gives the same picture.

**Rules.** The system has one rulebook. A video's own `look/rules.json` adds to it. Chats, fixers and reviewers read both.

**Checks, automatic on every save.** A part that writes a colour, a line width or its own material is refused. A screen overlay that draws anything other than chips and captions is flagged. The existing composition measures keep running.

**The in-app chat** gets the system's guide and a short index of the catalogue (filtered, to stay inside its read limit), and can place a component, fill a template and propose a promotion.

**The Studio system stays** for the older cream-studio videos. The two systems share the core code that is not about looks (shapes, prints, baked type, seeded random) from one place, so it has one owner.

---

## PS-12 · The app: a Design system page

**Yes, add it.** Today the app has "Looks" (how something is drawn, shown as ten sample scenes) and, inside one board, "Objects" (that board's components). Nothing shows what the channel owns across videos. That is what the new page is for.

| | Looks page (stays) | Design system page (new) | Objects tab in a board (stays) |
|---|---|---|---|
| Question it answers | How could a video be drawn? | What do our videos share, and is it consistent? | What is in this video? |
| Scope | Any art direction, tried and versioned | One system per channel | One board |
| Unit | A look version and its sample scenes | Tokens, components, patterns, templates, presets, shots, rules | A component as this video uses it |

**The page.** A top-level section "Design system", next to "Looks". It reuses the Studio's three panes, so it follows the app's UI rules: the viewport takes the room, nothing shifts, input floats.

- **Left rail:** the catalogue by tier, with search and filters (core only, by lane, by video, drifted, unused).
- **Middle, the viewport:** the picked item live in 3D, on paper, in the chosen theme. Orbit, the named shots as keys, and its channels and params as a rig, as the Studio does today. A theme switch flips the three lane colours in place.
- **Right:** Specs (params, channels, presets, tokens it uses), Used in (which videos and scenes; a click opens that take), Versions, and the chat for this item.

**Views other than a single item** (a switch in the head row, same layout):

| View | Shows |
|---|---|
| **Sheet** | every item of a tier at rest on one page: the system's contact sheet, per theme |
| **Tokens** | colours with their meanings, line, stroke, type, motion and camera values, editable; a change redraws the viewport |
| **Templates** | a template playing with sample content, its slots listed |
| **Rules** | the rulebook, each rule with a picture that keeps it and one that breaks it |
| **Drift** | things a video forked, things two videos built twice, parts that broke a rule |

**Actions:** promote a video's part to the system; fork a system component into a video; new component (opens the chat with the system's guide); freeze a video's snapshot; compare a component before and after a token change.

**What it is not.** It does not replace the Looks page or the Objects tab, and it draws nothing itself: it reads the library and plays items through the same renderer the videos use.

**Order of building it.** The Sheet view and the single-item viewport come first (phase 3), because they are what you review the system on. Tokens editing, Drift and Templates follow as the library fills.

---

## PS-13 · What the first video needs

Video 1, the sorting race, sets the build list for the first pass:

| Tier | Needed |
|---|---|
| Finishes | block, slab, print, ground, smudge, wash, many, text, chip, tag, title, caption, arrow, dash, bracket, loop |
| Components | column, cell, row, pointer, window-frame, meter, scoreboard-row, chart, chip-label, tag, focus, title-card, caption, compare-bracket, swap-arc, box-mascot, stopwatch |
| Patterns | array-ops, lane-race, compare-pair, chart-stage |
| Templates | opening-claim (or opening-phone), meet-the-stage, every-x-item, side-by-side, recap-board, next-video |
| Presets | appear, vanish, act, focus, hold, wash, lift-swap, count-up, wave, hop, squash, blink, look-at |
| Simulation | sorting, with traces for each algorithm on the same input |

Video 4 (data structures) reuses nearly all of it, which is why those two share lane C.

---

## PS-14 · Phases and gates

| Phase | Work | Ends with | Days |
|---|---|---|---|
| **0. Renderer test** (done 11 Dec; Gate A: B picked) | The three fill candidates on one test scene (PS-05) | **Gate A:** you pick from the pictures. If none passes, fall back to printed faces with the camera limited to front, close and plan, and say so | 2 |
| **1. Look and core** (done 11 Dec) | The `pencil` 3D look; tokens and the three themes; the tier 1 finishes; type baked; the sheet of finishes per theme | A sheet you can compare with v2's pictures | 3 |
| **2. Video 1's set, by pilot** (pilot approved 11 Dec, Gate B) | Scene 1 of the sorting video staged for real, building only what it needs; then the specialist review; then the rest of PS-13 | **Gate B:** you approve the pilot scene before the rest is staged | 4 |
| **3. System tier and page** | Components in the library with the three-tier lookup; the Design system page with Sheet and the single-item viewport; the save checks | The page shows everything video 1 uses | 3 |
| **4. Video 1** | Script, voice, the remaining scenes from templates, review, export | The first video in the system | 5–6 |
| **5. Grow per video** | Each next video adds its components by pilot; anything used twice is promoted; Tokens, Templates, Rules and Drift views; the freeze on publish | The catalogue fills in the order of the slate | ongoing |

Phase 3 can run beside phase 4 if the dates are tight, because video 1 can be made with its parts still in its own board and promoted after.

### The dates

The quarter plan gives 11–18 December to the look and puts video 1 on Wednesday 23 December. Phases 0–2 alone are about 9 working days, and the sorting script is not written. **23 December is not realistic for a first video in a new 3D system.** I recommend moving the whole slate one week (video 1 on Wednesday 30 December, the gates a week later). The plan's own rule says a slipping video moves the slate and nothing is rushed. The quarter plan is not changed until you say so.

---

## PS-15 · Risks

| Risk | What happens | Answer |
|---|---|---|
| The pencil finish swims or flickers in 3D | The look stops reading as drawn | Phase 0 tests it first; the fallback keeps the camera on the views where printed faces are exact |
| 3D makes simple scenes slower to stage than canvas | Fewer videos | Templates and patterns carry most scenes; a scene only places things and names words |
| Too much system before any video | A catalogue nobody watched | Only video 1's set is built before video 1; the rest follows the slate |
| Sharp text on turned faces | Blurry or stretched type | Type is baked outlines, printed at the size the shot needs; chips face the camera |
| Many prints or many units slow the player | Stutter in the app | Instances for repeated units, prints re-painted only on change, measured in phase 0 with 200 units |
| The green and blue lanes look weaker than the orange | Two lanes feel off-brand | The theme sheet in phase 1 shows all three side by side before any video in them |
| Complex shapes (a taxi, a map) don't suit rounded boxes | They look foreign | Model them in Blender as chunky toys and give them the pencil finish; one test model in phase 2 |

---

## PS-16 · What this plan changes in earlier decisions

- **"Canvas stays the drawing language" (22 Oct) still holds,** inside faces. Placement, form and camera move to 3D.
- **"The look is written while staging, never as its own step" (19 Nov) is set aside here on purpose,** as it was for Ledger: you asked for the design language to be planned ahead. Its point is kept by building through pilot scenes.
- **The quarter plan's "one shared kit by 18 Dec"** becomes phases 0–2 of this plan.
- **Ceramic drafting (the pick from early December) and `docs/channel-look.md`** are superseded by Pencil drawing v2; that file is not updated yet.

---

## PS-17 · Decisions needed from you

| # | Decision | My recommendation |
|---|---|---|
| 1 | ~~Go ahead with phase 0, the renderer test?~~ | Done 11 Dec; B picked at Gate A |
| 2 | Move the slate one week (video 1 on 30 Dec)? | Yes |
| 3 | The system's name: "Pencil"? | Yes; the look's id has a typo ("penil") that the new one need not carry |
| 4 | The box character: orange in every lane, or the lane's colour? | Open from the quarter plan. I lean to the lane's colour, so a frame never has two bright colours |
| 5 | Does every video open on the phone and dive in? | Open from the quarter plan. Try it as the `opening-phone` template in video 1's pilot and judge it there |
| 6 | "Wrong" is rust in every lane? | Yes, used rarely |
| 7 | Add the Design system page as a top-level section? | Yes, in phase 3 |
| 8 | Freeze a video's copy of the system when it is published? | Yes |
