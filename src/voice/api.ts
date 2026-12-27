import type { ElevenSettings, VoiceEngine, VoiceIdentity } from './engines.ts';
import type { NarrationItem } from '../storyboard/types.ts';
import type { Silence } from '../editor/analysis.ts';
import type { Cue } from './subtitles.ts';
import type { RecordedTake, Recordings, TakeEdit } from './recording.ts';
import type { SceneSplit } from './scene-take.ts';
import type { BoardNoise, CleanedClip, NoiseVerdict } from './noise.ts';
import { apiFetch, serverError } from '../api-fetch.ts';
// The storyboard page's side of /api/voice (speaking the voice-over with Kokoro in the dev server) and
// /api/video (muxing the frames the page encodes with that voice-over into an MP4).

export interface SpokenClip {
  engine?: VoiceEngine;
  model?: string;
  instructions?: string;
  /** VoiceStudio: the written direction it was spoken with (`[emotion:…]` in the words), none when undirected. */
  emotion?: string;
  /** VoiceStudio: the take it was spoken as (the same words, direction and take sound the same). */
  seed?: number;
  /** VoiceStudio: the creator's own recording this was made from (a file in the board's performed/ folder), its delivery kept. */
  performed?: string;
  id: string;
  title: string;
  start: number;
  slot?: number;
  /** How long the audio runs. */
  seconds: number;
  speed: number;
  voice: string;
  /** What was spoken, after numbers were written out: a clip whose text changes needs speaking again. */
  text: string;
  file: string;
  /** ElevenLabs: how the voice was set, which take of the sentence this is, and whether its word timings were saved. */
  eleven?: ElevenSettings;
  take?: number;
  /** ElevenLabs: the take its voice run spoke, which plays again when no take is picked (a pick undone, say). */
  spoken?: number;
  aligned?: boolean;
  /** A recording (the `mic` engine): when the take placed was last changed, its trim or its words (RecordedTake.edited). */
  recorded?: number;
  /** A recording heard in another voice: which (convertKey); none in the narrator's own. */
  converted?: string;
  /** A recording placed over a voice engine's read: that read, kept beside it, for the recording studio to play to compare. */
  generated?: GeneratedRead;
  /** The pauses inside its audio, from the audio analysis: where the Editor's pause edits cut it (src/editor/cut.ts). */
  silences?: Silence[];
  /** Its noise taken out (tools/voice-noise.ts): how noisy it was and is; the audio as it came is kept in raw/ beside it. */
  cleaned?: CleanedClip;
}

/** A voice engine's read of a line: what it said, in which voice, and its file beside the voice-over's clips. */
export type GeneratedRead = Pick<SpokenClip, 'engine' | 'model' | 'voice' | 'speed' | 'seconds' | 'text' | 'file'>;

export interface VoiceManifest {
  script: string;
  model: string;
  /** The whole voice-over, every clip at its start time. */
  track?: string;
  /** When its clips last changed (epoch ms): spoken, or a take picked. */
  built?: number;
  /** When the track was last mixed again from the cut alone, its clips unchanged (the Editor's edits). */
  mixed?: number;
  clips: SpokenClip[];
}

/** The version of the whole track, for its URL: it changes whenever the track is written again. */
export const trackVersion = (manifest: Pick<VoiceManifest, 'built' | 'mixed'>) => Math.max(manifest.built ?? 0, manifest.mixed ?? 0) || undefined;

export interface VoiceJob { kind?: 'narration' | 'preview' | 'dub' | /** Taking noise out of clips, or putting them back. */ 'noise'; /** The dub a dub job speaks. */ dub?: string; id: string; board: string; started: number; total: number; done: SpokenClip[];
  /** Once every clip is spoken: what the job does before it ends (the cut laid out on the new audio, the synced scenes solved again on it). */ phase?: string }
/** A job speaking the board's own narration: not a preview, not a dub, and not noise being taken out. */
export const narrationJob = (job?: VoiceJob | null) => !!job && job.kind !== 'preview' && job.kind !== 'dub' && job.kind !== 'noise';
export interface VoiceDone { /** Of a job that was not speaking. */ kind?: 'noise'; id: string; board: string; finished: number; error?: string }

