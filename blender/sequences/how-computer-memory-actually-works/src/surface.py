"""Decided: a realistic look for a hardware film, on a dark graphite stage.
- Stage: the animatic's charcoal (#1B1D21) as a real set. The camera sees a soft vertical gradient (lighter haze
  at the horizon, near-black above). A satin graphite floor fades into that horizon colour with distance from
  the lens, so every set sits in a pool and falls off into darkness. No outlines (no Freestyle).
- Light: three studio suns (warm key from the front left, cool soft fill, strong cool rim from behind) and a dim
  sky. Subtle bloom: only emissive things (signals, glowing cells, type) bloom. Motion blur is on.
- Colour language, every shot, never decoration: amber = CPU cache and the hands (satin anodised, its "glow"
  for lit cells and moving data), teal = RAM and the desk, blue = storage, the SSD and the warehouse. Each has
  a solid meaning ("amber") and a glowing one ("amber glow") for signals and data in motion.
- Neutrals carry everything else: "graphite" (bodies, frames), "silicon" (chip packages, glossy near-black),
  "metal" (brushed aluminium: CPU lid, legs, contacts), "clay" (the person, a matte mannequin), "paper"
  (the papers), "glass" (imagined or ghost things), "ink" (type: warm white with a faint glow so it reads on
  the dark), "muted" (secondary labels, addresses). "error" (muted red) only for power off and "no".
- Colour management: AgX with the Punchy look, so the three inks keep their saturation.
"""
PAPER = "#F4EFE6"
STAGE = "#1B1D21"   # the animatic's background
HORIZON = "#24272D"  # where the floor meets the sky
SKY_TOP = "#0E0F12"
INKS = {
    "amber": "#E0A84F",  # Amber: CPU cache (in your hands)
    "teal": "#5FA8A0",  # Teal: RAM (on the desk)
    "blue": "#6F86B8",  # Blue: storage, SSD or hard drive (the warehouse)
}


def pbr(name, hex, rough=0.45, metal=0.0, coat=0.0, emit=0.0, alpha=1.0, trans=0.0, ior=1.45):
    """A Principled material made from scratch (made again on every build)."""
    old = bpy.data.materials.get(name)
    m = old or bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    col = hexlin(hex)
    b.inputs["Base Color"].default_value = col
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.15
    b.inputs["IOR"].default_value = ior
    b.inputs["Transmission Weight"].default_value = trans
    if emit:
        b.inputs["Emission Color"].default_value = col
        b.inputs["Emission Strength"].default_value = emit
    if alpha < 1.0:
        b.inputs["Alpha"].default_value = alpha
        try:
            m.surface_render_method = "BLENDED"
        except AttributeError:
            pass
    m.use_fake_user = True
    return m


# ---- the world: a gradient the camera sees, a dim sky that lights -------------------------------------
w = bpy.data.worlds.get("Look World") or bpy.data.worlds.new("Look World")
scene.world = w
nt = w.node_tree
nt.nodes.clear()
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
nt.links.new(tc.outputs["Generated"], sep.inputs[0])
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.interpolation = "EASE"
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = hexlin(HORIZON)
ramp.color_ramp.elements[1].position = 0.45
ramp.color_ramp.elements[1].color = hexlin(SKY_TOP)
nt.links.new(sep.outputs["Z"], ramp.inputs[0])
seen = nt.nodes.new("ShaderNodeBackground")
nt.links.new(ramp.outputs[0], seen.inputs[0])
lit = nt.nodes.new("ShaderNodeBackground")
lit.inputs["Color"].default_value = hexlin("#3A3F4A")
lit.inputs["Strength"].default_value = 1.0
path = nt.nodes.new("ShaderNodeLightPath")
mix = nt.nodes.new("ShaderNodeMixShader")
nt.links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
nt.links.new(lit.outputs[0], mix.inputs[1])
nt.links.new(seen.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], nt.nodes.new("ShaderNodeOutputWorld").inputs["Surface"])

# ---- light: warm key, cool fill, cool rim ---------------------------------------------------------------
key, fill, rim = studio_lights(key=3.2, fill=1.0, rim=2.2)
key.data.color = (1.0, 0.93, 0.84)
key.data.angle = math.radians(5)
fill.data.color = (0.80, 0.88, 1.0)
fill.data.use_shadow = False
rim.data.color = (0.78, 0.86, 1.0)

