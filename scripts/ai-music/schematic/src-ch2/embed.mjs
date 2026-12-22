import { readFileSync, writeFileSync } from 'node:fs';
const fb = readFileSync('f44.bin'); const F = new Float32Array(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.length));
const { pk } = JSON.parse(readFileSync('meta.json', 'utf8'));
const q = v => Math.max(-127, Math.min(127, Math.round(v / pk * 127)));
const full = (a, b) => { const i0 = Math.round(a * 44100), n = Math.round((b - a) * 44100); const s = Int8Array.from({ length: n }, (_, i) => q(F[i0 + i])); return `{ i0: ${i0}, s: '${Buffer.from(s.buffer).toString('base64')}' }`; };
const BS = 64;
const blocks = (a, b) => { const i0 = Math.floor(a * 44100 / BS) * BS, nb = Math.ceil((b - a) * 44100 / BS); const s = new Int8Array(nb * 2);
  for (let k = 0; k < nb; k++) { let mn = 127, mx = -127; for (let i = i0 + k * BS; i < i0 + (k + 1) * BS; i++) { const v = q(F[i]); if (v < mn) mn = v; if (v > mx) mx = v; } s[2 * k] = mn; s[2 * k + 1] = mx; }
  return `{ i0: ${i0}, s: '${Buffer.from(s.buffer).toString('base64')}' }`; };
const out = `// ── the song's real 44,100 numbers a second where the camera goes close (mxw3lullaby2.mp3 decoded mono at 44.1 kHz,
// scaled as spectrum.json's wave so the two agree): FULL = every value, as int8; BLK = min and max of each ${BS} values.
const PCM_BS = ${BS};
const PCM_FULL = [${full(100.9, 102.55)}, ${full(124.24, 124.73)}];
const PCM_BLK = [${blocks(96.5, 106.5)}, ${blocks(118, 127)}];
`;
writeFileSync('pcm.js', out); console.log(out.length);
