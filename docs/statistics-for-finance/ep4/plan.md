# Episode 4 · How Many Years Prove a Trader Isn't Just Lucky? · full plan

First draft, 2026-12-01. Script, sentence-and-picture sheet, locked numbers, style and build order. Board `sff-4-skill-or-luck` carries the same nine scenes with this narration; the two tables under Structure and Narration are filled from the board. **Nothing is voiced, drawn or rendered yet.** It follows the [series plan](../series-plan.md) (episode 4) and the creator's revisions of episode 2 ([its plan](../ep2/plan.md)).

## The episode in one paragraph

One fund beat the S&P 500 fifteen years in a row, 1991 to 2005: by coin, 1 in 32,768. In 2008 it lost 55% while the market lost 37. Skill or luck? A record is a small steady push (skill) inside a large swing (luck), and one year is one ball through a board of nails. The Sharpe ratio is the push divided by the swing. Measured from a few years it is an estimate, and the luck in it shrinks only with the square root of the years: the band is about ±2 / √years, so a truly good manager, at 0.5, needs sixteen years to stand clear of zero. Turned around: of a thousand managers with no skill, 193 show 0.5 or better after three years. And losing funds are closed, so only survivors are visible: among 3,000 coin-flipping funds over forty years, the chance that one of them has a fifteen-year streak is 71%.

**One mechanism:** a record is skill plus luck, and luck shrinks with √years. **One twist:** only the survivors are visible. **One formula:** the Sharpe ratio with its error band.

## Style: episode 1's art direction, nothing new

One style across the series (the creator, 2026-11-30 and 2026-12-01). Same look code, sprites, shared parts and design rules as episode 1; sunlit alabaster throughout.

