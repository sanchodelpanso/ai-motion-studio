"""
A take's world (export-world.ts) rendered in Blender Cycles:

    Blender -b --factory-startup --python blender_world.py -- <renders/world/name> [settings.json]

- meshes and materials: world.glb through Blender's glTF importer (glTF's Y up becomes Blender's Z up: x, −z, y)
- instances: each instanced prototype (inst<k>) drawn at its instances' matrices by one geometry-nodes modifier on a
  point mesh (a FLOAT4X4 attribute per point, Set Instance Transform), not an object per instance
- what glTF dropped (extras.json): bump maps (a Bump node), additive glows (emission over transparency), instance colours
- the camera and the look's lights: directional lights as suns, the hemisphere as the world's light, the background as
  what the camera sees; Black Studio's studio (one big softbox high on the far right, a faint strip on the near left)
  as emissive panels far out, seen only by the light
Writes <dir>/cycles.png (and world.blend with "blend": true). Settings (JSON, all optional): samples, width, height,
exposure (stops; the take's by default), sun (strength per unit of three.js intensity), sky, env, glow (additive glows'
strength), view (the take's tone mapping by default: "ACES 1.3", "AgX"…), look, bump,
key_angle, studio (false to leave the panels out), blend.
"""
import json, math, os, sys, time

import bpy
import numpy as np
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:]
DIR = os.path.abspath(argv[0])
S = {"samples": 256, "exposure": None, "sun": 1.0, "sky": 1.0, "env": 1.0, "view": None, "look": "None", "bump": 0.02,
     "key_angle": 3.0, "studio": True, "blend": False}
if len(argv) > 1:
    S.update(json.load(open(argv[1])) if os.path.exists(argv[1]) else json.loads(argv[1]))
X = json.load(open(os.path.join(DIR, "extras.json")))
t0 = time.time()


def say(*a):
    print("WORLD", *a, flush=True)


# three.js (y up) → Blender (z up): (x, y, z) → (x, −z, y), as the glTF importer turns the geometry
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
CI = C.inverted()
Cn = np.array(C, dtype=np.float32)


def vec(v):
    return Vector((v[0], -v[2], v[1]))


def srgb_lin(c):
    return c  # (three.js colours in the sidecar are already linear)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# --- meshes and materials ---------------------------------------------------------------------------------------------
bpy.ops.import_scene.gltf(filepath=os.path.join(DIR, "world.glb"), merge_vertices=False)
say(f"imported {len(bpy.data.objects)} objects, {len(bpy.data.materials)} materials in {time.time() - t0:.1f} s")

# --- instances --------------------------------------------------------------------------------------------------------
raw = np.fromfile(os.path.join(DIR, "matrices.f32"), dtype=np.float32)
cols = np.fromfile(os.path.join(DIR, "colors.f32"), dtype=np.float32) if os.path.getsize(os.path.join(DIR, "colors.f32")) else None


def gn_tree(proto):
    """Instance on Points (the prototype as the instance) → Set Instance Transform from the points' 'xf' matrix."""
    t = bpy.data.node_groups.new(f"instances {proto.name}", "GeometryNodeTree")
    t.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    t.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    n = t.nodes
    gi, go = n.new("NodeGroupInput"), n.new("NodeGroupOutput")
    info = n.new("GeometryNodeObjectInfo"); info.transform_space = "ORIGINAL"; info.inputs["Object"].default_value = proto
    iop = n.new("GeometryNodeInstanceOnPoints")
    attr = n.new("GeometryNodeInputNamedAttribute"); attr.data_type = "FLOAT4X4"; attr.inputs["Name"].default_value = "xf"
    sit = n.new("GeometryNodeSetInstanceTransform")
    L = t.links
    L.new(gi.outputs["Geometry"], iop.inputs["Points"])
    L.new(info.outputs["Geometry"], iop.inputs["Instance"])
    L.new(iop.outputs["Instances"], sit.inputs["Instances"])
    L.new(attr.outputs["Attribute"], sit.inputs["Transform"])
    L.new(sit.outputs["Instances"], go.inputs["Geometry"])
    return t


