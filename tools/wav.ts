// 16-bit PCM WAV in and out, mono: what the voice clips are. Small on purpose; anything else is decoded by ffmpeg.

export interface Pcm { rate: number; samples: Float32Array }

/** Little-endian 16-bit PCM bytes as samples from −1 to 1. */
export function fromPcm16(bytes: Uint8Array): Float32Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = new Float32Array(bytes.byteLength >> 1);
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 32768;
  return out;
}

export function encodeWav({ rate, samples }: Pcm): Buffer {
  const data = samples.length * 2, out = Buffer.alloc(44 + data);
  out.write('RIFF', 0); out.writeUInt32LE(36 + data, 4); out.write('WAVE', 8);
  out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34);
  out.write('data', 36); out.writeUInt32LE(data, 40);
  for (let i = 0; i < samples.length; i++) out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  return out;
}

/** A 16-bit PCM WAV, its channels averaged to mono. */
export function decodeWav(buf: Buffer): Pcm {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Not a WAV file.');
  let at = 12, rate = 0, channels = 1, bits = 0;
  while (at + 8 <= buf.length) {
    const id = buf.toString('ascii', at, at + 4), size = buf.readUInt32LE(at + 4), body = at + 8;
    if (id === 'fmt ') { channels = buf.readUInt16LE(body + 2); rate = buf.readUInt32LE(body + 4); bits = buf.readUInt16LE(body + 14); }
    if (id === 'data') {
      if (bits !== 16 || !rate) throw new Error('Only 16-bit PCM WAV is read here.');
      const frames = Math.floor(Math.min(size, buf.length - body) / 2 / channels), samples = new Float32Array(frames);
      for (let f = 0; f < frames; f++) {
        let sum = 0;
        for (let c = 0; c < channels; c++) sum += buf.readInt16LE(body + (f * channels + c) * 2);
        samples[f] = sum / channels / 32768;
      }
      return { rate, samples };
    }
    at = body + size + (size & 1);
  }
  throw new Error('The WAV file has no audio.');
}

/**
 * Removes near-silent padding from both ends, keeping short edges so consonants and breaths are not cut: the same
 * rule as tools/voice/kokoro.py. Returns where the kept audio began, so timings measured on the original can follow.
 */
export function trimEdges({ rate, samples }: Pcm): Pcm & { offset: number } {
  let first = -1, last = -1;
  for (let i = 0; i < samples.length; i++) if (Math.abs(samples[i]) > 0.001) { if (first < 0) first = i; last = i; }
  if (first < 0) throw new Error('The voice returned silent audio; try speaking this sentence again.');
  const start = Math.max(0, first - Math.round(rate * 0.04)), end = Math.min(samples.length, last + Math.round(rate * 0.08) + 1);
  return { rate, samples: samples.slice(start, end), offset: start / rate };
}

/**
 * Sums clips into one track at their start times, at the highest rate among them (as tools/mixdown.ts mixVoice does):
 * a clip at a lower rate is resampled up linearly, so nothing is taken down to a rate that would alias it.
 */
export function mixClips(parts: { pcm: Pcm; start: number }[], seconds: number): Pcm {
  const rate = Math.max(0, ...parts.map(p => p.pcm.rate)) || 24000;
  const length = Math.max(Math.round(seconds * rate), ...parts.map(p => Math.round(p.start * rate) + Math.round(p.pcm.samples.length * rate / p.pcm.rate)));
  const out = new Float32Array(length);
  for (const { pcm, start } of parts) {
    const at = Math.round(start * rate), ratio = pcm.rate / rate, n = Math.round(pcm.samples.length / ratio);
    for (let i = 0; i < n; i++) {
      const x = i * ratio, k = Math.floor(x), t = x - k;
      out[at + i] += pcm.samples[k] * (1 - t) + (pcm.samples[k + 1] ?? pcm.samples[k]) * t;
    }
  }
  return { rate, samples: out };
}

/** Two channels as a 32-bit float WAV: the export's mix, kept at full precision until it is encoded. */
export function encodeWavFloat({ rate, left, right }: { rate: number; left: Float32Array; right: Float32Array }): Buffer {
  const frames = left.length, data = frames * 8, out = Buffer.alloc(44 + data);
  out.write('RIFF', 0); out.writeUInt32LE(36 + data, 4); out.write('WAVE', 8);
  out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(3, 20); out.writeUInt16LE(2, 22);
  out.writeUInt32LE(rate, 24); out.writeUInt32LE(rate * 8, 28); out.writeUInt16LE(8, 32); out.writeUInt16LE(32, 34);
  out.write('data', 36); out.writeUInt32LE(data, 40);
  for (let i = 0; i < frames; i++) { out.writeFloatLE(left[i], 44 + i * 8); out.writeFloatLE(right[i], 48 + i * 8); }
  return out;
}
