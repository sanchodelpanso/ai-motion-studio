# Runs inside Blender: `blender --background --python bridge.py`. Blender normally executes a script and
# exits, so this one blocks on stdin instead and serves one JSON request per line for the life of the
# process. That keeps a single .blend alive across a whole authoring session, so a model can build a body,
# look at it, and then add the arms to the same scene rather than re-running a script from scratch.
#
# Blender writes plenty of its own text to stdout (Metal device banners, render progress, addon noise), so
# every reply is one line tagged with a sentinel and the Node side reads only those.
import base64
import contextlib
import inspect
import io
import json
import math
import os
import re
import sys
import time
import traceback

import bpy
import mathutils

SENTINEL = "##CSMOTION##"


def send(payload):
    sys.stdout.write(SENTINEL + json.dumps(payload) + "\n")
    sys.stdout.flush()


# ---- scene inspection ----

def world_bounds(objects):
    """Combined world-space bounding box, as (min, max) or None when nothing has one."""
    lo = [math.inf] * 3
    hi = [-math.inf] * 3
    for ob in objects:
        if ob.type not in {"MESH", "CURVE", "SURFACE", "META", "FONT"}:
            continue
        for corner in ob.bound_box:
            p = ob.matrix_world @ mathutils.Vector(corner)
            for i in range(3):
                lo[i] = min(lo[i], p[i])
                hi[i] = max(hi[i], p[i])
    return None if lo[0] == math.inf else (lo, hi)


def r3(v):
    return [round(float(x), 4) for x in v]


def describe_object(ob):
    out = {
        "name": ob.name,
        "type": ob.type,
        "location": r3(ob.location),
        "rotation": r3([math.degrees(a) for a in ob.rotation_euler]),
        "scale": r3(ob.scale),
        "dimensions": r3(ob.dimensions),
        "parent": ob.parent.name if ob.parent else None,
        "visible": not ob.hide_render,
    }
    if ob.type == "MESH":
        out["vertices"] = len(ob.data.vertices)
        out["faces"] = len(ob.data.polygons)
        out["materials"] = [m.name for m in ob.data.materials if m]
        shape_keys = getattr(ob.data, "shape_keys", None)
        if shape_keys:
            out["shapeKeys"] = [k.name for k in shape_keys.key_blocks]
    if ob.modifiers:
        out["modifiers"] = [{"name": m.name, "type": m.type} for m in ob.modifiers]
    if ob.type == "ARMATURE":
        out["bones"] = [b.name for b in ob.data.bones]
    if ob.parent_type == "BONE" and ob.parent_bone:
        out["parentBone"] = ob.parent_bone
    return out


def count_fcurves(action):
    """Blender 4.4 moved f-curves into layers > strips > channelbags; older files keep them on the action."""
    curves = getattr(action, "fcurves", None)
    if curves is not None:
        return len(curves)
    total = 0
    for layer in getattr(action, "layers", []):
        for strip in getattr(layer, "strips", []):
            for bag in getattr(strip, "channelbags", []):
                total += len(bag.fcurves)
    return total


def describe_actions():
    """Every action in the file with its frame range: these become the glTF clips on export."""
    out = []
    for action in bpy.data.actions:
        start, end = action.frame_range
        users = [ob.name for ob in bpy.data.objects
                 if ob.animation_data and ob.animation_data.action == action]
        out.append({
            "name": action.name,
            "frameStart": round(float(start), 2),
            "frameEnd": round(float(end), 2),
            "users": users,
            "fcurves": count_fcurves(action),
        })
    return out


def scene_info():
    scene = bpy.context.scene
    objects = list(scene.objects)
    bounds = world_bounds(objects)
    info = {
        "objects": [describe_object(ob) for ob in objects],
        "actions": describe_actions(),
        "frameStart": scene.frame_start,
        "frameEnd": scene.frame_end,
        "fps": scene.render.fps,
        "engine": scene.render.engine,
        "totalVertices": sum(len(ob.data.vertices) for ob in objects if ob.type == "MESH"),
        "totalFaces": sum(len(ob.data.polygons) for ob in objects if ob.type == "MESH"),
        "camera": scene.camera.name if scene.camera else None,
        "resolution": [scene.render.resolution_x, scene.render.resolution_y],
        "physics": physics_of(scene),
        "markers": [{"name": m.name, "frame": m.frame, "camera": m.camera.name if m.camera else None}
                    for m in sorted(scene.timeline_markers, key=lambda m: m.frame)],
        "file": bpy.data.filepath,
    }
    if bounds:
        lo, hi = bounds
        info["bounds"] = {
            "min": r3(lo),
            "max": r3(hi),
            "size": r3([hi[i] - lo[i] for i in range(3)]),
            "center": r3([(hi[i] + lo[i]) / 2 for i in range(3)]),
        }
    return info


# ---- operations ----

WORKSPACE = "CS Motion"
# The shot a headless Blender opened or started: the one existing file `save` may write over. A Blender started
# after a crash holds an empty scene, and saving that would erase the shot.
SHOT_PATH = None


def reset_namespace():
    """Forget the helpers earlier scripts defined, so a new request starts from nothing."""
    SCRIPT_GLOBALS.clear()
    SCRIPT_GLOBALS.update({"__name__": "__csmotion__", "bpy": bpy, "mathutils": mathutils, "math": math})


def set_metric(scene):
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.frame_start = 1
    scene.frame_end = 1


