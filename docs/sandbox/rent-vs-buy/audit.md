# Deep Audit: Rent vs Buy Simulation, Architecture & YouTube Readiness

**Scope audited:** All Stage 1–4 code in `scripts/sandbox/rent-vs-buy/`, data pipeline (`data/build.mjs`, `series.json`, `SOURCES.md`), docs (`sim-plan.md`, `model.md`, `stage-notes.md`, `look-reference.jpg`, `channel-look.md`), Stage 3 & Stage 4 outputs (`renders/sandbox/rent-vs-buy/stage4-seed20261213/`), YouTube strategy docs (`2026-12-13-rent-vs-buy-angle.md`, `2026-12-13-sandbox-channel-topics.md`), and the studio's 3D renderer (`src/mg/render3d.ts`).

---

## Executive Verdict

You have built an unusually rigorous economic simulation engine and landed on a standout visual concept (`docs/sandbox/rent-vs-buy/look-reference.jpg`) in YouTube's highest-RPM small-channel niche.

However, the audit uncovered **three major gaps** that would hurt both credibility and viewer engagement if you move straight to production today:

1. **Three silent bugs/distortions in `scripts/sandbox/rent-vs-buy/ledger.mjs` currently invert key economic stories** — most strikingly, taking a cash-out refinance and *spending half of it* makes buyers **richer and 3× less likely to face distress**, and buyers who are **forced to sell beat buyers who stay 30 years**.
2. **The current renderer outputs break two of the four hero shots in `look-reference.jpg`:** peak simultaneous dark houses in the city is **< 1%** (so "the 2006 streets go dark" never actually reads on screen), and `pile.json` stacks up to **1,389 overlapping houses in one bin** inside a 295 MB JSON payload with no renderer yet built.
3. **100% of effort so far is backend economics; 0% is narrative, visual prototyping, or viewer-retention craft** — and the current 5 findings contradict each other on screen unless resolved into one escalating causal story.

---

## 1. What Is Already Strong (Keep & Protect)

- **Audit-grade reproducibility:** Seeded RNG (`rng.mjs`), line-by-line `ASSUMED` vs sourced parameters (`params.mjs`), monthly wealth-conservation check (`maxResid ~ 5e-8`), OCR'd 1975–2026 IRS standard deductions, zero-diff BLS/FRED verification, and FHFA vs Case-Shiller cross-checks (`r = 0.81–0.92`). Almost no YouTube finance channel operates at this level.
- **Devastating Stage 1 hook:** Reproducing the 2.4M-view template video within 1.2% *and exposing that its own numbers hold taxes/insurance flat while its narration claims they grow* (`renders/sandbox/rent-vs-buy/stage4-seed20261213/report.md`, section 2) is an instant authority-builder for the opening minute.
- **High-leverage visual differentiation:** Every top-performing Rent vs Buy video is static AI cartoons or spreadsheets (`docs/youtube-research/2026-12-13-rent-vs-buy-angle.md`). A tactile miniature cardboard city with glowing windows and physical sorting piles—powered by Three.js (`BokehPass`, `UnrealBloomPass`, `GTAOPass` already in `src/mg/render3d.ts`)—will stop scroll on Home/Suggested immediately.

---

## 2. Critical Simulation & Economic Audit (Fix Before Locking Numbers)

### 2.1 SEVERE — The "Free Money" `Bud = Math.max(...)` + Cash-Out Refi Distortion
**Where:** `scripts/sandbox/rent-vs-buy/ledger.mjs` lines 186–202 and 246–256.

> In Stage 4 bootstrap, owners who refinance and **take cash out (averaging $105,655) and spend half of it** end ahead **47.9%** at year 30 with only **4.9% distress sales** — beating owners who refinance *without* cash-out (**42.3%** ahead, **13.6% distress sales**). Burning $53k of home equity cuts foreclosure risk by nearly two-thirds!

