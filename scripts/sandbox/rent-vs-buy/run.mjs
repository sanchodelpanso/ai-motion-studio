#!/usr/bin/env node
// Command line. node scripts/sandbox/rent-vs-buy/run.mjs --stage 1
//               node scripts/sandbox/rent-vs-buy/run.mjs --stage 2|3|4 --metro all [--seed N] [--run NAME] [--pairs N] [--no-sweep]
//               node scripts/sandbox/rent-vs-buy/run.mjs --stage 5 [--cast live|replay]   (needs Ollama with the cast model)
// Outputs go to renders/sandbox/rent-vs-buy/<run>/. Same seed and data → same bytes out (no clock in outputs).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { values, assumedList, paramHash, PARAMS } from './params.mjs';
import { runStage1 } from './stage1.mjs';
import { runMetro, headline, shareAhead, gapPct, byStartYear, varianceSplit, YEARS, MODES } from './stage2.mjs';
import { assignLots, writeTicks, writeHouseholds, writePile } from './outputs.mjs';
import { loadSeries, SERIES_PATH } from './world.mjs';
import { writeReport } from './report.mjs';
import { packRun } from './pack-scene.mjs';
import { writeHeroes } from './heroes.mjs';
import { distress, LAYERS, lifeByMode, distressByStartYear, forcedSplit, calendar, incomeCheck } from './stage3.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const args = process.argv.slice(2);
const arg = (name, dflt) => { const i = args.indexOf(`--${name}`); return i < 0 ? dflt : args[i + 1]; };
const stage = Number(arg('stage', 1));
if (stage === 5) {                                   // the cast reads the stage 4 run of the same seed (cast.mjs)
  const { runCast } = await import('./cast.mjs');
  await runCast({ seed: arg('seed') ? Number(arg('seed')) : undefined, castMode: arg('cast', 'live'), model: arg('model', 'rvb-llama3-8b') });
  process.exit(0);
}

const gitCommit = (() => { try { return execSync('git rev-parse --short HEAD', { cwd: repo }).toString().trim(); } catch { return 'unknown'; } })();
const seriesSha = () => crypto.createHash('sha256').update(fs.readFileSync(SERIES_PATH)).digest('hex').slice(0, 12);
const $k = x => `$${Math.round(x / 1000)}k`;
const pct = x => x == null ? '–' : `${(x * 100).toFixed(1)}%`;

function stage1Check() {
  const s1 = runStage1();
  const best = s1.variants.filter(v => v.compounding === 'effective' && v.ownerCostGrowth === 'fixed');
  const rows = [];
  for (const y of [3, 10, 20]) {
    const st = s1.stated[y]; const lo = best.find(v => v.appreciation === 0.03).at[y], hi = best.find(v => v.appreciation === 0.04).at[y];
    rows.push({ year: y, item: 'mortgage balance', stated: st.balance, model: Math.round(lo.balance) });
    rows.push({ year: y, item: 'home value (3% / 4%)', stated: st.homeValue, model: [Math.round(lo.homeValue), Math.round(hi.homeValue)] });
    rows.push({ year: y, item: 'home equity (3% / 4%)', stated: st.equity, model: [Math.round(lo.equity), Math.round(hi.equity)] });
    rows.push({ year: y, item: 'renter: $80k lump alone', stated: st.lump, model: Math.round(lo.lump) });
    rows.push({ year: y, item: 'renter portfolio', stated: st.portfolio, model: Math.round(lo.portfolio) });
    if (st.rent) rows.push({ year: y, item: 'monthly rent', stated: st.rent, model: Math.round(lo.rent) });
  }
  const within = (stated, model) => { const a = [].concat(stated), b = [].concat(model); return a.every((s, i) => Math.abs(b[i] - s) / s <= 0.012); };
  for (const r of rows) r.match = within(r.stated, r.model);
  const variants = s1.variants.map(v => ({ compounding: v.compounding, ownerCostGrowth: v.ownerCostGrowth, appreciation: v.appreciation, portfolio: [3, 10, 20].map(y => Math.round(v.at[y].portfolio)), maxResid: v.maxResid }));
  return { firstMonth: Object.fromEntries(Object.entries(s1.firstMonth).map(([k, v]) => [k, +v.toFixed(2)])), rows, variants, allMatch: rows.every(r => r.match) };
}

