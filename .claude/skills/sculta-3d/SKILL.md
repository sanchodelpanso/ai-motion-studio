---
name: sculta-3d
description: Sculta is the default tool for 3D MODELLING in AI Motion Studio (Blender stays for light, materials, simulation and final renders). Load before making or changing the shape of any physical 3D thing — a prop, device, plinth, slab, card, gear, enclosure, a bent, twisted, swept or lofted strip, 3D text — before reaching for Blender or hand-coding geometry in three.js. Covers the Sculta-Pipe language, strict watertight builds, previews, GLB export to scenes/models and handing a model to Blender.
---

# Sculta for 3D models

The creator's rule (2026-12-17): **model with sculta, not Blender**. Blender remains the main tool for everything
else — lighting, materials and looks, cloth / rigid-body / paper simulation, Cycles renders, and polishing a model
(blender-3d skill). Complex organic models (cars, characters) still go Higgsfield → Blender clean-up.

Sculta (github.com/wrong-nebula/sculta, GPL-3, pure Rust) is a headless modeller: a short declarative script
(`Sculta-Pipe`) → watertight mesh in milliseconds, with its own zero-GPU preview renderer.

- Binaries: `sculta`, `sculta-mcp` on PATH (`~/.local/bin` → `~/src/sculta/target/release/`). Built from source.
- Update: `cd ~/src/sculta && git pull && cargo build --release` (the symlinks follow).
- Full language: `sculta spec` (~500 tokens), topics `sculta spec --topic deform|curves|uv|remesh|scene`, and
  `~/src/sculta/SKILL.md` (recipes, troubleshooting). Read `spec` once per session before writing a script.

## Make a model

1. `sculta/models/<name>/<name>.sculta`. Name every part a look moves or recolours (`lid = ...`); names are the
   glTF node names, `mat("name", ...)` are the material names a look swaps by. Helpers start with `_` and are not
   exported.
2. Build, export, preview:
   `node scripts/model-trip/sculta_model.mjs sculta/models/<name> [--views iso,quad,top,front] [--size 900] [--blender]`
   → `scenes/models/<name>-<stamp>.glb` (+ `.json`), `sculta/models/<name>/latest.json` (the GLB's path),
   `preview-<view>.png` (sculta's studio render, ~ms). `--blender` also renders the GLB in the Cream Studio
   through `preview.py` (`three`, `top` views) — use it to judge the model in our light. Older exports are removed.
   Strict by default: a non-watertight result or an approximate boolean exits 3 and writes nothing — fix the script,
   never pass `--no-strict` to get past it.
3. Iterate on the script, not by hand. Read the eval output first (`WT=ok NM=0`, `size`, `bbox`, lint warnings),
   then one preview sheet. Quick look without exporting:
   `sculta render --scene --view iso --size 900 -o <scratch>/x.png sculta/models/<name>/<name>.sculta`.

MCP server `sculta` (registered in Claude Code for this project, local scope; tools `mcp__sculta__eval`, `inspect`,
`tx`, `export`, loaded from new sessions on) keeps scene state between calls: good for exploring a shape step by
step with `tx` checkpoints/undo and `eval(out=["x.png"])` previews. The model of record is still the `.sculta`
file: once a shape works, write it there and build with the script above, so it can be rebuilt and edited.

## Language in one screen

```sculta
units("m")                       # default; keep it for stage models (page units go through unscaled)
w = 2.2                          # scalars persist; def f(a=1)=expr; [e for i in range(n)]
plinth = box(4, 3, 0.3, z0=0) | bevel(vertical, 0.3, segs=4) | mat("clay", color=(0.86,0.82,0.76), roughness=0.9)
device = box(w, 1.4, 0.9) | bevel(all, 0.12, segs=3) | on(plinth) | mat("coral", color=(0.95,0.45,0.38))
_holes = [cyl(0.05, 1, at=(-0.8 + 0.4*i, 0, 0)) for i in range(5)]
device = device | cut(_holes)
strip = box(3, 0.4, 0.02, at=(0,0,2.2)) | deform("twist", axis=x, angle=180) | mat("paper", color=(0.97,0.96,0.92))
```
- Prims: `box cyl cone sphere icosphere torus pipe revolve extrude2d loft sheet gear arc_tube tube thread text3d load`.
- Ops: `add cut intersect` (`at=[...]` batches), `bevel(vertical|top_rim|bottom_rim|outer_rim|sharp|all, w, segs)`,
  `shell solidify extrude inset subsurf mirror array radial move rot scale on align`.
- Bends, twists, curls: `deform("bend"|"twist"|"taper"|"curve"|"lattice")`, `sweep(profile, path, twist=, scale_end=)`,
  `bezier()/nurbs()` paths for `tube`/`sweep`/`deform("curve")`.
- Colours are sRGB 0..1; `emissive=` for screens and lamps; `smooth(35)` / `flat()` for normals.
- Gotchas: cutters taller than the solid; overlap joined solids by ~0.02; bevel before shell; `--scene` is needed
  or only the last part exports (the build script passes it).

## Units and axes

- Sculta is **Z-up** like Blender; its glTF export turns to Y-up, so three.js gets (x, z, −y) — the same as a
  Blender export. A GLB from sculta drops into any place a Blender GLB goes.
- Build in the units the stage places in (paper-desk: page units with origin at the thing's anchor, Z = height;
  see blender-3d "Units and axes"). With the default `units("m")` the numbers reach the GLB unchanged.
- A paper strip needs thickness (about 2 page units), same as in Blender.

## On a stage

Load the GLB exactly as a Blender one: `MODELS.load('/scenes/models/<name>-<stamp>.glb', ...)`, re-light by material
name with `pdLit` (blender-3d, "Put a model on a paper-desk stage"). For a reveal along the length by `uv.x`, call
`| unwrap()` on that part — sculta writes no UVs otherwise — and check the UV runs along the length (LSCM may not;
if not, bring it into Blender and set UVs there).

## Hand off to Blender (light, simulation, polish)

Sculta models; Blender lights, simulates and renders. Import the GLB in a headless Blender build
(`bpy.ops.import_scene.gltf(filepath=...)`), then add modifiers, cloth, materials and lights there, following the
blender-3d skill. `sculta eval --out x.blend` also exists but needs Blender's bridge; the GLB import is the proven path.

## Before reporting

As with Blender models: render the scene's own frames and check the model at full size from the stage camera beside
the reference. Sculta's grey studio previews are for the shape only.
