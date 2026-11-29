# Episode 1 · Is the stock market random? · script v3 (3Blue1Brown approach)

2026-11-29. Replaces the narration of the second draft (board `sff-1-is-the-stock-market-random`, voiced 10:35, which the creator found boring, with too long an intro). The facts and the locked Dow numbers are unchanged ([ep1-plan.md](../../ep1-plan.md)). The story, its order and its voice change.

## Why v2 was boring

- It lectured. Most lines state a definition or a procedure ("This picture is called a histogram", "Mathematicians have a curve for exactly this shape"), and the viewer is never asked to think, guess or wonder.
- The hook (1987, impossible) is followed by "Leave Monday's crash for a moment" and six minutes of textbook before the story comes back. The viewer is not told why each tool is needed.
- The intro ran 48 s: the crash day narrated hour by hour, then a 6 s sting.
- The surprises (20 days where the bell expects 7, the taller middle) were counted for the viewer, not discovered by them.

## The approach

1. **Open on a puzzle the viewer can play:** two charts, one a coin, one the Dow. Pick the market. Then the stake: one Monday we will check the idea against. Title by about 30 s.
2. **Every tool arrives because the story needs it:** a fair comparison needs returns; 2,528 numbers need a picture; the coin's pile beside the market's needs a width; a width draws the bell; the bell makes predictions; predictions get tested.
3. **Let the viewer invent it:** they add up the distances themselves, get zero, and the fix (squares) follows.
4. **Ask before showing:** four pause-and-guess moments (which chart, what shape, what the distances add up to, how many days beyond 3σ).
5. **Plant, then pay off:** "independent" is planted with the coin ("none of them knows what the others did") and comes back as the assumption that broke ("a coin never knows what the last flip did; people do").
6. **Escalate the test:** each sigma makes a bigger miss, the last of them the Friday before the crash; then Monday.
7. **Few names, spoken once:** histogram, bell curve, standard deviation, sigma, fat tails, volatility (held back to the end, where the viewer meets it on a fact sheet). The central limit theorem and "normal distribution" are on screen only.
8. **Talk to the viewer:** "you", "we", short lines after long ones; numbers spoken rounded, exact on screen.

Alternative hook for an A/B later: **"The impossible day"**, the v2 open cut to about 20 s ("On October 19th, 1987, the Dow fell 22.6% in one day. By the standard model of risk, that should not happen once in the age of the universe. It happened anyway. On a Monday.").

## Review (2026-11-29): three Sonnet readers, folded in

Story editor, accuracy and teaching, first-time viewer. Changes made:
- **Hook.** The viewer commits ("Pick one."), and the stake is concrete ("a Monday when the market lost nearly a quarter of its value"). Malkiel moves to the first line after the title.
- **Returns.** The beat is now a question ("Twenty points: is that a big day?").
- **Bell.** "Central limit theorem" and "normal distribution" are no longer spoken. The shape is explained ("each day is a total of many small pushes") and stated honestly ("close to this shape", not "always"). The market's match is a prediction ("we'd expect…"), so the later failure is fair.
- **Standard deviation.** The viewer is asked what the distances add up to. Squaring is honest: dropping the signs would also work, and squares are the standard because a big miss counts more. Sigma is "the typical distance, with the big days counting extra", not "the typical distance" (the plain average distance is 1.6).
- **The sigma ladder.** The ladder is no longer read twice. The bell scene gives 1σ and 3σ with the step from a share of days to a wait in years (about 250 trading days a year, either direction); 4σ and 5σ are said only in the test, each beside the real count.
- **The crash.** Only one wait (89 digits against 13) is spoken. "The worst day in the Dow's history" became "no day has come close", because the Dow's 1914 reopening is often quoted at −24%.
- **Diagnosis.** It adds that wild days come in bunches. The Dow's own 60-day sigma swung from 0.51% to 1.67% in these ten years, so one fixed sigma can't hold. The nine falls are "less than once in a billion and a half years by the bell we measured; since that Monday, nine".
- **Ending.** It closes on the thesis, then a short fact-sheet coda (volatility revealed as sigma), then one line: a coin has no October 1987 in it. "Impossible" is said once.
- **The average.** Its line is now "that's how the Dow nearly tripled in these ten years" (820 → 2,247), not "about 10% a year".

## Structure

