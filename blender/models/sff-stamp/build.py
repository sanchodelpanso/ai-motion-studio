"""The fact sheet's rubber stamp: a crimson lacquered mount on its rubber die, a turned handle with a round knob (170 x 72, 119 tall). One object, sff-stamp, standing on its die.
Statistics for Finance, the series' 3D kit: shapes, tones and finishes live in ../sff-kit/kit.py (docs/statistics-for-finance/toolkit.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sff-kit'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 55, 0], -32, 24, 640, 24), "studio": {"paper": "#F3EFE6", "key": 2.6, "key_yaw": -45, "key_pitch": 46, "room": .6, "softbox": 1.4}}


def build(M):
    kit.make_stamp('sff-stamp')
