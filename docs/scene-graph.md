# Scene graph: scenes, looks and motion as one node tree

Started 2026-10-10. Replaces the scene2d v1 work (semantic layer, archetypes, token skins), which the user judged far
from production use. The goal: **rewrite the whole looks library** (40 look versions, 241 scenes, today raw canvas
code) into node trees that render the same frames, so every scene, every look and every new video is data a model
can write and edit, a person can inspect, and a WebGL renderer can draw later.

## What is wrong with what we have

A look today is a `style` (palette, ~15 KB of drawing helpers) and scenes written as `draw(c, s, d)`: immediate-mode
canvas code where every frame recomputes every position, pop-in, flight arc, squash, bob and draw order from the time
`s`. Nothing in it can be addressed (there is no "the third band"), reused (each look rewrites `isoBox`, `server`,
`callout`), retimed (timing is literals inside expressions) or drawn by another renderer.

## The model: entities and components

A scene is **one tree of entities**. Everything on screen is an entity — and so is everything that moves it.

- An entity has an `id`, a place in the tree, and **components**: what it is (a primitive shape, a prefab instance,
  a camera, a clip), where it is (`at`, `ground`, `scale`, `rotate`, `space`, `layer`), how it looks (`material`,
  `style`, `shadow`), and how it moves (`anim`).
- **Animation is entities and components.** An `anim` component on an entity moves that entity (`pop`, `move`,
  `keys`, `bob`, `land`…). A **clip** entity is an animation that lives in the tree on its own: it targets other
  entities by id, has a start, a stagger, child clips — so "the three shards pop in, 0.1 s apart" is one named,
  retimable, editable thing, not three literals scattered in code.
- The **background** is a subtree too (the look's grid, its drifting panels), and so is the **camera** (an entity
  with keys).

### Spaces and the camera

One world, one camera. World coordinates are `[x, y, z]`; the camera projects them to the 1600 × 900 frame:

| Projection | World → screen | Depth (draw order) |
|---|---|---|
| `flat` | `(x, y − z)` | tree order |
| `iso` | `x·(0.866, 0.5) + y·(−0.866, 0.5) + z·(0, −1)` | `x + y`, back to front |
| `perspective` | later | distance |

`ground: [px, py]` places an entity whose ground point lands on that frame pixel (the inverse projection), which is
how the originals place things. A camera may declare its look's projection cheats as data: `circle: [1, 0.5]` draws a
ground circle of radius r as an ellipse r × r/2, as the isometric looks do. `space: 'plane'` is the picture plane under
the camera (callouts, leaders); `space: 'screen'` is fixed to the frame (titles, HUD).

### Primitives (the renderer's whole vocabulary)

`rect` (rounded), `circle`, `ellipse` (whole, front half, back half), `poly`, `line` (polyline with draw-on progress,
dash, cap, stroke layers), `text` (font role, size, weight, align, per-word effects), `box` (three faces), `cylinder`
(side, top), `disc`. 2D shapes lie in a `plane` (`screen`, `ground`, `front`, `side`). Paints are a colour, a palette
key (`side`), a mix (`mix(face,lit,0.55)`), or a linear gradient whose ends are given in the face's own coordinates —
so the same material shades every box the same way, as a look's helper did. A shape may cast a `shadow` (the look
says its colour, blur and opacity; the prefab says its footprint offset).

### Prefabs (the helpers, as data)

Every helper becomes a **prefab**: parameters, anchors, and a subtree of primitives and other prefabs. Values are
numbers or **expressions** over the parameters and the scene time `t`: `"r*0.24*0.62"`, `"eout(seg(p,0.85,1))"`,
`"0.5+0.5*sin(t*5)"`. Expressions are a small safe language (arithmetic, comparisons, `min max clamp lerp seg ein
eout eio bout spring smooth snappy bouncy sin cos abs floor fract hash`), not code. `repeat: {count, as}` instantiates a child per index (rack
units, slots, bands, packets); `if` shows a child conditionally. A prefab can be animated by its parameters
(`keys` on `props.p`), and exposes **anchors** (`pedestal.top`) others move to or stand on.

Prefabs live in libraries: the **shared kit** (`library/sg/kit.json`: the animatic kit's effects — flash, burst,
streaks, ring, dot, pill, tick, cross, arrow, box — inherited by every look; a look's own prefab of the same name
wins; they read the look's `kit` settings, its flat drop shadow and corner radius), **shared** prefabs (callout, leader, pipe, chip, arrow, bracket, grid, crate, server,
drum, pedestal…) and a **look's own** prefabs where the shape itself is the look's. Most of the 681 helpers in the
library today collapse into a few hundred shared prefabs whose differences are the look's materials.

