"""
The Blender round trip, step 3 (Blender's half): a recorded take (render-take.ts) built and keyed in the Cream Studio and
rendered in Cycles. A node with a model polished in Blender comes from its .blend (the GLB the app plays is that
.blend's export, so the parts and their names match); a node drawn by code comes from its glTF. Every frame keys the
camera and each node's root (world). A node drawn by code says its objects by id (the path of child positions that
render-take gives each, in the glTF as the extra "part"), each frame only what changed: their local matrices, which meshes
show, and each mesh's materials as the player drew them (opacity, colour, emission), keyed on private copies of the
materials that change. A model from a .blend says its named parts (each relative to its parent) and its opacity.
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
EB = LOOK.get("emission", 1.0)
t0 = time.time()
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
Ci = C.inverted()


def say(*a):
    print("[model-trip]", *a, flush=True)


_nan_matrices = [0]


def m4(e):
    # a type can write NaN into a matrix (a dash segment whose end points went NaN): JSON keeps it as null. The player draws
    # nothing for it; here the numbers become 0, a flattened object that shows nothing, instead of a crash (2026-11-24)
    if any(x is None or x != x for x in e):
        _nan_matrices[0] += 1
        e = [0.0 if (x is None or x != x) else x for x in e]
    return Matrix([e[0:4], e[4:8], e[8:12], e[12:16]]).transposed()   # three.js keeps matrices column by column


_ctl = {}


def ctl(m):
    """The sockets that carry one material's opacity, colour and emission, found once (before anything wraps its surface).
    A texture's alpha stays: the opacity is multiplied into it, never replaces it. An unlit material (MeshBasicMaterial) comes
    in as an emission shader mixed with a transparent one by its alpha; a lit one has a Principled BSDF."""
    got = _ctl.get(m.as_pointer())
    if got is not None:
        return got
    got = {"alpha": None, "color": None, "emit": None, "estr": None}
    nt = m.node_tree if m.use_nodes else None
    if nt is not None:
        bsdf = next((x for x in nt.nodes if x.type == "BSDF_PRINCIPLED"), None)
        out = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL"), None)
        if bsdf is not None:
            got["alpha"] = bsdf.inputs["Alpha"]
            got["color"] = None if bsdf.inputs["Base Color"].links else bsdf.inputs["Base Color"]
            got["emit"] = None if bsdf.inputs["Emission Color"].links else bsdf.inputs["Emission Color"]
            got["estr"] = bsdf.inputs["Emission Strength"]
        elif m.get("add") and any(x.type == "EMISSION" for x in nt.nodes):
            # an additive material (make_additive): its opacity is the emission's strength
            em = next(x for x in nt.nodes if x.type == "EMISSION")
            got["alpha"] = em.inputs["Strength"]
            got["color"] = None if em.inputs["Color"].links else em.inputs["Color"]
        elif out is not None and out.inputs["Surface"].links:
            top = out.inputs["Surface"].links[0].from_node
            if top.type == "MIX_SHADER" and top.inputs[1].links and top.inputs[1].links[0].from_node.type == "BSDF_TRANSPARENT":
                got["alpha"] = top.inputs[0]
            em = next((x for x in nt.nodes if x.type == "EMISSION"), None)
            if em is not None and not em.inputs["Color"].links:
                got["color"] = em.inputs["Color"]
                if LITB and not any(x.type == "TEX_IMAGE" for x in nt.nodes):
                    # a lit part (the player blooms it): its colour lives in a node, so the bloom's output reads what the frames key
                    rgb = nt.nodes.new("ShaderNodeRGB"); rgb.name = "lit color"
                    rgb.outputs[0].default_value = tuple(em.inputs["Color"].default_value)
                    nt.links.new(rgb.outputs[0], em.inputs["Color"])
                    got["color"] = rgb.outputs[0]; got["lit_rgb"] = rgb
        if got["alpha"] is not None and got["alpha"].links:
            # a texture's alpha (a print's clear background): the opacity is multiplied into it
            mul = nt.nodes.new("ShaderNodeMath"); mul.name = "fade alpha"; mul.operation = "MULTIPLY"
            src = got["alpha"].links[0].from_socket
            nt.links.new(src, mul.inputs[0]); nt.links.new(mul.outputs[0], got["alpha"])
            mul.inputs[1].default_value = 1.0
            got["alpha"] = mul.inputs[1]
        if got.get("lit_rgb") is not None and got["alpha"] is not None and not got["alpha"].links:
            val = nt.nodes.new("ShaderNodeValue"); val.name = "lit fade"
            val.outputs[0].default_value = got["alpha"].default_value
            nt.links.new(val.outputs[0], got["alpha"])
            got["alpha"] = val.outputs[0]; got["lit_val"] = val
    _ctl[m.as_pointer()] = got
    return got


def make_additive(m):
    """A material the player draws with additive blending (a light spilled on the board): what is behind plus its colour times
    its opacity, as an emission added to a transparent shader (the opacity is the emission's strength, so a fade keys it)."""
    if m.get("add") or not m.use_nodes:
        return
    nt = m.node_tree
    out = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL"), None)
    em = next((x for x in nt.nodes if x.type == "EMISSION"), None)
    if out is None or em is None or not out.inputs["Surface"].links:
        return
    top = out.inputs["Surface"].links[0].from_node
    src, const = None, 1.0
    if top.type == "MIX_SHADER" and top.inputs[1].links and top.inputs[1].links[0].from_node.type == "BSDF_TRANSPARENT" and top.inputs[0].links is not None:
        al = top.inputs[0]
        if al.links and al.links[0].from_node.type != "LIGHT_PATH":
            src = al.links[0].from_socket
        elif not al.links:
            const = al.default_value
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], out.inputs["Surface"])
    em.inputs["Strength"].default_value = const
    if src is not None:
        nt.links.new(src, em.inputs["Strength"])
    m["add"] = 1
    for attr, val in (("surface_render_method", "BLENDED"),):
        try:
            setattr(m, attr, val)
        except (AttributeError, TypeError):
            pass


