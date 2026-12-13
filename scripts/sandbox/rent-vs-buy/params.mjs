// Every parameter of the simulation, one per line, each with its source or marked ASSUMED (with the range the
// report sweeps). Metro-specific measured inputs (price/rent anchors, property-tax rates, metro character) come
// from data/series.json, built from the sources in data/SOURCES.md.
import crypto from 'node:crypto';

const S = (value, source) => ({ value, source });
const A = (value, range, note) => ({ value, assumed: true, range, note });

export const PARAMS = {
  // ---- run shape ----
  seed:            S(20261213, 'run choice'),
  horizonMonths:   S(360, 'sim-plan §2: monthly tick, 360 ticks'),
  pairsPerMetro:   S(3334, 'sim-plan §1: 10,000 pairs over three metros'),
  samplePairs:     S(2000, 'sim-plan §11: dollar series kept for 2,000 pairs a metro'),
  startAge:        S('spread', 'creator 2026-12-13: a spread of start ages, not one age (drawn from a sourced distribution when ages first matter, stage 3)'),
  metrosAll:       S(['sf', 'dallas', 'detroit'], 'creator 2026-12-13: San Francisco, Dallas, Detroit (houston, chicago also complete: --metro houston,chicago)'),

  // ---- world (sim-plan §5) ----
  blockYearsMin:   A(3, [3, 5], 'sim-plan §5 says blocks of 3–7 years; length is swept in the report'),
  blockYearsMax:   A(7, [5, 7], 'see blockYearsMin'),
  joinRule:        A('chain-changes', ['chain-changes'], 'price, rent, CPI and share indexes chain monthly changes across blocks; rates and unemployment take the block\'s own levels (rates cannot drift negative)'),

  // ---- purchase (sim-plan §6) ----
  downPct:         A(0.20, [0.10, 0.20], 'template video and textbook case; many first-time buyers put down less'),
  closingPct:      A(0.03, [0.02, 0.05], 'buyer closing costs as share of price; template quotes 2–5%'),
  sellPct:         A(0.06, [0.04, 0.08], 'agent commissions + seller costs at sale'),
  pmiPct:          A(0.006, [0.003, 0.01], 'annual PMI as share of the loan while loan-to-original-value > 80%'),
  pmiDropLtv:      S(0.80, 'Homeowners Protection Act 1998 (12 U.S.C. §4902): borrower may cancel at 80% of original value'),
  termMonths:      S(360, '30-year fixed (Freddie Mac PMMS is the 30-year fixed rate)'),

  // ---- running costs ----
  insurancePct:    A(0.005, [0.003, 0.01], 'homeowner insurance, share of home value a year; template: $150/month on $350k'),
  maintPct:        A(0.01, [0.005, 0.02], 'expected maintenance, share of home value a year; the common 1% rule (template uses it)'),
  renterInsPct:    A(0.01, [0, 0.02], "renter's insurance as a share of rent"),
  propTaxFromAcs:  S(true, 'ACS 2023 1-year: median real-estate taxes (B25103) / median value (B25077), per metro, held constant over time'),

  // ---- price and rent levels ----
  anchorYear:      A(2019, [2016, 2023], 'year whose Zillow ZHVI (single-family, mid tier) and ZORI (single-family) annual means anchor the index levels'),
  rentAdj:         A(1.0, [0.85, 1.15], 'ratio of the equivalent home\'s rent to ZORI single-family; ZORI and ZHVI are not the same homes'),

  // ---- portfolio and tax ----
  expenseRatio:    A(0.0005, [0, 0.002], 'index fund annual cost'),
  cgTaxRate:       A(0.15, [0, 0.20], 'long-term capital-gains rate on portfolio gains at liquidation (26 U.S.C. §1(h) brackets are 0/15/20%)'),
  homeExclusion:   S(500000, '26 U.S.C. §121, married filing jointly (law since May 1997; applied to all start years, a simplification)'),
  homeGainTaxRate: A(0.15, [0.15, 0.20], 'rate on home gain above the exclusion'),
  deductionOn:     S(true, 'mortgage-interest + property-tax deduction against the IRS standard deduction (MFJ) of each year, data/tax-history.json; SALT cap from Schedule A 2018/2025; acquisition-debt cap $1M from 1988, $750k from 2018 (26 U.S.C. §163(h)(3))'),
  marginalRate:    A(0.22, [0.12, 0.32], 'federal marginal rate on the deduction; one rate for all years and incomes (pre-1987 brackets were higher)'),

  // ---- lives (stage 3, sim-plan §7) ----
  cohortPairs:     S(8, 'pairs per exact-history start month from stage 3 (they share the history, not their luck)'),
  bufferMonths:    A(3, [0, 6], 'textbook emergency fund in months of gross income, kept in cash at the 3-month T-bill rate (FRED TB3MS) by both households and topped up as income grows; the buyer saves it on top of the down payment, so the pair starts with more savings. Planners advise 3–6 months of expenses'),
  budgetRule:      A('income', ['income', 'equalOutlay'], 'income (from the audit, 2026-12-13): each household gets the same housing-and-saving budget, a fixed share of its own income set by the larger month-1 housing cost; higher costs crowd out its own saving. equalOutlay: stage 2\'s rule, both get the larger of the two costs each month'),
  severeBurden:    S(0.5, 'HUD: households paying over 50% of income for housing are severely cost-burdened; while employed a household cuts other spending to pay housing up to this share before it draws on savings'),
  unempScale:      A('ba', ['ba', 'headline'], 'ba: the metro unemployment rate × the national ratio of the bachelor\'s-and-higher rate (25+, BLS via FRED LNS14027662, from 1992; earlier the 1992–2026 mean) to the headline rate, for buyers earning 1.2–2.3× the median; headline: the metro rate as is'),
  rebuyRule:       A('rebuy', ['rebuy', 'never'], 'audit 2026-12-13: an owner who sells to move or on a split buys an equivalent home again as soon as savings cover down payment and closing costs; after a forced sale only once the lockout ends'),
  lockoutForeclosureMonths: S(84, 'Fannie Mae Selling Guide B3-5.3-07: 7-year waiting period after a foreclosure'),
  lockoutDistressMonths:    A(48, [24, 84], 'after selling under missed payments: Fannie Mae\'s 4-year waiting period after a pre-foreclosure (short) sale used as the analogue'),
  prop13:          A('on', ['on', 'off'], 'California Constitution art. XIII A (Prop 13, 1978): tax on the purchase price, the assessed value rising at most 2% a year; applied to San Francisco purchases (all start years, a simplification for 1975–78 buyers)'),
  prop13Rate:      A(0.0115, [0.0105, 0.0125], 'California purchase-year rate: the 1% Prop 13 base plus typical voter-approved levies; San Francisco\'s secured rate is about 1.18% in recent years'),
  downPaymentIn:   A('shares', ['shares', 'savings'], 'where the renter twin keeps the money a down payment would have taken: shares (the template videos and the plan), or a savings account at the 3-month Treasury bill rate (the check for the claim that the down payment in shares decides year 30); the monthly surplus still follows investShare'),
  stockShare:      A(1, [0.6, 1], 'share of each portfolio in the S&P 500, the rest in 10-year Treasuries (FRED GS10, duration-7.5 total return); 0.6 = the 60/40 check'),
  equityHaircut:   A(0, [0, 0.02], 'real return taken off US shares each year; 0.02 = the check that brings 1975–2026 US returns near long-run global equity returns'),
  todayFirstBlock: A('any', ['any', 'matchPR'], 'buying today: the first drawn block starts anywhere in history (any) or where the metro price-to-rent was within 10% of today\'s (matchPR, a check)'),
  frontEndRatio:   A(0.28, [0.25, 0.36], 'income set so the first month\'s principal, interest, tax, insurance and PMI are this share of gross income (the 28% front-end guideline; maintenance excluded, as lenders do); report compares it with ACS median income'),
  realIncomeGrowth:A(0.01, [0, 0.02], 'real income growth a year on top of CPI (career path)'),
  earners:         A(2, [1, 2], 'earners per household; a job-loss spell hits one of them'),
  // monthly job-loss hazard per earner = u·f/(1−u): u = the future's unemployment rate, f = 1/(mean weeks unemployed/4.345)
  jobLossSource:   S('steady-state flow', 'u: BLS LAUS metro rate (national UNRATE before 1990); mean duration: BLS UEMPMEAN (average weeks of ongoing spells, national)'),
  uiReplacement:   A(0.40, [0.30, 0.50], 'unemployment benefit as a share of the lost earnings'),
  uiMonths:        S(6, '26 weeks: the standard maximum regular UI duration in most states'),
  consumptionCut:  A(0.20, [0.10, 0.40], 'share of normal non-housing spending a household cuts while unemployed'),
  creditMonths:    A(2, [0, 4], 'unsecured credit available, in months of income'),
  creditRate:      A(0.18, [0.12, 0.24], 'annual interest on that credit'),
  repayShare:      A(0.05, [0.02, 0.10], 'share of income put to paying off debt and arrears each month once re-employed'),
  missedForSale:   S(4, '12 C.F.R. §1024.41(f): no foreclosure filing before a borrower is over 120 days delinquent; owners sell or lose the home after 4 unpaid months'),
  moveRateSource:  A('diffState', ['diffState', 'diffCounty'], 'yearly rate of moving to another metro by age: CPS 2023 table 1 movers to a different state (low) or county (high)'),
  splitRate:       A('acs', [0.011, 0.025], 'yearly chance a couple splits (forces a sale). Base: the metro state\'s refined divorce rate, women divorced in the past 12 months / (married + those divorced), ACS 2023 1-year B12503 and B12001 (CA 1.36%, TX 1.52%, MI 1.35%). Low end: the same measure from men\'s answers; high end: couples aged 25–44 and unmarried couples split more often'),
  lumpyShare:      A(0.4, [0.2, 0.6], 'share of expected maintenance that arrives as big repairs (roof, HVAC); the rest is monthly'),
  lumpSize:        A(0.03, [0.02, 0.05], 'size of a big repair as a share of home value'),
  nonRenewRate:    A(0.05, [0.02, 0.10], 'yearly chance a renter must move (landlord does not renew, sale, big rent jump)'),
  moveCostMonths:  A(1, [0.5, 2], 'cost of a move in months of rent (movers, deposit overlap)'),
  refiDrop:        A(1.0, [0.75, 2.0], 'textbook refinance: when the market rate is this many points below the loan rate'),
  refiCostPct:     A(0.015, [0.01, 0.03], 'refinance closing costs as share of the balance, rolled into the loan'),
  refiMaxLtv:      A(0.95, [0.80, 0.97], 'refinancing needs the balance below this share of value, and a job'),

  // ---- behaviour drawn per pair (stage 4, sim-plan §8) ----
  behaviour:       S('drawn', 'stage 4 default; --behaviour textbook gives every household the stage 3 traits'),
  bInvestNone:     A(0.44, [0.34, 0.57], 'share who invest none of the monthly surplus. Anchor: SCF 2022, 44% of families did not spend less than their income in the past year (41% in 2019; 57% of the bottom half, 34% of the upper-middle) — Fed, Changes in U.S. Family Finances 2019–2022. Saving at all is measured; investing the rent-vs-own surplus is not'),
  bInvestMean:     A(0.5, [0.3, 0.8], 'mean share of the surplus invested by those who save (beta distribution); no study measures it. Mortgage principal stays fully saved: Bernstein & Koudijs, QJE 2024, find wealth from amortisation close to one for one'),
  bInvestConc:     A(4, [2, 10], 'concentration of that beta distribution (higher = less spread)'),
  bBufferLow:      A(0.45, [0.41, 0.50], 'share with less than 3 months of expenses in rainy-day savings: SHED 2025 (Fed, published 2026), 55% have 3 months (59% in 2021); they hold 0–3 months, uniform'),
  bBufferMin:      S(3, 'SHED threshold: 3 months of expenses (here months of income)'),
  bBufferMax:      A(6, [4, 9], 'largest fund of those with 3+ months (uniform 3–max); planners advise 3–6'),
  bPanicShare:     A(0.02, [0.016, 0.05], 'share who sell all shares in a crash: Fidelity 401(k), ~117,000 of 7.1 million accounts (1.6%) sold all equities Oct 2008–Mar 2009; Vanguard How America Saves 2009 ~2% (press coverage). High end allows for taxable accounts, which are less inert'),
  bPanicDrop:      A(0.2, [0.15, 0.3], 'market fall from its peak that sets a panicker off (the usual bear-market line)'),
  bStayOutMin:     A(6, [3, 12], 'fewest months a panicker stays out of the market'),
  bStayOutMax:     A(48, [24, 72], 'most months out (uniform between; median 27). Fidelity: about half of those who sold all in 2008–09 had not reinvested by June 2011, 27–32 months later'),
  bNeverRefi:      A(0.2, [0.12, 0.35], 'share of owners who never refinance: Keys, Pope & Pope, Failure to Refinance, JFE 2016 — ~20% of unconstrained US households for whom it was optimal in Dec 2010 had not (12–20% by credit quartile; 31–41% of all borrowers)'),
  bRefiDropMin:    A(1.0, [0.75, 1.0], 'smallest rate drop at which the others refinance: Agarwal–Driscoll–Laibson rule as applied by Kiefer, Kiefer & Mayock (FDIC CFR WP 2023-03), about 100 bp'),
  bRefiDropMax:    A(1.4, [1.4, 2.0], 'largest (uniform between): same source, over 140 bp where closing costs are high'),
  bCashOutShare:   A(0.4, [0.38, 0.51], 'share of rate-driven refinances that take cash out: Freddie Mac, 38% (Q1 2021) and 51% (Q2 2021) in the last rate-driven boom; 83–89% in rising-rate years, when this model does not refinance'),
  cashOutInvest:   S(0.11, 'Fed Bulletin Dec 2002 (Canner, Dynan & Passmore), uses of cash-out dollars: stocks 11% → invested'),
  cashOutDebt:     S(0.26, 'same source: debt repayment 26% → pays the household\'s credit debt; with none, it pays debts outside the model and leaves the ledger'),
  cashOutLtv:      A(0.8, [0.7, 0.8], 'cash-out refinancing borrows up to this share of the home value (the usual conforming cash-out limit)'),

  // ---- behaviour (stage 2 = textbook) ----
  investShare:     A(1.0, [0.5, 1.0], 'textbook: the cheaper household invests the whole monthly gap (stage 4 draws it)'),

  // ---- renderer mapping (sim-plan §11a) ----
  brightLogMin:    S(-2, 'brightness 0 at real net worth = 0.25 × pair start savings (log2 scale)'),
  brightLogMax:    S(4, 'brightness 255 at real net worth = 16 × pair start savings'),
};

