# A contact sheet of pictures: python sheet.py <out.jpg> <scale> <cols> files...  (the vtracer venv has Pillow)
import sys
from PIL import Image
out, s, cols, fs = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in fs]
w, h = ims[0].size; tw, th = int(w * s), int(h * s)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (tw * cols, th * rows), 'white')
for i, im in enumerate(ims): sheet.paste(im.resize((tw, th), Image.LANCZOS), ((i % cols) * tw, (i // cols) * th))
sheet.save(out, quality=86); print(sheet.size)
