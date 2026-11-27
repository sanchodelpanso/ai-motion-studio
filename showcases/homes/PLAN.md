# Modular homes: built in a factory, trucked out, set by crane

The creator's direction (2026-11-28): a new showcase in place of the carrier. A fictional company builds houses as
finished modules in a factory, trucks them out as wide loads, and a crane sets each house in a day. The viewer explores
the business by going deeper, as planned for Varden v3 (`../logistics/PLAN-v3.md`: four levels, one set of controls).
A new style after the creator's eight references (`refs/`), and so a new board. The Varden board stays as it is.

Working name: **Fieldhouse** (decision 1). Board `fieldhouse-homes`, look `library/looks3d/drafting`.

## The style (from the references)

What the eight pictures share, and what the look takes from each:

| Reference | What it gives |
|---|---|
| `1-neighbourhood` | Houses as stacked modules in three tones (birch, sand, sage) with thin dark outlines, soft shadows, loose trees, white scale figures, dashed paths with arrowheads. The Neighbourhood level, and the configurator's variants |
| `2-photo-hillside` | A real house: concrete-grey modules on a timber deck. The photos in the drawer (generated, in this light) |
| `3-cutaway-drafting` | A cutaway on drafting paper: construction lines, dimension ticks, faint grid behind the model. The background of every level |
| `4-exploded-roof` | The roof lifted off on dotted lines, rooms open below, contour lines on the ground. The explode control, and contours as the ground |
| `5-exploded-labels` | One cabin pulled apart, each part labelled in terracotta on a leader line. The close-up level and its callouts |
| `6-module-lineup` | Module types in a row with fine leader lines. The catalogue |
| `7-cabin-annotated`, `8-cabin-fog` | A finished cabin, warm light inside, annotations round it, fog. The hero frame and the loading screen |

The look in rules:

