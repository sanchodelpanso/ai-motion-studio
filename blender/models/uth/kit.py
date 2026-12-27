# Under the Hood, episode 1 (The Entire Backend, Explained by One Taxi Ride): the models, built in Blender through the
# project's Blender MCP server (node scripts/uth/blender-mcp.mjs build <name…>: empty scene → this file → make_<name>()
# → preview renders → the mesh library). Metres: 1 m here is 1000 mm in the world. A model stands on Z = 0; its front is
# −Y (the world's +z), +X is the world's +x. Materials are named for the look (library/looks3d/ceramic-drafting, SKIN):
# the look paints each by its name, so the colours here only serve Blender's own previews.
import bpy, bmesh, math
from mathutils import Matrix

PREVIEW = {
    "ceramic": (.84, .82, .76), "ceramic_deep": (.70, .68, .62), "stone": (.63, .60, .54), "stone_deep": (.50, .47, .42),
    "steel": (.07, .08, .10), "steel_light": (.52, .53, .54), "ink": (.012, .014, .018), "slate": (.15, .17, .20),
    "teal": (.013, .33, .25), "crimson_solid": (.69, .065, .065), "glass": (.80, .90, .88), "crimson": (.75, .08, .08),
    "crimson_core": (1, .12, .1), "screen": (.92, .90, .85),
}


def M(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*PREVIEW.get(name, (.8, .8, .8)), 1)
    b.inputs["Roughness"].default_value = .25 if name in ("glass", "crimson") else .55
    b.inputs["Metallic"].default_value = .6 if name.startswith("steel") else 0
    return m


def finish(ob, bevel=.003, seg=3):
    """Soft edges that catch the light, flat faces kept flat."""
    for p in ob.data.polygons:
        p.use_smooth = True
    if bevel:
        b = ob.modifiers.new("bevel", "BEVEL")
        b.width = bevel
        b.segments = seg
        b.limit_method = "ANGLE"
        b.angle_limit = math.radians(40)
    w = ob.modifiers.new("normals", "WEIGHTED_NORMAL")
    w.keep_sharp = False
    w.weight = 60
    return ob


def obj(name, bm, mat, bevel=.003, seg=3, loc=(0, 0, 0)):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(M(mat))
    ob.location = loc
    return finish(ob, bevel, seg) if bevel is not None else ob


