// A scene read in one take (the recording studio's "Record the whole section"): the take is cut into its lines, each
// kept as a take of that line, so placing, trimming and the cloned voice work on them as on takes read line by line.
// The cuts come from the words (each line's words force-aligned in the take, tools/voice/align.py), else from the
// narrator's marks (Enter as each line began), else from the pauses, the longest ones between the lines.

/** A take of a whole scene runs at most this long. */
export const MAX_SCENE_TAKE_SECONDS = 600;

export type SplitBy = 'words' | 'marks' | 'pauses';
/** Where each line runs in the take, in seconds: lines[i] is [start, end], one after the other, from 0 to the take's end. */
export interface SceneSplit { by: SplitBy; lines: [number, number][] }

const FRAME = 0.01;
function frames(samples: Float32Array, rate: number) {
  const size = Math.max(1, Math.round(rate * FRAME)), out = new Float32Array(Math.floor(samples.length / size));
  for (let f = 0; f < out.length; f++) {
    let sum = 0;
    for (let i = f * size; i < (f + 1) * size; i++) sum += samples[i] * samples[i];
    out[f] = Math.sqrt(sum / size);
  }
  return out;
}

/** The quietest moment between two times (a 50 ms window), where a cut makes no word short. */
function quietest(rms: Float32Array, from: number, to: number) {
  const a = Math.max(0, Math.floor(from / FRAME)), b = Math.min(rms.length - 1, Math.ceil(to / FRAME));
  if (b <= a) return (from + to) / 2;
  let best = a, low = Infinity;
  for (let f = a; f <= b; f++) {
    let sum = 0, n = 0;
    for (let k = Math.max(a, f - 2); k <= Math.min(b, f + 2); k++) { sum += rms[k]; n++; }
    if (sum / n < low) { low = sum / n; best = f; }
  }
  return (best + 0.5) * FRAME;
}

/** The runs of silence in the take: below its room noise for 250 ms or more, as [start, end]. */
function silences(rms: Float32Array): [number, number][] {
  if (!rms.length) return [];
  const floor = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * 0.1)], gate = Math.max(0.0035, Math.min(floor * 4, 0.03));
  const out: [number, number][] = [];
  let start = -1;
  for (let f = 0; f <= rms.length; f++) {
    const quiet = f < rms.length && rms[f] <= gate;
    if (quiet && start < 0) start = f;
    if (!quiet && start >= 0) { if ((f - start) * FRAME >= 0.25 && start > 0 && f < rms.length) out.push([start * FRAME, f * FRAME]); start = -1; }
  }
  return out;
}

const spans = (cuts: number[], seconds: number): [number, number][] => cuts.slice(0, -1).map((c, i) => [+c.toFixed(3), +(i + 1 === cuts.length - 1 ? seconds : cuts[i + 1]).toFixed(3)]);

/**
 * Cuts a take of `count` lines into them. `words`: each line's aligned words ([start, end], or null for one not
 * found), when the alignment ran; `marks`: when the narrator began each line after the first. Throws when no way finds
 * the lines apart.
 */
export function splitSceneTake(samples: Float32Array, rate: number, count: number, { words, marks }: { words?: ([number, number] | null)[][]; marks?: number[] } = {}): SceneSplit {
  const seconds = samples.length / rate, rms = frames(samples, rate);
  if (count < 1) throw new Error('The scene has no lines to read.');
  if (count === 1) return { by: 'words', lines: [[0, +seconds.toFixed(3)]] };

  // The words: each line from its first word to its last, cut at the quietest moment between one line and the next.
  const found = words?.length === count ? words.map(w => w.filter((t): t is [number, number] => !!t)) : undefined;
  if (found?.every(w => w.length)) {
    const cuts = [0];
    let ok = true;
    for (let i = 0; i + 1 < count; i++) {
      const end = found[i].at(-1)![1], start = found[i + 1][0][0];
      if (start < end - 0.05 || end <= cuts.at(-1)!) { ok = false; break; }
      cuts.push(quietest(rms, end, Math.max(end, start)));
    }
    if (ok) return { by: 'words', lines: spans([...cuts, seconds], seconds) };
  }

  // The marks: as many as the lines after the first, in order, each moved to the quietest moment near it.
  if (marks?.length === count - 1 && marks.every((m, i) => m > 0 && m < seconds && (!i || m > marks[i - 1]))) {
    const cuts = [0, ...marks.map((m, i) => quietest(rms, Math.max(m - 0.4, i ? marks[i - 1] : 0), Math.min(m + 0.15, marks[i + 1] ?? seconds))), seconds];
    if (cuts.every((c, i) => !i || c > cuts[i - 1])) return { by: 'marks', lines: spans(cuts, seconds) };
  }

  // The pauses: the longest ones, as many as there are lines to part, in the order they come.
  const gaps = silences(rms);
  if (gaps.length < count - 1) throw new Error(`The take has ${gaps.length + 1} runs of speech for ${count} lines, so it cannot be told where each line is. Leave a short pause between lines, or press Enter as each line begins.`);
  const cuts = gaps.map((g, i) => ({ g, i })).sort((a, b) => (b.g[1] - b.g[0]) - (a.g[1] - a.g[0]) || a.i - b.i).slice(0, count - 1)
    .map(x => (x.g[0] + x.g[1]) / 2).sort((a, b) => a - b);
  return { by: 'pauses', lines: spans([0, ...cuts, seconds], seconds) };
}
