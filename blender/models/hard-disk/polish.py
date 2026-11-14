"""
The hard disk polished in Blender (scripts/model-trip/blender_model.py runs polish(M) on the draft from the app):
materials toward the creator's reference (brushed and polished metal, a cast charcoal case, a copper voice coil wound
from real wire, gold flex) and the coil's windings as geometry. Units are the type's (a quarter millimetre); the parts
the type moves (lid, platter, arm) keep their names and pivots.
"""
import math

import bpy

PREVIEW = {"orbit": ([10, 10, 20], 36, 38, 1900, 24), "hide": ["lid"]}


def polish(M):
    O = M.obj
    cast = M.principled("hd-cast", base="#2c3036", metallic=.35, rough=.52)
    for n in ("case-floor", "case-wall"):
        M.paint(O(n), cast)
    # the pocket floor keeps its milled rings (its texture), a little more metal
    M.paint(O("case-pocket"), M.principled("hd-pocket", base="#3b4047", metallic=.3, rough=.45, src=M.material_of(O("case-pocket"))))
    # the platter: a polished mirror with a thin coat; its written band keeps its bits
    M.paint(O("platter-disk"), M.principled("hd-platter", base="#e9eaec", metallic=1, rough=.06, coat=.4, coat_rough=.03))
    M.paint(O("platter-band"), M.principled("hd-band", metallic=.2, rough=.12, src=M.material_of(O("platter-band"))))
    M.paint(O("clamp"), M.principled("hd-clamp", base="#cdd0d4", metallic=1, rough=.14))
    brushed = M.principled("hd-brushed", base="#cfd2d6", metallic=1, rough=.27, aniso=.6)
    for n in ("arm-blade", "lid-plate"):
        M.paint(O(n), brushed)
    M.paint(O("suspension"), M.principled("hd-flexure", base="#e4e6e9", metallic=1, rough=.2))
    M.paint(O("head"), M.principled("hd-slider", base="#1d1f23", metallic=.1, rough=.35))
    M.paint(O("magnet"), M.principled("hd-magnet", base="#a2a8af", metallic=.95, rough=.3))
    M.paint(O("pivot"), M.principled("hd-chrome", base="#d5d8dc", metallic=1, rough=.1))
    M.paint(O("ramp"), M.principled("hd-ramp", base="#24272c", metallic=0, rough=.4))
    M.paint(O("connector"), M.principled("hd-plastic", base="#1b1d21", metallic=0, rough=.5))
    M.paint(O("filter"), M.principled("hd-filter", base="#f4f1ea", metallic=0, rough=.95))
    M.paint(O("flex"), M.principled("hd-flex", metallic=.7, rough=.28, src=M.material_of(O("flex"))))
    screws = M.principled("hd-screw", base="#b9bdc3", metallic=1, rough=.22)
    for o in O("screws").children:
        if o.type == "MESH" and o.location.z > 72:
            continue   # the cross slots stay dark
        M.paint(o, screws)
    wind(M, O)


def wind(M, O):
    """The voice coil as wire: loops of round copper wire filling the coil's outline, layer on layer, round its dark core."""
    arm, coil = O("arm"), O("coil")
    # the solid coil becomes the thin dark bobbin the wire is wound on
    M.paint(coil, M.principled("hd-coil-core", base="#2a1810", metallic=.3, rough=.55))
    coil.scale.z = .18
    old = bpy.data.objects.get("coil-windings")
    if old:
        bpy.data.objects.remove(old, do_unlink=True)

    def seg_line(a, b, n):
        return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]

    def seg_quad(a, c, b, n):
        return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]) for t in (i / n for i in range(n))]

    def path(p0, p1, c12, p2, p3, c30):
        return seg_line(p0, p1, 24) + seg_quad(p1, c12, p2, 30) + seg_line(p2, p3, 24) + seg_quad(p3, c30, p0, 16)

    outer = path((-18, 34), (-92, 58), (-112, 0), (-92, -58), (-18, -34), (-30, 0))
    inner = path((-30, 18), (-80, 34), (-92, 0), (-80, -34), (-30, -18), (-38, 0))
    # a shape point (x, y) is three.js (x, h, -y) on the arm, which is (x, y, h) in its Blender frame; the coil stands from z 42 to 56
    r, z0, z1 = 1.25, 42 + 1.3, 42 + 12 + 1.2
    rings, layers = 7, max(1, int((z1 - z0) / (2 * r)))
    cu = bpy.data.curves.new("coil-wire", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 3
    for j in range(layers):
        z = z0 + (j + .5) * (z1 - z0) / layers
        for i in range(rings):
            f = (i + .5) / rings
            pts = [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for a, b in zip(inner, outer)]
            sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
            for k, (x, y) in enumerate(pts):
                sp.points[k].co = (x, y, z, 1)
    wire = bpy.data.objects.new("coil-wire", cu)
    bpy.context.scene.collection.objects.link(wire)
    wire.parent = arm
    wire.data.materials.append(M.principled("hd-copper", base="#c4703f", metallic=1, rough=.28))
    bpy.context.view_layer.objects.active = wire
    for o in bpy.context.selected_objects:
        o.select_set(False)
    wire.select_set(True)
    bpy.ops.object.convert(target="MESH")
    wire["part"] = "coil-wire"
