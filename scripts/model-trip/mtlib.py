"""
Shared pieces of the Blender round trip (scripts/model-trip): three.js's axes to Blender's, colours, materials by part
name, the Cream Studio as Blender has it (a real cream floor, a soft key sun from the look's keyYaw / keyPitch, a cool
fill, a warm room for the world), a camera from an orbit as the takes write it, and Cycles on Metal.

Axes: three.js is y up; Blender is z up. A point (x, y, z) in three.js is (x, -z, y) in Blender (the glTF importer does
the same to every node, so a part's local frame is the same in both).
"""
import math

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
