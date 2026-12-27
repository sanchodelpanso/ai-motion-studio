# Rent vs buy: simulation build plan

A brief for the model that writes the code (Opus). It is self-contained: read this, then
`docs/youtube-research/2026-12-13-rent-vs-buy-angle.md` for why the video exists. Nothing here is built yet.

## 1. What this is for

A YouTube video on a new channel. Every existing rent-vs-buy video follows one buyer and one renter through one
smooth future. This simulation runs 10,000 buyer/renter pairs through 30-year futures taken from real history, in
three US metros, and answers: **how often does each side win, and what decides it?**

The claim to test, not to assume: the purchase year and whether a household was ever forced to sell matter more
than the choice itself. Whatever the simulation shows is the video. Do not tune towards a result.

Decided by the creator (2026-12-13):
- Crowd decisions come from behavioural rules with stated sources. A local LLM decides only for a cast of 12–20
  named households.
- Three metros. 30-year horizon.
- Depth before count: every mechanism in the model must be showable on screen. No mechanism without a visible effect.
- The look is a cardboard model city with windows lit from inside (`look-reference.jpg`, section 11a). It decides
  what the logs must carry.

## 2. Ground rules

- **Language:** Node 20+, plain ES modules (`.mjs`), no build step, no new dependencies unless one is unavoidable
  (say so before adding it). The machine has Python 3 without NumPy; do not rely on it.
- **Deterministic:** one seeded generator (mulberry32 or similar) passed down explicitly. Same seed, same bytes out.
  No `Math.random`, no dates from the clock in outputs.
- **Simulation and rendering are separate.** The simulation writes logs; a replay renderer (not part of this brief)
  draws them. The simulation never draws.
- **Real money, real claims.** Every number that is not simulated has a source recorded beside it
  (`data/SOURCES.md`: series id, URL, date fetched, licence note). Parameters live in one file with a comment and a
  source per line. An unsourced parameter is marked `ASSUMED` and listed in the run report.
- **Monthly tick**, 360 ticks. All money is tracked in nominal dollars and reported in both nominal and
  start-year-real dollars.
- No tests suite (this project verifies by running). The stage checks in section 9 are the verification.
- Do not edit anything outside `scripts/sandbox/rent-vs-buy/`, `docs/sandbox/rent-vs-buy/` and
  `renders/sandbox/rent-vs-buy/`. Other sessions work in this checkout: no stash, no reset, commit only your own files,
  straight to main.

## 3. Layout

```
scripts/sandbox/rent-vs-buy/
  params.mjs          every parameter, with source or ASSUMED
  rng.mjs             seeded generator, normal, choice, shuffle
  data/
    fetch.mjs         downloads the raw series (run by hand, once)
    raw/              downloaded files, untouched (gitignored if large)
    build.mjs         raw → series.json (monthly, aligned, gaps reported)
    series.json       the world's history, one object per metro + national
    SOURCES.md
  world.mjs           history → futures (section 5)
  ledger.mjs          the money: mortgage, taxes, costs, portfolio (section 6)
  life.mjs            life events (section 7)
  decide.mjs          crowd decision rules (section 8)
  cast.mjs            cast households + the LLM hook (section 10)
  run.mjs             command line: stages, seeds, outputs
  report.mjs          run → report.md + summary.json
docs/sandbox/rent-vs-buy/
  sim-plan.md         this file
  model.md            written while building: each mechanism in two sentences + its source
renders/sandbox/rent-vs-buy/<run>/
  summary.json  households.json  ticks/<metro>.json  cast.json  report.md
```

## 4. Data

Fetch once, keep raw files, build one aligned monthly table. Verify every series id against the provider before
use: the ids below are my best knowledge, not checked. If a series is missing or short, report it and propose a
substitute; do not silently splice.

