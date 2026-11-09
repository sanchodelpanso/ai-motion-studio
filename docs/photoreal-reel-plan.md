**Photoreal reel — interior pictures to a path-traced 3D reel**

Status: **Learnings from the 6 November 2026 test, for the creator's review.** The test took one object from the Oak & Linen reel's references (the bouclé lounge chair) from a picture to a Cycles render matched to the reference, and to the mesh library. Its tools are prototypes outside the repo, in `~/tools/trellis-run/` (scripts, configs, logs, renders) and `~/tools/trellis-mac/` (the TRELLIS.2 port). Nothing here is built into the app yet. Section IDs (PR-xx) are stable. Like the other plans, it carries no time estimates.

Two results to look at first:

- `~/tools/trellis-run/renders/final-match.png` is the chair rendered from the reference's angle. Set it beside `inputs/boucle-chair.png`.
- `scenes/models/boucle-lounge-chair-mw5gignw.glb` is the same chair as a light, baked library model.

---

**PR-01 · What the test showed**

- **Generated models beat code-built ones for organic pieces.** The agent's component had a wrong silhouette, wrong colours and striped wood. TRELLIS.2 gave the right form from one picture: the sculpted walnut uprights, the floating backrest, the rounded seat.
- **A near-photoreal render is reachable from the angle the picture was taken from.** The model is dressed in CC0 PBR materials with tints measured against the reference, under an interior HDRI and a window key. Bouclé loops, oiled walnut grain and contact shadows all read.
- **From other angles, generation's limits show.** Surfaces the picture never showed are invented. The front of the backrest came out lumpy, and there were small holes. Every angle the reel's camera passes through has to be checked (PR-10).
- **The references disagree, because they are AI-generated.** The book spines carry nonsense text, which gives it away. The sofa picture shows two separate walnut uprights per side. The hero picture shows one solid slab, and a warmer, darker brown. A generator cannot reconcile two different chairs, so one picture has to be canonical (PR-03).
- **Real CC0 materials do most of the work.** The same mesh went from "CG" to "photo" by changing materials and light alone.

**PR-02 · The pipeline, per object**

1. **Survey** (PR-03): the inventory entry. What the object is, its real size, its canonical picture and crop.
2. **Route.** Choose one:
   - a library model (Poly Haven, or a model already in `scenes/models/`)
   - generated with TRELLIS.2 (PR-04)
   - built in code: boxes, cabinets, walls, tiles, frames
3. **Clean** (PR-05): weld, fill holes, split materials, iron the upholstery, scale to real size.
4. **Dress** (PR-06): CC0 PBR sets, box-projected, tinted to measured reference colours.
5. **Light and frame** (PR-07): HDRI and key, with the camera matched by silhouette.
6. **Gate** (PR-10): checks that need no model.
7. **Two outputs** (PR-09):
   - the full asset for the Blender final
   - a light baked GLB for the JS animatic and the mesh library

Each object's look is one JSON config (`looks/chair.json`): model, size, materials and their tints, rug, HDRI, key, camera and render. Every step reads it, so a look is tuned one number at a time and can be re-run.

**PR-03 · References and survey**

- **Canonical picture.** When references disagree, the object's design comes from the picture the reel ends on (the hero view). That is what the viewer compares against.
- **Generate from the clearest view of that design.** The input matters as much as the model:
  - From the sofa picture, which shows the whole chair, it came out right.
  - From the hero picture, where the chair is half hidden, seed 7 became a two-seat bench and seed 3 a boxy chair.
- **If the hero view hides the object**, choose one:
  - another picture that shows the hero's design in full
  - an image model asked for a clean product view of that design
  - accept the other picture's design
- **Crop generously.** Give the cutout room around the object. Check the mask before generating: the gap between two uprights was filled in as solid.
- **Size.** The survey records each object's real size in cm (the chair: about 68 × 77 × 74), and generation output is scaled to it.

**PR-04 · Generating models with TRELLIS.2 locally**