function printStage1(s) {
  console.log(`Stage 1 — template video check. First month: P&I $${s.firstMonth.pay}, interest $${s.firstMonth.interest}, owner cost $${s.firstMonth.ownerCost}, gap $${s.firstMonth.gap}`);
  for (const r of s.rows) console.log(`  year ${String(r.year).padStart(2)}  ${r.item.padEnd(26)} stated ${JSON.stringify(r.stated).padEnd(16)} model ${JSON.stringify(r.model).padEnd(16)} ${r.match ? 'OK' : 'GAP'}`);
  console.log('  Portfolio at years 3/10/20 under each reading of the video\'s conventions:');
  for (const v of s.variants) console.log(`    compounding ${v.compounding.padEnd(9)} owner costs ${v.ownerCostGrowth.padEnd(5)} appreciation ${v.appreciation}: ${v.portfolio.join(' / ')}  (reconcile ${v.maxResid.toExponential(1)})`);
  console.log(s.allMatch ? 'CHECK PASSED: every stated figure within 1.2% (rounding in the narration).' : 'CHECK FAILED: see GAP rows.');
}

function runAll(p, metros, full, dir, runId) {
  const results = [];
  for (const key of metros) {
    const r = runMetro(key, p, { full });
    if (full) { assignLots(r, p); writeTicks(dir, r, p, runId); }
    results.push(r);
  }
  return results;
}

function pooledShares(results) { const h = headline(results); return { today: Object.fromEntries(YEARS.map(Y => [Y, h.today[Y].share])), perMetroToday30: Object.fromEntries(results.map(r => [r.key, shareAhead(r.pairs.filter(q => q.mode === 'today'), 30).share])), boot: Object.fromEntries(YEARS.map(Y => [Y, h.boot[Y].share])), cohort: Object.fromEntries(YEARS.map(Y => [Y, h.cohort[Y].share])), perMetroBoot30: Object.fromEntries(results.map(r => [r.key, shareAhead(r.pairs.filter(q => q.mode === 'boot'), 30).share])), perMetroBoot10: Object.fromEntries(results.map(r => [r.key, shareAhead(r.pairs.filter(q => q.mode === 'boot'), 10).share])), medianGap: Object.fromEntries(MODES.map(m => [m, Object.fromEntries([10, 30].map(Y => [Y, gapPct(results.flatMap(r => r.pairs.filter(q => q.mode === m)), Y, [0.5]).p50]))])), perMetro: Object.fromEntries(results.map(r => [r.key, Object.fromEntries(MODES.map(m => [m, Object.fromEntries([10, 30].map(Y => [Y, shareAhead(r.pairs.filter(q => q.mode === m), Y).share]))]))])) }; }

function terciles(pairs, keyFn, Y) {
  const xs = pairs.filter(q => q.at[Y]).sort((a, b) => keyFn(a) - keyFn(b)); const n = xs.length; if (n < 9) return null;
  return [0, 1, 2].map(t => { const part = xs.slice(Math.floor(t * n / 3), Math.floor((t + 1) * n / 3)); return { range: [+keyFn(part[0]).toFixed(2), +keyFn(part.at(-1)).toFixed(2)], ...shareAhead(part, Y) }; });
}

