"""Print surface. Decided: four cool inks on navy stock.
Primary #E8EFF8; secondary #A9BEDD; construction #2E4D86; depth #172D59.
The final mappings below replace legacy blueprint fills with sun-responsive
Shader-to-RGB grain. Flat type and technical marks retain their ink meanings.
"""
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
scene.view_settings.exposure = 0
scene.view_settings.gamma = 1
scene.render.filter_size = 0.75
scene.render.use_motion_blur = False
scene.render.use_compositing = False
if hasattr(scene, 'eevee'):
    scene.eevee.taa_render_samples = 16
    scene.eevee.use_raytracing = False

def hex_rgb(h):
    h = h.lstrip('#')
    vals = [int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in vals)+(1.,)

BLUEPRINT_PALETTE = dict(paper='#1F3B70', primary='#E8EFF8',
    secondary='#A9BEDD', construction='#2E4D86', depth='#172D59')

def bp_flat(name, color):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_fake_user = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    e = n.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = hex_rgb(color)
    e.inputs['Strength'].default_value = 1
    l.new(e.outputs[0], n.new('ShaderNodeOutputMaterial').inputs['Surface'])
    return m

# Stock: square grid 1/60 frame width; discrete microflecks, no halftone,
# gradients, or light response. The dark edge is a restrained stepped border.
g = bpy.data.node_groups.get('Blueprint Stock') or bpy.data.node_groups.new('Blueprint Stock','ShaderNodeTree')
g.nodes.clear()
if not g.interface.items_tree:
    g.interface.new_socket(name='Color', in_out='OUTPUT', socket_type='NodeSocketColor')
n,l = g.nodes,g.links
out=n.new('NodeGroupOutput')
tc=n.new('ShaderNodeTexCoord')
sep=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Window'],sep.inputs[0])
def calc(op,a=None,b=None):
    ob=n.new('ShaderNodeMath'); ob.operation=op
    for i,v in enumerate((a,b)):
        if v is None: continue
        if isinstance(v,(int,float)): ob.inputs[i].default_value=v
        else: l.new(v,ob.inputs[i])
    return ob.outputs[0]
gx=calc('MULTIPLY',sep.outputs['X'],60)
gy=calc('MULTIPLY',sep.outputs['Y'],33.75)
xline=calc('LESS_THAN',calc('FRACT',gx),.035)
yline=calc('LESS_THAN',calc('FRACT',gy),.035)
grid=calc('MAXIMUM',xline,yline)
noise=n.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=175
noise.inputs['Detail'].default_value=1
l.new(tc.outputs['Window'],noise.inputs['Vector'])
flecks=calc('GREATER_THAN',noise.outputs['Fac'],.72)
edge_x=calc('ABSOLUTE',calc('SUBTRACT',sep.outputs['X'],.5))
edge_y=calc('ABSOLUTE',calc('SUBTRACT',sep.outputs['Y'],.5))
edge=calc('MAXIMUM',calc('GREATER_THAN',edge_x,.486),calc('GREATER_THAN',edge_y,.478))
edge=calc('MAXIMUM',edge,calc('MULTIPLY',flecks,.28))
base=n.new('ShaderNodeMixRGB'); base.blend_type='MIX'
base.inputs[1].default_value=hex_rgb(BLUEPRINT_PALETTE['paper'])
base.inputs[2].default_value=hex_rgb(BLUEPRINT_PALETTE['depth'])
l.new(edge,base.inputs[0])
printed=n.new('ShaderNodeMixRGB'); printed.blend_type='MIX'
printed.inputs[2].default_value=hex_rgb(BLUEPRINT_PALETTE['construction'])
l.new(grid,printed.inputs[0]); l.new(base.outputs[0],printed.inputs[1])
l.new(printed.outputs[0],out.inputs['Color'])

stock=bp_flat('Blueprint | unprinted stock',BLUEPRINT_PALETTE['paper'])
nt=stock.node_tree
grp=nt.nodes.new('ShaderNodeGroup'); grp.node_tree=g
em=next(x for x in nt.nodes if x.type=='EMISSION')
nt.links.new(grp.outputs['Color'],em.inputs['Color'])
for key in ['paper','card','body','glass','sheet']:
    meaning(key,stock.name)
for key in ['primary','secondary','construction','depth']:
    material=bp_flat('Blueprint | '+key, BLUEPRINT_PALETTE[key])
    meaning(key,material.name)
for key in ['ink','heading','callout','cold','hot','flow','pivot','highlight','accent','access','data']:
    meaning(key,mat('primary').name)
for key in ['muted','dimension','hidden','drain','annotation','hatch']:
    meaning(key,mat('secondary').name)
meaning('grid',mat('construction').name)
# Remove fallback colours from the look's own palette.
SURFACE.palette.update({key:BLUEPRINT_PALETTE['primary'] for key in SURFACE.palette})
SURFACE.palette.update(BLUEPRINT_PALETTE)

