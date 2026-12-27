# A generated person → a clean RGBA cut-out with the face's small features cleared to skin (drawn in code instead).
import sys, json
from PIL import Image, ImageDraw
import numpy as np
src, out, face = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
im = Image.open(src).convert('RGB'); W, H = im.size
work = im.copy(); MAG = (255, 0, 255)
for x in list(range(0, W, 12)) + [W - 1]:
    for y in (0, H - 1):
        if sum(work.getpixel((x, y))) > 700: ImageDraw.floodfill(work, (x, y), MAG, thresh=26)
for y in list(range(0, H, 12)) + [H - 1]:
    for x in (0, W - 1):
        if sum(work.getpixel((x, y))) > 700: ImageDraw.floodfill(work, (x, y), MAG, thresh=26)
a = np.array(im).astype(np.int32); m = np.array(work)
alpha = np.where((m[..., 0] == 255) & (m[..., 1] == 0) & (m[..., 2] == 255), 0, 255).astype(np.uint8)
# the face: inside the box, every non-skin blob that does not touch the box's edge becomes skin
if not face: face = {"box": [0, 0, 2, 2], "skin": [0, 0, 0]}
x0, y0, x1, y1 = face["box"]; sub = a[y0:y1, x0:x1]
near = sub.reshape(-1, 3)[np.abs(sub.reshape(-1, 3) - np.array(face["skin"])).sum(1) < 40]
skin = np.median(near, axis=0) if len(near) else np.array(face["skin"])
off = np.abs(sub - skin).sum(2) > 34
from collections import deque
lab = np.zeros(off.shape, np.int32); n = 0; hh, ww = off.shape
for i in range(hh):
    for j in range(ww):
        if off[i, j] and not lab[i, j]:
            n += 1; q = deque([(i, j)]); lab[i, j] = n; cells = []; edge = False
            while q:
                u, v = q.popleft(); cells.append((u, v))
                if u in (0, hh - 1) or v in (0, ww - 1): edge = True
                for du, dv in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    p, r = u + du, v + dv
                    if 0 <= p < hh and 0 <= r < ww and off[p, r] and not lab[p, r]: lab[p, r] = n; q.append((p, r))
            if not edge:
                for u, v in cells:
                    for du in (-1, 0, 1):
                        for dv in (-1, 0, 1):
                            p, r = u + du, v + dv
                            if 0 <= p < hh and 0 <= r < ww: sub[p, r] = skin
a[y0:y1, x0:x1] = sub
rgba = np.dstack([a.astype(np.uint8), alpha]); img = Image.fromarray(rgba, 'RGBA')
bb = img.getchannel('A').getbbox(); img = img.crop(bb); img.save(out)
print(json.dumps({'crop': bb, 'size': img.size, 'skin': [int(v) for v in skin]}))
