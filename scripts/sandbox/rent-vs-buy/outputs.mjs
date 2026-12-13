// Renderer outputs (sim-plan §11, §11a): households.json, ticks/<metro>.json, pile.json.
import fs from 'node:fs';
import path from 'node:path';
import { makeRng } from './rng.mjs';
import { YEARS } from './stage2.mjs';

const b64 = typed => Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString('base64');
const quantile = (s, q) => { const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };

/** Lots: per (metro, mode), district = start year; pairs shuffled by the seed, two neighbouring lots per pair. */
export function assignLots(r, p) {
  const groups = {};
  for (const q of r.pairs) (groups[`${q.mode}:${q.startYear}`] ||= []).push(q);
  for (const [g, list] of Object.entries(groups)) {
    const order = makeRng(p.seed).fork(`lots:${r.key}:${g}`).shuffle(list);
    const perRow = Math.ceil(Math.sqrt(order.length));
    order.forEach((q, i) => { const row = Math.floor(i / perRow), col = 2 * (i % perRow); q.lot = { buy: [r.key, q.startYear, row, col], rent: [r.key, q.startYear, row, col + 1] }; });
  }
}

/** Writes ticks/<metro>.json and frees the per-pair dollar series. */
export function writeTicks(dir, r, p, runId) {
  const T = r.T, boot = r.pairs.filter(q => q.mode === 'boot');
  const today = r.pairs.filter(q => q.mode === 'today');
  const sampleBoot = makeRng(p.seed).fork(`sample:${r.key}`).shuffle(boot).slice(0, p.samplePairs).map(q => q.k).sort((a, b) => a - b);
  const sampleToday = makeRng(p.seed).fork(`sampleToday:${r.key}`).shuffle(today).slice(0, Math.round(p.samplePairs / 2)).map(q => q.k).sort((a, b) => a - b);
  const samplePairs = [...r.pairs.filter(q => q.mode === 'cohort' && q.rep < 2).map(q => q.k), ...sampleBoot, ...sampleToday];
  const hhs = samplePairs.flatMap(k => [2 * k, 2 * k + 1]);
  const nw = new Int32Array(hhs.length * T), eq = new Int32Array(hhs.length * T), port = new Int32Array(hhs.length * T);
  const clampI = v => Math.max(-2147483647, Math.min(2147483647, Math.round(v)));
  hhs.forEach((hh, j) => {
    const q = r.pairs[hh >> 1], s = q.series, buy = (hh & 1) === 0;
    for (let t = 0; t < T; t++) {
      if (t > q.H) { nw[j * T + t] = eq[j * T + t] = port[j * T + t] = 0; continue; }
      nw[j * T + t] = clampI(buy ? s.buyNw[t] : s.rentNw[t]);
      eq[j * T + t] = clampI(buy ? s.equity[t] : 0);
      port[j * T + t] = clampI(buy ? s.buyPort[t] : s.rentPort[t]);
    }
  });
  // Percentile bands of all bootstrap pairs per month, real start-year dollars.
  const qs = [0.1, 0.25, 0.5, 0.75, 0.9];
  const bandsFor = list => {
  const bands = { buyer: {}, renter: {}, gap: {} };
  for (const side of Object.keys(bands)) for (const x of qs) bands[side][`p${x * 100}`] = new Array(T);
  for (let t = 0; t < T; t++) {
    const b = [], rr = [], g = [];
    for (const q of list) { const s = q.series, c = s.cpiRel[t]; const bv = s.buyNw[t] / c, rv = s.rentNw[t] / c; b.push(bv); rr.push(rv); g.push(bv - rv); }
    for (const [side, arr] of [['buyer', b], ['renter', rr], ['gap', g]]) { arr.sort((x, y) => x - y); for (const x of qs) bands[side][`p${x * 100}`][t] = Math.round(quantile(arr, x)); }
  }
  return bands; };
  // Events: purchase / lease at month 0 and the major ones for every household; the minor ones (job loss, repairs,
  // refinancing, non-renewals, panic sales) only for the sampled households, to keep the file small.
  const MAJOR = new Set(['paidOff', 'sale:move', 'sale:split', 'sale:cash', 'foreclosure', 'eviction', 'rebuy']);
  const sampled = new Set(samplePairs);
  const events = [];
  for (const q of r.pairs) {
    events.push([2 * q.k, 0, 'buy', Math.round(q.P0)], [2 * q.k + 1, 0, 'lease', Math.round(q.R0)]);
    if (q.events) {
      const all = sampled.has(q.k);
      for (const [t, type, amt] of q.events.buy) if (all || MAJOR.has(type)) events.push([2 * q.k, t, type, amt]);
      for (const [t, type, amt] of q.events.rent) if (all || MAJOR.has(type)) events.push([2 * q.k + 1, t, type, amt]);
      if (all) for (const [a, b] of q.spellList) for (const hh of [2 * q.k, 2 * q.k + 1]) { events.push([hh, a, 'jobLoss', 0]); if (b < q.H) events.push([hh, b + 1, 'rehired', 0]); }
    }
  }
  // History month behind every tick of the sampled reshuffled / buy-today pairs (index into dates).
  const srcPairs = samplePairs.filter(k => r.pairs[k].mode !== 'cohort');
  const srcMonth = new Int16Array(srcPairs.length * T).fill(-1);
  srcPairs.forEach((k, i) => { const s = r.pairs[k].src; if (s) for (let t = 0; t < Math.min(T, s.length); t++) srcMonth[i * T + t] = s[t]; });
  const cg = r.calendarGrid;
  events.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const out = {
    run: runId, metro: r.key, label: r.label, months: T, households: r.pairs.length * 2,
    order: 'household index 2k = buyer of pair k, 2k+1 = its renter twin; pair k = households.json pairs[] of this metro in order',
    layout: '[household][month], month 0 = the household\'s own start date',
    stateCodes: { 0: 'dark: the buyer lost the home to missed payments (until it owns again, after a 4–7 year lockout); a renter evicted (until it has a job again); and the month of any sale', 4: 'the original buyer renting after selling to move or on a split, until it buys again (amber outline)', 5: 'calendar grid only: not bought yet (empty lot)', 6: 'calendar grid only: owner underwater (owes more than the home is worth)', 1: 'owner (amber)', 2: 'renter (blue)', 3: 'beyond recorded history (cohort started too late for 30 years)' },
    brightness: `0–255 from log2(real net worth / pair start savings), ${p.brightLogMin} → 1, ${p.brightLogMax} → 255; lit households never go below 1`,
    state: b64(r.out.state), bright: b64(r.out.bright), stateType: 'Uint8Array base64', brightType: 'Uint8Array base64',
    sample: { households: hhs, note: 'cohort pairs (stage 3: the first two of each start month) + seeded sample of bootstrap pairs + half as many buy-today pairs; Int32Array base64, nominal dollars, [household][month]', nw: b64(nw), equity: b64(eq), portfolio: b64(port) },
    bands: { units: 'real start-year dollars', boot: bandsFor(boot), today: bandsFor(today) },
    events: { format: '[household, month, type, amount]', note: 'major events for all households; jobLoss, rehired, repair, refinance, cashOut, nonRenew, move, split, panicSell, buyBack only for sampled households', list: events },
    history: { dates: r.h.dates, srcPairs, srcMonth: b64(srcMonth), srcType: 'Int16Array base64, [sampled reshuffled/today pair][month] → index into dates (-1 beyond the future)' },
    calendar: cg ? { note: 'exact-history city on the calendar: one pair per start month (rep 0), [household][calendar month], month 0 = dates[0]; household 2i = buyer of calendar pair i', pairs: cg.pairs, months: r.h.n, state: b64(cg.state), bright: b64(cg.bright) } : null,
  };
  fs.mkdirSync(path.join(dir, 'ticks'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'ticks', `${r.key}.json`), JSON.stringify(out));
  for (const q of r.pairs) delete q.series;
  r.out = null; r.calendarGrid = null;
}

