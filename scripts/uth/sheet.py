"""A contact sheet: pictures in a grid, each with a line of text under it.

  python sheet.py <out.jpg> <columns> '<json list of files>' '<json list of labels>' [cell width]
"""
import json, sys
from PIL import Image, ImageDraw, ImageFont

out, cols, files, labels = sys.argv[1], int(sys.argv[2]), json.loads(sys.argv[3]), json.loads(sys.argv[4])
W = int(sys.argv[5]) if len(sys.argv) > 5 else 640
ims = [Image.open(f).convert("RGB") for f in files]
if not ims:
    sys.exit("no pictures")
H = round(W * ims[0].height / ims[0].width)
try:
    font = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 15)
except OSError:
    font = ImageFont.load_default()
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * W + (cols + 1) * 8, rows * (H + 30) + 8), (24, 24, 26))
d = ImageDraw.Draw(sheet)
for i, im in enumerate(ims):
    x, y = 8 + (i % cols) * (W + 8), 8 + (i // cols) * (H + 30)
    sheet.paste(im.resize((W, H), Image.LANCZOS), (x, y))
    d.text((x + 2, y + H + 5), labels[i] if i < len(labels) else "", fill=(235, 235, 235), font=font)
sheet.save(out, quality=88)
