# Experimental WebGL look renderer: preserve the drawing, add spatial cameras

Status: design proposal, reviewed against the working tree on 2026-10-04. This document defines the experiment; it does not start implementation or migrate existing work. The library/version/application/family/projection totals below were rechecked. Detailed API/helper counts are retained from the original scan, not independently reproduced during this review.

**Goal:** make the existing 2D/2.5D art direction work with real depth, occlusion and camera rotation, while matching the current Canvas frames at their original view. New angles must retain the same visual language. An agent authors a small scene format backed by maintained geometry and material libraries.

**Scope decision:** the looks library is the primary benchmark. Match the existing Canvas applications of pinned library versions in the experimental renderer. Storyboard integration follows once library fidelity is demonstrated.

**Recommended first experiment:** reproduce `white-blue-isomentrics/v1` → `shards-split-apart`, then orbit its actual geometry. Start with orthographic projection and modest rotation, provisionally ±15° yaw and ±10° elevation from the reference view. These are initial visual review bounds, not a permanent engine restriction. Perspective and wider rotations follow as separate checks.

**DSL work starts with the experiment.** Develop the model-facing scene format and renderer together, using the same library fixtures. Each addition must be expressible in validated data, render correctly and support targeted edits. Keep the format provisional until several look families have exercised it.

The critical distinction: preserving the current *pixels at the reference camera* is a comparison task; preserving the *style at a new camera angle* is an art-direction task. New angles reveal surfaces the drawings never specified. Matching them requires authoring those surfaces, not only translating Canvas calls into shaders.

## 1. What the library contains

| | Count |
|---|---|
| Look files | 32 |
| Versions | 33 |
| Applications (stored scene drawings) | 196 (all have drawing code; this is not a fresh render verification) |
| Drawing code | about 1.0 MB of canvas JavaScript |
| Style code per version | 9–21 KB (helpers, palette, lighting recipe) |

Each version has a `spec` (the art direction) and a `sketch` (the 2D code: one `style` string shared by all applications, plus one `draw(c, s, d)` per application).

**Spec families:** realistic 12, print 12, flat 5, toon 4.
**Camera projections:** orthographic 11, isometric 13, perspective 9.
**Palette limit:** 4 to 8 inks, most often 6.

**Applications by framing:** isometric diorama 28, cutaway or cross-section 20, wide establishing 20, top-down plan 20, typography-led title card 18, screen or interface 15, 3D perspective at eye level 14, low-angle hero close-up 14, flat front-on 2D 13, chart or data graphic 13, character moment 12, macro detail 9.

## 2. Canvas usage across the 196 scenes

45 distinct canvas members are used. Most calls are path and state plumbing:

- State and paths: `save`/`restore` (1040 each), `beginPath`, `moveTo`, `lineTo`, `closePath`, `arc`, `ellipse`, `bezierCurveTo`, `quadraticCurveTo`, `rect`, `fillRect`, `strokeRect`.
- Paint: `fillStyle`, `strokeStyle`, `globalAlpha`, `lineWidth`, `lineCap`, `lineJoin`, `setLineDash`, `lineDashOffset`, `fill`, `stroke`.
- Gradients: `createLinearGradient` (41), `createRadialGradient` (24).
- Transform and clip: `translate`, `scale`, `rotate`, `transform`, `clip`.
- Text: `fillText`, `strokeText`, `font`, `textAlign`, `textBaseline`, `letterSpacing`, `measureText`.
- Rare: `shadowBlur`/`shadowColor`/`shadowOffset*` (7 blur, 6 colour, 4 offsets), `globalCompositeOperation` (5), `filter` (1), `getTransform` (9).

This inventory describes the operations that produced a picture, not the geometry behind it. Paths need tessellation or analytic coverage; strokes need caps, joins and dashes; clips need explicit masks; compositing needs a defined blend space and layer order. Gradients may belong to an individual face, and shadows may be deliberately drawn shapes. They cannot all be replaced by global post-processing.

## 3. The style helper vocabulary

Each style defines its own helpers. Across the library there are about 237 distinct style functions. 190 of them are called from scene code. Calls are heavily long-tailed:

- Used in many looks (the reusable core): `callout` (10 looks), `slab` (10), `isoBox` (9), `chip` (7), `heading` (7), `tile` (6), `card` (6), `markerFill` (5), `hand` (5), `block` (5), `server` (5), `pipe` (4).
- Used in one or two looks (the long tail): about 150 helpers. Examples: `tracked`, `hatch`, `marker`, `inkBox`, `contour`, `cable`, `clayBody`, `dropHatch`, `gpuTray`, `queryToken`.

Shared behaviour is also in every style: a palette object `P`, a `LOOK` settings object (shadow, corner radius `r`, line, font), `tint(hex, k)`, `isLight(hex)`, and a `background(c, s)`.

Scene code also uses a small set of timing and motion helpers in every scene: `seg`, `eio`, `eout`, `lerp`, `pop`, and `camera(c, s, keys)`. The camera helper only pans and zooms in 2D; that is the limit this renderer removes.

## 4. Review: keep the direction, revise the assumptions

The small declarative format, reusable parts and maintained shader library are the right direction. The original proposal underestimates these issues:

