# An army, German: the 1935 steel helmet on a round counter (30 across).
import os, sys, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../m41-kit")); import importlib, kit; importlib.reload(kit); from kit import *
PREVIEW = {"orbit": ([0, 0, 8], 25, 45, 120, 26)}
def build(_):
    M = Model(); g = mat('helmet', '#66727c', .42); e = mat('rim', '#4d5861', .5); c = mat('counter', '#a9b8c4', .6); c2 = mat('counter-edge', '#7d8e9c', .6)
    M.cyl(15, 4, c, n=48, bev=1); M.cyl(15.5, 1.5, c2, at=(0, 0, 1.2), n=48, bev=.4)
    bm = bmesh.new(); n, k = 40, 14; rings = []                              # bowl, then a skirt flared low at the sides and back, a visor in front (-y)
    for j in range(k + 1):
        ring = []; 
        for i in range(n):
            a = 2 * math.pi * i / n; f = max(0, -math.sin(a)); back = 1 - f
            if j <= 9: q = j / 9 * math.pi / 2; r, z = 9.4 * math.sin(q), 6.8 + 9 * math.cos(q)
            else: q = (j - 9) / (k - 9); r = 9.4 + q ** 1.3 * (2.6 * back + 3.2 * f ** 3); z = 6.8 - q * (4.6 * back ** .7 * (1 if back > .4 else back / .4) + .8)
            ring.append(bm.verts.new((r * .94 * math.cos(a), r * 1.08 * math.sin(a), z + 2)))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.01); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); G = bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.7); M.add(bm, g)
    for s in (-1, 1): M.cyl(1, 1.4, e, at=(s * 8.6, 0, 11.6), ry=s * math.pi / 2, n=12, bev=.2)
    M.done()
