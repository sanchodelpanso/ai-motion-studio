# Episode 3 · How Two Risky Stocks Make a Safer One · full plan

Script v2, 2026-12-03: the first draft (2026-12-01) revised to the finished form of episodes 1 and 2 ([episode 2's plan](../ep2/plan.md)), then **voiced, built and staged the same day**. There were no keyframes from the creator for this episode: the staging is mine, in episode 1's paper world. Board `sff-3-why-diversification-works` carries the nine scenes and plays the `@collage` take in every one; the tables under Structure and Narration are filled from it. See [Build record](#build-record). It follows the [series plan](../series-plan.md).

## Art direction

Episode 1's, as it plays (board `sff-1-is-the-stock-market-random-v4`, look `paper-desk`) and as episode 2 carried it. Nothing here is a new look; a new picture is a new part drawn with the series' helpers.

- **ONE WORLD.** Everything lies on the one paper desk; each scene opens on the previous scene's end state; things slide off and in, the camera travels along the desk. Seen **from straight above**. Two mild tilts, both while something leaves the desk: the two coins in the air (scene 2, as in episode 2) and the thirty own pieces lifting off the square (scene 6). The second is new and is listed under [Decisions](#decisions-for-the-creator).
- **ONE LIGHT.** One diagonal band of sun from the upper right, shadows down-left; only its place and width change.
- **KINDS OF THING.** *Built:* the pewter coin, matte paper squares (one a day, one a stock), warm stone strips, the wooden rule (also laid through the cloud as beta's ruler), cut card, pinned tags and cards, the paper `√` key and its slips. *Printed:* the fact sheet, newsprint clippings, the first page of the 1952 paper. *Drawn:* ink paths, the marker hand for sums, loops, ticks and arrows; chalk on the black sheet.
- **ONE NAME EACH.** *Swing* for volatility from start to finish; *own piece* and *shared piece* for the two kinds of piece in the square; *the floor* for what no number of stocks removes; *the wooden rule*; *warm stone strips*.
- **COLOURS: only episode 1's** (audit: no colour in the episode's code that episode 1 does not use). A gain is blue, a loss is red, no green. Deep cobalt only for the average and the model: the dashed average under the paths, the floor line, the arc and figure of beta, the hand's loops and sums. A day that cancelled is bare card.
- **Dark** only as the black torn sheet lying on the desk, reached by sliding: 2008 in the hook, the chalk square (scene 5), the two years (scene 7), the next episode's card and the sign-off. On it: chalk, lit crimson only for the tax on growth, pale blue for the mix's side.
- **The fact sheet enters clean:** the same seven rows as in episodes 1 and 2 (15.8%, 9.4%, 8.2%, 0.92, 0.54, −34.2%, −2.3%); only this episode's marks go on it.
- **Motion:** nothing still for 2 s; each picture below lists its events on the words that trigger them. Captions never repeat the narration: numbers, labels, the names of terms and the serif headings stay.

## The episode in one paragraph

Two stocks that each swing 20% a year make a half-and-half mix that swings 14, on the same average return, for nothing. Returns average; swings don't, because on the days the two disagree their halves cancel. With two coin stocks that is two days in four, and since volatility squares each day's move, half the days leaves 71% of the swing, not half. Correlation counts how much more often the two agree than disagree, and already at zero 29% of the swing is gone. Markowitz's whole sum is one square: a stock's own piece counts in full, a shared piece only as far as the correlation, and the side of what is left is the mix's swing. Cut the square 30 × 30 and the own pieces all but vanish while the 870 shared ones stay: the swing falls to a floor, the square root of the correlation. The twist: that correlation is a habit of ordinary years. In 2000 seven kinds of stocks ended 45 points apart; in 2008 all seven fell 29 to 43%. The part no mix removes has its own number on the fact sheet: beta.

**One mechanism:** swings cancel only on the days the two disagree. **One twist:** in a crash correlations go to one, and the square is whole again. **One formula:** the square of the mix (own pieces + correlation × shared pieces). **Three tools:** multiply by beta · ask how it moves with the rest · find the floor.

## What changed against the first draft

| First draft (2026-12-01) | As built |
|---|---|
| Ten scenes; Markowitz a scene of his own | Nine: his 1952 paper is the opening beat of the square (20 s) |
| Hook: 20 + 20 = 14, then 2008 | The same, and the fact sheet's fourth row is marked with a `?` as the stake; first real content at 0:29.8 |
| Correlations at 0, +0.2, −0.4, +0.9 | 0, +0.2, +1, −1 only; "say plus 0.2" is called an example |
| The square explains the swing | It also pays off episode 2: a smaller swing is a smaller tax on growth, 2.0 against 1.2 points a year |
| "Thirty stocks keep 95% at 0.9" | Dropped: the floor is a pressed `√` key (0.2 → 0.45, 0.25 → 0.50, 0.5 → 0.71), and a 31st strip no shorter than the 30th |
| The twist as figures | The tag `CORRELATION 0.2` loses a pin: a habit, not a law; then the two real years |
| Beta in 40 s, with 0.90² = 0.81 | A scene: own part and shared part, a ruler through the cloud of days, 1 · 1.5 · 0.5 · 0.92, a −10% day, the sum 0.90 × 15.8 ÷ 15.5 |
| Ended on the sheet being stamped | The series' ending: three tools used on the sheet, the video's line, the next row down as the next episode, thanks, subscribe, 5 s of silence |
| 1,177 words, about 8:18 | 1,431 words, 9:03 on the board |

## Numbers, locked

All by calculation; the two years are read from Callan's table ([data/callan-index-returns-2000-2008.csv](data/callan-index-returns-2000-2008.csv)).

| What | Number |
|---|---|
| The hook | 20% and 20% make 14%; 20 − 14 = 6 points, for `$0` |
| One day | A +2%, B −1%: half of each, +1 and −½, so +½% |
| The average | 10% a year each, so the mix earns 10% |
| Coin stocks | four kinds of day, equally likely; the mix moves on 2 of 4 |
| A hundred days at correlation 0 | 25 both up, 25 both down, 50 flat |
| Average square | stock 100 ÷ 100 = 1, root 1; mix 50 ÷ 100 = ½, root 0.71; 71% × 20% = 14% |
| Correlation of coin stocks | agree − disagree: 50 − 50 = 0 · 60 − 40 = +0.2 · 100 − 0 = +1 · 0 − 100 = −1 |
| Swing the mix keeps, √((1 + correlation) ÷ 2) | +1: 100% (20%) · +0.2: 77% (15.5%) · 0: 71% (14.1%, 29% off) · −1: 0 |
| The square | sides 10 + 10; four pieces of 100; 200 + correlation × 200; side 20, 14.1, 15.5 |
| The tax on growth, swing² ÷ 2 | 20%: 2.0 points a year · 15.5%: 1.2; 10 − 2.0 = 8.0%, 10 − 1.2 = 8.8% |
| Thirty stocks | 30 × 30 = 900 pieces: 30 own, 870 shared |
| n stocks at 0.2, √(1 ÷ n + (1 − 1 ÷ n) × 0.2) | 1: 100% · 2: 77% · 30: 48% (47.6) · 31: 47.5 · 100: 46% · 1,000: 45% |
| The floor, √correlation | 0.2 → 0.45 · 0.25 → 0.50 · 0.5 → 0.71 · 1 → 1 |
| 2000, seven kinds of stocks | −22.43, −22.08, −14.17, −9.11, −3.02, +6.08, +22.83: 45 points apart |
| 2008, the same seven, same order | −38.54, −34.92, −43.38, −37.00, −33.79, −39.22, −28.92; bonds +5.24 |
| Beta | 1 · 1.5 · 0.5 · 0.92; a −10% day: about −9.2%; 0.90 × 15.8 ÷ 15.5 = 0.92 |
| Tool 1 | 0.92 × −20% = −18.4%, said as "around 18" |
| The next row | Sharpe ratio 0.54 |

## Structure

| # | Scene id | The question it answers | Time |
|---|---|---|---|
| 1 | `the-puzzle` | Where did the risk go, and when does it come back? | 0:00–0:29 |
| 2 | `one-day` | Why does the average stay and the swing not? | 0:29–1:25 |
| 3 | `a-hundred-days` | Half the days cancel: why is 71% left, not half? | 1:25–2:16 |
| 4 | `in-step` | What if the two share their news? | 2:16–3:22 |
| 5 | `the-square` | Is there one picture for all of it? | 3:22–4:37 |
| 6 | `thirty-stocks` | Why stop at two? | 4:37–5:46 |
| 7 | `the-crash` | Is that 0.2 a law? | 5:46–6:45 |
| 8 | `beta` | How do I measure the part no mix removes? | 6:45–7:47 |
| 9 | `fact-sheet-beta` | What do I do with the number on my sheet? | 7:47–9:03 |

1,431 words, 9:03 on the board with the voice at 1×. One, then a few, then all: one day, a hundred days, thirty stocks. A new mechanism in every scene: paths (1), blocks cut in half and coins (2), a hundred squares sorted and pressed (3), two rows and a rider on the rule (4), a chalk square in four (5), a square cut 30 × 30 and strips falling to a floor (6), seven squares on a chalk scale (7), a cloud with a ruler through it (8), the three tools worked beside the sheet (9).

## Title, thumbnail, first 30 seconds

**Title.** "How Two Risky Stocks Make a Safer One" (on the board and the title page). A second for a test: "The Only Free Lunch in Finance (and When It Vanishes)".

**Thumbnail.** Not made. Three ideas, each a bold claim lettered by the image model as usual:

- **A.** Two black jagged paths and a calmer blue one between them; `20% + 20% = 14%`, the 14 in blue.
- **B.** The chalk square with its two shared pieces hatched; `RISK THAT VANISHES` over `(UNTIL 2008)`.
- **C.** Seven red squares hanging under one line; `2008: NOWHERE TO HIDE`.

**First 30 seconds** are scene 1: the sum in the first seven seconds, what it did not cost by 0:14, 2008 by 0:22, the row on the fact sheet by 0:28, the title page, first real content at 0:29.8. The hook's three promises are paid at 2:14 (the 14), from 5:46 (why nothing cancelled in 2008) and from 6:45 (what the row measures).

## Narration and pictures

Each picture lists its events on the words that trigger them. *Italics* are the words an event lands on.

### 1 · the-puzzle (hook)

Sound off, the viewer learns: 20 and 20 make 14 on the same average, for $0; in 2008 seven kinds of stocks all fell; one row of the fact sheet is marked with a question.

| Line | Words | Picture |
|---|---|---|
| p0101 | Take two stocks. Each one swings 20% a year. Put half your money in each, and the mix swings 14. | A torn white sheet. Two ink paths, `A` and `B`, draw themselves across it, a bracket and `20%` at the end of each, one dashed cobalt average under both. On *half your money* a third path, the mix, runs between them, visibly calmer: `MIX 14%`. |
| p0102 | Neither stock got any safer, and the average return didn't drop. Six points of swing are simply gone, for free. | On *any safer* a double stroke goes under each `20%`; on *the average return* a small cobalt ball rolls the length of the dashed line, which has not moved. On *six points* the sum is written in the hand, `20 − 14 = 6`; on *for free* a paper price tag: `$0`. |
| p0103 | Then came two thousand eight. Seven kinds of stocks, all at once, fell 29 to 43%. Nothing cancelled. And one row on this fund's fact sheet measures exactly that: the risk no mix can remove. | The paths slide off left as the black torn sheet slides in: `2008`, `SEVEN KINDS OF STOCKS`. Seven paper squares land on the chalk zero line, their names under them, and fall below it to scale, `−29%` … `−43%`, the best and the worst picked out; `0 UP · 7 DOWN`. On *and one row* the black sheet slides off and the fund's fact sheet slides in: the fourth row lit, the others dimmed, `0.92` looped, an arrow and a `?` beside it. |
| p0104 | *no voice* | The title page as in episodes 1 and 2: the sheet slides off, the cobalt ribbon sweeps in from the lower left, the sphere rolls to rest at the lower right, `How Two Risky Stocks Make a Safer One`, STATISTICS FOR FINANCE. |

### 2 · one-day

One unit event: on a single day the mix gets half of each move, so returns average. With two coin stocks there are four kinds of day, and on two of them the halves cancel.

| Line | Words | Picture |
|---|---|---|
| p0201 | Start with one day. Stock A goes up 2%. Stock B goes down 1. You hold half of each, so you get half of each move: plus 1, and minus a half. Your day is up half a percent. | A ruled card slides in, its line at `0`. On *up 2%* a blue paper block rises from the line under `A`; on *down 1* a red one hangs below it under `B`. On *half of each* both are cut in half; the halves are carried to the mix's place, where the red half takes its bite out of the blue: `+½%`. |
| p0202 | So returns simply average. If each stock earns 10% a year, the mix earns 10. That's why nothing came off the average. | A loop goes round the `+½%`. Three slips slide in under the card, `10% A YEAR` each: A's, B's, then the mix's. On *nothing came off* one dashed cobalt line runs under all three. |
| p0203 | Swings don't work that way. To see why, make the stocks as simple as they can be. Every day, each one flips its own coin. Heads, it's up 1%. Tails, it's down 1. | The card slides off. Two pewter coins drop onto the desk under the tags `A` and `B`, an ink line below each. On *flips its own coin* the camera tilts low and both are tossed. On *heads* a blue paper square stands on A's line, `+1%`; on *tails* a red one hangs under B's, `−1%`. |
| p0204 | Two coins, so four kinds of day. Both up: the mix is up 1. Both down: it's down 1. But one up and one down, either way round, and the two halves cancel. The mix doesn't move. | The coins leave; four day cards are dealt in a row, `A` and `B` on top of each, `MIX` below. Both up: the two half squares make a whole blue one, `+1%`. Both down: a red one, `−1%`. On *one up and one down* the halves on the last two cards meet; on *cancel* they fold flat, and a `0` is left on each. |
| p0205 | On those days each stock still swung its full 1%, and you felt nothing. That's where the risk goes: into the days the two disagree. | On *each stock still swung* the stocks' own squares on the two cancelling cards lift; on *felt nothing* a loop goes round each `0`. On *that's where* the two agreeing cards step back, and a brace gathers the other two: `2 DAYS IN 4`. |

### 3 · a-hundred-days

One, a few, all: a hundred days. Half of them are flat, yet the swing is not halved, because swing is the side of the average square: the root of a half is 0.71. Pays off the hook's 14.

| Line | Words | Picture |
|---|---|---|
| p0301 | Now run a hundred days. Two coins that know nothing about each other agree about half the time. So, roughly: 25 days both up, 25 both down, and 50 where they disagree and the mix stays flat. | Two coins flip at the top while a hundred paper squares are dealt out below, one a day. On *roughly* they sort into three groups, a pair of small coins over each: 25 blue (both up), 25 red (both down), and 50 pale flat ones (the days they disagreed); `25`, `25`, `50` in the hand under them. On *stays flat* a ripple runs through the fifty. |
| p0302 | Half the days, flat. So is the swing cut in half? No, because the days that are left are still full size. And volatility squares each day's move, averages the squares, then takes the square root. | On *cut in half* a sum is written over the flat days, `20% → 10% ?`, and struck out on *No*; on *flat* the ripple runs through the fifty again. The camera comes closer, straight down: the days that moved lift in a wave, still whole squares; `1%` along a red one, `0%` along a flat one; `1² = 1`, `0² = 0` in the hand. |
| p0303 | For one stock, every day is a 1. The squares average 1, and the root is 1. For the mix, half the days are a 1 and half are a zero. The squares average one half, and the square root of a half is 0.71. | A printed mat of a hundred cells slides in with the wooden rule along its foot, and every day flies to its cell. For one stock all hundred cells are full: a stroke along the foot to `1`. For the mix the fifty flat days leave; the half that is left is pressed into one warm stone square, and its side on the rule gets a tab: `0.71`. Beside the mat, `ONE STOCK` and `MIX` with their sums: `100 ÷ 100 = 1`, `√1 = 1`, `50 ÷ 100 = ½`, `√½ = 0.71`. |
| p0304 | So the mix keeps 71% of the swing. 71% of 20 is 14. There's the number we started with. | The sums fade. In the hand: `71%`, `× 20%`, `= 14%`, the 14 looped. On *the number we started with* the hook's three paths slide in small beside it, the mix's `14%` among them. |

### 4 · in-step

First tool. Correlation as a count the viewer can do: the share of days agreeing minus the share disagreeing. The surprise: zero already takes 29% off.

| Line | Words | Picture |
|---|---|---|
| p0401 | Real stocks aren't two separate coins. They share an economy, interest rates, the same headlines. So they agree more often than half the time, and there's a number for how often. It's called correlation. | The two coins lie side by side. Three clippings land between them, one on each of *economy*, *interest rates*, *headlines*, and each one tips both coins the same way. On *more often than half* the coins give way to a hundred days as two rows of thin paper squares, `A` over `B`, a divider between the days they agree and the days they disagree, and the divider slides right. The wooden rule comes in above, `−1` to `+1`, a dark rider on it; the heading, in the serif: `Correlation`. |
| p0402 | For our coin stocks, it's the share of days they agree minus the share they disagree. 50 against 50: zero. 60 against 40: plus 0.2. Agree every day: plus one. Disagree every day: minus one. | The sum is written under the rows as it is said: `50% − 50% = 0`, then `60% − 40% = +0.2`; on *agree every day* `100% − 0% = +1`, on *disagree every day* `0% − 100% = −1`. Rider, divider and sum move together. |
| p0403 | At plus one, nothing ever cancels, and the mix swings the full 20. At minus one, everything cancels, and it doesn't swing at all. Real stocks live in between. | A warm stone strip slides in under the rows, tagged `MIX`. At `+1` it is full, `20%`, and the figure is looped. The rider slides to `−1` and the strip empties: `0%`. On *in between* the rider comes back to a little above zero. |
| p0404 | Now look at zero again. Those two stocks aren't opposites. They just ignore each other, and that alone took 29% off the swing. You don't need things that move against each other. You need things that don't move together. | The rider at `0`: `50% − 50% = 0`. On *ignore each other* the two rows shuffle into no order at all. On *took 29%* the missing end of the strip is hatched and braced: `−29%`, the strip at `14.1%`. On *aren't opposites* a red stroke goes through the rule's `−1`; on *against each other* a second stroke crosses it. On *don't move together* its `0` is looped, and the shuffled days hop one after another, never together. |
| p0405 | Two stocks in the same market often sit a little above zero. Say plus 0.2: sixty days agreeing, forty not. The mix then keeps 77% of the swing, fifteen and a half instead of twenty. | The rider goes to `+0.2`: `60% − 40% = +0.2`. On *sixty days agreeing* a hop runs along the sixty, on *forty not* along the forty. The strip grows to `15.5%`, with `77%` on it; on *fifteen and a half* the figure is looped, the dashed outline of the full `20%` beside it. |

### 5 · the-square

The one formula as a picture: own pieces count in full, shared pieces as far as the correlation, and the side of what counts is the mix's swing. Then why less swing is also more growth.

| Line | Words | Picture |
|---|---|---|
| p0501 | In nineteen fifty-two, a twenty-four-year-old student named Harry Markowitz put this into fifteen pages that later won him a Nobel Prize. His whole sum fits in one square. | The first page of the paper lies on the desk: `The Journal of Finance · March 1952`, `PORTFOLIO SELECTION`, `Harry Markowitz`. A card is pinned beside it on *twenty-four*: `AGE 24`; a slip on its corner on *fifteen pages*: `pp. 77–91`; a card on *Nobel*: `1990 · NOBEL PRIZE IN ECONOMICS`. On *one square* page and cards slide off left as the black torn sheet slides in, a dashed chalk outline on it where the square will stand. |
| p0502 | Half your money is in each stock, so each brings half its swing: 10 and 10. Lay them end to end and build a square on that side. It splits into four pieces. Two are a stock with itself. Two are one stock with the other. | Chalk on the black sheet; the dashed outline goes as two strips arrive, `A 20%` and `B 20%`; on *half its swing* each is halved, `10%`; on *end to end* they are laid in one line, and a square is built on that side. A cross splits it in four: the two own pieces fill solid, `A × A` and `B × B`; the two shared ones are only hatched, `A × B`. |
| p0503 | A stock's own piece always counts in full. A shared piece counts only as far as the two move together: you multiply it by the correlation. Gather what's left into one square, and its side is the swing of your mix. | On *counts in full* each own piece is chalked in solid and a tick lands on it. On *only as far as* the shared pieces fill half way, and `CORRELATION 0.5` is written beside the square. On *gather* everything that counts is carried along an arrow into one square inside a dashed outline, `MIX`; a bracket under its side with the figure. |
| p0504 | Correlation one: all four pieces count, and the side is the full 20. Correlation zero: the shared pieces are gone, half the square is left, and its side is 14. At plus 0.2, a fifth of each shared piece comes back, and the side is fifteen and a half. | Correlation `1`: all four pieces full, the gathered square fills the dashed one, its lower side is traced in pale blue: `20%`. `0`: the shared pieces empty; the lost part of the dashed square is hatched, the side is traced again: `14.1%`. `0.2`: the figure is written as it is said, then a fifth of each shared piece comes back: `15.5%`. |
| p0505 | And a smaller swing isn't only a calmer ride. Ups and downs are a hidden tax on growth: square the swing and halve it. At 20%, that's 2 points a year. At fifteen and a half, 1.2. The mix is calmer than its parts, and it grows faster. | The square fades, and in its place two chalk squares stand on one base line, their sides `20%` and `15.5%`; a small chalk path zigzags and ends a little under its dashed start. On *halve it* the upper half of each square is hatched away and the lower half lit crimson: `−2.0` and `−1.2` `POINTS A YEAR`. Under them: `10% − 2.0 = 8.0% A YEAR` and `10% − 1.2 = 8.8% A YEAR`, the second underlined on *faster*. |

### 6 · thirty-stocks

Second tool. More stocks wipe out only the own pieces, so the swing falls to a floor: the square root of the correlation.

| Line | Words | Picture |
|---|---|---|
| p0601 | So why stop at two? Spread your money over thirty stocks, and the square has thirty parts on each side. Nine hundred pieces. Only thirty are a stock with itself. The other 870 are shared. | A square of paper pieces on the desk, 2 × 2. On *thirty stocks* it is cut finer and finer, to 30 × 30, the diagonal a shade darker. In the hand beside it: `30 × 30 = 900`. On *only thirty* the camera goes low along the desk and the diagonal lifts; the legend: `30 OWN`, `870 SHARED`. |
| p0602 | The own pieces are each company's private luck: a factory fire, a lawsuit, a great quarter. Split thirty ways, they all but vanish. The shared pieces are what every stock has in common, and more stocks of the same kind can't cancel that. | Three clippings land at the left, each tied to an own piece: `PLANT FIRE HALTS OUTPUT`, `LAWSUIT FILED`, `A RECORD QUARTER`. On *split thirty ways* the thirty own pieces fly out of the square into one small block, which all but vanishes. On *shared* a loop goes round `870 SHARED`, and a slow swell runs through the field that is left. |
| p0603 | So the swing falls fast, and then it stops. At a correlation of 0.2, two stocks keep 77%. Thirty keep 48. A hundred, 46. A thousand, 45. | The square slides off; the wooden rule slides in, marked `1`, `2`, `30`, `100`, `1,000` `STOCKS`. Warm stone strips stand up on it as they are said: `100%`, `77%`, `48%`, `46%`, `45%`, a pencil curve dropping along their tops. On *stops* a dashed cobalt floor runs through them; the tag `CORRELATION 0.2` is pinned above on two pins. |
| p0604 | That floor has a shortcut: the square root of the correlation. The root of 0.2 is 0.45. However many stocks you add, 45% of the swing stays. | A paper key with `√` slides in at the right, and a cobalt arrow runs from the tag to the key. The key is pressed and gives a slip: `0.2 → 0.45`. On *however many* the floor line runs on past the last strip, and cobalt hatching covers every strip below the floor. |
| p0605 | It works for any pile of similar things. Correlation 0.25: half the swing stays. Correlation 0.5: 71%. And after the first thirty or so, one more stock buys you almost nothing. | Three tags are pinned along the top: `TECH STOCKS`, `RENTAL FLATS`, `SMALL LOANS`. The key is pressed twice more: `0.25 → 0.50`, `0.5 → 0.71`. On *one more stock* a 31st strip stands up beside the 30th: `47.6%` and `47.5%`. |

### 7 · the-crash

The twist, on real years: the correlation is a habit of ordinary years. 2000: 45 points apart. 2008: all seven down. Only something that falls for another reason held.

| Line | Words | Picture |
|---|---|---|
| p0701 | There's a catch, and it's a big one. That 0.2 isn't a law. It's a habit, measured in ordinary years. | The three pile tags go, and the camera comes close on the tag `CORRELATION 0.2`. On *isn't a law* its right pin lets go and falls to the desk; the tag swings down from the left pin and settles, hanging. On *ordinary years* the strips slide off left and the black torn sheet slides in. |
| p0702 | Take two thousand, the year the dot-com bubble burst. Seven kinds of stocks: small companies and large, cheap ones and fast growers, American and foreign. The best gained 23%. The worst lost 22. Forty-five points apart, so spreading your money worked. | `2000`, `SEVEN KINDS OF STOCKS`, a chalk scale from `+20%` to `−40%`. Seven paper squares land on the zero line, their names under them, and spread to where the year left them: `+23%` at the top, `−22%` at the bottom, picked out. A chalk bracket spans them: `45 POINTS`; on *worked* a chalk tick. |
| p0703 | Two thousand eight, the same seven. The best one lost 29%. The worst lost 43. Not one of them went up, so nothing cancelled. | The year turns to `2008`; bracket and tick go. The same seven fall, every one below the line, all red: `−29%` the best, `−43%` the worst, picked out. On *not one* a line of chalk: `0 UP · 7 DOWN`. |
| p0704 | In a panic, people sell what they can, not what they'd like to, and everything falls together. There's an old market saying for it: in a crisis, correlations go to one. And at one, the square is whole again. | Close on the seven: on *sell what they can* and again on *falls together* all seven shudder as one. Back out: a small chalk square in four is drawn at the right, its shared pieces a fifth full; on *go to one* they fill, the figure under it running from `0.2` to `1`; on *whole again* its cross goes, the four pieces become one, and a heavy chalk outline is traced round it. |
| p0705 | What held up that year wasn't another kind of stock. It was bonds, up 5%. Protection comes from owning things that fall for different reasons, not more things that fall for the same one. | On *another kind of stock* the seven shudder once more. The zero line runs on to the right and one blue square rises above it: `BONDS`, `+5%`; on *protection* a chalk loop goes round it. On *the same one* one chalk bracket gathers all seven names, and the seven shudder together. |

### 8 · beta

Third tool. The part no mix removes gets its number: beta, how steep a ruler lies through the cloud of days.

| Line | Words | Picture |
|---|---|---|
| p0801 | So every stock's swing has two parts. One is its own, and a mix can cancel it. The other it shares with the whole market, and no mix cancels that. So that's the part worth measuring, and its measure is called beta. | One long strip on the desk: `ONE STOCK'S SWING`. On *two parts* it splits in two. On *its own* the left piece is named `ITS OWN`; on *cancel it* it is struck out and folds away. On *shares with the whole market* the right piece is named `SHARED WITH THE MARKET`; on *no mix cancels* two pins go into it. On *worth measuring* the wooden rule is laid along it, and the name is set over it in the serif: `Beta`. |
| p0802 | Beta answers one question. When the market moves 1%, how far does this fund move? Take every day, the market's move against the fund's, and lay a ruler through the cloud. Beta is how steep it lies. | The pieces slide off; a torn sheet of squared paper slides in, `THE MARKET'S DAY` across, `THE FUND'S DAY` up. On *moves 1%* a dashed cobalt line rises from `+1%` and a `?` asks how far. On *every day* 140 small paper squares land, one a day, blue up and to the right, red down and to the left. On *a ruler* a wooden slat is laid through the cloud; a cobalt arc marks how steep it lies. |
| p0803 | A beta of one: the fund moves as far as the market. One and a half: half as far again, up and down. A half: half as far. | At the right, in the serif: `Beta`, and its figure. `1`: the slat at 45°, and two strips stand on a small base, `MARKET +1%`, `FUND +1%`. `1.5`: the slat steeper, the fund's strip half as tall again, `+1.5%`; on *up and down* both strips turn over into a down day, red, `−1%` and `−1.5%`, and back. `0.5`: the slat flatter, the fund's strip half as tall. |
| p0804 | This fund's beta is 0.92. On a day the market drops 10%, expect it to drop about 9.2. Not exactly: its own part still scatters around the ruler. | The slat settles at `0.92`. On *drops 10%* the market's strip turns red and hangs below the base, `−10%`; the fund's follows, a little shorter: `−9.2%`. On *not exactly* the fund's strip wavers; on *scatters* short pencil sticks join the days that lie off the slat to it. |
| p0805 | And it's made of things you now know: how closely the fund follows the market, a correlation of 0.9, times the size of its swing next to the market's, 15.8 against 15.5. | The camera goes to the paper's upper left corner, where the sum is written in the hand as it is said: `CORRELATION 0.90`, then `×` under `FUND`, `÷` under `MARKET`, `15.8`, `15.5`, and below, `= 0.92`. A slow ripple runs through the cloud on *follows the market*. |

### 9 · fact-sheet-beta

The three tools used on the viewer's own page, the video's line, the next row down as the next episode, and the sign-off.

| Line | Words | Picture |
|---|---|---|
| p0901 | So, back to the fact sheet. Fourth row: beta to the market, 0.92. Three things to do with it. | The fund's fact sheet slides in. The fourth row is lit, the others dimmed, `0.92` looped. On *three things* the camera pulls out and a ruled card is pinned under the sheet's right edge. |
| p0902 | One: multiply. Whatever the market does, expect about 0.92 of it. Market down 20, this fund down around 18. | On the card: `1   MULTIPLY`. An arrow runs from the looped `0.92` up to the free desk at the right, where a dashed box is drawn for the market's move, `MARKET`. In the hand: `0.92 ×`, then, in the box, `−20%`, and below, large and red, `= −18%`. A tick on the card. |
| p0903 | Two: before you add anything to what you own, don't ask how risky it is alone. Ask how it moves with the rest. Two things that ignore each other keep only 71% of the swing. | The sum goes. `2   IN THE MIX?`. A warm stone strip slides in on *what you own*; on *alone* it is named: `ALONE 100%`. A second strip under it: `IN THE MIX`. On *ignore each other* a tag: `CORRELATION 0`. On *71%* the second strip is cut to 71%, the rest hatched red. A tick. |
| p0904 | Three: find the floor. Take the square root of the correlation: that share of the swing stays, however many you add. And in a crash, expect the correlation to head for one. | The strips go. `3   THE FLOOR`. The `√` key slides in, is pressed, and gives a slip: `0.2 → 0.45`. Small strips stand up on a wooden rule, `1` … `1,000` `STOCKS`, and stop at a dashed cobalt floor, more of them on *however many*. On *in a crash* the key is pressed again: `1 → 1`, with a dark tag, `2008`; the floor rises and every strip stands full. A tick. |
| p0905 | Two risky stocks do make a safer one, on every day they disagree. Just don't count on them disagreeing on the worst day. | Sheet and card slide off left; the hook's sheet of paths slides in: `A 20%`, `B 20%`, one average. The mix runs between them, `MIX 14%`; on *every day they disagree* the gap is marked, `20 − 14 = 6`. On *the worst day* all three paths drop together off their right ends. |
| p0906 | One row further down: Sharpe ratio, 0.54. It's meant to tell a skilled manager from a lucky one. One fund beat the market fifteen years in a row, then lost 55% in two thousand eight. In the next episode: how many years it takes to tell skill from luck. | The paths slide off and the fact sheet comes back, close on the fifth row: `SHARPE RATIO 0.54`, lit, two strokes under the figure. On *skilled* a pewter coin beside the row is tossed and lands. On *one fund* the sheet slides off, the light drops, and a cream ruled card lies on the black torn sheet: fifteen blue squares in a row, one a year, `1991` to `2005`, a brace: `15 YEARS`; two dashed empty places for 2006 and 2007; then one long red strip falls from the line at 2008's place: `−55%`, `2008`. `EPISODE 4`, and in the serif: `Skill or luck?` |
| p0907 | *no voice* | The card shrinks to the upper right. A chalk line runs across the lower right, and 2008's seven red squares sink below it one after another: `−43%`. |
| p0908 | Thanks for watching. And if you don't want to miss the next one, subscribe. | At the left, in the hand: `Thanks for watching.` Under it the paper button: `SUBSCRIBE`. |
| p0909 | *no voice* | On *subscribe* the button is pressed and the bell beside it rings; five seconds of silence, the music fading. |

## Checks on the script

- **The mechanism works on what is drawn.** Every figure can be counted on the picture: 2 days in 4, 25 · 25 · 50, a pressed square of side 0.71 on the rule, 60 − 40, four pieces of 100, 30 of 900, the strips to scale.
- **Plants are the real cause.** The hook's 14 is the root of a half; the hook's 2008 is the correlation going to one; the marked row is the part no mix removes.
- **Nothing hypothetical told as fact.** The coin stocks are introduced as "as simple as they can be"; +0.2 is "say"; the 0.2 is "a habit, measured in ordinary years"; the saying is "an old market saying", unattributed; the fund in the bridge has no name.
- **Promises** all inside the first 28 s, each paid (see First 30 seconds).
- **Voice.** No episode number spoken ("in the next episode"); no Greek letters; "swing", never "wobble"; two rhetorical questions, each answered in the next breath ("So is the swing cut in half? No", "So why stop at two?").
- **Names as read:** all 44 clips checked against their transcript.

## Facts and sources

- Harry Markowitz, "Portfolio Selection", *The Journal of Finance* 7 (1), March 1952, pp. 77–91: fifteen pages. Born 24 August 1927, so 24 at publication. Nobel Prize in economics, 1990.
- Callan Periodic Table of Investment Returns, 1989–2008: the seven stock indexes and the bond index for 2000 and 2008 ([the figures](data/callan-index-returns-2000-2008.csv)). The seven: Russell 2000 Growth, S&P 500 Growth, MSCI EAFE, S&P 500, Russell 2000, S&P 500 Value, Russell 2000 Value, shown as SMALL GROWTH … SMALL VALUE.
- "In a crisis, correlations go to one": a trading-floor saying with no agreed author; said as such.
- Beta = correlation × (the fund's swing ÷ the market's swing). The cloud of days is made, not measured: correlation 0.90 and slope 0.92 exactly.
- The bridge's fund is Legg Mason Value Trust (Bill Miller): ahead of the S&P 500 in every calendar year from 1991 to 2005, then −55% in 2008 against the index's −37%. Checked on 2026-12-03 by a web search ([Wikipedia, Bill Miller (investor)](https://en.wikipedia.org/wiki/Bill_Miller_(investor)); [Fortune, 7 December 2011](https://fortune.com/2011/12/07/bill-miller-had-a-great-run-but-did-his-investors/)). It trailed the index in 2006 and 2007, which is why those two places on the card are dashed and empty. Said without a name.
- The fact sheet is the series' invented Global Equity Fund.

## Decisions for the creator

1. **Title and thumbnail:** nothing made yet; three ideas above.
2. **The bridge's fund** is said without a name (it is Legg Mason Value Trust): name it in episode 4, or keep it unnamed there too.
3. **The tilt in scene 6** while the thirty own pieces lift off the square: the only tilt besides the coin toss. Flat, the lift reads only by its shadows.
4. **Music:** episode 2's seven beds, re-cued to this episode's scenes. New beds if the two episodes should not sound alike.

## Left out on purpose

Weights other than half and half and the efficient frontier; negative correlations between 0 and −1 and hedging; what the average correlation between real stocks is; the correlation squared as the market's share of a fund's variance; why bonds rose in 2008; the formula in symbols. The first, the fourth and the fifth belong to later episodes.

## Build record

2026-12-03, in one pass.

- **Voice:** 44 clips with episode 1's narrator (VoiceStudio, VoxCPM2, 1×), each checked against its transcript; pause noise measured and cleaned (`npm run voice:noise`). 9:03.
- **Code:** `scripts/sff3d/ep3/`. `look.tail.js` adds to episode 2's helpers: episode 1's colours under this episode's names, the Callan figures, the chalk helpers for the black sheet, the kraft tag. Fourteen parts in `parts/`: `paths3` (the hook's paths), `seven` (the seven kinds on the chalk scale), `fund3` (the fact sheet), `title3`, `oneday` (blocks, coins, four day cards), `days100` (a hundred days, the mat, the pressed square), `agree` (rows, rule and rider, the strip), `msquare` (the chalk square, the tax), `thirty` (the 30 × 30 square, the strips and the floor, the key), `betacloud` (own and shared, the cloud and its ruler), `check3` (the three tools and the checklist), `teaser4` (episode 4's card), `signoff3`, `light`. Nine takes in `takes/`, one a scene. `scripts/sff3d.mjs` knows the episode's folder. `look/rules.json` is episode 2's.
- **Music:** seven cues on the board: hook, the explaining scenes 2–4, the square, thirty stocks, the crash, beta, the close.
- **Checks, after the last change:** no stretch of 2 s without change in any scene (`scripts/sff3d/still.py --min 2.0`); all eight scene changes continuous (mean difference between the last and first frame 0.1–0.9 of 255); 14 colours in the episode's code, none outside episode 1's; a contact sheet across all nine scenes looked at.
- **Reviewers:** five Sonnet reviewers on watch strips (38 strips, a frame about every 1.6 s with the words said), scenes 1–2, 3–4, 5–6, 7–8 and 9, each as teacher, art director, staging and motion. About 55 findings; each was looked at on the frame before anything was changed. **30 applied:**
  - *1:* the sum `20 − 14 = 6` lands on "six points"; the `MIX` tag and the fact sheet's heading no longer touch the frame.
  - *2:* `−½%` stands under its dashed outline, not in it; the coins arrive as the card leaves; `2 DAYS IN 4` is on screen long enough to read.
  - *3:* the close look is straight down and cuts nothing (it was tilted and sliced the blue block); the loop round `14%` clears the `=`; a ripple through the fifty flat days on each "flat".
  - *4:* the heading clears the rider at −1; the `−1` is struck on "aren't opposites" and crossed on "against each other"; the shuffled days hop one by one on "don't move together"; `−29%` has room under it; the rider reaches +0.2 as it is said.
  - *5:* a dashed square on "one square"; the square large and central while it is built; the own pieces are chalked in solid on "counts in full"; the readout shows `0.2` when it is said and never `0.0` or `1.0`.
  - *6:* the slip `0.25 → 0.50` comes with the figure, its answer on "half".
  - *7:* the pile tags go before the close look; the close look on the seven slices no label; the small square becomes one piece on "whole again"; one chalk bracket under the seven names in place of a string that crossed their figures.
  - *8:* `= 0.92` is finished half a second before the scene ends and stays while the paper leaves; the fund's `−9.2%` holds still while its strip wavers.
  - *9:* `= −18%` stays for a second and a half; `STOCKS` beside the small rule; `1 → 1` in ink; the card's foot inside the frame; on episode 4's card the red strip stands at 2008's place, 2006 and 2007 dashed and empty.
- **Not applied, and why:** frames caught in the middle of a slide or of a figure being written (they pass in under half a second); the sign-off's layout and the button's timing (the series' own, under YouTube's end cards); a bracket for the 30 pieces (no room beside the legend); `SMALL` kept as an index's name; the pale blue side of the gathered square kept as the mix's colour; timings already within a quarter second of the word.
- **Not done:** no video exported; no thumbnail; not yet seen by the creator.
