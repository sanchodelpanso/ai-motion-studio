# Logistics showcase: the East Coast network map

Status: plan written 2026-11-26; the creator said yes to all six decisions the same day. **Phase 1, the pilot, built on 2026-11-26** ("Phase 1 as built", below): waiting on the creator's yes on the look before anything else is built.

This is phase 4 of [../PLAN.md](../PLAN.md) ("Logistics"), with a changed brief. It is not a lesson. It is a sample of an interactive piece that a logistics company would put on its own website, shown to the agency's prospects so they can order one for their clients. The visitor has no tasks, no score and no fixed order.

Two ideas in one piece:

1. **The network map.** An isometric map of a carrier's routes on the US East Coast, alive with trucks. The visitor plays a year of it, filters it by cargo, and opens any hub.
2. **Follow one shipment.** From the map, the visitor follows one container from the ship in Savannah to a door in Brooklyn, stop by stop.

The style is the creator's reference picture, [reference-style.png](reference-style.png): cobalt line drawing on white and lavender, flat fills, one small warm accent.

## The piece in one minute

What a visitor does, in the order most will do it:

1. The page opens on the whole coast, Savannah at the lower left and Boston at the upper right. Trucks move along the highways. Three counters sit at the top left. A year slider sits along the bottom, on December.
2. They drag the slider back to January. The network shrinks to three routes in the south and the counters fall. They press play and the year fills in: routes open, hubs appear, the counters climb.
3. They press a cargo chip ("Vehicles"). Only those routes and trucks stay in ink; the rest go pale.
4. They click a hub. A card opens with three facts and "Look inside". The camera drops into the hub, which looks like the reference picture. Three or four things in it are clickable.
5. Back on the map, one truck is amber and labelled "Follow FL-48213". They click it. The camera drops into the port as a crane sets the container on a truck.
6. They press "Next stop" five times. Each time the truck drives on, the camera travels with it, and a tracking card gives the place, the time and one line on what happened.
7. The last stop is the delivery. The card totals the trip and shows a button, "Get a map like this for your network", and "Back to the map".

Everything works muted and without reading the cards: the picture shows what happened.

## The fictional carrier

- **Name:** Fall Line Freight (working name). The fall line is the edge of the coastal plain that I-95 follows from Georgia to New Jersey. I have not checked whether a real company uses it; that is to check before it goes on a page.
- **Real places, fictional company.** Cities, ports and interstates are real. No real carrier's or shipping line's name or logo appears on any truck, container or ship. Containers carry only the carrier's own mark.
- **Numbers are illustrative**, chosen to be plausible.

## The world

One world, one model, the camera always orthographic at the same isometric angle. Only its position and how much it shows change.

### Geography

The strip from Savannah to Boston: about 1,450 km of coast, running about 38° east of north. Florida and Maine are left out so the strip stays dense.

The world is laid out so the coast runs along one isometric axis. On screen it rises from the lower left to the upper right at 30°, and buildings stand square to it, as in the reference. That leaves two corners free:

- **Upper left, inland:** white land. The counters and the carrier's name go here.
- **Lower right, the ocean:** deep cobalt, with ships on dashed lanes into the ports. Cards open here.

| Place | Role | On the map | Close-up |
|---|---|---|---|
| Port of Savannah, GA | Container port; the followed shipment starts here | Marker | Yes: quay, ship, two cranes, container stacks |
| Charleston, SC | Port | Marker | No |
| Atlanta, GA | Inland hub | Marker | No |
| Charlotte, NC | Cross-dock | Marker | Yes: the reference picture's building |
| Norfolk, VA | Port | Marker | No |
| Richmond, VA | Driver change on I-95 | Marker | No |
| Baltimore, MD | Port for vehicles | Marker | No |
| Harrisburg, PA | Inland hub | Marker | No |
| Newark, NJ | Distribution centre | Marker | Yes: warehouse, a line of vans |
| Brooklyn, NY | The delivery | Small marker | Yes: one street, a café |
| Boston, MA | Opens in September of the year | Marker | No |

