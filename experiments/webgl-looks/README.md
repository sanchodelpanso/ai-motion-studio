# WebGL look renderer experiment

Gates 0 and 1 of [docs/webgl-look-renderer.md](../../docs/webgl-look-renderer.md). The renderer is in
[src/look-renderer/](../../src/look-renderer/) and the comparison page in [src/look-lab/](../../src/look-lab/).

## Run

```sh
node --import tsx experiments/webgl-looks/freeze.ts                  # freeze the library application (fixtures/)
node --import tsx experiments/webgl-looks/capture-canvas.ts experiments/webgl-looks/fixtures/<fixture>.json
node --import tsx experiments/webgl-looks/build-cases.ts             # write the DSL look, scenes and cases
node --import tsx experiments/webgl-looks/validate.ts <look.json> <scene.json>
node --import tsx experiments/webgl-looks/lab.ts [case …]            # report → renders/look-lab/<stamp>/report.md
node --import tsx experiments/webgl-looks/inspect.ts <case> <x,y,w,h> [zoom] [time] [yaw,elevation]
npm run test:look-renderer                                        # validation, sampling and comparison regressions
npm run test:look-renderer:browser                                # camera transparency and text reload regressions
```

Interactive: the **Look lab** tab in the studio's top bar (`/look-lab.html`). It lists every case with its status
after **Check every case**, and opens one as a wipe, Canvas, WebGL, difference or heat view, with time, an inspection
orbit, the gradient-follow switch, the statistics table and an orbit sheet. The scripts start their own Vite server with no project config, so they do not touch
the dev server or the API process.

## Rerendering library looks and storyboard scenes

Outside the calibrated cases, any drawn Canvas drawing can be rerendered by a model: the **WebGL** section of a look
version on the looks page, and **Test the WebGL renderer** in a storyboard's 2D tab. The model gets `schema.ts`,
`registry.ts`, the calibrated documents here as worked examples, the drawing's code and four Canvas frames. It writes
a recipe (or the rerender takes an earlier one's) and a scene per drawing, each validated with up to three repairs,
and reports what it could not express as gaps. Every rerender is a new file (`library/looks/<look>/<version>/webgl/`,
`storyboards/webgl/<board>/<look>/`) and is shown beside its Canvas drawing with an inspection orbit. Only the
creator deletes one. Code: `src/look-renderer/renders.ts`, `tools/webgl-job.ts`, `tools/webgl-prompts.ts`,
`src/storyboard/WebglPanel.tsx`.

## Files

| Path | What |
|---|---|
| `fixtures/` | Frozen library application: style, scene code, timing, hashes. |
| `references/<app>/` | Canvas reference PNGs and a manifest (browser, raster path, repeat check). |
| `scenes/*.look.json`, `*.scene.json` | DSL documents. `white-blue-isomentrics-v1` is the calibrated recipe subset. |
| `cases/*.json` | One comparison each: the Canvas code, the DSL scene, times and named regions. |
| `build-cases.ts` | Writes scenes and cases. The reconstruction maths is commented beside each number. |
| `harness.ts` | Headless lab: Vite, pinned Chromium, `window.lab`. |

## What the calibration established

- **Reference raster path.** Chrome moves a 2D canvas from GPU to software raster after repeated `getImageData`.
  The two paths rasterise differently. References and the lab both use one fresh canvas per frame, which stays on
  the GPU path the player uses.
- **Colour.** Materials are display-referred: palette bytes in, the same bytes out. Opaque fills and alpha overlap
  match exactly.
- **Gradient dither.** Chrome's GPU canvas dithers gradients with Skia's 8 × 8 matrix, top-left origin, indexed by
  `y`, not `y ^ x`. It was fitted from the reference.
- **Shadows.** `filter: blur()` ignores the canvas transform, so the blur is in output pixels. The blurred shape is
  stored as an 8-bit premultiplied layer with the paint alpha already applied, then composited. Emulating that
  makes shadow interiors exact. The soft falloff is still off by 2–3 levels, because Chrome's blur approximates a
  Gaussian.
- **Projection.** The style's round things are 2:1 ellipses, so the reference camera looks down at 30°. Its boxes
  (`isoBox`) use true isometric axes, which no 30° camera gives. Gate 2 must choose how to reconcile the two.
- **Stroke depth.** A stroke takes its depth from the surface it lies on, by casting the fragment's ray at the cap
  plane or the cylinder wall. The depth is pulled forward by `fwidth`, so every MSAA sample passes.
- **Body order.** Transparent world bodies sort back-to-front for the current camera. This covers separated solids;
  intersecting transparent geometry still needs a dedicated composition policy.
- **Decoration order.** Strokes and shadow decals composite in authoring order, with each shadow at its caster's
  place. This reproduces Canvas layering, where a drum's shadow falls over the drum below's strokes but under its
  own. Bodies still occlude decorations through depth.
- **Edges.** Canvas uses analytic coverage and WebGL uses 4× MSAA, so edge pixels differ by up to about 100
  levels. Their positions agree: the 95th-percentile two-way contour distance is 1 px.

## Validation and comparison contracts

GPU limits are shared with validation: at most 8 gradient stops, 32 shadow footprint segments (a swept footprint
fits in 64 hull points), and blur sigma at most 128/3 output pixels. Invalid documents return JSON-path findings
before allocating render resources.

Track keys obey the static property domains. Opacity stays in [0, 1], elevation in [-89, 89], and camera distance
and view height stay positive. For these bounded tracks, easing progress is clamped to [0, 1] and rounding is
contained within the segment endpoints. Position and yaw retain back-easing overshoot.

Comparison status requires every named region to pass, as well as the whole frame and nonempty drawn-pixel mask.
An empty required region fails. Edge p95 is checked for each connected component in both images, so a missing or
extra small glyph cannot be hidden by a large matching shape. These remain provisional numerical gates, not human
acceptance of a look. Reports include the worst component p95 alongside the overall edge measurements.
Frames/regions whose pixel differences are all at most one level already meet the colour tolerance; they are not
failed by an edge-detector threshold change caused solely by dithering at that tolerance.
