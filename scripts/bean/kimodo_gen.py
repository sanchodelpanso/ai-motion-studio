"""Generate a Kimodo motion on the Mac and write it for the bean rig.

Run with Kimodo's own environment (installed in ~/.local/kimodo):
  ~/.local/kimodo/.venv/bin/python -I scripts/bean/kimodo_gen.py --name walk-stop \
      --text "A person walks forward and stops." --walk 2.5 --walk-sec 2.6 --sec 5

--text "" runs with a blank prompt (no encoder loaded): the motion then
follows only the constraints (the root path).

--batch clips.json makes several clips with one model load;
--shot scripts/bean/shots/array.json makes a shot's motion (timed prompts + walk).

Writes renders/bean/kimodo/<name>.npz (Kimodo's own output) and <name>.json
(joint positions per frame, 30 fps, metres, Y up) that bean.js reads.
"""

import argparse
import json
import os
import sys
import time
from pathlib import Path

import numpy as np
import torch

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "renders" / "bean" / "kimodo"


class BlankText(torch.nn.Module):
    """Stands in for the Llama text encoder: every prompt reads as empty."""

    def forward(self, texts):
        texts = [texts] if isinstance(texts, str) else texts
        return torch.zeros(len(texts), 1, 4096), [1] * len(texts)

    def to(self, *a, **k):
        return self


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", default="walk-stop")
    ap.add_argument("--text", default="")
    ap.add_argument("--sec", type=float, default=5.0, help="clip length")
    ap.add_argument("--walk", type=float, default=2.5, help="metres walked forward, +z (0 = no path)")
    ap.add_argument("--walk-sec", type=float, default=2.6, help="time to cover the walk")
    ap.add_argument("--steps", type=int, default=100, help="denoising steps")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--batch", help="JSON list of clips: {name, text, sec, walk, walkSec, seed}")
    ap.add_argument("--shot", nargs="+", help="shot files (scripts/bean/shots/*.json): their motion segments and walk")
    # the motion model needs float64, which Apple's GPU lacks: it runs on the CPU
    ap.add_argument("--device", default="cpu")
    ap.add_argument("--encoder-device", default="mps" if torch.backends.mps.is_available() else "cpu")
    args = ap.parse_args()

    # Text prompts use Kimodo's LLM2Vec encoder on meta-llama/Meta-Llama-3-8B-Instruct
    # (gated: the Hugging Face login must have Meta's approval).
    os.environ.setdefault("TEXT_ENCODER_MODE", "local")
    os.environ.setdefault("TEXT_ENCODER_DEVICE", args.encoder_device)

    from kimodo.constraints import Root2DConstraintSet
    from kimodo.model.load_model import load_model
    from kimodo.tools import seed_everything

    # one clip from the flags, several from --batch, or one per --shot (the encoder loads once)
    if args.shot:
        clips = [clip_from_shot(json.loads(Path(p).read_text())) for p in args.shot]
    elif args.batch:
        clips = json.loads(Path(args.batch).read_text())
    else:
        clips = [{"name": args.name, "text": args.text, "sec": args.sec, "walk": args.walk, "walkSec": args.walk_sec}]
    blank = all(not (c.get("text", "") or "".join(g["text"] for g in c.get("segments", []))).strip() for c in clips)
    t0 = time.time()
    model = load_model("kimodo-soma-rp", device=args.device, text_encoder=BlankText() if blank else None)
    print(f"model loaded in {time.time() - t0:.1f}s", flush=True)
    for c in clips:
        generate(model, Root2DConstraintSet, seed_everything, args, c)


# stage units the bean travels per metre the generated person walks (TRAVEL 0.417
# / a human hip height of ~0.95 m); the bean's own legs are shorter, so it takes
# wide strides for them. bean.js measures the exact one per clip and lines the
# clip up at the walk's end
BEAN_PER_METRE = 0.44


