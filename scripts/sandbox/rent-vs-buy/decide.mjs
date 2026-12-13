// Crowd decision rules (sim-plan §8). Each rule is a plain function of (household, state) → action; the traits
// carry the differences. Stage 3 runs every household with textbook traits; stage 4 draws them per pair (both twins
// get the same traits: same people, different tenure).

export const rules = {
  /** Where the monthly gap goes: the share invested; the rest is spent. */
  gap: (hh, s) => ({ invest: s.gap * hh.traits.investShare }),

  /** Refinance window: market rate far enough below the loan rate, a job, enough equity, enough term left. */
  refinance: (hh, s, p) => {
    if (!hh.own || hh.bal <= 0 || s.unemployed || hh.remaining < 60) return { refinance: false };
    if (s.marketRate > hh.ratePct - hh.traits.refiDrop) return { refinance: false };
    if (hh.bal / s.value > p.refiMaxLtv) return { refinance: false };
    return { refinance: true };
  },

  /** Share drawdown: a panicker sells everything the first month the market is panicDrop below its peak. */
  drawdown: (hh, s) => ({ sellAll: !!hh.traits.panic && !hh.out && s.armed && s.drawdown >= hh.traits.panicDrop }),

  /** Cash shortfall: emergency fund, then portfolio, then credit, then arrears (order fixed in the ledger). */
  shortfall: () => ({ order: ['cash', 'portfolio', 'credit', 'arrears'] }),
};
export const textbook = rules;

export const traitsTextbook = p => ({ behaviour: 'textbook', investShare: p.investShare, bufferMonths: p.bufferMonths, refiDrop: p.refiDrop, panic: false, panicDrop: Infinity, stayOut: 0, cashOut: false });

/** Drawn traits (stage 4). Every distribution is a parameter in params.mjs (sourced or ASSUMED). */
export function drawTraits(p, rng) {
  const u = rng.next(), drawn = u < p.bInvestNone ? 0 : betaMean(rng, p.bInvestMean, p.bInvestConc);
  const investShare = p.bInvestFixed ?? drawn;          // the stage 4 sweep fixes it for everyone, the rest stays drawn
  const bufferMonths = rng.next() < p.bBufferLow ? rng.next() * p.bBufferMin : p.bBufferMin + rng.next() * (p.bBufferMax - p.bBufferMin);
  const panic = rng.next() < p.bPanicShare;
  const refiDrop = rng.next() < p.bNeverRefi ? Infinity : p.bRefiDropMin + rng.next() * (p.bRefiDropMax - p.bRefiDropMin);
  const cashOut = rng.next() < p.bCashOutShare;
  return { behaviour: 'drawn', investShare, bufferMonths, refiDrop, panic, panicDrop: p.bPanicDrop, stayOut: panic ? rng.int(p.bStayOutMin, p.bStayOutMax) : 0, cashOut };
}

// Beta(mean m, concentration k) by two gamma draws (Marsaglia–Tsang), from the seeded generator only.
function gamma(rng, a) {
  if (a < 1) return gamma(rng, a + 1) * rng.next() ** (1 / a);
  const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) { const x = rng.normal(); let v = 1 + c * x; if (v <= 0) continue; v = v * v * v; const u = rng.next(); if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v; }
}
function betaMean(rng, m, k) { const a = gamma(rng, m * k), b = gamma(rng, (1 - m) * k); return a / (a + b); }