| Original assumption | Revision and consequence |
| --- | --- |
| A look is a material and post recipe | It also includes proportions, face treatment, typography, annotation layout, graphic backgrounds and deliberate projection cheats. Preserve those as first-class choices. |
| `spec` conversion is mostly mapping | Most rendering fields are prose: `shading`, `line`, `shadows`, `texture`, `type`. They do not specify executable parameters. Derive a recipe from actual style code and calibrated reference images, using the spec as guidance. |
| Canvas paths contain enough information for 3D | A projected polygon does not specify a solid, its back, its thickness or its relationship to another object. Some scenes need reconstruction and some remain intentionally flat. |
| Ink, hatch and cel shading are screen-space passes | Cel bands usually belong in surface shading. Hatching may follow object coordinates; authored seams need explicit strokes; silhouettes may combine geometry and depth/normal passes. One edge filter cannot reproduce all of these. |
| SDF text is an equivalent replacement | It can change glyph coverage, spacing and weight. Preserve the current font rasterization path first; evaluate SDF/MSDF separately. |
| Existing easing names transfer unchanged | `eio`/`eout` are easing functions; `seg` maps time to progress; `pop` is a timed operation using `bout`. These are different contracts. |
| `src/render` is wholly archived | The Studio editor is archived, but `Board.tsx` and `renderPage.ts` still use the old renderer. Keep the new experiment separate and avoid changing its defaults. |
| Convert every look first | Prove fidelity and camera movement on a few scenes before committing to a format for all 196 applications. |

Repository evidence:

- [sketches/index.ts](../src/storyboard/sketches/index.ts) renders a logical **1600 × 900** frame, compiles the generated style and drawing, and scales that frame to its target canvas.
- [animatic.ts](../src/storyboard/animatic.ts) supplies the timing helpers, 2D camera, background/transition/overlay wrapper and Canvas authoring contract. Comparing only `draw()` would miss part of the current frame.
- [look-spec.ts](../src/storyboard/look-spec.ts) preserves structured metadata with descriptive rendering fields. [library.ts](../src/looks/library.ts) keeps versioned specs and actual `sketch.style` / `sketch.scenes` separately.
- [SceneRenderer.ts](../src/render/SceneRenderer.ts) already uses Three.js, an environment, lights and Neutral tone mapping. Those defaults are not appropriate defaults for a frame-matching experiment.
- [how-computer-memory-actually-works.json](../storyboards/how-computer-memory-actually-works.json) currently selects look `muu1iqvh2yvj`, sourced from `white-blue-isomentrics/v1`, with eight produced scenes. Its style adds amber cache and teal RAM colours to the library look, explicit face gradients, projected isometric geometry and blurred polygon shadows. **Its actual drawing takes precedence over the library's two-hue prose when matching this storyboard.**

## 5. Define what “pixel to pixel” means

The target is the current crisp illustration, not a new pixel-art aesthetic. No forced pixelation or nearest-neighbour scaling.

### 5.1 Reference-view fidelity

At the original view and scene time, preserve composition, silhouettes, object sizes, overlap, face colours, gradients, strokes, shadows, text, texture and timing. Work toward pixel equality on the pinned comparison environment. Record every remaining difference; do not silently redefine the target as “roughly similar.”

Canvas and WebGL have different path coverage, antialiasing, filtering and compositing behaviour. Reconstructing geometry does not guarantee byte-identical rasterization. The project must distinguish:

- **Exact match:** all output RGBA bytes agree in the pinned environment.
- **Reviewed match:** measured differences remain, with explicit evidence and creator acceptance.
- **Unmatched:** a feature or frame still differs materially, regardless of an aggregate image score.

These statuses are reported per fixture. Passing a tolerant metric never earns the “exact” label. Cross-browser/GPU byte identity is outside the first experiment; deterministic replay is required within the recorded environment.

### 5.2 Fidelity while moving

An orbit necessarily changes pixels. Judge whether the same objects still feel drawn in the same look: palette relationships, face treatment, outline weight, shadow softness, texture scale and annotation language. Hidden surfaces must have intentional treatments. The object must not turn out to be a full-frame image or an always-facing sprite.

Use separate tests: the reference view checks correspondence; the camera sweep checks spatial construction and temporal quality. Neither substitutes for the other.

### 5.3 Representation choices

| Representation | Appropriate use | Camera consequence |
| --- | --- | --- |
| Screen graphic | Titles, flat background grids, HUD and margin callouts | Stays in frame coordinates; does not rotate. |
| Surface graphic | A label, diagram, icon or seam attached to a physical face | Projects and occludes with that face; its underlying solid supplies depth. |
| Flat world plane | An actual sheet, panel or intentionally flat illustration | Has a declared back/thickness policy; may become edge-on. |
| Shallow solid | Cards, chips, discs, RAM, pedestals, buildings | Real side and back faces; useful for the initial orbit. |
| Full solid/asset | Objects whose silhouette changes substantially around the back | Requires more modelling and a wider-angle review. |

Rasterizing text or a decorative face into a cached texture is allowed. Replaying the whole legacy scene onto a plane is useful only as a transport calibration control, and cannot count as the camera experiment. A “pure GPU path” goal must not force an early typography redesign.

## 6. Architecture and integration boundary

**Recommendation:** a new `src/look-renderer/` backend using the already installed and locked Three.js **0.186.0**. Keep scene data independent of Three.js classes. WebGL2 is the experiment's platform; WebGPU remains a later backend option, consistent with ROADMAP §30. Current Three.js `WebGLRenderer` requires WebGL2. [Three.js renderer documentation](https://threejs.org/docs/pages/WebGLRenderer.html)

