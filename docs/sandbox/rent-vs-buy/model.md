# Rent vs buy: the model as built

Written while building (stages 1–4; revised after the audit of 2026-12-13). Each mechanism in two sentences and its source. Parameters and their
sources: `scripts/sandbox/rent-vs-buy/params.mjs`; data sources: `scripts/sandbox/rent-vs-buy/data/SOURCES.md`.

## World

- **History table.** One aligned monthly table per metro (house-price index, rent index, unemployment) plus national
  series (30-year mortgage rate, S&P 500 total return, CPI-U, Treasury yields). Quarterly FHFA values sit on their middle
  month with log-linear months between; bimonthly rent observations (before 1987) are interpolated the same way.
  *Sources: FHFA, BLS via FRED, Freddie Mac PMMS, Shiller/datahub.*
- **Dollar levels.** Indexes give change; dollars come from Zillow's single-family typical value (ZHVI, mid tier) and
  single-family rent (ZORI) averaged over one anchor year (2019), carried back and forward by the FHFA and CPI-rent
  indexes. The equivalent home's rent is ZORI × `rentAdj` (1.0, ASSUMED), because ZORI and ZHVI do not describe the
  same houses. *Source: Zillow Research.*
- **Exact cohorts.** A pair that starts in month m lives the real months that followed, up to 360 or the end of data
  (2026-08). Full 30-year cohorts therefore start no later than 1996-08; a 2006 start has 20 years, a 2012 start 14.