**Why this happens (two compounding bugs):**
1. **Unbound external budget while employed:** Income `I` is computed on line 137 and then **ignored whenever employed**. Both twins receive `Bud = Math.max(B.cost + B.refill, R.cost + R.refill)` from thin air (`a.ext += Bud`). When a buyer takes a cash-out refi, `hh.bal` and monthly payment `hh.pay` jump → `Bud` jumps to cover the higher payment automatically! Meanwhile, the renter twin receives that same extra `Bud` as `gap`, passes it through `D.gap` (`investShare`), and **44% of renters spend 100% of it** while the buyer saves 100% of the extra mortgage principal.
2. **Leveraged S&P 500 margin trade:** Lines 251–252 put `1 - bCashOutSpend` (**50%**) of cash-out proceeds straight into **100% S&P 500** (`~11.5%` nominal return vs `~5%` tax-deductible mortgage debt) — and create a huge liquid cushion that prevents later distress sales. Yet the cited Fed 2002 survey (`params.mjs:90`) found only **11%** of cash-out dollars went to stocks (35% home improvements, 26% debt repayment, 16% consumption, 10% real estate/business).
3. **Same mechanism distorts refills and 10%-down sensitivity:**
   - When a buyer has a roof repair or arrears and refills via `c.refill = 0.05 * I` (line 186), `Bud` rises; the buyer saves **100%** of `refill` while the Stage 4 renter spends **~72%** of the matching gap (contradicting `model.md` line 82, which was written for Stage 3 textbook `investShare = 1`).
   - Similarly, sweeping `downPct` from 20% → 10% jumps buyer-ahead by **+14 to +16 points** (`report.md` line 664) partly because higher mortgage + PMI inflates `Bud` for buyers while Stage 4 renters spend most of the enlarged gap.

**Recommended fix:** Give both twins an **explicit, identical monthly cashflow budget tied to income `I`** (e.g., `disposable = I * housingAndSavingsShare`, sized so month-0 owner cost fits comfortably) rather than dynamically inflating `Bud` whenever one side takes on debt or refills savings. That way:
- Cash-out debt service genuinely crowds out the buyer's own savings/consumption (and can trigger real distress if income stalls).
- Cash-out proceeds match Fed 2002 realistically (only ~11% to stocks, debt payoff first, rest consumption/non-liquid improvements).
- Refills and 10%-down payments no longer receive a hidden Stage 4 budget subsidy.

---

### 2.2 SEVERE — Sellers Permanently Convert to 100% S&P 500 Renters (Inverts the Core Thesis)
**Where:** `scripts/sandbox/rent-vs-buy/ledger.mjs` lines 217–240.

In Stage 4, **63.5% of bootstrap buyers** sell before year 30 (`50.0%` move/split + `13.5%` distress). On sale, they dump 100% of proceeds into the S&P 500 and **never buy again**. Look at the perverse Stage 4 result in `renders/sandbox/rent-vs-buy/stage4-seed20261213/report.md` lines 481–491:

| Mode | Buyer outcome (Stage 4) | Share of pairs | Buyer ahead y30 | Median gap y30 |
|---|---|---:|---:|---:|
| Bootstrap | Sold for move or split | 50% | **46%** | −$13k |
| Bootstrap | Distress sale | 13% | **43%** | −$45k |
| Bootstrap | **Never sold** | 37% | **39%** | −$49k |
| Buying today | **Distress sale** | 19% | **42%** | −$96k |
| Buying today | Sold for move or split | 48% | **40%** | −$111k |
| Buying today | **Never sold** | 33% | **30%** | −$288k |

**Why this breaks your story:** In `boot` and `today`, **getting forced out by distress or divorce makes the buyer *beat* the buyer who stayed 30 years**, because selling early accidentally exits real estate and converts the buyer into a leveraged-then-100%-S&P-500 renter! Additionally, `split` (divorce) does not actually split assets or reduce earners (`sim-plan.md` §7).

**Recommended fix:**
- On a **move**, an owner who can afford a down payment + 3% closing costs **re-buys** an equivalent home (taking the realistic ~9% round-trip transaction hit and resetting the mortgage rate to the current market — *that* is why moving hurts buyers!). Only households who cannot cover a new down payment become renters.
- Keep permanent/long-term conversion to renting for **distress/foreclosure** (e.g., 3–7 year credit lockout), so forced sales genuinely hurt rather than acting as an accidental stock-market windfall.

---

### 2.3 HIGH — 10.1 Job Losses (3.5 Years Unemployed) per Prime Homeowner
**Where:** `scripts/sandbox/rent-vs-buy/life.mjs` lines 31–35 and `report.md` line 474.

