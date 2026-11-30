"""A generated toy made ready for the diorama: retopologised and re-baked.

The generator's mesh (two million faces) is cut along its texture's seams into hundreds of unconnected patches, each
with its own normals: reduced as it is, every patch reflects the sky at its own angle and the toy looks broken. So:

  1. a new surface: the mesh welded and remeshed into one watertight skin (voxels), then reduced with even triangles
     (the skin has no seams to tear along), smooth-shaded with its hard edges kept;
  2. new UVs for that surface (a few large islands);
  3. the generator's detail baked onto it from the full mesh: colour, occlusion/roughness/metal (as emission, so no
     light is in them), a tangent-space normal map (what the reduction took out of the shape), and where the lamps are;
  4. the paint evened out (the generator bakes the source picture's highlights into the colour), each finish given its
     roughness, and a glow map for what is lit (lamps by where they are, windows by their colour).

Turned so its front is +x, its base's middle at the origin, one unit long.

  Blender -b -P showcases/photography/v3/models/prep.py -- <name> [--faces N] [--size 2048] [--voxel .0022]
  reads interior/models/gen-raw/<name>-tripo.glb, writes interior/models/gen-<name>/model.glb (+ model.json, maps as PNG)
"""
import json, math, os, sys
import bpy, numpy as np
from mathutils import Matrix

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))))
DATA = os.path.join(os.environ.get("CS_MOTION_DATA", REPO), "interior", "models")
ARGS = sys.argv[sys.argv.index("--") + 1:]
NAME = ARGS[0]


def opt(k, d):
    return type(d)(ARGS[ARGS.index(k) + 1]) if k in ARGS else d


# Each toy: the turn (about z) that puts its front to +x, its faces, the voxel its skin is made of (of its length:
# small enough for its thinnest parts, spokes and railings), and what glows.
#   lamps: (x, y, z, radius) in the readied model's own frame (one unit long, base at z 0), where a lens is lit
#   glass: the height above which what is pale, colourless and not metal is a pane of clear glass (the windscreen)
#   windows: a rule on the baked colour (r, g, b, 0-1), its saturation s, value v and metal m, true where glass is lit
SPEC = {
    "car": dict(yaw=0.0, faces=44000, voxel=.0024, paint="red", lamps=[(.47, .152, .208, .034), (.47, -.152, .208, .034)], lamp_tint=(1, .9, .7), glass=.268),
    "engine": dict(yaw=math.pi / 2, faces=64000, voxel=.002, paint="black", lamps=[],
                   windows=lambda r, g, b, s, v, m: (m < .35) & (v > .62) & (s > .3) & (r > g) & (g > b * 1.25)),
    "tender": dict(yaw=math.pi / 2, faces=20000, voxel=.0024, paint="black", lamps=[]),
    "coach": dict(yaw=math.pi / 2, faces=36000, voxel=.002, paint="black", lamps=[],
                  windows=lambda r, g, b, s, v, m: (m < .35) & (v > .8) & (g > .66) & (b > .4) & (r > b)),
}
S = SPEC[NAME]
SIZE = opt("--size", 2048)
FACES = opt("--faces", S["faces"])
VOXEL = opt("--voxel", S["voxel"])

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "GPU"; sc.cycles.samples = 4
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
for d in p.devices:
    d.use = True


def only(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o


bpy.ops.import_scene.gltf(filepath=os.path.join(DATA, "gen-raw", f"{NAME}-tripo.glb"))
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()
hi = bpy.context.view_layer.objects.active
mw = hi.matrix_world.copy(); hi.parent = None; hi.matrix_world = mw
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if S["yaw"]:
    hi.data.transform(Matrix.Rotation(S["yaw"], 4, "Z"))
vs = np.empty(len(hi.data.vertices) * 3, np.float32); hi.data.vertices.foreach_get("co", vs); vs = vs.reshape(-1, 3)
lo_, hi_ = vs.min(0), vs.max(0)
k = 1 / (hi_[0] - lo_[0])
hi.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(lo_[0] + hi_[0]) / 2, -(lo_[1] + hi_[1]) / 2, -lo_[2])))
hi.name = "hi"
dims = (hi_ - lo_) * k
print("DIMS", [round(float(v), 4) for v in dims], "faces", len(hi.data.polygons), flush=True)

