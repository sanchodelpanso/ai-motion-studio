# The look, in three layers every other part of the library reads its defaults from. A restyle changes one
# layer and replays the shots:
#   SURFACE  what things are made of: materials by meaning, and the colours of meanings the kit lacks
#   FORM     how things are shaped: bevels, type faces, type depth
#   MOTION   how things move: entrance lengths, overshoot, eases, camera energy
# Shot code names a meaning ("access", "ink"), never a colour or a material of its own, and leaves sizes of
# bevels and lengths of pops to these layers, so a new look reaches every shot without touching it.
#
# The library is run into the script namespace (bridge.py, load_library), so these imports are what every
# script can use without importing.
import bpy, bmesh, json, math, mathutils, random
from mathutils import Vector, Euler, Matrix


class _Layer:
    """A style layer: its values read as attributes (FORM.bevel). Change it with style(form={...}). Not a
    dict, so a value can be called anything (MOTION.pop) without meeting a dict method."""
    def __init__(self, **values):
        self.__dict__.update(values)

    def __repr__(self):
        return repr(self.__dict__)


SURFACE = _Layer(
    # meaning -> the name of a material in the file (the look kit's or one made with meaning()).
    meanings={},
    # The colour a meaning gets when the file has no material for it: a neutral, readable default.
    palette={
        "paper": "#F4EFE6", "card": "#FFFFFF", "ink": "#1E2430", "muted": "#8A8F98", "accent": "#3A6FD8",
        "access": "#9FB48E", "error": "#C9664F", "cost": "#D9A54E", "data": "#958591", "highlight": "#F2C94C",
    },
)

FORM = _Layer(
    bevel=0.05,            # rounding of box edges, metres (capped at half the smallest side)
    segments=3,            # bevel segments
    extrude=0.03,          # depth of body type
    title_extrude=0.06,    # depth of headline type
    text_bevel=0.0,        # keep 0 when the look draws Freestyle lines: every bevel is more edges to trace
    text_resolution=3,     # curve segments per letter edge; 3 reads fine at 1080p
    font="/System/Library/Fonts/Supplemental/Arial Black.ttf",
    label_font="/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf",
    mono_font="/System/Library/Fonts/Menlo.ttc",
    smooth=True,           # smooth shading on round things
)

MOTION = _Layer(
    pop=8,                 # frames for an entrance pop
    overshoot=1.1,         # how far a pop overshoots (1.0 = none)
    unpop=6,               # frames for an exit
    slam=1.6,              # start scale of a slam (type and stamps hitting the frame)
    land=7,                # frames a landing squash takes to settle
    squash=0.88,           # height at the bottom of a landing
    move="EXPO",           # interpolation of a snap move
    stagger=3,             # frames between items of a staggered group
    camera="BEZIER",       # interpolation of camera keys
    shake=0.05,            # camera shake strength, metres
    punch=5,               # frames of a punch-in
    whip=8,                # frames of a whip pan
    flash=0.35,            # strength of a cut flash
)


def style(surface=None, form=None, motion=None):
    """Change the look's layers: style(form={"bevel": 0.12}, motion={"overshoot": 1.25}). Shots built after
    (or replayed) take the new values; a material meaning goes through meaning() instead."""
    for layer, values in ((SURFACE, surface), (FORM, form), (MOTION, motion)):
        for k, v in (values or {}).items():
            if isinstance(getattr(layer, k, None), dict) and isinstance(v, dict):
                getattr(layer, k).update(v)
            else:
                setattr(layer, k, v)


def hexlin(h):
    """A hex colour ("#9FB48E") as the linear RGBA Blender's colour sockets take."""
    h = h.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((c / 12.92) if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb) + (1.0,)


_warned = set()


def _meanings():
    """Meaning -> material name: what this session mapped, over what the file remembers (scene["csm_meanings"]),
    so a mapping made when the look was built holds in every later session."""
    try:
        saved = json.loads(bpy.context.scene.get("csm_meanings", "{}"))
    except ValueError:
        saved = {}
    return {**saved, **SURFACE.meanings}


def _remember(name, material_name):
    SURFACE.meanings[name] = material_name
    bpy.context.scene["csm_meanings"] = json.dumps(_meanings())


def _find(name):
    """A material by exact name, then by a meaning mapped to it, then one whose name has the word in it."""
    mats = bpy.data.materials
    if name in mats:
        return mats[name]
    mapped = _meanings().get(name)
    if mapped and mapped in mats:
        return mats[mapped]
    word = name.lower()
    hits = [m for m in mats if word in m.name.lower().split()]
    return min(hits, key=lambda m: len(m.name)) if hits else None


def _tint(m, color, emission=0.0):
    """Set a material's colour where it has one: a Principled BSDF's base colour, else an Emission's."""
    if m.node_tree is None:
        m.diffuse_color = color
        return
    for node in m.node_tree.nodes:
        if node.bl_idname == "ShaderNodeBsdfPrincipled":
            node.inputs["Base Color"].default_value = color
            if emission:
                node.inputs["Emission Color"].default_value = color
                node.inputs["Emission Strength"].default_value = emission
            return
    for node in m.node_tree.nodes:
        if node.bl_idname == "ShaderNodeEmission":
            node.inputs["Color"].default_value = color
            if emission:
                node.inputs["Strength"].default_value = emission
            return
    m.diffuse_color = color


def meaning(name, material=None, hex=None, like=None, emission=0.0):
    """Give a meaning its material. meaning("access", "Sage Access") maps it to a material in the file (or
    meaning("access", ink_material(...)), the material itself);
    meaning("access", hex="#9FB48E", like="card") makes "access" by copying the material `like` resolves to
    (so it keeps the look's shading) in that colour; emission > 0 makes it glow. Returns the material."""
    if material:
        # A material itself (what flat_material and ink_material return) or its name.
        material = getattr(material, "name", material)
        _remember(name, material)
        return bpy.data.materials[material]
    base = _find(like) if like else None
    m = base.copy() if base else bpy.data.materials.new(name + " new")
    if not base:
        try:
            m.use_nodes = True
        except (AttributeError, TypeError):
            pass
    if hex or not base:
        _tint(m, hexlin(hex or SURFACE.palette.get(name, "#9A9A9A")), emission)
    # Kept in the file even before anything uses it: Blender drops unused data when it saves.
    m.use_fake_user = True
    # Made again (a restyle): everything that wore the meaning wears the new material.
    old = bpy.data.materials.get(name)
    if old is not None and old != m:
        old.user_remap(m)
        bpy.data.materials.remove(old)
    m.name = name
    _remember(name, m.name)
    return m


def mat(name):
    """The material for a meaning or a material name: mat("ink"), mat("Paper White"). A meaning the file has
    no material for gets a plain one in SURFACE.palette's colour (said once); map it properly with meaning()."""
    if not isinstance(name, str):
        return name
    m = _find(name)
    if m is not None:
        return m
    if name not in _warned:
        _warned.add(name)
        print('mat("%s"): no material for it in the file, so a plain one was made. Map it with meaning().' % name)
    return meaning(name)


def font(kind="title"):
    """A type face: "title", "label", "mono", or a path to a font file."""
    path = {"title": FORM.font, "label": FORM.label_font, "mono": FORM.mono_font}.get(kind, kind)
    try:
        return bpy.data.fonts.load(path, check_existing=True)
    except (RuntimeError, OSError):
        return bpy.data.fonts.get("Bfont Regular") or next(iter(bpy.data.fonts), None)
