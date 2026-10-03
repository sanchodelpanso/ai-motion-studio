"""Shot 01: Guessing the next word. A slate clay monitor on a chunky stand holds 'the cat sat on the' as raised
cream tiles with an empty slot whose caret blinks. Five candidate pills pop up on the floor in front, clay bars
growing out of them with live percentages; the tallest, 'mat', turns hero orange, and its pill becomes a tile
that hops up into the empty slot. A small mascot watches from the left. Front-on orthographic camera, slow drift.
"""
from mathutils import Matrix

S = Vector(STATIONS[1])
c = sh.coll

B0, B1, B2, B3 = sh.beat(1), sh.beat(2), sh.beat(3), sh.beat(4)


def at(x, y, z):
    return (S.x + x, S.y + y, S.z + z)


def show(ob, f, on=True):
    """Key an object and its children shown/hidden from frame f (constant keys)."""
    for o in [ob] + list(ob.children_recursive):
        kf(o, "hide_render", f, not on, "CONSTANT")
        kf(o, "hide_viewport", f, not on, "CONSTANT")


# ---- the monitor: a slate clay card on a stem and a foot -----------------------------------------------------
CARD_Y, CARD_Z = 0.9, 3.25
CW, CD, CH = 6.5, 0.36, 1.2
monitor = card("01 monitor", c, size=(CW, CD, CH), loc=at(0, CARD_Y, CARD_Z), mat="slate")
# two slim legs in the gaps between the candidate pills, so nothing stands behind a label
for side in (-1, 1):
    lx = side * 1.95
    box("01 monitor leg %d" % side, (0.2, 0.2, CARD_Z - 0.3), c, at(lx, CARD_Y + 0.12, (CARD_Z - 0.3) / 2 + 0.06),
        "slate", bev=0.08)
    box("01 monitor foot %d" % side, (0.5, 0.9, 0.14), c, at(lx, CARD_Y + 0.1, 0.07), "slate", bev=0.06)
    pool("01 monitor pool %d" % side, c, radius=0.6, loc=at(lx, CARD_Y + 0.1, 0))

# the sentence: five cream tiles and an empty inset slot
TW, GAP = 0.88, 0.13
FRONT = CARD_Y - CD / 2
xs = [-(6 * TW + 5 * GAP) / 2 + TW / 2 + i * (TW + GAP) for i in range(6)]
words = ["the", "cat", "sat", "on", "the"]
tiles = []
for i, w in enumerate(words):
    t = word_tile("01 tile %d %s" % (i + 1, w), w, c, loc=at(xs[i], FRONT - 0.05, CARD_Z), size=0.3,
                  mat="card", tmat="near", width=TW, depth=0.16)
    tiles.append(t)
SLOT = at(xs[5], FRONT - 0.05, CARD_Z)
slot = box("01 slot", (TW, 0.06, 0.576), c, at(xs[5], FRONT - 0.005, CARD_Z), "warm2", bev=0.1)
caret = box("01 caret", (0.05, 0.05, 0.3), c, at(xs[5] - 0.2, FRONT - 0.04, CARD_Z), "near", bev=0.024)
# the end of the sentence blinks until the answer arrives
f = B0
on = True
while f < B3 + 14:
    show(caret, f, on)
    on = not on
    f += 12
show(caret, B3 + 14, False)

# ---- the question: a label chip hung on the stem --------------------------------------------------------------
q = tag("01 next token", "NEXT TOKEN?", c, loc=at(0, CARD_Y - 0.12, 2.3), size=0.2)
for side in (-1, 1):   # two short clay hangers tie the chip to the card's lower edge
    box("01 next token hanger %d" % side, (0.05, 0.05, 0.2), c, (side * 0.5, 0.06, 0.28), "near", bev=0.02,
        parent=q)
pop(q, B1)

# ---- the candidates: five pills on the floor, clay bars growing out of them ------------------------------------
ROW_Y = -1.5
names = ["mat", "floor", "sofa", "roof", "moon"]
final = [62, 16, 11, 7, 4]
px = [-2.6, -1.3, 0.0, 1.3, 2.6]
PILL_H, PILL_L = 0.34, 1.0
BAR_W, BAR_D = 0.56, 0.34
G0, G1 = B1 + 8, B2 - 4          # the bars grow between these frames


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def height(p):
    return 0.07 + p * 0.022


def make_pill(i, mat, tmat):
    p = pill("01 pill %s %s" % (names[i], mat), c, length=PILL_L, height=PILL_H, depth=0.42,
             loc=at(px[i], ROW_Y, PILL_H / 2), mat=mat)
    lab = text("01 pill %s %s text" % (names[i], mat), names[i], c, size=0.2, loc=(0, -0.215, -0.005),
               mat=tmat, font="mono", extrude=0.012, parent=p)
    return p


def make_bar(i, mat):
    b = box("01 bar %s %s" % (names[i], mat), (BAR_W, BAR_D, 1.0), c, (0, 0, 0), mat, bev=0.16)
    b.data = b.data.copy()   # box() shares meshes by size: move the bar's own copy onto its base
    b.data.transform(Matrix.Translation((0, 0, 0.5)))
    b.location = at(px[i], ROW_Y, PILL_H - 0.02)
    return b