world=bpy.data.worlds.get('Blueprint World') or bpy.data.worlds.new('Blueprint World')
scene.world=world; world.use_nodes=True
n,l=world.node_tree.nodes,world.node_tree.links
n.clear()
bg=n.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value=1
grp=n.new('ShaderNodeGroup'); grp.node_tree=g
l.new(grp.outputs['Color'],bg.inputs['Color'])
l.new(bg.outputs[0],n.new('ShaderNodeOutputWorld').inputs['Surface'])
look=coll('Look')
for ob in list(bpy.data.objects):
    if ob.type=='LIGHT': bpy.data.objects.remove(ob,do_unlink=True)
sun=bpy.data.objects.new('Blueprint | construction sun',bpy.data.lights.new('Blueprint sun','SUN'))
look.objects.link(sun); sun.data.energy=math.pi; sun.data.angle=math.radians(15)
sun.data.use_shadow=False
sun.rotation_euler=Vector((-.35,.35,.87)).to_track_quat('Z','Y').to_euler()
# Sun is deliberately invisible to the emission-only blueprint recipe.
scene.render.use_freestyle=True
scene.render.line_thickness_mode='ABSOLUTE'; scene.render.line_thickness=1
layer=scene.view_layers[0]; layer.use_freestyle=True
fs=layer.freestyle_settings; fs.use_culling=True
while len(fs.linesets): fs.linesets.remove(fs.linesets[0])
for name,width,outer in [('Outer contour',.7,True),('Technical detail',.35,False)]:
    lines=fs.linesets.new(name)
    lines.linestyle=bpy.data.linestyles.new('Blueprint | '+name)
    lines.linestyle.color=hex_rgb(BLUEPRINT_PALETTE['primary' if outer else 'secondary'])[:3]
    lines.linestyle.thickness=width
    lines.select_by_visibility=True; lines.visibility='VISIBLE'
    lines.select_silhouette=outer; lines.select_border=outer
    lines.select_contour=outer; lines.select_external_contour=outer
    lines.select_crease=not outer; lines.select_edge_mark=not outer
    lines.select_material_boundary=False
    lines.select_suggestive_contour=False
    lines.select_ridge_valley=False
# Decided: four supplied inks, with illuminated forms printed as grain.
PAPER=hex_rgb('#E8EFF8')
INK=hex_rgb('#172D59')
def printed_surface(name, tint, fill, shade):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes=True
    n,l=m.node_tree.nodes,m.node_tree.links
    n.clear()
    d=n.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value=(1,1,1,1)
    rgb=n.new('ShaderNodeShaderToRGB'); l.new(d.outputs[0],rgb.inputs[0])
    bw=n.new('ShaderNodeRGBToBW'); l.new(rgb.outputs[0],bw.inputs[0])
    density=n.new('ShaderNodeMapRange')
    density.inputs['From Min'].default_value=.1; density.inputs['From Max'].default_value=.85
    density.inputs['To Min'].default_value=fill+shade; density.inputs['To Max'].default_value=fill
    l.new(bw.outputs[0],density.inputs[0])
    tc=n.new('ShaderNodeTexCoord')
    mult=n.new('ShaderNodeVectorMath'); mult.operation='MULTIPLY'
    mult.inputs[1].default_value=(700,393.75,0); l.new(tc.outputs['Window'],mult.inputs[0])
    floor=n.new('ShaderNodeVectorMath'); floor.operation='FLOOR'; l.new(mult.outputs[0],floor.inputs[0])
    noise=n.new('ShaderNodeTexWhiteNoise'); l.new(floor.outputs[0],noise.inputs['Vector'])
    threshold=n.new('ShaderNodeMath'); threshold.operation='LESS_THAN'
    l.new(noise.outputs[0],threshold.inputs[0]); l.new(density.outputs[0],threshold.inputs[1])
    mix=n.new('ShaderNodeMixRGB'); mix.inputs[1].default_value=hex_rgb(tint); mix.inputs[2].default_value=INK
    l.new(threshold.outputs[0],mix.inputs[0])
    em=n.new('ShaderNodeEmission'); l.new(mix.outputs[0],em.inputs[0])
    l.new(em.outputs[0],n.new('ShaderNodeOutputMaterial').inputs[0])
    return m
for key,tint,fill,shade in [('body','#2E4D86',.04,.36),('glass','#A9BEDD',.03,.32),('paper','#E8EFF8',0,.38),('card','#E8EFF8',0,.38),('sheet','#172D59',0,.12),('pivot','#2E4D86',.12,.45)]:
    meaning(key,printed_surface('Print | '+key,tint,fill,shade).name)
sun.data.use_shadow=True
n,l=world.node_tree.nodes,world.node_tree.links
n.clear()
path=n.new('ShaderNodeLightPath')
sky=n.new('ShaderNodeBackground'); sky.inputs[0].default_value=(.15,.15,.15,1)
seen=n.new('ShaderNodeBackground'); seen.inputs[0].default_value=INK
mix=n.new('ShaderNodeMixShader')
l.new(path.outputs['Is Camera Ray'],mix.inputs[0]); l.new(sky.outputs[0],mix.inputs[1]); l.new(seen.outputs[0],mix.inputs[2])
l.new(mix.outputs[0],n.new('ShaderNodeOutputWorld').inputs[0])
scene['Decided']='Four inks: pale primary contours and words; blue-grey secondary dimensions; mid-blue construction; navy depth. Shader-to-RGB grain describes real form.'
print('Print shading ready.')
