# Studio: the channel's 3D design system

What every video in the cream-studio style shares, the way a UI design system is shared across screens. It sits between a 3D look and a board's own parts:

**3D look** (renderer, paper, light) → **system** (tokens, components, states, type) → **theme** (one per video) → **the board's parts** (the story).

A board uses it by naming it in its look in `project.json`:

```json
"look": { "library": "teardown", "version": "v1", "dim": "3d", "system": { "id": "studio", "theme": "v3" } }
```

The system's code joins the look's code in `tools/motion/systems3d.ts`, hooked into `store.ts` `lookCodeOf`, under the single name `DS`. It never touches a look's own `mat`, `rbox` or `txt`, so parts can move to it one at a time.

## Rules

- A part never writes its own colour hex or material numbers. It asks for a **role** (`'board'`, `'contact'`, `'on'`) or a token, so a theme change reaches every part at once.
- Anything repeated (a board, a chip, a tag, a readout, a row of bits) is the system's component, never a part's own copy.
- A state goes on the thing it is about. Glow the bits, alert the wrong cell, never the whole board.
- Type is baked outlines (`DS.text`). Type in one role is one size: make the box fit the longest word (`DS.textWidth`), never squeeze the word.

## Tokens (`tokens.json`, a theme changes some of them)

| Group | What | Example |
|---|---|---|
| `color` | base colours by family and step | `graphite.900`, `coral.500`, `gold.400` |
| `role` | what a colour means, and the material it is made in | `board`, `boardMemory`, `chip`, `contact`, `on`, `bit1`, `bit0`, `memory`, `network`, `wrong`, `right`, `tag`, `ink`, `pale` |
| `material` | PBR presets | `satin`, `satinDark` (clearcoat), `ceramic`, `epoxy`, `pcb`, `gold`, `solder`, `alu`, `chrome`, `glass`, `glow` |
| `form` | bevel steps, corner ratio, board thickness, pin pitch | `bevel.round` 1.8 mm |
| `lift` | hover heights and their contact-shadow strength | `rest`, `hover`, `float`, `explode` |
| `type` | the font, tracking, sizes (mm), tag px | `font: "archivo"` |
| `motion` | fade, camera travel, settle, tape, label swing, blink | `travel` 1.2 s |
| `camera` | lenses and standard angles | `lens.hero` 24 |
| `light` | the studio's key and room (mirrors `look/blender.json`) | `keyYaw` -55 |

## Components (`src/`)

- **Core:**
  - `DS.color(x)` (a role, a colour path or a hex → hex)
  - `DS.role(name)`
  - `DS.shared(key, make)`
  - `DS.rng(seed)`
  - `DS.seed(text)`
  - `DS.bevel(step)`
  - `DS.lift(level)`
  - `DS.ease.out | inOut | smooth | travel`
  - `DS.window(t, start, len)`
  - `DS.named(o, name)`
- **Materials:**
  - `DS.mat(roleOrTokenOrColour, {material, opacity, glow, side})`
  - `DS.gold()`, `DS.solder()`, `DS.glass(opacity)`
- **Shapes** (stand on y = 0, centred):
  - `DS.rbox(w, h, d, look, {r, bevel, side})`
  - `DS.box(w, h, d, look, {bevel})`
  - `DS.slab(outline, t, top, side, holes)`
  - `DS.pocketBox(w, h, d, look, {pockets, depth, inset, side, floor})`
  - `DS.cyl(r, h, look)`
  - `DS.merged(list)`, `DS.boxes(items, look)`, `DS.many(geo, look, items)`
  - `DS.line(a, b, w, look)`
  - `DS.rshape(w, d, r)`
- **Prints and type:**
  - `DS.print(w, d, draw, {ppu, lit, state})` and `DS.printFront(...)`
  - `DS.reprint(mesh, state)`
  - `DS.rr(c, x, y, w, h, r)`
  - `DS.text(c, text, x, y, px, {face, font, align, base, track, col, caps})`
  - `DS.textWidth(text, px, o)`
  - Faces are `label`, `strong`, `numeral` (tabular figures) and `code`.
- **Hardware:**
  - `DS.pcb(w, h, d, {role, r, notches, holes, tile})`
  - `DS.pcbTop(role, tile)`, `DS.pcbSide(rep, role)`
  - `DS.fingers(len, n, d, t)`
  - `DS.chip(w, d, h, {pins: 'quad' | 'two' | 'none', n, pitch, label, sub})`
  - `DS.smd('cap' | 'res' | 'ind', u)`
  - `DS.parts(w, d, unit, seed, free, count)`
  - `DS.traces(c, W, D, seed, col)`
- **Information:**
  - `DS.tag({text, sub, logo, to, mount: 'screen' | 'world', px, size, yaw})` with `DS.tagSet(tag, {on, grey, t})` each frame
  - `DS.tagDraw(c, ...)`, `DS.swing(...)`
  - `DS.readout(w, d, {v, h, look})` with `DS.readoutSet(r, {v, prev, k, light})`
  - `DS.well(c, ...)`, `DS.zone(c, ...)`, `DS.tape(c, W, H, s)`
  - `DS.cells(bits, {size, gap, h})` with `DS.cellsSet(row, bits)`
  - `DS.outline(w, d, r, width)`
- **States:**
  - `DS.state(o, {pale, show, glow, ghost, alert, t})` combines them
  - Shortcuts: `DS.pale`, `DS.show`, `DS.glow`, `DS.ghost`, `DS.alert`
  - `DS.own(o)`

## Catalogue (the system's Storybook)

```
node --import tsx scripts/system-catalogue.ts [theme…] [--page ds-type]
```

This draws each page in `catalogue/` on each theme's own video, in that video's look and light, without writing anything into the boards. Output goes to `renders/system/studio/<theme>/<page>.jpg`. Re-run it after any token or component change, and compare.

## Fonts

`fonts/fonts.json` lists them and `fonts/bake.py <font dir>` bakes them into `glyphs/<font>.json`. The bake uses fontTools and brotli, which are not installed on this machine; put them in a throwaway venv. A board carries only its theme's `type.font`; the type sheet carries all of them.

## Status (2026-11-15)

- **Phase 1 is done:** the system, the two themes and the catalogue. No board names the system yet, so nothing in either video has changed.
- **Phase 2:** switch parts to tokens and components, one part at a time, checking frames.
- **Phase 3:** one component of each kind across both videos.
- **Phase 4:** one studio renderer, with `look/blender.json` generated from the theme's `light`.