| # | Scene id | The question it answers | About |
|---|---|---|---|
| 1 | `guess` | Which chart is the market? Could the market be a coin? | 30 s |
| 2 | `daily-returns` | How do we compare a market and a coin fairly? | 40 s |
| 3 | `histogram` | What do 2,528 days look like all at once? | 50 s |
| 4 | `coin-pile` | Does a coin make the same picture? Why that shape? | 55 s |
| 5 | `standard-deviation` | How wide is a pile? | 65 s |
| 6 | `bell-curve` | What does the coin model predict? | 45 s |
| 7 | `the-edges` | Do the predictions hold? | 40 s |
| 8 | `off-the-ruler` | And the Monday? | 40 s |
| 9 | `fat-tails` | What went wrong? | 65 s |
| 10 | `the-answer` | So, is the stock market random? | 40 s |

About 1,270 words: about 8 minutes at the narrator's pace (168 words a minute overall), plus about 13 s of silent holds.

## Narration and pictures

Years are written as words (the voice reads "1987" as a quantity). Pauses are silent holds where the picture does the work.

### 1 · guess (hook)

| Line | Words | Picture |
|---|---|---|
| p0101 | One of these charts is a hundred days of the real stock market. The other is a coin: heads, the price ticks up, tails, it ticks down. | Two unlabelled 100-day price lines drawing side by side. |
| p0102 | Which one is the market? Pick one. | A `?` over each chart. |
| p0103 | *pause 1.5 s* | The lines finish. |
| p0104 | It's the one on the right. | Labels flip in: `COIN · 20 FLIPS A DAY` / `MARKET · THE DOW`. |
| p0105 | So maybe the market really is just a coin. That's an idea we can test, because a coin makes clear predictions: how often each size of day should happen. | The coin chart's days drop into a row of size bins, each with its odds. |
| p0106 | And there's one day we'll check it against: a Monday when the market lost nearly a quarter of its value. | A crimson card: `MONDAY 19 OCT 1987 · −22.6% IN ONE DAY`. |
| p0107 | *pause 2.5 s* | The sphere sting, short: `IS THE STOCK MARKET RANDOM?` |

### 2 · daily-returns

| Line | Words | Picture |
|---|---|---|
| p0201 | If you got it wrong, you're in good company. The economist Burton Malkiel tells of showing a coin-flip chart to a professional chart reader, who wanted to buy the stock at once. | The coin chart, a pencilled trend line and a `BUY` stamp; then `IT WAS A COIN`. |
| p0202 | To test the coin idea, we need to compare like with like, and prices can't do that. | The Dow's ten-year price path draws (820 → 2,247). |
| p0203 | Twenty points: is that a big day? When the index stands at 800, yes. At 2,000, barely. So ask something else: by what percent did it move? | Two loupes: 20 points at 800 (2.5%) and at 2,000 (1.0%). |
| p0204 | From 1,000 to 1,010 is plus 1%. That's the day's return. One day, one number. | A working slip: 1,000 → 1,010 = +1.0%. |
| p0205 | Do that for ten years of the Dow, from October nineteen seventy-seven to the Friday before that Monday, and the chart becomes 2,528 numbers. | The path turns into the strip of daily returns. |
| p0206 | Read in order, they look like noise. So let's stop reading them in order. | Four dated days step out of the strip as tiles. |

### 3 · histogram

| Line | Words | Picture |
|---|---|---|
| p0301 | Instead, give each day a place on a ruler of returns: losses to the left, gains to the right, in bins half a percent wide. | The return axis draws; the bins tick in. |
| p0302 | Take one day: plus 0.3%. It drops into its bin. Then minus 0.8%. Then the next, and the next. | The four tiles fall one by one. |
| p0303 | Before all 2,528 of them fall, make a guess: what shape will they make? | The strip waits above the empty bins. |
| p0304 | *pause 1.5 s* | |
| p0305 | Here they come. | |
| p0306 | *pause 3 s* | The days rain in; the axis rescales to 650. |
| p0307 | A tall crowd in the middle: most days, the market barely moves. Fewer and fewer on either side. And out at the edges, almost nothing. | Brackets: middle, sides, edges. |
| p0308 | This is a histogram, and its middle sits just right of zero. The average day gained 0.04%. Tiny, but that's how the Dow nearly tripled in these ten years. | The μ line; `+0.04% A DAY · 820 → 2,247`. |
| p0309 | Now let's build the same picture for the coin. | The Dow's pile slides right and shrinks. |

### 4 · coin-pile