off = coff = 0
for d in X["instanced"]:
    proto = bpy.data.objects.get(d["name"])
    n = d["count"]
    m = raw[off * 16:(off + n) * 16].reshape(n, 4, 4).transpose(0, 2, 1)     # column-major → row-major matrices
    b = Cn @ m @ Cn.T                                                         # C · M · C⁻¹ (C is orthonormal)
    off += n
    if not proto:
        say(f"no prototype {d['name']}")
        continue
    me = bpy.data.meshes.new(d["name"] + " points")
    me.vertices.add(n)
    me.vertices.foreach_set("co", b[:, :3, 3].reshape(-1))
    a = me.attributes.new("xf", "FLOAT4X4", "POINT")
    a.data.foreach_set("value", b.transpose(0, 2, 1).reshape(-1))            # Blender's matrices are column-major
    if d["colors"] and cols is not None:
        c = me.attributes.new("icol", "FLOAT_COLOR", "POINT")
        rgb = cols[coff * 3:(coff + n) * 3].reshape(n, 3)
        c.data.foreach_set("color", np.concatenate([rgb, np.ones((n, 1), np.float32)], 1).reshape(-1))
        coff += n
    ob = bpy.data.objects.new(d["name"] + " instances", me)
    scene.collection.objects.link(ob)
    mod = ob.modifiers.new("instances", "NODES"); mod.node_group = gn_tree(proto)
    proto.hide_render = True; proto.hide_viewport = True
say(f"instanced {off} instances on {len(X['instanced'])} prototypes ({time.time() - t0:.1f} s)")

# --- what glTF dropped ------------------------------------------------------------------------------------------------
def principled(mat):
    return next((nd for nd in mat.node_tree.nodes if nd.type == "BSDF_PRINCIPLED"), None) if mat and mat.use_nodes else None


bumped = additive = icols = 0
by_name = {}
for mt in bpy.data.materials:
    by_name.setdefault(mt.name.split(".")[0], []).append(mt)
for d in X["materials"]:
    for mat in by_name.get(d["name"], []):
        if not mat.use_nodes:
            continue
        nt, bsdf = mat.node_tree, principled(mat)
        if d.get("bump") is not None and bsdf:
            img = bpy.data.images.load(os.path.join(DIR, "tex", f"t{d['bump']}.png"), check_existing=True)
            img.colorspace_settings.name = "Non-Color"
            tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = img
            bn = nt.nodes.new("ShaderNodeBump"); bn.inputs["Distance"].default_value = S["bump"] * (d.get("bumpScale") or 1)
            nt.links.new(tx.outputs["Color"], bn.inputs["Height"]); nt.links.new(bn.outputs["Normal"], bsdf.inputs["Normal"])
            bumped += 1
        if d.get("additive"):
            # a glow added on top (a halo, a wash): its texture × its colour as emission, as strong as the texture's alpha ×
            # its opacity, over full transparency — light added, never a surface
            out = next(nd for nd in nt.nodes if nd.type == "OUTPUT_MATERIAL")
            img = next((nd for nd in nt.nodes if nd.type == "TEX_IMAGE"), None)
            em, tr, ad = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeAddShader")
            col = (*d.get("color", [1, 1, 1]), 1)
            k = d.get("opacity", 1) * S.get("glow", 1)
            if img:
                cm = nt.nodes.new("ShaderNodeMix"); cm.data_type = "RGBA"; cm.blend_type = "MULTIPLY"; cm.inputs["Factor"].default_value = 1
                nt.links.new(img.outputs["Color"], cm.inputs["A"]); cm.inputs["B"].default_value = col
                nt.links.new(cm.outputs["Result"], em.inputs["Color"])
                st = nt.nodes.new("ShaderNodeMath"); st.operation = "MULTIPLY"; st.inputs[1].default_value = k
                nt.links.new(img.outputs["Alpha"], st.inputs[0]); nt.links.new(st.outputs[0], em.inputs["Strength"])
            else:
                em.inputs["Color"].default_value = col; em.inputs["Strength"].default_value = k
            nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], out.inputs["Surface"])
            additive += 1
        if d.get("instanceColor"):
            # each instance's colour (three.js's setColorAt) times the material's: on a lit material its base colour, on an
            # unlit one (a glow: the importer makes it an emission or background) the colour it shines
            targets = [bsdf.inputs["Base Color"]] if bsdf else [nd.inputs["Color"] for nd in nt.nodes if nd.type in ("EMISSION", "BACKGROUND")]
            for base in targets:
                at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_type = "INSTANCER"; at.attribute_name = "icol"
                mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 1
                if base.links:
                    nt.links.new(base.links[0].from_socket, mx.inputs["A"])
                else:
                    mx.inputs["A"].default_value = base.default_value
                nt.links.new(at.outputs["Color"], mx.inputs["B"]); nt.links.new(mx.outputs["Result"], base)
            icols += 1 if targets else 0