/** ElevenLabs runs spend characters: the most a run may use, and the clips to speak as a new take. */
export interface GenerateOptions { budget?: number; newTake?: string[]; /** Recording: speak these lines, the ones without a take, in the narrator's cloned voice. */ cloned?: boolean;
  /** Recording: speak these lines, the ones without a take, in the voice the board had before the microphone (VoiceSettings.generated). */ standIn?: boolean }
/** The sample phrase spoken in one mix of moods, kept: heard again for nothing. */
export interface EmotionPreview { key: string; url: string; seconds: number; emotions: string[] }
export interface EmotionLibrary { phrase: string; total: number; ready: EmotionPreview[]; sentence?: EmotionPreview[]; building: { done: number; total: number; current: string } | null; error?: string }
export interface ElevenVoice { id: string; name: string; category: string; labels: Record<string, string>; previewUrl?: string }
export interface ElevenQuota { used: number; limit: number; resets?: number }
/** The VoiceStudio app's saved voice profiles (cloned and designed voices) and the engines it speaks with. */
export interface StudioCatalog { voices: { id: string; name: string; language?: string }[]; models: string[] }

export interface VoiceEngineStatus { ready: boolean; problems: { message: string; fix?: string; install?: string }[]; voices: string[] }
export interface VoicePreview { url: string; key: string; seconds: number }
export interface VoiceStatus {
  engines?: Record<VoiceEngine, VoiceEngineStatus>;
  ready: boolean;
  problems: { message: string; fix?: string; install?: string }[];
  /** English voices in the downloaded pack. */
  voices: string[];
  job: VoiceJob | null;
  last: VoiceDone | null;
  /** The board's voice-over as it is on disk. */
  manifest: VoiceManifest | null;
  /** The narrator's recorded takes the cloned voice (XTTS-v2's `you`) is taken from: how many, and how long together. */
  clone?: { seconds: number; takes: number };
  /** Each dub's audio as it is on disk (renders/voice/<board>/dubs/<id>/), by dub id. */
  dubs?: Record<string, VoiceManifest | null>;
}

export interface VideoRequest {
  board: string;
  width: number;
  height: number;
  fps: number;
  /** Seconds of the storyboard the video covers. */
  from: number;
  to: number;
  /**
   * A video cut together from these stretches of the storyboard, in order (a Short, src/storyboard/shorts.ts), each
   * coming in from the one before on a cut or a crossfade of `fade` seconds; from–to then only spans them.
   */
  segments?: { from: number; to: number; fade?: number }[];
  /** With segments: the Short (its id) whose loop this is: its own first and last lines, its music come round to the start. */
  loop?: string;
  /** Mix in the voice-over at this volume (0–2); none for a silent video. */
  volume?: number;
  /** Mix in the background score saved in the Sound workspace. */
  music?: boolean;
  /** Mix in current timed sound effects saved in the Sound workspace. */
  effects?: boolean;
  /** Add the voice-over's text as a subtitle track and an .srt file. */
  subtitles: boolean;
  /** The video in this dub's language: its voice, and its picture slowed where its sentences run longer (src/storyboard/dub.ts). */
  dub?: string;
  /** What the file is called, before the date is added. */
  label: string;
  /** A review copy: the start answers with the voice-over's lines as cues, to burn into the picture. */
  review?: boolean;
  /** The AAC bitrate in kbit/s; 192 when not given. */
  audioKbps?: number;
}

export interface VideoFile { name: string; url: string; bytes: number; created: number; subtitles?: string }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? serverError(res));
  return res.json() as Promise<T>;
}
const send = (body: unknown) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Where a voice-over file is served, with the build time so a new take is never a cached old one. */
export const voiceUrl = (board: string, file: string, built?: number) => `/api/voice/${encodeURIComponent(board)}/${encodeURIComponent(file)}${built ? `?v=${built}` : ''}`;