```mermaid
flowchart LR
  R[Current Canvas source and frames] --> C[Reference comparison]
  A[Look recipe + scene + prefab library] --> V[Validation and compilation]
  V --> S[Sample at absolute scene time]
  S --> W[World geometry and surfaces]
  S --> G[Screen graphics and annotations]
  W --> O[Composition and output]
  G --> O
  O --> C
```

Proposed modules:

| Module | Responsibility |
| --- | --- |
| `schema.ts`, `validate.ts` | Versioned data, feature registry, actionable errors with JSON paths. |
| `compile.ts`, `prefabs/` | Resolve assets and material roles; expand assemblies to stable object IDs. |
| `sample.ts` | Pure timeline evaluation: `(compiledScene, time) → frameState`. |
| `geometry/`, `materials/` | Reusable solids, paths, strokes and reviewed shader implementations. |
| `text/`, `annotations/` | Font loading, layout, raster cache, world anchors and screen placement. |
| `passes/`, `LookRenderer.ts` | Render graph, targets, colour conversion, resize and disposal. |
| `src/look-lab/` | Proposed isolated compare page with time scrub, wipe, difference view and camera controls. |
| `experiments/webgl-looks/` | Fixture manifests, frozen source snapshots, look recipes and scene JSON. |

The initial lab can live at a new `look-lab.html` entry; it is not a replacement for the storyboard player. Reuse existing font assets and capture infrastructure where suitable, but do not route the experiment through the old scene compiler or its lighting presets.

The backend contract should support `load`, `ready`, `sample`, `render`, `resize`, `capture` and `dispose`. Preview and offline frame capture must use the same evaluator and render path. Loading waits for fonts/assets and shader readiness. Context loss produces an explicit unavailable state; restoring recreates GPU resources from compiled data.

Later integration is opt-in per scene/render artifact. Store new artifacts beside existing Canvas drawings, with explicit renderer/schema versions and input hashes. Preserve entity IDs, beat IDs, durations and scene boundary states from the explanation pipeline. The [Session 1 direction plan](session-1-quality-direction-plan.md) remains the source of narrative/timing contracts; this renderer adds spatial execution, not a second explanation planner.

## 7. Coordinates, camera and depth

### 7.1 Fixed conventions

