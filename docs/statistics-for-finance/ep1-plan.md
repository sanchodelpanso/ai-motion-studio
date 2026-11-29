# Episode 1: Is the Stock Market Random? Detailed plan

Status: second draft with the review fixes applied and the Dow counts locked, 2026-11-29. Nothing is drawn or voiced. Board: `sff-1-is-the-stock-market-random` (the same nine scenes and narration). Series plan: [series-plan.md](series-plan.md).

Changes from first draft: updated to the **Sunlit Alabaster & Cobalt Sphere** art direction ([style board](art-direction/ref-alabaster-style.jpg), [opening sting](art-direction/ref-opening-sting.jpg)); tightened SC 01 to a ~50 s cold open leading straight into the 4 s Rolling Sphere signature sting; switched the histogram decade to the real 10 years of the Dow ending Friday 16 Oct 1987 (`−5.5%` to `+5.5%` axis); fixed SC 01's bell geometry, SC 02/03/07 pixel-scale traps, SC 05's coin-binning analogy, SC 07/08's `7σ` and `10σ` math consistency, and SC 08's coin-vs-market reveal.

Review fixes, same day:
- **Counts locked** from the Dow's real daily closes ([data/](data/)): 2,528 days, `σ = 0.92%`, 20 days beyond `3σ`, 8 beyond `4σ`, 3 beyond `5σ`. The first close is `820.34`, not `818.52`.
- **SC 01** follows the day's real path (a late-morning rebound, then the collapse of the last hour and a half), and the episode's question is spoken over the sting, which now runs about 6 s.
- **SC 08** gains one line: the last block on the pile is the Friday before the crash, itself a five-sigma day.
- **Staging:** SC 02's loupes are scaled in percent; the three-day example sits on a slip; SC 05's stamp is ink; SC 08 counts tail days as dots and compares the market with the 20-flip coin.
- **Wording:** "the Friday before", "since that Monday", "ten ordinary years".
- **Length** re-estimated at this narrator's pace: about 11 minutes.
- **Fund:** unbranded, because Halcyon was a real firm.

To agree before blocking starts (series plan, "Order and gates"): the title and thumbnail (section 1), the cold open and signature sting (section 2).

## 1. Title and thumbnail

**Thumbnail:** two variants to A/B test in the new editorial look (no soft glow, no gradients, bottom-right corner clear, judged at a tenth of full size):
- **Dark obsidian contrast:** near-black matte ground (`#111622`), the word `IMPOSSIBLE` in warm alabaster editorial serif, a clean cobalt bell at the right, one flat crimson line plunging through the baseline to a circled point marked `−22.6%` (refined from [the CTR reference](art-direction/ref-thumbnails-ctr.jpg), top right, removing the soft red glow).
- **Sunlit alabaster contrast:** warm alabaster ground (`#F3EFE6`), `IMPOSSIBLE` in crisp black editorial serif, cobalt bell at the right, crimson plunge to `−22.6%`.

**Title, three to test** (the thumbnail carries the event, so the title can carry the question):

| | Title | For | Against |
|---|---|---|---|
| A | Is the Stock Market Random? | The open search phrase (32/26); the episode answers it in so many words | Calm beside an IMPOSSIBLE thumbnail |
| B | The Day the Bell Curve Broke | Pairs tightly with the bell thumbnail | "Bell curve" means little to a cold viewer |
| C | The Day That Should Never Have Happened | Needs no vocabulary; the thumbnail's number completes it | No search phrase in it |

Recommendation: publish with C, test A against it, keep "is the stock market random" in the description's first line and as a chapter title. B is the weakest for a cold viewer.

## 2. The first 51 seconds (cold open + signature sting)

Opens directly in the **sunlit alabaster studio world** ([ref-alabaster-style.jpg](art-direction/ref-alabaster-style.jpg)). No title, no logo, no music sting before the first word. No premature histogram, bell curve, `μ`, or `σ` — the cold open stays on the crash event alone.

> Monday, the 19th of October, nineteen eighty-seven. In New York the stock market opens, and prices begin to fall. Late in the morning they steady, and even climb a little. It does not last. In the final hour and a half, the fall becomes a collapse. At four o'clock the closing bell rings. The Dow Jones index has lost 22.6% of its value. In a single day. Nearly forty years later, it is still the worst day in the index's history. Nothing else comes close. And finance's standard model of market risk says that even if the market had been open every day since the Big Bang, you should never have seen it once. It happened anyway. On a Monday. So what is the model missing? And is the stock market random?

- **0:00–0:45 (Cold open):** one crisp crimson line drawn from `9:30 AM` to `4:00 PM` along the day's real path (down from the open, a small lift late in the morning, down again after 1 PM, steepest in the last hour and a half), falling out of a thin cobalt band marked `A NORMAL DAY ±1%` down to a ringed `−22.6%`; a hairline ledger slip (`2,246.74 → 1,738.74 · −508 POINTS`), then a three-bar to-scale comparison slip (`1987 −22.6%`, `2020 −12.9%`, `1929 −12.8%`). On the Big Bang line, slips clear and a clean crimson callout lands beside the ringed point (`EXPECTED ONCE IN: LONGER THAN THE UNIVERSE`) — holding back the full bell and the 89-digit comparison for SC 07.
- **0:45–0:51 (Signature opening sting, about 6 s — Concept 1: The Rolling Sphere & The Curve):** the hook's last line is spoken over it ("So what is the model missing? And is the stock market random?"), so the sting costs no silence. On "So what", the camera pulls back smoothly across the sunlit alabaster floor; the crash line flattens and turns from crimson to cobalt as it sweeps up on the right into a single thin rising **cobalt S-curve** (the one place a line changes its colour role: the event's line becomes the series' mark). A matte cobalt 3D ceramic sphere rolls in along the floor in front of the curve (on the floor, never on or across the curve; no flip or cut) and stops against a tiny hairline tick on the right with a quiet, heavy ceramic *clack* on the word "random". On the *clack*, crisp black editorial serif resolves on the left: **`Is the Stock Market Random?`** above a hairline rule and tiny tracked-out caps: `STATISTICS FOR FINANCE`. Holds 2.0 s after the words end, then clears cleanly into SC 02.

## 3. The numbers

