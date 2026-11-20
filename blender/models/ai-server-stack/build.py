"""The API server (2026-11-20, the creator's comment 36 and launch pictures): sand clay slabs stacked by hand like rack
units, each with two small slots pressed into its front at the right, dark inside. Each slab is its own object
(ai-srv-1 at the bottom … ai-srv-N), its origin at its foot, so the app can raise them one by one out of the blueprint
(parts/clay, channel rise). Front = Blender -y (the glTF +z the take turns to the camera)."""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

# (the comment asked for five layers; the creator's three launch pictures, "a better example", show three)
N = int(os.environ.get('AI_SERVER_LAYERS', '3'))
W, D, H, R = 190.0, 172.0, 58.0, 10.0
PREVIEW = {"orbit": ([0, 85, 0], -30, 34, 820, 26), "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}
# each slab a little off the one under it, as a hand stacks them: (dx, dy, turn°)
OFF = [(0, 0, 0), (2.6, -1.6, 1.3), (-2.2, 1.8, -.9), (1.8, -1.2, .7), (-1.4, 1.0, -1.1)]


def rbox(name, w, h, d, r):
    """a small rounded box centred at the origin (a slot's cutter or its dark floor)"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.active_object; o.name = name; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True)
    if r > 0:
        bv = o.modifiers.new('round', 'BEVEL'); bv.width = r; bv.segments = 3; bv.limit_method = 'NONE'
        bpy.ops.object.modifier_apply(modifier='round')
    return o


def front_y(o, x, z):
    """where the slab's (hand-pushed) front face is at (x, z): a ray from in front toward +y"""
    hit, loc, nrm, idx = o.ray_cast(Vector((x, -D, z)), Vector((0, 1, 0)))
    return loc.y if hit else -D / 2


def slab(i, dark):
    o = kit.rounded_box(f'ai-srv-{i + 1}', W, H, D, R, segs=8)
    # its own space = the world's while it is made: the foot at z 0 (the app scales it up from there)
    o.data.transform(Matrix.Translation(o.location)); o.location = (0, 0, 0)
    kit.handmade(o, W, amt=.013, seed=31 + i * 7, lean=.008, top=.35)
    bpy.context.view_layer.update()
    # the two slots, at the right of the front, half way up
    floors = []
    for k, sx in enumerate((W / 2 - 50, W / 2 - 27)):
        fy = front_y(o, sx, H / 2)
        c = rbox('cutter', 15.5, 4.6, 11.0, 1.9); c.location = (sx, fy + 3.6 - 5.5, H / 2)
        kit.cut(o, c)
        f = rbox(f'ai-srv-{i + 1}-slot-{k + 1}', 14.6, 3.8, .9, 1.4); f.location = (sx, fy + 3.25, H / 2)
        f.data.materials.clear(); f.data.materials.append(dark)
        floors.append(f)
    kit.smooth_angle(o, 32)
    kit.set_mat(o, kit.clay('ai-clay-sand-stack', '#dcd4c3'))
    for f in floors:
        f.parent = o; f.matrix_parent_inverse.identity()
    dx, dy, turn = OFF[i % len(OFF)]
    o.location = (dx, dy, i * (H - .8)); o.rotation_euler = (0, 0, math.radians(turn))
    return o


def build(M):
    dark = kit.clay('ai-clay-slot', '#2a2724', rough=.9, strength=.2)
    for i in range(N):
        slab(i, dark)
    for o in bpy.context.scene.objects:
        o.select_set(o.type == 'MESH')