- **Paper, not sea.** A warm off-white ground (about #EFECE6) with a faint drafting grid and construction lines. No navy.
- **Axonometric.** An orthographic camera at the references' angle. No perspective.
- **Ink outlines.** A thin dark line on every edge of a model; dotted lines for what is lifted or exploded; dashed
  lines with arrowheads for movement.
- **Materials, muted:** birch ply, sand, sage green, concrete grey, charcoal metal cladding, glass. Soft, short shadows.
- **One accent: terracotta** (about #A5503A) for labels, leader lines and the active control. Amber goes.
- **Annotations are part of the picture:** dimension ticks, small captions, leader lines, drawn by the page over the 3D.
- **The map keeps its contours:** the terrain as a paper drawing (pale relief, contour lines, water a flat pale
  grey-blue with a hatch), state lines in pencil.
- **Scale figures** in white, as in the references (decision 3).
- **The interface:** paper cards with a hairline border in place of dark glass; a serif-free drafting type
  (Inter stays), small caps for captions.

## Depth: four levels

| Level | What it is |
|---|---|
| 0. Region | The contour map: the factory, the building sites, the wide-load roads with their low bridges and tight turns |
| 1. Site | The factory, cut open from above. A building site. A finished neighbourhood |
| 2. Zone | One station of the line. One house on set day |
| 3. Close-up | One module or one house pulled apart, every layer labelled |

Controls as in PLAN-v3: a + goes deeper, a dot explains in place, lens chips recolour, the bottom scrubber is time,
"How it works" steps in the drawer, breadcrumb and Esc to climb, drag and wheel to look. One addition, used on levels
2 and 3: **Explode**, a slider that pulls a house or module apart along dotted lines.

## The places (the top bar is the chain)

`Design · Build · Move · Set · Live` + Price a Home · Guided Tour

### Design: the catalogue and the configurator (the opening)

- **Shows:** six module types in a row (`6-module-lineup`): living, kitchen, bedroom, bath core, loft, porch.
- **You can:**
  - Build a home from 2–6 modules: add, stack, turn. Pick a roof (flat, gable, mono-pitch) and a cladding
    (birch, sage, concrete, charcoal).
  - Read the live figures: floor area, modules, factory days, trucks needed, price from.
  - Start from four presets (cabin, family house, hillside house after `2-photo-hillside`, studio).
- The home you configure is the one the rest of the chain builds, moves and sets.

### Build: the factory (level 1 → 2)

- **Shows:** the hall with its roof lifted off (`4-exploded-roof`), modules moving station to station:
  floor frame → walls → roof → wiring and plumbing → insulation and cladding → interior finish → wrapped.
- **Always moving:** the line pulses; a gantry carries a wall panel; carts bring materials.
- **You can:**
  - Step through "How it works": each step takes the camera to its station and plays it.
  - Scrub the line's day; counters show modules finished today and days per home.
  - Open a station (level 2): the wall-framing table, the roof jig, the service core fitted in one piece.
  - Compare on one timeline: factory-built in 10 weeks against site-built in 7 months, weather days marked.

### Close-up: one module, pulled apart (level 3)

- **Shows:** a module exploded along dotted lines (`5-exploded-labels`): floor cassette, frame, insulation, service
  runs, wall panels, windows, cladding, roof. Terracotta labels on leader lines.
- **You can:**
  - Drag **Explode** from whole to apart.
  - Hover a layer: it lifts, with one fact (thickness, material, what it does).
  - Switch a lens: structure, insulation (warm to cold), services (water, power, air).
  - Open the wall as a section: seven layers, labelled.

### Move: wide loads on the map (level 0 → 1)

- **Shows:** the region map; the factory; your building site; the roads, with low bridges, weight-limited
  bridges and tight turns marked in pencil.
- **Always moving:** convoys leaving the factory at dawn: a module on a low trailer, an escort car ahead and behind.
- **You can:**
  - Pick a site on the map; the planner draws the legal route. Drag it onto a shorter road and the low bridge
    flags terracotta: "4.1 m clearance, load 4.4 m".
  - Read the convoy: trucks, escorts, travel windows (daylight only), hours on the road.
  - Go to the yard (level 1): wrapped modules loaded in set order, last module first.
  - Open one rig (level 2): how a module is carried, tied down and wrapped.

### Set: crane day (level 1 → 2)

- **Shows:** the site: foundation ready, the crane, modules arriving in order.
- **You can:**
  - Scrub eight hours: each module lifted, swung, lowered, bolted; the roof raised; the porch on.
  - Step through "How it works": foundation → first module → stack → seal the joints → connect services.
  - Hover the crane: load, radius, wind limit. Push the wind slider past the limit and the lift waits.
  - Open the joint between two modules (level 3): how they bolt and seal.

### Live: the neighbourhood (level 1)

- **Shows:** a small neighbourhood of finished variants (`1-neighbourhood`): trees, paths, white figures; your
  configured home among them. Evening: windows lit (`8-cabin-fog`).
- **You can:**
  - Click any house: its modules, floor area, weeks from order to keys. Explode it to see its modules.
  - Lens: energy use, or days since the order.
  - Price a Home: the form, filled with your configuration and site.

## Guided tour (about 90 s)

A home configured → the line building it → one module pulled apart → the convoy round a low bridge → crane day in
30 seconds → the lit house in its neighbourhood → price it. One line per stop; pausable.

## How it is built

- **New board, new look.** Reused from the player: steps, flights, knobs, moves, counters, pins, callouts, drawer,
  tour, form, deep links, loading, phone layout, export. Reused from Varden: the terrain bake (contours re-shaded
  as paper) and the tractor.
- **New in the look `drafting`:** an orthographic camera rig; ink outlines on edges; dotted and dashed lines;
  the paper ground with its grid; soft baked shadows; annotation layer (ticks, leaders, captions) in the page.
- **A home is data.** Modules, positions, roof, cladding in JSON; the part builds the house from a kit of panels
  (floor, frame, wall panels, windows, roof, core). So the configurator, the factory line, the trailer, the crane and
  the neighbourhood all draw the same house, and Explode works on any of them.
- **Blender, by script:** the kit of parts, the factory hall and its stations, the low trailer and escort car,
  the crane, the site. Mostly boxes and frames. Trees and furniture: found models (Sketchfab CC, Poly Haven).
- **Photos:** generated, daylight, no text (the hillside house, the factory floor, set day, interiors).
- **New in the player:** the Explode control; the configurator (add, stack, turn modules); the route planner
  (drag a route, clearances checked); breadcrumbs and level-up Esc (from PLAN-v3).

## Phases

Each ends with a pilot for the creator's review. Nothing is bulk-built.

1. **Look pilot:** one house on paper in the new look, with Explode and labels, beside `4`, `5` and `7`. Gate: the
   creator's yes on the look.
2. **Design:** the kit, the catalogue, the configurator.
3. **Build:** the factory and its line; the module close-up.
4. **Move:** the paper map, the route planner, the yard and the rig.
5. **Set and Live:** crane day, the neighbourhood.
6. **Finish:** the tour, the phone, loading, the export, reviewer agents on every level.

## Decisions (recommendation first)

1. **Name:** Fieldhouse / another name.
2. **Camera:** fixed axonometric with quarter turns (true to the references; lets trees be simple) / free turning.
3. **People:** small white scale figures as in the references / none.
4. **Where:** the same East Coast terrain, factory in central Pennsylvania, sites in six states / an invented region.
5. **The configured home runs through the whole chain** / each place shows its own sample house (simpler).
6. **Varden Freight:** kept as a second showcase, v3 not built / also rebuilt later.
