// The runs the sliders show (scene "Three thousand worlds"): for the first runs of the Monte Carlo, their real numbers
// (truck range, breaking point, all 76 as 0-100) and who held every region on a few dates, read from scenes/textures/m41-wars.png
// (viz/wars.py: a row a run, a column region + regions × date, grey = side × 50). Writes video/roll-data.js.
//   node scripts/sandbox/moscow1941/video/roll-data.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
const HERE = import.meta.dirname, ROOT = path.resolve(HERE, '../../../..');
const png = readFileSync(path.join(ROOT, 'scenes/textures/m41-wars.png')); let p = 8, W = 0, H = 0; const idat = [];
while (p < png.length) { const n = png.readUInt32BE(p), k = png.toString('latin1', p + 4, p + 8), d = png.subarray(p + 8, p + 8 + n); if (k === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); } if (k === 'IDAT') idat.push(d); p += 12 + n; }
const raw = inflateSync(Buffer.concat(idat)), row = r => raw.subarray(r * (W + 1) + 1, (r + 1) * (W + 1));
const WARS = JSON.parse(readFileSync(path.join(HERE, 'wars-data.js'), 'utf8').slice(13, -2)), N = WARS.regions, DATES = WARS.dates, STEP = WARS.step;
const runs = readFileSync(path.join(ROOT, 'renders/sandbox/moscow1941/full/runs.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)).sort((a, b) => a.seed - b.seed);
const keys = WARS.keys, lo = Object.fromEntries(keys.map(k => [k, Math.min(...runs.map(r => r.p[k]))])), hi = Object.fromEntries(keys.map(k => [k, Math.max(...runs.map(r => r.p[k]))]));
const WK = [72, 104, 136];                                               // 8 Nov 1942, 20 Jun 1943, 31 Jan 1944
const ownAt = (r, wk) => { const b = row(r.seed - 1), d = wk / STEP; return Array.from({ length: N }, (_, i) => Math.round(b[i + N * d] / 50)); };
// the order the film shows them: one that holds, one that breaks, then six more that look most unlike each other and the first two
// on 8 Nov 1942 (greedy: each next run is the one farthest from all already shown), so every roll visibly changes the map;
// kept and dropped runs alternate, three of each, so the roll does not suggest that most wars collapse
const first = [5, 8].map(seed => runs[seed - 1]), shown = first.map(r => ownAt(r, 72)), pick = [...first];
const pool = runs.filter(r => r.seed <= H && !first.includes(r)).map(r => ({ r, o: ownAt(r, 72) }));
while (pick.length < 8) { const kept = pick.length % 2 === 0; let best = null, bd = -1; for (const c of pool) { if (pick.includes(c.r) || (WARS.cause[c.r.seed - 1] === '0') !== kept) continue; const d = Math.min(...shown.map(o => o.reduce((s, v, i) => s + (v !== c.o[i]), 0))); if (d > bd) { bd = d; best = c; } } pick.push(best.r); shown.push(best.o); console.log('pick', best.r.seed, 'differs in', bd, 'regions'); }
const out = pick.map(r => ({ seed: r.seed, cause: WARS.cause[r.seed - 1], truck: Math.round(r.p.truck_range), breaking: +r.p.breaking.toFixed(2), sl: keys.map(k => Math.round(100 * (r.p[k] - lo[k]) / ((hi[k] - lo[k]) || 1))),
  own: WK.map(wk => { const b = row(r.seed - 1), d = wk / STEP; return Array.from({ length: N }, (_, i) => Math.round(b[i + N * d] / 50)).join(''); }), why: r.why, end: r.historical.end, broke: r.historical.ussr_end }));
const prior = readFileSync(path.join(HERE, '../data/inputs/params_prior.csv'), 'utf8').trim().split('\n').slice(1).map(l => l.split(',')), group = Object.fromEntries(prior.map(r => [r[0], r[5]]));
const BANK = { combat: 0, command: 0, logistics: 1, manpower: 2, economy: 2 }, bank = keys.map(k => BANK[group[k]] ?? 3);   // COMBAT · SUPPLY · MEN & FACTORIES · POLITICS
writeFileSync(path.join(HERE, 'roll-data.js'), `const ROLL = ${JSON.stringify({ wk: WK, banks: ['COMBAT', 'SUPPLY', 'MEN & FACTORIES', 'POLITICS'], bank, runs: out })};\n`);
console.log('banks', [0, 1, 2, 3].map(b => bank.filter(x => x === b).length));
for (const r of out) console.log(r.seed, r.cause, r.truck, r.breaking, r.why.join(','), r.end, r.broke, r.own[0].replace(/0/g, '.'));
