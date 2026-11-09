"""
Shared Blender helpers for look-dev and room builds: colour conversion and the PBR material builder (CC0 sets from
materials/, box- or UV-mapped, tinted to measured albedo, relief from another set, cavity speckle, flecks, sheen).
"""
import json
import math
import os

import bpy
import numpy as np

import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paths import MATERIALS as MATS  # noqa: E402


def srgb_to_linear(c):
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def hex_linear(h):
    h = h.lstrip("#")
    return srgb_to_linear([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def new_material(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except AttributeError:
        pass
    return m, m.node_tree.nodes, m.node_tree.links


def load(path, color):
    im = bpy.data.images.load(path, check_existing=True)
    im.colorspace_settings.name = "sRGB" if color else "Non-Color"
    return im


def mean_linear(im):
    p = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(p)
    return srgb_to_linear(p.reshape(-1, 4)[::97, :3]).mean(0)


def pbr(name, mat_id, look, mapping="box"):
    """A Principled material from a fetched set. look: tint (hex albedo the colour map is scaled to), tile_scale,
    rough (min, max), bump (strength, distance m), sheen, contrast (0 flattens the colour map to its mean)."""
    meta = json.load(open(os.path.join(MATS, mat_id, "material.json")))
    folder = os.path.join(MATS, mat_id)
    m, nodes, links = new_material(name)
    out = nodes["Principled BSDF"]
    tile = np.array(meta["tile_mm"][:2]) / 1000 * look.get("tile_scale", 1)
    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / tile[0], 1 / tile[1], 1 / tile[0])
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(look.get("rotate_deg", 0)))
    links.new(tc.outputs["Object" if mapping == "box" else "UV"], mp.inputs["Vector"])

    # bump_id: the relief (displacement, roughness) from another set than the colour, e.g. real bouclé loops under a
    # plain colour; bump_tile_scale sizes it separately.
    relief = look.get("bump_id", mat_id)
    rmeta = json.load(open(os.path.join(MATS, relief, "material.json")))
    rmp = mp
    if relief != mat_id or "bump_tile_scale" in look:
        rtile = np.array(rmeta["tile_mm"][:2]) / 1000 * look.get("bump_tile_scale", look.get("tile_scale", 1))
        rmp = nodes.new("ShaderNodeMapping")
        rmp.inputs["Scale"].default_value = (1 / rtile[0], 1 / rtile[1], 1 / rtile[0])
        links.new(tc.outputs["Object" if mapping == "box" else "UV"], rmp.inputs["Vector"])

    def tex(kind, color):
        n = nodes.new("ShaderNodeTexImage")
        own = kind == "color" or relief == mat_id
        n.image = load(os.path.join(folder if own else os.path.join(MATS, relief), (meta if own else rmeta)["maps"][kind]), color)
        if mapping == "box":
            n.projection, n.projection_blend = "BOX", 0.3
        links.new((mp if kind == "color" else rmp).outputs["Vector"], n.inputs["Vector"])
        return n

    ctex = tex("color", True)
    colour = ctex.outputs["Color"]
    if "contrast" in look:
        mean = mean_linear(ctex.image)
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["Factor"].default_value = look["contrast"]
        mix.inputs["A"].default_value = (*mean, 1)
        links.new(colour, mix.inputs["B"])
        colour = mix.outputs["Result"]
    if "tint" in look:
        k = hex_linear(look["tint"]) / np.maximum(mean_linear(ctex.image), 1e-4)
        mul = nodes.new("ShaderNodeVectorMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = tuple(k)
        links.new(colour, mul.inputs[0])
        colour = mul.outputs["Vector"]
    if "flecks" in look:
        f = look["flecks"]
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = f["scale"]
        noise.inputs["Detail"].default_value = 2
        ramp = nodes.new("ShaderNodeMapRange")
        ramp.inputs["From Min"].default_value = f["threshold"]
        ramp.inputs["From Max"].default_value = f["threshold"] + 0.04
        # stretch > 1 draws the flecks out into streaks along x, as in a hand-woven rug
        fmp = nodes.new("ShaderNodeMapping")
        fmp.inputs["Scale"].default_value = (1 / f.get("stretch", 1), 1, 1)
        links.new(tc.outputs["Object"], fmp.inputs["Vector"])
        links.new(fmp.outputs["Vector"], noise.inputs["Vector"])
        links.new(noise.outputs["Fac"], ramp.inputs["Value"])
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["B"].default_value = (*hex_linear(f["color"]), 1)
        links.new(ramp.outputs["Result"], mix.inputs["Factor"])
        links.new(colour, mix.inputs["A"])
        colour = mix.outputs["Result"]
    height = tex("displacement", False)
    if "cavity" in look:
        # darker in the hollows, lighter on the tips, from the relief's own height: the speckle of bouclé or a weave
        lo_mul, hi_mul = look["cavity"]
        cav = nodes.new("ShaderNodeMapRange")
        cav.inputs["From Min"].default_value, cav.inputs["From Max"].default_value = 0.15, 0.85
        cav.inputs["To Min"].default_value, cav.inputs["To Max"].default_value = lo_mul, hi_mul
        links.new(height.outputs["Color"], cav.inputs["Value"])
        mul = nodes.new("ShaderNodeVectorMath")
        mul.operation = "SCALE"
        links.new(colour, mul.inputs[0])
        links.new(cav.outputs["Result"], mul.inputs["Scale"])
        colour = mul.outputs["Vector"]
    links.new(colour, out.inputs["Base Color"])

    rmin, rmax = look.get("rough", (0.4, 0.9))
    rng = nodes.new("ShaderNodeMapRange")
    rng.inputs["To Min"].default_value, rng.inputs["To Max"].default_value = rmin, rmax
    links.new(tex("roughness", False).outputs["Color"], rng.inputs["Value"])
    links.new(rng.outputs["Result"], out.inputs["Roughness"])

    strength, distance = look.get("bump", (0.5, 0.002))
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance
    links.new(height.outputs["Color"], bump.inputs["Height"])
    if mapping == "uv" and look.get("normal", 0) > 0:
        nm = nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = look["normal"]
        links.new(tex("normal", False).outputs["Color"], nm.inputs["Color"])
        links.new(nm.outputs["Normal"], bump.inputs["Normal"])
    links.new(bump.outputs["Normal"], out.inputs["Normal"])

    if "sheen" in look:
        weight, rough, tint = look["sheen"]
        out.inputs["Sheen Weight"].default_value = weight
        out.inputs["Sheen Roughness"].default_value = rough
        out.inputs["Sheen Tint"].default_value = (*hex_linear(tint), 1)
    if "coat" in look:
        out.inputs["Coat Weight"].default_value, out.inputs["Coat Roughness"].default_value = look["coat"]
    return m


def flat(name, hexcol):
    m, nodes, _ = new_material(name)
    nodes["Principled BSDF"].inputs["Base Color"].default_value = (*hex_linear(hexcol), 1)
    nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.8
    return m
