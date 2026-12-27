# Ledger: the statistics channel's look

Started 2026-12-08 from the creator's twelve reference sheets ([art-direction/ledger/](art-direction/ledger/), `ref-01` … `ref-12`). The look is flat 2D editorial on cream graph paper. It is kept as **components**: each thing on screen is one motion-graph component with its own params and channels, and a scene is a take that places several of them as nodes.

## Where it lives

| What | Where |
|---|---|
| The look's code (tokens, type, ground, marks) | `scripts/ledger/look/00-tokens.js`, `10-type.js`, `20-ground.js`, `30-marks.js` |
| A component | `scripts/ledger/parts/<type>.js` (its drawing) + `<type>.json` (what it is, its params and channels) |
| A take built from components | `scripts/ledger/takes/<name>.mjs` |
| The look's own board | `stat-kit` ("Ledger: the statistics channel's look"): every component is a part there |
| Frames | `renders/ledger/<board>/<take>/` |

```bash
node --import tsx scripts/ledger.mjs setup stat-kit
```

```bash
node --import tsx scripts/ledger.mjs part stat-kit bell
```

```bash
node --import tsx scripts/ledger.mjs take stat-kit all
```

`setup <board>` puts the look and every component on any board, so an episode's board gets them the same way.

## How to explore and change it

- **In the app:** open the board `stat-kit`, Objects tab. Each component opens alone in the viewport with sliders for its channels and fields for its params, a version strip, and the chat beside it. The takes `sheet@ledger` (all components at rest) and `ref-…@ledger` (five reference frames rebuilt from components) play in the board.
- **Tokens:** every colour is in `P` and every shared weight in `TUNE` (grid pitch, hairline, data line, curve, bar width, headline rule, fill strength) in `00-tokens.js`. A component never types a colour or a line weight of its own.
- **A new component:** a `.js` with `function draw(c, p, ch, x)` and a `.json`, then `part <board> <type>`.
- **A variant:** a component can extend another (`extends` in its `.json`), calling the base's drawing and adding to it.
- **A set piece:** a component can be made of other components (`parts` with `wire`), so "histogram with the bell over it" can become one node with its own channels.

One caution: a change made in the app is saved in the board's folder (`storyboards/motion/stat-kit/parts/…`), and `part` run afterwards writes the script's copy over it. After changing a component in the app, copy the board's file back into `scripts/ledger/parts` first.

## Tokens

| Role | Colour | Pale step | Meaning |
|---|---|---|---|
| paper | `#F2F0E0`, grid `#E1DED0` | | the ground |
| ink | `#1C2020` | | type, axes, frames |
| cobalt | `#2C5ABA` | `#A4B5DC`, wash `#DBE1EC` | the model, the average, the expectation, a gain |
| crimson | `#BA2430` | `#E3B2B0`, wash `#F1DDD6` | a loss, the tail, what the model missed |
| slate | `#747A86` | `#B3B6BB` | the data as counted |
| night | `#1C2121`, grid `#2B3131` | | the dark ground; on it cobalt `#6A93EA`, crimson `#E2474F`, type `#F2F0E0` |

Measured on the sheets: paper `#F2F0E0`, blue `#2A5ABA`–`#3060BA`, red `#BA2430`, grey `#727884`, dark `#1C2121`.

Type: Source Serif 4 at weight 900 (headlines), Archivo 700 (one big figure), JetBrains Mono (labels, ticks, numbers).

## Components built (17)

| Component | What it draws | Channels |
|---|---|---|
| `paper` | the ground over the frame | `in`, `dark` (cream → charcoal) |
| `panel` | a hairline frame, optionally with a pale or dark block over part of it | `in`, `draw` |
| `headline` | the question in heavy serif, lines rising from a mask, over a thick rule | `in`, `bar` |
| `bignum` | one big figure with an optional caption | `in` |
| `callout` | a figure over its name, arriving from a side with speed lines | `in` |
| `equation` | one line of arithmetic typed on, its opening part underlined | `in`, `mark` |
| `table` | a ledger of rows: name, dot, figures, arrow | `in`, `rows` |
| `linechart` | a data line drawn on: walk, crash, trend, calm, storm, calm-into-storm | `in`, `draw` |
| `histogram` | counted days as bars; crimson tails; a tail-only shape | `in`, `grow`, `back` |
| `bell` | the model curve, its fill, sigma drops and the 68% / 95% bands | `in`, `draw`, `fill`, `sig`, `b68`, `b95` |
| `spikes` | wild days in bunches hanging from a line, with a threshold | `in`, `draw` |
| `dotgrid` | a population of dots, some turned solid or hollow crimson | `in`, `mark` |
| `coin` | a flat coin, tilted, flipping, falling | `in`, `flip`, `fall` |
| `coinstack` | a stack that grows as coins land | `in`, `n` |
| `magnifier` | a flat magnifying glass | `in` |
| `wedge` | the dark ground sweeping in with a diagonal edge | `in` |

