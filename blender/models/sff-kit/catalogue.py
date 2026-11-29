"""The 3D kit's catalogue: every prop of the series on the sunlit page, as a desk shot and as the page seen from above.
  blender -b --factory-startup --python blender/models/sff-kit/catalogue.py -- <out dir> [--samples 96] [--only desk|page]
Writes catalogue-desk.png (a lens camera, the travertine desk, the window's shade) and catalogue-page.png (straight down,
orthographic: the view the 2D sprites are baked in)."""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0]) if argv else os.path.dirname(os.path.abspath(__file__))
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 96
ONLY = argv[argv.index('--only') + 1] if '--only' in argv else None
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)


def at(o, x, y, z=0.0, rz=0.0):
    o.location = (x, y, z); o.rotation_euler.z = rz
    return o


def lay_out():
    import math
    import random
    rnd = random.Random(7)
    # left: the Galton board with balls caught in it
    g = at(kit.make_galton(), -610, 20)
    for k in range(46):
        tone = rnd.choice(['cobalt', 'cobalt', 'cobalt', 'teal', 'stone'])
        at(kit.make_ball(f'ball-g{k}', 10, tone), -610 + rnd.gauss(0, 95), -330 + abs(rnd.gauss(0, 14)) + (k % 3) * 2, 5)
    for k in range(9):
        at(kit.make_ball(f'ball-f{k}', 10, rnd.choice(['cobalt', 'teal'])), -610 + rnd.gauss(0, 60), 200 - k * 48 + rnd.uniform(-10, 10), 5 + rnd.uniform(18, 60))
    # middle top: the sphere, the coin (heads), a coin on tails, a coin in mid flip
    at(kit.make_sphere(), -120, 300)
    at(kit.make_coin('coin-h'), 110, 330)
    c2 = at(kit.make_coin('coin-t'), 270, 330); c2.rotation_euler.x = math.pi; c2.location.z = 7
    c3 = at(kit.make_coin('coin-flip'), 440, 330, 62); c3.rotation_euler.x = math.radians(58)
    # middle: balls in each tone, tiles stacked, figures
    for i, tone in enumerate(['cobalt', 'teal', 'stone', 'crimson', 'ivory']):
        at(kit.make_ball(f'ball-{tone}', 10, tone), -190 + i * 34, 130)
        at(kit.make_figure(f'fig-{tone}', tone), -200 + i * 44, 20)
    for r in range(4):
        for k in range(4 - r):
            at(kit.make_tile(f'tile-{r}-{k}'), 60 + k * 32 + r * 16, 60 + r * 15)
    at(kit.make_tile('tile-c', tone='crimson'), 30, 130); at(kit.make_tile('tile-b', tone='cobalt'), 70, 130)
    # arrows and the burst
    for i, (tone, rz) in enumerate([('cobalt', 0), ('teal', math.pi), ('cobalt', math.pi), ('teal', 0), ('stone', 0)]):
        at(kit.make_arrow(f'arrow-{i}', tone), 250 + i * 66, 110 + (i % 2) * 20, 0, rz)
    big = at(kit.make_arrow('arrow-crash', 'crimson', length=330, shaft=58, head=128, head_len=96, t=12), 420, -110, 0, math.pi / 2)
    at(kit.make_burst(), 640, -110)
    # pins, pegs, the knob
    for i in range(3):
        at(kit.make_pin(f'pin-{i}', ['crimson', 'cobalt', 'ink'][i]), -200 + i * 40, -90)
    for i in range(5):
        at(kit.make_peg(f'peg-{i}'), -70 + i * 26, -90)
    at(kit.make_knob(), 100, -90)
    # bottom: a slip with the stamp on it
    at(kit.make_card('card', 420, 250), -20, -330, 0, .05)
    at(kit.make_stamp(), 30, -320, 2.2, .12)
    return g


lay_out()
if ONLY != 'page':
    kit.studio(desk=True, gobo=.55)
    kit.lens_camera(eye=(-260, -2350, 1750), target=(-40, -40, 0), fov=27, fstop=11)
    kit.render_setup(SAMPLES, 1920, 1080)
    bpy.context.scene.render.filepath = os.path.join(OUT, 'catalogue-desk.png')
    bpy.ops.render.render(write_still=True)
if ONLY != 'desk':
    kit.studio(desk=True)
    kit.page_camera(width=1920)
    kit.render_setup(SAMPLES, 1920, 1080)
    bpy.context.scene.render.filepath = os.path.join(OUT, 'catalogue-page.png')
    bpy.ops.render.render(write_still=True)
print('[sff] catalogue done', flush=True)
