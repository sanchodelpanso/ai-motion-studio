"""
The room's light for the app's real-time engine, from Cycles: a light map of the shell (direct and bounced daylight,
furniture hidden so nothing casts a shadow before it arrives), a 360-degree probe of the empty room from the living
area (what the furniture is lit and reflected by), and a 2K copy of the outdoor HDRI for the windows.

The light map is one atlas over every shell surface (a second UV map, glTF's TEXCOORD_1), baked as diffuse light
without colour, softened, and kept as an 8-bit sRGB PNG of light / scale: the engine multiplies by scale x pi (Cycles
bakes what a white Lambert surface sends back; three.js's light map is irradiance). The probe is an equirectangular
HDR turned to three.js's convention (+X at its centre, +Z a quarter to the right: Blender's camera at (90, 0, -90)).
"""
import math
import os

import bpy
import numpy as np


def _set_hidden(objs, hidden):
    for o in objs:
        o.hide_render = hidden


def lightmap(shell, folder, size=2048, samples=256, blur=2):
    scene = bpy.context.scene
    bpy.ops.object.select_all(action="DESELECT")
    for o in shell:
        me = o.data
        render_uv = me.uv_layers.active.name if me.uv_layers.active else None
        lm = me.uv_layers.get("lightmap") or me.uv_layers.new(name="lightmap")
        me.uv_layers.active = lm                       # unwrapped and baked into
        for layer in me.uv_layers:
            layer.active_render = layer.name == (render_uv or lm.name)   # the textures keep reading their own
        o.select_set(True)
    bpy.context.view_layer.objects.active = shell[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.lightmap_pack(PREF_CONTEXT="ALL_FACES", PREF_PACK_IN_ONE=True, PREF_NEW_UVLAYER=False, PREF_BOX_DIV=12, PREF_MARGIN_DIV=0.3)
    bpy.ops.object.mode_set(mode="OBJECT")
    img = bpy.data.images.new("lightmap_bake", size, size, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    added = []
    for o in shell:
        for m in o.data.materials:
            if not m or m.get("lightmap_node"):
                continue
            t = m.node_tree.nodes.new("ShaderNodeTexImage")
            t.image = img
            m.node_tree.nodes.active = t
            m["lightmap_node"] = t.name
            added.append((m, t))
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.render.bake.margin = 8
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_clear=True, margin=8)
    for m, t in added:
        m.node_tree.nodes.remove(t)
        del m["lightmap_node"]
    px = np.empty(size * size * 4, np.float32)
    img.pixels.foreach_get(px)
    light = px.reshape(size, size, 4)[..., :3]
    # a soft blur: bounce light is smooth, and the bake's noise is not
    for axis in (0, 1) * blur:
        light = (np.roll(light, 1, axis) + 2 * light + np.roll(light, -1, axis)) / 4
    lum = light @ np.array([0.2126, 0.7152, 0.0722])
    scale = float(np.percentile(lum[lum > 1e-4], 99.5)) if (lum > 1e-4).any() else 1.0
    enc = np.clip(light / scale, 0, 1)
    enc = np.where(enc <= 0.0031308, enc * 12.92, 1.055 * enc ** (1 / 2.4) - 0.055)
    out = bpy.data.images.new("lightmap", size, size, alpha=False, float_buffer=False)
    out.colorspace_settings.name = "Non-Color"           # the values written are already sRGB-encoded
    rgba = np.ones((size, size, 4), np.float32)
    rgba[..., :3] = enc
    out.pixels.foreach_set(rgba.ravel())
    out.filepath_raw = os.path.join(folder, "lightmap.png")
    out.file_format = "PNG"
    out.save()
    for o in shell:                                      # the exporter writes the textures' UV map first
        me = o.data
        me.uv_layers.active = next((l for l in me.uv_layers if l.active_render), me.uv_layers[0])
    print(f"BAKE lightmap {size}px, {samples} samples, scale {scale:.4f}")
    return {"file": "lightmap.png", "intensity": round(scale * math.pi, 5)}


def probe(at, folder, size=1024, samples=128):
    scene = bpy.context.scene
    cam = bpy.data.objects.new("probe_camera", bpy.data.cameras.new("probe_camera"))
    cam.data.type, cam.data.panorama_type = "PANO", "EQUIRECTANGULAR"
    cam.location = at
    cam.rotation_euler = (math.radians(90), 0, math.radians(-90))
    scene.collection.objects.link(cam)
    was = (scene.camera, scene.render.resolution_x, scene.render.resolution_y, scene.render.filepath, scene.render.image_settings.file_format,
           scene.cycles.samples, scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = size, size // 2
    scene.cycles.samples = samples
    scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure = "Standard", "None", 0
    scene.render.image_settings.file_format = "HDR"
    path = os.path.join(folder, "probe.hdr")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    (scene.camera, scene.render.resolution_x, scene.render.resolution_y, scene.render.filepath, scene.render.image_settings.file_format,
     scene.cycles.samples, scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure) = was
    bpy.data.objects.remove(cam, do_unlink=True)
    print("BAKE probe", path)
    return {"file": "probe.hdr"}


def background(hdri_path, folder, width=2048):
    """A smaller copy of the outdoor HDRI, for the engine to show through the windows."""
    img = bpy.data.images.load(hdri_path, check_existing=True)
    copy = img.copy()
    copy.scale(width, width // 2)
    copy.filepath_raw = os.path.join(folder, "background.hdr")
    copy.file_format = "HDR"
    copy.save()
    return {"file": "background.hdr"}


def bake(shell, furniture, folder, opts, hdri_path):
    _set_hidden(furniture, True)
    try:
        info = {"lightmap": lightmap(shell, folder, opts.get("size", 2048), opts.get("samples", 256), opts.get("blur", 2))}
        info["probe"] = probe(tuple(opts.get("probe_at", (1.3, 1.2, 1.25))), folder, opts.get("probe_size", 1024), opts.get("probe_samples", 128))
    finally:
        _set_hidden(furniture, False)
    info["background"] = background(hdri_path, folder)
    return info
