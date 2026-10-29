// What the Editor knows about each audio file: its waveform at several levels of detail, its pauses and its words
// (docs/editor-implementation-plan.md, ED-05). Worked out once per file on the server (tools/audio-analysis.ts) and
// cached until the audio changes. Times are in seconds into the file, so the sample rate never leaks out.

/**
 * A pause inside one file. `edge` is the near-silence at its start or end; inside, a `word` gap or a `phrase`
 * pause (longer, or after punctuation). The anchor ("phrase:2@1.42": class, its number in that class, centre time)
 * is what a hand edit is kept against, so it survives the sentence being spoken again (ED-12).
 */
export type SilenceKind = 'edge' | 'word' | 'phrase';
export interface Silence { anchor: string; kind: SilenceKind; start: number; end: number }

/** Where a word's timing came from: the engine's own alignment, or spread over the speech by the analysis. */
export type WordSource = 'elevenlabs' | 'estimated' | 'whisper' | 'aligned';
export interface AnalysedWord { text: string; start: number; end: number; source: WordSource }

/** Min/max pairs, one to every `bucket` samples, as signed bytes (−127…127) in base64. */
export interface PeakLevel { bucket: number; data: string }

export interface AudioAnalysis {
  version: number;
  rate: number;
  duration: number;
  /** Finest first. */
  peaks: PeakLevel[];
  silences: Silence[];
  /** Voice clips only. */
  words?: AnalysedWord[];
  /** Integrated loudness (ITU-R BS.1770, on the mono mix; null when nothing is above the gate) and sample peak, in dB. */
  loudness: { lufs: number | null; peak: number };
}

/** Every audio file of a board: voice clips by clip id, music and effects by their file in the board's sound folder. */
export interface BoardAnalysis {
  clips: Record<string, AudioAnalysis>;
  music: Record<string, AudioAnalysis>;
  effects: Record<string, AudioAnalysis>;
  /** Files still being analysed, of all of them; the page asks again until none are left. */
  pending: number;
  total: number;
  /** Files that could not be read, and why. */
  errors: Record<string, string>;
}

/** The min/max pairs of a level. */
export function decodePeaks(level: PeakLevel): Int8Array {
  const text = atob(level.data), out = new Int8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = (text.charCodeAt(i) << 24) >> 24;
  return out;
}

/** The coarsest level that still has a bucket for every pixel at this zoom (samples per pixel). */
export function levelFor(peaks: PeakLevel[], samplesPerPixel: number): PeakLevel | undefined {
  const fitting = peaks.filter(p => p.bucket <= samplesPerPixel);
  return fitting.length ? fitting.reduce((a, b) => b.bucket > a.bucket ? b : a) : peaks.reduce((a, b) => b.bucket < a.bucket ? b : a, peaks[0]);
}

/** Pauses inside the speech, without the near-silence at the ends. */
export const innerSilences = (a: AudioAnalysis) => a.silences.filter(s => s.kind !== 'edge');

export interface VoiceSummary {
  clips: number;
  analysed: number;
  /** Pauses inside the clips, by class. */
  phrase: number;
  word: number;
  words: number;
  /** Words timed by the engine itself rather than estimated. */
  exact: number;
  /** The voice's loudness over all its clips (their powers averaged by length), and its quietest and loudest clip. */
  lufs: number | null;
  quietest: number | null;
  loudest: number | null;
}

/** What the analysis says about the clips that play. */
export function summariseVoice(clipIds: string[], analysis: BoardAnalysis): VoiceSummary {
  const found = clipIds.map(id => analysis.clips[id]).filter((a): a is AudioAnalysis => !!a);
  const pauses = found.flatMap(innerSilences), words = found.flatMap(a => a.words ?? []);
  const measured = found.filter(a => a.loudness.lufs !== null), levels = measured.map(a => a.loudness.lufs!);
  const time = measured.reduce((n, a) => n + a.duration, 0);
  const power = measured.reduce((n, a) => n + a.duration * 10 ** (a.loudness.lufs! / 10), 0);
  const round = (v: number) => Math.round(v * 10) / 10;
  return {
    clips: clipIds.length, analysed: found.length,
    phrase: pauses.filter(p => p.kind === 'phrase').length, word: pauses.filter(p => p.kind === 'word').length,
    words: words.length, exact: words.filter(w => w.source !== 'estimated').length,
    lufs: time > 0 ? round(10 * Math.log10(power / time)) : null,
    quietest: levels.length ? Math.min(...levels) : null, loudest: levels.length ? Math.max(...levels) : null,
  };
}
