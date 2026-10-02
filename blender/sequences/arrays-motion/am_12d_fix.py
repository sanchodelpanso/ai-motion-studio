
X = 840.0
bpy.data.node_groups["S12 million books"].nodes["Mesh Line"].inputs["Count"].default_value = 220
cam = bpy.data.objects["Cam 12 at-scale"]
for f in (7061, 7620):
    pass
cam_key(cam, 7061, (X-8.6, -7.4, 3.5), (X+12, 0, 0.9), "SINE", "EASE_IN_OUT", focus=9.5)
cam_key(cam, 7620, (X-9.0, -7.9, 3.6), (X+12, 0, 0.9), focus=10.0)