# ---- 1. the new surface ----
lo = hi.copy(); lo.data = hi.data.copy(); lo.name = NAME
sc.collection.objects.link(lo)
only(lo)
while lo.data.uv_layers:
    lo.data.uv_layers.remove(lo.data.uv_layers[0])
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=1e-5)                 # the seams' doubled vertices welded
bpy.ops.object.mode_set(mode="OBJECT")
print("WELDED", len(lo.data.vertices), "vertices", flush=True)
mod = lo.modifiers.new("skin", "REMESH"); mod.mode = "VOXEL"; mod.voxel_size = VOXEL; mod.adaptivity = 0; mod.use_smooth_shade = True
bpy.ops.object.modifier_apply(modifier=mod.name)
print("SKIN", len(lo.data.polygons), "faces", flush=True)
mod = lo.modifiers.new("dec", "DECIMATE"); mod.ratio = min(1, FACES / (len(lo.data.polygons) * 2)); mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()
try:
    bpy.ops.mesh.customdata_custom_splitnormals_clear()
except Exception:
    pass
lo.data.set_sharp_from_angle(angle=math.radians(50))       # hard edges stay hard, panels stay smooth
print("REDUCED", len(lo.data.polygons), "triangles", flush=True)

# ---- 2. its UVs ----
lo.data.uv_layers.new(name="UVMap")
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.002, area_weight=0.0, scale_to_bounds=False)
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.002)
bpy.ops.object.mode_set(mode="OBJECT")

# ---- 3. the bakes, from the full mesh onto the new surface ----
him = hi.data.materials[0]; nt = him.node_tree
bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
outn = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")


def upstream(sock):
    seen, todo = set(), [l.from_node for l in sock.links]
    while todo:
        n = todo.pop(0)
        if n in seen:
            continue
        seen.add(n)
        if n.type == "TEX_IMAGE" and n.image:
            return n
        todo += [l.from_node for i in n.inputs for l in i.links]
    return None


t_col, t_orm = upstream(bsdf.inputs["Base Color"]), upstream(bsdf.inputs["Roughness"]) or upstream(bsdf.inputs["Metallic"])
lom = bpy.data.materials.new(f"m_{NAME}"); lom.use_nodes = True
lo.data.materials.clear(); lo.data.materials.append(lom)
lnt = lom.node_tree
target = lnt.nodes.new("ShaderNodeTexImage"); lnt.nodes.active = target


def bake(name, kind="EMIT", non_color=False):
    img = bpy.data.images.new(name, SIZE, SIZE, alpha=False)
    if non_color:
        img.colorspace_settings.name = "Non-Color"
    target.image = img
    bpy.ops.object.select_all(action="DESELECT")
    hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
    bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=VOXEL * 2.5, max_ray_distance=VOXEL * 8, margin=8, use_clear=True)
    px = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(px)
    print("BAKED", name, flush=True)
    return img, px.reshape(SIZE, SIZE, 4)


# the shape's fine detail first, while the full mesh still has its own material
i_nrm, nrm = bake("normal", kind="NORMAL", non_color=True)
emit = nt.nodes.new("ShaderNodeEmission")
nt.links.new(emit.outputs[0], outn.inputs["Surface"])
nt.links.new(t_col.outputs["Color"], emit.inputs["Color"])
i_col, col = bake("color")
nt.links.new(t_orm.outputs["Color"], emit.inputs["Color"])
i_orm, orm = bake("orm", non_color=True)
# where the lamps are: white inside a small sphere round each lens
lamp = np.zeros((SIZE, SIZE), np.float32)
if S["lamps"]:
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    total = None
    for (x, y, z, r) in S["lamps"]:
        dist = nt.nodes.new("ShaderNodeVectorMath"); dist.operation = "DISTANCE"; dist.inputs[1].default_value = (x, y, z)
        nt.links.new(geo.outputs["Position"], dist.inputs[0])
        less = nt.nodes.new("ShaderNodeMath"); less.operation = "LESS_THAN"; less.inputs[1].default_value = r
        nt.links.new(dist.outputs["Value"], less.inputs[0])
        if total is None:
            total = less
        else:
            add = nt.nodes.new("ShaderNodeMath"); add.operation = "MAXIMUM"
            nt.links.new(total.outputs[0], add.inputs[0]); nt.links.new(less.outputs[0], add.inputs[1]); total = add
    nt.links.new(total.outputs[0], emit.inputs["Color"])
    _, lm = bake("lamp", non_color=True)
    lamp = lm[..., 0]

