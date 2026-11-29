# Statistics for Finance: series plan

Status: updated 2026-11-29 (art direction updated to Sunlit Alabaster & Cobalt Sphere editorial hybrid, signature opening sting of about 6 s added for every episode, colour grammar switched to Cobalt / Warm Stone / Crimson, Episode 1 aligned with real 1977–1987 Dow pre-crash data; review fixes applied the same day, see "What changed"). Reference frames are in [art-direction/](art-direction/). The series' production kit (3D props modelled in Blender, the shared 2D helpers and parts, board `sff-kit`) is in [toolkit.md](toolkit.md), built 2026-11-29 from the creator's reference videos. Episodes are planned and built one at a time.

## What the series is

Eight stand-alone videos, 12–18 minutes each, that teach the statistics and probability behind investing. Each one answers a money question and leaves the viewer with one real formula they saw built from a picture.

**Viewer.** Someone curious about markets who never took statistics, or took it and forgot it. They need school arithmetic and percentages, nothing more.

**Level.** No prior statistics assumed; each episode ends at medium level. No proofs, no matrices, no stochastic calculus.

**Two acts.**
- **Act 1, episodes 1–5: reading the fact sheet.** By the end of episode 5 the viewer can read every number on a fund fact sheet (volatility, compound return, beta, Sharpe ratio, maximum drawdown, value at risk) and knows when each one misleads.
- **Act 2, episodes 6–8: using probability to act.** Updating a belief, sizing a bet, trading a spread.

**Why this series** (research of 2026-11-27, YouTube Data API and TubeBuddy):
- "Statistics for finance" is searched a lot (TubeBuddy volume 89 of 100) and answered badly: course recordings, general data-science courses, career talk, trading gurus, exam coaching.
- Well-made single-concept videos from small channels do well: the Sharpe ratio 829k, Kelly bet sizing 659k in a month, Monte Carlo 1.94M, a market simulation 1.19M.
- Among small channels in this niche, 12–25 minute videos pass 100k views 31% of the time; 2.5–7 minute videos 5%.
- The concept-level search phrases are open (competition 0–30): random walk, normal distribution of stock returns, volatility drag, fat tails explained, log returns, cointegration, statistical arbitrage explained.

## Rules for every episode

1. **Stands alone.** Own hook, title and thumbnail. No "Part N" or series number in the title. The playlist links them; anything needed from an earlier episode is re-explained in a few seconds.
2. **One mechanism, one twist, one formula.** The episode builds deep intuition for a single mechanism, then shows the one case that breaks or bends it. One formula appears, built step by step from the main picture. Everything else is named in passing or left out.
3. **Opens on a real event or a puzzle**, never on a definition. Drama only from documented facts.
4. **Every sentence has its picture.** Values and state are on screen, so the episode reads with the sound off.
5. **A new mechanism per episode.** Earlier pictures come back only when the line is about them.
6. **Numbers.** Worked examples must be arithmetically right (checked by calculation). Market data may be plausible and illustrative, except for named historical events, which are checked against sources before scripting.
7. **Education, not advice.** One line in each description.

## What carries across episodes

