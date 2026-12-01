# A picture lifted off its bright green ground (Qwen-Image's torn paper, newspaper): alpha from the green's excess, the
# green taken out of the fibres' edges, cropped to the thing.   key.py <in.png> <out.png> [shrink px]
import sys
import numpy as np
from PIL import Image, ImageFilter
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); R, G, B = a[..., 0], a[..., 1], a[..., 2]
ex = G - np.maximum(R, B); al = 1 - np.clip((ex - 10) / 55, 0, 1)
# a hole's worth of specks inside the sheet is filled, stray specks outside it dropped
m = Image.fromarray((al * 255).astype('uint8')).filter(ImageFilter.MedianFilter(3)); al = np.minimum(al, np.asarray(m) / 255.0 + .15)
shrink = int(sys.argv[3]) if len(sys.argv) > 3 else 0
if shrink: al = np.minimum(al, np.asarray(Image.fromarray((al * 255).astype('uint8')).filter(ImageFilter.MinFilter(shrink * 2 + 1)).filter(ImageFilter.GaussianBlur(.8))) / 255.0)
lum = (R + B) / 2; g2 = np.minimum(G, lum * 1.0 + 3)
# what was half green is brought to the paper's own colour
paper = np.median(a[(al > .99)], axis=0); t = np.clip((ex - 2) / 30, 0, 1)[..., None]
rgb = np.stack([R, g2, B], -1) * (1 - t) + paper * t * .97
out = np.dstack([np.clip(rgb, 0, 255), al * 255]).astype('uint8'); im = Image.fromarray(out, 'RGBA')
box = Image.fromarray(((al > .25) * 255).astype('uint8')).getbbox(); im.crop(box).save(sys.argv[2]); print(im.crop(box).size)