- **Block bootstrap.** A 30-year future starts at a drawn real month (so the purchase price, rent and mortgage rate are
  that month's), then continues with blocks of 3–7 consecutive years drawn from the metro's history, every series from
  the same dates. Price, rent, CPI and share indexes chain monthly changes across joins; rates and unemployment take
  the block's own level. Every tick records the history month it came from.

- **Buying today.** The same block bootstrap, but every pair buys at the last month of data (2026-08: that month's
  price, rent and 30-year rate) and all 30 years after it are drawn blocks. It shows history's range of what could
  follow a purchase now; which stretch of history comes next is not forecast. Starting price-to-rent does not pull
  later growth back toward its history (no mean reversion), and refinancing (stage 3 on) matters most for
  today's buyer because 6.67% sits above much of the history drawn after it. A check (`todayFirstBlock: matchPR`) starts
  the first drawn block where the metro's price-to-rent was within 10% of today's.

## Ledger (one pair)

- **The pair.** Two households identical at month 0 (same savings, metro and future); one buys, one rents the same
  home. Start savings = down payment + buyer closing costs; the renter invests all of it on day one.
- **Purchase.** Price = metro level that month; 20% down (ASSUMED), closing costs 3% of price (ASSUMED), 30-year fixed
  loan at that month's PMMS rate, no points. PMI (0.6%/yr of the loan, ASSUMED) while loan > 80% of the original
  value. *Source for the 80% rule: Homeowners Protection Act 1998.*
- **Owner's monthly cost.** Principal and interest, property tax (metro effective rate from ACS 2023, constant),
  insurance (0.5%/yr of value, ASSUMED) and maintenance (1%/yr of value, ASSUMED), all on the value at the start of the
  month. Maintenance is charged on the whole value, land included, which is heavier in expensive-land metros (SF).
- **Renter's monthly cost.** Rent = the start rent moved by the metro CPI rent index each month, plus renter's
  insurance (1% of rent, ASSUMED). CPI rent tracks sitting tenants' rents, which move more smoothly than new leases.
- **The gap.** Both households get the same monthly housing budget, the larger of the two costs; the cheaper one has
  the difference and invests `investShare` of it (textbook: all), the rest is consumed. When rent overtakes the owner's
  cost the owner becomes the investor.
- **Mortgage-interest deduction.** Each month the owner gains marginalRate (22%, ASSUMED) × (interest + property tax
  − the year's standard deduction), when positive, with property tax capped by the SALT cap from 2018 and interest
  limited to the acquisition-debt cap ($1M from 1988, $750k from 2018). Thresholds are the law of the history year a
  tick came from, rescaled to the path's price level in the bootstrap. *Source: IRS forms 1975–2026
  (data/tax-history.json); 26 U.S.C. §163(h)(3).*
- **Portfolio.** 100% S&P 500 total return (Shiller monthly data, so month-averaged prices), less a 0.05%/yr fee
  (ASSUMED); contributions at month end. Bonds and cash exist in the data but are unused in stage 2.
- **Net worth.** What each household would hold if it liquidated that month: home value less 6% selling costs
  (ASSUMED), less the mortgage, less 15% tax on home gain above the $500k exclusion (26 U.S.C. §121), plus the portfolio
  less 15% tax on its unrealised gains (ASSUMED bracket). Reported nominal and in start-year real dollars (CPI-U).
- **Reconciliation.** Each month, for each household, the change in gross wealth must equal budget in − housing spending
  (interest, tax, insurance, maintenance, PMI, rent) − consumption + market moves. The worst residual in a full stage-2
  run is about 5×10⁻⁸ dollars.

## Lives (stage 3)

`life.mjs` draws one schedule per pair from a seeded fork (`life:<pair id>`), applied to both households: same job,
same luck, so tenure is still the only difference inside a pair. `decide.mjs` holds the rules (stage 3: textbook only).
`ledger.mjs` `simulateLives` runs the pair; with stage 2's budget rule and every event off it reproduces the stage 2
ledger to 2e-8 dollars.

- **Start age.** 25–34 or 35–44, in proportion to the metro's renter householders of those ages (ACS 2023 B25007),
  uniform within the bracket. Age only sets the move hazard.
- **Income.** Set so the first month's principal, interest, property tax, insurance and PMI are 28% of gross income
  (front-end guideline; maintenance excluded, as lenders do), the same for both households, growing with the future's
  CPI plus 1% a year real (ASSUMED). The report compares buying-today income with the ACS 2023 median household income:
  1.2× (Detroit) to 2.3× (SF), so the model follows households who can buy the median-priced house.
- **Budget (audit 2026-12-13).** Each household gets the same housing-and-saving budget: a fixed share of its own
  income, set by the larger month-1 housing cost. What housing does not use is the surplus (saved per the household's
  traits); housing above the budget is paid by cutting other spending up to 50% of income (HUD's severe cost burden),
  beyond that from savings, credit, then arrears. So a cash-out loan or a rent rise crowds out that household's own
  saving. Stage 2's rule (both get the larger of the two costs each month) stays as the `equalOutlay` sensitivity row.
- **Job loss.** Monthly hazard for each of 2 earners = u·f/(1−u), the steady-state flow, with u the future's
  unemployment rate (metro LAUS, national before 1990) scaled by the national ratio of the bachelor's-and-higher rate to
  the headline rate (FRED LNS14027662, 0.40–0.66; before 1992 the mean), since the buyers earn above the median and f = 4.345 / mean weeks unemployed (BLS UEMPMEAN, national).
  The pair leaves a spell with chance f each month. In a spell the household loses half its income, gets 40% of that
  back as unemployment insurance for 6 months (26 weeks), and cuts non-housing spending by 20%.
- **Emergency fund.** Both households keep 3 months of income (ASSUMED, range 0–6; planners advise 3–6 months of
  expenses) in cash earning the 3-month T-bill rate (FRED TB3MS), topped up as income grows. The buyer saves it on top
  of the down payment, so a pair's start savings = down payment + closing costs + fund, and the renter twin invests the
  rest. Added at the creator's request (2026-12-13) after the first stage 3 run, where buyers without one were forced
  out by money far more often than published delinquency allows.
- **Shortfall.** What the household cannot pay comes from its emergency fund, then its portfolio (capital-gains tax realised on the sale), then
  unsecured credit up to 2 months of income at 18%, then goes unpaid (arrears). Once re-employed, the surplus plus up to 5%
  of income (other spending cut) rebuilds: arrears, then debt, then the fund, then the portfolio it drew down.
- **Forced sale.** After 4 unpaid months (no foreclosure before 120 days delinquent, 12 CFR 1024.41(f)) an owner sells
  at market less 6% selling costs. If the sale does not cover loan plus arrears, savings and credit cover the rest;
  what is still missing is a foreclosure, the deficit forgiven (non-recourse simplification). The former owner rents
  and cannot buy again for 7 years after a foreclosure (Fannie Mae Selling Guide B3-5.3-07) or 4 years after a distress
  sale (the pre-foreclosure-sale wait as analogue); its house is dark until it owns again. A renter 4 months behind is evicted; the arrears become debt.
- **Moves and splits.** Moving to another metro (CPS 2023: moved to a different state in the past year, by age; the
  different-county rate is the high end) and splitting (the state's refined divorce rate from ACS 2023: women divorced
  in the past 12 months over married women, CA 1.36%, TX 1.52%, MI 1.35% a year; swept 1.1–2.5%) force an
  owner to sell; renters pay a move. An owner who sells to move buys an equivalent home again (audit 2026-12-13) at that
  month's price and mortgage rate, putting the sale's equity into it (at least 20% down) and paying closing costs again;
  it waits as a renter (state 4) while savings fall short. A split follows one partner: the home is sold, every
  balance halves (the other half leaves the ledger), income halves with one earner left, and the next home or rental
  is half the size. A couple splits at most once. Afterwards both stay on the same metro's paths.
- **Big repairs.** 40% of expected maintenance arrives as repairs of 3% of the home's value at random months; the rest
  stays monthly, so expected maintenance is unchanged.
- **Landlord non-renewal.** 5% a year (ASSUMED): the renter pays a move (1 month's rent).
- **Refinancing.** Textbook: when the market rate is 1 point or more below the loan rate, the owner has a job, owes
  under 95% of the value and has 5+ years left, the balance (plus 1.5% costs) is re-amortised over the remaining term.
- **Property tax.** San Francisco purchases follow Prop 13 (California Constitution art. XIII A): 1.15% of the price,
  the assessed value rising at most 2% a year (or by CPI if lower) and never above market value; a re-purchase resets
  it. Elsewhere the ACS effective rate on market value.
- **Cash-out.** Uses from the Fed 2002 survey: 11% invested, 26% pays the household's credit debt (or debts outside the
  model), the rest is spent.
- **Dark houses.** State 0 from a forced sale until the household owns again, for an evicted renter until it has a job,
  and in the month of any sale; state 4 for a buyer renting between a move and buying again.
- **Calendar check.** For every exact-history buyer, owner-months behind on payments and distress sales are counted by
  calendar year and set beside FRED DRSFRMACBS (banks, 30+ days delinquent, national). Nothing is tuned to it.

## Behaviour (stage 4)

`decide.mjs` `drawTraits` draws one set of traits per pair from a seeded fork (`traits:<pair id>`); both twins
share them (same people, different tenure). `--behaviour textbook` gives everyone the stage 3 traits, and the ledger
then reproduces stage 3 exactly. Rules are plain functions in `decide.mjs` (`gap`, `refinance`, `drawdown`,
`shortfall`).

- **Share of the surplus invested.** 44% invest none of it (SCF 2022: 44% of families did not spend less than their
  income); the rest invest a share drawn from a beta distribution with mean 0.5 (ASSUMED: no study measures what
  renters do with the rent-vs-own difference). The uninvested part is spent. Mortgage principal stays fully saved
  (Bernstein & Koudijs, QJE 2024). The sweep fixes this share for everyone, 0 to 1, and reports where the median
  result flips (the plan's stage 4 check).
- **Emergency fund.** 45% hold 0–3 months of income in cash, the rest 3–6 (SHED 2025: 55% have 3 months of
  expenses in rainy-day savings).
- **Panic selling.** 2% sell all shares the first month the market is 20% below its peak, once per fall; they stay in
  cash 6–48 months (median 27) and then buy back (Fidelity 401(k) 2008–09: 1.6% sold all equities, about half still
  out 27–32 months later). Selling realises capital-gains tax.
- **Refinancing.** 20% never refinance (Keys, Pope & Pope 2016); the rest at a rate drop drawn between 1.0 and 1.4
  points (Agarwal–Driscoll–Laibson rule as applied by the FDIC, 2023).
- **Cash-out.** 40% of refinancers take cash out up to 80% of the value (Freddie Mac, rate-driven refinance waves of
  2021: 38–51%); its uses follow the Fed 2002 survey (11% invested, 26% to debts, the rest spent).
- **Not yet:** trading up (NAR: 36–47% of sellers buy a bigger or more expensive home, after a median 10 years) —
  it needs a second purchase in the ledger; job-offer decisions (moves stay forced).

## The cast (stage 5)

`cast.mjs` (or `run.mjs --stage 5`) picks five pairs from the stage 4 run by rule, each the pair at the median outcome of
its story, so none is a cherry-pick: A Detroit 2006 buyers who lost the house (median of 11, year-10 gap), B San
Francisco 2012 buyers who never sold (of 60), C Dallas buying today (of 3,334, year 30), D Dallas pairs who never put a
dollar in shares (of 412), E San Francisco refinancers who cashed out (of 596). The plan said 12–20 households; the
audit argued for 3–5 recurring heroes; more stories are one entry each in `STORIES`.

Their world, life events and starting traits stay fixed. At turning points a local model remakes the decision and
writes the one-line thought shown on screen: the monthly surplus at move-in (invest all / half / a little / none), each
of the first two job losses (keep or pause investing, cut other spending 0–50%), a 20% share crash (hold or sell all
and stay out 6–60 months), a refinance window (rate 0.75 points below the loan; refinance or wait, optional cash-out up
to 80% LTV), and buying again after a move. At most 10 decisions a household; then the crowd rule. The prompt gives a
two-line persona from the household's traits, its own balance sheet that month, its earlier choices, the event and the
allowed actions; no calendar date (so the model cannot know what history comes next) and no names. Replies are strict
JSON; a thought with digits, names, brands or advice, or over 30 words, gets one retry, then the crowd rule (logged).
An amount outside its range is kept at the nearest allowed value (logged as `clamped`).

The ledger runs again from month 0 after each new decision until no decision is missing, so every decision sees the
consequences of the earlier ones. Every prompt and reply is in `cast.json`; `--cast replay` rebuilds the cast from it
without the model and must give identical series (checked by hash). The cast never enters a headline number; `cast.md`
sets each household beside its rule-driven self.

Model: Meta-Llama-3-8B-Instruct from the local Hugging Face cache, imported into Ollama at int4 (`rvb-llama3-8b`),
temperature 0, fixed seed. Its thoughts are generic and repetitive; a stronger local model would need a download.

## Checks and the render pack (audit 2026-12-13)

- **Stock-history checks.** `stockShare` 0.6 (60/40 with 10-year Treasuries) and `equityHaircut` 0.02 (US shares 2%
  a year worse in real terms), each with drawn behaviour and with 0% and 100% of the surplus invested.
- **Down payment in savings (review 2026-12-13).** `downPaymentIn` 'savings' keeps the renter twin's would-be down
  payment in cash at the 3-month Treasury bill rate instead of shares; the monthly surplus still follows `investShare`,
  and a household that comes back after a panic sale re-invests only what it took out of shares. It is a fifth row of
  the stress table, the check for "the down payment in shares decides year 30". Default 'shares' is unchanged.
- **Moves apart from splits.** `flags.split` marks a household that split; the forced-sale table has two more rows,
  "moved and sold, never split" and "split", with the average number of purchases.
- **Look slice.** `slice/render.mjs` draws a 10-second test of the cardboard look in headless Chrome from the render
  pack (Detroit 2003–2010 districts, the `detroit-2006` hero pair in front with its balance sheet on a card, the
  year-10 buyer − renter pile): Three.js with shadows, ambient occlusion, bloom and tilt-shift depth of field. Light
  code: amber owner, dim ember owner who owes more than the home is worth, blue renter, blue with a lit amber door for
  a buyer renting between homes, grey and unlit for a lost home.
- **Render pack.** `pack-scene.mjs` writes `pack/<metro>-city.json` (exact-history city on the calendar, one pair per
  start month, quarterly) and `pack/<metro>-pile.json` (quantized piles: 50 houses per tenure on a log ruler, 100 pairs
  on a signed buyer − renter ruler with lost homes dark), each under 2 MB. The signed ruler has 24 equal-width bins
  between −R and +R (R = the larger of the 5th and 95th percentile of the gap, rounded up to a round figure) and one
  clamped bin at each end, so a stack's height is the density; unequal bins drew a false valley at $0.
  `pack/heroes.json` (`heroes.mjs`) holds the pairs the film follows: the median pair of each story under the crowd
  rules, with monthly home value, mortgage owed, savings, net worth, state and brightness for both twins. `ticks/` also carries the calendar grid and
  the history month behind every tick of sampled pairs.

## Stage 1 conventions (template video)

- The video's figures are reproduced with monthly compounding at 1.10^(1/12), annual 3% rent steps, and the renter's
  contribution computed against an owner cost held at $2,653. The narration says the owner's costs rise with value,
  but its numbers only match if they do not; the ledger follows the numbers and the report says so.

## Outputs for the renderer

- **Districts and lots.** A district is a start year; within a (metro, mode, district) the pairs are shuffled by the
  seed and laid out row by row, each pair on two neighbouring lots (`lot`, `pairLot`). Nothing else clusters houses.
- **State and brightness.** Per household per month: 1 owner (amber), 2 renter (blue), 0 dark (forced sale, from stage
  3), 3 beyond recorded history (late cohorts). Brightness = log2(real net worth / start savings) mapped −2 → 1 and
  +4 → 255.
- **Pile.** For years 5, 10, 20, 30, each household's bin on a dollar ruler (real dollars of the last data month,
  bin width chosen so ~40 bins span the 1st–99th percentile, outliers clamped to the end bins) and its stack height.

## Decisions by the creator (2026-12-13)

- Metros: San Francisco, Dallas, Detroit (`--metro all`). Houston and Chicago stay runnable by name.
- Equivalent home's rent (`rentAdj`): Zillow's same-tier rent as the base; every headline is shown as a band with
  the rent 15% lower / as measured / 15% higher, and the video carries a price-to-rent beat (report: "Headlines in
  words").
- Report wording: shares rounded to "in 10", start years named, and the number of separate 10- and 30-year stretches
  of history stated beside every result.
- Emergency fund: the textbook households keep one (3 months of income), added after the first stage 3 run.
- Start age: a spread, not one age; drawn from a sourced distribution when age first matters (stage 3 hazards).
- Mortgage-interest deduction: modelled from IRS standard-deduction history (supplied above).

## Simplifications marked

- Property-tax, insurance and maintenance rates constant over 1975–2026; tax reassessed on market value monthly (no
  Prop 13 caps in California, no Texas homestead caps).
- The $500k home-gain exclusion applied to all start years (law since 1997). Married filing jointly assumed.
- Portfolio taxed only at liquidation (no annual dividend tax drag).
- The renter's rent follows the metro CPI rent index from the start, not a market reset at each lease.

## Not modelled (so far)

- Other itemised deductions (state income tax, charity) that would push more owners past the standard deduction; one
  marginal rate for every year and income; the deduction computed monthly rather than once a year.
- Trading up and job-offer decisions (stage 4 leaves them out); the cast (stage 5).
- Cash-out outside a rate refinance, recasting, loan modifications, forbearance, short sales; recourse states' deficiency
  judgments. After a split the job-loss schedule still uses the two-earner hazard.
- Moving to a different metro's prices after a job move; buying again after a forced sale.
- Health shocks, children, inheritance as events; income dropping with age.
- Landlord-investors, adjustable-rate mortgages, inheritance, retirement drawdown, state income tax (out of scope).
- Points, HOA fees, home improvements that raise value, property-tax caps, rent control.
- Share returns other than the US S&P 500 (the bootstrap reuses one exceptional equity history).
