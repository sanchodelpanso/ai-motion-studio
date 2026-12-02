"""The fair coin: pewter-toned nickel, a broad raised rim, a ring of beads, a heavy slab-serif H on heads and T on tails, a reeded edge, a baked patina map (no real currency), radius 60. One object, sff-coin, lying heads up; turn it about x to flip it.
Statistics for Finance, the series' 3D kit: shapes, tones and finishes live in ../sff-kit/kit.py (docs/statistics-for-finance/toolkit.md)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sff-kit'))
import kit  # noqa: E402

PREVIEW = {"orbit": ([0, 4, 0], -20, 52, 520, 24), "studio": {"paper": "#F3EFE6", "key": 2.6, "key_yaw": -45, "key_pitch": 46, "room": .6, "softbox": 1.4}}


def build(M):
    kit.make_coin('sff-coin')
