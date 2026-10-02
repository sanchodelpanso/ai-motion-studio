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
