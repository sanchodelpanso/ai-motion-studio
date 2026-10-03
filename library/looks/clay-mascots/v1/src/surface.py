"""Decided: soft matte clay toy photography. Every surface is one 'clay' Principled (roughness 0.62, specular
IOR level 0.18, a faint white sheen for the lighter rim on top edges, a whisper of large-scale bump for
softness on big faces: never a hotspot) tinted per meaning. Light: one big soft sun key from the top left and a
little in front (angle 30 deg, so contact shadows are short, fully blurred, fall down-right), a weak warm fill
sun from the right, a faint rim from behind; heavy fill comes from a warm putty world (#B9B1A6) so every shadow
is a tinted warm grey, never black. Camera rays see the paper #ECE8E1, and each station stands on its own
seamless clay cyclorama (lib.cyclorama, built in world.py) whose cove is the soft horizon. Standard view
transform so the hexes read true; EEVEE with fast GI for the occlusion pools; no Freestyle, no bloom, light
motion blur. Meanings: paper (floor), hero orange, warm putty, slate, apricot, mint (rare: right answer only),
near (eyes and chips), warm2 (inset lines and fields), card (cream word tiles), type (cream chip type),
pool (the soft occlusion disc under characters). ink -> near, accent -> hero, so library defaults stay in palette.
"""
PAPER = "#ECE8E1"
INKS = {
    "hero": "#E06A3E",  # hero orange: the mascot and the active part
    "warm": "#DDD7CB",  # warm putty for devices, props and inactive parts
    "slate": "#56656C",  # slate blue-grey for cards, screens and dark props
    "apricot": "#F2A65E",  # apricot for partner items and warm secondary segments
    "mint": "#8FD3BE",  # mint, rare: success, the right answer
    "near": "#1F1D1B",  # near-black eyes and label chips
    "warm2": "#D3CEC6",  # warm light grey placeholder lines and inset fields
}

# ---- render: EEVEE, true hexes, soft GI, a touch of motion blur -------------------------------------------
stylised_render(filter_size=1.2)
scene.render.use_freestyle = False
scene.eevee.taa_render_samples = 32
scene.eevee.use_shadows = True
scene.eevee.shadow_ray_count = 2
scene.eevee.shadow_step_count = 6
scene.eevee.use_fast_gi = True
scene.eevee.fast_gi_distance = 0.6
scene.eevee.use_raytracing = False
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.35
scene.view_settings.exposure = 0.0

# ---- world: the camera sees paper; the scene is filled by a warm putty sky (heavy, tinted fill) ----------
paper_world(PAPER, sky="#B9B7B4")

# ---- lights: soft top-left key, weak warm fill, faint rim ---------------------------------------------------
key, fill, rim = studio_lights(key=1.65, fill=0.3, rim=0.4)
key.data.angle = math.radians(30)
key.rotation_euler = Vector((-0.45, -0.55, 1.0)).to_track_quat("Z", "Y").to_euler()
key.data.color = hexlin("#FFFDFA")[:3]
fill.data.angle = math.radians(40)
fill.rotation_euler = Vector((0.9, -0.6, 0.45)).to_track_quat("Z", "Y").to_euler()
fill.data.color = hexlin("#F7EEE6")[:3]
fill.data.use_shadow = False
rim.data.angle = math.radians(30)
rim.rotation_euler = Vector((0.15, 1.0, 0.7)).to_track_quat("Z", "Y").to_euler()
rim.data.use_shadow = False


# ---- the clay: one matte material every meaning copies ------------------------------------------------------
def _clay(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = hexlin(PAPER)
    b.inputs["Roughness"].default_value = 0.62
    b.inputs["Specular IOR Level"].default_value = 0.18
    b.inputs["Sheen Weight"].default_value = 0.25
    b.inputs["Sheen Roughness"].default_value = 0.6
    b.inputs["Sheen Tint"].default_value = (1, 0.97, 0.92, 1)
    # the faintest softness on large faces: a slow, very shallow bump
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 3.0
    nz.inputs["Detail"].default_value = 2.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.035
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(b.outputs["BSDF"], out.inputs["Surface"])
    m.use_fake_user = True
    return m


_clay("Clay Base")
meaning("clay", "Clay Base")

# Principled materials by meaning, the same in every shot.
meaning("paper", hex=PAPER, like="clay")
meaning("card", hex="#F4F1EB", like="clay")      # cream word tiles and answer faces
meaning("type", hex="#F1ECE2", like="clay")      # cream type on near-black chips
# The colour language: one meaning per legend colour.
meaning("hero", hex=INKS["hero"], like="clay")        # hero orange: the mascot and the active part
meaning("warm", hex=INKS["warm"], like="clay")        # warm putty for devices, props and inactive parts
meaning("slate", hex=INKS["slate"], like="clay")      # slate blue-grey for cards, screens and dark props
meaning("apricot", hex=INKS["apricot"], like="clay")  # apricot for partner items and warm secondary segments
meaning("mint", hex=INKS["mint"], like="clay")        # mint, rare: success, the right answer
meaning("near", hex=INKS["near"], like="clay")        # near-black eyes and label chips
meaning("warm2", hex=INKS["warm2"], like="clay")      # warm light grey placeholder lines and inset fields
# Library defaults stay inside the palette.
meaning("ink", hex=INKS["near"], like="clay")
meaning("accent", hex=INKS["hero"], like="clay")
# Near-black eyes: a touch more roughness, no sheen, so they read as matte dots.
_eye = meaning("eye", hex=INKS["near"], like="clay")
_eb = next(n for n in _eye.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
_eb.inputs["Roughness"].default_value = 0.75
_eb.inputs["Sheen Weight"].default_value = 0.0


# ---- the occlusion pool: a soft radial disc of darker warm floor under every character ---------------------
def _pool(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.42, 0.42, 0.42, 1)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = hexlin("#8C8378")
    em.inputs["Strength"].default_value = 0.0
    dif = nt.nodes.new("ShaderNodeBsdfDiffuse")
    dif.inputs["Color"].default_value = hexlin("#7E766C")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(tc.outputs["Object"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(dif.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    try:
        m.surface_render_method = "BLENDED"
    except AttributeError:
        m.blend_method = "BLEND"
    m.use_fake_user = True
    return m


meaning("pool", _pool("Clay Pool"))
