// History → futures (sim-plan §5). Two modes:
//  cohort: a household starting in month s lives the actual months that followed (as many as history has, ≤ 360).
//  today:  like boot, but every pair buys at the last month of data and all 30 years are drawn blocks.
//  boot:   a 30-year path joined from blocks of consecutive history, every series taken from the same dates.
//          The first block starts at the drawn start month, so the purchase happens at that month's real price, rent
//          and mortgage rate; later blocks chain monthly changes of the price, rent, CPI and share indexes and take
//          the rate and unemployment levels of their own dates (joinRule 'chain-changes').
// Every future carries src[t]: the history month each tick came from, so the renderer can say "this is 2007–2011".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERIES_PATH = path.join(here, 'data', 'series.json');
let cache = null;
export function loadSeries() { return cache ||= JSON.parse(fs.readFileSync(SERIES_PATH, 'utf8')); }
let taxCache = null;
/** IRS standard deduction (MFJ) and SALT cap by year, from data/tax-history.json (irs-extract.mjs). */
export function loadTaxHistory() {
  if (taxCache) return taxCache;
  const j = JSON.parse(fs.readFileSync(path.join(here, 'data', 'tax-history.json'), 'utf8'));
  const std = Object.fromEntries(Object.entries(j.standardDeductionMFJ).map(([y, v]) => [y, v.value]));
  const years = Object.keys(std).map(Number);
  const saltFrom = Object.entries(j.saltCap).map(([y, v]) => [Number(y), v.value]).sort((a, b) => a[0] - b[0]);
  return taxCache = {
    std: y => std[Math.min(Math.max(y, years[0]), years.at(-1))],
    salt: y => { let c = Infinity; for (const [from, v] of saltFrom) if (y >= from) c = v; return c; },
  };
}

/** One metro's history restricted to its usable window, with dollar levels. */
export function metroHistory(key, p) {
  const S = loadSeries(); const m = S.metros[key];
  if (!m) throw new Error(`unknown metro ${key}`);
  if (!m.complete) throw new Error(`${key} lacks complete price and rent history (see coverage table)`);
  const i0 = S.months.indexOf(m.window[0]), i1 = S.months.indexOf(m.window[1]);
  const anchor = m.anchors[p.anchorYear]; if (!anchor) throw new Error(`no Zillow anchor for ${key} in ${p.anchorYear}`);
  const yearMean = arr => { const v = []; S.months.forEach((d, i) => { if (d.startsWith(`${p.anchorYear}-`) && arr[i] != null) v.push(arr[i]); }); return v.reduce((a, b) => a + b, 0) / v.length; };
  const hpiA = yearMean(m.hpi), rentA = yearMean(m.rent);
  const N = S.national; const n = i1 - i0 + 1;
  const h = { key, label: m.label, n, dates: S.months.slice(i0, i1 + 1), hpi: [], rent: [], price: [], rentLevel: [], mort: [], stockTR: [], cpi: [], unemp: [], unempSource: [], uempWeeks: [], baRatio: [], tb3: [], bondTR: [], renterAges: m.renterAges, divorceRate: m.divorceRate, medianIncome2023: m.medianHouseholdIncome2023, propTaxRate: m.propTaxRate, character: m.character, anchor: { year: p.anchorYear, ...anchor } };
  for (let i = i0; i <= i1; i++) {
    h.hpi.push(m.hpi[i]); h.rent.push(m.rent[i]);
    h.price.push(anchor.zhvi * m.hpi[i] / hpiA); h.rentLevel.push(anchor.zori * p.rentAdj * m.rent[i] / rentA);
    h.uempWeeks.push(N.uempMeanWeeks[i]); h.baRatio.push(N.baUnempRatio[i]);
    h.mort.push(N.mort[i]); h.stockTR.push(N.spxTR[i]); h.cpi.push(N.cpi[i]); h.tb3.push(N.tb3[i]); h.bondTR.push(N.bondTR[i]);
    const metroU = m.unemp[i]; h.unemp.push(metroU ?? N.unrate[i]); h.unempSource.push(metroU != null ? 1 : 0);
  }
  for (const k of ['hpi', 'rent', 'mort', 'stockTR', 'cpi']) if (h[k].some(v => v == null || !Number.isFinite(v))) throw new Error(`${key}: hole in ${k} inside window`);
  return h;
}

