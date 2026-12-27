# The mental game, in numbers · pilot: the losing streak your brain can't accept

Script v1, 2026-12-11. The creator chose this episode (C2 in [plan.md](plan.md)) as the pilot: "Go with C2 … as the pilot". Their reasons: the numbers are the story rather than an add-on; it sits in the proven "maths of trading" lane; it fits a flat style with one mascot, coloured squares and a coin; and it ends on a natural setup for the revenge-trading episode, which now comes second. This file holds the script, the sentence-and-picture sheet, the locked numbers and the decisions still open. Voiced on 2026-12-11 on board `mg-1-losing-streaks` (VoiceStudio VoxCPM2, the statistics channel's narrator, profile 26df0f64): 7:01. Nothing is staged or built yet.

## The episode in one paragraph

In 1913 a roulette wheel at Monte Carlo landed on black 26 times in a row, and the crowd bet on red because red was "due". Traders make the same mistake about losing streaks, reading meaning into a run of losses. A coin that pays 1.2R on heads and costs 1R on tails is a winning strategy, and it still hands a trader eight losses in a row in June. The reason is plain arithmetic: about 63 losing streaks start in a year, half of them reach a second loss, half of those a third, and the halving runs out at about seven. Lower the win rate and keep the same edge, and the normal worst streak stretches from 7 to 9 to 15. Give the coin to 1,000 traders, and after a year 73 of them are down with a winning strategy; one lost sixteen in a row, another never lost more than five. Tendler calls the feeling that follows "injustice tilt". It comes from a scale weighed wrongly: mistakes get filed as bad luck, and lucky breaks as skill. Knowing the odds doesn't cure it, as Tendler says himself, and results can't settle it either: after a full year only 3 traders in 10 could tell this edge from none by their profit, and 4 in 5 need about 950 trades. So confidence pinned to profit lurches with every streak, and the same trader's eight-win run in October felt like skill. The streak costs a few R; quitting after it throws the edge away, and going big adds a risk the strategy never planned. So write your strategy's normal streak and drawdown on a card before they come.

**One mechanism:** a streak survives each trade with the loss rate, so the count of streaks halves at every step. **One twist:** at the same edge, a lower win rate means a longer normal streak; you pick your streak when you pick your win rate. **One formula:** streaks of length *k* in a year ≈ trades × win rate × loss rate^*k*; the typical worst streak is where that reaches 1. **Tools:** the streak card (normal worst streak, normal drop, and how often a review line would go off by chance); Tendler's luck log; confidence pinned to execution and the edge, not to profit.

## Look (proposed, the creator's call)

- **World:** the statistics channel's look, [Ledger](../statistics-for-finance/look-ledger.md). That means cream graph paper with cobalt, crimson, slate and ink, a heavy serif heading over a thick rule, and mono labels. Flat front view throughout, with no camera moves into perspective.
- **The trader is the bean** (library/characters/bean), the faceless round mascot from the creator's reference: an ink body (not navy, which reads as cobalt, the colour of a win), two cream dot eyes, thin limbs; a limbless silhouette in the crowd. It is a drawn character, not a person, so the no-people rule holds. The crowd is the same bean ×1,000, standing still and blinking.
- **Colours carry one meaning each.** A win is cobalt and a loss is crimson, as a square tile each; skipped is slate outline; no green. R is written `R` in mono caps. 1R = $100, said once.
- **Things, not charts.** The coin, tiles, strips, the crowd, a balance scale and an index card. A chart appears only as what the tiles leave behind (the equity line under the strip).
- **Readable muted.** Every number said is a number shown. Captions never repeat the narration; labels, numbers and term names stay (INJUSTICE TILT, 1R).

## Numbers, locked

All from `scripts/mental-game/streaks.py` (exact odds by dynamic programming; the crowd is 1,000 traders × 250 trades, `random.Random(197)`, picked because its counts sit on the exact odds). `--json` writes every trader's 250 trades for the build.

| Number | Value | Where |
|---|---|---|
| The coin | win 50%, +1.2R a win, −1R a loss; +0.1R a trade, +25R over 250 trades | 2 |
| Trader #188's first ten | L W W W W W L W L W → +5.4R | 2 |
| #188's longest streak | 8, trades 117–124 (June); trade numbers count from 1 | 2–3 |
| #188's year | 125 wins, +25.0R (exactly the coin's average); 64 losing streaks, 32 reach 2, 12 reach 3, 10 reach 4, then 4, 1, 1, 1 | 3–4 |
| Losing streaks reaching *k*, expected in a year | 63 · 31 · 16 · 8 · 4 · 2 · 1 (exact: 62.75, 31.25, 15.56, 7.75, 3.86, 1.92, 0.96; the simulated crowd's average 62.8, 31.2, 15.4, 7.8, 3.8, 1.9, 1.0) | 4 |
| P(longest ≥ *k*), win 50%, 250 trades | ≥5: 98.6% · ≥7: 62.7% · ≥8: 38.4% · ≥10: 11.2% · ≥12: 2.9% (1 in 35) · ≥14: 0.7% | 1, 4, 10 |
| Same, 750 trades (three years) | ≥7: 95.0% | 4, 9 |
| Average wait for 7 in a row | 254 trades | 4 |
| Same edge, three win rates | 50% at 1.2R · 40% at 1.75R · 25% at 3.4R (each +0.1R) → median worst streak 7 · 9 · 15; the formula's *k* 7.0 · 9.0 · 14.4 | 5 |
| Win 40%: P(≥10) | 45.2% | 5 |
| Win 25%: P(≥15) | 56.9% | 5 |
| The crowd, down money | after 20 trades 407 · 63 trades 226 · 250 trades 73 (exact: 41.2%, 22.5%, 7.3%) | 1, 6 |
| The crowd, longest streaks | 4: 17 · 5: 105 · 6: 241 · 7: 263 · 8: 164 · 9: 95 · 10: 52 · 11: 36 · 12: 18 · 13: 3 · 14: 3 · 15: 0 · 16: 3; ≥7: 637, ≥10: 115 | 1, 6 |
| The crowd's year | −30.0R to +75.6R, median +25.0R; bottom hundred average −5.0R, top hundred +55.1R | 6 |
| Trader #263 | 16 in a row, trades 60–75 (late March to mid April), year −30.0R | 6 |
| Trader #949 | longest 5, year +75.6R | 6 |
| The crowd's biggest fall (a high to a later low) | median 12.2R, nine-tenths mark 19.8R | 6, 10 |
| Traders whose profit tells this edge from none (95%, two-sided; a trade's spread ±1.1R) | 30% after 250 trades (the crowd: 296 of 1,000) · 50% after 465 · 80% after about 950 | 8 |
| #188's longest winning run | 8, trades 202–209 (October) | 8 |
| Quit after 7 in a row | 62.7% quit in year one, 95.0% within three years | 9 |

## Structure

| # | Scene id | The question it answers | Time |
|---|---|---|---|
| 1 | `twenty-six-blacks` | Why does a streak feel like it means something? | 0:00–0:31 |
| 2 | `the-coin` | What does a winning strategy look like? | 0:31–1:12 |
| 3 | `one-year` | Was June bad luck? | 1:12–1:34 |
| 4 | `why-seven` | Why seven, and how do I work out mine? | 1:34–2:47 |
| 5 | `same-edge` | What does my win rate do to my streaks? | 2:47–3:29 |
| 6 | `a-thousand-traders` | What does the same edge look like across a crowd? | 3:29–4:31 |
| 7 | `the-scale` | Why do I feel cursed? | 4:31–5:06 |
| 8 | `results-lie` | Why can't my results settle it? | 5:06–5:43 |
| 9 | `after-the-streak` | Where does the real damage come from? | 5:43–6:12 |
| 10 | `streak-card` | What do I do with this? | 6:12–6:44 |
| 11 | `sign-off` | What's next? | 6:44–7:01 |

1,207 words. Times are the voice's, as laid out on the board: **7:01** with a 2.2 s title hold and 5 s of end screen, at a median of about 3.9 syllables a second (the narrator's v3 median is 4.05). The estimate was 6:49. Two lines were reworded for the voice, which swallowed a word in three takes each: "As the streak grew" became "As the streak went on" (heard as "street"), and "For four in five" became "For four out of five" (heard as "four and five"). Not padded: see decision 6.

## Title, thumbnail, first 30 seconds

**Titles,** for the three-title test:

1. "Why a Winning Strategy Loses 7 Times in a Row" (launch). Its promise is on screen at about 0:22 (637 of 1,000).
2. "The Losing Streak Your Brain Can't Accept". Kept by 0:17 (the crowd at Monte Carlo, then traders).
3. "Losing Streaks Are Normal. Here's the Math." Kept at about 0:22, and the maths starts at 0:28.

**Thumbnails,** whole pictures lettered by the image model, judged at a tenth of full size, with "no hands, no people" in every prompt:

- **A.** A row of cobalt tiles with seven crimson tiles in the middle. The bean stands on the last crimson tile, looking back along the row. `7 IN A ROW` in the heavy serif, `= NORMAL` in crimson.
- **B.** The 40 × 25 crowd of beans, 637 of them lit crimson. `637 / 1000`. Small: `SAME STRATEGY`.
- **C.** Two beans on one base line, the same coin above both. `+76R` in cobalt over one and `−30R` in crimson over the other. `SAME COIN`.

I would test A against C.

**Hook A (chosen by the creator, 2026-12-11): Monte Carlo, 1913.** A documented moment, the crowd's mistake, the turn to traders, and the title's number. Ends at about 0:28.

**Hook B (the crowd first), not used,** kept as a fallback version of scene 1:

> Give a thousand traders the exact same winning strategy, and let them trade it for a year. Six hundred and thirty-seven of them will lose seven trades in a row. Seventy-three will end the year down money. Not one of them did anything wrong, and most of them will decide the strategy is broken.

With B, the Monte Carlo story moves into scene 8 ("The crowd at Monte Carlo made the same mistake in nineteen thirteen…").

Why A: the sorting video's lesson (2026-12-11) was that a setup sentence, even over a lively picture, is not a hook; a real moment is. B's numbers still land at about 0:22 inside A. After the script was written I suggested B instead, because B's promise lands in about 5 s and the 1913 story has no source from 1913 that I could find. The creator kept A ("Keep Monte Carlo").

## Narration and pictures

Words in *italics* are the word an event falls on. `Code` is what is on screen.

### 1 · twenty-six-blacks (hook)

With the sound off, the viewer learns: black came up 26 times in a row; the crowd bet on red; seven losses in a row reads as "broken"; 637 of 1,000 same-strategy traders get one.

| Line | Words | Picture |
|---|---|---|
| p0101 | On the eighteenth of August, nineteen thirteen, a roulette wheel in Monte Carlo landed on black twenty-six times in a row. | An ink-halftone photo of the Monte Carlo casino (public domain) with tape, `MONTE CARLO CASINO`, the date stamp `18 AUG 1913`. On *roulette wheel* a flat wheel slides in; ink squares leave it one per spin into a row, slowly then fast, the counter landing on `26` as *twenty-six* ends; `BLACK × 26`. Staging: [plans/01-twenty-six-blacks.md](plans/01-twenty-six-blacks.md). |
| p0102 | As the streak went on, the crowd piled money onto red, because red was due. It wasn't. The wheel has no memory. | On *piled money onto red* crimson chips drop onto a `RED` cell. A dashed empty `?` square at the row's end. On *It wasn't* the wheel's 18 red pockets pulse one by one to `18 OF 37 POCKETS ARE RED`; nothing turns red. On *no memory* one slate marker runs along the row: `SAME CHANCE · EVERY SPIN`. |
| p0103 | Traders read their losing streaks the same way. Seven losses in a row, and the strategy must be broken. | The roulette leaves. The bean stands at the right; `ONE TRADER · ONE TRADE PER TILE`, a key `■ WIN ■ LOSS`, ten tiles drop in with `8 OF 10 TRADES WON`. On *Seven* seven crimson tiles drop in, counted `1 … 7`. On *broken* a slate thought tag over the bean, `BROKEN?`, a question; nothing cracks. |
| p0104 | So give a thousand traders the same winning strategy for a year. Six hundred and thirty-seven of them will lose seven in a row. | Zoom out: the bean becomes one of a 40 × 25 crowd. On *year* a month ruler, a counter and a key (`7 LOSSES IN A ROW`). Beans turn crimson on the trade where each first hits seven in a row, the counter landing on `637 / 1,000` on *thirty-seven*. On *in a row* the title rises: `Why a Winning Strategy Loses 7 Times in a Row`, held 2 s. |

### 2 · the-coin

Sound off: heads +1.2R, tails −1R; +0.1R a trade; ten trades +5.4R; then a run of eight losses starts.

| Line | Words | Picture |
|---|---|---|
| p0201 | Here's the strategy. It's a coin. Heads, you win 1.2 times what you risked. Tails, you lose what you risked. Traders call that amount 1R. Think of it as a hundred dollars. | Back to one bean. The flat coin flips once above it. On *Heads* the coin shows its H face and a cobalt card `+1.2R` slides out; on *Tails* its T face and a crimson card `−1R`. On *1R* a mono slip: `1R = $100`. |
| p0202 | Half the time you win a hundred and twenty, half the time you lose a hundred, so every trade is worth ten dollars to you on average. That's an edge. It's small, but it's real, and over two hundred and fifty trades a year it adds up to 25R. | Two stacks of dollar bars, `+$120` and `−$100`, settle against each other and leave a sliver, `+$10`. On *two hundred and fifty* the sliver copies itself along a ruled line into a strip of 250 slivers, `+25R`. |
| p0203 | Our trader takes it. Loss. Win, win, win, win, win. Loss, win, loss, win. Ten trades, up 5.4R, and the coin feels like it's on their side. | Trader #188's real first ten: the coin flips over the bean on each word and each result drops into a row as a tile (crimson L, cobalt W). A mono tally above runs `−1.0 · +0.2 · +1.4 · … · +5.4R`, and an ink equity line grows under the tiles. |
| p0204 | Then, in June, this happens. | The row runs on fast through trades 11–116 (a blur of tiles and the tally climbing), then slows at trade 117. |

### 3 · one-year

Sound off: eight losses in a row, −8R; the whole year has many red patches; it ends at +25R.

| Line | Words | Picture |
|---|---|---|
| p0301 | Eight losses in a row. Eight hundred dollars gone in a week and a half, on the same coin it always was. | Eight crimson tiles fall one per beat, counted `1 … 8`; the tally drops `−8R` and the equity line steps down eight times. The bean takes a step back after the fifth. On *same coin* the coin flips once more over the bean: still `+1.2R / −1R`. |
| p0302 | Here's the whole year: two hundred and fifty trades. The streak that hurt in June is one patch of red among dozens. | The row folds into a calendar block of 250 tiles, 10 rows of 25. The June run is outlined in ink; on *dozens* every other losing run gets a thin crimson outline too. |
| p0303 | And the year ends up 25R, exactly what the coin promised. So was June bad luck? It wasn't even unusual. | On *25R* the tally lands on `+25.0R` and the strip of 250 slivers from scene 2 slides in beside it, the same length. On *unusual* the outlined June run lifts out of the block. |

### 4 · why-seven (the mechanism and the formula)

Sound off: one streak followed flip by flip; 64 streaks in this year, roughly halving at each length; on average 63, 31, 16, 8, 4, 2, 1; the formula; 63% for seven, 95% over three years.

| Line | Words | Picture |
|---|---|---|
| p0401 | Here's why. This year had sixty-four losing streaks, half of them a single loss. | Every losing run in #188's year lifts out of the calendar as a crimson strip and they sort into stacks by length on one base line: a tall stack of 1s, then 2s, 3s… `64` over the first stack. |
| p0402 | Follow one. A loss. Does it reach two? That's a coin flip, and it's a loss. Three? Loss again. Four? A win, and it stops at three. | One crimson strip comes forward. The coin flips over its end at each question; tails adds a tile (`2`, `3`), heads lays a cobalt cap and the strip drops into the 3s stack. |
| p0403 | Every streak lives or dies on the same flip, so at each step about half of them end. Thirty-two made it to two. Twelve of those got to three, and so on down. | Counts write over each stack as it is named: `32`, then `12 · 10 · 4 · 1 · 1 · 1`. |
| p0404 | On average, the halving comes out clean: sixty-three, thirty-one, sixteen, eight, four, two, one. That one is your seven. | A dotted ink outline of the expected staircase lays over the stacks, its numbers written as said: `63 31 16 8 4 2 1`. On *seven* the last step lights. |
| p0405 | So here's the formula. The number of streaks at least that long, in a year, is about your trades, times your win rate, times your loss rate for every loss in the streak. Where that falls to one is your normal worst streak. | The formula card: `STREAKS OF k OR MORE ≈ TRADES × WIN RATE × LOSS RATE^k`. On *falls to one* it fills in: `250 × 0.5 × 0.5⁷ ≈ 1`, and `k = 7` is underlined in crimson. |
| p0406 | Worked out exactly, a coin-flip strategy has a 63% chance of seven in a row in any one year. Five in a row is close to certain. Over three years, seven in a row is a 95% chance. | Three slips on one line, each with a strip of crimson tiles: `≥5 · 98.6%`, `≥7 · 62.7%`, `≥7 IN 3 YEARS · 95.0%`. |
| p0407 | On average, a run of seven comes once every two hundred and fifty-four trades. Trade once a day, and that's about once a year. | A ruler of 254 ticks; one crimson block of seven at its end. On *once a day* the ruler is marked `JAN … DEC`. |

### 5 · same-edge (the twist)

Sound off: three strategies, same +0.1R; their normal worst streaks 7, 9, 15.

| Line | Words | Picture |
|---|---|---|
| p0501 | And that's a strategy that wins half the time. Plenty win less often and make up for it with bigger wins. | The coin becomes a flat spinner, half cobalt and half crimson. Beside it two more spinners: 40% cobalt and 25% cobalt. |
| p0502 | So give three traders the same edge, ten dollars a trade, three ways: win half the time at 1.2R, forty percent at 1.75R, or a quarter of the time at 3.4R. | Under each spinner a card: `50% · +1.2R`, `40% · +1.75R`, `25% · +3.4R`; on *same edge* one cobalt `+0.1R` tag stamps onto all three. |
| p0503 | Same money on average. Very different years. Their normal worst streaks are seven, nine and fifteen. | Each spinner runs a year of tiles below it; its longest run lifts out as a crimson strip, lengths `7 · 9 · 15`, all three strips side by side on one base line. |
| p0504 | At forty percent, ten in a row comes in almost half of all years. At a quarter, fifteen in a row is the typical year. | Slips under the second and third strips: `≥10 · 45%`, `≥15 · 57%`. |
| p0505 | So when you pick a win rate, you're also picking your streak, and the formula tells you roughly which one before the market does. | The formula card slides back over the three strips and fills in for each in turn, beside the strip's length: `7.0`, `9.0`, `14.4`. |

### 6 · a-thousand-traders (the main picture)

Sound off: 1,000 identical beans; 407 down after a month, 226 after a quarter, 73 after a year; longest streaks 4 to 16; −30R and +76R; INJUSTICE TILT; bottom hundred −5R, top hundred +55R; deepest drops 12R typical, 20R for one in ten.

| Line | Words | Picture |
|---|---|---|
| p0601 | Back to the coin, and back to those thousand traders, every one with exactly the same edge. | The 40 × 25 crowd again; every bean has the same small coin over it. |
| p0602 | After one month, four hundred and seven of them are down money. After three months, two hundred and twenty-six. After a whole year, seventy-three traders with a winning strategy have lost money. | A month counter in the corner. Beans turn crimson when they are below zero and back to ink when they climb over it. The count is on screen: `407` at month one, `226` at month three, `73` at month twelve. |
| p0603 | Their longest streaks spread out from four all the way to sixteen. | The beans walk into columns by their longest streak, a histogram made of beans, `4 … 16`, the tallest column at 7. |
| p0604 | This one lost sixteen in a row in the spring and ended the year 30R down. This one never lost more than five and ended 76R up. Same coin. | Two beans step out of the crowd: #263 from the 16 column, #949 from the 5 column. Under each, its year as a strip of tiles: #263's sixteen crimson in a row outlined, `−30R`; #949's, `+76R`. On *Same coin* one coin flips above both. |
| p0605 | If you were the first one, you'd feel cursed. Jared Tendler, a mental game coach for traders, calls what comes next injustice tilt: the feeling that you get more bad luck than you deserve, and that the market owes you. | #263 alone. On *Jared Tendler* a credit slip: `JARED TENDLER · THE MENTAL GAME OF TRADING (2021)`. On *injustice tilt* a torn card slip with a marker underline: `INJUSTICE TILT`. |
| p0606 | But a crowd always has a bottom tenth. Here, the bottom hundred averaged minus 5R and the top hundred plus 55R, all on the same coin. | The crowd's year as a strip of 1,000 bean-sized ticks sorted by result; the bottom hundred bracket crimson, `−5R AVG`, the top hundred cobalt, `+55R AVG`. |
| p0607 | And each trader's biggest fall, from a high to a later low, was typically 12R. One in ten fell 20. | Each bean's tick grows a crimson bracket down from its peak, the deepest drop of its year; the brackets sort into a row. `12R` marks the middle one, `20R` the one at the nine-tenths mark. |

### 7 · the-scale (Tendler's mechanism)

Sound off: a balance scale with BAD LUCK and GOOD LUCK pans; a MISTAKE weight relabelled BAD LUCK; a LUCK weight relabelled SKILL and taken off; the luck log.

| Line | Words | Picture |
|---|---|---|
| p0701 | Knowing these odds won't make that feeling go away, and Tendler says as much. His point is that the cursed feeling is built, not seen. Picture a scale with your bad luck on one side and your good luck on the other. | A flat balance scale on the paper, level. Pans labelled `BAD LUCK` and `GOOD LUCK`, each holding a few equal weights. |
| p0702 | Two habits tip it. A mistake, like a trade you shouldn't have taken, gets filed as bad luck. A lucky win gets filed as skill, and comes off the scale. | On *mistake* a weight labelled `MISTAKE` arrives, its label flips to `BAD LUCK`, and it drops onto the left pan. On *lucky win* a weight on the right pan flips to `SKILL` and lifts away. The beam tips left. |
| p0703 | Do that for a few months and the scale says you're cursed, whatever the coin did. His fix is plain: keep a log of your lucky breaks, and whenever you call a loss unlucky, check whether it was a mistake. | On *few months* more weights repeat the same two moves, quickly, and the beam drops hard. On *log* a small ruled notebook opens: `LUCKY BREAKS` with three ticks. On *mistake* the `SKILL` weight comes back as `LUCK` and the beam levels. |

### 8 · results-lie (confidence)

Sound off: a no-edge band around zero; after one year 30% of the crowd's lines are above it, after about 950 trades 80%; two confidence needles, one riding the P&L and one pinned to +0.1R; an eight-win run in October and the weight that flips to SKILL.

| Line | Words | Picture |
|---|---|---|
| p0801 | And your results can't argue you out of it. After a full year, only three of these traders in ten could tell from their profit that the coin beats no edge at all. For four out of five, it takes about nine hundred and fifty trades. That's nearly four years of trading every day. | A slate band widens from zero along a ruler `YEAR 1 … YEAR 4`: what a coin with no edge could show, 19 times in 20. The crowd's thousand equity lines run inside it as faint ink. On *full year* the lines above the band at year one light cobalt, `30%`; on *nine hundred and fifty* the count reaches `80%` and a tick marks `950 TRADES`. |
| p0802 | So if your confidence follows your profit, it lurches every time a streak hits. Tendler calls the alternative stable confidence: built on your execution, not on short-term profit. And pin it to what the coin is worth, too. | Two flat needle gauges above the line, both marked `CONFIDENCE`. The first rides #188's equity and swings hard in June. On *stable confidence* a torn card slip, `STABLE CONFIDENCE`; the second needle is pinned to `EXECUTION · +0.1R` and barely moves. |
| p0803 | It cuts both ways. In October the same trader won eight in a row, as long as June's losing run. That one felt like skill. | Trade 202: eight cobalt tiles in a row, outlined like June's. On *skill* the scale from scene 7 slides in at the edge, and a `LUCK` weight flips to `SKILL` and lifts off its pan. |

### 9 · after-the-streak (the damage)

Sound off: three moves after seven losses: skip, quit, triple size; 637 → 950 quitters; "the coin didn't change".

| Line | Words | Picture |
|---|---|---|
| p0901 | A streak costs you a few R. What you do on the eighth trade can undo the strategy. | #188's June strip, seven crimson tiles; the eighth slot is empty and glowing. |
| p0902 | You skip the next trade, though the coin hasn't changed. You quit the strategy: if seven in a row is your signal to quit, sixty-three percent of these traders quit a winning strategy in the first year, and ninety-five percent within three. Or you go big to win it back, with a risk the strategy never planned. | Three branches from the empty slot. *Skip:* a slate outline tile. *Quit:* the crowd, 637 beans greyed with a `QUIT` stamp, then more grey to `95%` with a `3 YEARS` slip. *Go big:* a tile three times the width drops in, crimson, `−3R`. |
| p0903 | None of that is in the strategy. The coin didn't change. You did. | The three branches fade back; the coin flips over the empty slot, still `+1.2R / −1R`. |

### 10 · streak-card (the tool)

Sound off: an index card with WIN RATE, TRADES A YEAR, NORMAL WORST, NORMAL DROP, and how often a review line goes off by chance; real streaks run longer than the coin's.

| Line | Words | Picture |
|---|---|---|
| p1001 | So before the streak comes, write it down: your win rate, your trades a year, the streak your strategy will hand you anyway, and the drop that comes with it. | A ruled index card, written in the marker hand as said: `WIN RATE 50%`, `TRADES A YEAR 250`, `NORMAL WORST 7`, `NORMAL DROP 12R`. |
| p1002 | At a coin-flip win rate, seven is a normal year. A review line at twelve in a row would go off by chance about one year in thirty-five. One at seven would go off nearly two years in three. | Two lines at the foot of the card: `REVIEW AT 12 → 1 YEAR IN 35`, then `REVIEW AT 7 → 2 YEARS IN 3`, the second struck through in crimson. |
| p1003 | Real trades aren't coin flips. When losses bunch up as the market changes mood, streaks run longer than this. Your own trade history gives your real numbers; the coin gives you a baseline. | A second strip slides under the coin's: its crimson runs grouped into thicker clumps. On *baseline* the card's `7` is underlined in ink. |

### 11 · sign-off

| Line | Words | Picture |
|---|---|---|
| p1101 | So seven in a row is normal. Then why does a normal streak still end in a trade far too big? That's what happens inside your head next. | The `−3R` tile from scene 9 comes back alone. Beside it the next episode's card: `WHY YOU REVENGE TRADE`, with the crimson tile on it. |
| p1102 | Thanks for watching, and if this helped, subscribe. | The pressed paper subscribe button; 5 s of silence for the end-screen links. |

## Checks on the script

Reviewed 2026-12-11 by one independent reviewer (Sonnet), who re-ran the numbers; its ten findings are applied below.

- **The mechanism works on what is drawn.** Each number on screen is the simulated trader's real data: the first ten, trades 117–124, +25.0R, the 64-streak stacks, #263 and #949. The staircase outline is the exact expectation (62.75, 31.25, 15.56…); the same 1,000 traders average 62.8, 31.2, 15.4, 7.8, 3.8, 1.9, 1.0. The formula's 250 × 0.5 × 0.5⁷ = 0.98.
- **The halving is called clean only for the expected counts.** #188's own year halves unevenly (32, 12, 10…), and the narration names its 32 and 12. The outline is the exact expectation (15.56 → 16), not the simulated average (15.4).
- **The formula counts streaks of k or more** that start after a win (plus one at the very start); solving it gives 7.0, 9.0 and 14.4, shown beside the exact medians 7, 9 and 15.
- **"Same edge" holds.** 0.5 × 1.2 − 0.5 = 0.4 × 1.75 − 0.6 = 0.25 × 3.4 − 0.75 = +0.1R.
- **The damage is said only where the simulation supports it.** Quitting forfeits the edge (+25R a year). Skipping one trade costs only 0.1R on average, so it is not given a cost. Going big has a positive expectancy on this coin: the script calls it a risk the strategy never planned, shows one −3R loss, and leaves the why to the next episode.
- **The obvious comments are pre-empted:** "real strategies do stop working" is answered by how often a review line goes off by chance (as a fact, not a rule); "markets aren't coins" by "losses bunch up, streaks run longer; the coin is a baseline". It is not called a floor, because outcomes that alternate would make streaks shorter.
- **Telling the edge from none:** a trader's profit clears the 95% band of a no-edge coin with the same spread (1.96 × 1.1R × √n) with probability 30% at 250 trades, 50% at 465 and 80% at about 950. The crowd agrees at 250 (296 of 1,000). An earlier draft said "465 trades before your profit can be told apart"; that is only the halfway point.
- **The October run is real:** #188's longest winning run is 8, trades 202–209, the same length as June's losing run.
- **Trade numbers count from 1** on screen (the script's indices count from 0).
- **Every title's promise is kept by about 0:28.**
- **Questions are answered in the same breath** (p0303, p0402; p1101 points to the next video).
- **Tendler is credited on screen and in the description,** paraphrased only: injustice tilt ("more bad luck than you deserve", "the market owes you"); understanding variance isn't enough; the scale of good and bad luck; the luck log; stable confidence (execution over short-term profit). No passage is read. "Pin it to what the coin is worth" is ours, said as a separate sentence.
- **No advice.** The card is a way to read your own numbers; the description carries the usual "education, not financial advice" line.
- **For the voice:** years as words; "R" spoken as the letter; no dashes. "Monte Carlo" may need a RESPELL check.

## Facts and sources

| Fact | Source | Status |
|---|---|---|
| Every streak probability, count and trader in "Numbers, locked" | `scripts/mental-game/streaks.py` | Checked (exact odds; seed 197) |
| Monte Carlo Casino, 18 August 1913, black 26 times in a row; players bet against black and lost heavily | Widely retold ([Wikipedia: Monte Carlo Casino](https://en.wikipedia.org/wiki/Monte_Carlo_Casino), [Gizmodo](https://gizmodo.com/the-night-the-gamblers-fallacy-lost-people-millions-1496890660), [IFLScience](https://www.iflscience.com/at-the-monte-carlo-casino-on-august-18-1913-patrons-witnessed-a-1-in-67-million-event-and-lost-millions-in-the-process-84063)) | **Earliest known source: Darrell Huff and Irving Geis, *How to Take a Chance* (Norton, 1959), pp. 28–29** ([fallacyfiles.org](https://www.fallacyfiles.org/gamblers.html), [LibraryThing](https://www.librarything.com/work/271077)). No 1913 account has been found: one researcher searched contemporary newspapers and Google Books without finding one ([robin-quinn.co.uk](https://robin-quinn.co.uk/fake-news-or-fact)), and my own searches (English and French, 2026-12-11) found only retellings. Two 1920s New Zealand articles on Monte Carlo maths ([Dominion, 27 Mar 1926](https://paperspast.natlib.govt.nz/newspapers/DOM19260327.2.134.1); [17 Feb 1927](https://paperspast.natlib.govt.nz/newspapers/WC19270217.2.83)) are behind a CAPTCHA and unchecked. The script says neither "millions" nor when the crowd turned, only that it bet on red. The credit goes in the description; a source tag on the photo was dropped in the plan review as unreadable at its size |
| A European wheel's chance of red, 18/37 | Standard single-zero wheel | Checked |
| Injustice tilt, the scale of luck, the luck log | Tendler, *The Mental Game of Trading* (2021), ch. 6 "Tilt", "Believing You Are Unlucky" | Read in the book; paraphrased |
| Understanding variance "is simply not enough" to change how you react to bad luck | Same book, ch. 6, injustice tilt | Read in the book; paraphrased in p0701 |
| Stable confidence: based on execution, not short-term profit | Same book, ch. 7 "Confidence", "Stable Confidence" | Read in the book; paraphrased |
| Many strategies win less than half their trades | General (trend-following descriptions give 20–50%) | The script says only "plenty win less often" |
| A public-domain photo of the casino around 1913 | To find (Wikimedia Commons, Library of Congress) | Open |

## Decisions for the creator

1. ~~Hook A (Monte Carlo) or B (the crowd first).~~ A, the creator, 2026-12-11.
2. **The look:** Ledger with the bean as the trader, or something else for this lane.
3. **The coin's payoff.** +1.2R gives a small, believable edge, with 73 traders down after a year. At +1.5R almost nobody is down after a year (1 in 1,000), and the crowd scene loses its sting.
4. **Title and thumbnail** as above.
5. **The channel:** the statistics channel, as the plan recommends. Its launch order with the SFF episodes is still open.
6. **Length: about 6.5 to 7.5 minutes,** not the plan's 10–14. The SFF research found 5–8 minutes the weakest band in the statistics niche. I did not pad it. If you want it longer, the honest addition is a real chapter, such as what doubling up after a streak does to a small account's risk of ruin. That would take one beat from the next episode.

## Left out on purpose

- Risk of ruin and bet sizing (the episode after this one, and SFF ep 7, Kelly).
- Gambler's fallacy as a named term (the story shows it).
- Any real strategy's win rate quoted as fact.
- Hot-hand research.
- Tendler's Mental Hand History (kept for a later episode).
- Anything that reads as a trading signal.
