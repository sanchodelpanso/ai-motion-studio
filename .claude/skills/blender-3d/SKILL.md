---
name: blender-3d
description: Blender is the main tool for light, materials, simulation (cloth, paper, rigid bodies), polishing and final renders in AI Motion Studio; modelling a shape is sculta's job (sculta-3d skill). Load before lighting or simulating a 3D thing, polishing or editing an existing .blend model, bringing a model into a scene, or previewing one — it covers headless build scripts, cheap EEVEE previews, GLB export to scenes/models and placing the model on a stage.
---

# Blender for 3D models and simulation

**Modelling moved to sculta (creator, 2026-12-17)**: a new shape — prop, device, bent or twisted strip — is
written in Sculta-Pipe first (sculta-3d skill, `scripts/model-trip/sculta_model.mjs`). Blender stays the main tool for
light, materials, simulation, polish and renders, for editing existing `blender/models/*` builds, and for what sculta
can't shape (sculpted/organic forms, Higgsfield clean-up). The sections below still hold for all of that.

The creator's rule: **a bent, twisted, folded, curled or rolled form is modelled in Blender**, not painted in canvas
code and not hand-built vertex by vertex in a look. Blender gives real thickness, real normals and modifiers
(Solidify, Subdivision, Simple Deform twist/bend, Curve, Screw, cloth), and previews from any angle before the model
goes into a scene.

Blender: `/Applications/Blender.app/Contents/MacOS/Blender` (5.2). **Always headless** (`-b --factory-startup`). The
creator's own open Blender is theirs: the MCP addon socket may only read/modify `bpy.data` there; never render or
export through it (an export crashed it).

## Make a model

1. A folder `blender/models/<name>/` with `build.py` defining `build(M)` (`M` is `scripts/model-trip/mtlib.py`:
   `principled`, `paint`, `studio`, …). Name the parts a look moves (`o.name`); names are the contract. The clay kit
   `blender/models/ai-clay/kit.py` has `plate`, `prism`, `lathe`, `rounded_box`, `rounded_cylinder`, `handmade`,
   `front_text`, `engrave_top`, `smooth_angle`. Optional `PREVIEW = {"orbit": ([x,y,z], yaw, pitch, dist, fov)}`.
2. Build, save the `.blend`, export, preview:
   `blender -b --factory-startup --python scripts/model-trip/blender_model.py -- blender/models/<name> [--no-render] [--samples 48]`
   → `blender/models/<name>/<name>.blend`, `scenes/models/<name>-<stamp>.glb` (+ `.json`), `latest.json` (the GLB's
   path), `preview.png` (Cycles). Older exports are cleaned up (the one before stays).
3. Look at it cheaply from several angles (EEVEE, ~0.5 s a view, nothing saved):
   `blender -b --factory-startup --python scripts/model-trip/preview.py -- <model.glb|.blend> <out-dir> [--views top,front,three,side,under] [--size 960x540] [--cycles 48]`
   → `<out-dir>/<name>-<view>.png`. `top` is how a paper-desk stage sees it. Stack views with ffmpeg
   (`hstack`/`vstack`) and Read one sheet. Put out-dirs in the scratchpad, not the repo.
4. Hand edits: open the `.blend` in Blender, change it, then `blender_model.py … --from-blend` exports it again.

A model exported from an app take (a node built in code, to polish) goes the other way: `docs/model-trip.md`
(`export-part.ts` → `polish.py` → GLB the take plays; `render-take.ts` for a final Cycles render of a take).

## Units and axes

- three.js (x, y, z) = Blender (x, −z, y). glTF export with `export_yup=True` does this turn.
- Build in the units the stage places in. For a paper-desk part: page units (the 1600 × 900 drawing), origin at the
  thing's anchor on the mat: Blender X = page x − x0, Blender −Y = page y − y0, Blender Z = height. Scale on the
  stage by `pdAt(...).s`.
- A paper strip has thickness (about 2 page units); a strip with none goes edge-on to a hairline and reads as a pinch.

## Put a model on a paper-desk stage (proven on the note arrow, 2026-12-09)

```js
const at = pdAt(c, x0, y0), S = PD.cur;
const g = pdPool('my-model', () => { const g = new THREE.Group();
  g.add(MODELS.load('/scenes/models/<name>-<stamp>.glb', (m) => m.traverse(o => { if (!o.isMesh) return;
    o.material = pdLit(new THREE.MeshStandardMaterial({ color: pdHex(COLS[o.material.name]), roughness: .9, envMap: PD.env, envMapIntensity: .12 }));
    o.receiveShadow = true; })));   // materials by the names given in Blender
  return g; });
g.position.set(at.x, S.top, at.z); g.rotation.set(0, -at.rot, 0); g.scale.setScalar(at.s); pdAlpha(g, a);
```
- `MODELS.load` returns a group at once and fills it when the file lands; a frame for export waits for it.
- Re-light with `pdLit` materials so the model sits in the stage's light (the GLB's own materials are only names).
- Growing it along its length: store how far along each vertex is in `uv.x` in Blender; on load copy it into a float
  attribute and discard fragments past `k` in the material and in a `customDepthMaterial` (so its shadow grows too).
- An even shadow for a twisted shape: export a flat stand-in mesh (material `shadow`), draw it with
  `colorWrite: false, depthWrite: false, side/shadowSide: DoubleSide`, and let only it cast.
- Re-export after a change: a new stamp, update the path in the look, delete the old GLB.

## Simulation

Cloth, soft paper, rigid bodies: set up and bake in the headless build (`bpy.ops.ptcache.bake_all(bake=True)`), then
either apply the frame you want (a draped sheet as a still model) or bake to shape keys / export glTF animation for the
app to play. Nothing in the project plays a baked simulation yet: prove one frame on the stage first.

## Before reporting

Render the scene's frames (`sff3d.mjs frames`) and check the model at full size beside the reference, from the stage's
own camera. Previews in Blender are for the shape; the stage's frame is what the creator sees.
