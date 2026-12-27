# Our own flat people (2026-12-19)

How `../studentA.svg`, `../studentB.svg` and `../plant.svg` were made, on this Mac, no downloads:

1. **Draw:** Qwen-Image 2.1 Turbo through mflux, 768 × 1024, 8 steps, 4 seeds; pick one.
   Prompt shape: "flat vector illustration of a young <man|woman> student standing, full body, front view, arms
   relaxed at sides, <colour> sweater, <colour> trousers, <shoes>, <hair>, small simple face with dot eyes, soft
   subtle gradients on clothes, smooth clean shapes, no outlines, pastel modern tech illustration style, plain white
   background, no text, no shadow". Picked: A = seed 5, B = seed 11.
2. **Cut out and clear the face:** `python -I prep.py <picture> <out.png> '{"box":[x0,y0,x1,y1],"skin":[247,170,140]}'`
   (Python from ~/.local/vtracer/.venv). A flood fill from the edges takes the white ground off and keeps white shoes;
   inside the face box every small non-skin blob (eyes, brows, mouth) becomes skin. `'{}'` for things without a face.
3. **Trace:** vtracer, colour, cutout, spline, filter_speckle 5, color_precision 6, layer_difference 20–22.
4. **Soften:** `python -I soften.py <traced.svg> <out.svg> <id-prefix>` gives each colour a soft top-to-bottom gradient
   and a viewBox.
5. **Face in code:** eyes, brows, nose and mouth are drawn by app.js (`PEOPLE` holds their spots in the SVG's own
   pixels, measured on a gridded crop of the picture), so the eyes blink.

A new pose of the same person: the Qwen edit model (mflux-generate-qwen-2.1-edit) on the picked picture, then the
same steps. Not tried yet.
