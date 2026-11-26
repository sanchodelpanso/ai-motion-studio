"""
Shared pieces of the Blender round trip (scripts/model-trip): three.js's axes to Blender's, colours, materials by part
name, the Cream Studio as Blender has it (a real cream floor, a soft key sun from the look's keyYaw / keyPitch, a cool
fill, a warm room for the world), a camera from an orbit as the takes write it, and Cycles on Metal.

Axes: three.js is y up; Blender is z up. A point (x, y, z) in three.js is (x, -z, y) in Blender (the glTF importer does
the same to every node, so a part's local frame is the same in both).
"""
import math
import os

import bpy
from mathutils import Vector


def to_b(v):
    x, y, z = v
    return Vector((x, -z, y))


def lin(hex_col):
    """An sRGB '#rrggbb' as linear RGBA, as Blender's colour inputs take it."""
    h = hex_col.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1.0,)


def obj(name):
    o = bpy.data.objects.get(name)
    if o is None:
        raise KeyError(f'No part named "{name}" in the model (names: {", ".join(sorted(x.name for x in bpy.data.objects)[:40])}…)')
    return o


def principled(name, base=None, metallic=None, rough=None, coat=None, coat_rough=None, aniso=None, ior=None, transmission=None,
               alpha=None, emission=None, emission_strength=None, keep_texture=True, src=None):
    """A Principled material named `name`: a copy of `src` (keeping its colour texture) or a new one, with these values."""
    m = (src.copy() if src is not None else bpy.data.materials.new(name))
    m.name = name
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    if base is not None:
        if not keep_texture:
            for l in list(bsdf.inputs["Base Color"].links):
                nt.links.remove(l)
        if not bsdf.inputs["Base Color"].links:
            bsdf.inputs["Base Color"].default_value = lin(base) if isinstance(base, str) else base
    for key, val in (("Metallic", metallic), ("Roughness", rough), ("Coat Weight", coat), ("Coat Roughness", coat_rough),
                     ("Anisotropic", aniso), ("IOR", ior), ("Transmission Weight", transmission), ("Alpha", alpha),
                     ("Emission Strength", emission_strength)):
        if val is not None:
            for l in list(bsdf.inputs[key].links):
                nt.links.remove(l)
            bsdf.inputs[key].default_value = val
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = lin(emission)
    return m


def paint(o, material, deep=False):
    """Every material slot of `o` (and of its children when deep) set to `material`."""
    targets = [o] + (list(o.children_recursive) if deep else [])
    for t in targets:
        if t.type != "MESH":
            continue
        if not t.data.materials:
            t.data.materials.append(material)
        for i in range(len(t.data.materials)):
            t.data.materials[i] = material


def material_of(o):
    return o.data.materials[0] if o.type == "MESH" and o.data.materials else None


def studio(paper="#ebe7dd", key=3.2, key_yaw=-60, key_pitch=58, key_soft=11, fill=.5, room=.55, floor_size=1e5, softbox=2.5, softbox_at=4000):
    """The Cream Studio: a real cream floor, a soft key sun from keyYaw / keyPitch (degrees, as the look's TUNE), a cool
    fill without shadows, and a warm room as the world (its light, and the colour seen past the floor)."""
    scene = bpy.context.scene
    for o in [o for o in scene.objects if o.get("studio")]:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.mesh.primitive_plane_add(size=floor_size, location=(0, 0, 0))
    fl = bpy.context.active_object; fl.name = "studio-floor"; fl["studio"] = 1
    fl.data.materials.append(principled("studio-paper", base=paper, rough=.92))
    y, p = math.radians(key_yaw), math.radians(key_pitch)
    d = to_b((math.sin(y) * math.cos(p), math.sin(p), math.cos(y) * math.cos(p)))

    def sun(name, direction, strength, col, angle, shadow=True):
        data = bpy.data.lights.new(name, "SUN"); data.energy = strength; data.color = lin(col)[:3]; data.angle = math.radians(angle)
        data.use_shadow = shadow
        o = bpy.data.objects.new(name, data); o["studio"] = 1; scene.collection.objects.link(o)
        o.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
        return o
    sun("studio-key", d, key, "#fffaf2", key_soft)
    f = to_b((.6, .3, -.2)).normalized()
    sun("studio-fill", f, fill, "#e8eeff", 30, shadow=False)
    # softboxes: large glowing panels the camera never sees, there for polished metal to reflect (and a little light);
    # emission is the same at any scale, so they work in a model's own units
    span = softbox_at
    # (the key's box; one large overhead; a strip behind the subject from a camera at yaw 36, where a mirror lying
    # on the paper looks)
    for name, yaw_, pitch_, size, strength in (("studio-softbox", key_yaw, key_pitch - 8, 1.1, softbox), ("studio-overhead", 0, 84, 1.5, softbox * .55),
                                               ("studio-strip", 216, 30, .5, softbox * .9)):
        y2, p2 = math.radians(yaw_), math.radians(pitch_)
        c = to_b((math.sin(y2) * math.cos(p2) * span, math.sin(p2) * span, math.cos(y2) * math.cos(p2) * span))
        bpy.ops.mesh.primitive_plane_add(size=span * size, location=c)
        pnl = bpy.context.active_object; pnl.name = name; pnl["studio"] = 1
        pnl.rotation_euler = (-c).to_track_quat("Z", "Y").to_euler()
        if name == "studio-strip":
            pnl.scale = (.35, 1.6, 1)
        m = bpy.data.materials.new(name); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = strength; em.inputs["Color"].default_value = (1, .985, .96, 1)
        out = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(em.outputs[0], out.inputs["Surface"])
        pnl.data.materials.append(m)
        pnl.visible_camera = False; pnl.visible_shadow = False
    w = scene.world or bpy.data.worlds.new("studio-world"); scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lin("#f1eee8"); bg.inputs["Strength"].default_value = room
    return fl


