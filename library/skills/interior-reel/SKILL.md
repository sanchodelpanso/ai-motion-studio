---
name: interior-reel
description: Turning a designer's interior pictures into a path-traced 3D room and a vertical reel in Blender: the camera solved from the hero picture, the layout placed from floor contacts, each object generated (TRELLIS.2), built or taken from Poly Haven, CC0 PBR materials tinted to measured colours, interior daylight, the reel's arrivals and camera move, and the checks that catch bad generations. Use for a board on the reel approach whose references are interior pictures, or when asked for a photoreal room, its still or its reel.
---
# Interior pictures to a photoreal room and reel

Learned on the Oak & Linen reel (November 2026): one bouclé chair matched to its picture, then the whole hero picture
rebuilt and animated. The toolkit is `tools/interior/` (Python; Blender scripts run with `blender -b --factory-startup
--python <script> -- <config.json>`). Everything a board makes lives in its work folder, `interior/boards/<board>/`
under the app's data folder: `inventory.json`, `inputs/` (cutouts), `gen/<object>/` (models and their checks),
`layout.json`, `looks.json`, run configs and `renders/`. The examples in this skill are the Oak & Linen room's own
(`skill_read` with file: `layout.example.json`, `looks.example.json`, `inventory.example.json`, `run-still.example.json`,
`run-reel.example.json`).

The pictures may disagree with each other (AI-generated ones often do: the same chair with two designs, perspective
that does not close). The **hero picture** (the one the reel ends on) is canonical; the creator corrects the rest
through storyboard comments. Read the comments on the scene before every pass and say which you applied.

## 1. Survey: the inventory
List every object in the hero picture in `inventory.json`: what it is, its real size in cm (`size: [w, d, h]`), the
picture and crop that shows it most completely, and its **route**:
- **build** (made in Blender by `room.py`): anything geometric. Walls, floor, ceiling, doors, curtains, kitchen runs,
  tall units, sideboards, tables, coffee tables, dining chairs, lamps, rugs, books, frames, sofas made of blocks.
  Code gives crisp, exact edges here and never fails.
- **gen** (TRELLIS.2): organic, sculpted pieces a block model cannot catch: a sculpted lounge chair, a plant.
- **lib** (Poly Haven models): props it has (ceramic vases `ceramic_vase_01/02/04`, book sets, bowls).
Never send to TRELLIS: anything wispy or translucent (pampas, grasses, sheer fabric: it returns a flat card with the
photo printed on it), and anything whose cutout has a hole where another object stood in front (it models the hole).
Build those instead (`room.py` has a pampas: ribbed vase and curve-strand plumes).

## 2. Camera from the hero picture (step `camera`: `floorpick.py` on `camera.json`)
1. Find two families of parallel lines on two perpendicular walls (ceiling lines, door tops, worktop edges). Each
   meets at a vanishing point; both lie on the horizon row.
2. Focal length in pixels: `f = sqrt(-(x1 - cx) * (x2 - cx))` with `cx` the picture's centre column. The turn: the
   back wall's direction is `atan((x1 - cx) / f)` right of forward.
3. Eye height from a floor-to-ceiling element: `(v_bottom - v_h) / (v_h - v_top) = eye / (H - eye)`.
4. Verticals vertical means a level camera with the frame shifted (`shift_y = -(H/2 - v_h) / W`).
5. Place the camera so a known corner lands on its picture position; then every object goes where the picture shows
   it touching the floor (`floor(u, v)` in floorpick.py).
