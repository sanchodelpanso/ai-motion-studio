// The noise a voice engine left in a clip, as the server measures it (tools/voice-noise.ts) and the page shows it.

/** `clean`: not heard. `slight`: heard on headphones, in a quiet pause. `noisy`: heard. */
export type NoiseVerdict = 'clean' | 'slight' | 'noisy';
/** A steady hiss, or held tones (a buzz, as if the last sound never stopped). */
export type NoiseKind = 'hiss' | 'tone';
export interface NoisePause { start: number; end: number; /** How far the noise in it is under the speech, in dB (−45 is louder than −60). */ level: number; kind: NoiseKind }
export interface NoiseReport {
  version: number;
  verdict: NoiseVerdict;
  /** The noise where it is loudest for long enough to hear, under the clip's own speech, in dB; null in a clip with no pause to hear it in. */
  level: number | null;
  kind?: NoiseKind;
  /** The pauses (and the quiet at the clip's ends), the noisiest first. */
  pauses: NoisePause[];
}

/**
 * In dB under the clip's speech, weighted as the ear hears it. Speech in these clips peaks near −12 dBFS, so −50 is a
 * floor near −62 dBFS: heard on headphones, or against the track's own silence between sentences. Under −58 it is not.
 */
export const NOISE_LEVELS = { noisy: -50, slight: -58 } as const;
export const noiseVerdict = (level: number | null): NoiseVerdict => level === null ? 'clean' : level > NOISE_LEVELS.noisy ? 'noisy' : level > NOISE_LEVELS.slight ? 'slight' : 'clean';

/** A clip whose noise was taken out (SpokenClip.cleaned): the level before and after; its audio as it came is kept in raw/. */
export interface CleanedClip { version: number; before: number | null; after: number | null }

export interface ClipNoise { id: string; verdict: NoiseVerdict; level: number | null; kind?: NoiseKind; /** Its noisiest pauses. */ pauses: NoisePause[]; cleaned?: CleanedClip }
export interface BoardNoise {
  board: string;
  dub?: string;
  summary: Record<NoiseVerdict, number> & { total: number; cleaned: number };
  /** The noisiest first. */
  clips: ClipNoise[];
}

/** The folder the audio as it came is kept in, beside the clips. */
export const RAW_FOLDER = 'raw';
/** Where a cleaned clip's audio as it came is, from its own file (a dub's is in the dub's folder). */
export const rawFile = (file: string) => file.replace(/[^/]+$/, name => `${RAW_FOLDER}/${name}`);