**The pre-crash decade** (the histogram's data). **Real historical window:** the ten trading years of the Dow Jones Industrial Average leading right up to the crash — **17 October 1977 to Friday, 16 October 1987** (2,529 closes, 2,528 daily returns; the index climbed from `820.34` to `2,246.74`, ending with Friday's `−4.60%` / `−108.35 pt` drop). The values below are **locked**: computed from the Dow's daily closes in [data/djia-daily-1977-10-14-to-1988-01-29.csv](data/djia-daily-1977-10-14-to-1988-01-29.csv) (MeasuringWorth). Sigma is the population figure (`÷ N`), and "beyond `kσ`" means further than `k × σ` from the average, on either side. For comparison, the S&P 500 over the same dates gives `σ = 0.89%`, 26 days beyond `3σ` and 7 beyond `4σ`.

| | Locked value | Where it is used |
|---|---|---|
| Days (`N`) | 2,528 (spoken as "about 2,500") | everywhere |
| Index span | `820.34` (17 Oct 1977) → `2,246.74` (16 Oct 1987), `+10.6%` a year compounded | SC 02 |
| Average day (`μ`) | `+0.044%`, spoken and shown as "about 0.04%" (`× 250` ≈ 10% a year) | SC 03 |
| Sigma (`σ`) | `0.92%` a day (`0.9208%`), spoken as "a little under 1%" and always printed as `0.92%` | SC 04 on |
| Sigma lines | `±1σ`: `−0.88%`, `+0.96%` · `±3σ`: `−2.72%`, `+2.81%` · `±4σ`: `−3.64%`, `+3.73%` · `±5σ`: `−4.56%`, `+4.65%`. They fall inside columns, never on bin edges | SC 04, SC 06, SC 08 |
| Axis & bins | **`−5.5%` to `+5.5%`**, 22 half-percent bins (edges at multiples of `0.5%`); ticks labelled `−4%, −2%, 0%, +2%, +4%`. The real days run from `−4.61%` (11 Sep 1986) to `+4.90%` (17 Aug 1982). The two centre piles hold 576 and 613 days, so the vertical axis runs `0–650` (zoomed `0–25` for the first four drops) | SC 03, SC 08 |
| Days between `−1%` and `+1%` | 1,942 (the four middle columns: 380 + 576 + 613 + 373) | SC 03 |
| Days within `±1σ` | 1,846 (the bell expects 1,726) | SC 08, taller middle |
| Days beyond `±3σ` | 20 (the bell expects 6.8) | SC 08 |
| Days beyond `±4σ` | 8 (the bell expects 0.16, one in 63 years) | SC 08 |
| Days beyond `±5σ` | 3: 17 Aug 1982 `+4.90%`, 11 Sep 1986 `−4.61%`, Friday 16 Oct 1987 `−4.60%` (the bell: one in 7,000 years) | SC 08 |
| The four days dropped by hand | 20, 21, 24, 25 Oct 1977: `+0.32%`, `−0.80%`, `−0.74%`, `−0.10%` (real, consecutive, none on a divider) | SC 03 |
| 19 Oct 1987 on this ruler | `−22.61%` is 24.6 sigma ("more than 20"); a 7% fall is 7.65 sigma ("more than seven") | SC 07, SC 08 |
| The Dow's sigma per year | `0.92% × √250 = 14.6%` | SC 09 |

**The five-day example** (checked, population formula `÷ N` used deliberately so integer arithmetic stays transparent; for `N ≈ 2,500`, `N` and `N − 1` agree to `0.02%`): `+2, 0, +4, −2, +1`. Sum `5`, average `+1`. Distances `+1, −1, +3, −3, 0`; they sum to `0`. Squares `1, 1, 9, 9, 0`; sum `20`; divided by `5` is `4`; square root `2`. So `σ = 2%`.

**The sigma ruler** (the bell's waiting times, **two-sided** `|x| > kσ` throughout so SC 07 and SC 08 never contradict each other; 252 trading days a year; checked by calculation):

| Beyond | Share of days inside | One day in | Said as |
|---|---|---|---|
| `1σ` | 68.27% | 3 | about two days in three inside |
| `2σ` | 95.45% | 22 | once a month |
| `3σ` | 99.73% | 370 | once in a year and a half |
| `4σ` | | 15,787 | once in 63 years |
| `5σ` | | 1.74 million | once in 7,000 years (writing is about 5,000 years old) |
| `6σ` | | 507 million | once in 2 million years |
| `7σ` | | 3.91 × 10¹¹ | once in a billion and a half years (used in both SC 07 and SC 08) |
| `10σ` | | 6.56 × 10²² | a number of days with 23 digits (`66,000,000,000,000,000,000,000`) |
| `20σ` | | 1.82 × 10⁸⁸ | a number of days with 89 digits (`~2` followed by 88 zeros) |

The universe: 13.8 billion years × 365.25 calendar days = `5.04 × 10¹²` days (`5,000,000,000,000`, 13 digits — matching "open every day since the Big Bang").

**Other worked numbers:** 20 points at 800 is 2.5%, at 2,000 is 1.0% (and the Dow really did move from `820.34` in Oct 1977 to `2,246.74` in Oct 1987). `1,000 → 1,010` is `+1.0%`; `1,010 → 1,005` is `−0.495%`, said as "minus half a percent". `\$10,000` at `0.92%` is `\$92`, said as "about 90 dollars". `15.8%` a year `÷ √250 = 1.0%` a day (the fact sheet's annualized figure; the square-root rule itself is episode 5's). The coin's worst day in ten years: for 2,528 bell-curve days at `σ = 0.92%` the largest move is about `3.5σ`, so "about −3%".

## 4. Facts and sources

| Fact | Status | Source |
|---|---|---|
| 19 Oct 1987: the Dow closed at `1,738.74`, down `508` points from `2,246.74`, `−22.61%` | Checked | Federal Reserve History; MeasuringWorth daily closes; Wikipedia's list of largest daily changes |
| 17 Oct 1977 → 16 Oct 1987: the Dow closed at `820.34` on 17 Oct 1977 and `2,246.74` on Friday 16 Oct 1987 (after falling `108.35` points, `−4.60%`, that Friday) | Checked | MeasuringWorth, *Daily Closing Value of the Dow Jones Average*. The second draft had `818.52` for 17 Oct 1977, which this dataset does not show |
| Largest one-day percentage fall in the Dow's history. Next: 16 Mar 2020 (`−12.93%`), 28 Oct 1929 (`−12.82%`) | Checked | Wikipedia's list (12 Dec 1914 `−24.39%` is an artefact of a 1916 revision) |
| Since 19 Oct 1987 the Dow has fallen `7%` or more **nine** more times: 26 Oct 1987 (`−8.04%`), 27 Oct 1997 (`−7.18%`), 17 Sep 2001 (`−7.13%`), 9 Oct 2008 (`−7.33%`), 15 Oct 2008 (`−7.87%`), 1 Dec 2008 (`−7.70%`), 9 Mar 2020 (`−7.79%`), 12 Mar 2020 (`−9.99%`), 16 Mar 2020 (`−12.93%`) | Checked | Counted from MeasuringWorth's Dow daily closes, 16 Oct 1987 to 27 Nov 2026. Closest misses: 29 Sep 2008 `−6.98%`, 13 Oct 1989 `−6.91%`, 11 Jun 2020 `−6.90%`, 8 Jan 1988 `−6.85%` |
| The Dow's daily returns from 17 Oct 1977 to 16 Oct 1987 have `σ = 0.92%`, making `−22.61%` 24.6 sigma ("more than 20") | Checked | Computed from MeasuringWorth's Dow daily closes ([data/](data/)); every count in section 3 comes from the same file |
| Malkiel: Princeton students flipped a coin to chart an imaginary stock from `\$50`, half a point up for heads and down for tails; a chartist friend shown one chart urged buying at once | Supplied; confirmed in retellings only | *A Random Walk Down Wall Street*, as retold by others. The chartist is reported, not quoted; check the book's own wording before voice |
| 19 Oct 1987, the shape of the day: prices fell from the open, rebounded for a while late in the morning, fell again, and fell steeply in the last hour and a half of trading | Checked | Carlson, *A Brief History of the 1987 Stock Market Crash* (Federal Reserve, FEDS 2007-13), citing the Brady Report |
| The exact intraday path of 19 Oct 1987 (hook picture) | To source | The Brady Commission Report's chart (Jan 1988). The often-quoted `1,677.55` low may be a theoretical low (each stock's own low added up) that the index never printed, so check it on the chart before it is drawn: no bounce at the close unless the chart shows one |
| Age of the universe: `13.8` billion years (`~5.0 × 10¹²` days); writing: `~5,000` years old | Standard | |