// Stage 1: the template video's stated inputs (renders/youtube-research/coverage/rent-vs-buy/nkT_K8l1rEw.txt).
export const TEMPLATE = {
  price: 350000, down: 70000, closing: 10000, ratePct: 7, propTaxMonthly: 350, insuranceMonthly: 150, maintMonthly: 290,
  rent0: 2000, rentGrowth: 0.03, stockReturn: 0.10, appreciation: [0.03, 0.04],
  // Figures the video states (dollars). Ranges are the 3% / 4% appreciation ends.
  stated: {
    3:  { balance: 270835, homeValue: [382000, 394000], equity: [112000, 123000], lump: 106000, portfolio: 130000 },
    10: { balance: 240000, homeValue: [470000, 518000], equity: [230000, 278000], lump: 207000, portfolio: 290000, rent: 2700 },
    20: { balance: 160000, homeValue: [632000, 767000], equity: [472000, 606000], lump: 538000, portfolio: 750000, rent: 3600 },
  },
};

export function values(overrides = {}) {
  const v = Object.fromEntries(Object.entries(PARAMS).map(([k, p]) => [k, p.value]));
  return { ...v, ...overrides };
}
export const assumedList = () => Object.entries(PARAMS).filter(([, p]) => p.assumed).map(([k, p]) => ({ key: k, value: p.value, range: p.range, note: p.note }));
export function paramHash(v) { return crypto.createHash('sha256').update(JSON.stringify(v, Object.keys(v).sort())).digest('hex').slice(0, 12); }