# ---- 4. the paint (a byte image's pixels are its stored sRGB values) ----
s_ = col[..., :3].copy()
mx, mn = s_.max(-1), s_.min(-1); d = mx - mn
sat = np.where(mx > 1e-5, d / (mx + 1e-8), 0)
hue = np.where(mx == s_[..., 0], ((s_[..., 1] - s_[..., 2]) / (d + 1e-8)) % 6, np.where(mx == s_[..., 1], (s_[..., 2] - s_[..., 0]) / (d + 1e-8) + 2, (s_[..., 0] - s_[..., 1]) / (d + 1e-8) + 4)) / 6
metal = orm[..., 2]
red = np.zeros(mx.shape, bool); cream = red.copy(); grey = red.copy()
if S["paint"] == "red":
    # the car's red: one lacquer red, its baked highlights and shadows pressed nearly flat (the stage reflects for real)
    red = ((hue < .05) | (hue > .94)) & (sat > .05) & (metal < .5)
    shade = .86 + .14 * np.clip((mx - .08) / .2, 0, 1)        # only its deep creases a little darker
    tgt = np.array([.84, .09, .065])
    for c in range(3):
        s_[..., c] = np.where(red, tgt[c] * shade, s_[..., c])
    # the cream: one cream, its baked shadows nearly gone
    cream = (~red) & (hue > .06) & (hue < .2) & (sat > .08) & (sat < .45) & (mx > .4) & (metal < .5)
    for c in range(3):
        s_[..., c] = np.where(cream, s_[..., c] * .1 + np.array([.93, .88, .76])[c] * .9, s_[..., c])
    print(f"PAINT red {red.mean() * 100:.0f}% cream {cream.mean() * 100:.0f}%", flush=True)
elif S["paint"] == "black":
    # charcoal greys made a lacquer black: the dark, colourless paint (and the sky it mirrored in the source picture)
    # pressed down, metal and colour kept
    grey = ((sat < .22) | ((hue > .5) & (hue < .75) & (sat < .5))) & (mx < .5) & (metal < .5)
    f = np.where(grey, np.clip(mx / .5, 0, 1) ** .6 * .6, 1.0)
    for c in range(3):
        s_[..., c] = np.where(grey, s_[..., c] * f, s_[..., c])
    # and the source picture's white highlights on that paint (the engine's and the tender's: the coach's panes are pale)
    if NAME != "coach":
        shine = ~grey & (sat < .12) & (mx < .92) & (metal < .5)
        for c in range(3):
            s_[..., c] = np.where(shine, .1, s_[..., c])
        grey = grey | shine
    else:
        # the coach: its pale blue-grey roof a dark charcoal, its orange one saturated orange
        roof = ~grey & (metal < .5) & (mx < .85) & (s_[..., 2] >= s_[..., 0] * .95)
        for c in range(3):
            s_[..., c] = np.where(roof, (.085, .09, .1)[c] * (.7 + .6 * mx), s_[..., c])
        grey = grey | roof
        orange = (hue > .02) & (hue < .12) & (sat > .35) & (mx > .3) & (metal < .5) & ~(S["windows"](col[..., 0], col[..., 1], col[..., 2], sat, mx, metal))
        # (pushed, not replaced: the panes are an orange that pales upward, and keep their gradient)
        h2, s2, v2 = hue * .4 + .062 * .6, np.clip(sat * 1.3, 0, 1), mx
        i6 = np.floor(h2 * 6).astype(int) % 6; f6 = h2 * 6 - np.floor(h2 * 6)
        p6, q6, t6 = v2 * (1 - s2), v2 * (1 - f6 * s2), v2 * (1 - (1 - f6) * s2)
        push = (np.choose(i6, [v2, q6, p6, p6, t6, v2]), np.choose(i6, [t6, v2, v2, q6, p6, p6]), np.choose(i6, [p6, p6, t6, v2, v2, q6]))
        for c in range(3):
            s_[..., c] = np.where(orange, push[c], s_[..., c])
        print(f"PAINT roof {roof.mean() * 100:.0f}% orange {orange.mean() * 100:.0f}%", flush=True)
    print(f"PAINT black {grey.mean() * 100:.0f}%", flush=True)
rgb2 = np.clip(s_, 0, 1)

# the finish: metal only where there is chrome, steel or brass, and each paint its own roughness (the stage halves it)
rough = orm[..., 1].copy()
chrome = (sat < (.07 if S["paint"] == "red" else .15)) & (mx > .3) & ~cream & ~red & ~grey
brass = (hue > .05) & (hue < .17) & (sat > .3) & (mx > .25) & (S["paint"] == "black")
metal2 = np.where(chrome | brass, metal, 0.0)
rough = np.where(metal2 > .5, np.clip(rough, .25, .6), np.maximum(rough, .42))
rough = np.where(red, .42, np.where(cream, .5, np.where(grey, .5, rough)))
orm[..., 0] = 1; orm[..., 1] = rough; orm[..., 2] = metal2
print(f"FINISH metal {(metal2 > .5).mean() * 100:.0f}%", flush=True)

# what glows
glow = np.zeros((SIZE, SIZE, 3), np.float32)
r_, g_, b_ = col[..., 0], col[..., 1], col[..., 2]
if S.get("windows"):
    w = S["windows"](r_, g_, b_, sat, mx, metal)
    glow += rgb2 * w[..., None]
    print(f"WINDOWS {w.mean() * 100:.2f}%", flush=True)