- World: right-handed, **X right, Y up, Z toward the viewer at the front reference camera**; ground is XZ. Object sizes are `[widthX, heightY, depthZ]`, positions are centres unless a prefab explicitly exposes a base anchor.
- Screen: logical 1600 × 900, origin top-left, X right, Y down. Keep logical dimensions separate from CSS size and physical drawing-buffer pixels.
- A front orthographic camera with `viewHeight: 900` and aspect 16:9 maps one world unit to one logical pixel at zoom 1. A point on the front plane maps as `screen = [800 + x, 450 - y]`.
- An angled isometric camera needs calibrated framing. Existing per-helper scales/projection formulas must be fitted explicitly; changing to a stock camera pose is not proof of a match.
- Orthographic zoom changes `viewHeight`. Perspective uses vertical FOV in degrees; a lens in mm needs an explicit sensor convention before conversion. Isometric is an orthographic orientation, not a third projection matrix type. Orthographic object size does not depend on camera distance. [OrthographicCamera](https://threejs.org/docs/pages/OrthographicCamera.html)
- Geometry radii/thicknesses are world units. Stroke widths, annotation offsets and finish-pattern sizes declare `logical-px` or `world` units. No unqualified “3 px.”

Each scene has a **reference camera**, an authored camera track, and a separate temporary inspection camera. Scrubbing returns the authored state; “reset view” restores the reference. Inspection never rewrites a shot.

An example from the later memory-storyboard integration shows how existing helpers can retain spatial information: its `isoP` helper already takes local spatial coordinates and projects them:

```text
screenX = originX + (u - v) × 0.866 × scale
screenY = originY + (u + v) × 0.5 × scale - height × scale
```

Map its local coordinates to world `[u, height, v]`. With yaw 45° and elevation 35.2643897°, an orthographic view height of `900 / sqrt(3/2)` reproduces these axis scales at object scale 1, apart from the helper's rounded `0.866` coefficient. Keep that small discrepancy in the comparison report. Apply the helper's scale to the assembly, and recover each ground origin by intersecting the corresponding reference-camera ray with the ground plane. This preserves the intended ground placement without leaving every object on a camera-facing plane.

This is a concrete reconstruction route for `isoBox` and its attached details, not a claim that every helper is geometrically consistent. Independently drawn ellipses, shadow sweeps and screen offsets still need calibration or explicit graphic treatment.

### 7.2 Camera motion

For the first sweep use an orbit rig with `target`, `distance`, unwrapped `yawDeg` and `elevationDeg`, world-up `[0,1,0]`, and explicit orthographic view height or perspective FOV. This makes a 0→360° orbit unambiguous. Avoid the pole singularity in v0. General camera transforms can later use quaternions with slerp; interpolated Euler components are not the general rotation contract.

Perspective/orthographic switching is a shot boundary in v0. A dolly is not a zoom: moving an orthographic camera along its viewing direction does not enlarge objects. Record framing and clipping planes; fit near/far to the actual scene bounds with room for motion.

Initially review the reference view, ±15° yaw, ±10° elevation, and a combined sweep. Also inspect a wide orbit to expose missing geometry, but report it separately from the approved style range. The renderer should not silently clamp an authored move into the approved range; validation flags it for review. Full 360° art direction requires complete backs, undersides and annotation policies.

### 7.3 Occlusion is part of the style

Opaque world geometry uses depth testing/writing. Screen layers use explicit order. A surface decal needs a defined depth bias and face attachment, not a global “always on top.” Thin outlines must disappear correctly behind solids.

Do not translate Canvas draw order directly into a global `renderOrder` for world meshes: that would fail when the camera crosses to another side. Coplanar details need shared surface coordinates or deliberate offsets. Transparent solids and group fades need explicit treatment; ordinary object sorting cannot solve every overlapping transparent surface. Start with opaque solids and masked graphics, then add only the transparency required by a fixture. [Three.js transparency guide](https://threejs.org/manual/pages/transparency.html)

## 8. Preserve the look where it is actually made

### 8.1 Materials and form

Use **art-directed surface models** by default. A white top and blue side do not need physically based lighting to explain their appearance.

Initial material vocabulary:

- `solid`: exact authored fill, without lighting.
- `face-palette`: explicit colours/gradients per local face or named face group. Camera movement reveals another authored face without automatically relighting the object.
- `gradient`: specified endpoints/stops, interpolation space and coordinates (`face-uv`, `object`, or `screen`). This matters because current gradients are often written in screen coordinates.
- `soft-matte`: later, a controlled normal-based response for rounded/bevelled forms, with bounded fill/key/rim. Introduce it only for a fixture that needs it.

Resolve “left side” into a face at the reference view, then keep that assignment attached to the geometry. A view-relative gradient may be a deliberate recipe feature, but it must not silently change which physical face owns a colour. Bevel dimensions, corner radii and nonuniform proportions are shape parameters, not material settings.

### 8.2 Colour and compositing

Palette hex values and colour textures carry sRGB meaning. Light calculations and ordinary Three.js material values use Linear-sRGB; custom shaders must make their conversion explicit, and final output conversion must happen exactly once. Start with no tone mapping or automatic exposure. [Three.js colour management](https://threejs.org/manual/pages/color-management.html)

Matching existing Canvas ramps may require interpolation in encoded sRGB rather than the lighting space. Similarly, a translucent Canvas overlap may differ from linear-light blending. Calibrate small swatches first: opaque palette, two-stop gradient, alpha overlap, blurred tinted shadow and text edge. If a fixture needs Canvas-style compositing, implement an explicit display-space composition stage with well-defined inputs/outputs; do not disable colour management across the scene to make one patch look right.

Specify straight/premultiplied alpha at every texture/composition boundary. Check for dark fringes. Keep untextured interiors, stroke coverage and shadows independently inspectable.

### 8.3 Lines and texture

Separate authored contours/details, visible geometric edges and silhouettes. Use explicit stroke paths for seams, arrows and leaders. Their caps, joins, miter limit, dash length/phase and width are material features. Native `LineBasicMaterial` cannot supply the required widths/caps/joins in WebGL; evaluate expanded stroke geometry or suitable wide-line primitives. [LineBasicMaterial](https://threejs.org/docs/pages/LineBasicMaterial.html), [LineMaterial](https://threejs.org/docs/pages/LineMaterial.html)

For ink scenes, depth/normal/object-ID edges can supplement these strokes. Avoid double edges and outlines around every tessellation triangle. Do not apply an outline pass to text or backgrounds unless the recipe asks for it.

Texture anchoring is explicit: paper grain may stay in screen space; hatch may follow a face; world patterns may span multiple objects. Choose separately whether spacing stays constant in output pixels or foreshortens with the surface. Seed noise by scene/object IDs. It must not crawl with frame count or restart when seeking. A motionless hold produces identical frames unless the approved source explicitly animates its finish.

### 8.4 Shadows

Support authored shadow treatments before assuming a physical shadow map. The memory style draws the hull of a projected footprint swept down/right and blurs it. A generic contact-shadow or ambient-occlusion pass would change that appearance.

For each shadow recipe declare the caster, receiver, coordinate space, colour, opacity and softness unit. Match the reference footprint and then define its behaviour under rotation: a receiver-plane projected shadow, a view-directed graphic shadow, or a true cast shadow. These are different artistic choices. Calibrate the first on a single box before building an entire diorama.

### 8.5 Text and annotations

Start with cached Canvas text textures, using the exact font files, family, weight, size, letter spacing, line breaks, alignment and baseline of the source. Wait for the required font faces. Cache complete runs where this best preserves shaping; repaint on text/style change, not every render frame. Rasterize at the required output scale, and inspect texture filtering and subpixel placement. This approach reduces differences but does not guarantee byte equality after GPU sampling.

Every label declares one placement mode:

| Mode | Behaviour |
| --- | --- |
| `screen` | Fixed logical position and size; appropriate for a title. |
| `anchored-screen` | Screen-facing label associated with a projected world anchor; explicit offset, leader and occlusion rule. |
| `surface` | Attaches to a mesh face and participates in projection and occlusion. |
| `billboard` | World position, camera-facing orientation; explicitly requested rather than the default for all objects. |

For anchored annotations, freeze layout at the reference view first. Define what happens behind the camera, off-screen or behind another object: hide, clip, or show an intentional x-ray leader. Collision avoidance is deterministic and bounded; no automatic layout jitter during an orbit. SDF/MSDF and extruded type are later options, accepted only after comparing their typography.

## 9. Scene format: small, explicit, versioned

Keep three responsibilities separate:

1. **Look recipe:** palette roles, material/stroke/text/shadow presets, graphic background and permitted finish settings.
2. **Scene:** stable objects, transforms, anchors, references to the look, timing and camera.
3. **Prefab library:** reusable assemblies such as a memory stick, CPU package or callout. Parameters expand to reviewed primitives; a prefab is not arbitrary executable JavaScript.

A helper's frequency does not make it a renderer primitive. `cpu`, `server`, `callout` and `hand` are usually assemblies. A `pipe`, a stroked route and a carved groove are distinct constructions even if their source helpers have similar names.

### 9.1 Capability order

| Initial geometry/graphics | Add when a selected fixture needs it | Defer |
| --- | --- | --- |
| Group, box/slab, cylinder/disc, plane, explicit polyline stroke, text run | Rounded bevels, ring, rounded rectangle/pill, polygon/extrude with holes, cubic path, surface decal, reusable prefab | Arbitrary mesh imports, skeletons, particles, physical glass, general CSG |

Model a cutaway with separable parts or an open shell first. General clipping needs a cap/interior policy; merely discarding fragments leaves open surfaces. An imported mesh, when added, needs named material slots, scale/pivot conventions and stable anchors.

Registry capabilities are explicit. Unknown shape/effect names are errors, never an invisible fallback. Do not ship a list of effect names without their unit/range/ordering semantics.

### 9.2 Illustrative v0 data

The following pair demonstrates consistent references and units. It is a format proposal, **not a calibrated reproduction of a library application**, and not an implemented schema. Defaults are intentionally sparse: identity transform, visible, opacity 1, opaque surfaces with depth test/write, no shadows, no texture, no outline, no finish effects, no tone mapping. Text in `screen` space is drawn after the world.

`look.json`:

```json
{
  "schemaVersion": 1,
  "id": "white-blue-experiment",
  "palette": {
    "paper": "#F6F7F9",
    "top": "#FFFFFF",
    "side": "#2F5BD6",
    "dark": "#1E3FA8",
    "ink": "#1F2328"
  },
  "materials": {
    "chip": {
      "model": "face-palette",
      "faces": {
        "positiveY": "top", "negativeY": "dark",
        "positiveX": "side", "negativeX": "side",
        "positiveZ": "dark", "negativeZ": "side"
      }
    },
    "token": { "model": "solid", "color": "side" }
  },
  "textStyles": {
    "heading": {
      "fontFamily": "Archivo Variable", "fontWeight": 800,
      "fontSize": 40, "units": "logical-px", "color": "ink",
      "align": "left", "baseline": "alphabetic", "letterSpacing": 0
    }
  }
}
```

`scene.json`:

```json
{
  "schemaVersion": 1,
  "id": "chip-camera-study",
  "look": "white-blue-experiment",
  "frame": { "width": 1600, "height": 900 },
  "duration": 6,
  "seed": 1,
  "background": { "color": "paper", "space": "screen" },
  "nodes": [
    { "id": "assembly", "kind": "group", "position": [0, 0, 0] },
    {
      "id": "chip", "parent": "assembly", "kind": "box",
      "size": [620, 40, 420], "position": [0, 20, 0], "material": "chip"
    },
    {
      "id": "token-0", "parent": "assembly", "kind": "disc",
      "radius": 32, "height": 12, "position": [-180, 46, 0], "material": "token"
    }
  ],
  "graphics": [
    {
      "id": "title", "kind": "text", "space": "screen",
      "position": [80, 100], "text": "FETCH · EXECUTE", "style": "heading"
    }
  ],
  "camera": {
    "projection": "orthographic", "rig": "orbit", "target": [0, 0, 0],
    "distance": 1800, "yawDeg": 45, "elevationDeg": 35.2643897,
    "viewHeight": 900, "near": 1, "far": 4000
  },
  "tracks": [
    {
      "target": "token-0", "property": "position",
      "keys": [
        { "time": 0, "value": [-180, 46, 0] },
        { "time": 1.5, "value": [-180, 46, 0], "ease": "linear" },
        { "time": 2.4, "value": [180, 46, 0], "ease": "eio" }
      ]
    },
    {
      "target": "$camera", "property": "yawDeg",
      "keys": [
        { "time": 0, "value": 45 },
        { "time": 3, "value": 45, "ease": "linear" },
        { "time": 5, "value": 60, "ease": "eio" },
        { "time": 6, "value": 60, "ease": "linear" }
      ]
    }
  ]
}
```

The disc axis is local Y; box and disc origins are their centres. The orbit camera position is `target + distance × [cos(elevation) sin(yaw), sin(elevation), cos(elevation) cos(yaw)]`, with degrees converted to radians and world-up +Y. The base camera above is also this study's reference camera; sample tracks with the reference camera fixed for image comparisons, and with camera tracks enabled for the sweep.

References to a production look additionally pin its source version/hash in the artifact manifest. Recipe identity alone is not a cache key.

### 9.3 Timeline and validation contract

- Times are scene-local seconds. `sample(t)` clamps to `[0, duration]` and fully reconstructs state; no accumulated `deltaTime`, mutable simulation or frame-count randomness.
- Keys have strictly increasing times. The destination key's `ease` governs the incoming segment; omitted ease means `linear`. Before the first key and after the last, hold the nearest key. Use repeated values for holds; use an explicit `step` interpolation for discrete changes.
- Numeric/vector values interpolate component-wise unless a property declares another interpolation, such as quaternion slerp or logarithmic camera zoom. The current `addresses` scene uses exponential zoom; substituting linear scale would change its timing feel.
- Bring across the exact formulas for the supported `eio`, `eout`, `ein`, `bout` and `linear` curves. Compile `seg`/`pop` as time operations or explicit tracks. Do not offer them as interchangeable easing strings.
- One writer per property at a time. Reject overlapping tracks, incompatible value types and parent cycles. Parent transforms are local; anchors resolve through the parent world transform.
- Expand repeated prefabs to stable IDs such as `ram/slot-03`, with stable child names. No implicit `pucks[0]` if the expansion and layout are unspecified. Repeat count alone cannot determine placement.
- Named motion paths must resolve to a path node/asset; path progress defines whether interpolation is by arc length. Avoid undeclared strings such as `groove:lane-1`.
- Validate finite numbers, positive dimensions, camera bounds, palette/material/font/target references, supported features and reasonable geometry/texture limits. Return errors to the author before rendering.
- Compile deterministic masks and transitions explicitly. Preserve the legacy `__frame` background/transition/overlay order when porting a fixture. Do not apply the wrapper twice.

### 9.4 Model-facing DSL: develop alongside the renderer

Use one JSON authoring format that compiles into an internal resolved scene and frame state. The internal representation is an implementation detail, not another language the model must learn. The v0 JSON in this document is a starting point; its production schema and examples must follow the first actual port.

The model needs a compact contract covering:

| Authoring operation | Contract |
| --- | --- |
| Select a look | Pin library look ID, version and compiled recipe revision. Expose available semantic palette/material/text roles. |
| Build a scene | Compose supported primitives and named prefabs with stable IDs, parent relationships, anchors and explicit units. |
| Animate | Address named objects/properties with deterministic tracks, supported easing and camera controls. |
| Add words and relationships | Create text and connectors with explicit placement/attachment, meaning and visibility. |
| Revise | Patch selected IDs/properties against an expected scene revision; validate the whole result atomically. |
| Inspect | Request exact times, reference/inspection views, comparison images and structured findings. |

Keep look-level authoring and scene-level authoring distinct. A scene author uses the published recipe roles and prefab parameters. Changing the shared recipe creates a new revision and reruns its dependent fixtures. It must not silently recolour every application just to fix one scene. Initially an engineer calibrates the recipe; later a model can propose structured recipe changes through the same review loop.

**First DSL deliverables, alongside Gates 0–2:**

1. A versioned schema and TypeScript types for the supported subset, with explicit units, defaults and unknown-field handling.
2. A capability reference generated from the same registry used by validation, plus one valid library application written entirely in the DSL.
3. A compiler, deterministic sampler and path-specific diagnostics. Distinguish unsupported capability from invalid data and failed visual correspondence.
4. A small authoring guide covering create → validate → render → inspect → patch. The model receives only implemented capabilities.
5. A revision-checked edit path for changing objects, timing and camera without regenerating unrelated content.

The first library application already includes staggered arrivals, curved paths, squash/settle, periodic packet motion and translucent replica drawings. Account for each explicitly. Initially a complex motion can be baked to deterministic sampled tracks with a declared sampling/error budget; interpolation between samples must also be checked. Add reusable timed operations when fixtures demonstrate the need. Raw JavaScript expressions and arbitrary shaders are not escape hatches for missing features.

Manually author the first DSL fixture to calibrate the renderer, then trial model edits as soon as the full application renders: move one shard, retime one arrival, edit a label and change the camera. Compare the result and confirm unchanged content stays intact. A second trial should create a new composition using the same look and parts, demonstrating that the format supports authoring as well as replaying the reference.

Do not freeze a large universal DSL before seeing rendered results. The development loop is **library application → smallest needed DSL feature → rendered comparison → refinement → next application**. Developing the language and renderer together keeps visual decisions and language semantics connected.

## 10. Render pipeline and feature limits

Start with only the passes needed for the selected fixture:

1. Evaluate transforms, geometry state, material parameters, camera and annotation anchors at the requested time.
2. Draw the graphic background; render opaque world surfaces and required shadow receivers/casters.
3. Render surface details and depth-tested strokes; add any required masked/transparent groups with their documented composition rule.
4. Run only requested world finish passes, with masks that exclude unrelated elements.
5. Composite screen graphics/annotations at their declared layer; perform the explicitly defined output colour conversion and final coverage treatment.

This is a dependency graph, not permission to append arbitrary post effects. Some effects operate in linear light, some consume display-space colour, and some require depth/normal/object masks. If using the standard Three.js composer, `OutputPass` handles output conversion; a pass that expects sRGB input belongs after that conversion. [OutputPass](https://threejs.org/docs/pages/OutputPass.html)

Choose and record antialiasing at the actual render target. Renderer-level `antialias: true` alone does not specify every intermediate target. Compare direct rendering and any multisampled/offscreen path against the same edge fixture. Do not add temporal antialiasing, motion blur or default bloom to hide discrepancies.

Do not implement the entire original `fx` list for v0. Halftone, grain, hatch, bloom and glow become separately tested capabilities when a selected look needs them. Chromatic aberration, distortion and general glass are later work. An unsupported effect is a visible capability gap.

Preview may use a smaller output size, with stroke/text/pattern sizes scaled from logical units. Fidelity capture pins output size, pixel ratio, sampling and quality settings; device DPR must not secretly change the reference. Reuse geometry/materials/textures, update transforms/uniforms, and stop drawing while idle. Dispose replaced resources and avoid one WebGL context per library card when integration reaches the library.

## 11. Comparison harness: establish evidence before expanding

### 11.1 Freeze the source

Each fixture records exact source style, scene code, transition wrapper/kit hash, source look/storyboard version, duration, fonts and chosen timestamps. Save PNG references at 1600 × 900 and check final 1920 × 1080 output separately. Existing lossy WebP/JPEG previews are useful for browsing, not pixel baselines.

Pin browser build, OS, GPU/backend, output dimensions, font assets, colour settings, renderer/schema versions and random seed. Record whether capture used a hardware GPU or software renderer. Regenerate references only for an intentional source/environment change, never to hide a regression.

Capture the start, each beat's meaningful settled state, motion midpoints, label appearances and the last frame; include either side of transitions. For an authored cut, compare outgoing and incoming boundary states as well. Do not assume five uniformly spaced frames cover the explanation.

### 11.2 Compare the right regions

The lab shows Canvas, WebGL, a wipe and an amplified absolute-difference image at the same timestamp. Add per-region crops for text, silhouettes, opaque fills, gradients/shadows and texture. Reference region masks are manually frozen or derived from the reference, not defined solely by the candidate renderer; a missing candidate object must still count as an error.

Record exact differing-pixel count, per-channel absolute error and structural similarity. Whole-frame SSIM alone can hide a missing small label behind a large matching background.

Provisional review gates, to calibrate against repeat captures before treating them as stable thresholds:

| Check | Initial target |
| --- | --- |
| Content | Exact text, counts, ordering, values and semantic colour roles; no omissions. |
| Composition | Important anchor positions, text bounds and object bounds within 1 logical pixel at the reference view. |
| Flat fills | At selected interior swatches, no channel differs by more than 1 in 8-bit sRGB. |
| Edges | 95th-percentile bidirectional contour distance ≤1 logical pixel, with separate checks for small components. |
| Whole image | Report MAE and SSIM; investigate SSIM <0.99, but never pass solely because it is ≥0.99. |
| Timing | Beat/track times preserved; event appearance within one frame at the declared output frame rate. |
| Replay | In the pinned environment, repeated captures at the same time agree, including seek backwards and scene reload. |
| Motion | No depth leaks, sorting pops, texture crawl, broken strokes, label jitter or unintended changes during holds. |

Thresholds are proposed engineering targets, not measured achievements or permission to accept a changed look. Human review decides remaining perceptual differences. A frozen source that already has animated grain or a timing defect is recorded as such; fixing that source is a separate creative change.

### 11.3 Spatial and operational checks

Exercise near/far occlusion, a label partly behind a solid, a round stroke crossing a seam, an edge-on plane, and the approved orbit envelope. A textured card passing the reference image check must still fail if it cannot reveal the intended sides.

Measure a fixed replay after warmup on named hardware: CPU sample time, frame-time p50/p95, GPU time where available, draw calls, texture/target memory estimate and load cost. Initial target: smooth 1600 × 900 preview at 30 fps (p95 frame time ≤33.3 ms); 60 fps is a stretch goal. Report capture/readback separately. Do not lower export quality to meet a preview target, and do not claim a portable budget before benchmarking.

## 12. First fixtures and implementation gates

Use the library's own `spec`, `sketch.style` and `sketch.scenes[applicationId]`, rendered through `showcaseDoc` and the existing frame wrapper, as the reference. Pin the version and source hashes. Compare Canvas and WebGL renderings of the same application at the same time; matching the prose spec alone does not pass.

Begin with four representative looks: White/Blue Isomentrics for face treatment and spatial forms, Black/White Schematics for line work, Minimalistic Flat UI for soft matte depth, and Navy Pencil for texture. These are a sample of the library, not a claim of complete coverage. Within each look, expand from one application to different framing and content types before treating its recipe as reusable.

| Gate | Work | Evidence required before expanding |
| --- | --- | --- |
| 0 — Baseline and calibration | Freeze `white-blue-isomentrics/v1/shards-split-apart`, its shared style, complete frame wrapper and reference moments. Add palette/gradient/alpha/text/shadow micro-fixtures and the comparison page. Begin the DSL schema, registry and authoring reference. | Repeatable Canvas captures and a report that exposes colour/coverage differences; a validated minimal scene document. |
| 1 — One object | Rebuild one database cylinder/band and its pedestal as geometry, expressed in the DSL. Match face gradients, rim treatment and shadow using the library helpers. | Reference stills and a small orbit; no full-frame texture standing in for geometry. |
| 2 — One complete application | Port the full `shards-split-apart` loop: three moving shards, replica drawings, connectors/packets, callouts, background, type and original timing/camera. Explicitly account for translucency and periodic motion. Trial targeted model edits. | Reviewed reference-view stills and full playback; all important pixels accounted for; the model can revise named objects without breaking the look. |
| 3 — Camera proof | On a separate experiment track, orbit that geometry while preserving the approved look. Test orthographic first, then matched-framing perspective and wider inspection angles. | Split-view clip; sides and occlusion work; palette/line/shadow/type stay recognizable. Report approved view envelope. |
| 4 — Reuse within the look | Add `cpu-die-floorplan` and `down-the-server-aisle` from the same library version, testing top-down density and perspective. Add `next-token-title` for typography. Trial a new model-authored composition using the same recipe and parts. | The recipe survives different applications without independent per-scene restyling; the DSL supports new compositions. |
| 5 — More rendering families | Add `black-white-schematics/v1/the-cpu-rises` for hairline edges and occlusion, then `minimalistic-flat-ui/v1/inside-the-cpu-tile` and `resolver-lookup-card` for matte surfaces and small text. | Same core scene format supports ink and matte materials without per-scene shader code. |
| 6 — Texture and coverage | Add `navy-pencil/v1/stack-versus-queue` for hatch/tooth/line wobble. Extend the library coverage matrix and model authoring trials. | Temporal texture stability; explicit matched, reviewed and unsupported status by look version/application. |

The first useful milestone ends at **Gate 3**: one complete existing library application looks right at its original view and survives a real camera orbit. Gate 4 tests whether the recipe and DSL generalize within that look. The 196-application migration is not a prerequisite for either. Cover the remaining families and applications incrementally, using the matrix to show gaps rather than declaring the whole library supported after four looks.

The memory storyboard becomes a later integration fixture, particularly `tiers-mapping` → `addresses` for continuity and cutaways. Its extended palette is a storyboard-specific recipe variation; it does not define the library baseline.

Camera tests are separate variants; they do not insert unsolicited movement into existing narration holds. After the renderer proof, new authored camera moves should explain a reveal, relationship or transition and be reviewed within the direction/timing workflow.

## 13. Migration, provenance and agent authoring

Start with deliberate manual reconstruction of the first fixtures, assisted by code extraction where reliable. Do not build a general Canvas-to-3D converter: the missing depth cannot be inferred by an API trace alone.

For each helper encountered, classify it as a primitive, an assembly, a surface/graphic treatment, or a capability gap. Promote a pattern only after its semantics are understood; do not select the “40 most used helpers” as 40 new renderer shapes. Keep a coverage table per fixture with unresolved features and actual representation choices.

Capture dependencies separately: source drawing/kit, look recipe, prefab library, scene structure/tracks, fonts/assets, renderer revision and output profile. Changing a shared recipe or prefab invalidates dependent captures; changing only a scene's timeline position does not invalidate its local rendering. Older artifacts retain their own immutable inputs.

Write the format reference and capability list with the first DSL features, then trial model edits at Gate 2 and new composition at Gate 4. The agent writes JSON, receives path-specific validation errors, renders specific times, reviews images and patches named objects/tracks. It does not submit raw GLSL or arbitrary runtime code. A new shader primitive is a maintained renderer change with a fixture, not a scene-level escape hatch.

Existing Canvas remains the production path while experimental artifacts are reviewed. A scene opts into the new renderer only after its reference and motion checks pass. Unsupported features remain explicit gaps; there is no silent restyling or automatic replacement of source drawings. Large-scale conversion is a later decision based on measured coverage and quality.

## 14. Decisions and remaining uncertainties

Proposed defaults for the experiment:

- Three.js/WebGL2, a separate backend and comparison page, existing font assets.
- Geometry for world objects; explicit screen graphics and attached surface graphics.
- Current rendered library applications, pinned by look/version/source hash, as the fidelity reference, with spec prose as supporting intent.
- Orthographic first; controlled per-face materials; no default PBR environment or tone mapping.
- Cache Canvas-rasterized type initially; evaluate all-GPU text only after fidelity is established.
- One complete library application and a modest orbit, followed by more applications and look families; storyboard integration comes later.
- Develop the model-facing DSL with the renderer from the first fixture; trial edits early and stabilize the format after multiple looks exercise it.

Resolve through experiments rather than hiding behind an overly broad schema:

| Uncertainty | How to resolve it |
| --- | --- |
| How close can the raster match be? | Micro-fixtures and Gate 1 diffs reveal coverage, text and blend-space differences. Record exact vs reviewed status. |
| How far can each look rotate before it loses its identity? | Gate 3 contact sheet and sweep, followed by wider angles and complete hidden-face treatments. |
| Which shadows/gradients should follow the view? | Compare attached and view-relative treatments on the library cylinder/pedestal fixture; retain the chosen rule in the recipe. |
| How much of the long tail is reusable? | Classify helpers only as real fixtures require them; track gaps per scene and family. |
| When should SDF type, perspective, complex transparency and WebGPU enter? | Only when a demonstrated fixture or integration need justifies each, with the same visual comparisons. |

The immediate implementation scope is Gate 0, including the first DSL contract, followed by the library cylinder/pedestal study. Its deliverable should be a reproducible comparison and an orbit of actual geometry authored through that contract, with measured differences visible before we commit to the broader renderer.