## 5. The ground, the modes, the objects

**Episode 1 visual reference frames** (rendered at `1920×1080` in the locked Sunlit Alabaster & Matte Obsidian palette, [ep1-refs/](art-direction/ep1-refs/)):
- SC 01 Cold Open: [01-cold-open-1987.png](art-direction/ep1-refs/01-cold-open-1987.png)
- SC 01 Signature Opening Sting (4.0 s): [02-signature-sting.png](art-direction/ep1-refs/02-signature-sting.png)
- SC 04 Home Frame (Histogram + Formula Card): [03-histogram-formula-home.png](art-direction/ep1-refs/03-histogram-formula-home.png)
- SC 05 Malkiel's Coin Chart: [04-malkiel-coin-chart.png](art-direction/ep1-refs/04-malkiel-coin-chart.png)
- SC 07 Matte Obsidian Crash Mode (`20σ`): [05-crash-obsidian-20sigma.png](art-direction/ep1-refs/05-crash-obsidian-20sigma.png)
- SC 09 Fund Fact Sheet (Volatility Stamped): [06-fact-sheet-volatility.png](art-direction/ep1-refs/06-fact-sheet-volatility.png)
- Thumbnail (`IMPOSSIBLE`, flat matte obsidian): [07-thumbnail-impossible.png](art-direction/ep1-refs/07-thumbnail-impossible.png)

**Sunlit alabaster mode** (almost the entire episode, including SC 01 cold open and the signature sting): warm sunlit alabaster (`#F3EFE6`) with subtle studio light falloff and an ultra-faint warm grid (`#E5DFD3`). Main charts sit directly on the alabaster ground with generous negative space. Slips are wafer-thin warm cards (`#FAF7F2`, `1 px #D6CFC2` border, soft studio contact shadow).

**Obsidian crash mode** (SC 07 and the final two lines of SC 09 only): deep matte obsidian (`#111622`) with faint cool-slate grid, ivory ink (`#F2EFE9`), bright cobalt (`#4A80C4`) and crimson (`#E03E3E`). Because SC 01 plays in sunlit alabaster, the dissolve into obsidian at SC 07 hits as a dramatic shift reserved strictly for *"the model breaks."* Dissolves smoothly (~1 s) while the chart stays anchored. No hard cuts anywhere.

**Colour roles (fixed across the series):**
- **Cobalt (`#1E4D8C`):** the model, the average (`μ`), sigma (`σ`), the `±1σ` band, the bell curve, and the signature 3D ceramic sphere.
- **Warm stone (`#9A958C` fill, `#5C5852` stroke):** actual ordinary data — price path, return tiles, histogram bars, `x` underline on formula card.
- **Deep crimson (`#C2272D`, 45° hatching `≥ 3 px` on zones):** 1987 plunge & marker, fat-tail days, aligned crash arrows, fact-sheet blind spot stamp. Nothing else: the chartist's `BUY` stamp in SC 05 is deep ink.
- **Deep ink (`#14171F`) & warm greys:** editorial serif titles, axes, labels, hairline dividers.

**Explicit guardrails (not carried over from AI references):** no 3D extruded charts, no decorative background circles/blobs, no static left-hand textbook definitions, and no premature histogram/bell in SC 01.

**Home frame:** chart breathing on the left two-thirds; one clean hairline slip in the right third only when spoken, cleared as soon as done. **Single beats:** chart owns the whole frame.

**Objects built in this pilot** (shared with later episodes where noted):

| Object | What it is | Shared |
|---|---|---|
| Signature sphere & curve | matte cobalt 3D ceramic sphere rolling along the floor in front of a rising cobalt S-curve on sunlit alabaster | all |
| Price path | crisp 2D warm-ink/stone jagged line of daily prices | all |
| Return tile | small hairline tile with a signed percent; drops into a bin and becomes one warm-stone block | ep 5 |
| Histogram | warm-stone blocks in `0.5%` bins (`−5.5%` to `+5.5%`), `TRADING DAYS` from zero | ep 5 |
| Average line | cobalt vertical hairline at `μ` | |
| Ledger slip | wafer-thin hairline slip with right-aligned tabular columns and a hairline sum rule | all |
| Formula card | hairline slip with serif maths; `σ` and `μ` underlined in cobalt, `x` in warm stone | all |
| Bell curve | cobalt curve drawn from `μ` and `σ`, with two flat handles | ep 5 |
| Sigma ruler | second row of ticks under percent axis, one every `0.92%` from the average, plus waiting-time ladder slip | ep 5, 8 |
| Tail dots | the days beyond `±2.5%` as dots on the axis at their exact returns, so sigma lines can pass between them | ep 5 |
| Coin | tactile matte studio coin, `H` and `T` | ep 2, 7 |
| Pushes | small up/down arrows that sum horizontally into one day's return | |
| Fact sheet | unbranded `GLOBAL EQUITY FUND` tearsheet (clean 5-row metric table, hairline slip) | ep 1–5 |
| Event tag | tracked-out uppercase hairline tag (`19 OCT 1987`) | all |

