# Runs inside Blender: `blender --background --python bridge.py`. Blender normally executes a script and
# exits, so this one blocks on stdin instead and serves one JSON request per line for the life of the
# process. That keeps a single .blend alive across a whole authoring session, so a model can build a body,
# look at it, and then add the arms to the same scene rather than re-running a script from scratch.
#
# Blender writes plenty of its own text to stdout (Metal device banners, render progress, addon noise), so
# every reply is one line tagged with a sentinel and the Node side reads only those.
import base64
import contextlib
import io
import json
import math
import os
import sys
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
    reset_namespace()
    if not globals().get("LIVE", False):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        set_metric(bpy.context.scene)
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
    return {"ok": True, "scene": fresh.name, "removed": removed}


def workspace_is_ours(scene):
    return not globals().get("LIVE", False) or bool(scene.get("csmotion_workspace"))


# One namespace for the whole session, so a helper written in an early script is still callable later.
SCRIPT_GLOBALS = {}
reset_namespace()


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

    ensure_lighting()
    # The real-time engine has been renamed across releases (EEVEE, EEVEE Next, EEVEE again in 5.x), so
    # take the first one this build actually offers and fall back to Workbench, which is always there.
    available = {item.identifier for item in
                 bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
    preference = [req["engine"]] if req.get("engine") else ["BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"]
    engine = next((e for e in preference if e in available), "BLENDER_WORKBENCH")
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


OPS = {
    "import": op_import,
    "ping": lambda req: {"ok": True, "blender": bpy.app.version_string},
    "reset": op_reset,
    "info": lambda req: {"ok": True, **scene_info()},
    "script": op_script,
    "render": op_render,
    "export": op_export,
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