export function writeHouseholds(dir, results, runId) {
  const households = [], pairs = [];
  for (const r of results) for (const q of r.pairs) {
    pairs.push({ id: q.id, metro: r.key, mode: q.mode, startDate: q.startDate, startYear: q.startYear, horizonMonths: q.H, futureEnd: q.futureEnd,
      price0: Math.round(q.P0), rent0: Math.round(q.R0), ratePct: +q.ratePct.toFixed(3), priceToRent: +q.priceToRent.toFixed(2), startSavings: Math.round(q.S0), blocks: q.blocks });
    for (const tenure of ['buy', 'rent']) {
      const twin = tenure === 'buy' ? 'rent' : 'buy';
      households.push({
        id: `${q.id}-${tenure}`, pair: q.id, metro: r.key, mode: q.mode, startDate: q.startDate, startYear: q.startYear, tenure,
        traits: { ...(q.traits ? { ...q.traits, refiDrop: Number.isFinite(q.traits.refiDrop) ? +q.traits.refiDrop.toFixed(2) : 'never', panicDrop: Number.isFinite(q.traits.panicDrop) ? q.traits.panicDrop : null, investShare: +q.traits.investShare.toFixed(3), bufferMonths: +q.traits.bufferMonths.toFixed(2) } : { behaviour: 'textbook', investShare: 1 }), ...(q.age0 != null ? { startAge: q.age0, income0: Math.round(q.income0 * 12) } : {}) },
        final: { month: q.H, nominal: Math.round(q.final[tenure]), realStartYear: Math.round(q.final[`${tenure}Real`]), endDollars: Math.round(q.final[`${tenure}Real`] * q.toEndDollars) },
        nwAt: Object.fromEntries(YEARS.filter(Y => q.at[Y]).map(Y => [Y, Math.round(q.at[Y][tenure])])),
        flags: q.flags ? { ...q.flags[tenure], negEquityLoss: Math.round(q.flags[tenure].negEquityLoss), jobLossSpells: q.spells } : { forcedSale: false, foreclosure: false, moves: 0, refinances: 0, monthsUnemployed: 0 },
        lot: q.lot[tenure], pairLot: q.lot[twin],
      });
    }
  }
  fs.writeFileSync(path.join(dir, 'households.json'), JSON.stringify({ run: runId, units: { income0: 'household gross income a year at the start, start-year dollars', nwAt: 'real start-year dollars', endDollars: 'dollars of the last data month (CPI-U)' }, pairs, households }));
}

