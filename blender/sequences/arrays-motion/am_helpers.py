
import bpy, bmesh, math, mathutils, random
from mathutils import Vector, Euler
scene = bpy.context.scene
FPS = scene.render.fps
P = 1.0
def at(start, s): return start + round(s*FPS)
def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name); scene.collection.children.link(c)
    return c
def curves_of(action):
    curves = getattr(action, "fcurves", None)
    if curves is not None: return list(curves)
    return [fc for layer in action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
def kf(t, path, frame, value=None, interp="BEZIER", ease="AUTO", index=-1):
    if value is not None:
        if index >= 0: getattr(t, path)[index] = value
        else: setattr(t, path, value)
    t.keyframe_insert(path, frame=frame, index=index)
    idb = t.id_data
    act = idb.animation_data.action
    full = t.path_from_id(path) if t != idb else path
    for fc in curves_of(act):
        if fc.data_path == full and (index < 0 or fc.array_index == index):
            for kp in fc.keyframe_points:
                if abs(kp.co.x - frame) < 0.01:
                    kp.interpolation = interp
                    if ease != "AUTO": kp.easing = ease
def vis(ob, f_on, f_off=None):
    """render/viewport visibility window, CONSTANT keys"""
    for p in ("hide_render", "hide_viewport"):
        if f_on > 1: kf(ob, p, 1, True, "CONSTANT")
        kf(ob, p, f_on, False, "CONSTANT")
        if f_off is not None: kf(ob, p, f_off, True, "CONSTANT")
def s3(s): return tuple(s) if isinstance(s,(tuple,list,Vector)) else (s,s,s)
def pop(ob, f, s=1.0, length=8, show=True):
    """Pop: 0 -> 110 -> 100% over 8 frames; hidden before it"""
    S = s3(s)
    kf(ob, "scale", f, tuple(v*0.02 for v in S), "SINE", "EASE_OUT")
    kf(ob, "scale", f+round(length*0.6), tuple(v*1.1 for v in S), "SINE", "EASE_IN_OUT")
    kf(ob, "scale", f+length, S)
    if show: vis(ob, f)
def unpop(ob, f, s=1.0, length=6):
    S = s3(s)
    kf(ob, "scale", f, S, "BACK", "EASE_IN")
    kf(ob, "scale", f+length, tuple(v*0.02 for v in S), "CONSTANT")
    for p in ("hide_render", "hide_viewport"): kf(ob, p, f+length, True, "CONSTANT")
def slam(ob, f, s=1.0):
    S = s3(s)
    kf(ob, "scale", f, tuple(v*1.6 for v in S), "QUAD", "EASE_OUT")
    kf(ob, "scale", f+4, tuple(v*0.95 for v in S), "SINE", "EASE_IN_OUT")
    kf(ob, "scale", f+7, S)
    vis(ob, f)
def land(ob, f, s=1.0, length=7):
    S = s3(s)
    kf(ob, "scale", f, (S[0]*1.1, S[1]*1.1, S[2]*0.88), "BACK", "EASE_OUT")
    kf(ob, "scale", f+length, S)
def snap(ob, f0, f1, loc, interp="EXPO", ease="EASE_OUT"):
    kf(ob, "location", f0, None, interp, ease)
    kf(ob, "location", f1, tuple(loc))
def hide_outside(obs, f0, f1):
    for ob in obs:
        if ob.animation_data and ob.animation_data.action and any(fc.data_path=="hide_render" for fc in curves_of(ob.animation_data.action)):
            for p in ("hide_render","hide_viewport"):
                if f0 > 1: kf(ob, p, f0-1, True, "CONSTANT")
                kf(ob, p, f1+1, True, "CONSTANT")
        else:
            vis(ob, f0, f1+1)
_mesh_cache = {}
def rbox_mesh(sx, sy, sz, bev=0.05, seg=3):
    k = f"rbox_{sx:.3f}x{sy:.3f}x{sz:.3f}_b{bev:.3f}_{seg}"
    if k in bpy.data.meshes: return bpy.data.meshes[k]
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x*sx, v.co.y*sy, v.co.z*sz))
    b = min(bev, sx*0.49, sy*0.49, sz*0.49)
    if b > 0.0005:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=seg, profile=0.5, affect='EDGES')
    me = bpy.data.meshes.new(k)
    bm.to_mesh(me); bm.free()
    me.materials.append(bpy.data.materials["Paper White"])
    return me