async function stageRun() {
  const metroArg = arg('metro', 'all');
  const overrides = { stage };
  if (arg('seed')) overrides.seed = Number(arg('seed'));
  if (arg('pairs')) overrides.pairsPerMetro = Number(arg('pairs'));
  if (arg('behaviour')) overrides.behaviour = arg('behaviour');
  const p = values(overrides);
  const metros = metroArg === 'all' ? p.metrosAll : metroArg.split(',');
  const runId = arg('run', `stage${stage}-seed${p.seed}`);
  const dir = path.join(repo, 'renders/sandbox/rent-vs-buy', runId);
  fs.mkdirSync(dir, { recursive: true });
  const S = loadSeries();

  console.log(`Stage ${stage} — run ${runId}, seed ${p.seed}, metros ${metros.join(', ')}, ${p.pairsPerMetro} bootstrap pairs a metro + ${stage >= 3 ? `${p.cohortPairs} pairs on` : ''} every cohort start month`);
  const results = runAll(p, metros, true, dir, runId);
  writeHouseholds(dir, results, runId);
  writePile(dir, results, runId);
  const packSizes = packRun(dir);
  if (stage >= 4 && metroArg === 'all') { const hs = writeHeroes(dir, p); packSizes['heroes.json'] = hs.size; console.log(`Hero pairs (crowd rules): ${hs.heroes.map(h => `${h.key} ${h.pairId} (median of ${h.groupSize})`).join(', ')}`); }
  console.log(`Render pack: ${Object.entries(packSizes).map(([f, s]) => `${f} ${(s / 1e6).toFixed(2)} MB`).join(', ')} ${Object.values(packSizes).every(s => s < 2e6) ? '(all under 2 MB)' : '(SOME OVER 2 MB)'}`);

  // ---- checks ----
  const reconcile = Object.fromEntries(results.map(r => [r.key, r.maxResid]));
  const worst = Math.max(...Object.values(reconcile));
  console.log(`Money reconciliation: worst monthly residual over all households ${worst.toExponential(2)} dollars ${worst < 1e-4 ? 'OK' : 'FAIL'}`);

  const byMetro = {};
  for (const r of results) {
    const e = r.h.n - 1;
    const m = { label: r.label, window: S.metros[r.key].window, anchor: r.h.anchor, propTaxRate: r.h.propTaxRate, character: r.h.character,
      todayStart: { date: r.h.dates[e], price: r.h.price[e], rent: r.h.rentLevel[e], priceToRent: r.h.price[e] / (12 * r.h.rentLevel[e]), ratePct: r.h.mort[e] } };
    for (const mode of MODES) {
      const ps = r.pairs.filter(q => q.mode === mode);
      m[mode] = {
        n: ps.length,
        share: Object.fromEntries(YEARS.map(Y => [Y, shareAhead(ps, Y)])),
        gap: Object.fromEntries(YEARS.map(Y => [Y, gapPct(ps, Y)])),
        byStartYear: byStartYear(ps),
        variance: Object.fromEntries(YEARS.map(Y => [Y, varianceSplit(ps, Y)])),
        priceToRentTerciles: Object.fromEntries([10, 30].map(Y => [Y, terciles(ps, q => q.priceToRent, Y)])),
        rateTerciles: Object.fromEntries([10, 30].map(Y => [Y, terciles(ps, q => q.ratePct, Y)])),
      };
    }
    byMetro[r.key] = m;
    const sb = m.boot.share, sc = m.cohort.share;
    console.log(`  ${r.label.padEnd(14)} buyer ahead — bootstrap: ${YEARS.map(Y => `y${Y} ${pct(sb[Y].share)}`).join('  ')} | exact cohorts: ${YEARS.map(Y => `y${Y} ${pct(sc[Y].share)} (n${sc[Y].n})`).join('  ')}`);
  }
  const head = headline(results);
  for (const r of results) { const t = byMetro[r.key].today; console.log(`  ${r.label.padEnd(14)} buying TODAY (${r.h.dates.at(-1)}: ${$k(r.h.price.at(-1))}, rent ${$k(12 * r.h.rentLevel.at(-1))}/yr, ${r.h.mort.at(-1).toFixed(2)}%) — buyer ahead: ${YEARS.map(Y => `y${Y} ${pct(t.share[Y].share)}`).join('  ')}`); }
  console.log(`  ALL today: ${YEARS.map(Y => `y${Y} ${pct(head.today[Y].share)}`).join('  ')}`);
  console.log(`  ALL bootstrap: ${YEARS.map(Y => `y${Y} ${pct(head.boot[Y].share)}`).join('  ')} | cohorts: ${YEARS.map(Y => `y${Y} ${pct(head.cohort[Y].share)}`).join('  ')}`);

  // Price-to-rent at purchase against the outcome (pooled over metros), for the price-to-rent beat.
  const PR_EDGES = [0, 12, 15, 18, 21, 24, 1e9];
  const priceToRent = Object.fromEntries(['boot', 'cohort'].map(mode => [mode, PR_EDGES.slice(0, -1).map((lo, i) => {
    const xs = results.flatMap(r => r.pairs.filter(q => q.mode === mode && q.priceToRent >= lo && q.priceToRent < PR_EDGES[i + 1]));
    return { lo, hi: PR_EDGES[i + 1] > 1e8 ? null : PR_EDGES[i + 1], n: xs.length, metros: [...new Set(xs.map(q => q.id.split('-')[0]))], ahead10: shareAhead(xs, 10), ahead30: shareAhead(xs, 30) };
  })]));
  const side = {};
  for (const r of results) {
    const bs = byMetro[r.key].cohort.byStartYear, bb = byMetro[r.key].boot.byStartYear;
    side[r.key] = { cohort: { 2006: bs[2006], 2012: bs[2012] }, boot: { 2006: bb[2006], 2012: bb[2012] } };
    const f = (o, Y) => o?.[Y]?.n ? `${pct(o[Y].share)} gap ${Math.round(o[Y].medianGap / 1000)}k` : 'no data';
    console.log(`  2006 vs 2012 exact, ${r.label}: ${[5, 10, 20].map(Y => `y${Y} ${f(bs[2006], Y)} | ${f(bs[2012], Y)}`).join('   ')}`);
  }
  const visiblyDifferent = results.every(r => { const a = side[r.key].cohort[2006]?.[10], b = side[r.key].cohort[2012]?.[10]; return a && b && Math.abs(a.medianGap - b.medianGap) > 25000; });
  console.log(`Check 2006 vs 2012 visibly different (median year-10 gap differs by > $25k in every metro): ${visiblyDifferent ? 'OK' : 'NO'}`);

  // ---- stage 3: lives ----
  let life = null, behaviour = null;
  if (stage >= 4) {
    const groups = {
      'invests none of the surplus': q => q.traits.investShare === 0, 'invests under a quarter': q => q.traits.investShare > 0 && q.traits.investShare < 0.25,
      'invests a quarter to half': q => q.traits.investShare >= 0.25 && q.traits.investShare < 0.5, 'invests half to three quarters': q => q.traits.investShare >= 0.5 && q.traits.investShare < 0.75,
      'invests three quarters or more': q => q.traits.investShare >= 0.75, 'emergency fund under 3 months': q => q.traits.bufferMonths < 3, 'panics in crashes': q => q.traits.panic,
      'never refinances': q => !Number.isFinite(q.traits.refiDrop), 'takes cash out': q => q.traits.cashOut,
    };
    behaviour = { groups: Object.fromEntries(MODES.map(m => { const ps = results.flatMap(r => r.pairs.filter(q => q.mode === m)); return [m, Object.fromEntries(Object.entries(groups).map(([g, f]) => { const xs = ps.filter(f); return [g, { n: xs.length, share: xs.length / ps.length, ahead: Object.fromEntries([10, 30].map(Y => [Y, shareAhead(xs, Y)])), gap: Object.fromEntries([10, 30].map(Y => [Y, gapPct(xs, Y, [0.5]).p50])), distress: xs.length ? xs.filter(distress).length / xs.length : null }]; }))]; })) };
    for (const [g, x] of Object.entries(behaviour.groups.boot)) console.log(`  ${g.padEnd(32)} ${pct(x.share)} of pairs, buyer ahead y10 ${pct(x.ahead[10].share)} y30 ${pct(x.ahead[30].share)}, median gap y30 ${$k(x.gap[30] ?? 0)}`);
  }
  if (stage >= 3) {
    life = { byMetro: {}, pooled: {}, forcedSplit: {}, distressByStartYear: {} };
    for (const r of results) {
      life.byMetro[r.key] = Object.fromEntries(MODES.map(mode => [mode, lifeByMode(r.pairs.filter(q => q.mode === mode))]));
      life.distressByStartYear[r.key] = distressByStartYear(r.pairs.filter(q => q.mode === 'cohort'));
    }
    for (const mode of MODES) { const ps = results.flatMap(r => r.pairs.filter(q => q.mode === mode)); life.pooled[mode] = lifeByMode(ps); life.forcedSplit[mode] = forcedSplit(ps); }
    life.calendar = calendar(results, [1995, 2000, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2015, 2019, 2022, 2025]);
    life.income = incomeCheck(results);
    for (const r of results) { const l = life.byMetro[r.key]; console.log(`  ${r.label.padEnd(14)} buyers forced out by money: cohorts ${pct(l.cohort.buyerDistressSale)} (foreclosed ${pct(l.cohort.buyerForeclosure)}), bootstrap ${pct(l.boot.buyerDistressSale)}, today ${pct(l.today.buyerDistressSale)} | sold to move/split (boot) ${pct(l.boot.buyerSoldToMove + l.boot.buyerSoldOnSplit)} | refinanced (boot) ${pct(l.boot.everRefinanced)} | renters evicted (boot) ${pct(l.boot.renterEvicted)}`); }
    const cal = life.calendar;
    console.log(`  Owner distress by calendar year, exact cohorts (behind on payments / distress sales a year) vs FRED banks 30+ days delinquent:`);
    for (const y of [2005, 2007, 2009, 2010, 2011, 2013, 2019]) console.log(`    ${y}: ${results.map(r => { const c = cal.metros[r.key][y]; return `${r.label} ${c ? `${pct(c.delinquent)} / ${pct(c.distressSalesPerYear)}` : '–'}`; }).join('  ')}  | FRED ${pct(cal.fredBanks30Plus[y])}`);
    for (const r of results) { const c = life.income[r.key]; console.log(`  Income check ${r.label}: buying today needs about $${Math.round(c.buyToday.in2023Dollars / 1000)}k a year (2023 dollars) vs ACS median household $${Math.round(c.acsMedian2023 / 1000)}k (×${c.ratio.toFixed(2)})`); }
  }

  // ---- sweeps ----
  const sweep = { sensitivity: [], blocks: [], seeds: [] };
  if (!args.includes('--no-sweep')) {
    const light = (ov) => pooledShares(runAll(values({ ...overrides, ...ov }), metros, false));
    for (const a of assumedList()) {
      if (!Array.isArray(a.range) || a.range.length < 2 || a.key.startsWith('block')) continue;
      if (typeof a.range[0] !== 'number' && (stage < 3 || a.range[0] === a.range[1] || typeof a.range[0] !== 'string')) continue;
      sweep.sensitivity.push({ key: a.key, value: a.value, range: a.range, lo: light({ [a.key]: a.range[0] }), hi: light({ [a.key]: a.range[1] }) });
    }
    for (const [mn, mx] of [[3, 3], [5, 5], [7, 7], [3, 7], [5, 7], [3, 5]]) sweep.blocks.push({ years: [mn, mx], ...light({ blockYearsMin: mn, blockYearsMax: mx }) });
    sweep.deductionOff = light({ deductionOn: false });
    if (stage >= 3) sweep.layers = LAYERS.map(([name, ov]) => ({ name, ...light(stage >= 4 ? { ...ov, behaviour: 'textbook' } : ov) }));
    if (stage >= 4) {
      sweep.textbook = light({ behaviour: 'textbook' });
      // Credibility checks (audit): the equity history under stress, with drawn behaviour and with nobody / everybody investing the surplus.
      const STRESS = [['as in history', {}], ['US shares 2%/yr worse (real)', { equityHaircut: 0.02 }], ['60/40 shares/Treasuries', { stockShare: 0.6 }], ['both', { equityHaircut: 0.02, stockShare: 0.6 }], ['renter keeps the down payment in a savings account', { downPaymentIn: 'savings' }]];
      sweep.stress = STRESS.map(([name, ov]) => ({ name, drawn: light(ov), invest0: light({ ...ov, bInvestFixed: 0 }), invest1: light({ ...ov, bInvestFixed: 1 }) }));
      sweep.investShare = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(x => ({ x, ...light({ bInvestFixed: x }) }));
      const flip = (key, f) => { const xs = sweep.investShare; for (let i = 1; i < xs.length; i++) { const a = f(xs[i - 1]), b = f(xs[i]); if (a != null && b != null && (a - key) * (b - key) <= 0 && a !== b) return +(xs[i - 1].x + (key - a) / (b - a) * (xs[i].x - xs[i - 1].x)).toFixed(2); } return null; };
      sweep.investFlip = Object.fromEntries(MODES.map(m => [m, Object.fromEntries([10, 30].map(Y => [Y, { medianGap: flip(0, r => r.medianGap[m][Y]), share50: flip(0.5, r => r[m][Y]) }]))]));
      console.log(`investShare flip (median gap crosses 0): ${MODES.map(m => `${m} y10 ${sweep.investFlip[m][10].medianGap ?? 'none'} y30 ${sweep.investFlip[m][30].medianGap ?? 'none'}`).join(' | ')}`);
    }
    for (const sd of [p.seed, p.seed + 1, p.seed + 2]) sweep.seeds.push({ seed: sd, ...light({ seed: sd }) });
    console.log(`Sweeps: ${sweep.sensitivity.length} assumed parameters × 2 ends, ${sweep.blocks.length} block-length settings, ${sweep.seeds.length} seeds.`);
  }

  const summary = {
    run: runId, stage, seed: p.seed, gitCommit, paramHash: paramHash(p), seriesSha: seriesSha(), params: p, assumed: assumedList(),
    data: { coverage: S.coverage, nationalEnd: S.nationalEnd, nationalNotes: S.nationalNotes, csCheck: Object.fromEntries(Object.entries(S.metros).filter(([, m]) => m.csCheck).map(([k, m]) => [k, m.csCheck])) },
    stage1: stage1Check(),
    stage2: { metros, reconcile, packSizes, headline: head, pooled: pooledShares(results), byMetro, priceToRent, side2006vs2012: side, visiblyDifferent, sweep },
    ...(life ? { stage3: life } : {}),
    ...(behaviour ? { stage4: behaviour } : {}),
  };
  fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(summary, null, 1));
  writeReport(dir, summary);
  console.log(`Wrote ${path.relative(repo, dir)}/ summary.json households.json pile.json report.md ticks/{${metros.join(',')}}.json`);
}

if (stage === 1) {
  const s = stage1Check(); printStage1(s);
  const dir = path.join(repo, 'renders/sandbox/rent-vs-buy/stage1'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify({ run: 'stage1', stage: 1, gitCommit, paramHash: paramHash(values()), stage1: s }, null, 1));
  if (!s.allMatch) process.exitCode = 1;
} else if (stage >= 2 && stage <= 4) {
  await stageRun();
} else {
  console.error(`Stage ${stage} is not built in this run (stage 5 comes later).`); process.exitCode = 2;
}
void PARAMS;
