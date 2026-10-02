# Shot 12: fewer instanced books
bpy.data.node_groups["S12 million books"].nodes["Mesh Line"].inputs["Count"].default_value = 400
[n for n in bpy.data.node_groups["S12 million books"].nodes if n.bl_idname == "GeometryNodeObjectInfo"][0].transform_space = "ORIGINAL"
