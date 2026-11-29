"""The model as a machine: a Galton board. A card panel (640 x 760) pinned at its corners with ten staggered rows of steel nails. Parts: sff-galton-board (root), sff-galton-pegs, sff-galton-pins.
Statistics for Finance, the series' 3D kit: shapes, tones and finishes live in ../sff-kit/kit.py (docs/statistics-for-finance/toolkit.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sff-kit'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 0, 0], -16, 56, 2000, 24), "studio": {"paper": "#F3EFE6", "key": 2.6, "key_yaw": -45, "key_pitch": 46, "room": .6, "softbox": 1.4}}


def build(M):
    kit.make_galton('sff-galton')