Applying total metro civilian unemployment `u` i.i.d. to 2 earners produces **10.1 job-loss spells and 42 months unemployed** over 30 years per pair. Yet our simulated buyers put 20% down and earn **$326k/yr in SF (2.33× median)** and **$132k/yr in Dallas (1.39× median)**.
- Prime-age college-educated unemployment runs roughly **half** the headline civilian rate, and layoffs are concentrated rather than hitting every prime homeowner 10 times.
- Finance/econ commenters will immediately attack "10 layoffs per household" if exposed, and it inflates the "5–23% of careful buyers forced out by money" claim.
- Also minor: `I0` (`ledger.mjs` line 114) includes `maintPct` in the 28% front-end ratio (lenders use PITI only) and scales the emergency fund to month-0 mortgage rate, making 2021 low-rate buyers start with tiny cash buffers vs 1981 high-rate buyers.

**Recommended fix:** Scale metro `u` by the documented BLS ratio of BA+/prime-age unemployment to total unemployment (or sweep `0.5×` to `1.0×` of headline `u`), and compare resulting job-loss counts against SIPP/PSID career layoff averages.

---

### 2.4 HIGH — The San Francisco / Price-to-Rent Contradiction
**Where:** `world.mjs` lines 83–101, `data/series.json`, `report.md` lines 43–79.

Your strongest proposed viewer rule is: *"Price ÷ annual rent sorts the outcome — SF is 24, Dallas 15, Detroit 16."* Yet in Stage 4, **SF beats Dallas and Detroit in every single mode:**
- Exact history y30: **SF 72%** vs **Dallas 29%** vs **Detroit 23%**.
- Reshuffled y30: **SF 51%** vs **Dallas 46%** vs **Detroit 33%**.
- Buying today y30: **SF 48%** (P/R 24.1) vs **Dallas 36%** (P/R 14.9) vs **Detroit 27%** (P/R 16.3).