def op_reset(_req):
    """Clear the workspace. Headless, that is an empty file. In a Blender the user has open it is a fresh,
    empty scene named "CS Motion": the one an earlier request made is removed with everything only it
    used, and the user's own scenes are never touched."""
    global SHOT_PATH
    reset_namespace()
    if not globals().get("LIVE", False):
        SHOT_PATH = None
        bpy.ops.wm.read_factory_settings(use_empty=True)
        set_metric(bpy.context.scene)
        load_library()
        return {"ok": True, "scene": bpy.context.scene.name}

    old = [sc for sc in bpy.data.scenes if sc.get("csmotion_workspace")]
    fresh = bpy.data.scenes.new(WORKSPACE + " (new)")
    fresh["csmotion_workspace"] = True
    set_metric(fresh)
    for window in bpy.context.window_manager.windows:
        if window.scene in old or window.scene is None:
            window.scene = fresh
    # Show the workspace, so the user sees what is being built.
    window = bpy.context.window or (bpy.context.window_manager.windows[0] if bpy.context.window_manager.windows else None)
    if window is not None:
        window.scene = fresh
    removed = 0
    for sc in old:
        for ob in list(sc.objects):
            # Only what lives in the old workspace alone; an object linked into a user scene stays.
            if all(other in old for other in ob.users_scene):
                bpy.data.objects.remove(ob, do_unlink=True)
                removed += 1
        bpy.data.scenes.remove(sc)
    try:
        bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=False, do_recursive=True)
    except Exception:
        pass  # Older Blenders; the leftovers are unused data, harmless.
    fresh.name = WORKSPACE
    load_library(scene=fresh)
    return {"ok": True, "scene": fresh.name, "removed": removed}


def workspace_is_ours(scene):
    return not globals().get("LIVE", False) or bool(scene.get("csmotion_workspace"))


# The motion library (tools/blender/csm): run into the script namespace whenever a file opens, so every
# script has kf, pop, box, text, make_cam, shot(3)… without defining them, and a restart loses none of it.
# A live Blender has no __file__ for this module; its loader sets LIB_DIR.
LIB_DIR = globals().get("LIB_DIR") or os.path.join(os.path.dirname(os.path.abspath(globals().get("__file__") or ".")), "csm")
LIB_FILES = ("style", "timing", "keys", "build", "camera", "finish")
# Each part of the library and the names it defines, for blender_help.
LIB_INDEX = {}
# The library's own namespace: its functions call each other here, so a script that names a variable after one of
# them (obj = …, box = …) changes its own namespace and never breaks the library.
LIB = {}


def load_library(setup=None, scene=None):
    """Run the library into the script namespace, bound to `scene` and the storyboard's shot map (`setup`,
    the shot_open request). Returns what failed to load, which leaves the rest usable."""
    sc = scene or bpy.context.scene
    own = "__csmotion_lib__"
    LIB.clear()
    LIB.update({"__name__": own, "bpy": bpy, "mathutils": mathutils, "math": math, "scene": sc})
    problems = []
    for part in LIB_FILES:
        path = os.path.join(LIB_DIR, part + ".py")
        before = set(LIB)
        try:
            with open(path, encoding="utf-8") as f:
                exec(compile(f.read(), path, "exec"), LIB)
        except Exception:
            problems.append("%s: %s" % (part, traceback.format_exc().splitlines()[-1]))
            continue
        # What the part defines, not what it imports.
        LIB_INDEX[part] = sorted(k for k in set(LIB) - before if not k.startswith("_") and getattr(LIB[k], "__module__", None) == own)
    try:
        LIB["_configure"](setup or {})
    except Exception:
        problems.append("timing: %s" % traceback.format_exc().splitlines()[-1])
    # Scripts see every name the library has (its functions, layers and imports), as theirs to use or shadow.
    SCRIPT_GLOBALS.update({k: v for k, v in LIB.items() if not k.startswith("__")})
    SCRIPT_GLOBALS["scene"] = sc
    return problems


def op_help(req):
    """The library: with `names`, each one's signature and whole docstring; without, one line per name."""
    lib = {**SCRIPT_GLOBALS, **LIB}

    def sig(name):
        try:
            return "%s%s" % (name, inspect.signature(lib[name]))
        except (TypeError, ValueError):
            return name

    def layer(v):
        return type(v).__name__ == "_Layer"

    def value(name):
        v = lib[name]
        return "%s = %s" % (name, vars(v)) if layer(v) else sig(name)

    def sentence(v):
        doc = " ".join((inspect.getdoc(v) or "").split())
        end = doc.find(". ")
        return doc[:end + 1] if end >= 0 else doc

    names = req.get("names") or []
    if names:
        out = []
        for n in names:
            if n not in lib:
                out.append("%s: not in the library." % n)
                continue
            doc = inspect.getdoc(lib[n]) or ""
            out.append(value(n) + ("\n    " + doc.replace("\n", "\n    ") if doc and not layer(lib[n]) else ""))
        return {"ok": True, "text": "\n\n".join(out)}
    lines = []
    for part in LIB_FILES:
        lines.append("## %s" % part)
        for n in LIB_INDEX.get(part, []):
            v = lib.get(n)
            if layer(v):
                lines.append(value(n))
                continue
            first = sentence(v)
            lines.append("%s: %s" % (sig(n), first) if first else sig(n))
    return {"ok": True, "text": "\n".join(lines)}


# One namespace for the whole session, so a helper written in an early script is still callable later.
SCRIPT_GLOBALS = {}
reset_namespace()
load_library()


def op_script(req):
    """Run Python against the live scene. Its printed output comes back as the tool result."""
    code = req.get("code") or ""
    out, err = io.StringIO(), io.StringIO()
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            exec(compile(code, "<script>", "exec"), SCRIPT_GLOBALS)
    except Exception:
        # The traceback without this file's own frames: the model only needs the lines it wrote.
        lines = traceback.format_exc().splitlines()
        return {
            "ok": False,
            "error": "\n".join(lines[-12:]),
            "stdout": out.getvalue()[-4000:],
        }
    return {
        "ok": True,
        "stdout": out.getvalue()[-8000:],
        "stderr": err.getvalue()[-2000:],
    }


