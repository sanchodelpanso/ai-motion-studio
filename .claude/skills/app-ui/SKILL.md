---
name: app-ui
description: This app's own UI rules (AI Motion Studio). Load before adding or changing any page, panel, toolbar or control, and above all on pages with a viewport (a player, canvas, 3D or camera view, graph, timeline) — the viewport gets the space, toolbars stay minimal.
---

# AI Motion Studio: UI rules

These are the creator's standing rules for this app's interface. They come before the general `better-*` skills
where the two disagree.

## Viewports get the space

Wherever a page has a viewport (the 2D animatic's player, the Camera view, a 3D or graph view, a canvas, a stills
viewer, a timeline), the viewport is what the page is for. Make it as big as possible:

- **Fill the room.** A viewport takes all the width and height its container leaves (`flex: 1; min-height: 0`, a
  `container-type: size` fit like `.frame-fit`). A pane with no fixed aspect (the Camera view's path pane, a 3D orbit
  view) takes any shape and fills it. Don't letterbox it to 16:9.
- **Split, don't stack.** Two views of the same moment sit side by side (the Camera view: the path on the left, what
  the camera sees on the right), not one above the other.
- **No forms under a viewport.** Comments, pickers and settings don't sit open under or beside a viewport. They
  appear when asked for: a key (C to comment), an icon toggle, a popover, a one-line bar that shows only while it is in
  use and goes away on Esc.
- **Toolbars stay small.** Use icon buttons with a tooltip (`data-tooltip` / `title`) in the existing head row, next to
  related icons (the Camera view's icon sits by the Timeline icon), before adding another row. One row of controls
  under a viewport at most. No standing hint text: put it in tooltips.
- **No extra scroll bars.** A timeline or strip zooms and pans in place, as the cut's timeline does
  (src/editor/EditorTimeline.tsx): ⌘/Ctrl + scroll or pinch zooms round the pointer, a plain scroll moves along it,
  click or drag seeks, and a Fit button appears only when zoomed in. Draw a ruler with `rulerStep` from
  src/editor/timeline-math.ts.
- **Direct manipulation in viewports.** In a 3D or world view, drag pans parallel to the view, ⌘/Ctrl + drag orbits
  (turns), scroll zooms, double-click resets. Don't add buttons for these.

## Checking

Look at the page at a realistic size (about 1600 × 950) before calling it done: the viewport should take most of the
screen, and no control should open below it unless it was asked for.