def M(name): return bpy.data.materials[name]
def obj(name, data, c, loc=(0,0,0), mat=None, parent=None, rot=None):
    ob = bpy.data.objects.new(name, data)
    c.objects.link(ob)
    if parent: ob.parent = parent
    ob.location = loc
    if rot: ob.rotation_euler = rot
    if mat is not None and data is not None:
        if len(ob.data.materials) == 0: ob.data.materials.append(M(mat) if isinstance(mat,str) else mat)
        else:
            ob.material_slots[0].link = 'OBJECT'; ob.material_slots[0].material = M(mat) if isinstance(mat,str) else mat
    return ob
def box(name, size, c, loc=(0,0,0), mat="Paper White", bev=0.05, parent=None, rot=None):
    me = rbox_mesh(*size, bev=bev)
    ob = obj(name, me, c, loc, None, parent, rot)
    ob.material_slots[0].link = 'OBJECT'
    ob.material_slots[0].material = M(mat) if isinstance(mat,str) else mat
    return ob
def empty(name, c, loc=(0,0,0), parent=None):
    ob = bpy.data.objects.new(name, None); c.objects.link(ob)
    if parent: ob.parent = parent
    ob.location = loc; ob.empty_display_size = 0.3
    return ob
FONT_BLACK = bpy.data.fonts.load("/System/Library/Fonts/Supplemental/Arial Black.ttf", check_existing=True)
FONT_LABEL = bpy.data.fonts.load("/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf", check_existing=True)
def text(name, body, c, size=0.6, loc=(0,0,0), mat="Type Ink", font=None, align="CENTER", extrude=0.03, parent=None, valign="CENTER", facing=True):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body; cu.size = size; cu.align_x = align; cu.align_y = valign
    cu.font = font or FONT_BLACK
    cu.extrude = extrude; cu.bevel_depth = 0
    cu.resolution_u = 3
    ob = obj(name, cu, c, loc, mat, parent)
    if facing: ob.rotation_euler = (math.radians(90), 0, 0)
    return ob
def tdim(ob):
    bpy.context.view_layer.update()
    xs = [v[0] for v in ob.bound_box]
    return (max(xs) - min(xs)) * ob.scale.x
def hexlin(h):
    h = h.lstrip('#'); rgb = [int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((c/12.92) if c <= 0.04045 else ((c+0.055)/1.055)**2.4) for c in rgb) + (1.0,)
def tile(name, value, c, loc=(0,0,0), mat="Paper White", parent=None, size=0.8, numsize=None):
    root = empty(name, c, loc, parent)
    box(name+" body", (size, 0.26*size/0.8, size), c, (0,0,size/2), mat, bev=0.09*size/0.8, parent=root)
    text(name+" num", str(value), c, size=(numsize or 0.42*size/0.8), loc=(0, -0.135*size/0.8, size/2), parent=root, extrude=0.02)
    root["value"] = str(value)
    return root
def book(name, value, c, loc=(0,0,0), parent=None, h=1.3, mat="Paper White", band="Blue Accent"):
    root = empty(name, c, loc, parent)
    w, d = 0.7, 0.5
    box(name+" cover", (w, d, h), c, (0,0,h/2), mat, bev=0.05, parent=root)
    for i, z in enumerate((0.14, h-0.14)):
        box(f"{name} band {i}", (w+0.012, d+0.012, 0.07), c, (0,0,z), band, bev=0.012, parent=root)
    box(name+" label", (0.5, 0.03, 0.34), c, (0,-d/2-0.01,h*0.56), "Card White", bev=0.02, parent=root)
    text(name+" num", str(value), c, size=0.25, loc=(0,-d/2-0.03,h*0.56), parent=root, extrude=0.012)
    root["value"] = str(value)
    return root