- **Where it runs.** The community Mac port (`shivampkumar/trellis-mac`) runs on the M4 Max with 64 GB.
  - At 512: about 1.5–2.5 minutes per seed, plus 11–18 s to bake textures.
  - At `1024_cascade`: about 15 minutes, and not better. The port reduces both to about 200K faces before baking, and the 1024 model added a tear and lumpier cushions. **512 is the default.**
- **Seeds.** Generate 3–4 and keep the best:
  - Seed 42 came out torn and see-through. The same seed through the plain-PyTorch path tore the same way, so the model is at fault, not the port.
  - Seed 7 came out clean.
  - Reject torn seeds automatically by counting boundary edges.
  - Reject wrong proportions by comparing against the survey size: the bench was 1.0 × 0.53, against a chair of about 0.9 × 1.0.
- **Input.** An RGBA cutout skips TRELLIS's own background removal. `cutout.py` makes one with BiRefNet and saves the mask for checking.
- **Setup fixes the port needed:**
  - C++20 in the five Metal modules' builds, because PyTorch 2.15 requires it. This is the port's PR #17.
  - The Eigen submodule for `o_voxel`.
  - `einops`.
  - `fill_holes` re-enabled, as in the port's PR #11. It is harmless, but it did not cause or cure the tears.
  - Background removal on the open `ZhengPeng7/BiRefNet` (MIT), cast to full precision, in place of the gated, non-commercial `briaai/RMBG-2.0`. This is done in `run.py`, without editing the port.
- **Licences, before anything is published:**
  - The TRELLIS.2 weights and its DINOv3 image encoder carry their own terms, and DINOv3's restrict commercial use.
  - Poly Haven and ambientCG are CC0.
  - This needs settling before a reel made this way is posted commercially.

**PR-05 · Cleaning a generated model**

- **Weld first.** glTF splits vertices along every UV seam, and TRELLIS's atlas has hundreds of islands: 39,063 seam vertices on the chair. Unwelded, smoothing tears the patches apart, and neighbour checks stop at seams.
- **Fill small holes** (up to 16 edges): 35 on the chair. Left open, they render as dark specks.
- **Split materials by the colour TRELLIS baked:**
  - Two clusters on brightness: the darker one is the wood.
  - Then a neighbour-majority vote to clean the specks.
  - The chair split cleanly at 25% wood. A flat-colour render (`mode: "seg"`) checks it in seconds.
- **Iron the upholstery.** A volume-keeping Laplacian smooth runs on fabric faces only, with the wood border pinned.
  - It softens the broad lumps on invented surfaces but does not remove them.
  - Removing them is the next step: a voxel remesh of the fabric, then a fresh unwrap (PR-12).

**PR-06 · Materials**

- **Library.** `fetch.py ph:<id> acg:<id> --res 2k` fetches CC0 sets into `materials/<id>/`. Each gets a `material.json` with the source, licence, map files and **the real size of one tile**, which Poly Haven publishes.
  - The chair used `curly_teddy_natural` (colour), `wool_boucle` (relief), `walnut_veneer`, `herringbone_parquet` and ambientCG `Carpet016`.
  - At 2K, the six sets took 79 MB.
- **Box projection.** Every texture is projected from the object's own coordinates, so a generated model's fragmented UVs never matter.
- **Colour and relief can come from different sets.** `wool_boucle` has true bouclé loops but a plaid colour. Its relief went under the plain tinted colour of `curly_teddy` (`bump_id`).
- **Scale the relief to the real thing.** At tile scale 0.45, the bouclé loops came out under 1 mm, smaller than a pixel, and the fabric read as felt. At 2.0 they are 3–5 mm, as in the reference.
- **Cavity darkening.** The relief's own height darkens the hollows and lightens the tips (`cavity: [0.45, 1.3]`). This is what makes bouclé speckle.
- **Tints are measured, not guessed.** `colormatch.py` compares the median colour of the same patch in the reference and the render, and scales each material's tint by the ratio in linear light.
  - The ratio is damped, so repeated rounds converge.
  - Two rounds brought fabric, walnut and floor to within 2–8%.
  - Patches must be one material only. Two boxes that took in the walnut upright pulled the fabric 40% too light, and judging by eye missed it.
  - Automating patch choice from the seg render's mask is the next step (PR-12).

