# Varden Freight v3: the operation, opened up

The creator's direction (2026-11-27): stop following one delivery. Show the imagined business itself: how a port
unloads and packs cargo, how freight is stacked, sorted and distributed. The viewer explores and goes deeper into the
map, instead of watching one cargo travel. v2's look, map, dioramas and interface stay (PLAN-v2.md); its case studies
go.

**In one line:** zoom from the East Coast into the machine that moves its freight.

## Depth: four levels

| Level | What it is | Scale | In | Out |
|---|---|---|---|---|
| 0. Network | The whole coast: every hub by its role, the lanes as flows of freight | km | Home | — |
| 1. Site | One facility as a diorama on the map: the port, the cross-dock, the cold store, the last-mile depot | Toy scale, a continuous zoom from the map | Click a hub, a top-bar tab, or zoom in near it | Breadcrumb, or Esc (one level up) |
| 2. Zone | One area of a site with its machines working: the quay cranes, the stack yard, the sort | Same model, camera close | Click an amber + in the site, or a step of "How it works" | Same |
| 3. Close-up | A hands-on set: inside a container, a trailer's load plan, a reefer's airflow | Its own set in real metres, like the fleet turntable today | "Go inside" in a zone; a fly-in to the spot, then a dissolve | Same |

(The renderer's near plane follows the camera's reach, so level 1 → 2 can stay one continuous zoom on the same model.
Level 3 has to be a separate set: a container interior at toy scale would sit inside the near plane.)

## One set of interaction rules, everywhere

The viewer learns these once on the map, and they mean the same at every level:

- **Amber + pin:** go deeper (the camera dives).
- **White dot:** explain here (a card opens, the camera stays).
- **Lens chips (top left):** recolour what you see: by destination, freight type, temperature, mode.
- **Scrubber (bottom):** time. The day on the map and in the sites; a process's cycle in a close-up.
- **Drawer (right), "How it works":** 3–5 steps. Next moves the camera to that step's zone and plays it; the numbers
  sit under each step.
- **Drag** turns or pans, **wheel** zooms.
- **Breadcrumb (top left)** replaces "← Network map": `Network › Port of Savannah › Quay cranes`. Each part climbs back
  to that level; Esc goes up one.
- **Locator (bottom right, levels 1–3):** a small map of the coast with a dot where you are.

Each place shows a mechanism of its own (unloading, stacking, packing, sorting, cooling, routing). No place is just
hotspots and a drawer.

## Top bar

`Network · Port · Pack · Sort · Store · Deliver` + Request Quote · Guided Tour

The tabs are the chain that freight goes through. Fleet moves into Deliver (the trucks), the Newark control tower onto
the map, and the three people become each site's contact in its drawer.

## The places

### 0. Network (home)

- **Shows:** each hub labelled by its role (port, cross-dock, cold store, rail ramp, last-mile depot, control tower).
  The lanes are coloured by mode (port drayage, line-haul, rail, last mile), and how many trucks run on a lane shows
  its volume.
- **Always moving:** freight on every lane, a double-stack train on the rail corridor.
- **You can:**
  - Scrub **a day** (00:00–24:00, with play). Ships berth in the morning, line-haul runs at night, vans run by day.
    The counters follow the hour: trucks on the road, boxes moved today, on time.
  - Filter by freight type with the chips (as now).
  - Hover a lane for its mode, volume today and transit time.
  - Hover a hub for its role and a live number; click it to dive in.
  - Open a white dot at Newark: the control tower, where every truck you see is tracked.

### 1–2. Port of Savannah: "Arrive" (the existing diorama, rebuilt with moving parts)

**How it works:** Berth → Discharge → Stack → Inspect → Out by truck or rail.