Routes follow the real interstates: I-95 the whole length, I-16 and I-26 from the two southern ports, I-77 and I-85 through Charlotte to Atlanta and north to Richmond, I-81 and I-78 through Harrisburg.

### Two scales in one world

A hub's close-up is about 200 units across, in toy proportions like the reference (a truck is large beside its building). The coast is about 12,000 units long. The network view shows about 13,000 units across the frame and a hub view about 160, so the camera zooms about 80 times between them.

What follows from that:

- **At network zoom a hub is a marker:** a small tower with the hub's name as an HTML label. The real close-up stands at its foot, about 15 px across. As the camera comes down, the marker fades and the close-up takes over.
- **Trucks on the map are markers too:** about 14 px long at any zoom, so they stay readable. Inside a close-up, trucks are real models.
- **Highways are lines of constant width on screen** (3 px), not ribbons in world units, so they read the same at both zooms.
- **Detail fades with zoom.** Corrugation lines, windows and people leave the picture as the camera pulls back, or the hubs turn into blue blobs. Since the pilot the look does this by itself, from how many pixels a metre is (`lod()` in the look: lines fade, solids shrink to their foot); no channel or keys needed.

### Parts

All on the board, as a video keeps them. Shared drawing goes in one kit that every part uses, so a truck is the same truck everywhere.

| Part | What | Channels |
|---|---|---|
| `kit` (shared code in the look) | `truck`, `trailer`, `container`, `van`, `forklift`, `ship`, `crane`, `building`, `tree`, `lamp`, `person`, `marker` | – |
| `coast` | Land slab with an inked edge, the sea, state lines, highways, ship lanes | `detail` |
| `network` | Routes lit by month and cargo, hub markers, moving truck and ship markers; anchors for every hub and for the clickable trucks | `clock`, `month`, `cargo`, `detail` |
| `port` | Savannah: quay, ship, cranes, stacks, yard tractors, gate | `lift` (the crane sets the container down), `detail` |
| `crossdock` | Charlotte: the reference building with dock doors on two sides, trailers, forklift, trees, lamps | `roof` (the roof lifts off), `cross` (pallets go door to door), `detail` |
| `dc` | Newark: warehouse and vans, port cranes far behind | `load`, `detail` |
| `street` | Brooklyn: a block, a café front, a van, a hand truck | `deliver`, `detail` |
| `rig` | The followed shipment: the amber container, on the ship, on a truck, in a trailer, in a van; its map marker | `progress` (along the whole route), `stage` |

The coastline comes from Natural Earth's public-domain 1:50m data, simplified to about 80 points and projected by a small script, `make-geo.ts` (to write). If that costs more than an hour, I trace it by hand.

## The look

A new 3D look, written while staging the pilot (no separate look step). Working name `blueprint-coast`.

Colours sampled from the reference with `scripts/palette.py`:

| Role | Colour | Share in the reference |
|---|---|---|
| Ground | `#CCCCE4` lavender | 42% |
| Paper: pavement, walls, roofs, trees | `#FCFCFC` | 28% |
| Shade side of white things | `#B4B4CC` | 8% |
| Flat shadow on the ground, light blue fills | `#849CCC` | 5% |
| Ink, water, roof insets | `#0C3CCC` cobalt | 5% |
| Containers, trailers | `#246CB4`, `#6C84B4` | 6% |
| Warm accent | `#E8A840` amber | under 0.1% |

The reference measures mean saturation 0.20 with 10.7% strongly coloured pixels. Renders are held to those numbers.

Rules:

- **Flat.** Unlit fills, no gradients, no ambient occlusion, no reflections.
- **One ink.** Every outline is cobalt. Outlines are 2 px at 960 wide and detail lines 1 px, at every zoom.
- **Shadows are shapes.** A flat blue shape on the ground, toward the lower right of each thing, as in the reference.
- **Amber means one thing:** the followed shipment (its container, its truck, its map marker). Nothing else is warm, except the forklift's beacon in the cross-dock, which the reference has.
- **Type is HTML,** over the canvas: hub names, cards, counters. Nothing is lettered in the 3D picture except the carrier's mark on containers.
- **The interface wears the same palette** through `lesson.json`'s `theme`: white cards with a cobalt 1.5 px border, cobalt filled buttons, amber only on the "Follow" button.

