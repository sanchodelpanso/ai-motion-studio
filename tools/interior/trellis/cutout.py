"""
The cutout TRELLIS.2 sees: BiRefNet's mask of a picture, saved as an RGBA PNG (and the mask alone), so a bad cutout can
be spotted, fixed by hand and fed back in (an RGBA input skips TRELLIS's own background removal).

  ~/tools/trellis-mac/.venv/bin/python cutout.py inputs/boucle-chair.png out/boucle-chair-cutout.png
"""
import sys

import torch
from PIL import Image
from torchvision import transforms
from transformers import AutoModelForImageSegmentation

src, dst = sys.argv[1:3]
model = AutoModelForImageSegmentation.from_pretrained("ZhengPeng7/BiRefNet", trust_remote_code=True).float().eval()
image = Image.open(src).convert("RGB")
x = transforms.Compose([
    transforms.Resize((1024, 1024)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])(image).unsqueeze(0)
with torch.no_grad():
    mask = model(x)[-1].sigmoid()[0].squeeze()
mask = transforms.ToPILImage()(mask).resize(image.size)
mask.save(dst.replace(".png", "-mask.png"))
image.putalpha(mask)
image.save(dst)
print("saved", dst)
