# Statistics for Finance: the production toolkit

Status: built 2026-11-29 from the creator's four reference videos (Gemini ×3, Higgsfield ×1) and the [series plan](series-plan.md). It is the 3D and 2D kit all eight episodes are made from. Board `sff-kit` shows all of it; open take `kit@sheet` (the catalogue) or `kit@refs` (six reference frames rebuilt with the kit).

## The one decision

**A flat 2D page with real 3D props on it.** The references are a sheet of sunlit alabaster paper with charts printed on it and physical things lying on it: a coin, ceramic balls, nails, card arrows, a rubber stamp, the cobalt sphere. So:

- **Charts, type, cards and instruments are 2D canvas code**, as in episode 1. Numbers stay razor sharp and never distort in perspective (the plan's rule).
- **Every physical thing is modelled once in Blender, lit once in a studio that matches the page, and baked as a sprite** (the thing, and its shadow as a second sprite). The 2D look places them on the page: `ball3`, `coin3`, `sphere3`, `stamp3` and the rest.
- **Hero shots with a lens** (a desk shot for a thumbnail, a close-up) come from the same `.blend` models and the same studio, rendered in Blender.

Why not whole scenes in 3D with a Blender final: an 11-minute episode at about 4 s a frame is roughly 20 hours of rendering, per episode, per change. A baked prop costs nothing at play time, exports with the normal 2D export, and keeps episode 1's 47 parts and ten takes. The top-down, slightly drifting camera of the references is exactly the camera a baked prop is right for.

![The catalogue's prop page](toolkit/props.jpg)

## What the references show, and the piece that makes it

| In the references | Kit piece |
|---|---|
| Sunlit paper: fibres, a lit pool at the upper left, soft shade across the upper right corner | `stage()` (part `stage`), `paperGrain`, `sunShade` |
| Matte obsidian for the crash beats, the chart staying in place | `stage({dark})`, `role(name, k)` |
| Two boxed charts (COIN / MARKET), the lit market line, the crimson fall, one heavy figure | `plotBox`, `seriesPts`, `linePath({glow})`, `bigFigure` |
| A real coin lying between the charts, flipping | model `sff-coin` → `coin3`, `coinFlip(u)` |
| Nails on the page, cobalt and teal balls raining into a pile under the bell | models `sff-peg`, `sff-ball`, `sff-galton` → `galton3`, `galtonBall`, `pile3`, `bell` |
| Day tiles dropping into a histogram | model `sff-tile` → `tile3`; flat blocks with `bars` |
| The bell, the ±1σ band, sigma ticks, tail days as crimson balls | `bell({band})`, `sigmaRuler`, `tailZone`, `ball3(…, 'crimson')` |
| Distances squared into real squares, AVERAGE AREA = 4 → σ = √4 | `areaSquare`, `dimLine`, `formula` |
| The formula on a heavy card, turned, with a long soft shadow | `card`, `formulaCard`, `FORMULAS` (part `formulacard`) |
| A day's pushes as card arrows, then the crash's one heavy arrow and its burst | Replaced at the creator's request (2026-11-29) by the Galton board whose nails all tip one way: `tippedBoard` (part `tipboard`). The arrow props stay in the kit (`arrow3`, `crashArrow3`, `burst3`). |
| The fund fact sheet, a crimson rubber stamp leaving VOLATILITY 15.8% · ASSUMES THE BELL | model `sff-stamp` → `factSheet`, `stampMark`, `stamp3` (part `sheet`) |
| The cobalt sphere and the rising curve, the title in a heavy serif | model `sff-sphere` → `sphere3`, `sCurve`, `sting()` (part `sting`) |

## The 3D kit

Everything is built by Python in Blender 5.2 (headless), so it can be rebuilt and changed in one place: **`blender/models/sff-kit/kit.py`** holds the tones, the materials, the shapes, every prop's `make_…()` and the studio.

### Models

Each is `blender/models/sff-<name>/` (`build.py`, the `.blend`, a preview, `latest.json` naming the GLB under `scenes/models/`). Units: 1 = 1 px of the 1600 × 900 frame at home scale.

| Model | What | Size | Episodes |
|---|---|---|---|
| `sff-sphere` | The signature sphere, matte cobalt ceramic | radius 70 | all (the sting) |
| `sff-ball` | A day, an outcome, a path: small ceramic ball in five tones | radius 10 | 1, 2, 4, 5, 6, 8 |
| `sff-coin` | The fair coin: nickel, raised rim, beaded ring, serif **H** / **T** (no real currency) | radius 60 | 1, 2, 7 |
| `sff-peg` | A steel nail of the Galton board | 26 tall | 1 |
| `sff-galton` | The board assembled: card panel, ten rows of nails, corner pins (for lens shots) | 640 × 760 | 1 |
| `sff-tile` | A day as a tile of card, the histogram's brick | 30 × 13 × 7 | 1, 5 |
| `sff-figure` | A person of the crowd: a turned figurine | 58 tall | 1, 4, 7 |
| `sff-arrow` | A push: a chunky card arrow | 92 long | 1, 3 |
| `sff-burst` | The crash day's starburst | radius 62 | 1, 5, 8 |
| `sff-pin` | An event pin: needle and lacquered head | 34 tall | 1, 3, 5, 8 |
| `sff-knob` | The slider's ceramic thumb | radius 26 | 3, 7 |
| `sff-stamp` | The rubber stamp: crimson mount, die, turned handle | 170 × 72 × 119 | 1–5 |
| `sff-card` | A slip of heavy stock (for lens shots; in 2D a card is `card()`) | 560 × 360 | all |
| `sff-ribbon` | The S-curve as a real band (for a thumbnail or lens shot) | 1800 × 470 | all |
| `sff-swoosh` | The title's satin ribbon lying on the page: cupped, rolling, turning over once (two pieces are baked, `ribbon-a`, `ribbon-b`) | about 640 × 210 | 1 (v4) |
| `sff-lens` | A thick glass lens lying on the page; the look draws what is under it, enlarged | radius 200 | 1 (v4) |
| `sff-rule` | The desk's brass rule, its scale cut into it (numbers set by the look) | 1100 × 300 | 1 (v4) |
| `sff-block` | A chamfered block of thick card pointed at one end (stone up, crimson down) | 170 × 220 / 330 | 1 (v4), 2 |

Tones (`kit.TONE`): cobalt (the model), teal (a second asset), stone (what happened), crimson (loss), ivory. A lit thing reads darker than its paint on its shade side, so each paint is a step brighter than the flat role colour.

Materials: `ceramic` (matte glaze, broad soft highlight), `card` (matte stock), `paper` (the page: tooth and fibres), `metal` (nickel with shaded recesses, steel), `lacquer`, `rubber`, `travertine` (the desk).

### The studio

`kit.studio()` is sunlit alabaster in Blender: a low window sun from the upper left of the page (33° up, a wide soft edge, so a thing's shadow is about one and a half times its height), a room that is brighter towards the light, two panels that only glaze and metal reflect (the opening the sun comes through, a ceiling panel), the page on z = 0, optionally the travertine desk and the window's soft shade (`gobo`). It is calibrated so the lit page renders as the 2D look's paper (`#F3EFE6`, measured `#F4F0E7`) under the Standard view, and shade stays a light warm grey (about three quarters of the lit value, as sampled from the references), never black.

![The kit on the desk, through a lens](toolkit/desk.jpg)

### Baked sprites

`blender/models/sff-kit/bake.py` renders 36 sprites (52 files with shadows, about 7 MB): each thing alone on a transparent ground, and its shadow as a second picture whose alpha is the light it takes off the page. All views are orthographic, so a sprite sits anywhere on the page:

| View | For | Sprites |
|---|---|---|
| `top` (straight down) | things lying on the page | balls ×5, `sphere-top`, `coin-heads`, `coin-tails`, `coin-flip` (24 frames, with its shadow), `peg`, tiles ×3, arrows ×8, `knob`, `stamp-top` |
| `tilt` (leaning back 58°) | standing things and thick slabs, showing their height | `stamp`, figures ×5, pins ×3, `arrow-crash`, `burst` |
| `front` (12° above the floor) | the sting | `sphere`, `sphere-roll` (20 frames: one turn) |

### Commands

```bash
B=/Applications/Blender.app/Contents/MacOS/Blender
# a model: .blend, GLB (scenes/models), preview
$B -b --factory-startup --python scripts/model-trip/blender_model.py -- blender/models/sff-coin
# every sprite (about 4 minutes), then sheets + shadow tints + the table the 2D look reads
$B -b --factory-startup --python blender/models/sff-kit/bake.py -- renders/sff-kit/sprites [--only coin-heads,coin-flip]
~/.local/vtracer/.venv/bin/python scripts/sff/sprites.py
# the kit on a desk through a lens, and straight down (the bake's view)
$B -b --factory-startup --python blender/models/sff-kit/catalogue.py -- renders/sff-kit
```

A new prop: add `make_<name>()` to `kit.py`, a `build.py` folder for it, a `bake(...)` line in `bake.py`, a wrapper in `scripts/sff/kit2d/20-props.js`.

## The 2D kit

The series look is `scripts/sff1/style.head.js` (palette `P`, `role()`, type, `slip`, `rule`, `hatchFill`, `sym`; unchanged) followed by `scripts/sff/kit2d/*.js`. A board's own data (episode 1's Dow decade) comes after it.

| File | Helpers |
|---|---|
| `10-sprites.js` | `SPR`: the sprite table. Generated, never edited. |
| `20-props.js` | `prop`, `propShadow`, `things` (many props: all shadows first, then far to near) · `ball3`, `sphere3`, `coin3`, `peg3`, `tile3`, `arrow3`, `crashArrow3`, `burst3`, `figure3`, `pin3`, `knob3`, `stamp3` |
| `30-paper.js` | `stage` (the whole ground, alabaster to obsidian), `paperGrain`, `sunShade`, `registerMarks` |
| `40-charts.js` | `plotBox`, `seriesPts`, `linePath`, `axisX`, `axisY`, `bell`, `bellPts`, `sigmaRuler`, `bars`, `tailZone`, `areaSquare`, `dimLine`, `callout`, `eventTag`, `bigFigure`, `sCurve` |
| `50-cards.js` | `card`, `formula` (a small maths setter: fractions, roots, sub and superscripts, each term underlined in its role's colour), `FORMULAS`, `formulaCard`, `ledger`, `factSheet`, `FACT_ROWS`, `stampMark` |
| `60-instruments.js` | `gauge` (episode 3), `beliefBar` (6), `slider` (7), `dotGrid` (6) |
| `70-things.js` | `galtonGeo`, `galtonDeal`, `galtonBall`, `galton3`, `pile3`, `crowd3`, `tippedBoard`, `herdDay`, `coinFlip`, `stampStrike`, `sting` |

`FORMULAS` holds the one formula of each episode: `sd`, `drag`, `mix`, `sharpe`, `var`, `bayes`, `kelly`, `z`.

Shared parts (`scripts/sff/parts`), each a thin wrapper over a helper so every episode places the same thing: `stage`, `prop`, `sting`, `galton3`, `tipboard` (the board whose nails all tip one way), `herd` (the crowd and the price ball, built and set aside), `formulacard`, `sheet` (the fact sheet with its stamp), and the two review parts `kitpage` and `kitmatch`.

![The signature sting](toolkit/sting.jpg)
![Charts](toolkit/charts.jpg)
![Cards and maths](toolkit/cards.jpg)
![Instruments](toolkit/instruments.jpg)
![Things that behave](toolkit/things.jpg)
![When the model breaks](toolkit/dark.jpg)

### Putting the kit on a board

```bash
node --import tsx scripts/sff.mjs setup <board>      # look + the 52 sprite assets (folder "3D kit") + every shared part
node --import tsx scripts/sff.mjs look <board>       # after changing kit2d
node --import tsx scripts/sff.mjs sprites <board>    # after a new bake
node --import tsx scripts/sff.mjs part <board> sheet # after changing a shared part
node --import tsx scripts/sff.mjs take sff-kit kit-sheet && node --import tsx scripts/sff.mjs frames sff-kit kit@sheet 5 11 17 23 29 35 41.5
```

### Episode 1 on the kit (2026-11-29)

Episode 1's board now carries the series look, the sprites and the `tipboard` part. Three things changed in it, and nothing was restaged except one beat:

- **The bridge** (`kit2d/80-bridge.js`): the look's first helpers `ball()`, `peg()` and `background()` now draw the kit's ceramic balls, steel nails and sunlit page, so every part that calls them changed at once. Parts laid out before the kit keep a small shade right under each ball and nail (the kit's long baked shadows crossed their axis labels and turned the 210-nail board into a grey hatch). The `tails` part's tail days are ceramic too.
- **Scene 9's crash beat** is `tipboard` on its words (`scripts/sff1/takes/v3-09-fat-tails.mjs`): the board enters on "People do", the paddles lock left from "because", Independent is struck on "stop", the ball is let go on "they line up" and stops on "crash".
- **Scene 4's board** shows the top nail's coin as a paddle while its two ways are on screen. Its 210 nails are too close for a paddle each.

Moved the same day, at the creator's word:

- **The sting.** Scene 1 stays monochrome; its sphere is now the kit's baked sphere in jet (a quieter glaze than the cobalt one, which showed the room's panels as streaks on black) (`sphere3(…, {tone: 'jet'})`, sprites `sphere-jet` and `sphere-roll-jet`), with the kit's shadow and a faint reflection. The board's own `sphere` part was taken as the source (it was ahead of `scripts/sff1`).
- **The crowd.** The bridge's `figure()` draws the kit's turned figurines (stone, crimson for a herd). A figurine has no arms, so a reach is a hop towards that side, a stride a small bounce, a lean a tilt; it stands at two thirds of the height asked, because it is about twice as broad as the old slim figure. In the crowd a dashed line runs from the figurine that hops to the price ball it nudges, since no arm reaches it any more.
- **The fact sheet.** The same sheet and the same beats, on the kit's heavy card with FACT SHEET over the serif title, and the blind spot left by the rubber stamp (`stampStrike` + `stampMark`): it strikes on "nothing" and has lifted away before "bad", leaving BLIND SPOT · ASSUMES THE BELL under the worst-drop box. It still shows two rows (volatility, worst drop); the series' seven-row sheet is the kit's `sheet` part.

The rest, moved on 2026-11-30 ("adjust to new approach all that left"):

- **Scene 1** is on the sunlit page like the rest of the episode: the kit's nickel coin with HEADS · UP / TAILS · DOWN, ink lines, the market's chart lifted onto a card as THE ANSWER while the coin's line turns cobalt, the −22.6% slip, and the cobalt sphere in the sting. Its take `guess@sff` is owned by the board (take-level versions of `twocharts`, `coin`, `coinodds`): change it there, never rewrite it from `scripts/sff1/takes/v3-01-guess.mjs`. The `chalkground` part no longer draws anything.
- **The coin part** (scenes 1 and 9) is `coin3`: from the face it lies on to the face it lands on, half a turn when they differ and a whole one when they are the same, rising about 110.
- **The fact sheet** is the series' seven rows, six still blank (`factSheet` with `own` for the row the episode draws itself and `firm` for a blank that thickens). Row 0 is this episode's: sigma, then 15.8%, "sigma, scaled to a year", "about 1.0% a day"; a card of 100 ordinary days stands beside the sheet; the stamp leaves ASSUMES THE BELL in the row; the camera travels down to WORST DROP (MAXIMUM DRAWDOWN), whose blank firms up and stays behind as the box that −22.6% grows out of.
- **The flying coin's shade is worked out, not baked** (`_coinShade` in `20-props.js`): the disc's shadow under the kit's sun for any height and turn. The baked `coin-flip` shadow belongs to one height (64), and since the sun was lowered to 33° it runs out of its 300-unit cell and was cut by a straight edge.

Reviewed the same day by three reviewers (art direction, staging, motion) on strips and full-size frames of scenes 1, 9 and 10. Carried out, after checking each at full size:

- **Kit.** A large prop held high throws a soft, thin shade (`propShadow`: blur up to 30 px times the camera's zoom, fading faster): the lifted stamp's was a hard grey block. A stamp mark's bare specks and frame scale with the mark (`stampMark`): a row-sized mark printed with a full-sized mark's specks lost letters. The fact sheet's marks are a step larger (12.5 u). The stamp comes down from a little to the right, clear of what is read at the left. The flying coin grows towards the eye as it rises (top view has no other sign of height).
- **Scene 10.** The camera waits on the row until the mark has been read for a second and travels down as "the worst day" is said; the card of 100 days stays through the strike and leaves the frame with the move; WORST DROP (MAXIMUM DRAWDOWN) stays beside its box across the turn to the dark page, until −22.6% grows out of it; the turn to dark takes .65 s instead of 1.2 s.
- **Scene 9.** Three tosses of .42 s (H T T) instead of four of .29 s, the coin dropped onto the page instead of faded in, the group 1.25 times larger, NO MEMORY up for about .9 s.
- **Scene 1.** The charts are a sixth taller, axis figures and DAY 1 / DAY 100 are 18–19 px in ink, the −22.6% slip is the kit's card with a crimson rule along its top and leaves with the charts, "A coin?" sits under the 0% line clear of both traces, the coin's chart dims by a fifth instead of a third when the slip arrives, and the coin rises less (`rise: 55`) so its shade stays off the chart.

- **Scene 1, restaged** (the creator: "Yes, restage it"). The whole opening block stands 100 px lower, in the middle of the frame, until "we can test"; then it glides up 120 px (16.35–17.3 s) and the two slips land under it, 50 px clear of the bottom edge. The coin is 1.45 times larger, the subject of its beat. The predictions slip sits flush under the coin's chart and stays, dimmed, beside the −22.6% card it is checked against; both leave with the charts. One more reviewer went through the restage; its points on the bottom margin, the coin's size, the slip's header and alignment are in.

Not taken: tinting H and T chips differently, a brighter stamp (burgundy was the earlier review's call), a push-in on the WORST DROP hold.

A board's own turn of the look (`look/patch.json`) rides along when `scripts/sff.mjs look` runs. `node --import tsx scripts/sff/sheet-ep.mjs <board> <out.jpg>` draws every scene at four moments, for a before and after.

## Rules of the kit

1. **One light.** Upper left, everywhere: the page's lit pool and its soft wedges of shade (upper right corner, lower left), every prop's highlight, every shadow down-right. The same in every scene. A lit prop never turns; only flat card cut-outs (the small arrows, tiles) take `rot`, and their shade stays down-right.
2. **Shadows first.** In a group, draw every shadow, then the things (`things()`, `pile3`, `galton3` do it).
3. **Height is the shadow.** A thing lifted off the page slides its shadow away and thins it (`lift`); it does not grow.
4. **A tone is a role.** Cobalt the model, stone what happened, teal a second asset, crimson loss. No prop in a colour that means nothing.
5. **Charts stay flat.** No extruded bars, no perspective on a number. A pile of balls is a count the viewer can see; the chart is what it leaves behind.
6. **A prop is placed by where it touches the page**, in frame pixels at home scale.

## What each episode takes from it

| Episode | Main picture | From the kit | Still to draw in its own turn |
|---|---|---|---|
| 1 Random? | days pile into a histogram, the bell over it, 1987 off the table | `galton3`, `pile3`, `tile3`, `bell`, `sigmaRuler`, `tailZone`, `coin3`, `tipboard`, `areaSquare`, `formulaCard('sd')`, `sheet` row 0, `sting` | the broken axis for −22.6% |
| 2 +50% then −50% | the multiplication ladder, a thousand paths | `coin3`, `ledger`, `linePath`, `formulaCard('drag')`, `sheet` row 2 | the fan of paths, the log-axis switch |
| 3 Diversification | two wobbling paths, the correlation gauge | `gauge`, `linePath`, `slider` (weights), `formulaCard('mix')`, `sheet` row 3, teal props | the scatter cloud for beta |
| 4 Skill or luck | the narrowing error band, managers thinning | `crowd3`, `figure3`, `formulaCard('sharpe')`, `sheet` row 4 | the band chart, the halving funnel |
| 5 The worst day | the cut line at 1%, Monte Carlo cone | `bars`, `tailZone`, `pile3`, `pin3`, `formulaCard('var')`, `sheet` rows 5–6 | the cone of simulated paths |
| 6 The 90% signal | 1,000 months, alarms, the belief bar | `dotGrid`, `beliefBar`, `formulaCard('bayes')` | the gathering of rings into 9 / (9 + 99) |
| 7 How much to bet | the growth hump over the bet-size slider | `slider`, `coin3`, `crowd3`, `formulaCard('kelly')` | the 0–100% pull-back |
| 8 Stocks go nowhere | two prices on a leash, the spread between bands | `ball3` (the pair), `linePath`, `bell`-style bands, `formulaCard('z')` | the leash, the Kalman bands |

## Checked, and not

- Six reference frames rebuilt with the kit and laid beside the originals: [first three](toolkit/match-a.jpg), [second three](toolkit/match-b.jpg) (its first row sets the reference's arrows beside the board picture that replaced them).
- Three reviewers (art direction against the references, staging and legibility, motion) went through the sheets and animation strips on 2026-11-29. Their findings that held up at full size were carried out:
  - light: a low sun with long soft shadows, a sunlight wedge on the page, a coin that reads as struck metal, a burgundy painted stamp, a glazed sphere with an uneven glaze (so its roll is seen), the crash arrow and burst as slabs with a near edge;
  - staging: every fact-sheet mark stays inside its own row, the stamp strikes the right half of that row only, labels sit under their dots, underlines clear fraction bars, sub and superscripts are larger, axis ticks are 14 px or more;
  - motion: the Galton run fills to the bell (see below), airborne balls have lighter shadows, the stamp comes down, presses and lifts straight off instead of sliding away, the sting's sphere rests where the curve passes clearly behind it.
- Not taken from the reviews: a glow or screen shake on the crash (the look has no glow); a portrait on the coin; palette changes away from the plan's values.
- Colours: the lit page renders within a level or two of the look's `#F3EFE6`. Measured with `scripts/palette.py`, the rebuilt frames sit at or under the references' saturation and strong-colour share. The references' paper is a step darker and warmer (about `#E7DFD1`) than the plan's `#F3EFE6`; the plan's value is kept.
- Flicker: with nothing moving, consecutive frames are identical (only the first frame of a render call differs, by a few levels in the paper's grain).
- Not done: a second review round after these fixes; a Blender lens render of a moving shot; sound for the sting's ceramic clack.
- A new bake uploaded with `sprites` keeps the last bake as each asset's earlier file (the app's own history), so `scenes/assets/sff-kit` grows by about 7 MB a bake. The intermediate bakes of 2026-11-29 were dropped by hand (the `earlier` lists in `storyboards/sff-kit.json` and their files).

## Where the kit departs from the references and the plan (the creator's call)

1. **More than one tactile object.** The plan's restraint rule says only the sphere (and optionally the coin) is 3D. The references and the "lively" direction put balls, nails, arrows and a stamp on the page. The kit follows the references; charts and instruments stay flat.
2. **The sphere stays on the floor.** In one reference it rolls along a ribbon; the plan's review fixed it to the floor in front of the curve, and `sting()` does that.
3. **The coin shows H and T.** The references show a generated portrait coin; a real coin's design cannot be copied and a model's invented portrait reads as fake money. H / T also tells heads from tails at a glance.
4. **Squared distances are drawn to scale.** The reference sets the four squares side by side; to scale the two 9s stand on the line and the two 1s hang under it.
5. **The Galton run is dealt.** A short run of true coin flips is lumpy (170 balls over ten bins came out as a plateau), so `galton3` deals each bin its binomial share and shuffles the order: the same machine with the luck of a very long run. `fair: true` flips a true coin at every nail.
6. **The stamp's mark is small and stays in its row.** The reference stamps one large mark across the sheet. Five episodes stamp this sheet, so each row carries its figure and, under it, its blind spot as a compact mark; the large `stampMark` is still there for a single hero beat.
7. **The pushes are the board's own nails, not arrows.** The reference shows a day's pushes as card arrows and the crash as one heavy arrow through them. The creator asked for a different picture; a first try (the crowd and the price ball, `herdDay`, still in the kit) was set aside, and from a sheet of four sketches ([the sheet](toolkit/ideas-pushes.jpg): coins that copy, nails that tip one way, dominoes, pendulums) the creator chose the nails. In `tippedBoard` the Galton board stands on its card with the pile of ordinary days in its bins; three balls zigzag down, each nail tossing its own coin, and land in the middle. Then row after row the nails lean left and turn crimson, each as the one above it did. One more ball is let go: every nail sends it left, it runs down the board's left edge, leaves the card and rolls out across the bare page to −22.6%, on a stretch of the ruler that lies past a break. Each nail carries its coin where it can be seen: a small paddle that swings left or right on the nail's own clock, then is held to the left. One reviewer read a first version with the sound off: it saw "red nails send one ball far away" but not that the nails now push one way, so the paddles, the ball bouncing down the nails themselves, the larger board and type, and the named break came from its notes. The reworked version was not reviewed again.

![The board whose nails all tip one way](toolkit/nails.jpg)
