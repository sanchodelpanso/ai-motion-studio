# Episode 1: Is the Stock Market Random? Detailed plan

Status: first full draft, 2026-11-29. Nothing is drawn or voiced. Board: `sff-1-is-the-stock-market-random` (the same nine scenes and narration). Series plan: [series-plan.md](series-plan.md).

To agree before blocking starts (series plan, "Order and gates"): the title and thumbnail (section 1), the first 30 seconds (section 2), then this sheet goes through plan review.

## 1. Title and thumbnail

**Thumbnail:** the creator's "IMPOSSIBLE" frame ([reference](art-direction/ref-thumbnails-ctr.jpg), top right). Dark page, the word IMPOSSIBLE in cream serif capitals, a small indigo bell at the right, one terracotta line plunging through the baseline to a circled point marked −22.6%. Judged at a tenth of full size: the word, the red line and the number must all still read. Bottom-right corner clear.

**Title, three to test** (the thumbnail carries the event, so the title can carry the question):

| | Title | For | Against |
|---|---|---|---|
| A | Is the Stock Market Random? | The open search phrase (32/26); the episode answers it in so many words | Calm beside an IMPOSSIBLE thumbnail |
| B | The Day the Bell Curve Broke | From the creator's dark reference frame; pairs with the thumbnail | "Bell curve" means little to a viewer who has not watched yet |
| C | The Day That Should Never Have Happened | Needs no vocabulary; the thumbnail's number completes it | No search phrase in it |

Recommendation: publish with C, test A against it, keep "is the stock market random" in the description's first line and as a chapter title. B is the weakest for a cold viewer.

## 2. The first 30 seconds

Dark page (the microfilm mode of [the crash reference](art-direction/ref-crash-mode-dark.jpg)). No title, no logo, no music sting before the first word.

> Monday, the 19th of October, 1987. In New York the stock market opens, and prices begin to fall. They fall all morning. They fall all afternoon. At four o'clock the closing bell rings. The Dow Jones index has lost 22.6% of its value. In a single day. Nearly forty years later, it is still the worst day in the index's history. Nothing else comes close.

On screen in those seconds: one line drawn from 9:30 AM to 4:00 PM, falling out of a thin band marked A NORMAL DAY ±1% down to −22.6%; then a three-row ledger of the worst days ever, with a wide gap under the first row. The claim "the model says impossible" lands at about 0:50, the title question at about 1:15.

## 3. The numbers