# ---- render: EEVEE, motion blur, bloom on emission only, AgX Punchy ---------------------------------------
scene.render.engine = "BLENDER_EEVEE"
scene.render.use_freestyle = False
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.5
scene.eevee.use_raytracing = False
scene.eevee.taa_render_samples = 32
scene.eevee.use_shadows = True
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Punchy"
except TypeError:
    pass

tree = bpy.data.node_groups.get("Look Compositor")
if tree:
    bpy.data.node_groups.remove(tree)
tree = bpy.data.node_groups.new("Look Compositor", "CompositorNodeTree")
tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
rl = tree.nodes.new("CompositorNodeRLayers")
glare = tree.nodes.new("CompositorNodeGlare")
glare.inputs["Type"].default_value = "Bloom"
glare.inputs["Threshold"].default_value = 1.2
glare.inputs["Strength"].default_value = 0.35
glare.inputs["Size"].default_value = 0.5
gout = tree.nodes.new("NodeGroupOutput")
tree.links.new(rl.outputs["Image"], glare.inputs["Image"])
tree.links.new(glare.outputs["Image"], gout.inputs["Image"])
scene.compositing_node_group = tree

# ---- the floor: satin graphite fading into the horizon with distance from the lens -----------------------
fl = pbr("Stage Floor", "#121417", rough=0.6)
fnt = fl.node_tree
b = fnt.nodes["Principled BSDF"]
b.inputs["Specular IOR Level"].default_value = 0.25
camd = fnt.nodes.new("ShaderNodeCameraData")
fade = fnt.nodes.new("ShaderNodeMapRange")
fade.inputs["From Min"].default_value = 14.0
fade.inputs["From Max"].default_value = 50.0
fade.interpolation_type = "SMOOTHSTEP"
fnt.links.new(camd.outputs["View Distance"], fade.inputs["Value"])
mixc = fnt.nodes.new("ShaderNodeMix")
mixc.data_type = "RGBA"
mixc.inputs["A"].default_value = hexlin("#121417")
mixc.inputs["B"].default_value = hexlin(HORIZON)
fnt.links.new(fade.outputs[0], mixc.inputs["Factor"])
fnt.links.new(mixc.outputs["Result"], b.inputs["Base Color"])
# far floor turns emissive at the horizon colour so it matches the sky exactly, unlit
emi = fnt.nodes.new("ShaderNodeEmission")
emi.inputs["Color"].default_value = hexlin(HORIZON)
mixs = fnt.nodes.new("ShaderNodeMixShader")
fnt.links.new(fade.outputs[0], mixs.inputs[0])
fnt.links.new(b.outputs[0], mixs.inputs[1])
fnt.links.new(emi.outputs[0], mixs.inputs[2])
fnt.links.new(mixs.outputs[0], fnt.nodes["Material Output"].inputs["Surface"])
meaning("floor", fl)

# ---- materials by meaning, the same in every shot ----------------------------------------------------------
meaning("paper", pbr("Paper", PAPER, rough=0.72))
meaning("card", pbr("Card", "#E9E6E0", rough=0.55))
meaning("ink", pbr("Type Ink", "#EEE9E0", rough=0.4, emit=0.35))
meaning("muted", pbr("Type Muted", "#8A8F98", rough=0.5, emit=0.12))
meaning("graphite", pbr("Graphite", "#2C2F36", rough=0.5))
meaning("silicon", pbr("Silicon", "#121419", rough=0.22, coat=0.6))
meaning("metal", pbr("Brushed Metal", "#B9BDC5", rough=0.32, metal=1.0))
meaning("clay", pbr("Mannequin Clay", "#B9B2A7", rough=0.68))
meaning("glass", pbr("Ghost Glass", "#DCE6F2", rough=0.08, alpha=0.28, emit=0.08))
meaning("error", pbr("Power Red", "#C9664F", rough=0.4))
# The colour language: one meaning per legend colour, solid and glowing.
meaning("amber", pbr("Amber Cache", INKS["amber"], rough=0.34, coat=0.4))  # CPU cache (in your hands)
meaning("teal", pbr("Teal RAM", INKS["teal"], rough=0.5, coat=0.08))  # RAM (on the desk)
meaning("blue", pbr("Blue Storage", INKS["blue"], rough=0.45, coat=0.2))  # storage, SSD or hard drive (the warehouse)
meaning("amber glow", pbr("Amber Glow", INKS["amber"], rough=0.3, emit=4.0))
meaning("teal glow", pbr("Teal Glow", INKS["teal"], rough=0.3, emit=4.0))
meaning("blue glow", pbr("Blue Glow", INKS["blue"], rough=0.3, emit=4.0))
meaning("accent", "Amber Cache")
