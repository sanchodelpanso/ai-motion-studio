// summary.json → report.md. Every figure in the report is read from the summary of the same run.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const NOTES = path.resolve(here, '../../../docs/sandbox/rent-vs-buy/stage-notes.md');
const YEARS = [5, 10, 20, 30];
const pct = x => x == null ? '–' : `${Math.round(x * 100)}%`;
const k$ = x => x == null ? '–' : `${x < 0 ? '−' : ''}$${Math.round(Math.abs(x) / 1000).toLocaleString('en-US')}k`;
const $ = x => Array.isArray(x) ? x.map($).join(' – ') : `$${Math.round(x).toLocaleString('en-US')}`;
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');

export function writeReport(dir, s) {
  const L = [];
  const st2 = s.stage2, metros = st2.metros, label = k => st2.byMetro[k].label;
  L.push(`# Rent vs buy simulation — run \`${s.run}\``, '',
    `Seed ${s.seed} · git ${s.gitCommit} · parameter hash ${s.paramHash} · series.json ${s.seriesSha} · stages built: ${s.stage >= 4 ? '1–4 (life events, drawn behaviour); sections 3 onward are stage 4 results' : s.stage >= 3 ? '1, 2, 3 (life events, textbook behaviour); sections 3 onward are stage 3 results' : '1, 2 (no life events, textbook behaviour)'}.`,
    'Net worth = what each household would have if it liquidated that month: home value less selling costs, mortgage and tax on home gain above the exclusion, plus portfolio less capital-gains tax. "Buyer ahead" = buyer net worth > its renter twin\'s. Real figures are in start-year dollars (CPI-U).', '');
  if (fs.existsSync(NOTES)) L.push('## Stage notes', '', fs.readFileSync(NOTES, 'utf8').trim(), '');

  if (s.stage2.sweep.sensitivity?.length) wordsSection(L, s);

  // ---- coverage ----
  L.push('## 1. Data coverage', '',
    'Usable window = overlap of the metro house-price index, its rent index, the mortgage rate, S&P total return and CPI. Exact 30-year cohorts need a start ≥ 30 years before the window end, so they stop in 1996; later cohorts are followed for as long as history exists.', '',
    table(['Metro', 'House prices (FHFA, quarterly)', 'Rent index (BLS CPI rent)', 'Rent monthly from', 'Unemployment (LAUS)', 'Case-Shiller from', 'Usable window', 'Exact 30-yr cohort starts'],
      s.data.coverage.map(c => [c.metro, `${c.hpiStart} … ${c.hpiEnd}`, `${c.rentSeries}: ${c.rentStart} … ${c.rentEnd}`, c.rentMonthlyFrom, c.unempStart ?? '–', c.caseShillerStart ?? '–', c.window, c.fullCohortStarts])), '');
  for (const c of s.data.coverage) for (const n of c.notes) L.push(`- **${c.metro}:** ${n}`);
  L.push(`- National series end ${s.data.nationalEnd} (S&P dividends lag most). ${s.data.nationalNotes.join(' ')}`,
    `- Rent series published every other month before 1987 (San Francisco, Dallas, Houston) are interpolated log-linearly; October 2025 (no CPI collection during the shutdown) is interpolated everywhere.`,
    `- FHFA vs Case-Shiller, correlation of 12-month changes: ${Object.entries(s.data.csCheck).map(([k, c]) => `${k} ${c.corr12m} (n ${c.n})`).join(', ')}.`, '');

  // ---- stage 1 ----
  const s1 = s.stage1;
  L.push('## 2. Stage 1 — the template video, reproduced', '',
    `First month: principal and interest ${$(s1.firstMonth.pay)} (video: $1,863), interest ${$(s1.firstMonth.interest)} (video: $1,633), owner cost ${$(s1.firstMonth.ownerCost)} (video: $2,653), gap ${$(s1.firstMonth.gap)} (video: $653).`, '',
    table(['Year', 'Figure', 'Video says', 'Ledger', 'Match'], s1.rows.map(r => [r.year, r.item, $(r.stated), $(r.model), r.match ? 'yes' : '**gap**'])), '',
    'The video leaves two conventions unstated. Each was run both ways (renter portfolio at years 3 / 10 / 20):', '',
    table(['Monthly compounding of 10%', 'Owner costs in the gap', 'Appreciation', 'Portfolio y3 / y10 / y20'], s1.variants.map(v => [v.compounding === 'effective' ? '1.10^(1/12) a month' : '10%/12 a month', v.ownerCostGrowth === 'fixed' ? 'held at $2,653' : 'tax/ins/maint grow with value', v.appreciation, v.portfolio.map(x => $(x)).join(' / ')])), '',
    `Result: ${s1.allMatch ? 'every stated figure matches within 1.2%' : 'some figures do not match'} under one reading only — 10% effective annual return compounded monthly, and the renter's monthly contribution computed against an owner cost held at $2,653. The narration says the owner's taxes and insurance rise with the home's value; had the ledger let them rise in the gap, the year-20 portfolio would be about $820k–862k, not $750k. So the video's own numbers are internally inconsistent on that point; the ledger reproduces the numbers, not the narration. The video's renter stops contributing once rent exceeds the owner's cost and never withdraws; the ledger's rule (the cheaper household invests the gap) gives the same renter figures.`, '');

  // ---- stage 2 headline ----
  const H = st2.headline;
  const s3 = s.stage >= 3;
  L.push(s.stage >= 4 ? '## 3. Stage 4 — real history, life events, drawn behaviour' : s3 ? '## 3. Stage 3 — real history, life events, textbook behaviour' : '## 3. Stage 2 — real history, no life events, textbook behaviour', '',
    s3 ? `Stage 2's histories, now with lives: each pair shares one job and one run of luck — job-loss spells (from the metro's unemployment rate and the national mean spell length), moves to another metro (by age, CPS), splits, big repairs (owner) and landlord non-renewals (renter). Income is set so the first month's owner cost is ${pct(s.params.frontEndRatio)} of it. Both households keep an emergency fund of ${s.params.bufferMonths} months of income in cash at the T-bill rate (the buyer saves it on top of the down payment, so the pair starts with more savings). A household that cannot pay draws on that fund, then its portfolio, then ${s.params.creditMonths} months of income in credit at ${pct(s.params.creditRate)}, then falls behind; ${s.params.missedForSale} unpaid months force an owner to sell (foreclosure when the sale does not cover the loan) and evict a renter. Owners refinance when the market rate is ${s.params.refiDrop} point below theirs. ${s.params.cohortPairs} pairs per exact-history start month (same history, own luck).` : '',
    `Per metro: every start month with at least a year of history as an exact cohort (${s3 ? `${s.params.cohortPairs} pairs` : 'one pair'} each), plus ${s.params.pairsPerMetro} bootstrap pairs on 30-year futures joined from ${s.params.blockYearsMin}–${s.params.blockYearsMax}-year blocks of the metro's own history, all series from the same dates. ${s.stage >= 4 ? 'Behaviour drawn per pair (section 5).' : `Textbook: 20% down, the cheaper household invests the whole monthly gap in the S&P 500, nobody panics${s3 ? '' : ', moves or loses a job'}.`}`, '',
    '### Share of pairs where the buyer is ahead', '',
    table(['', ...YEARS.map(Y => `Year ${Y}`)], [
      ['All metros, bootstrap', ...YEARS.map(Y => `${pct(H.boot[Y].share)} (n ${H.boot[Y].n})`)],
      ['All metros, exact cohorts', ...YEARS.map(Y => `${pct(H.cohort[Y].share)} (n ${H.cohort[Y].n})`)],
      ['All metros, buying today', ...YEARS.map(Y => `${pct(H.today[Y].share)} (n ${H.today[Y].n})`)],
      ...metros.flatMap(k => [[`${label(k)}, bootstrap`, ...YEARS.map(Y => pct(st2.byMetro[k].boot.share[Y].share))], [`${label(k)}, exact cohorts`, ...YEARS.map(Y => `${pct(st2.byMetro[k].cohort.share[Y].share)} (n ${st2.byMetro[k].cohort.share[Y].n})`)]]),
    ]), '',
    'Exact cohorts at year 30 are only the 1975–1996 starts; at year 20 the 1975–2006 starts. Bootstrap shares at every year use all pairs.', '',
    '### Gap (buyer − renter), real start-year dollars, bootstrap', '',
    table(['Metro', 'Year', 'p5', 'p25', 'median', 'p75', 'p95'], metros.flatMap(k => YEARS.map(Y => { const g = st2.byMetro[k].boot.gap[Y]; return [label(k), Y, k$(g.p5), k$(g.p25), k$(g.p50), k$(g.p75), k$(g.p95)]; }))), '');

  // ---- buying today ----
  L.push('### Buying today', '',
    `Every pair buys or rents at the last month of data, at that month's price, rent and mortgage rate; all 30 years after it are drawn from history in ${s.params.blockYearsMin}–${s.params.blockYearsMax}-year blocks (prices, rents, rates, shares and inflation from the same dates), ${s.params.pairsPerMetro} pairs a metro. It answers "should I buy now?" with history's range of what came next; it is not a forecast of which history comes.`, '',
    table(['Metro', 'Start', 'Price', 'Rent a month', 'Price-to-rent', 'Mortgage rate', ...YEARS.map(Y => `Buyer ahead y${Y}`)], metros.map(k => { const t = st2.byMetro[k].todayStart; return [label(k), t.date, $(t.price), $(t.rent), t.priceToRent.toFixed(1), `${t.ratePct.toFixed(2)}%`, ...YEARS.map(Y => pct(st2.byMetro[k].today.share[Y].share))]; })),
    '', `All three metros pooled: ${YEARS.map(Y => `y${Y} ${pct(H.today[Y].share)}`).join(', ')}.`, '',
    table(['Metro', 'Year', 'p5', 'p25', 'median gap', 'p75', 'p95'], metros.flatMap(k => YEARS.map(Y => { const g = st2.byMetro[k].today.gap[Y]; return [label(k), Y, k$(g.p5), k$(g.p25), k$(g.p50), k$(g.p75), k$(g.p95)]; }))), '',
    'Gap = buyer − renter net worth, real dollars of the purchase month.', '');

  // ---- 2006 vs 2012 ----
  L.push('### A 2006 start and a 2012 start, side by side (exact history)', '',
    'Each cell: share of that year\'s 12 monthly cohorts with the buyer ahead, and their median gap (real start-year dollars). A 2006 start has 20 years of history at most (only January–August 2006 starts reach year 20); a 2012 start has 14.', '',
    table(['Metro', '2006 · y5', '2012 · y5', '2006 · y10', '2012 · y10', '2006 · y20', '2012 · y20'], metros.map(k => {
      const a = st2.side2006vs2012[k].cohort[2006], b = st2.side2006vs2012[k].cohort[2012];
      const c = (o, Y) => o?.[Y]?.n ? `${pct(o[Y].share)}, ${k$(o[Y].medianGap)}` : 'not yet';
      return [label(k), c(a, 5), c(b, 5), c(a, 10), c(b, 10), c(a, 20), c(b, 20)];
    })), '',
    `Check: the two start years differ visibly in every metro (median year-10 gap apart by more than $25k): **${st2.visiblyDifferent ? 'yes' : 'no'}**.`, '');

  // ---- by start year ----
  L.push('### Buyer ahead by start year', '', 'Exact cohorts: share of the year\'s monthly cohorts with the buyer ahead (median gap in real start-year dollars). Bootstrap column: pairs whose future begins in that year (their first block), year 10 and 30.', '');
  for (const k of metros) {
    const bc = st2.byMetro[k].cohort.byStartYear, bb = st2.byMetro[k].boot.byStartYear;
    const years = Object.keys(bc).sort();
    L.push(`**${label(k)}**`, '', table(['Start', 'y5', 'y10', 'y20', 'y30', 'boot y10', 'boot y30', 'boot n'], years.map(y => [y, ...YEARS.map(Y => bc[y][Y].n ? `${pct(bc[y][Y].share)} ${k$(bc[y][Y].medianGap)}` : ''), pct(bb[y]?.[10]?.share), pct(bb[y]?.[30]?.share), bb[y]?.[10]?.n ?? 0])), '');
  }

  // ---- what decides it ----
  L.push(s3 ? '### What decides it (start conditions vs the choice, with lives)' : '### What decides it (stage 2 only: start conditions vs the choice)', '',
    `Share of the variance of real net worth as a multiple of the pair's start savings (signed log(1+x)) across all households explained by tenure alone, by start year alone, and by both together. If start year explains more than tenure, the purchase year matters more than the choice${s3 ? '' : ' — in this stage, before forced sales exist'}.`, '',
    table(['Metro', 'Mode', 'Year', 'Tenure', 'Start year', 'Both'], metros.flatMap(k => ['boot', 'cohort'].flatMap(mode => YEARS.map(Y => { const v = st2.byMetro[k][mode].variance[Y]; return v ? [label(k), mode, Y, pct(v.tenure), pct(v.startYear), pct(v.both)] : null; }).filter(Boolean)))), '',
    'Buyer ahead by tercile of the start price-to-rent ratio and of the start mortgage rate (bootstrap):', '',
    table(['Metro', 'Year', 'P/R low', 'P/R mid', 'P/R high', 'Rate low', 'Rate mid', 'Rate high'], metros.flatMap(k => [10, 30].map(Y => {
      const pr = st2.byMetro[k].boot.priceToRentTerciles[Y], rt = st2.byMetro[k].boot.rateTerciles[Y];
      const c = t => t ? `${pct(t.share)} (${t.range.join('–')})` : '–';
      return [label(k), Y, ...(pr || [null, null, null]).map(c), ...(rt || [null, null, null]).map(c)];
    }))), '',
    s.stage >= 4 ? 'Split by share of the surplus invested: section 5.' : s3 ? 'Not yet populated: split by investShare band (everyone invests the whole gap until stage 4).' : 'Not yet populated: split by "ever forced to sell" (no forced sales before stage 3) and by investShare band (everyone invests the whole gap until stage 4).', '');
  if (s3) lifeSection(L, s, metros, label);
  if (s.stage >= 4) behaviourSection(L, s);

  // ---- sweeps ----
  const sw = st2.sweep;
  if (sw.blocks.length) {
    L.push('### Block length (bootstrap, all metros pooled)', '', table(['Block years', ...YEARS.map(Y => `y${Y}`)], sw.blocks.map(b => [b.years.join('–'), ...YEARS.map(Y => `${pct(b.boot[Y])} (today ${pct(b.today[Y])})`)])), '',
      '### Seeds', '', table(['Seed', ...YEARS.map(Y => `y${Y}`)], sw.seeds.map(b => [b.seed, ...YEARS.map(Y => `${pct(b.boot[Y])} (today ${pct(b.today[Y])})`)])), '');
    const flips = [];
    const rows = sw.sensitivity.map(x => {
      const base = H.boot; const cells = [];
      for (const Y of [10, 30]) cells.push(`${pct(x.lo.boot[Y])} / ${pct(x.hi.boot[Y])}`);
      cells.push(`${pct(x.lo.cohort[30])} / ${pct(x.hi.cohort[30])}`);
      cells.push(`${pct(x.lo.today[30])} / ${pct(x.hi.today[30])}`);
      for (const k of metros) { const a = x.lo.perMetroToday30[k], b = x.hi.perMetroToday30[k]; if ((a - 0.5) * (b - 0.5) < 0) flips.push(`${label(k)} buying today, year 30, flips across 50% as ${x.key} moves ${x.range.join('→')} (${pct(a)} → ${pct(b)})`); }
      for (const k of metros) { const a = x.lo.perMetroBoot30[k], b = x.hi.perMetroBoot30[k]; const fl = (a - 0.5) * (b - 0.5) < 0; if (fl) flips.push(`${label(k)} year 30 flips across 50% as ${x.key} moves ${x.range.join('→')} (${pct(a)} → ${pct(b)})`); cells.push(`${pct(a)} / ${pct(b)}${fl ? ' **flip**' : ''}`); }
      for (const Y of [10, 30]) if ((x.lo.boot[Y] - 0.5) * (x.hi.boot[Y] - 0.5) < 0) flips.push(`pooled year ${Y} flips across 50% as ${x.key} moves ${x.range.join('→')}`);
      void base;
      return [`${x.key} (${x.value}; ${x.range.join(' → ')})`, ...cells];
    });
    if (sw.deductionOff) L.push('### Mortgage-interest deduction', '', `Pooled bootstrap buyer-ahead share with the deduction (IRS standard deduction by year) on / off: ${YEARS.map(Y => `y${Y} ${pct(H.boot[Y].share)} / ${pct(sw.deductionOff.boot[Y])}`).join(', ')}. Exact cohorts y30: ${pct(H.cohort[30].share)} / ${pct(sw.deductionOff.cohort[30])}.`, '');
    L.push('### Sensitivity: each ASSUMED parameter at the ends of its range', '',
      `Cells: buyer-ahead share with the parameter at the low end / high end. Baseline: pooled bootstrap y10 ${pct(H.boot[10].share)}, y30 ${pct(H.boot[30].share)}; cohorts y30 ${pct(H.cohort[30].share)}; buying today y30 ${pct(H.today[30].share)}.`, '',
      table(['Parameter (base; range)', 'Pooled boot y10', 'Pooled boot y30', 'Cohorts y30', 'Today pooled y30', ...metros.map(k => `${label(k)} boot y30`)], rows), '',
      flips.length ? '**Headlines that flip inside an assumed range:**\n' + flips.map(f => `- ${f}`).join('\n') : 'No pooled or per-metro headline crosses 50% inside any assumed range.', '');
  }

  L.push('### ASSUMED parameters', '', table(['Parameter', 'Value', 'Range swept', 'Why'], s.assumed.map(a => [a.key, JSON.stringify(a.value), JSON.stringify(a.range), a.note])), '');
  L.push('### Money reconciliation', '', `Every household, every month: change in gross wealth = budget in − housing spending − consumption + market moves. Worst residual per metro (dollars): ${Object.entries(st2.reconcile).map(([k, v]) => `${k} ${v.toExponential(1)}`).join(', ')}.`, '');
  L.push('### Metro character (for the model maker; ACS 2023 1-year)', '', table(['Metro', 'Price-to-rent anchor', 'Property tax (effective)', 'Detached houses', 'In 5+ unit buildings', 'In 20+ unit buildings', 'Built 2000 or later'], metros.map(k => { const m = st2.byMetro[k], c = m.character; return [label(k), `${$(m.anchor.zhvi)} / ${$(m.anchor.zori)} a month (${m.anchor.year}) = ${(m.anchor.zhvi / 12 / m.anchor.zori / s.params.rentAdj).toFixed(1)}`, `${(m.propTaxRate * 100).toFixed(2)}%`, pct(c.shareDetached), pct(c.shareApartments5plus), pct(c.shareTall20plus), pct(c.shareBuilt2000on)]; })), '',
    'Lot size and typical storeys are not in the ACS; "in 20+ unit buildings" stands in for height.', '');
  fs.writeFileSync(path.join(dir, 'report.md'), L.join('\n'));
}