def orbit_camera(target, yaw, pitch, dist, fov, w=1920, h=1080, name="camera"):
    """A camera as an orbit puts it: [target, yaw, pitch, dist, lens] (three.js units; lens the vertical field of view)."""
    scene = bpy.context.scene
    y, p = math.radians(yaw), math.radians(pitch)
    eye = (target[0] + math.sin(y) * math.cos(p) * dist, target[1] + math.sin(p) * dist, target[2] + math.cos(y) * math.cos(p) * dist)
    cam = bpy.data.objects.get(name)
    if cam is None:
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name)); scene.collection.objects.link(cam)
    cam.location = to_b(eye)
    cam.rotation_euler = (to_b(target) - to_b(eye)).to_track_quat("-Z", "Y").to_euler()
    cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(fov)
    cam.data.clip_start = max(.01, dist * .01); cam.data.clip_end = dist * 50
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = w, h
    return cam


def cycles(samples=128, view="Khronos PBR Neutral", exposure=0.0):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"; prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type != "CPU"
    scene.cycles.device = "GPU"
    scene.cycles.samples = samples; scene.cycles.use_adaptive_sampling = True; scene.cycles.adaptive_threshold = .01
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = view; scene.view_settings.look = "None"; scene.view_settings.exposure = exposure
    scene.render.image_settings.file_format = "PNG"


# ---------------------------------------------------------------------------------------------------------------
# Surfaces from the material library (tools/textures/textures.py, tools/interior/fetch.py): real CC0 scans and
# surfaces generated on this Mac, as materials/<id>/ with colour, normal, roughness (and displacement) maps.

def _library():
    import os
    root = os.environ.get("INTERIOR_MATERIALS") or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "interior", "materials")
    return root


def library_entry(mid):
    """A library material's folder and material.json (following an alias to the scan it names)."""
    import json, os
    d = os.path.join(_library(), mid)
    meta = json.load(open(os.path.join(d, "material.json")))
    if "alias" in meta:
        return library_entry(meta["alias"])
    return d, meta


def _image(nt, path, colour):
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(path, check_existing=True)
    tex.image.colorspace_settings.name = "sRGB" if colour else "Non-Color"
    return tex