| Need | Preferred source | Notes |
|---|---|---|
| House price index per metro | FHFA all-transactions HPI by metro (quarterly, from about 1975) | Interpolate to monthly. Case-Shiller metro indexes as a cross-check where they exist. |
| Rent index per metro | BLS CPI "rent of primary residence" by metro area | Long history for large metros. Where a metro has none, use the regional series and say so. |
| Price and rent levels | Zillow ZHVI and ZORI (or Census ACS medians) for one anchor year | Indexes give change; this anchors dollars. |
| 30-year mortgage rate | Freddie Mac PMMS (FRED `MORTGAGE30US`), weekly from 1971 | Monthly average. |
| Share returns | Shiller's monthly S&P data with dividends | Total return. |
| Bond/cash return | 10-year Treasury (FRED `GS10`), 3-month bill (`TB3MS`) | For the 60/40 option and cash buffers. |
| Inflation | CPI-U (FRED `CPIAUCSL`) | |
| Unemployment | Metro rate from BLS LAUS (from 1990); national `UNRATE` before that | Drives job loss. |
| Property tax, insurance, maintenance | Effective rates by state/metro from a citable survey | Per metro, constant unless a source gives history. |

**Metros.** Proposed, for the contrast in price-to-rent: San Francisco (expensive), Cleveland (cheap, flat),
Austin or Dallas (boom). The final three depend on which have complete price **and** rent history back to the 1980s;
check coverage first and report a table of start dates before choosing. Usable window is the overlap of all series.

## 5. The world: futures from real history

Two modes, both kept:

1. **Cohorts (exact history).** A household that starts in month *m* lives the actual following 360 months. One
   cohort per start month where 30 years of data exist. This is fully checkable and is the backbone of the claim
   about purchase year.
2. **Block bootstrap (many futures).** To get past the few dozen independent histories: build 30-year paths by
   joining blocks of 3–7 consecutive years drawn from history, **all series taken together from the same dates**
   (prices, rents, rates, shares, inflation, unemployment), so that crashes, job losses and rate moves keep
   arriving together. Work in monthly changes, not levels. Block length and the join rule are parameters; report how
   the result moves when block length changes.

Never draw each series independently. Never draw single months.

Output per future: monthly arrays of price index, rent index, mortgage rate, share total return, bond return, CPI,
unemployment rate, each tagged with the historical date it came from (the renderer shows "this stretch is 2007–2011").

## 6. The ledger: one pair

A pair is two households identical at month 0 (same income, same savings, same metro, same future): one buys, one
rents an equivalent home. Net worth at month *t*:

- **Buyer:** home value − mortgage balance − selling costs if sold now + portfolio + cash.
- **Renter:** portfolio + cash.

Mechanisms (each a small pure function):
- Purchase: price from the metro level × index; down payment %; closing costs; fixed 30-year mortgage at that
  month's rate; PMI when down payment is under 20%, dropped at 80% loan-to-value.
- Owner's monthly costs: principal, interest, property tax, insurance, maintenance (expected rate + lumpy repairs
  from section 7), HOA optional.
- Renter's monthly costs: rent following the metro rent index; renter's insurance; moving cost when moving.
- **The difference:** whichever household pays less that month has the gap available. What they do with it is a
  decision (section 8), not an assumption.
- Portfolio: monthly contributions, total return from the future's path, an expense ratio. Taxes: mortgage-interest
  and property-tax deduction (itemise only when it beats the standard deduction for that year: simplify to one
  rule and mark it), capital-gains exclusion on a primary home, tax on portfolio gains at sale. Keep the tax model
  small and written down in `model.md`; mark each simplification.
- Income: starts at the metro median for the start year, grows with inflation plus a real career path; stops during
  unemployment.

**Stage 1 check:** with constant rates this ledger must reproduce the 2.4M-view template video's numbers ($350k
house, 20% down, $10k closing, 7% fixed, $1,863 principal and interest, $350 tax, $150 insurance, $290 maintenance,
$2,000 rent rising 3%, renter invests $80k plus the gap at 10%; its year 3, 10 and 20 equity and portfolio figures
are in `renders/youtube-research/coverage/rent-vs-buy/nkT_K8l1rEw.txt`). Match to within rounding or explain each gap.

## 7. Lives: events

Each is a monthly hazard with a source, the same draw applied to both households of a pair (same job, same luck),
so the only difference inside a pair is tenure.