def clip_from_shot(shot):
    """A shot's motion: its timed prompts, and a walk from actor.start to actor.stop,
    or several moves: actor.moves = [{to, sec: [from, until]}] in stage units and
    shot seconds (the body is free between them, e.g. to bend and pick something up)."""
    a = shot.get("actor", {})
    walk_units = a.get("stop", 0) - a.get("start", 0)
    if a.get("moves"):
        x, moves = a.get("start", 0), []
        for m in a["moves"]:
            moves.append({"from": (x - a["start"]) / BEAN_PER_METRE, "to": (m["to"] - a["start"]) / BEAN_PER_METRE,
                          "sec": m["sec"]})
            x = m["to"]
        walk_units = 0
    return {
        "moves": moves if a.get("moves") else None,
        "name": shot["name"],
        "segments": shot["motion"],
        "walk": max(0.0, walk_units / BEAN_PER_METRE),
        "walkSec": a.get("walkSec", 2.6),
        "pathOnlyWhileWalking": True,  # after the walk the body may step and lean freely
        "seed": shot.get("seed"),
        # Kimodo does not always follow a prompt: make a few and keep the one that
        # does the shot's beats best (see best_sample)
        "samples": shot.get("samples", 3),
        "beats": shot.get("beats", []),
    }


def best_sample(pj, names, c, seg_frames):
    """Score each generated sample on the shot's beats; returns (best index, scores).

    An aim beat wants the named hand reaching forward (Kimodo's +z) during its
    segment: the score is the furthest forward the hand gets from its shoulder,
    plus, with "stride", half how far apart the feet are (front to back) at that
    moment, so a staggered stance while pointing wins, not a step on the way."""
    ix = {n: i for i, n in enumerate(names)}
    starts = np.cumsum([0] + seg_frames)
    scores = np.zeros(pj.shape[0])
    hands = lambda f0, f1: (pj[:, f0:f1, ix["LeftHand"], 1] + pj[:, f0:f1, ix["RightHand"], 1]) / 2
    for b in c.get("beats", []):
        g = b.get("segment", 0)
        if b.get("do") == "pick":  # hands down to the floor: the lower the better
            scores -= hands(starts[g], starts[g + 1]).min(axis=1)
        if b.get("do") == "place":  # hands up high: the higher the better
            scores += hands(starts[g], starts[g + 1]).max(axis=1)
        if b.get("do") != "aim":
            continue
        side = "Right" if b.get("hand", "R") == "R" else "Left"
        g = b.get("segment", 0)
        f0, f1 = starts[g], starts[g + 1]
        reach = pj[:, f0:f1, ix[side + "Hand"], 2] - pj[:, f0:f1, ix[side + "Arm"], 2]
        scores += reach.max(axis=1)
        if b.get("stride"):
            at = f0 + reach.argmax(axis=1)
            apart = np.abs(pj[np.arange(len(at)), at, ix["LeftFoot"], 2] - pj[np.arange(len(at)), at, ix["RightFoot"], 2])
            scores += 0.5 * apart
    return int(scores.argmax()), scores


