# Modular homes: built in a factory, trucked out, set by crane

The creator's direction (2026-11-28): a new showcase in place of the carrier. A fictional company, **Fieldhouse Homes**,
builds houses as finished modules in a factory, trucks them out as wide loads, and a crane sets each house in a day.
The viewer explores the business stage by stage, going deeper where they like. A new style after the creator's
references (`refs/`), and so a new board. The Varden board stays as it is.

Board `fieldhouse-homes`, look `library/looks3d/drafting`.

Revised the same day on the creator's four concept sheets and the review that came with them (what changed is listed
at the end).

## The style

### The targets

Two of the four concept sheets are the target; everything is judged beside them.

| Sheet | Role |
|---|---|
| `sheet-a-iso-grid` (four panels: Design, Build, Move & Set, Live) | **Target** for each stage's overview: one axonometric view, clean cream paper, open-top modules, the factory as ghost walls, the site as a pad cut out of the contours |
| `sheet-b-one-drawing` (crane, exploded house, truck, with the top bar) | **Target** for the close-ups, both kinds of Explode, the labels, and the top bar inside the sheet's title block |
| `sheet-c-sepia-elevations`, `sheet-d-mist-elevations` | Not followed: flat side elevations in two panels, and grounds that are too aged (sepia) or too cold (mist). Kept for the annotation detail and the lit windows of their Live panel |

The first eight references, and what each still gives:

| Reference | What it gives |
|---|---|
| `1-neighbourhood` | Stacked modules in birch, sand and sage, matte canopy trees, white figures, dashed paths. The Live stage |
| `2-photo-hillside` | A real house on a timber deck. The drawer photos, after a print grade (below) |
| `3-cutaway-drafting` | Construction lines, dimension ticks, a faint grid behind the model |
| `4-exploded-roof` | The roof lifted on dotted lines, contours on the ground, ink-outline trees |
| `5-exploded-labels` | One cabin pulled apart, terracotta labels on leader lines |
| `6-module-lineup` | Not followed (a glossy glass render). The lineup follows `sheet-a` panel 01 |
| `7-cabin-annotated`, `8-cabin-fog` | Warm light inside a finished cabin. The loading screen; the evening state of Live |

### The look in rules

