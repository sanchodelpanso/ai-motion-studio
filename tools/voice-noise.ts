// The noise a voice engine leaves in a clip, measured and taken out. VoxCPM2 (through VoiceStudio) leaves two kinds in
// the pauses between words, in some takes and not in others: a steady hiss, and a frozen buzz (a stack of held tones,
// as if the last sound never stopped) that ends dead where the clip does. Both are heard where the words are not: the
// track is silent between sentences, so the noise comes and goes with each clip.
//
// What comes out is as long as what went in, sample for sample, and the speech keeps its place and its level: the word
// times, the cut and the scenes synced to the voice stay as they are. No model and no ffmpeg: the noise is 35 dB or more
// under the speech in every take measured (2026-12-01), where a spectral subtraction is clean.
import { noiseVerdict, type NoiseKind, type NoisePause, type NoiseReport } from '../src/voice/noise.ts';
import type { Pcm } from './wav.ts';

/** Raised whenever the measure or the cleaning changes, so kept reports are worked out again. */
export const NOISE_VERSION = 1;

/** A quiet stretch begins this far under the speech, and is long enough to hear noise in: shorter ones are the closing of a "t" or a "b". */
const PAUSE = { below: 28, min: 0.13, edge: 0.06 } as const;
/** Under this a quiet stretch is noise; over it, it is a breath or a soft consonant, which stay. */
const NOISE_BELOW = 34;

// ---- the transform ----

/** A complex FFT of a power of two, in place. */
function fftPlan(n: number) {
  const bits = Math.log2(n), rev = new Uint32Array(n), cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
  return (re: Float64Array, im: Float64Array, inverse = false) => {
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) for (let k = 0; k < half; k++) {
        const c = cos[k * step], s = inverse ? sin[k * step] : -sin[k * step], a = i + k, b = a + half;
        const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  };
}

interface Frames { size: number; hop: number; bins: number; count: number; window: Float64Array; re: Float32Array; im: Float32Array; power: Float32Array; /** Samples of silence put before the clip. */ pad: number }

/** The clip in overlapping frames of ~43 ms, every ~11 ms, with silence either side so its edges are whole frames too. */
function analyse({ rate, samples }: Pcm): Frames {
  const size = 2 ** Math.round(Math.log2(rate * 0.04)), hop = size / 4, bins = size / 2 + 1, pad = size, fft = fftPlan(size);
  const count = Math.ceil((samples.length + pad * 2 - size) / hop) + 1;
  const window = Float64Array.from({ length: size }, (_, i) => Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / size)));
  const re = new Float32Array(count * bins), im = new Float32Array(count * bins), power = new Float32Array(count * bins);
  const a = new Float64Array(size), b = new Float64Array(size);
  for (let t = 0; t < count; t++) {
    for (let i = 0; i < size; i++) { a[i] = (samples[t * hop + i - pad] ?? 0) * window[i]; b[i] = 0; }
    fft(a, b);
    for (let k = 0, at = t * bins; k < bins; k++, at++) { re[at] = a[k]; im[at] = b[k]; power[at] = a[k] * a[k] + b[k] * b[k]; }
  }
  return { size, hop, bins, count, window, re, im, power, pad };
}

function synthesise(f: Frames, gain: Float32Array, length: number): Float32Array {
  const { size, hop, bins, count, window, pad } = f, fft = fftPlan(size), out = new Float64Array(pad * 2 + length + size), a = new Float64Array(size), b = new Float64Array(size);
  for (let t = 0; t < count; t++) {
    const at = t * bins;
    for (let k = 0; k < bins; k++) { a[k] = f.re[at + k] * gain[at + k]; b[k] = f.im[at + k] * gain[at + k]; }
    for (let k = 1; k < bins - 1; k++) { a[size - k] = a[k]; b[size - k] = -b[k]; }
    fft(a, b, true);
    for (let i = 0; i < size; i++) out[t * hop + i] += a[i] * window[i];
  }
  // The squared windows, a quarter of a frame apart, add up to 2.
  return Float32Array.from({ length }, (_, i) => out[pad + i] / 2);
}

// ---- where the noise is ----

