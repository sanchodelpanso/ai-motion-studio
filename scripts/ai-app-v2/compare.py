# Side by side: the creator's flow panels (left) and our frames at the same beats (right), one chapter a sheet.
# python compare.py <ref.png> <out.jpg> <frame1> <frame2> <frame3> <frame4>  (frames in the panels' order: tl, tr, bl, br)
import sys
from PIL import Image, ImageDraw
ref, out, frames = sys.argv[1], sys.argv[2], sys.argv[3:7]
R = Image.open(ref).convert('RGB'); sx, sy = R.width / 1376, R.height / 768
boxes = [(22, 60, 678, 381), (698, 60, 1354, 381), (22, 403, 678, 748), (698, 403, 1354, 748)]
W, H = 720, 405
o = Image.new('RGB', (W * 2 + 12, (H + 8) * 4), (250, 248, 240))
for i, (b, f) in enumerate(zip(boxes, frames)):
    p = R.crop((int(b[0] * sx), int(b[1] * sy), int(b[2] * sx), int(b[3] * sy)))
    pw = W; ph = int(p.height * W / p.width); p = p.resize((pw, ph)); o.paste(p, (0, i * (H + 8) + (H - ph) // 2))
    o.paste(Image.open(f).convert('RGB').resize((W, H)), (W + 12, i * (H + 8)))
o.save(out, quality=82)