def ensure_lighting():
    """A neutral three-point setup, added once, so a preview shows form instead of a silhouette."""
    scene = bpy.context.scene
    if any(ob.name.startswith("csm_key") for ob in scene.objects):
        return
    if scene.world is None:
        scene.world = bpy.data.worlds.new("csm_world")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.05, 0.06, 0.08, 1.0)
        bg.inputs[1].default_value = 1.0
    for name, energy, direction in (
        ("csm_key", 4.0, (-0.6, -0.9, 0.8)),
        ("csm_fill", 1.5, (0.9, -0.5, 0.35)),
        ("csm_rim", 2.0, (0.2, 1.0, 0.5)),
    ):
        light = bpy.data.lights.new(name, type="SUN")
        light.energy = energy
        ob = bpy.data.objects.new(name, light)
        ob.rotation_euler = mathutils.Vector(direction).to_track_quat("Z", "Y").to_euler()
        scene.collection.objects.link(ob)


def pick_engine(wanted=None):
    """The real-time engine has been renamed across releases (EEVEE, EEVEE Next, EEVEE again in 5.x), so take
    the first one this build offers and fall back to Workbench, which is always there. The enum's own item
    list leaves out engines registered by add-ons (Cycles), so each name is tried rather than looked up."""
    scene = bpy.context.scene
    previous = scene.render.engine
    try:
        for engine in ([wanted] if wanted else []) + ["BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"]:
            try:
                scene.render.engine = engine
                return engine
            except TypeError:
                continue
        return "BLENDER_WORKBENCH"
    finally:
        scene.render.engine = previous


def frame_camera(camera, target, azimuth_deg, elevation_deg=22.0, margin=1.15):
    """Place `camera` looking at the target box from a compass angle, far enough to hold all of it."""
    lo, hi = target
    center = mathutils.Vector([(hi[i] + lo[i]) / 2 for i in range(3)])
    # The bounding SPHERE, not the longest side: a tall model seen from a corner needs the diagonal, and
    # framing on one axis is what used to cut the top off anything that was not roughly cubic.
    radius = max(1e-3, math.sqrt(sum(((hi[i] - lo[i]) / 2) ** 2 for i in range(3))))
    # camera.data.angle is the field of view across the longer side of the frame; the shorter side sees
    # less, so the tighter of the two is what has to hold the model.
    render = bpy.context.scene.render
    wide = max(1, render.resolution_x), max(1, render.resolution_y)
    half_wide = camera.data.angle / 2
    half_narrow = math.atan(math.tan(half_wide) * min(wide) / max(wide))
    distance = radius * margin / max(0.05, math.sin(half_narrow))
    a, e = math.radians(azimuth_deg), math.radians(elevation_deg)
    offset = mathutils.Vector((
        math.sin(a) * math.cos(e),
        -math.cos(a) * math.cos(e),
        math.sin(e),
    )) * distance
    camera.location = center + offset
    camera.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()


def op_render(req):
    """Render the scene from one or more angles and return the images as base64 PNGs."""
    scene = bpy.context.scene
    angles = req.get("angles") or [35]
    width = int(req.get("width") or 640)
    frame = req.get("frame")
    only = req.get("object")

    targets = [ob for ob in scene.objects if not ob.hide_render]
    if only:
        picked = scene.objects.get(only)
        if picked is None:
            return {"ok": False, "error": 'No object named "%s" in the scene.' % only}
        targets = [picked]
    bounds = world_bounds(targets)
    if bounds is None:
        return {"ok": False, "error": "The scene has nothing renderable yet. Build some geometry first."}

    # A shot is lit by its own lights; the helper rig would end up in it and in its renders.
    if req.get("lighting", True):
        ensure_lighting()
    engine = pick_engine(req.get("engine"))
    previous_engine = scene.render.engine
    scene.render.engine = engine

    camera = next((ob for ob in scene.objects if ob.name.startswith("csm_camera") and ob.type == "CAMERA"), None)
    if camera is None:
        camera = bpy.data.objects.new("csm_camera", bpy.data.cameras.new("csm_camera"))
        scene.collection.objects.link(camera)
    camera.data.angle = math.radians(38)
    previous_camera = scene.camera
    scene.camera = camera

    previous = (scene.render.filepath, scene.render.resolution_x, scene.render.resolution_y,
                scene.render.image_settings.file_format, scene.render.film_transparent,
                scene.render.resolution_percentage)
    scene.render.resolution_x = width
    scene.render.resolution_y = int(width * 0.75)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    if frame is not None:
        scene.frame_set(int(frame))

    images = []
    try:
        for i, azimuth in enumerate(angles[:6]):
            frame_camera(camera, bounds, float(azimuth))
            path = os.path.join(req["dir"], "view%d.png" % i)
            scene.render.filepath = path
            bpy.ops.render.render(write_still=True)
            with open(path, "rb") as f:
                images.append({
                    "azimuth": float(azimuth),
                    "data": base64.b64encode(f.read()).decode("ascii"),
                })
    except Exception:
        return {"ok": False, "error": traceback.format_exc().splitlines()[-1]}
    finally:
        (scene.render.filepath, scene.render.resolution_x, scene.render.resolution_y,
         scene.render.image_settings.file_format, scene.render.film_transparent,
         scene.render.resolution_percentage) = previous
        scene.render.engine = previous_engine
        scene.camera = previous_camera

    return {"ok": True, "images": images, "engine": engine,
            "frame": frame if frame is not None else scene.frame_current}