| Line | Words | Picture |
|---|---|---|
| p0401 | One flip can only land in two places. So let's make each coin day more like a market day: twenty flips, each nudging the price up or down by a fifth of a percent, added up. | One coin day: 20 small arrows, ±0.2% each, summing into one day's tile. |
| p0402 | Ten years of coin days. Let them fall. | |
| p0403 | *pause 2.5 s* | Coin days rain into bins on the same axis, beside the Dow's pile. |
| p0404 | The same shape. Why? | The two piles side by side. |
| p0405 | Because each day is a total of many small pushes. Add up enough of them, and the total comes out close to this shape, almost whatever the pushes are. | Pushes adding; a cobalt outline over the coin pile; `CENTRAL LIMIT THEOREM` small. |
| p0406 | If a market day is that kind of total, thousands of buyers and sellers each nudging the price, we'd expect the market's pile to look the same. And it does. | Buyer and seller arrows over the Dow's pile. |
| p0407 | Hold on to one thing about those pushes: they're independent. None of them knows what the others did. | `INDEPENDENT` large, each arrow on its own; then gone. |
| p0408 | This shape is the bell curve. And to draw one, you need only two numbers: where its middle is, and how wide it is. | The cobalt bell lifts off the coin pile (`NORMAL DISTRIBUTION`); two handles, μ and `HOW WIDE?` |

### 5 · standard-deviation

| Line | Words | Picture |
|---|---|---|
| p0501 | So how wide is each pile? How would you put a number on that? | `HOW WIDE?` over the Dow's pile. |
| p0502 | *pause 1 s* | |
| p0503 | Try it on five days: plus 2, zero, plus 4, minus 2, plus 1. Their average is plus 1%. | Five days on a short ruler; the average line. |
| p0504 | Measure how far each day sits from the average, and add those distances up. What do you get? | Distances as arrows from the average: +1, −1, +3, −3, 0. |
| p0505 | *pause 1.2 s* | The arrows slide end to end. |
| p0506 | Zero. Always zero: the days above cancel the days below. We need to stop the cancelling. | They cancel to 0. |
| p0507 | You could just drop the signs. The standard way is to square each distance: every square is positive, and one big miss counts far more than a few small ones, which for risk is what you want. | Each arrow becomes a square: 1, 1, 9, 9, 0. |
| p0508 | Average the squares, then take the square root to get back to percent: 2%. | 20 ÷ 5 = 4, √4 = 2. |
| p0509 | That's the standard deviation, sigma: the typical distance from the average, with the big days counting extra. | σ = 2%; the formula card assembles from the steps. |
| p0510 | Run all 2,528 days of the Dow through the same steps: 0.92%. On a typical day, this market moved a little under 1%, up or down. | The formula card fed by the Dow's pile: σ = 0.92%; the ±1σ band. |
| p0511 | And our coin, twenty flips of a fifth of a percent? 0.89%. We built it to match. | The coin pile's σ = 0.89% beside it. |

### 6 · bell-curve

| Line | Words | Picture |
|---|---|---|
| p0601 | Now we can draw the Dow's bell: its middle at the average, its width set by sigma. | The bell draws from μ and σ. |
| p0602 | Lay it over the real pile, and it fits. At least, at first glance. | The bell over the pile; the middle columns peek over its crest. |
| p0603 | Here's why finance loves it. Once you know sigma, the bell tells you how often to expect a day of any size. | The sigma ruler under the axis. |
| p0604 | Within one sigma, up or down: about two days in three. Beyond three sigma, in either direction: about one day in 370. With about 250 trading days a year, that's once in a year and a half. | Fill ±1σ `2 DAYS IN 3`; the tails beyond ±3σ; `1 IN 370 DAYS ≈ ONCE IN 1.5 YEARS`. |
| p0605 | And past that, the bell's tails fall away fast. Each extra sigma makes a day far rarer than the last. | The foot loupe: the curve flat on the axis. |
| p0606 | That's the coin model of the market, and it's still the standard way finance measures risk. So let's test it. | `THE STANDARD MODEL`. |

### 7 · the-edges

