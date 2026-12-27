# Pencil: the channel's 3D design system

VisuPlain's videos are 3D worlds drawn in Pencil drawing v2 (`library/looks/penil-drawing.json` v2): cream paper,
graphite outlines drawn twice, pencil-stroke fills in three tones, one main colour per lane. The plan is
`docs/channel-design-system-plan.md` (PS-01 to PS-17).

**3D look `pencil`** (the renderer: paper, fills, outline, smudges) → **system `pencil`** (tokens, forms, prints, type,
marks, states) → **theme** (the lane: `every-x` orange, `ai` sage, `systems` cobalt) → **the board's parts**.

A board uses it by naming both in its look in `project.json`:

```json
"look": { "library": "pencil", "dim": "3d", "system": { "id": "pencil", "theme": "every-x" } }
```

## How it is put together

- **v2's own canvas code is reused, never copied.** The look's `look.json` names v2's helpers under `kit2d`; the loader
  (`tools/motion/looks3d.ts`) runs v2's style once and hands them over as `KIT2D` (`KIT2D.pfill`, `KIT2D.pline`,
  `KIT2D.flow`, `KIT2D.focus`, `KIT2D.background`…). Paper, ground line, smudges, arrows and loops are drawn by that
  code on screen layers, so a change to v2 reaches the 3D look.
- **Fills** are a shader copy of v2's `pfill` on each face (Gate A's B): strokes stay on the faces under any camera,
  and a finer level of strokes fades in on a push-in, so they keep their pencil size.
- **The outline** is a pass over an id buffer, wobbled by noise anchored in the world, drawn twice (the second offset
  down-right), antialiased. A crease between two faces of one thing fades in as both turn to the camera.
- **Prints** (`DS.print`, `DS.printFront`, `DS.decal`) are canvases drawn by v2's code and the system's type, laid on a
  face. They are repainted only when `DS.reprint` asks.
- **Marks** (`DS.arrow`, `DS.loop`…) are v2's lines drawn at their place in the world on the paper layer (`under`) or
  above the picture (`over`), so their width and wobble stay v2's at any zoom.
- **Units:** 1 unit = 1 frame px at the home shot (orbit `[0, 170, 0, 0, 0, 3000, 20, 900]`, pitch 0 as in v2). The
  ground is y = 0, from x −650 to 650.

## Rules

- A part never writes a colour hex. It asks for a role: `'hero'`, `'rest'`, `'cream'`, `'chip'`, `'ink'`,
  `'muted'`, `'line'`, `'paper'`. The theme changes `hero` (and its lit and shade tones) for the whole video.
- One bright colour per frame: the lane's `hero`. Everything else is putty, cream and graphite. A thing becomes the
  hero by `fill: 'hero'` or by a wash (`DS.wash(thing, 1)`).
- Things stand on the ground line, each with its contact smudge. Lifted things get a fainter smudge (`T.lift`).
- Type is baked outlines in the system's faces, never a web font: `label`/`code` JetBrains Mono 500, `strong`
  JetBrains Mono 700, `numeral` Roboto Condensed 700 (titles, big figures). Sizes are v2's (`T.type.size`).
