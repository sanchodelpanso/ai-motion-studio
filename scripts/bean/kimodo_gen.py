"""Generate Kimodo motion on the Mac and write it for the bean rig.

Run with Kimodo's own environment (installed in ~/.local/kimodo):

  # a shot's takes (library/characters/bean/shots/<name>.json → renders/characters/bean/<name>/)
  ~/.local/kimodo/.venv/bin/python -I scripts/bean/kimodo_gen.py --shot array

  # a loose clip (renders/bean/kimodo/<name>.json, for bean.html?motion=<name>)
  ~/.local/kimodo/.venv/bin/python -I scripts/bean/kimodo_gen.py --name walk-stop \
      --text "A person walks forward and stops." --walk 2.5 --walk-sec 2.6 --sec 5

The app's character editor runs the same code through kimodo_server.py, which
keeps the model loaded between takes.

A shot's motion is
  motion: [{text, sec}]   timed prompts, one after another;
  path:   [{t, x}]        where the body is on the stage (x, stage units) at shot
                          seconds: it eases from key to key and holds between two
                          keys at the same x; before the first key and after the
                          last it is free;
  locks:  [{from, to, take}]  ranges (shot seconds) kept as they are in an
                          earlier take: the whole body is held to that take there;
  pins:   [{limb, t, to?, x, y, z, k, root, x0, s}]  a hand, foot or the head (LH RH
                          LF RF HD) at a point of the 3D stage at a time, or held there
                          until `to`. The editor's rig works out where that is for
                          Kimodo's person (k, root: Kimodo metres in the space of a
                          take placed at x0 with s stage units a metre); the rig also
                          pulls the bean's limb exactly onto (x, y, z) when it draws.
--text "" runs with a blank prompt (no encoder loaded): the motion then
follows only the constraints (the root path).
"""

import argparse
import json
import os
import re
import time
from pathlib import Path

import numpy as np
import torch

ROOT = Path(os.environ.get("CS_MOTION_DATA") or Path(__file__).resolve().parents[2])
CODE = Path(__file__).resolve().parents[2]
LOOSE = ROOT / "renders" / "bean" / "kimodo"
SHOTS = ROOT / "library" / "characters" / "bean" / "shots"
TAKES = ROOT / "renders" / "characters" / "bean"

# stage units the bean travels per metre the generated person walks (rig.js's
# TRAVEL 0.417 / a human hip height of ~0.95 m); the bean's own legs are shorter,
# so it takes wide strides for them. A take carries it as "travel", so the bean
# lands exactly on the path's keys
BEAN_PER_METRE = 0.44


class BlankText(torch.nn.Module):
    """Stands in for the Llama text encoder: every prompt reads as empty."""

    def forward(self, texts):
        texts = [texts] if isinstance(texts, str) else texts
        return torch.zeros(len(texts), 1, 4096), [1] * len(texts)

    def to(self, *a, **k):
        return self


def setup_env(encoder_device=None):
    # Text prompts use Kimodo's LLM2Vec encoder on meta-llama/Meta-Llama-3-8B-Instruct
    # (gated: the Hugging Face login must have Meta's approval).
    os.environ.setdefault("TEXT_ENCODER_MODE", "local")
    os.environ.setdefault("TEXT_ENCODER_DEVICE", encoder_device or ("mps" if torch.backends.mps.is_available() else "cpu"))


def load(device="cpu", blank=False):
    from kimodo.model.load_model import load_model

    return load_model("kimodo-soma-rp", device=device, text_encoder=BlankText() if blank else None)


# ---------- a shot's path ----------


