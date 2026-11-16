# "Why AI Is Eating All the World's RAM": build plan

2026-11-16. This is the build brief for whoever implements the video by hand (Opus 5.5, from 08:30 today) and for the
creator to mark up. It turns the storyboard and the creator's three style sheets into a look, one table world, a
component list, camera views and a sheet per scene: each sentence and what happens on screen while it is said.
Nothing in `storyboards/motion/` exists yet. The decisions in section 12 have defaults, so the build can start with them
and change course if the creator answers.

## 0. Start here

Read in this order:

1. This file.
2. The board: `storyboards/why-ai-is-eating-all-the-worlds-ram.json` (28 scenes, 10 chapters, 1,324 words). It is
   planned by hand in `scripts/ram-board.mjs`, which also holds every source URL. Edit the scene list there and run it
   to re-import (`--dry` prints timings). The server refuses a changed `brief`, so new facts go in `production`.
3. The style references, kept on the board as assets:
   - Sheets: `scenes/assets/why-ai-is-eating-all-the-worlds-ram/style-reference-a-paper-studio-mwii3bhv.png`,
     `style-reference-b-ovens-trays-the-kit-mwii3bi4.png` and `style-reference-c-blueprint-mode-mwii3bib.png`.
   - Each panel at 1280 px, as targets for side-by-side checks (local, not in git):
     `renders/references/why-ai-is-eating-all-the-worlds-ram/A1-portrait-slab.png` … `C4-evidence-board.png`.
4. The two finished videos this one borrows from (section 6):
   - Computer Memory: `storyboards/motion/every-type-of-computer-memory-explained/`, built by `scripts/memory-chapters.mjs`.
   - Programming Languages v3: `storyboards/motion/every-programming-language-explained-v3/`, built by
     `scripts/v3-hook.mjs`, `scripts/v3-takes.mjs` and `scripts/v3-chapters.mjs`.
5. `docs/model-trip.md`, only if a hero model gets a Blender polish.

The order of work is in section 10. In short: voice, then look, then the world blocked out, then components, then the
hook as a pilot, then the chapters in order.

## 1. The creator's rules for this video

These come from the creator, in this board and across earlier videos. Every scene is checked against them.

- **One table, one layout, all video.** The camera travels between stations. Nothing appears, swaps or disappears while
  the camera is away. Things arrive and leave on camera (slide, land, lift, tip over), or change state (light, open,
  turn colour).
- **No hard cuts**, inside a take or between takes. Two camera keys less than 2 frames apart with different poses are a
  fault. Change scale by pushing in, then swap to a scaled twin on an identical frame (section 7).
- **No frozen frames.** A hold drifts slowly; it never stops.
- **Readable without sound.** Every number is an object or a tag. One big event at a time. Ask of every frame: what
  does a muted viewer learn here?
- **Every sentence has its picture.** No stretch over about 2 s where nothing tied to the current sentence changes.
  A scene is still less than 30% of its time (`npx tsx scripts/v3-still.ts why-ai-is-eating-all-the-worlds-ram`).
- **Text on screen is names, dates and values.** Never a sentence that repeats the narration. No chapter headings, no
  panel numbers, no wordmark, no captions.
- **Real logos and real photographs.** Every company by its real logo. People only as real photographs (here: cut-out
  portraits), never drawn.
- **No hands or fingers.** Objects move by themselves.
- **Build it, don't paint it.** Physical forms are geometry; motion is a translate or a rotation.
- **One model per thing.** The old chip, the kit and the rack of ten are each one object, all video.
- **Fairness.** Quote people exactly and in context. Attribute reports ("Korean press reported"). No one is cast as
  having broken a rule.
- **Not a buying guide.** No "buy now or wait".

## 2. Voice and pace

- The creator's pace for this video is **170–175 words a minute**. The board is set to Kokoro af_heart at **speed 1.0**,
  which gave 174 wpm, pauses included, on Programming Languages v3.
- The planning estimate is 8:20 with the builder's gaps. The real voice should land near **7:45** for the 1,324 words.
  Measure words ÷ duration after the run; don't scale.
- Run the voice **before any take**. Every take is timed on its words.
  - Start it with `POST /api/voice/generate {"board":"why-ai-is-eating-all-the-worlds-ram"}` (202), then follow
    `GET /api/voice/status?board=why-ai-is-eating-all-the-worlds-ram`.
  - It writes `scene.voiceTiming` into the board, and `renders/voice/<board>/clip-<scene>__<part>.wav` plus
    `.align.json` (per-character starts).
  - An edit under `tools/` or `src/` restarts the API and kills the voice job.
- Narration writes numbers as spoken: "eleven-oh-three", "D-RAM". Tags show them as figures (1103). "DRAM" is never
  shown.
- Before recording, the creator may want to hear the podcast at 27:48–29:40 to confirm who says each line. The script
  attributes "as is tradition" to nobody, so the voice can run either way.

## 3. The look

### What the sheets ask for

| From | Take | Leave |
|---|---|---|
| A and B (paper studio) | Warm cream paper and a soft, warm key from the left; satin hardware; cobalt RAM boards with black chips and gold contacts; charcoal ovens with amber windows; cobalt trays holding wafers; a paper luggage tag on a string with a coral eyelet; flap windows set into the tag (A1); gold coin stacks with reeded edges; dotted chart paper with a black line over an offset coral line and an arrowhead; a coral slab hitting a cream plinth with Intel's logo (A1); halftone cut-out portraits with a white die-cut border (A1); pinned paper flags carrying logos (A2); thin ink labels, brackets and curved arrows (A3, B1); bold condensed figures (A4); an ochre highlighter band behind a key phrase (A2). | The panel numbers and the caption under each panel (sheet furniture: they break "no headings" and "no narration text"). A2's dark gridded floor and the CRT monitors (the table stays cream). The "Persistent Tray Tracker HUD" (section 12, decision 5). |
| C (blueprint mode) | A drawing turn for the technical beats. The paper gains a fine grid and a title block. The object's parts go cream with ink edges. Through-silicon wires glow cyan. Mono labels sit on leaders and brackets, red dimension lines measure (C1, C2). Inside the chip, the studio dims to a dark room where only charge glows (C3). | The evidence board's strings (C4): strings between pinned documents read as a conspiracy, which breaks the fairness rule. Pinned prints and papers are used, lying on the table. |

### Palette

Sampled from the sheets as rendered (light and vignette included). These are the targets to match in a frame, not
albedos. Tune albedos until the frame samples match.

| Role | Rendered target | Means |
|---|---|---|
| Paper, lit centre → edges | `#e6d8bf` → `#d9c7a8` → `#c9b28d` | the table |
| Dotted chart paper | `#ece1ca`, dots `#b8a98c` | charts |
| Blueprint paper | `#ebdbb8`, ink `#26241f` | blueprint mode only |
| Dark room | `#1d252a` / `#272a2b` | inside the chip only |
| Ink | `#161210` | labels, lines, the chart's main line |
| Cobalt (albedo `#2C54C6`, renders near `#2c4677`) | | ordinary memory: RAM boards, trays, their lanes |
| Coral `#E2553A`, slab `#D9421A`, chart offset `#e78877` | | what goes to AI (HBM trays and lanes), and what falls (losses) |
| Gold coin `#cca35c` lit (metal), contacts `#cfb27a` | | money; contacts and wires |
| Charcoal `#3a3d43` (ovens render near `#3c3327`) | | ovens, racks, cases |
| Amber `#f3cb85` → `#c88946` | | an oven's light only |
| Ochre highlighter `#d69a2a` | | the one key phrase in a scene, at most |
| Cyan `#57e7e9` / `#69c7b9` | | blueprint and dark-room highlight only: charge, through-wires |
| Red dimension `#d23a2a` | | blueprint dimension lines only |
| Tag paper `#e9e2cd` | | price tags, flags, cards |

Coral never means anything else. Cyan and red appear only in blueprint mode and the dark room, where coral is absent,
so they can't be confused with it.

### Light and finish

**Second pass (2026-11-16, the creator: "much closer in lighting, quality, details to the images"; sheets D, E, F
added on the board; "keep the mix of 3D and Vox-style 2D"; "don't use that purple colour of chip").** What stands now,
in `look/patch.src.js` and the `ram` theme:

- One big high soft key from the front left (yaw −38, pitch 52), its penumbra a size in mm (10 + 3.5% of the half-width
  the frame sees) drawn by a 16-tap PCF compared at the receiver's plane; shadows full strength but pale (the room fills
  them: paper in shadow ~15% darker, as `#c8b699` against `#ebdec6`); GTAO .9.