How outlines get drawn, to settle in the pilot:

- Box edges use what three library looks already have (`EdgesGeometry` into wide lines, in `black-studio`, `teardown`, `dark-board`). Nearly everything in this world is a box.
- Round things (tree balls, wheels, tanks) have no hard edges, so they need a silhouette: a back-face shell whose width follows the zoom, or one screen pass that inks where the object id changes. The pilot tries the shell first because it adds no pass.
- The test: line width measured in pixels at network zoom and at hub zoom is the same.

People are in the reference. They are the hardest thing to draw well in code. The pilot builds six posed figures; if they look poor, the piece ships without them (decision 4).

## How it sits on the lesson player

The piece is a lesson board (`kind: "lesson"`), so the Lesson workspace, comments on a state, reload in place and the chat all work on it. Board id: `east-coast-network`.

### Steps

| Step | What | Reached by |
|---|---|---|
| `map` | Home: the whole coast | Opening the page; "Back to the map" |
| `savannah`, `charlotte`, `newark`, `brooklyn` (hidden) | A hub's close-up with its hotspots | "Look inside" on a hub's card |
| `f-port` | Follow 1: Savannah, Mon 06:40. The crane sets the container on a truck | "Follow FL-48213" |
| `f-cross` | Follow 2: Charlotte, Mon 14:10. The roof lifts; the pallets cross from door 12 to door 31 in 47 minutes | Next stop |
| `f-road` | Follow 3: I-95 at Richmond, Mon 20:05. Road zoom; the marker runs north; driver change | Next stop |
| `f-dc` | Follow 4: Newark, Tue 07:55. Sorted onto a van | Next stop |
| `f-door` | Follow 5: Brooklyn, Tue 11:32. The van at the café, the boxes go in | Next stop |
| `f-done` | Delivered: 28 h 52 min, 5 stops, 890 miles. The route drawn amber on the whole map. The call to action | Next stop |

### What the take drives and what the visitor drives

- **The take** (`network@lesson`, one take across every step) drives the camera, the rig's `progress` and each close-up's action (`lift`, `roof`, `cross`, `load`, `deliver`).
- **Knobs** drive `network.month` (twelve stops, January to December) and `network.cargo` (All, Containers, Chilled, Vehicles).
- **An ambient move** drives `network.clock`: the trucks never stop.

The follow steps sit one after another on the take, so the take plays between them: this is "steps hold, clips play between them" as built. Each leg is about 6 s: the action at the site, the truck leaving as the camera rises to road zoom and the real truck hands over to its marker, then the camera coming down on the next site as the real truck arrives.

### What the player lacks

Read from `src/lesson/` as it is today. Each item is generic, not logistics-only, and each is tried on a throwaway `zz-` board with plain boxes before the real world uses it.

