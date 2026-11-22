"""
The Blender round trip, step 3 (Blender's half): a recorded take (render-take.ts) built and keyed in the Cream Studio and
rendered in Cycles. A node with a model polished in Blender comes from its .blend (the GLB the app plays is that
.blend's export, so the parts and their names match); a node drawn by code comes from its glTF. Every frame keys the
camera, each node's root (world), its named parts (each relative to its parent) and its opacity.
  blender -b --factory-startup --python scripts/model-trip/blender_take.py -- <dir> [--samples 48] [--width 1920] [--engine cycles|eevee] [--world studio|desk]
--world desk is the Archive Desk (library/looks3d/archive-desk): the take's millimetres as metres / 1000, the scanned
desk, and the lamp node's light rebuilt as mtlib.desk_lamp, its energy keyed from its "on" channel. A canvas recorded as
an image sequence (a page that scrolls) plays as one; a node's "glow" channel keys its emission, and its "pale" channel
(an unlit model, 1, turning to its colours, 0: the memory video's kit paleTo) mixes each of its materials toward a
matte paper white.
"""
import json
import math
import os
import sys
import time

import bpy
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mtlib  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
DIR = os.path.abspath(argv[0])
opt = lambda name, d: type(d)(argv[argv.index(name) + 1]) if name in argv else d  # noqa: E731
SAMPLES, WIDTH, ENGINE, WORLD = opt("--samples", 48), opt("--width", 1920), opt("--engine", "cycles"), opt("--world", "studio")
EXPOSURE = opt("--exposure", 0.0)   # the studio's exposure, in stops (a take of mostly white paper reads brighter than the players)
NOISE, DENOISE = opt("--noise", .01), opt("--denoise", 1)
MOTION_BLUR = opt("--motion-blur", 0)   # Blender's own motion blur (render-take --motion-blur)   # Cycles' adaptive threshold and its denoiser (render-take --noise, --no-denoise)
START, END = opt("--start", 1), opt("--end", 0)   # a part of the frames, for renders run side by side (render-take --jobs)
K = .001 if WORLD == "desk" else 1.0   # the desk's millimetres as Blender's metres
S = Matrix.Scale(K, 4)
LAMPS = {"desk-lamp-3d"}   # nodes that are light, rebuilt in Blender rather than imported
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
REC = json.load(open(os.path.join(DIR, "record.json")))
# the board's own studio, when it has one (storyboards/motion/<board>/look/blender.json): its world, light, exposure and
# finish, so a board whose look is turned from the library's renders in Blender the way it plays
# (a take with a look turn of its own has its own studio too, takes/<key>/blender.json: the board's dark take, say)
_takefile = os.path.join(ROOT, "storyboards", "motion", REC.get("board", ""), "takes", REC.get("key", "") or "-", "blender.json")
_lookfile = os.environ.get("BLENDER_LOOK") or (_takefile if os.path.exists(_takefile) else os.path.join(ROOT, "storyboards", "motion", REC.get("board", ""), "look", "blender.json"))
LOOK = json.load(open(_lookfile)) if WORLD == "studio" and os.path.exists(_lookfile) else {}
PALE = LOOK.get("pale", "#f3efe5")
t0 = time.time()
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
Ci = C.inverted()


def say(*a):
    print("[model-trip]", *a, flush=True)