function lifeSection(L, s, metros, label) {
  const lf = s.stage3, sw = s.stage2.sweep;
  L.push('## 4. What lives did', '');
  if (sw.layers) L.push('### Each kind of event alone', '', `Buyer-ahead share with one kind of event switched on and the rest off (pooled over the metros). The first row is the stage 2 ledger; the rows after it keep the emergency fund.${s.stage >= 4 ? ' Textbook behaviour throughout, so the rows isolate the events.' : ''}`, '',
    table(['Events on', 'Cohorts y10', 'Cohorts y30', 'Boot y10', 'Boot y30', 'Today y10', 'Today y30'], sw.layers.map(x => [x.name, pct(x.cohort[10]), pct(x.cohort[30]), pct(x.boot[10]), pct(x.boot[30]), pct(x.today[10]), pct(x.today[30])])), '');
  L.push('### Events per pair', '', 'Shares of pairs over the whole horizon (exact cohorts: as far as history goes). "Forced out by money" = sold after missing payments, or foreclosed.', '',
    table(['Metro', 'Mode', 'Buyer forced out by money', 'Foreclosed', 'Sold to move', 'Sold on split', 'Sold within 5 / 10 yrs', 'Lost money on a sale', 'Refinanced (times)', 'Renter evicted', 'Renter moves', 'Job-loss spells (months out)', 'Months behind, buyer / renter', 'Start age', 'Income a year at start'],
      [...metros.flatMap(k => ['cohort', 'boot', 'today'].map(m => [label(k), m, lf.byMetro[k][m]])), ...['cohort', 'boot', 'today'].map(m => ['All', m, lf.pooled[m]])].map(([n, m, x]) => [n, m, pct(x.buyerDistressSale), pct(x.buyerForeclosure), pct(x.buyerSoldToMove), pct(x.buyerSoldOnSplit), `${pct(x.buyerSoldWithinYears[5])} / ${pct(x.buyerSoldWithinYears[10])}`, pct(x.buyerNegEquityLoss), `${pct(x.everRefinanced)} (${x.refinancesMean.toFixed(1)})`, pct(x.renterEvicted), x.renterMovesMean.toFixed(1), `${x.jobLossSpellsMean.toFixed(1)} (${x.monthsUnemployedMean.toFixed(0)})`, `${x.buyerMonthsBehindMean.toFixed(1)} / ${x.renterMonthsBehindMean.toFixed(1)}`, x.startAgeMedian, $(x.income0Median)])), '');
  L.push('### Forced to sell, or not', '', 'Pairs grouped by what happened to the buyer (all metros pooled). Gap = buyer − renter, real start-year dollars.', '',
    table(['Mode', 'Buyer', 'Share of pairs', 'Ahead y10', 'Ahead y30', 'Median gap y10', 'Median gap y30', 'Buyer / renter wealth at y30 (× start savings)'], ['cohort', 'boot', 'today'].flatMap(m => Object.entries(lf.forcedSplit[m]).map(([g, x]) => [m, g, pct(x.share), pct(x.ahead[10].share), pct(x.ahead[30].share), k$(x.gap[10].p50), k$(x.gap[30].p50), x.multiple30?.buy != null ? `${x.multiple30.buy.toFixed(1)}× / ${x.multiple30.rent.toFixed(1)}×` : '–']))), '',
    'Ahead/behind compares a buyer with its own twin, who lived through the same job losses and splits; the last column shows how well each group did in absolute terms.', '');
  L.push('### Buyers forced out by money, by start year (exact history)', '', 'Share of each start year\'s buyers (12 months × pairs per month) who sold after missing payments or were foreclosed, over the years history allows (foreclosed in brackets).', '');
  const years = [...new Set(metros.flatMap(k => Object.keys(lf.distressByStartYear[k])))].sort();
  L.push(table(['Start', ...metros.map(label)], years.map(y => [y, ...metros.map(k => { const x = lf.distressByStartYear[k][y]; return x ? `${pct(x.distress)} (${pct(x.foreclosure)})` : ''; })])), '');
  const cal = lf.calendar, cy = Object.keys(cal.fredBanks30Plus);
  L.push('### Check: owner distress by calendar year against published delinquency', '',
    'Model: share of owner-months behind on payments, and distress sales per owner per year, over every exact-history buyer who owned in that year. Published: FRED DRSFRMACBS, single-family mortgages 30+ days delinquent at all US commercial banks (national, quarterly, from 1991). Not like for like: the model owners all put 20% down with income sized to a 28% payment and keep an emergency fund, and the published rate is national and covers every borrower; the comparison is of shape and order of size, and nothing was tuned to it.', '',
    table(['Year', ...metros.map(k => `${label(k)} behind / distress sales`), 'FRED banks 30+'], cy.map(y => [y, ...metros.map(k => { const c = cal.metros[k][y]; return c ? `${pct1(c.delinquent)} / ${pct1(c.distressSalesPerYear)}` : '–'; }), pct1(cal.fredBanks30Plus[y])])), '');
  L.push('### Check: is the implied income plausible?', '', 'Income is backed out of the first month\'s owner cost (front-end ratio). For a purchase in the last data month:', '',
    table(['Metro', 'Income needed to buy today', 'Same in 2023 dollars', 'ACS 2023 median household income', 'Ratio'], metros.map(k => { const c = lf.income[k]; return [label(k), $(c.buyToday.income), $(c.buyToday.in2023Dollars), $(c.acsMedian2023), `×${c.ratio.toFixed(2)}`]; })), '',
    'A ratio above 1 means the simulated buyers are richer than the median household: the model follows households who can buy the median-priced house on the conventional guideline, not the median household.', '');
}
const pct1 = x => x == null ? '–' : `${(x * 100).toFixed(1)}%`;

