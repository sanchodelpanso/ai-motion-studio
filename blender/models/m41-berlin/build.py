# The Brandenburg Gate (12 Doric columns in pairs, attic, quadriga, side lodges); 200 wide. 'lights' = the light between the columns.
import os, sys, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../m41-kit")); import importlib, kit; importlib.reload(kit); from kit import *
PREVIEW = {"orbit": ([0, 0, 45], 0, 40, 520, 28)}
def build(_):
    M = Model(); s = mat('sandstone', '#c2b496', .75); s2 = mat('sandstone-dark', '#a39678', .8); c = mat('copper', '#5d9486', .5); lit = mat('lit', '#ffb257'); p = mat('paving', '#8d8a82', .85)
    M.box(214, 78, 2, p, at=(0, 0, 0), bev=.6); M.box(140, 40, 2.4, s2, at=(0, 0, 2), bev=.5)
    for i in range(6):
        x = -60 + i * 24
        for y in (-14, 14):
            M.cyl(5.4, 2.4, s2, at=(x, y, 4.4), n=24, bev=.5); M.lathe([(4.5, 0), (4.5, 3), (4.2, 26), (3.8, 52), (4.2, 53)], s, at=(x, y, 6.6), n=48, rib=.035, ribs=12); M.cyl(4.3, 2.2, s, at=(x, y, 59.4), r2=5.8, n=24, bev=0); M.box(12.4, 10, 2.2, s, at=(x, y, 61.4), bev=.4)
        M.box(4.6, 24, 56, s2, at=(x, 0, 4.4), bev=.4)
    M.box(138, 40, 4, s, at=(0, 0, 63.4), bev=.5); M.box(136, 38, 5.4, s2, at=(0, 0, 67.2), bev=.3)
    for i in range(23): M.box(2.8, 39.4, 5, s, at=(-66 + i * 6, 0, 67.4), bev=.2)
    M.box(144, 45, 2.6, s, at=(0, 0, 72.4), bev=.7); M.box(118, 34, 11, s, at=(0, 0, 75), bev=.6); M.box(60, 32, 6, s2, at=(0, 0, 80), bev=.4); M.box(96, 30, 3, s, at=(0, 0, 86), bev=.4); M.box(58, 28, 6, s, at=(0, 0, 89), bev=.5); M.box(48, 24, 3, s, at=(0, 0, 95), bev=.4)
    for i in range(7): M.box(11, .8, 6, s2, at=(-48 + i * 16, -17.1, 77.4), bev=.2)
    for i in range(4):                                                         # the quadriga: four horses, chariot, Victory with her staff
        x = -13.5 + i * 9; y = -5; M.box(4.2, 11, 5.4, c, at=(x, y, 105), bev=1.6); M.box(2.8, 4.6, 8, c, at=(x, y - 5.6, 108), rx=.5, bev=1.1); M.box(2.4, 5.4, 2.8, c, at=(x, y - 9.4, 114), rx=-.35, bev=.8)
        for a in (-1.2, 1.2):
            for q in (-4, 4): M.cyl(.75, 7.6, c, at=(x + a, y + q, 98), n=8, bev=0)
    M.box(12, 9, 8, c, at=(0, 8, 99), bev=1.6)
    for a in (-7, 7): M.cyl(4.4, 1.2, c, at=(a - .6, 8, 102), ry=math.pi / 2, n=18, bev=.3)
    M.lathe([(3.4, 0), (2.2, 9), (2.6, 14), (1.2, 17), (1.8, 19), (1.2, 21)], c, at=(0, 8, 106), n=16); M.cyl(.6, 26, c, at=(4.4, 6, 106), n=8, bev=0); M.lathe([(.1, 0), (3, 1), (3, 2), (.1, 3)], c, at=(4.4, 6, 131), n=14)
    for s_ in (-1, 1): M.prism([(0, 12), (s_ * 8, 22), (s_ * 10, 10), (s_ * 4, 4)], 1.2, c, at=(0, 10, 106), bev=.3)
    for s_ in (-1, 1):
        x = s_ * 90; M.box(32, 44, 34, s, at=(x, -2, 2), bev=.5); M.box(35, 47, 3, s, at=(x, -2, 36), bev=.5); M.prism([(-17, 0), (17, 0), (0, 9)], 47, s2, at=(x, -2, 39), bev=.3)
        for a in (-11, 0, 11): M.cyl(2.2, 29, s, at=(x + a, -27, 4), n=18, bev=0)
        M.box(34, 8, 2, s2, at=(x, -27, 2), bev=.3); M.box(34, 8, 3, s, at=(x, -27, 33), bev=.4)
    for i in range(5): M.box(18, .6, 54, lit, at=(-48 + i * 24, 8, 5), bev=0, name='lights')
    M.done()