def path_of(shot):
    """The shot's path keys [{t, x}], sorted by time; an older shot's actor (a walk
    from start to stop, or moves) becomes the same keys."""
    if shot.get("path") is not None:
        return sorted(({"t": float(k["t"]), "x": float(k["x"])} for k in shot["path"]), key=lambda k: k["t"])
    a = shot.get("actor")
    if not isinstance(a, dict) or "start" not in a:
        return []
    if a.get("moves"):
        keys, x = [], a["start"]
        for m in a["moves"]:
            keys += [{"t": m["sec"][0], "x": x}, {"t": m["sec"][1], "x": m["to"]}]
            x = m["to"]
        # after the last move the body stays where it got to, to the end
        keys.append({"t": sum(g["sec"] for g in shot["motion"]), "x": x})
        return keys
    return [{"t": 0.0, "x": a["start"]}, {"t": a.get("walkSec", 2.6), "x": a.get("stop", a["start"])}]


def actor_doc(shot, actor_id):
    """One actor's part of a shot of several (shot.actors), as a shot of its own: its
    prompts, path (or a spot, x), pins and kept ranges, its size (scale) and facing."""
    a = next((a for a in shot.get("actors") or [] if a.get("id") == actor_id), None)
    if a is None:
        raise ValueError(f"{shot.get('name')} has no actor {actor_id}")
    keep = ("motion", "path", "pins", "locks", "samples", "seed", "face", "scale", "beats")
    doc = {"name": shot.get("name"), "actor": actor_id, **{k: a[k] for k in keep if k in a}}
    if not doc.get("path") and "x" in a:
        doc["path"] = [{"t": 0.0, "x": float(a["x"])}]
    return doc


def root_constraint(Root2D, skeleton, keys, origin, n, fps, device, per=BEAN_PER_METRE, sideways=False):
    """Root positions on the ground from the path keys: Kimodo's people face +z, so
    the stage's x (rig.js turns the clip by 90°) is Kimodo's z, from the origin."""
    idx, zs = [], []
    for a, b in zip(keys, keys[1:]):
        f0, f1 = int(round(a["t"] * fps)), min(n - 1, int(round(b["t"] * fps)))
        if f1 <= f0:
            continue
        za, zb = (a["x"] - origin) / per, (b["x"] - origin) / per
        if abs(zb - za) > 1e-4:
            # a move: mostly steady, softened ends, a key every 3 frames
            for f in range(f0, f1 + 1, 3):
                u = (f - f0) / (f1 - f0)
                idx.append(f)
                zs.append(za + (zb - za) * (u * u * (3 - 2 * u) * 0.35 + u * 0.65))
        else:
            # a hold: the body stays (a person reaching for something otherwise walks off
            # toward it), a little slack after arriving
            for f in range(f0 + 6, f1 + 1, 6):
                idx.append(f)
                zs.append(za)
    if len(keys) == 1:
        idx, zs = [min(n - 1, int(round(keys[0]["t"] * fps)))], [(keys[0]["x"] - origin) / per]
    if not idx:
        return None, None
    idx, zs = np.array(idx), np.array(zs)
    keep = np.unique(idx, return_index=True)[1]
    idx, zs = idx[keep], zs[keep]
    # facing the camera (the rig does not turn the clip), the stage's x is Kimodo's x
    path = np.stack([zs, np.zeros(len(zs))] if sideways else [np.zeros(len(zs)), zs], -1).astype(np.float32)
    first_move = next((z for z in zs if abs(z - zs[0]) > 0.05), zs[0]) - zs[0]
    return Root2D(skeleton, torch.tensor(idx), torch.tensor(path, device=device)), (np.pi if first_move < 0 else 0.0)