function futureFromSrc(h, src, p) {
  const H = src.length - 1, s = src[0];
  const f = { metro: h.key, P0: h.price[s], R0: h.rentLevel[s], ratePct: h.mort[s], H, src: Int32Array.from(src), startIdx: s, startDate: h.dates[s],
    hpiRel: new Float64Array(H + 1), rentRel: new Float64Array(H + 1), cpiRel: new Float64Array(H + 1), stock: new Float64Array(H + 1),
    mort: new Float64Array(H + 1), unemp: new Float64Array(H + 1), srcYear: new Int16Array(H + 1), scale: new Float64Array(H + 1), uempWeeks: new Float64Array(H + 1), tb3: new Float64Array(H + 1), baRatio: new Float64Array(H + 1) };
  f.uempWeeks[0] = h.uempWeeks[s]; f.tb3[0] = h.tb3[s] ?? 0; f.baRatio[0] = h.baRatio[s];
  // Portfolio: stockShare in the S&P 500 (less an optional real haircut a year), the rest in 10-year Treasuries.
  const mix = p?.stockShare ?? 1, cut = (1 - (p?.equityHaircut ?? 0)) ** (1 / 12);
  f.srcYear[0] = Number(h.dates[s].slice(0, 4)); f.scale[0] = 1;
  f.hpiRel[0] = f.rentRel[0] = f.cpiRel[0] = 1; f.stock[0] = 1; f.mort[0] = h.mort[s]; f.unemp[0] = h.unemp[s];
  for (let t = 1; t <= H; t++) {
    const j = src[t];
    f.hpiRel[t] = f.hpiRel[t - 1] * h.hpi[j] / h.hpi[j - 1];
    f.rentRel[t] = f.rentRel[t - 1] * h.rent[j] / h.rent[j - 1];
    f.cpiRel[t] = f.cpiRel[t - 1] * h.cpi[j] / h.cpi[j - 1];
    f.stock[t] = mix * h.stockTR[j] * cut + (1 - mix) * h.bondTR[j];
    f.mort[t] = h.mort[j]; f.unemp[t] = h.unemp[j];
    f.srcYear[t] = Number(h.dates[j].slice(0, 4)); f.uempWeeks[t] = h.uempWeeks[j]; f.baRatio[t] = h.baRatio[j]; f.tb3[t] = h.tb3[j] ?? f.tb3[t - 1];
    f.scale[t] = h.cpi[s] * f.cpiRel[t] / h.cpi[j];      // path dollars per history-year dollar (1 in cohorts)
  }
  f.rentAt = t => f.R0 * f.rentRel[t - 1];          // rent paid at the start of month t
  f.costBasisAt = t => f.hpiRel[t - 1];             // tax, insurance, maintenance on the value at the start of month t
  return f;
}

/** Exact history from start index s (window-relative), up to H months or the end of data. */
export function cohortFuture(h, s, H, p) {
  const len = Math.min(H, h.n - 1 - s);
  return futureFromSrc(h, Array.from({ length: len + 1 }, (_, t) => s + t), p);
}

/** Block bootstrap path of H months starting at a drawn start month. */
export function bootFuture(h, rng, H, p, { today = false } = {}) {
  // today: the purchase happens at the last month of data (today's price, rent and mortgage rate) and every year after
  // it is drawn from history; otherwise the start month is drawn and its own history is the first block.
  const s0 = today ? h.n - 1 : rng.int(0, h.n - 1 - 12);  // any start with at least a year of history after it
  const src = [s0]; const blocks = [];
  let cur = s0, left = today ? 0 : Math.min(rng.int(p.blockYearsMin, p.blockYearsMax) * 12, h.n - 1 - s0);
  if (!today) blocks.push([s0, s0 + left]);
  while (src.length <= H) {
    if (left === 0) {
      const L = rng.int(p.blockYearsMin, p.blockYearsMax) * 12;
      let b = rng.int(1, h.n - L);                        // a block of L months whose first change (b-1 → b) exists
      if (today && blocks.length === 0 && p.todayFirstBlock === 'matchPR') {
        // Check: the first block starts where the metro's price-to-rent was close to today's (±10%, else the 24 nearest).
        const pr = i => h.price[i] / h.rentLevel[i], now = pr(h.n - 1);
        let cand = []; for (let i = 1; i < h.n - L; i++) if (Math.abs(pr(i - 1) / now - 1) <= 0.1) cand.push(i);
        if (cand.length < 12) cand = Array.from({ length: h.n - L - 1 }, (_, k) => k + 1).sort((x, y) => Math.abs(pr(x - 1) - now) - Math.abs(pr(y - 1) - now)).slice(0, 24);
        b = cand[rng.int(0, cand.length - 1)];
      }
      cur = b - 1; left = L; blocks.push([b, b + L - 1]);
    }
    cur++; left--; src.push(cur);
  }
  const f = futureFromSrc(h, src, p);
  f.blocks = blocks.map(([a, b]) => [h.dates[a], h.dates[Math.min(b, h.n - 1)]]);
  return f;
}