def shelf(name, c, loc=(0,0,0), n=6, parent=None, mat="Blue Mid", tabs=True, back=True, legs=0.0):
    root = empty(name, c, loc, parent)
    W = n*P + 0.3
    parts = {"tabs": []}
    parts["base"] = box(name+" base board", (W, 0.9, 0.16), c, (0,0,-0.08), mat, bev=0.03, parent=root)
    if back: parts["back"] = box(name+" back panel", (W, 0.08, 1.5), c, (0,0.42,0.75), "Blue Light", bev=0.02, parent=root)
    for s in (-1, 1):
        box(f"{name} side post {s:+d}", (0.14, 0.9, 1.7), c, (s*(W/2-0.07),0,0.7), mat, bev=0.03, parent=root)
        box(f"{name} foot {s:+d}", (0.3, 0.7, 0.3), c, (s*(W/2-0.6),0,-0.31), "Blue Deep", bev=0.04, parent=root)
        if legs > 0: box(f"{name} leg {s:+d}", (0.22, 0.6, legs), c, (s*(W/2-0.6),0,-0.16-legs/2), "Blue Deep", bev=0.04, parent=root)
    for i in range(1, n):
        box(f"{name} bay divider {i}", (0.035, 0.8, 0.22), c, ((i - n/2)*P,0.02,0.11), "Blue Light", bev=0.01, parent=root)
    if tabs:
        for i in range(n):
            t = empty(f"{name} index tab {i}", c, ((i-(n-1)/2)*P, -0.47, -0.08), root)
            box(f"{name} index tab {i} plate", (0.46, 0.03, 0.27), c, (0,0,0), "Card White", bev=0.02, parent=t)
            text(f"{name} index tab {i} num", str(i), c, size=0.23, loc=(0,-0.02,0), parent=t, extrude=0.008)
            parts["tabs"].append(t)
    return root, parts
def slot_x(i, n=6): return (i - (n-1)/2)*P
def chip(name, label, c, loc=(0,0,0), parent=None, mat="Paper White", size=0.4, tmat="Type Ink", pad=0.5):
    root = empty(name, c, loc, parent)
    t = text(name+" text", label, c, size=size, loc=(0,-0.13,0), mat=tmat, parent=root, extrude=0.02)
    w = tdim(t) + pad
    box(name+" pill", (w, 0.2, size*1.7), c, (0,0,0), mat, bev=size*0.6, parent=root)
    return root
def _prim(kind, name, c, parent, mat, **kw):
    getattr(bpy.ops.mesh, kind)(**kw)
    o = bpy.context.object; o.name = name
    for cc in list(o.users_collection): cc.objects.unlink(o)
    c.objects.link(o); o.parent = parent; o.data.materials.append(M(mat))
    for p in o.data.polygons: p.use_smooth = True
    return o
def pin(name, c, loc=(0,0,0), mat="Sage Access", parent=None, s=1.0):
    root = empty(name, c, loc, parent)
    _prim("primitive_cone_add", name+" cone", c, root, mat, vertices=32, radius1=0.001, radius2=0.26*s, depth=0.5*s, location=(0,0,0.25*s))
    _prim("primitive_uv_sphere_add", name+" head", c, root, mat, segments=32, ring_count=16, radius=0.3*s, location=(0,0,0.55*s))
    _prim("primitive_uv_sphere_add", name+" eye", c, root, "Card White", segments=24, ring_count=12, radius=0.12*s, location=(0,-0.2*s,0.58*s))
    return root
def headline(name, parts, c, loc=(0,0,0), size=0.62, parent=None, gap=0.2, hmat="Sage Access"):
    root = empty(name, c, loc, parent)
    pieces = []
    for i, (s, hi) in enumerate(parts):
        t = text(f"{name} | {s.strip()}", s.strip(), c, size=size, parent=root, extrude=0.06)
        pieces.append((t, hi, tdim(t)))
    total = sum(w + (0.36 if hi else 0) for _,hi,w in pieces) + gap*(len(pieces)-1)
    x = -total/2
    for t, hi, w in pieces:
        pw = w + (0.36 if hi else 0)
        t.location.x = x + pw/2
        if hi: box(f"{name} | {t.name} plate", (pw, 0.12, size*1.3), c, (x+pw/2, 0.1, 0), hmat, bev=0.1, parent=root)
        x += pw + gap
    return root
def look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
def make_cam(label, loc, look, lens=65, fstop=4.0, focus=None):
    cd = bpy.data.cameras.new("Cam "+label[:2]); cd.lens = lens
    cd.clip_start = 0.1; cd.clip_end = 400
    cam = bpy.data.objects.new("Cam "+label, cd); coll(label).objects.link(cam)
    cam.location = loc; look_at(cam, look)
    cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
    cd.dof.focus_distance = focus or (Vector(look)-Vector(loc)).length
    scene.timeline_markers[label].camera = cam
    return cam