/** pile.json: for years 5/10/20/30, each household's bin on the dollar ruler and its height in the stack. */
export function writePile(dir, results, runId) {
  const pile = { run: runId, units: 'real net worth in dollars of the last data month (CPI-U)', note: 'height counts within the bin, owners and renters stacked separately (heightTenure) and together (height: owners first, then renters, each by value)', metros: {} };
  for (const r of results) {
    pile.metros[r.key] = {};
    for (const mode of ['boot', 'cohort', 'today']) {
      pile.metros[r.key][mode] = {};
      for (const Y of YEARS) {
        const items = [];
        for (const q of r.pairs) if (q.mode === mode && q.at[Y]) for (const [ten, code] of [['buy', 0], ['rent', 1]]) items.push({ hh: 2 * q.k + code, ten, v: q.at[Y][ten] * q.toEndDollars });
        if (!items.length) continue;
        const vs = items.map(x => x.v).sort((a, b) => a - b);
        const lo = quantile(vs, 0.01), hi = quantile(vs, 0.99);
        const raw = (hi - lo) / 40; const mag = 10 ** Math.floor(Math.log10(raw)); const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw);
        const start = Math.floor(lo / step) * step, nBins = Math.ceil((hi - start) / step) + 1;
        let clamped = 0;
        for (const x of items) { let b = Math.floor((x.v - start) / step); if (b < 0 || b >= nBins) clamped++; x.bin = Math.max(0, Math.min(nBins - 1, b)); }
        items.sort((a, b) => a.bin - b.bin || (a.ten === b.ten ? a.v - b.v : a.ten === 'buy' ? -1 : 1));
        const cAll = {}, cTen = {};
        for (const x of items) { x.h = (cAll[x.bin] = (cAll[x.bin] ?? -1) + 1); const k = `${x.bin}:${x.ten}`; x.ht = (cTen[k] = (cTen[k] ?? -1) + 1); }
        items.sort((a, b) => a.hh - b.hh);
        const quant = quantViews(r, mode, Y);
        pile.metros[r.key][mode][Y] = { ...quant, binStart: start, binWidth: step, nBins, clampedToEnds: clamped, format: '[household, bin, height, heightTenure]', items: items.map(x => [x.hh, x.bin, x.h, x.ht]) };
      }
    }
  }
  fs.writeFileSync(path.join(dir, 'pile.json'), JSON.stringify(pile));
}