- **Signature opening sequence (about 6 seconds, every episode).** Never at `0:00`. Every episode opens cold straight into its real-world hook (30–50 seconds, as long as the hook needs). The hook's last spoken line is the episode's question, and it is spoken over the sting, so the sting adds no silence. On that line the camera pulls back smoothly, the hook's chart flattens into a single rising cobalt S-curve above a sunlit alabaster floor (the one place a line may change its colour role: the hook's line turns cobalt as it becomes the series' mark), and a matte cobalt 3D ceramic sphere rolls in along the floor in front of the curve (never on or across it) and settles on the right with a quiet, heavy ceramic *clack*. As the sphere stops, the episode's question appears on the left in crisp black editorial serif (e.g., *Is the Stock Market Random?*) with tiny tracked-out caps underneath: `STATISTICS FOR FINANCE`. This gives binge-watchers a cohesive flagship identity while keeping Rule 1 intact (standalone YouTube titles with no "Ep N").
- **The fund fact sheet (Act 1 only).** A one-page tearsheet for an imaginary, unbranded fund (`GLOBAL EQUITY FUND`). It replaces "Meridian" from [the layout reference](art-direction/ref-factsheet-hifi.jpg), since Meridian Funds is an active US fund family, and "Halcyon", checked on 2026-11-29: Halcyon Capital Management was a real New York firm until it became Bardin Hill in 2018. Not "index fund": its beta of 0.92 and its Sharpe ratio (episode 4's question of skill) do not suit a tracker. Its numbers agree with each other and with the episodes: annualized volatility 15.8% (≈ 1.0% a day), average return 9.4% against compound 8.2%, beta 0.92 with correlation 0.90, Sharpe 0.54, maximum drawdown −34.2%, one-day 99% value at risk −2.3%. Each of episodes 1–5 stamps its number onto the sheet in a short beat just before the closing lines, together with that number's biggest blind spot. The sheet is complete at the end of episode 5. Episodes 6–8 do not add to it.
- **One colour grammar**, written into the series' design rules: **cobalt** for the model, average, and expectation; **warm stone grey** for what actually happened and ordinary outcomes (with muted teal reserved only when a second distinct asset line is needed beside cobalt, as in episodes 3 and 8); **deep crimson** for the tail, loss, and ruin (see Art direction). Every episode uses the same roles, solving red-green colour-blindness and luminance clash natively.
- **A small set of recurring objects**, drawn once and shared: the cobalt signature sphere, the daily-returns histogram, the price path, the tactile coin, the belief bar, the bet-size slider, the correlation gauge. Charts are crisp 2D vector; only the signature sphere (and optionally the coin) carries subtle studio 3D materiality.
- **Callbacks.** Episode 5 reuses episode 1's histogram. Episode 7 uses the logs from episode 2 and the uncertainty from episodes 4 and 6. Episode 8 reuses episode 6's idea of updating a belief (as uncertainty bands on the chart) and closes the loop on episode 1's crash.

## Art direction

Chosen by the creator on 2026-11-29: **Sunlit Alabaster Editorial Hybrid** — breathable, minimal 2D data graphics on warm sunlit alabaster paired with one tactile matte-cobalt 3D ceramic hero object (the rolling sphere of the signature sting). Calm institutional authority with generous negative space.

**Reference frames**

- **Primary target (2026-11-29):** [alabaster style board](art-direction/ref-alabaster-style.jpg) · [signature opening sequence](art-direction/ref-opening-sting.jpg).
- **Layout & content archive (earlier financial-print round, for chart layout and fact-sheet structure only):** [episode 1](art-direction/ref-ep1-hifi.jpg) · [episode 5](art-direction/ref-ep5-hifi.jpg) · [fact sheet](art-direction/ref-factsheet-hifi.jpg) · [crash mode](art-direction/ref-crash-mode-dark.jpg) · [thumbnails](art-direction/ref-thumbnails-ctr.jpg) · [episodes 2–8 sketches](art-direction/ref-ep2.jpg).

All reference frames are image-model concepts. Their exact numbers, curve axes, and AI artefacts are not to be copied; see "Not carried over" below and each episode's plan.

**What the look is**

- **Ground (daylight studio):** warm sunlit alabaster (`#F3EFE6`) with subtle directional studio light falloff and an ultra-faint warm grid (`#E5DFD3`). Main charts sit directly on the alabaster ground with no heavy box around them.
- **Crash / Event mode (sparingly, for extreme crashes only — e.g. 1987, 2008, LTCM, Aug 2007):** deep matte obsidian (`#111622`) with a faint cool-slate grid, ivory ink (`#F2EFE9`), brighter cobalt (`#4A80C4`) and crisp crimson (`#E03E3E`). The ground dissolves smoothly between alabaster and obsidian (~1 s) while the chart stays anchored. No hard cuts.
- **Slips & Cards (formula card, worked ledgers, fund fact sheet, archive clippings):** wafer-thin warm paper cards (`#FAF7F2`) with a crisp `1 px` warm stone border (`#D6CFC2`) and a soft, grounded studio contact shadow (replacing the heavy black offset drop shadows of the first round). Generous padding, clean hairline rules.
- **Type:** headlines and episode questions in a heavy high-contrast editorial serif (`#14171F`, Playfair / Bodoni-style); labels, tracked-out series kickers (`STATISTICS FOR FINANCE`), axis ticks, and numbers in clean sans/monospace with tabular figures so counters never jitter horizontally.
- **Maths:** formulas in a real serif maths face (STIX Two Math), symbols in deep ink. Each term is tied to its chart counterpart by a thin underline in that counterpart's colour (`σ` and `μ` in cobalt, `x` in warm stone).
- **Worked arithmetic:** right-aligned ledger columns with crisp hairline sum rules, not busy flowchart arrows.
- **Tactile 3D anchor (restraint rule):** only the signature cobalt sphere (and optionally the flipped coin in episodes 1, 2 and 7) carries matte ceramic/studio 3D shading and floor reflection. All charts, histograms, gauges, and axes remain flat, razor-sharp 2D vector so numbers never distort in perspective.
- **Archive material** (1987, Markowitz 1952, LTCM 1998, August 2007): monochrome or warm duotone halftone newsprint on slightly warmer stock, plainly typeset or real licensed photography; never a faked front page.
- **Tags:** clean tracked-out uppercase pill or hairline tag carrying the event anchor, e.g. `19 OCT 1987` (never introducing terms like `20σ` before the viewer has learned them).

**Colour roles, fixed for the whole series**

| Role | Colour | Examples |
|---|---|---|
| The model, the average, the expectation | Cobalt blue `#1E4D8C` (`#4A80C4` on dark) | signature sphere, bell curve, average line, `±1σ` band, Asset A |
| What actually happened, ordinary data | Warm stone `#9A958C` fills, `#5C5852` strokes (light `#B7B2A8` / dark `#7D7971`) | histogram bars, ordinary return tiles, price path, median path |
| Second asset (multi-series episodes only, Ep 3 & 8) | Muted teal `#2E7D6B` | Asset B or diversified mix alongside Cobalt Asset A |
| The tail, the loss, ruin, blind spot | Deep crimson `#C2272D` (`#E03E3E` on dark), solid on pins/stamps and clean 45° hatching (≥ 3 px) or tint on tail zones | the 1987 plunge & marker, fat-tail excess blocks, volatility drag, crash zone |
| Everything else | Deep ink `#14171F` and warm greys | editorial serif titles, axes, labels, hairline dividers |

- **Accessibility & compression:** Cobalt (`#1E4D8C`), warm stone (`#9A958C`), and crimson (`#C2272D`) separate cleanly in both hue and luminance without relying on red vs green. Tail zones still carry labels and/or hatching (≥ 3 px lines fixed to the ground so diagonals never shimmer under video compression).

**How the layout is used in a video**

The reference grid shows slide-style summaries; an actual episode is dynamic and never opens on a textbook definition:

- **Home frame:** the main chart breathes generously on the left two-thirds of the alabaster ground; one clean slip (worked ledger, ladder, or formula card) slides into the right third only when needed, then clears when done.
- **Single beats:** the main chart owns the whole frame with generous negative space whenever one idea needs the room. No hard cuts.
- **Signature sting (straight after the cold open, about 6 s; `0:45–0:51` in episode 1):** full sunlit alabaster floor with the rising cobalt S-curve and rolling cobalt sphere on the right, serif episode question + `STATISTICS FOR FINANCE` on the left.

**Not carried over from the reference frames**

- **No 3D extruded charts:** drop the dark 3D pie chart (panel 8 of [ref-alabaster-style.jpg](art-direction/ref-alabaster-style.jpg)). Charts stay crisp 2D.
- **No decorative corner circles / bokeh blobs:** drop the unlabelled translucent circles behind text in [ref-alabaster-style.jpg](art-direction/ref-alabaster-style.jpg). Every mark on screen earns its place.
- **No static textbook-slide headings:** do not replicate the permanent left-hand "Title + 2-line definition" layout from panels 2–7 of [ref-alabaster-style.jpg](art-direction/ref-alabaster-style.jpg). Teach by building the visual mechanism live.
- **No premature hook spoiler or downward count bars:** panel 1 of [ref-opening-sting.jpg](art-direction/ref-opening-sting.jpg) shows `μ`, `±3σ`, and a `-22.6%` bar pointing below zero on a count axis. In Episode 1's cold open, show only the 1987 intraday plunge; save the histogram and bell for SC 03–06, and keep the sphere on one consistent side of the curve during the sting.
- **No "ACT 1 · EP 1" pills or "complete at episode 5" labels** inside the video (Rule 1).

**Thumbnails** use the same high-contrast editorial serif (two to four words), one crisp graphic anchor (bell curve + crimson plunge/bar), and one crimson focal number; bottom-right corner clear. Test both dark obsidian and sunlit alabaster variants.

**To settle in the pilot:** procedural 2D canvas vs pre-rendered 3D pass for the rolling cobalt sphere sting (about 4 s of motion, 2 s hold); the warm-stone histogram's contrast on alabaster at phone size; serif maths rendering in canvas; crimson hatching test export; exact obsidian dark-mode values.

## The episodes

Hooks marked ✔︎ rest on historical facts that must be verified before scripting. Search phrases show TubeBuddy volume/competition. Titles are working titles; alternates are listed for testing.

### Act 1: reading the fact sheet

#### 1. Is the stock market random?

- **Mechanism:** daily returns → histogram → mean and standard deviation (volatility) → the bell curve laid over it and what "one sigma" means.
- **Twist:** October 1987 lies far outside the bell. Real markets have fat tails: random, but not the tame kind.
- **Named in passing:** why a bell appears at all (many small independent pushes add up), in one sentence. Risk growing with time moves to episode 5.
- **Formula:** standard deviation.
- **Hook ✔︎:** 19 October 1987. The Dow fell 22.6% in one day. On a bell curve fitted to ordinary days, that is a move of more than 20 standard deviations, which should not happen once in the age of the universe.
- **Mid-video beat ✔︎:** Burton Malkiel's students drew a "stock chart" by flipping a coin. A professional chartist looked at it and said to buy immediately. This carries the title's question (the random walk) without teaching it as a second mechanism.
- **Main picture:** daily returns fall one by one into bins and pile into a histogram; the bell curve is laid over it; 1987 lands far off the table.
- **Frame** ([style board](art-direction/ref-alabaster-style.jpg), [opening sting](art-direction/ref-opening-sting.jpg)): warm stone histogram and cobalt bell on sunlit alabaster; coin-flip chart and standard deviation card as clean hairline slips. Vertical axis counts trading days from zero; horizontal axis spans at least −5.5% to +5.5% (so days beyond ±4σ have bins from the start), with percent ticks and a separate row of sigma ticks. The 1987 crash day stands far left on a broken axis as a crisp crimson marker/pin with a callout (`1 DAY · −22.6%`). The cold open (about 45 s) resolves directly into the rolling cobalt sphere signature sting (about 6 s), with the title's question spoken over it. The histogram is the Dow's real decade to 16 October 1987: 2,528 days, sigma 0.92% a day, 20 days beyond three sigma where the bell expects 7 (numbers locked in the episode's plan).
- **Fact sheet stamp:** volatility. Blind spot: it assumes the bell.
- **Titles:** "Is the Stock Market Random?" · "The Day That Should Never Have Happened".
- **Search phrases:** is the stock market random 32/26, normal distribution stock returns 29/0, random walk stock market 28/0, fat tails explained 29/22, standard deviation in finance 36/42.

#### 2. Why does +50% then −50% lose money?

- **Mechanism:** returns multiply, they do not add → the typical path falls behind the average → logs turn multiplying into adding.
- **Twist:** the more a return swings, the more growth it loses: volatility drag.
- **Named in passing:** the lognormal shape of prices; geometric mean as the name for the typical growth rate.
- **Formula:** growth rate ≈ average return − variance / 2. Shown with decimals on screen (0.20² / 2 = 0.02 = 2%), because whole percentages give nonsense here.
- **Hook:** a coin game. Heads, your money grows 50%; tails, it shrinks 40%. The average result of each flip is a 5% gain, yet almost everyone who keeps playing ends near zero.
- **Second beat:** a fund gains 100% and then loses 50%. Its "average return" is +25% a year and the money is exactly where it started.
- **Main picture:** a multiplication ladder (×1.5, ×0.6); then a thousand paths where a few winners drag the average up while the typical path sinks.
- **Frame** ([reference](art-direction/ref-ep2.jpg)): the fan of paths with the average and the typical path on the page; the multiplication ledger (1.00, ×1.50, ×0.60, 0.90) and the formula card as slips. Wealth starts at 1.00 and can never go below zero: on a linear axis the typical path flattens against 0, and the axis then switches to a log scale, where multiplying becomes straight-line adding. The formula card first works the game's own numbers, 0.05 − 0.45² / 2 ≈ −0.05, a loss of about 5% a flip (exact figure 5.1%); the 0.20² / 2 = 2% example comes later.
- **Fact sheet stamp:** compound return beside average return. Blind spot: the average is the one that gets advertised.
- **Titles:** "Why +50% Then −50% Loses Money" · "The Winning Bet That Makes Everyone Poor".
- **Search phrases:** average return vs actual return 29/0, volatility drag 28/16, log returns explained 27/29.
- **Watch out:** many tiny channels have made "your average return is a lie" videos with no views. The title and hook must not sound like theirs.

#### 3. Why does diversification work?

- **Mechanism:** two risky assets that do not move in step → the mix wobbles less than either → correlation from −1 to +1 sets how much. The gauge starts at 0 and +0.2, so the viewer sees that assets do not have to move opposite each other: for two equally risky assets mixed 50/50, the mix keeps 71% of the wobble at 0 and 77% at +0.2. It then visits −0.4 briefly as hedging (55%).
- **Twist:** in a crash, correlations jump towards 1 and the protection vanishes: at +0.9 the mix keeps 97% of the wobble.
- **Named in passing:** beta, as a one-minute payoff ("how much of this fund's wobble moves with the market"), shown as the slope of a scatter cloud. No regression mechanics.
- **Formula:** variance of a two-asset mix.
- **Hook ✔︎:** 2008. Portfolios spread across dozens of assets fell together: diversification vanished in the one year it was needed. Then back to 1952, where a 24-year-old student, Harry Markowitz, published 15 pages showing why it works the rest of the time.
- **Main picture:** two wobbling paths that partly cancel when mixed; a correlation gauge from −1 to +1 driving how much the mix wobbles.
- **Frame** ([reference](art-direction/ref-ep3.jpg)): Asset A, Asset B and the 50/50 mix as three rows on the page; the correlation gauge with its hatched crash zone and the variance card as slips. The paths are jagged return paths generated at the correlation shown, not sine waves, and the mix is computed from them. The gauge is a flat ink protractor with a needle, not a shaded knob.
- **Fact sheet stamp:** beta and correlation to the market. Blind spot: both are measured in calm years.
- **Titles:** "How Two Risky Stocks Make a Safer One" · "The Only Free Lunch in Finance (and When It Vanishes)".
- **Search phrases:** diversification explained 51/78, correlation explained investing 33/54, beta explained stocks 30/73.

#### 4. Skill or luck?

- **Mechanism:** the Sharpe ratio as signal over noise → every measured Sharpe has an error band → the band narrows only with the square root of the years. A Sharpe of 0.5 needs about 16 years to stand two error bands above zero.
- **Twist:** with thousands of managers, some will have long streaks by luck alone, and only the survivors are visible.
- **Named in passing:** regression to the mean, as the closing line on what tends to follow a streak.
- **Formula:** Sharpe ratio, with its error band (one error width is about 1 / √years; the drawn band is two).
- **Hook ✔︎:** Bill Miller's fund beat the S&P 500 fifteen years in a row, 1991 to 2005. Then it lost more than half its value in 2008. Was the streak skill?
- **Mid-video beat:** the letter trick (a thought experiment, presented as one). 1,024 people get a stock prediction; half are told "up", half "down". After ten weeks one person has seen ten correct calls in a row.
- **Main picture:** a Sharpe estimate with an error band that narrows as years are added; then a crowd of managers thinning year by year to a few "stars".
- **Frame** ([reference](art-direction/ref-ep4.jpg)): the narrowing band around Sharpe = 0.5 on the page; the 1,024 managers thinning to one as a slip. The band is labelled ±2 / √years (about 95%), the axis starts at year 1, and a dashed SHARPE = 0 line shows what the band clears at year 16. The funnel halves each step, 1,024 → 512 → … → 1 in ten steps, in flat colour.
- **Fact sheet stamp:** Sharpe ratio and length of track record. Blind spot: three good years prove almost nothing.
- **Titles:** "How Many Years Prove a Trader Isn't Just Lucky?" · "Skill or Luck?".
- **Search phrases:** sharpe ratio 96/100 (head phrase, the 829k video's ground), regression to the mean 97/78, survivorship bias 59/100.

#### 5. How do banks measure the worst day?

- **Mechanism:** percentiles of the returns histogram → value at risk as the cut line at 1% → Monte Carlo: simulate thousands of futures and read the cut line off them. The simulated paths fan out into a cone, which is where risk growing with the square root of time is shown.
- **Twist:** the cut line marks the doorway to disaster, not how deep the room behind it is. Expected shortfall measures the room.
- **Named in passing:** maximum drawdown, in one contrast: a retail fund reports its worst historical peak-to-trough drop, a bank's risk desk forecasts tomorrow's 1% cut line.
- **Formula:** value at risk.
- **Hook ✔︎:** JPMorgan's chairman asked for one number on his desk at 4:15 every afternoon: how much could the bank lose tomorrow? That report became value at risk.
- **The break ✔︎:** Long-Term Capital Management, 1998. Two Nobel laureates on the board, models that put the loss beyond any plausible lifetime, and about $4.6 billion gone in four months.
- **Main picture:** episode 1's histogram with a cut line at its left tail; thousands of simulated futures fanning out and raining into it; the room beyond the line.
- **Frame** ([high-fidelity reference](art-direction/ref-ep5-hifi.jpg)): episode 1's histogram on the page with the cut line at the worst 1% and the tail beyond it hatched; the Monte Carlo cone with one path's maximum drawdown, and the value at risk card, as slips. To correct: the reference's tail is about a fifth of the histogram, while 1% is some 25 days in 2,500, a sliver; zooming into that sliver is its own beat. For 15.8% yearly volatility the bell puts the cut line at −2.3% a day and the average loss beyond it at −2.7%; the reference's −4.8% is what fat tails do to it, and the frame says so. Square corners on the slips.
- **Fact sheet stamp:** two rows, worst drop (maximum drawdown, the fund's own history) and value at risk (one day, 99%). Blind spot: neither says how bad the worst case is. **The sheet is now complete.**
- **Titles:** "How Banks Measure Their Worst Day (and Why It Fails)".
- **Search phrases:** value at risk 81/100, monte carlo simulation 97/100, monte carlo simulation finance 8/63.

### Act 2: using probability to act

#### 6. Why is a 90% accurate market signal usually wrong?

Changed from the first draft, which asked "is this fund manager skilled?" and repeated episode 4's question and picture.

- **Mechanism:** an alarm that catches 90% of crashes → crashes are rare, so most alarms are false → the answer is read off a grid of 1,000 months before any formula appears.
- **Twist:** one alarm is weak, but evidence adds up. A belief updated signal after signal moves a long way. The second signal is a different, independent indicator (an inverted yield curve plus, say, a credit-spread or labour-market trigger), not the same curve a month later: 8.3% becomes 45% only if the two are independent. One spoken line says real indicators overlap, so the true figure is lower. The same updating answers "has my strategy stopped working?"
- **Formula:** Bayes' rule, read off the grid's coloured squares.
- **Hook A ✔︎:** Paul Samuelson's line from 1966: the stock market has predicted nine of the last five recessions.
- **Hook B ✔︎:** the inverted yield curve, long called the most reliable recession signal, and what followed its 2022 signal.
- **Main picture:** a grid of 1,000 months with the few crash months coloured; alarm lights over the hits and the false alarms; then a belief bar that moves with each new signal.
- **Frame** ([reference](art-direction/ref-ep6.jpg)): the grid of months on the page, the belief bar as a slip. Its arithmetic is right: 9 true alarms and 99 false ones give 9 / 108 = 8.3%, and a second independent alarm gives 45%. Exactly 1,000 dots (40 × 25) in time order, with 10 crash months of which one is missed. Colours follow the roles: crash months are crimson, calm months warm stone, and an alarm is an ink ring around its dot, so a false alarm is a ring on stone and a true one a ring on crimson. The alarms appear scattered through time first, then gather into 9 / (9 + 99). The belief bars are drawn to scale (1%, 8.3%, 45%) in one colour.
- **Titles:** "Why a 90% Accurate Market Signal Is Usually Wrong".
- **Search phrases:** bayes theorem 95/100, bayes theorem finance 15/91. Finance videos on Bayes are all under 4k views; general ones reach 900k.

#### 7. How much should you bet?

- **Mechanism:** a bet with an edge → bet too little and growth is slow, too much and ruin is certain → the growth curve has one peak (the logs of episode 2).
- **Twist:** the edge is never known exactly, so the peak is uncertain and the sensible bet is a fraction of it (episodes 4 and 6).
- **Formula:** the Kelly fraction.
- **Hook ✔︎:** 61 finance students and young professionals were given $25 and a coin they were told lands heads 60% of the time. Half an hour to bet as they liked. More than a quarter went broke; 18 of them staked everything on a single flip, and some bet on tails. (The payout was capped at $250; say so in a caption.)
- **Second story ✔︎:** Ed Thorp, a maths professor, beat blackjack using a formula from a Bell Labs paper about telephone noise, then ran a hedge fund on it for two decades.
- **Main picture:** a bet-size slider against a growth curve: a hump that peaks at the Kelly bet and falls to ruin past twice that.
- **Frame** ([reference](art-direction/ref-ep7.jpg)): the growth curve on the page with the bet-size slider directly under its horizontal axis, one to one, so the slider's thumb drives a vertical cursor along the curve; the 60% coin and f* = p − q = 20% as slips. For this coin the curve peaks at a 20% bet with growth of about 2% a flip, half Kelly (10%) still earns about 1.5%, and the curve crosses zero near 39%. Beyond that it plunges: −3.4% at a 50% bet, −29% at 80%, and without limit as the bet nears 100%. On one linear axis to 100% the peak would be a barely visible bump, so the main view covers bets of 0–50%, and a pull-back to 100% shows the plunge.
- **Titles:** "Why Smart People Go Broke Betting on a Winning Coin" · "How Much Should You Bet?".
- **Search phrases:** kelly criterion 47/91, expected value explained 58/100. Answers the open questions under the 659k video ("what if you don't know the probability?", "does this apply to investing?").

#### 8. How do quants make money when stocks go nowhere? (gated)

- **Mechanism:** two similar stocks drift apart and snap back → trade the spread → cointegration (tied by a leash) is not the same as correlation → sigma bands say when to enter and leave.
- **Twist:** the tie between the two drifts. The estimate has to be updated at every price by blending prediction and measurement, trusting whichever is less uncertain. This is a Kalman filter in one dimension, shown in about three minutes as two vertical uncertainty bands on the chart (yesterday's prediction and today's noisy price) snapping into one narrower band around the drifting ratio.
- **Formula:** the spread's distance from its mean in sigmas. The Kalman update appears as a picture, not a second formula.
- **Hook ✔︎:** August 2007. For three days the most carefully market-neutral funds lost heavily at the same time while the index barely moved. Goldman's finance chief spoke of 25-standard-deviation moves, several days in a row. This mirrors episode 1's crash.
- **Second story ✔︎:** Morgan Stanley, mid-1980s: the small group that built one of the first statistical arbitrage desks on pairs that drift apart and snap back.
- **Main picture:** two prices tied by a leash (the drunk and the dog); the spread swinging between bands; an estimate chasing a drifting ratio, its uncertainty narrowing with each price.
- **Frame** ([reference](art-direction/ref-ep8.jpg)): the pair with its leash on the page; the spread between ±2σ bands as a slip, with the Kalman bands drawn on the chart in place of the reference's belief bar. Each label appears once, and August 2007 has the same sign in both charts (in the reference A − B jumps up on the left and falls below −2σ on the right).
- **Titles:** "How Quants Make Money When Stocks Go Nowhere (Until 2007)".
- **Search phrases:** statistical arbitrage 54/70, statistical arbitrage explained 31/33, cointegration 33/26, kalman filter 93/100.
- **Gate:** narrowest audience and highest level of the eight. Decided after episodes 1–3 are out, from their retention and comments. Three options then: this episode as written; pairs trading only, with a full Kalman episode opening a second season; or a broader finale, "Why Every Financial Model Breaks in a Crash".

## Order and gates

1. **Episode 1 is the pilot.** It turns the look into code (page, slips, type, colour roles) and builds the shared objects.
2. **Per episode:** plan → title, thumbnail sketch (judged at a tenth of full size) and the first 30 seconds are agreed → sentence-and-picture sheet → plan review → rough blocking pass → creator's review → finish. The title is re-checked against Home at ship time, but the hook does not change after blocking starts.
3. Episodes 2–7 follow one at a time. Never several at once.
4. **After episode 3:** look at Home-feed reach and retention of 1–3, decide on episode 8, adjust length and level.
5. **After the last episode:** join them into one "Statistics for Finance, Full Course" video for the head search phrase. Each episode loses its outro and subscribe beat; a three-second bridge and a chapter mark go between episodes; a 20-second trailer of the fact sheet filling in opens it.

## Publishing

- **Playlist name:** "Statistics for Finance" (the head phrase).
- **Thumbnails:** one object, an arrow or circle, two to four large words; bottom-right corner kept clear.
- **Shorts:** one or two per episode from the hook and the main picture, through the usual Shorts workspace. To make that easy, each episode's main picture keeps its labels close to the object, not out at the frame's edges, so a vertical camera still reads it.

## Decisions

Proposed, with the review and my own suggestion agreeing. Each stands unless the creator says otherwise.

1. **Channel:** VisuPlain, as a broader "explained visually" channel (computing, AI, maths, finance).
2. **Fact sheet:** kept, for Act 1 only, as a stamp before the closing beat.
3. **Episode 8:** gated after episode 3.
4. **Voice:** the same narrator as the programming languages video.
5. **Look:** Sunlit Alabaster Editorial Hybrid (warm alabaster ground, crisp 2D vector charts, Cobalt / Warm Stone / Deep Crimson colour roles, plus the rolling matte-cobalt 3D sphere signature sting, about 6 s, after each episode's cold open), chosen by the creator on 2026-11-29. No "ACT · EP" pill inside the videos; `STATISTICS FOR FINANCE` appears only as quiet tracked-out subtext on the signature sting card.

Still open for the creator:

6. **Episode 8's shape.** The creator asked for statistical arbitrage with a Kalman filter; the review says to pick one of the two. This draft keeps both, with Kalman as a three-minute picture of uncertainty bands on the chart. To be confirmed at the gate.
7. **Second season:** the review suggests options and Black-Scholes first (built from coin-flip trees), then volatility clustering.

## Left out on purpose

Formal hypothesis tests beyond skill-or-luck, time series models, options pricing, regression mechanics, multi-dimensional Kalman filters, anything that reads as a trading recommendation.

## What changed on 2026-11-29

- **Art direction updated to Sunlit Alabaster Editorial Hybrid** ([ref-alabaster-style.jpg](art-direction/ref-alabaster-style.jpg), [ref-opening-sting.jpg](art-direction/ref-opening-sting.jpg)): warm sunlit alabaster ground with subtle grid, wafer-thin hairline slips instead of brutalist offset shadows, high-contrast black editorial serif, and **Cobalt / Warm Stone / Deep Crimson** colour roles (solving the sage/terracotta luminance and colour-blindness issue natively). Muted teal reserved for Asset B in multi-asset episodes (Ep 3 & 8).
- **Signature opening sequence (about 6 s, every episode):** added Concept 1 (*The Rolling Sphere & The Curve*) after each episode's cold open — hook line morphs into the rising cobalt S-curve, matte cobalt 3D sphere rolls in along the floor and settles with a ceramic *clack* on the right, revealing the episode question + `STATISTICS FOR FINANCE` on the left.
- **Explicit guardrails on AI style references:** no 3D extruded charts, no decorative background circles, no static left-hand textbook definitions, and no premature histogram/bell spoiler in Episode 1's cold open.
- **Fund name:** replaced "Meridian" (real US fund family) with an unbranded `GLOBAL EQUITY FUND`; "Halcyon" was tried and dropped, as it was a real firm's name until 2018.
- **Review fixes, same day:** one length for the sting (about 6 s, with the episode's question spoken over it; it was 3–5 s, 3.5 s and 4.0 s in different places) and one for the cold open (30–50 s); the sphere rolls on the floor, not on the curve; episode 6's frame line uses the new colour names; the outline boards of episodes 2–8 carry the new palette; episode 1's numbers are locked from the Dow's real daily closes ([data/](data/)).
- **Length estimates** use the narrator's measured pace (about 168 words a minute overall). At that pace episode 1 comes to about 11 minutes, a minute under the 12–18 minute range; it is not padded to reach it.

## What changed on 2026-11-28

From the creator's review, folded into the sections above:

- The look was raised to financial print: main chart unboxed on the page, cards only for slips of paper, Prussian indigo, hatching in place of dot fades, serif maths with coloured underlines, ledger arithmetic, flat ink instruments, duotone archive pictures. Four high-fidelity reference frames were added.
- Episode 3 starts its gauge at 0 and +0.2; episode 5's stamp separates the fund's worst drop from the bank's one-day number; episode 6's second alarm is an independent indicator; episode 8 shows the Kalman update as bands on the chart.
- Every reference-frame correction from the review is in the episode's "Frame" line.

Adjusted while folding it in:

- Sage and terracotta as proposed have equal brightness, so sage fills are lightened and nothing rests on red against green alone.
- Episode 7's main view covers bets of 0–50%; to scale, a 0–100% axis hides the peak.
- Episode 5's 1% tail is drawn to scale and gets its own zoom.
- The fact sheet's numbers were made consistent (correlation 0.90, value at risk −2.3%, two rows for the worst drop) and the fund's name is to be checked.
- Hatching gets a minimum line width and a test export.

Earlier the same day:


- Art direction added: flat graph-paper editorial, from the creator's seven reference frames. The 3D directions are dropped for this series.
- Colour roles fixed: indigo for the model, sage for the outcome, terracotta for the tail.
- A "Frame" line per episode says what goes on the page and on the slips, and which numbers in the reference need correcting.
- Episode 2's formula box now works the coin game's own numbers first.

## What changed after the review

- Length target moved from 10–15 to 12–18 minutes, to match the research.
- New rule: one mechanism, one twist, one formula. Every episode's topic list was cut to fit it.
- Episode 1 lost the central limit theorem (now one sentence) and square-root-of-time scaling (moved to episode 5's Monte Carlo cone). The random walk stays as the Malkiel beat, because it is the title's question and an open search phrase.
- Episode 3 keeps the two-asset mix as its core; beta is a one-minute payoff without regression.
- Episode 4 gained the 16-year rule of thumb; regression to the mean is a closing line.
- Episode 5 gained the doorway-and-room picture for expected shortfall and completes the fact sheet.
- Episode 6 was rebuilt around false alarms and base rates, so it no longer repeats episode 4.
- Episode 8 was narrowed, with three options at the gate.
- Hook choices were made per episode (1987; the coin game; 2008 then Markowitz; Bill Miller; the 4:15 report then LTCM; the $25 coin experiment; August 2007).
- Corrected: Markowitz was 24 and the paper runs 15 pages (still to be verified with the other historical facts).
- The fact sheet became a two-act device; title, thumbnail and opening are agreed before blocking; the full-course video gets bridges and a trailer.
- Not taken: "(The 20-Sigma Day)" as a title tag, because "sigma" means nothing to a viewer who has not yet watched the episode.

