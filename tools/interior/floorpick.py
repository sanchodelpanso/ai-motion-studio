"""
The camera of a room picture, and floor positions from picture positions (standard library only).

camera.json in the board's work folder (picture pixels, x right, y down; world metres, x right, y into the room, z up):
  {"picture": [W, H],
   "wall_a": [[[x1, y1], [x2, y2]], [[x3, y3], [x4, y4]]],   two lines along one wall (a ceiling line, a door top…)
   "wall_b": [[[x1, y1], [x2, y2]], [[x3, y3], [x4, y4]]],   two lines along the wall at right angles to it
   "height": {"top": [u, v], "bottom": [u, v], "metres": 2.79},  a vertical element from the floor (its top's height)
   "corner": {"at": [u, v], "world": [x, y, z]},             a known point, which places the camera
   "picks": {"<name>": [u, v], ...}}                          where things touch the floor
wall_a runs along the world's x axis (the back wall), wall_b along y.

  python3 floorpick.py camera.json      prints the camera (for layout.json's "camera") and each pick's floor point,
                                        and writes camera.out.json beside it
"""
import json
import math
import os
import sys


def meet(l1, l2):
    """Where two picture lines cross: a vanishing point."""
    (x1, y1), (x2, y2) = l1
    (x3, y3), (x4, y4) = l2
    d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
    if abs(d) < 1e-9:
        raise SystemExit("The two lines of a wall are parallel in the picture: pick lines further apart in depth.")
    a, b = x1 * y2 - y1 * x2, x3 * y4 - y3 * x4
    return ((a * (x3 - x4) - (x1 - x2) * b) / d, (a * (y3 - y4) - (y1 - y2) * b) / d)


def solve(c):
    W, H = c["picture"]
    va, vb = meet(*c["wall_a"]), meet(*c["wall_b"])
    v_h = (va[1] + vb[1]) / 2                       # the horizon row: a level camera
    cx = W / 2
    ff = -(va[0] - cx) * (vb[0] - cx)
    if ff <= 0:
        raise SystemExit("The vanishing points are on the same side of the centre: the walls picked are not at right angles.")
    f = math.sqrt(ff)
    yaw = math.pi / 2 - math.atan((va[0] - cx) / f)   # the x axis is atan((va - cx) / f) right of forward
    F = (math.sin(yaw), math.cos(yaw), 0.0)
    R = (math.cos(yaw), -math.sin(yaw), 0.0)
    ray = lambda u, v: tuple(F[i] + (u - cx) / f * R[i] - (v - v_h) / f * (0, 0, 1)[i] for i in range(3))
    top, bottom, hm = c["height"]["top"][1], c["height"]["bottom"][1], c["height"]["metres"]
    k = (bottom - v_h) / (v_h - top)
    eye_z = k * hm / (1 + k)
    (u, v), world = c["corner"]["at"], c["corner"]["world"]
    d = ray(u, v)
    t = (world[2] - eye_z) / d[2] if abs(d[2]) > 1e-9 else 0
    eye = (world[0] - t * d[0], world[1] - t * d[1], eye_z)

    def floor(u, v, z=0.0):
        d = ray(u, v)
        if d[2] >= 0:
            return None                              # at or above the horizon: never meets the floor
        t = (z - eye[2]) / d[2]
        return [round(eye[0] + t * d[0], 3), round(eye[1] + t * d[1], 3)]

    camera = {"eye": [round(e, 3) for e in eye], "target": [round(eye[i] + 4 * F[i], 3) for i in range(3)],
              "vfov": round(math.degrees(2 * math.atan(H / 2 / f)), 2), "shift": [0, round(-(H / 2 - v_h) / W, 4)], "w": W, "h": H}
    return {"camera": camera, "focal_px": round(f, 1), "horizon_row": round(v_h, 1), "turn_deg": round(math.degrees(yaw), 2),
            "eye_height_m": round(eye_z, 3), "floor": {k: floor(*p) for k, p in c.get("picks", {}).items()}}


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "camera.json"
    out = solve(json.load(open(path)))
    json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(path)), "camera.out.json"), "w"), indent=1)
    print(json.dumps(out, indent=1))