def library_material(name, mid, tile_mm=None, tint=None, bump=1.0, rough_scale=1.0):
    """
    A library surface laid on an object by its own coordinates in metres, box-projected (so UVs do not matter), one
    tile `tile_mm` across (the scan's measured size when left out). tint multiplies its colour ('#rrggbb').
    """
    import os
    d, meta = library_entry(mid)
    tile = (tile_mm or meta.get("tile_mm") or [1000, 1000])
    tile = [t or 1000 for t in tile]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes["Principled BSDF"]
    coord = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1000 / tile[0], 1000 / tile[1], 1000 / tile[0])
    nt.links.new(coord.outputs["Object"], mp.inputs["Vector"])
    maps = meta["maps"]
    def tex(key, colour):
        t = _image(nt, os.path.join(d, maps[key]), colour)
        t.projection = "BOX"; t.projection_blend = .25
        nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
        return t
    if "color" in maps:
        c = tex("color", True)
        if tint:
            mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs["Factor"].default_value = 1
            nt.links.new(c.outputs["Color"], mix.inputs[6]); mix.inputs[7].default_value = lin(tint)
            nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        else:
            nt.links.new(c.outputs["Color"], bsdf.inputs["Base Color"])
    if "roughness" in maps:
        r = tex("roughness", False)
        if rough_scale != 1.0:
            mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = rough_scale
            nt.links.new(r.outputs["Color"], mul.inputs[0]); nt.links.new(mul.outputs[0], bsdf.inputs["Roughness"])
        else:
            nt.links.new(r.outputs["Color"], bsdf.inputs["Roughness"])
    if "normal" in maps:
        n = tex("normal", False); nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = bump
        nt.links.new(n.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def print_material(name, pid, base=None, base_tile_mm=None, bump=.6, rough=.8, tint=None):
    """
    A one-off surface (a letter, an envelope, a label, a photo) on an object's UVs, 0..1 across it, over a base
    material's relief: its colour from the print, its normal and roughness from the base scan. pid is a library id or
    a path to a picture.
    """
    import os
    if os.path.isabs(pid):
        path, meta = pid, {}
    else:
        d, meta = library_entry(pid)
        path = os.path.join(d, meta["maps"]["color"])
    base = base or meta.get("base")
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes["Principled BSDF"]
    uv = nt.nodes.new("ShaderNodeTexCoord")
    c = _image(nt, path, True); c.extension = "CLIP"
    nt.links.new(uv.outputs["UV"], c.inputs["Vector"])
    col = c.outputs["Color"]
    if tint:
        mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs["Factor"].default_value = 1
        nt.links.new(col, mix.inputs[6]); mix.inputs[7].default_value = lin(tint); col = mix.outputs[2]
    nt.links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    if base:
        bd, bmeta = library_entry(base)
        tile = base_tile_mm or bmeta.get("tile_mm") or [300, 300]
        mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1000 / (tile[0] or 300), 1000 / (tile[1] or 300), 1)
        nt.links.new(uv.outputs["Object"], mp.inputs["Vector"])
        for key in ("normal", "roughness"):
            if key not in bmeta["maps"]:
                continue
            t = _image(nt, os.path.join(bd, bmeta["maps"][key]), False); t.projection = "BOX"; t.projection_blend = .25
            nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
            if key == "normal":
                nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = bump
                nt.links.new(t.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
            else:
                nt.links.new(t.outputs["Color"], bsdf.inputs["Roughness"])
    return m


# ---------------------------------------------------------------------------------------------------------------
# The desk lamp: one warm pool of light falling off into black, haze in its beam, dust motes turning in it, and a
# shallow depth of field, as an archive desk at night is lit.

def desk_lamp(target=(0, 0, 0), at=(0.12, 0.42, 1.25), power=320, kelvin=2700, cone=48, blend=.75, radius=.06,
              haze=.12, dust=500, fill=.03, seed=3, dust_glow=.4):
    """
    A spot at `at` (metres, Blender axes) aimed at `target`, `cone` degrees wide with a soft edge (blend) and a bulb
    `radius` across; a black world with `haze` (the beam's scatter per metre) and `dust` motes inside the beam; `fill`
    a faint cool light from the camera's side so the shadows keep a little shape. Returns the spot.
    """
    import random
    scene = bpy.context.scene
    tgt, src = Vector(target), Vector(at)
    data = bpy.data.lights.new("desk-lamp", "SPOT")
    data.energy = power; data.spot_size = math.radians(cone); data.spot_blend = blend; data.shadow_soft_size = radius
    # its warmth on the light itself (EEVEE ignores a light's node tree, so a Blackbody node left it white there)
    data.use_temperature = True; data.temperature = kelvin
    lamp = bpy.data.objects.new("desk-lamp", data); scene.collection.objects.link(lamp)
    lamp.location = src; lamp.rotation_euler = (tgt - src).to_track_quat("-Z", "Y").to_euler()
    # a black room, the air faintly hazed so the beam shows
    world = scene.world or bpy.data.worlds.new("world"); scene.world = world; world.use_nodes = True
    wn = world.node_tree; bg = wn.nodes.get("Background") or wn.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0, 0, 0, 1); bg.inputs["Strength"].default_value = 0
    out = next(n for n in wn.nodes if n.type == "OUTPUT_WORLD")
    if haze > 0:
        vol = wn.nodes.new("ShaderNodeVolumeScatter"); vol.inputs["Density"].default_value = haze; vol.inputs["Anisotropy"].default_value = .55
        wn.links.new(vol.outputs[0], out.inputs["Volume"])
    # dust: tiny flecks inside the cone, catching the light
    if dust:
        import bmesh
        rnd = random.Random(seed); bm = bmesh.new()
        axis = (tgt - src).normalized(); half = math.radians(cone) / 2 * .8
        side = axis.orthogonal().normalized(); up = axis.cross(side)
        for _ in range(dust):
            t = rnd.uniform(.25, .92) * (tgt - src).length
            r = math.tan(half) * t * math.sqrt(rnd.random()); a = rnd.uniform(0, math.tau)
            p = src + axis * t + side * (r * math.cos(a)) + up * (r * math.sin(a))
            s = rnd.uniform(.0003, .0011)
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=s, matrix=__import__("mathutils").Matrix.Translation(p))
        me = bpy.data.meshes.new("dust"); bm.to_mesh(me); bm.free()
        d = bpy.data.objects.new("dust", me); scene.collection.objects.link(d)
        paint(d, principled("dust", base="#f3e6cc", rough=.9, emission="#ffd9a0", emission_strength=dust_glow))
    if fill > 0 and scene.camera:
        f = bpy.data.lights.new("fill", "AREA"); f.energy = fill * 100; f.size = 1.5; f.color = (.75, .82, 1)
        fo = bpy.data.objects.new("fill", f); scene.collection.objects.link(fo)
        fo.location = scene.camera.location * 1.3; fo.rotation_euler = (tgt - fo.location).to_track_quat("-Z", "Y").to_euler()
    return lamp


