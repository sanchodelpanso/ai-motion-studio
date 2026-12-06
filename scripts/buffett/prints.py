# The pilot's real pictures made ready for the paper world (Why Berkshire Didn't Crash When Warren Buffett Died):
#
#   ~/.local/vtracer/.venv/bin/python scripts/buffett/prints.py <dir with the Commons files> <out dir>
#
#   print-stanton   Seabury Stanton, 1957 (Commons, public domain, Rayon Publishing Corporation): a black halftone print
#   print-looms     Lewis Hine's weave room, Cornell Mill, 1912 (Library of Congress, public domain): a halftone print
#   bill-front      a one-dollar silver certificate, series 1957 (National Numismatic Collection, public domain): its face
#   bill-back       the same note's green back
#   coin-quarter    a silver Washington quarter's face (the design struck 1932–1964; public domain)
#   print-omaha     Buffett's house on Farnam Street, Omaha (board asset buffett-s-omaha-house, given as the 3rd argument)
# The halftones are dot screens like the cut-outs' (cutouts.py), so a small source (Stanton's is 319 px) prints clean.
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageOps

src, out = sys.argv[1], sys.argv[2]
PAPER, INK = np.array([244, 241, 234], float), np.array([28, 28, 30], float)


def screen(h, w, cell, ang=np.pi / 4):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    u, v = (x * np.cos(ang) + y * np.sin(ang)) / cell, (-x * np.sin(ang) + y * np.cos(ang)) / cell
    return np.hypot(u - np.floor(u) - .5, v - np.floor(v) - .5)


def halftone(img, width, cell, lo=.06, hi=.9, gamma=1.0, ink=INK, paper=PAPER):
    im = img.convert('L'); k = width / im.width
    im = im.resize((width, round(im.height * k)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(cell * .18))
    lum = np.clip((np.asarray(im, float) / 255 - lo) / (hi - lo), 0, 1) ** gamma
    r = np.sqrt(np.clip(1 - lum, 0, 1) / np.pi)
    cov = np.clip((r - screen(*lum.shape, cell)) * cell + .5, 0, 1)[..., None]
    return Image.fromarray((paper * (1 - cov) + ink * cov).clip(0, 255).astype(np.uint8))


def trim_dark(img, thr=40):
    """The picture inside a black scanner ground: the box of everything lighter than thr."""
    a = np.asarray(img.convert('L')); ys, xs = np.nonzero(a > thr)
    return img.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


# Stanton: the face and shoulders, a touch of contrast
st = Image.open(f'{src}/seabury-stanton.jpg').convert('L')
st = ImageOps.autocontrast(st.crop((6, 6, 313, 399)), cutoff=1)
halftone(st, 900, 9, lo=.04, hi=.86, gamma=.85).save(f'{out}/print-stanton.png')

# the weave room: inside the print's own border, the looms running to the far wall
lm = Image.open(f'{src}/weave-room.jpg').convert('L')
w, h = lm.size; lm = ImageOps.autocontrast(lm.crop((round(w * .03), round(h * .04), round(w * .975), round(h * .95))), cutoff=1)
halftone(lm, 1500, 8, lo=.1, hi=.92, gamma=1.05, ink=np.array([31, 42, 60], float)).save(f'{out}/print-looms.png')

# the dollar: the note is scanned face over back on black
note = Image.open(f'{src}/dollar-1957.jpg').convert('RGB')
w, h = note.size
for name, box in (('bill-front', (0, 0, w, h // 2)), ('bill-back', (0, h // 2, w, h))):
    b = trim_dark(note.crop(box)); b = b.resize((1400, round(b.height * 1400 / b.width)), Image.LANCZOS)
    b.save(f'{out}/{name}.png'); print(name, b.size)

q = Image.open(f'{src}/quarter.png').convert('RGBA')
print('quarter alpha', q.getextrema()[3]); q.save(f'{out}/coin-quarter.png')
if len(sys.argv) > 3:
    hs = ImageOps.autocontrast(Image.open(sys.argv[3]).convert('L'), cutoff=1)
    halftone(hs, 1280, 8, lo=.08, hi=.94, gamma=1.0, ink=np.array([31, 42, 60], float)).save(f'{out}/print-omaha.png')
for n in ('print-stanton', 'print-looms'): print(n, Image.open(f'{out}/{n}.png').size)