_wire_ng = None


def wire_group():
    """A wide line (the player's Line2) as Blender draws it: a mesh of edges, one per segment, turned into thin tubes. The
    segments drawn are the first `Count` edges (a line that draws itself in: keyed per frame), the tube's radius `Radius`
    (mm for a width in world units, else keyed from the camera). `Material` is the object's own: a curve turned to a mesh
    has no slots (without it the tubes are Blender's default white)."""
    global _wire_ng
    if _wire_ng is None:
        ng = bpy.data.node_groups.new("wire", "GeometryNodeTree")
        it = ng.interface
        it.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
        c = it.new_socket("Count", in_out="INPUT", socket_type="NodeSocketInt"); c.default_value = 10000000; c.min_value = 0
        r = it.new_socket("Radius", in_out="INPUT", socket_type="NodeSocketFloat"); r.default_value = .1; r.min_value = 0
        it.new_socket("Material", in_out="INPUT", socket_type="NodeSocketMaterial")
        it.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
        N, L = ng.nodes, ng.links
        gin, gout = N.new("NodeGroupInput"), N.new("NodeGroupOutput")
        idx = N.new("GeometryNodeInputIndex")
        cmp = N.new("FunctionNodeCompare"); cmp.data_type = "INT"; cmp.operation = "GREATER_EQUAL"
        dele = N.new("GeometryNodeDeleteGeometry"); dele.domain = "EDGE"
        m2c = N.new("GeometryNodeMeshToCurve")
        circ = N.new("GeometryNodeCurvePrimitiveCircle"); circ.inputs["Resolution"].default_value = 4
        c2m = N.new("GeometryNodeCurveToMesh"); c2m.inputs["Fill Caps"].default_value = True
        setm = N.new("GeometryNodeSetMaterial")
        ints = [x for x in cmp.inputs if x.type == "INT"]
        L.new(gin.outputs["Geometry"], dele.inputs["Geometry"])
        L.new(idx.outputs["Index"], ints[0]); L.new(gin.outputs["Count"], ints[1])
        L.new(cmp.outputs["Result"], dele.inputs["Selection"])
        L.new(dele.outputs["Geometry"], m2c.inputs["Mesh"])
        L.new(m2c.outputs["Curve"], c2m.inputs["Curve"])
        L.new(gin.outputs["Radius"], circ.inputs["Radius"]); L.new(circ.outputs["Curve"], c2m.inputs["Profile Curve"])
        L.new(c2m.outputs["Mesh"], setm.inputs["Geometry"]); L.new(gin.outputs["Material"], setm.inputs["Material"])
        L.new(setm.outputs["Geometry"], gout.inputs["Geometry"])
        _wire_ng = ng
    return _wire_ng