## 6. The sheet: every sentence and its picture

Per scene: what is on screen when it starts, each sentence with its visual event and the values a muted viewer reads, then what leaves by its end. Times are estimates at this narrator's measured pace (about 4 syllables a second, some 168 words a minute overall) plus written pauses; the voice decides final timing.

### SC 01 · hook-1987 · "The day that should never have happened" + Signature Sting · about 0:51 · alabaster

Starts on: empty sunlit alabaster ground with faint warm grid, time axis `9:30 AM` to `4:00 PM`, percent axis `+2%` down to `−25%` (so the `±1%` band has room above zero).

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Monday, the 19th of October, nineteen eighty-seven. In New York the stock market opens, and prices begin to fall. | Tag `19 OCT 1987` appears top right. A thin cobalt band (`A NORMAL DAY ±1%`) fades along zero; a crimson dot at `9:30, 0%` steps down out of it. | `19 OCT 1987` · `A NORMAL DAY ±1%` |
| 2 | Late in the morning they steady, and even climb a little. It does not last. In the final hour and a half, the fall becomes a collapse. | Sourced intraday crimson line draws left to right: down from the open, a small lift late in the morning, down again after `1 PM`, steepest from `2:30 PM`. Crimson 45° hatching fills between zero and the line. Live tabular readout follows its tip. | `−5% … −12% …` |
| 3 | At four o'clock the closing bell rings. The Dow Jones index has lost 22.6% of its value. In a single day. | Line stops at `4:00 PM` with a crimson ring. A hairline ledger slip slides in at the right. | `−22.6%` · `2,246.74 → 1,738.74` · `−508 POINTS` |
| 4 | Nearly forty years later, it is still the worst day in the index's history. Nothing else comes close. | Second slip below: three horizontal bars to scale, the first nearly twice the others. | `1987 −22.6%` · `2020 −12.9%` · `1929 −12.8%` |
| 5 | And finance's standard model of market risk says that even if the market had been open every day since the Big Bang, you should never have seen it once. | Both slips slide off. A clean hairline callout links the cobalt normal band down to the ringed `−22.6%` point. | `EXPECTED ONCE IN: LONGER THAN THE UNIVERSE` |
| 6 | It happened anyway. On a Monday. | The ringed point pulses once; the callout and axes dissolve away, leaving only the plunging line. | |
| 7 | So what is the model missing? And is the stock market random? | **Signature sting, spoken over** (sound: gentle roll → quiet heavy ceramic *clack* on "random"). Camera pulls back across the sunlit alabaster floor. The line flattens and turns cobalt as it sweeps up on the right into the rising **cobalt S-curve**. The matte cobalt 3D ceramic sphere rolls in along the floor in front of the curve and stops against a hairline tick on the right (*clack*). Crisp black editorial serif resolves on the left with tracked-out subtext underneath. | `Is the Stock Market Random?` · `STATISTICS FOR FINANCE` |
| 8 | (pause, 2.0 s) | The title card holds, then clears. | |

Leaves: everything clears smoothly into clean sunlit alabaster for SC 02.

### SC 02 · daily-returns · "One day, one number" · about 1:01 · alabaster

Starts on: clean sunlit alabaster ground.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Leave Monday's crash for a moment. Step back ten years instead — the ten years of the Dow leading right up to the Friday before: October 16th, nineteen eighty-seven. About 2,500 trading days. | Real 1977–1987 Dow price path draws left to right across the full ground, climbing from `820.34` to `2,246.74`. A date and day counter run with it. | `1977–1987` · `~2,500 TRADING DAYS` |
| 2 | This is how a market is usually drawn. One line of prices, climbing and dipping. | Path finishes; a clean vertical price axis rules itself at the left (`800` to `2,400`). | `DOW JONES INDEX` |
| 3 | But prices hide what we care about. A move of 20 points is a big day when the index stands at 800, and a small one when it stands at 2,000. | Two **magnified loupe insets** open side by side — one anchored to `~800` (1977) and one to `~2,000` (1987) — each scaled to its own index level, so the same `20-point` bracket stands 2.5 times taller in the 1977 loupe (about 100 px against 40 px). The difference is visible with the sound off; each prints its percent. | `AT 800: +20 PTS = +2.5%` · `AT 2,000: +20 PTS = +1.0%` |
| 4 | So we ask every day the same question: by what percentage did the price change? | The loupes close. The Dow path dims and a hairline working slip opens at centre with an illustrative three-day step (made-up prices, so it sits on the slip, not on the real path). | |
| 5 | Say a price moves from 1,000 up to 1,010: plus 1%. | On the slip: two dots with their prices; the step between them lifts off as a clean hairline return tile. | `1,000 → 1,010` · `+1.0%` |
| 6 | The next day, down to 1,005: minus half a percent. | Next step lifts off as a second tile. | `1,010 → 1,005` · `−0.5%` |
| 7 | That number is called the day's return. One day, one number. | Label rules itself cleanly above the two tiles. | `DAILY RETURN` |
| 8 | Do it for all ten years, and the line of prices becomes 2,500 small numbers. Most of them tiny. A few of them not. | The slip slides off and the Dow path returns to full strength. Its real daily returns lift off the path into an upper strip of up/down ticks, with a run of days near the left end (20, 21, 24 and 25 Oct 1977) slightly expanded as legible tiles ready to drop. | `2,528 RETURNS` |
| 9 | Read in order, they look like noise. So we are going to stop reading them in order. | Price path and price axis fade out. The return strip holds alone across the upper third. | |

Leaves: price path, price axis, the working slip. Stays: return strip (with four tiles legible near its left end), which SC 03 empties.

### SC 03 · histogram · "Days pile into bins" · about 1:24 · alabaster

