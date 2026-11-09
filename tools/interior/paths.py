"""
Where the interior toolkit keeps things: under the app's data folder (CS_MOTION_DATA, else the repo when developing),
in interior/: the CC0 material and HDRI cache, the TRELLIS engine, and one work folder per board.
"""
import os

KIT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(KIT))
DATA = os.path.abspath(os.environ.get("CS_MOTION_DATA", REPO))
ROOT = os.path.join(DATA, "interior")
MATERIALS = os.environ.get("INTERIOR_MATERIALS", os.path.join(ROOT, "materials"))
HDRI = os.environ.get("INTERIOR_HDRI", os.path.join(ROOT, "hdri"))
ENGINE = os.environ.get("INTERIOR_TRELLIS", os.path.join(ROOT, "engines", "trellis-mac"))
BLENDER = os.environ.get("BLENDER_BIN", "/Applications/Blender.app/Contents/MacOS/Blender")


def board(name):
    """A board's work folder: inventory, cutouts, generated models, layout and looks, renders."""
    return os.path.join(ROOT, "boards", name)
