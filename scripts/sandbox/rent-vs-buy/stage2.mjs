// Stage 2: real history, no life events, textbook behaviour (sim-plan §9). Cohorts first, then the block bootstrap.
import { simulatePair, simulateLives } from './ledger.mjs';
import { drawLife } from './life.mjs';
import { traitsTextbook, drawTraits } from './decide.mjs';
import { metroHistory, cohortFuture, bootFuture, loadSeries, loadTaxHistory } from './world.mjs';
import { makeRng } from './rng.mjs';

export const YEARS = [5, 10, 20, 30];
export const MODES = ['boot', 'cohort', 'today'];

/** Every future of one metro, in run order, with the parameters the ledger gets (shared by runMetro and the cast). */
export function metroFutures(key, p) {
  const H = p.horizonMonths, stage = p.stage ?? 2;
  const h = metroHistory(key, p);
  const S = loadSeries();
  const rng = makeRng(p.seed).fork(`boot:${key}`);
  const futures = [];
  for (let s = 0; s <= h.n - 1 - 12; s++) {
    const f = cohortFuture(h, s, H, p), reps = stage >= 3 ? p.cohortPairs : 1;
    for (let r = 0; r < reps; r++) futures.push({ mode: 'cohort', rep: r, id: `${key}-c${h.dates[s]}${reps > 1 ? `-${r}` : ''}`, f });
  }
  for (let k = 0; k < p.pairsPerMetro; k++) futures.push({ mode: 'boot', id: `${key}-b${String(k).padStart(5, '0')}`, f: bootFuture(h, rng, H, p) });
  const rngT = makeRng(p.seed).fork(`today:${key}`);
  for (let k = 0; k < p.pairsPerMetro; k++) futures.push({ mode: 'today', id: `${key}-t${String(k).padStart(5, '0')}`, f: bootFuture(h, rngT, H, p, { today: true }) });
  const pp = { ...p, propTaxRate: h.propTaxRate, taxHistory: p.deductionOn ? loadTaxHistory() : null };
  return { h, futures, pp, cpiEnd: S.national.cpi[S.months.indexOf(S.metros[key].window[1])] };
}

/** The ledger inputs of one pair: its future, life schedule and crowd traits, as the stage run drew them. */
export function pairInputs(p, key, id, cache = metroFutures(key, p)) {
  const x = cache.futures.find(z => z.id === id); if (!x) throw new Error(`no pair ${id}`);
  const tr = (p.stage ?? 2) >= 4 && p.behaviour !== 'textbook' ? drawTraits(p, makeRng(p.seed).fork(`traits:${id}`)) : traitsTextbook(p);
  const life = drawLife(x.f, cache.h, cache.pp, makeRng(p.seed).fork(`life:${id}`));
  return { ...x, h: cache.h, pp: cache.pp, traits: tr, life };
}

/**
 * Runs every pair of one metro. full=true also builds the renderer arrays (state, brightness, sampled dollars, bands).
 * Money is checked month by month inside simulatePair; the worst residual is returned.
 */
