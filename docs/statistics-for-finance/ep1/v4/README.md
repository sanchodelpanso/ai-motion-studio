# Episode 1, redone (v4) · Is the Stock Market Random?

2026-12-01. Board `sff-1-is-the-stock-market-random-v4`: the creator's seven-scene script ("an investigation instead of a lecture") staged against their 28 reference frames ([refs/](refs/), `sheet-1.png` … `sheet-7.png`, single frames `1a.jpg` … `7d.jpg`). The earlier board `sff-1-is-the-stock-market-random` (v3.2) is untouched.

Since 2026-12-01 the episode plays in **3D space** and has **eight scenes** (see "In 3D space" and "The lesson" below). Voiced with voicestudio, voxcpm2. Eight takes `<scene>@desk`, one a scene; every cut carries the previous scene's end state. The first version (seven 2D takes `<scene>@sff`) is in git at commit 41a6811c.

## Scenes and their references

| # | Scene | References | What is on screen |
|---|---|---|---|
| 1 | `impossible-day` | 1a–1d | Obsidian: MONDAY, 19 OCT 1987, −22.6%, the lit fall, A COIN · TEN YEARS / WORST DAY −3.2%. The dark sheet peels off the sunlit page. The fund's fact sheet, 15.8% looped. The title with the ribbon and the sphere. |
| 2 | `the-coin` | 2a–2d | Two unlabelled 100-day charts on slips; COIN FLIPS / REAL DOW on newsprint; the chartist's sheet (trend line, BREAKOUT, BUY, IT WAS A COIN); the coin, H / T, four dated days dropped onto the brass ruler. |
| 3 | `the-shape` | 3a–3d | The ten-year line; two glass lenses (+20 pts at 800 and at 2,000); the line broken into 2,528 day ticks; the ticks stacked into the bars; AVG +0.04%. |
| 4 | `the-bell` | 4a–4d | 20 FLIPS / DAY on vellum over the bars; INDEPENDENT PUSHES; the cobalt bell with μ and σ in the hand; the bell as a wash with its odds. |
| 5 | `the-edges` | 5a–5d | The tails stretched into view, the twenty days beyond 3σ, the slip of counts, FRI 16 OCT 1987; obsidian, the ruler travelled left, Monday at 24.6σ, the waits. |
| 6 | `why-it-broke` | 6a–6d | Fat tails; INDEPENDENT against HERDING; 0.5% CALM to 1.7% STORM; nine drops of 7% or more. |
| 7 | `the-blind-spot` | 7a–7d | The fact sheet with ≈ 1.0% a day (ASSUMES BELL); ORDINARY DAYS against EXTREME CRASHES; A COIN against OCT 1987; the bridge to episode 2. |

## Changes to the pasted script

- Malkiel: "took a chart made purely from coin flips and showed it to a professional chart reader" (the story is known only from retellings; nothing about a disguised company or Wall Street).
- "under our bell curve, a seven-sigma day should take a billion and a half years, and a 7% drop is bigger than that" (the paste gave the 7σ wait to a 7% drop; 7% is 7.65σ).
- "a fund fact sheet" (without "an ETF or").
- "in quarter-percent bins" (was half-percent): the bars are drawn in 44 quarter-percent bins, like the references' many narrow bars.
- For the voice: years as words, no dashes.

## Where the pictures differ from the references, on purpose