| # | Addition | Why | Where |
|---|---|---|---|
| 1 | **Explore mode** (`mode: "explore"` on the lesson): no step rail, no progress, no points, no Continue; any step opens at any time | `go()` refuses steps beyond the furthest one reached, and the interface is built around a numbered rail | `element.ts`, `ui.ts` |
| 2 | **Flights.** A far move becomes a computed camera flight in place of a dissolve: the two steps' rest states are blended, with the camera pulling back, crossing and coming in | Today a step more than 1.7 s of take away is reached by a dissolve. Map to hub must be a zoom, and hubs must be reachable from each other without a take segment for every pair | `element.ts` `moveTo`, `stage.ts` |
| 3 | **Travel.** A step can say its move always plays, however long (`travel: true`). Pressing Next again speeds it up, which exists | Follow legs are about 6 s; today they would dissolve | `element.ts` |
| 4 | **Pins that act.** A pin's tip becomes a card: a title, rows of facts, and a button that opens a step (`go`). Pins without a tip are plain labels. A pin whose anchor is gone is hidden. Pins follow anchors that move | Hubs need "Look inside", the amber truck needs "Follow", hub names are labels, Boston has no pin before September, trucks move | `types.ts`, `ui.ts`, `element.ts` |
| 5 | **Ambient moves.** A looping move that a touch does not stop, drawn at 30 frames a second, paused when the page is hidden and still under reduced motion | The player draws only when something moves and lets idle loops go on the first touch. A live map moves all the time | `element.ts` |
| 6 | **Two control styles** for a knob: `timeline` (twelve stops, a play button, drag) and `chips` | The knob draws as a scale of stops with a readout, made for f-numbers | `ui.ts` |
| 7 | **Counters.** Numbers on the picture read from a table by the knobs' stops, counting up or down when a knob changes | Knob `notes` give words for one knob; the counters depend on month and cargo together | `types.ts`, `ui.ts` |
| 8 | **Tracking panel.** A list of stops with place, time and status, the current one marked; a click on a stop opens its step | The follow needs its own navigation and shows what a tracking page would | `types.ts`, `ui.ts` |
| 9 | **Hover.** A clickable piece shows it: pointer cursor, its ink heavier | A step has one `hover` today, tied to a move. A map has a dozen clickable things | `stage.ts`, the look |
| 10 | **Events panel wording** in explore mode: "what your analytics would record" | The events (`hotspot`, `view`, `input`, `cta`, `step-started`) already fit; only the label says LMS | `LessonView.tsx` |
| 11 | **Export.** A static bundle of a lesson board for a web page | The spike's build does this for its own files only; no route does it for a board | `tools/storyboard-api/lesson.ts` |

Two cautions while doing this:

- Another session is changing `src/lesson/types.ts` and `tools.ts` right now (the English lesson). Player work here stays additive and is committed by hunk.
- Any edit under `src/` or `tools/` restarts the API and kills running jobs, so running jobs are checked first.

### The year's data

One table, hand-written and illustrative: for each month and cargo, the shipments delivered, the on-time share and the miles; for each route and hub, the month it opens. The year tells a story so the slider is worth dragging:

| Month | What changes |
|---|---|
| January | Three routes in the south: Savannah and Charleston to Charlotte and Atlanta |
| March | Norfolk joins |
| May | The I-95 linehaul to Newark opens: the map doubles in length |
| July | Baltimore, and with it vehicles |
| September | Boston |
| November | Peak season: twice the trucks |
| December | 184,300 shipments delivered, 96.4% on time, 21.6 million miles |

The table lives in the `network` part. A script, `showcases/logistics/stage.ts`, writes the same numbers into `lesson.json`'s counters and lays out the take's camera keys, as `photography/stage.ts` did. It is run while tuning; after that the board's files are edited directly.

## Phases

Each phase ends with something the creator can open in the Lesson workspace and comment on. After any change to a view, reviewer agents go over frame sheets of every view before it is reported.

### Phase 1: the pilot, one hub in the look

The cross-dock, because the reference picture is a cross-dock.

- The board `east-coast-network` from the lesson template, one step.
- The kit's first pieces: building, truck, trailer, container, tree, lamp, forklift, person.
- The look: fills, ink, flat shadows, the orthographic view.
- Checks: beside the reference at the same size; `palette.py` against the numbers above; line width in pixels at hub zoom and at network zoom; frame time at 1920 × 1200.
- **Gate:** the creator's yes on the look. Nothing else is built before it.

#### Phase 1 as built (2026-11-26)