export function runMetro(key, p, { full = false } = {}) {
  const H = p.horizonMonths, stage = p.stage ?? 2;
  const { h, futures, pp, cpiEnd } = metroFutures(key, p);
  const nPairs = futures.length, nHH = nPairs * 2, T = H + 1;
  const traits = traitsTextbook(p);
  const pairs = []; let maxResid = 0;
  const out = full ? { state: new Uint8Array(nHH * T), bright: new Uint8Array(nHH * T) } : null;
  // Calendar-aligned grid for the history city: rep-0 cohort pairs, [household][calendar month of the window];
  // 5 = not bought yet (empty lot), 3 = beyond recorded history.
  const calPairs = futures.map((x, k) => x.mode === 'cohort' && (x.rep ?? 0) === 0 ? k : -1).filter(k => k >= 0);
  const calendarGrid = full ? { pairs: calPairs, state: new Uint8Array(calPairs.length * 2 * h.n).fill(5), bright: new Uint8Array(calPairs.length * 2 * h.n) } : null;
  const calRow = new Map(calPairs.map((k, i) => [k, i]));
  // Calendar counters over exact cohorts (stage 3 check against published delinquency).
  const cal = { owners: new Float64Array(h.n), delinquent: new Float64Array(h.n), forced: new Float64Array(h.n), foreclosed: new Float64Array(h.n), underwater: new Float64Array(h.n) };
  const lg = Math.log2, span = p.brightLogMax - p.brightLogMin;
  for (let k = 0; k < nPairs; k++) {
    const { mode, id, f, rep = 0 } = futures[k];
    let res, life = null;
    let tr = traits;
    if (stage >= 4 && p.behaviour !== 'textbook') tr = drawTraits(p, makeRng(p.seed).fork(`traits:${id}`));
    if (stage >= 3) { life = drawLife(f, h, pp, makeRng(p.seed).fork(`life:${id}`)); res = simulateLives(f, pp, life, tr); }
    else { const r0 = simulatePair(f, pp); res = { ...r0, buyer: { ...r0.buyer, portS: r0.buyer.port }, renter: { ...r0.renter, portS: r0.renter.port } }; }
    maxResid = Math.max(maxResid, res.maxResid);
    const at = {};
    for (const Y of YEARS) { const m = Y * 12; if (m <= f.H) at[Y] = { buy: res.buyer.nw[m] / f.cpiRel[m], rent: res.renter.nw[m] / f.cpiRel[m], buyNom: res.buyer.nw[m], rentNom: res.renter.nw[m] }; }
    const startYear = Number(f.startDate.slice(0, 4));
    const pr = f.P0 / (12 * f.R0);
    const q = { k, id, mode, rep, startDate: f.startDate, startYear, startIdx: f.startIdx, H: f.H, P0: f.P0, R0: f.R0, ratePct: f.ratePct, priceToRent: pr, S0: res.S0, at,
      final: { buy: res.buyer.nw[f.H], rent: res.renter.nw[f.H], buyReal: res.buyer.nw[f.H] / f.cpiRel[f.H], rentReal: res.renter.nw[f.H] / f.cpiRel[f.H] },
      toEndDollars: cpiEnd / h.cpi[f.startIdx], blocks: f.blocks || null, futureEnd: h.dates[f.src[f.H]] };
    if (life) {
      q.traits = tr; q.age0 = life.age0; q.income0 = res.I0; q.spells = life.spells.length; q.spellList = life.spells;
      q.flags = { buy: res.buyer.flags, rent: res.renter.flags };
      q.events = { buy: res.buyer.events, rent: res.renter.events };
      if (mode === 'cohort') for (let t = 1; t <= f.H; t++) {
        const c = f.startIdx + t, b = res.buyer;
        if (b.state[t - 1] === 1 || (b.flags.saleMonth === t)) {
          cal.owners[c]++; cal.delinquent[c] += b.delinq[t];
          if (b.equity[t] < 0) cal.underwater[c]++;
          if (b.flags.saleMonth === t && (b.flags.saleReason === 'cash' || b.flags.foreclosure)) { cal.forced[c]++; if (b.flags.foreclosure) cal.foreclosed[c]++; }
        }
      }
    }
    pairs.push(q);
    if (!full) continue;
    // Renderer arrays: household 2k = buyer, 2k+1 = renter; [household][month] layout.
    for (const [hh, side, code] of [[2 * k, res.buyer, 1], [2 * k + 1, res.renter, 2]]) {
      const base = hh * T;
      for (let t = 0; t < T; t++) {
        if (t > f.H) { out.state[base + t] = 3; out.bright[base + t] = 0; continue; }
        out.state[base + t] = side.state ? side.state[t] : code;
        const ratio = side.nw[t] / f.cpiRel[t] / res.S0;
        out.bright[base + t] = out.state[base + t] === 0 ? 0 : ratio <= 0 ? 1 : Math.max(1, Math.min(255, Math.round(255 * (lg(ratio) - p.brightLogMin) / span)));
      }
      if (calRow.has(k)) {
        const row = (calRow.get(k) * 2 + (hh & 1)) * h.n;
        for (let t = 0; t <= f.H; t++) { calendarGrid.state[row + f.startIdx + t] = out.state[base + t] === 1 && side.equity && side.equity[t] < 0 ? 6 : out.state[base + t]; calendarGrid.bright[row + f.startIdx + t] = out.bright[base + t]; }
        for (let c = f.startIdx + f.H + 1; c < h.n; c++) calendarGrid.state[row + c] = 3;
      }
    }
    q.src = f.src;
    q.series = { buyNw: res.buyer.nw, rentNw: res.renter.nw, equity: res.buyer.equity, buyPort: res.buyer.portS, rentPort: res.renter.portS, cpiRel: f.cpiRel };
  }
  return { key, label: h.label, h, pairs, maxResid, nPairs, out, T, cal, calendarGrid };
}

// ---------- statistics ----------
const quantile = (sorted, q) => { if (!sorted.length) return null; const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); };
export function shareAhead(pairs, Y) {
  const xs = pairs.filter(q => q.at[Y]); if (!xs.length) return { n: 0, share: null };
  return { n: xs.length, share: xs.filter(q => q.at[Y].buy > q.at[Y].rent).length / xs.length };
}
export function gapPct(pairs, Y, qs = [0.05, 0.25, 0.5, 0.75, 0.95]) {
  const g = pairs.filter(q => q.at[Y]).map(q => q.at[Y].buy - q.at[Y].rent).sort((a, b) => a - b);
  return Object.fromEntries(qs.map(x => [`p${Math.round(x * 100)}`, g.length ? Math.round(quantile(g, x)) : null]));
}
export function byStartYear(pairs) {
  const by = {};
  for (const q of pairs) (by[q.startYear] ||= []).push(q);
  return Object.fromEntries(Object.entries(by).map(([y, list]) => [y, Object.fromEntries(YEARS.map(Y => { const s = shareAhead(list, Y); const g = gapPct(list, Y, [0.5]); return [Y, { ...s, medianGap: g.p50 }]; }))]));
}

/** Share of the variance of signed log(1 + real net worth / start savings) at year Y explained by tenure alone, by start year alone, and both. */
export function varianceSplit(pairs, Y) {
  const rows = [];
  for (const q of pairs) if (q.at[Y]) for (const [ten, v] of [['buy', q.at[Y].buy], ['rent', q.at[Y].rent]]) { const x = v / q.S0; rows.push({ ten, yr: q.startYear, v: Math.sign(x) * Math.log1p(Math.abs(x)) }); }
  if (rows.length < 10) return null;
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const all = rows.map(r => r.v); const mu = mean(all); const sst = all.reduce((s, x) => s + (x - mu) ** 2, 0);
  const r2 = keyFn => { const g = {}; for (const r of rows) (g[keyFn(r)] ||= []).push(r.v); let ssb = 0; for (const vs of Object.values(g)) ssb += vs.length * (mean(vs) - mu) ** 2; return ssb / sst; };
  return { n: rows.length, tenure: r2(r => r.ten), startYear: r2(r => r.yr), both: r2(r => `${r.ten}:${r.yr}`) };
}

/** Pooled headline for a set of metro results. */
export function headline(results) {
  const out = {};
  for (const mode of MODES) {
    out[mode] = {};
    const pooled = results.flatMap(r => r.pairs.filter(q => q.mode === mode));
    for (const Y of YEARS) out[mode][Y] = shareAhead(pooled, Y);
  }
  return out;
}
