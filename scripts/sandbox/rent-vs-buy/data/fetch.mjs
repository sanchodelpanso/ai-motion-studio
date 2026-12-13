// Downloads every raw series once into data/raw/, untouched, and writes raw/manifest.json
// (URL, fetch date, bytes, sha256). Run by hand: node scripts/sandbox/rent-vs-buy/data/fetch.mjs [--force]
// All sources are keyless. BLS's own flat files (download.bls.gov) refuse scripts without a contact e-mail in the
// User-Agent, so BLS CPI series come through FRED's mirror (checked equal to the BLS API, see SOURCES.md) and LAUS
// comes from the BLS public API v1 (keyless, 25 queries a day, 10 years a query).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = path.join(here, 'raw');
fs.mkdirSync(raw, { recursive: true });
const force = process.argv.includes('--force');
const manifestPath = path.join(raw, 'manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

// FRED ids (fredgraph.csv needs no key). Do not send a browser User-Agent: FRED's bot screen blocks it.
export const FRED = [
  'MORTGAGE30US', 'GS10', 'TB3MS', 'CPIAUCSL', 'UNRATE',
  'UEMPMEAN',   // average weeks unemployed (stage 3: job-finding rate)
  'LNS14027662', // unemployment rate, bachelor's degree and higher, 25+ (prime-borrower layoff scaling)
  'DRSFRMACBS', // delinquency rate, single-family residential mortgages, all commercial banks (stage 3 check)
  // CPI-U rent of primary residence, not seasonally adjusted. FRED's legacy A-codes = BLS S-codes.
  'CUURA422SEHA', // San Francisco-Oakland-Hayward  (BLS CUURS49BSEHA)
  'CUURA316SEHA', // Dallas-Fort Worth-Arlington    (BLS CUURS37ASEHA)
  'CUURA208SEHA', // Detroit-Warren-Dearborn        (BLS CUURS23BSEHA)
  'CUURA318SEHA', // Houston-The Woodlands-Sugar Land (BLS CUURS37BSEHA)
  'CUURA207SEHA', // Chicago-Naperville-Elgin       (BLS CUURS23ASEHA)
  'CUURA210SEHA', // Cleveland-Akron, discontinued 2017-12
  'CUUR0300SEHA', // South region (the only rent index covering Austin)
  'CUUR0200SEHA', // Midwest region (would cover Cleveland after 2017; not spliced)
  // S&P/Case-Shiller metro indexes, cross-check only.
  'SFXRSA', 'DAXRSA', 'DEXRSA', 'CEXRSA', 'CHXRSA',
];

// LAUS metro unemployment rate (not seasonally adjusted), BLS ids LAUMT + state + CBSA + 00000003.
export const LAUS = {
  sf: 'LAUMT064186000000003', cleveland: 'LAUMT391741000000003', austin: 'LAUMT481242000000003',
  dallas: 'LAUMT481910000000003', detroit: 'LAUMT261982000000003', houston: 'LAUMT482642000000003',
  chicago: 'LAUMT171698000000003',
};

const FILES = [
  ['fhfa_hpi_at_metro.csv', 'https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_metro.csv'],
  // Shiller's monthly S&P data (price, dividend, CPI) as kept current by datahub.io (core/s-and-p-500, ODC-PDDL).
  ['shiller_sp500_datahub.csv', 'https://datahub.io/core/s-and-p-500/r/data.csv'],
  ['zillow_zhvi_sfr_mid.csv', 'https://files.zillowstatic.com/research/public_csvs/zhvi/Metro_zhvi_uc_sfr_tier_0.33_0.67_sm_sa_month.csv'],
  ['zillow_zori_sfr.csv', 'https://files.zillowstatic.com/research/public_csvs/zori/Metro_zori_uc_sfr_sm_month.csv'],
  ['cps2023_mig01.xlsx', 'https://www2.census.gov/programs-surveys/demo/tables/geographic-mobility/2023/cps-2023/mig_01_2023_1yr.xlsx'],
  ...['b25103', 'b25077', 'b25024', 'b25034', 'b25007', 'b19013', 'b12503', 'b12001'].map(t => [`acs1y2023_${t}.dat`,
    `https://www2.census.gov/programs-surveys/acs/summary_file/2023/table-based-SF/data/1YRData/acsdt1y2023-${t}.dat`]),
  ...FRED.map(id => [`fred_${id}.csv`, `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`]),
];

async function get(url, init) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { ...init, signal: AbortSignal.timeout(90_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { if (i === 2) throw e; await new Promise(res => setTimeout(res, 2000 * (i + 1))); }
  }
}

function record(name, url, buf, note) {
  fs.writeFileSync(path.join(raw, name), buf);
  manifest[name] = { url, fetched: new Date().toISOString().slice(0, 10), bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'), ...(note ? { note } : {}) };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
}

const failures = [];
for (const [name, url] of FILES) {
  if (!force && fs.existsSync(path.join(raw, name))) { console.log('have', name); continue; }
  try {
    const buf = await get(url);
    if (name.startsWith('fred_') && !buf.slice(0, 40).toString().startsWith('observation_date')) throw new Error('not a FRED csv (id unknown?)');
    record(name, url, buf);
    console.log('got ', name, buf.length);
  } catch (e) { failures.push(`${name}: ${e.message}`); console.log('FAIL', name, e.message); }
}

// BLS API v1: one query per decade for all LAUS ids, plus one query checking FRED's CPI mirror against BLS ids.
const blsName = 'bls_laus.json';
if (force || !fs.existsSync(path.join(raw, blsName))) {
  const out = { series: {} };
  try {
    for (const [a, b] of [[1990, 1999], [2000, 2009], [2010, 2019], [2020, 2026]]) {
      const body = JSON.stringify({ seriesid: Object.values(LAUS), startyear: String(a), endyear: String(b) });
      const j = JSON.parse((await get('https://api.bls.gov/publicAPI/v1/timeseries/data/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })).toString());
      if (j.status !== 'REQUEST_SUCCEEDED') throw new Error(`BLS ${j.status} ${JSON.stringify(j.message)}`);
      for (const s of j.Results.series) (out.series[s.seriesID] ||= []).push(...s.data);
      out[`messages_${a}`] = j.message;
    }
    record(blsName, 'https://api.bls.gov/publicAPI/v1/timeseries/data/ (POST, LAUS ids, 1990-2026)', Buffer.from(JSON.stringify(out)));
    console.log('got ', blsName);
  } catch (e) { failures.push(`${blsName}: ${e.message}`); console.log('FAIL', blsName, e.message); }
}
const chkName = 'bls_cpi_check.json';
if (force || !fs.existsSync(path.join(raw, chkName))) {
  try {
    const ids = ['CUURS49BSEHA', 'CUURS37ASEHA', 'CUURS23BSEHA', 'CUURS37BSEHA', 'CUURS23ASEHA', 'CUUR0300SEHA'];
    const body = JSON.stringify({ seriesid: ids, startyear: '2016', endyear: '2025' });
    const buf = await get('https://api.bls.gov/publicAPI/v1/timeseries/data/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    record(chkName, 'https://api.bls.gov/publicAPI/v1/timeseries/data/ (POST, CPI S-codes, 2016-2025)', buf);
    console.log('got ', chkName);
  } catch (e) { failures.push(`${chkName}: ${e.message}`); console.log('FAIL', chkName, e.message); }
}

if (failures.length) { console.log('\nFailures:\n ' + failures.join('\n ')); process.exitCode = 1; }
else console.log('\nall raw files present in', raw);