def op_export(req):
    """Export to GLB. Helper objects (camera, lights) are excluded so only the model ships."""
    path = req["path"]
    scene = bpy.context.scene
    helpers = [ob for ob in scene.objects if ob.name.startswith("csm_")]
    hidden = [(ob, ob.hide_render, ob.hide_viewport) for ob in helpers]
    for ob, _, _ in hidden:
        ob.hide_render = True
        ob.hide_viewport = True
    selection = bool(req.get("selected", not workspace_is_ours(scene)))
    if selection and not [ob for ob in scene.objects if ob.select_get()]:
        return {"ok": False, "error": (
            "Nothing is selected, so there is nothing to export. Select the objects you built first, "
            "for example: [ob.select_set(ob.name in (...)) for ob in bpy.context.scene.objects]")}
    try:
        bpy.ops.export_scene.gltf(
            filepath=path,
            export_format="GLB",
            **({"use_selection": True} if selection else {"use_visible": True}),
            export_animations=bool(req.get("animation", True)),
            export_animation_mode="ACTIONS",
            export_bake_animation=True,
            export_apply=True,
            export_yup=True,
        )
    except Exception:
        return {"ok": False, "error": traceback.format_exc().splitlines()[-1]}
    finally:
        for ob, render, viewport in hidden:
            ob.hide_render = render
            ob.hide_viewport = viewport
    if not os.path.exists(path):
        return {"ok": False, "error": "The exporter reported success but wrote no file."}
    return {"ok": True, "path": path, "bytes": os.path.getsize(path), "scene": scene_info()}


def op_import(req):
    """Load a GLB into the scene: its objects, materials and clips (as actions). The start of every change
    to a model built earlier, since each build starts a fresh Blender."""
    path = req["path"]
    scene = bpy.context.scene
    objects_before = set(bpy.data.objects.keys())
    actions_before = set(bpy.data.actions.keys())
    try:
        bpy.ops.import_scene.gltf(filepath=path)
    except Exception:
        return {"ok": False, "error": traceback.format_exc().splitlines()[-1]}
    added = [ob for ob in scene.objects if ob.name not in objects_before]
    actions = [a for a in bpy.data.actions if a.name not in actions_before]
    if actions:
        # So renders at a mid frame, and the export, cover the whole of every clip that came in.
        end = max(float(a.frame_range[1]) for a in actions)
        scene.frame_end = max(scene.frame_end, int(math.ceil(end)))
    # Selected, so a live Blender exports exactly the model it was given plus what is added to it.
    for ob in scene.objects:
        ob.select_set(ob in added)
    return {
        "ok": True,
        "imported": [ob.name for ob in added],
        "actions": [a.name for a in actions],
        "scene": scene_info(),
    }


# ---- storyboard shots: one .blend per shot, opened, changed and saved again on every run ----

SHOT_CAMERA = "Shot Camera"
SIMULATED = {"CLOTH", "SOFT_BODY", "FLUID", "PARTICLE_SYSTEM", "DYNAMIC_PAINT"}


def physics_of(scene):
    """What in the scene is simulated rather than keyframed, and whether its result is baked."""
    out = []
    world = scene.rigidbody_world
    if world is not None:
        out.append({"object": None, "type": "RIGID_BODY", "baked": bool(world.point_cache.is_baked)})
    for ob in scene.objects:
        for m in ob.modifiers:
            if m.type not in SIMULATED:
                continue
            item = {"object": ob.name, "type": m.type}
            if m.type == "FLUID":
                item["role"] = m.fluid_type
                if m.fluid_type != "DOMAIN":
                    out.append(item)
                    continue
                item["baked"] = bool(getattr(m.domain_settings, "has_cache_baked_data", False))
            else:
                cache = m.particle_system.point_cache if m.type == "PARTICLE_SYSTEM" else getattr(m, "point_cache", None)
                item["baked"] = bool(cache.is_baked) if cache is not None else True
            out.append(item)
    return out


def same_file(a, b):
    return bool(a) and bool(b) and os.path.realpath(a) == os.path.realpath(b)


def shot_setup(scene, req):
    """The storyboard owns the shot's length, rate and frame: applied on every open, so a re-timed storyboard
    reaches the .blend. Everything else in the file is the shot's own."""
    frames = int(req["frames"])
    scene.render.fps = int(req["fps"])
    scene.render.fps_base = 1.0
    scene.frame_start = 1
    scene.frame_end = frames
    scene.render.resolution_x = int(req.get("width") or 1920)
    scene.render.resolution_y = int(req.get("height") or 1080)
    scene.render.resolution_percentage = 100
    if scene.rigidbody_world is not None:
        scene.rigidbody_world.point_cache.frame_start = 1
        scene.rigidbody_world.point_cache.frame_end = frames
    if scene.camera is None:
        camera = bpy.data.objects.get(SHOT_CAMERA)
        if camera is None or camera.type != "CAMERA":
            camera = bpy.data.objects.new(SHOT_CAMERA, bpy.data.cameras.new(SHOT_CAMERA))
            camera.data.lens = 35
            camera.location = (0.0, -9.0, 3.0)
            camera.rotation_euler = (mathutils.Vector((0.0, 0.0, 1.0)) - camera.location).to_track_quat("-Z", "Y").to_euler()
        if camera.name not in scene.objects:
            scene.collection.objects.link(camera)
        scene.camera = camera
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    if req.get("shots"):
        sequence_markers(scene, req["shots"])
        scene["csmotion_sequence"] = req.get("name") or ""
    elif req.get("name"):
        scene["csmotion_shot"] = req["name"]


SHOT_MARKER = re.compile(r"^\d{2,3} [a-z0-9][a-z0-9_-]*$")