def wire_idents():
    ng = wire_group()
    return {i.name: i.identifier for i in ng.interface.items_tree if getattr(i, "in_out", None) == "INPUT"}


BILLS = []   # sprites, drawn as planes: turned to the camera once it exists
FLAT_MATS = set()   # the materials of lines and sprites (they stay blended)
# the player's bloom of lit parts (look.finish.bloom.lit): the lit materials write their colour to an AOV, the compositor blurs it
LAMPS = LOOK.get("lamps") or {}   # the point lamps of the parts, as Blender lights (a take's blender.json: lamps {k, size})
LITB = bool(((LOOK.get("finish") or {}).get("bloom") or {}).get("lit"))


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
    # (2026-11-23) a node drawn by code is said by object id (render-take: the path of child positions, in the glTF as the extra
    # "part"), whether or not the type named its parts; a model from a .blend is said by its parts' names, whole, each frame
    code = not n.get("blend")
    parts, copies, groups = {}, {}, {}
    for o in new:
        name = o.get("part", o.name)
        parts[name] = o
        groups.setdefault(name, []).append(o)   # (several: a mesh the recorder split by its instances' colours)
        o.name = f"{nid}:{name}"
        if o.type == "MESH":   # its own materials, so its opacity is its own
            for slot in o.material_slots:
                if slot.material is not None:
                    slot.material = copies.setdefault(slot.material.name, slot.material.copy())
    root = parts.get(n.get("root") or nid) or next(o for o in new if o.parent is None)
    named = set().union(*[set(f["parts"]) for f in n["frames"]])
    for o in [root] + [x for p in parts if p in named for x in groups[p]]:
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
    # a wide line (a mesh of edges, one a segment): thin tubes along them, as many as the frames say it has drawn; a sprite (a
    # plane in the glTF's X-Z, its face toward -Y): turned to face the camera, whose rotation it copies, so its face is laid
    # in the camera's X-Y first
    wires, sprites = {}, set()
    for o in new:
        w = o.get("wire")
        if w is not None and o.type == "MESH":
            mod = o.modifiers.new("wire", "NODES"); mod.node_group = wire_group()
            ids = wire_idents()
            mod.properties.inputs[ids["Count"]]["value"] = int(w["n"]); mod.properties.inputs[ids["Radius"]]["value"] = float(w["w"]) * .5 * K
            wires[o.get("part")] = {"o": o, "ids": ids, "lw": float(w["w"]), "wu": bool(w["wu"])}
        if o.get("bill") is not None and o.type == "MESH":
            if o.data.as_pointer() not in sprites:
                sprites.add(o.data.as_pointer()); o.data.transform(Matrix.Rotation(-math.pi / 2, 4, "X"))
            BILLS.append(o)
    for o in new:   # (additive blending, tagged by the recorder)
        if o.get("add") and o.type == "MESH":
            for sl in o.material_slots:
                if sl.material is not None:
                    make_additive(sl.material)
            o.visible_shadow = False
    # a mesh draws no shadow here where the player draws none (written words, chalk, flat prints)
    for o in new:
        if o.get("cast") == 0:
            o.visible_shadow = False
            for c in o.children_recursive:
                c.visible_shadow = False

    def meshes_of(pid, groups=groups):   # (bound now: the frames ask for it after every node has been built)
        """The objects that are one mesh: its own (several where the recorder split it by instance colour), and what an instanced
        mesh comes in as, an empty with a child mesh per instance, which hiding the empty does not hide."""
        out = []
        for o in groups.get(pid, ()):
            out.append(o)
            if o.type == "EMPTY":
                out.extend(c for c in o.children_recursive if c.type == "MESH")
        return out

    # what the frames say of this node's meshes: which are ever shown (hide_render keyed), and which have a material that
    # changes (a fade, a glow, a colour), each of those a private material (the node's own are shared by name)
    hgids, anim, emit, tm, hgo = set(), set(), set(), {}, {}
    if code:
        seen = {}   # mesh id -> [its colour and emission as first said, its lowest opacity, whether any of them changed, emits]
        for f in n["frames"]:
            hgids.update(f.get("s") or ())
            for pid, slots in (f.get("t") or {}).items():
                sig, low = tuple(tuple(v[1:]) for v in slots), min(v[0] for v in slots)
                lit = any(max(v[4:7]) > 1e-4 for v in slots)
                got = seen.get(pid)
                if got is None:
                    seen[pid] = [sig, low, False, lit]
                else:
                    got[2] = got[2] or sig != got[0]; got[1] = min(got[1], low); got[3] = got[3] or lit
        glows = any((f.get("ch") or {}).get("glow") is not None for f in n["frames"])
        for pid, (sig, low, changed, lit) in seen.items():
            if changed or low < .999:
                anim.add(pid)
                if lit and not glows:
                    emit.add(pid)
        for pid in anim:
            mc, per = {}, []
            for o in meshes_of(pid):
                if o.type != "MESH":
                    continue
                for si, slot in enumerate(o.material_slots):
                    if slot.material is None:
                        continue
                    m = mc.get(slot.material.name)
                    if m is None:
                        m = mc[slot.material.name] = slot.material.copy()
                        copies[f"{pid}/{m.name}"] = m
                    slot.material = m
                    while len(per) <= si:
                        per.append([])
                    if m not in per[si]:
                        per[si].append(m)
            tm[pid] = per
    grouped = {o for pid in hgids for o in meshes_of(pid)}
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
    # the sockets that carry a changing material's opacity, colour and emission, found before anything wraps its surface; and
    # EEVEE's transparency for them stochastic (dithered): its blended kind sorts a whole object by its centre, so a see-through
    # body that is behind an opaque screen was drawn over it (Cycles never had that)
    flat = {o for w in wires.values() for o in [w["o"]]} | {o for o in new if o.get("bill") is not None}   # (a line and a sprite stay blended: soft)
    FLAT_MATS.update(s.material for o in flat for s in o.material_slots if s.material is not None)
    for pid, per in tm.items():
        stay = any(o in flat for o in meshes_of(pid))
        for ms in per:
            for m in ms:
                ctl(m)
                if stay or m.get("add"):
                    continue
                try:
                    m.surface_render_method = "DITHERED"
                except (AttributeError, TypeError):
                    pass
    for w in wires.values():   # each wire's tubes take the material of its slot (a copy by now where it changes)
        if w["o"].material_slots and w["o"].material_slots[0].material is not None:
            w["o"].modifiers["wire"].properties.inputs[w["ids"]["Material"]]["value"] = w["o"].material_slots[0].material
    built[nid] = {"root": root, "parts": parts, "mats": list(copies.values()), "all": new, "code": code, "xf": groups, "hgids": hgids, "hgo": hgo, "meshes_of": meshes_of,
                  "loose": [o for o in new if o.type == "MESH" and o not in grouped], "tm": tm, "emit": emit, "glow": code and glows, "wires": wires,
                  "acc": {"parts": {}, "s": {}, "t": {}, "c": {}, "w": {}, "l": {}}, "lamps": {}, "seeded": False, "shown": {}, "op": {}, "ahid": None, "dirty": True}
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
for o in BILLS:
    con = o.constraints.new("COPY_ROTATION"); con.target = cam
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
    # (style review 2026-11-23) the look's back light, a soft warm rim from front-left (the WebGL look's
    # DirectionalLight at -420, 300, 520): a second sun at the same share of the key, no shadow of its own
    bk = KV.get("back") if "back" in KLIVE else None
    if sun_o is not None and isinstance(bk, (int, float)) and bk > 0 and isinstance(KV.get("sun"), (int, float)) and KV["sun"] > 0:
        KUSED.add("back")
        rim = bpy.data.lights.new("studio-rim", "SUN"); rim.energy = sun_o.data.energy * bk / KV["sun"]; rim.angle = math.radians(8)
        bc = KV.get("backColor"); rim.color = mtlib.lin(bc)[:3] if isinstance(bc, str) and bc.startswith("#") else (1, 1, 1)
        rim.use_shadow = False
        ro = bpy.data.objects.new("studio-rim", rim); scene.collection.objects.link(ro)
        rd = mtlib.to_b((-420, 300, 520)).normalized()
        ro.rotation_euler = (-rd).to_track_quat("-Z", "Y").to_euler()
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


