
X = 490.0; Y = 0.0
c = coll("07 zoom-out")
if "City Clay" not in bpy.data.materials:
    m = M("Paper White").copy(); m.name = "City Clay"
    a = m.node_tree.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"
    m.node_tree.links.new(a.outputs["Color"], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
random.seed(11)
palette = [hexlin("#B3A6B0"), hexlin("#ADAA85"), hexlin("#C3CDE6"), hexlin("#9AA6C8"), hexlin("#E4E7EE"), hexlin("#B3A6B0"), hexlin("#ADAA85")]
bm = bmesh.new()
col_layer = bm.loops.layers.color.new("Col")
NX, NY = 120, 96
cell = 0.84
for ix in range(NX):
    for iy in range(NY):
        gx = ix - NX//2; gy = iy - NY//2
        if gy == 0 and -3 <= gx <= 2: continue          # our six cells
        if random.random() < 0.18: continue              # free space here and there
        h = random.choice([0.15, 0.2, 0.3, 0.35, 0.45, 0.6, 0.8]) * (1.0 + 0.4*random.random())
        if abs(gy) <= 2 and -6 <= gx <= 5: h = 0.12 + 0.1*random.random()
        x0, y0 = gx + 0.5 - cell/2, gy - cell/2
        vs = [bm.verts.new((x0+dx*cell, y0+dy*cell, dz*h)) for dz in (0,1) for dy in (0,1) for dx in (0,1)]
        quads = [(4,5,7,6), (0,1,5,4), (1,3,7,5), (3,2,6,7), (2,0,4,6)]
        colr = random.choice(palette)
        shade = 0.8 + 0.4*random.random()
        colr = tuple(min(1, v*shade) for v in colr[:3]) + (1.0,)
        for q in quads:
            f = bm.faces.new([vs[i] for i in q])
            for l in f.loops: l[col_layer] = colr
me = bpy.data.meshes.new("S07 memory city"); bm.to_mesh(me); bm.free()
me.materials.append(M("City Clay"))
city = obj("S07 memory city", me, c, (X, Y, 0))
# a base slab under the city
box("S07 city base", (NX+2, NY+2, 0.2), c, (X+0.5, Y, -0.09), "Blue Deep", bev=0.1)
# our strip: six white blocks with their values on top
strip = empty("S07 our strip", c, (X, Y, 0))
for i, v in enumerate(VALS):
    gx = i - 3
    box(f"S07 our cell {v}", (0.9, 0.9, 0.7), c, (gx+0.5, 0, 0.35), "Paper White", bev=0.07, parent=strip)
    t = text(f"S07 our cell {v} num", str(v), c, size=0.42, loc=(gx+0.5, 0, 0.71), parent=strip, extrude=0.02, facing=False)
box("S07 our strip glow", (6.3, 1.2, 0.08), c, (0, 0, 0.04), "Sage Glow", bev=0.04, parent=strip)
print(len(me.polygons))
