// raw/ → series.json: one aligned monthly table (1975-01 … last month any series has), national + candidate metros,
// every gap and interpolation reported. Run: node scripts/sandbox/rent-vs-buy/data/build.mjs
// Interpolation rules (each reported per series in series.json `notes`):
//  - FHFA quarterly HPI: each quarter's value sits on its middle month; months between are log-linear.
//  - CPI rent: missing months ('.') inside the series are log-linear between neighbours if the hole is ≤ 6 months
//    (1975–86 bimonthly publication in several metros; October 2025, not collected during the federal shutdown).
//    A longer hole is left null and ends the series' usable span.
//  - Weekly mortgage rate: monthly mean of the weeks dated in that month.
// Nothing is spliced across sources. A metro whose rent index stops (Cleveland) is reported, not patched.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = f => fs.readFileSync(path.join(here, 'raw', f), 'utf8');
const manifest = JSON.parse(raw('manifest.json'));

const START = '1975-01';
const months = [];
{ let [y, m] = START.split('-').map(Number); while (y < 2027) { months.push(`${y}-${String(m).padStart(2, '0')}`); if (++m > 12) { m = 1; y++; } } }
const idx = ym => months.indexOf(ym);
const empty = () => new Array(months.length).fill(null);

// Ratio of the bachelor's-and-higher unemployment rate (25+) to the headline rate, monthly; before 1992 (no series)
// the mean ratio of 1992–2026. Scales the metro rate down for the model's above-median-income buyers.
function baRatio() {
  const ba = fillHoles(fred('LNS14027662'), 2).series, u = fillHoles(fred('UNRATE'), 2).series;
  const r = ba.map((v, i) => v != null && u[i] ? v / u[i] : null); const have = r.filter(x => x != null);
  const mean = have.reduce((a, b) => a + b, 0) / have.length;
  let last = mean; return r.map(x => (x == null ? last : (last = x)));
}
function fred(id) {
  const out = empty();
  const rows = raw(`fred_${id}.csv`).trim().split('\n').slice(1);
  const acc = {};
  for (const line of rows) {
    const [d, v] = line.split(',');
    if (v === '.' || v === '' || v === undefined) { acc[d.slice(0, 7)] ||= []; continue; }
    (acc[d.slice(0, 7)] ||= []).push(Number(v));
  }
  for (const [ym, vs] of Object.entries(acc)) { const i = idx(ym); if (i >= 0 && vs.length) out[i] = vs.reduce((a, b) => a + b, 0) / vs.length; }
  return out;
}

// Log-linear fill of holes ≤ maxGap between first and last observation. Returns {series, filled, longHoles}.
function fillHoles(a, maxGap) {
  const s = a.slice(); let filled = 0; const longHoles = [];
  const first = s.findIndex(v => v != null); let last = -1; for (let i = s.length - 1; i >= 0; i--) if (s[i] != null) { last = i; break; }
  if (first < 0) return { series: s, filled, longHoles };
  let prev = first;
  for (let i = first + 1; i <= last; i++) {
    if (s[i] == null) continue;
    const gap = i - prev - 1;
    if (gap > 0) {
      if (gap <= maxGap) { for (let k = 1; k <= gap; k++) s[prev + k] = Math.exp(Math.log(s[prev]) + (Math.log(s[i]) - Math.log(s[prev])) * k / (gap + 1)); filled += gap; }
      else longHoles.push([months[prev + 1], months[i - 1]]);
    }
    prev = i;
  }
  return { series: s, filled, longHoles };
}
const span = a => { const f = a.findIndex(v => v != null); let l = -1; for (let i = a.length - 1; i >= 0; i--) if (a[i] != null) { l = i; break; } return f < 0 ? null : [months[f], months[l]]; };
// Last month of the first unbroken run (a long hole ends the usable span).
const usableSpan = a => { const f = a.findIndex(v => v != null); if (f < 0) return null; let l = f; while (l + 1 < a.length && a[l + 1] != null) l++; return [months[f], months[l]]; };

// ---- national ----
const mort = fred('MORTGAGE30US'), gs10 = fred('GS10'), tb3 = fred('TB3MS');
const cpiRaw = fred('CPIAUCSL'); const cpiF = fillHoles(cpiRaw, 2); const cpi = cpiF.series;
const unrateF = fillHoles(fred('UNRATE'), 2); const unrate = unrateF.series;

