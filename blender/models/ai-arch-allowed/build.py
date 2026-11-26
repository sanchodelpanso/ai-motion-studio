"""The gate arch ALLOWED? (2026-11-26, the creator's picture 10-who-are-you): a thick terracotta clay arch, its question
raised on its round top. The path runs through it. Origin at its foot, front = Blender -y."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ai-clay'))
import kit  # noqa: E402

PREVIEW = kit.studio_preview(([0, 70, 0], -34, 40, 640, 26))


def build(M):
    kit.arch('ai-arch-allowed', 'ALLOWED?', seed=11)
