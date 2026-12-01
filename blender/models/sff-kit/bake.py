"""The 3D kit baked for the 2D takes: every prop as a sprite (and its shadow as a second one), lit in the sunlit studio.
  blender -b --factory-startup --python blender/models/sff-kit/bake.py -- <out dir> [--samples 64] [--only id,id…]
Writes <out>/raw/<id>[-NN].png (the thing alone, transparent), <out>/raw/<id>.shadow[-NN].png (what it shades on the page,
as alpha) and <out>/raw/bake.json (each sprite's view, size, scale, frames, and where its shadow goes when it is lifted).
scripts/sff/sprites.py then lays clips out as sheets and tints the shadows.

Views (all orthographic, so a sprite sits on the 2D page at any place without perspective):
  top    straight down on the page: the page's x is the picture's x; light from the upper left
  tilt   leaning back 58 deg from the page: standing things (figurines, pins, the stamp) show their height
  front  12 deg above the floor: the sting's sphere on the alabaster floor
A sprite's anchor (where the thing touches the page) is the picture's centre.
"""
import json
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.join(os.path.abspath(argv[0]), 'raw')
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 64
ONLY = set(argv[argv.index('--only') + 1].split(',')) if '--only' in argv else None
os.makedirs(OUT, exist_ok=True)
PITCH = {'top': 90.0, 'tilt': 58.0, 'front': 12.0}
TONES = ['cobalt', 'teal', 'stone', 'crimson', 'ivory']

bpy.ops.wm.read_factory_settings(use_empty=True)
kit.studio(page_size=(20000, 20000))
PAGE = bpy.data.objects['studio-page']
META = {}


def things():
    return [o for o in bpy.context.scene.objects if not o.get('studio')]


def clear():
    for o in things():
        bpy.data.objects.remove(o, do_unlink=True)


def render(path, shadow):
    PAGE.is_shadow_catcher = shadow; PAGE.visible_camera = shadow
    # glass: what is seen through it is whatever the 2D look draws under the sprite, never the studio's page
    glassy = any(o.get('glass') for o in things())
    PAGE.visible_transmission = shadow or not glassy
    bpy.context.scene.cycles.film_transparent_glass = glassy
    for o in things():
        o.visible_camera = not shadow
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def bake(sid, make, view, span, px, aspect=1.0, shadow=True, shadow_as=None, frames=1, pose=None, lift=0.0, about=''):
    """One sprite: `make()` builds the thing at the origin; `pose(objects, k)` sets frame k of a clip (k = 0 … frames - 1)."""
    if ONLY and sid not in ONLY:
        return
    clear()
    objs = make()
    objs = objs if isinstance(objs, (list, tuple)) else [objs]
    kit.page_camera(width=span, pitch=PITCH[view])
    h = int(round(px * aspect))
    kit.render_setup(SAMPLES, px, h, transparent=True)
    for k in range(frames):
        if pose:
            pose(objs, k)
        sfx = f'-{k:02d}' if frames > 1 else ''
        render(os.path.join(OUT, f'{sid}{sfx}.png'), False)
        if shadow and not shadow_as and (k == 0 or pose):
            render(os.path.join(OUT, f'{sid}.shadow{sfx}.png'), True)
    # a thing lifted off the page: its shadow slides away from under it along the light, by this many units per unit lifted
    d = kit.sun_dir(); slide = [d.x / -d.z, d.y / -d.z]
    p = math.radians(PITCH[view])
    META[sid] = {'view': view, 'w': px, 'h': h, 'scale': px / span, 'frames': frames, 'lift': lift,
                 'shadow': (shadow_as or sid) if shadow else None, 'shadowFrames': frames if (shadow and pose and not shadow_as) else 1,
                 # on the picture: x right, y down; the page's +y is up the picture, shortened by sin(pitch); height shows as cos(pitch)
                 'slide': [slide[0], -slide[1] * math.sin(p)], 'rise': math.cos(p), 'about': about}
    print(f'[sff] baked {sid} ({frames} frame{"s" if frames > 1 else ""})', flush=True)