def kpm(o, ident, f, value):
    """A modifier's input keyed at frame f only where it changes (as kp does a property)."""
    k = (o.as_pointer(), ident)
    prev = _last.get(k)
    if prev is not None and _same(prev[0], value):
        return
    path, inp = f'modifiers["wire"].properties.inputs["{ident}"]["value"]', o.modifiers["wire"].properties.inputs[ident]   # (Blender 5.2: not mod[ident])
    if prev is not None and prev[1] < f - 1:
        inp["value"] = prev[0]; o.keyframe_insert(path, frame=f - 1)
    inp["value"] = value
    o.keyframe_insert(path, frame=f)
    _last[k] = (value, f)


def apply_track(b, pid, slots, f):
    """A mesh's materials as the player drew them on frame f (opacity, colour, emission): keyed on the mesh's own copies."""
    per = b["tm"][pid]
    b["op"][pid] = max(v[0] for v in slots)
    for si, v in enumerate(slots):
        if si >= len(per):
            break
        for m in per[si]:
            c = ctl(m)
            if c["alpha"] is not None:
                kp(c["alpha"], "default_value", f, float(v[0]))
            if c["color"] is not None:
                kp(c["color"], "default_value", f, (v[1], v[2], v[3], 1.0))
            if pid in b["emit"] and c["emit"] is not None and c["estr"] is not None:
                kp(c["emit"], "default_value", f, (v[4], v[5], v[6], 1.0))
                kp(c["estr"], "default_value", f, float(v[7]) * EB)


