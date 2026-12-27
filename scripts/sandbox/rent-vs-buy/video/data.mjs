// The film's data (board rent-vs-buy), from the run the narration quotes (stage 4, seed 20261213), written as one JS
// constant RVB that the board's look patch puts in front of every part:
//   node scripts/sandbox/rent-vs-buy/video/data.mjs      → scripts/sandbox/rent-vs-buy/video/rvb-data.js
// · heroes: the three crowd-rule pairs (pack/heroes.json), monthly
// · cities: San Francisco, Dallas, Detroit, the 2003–2010 start districts on the calendar (pack/<metro>-city.json)
// · piles: 100 pairs each (the median pair of each percentile of buyer − renter), on shared rulers per scene group:
//   year 10 / 30 as history ran, and the year-30 dial: shares 2% a year worse, 60/40, the down payment in savings,
//   10% down. The as-history piles re-run here match the run's summary shares (printed).
// · blocks: which side is ahead in each pair of a group (Detroit 2006 and 2012 starts at year 10, each city at year 30)
// · ramps: Detroit home prices and US shares (total return) after inflation, 1976–2026, yearly
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { values } from '../params.mjs';
import { runMetro, shareAhead } from '../stage2.mjs';
import { loadSeries } from '../world.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../../..');
const RUN = path.join(repo, 'renders/sandbox/rent-vs-buy/stage4-seed20261213');
const METROS = ['sf', 'dallas', 'detroit'];
const read = f => JSON.parse(fs.readFileSync(path.join(RUN, f), 'utf8'));

// ---- piles ------------------------------------------------------------------------------------------------------
const VARIANTS = { base: {}, haircut: { equityHaircut: 0.02 }, mix: { stockShare: 0.6 }, savings: { downPaymentIn: 'savings' }, down10: { downPct: 0.1 }, invest0: { bInvestFixed: 0 } };   // invest0: no renter invests a dollar of the monthly surplus (cut 3, switch 1)
const gaps = {};       // variant → mode → year → sorted buyer − renter (real end dollars) with lost flags
for (const [name, ov] of Object.entries(VARIANTS)) {
  const t0 = Date.now(), p = values({ stage: 4, ...ov }), res = METROS.map(m => runMetro(m, p));
  gaps[name] = {};
  for (const mode of ['cohort', 'boot', 'today']) {
    gaps[name][mode] = {};
    for (const Y of [10, 30]) {
      const ps = res.flatMap(r => r.pairs.filter(q => q.mode === mode && q.at[Y]));
      const lost = q => !!(q.flags && (q.flags.buy.saleReason === 'cash' || q.flags.buy.foreclosure) && (q.flags.buy.saleMonth ?? 1e9) <= Y * 12);
      gaps[name][mode][Y] = { share: shareAhead(ps, Y).share, xs: ps.map(q => ({ v: (q.at[Y].buy - q.at[Y].rent) * (mode === 'today' ? 1 : q.toEndDollars), lost: lost(q) })).sort((a, b) => a.v - b.v) };
    }
  }
  console.log(`${name.padEnd(8)} ${((Date.now() - t0) / 1000).toFixed(0)} s · buyer ahead y10 / y30: ${['cohort', 'boot', 'today'].map(m => `${m} ${(gaps[name][m][10].share * 100).toFixed(1)}% / ${(gaps[name][m][30].share * 100).toFixed(1)}%`).join(' · ')}`);
}
// (all in 2026 dollars: a history pair's start-year dollars carried to 2026, a buying-today pair's are 2026's already)
// 100 houses: the median pair of each percentile; each [winner (1 buyer ahead), signed dollars, lost]
const hundred = xs => Array.from({ length: 100 }, (_, i) => { const lo = Math.floor(i * xs.length / 100), hi = Math.max(lo, Math.floor((i + 1) * xs.length / 100) - 1), m = xs[(lo + hi) >> 1]; return [m.v > 0 ? 1 : 0, Math.round(m.v), m.lost ? 1 : 0]; });
// one ruler for a group of piles: half-range R from the 5th–95th percentiles of all of them, a round twelfth
const NICE = [1.2, 1.5, 1.8, 2.4, 3, 4.8, 6, 9, 12];
function ruler(sets) {
  let m = 1; for (const xs of sets) for (const f of [0.05, 0.95]) m = Math.max(m, Math.abs(xs[Math.floor(f * xs.length)].v));
  const k = 10 ** Math.floor(Math.log10(m)), R = k * NICE.find(n => n * k >= m);
  return { R, step: R / 12 };
}
const pile = (g, rul) => ({ share: +g.share.toFixed(4), houses: hundred(g.xs) });
const G = gaps;
const pileGroups = {
  // coin-flip → year-thirty: exact history (cohort), year 10 then 30 (buying today at 30 spreads ten times wider, into
  // the millions for San Francisco renters: it is said with a plate, not drawn on this ruler)
  history: (() => { const s = [G.base.cohort[10], G.base.cohort[30]]; const r = ruler(s.map(x => x.xs)); return { ...r, piles: { y10: pile(s[0]), y30: pile(s[1]) } }; })(),
  // the dial, year 30, exact history: as history ran, shares −2%, 60/40, down payment in savings; 10% down
  // cut 3's control board, year 30, exact history: as history ran, renters spend the surplus, shares −2%, down payment in savings
  board: (() => { const s = { base: G.base.cohort[30], invest0: G.invest0.cohort[30], haircut: G.haircut.cohort[30], savings: G.savings.cohort[30] }; const r = ruler(Object.values(s).map(x => x.xs)); return { ...r, piles: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, pile(v)])) }; })(),
  dial: (() => { const s = { base: G.base.cohort[30], haircut: G.haircut.cohort[30], mix: G.mix.cohort[30], savings: G.savings.cohort[30], down10: G.down10.cohort[30] }; const r = ruler(Object.values(s).map(x => x.xs)); return { ...r, piles: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, pile(v)])) }; })(),
};

