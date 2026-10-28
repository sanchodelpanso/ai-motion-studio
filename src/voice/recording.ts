// Narration recorded with a microphone, line by line (the Voice tab's recording studio). Every take of a line is kept
// beside the board's voice-over (renders/voice/<board>/recordings/); the one in use is placed in the voice-over as
// that line's clip, cut to its trim, filtered and levelled to the spoken clips (tools/voice-record.ts). Shared by the
// page and the server, so both agree on which take plays and how it sounds.
import { elevenKey, type VoiceIdentity } from './engines.ts';

export interface RecordedTake {
  take: number;
  /** The whole take as recorded, before its trim. */
  seconds: number;
  /** When it was recorded, and when its trim or words last changed: a clip placed before that is placed again. */
  recorded: number;
  edited: number;
  /** The line's words when it was read: a take of other words is not this line's any more. */
  text: string;
  /** The seconds kept, from the start of the take: found from where the speech is, then set by hand. */
  trim: [number, number];
  /** The loudest sample, 0–1: near 1 it clipped, far below it the input was set too low. */
  peak: number;
  /** Put aside: not offered and never placed, until it is restored. */
  discarded?: boolean;
}
export interface RecordedLine {
  /** The take picked; with none, or that one put aside, the newest kept. */
  use?: number;
  takes: RecordedTake[];
}
export interface Recordings { lines: Record<string, RecordedLine> }

/** What one change to a line's takes may set. */
export interface TakeEdit { clip: string; take: number; trim?: [number, number]; use?: boolean; discarded?: boolean; text?: string }

export const takeFileName = (take: number) => `take-${take}.wav`;

/**
 * Speech to speech: the voice the recordings are heard in instead of the narrator's own. The reading is the
 * narrator's, its pace, pitch, pauses and feeling; only the voice is another's. ElevenLabs changes it in the cloud
 * (its voice changer); the local engines lend a sample of their voice to OpenVoice, which runs on this Mac.
 */
export type ConvertTo = Pick<VoiceIdentity, 'engine' | 'voice' | 'eleven'>;
/** Which voice a placed recording was heard in: none for the narrator's own. */
export const convertKey = (to?: ConvertTo) => to ? JSON.stringify([to.engine, to.voice, elevenKey(to)]) : '';
export const STS_MODEL = 'eleven_multilingual_sts_v2';
/** ElevenLabs bills its voice changer by the length of the audio: 1,000 credits a minute. */
export const stsCredits = (seconds: number) => Math.ceil(seconds * 1000 / 60);
/** A take heard in another voice, beside the take: its file is named after the take, the voice and the take's state. */
export const convertedFileName = (take: number, key: string) => `take-${take}.${key}.wav`;
/** A take's audio as uploaded: 16-bit mono WAV, at most this long. */
export const MAX_TAKE_SECONDS = 120;

const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Whether a take still reads the line: a comma or a capital changed is the same reading, a word changed is not. */
export const sameWords = (a: string, b: string) => words(a) === words(b);

/** The takes of the line's words as they are now, put-aside ones left out. */
export const currentTakes = (line: RecordedLine | undefined, text: string) => line?.takes.filter(t => !t.discarded && sameWords(t.text, text)) ?? [];

/** The take a line plays: the one picked, or the newest kept. */
export function takeInUse(line: RecordedLine | undefined, text: string): RecordedTake | undefined {
  const kept = currentTakes(line, text);
  return kept.find(t => t.take === line?.use) ?? kept.at(-1);
}

export function peakOf(samples: Float32Array) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) { const a = Math.abs(samples[i]); if (a > peak) peak = a; }
  return peak;
}

const frameRms = (samples: Float32Array, size: number) => {
  const out = new Float32Array(Math.floor(samples.length / size));
  for (let f = 0; f < out.length; f++) {
    let sum = 0;
    for (let i = f * size; i < (f + 1) * size; i++) sum += samples[i] * samples[i];
    out[f] = Math.sqrt(sum / size);
  }
  return out;
};