Write the lines and picks to `camera.json` (its fields are in floorpick.py's header) and run the step: it does all of
the above and writes `camera.out.json` (the camera for layout.json, and each pick's floor point).
The Oak & Linen picture: f = 1159 px at 1952 wide (66 deg vertical), turned 30 deg, eye 1.6 m, horizon row 619.
AI pictures are not metrically consistent: fit the structure (corner, doors, the tall unit), accept compromises, and
judge the framing by eye against the picture (side by side and as a 50% overlay) at the end.

## 3. Layout (`layout.json`)
Metres, x right, y into the room, z up; `rot` in degrees, 0 = front toward -y. `room.py` builds from it: the room and
its door openings, an alcove (`alcove`), the kitchen run against its wall (`kitchen`), a tall unit (`tall`), curtains,
sideboard, art (an image cut from the best picture), dining table and chairs, coffee table, rug, sofa, pampas, pendant,
sconces, wall lamp, and `generated` objects (each with `at`, `rot`, `size`, and `yaw0`, the model's own turn). What the
builder lacks, write in Blender with `blender_script` in the same style (bevelled blocks, `soft()` for upholstery).

## 4. Generated objects (TRELLIS.2, local)
- Cutouts: `trellis/prep.py inventory.json` (BiRefNet masks; check them: gaps between legs get filled).
- Generate: `trellis/batch.py inventory.json [objects]` with the engine's Python: TRELLIS loads once, 3–4 seeds per
  object, about 1.5–3 minutes a seed. Pipeline 512 is the default; 1024_cascade costs 6–10x for no visible gain.
- Checks (`trellis/regate.py`): **open** = share of edges with one face after a true weld (clean meshes 0.0016–0.0025,
  torn ones 0.0066+; the line for furniture is 0.004); **shape** = footprint-to-height ratios against the inventory size
  (catches a bench made of a chair, and flat cards: those score 2–8). Plants are open by nature: judge them by eye.
  Always look at the survivors (`preview.py`: four sides, textured and clay) before using one.
- Turn: `trellis/fit_yaw.py <object> <model.glb> <ref-mask.png> <crop_x> <crop_y>` from the work folder: silhouettes at
  the room camera every 15 deg against the picture's mask. Weak for chairs (scores close together): confirm by eye.
- Placing (`asset.py`): welds the UV seams (glTF splits every one; TRELLIS atlases have hundreds), fills small holes,
  scales to real height, turns, and dresses: `{"split": [dark_look, light_look]}` splits wood from fabric by the colour
  TRELLIS baked; `{"keep": {"relief": ..., "sheen": ...}}` keeps its colours under a library relief; `{}` as generated.
- A light copy for the app's mesh library and the JS animatic: `lookdev.py` mode `export` (decimate to ~60k faces, a
  fresh unwrap, then bake albedo, roughness and normal; baking into TRELLIS's own atlas after decimating smears).

## 5. Materials (`looks.json`, `fetch.py`, `blib.py`)
- Fetch CC0 sets: `fetch.py ph:<polyhaven id> acg:<ambientcg id> hdri:<polyhaven hdri> --res 2k`. Each records its real
  tile size; `chevron.py` lays a chevron parquet from a real oak scan (no library has one).
- Every look is box-projected from the object's own coordinates (generated UVs never matter), tinted to an albedo.
- Scale relief to the real thing (bouclé loops 3–5 mm: `wool_boucle` at `bump_tile_scale` 2; at 0.45 they vanish under
  a pixel and the fabric reads as felt). `cavity` darkens hollows from the relief (the speckle of bouclé). A colour
  from one set and relief from another: `bump_id`.
- Tint from a plain warm texture: tinting a blue texture to brown blows out (red channel x6).
- Measure, do not guess: `colormatch.py` compares the median of the same patch in the picture and the render and scales
  each tint (damped; two rounds converge to 2–8%). Patches must be one material only.

## 6. Light and render
- Interior daylight: a soft outdoor HDRI (`tiergarten`, strength ~6), portals in the openings, invisible window-fill
  area lights just outside them (hidden from camera, glossy **and transmission**, or they show through the glass),
  exposure +1.25 to +1.5, AgX with the look `AgX - Medium High Contrast`. Lamps: emissive opal with a warm point light.
- Match light by numbers, not by eye: the picture's brightness ratio between two surfaces (backrest vs seat, wall vs
  floor) decides between two setups.
- Cost on an M4 Max: 1952x1510 at 384 samples about 2 min a frame with scene build; 540x960 at 32 samples a few seconds.
  EEVEE does not suit these rooms (no portals, fill lights show): draft in Cycles at low samples instead.

## 7. Preview in the app, final in Blender
The app's 3D engine is where the room is looked at and retimed; Blender renders only the final.
1. Step `engine`: the built room exported as GLB models (the shell, and each arriving group with its origin at its base)
   into `scenes/assets/<board>/interior/`, its light baked in Cycles first (furniture hidden): a light map of the shell,
   a 360-degree probe of the room for the furniture, and the sky for the windows. About 3 minutes at 256 samples.
2. Step `take` with the scene: the take `<scene>@interior` (one `model` node per GLB, the choreography's arrivals and
   camera, the photoreal look: light map, probe, sky, AgX, contact shadows, accumulated draws), and the scene plays it.
   The creator previews it in the player and retimes it on the timeline like any take.
3. Step `reel` with the scene: Blender's final, its arrivals, lamps and camera read from the take where the timeline
   has them; its frames become a Blender take on the scene.
The choreography (`tools/interior/engine/choreography.json`, or `choreography.json` in the board's interior folder)
says which object arrives how and when, and the camera's keys in Blender metres; write the board's own to change it
before `take`. A changed room (layout, looks, a new model) needs `engine` again, then `take`.

## 8. The reel's motion (`anim.py`, run config `anim`)
The reel approach's rules, on the built room: 9:16, 15 s, 120 bpm; the shell and built-ins stand from the start; the
furniture arrives in the order a person notices it (rug, sofa, chair, tables, sideboard, plants, dining set, pampas,
the pendant lowering, lamps on last, on a bar), each settling, sliding, rising or lowering while it fades in (objects are
hidden until they arrive: dense foliage behind a transparent shader runs out of bounces and shows black); one
continuous camera move already under way on frame 1, ending on the hero picture cropped tall and drifting; curtains
breathe. `arrivals`, `camera` and `lamps_on` in the run config replace the defaults.

## 9. Gotchas
- The glTF importer leaves objects in quaternion rotation: set `rotation_mode = "XYZ"` before turning them.
- Blender 5.2: `ParticleSettings.child_nbr` is `child_percent`; actions are layered (find F-curves through the
  action's layers and the object's slot, not `action.fcurves`).
- trimesh keeps vertices apart where UVs differ unless `merge_vertices(merge_tex=True, merge_norm=True)`.
- Blender's brick texture draws tiles about twice the width asked: halve `tile_w` and `tile_h`.