def lock_constraints(model, take_dir, locks, n, fps, device):
    """Hold the whole body to an earlier take over each lock's range: its 30-joint
    pose (positions and rotations) and root, plus hands and feet with their turn."""
    from kimodo.constraints import EndEffectorConstraintSet, FullBodyConstraintSet

    skel, out = model.skeleton, []
    for lk in locks or []:
        f = take_dir / f"{lk['take']}.npz"
        if not f.exists():
            raise FileNotFoundError(f"kept range {lk['from']}–{lk['to']} s: take {lk['take']} has no saved motion")
        z = np.load(f)
        local77 = torch.tensor(z["local_rot_mats"], dtype=torch.float32)
        root = torch.tensor(z["root_positions"], dtype=torch.float32)
        T = local77.shape[0]
        f0, f1 = max(0, int(round(lk["from"] * fps))), min(n - 1, T - 1, int(round(lk["to"] * fps)))
        if f1 < f0:
            continue
        local30 = skel.from_SOMASkeleton77(local77) if local77.shape[1] != skel.nbjoints else local77
        grot, gpos, _ = skel.fk(local30, root)
        idx = torch.arange(f0, f1 + 1)
        smooth = torch.tensor(z["smooth_root_pos"][:, [0, 2]], dtype=torch.float32)[idx]
        dev = lambda v: v.to(device)
        out.append(FullBodyConstraintSet(skel, idx, dev(gpos[idx]), dev(grot[idx]), dev(smooth)))
        out.append(EndEffectorConstraintSet(skel, idx, dev(gpos[idx]), dev(grot[idx]), dev(smooth),
                                            joint_names=["LeftHand", "RightHand", "LeftFoot", "RightFoot"]))
    return out


# the head pin (HD) holds the Head joint: the person tipped about the hips, which the bean shows as its lean
PIN_JOINT = {"LH": "LeftHand", "RH": "RightHand", "LF": "LeftFoot", "RF": "RightFoot", "HD": "Head"}


class PinConstraint:
    """One joint held at a position over some frames, with where the body stands then.

    Kimodo writes a joint's position relative to the root on the ground, so the root's
    (x, z) is held at the same frames. Kimodo's own hand and foot constraints hold more:
    the joint's turn, the root's height and its heading, a whole pose the editor does not
    have. The post-processor passes over a constraint it does not know: a pin steers the
    generation, and the rig puts the bean's limb exactly on the spot."""

    name = "pin"

    def __init__(self, skeleton, frame_indices, joint, positions, root2d):
        self.skeleton, self.frame_indices, self.joint = skeleton, frame_indices, joint
        self.positions, self.smooth_root_2d = positions, root2d
        self.joint_idx = skeleton.bone_index[joint]

    def update_constraints(self, data_dict, index_dict):
        pairs = torch.stack([self.frame_indices, torch.full_like(self.frame_indices, self.joint_idx)], -1)
        data_dict["global_joints_positions"].append(self.positions)
        index_dict["global_joints_positions"].append(pairs)
        data_dict["smooth_root_2d"].append(self.smooth_root_2d)
        index_dict["smooth_root_2d"].append(self.frame_indices)

    def crop_move(self, start, end):
        m = (self.frame_indices >= start) & (self.frame_indices < end)
        return PinConstraint(self.skeleton, self.frame_indices[m] - start, self.joint, self.positions[m], self.smooth_root_2d[m])


def path_z_at(keys, t, origin, per=BEAN_PER_METRE):
    """Where the path puts the root along Kimodo's z at a time (root_constraint's easing),
    or None outside the path."""
    if not keys or t < keys[0]["t"] - 1e-6 or t > keys[-1]["t"] + 1e-6:
        return None
    z = lambda k: (k["x"] - origin) / per
    for a, b in zip(keys, keys[1:]):
        if a["t"] - 1e-6 <= t <= b["t"] + 1e-6 and b["t"] > a["t"]:
            u = (t - a["t"]) / (b["t"] - a["t"])
            return z(a) + (z(b) - z(a)) * (u * u * (3 - 2 * u) * 0.35 + u * 0.65)
    return z(keys[-1])


