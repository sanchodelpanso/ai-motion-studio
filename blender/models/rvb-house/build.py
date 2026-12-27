# Built in the open Blender by model.py (the data API, through the MCP add-on); this lets blender_model.py rebuild it
# headless too: build(M) runs model.py's build() in an empty file.
import os, runpy
PREVIEW = {"orbit": ([0, 0, 60], 30, 18, 380, 30)}
def build(M):
    runpy.run_path(os.path.join(os.path.dirname(__file__), "model.py"))