def rrect(sx, sy, r, n=8):
    """A rounded rectangle's outline, centred."""
    r = max(1e-5, min(r, sx / 2 - 1e-5, sy / 2 - 1e-5))
    pts = []
    for cx, cy, a0 in ((sx / 2 - r, sy / 2 - r, 0), (-sx / 2 + r, sy / 2 - r, 90), (-sx / 2 + r, -sy / 2 + r, 180), (sx / 2 - r, -sy / 2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def circle(r, n=64):
    return [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def prism(name, pts, h, mat, loc=(0, 0, 0), bevel=.003, seg=3, stand=False):
    """An outline (x, y) raised h. stand: turned up to face −Y instead (the outline's y becomes z, h its thickness,
    centred on its thickness)."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, h))
    if stand:
        bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, -h / 2))
        bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.radians(90), 4, "X"), verts=bm.verts)
    return obj(name, bm, mat, bevel, seg, loc)


def rbox(name, sx, sy, sz, mat, loc=(0, 0, 0), r=.006, bevel=.003, seg=3):
    """A block sx × sy × sz standing on loc, its vertical corners rounded r, its rims bevelled."""
    return prism(name, rrect(sx, sy, r), sz, mat, loc, bevel, seg)


def cyl(name, r, h, mat, loc=(0, 0, 0), bevel=.002, seg=3, n=64):
    return prism(name, circle(r, n), h, mat, loc, bevel, seg)


def ball(name, r, mat, loc):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=r)
    return obj(name, bm, mat, 0, 1, loc)


def cut(ob, cutters):
    """Recesses: each cutter taken out of ob (before its bevel), the cutters removed."""
    for c in cutters:
        m = ob.modifiers.new("cut", "BOOLEAN")
        m.operation = "DIFFERENCE"
        m.object = c
        m.solver = "EXACT"
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    ob.modifiers.clear()
    ob.data = me
    for c in cutters:
        bpy.data.objects.remove(c, do_unlink=True)
    return ob


def raw_box(name, x0, x1, y0, y1, z0, z1, mat="ceramic"):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts)
    bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), verts=bm.verts)
    return obj(name, bm, mat, None)


# ── scene 1 and 20: the corner. The pavement's outer corner is the origin; the block lies behind it (−x, +y). ──
def make_corner():
    S, R, H = 2.4, .075, .02           # how far the block runs, the curb's corner, the curb's height
    W = .27                            # pavement width, wall to curb
    pts = [(-S, 0)] + [(-R + R * math.cos(math.radians(a)), R + R * math.sin(math.radians(a))) for a in range(-90, 1, 6)] + [(0, S), (-S, S)]
    prism("corner_pavement", pts, H, "ceramic", bevel=.006, seg=4)
    wall = raw_box("corner_building", -S, -W, W, S, H, 1.5)
    cutters = []
    # the ground floor's tall bays and the windows above, on both street faces (the −Y face and the +X face)
    for i in range(6):
        u = .2 + i * .37
        for (z0, z1, hw) in ((.13, .43, .105), (.62, .9, .085), (1.02, 1.3, .085)):
            if i == 1 and z0 < .2:
                z0 = .075                                    # a door: its bay runs down to the plinth
            cutters.append(raw_box(f"cut_a{i}{int(z0 * 100)}", -W - u - hw, -W - u + hw, W - .03, W + .024, z0, z1))
            cutters.append(raw_box(f"cut_b{i}{int(z0 * 100)}", -W - .024, -W + .03, W + u - hw, W + u + hw, z0, z1))
    cut(wall, cutters)
    finish(wall, .0035, 3)
    # the plinth and the ledge between the floors, a little proud of the wall
    for name, z0, z1, out in (("corner_plinth", H, .075, .014), ("corner_ledge", .49, .525, .02), ("corner_cornice", 1.38, 1.42, .02)):
        finish(raw_box(name, -S, -W + out, W - out, S, z0, z1), .004, 3)
    # the door's leaf, set back in its bay, a shade deeper
    finish(raw_box("corner_door", -W - .57 - .09, -W - .57 + .09, W + .016, W + .03, .075, .41, "ceramic_deep"), .002, 2)


# ── the riders' markers: 7103 is always square and dark, 4821 always round and teal. The sign faces −Y. ──
def _post(name):
    cyl(f"{name}_base", .02, .006, "ceramic", bevel=.002)
    cyl(f"{name}_pole", .0045, .112, "ceramic", bevel=0, n=24)


def make_marker_square():
    _post("marker_square")
    prism("marker_square_sign", rrect(.112, .092, .012), .016, "ink", loc=(0, 0, .104 + .046), bevel=.003, stand=True)


def make_marker_round():
    _post("marker_round")
    prism("marker_round_sign", circle(.053), .016, "teal", loc=(0, 0, .104 + .053), bevel=.003, stand=True)


# ── a phone standing on its foot, its screen (a plate the look prints on) facing −Y ──
def make_phone():
    prism("phone_body", rrect(.082, .168, .013), .010, "ink", loc=(0, 0, .084), bevel=.0025, stand=True)
    prism("phone_screen", rrect(.073, .159, .0085), .0012, "screen", loc=(0, -.005, .084), bevel=0, stand=True)


# ── tokens: a rider's request as it travels (square dark, round teal) ──
def make_token_square():
    rbox("token_square", .07, .07, .018, "ink", r=.011, bevel=.003)


def make_token_round():
    cyl("token_round", .037, .018, "teal", bevel=.003)


# ── scene 5: the one door (a reverse proxy): two leaves of frosted glass across the flow (the flow runs along +X) ──
def make_door():
    rbox("door_sill", .06, .47, .006, "steel_light", r=.003, bevel=.0015)
    rbox("door_leaf_a", .018, .225, .34, "glass", loc=(-.012, -.1, .006), r=.004, bevel=.003)
    rbox("door_leaf_b", .018, .225, .34, "glass", loc=(.012, .1, .006), r=.004, bevel=.003)
    rbox("door_handle_a", .008, .008, .07, "steel_light", loc=(-.026, -.02, .15), r=.003, bevel=.001)
    rbox("door_handle_b", .008, .008, .07, "steel_light", loc=(.026, .02, .15), r=.003, bevel=.001)


# ── a request card: a small ceramic tile the look prints on ──
def make_card():
    rbox("card", .105, .135, .012, "ceramic", r=.008, bevel=.003)


# ── the 429 barrier: a block of crimson glass lit from inside ──
def make_barrier():
    rbox("barrier_glass", .38, .15, .08, "crimson", r=.022, bevel=.009, seg=4)
    rbox("barrier_core", .30, .08, .012, "crimson_core", loc=(0, 0, .016), r=.006, bevel=.002)


# ── a bot: a small crimson robot, its visor facing −Y ──
def make_bot():
    for sx in (-1, 1):
        rbox(f"bot_leg_{'l' if sx < 0 else 'r'}", .010, .013, .010, "crimson_solid", loc=(sx * .009, 0, 0), r=.002, bevel=.001)
        rbox(f"bot_arm_{'l' if sx < 0 else 'r'}", .007, .010, .020, "crimson_solid", loc=(sx * .0225, 0, .014), r=.002, bevel=.001)
    rbox("bot_body", .036, .027, .028, "crimson_solid", loc=(0, 0, .009), r=.006, bevel=.002)
    rbox("bot_head", .029, .023, .020, "crimson_solid", loc=(0, 0, .039), r=.006, bevel=.002)
    prism("bot_visor", rrect(.021, .009, .003), .003, "ink", loc=(0, -.0115, .050), bevel=0, stand=True)
    cyl("bot_antenna", .0013, .012, "crimson_solid", loc=(0, 0, .058), bevel=0, n=12)
    ball("bot_bulb", .0042, "crimson_solid", (0, 0, .073))


# ── scene 17: a row of Postgres. A heavy slab the look prints the row on, on a darker foot ──
def make_pgrow():
    rbox("pgrow_foot", .72, .30, .014, "stone", r=.018, bevel=.003)
    rbox("pgrow_slab", .70, .28, .062, "ceramic", loc=(0, 0, .012), r=.016, bevel=.007, seg=4)


# the lock: a machined bar that closes across a row, its ends clamped down the slab's sides (the bar's foot is Z = 0)
def make_lockbar():
    rbox("lockbar_plate", .74, .074, .024, "steel_light", r=.006, bevel=.003)
    for sx in (-1, 1):
        rbox(f"lockbar_clamp_{'l' if sx < 0 else 'r'}", .028, .084, .084, "steel", loc=(sx * .368, 0, -.058), r=.005, bevel=.003)


# the rule of the rides: a rail of crimson glass (UNIQUE INDEX), lit from inside
def make_rail():
    rbox("rail_glass", .72, .062, .046, "crimson", r=.014, bevel=.007, seg=4)
    rbox("rail_core", .66, .028, .008, "crimson_core", loc=(0, 0, .012), r=.003, bevel=.001)


# ════ the other seventeen scenes (2026-12-03) ════
def join(name, mat="ceramic"):
    """Every mesh of the scene made one object (a thing the look instances many times)."""
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    obs = [o for o in bpy.context.scene.collection.objects if o.type == "MESH"]
    for o in obs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        me.transform(o.matrix_world)
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    for o in obs:
        bpy.data.objects.remove(o, do_unlink=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(M(mat))
    for p in ob.data.polygons:
        p.use_smooth = True
    w = ob.modifiers.new("normals", "WEIGHTED_NORMAL")
    w.keep_sharp = False
    w.weight = 60
    return ob


def side(s):
    return "l" if s < 0 else "r"


# ── scene 2: Flexcoin. The ledger row (a tray of frosted glass), a coin, the shutter that closes the bank ──
def make_tray():
    rbox("tray", .56, .17, .02, "glass", r=.022, bevel=.006, seg=4)


def make_coin():
    cyl("coin", .027, .0085, "ceramic", bevel=.002)
    join("coin")


def make_shutter():
    wd, hh = .64, .30
    rbox("shutter_box", wd + .07, .11, .08, "stone", loc=(0, 0, hh), r=.01, bevel=.004)
    for sx in (-1, 1):
        rbox(f"shutter_rail_{side(sx)}", .026, .05, hh, "stone", loc=(sx * (wd / 2 + .013), 0, 0), r=.004, bevel=.002)
    for i in range(12):
        rbox(f"shutter_slat_{i:02d}", wd, .016, .0235, "stone", loc=(0, 0, i * .025), r=.003, bevel=.004)


def make_paper():
    rbox("paper", .32, .23, .0016, "screen", r=.003, bevel=.0005)


# ── scene 6: the auth gate (a slab of frosted glass lying across the flow, which runs from −Y to +Y) and its padlock ──
def make_gate():
    rbox("gate_glass", .66, .25, .05, "glass", r=.07, bevel=.012, seg=4)
    for i in (-1, 0, 1):
        rbox(f"gate_slot_{i + 1}", .13, .012, .010, "steel_light", loc=(i * .228, -.126, .02), r=.002, bevel=.001)


def make_padlock():
    rbox("padlock_body", .08, .036, .062, "crimson", r=.012, bevel=.005, seg=4)
    ro, ri = .028, .016
    pts = [(ro * math.cos(math.radians(a)), .014 + ro * math.sin(math.radians(a))) for a in range(0, 181, 12)] + [(-ro, 0), (-ri, 0)]
    pts += [(ri * math.cos(math.radians(a)), .014 + ri * math.sin(math.radians(a))) for a in range(180, -1, -12)] + [(ri, 0), (ro, 0)]
    prism("padlock_shackle", pts, .012, "crimson", loc=(0, 0, .058), bevel=.003, stand=True)


# ── scene 7: the code: a cube of ceramic, four lamp sockets down its +X face ──
def make_cube():
    rbox("cube_body", .30, .30, .30, "ceramic", r=.035, bevel=.012, seg=4)
    for i in range(4):
        o = prism(f"cube_lamp_{i}", circle(.012, 32), .004, "steel_light", loc=(.1505, .085, .232 - i * .056), bevel=.001, stand=True)
        o.rotation_euler = (0, 0, math.radians(90))


# ── scene 8: Postgres: a heavy block of stone on a darker foot ──
def make_pgblock():
    rbox("pgblock_foot", .68, .50, .02, "stone_deep", r=.02, bevel=.004)
    rbox("pgblock_body", .64, .46, .25, "stone", loc=(0, 0, .02), r=.022, bevel=.010, seg=4)


# ── Redis / Valkey: a rack of frosted glass with five slots; a slab of it; a slot's chip ──
def make_rack():
    rbox("rack_shell", .21, .21, .39, "glass", r=.03, bevel=.008, seg=4)
    for i in range(5):
        rbox(f"rack_slot_{i}", .15, .15, .03, "steel_light", loc=(0, 0, .04 + i * .066), r=.01, bevel=.003)


def make_rslab():
    rbox("rslab_glass", .38, .31, .10, "glass", r=.045, bevel=.014, seg=4)


def make_chip():
    rbox("chip", .25, .09, .022, "teal_glass", r=.012, bevel=.004)


# ── scene 9: what has to last: a bolted shelf of stone and steel, and a block that stands on it ──
def make_shelf():
    for k, z in enumerate((0, .20)):
        rbox(f"shelf_plate_{k}", .52, .25, .022, "stone", loc=(0, 0, z), r=.008, bevel=.004)
    for sx in (-1, 1):
        for sy in (-1, 1):
            n = f"{side(sx)}{side(sy)}"
            cyl(f"shelf_rod_{n}", .008, .235, "steel", loc=(sx * .225, sy * .092, .0), bevel=0, n=20)
            cyl(f"shelf_nut_{n}", .017, .013, "steel", loc=(sx * .225, sy * .092, .222), bevel=.002, n=6)


def make_brick():
    rbox("brick", .17, .14, .12, "ceramic", r=.012, bevel=.006, seg=4)


# ── scenes 12 and 13: the hall inside the code's box (open at the top, a door in each end wall); an errand's tile ──
def make_hall():
    w, d, h, t = .96, .66, .13, .024
    rbox("hall_floor", w, d, .012, "ceramic", r=.012, bevel=.004)
    for sy in (-1, 1):
        finish(raw_box(f"hall_wall_{'s' if sy < 0 else 'n'}", -w / 2, w / 2, sy * (d / 2 - t / 2) - t / 2, sy * (d / 2 - t / 2) + t / 2, .01, h), .004, 3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            y0, y1 = (.10, d / 2 - t) if sy > 0 else (-d / 2 + t, -.10)
            finish(raw_box(f"hall_end_{side(sx)}{side(sy)}", sx * (w / 2 - t / 2) - t / 2, sx * (w / 2 - t / 2) + t / 2, y0, y1, .01, h), .004, 3)


# the same hall with a way out in its long wall (scene 13: the line leaves by it), and the piece of wall that closes it
def make_hall3():
    w, d, h, t, g = .96, .66, .13, .024, .10
    rbox("hall_floor", w, d, .012, "ceramic", r=.012, bevel=.004)
    finish(raw_box("hall_wall_n", -w / 2, w / 2, d / 2 - t, d / 2, .01, h), .004, 3)
    for sx in (-1, 1):
        x0, x1 = (g, w / 2) if sx > 0 else (-w / 2, -g)
        finish(raw_box(f"hall_wall_s{side(sx)}", x0, x1, -d / 2, -d / 2 + t, .01, h), .004, 3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            y0, y1 = (.10, d / 2 - t) if sy > 0 else (-d / 2 + t, -.10)
            finish(raw_box(f"hall_end_{side(sx)}{side(sy)}", sx * (w / 2 - t / 2) - t / 2, sx * (w / 2 - t / 2) + t / 2, y0, y1, .01, h), .004, 3)


def make_plug():
    finish(raw_box("plug", -.0995, .0995, -.012, .012, .01, .13), .004, 3)


def make_tile():
    rbox("tile_foot", .07, .034, .008, "ceramic_deep", r=.004, bevel=.002)
    prism("tile", rrect(.11, .11, .016), .014, "ceramic", loc=(0, 0, .055 + .006), bevel=.004, stand=True)


# ── scene 13: the line: a long tray of frosted glass (along +X), a job slip that stands in it, a worker ──
def make_qtray():
    rbox("qtray_base", 1.20, .15, .014, "glass", r=.012, bevel=.004)
    for sy in (-1, 1):
        rbox(f"qtray_lip_{side(sy)}", 1.20, .014, .052, "glass", loc=(0, sy * .068, .012), r=.005, bevel=.003)


def make_slip():
    prism("slip", rrect(.07, .088, .006), .005, "ceramic", loc=(0, 0, .044), bevel=.0015, stand=True)
    join("slip")


def make_worker():
    rbox("worker_body", .10, .085, .07, "ceramic", r=.014, bevel=.006, seg=4)
    rbox("worker_head", .07, .06, .045, "ceramic", loc=(0, .005, .07), r=.012, bevel=.005, seg=4)
    prism("worker_eye", rrect(.042, .012, .004), .003, "ink", loc=(0, -.0255, .095), bevel=0, stand=True)
    rbox("worker_arm", .016, .075, .012, "ceramic_deep", loc=(0, -.072, .03), r=.003, bevel=.002)
    for sx in (-1, 1):
        rbox(f"worker_jaw_{side(sx)}", .008, .022, .03, "steel", loc=(sx * .014, -.108, .012), r=.002, bevel=.001)


# ── plates the look prints on: a counter's plaque, a strip's bar ──
def make_plaque():
    rbox("plaque", .20, .12, .03, "ceramic", r=.012, bevel=.005)


def make_bar():
    rbox("bar", .40, .085, .014, "ceramic", r=.01, bevel=.004)


# ── scene 18: a cell mast; a server's queue (plates of frosted glass) ──
def make_mast():
    cyl("mast_base", .036, .008, "ceramic_deep", bevel=.002)
    cyl("mast_pole", .007, .27, "ceramic", bevel=0, n=20)
    for k, z in enumerate((.19, .235)):
        for a in (0, 120, 240):
            ang = math.radians(a + k * 60)
            o = rbox(f"mast_panel_{k}{a}", .007, .02, .042, "ceramic", loc=(.017 * math.cos(ang), .017 * math.sin(ang), z), r=.002, bevel=.001)
            o.rotation_euler = (0, 0, ang)


def make_plates():
    for i in range(6):
        rbox(f"plates_{i}", .007, .12, .12, "glass", loc=(i * .02 - .05, 0, 0), r=.003, bevel=.002)


# ── scene 19: what it runs on: a container (one mesh, instanced), a building (one mesh), the belt's gate, the wall of traces ──
def make_container():
    rbox("container_body", .19, .08, .085, "ceramic", r=.005, bevel=.003)
    for i in range(9):
        rbox(f"container_rib_{i}", .007, .086, .066, "ceramic", loc=(-.08 + i * .02, 0, .009), r=.001, bevel=.0015)
    join("container")


def make_block():
    w, d, h = .36, .30, .30
    wall = raw_box("block", -w / 2, w / 2, -d / 2, d / 2, 0, h)
    cutters = []
    for r in range(3):
        z0 = .045 + r * .085
        for i in range(5):
            u = -w / 2 + .045 + i * (w - .09) / 4
            cutters.append(raw_box(f"c_a{r}{i}", u - .018, u + .018, -d / 2 - .01, -d / 2 + .012, z0, z0 + .05))
        for i in range(4):
            v = -d / 2 + .05 + i * (d - .1) / 3
            cutters.append(raw_box(f"c_b{r}{i}", w / 2 - .012, w / 2 + .01, v - .018, v + .018, z0, z0 + .05))
    cut(wall, cutters)
    finish(wall, .003, 3)
    finish(raw_box("block_roof", -w / 2 + .03, w / 2 - .03, -d / 2 + .03, d / 2 - .03, h, h + .012), .003, 2)
    finish(raw_box("block_unit", -.09, .0, -.06, .02, h + .012, h + .04), .003, 2)
    join("block")


def make_tick():
    rbox("tick_foot", .12, .04, .008, "steel_light", r=.004, bevel=.002)
    prism("tick_pane", rrect(.10, .12, .014), .010, "teal_glass", loc=(0, 0, .008 + .06), bevel=.003, stand=True)


def make_tracewall():
    rbox("tracewall_foot", .86, .05, .012, "steel_light", r=.004, bevel=.002)
    prism("tracewall_pane", rrect(.84, .34, .014), .012, "glass", loc=(0, 0, .012 + .17), bevel=.003, stand=True)


# ── a request as it travels: a card wider than tall, the look prints on it (scenes 4, 6, 14) ──
def make_ticket():
    rbox("ticket", .17, .11, .010, "ceramic", r=.009, bevel=.003)