// Shiller via datahub: SP500 = monthly mean of daily closes, Dividend = trailing 12-month dividends (annual rate).
const spx = empty(), div = empty();
for (const line of raw('shiller_sp500_datahub.csv').trim().split('\n').slice(1)) {
  const c = line.split(','); const i = idx(c[0].slice(0, 7)); if (i < 0) continue;
  spx[i] = c[1] === '' ? null : Number(c[1]); div[i] = c[2] === '' ? null : Number(c[2]);
}
// Monthly total-return factor for month i (from i-1 to i). Needs price both months and the dividend in month i.
const spxTR = empty();
for (let i = 1; i < months.length; i++) if (spx[i] != null && spx[i - 1] != null && div[i] != null) spxTR[i] = (spx[i] + div[i] / 12) / spx[i - 1];
// 10-year Treasury total return approximated from the yield (coupon + duration × yield change). ASSUMED duration 7.5.
const bondTR = empty();
for (let i = 1; i < months.length; i++) if (gs10[i] != null && gs10[i - 1] != null) bondTR[i] = 1 + gs10[i - 1] / 1200 - 7.5 * (gs10[i] - gs10[i - 1]) / 100;

// ---- FHFA metro HPI (all-transactions, quarterly, NSA) ----
const fhfaRows = raw('fhfa_hpi_at_metro.csv').trim().split('\n').map(l => { const m = l.match(/^"([^"]*)",(\d+),(\d+),(\d),([^,]*),/); return m && { name: m[1], cbsa: m[2], y: +m[3], q: +m[4], v: m[5] === '-' ? null : +m[5] }; }).filter(Boolean);
function fhfa(cbsa) {
  const a = empty(); let name = null;
  for (const r of fhfaRows) if (r.cbsa === cbsa && r.v != null) { name = r.name; const i = idx(`${r.y}-${String(r.q * 3 - 1).padStart(2, '0')}`); if (i >= 0) a[i] = r.v; }
  const f = fillHoles(a, 2); return { name, series: f.series, longHoles: f.longHoles };
}

// ---- LAUS (BLS API) ----
const laus = JSON.parse(raw('bls_laus.json'));
function lausSeries(id) {
  const a = empty();
  for (const d of laus.series[id] || []) { if (!/^M(0[1-9]|1[0-2])$/.test(d.period)) continue; const i = idx(`${d.year}-${d.period.slice(1)}`); if (i >= 0 && d.value !== '-') a[i] = Number(d.value); }
  return fillHoles(a, 2).series; // October 2025 was not collected (shutdown)
}

// ---- Zillow (anchor levels) ----
function zillow(file, region) {
  const lines = raw(file).trim().split('\n'); const head = lines[0].split(',');
  const line = lines.find(l => l.includes(`"${region}"`)); if (!line) return null;
  const c = line.match(/("[^"]*"|[^,]*)(,|$)/g).map(s => s.replace(/,$/, '').replace(/"/g, ''));
  const out = {}; for (let k = 5; k < head.length; k++) if (c[k] !== '') out[head[k].slice(0, 7)] = Number(c[k]);
  return out;
}
const annualMean = (obj, y) => { const v = Object.entries(obj || {}).filter(([k]) => k.startsWith(`${y}-`)).map(([, v]) => v); return v.length === 12 ? v.reduce((a, b) => a + b, 0) / 12 : null; };

// ---- ACS 2023 1-year (table-based summary file) ----
function acs(table) {
  const lines = raw(`acs1y2023_${table}.dat`).trim().split('\n'); const head = lines[0].split('|'); const by = {};
  for (const l of lines.slice(1)) { const c = l.split('|'); const m = c[0].match(/^310M[0-9]00US(\d{5})$/); if (m) by[m[1]] = Object.fromEntries(head.map((h, k) => [h, Number(c[k])])); }
  return by;
}
// Divorce in the past 12 months is published only down to states in the 1-year file: keyed by state FIPS, 'US' = nation.
function acsState(table) {
  const lines = raw(`acs1y2023_${table}.dat`).trim().split('\n'); const head = lines[0].split('|'); const by = {};
  for (const l of lines.slice(1)) { const c = l.split('|'); const m = c[0].match(/^0400000US(\d{2})$/) || (c[0] === '0100000US' && ['', 'US']); if (m) by[m[1]] = Object.fromEntries(head.map((h, k) => [h, Number(c[k])])); }
  return by;
}
const divorced = acsState('b12503'), marital = acsState('b12001');
const divorceRate = st => { const d = divorced[st], m = marital[st]; return { st, women: d.B12503_E010 / (m.B12001_E013 + d.B12503_E010), men: d.B12503_E005 / (m.B12001_E004 + d.B12503_E005) }; };
const STATE_OF = { sf: '06', dallas: '48', detroit: '26', houston: '48', chicago: '17', cleveland: '39', austin: '48' };
const tax = acs('b25103'), val = acs('b25077'), units = acs('b25024'), built = acs('b25034'), tenureAge = acs('b25007'), income = acs('b19013');