export const voiceApi = {
  preview: (settings: VoiceIdentity & { speed: number }, signal?: AbortSignal) => apiFetch('/api/voice/preview', { ...send(settings), signal }).then(r => json<VoicePreview>(r)),
  /** A line heard in the narrator's cloned voice (XTTS-v2 from their takes, this board's first), spoken once and kept. */
  cloneLine: (board: string, text: string) => apiFetch('/api/voice/clone/line', send({ board, text })).then(r => json<VoicePreview>(r)),
  /** The mixes of moods already spoken as previews (one sample phrase, the board's VoiceStudio voice), and a build of the rest in progress. */
  emotionLibrary: (board: string, words?: string, seed?: number) => apiFetch(`/api/voice/emotion-library?board=${encodeURIComponent(board)}${words ? `&words=${encodeURIComponent(words)}` : ''}${words && seed !== undefined ? `&seed=${seed}` : ''}`).then(r => json<EmotionLibrary>(r)),
  buildEmotionLibrary: (board: string, action: 'build' | 'stop') => apiFetch('/api/voice/emotion-library', send({ board, action })).then(r => json<{ ok: boolean }>(r)),
  /** One mix, spoken now if it is not in the library yet; with `words`, those words in it instead of the sample (kept, not listed). */
  emotionPreview: (board: string, emotions: string[], words?: string, seed?: number) => apiFetch('/api/voice/emotion-preview', send({ board, emotions, ...(words && { words, ...(seed !== undefined && { seed }) }) })).then(r => json<EmotionPreview>(r)),
  cancelPreview: () => apiFetch('/api/voice/preview/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  rewrite: (board: string, scene: string, prompt: string) => apiFetch('/api/voice/rewrite', send({ board, scene, prompt })).then(r => json<{ narration: NarrationItem[]; revision: number }>(r)),
  status: (board: string) => apiFetch(`/api/voice/status?board=${encodeURIComponent(board)}`).then(r => json<VoiceStatus>(r)),
  /** Speak the board's saved script: every clip, or only these. */
  generate: (board: string, only?: string[], options: GenerateOptions = {}) => apiFetch('/api/voice/generate', send({ board, ...(only && { only }), ...options })).then(r => json<VoiceJob>(r)),
  generateSection: (board: string, scene: string, options: GenerateOptions = {}) => apiFetch('/api/voice/generate', send({ board, scene, ...options })).then(r => json<VoiceJob>(r)),
  /** Speak a dub's sentences: those still to speak (of one scene, or these), with their words and its voice now. */
  generateDub: (board: string, dub: string, which: { scene?: string; only?: string[] } = {}, options: GenerateOptions = {}) => apiFetch('/api/voice/dub/generate', send({ board, dub, ...which, ...options })).then(r => json<VoiceJob>(r)),
  /** Translate these scenes' narration into a dub's language, by clip id; nothing is saved. */
  translateDub: (board: string, dub: string, scenes: string[], language?: string) => apiFetch('/api/voice/dub/translate', send({ board, dub, scenes, ...(language && { language }) })).then(r => json<{ lines: Record<string, string> }>(r)),
  /** How noisy each clip is in its pauses, the noisiest first (a dub's clips with `dub`). */
  noise: (board: string, dub?: string) => apiFetch(`/api/voice/noise?board=${encodeURIComponent(board)}${dub ? `&dub=${encodeURIComponent(dub)}` : ''}`).then(r => json<BoardNoise>(r)),
  /** The noise taken out of these clips, or of every clip as noisy as `verdict` or noisier; the audio as it came is kept. */
  cleanNoise: (board: string, which: { clips?: string[]; verdict?: NoiseVerdict }, dub?: string) => apiFetch('/api/voice/noise/clean', send({ board, ...which, ...(dub && { dub }) })).then(r => json<VoiceJob>(r)),
  /** The audio as it came, back in place of the cleaned clips (these, or all of them). */
  restoreNoise: (board: string, clips?: string[], dub?: string) => apiFetch('/api/voice/noise/restore', send({ board, ...(clips && { clips }), ...(dub && { dub }) })).then(r => json<VoiceJob>(r)),
  elevenVoices: () => apiFetch('/api/voice/eleven/voices').then(r => json<ElevenVoice[]>(r)),
  studioVoices: () => apiFetch('/api/voice/voicestudio/voices').then(r => json<StudioCatalog>(r)),
  elevenQuota: () => apiFetch('/api/voice/eleven/quota').then(r => json<ElevenQuota>(r)),
  cancel: () => apiFetch('/api/voice/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  /** The narrator's recorded takes of each line (src/voice/recording.ts). */
  recordings: (board: string) => apiFetch(`/api/voice/record/takes?board=${encodeURIComponent(board)}`).then(r => json<Recordings>(r)),
  /** A new take of a line, read with these words, as a 16-bit mono WAV: it becomes the take in use. */
  addTake: (board: string, clip: string, text: string, wav: ArrayBuffer) => apiFetch(`/api/voice/record/take?board=${encodeURIComponent(board)}&clip=${encodeURIComponent(clip)}`, {
    method: 'POST', headers: { 'Content-Type': 'audio/wav', 'X-Line-Text': encodeURIComponent(text) }, body: wav,
  }).then(r => json<{ recordings: Recordings; take: RecordedTake }>(r)),
  /** A sentence performed: the voice reads it right, with the recording's (16-bit mono WAV) tone and stress, in place of the spoken one; `seed` is the take of the voice's reading. */
  perform: (board: string, clip: string, wav: ArrayBuffer, seed?: number) => apiFetch(`/api/voice/perform?board=${encodeURIComponent(board)}&clip=${encodeURIComponent(clip)}${seed !== undefined ? `&seed=${seed}` : ''}`, {
    method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav,
  }).then(r => json<unknown>(r)),
  /** The same heard first (a WAV, kept: using it afterwards does nothing again). */
  performPreview: (board: string, clip: string, seed: number, wav: ArrayBuffer) => apiFetch(`/api/voice/perform-preview?board=${encodeURIComponent(board)}&clip=${encodeURIComponent(clip)}&seed=${seed}`, {
    method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav,
  }).then(async r => { if (!r.ok) throw new Error((await r.json().catch(() => ({})) as { error?: string }).error ?? serverError(r)); return r.blob(); }),
  /** A section read in one take, as a 16-bit mono WAV: cut into these lines (by their words, the marks, or the pauses), a new take of each. */
  addSceneTake: (board: string, scene: string, clips: string[], marks: number[], wav: ArrayBuffer) => apiFetch(`/api/voice/record/scene?board=${encodeURIComponent(board)}&scene=${encodeURIComponent(scene)}`, {
    method: 'POST', headers: { 'Content-Type': 'audio/wav', 'X-Lines': encodeURIComponent(JSON.stringify(clips)), 'X-Marks': encodeURIComponent(JSON.stringify(marks)) }, body: wav,
  }).then(r => json<{ recordings: Recordings; split: SceneSplit; takes: { clip: string; take: number }[] }>(r)),
  editTake: (board: string, edit: TakeEdit) => apiFetch('/api/voice/record/edit', send({ board, ...edit })).then(r => json<Recordings>(r)),
  /** A take heard in the voice the board's recordings are converted to, as it would be placed; ElevenLabs credits only once for each take. */
  convertTake: (board: string, clip: string, take: number, budget?: number, signal?: AbortSignal) =>
    apiFetch('/api/voice/record/convert', { ...send({ board, clip, take, ...(budget !== undefined && { budget }) }), signal }).then(r => json<{ url: string; seconds: number; cached: boolean }>(r)),
};

/** A recorded take as it was recorded, before its trim; `edited` so a changed take is never a cached one. */
export const takeUrl = (board: string, clip: string, take: number, edited?: number) =>
  `/api/voice/record/${encodeURIComponent(board)}/${encodeURIComponent(clip)}/${take}.wav${edited ? `?v=${edited}` : ''}`;

export const videoApi = {
  start: (request: VideoRequest) => apiFetch('/api/video/start', send(request)).then(r => json<{ id: string; cues?: Cue[] }>(r)),
  /** Append encoded H.264 (Annex B) to the session, in order. */
  chunk: (id: string, bytes: Uint8Array<ArrayBuffer>) => apiFetch(`/api/video/${id}/chunk`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: bytes }).then(r => json<{ bytes: number }>(r)),
  finish: (id: string) => apiFetch(`/api/video/${id}/finish`, { method: 'POST' }).then(r => json<VideoFile>(r)),
  cancel: (id: string) => apiFetch(`/api/video/${id}/cancel`, { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  list: (board: string) => apiFetch(`/api/video/files?board=${encodeURIComponent(board)}`).then(r => json<VideoFile[]>(r)),
  /** Delete an exported video and its subtitles. */
  remove: (name: string) => apiFetch(`/api/video/file/${encodeURIComponent(name)}`, { method: 'DELETE' }).then(r => json<{ ok: boolean }>(r)),
};