bars = {}
for i, n in enumerate(names):
    fi = B1 + i * MOTION.stagger
    p = make_pill(i, "warm", "near")
    pop(p, fi)
    pool("01 pill pool %s" % n, c, radius=0.66, loc=(0, 0, -PILL_H / 2), parent=p)
    bl = [make_bar(i, "warm")]
    if i == 0:
        bl.append(make_bar(i, "hero"))
        hero_pill = make_pill(i, "hero", "type")
        grey_pill = p
    # the bar grows in steps that the percentage label counts along
    start = G0 + i * MOTION.stagger
    steps = list(range(start, G1 + 1, 3))
    if steps[-1] != G1:
        steps.append(G1)
    labels = []
    prev = None
    for k, fr in enumerate(steps):
        pct = final[i] * smooth((fr - start) / float(G1 - start))
        h = height(pct)
        for b in bl:
            kf(b, "scale", fr, (1.0, 1.0, h), "LINEAR")
        val = int(round(pct))
        if val != prev:
            for mat_l in (["slate", "hero"] if i == 0 else ["slate"]):
                lt = text("01 pct %s %02d %s" % (n, k, mat_l), "%d%%" % val, c, size=0.19,
                          loc=at(px[i], ROW_Y, PILL_H + h + 0.2), mat=mat_l, font="mono", extrude=0.01)
                labels.append((fr, lt, mat_l))
            prev = val
        else:
            for (_, lt, _m) in labels[-(2 if i == 0 else 1):]:
                pass
        # every live label rides on the bar's top
        for (_, lt, _m) in labels[-(2 if i == 0 else 1):]:
            kf(lt, "location.z", fr, S.z + PILL_H + h + 0.2, "LINEAR")
    # before growing, the bar is a nub that pops with its pill
    for b in bl:
        kf(b, "scale", fi - 1, (0.0, 0.0, 0.0), "CONSTANT")
        kf(b, "scale", fi + 3, (1.0, 1.0, height(0)), "BEZIER")
    # show each value until the next one
    groups = {}
    for (fr, lt, m) in labels:
        groups.setdefault(m, []).append((fr, lt))
    for m, seq in groups.items():
        for k, (fr, lt) in enumerate(seq):
            f_on = fi + 4 if k == 0 else fr
            f_off = seq[k + 1][0] if k + 1 < len(seq) else None
            if i == 0 and k + 1 == len(seq):
                f_off = B2 if m == "slate" else None
                if m == "hero":
                    f_on = B2
            if i == 0 and m == "hero" and k + 1 < len(seq):
                show(lt, B0, False)
                continue
            show(lt, B0, False)
            show(lt, f_on, True)
            if f_off:
                show(lt, f_off, False)
    bars[n] = bl

# ---- beat 3: 'mat' turns hero orange -------------------------------------------------------------------------
grey_bar, hero_bar = bars["mat"]
show(hero_bar, B0, False)
show(hero_bar, B2, True)
show(grey_bar, B0, True)
show(grey_bar, B2, False)
for ax in (0, 1):
    kf(hero_bar, "scale[%d]" % ax, B2, 1.0)
    kf(hero_bar, "scale[%d]" % ax, B2 + 4, 1.16, "BEZIER", "EASE_OUT")
    kf(hero_bar, "scale[%d]" % ax, B2 + 12, 1.0, "BEZIER", "EASE_IN_OUT")
show(hero_pill, B0, False)
show(hero_pill, B2, True)
show(grey_pill, B1, True)
show(grey_pill, B2, False)
land(hero_pill, B2 + 1)

# ---- beat 4: the 'mat' pill becomes a tile and hops up into the sentence -----------------------------------------
mat_tile = word_tile("01 tile 6 mat", "mat", c, loc=at(px[0], ROW_Y, PILL_H / 2 + 0.07), size=0.3, mat="hero",
                     tmat="type", width=TW, depth=0.16)
show(mat_tile, B0, False)
show(mat_tile, B3, True)
show(hero_pill, B3, False)
kf(mat_tile, "scale", B3, (1.12, 1.0, 0.72))
kf(mat_tile, "scale", B3 + 4, (0.92, 1.0, 1.12), "BEZIER", "EASE_OUT")
kf(mat_tile, "scale", B3 + 12, (1.0, 1.0, 1.0), "BEZIER", "EASE_IN_OUT")
hop(mat_tile, B3 + 2, B3 + 18, SLOT, height=1.1)
# the sentence nods as the word lands
for k, t in enumerate(tiles):
    kf(t, "location.z", B3 + 18 + k, t.location.z)
    kf(t, "location.z", B3 + 21 + k, t.location.z + 0.06, "BEZIER", "EASE_OUT")
    kf(t, "location.z", B3 + 27 + k, t.location.z, "BEZIER", "EASE_IN_OUT")

# ---- the mascot watches ----------------------------------------------------------------------------------------
m = mascot("01 mascot", c, loc=at(-3.95, ROW_Y + 0.1, 0), mat="hero")
eyes = bpy.data.objects[m["eyes"]]
glance(m, B1, B1 + 8, dx=0.05, dz=-0.02)
glance(m, B2 - 2, B2 + 4, dx=0.07, dz=0.03)
glance(m, B3 + 2, B3 + 14, dx=0.06, dz=0.08)
blink(eyes, sh.t(0.9))
blink(eyes, B3 - 8)
hop(m, B3 + 22, B3 + 34, at(-3.95, ROW_Y + 0.1, 0), height=0.45)

# ---- camera: front-on, orthographic, a slow push and a lift toward the answer ----------------------------------
cam = clay_cam(sh, at(-0.4, 0.0, 1.85), scale=9.4, tilt=7.0, distance=40.0, fstop=8.0)
kf(cam.data, "ortho_scale", sh.start, 9.4)
kf(cam.data, "ortho_scale", sh.end, 9.05, "BEZIER", "EASE_IN_OUT")

confine(sh)
