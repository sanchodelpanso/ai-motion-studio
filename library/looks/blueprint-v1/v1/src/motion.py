"""Restrained engineering motion: deliberate assembly, short weighted settles.
At 30fps: arrival 0.40s, departure 0.27s, stagger 0.067s.
Only continuously rotating shafts and steady flow use LINEAR.
All shot timing comes from sh.beat / sh.sfx / sh.typed / sh.t.
Hero motion leads; callouts follow; grid stays absolutely still.
A twelve-item cascade is grouped in batches of at most four active objects.
Heavy lifts and glass do not squash. Ease their translations with kf.
"""
style(motion={
    'pop':12, 'overshoot':1.025, 'unpop':8,
    'land':11, 'squash':1., 'slam':1.03,
    'move':'CUBIC', 'stagger':2, 'shake':.008,
    'punch':7, 'whip':10, 'flash':0.
})
BP_MOTION={'draw_seconds':.45,'settle_seconds':.16,
    'camera_push_fraction':.04,'swap_arc_height':.085}
# Orthographic push = keyed ortho_scale, with camera position retaining the
# isometric basis; no perspective dolly. Use library camera/key helpers.