def turn_x(objs, k, n, z):
    for o in objs:
        o.rotation_euler = (2 * math.pi * k / n, 0, 0); o.location.z = z


def roll(objs, k, n):
    # rolling towards +x: the top moves with the travel, so the ball turns about +y
    for o in objs:
        o.rotation_euler = (0, 2 * math.pi * k / n, 0)


# ---- the balls: one shadow for all tones ----
for i, tone in enumerate(TONES):
    bake(f'ball-{tone}', lambda t=tone: kit.make_ball('b', 10, t), 'top', 110, 352, shadow_as=None if i == 0 else 'ball-cobalt',
         about=f'a {tone} ceramic ball, radius 10, from above')
# ---- the signature sphere ----
bake('sphere-top', lambda: kit.make_sphere('s'), 'top', 640, 1280, about='the signature sphere, radius 70, from above')
bake('sphere', lambda: kit.make_sphere('s'), 'front', 560, 1120, aspect=.62, about='the signature sphere on the floor, from the front (the sting)')


def sphere_centred():
    o = kit.make_sphere('s')
    for v in o.data.vertices:      # turn about its centre
        v.co.z -= 70
    o.location.z = 70
    return o


bake('sphere-roll', sphere_centred, 'front', 560, 560, aspect=.62, shadow_as='sphere', frames=20,
     pose=lambda objs, k: [setattr(o, 'rotation_euler', (0, 2 * math.pi * k / 20, 0)) for o in objs],
     about='the sphere rolling towards the right, one turn in 20 frames (at = turns mod 1)')
# the same sphere in jet, for a monochrome opening (episode 1's first scene); it lays the cobalt one's shadow
bake('sphere-jet', lambda: kit.make_sphere('s', tone='jet'), 'front', 560, 1120, aspect=.62, shadow_as='sphere', about='the signature sphere in jet, on the floor, from the front')


def sphere_centred_jet():
    o = kit.make_sphere('s', tone='jet')
    for v in o.data.vertices:
        v.co.z -= 70
    o.location.z = 70
    return o


bake('sphere-roll-jet', sphere_centred_jet, 'front', 560, 560, aspect=.62, shadow_as='sphere', frames=20,
     pose=lambda objs, k: [setattr(o, 'rotation_euler', (0, 2 * math.pi * k / 20, 0)) for o in objs],
     about='the jet sphere rolling towards the right, one turn in 20 frames')
# ---- the coin ----
bake('coin-heads', lambda: kit.make_coin('c'), 'top', 200, 800, about='the coin lying heads up, radius 60')


def coin_tails():
    o = kit.make_coin('c'); o.rotation_euler.x = math.pi; o.location.z = 7
    return o


bake('coin-tails', coin_tails, 'top', 200, 800, shadow_as='coin-heads', about='the coin lying tails up')


def coin_centred():
    o = kit.make_coin('c')
    for v in o.data.vertices:
        v.co.z -= 3.5
    return o


bake('coin-flip', coin_centred, 'top', 300, 480, frames=24, pose=lambda objs, k: turn_x(objs, k, 24, 64), lift=64,
     about='the coin turning over in the air, one whole turn in 24 frames: at 0 heads up, at .5 tails up; baked 64 above the page')
# ---- small things on the page ----
bake('peg', lambda: kit.make_peg('p'), 'top', 110, 352, about='a nail of the Galton board, from above: its head and the line of its shadow')
for i, tone in enumerate(['stone', 'cobalt', 'crimson']):
    bake(f'tile-{tone}', lambda t=tone: kit.make_tile('t', tone=t), 'top', 60, 300, shadow_as=None if i == 0 else 'tile-stone', about=f'a day as a {tone} tile of card, 30 x 13')
