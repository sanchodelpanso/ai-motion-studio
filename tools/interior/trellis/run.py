"""
Runs trellis-mac's generate.py with the open BiRefNet (ZhengPeng7/BiRefNet, MIT) cutting out the object, in place of
TRELLIS.2's default briaai/RMBG-2.0 (gated, non-commercial). Same model family, same code path: only the weights asked
for change. All arguments pass through to generate.py, e.g.

  ~/tools/trellis-mac/.venv/bin/python ~/tools/trellis-run/run.py inputs/boucle-chair.png --output out/boucle-chair
"""
import os
import runpy
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from paths import ENGINE as PORT  # noqa: E402
OPEN_CUTOUT = "ZhengPeng7/BiRefNet"

# generate.py sets this with setdefault; it must be set before torch is first imported, which transformers does.
os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")

from transformers import AutoModelForImageSegmentation  # noqa: E402

_from_pretrained = AutoModelForImageSegmentation.from_pretrained


def _open_cutout(name, *args, **kwargs):
    if name != "briaai/RMBG-2.0":
        return _from_pretrained(name, *args, **kwargs)
    print(f"Background removal: {OPEN_CUTOUT} (in place of {name})")
    # Its saved weights are half precision and load that way; the pipeline feeds it full-precision pictures.
    return _from_pretrained(OPEN_CUTOUT, *args, **kwargs).float()


AutoModelForImageSegmentation.from_pretrained = _open_cutout

sys.argv[0] = os.path.join(PORT, "generate.py")
runpy.run_path(sys.argv[0], run_name="__main__")
