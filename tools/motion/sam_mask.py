# A thing in a picture cut out by the points a writer clicks on it (SAM 2.1, Apple's Core ML build, tiny), for
# measure.py when macOS's subject mask leaves a piece out or takes in what is not the thing: points on it, and points
# off it, in the picture's px. The models live in ~/.local/vtracer/sam2 (SAM2_1Tiny{ImageEncoder,PromptEncoder,
# MaskDecoder}FLOAT16.mlpackage from huggingface.co/apple/coreml-sam2.1-tiny), coremltools beside vtracer.
import os
import numpy as np
import cv2

HOME = os.environ.get('VTRACER_HOME') or os.path.expanduser('~/.local/vtracer')
_models = {}


def _model(name):
    if name not in _models:
        import coremltools as ct
        _models[name] = ct.models.MLModel(os.path.join(HOME, 'sam2', f'SAM2_1Tiny{name}FLOAT16.mlpackage'))
    return _models[name]


def available():
    return all(os.path.exists(os.path.join(HOME, 'sam2', f'SAM2_1Tiny{n}FLOAT16.mlpackage')) for n in ('ImageEncoder', 'PromptEncoder', 'MaskDecoder'))


def sam_mask(rgb, on, off=()):
    """The mask (uint8, 1 on the thing) of an RGB picture's thing under the points `on`, leaving out those `off`."""
    from PIL import Image
    h, w = rgb.shape[:2]
    enc = _model('ImageEncoder').predict({'image': Image.fromarray(rgb).resize((1024, 1024), Image.BICUBIC)})
    pts = [[x * 1024 / w, y * 1024 / h] for x, y in list(on) + list(off)]
    labels = [1] * len(on) + [0] * len(off)
    prompt = _model('PromptEncoder').predict({'points': np.array([pts], np.float32), 'labels': np.array([labels], np.float32)})
    out = _model('MaskDecoder').predict({'image_embedding': enc['image_embedding'], 'sparse_embedding': prompt['sparse_embeddings'],
                                         'dense_embedding': prompt['dense_embeddings'], 'feats_s0': enc['feats_s0'], 'feats_s1': enc['feats_s1']})
    # the best of its three guesses, back at the picture's size
    best = int(np.argmax(out['scores'][0]))
    logits = cv2.resize(out['low_res_masks'][0, best].astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    return (logits > 0).astype(np.uint8)