| Event | Driven by | Effect |
|---|---|---|
| Job loss | Base rate scaled by the future's unemployment rate | Income stops for a drawn duration; triggers the cash-shortfall decision |
| Job move to another metro | Rate by age | Owner must sell or become a landlord (v1: must sell); renter moves at lease end |
| Household change (partner, child, split) | Rates by age | Space need changes: trade up, or a forced sale and split of assets |
| Big repair (roof, HVAC, foundation) | Rate by home age | Lump cost for the owner only |
| Landlord does not renew / rent jump | Rate, higher in tight markets | Renter moves, pays moving costs, rent resets to market |
| Refinance window | Future's rate falls a threshold below the loan's rate | Decision |

Forced sale rule: an owner sells when cash and credit run out (cannot cover the payment for N months) or must move.
If the sale does not clear the mortgage, record negative equity and the loss; model foreclosure as loss of the home
and of the down payment plus a rent penalty for some years. Sources for hazard rates go in `params.mjs`.

## 8. Decisions for the crowd

Each household draws a few traits at month 0, from distributions with sources (household-finance studies; where
none exists, `ASSUMED` with a range that is swept in the report):

- `investShare`: fraction of the monthly gap actually invested (0…1). The single most important trait; the existing
  videos all assume 1.
- `panic`: probability of selling shares after a drawdown beyond a threshold, and how long they stay out.
- `buffer`: months of expenses kept in cash before investing.
- `refiAlert`: how big a rate drop before they refinance (many owners never do).
- `tradeUp`: tendency to buy a bigger home after equity grows.
- `cashOut`: tendency to borrow against home equity for spending.

Rules are plain functions `decide.<event>(household, state, rng) → action`, one per decision point, each under
twenty lines, each described in `model.md`. Decision points: where the gap goes each month, cash shortfall, refinance
window, share drawdown, move/stay on a job offer, trade up.

A switch `--behaviour textbook` sets every trait to the template videos' assumption (invest everything, never
panic, always refinance). The contrast between textbook and drawn behaviour is one of the video's beats.

## 9. Stages and what each must show

Build in order. Each stage has a command, an output, and a check. Stop after each and write three lines in
`report.md`: what it shows, what surprised, what is shaky.

| Stage | Command | What is on | Check before moving on |
|---|---|---|---|
| 1 One pair, smooth | `run.mjs --stage 1` | Ledger only, constant rates | Reproduces the template video's numbers |
| 2 Real history | `--stage 2 --metro all` | Cohorts, then bootstrap; no events; textbook behaviour | A cohort starting 2006 and one starting 2012 give visibly different results; totals reconcile month by month (no money created or lost) |
| 3 Lives | `--stage 3` | Events and forced sales | Forced-sale and negative-equity counts by start year are plausible against published foreclosure rates for 2008–2011 (state the comparison) |
| 4 Behaviour | `--stage 4` | Drawn traits | Sweep `investShare`; report the level at which the median result flips |
| 5 Cast | `--stage 5` | LLM decisions for the cast | Cast decisions logged and replayable with the model switched off |

For every stage from 2: the share of pairs where the buyer is ahead at years 5, 10, 20, 30; percentiles of the gap;
the same split by metro, by start year, by "ever forced to sell", by `investShare` band. And a sensitivity table:
each `ASSUMED` parameter moved to the ends of its range, effect on the headline share. A headline that flips inside
an assumed range must say so in the report.

## 10. The cast

12–20 named households, chosen from the stage-4 crowd after it runs so they cover the outcomes (the 2006 buyer who
was forced out, the renter who never invested, the one who refinanced twice, and so on). Their world and events are
fixed; only their decisions are remade.

- `cast.mjs` builds, at each decision point, a prompt with: a two-line persona, the household's actual balance
  sheet that month, the event, and the allowed actions. The model returns strict JSON:
  `{"thought": "<one or two sentences, first person>", "action": "<one of the allowed>", "amount": <number|null>}`.
- Model: a local one through Ollama or MLX (the machine is a 16 GB MacBook Air; an 8–9B model at 4-bit runs).
  Temperature 0, fixed seed, one retry on invalid JSON, then fall back to the crowd rule and log the fallback.