def focus(cam, target, fstop=2.2):
    """Depth of field on `cam`, sharp at `target` (a point or an object)."""
    cam.data.dof.use_dof = True
    if isinstance(target, bpy.types.Object):
        cam.data.dof.focus_object = target
    else:
        cam.data.dof.focus_distance = (Vector(target) - cam.location).length
    cam.data.dof.aperture_fstop = fstop


# ---------------------------------------------------------------------------------------------------------------
# A board's own studio (storyboards/motion/<board>/look/blender.json, world "sunlit"): warm paper under one low warm
# sun from the upper left, its soft shadows long across the paper, the room's warm light in the shadows, softboxes only
# polished metal sees, and the picture finished as a photograph: a soft bloom on what glows, the corners falling off.

def sunlit(cfg):
    """The world a board's look/blender.json describes (every key optional): paper, key {yaw, pitch, strength, angle,
    color}, room {color, strength}, softbox, grain. Returns the floor."""
    scene = bpy.context.scene
    for o in [o for o in scene.objects if o.get("studio")]:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.mesh.primitive_plane_add(size=cfg.get("floor_size", 1e5), location=(0, 0, 0))
    fl = bpy.context.active_object; fl.name = "studio-floor"; fl["studio"] = 1
    paper = principled("studio-paper", base=cfg.get("paper", "#e6dbc6"), rough=cfg.get("paper_rough", .9))
    grain = cfg.get("grain", .12)
    if grain > 0:   # the paper's tooth: a fine noise in its relief, millimetres across
        nt = paper.node_tree; bsdf = nt.nodes["Principled BSDF"]
        coord = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = cfg.get("grain_scale", .9); noise.inputs["Detail"].default_value = 6
        nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
        bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = grain; bump.inputs["Distance"].default_value = .05
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    _paper_surface(paper, cfg)
    if cfg.get("plaster") or cfg.get("pool") or cfg.get("sheet") or cfg.get("dots"):
        _floor_paint(paper, cfg)
    fl.data.materials.append(paper)
    k = cfg.get("key", {})
    y, p = math.radians(k.get("yaw", -125)), math.radians(k.get("pitch", 36))
    d = to_b((math.sin(y) * math.cos(p), math.sin(p), math.cos(y) * math.cos(p)))
    data = bpy.data.lights.new("studio-key", "SUN"); data.energy = k.get("strength", 3.5); data.color = lin(k.get("color", "#fff0dc"))[:3]
    data.angle = math.radians(k.get("angle", 7))
    key = bpy.data.objects.new("studio-key", data); key["studio"] = 1; scene.collection.objects.link(key)
    key.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    # softboxes for polished metal to reflect, never seen and casting no shadow (as studio())
    span, sb = 4000, cfg.get("softboxes", {})
    for name, yaw_, pitch_, size, strength in (("studio-softbox", k.get("yaw", -125), k.get("pitch", 36) + 10, 1.1, sb.get("key", 1.6)),
                                               ("studio-overhead", 0, 84, 1.5, sb.get("overhead", .8)), ("studio-strip", 216, 30, .5, sb.get("strip", 0))):
        if isinstance(strength, (list, tuple)):   # [strength, size as a share of its distance]
            strength, size = strength
        if not strength:
            continue
        y2, p2 = math.radians(yaw_), math.radians(pitch_)
        c = to_b((math.sin(y2) * math.cos(p2) * span, math.sin(p2) * span, math.cos(y2) * math.cos(p2) * span))
        bpy.ops.mesh.primitive_plane_add(size=span * size, location=c)
        pnl = bpy.context.active_object; pnl.name = name; pnl["studio"] = 1
        pnl.rotation_euler = (-c).to_track_quat("Z", "Y").to_euler()
        if name == "studio-strip":
            pnl.scale = (.35, 1.6, 1)
        m = bpy.data.materials.new(name); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = strength; em.inputs["Color"].default_value = lin(cfg.get("softbox_color", "#fff4e6"))   # (a board's own: a cool look's softboxes white)
        out = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(em.outputs[0], out.inputs["Surface"])
        pnl.data.materials.append(m)
        pnl.visible_camera = False; pnl.visible_shadow = False; pnl.visible_diffuse = False
    r = cfg.get("room", {})
    w = scene.world or bpy.data.worlds.new("studio-world"); scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lin(r.get("color", "#efe0c6")); bg.inputs["Strength"].default_value = r.get("strength", .55)
    if r.get("glossy"):   # what glossy surfaces see of the room, brighter than the light it gives (the WebGL look's studio
        # environment: a dark satin board reflects a lit room there, and came out black here)
        nt = w.node_tree; out = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
        g = nt.nodes.new("ShaderNodeBackground"); g.inputs["Color"].default_value = lin(r.get("glossy_color", "#f2ece4")); g.inputs["Strength"].default_value = r["glossy"]
        lp = nt.nodes.new("ShaderNodeLightPath"); mx = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(lp.outputs["Is Glossy Ray"], mx.inputs["Fac"]); nt.links.new(bg.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], out.inputs["Surface"])
    return fl