| Zone | What it explains | What moves | What you can do |
|---|---|---|---|
| Berth & quay cranes | A ship is emptied box by box | Cranes cycle (trolley out, spreader down, lift, back); yard trucks shuttle under them | Click any box on the ship and the nearest crane lifts it onto a truck. Counters: moves an hour, boxes still aboard |
| Stack yard | Boxes are stacked by where they go next | Gantry cranes (RTGs) restack; trucks come and go | Lens by next move (truck, rail, ship), by type (dry, reefer, hazardous, empty), or by days in the yard. Hover a stack: "4 high, 38 t, leaves Tue by rail" |
| Reefer stack | Chilled boxes stay plugged in | Status lights on the plug towers | White dots show temperatures; one box warms up and a technician's dot answers it |
| Customs scan | Every box is scanned before it leaves | A truck drives through the X-ray portal | Press Scan: the drawer shows the box's X-ray (drawn in code from its 3D contents) and "Cleared" or "Held for exam" |
| Gate | Trucks in and out by appointment | The queue at the lanes | Scrub the day and the queue grows at the 07:00 peak; the "Appointments" lens shows it shrink |
| Rail ramp | Boxes inland by train | A double-stack train being loaded | Counter: boxes on this train, its departure |
| Packing shed (CFS, new) | Where boxes are packed and unpacked | Forklifts at the shed's doors | **Go inside → Pack** |
| *(Optional) Ship bay* | How a ship is loaded: heavy boxes low, sorted by port of call | — | A cross-section of one bay with a lens by port or by weight |

### 3. Inside a container: "Pack" (the main hands-on piece)

- **The set:** a 40 ft container cut away in the packing shed, a forklift, and the cargo on the floor.
- **Pick a load:**
  - Retail: mixed pallets and cartons.
  - Coffee: 60 kg sacks and two machines.
  - Auto parts: crates and drums.
  - Pharma: insulated pallets (it becomes a reefer box).
- **Pack:** the forklift loads in the planned order: heavy items low and in the middle, floor first, light on top.
- **Live gauges:** payload (0 → 26.5 t), space used (%), the centre of gravity as a marker on the floor that must stay
  in the middle band, and left/right balance.
- **Toggles that reveal the craft:** blocking and bracing (timber), dunnage and airbags, the bolt seal (its number
  appears), the weighing ticket.
- **Try it wrong:** put the heavy crates at the doors. The centre of gravity leaves the band, the warning turns red,
  and "Fix the plan" repacks it.
- **Out:** the doors close, the seal goes on, and the box is lifted onto a chassis. This links back to the port.

### 1–2. Charlotte cross-dock: "Sort" (the existing diorama, with moving parts)

**How it works:** Unload → Sort → Stage → Load out, in under a day.

| Zone | What it explains | What moves | What you can do |
|---|---|---|---|
| Inbound doors | Trailers in, freight off | Forklifts unload pallets | Click a door: lines fan out to every outbound trailer its freight goes to |
| Sortation floor | Parcels split by destination | Boxes on the conveyors, diverters pushing them off | **Colour by destination** (the key lens): one inbound trailer's freight in six colours, splitting into six outbound trailers |
| Staging lanes | Freight waits by route | Pallets arrive in their lane | Counters: pallets on the floor, hours on the floor |
| Outbound doors | Trailers loaded by route | Loading | Click a door: its route, its stops, departure time, how full it is. **Go inside → load plan** |
| Yard | The trailer pool | A yard tractor shunting trailers | Scrub the day: the inbound wave at night, outbound before dawn |

### 3. A trailer's load plan (inside "Sort")

- **The set:** a 53 ft trailer cut away at the door, with 26 pallet places.
- **The route:** four stops; the pallets are coloured by stop.
- **Load:** the pallets go in reverse stop order, the last stop at the nose.
- **Axle gauge:** steer, drive and trailer axles against their legal limits. Slide the trailer's rear axles (as
  drivers do) and the gauge moves; the target is green.
- **Try it wrong:** load in stop order. At stop 1 the whole trailer has to be unloaded (shown), then fix it.

### 1–2. Atlanta cold store: "Store" (new diorama, from the Charlotte kit)

- **Shows:** three rooms at three temperatures (frozen −22 °C, chilled +4 °C, ambient), an airlock dock with dock seals,
  a pre-cooling bay, and reefer trailers plugged in at the doors.