/**
 * Where the speech in a take begins and ends, in seconds, with room kept either side so a breath in and a word's
 * tail are not cut: a run of 30 ms above the room's own noise (its quietest tenth) counts as speech. Null when
 * nothing rises above it.
 */
export function speechBounds(samples: Float32Array, rate: number, pad: [number, number] = [0.12, 0.22]): [number, number] | null {
  const size = Math.max(1, Math.round(rate * 0.01)), rms = frameRms(samples, size);
  if (!rms.length) return null;
  const floor = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * 0.1)];
  const gate = Math.max(0.0035, Math.min(floor * 4, 0.03)), run = 3;
  const loud = (f: number) => { for (let k = 0; k < run; k++) if (!(rms[f + k] > gate)) return false; return true; };
  let first = -1, last = -1;
  for (let f = 0; f + run <= rms.length; f++) if (loud(f)) { first = f; break; }
  if (first < 0) return null;
  for (let f = rms.length - run; f >= first; f--) if (loud(f)) { last = f + run; break; }
  const seconds = samples.length / rate;
  return [+Math.max(0, first * size / rate - pad[0]).toFixed(3), +Math.min(seconds, last * size / rate + pad[1]).toFixed(3)];
}

/** The level the spoken clips speak at (Kokoro's, measured over its speech): a recording is brought to it. */
export const SPEECH_LEVEL = 10 ** (-24.5 / 20);
const CEILING = 10 ** (-1 / 20), MAX_GAIN = 10;

/**
 * A take as it is placed in the voice-over: cut to its trim, the rumble below 80 Hz taken out, its speech brought to
 * the spoken clips' level (never past −1 dBFS, nor more than +20 dB), and faded in and out over a few milliseconds
 * so the cut makes no click.
 */
export function placeRecording(samples: Float32Array, rate: number, trim: [number, number]): { samples: Float32Array; gain: number } {
  const from = Math.max(0, Math.round(trim[0] * rate)), to = Math.min(samples.length, Math.round(trim[1] * rate));
  const out = samples.slice(from, Math.max(from, to));
  // A second-order Butterworth high-pass (the RBJ cookbook's), which also takes out any DC offset.
  const w = 2 * Math.PI * 80 / rate, alpha = Math.sin(w) / Math.SQRT2, cos = Math.cos(w), a0 = 1 + alpha;
  const b0 = (1 + cos) / 2 / a0, b1 = -(1 + cos) / a0, b2 = b0, a1 = -2 * cos / a0, a2 = (1 - alpha) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < out.length; i++) {
    const x = out[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y;
  }
  // The speech's level: the frames within 20 dB of the loudest, so the pauses between words do not pull it down.
  const rms = frameRms(out, Math.max(1, Math.round(rate * 0.02)));
  const loudest = Math.max(0, ...rms), active = [...rms].filter(r => r > loudest * 0.1);
  const level = active.length ? Math.sqrt(active.reduce((n, r) => n + r * r, 0) / active.length) : 0;
  const peak = peakOf(out);
  const gain = level && peak ? Math.min(SPEECH_LEVEL / level, CEILING / peak, MAX_GAIN) : 1;
  const fadeIn = Math.min(out.length, Math.round(rate * 0.008)), fadeOut = Math.min(out.length, Math.round(rate * 0.025));
  for (let i = 0; i < out.length; i++) out[i] *= gain * Math.min(1, i / fadeIn, (out.length - 1 - i) / fadeOut);
  return { samples: out, gain: +gain.toFixed(3) };
}

/** Samples from −1 to 1 as a 16-bit mono WAV file, for the page to upload a take. */
export function wavBytes(samples: Float32Array, rate: number): ArrayBuffer {
  const out = new ArrayBuffer(44 + samples.length * 2), view = new DataView(out);
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVE');
  text(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), true);
  return out;
}