| Line | Words | Picture |
|---|---|---|
| p0701 | If the model is right, the edges of the real pile should match the bell. | The camera eases onto the edges; the tail days slide down as dots. |
| p0702 | Beyond three sigma, the bell expects about 7 days in these ten years. Before I count them, how many do you think there were? | ±3σ ticks; 7 dashed outlines; `THE BELL ~7 · THE MARKET ?` |
| p0703 | *pause 1.5 s* | |
| p0704 | Twenty. | The 20 dots turn crimson from the centre outward; `20`. |
| p0705 | Beyond four sigma, the bell expects one day in 63 years, so most decades should have none. These ten years had eight. | Only the 8 stay crimson, ringed. |
| p0706 | Beyond five sigma, once in 7,000 years, longer than writing has existed. These ten years had three. And the last of the three is the very last day of our data: Friday, the 16th of October, nineteen eighty-seven. | The 3; the Friday tag. |
| p0707 | The next trading day was Monday. | The Friday pulses; the ground starts to darken. |

### 8 · off-the-ruler

| Line | Words | Picture |
|---|---|---|
| p0801 | Monday, the 19th of October, nineteen eighty-seven. Prices fall from the opening bell, steady for a while late in the morning, and then collapse. | Obsidian; the day's path draws 9:30 → 4:00 (shape; placeholder levels). |
| p0802 | By the close, the Dow has lost 22.6%. In a single day. | `−22.6%`. |
| p0803 | On our ruler, that's not a five-sigma day. It's more than twenty-four sigma. | The pile shrinks right; the axis runs far left; the crimson pin at −22.6%, `24.6σ`. |
| p0804 | How rare does the bell say that is? At seven sigma, it's already once in a billion and a half years. | The ladder's 7σ rung. |
| p0805 | At twenty sigma, the wait is a number of days with 89 digits. The universe is about five trillion days old. That's 13 digits. | The digit rows (10σ on screen only). |
| p0806 | The model doesn't call this day unlikely. It calls it impossible. | `THE MODEL: IMPOSSIBLE`, the dimension line. |
| p0807 | *pause 1.5 s* | |
| p0808 | Nearly forty years later, no day has come close. | The closes ledger: 2,246.74 → 1,738.74. |

### 9 · fat-tails

| Line | Words | Picture |
|---|---|---|
| p0901 | So the model is broken. And not by one freak day: the pile was warning us all along. | Back to alabaster; the pile and the bell full size. |
| p0902 | Look again, closely. The real middle stands taller than the bell: more very quiet days than the model expects. The shoulders are thinner. And the edges are fatter: more violent days. | Hatching: middle above the bell (crimson), shoulders below (cobalt), the tails (crimson). |
| p0903 | Statisticians call this shape fat tails. | `FAT TAILS`. |
| p0904 | So where did our reasoning go wrong? Not in the arithmetic. In that one assumption: the pushes are independent. | `INDEPENDENT` returns, as in scene 4. |
| p0905 | A coin never knows what the last flip did. People do. On some days, people sell because other people are selling. | Pushes on one day's strip, cancelling. |
| p0906 | The pushes stop being independent. They line up, and a day that should have been a ripple becomes a crash. | The arrows flip left one after another; the tile slides to −22.6%. |
| p0907 | And wild days come in bunches. In these ten years, the market's own sigma swung between about half a percent and 1.7%. One fixed sigma can't describe both the calm and the storms. | The ten-year strip with its 60-day sigma (0.51% … 1.67%) against the fixed 0.92%. |
| p0908 | It didn't stop in nineteen eighty-seven. By the bell we measured, a fall of 7% in one day should come less than once in a billion and a half years. Since that Monday, the Dow has had nine. | The nine-falls slip, bars to scale; `7% = 7.65σ`. |

### 10 · the-answer

| Line | Words | Picture |
|---|---|---|
| p1001 | So, is the stock market random? From one day to the next, you can hardly predict which way it will go. A coin can pass for it. | The opening's two charts again. |
| p1002 | But pull back to ten years of days. The coin's worst day is about minus 3%. The market's is minus 22.6%. | Each pulls back to ten years of daily returns. |
| p1003 | So the market is random. Just not the coin's kind of random. | |
| p1004 | You'll meet sigma on every fund's fact sheet, under the name volatility. This one says 15.8% a year, about 1% a day. | The fact sheet slides in; 15.8% stamps. |
| p1005 | It tells you how rough an ordinary day will be. It tells you nothing about how bad the worst day can get. | `BLIND SPOT: ASSUMES THE BELL`; the dashed `WORST DROP —`. |
| p1006 | A coin has no October nineteen eighty-seven in it. A market does. | Obsidian; `−22.6%` large. |