def sequence_markers(scene, shots):
    """The whole video in one file: a marker on each shot's first frame, named "03 direct-access", placed again
    on every open so a re-timed storyboard reaches the file. A camera bound to a shot's marker stays bound to
    that shot; markers of the user's own, named otherwise, are left alone."""
    cameras = {}
    for m in list(scene.timeline_markers):
        if SHOT_MARKER.match(m.name):
            cameras[m.name.split(" ", 1)[1]] = m.camera
            scene.timeline_markers.remove(m)
    for shot in shots:
        m = scene.timeline_markers.new("%02d %s" % (int(shot["n"]), shot["id"]), frame=int(shot["start"]))
        camera = cameras.get(shot["id"])
        if camera is not None and camera.name in bpy.data.objects:
            m.camera = camera


def camera_at(scene, frame):
    """The camera a render shows at a frame, chosen as Blender's own camera switching does: the one bound to the
    last marker at or before it, else the earliest bound one, else the scene camera."""
    bound = [m for m in scene.timeline_markers if m.camera is not None and not m.camera.hide_render]
    if not bound:
        return scene.camera
    before = [m for m in bound if m.frame <= frame]
    return (max(before, key=lambda m: m.frame) if before else min(bound, key=lambda m: m.frame)).camera


def op_shot_open(req):
    """Open the shot's .blend to carry on with it, or start it: an empty scene with a camera, at the
    storyboard's length. Headless, the file is opened. In a Blender the user has open, the shot has to be
    the file it has open: this never swaps out, or saves over, whatever else the user is working on."""
    global SHOT_PATH
    path = req["path"]
    fresh = bool(req.get("fresh"))
    reset_namespace()
    if globals().get("LIVE", False):
        if not same_file(bpy.data.filepath, path):
            return {"ok": False, "error": (
                "The open Blender has %s open, not this shot (%s). Open the shot from the storyboard page "
                "(Open in Blender), or close that Blender so a background one builds it."
                % ('"%s"' % bpy.data.filepath if bpy.data.filepath else "an unsaved file", path))}
        existing = not fresh
        if fresh:
            scene = bpy.context.scene
            for ob in list(scene.objects):
                bpy.data.objects.remove(ob, do_unlink=True)
            try:
                bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=False, do_recursive=True)
            except Exception:
                pass
    else:
        existing = os.path.exists(path) and not fresh
        if existing:
            bpy.ops.wm.open_mainfile(filepath=path)
        else:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            set_metric(bpy.context.scene)
        SHOT_PATH = path
    shot_setup(bpy.context.scene, req)
    kit = apply_kit(bpy.context.scene, req["kit"]) if req.get("kit") else None
    if kit and kit.get("error"):
        return {"ok": False, "error": kit["error"]}
    SETUP.clear()
    SETUP.update(req)
    problems = load_library(req)
    return {"ok": True, "existing": existing, **({"kit": kit} if kit else {}), **({"library": problems} if problems else {}), **scene_info()}


KIT_KINDS = ("materials", "node_groups", "worlds", "linestyles")


def kit_hex(color):
    """A linear colour as the sRGB hex a person would name it by."""
    def srgb(c):
        c = max(0.0, min(1.0, float(c)))
        return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return "#%02X%02X%02X" % tuple(int(round(srgb(c) * 255)) for c in color[:3])


def op_kit_export(req):
    """Write a look test's look as a kit: the world, the materials its stills use, their node groups, the
    compositor and the line styles, in a .blend of their own (req["out"]), and the settings they need (engine,
    colour management, Freestyle, AOVs, the first still's camera) as the reply. Opens req["path"] to do it."""
    bpy.ops.wm.open_mainfile(filepath=req["path"])
    scene = bpy.context.scene
    materials = {slot.material for ob in scene.objects if not ob.hide_render for slot in ob.material_slots if slot.material}
    groups = set()

    def walk(tree):
        for node in tree.nodes:
            sub = getattr(node, "node_tree", None)
            if sub is not None and sub not in groups:
                groups.add(sub)
                walk(sub)
    for m in materials:
        if m.node_tree is not None:
            walk(m.node_tree)
    compositor = getattr(scene, "compositing_node_group", None)
    if compositor is not None:
        groups.add(compositor)
        walk(compositor)
    world = scene.world
    if world is not None and world.node_tree is not None:
        walk(world.node_tree)
    layer = scene.view_layers[0]
    linestyles = {ls.linestyle for ls in layer.freestyle_settings.linesets if ls.linestyle} if scene.render.use_freestyle else set()
    blocks = set(materials) | groups | linestyles | ({world} if world is not None else set())
    # A Render Layers node points at its scene, which would carry the whole look test (every set and still)
    # into the kit and into each shot; the shot's own scene is put back in its place on loading.
    for g in groups:
        for node in g.nodes:
            if node.bl_idname == "CompositorNodeRLayers":
                node.scene = None
    os.makedirs(os.path.dirname(req["out"]), exist_ok=True)
    bpy.data.libraries.write(req["out"], blocks, path_remap="ABSOLUTE", fake_user=True, compress=True)
    vs = scene.view_settings
    marked = sorted((m for m in scene.timeline_markers if m.camera is not None), key=lambda m: m.frame)
    cam = marked[0].camera if marked else scene.camera
    info = {
        "materials": sorted(m.name for m in materials),
        "nodeGroups": sorted(g.name for g in groups if g is not compositor),
        **({"world": world.name} if world is not None else {}),
        **({"compositor": compositor.name} if compositor is not None else {}),
        "engine": scene.render.engine,
        "view": {"transform": vs.view_transform, "look": vs.look, "exposure": round(vs.exposure, 3), "gamma": round(vs.gamma, 3)},
        "filter": round(scene.render.filter_size, 3),
    }
    if linestyles:
        style = next(iter(linestyles))
        info["freestyle"] = {"thickness": round(scene.render.line_thickness, 3), "color": kit_hex(style.color), "linestyle": style.name}
    aovs = [{"name": a.name, "type": a.type} for a in layer.aovs]
    if aovs:
        info["aovs"] = aovs
    if cam is not None and cam.type == "CAMERA":
        info["camera"] = {
            "type": cam.data.type,
            **({"orthoScale": round(cam.data.ortho_scale, 3)} if cam.data.type == "ORTHO" else {"lens": round(cam.data.lens, 2)}),
            "rotation": [round(math.degrees(a), 2) for a in cam.matrix_world.to_euler()],
        }
    return {"ok": True, **info}