| Where | What |
|---|---|
| `library/looks3d/blueprint-coast/` | The look (`look.js`, `look.json`): the palette, the three flat tones, the ink, the ground shadows, the detail fades, and the kit |
| `storyboards/east-coast-network.json` and `storyboards/motion/east-coast-network/` | The board (`kind: "lesson"`, kicker still the template's). One step, `charlotte`; the take `network@lesson`; the part `crossdock`; `lesson.json` with the interface's colours (`theme`) in the cobalt palette |
| `parts/crossdock/crossdock.js` | The Charlotte cross-dock and the reference picture's whole district, laid out by measuring the picture through the same camera |
| `reference-style.png` | The creator's reference picture |

How the look works:

- **Tones.** Every surface is one of three flat colours by how it faces a light from the picture's upper right, from behind the scene: tops lightest, faces to the lower right in between, faces to the lower left darkest. Trees have their own threshold, so the light crescent covers the upper right third of the ball, as in the picture. The colours are exact: no tone mapping, no lighting maths beyond the choice of tone.
- **Ink.** Each frame is drawn twice: once in colour, once as each solid's id and facing. A last pass inks cobalt wherever the id changes (a silhouette) or the facing turns more than 32° (a crease). The line is 1.4 px in a picture 960 px wide at any zoom. Flat ground (lots, dashes) takes no ink unless it asks for it.
- **Shadows.** A key light's shadow map, shown only on the ground, as a flat periwinkle tone on lavender and a pale one on white. They fall to the lower left, in front of things, so nothing floats. Poles cast none (`noCast`): theirs were hairlines across the ground.
- **Detail.** Thin lines (wall corrugation, trailer and container ribs, roof ribs, lot markings), 0.8 px. Anything marked with its size leaves the picture as that size gets under 4 px: lines fade, solids shrink to their foot. Nothing pops.
- **The kit:** tractor (a US long-nose), 53 ft trailer, 40 ft container, container chassis, rig, van, car, forklift, pallet, tree, conifer, lamp, bollard, person, window panes (plain or arched), block (with a recessed ground floor on columns), shed, barrel-roofed block.

Departures from the plan above:

- **Units:** 1 unit is 1 m for vehicles and people; buildings are toy-sized beside them, as in the picture (the cross-dock is 44 × 26 m). A hub view shows about 70 m from top to bottom.
- **People** are toy-sized, 2.4 m and chunky: at true size they read as sticks. Decision 4 still stands: the creator judges them in the pilot.
- **No `world.detail` channel:** the look fades detail by screen size by itself.
- **The opening move** eases in from 96 m to 70 m in 1.6 s. A start at 150–240 m showed the district as an island in an empty field, which only the map will fix.

Checks, 2026-11-26:

- **Beside the reference** at the same size: the same family of picture. The reference's ink is finer than the first try, so it went from 2 to 1.4 px.
- **Colour** (`scripts/palette.py`): mean saturation 0.17 against the reference's 0.20; strongly coloured pixels 7.3% against 10.7%; lavender 41% against 42%. Inside the reference's range, slightly paler. The ground stays the measured #CCCCE4, not a reviewer's bluer guess.
- **Line width** at the 150 m start and the 70 m rest: the commonest ink run is 2 px at both (44% and 53% of runs, at 1600 px wide). The network zoom (about 80× out) waits for the map.
- **Frame time:** 2.6–4.2 ms a frame at 1920 × 1200 on this Mac's GPU (three runs), drawn and finished as the spike measured it. The M1 Air is still to measure.
- **In the live Lesson workspace**, in Chrome: the player opens on the step with no page errors.
- **Two reviewer agents** went over full-size frames and close-ups: an art director against the reference (6 of 10 on the first try) and a staging reviewer. Each claim was checked on a close-up first. Fixed:
  - shadows that fell up-left, behind things, so everything floated;
  - tree crowns over the parked rig and the forklift;
  - a lamp against a tractor's bumper;
  - lamp shadows as stray hairlines;
  - two bollards that read as stray ticks (removed);
  - small conifers that read as traffic cones (now two-tier trees);
  - people crowding the parked cars and overlapping each other;
  - the second warehouse pushed off the frame's edge with its truck cut;
  - faint wall corrugation;
  - too little blue (more blue trailers, a bigger pond in view);
  - a van stacked under a tree.
  Left as they are: the reviewer's European cab-overs and yellow forklift (the US setting and the amber rule decide those).

#### Phases 2 to 6 as built, and the concept sheets (2026-11-26)

The creator said "do all phases", then sent four concept sheets mid-build ("as close as possible to such visuals"). Everything below is restyled after them; the sheets themselves came through the chat and are not in the repo.

| Where | What |
|---|---|
| `src/lesson/` (`explore.ts` new; `types.ts`, `build.ts`, `stage.ts`, `ui.ts`, `element.ts`) | The player's explore mode (`lesson.json` `mode: "explore"`): a home step, flights between far steps, travel legs that play the take, ambient moves, counters, a month timeline, cargo chips, pin cards with a button, the journey panel (bottom right: "place — time", a status line, Next stop), map shields and place pills, sound off until the visitor turns it on |
| `showcases/logistics/geo.ts`, `stage.ts` | The geography (coast, islands, rivers, borders, interstates, towns, hubs, routes, the year's numbers) and the script that writes the board's take, `lesson.json` and the map's data: `node --import tsx showcases/logistics/stage.ts` |
| `showcases/logistics/follow.ts` | The hubs one can look inside (their views fitted right of their cards), the journey's stops, each vehicle's way, and the legs' clips |
| `showcases/logistics/export.ts` | The page for any website: `node --import tsx showcases/logistics/export.ts` → `showcases/logistics/dist/` (gitignored), with a panel of the analytics events beside the map |
| `parts/` of the board | `network` (the map), `port` (Savannah), `crossdock` (Charlotte), `relay` (Richmond), `bridge` (I-95 over the Susquehanna), `dc` (Newark), `street` (Brooklyn), `shipment` (its three vehicles and the map marker) |

The piece as it stands:

- **The map:** white land, deep cobalt sea, a dense road atlas (interstates with shields, lesser roads between real and seeded towns), place pills, the carrier's routes with trucks and ships moving on them. The counters (shipments, on time, miles) with the cargo chips under them; the month timeline plays the network growing through the year.
- **Look inside** Savannah, Charlotte, Newark and Brooklyn: each a district with three or four hotspots.
- **Follow VF-48213** (the amber "Follow" card on the map): seven stops, the visitor pressing Next stop. Port of Savannah (crane 2 holds the amber container over our chassis), Charlotte (the roof lifts like a lid; the pallets cross from door 12 to door 31), Richmond relay (a REST STOP diner; the two drivers meet at the cab), I-95 near Baltimore (on the truss bridge over the Susquehanna, "headed north toward New York"), Newark DC (backed into door 07, the boxes forklifted to the van), the Brooklyn café (the courier at the door with the boxes), and the whole map with the way drawn in amber: "Route complete — delivered! 28 h 52 min · 5 stops · 890 miles", "Get a map like this for your network".
- **Never a frozen frame:** while one rests on a stop, life goes on there on one 140 s ambient clock: the container sways on its cable, forklifts work in Charlotte and Newark, traffic runs on I-95 and the bridge, people walk at Richmond and in Brooklyn.

Departures and choices:

- **The carrier is Varden Freight**, picked after "Fall Line" turned out to be taken; renaming it is one string in `stage.ts` (`brand`, the map title).
- **The shipment is an amber container all the way north.** It leaves Charlotte in a container on a chassis (white until it carries the shipment, then amber), as on the concept sheets, rather than a dry trailer.
- **Five stops** in the final card count the places that handle the shipment; the bridge is on the way, not a stop.
- **The bridge is the real crossing** (I-95's truss bridge at Havre de Grace, 35 miles past Baltimore); the card says "I-95 near Baltimore", the concept's "at Baltimore" being a tunnel.
- **Times run on**: Savannah Mon 06:40, Charlotte 14:10, Richmond 20:25, the bridge Tue 00:05, Newark 05:30, the café 11:32 (28 h 52 min).
- **Newark and Brooklyn** stand 150 units off their places on the map, so their districts do not meet; the bridge's district is turned 36° to lie along the map's I-95.
- **The vehicles drive on the rear's track**, the nose ahead; a backing vehicle first backs along the way it came, so it never swings round.

Checks, 2026-11-26:

- **The live Lesson workspace** (Chrome, played as a visitor by a script): every hub's Look inside, the whole follow from the map to the end, no page errors, every step's events.
- **The export** (`dist/`: player 314 KB gzipped, stage 66 KB, lesson 10 KB) alone on a static server: plays, a hub opens, the events reach the page's panel, no requests outside the folder; the same in WebKit (Safari's engine) and Firefox; with reduced motion, no traffic loop, dissolves for flights, legs that jump.
- **Every view** framed by measure: each stop's subject fitted left of the journey card, each hub's right of its card; checked on frames from the live player.
- **Reviewer agents:** started on the frame sheets of every view and the legs, and stopped at once by the account's usage limit. They are still to run.

Not done yet: the reviewer agents' pass, site sounds (the toggle is there, off; nothing plays), frame time on the M1 Air.

### Phase 2: the player

Additions 1 to 9 on a `zz-` board of plain boxes: two "hubs", one moving box, a twelve-stop knob. Checked by hand in the live app: fly map to hub and hub to hub, open a card and its button, drag and play the timeline, the counters, a pin on the moving box, comments still restore a state, the aperture lesson still plays unchanged.

Phases 1 and 2 do not depend on each other.

### Phase 3: the map

- `coast` and `network`, the year's data, the two knobs, the counters, hub markers and labels, the ambient trucks and ships.
- The home view composed: coast on the diagonal, nothing cramped at an edge, no empty third.
- Checks: every month and every cargo as a sheet of frames; labels never overlap; the map reads with the cards closed.

### Phase 4: the other hubs

- `port`, `dc`, `street` from the kit; the four hub steps; three or four hotspots in each with one fact apiece.
- Each view gets a short staging plan first (what is in the frame, what is clickable, what the eye lands on), reviewed before it is built.
- Checks: every hub beside the pilot for consistency; flights between every pair.

### Phase 5: follow the shipment

- `rig`; the take's legs; each close-up's action; the tracking panel; the delivered card and the call to action.
- Checks: the camera's whole path sampled every 0.4 s (no frame of bare ground, nothing passed through, no hard cut); the handover from real truck to marker on each leg; going back a stop.

### Phase 6: finish

- Sound: interface clicks and three or four site sounds, off until the visitor turns sound on.
- Reduced motion: trucks still, flights as dissolves.
- Frame time on the M1 Air; Safari and Firefox.
- The export bundle (addition 11) and a plain page that hosts it with the events panel beside it.
- Reviewer agents on every view and on the follow's path; their must-fix findings fixed.

## Risks

| Risk | What I do about it |
|---|---|
| The line look fails on round things or flickers while zooming | Settled in the pilot, before anything else is built |
| An 80-times zoom feels like a lurch | The flight zooms evenly in doublings, not in units; if it still lurches, a middle "region" zoom is added as a rest |
| The map is too empty or too busy at network zoom | The detail channel and marker sizes are tuned on the December frame first, the busiest |
| People look poor | Leave them out (decision 4) |
| The player additions disturb the aperture or English lessons | All additive and off unless a lesson asks; both lessons replayed after phase 2 |
| A continuously drawn map heats a laptop | 30 frames a second while only the ambient move runs; nothing drawn when the page is hidden |

## Decisions before building

2026-11-26: the creator said yes to all six. On decision 1, a check the same day found a small Georgia carrier trading as "Fall Line Express", in the region the map covers, so the name waits on the creator's choice.

My recommendation is first in each.

1. **The carrier's name.** "Fall Line Freight", once checked that no real carrier uses it. Or a name of yours.
2. **What the shipment is.** One 40 ft container of coffee equipment for a café supplier in Brooklyn: it gives the last stop a place worth drawing. Or something else you would rather show.
3. **Voice.** None: a visitor on a company's site did not ask to be spoken to, and the cards are short. Sound effects only, off until asked for.
4. **People.** Try six figures in the pilot and keep them only if they hold up beside the reference.
5. **Who moves the follow along.** The visitor, with "Next stop". The other way is a "Play the journey" button that holds four seconds at each stop.
6. **Clicking the other trucks.** In the first version only the amber truck opens a card. The others are traffic. Cards for a dozen more trucks can follow once the first version is judged.