def pin_constraints(model, pins, keys, origin, n, fps, device, per=BEAN_PER_METRE):
    """A hand, foot or the head on a spot: the editor's target for Kimodo's person, moved from the
    take it was worked out on (placed at x0, s stage units a metre) to this take's origin."""
    out = []
    for p in pins or []:
        joint = PIN_JOINT.get(p.get("limb"))
        if not joint or not p.get("k"):
            continue
        f0 = max(0, min(n - 1, int(round(p["t"] * fps))))
        f1 = max(f0, min(n - 1, int(round(p.get("to", p["t"]) * fps))))
        x0, s = p.get("x0", origin), p.get("s", per)
        move = lambda kz: (x0 + kz * s - origin) / per
        kx, ky, kz = p["k"]
        target = [kx, ky, move(kz)]
        idx = list(range(f0, f1 + 1))
        roots = []
        for f in idx:
            z = path_z_at(keys, f / fps, origin, per)
            if z is not None:
                roots.append([0.0, z])
            elif p.get("root"):
                roots.append([p["root"][0], move(p["root"][1])])
            else:  # past the path's ends: the nearest key
                k = keys[0] if keys and f / fps < keys[0]["t"] else keys[-1] if keys else {"x": origin}
                roots.append([0.0, (k["x"] - origin) / per])
        out.append(PinConstraint(model.skeleton, torch.tensor(idx), joint,
                                 torch.tensor([target] * len(idx), dtype=torch.float32, device=device),
                                 torch.tensor(roots, dtype=torch.float32, device=device)))
    return out


# ---------- picking a sample ----------


def beat_scores(pj, names, beats, seg_frames):
    """Score each generated sample on the shot's beats (higher is better).

    An aim beat wants the named hand reaching forward (Kimodo's +z) during its
    segment: the score is the furthest forward the hand gets from its shoulder,
    plus, with "stride", half how far apart the feet are (front to back) at that
    moment, so a staggered stance while pointing wins, not a step on the way."""
    ix = {n: i for i, n in enumerate(names)}
    starts = np.cumsum([0] + seg_frames)
    scores = np.zeros(pj.shape[0])
    hands = lambda f0, f1: (pj[:, f0:f1, ix["LeftHand"], 1] + pj[:, f0:f1, ix["RightHand"], 1]) / 2
    for b in beats or []:
        g = b.get("segment", 0)
        if g >= len(seg_frames):
            continue
        if b.get("do") == "pick":  # hands down to the floor: the lower the better
            scores -= hands(starts[g], starts[g + 1]).min(axis=1)
        if b.get("do") == "place":  # hands up high: the higher the better
            scores += hands(starts[g], starts[g + 1]).max(axis=1)
        if b.get("do") != "aim":
            continue
        side = "Right" if b.get("hand", "R") == "R" else "Left"
        f0, f1 = starts[g], starts[g + 1]
        reach = pj[:, f0:f1, ix[side + "Hand"], 2] - pj[:, f0:f1, ix[side + "Arm"], 2]
        scores += reach.max(axis=1)
        if b.get("stride"):
            at = f0 + reach.argmax(axis=1)
            apart = np.abs(pj[np.arange(len(at)), at, ix["LeftFoot"], 2] - pj[np.arange(len(at)), at, ix["RightFoot"], 2])
            scores += 0.5 * apart
    return scores


# ---------- takes ----------


def next_take(take_dir):
    """The next take number in a shot's folder: t1, t2, … (samples: t3a, t3b, …)."""
    nums = [int(m.group(1)) for p in take_dir.glob("t*.json") if (m := re.match(r"t(\d+)", p.stem))]
    return max(nums, default=0) + 1


