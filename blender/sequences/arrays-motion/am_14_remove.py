
c13 = coll("13 room-to-grow"); X0 = 1000.0 - 7.5
for k, (f, hgt, lab) in enumerate([(7831, 1.4, "4 MOVES"), (8263, 2.8, "8 MOVES")]):
    bx = X0 + (1 if k == 0 else 5)*0.75
    t = text(f"S13 cost label {lab}", lab, c13, size=0.3, loc=(bx, -4.6, 0.06 + hgt + 0.3), mat="Ochre Cost", font=FONT_BLACK, extrude=0.015)
    t.rotation_euler = (math.radians(60), 0, 0)
    kf(t, "scale", 1, (0.02,)*3, "CONSTANT"); pop(t, f, 1.0, 7)
finalize_shot("13 room-to-grow")
S = 8761; X = 1070.0; c = coll("14 remove")
L, R = X - 4.4, X + 4.4
cam = make_cam("14 remove", (X, -18.0, 8.4), (X, 0, 1.2), lens=45, fstop=6.0)
cam_key(cam, S, (X, -18.0, 8.4), (X, 0, 1.2), "SINE", "EASE_IN_OUT"); cam_key(cam, 9420, (X, -17.2, 8.1), (X, 0, 1.25))
# wipe in: a paper card slides down off the lens
w, wm, wem = matte(cam, "S14 wipe card")
wem.inputs[0].default_value = hexlin("#F3F1EA"); wm.node_tree.nodes["fade"].inputs[0].default_value = 1.0
kf(w, "location", S, (0, 0, -1.0), "EXPO", "EASE_IN_OUT"); kf(w, "location", S+10, (0, -1.7, -1.0))
card_window(w, S, S+10)
# beat 1 (swish down 8761): a divider wall drops between the two shelves
dv = box("S14 divider", (0.16, 1.6, 4.2), c, (X, 0, 2.1), "Blue Deep", bev=0.05)
kf(dv, "location", S, (X, 0, 9.0), "EXPO", "EASE_OUT"); kf(dv, "location", S+10, (X, 0, 2.1)); land(dv, S+10, 1.0, 6)
shL, pL, bL = shelf_set("S14 left", c, L)
shR, pR, bR = shelf_set("S14 right", c, R)
for sh in (shL, shR): sh.scale = (0.62, 0.62, 0.62)
for b_ in bL + bR:
    pass
# beat 2 (yank x2 8821): both first items: 3-frame anticipation down, then fly out with a spin
for b_ in (bL[0], bR[0]):
    x0 = b_.location.x
    kf(b_, "location", 8818, (x0, 0, 0), "QUAD", "EASE_OUT"); kf(b_, "location", 8821, (x0, 0, -0.15), "EXPO", "EASE_OUT"); kf(b_, "location", 8831, (x0 - 0.5, -1.0, 6.0))
    kf(b_, "rotation_euler", 8821, (0, 0, 0), "EXPO", "EASE_OUT"); kf(b_, "rotation_euler", 8831, (0, math.radians(200), 0))
    for o in [b_] + list(b_.children_recursive): vis(o, 1, 8832)
# beat 3 (pulse 8851): right: the empty slot pulses, a dashed ghost outline
gh = empty("S14 ghost slot", c, (slot_x(0), 0, 0.73), shR)
for k in range(8):
    zz = -0.66 + k*0.19
    for s_ in (-1, 1):
        box(f"S14 ghost dash {k} {s_:+d}", (0.05, 0.05, 0.11), c, (s_*0.42, -0.3, zz), "Brick Error", bev=0.015, parent=gh)
for k in range(4):
    xx = -0.33 + k*0.22
    for s_ in (-1, 1):
        box(f"S14 ghost dash h{k} {s_:+d}", (0.12, 0.05, 0.05), c, (xx, -0.3, s_*0.72), "Brick Error", bev=0.015, parent=gh)
kf(gh, "scale", 1, (0.02,)*3, "CONSTANT"); pop(gh, 8851, 1.0, 8, show=False)
for o in gh.children: vis(o, 8851)
for j, fr in enumerate(range(8866, 9421, 15)):
    s = 1.08 if j % 2 == 0 else 0.96
    kf(gh, "scale", fr, (s, s, s), "SINE", "EASE_IN_OUT")
# beat 4 (tick x5 8896): left: the other five shuffle left one slot each
for k in range(1, 6):
    b_ = bL[k]; f = 8896 + (k-1)*8
    x0, x1 = slot_x(k), slot_x(k-1)
    kf(b_, "location", f, (x0, 0, 0), "QUAD", "EASE_OUT"); kf(b_, "location", f+5, ((x0+x1)/2, 0, 0.6), "QUAD", "EASE_IN"); kf(b_, "location", f+10, (x1, 0, 0))
    land(b_, f+10, 1.0, 6)
    g = box(f"S14 left book ochre glow {k}", (0.86, 0.04, 1.5), c, (0, 0.3, 0.68), "Ochre Glow", bev=0.06, parent=b_)
    vis(g, f, f+12)
# beat 5 (pop x2 9061): labels and move counts
for side, xx, lab, cnt, m in (("left", L, "SHIFT LEFT", "5 MOVES", "Ochre Cost"), ("right", R, "LEAVE A GAP", "0 MOVES", "Sage Access")):
    ch = chip(f"S14 label {lab}", lab, c, (xx, 0.4, 2.85), size=0.36, mat="Paper White")
    popc(ch, 9061 + (0 if side == "left" else 4))
    cc = chip(f"S14 count {cnt} {side}", cnt, c, (xx, -0.9, -0.05), size=0.28, mat=m)
    cc.rotation_euler = (math.radians(-40), 0, 0)
    popc(cc, 9067 + (0 if side == "left" else 4))
hd = hud(cam, "S14 HUD sep", 0.5, 0.5, 12.0)
dot = text("S14 label separator", "·", c, size=0.6, loc=(0, 0, 0), parent=hd, extrude=0.02)
dot.location = (0, 0.0, 0); dot.scale = (0.02,)*3
# beat 6 (pop 9211): NOW YOU TRACK THE HOLES
ht = hud(cam, "S14 HUD type", 0.5, 0.13, 12.0)
h = headline("S14 head NOW YOU TRACK THE HOLES", [("NOW YOU TRACK THE", False), ("HOLES", True)], c, (0,0,0), size=0.42, parent=ht, hmat="Brick Error")
type_bar(h, "S14 head bar", 7.2, 0.42)
popc(h, 9211)
finalize_shot("14 remove")
