# Episode 1 v3.1 · making it lively (plan, 2026-11-29)

The creator's notes on v3: questions should be rhetorical (answered at once, no pause to think), and the video should be
more lively: "not just charting". References: the creator's two style boards (alabaster editorial, glossy cobalt sphere,
gradient dot plots; and the lively one: a crowd of figurines forming the bell, ball bearings around a target for σ, a
callout on the key point, many shapes funnelling into one bell) and 3Blue1Brown's "But what is the Central Limit
Theorem?" (studied frame by frame: a Galton board; one peg zoomed with −1/+1 · 50%; one ball followed through every peg
with each bounce tagged and a running tally "+1 +1 −1 −1 +1 = 1"; a few more balls; then a rain; tubes fill; the curve laid
over the tubes).

## Done in v3.1 (all scenes)
- Rhetorical questions: "Which one is the market? It's the one on the right." · "Hard to tell them apart? You're in good
  company." · "So what shape do all 2,528 of them make?" · "So how wide is each pile? Let's put a number on it." · "Take five
  days…" · "…So how many did the Dow have? Twenty." The five think-pauses are gone (p0103, p0304, p0502, p0505, p0703).
  Kept: the sting (p0107), the two rains (p0306, p0403) and the beat after "impossible" (p0807). Voice 8:00.

## The approach
1. **Things, not charts.** Every number belongs to an object that behaves: a day is a ball, the coin model is a board of
   pegs, a market day is a crowd nudging a price, σ is a ring on a target. Charts are what the objects leave behind.
2. **One, then a few, then all** (3Blue1Brown's order): zoom on one unit event, follow one instance all the way with a
   running tally, repeat it fast, then let thousands go; the aggregate emerges on screen, then gets its name.
3. **Show, then name.** The bell is seen forming in the tubes before the words "bell curve"; σ is seen as a spread before
   its formula.
4. **The same props come back.** The board, the balls, the tubes, the crowd and the target recur, so later scenes pay off
   earlier ones (the crowd that nudged at random in SC 04 runs one way in SC 09).
5. **Look:** the alabaster editorial board with depth: glossy balls (cobalt = the coin/model, warm steel = the Dow's real
   days), glass tubes, brass pegs with soft shadows, soft background discs; crimson stays for loss and the tail.

## Pilot: SC 03 · histogram and SC 04 · coin pile (built first, for review)

| Line | On screen |
|---|---|
| p0301 ruler of returns, bins half a percent wide | The return axis draws; glass tubes rise from it, one per half percent; losses tinted left, gains right. |
| p0302 plus 0.3% drops into its bin; minus 0.8%; the next, and the next | Each day's tile turns into a warm steel ball and falls into its tube with a small bounce; its value rides on it. |
| p0303 what shape do all 2,528 of them make? | The strip hovers over the tubes like a hopper; a counter 4 / 2,528. |
| p0305–p0306 here they come (rain) | The strip pours: balls stream into the tubes, the tubes fill with stacked balls, the counter runs to 2,528. |
| p0307 tall crowd in the middle … edges, almost nothing | The middle tubes glow; a loupe at the edges finds a few lonely balls. |
| p0308 histogram; middle just right of zero; +0.04% a day; the Dow nearly tripled | The μ line; a magnifier on 0 → +0.04%; 820 → 2,247 as a small rising price beside it. |
| p0309 now the same picture for the coin | The Dow's tubes slide right and shrink. |
| p0401 one flip can only land in two places | Camera in close on one brass peg: a cobalt ball hits it and goes left (−0.2%) or right (+0.2%), 50% each. |
| p0401 twenty flips, each nudging up or down by a fifth of a percent, added up | The board grows to 20 rows; one ball falls through all 20, each bounce tagged ±0.2, a tally above it adding up (+0.2 −0.2 +0.2 … = +0.4%); it drops into its tube. |
| p0402 ten years of coin days; let them fall | Three more balls, faster, each tally flashing; then the hopper opens. |
| p0403 (rain) | 2,528 cobalt balls cascade through the pegs; the coin's tubes fill. |
| p0404 the same shape. why? | The coin's tubes beside the Dow's: the same outline over both. |
| p0405 each day a total of many small pushes … close to this shape, almost whatever the pushes are | One ball's path lights up: its 20 pushes add into its place; CENTRAL LIMIT THEOREM small. |
| p0406 thousands of buyers and sellers each nudging the price | A crowd of small figures under the Dow's tubes, each pushing a price ball left or right at random; "and it does": the outline matches. |
| p0407 independent: none knows what the others did | Each figure's push flips on its own clock, out of step with its neighbours; INDEPENDENT. |
| p0408 the bell curve; two numbers: middle, width | The cobalt bell lifts off the coin's tubes; MIDDLE and HOW WIDE? handles. |

## The rest, once the pilot is agreed (one line each)
- SC 01 · guess: the two charts drawn by a cobalt ball rolling along each line (the coin's ball visibly flipping at each step).
- SC 02 · daily returns: prices become balls of different sizes (points) that shrink to the same size once they are percents.
- SC 05 · standard deviation: five balls on a rail around their average; the distances as strings that cancel; squares as tiles; σ then shown as a ring on a target (the creator's ball-bearing reference) holding two days in three.
- SC 06 · bell curve: the bell as a ruler of rings on that target; balls landing beyond each ring, with the waits.
- SC 07 · the edges: the Dow's 2,528 balls thrown at the target; count the ones past the 3σ, 4σ, 5σ rings against the bell's ghosts.
- SC 08 · off the ruler: Monday's ball lands so far out that the camera pulls back ring after ring to find it, 24.6 rings out.
- SC 09 · fat tails: the crowd from SC 04 stops nudging at random and runs one way; the Galton board's pegs tilt together and a ball shoots off the board.
- SC 10 · the answer: the two boards side by side, the coin's and the market's, then the fact sheet.

## Pilot as built (2026-11-29), after two frame reviews
- New parts: `galton` (the board: pegs, hopper, featured balls with ±0.2 tags, the ONE COIN DAY tally, the rain with a
  COIN DAYS LANDED count, a lit path with its flips as one line, a braid of thirty paths, the lone path where all twenty
  agree), `crowd` (lit figurines; a rail of one day's return with a steel price ball they tap one push at a time, which then
  rolls into its Dow tube; a herd channel for SC 09), `funnel` (three odd pushes into one bell). The look gained
  `ball`, `tube`, `ballStack`, `peg`, `figure`; `histogram` and `coindays` draw glass tubes of whole balls (`tubes`), so
  every pile from SC 03 to SC 09 now looks the same.
- SC 03: push-in on the first days; dotted leaders from the four tiles to their places on the ruler; each day falls as a
  ball carrying its value; the rain; edge slips with the lone days beyond ±3%; the coin's axis waits at the left at the end.
- SC 04: close on the top peg (one flip, two places); the board grows to twenty rows; one ball followed down the first rows,
  then the whole board with the tally; three more; the rain (p0403 is now 4.5 s); the Dow's outline (×0.8 for 0.4% tubes)
  slides onto the coin's: the same shape; the why (path, braid, lone path, funnel); the crowd and the price ball; the coin's
  outline slides onto the Dow's: and it does; independent; the bell with handles that move it.
