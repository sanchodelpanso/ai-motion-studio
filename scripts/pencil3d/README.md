# Pencil in 3D: phase 0 test page

Phase 0 of [docs/channel-design-system-plan.md](../../docs/channel-design-system-plan.md) (PS-05). The Pencil drawing v2 look (`library/looks/penil-drawing.json`, version v2) drawn in 3D three ways, beside v2's own 2D drawing of the same scene. The result and the recommendation are in the plan, under PS-05.

It is a test page, not the look: nothing here is used by a board.

## Open it

The studio's vite serves it (port 5173):

- `/scripts/pencil3d/index.html?mode=v2`: the scene drawn by v2's canvas helpers (the target)
- `?mode=v2scene&id=finding-row-4271&t=4.5`: one of v2's own sample scenes
- `?mode=3d&cand=A|B|C&shot=front|tq|plan|push|orbit&t=0..1`: a candidate
- `&units=200`: 200 boxes instead of the scene; `window.__perf(60)` times 60 frames
- `&wob=`: the outline's wobble in css px (1.3)

## Capture

```bash
node scripts/pencil3d/capture.mjs stills orbit perf
```

This writes `renders/pencil3d/`: stills at 1600 × 900 (and `@2x`), `orbit-A|B|C.mp4`, and `perf.json`. Use `CAND=B` to capture one candidate. `node scripts/pencil3d/one.mjs "<query>" out.png` takes one picture.

## How it draws

| Layer | What |
|---|---|
| Paper (2D canvas, under) | v2's `background`, `pline` for the ground line, `smudge` under each thing at its projected footprint, `overlay` grain |
| 3D (WebGL) | an id pass (object, face, how square-on the face is, depth), a colour pass (the candidate's fill plus decals), then one screen pass drawing the outline over the colour |
| Over (2D canvas) | v2's `chip` and `caption` |

The candidates differ only in the fill:

- **A:** v2's `pfill` paints each face into a texture.
- **B:** the same recipe in GLSL (`FILL_FS`) on the face's own coordinates, with a finer level fading in as the zoom grows.
- **C:** the same GLSL with the strokes in screen pixels, measured from the object's centre.

v2's code is compiled the way the app compiles it (`animaticSource` from `src/storyboard/animatic.ts`), so the paper, smudges, chips, eyes and code print are v2 exactly.