def apply_kit(scene, kit):
    """Load a look kit into the shot once (scene["csmotion_look_kit"] remembers which): its world, materials,
    node groups and line styles, replacing any of the same name, and the render settings the look needs. A
    newer kit replaces an older one the same way, so every object using "Ink blue" takes the new "Ink blue"."""
    if scene.get("csmotion_look_kit") == kit["id"]:
        return {"applied": False}
    if not os.path.exists(kit["path"]):
        return {"error": "The look kit %s is gone. Apply the look again from the storyboard page." % kit["path"]}
    with bpy.data.libraries.load(kit["path"], link=False) as (src, dst):
        names = {k: list(getattr(src, k)) for k in KIT_KINDS}
        for k in KIT_KINDS:
            setattr(dst, k, list(getattr(src, k)))
    for k in KIT_KINDS:
        coll = getattr(bpy.data, k)
        for name, new in zip(names[k], getattr(dst, k)):
            if new is None:
                continue
            old = coll.get(name)
            if old is not None and old != new:
                old.user_remap(new)
                coll.remove(old)
            new.name = name
    info = kit.get("info") or {}
    r = scene.render
    try:
        r.engine = info.get("engine") or r.engine
    except TypeError:
        r.engine = pick_engine()
    view = info.get("view") or {}
    vs = scene.view_settings
    for key, attr in (("transform", "view_transform"), ("look", "look"), ("exposure", "exposure"), ("gamma", "gamma")):
        if key in view:
            try:
                setattr(vs, attr, view[key])
            except (TypeError, ValueError):
                pass
    if "filter" in info:
        r.filter_size = float(info["filter"])
    if info.get("world") and info["world"] in bpy.data.worlds:
        scene.world = bpy.data.worlds[info["world"]]
    if info.get("compositor") and info["compositor"] in bpy.data.node_groups:
        tree = bpy.data.node_groups[info["compositor"]]
        scene.compositing_node_group = tree
        for node in tree.nodes:
            if node.bl_idname == "CompositorNodeRLayers":
                node.scene = scene
    layer = scene.view_layers[0]
    for a in info.get("aovs") or []:
        if a["name"] not in layer.aovs:
            aov = layer.aovs.add()
            aov.name, aov.type = a["name"], a.get("type", "VALUE")
    lines = info.get("freestyle")
    if lines and lines.get("linestyle") in bpy.data.linestyles:
        r.use_freestyle = True
        r.line_thickness_mode = "ABSOLUTE"
        r.line_thickness = float(lines.get("thickness", 1.0))
        layer.use_freestyle = True
        fs = layer.freestyle_settings
        # Trace only the edges in view: a sequence holds every shot's set in one file, and Freestyle tracing all
        # of them on every frame is what turns a one-second frame into minutes.
        fs.use_culling = True
        ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new("Ink lines")
        ls.linestyle = bpy.data.linestyles[lines["linestyle"]]
    scene["csmotion_look_kit"] = kit["id"]
    return {"applied": True, "materials": info.get("materials", [])}


def op_save(req):
    """Write the shot to disk. Paths inside it (simulation caches) are kept relative to the file."""
    path = req["path"]
    if globals().get("LIVE", False):
        if not same_file(bpy.data.filepath, path):
            return {"ok": False, "error": "The open Blender no longer has the shot open, so it was not saved."}
        try:
            bpy.ops.wm.save_mainfile()
        except RuntimeError:
            # A timer has no window in its context; saving needs one.
            window = bpy.context.window_manager.windows[0]
            with bpy.context.temp_override(window=window):
                bpy.ops.wm.save_mainfile()
    else:
        # It holds the shot only if it opened or started it and has not opened another file (a look kit's) since.
        holds = same_file(SHOT_PATH, path) and (not bpy.data.filepath or same_file(bpy.data.filepath, path))
        if os.path.exists(path) and not holds:
            return {"ok": False, "error": "This Blender did not open the shot (it restarted?), so it was not saved over it."}
        os.makedirs(os.path.dirname(path), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=path, relative_remap=True)
    return {"ok": True, "path": path, "bytes": os.path.getsize(path)}


def step_to(scene, frame):
    """Go to a frame. A simulation that is not baked only computes frame by frame from the start, so the
    frames in between are stepped through rather than jumped over."""
    if any(not p.get("baked", True) for p in physics_of(scene)):
        start = scene.frame_current if scene.frame_start <= scene.frame_current <= frame else scene.frame_start
        for f in range(start, frame + 1):
            scene.frame_set(f)
    else:
        scene.frame_set(frame)