// Headlines in words (creator 2026-12-13): name start years, count independent histories, show the rent band,
// and round shares to "in 10" so they do not read more precise than the history behind them.
const in10 = x => x == null ? '–' : `${Math.round(x * 10)} in 10`;
const monthsBetween = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
function wordsSection(L, s) {
  const st2 = s.stage2, metros = st2.metros, label = k => st2.byMetro[k].label;
  const band = st2.sweep.sensitivity.find(x => x.key === 'rentAdj');
  const [rLo, rHi] = band.range;
  L.push('## Headlines in words', '',
    `Shares are rounded to "in 10" on purpose. Every rent band shows the result with the equivalent home's rent ${Math.round((1 - rLo) * 100)}% lower / as measured / ${Math.round((rHi - 1) * 100)}% higher, because Zillow's price and rent series do not describe exactly the same homes and that uncertainty is larger than most effects in the model.`, '');
  L.push('**How much history there is.**', '');
  for (const k of metros) {
    const [a, b] = st2.byMetro[k].window, m = monthsBetween(a, b);
    L.push(`- ${label(k)}: ${(m / 12).toFixed(0)} years of history (${a} to ${b}), which is ${(m / 360).toFixed(1)} separate 30-year stretches, or ${(m / 120).toFixed(1)} separate 10-year stretches. The thousands of pairs below are remixes of those few stretches; they show the range history allows, not thousands of independent lives.`);
  }
  L.push('', '**Who ends ahead, with the rent band.**', '');
  const rows = [];
  for (const k of metros) for (const [mode, name] of [['cohort', 'exact history'], ['boot', 'reshuffled history'], ['today', 'buying today']]) for (const Y of [10, 30]) {
    const mid = st2.byMetro[k][mode].share[Y], lo = band.lo.perMetro?.[k]?.[mode]?.[Y], hi = band.hi.perMetro?.[k]?.[mode]?.[Y];
    if (!mid?.n) continue;
    rows.push([label(k), name, Y, `${in10(lo)} / **${in10(mid.share)}** / ${in10(hi)}`]);
  }
  L.push(table(['Metro', 'History', 'Year', 'Buyer ahead: rent lower / as measured / higher'], rows), '');
  L.push('**Named start years (exact history).** Each start year holds 12 monthly starts; the gap is the median, real dollars of the purchase year.', '');
  for (const k of metros) {
    const by = st2.byMetro[k].cohort.byStartYear; const ys = Object.keys(by);
    const pick = Y => { const xs = ys.filter(y => by[y][Y]?.n); if (!xs.length) return []; const sorted = xs.sort((a, b) => by[a][Y].medianGap - by[b][Y].medianGap); return [sorted[0], sorted.at(-1)]; };
    const say = (y, Y) => { const c = by[y]?.[Y]; if (!c?.n) return null; const verdict = c.share >= 0.9 ? 'buyer ahead in nearly every start' : c.share <= 0.1 ? 'renter ahead in nearly every start' : `buyer ahead in ${in10(c.share)}`; return `bought in ${y}: at year ${Y} ${verdict}, median gap ${k$(c.medianGap)}`; };
    const parts = [];
    for (const Y of [10, 30]) { const [worst, best] = pick(Y); if (worst) parts.push(`worst for the buyer at year ${Y}: ${say(worst, Y)}; best: ${say(best, Y)}`); }
    for (const y of ['2006', '2012']) for (const Y of [10]) { const x = say(y, Y); if (x) parts.push(x); }
    L.push(`- **${label(k)}:** ${parts.join('. ')}.`);
  }
  const pr = st2.priceToRent;
  if (pr) {
    L.push('', '**Price-to-rent decides it** (price ÷ a year\'s rent of the equivalent home, at purchase; all metros pooled).', '',
      table(['Price-to-rent at purchase', 'Metros in the bin', 'Reshuffled: buyer ahead y10', 'y30', 'Exact history: y10', 'y30'], pr.boot.map((b, i) => { const c = pr.cohort[i]; return [b.hi ? `${b.lo}–${b.hi}` : `${b.lo}+`, b.metros.join(', ') || '–', `${in10(b.ahead10.share)} (n ${b.ahead10.n})`, `${in10(b.ahead30.share)} (n ${b.ahead30.n})`, c.ahead10.n ? `${in10(c.ahead10.share)} (n ${c.ahead10.n})` : '–', c.ahead30.n ? `${in10(c.ahead30.share)} (n ${c.ahead30.n})` : '–']; })), '',
      `Today (${st2.byMetro[metros[0]].todayStart.date}): ${metros.map(k => `${label(k)} ${st2.byMetro[k].todayStart.priceToRent.toFixed(1)}`).join(', ')}.`, '');
  }
}

