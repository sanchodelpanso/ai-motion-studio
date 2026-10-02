
X = 840.0; c = coll("12 at-scale")
fl = bpy.data.objects["Blueprint floor"]
for v in fl.data.vertices:
    if v.co.x > 1000: v.co.x = 2200
NB = 700
# book proto: one mesh, three material slots (cover can turn ochre via the wave shader)
bm = bmesh.new()
def add_box(bm, size, loc, mi, bev):
    me = rbox_mesh(*size, bev=bev)
    tmp = bmesh.new(); tmp.from_mesh(me)
    for v in tmp.verts: v.co += Vector(loc)
    for f in tmp.faces: f.material_index = mi
    m2 = bpy.data.meshes.new("tmp"); tmp.to_mesh(m2); tmp.free()
    bm.from_mesh(m2); bpy.data.meshes.remove(m2)
h = 1.25
add_box(bm, (0.7, 0.5, h), (0, 0, h/2), 0, 0.05)
add_box(bm, (0.712, 0.512, 0.07), (0, 0, 0.14), 1, 0.012)
add_box(bm, (0.712, 0.512, 0.07), (0, 0, h-0.14), 1, 0.012)
add_box(bm, (0.5, 0.03, 0.34), (0, -0.26, h*0.56), 2, 0.02)
pm = bpy.data.meshes.new("S12 book proto"); bm.to_mesh(pm); bm.free()
wm = M("Paper White").copy(); wm.name = "S12 Book Paper wave"
nt = wm.node_tree; bsdf = nt.nodes["Principled BSDF"]
geo = nt.nodes.new("ShaderNodeNewGeometry"); sep = nt.nodes.new("ShaderNodeSeparateXYZ")
lt = nt.nodes.new("ShaderNodeMath"); lt.operation = 'LESS_THAN'; lt.name = "wave x"
mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = 'RGBA'
mix.inputs["A"].default_value = (1,1,1,1); mix.inputs["B"].default_value = hexlin("#D9A54E")
nt.links.new(geo.outputs["Position"], sep.inputs[0]); nt.links.new(sep.outputs["X"], lt.inputs[0])
nt.links.new(lt.outputs[0], mix.inputs["Factor"]); nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
lt.inputs[1].default_value = X - 10
for m in (wm, M("Blue Accent"), M("Card White")): pm.materials.append(m)
proto = obj("S12 book proto", pm, c, (X, -40, -20))
proto.hide_render = True; proto.hide_viewport = True
# instancer
ng = bpy.data.node_groups.new("S12 million books", "GeometryNodeTree")
ng.interface.new_socket("Geometry", in_out='INPUT', socket_type='NodeSocketGeometry')
ng.interface.new_socket("Geometry", in_out='OUTPUT', socket_type='NodeSocketGeometry')
sW = ng.interface.new_socket("Wave", in_out='INPUT', socket_type='NodeSocketFloat')
sR = ng.interface.new_socket("Reveal", in_out='INPUT', socket_type='NodeSocketFloat')
N = ng.nodes
gi = N.new("NodeGroupInput"); go = N.new("NodeGroupOutput")
line = N.new("GeometryNodeMeshLine"); line.mode = 'OFFSET'; line.inputs["Count"].default_value = NB; line.inputs["Offset"].default_value = (1.0, 0, 0)
oi = N.new("GeometryNodeObjectInfo"); oi.inputs["Object"].default_value = proto; oi.inputs["As Instance"].default_value = True; oi.transform_space = 'RELATIVE'
iop = N.new("GeometryNodeInstanceOnPoints")
pos = N.new("GeometryNodeInputPosition"); sx = N.new("ShaderNodeSeparateXYZ")
d = N.new("ShaderNodeMath"); d.operation = 'SUBTRACT'
dv = N.new("ShaderNodeMath"); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = 2.2
sq = N.new("ShaderNodeMath"); sq.operation = 'MULTIPLY'
ng_ = N.new("ShaderNodeMath"); ng_.operation = 'MULTIPLY'; ng_.inputs[1].default_value = -1.0
ex = N.new("ShaderNodeMath"); ex.operation = 'EXPONENT'
amp = N.new("ShaderNodeMath"); amp.operation = 'MULTIPLY'; amp.inputs[1].default_value = 0.75
cv = N.new("ShaderNodeCombineXYZ")
tr = N.new("GeometryNodeTranslateInstances")
lt2 = N.new("ShaderNodeMath"); lt2.operation = 'LESS_THAN'
sc = N.new("GeometryNodeScaleInstances")
L = ng.links.new
L(line.outputs["Mesh"], iop.inputs["Points"]); L(oi.outputs["Geometry"], iop.inputs["Instance"])
L(pos.outputs["Position"], sx.inputs[0]); L(sx.outputs["X"], d.inputs[0]); L(gi.outputs["Wave"], d.inputs[1])
L(d.outputs[0], dv.inputs[0]); L(dv.outputs[0], sq.inputs[0]); L(dv.outputs[0], sq.inputs[1]); L(sq.outputs[0], ng_.inputs[0]); L(ng_.outputs[0], ex.inputs[0]); L(ex.outputs[0], amp.inputs[0])
L(amp.outputs[0], cv.inputs["Z"]); L(iop.outputs["Instances"], tr.inputs["Instances"]); L(cv.outputs[0], tr.inputs["Translation"])
L(sx.outputs["X"], lt2.inputs[0]); L(gi.outputs["Reveal"], lt2.inputs[1])
L(tr.outputs["Instances"], sc.inputs["Instances"]); L(lt2.outputs[0], sc.inputs["Scale"])
L(sc.outputs["Instances"], go.inputs["Geometry"])
me = bpy.data.meshes.new("S12 million books host")
host = obj("S12 million books", me, c, (X, 0, SHELF_Z))
mod = host.modifiers.new("books", "NODES"); mod.node_group = ng
idW = sW.identifier; idR = sR.identifier
host["wave_id"] = idW; host["reveal_id"] = idR
# the long shelf itself
sh = empty("S12 long shelf", c, (X, 0, SHELF_Z))
box("S12 long shelf base", (NB+2, 0.9, 0.16), c, (NB/2 - 1.0, 0, -0.08), "Blue Mid", bev=0.03, parent=sh)
box("S12 long shelf back", (NB+2, 0.08, 1.5), c, (NB/2 - 1.0, 0.42, 0.75), "Blue Light", bev=0.02, parent=sh)
box("S12 long shelf end post", (0.14, 0.9, 1.7), c, (-1.07, 0, 0.7), "Blue Mid", bev=0.03, parent=sh)
print(idW, idR)