Starts on: the return strip across the upper third of sunlit alabaster.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Draw a ruler of returns. Zero in the middle, gains to the right, losses to the left. | Horizontal axis rules itself along the lower third spanning **`−5.5%` to `+5.5%`** (ticks labelled `−4%, −2%, 0%, +2%, +4%`). | `−4% … 0% … +4%` · `DAILY RETURN` |
| 2 | Cut it into bins, each half a percent wide. | Thin hairline bin dividers rise at every `0.5%` step (22 bins total; every real day, `−4.61%` to `+4.90%`, fits inside the ruler). | |
| 3 | Now take one day. Plus 0.3%. It drops into its bin. | Vertical axis starts zoomed (`0–25 DAYS` so one block is ~18 px tall and countable). The tile for 20 Oct 1977 leaves the strip, reads `+0.3%`, drops cleanly inside the `[0%, +0.5%]` bin (never hitting a divider), and becomes one warm-stone block. | `+0.3%` |
| 4 | The next day, minus 0.8%. The next. The next. | The three real days after it drop in turn, each slightly faster: 21 Oct (`−0.8%`), 24 Oct (`−0.7%`, landing on top of it: the first pile of two) and 25 Oct (`−0.1%`). | `−0.8%` · `−0.7%` · `−0.1%` |
| 5 | Every day is one block, and the height of a pile is the number of days that landed there. | Vertical axis `TRADING DAYS` rules itself clearly from `0` to `25`. | `TRADING DAYS · 0` |
| 6 | Now let all ten years fall. | Strip empties left to right; tiles rain into the bins as the vertical axis smoothly rescales from `25` up to `650` so piles never clip (the two centre piles reach 576 and 613) and single blocks merge into crisp warm-stone columns. Counter runs. | `4 … 2,528` |
| 7 | (pause, 3.5 s) | Rain finishes; piles settle (two tall twin central columns flanking `0%`, with sparse single blocks visible far out near `±4%–5%`). Strip is gone. | `2,528 DAYS` |
| 8 | A shape appears. And you would get much the same shape from almost any market, in almost any decade. | Crisp ink outline traces the top of the piles once, then lifts off. Bin dividers fade away. | |
| 9 | A tall crowd in the middle. On most days the market barely moves. | The four middle columns (`−1%` to `+1%`) stay full strength; outer columns dim. | `−1% TO +1%: 1,942 DAYS` |
| 10 | Thinner on both sides. A move of 2% is unusual. | Columns around `±2%` brighten instead. | |
| 11 | And at the edges, almost nothing. A day of 3 or 4% is rare. | Outermost columns brighten: a handful of tiny bars each. | |
| 12 | This picture is called a histogram, and we will ask it two questions. | All columns return to full warm-stone strength. | `HISTOGRAM` |
| 13 | First: where is its middle? | A **cobalt** vertical hairline sweeps in from the left and settles just right of zero. | |
| 14 | Add up all 2,500 returns and divide by the number of days. The average day is a gain of about 0.04%. | Clean hairline ledger slip slides in at the right: sum over count. | `AVERAGE (μ) ≈ +0.04%` |
| 15 | Four hundredths of a percent. It looks like nothing. But that small lean to the right, repeated every trading day, adds up to about 10% a year. It is the reason people invest at all. | On the slip, `+0.04%` repeats down a column that folds cleanly into one line. | `× 250 DAYS ≈ +10% A YEAR` |
| 16 | The second question is the one that matters today. How wide is the pile? | Ledger slip slides off. A double-headed ink arrow opens across the pile at half height with a question mark. | `HOW WIDE?` |

Leaves: bin dividers (after 8), ledger slip (after 15). Stays: warm-stone histogram, axes, cobalt average line, `HOW WIDE?` arrow (cleared immediately in SC 04 beat 1).

### SC 04 · standard-deviation · "How wide is ordinary?" · about 1:50 · alabaster, home frame

Starts on: warm-stone histogram with its cobalt average line and the `HOW WIDE?` arrow.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Width is what risk looks like. In a narrow pile, every day is much like every other. In a wide one, some days hurt. | **`HOW WIDE?` arrow clears immediately.** Histogram shrinks left; two small outline piles appear beside it — one narrow, one wide, same middle. A crimson tick marks a far day on the wide one. | `CALM` · `ROUGH` |
| 2 | We want a single number for that width. Let us build it from just five days, so that every step stays in view. | The two outlines clear. A blank hairline working slip slides into the right two-thirds; the histogram moves left and dims. | |
| 3 | Plus 2, zero, plus 4, minus 2, plus 1. | Five tiles land in a row on the slip, and as five dots on a short return axis under them. | `+2 · 0 · +4 · −2 · +1` |
| 4 | Their average is plus 1%. | Ledger line; a **cobalt** mark on the short axis at `+1`. | `(2 + 0 + 4 − 2 + 1) ÷ 5 = +1` |
| 5 | Now measure how far each day sits from that average. | An arrow grows from the cobalt mark to each dot; each signed length prints under its tile. | `+1 · −1 · +3 · −3 · 0` |
| 6 | The natural next step is to average those distances. Try it, and you get exactly zero. The days above the average cancel the days below it. They always will. | Distances sum in the ledger; right and left arrows slide together and cancel in pairs. | `+1 − 1 + 3 − 3 + 0 = 0` |
| 7 | So first we square each distance. Squaring makes every one of them positive, and it makes the far days count for much more than the near ones. | Each arrow grows into a square of that side; the two squares of side `3` dominate visually. | `1 · 1 · 9 · 9 · 0` |
| 8 | Average the squares: 20 divided by 5 is 4. | Squares sum in the ledger. | `20 ÷ 5 = 4` |
| 9 | Then take the square root, to get back from squared percent to percent. Two. | One square of area `4` is drawn; its side measures `2`. | `√4 = 2` |
| 10 | 2%. That is the typical distance between one of these days and their average. | The side lays onto the short axis as a pale **cobalt** band from `−1` to `+3` around the cobalt mark. | `±2%` |
| 11 | The number is called the standard deviation, and it is written with the Greek letter sigma. | Band is labelled. | `σ = 2%` · `STANDARD DEVIATION` |
| 12 | Here it is as a formula. Read it in the order we built it: each day's distance from the average, squared, added up, divided by the number of days, and then the square root. | The five-day working folds smoothly into the hairline **formula card**. Terms light in spoken order: `(x − μ)`, the square, `Σ`, `N`, the root. **`σ` and `μ` underlined in cobalt, `x` in warm stone.** | `σ = √( Σ (x − μ)² ÷ N )` |
| 13 | Now feed it all ten years of the Dow. | Histogram returns to full strength on the left; a stream of its warm-stone blocks flows into `Σ`. `N` ticks from `5` to `2,528`. | `N = 2,528` |
| 14 | 0.92%. A little under 1%. On a typical day, this market ends about that far from its average, up or down. | Result prints on the card. A clean **pale cobalt** band opens on the histogram from `−0.88%` to `+0.96%`, centred on the cobalt `μ` line (crisp contrast over the warm-stone bars); its edges sit just inside the `±1%` ticks. | `σ = 0.92%` |
| 15 | Finance gives this number its own name: volatility. When people say a market has become more volatile, this is the number that went up. | Card's footer rules itself. The cobalt band breathes wider once and returns. | `VOLATILITY (STANDARD DEVIATION)` |
| 16 | In money: with 10,000 dollars invested, an ordinary day moves you about 90 dollars one way or the other. | Clean ledger line under the card. | `$10,000 × 0.92% ≈ ±$92` |