def op_view(req):
    """Render frames of the shot through its own camera, with its own lights and world: what the final
    render will show, at preview size. Real-time engine unless asked for Cycles, kept to a few samples."""
    scene = bpy.context.scene
    if scene.camera is None and not any(m.camera for m in scene.timeline_markers):
        return {"ok": False, "error": "The shot has no camera. Set bpy.context.scene.camera to a camera object."}
    frames = sorted({max(scene.frame_start, min(scene.frame_end, int(f))) for f in (req.get("frames") or [scene.frame_start])})[:6]
    width = int(req.get("width") or 960)
    render = scene.render
    previous = (render.filepath, render.resolution_x, render.resolution_y, render.resolution_percentage,
                render.image_settings.file_format, render.engine, scene.frame_current, scene.camera)
    colour = (render.image_settings.color_mode, render.image_settings.quality)
    border = (render.use_border, render.use_crop_to_border, render.border_min_x, render.border_max_x, render.border_min_y, render.border_max_y)
    samples = scene.cycles.samples if hasattr(scene, "cycles") else None
    aspect = render.resolution_y / max(1, render.resolution_x)
    engine = pick_engine("CYCLES" if req.get("engine") == "CYCLES" else None)
    # A detail: part of the frame at the output's own size, where texture and line can be judged pixel for
    # pixel. x, y are its centre from the top left, size its width, as fractions of the frame.
    detail = req.get("detail")
    images = []
    try:
        render.engine = engine
        if engine == "CYCLES":
            use_gpu(scene)
            scene.cycles.samples = min(scene.cycles.samples, 32)
        if detail:
            size = max(0.05, min(1.0, float(detail.get("size", 0.25))))
            x0 = max(0.0, min(1.0 - size, float(detail.get("x", 0.5)) - size / 2))
            y0 = max(0.0, min(1.0 - size, 1.0 - float(detail.get("y", 0.5)) - size / 2))
            render.resolution_x = int(detail.get("width") or render.resolution_x)
            render.resolution_y = int(detail.get("height") or render.resolution_y)
            render.use_border, render.use_crop_to_border = True, True
            render.border_min_x, render.border_max_x, render.border_min_y, render.border_max_y = x0, x0 + size, y0, y0 + size
        else:
            render.resolution_x = width
            render.resolution_y = max(2, int(round(width * aspect / 2)) * 2)
        render.resolution_percentage = 100
        # Frames as JPEG: a grain or line look makes a PNG frame several hundred KB, and a few of them overflow
        # what an agent CLI passes on as pictures. A detail stays PNG, to judge texture pixel for pixel, and so
        # does a still kept as a file (format "png").
        png = bool(detail) or req.get("format") == "png"
        render.image_settings.file_format = "PNG" if png else "JPEG"
        if not png:
            render.image_settings.color_mode = "RGB"
            render.image_settings.quality = 80
        for frame in frames:
            step_to(scene, frame)
            # A sequence cuts between cameras bound to its markers; a still render does not switch by itself.
            scene.camera = camera_at(scene, frame)
            path = os.path.join(req["dir"], "frame%04d.%s" % (frame, "png" if png else "jpg"))
            render.filepath = path
            started = time.time()
            bpy.ops.render.render(write_still=True)
            seconds = round(time.time() - started, 1)
            with open(path, "rb") as f:
                images.append({"frame": frame, "data": base64.b64encode(f.read()).decode("ascii"), "seconds": seconds,
                               "mime": "image/png" if png else "image/jpeg"})
    except Exception:
        return {"ok": False, "error": traceback.format_exc().splitlines()[-1]}
    finally:
        (render.filepath, render.resolution_x, render.resolution_y, render.resolution_percentage,
         render.image_settings.file_format, render.engine) = previous[:6]
        try:
            render.image_settings.color_mode, render.image_settings.quality = colour
        except TypeError:
            pass
        (render.use_border, render.use_crop_to_border, render.border_min_x, render.border_max_x,
         render.border_min_y, render.border_max_y) = border
        if samples is not None:
            scene.cycles.samples = samples
        scene.camera = previous[7]
        scene.frame_set(previous[6])
    return {"ok": True, "images": images, "engine": engine}


def use_gpu(scene):
    """Cycles on the GPU when there is one (Metal, OptiX, CUDA, HIP, oneAPI), the CPU otherwise."""
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for kind in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):
            try:
                prefs.compute_device_type = kind
            except TypeError:
                continue
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == kind]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == kind
                scene.cycles.device = "GPU"
                return kind
    except Exception:
        pass
    scene.cycles.device = "CPU"
    return "CPU"


def op_bake(req):
    """Bake every simulation over the shot's frame range: rigid bodies, cloth, soft bodies and particles into
    the file, fluids and smoke into cache/ beside it. A baked shot renders the same on every frame and in
    any order, which is what the frame-by-frame render needs."""
    scene = bpy.context.scene
    if not bpy.data.filepath:
        return {"ok": False, "error": "The shot has not been saved yet, so its caches have nowhere to go."}
    start, end = scene.frame_start, scene.frame_end
    # A shot simulates over all of its frames. A whole-video sequence keeps the range each simulation was given
    # (its shot's), within the timeline: baking cloth over eight minutes to use five seconds of it is waste.
    sequence = "csmotion_sequence" in scene

    def span(a, b):
        return (max(start, min(a, end)), max(start, min(b, end))) if sequence else (start, end)

    started = time.time()
    if scene.rigidbody_world is not None:
        scene.rigidbody_world.point_cache.frame_start = start
        scene.rigidbody_world.point_cache.frame_end = end
    domains = []
    for ob in scene.objects:
        for m in ob.modifiers:
            if m.type in {"CLOTH", "SOFT_BODY"}:
                m.point_cache.frame_start, m.point_cache.frame_end = span(m.point_cache.frame_start, m.point_cache.frame_end)
            elif m.type == "FLUID" and m.fluid_type == "DOMAIN":
                domains.append((ob, m))
    try:
        with bpy.context.temp_override(scene=scene):
            bpy.ops.ptcache.free_bake_all()
            bpy.ops.ptcache.bake_all(bake=True)
        for ob, m in domains:
            d = m.domain_settings
            d.cache_directory = "//cache/fluid_%s" % "".join(c if c.isalnum() else "_" for c in ob.name)
            d.cache_frame_start, d.cache_frame_end = span(d.cache_frame_start, d.cache_frame_end)
            d.cache_type = "ALL"
            with bpy.context.temp_override(scene=scene, object=ob, active_object=ob):
                bpy.ops.fluid.free_all()
                bpy.ops.fluid.bake_all()
    except Exception:
        return {"ok": False, "error": traceback.format_exc().splitlines()[-1]}
    scene.frame_set(start)
    return {"ok": True, "physics": physics_of(scene), "frames": [start, end], "seconds": round(time.time() - started, 1)}


