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
```

Interactive: open `/look-lab.html` on the dev server. It offers wipe, difference, heat map, time, an inspection orbit
and the gradient-follow switch. The scripts start their own Vite server with no project config, so they do not touch
the dev server or the API process.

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
- **Decoration order.** Strokes and shadow decals composite in authoring order, with each shadow at its caster's
  place. This reproduces Canvas layering, where a drum's shadow falls over the drum below's strokes but under its
  own. Bodies still occlude decorations through depth.
- **Edges.** Canvas uses analytic coverage and WebGL uses 4× MSAA, so edge pixels differ by up to about 100
  levels. Their positions agree: the 95th-percentile two-way contour distance is 1 px.