def _paper_surface(paper, cfg):
    """The paper's surface as the WebGL look gives it: its normal map (cfg.paper_normal {path from the repo root, tile in
    three.js units, strength}: the board's make_paper.py map, under the grain's bump when there is one) and a roughness
    that varies over it (cfg.rough_var [least, most]: soft blotches and fibres, as the look's roughness map)."""
    import os
    nt = paper.node_tree; N, L = nt.nodes, nt.links; bsdf = N["Principled BSDF"]
    coord = N.new("ShaderNodeTexCoord")
    pn = cfg.get("paper_normal")
    if pn:
        root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / pn.get("tile", 220),) * 3; L.new(coord.outputs["Object"], mp.inputs["Vector"])
        tex = N.new("ShaderNodeTexImage"); tex.image = bpy.data.images.load(os.path.join(root, pn["path"]), check_existing=True)
        tex.image.colorspace_settings.name = "Non-Color"; L.new(mp.outputs["Vector"], tex.inputs["Vector"])
        nm = N.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = pn.get("strength", 1.0); L.new(tex.outputs["Color"], nm.inputs["Color"])
        bump = next((n for n in N if n.type == "BUMP"), None)
        L.new(nm.outputs["Normal"], bump.inputs["Normal"] if bump else bsdf.inputs["Normal"])
    rv = cfg.get("rough_var")
    if rv:
        lo, hi = rv
        n1 = N.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 1 / 160; n1.inputs["Detail"].default_value = 6; n1.inputs["Roughness"].default_value = .6
        L.new(coord.outputs["Object"], n1.inputs["Vector"])
        mr = N.new("ShaderNodeMapRange"); L.new(n1.outputs["Fac"], mr.inputs["Value"])
        mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = .3, .7
        mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = lo, hi
        L.new(mr.outputs["Result"], bsdf.inputs["Roughness"])


