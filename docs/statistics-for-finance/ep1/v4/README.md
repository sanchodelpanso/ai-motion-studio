# Episode 1, redone (v4) · Is the Stock Market Random?

2026-12-01. Board `sff-1-is-the-stock-market-random-v4`: the creator's seven-scene script ("an investigation instead of a lecture") staged against their 28 reference frames ([refs/](refs/), `sheet-1.png` … `sheet-7.png`, single frames `1a.jpg` … `7d.jpg`). The earlier board `sff-1-is-the-stock-market-random` (v3.2) is untouched.

Voiced 8:02 (voicestudio, voxcpm2). Seven takes, one a scene, all 2D on the "desk" look; every cut carries the previous scene's end state.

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
- One light for the whole video (shadows fall down-right), also where a reference lights from the other side.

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