**The ordinary decade** (the histogram's data). Illustrative, not a named index: about ten years, 2,500 trading days, generated once with a fixed seed and tuned to the values below. The counts spoken in the narration are set from the generated data before the voice is made; if a count moves, the sentence moves with it.

| | Value | Where it is used |
|---|---|---|
| Days | 2,500 | everywhere |
| Average day (μ) | +0.04% (about 10% a year: 1.0004²⁵⁰ = 1.105) | SC 03 |
| Sigma (σ) | 1.0% a day | SC 04 on |
| Bins | half a percent wide, −4% to +4%; tallest pile about 560 days, axis to 600 | SC 03 |
| Days within ±1σ | about 1,925 (the bell: 1,707) | SC 08, the taller middle |
| Days beyond ±3σ | 38 (the bell: 6.75, said as "about 7") | SC 08 |
| Days beyond ±4σ | 9 (the bell: 0.16, one in 63 years) | SC 08 |

**The five-day example** (checked): +2, 0, +4, −2, +1. Sum 5, average +1. Distances +1, −1, +3, −3, 0; they sum to 0. Squares 1, 1, 9, 9, 0; sum 20; divided by 5 is 4; square root 2. So σ = 2%.

**The sigma ruler** (the bell's waiting times, two-sided, 252 trading days a year; checked by calculation):

| Beyond | Share of days inside | One day in | Said as |
|---|---|---|---|
| 1σ | 68.27% | 3 | about two days in three inside |
| 2σ | 95.45% | 22 | once a month |
| 3σ | 99.73% | 370 | once in a year and a half |
| 4σ | | 15,787 | once in 63 years |
| 5σ | | 1.74 million | once in 7,000 years (writing is about 5,000 years old) |
| 6σ | | 507 million | once in 2 million years |
| 7σ | | 3.9 × 10¹¹ | once in a billion and a half years |
| 10σ | | 6.6 × 10²² | a number of days with 23 digits |
| 20σ | | 1.8 × 10⁸⁸ | a number of days with 89 digits |

The universe: 13.8 billion years is 5.0 × 10¹² days, 13 digits. A fall of 7% or more (one side only, σ = 1%): one day in 7.8 × 10¹¹, once in about 3 billion years.

**Other worked numbers:** 20 points at 800 is 2.5%, at 2,000 is 1.0%. 1,000 → 1,010 is +1.0%; 1,010 → 1,005 is −0.495%, said as "minus half a percent". $10,000 at 1% is $100. 15.8% a year ÷ √250 = 1.0% a day (the fact sheet's figure; the square-root rule itself is episode 5's).

## 4. Facts and sources

| Fact | Status | Source |
|---|---|---|
| 19 Oct 1987: the Dow closed at 1,738.74, down 508 points, −22.61% | Checked | Federal Reserve History; Wikipedia's list of largest daily changes |
| It is the largest one-day percentage fall in the Dow's history. Next: 16 Mar 2020 (−12.93%), 28 Oct 1929 (−12.82%) | Checked | Wikipedia's list. A −24.39% for 12 Dec 1914 is an artefact of a 1916 revision; the index rose that day |
| Since that day the Dow has fallen 7% or more nine more times: 26 Oct 1987 (−8.04), 27 Oct 1997 (−7.18), 17 Sep 2001 (−7.13), 9 Oct 2008 (−7.33), 15 Oct 2008 (−7.87), 1 Dec 2008 (−7.70), 9 Mar 2020 (−7.79), 12 Mar 2020 (−9.99), 16 Mar 2020 (−12.93) | Checked, with a caveat | Wikipedia's list shows the worst 20 only (down to −7.13%). A fall between 7.00 and 7.13% would not be on it, so the true count is nine or more. Confirm against Dow data before voice |
| Pre-crash sigma "about 1% a day", so the fall is "more than 20 sigma" | Supported | An actuarial newsletter of 1998 gives 0.96% a day and "approximately a 20-sigma event" for the S&P's −20.5%; a pre-crash-only sample gives about 0.81% (25 sigma). For the Dow's −22.6% at 1%, "more than 20" is on the safe side. The Dow's own pre-crash sigma should be measured from its daily closes before voice |
| Malkiel: students flipped coins to chart an imaginary stock from $50, half a point up for heads and down for tails; a chartist friend shown one chart urged buying at once | Checked in outline | Several accounts of *A Random Walk Down Wall Street* agree. I could not read the book's page, so the script reports his words and does not quote them. Check the wording, and whether "at Princeton" fits the date of the story, against the book |
| The intraday path of 19 Oct 1987 (hook picture) | To source | Brady Commission report or exchange records for the Dow through the day. Until then the path is drawn only between its two documented ends |
| The universe is 13.8 billion years old; writing is about 5,000 years old | Standard | |

## 5. The page, the modes, the objects

**Paper mode** (most of the episode): cream graph paper, the main chart unboxed in ink, slips with hard black shadows at the right. As in the series plan.

**Microfilm mode** (SC 01 and SC 07, for 1987 itself): the same page inverted, near-black with a faint grid, cream ink, the same indigo and terracotta a step brighter. Used only for the crash day, so the viewer learns that a dark page means "the event". The page dissolves between the modes over about a second; the chart on it stays where it is. No hard cut anywhere in the episode.

**Home frame:** chart on the left two thirds, one or two slips in a column at the right. **Single beats:** the chart takes the whole page and the slips slide off.

**Objects built in this pilot** (shared with later episodes where noted):

| Object | What it is | Shared |
|---|---|---|
| Price path | one jagged ink line of daily prices | all |
| Return tile | a small ink-bordered tile with a signed percent; falls into a bin and becomes a block | ep 5 |
| Histogram | blocks in half-percent bins, light sage, TRADING DAYS from zero | ep 5 |
| Average line | indigo vertical at μ | |
| Ledger slip | right-aligned columns with a sum rule | all |
| Formula card | serif maths, each term underlined in its chart counterpart's colour | all |
| Bell | indigo curve drawn from μ and σ, with two flat handles | ep 5 |
| Sigma ruler | a second row of ticks under the percent axis, and a ladder of waiting times | ep 5, 8 |
| Coin | flat ink coin, H and T | ep 2, 7 |
| Pushes | many small arrows that add into one day's return | |
| Fact sheet | the fund tearsheet, blank but for its headings | ep 1–5 |
| Tag | bracketed monospace tag, `[ 19 OCT 1987 · 20σ ]` | all |

## 6. The sheet: every sentence and its picture

Per scene: what is on the page when it starts, each sentence with the event that shows it and the values a muted viewer reads, then what has left by its end. Times are estimates from the word count at the narrator's pace; the voice decides.

### SC 01 · hook-1987 · "The day that should never have happened" · about 1:20 · microfilm

Starts on: an empty dark page with its grid, a time axis 9:30 AM to 4:00 PM, a percent axis 0 to −25%.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Monday, the 19th of October, 1987. | The tag types on at the top right. A dot sits at 9:30, 0%. | `[ 19 OCT 1987 ]` |
| 2 | In New York the stock market opens, and prices begin to fall. | A thin indigo band appears along zero. The line starts and steps down out of it. | A NORMAL DAY ±1% |
| 3 | They fall all morning. They fall all afternoon. | The line keeps drawing to the right and down; the area under zero fills with terracotta hatching as it goes. A running readout follows its tip. | −5% … −12% … |
| 4 | At four o'clock the closing bell rings. The Dow Jones index has lost 22.6% of its value. In a single day. | The line reaches 4:00 PM and stops; the tip gets a ring. A slip slides in at the right with the day's two closes as a ledger. | −22.6% · 2,246.74 → 1,738.74 · −508 POINTS |
| 5 | Nearly forty years later, it is still the worst day in the index's history. Nothing else comes close. | A second slip: the three worst days as bars to scale. The first is nearly twice the second. | 1987 −22.6% · 2020 −12.9% · 1929 −12.8% |
| 6 | And here is the strange part. | The two slips slide off. The chart holds. | |
| 7 | Finance has a standard model of how much markets move from day to day. It is shaped like a bell, and many of the risk numbers you will ever be shown are built on it. | The indigo band at zero turns on its side and swells into a small bell standing on the zero line, its width the band's width. | THE STANDARD MODEL |
| 8 | That model can say how often a day like this should come along. | A thin measuring line runs from the bell down to the ringed point. | HOW OFTEN? |
| 9 | Its answer: if the market had been open every day since the Big Bang, you should not have seen it once. You should not have come close. | A ledger slip: two rows of digits, right-aligned. The second row runs off the slip's edge. | AGE OF THE UNIVERSE: 5,000,000,000,000 DAYS · THE MODEL'S WAIT: 1 FOLLOWED BY 88 ZEROS |
| 10 | It happened anyway. On a Monday. | The ringed point pulses once. | |
| 11 | So what is the model missing? To find out, we are going to build it ourselves, starting from nothing but a list of prices. | The fallen line and the bell fade to faint; a column of plain closing prices scrolls up the left edge. | 2,246.74 · 1,738.74 · … |
| 12 | And on the way we will answer a much older question. Is the stock market random? | Title card: the serif headline with the tag, held two seconds, as the page dissolves from dark to cream. | Is the Stock Market Random? |

Leaves: everything. The next scene starts on clean paper.

### SC 02 · daily-returns · "One day, one number" · about 1:05 · paper

Starts on: empty cream graph paper.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Leave the crash for now. Take an ordinary stretch of market instead: ten years of trading. About 2,500 days. | A price path draws left to right across the whole page, climbing overall. A day counter runs with it. | 2,500 TRADING DAYS |
| 2 | This is how a market is usually drawn. One line of prices, climbing and dipping. | The path finishes; a price axis rules itself at the left. | INDEX LEVEL |
| 3 | But prices hide what we care about. A move of 20 points is a big day when the index stands at 800, and a small one when it stands at 2,000. | Two equal vertical brackets are marked on the path, one low on the left, one high on the right. Each gets its percent. | +20 PTS = +2.5% · +20 PTS = +1.0% |
| 4 | So we ask every day the same question: by what percentage did the price change? | The brackets go. The view pushes in on three consecutive days of the path. | |
| 5 | From 1,000 up to 1,010: plus 1%. | Two day-dots with their prices; the step between them lifts off as a tile. | 1,000 → 1,010 · `+1.0%` |
| 6 | The next day, down to 1,005: minus half a percent. | The next step lifts off as a second tile. | 1,010 → 1,005 · `−0.5%` |
| 7 | That number is called the day's return. One day, one number. | A label rules itself over the two tiles. | DAILY RETURN |
| 8 | Do it for all ten years, and the line of prices becomes 2,500 small numbers. Most of them tiny. A few of them not. | The view pulls back. A tile lifts off every day along the path; the tiles settle as a strip of up and down ticks under the path, a few of them long. | 2,500 RETURNS |
| 9 | Read in order, they look like noise. So we are going to stop reading them in order. | The price path fades out. The strip of ticks stays alone in the middle of the page. | |

Leaves: the price path, the axis, the three-day close-up. Stays: the strip of returns, which the next scene empties.

### SC 03 · histogram · "Days pile into bins" · about 1:35 · paper

Starts on: the strip of returns across the upper page.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Draw a ruler of returns. Zero in the middle, gains to the right, losses to the left. | A horizontal axis rules itself along the bottom third. | −4% … 0% … +4% · DAILY RETURN |
| 2 | Cut it into bins, each half a percent wide. | Sixteen thin dividers rise from the axis. | |
| 3 | Now take the first day. Plus 1%. It drops into its bin. | The first tile leaves the strip, shows its number, falls into the +1% bin and becomes one sage block. | `+1.0%` |
| 4 | The second day, minus a half. The third. The fourth. | Three more tiles fall, each a little faster. | `−0.5%` |
| 5 | Every day is one block, and the height of a pile is the number of days that landed there. | A vertical axis rules itself from zero. | TRADING DAYS · 0 |
| 6 | Now let all 2,500 fall. | The strip empties from left to right; tiles rain into the bins. A counter runs. | 4 … 2,500 |
| 7 | (pause, 3.5 s) | The rain finishes; the piles settle. The strip is gone. | 2,500 |
| 8 | A shape appears. And you would get much the same shape from almost any market, in almost any decade. | An ink outline traces the top of the piles once, then lifts off. | |
| 9 | A tall crowd in the middle. On most days the market barely moves. | The four middle piles (−1% to +1%) brighten; the rest dim. | −1% TO +1%: 1,925 DAYS |
| 10 | Thinner on both sides. A move of 2% is unusual. | The piles round ±2% brighten instead. | |
| 11 | And at the edges, almost nothing. A day of 3 or 4% is rare. | The outermost piles brighten: a few blocks each. | |
| 12 | This picture is called a histogram, and we will ask it two questions. | All piles return to full strength. | HISTOGRAM |
| 13 | First: where is its middle? | An indigo vertical line sweeps in from the left and settles just right of zero. | |
| 14 | Add up all 2,500 returns and divide by 2,500. The average day is a gain of 0.04%. | A ledger slip at the right: the sum over the count. | AVERAGE = +0.04% |
| 15 | Four hundredths of a percent. It looks like nothing. But that small lean to the right, repeated every trading day, adds up to about 10% a year. It is the reason people invest at all. | On the slip, the 0.04% is repeated down a column that folds into one line. | × 250 DAYS ≈ +10% A YEAR |
| 16 | The second question is the one that matters today. How wide is the pile? | A double-headed ink arrow opens across the pile at half its height, with a question mark. | HOW WIDE? |

Leaves: the bin dividers (after 8), the ledger slip (after 15). Stays: histogram, axes, average line.

### SC 04 · standard-deviation · "How wide is ordinary?" · about 2:00 · paper, home frame

Starts on: the histogram with its average line and the HOW WIDE? arrow.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Width is what risk looks like. In a narrow pile, every day is much like every other. In a wide one, some days hurt. | The histogram shrinks to the left; two small outline piles appear beside it, one narrow, one wide, same middle. A terracotta tick marks a far day on the wide one. | CALM · ROUGH |
| 2 | We want a single number for that width. Let us build it from just five days, so that every step stays in view. | The two outlines go. A blank slip slides in at the right; the histogram moves to the left third and dims. | |
| 3 | Plus 2, zero, plus 4, minus 2, plus 1. | Five tiles land in a row on the slip, and as five dots on a short return axis under them. | `+2` `0` `+4` `−2` `+1` |
| 4 | Their average is plus 1%. | A ledger line; an indigo mark on the short axis at +1. | (2 + 0 + 4 − 2 + 1) ÷ 5 = +1 |
| 5 | Now measure how far each day sits from that average. | An arrow grows from the indigo mark to each dot; each arrow's length is written under its tile. | +1 · −1 · +3 · −3 · 0 |
| 6 | The natural next step is to average those distances. Try it, and you get exactly zero. The days above the average cancel the days below it. They always will. | The five distances add in a ledger; right-pointing and left-pointing arrows slide together and cancel in pairs. | +1 − 1 + 3 − 3 + 0 = 0 |
| 7 | So first we square each distance. Squaring makes every one of them positive, and it makes the far days count for much more than the near ones. | Each arrow becomes a square of that side; the two squares of side 3 are much the largest. | 1 · 1 · 9 · 9 · 0 |
| 8 | Average the squares: 20 divided by 5 is 4. | The squares add in the ledger. | 20 ÷ 5 = 4 |
| 9 | Then take the square root, to get back from squared percent to percent. Two. | One square of area 4 is drawn; its side is measured. | √4 = 2 |
| 10 | 2%. That is the typical distance between one of these days and their average. | The side is laid on the short axis as a band from −1 to +3 round the indigo mark. | ±2% |
| 11 | The number is called the standard deviation, and it is written with the Greek letter sigma. | The band is labelled. | σ = 2% · STANDARD DEVIATION |
| 12 | Here it is as a formula. Read it in the order we built it: each day's distance from the average, squared, added up, divided by the number of days, and then the square root. | The five-day working folds up into the formula card. Terms light in the order spoken: (x − μ), the square, Σ, N, the root. x is underlined in sage, μ in indigo. | σ = √( Σ (x − μ)² ÷ N ) |
| 13 | Now feed it all 2,500 days. | The histogram returns to full strength; a stream of its blocks runs into the card's Σ. N turns from 5 to 2,500. | N = 2,500 |
| 14 | 1%. On a typical day, this market ends about 1% away from its average, up or down. | The result prints on the card. A sage band opens on the histogram from −1% to +1%. | σ = 1.0% |
| 15 | Finance gives this number its own name: volatility. When people say a market has become more volatile, this is the number that went up. | The card's footer rules itself. The band breathes wider once and returns. | VOLATILITY (STANDARD DEVIATION) |
| 16 | In money: with 10,000 dollars invested, an ordinary day moves you about 100 dollars one way or the other. | A small ledger line under the card. | $10,000 × 1% = ±$100 |

Leaves: the five-day working (folded into the card at 12), the money line (at the end). Stays: histogram with its ±1σ band, the formula card.

### SC 05 · malkiel-coin · "The chart drawn by a coin" · about 1:20 · paper

Starts on: the histogram (dimmed) and the formula card.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Before we use sigma, look again at that shape, and ask where it could come from. | The formula card slides off. The histogram's outline is traced once more and the whole chart shrinks to a slip at the top right. | |
| 2 | Burton Malkiel, an economist at Princeton, once set his students a task. | A typeset name tag; an empty small chart rules itself on the page. | `[ B. MALKIEL · PRINCETON ]` |
| 3 | Invent a stock, and start it at 50 dollars. Every day, flip a coin. Heads, it closes half a point higher. Tails, half a point lower. | A dot at $50. A flat coin beside the chart shows H, then T; the rule is written under it. | START $50 · HEADS +½ · TAILS −½ |
| 4 | Flip. Step. Flip. Step. | The coin flips on each word; the path takes one step each time, then runs on quickly for a hundred flips. | H T T H … |
| 5 | A chart drawn this way has no company behind it, no news and no earnings. It is pure chance. | The finished path sits on the page looking like any stock chart: a dip, a rally, a breakout. | 100 FLIPS |
| 6 | Malkiel took one of these charts to a friend who read price patterns for a living, and did not say where it came from. | The coin and its rule slide off. A chartist's pencil marks draw over the path: a trend line, a circled breakout. | |
| 7 | The chartist was thrilled. They had to buy this stock, he said, immediately. | A stamp lands on the chart. | CHARTIST'S VERDICT: BUY |
| 8 | It was a coin. | The pencil marks and the stamp fade; the coin slides back beside the chart. | HEADS ↑ · TAILS ↓ |
| 9 | Now do to the coin what we did to the market. Let it run for years, add up its flips a month at a time, and drop each month's total into a bin. | The path runs on to the right and shrinks; brackets mark off months along it; each month's net move lifts off as a tile and falls into bins on a new axis below. | ONE MONTH = 21 FLIPS |
| 10 | (pause, 2.5 s) | The tiles rain; a pile grows. | |
| 11 | The same shape. Whenever many small pushes are added together, each one independent of the others, the total piles up like this. | The market's histogram slip comes down beside the coin's pile; one outline is laid over both. | THE COIN · THE MARKET |
| 12 | And a market day is just that kind of total: thousands of buyers and sellers, each giving the price a small push. | Over one block of the market's pile, many tiny up and down arrows gather and add into a single short arrow, which becomes that block's tile. | THOUSANDS OF SMALL PUSHES = ONE DAY |

Leaves: Malkiel's tag (after 5), the chartist's marks (at 8), the coin's chart and pile (at the end). Stays: the market's histogram, back at full size for the next scene.

### SC 06 · bell-curve · "The bell and the ruler" · about 1:15 · paper, full page

Starts on: the market's histogram, full page, with its ±1σ band.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Mathematicians have a curve for exactly this shape. It is called the normal distribution: the bell curve. | An indigo curve draws itself beside the histogram, on its own. | NORMAL MODEL (BELL CURVE) |
| 2 | Lay it over the market's pile, and at first glance it fits. | The curve slides over the piles. | |
| 3 | The bell has a remarkable property. Two numbers draw all of it. The average says where its middle goes. Sigma says how wide it spreads. Nothing else is needed. | Two flat ink handles appear under the axis. The μ handle slides the bell left and right and returns; the σ handle squeezes and stretches it and returns. | μ = +0.04% · σ = 1.0% |
| 4 | And that turns sigma into a ruler. | The handles go. A second row of ticks rules itself under the percent ticks. | −3σ −2σ −1σ 0 +1σ +2σ +3σ |
| 5 | Within one sigma of the average, the bell holds 68% of all days. About two days in three. | The area under the bell between ±1σ fills pale indigo. | ±1σ: 68% |
| 6 | Within two sigma, 95%. A day outside that comes about once a month. | The fill widens to ±2σ. A ladder slip starts at the right with its first rung. | ±2σ: 95% · BEYOND 2σ: ONCE A MONTH |
| 7 | A day beyond three sigma: once in a year and a half. | The fill widens to ±3σ; second rung. | BEYOND 3σ: ONCE IN 1.5 YEARS |
| 8 | After that, the bell's feet fall away very fast. Four sigma: once in 63 years. | The view pushes in on the bell's right foot, which is flat on the axis by 4σ; third rung. | BEYOND 4σ: ONCE IN 63 YEARS |
| 9 | Five sigma: once in 7,000 years. That is longer than writing has existed. | Fourth rung, with a small note. | BEYOND 5σ: ONCE IN 7,000 YEARS |
| 10 | Six sigma: once in two million years. | Fifth rung. Each rung's bar is a logarithmic length, so the ladder widens evenly. | BEYOND 6σ: ONCE IN 2,000,000 YEARS |
| 11 | This is why the bell is so attractive. Measure one number, and it tells you how often to expect a day of any size. | The view pulls back to the whole bell; a thin underline ties σ = 1.0% to the ladder. | |
| 12 | That is the standard model. So let us use it. | The ladder slip stays; the page starts to darken. | THE STANDARD MODEL |

Leaves: the handles (at 4), the fills (at 11). Stays: histogram, bell, sigma ticks, the ladder slip, all carried into the dark.

### SC 07 · off-the-ruler · "1987 on the ruler" · about 0:45 · microfilm

Starts on: the same chart and ladder, now on the dark page.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | October 1987. In the years before, the Dow's sigma was about 1% a day. An ordinary market. | The tag types on. The bell and its ticks hold, small, at the right of the page. | `[ 19 OCT 1987 ]` · σ ≈ 1% |
| 2 | The 19th of October: minus 22.6%. More than 20 sigma. | The axis breaks and runs far to the left, the chart shrinking to the right edge. One terracotta block, one unit tall, stands alone at −22.6% with a callout. | −22.6% · MORE THAN 20σ |
| 3 | Our ruler stopped at six. Keep climbing. Seven sigma: once in a billion and a half years. | The ladder takes the page's centre and adds a rung. | 7σ: ONCE IN 1,500,000,000 YEARS |
| 4 | Ten sigma: a wait whose number of days has 23 digits. | A rung written out as digits. | 10σ: 65,000,000,000,000,000,000,000 DAYS |
| 5 | Twenty sigma: 89 digits. | The last rung's digits run across the whole page and wrap to a second line. | 20σ: 1 FOLLOWED BY 88 ZEROS |
| 6 | The universe is about five trillion days old. Thirteen digits. | Directly under it, right-aligned to the same edge, a short row. | AGE OF THE UNIVERSE: 5,000,000,000,000 DAYS |
| 7 | The model does not call this day unlikely. It calls it impossible. | The ladder slides off. The lone block and the distant bell remain, a dimension line between them. | THE MODEL: IMPOSSIBLE |
| 8 | (pause, 1.5 s) | Hold. | |
| 9 | And there it is, in the record books. | The ledger of the two closes returns beside the block. | 2,246.74 → 1,738.74 |

Leaves: the ladder, the ledger. The page dissolves back to cream as the axis closes up to the ordinary decade.

### SC 08 · fat-tails · "Fat tails" · about 1:35 · paper

Starts on: the ordinary decade's histogram with the bell over it, full page.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | One freak day could be waved away. So go back to the ten quiet years, and look closely at the edges of the pile. | The view pushes in on the feet: the vertical axis stretches so single blocks can be counted. | |
| 2 | Beyond three sigma, the bell expects about 7 days out of 2,500. | The area under the bell beyond ±3σ is outlined; it holds seven faint block outlines. | THE BELL: 7 DAYS |
| 3 | Count the blocks. 38. | The real blocks beyond ±3σ fill with terracotta hatching one by one as a counter runs. | THE MARKET: 38 DAYS |
| 4 | Beyond four sigma, the bell allows one day in 63 years. This single decade has 9. | The blocks beyond ±4σ get rings. | BEYOND 4σ · THE BELL: 1 IN 63 YEARS · THE MARKET: 9 IN 10 YEARS |
| 5 | And look at the middle. The real pile stands taller than the bell there. The market has more very quiet days than the model expects, and more violent ones, with fewer in between. | The view pulls back. The piles' excess over the bell is marked at the centre; the bell's excess over the piles at the shoulders. | −1σ TO +1σ · THE BELL: 1,707 · THE MARKET: 1,925 |
| 6 | Statisticians call this shape fat tails. | The two hatched tails are labelled; the tag changes. | FAT TAILS |
| 7 | It did not end in 1987. A fall of 7% in one day is a seven sigma event: the bell allows one in three billion years. Since that October, the Dow has done it nine more times. | A slip slides in: nine dated rows, each with its fall as a hatched bar to scale. | 1987 −8.0% · 1997 −7.2% · 2001 −7.1% · 2008 −7.3% −7.9% −7.7% · 2020 −7.8% −10.0% −12.9% |
| 8 | Why does the bell fail out here? Remember where it comes from: many small pushes, each independent of the others. | The slip slides off. The small arrows of SC 05 return over one central block: up and down mixed, adding to a short arrow. | INDEPENDENT |
| 9 | On most days that describes a market well. But on some days people sell because other people are selling. The pushes stop being independent. They line up. | Over a block in the left tail, the arrows turn one after another to point down, each turning its neighbour, and add into one long terracotta arrow. | NOT INDEPENDENT |
| 10 | So, is the stock market random? From one day to the next, yes. Random enough that a coin can pass for it. | The arrows go. The coin's chart and a real stretch of the price path sit side by side, unlabelled; then the labels appear. | COIN · MARKET |
| 11 | But it is not the coin's kind of random. A coin has no October 1987 in it. A market does. | Under each chart, its largest single step is bracketed: the coin's is the same as every other step, the market's is a cliff. | LARGEST STEP: ½ POINT · LARGEST STEP: −22.6% |

Leaves: the two side-by-side charts. Stays: the histogram, small, for the fact sheet's row.

### SC 09 · fact-sheet-volatility · "Volatility, stamped" · about 0:55 · paper

Starts on: clean paper, the histogram as a small slip at the left.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Here is where you will meet this number in real life. | The fund fact sheet slides onto the page: headings, empty rows. | FUND FACT SHEET |
| 2 | Every investment fund publishes a fact sheet, and on it there is a line called volatility. | One row's heading darkens; the others stay faint. | VOLATILITY |
| 3 | For this fund: 15.8% a year. Funds quote it per year, but it is the same measurement we made. It works out to about 1% a day. | The number is stamped into the row; a small ledger line under it. | 15.8% A YEAR ≈ 1.0% A DAY |
| 4 | You now know exactly what that line is. It is sigma: the width of the pile of the fund's returns. | The small histogram slides beside the row, its ±1σ band lit. | σ |
| 5 | And you know its blind spot. Volatility describes the ordinary days, and it trusts the bell for everything beyond them. | A second, terracotta stamp lands beside the number. The small histogram's tails hatch. | BLIND SPOT: ASSUMES THE BELL |
| 6 | It tells you how rough a normal day will be. It does not tell you how bad the worst day can get. | On the small histogram, the band lights, then the far-left block of 1987 appears at the end of a broken axis. | |
| 7 | On the 19th of October 1987, the bell's answer to that was: impossible. | The page dissolves to dark one last time: the lone block, the distant bell. | THE MODEL: IMPOSSIBLE |
| 8 | The market's answer is still the record. | The number holds alone. | −22.6% |

Ends on: the dark page with −22.6%. End card follows (playlist, subscribe), outside this sheet.

## 7. Length

About 1,650 spoken words in nine scenes. With numbers read out, the written pauses and a two-second tail per scene, that comes to about 11:45: just under the series' 12–18 minute range. Nothing is padded to reach it. If the episode should run longer, the two places with room are SC 05 (the coin: showing a second student's chart that "trends" the other way) and SC 08 (a second market or decade with the same tails).

## 8. Open points

For the creator:

1. **Title:** A, B or C (section 1).
2. **The fact sheet's "15.8% a year".** The episode teaches 1% a day. Line 3 of SC 09 bridges the two in one sentence without explaining the square-root rule, which is episode 5's. The other way is to stamp "1.0% a day" here and let episode 5 convert it.
3. **The histogram's data.** Planned as an unnamed, generated "ordinary decade". The other way is the Dow's own daily closes for 1977–1987 (public data): real counts and a real sigma for the 1987 comparison, at the cost of numbers we do not choose.
4. **The 1987 clipping.** The plan draws our own typeset ledger slips only. A real duotone photograph of the trading floor on that day would suit SC 01, if one can be licensed.

For the pilot (from the series plan): how the formula card's maths is drawn in canvas; final sage values against terracotta; the hatching test export; the dark page's values.

## 9. Next

1. The creator agrees the title, the thumbnail and the first 30 seconds.
2. Plan review of this sheet (Teacher, Art director, Staging, Motion), then revise.
3. Rough blocking pass of SC 01–03, the creator's review, then the rest.