def cam_key(cam, f, loc, target, interp="BEZIER", ease="AUTO", focus=None):
    cam.location = loc; look_at(cam, target)
    kf(cam, "location", f, None, interp, ease); kf(cam, "rotation_euler", f, None, interp, ease)
    fd = focus if focus is not None else (Vector(target)-Vector(loc)).length
    kf(cam.data.dof, "focus_distance", f, fd, interp, ease)
def matte(cam, name):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)], [], [(0,1,2,3)])
    m = bpy.data.materials.new(name)
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission"); tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader"); mx.name = "fade"
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    mx.inputs[0].default_value = 0.0
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me); cam.users_collection[0].objects.link(ob)
    ob.parent = cam; ob.location = (0,0,-1.0); ob.scale = (1.4,0.8,1)
    ob.visible_shadow = False
    return ob, m, em
def card_window(ob, f0, f1):
    kf(ob, "hide_render", 1, True, "CONSTANT"); kf(ob, "hide_render", f0, False, "CONSTANT"); kf(ob, "hide_render", f1+1, True, "CONSTANT")
def flash(cam, f, strength=0.4, label="flash"):
    ob, m, em = matte(cam, f"{cam.name} {label} {f}")
    em.inputs[0].default_value = (1,1,1,1); em.inputs[1].default_value = 1.6
    fac = m.node_tree.nodes["fade"].inputs[0]
    kf(fac, "default_value", f, strength, "LINEAR"); kf(fac, "default_value", f+3, 0.0, "CONSTANT")
    card_window(ob, f, f+2)
    return ob
def fade_card(cam, f0, f1, frm=1.0, to=0.0, color=(0,0,0,1), label="fade"):
    ob, m, em = matte(cam, f"{cam.name} {label} {f0}")
    em.inputs[0].default_value = color
    fac = m.node_tree.nodes["fade"].inputs[0]
    kf(fac, "default_value", f0, frm, "SINE", "EASE_OUT"); kf(fac, "default_value", f1, to)
    card_window(ob, f0, f1)
    return ob
def iris(cam, f0, f1, label="iris"):
    """black lens card with a round hole opening from nothing to full frame"""
    ob, m, em = matte(cam, f"{cam.name} {label} {f0}")
    em.inputs[0].default_value = (0.012,0.018,0.04,1)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord"); ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = 'LENGTH'
    sc = nt.nodes.new("ShaderNodeVectorMath"); sc.operation = 'MULTIPLY'; sc.inputs[1].default_value = (1.4, 0.8, 1)
    gt = nt.nodes.new("ShaderNodeMath"); gt.operation = 'GREATER_THAN'; gt.name = "radius"
    nt.links.new(tc.outputs["Object"], sc.inputs[0]); nt.links.new(sc.outputs[0], ln.inputs[0])
    nt.links.new(ln.outputs["Value"], gt.inputs[0]); nt.links.new(gt.outputs[0], nt.nodes["fade"].inputs[0])
    r = gt.inputs[1]
    kf(r, "default_value", f0, 0.0, "EXPO", "EASE_IN_OUT"); kf(r, "default_value", f1, 1.7)
    card_window(ob, f0, f1)
    return ob
def shake(cam, f0, f1, strength=0.05, scale=2.0):
    act = cam.animation_data.action
    for fc in curves_of(act):
        if fc.data_path == "location":
            n = fc.modifiers.new("NOISE"); n.scale, n.strength = scale, strength
            n.phase = fc.array_index*7 + f0
            n.use_restricted_range = True; n.frame_start, n.frame_end = f0, f1; n.blend_in, n.blend_out = 1, 3
def whip_in(cam, f, final_loc, target, side=1, dur=8, angle=40):
    """whip pan: camera swings in from the side, expo out, motion blur does the rest"""
    cam.location = final_loc; look_at(cam, target)
    e = cam.rotation_euler.copy()
    cam.rotation_euler = (e.x, e.y, e.z + math.radians(angle*side))
    kf(cam, "location", f, None, "EXPO", "EASE_OUT"); kf(cam, "rotation_euler", f, None, "EXPO", "EASE_OUT")
    cam.rotation_euler = e
    kf(cam, "location", f+dur, None); kf(cam, "rotation_euler", f+dur, None)