// ---- CPS 2023 geographic mobility, table 1 (persons, past year), by age ----
// Columns: total, nonmovers, movers, within US, same state, same county, different county same state,
// total different county, total different state, …  Read with the system unzip (no xlsx dependency).
function cpsMobility() {
  const f = path.join(here, 'raw', 'cps2023_mig01.xlsx');
  const xml = name => execFileSync('unzip', ['-p', f, name]).toString();
  const unesc = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const strs = [...xml('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => unesc(m[1]));
  const rows = [...xml('xl/worksheets/sheet1.xml').matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map(m =>
    [...m[1].matchAll(/<c r="[A-Z]+\d+"([^>]*)>(?:<f>[\s\S]*?<\/f>)?<v>([^<]*)<\/v><\/c>/g)].map(c => c[1].includes('t="s"') ? strs[Number(c[2])] : Number(c[2])));
  const out = {};
  for (const r of rows) {
    const label = String(r[0] || '').trim(); const m = label.match(/^\.(\d+) to (\d+) years$|^\.(75)\+ years$/);
    if (!m || out[label]) continue;
    const lo = Number(m[1] ?? m[3]), hi = Number(m[2] ?? 120);
    const n = r.slice(1).map(Number);
    out[label] = { lo, hi, total: n[0], diffCounty: n[7], diffState: n[8], rateDiffCounty: +(n[7] / n[0]).toFixed(4), rateDiffState: +(n[8] / n[0]).toFixed(4) };
  }
  return Object.values(out);
}
const mobility = cpsMobility();

// ---- candidate metros ----
const CANDIDATES = {
  sf:        { label: 'San Francisco', fhfa: '41884', cbsa: '41860', rent: 'CUURA422SEHA', zillow: 'San Francisco, CA', cs: 'SFXRSA' },
  dallas:    { label: 'Dallas',        fhfa: '19124', cbsa: '19100', rent: 'CUURA316SEHA', zillow: 'Dallas, TX', cs: 'DAXRSA' },
  detroit:   { label: 'Detroit',       fhfa: '19804', cbsa: '19820', rent: 'CUURA208SEHA', zillow: 'Detroit, MI', cs: 'DEXRSA' },
  houston:   { label: 'Houston',       fhfa: '26420', cbsa: '26420', rent: 'CUURA318SEHA', zillow: 'Houston, TX', cs: null },
  chicago:   { label: 'Chicago',       fhfa: '16984', cbsa: '16980', rent: 'CUURA207SEHA', zillow: 'Chicago, IL', cs: 'CHXRSA' },
  cleveland: { label: 'Cleveland',     fhfa: '17410', cbsa: '17410', rent: 'CUURA210SEHA', zillow: 'Cleveland, OH', cs: 'CEXRSA' },
  austin:    { label: 'Austin',        fhfa: '12420', cbsa: '12420', rent: null, rentSubstitute: 'CUUR0300SEHA', zillow: 'Austin, TX', cs: null },
};
const lausIds = { sf: 'LAUMT064186000000003', cleveland: 'LAUMT391741000000003', austin: 'LAUMT481242000000003', dallas: 'LAUMT481910000000003', detroit: 'LAUMT261982000000003', houston: 'LAUMT482642000000003', chicago: 'LAUMT171698000000003' };

const zhvi = Object.fromEntries(Object.entries(CANDIDATES).map(([k, c]) => [k, zillow('zillow_zhvi_sfr_mid.csv', c.zillow)]));
const zori = Object.fromEntries(Object.entries(CANDIDATES).map(([k, c]) => [k, zillow('zillow_zori_sfr.csv', c.zillow)]));

// National series' usable end: the last month every national series has (S&P dividends lag the most).
const nationalSpans = { mort: usableSpan(mort), gs10: usableSpan(gs10), tb3: usableSpan(tb3), cpi: usableSpan(cpi), unrate: usableSpan(unrate), spxTR: usableSpan(spxTR.map((v, i) => i === 0 ? 1 : v)) };
const natEnd = Math.min(...Object.values(nationalSpans).map(s => idx(s[1])));

const metros = {}; const coverage = [];
for (const [key, c] of Object.entries(CANDIDATES)) {
  const h = fhfa(c.fhfa);
  const rentId = c.rent || c.rentSubstitute;
  const rf = fillHoles(fred(rentId), 6);
  const rentRawSpan = span(fred(rentId));
  const un = lausSeries(lausIds[key]);
  const cs = c.cs ? fred(c.cs) : null;
  const hS = usableSpan(h.series), rS = usableSpan(rf.series), uS = usableSpan(un);
  const winStart = Math.max(idx(hS[0]), idx(rS[0]), idx(nationalSpans.mort[0]));
  const winEnd = Math.min(idx(hS[1]), idx(rS[1]), natEnd);
  const winStartU = Math.max(winStart, idx(uS[0]));
  const full30 = Math.max(0, winEnd - 360 - winStart + 1);
  const anchorYears = {}; for (let y = 2015; y <= 2025; y++) { const p = annualMean(zhvi[key], y), r = annualMean(zori[key], y); if (p && r) anchorYears[y] = { zhvi: Math.round(p), zori: Math.round(r) }; }
  const t = tax[c.cbsa], v = val[c.cbsa], u = units[c.cbsa], b = built[c.cbsa];
  const notes = [];
  if (!c.rent) notes.push(`No metro rent index: only the South region series ${c.rentSubstitute} covers it (substitute, not used for "all").`);
  if (rf.longHoles.length) notes.push(`Rent index holes > 6 months: ${rf.longHoles.map(x => x.join('…')).join(', ')}`);
  if (rentRawSpan && rentRawSpan[1] < '2026-01') notes.push(`Rent index ends ${rentRawSpan[1]} (area dropped in BLS's 2018 CPI geography revision).`);
  if (h.name && h.name.includes('MSAD')) notes.push(`FHFA publishes this metro only by division: price index is "${h.name}"; rent, unemployment, ACS and Zillow are the whole MSA.`);
  if (uS && uS[0] > '1990-01') notes.push(`LAUS for this metro delineation starts ${uS[0]}.`);
  metros[key] = {
    label: c.label, complete: !!c.rent && !rf.longHoles.length && rS[1] >= '2026-01',
    ids: { fhfa: `FHFA HPI_AT_metro CBSA ${c.fhfa} (${h.name})`, rent: rentId, laus: lausIds[key], caseShiller: c.cs, acsCbsa: c.cbsa, zillow: c.zillow },
    hpi: h.series, rent: rf.series, unemp: un, cs,
    rentFilledMonths: rf.filled, window: [months[winStart], months[winEnd]], windowWithMetroUnemp: [months[winStartU], months[winEnd]],
    anchors: anchorYears,
    propTaxRate: t && v ? +(t.B25103_E001 / v.B25077_E001).toFixed(5) : null,
    divorceRate: { state: divorceRate(STATE_OF[key]), national: divorceRate('US'), source: 'ACS 2023 1-year: divorced in the past 12 months (B12503) / (now married (B12001) + divorced in the past 12 months); state level, the 1-year file has no metro rows for B12503' },
    renterAges: tenureAge[c.cbsa] ? { '25-34': tenureAge[c.cbsa].B25007_E014, '35-44': tenureAge[c.cbsa].B25007_E015, source: 'ACS 2023 1-year B25007, renter-occupied householders' } : null,
    medianHouseholdIncome2023: income[c.cbsa]?.B19013_E001 ?? null,
    acs: t && v ? { medianTaxes: t.B25103_E001, medianValue: v.B25077_E001 } : null,
    character: u && b ? {
      shareDetached: +(u.B25024_E002 / u.B25024_E001).toFixed(3),
      shareApartments5plus: +((u.B25024_E006 + u.B25024_E007 + u.B25024_E008 + u.B25024_E009) / u.B25024_E001).toFixed(3),
      shareTall20plus: +((u.B25024_E008 + u.B25024_E009) / u.B25024_E001).toFixed(3),
      shareBuilt2000on: +((b.B25034_E002 + b.B25034_E003 + b.B25034_E004) / b.B25034_E001).toFixed(3),
      housingUnits: u.B25024_E001,
    } : null,
    notes,
  };
  coverage.push({ metro: c.label, key, hpiStart: hS[0], hpiEnd: hS[1], rentSeries: rentId + (c.rent ? '' : ' (South region)'), rentStart: rentRawSpan[0], rentEnd: rentRawSpan[1], rentMonthlyFrom: monthlyFrom(fred(rentId)), unempStart: uS ? uS[0] : null, caseShillerStart: cs ? span(cs)[0] : null, window: `${months[winStart]} … ${months[winEnd]}`, windowWithMetroUnemp: `${months[winStartU]} … ${months[winEnd]}`, fullCohortStarts: full30, notes });
}
function monthlyFrom(a) { // first month after which every month has a published value up to the last observation (holes ≤ 1 tolerated)
  const sp = span(a); if (!sp) return null; let last = idx(sp[1]); let i = last;
  while (i > 0 && (a[i - 1] != null || (a[i - 2] != null && i - 2 > 0 && months[i - 1] === '2025-10'))) i--;
  return months[i];
}

const out = {
  built: 'build.mjs', start: START, months,
  national: { baUnempRatio: baRatio(), mort, gs10, tb3, cpi, unrate, spx, spxDiv: div, spxTR, bondTR, uempMeanWeeks: fillHoles(fred('UEMPMEAN'), 2).series, mortgageDelinquencyBanks: fred('DRSFRMACBS') },
  mobility,
  nationalSpans, nationalEnd: months[natEnd],
  nationalNotes: [`CPI-U holes filled: ${cpiF.filled} (${cpiF.longHoles.length} long); UNRATE holes filled: ${unrateF.filled}.`, 'S&P total return ends where Shiller dividends end.', 'Unemployment before 1990: national UNRATE (no metro LAUS).'],
  metros, coverage,
  sources: Object.fromEntries(Object.entries(manifest).map(([k, v]) => [k, { url: v.url, fetched: v.fetched, sha256: v.sha256.slice(0, 16) }])),
};
fs.writeFileSync(path.join(here, 'series.json'), JSON.stringify(out));

// Print the coverage table.
console.log('National usable spans:', JSON.stringify(nationalSpans), '→ common end', months[natEnd]);
console.log('| Metro | House prices (FHFA) | Rent index | Rent monthly from | Unemployment (LAUS) | Usable window (price+rent+rates+shares) | Full 30-yr cohort starts |');
for (const r of coverage) console.log(`| ${r.metro} | ${r.hpiStart} … ${r.hpiEnd} | ${r.rentSeries} ${r.rentStart} … ${r.rentEnd} | ${r.rentMonthlyFrom} | ${r.unempStart} | ${r.window} | ${r.fullCohortStarts} |`);
for (const r of coverage) for (const n of r.notes) console.log(`  ${r.metro}: ${n}`);
for (const [k, m] of Object.entries(metros)) console.log(k, 'anchors 2019', JSON.stringify(m.anchors[2019]), 'propTax', m.propTaxRate, JSON.stringify(m.character));
// Case-Shiller cross-check: correlation of 12-month log changes, FHFA vs Case-Shiller, where both exist.
for (const [k, m] of Object.entries(metros)) {
  if (!m.cs) continue; const xs = [], ys = [];
  for (let i = 12; i < months.length; i++) if (m.hpi[i] && m.hpi[i - 12] && m.cs[i] && m.cs[i - 12]) { xs.push(Math.log(m.hpi[i] / m.hpi[i - 12])); ys.push(Math.log(m.cs[i] / m.cs[i - 12])); }
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, j) => { sxy += (x - mx) * (ys[j] - my); sxx += (x - mx) ** 2; syy += (ys[j] - my) ** 2; });
  m.csCheck = { n: xs.length, corr12m: +(sxy / Math.sqrt(sxx * syy)).toFixed(3), meanFhfa: +mx.toFixed(4), meanCs: +my.toFixed(4) };
  console.log(`Case-Shiller check ${k}: n=${xs.length} corr(12m log change)=${m.csCheck.corr12m} mean FHFA ${mx.toFixed(4)} vs CS ${my.toFixed(4)}`);
}
fs.writeFileSync(path.join(here, 'series.json'), JSON.stringify(out));
// BLS check: FRED A-code mirror equals BLS S-code series.
const chk = JSON.parse(raw('bls_cpi_check.json')); const map = { CUURS49BSEHA: 'CUURA422SEHA', CUURS37ASEHA: 'CUURA316SEHA', CUURS23BSEHA: 'CUURA208SEHA', CUURS37BSEHA: 'CUURA318SEHA', CUURS23ASEHA: 'CUURA207SEHA', CUUR0300SEHA: 'CUUR0300SEHA' };
for (const s of chk.Results.series) { const f = fred(map[s.seriesID]); let n = 0, bad = 0; for (const d of s.data) { const i = idx(`${d.year}-${d.period.slice(1)}`); if (i < 0 || d.value === '-' || f[i] == null) continue; n++; if (Math.abs(f[i] - Number(d.value)) > 0.0015) bad++; } console.log(`BLS ${s.seriesID} vs FRED ${map[s.seriesID]}: ${n} months compared, ${bad} differ`); }
