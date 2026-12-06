# The brass balance of scene 2, cut into its moving parts (Why Berkshire Didn't Crash When Warren Buffett Died):
#
#   ~/.local/vtracer/.venv/bin/python scripts/buffett/balance.py <generated balance .png> <out dir>
#
# The picture is a generated prop (Qwen-Image, asset brass-balance, seed 479917): a level balance seen from the front.
# Cut by measured boxes into bal-stand (column, finial, base), bal-beam (turns about the pivot at 495, 172),
# bal-pan-l and bal-pan-r (each hangs from its hook, 330 px either side of the pivot and 16 px under it).
# s2.js draws them by these numbers (S2_BAL).
import sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGBA')).copy()
H, W = im.shape[:2]
assert (W, H) == (995, 893), 'the boxes were measured on the 995 x 893 cut-out'
y, x = np.mgrid[0:H, 0:W]


def part(name, keep, box):
    p = im.copy(); p[..., 3] = np.where(keep, p[..., 3], 0)
    Image.fromarray(p[box[1]:box[3], box[0]:box[2]], 'RGBA').save(f'{out}/{name}.png'); print(name, box[2] - box[0], 'x', box[3] - box[1])


part('bal-stand', ((x >= 455) & (x < 535) & (y < 742)) | (y >= 728), (300, 10, 700, 893))
part('bal-beam', (y >= 146) & (y < 190), (140, 146, 846, 190))
part('bal-pan-l', (x < 350) & (y >= 188) & (y < 728), (0, 188, 350, 728))
part('bal-pan-r', (x >= 650) & (y >= 188) & (y < 728), (650, 188, 995, 728))
