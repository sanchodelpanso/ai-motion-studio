---
name: canvas-video-code
description: How a 2D canvas video's code is organised across its scenes: one drawing per thing in shared code, states as options, scenes that open on the scene before through its shared code, the standard objects (window buttons, app title, pin, right/wrong colours), what text belongs on screen. Use when writing, changing or reviewing a 2D look's scene code or shared code.
---
# How a 2D canvas video's code is organised

Learned on *Every AI Model, Explained V2* (64 scenes), where pasted copies had drifted apart: the same window, chip
or card drawn at other sizes, with and without a shadow, and one fix had to be made in many places. Merging them
cut 1,755 functions to under 1,400 and made every fix one edit. Write new videos this way from the first scene.

## 1. One drawing per thing
- Anything that appears in more than one scene (an app window, a phone, a server rack, a token block, a card type,
  the engine, a logo tile, the map) is drawn by **one function in shared code** (Look2D.shared, edited with
  `edit_shared`) or, when the whole video uses it, in the **style**. Scenes call it; they never paste its body or
  draw a look-alike of their own.
- Name it for the thing (`deskKeyboard`, `flightField`, `isoCube`, `googleWord`), not for the scene it was first
  drawn in (`g27Chart`, `cube44`). Name the shared code for what it draws (`desk-3d`, `google-word`, `bet-kit`).
- Decide where code goes as you write it: what draws the same thing in two scenes is shared; what one scene does
  with it (positions, camera, beats, timing, the cut into it) stays in the scene.

## 2. States, not variants
- When a scene needs the thing drawn otherwise (other text, size, colour, pins shown or not, held still,
  2D or 2.5D), give the one function an **option with a default** that keeps every other scene exactly as it was:
  `o.texts`, `o.pins`, `o.col`, `o.still`, `o.untilt`, `o.noMascot`, `o.label`.
- The thing's own numbers (its proportions, radii, fonts, shadow) live inside its function, so every scene draws it
  at the same size and finish. A scene changes where and how big (x, y, sc), never how it is built.

## 3. A scene that opens on the scene before
- Never paste the previous scene's code into the next. The previous scene's drawing is **shared code exposing
  `sceneNN(c, s, d, ...options)`**, wrapped so its names stay its own:
  ```js
  // scene 20's whole drawing; still: true at the cut, where scene 21 holds its last frame
  const scene20 = (() => {
    let STILL = false;
    function draw(c, s, d) { /* … scene 20 … */ }
    return (c, s, d, still = false) => { STILL = still; draw(c, s, d); };
  })();
  ```
  Scene 20 is then `function draw(c, s, d) { scene20(c, s, d); }`, and scene 21 calls `scene20(c, END, END, true)`
  at its cut. A later change to scene 20 reaches scene 21's opening by itself.
- What the next scene needs differently at its cut (held still, untilted, without the mascot it draws itself) is an
  option of that shared code, defaulting to the scene as it plays.
- Shared code holds no copy of other shared code. When one needs another's function, the scene carries both, and
  the reference is made lazy so each runs on its own: `const SC13_DRAW = (c, s, d) => scene13(c, s, d);`.

## 4. Helpers stand on their own
- A helper takes the canvas and what it needs: `deskBox3d(c, pr, …)`, not a function nested in `draw` reading
  `draw`'s locals. Its constants go with it. (While moving old code, a one-line hoisted stand-in keeps call sites:
  `function rbox3d(...a) { return deskBox3d(c, ...a); }`.)
- One definition per name in a scene. A later `function draw` silently replaces an earlier one: delete old versions
  (`oldDraw`, `drawFlatOld`, "the opening above is the old drawing") instead of leaving dead code behind them.

## 5. The standard objects (in the style)
Use these; never draw their look by hand.
- `winDots(c, x, y, r, gap)`: a desktop window's three buttons, red, yellow and green (a phone has none).
- `appTitle(c, x, y, name, { size, align })`: the product's own mark, then its name (ChatGPT's knot, Claude's
  spark, Gemini's sparkle; the company's logo never stands in for the product's).
- `pinIcon(c, x, y, s, col)`: a location, on a map or beside a city.
- `chip(c, text, x, y, { kind: 'right' | 'wrong' })` and `P.right`, `P.wrong` with their tints: good and bad.
- An app window on a desktop, every time: the three coloured buttons, then the product's mark and name on the same
  row. A phone is the style's phone, with no window buttons: its app's mark and name centred under the notch. No
  company logo and no mascot in an app's header. The engine is `engineCard`, one model in every view.

## 6. Motion and space
- Keep one model through a transition: move the camera (an untilt, a pull, a dive) instead of swapping a 3D
  drawing for a flat one or for another model.
- Things in a 3D view follow its projection: a card standing on the floor has its edges parallel to the grid.
- One shadow for everything lifted off the page: soft and blurred (blur about 18–30, offset about 6–8), as the
  token boxes cast it; no hard offset shadows.

## 7. Text on screen
- It is an entertainment video, not a news report: **no citations** ("Source: …") or other small print nobody can
  read at the video's pace.
- Show only what can be read in the time it is on screen; a question a viewer must follow is read in 1–2 seconds.
- Colour carries meaning: green for right, the red hint for wrong; logos in their own colours; the rest ink on paper.

## 8. Check every change
- A refactor (moving code into shared code, a stand-in, a rename) must draw **pixel-identical frames**: render the
  scenes it touches before and after at several moments and compare. A merge that is meant to change the look
  changes only that thing.
- After a whole-code save, keep the scene's flag that it opens on the scene before (the `cut` it had).
- Run the objects scan (`npm run objects:scan`, the Objects page): every family of copies is a candidate for one
  shared object, and the trace shows where variants differ in size, shadow, radius or font.