- Every prompt and reply is written to `cast.json`. A rerun with `--cast replay` reads decisions from that file and
  calls no model: the video is rendered from the replay.
- The cast never enters the headline numbers. Report them beside their own rule-driven twin: what the model chose
  differently and what it cost or earned.
- Thoughts are shown on screen, so the prompt forbids advice, brand names and anything about real people.

## 11. Outputs for the renderer

- `households.json`: one row per household: id, pair id, metro, start date, tenure, traits, final net worth, flags
  (forced sale, foreclosure, moves, refinances, months unemployed).
- `ticks/<metro>.json`: for a sample of pairs (a parameter; default 2,000 a metro, always including the cast):
  monthly net worth, home equity, portfolio, and events as `[month, type, amount]`. Numbers rounded to dollars,
  arrays not objects, to keep files small. Plus the percentile bands of all pairs per month.
- `summary.json`: every headline figure the script may quote, with the run id, seed, git commit, and parameter hash.
- `report.md`: the stage notes, the tables above, the sensitivity table, the list of `ASSUMED` parameters.

A figure may appear in the video only if it is in `summary.json` of a named run.

## 11a. The look, and what it asks of the simulation

Picked by the creator on 2026-12-13: an architectural model of raw grey-beige cardboard in a dim warm studio.
Reference: `docs/sandbox/rent-vs-buy/look-reference.jpg` (four moments: year 0, 8, 12, 30). The renderer is a
separate job; this section only fixes what the simulation has to hand it.

How the picture carries the data:

| On screen | Comes from |
|---|---|
| A house with **amber** light in its windows | An owner household |
| A house with **cool blue** light | A renter household |
| A house with **no light** | Forced sale or foreclosure; stays dark until the household buys or rents again |
| Brightness of the light | Net worth relative to the pair's start (dim = behind, bright = ahead), clamped |
| One cardboard city on its own table | One metro; three tables, visibly different (dense and tall, flat and spread, new and growing) |
| A district of the city | A **start cohort**: households that began in the same year stand together, like a subdivision built that year |
| Year-0 close-up of two identical houses | One pair: the buyer and its renter twin, side by side |
| Year-30 pile on a ruler | Every household moved to its final net-worth position; the ruler is dollars |
| A close-up house with a thought beside it | A cast household at a decision point |

The district rule matters. In the reference the crash darkens one neighbourhood. That is only honest if the dark
houses really share something, and what they share is the year they bought. So districts are start cohorts, and
"the 2006 streets go dark" is a true picture of the result, not a staged one. Do not cluster forced sales by any
other means.

Because both households of a pair must be findable, each pair occupies two neighbouring lots.

Additions to the outputs in section 11:
- `households.json`: `lot` = `[metro, district, row, col]` and `pairLot` for the twin. Districts are indexed by start
  year; lots are assigned deterministically from the seed. Include `startYear`.
- `ticks/<metro>.json`: per household per month a compact state code (0 dark, 1 owner, 2 renter) and a brightness
  byte (0–255) from the net-worth ratio, as typed-array-friendly flat arrays, for **all** households in the metro
  (this replaces "a sample" for state and brightness; full dollar series stay sampled).
- `pile.json`: for years 5, 10, 20, 30: each household's bin on the dollar ruler and its height in the stack, so the
  pile is laid out by the simulation, not guessed by the renderer.
- `cast.json`: each decision point also carries the lot and the month, so the camera can find the house.
- Metro character: a few numbers per metro for the model-maker (share of apartments, typical storeys, lot size),
  with sources, so the three tables differ for real reasons.

What the look rules out: no people, hands or animals on the model; no floating charts over the city (numbers sit
on small cardboard plates, as the year labels do in the reference); states are told by light, never by roof colour.

## 12. Out of scope

Rendering, script, narration, thumbnails. Landlord-investors, adjustable-rate mortgages, inheritance, retirement
drawdown, state income tax detail. Note anything else left out in `model.md` under "not modelled".

## 13. Open points to raise, not to decide alone

- The final three metros, after the coverage table.
- Whether pairs start at one age (32, as in the template) or a spread.
- Anything where a data gap forces a substitute series.
- Any result that looks too clean.
