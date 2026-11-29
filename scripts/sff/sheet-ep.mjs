#!/usr/bin/env node
// A contact sheet across every scene of a board that plays 2D takes: four moments a scene, to check a look-wide change.
//   node --import tsx scripts/sff/sheet-ep.mjs <board> <out.jpg> [fractions, default .2,.45,.7,.95]
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const [board, out, fr] = process.argv.slice(2), API = process.env.API ?? 'http://127.0.0.1:5845', fracs = (fr ?? '.2,.45,.7,.95').split(',').map(Number);
const call = async (method, url, body) => { const r = await fetch(`${API}${url}`, { method, headers: { 'content-type': 'application/json', origin: API }, ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(600000) }); const j = await r.json(); if (!r.ok) throw new Error(`${url}: ${r.status} ${JSON.stringify(j).slice(0, 400)}`); return j; };
const motion = await call('GET', `/api/storyboards/${board}/motion`), dir = out.replace(/\.jpg$/, ''), rows = [];
mkdirSync(dir, { recursive: true });
for (const s of motion.scenes) {
  const L = s.seq.length, times = fracs.map(f => +(L * f).toFixed(2)), j = await call('POST', `/api/storyboards/${board}/motion/${encodeURIComponent(s.key)}/frames`, { times, width: 800 }), files = [];
  for (const f of j.frames) { const file = path.join(dir, `${s.scene}-${f.t.toFixed(2)}.jpg`); if (f.jpeg) { writeFileSync(file, Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); files.push(file); } else console.log(s.key, f.t, 'ERROR', f.error); }
  rows.push(files); console.log(s.key, files.length, j.warnings?.length ? JSON.stringify(j.warnings).slice(0, 200) : '');
}
const inputs = rows.flat().flatMap(f => ['-i', f]), n = fracs.length;
const filt = rows.map((r, i) => r.map((_, k) => `[${i * n + k}]`).join('') + `hstack=${n}[r${i}]`).join(';') + ';' + rows.map((_, i) => `[r${i}]`).join('') + `vstack=${rows.length}`;
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', filt, '-q:v', '4', out]);
console.log(out);