**Escape hatches, in order of preference.** (1) A prefab whose `build` is code that *returns nodes* — still a tree,
still renderer-neutral. (2) A `draw` component: canvas code with declared bounds, wrapped as a prefab with parameters,
for a mark nothing else can express. Neither appears in a scene: a scene only instantiates prefabs.

### The look (a theme)

Palette; fonts and text roles; **materials** (named face treatments: `top`, `left`, `right` for boxes, `side`/`top` for
cylinders, each a paint, plus edge highlights); shadow styles; the background subtree; line manner (for sketched
looks: wobble, overshoot, weight variation, applied by the renderer to every stroke); motion defaults (pop duration,
the eases it prefers); and its prefab library.

### Motion vocabulary (anim components)

| Component | Does |
|---|---|
| `keys` | keyframes for any property (`at`, `scale`, `opacity`, `layer`, `props.*`, `camera.*`), each segment eased |
| `pop`, `fade`, `show`, `hide` | come on with an overshoot scale; fade in/out; appear/disappear at a time |
| `draw` | a progress 0→1 over a span (a line drawing on, a callout writing in) |
| `move` | to a point, a ground pixel or another entity's anchor, over a span, eased, on an `arc` |
| `land`, `shake`, `bob`, `wave` | squash on landing; a decaying shake; a sine drift on any property |
| `loop` | keys over a normalized period, repeating (pulses, blinking, flowing packets) |
| `words` | a text's words in, staggered, with highlight plates (kinetic type) |

Clips (`clip: {targets, at, stagger, anim, children}`) apply the same components to many entities, offset in time.

### Renderers

Canvas 2D now: evaluate the tree at time t (pure function of t, so seeking equals playing), resolve transforms and
anchors, project, sort by layer then depth, paint. WebGL later draws the same evaluated tree with real depth (boxes,
cylinders and ground planes are already 3D). Nothing in a scene or a look names the renderer.

## The rewrite program

1. **Engine** (`src/sg/`): format, expressions, motion, projection, primitives, prefabs, canvas renderer.
2. **Pilot, by hand**: `white-blue-isomentrics/v1` — its theme, its helpers as prefabs, and `shards-split-apart` as a
   tree — rendered beside the original at the same times. Proves the format can say a real scene at full fidelity.
3. **Converter** (Claude, `tools/sg/convert.ts <look> <version> [app…]`): per look, style → theme + prefabs, each prefab checked beside the original helper drawn
   with the same parameters; per scene, `draw(c, s, d)` → tree, checked beside the original at its beat times
   (a sheet by eye, a pixel difference as a rough guide), repaired until style and motion match.
   Headless drawing goes through `sg-render.html` (`tools/sg/frames.ts`); each scene's sheet and every round with
   its cost land in `renders/sg/<look>-<version>/`.
   Themes: `tools/sg/theme.ts <look> <version>` — the style as palette, fonts, camera, materials, background and
   overlay, and each helper as a prefab with specimens (the original call beside the prefab, at start, midway, end
   and per state; a specimen drawing where its original draws nothing, or the reverse, is a problem found from the
   frames). The whole library: `tools/sg/batch.ts [--looks …] [--budget N]` — look by look, theme then scenes,
   skipping what is done, waiting out session limits; state in `renders/sg/batch.json`. After an engine change,
   `tools/sg/sheets.ts <look> <version>` draws every rewrite of a look beside its original again.
4. **Review**: a Rewrite workspace on `/scene2d-studio.html`: every look's scenes by review, original and rewrite side
   by side with a scrubber, and per scene: Accept, or Revise with note (`convert.ts <look> <version> <app> --note`,
   a new version beside the old; reviews in `library/sg/looks/<look>/review.json`, API `tools/vite-sg.ts`).
5. The rewritten library becomes the looks library; the raw code is kept as each scene's reference.

Measured by: the rewrite matches the original in **style, motion and quality**, judged by eye on frames at the
scene's beat times and in playback — not pixel equality, which neither a model's conversion nor a regenerated look
would reproduce anyway (a pixel difference is shown only as a rough guide to where they part). Also: every entity
addressable by id, no code in any scene, prefab count against helper count.
