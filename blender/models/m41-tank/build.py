# A medium German tank of 1941 (Panzer III / IV proportions), pointing to +x; hull and turret move apart. About 66 long.
import os, sys, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../m41-kit")); import importlib, kit; importlib.reload(kit); from kit import *
PREVIEW = {"orbit": ([0, 0, 12], 35, 35, 190, 30)}
def build(_):
    M = Model(); g = mat('steel', '#8b949b', .5); d = mat('steel-dark', '#59636c', .55); t = mat('track', '#2c2f33', .8); w = mat('wheel', '#757f87', .55); b = mat('tool', '#6b4a33', .7); wh = mat('mark', '#e6e6e0', .6); k = mat('mark-dark', '#23262a', .6)
    for s in (-1, 1):
        y = s * 14.5; pts = []; n = 10                                    # track: a loop round idler and sprocket
        for i in range(n + 1): a = math.pi / 2 + math.pi * i / n; pts.append((-25 + 6.2 * math.cos(a), 7.4 + 6.2 * math.sin(a)))
        for i in range(n + 1): a = -math.pi / 2 + math.pi * i / n; pts.append((25 + 6.2 * math.cos(a), 7.6 + 6.2 * math.sin(a)))
        M.prism(pts, 8.4, t, at=(0, y, 0), bev=.4)
        for i in range(19): M.box(1.2, 8.9, .7, d, at=(-24 + i * 2.7, y, 13.5), bev=0)
        for i in range(19): M.box(1.2, 8.9, .7, d, at=(-24 + i * 2.7, y, .7), bev=0)
        for i in range(6): M.cyl(4.1, 1.4, w, at=(-18 + i * 7.2, y + s * 4, 5), rx=-s * math.pi / 2, n=20, bev=.3); M.cyl(1.4, 2, d, at=(-18 + i * 7.2, y + s * 4, 5), rx=-s * math.pi / 2, n=12, bev=.2)
        for x in (-25, 25): M.cyl(5, 1.5, w, at=(x, y + s * 4, 7.5), rx=-s * math.pi / 2, n=14, bev=.3); M.cyl(1.8, 2.2, d, at=(x, y + s * 4, 7.5), rx=-s * math.pi / 2, n=10, bev=.2)
        M.box(63, 10, 1.1, g, at=(0, s * 14.8, 15), bev=.3); M.box(12, 6, 3.4, d, at=(-13, s * 15, 16), bev=.5); M.cyl(.6, 20, b, at=(2, s * 17, 16.8), ry=math.pi / 2, n=8, bev=0)
        M.cyl(1.5, 2, wh, at=(29, s * 13, 17.6), ry=math.pi / 2, n=12, bev=.2)
    M.box(56, 20, 9, g, at=(0, 0, 6), bev=1); M.prism([(-27, 14), (19, 14), (28, 14.6), (20, 17), (17, 22), (-21, 22), (-27, 17)], 25, g, bev=.6)
    M.box(1.4, 8, 1.6, k, at=(18.6, 5, 18.4), bev=.2); M.cyl(1.8, 1.4, d, at=(18.4, -5.5, 19.4), ry=math.pi / 2, n=14, bev=.3); M.cyl(.45, 5, k, at=(19, -5.5, 19.4), ry=math.pi / 2, n=8, bev=0)
    for i in range(5): M.box(1, 15, .7, d, at=(-25 + i * 1.9, 0, 21.8 if i > 2 else 20.6), bev=0)
    for s in (-1, 1): M.cyl(2, 10, d, at=(-29.5, s * 3 - 5, 14), rx=-math.pi / 2, n=14, bev=.4)
    T = 'turret'; M.prism([(-12, 22.4), (10.5, 22.4), (9, 31), (-10, 31.6)], 17, g, name=T, bev=1.1); M.cyl(9.6, 1.2, d, at=(0, 0, 21.8), n=32, bev=.3, name=T); M.box(7, 15, 5.6, d, at=(-13.5, 0, 24), bev=.8, name=T)
    M.cyl(4.6, 3.8, g, at=(-4.5, 0, 31.2), n=20, bev=.5, name=T); M.cyl(3.4, .8, d, at=(-4.5, 0, 34.8), n=20, bev=.2, name=T); M.box(3, 11, 6, d, at=(10.6, 0, 24), bev=1, name=T)
    M.cyl(2, 5, d, at=(11.5, 0, 27), ry=math.pi / 2, n=16, bev=.3, name=T); M.cyl(1.7, 11, g, at=(14, 0, 27), ry=math.pi / 2, n=16, bev=.3, name=T)
    for s in (-1, 1): M.box(4.6, .4, 4.6, wh, at=(-1, s * 8.35, 24.5), bev=0, name=T); M.box(3.8, .5, 1.1, k, at=(-1, s * 8.45, 26.2), bev=0, name=T); M.box(1.1, .5, 3.8, k, at=(-1, s * 8.45, 24.9), bev=0, name=T)
    M.done()
