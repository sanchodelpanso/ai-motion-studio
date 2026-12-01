"""The desk's brass rule, 1100 by 300: brushed brass, its scale cut along the far edge (a tick every tenth of a percent at
94 units a percent, 0 at 60 left of its middle). One object, sff-rule. The numbers are set by the 2D look.
Statistics for Finance, the series' 3D kit: shapes, tones and finishes live in ../sff-kit/kit.py (docs/statistics-for-finance/toolkit.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sff-kit'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 0, 6], -24, 50, 1700, 24), "studio": {"paper": "#F3EFE6", "key": 2.6, "key_yaw": -45, "key_pitch": 46, "room": .6, "softbox": 1.4}}


def build(M):
    kit.make_rule('sff-rule')
