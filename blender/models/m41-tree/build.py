# One small pine for the map's forests (9 high): low in faces, thousands are drawn.
import os, sys, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../m41-kit")); import importlib, kit; importlib.reload(kit); from kit import *
PREVIEW = {"orbit": ([0, 0, 8], 25, 35, 80, 26)}
def build(_):
    M = Model(); t = mat('pine', '#33513f', .9); 
    for r, z, h in ((5.2, 1, 8), (4.2, 5.4, 7), (3, 9.6, 6.4)): M.cyl(r, h, t, at=(0, 0, z), r2=.1, n=7, bev=0, smooth=False)
    M.done()