def _floor_paint(paper, cfg):
    """The floor painted as the WebGL look paints its desk, in the world: plaster's cloudy mottle, fine trowel marks and
    small dark pores (cfg.plaster, 0 … 1), and the window's pool (cfg.pool {rect: [x0, x1, z0, z1] in three.js units,
    soft, shade, k}): full colour inside the rectangle, falling softly to colour × shade outside, by k."""
    nt = paper.node_tree; N, L = nt.nodes, nt.links; bsdf = N["Principled BSDF"]
    coord = N.new("ShaderNodeTexCoord")
    col = N.new("ShaderNodeRGB"); col.outputs[0].default_value = lin(cfg.get("paper", "#e6dbc6")); out = col.outputs[0]
    def mul(a, b):
        m = N.new("ShaderNodeMix"); m.data_type = "RGBA"; m.blend_type = "MULTIPLY"; m.inputs["Factor"].default_value = 1
        L.new(a, m.inputs[6]); L.new(b, m.inputs[7]); return m.outputs[2]
    def gray(sock_val):   # a float socket as a grey colour
        c = N.new("ShaderNodeCombineColor"); [L.new(sock_val, c.inputs[i]) for i in range(3)]; return c.outputs[0]
    def math(op, a, b=None, v=None):
        m = N.new("ShaderNodeMath"); m.operation = op
        (L.new(a, m.inputs[0]) if not isinstance(a, (int, float)) else m.inputs[0].__setattr__("default_value", a))
        if b is not None:
            (L.new(b, m.inputs[1]) if not isinstance(b, (int, float)) else m.inputs[1].__setattr__("default_value", b))
        return m.outputs[0]
    pl = cfg.get("plaster", 0)
    if pl:
        n1 = N.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 1 / 340; n1.inputs["Detail"].default_value = 5; L.new(coord.outputs["Object"], n1.inputs["Vector"])
        n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 1 / 46; n2.inputs["Detail"].default_value = 4; L.new(coord.outputs["Object"], n2.inputs["Vector"])
        m = math("ADD", math("MULTIPLY", math("SUBTRACT", n1.outputs["Fac"], .5), .32 * pl), math("MULTIPLY", math("SUBTRACT", n2.outputs["Fac"], .5), .12 * pl))
        out = mul(out, gray(math("ADD", m, 1.0)))
        vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 1 / 3.0; L.new(coord.outputs["Object"], vo.inputs["Vector"])
        sep = N.new("ShaderNodeSeparateColor"); L.new(vo.outputs["Color"], sep.inputs[0])
        pore = math("MULTIPLY", math("GREATER_THAN", sep.outputs[0], .986), math("LESS_THAN", vo.outputs["Distance"], .3))
        out = mul(out, gray(math("SUBTRACT", 1.0, math("MULTIPLY", pore, .55 * pl))))
    sheet = cfg.get("sheet")
    if sheet:   # graph paper as the WebGL look draws its desk (RAM v2 patch.src.js): a corner-lit colour × grid lines
        sx = N.new("ShaderNodeSeparateXYZ"); L.new(coord.outputs["Object"], sx.inputs[0])
        X, Z = sx.outputs["X"], math("MULTIPLY", sx.outputs["Y"], -1.0)   # three.js x, z
        fw, fh = sheet.get("frame", [1600, 900])
        cu, cv, du, dv, off, span = sheet.get("corner", [-1.25, -1.35, 2.6, 2.4, .28, 1.05])
        u = math("DIVIDE", math("SUBTRACT", math("DIVIDE", X, fw / 2), cu), du)
        v = math("DIVIDE", math("SUBTRACT", math("DIVIDE", Z, fh / 2), cv), dv)
        r = math("SQRT", math("ADD", math("MULTIPLY", u, u), math("MULTIPLY", v, v)))
        mr = N.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"; L.new(r, mr.inputs["Value"])
        mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = off, off + span
        a = N.new("ShaderNodeRGB"); a.outputs[0].default_value = lin(sheet.get("lit", "#fbf6e6"))
        b = N.new("ShaderNodeRGB"); b.outputs[0].default_value = lin(sheet.get("shade", "#d3c4ab"))
        mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(mr.outputs["Result"], mx.inputs["Factor"])
        L.new(a.outputs[0], mx.inputs[6]); L.new(b.outputs[0], mx.inputs[7]); out = mx.outputs[2]
        cell, w = sheet.get("cell", 40), sheet.get("line", .73)
        ox, oz = sheet.get("origin", [-2600, -1600])   # where the WebGL plane's grid texture starts (its corner)
        def line(c, o):   # 1 on a grid line (its first `w` mm of each cell), else 0, softened over a tenth of a mm
            f = math("MODULO", math("SUBTRACT", c, o), cell); f = math("ADD", math("MULTIPLY", math("LESS_THAN", f, 0.0), cell), f)
            mr2 = N.new("ShaderNodeMapRange"); L.new(f, mr2.inputs["Value"])
            mr2.inputs["From Min"].default_value, mr2.inputs["From Max"].default_value = w, w + .12
            mr2.inputs["To Min"].default_value, mr2.inputs["To Max"].default_value = 1, 0; return mr2.outputs["Result"]
        on = math("MAXIMUM", line(X, ox), line(Z, oz))
        ink = N.new("ShaderNodeRGB"); ink.outputs[0].default_value = lin(sheet.get("ink", "#847662"))
        m2 = N.new("ShaderNodeMix"); m2.data_type = "RGBA"; L.new(math("MULTIPLY", on, sheet.get("alpha", .33)), m2.inputs["Factor"])
        wh = N.new("ShaderNodeRGB"); wh.outputs[0].default_value = (1, 1, 1, 1)
        L.new(wh.outputs[0], m2.inputs[6]); L.new(ink.outputs[0], m2.inputs[7])
        out = mul(out, m2.outputs[2])
    pool = cfg.get("pool")
    if pool:
        x0, x1, z0, z1 = pool["rect"]; s = pool.get("soft", 300)
        sx = N.new("ShaderNodeSeparateXYZ"); L.new(coord.outputs["Object"], sx.inputs[0])
        def edge(v, a, b, rising):   # a smooth step across [a, b]
            mr = N.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"; L.new(v, mr.inputs["Value"])
            mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = (a, b)
            mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = ((0, 1) if rising else (1, 0)); return mr.outputs["Result"]
        # (three.js x is Blender x; three.js z is Blender -y)
        zb = math("MULTIPLY", sx.outputs["Y"], -1.0)
        lit = math("MULTIPLY", math("MULTIPLY", edge(sx.outputs["X"], x0 - s, x0 + s, True), edge(sx.outputs["X"], x1 - s, x1 + s, False)),
                   math("MULTIPLY", edge(zb, z0 - s, z0 + s, True), edge(zb, z1 - s, z1 + s, False)))
        sh = N.new("ShaderNodeRGB"); sh.outputs[0].default_value = lin(pool.get("shade", "#5c5248"))
        dark = mul(out, sh.outputs[0])
        mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"
        L.new(math("SUBTRACT", 1.0, math("MULTIPLY", math("SUBTRACT", 1.0, lit), pool.get("k", .85))), mx.inputs["Factor"])
        L.new(dark, mx.inputs[6]); L.new(out, mx.inputs[7]); out = mx.outputs[2]
    dots = cfg.get("dots")
    if dots:   # a dot grid as the WebGL look prints its desk (the AI app's patch.src.js __gridTex): soft round ink dots
        sx = N.new("ShaderNodeSeparateXYZ"); L.new(coord.outputs["Object"], sx.inputs[0])
        X, Z = sx.outputs["X"], math("MULTIPLY", sx.outputs["Y"], -1.0)   # three.js x, z
        cell, rad = dots.get("cell", 40), dots.get("r", 1.3)
        ox, oz = dots.get("origin", [0, 20])   # where a dot sits (any one; the rest every `cell`)
        def off(c, o):   # signed distance from the nearest dot's line, in mm
            f = math("MODULO", math("SUBTRACT", c, o - cell / 2), cell); f = math("ADD", math("MULTIPLY", math("LESS_THAN", f, 0.0), cell), f)
            return math("SUBTRACT", f, cell / 2)
        dx, dz = off(X, ox), off(Z, oz)
        d = math("SQRT", math("ADD", math("MULTIPLY", dx, dx), math("MULTIPLY", dz, dz)))
        mr = N.new("ShaderNodeMapRange"); L.new(d, mr.inputs["Value"])
        mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = rad - .2, rad + .2
        mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 1, 0
        ink = N.new("ShaderNodeRGB"); ink.outputs[0].default_value = lin(dots.get("ink", "#786e60"))
        m2 = N.new("ShaderNodeMix"); m2.data_type = "RGBA"; L.new(math("MULTIPLY", mr.outputs["Result"], dots.get("alpha", .38)), m2.inputs["Factor"])
        wh = N.new("ShaderNodeRGB"); wh.outputs[0].default_value = (1, 1, 1, 1)
        L.new(wh.outputs[0], m2.inputs[6]); L.new(ink.outputs[0], m2.inputs[7])
        out = mul(out, m2.outputs[2])
    L.new(out, bsdf.inputs["Base Color"])