_view = {"eye": None, "fwd": None, "fov": 0.0}


def pixel_mm(p):
    """How many mm one pixel of the frame spans at p (a width in pixels kept as the camera moves; 1 where the camera is
    orthographic or not set yet)."""
    if _view["eye"] is None or not _view["fov"]:
        return 1.0
    depth = max(1e-3, (p - _view["eye"]).dot(_view["fwd"]) / K)
    return depth * 2 * math.tan(math.radians(_view["fov"]) / 2) / round(WIDTH * 9 / 16)


def hide_group(b, pid):
    got = b["hgo"].get(pid)
    if got is None:
        got = b["hgo"][pid] = b["meshes_of"](pid)
    return got


def code_frame(b, st, f):
    """One frame of a node drawn by code: what it says changed since its last frame (render-take: by object id), applied and
    keyed. A node's first frame in the job says everything said before it (a job that starts late replays the earlier frames)."""
    ent_parts, ent_s, ent_t, ent_c, ent_w, ent_l = st["parts"], st.get("s") or {}, st.get("t") or {}, st.get("c") or {}, st.get("w") or {}, st.get("l") or {}
    if not b["seeded"]:
        acc = b["acc"]
        if st.get("rs"):
            acc["s"] = {}
        acc["parts"].update(ent_parts); acc["s"].update(ent_s); acc["t"].update(ent_t); acc["c"].update(ent_c); acc["w"].update(ent_w); acc["l"].update(ent_l)
        ent_parts, ent_s, ent_t, ent_c, ent_w, ent_l = acc["parts"], acc["s"], acc["t"], acc["c"], acc["w"], acc["l"]
        b["seeded"] = True; b["dirty"] = True; b["shown"] = dict(ent_s)
    else:
        if st.get("rs"):   # built again: what it said before is void, a mesh not said is not there
            b["shown"] = {}; b["dirty"] = True
        b["shown"].update(ent_s)
    for pid, e in ent_parts.items():
        objs = b["xf"].get(pid)
        if objs:
            mtx = C @ m4(e) @ Ci
            for o in objs:
                o.matrix_basis = mtx
                key(o, f)
    for pid, slots in ent_t.items():
        if pid in b["tm"]:
            apply_track(b, pid, slots, f)
    for pid, v in ent_c.items():   # casts a shadow (the player's fade turns a fading node's off under a third)
        for o in hide_group(b, pid):
            kp(o, "visible_shadow", f, bool(v))
    if LAMPS:   # the player's point lamps (look.lamps: {k: watts per candela}): real lights, keyed as they move and change
        for lid, v in ent_l.items():
            lo = b["lamps"].get(lid)
            if lo is None:
                ld = bpy.data.lights.new(f"{b['root'].name}:{lid}", "POINT"); ld.shadow_soft_size = LAMPS.get("size", .3) * K; ld.use_shadow = False
                try:
                    ld.use_custom_distance = True
                except AttributeError:
                    pass
                lo = bpy.data.objects.new(ld.name, ld); bpy.context.scene.collection.objects.link(lo); lo.parent = b["root"]
                b["lamps"][lid] = lo
            inten, r, g, bl, x, y, z, dist, decay = v
            lo.data.cutoff_distance = max(.1, dist) * K if dist else 1e4
            kp(lo, "location", f, tuple(C @ mtlib.Vector((x, y, z))))
            kp(lo.data, "color", f, (r, g, bl))
            kp(lo.data, "energy", f, inten * LAMPS.get("k", 39.5) * K * K)
    for pid, n in ent_w.items():   # a wide line draws itself in: the first n of its segments
        w = b["wires"].get(pid)
        if w is not None:
            kpm(w["o"], w["ids"]["Count"], f, int(n))
    for w in b["wires"].values():   # a width in pixels is a different width in mm as the camera moves
        if not w["wu"]:
            kpm(w["o"], w["ids"]["Radius"], f, w["lw"] * .5 * pixel_mm(b["root"].matrix_world.translation) * K)
    ah = st["a"] < .01
    if b["dirty"] or ah != b["ahid"]:
        ids = b["hgids"]
        for o in b["loose"]:
            kp(o, "hide_render", f, bool(ah))
    else:
        ids = set(ent_s) | {k for k in ent_t if k in b["tm"]}
    b["ahid"] = ah; b["dirty"] = False
    for pid in ids:
        hide = ah or not b["shown"].get(pid, False) or b["op"].get(pid, 1.0) < .003   # (nothing of it shows: not rendered)
        for o in hide_group(b, pid):
            kp(o, "hide_render", f, bool(hide))