| The series already has | Episode 4 uses it for |
|---|---|
| Serif heading on the page | `Fifteen years in a row`, `Skill or luck?`, `A thousand managers, no skill`, `Regression to the mean` |
| The nickel coin | Fifteen heads over the fifteen years |
| The board of nails and its ceramic balls (episode 1's coin model) | One year is one ball; luck is the nails; skill moves the hopper half a swing |
| Balls piled on a ruler | Piles of averages (1, 4, 16 years); a thousand measured Sharpe ratios |
| The crowd of figurines (kit `crowd3`) | The thousand managers; the funds that close |
| Small mono slips, the crimson-ruled slip | `1 IN 32,768`; `2008 · −55% · −37%`; the fund's assets |
| The formula card, terms underlined in their colours | The kit's `sharpe` formula, band included |
| A plainly typeset archive card | Miller's own words, with their source |
| The seven-row fact sheet, the mark inside its row | Row 5: Sharpe ratio, ten years |

## What changed against the outline

1. **The board of nails carries the mechanism.** The outline had "a small steady push inside a large wobble" as a chart. Here a year is one ball through episode 1's board, luck is the nails, and skill is where the ball is dropped: half of one year's swing to the right. One ball cannot say which hopper it came from, and the viewer sees why.
2. **The rule is seen before it is written.** Three piles of averages from the same hopper (1, 4 and 16 years) are 1, ½ and ¼ wide. Then the formula's second half, ± 2 / √years.
3. **"Why not use daily data?", answered.** Sixteen years is 4,000 trading days, but each day carries 1/250 of the push and about 1/16 of the swing, so the band is the same. It is the objection a viewer who knows some statistics will raise.
4. **Turned around, new.** A thousand managers with no skill: 193 at 0.5 or better after three years, 57 after ten, 23 after sixteen. It is the fact sheet's blind spot as a count.
5. **The twist has a number.** 3,000 funds, a coin each, forty years: 71% that at least one has fifteen heads in a row. Stated as a thought experiment.
6. **Miller's own words** ("maybe 95% luck", Wall Street Journal, 6 January 2005) close the twist, and the episode never says he had no skill.
7. **The fact sheet's own band.** 0.54 over ten years is 0.54 ± 0.63: it still includes zero.
8. **"Push" and "swing"**, not signal, noise and wobble; "noise" is said twice where the ratio is defined.
9. **Nine scenes** (the outline had eight); the formula scene is split into the ratio and the band.

## The approach

As episodes 1 (v3.2) and 2 (v2): a real event as the puzzle, title by about 0:38; every tool arrives because the story needs it; rhetorical questions only; one, then a few, then all (one ball, three piles, a thousand managers, three thousand funds); nothing narrated that the picture already shows; sums on ledgers; no episode numbers spoken. The board of nails is re-explained in two sentences for a viewer who has not seen it.

## Numbers, locked

All checked by calculation on 2026-12-01.

| What | Number |
|---|---|
| Fifteen heads in a row | ½¹⁵ = 1 in 32,768 |
| 2008 | the fund −55.05%, the S&P 500 −37.00% |
| The skilled hopper | +0.5 of one year's swing; a losing year 31% of the time (9 of 30 drawn) |
| The example fund | (10% − 2%) / 16% = 0.5 |
| Luck in an average | 1 year: 1 · 4 years: ½ · 16 years: ¼ |
| The band, ±2 / √years | year 1: ±2.0 · year 4: ±1.0 (−0.5 to 1.5) · year 10: ±0.63 · year 16: ±0.5 (0 to 1.0) |
| Years to clear zero, 4 / S² | Sharpe 1.0: 4 · 0.5: 16 · 0.25: 64 |
| Daily data, the example fund | one day: push 8% / 250 = 0.03%, swing 16% / √250 = 1.0%, ratio 0.03; × √4,000 days = 2.0: the same band |
| A thousand managers, true Sharpe 0, measured ≥ 0.5 | 3 years: 193 · 10 years: 57 · 16 years: 23 |
| The letters | 1,024 → 512 → 256 → 128 → 64 → 32 → 16 → 8 → 4 → 2 → 1 |
| One fund, 40 fair yearly flips, a run of 15 or more | 1 in 2,427 |
| At least one such run among N funds | 1,000: 34% · **3,000: 71%** · 6,000: 92% |
| The fact sheet | (9.4 − 0.9) / 15.8 = 0.54; band ±0.63: −0.09 to 1.17 |

The fuller error width, √((1 + S² / 2) / years), gives 18 years for a Sharpe of 0.5. The episode uses the round rule, 1 / √years, and says "about".

## Structure

| # | Scene id | What it does | Est. time |
|---|---|---|---|
| 1 | `the-streak` | Fifteen years in a row | 0:00–0:41 |
| 2 | `signal-and-noise` | A small push inside a large swing | 0:41–1:28 |
| 3 | `the-ratio` | The Sharpe ratio | 1:28–2:02 |
| 4 | `more-years` | The band narrows with the square root of the years | 2:02–3:33 |
| 5 | `three-good-years` | A thousand managers, no skill | 3:33–4:02 |
| 6 | `the-letters` | Ten right calls in a row | 4:02–4:36 |
| 7 | `survivors` | Only the survivors are visible | 4:36–5:41 |
| 8 | `after-the-streak` | What follows a streak | 5:41–6:23 |
| 9 | `fact-sheet-sharpe` | Sharpe ratio, stamped | 6:23–6:59 |

988 words and 2.5 s of picture pauses. At the narrator's measured pace in episode 1 (0.42 s a written word) that is about **6:59**. It is not padded towards the 12–18 minute range.

## Title, thumbnail, first 30 seconds

To agree before blocking.

**Title.** "How Many Years Prove a Trader Isn't Just Lucky?" (launch) · "Skill or Luck?" (test).

**Thumbnail,** three sketches, lettered by the image model as usual:

- **A.** Fifteen ticks in a row and a crimson cross after them; `15 YEARS` over `SKILL OR LUCK?`.
- **B.** A crowd of grey figurines with one lit in cobalt; `1 IN 32,768?` and under it `NO: 71%`.
- **C.** The narrowing band with `YEAR 16` where it clears the line; `16 YEARS TO PROVE IT`.

I would test A against C.

**First 30 seconds** are SC 01 below.

## Narration and pictures

### 1 · the-streak

Open on the documented record: fifteen years ahead of the S&P 500, odds of 1 in 32,768 by coin, then −55% against −37%. The question, and the promise that the answer is a number of years. Title by about 38 s.

| Line | Words | Picture |
|---|---|---|
| p0101 | From nineteen ninety-one to two thousand five, one mutual fund beat the American stock market every single year. Fifteen years in a row, after fees. | The serif heading `Fifteen years in a row`. Fifteen year tiles land one by one, `1991` to `2005`, each with a tick: `BEAT THE S&P 500`. Under the row: `LEGG MASON VALUE TRUST · AFTER FEES`. |
| p0102 | If beating the market were a coin flip, the odds of that are one in 32,768. Its manager, Bill Miller, became famous for it. | The nickel coin lands heads fifteen times, one over each tile; a tally: `½ × ½ × … × ½ = 1 IN 32,768`. The name `BILL MILLER` under the fund's. |
| p0103 | Then, in two thousand eight, the fund lost 55%, in a year when the market lost 37. | A crimson-ruled slip: `2008`, two bars to scale hanging below zero: `THE FUND −55%`, `S&P 500 −37%`. |
| p0104 | So was the streak skill, or was it luck? There is a proper way to ask that, and the answer is a number of years. | The heading changes to `Skill or luck?`; the fifteen ticks stay, greyed. |
| p0105 | *pause 2.5 s* | The row of tiles flattens into the rising cobalt S-curve, the sphere rolls in and settles; the title on the left, not spoken. |

### 2 · signal-and-noise

One unit event: a year is one ball through the nails. Skill only moves where the ball is dropped, by much less than the nails scatter it, so one year says nothing.

| Line | Words | Picture |
|---|---|---|
| p0201 | Every investment record is two things mixed together. One is skill: a small, steady push in the manager's favor, the same every year. The other is luck: a swing that's different every year, and far larger than the push. | One year's return as a bar in two pieces: a short cobalt piece, `SKILL · THE SAME EVERY YEAR`, and a long stone piece that changes length and side as five years flick by, `LUCK`. |
| p0202 | Think of a year as one ball falling through a board of nails. Luck is the nails. A manager with no skill drops the ball above the centre. A skilled manager drops it slightly to one side. | Episode 1's board of nails. A stone ball is dropped from a hopper above the centre line, `NO SKILL`. The hopper slides a little to the right, a cobalt marker on it, `SKILL`, and a second ball is dropped. A ruler under the bins in units of one year's swing; the hopper stands at `+0.5`. |
| p0203 | From one ball, you can't tell which manager dropped it. Even the skilled one lands on the losing side three years in ten. | The two balls lie in their bins, unlabelled. Then thirty years from the skilled hopper: nine land left of zero, ringed crimson. `3 YEARS IN 10 · A LOSING YEAR`. |
| p0204 | So what matters is how big the push is next to the swing. | Two dimension lines under the board: `PUSH`, short, cobalt; `SWING`, long, stone. Between them: `PUSH ÷ SWING`. |

### 3 · the-ratio

Name the ratio and give it a scale: return over cash, divided by volatility. A half is good; the market itself is near 0.4.

| Line | Words | Picture |
|---|---|---|
| p0301 | That's what the Sharpe ratio measures. Take the fund's average yearly return, subtract what plain cash earned, and divide by the fund's volatility, its typical yearly swing. | The formula card, first in words, `(AVERAGE RETURN − CASH) ÷ VOLATILITY`, then the symbols set over them, `S = (r − r_f) / σ`, underlined: the return in stone, σ in cobalt. Thin lines from its top to `PUSH` and from its bottom to `SWING`. |
| p0302 | A fund that averages 10% while cash pays 2, with a 16% swing, has a Sharpe ratio of one half. Each year, its edge is half the size of its noise. | A ledger under the card: `(10% − 2%) / 16% = 0.5`. Under the board the push and swing lines redraw to scale, one half the other. |
| p0303 | One half is a good record. The stock market as a whole has earned something near 0.4 over the long run. | A ruler of Sharpe ratios from 0 to 1 with three marks: `NO SKILL · 0`, `THE STOCK MARKET, LONG RUN · ABOUT 0.4`, `0.5`. |

### 4 · more-years

The episode's main picture: the luck in an average shrinks with the square root of the years, so the band round a true Sharpe of 0.5 is ±2 / √years and clears zero only at year 16.

| Line | Words | Picture |
|---|---|---|
| p0401 | But a measured Sharpe ratio is an estimate, built from a handful of years, and every one of those years carries a full dose of luck. | The skilled manager's first years land one by one on the ruler; a marker for their running average jumps about with each: `MEASURED SHARPE`, changing. |
| p0402 | Averaging helps, slowly. The luck in an average of four years is half the luck in one. To halve it again takes sixteen. Noise shrinks with the square root of the number of years. | Three piles of averages from the same hopper, one above the other: `1 YEAR`, `AVERAGE OF 4`, `AVERAGE OF 16`; dimension lines across them read `1`, `½`, `¼`. `LUCK ∝ 1 / √YEARS`. |
| p0403 | For a Sharpe ratio that gives a simple rule: the uncertainty is about one over the square root of the years, and to be reasonably sure, you allow twice that on either side. | The formula card gains its second half: `± 2 / √years`; small under it: `ABOUT 95% OF THE TIME`. |
| p0404 | So take a manager whose true Sharpe ratio is one half, and watch the band around the measurement. After four years it runs from minus a half to one and a half. It doesn't clear zero until year sixteen. | The chart: years 1 to 20 across, Sharpe ratio up. A cobalt dashed line at `TRUE 0.5`, an ink dashed line at `SHARPE = 0`. The cobalt band draws year by year: at year 4 its edges read `−0.5` and `1.5`; at year 16 its lower edge meets the zero line: `YEAR 16`. |
| p0405 | Sixteen years of data before a genuinely good manager can be told from one with no skill at all. Halve the skill, and it takes sixty-four. | A slip: `SHARPE 1.0 · 4 YEARS` · `0.5 · 16 YEARS` · `0.25 · 64 YEARS`. |
| p0406 | And looking more often doesn't help. Sixteen years is four thousand trading days, but each day carries one two hundred and fiftieth of the push and about a sixteenth of the swing. Four thousand of those tiny ratios add up to exactly the same band. What narrows it is the length of the record, not how often you read it. | The chart's sixteen years subdivide into `4,000 TRADING DAYS`. Beside it one day on the board: the hopper a hair from the centre. `ONE DAY · PUSH 0.03% · SWING 1%`. Then `4,000 DAYS · THE SAME BAND`, the band unchanged. |

### 5 · three-good-years

The same rule from the other side: with no skill at all, 193 managers in a thousand show a Sharpe of 0.5 or better after three years, 57 after ten, 23 after sixteen.

| Line | Words | Picture |
|---|---|---|
| p0501 | Now turn it around. Take a thousand managers with no skill whatsoever, and give them three years. | The serif heading `A thousand managers, no skill`. A crowd of a thousand stone figurines; over them the hopper stands on the centre line; each gets three balls. |
| p0502 | 193 of them show a Sharpe ratio of one half or better. Nearly one in five looks like a star, on luck alone. | Their measured Sharpe ratios pile as stone balls on the ruler round `0`. A line at `0.5`; the pile beyond it is ringed and counted: `193`. Those figurines step forward out of the crowd. |
| p0503 | After ten years, 57 still do. After sixteen, 23. | The pile narrows: `10 YEARS · 57`; and again: `16 YEARS · 23`. Figurines step back into the crowd each time. |
| p0504 | A three year record tells you almost nothing about the manager. It mostly tells you which way the nails fell. | The three-year pile once more with the band `± 2 / √3 = ± 1.15` laid across it, wider than the pile's ringed part is far from zero. |

### 6 · the-letters

A thought experiment, said and tagged as one: halve 1,024 people ten times and one of them holds a perfect record made of nothing. What the last person cannot see is the twist's subject.

| Line | Words | Picture |
|---|---|---|
| p0601 | A thought experiment shows how far luck alone can go. Send a letter to 1,024 people predicting next week's market: tell half of them up, and half of them down. | The tag `A THOUGHT EXPERIMENT`. A block of 1,024 small card slips; half turn face up as `UP`, half as `DOWN`. |
| p0602 | The week after, write only to the half who got the right call, and split them again. Ten weeks on, one person has received ten correct predictions in a row, from someone who never knew anything. | Each week the wrong half falls away: `1,024 → 512 → 256 → 128 → 64 → 32 → 16 → 8 → 4 → 2 → 1`, a week counter running to 10. |
| p0603 | That person sees a perfect record. What they can't see is the 1,023 others. | The last slip, large, with ten ticks on it. Behind it the 1,023 discarded slips return, greyed. |

### 7 · survivors

The twist: losers leave the tables, so what is visible is the survivors, and the right question is whether some fund would have such a streak. For 3,000 coin-flipping funds over 40 years: 71%. Miller's own words.

| Line | Words | Picture |
|---|---|---|
| p0701 | Fund records work the same way, with nobody running the scheme. Thousands of funds start. The ones that fall behind are closed or merged into others, and their records leave the tables. | The crowd of figurines as funds, each on a small card with its record; a year counter runs. Each year some sink under the page's edge and their cards go with them: `CLOSED OR MERGED`. |
| p0702 | Over twenty years, about seven in ten American stock funds disappear like that. What's left to look at is the survivors. | At `20 YEARS` seven figurines in ten are gone, their outlines left on the page. `ABOUT 7 IN 10 GONE`; source line `S&P SPIVA U.S. SCORECARD`. |
| p0703 | So ask the streak question again, the right way round. Not: what are the odds that this fund beats the market fifteen years running? But: among every fund there has been, what are the odds that some fund does? | Two slips: `THIS FUND, THESE 15 YEARS · 1 IN 32,768`, which steps back; and `ANY FUND, ANY 15 YEARS · ?`. |
| p0704 | Give three thousand funds a coin and forty years. The chance that at least one of them flips fifteen heads in a row is 71%. | A strip of 3,000 rows by 40 years of coin flips as small ticks; the camera eases back over it and finds one row with fifteen in a row, lit. `3,000 FUNDS · 40 YEARS · 71%`. |
| p0705 | A streak like that was more likely than not to happen to somebody. It happened to Bill Miller, and he said so himself: he called it an accident of the calendar, and put it at maybe 95% luck. | A plainly typeset archive card on warmer stock: `We've been lucky. Well, maybe it's not 100% luck, maybe 95% luck.` · `BILL MILLER · THE WALL STREET JOURNAL · 6 JANUARY 2005`. |

### 8 · after-the-streak

Fairness, then the name: a streak cannot settle skill; what follows is regression to the mean, because only the skill carries over. The fund's documented end.

| Line | Words | Picture |
|---|---|---|
| p0801 | None of this says he had no skill. It says a streak can't settle the question. | The fifteen ticks from the opening with the band from the main picture laid behind them; a slip: `A STREAK CAN'T SETTLE IT`. |
| p0802 | And what tends to come after one has a name: regression to the mean. A record is skill plus luck, and only the skill carries over. After an extreme run, the luck is drawn fresh, so the next years tend to sit closer to average. | `Regression to the mean` large in the serif. The record's bar in two pieces again: the short cobalt piece carries over to each next year unchanged; the long stone piece is drawn fresh each year, and the running average slides back towards the cobalt line. |
| p0803 | For this fund, they sat well below it. Its assets fell from sixteen and a half billion dollars to just over four in a single year, and in two thousand twelve Miller handed it to another manager. | A crimson-ruled slip: `ASSETS · $16.5 BILLION → $4.3 BILLION IN ONE YEAR` · `LOSSES AND WITHDRAWALS`; then `2012 · A NEW MANAGER`. |

### 9 · fact-sheet-sharpe

Stamp the Sharpe ratio with the length of its record, lay the band over it (0.54 ± 0.63 still includes zero), and close on the hook.

| Line | Words | Picture |
|---|---|---|
| p0901 | So here is how to read the number on a fact sheet. Sharpe ratio: 0.54, over ten years. | The seven-row fact sheet, `Global Equity Fund`, four rows filled with their marks. In the fifth, `SHARPE RATIO · 10 YEARS`, `0.54` is written. A ledger card beside it: `(9.4 − 0.9) / 15.8 = 0.54`, `CASH 0.9%`. |
| p0902 | Ten years puts the band at 0.63 on either side. This fund's true Sharpe ratio could be above one. It could also be zero. | Beside the row, the band at year 10 as a bar: `0.54 ± 0.63`, from `−0.09` to `1.17`, with the `SHARPE = 0` line inside it. |
| p0903 | The number is real. The record is just too short to say what it means, and nearly every record is. | The rubber stamp leaves `THREE GOOD YEARS PROVE LITTLE` inside the row. |
| p0904 | Fifteen winning years look like proof. Among thousands of funds, they are also what luck looks like, when you only ever meet the winner. | The opening's fifteen ticks; the camera pulls back and they are one lit row among the three thousand. |

## Facts and sources

| Fact | Source | Status |
|---|---|---|
| Every worked figure in the table above | Calculation, 2026-12-01 | Checked |
| Legg Mason Capital Management Value Trust beat the S&P 500 after fees for 15 consecutive years, 1991 through 2005; handed to Sam Peters in 2012 | Wikipedia, Bill Miller (investor), read 2026-12-01 | Checked |
| Miller's words on the streak ("an accident of the calendar … maybe 95% luck") | Wikipedia, citing Ian McDonald, The Wall Street Journal, 6 January 2005 | To read in the Journal itself before publishing |
| The fund's 2008 return, −55.05% | Its report filed with the SEC | Found by search, not opened: to read at the source |
| The S&P 500's 2008 return, −37.00% | Callan Periodic Table 1989–2008 | Checked |
| Assets $16.5 billion → $4.3 billion in the year to December 2008 | Columbia Journalism Review, citing Morningstar | Found by search: to read at the source |
| About 7 in 10 US stock funds merged or liquidated over 20 years | S&P SPIVA U.S. Scorecard, year-end 2020 and 2021 | Found by search: to read in the scorecard |
| The stock market's long-run Sharpe ratio, about 0.4 | (11.9% − about 3.3%) / 19.3%; the Treasury bill average is from memory | To verify before scripting |
| Mlodinow's estimate for a similar question, about 75% | The Drunkard's Walk, as reported on Wikipedia | Not used in the narration; it agrees with the 71% computed here |

## Decisions for the creator

1. **The board of nails again.** It is episode 1's machine, used here for a new idea (skill moves the hopper). I think that is the series' recurring object doing its job; if you would rather each video had its own machine, the alternative is a target with a slightly shifted aim.
2. **The 71% thought experiment.** The 3,000 funds and 40 years are my round figures, stated on screen as such. With 1,000 funds it is 34%, with 6,000 it is 92%.
3. **Quoting Miller.** One sentence, set plainly with its source. It needs reading in the Journal first; without it the scene ends on the 71%.
4. **"Became famous for it".** I did not use the superlatives usually attached to him ("greatest of his generation"), because I have no source for them.
5. **The sheet's cash rate.** A Sharpe of 0.54 with the sheet's 9.4% and 15.8% implies cash at 0.9%. It appears once, on the ledger beside the sheet.
6. **Length:** about 7 minutes, the shortest so far, and not padded. If you want more in it, the strongest addition is a second documented record read through the band (a long real one that does clear zero), which needs sourcing first.
7. **Title and thumbnail** as above.

## Left out on purpose

Hypothesis tests, p-values and t-statistics by name; Mauboussin's 1 in 2.3 million and the argument over it; fees and whether funds beat the market on average; anything that reads as a recommendation for or against a fund or a manager.

## Build (nothing started)

After episode 3, in the series' order: the creator agrees title, thumbnail, first 30 seconds and this script → script review by three readers → the four "to read at the source" facts settled → voice → `scripts/sff.mjs setup` → per scene: staging plan on the real clock → four plan reviewers → stage → frame reviewers. **Pilot first:** SC 02 (the board with two hoppers) and SC 04 (the band).

| Picture | From the kit / episode 1 | New part |
|---|---|---|
| The fifteen years (SC 01, 08, 09) | `tile3`, `coin3`, `card`, `bars` | `streak`: the row of year tiles and ticks |
| The board with two hoppers (SC 02–05) | `galton3`, `galtonBall`, `pile3`, `dimLine` | a hopper offset on `galton3` |
| The ratio (SC 03, 04) | `formulaCard('sharpe')`, `ledger`, `axisX` | none |
| Piles of averages; the thousand measured ratios (SC 04, 05) | `pile3`, `ball3`, `crowd3`, `figure3` | `averages`: piles of T-year averages |
| The band (SC 04, 08, 09) | `plotBox`, `linePath`, `axisX`, `axisY` | `band`: ±2 / √years round a true value |
| The letters (SC 06) | `card` | `letters`: the halving block |
| Funds closing; the strip of flips (SC 07, 09) | `crowd3`, `figure3`, `card` | `flipstrip`: 3,000 × 40 ticks with one lit row |
| The fact sheet (SC 09) | `sheet`, `factSheet` (row 4), `stampStrike`, `stampMark` | none |
| The sting | `sting` | none |
