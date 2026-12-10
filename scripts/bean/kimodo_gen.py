"""Generate a Kimodo motion on the Mac and write it for the bean rig.

Run with Kimodo's own environment (installed in ~/.local/kimodo):
  ~/.local/kimodo/.venv/bin/python -I scripts/bean/kimodo_gen.py --name walk-stop \
      --text "A person walks forward and stops." --walk 2.5 --walk-sec 2.6 --sec 5

--text "" (or no Llama access yet) runs with a blank prompt: the motion then
follows only the constraints (the root path).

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
    ap.add_argument("--device", default="mps" if torch.backends.mps.is_available() else "cpu")
    args = ap.parse_args()

    from kimodo.constraints import Root2DConstraintSet
    from kimodo.model.load_model import load_model
    from kimodo.tools import seed_everything

    blank = not args.text.strip()
    t0 = time.time()
    model = load_model("kimodo-soma-rp", device=args.device, text_encoder=BlankText() if blank else None)
    print(f"model loaded on {args.device} in {time.time() - t0:.1f}s", flush=True)

    fps = model.fps
    n = int(round(args.sec * fps))
    constraints = []
    if args.walk > 0:
        # root path on the ground (x, z): ease in, cover the distance, ease out, then hold
        idx = np.arange(0, n, 3)
        t = np.clip(idx / (args.walk_sec * fps), 0, 1)
        s = t * t * (3 - 2 * t) * 0.35 + t * 0.65  # mostly steady, softened ends
        # Kimodo's people start facing +z, so "forward" is +z; bean.js turns the clip onto the stage's +x
        path = np.stack([np.zeros_like(s), s * args.walk], -1).astype(np.float32)
        constraints.append(
            Root2DConstraintSet(
                model.skeleton,
                torch.tensor(idx),
                torch.tensor(path, device=args.device),
            )
        )

    seed_everything(args.seed)
    t0 = time.time()
    out = model(
        args.text,
        n,
        constraint_lst=constraints,
        num_denoising_steps=args.steps,
        num_samples=1,
        post_processing=True,
        return_numpy=True,
    )
    print(f"generated {n} frames in {time.time() - t0:.1f}s", flush=True)

    OUT.mkdir(parents=True, exist_ok=True)
    single = {k: (v[0] if hasattr(v, "shape") and v.ndim > 0 and v.shape[0] == 1 else v) for k, v in out.items()}
    np.savez(OUT / f"{args.name}.npz", **single)

    pj = single["posed_joints"]  # [T, J, 3]
    # the output is on the full 77-joint SOMA skeleton, not the model's 30-joint one
    skel = model.skeleton
    if pj.shape[1] != skel.nbjoints and hasattr(skel, "somaskel77"):
        skel = skel.somaskel77
    names = list(skel.bone_order_names)
    assert len(names) == pj.shape[1], (len(names), pj.shape)
    doc = {
        "name": args.name,
        "text": args.text,
        "fps": fps,
        "joints": names,
        "frames": np.round(pj, 4).tolist(),
        "footContacts": single.get("foot_contacts", np.zeros((len(pj), 4))).astype(int).tolist(),
    }
    (OUT / f"{args.name}.json").write_text(json.dumps(doc))
    print("wrote", OUT / f"{args.name}.json", pj.shape)


if __name__ == "__main__":
    main()
