# An army, Soviet: the 1940 steel helmet with a red star, on a round counter (30 across).
import os, sys, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../m41-kit")); import importlib, kit; importlib.reload(kit); from kit import *
PREVIEW = {"orbit": ([0, 0, 8], 25, 45, 120, 26)}
def build(_):
    M = Model(); g = mat('helmet', '#6d7350', .42); c = mat('counter', '#cf6a4e', .6); c2 = mat('counter-edge', '#9b3f2c', .6); r = mat('star-red', '#d8321f', .5); y = mat('star-rim', '#e8c35a', .5)
    M.cyl(15, 4, c, n=48, bev=1); M.cyl(15.5, 1.5, c2, at=(0, 0, 1.2), n=48, bev=.4)
    M.lathe([(11.8, 0), (11.9, .8), (10.6, 1.8), (10.2, 4), (9.6, 7), (7.8, 10.2), (5, 12.4), (2, 13.3), (.05, 13.5)], g, at=(0, 0, 3.9), n=48)
    for q, m, d in ((4.2, y, .5), (3.4, r, .9)):
        bm = bmesh.new(); V = [bm.verts.new(((q if i % 2 == 0 else q * .4) * math.cos(math.pi / 2 + i * math.pi / 5), 0, (q if i % 2 == 0 else q * .4) * math.sin(math.pi / 2 + i * math.pi / 5))) for i in range(10)]; F = bm.verts.new((0, -d, 0))
        for i in range(10): bm.faces.new((F, V[i], V[(i + 1) % 10]))
        M.add(bm, m, at=(0, -10.1, 10.2), rx=-.3, smooth=False)
    M.done()