# a shape that only casts shadow in the player (the look's window): unseen by the camera and in reflections, its shadow kept
shadow_only = {d["name"] for d in X["materials"] if d.get("shadowOnly")}
hidden = 0
slats = []
for ob in bpy.data.objects:
    if ob.type == "MESH" and any(s.material and s.material.name.split(".")[0] in shadow_only for s in ob.material_slots):
        ob.visible_camera = False; ob.visible_diffuse = False; ob.visible_glossy = False; ob.visible_transmission = False; ob.visible_volume_scatter = False
        hidden += 1; slats.append(ob)
# (an opaque material of their own: the importer makes an unlit one see-through to every ray but the camera's, and shadow
# rays went straight through the slats)
if slats:
    blocker = bpy.data.materials.new("window-slat")
    for ob in slats:
        for s in ob.material_slots:
            s.material = blocker
say(f"materials: {bumped} bump maps, {additive} additive glows, {icols} instance-coloured, {hidden} shadow-only")

# --- camera -----------------------------------------------------------------------------------------------------------
cm = X["camera"]
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
scene.collection.objects.link(cam); scene.camera = cam
q = cm["quaternion"]
from mathutils import Quaternion
Mt = Matrix.Translation(Vector(cm["position"])) @ Quaternion((q[3], q[0], q[1], q[2])).to_matrix().to_4x4()
# (C · M, not C · M · C⁻¹: a camera's own axes — looking down −Z, +Y up — are the same in both, unlike a mesh's geometry,
# which the importer turned)
cam.matrix_world = C @ Mt
cam.data.sensor_fit = "VERTICAL"; cam.data.angle_y = math.radians(cm["fov"])
cam.data.clip_start = max(0.1, cm["near"]); cam.data.clip_end = max(cm["far"], 1) * 4
fw, fh = X.get("frame", [1600, 900])
scene.render.resolution_x = S.get("width", 1920 if fw >= fh else 1080)
scene.render.resolution_y = S.get("height", round(scene.render.resolution_x * fh / fw))

# --- light ------------------------------------------------------------------------------------------------------------
dirs = [l for l in X["lights"] if l["type"] == "DirectionalLight"]
named = any(l.get("name") for l in dirs)
# the key: the light the look names so, else the strongest
key = next((l for l in dirs if l.get("name") == "key"), None) or (max(dirs, key=lambda l: l["intensity"]) if dirs and not named else None)
# The window's slats shade only the window light in the player (the keys' shadows begin past them): here the keys ignore
# them (Cycles shadow linking, the slats excluded from their blockers), and the window light is two suns, the part a
# shadow takes away (shadow.intensity) shaded by everything, the rest by everything but the slats, so it comes out as
# three.js's mix(1, shadow, intensity). Its sun is as wide as the player's blur: some 80 across, 2700 below the slats.
open_sky = None
if slats:
    open_sky = bpy.data.collections.new("window-slats")
    for ob in slats:
        open_sky.objects.link(ob)
    for co in open_sky.collection_objects:
        co.light_linking.link_state = "EXCLUDE"
def sun(name, l, energy, angle, blocked_by_slats):
    lamp = bpy.data.lights.new(name, "SUN")
    lamp.energy = energy; lamp.color = l["color"]; lamp.angle = math.radians(angle)
    lamp.use_shadow = bool(l["castShadow"])
    ob = bpy.data.objects.new(lamp.name, lamp); scene.collection.objects.link(ob)
    ob.rotation_euler = vec(l["direction"]).to_track_quat("-Z", "Y").to_euler()
    if open_sky and not blocked_by_slats:
        ob.light_linking.blocker_collection = open_sky
for l in dirs:
    e = l["intensity"] * S["sun"]
    if l.get("name") == "window":
        si = max(0.0, min(1.0, l.get("shadowIntensity", 1)))
        if si > 0: sun("window", l, e * si, 1.7, True)
        if si < 1: sun("window-open", l, e * (1 - si), 1.7, False)
    else:
        sun("key" if l is key else (l.get("name") or "fill"), l, e, S["key_angle"] if l is key else 6.0, False)

world = bpy.data.worlds.new("world"); scene.world = world; world.use_nodes = True
wn = world.node_tree.nodes; wl = world.node_tree.links
wout = next((nd for nd in wn if nd.type == "OUTPUT_WORLD"), None) or wn.new("ShaderNodeOutputWorld")
for nd in list(wn):
    if nd.type != "OUTPUT_WORLD":   # (bpy wrappers are new objects each time: compare what they are, not identity)
        wn.remove(nd)
