# A Soviet goods train: steam engine, tender, three wagons; engine to +x, 92 long. 'lamps' is lit by the look.
import os, sys, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../m41-kit")); import importlib, kit; importlib.reload(kit); from kit import *
PREVIEW = {"orbit": ([0, 0, 6], 30, 35, 200, 28)}
def build(_):
    M = Model(); k = mat('iron', '#23282b', .45); r = mat('wheel-red', '#a8352a', .55); g = mat('engine-green', '#2f5145', .5); w = mat('wagon', '#7a4636', .7); w2 = mat('wagon-grey', '#6d6f6c', .7); lit = mat('lit', '#ffb257'); c = mat('coal', '#15171a', .9); tp = mat('tarp', '#7d7a5d', .85)
    def wheels(x0, n, gap, R): 
        for i in range(n):
            for s in (-1, 1): M.cyl(R, 1, r, at=(x0 + i * gap, s * 4.4, R), rx=-s * math.pi / 2, n=14, bev=.2)
    wheels(27, 5, 3.9, 2.1); M.box(25, 8, 1.6, k, at=(34, 0, 3.6), bev=.3); M.cyl(3.7, 19, g, at=(25.5, 0, 8.6), ry=math.pi / 2, n=24, bev=.5); M.cyl(3.9, 1.6, k, at=(44, 0, 8.6), ry=math.pi / 2, n=24, bev=.4)
    for x in (29, 34, 39): M.cyl(3.85, .5, k, at=(x, 0, 8.6), ry=math.pi / 2, n=24, bev=0)
    M.cyl(1.25, 4, k, at=(41.5, 0, 11.6), r2=1.7, n=14, bev=0); M.cyl(1.4, 2, k, at=(35.5, 0, 11.6), n=14, bev=.5); M.cyl(1.2, 1.8, k, at=(31, 0, 11.7), n=14, bev=.5); M.box(7.5, 8.6, 9.5, g, at=(22.6, 0, 4.4), bev=.4); M.box(9, 9.8, 1, k, at=(22.6, 0, 13.8), bev=.4); M.box(2.4, 9.4, 2, r, at=(47, 0, 3.2), bev=.4)
    M.cyl(1.4, .9, lit, at=(45.4, 0, 11.2), ry=math.pi / 2, n=14, bev=.2, name='lamps')
    for s in (-1, 1): M.box(3, .5, 2.6, lit, at=(22.6, s * 4.3, 9.6), bev=0, name='lamps')
    wheels(10, 4, 3.2, 1.6); M.box(14, 8, 6.4, g, at=(14.6, 0, 3), bev=.4); M.box(11.5, 6.4, 1.8, c, at=(14.6, 0, 9), bev=.7)
    for i, (x, m) in enumerate(((-3.5, w), (-21, tp), (-38.5, w))):
        wheels(x - 5, 2, 10, 1.6); M.box(15.5, 8, 1, k, at=(x, 0, 3), bev=.2)
        if m is tp: M.box(15, 7.6, 3, w2, at=(x, 0, 3.8), bev=.3); M.cyl(3.6, 14, tp, at=(x - 7, 0, 7), ry=math.pi / 2, n=16, bev=.6)
        else:
            M.box(15, 7.8, 8, m, at=(x, 0, 3.8), bev=.3); M.cyl(4.1, 15.4, k, at=(x - 7.7, 0, 9.6), ry=math.pi / 2, n=20, bev=.2)
            for s in (-1, 1): M.box(4.6, .5, 6.4, w2, at=(x, s * 4, 4.4), bev=.1)
        for s in (-1, 1): M.box(1.8, .5, 1.5, lit, at=(x + 5.4, s * 4.05, 8.4), bev=0, name='lamps')
    M.done()