/** How much of a frequency the ear hears (A-weighting), as a power gain, 1 at 1 kHz; nothing under 60 Hz, where a voice has nothing. */
function heard(hz: number): number {
  if (hz < 60) return 0;
  const f = hz * hz, r = 12194 ** 2 * f * f / ((f + 20.6 ** 2) * Math.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2));
  return (r * 1.2589) ** 2;
}
const db = (power: number) => 10 * Math.log10(power + 1e-20);
const quantile = (xs: ArrayLike<number>, q: number) => { const s = Float64Array.from(xs).sort(); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))] : NaN; };

interface Level { /** Loudness of each frame as the ear hears it, in dB. */ frames: Float64Array; speech: number }
function levels(f: Frames, rate: number): Level {
  const weight = Float64Array.from({ length: f.bins }, (_, k) => heard(k * rate / f.size)), frames = new Float64Array(f.count);
  for (let t = 0; t < f.count; t++) { let p = 0; for (let k = 0, at = t * f.bins; k < f.bins; k++) p += f.power[at + k] * weight[k]; frames[t] = db(p); }
  return { frames, speech: quantile(frames, 0.95) };
}

interface Span { from: number; to: number; /** Its noise, in dB: what the calm part of it keeps to. */ level: number; noise: boolean }
/**
 * The quiet stretches, as frames [from, to). A frame is 43 ms wide, so it hears a word up to 20 ms before and after it;
 * a stretch is therefore already clear of the words either side.
 */
function quiet(f: Frames, l: Level, rate: number): Span[] {
  const first = Math.ceil((f.pad - f.size / 2) / f.hop), last = Math.floor((f.pad + (f.count - 1) * f.hop - f.pad * 2 + f.size / 2) / f.hop);
  const out: Span[] = [], seconds = f.hop / rate;
  let from = -1;
  for (let t = first; t <= last + 1; t++) {
    const q = t <= last && l.frames[t] < l.speech - PAUSE.below;
    if (q && from < 0) from = t;
    else if (!q && from >= 0) {
      const edge = from === first || t === last + 1;
      // A frame on a pause's edge hears half a frame of the word beside it, so a pause shows about that much shorter.
      if ((t - from) * seconds >= (edge ? PAUSE.edge : PAUSE.min - f.size / rate / 2)) {
        // The clip's digital silence is not its noise floor; a word dying away, or a breath, is the louder part of the pause.
        const live = [...l.frames.subarray(from, t)].filter(v => v > l.speech - 95), level = live.length ? quantile(live, 0.15) : -Infinity;
        out.push({ from, to: t, level, noise: live.length * seconds >= 0.02 && level < l.speech - NOISE_BELOW });
      }
      from = -1;
    }
  }
  return out;
}

/** Whether a stretch's noise is held tones rather than hiss: how far its peaks stand over the noise around them. */
function kindOf(f: Frames, span: Span, rate: number): NoiseKind {
  const lo = Math.ceil(150 * f.size / rate), hi = Math.min(f.bins - 1, Math.floor(6000 * f.size / rate)), mean = new Float64Array(hi + 1);
  for (let t = span.from; t < span.to; t++) for (let k = lo; k <= hi; k++) mean[k] += f.power[t * f.bins + k];
  let tonal = 0, total = 0;
  for (let k = lo + 6; k <= hi - 6; k++) {
    const around = quantile(mean.subarray(k - 6, k + 7), 0.5);
    total += mean[k];
    if (mean[k] > around * 4) tonal += mean[k];
  }
  return total > 0 && tonal / total > 0.45 ? 'tone' : 'hiss';
}

const round = (v: number, digits = 1) => Math.round(v * 10 ** digits) / 10 ** digits;

/** How noisy a clip is in its pauses. Nothing is changed. */
export function measureNoise(pcm: Pcm): NoiseReport {
  const f = analyse(pcm), l = levels(f, pcm.rate), seconds = (t: number) => Math.max(0, Math.min(pcm.samples.length / pcm.rate, (t * f.hop + f.size / 2 - f.pad) / pcm.rate));
  const spans = quiet(f, l, pcm.rate).filter(s => s.noise);
  const pauses = spans.map((s): NoisePause => ({ start: round(seconds(s.from), 2), end: round(seconds(s.to), 2), level: round(s.level - l.speech), kind: kindOf(f, s, pcm.rate) }))
    .filter(p => p.end > p.start).sort((a, b) => b.level - a.level);
  // Heard for long enough: the level the noisiest fifth of a second is at (a clip with less in all, half of what it has).
  const total = pauses.reduce((n, p) => n + p.end - p.start, 0), need = Math.min(0.2, total / 2);
  let at = 0, level: number | null = null, kind: NoiseKind | undefined;
  for (const p of pauses) { at += p.end - p.start; if (at >= need - 1e-9) { level = p.level; kind = pauses[0].kind; break; } }
  return { version: NOISE_VERSION, verdict: noiseVerdict(level), level, ...(kind && { kind }), pauses };
}

