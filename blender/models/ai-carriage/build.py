"""The carriage on the CI/CD line (2026-11-26, the creator's final map picture). Built by blender/models/ai-clay/shapes.py."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402
import shapes  # noqa: E402

PREVIEW = kit.studio_preview(([0, 15, 0], -30, 38, 260, 26))


def build(M):
    shapes.SHAPES['ai-carriage'][0]()
    kit.select_all_meshes()
