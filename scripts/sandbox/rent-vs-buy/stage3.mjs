// Stage 3 summaries: what lives did to the pairs (sim-plan §9, stage 3). Pure functions over runMetro results.
import { shareAhead, gapPct } from './stage2.mjs';
import { loadSeries } from './world.mjs';

const median = xs => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), i = (s.length - 1) / 2; return (s[Math.floor(i)] + s[Math.ceil(i)]) / 2; };
const share = (xs, f) => xs.length ? xs.filter(f).length / xs.length : null;
export const distress = q => q.flags.buy.saleReason === 'cash' || q.flags.buy.foreclosure;

/** Event layers switched on one at a time (all others off), then all, then all without refinancing. */
export const LAYERS = (() => {
  const off = { earners: 1e-9, moveRateSource: 'none', splitRate: 0, nonRenewRate: 0, lumpyShare: 0, refiDrop: 99 };
  return [
    ['no events, no buffer (stage 2 ledger)', { ...off, bufferMonths: 0 }],
    ['emergency fund only', off],
    ['refinancing only (with the fund)', { ...off, refiDrop: undefined }],
    ['job losses only (with the fund)', { ...off, earners: undefined }],
    ['moves and splits only (with the fund)', { ...off, moveRateSource: undefined, splitRate: undefined }],
    ['big repairs only (with the fund)', { ...off, lumpyShare: undefined }],
    ['renter non-renewals only (with the fund)', { ...off, nonRenewRate: undefined }],
    ['everything (stage 3)', {}],
    ['everything but the fund', { bufferMonths: 0 }],
    ['everything but refinancing', { refiDrop: 99 }],
  ].map(([name, ov]) => [name, Object.fromEntries(Object.entries(ov).filter(([, v]) => v !== undefined))]);
})();

export function lifeByMode(ps) {
  return {
    n: ps.length,
    buyerDistressSale: share(ps, distress), buyerForeclosure: share(ps, q => q.flags.buy.foreclosure),
    buyerSoldToMove: share(ps, q => q.flags.buy.saleReason === 'move'), buyerSoldOnSplit: share(ps, q => q.flags.buy.saleReason === 'split'),
    buyerSoldAny: share(ps, q => q.flags.buy.forcedSale), buyerSoldWithinYears: Object.fromEntries([5, 10].map(Y => [Y, share(ps, q => q.flags.buy.forcedSale && q.flags.buy.saleMonth <= Y * 12)])),
    buyerNegEquityLoss: share(ps, q => q.flags.buy.negEquityLoss > 0),
    renterEvicted: share(ps, q => q.flags.rent.evictions > 0), renterMovesMean: ps.reduce((a, q) => a + q.flags.rent.moves, 0) / ps.length,
    refinancesMean: ps.reduce((a, q) => a + q.flags.buy.refinances, 0) / ps.length, everRefinanced: share(ps, q => q.flags.buy.refinances > 0),
    jobLossSpellsMean: ps.reduce((a, q) => a + q.spells, 0) / ps.length, monthsUnemployedMean: ps.reduce((a, q) => a + q.flags.buy.monthsUnemployed, 0) / ps.length,
    buyerMonthsBehindMean: ps.reduce((a, q) => a + q.flags.buy.monthsDelinquent, 0) / ps.length, renterMonthsBehindMean: ps.reduce((a, q) => a + q.flags.rent.monthsDelinquent, 0) / ps.length,
    startAgeMedian: median(ps.map(q => q.age0)), income0Median: median(ps.map(q => q.income0 * 12)),
  };
}

export function distressByStartYear(ps) {
  const by = {};
  for (const q of ps) (by[q.startYear] ||= []).push(q);
  return Object.fromEntries(Object.entries(by).map(([y, list]) => [y, { n: list.length, distress: share(list, distress), foreclosure: share(list, q => q.flags.buy.foreclosure), negEquityLoss: share(list, q => q.flags.buy.negEquityLoss > 0), soldAny: share(list, q => q.flags.buy.forcedSale) }]));
}

/** Pairs whose buyer was forced out by money, against the rest: who ends ahead. */
export function forcedSplit(ps) {
  const out = {};
  // 'moved, never split' is the clean look at what selling and buying again costs: the household stays whole.
  const groups = [['distress sale', distress], ['sold for a move or split', q => q.flags.buy.forcedSale && !distress(q)], ['never sold', q => !q.flags.buy.forcedSale],
    ['moved and sold, never split', q => q.flags.buy.forcedSale && !distress(q) && !q.flags.buy.split], ['split', q => q.flags.buy.split && !distress(q)]];
  for (const [name, f] of groups) {
    const xs = ps.filter(f);
    const mult = (Y, ten) => median(xs.filter(q => q.at[Y]).map(q => q.at[Y][ten] / q.S0));
    out[name] = { n: xs.length, share: xs.length / ps.length, purchasesMean: xs.length ? xs.reduce((s, q) => s + 1 + q.flags.buy.rebuys, 0) / xs.length : 0, multiple30: { buy: mult(30, 'buy'), rent: mult(30, 'rent') }, ahead: Object.fromEntries([10, 30].map(Y => [Y, shareAhead(xs, Y)])), gap: Object.fromEntries([10, 30].map(Y => [Y, gapPct(xs, Y, [0.25, 0.5, 0.75])])) };
  }
  return out;
}

/** Calendar-year owner distress over the exact cohorts, next to the published national delinquency rate. */
export function calendar(results, years) {
  const S = loadSeries(), N = S.national;
  const fred = Object.fromEntries(years.map(y => { const v = S.months.map((d, i) => [d, N.mortgageDelinquencyBanks[i]]).filter(([d, x]) => d.startsWith(`${y}-`) && x != null).map(x => x[1]); return [y, v.length ? v.reduce((a, b) => a + b, 0) / v.length / 100 : null]; }));
  const metros = {};
  for (const r of results) {
    const c = r.cal; metros[r.key] = {};
    for (const y of years) {
      let o = 0, d = 0, fz = 0, fc = 0, uw = 0;
      r.h.dates.forEach((dt, i) => { if (dt.startsWith(`${y}-`)) { o += c.owners[i]; d += c.delinquent[i]; fz += c.forced[i]; fc += c.foreclosed[i]; uw += c.underwater[i]; } });
      metros[r.key][y] = o ? { ownerMonths: o, delinquent: d / o, distressSalesPerYear: fz / (o / 12), foreclosuresPerYear: fc / (o / 12), underwater: uw / o } : null;
    }
  }
  return { fredBanks30Plus: fred, metros };
}

/** Implied buyer income (from the front-end ratio) for buying today, against the metro's ACS median household income. */
export function incomeCheck(results) {
  const S = loadSeries(), cpi = S.national.cpi, months = S.months;
  const avg = y => { const v = months.map((d, i) => [d, cpi[i]]).filter(([d, x]) => d.startsWith(`${y}-`) && x != null).map(x => x[1]); return v.reduce((a, b) => a + b, 0) / v.length; };
  return Object.fromEntries(results.map(r => {
    const t = r.pairs.filter(q => q.mode === 'today'), inc = median(t.map(q => q.income0 * 12));
    const cpiEnd = cpi[months.indexOf(r.h.dates.at(-1))], in2023 = inc * avg(2023) / cpiEnd;
    return [r.key, { buyToday: { date: r.h.dates.at(-1), income: Math.round(inc), in2023Dollars: Math.round(in2023) }, acsMedian2023: r.h.medianIncome2023, ratio: in2023 / r.h.medianIncome2023 }];
  }));
}
