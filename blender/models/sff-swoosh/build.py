"""The title's cobalt satin ribbon: a band lying on the page along a curve, turning over once, riding a few units over the
paper so it throws a soft shadow. One object, sff-swoosh (the lower-left piece; the bake makes the upper-right one too).
Statistics for Finance, the series' 3D kit: shapes, tones and finishes live in ../sff-kit/kit.py (docs/statistics-for-finance/toolkit.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sff-kit'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 0, 10], -20, 62, 1100, 24), "studio": {"paper": "#F3EFE6", "key": 2.6, "key_yaw": -45, "key_pitch": 46, "room": .6, "softbox": 1.4}}


def build(M):
    kit.make_swoosh('sff-swoosh')
