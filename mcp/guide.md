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
