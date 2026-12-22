// spectrum.json for the schematic stage: the song's real spectrogram, so every "signal" picture is the actual audio.
//     node scripts/ai-music/schematic/make-spectrum.mjs [song file]
// 64 mel bands (40 Hz – 10 kHz), 30 frames a second, each value 0..255 (log loudness, normalised to the take), as
// base64; plus `wave`: 600 signed samples a second (the wave's real shape when a scene zooms in), −127..127.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const SONG = process.argv[2] ?? JSON.parse(readFileSync(path.join(HERE, 'song.json'), 'utf8')).file;
const SR = 22050, N = 1024, HOP = SR / 30, BANDS = 64;
const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', SONG, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 256 << 20 });
const f = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const hann = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1)));
// radix-2 FFT, in place
const rev = new Uint32Array(N); for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < 10; b++) r |= ((i >> b) & 1) << (9 - b); rev[i] = r; }
const cosT = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinT = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
function fft(re, im) {
  for (let i = 0; i < N; i++) if (rev[i] > i) { const j = rev[i]; [re[i], re[j]] = [re[j], re[i]]; }
  for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, st = N / s; for (let i = 0; i < N; i += s) for (let k = 0; k < h; k++) { const c = cosT[k * st], sn = -sinT[k * st], a = i + k, b = a + h; const tr = re[b] * c - im[b] * sn, ti = re[b] * sn + im[b] * c; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
}
const mel = hz => 2595 * Math.log10(1 + hz / 700), inv = m => 700 * (10 ** (m / 2595) - 1);
const edges = Array.from({ length: BANDS + 2 }, (_, i) => inv(mel(40) + (mel(10000) - mel(40)) * i / (BANDS + 1)) / (SR / N));
const frames = Math.floor((f.length - N) / HOP), out = new Float32Array(frames * BANDS);
const re = new Float32Array(N), im = new Float32Array(N);
for (let fr = 0; fr < frames; fr++) {
  const o = Math.round(fr * HOP); for (let i = 0; i < N; i++) { re[i] = f[o + i] * hann[i]; im[i] = 0; }
  fft(re, im);
  for (let b = 0; b < BANDS; b++) {
    const lo = edges[b], mid = edges[b + 1], hi = edges[b + 2]; let sum = 0;
    for (let k = Math.floor(lo); k <= Math.ceil(hi) && k < N / 2; k++) { const w = k < mid ? (k - lo) / (mid - lo) : (hi - k) / (hi - mid); if (w > 0) sum += w * (re[k] * re[k] + im[k] * im[k]); }
    out[fr * BANDS + b] = 10 * Math.log10(sum + 1e-9);
  }
}
const sorted = Float32Array.from(out).sort(), top = sorted[Math.floor(sorted.length * .998)], floor = top - 55;
const bytes = Uint8Array.from(out, v => Math.max(0, Math.min(255, Math.round((v - floor) / (top - floor) * 255))));
const WR = 600, step = SR / WR, wn = Math.floor(f.length / step); let pk = 0; for (const v of f) pk = Math.max(pk, Math.abs(v));
const wave = Int8Array.from({ length: wn }, (_, i) => Math.round(f[Math.floor(i * step)] / pk * 127));
writeFileSync(path.join(HERE, 'spectrum.json'), JSON.stringify({ rate: 30, bands: BANDS, frames, data: Buffer.from(bytes).toString('base64'), waveRate: WR, wave: Buffer.from(wave.buffer).toString('base64') }) + '\n');
console.log(`spectrum.json: ${frames} frames × ${BANDS} bands, wave ${wn} samples`);
