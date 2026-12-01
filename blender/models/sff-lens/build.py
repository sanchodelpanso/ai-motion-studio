"""A thick glass lens lying on the page, radius 200: a bevelled rim and a shallow dome. One object, sff-lens. In the 2D look
what lies under it is drawn enlarged by the look itself; the bake gives the glass and the pale shadow it throws.
Statistics for Finance, the series' 3D kit: shapes, tones and finishes live in ../sff-kit/kit.py (docs/statistics-for-finance/toolkit.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sff-kit'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 0, 10], -20, 48, 760, 24), "studio": {"paper": "#F3EFE6", "key": 2.6, "key_yaw": -45, "key_pitch": 46, "room": .6, "softbox": 1.4}}


def build(M):
    kit.make_lens('sff-lens')