- A cream wall (`#dccbad`) 900 behind the table's back edge; the paper `#e9dcc2`; a light grade (saturation .9, warm
  lift), vignette .5.
- What metals reflect: the room with a darker floor and two strip lights; metals' reflections at 1.7.
- Ceramic is matte (rough .84): paper, tags, the plinth. Ovens are powder coat (`#3b3a38`). Cobalt is `#2b4699`
  (renders muted, as the sheets' `#2f497a`). Coins `#e6bb66`. Tag paper `#f4efe4`.
- No purple anywhere: old chips are graphite ceramic (`oldChip`) with gold lids and legs.
- The 2D layer: ink labels end in curved hand-drawn arrows (DS.tag style ink); photos are die-cut halftones from
  subject-mask cut-outs.
- Rebuilt to the sheets' construction: the oven (B1, F3, F4), the rack and wafers (B1), the price tag (B3, B4), the
  chart, the plinth (A1), the PC, the chip row's tags.

The first pass, for the record:

- Use the Computer Memory video's studio: the `cream-studio` look, plus the `setup()` and `render()` of that board's
  `look/patch.json`. That gives PCF shadows, the wide far-paper shadow, GTAO, bokeh, bloom, a warm vignette, grain,
  Neutral tone mapping and the warm room environment.
- Copy them from `storyboards/motion/every-type-of-computer-memory-explained/look/patch.json`, never from
  `scripts/memory-kit.js` (it is stale against the patch). Leave out that patch's `GLYPHS` and its board kit when the
  board uses the design system (decision 4).
- The key comes from the left, warm, large and soft (start from memory's yaw −100, pitch 38, 3.2, `#fffbf4`). The
  sheets' shadows fall to the right and slightly toward the camera.
- Window light is a gradient on the paper only. No light or shadow is fixed to the frame.
- The paper is warmer and a step darker than memory's `#ece8df`. The vignette is warm brown, as memory's
  (`.45 #8a6a44`).
- Lock the look with three side-by-side frames before any animation (section 10, step 2).

### Type

- **Barlow**, already baked in the design system (`library/systems3d/studio/glyphs/barlow.json`), is closest to the
  sheets: semi-condensed medium for labels, condensed bold for figures ("$450", "−29%", "THE THREE GIANTS").
- **JetBrains Mono** (Barlow's code face) for blueprint-mode labels (C1).
- Glyphs missing from every baked font:
  - `−` (U+2212): draw the en dash `–` until re-baked.
  - `“ ” ‘ ’`: the Altman card needs them.
  - `→` exists only in the code face: draw arrows as geometry.
  - To add them: re-bake once with `library/systems3d/studio/fonts/bake.py` in a throwaway venv with fontTools and
    brotli.
- Type is baked outlines (`DS.text`). Never canvas web fonts: `ctx.font` resets `fontStretch`, and web fonts render wide
  and slanted in the render page.
- Everything read must read in a 400 px wide frame. At most 3 labels lit at once.

## 4. The table: one world

Units are mm, y is up, the paper is y = 0. x runs along the table (left to right as the viewer sees the wide shot).
z is positive toward the front edge, where the camera usually is. Positions are a starting point: fix them with one
top-down frame and one wide frame before building scenes.

```
 back z −1300
 ┌──────────────────────────────────────────────────────────────────────────────────────────┐
 │  ┊5th oven┊  [plot + frame]   [SAMSUNG]  [SK HYNIX]  [MICRON] ▫shelf        (cxmt, back)  │
 │  ┊dashed  ┊   SC25             largest     dials      conveyor↘                            │
 │                                                                         [AI RACKS  wall]   │
 │  ═══ price-wave strip (graph paper, flags) ═══►  [blueprint]  [RACK OF 10]   contracts ×14 │
 │                                                    + wafer      2 × 5 tiers    filing       │
 │  INTEL CORNER                                                    ┆┆┆ lanes      [AI CHIP]   │
 │  cut-out [PLINTH] share chart       KIT STATION      [else][PCs][phones][servers] model     │
 │◄chip at the edge   386, PC outlines   chart, tag, coins, PC       bays + counters  laptops  │
 │  ◄──── ten laptops ────◄──── devices row (opened) ────                       field          │
 └──────────────────────────────────────────────────────────────────────────────────────────┘
 front edge z +1100            x −2700 ……………………………… 0 ……………………………… +2700
```

| Station | Centre (x, z) | Size | Holds |
|---|---|---|---|
| Table | x −2700…+2700, z −1300…+1100 | 40 thick, bevelled edge | Paper top. The floor is about 750 below, darker. The left end is the edge the old chip is pushed to. |
| Intel corner | plinth (−2250, +250) | plinth 230 × 230, 260 high | Cream plinth with Intel's logo; the modern Intel processor on top; the coral slab once it falls; the share chart beside it (−1850, +480), 560 × 360 dotted; the Grove and Moore cut-out to its left (−2480, +80); the 386 and the PC outlines on the front strip. |
| The old chip | at the plinth's foot (−2080, +430), then the left end edge (−2700, +380) | about 3× real (≈ 70 mm long) | Rests half over the edge, rocking slightly, from SC05 to SC28. |
| Price-wave strip | (−2500 → −1000, −450) | 1500 × 360 graph paper, gently curled (A2) | Dotted price line, pinned logo flags. It ends in front of Samsung's oven. |
| Plot, fifth oven | plot (−1850, −1000); dashed outline (−2450, −1000) | | SC25, SC28. |
| Ovens | Samsung (−950, −950), SK Hynix (−250, −950), Micron (+400, −950), CXMT (+1050, −1180) | 640 / 590 / 540 / 380 wide | Doors face the front. Each has a logo flag on top, a dial and a small display. |
| Crucial shelf | (+800, −700) | | Beside Micron's oven. |
| Blueprint sheet | (−900, −380) | 800 × 560 | The wafer and the vinyl record (SC07). |
| Rack of ten | (−150, −350) | 760 × 420 high × 380 deep | Two five-tier cobalt wire racks side by side (B1); ten trays. |
| Bays | everything else (−300, +350), PCs (+150, +350), phones (+600, +350), servers (+1050, +350); HBM at the AI chip | 320 each | Small device models on low stands, each with a flap counter. |
| Kit station | (−1000, +620) | chart 600 × 420 | The kit lying diagonally on dotted chart paper (B3); the luggage tag on a hook post (−1210, +560); the coin stack (−780, +700); the desktop PC and Altman's cut-out beside it (−1400, +380). |
| Devices row | z +950, x +500 → −600 | | Laptop, phone, Switch 2, Xbox, graphics card, opened. |
| Ten laptops | z +950, x −800 → −1800 | | The row ends at the share chart. |
| AI zone | racks x +1500…+2500 at z −850; chip (+1950, +150) | chip about 220 wide | The wall of AI racks; the AI chip on a stand with its Nvidia flag; the model's tile field (+1500, +300); the laptops field (+2200, +650); the fourteen contracts along z −450; the filing (+1700, −200). |

Constraints:

- **The camera's far plane is 6000 mm** (the `PerspectiveCamera` built in `src/mg/render3d.ts`). The widest shot must
  keep the farthest corner within it. Start from WIDE in section 7 and check the far back corner.
- **Stations stay parked** (lights off, dials still) when the story is elsewhere. They are the landmarks of the wide
  shots.
- **Close-ups at other scales** live in scaled twins far out on x (section 7). They are never in the wide shot.

## 5. Components

Every part follows the engine's contract:

- `build(p)` returns the object standing on y = 0. `update(o, p, ch)` moves its parts, never `o` itself.
- No geometry or materials are made in `update`. No `Math.random` (use `rng(seed)`), no `Date`.
- Channels rest at 0 or 1. The same channel values always draw the same picture.
- Every moving part is `named()`, and rotations are set whole (`rotation.set`), so Blender can follow.

Files: `storyboards/motion/<board>/parts/<type>/part.json` (`about, size, params, channels, code.file, made: by hand`)
plus `<type>.js`, or a folder of `NN-*.js` files. Anything repeated goes into the design system (decision 4), not a
board kit.

| Part | What it is (reference) | Params | Channels | Start from |
|---|---|---|---|---|
| `table` | The tabletop, bevelled front edge, floor below, back sweep. | size | — | new (or in the patch's `setup()`) |
| `chart` | A sheet of dotted or graph paper lying on the table: axes, a line drawn on (black over offset coral, arrowhead), year ticks; gently curled (A2, A4). Also the share line, the price wave and the Dell and AMD lines. | kind dotted / graph, w, d, points, years | `draw`, `cliff`, `hi` | v3 `route` (line drawn by length), v3 patch `bpLine` |
| `flag` | A pinned paper flag: a card with a dog-eared corner and a real logo, on a thin steel pin (A2). Tips flat when its company fails. | logo, w, word | `up`, `fall`, `grey` | new; logo texture via the image helper (§6) |
| `price-tag` | A paper luggage tag on a string from a hook post, coral eyelet, flap tiles for the value, a header line ("MID-2025", "TODAY"); swings when it flips (A1, A4, B3). | readings `[[value, header, sub]]`, hook | `i` (flips to reading i), `swing` | memory `clock-card` (the flap mechanism) |
| `flap` | A small standing flap card for a date, count or percentage. Same tiles as the tag. | readings | `i`, `on` | memory `clock-card` |
| `slab` | A thick coral block with −28.6% raised in cream; falls onto the plinth (A1). | text | `drop` | new |
| `plinth` | A cream pedestal with Intel's logo cut in; one corner chips off into pre-made fragments when the slab lands. | logo | `crack` | new |
| `cutout` | A halftone portrait with a white die-cut border, on a small foot; stands up from flat (A1). | photo asset, height | `up`, `sway` | Berlin `print-3d`, subject mask from the photo-planes route |
| `old-chip` | Intel's 1103: purple ceramic DIP-18, gold lid, gold legs, old Intel logo. | — | `glow`, `teeter` | new (DS.chip for the legs) |
| `core-panel` | Magnetic core memory: a woven grid of tiny rings on crossing wires in a frame. | — | `pale` | new |
| `socket-board` | A small test board with a DIP socket and an LED. | — | `seat`, `lit` | DS.pcb + DS.chip |
| `chip-row` | The 1980s makers' DIP chips with logos printed on them, each over a small tag post whose height is the price (no figures), and the COST TO MAKE line. | logos | `fall`, `sink`, `n` | DS.chip |
| `cpu` | The modern Intel processor (on the plinth), the 386, and laptop and server chips. | kind, logo, mark | `glow` | memory `cpu` package / DS.chip |
| `oven` | A countertop-style memory oven (B1): charcoal satin box, rounded edges, glass door with an amber-lit interior and rack rails, a side control panel with a small display and a dial, side vents, feet. | maker, scale | `door`, `glow`, `months`, `dial`, `grow` (CXMT adds sections) | new |
| `wafer` | A 300 mm mirror wafer, its notch, a die grid that appears. | — | `chips` (blank → patterned), `shine` | new |
| `tray` | A square cobalt plate with a round recess holding a wafer (A3). Turns coral when it goes to AI. | — | `coral`, `chips`, `ghost` (2027) | new |
| `rack` | Two five-tier cobalt wire racks side by side (B1), slots numbered internally. | — | `filled` | new |
| `lanes` | Dotted lanes from the rack's ten slots to the bays, dots flowing along them. A lane swings to a new bay when its tray changes owner. | slot and bay points | `s0`…`s9` (bay index, fractional while swinging), `flow`, `hbm` | memory `trace` (dots style) |
| `bays` | Device models on low stands (phones, a server, a laptop and desktop, a console with a car and a TV), each with a flap counter; a coral "?" when starved (B2). | — | `count0`…`count4`, `dim0`…`dim4`, `ask0`…`ask4` | new |
| `kit` | Two DDR5 sticks lying loose: cobalt boards, black chips, gold contacts (B3). | — | `glow`, `pale` | memory `ram-pair` (lift its `stick()`) |
| `coins` | Gold coins with reeded edges and an embossed $, as a stack or a row. | max | `n` (a fractional coin is falling into place), `out` | new (instanced) |
| `ai-chip` | The AI GPU package: substrate, interposer, two compute dies, eight 12-high HBM towers. | — | `feed` (towers glow coral), `pale` | memory `hbm-package` |
| `hbm-tower` | One tower at twin scale: base die, twelve dies, through-wires; opens floor by floor; turns to a drawing; one die cracks. | — | `open`, `draw` (blueprint turn), `wires`, `crack`, `fan` | memory `hbm-package` `tower()`; v3 `silicon` `flat` turn |
| `ai-racks` | A wall of charcoal NVL72-style racks, compute trays, small LEDs; it takes in the wafer pile. | count | `blink`, `eat`, `n` | v3 `datacentre` |
| `model-field` | The model: a wide field of tiny number tiles that streams through the chip as a ribbon, and the word tag it writes. | word | `stream`, `words` | new |
| `laptops` | Instanced little laptops: a row of 18, a field of 1,296; a row of ten that fades. | layout | `n`, `fade` | new (instanced) |
| `devices` | Laptop, phone, Switch 2, Xbox and graphics card, each opened like a model kit, memory chips glowing cobalt; six phones in a line. | — | `open`, `glow`, `coral`, `gone` | memory `gpu-card`; v3 `phone` (its layers open) |
| `blocks` | Intel's two halves as two blocks with a chip on each and their values. | a, b | `grow` | v3 `bars` / `bigbars` |
| `pc` | A desktop PC with its side panel off and two RAM sticks inside; a gauge over them. | — | `open`, `glow`, `gauge` | new |
| `gauge` | A small dial gauge (5%, full). | — | `v` | new |
| `contracts` | Fourteen sealed folders on small stands, each with a calendar flap. | — | `n`, `years` | new |
| `filing` | Printed pages: the S-1 cover with Anthropic's logo, the RISK FACTORS page with three names underlined. | — | `turn`, `mark` | DS.print |
| `quote-card` | A white card with the two quoted fragments. | — | `a`, `b` | DS.tag |
| `shelf` | A shop shelf with one boxed Crucial kit. | — | `empty` | new |
| `gate` | A gate arm on a post with its tag. | — | `close` (0 → .5) | new |
| `plot` | Stakes and string; a steel frame that rises but never finishes; the dashed outline of the fifth oven. | — | `frame`, `outline` | new |
| `rail` | A small rail line, the ASML crate, empty cars, an outline map of the Netherlands printed on the paper. | — | `arrive` | new |
| `vinyl` | A vinyl record, 300 mm. | — | `land` | new |
| `buckets` | The DRAM cell array: glass cylinders on dark silicon, cyan charge, small 1/0 badges (C3). | rows, cols | `charge`, `badges` | new (keep it liftable into the memory video's DRAM chapter) |
| `darkroom` | A dark shell around a twin world that closes as the camera dives, so only emissive charge lights the cells. | — | `close` | new |
| `ink-label` | The sheets' annotation: caps text, a thin leader to a dot, or a bracket, or a curved arrow. No card. Flat to the screen, constant size. | text, kind, to, px | `on` | v3 `callout` (constant px, leader, swing), restyled |
| `highlight` | An ochre highlighter band behind one key phrase, on a paper strip (A2). | text | `on` | new |
| `numerals` | Big bold condensed figures lying on the paper ("3 : 1", "+369%") (A4). | text | `on`, `value` | memory `big-number` / v3 `numeral` |
| `camera` | The camera node: `params.orbit = [tx, ty, tz, yaw°, pitch°, dist, lens°]`. | | `orbit` | engine |

## 6. What to take from the two finished videos

**From Computer Memory** (`storyboards/motion/every-type-of-computer-memory-explained/`):

- **The studio.** `look/patch.json`'s `setup()` and `render()` (section 3); `look/blender.json` for Blender.
- **Parts:**
  - `ram-pair`: its `stick(seed)` is the DDR5 model.
  - `clock-card`: flap tiles in printed halves with a hinged flap; it redraws only when the reading changes.
  - `hbm-package` (its `tower()`), `gpu-card`, `cpu`, `chip-field`, `trace` (gold, or marching dots), `big-number`.
- **The take builder.** `scripts/memory-chapters.mjs`:
  - `chapter(id)` returns `T(scene, word, nth)`, `node()`, `track()`, `drv()`, `seq()` and `O()`.
  - `ladder(C, {from})` is the carry pattern: it reads the earlier take's end state with `readGraph` and `endState`,
    sets `C.carry`, and hands back where things stand, to aim cameras at.
  - The `lab@parts` bench (env PART / AT / PARAMS / CH / CAM) looks at one part alone.
  - Copy the method into `scripts/ram-takes.mjs`. Never run `scripts/memory-takes.mjs write`.
- **Scaled twins** (`.scratch/cache-shot.mjs` in that board): an N× copy placed far away on x, with the camera pose
  scaled by N at the instant the two frames are identical. This is how to go micro without a cut.
- **Gotchas found there:**
  - A node's `ch` is not its rest value; the first clip's `from` is.
  - `drive` can't target `at.*`; use `keys`.
  - Fading glossy parts through `at.a` flares white; use a `pale` or `show` channel.
  - Clone a material before fading it (the kit's `mat()` is a shared cache).
  - Clamp glints on polished metal under bloom.
  - `at(print(...), x, 0, z)` resets a print's y.

**From Programming Languages v3**, chapters 1–2 (`storyboards/motion/every-programming-language-explained-v3/`):

- **Camera grammar.** `O([x,y,z], yaw, pitch, dist, lens)`, where lens is the vertical field of view in degrees.
  - `camTo(cue, orbit, len)` in `scripts/v3-takes.mjs`.
  - Travel moves as a trapezoid: `[[0,A],[.25,a,'ein'],[.75,b,'linear'],[1,B,'eout']]` (accelerate, cruise, settle).
  - Pull out across scales in about 3× distance steps, so the zoom feels even (`scripts/v3-hook.mjs`).
  - One move per idea, then a hold that drifts.
- **Readable without sound** (chapter 2's `memcore`):
  - Everything that moves rides a wire and lights it.
  - Values sit in windows; a changed value slides in on a tape.
  - One event at a time, chained with `after` / `gap`.
  - An error is shown on the thing itself.
  - Colours turn, they never switch in one frame.
- **Parts and helpers:**
  - Parts: `callout` (flat to the screen, constant px, slow swing, leader with a hollow ring), `numeral` (a number that
    counts), `bars` and `bigbars`, `datacentre`, `phone` (layers that open), `silicon` (its `flat` turn of 3D into a
    drawing), `route`.
  - Patch helpers: `bpLine`, `bpArrow`, `bpDim`, `bpHatch`, `bpBox` (blueprint lines and dimensions), `tagLabel` and
    `labelSwing`, `pocketBox` / `pocketInk` / `tapeDraw` (values in windows), `qfp`.
  - The `iris` overlay is a last resort for a scale change. The memory video's decision prefers one continuous move, or
    a circle expanding.
- **Lessons:**
  - Put an event on the word that names it. A camera gliding over a still picture is not a scene.
  - Each chapter gets a mechanism the video hasn't shown.
  - Build a chapter, look at it, then the next. Never bulk-build from notes.

**From the Blind Photographer of Berlin:**

- `parts/print-3d/print-3d.js`: a photograph as a print on the table.
- `photoImage(url)` in `library/looks3d/archive-desk/look.js`, and the `__asset` helper in
  `library/looks3d/black-studio/look.js` (reads `globalThis.__ASSETS[id]` into a print texture). Cream Studio has no
  image helper: put one in this board's patch (or in the design system), never in a part. Logos and photos load through
  it.

## 7. Camera

**Views.** Orbit = `[target x, y, z, yaw°, pitch°, dist, lens°]`, lens being the vertical field of view. Check the sign
of yaw with one frame before writing paths.

| View | Use | Typical values |
|---|---|---|
| WIDE | the whole table (SC03 once, SC27) | target (−100, 0, −150), from front-left, pitch 38, dist ≈ 3800, lens 40. Check the far back corner against the 6000 far plane. |
| TABLE | the standard three-quarter (most of the video) | yaw ±20–35, pitch 32–40, lens 24, the subject filling about 60% of the width |
| LOW | the oven door, the row of ovens (B1) | pitch 10–16, lens 20, dist 700–1400 |
| FRONT | the portrait and the plinth (A1) | pitch 6–12, lens 26, square on |
| TOP | documents, prints, the blueprint sheet | pitch 70–84, lens 26 |
| CLOSE | the kit, the tag, the chips (B3, B4) | pitch 30–45, lens 26–30, dist 250–600 |
| LONG | X against Y across the table (the kit against the AI racks) | lens 12–14, dist 2500–4000, pitch 18–25 |
| TWIN | the wafer surface, the tower, the buckets | a scaled-twin world far out on x (e.g. x 40,000), the same view scaled by N |

**Grammar.**

- A move starts on the word that introduces the next thing, and arrives about 0.25 s before the event it frames.
- Travels last at least 1.2 s and use the trapezoid. Holds drift (2–4° of yaw, or 1–2% of the distance over the hold),
  never freeze.
- Follow a moving object by keying the target to its path: the wafer pile, the old chip, the line over the cliff.
- Change scale by pushing in until the object fills the frame. Then swap to its N× twin on an identical frame, continue
  in the twin, and come back the same way. The swap is invisible only when nothing but the object is in view.
- Never two camera keys under 2 frames apart. Never a cut between chapters: each chapter's take carries the camera from
  the one before.
- Depth of field is on (memory's focus follows the orbit target): it lets the kit sit soft in the foreground of the
  ovens and come sharp.

## 8. Takes

One span take per chapter, each carrying the whole table from the take before it (`carry {from, ids}`), its camera
first:

| Chapter | Take | Scenes | Est. at 174 wpm |
|---|---|---|---|
| The shortage | `more-than-ever@ch` | 1–2 | 0:00–0:35 |
| Why Intel quit | `memory-company@ch` | 3–6 | 0:35–1:38 |
| The oven and its trays | `the-wafer@ch` | 7–8 | 1:38–2:21 |
| AI arrives | `ai-needs-memory@ch` | 9–12 | 2:21–3:31 |
| The choice | `who-gets-the-trays@ch` | 13–16 | 3:31–4:41 |
| It reaches you | `price-not-volume@ch` | 17–19 | 4:41–5:32 |
| Back to Intel | `intel-two-halves@ch` | 20–21 | 5:32–6:17 |
| Winners and losers | `sk-hynix@ch` | 22–24 | 6:17–7:16 |
| Why not build more | `a-new-oven@ch` | 25–26 | 7:16–7:51 |
| The trays | `the-trays@ch` | 27–28 | 7:51–8:20 |

- Write them from `scripts/ram-takes.mjs` (hand-written, on the method of `scripts/memory-chapters.mjs`):
  - `write <chapter>` writes the take; `frames <take> <s…>` draws frames. Record each take in `lineage.json` as
    generated, and keep `guardGenerated` on.
  - One `track()` per node and channel; clips overlapping on a channel let the later start win.
  - Time every event on a word (`T(scene, word, nth)`), never in plain seconds.
- After writing a take by script, pin carried word clips' `start.at` to their solved times (see
  "carry needs pinned word clips" in memory).
- Before each chapter, add its stations' nodes in their parked state, so the wide shots always show the whole table.

## 9. Scene by scene

Each scene: the camera, then a table of what is said and what happens on screen. «Word» is the word the event lands on.
"Muted" is what a viewer learns with the sound off. Times are estimates at 174 wpm. Where a row differs from the
board's own description, it says so: fold those changes into `scripts/ram-board.mjs` once the creator agrees.

### Chapter 1: The shortage (`more-than-ever@ch`)

**SC01 more-than-ever** (14 s, hero; A4, B1, B3, B4)

Camera: opens LOW on the SK Hynix oven's door. It pulls back as the pile grows, pans right a little with the pile, then
racks focus down to the kit in the soft foreground and settles CLOSE on it (the B4 framing).

| Said | On screen |
|---|---|
| Right now, the world is «making» more memory than at any time in history. | The door opens; wafers slide out one after another onto a stack in front of the oven. A flap counter beside it runs up fast. |
| And there «isn't» enough to go around. | The whole stack slides away along the table and out of frame to the right. |
| In «mid-2025», this kit of RAM cost about a hundred dollars. | Focus falls on the kit lying across the dotted chart (B3). The luggage tag on its hook reads MID-2025 · $108. A short stack of coins stands beside it. An ink label: 32 GB. |
| «Today»: four hundred and fifty. | The tag flips TODAY · $450 and swings. The coins climb to about 4.2× their height. The chart line draws upward behind the kit, black over coral, ending in its arrowhead (B4). |

- Muted: memory pours out of the factory and leaves; the kit's price goes from $108 to $450 while its coins quadruple.
- Board change: the coin stack is added (B3, B4).

**SC02 intel-crash** (21 s, hero; A1)

Camera: travels left along the front to the Intel corner (TABLE). It rises to a short WIDE on "where", then comes down
and pushes in on the old chip until it fills the frame.

| Said | On screen |
|---|---|
| And one Friday in October, the same shortage «erased» almost twenty-nine percent of Intel in a day: its worst since 1974. | The plinth with Intel's logo, the modern processor on top. On the chart beside it, the share line runs level, then drops off a cliff. The coral slab −28.6% falls onto the plinth and chips its corner (A1). A flap: 30 OCT 2026 · SINCE 1974. |
| Intel doesn't make RAM. It «quit» in 1985. | At the plinth's foot, the old chip (purple ceramic, gold lid and legs, old logo) catches the light. Its flap: 1985. |
| So «where» is all the memory going? And why can't anyone just make more? | WIDE for a moment: far right, the wafer stack is still sliding toward the AI racks. In the middle, the ovens, doors shut. |
| To see why no one builds more, «look» at why Intel quit. | Down and in on the old chip until it fills the frame. |

- Muted: Intel's pedestal is hit by a −28.6% slab; an Intel memory chip from 1985; the memory is heading right.

### Chapter 2: Why Intel quit (`memory-company@ch`)

**SC03 memory-company** (10 s)

Camera: holds CLOSE on the chip, drifting; pulls back gently as the core panel and the rows arrive.

| Said | On screen |
|---|---|
| Intel was founded in «1968» to make memory. | The chip's flap turns 1985 → 1968. A flag with Intel's first logo rises beside it. |
| Two years later, its «eleven-oh-three» chip began «replacing» the magnetic memory inside computers. It was Intel's first «hit». | The flap turns 1103 · 1970. A hand-sized panel of core memory slides in beside it; on "replacing" it goes pale and slides back. On "hit", copies of the chip multiply into rows behind it. |

- Muted: the chip is Intel's 1970 memory, which replaced woven core memory and sold by the row.

**SC04 the-same-chip** (16 s)

Camera: CLOSE on the socket board; pulls back along the row of chips; pushes in on Intel's tag as it sinks.

| Said | On screen |
|---|---|
| But a memory chip from one company works «exactly» like a memory chip from another. | Two identical chips, Intel's and NEC's logos printed on them, each drop in turn into the same socket. The board's LED lights the same both times. |
| So when «Japanese» makers learned to build them better and cheaper, there was only one thing left to compete on: price. | A row of chips lines up with flags for NEC, Hitachi, Toshiba and Fujitsu. Each stands over a tag post whose height is its price, and all the tags step down together, beat by beat. There are no figures: the board rules out invented 1980s prices. |
| By 1985, Intel's memory business was «bleeding» money. | An ink line across the row: COST TO MAKE. Intel's tag sinks through it and keeps going, turning coral. |

- Muted: the chips are interchangeable, prices fell, and Intel's fell below its cost.

**SC05 grove-and-moore** (21 s, hero; A1)

Camera: rises from the row to FRONT (portrait at left, plinth at right, as A1). It follows the chip to the table's left
end, then settles on the 386.

| Said | On screen |
|---|---|
| So Intel's president, Andy «Grove», asked its chairman, Gordon Moore, a question. | The cut-out of Grove and Moore (halftone, white die-cut border) stands up beside the plinth. A flap: 1985. |
| If the «board» threw us out and brought in a new boss, what would he do? | Hold, drifting. On the table in front of them lies the old chip. |
| Moore's answer: «get» out of memory. | The chip slides slowly toward the table's left end. |
| So they did it themselves. In «October» 1985, Intel left the business it was built on, and bet everything on processors. | It stops half over the edge and rocks there. Where it lay, the 386 lands (flap OCT 1985), and the outlines of personal computers print onto the paper around it. |

- Muted: Intel's two leaders; the memory chip pushed to the edge; a processor takes its place, PCs around it.
- Board change: the chip stops at the edge instead of going over it. One chip must stay in the world, to return in
  SC21, SC26 and SC28.

**SC06 three-left** (16 s)

Camera: travels along the price-wave strip from left to right (TABLE, lower), rising at its end to the ovens.

| Said | On screen |
|---|---|
| For the companies that stayed, memory remained a «brutal» business. | The graph-paper strip; the price line draws on as waves, dotted (A2). Dozens of pinned flags with makers' real logos stand along it. |
| Every boom ended in a «glut». Every glut «killed» someone. | At each trough a few flags tip flat. Two carry flaps as they fall: QIMONDA · 2009, ELPIDA · 2012. |
| Dozens of makers became «three»: Samsung, SK Hynix and Micron. | Three flags stay up and grow (A2). The camera rises: behind each stands its oven, with a flap 38%, 29%, 21%. At the back, the small CXMT oven: 9%. |
| And every one of them learned the same lesson: «never» build too much. | The dial on each oven turns to a cautious setting, well short of full. |

- Muted: makers fell in every crash; three big ones are left, with their shares; their dials are held back.

### Chapter 3: The oven and its trays (`the-wafer@ch`)

**SC07 the-wafer** (16 s; blueprint and dark room; C2, C3)

Camera: comes down from the ovens to TOP over the blueprint sheet. It pushes into the wafer's surface (twin at 10×),
then into one die (twin again), the dark room closing round it.

| Said | On screen |
|---|---|
| Here is what those three actually «make». | One mirror-bright wafer on the blueprint sheet (grid, title block). |
| A disc of silicon the size of a «vinyl» record: a wafer. Printed on it, about a «thousand» memory chips. | A vinyl record lands beside it, the same size; red dimension lines draw across both: 300 MM (C2). On "thousand", the push in: the surface is a grid of dies, and an ink label reads 1,000 CHIPS. |
| And in every chip, billions of microscopic «buckets», each holding one bit as a tiny charge. | Into one die. The dark room closes: rows of glass buckets on dark silicon, some full of cyan charge, small 1 and 0 badges over a few (C3). |

- Muted: a wafer is the size of a record, about 1,000 chips, and each chip is billions of charge buckets.
- Board change: the charge is cyan (blueprint and dark room only), not coral, which in this video means AI and losses.

**SC08 the-oven** (26 s, hero; A3, B1)

Camera: back out of the die (twins in reverse, the dark room opening) to LOW at the SK Hynix oven. It holds for the
tray, then pulls back to TABLE over the four ovens, the rack and the bays.

| Said | On screen |
|---|---|
| Think of a memory factory as an «oven» with a fixed number of trays. | The oven, square on: amber window, rails inside, the control panel. |
| Every wafer is a tray. It goes in «blank», and comes out about three months «later», full of chips. | The door opens; a blank wafer on a cobalt tray slides in; the door shuts and the window glows. The display flips through three months. On "later" the tray slides out, the wafer patterned (A3). |
| Add up every oven on Earth, and the number of trays «barely» changes from one month to the next. | Pull back: all four ovens. Trays slide out of their doors into the rack until it holds ten (B1). A flap on the rack: 10 TRAYS · ONE MONTH. A month flap beside it ticks on, and the count stays ten. |
| Those trays are all the memory there is: for every «phone», every laptop, every console, every car and every «server». | Lanes draw from the ten slots to the bays: four to the phones, three to the servers, two to the PCs, one to everything else (a console, a car, a TV). Each bay's counter turns to its number. Dots start flowing along the lanes and keep flowing from here on. |

- Muted: an oven takes three months a tray; ten trays a month in all, split four, three, two and one.
- Board change: the lanes end in bays with counters (the "persistent tray tracker", made physical).

### Chapter 4: AI arrives (`ai-needs-memory@ch`)

**SC09 ai-needs-memory** (16 s)

Camera: travels right along the table past the rack to the AI zone (TABLE); a slow push on the chip.

| Said | On screen |
|---|---|
| Then the «chatbots» arrived. | The wall of AI racks, where the wafer stack went: the stack stands beside them and its top wafer slides into a rack. In front, the AI chip on its stand, with the Nvidia flag. |
| A large AI model is hundreds of «gigabytes» of numbers. And to write a «single» word, the chip has to read through all of them. | Beside the chip, the model: a wide field of tiny number tiles. On "single", the whole field streams through the chip as one ribbon; when the last tile passes, one word appears on a white tag, a letter at a time. |
| So an AI chip is only as fast as the «memory» right beside it. | The ribbon runs again for the next word. The eight towers hard against the chip's edges glow coral as they feed it. |

- Muted: an AI model is a field of numbers; every word reads all of it; memory towers beside the chip feed it.

**SC10 hbm** (17 s; blueprint; C1)

Camera: pushes in on one tower (twin), rising as it opens. It returns to the real chip, then pulls back to the rack and
the laptops field.

| Said | On screen |
|---|---|
| That memory is called HBM: ordinary memory chips, ground thinner than paper, «stacked» twelve high and wired straight through. | The tower opens floor by floor, outer first: a base die and twelve thin dies. The blueprint grid fades in under it; the dies turn cream with ink edges and the through-wires light cyan (C1). Mono labels with brackets: 12 HIGH, TSV. |
| One of Nvidia's newest AI chips carries two hundred and eighty-eight gigabytes of it: the memory of «eighteen» laptops. | The tower closes in order and the studio returns. Eight towers round the chip; a flap: 288 GB. Eighteen little laptops line up beside it; ink labels: 16 GB on the first, × 18. |
| A single rack holds «seventy-two» of those chips. | Pull back to the rack: a flap 72 CHIPS · 20.7 TB. The laptops multiply into a field, a counter running to 1,296 LAPTOPS. |

- Muted: HBM is twelve chips stacked and wired through; one AI chip holds the memory of 18 laptops; a rack, 1,296.
- Proposed line (decision 6): after sentence 1, "Stacked right against the chip, one tower talks to it through two
  thousand wires at once. A laptop's memory stick uses sixty-four." On screen, the cyan wires fan out to the die as a
  broad ribbon (2,048) beside a thin bundle (64) from a stick. HBM4's 2048-bit interface and DDR5's 64 data bits need a
  source check first.

**SC11 three-for-one** (23 s, hero; A3)

Camera: travels back along the table to the rack (TABLE); CLOSE for the two chips; then the A3 composition at the oven,
held.

| Said | On screen |
|---|---|
| And HBM is baked from the «same» wafers, in the same ovens. | At the rack, one tray turns coral and slides out toward the AI side. |
| But it is greedy. The chips are «bigger», stacking «ruins» some of them, and each one takes «longer» to make. | Two dies side by side, one from each kind of tray: an ordinary one, and a visibly larger HBM die dotted with gold through-wire ends. On "ruins", a stack presses together and one die cracks and slides aside. On "longer", a small flap clock beside the HBM die runs on further. |
| To get the same amount of memory, HBM needs about «three» trays where ordinary RAM needs one. | The A3 composition, in two lanes from the oven. One cobalt tray becomes one pair of sticks. Three coral trays, stacked in an ink bracket labelled 3 TRAYS, become one glowing HBM tower holding the same memory; the flaps show the same GB on both. Big figures on the paper: 3 : 1. |
| «Every» gigabyte that goes into an AI chip takes three away from everything else. | Three trays leave the rack together for one tower. In the bays, the phones and laptops at the end of their lanes go dim, and a coral "?" rises over them (B2). |

- Muted: HBM costs three trays for what one tray gives as ordinary memory, and devices lose out.
- Board change: the balance becomes the A3 bracket composition.

**SC12 two-of-ten** (14 s)

Camera: holds square on the rack (TABLE, pitch 30), drifting.

| Said | On screen |
|---|---|
| Today, about «two» of every ten trays on Earth are baked into HBM. Next year: «three». | Two trays, one from the phones' lanes and one from the PCs', turn coral, and their lanes swing to the AI bay. Flap: 2026 · 2 OF 10. On "three", a third begins to turn, ghosted: 2027 · 3 OF 10. |
| (pause 1 s) | The third finishes turning; the bay counters flip. |
| And AI doesn't stop there. Every one of those racks needs «ordinary» memory too, by the terabyte. | One more tray leaves the phones for the servers bay, now 4, a data-centre rack model under it. The counters read HBM 2, servers 4, phones 2, PCs 1, everything else 1. The devices that lost lanes stand dark. |

- Muted: two of ten trays go to AI now, three next year, and servers take one more; phones and PCs lose three.

### Chapter 5: The choice (`who-gets-the-trays@ch`)

**SC13 who-gets-the-trays** (20 s)

Camera: comes round behind the rack to LOW at the SK Hynix oven's door, the edge of its amber window in the foreground.
A slow turn from the left of the table to the right.

| Said | On screen |
|---|---|
| Now stand where the memory makers stand, and look at who is «asking». | The view from the oven's door out along the table. |
| On one side, someone who buys one «kit» of RAM every «five» years. | Left: the kit station with a desktop PC, side panel off, the kit beside it. A small calendar flap flips through five years. |
| On the other, the biggest buyers on Earth, signing contracts years ahead. SK Hynix has «fourteen» such customers, and has sold everything its ovens will bake through «2029». | The turn right: before the AI racks, fourteen sealed folders on stands, their calendars running 2027, 2028, 2029. An ink label: 14 CONTRACTS. Across SK Hynix's output, an ochre highlight: SOLD OUT THROUGH 2029. |

- Muted: one buyer every five years against fourteen long contracts; SK Hynix is sold out to 2029.

**SC14 the-filing** (14 s)

Camera: comes down to TOP from the folders onto a page lying beside them; a slow push on the marked passage.

| Said | On screen |
|---|---|
| One AI company, «Anthropic», has just filed to sell its shares to the public. | The S-1 cover with Anthropic's logo. Flap: S-1 · 26 OCT 2026. |
| Among the risks it lists for investors: that the «three» companies that make this memory may not be able to make enough, fast enough. | The page turns to RISK FACTORS; a margin line draws; SK hynix, Samsung and Micron underline in turn. A thin ink line runs from each name to its oven's flag. |

- Muted: an AI company's filing names the three memory makers as a risk.

**SC15 altman** (21 s)

Camera: travels along the front of the table from the page to the kit station (TABLE), then holds, with a small move
from the cut-out to the PC.

| Said | On screen |
|---|---|
| Three days later, the head of OpenAI, Sam «Altman», was on a podcast, talking about people who run AI on their own «computers». | Altman's cut-out stands up beside the PC; flap CHEEKY PINT · 29 OCT 2026 (an OpenAI flag at its foot). On "computers", the PC's two sticks light cobalt. |
| Quote: from a global allocation perspective, it's quite «terrible» to have everybody have a bunch of the world's limited supply of D-RAM sitting in their own computer, being used «five» percent of the time. | A white card stands up between them: “quite terrible” appears on "terrible", “5% of the time” on "five". A small gauge over the PC's sticks settles at 5%. Far right, over one AI rack, a second gauge stands full. Nothing moves between them. |

- Muted: Altman called memory in home PCs a poor use, used 5% of the time; an AI rack's memory is full.
- Board change: the cut-out stands by the PC at the kit station, not by the filing, so "a small move to the PC" works.

**SC16 the-trays-move** (15 s, hero)

Camera: rises from the PC back to the rack (TABLE); moves to the shelf by Micron's oven; pulls back to WIDE.

| Said | On screen |
|---|---|
| So the trays «moved». | One by one, trays in the phones' and PCs' lanes turn coral and their lanes swing to the AI side. |
| In December 2025, Micron shut down «Crucial», the brand it had sold to PC builders for twenty-nine years, and sent those chips to bigger customers. | The shelf with one boxed Crucial kit; flaps DEC 2025 and 1996 – 2026. The box slides back off the shelf, the Crucial flag tips flat, and Micron's output chute swings from the shelf to point at the AI racks. |
| Nobody broke a rule. The ovens simply went where the «money» was. | WIDE: lanes crowd toward the AI side, the bays on the device side dim. |

- Muted: Micron closed Crucial and its output now goes to AI; the table's flow tilts right.

### Chapter 6: It reaches you (`price-not-volume@ch`)

**SC17 price-not-volume** (20 s)

Camera: travels left along the front to the kit (TABLE), then to the rack, held there with the coin stack behind it.

| Said | On screen |
|---|---|
| And when the trays for ordinary memory run short, the «price» does what prices do. | The kit's tag flips upward through $108, $200, $320, $450; the chart line climbs. |
| In a single year, the money flowing to memory makers grew almost «five» times over, to nearly two hundred billion dollars in one quarter. | The rack of ten, held in frame. Behind it a short coin stack, flap Q3 2025, climbs to about 4.7× its height: Q3 2026 · $200 BILLION. Big figures beside it: +369%. |
| Almost none of that is more memory. It is the «same» trays, sold for more. | The rack barely changed: ten trays, and a sliver of an eleventh slides in. |

- Muted: memory makers' money is up almost fivefold in a year, while the trays barely grew.

**SC18 it-is-in-everything** (21 s)

Camera: moves along the front to the devices row, pausing at each tag (TABLE dolly).

| Said | On screen |
|---|---|
| And memory is in «everything». | The row of devices opened like model kits, lids beside them: laptop, phone, Switch 2, Xbox, graphics card. Their memory chips glow cobalt. |
| Nintendo raised the price of the «Switch» 2 by fifty dollars, and named the memory shortage as the biggest reason. | The Switch 2's tag flips $449.99 → $499.99; the Nintendo flag. |
| Microsoft raised the «Xbox» by as much as a hundred and fifty. | The Xbox's tag flips to $799.99, a flap +$150 beside it; the Xbox flag. |
| And phone makers are heading for the sharpest fall in sales ever recorded: one phone in «six», gone. | Six phones in a line. One turns coral, then fades to an outline. Flap: −16.7% · 2026. |

- Muted: consoles cost more; one phone in six won't be sold.

**SC19 fewer-pcs** (11 s)

Camera: continues along the row toward the Intel corner (a dolly left).

| Said | On screen |
|---|---|
| And then, «PCs». When a laptop costs more, fewer people buy one. | Laptops, their tags turning up. The nearest is opened: beside its cobalt sticks sits its processor, with Intel's logo. |
| Intel itself expects the PC market to shrink «twelve» percent this year, and «ten» percent next. | Ten laptops in a row. One fades, and part of a second: −12% · 2026. Then another: −10% · 2027. The camera drifts toward the share chart and the plinth at the row's end. |

- Muted: dearer laptops, fewer sold, each with an Intel chip inside.

### Chapter 7: Back to Intel (`intel-two-halves@ch`)

**SC20 intel-two-halves** (15 s)

Camera: arrives at the plinth from the row (TABLE), framing the level stretch of the share line; a small move from one
block to the other.

| Said | On screen |
|---|---|
| Which brings us back to «Intel». | The chipped plinth, the slab against it, and the level, earlier stretch of the share line (the cliff out of frame to the right). |
| «Half» of Intel's money still comes from the chips inside PCs. | A block rises with a laptop chip on it: PCs · $8.1 BILLION · −5%. |
| Most of the rest was having its best run in «fifteen» years: selling processors to the very data centres that are eating the memory. | A second block rises with a server chip on it: DATA CENTRES · $7.3 BILLION · +78%. Behind it, across the table through the long lens, the AI racks, coral lanes still arriving. |

- Muted: Intel is two halves, PCs falling and data centres rising on AI.
- Board change: the share line is never redrawn. This scene frames its level stretch, and SC21 travels to the cliff.

**SC21 the-crash** (30 s, hero)

Camera: follows the share line to the cliff and over it; holds at its foot; turns to the table's left end, LONG, with
the chip at the edge and the kit in one frame.

| Said | On screen |
|---|---|
| It wasn't enough. On October 29th, the day that podcast came out, Intel warned that its next quarter would come in about a billion and a half dollars «short». | Flaps by the blocks: NEXT QUARTER · $15–16 BILLION and, fainter above, EXPECTED · $17 BILLION. An ink bracket marks the gap: −$1.5 BILLION. |
| By the next evening, almost «twenty-nine» percent of the company was gone. | The camera runs along the line to the cliff and over it, onto the slab: −28.6%. |
| (pause 1 s) | Hold at the foot of the cliff, drifting. |
| «Dell» fell thirteen percent with it. AMD, ten. | Two shorter lines beside it fall too, with their flags: DELL −13%, AMD −10%. |
| In «1985», memory was so cheap that it drove Intel out of the business. In 2026, it was so expensive that it took a quarter of Intel anyway. | The turn to the left end: the old chip still rocking at the edge, flap 1985, its old price tag under the cost line. The long lens brings the kit and its tag into the same frame: 2026 · $450. |

- Muted: the forecast was $1.5 billion short; −28.6%; Dell and AMD fell; the 1985 chip, too cheap, beside the 2026
  kit, too dear.

### Chapter 8: Winners and losers (`sk-hynix@ch`)

**SC22 sk-hynix** (18 s)

Camera: comes round the kit's price tag (in the foreground) to the SK Hynix oven behind it (TABLE); holds.

| Said | On screen |
|---|---|
| «Someone» is on the other side of every price tag. | The tag fills the foreground; the camera goes round it; behind it, SK Hynix's oven. |
| SK Hynix showed its first HBM in «2013», and kept building it for ten years while almost nobody was buying. | On a shelf by the oven, a small HBM tower four high, flap 2013. A calendar flips through ten years; the tower grows taller each generation, and nothing comes for it. Then, at 2023, trays of them leave along a lane to the AI racks. |
| Last quarter it made sixty-two billion dollars in profit: «eighty» cents of every dollar it took in. | Ten coins arrive at the oven, two leave as costs, eight stay. Flaps: 80% and $62 BILLION · Q3 2026. |

- Muted: SK Hynix built HBM early and keeps 80 cents of every dollar.

**SC23 samsung** (14 s)

Camera: travels along the row of ovens to Samsung's (TABLE); holds on a box in front of it.

| Said | On screen |
|---|---|
| «Samsung», the biggest memory maker on Earth, went the other way. | The largest oven, Samsung's flag. |
| In «2019», Korean press reported, it broke up its HBM team, judging that the market would stay small. | In front of it, an HBM tower is lowered into a box and the lid closes. Flap: 2019 · REPORTED. |
| It has spent the years since «catching» up. | The box opens again, in a hurry. Three bars by the AI racks rank who supplies HBM, each with its flag: SK Hynix tallest, Samsung behind, Micron third. They carry no figures. |

- Muted: Samsung shelved HBM in 2019 and is now behind.

**SC24 cxmt** (27 s)

Camera: pushes past the big ovens to the small one at the back (TABLE, lower); follows its trays to the gate.

| Said | On screen |
|---|---|
| And then there is the «fourth» oven. | The small CXMT oven, its flag. A new section slides onto it as we watch. |
| CXMT, in China, bakes ordinary memory, and is building as fast as it can. When its shares began trading in July, they rose «four» hundred and sixty-six percent in one day. | Cobalt trays come off its line. Flaps: +466% · 27 JUL 2026, and 9% OF THE WORLD. |
| It may be the one company that could bring prices «down». It is also on the «Pentagon»'s list of firms it says work with China's military, a label China rejects, and American lawmakers want it cut off. | Its trays roll toward the dark device bays, where they are wanted. On "Pentagon", a gate arm comes down across their path, half closed; on the post: US DEFENSE DEPT · 1260H LIST. |

- Muted: the one maker adding ordinary memory fast is half blocked.

### Chapter 9: Why not build more (`a-new-oven@ch`)

**SC25 a-new-oven** (17 s)

Camera: travels back along the ovens to the empty plot (TABLE), rising as the frame rises; moves to the rail and the
crate.

| Said | On screen |
|---|---|
| So why not just «build» more ovens? | The empty plot beside Samsung's oven, marked with stakes and string. |
| Because one costs around «twenty» billion dollars, and takes years to build. The big ones under construction now open between «2027» and 2029. | A steel frame rises slowly on the plot; calendar flaps turn 2027, 2028, 2029. A coin stack as tall as the frame: $20 BILLION. |
| And the machines that print their finest layers come from a single company in the «Netherlands». | A small rail line across the paper: one long crate with ASML's logo arrives from an outline map of the Netherlands printed on the table. Behind it, a queue of empty cars waits. |

- Muted: a new oven costs $20 billion and opens in 2027–2029; its key machines come from one Dutch company.

**SC26 they-remember** (18 s)

Camera: moves from the plot to the price-wave strip (TABLE, lower), travels along the wave, rises to the ovens' dials.

| Said | On screen |
|---|---|
| But the real reason is «older». | The wave line again, the fallen flags still lying in its troughs. |
| For «forty» years, every time these companies built too much, prices collapsed and someone went bankrupt. | The camera follows the line through its crashes, a year flap at each: 1985, 2001, 2008, 2012, 2023. |
| They all «remember». It is the lesson Intel learned in «1985». | The three dials, still at their cautious setting. At the line's start, at the table's end, the old chip still on the edge. |
| So the new ovens come slowly. And SK Hynix is already sold out through «2029». | The new oven's frame, half built. On SK Hynix's oven, the highlight again: SOLD OUT THROUGH 2029. |

- Muted: every overbuild crashed prices, so the dials stay low; the new oven isn't done; sold out to 2029.

### Chapter 10: The trays (`the-trays@ch`)

**SC27 the-trays** (16 s, hero)

Camera: pulls back to WIDE, rising slowly; ends LONG from behind the kit, with the AI racks across the table.

| Said | On screen |
|---|---|
| So «where» did all the memory go? | WIDE, left to right: the Intel corner (chipped plinth, fallen line, the chip on the edge), the ovens and the rack, the AI racks. The kit in the foreground. |
| Nowhere. The ovens are baking more than ever. The «trays» just stopped going where they used to. | The ovens glow and trays come out. The trays go: two coral to the HBM towers, four to the server racks, the rest slowly to the phones, the PCs and the rest. The counters read 2, 4, 2, 1, 1. |
| (pause 1.2 s) | The last trays reach the phones and PCs. |
| Until the new ovens open, your next laptop is «bidding» against a data centre. | LONG from the kit: its tag at $450 in the foreground, the wall of AI racks behind. The tag's top flap lifts as if to turn again, and holds. |

- Muted: the memory is made and goes to AI; the kit faces the racks.
- Board change: the tag doesn't tick to a new figure (none is sourced); its flap lifts and holds.

**SC28 as-is-tradition** (13 s, hero)

Camera: travels back from the kit toward the left end of the ovens (TABLE); a slow push toward the dashed outline;
holds.

| Said | On screen |
|---|---|
| And on that same «podcast», one more idea came up for where new memory could come from. | Altman's cut-out and its flap, CHEEKY PINT · 29 OCT 2026, as the camera leaves the kit station. |
| Intel could get back into the «memory» game. | Beside the unfinished frame, the dashed outline of a fifth oven draws itself on the paper. An Intel flag rises on it; a flap turns to ?; an empty tray lies in front of it. |
| (pause 1.2 s) | The old chip slides back off the edge and across the paper, and stops beside the empty tray. |
| As is «tradition». | Hold on the chip, the tray and the outline; small behind them, the tag at $450. The drift continues to the end. |

- Muted: Intel might come back to memory; the 1985 chip returns to an empty tray.

## 10. Order of work

1. **Voice.** Run it at speed 1.0 (section 2). Note the real length and words a minute.
2. **Project and look.**
   - Write `storyboards/motion/<board>/project.json` from a script with `writeGraph` (the `motion/look` route drops
     `system`): look `{library: 'cream-studio', version: 'v1', dim: '3d', system: {id: 'studio', theme: 'ram'}}`.
   - Add `library/systems3d/studio/themes/ram.json` (palette roles from section 3, `type.font: 'barlow'`, light from
     the left) and list `ram` in `system.json` and `catalogue/catalogue.json`.
   - Put `setup()`, `render()` and an image helper in `look/patch.json`.
   - **Look lock:** three style frames side by side with the panels: the kit station (B4), the ovens and the rack (B1),
     the Intel corner (A1). Sample the frames' colours against section 3 and iterate until they match. Then run the
     design-system catalogue for the `ram` theme.
3. **Assets** (section 11): copy the logos other boards already have, find or upload the rest, cut out the two photos.
4. **World blocking.** A `lab@world` bench take with every station as a rough form at its place. Check one top-down
   frame, one WIDE (far plane) and one frame per station.
5. **Components** at hero quality, in the order the hook needs them: table, chart, price-tag, coins, kit, oven, wafer
   stack, plinth, slab, old chip, flag, ai-racks, ink-label. Look at each on the bench (`lab@parts`).
6. **Pilot: chapter 1** (`more-than-ever@ch`).
   - Frames at each anchor word, still time, a muted read, a side-by-side with A1 and B4.
   - Post its frames for the creator. Keep building chapter 2 while waiting, and rework if the review asks.
7. **Chapters 2–10 in order.** For each:
   - Its new components, its take, carry from the take before.
   - The checks in step 8, fixes, then a commit.
8. **Checks, every chapter:**
   - Every row of the sheet lands on its word.
   - Frames of the chapter's stations at full size, not only a contact sheet.
   - `npx tsx scripts/v3-still.ts why-ai-is-eating-all-the-worlds-ram`: no stretch over about 2 s still, under 30%
     still per scene.
   - `STUDIO_BOARD=why-ai-is-eating-all-the-worlds-ram node bin/studio.mjs check` and `… deps` (cut check, carries).
   - No hard cuts (`POST …/motion/<key>/jumps {scene}`).
   - At most 3 labels at once, readable at 400 px.
   - After a look-wide change, a contact sheet across every scene built so far.
9. **Board text.** Fold the "board changes" from section 9 into `scripts/ram-board.mjs` and re-import. Write the
   approved rules into `renders/chats/why-ai-is-eating-all-the-worlds-ram/decisions.json`, so the in-app chat and the
   review loop hold them.
10. **Not in the session:** no whole-take Blender renders (the creator renders overnight; single Blender frames are fine
    for checking) and no video export.

How to see frames:

- `POST /api/storyboards/<board>/motion/<key>/frames {"times":[…], "width":960}` returns at most 12 per call.
- Or `STUDIO_BOARD=<board> node bin/studio.mjs frames <take> <s…> --width 1280`, which writes to `./.scratch/frames/`.
- For a side-by-side: `ffmpeg -i frame.jpg -i renders/references/…/B4-kit-450-coins.png -filter_complex hstack out.jpg`.

## 11. Assets

| Kind | Items | Where from |
|---|---|---|
| Logos already on other boards (copy with `POST …/assets/copy {from, assets:[{id, scenes}]}`) | Intel (`every-programming-language-explained-v3`: `intel-logo`), Nvidia (`every-ai-model-explained-2`: `nvidia-logo`), Anthropic and OpenAI (`every-ai-model-explained-2`), CXMT (`four-months-how-china-s-ai-bubble-bu-2`: `cxmt-logo`), Microsoft (`every-ai-model-explained-2`) | other boards |
| Logos to find (Wikimedia Commons or the company; `POST …/assets/change {add:{name, kind:'logo', …}}`, then upload with `…/assets/file?asset=<id>&how=upload`) | Intel 1968 logo, NEC, Hitachi, Toshiba, Fujitsu, Qimonda, Elpida, Samsung, SK hynix, Micron, Crucial, Nintendo, Xbox, Dell, AMD, ASML, Cheeky Pint (podcast mark, optional) | web |
| Photos | Grove and Moore (candidate: Intel Free Press, "Andy Grove, Robert Noyce and Gordon Moore", 1978, CC BY-SA 2.0 on Commons; check the licence and whether a 1980s photo exists); Sam Altman (Commons, check the licence) | web; cut out with the subject mask (`…/assets/planes` gives the subjects) |
| Documents | The S-1 cover and its RISK FACTORS passage (public filing; set it as our own page from the real text) | sec.gov (URL in `scripts/ram-board.mjs`) |
| Built, not photographed | Switch 2, Xbox, phones, laptops, the Crucial box, the Netherlands outline | modelled |

## 12. Decisions for the creator

Each has a default the build uses until you say otherwise.

1. **Ink labels.** The sheets' free annotations (caps, thin leader, bracket, curved arrow, no card), flat to the screen,
   for names and values only, at most 3 at once. This relaxes the memory video's "text only on physical cards".
   *Default: yes.*
2. **Blueprint mode and the dark room.** Use the C sheet for the technical beats only (SC07 the wafer, SC10 the tower,
   the dies in SC11), on cream blueprint paper; the dark room only inside the chip; cyan and red only there.
   v3's "never blueprint on blue" stays true: no blue paper. *Default: yes.*
3. **What the build doesn't take from the sheets:** panel numbers, captions, A2's dark grid floor and CRTs, C4's
   strings. *Default: leave them out.*
4. **Design system.** This board is the first to use `library/systems3d/studio`, with a new `ram` theme and **Barlow**
   (the font pick you have open; Barlow is the closest to the sheets). *Default: yes. Without it, the memory kit is
   copied into the board's patch.*
5. **A tray tracker on screen** (A3's "Persistent Tray Tracker HUD"). A screen-corner gauge of the ten trays from SC08
   to SC16, the only screen-fixed element in the video. *Default: no; the bays' counters carry it in the world.*
6. **Length at the new pace.** The current 1,324 words come to about 7:45. You said yesterday that freed time is for
   more explanation where it is thin. The only thin spot I found is why HBM is stacked (the proposed line in SC10,
   about 25 words, after a fact check). *Default: keep the words as they are and run the voice; add the line only on
   your yes.*
7. **Changes to the board's pictures** (marked "Board change" in section 9):
   - the chip stops at the edge instead of falling;
   - the bracket replaces the balance;
   - coins in the hook;
   - cut-out portraits instead of prints lying flat;
   - pinned paper flags instead of boxed logo tags;
   - lanes into bays with counters;
   - the share line is never redrawn;
   - Altman's cut-out stands by the PC;
   - cyan charge;
   - the last tag doesn't tick to a new price.

   *Default: all of them.*
8. **Photos.** The Grove and Moore picture and the Altman picture need a licence you're happy with. *Default: Commons
   pictures under CC licences, credited in the description.*