for tone in ['cobalt', 'teal', 'stone', 'crimson']:
    for way, rz in (('up', 0.0), ('down', math.pi)):
        def mk(t=tone, r=rz):
            o = kit.make_arrow('a', t); o.rotation_euler.z = r
            return o
        bake(f'arrow-{tone}-{way}', mk, 'top', 140, 420, shadow_as=None if tone == 'cobalt' else f'arrow-cobalt-{way}', about=f'a {tone} card arrow pointing {way}, 92 long')


def crash_arrow():
    o = kit.make_arrow('a', 'crimson', length=330, shaft=58, head=128, head_len=96, t=24); o.rotation_euler.z = math.pi / 2
    return o


bake('arrow-crash', crash_arrow, 'tilt', 440, 2200, aspect=.5, about='the crash: a heavy crimson slab of an arrow pointing left, 330 long, its near edge showing')
bake('burst', lambda: kit.make_burst('x', t=10), 'tilt', 200, 1000, about='the crash day starburst, crimson card, radius 62, its near edge showing')
bake('knob', lambda: kit.make_knob('k'), 'top', 116, 464, about="the slider's cobalt ceramic thumb, radius 26")
bake('stamp-top', lambda: kit.make_stamp('s'), 'top', 470, 1410, about='the rubber stamp standing on the page, from above')
# ---- standing things, leaning back ----
bake('stamp', lambda: kit.make_stamp('s'), 'tilt', 470, 1410, about='the rubber stamp, standing')
for i, tone in enumerate(TONES):
    bake(f'figure-{tone}', lambda t=tone: kit.make_figure('f', t), 'tilt', 176, 704, shadow_as=None if i == 0 else 'figure-cobalt', about=f'a {tone} figurine, 58 tall, standing')
for i, tone in enumerate(['crimson', 'cobalt', 'ink']):
    bake(f'pin-{tone}', lambda t=tone: kit.make_pin('p', t), 'tilt', 136, 544, shadow_as=None if i == 0 else 'pin-crimson', about=f'an event pin with a {tone} head, standing')

# ---- the desk's things (episode 1 v4) ----
bake('ribbon-a', lambda: kit.make_swoosh('r', ((-319, -89), (-73, -103), (147, -47), (319, 103)), 104, 64, .72), 'top', 860, 1720, aspect=.6,
     about="the title's cobalt satin ribbon, lower left: up from the page's foot to the title, turning over near its end")
bake('ribbon-b', lambda: kit.make_swoosh('r', ((-258, -77), (-158, 13), (32, 51), (258, 77)), 96, 118, .3), 'top', 760, 1520, aspect=.62,
     about="the title's cobalt satin ribbon, upper right: on from the title off the page, turning over near its start")
bake('lens', lambda: kit.make_lens('l'), 'top', 560, 1120, about='a thick glass lens lying on the page, radius 200: its rim, its sheen and the pale shadow glass throws; what lies under it is drawn by the look')
bake('rule', lambda: kit.make_rule('r'), 'top', 1220, 2440, aspect=.36, about='the brass rule, 1100 by 300, its scale cut along the far edge (94 units a percent, 0 at 60 left of its middle); the numbers are set by the look')
bake('block-up', lambda: kit.make_block('b', 170, 220, True, '#B9A888'), 'top', 440, 880, about='a stone block of thick card pointing up the picture, 170 by 220 (+50%)')
bake('block-down', lambda: kit.make_block('b', 170, 330, False, '#A51F2B'), 'top', 440, 880, aspect=1.25, about='a crimson block of thick card pointing down the picture, 170 by 330 (−50%)')

meta_path = os.path.join(OUT, 'bake.json')
old = json.load(open(meta_path)) if (ONLY and os.path.exists(meta_path)) else {}
old.update(META)
json.dump(old, open(meta_path, 'w'), indent=1)
print('[sff] bake done:', len(META), 'sprites', flush=True)
