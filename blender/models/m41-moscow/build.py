# Moscow in 1941, as one miniature 250 wide: the Kremlin's wall and Saviour Tower, St Basil's, the Ivan bell tower and gilt
# cathedral domes, the Great Palace, pre-war blocks behind. No building from after the war. 'lights' and 'star' are lit by the look.
import os, sys, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../m41-kit")); import importlib, kit; importlib.reload(kit); from kit import *
PREVIEW = {"orbit": ([0, 0, 40], 0, 47, 620, 28)}
def build(_):
    M = Model(); b = mat('kremlin', '#96402f', .75); bd = mat('kremlin-dark', '#74301f', .8); w = mat('white-stone', '#ded8cb', .7); y = mat('palace', '#d0b77c', .75); gr = mat('roof-green', '#3f6b59', .55); gold = mat('gold', '#d9a53c', .35); lit = mat('lit', '#ffb257'); star = mat('star', '#ff3a2a'); dk = mat('dark-glass', '#2d3238', .4); rf = mat('roof-grey', '#5b5f63', .65); pv = mat('paving', '#6f6a63', .9); tr = mat('pine', '#3c5444', .85); ir = mat('roof-rust', '#7c4b3a', .7)
    M.cyl(1, 2, pv, at=(0, 0, 0), bev=0)
    # wall with swallow-tail merlons, five towers
    def wall(x0, x1, yy):
        n = int(abs(x1 - x0) / 5); M.box(abs(x1 - x0), 5, 17, b, at=((x0 + x1) / 2, yy, 0), bev=.4); M.box(abs(x1 - x0), 6, 1.4, w, at=((x0 + x1) / 2, yy, 13), bev=.2)
        for i in range(n): xx = x0 + (i + .5) * (x1 - x0) / n; M.prism([(-1.5, 0), (1.5, 0), (1.5, 5), (0, 3.6), (-1.5, 5)], 2, b, at=(xx, yy - 1.4, 17), bev=.1)
    wall(-112, 8, -52); wall(30, 112, -52)
    def tower(x, yy, W, H, cap, tiers=1):
        M.box(W, W, H, b, at=(x, yy, 0), bev=.6); M.box(W + 2.4, W + 2.4, 2, w, at=(x, yy, H - 1), bev=.4)
        for s in (-1, 1): M.box(1.3, W + .8, H, w, at=(x + s * W * .46, yy, 0), bev=.2)
        z = H + 1
        for t in range(tiers): k = .72 - .2 * t; M.box(W * k, W * k, H * .24, b if t % 2 == 0 else w, at=(x, yy, z), bev=.4); z += H * .24; M.box(W * k + 1.6, W * k + 1.6, 1, w, at=(x, yy, z - .6), bev=.2)
        k = (.72 - .2 * (tiers - 1)); M.cyl(W * k * .68, cap, gr, at=(x, yy, z), r2=.5, n=8, bev=0, rz=math.pi / 8, smooth=False); M.box(2.2, .5, 3.6, lit, at=(x, yy - W / 2 - .2, H * .55), bev=0, name='lights'); return z + cap
    for x, W, H, c in ((-112, 17, 27, 20), (-62, 15, 25, 18), (64, 15, 25, 18), (112, 17, 27, 20)): tower(x, -52, W, H, c)
    top = tower(19, -53, 24, 50, 32, 2)                                        # the Saviour Tower with its clock
    M.cyl(7.2, 1, dk, at=(19, -65.1, 40), rx=math.pi / 2, n=32, bev=.2); M.cyl(6.2, 1.5, lit, at=(19, -65.1, 40), rx=math.pi / 2, n=32, bev=.2, name='lights')
    for a, l in ((.6, 5), (2.2, 3.6)): M.box(.8, .5, l, dk, at=(19, -67, 40), ry=a, bev=0)
    M.box(9, 1.2, 15, dk, at=(19, -65.2, 0), bev=.4)
    bm = bmesh.new(); P = []                                                     # the ruby star
    for i in range(10): a = math.pi / 2 + i * math.pi / 5; q = 7.4 if i % 2 == 0 else 3; P.append((q * math.cos(a), q * math.sin(a)))
    F, K = bm.verts.new((0, -1.8, 0)), bm.verts.new((0, 1.8, 0)); V = [bm.verts.new((x, 0, z)) for x, z in P]
    for i in range(10): bm.faces.new((F, V[i], V[(i + 1) % 10])); bm.faces.new((K, V[(i + 1) % 10], V[i]))
    M.add(bm, star, name='star', at=(19, -53, top + 5), smooth=False); M.cyl(.5, 6, gold, at=(19, -53, top - 2), n=8, bev=0)
    # St Basil's, in front of the wall
    on = [(.62, 0), (.95, .28), (1.02, .55), (.86, .95), (.5, 1.35), (.2, 1.7), (.07, 2.15), (.02, 2.5)]
    cols = [('dome-blue', '#3d7f9c', '#e4dfd0'), ('dome-green', '#4e8a56', '#d8b04a'), ('dome-red', '#b2473a', '#e0d9c6'), ('dome-gold', '#cf9a35', '#3c6b4c'), ('dome-teal', '#3b8f86', '#e3c65f')]
    M.box(62, 34, 8, b, at=(-38, -84, 0), bev=.7); M.box(64, 36, 1.4, w, at=(-38, -84, 7.6), bev=.4)
    for i in range(7): M.box(4.4, .6, 5, dk, at=(-62 + i * 8, -101.1, 1.2), bev=.3)
    spots = [(-38, -82, 9, 44), (-60, -88, 6.6, 22), (-16, -88, 6.6, 22), (-52, -74, 6, 29), (-24, -74, 6, 29), (-49, -95, 5.2, 15), (-27, -95, 5.2, 15), (-38, -97, 5, 19)]
    for i, (x, yy, r, h) in enumerate(spots):
        nm, c1, c2 = cols[i % 5]; m1 = mat(nm, c1, .45); m2 = mat(nm + '-b', c2, .5); M.cyl(r * .95, h * .5, b, at=(x, yy, 8), n=8, bev=.3, smooth=False); M.cyl(r * 1.08, 1.2, w, at=(x, yy, 8 + h * .5), n=8, bev=.3); M.cyl(r * .7, h * .5, w if i % 2 else b, at=(x, yy, 9 + h * .5), n=16, bev=.2); M.cyl(r * .82, 1, w, at=(x, yy, 8 + h), n=16, bev=.2)
        for a in range(8): M.box(.9, .5, h * .2, dk, at=(x + r * .71 * math.cos(a * math.pi / 4), yy + r * .71 * math.sin(a * math.pi / 4), 10 + h * .62), rz=a * math.pi / 4 + math.pi / 2, bev=0)
        if i == 0: M.cyl(6.6, 26, b, at=(x, yy, 9 + h), r2=1.6, n=8, bev=0, smooth=False); M.lathe([(q * 3.6, z * 3.6) for q, z in on], gold, at=(x, yy, 34 + h), n=20); M.cyl(.35, 6, gold, at=(x, yy, 42 + h), n=6, bev=0); continue
        prof = [(q * r, z * r) for q, z in on]
        M.lathe(prof, m1, at=(x, yy, 9 + h), n=48, rib=.07, ribs=8, twist=2.4 if i % 2 else 0)
        M.lathe([(q * .985, z) for q, z in prof], m2, at=(x, yy, 9 + h), n=48, rib=.07, ribs=8, twist=2.4 if i % 2 else 0, rz=math.pi / 8); M.cyl(.3, 4.5, gold, at=(x, yy, 9 + h + r * 2.4), n=6, bev=0)
    # inside the wall: the Great Palace, cathedrals, the Ivan bell tower
    M.box(86, 22, 27, y, at=(-64, -24, 0), bev=.5); M.hip(86, 22, 9, gr, at=(-64, -24, 27)); M.box(88, 24, 1.4, w, at=(-64, -24, 25.6), bev=.3); M.box(87, 23.4, 1, w, at=(-64, -24, 12.6), bev=.2); windows(M, 80, 22, (-64, -35.1, 3), lit, 12, 2, (2.8, 6.4), .25, 8, dk)
    for x, yy, r, h in ((-4, -26, 13, 24), (44, -22, 12, 22)):
        M.box(r * 2, r * 1.7, h, w, at=(x, yy, 0), bev=.6); M.box(r * 2 + 2, r * 1.7 + 2, 1.4, rf, at=(x, yy, h), bev=.3)
        for dx, dy, q in ((0, 0, 5.4), (-8, -6, 3.6), (8, -6, 3.6), (-8, 6, 3.6), (8, 6, 3.6)): M.cyl(q * .68, 9, w, at=(x + dx, yy + dy, h), n=16, bev=0); M.lathe([(a * q, z * q) for a, z in on], gold, at=(x + dx, yy + dy, h + 9), n=24)
        for q in (-.55, 0, .55): M.box(2, .5, 8, lit, at=(x + q * r, yy - r * .85 - .2, 9), bev=0, name='lights')
    M.cyl(8.5, 34, w, at=(22, -18, 0), n=8, bev=.5, smooth=False); M.cyl(9.4, 1.6, w, at=(22, -18, 34), n=8, bev=.3); M.cyl(7, 24, w, at=(22, -18, 35), n=8, bev=.4, smooth=False); M.cyl(7.8, 1.4, w, at=(22, -18, 59), n=8, bev=.3); M.cyl(5, 16, w, at=(22, -18, 60), n=16, bev=.3); M.lathe([(a * 6.6, z * 6.6) for a, z in on], gold, at=(22, -18, 76), n=32); M.cyl(.5, 8, gold, at=(22, -18, 91), n=6, bev=0)
    for z in (40, 64):
        for a in range(8): M.box(2, .6, 8, dk, at=(22 + (6.6 if z < 50 else 4.9) * math.cos(a * math.pi / 4 + math.pi / 8), -18 + (6.6 if z < 50 else 4.9) * math.sin(a * math.pi / 4 + math.pi / 8), z), rz=a * math.pi / 4 + math.pi / 8 + math.pi / 2, bev=0)
    M.box(58, 18, 22, y, at=(86, -26, 0), bev=.5); M.hip(58, 18, 8, gr, at=(86, -26, 22)); M.box(60, 20, 1.2, w, at=(86, -26, 21), bev=.3); windows(M, 54, 18, (86, -35.1, 3), lit, 9, 2, (2.4, 4.6), .3, 5, dk)
    # the city behind: pre-war blocks with pitched roofs, courtyards, chimneys
    R = random.Random(1941); wl = [mat('wall-a', '#b7a993', .8), mat('wall-b', '#9c8f80', .8), mat('wall-c', '#c4b8a8', .8), mat('wall-d', '#a88672', .8)]
    for row in range(4):
        x = -118 + row * 5
        while x < 112:
            W = R.uniform(18, 33); D = R.uniform(13, 17); H_ = R.uniform(20, 36) + row * 4; m = R.choice(wl); cx = x + W / 2; yy = 4 + row * 23
            M.box(W, D, H_, m, at=(cx, yy, 0), bev=.4); M.box(W + 1.4, D + 1.4, 1.3, wl[2], at=(cx, yy, H_ - .6), bev=.3); M.hip(W, D, R.uniform(4, 7), R.choice((rf, ir, gr, rf)), at=(cx, yy, H_ + .6), over=.6)
            windows(M, W * .9, H_ - 5, (cx, yy - D / 2 - .05, 2.5), lit, max(3, int(W / 5)), max(3, int(H_ / 6.4)), (1.9, 3), .5, int(cx * 7 + row), dk)
            for q in range(R.randint(1, 2)): M.box(2.2, 2.2, 6, ir, at=(cx + R.uniform(-.3, .3) * W, yy + 2, H_ + 3), bev=.2)
            x += W + R.uniform(2, 6)
    for i in range(46):
        x = R.uniform(-120, 120); yy = R.choice((-62, -44, -43, 93, 94)) + R.uniform(-2, 2)
        if -74 < x < -2 and yy < -55 or 6 < x < 32 and yy < -40: continue
        s = R.uniform(.7, 1.2); M.cyl(4 * s, 10 * s, tr, at=(x, yy, 1), r2=.3, n=8, bev=0); M.cyl(3 * s, 8 * s, tr, at=(x, yy, 6 * s), r2=.2, n=8, bev=0)
    M.done()