- A label that belongs to a thing is a tag in the world (`DS.tag`, it always faces the camera); chips in the frame's
  corners belong to the screen (the board's overlay).
- The line boils only while a thing acts (`DS.boil(thing, t, acting)`); a still frame is still.

## Tokens (`tokens.json`; a theme changes some of them)

| Group | What |
|---|---|
| `color` | `paper`, `graphite`, `putty`, `orange`, `sage`, `cobalt`, `rust` by step |
| `role` | `paper`, `paperCalm`, `cream`, `line`, `hero`, `heroLit`, `heroShade`, `rest`, `restShade`, `chip`, `chipText`, `ink`, `muted`, `wrong`, `far` |
| `line` | outline weight 2.4, wobble 1.3, second line 0.4 offset [0.7, 0.9], crease fade, boil 8 a second, mark and ground widths |
| `light` | the direction the tones are chosen from (no real lights) |
| `form` | corner radii, bevels, and the standard sizes: `cell`, `column`, `card`, `gap`, `unit` |
| `lift` | `rest`, `lifted`, `float`: height and smudge strength; `reach` |
| `space` | the ground, the safe margin, the corner chips' places |
| `type` | the font, tracking, v2's sizes in px (`chip` 26, `tag` 24, `caption` 20, `title` 120, `code` 13) |
| `motion` | appear, vanish, act, focus, hold, hop, squash, travel, fade, settle |
| `camera` | the named shots (`home`, `close`, `three-quarter`, `iso`, `plan`, `low`, `dive`) and orbit limits. Use `home`/`close` (flat, front-on) and `iso`; `three-quarter`, `low` and `dive` only where the content needs a 3D move (FPV, a fly-over): the series stays flat or isometric |

## The system's code (`src/`, in order; Studio's core and type are shared from `../../studio/src`)

- **Core (Studio's):** `DS.color`, `DS.role`, `DS.text` / `DS.textWidth` (cap-height px), `DS.print`, `DS.reprint`.
- **`10-lane.js`:** hands the theme's hero colour and the line tokens to the look; `DS.shot(name)` (a camera's orbit),
  `DS.radius`, `DS.seedOf`.
- **`20-forms.js`:** `DS.block(w, h, d, o)`, `DS.slab(w, d, h)`, `DS.plate(w, h, d)`, `DS.cyl(r, h)`, `DS.pill(r, len)`,
  `DS.tube(points, o)`, `DS.many(unit, n, place, o)` (instances; `g.userData.set(i, u)` moves one), `DS.ground(o)`,
  `DS.smudge(thing, o)`. Each form stands on y = 0; `o.fill` a role, `o.wash` / `o.k` its wash, `o.seed`.
- **`25-model.js`:** `DS.model(url, o)`: a GLB from Blender (`scripts/model-trip/blender_model.py`, served as
  `/scenes/models/…`) given the pencil finish. Each mesh's material name is its fill role (`rest`, `cream`, `ink`,
  `hero`…; `o.fills` maps other names), its faces sorted to the nearest axis so the strokes and the outline pass treat
  it as they treat a block. `g.userData.part(name)` is a named part once it has landed (name in Blender what a part
  moves). First used by the sorting video's stopwatch (`blender/models/pencil-stopwatch`).
- **`30-prints.js`:** `DS.print(w, d, draw, o)` (lying flat), `DS.printFront(w, h, draw, o)` (upright),
  `DS.decal(form, draw, o)` (on a block's front face), `DS.reprint(print)`.
- **`40-type.js`:** drawing on a print's canvas: `DS.textEm` / `DS.textEmWidth` (v2's font sizes), `DS.chipDraw`,
  `DS.chipSize`, `DS.captionDraw`, `DS.titleDraw` (pencils in with `o.p`), `DS.codeDraw` (one line washed in the hero
  colour); in the world: `DS.tag(text, o)` (faces the camera, `o.to` adds its leader).
- **`50-marks.js`:** `DS.arrow(a, b, o)`, `DS.dash`, `DS.wire(points, o)`, `DS.bracket(a, b, o)`, `DS.loop(thing, o)`,
  `DS.leader(a, b, o)`, `DS.puff(at, o)`, `DS.squiggle(at, o)`; `DS.mark(layer, draw, state)` for a mark of one's own,
  `DS.set(mark, {p})` to draw it on.
- **`60-states.js`:** `DS.wash(thing, k)`, `DS.boil(thing, t, acting)`, `DS.hop(k)`, `DS.squash(k)`.


## The catalogue

`catalogue/` holds pages drawn on no board, in each theme:

```
node --import tsx scripts/system-catalogue.ts pencil [theme…] [--page pc-scene]
```

→ `renders/system/pencil/<theme>/<page>-<shot>.jpg`. `pc-scene` rebuilds phase 0's test scene from the system, to
compare with v2's own drawing (`renders/pencil3d/v2-target.png`); `pc-forms`, `pc-type`, `pc-marks` show the rest.
