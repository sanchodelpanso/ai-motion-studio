"""
Bakes the clay kit's surface (2026-11-19, the creator: "if needed generate with blender normal textures"): a fine,
soft, handmade clay surface (low noise plus faint finger dimples) baked from procedural nodes to a normal map, so it
travels in the GLB (procedural nodes don't). Run once:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python blender/models/ai-clay/bake_normal.py
→ blender/models/ai-clay/clay-normal.png (1024², tiled by the kit's materials).
"""
import os
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.mesh.primitive_plane_add(size=1)
pl = bpy.context.active_object
img = bpy.data.images.new('clay-normal', 1024, 1024, float_buffer=False)
m = bpy.data.materials.new('bake'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links
b = N['Principled BSDF']
tc = N.new('ShaderNodeTexCoord'); n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 18; n1.inputs['Detail'].default_value = 6; n1.inputs['Roughness'].default_value = .55
n2 = N.new('ShaderNodeTexVoronoi'); n2.inputs['Scale'].default_value = 7; n2.feature = 'SMOOTH_F1' if hasattr(n2, 'feature') else n2.feature
mix = N.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = .35
bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .35; bump.inputs['Distance'].default_value = .02
Lk.new(tc.outputs['Object'], n1.inputs['Vector']); Lk.new(tc.outputs['Object'], n2.inputs['Vector'])
Lk.new(n2.outputs['Distance'], mix.inputs[0]); Lk.new(n1.outputs['Fac'], mix.inputs[2])
Lk.new(mix.outputs[0], bump.inputs['Height']); Lk.new(bump.outputs['Normal'], b.inputs['Normal'])
it = N.new('ShaderNodeTexImage'); it.image = img; N.active = it
pl.data.materials.append(m)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 8
sc.render.bake.normal_space = 'TANGENT'
bpy.ops.object.bake(type='NORMAL')
img.filepath_raw = os.path.join(HERE, 'clay-normal.png'); img.file_format = 'PNG'; img.save()
print('baked', img.filepath_raw)
