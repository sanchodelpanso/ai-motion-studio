# A flow sheet's four panels, each with a coordinate grid in panel pixels (656 wide, the sheet's own scale), to read
# where things stand. python refgrid.py <ref.png> <out.jpg>
import sys
from PIL import Image, ImageDraw, ImageFont
R = Image.open(sys.argv[1]).convert('RGB'); sx, sy = R.width / 1376, R.height / 768
boxes = [(22, 60, 678, 381), (698, 60, 1354, 381), (22, 403, 678, 748), (698, 403, 1354, 748)]
S = 1.0
tiles = []
for b in boxes:
    p = R.crop((int(b[0] * sx), int(b[1] * sy), int(b[2] * sx), int(b[3] * sy))).resize((b[2] - b[0], b[3] - b[1]))
    d = ImageDraw.Draw(p)
    try: f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 11)
    except Exception: f = ImageFont.load_default()
    for x in range(0, p.width, 50):
        d.line([(x, 0), (x, p.height)], fill=(40, 120, 200) if x % 100 == 0 else (150, 190, 230), width=1)
        if x % 100 == 0: d.text((x + 2, 2), str(x), fill=(20, 80, 180), font=f)
    for y in range(0, p.height, 50):
        d.line([(0, y), (p.width, y)], fill=(40, 120, 200) if y % 100 == 0 else (150, 190, 230), width=1)
        if y % 100 == 0: d.text((2, y + 2), str(y), fill=(20, 80, 180), font=f)
    tiles.append(p)
W = max(t.width for t in tiles); H = max(t.height for t in tiles)
o = Image.new('RGB', (W * 2 + 10, H * 2 + 10), (255, 255, 255))
for i, t in enumerate(tiles): o.paste(t, ((i % 2) * (W + 10), (i // 2) * (H + 10)))
o.save(sys.argv[2], quality=85)
