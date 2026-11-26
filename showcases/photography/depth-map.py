# The depth of a photo as a picture, for the blur test (decision 5): nearness per pixel from Apple's Core ML Depth
# Anything V2 (the same model and steps as tools/motion/photo_planes.py, which slices photos for parallax), written as an
# 8-bit grey PNG the size of the photo, white near, black far.
#   ~/.local/vtracer/.venv/bin/python -I showcases/photography/depth-map.py <photo> <out.png>
import os
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools', 'motion'))
from photo_planes import depth_map  # noqa: E402

photo, out = sys.argv[1], sys.argv[2]
rgb = np.asarray(Image.open(photo).convert('RGB'))
d = depth_map(rgb)
if d is None:
    sys.exit('The depth model is not installed (~/.local/vtracer/depth/DepthAnythingV2SmallF16.mlpackage).')
# a light smoothing that keeps edges: the blur is gathered per pixel, and a noisy depth would speckle it
d = cv2.bilateralFilter((d * 255).astype(np.float32), 7, 18, 5) / 255
cv2.imwrite(out, np.clip(d * 255 + .5, 0, 255).astype(np.uint8))
print(f'{out}: {rgb.shape[1]}x{rgb.shape[0]}, nearness {d.min():.2f}..{d.max():.2f}')