- **You can:**
  - Turn on the **temperature lens**: the building becomes a heat map from the rooms through the airlock to the dock.
  - Open a dock door: cold air leaks and the room warms over a few seconds, while the airlock holds the line.
  - **Go inside → airflow** (the fleet's reefer cutaway reused): air leaves the unit at the top, runs to the rear and
    comes back along the floor's rails. Toggle "Stack to the ceiling" and a warm spot appears where the air is blocked.

### 1–2. Brooklyn last mile: "Deliver" (new diorama)

- **Shows:** a depot and a few city blocks (rowhouses, the café, shops) with vans and box trucks.
- **You can:**
  - Watch the morning wave: vans are loaded per route, leave, and stop at doors inside their time windows.
  - Toggle "Routes: planned or not": one van's tangled route against the planned loop, with miles and minutes compared.
  - Click a van for its route and stops done and left; click a stop to see its window met.
  - Open "The trucks": the fleet turntable (kept as it is).

## What goes, what stays

- **Goes:**
  - The Case Studies tab: three stories, 15 steps, the shipment truck and its tags, the waypoints bar, the stories'
    legs in the take and their paths in the map part.
  - The Offices tab (its people become the sites' contacts).
  - The month scrubber, if the day replaces it (decision 1).
- **Stays:**
  - The map's look and data, and the Charlotte and Savannah dioramas (rebuilt with moving parts).
  - The fleet turntable.
  - The top bar, drawer, hotspots, callouts and the quote form (it now gets the site and zone it was opened from).
  - Deep links, Back and Forward, the phone layout, and loading.

## Guided tour: "How freight moves" (about 90 s)

1. The map at 06:00.
2. The port: a ship being emptied.
3. The packing shed: a box packed.
4. The cross-dock at night: one trailer splitting into six.
5. The cold store: the airlock.
6. Brooklyn at 08:00: the vans go out.
7. The map again, then the quote.

Each stop is a camera move, its own animation and one line, and it can be paused at any time.

## How it is built

- **Moving parts in the dioramas:** savannah.py and charlotte.py export the moving pieces as separate named objects
  (crane trolleys, spreaders and the box they carry, RTGs, yard trucks, forklifts, the train). Pallets and parcels
  become instances. The parts move them by the day clock and a cycle channel. Each moving piece keeps its own baked
  corner light and gets a soft shadow under it.
- **Lenses:** instanced pallets, parcels and boxes carry a colour each (destination, type, temperature, next move), and
  a lens channel blends between them.
- **New Blender builds:**
  - The packing shed, inside savannah.py.
  - atlas_cold.py, from the Charlotte kit.
  - brooklyn.py, the depot and city blocks.
  - loadbay.py: the container set and the trailer set, in metres.
  - Found models (Sketchfab CC) only where a script can't reach, such as a delivery van.
- **Player:**
  - **Mostly existing:** knobs as chips and scrubbers, moves, counters, pins, callouts, steps, flights, dissolves.
  - **New:**
    - breadcrumbs and Esc one level up;
    - "How it works" steps in the drawer (a step moves the camera and plays the zone's move);
    - a cycle scrubber for close-ups;
    - gauges in the drawer;
    - the locator;
    - loading a site's model when its hub is hovered or its tab pointed at (now every model loads after the map).
- **Size:** about 35–40 MB in all, with the map first at about 8 MB.

## Phases

Each phase ends with a pilot for the creator's review before the next. Nothing is bulk-built.

1. **Restructure (no new models):**
   - Remove the stories; new tabs, breadcrumbs and the day scrubber.
   - "How it works" on the existing port and cross-dock, as camera moves to their zones.
   - Lenses wired to what the current models allow.
2. **The port alive:** moving cranes, trucks, RTGs and the train; the zones; the customs X-ray; the packing shed.
3. **Pack:** the container set and its interactive.
4. **Sort:** the cross-dock's moving parts, colour by destination, the door fan-out lines, the trailer load plan.
5. **Store and Deliver:** the cold store, the last mile, the airflow.
6. **Finish:** the tour, loading by intent, the export, the phone, reviewer agents on every level.

## Decisions (recommendation first)

1. **Time on the map:** a 24-hour day / keep the seasonal year / both (the season as a lens).
2. **The packing close-up:** watch and toggle, with "try it wrong" / free drag-and-drop packing (a bigger build, more
   of a game).
3. **Places in v3:** Port, Pack, Sort, Store, Deliver / start with Port, Pack and Sort only.
4. **People and offices:** the sites' contacts / keep an Offices tab.
5. **Selling:** keep Request Quote and the drawer's buttons, but quieter / a pure explainer.