def finish(cfg):
    """The picture finished as a photograph (cfg: bloom {strength, threshold, size}, vignette {strength, color, size}, grade
    {sat, con}): Blender 5's compositor as a node group of the scene."""
    scene = bpy.context.scene
    b, v = cfg.get("bloom", {}), cfg.get("vignette", {})
    ng = bpy.data.node_groups.new("finish", "CompositorNodeTree")
    ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    rl = ng.nodes.new("CompositorNodeRLayers"); out = ng.nodes.new("NodeGroupOutput")
    img = rl.outputs["Image"]
    lit_aov = rl.outputs.get("lit") if b.get("lit") else None   # the lit parts alone: the player's bloom (see blender_take.lit_aov)

    def mix(op, a, b, fac=1.0):
        n = ng.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"; n.blend_type = op; n.clamp_factor = False; n.clamp_result = False
        n.inputs["Factor"].default_value = fac
        if isinstance(a, tuple): n.inputs[6].default_value = a
        else: ng.links.new(a, n.inputs[6])
        if isinstance(b, tuple): n.inputs[7].default_value = b
        else: ng.links.new(b, n.inputs[7])
        return n.outputs[2]
    if b.get("strength", .35) > 0 and lit_aov is None:
        g = ng.nodes.new("CompositorNodeGlare")
        g.inputs["Type"].default_value = "Bloom"; g.inputs["Quality"].default_value = "High"
        g.inputs["Threshold"].default_value = b.get("threshold", 1.0); g.inputs["Strength"].default_value = b.get("strength", .35)
        g.inputs["Size"].default_value = b.get("size", .6)
        ng.links.new(img, g.inputs["Image"]); img = g.outputs["Image"]
    if v.get("strength", .35) > 0:
        # an ellipse about the frame's size, blurred wide (a share of the frame's width, so any size renders the same):
        # 1 in the middle, falling toward the corners
        e = ng.nodes.new("CompositorNodeEllipseMask")
        e.inputs["Size"].default_value = (v.get("size", 1.0), v.get("size", 1.0) * .9)
        e.inputs["Position"].default_value = (v.get("x", .56), v.get("y", .56))
        px = v.get("blur", .22) * scene.render.resolution_x
        bl = ng.nodes.new("CompositorNodeBlur"); bl.inputs["Size"].default_value = (px, px)
        ng.links.new(e.outputs["Mask"], bl.inputs["Image"])
        # the corners tinted toward a warm brown (a multiply of strength) rather than grey
        tint = ng.nodes.new("ShaderNodeMix"); tint.data_type = "RGBA"; tint.blend_type = "MIX"
        tint.inputs["Factor"].default_value = v.get("strength", .35)
        tint.inputs[6].default_value = (1, 1, 1, 1); tint.inputs[7].default_value = lin(v.get("color", "#8a6a44"))
        inv = ng.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1.0
        ng.links.new(bl.outputs["Image"], inv.inputs[1])
        fac = ng.nodes.new("ShaderNodeMath"); fac.operation = "MULTIPLY"; fac.inputs[1].default_value = v.get("strength", .35)
        ng.links.new(inv.outputs[0], fac.inputs[0]); ng.links.new(fac.outputs[0], tint.inputs["Factor"])
        mul = ng.nodes.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs["Factor"].default_value = 1
        ng.links.new(img, mul.inputs[6]); ng.links.new(tint.outputs[2], mul.inputs[7]); img = mul.outputs[2]
    if lit_aov is not None and b.get("strength", .35) > 0:
        # the player's bloom: the lit parts alone, blurred (a gaussian of sigma .458 % of the frame's width: its 800 px wide target
        # through two 9-tap passes), added at the look's glow, after the vignette (which leaves them alone) and before the grade
        k = .00458 / .33 * scene.render.resolution_x   # (Blender's gaussian: sigma = .33 x size)
        bl = ng.nodes.new("CompositorNodeBlur"); bl.inputs["Size"].default_value = (k, k)
        ng.links.new(lit_aov, bl.inputs["Image"])
        s_ = b.get("strength", .35)
        img = mix("ADD", img, mix("MULTIPLY", bl.outputs["Image"], (s_, s_, s_, 1.0)))
    gr = cfg.get("grade")
    if gr:
        # the WebGL look's grade, last in the frame (v3's __grade): saturation about the luminance, then contrast about 18 %
        # grey, both in linear light: c = max(lum + (c - lum) * sat, 0); c = (c / .18) ^ con * .18
        sat, con = gr.get("sat", 1.0), gr.get("con", 1.0)
        if sat != 1.0:
            bw = ng.nodes.new("CompositorNodeRGBToBW"); ng.links.new(img, bw.inputs["Image"])
            img = mix("MIX", bw.outputs["Val"], img, sat)
            img = mix("LIGHTEN", img, (0.0, 0.0, 0.0, 1.0))
        if con != 1.0:
            img = mix("MULTIPLY", img, (1 / .18,) * 3 + (1.0,))
            # Blender 5 has no gamma node in the compositor: a vector power does the same per channel
            pw = ng.nodes.new("ShaderNodeVectorMath"); pw.operation = "POWER"
            ng.links.new(img, pw.inputs[0]); pw.inputs[1].default_value = (con, con, con)
            img = mix("MULTIPLY", pw.outputs[0], (.18, .18, .18, 1.0))
    ng.links.new(img, out.inputs[0])
    scene.compositing_node_group = ng
    scene.render.use_compositing = True
    try:   # Blender 5 still asks for it (deprecated, gone in 6)
        scene.use_nodes = True
    except AttributeError:
        pass
    return ng


def focus_floor(cam, frame, y=5.0, fstop=None, screen_y=0.0):
    """Depth of field keyed on `frame`: sharp where the ray through the frame's point (0, screen_y) (-1 bottom … 1 top)
    meets the paper (Blender z = y), its distance measured along the view (as the WebGL look's focus)."""
    if fstop is None:
        return
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = fstop
    m = cam.matrix_world
    rot, eye = m.to_3x3(), m.translation
    fwd = (rot @ Vector((0, 0, -1))).normalized()
    ray = (rot @ Vector((0, screen_y * math.tan(cam.data.angle / 2), -1))).normalized()
    t = (y - eye.z) / ray.z if ray.z < -1e-4 else 1500.0
    cam.data.dof.focus_distance = max(1.0, t * ray.dot(fwd))
    cam.data.dof.keyframe_insert("focus_distance", frame=frame)