- **Paper.** Clean cream drafting paper (#EFECE6 to #F2EFE9), a faint grid, construction lines. Not sepia, not mist,
  no navy.
- **One camera.** Orthographic axonometric in every stage, as in `sheet-a` and `sheet-b`. No elevations, no perspective.
- **Ink.** A thin dark line on every edge; dotted lines for what is lifted or pulled apart; dashed lines with
  arrowheads for movement.
- **Materials, muted and matte:** birch ply, sand, sage green, concrete grey, charcoal ribbed cladding, glass.
  Soft, short shadows.
- **One accent: terracotta** (about #A5503A) for labels, leader lines, dimension lines and the active control.
  No amber in the interface or on pins.
- **Warm light inside the houses stays.** Lit windows (about #F3B562) are light in the world, not an accent: they
  are what makes a finished house look lived in. Used in Live's evening and on the loading screen.
- **The sheet.** Every view sits on a drawn sheet: a ruled outer border, registration ticks at the corners and
  midpoints, 45° slashes on dimension lines, elevation marks, a small handwritten margin note. The top bar is the
  sheet's title block (`sheet-b`): the five stages in one ruled strip, the active one under a soft terracotta
  box, "FIELDHOUSE HOMES" in small caps under it. No floating pills.
- **Ground.** Contour lines run across the paper. A site or a house stands on a crisp pad cut out of them
  (stippled gravel, excavated earth), as in `sheet-a` panel 03.
- **Trees are drawn, not found.** Round the edges, paper-white trees in ink outline (`4-exploded-roof`, `sheet-b`);
  inside the neighbourhood, simple matte canopy clusters (`1-neighbourhood`). Built by code as low-poly forms or
  flat cut-outs facing the fixed camera. No downloaded leaf-card trees: they break the line and weigh megabytes.
- **Scale figures** in white with an ink outline.
- **Annotations are part of the picture:** ticks, captions and leaders drawn by the page over the 3D. Labels in
  small caps, letterspaced, terracotta; Inter stays.
- **Photos** carry an architectural print grade: softened highlights, blues and greens pulled back, warm paper
  blacks, so a photo never punches a hole in the cream interface. Generated, no text.
- **Calm first.** The picture keeps its white space. At most one family of overlay at a time: lens chips hide
  while Explode labels are open; the drawer stays shut until a step or a dot is active; the scrubber shows only
  in the stages that have time (Build, Set).

### The screen: a 13–14 inch laptop first

The creator (2026-11-28): the interactive boards so far are too small to fit their content. This one is designed for
a 13–14 inch laptop, not for the 960 × 600 card.

- **Design size: 1440 × 810** (a 13–14 inch laptop's browser window, toolbar taken off). Every view is composed and
  reviewed at this size first.
- **The sheet fills the window** (`fill`, as Varden): no fixed card, no letterbox. The 3D picture takes the room the
  window gives; the orthographic camera keeps the subject the same share of the sheet.
- **Type and controls keep their real size** (13–14 px body, 11 px small caps, 36 px targets): a bigger window gives
  more picture and more room, not bigger text. Nothing is scaled up from 960.
- **What the room buys:** the drawer open beside the picture without covering the subject (360 px), labels with
  full sentences, the two-track timeline at full width, the configurator's figures always in view.
- **Floor: 1280 × 720** (a 13 inch Windows laptop at 150 %). Everything still fits there with the drawer open;
  checked per view. Bigger screens get wider margins on the sheet, not a stretched layout.
- **Below that** (tablet, phone): the narrow layout, checked in the finish phase. It follows; it does not set the design.
- **In the studio** the lesson viewport shows this board at the design size, scaled to fit, with an actual-size
  switch at 1440.

## Structure: five stages, two depths each

The top bar is the chain and the main axis. Each stage opens on its **overview**; a + goes one step down to a
**close-up**; the breadcrumb or Esc returns to that stage's overview. There is no level above the stages: the region
map is Move's overview, not a home screen.

| Stage | Overview | Close-ups (through a +) |
|---|---|---|
| Design | The module lineup and your home | One module opened (shared with Build) |
| Build | The factory line, walls as ghosts | A station; one module pulled apart |
| Move | The region map with the route | The yard; one rig |
| Set | The site on crane day | The joint between two modules |
| Live | The neighbourhood | One house, pulled into its modules |

Controls, the same everywhere: + goes deeper, a dot explains in place, lens chips recolour, the bottom scrubber is
time, "How it works" steps in the drawer, drag to look (quarter turns).

**Explode, in two kinds** (both on `sheet-b`), never mixed in one view:

- **House Explode** (overviews of Design, Set, Live): whole modules separate and the roof lifts straight up on
  dotted lines. At most six pieces and their names.
- **Assembly Explode** (the module close-up): one module's wall pulls outward in layers (cladding, insulation,
  utilities) while its roof and floor move up and down. Labels on leaders at the right, as drawn.

## The stages

`Design · Build · Move · Set · Live` + Price a Home · Guided Tour

### Design: the lineup and the configurator (the opening)

- **Shows:** five module types in a row, open-topped and furnished (`sheet-a` panel 01): living, bedroom, kitchen,
  bath core, porch. A ghost outline where the next one could go.
- **You can:**
  - Start from four presets with proven footprints: cabin, family house, hillside house, studio.
  - Change it within a grid of slots: 2 or 3 bays wide, up to two storeys. Swap what is in a bay, add or remove a
    bay or the upper storey, add a porch or a loft, pick the roof (flat, gable, mono-pitch) and the cladding
    (birch, sage, concrete, charcoal). Stacking adds the stair by itself; a roof only goes where it spans a
    rectangle. Nothing can be built that the line, the trailer or the crane could not handle.
  - Turn on **the road box:** the dotted road-legal envelope round each module (width, height on the trailer).
    Stretch a room past it and the edge turns terracotta. This is why a house is cut into these boxes.
  - Read the live figures: floor area, modules, factory days, trucks, price from.
- The home you make is the one the other four stages build, move, set and show.

### Build: the factory

- **Shows:** the line with the hall drawn as ghost walls (`sheet-a` panel 02): floor frame → walls and services
  → interior and cladding → wrapped, a gantry over the line, white figures at work, the stations named along the
  floor on a terracotta arrow.
- **Always moving:** modules step down the line; the gantry carries a wall panel; carts bring timber.
- **You can:**
  - Step through "How it works": each step moves to its station and plays it.
  - Scrub the weeks. **Two tracks run side by side:** while the factory builds the modules, the site crew pours
    the foundation pads in the same weeks. Under them, the site-built house does the same work one job after
    another and stops on its weather days. Ten weeks against seven months, and the reason is on screen.
  - Open a station (close-up): the wall-framing table, the roof jig, the bath core fitted in one piece.
  - Open one module (close-up): Assembly Explode. Hover a layer for one fact (thickness, material, what it
    does). Lenses: structure, insulation (warm to cold), services (water, power, air).

### Move: wide loads on the map

- **Shows:** the region as a paper drawing: contours, pale relief, water flat grey-blue with a hatch, state lines
  in pencil; the factory, your site, the roads with low bridges, weight limits and tight turns marked.
- **Always moving:** convoys leaving the factory at dawn: a wrapped module on a low trailer, an escort car ahead
  and behind.
- **You can:**
  - Pick a site; the planner draws the legal route. Drag it onto a shorter road and the low bridge flags
    terracotta: "13′ 6″ clearance, load 14′ 4″".
  - Read the convoy: trucks, escorts, daylight travel windows, hours on the road.
  - Go to the yard (close-up): wrapped modules loaded in set order, last module first.
  - Open one rig (close-up): how a module is carried, tied down and wrapped.

### Set: crane day

- **Shows:** the site as a pad cut from the contours (`sheet-a` panel 03): foundation pads, the crane, the truck
  arriving along a dashed path.
- **You can:**
  - Scrub the day, 08:00 first module to 15:00 roof lifted: each module raised, swung, lowered, bolted. **The
    sun's shadow swings across the sheet as you scrub,** and the time labels stand where the sheet has them.
  - Step through "How it works": pads → first module → stack → seal the joints → connect services.
  - Hover the crane: load, radius, wind limit. Push the wind past the limit and the lift waits.
  - Open the joint between two modules (close-up): how they bolt and seal.

### Live: the neighbourhood

- **Shows:** a small neighbourhood of finished variants (`sheet-a` panel 04): canopy trees, dashed paths, white
  figures, your home among them, cut open and furnished.
- **You can:**
  - Switch **Day / Evening:** in the evening the paper dims a little and the windows light.
  - Click any house: its modules, floor area, weeks from order to keys. House Explode shows what it is made of.
  - Lens: energy use, or days from order to keys.
  - Price a Home: the form, filled with your configuration and site.

## Guided tour (about 90 s)

A home configured → the line building it while the pads are poured → one module pulled apart → the convoy round a
low bridge → crane day in 30 seconds, the shadow swinging → evening in the neighbourhood → price it. One line per
stop; pausable.

## How it is built

- **New board, new look, on what exists.** The look `drafting` starts from `porcelain-iso` (the orthographic rig at
  yaw 45 / pitch 35.26, cream paper with a ruled grid, ink edge lines, soft key and contact shadows) and takes the
  leader labels and layer explode of `exploded-board` / `graph-paper-board`. Added: dotted and dashed lines,
  45° dimension ticks, contour ground with cut pads, the sheet border, the drawn trees, lit windows.
- **From the player:** steps, flights, knobs, moves, counters, pins, callouts, drawer, tour, form, deep links,
  loading, the window-filling card and phone layout, export. From Varden: the terrain bake (re-shaded as paper)
  and the tractor (repainted white with ink lines).
- **A home is data.** Slots, roof and cladding in JSON; the part builds the house from a kit of panels (floor,
  frame, wall layers, windows, roof, stair, core, simple furniture). The configurator, the line, the trailer, the
  crane and the neighbourhood all draw the same house, and both Explodes work on any of them. The slot grid keeps
  the cases countable: every preset and every allowed change is checked on the trailer and under the crane.
- **Blender, by script:** the kit, the gantry and stations, the low trailer and escort car, the crane. Mostly
  boxes and frames. Nothing downloaded is needed for phase 1.
- **New in the player:** the two Explodes; the slot configurator with the road box; the route planner; the
  two-track timeline; the sun on the Set scrubber; the title-block top bar and the sheet frame; breadcrumb and Esc
  one step up.
- **Units:** US customary throughout (feet and inches, sq ft), since the factory is in Pennsylvania.

## Phases

Each ends with a pilot for the creator's review. Nothing is bulk-built.

1. **Look pilot:** one house on the sheet in the new look: the pad on contours, drawn trees, a figure, the
   title-block bar, House Explode and Assembly Explode with labels. Shown beside `sheet-b`. Gate: the creator's
   yes on the look.
2. **Design:** the kit, the lineup, the slot configurator, the road box.
3. **Build:** the line, the two-track timeline, the stations, the module close-up.
4. **Move:** the paper map, the route planner, the yard and the rig.
5. **Set and Live:** crane day with the sun, the neighbourhood with its evening.
6. **Finish:** the tour, the phone, loading, the export, reviewer agents on every view.

## Decisions (recommendation first)

Taken as settled by the concept sheets: the name Fieldhouse Homes; white scale figures; clean cream paper; one
axonometric view; your configured home running through all five stages (within the slot grid).

1. **Camera:** fixed axonometric with quarter turns (true to the sheets; lets trees be flat) / free turning.
2. **Where and units:** the East Coast terrain already baked, factory in central Pennsylvania, feet and inches /
   an invented region in metres (cleaner dimension ticks, a new terrain to bake).
3. **Varden Freight:** kept as a second showcase, its v3 not built / also rebuilt later.

## What the review changed (2026-11-28)

- Targets named: `sheet-a` and `sheet-b`; the elevation sheets and `6-module-lineup` not followed.
- Structure: five stages with two depths each, in place of four levels with the region on top.
- Explode split into House and Assembly.
- Configurator: a slot grid on four presets, in place of free stacking.
- Look built from `porcelain-iso` and the explode looks, not from nothing.
- Trees drawn in code; found models dropped.
- Warm window light kept; amber banned only from the interface.
- Sheet framing and the title-block bar added; photos graded.
- New mechanics: the road box (Design), two tracks (Build), the sun and Day / Evening (Set, Live).
- Calm rule for overlays; US units.
- Later the same day, from the creator: a 13–14 inch laptop (1440 × 810, floor 1280 × 720) is the design size.

## As built (2026-11-28)

The whole board, built in one go at the creator's word ("lets build now full storyboard") with two changes to the
interface: no play bar ("useless for an interactive demo where clients explore themselves") and no website-like top bar
("transform it as parts of the interactive demo").

- **One sheet, one world.** The stages are drawings on a single drafting sheet, laid out as `refs/sheet-a`: a top row
  01 Design · 02 Build · 03 Move, a bottom row 04 Set · 05 Live, the sheet's title in the sixth panel. The opening view
  is the whole sheet; a stage is a flight into its drawing (the player's orthographic flights zoom out, cross, zoom in).
  Two close-ups: a wall pulled apart (02) and Detail A, the module joint (04).
- **Navigation on the drawing.** The top bar is the sheet's title block, bottom right: the wordmark, "How a home is
  made", the sheet index 00–05, Price a home, Guided tour. On the whole sheet each drawing's heading is a station that
  opens it; on a stage the next one waits at its drawing's edge ("02 Build →"). "The whole sheet" goes back.
- **Controls on the drawing.** Knobs are handles drawn as dimension lines between two of a part's points
  (`Step.handles`): Explode beside the home, the week along the chart, the crane day along the site, the wind up the
  crane's mast, the layers and the joint in the close-ups. Chips (home, cladding, roof, road limits; site, route;
  day/evening) sit in a schedule at the bottom left, under the home's figures.
- **What each stage does.** Design: five module types, the client's home from four presets × four claddings × two roofs,
  dropping into place, its explode, its road envelopes, its figures and price. Build: the line's five stations moved by
  the week, a gantry, the two-track chart (ten weeks against thirty). Move: a paper map baked from NOAA/Census/Natural
  Earth data (board/map.py), four sites, the legal route and the shortcut flagged where a wide load cannot pass, the
  convoy. Set: crane day by the hour, every lift, the truck's own physics, the sun with the hour, lifts held over the
  wind limit. Live: the neighbourhood, the client's home among six others, day or evening.
- **How it is made.** `showcases/homes/board/make-board.ts` writes the board; each part's file is the layout, the shared
  kit (`kit.js`: textures, walls, modules, the four homes, the furniture from the Blender kit, lettering, merging) and
  the stage's own code. Models: `showcases/homes/blender/kit.py` (Poly Haven furniture, a truck and a crane in parts).

## The interactive blueprint (2026-11-29)

The creator's spec of 2026-11-29 ("Global State Architecture & Continuity", a stage-by-stage blueprint, polish, an
eight-stop tour), built on the board as it stood. `showcases/homes/board/lesson-v2.ts` writes lesson.json and the take's
camera clips; the parts' own code is edited on the board (copied back here with `sync-kit.ts --save`); the shared kit
(`kit.js`) goes into every part with `sync-kit.ts`. `make-board.ts` is superseded and must not be rerun.

- **One state, every drawing.** Knobs: `preset` (Cabin 2 · Standard 3 · Family 4 · Compound 5 modules; every home has a
  bath core), `clad`, `roof`, `site` (Open lot · Wooded / narrow · Steep / sloped · Low bridge), `xray` (Finished ·
  Framing · MEP & insulation), `bay` (the station looked at), `hour` (08:00 → 16:00), `dusk`, `bp` (the blueprint).
  They drive Design (`studio`), Build (`factory`), Move (`access`), Set (`site`) and Live (`village`).
- **01 Design.** Each module is a hotspot (on the part of it the camera sees; its name on hover): hover outlines it in
  terracotta with its two dimensions, a click opens its spec card. A cladding or roof change washes in over 250 ms.
- **02 Build.** Five stations on the floor open five steps (`build-1…5`): the camera flies to the bay, the line holds and
  the bay is lit, an inspector drawer gives the headline, the QC stamp and the time against building on site. The X-ray
  crossfades every module between finished, its timber frame, and the frame with its services and insulation. The line's
  modules are the client's own, its cladding at station 04; the floor says the module count and loads. The wall section
  follows the X-ray (apart at MEP, with each layer's R-value).
- **03 Move.** The route map is gone (part `map` removed; `map.py` and its baked map stay for the record). Part `access`
  is a site access simulator, four scenes looping on the clock: the highway to the pad; an S-curve lane between pines
  with the clearance envelope dashed round the load; a mound with a 12 % climb, the module crossing from the low-bed to
  a tracked crawler; a truss bridge with a clearance gauge, the load's height carried across to it ("CLEARANCE OK"). The
  load is the client's module (one a loop, in set order), its gable riding hinged flat. Hotspots on the truck and the
  load; the drawer on the right per site, its delivery fee in the estimate.
- **04 Set.** A 120-ton all-terrain mobile crane (Blender: `mc_*` pieces in kit.glb, `mc.json`) on steel mats with its
  outriggers out; the hour slews, luffs and telescopes the boom (between lifts the hook swings round the axis). Picks
  from 08:30 every 45 min, 18 min each; tie plates along the marriage walls from 11:45, the gable raised on its hinges or
  the flat roof's seams welded from 12:45, the umbilical's trench and lit manifold from 15:30. Helical piers with saddles
  replace the plinths. Milestones on the day line (`Handle.marks`): pressed, the day jumps there; the last passed is told
  over the line. Three hotspots with small drawings (pier, gasket loop, umbilical). No wind. A wooded site rings the pad
  with pines; a steep one brings its modules on the crawler. A module seating cues a thud (`globalThis.__lessonSound`).
- **05 Live.** Evening: the look's dusk paper is a slate-blue wash; long window pools, path bollards, soffit glows, the
  neighbours and lawns dimmed, the caption in light words (`drafting.night`). Hotspots on your home (solar array, glazing,
  deck); each neighbour a configuration card with "Load this config"; cloud shadows by day.
- **Player (src/lesson).** `Pin.look 'info'` (a mark that pulses until opened, then a checked pin; cards with art, rows,
  stamp, actions that set knobs; `hl` held while hovered or open; `quiet` names); `Step.inspector`; `Handle.marks`;
  `{{knob}}` / `{{knob|a;b;c}}` words; `quote.estimate`; `Lesson.flight` [.6, .8] s; `drafting.stamp` (the blueprint, in
  the look's ink pass: Prussian blue, white lines) and `drafting.sound`; sounds `toggle` (chips), `tick` (a scrubbed
  hour), `thud`; a tour stop may `play` a move (the crane morning and afternoon).
- **Reviewed:** an art-director and a spec-compliance reviewer on frame sheets of every step and state; their must-fixes
  applied (estimate range never below its lines, the array mounted in the roof, a live clearance callout, a corridor and a
  whole-rig envelope in the woods, services drawn on the faces the camera sees in the X-ray, Signature mix without plain
  concrete, dimmer neighbours and light dimension words at evening, staging lettered per site in Set, cards opening on free
  paper, the caption's corner kept clear of scenery, an inked gasket section).
- **Visual QA pass (2026-11-29, the creator: "review all visuals and fix all inconsistencies"):** every step and
  state, every card and hover, the Move loops frame by frame and the flights were captured (Playwright on
  lesson-check.html) and reviewed, then an art-director and a consistency reviewer checked the final frames. Fixed:
  module hotspots kept ≥ 50 px apart; STACK only on two-storey homes; the kit row dims the types a home does not use
  ("Bedroom ×2" for the Compound); hover dimensions on the ground in front of the house (width only at the front-left
  corner); cards open past their mark's name, clear of the title block and the milestone caption (Design's above their
  mark); Move's loops fade out and in at their seam, the escort pulls off where the road ends, the steep site's
  emptied truck drives away before the transporter crosses, the wooded loop is 15 s; the bridge's clearance callout
  on clear paper; Set's picks from 08:15 (core modules down by 09:18), the departing truck fades before the title
  block, the staging said in the 08:00 milestone, heavier roof seams, the roof's milestone by roof; prices one table
  (Design's figure = the estimate's layout + roof and cladding); floor areas at the 13′-6″ shipping width (796 / 1,061 /
  1,539 / 1,857 sq ft); one name each for the flatbed and the tracked transporter; American spelling; the Lindqvist
  house in the Signature mix; neighbours "Set in one day" with their crane picks; the price form fits whole; the
  drafting font loaded before the parts letter.
- **Not done:** the narrow (phone) layout of the new drawers and cards; the export and the lesson video were not rerun;
  the scene's lettering can draw before its web font lands (a fallback face), as before.

## The opening and the reference's fidelity (2026-11-29)

The creator's reference `refs/hero-opening.webp`: the piece opens on a close view of the finished home, the title large
in a serif at the left, two buttons; "bring the rest of the visuals to quality and fidelity like on ref".

- **The opening step `hero`** (first step, so a fresh visit opens on it; `home` stays the whole sheet): `Step.opening`
  (kicker, title, body, a primary button that opens `overview`, a second that starts the tour), drawn by atlas.ts as
  `.opening` over an `.opening-wash` (the picture's left washed back to paper, register crosses). The headline is
  Source Serif 4 (bundled as "Lesson Serif"); the sheet's own printed title uses it too. `Step.flight: 1.5` gives the
  pull back to the sheet its own length.
- **Planting from Blender** (`kit.py`): three broadleaf trees (core clumps under ~150 faceted leaf clusters in three
  tones), three shrubs, two conifers, a saloon car. `treesAt` now plants these everywhere (round and bare → broadleaf,
  pine → conifer); `plantAt` + `sway` in kit.js; trees hide in the close-ups (lod). kit.glb is 4 MB.
- **Materials** (kit.js): timber cladding as vertical boards with joints, charcoal seam and deeper sage cladding, dark
  flat roofs, standing-seam gables (charcoal, or sage over sage homes); the Signature mix is timber and charcoal with a
  sage accent. The look's shadow catcher now lies over the ground's prints (shadows fall on lawns and gravel), shadow .27.
- **Live**: a stippled gravel road round the client's lot with four spurs (the lanes follow it), greener lawns, planting
  beds and stepping stones by the home, three cars, walkers on the east and north road only; hero and Live lit at 12:30.
- **House detail (2026-11-30):** wall kind `bays` on the homes' long fronts (a sliding glazed door, a window and a second
  door between inset panels: charcoal in a timber wall, timber in a charcoal or sage one) in place of a wall of glass;
  6 cm charcoal frames, a charcoal floor fascia and corner trims; the deck 720 × 290 cm; `homeOf(spec, { lived: true })`
  furnishes the deck and the terrace from the kit (Live's client home); its glazing tinted darker by day; the solar
  array two flush rows of large dark panels beside the skylight.
- **Planting and cars (2026-11-30):** kit.py `blades()` (two ornamental grasses, two spiky plants), two groundcovers
  (`shrub(squash=)`), `car()` rebuilt as a body lofted through stations with let-in glass (`car` a saloon, `car_b` an
  estate in a second paint); `--plants out.png` previews them. Live's `lotOf(spec, S)` plants the client's lot for the
  home on it: a mulch bed (an extruded outline hugging the front right of the deck and the right end), mixed species
  spaced so the mulch shows, tufts by the left end, filled stepping stones from the deck's steps, stools and a low table;
  a few plants by each neighbour's front; four cars. Lawn and road prints no longer use the slope polygon offset (seen
  at 30° it drew them over anything under ~11 cm: the bed showed green, stones as outlines).
## The creator's comments of 2026-12-01

- **Models** (kit.py): the cars' bodies faced inward, so their near side was culled and the far wheels showed through
  (the shell is reversed when its signed volume comes out negative). Ten people in place of the white pins (`person()`:
  a body grown from a pose with a voxel remesh, in clothes of its own): five crew in hard hats and vests, five others.
  `peopleAt(g, [[piece, x, z, turn, y]])`; nobody walks. The pilot car's wheels are a piece of their own.
- **02 Build rewritten** (parts/factory). A module is five stations of five pieces (`piecesOf`); on the line each module
  travels to its next station as it stands and that station's pieces go on (15 s a cycle, the gantry carrying the walls),
  so nothing changes in place. A station's view puts the client's longest module in the bay: its pieces come apart and go
  together on the assembly line (knob `asm`, idle move `assemble`), each with a balloon; the same module travels with the
  camera. The cards are rewritten in plain words. The X-ray is gone; the sample wall has a Closed/Open handle. The hall is
  hairline only (its filled wall threw the shadow).
- **01 Design.** Explode is Whole or Apart. Every + flies to its module (`design-living … design-bedroom2`): the rest of
  the home fades, the module comes to the middle, its roof lifts, its dimensions and marks are drawn. Tabs in its card
  switch between the 3D model and its CAD drawing (`cadOf`: plan, two elevations, a section, a schedule of openings, notes,
  a title strip; drawn from the module's own size, walls, cladding, roof and furniture; pan and zoom).
- **03 Move.** Every road runs on past where the truck stops; the escort stays on it and steers as a car does. Words are
  lettered along their road, off its edge (`roadWords`).
- **Units** in the sound switch's place: knob `units`, words `{{units|13′-6″;4.11 m}}` (one may sit inside another list),
  counters' `unitBy`, the parts' lettering by their `units` channel. The sheet makes no sound any more.
- **The whole sheet.** No box behind any station's heading.
- **Player additions:** `Step.balloons`, `Step.sheet` with `userData.drawings` (a part's drawing over the picture),
  `Inspector.tabs`, `switcher.items[].when`, `Handle.marks[].tag`, `Counter.unitBy`, `drafting.units`, a hotspot with
  `go`, and a handle that a play moved is taken up from where it stands.

- **Still short of the reference:** the far houses as line drawings, richer neighbour houses, Move's roads and bridge,
  Build's floor.

## Navigation, revised (2026-12-02)

A friend testing the demo could not tell which control moved them on: the title block's numbered chapters at the bottom
right, or the lone "04 Set →" mark floating on the drawing. (The info cards had their own prev and next as well.) The
screen now gives each corner one job:

- **Top left: all navigation, in one route bar.** It holds Back (←), the chapter tabs (01 Design … 05 Live, then Whole
  sheet), and a filled "Next · <where it goes>". Under them sit the chapter's parts: Design's modules, Build's stations
  and wall, and Set's crane day and joint. The route is the chapters opened out by those parts, so a home without a
  kitchen skips it. ← and → do the same as Back and Next.
- **Top right: information only.** The station and module cards lost their prev and next.
- **Bottom left: the step's own controls** (choices, handles).
- **Bottom right: modes only.** The title block keeps Price a home, Guided tour, the CAD stamp and Imperial / Metric.
  Its chapter row is gone, and so is the arrow on pricing, since it opens a form and goes nowhere.
- **On the drawing:** things open what they show (+ on a module, a bay, the sheet's headings). The "next chapter"
  marks are gone.

**The whole sheet comes last (the creator, 2026-12-02).** The cover's "See how it's made" opens 01 Design, and a viewer
clicks through the stages first. After Live, the whole sheet is the place to explore freely. Its Next reads "Start
again · 01 Design". The tour follows the same order and ends on the sheet with the estimate. `home` stays the sheet, so
Escape still goes there.