# ---- building a sequence from its source ----
# A sequence made from source (blender/sequences/<board>/src) is its look's layers, this video's own parts, the
# shared world and one file per shot; the .blend is what they build. Any part is built again from its file: a
# shot's collection is emptied and its file run, so a fix is an edit to the file, never a patch on the scene.

# The last shot_open request: the shot map the library is loaded with again before a build.
SETUP = {}
# Files that only define (style changes, this video's own builders): run before anything is built.
SOURCE_DEFS = ("form.py", "motion.py", "lib.py")
SOURCE_SHOT = re.compile(r"^shots/(\d{2,3})-[a-z0-9][a-z0-9_-]*\.py$")


def source_error(src):
    """The exception being handled, as the frames of the source and the library only: the file and line that
    failed, not the bridge's own."""
    kind, value, tb = sys.exc_info()
    lines = []
    for f in traceback.extract_tb(tb):
        if os.path.basename(f.filename) == "bridge.py":
            continue
        name = os.path.relpath(f.filename, src) if f.filename.startswith(src) else "library " + os.path.basename(f.filename)
        lines.append("  %s, line %d, in %s\n    %s" % (name, f.lineno, f.name, (f.line or "").strip()))
    return "Traceback (most recent call last):\n%s\n%s: %s" % ("\n".join(lines[-8:]), kind.__name__, value)


def run_source(src, rel, ns=None):
    """Run one source file, under its own path so a traceback names its lines: into the script namespace, or
    into `ns` (a shot's own, so its variables neither leak into the next shot nor shadow anything for it)."""
    path = os.path.join(src, rel)
    if not os.path.exists(path):
        return False
    with open(path, encoding="utf-8") as f:
        exec(compile(f.read(), path, "exec"), SCRIPT_GLOBALS if ns is None else ns)
    return True


def empty_scene(scene):
    """Remove every object, its collection, and the geometry and animation only they used. Materials (the
    kit's, the meanings'), the world and the render settings stay."""
    for ob in list(scene.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for c in list(scene.collection.children):
        bpy.data.collections.remove(c)
    for pool in (bpy.data.meshes, bpy.data.curves, bpy.data.cameras, bpy.data.lights, bpy.data.actions):
        for block in list(pool):
            if block.users == 0:
                pool.remove(block)


def op_build(req):
    """Build parts of a sequence from its source in req["src"]: "look" (surface.py, into the "Look"
    collection), "world" (world.py, into "Shared"), shot files ("shots/03-direct-access.py", into the shot's
    collection, with `sh` set to it), or "all": the whole file again from an empty scene. The library and the
    files that only define (form, motion, lib) run first every time. Stops at the first file that fails."""
    src, parts = req["src"], list(req.get("parts") or [])
    scene = bpy.context.scene
    full = "all" in parts
    out = io.StringIO()
    built = []
    g = SCRIPT_GLOBALS
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            if full:
                empty_scene(scene)
                shot_setup(scene, SETUP)
            problems = load_library(SETUP, scene)
            if problems:
                raise RuntimeError("The library did not load: " + "; ".join(problems))
            # A session's first build runs the look and the world too: shots use what they define (STATIONS).
            first = not g.get("_source_ran")
            if full or first or "look" in parts:
                g["clear_collection"]("Look")
                if run_source(src, "surface.py"):
                    built.append("surface.py")
            for rel in SOURCE_DEFS:
                if run_source(src, rel):
                    built.append(rel)
            if full or first or "world" in parts:
                g["clear_collection"]("Shared")
                if run_source(src, "world.py"):
                    built.append("world.py")
            g["_source_ran"] = True
            shots_dir = os.path.join(src, "shots")
            shots = (sorted("shots/" + f for f in os.listdir(shots_dir)) if os.path.isdir(shots_dir) else []) if full \
                else [p for p in parts if p.startswith("shots/")]
            for rel in shots:
                m = SOURCE_SHOT.match(rel)
                if not m:
                    continue
                sh = g["shot"](int(m.group(1)))
                g["clear_collection"](sh.label)
                if run_source(src, rel, {**g, "sh": sh}):
                    built.append(rel)
    except Exception:
        return {"ok": False, "error": source_error(src), "built": built, "stdout": out.getvalue()[-4000:]}
    return {"ok": True, "built": built, "stdout": out.getvalue()[-6000:]}


OPS = {
    "build": op_build,
    "import": op_import,
    "ping": lambda req: {"ok": True, "blender": bpy.app.version_string},
    "reset": op_reset,
    "info": lambda req: {"ok": True, **scene_info()},
    "script": op_script,
    "help": op_help,
    "render": op_render,
    "export": op_export,
    "shot_open": op_shot_open,
    "kit_export": op_kit_export,
    "save": op_save,
    "view": op_view,
    "bake": op_bake,
}


def main():
    send({"id": 0, "ok": True, "ready": True, "blender": bpy.app.version_string})
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            request = json.loads(line)
        except ValueError as e:
            send({"id": None, "ok": False, "error": "Unreadable request: %s" % e})
            continue
        handler = OPS.get(request.get("op"))
        if handler is None:
            send({"id": request.get("id"), "ok": False, "error": "Unknown op %r" % request.get("op")})
            continue
        try:
            result = handler(request)
        except Exception:
            result = {"ok": False, "error": traceback.format_exc()[-2000:]}
        send({"id": request.get("id"), **result})


# Loaded into a live Blender (LIVE = True) this module only defines the ops; the stdin loop belongs to
# the headless process Blender started us for.
if not globals().get("LIVE", False):
    main()
