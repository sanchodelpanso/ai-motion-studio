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

## Modeling: anything the teaching primitives do not cover
A robot, a car, a lamp, a tree, a hard drive, a CPU die: build it as 4-20 named parts under one `group`, not as one big mesh. Parts are easy to name in a caption, move on their own and fix one at a time. Pick the simplest type that says what the part is:

| type | you write | use it for |
|---|---|---|
| `shape` | one of 13 built-in solids, sized `[x, y, z]` | most parts: bodies, limbs, panels, wheels, bolts, planets |
| `extrude` | a flat outline `[[x, y], …]` (+ holes), given `depth` | stars, arrows, signs, plates, fins, wings, any silhouette |
| `lathe` | a `[radius, y]` profile spun around y | bottles, cups, wheels, tyres, columns, knobs, domes, nozzles |
| `tube` | a `[x, y, z]` path swept with a `radius` | cables, pipes, rails, arms, legs, branches, curved links |
| `mesh` | `vertices` plus `faces` of 3+ indices | crystals, low-poly rocks, angular shells — nothing simpler fits |

Rules that decide whether a model reads:

- **Orientation.** cylinder, cone (tip toward +y) and capsule stand along y; torus, ring and plane lie in the XY plane facing +z; `extrude` builds its outline in XY and thickens along z; `lathe` spins around y. Rotate the part, or the group, to point it elsewhere.
- **Local coordinates.** A child's `position` is relative to its parent, so build each part around its own origin and place it with `position`.
- **Pivots.** To swing a part (an arm, a door, a wheel), put a `group` at the joint, put the part inside it offset from that origin, and rotate the group. A part rotates around its own origin, never around a point you name.
- **Sizes meet.** A lathe pedestal ending at y = -0.45 and a torso whose bottom edge is at -0.45 touch exactly; `extrude` measures exactly its outline × `depth`, bevel included, so parts butt together.
- **Point order.** List outline points in order around the shape (either direction) and lathe profiles bottom to top. Winding is repaired for you: a mesh face, a reversed outline or an upside-down profile still comes out facing the right way.
- **Openings.** Geometry you can see into is drawn two-sided automatically: a lathe that does not start and end at radius 0, a tube with `"caps": "none"`, a mesh with gaps, a partial `sweep`.
- **Smooth or faceted.** `"smooth": true` runs a curve through your `extrude` points or `lathe` profile, so 6-10 points make an organic shape; the curve passes through every point and bows out between them. `"flatShading": true` keeps a low-poly look; otherwise curves shade smoothly and edges sharper than 40° stay crisp.
- **Debugging.** `"wireframe": true` shows how a part is actually built. `render_scene` at two different times during a slow turn shows every side.

```json
{ "id": "bot", "type": "group", "position": [0, 0, 0] },
{ "id": "base", "type": "lathe", "parent": "bot", "profile": [[0, -1.1], [0.8, -1.1], [0.8, -1], [0.5, -0.6], [0, -0.6]], "color": "#596273", "metalness": 0.5 },
{ "id": "torso", "type": "extrude", "parent": "bot", "position": [0, 0.3, 0], "points": [[-0.8, -0.9], [0.8, -0.9], [0.95, 0.5], [0.55, 0.9], [-0.55, 0.9], [-0.95, 0.5]], "holes": [[[-0.3, -0.2], [0.3, -0.2], [0.3, 0.25], [-0.3, 0.25]]], "depth": 0.7, "color": "#5b9bd5" },
{ "id": "shoulder", "type": "group", "parent": "bot", "position": [0.95, 0.95, 0] },
{ "id": "arm", "type": "tube", "parent": "shoulder", "path": [[0, 0, 0], [0.3, -0.45, 0], [0.25, -0.95, 0.1]], "radius": 0.09, "caps": "round", "color": "#9aa3b0" }
```

Then `{ "do": "by", "target": "shoulder", "props": { "rotation": [0, 0, 120] } }` raises the arm from the shoulder, and a step on `bot` moves the whole robot.