Leaves: `HOW WIDE?` (at 1), comparison outlines (at 2), five-day working (folded at 12), money line (at end). Stays: warm-stone histogram with its cobalt `±1σ` band, formula card.

### SC 05 · malkiel-coin · "The chart drawn by a coin" · about 1:25 · alabaster

Starts on: histogram (dimmed) and formula card.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Before we use sigma, look again at that shape, and ask where it could come from. | Formula card slides off. Histogram's outline traces once more and shrinks to a clean thumbnail card at the top right. | |
| 2 | Burton Malkiel, an economist at Princeton, once set his students a task. | Event tag `B. MALKIEL · PRINCETON`; an empty chart rules itself on the alabaster ground. | `B. MALKIEL · PRINCETON` |
| 3 | Invent a stock, and start it at 50 dollars. Every day, flip a coin. Heads, it closes half a point higher. Tails, half a point lower. | Dot at `$50`. A tactile matte studio coin beside the chart shows `H`, then `T`; rule prints under it. | `START $50` · `HEADS +½` · `TAILS −½` |
| 4 | Flip. Step. Flip. Step. | Coin flips on each word; jagged ink path takes one step each time, then runs smoothly for 100 flips. | `H T T H …` |
| 5 | A chart drawn this way has no company behind it, no news and no earnings. It is pure chance. | Finished path sits on the ground looking like any stock chart: a dip, a rally, a breakout. | `100 FLIPS` |
| 6 | Malkiel took one of these charts to a friend who read price patterns for a living, and did not say where it came from. | Coin and rule slide off. Chartist's pencil marks draw over the path: a trend line, a circled breakout. | |
| 7 | The chartist was thrilled. They had to buy this stock, he said, immediately. | Crisp deep-ink stamp lands on the chart (ink, not crimson: crimson is kept for loss and the tail). | `CHARTIST'S VERDICT: BUY` |
| 8 | It was a coin. | Pencil marks and stamp fade; coin slides back beside the chart. | `HEADS ↑ · TAILS ↓` |
| 9 | Flip it again for a second student's stock — same coin, same rules — and this one looks like a company in free fall, right before a sudden rally. Our brains see stories in pure noise. | First path fades; a second 100-flip path draws quickly, showing an eerie "crash" and "recovery" purely by chance. | `SECOND RUN · SAME COIN` |
| 10 | Now ask where the market's bell-like shape comes from. A single coin flip only lands in two places: plus a half or minus a half. | Path clears. On a short axis, single coin flips drop into just **two** twin stacks (`−½` and `+½`) — visibly NOT a bell. | `1 FLIP = ONLY 2 PILES` |
| 11 | Instead, give each day twenty flips — twenty small pushes up or down — and drop each day's total into a bin. | Twenty tiny coin flips sum into one day-tile, which drops into a multi-bin axis below; then hundreds of coin-days rain in. | `1 DAY = 20 FLIPS` |
| 12 | (pause, 2.5 s) | Coin-day tiles rain; a symmetric warm-stone pile grows and settles. | |
| 13 | The same shape. Whenever many small pushes are added together, each one independent of the others, the total piles up like this. | The Dow's histogram card drops down beside the coin's pile; one clean cobalt outline lays over both. | `20-FLIP COIN · THE MARKET` |
| 14 | And a real market day is just that kind of total: thousands of buyers and sellers, each giving the price a small push. | Over the centre of the market's axis, many tiny up and down arrows gather and add into one short arrow, turning into one central block's tile. | `THOUSANDS OF SMALL PUSHES = ONE DAY` |

Leaves: Malkiel's tag (after 5), chartist's marks (at 8), second coin path (at 10), coin's pile (at end). Stays: the Dow's histogram, returning to full width for SC 06.

### SC 06 · bell-curve · "The bell and the ruler" · about 1:10 · alabaster

Starts on: the Dow's warm-stone histogram, positioned left-of-centre with its cobalt `±1σ` band.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Mathematicians have a curve for exactly this shape. It is called the normal distribution: the bell curve. | A clean **cobalt** curve draws itself on a right-side preview layer beside the dimmed histogram. | `NORMAL MODEL (BELL CURVE)` |
| 2 | Lay it over the market's pile, and at first glance it fits. | Histogram glides to full width and brightens as the cobalt bell slides smoothly over the warm-stone piles (its central twin bars visibly peeking slightly above the bell's crest, setting up SC 08 honestly). | |
| 3 | The bell has a remarkable property. Two numbers draw all of it. The average says where its middle goes. Sigma says how wide it spreads. Nothing else is needed. | Two flat ink handles appear under the axis. The `μ` handle slides the bell left/right and returns; the `σ` handle stretches the bell out to `σ = 2.0%` (showing the `1σ` mark move to `2%` so viewers never think `1σ` always equals `1%`), then squeezes back to `σ = 0.92%`. | `μ ≈ +0.04%` · `σ = 2.0% → 0.92%` |
| 4 | (pause, 1.5 s) | Handles settle cleanly at the Dow's `μ` and `σ`, then fold away. | |
| 5 | And for this market, where sigma is just under 1%, that turns sigma into a ruler. | A second row of ticks rules itself cleanly under the percent ticks: `−3σ −2σ −1σ 0 +1σ +2σ +3σ`, one every `0.92%` from the average, so each sits a little inside its whole-percent neighbour. | `−3σ … 0 … +3σ` |
| 6 | Within one sigma of the average, the bell holds 68% of all days. About two days in three. | Area under the bell between `±1σ` fills pale cobalt. | `±1σ: 68%` |
| 7 | Within two sigma, 95%. A day outside that comes about once a month. | Fill widens to `±2σ`. Hairline ladder slip starts at the right with its first rung. | `±2σ: 95%` · `BEYOND 2σ: ONCE A MONTH` |
| 8 | A day beyond three sigma: once in a year and a half. | Fill widens to `±3σ`; second rung appears. | `BEYOND 3σ: ONCE IN 1.5 YEARS` |
| 9 | After that, the bell's feet fall away very fast. Four sigma: once in 63 years. | Camera pushes in on the bell's **left** foot (`−4σ`, loss side — setting up SC 07!), where the cobalt curve lies flat on the axis; third rung appears. | `BEYOND 4σ: ONCE IN 63 YEARS` |
| 10 | Five sigma: once in 7,000 years. That is longer than writing has existed. | Fourth rung, with a small hairline note. | `BEYOND 5σ: ONCE IN 7,000 YEARS` |
| 11 | Six sigma: once in two million years. | Fifth rung. Rung bars use logarithmic lengths so the ladder widens evenly. | `BEYOND 6σ: ONCE IN 2,000,000 YEARS` |
| 12 | This is why the bell is so attractive. Measure one number, and it tells you how often to expect a day of any size. | Camera pulls back to the whole bell; a thin cobalt underline ties `σ = 0.92%` to the ladder. | |
| 13 | That is the standard model. So let us use it. | Ladder slip stays; the sunlit alabaster ground begins its slow dissolve to **matte obsidian**. | `THE STANDARD MODEL` |

