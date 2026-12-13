// Life events (sim-plan §7). One schedule per pair, drawn once and applied to both households: same job, same luck,
// so the only difference inside a pair is tenure. Repairs only touch an owner, non-renewals only a renter.
import { loadSeries } from './world.mjs';

/** Start age: uniform within 25–34 or 35–44, the bracket drawn by the metro's renter householders (ACS B25007). */
export function drawAge(h, rng) {
  const a = h.renterAges; const p34 = a['25-34'] / (a['25-34'] + a['35-44']);
  return rng.next() < p34 ? rng.int(25, 34) : rng.int(35, 44);
}

let mob = null;
/** Yearly chance of moving to another metro at a given age (CPS 2023 table 1). */
export function moveRate(age, source) {
  if (source === 'none') return 0;
  mob ||= loadSeries().mobility;
  const row = mob.find(m => age >= m.lo && age <= m.hi) || mob.at(-1);
  return source === 'diffCounty' ? row.rateDiffCounty : row.rateDiffState;
}
const monthly = annual => 1 - (1 - annual) ** (1 / 12);

/**
 * @returns {{ age0, unemployed: Uint8Array, spells: number[][], move: Uint8Array, split: Uint8Array, repair: Float32Array, nonRenew: Uint8Array }}
 * unemployed[t] = 1 while one earner is out of work in month t.
 */
export function drawLife(w, h, p, rng) {
  const H = w.H, age0 = drawAge(h, rng);
  const L = { age0, unemployed: new Uint8Array(H + 1), spells: [], move: new Uint8Array(H + 1), split: new Uint8Array(H + 1), repair: new Float32Array(H + 1), nonRenew: new Uint8Array(H + 1) };
  const splitRate = p.splitRate === 'acs' ? h.divorceRate.state.women : p.splitRate;
  const repairHaz = monthly(p.maintPct * p.lumpyShare / p.lumpSize);
  let out = false, start = 0;
  for (let t = 1; t <= H; t++) {
    const u = w.unemp[t] / 100 * (p.unempScale === 'ba' ? w.baRatio[t] : 1), f = Math.min(1, 4.345 / w.uempWeeks[t]);
    const sep = p.earners * u * f / (1 - u);                 // household hazard: any one of its earners
    if (!out) { if (rng.next() < sep) { out = true; start = t; } }
    else if (rng.next() < f) { out = false; L.spells.push([start, t - 1]); }
    if (out) L.unemployed[t] = 1;
    const age = age0 + t / 12;
    if (rng.next() < monthly(moveRate(Math.floor(age), p.moveRateSource))) L.move[t] = 1;
    if (!L.splitAt && rng.next() < monthly(splitRate)) { L.split[t] = 1; L.splitAt = t; }   // a couple splits once
    if (rng.next() < repairHaz) L.repair[t] = p.lumpSize;
    if (rng.next() < monthly(p.nonRenewRate)) L.nonRenew[t] = 1;
  }
  if (out) L.spells.push([start, H]);
  return L;
}
