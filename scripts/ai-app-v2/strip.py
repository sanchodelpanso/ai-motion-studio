# A contact sheet of a take's frames (scripts/ai-app-v2.mjs strip): tiles 4 across, each with its time and the words said.
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
src, dst, caps = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
TW, TH, CH, N = 480, 270, 34, 4
rows = (len(caps) + N - 1) // N
out = Image.new('RGB', (TW * N, (TH + CH) * rows), (250, 248, 240))
d = ImageDraw.Draw(out)
try: font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 15)
except Exception: font = ImageFont.load_default()
for i, (t, words) in enumerate(caps):
    f = os.path.join(src, f'{t:06.2f}.jpg')
    x, y = (i % N) * TW, (i // N) * (TH + CH)
    if os.path.exists(f): out.paste(Image.open(f).resize((TW, TH)), (x, y))
    d.text((x + 6, y + TH + 3), f'{t:.2f}s', fill=(160, 60, 40), font=font)
    d.text((x + 62, y + TH + 3), words[:58], fill=(40, 36, 30), font=font)
    d.text((x + 6, y + TH + 18), words[58:120], fill=(40, 36, 30), font=font)
out.save(dst, quality=82)