hemi = next((l for l in X["lights"] if l["type"] == "HemisphereLight"), None)
# the light from around: the hemisphere's sky above and ground below (three.js's HemisphereLight), what the camera sees: the
# background colour
tc = wn.new("ShaderNodeTexCoord"); sep = wn.new("ShaderNodeSeparateXYZ"); wl.new(tc.outputs["Generated"], sep.inputs[0])
mr = wn.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -1; mr.inputs["From Max"].default_value = 1
wl.new(sep.outputs["Z"], mr.inputs["Value"])
mix = wn.new("ShaderNodeMix"); mix.data_type = "RGBA"
sky_c = (hemi["color"] if hemi else [0, 0, 0]); gnd_c = (hemi["ground"] if hemi and hemi["ground"] else [0, 0, 0])
mix.inputs["A"].default_value = (*gnd_c, 1); mix.inputs["B"].default_value = (*sky_c, 1)
wl.new(mr.outputs["Result"], mix.inputs["Factor"])
# (÷ π: three.js's hemisphere irradiance goes through its Lambert 1/π; a Blender world of strength I lights white at I)
light_bg = wn.new("ShaderNodeBackground"); light_bg.inputs["Strength"].default_value = (hemi["intensity"] if hemi else 0) / math.pi * S["sky"]
wl.new(mix.outputs["Result"], light_bg.inputs["Color"])
cam_bg = wn.new("ShaderNodeBackground"); cam_bg.inputs["Color"].default_value = (*(X.get("background") or [0, 0, 0]), 1)
lp = wn.new("ShaderNodeLightPath"); ms = wn.new("ShaderNodeMixShader")
wl.new(lp.outputs["Is Camera Ray"], ms.inputs["Fac"]); wl.new(light_bg.outputs[0], ms.inputs[1]); wl.new(cam_bg.outputs[0], ms.inputs[2])
wl.new(ms.outputs[0], wout.inputs["Surface"])

if S["studio"]:
    # Black Studio's studio (the board turn's PMREM room): panel(80, 56, 22, 40, −28, white × 1.6) and
    # panel(36, 14, −40, 16, 30, #cfd8e6 × .35) in a 100-unit room, scaled far out (the environment is at infinity)
    D = 40000.0
    for nm, (w, h, c, col, k) in {"softbox": (80, 56, (22, 40, -28), (1, 1, 1), 1.6), "strip": (36, 14, (-40, 16, 30), (.62, .69, .79), .35)}.items():
        dist = math.sqrt(sum(x * x for x in c)); s = D / dist
        bpy.ops.mesh.primitive_plane_add(size=1)
        p = bpy.context.active_object; p.name = nm
        p.scale = (w * s, h * s, 1)
        p.location = vec([x * s for x in c])
        p.rotation_euler = (-vec(c)).to_track_quat("Z", "Y").to_euler()   # facing the middle
        mt = bpy.data.materials.new(nm); mt.use_nodes = True
        nn = mt.node_tree.nodes; nn.remove(nn["Principled BSDF"])
        em = nn.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*col, 1)
        em.inputs["Strength"].default_value = k * X.get("environmentIntensity", 1) * S["env"]
        mt.node_tree.links.new(em.outputs[0], nn["Material Output"].inputs["Surface"])
        p.data.materials.append(mt)
        p.visible_camera = False; p.visible_shadow = False

# --- render -----------------------------------------------------------------------------------------------------------
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"; prefs.get_devices()
for dev in prefs.devices:
    dev.use = dev.type != "CPU"
scene.cycles.device = "GPU"
scene.cycles.samples = S["samples"]; scene.cycles.use_adaptive_sampling = True; scene.cycles.adaptive_threshold = 0.01
scene.cycles.use_denoising = True
# the take's own tone mapping (three.js: 4 ACES Filmic, 6 AgX, 7 Neutral, 0/1 none/linear) and exposure (in stops here)
VIEWS = {4: "ACES 1.3", 6: "AgX", 7: "Khronos PBR Neutral", 0: "Standard", 1: "Standard"}
scene.view_settings.view_transform = S["view"] or VIEWS.get(X.get("toneMapping"), "AgX")
scene.view_settings.look = S["look"]
scene.view_settings.exposure = S["exposure"] if S["exposure"] is not None else math.log2(max(1e-4, X.get("exposure", 1)))
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.join(DIR, S.get("out", "cycles.png"))
if S["blend"]:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(DIR, "world.blend"))
t1 = time.time()
bpy.ops.render.render(write_still=True)
say(f"rendered {scene.render.resolution_x} × {scene.render.resolution_y} at {S['samples']} samples in {time.time() - t1:.1f} s "
    f"(set up in {t1 - t0:.1f} s) → {scene.render.filepath}")