**PR-07 · Light and camera**

- **Light.**
  - An interior HDRI (Poly Haven `lebombo`), rotated so the camera faces a room wall and not a blown-out window.
  - A large area key at window size.
  - AgX.
- **Match the light by numbers.** The reference's backrest and seat measure 108 and 96, a nearly flat gradient.
  - A side-on key read 168 and 63: dramatic and wrong.
  - A softer key read 119 and 97.
  - The ratio decides, before the eye does.
- **Camera.** Matched by silhouette in flat-colour renders (azimuth, elevation, distance), at a few seconds each on the CPU.
  - The sofa picture's angle is about 222° at 15° and 1.7 m with a 50 mm lens.
  - The hero picture's is about 288° at 14° and 1.8 m.
  - f/4 depth of field softens the background as in the references.

**PR-08 · Rendering**

- **Speed.** Cycles on the Metal GPU rendered the chair at 1040 × 1120 with 512 adaptive samples, denoised, in under 10 s.
  - A full room with many objects and lights will be heavier.
  - A 15 s reel is 450 frames.
  - The reel's render budget is measured on the assembled room, not extrapolated from one chair.
- **Look-dev passes** ran on the CPU at 520 × 560 and 64 samples, about 10 s each. That leaves the GPU free for generation runs.

**PR-09 · Two outputs per asset**

- **Full asset, for the Blender final.**
  - The cleaned 200K-face mesh with its procedural, box-projected PBR materials.
  - Saved as a `.blend` (`renders/final-match.blend`).
- **Light asset, for the JS animatic and the mesh library.**
  - Decimated to 60K faces.
  - **A fresh Smart UV unwrap.** Baking into TRELLIS's atlas after decimation smeared patches across the model: decimated islands overlap and overwrite each other.
  - Albedo, roughness and a normal map that carries the bouclé loops, baked at 2K.
  - Two glTF materials, the fabric keeping its sheen as `KHR_materials_sheen`, with JPEG textures.
  - 3.0 MB. It sits in `scenes/models/` with the library's sidecar and its source picture, and the app's GLB reader parses it.
- **The motion graph cannot load GLBs yet.** Three.js has `GLTFLoader`, but `src/mg` does not use it. Wiring it is the step that puts library models into the animatic.

**PR-10 · Gates that need no model**

Each check runs before the next step:

- **Generation:** boundary-edge count (torn or not), and bounding box against the survey size (bench or chair).
- **Split:** a seg render, plus the wood fraction against what the picture shows.
- **Colour:** per-material delta against the reference of 5% or less, from pure-material patches.
- **Angles:** a render from every angle the reel's camera passes through, not only the reference's. This is where invented surfaces show.
- **Library copy:** a render of the GLB alone, so a bad bake shows before anything places it.

**PR-11 · From one chair to a room**

This fills in the stages proposed earlier (survey, library, animatic in JS, bridge to Blender, final):

1. **Survey** writes the inventory with the canonical picture per object (PR-03).
2. **Per object**, its route (PR-02). Generated objects go through PR-04 to PR-06 with one look config each, and both outputs land in the libraries.
3. **The room** is assembled from the light assets in the JS animatic: layout, arrivals on the beat, camera.
4. **The bridge** carries layout, timing and camera into Blender. There, each light asset is swapped for its full asset, and the room's light is matched to the hero picture by the PR-07 method.
5. **Gates** (PR-10) run along the reel's camera path, then the final renders.

**PR-12 · Open decisions and next steps**

1. **Canonical reference when references disagree.** Recommended: the hero picture's design. Its seat is less visible, so it needs a clean view from somewhere (PR-03).
2. **Move the prototypes into the repo.** Candidate homes:
   - `fetch.py` → a material library tool
   - `lookdev.py` and `colormatch.py` → `tools/blender/`
   - `run.py` and `cutout.py` → a TRELLIS tool beside the mesh store

   Python files do not restart the API; any `.ts` wiring does, so check runs first.