Leaves: handles (at 4), bell fills (at 12). Stays: histogram, cobalt bell, sigma ticks, ladder slip — all carried seamlessly into obsidian crash mode.

### SC 07 · off-the-ruler · "1987 on the ruler" · about 0:45 · obsidian crash mode

Starts on: the same Dow `1977–1987` histogram, bell, and ladder, now on **matte obsidian (`#111622`)** — the first dark scene in the episode.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | This histogram is the Dow Jones right up to Friday, the 16th of October, nineteen eighty-seven. Its sigma was just under 1% a day. An ordinary market. | A label sits under the pile. The bell and its ticks hold, compact, at the right edge of the obsidian ground. | `DOW 1977–1987` · `σ = 0.92%` |
| 2 | Now add Monday, the 19th of October: minus 22.6%. More than 20 sigma. | Event tag `19 OCT 1987` types on. Axis breaks (`//`) and runs far left. At `−22.6%` sits a crisp **crimson pin & minimum-visibility marker** (never an invisible 0.3 px sliver) with a sharp callout. | `1 DAY · −22.6% · MORE THAN 20σ` |
| 3 | Our ruler stopped at six. Keep climbing. Seven sigma: once in a billion and a half years. | Ladder glides to centre and adds a rung. | `7σ: ONCE IN 1,500,000,000 YEARS` |
| 4 | Ten sigma: a wait whose number of days has 23 digits. | Rung prints out 23 tabular digits (rounded accurately from `6.56 × 10²²`). | `10σ: 66,000,000,000,000,000,000,000 DAYS` |
| 5 | Twenty sigma: 89 digits. | **First reveal of the 89-digit comparison:** the last rung's 89 digits run across the full width of the dark frame and wrap onto a second line. | `20σ: ~2 FOLLOWED BY 88 ZEROS (89 DIGITS)` |
| 6 | The universe is about five trillion days old. Thirteen digits. | Directly under it, right-aligned to the same edge, one shockingly short row. | `AGE OF THE UNIVERSE: 5,000,000,000,000 DAYS (13 DIGITS)` |
| 7 | The model does not call this day unlikely. It calls it impossible. | Ladder slides off. The lone crimson marker and the distant cobalt bell hold across a long dimension line. | `THE MODEL: IMPOSSIBLE` |
| 8 | (pause, 1.5 s) | Hold in silence. | |
| 9 | And there it is, in the record books. | Hairline ledger of the two closes returns beside the crimson marker. | `2,246.74 → 1,738.74` |

Leaves: ladder, ledger. The ground dissolves smoothly back from matte obsidian to **sunlit alabaster** as the broken axis closes up to `−5.5% … +5.5%`.

### SC 08 · fat-tails · "Fat tails" · about 1:41 · alabaster

Starts on: the 1977–1987 Dow histogram (`−5.5%` to `+5.5%`) with the cobalt bell over it, full width on sunlit alabaster.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | One freak day could be waved away. So go back to those ten ordinary years before the crash, and look closely at the edges of the pile. | Camera pushes in on the tails (beyond `±2.5%`). The blocks there slide down onto the axis as dots at their exact returns, so a sigma line can pass between them; hairline ticks stand at `±3σ` (`−2.72%`, `+2.81%`), `±4σ` and `±5σ`. | |
| 2 | Beyond three sigma, the bell expects about 7 days out of 2,500. | Area under the cobalt bell beyond `±3σ` outlines itself, holding seven faint dashed dot outlines. | `THE BELL: ~7 DAYS` |
| 3 | Count the real days. Twenty. | The real dots beyond `±3σ` fill with crimson one by one as a tabular counter ticks up past `7` to `20`. | `THE MARKET: 20 DAYS` |
| 4 | (pause, 2.0 s) | Counter lands and holds so the gap (`7` vs `20`) sinks in. | `7 vs 20` |
| 5 | Beyond four sigma, the bell allows one day in 63 years. This single decade has 8. | The eight dots beyond `±4σ` get crimson rings. | `BEYOND 4σ · BELL: 1 IN 63 YRS · MARKET: 8 IN 10 YRS` |
| 6 | Beyond five sigma, one day in 7,000 years. This decade has three. And the last of them is the final block on the pile: Friday, the 16th of October, nineteen eighty-seven. The last trading day before the crash. | The three dots beyond `±5σ` each take a date. On "Friday" the last one pulses and its tag grows. | `BEYOND 5σ · BELL: 1 IN 7,000 YRS · MARKET: 3 IN 10 YRS` · `17 AUG 1982 +4.9%` · `11 SEP 1986 −4.6%` · `FRI 16 OCT 1987 −4.6% · THE DAY BEFORE` |
| 7 | And look at the middle. The real pile stands taller than the bell there. The market has more very quiet days than the model expects, and more violent ones, with fewer in between. | The dots rise back into their columns. Camera pulls back. Excess warm-stone peak above the cobalt bell highlights at centre; bell's excess at the shoulders (`±1.5σ`) dims into a subtle outline. | `−1σ TO +1σ · BELL: 1,726 · MARKET: 1,846` |
| 8 | Statisticians call this shape fat tails. | Both crimson-hatched tails receive clean labels. | `FAT TAILS` |
| 9 | It did not end in nineteen eighty-seven. A 7% fall in one day is more than seven sigma: by the bell, at least a billion and a half years apart. Since that Monday, the Dow has fallen 7% or more nine more times. | Hairline slip slides in at the right: nine dated rows, each fall drawn as a crimson bar to scale (consistent `1.5 billion years` with SC 07!). | `1987 −8.0% · 1997 −7.2% · 2001 −7.1% · 2008 −7.3% −7.9% −7.7% · 2020 −7.8% −10.0% −12.9%` |
| 10 | Why does the bell fail out here? Remember where it comes from: many small pushes, each independent of the others. | Slip slides off. Small up/down arrows from SC 05 gather at `0%`, cancelling into a short arrow that drops a warm-stone tile near the centre. | `INDEPENDENT` |
| 11 | On most days that describes a market well. But on some days people sell because other people are selling. The pushes stop being independent. They line up. | Starting from `0%`, the small arrows flip one after another to point left/down (each turning its neighbour), summing into one long **crimson** arrow that *drives* the return tile horizontally far out into the left tail. | `NOT INDEPENDENT` |
| 12 | So, is the stock market random? From one day to the next, yes. Random enough that a coin can pass for it. | Arrows clear. A **calm 100-day stretch** of the Dow and a 100-day chart drawn by SC 05's 20-flip coin (steps of varied size, scaled to the same sigma) sit side by side, unlabelled; after a beat, labels appear. Not Malkiel's one-flip chart: its steps are all the same size, which gives it away. | `COIN · MARKET` |
| 13 | But it is not the bell curve's kind of random. Even a thousand independent coins have no October nineteen eighty-seven in them. A market does. | Both charts pull back to ten-year scale, compared **in matching percent units**: the coin's worst day in ten years (about `−3%`) against the market's cliff (`−22.6%`). | `THE COIN'S WORST DAY: ABOUT −3%` · `THE MARKET'S: −22.6%` |

