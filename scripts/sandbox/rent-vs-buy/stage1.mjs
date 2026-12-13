// Stage 1: one pair, smooth, constant rates. Reproduce the template video (TEMPLATE in params.mjs).
// The video does not say every convention it used, so each ambiguous one is run both ways and the report shows which
// reading matches; nothing is fitted.
import { simulatePair } from './ledger.mjs';
import { TEMPLATE, values } from './params.mjs';

function templateWorld({ appreciation, ownerCostGrowth, compounding }) {
  const T = TEMPLATE, H = 240;
  const hpiRel = Array.from({ length: H + 1 }, (_, t) => (1 + appreciation) ** (t / 12));
  const g = compounding === 'effective' ? (1 + T.stockReturn) ** (1 / 12) : 1 + T.stockReturn / 12;
  const stock = new Array(H + 1).fill(g);
  const year = t => Math.floor((t - 1) / 12); // month 1–12 = year 0
  return {
    P0: T.price, H, ratePct: T.ratePct, hpiRel, stock,
    rentAt: t => T.rent0 * (1 + T.rentGrowth) ** year(t),
    costBasisAt: t => ownerCostGrowth === 'fixed' ? 1 : (1 + appreciation) ** year(t),
  };
}

export function runStage1() {
  const T = TEMPLATE;
  // The video has no PMI, selling costs, renter insurance, fees or taxes: switch them off for the match.
  const p = values({ downAbs: T.down, closingAbs: T.closing, propTaxMonthly: T.propTaxMonthly, insuranceMonthly: T.insuranceMonthly,
    maintMonthly: T.maintMonthly, renterInsPct: 0, expenseRatio: 0, cgTaxRate: 0, sellPct: 0, homeGainTaxRate: 0, investShare: 1, pmiPct: 0 });
  const variants = [];
  for (const compounding of ['effective', 'nominal'])
    for (const ownerCostGrowth of ['value', 'fixed'])
      for (const appreciation of T.appreciation) {
        const w = templateWorld({ appreciation, ownerCostGrowth, compounding });
        const res = simulatePair(w, p);
        const at = {};
        for (const y of [3, 10, 20]) {
          const m = y * 12;
          at[y] = { balance: res.buyer.bal[m], homeValue: T.price * w.hpiRel[m], equity: res.buyer.equity[m],
            lump: T.down + T.closing === 80000 ? 80000 * w.stock.slice(1, m + 1).reduce((a, b) => a * b, 1) : null,
            portfolio: res.renter.port[m], rent: w.rentAt(m + 1), ownerPortfolio: res.buyer.port[m] };
        }
        variants.push({ compounding, ownerCostGrowth, appreciation, pay: res.pay, firstInterest: res.L0 * T.ratePct / 1200, at, maxResid: res.maxResid });
      }
  return { variants, stated: T.stated, firstMonth: { pay: variants[0].pay, interest: variants[0].firstInterest, ownerCost: variants[0].pay + 790, gap: variants[0].pay + 790 - 2000 } };
}