3. **GLB loading in the motion graph** (PR-09).
4. **Fabric remesh** for invented surfaces (PR-05), and **automatic colour patches** from the seg mask (PR-06).
5. **Licences** for published reels (PR-04).

**PR-13 · The room still (first pass, 6–7 November)**

The hero picture was rebuilt as one Cycles scene. The prototype is in `~/tools/trellis-run/room/`:

| File | What it does |
|---|---|
| `inventory.json` | Routes each object: generated, library or built. |
| `prep.py` | Makes the cutouts. |
| `batch.py`, `regate.py` | TRELLIS loaded once; checks on each result. |
| `fit_yaw.py` | Finds each generated model's turn by silhouette. |
| `floorpick.py` | Converts picture positions to floor positions. |
| `chevron.py` | Lays the chevron floor. |
| `layout.json`, `looks.json`, `room.py`, `asset.py` | The room itself. |

Latest still: `renders/hero-pass2.png`; the full-size render is `renders/hero-still.png` with its `.blend`.

- **Camera from the picture.** Two perpendicular walls' vanishing points fix the focal length and the turn.
  - Here: 1159 px at 1952 wide (a 66° vertical field), turned 30°, level, horizon at row 619, so the frame is shifted down.
  - The tall unit's top and bottom give the eye height: 1.6 m.
  - The window corner then fixes the camera's position.
  - Objects go where the picture shows them touching the floor (`floorpick.py`).
- **AI-generated pictures are not metrically consistent.** Vanishing lines from different surfaces disagree, and the worktop and the sideboard picks contradict the walls. Fit the structure, accept compromises, and judge by eye at the end.
  - Framing is still off: everything sits about 15–20% too close and too far right. Moving the camera back is the next fix.
- **Reading the picture changes the layout.** The "door seams on the tall unit's side" meant the kitchen sits in an alcove behind the window wall, with the tall run along its side. The JS layout had missed this.
- **Generation failures, all caught by the checks:**
  - **Notched cutouts.** Subtracting an occluder (the chair in front of the sofa) leaves a notch, and TRELLIS models it literally. Built the sofa instead.
  - **Wispy objects.** Pampas came out as flat cards printed with the photo, every seed (shape scores 1.9–8.4). Built it instead: a ribbed vase, plus plumes of curve strands.
  - **What works:** the lounge chair (2 of 4 seeds clean) and the fig (all 4 convincing, scored by eye).
- **Checks, calibrated.**
  - The open-edge share needs a true weld: trimesh keeps UV-seam vertices apart unless told `merge_tex=True`.
  - Known clean meshes score 0.0016–0.0025; torn or cracked ones 0.0066 or more. The furniture line is 0.004.
  - Plants are open by nature and are judged by eye.
  - The shape check (footprint against height, against the survey size) caught both the bench and the flat cards.
- **Gotchas:**
  - The glTF importer leaves objects in quaternion rotation mode, which ignores `rotation_euler`.
  - Blender 5.2 renamed `child_nbr` to `child_percent`.
  - A turn fitted by silhouette is weak for chairs (scores 0.745–0.789), so confirm by eye.
- **Interior light.** An overcast HDRI through two doors leaves the room black.
  - What worked: portals in the openings, invisible window-fill area lights just outside them, an HDRI strength of 6, exposure +1.25…+1.5, and AgX Medium High Contrast.
  - The lamps are emissive opal with warm point lights inside.
  - The reference's look is bright and airy, with deeper tones than a flat exposure gives.
- **Render cost.** 1952 × 1510 at 384 adaptive samples took 1 min 56 s in all on the M4 Max (GPU and CPU together), of which about 30–40 s is scene build and textures. Half size at 128 samples took 26 s.
  - A 9:16 1080 × 1920 frame has about 70% of those pixels.
  - At this quality, 450 frames is several hours. Measure on the final scene before committing.
- **Still missing for "near photoreal":**
  - framing (camera back)
  - the dining set's scale and finer chairs
  - the sideboard ceramics (Poly Haven `ceramic_vase_01/02/04`)
  - a textured rug
  - door seams on the tall unit's room-facing end
  - limewash mottling on the walls
  - the books and the bowl