- Small text the image model garbled is real here: the fact sheet's seven rows, the slip's hundred days, the table's counts.
- 1b: the line on the page is the fall and the days after it, labelled THE DOW · AUTUMN 1987 (the reference's "2,528 DAYS" is not what that line is).
- 2a/2b: two different real lines (a coin's hundred flips, a hundred real days of the Dow), not one line twice. 2d: four real consecutive days whose returns rise (1–4 Nov 1977), so the leaders do not cross.
- 3a/3b: the real Dow (flat for years, then steep); the lenses lie where it really was near 800 and near 2,000, and a cobalt step inside each shows 20 points to one percent scale.
- 5a/5b: both tails stay in frame (the twenty days lie on both sides); the picture stretches upward instead of closing in on one tail, and the counts sit on a slip over the middle. 5c/5d: one continuous ruler, travelled left in one move.
- 6c, 6d: the real rolling sigma and the nine real falls at their dates; a dashed line marks the bell's seven sigma.
- 7c: the coin from above (no macro photograph of its rim). 7d: the blocks to scale (up 50, down half of 150, ending 25 below).
- One light for the whole video (since 2026-12-01 from the upper right, shadows down-left, as in all the reference frames).

## How it is built

- Look: the series look plus `scripts/sff/kit2d/90-desk.js` (paper, window light, sheets, the hand, marker loops, washes, lit lines, the peel, standing bars, the brass ruler, the lens) and `85-hand.js` (handwriting outlines). The board's own data: `scripts/sff1v4/look.tail.js`.
- Parts and takes: `scripts/sff1v4/parts`, `scripts/sff1v4/takes`.
- Generated pictures (Qwen-Image): the 1987 trading floor behind the obsidian sheet and the newsprint (`renders/sff1v4/gen/run.sh`). The physical things are the series' Blender props, baked as sprites with their shadows: the coin, the balls and the sphere, and since 2026-12-01 the title's satin ribbon (two pieces), the glass lens, the brass rule (its ticks cut into it; the numbers stay in code) and the two blocks of card of the episode 2 teaser (`blender/models/sff-swoosh`, `sff-lens`, `sff-rule`, `sff-block`; shapes and finishes in `blender/models/sff-kit/kit.py`, baked by `bake.py --only ribbon-a,ribbon-b,lens,rule,block-up,block-down`). Charts, type and paper are drawn in code.

```bash
node --import tsx scripts/sff.mjs look sff-1-is-the-stock-market-random-v4
node --import tsx scripts/sff.mjs part sff-1-is-the-stock-market-random-v4 own
node --import tsx scripts/sff.mjs take sff-1-is-the-stock-market-random-v4 01-impossible-day
node --import tsx scripts/sff.mjs strip sff-1-is-the-stock-market-random-v4 impossible-day@sff 1.6
```

## Art direction on the board

The board's own fields describe this look (legend, entities, brief notes, the look's name "Paper Desk"), and its rulebook is `storyboards/motion/sff-1-is-the-stock-market-random-v4/look/rules.json` (colour roles, shapes and their helpers, type by role, layout and rules), which the in-app chat, fixers and reviewers read. The series plan's art-direction section (`series-plan.md`) still describes Sunlit Alabaster and was not changed.

## Review

Each scene went to one reviewer on reference-beside-render pairs and a strip; first-round scores were 5–7 of 10 a frame. The points that held up at full size were carried out (scale to the reference, line weights, the curl, the ribbon, type sizes, dead stretches). No second round was run.

## Open

- The modelled props were reviewed once (ribbon 4, lenses 5, rule 7, blocks 3 of 10) and then reworked: a cupped, glossier ribbon that rolls, chamfered thicker blocks, a clearer lens with the page's grid under it, a lit chamfer on the rule. Not reviewed again. A small dark nick remains where the lower ribbon begins its turn.
- No scene has been watched in motion by the creator; nothing is exported.
- The 19 October intraday path is still the earlier placeholder shape.

## In 3D space (2026-12-01)

The creator: "lets move everything in 3d space cause seems like because its canvas some animations bad" (type stepped while the camera zoomed; flat sheets; a painted lens). The desk is now a world, the 3D look `paper-desk`:

- 1 unit = 1 px of the 1600 × 900 page; x right, z down the page, y up off the desk. A real camera looks at it: straight down by default, and it comes down beside a thing for a close look (each lens, the coin's toss, the right tail, the coin and the standing board of scene 8).
- A part keeps its drawing code in page pixels and plays it on a stage (`pdStage` / `pdPlay`). Ink (lines, type, washes, the hand) is printed on the desk at a fixed sharpness, so the camera moves over it smoothly. Things are built: `sheet()` lays a real sheet with a soft shadow, `slabBars()` stands bars of card (each with its own tone), `lens()` is a glass disc that magnifies what is under it, `coin3()` is the nickel coin's model, `ball3()` ceramic beads, `brassRuler()` the rule, `peel()` rolls the dark sheet up, `ribbon3()` the satin ribbon, `block3()` the teaser's blocks. `c = pdAbove(c)` puts ink over things with height.
- Sun and shade lie in the world (part `light`, the same bands as before), over everything; things take real shadows from one sun (down-right).
- Files: `scripts/sff3d/desk3d.js` (the world), `scripts/sff3d/look.tail.js` (the board's data: bar tones, the breakout walk, the typeset stock tables), `scripts/sff3d/parts`, `scripts/sff3d/takes`, `scripts/sff3d/kit.mjs` (a take's page-pixel nodes and `view` keys turned into world places and an orbit camera: `[cx, cy, zoom, pitch, yaw, lens, lift]`). `library/looks3d/paper-desk/look.js` is generated: never edit it.

```bash
node --import tsx scripts/sff3d.mjs look sff-1-is-the-stock-market-random-v4     # the look + the board's data
node --import tsx scripts/sff3d.mjs part sff-1-is-the-stock-market-random-v4 all
node --import tsx scripts/sff3d.mjs take sff-1-is-the-stock-market-random-v4 03-the-shape
node --import tsx scripts/sff3d.mjs strip sff-1-is-the-stock-market-random-v4 the-shape@desk 4.6
```

Gotchas met: a scene-wide environment map lights paper too, whatever a material asks (reflections are given to the things' materials only); a VSM shadow map draws what takes shadows into itself (a print lying over the bars shaded the whole desk: PCF); the render page runs out of WebGL contexts after a few dozen part uploads (restart the API); a new channel must be in the part's `.json` before a take keys it.

## The creator's 26 comments (2026-12-01)

All carried out and answered on the board. The larger ones: the chartist's coin chart is a new run of flips with a real-looking breakout (`_VD` in the board's data); the stock tables are typeset (real 1987 listings' names, made-up prices), as clippings under the chart's page; the coin scene shows why one flip a day gives two bars (each day falls as a tile on TAILS −1% or HEADS +1%) and then a row of twenty small coins per day; sigma is explained on a slip (gaps, a square on each gap, one square of average size, its side); nothing holds still during the odds or at the start of scene 7.

## The lesson (2026-12-01, the creator's "3 useful skills")

- New scene 5, `the-rule-of-16` (take `the-rule-of-16@desk`, part `rule16`): one day's σ 0.92% beside the fact sheet's 15.8% a year; variances as squares, 252 of them filling a block sixteen on a side (√252 = 15.87 ≈ 16); THE RULE OF 16; three cards (bond fund 8% → 0.5%, global stocks 16% → 1%, tech · crypto 64% → 4%) each with a bar of its ordinary day; the clipping MARKET PLUNGES 1.2% marked ≈ 1.2σ; the coin the rule stands on.
- Scene 4's odds gained the noise filter's middle line: beyond 2σ, about one day in twenty, roughly once a month.
- Scene 8 (`the-blind-spot`, now "How to read a fact sheet") is a checklist on the sheet: ÷ 16 beside the looped volatility; after the coin and October 1987, WORST DROP −34.2% looped in crimson ("what it really did") and a slip of the fund's sigma month by month (calm, then storms).
- My changes to the pasted lines: "the market plunged 1.2%" (not the index's name, for the voice); "barely more than a one-sigma move" (1.2σ); "their variances, the squared sigmas" (the word was new); the paste's last sentence ("So let's test…") is left to scene 6's own first line.

## Review of the 3D version (2026-12-01)

Four reviewers looked at contact sheets and full-size frames of all eight scenes (first-round scores 5 to 8 of 10). Carried out (several only in the second pass below): the bell's longer waits marked on the opening's fall, so the dark page is not still; the coin and the whole rule kept in frame at the end of scene 2; the vellum clear of the Dow's ±4% labels and TAILS / HEADS off its edge; the camera wide enough for the sigma slip and the 2σ note; the Rule of 16's block kept through the rule with the fund's own sum under it (15.8% ÷ 16 ≈ 1% a day); no axis over the clipping at the start of scene 6, the counts' slip never blank, room for the FRI 16 OCT loop; the INDEPENDENT card large until HERDING comes; the sigma line with its ten years along the foot; the calm-and-storm slip clear of the ordinary day's rows. Not done (told to the creator): the fact sheet still runs off the foot of the frame as in reference 1c; scene 6's counts' slip is a sheet over the bars, not the reference's full-frame card; no second review round.

## Second pass (2026-12-01, "Keep typeset")

- The creator keeps the typeset stock tables.
- Corrected: the opening's two waits were labelled A COIN with −4.1% and −6.7%. The episode's coin (twenty flips of ±0.2%) cannot move more than 4%; they are the bell's figures, now calculated (mean + z·sigma, one day in 252,000 and one in 5 trillion): ONCE IN 1,000 YEARS −4.1%, ONCE IN THE UNIVERSE'S LIFE −6.6%. A COIN · TEN YEARS −3.2% is from the reference: for this coin a day that bad comes about once in 20 years.
- The first pass had been committed with faults still in its check frames; fixed and checked: the rule whole (its camera keys were out of order, "maybe" is spoken before "toss"), the coin centred until its toss, the INDEPENDENT card whole and central, the counts' slip growing with its rows, the calm-and-storm slip whole, the coin of scene 8 whole, the Rule of 16's coin and heading clear of the edges, a larger sigma drawing.
- Comments 27 and 28 (title, peel) rebuilt to their references; the paper and shade set to the colours measured there (DESK.lit, DESK.shade in desk3d.js), checked across all scenes.

## One window light (2026-12-01)

The creator: "make shadows (aka window light) uniform across video, no V shape light, and adjust window light size when we need to focus attention". Every scene has the same soft diagonal band of sun, upper right to lower left (the angle of their frames), and shadows fall down-left (they fell down-right before, against all sixteen frames checked). The part `light` has x, y, size (about 950 px wide for a whole picture, 500–700 to pick out one thing); takes key it with `X.light(t, x, y, size, d)` and start where the scene before left it with `X.lightFrom(x, y, size)`. It is always a whole band: one with ends read as a spotlight. The lens scene follows the creator's frame: the page and clippings slip away, a bold line on the bare desk, thick discs of milky glass with a clear rim, long shadows with the light they gather, notes at their lower right; the cobalt +20 step inside the glass went, as the reference has none.

## Comments 29–44 (2026-12-01)

- **Bars** (32, video-wide): `pdBarsMesh` / `slabBars` in desk3d.js are the creator's close-up: louvred strips of card, a shade in the seam (an attribute of the bar's mesh, no shadow map), one soft shadow a bar on the paper, three measured tones (`CARD3`). The stacks are bars from the first day that lands; the build is 4 s (it was 6.8 s). `h4Bars({keep, dim})` lets bars sink into the paper (33).
- **Glass** (34): `c = pane(c, …)` lays a sheet of glass (the page under it bent at the bevel, the window's streaks, the gobo) and returns ink that lies on it; what lies on the glass is left out of the picture seen through it (`userData.overGlass`). `marker()` draws on it. Heads and tails are `HT` green and red (35).
- **Coin** (29): `toss` channels (ruler, rule16): a parabola in time, the turn eased, a small bounce; the coin's shadow is its own soft disc (`pdDiscShade`) as the sun sees it at that turn, softer the higher it is. Its relief throws real shadows only while it lies.
- **Hatching** (38, video-wide): `hatch()` in place of every watercolour wash (sigma's squares, the bell and its band, the excess, the tails, the storms).
- **Tables** (30, 39): `stockTable` has room between rows and columns and round its edge.
- **The edges** (40, 41): `h4Far()` stands the days beyond 3σ in columns where their bars stood (the bars give those days up); the slip reads as it is said: beyond 3σ · the bell expects about 7 days · the Dow had 20.
- **Herding** (42): boxes at the left, at the right a day in fifteen-minute candles (illustrative), −5% by noon, then on down to −12.4%; the arrows turn down, the ones nearest the chart first.
- **The split** (43): unlit board (`pdStage(draw, {unlit: true})`), the line's points traced from the creator's frame, the coin with its own one-lamp shader, cut at the hairline in screen space; raised (lift 640) clear of the desk.

## Scene 5 for beginners (2026-12-01, the creator's notes)

- No Greek letters in the scene; "typical daily swing" from start to finish. Six lines re-spoken (the old clips: `renders/backups/sff1-v4-rule16-before-plain/`). The creator's wording, with two small changes: "random, **each one independent of the last**" (so that the catch at the end has something to stand on) and "**about** 252 days".
- The fact sheet first (the fund's own five rows, 15.8% looped), an arrow ÷ ? to an empty card ONE DAY. The old card's 0.92% is gone (0.92 × 15.87 is 14.6, not 15.8).
- The days are small tiles of card (`tiles3`, one instanced mesh), each marked up or down at random (124 of 252 are up; the seed leaves no long run in the first row); 252 stack into 16 × 16 with four places empty; its foot and its left side are picked out, then √252 ≈ 16. 15.8% ÷ 16 ≈ ±1% ↕ a day.
- Three cards keep the whole sum (÷ 16 at least 1.1 s before its result, and it stays); under them three bars on one line at one scale, the last marked 8 × the first.
- MARKET PLUNGES 1.2% and a pill NORMAL DAY ~1.0% | TODAY 1.2%.
- The catch: the square of days returns, its tiles flip at random one after another, and the coin is tossed beside it (`END16` carries this into scene 6).

## Why sixteen, and nothing still for 3 s (2026-12-01)

The creator: "rule of 16 still not clear explanation, also check for more than 3 s nothing happening on the screen, so far video visuals a bit too slow" (and comment 45).

- **Why sixteen** (scene 5, three lines re-spoken or new: p0803, p0808, p0809, and p0804; old clips in `renders/backups/sff1-v4-rule16-before-sqrt/`): four up-days in a row climb a straight line to 4%; one turns red, the pair cancels, 2% is left; 120 random paths fan out to ±2% at four days and ±4% at sixteen (the straight line: 16%); the same days as squares, 4 → 2 on a side, 16 → 4, 252 → about 16; 252 × struck out, ≈ 16 ×, then ÷ 16. Ups blue, downs red. The scene is 116.7 s, the video 10:22.
- **Nothing still:** `scripts/sff3d/still.py <board>` renders every scene each half second and lists where the picture hardly changes. Before: some fifty stretches over 2 s by the takes' keys, the longest 8.5 s. After: none over 2.5 s by the pixels (three between 2.0 and 2.4). Each new event shows what is being said: the bell and the running years beside the fall, other funds' sheets, the dark sheet under the number, the ticks travelled along, a bin measured, the outline traced, 1,925 of 2,528 days, the last flip and this flip, 10 × on the far day's square, the odds counted in days (2 of 3, 1 of 20, 1 of 370), 63 years and 7,000 years on a strip, the 20σ wait in its 89 digits (1 / P, worked out), the arithmetic ticked, six sigmas ruled under the line, the drop drawn beside its figure.
- A fading thing (bars, tiles) is now drawn in its place among the prints: fading bars used to cover the curve for half a second.

## Comments 46–49 (2026-12-01)

Scene 6: our three days lie on the 7,000-year strip (they ran off it); the row under the counts reads "the third · FRI 16 OCT 1987" with one arrow to that day's ball; Monday is drawn as the narration tells it (`mon`, `monA`, `monF`: the day's price from `crashAt`, still a half-hour sketch, not tick data), and the sigma ruler comes on "On our sigma ruler" with a light that stops at 5σ and runs to 24.6σ (`run`). Scene 7: μ and σ ticked, no third mark. A fading ball no longer cuts what is painted after it (depthWrite off while it fades).

## The second take, `@collage` (2026-12-01)

The creator's eight frames (`refs-collage/`): "apply those visual improvements … as a different take so I could choose between 2". Every scene has both takes, built by the same script on the same words: `<scene>@desk` (the paper desk) and `<scene>@collage` (torn paper, stacks with paper clips, pinned and ruled index cards, kraft strips for bars, a rule of wood under the histogram, a newspaper, a whiter desk, heavy serif headings). Nothing in the narration or timing differs.

- Textures are the board's pictures `cl-torn`, `cl-news` (on bright green, lifted by `scripts/sff3d/collage/key.py`), `cl-wood`, `cl-kraft`, `cl-black`, and `cl-white` (the torn sheet's own middle): Qwen-Image 2.1 Turbo on this Mac (`renders/sff-collage/gen/run.sh`). Every word, number and line is drawn by code over them.
- `PD.style` is the style of the stage being drawn (a node's `style` param); a part asks for the stuff with `sheet(…, {kx: {torn: 'lb', dark, stack, clip, pin, rules, newsprint}})`, which the first style ignores; `kxOn()` for a drawing of its own (the crash, the rule's cards, the three stacks, the newspaper and index card, episode 2's card). Helpers at the end of desk3d.js: kxSheet, kxCut (a flat thing of any outline with its own shadow), kxTorn, kxClip, kxPin, kxNews, kxPrint, kxFoot (the wood axis), kxHead.
- `node --import tsx scripts/sff3d.mjs take <board> all` builds both; `… play <board> collage` (or `desk`) turns the whole video; per scene, the Take menu under the player. Plays now: collage.
- Kept from the first take: the dark split (the creator's own frame, comment 43), the glass, the lenses, the coin, blue ups and red downs. Not copied from the frames: their invented data (the bell marked "the crash", U-shaped tails, 24.6σ shown at the opening, which the video reveals later).

## The collage is chosen; comments 50–52 and the pushes frame (2026-12-01)

The creator: "keep collage I like it a lot, few more comments and apply this style to scene 4 part" (the frame: `refs-collage/4.webp`, INDEPENDENT PUSHES). The board plays `@collage`; `@desk` is kept and still built by the same scripts.

- **Independent pushes** (`parts/pushes.js`, collage): the arrows are red left of 0 and blue right of it, each still turning at random; they stay at full strength while the heavy bell is drawn over them; 0 on a round chip; the flips on a card at the foot (H, "does it remember? → NO", T tossed) with "independent coin flips" in the hand.
- **50**: the crash against the coin no longer stands a dark plane up: a black torn sheet lies on the desk at x 2440 and the camera slides there and back (`takes/07`, collage branch; `split.js` channels `paper`, `lines`). The fact sheet already lies where the camera comes back to. The coin comes up out of the dark by its brightness (a see-through fade showed its far beads), in both takes.
- **51**: episode 2's card is 0.9 of its size, clear of the torn edge. **52**: 820 at the start of the ten-year curve, 2,247 at its end, 10 YEARS as an axis with ten ticks, in both takes; the channel `tripled` draws nothing now.

## Shorter opening, music, an end for links, wider light; comment 53 (2026-12-01)

The creator: "widen a bit window light"; "add background music"; "make intro a bit shorter as all current videos on channel have step drop in first 30 seconds"; "leave in the end of the video 3 seconds for cards to next videos links". The video is 10:01 (601.4 s; it was 621.6).

- **Opening: 29.5 s (it was 52.4).** Four lines re-spoken (p0101, p0102, p0104, p0105), p0103 taken out, the title's silent hold 1 s (2.5). The two charts begin at 0:29.5. Gone: the thousand years, "you'd think finance would have thrown the model out", "fell in love". Old clips and board: `renders/backups/sff1-v4-before-short-intro/`.
- **End** (replaced the same day, next section): p0707 is a silent part of 3 s. YouTube's end screen is at least 5 s, so the picture is ready from 5 s before the end (596.4 s, on "the hidden tax that volatility charges"): episode 2's card draws back to the left and two empty cards lie at the right (`teaser.js` `end`, `next`). Each opening is 620 × 349 of 1600 × 900 (38.75% of the frame's width), middles at (1226, 245) and (1226, 655); in a 1920 × 1080 frame 744 × 419 at left 1099, tops 85 and 577.
- **Music:** five cues of Stable Audio (local), one a section, anchored to the scenes in the board's `edit.music`: hook (its rise lands on the cut to the two charts), explain (scenes 2–4), rule (5), twist (6–7), close (8). Music bus −2.5 dB, −6 dB under the voice; measured in a real mix: 10–14 dB under the voice by scene, about −28 in the last three seconds, whole mix −15.4 LUFS, peak −1.0. Takes with stops in them were rejected; they stay in the Sound panel's library.
- **Light:** `wide()` in `kit.mjs`: every window 60 px wider and the narrow ones opened most (560 → 805, 720 → 898, 960 → 1037, 1080 → 1140).
- **53:** `HT` is blue and red (no green in the video); the twenty coins are marker strokes, drawn one after another and wiped for the next day, six days; the row now belongs to the total under it (it showed the next day's flips).

## The sign-off in place of the empty cards (2026-12-01)

The creator: "remove this placeholders"; "add to ending thanks for watching and subscribe CTA". The video is 10:07.6 (607.6 s): 2 s more at the end the same day ("make ending 2 seconds longer so I could place next videos").

- **Voice:** after "every single year", 0.7 s of breath (p0709), then p0708, spoken new: "Thanks for watching. And if you don't want to miss the next one, subscribe." (3.6 s), then 5 s of silence (p0707; it was 3). The old board and clips: `renders/backups/sff1-v4-before-signoff/`.
- **Picture:** episode 2's card draws back to the upper right (`teaser` `out`; the blocks' height goes down with it); the part `signoff`: Thanks for watching! in the hand, a button of cut red paper pressed on "subscribe" (down to the page, then Subscribed with a tick), the bell curve drawn beside it, which becomes the bell that rings; at the lower right the Dow's ten years draw themselves and fall at the very end. No empty cards.
- **YouTube's end screen** (at least 5 s) can start anywhere from 600.3 s (10:00.3, the thanks written) to 602.6 s (10:02.6, the last word said). Its two cards go over episode 2's card and the line: 620 × 349 of 1600 × 900, middles (1226, 250) and (1226, 655); in 1920 × 1080 744 × 419 at left 1099, tops 91 and 577.
- **Music:** the closing track was too short for it: lengthened by its own four bars (26 to 37 s come twice, a 1 s crossfade where the two match; 84.9 s, music/mx58ibbzm0u.wav, uploaded as warm-close-longer), srcIn 9.3, so that its own ending lands with the video's.

## Deep blacks; comments 54 to 56 (2026-12-02)

The creator: "achieve higher contrast on dark parts of video so it has same deep blacks as on ref" (their thumbnail: dark median 11/14/21).

- **Why the blacks were grey:** paper is a lit material with a dielectric's small shine (F0 0.04), and under the sun that shine alone put a floor of about 20/255 under every dark sheet (a pure black sheet rendered 20/21/23). `pdPaper` now marks paper `PD_MATTE`, and `pdLit` takes the shine off where the paper is dark (none on paper lighter than about 35%), so the light pages are as they were. `KX.dark` is `#0B0F17`, the split sheet `#0A0E15`: the dark pages now measure 9–11/13–15/20–24, the thumbnail's blue-black.
- **54:** the glass (`pane`) lost its second line inside the edge; the bevel is fainter.
- **55:** the crash's black sheet runs up off the top of the frame (`_CRK` py 384, ph 1032): no straight top edge. MONDAY, on the paper in ink, 19 OCT 1987 on the sheet in white.
- **56:** the coin is cut at the hairline's left edge, worked out each frame from where the hairline is (it had been fixed to the screen, so the camera's drift moved the hairline off the cut); it goes darker towards the cut; a milled rim.
- **57:** the title's ball (`sphere3`) is glazed ceramic (`pdSphereGlaze`: uneven colour, speckles, pinholes, one pale ring at a slant), so its turn can be seen; it had turned the wrong way for its direction (moving to −x it turns about +z). It rolls in from off the frame, a turn and a half over 1.9 s (`title.js`, take 01).
- **58** (done at the root on the third pass, after the creator: "dark paper should be below white … in all frames it's on top and casts a shadow to the left"): a dark torn sheet (`kxSheet` with `dark` and `torn`) lies flush, with no lift and no shadow of its own (lifted and shadowed only while it is peeled away, the crash's `lift` over 16), and its canvas is the black (`kxTorn` `under`, a little past the tear) with the light paper drawn over it (`cover`: the desk's own colour `KX.lit`, opaque near the tear and fading into the desk away from it, so it has no edge of its own; the white of the torn core along the tear, fibres onto the black, `cshade` on the black). The dark band of scenes 6 and 7 (`desk.js` strip) has no cream outline or shadow any more: its light paper is the desk's colour, fading out at the strip's ends.
- **62:** the hairline in the coin's split fades out at the top and the foot. **63, 64:** `kxStuff` tiles its pictures mirrored in turn, so the black paper's texture shows no seams.
- **59, 60:** two causes of a coin's shading jumping for a frame: (1) the coin model arrives after the frame has set it up, and its loader made it opaque and casting, so its first frame had hard shadows; the model now takes the frame's own opacity and shadows when it arrives (`pdCoinMake`); (2) a toss's bounce crossed 3 px and switched its shadows off and on; `coin3` takes `cast`, and the tossed coins (title, ruler, limits, rule16) cast whenever they touch the page and from their landing on.
- **61:** the unlabelled bracket over the two lenses in scene 3 is gone (`decade` `span` no longer keyed).
- **65–67:** the opening keeps one mark on the fall (WORST IN 13.8 BN YEARS −6.6%; the coin's −3.2% belonged to a cut line); the torn edges are a sharp cut (`kxTorn` cover ramp 5, a thin core); the black page no longer peels to an ink page of the days after: it slides away left as the fact sheet slides in on "Yet" (take 01; the crash sheet is wider and torn on the right too, so its right side never shows straight).
- **68:** the two charts: the line strongest, START $50 bold in ink, the scale small and pale (`pair.js`).
- **69:** light sheets curl a little in their light (`kxSheet` `bend`), no drawn border, no pages peeking out under them.
- **70:** `coinPath(p, {h, s0, from, n, e})`: a coin's real move (a gravity arc, landing, bounces e² as high each time, rocking, settling), used by every coin (title, ruler, decade, coinday, pushes, rule16, limits); its shadow is always the shadow map's, drawn through a 4×4 screen as dense as the coin is opaque (`pdCoinMake` depth material), so no shadow switches on or off; the soft disc is only its contact.
- **71:** lenses and the glass pane have a sea green-blue body and deeper green edges. **72:** the newspaper picture is mirrored, its own shade on the left, away from the light. **73:** the slip's rows in the hand.
- **Black paper on top again** (the creator, after trying it underneath: "get back dark paper on top of white, but the torn part of the black paper should not be white, rather a differently lit same black paper"): a dark torn sheet lies on the desk with its lift and shadow; where it is torn its own core shows (`kxTorn` `core`: the torn picture's fibres multiplied to a black a few shades lighter, #3A4049), never white; the black face's ragged edge and fibres show that core. The dark band of scenes 6 and 7 is the same: lying on the desk with its shadow, a lighter-black torn rim with fibre, black inside.

- **Torn black edge:** darker (#1E2228–#2A2F37 core instead of #3A4049) and crisp (`kxTorn` `core` is a hard-edged flat tone, not the picture's soft fluff); the strip's rim the same.
- **74:** the wooden rule's sides take no room reflection (darker wood, in shade). **75:** the day tiles are moulded plastic like dice (`tiles3`: rounded, thicker, clear coat). **76:** the three bars of the Rule of 16 are cut card (`kxCut`) with the sheets' own shadow; the first bar's dashed height runs under the bars. **78:** the crash sheet runs off the foot (torn left and right only). **79:** in the second style the dark band slides off down as a sheet (`desk.js` `dark` moves it, never fades it); the histogram comes in after it.
- **77 and a hierarchy pass over every scene** (the creator: "text hierarchy is a pretty common issue, do a full check"): one big figure per card, labels small and pale. Rule of 16 cards (name pale caps, the year's volatility big, ÷ 16 in blue, the day's swing the largest); the day slips in scene 2 (the return big and coloured, day and date small); the lens notes in scene 3 (the sum small and pale, = +2.5% / = +1.0% big in cobalt); the coin's day total in scene 4 (96 px); "does it remember? NO" (NO large in crimson); the drops chart (years and the 7σ line readable).

## Polish for the series; comments 80 and 81 (2026-12-02)

The creator: "lean more into paper like world, maybe we could have coin more like the one on ref, but not that old … just want it to be polished as much as possible so whole series would aim at ep 1 for consistency". They sent three references and a polish list of 14 items. The references were a pewter coin, graph paper with torn labels and a red cross-hatched FAT TAILS, and a chalkboard MONDAY, 19 OCT 1987. The list names frames #n, which lie at (n − 0.5) × 4.747 s. Later episodes copy this episode from here on.

- **Coin:**
  - A new pewter model: broad rim, beaded ring, heavy slab-serif letters, only light wear. Its sources are `make_coin` in `blender/models/sff-kit/kit.py` and `blender/models/sff-coin/build.py`; it exports to `scenes/models/sff-coin-3727c92d.glb` (`PD_COIN`).
  - `pdCoinMake` keeps the model's own map.
  - Every coin in both episodes uses it.
- **80:** `tiles3` lays small matte squares of card, all in one instanced mesh.
  - `pdTileMat` gives them tooth, mottle and a lighter cut edge.
  - Each square is turned and toned a little, the colours are quieter, and the gaps are 4.5 px.
- **81:** a sheet or cut laid on ink now throws its shadow onto that ink, not only onto the desk. This is `pdInkShade` in `sheet()` and `kxCut()`.
- **Cardstock and ink:**
  - `KX.card` (#F2E3C4) is the warm cardstock for cards that must stand off the cream desk: the day slips, the Rule of 16's columns and the slips.
  - `HTD` is the deep ink for figures printed on paper: blue #163E8C, red #9A2230.
- **Chalk** (reference 3):
  - In the collage, a dark page is a slate. The helpers are `chalkLine`, `chalkArrow` and `chalkFill`.
  - `glowLine` draws chalk there. The kit's lit line stays for the desk take as `glowLine2d`.
  - In chalk now:
    - the opening's crash: the date, the levels labelled at their left, the red fall and its arrow, −22.6% and 4:00 PM;
    - the edges' intraday chart, sigma ruler and waits.
  - The dark band has faint wipes and chalk dust in place of a printed grid (`desk.js`).
  - Episode 2's dark pages, the Nasdaq and the century, take the chalk through the shared look.
  - The split keeps its lit line, since it is the creator's own frame (comment 43).
- **Fat tails** (reference 2):
  - The tails are red pen cross-hatching, like a net.
  - The middle's hatching is crisper.
  - FAT TAILS sits on torn card slips with a red marker underline.
- **The list:**
  - #16–17: the slips' returns are 15–20% larger, in deep ink.
  - #19–23: the lens rim is crisper and the notes darker.
  - #30–32: the AVG bar is a matte painted card with a dashed line.
  - #33–36: the glass bevel is sharper and heads/tails larger.
  - #37–41: PUSHES and LAST FLIP / THIS FLIP are darker.
  - #52–54: 2σ and 3σ are 20% larger and moved inward, so the push-in never cuts them.
  - #71–74: the Rule of 16's columns are warm card, with a baseline under each column's bars and cut-card bars.
  - #85–87: the 7,000 YEARS strip is darker.
  - #91–96: the waits' chalk labels are brighter.
  - #107–113: the sigma header, the year ticks and the vertical 19 OCT 1987 label are larger and deeper; the label sits lower, clear of the two lines. 7σ · 1.5 BILLION YEARS lies on a torn slip under the falls, with an arrow to its line, so no fall crosses its words.
  - #116–118: the ORDINARY DAYS bell is cut kraft with its shadow.
  - #125–126: episode 2's bars are cut card.
  - #127–128: Subscribe is a printed die-cut sticker with a lifted corner.
- **Gotcha:** ink drawn after `sheet()` prints over every sheet, because ink layers render after all sheets, and ink drawn before it is wiped under it. A label meant to cover lines therefore goes in a slip's own callback, drawn after the lines.

## Review round (2026-12-02)

Visual reviewers went over every scene after the polish. Their must-fix findings are applied, each checked in frames at full size.

- **A fading coin:** its meshes draw in the sheets' order (`S.seq`) and write depth only while mostly opaque (`coin3`, `desk3d.js`). A fading coin had left a cream disc on the page.
- **A part's ink stops at its stage:** a part's ink canvas covers its stage, by default the page (x 0–1600). A part the camera sees wider needs `STAGE = { rect: [...] }`; `bell` and `fat` have one, so their curves run off the frame's sides.
- **Ruler figures fade:** `woodRule2d` takes `labA` and `kxFoot` passes its `labels` channel to it. The edges' σ names no longer sit on the % figures.
- **Single figures on slips:** the Rule of 16's ±2% and the pushes' "0" lie on torn card slips, not drawn halos or round chips.
- **Chalk sign-off:** on the dark end card the bell, the clapper and the sound arcs are chalk (`signoff.js`, `signoff2.js`).
- **Hatching:** the ±1σ band is cobalt hatching, not a wash. The headline's loop rings 1.2% alone.
- **Framing:**
  - the fat tails' camera stands back to 0.9, and the counter fades out at its full count;
  - the crash's marks and labels, the decade's note and IT WAS A COIN sit inside the frame;
  - while the LAST FLIP card rises the camera leans down with it;
  - the zooms on μ and on AVG leave the ruler's figures wholly out of frame rather than cut in half;
  - the paper clips sit lower and smaller (fact sheet, ORDINARY DAYS card, the Dow card, the Rule of 16's fan chart), so none is cut by the frame's top;
  - the opening's slow push on the black page is gentler (3%) and centred, so MONDAY and the bell-curve card keep their margins;
  - the 1σ label fades while the camera pushes in at the bell's end, so no half label is left at the edge;
  - the blind spot's camera is recentred and the CALM/STORM slip and "what it really did" moved in from the edges;
  - the Rule of 16's noise strip is tucked under its card, in from the corner.
- **Left as they are:** the title's satin ribbon (it could be paper) and the hard shadow of the high coin toss (right for a coin that high).
- **Gotcha:** never put a `//` comment in the middle of a line with code after it. Everything after it is comment; it swallowed code twice here (`edges.js`, `pushes.js`).

## Re-cut (2026-12-07)

Made from the published video's retention (about 45 engaged viewers): half had left by 0:46, the curve was flat through the coin game, and it fell from 40% to 20% across the Rule of 16 (3:50–5:47), recovering at the next scene. The video is 9:12 (was 10:07). The state before the re-cut is in `renders/backups/sff1-v4-before-recut-2026-12-07/` (board, takes, voice, scripts).

- **The opening is the game.** The two charts and their answer (p0201, p0202) moved from `the-coin` to the start of `impossible-day`; their audio is the same clips, copied under the new clip ids. Each chart carries a pale ? until the answer, which comes on "the real market" and stands for 3 s (the pause p0107 is 2 s). The crash follows at 0:19 and the fact sheet's promise at 0:36. The slips slide off left as the black sheet slides in (`takes/01`, `c0 = S('p0101').t`).
- **One line bridges the game and the crash**, p0102, spoken new: "The math Wall Street used to measure risk treats the market like that coin. And it said a day like this shouldn't happen once in the entire lifetime of the universe."
- **`the-coin` starts on Malkiel's chartist.** His sheet comes in while the title is still leaving, so the desk is never bare.
- **The Rule of 16 is 68 s (was 117 s).** Out: the fan chart's line p0803 and its sixteen-day fan, the three investments (p0805) and the headline (p0806). p0808 now carries the reason alone and was spoken new: "Random swings don't add up day by day. They grow with the square root of time. Stack the days into a square, …". Under its first two sentences the chart's first step plays, close up: four days the same way reach 4%, one turns, the path ends at 2% (CANCEL). The reviewers asked for it: without it nothing shows why the days do not add up. Then the first four days arrive one by one under a close camera. `rule16.js` and `END16` still hold the removed drawings' channels; nothing keys them.
- **The ending lost p0704** (11 s). p0702 stays: it drives the ORDINARY DAYS / EXTREME CRASHES sheets.
- **The counts slip's header** (THE BELL EXPECTS / THE DOW HAD) is larger (`edges.js`).
- **Music:** a new cue `m-open` (the explain track's unused tail, from 211 s) plays under the game; `m-hook` now starts on the crash (19.6 s, fixed times, no scene anchor: move both cues if the opening's length changes); `m-close` starts 20.7 s into its file so its own ending still falls on the video's end.
- **Not done:** the digit wall and 24.6σ stay in `the-edges`. The opening already shows the bell card and the 13.8 BN YEARS mark, and the wall is this episode's reveal.
- **Reviewers' round** (two, on frame sheets): applied the late answer, the unlabelled charts, the missing reason in the Rule of 16 and its bare stretch. Left: the cream half beside the crash sheet stays empty until the bell card (as published), the two universe figures on the crash page (2.7 billion years on the note, 13.8 bn on the mark), and a coin beside the bell card on "like that coin".