def generate(model, Root2DConstraintSet, seed_everything, args, c):
    name, text = c["name"], c.get("text", "")
    fps = model.fps
    segments = c.get("segments")
    if segments:
        seg_frames = [int(round(g["sec"] * fps)) for g in segments]
        n = sum(seg_frames)
    else:
        n = int(round(c.get("sec", 5.0) * fps))
    walk, walk_sec = c.get("walk", 0.0), c.get("walkSec", 2.6)
    walk_end = min(n - 1, int(round(walk_sec * fps)))
    constraints = []
    if c.get("moves"):
        # each move: ease from its start to its end along +z over its seconds; between
        # moves and after the last the body stays where it got to (a person picking
        # something up or reaching for a shelf otherwise walks off toward it)
        idx, zs = [], []
        for k, m in enumerate(c["moves"]):
            f0, f1 = (int(round(v * fps)) for v in m["sec"])
            for f in range(f0, min(f1, n - 1) + 1, 3):
                u = (f - f0) / max(1, f1 - f0)
                e = u * u * (3 - 2 * u) * 0.35 + u * 0.65
                idx.append(f)
                zs.append(m["from"] + (m["to"] - m["from"]) * e)
            nxt = int(round(c["moves"][k + 1]["sec"][0] * fps)) if k + 1 < len(c["moves"]) else n
            for f in range(f1 + 6, nxt - 2, 6):
                idx.append(f)
                zs.append(m["to"])
        idx = np.array(idx)
        path = np.stack([np.zeros(len(zs)), np.array(zs)], -1).astype(np.float32)
        constraints.append(Root2DConstraintSet(model.skeleton, torch.tensor(idx), torch.tensor(path, device=args.device)))
        walk_end = min(n - 1, int(round(c["moves"][-1]["sec"][1] * fps)))
        walk = c["moves"][-1]["to"]
    elif walk > 0:
        # root path on the ground (x, z): ease in, cover the distance, ease out, then hold
        idx = np.arange(0, walk_end + 1, 3) if c.get("pathOnlyWhileWalking") else np.arange(0, n, 3)
        t = np.clip(idx / (walk_sec * fps), 0, 1)
        s = t * t * (3 - 2 * t) * 0.35 + t * 0.65  # mostly steady, softened ends
        # Kimodo's people start facing +z, so "forward" is +z; bean.js turns the clip onto the stage's +x
        path = np.stack([np.zeros_like(s), s * walk], -1).astype(np.float32)
        constraints.append(Root2DConstraintSet(model.skeleton, torch.tensor(idx), torch.tensor(path, device=args.device)))

    seed = c.get("seed")
    seed_everything(args.seed if seed is None else seed)
    t0 = time.time()
    if segments:
        # timed prompts, one after another, joined with short transitions
        out = model(
            [g["text"] for g in segments],
            seg_frames,
            constraint_lst=constraints,
            num_denoising_steps=args.steps,
            num_samples=c.get("samples", 1),
            multi_prompt=True,
            post_processing=True,
            return_numpy=True,
        )
    else:
        out = model(
            text,
            n,
            constraint_lst=constraints,
            num_denoising_steps=args.steps,
            num_samples=1,
            post_processing=True,
            return_numpy=True,
        )
    print(f"{name}: {n} frames in {time.time() - t0:.1f}s", flush=True)

    OUT.mkdir(parents=True, exist_ok=True)
    # the output is on the full 77-joint SOMA skeleton, not the model's 30-joint one
    skel = model.skeleton
    if out["posed_joints"].shape[-2] != skel.nbjoints and hasattr(skel, "somaskel77"):
        skel = skel.somaskel77
    names = list(skel.bone_order_names)
    k = int(out["posed_joints"].shape[0]) if out["posed_joints"].ndim == 4 else 1
    pick = 0
    if k > 1 and segments:
        pick, scores = best_sample(out["posed_joints"], names, c, seg_frames)
        print(f"{name}: {k} samples, beat scores {np.round(scores, 2).tolist()}, keeping {pick}", flush=True)
    single = {kk: (v[pick] if hasattr(v, "shape") and v.ndim > 0 and v.shape[0] == k else v) for kk, v in out.items()}
    np.savez(OUT / f"{name}.npz", **single)

    pj = single["posed_joints"]  # [T, J, 3]
    assert len(names) == pj.shape[1], (len(names), pj.shape)
    doc = {
        "name": name,
        "text": text,
        "fps": fps,
        "stageYaw": c.get("stageYaw", 90),  # how bean.js turns the clip: 90 walks right, 0 faces the camera
        "walkEndFrame": walk_end if walk > 0 else None,
        "segments": [
            {"text": g["text"], "start": int(sum(seg_frames[:i])), "frames": seg_frames[i]} for i, g in enumerate(segments)
        ] if segments else None,
        "joints": names,
        "frames": np.round(pj, 4).tolist(),
        "footContacts": single.get("foot_contacts", np.zeros((len(pj), 4))).astype(int).tolist(),
    }
    (OUT / f"{name}.json").write_text(json.dumps(doc))
    print("wrote", OUT / f"{name}.json", flush=True)

if __name__ == "__main__":
    main()
