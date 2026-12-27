# A 1930s Soviet works: saw-tooth hall, boiler house, two tall brick chimneys; about 78 wide. Chimney tops at (-22, 8, 74), (-8, 8, 66).
import os, sys, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../m41-kit")); import importlib, kit; importlib.reload(kit); from kit import *
PREVIEW = {"orbit": ([0, 0, 26], 0, 45, 290, 28)}
def build(_):
    M = Model(); b = mat('brick', '#8f4a38', .8); b2 = mat('brick-dark', '#6d382c', .8); r = mat('roof', '#4a4f54', .6); s = mat('stone', '#b5ab9b', .75); lit = mat('lit', '#ffb257'); k = mat('iron', '#2b2f33', .5); f = mat('dark-glass', '#2a3036', .4)
    M.box(84, 58, 2, s, at=(0, 2, 0), bev=.5)
    for i in range(4):
        x = 2 + i * 11.2; M.prism([(x - 5.6, 2), (x + 5.6, 2), (x + 5.6, 17), (x - 5.2, 25), (x - 5.6, 17)], 34, b, at=(0, -2, 0), bev=.25); M.prism([(x - 5.7, 25.4), (x + 6.2, 16.7), (x + 6.2, 17.7), (x - 5.7, 26.6)], 36, r, at=(0, -2, 0), bev=.1)
        M.box(7, .6, 9, lit, at=(x, -19.3, 5), bev=0, name='lights')
        for q in (-1.2, 1.2): M.box(.6, .9, 9, k, at=(x + q * 1.0, -19.5, 5), bev=0)
        M.box(7.4, .9, .6, k, at=(x, -19.5, 9.5), bev=0)
    M.box(26, 30, 30, b2, at=(-22, -1, 2), bev=.6); M.box(28, 32, 2.4, s, at=(-22, -1, 32), bev=.6); windows(M, 22, 24, (-22, -16.2, 5), lit, 4, 3, (3.4, 5), .15, 4, f)
    M.box(9, 3, 8, k, at=(-22, -16.4, 2), bev=.4)
    for x, h in ((-22, 74), (-8, 66)):
        M.cyl(5.2, h, b, at=(x, 16, 0), r2=3.4, n=24, bev=0); M.cyl(4.2, 3, s, at=(x, 16, h - 2.6), n=24, bev=.5); M.cyl(4.1, 2, s, at=(x, 16, h * .72), n=24, bev=.3); M.box(13, 13, 9, b2, at=(x, 16, 2), bev=.5)
    M.cyl(6, 16, k, at=(34, 20, 2), n=24, bev=.8); M.cyl(6, 14, k, at=(20, 22, 2), n=24, bev=.8); M.cyl(1, 40, k, at=(-6, 12, 27), ry=math.pi / 2, n=10, bev=0)
    for i in range(5): M.box(4, 4, 3 + i % 2, s, at=(-34 + i * 5, -23, 2), bev=.4)
    M.done()