if S["lamps"]:
    lens = (lamp > .5) & ~red & (sat < .3)
    tint = np.array(S.get("lamp_tint", (1, .9, .7)))
    glow += (lens[..., None] * tint * np.clip(.35 + mx[..., None], 0, 1)).astype(np.float32)
    print(f"LAMPS {lens.mean() * 100:.2f}%", flush=True)
lit = bool(glow.max() > 0)

# the panes of clear glass: the faces above the body whose colour is pale, colourless and not metal get a material of
# their own (the stage draws it see-through)
panes = 0
if S.get("glass"):
    me = lo.data; n = len(me.polygons)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    ls = np.empty(n, np.int32); me.polygons.foreach_get("loop_start", ls)
    cuv = (uv[ls] + uv[ls + 1] + uv[ls + 2]) / 3
    ix = np.clip((cuv[:, 0] * SIZE).astype(int), 0, SIZE - 1); iy = np.clip((cuv[:, 1] * SIZE).astype(int), 0, SIZE - 1)
    cen = np.empty(n * 3, np.float32); me.polygons.foreach_get("center", cen); cen = cen.reshape(-1, 3)
    pick = (cen[:, 2] > S["glass"]) & (metal[iy, ix] < .5) & (sat[iy, ix] < .3) & (mx[iy, ix] > .3) & ~red[iy, ix] & ~cream[iy, ix]
    me.polygons.foreach_set("material_index", pick.astype(np.int32))
    panes = int(pick.sum())
    q = cen[pick]
    print(f"GLASS {panes} faces", q.min(0).round(3) if panes else "", q.max(0).round(3) if panes else "", flush=True)

out = os.path.join(DATA, f"gen-{NAME}"); os.makedirs(out, exist_ok=True)


def save(img, arr, file, half=False):
    px = np.ones((SIZE, SIZE, 4), np.float32); px[..., :3] = arr
    img.pixels.foreach_set(px.ravel()); img.update()
    if half:
        img.scale(SIZE // 2, SIZE // 2)
    img.filepath_raw = os.path.join(out, file); img.file_format = "PNG"; img.save(); img.pack()


save(i_col, rgb2, "color.png")
save(i_orm, orm[..., :3], "orm.png", half=True)
save(i_nrm, nrm[..., :3], "normal.png")
i_glow = None
if lit:
    i_glow = bpy.data.images.new("glow", SIZE, SIZE, alpha=False)
    save(i_glow, glow, "glow.png", half=True)

# ---- the new surface's material, as glTF reads one ----
lnt.nodes.remove(target)
b = next(n for n in lnt.nodes if n.type == "BSDF_PRINCIPLED")
tc = lnt.nodes.new("ShaderNodeTexImage"); tc.image = i_col
lnt.links.new(tc.outputs["Color"], b.inputs["Base Color"])
to = lnt.nodes.new("ShaderNodeTexImage"); to.image = i_orm
sep = lnt.nodes.new("ShaderNodeSeparateColor")
lnt.links.new(to.outputs["Color"], sep.inputs[0])
lnt.links.new(sep.outputs["Green"], b.inputs["Roughness"]); lnt.links.new(sep.outputs["Blue"], b.inputs["Metallic"])
tn = lnt.nodes.new("ShaderNodeTexImage"); tn.image = i_nrm
nm = lnt.nodes.new("ShaderNodeNormalMap")
lnt.links.new(tn.outputs["Color"], nm.inputs["Color"]); lnt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
if i_glow:
    tg = lnt.nodes.new("ShaderNodeTexImage"); tg.image = i_glow
    lnt.links.new(tg.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 1.0
if panes:
    gm = bpy.data.materials.new(f"m_{NAME}_glass"); gm.use_nodes = True
    gb = next(n for n in gm.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    gb.inputs["Base Color"].default_value = (.78, .86, .9, 1); gb.inputs["Alpha"].default_value = .2; gb.inputs["Roughness"].default_value = .08
    if hasattr(gm, "surface_render_method"):
        gm.surface_render_method = "BLENDED"
    else:
        gm.blend_method = "BLEND"
    lo.data.materials.append(gm)
bpy.data.objects.remove(hi, do_unlink=True)
only(lo)
glb = os.path.join(out, "model.glb")
bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                          export_image_format="AUTO", export_materials="EXPORT")
json.dump({"name": NAME, "made": "generated: Higgsfield (Nano Banana Pro picture from the creator's reference, Tripo H3.1 image to 3D), retopologised and re-baked by showcases/photography/v3/models/prep.py",
           "faces": len(lo.data.polygons), "dims": [round(float(v), 4) for v in dims], "lit": lit}, open(os.path.join(out, "model.json"), "w"), indent=1)
print(f"WROTE {glb} {os.path.getsize(glb) / 1e6:.1f} MB", flush=True)
