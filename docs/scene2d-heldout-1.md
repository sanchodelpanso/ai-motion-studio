# Scene 2D held-out test 1: "Finding Row 4271"

Picked at random (seed 20261009) from the 20 drawn applications of the test-split looks (Cobalt Cel, Penil Drawing,
Marker Wireframe): Penil Drawing v1, `finding-row-4271`. Written in scene 2D from its plan only (brief, beats, type);
Claude's code was opened only to render it beside ours. Open it at `/scene2d.html?scene=finding-row-4271`.

## What it took

| | Scene 2D | Claude's canvas code |
|---|---|---|
| Scene | 4.1k characters of JSON: 15 nodes, 10 links, 40 commands | 6.1k characters of code |
| Custom code in the scene | none | all of it |
| New library objects | 3: `keypage` (a B-tree page), `chip`, `record` | — |
| New skins | 6 (3 objects × 2 looks), 7.5k characters, reusable | — |
| Determinism | 50/50 frames identical, both looks | — |

33 of the 40 commands are boilerplate a richer command set would collapse: 25 `appear`s to stagger the tree in, 8 `set dim`s
to fade what the search did not touch.

## Gaps found

| # | Gap | Workaround here | Status |
|---|---|---|---|
| 1 | No list parameter (a page's keys) | — | **added** `list` to `ParamDef` |
| 2 | No indexed parts ("the matching key") | a `hit` index parameter | open |
| 3 | No staggered appear ("draws itself in, root first") | 25 hand-timed `appear`s | **added** `appear` with `stagger`, by depth, links just before what they lead to |
| 4 | No "dim everything except" | 8 `set dim`s | **added** `dim` with `except`, links included |
| 5 | `measure` cannot measure text (a chip's width) | — | **added** `textWidth(font, text)` to the skin scope |
| 6 | No fade to an opacity; links have no dim | none: **links stay strong while their pages dim** | **added** `fade` (any node, links too) |
| 7 | No tree layout: a row centres branches regardless of the leaves under them | none: branches sit off their children | **added** `layout: tree` on any node |
| 8 | No path trace ("an orange line hops root → branch → leaf") | link highlights plus packets | **added** `trace` through anchors, with a `trace` skin per look |

## Side by side (5.6 s)

Claude's version is clearly better, and why is specific:

- **Scale and legibility.** Its pages are about twice the size, numerals large and readable, the tree filling the upper
  frame. Ours are small (the skins' cell size and type are mine and too small for 1600 × 900) with empty bands around.
- **The search reads as one gesture.** A single curved orange line hops between pages. Ours lights links and sends
  packets: correct, but busier.
- **The fade.** Everything off the path goes to faint graphite, links included. Ours dims the pages but not the links (6),
  which in the Riso look leaves heavy pipes over faint pages.
- **Small touches** that come from drawing freely: a checkbox on the query chip that ticks when found, a soft shadow under
  the revealed row.

What held up: the beats, timing and content are all there in both looks with no custom code; the leaf opening to reveal
its row works as a child of the leaf (it follows the leaf's layout position); the hit key is marked in both looks;
"3 HOPS" lands at 5 s.

## What this says about the format

- The structure carried the scene: nothing needed custom code, and the scene stayed small.
- The quality gap is mostly **two fixable things** — skins drawn at the wrong scale (authoring, not schema) and missing
  layout and motion primitives (gaps 3, 4, 6, 7, 8) — plus the free touches a model adds when it draws everything itself.
- Gaps 6 and 7 are visible defects; 3 and 4 are verbosity a model would have to reproduce; 8 is expressiveness.

## Round 2: gaps 3, 4, 6, 7, 8 closed, skins scaled

The same scene again: **11 commands** (from 40), 3.1k characters, still no custom code; 50/50 frames identical in both
looks; no warnings, including the new check for type under 14 px on screen. The tree is now the node hierarchy (`layout:
tree`): one staggered `appear` draws it root-down, one `dim … except: [l5]` fades every page and link off the path, two
`trace`s hop root → branch → leaf. Side by side with Claude's it now matches in structure and story: scale, layout,
the hop line, the fade with links, the hit key, the revealed row, "3 HOPS". What Claude's still has: a heavier, hand-drawn
hand (the Penil look itself, which these skins don't draw), single-key leaves spread wider, and small free touches (the
query chip's tick).

Two runtime rules came out of it: a staggered `appear` leaves alone a node the timeline brings on by name (and what hangs
from it), and an unknown verb is reported rather than ignored (an edit had silently dropped seven verbs; caught by the
state check, now impossible to miss).

## Next (from round 1)

1. Close gaps 3, 4, 6, 7, 8: `appear` with `stagger` over a group, a `dim` with `except`, a `fade` to an opacity (links
   too), a `tree` layout, a `trace` along anchors. Re-run this scene and compare again.
2. Fix the skins' scale against the frame, and give skins a scale check (a page's numerals under N px at 1600 × 900 is a
   warning).
3. Then the lift tests (a character scene, a dense diagram, a camera move), and a local model writing this scene.