Leaves: side-by-side comparison. Stays: the Dow's histogram, shrinking unboxed to the left for SC 09's home frame.

### SC 09 · fact-sheet-volatility · "Volatility, stamped" · about 0:50 · alabaster → obsidian close

Starts on: sunlit alabaster home frame — the compact histogram unboxed on the left, open space on the right.

| | Words | Picture | Reads muted |
|---|---|---|---|
| 1 | Here is where you will meet this number in real life. | The wafer-thin hairline **fund fact sheet** (`GLOBAL EQUITY FUND`, unbranded — clean 5-row metric layout only, no premature drawdown chart) slides onto the right two-thirds; rows 2–5 stay faint. | `FUND FACT SHEET` |
| 2 | Every investment fund publishes a fact sheet, and on it there is a line called volatility. | Top row heading darkens crisply. | `VOLATILITY (ANNUALIZED)` |
| 3 | For this fund: 15.8% a year. Funds quote it per year, but it is the same measurement we made. It works out to about 1% a day. | `15.8%` stamps into the row in deep ink; clean sub-line prints beneath it. | `15.8% A YEAR ≈ 1.0% A DAY` |
| 4 | You now know exactly what that line is. It is sigma: the width of the pile of the fund's returns. | On the Dow's histogram at left, the cobalt `±1σ` band lights up with its own two figures; a hairline leader ties it to the fund's row. Same measurement, same two units: the fund is a little rougher than the Dow was. (The leader never ties the Dow's `0.92%` to `15.8%` without both conversions on screen.) | `THE DOW, 1977–87: σ = 0.92% A DAY ≈ 14.6% A YEAR` |
| 5 | And you know its blind spot. Volatility describes the ordinary days, and it trusts the bell for everything beyond them. | A crisp **crimson** hairline stamp lands beside the number; the small histogram's outer tails hatch crimson. | `BLIND SPOT: ASSUMES THE BELL` |
| 6 | It tells you how rough a normal day will be. It does not tell you how bad the worst day can get. | On the small histogram, the cobalt `±1σ` band pulses once, then the broken axis shoots left to the crimson `1987` marker. | |
| 7 | On the 19th of October nineteen eighty-seven, the bell's answer to that was: impossible. | Fact sheet clears as the ground dissolves to **matte obsidian** one last time: the lone crimson marker and the distant cobalt bell. | `THE MODEL: IMPOSSIBLE` |
| 8 | The market's answer is still the record. | The number holds alone on matte obsidian. | `−22.6%` |

Ends on: matte obsidian with `−22.6%`. End card follows (playlist, subscribe), outside this sheet.

## 7. Length

About 1,740 spoken words across nine scenes and six written pauses (`2.0 s`, `3.5 s`, `2.5 s`, `1.5 s`, `1.5 s`, `2.0 s`), coming to **about 11 minutes** (10:57 by the estimate). The second draft's 12:30 assumed 135–145 words a minute; this narrator runs at about 168 overall, the pace measured on the programming-languages video.

That is a minute under the series' 12–18 minute range. It is not padded to reach it: the brief's length steers the first plan only. If the episode should run longer, the two places with honest room are a short walk through the days around 19 October in SC 07 (20 October `+5.9%`, 21 October `+10.1%`: two more days the bell rules out) and a second look at where real fact sheets print volatility in SC 09.

## 8. Remaining pre-voice checklist

1. ~~DJIA daily closes: lock `N`, `μ`, `σ` and the tail counts.~~ Done, section 3.
2. **Brady Commission Report chart (19 Oct 1987):** transcribe about 14 half-hourly points from the open to the `1,738.74` close before blocking SC 01. The shape is confirmed (late-morning rebound, steep last hour and a half); the levels are not. Check the `1,677.55` low there before drawing it.
3. ~~Fund name.~~ Done: unbranded `GLOBAL EQUITY FUND` (Halcyon Capital Management was a real New York firm until it became Bardin Hill in 2018).
4. **Malkiel's own wording:** check the coin story against the book (start price, half-point steps, the chartist's reaction, "at Princeton").
5. **Pilot technical checks:** procedural 2D canvas vs pre-rendered 3D pass for the rolling cobalt sphere sting; serif maths rendering in canvas; crimson `≥ 3 px` hatching export test; final obsidian dark-mode hex values; the warm-stone histogram's contrast on alabaster at phone size.

## 9. Next

1. Source the 19 Oct 1987 intraday points.
2. Build the **Rolling Sphere & Curve** signature sting test (about 6 s, with the question spoken over it) + SC 01–03 rough blocking pass for creator review.
3. Complete SC 04–09 blocking, voice, and final pass.