**Three drivers behind this paradox:**
1. **Coastal appreciation vs rust-belt stagnation:** Over 1975–2026, SF real home prices compounded at **3.00%/yr** vs Dallas **1.07%/yr** and Detroit **0.63%/yr**.
2. **Prop 13 tax distortion:** ACS effective property tax gives SF **0.76%** (depressed by decades-old Prop 13 assessments) vs Dallas **1.55%** and Detroit **1.31%**. New CA buyers actually pay ~**1.15%** initially, capped at 2%/yr assessment growth.
3. **`buying today` bootstrap has no valuation conditioning:** Buying SF at P/R 24.1 immediately draws random blocks across all 51 years—including 1970s/1990s/2012 boom blocks and 3% mortgage blocks (65% of today's SF buyers refinance)—which is why SF `today` y30 sits at **48%** even though SF's historical `24+` P/R starts in reshuffled mode sit at **30%**.

**Recommended fix:**
- In California, model **initial purchase tax ~1.15%** with Prop 13's 2%/yr nominal assessment cap (a 3-line real-law rule that eliminates an obvious California comment-section nitpick).
- Test a **regime-aware / P/R-conditioned first block** check for `buying today` (or explicitly separate *"starting valuation"* from *"long-run metro growth"* on screen so the P/R rule is framed honestly: *"Within your city—or if you actually invest the difference—price-to-rent is the #1 divider"*).

---

### 2.5 MEDIUM-HIGH — Single-Equity-History Fragility (`realSpxCAGR = 8.0–8.2%`)
**Where:** `world.mjs` line 46, `data/build.mjs` lines 74–75.

- Finding 3 (*"down payment alone beats the house at year 30"*) relies on two aggressive renter assumptions simultaneously: **(a)** the renter puts 100% of down payment + closing costs into **100% S&P 500** on day 1 and never touches it, even when `investShare = 0`, and **(b)** US equities repeat **8.0–8.2% real CAGR** (~11.5–12% nominal).
- `bondTR` is already built in `series.json` and **completely unused**.

**Recommended fix:** Add two fast stress sweeps to `run.mjs`:
1. **60/40 stock/bond portfolio** (using `bondTR` you already built).
2. **Equity haircut (−2% real/yr)** to approximate long-run global equity returns (~6% real instead of 8.2% US 1975–2026).

This turns a vulnerable claim into an unassailable beat: *"If US stocks repeat 1975–2026, even zero monthly investing wins. Cut stock returns by 2% a year—or use a 60/40 mix—and here's where the line moves."*

---

### 2.6 Concrete Code & Doc Bugs to Clean Up
- **`outputs.mjs` line 55:** `if (s.equity[t] >= 0 && t >= p.termMonths)` emits `paidOff` for buyers who already sold or foreclosed (**5,826 of 8,692 `paidOff` events in SF are false!**). Gate on `state === 1` / `own && bal === 0`.
- **`report.mjs` lines 48 & 96:** Still print Stage 2/3 boilerplate (`Textbook: ...`, `Not yet populated: split by investShare band`) inside Stage 4 reports.
- **`model.md` lines 3, 26, 169:** Still says `stages 1–2 so far`, `cannot be refinanced yet`, and lists cash-out refinancing under `Not modelled`.
- **Stage 3 vs Stage 4 drift in summary notes:** P/R `7 in 10 vs 1 in 10` and SF 2006 y10 `"behind in nearly every case"` are Stage 3 numbers, not Stage 4 (`6 in 10 vs 3 in 10`; SF 2006 y10 is `30%`, though y5 is `0%` and y20 is `8%`). Enforce `sim-plan.md` §11: generate headline script callouts programmatically from the final run's `summary.json`.

---

## 3. Visual & Renderer Architecture Audit

Comparing `docs/sandbox/rent-vs-buy/look-reference.jpg` against `stage4-seed20261213/` exposed four structural mismatches that must be solved before building the renderer:

### 3.1 Panel 3 ("The 2006 Streets Go Dark") Does Not Visually Happen in Current Data
Measured directly from `ticks/sf.json` and `ticks/detroit.json`:

| Metric | San Francisco | Detroit |
|---|---:|---:|
| Peak simultaneous dark houses across bootstrap city | **30 / 3,334 (0.90%)** | **31 / 3,334 (0.93%)** |
| Peak simultaneous dark buyers inside 2006 district | **7 / 96 (7.3%)** | **11 / 96 (11.5%)** |
| Average dark duration before flickering back to blue | **6.4 months** | **8.6 months** |
| 2006 buyers who turn **blue** (renter) by year 10 | **42 / 96 (43.8%)** | **48 / 96 (50.0%)** |

Because houses only stay dark until re-employed (`ledger.mjs` lines 232, 257) and half of all buyers turn blue from moves/splits, the city never exhibits a darkening neighbourhood—and by year 15 the whole city turns overwhelmingly blue, erasing the buyer-vs-renter color contrast!

**Architectural fix:**
- Add a distinct state code (`4` = *original buyer who sold voluntarily / re-bought*) so original buyers don't visually vanish into the renter population.
- For the **distress/crash city shot**, keep houses lost to **foreclosure or cash-distress sale permanently dark** (honest meaning: *"this household lost the house"* → **23% of SF 2006 buyer lots and 35% of Detroit 2006 buyer lots go dark**, plus optional dim/amber-flicker for underwater negative-equity houses during 2008–2012!). Now Panel 3 reads unmistakably *and* honestly.

### 3.2 Panel 4 ("Year 30 Pile on a Ruler") Will Look Like One Squashed Overlapping Wall
Measured from `pile.json` at year 30:
- `maxBin` reaches **671–1,389 individual houses** in a single column (Panel 4 has ~60 houses total, ~6–7 high).
- Linear dollar bins squash ~70% of all households into bins `0–5` because of the extreme log-normal equity right tail (p95 hits $4.8M while median is ~$400k).
- In SF and Dallas, **amber and blue stacks sit almost directly on top of each other** (`sf boot y30` bins 2–5: `263/328`, `338/326`, `356/315`, `329/287`), rather than forming two visually separated peaks.

**Architectural fix:**
- Quantize the physical pile to **~100 representative cardboard houses** (1 house = 100 households, or 1% percentile buckets) so individual lit windows remain legible on a phone screen.
- Build **two pile views**:
  1. **Signed Gap Ruler (`buyer − renter`, $0 in the center):** Amber houses stack to the right where the buyer won; blue houses stack to the left where the renter won; dark houses mark distress losers. Instant 1-second visual readability!
  2. **Log-spaced Wealth Ruler (e.g., $0, $50k, $150k, $500k, $1.5M, $5M):** Preserves the real shape without crushing 70% of houses into 3 bins.

### 3.3 Missing Calendar Timeline & `srcDate` Export for Renderer
- `ticks/<metro>.json` indexes by **household age** (`t = 0..360`), not calendar year (`1975..2026`), and drops per-tick historical dates (`src[t]`) despite `sim-plan.md` §5 requiring them so the renderer can display *"this stretch is 2007–2011"*.
- Export a **calendar-aligned cohort grid** (`calendarTicks`) for the historical city shots (so 2008 hits all districts in calendar 2008!) and include `srcMonth[]` for sampled/cast pairs.

### 3.4 295 MB JSON Payload & Zero Renderer Bridge
- Current outputs total **295 MB of JSON** (`ticks/` = 236 MB, `households.json` = 59 MB), mostly bloated by ~400k+ JSON event rows per metro. Loading that into Electron/Three.js on a 16 GB MacBook Air will stall frame renders.
- **No bridge exists yet** to `ai-motion-studio`'s existing Three.js motion-graph engine (`src/mg/render3d.ts`).
- **Recommended pipeline:** Add a tiny `pack-scene.mjs` step that writes a **< 2 MB binary/JSON render bundle** per scene (e.g., 400–800 instanced houses via `THREE.InstancedMesh` with per-instance color/brightness attributes, 100-house pile, 4–5 hero cast pairs with full monthly series + `srcDate`) feeding directly into a new `library/looks3d/cardboard-city/` look.
- **Brand/channel check:** `docs/channel-look.md` specifies VisuPlain's ceramic drafting look, whereas `rent-vs-buy` uses raw brown cardboard in a dim warm studio (`look-reference.jpg`). Confirm explicitly that Rent vs Buy launches on the **separate Simulation Sandbox channel** (not VisuPlain), so the visual identity stays intentional.

---

## 4. YouTube Engagement Audit: Where We Are Shortest

Right now the project looks like a **really strong economics paper** rather than an **addictive 10–12 minute YouTube video**. For Home/Suggested breakout performance in personal finance, here are the 6 biggest gaps:

### Gap 1 — No Human Stakes / Emotional Anchor (Stage 5 Needs Redesign)
- Viewers don't feel anything when told *"pooled bootstrap buyer-ahead share is 43%"*. They stay to minute 11 when they care about **what happens to specific people** inside the simulation.
- **Warning on current `sim-plan.md` §10:** 12–20 named LLM households making decisions every month is **too many characters** (audiences track **3–4 max**) and risks bland, repetitive 8B-LLM boilerplate.
- **Better design:** Follow **3–4 recurring hero pairs** across the entire video (e.g., *Pair A: 2006 Detroit*, *Pair B: 2012 San Francisco*, *Pair C: 2026 Dallas*, *Pair D: the zero-investing renter*). Use the local LLM (or tightly prompted, balance-sheet-grounded generation) **only at 4–6 dramatic inflection moments per pair** (month 0 bet, layoff month 4, 2008 crash / panic trigger, refinance drop, year 30 reveal) so every on-screen thought card hits like a punchline.

### Gap 2 — Fragmented Findings Instead of One Escalating Narrative Arc
Your current 5 findings feel like a research bullet list—and right now they undercut each other (P/R rule vs SF winning; "coin flip" vs "down payment alone wins"; "forced sales hurt" vs Stage 4 forced sellers winning).

Once the ledger bugs in §2 are fixed, restructure the video as an **escalating 5-act mystery where every act destroys the previous assumption**:

1. **Act 1 — The Viral Lie (0:00–1:30):** Open on two cardboard houses (Ryan & Steve from the 2.4M video). Reproduce the exact smooth math, expose its hidden inconsistency, and shatter the single smooth line into 10,000 houses across 50 years of real US history.
2. **Act 2 — Shatter the Line: When Beats Whether (1:30–3:45):** Drop the camera into **2006 Street vs 2012 Street** (six years apart, same city, opposite worlds—variance split proves purchase year beats the choice itself).
3. **Act 3 — Real Life Hits the Street (3:45–6:15):** Turn on layoffs, moves, divorces, repairs, and refinancing. Watch 2008 darken the 2006 neighbourhood. Show the asymmetric risk: the buyer carries the leverage bomb; the renter keeps the liquid shield.
4. **Act 4 — The Commenter Trap (6:15–8:45):** *"Yeah, but renters NEVER invest the difference!"* Turn on real human behaviour (44% save nothing, 2% panic sell, 20% never refi). Show the 0% investing sweep + the 60/40 and −2% stock-return stress tests so skeptics nod instead of arguing.
5. **Act 5 — Buying Today & Your Own City Rule (8:45–11:30):** Lock the start to **today (6.67% rates)** across SF, Dallas, and Detroit. Stack the Year 30 pile on the ruler. Give viewers **one concrete 10-second test** they can run on Zillow tonight (Price ÷ Annual Rent + real holding horizon + cash buffer).

### Gap 3 — Missing "Viewer Mirror" (First-Time Buyers Put < 20% Down)
- The median US first-time buyer puts **~8–9% down**, not 20%. Leading exclusively with 20%-down prime borrowers both makes 2008 look artificially mild *and* alienates the exact 25–38 year-old audience clicking the video.
- **High-engagement fix:** Keep 20% down as the baseline (apples-to-apples with the viral template), **then dedicate a 45-second beat to 10% down** (once the `Bud` bug is fixed!): show the double-edged sword of higher leverage—bigger wins in booms, **much darker 2008 streets in crashes**.

### Gap 4 — Packaging (Title, Thumbnail & Comment-Proofing) Is Unstarted
- Per `docs/youtube-research/2026-12-13-sandbox-channel-topics.md`, *"I Simulated 10,000..."* underperforms in finance while **viewer-question / myth-busting titles** break out. Strong directions to test:
  - *"Renting vs Buying: We Ran 50 Years of Real Crashes"*
  - *"Why Every 'Rent vs Buy' Math Video Gets the Answer Wrong"*
  - *"Buying a House in 2026: The Real Odds Across 10,000 Futures"*
- **Thumbnail concept:** Single high-contrast tilt-shift miniature frame from the actual 3D look—glowing amber vs cool blue cardboard street with one dark crashed block, **max 2–3 words** (`"2006 vs 2012"` or `"THE REAL ODDS"`).
- **Comment-proofing:** Add one honest 20-second beat on what spreadsheets can't price (stability, renovating, retiring mortgage-free) + link the methodology/code in the description.

### Gap 5 — Visual Variety & Tactile Sound Design
- 10 minutes of overhead city views will drag. Design the script around **4 alternating camera scales**:
  1. **Macro hero pair** (2 houses side by side, window glow + cardboard dollar plates ticking).
  2. **Street-level tracking** (2006 Street vs 2012 Street, individual windows snapping dark during layoffs).
  3. **City diorama sweep** (three distinct tables: tall dense SF, sprawling new Dallas, flat detached Detroit).
  4. **Physical sorting pile** (houses physically lifting off the board and stacking onto the ruler).
- **Sound design:** Tactile miniature foley—soft cardboard taps when houses land on the ruler, warm relay/bulb clicks when lights switch off in a crash, subtle room ambience.

### Gap 6 — No Rendered Vertical Slice Yet (Highest Production Risk)
- Right now you have **zero proof** that Three.js (`src/mg/render3d.ts`) can reproduce the warm cardboard grain, recessed interior light falloff, and tilt-shift depth of field of `look-reference.jpg` at reasonable render speed on a 16 GB MacBook Air.
- **Do not write a full script or run 20 LLM cast members before rendering a 10-second vertical slice** (1 hero pair + 1 small 200-house district + 1 quantized pile).

---

## 5. Prioritized Action Plan (Before Scripting)

| Priority | Task | Why first | Effort |
|---:|---|---|---|
| **P0** | **Fix the 3 ledger bugs** (`Bud` fixed to income `I`, realistic cash-out uses, re-buy on move/split instead of permanent S&P conversion, plus `paidOff` bug in `outputs.mjs`) | Right now cash-out refis and forced sales *help* buyers, inverting core claims | ~0.5 day |
| **P0** | **Add 2 quick credibility fixes** (CA Prop 13 initial 1.15% + 2% cap; prime-scaled unemployment check; 60/40 + −2% equity stress sweeps) | Bulletproofs Finding 3, SF paradox, and layoff realism against finance viewers | ~0.5 day |
| **P0** | **Fix renderer data contract** (permanent-dark distress state, separate `soldVoluntarily` state, quantized ~100-house pile + signed gap ruler, calendar-aligned cohort ticks, `< 2 MB` packed render bundle) | Unlocks Panel 3 & Panel 4 of `look-reference.jpg` honestly and fast | ~0.5 day |
| **P1** | **Commit clean Stage 1–4 baseline** (after re-running with P0 fixes & updating stale lines in `model.md`/`report.mjs`) | Locks reproducible numbers and git hash before any script quotes them | 15 min |
| **P1** | **Render a 10-second 3D vertical slice** (`library/looks3d/cardboard-city/` via `src/mg/render3d.ts`) | Proves the cardboard/glow/DOF look and render speed before committing to full script | 1–2 days |
| **P2** | **Build lean Stage 5 Cast** (3–5 iconic hero pairs, inflection-point thoughts only, replayable `cast.json`) | Gives the video unforgettable human stakes without 20 forgettable bots | 0.5 day |
| **P2** | **Lock Title, Thumbnail & 5-Act Script** (every quoted number pulled from `summary.json`) | Converts solid economics into a high-CTR, high-retention YouTube story | 1–2 days |
