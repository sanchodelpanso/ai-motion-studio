#!/usr/bin/env node
// Render pack (audit 2026-12-13): small per-scene bundles for the renderer, read from a finished run.
//   pack/<metro>-city.json  exact-history city on the calendar, one pair per start month, quarterly frames
//   pack/<metro>-pile.json  the quantized piles (~100 houses) for years 5/10/20/30, every mode
// node scripts/sandbox/rent-vs-buy/pack-scene.mjs <run dir>   (also called at the end of run.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const fromB64 = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer, b.byteOffset, b.byteLength / T.BYTES_PER_ELEMENT); };
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

export function packRun(dir) {
  const out = path.join(dir, 'pack'); fs.mkdirSync(out, { recursive: true });
  const hh = JSON.parse(fs.readFileSync(path.join(dir, 'households.json'), 'utf8'));
  const pile = JSON.parse(fs.readFileSync(path.join(dir, 'pile.json'), 'utf8'));
  const sizes = {};
  for (const f of fs.readdirSync(path.join(dir, 'ticks'))) {
    const tk = JSON.parse(fs.readFileSync(path.join(dir, 'ticks', f), 'utf8')), metro = tk.metro;
    const metroPairs = hh.pairs.filter(q => q.metro === metro), byId = new Map(hh.households.filter(h => h.metro === metro).map(h => [h.id, h]));
    if (tk.calendar) {
      const c = tk.calendar, n = c.months, nh = c.pairs.length * 2, step = 3, frames = Math.ceil(n / step);
      const st = fromB64(c.state, Uint8Array), br = fromB64(c.bright, Uint8Array);
      const qs = new Uint8Array(nh * frames), qb = new Uint8Array(nh * frames);
      for (let h = 0; h < nh; h++) for (let fr = 0; fr < frames; fr++) { const m = Math.min(n - 1, fr * step); qs[h * frames + fr] = st[h * n + m]; qb[h * frames + fr] = br[h * n + m]; }
      const houses = c.pairs.flatMap(k => { const q = metroPairs[k]; return ['buy', 'rent'].map(t => { const x = byId.get(`${q.id}-${t}`); return [q.startDate, t, x.lot[2], x.lot[3]]; }); });
      const body = { metro, label: tk.label, note: 'exact-history city: house 2i = buyer, 2i+1 = renter twin of the pair that started in that month; lot = [row, col] inside its start-year district', stateCodes: tk.stateCodes,
        frames: Array.from({ length: frames }, (_, fr) => tk.history.dates[Math.min(n - 1, fr * step)]), houses, houseFormat: '[startDate, tenure, row, col]',
        state: b64(qs), bright: b64(qb), arrays: 'Uint8Array base64, [house][frame]' };
      const p = path.join(out, `${metro}-city.json`); fs.writeFileSync(p, JSON.stringify(body)); sizes[`${metro}-city.json`] = fs.statSync(p).size;
    }
    const pm = pile.metros[metro], slim = {};
    for (const [mode, ys] of Object.entries(pm)) { slim[mode] = {}; for (const [Y, v] of Object.entries(ys)) slim[mode][Y] = { wealth100: v.wealth100, gap100: v.gap100 }; }
    const p = path.join(out, `${metro}-pile.json`); fs.writeFileSync(p, JSON.stringify({ metro, units: pile.units, piles: slim })); sizes[`${metro}-pile.json`] = fs.statSync(p).size;
  }
  return sizes;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sizes = packRun(path.resolve(process.argv[2]));
  for (const [f, s] of Object.entries(sizes)) console.log(`${f} ${(s / 1e6).toFixed(2)} MB`);
}