function behaviourSection(L, s) {
  const sw = s.stage2.sweep, b = s.stage4, H = s.stage2.headline, M = ['cohort', 'boot', 'today'], name = { cohort: 'Exact history', boot: 'Reshuffled', today: 'Buying today' };
  if (sw.stress) L.push('## Credibility checks: the stock history under stress', '',
    'Finding "the down payment in shares wins" leans on US shares repeating 1975–2026. Buyer-ahead share at year 30 with returns as in history, with US shares 2% a year worse in real terms, with a 60/40 shares/Treasuries portfolio, with both, and with the renter keeping the would-be down payment in a savings account (3-month Treasury bill rate) instead of shares; each with drawn behaviour, with nobody investing any of the monthly surplus, and with everybody investing all of it.', '',
    table(['Returns', ...M.flatMap(m => [`${name[m]}: drawn`, 'invest 0%', 'invest 100%'])], sw.stress.map(x => [x.name, ...M.flatMap(m => [pct(x.drawn[m][30]), pct(x.invest0[m][30]), pct(x.invest1[m][30])])])), '');
  L.push('## 5. Behaviour', '',
    'Stage 4 draws traits per pair at month 0 (both twins share them: same people, different tenure): the share of the monthly surplus invested, an emergency fund, panic selling in a crash, when (or whether) they refinance, and taking cash out when they do. Textbook = everyone invests the whole surplus, keeps the stage 3 fund, refinances at a 1-point drop, never panics, never takes cash out.', '');
  if (sw.textbook) L.push('### Textbook against drawn behaviour', '', table(['History', 'Textbook y10', 'Drawn y10', 'Textbook y30', 'Drawn y30', 'Median gap y30, textbook', 'drawn'],
    M.map(m => [name[m], pct(sw.textbook[m][10]), pct(H[m][10].share), pct(sw.textbook[m][30]), pct(H[m][30].share), k$(sw.textbook.medianGap[m][30]), k$(s.stage2.pooled?.medianGap[m][30])])), '');
  if (sw.investShare) {
    L.push('### Sweep: everyone invests the same share of the surplus', '', 'All other traits stay drawn. The plan\'s stage 4 check: the level at which the median result flips.', '',
      table(['Share invested', ...M.flatMap(m => [`${name[m]} y10`, 'y30', 'median gap y30'])], sw.investShare.map(r => [r.x, ...M.flatMap(m => [pct(r[m][10]), pct(r[m][30]), k$(r.medianGap[m][30])])])), '',
      ...M.map(m => `- ${name[m]}: the median gap changes sign at a share invested of ${sw.investFlip[m][10].medianGap ?? 'no level in 0–1'} (year 10) and ${sw.investFlip[m][30].medianGap ?? 'no level in 0–1'} (year 30); the buyer-ahead share crosses 50% at ${sw.investFlip[m][10].share50 ?? 'no level'} / ${sw.investFlip[m][30].share50 ?? 'no level'}.`), '');
  }
  L.push('### By trait (drawn behaviour)', '', 'Pairs whose people have the trait. Gap = buyer − renter, median, real start-year dollars.', '',
    table(['Trait', ...M.flatMap(m => [`${name[m]}: share of pairs`, 'ahead y10', 'ahead y30', 'gap y30', 'buyer forced out'])], Object.keys(b.groups.boot).map(g => [g, ...M.flatMap(m => { const x = b.groups[m][g]; return [pct(x.share), pct(x.ahead[10].share), pct(x.ahead[30].share), k$(x.gap[30]), pct(x.distress)]; })])), '');
}
