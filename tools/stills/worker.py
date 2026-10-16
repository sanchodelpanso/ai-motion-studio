"""Draws storyboard stills with a local MLX image model (mflux), keeping the model loaded between frames.

One JSON request per stdin line, one JSON reply per stdout line:
  {"model": "flux2-klein-4b", "prompt": "...", "out": "/abs/file.png", "refs": ["/abs/ref.png"], "seed": 7, "width": 1344, "height": 768}
  -> {"ok": true, "out": "...", "seconds": 9.1} or {"ok": false, "error": "..."}
Its Python is a venv of its own: STILLS_PYTHON, or ~/.local/imagegen/.venv (uv venv + uv pip install
"mflux @ git+https://github.com/mflux-community/mflux.git@main": Qwen-Image 2.1 Turbo is newer than mflux 0.22.0 on PyPI).
"""
import gc
import json
import os
import sys
import tempfile
import threading
import time
import traceback

import mlx.core as mx
from mflux.models.common.resolution.config_resolution import ConfigResolution

# Per model id: how it loads, its steps, and whether it takes reference images.
MODELS = {
    "flux2-klein-4b": {"family": "flux2", "steps": 4, "quantize": 8, "refs": True},
    "flux2-klein-9b": {"family": "flux2", "steps": 4, "quantize": 8, "refs": True},
    "qwen-image-2.1-turbo": {"family": "qwen21", "steps": 8, "quantize": 8, "refs": True},
    "z-image-turbo": {"family": "zimage", "steps": 9, "quantize": 8, "refs": False},
}

# The one pipeline in memory, by (model id, whether it takes references). FLUX.2 draws from words and from pictures
# with two pipelines that share no weights: keeping both took a 64 GB Mac into swap, so the other one is let go.
loaded = {}

# MLX keeps freed buffers for reuse; uncapped, that cache grew by gigabytes a frame.
mx.set_cache_limit(2 * 1024 ** 3)


def release():
    gc.collect()
    mx.clear_cache()


def load(model_id, edit=False):
    key = (model_id, edit and MODELS[model_id]["family"] == "flux2")
    if key in loaded:
        return loaded[key]
    if loaded:
        loaded.clear()
        release()
    spec = MODELS[model_id]
    if spec["family"] == "flux2":
        from mflux.models.flux2.variants import Flux2Klein, Flux2KleinEdit
        config = ConfigResolution.resolve_restricted(model_id, "flux2-klein-4b", model_path=None, base_model=None,
                                                     extra_keys=("flux2-klein-9b",))
        model = (Flux2KleinEdit if key[1] else Flux2Klein)(model_config=config, quantize=spec["quantize"])
    elif spec["family"] == "qwen21":
        from mflux.models.qwen21.variants.edit.qwen_image_21_edit import QwenImage21Edit
        config = ConfigResolution.resolve_restricted(model_id, "qwen-image-2.1", model_path=None, base_model=None,
                                                     extra_keys=("qwen-image-2.1-turbo",))
        model = QwenImage21Edit(model_config=config, quantize=spec["quantize"])
    else:
        from mflux.models.z_image.variants.z_image import ZImage
        config = ConfigResolution.resolve_restricted(model_id, "z-image-turbo", model_path=None, base_model=None)
        model = ZImage(model_config=config, quantize=spec["quantize"])
    loaded[key] = model
    return model


# References are there for their style alone, and each one costs about as much as the frame at full size: they go
# in small, kept per path so a run shrinks each one once.
REF_SIDE = 640
small_refs = {}


def small(path):
    if path not in small_refs:
        from PIL import Image
        image = Image.open(path).convert("RGB")
        image.thumbnail((REF_SIDE, REF_SIDE))
        out = os.path.join(tempfile.gettempdir(), f"stills-ref-{abs(hash((path, os.path.getmtime(path))))}.png")
        image.save(out)
        small_refs[path] = out
    return small_refs[path]


def draw(req):
    spec = MODELS[req["model"]]
    refs = [small(r) for r in (req.get("refs") or [])[:4]] if spec["refs"] else []
    model = load(req["model"], edit=bool(refs))
    # A picture to start from (image to image), for frames steered without references.
    start = dict(image_path=req["image"], image_strength=float(req.get("strength", 0.55))) if req.get("image") else {}
    common = dict(seed=int(req.get("seed", 7)), prompt=req["prompt"], width=int(req.get("width", 1344)),
                  height=int(req.get("height", 768)), num_inference_steps=spec["steps"])
    if spec["family"] == "flux2" and refs:
        image = model.generate_image(**common, image_paths=refs)
    elif spec["family"] == "flux2":
        image = model.generate_image(**common, **start)
    elif spec["family"] == "qwen21":
        image = model.generate_image(**common, image_paths=refs or None)
    else:
        image = model.generate_image(**common, **start)
    image.save(path=req["out"], overwrite=True)
    del image
    release()


def leave_with_parent():
    # The API process that started it may restart mid-frame; a frame or a download must not outlive it.
    parent = os.getppid()
    while True:
        time.sleep(2)
        if os.getppid() != parent:
            os._exit(0)


def main():
    threading.Thread(target=leave_with_parent, daemon=True).start()
    # Replies go to the real stdout alone: mflux prints its own progress ("Downloading model…") there too.
    replies = sys.stdout
    sys.stdout = sys.stderr
    for line in sys.stdin:
        if not line.strip():
            continue
        started = time.time()
        try:
            req = json.loads(line)
            if req.get("model") not in MODELS:
                raise ValueError(f"Unknown image model {req.get('model')!r}.")
            draw(req)
            reply = {"ok": True, "out": req["out"], "seconds": round(time.time() - started, 2)}
        except Exception as e:  # one bad frame never ends the worker
            traceback.print_exc(file=sys.stderr)
            reply = {"ok": False, "error": f"{type(e).__name__}: {e}"}
        replies.write("@@stills " + json.dumps(reply) + "\n")
        replies.flush()


if __name__ == "__main__":
    main()