## Visual language
- Background #2a2e35. Tiles #ebe7dc with ink #262a31. Lockers #3a3f47. Outlines and frame labels #d9d4c7.
- Accent #e8603c = the thing acted on right now. Soft accent #f0a58a = elements affected by it. Blue #5b9bd5 = read / pointer. Green #5fb38a = done / found. Yellow #e8c35a = comparing. Purple #a58bd8 = memory and addresses.
- Color signals state, never decoration: at most one accent meaning per beat, and always a second signal too (a pointer, label, bracket or caption).
- Readable text: block text is half the block height by default; annotation text ≥ 0.3 units; captions ≤ 90 characters. Numbers read best in blocks; words read best in captions and text objects.
- Lighting "studio" for most scenes; "dramatic" for a reveal; "soft" for dense diagrams.

## Pictures: photos, textures and mosaics
Pictures live in scenes/ (list_images shows them with their pixel sizes); the user's style references are there too, in refs/, so a scene can show the very photo it was given. Three ways to use one, each with `crop` ([[left, top], [right, bottom]] as fractions) to take part of it:
- `image`: the picture on a flat plane facing +z, its height from its own proportions. A photo as the backdrop of an opening shot (`lit: false` keeps its exact colors, and a front-on camera filling the frame with it reads as the photo itself), a painting inside a modeled frame, a poster on a wall, a phone screen.
- `texture` on a shape, extrude, lathe or tube: the picture wrapped onto a part, with `color: "#ffffff"` so it is not tinted. A canvas in its frame, a label on a bottle, wood on a crate.
- `mosaic`: the picture sampled into cols × rows tiles: an image as the grid of numbers a computer stores. Animate `pixelate` from 0 (the smooth picture) to 1 (raised tiles) to turn a picture into its pixels; `tone: "grey"` and `values: true` print each pixel's 0-255 brightness on its tile. To lift cells out (a row read as an array), list them in `hidden` and put blocks exactly where they were, using the cell formula in the reference, then move the blocks. `dim` pushes the rest of the mosaic back.
- Photo to pixels in one continuous shot: an `image` of the whole photo, and a `mosaic` of the same file with `crop` set to the part that turns into tiles, sized and placed exactly over that part of the image (its width is the crop's share of the image width), a hair in front of it. The mosaic at `pixelate` 0 is invisible against the photo; animating it to 1 turns just that part into tiles.

## Finish: from diagram to photograph
The finish is what makes a shot look filmed rather than drawn. It is off by default; turn it on for any shot that should feel like motion design rather than a diagram.
- A tactile, physical look: `stage.ao` 0.7-1 (surfaces darken where they meet, things sit on each other), `stage.shadowSoftness` 0.4-0.6 (a large soft key light), `stage.vignette` 0.3, `stage.grain` 0.2.
- Depth of field leads the eye: `camera.aperture` 0.3-0.6 and `camera.focus` on the object the narration is about, e.g. `"focus": "row"`; everything nearer or farther softens. Keep anything the viewer must read in focus. Captions are never blurred.
- A focus pull moves attention without moving the camera: `{ "do": "camera", "focus": "slot4", "duration": 0.8 }`. Focus on an object id follows it while it moves.
- A tabletop or macro look: the camera low over a surface (looking 25-40° down), a narrow `fov` (20-30), aperture 0.5 and focus on the hero object, so the surface falls off softly in front and behind.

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
2. Map to primitives: numbered cubes → block (flat tiles: size [1.25, 1.25, 0.5]); bordered box with a caption in its edge → frame; curly brace with text → bracket; metal cabinets → locker; circles → node; arrows → arrow; loose words → text; built-in solids → shape; custom silhouette → extrude; rotational body → lathe; cable/pipe → tube; unusual low-poly form → mesh.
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
read_scene these for complete, working patterns: `memory-block` (frame + tiles + drop-in append), `array-insertion` (slots vs values, bracket, right-to-left shift), `locker-analogy` (lockers, door opening, camera moves), `linked-list-insert` (arrows that follow nodes and re-point, pointer marker, floating diagram), `procedural-modeling` (a robot: lathe, extrude with a hole and a smooth outline, tube arms on pivot groups, a quad mesh, built-in solids, all in one group).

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
- `stage.ambient`, `keyLight`, `shadowStrength`, `exposure`: multipliers on the lighting preset; 1 leaves it as it is.
- The finish, effects on the rendered frame, each 0-1 and 0 (off) by default: `stage.ao` ambient occlusion, a soft darkening where surfaces meet and contact shadows under things that rest on others (0.6-1 for tactile, physical-looking objects); `stage.shadowSoftness` blurs cast shadows into soft ones (0.3-0.7 for a large, soft key light; point lights cast no shadow while it is on); `stage.vignette` darkens the frame edges (0.2-0.5); `stage.grain` adds film grain (0.1-0.4). Together with the camera's `aperture` (depth of field) they turn a clean diagram into a photographic shot.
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

Built-in solid: the cheapest part to build a model from. Put several under a group to make machines, characters, furniture and props.

| prop | kind | default | notes |
|---|---|---|---|
| `shape` | "box" \| "roundedBox" \| "sphere" \| "cylinder" \| "cone" \| "capsule" \| "torus" \| "ring" \| "plane" \| "tetrahedron" \| "octahedron" \| "dodecahedron" \| "icosahedron" | "box" | Which solid. cylinder, cone (tip toward +y) and capsule stand along y; torus, ring and plane lie in the XY plane facing +z. *(switches instantly)* |
| `size` | vec3 | [1,1,1] | Bounding size [x, y, z], centered on `position`: diameters for sphere and polyhedra, [diameter, height, diameter] for cylinder, cone and capsule, [outer width, outer height, tube scale] for torus, [width, height, -] for ring and plane. |
| `roundness` | number | 0.12 | roundedBox only: corner radius in world units, capped at half the smallest side. |
| `innerRadius` | number | 0.58 | ring only: hole width as a fraction of the ring width. |
| `tubeRadius` | number | 0.16 | torus only: tube radius at size 1, where the outer radius is 0.5. 0.08 = thin hoop, 0.25 = fat donut. |
| `detail` | number | 0 | tetrahedron, octahedron, dodecahedron and icosahedron only: subdivision level; higher is rounder. *(switches instantly)* |
| `color` | color | "#8a93a3" | Surface color. |
| `roughness` | number | 0.6 | Surface roughness 0-1. |
| `metalness` | number | 0 | Metalness 0-1. |
| `wireframe` | boolean | false | Draw only the triangle edges, to check how the geometry is built. *(switches instantly)* |
| `flatShading` | boolean | false | Shade every triangle flat (faceted, low-poly). Off = smooth, with edges sharper than 40° kept crisp. *(switches instantly)* |
| `doubleSided` | boolean | false | Also draw back faces. Geometry you can see into (ring, plane, a lathe that is open or partly swept, an uncapped tube, a mesh with gaps) is two-sided already. *(switches instantly)* |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |
| `skin` | ["id", …] | [] | Bones that bend this part, e.g. ["spine", "neck"]. Every point of it follows the nearest of those bones automatically. A skinned part is driven by its bones, so move it by animating them (or the group they sit in), not its own position. *(switches instantly)* |
| `texture` | image | "" | A picture wrapped onto the part: a PNG, JPEG or WebP inside scenes/, e.g. "refs/wood.jpg" (list_images shows them). `color` tints it, so use "#ffffff" to show the picture as it is. *(switches instantly)* |
| `textureRepeat` | vec2 | [1,1] | How many times the picture repeats across the part, [across, up]. On an extrude it spans one world unit per repeat. |

### `extrude`

A flat outline you write yourself, given thickness: stars, arrows, signs, plates, brackets, fins, wings and any silhouette.

| prop | kind | default | notes |
|---|---|---|---|
| `points` | [[x, y], …] | [[-0.8,-0.6],[0.8,-0.6],[0.8,0.6],[-0.8,0.6]] | The outline in the local XY plane: 3-128 [x, y] points in order around the shape (either direction). It closes itself, so do not repeat the first point. |
| `holes` | [[[x, y], …], …] | [] | Cut-outs through the part: up to 16 outlines of 3-128 [x, y] points, each one fully inside `points`. |
| `depth` | number | 0.35 | Total thickness along local z, centered on z = 0, so the faces sit at ±depth/2. |
| `bevel` | number | 0.04 | Rounds the edges by this much, inset so the part still measures exactly `points` × `depth`. 0 = sharp. Keep it under half the thinnest part of the outline. |
| `bevelSegments` | number | 2 | Bevel subdivisions, 1-8. *(switches instantly)* |
| `smooth` | boolean | false | Run a smooth curve through the points instead of straight edges: 6-10 points then make a leaf, a heart, a blob or a rounded plate. *(switches instantly)* |
| `curveSegments` | number | 8 | With `smooth`: samples per point-to-point span, 1-32. *(switches instantly)* |
| `color` | color | "#8a93a3" | Surface color. |
| `roughness` | number | 0.6 | Surface roughness 0-1. |
| `metalness` | number | 0 | Metalness 0-1. |
| `wireframe` | boolean | false | Draw only the triangle edges, to check how the geometry is built. *(switches instantly)* |
| `flatShading` | boolean | false | Shade every triangle flat (faceted, low-poly). Off = smooth, with edges sharper than 40° kept crisp. *(switches instantly)* |
| `doubleSided` | boolean | false | Also draw back faces. Geometry you can see into (ring, plane, a lathe that is open or partly swept, an uncapped tube, a mesh with gaps) is two-sided already. *(switches instantly)* |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |
| `skin` | ["id", …] | [] | Bones that bend this part, e.g. ["spine", "neck"]. Every point of it follows the nearest of those bones automatically. A skinned part is driven by its bones, so move it by animating them (or the group they sit in), not its own position. *(switches instantly)* |
| `texture` | image | "" | A picture wrapped onto the part: a PNG, JPEG or WebP inside scenes/, e.g. "refs/wood.jpg" (list_images shows them). `color` tints it, so use "#ffffff" to show the picture as it is. *(switches instantly)* |
| `textureRepeat` | vec2 | [1,1] | How many times the picture repeats across the part, [across, up]. On an extrude it spans one world unit per repeat. |

### `lathe`

A [radius, y] profile spun around the y axis: bottles, bowls, cups, wheels, tyres, columns, knobs, domes and rocket bodies.

| prop | kind | default | notes |
|---|---|---|---|
| `profile` | [[x, y], …] | [[0,-1],[0.55,-0.9],[0.7,0],[0.45,0.9],[0,1]] | The silhouette of one half, bottom to top: 2-128 [radius, y] points with radius ≥ 0. Start and end at radius 0 to close the solid; an end with radius > 0 leaves an opening, like a cup rim. |
| `segments` | number | 48 | Sides around the axis, 3-128. A low count is faceted on purpose, e.g. 6 for a nut. *(switches instantly)* |
| `sweep` | number | 360 | Degrees to spin, starting at +z and turning toward +x. Less than 360 leaves a cut-away. *(switches instantly)* |
| `smooth` | boolean | false | Run a smooth curve through the profile points instead of straight segments: 5-8 points then make a vase or a bottle. *(switches instantly)* |
| `curveSegments` | number | 8 | With `smooth`: samples per point-to-point span, 1-32. *(switches instantly)* |
| `color` | color | "#8a93a3" | Surface color. |
| `roughness` | number | 0.6 | Surface roughness 0-1. |
| `metalness` | number | 0 | Metalness 0-1. |
| `wireframe` | boolean | false | Draw only the triangle edges, to check how the geometry is built. *(switches instantly)* |
| `flatShading` | boolean | false | Shade every triangle flat (faceted, low-poly). Off = smooth, with edges sharper than 40° kept crisp. *(switches instantly)* |
| `doubleSided` | boolean | false | Also draw back faces. Geometry you can see into (ring, plane, a lathe that is open or partly swept, an uncapped tube, a mesh with gaps) is two-sided already. *(switches instantly)* |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |
| `skin` | ["id", …] | [] | Bones that bend this part, e.g. ["spine", "neck"]. Every point of it follows the nearest of those bones automatically. A skinned part is driven by its bones, so move it by animating them (or the group they sit in), not its own position. *(switches instantly)* |
| `texture` | image | "" | A picture wrapped onto the part: a PNG, JPEG or WebP inside scenes/, e.g. "refs/wood.jpg" (list_images shows them). `color` tints it, so use "#ffffff" to show the picture as it is. *(switches instantly)* |
| `textureRepeat` | vec2 | [1,1] | How many times the picture repeats across the part, [across, up]. On an extrude it spans one world unit per repeat. |

### `tube`

A round tube swept smoothly through your points: cables, pipes, rails, handles, arms, legs, branches, curved arrows and links.

| prop | kind | default | notes |
|---|---|---|---|
| `path` | [[x, y, z], …] | [[-1,0,0],[0,0.8,0],[1,0,0]] | 2-128 local [x, y, z] points. The tube curves through all of them, so 3-5 points draw a bend. |
| `radius` | number | 0.1 | Tube radius, the same along the whole path. |
| `segments` | number | 64 | Subdivisions along the path, 2-256. *(switches instantly)* |
| `radialSegments` | number | 12 | Sides around the tube, 3-64. *(switches instantly)* |
| `closed` | boolean | false | Join the last point back to the first, for a loop. Needs at least 3 points. *(switches instantly)* |
| `caps` | "flat" \| "round" \| "none" | "flat" | How an open tube ends: "flat" (solid rod), "round" (cable, limb, branch), "none" (hollow pipe, drawn two-sided). *(switches instantly)* |
| `color` | color | "#8a93a3" | Surface color. |
| `roughness` | number | 0.6 | Surface roughness 0-1. |
| `metalness` | number | 0 | Metalness 0-1. |
| `wireframe` | boolean | false | Draw only the triangle edges, to check how the geometry is built. *(switches instantly)* |
| `flatShading` | boolean | false | Shade every triangle flat (faceted, low-poly). Off = smooth, with edges sharper than 40° kept crisp. *(switches instantly)* |
| `doubleSided` | boolean | false | Also draw back faces. Geometry you can see into (ring, plane, a lathe that is open or partly swept, an uncapped tube, a mesh with gaps) is two-sided already. *(switches instantly)* |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |
| `skin` | ["id", …] | [] | Bones that bend this part, e.g. ["spine", "neck"]. Every point of it follows the nearest of those bones automatically. A skinned part is driven by its bones, so move it by animating them (or the group they sit in), not its own position. *(switches instantly)* |
| `texture` | image | "" | A picture wrapped onto the part: a PNG, JPEG or WebP inside scenes/, e.g. "refs/wood.jpg" (list_images shows them). `color` tints it, so use "#ffffff" to show the picture as it is. *(switches instantly)* |
| `textureRepeat` | vec2 | [1,1] | How many times the picture repeats across the part, [across, up]. On an extrude it spans one world unit per repeat. |

### `mesh`

Corner points and faces written out by hand, for a form no other type can make: crystals, low-poly rocks, angular shells. Keep it small and build the rest of the model from other parts.

| prop | kind | default | notes |
|---|---|---|---|
| `vertices` | [[x, y, z], …] | [[0,0.75,0],[-0.65,-0.5,0.55],[0.65,-0.5,0.55],[0,-0.5,-0.65]] | 3-512 local [x, y, z] corner points, in the order the faces refer to them. |
| `faces` | [[a, b, c], …] | [[0,1,2],[0,2,3],[0,3,1],[1,3,2]] | 1-1024 faces, each 3-32 zero-based vertex indices listed around one flat, convex face: triangles, quads or larger polygons. Winding is repaired automatically, so a face is never inside out. *(switches instantly)* |
| `color` | color | "#8a93a3" | Surface color. |
| `roughness` | number | 0.6 | Surface roughness 0-1. |
| `metalness` | number | 0 | Metalness 0-1. |
| `wireframe` | boolean | false | Draw only the triangle edges, to check how the geometry is built. *(switches instantly)* |
| `flatShading` | boolean | true | Shade every triangle flat (faceted, low-poly). Off = smooth, with edges sharper than 40° kept crisp. *(switches instantly)* |
| `doubleSided` | boolean | false | Also draw back faces. Geometry you can see into (ring, plane, a lathe that is open or partly swept, an uncapped tube, a mesh with gaps) is two-sided already. *(switches instantly)* |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |
| `skin` | ["id", …] | [] | Bones that bend this part, e.g. ["spine", "neck"]. Every point of it follows the nearest of those bones automatically. A skinned part is driven by its bones, so move it by animating them (or the group they sit in), not its own position. *(switches instantly)* |

### `bone`

One joint of a skeleton, drawn as nothing. Chain bones with `parent` (hip → spine → neck), name them in a part's `skin`, then rotate a bone in the timeline to bend every part skinned to it: tentacles, tails, limbs, ropes, plants, anything that bends instead of hinging.

| prop | kind | default | notes |
|---|---|---|---|
| `length` | number | 0 | How far a bone with no bone parented to it reaches along its own +y, which decides how much of the part its tip drives. 0 = as far as the bone feeding it. |

### `light`

A light placed in the scene, on top of the stage lighting: a lamp, a window, a screen, or a spot on the part being explained. It shines along its own -y, so rotate it (or the group holding it) to aim it, and animate `intensity` or `color` to switch it on, dim it, warm it or make it blink. Lights are invisible themselves - pair one with a shape that has `glow` if the source should be seen.

| prop | kind | default | notes |
|---|---|---|---|
| `kind` | "point" \| "spot" \| "directional" | "point" | point = a bulb, throwing light every way from its position. spot = a cone aimed along its own -y. directional = parallel rays from far off, like the sun: only its rotation matters, not where it sits. *(switches instantly)* |
| `color` | color | "#ffffff" | Light color. Warm (#ffd9a8) reads as a lamp or a fire, cool (#cfe4ff) as daylight or a screen. |
| `intensity` | number | 12 | Brightness. A point or spot falls off with the square of the distance, so it wants 8-60 for a lamp a few units away; a directional light does not fall off and wants 0.5-4. |
| `distance` | number | 0 | point and spot: how far the light carries before it fades out entirely. 0 = no limit. |
| `angle` | number | 40 | spot: half-angle of the cone, in degrees. |
| `penumbra` | number | 0.5 | spot: how feathered the edge of the cone is, 0 = a hard rim, 1 = all falloff. |
| `castShadow` | boolean | false | Let this light cast shadows. Each light that does costs another shadow pass, so give it to the one light that shapes the scene and leave the rest to fill. *(switches instantly)* |

### `model`

A textured 3D model from a GLB file inside scenes/ (list_meshes shows the files, with the clips each one carries). A mesh TRELLIS.2 built from a picture is one rigid piece: animate it as a whole, in a group that turns it around another pivot. A model built in Blender can also carry baked clips of its own, which `play` runs.

| prop | kind | default | notes |
|---|---|---|---|
| `src` | string | "" | GLB file inside scenes/, e.g. "models/robot.glb". *(switches instantly)* |
| `size` | vec3 | [1,1,1] | Bounding size [x, y, z] the model is fitted to, centered on position. Keep the file's proportions to avoid stretching it. |
| `color` | color | "#ffffff" | Tint multiplied into the model's own colors; white keeps them. |
| `clip` | string | "" | Name of a baked animation inside the GLB (a rigged walk, a lid opening, gears turning). Empty = the model holds its rest pose. `play` sets this and runs it. *(switches instantly)* |
| `clipTime` | number | 0 | How far into `clip` the model is posed, in the clip's own seconds. The pose is read from time alone, so animating this scrubs the clip; past its end it loops. |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |

### `image`

A picture on a flat plane facing +z: a photo, a painting in its frame, a poster, a screen. Its height follows the picture's own proportions unless you give both sizes. It is lit like a print; `lit: false` shows its exact colors, like a screen.

| prop | kind | default | notes |
|---|---|---|---|
| `src` | image | "" | The picture: a PNG, JPEG or WebP inside scenes/, e.g. "refs/mona-lisa.jpg" (list_images shows them, with their pixel sizes). *(switches instantly)* |
| `width` | number | 2 | Width in world units. |
| `height` | number | 0 | Height in world units. 0 keeps the picture's proportions. |
| `crop` | [[x, y], …] | [[0,0],[1,1]] | The part of the picture to use: [[left, top], [right, bottom]] as fractions of its width and height, so [[0, 0], [1, 1]] is all of it. Crop a painting out of a photo of its gallery, or a face out of a portrait. *(switches instantly)* |
| `fit` | "cover" \| "contain" \| "stretch" | "cover" | With both width and height: "cover" fills the plane and crops the picture, "contain" shows all of it inside the plane, "stretch" distorts it to the plane. *(switches instantly)* |
| `lit` | boolean | true | Lit by the scene like a printed picture. false shows its exact colors, like a screen or a projection. *(switches instantly)* |
| `color` | color | "#ffffff" | Tint multiplied into the picture; white keeps it. |
| `roughness` | number | 0.85 | Surface roughness 0-1: 0.85 is matte paper or canvas, 0.2 a glossy print. |
| `glow` | number | 0 | Emissive boost in the object color, 0-1. `highlight` animates it. |

### `mosaic`

A picture made of tiles: the picture sampled into cols × rows cells, each one a rounded tile colored like its pixel, facing +z. This is the image a computer stores, made physical. `pixelate` animates from the smooth picture (0) to raised, separate tiles (1). Cell (row r, column c), counted from the top left, sits at x = (c - (cols - 1) / 2) × pitch, y = ((rows - 1) / 2 - r) × pitch in the mosaic's own space, where pitch = width / cols; its face is at z = depth × pitch / 2 once pixelated.

| prop | kind | default | notes |
|---|---|---|---|
| `src` | image | "" | The picture: a PNG, JPEG or WebP inside scenes/, e.g. "refs/mona-lisa.jpg" (list_images shows them). *(switches instantly)* |
| `crop` | [[x, y], …] | [[0,0],[1,1]] | The part of the picture to use: [[left, top], [right, bottom]] as fractions of its width and height, so [[0, 0], [1, 1]] is all of it. Crop a painting out of a photo of its gallery, or a face out of a portrait. *(switches instantly)* |
| `cols` | number | 24 | Tiles across, 1-240. *(switches instantly)* |
| `rows` | number | 0 | Tiles down, 1-240. 0 keeps the picture's proportions. cols × rows is at most 20000. *(switches instantly)* |
| `width` | number | 6 | Width in world units; the height follows from rows. |
| `pixelate` | number | 1 | 0 = the smooth picture; 0.5 = flat pixels; 1 = raised, separate tiles. Animate it to turn the picture into its pixels. |
| `tone` | "color" \| "grey" | "color" | Tile color: "color" is the pixel's color, "grey" its brightness, as a grayscale image stores it. *(switches instantly)* |
| `values` | boolean | false | Print each tile's brightness, 0-255, on it: dark digits on light tiles, light on dark. *(switches instantly)* |
| `depth` | number | 0.3 | Tile thickness as a share of the pitch. |
| `gap` | number | 0.08 | Space between tiles as a share of the pitch. |
| `radius` | number | 0.12 | Corner rounding as a share of the pitch. |
| `hidden` | cells | [] | Cells left empty, as [row, col] pairs, so separate blocks can stand in for them: a row lifted out, a highlighted pixel. Up to 4096. *(switches instantly)* |
| `dim` | number | 0 | Darkens every tile, 0-1, to push the mosaic back behind what is in front of it. |
| `roughness` | number | 0.7 | Surface roughness 0-1. |

### `group`

Invisible container. Set `parent` on children to move, fade or scale them together.

No extra properties.

### The camera

The camera is not an object. Its settings (`camera` in the document) are below; the `camera` step animates any of them, and `to`/`by`/`set` steps can target `"camera"` with the same props. Depth of field: `aperture` sets how shallow it is and `focus` what stays sharp; give `focus` an object id to keep a moving object sharp, and animate it for a focus pull.

| prop | kind | default | notes |
|---|---|---|---|
| `position` | vec3 | [0,1.5,12] | Camera location. |
| `lookAt` | vec3 | [0,0,0] | Point the camera looks at. |
| `fov` | number | 32 | Vertical field of view in degrees. |
| `aperture` | number | 0 | Depth of field, 0-1: 0 keeps everything sharp; 0.2 softens what is far from the focus; 0.6 is a shallow macro look. Blur grows with distance from the focus, relative to how far away the focus is. |
| `focus` | anchor | null | What stays sharp: a point, an object id (focus follows it as it moves), or {"id", "offset"}. Left out, the camera focuses on its lookAt point. Animate it for a focus pull. |

## Timeline

The timeline is an ordered list of steps: `{ "do": "<verb>", "target": "id" | ["id", …], …params }`.

Parameters on every step:

| param | kind | default | notes |
|---|---|---|---|
| `id` | string |  | Stable editor identifier for this step. Optional in hand-authored files. |
| `at` | string |  | When to start. Omit = when the previous step ends. Number = absolute seconds. "<" = with the previous step, "<+0.2" = 0.2s after it starts, ">" / ">+0.3" = after it ends, "+=0.5" = 0.5s after everything so far, "label" / "label+0.5". |
| `duration` | number |  | Seconds per target. Defaults per verb. |
| `ease` | "linear" \| "inQuad" \| "outQuad" \| "inOutQuad" \| "inCubic" \| "outCubic" \| "inOutCubic" \| "inOutSine" \| "outBack" \| "inOutBack" \| "outBounce" \| "outElastic" \| "springSmooth" \| "springSnappy" \| "springBouncy" |  | Easing curve. |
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

#### `camera` — Move the camera. Give any of position, lookAt, fov, aperture, focus.

Default duration 1.2s, ease inOutCubic, no target.

| param | kind | default | notes |
|---|---|---|---|
| `position` | vec3 |  | New camera position. |
| `lookAt` | vec3 |  | New look-at point. |
| `fov` | number |  | New field of view. |
| `aperture` | number |  | New depth of field, 0-1. |
| `focus` | vec3|id |  | New focus: a point or an object id. A focus pull. |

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

#### `play` — Run a model's own baked animation (a clip inside its GLB). `duration` is how long it runs in scene seconds, so give the clip's own length for natural speed, and `repeat` to loop it. Only a `model` has clips; everything else is animated with `to`, `by` and `move`.

Default duration 2s, ease linear, target: required.

| param | kind | default | notes |
|---|---|---|---|
| `clip` | string |  | Clip name as the file spells it. Left out, the model's first clip runs. |
| `from` | number | 0 | Second of the clip to start at. |
| `speed` | number | 1 | How much clip time passes per scene second: 2 runs it at double speed, 0.5 in slow motion, -1 backwards. |

#### `wait` — Hold for `duration` seconds before the next sequential step.

Default duration 1s, ease linear, no target.

#### `label` — Name this moment so later steps can use it in `at`, e.g. "at": "shift+0.5". Marker step.

Default duration 0s, ease linear, no target.

| param | kind | default | notes |
|---|---|---|---|
| `name` | string | required | Label name. |

## Eases

`linear`, `inQuad`, `outQuad`, `inOutQuad`, `inCubic`, `outCubic`, `inOutCubic`, `inOutSine`, `outBack`, `inOutBack`, `outBounce`, `outElastic`, `springSmooth`, `springSnappy`, `springBouncy`

The `spring…` eases are a physical spring fitted to the step's duration, settling exactly as it ends: `springSmooth` never overshoots, `springSnappy` overshoots a little, `springBouncy` bounces.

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
