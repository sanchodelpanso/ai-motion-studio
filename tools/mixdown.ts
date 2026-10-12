// The Node mixdown (docs/editor-implementation-plan.md, ED-09): the Program mixed sample by sample, with the same
// envelopes (src/editor/envelope.ts) that the page's player schedules, so the file carries what was heard while editing.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fadeAt } from '../src/editor/envelope.ts';
import { fromDb, type Program } from '../src/editor/program.ts';
import { decodeWav, type Pcm } from './wav.ts';

/**
 * The voice of the cut as one mono track: every voice piece at its level and with its fades, at the voice and master
 * levels, the music and effects left out. At the rate of its clips (the highest, when engines were mixed).
 */
export async function mixVoice(program: Program, dir: string): Promise<Pcm> {
  const files = new Map<string, Pcm>();
  for (const v of program.voice) if (!files.has(v.file)) files.set(v.file, decodeWav(await readFile(path.join(dir, v.file))));
  const rate = Math.max(0, ...[...files.values()].map(p => p.rate)) || 24000;
  const end = Math.max(program.duration, ...program.voice.map(v => v.start + v.srcOut - v.srcIn));
  const out = new Float32Array(Math.ceil(end * rate));
  const bus = fromDb(program.buses.voice) * fromDb(program.buses.master);
  for (const v of program.voice) {
    const pcm = files.get(v.file)!, level = fromDb(v.gain) * bus, stop = v.start + v.srcOut - v.srcIn;
    const from = Math.max(0, Math.ceil(v.start * rate - 1e-6)), to = Math.min(out.length, Math.ceil(stop * rate - 1e-6));
    for (let i = from; i < to; i++) {
      const t = i / rate, x = (v.srcIn + t - v.start) * pcm.rate, k = Math.floor(x), f = x - k;
      const a = pcm.samples[k] ?? 0, b = pcm.samples[k + 1] ?? a;
      out[i] += (a + (b - a) * f) * level * fadeAt(t, v.start, stop, v.fadeIn, v.fadeOut, 'linear');
    }
  }
  return { rate, samples: out };
}
