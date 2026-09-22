# CS Motion authoring guide

## What a good scene does
One scene teaches one idea through a concrete picture: an everyday analogy first, the mechanism second, the technical name last. A viewer with the sound off should still follow it from the motion and captions. 8-40 seconds; split longer lessons into several scenes.

Plan in beats before writing JSON. Each beat: **set up** (show the objects) → **act** (one meaningful change) → **hold** (0.6-1.2s `wait`) → **name it** (a caption). Write the beats as a short list first; then build objects, then the timeline.

## Coordinates and framing
- 1 unit ≈ one standard block (1 × 1 × 1). y is up; x runs left → right on screen; the default camera sits on +z looking toward the origin.
- A row of n cells of width w with gap g, centered: x_i = (i − (n − 1) / 2) × (w + g). Example n = 5, w = 1, g = 0.1 → -2.2, -1.1, 0, 1.1, 2.2.
- Visible height at the look-at point = 2 · distance · tan(fov / 2); width = height × 16 / 9. Default camera [0, 1.5, 12], fov 32 shows about 6.9 × 12.2 units. Keep important content inside the middle 80%, and leave the bottom 15% free for captions.
- Set stage.floorY to the bottom of the lowest resting object (a block of height 1 at y = 0 → -0.5) so shadows touch. For diagrams that float in space (linked lists, trees, graphs), set stage.floor to false: shadows far below floating objects read as extra dark shapes.
- Index above, value inside, address below: use block `label` for indices and `sublabel` for addresses. Never mix them.
- When values move (insert, delete, sort, shift), indices belong to fixed slots, not to values: draw dark thin slot blocks (color #353a42, size [w, w, 0.2], z = -0.4, label = index) and put value blocks in front at z = 0. Only the value blocks move.
- Group whole structures (`parent`) so they can move, fade or scale as one. Children positions are relative to the parent.
- Arrows have no position; give `from`/`to` as object ids so they follow moving objects, with `gap` ≈ half a block so they stop at surfaces. Animate `to` to re-point (linked lists).

## Visual language
- Background #2a2e35. Tiles #ebe7dc with ink #262a31. Lockers #3a3f47. Outlines and frame labels #d9d4c7.
- Accent #e8603c = the thing acted on right now. Soft accent #f0a58a = elements affected by it. Blue #5b9bd5 = read / pointer. Green #5fb38a = done / found. Yellow #e8c35a = comparing. Purple #a58bd8 = memory and addresses.
- Color signals state, never decoration: at most one accent meaning per beat, and always a second signal too (a pointer, label, bracket or caption).
- Readable text: block text is half the block height by default; annotation text ≥ 0.3 units; captions ≤ 90 characters. Numbers read best in blocks; words read best in captions and text objects.
- Lighting "studio" for most scenes; "dramatic" for a reveal; "soft" for dense diagrams.

## Motion rules that keep the explanation honest
- Direct access (read by index) highlights the target directly. Never scan past earlier cells for it.
- Search moves a pointer one cell at a time: `move` the pointer, `highlight` with `hold` for each comparison, then mark the match green.
- Insertion shifts **right-to-left** (`stagger` + `"staggerFrom": "end"`) so nothing is overwritten before it moves; deletion shifts left-to-right. Count the moves in a bracket label or caption.
- A read copies, it does not remove: show a copy (a second block that appears and moves) and leave the source in place.
- A write changes the value in place: use `flip` with the new text; the slot and its label stay put.
- Use `arc` on moves that pass over other objects. Swaps use `swap`.
- Camera moves are for focus, not decoration: 1.2-2s, `inOutCubic`, and return to a readable front view before any calculation.
- Captions are markers: put the caption step right before the steps it narrates; they start together. A newer caption replaces the older one.

## Analogy catalog
array → numbered lockers, or one memory block of equal tiles · stack → plates (push/pop at the top only) · queue → people in a line (enqueue at the back, dequeue at the front) · linked list → treasure-hunt clues (each node points to the next; insert by re-pointing two arrows) · hash table → lockers plus a "hash machine" that picks the locker · binary search → guessing a number, halving the range with lo/mid/hi pointers · tree → family tree (nodes + arrows) · graph → cities and roads · recursion → nested boxes · sorting → reorder tiles with swaps, compare in yellow.

## Matching a reference image
1. Inventory it: each kind of object and its count, colors (estimate hex), text on objects, background, lighting, camera angle (front-on, three-quarter, top-down), proportions (tile depth vs width, gaps).
2. Map to primitives: numbered cubes → block (flat tiles: size [1.25, 1.25, 0.5]); bordered box with a caption in its edge → frame; curly brace with text → bracket; metal cabinets → locker; circles → node; arrows → arrow; loose words → text.
3. Match the camera: front-on → position [0, y, d], lookAt [0, y, 0]; three-quarter → shift x by ±4-6 and look at the center; top-down board → lay blocks flat with rotation [-90, 0, 0] and put the camera above, e.g. [0, 12, 5].
4. Render with render_scene layout "frames" at the matching moment and compare with the reference. Fix proportions, spacing, colors and camera, then repeat.
5. If the image is a file, copy it into scenes/refs/ and set meta.reference = "refs/<file>" so the user can overlay it in the studio.

## Common mistakes
- Hiding objects with opacity 0: instead give them an `appear` step; an object whose first step is appear starts hidden automatically.
- Two visible objects on the same spot at t = 0 (validation warns). A copy that appears later is fine.
- `move` to another object's id uses local positions; both objects need the same parent.
- The camera's look-at point is `lookAt`; a step's `target` is always object ids.
- Forgetting holds: without a `wait` after the key action, the next beat starts before the viewer understood this one.
- Lockers are 2.2 tall and centered on their position; their plinth reaches y = -1.24, so use floorY -1.24 for lockers at y = 0.

## Bundled examples
read_scene these for complete, working patterns: `memory-block` (frame + tiles + drop-in append), `array-insertion` (slots vs values, bracket, right-to-left shift), `locker-analogy` (lockers, door opening, camera moves), `linked-list-insert` (arrows that follow nodes and re-point, pointer marker, floating diagram).

---

# Scene format reference

_Generated from `src/engine/registry.ts`; do not edit by hand._

## Document

```json
{
  "$schema": "./scene.schema.json",
  "version": 1,
  "title": "Array insertion",
  "description": "optional",
  "stage": {
    "background": "#2a2e35",
    "floor": true,
    "floorY": -1.2,
    "lighting": "studio",
    "aspect": "16:9"
  },
  "camera": {
    "position": [
      0,
      1.5,
      12
    ],
    "lookAt": [
      0,
      0,
      0
    ],
    "fov": 32
  },
  "objects": [
    "…"
  ],
  "timeline": [
    "…"
  ],
  "meta": {
    "reference": "refs/example.png"
  }
}
```

- `duration` (optional): total seconds. Default = end of the last step + 1s hold.
- `stage.lighting`: "studio" (soft key light + reflections), "soft" (flat, low contrast), "dramatic" (hard key, deep shadows).
- `stage.aspect`: "16:9" (1280×720), "9:16" (720×1280), "1:1" (960×960), "4:3" (1024×768).
- `stage.floor`: shadow-catching floor at `floorY`. Put objects' bottoms at or above it (a unit block at y=0 has its bottom at -0.5).
- `meta.reference`: optional image path (relative to scenes/) shown as an overlay in the studio for matching a reference.

## Objects

Every object: `id` (unique, letters/digits/_/-), `type`, optional `parent` (id of a group or any object; transforms become relative).

Transform properties (all types except `arrow`):

| prop | kind | default | notes |
|---|---|---|---|
| `position` | vec3 | [0,0,0] | World units, y is up. Children are relative to their parent. |
| `rotation` | vec3 | [0,0,0] | Euler angles in degrees [x, y, z]. |
| `scale` | scale | 1 | Uniform number or [x, y, z]. `by` multiplies scale. |

Properties on every type:

| prop | kind | default | notes |
|---|---|---|---|
| `opacity` | number | 1 | 0 = transparent, 1 = solid. Multiplies through children. |
| `visible` | boolean | true | Hidden objects (and their children) are not drawn. *(switches instantly)* |

### `block`

Rounded cube with text on its front face: a memory cell, array slot, stack plate, queue item.

| prop | kind | default | notes |
|---|---|---|---|
| `size` | vec3 | [1,1,1] | Width, height, depth. |
| `color` | color | "#ebe7dc" | Body color. |
| `text` | string | "" | Text printed on the front face, e.g. a value. *(switches instantly)* |
| `textColor` | color | "#262a31" | Front-face text color. |
| `textSize` | number | 0.5 | Text height as a fraction of the block height. |
| `font` | "sans" \| "mono" \| "condensed" | "sans" | Typeface for all block text. condensed = tall numerals like stencilled locker numbers. *(switches instantly)* |
| `label` | string | "" | Small text floating above the block, e.g. an index. *(switches instantly)* |
| `sublabel` | string | "" | Small text below the block, e.g. a memory address. *(switches instantly)* |
| `labelColor` | color | "#9aa3b0" | Color of label and sublabel. |
| `radius` | number | 0.08 | Corner rounding, in world units. |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |

### `locker`

Metal locker with a hinged door, number plate, handle and vents. `open` swings the door; `contents` shows an item inside.

| prop | kind | default | notes |
|---|---|---|---|
| `size` | vec3 | [0.9,2.2,0.8] | Width, height, depth. |
| `color` | color | "#3a3f47" | Paint color. |
| `number` | string | "" | Number printed on the door, e.g. "01". *(switches instantly)* |
| `numberColor` | color | "#e4e4e4" | Door number color. |
| `open` | number | 0 | Door swing, 0 = closed, 1 = fully open. |
| `contents` | string | "" | Text on an item stored inside (visible when open). Empty = empty locker. *(switches instantly)* |
| `contentsColor` | color | "#ebe7dc" | Color of the stored item. |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |

### `frame`

Flat rounded outline with a label set into the top edge, like a "MEMORY BLOCK" border. Lies in the XY plane.

| prop | kind | default | notes |
|---|---|---|---|
| `size` | vec2 | [6,2] | Width and height. |
| `color` | color | "#d9d4c7" | Line and label color. |
| `label` | string | "" | Label in the top-left gap of the outline. *(switches instantly)* |
| `labelSize` | number | 0.3 | Label text height. |
| `thickness` | number | 0.03 | Line radius. |
| `radius` | number | 0.15 | Corner radius. |

### `text`

Free-standing text: headings, annotations, index or address labels.

| prop | kind | default | notes |
|---|---|---|---|
| `text` | string | "Text" | Content. Use \n for new lines. *(switches instantly)* |
| `size` | number | 0.4 | Font size (em height) in world units. |
| `color` | color | "#f2efe8" | Text color. |
| `weight` | number | 700 | Font weight 300-900. *(switches instantly)* |
| `font` | "sans" \| "mono" \| "condensed" | "sans" | Typeface. *(switches instantly)* |
| `align` | "left" \| "center" \| "right" | "center" | Horizontal anchor at `position`. *(switches instantly)* |
| `billboard` | boolean | false | Always face the camera. *(switches instantly)* |

### `code`

Code and variable panel for synchronized algorithm traces. Animate activeLine and variables with `set` or `to` steps.

| prop | kind | default | notes |
|---|---|---|---|
| `size` | vec2 | [5,3.4] | Panel width and height. |
| `code` | string | "for i = n - 1 down to index:\\n  a[i + 1] = a[i]" | Code lines separated by \n. *(switches instantly)* |
| `activeLine` | number | 0 | Zero-based highlighted line; use -1 for no highlight. *(switches instantly)* |
| `variables` | string | "i = 4" | Variable values shown below the code. *(switches instantly)* |
| `color` | color | "#171a1f" | Panel background. |
| `textColor` | color | "#e9eaec" | Code text color. |
| `highlightColor` | color | "#e8603c" | Active-line highlight color. |
| `variableColor` | color | "#e8c35a" | Variable text color. |
| `fontSize` | number | 0.28 | Code text height. |

### `arrow`

Tube arrow between two anchors. An anchor is a point [x,y,z], an object id, or {"id","offset"}. Endpoints follow moving objects. Lives in world space.

| prop | kind | default | notes |
|---|---|---|---|
| `from` | anchor | [-1,0,0] | Start anchor. |
| `to` | anchor | [1,0,0] | End anchor (arrowhead). Animate `to` to re-point it. |
| `color` | color | "#e8603c" | Color. |
| `thickness` | number | 0.035 | Shaft radius. |
| `bend` | number | 0 | Arc height of the curve (0 = straight, 1 = hops over neighbors). |
| `gap` | number | 0 | Pull both ends back by this distance, e.g. 0.6 to stop at a block surface. |
| `headSize` | number | 0.16 | Arrowhead length. |
| `progress` | number | 1 | How much is drawn, 0-1. `draw` animates it. |

### `bracket`

Curly brace spanning `width`, with a label at its tip. Groups a range, e.g. "elements that must shift".

| prop | kind | default | notes |
|---|---|---|---|
| `width` | number | 4 | Span along x. |
| `height` | number | 0.4 | Brace depth. |
| `direction` | "up" \| "down" | "up" | Which way the tip and label point. *(switches instantly)* |
| `color` | color | "#e8603c" | Line color. |
| `thickness` | number | 0.035 | Line radius. |
| `label` | string | "" | Text at the tip. *(switches instantly)* |
| `labelSize` | number | 0.4 | Label height. |
| `labelColor` | color | "#e8603c" | Label color. |

### `pointer`

Downward cone marker with a label above it: an index variable (i, lo, mid, head, top). Tip sits at `position`.

| prop | kind | default | notes |
|---|---|---|---|
| `text` | string | "" | Label, e.g. "i" or "head". *(switches instantly)* |
| `color` | color | "#e8603c" | Cone color. |
| `textColor` | color | "#f2efe8" | Label color. |
| `size` | number | 0.3 | Cone height. |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |

### `node`

Sphere with a camera-facing label: tree, graph and linked-list nodes.

| prop | kind | default | notes |
|---|---|---|---|
| `radius` | number | 0.5 | Sphere radius. |
| `color` | color | "#ebe7dc" | Color. |
| `text` | string | "" | Label. *(switches instantly)* |
| `textColor` | color | "#262a31" | Label color. |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |

### `shape`

Plain geometry for props and backdrops.

| prop | kind | default | notes |
|---|---|---|---|
| `shape` | "box" \| "sphere" \| "cylinder" \| "cone" \| "capsule" \| "torus" \| "plane" | "box" | Geometry. *(switches instantly)* |
| `size` | vec3 | [1,1,1] | Bounding size [x, y, z]. |
| `color` | color | "#8a93a3" | Color. |
| `roughness` | number | 0.6 | Surface roughness 0-1. |
| `metalness` | number | 0 | Metalness 0-1. |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |

### `group`

Invisible container. Set `parent` on children to move, fade or scale them together.

No extra properties.

The camera is not an object, but `to`/`by`/`set` steps can target `"camera"` with props `position`, `lookAt`, `fov`.

## Timeline

The timeline is an ordered list of steps: `{ "do": "<verb>", "target": "id" | ["id", …], …params }`.

Parameters on every step:

| param | kind | default | notes |
|---|---|---|---|
| `id` | string |  | Stable editor identifier for this step. Optional in hand-authored files. |
| `at` | string |  | When to start. Omit = when the previous step ends. Number = absolute seconds. "<" = with the previous step, "<+0.2" = 0.2s after it starts, ">" / ">+0.3" = after it ends, "+=0.5" = 0.5s after everything so far, "label" / "label+0.5". |
| `duration` | number |  | Seconds per target. Defaults per verb. |
| `ease` | "linear" \| "inQuad" \| "outQuad" \| "inOutQuad" \| "inCubic" \| "outCubic" \| "inOutCubic" \| "inOutSine" \| "outBack" \| "inOutBack" \| "outBounce" \| "outElastic" |  | Easing curve. |
| `target` | string |  | Object id or list of ids. |
| `stagger` | number |  | With several targets: seconds between each target starting. |
| `staggerFrom` | "start" \| "end" \| "center" |  | Stagger order. |
| `repeat` | number |  | Run the step this many times back to back, e.g. keep spinning (whole number, default 1). |
| `yoyo` | boolean |  | With repeat: every second run goes back to where the step started (bounce, swing, blink). |
| `note` | string |  | Narration cue shown in the studio timeline. |

### Timing

- Steps run **one after another** by default: a step with no `at` starts when the previous step ends.
- `"at": "<"` runs a step **together with** the previous one; `"<+0.1"` starts 0.1s after it started.
- `"at": ">+0.4"` leaves a 0.4s pause after the previous step. `"+=0.5"` = 0.5s after everything so far.
- `"at": 3.2` is an absolute time; `"at": "shift+0.5"` is relative to a `label` step named "shift".
- `caption` and `label` are markers that take no time: the next step starts with the marker (or when the previous step ends, if that is later). Give a caption a delay (`"at": ">+0.5"`) and the following steps start with it.
- A newer caption at the same screen position replaces the older one, so captions can be written back to back.
- `stagger` spreads one step over several targets; a step's total length is `duration × repeat + stagger × (targets − 1)`.
- `repeat` runs a step again right after itself (a `by` rotation keeps spinning); add `"yoyo": true` to alternate back and forth.
- A new animation on a property interrupts an older one still running; every step starts from the value the property has at that moment.
- `set` and text changes are instant. Colors, numbers and vectors interpolate.

### Verbs

#### `to` — Animate properties to absolute values.

Default duration 0.6s, ease inOutCubic, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `props` | props | required | Property values to reach, e.g. {"position":[1,0,0],"color":"#e8603c"}. |
| `arc` | number|vec3 |  | Bulge a position change into a hop: number = height, or [x,y,z] offset at the midpoint. |

#### `by` — Animate properties relative to their current values (adds; scale multiplies).

Default duration 0.6s, ease inOutCubic, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `props` | props | required | Deltas, e.g. {"position":[1.1,0,0]}. |
| `arc` | number|vec3 |  | Hop height or midpoint offset for position. |

#### `set` — Change properties instantly (duration is always 0).

Default duration 0s, ease linear, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `props` | props | required | Property values. |

#### `move` — Move to a point, to another object's current position, or by an offset.

Default duration 0.7s, ease inOutCubic, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `to` | vec3|id |  | Destination [x,y,z] or an object id (its position when the step starts). |
| `by` | vec3 |  | Offset instead of `to`. |
| `offset` | vec3 |  | Added to the destination when `to` is an object id. |
| `arc` | number|vec3 |  | Hop height or midpoint offset. |

#### `swap` — Two targets exchange positions; the first hops over, the second slides in front.

Default duration 0.9s, ease inOutCubic, target: exactly two ids.

| param | kind | default | notes |
|---|---|---|---|
| `arc` | number | 1.2 | Hop height. |

#### `appear` — Reveal the targets. An object whose first step is `appear` starts hidden automatically.

Default duration 0.5s, ease outCubic, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `style` | "pop" \| "fade" \| "rise" \| "drop" | "pop" | pop = grow from nothing, fade, rise = fade in moving up, drop = fall in from above with a bounce. |

#### `disappear` — Hide the targets. Other properties are restored once hidden, so a later `appear` works.

Default duration 0.4s, ease inCubic, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `style` | "fade" \| "shrink" \| "sink" | "fade" | fade, shrink, or sink. |

#### `highlight` — Tint the targets (color + glow). Stays until `unhighlight`, unless `hold` is set.

Default duration 0.3s, ease outCubic, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `color` | color | "#e8603c" | Highlight color. |
| `glow` | number | 0.25 | Glow 0-1. |
| `hold` | number |  | If set, return to the previous look after this many seconds. |

#### `unhighlight` — Return color and glow to the object's defined values.

Default duration 0.3s, ease outCubic, target: required.

#### `pulse` — Briefly grow and settle back to draw attention.

Default duration 0.5s, ease inOutSine, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `amount` | number | 0.15 | Extra scale at the peak. |

#### `shake` — Horizontal shake, e.g. for an invalid index.

Default duration 0.5s, ease linear, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `amount` | number | 0.12 | Amplitude in world units. |

#### `flip` — Full flip around the x axis; `text` changes at the halfway point (a write).

Default duration 0.8s, ease inOutCubic, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `text` | string |  | New text shown after the flip. |

#### `open` — Swing locker doors open.

Default duration 0.8s, ease inOutCubic, target: required.

#### `close` — Swing locker doors closed.

Default duration 0.6s, ease inOutCubic, target: required.

#### `draw` — Draw arrows from start to end. An arrow whose first step is `draw` starts undrawn.

Default duration 0.6s, ease inOutCubic, target: required.

#### `camera` — Move the camera. Give any of position, lookAt, fov.

Default duration 1.2s, ease inOutCubic, no target.

| param | kind | default | notes |
|---|---|---|---|
| `position` | vec3 |  | New camera position. |
| `lookAt` | vec3 |  | New look-at point. |
| `fov` | number |  | New field of view. |

#### `orbit` — Circle the camera around its lookAt point.

Default duration 3s, ease inOutSine, no target.

| param | kind | default | notes |
|---|---|---|---|
| `degrees` | number | required | Angle around the vertical axis; positive = counter-clockwise from above. |

#### `caption` — On-screen text over the scene. Marker step: the next step starts with it. A newer caption at the same position replaces it.

Default duration 2.5s, ease linear, no target.

| param | kind | default | notes |
|---|---|---|---|
| `text` | string | required | Caption text. |
| `style` | "caption" \| "title" | "caption" | caption = subtitle bar, title = large heading. |
| `position` | "bottom" \| "top" \| "center" | "bottom" | Screen placement. |

#### `wait` — Hold for `duration` seconds before the next sequential step.

Default duration 1s, ease linear, no target.

#### `label` — Name this moment so later steps can use it in `at`, e.g. "at": "shift+0.5". Marker step.

Default duration 0s, ease linear, no target.

| param | kind | default | notes |
|---|---|---|---|
| `name` | string | required | Label name. |

## Eases

`linear`, `inQuad`, `outQuad`, `inOutQuad`, `inCubic`, `outCubic`, `inOutCubic`, `inOutSine`, `outBack`, `inOutBack`, `outBounce`, `outElastic`

## Default palette

| role | hex |
|---|---|
| background | `#2a2e35` |
| tile | `#ebe7dc` |
| ink | `#262a31` |
| locker | `#3a3f47` |
| line | `#d9d4c7` |
| paper | `#f2efe8` |
| muted | `#9aa3b0` |
| accent | `#e8603c` |
| accentSoft | `#f0a58a` |
| blue | `#5b9bd5` |
| green | `#5fb38a` |
| yellow | `#e8c35a` |
| purple | `#a58bd8` |
