"""A block of thick card lying on the page, pointed at one end: the +50% (stone, pointing up the picture, 170 by 220) of
the episode 2 teaser. One object, sff-block; the bake also makes the crimson −50% (170 by 330, pointing down).
Statistics for Finance, the series' 3D kit: shapes, tones and finishes live in ../sff-kit/kit.py (docs/statistics-for-finance/toolkit.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sff-kit'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 0, 15], -20, 52, 620, 24), "studio": {"paper": "#F3EFE6", "key": 2.6, "key_yaw": -45, "key_pitch": 46, "room": .6, "softbox": 1.4}}


def build(M):
    kit.make_block('sff-block')