def generate_shot(model, shot, take_dir, *, steps=100, samples=None, seed=None, device="cpu", progress=None):
    """Make a shot's takes: one per sample, all kept. Returns [{id, score, best}]."""
    from kimodo.constraints import Root2DConstraintSet
    from kimodo.tools import seed_everything

    fps = model.fps
    segments = [g for g in shot.get("motion", []) if g.get("sec", 0) > 0]
    if not segments:
        raise ValueError("the shot has no prompts")
    seg_frames = [max(2, int(round(g["sec"] * fps))) for g in segments]
    n = sum(seg_frames)
    keys = path_of(shot)
    actor = shot.get("actor") if isinstance(shot.get("actor"), str) else None
    origin = keys[0]["x"] if keys else float(((None if actor else shot.get("actor")) or {}).get("start", 0.0))
    # one of a shot's actors: a bean of its own size (stage units a metre scale with it)
    # that walks across the stage, or faces the camera (face: camera | left | right)
    per = BEAN_PER_METRE * float(shot.get("scale") or 1)
    face = shot.get("face")
    constraints, heading = [], 0.0
    if keys:
        c, heading = root_constraint(Root2DConstraintSet, model.skeleton, keys, origin, n, fps, device, per, face == "camera")
        if c is not None:
            constraints.append(c)
    if face in ("camera", "right"):
        heading = 0.0
    elif face == "left":
        heading = float(np.pi)
    constraints += lock_constraints(model, take_dir, shot.get("locks"), n, fps, device)
    constraints += pin_constraints(model, shot.get("pins"), keys, origin, n, fps, device, per)

    k = int(samples or shot.get("samples") or 3)
    seed = int(seed if seed is not None else shot.get("seed") if shot.get("seed") is not None else np.random.randint(1, 1 << 30))
    seed_everything(seed)
    t0 = time.time()
    kwargs = {"progress_bar": progress} if progress else {}
    out = model(
        [g["text"] for g in segments],
        seg_frames,
        constraint_lst=constraints,
        num_denoising_steps=steps,
        num_samples=k,
        multi_prompt=True,
        post_processing=True,
        return_numpy=True,
        first_heading_angle=torch.tensor(heading),
        **kwargs,
    )
    took = time.time() - t0
    print(f"{shot.get('name')}: {k} × {n} frames in {took:.1f}s", flush=True)

    # the output is on the full 77-joint SOMA skeleton, not the model's 30-joint one
    skel = model.skeleton
    if out["posed_joints"].shape[-2] != skel.nbjoints and hasattr(skel, "somaskel77"):
        skel = skel.somaskel77
    names = list(skel.bone_order_names)
    pj_all = out["posed_joints"] if out["posed_joints"].ndim == 4 else out["posed_joints"][None]
    scores = beat_scores(pj_all, names, shot.get("beats"), seg_frames)
    best = int(scores.argmax())

    take_dir.mkdir(parents=True, exist_ok=True)
    num = next_take(take_dir)
    made = {
        "at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "seconds": round(took, 1),
        "seed": seed,
        "steps": steps,
        "samples": k,
        "motion": [{"text": g["text"], "sec": g["sec"]} for g in segments],
        "path": keys,
        "locks": shot.get("locks") or [],
        "pins": shot.get("pins") or [],
        **({"actor": actor, "face": face} if actor else {}),
    }
    takes = []
    for i in range(k):
        tid = f"t{num}" if k == 1 else f"t{num}{chr(97 + i)}"
        single = {kk: (v[i] if hasattr(v, "shape") and v.ndim > 0 and v.shape[0] == k else v) for kk, v in out.items()}
        np.savez(take_dir / f"{tid}.npz", **single)
        write_clip(take_dir / f"{tid}.json", single, names, fps, segments, seg_frames, {
            "name": tid,
            "origin": origin,
            "travel": per,
            "stageYaw": 0 if face == "camera" else 90,
            "made": {**made, "sample": i, "score": round(float(scores[i]), 3), "best": i == best},
        })
        takes.append({"id": tid, "score": round(float(scores[i]), 3), "best": i == best})
    print(f"wrote {', '.join(t['id'] for t in takes)} to {take_dir} (best {takes[best]['id']})", flush=True)
    return takes


def write_clip(path, single, names, fps, segments, seg_frames, extra):
    pj = single["posed_joints"]  # [T, J, 3]
    assert len(names) == pj.shape[1], (len(names), pj.shape)
    doc = {
        "text": " / ".join(g["text"] for g in segments),
        "fps": fps,
        "stageYaw": 90,  # how the rig turns the clip: 90 walks right, 0 faces the camera (extra may set it)
        "segments": [{"text": g["text"], "start": int(sum(seg_frames[:i])), "frames": seg_frames[i]} for i, g in enumerate(segments)],
        "joints": names,
        "frames": np.round(pj, 4).tolist(),
        "footContacts": single.get("foot_contacts", np.zeros((len(pj), 4))).astype(int).tolist(),
        **extra,
    }
    path.write_text(json.dumps(doc))