# only this job's frames are keyed (render-take --jobs: each Blender its own stretch), a frame either side for the shutter
I0 = max(0, START - 2) if END else 0
I1 = min(len(REC["times"]), END + 1) if END else len(REC["times"])
for nid, b in built.items():
    if b["code"]:
        for st in REC["nodes"][nid]["frames"][:I0]:
            if st.get("rs"):
                b["acc"]["s"] = {}
            b["acc"]["parts"].update(st["parts"]); b["acc"]["s"].update(st.get("s") or {}); b["acc"]["t"].update(st.get("t") or {}); b["acc"]["c"].update(st.get("c") or {}); b["acc"]["w"].update(st.get("w") or {}); b["acc"]["l"].update(st.get("l") or {})
for i in range(I0, I1):
    f = i + 1
    c = REC["camera"][i]
    cm = C @ m4(c["m"])   # a camera's own axes are the same in both (it looks down its -z)
    cm.translation = cm.translation * K
    cam.matrix_world = cm
    _view["eye"], _view["fwd"], _view["fov"] = cm.translation.copy(), (cm.to_3x3() @ mtlib.Vector((0, 0, -1))).normalized(), c["fov"]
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
            b["dirty"] = True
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
        a = st["a"]
        if b["code"]:
            code_frame(b, st, f)
            continue
        # a model from a .blend: its named parts whole, its opacity the node's own fade
        for name, e in st["parts"].items():
            o = b["parts"].get(name)
            if o is not None and o is not b["root"]:
                o.matrix_basis = C @ m4(e) @ Ci
                key(o, f)
        for o in b["all"]:
            kp(o, "hide_render", f, bool(a < .01))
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
if _nan_matrices[0]:
    say(f"warning: {_nan_matrices[0]} matrices held NaN (a part's numbers went bad); they are drawn flat, as the player draws nothing")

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
def lit_aov():
    """The player's bloom of lit parts (an unlit colour with no picture, opacity from .4 up), as a colour AOV `lit`: what is lit
    writes its colour (EEVEE's dithered transparency makes a fade its coverage), everything else writes nothing; every material
    that is not a line or a sprite is dithered, so a solid in front of a lit part hides it from the AOV as it hides it from the
    player's bloom pass (a blended material writes no AOV and no depth)."""
    a = bpy.context.view_layer.aovs.add(); a.name = "lit"; a.type = "COLOR"
    lit = other = 0
    for m in bpy.data.materials:
        if not m.use_nodes or m in FLAT_MATS or m.get("add"):
            continue
        nt = m.node_tree
        try:
            if m.surface_render_method != "DITHERED":
                m.surface_render_method = "DITHERED"; other += 1
        except (AttributeError, TypeError):
            pass
        if any(x.type == "BSDF_PRINCIPLED" or x.type == "TEX_IMAGE" for x in nt.nodes):
            continue
        em = next((x for x in nt.nodes if x.type == "EMISSION"), None)
        out = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL"), None)
        if em is None or out is None or not out.inputs["Surface"].links:
            continue
        got = _ctl.get(m.as_pointer()) or {}
        if got.get("lit_rgb") is not None:
            col, alpha = got["lit_rgb"].outputs[0], (got["lit_val"].outputs[0] if got.get("lit_val") is not None else None)
        elif em.inputs["Color"].links:
            continue
        else:
            col, alpha = tuple(em.inputs["Color"].default_value), 1.0
            top = out.inputs["Surface"].links[0].from_node
            if top.type == "MIX_SHADER" and not top.inputs[0].links and top.inputs[1].links and top.inputs[1].links[0].from_node.type == "BSDF_TRANSPARENT":
                alpha = top.inputs[0].default_value
            if alpha < .4:
                continue
        ao = nt.nodes.new("ShaderNodeOutputAOV"); ao.aov_name = "lit"
        if isinstance(col, tuple):
            ao.inputs["Color"].default_value = col
        elif alpha is None:
            nt.links.new(col, ao.inputs["Color"])
        else:   # a fade below .4 is not lit in the player (the part's faint halos): no bloom
            gt = nt.nodes.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = .399
            nt.links.new(alpha, gt.inputs[0])
            sc = nt.nodes.new("ShaderNodeVectorMath"); sc.operation = "SCALE"
            nt.links.new(col, sc.inputs[0]); nt.links.new(gt.outputs[0], sc.inputs["Scale"])
            nt.links.new(sc.outputs[0], ao.inputs["Color"])
        lit += 1
    say(f"bloom: {lit} lit materials write the lit AOV; {other} more made dithered")


if LITB:
    lit_aov()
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