// ---- blocks: who is ahead in each pair of a group ------------------------------------------------------------------
const hh = read('households.json'), H = new Map(hh.households.map(h => [h.id, h]));
const ahead = (q, Y) => { const b = H.get(`${q.id}-buy`), r = H.get(`${q.id}-rent`); return b.nwAt[Y] != null ? (b.nwAt[Y] > r.nwAt[Y] ? 1 : 0) : null; };
const block = (f, Y) => hh.pairs.filter(f).map(q => ahead(q, Y)).filter(v => v != null);
const blocks = {
  det2006y10: block(q => q.metro === 'detroit' && q.mode === 'cohort' && q.startYear === 2006, 10),
  det2012y10: block(q => q.metro === 'detroit' && q.mode === 'cohort' && q.startYear === 2012, 10),
  // per city, exact history, year 30: 100 pairs as the median of each percentile, so the count of amber is the share
  ...Object.fromEntries(METROS.map(m => [`${m}y30`, (() => { const xs = hh.pairs.filter(q => q.metro === m && q.mode === 'cohort').map(q => { const b = H.get(`${q.id}-buy`), r = H.get(`${q.id}-rent`); return b.nwAt[30] != null ? { v: b.nwAt[30] - r.nwAt[30] } : null; }).filter(Boolean).sort((a, b) => a.v - b.v); return hundred(xs.map(x => ({ ...x, lost: false }))).map(h => h[0]); })()])),
};
for (const [g, v] of Object.entries(pileGroups)) console.log(`pile ${g}: ruler ±${v.R} step ${v.step}; ${Object.entries(v.piles).map(([k, x]) => `${k} p5 ${x.houses[5][1]} p50 ${x.houses[50][1]} p95 ${x.houses[95][1]}`).join(' · ')}`);
for (const [k, v] of Object.entries(blocks)) console.log(`block ${k}: ${v.length} pairs, buyer ahead in ${v.filter(Boolean).length}`);

// ---- cities: the 2003–2010 start districts on the calendar ---------------------------------------------------------
const YEARS = [2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010];
const cities = Object.fromEntries(METROS.map(m => {
  const c = read(`pack/${m}-city.json`), nF = c.frames.length, st = Buffer.from(c.state, 'base64'), br = Buffer.from(c.bright, 'base64');
  const keep = c.houses.map((h, k) => [h, k]).filter(([h]) => YEARS.includes(Number(h[0].slice(0, 4))));
  const state = Buffer.alloc(keep.length * nF), bright = Buffer.alloc(keep.length * nF);
  keep.forEach(([, k], i) => { st.copy(state, i * nF, k * nF, (k + 1) * nF); br.copy(bright, i * nF, k * nF, (k + 1) * nF); });
  return [m, { years: YEARS, frame0: c.frames[0], step: 3, frames: nF, houses: keep.map(([h]) => [h[0], h[1]]), state: state.toString('base64'), bright: bright.toString('base64') }];
}));

// ---- heroes ------------------------------------------------------------------------------------------------------
const heroes = Object.fromEntries(read('pack/heroes.json').heroes.map(x => [x.key, {
  pairId: x.pairId, metro: x.metro, mode: x.mode, startDate: x.startDate, dates: x.dates, cpiRel: x.cpiRel, horizon: x.horizon, price0: x.price0, ratePct: x.ratePct, jobLossSpells: x.jobLossSpells,
  buy: { state: x.buy.state, bright: x.buy.bright, value: x.buy.homeValue, owed: x.buy.owed, savings: x.buy.savings, nw: x.buy.netWorth, events: x.buy.events, flags: { forcedSale: x.buy.flags.forcedSale, saleMonth: x.buy.flags.saleMonth, saleReason: x.buy.flags.saleReason } },
  rent: { state: x.rent.state, bright: x.rent.bright, savings: x.rent.savings, nw: x.rent.netWorth, events: x.rent.events },
}]));

// ---- ramps: Detroit home prices and US shares after inflation, yearly from 1976 -------------------------------------
const S = loadSeries(), i0 = S.months.indexOf('1976-05'), i1 = S.months.indexOf('2026-08'), det = S.metros.detroit, N = S.national;
// spxTR is each month's total-return factor: shares' level is their running product
const ramps = { years: [], house: [], shares: [], note: 'level after inflation, 1 at 1976-05; shares = running product of the monthly total-return factors' };
let lvl = 1;
for (let i = i0; i <= i1; i++) {
  if (i > i0) lvl *= N.spxTR[i];
  if ((i - i0) % 12 === 0) { ramps.years.push(S.months[i]); ramps.house.push(+((det.hpi[i] / N.cpi[i]) / (det.hpi[i0] / N.cpi[i0])).toFixed(4)); ramps.shares.push(+(lvl * N.cpi[i0] / N.cpi[i]).toFixed(4)); }
}

const out = { run: 'stage4-seed20261213', made: new Date().toISOString().slice(0, 10), heroes, cities, piles: pileGroups, blocks, ramps };
const file = path.join(here, 'rvb-data.js');
fs.writeFileSync(file, `// generated by scripts/sandbox/rent-vs-buy/video/data.mjs from renders/sandbox/rent-vs-buy/${out.run}: do not edit\nconst RVB = ${JSON.stringify(out)};\n`);
console.log(`Wrote ${path.relative(repo, file)} (${(fs.statSync(file).size / 1e6).toFixed(2)} MB)`);