def m4(e):
    return Matrix([e[0:4], e[4:8], e[8:12], e[12:16]]).transposed()   # three.js keeps matrices column by column


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
built = {}
for nid, n in REC["nodes"].items():
    if WORLD == "desk" and n["type"] in LAMPS:
        continue
    before = set(bpy.data.objects)
    if n.get("blend"):
        with bpy.data.libraries.load(os.path.join(ROOT, n["blend"]), link=False) as (src, dst):
            dst.objects = list(src.objects)
        for o in dst.objects:
            if o is None:
                continue
            if o.get("studio") or o.type in ("CAMERA", "LIGHT"):
                bpy.data.objects.remove(o, do_unlink=True)
            else:
                scene.collection.objects.link(o)
    else:
        try:
            bpy.ops.import_scene.gltf(filepath=os.path.join(DIR, "nodes", f"{nid}.glb"))
        except RuntimeError as e:   # one part Blender cannot read leaves the rest of the frame to render
            say(f"{nid}: its glTF did not import, left out ({str(e).splitlines()[0][:160]})")
            continue
    new = [o for o in bpy.data.objects if o not in before]
    if not new:
        continue
    parts, copies = {}, {}
    for o in new:
        name = o.get("part", o.name)
        parts[name] = o
        o.name = f"{nid}:{name}"
        if o.type == "MESH":   # its own materials, so its opacity is its own
            for slot in o.material_slots:
                if slot.material is not None:
                    slot.material = copies.setdefault(slot.material.name, slot.material.copy())
    root = parts.get(n.get("root") or nid) or next(o for o in new if o.parent is None)
    named = set().union(*[set(f["parts"]) for f in n["frames"]])
    for o in [root] + [parts[p] for p in parts if p in named]:
        o.rotation_mode = "QUATERNION"
    # a canvas that redraws plays as its recorded image sequence, wherever its first look was used (colour, emission)
    for mesh, first in (n.get("sequences") or {}).items():
        o = parts.get(mesh)
        if o is None or o.type != "MESH":
            say(f"{nid}: no mesh {mesh} for its canvas sequence"); continue
        seq = bpy.data.images.load(os.path.join(DIR, first)); seq.source = "SEQUENCE"
        for slot in o.material_slots:
            nodes = slot.material.node_tree.nodes if slot.material and slot.material.use_nodes else []
            # the canvas is the picture behind Base Color (the paper's normal map must stay the paper's)
            bsdf = next((x for x in nodes if x.type == "BSDF_PRINCIPLED"), None)
            def source(sock, depth=0):
                for l in (sock.links if sock is not None else []):
                    if l.from_node.type == "TEX_IMAGE":
                        return l.from_node.image
                    if depth < 4:
                        for inp in l.from_node.inputs:
                            got = source(inp, depth + 1)
                            if got is not None:
                                return got
                return None
            # (an unlit canvas, MeshBasicMaterial, comes in as an emission shader with no BSDF: its one picture is the canvas;
            # without this its words stayed as its last look, blank once a tag had gone, for the whole video: 2026-11-20)
            canvas = source(bsdf.inputs["Base Color"]) if bsdf is not None else next((x.image for x in nodes if x.type == "TEX_IMAGE" and x.image is not None), None)
            for node in nodes:
                if node.type == "TEX_IMAGE" and canvas is not None and node.image == canvas:
                    node.image = seq
                    node.image_user.frame_duration = len(REC["times"]); node.image_user.frame_start = 1; node.image_user.frame_offset = 0
                    node.image_user.use_auto_refresh = True
    # each mesh by its number in the player (its glTF extra "vis"), so each frame hides what the player hides there
    vis = {}
    for o in new:
        # a mesh the player draws without a shadow (written words, chalk, flat prints) casts none here either
        if o.get("cast") == 0:
            o.visible_shadow = False
            for c in o.children_recursive:
                c.visible_shadow = False
        if "vis" in o.keys():
            # (several: a mesh the recorder split by its instances' colours; and an instanced mesh comes in as an empty with a
            # child per instance, which hiding the empty does not hide: its meshes go with its number)
            vis.setdefault(int(o["vis"]), []).extend([o] + ([c for c in o.children_recursive if c.type == "MESH"] if o.type == "EMPTY" else []))
    # each material's own alpha, so a fade multiplies it (glass stays glass, a solid board stays solid at a = 1)
    for m in copies.values():
        bsdf = next((x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if m.use_nodes else None
        if bsdf is not None:
            m["base_alpha"] = bsdf.inputs["Alpha"].default_value
    # what glows as bright as it does in the player (its bloom there): a studio's emission factor on every glowing material
    eb = LOOK.get("emission", 1.0)
    if eb != 1.0:
        for m in copies.values():
            bsdf = next((x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if m.use_nodes else None
            if bsdf is not None and (bsdf.inputs["Emission Color"].links or max(bsdf.inputs["Emission Color"].default_value[:3]) > 1e-3):
                bsdf.inputs["Emission Strength"].default_value *= eb
    built[nid] = {"root": root, "parts": parts, "mats": list(copies.values()), "all": new, "vis": vis}
    # pale: each material mixed toward matte paper (the same white as the kit's PALE), the mix keyed per frame
    if any((f.get("ch") or {}).get("pale", 0) > 0 for f in n["frames"]):
        mixes = []
        for m in built[nid]["mats"]:
            nt = m.node_tree if m.use_nodes else None
            out = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL"), None) if nt else None
            if out is None or not out.inputs["Surface"].links:
                continue
            src = out.inputs["Surface"].links[0].from_socket
            bsdf = next((x for x in nt.nodes if x.type == "BSDF_PRINCIPLED"), None)
            pale = nt.nodes.new("ShaderNodeBsdfPrincipled")
            pale.inputs["Base Color"].default_value = mtlib.lin(PALE); pale.inputs["Roughness"].default_value = .82; pale.inputs["Metallic"].default_value = 0
            if bsdf is not None:   # a print over its body keeps its own shape when pale
                if bsdf.inputs["Alpha"].links:
                    nt.links.new(bsdf.inputs["Alpha"].links[0].from_socket, pale.inputs["Alpha"])
                else:
                    pale.inputs["Alpha"].default_value = bsdf.inputs["Alpha"].default_value
            mix = nt.nodes.new("ShaderNodeMixShader")
            nt.links.new(src, mix.inputs[1]); nt.links.new(pale.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs["Surface"])
            mixes.append(mix)
        built[nid]["pale"] = mixes
say(f"built {len(built)} nodes: " + ", ".join(f"{k} ({len(v['all'])})" for k, v in built.items()))

cam = mtlib.orbit_camera([0, 0, 0], 36, 34, 600, 24, WIDTH, round(WIDTH * 9 / 16))
lamp = None
if WORLD == "desk":
    # the scanned desk (the look's woodTile, woodTint, its grain across), and the lamp node's light
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
    desk = bpy.context.object; desk.name = "desk"; desk.rotation_euler[2] = math.pi / 2
    mtlib.paint(desk, mtlib.library_material("desk-wood", "desk-wood", tile_mm=[1100, 1100], tint="#b39478", bump=.35))
    ln = next((n for n in REC["nodes"].values() if n["type"] in LAMPS), None)
    if ln is not None:
        p = ln.get("params") or {}
        b = lambda v: (v[0] * K, -v[2] * K, v[1] * K)   # noqa: E731  three.js mm to Blender m
        lamp = mtlib.desk_lamp(target=b(p.get("to", [0, 0, 0])), at=b(p.get("from", [60, 1100, -380])), power=95 * (p.get("power", 2.4) / 2.4),
                               kelvin=3100, cone=p.get("cone", 42), blend=1, radius=.05, haze=.05, dust=450, fill=0, dust_glow=.05)
    cam.data.clip_start, cam.data.clip_end = .01, 100
elif LOOK.get("world") == "sunlit":
    mtlib.sunlit(LOOK)
    cam.data.clip_start, cam.data.clip_end = .5, 2e5
    say(f"the board's own studio ({os.path.relpath(_lookfile, ROOT)})")
else:
    mtlib.studio()
    cam.data.clip_start, cam.data.clip_end = .5, 2e5

# The look's knobs as the board draws them (record.json "knobs", from GET …/motion/look/knobs: every layer of the look's
# code and the knobs set by hand), so Blender lights the take as the player does. The key's direction and colour carry
# as the board has them once they move from where the studio was matched to them; strengths, softness, the room, exposure and the finish scale by how far each knob is from the values the
# studio was matched to: the board file's "tune" (look/blender.json), else, for the plain Cream Studio, the library
# look's own. A knob with nothing to scale from, or with no Blender counterpart (the grade), is named, not guessed.
KN = REC.get("knobs") or {}
KV, KLIVE = KN.get("values") or {}, set(KN.get("live") or [])
KBASE = LOOK.get("tune") if "tune" in LOOK else (KN.get("base") or {}) if not LOOK and KN.get("look") == "cream-studio" else {}
KUSED = set()


def knob(*names):
    """The first of these knobs that changes the picture, and its name; none when it is where the studio was matched to
    it (the studio's own direction or colour may differ on purpose: a warmer key in Cycles, say)."""
    for n in names:
        if n in KLIVE and isinstance(KV.get(n), (int, float, str)):
            return (None, None) if KBASE.get(n) == KV[n] else (n, KV[n])
    return None, None


def ratio(*names):
    """How far the knob has moved from what the studio was matched to (1 when nothing to scale from)."""
    for n in names:
        if n in KLIVE and isinstance(KV.get(n), (int, float)) and isinstance(KBASE.get(n), (int, float)) and KBASE[n] > 0:
            KUSED.add(n)
            return KV[n] / KBASE[n]
    return 1.0


if WORLD == "studio" and KN:
    sun_o = bpy.data.objects.get("studio-key")
    yk, yaw = knob("keyYaw", "sunYaw")
    pk, pitch = knob("keyPitch", "sunPitch")
    if sun_o is not None and (yaw is not None or pitch is not None):
        # (one moved alone: the other as the studio has it)
        KUSED.update(k for k in (yk, pk) if k)
        yaw = yaw if yaw is not None else (LOOK.get("key") or {}).get("yaw", KV.get("keyYaw", KV.get("sunYaw", -60)))
        pitch = pitch if pitch is not None else (LOOK.get("key") or {}).get("pitch", KV.get("keyPitch", KV.get("sunPitch", 58)))
        y, p = math.radians(yaw), math.radians(pitch)
        d = mtlib.to_b((math.sin(y) * math.cos(p), math.sin(p), math.cos(y) * math.cos(p)))
        sun_o.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        # the key's softbox goes round with it (as the studio placed it: above the key, by its own pitch offset)
        box = bpy.data.objects.get("studio-softbox")
        if box is not None:
            span = box.location.length
            p2 = math.radians(pitch + (10 if LOOK.get("world") == "sunlit" else -8))
            c = mtlib.to_b((math.sin(y) * math.cos(p2) * span, math.sin(p2) * span, math.cos(y) * math.cos(p2) * span))
            box.location = c; box.rotation_euler = (-c).to_track_quat("Z", "Y").to_euler()
    ck, col = knob("keyColor", "sunColor")
    if sun_o is not None and isinstance(col, str) and col.startswith("#"):
        KUSED.add(ck); sun_o.data.color = mtlib.lin(col)[:3]
    if sun_o is not None:
        sun_o.data.energy *= ratio("key", "sun")
        sun_o.data.angle *= ratio("penumbra", "shadowSoft", "shadowBlur", "keySoft")
    w = scene.world
    bg = next((n for n in w.node_tree.nodes if n.type == "BACKGROUND"), None) if w and w.use_nodes else None
    if bg is not None:
        bg.inputs["Strength"].default_value *= ratio("room", "sky", "hemi")
    if LOOK.get("finish"):
        LOOK["finish"] = json.loads(json.dumps(LOOK["finish"]))
        if "vignette" in LOOK["finish"]:
            LOOK["finish"]["vignette"]["strength"] = LOOK["finish"]["vignette"].get("strength", .35) * ratio("vignette")
        if "bloom" in LOOK["finish"]:
            LOOK["finish"]["bloom"]["strength"] = LOOK["finish"]["bloom"].get("strength", .35) * ratio("bloom", "glow")
fps = REC["fps"]
scene.render.fps = fps
scene.frame_start, scene.frame_end = 1, len(REC["times"])


_last = {}


def _same(a, b):
    if isinstance(a, tuple):
        return len(a) == len(b) and all(abs(x - y) < 1e-6 for x, y in zip(a, b))
    return a == b if isinstance(a, bool) else abs(a - b) < 1e-6


def kp(o, prop, f, value=None):
    """o.prop keyed at frame f only where it changes, the old value held on the frame before (so straight interpolation
    between keys is the recording, frame for frame). Keying every property on every frame took the v3 chapter's 1 099
    meshes × 1 741 frames past 40 minutes before a frame rendered (2026-11-20)."""
    k = (o.as_pointer(), prop)
    prev = _last.get(k)
    # an unchanged value is not set again: setting hide_render rebuilds the view layer's object table (every object), so
    # setting it on every mesh on every frame kept the-tap@ch building for many minutes on one core (2026-11-20)
    if value is not None and prev is not None and _same(prev[0], tuple(value) if isinstance(value, (list, tuple)) else value):
        return
    if value is not None:
        setattr(o, prop, value)
    cur = getattr(o, prop)
    cur = tuple(cur) if not isinstance(cur, (bool, int, float)) else cur
    if prev is not None and _same(prev[0], cur):
        return
    if prev is not None and prev[1] < f - 1:
        setattr(o, prop, prev[0]); o.keyframe_insert(prop, frame=f - 1); setattr(o, prop, cur)
    o.keyframe_insert(prop, frame=f)
    _last[k] = (cur, f)


def key(o, f):
    kp(o, "location", f); kp(o, "rotation_quaternion", f); kp(o, "scale", f)


# only this job's frames are keyed (render-take --jobs: each Blender its own stretch), a frame either side for the shutter
I0 = max(0, START - 2) if END else 0
I1 = min(len(REC["times"]), END + 1) if END else len(REC["times"])
for i in range(I0, I1):
    f = i + 1
    c = REC["camera"][i]
    cm = C @ m4(c["m"])   # a camera's own axes are the same in both (it looks down its -z)
    cm.translation = cm.translation * K
    cam.matrix_world = cm
    cam.rotation_mode = "QUATERNION"
    key(cam, f)
    if WORLD != "desk":   # the clip range kept to the view's depth, so prints laid a hair over a board do not fight it in
        # EEVEE's depth buffer (0.5 … 200 000 lost labels 0.2 over the memory 3 000 away): from where the view meets the paper
        eye, fwd = cm.translation, (cm.to_3x3() @ mtlib.Vector((0, 0, -1))).normalized()
        dist = (-eye.z / fwd.z) if fwd.z < -1e-3 else eye.length
        cam.data.clip_start, cam.data.clip_end = max(.05, dist * .01), max(2000.0, dist * 25)
        cam.data.keyframe_insert("clip_start", frame=f); cam.data.keyframe_insert("clip_end", frame=f)
    if c["fov"]:
        cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(c["fov"]); cam.data.keyframe_insert("lens", frame=f)
    if LOOK.get("dof") and c.get("focus") and LOOK["dof"].get("fstop"):   # sharp where the players' look was sharp
        cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = LOOK["dof"]["fstop"]
        cam.data.dof.focus_distance = c["focus"] * K; cam.data.dof.keyframe_insert("focus_distance", frame=f)
    elif LOOK.get("dof"):   # else where the frame's lower part meets the paper, the rest falling soft
        mtlib.focus_floor(cam, f, y=LOOK["dof"].get("y", 5.0), fstop=LOOK["dof"].get("fstop"), screen_y=LOOK["dof"].get("screen_y", 0.0))
    for nid, b in built.items():
        fr = REC["nodes"][nid]["frames"]
        st = fr[min(i, len(fr) - 1)] if len(fr) == len(REC["times"]) else None
        if st is None:
            continue
        if st["m"] is None:   # not shown yet, or gone
            for o in b["all"]:
                kp(o, "hide_render", f, bool(True))
            continue
        b["root"].matrix_world = S @ C @ m4(st["m"]) @ Ci
        key(b["root"], f)
        glow = (st.get("ch") or {}).get("glow")
        if glow is not None:
            for m in b["mats"]:
                bsdf = next((x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if m.use_nodes else None
                if bsdf is not None and bsdf.inputs["Emission Color"].links:
                    kp(bsdf.inputs["Emission Strength"], "default_value", f, glow * 1.6)
        if b.get("pale"):
            pv = max(0.0, min(1.0, (st.get("ch") or {}).get("pale", 0)))
            for mix in b["pale"]:
                kp(mix.inputs[0], "default_value", f, pv)
        for name, e in st["parts"].items():
            o = b["parts"].get(name)
            if o is not None and o is not b["root"]:
                o.matrix_basis = C @ m4(e) @ Ci
                key(o, f)
        # a mesh's material colour where it changes (the recording says it on those frames): a step, the old colour held to
        # the frame before (one material per node keyed once a frame, whichever of its meshes says it)
        cols = st.get("col") or {}
        if i == I0 and I0 > 0:   # a stretch that starts later starts from the colours said before it
            cols = {}
            for s2 in fr[:I0 + 1]:
                cols.update(s2.get("col") or {})
        for k, rgb in cols.items():
            for o in b["vis"].get(int(k), []):
                for slot in o.material_slots:
                    m = slot.material
                    bsdf = next((x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if m and m.use_nodes else None
                    if bsdf is None or bsdf.inputs["Base Color"].links or m.get("col_at") == f:
                        continue
                    sock = bsdf.inputs["Base Color"]
                    if f > 1 and m.get("col_at") is not None:
                        sock.keyframe_insert("default_value", frame=f - 1)
                    sock.default_value = (rgb[0], rgb[1], rgb[2], 1.0)
                    sock.keyframe_insert("default_value", frame=f)
                    m["col_at"] = f
        a = st["a"]
        hidden = set(st.get("hid") or [])
        vis_objs = {o for os_ in b["vis"].values() for o in os_}
        for o in b["all"]:
            if o in vis_objs:
                continue
            kp(o, "hide_render", f, bool(a < .01))
        for k, os_ in b["vis"].items():
            for o in os_:
                kp(o, "hide_render", f, bool(a < .01 or k in hidden))
        if any(s["a"] < .999 for s in fr):
            for m in b["mats"]:
                bsdf = next((x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if m.use_nodes else None
                if bsdf is None:
                    continue
                if bsdf.inputs["Alpha"].links:
                    # a texture's alpha (a print's clear background): multiplied by the fade, never replaced
                    mul = m.node_tree.nodes.get("fade alpha")
                    if mul is None:
                        mul = m.node_tree.nodes.new("ShaderNodeMath"); mul.name = "fade alpha"; mul.operation = "MULTIPLY"
                        src = bsdf.inputs["Alpha"].links[0].from_socket
                        m.node_tree.links.new(src, mul.inputs[0]); m.node_tree.links.new(mul.outputs[0], bsdf.inputs["Alpha"])
                    kp(mul.inputs[1], "default_value", f, a)
                else:
                    kp(bsdf.inputs["Alpha"], "default_value", f, m.get("base_alpha", 1.0) * a)
    # the lamp: its energy from the lamp node's "on", stuttering as the filament catches (as desk-lamp-3d does)
    if lamp is not None:
        ln = next(n for n in REC["nodes"].values() if n["type"] in LAMPS)
        on = max(0, min(1, (ln["frames"][i].get("ch") or {}).get("on", 1)))
        stutter = 1 - .55 * max(0, math.sin(on * math.pi * 3.2)) * (1 - on) if 0 < on < 1 else 1
        if "full" not in lamp:
            lamp["full"] = lamp.data.energy
        lamp.data.energy = lamp["full"] * (0 if on <= 0 else min(1, on * 1.6) * stutter)
        lamp.data.keyframe_insert("energy", frame=f)
# hold every key (no easing between frames: the take already eased them)
for o in bpy.data.objects:
    ad = o.animation_data
    if ad and ad.action:
        for fc in getattr(ad.action, "fcurves", []):
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"
say(f"keyed {len(REC['times'])} frames at {fps} fps in {time.time() - t0:.1f} s")

if LOOK:   # the board's exposure for this engine and its view (the --exposure flag is the library studio's)
    EXPOSURE = (LOOK.get("exposure") or {}).get(ENGINE, EXPOSURE)
mtlib.cycles(SAMPLES, exposure=EXPOSURE + (math.log2(ratio("exposure")) if WORLD == "studio" and KN else 0))
scene.cycles.adaptive_threshold = NOISE; scene.cycles.use_denoising = bool(DENOISE)
if MOTION_BLUR:
    # over half a frame, centred on it (the app's 180° shutter): every frame is keyed with straight motion between keys,
    # so the blur follows the take's own moves; EEVEE samples the shutter in steps (each a pass of the frame)
    scene.render.use_motion_blur = True; scene.render.motion_blur_shutter = .5
    try:
        scene.render.motion_blur_position = "CENTER"
    except (AttributeError, TypeError):
        pass
    try:
        scene.eevee.motion_blur_steps = 4
    except AttributeError:
        pass
if WORLD == "studio" and KN:
    moved = sorted(k for k in KLIVE - KUSED if isinstance(KV.get(k), (int, float)) and isinstance(KBASE.get(k), (int, float)) and abs(KV[k] - KBASE[k]) > 1e-6)
    say(f"the look's knobs: {', '.join(f'{k} {KV[k]}' for k in sorted(KUSED)) or 'none carried'}"
        + (f"; not carried (no Blender counterpart): {', '.join(moved)}" if moved else "")
        + ("" if KBASE else "; strengths unscaled (no tune to scale from: add \"tune\" to look/blender.json)"))
if LOOK.get("view"):
    scene.view_settings.view_transform = LOOK["view"]; scene.view_settings.look = LOOK.get("view_look", "None")
if LOOK.get("finish"):
    mtlib.finish(LOOK["finish"])
# the GPU kept busy between frames: the scene, its BVH and its textures stay on it (a small frame was mostly the CPU
# building them again), and the denoiser runs there too
scene.render.use_persistent_data = True
try:
    scene.cycles.denoising_use_gpu = True
except AttributeError:
    pass
if WORLD == "desk":
    scene.view_settings.view_transform = "AgX"; scene.view_settings.look = "AgX - Medium High Contrast"; scene.view_settings.exposure = -.3
    scene.cycles.volume_step_rate = 4
if ENGINE == "eevee":
    scene.render.engine = "BLENDER_EEVEE"
    ee = scene.eevee
    for k, v in (("taa_render_samples", max(4, SAMPLES)), ("use_raytracing", True), ("use_shadows", True), ("volumetric_start", .05), ("volumetric_end", 4.0),
                 ("volumetric_tile_size", "4"), ("volumetric_samples", 96), ("use_volumetric_shadows", True), ("shadow_ray_count", 2), ("shadow_step_count", 8)):
        try:
            setattr(ee, k, v)
        except (AttributeError, TypeError) as e:
            say(f"eevee: {k}: {e}")
scene.render.filepath = os.path.join(DIR, ENGINE, "")
scene.render.image_settings.file_format = "PNG"
if START > 1 or END:
    scene.frame_start, scene.frame_end = START, END or len(REC["times"])
else:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(DIR, f"take-{ENGINE}.blend"))
t1 = time.time()


def progress(stats, *_):
    """Each render update's samples, for whoever follows the render (render-take passes them to the app's status bar)."""
    import re
    m = re.search(r"Sample (\d+)/(\d+)", stats) or re.search(r"Rendering (\d+) / (\d+) samples", stats)
    if m:
        print(f"[progress] frame {bpy.context.scene.frame_current} sample {m.group(1)}/{m.group(2)}", flush=True)


bpy.app.handlers.render_stats.append(progress)
bpy.ops.render.render(animation=True)
_n = (END or len(REC['times'])) - START + 1   # this job's frames, not the take's
say(f"{ENGINE}: rendered {_n} frames at {SAMPLES} samples in {time.time() - t1:.0f} s ({(time.time() - t1) / max(1, _n):.1f} s a frame)")