def punch_in(cam, f, final_loc, target, back=6.0, dur=5):
    d = (Vector(final_loc) - Vector(target)).normalized()
    start = Vector(final_loc) + d*back
    cam.location = start; look_at(cam, target)
    kf(cam, "location", f, None, "EXPO", "EASE_OUT"); kf(cam, "rotation_euler", f, None, "EXPO", "EASE_OUT")
    kf(cam.data.dof, "focus_distance", f, (start-Vector(target)).length, "EXPO", "EASE_OUT")
    cam_key(cam, f+dur, final_loc, target)
    flash(cam, f, 0.35)
def bob(ob, f0, f1, amp=0.04, period=60, axis=2):
    """idle: a gentle bob via noise-free sine using keys"""
    base = ob.location[axis]
    k = 0
    f = f0
    while f <= f1:
        kf(ob, "location", f, (base + (amp if k%2 else -amp)) if False else None, "SINE", "EASE_IN_OUT", index=axis) if False else None
        ob.location[axis] = base + (amp if k % 2 else 0.0)
        kf(ob, "location", f, None, "SINE", "EASE_IN_OUT", index=axis)
        f += period//2; k += 1
    ob.location[axis] = base
def cleanup_tiny_scale_hidden(c):
    pass

VALS = [12, 5, 9, 3, 7, 1]; HTS = [1.3, 1.2, 1.36, 1.17, 1.27, 1.32]
def shelf_set(prefix, c, X, vals=VALS, z=2.0, n=6, y=0.0):
    sh, parts = shelf(prefix+" shelf", c, (X, y, z), n=n, legs=1.9)
    books = []
    for i, v in enumerate(vals):
        if v is None: books.append(None); continue
        books.append(book(f"{prefix} book {v}", v, c, (slot_x(i, n), 0, 0), parent=sh, h=HTS[i % 6]))
    return sh, parts, books
def show_with_children(ob, f_on, f_off=None):
    for ch in [ob] + list(ob.children_recursive): vis(ch, f_on, f_off)
def popc(ob, f, s=1.0, length=8):
    """pop a root and show its children from that frame"""
    kf(ob, "scale", 1, tuple(v*0.02 for v in s3(s)), "CONSTANT")
    pop(ob, f, s, length, show=False)
    for ch in ob.children_recursive: vis(ch, f)
def unpopc(ob, f, s=1.0, length=6):
    unpop(ob, f, s, length)
    for ch in ob.children_recursive: kf(ch, "hide_render", f+length, True, "CONSTANT"); kf(ch, "hide_viewport", f+length, True, "CONSTANT")
def xmark(name, c, loc, mat="Brick Error", s=1.0, parent=None):
    root = empty(name, c, loc, parent)
    for k, a in enumerate((45, -45)):
        box(f"{name} bar {k}", (1.1*s, 0.22*s, 0.24*s), c, (0,0,0), mat, bev=0.08*s, parent=root, rot=(0, math.radians(a), 0))
    return root
def glow_plate(name, c, loc, size, mat="Sage Glow", parent=None):
    return box(name, size, c, loc, mat, bev=0.06, parent=parent)

SHELF_Z = 0.47
def shelf_set(prefix, c, X, vals=VALS, z=None, n=6, y=0.0):
    z = SHELF_Z if z is None else z
    sh, parts = shelf(prefix+" shelf", c, (X, y, z), n=n)
    books = []
    for i, v in enumerate(vals):
        if v is None: books.append(None); continue
        books.append(book(f"{prefix} book {v}", v, c, (slot_x(i, n), 0, 0), parent=sh, h=HTS[i % 6]))
    return sh, parts, books
def hud(cam, name, u, v, d=13.0):
    """an empty locked to the screen: u, v in 0..1 from the bottom-left, d metres in front of the lens"""
    c = cam.users_collection[0]
    e = bpy.data.objects.new(name, None); c.objects.link(e); e.parent = cam
    hw = d * (cam.data.sensor_width/2) / cam.data.lens; hh = hw * 9/16
    e.location = ((u-0.5)*2*hw, (v-0.5)*2*hh, -d); e.rotation_euler = (-math.pi/2, 0, 0)
    return e
def shift_z(c, dz, skip=()):
    for o in c.objects:
        if o.parent is None and o.name not in skip:
            if o.animation_data and o.animation_data.action:
                for fc in curves_of(o.animation_data.action):
                    if fc.data_path == "location" and fc.array_index == 2:
                        for kp in fc.keyframe_points: kp.co[1] += dz; kp.handle_left[1] += dz; kp.handle_right[1] += dz
            o.location.z += dz