# ---------- a loose clip (one prompt and a walk forward) ----------


def generate_loose(model, c, steps, device):
    from kimodo.constraints import Root2DConstraintSet
    from kimodo.tools import seed_everything

    fps, name = model.fps, c["name"]
    n = int(round(c.get("sec", 5.0) * fps))
    walk, walk_sec = c.get("walk", 0.0), c.get("walkSec", 2.6)
    keys = [{"t": 0.0, "x": 0.0}, {"t": walk_sec, "x": walk * BEAN_PER_METRE}] if walk > 0 else []
    constraints = []
    if keys:
        constraints.append(root_constraint(Root2DConstraintSet, model.skeleton, keys, 0.0, n, fps, device)[0])
    seed_everything(c.get("seed", 7))
    out = model(c.get("text", ""), n, constraint_lst=constraints, num_denoising_steps=steps, num_samples=1,
                post_processing=True, return_numpy=True)
    skel = model.skeleton.somaskel77 if hasattr(model.skeleton, "somaskel77") else model.skeleton
    single = {kk: (v[0] if hasattr(v, "shape") and v.ndim > 0 and v.shape[0] == 1 else v) for kk, v in out.items()}
    LOOSE.mkdir(parents=True, exist_ok=True)
    np.savez(LOOSE / f"{name}.npz", **single)
    seg = [{"text": c.get("text", ""), "sec": n / fps}]
    write_clip(LOOSE / f"{name}.json", single, list(skel.bone_order_names), fps, seg, [n],
               {"name": name, "walkEndFrame": min(n - 1, int(round(walk_sec * fps))) if walk > 0 else None})
    print("wrote", LOOSE / f"{name}.json", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shot", nargs="+", help="shot names (library/characters/bean/shots/<name>.json)")
    ap.add_argument("--actor", nargs="+", help="for a shot of several actors: only these (default: all)")
    ap.add_argument("--samples", type=int, help="takes to make per shot (default: the shot's samples, or 3)")
    ap.add_argument("--name", default="walk-stop")
    ap.add_argument("--text", default="")
    ap.add_argument("--sec", type=float, default=5.0, help="clip length")
    ap.add_argument("--walk", type=float, default=2.5, help="metres walked forward, +z (0 = no path)")
    ap.add_argument("--walk-sec", type=float, default=2.6, help="time to cover the walk")
    ap.add_argument("--steps", type=int, default=100, help="denoising steps")
    ap.add_argument("--seed", type=int)
    # the motion model needs float64, which Apple's GPU lacks: it runs on the CPU
    ap.add_argument("--device", default="cpu")
    ap.add_argument("--encoder-device")
    args = ap.parse_args()
    setup_env(args.encoder_device)

    if args.shot:
        shots = [json.loads((SHOTS / f"{s}.json").read_text()) for s in args.shot]
        t0 = time.time()
        model = load(args.device)
        print(f"model loaded in {time.time() - t0:.1f}s", flush=True)
        for s, sh in zip(args.shot, shots):
            # a shot of several actors: takes for each, in a folder of its own
            for a in sh.get("actors") or [None]:
                if a is not None and args.actor and a["id"] not in args.actor:
                    continue
                doc, where = (actor_doc(sh, a["id"]), TAKES / s / a["id"]) if a else (sh, TAKES / s)
                takes = generate_shot(model, doc, where, steps=args.steps, samples=args.samples, seed=args.seed, device=args.device)
                # the best sample plays
                (a or sh)["take"] = next(t["id"] for t in takes if t["best"])
                (SHOTS / f"{s}.json").write_text(json.dumps(sh, indent=2) + "\n")
        return
    c = {"name": args.name, "text": args.text, "sec": args.sec, "walk": args.walk, "walkSec": args.walk_sec, "seed": args.seed or 7}
    model = load(args.device, blank=not args.text.strip())
    generate_loose(model, c, args.steps, args.device)


if __name__ == "__main__":
    main()
