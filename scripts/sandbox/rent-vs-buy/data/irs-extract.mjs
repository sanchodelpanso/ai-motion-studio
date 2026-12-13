// Standard deduction (married filing jointly) and SALT cap by tax year, read from the IRS's own prior-year forms.
// Run by hand once: node scripts/sandbox/rent-vs-buy/data/irs-extract.mjs   → data/tax-history.json
// Needs pdftotext (poppler) and, for the scanned forms of 1975–1990, the macOS Vision OCR helper in tools/ocr.swift
// (compiled on first use with swiftc). Each year records the URL and the sentence the figure was read from.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, 'raw', 'irs'); fs.mkdirSync(dir, { recursive: true });
const ocrBin = path.join(dir, 'ocr');
const P = 'https://www.irs.gov/pub/irs-prior/';

// Where each year's MFJ amount is printed. 1975–76: percentage deduction; the cap applies above $16,250 / $17,500 AGI
// (every household here is above that), so the cap is the amount used. 1977–86: zero bracket amount (Schedule A&B).
const PLAN = [
  [1975, 'f1040--1975.pdf', 'ocr', /2 or 5 is checked, enter 16% of line 15 but not more than \$(\d,\d{3})/],
  [1976, 'f1040--1976.pdf', 'ocr', /If you checked 2 or 5, enter the greater of \$2,100 OR 16% of line 43\W+but not more than \$(\d,\d{3})/],
  ...[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986].map(y => [y, `f1040sab--${y}.pdf`, 'ocr', /box 2 or 5, (?:enter|write) \$(\d,\d{3})|2 or 5, (?:enter|write) \$(\d,\d{3})/]),
  [1987, 'f1040--1987.pdf', 'ocr', /Married filing jointly or Qualifying widow\(er\), enter \$(\d,\d{3})/],
  // The chart lists single, joint, separate, head of household; the OCR reading order varies, so the joint amount is
  // read as the figure between that year's single and separate amounts, or after the single amount and the labels.
  [1988, 'i1040--1988.pdf', 'ocr', /Standard Deduction Chart for Most People[\s\S]{0,300}?Head of household \$(\d,\d{3}) \$2,500/],
  [1989, 'i1040--1989.pdf', 'ocr', /Standard Deduction Chart for Most People[\s\S]{0,400}?\$3,100\W{1,4}\$(\d,\d{3})\W{1,4}\$2,600/],
  [1990, 'i1040--1990.pdf', 'ocr', /Standard Deduction Chart for Most People[\s\S]{0,400}?\$3,250\W{1,4}\$(\d,\d{3})\W{1,4}\$2,725/],
  ...Array.from({ length: 10 }, (_, i) => [1991 + i, `f1040--${1991 + i}.pdf`, 'text', /[Mm]arried filing jointly or Qualifying widow\(er\)\W{0,4}\$ ?(\d{1,2},\d{3})/]),
  ...Array.from({ length: 21 }, (_, i) => [2001 + i, `f1040--${2001 + i}.pdf`, 'text', /jointly or (?:Qualifying )?widow\(er\),? ?\$ ?(\d{1,2},\d{3})/]).filter(([y]) => y !== 2010),
  [2010, 'i1040--2010.pdf', 'text', /Married filing jointly or qualifying widow\(er\)\W{0,4}\$(\d{1,2},\d{3})/],
  ...[2022, 2023, 2024, 2025].map(y => [y, `f1040--${y}.pdf`, 'text', /Married filing jointly or Qualifying surviving spouse, \$(\d{2},\d{3})/]),
  [2026, 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf', 'text', /taxable years beginning in 2026, the standard deduction amounts[\s\S]{0,200}?Joint Returns and Surviving Spouses \(§ 1\(j\)\(2\)\(A\)\) \$(\d{2},\d{3})/],
];
const SALT = [
  [2018, 'f1040sa--2018.pdf', /smaller of line 5d or \$(\d{2},\d{3})/],
  [2025, 'f1040sa--2025.pdf', /smaller of line 5d or \$(\d{2},\d{3})/],
];

async function download(fileOrUrl) {
  const url = fileOrUrl.startsWith('http') ? fileOrUrl : P + fileOrUrl;
  const f = path.join(dir, path.basename(url));
  if (!fs.existsSync(f)) { const r = await fetch(url); if (!r.ok) throw new Error(`${url} HTTP ${r.status}`); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
  return { url, f };
}
function text(f, method, scale = '4') {
  if (method === 'text') return execFileSync('pdftotext', ['-raw', f, '-'], { maxBuffer: 1 << 28 }).toString();
  if (!fs.existsSync(ocrBin)) execFileSync('swiftc', ['-O', path.join(here, 'tools', 'ocr.swift'), '-o', ocrBin]);
  const cache = `${f}.ocr${scale}.txt`;
  if (!fs.existsSync(cache)) fs.writeFileSync(cache, execFileSync(ocrBin, [f, scale], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }));
  return fs.readFileSync(cache, 'utf8');
}
const flat = s => s.replace(/[—–]/g, '—').replace(/\s+/g, ' ');

const out = { note: 'Federal standard deduction, married filing jointly, and the SALT cap, as printed on IRS forms. 1975–76 = percentage-deduction cap; 1977–86 = zero bracket amount.', standardDeductionMFJ: {}, saltCap: {} };
const fails = [];
for (const [year, file, method, re] of PLAN) {
  try {
    const { url, f } = await download(file); let m = null;
    for (const scale of method === 'ocr' ? ['3', '4', '5'] : [null]) { m = flat(text(f, method, scale)).match(re); if (m) break; }
    if (!m) throw new Error('pattern not found');
    const v = Number((m[1] || m[2]).replace(',', ''));
    out.standardDeductionMFJ[year] = { value: v, url, quote: m[0].slice(-160) };
    console.log(year, v);
  } catch (e) { fails.push(`${year}: ${e.message}`); console.log(year, 'FAIL', e.message); }
}
for (const [year, file, re] of SALT) {
  const { url, f } = await download(file); const m = flat(text(f, 'text')).match(re);
  if (m) out.saltCap[year] = { value: Number(m[1].replace(',', '')), url, quote: m[0], appliesFrom: year };
}
out.saltCapNote = 'No cap before 2018. $10,000 for 2018–2024 (Schedule A 2018 line 5e); $40,000 from 2025 (Schedule A 2025 line 5e; the 2025 law phases it down for incomes above $500k, not modelled).';
fs.writeFileSync(path.join(here, 'tax-history.json'), JSON.stringify(out, null, 1));
if (fails.length) { console.log('missing:', fails.join('; ')); process.exitCode = 1; }
