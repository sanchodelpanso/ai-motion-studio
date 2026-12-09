---
name: paper-desk-stage
description: How the 3D look paper-desk (library/looks3d/paper-desk) draws a board — most of it is canvas pictures lying on flat planes, only some things are real meshes. Load before changing a paper-desk board's look or parts (statistics series, Buffett, the compression video how-zip-works), and whenever a comment says a bend, twist, curl, roll, fold or shadow looks wrong.
---

# The paper-desk stage: pictures on planes, and real things

## What is flat and what is real

A part's `draw(c, …)` runs on a **stage** (`pdStage` in `library/looks3d/paper-desk/look.js`). Every canvas call goes
into a **layer**: a canvas drawn at the part's page size and laid on **one flat plane** a hair above the mat
(`pdLayer` → `pdFlat`, a textured mesh). Everything a board's kit paints that way is a picture, whatever it pretends
to be:

- paper pieces (`zpPaper`, `zmStrip`, `zmSlip`, `zmCard`, tiles): flat fills with **canvas shadows**
  (`shadowBlur`/`shadowOffset`), a fake lift;
- tape rolls, spools, a tape turning on edge, curled ribbons, ellipses for cylinder ends (`zmRoll`, `zmSpool`,
  `zmTwist`, `zmRibbon` on how-zip-works): **gradients pretending to be curvature**.

These read well while a thing lies flat. They break when the thing is meant to bend in depth: a twist, a curl onto a
roll, a strip standing up. The gradient cannot turn with the light, the outline cannot foreshorten, and the result is
the "weird bends", pinches, colour steps and blobs the creator comments on. **Do not tune such a painting.** Build the
thing.

Real 3D things on the stage are meshes from a pool (`pdPool(kind, make)`, made once, reused each frame): the coin
(`coin3`, a Blender GLB), lenses, bars, the rule, the tweezers (`zmTweez`, extruded steel), the note arrow
(`zmArrowStrip`, a flat strip mesh). They are lit by the stage's sun, cast real shadows (the shadow map) and are seen
in perspective.

## Building a real thing on a stage

- Where: `pdAt(c, x, y)` → `{x, z, s, rot, a}`: a page point's place on the mat, the drawing's scale and turn there
  (`c`'s current transform). The mat's height is `PD.cur.top`; height is in page units × `s`. Only draw when
  `pdMine(c)` (the canvas belongs to the stage that is drawing now).
- Materials: `pdMat(hex, 'card'|'metal'|'ceramic'|'satin')` shared, `pdOwn(m)` a copy to change; wrap new ones in
  `pdLit(...)` so they take the stage's light (gobo, sun). Fade with `pdAlpha(group, a)` (it also turns shadows off
  under ~0.4).
- Simple strips and slabs can be a `BufferGeometry` written each frame (the flat arrow: a strip along a curve with a
  triangle head, `drawRange` to grow it). Anything that bends in depth (rolls, twists, curls, folds, wound tape) is a
  Blender model: skill `blender-3d`.
- Lay-out order: a canvas layer drawn after a mesh is on top of it only if drawn into a later layer (`pdAbove(c)`).
- A model that depends on the drawing's scale must be built in page units for that call's sizes; note the call's
  numbers in the build script.

## Editing a paper-desk board

- The board folder is the source: look code in `storyboards/motion/<board>/look/patch.json` (edit with the board's
  `look-edit.mjs`, each old string found once), parts in `storyboards/motion/<board>/parts/<id>/<id>.js`.
- Look first: list the kit functions a part calls (`grep -n "zm[A-Z]\w*(" parts/<id>/<id>.js`), then read those
  functions from the patch (`readGraph(...).lookPatch.code`), not the stale `scripts/<dir>/look.tail.js`.
- Frames: `node --import tsx scripts/sff3d.mjs frames <board> <take> <t…>`; crop at full size before judging.
- The flat arrow helper `zmArrowStrip(c, x1, x2, y, y2, rise, {k, W, a, lift, col})` (source x1 on the right, head over
  x2; lift defaults to W × .6) is the arrow style of this board since 2026-12-09; reuse it rather than drawing arrows
  again.
  Every arc on how-zip-works uses it (`zmRibbon` now calls it). A short hop under a card or near the frame's top:
  pass a small rise and y2 a little above y (m13, m14).
- Real roll pieces on how-zip-works: `zmSpool3(c, x, y, r, h)` (Blender model `zip-spool`, face up) and
  `zmTapeOn(c, x0, y0, h, cx, cy, R)` (a mesh strip that turns up on edge and winds onto it). The painted `zmRoll`,
  `zmSpool` and `zmTwist` remain for the other rolls.
- `pdAlpha(g, a)` turns cast shadows back on (`casts` defaults to true): for a mesh that should not cast, call
  `pdAlpha(g, a, false)`. A tall upright mesh under the low key throws a long hard shadow over what is below it; paint a
  soft radial shadow on the canvas instead.
- Parts are long one-line statements: a `//` comment added mid-line swallows the closing `}` after it. Parse the part
  (`node -e "new Function(require('fs').readFileSync(p,'utf8'))"`) after each edit: a part that fails to parse is
  drawn with its last good code, so the frame silently shows the old drawing (the frames command warns).