`histogram` and `bell` share one geometry (`w`, `h`, `span`), so one laid on the other fits bar for bar.

Checked on frames against the sheets: coins and line (sheet 1, frame 01), the title (frame 02), histogram → bell → bands (sheet 2, frames 05–07), the crash wedge (sheet 3, frame 09), the magnifier on the tails (sheet 5). No reviewer round has been run and the creator has not judged them.

## Components still to build, from the sheets

| Component | Sheet | For |
|---|---|---|
| `versus` | 3 (frame 12) | two columns under two coloured heads: theory / reality, the bell expects / the Dow had |
| `tailbars` | 3 (frame 10), 12 | crimson bars standing outside the bell |
| `scatter` | 6 | a cloud of points with its fitted line |
| `boxplot` | 6 | a box and whiskers with outliers pulsing |
| `skew` | 6 | a skewed curve with median and mean flags |
| `galton` | 7 | a pegboard, balls falling into a pile |
| `sampler` | 7 | a grid of squares with a frame that picks a sample |
| `tree` | 7 | a probability tree with branch shares |
| `dice` | 7 | flat dice beside a tally |
| `tally` | 7 | counted marks growing into bars |
| `pair` | 8 | two lines that move together, with links between them |
| `arrows` | 9, 12 | a field of left and right pushes; all pointing down for herding |
| `rings` | 9 | double circles picking out two moments on a line |
| `blocks` | 9, 10 | squares to scale (the root of 252 as a square's side) |
| `band` | 10 | a wave between dashed ±1σ lines |
| `digits` | 11 | a wall of mono digits (the wait in years) |
| `axisruler` | 11 | a sigma ruler with a far-off mark |
| `factrow` | 12 | a fact sheet's row with its filled cell |
| `dots-timeline` | 1 (frame 02) | staff lines with dots and small tags |

## Open

- **Straight on or tilted.** Sheets 4, 6 and 7 show the same pictures in perspective with motion blur. The look as built is straight on; a tilted, blurred move would be a camera and effect on the take, not part of a component.
- **One source for every episode.** Today each board gets its own copy of the look and components (`setup`). Having boards read the components from the look itself, so a change reaches every episode at once, needs a change in the app's motion store and has not been made.
- **Episodes 1–3** are in the paper-desk collage and have not been touched.

## Episode 1 in Ledger (2026-12-08)

- Board `sff-1-is-the-stock-market-random-ledger` ("Is the Stock Market Random? (Ledger)"): a copy of the v4 board with its narration, voice and music; the v4 board is untouched.
- All eight scenes are staged, one take each (`<scene>@ledger`), from `scripts/ledger/ep1/takes/01 … 08-*.mjs`; `_ep.mjs` holds the shared verbs (show, hide, ramp, pulse) and reads the voice's word times.
- Its data is `scripts/ledger/ep1/data.js`, added after the look: the Dow's 2,528 daily returns, and the named series `coin100`, `dow100`, `dow10y`, `malkiel`, `monday`.
- Commands: `node --import tsx scripts/ledger.mjs setup <board>` (look + every component), `take <board> all` or `take <board> 03-the-shape`, `WIDTH=800 … frames <board> the-shape@ledger <seconds…>`.
- Word anchors: the voice spells numbers out ("two thousand", "twenty-four"); a word said in several sentences needs its sentence id, `T('exact', 0, 'p0408')`.

### Components added for the episode (34 in all)

| Component | What it is |
|---|---|
| `label`, `digits`, `arrow`, `level` | a mono line; a number growing digit by digit; an up/down arrow; a dashed level with a name |
| `daystack` | every one of the 2,528 days as a mark: in order (the static), then stacked into the histogram; channels for the bell over it, the excess above the bell, the days beyond k sigmas, magnified heights, sigma drops, the average |
| `binom` | what a coin's day of k flips adds up to (two bars at k = 1, a bell at 20); can turn to an outline laid over other bars |
| `galton` | a bean machine: balls knocked at each peg pile into a bell |
| `sqgaps` | sigma built: gaps as bars, each opened into its square, the root of their average |
| `daysquare` | days stacked into a square whose side is the swing (1, 2, 4, about 16) |
| `ruler` | the sigma ruler, stretching from 6 to 26 sigmas, with pins |
| `crowd` | a grid of traders; selling spreads from a corner |
| `pushes` | small pushes that cancel, then all turn one way |
| `subscribe` | the subscribe button and bell |

Changed: `table` (column heads, a tone per figure column, a pick that moves between rows, figures arriving one cell at a time), `bell` (`shift` and `wide` channels), `linechart` (named series), `panel` (name), `coin` (back face). Capitals keep σ and μ (`up()` in the look).

## Ledger as a 3D world (2026-12-08)

The creator: the look must not stay pure 2D canvas, so a coin and later 3D plots can be real 3D with ease. Ledger is now a
3D look (`library/looks3d/ledger`, generated by `scripts/ledger.mjs look` from `scripts/ledger/look/*.js` +
`scripts/ledger/world3d.js`). Boards listed in `WORLD` in `scripts/ledger.mjs` play in it (episode 1's board does; `stat-kit` is still 2D).

- The page is the floor: 1 unit = 1 page px, page middle = world origin, x right, z down the page, y up. Straight down
  (pitch 90) a frame is the flat page, in the palette's exact colours (no tone mapping, ink unlit).
- **Ink**: a component with only `draw(c, p, ch, x)` is printed flat on the page; `ledger.mjs part` adds its
  `build` / `update` (`ldStage`, `ldPlay`). Nothing in a component's drawing code changes. A part may set
  `const STAGE = { rect: [x, y, w, h], ppu }` to print a smaller, sharper area than the whole page.
- **Things**: a component with its own `build(p, x)` / `update(obj, p, ch, x)` stands on the page: `coin` (a disc with
  printed faces that really turns over and drops), `paper` (the floor, far past the frame; `dark` turns it to night).
  Helpers: `ldMat`, `ldFlatMat`, `ldPrint`, `ldBox`, `ldDisc`, `ldTube`; inside a drawing `ldPool`, `ldAt`, `ldAbove`, `ldTop`.
  One soft key; things throw a short shadow on paper and ink.
- **Takes** stay written in page pixels; `scripts/ledger/kit3d.mjs` turns them into world takes when written. The camera's
  `view` key takes `[cx, cy, zoom, pitch = 90, yaw = 0, lens = 24, lift = 0]`: scene 2 opens at pitch 58 while the coin
  flips and comes down to 90 for the chart reader.
- Not checked yet: ink sharpness under the strong camera zooms (scenes 3 and 7; ink is printed at 2 px per page px).
  Still ink that could become things: `galton` balls, `ruler`, `sqgaps` / `daysquare` tiles.
- **Bars are blocks.** `slabs(c, th, {clip})` in the look (`30-marks.js`): `B.rect(x, y, w, h, col)` fills a rectangle on a
  flat board and lays a block of card `th` thick in the world; `c = above(c)` for the ink that lies over them (curve,
  baseline, ticks). Used by `histogram`, `binom`, `daystack` (its 2,528 day marks, one instanced mesh). Ink of later nodes
  lies over the blocks of earlier ones.
- **`coinstack`** is real coins piled up out of the page: seen straight down it is one coin with rims round it, so give
  the camera a pitch (about 50) to read its height. Not used in episode 1; checked on a scratch take only.
- The board's 2D motion folder from before the switch is not in git (nothing was committed); the take scripts rebuild it
  by taking the board out of `WORLD` and running `setup` + `take all`.

### Tilting while things build (pilot: ep 1 scene 3, 2026-12-08)
- The camera goes low (pitch ~58–64, yaw −5…−2, zoom ~.85) only while blocks are being built, so they stand up; it is flat again before
  anything has to be read (callouts, numbers). Tilt lands before the build starts; return lands when the narration names the result.
- After returning flat, keep a slow push (~5% zoom over the hold) so a finished chart never freezes.
- `daystack`: the calendar labels are gone (st ≈ .3) before the size axis fades in, so the two never print over each other; each day flies
  in a short hop, centre bins first and tails last, so only a few marks are in the air at once.
- Carried to ep 1 scene 2 (the coin's prediction growing, 21.2–27.8 s) and scene 4's opening (the coin's day built flip by flip: the
  camera sinks from 82° to 60° as the first bars rise, flat again on "add up"). Scenes 6–8 build no bars; scene 1 has none.