// Quantized piles for the screen (audit 2026-12-13): ~100 houses instead of thousands.
// wealth: 50 houses per tenure, each the median of a 2-percentile bucket of that tenure's real net worth, on a log
// ruler. gap: 100 houses, each the median pair of a 1-percentile bucket of buyer − renter, on a signed log ruler;
// amber where the buyer won, blue where the renter won, dark where that pair's buyer lost the home.
const WEALTH_EDGES = [-Infinity, 0, 25e3, 50e3, 100e3, 200e3, 400e3, 800e3, 1.6e6, 3.2e6, 6.4e6, Infinity];
// The gap ruler has equal-width bins so that the height of a stack is the density (review 2026-12-13: unequal bins
// drew a false valley at $0). 24 bins between −R and +R plus one clamped tail bin at each end; R is the larger of the
// 5th and 95th percentile of the gap, rounded up to a round figure.
const NICE = [1.2, 1.5, 1.8, 2.4, 3, 4.8, 6, 9, 12];   // half-ranges whose twelfth is a round step; a label every fourth edge is round too
function gapEdges(sorted) {
  const q = f => Math.abs(sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))] ?? 0), m = Math.max(q(0.05), q(0.95), 1);
  const k = 10 ** Math.floor(Math.log10(m)), R = k * NICE.find(n => n * k >= m), step = R / 12;
  return [-Infinity, ...Array.from({ length: 25 }, (_, i) => Math.round(-R + i * step)), Infinity];
}
const binOf = (edges, v) => { for (let i = 1; i < edges.length; i++) if (v < edges[i]) return i - 1; return edges.length - 2; };
function quantViews(r, mode, Y) {
  const ps = r.pairs.filter(q => q.mode === mode && q.at[Y]);
  const lost = q => !!(q.flags && (q.flags.buy.saleReason === 'cash' || q.flags.buy.foreclosure) && (q.flags.buy.saleMonth ?? 1e9) <= Y * 12);
  const stack = items => { const c = {}; for (const x of items) x.push((c[x[1]] = (c[x[1]] ?? -1) + 1)); return items; };
  const wealth = [];
  for (const [ten, code] of [['buy', 0], ['rent', 1]]) {
    const xs = ps.map(q => ({ q, v: q.at[Y][ten] * q.toEndDollars })).sort((a, b) => a.v - b.v);
    for (let i = 0; i < 50; i++) { const lo = Math.floor(i * xs.length / 50), hi = Math.max(lo, Math.floor((i + 1) * xs.length / 50) - 1), m = xs[(lo + hi) >> 1]; if (!m) continue; wealth.push([ten, binOf(WEALTH_EDGES, m.v), Math.round(m.v), 2 * m.q.k + code, ten === 'buy' && lost(m.q) ? 1 : 0]); }
  }
  const gx = ps.map(q => ({ q, v: (q.at[Y].buy - q.at[Y].rent) * q.toEndDollars })).sort((a, b) => a.v - b.v);
  const gap = [], GAP_EDGES = gapEdges(gx.map(x => x.v));
  for (let i = 0; i < 100; i++) { const lo = Math.floor(i * gx.length / 100), hi = Math.max(lo, Math.floor((i + 1) * gx.length / 100) - 1), m = gx[(lo + hi) >> 1]; if (!m) continue; gap.push([m.v > 0 ? 'buy' : 'rent', binOf(GAP_EDGES, m.v), Math.round(m.v), m.q.k, lost(m.q) ? 1 : 0]); }
  return {
    wealth100: { edges: WEALTH_EDGES.map(e => Number.isFinite(e) ? e : null), format: '[tenure, bin, dollars, household, lostHome, height]', houses: stack(wealth) },
    gap100: { edges: GAP_EDGES.map(e => Number.isFinite(e) ? e : null), bins: 'equal width; the first and last bin hold everything beyond the ruler', format: '[winner, bin, buyer − renter dollars, pair index, buyer lost the home, height]', houses: stack(gap) },
  };
}
