"""
Crops and RGBA cutouts for every generated object in the inventory: BiRefNet's mask of the crop, minus the masks of
objects standing in front (subtract), so TRELLIS models the object alone and invents only what is hidden.

  ~/tools/trellis-mac/.venv/bin/python -I prep.py inventory.json
"""
import json, os, sys
import numpy as np
import torch
from PIL import Image
from torchvision import transforms
from transformers import AutoModelForImageSegmentation

HERE = os.path.dirname(os.path.abspath(sys.argv[1]))     # the board's work folder
inv = json.load(open(sys.argv[1]))
model = AutoModelForImageSegmentation.from_pretrained("ZhengPeng7/BiRefNet", trust_remote_code=True).float().eval()
tf = transforms.Compose([transforms.Resize((1024, 1024)), transforms.ToTensor(),
                         transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])])
for name, o in inv["objects"].items():
    if o["route"] != "gen":
        continue
    out = os.path.join(HERE, "inputs", f"{name}.png")
    if o.get("cutout"):
        Image.open(o["cutout"]).save(out)
        print(name, "cutout given")
        continue
    x0, y0, x1, y1 = o["crop"]
    img = Image.open(os.path.join(inv["refs_dir"], o["ref"])).convert("RGB").crop((x0, y0, x1, y1))
    with torch.no_grad():
        m = model(tf(img).unsqueeze(0))[-1].sigmoid()[0].squeeze().numpy()
    mask = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize(img.size, Image.BILINEAR)).astype(np.float32) / 255
    for s in o.get("subtract", []):
        sm = np.asarray(Image.open(s["mask"]).convert("L")).astype(np.float32) / 255
        ox, oy = s["at"][0] - x0, s["at"][1] - y0
        h, w = sm.shape
        ys, xs = slice(max(oy, 0), min(oy + h, mask.shape[0])), slice(max(ox, 0), min(ox + w, mask.shape[1]))
        mask[ys, xs] *= 1 - sm[ys.start - oy:ys.stop - oy, xs.start - ox:xs.stop - ox]
    rgba = img.copy()
    rgba.putalpha(Image.fromarray((mask * 255).astype(np.uint8)))
    rgba.save(out)
    Image.fromarray((mask * 255).astype(np.uint8)).save(out.replace(".png", "-mask.png"))
    print(name, "cut out", img.size)