def type_bar(head, name, width, size=0.36, f=None):
    bar = box(name, (width, 0.08, size*2.0), head.users_collection[0], (0, 0.16, 0), "Paper White", bev=size*0.55, parent=head)
    return bar

def _has_hide(ob):
    return bool(ob.animation_data and ob.animation_data.action and any(fc.data_path == "hide_render" for fc in curves_of(ob.animation_data.action)))
def unpop(ob, f, s=1.0, length=6):
    S = s3(s)
    kf(ob, "scale", f, S, "BACK", "EASE_IN")
    kf(ob, "scale", f+length, tuple(v*0.02 for v in S), "CONSTANT")
    if not _has_hide(ob): vis(ob, 1)
    for p in ("hide_render", "hide_viewport"): kf(ob, p, f+length, True, "CONSTANT")
def unpopc(ob, f, s=1.0, length=6):
    unpop(ob, f, s, length)
    for ch in ob.children_recursive:
        if not _has_hide(ch): vis(ch, 1)
        kf(ch, "hide_render", f+length, True, "CONSTANT"); kf(ch, "hide_viewport", f+length, True, "CONSTANT")

def neighbor(name, c, X, x, mat, brows_at=None):
    root = empty(name, c, (X+x, 0, 0))
    box(name+" body", (2.0, 1.0, 1.8), c, (0, 0, 0.9), mat, bev=0.3, parent=root)
    text(name+" label", "OTHER DATA", c, size=0.2, loc=(0, -0.52, 0.42), font=FONT_LABEL, parent=root, extrude=0.01)
    eyes = empty(name+" eyes", c, (0, -0.48, 1.2), root)
    for s_ in (-1, 1):
        e = _prim("primitive_uv_sphere_add", f"{name} eye {s_:+d}", c, eyes, "Card White", segments=20, ring_count=10, radius=0.2, location=(s_*0.4, 0, 0))
        e.scale = (1, 0.5, 1)
        _prim("primitive_uv_sphere_add", f"{name} pupil {s_:+d}", c, eyes, "Type Ink", segments=16, ring_count=8, radius=0.09, location=(s_*0.4 + (0.05 if x < 0 else -0.05), -0.09, -0.02))
        br = box(f"{name} brow {s_:+d}", (0.36, 0.06, 0.07), c, (s_*0.4, -0.02, 0.32), "Type Ink", bev=0.02, parent=eyes)
        if brows_at is not None:
            br.rotation_euler = (0, math.radians(-22*s_), 0)
            kf(br, "scale", 1, (0.02,)*3, "CONSTANT"); kf(br, "scale", brows_at, (0.02,)*3, "BACK", "EASE_OUT"); kf(br, "scale", brows_at+6, (1,1,1))
        else:
            br.scale = (0.02,)*3
    return root, eyes
def blink(eyes, f):
    kf(eyes, "scale", f, (1,1,1), "QUAD", "EASE_IN"); kf(eyes, "scale", f+2, (1,1,0.1), "QUAD", "EASE_OUT"); kf(eyes, "scale", f+5, (1,1,1))

SHOTS = {}
for m in scene.timeline_markers: SHOTS[m.name] = m.frame
def shot_range(label):
    starts = sorted(SHOTS.values()); s = SHOTS[label]
    later = [x for x in starts if x > s]
    return s, (later[0]-1 if later else scene.frame_end)
def finalize_shot(label):
    s, e = shot_range(label)
    c = bpy.data.collections[label]
    n = 0
    for o in c.objects:
        if o.type == 'CAMERA': continue
        for p in ("hide_render", "hide_viewport"):
            fc = None
            if o.animation_data and o.animation_data.action:
                for f_ in curves_of(o.animation_data.action):
                    if f_.data_path == p: fc = f_
            if fc is None:
                if s > 1: kf(o, p, 1, True, "CONSTANT")
                kf(o, p, s, False, "CONSTANT"); kf(o, p, e+1, True, "CONSTANT")
            else:
                v_s = fc.evaluate(s) > 0.5
                for kp in fc.keyframe_points:
                    if kp.co[0] < s or kp.co[0] > e+1: kp.co[1] = 1.0
                kf(o, p, s, v_s, "CONSTANT"); kf(o, p, e+1, True, "CONSTANT")
                if s > 1: kf(o, p, 1, True, "CONSTANT")
        n += 1
    return n