// ---- taking it out ----

/** Under the words the noise is lowered this far at most; in the pauses, to this far under the speech. */
const UNDER_SPEECH = 10 ** (-10 / 20), PAUSE_AT = -82, PAUSE_MOST = -48;

/**
 * The clip with its noise taken out: the same length, its speech in place. The noise's spectrum is learnt from the
 * clip's own quiet stretches and followed through it (a take can be noisy at its start only). Under the words it is
 * lowered where it is heard, between the partials; in the pauses everything comes down together, so nothing of it is
 * left warbling. Speech is whatever stands over the noise: a word's tail is kept until it sinks into it.
 */
export function cleanNoise(pcm: Pcm): Pcm {
  const f = analyse(pcm), l = levels(f, pcm.rate), spans = quiet(f, l, pcm.rate).filter(s => s.noise);
  if (!spans.length || !pcm.samples.length) return pcm;
  const { bins, count } = f, rate = pcm.rate;

  // The voice's own spectrum, where it speaks: what is learnt in a pause is never taken for more than a sixtieth of it, and
  // far less under 300 Hz (a pause can hold the last of the voice's fundamental, which is the voice's body).
  const body = new Float64Array(bins);
  let spoken = 0;
  for (let t = 0; t < count; t++) if (l.frames[t] > l.speech - 20) { spoken++; for (let k = 0; k < bins; k++) body[k] += f.power[t * bins + k]; }
  for (let k = 0; k < bins; k++) body[k] = body[k] / Math.max(1, spoken) / (k * rate / f.size < 300 ? 400 : 63);

  // Each stretch's noise: what a bin keeps to in the calm third of it (its breaths, clicks and dying words are the rest),
  // as a mean: the 35% quantile of a steady noise's power is 0.43 of its mean.
  const profiles = spans.map(s => {
    const live: number[] = [];
    for (let t = s.from; t < s.to; t++) if (l.frames[t] > l.speech - 95) live.push(t);
    const out = Float64Array.from({ length: bins }, (_, k) => quantile(live.map(t => f.power[t * bins + k]), 0.35) / 0.43);
    // Evened over the bins either side: a few frames say little about one bin. Held tones keep their peaks (the larger of the two).
    return out.map((p, k) => { let n = 0, sum = 0; for (let j = Math.max(0, k - 2); j <= Math.min(bins - 1, k + 2); j++) { sum += out[j]; n++; } return Math.max(p, sum / n) + 1e-14; });
  });
  const centres = spans.map(s => (s.from + s.to - 1) / 2);

  const noise = new Float64Array(bins), gain = new Float32Array(count * bins), previous = new Float64Array(bins).fill(0);
  // Bands a soft consonant or a breath stands out in, though the whole frame does not.
  const edges = [80, 200, 400, 700, 1100, 1700, 2600, 4000, 6000, 9000, Math.min(14000, rate / 2)].map(hz => Math.min(bins - 1, Math.round(hz * f.size / rate)));
  const over = new Float64Array(count), floor = new Float64Array(count);
  let next = 0;
  const weight = Float64Array.from({ length: bins }, (_, k) => heard(k * rate / f.size));
  for (let t = 0; t < count; t++) {
    while (next < centres.length && centres[next] <= t) next++;
    const b = Math.min(next, centres.length - 1), a = Math.max(0, next - 1), mix = a === b || centres[b] === centres[a] ? 0 : Math.min(1, Math.max(0, (t - centres[a]) / (centres[b] - centres[a])));
    let level = 0;
    for (let k = 0; k < bins; k++) { noise[k] = a === b ? profiles[a][k] : Math.exp(Math.log(profiles[a][k]) * (1 - mix) + Math.log(profiles[b][k]) * mix); level += noise[k] * weight[k]; }
    floor[t] = db(level);
    // Over the noise, band by band, on three frames at once: one frame of noise stands 6 dB over its mean often enough.
    let most = -Infinity;
    for (let e = 0; e + 1 < edges.length; e++) {
      let p = 0, n = 0;
      for (let k = edges[e]; k < Math.max(edges[e] + 1, edges[e + 1]); k++) {
        n += noise[k];
        for (let d = -1; d <= 1; d++) p += f.power[Math.min(count - 1, Math.max(0, t + d)) * bins + k] / 3;
      }
      most = Math.max(most, db(p) - db(n));
    }
    over[t] = most;
    // Under the words: Ephraim and Malah's decision-directed estimate, a Wiener gain held off zero.
    for (let k = 0, at = t * bins; k < bins; k++) {
      const post = f.power[at + k] / (Math.min(noise[k] * 1.3, body[k]) + 1e-14), prior = 0.94 * previous[k] + 0.06 * Math.max(0, post - 1), g = Math.max(UNDER_SPEECH, prior / (1 + prior));
      previous[k] = g * g * post;
      gain[at + k] = g;
    }
    // Evened a little along the frequencies, so no bin is left sounding on its own.
    for (let k = 1, at = t * bins, was = gain[at]; k < bins - 1; k++) { const here = gain[at + k]; gain[at + k] = 0.25 * was + 0.5 * here + 0.25 * gain[at + k + 1]; was = here; }
  }

  // Speech: standing over the noise, for more than a blink of it, and heard at all.
  const speech = new Uint8Array(count);
  for (let t = 0; t < count; t++) speech[t] = (over[t] > 7 && l.frames[t] > l.speech - 62) || l.frames[t] > l.speech - PAUSE.below ? 1 : 0;
  const frame = f.hop / rate, runs = (value: number) => {
    const out: [number, number][] = [];
    for (let t = 0; t < count; t++) if (speech[t] === value) { const from = t; while (t < count && speech[t] === value) t++; out.push([from, t]); }
    return out;
  };
  const peak = (from: number, to: number) => { let p = -Infinity; for (let i = from; i < to; i++) p = Math.max(p, l.frames[i]); return p; };
  // A flicker of the noise, not a consonant: short, alone and no louder than the noise gets.
  for (const [from, to] of runs(1)) if ((to - from) * frame < 0.05 && peak(from, to) < l.speech - 42) speech.fill(0, from, to);
  // And a dip in a word's tail is not a pause.
  for (const [from, to] of runs(0)) if (from > 0 && to < count && (to - from) * frame < 0.035) speech.fill(1, from, to);
  // Before the first word a take may open on a rush of noise or a breath: a soft first consonant runs straight into its
  // vowel and is a tenth of a second long, no more; a weak start with a gap after it is not one.
  const loud = (t: number) => { while (t < count && l.frames[t] <= l.speech - PAUSE.below) t++; return t; };
  let first = loud(0);
  for (;;) {
    let end = first;
    while (end < count && l.frames[end] > l.speech - PAUSE.below) end++;
    const next = loud(end);
    if (next >= count || (next - end) * frame < 0.05 || peak(first, end) > l.speech - 22) break;
    first = next;
  }
  speech.fill(0, 0, Math.max(0, first - Math.round(0.1 / frame)));
  // In the pauses everything comes down, from after the last of a word's tail to just before the next word's first sound.
  const open = Math.max(1, Math.round(0.01 / frame)), hold = Math.max(1, Math.round(0.01 / frame)), fade = Math.max(2, Math.round(0.04 / frame));
  const before = new Float64Array(count).fill(1e9), after = new Float64Array(count).fill(1e9);
  for (let t = 0, d = 1e9; t < count; t++) { d = speech[t] ? 0 : d + 1; after[t] = d; }
  for (let t = count - 1, d = 1e9; t >= 0; t--) { d = speech[t] ? 0 : d + 1; before[t] = d; }
  const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  for (let t = 0; t < count; t++) {
    const shut = Math.min(ease((before[t] - open) / (2 * open)), ease((after[t] - hold) / fade));
    if (shut <= 0) continue;
    const down = Math.max(PAUSE_MOST, Math.min(0, PAUSE_AT - (floor[t] - l.speech))), g = 10 ** (down * shut / 20);
    for (let k = 0, at = t * bins; k < bins; k++) gain[at + k] = Math.min(gain[at + k], 1) * (1 - shut) + g * shut;
  }
  return { rate, samples: synthesise(f, gain, pcm.samples.length) };
}
