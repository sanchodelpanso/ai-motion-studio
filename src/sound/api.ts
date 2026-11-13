import type { StoryboardDoc } from '../storyboard/types.ts';
import { apiFetch, serverError } from '../api-fetch.ts';

export interface SoundAsset {
  file: string;
  prompt: string;
  model: string;
  built: number;
  uploaded?: boolean;
}

export interface SoundEffectAsset extends SoundAsset {
  id: string;
  scene: string;
  cue: number;
  /** Absolute time on the storyboard timeline. */
  at: number;
  /** The saved cue text, used to spot an out-of-date generated effect. */
  text: string;
}

export interface SoundManifest {
  built: number;
  musicVolume: number;
  effectsVolume: number;
  /** The board's track: what a board without music cues loops under the whole video. */
  music?: SoundAsset;
  /** Every track made or uploaded for the board, kept to place in sections (ED-10); the board's track among them. */
  library?: SoundAsset[];
  effects: SoundEffectAsset[];
}

export interface SoundStatus {
  /** At least one generator is ready; uploads need neither. */
  ready: boolean;
  problem?: string;
  musicModel: string;
  effectsModel: string;
  providers: Record<SoundProvider, { ready: boolean; problem?: string; install?: string; musicModel: string; effectsModel: string }>;
  manifest: SoundManifest | null;
}

export type SoundProvider = 'local' | 'elevenlabs';

export interface CurrentSoundEffect extends SoundEffectAsset {
  url: string;
}

const enc = encodeURIComponent;
const json = async <T>(res: Response): Promise<T> => {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? serverError(res));
  return res.json() as Promise<T>;
};
const post = (body: unknown) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const soundUrl = (board: string, file: string, built?: number) => `/api/sound/${enc(board)}/${file.split('/').map(enc).join('/')}${built ? `?v=${built}` : ''}`;
export const effectId = (scene: string, cue: number) => `${scene}-${cue}`;

/** Generated effects which still describe their cue in the current cut, each at the time its cue is now. */
export function currentSoundEffects(doc: StoryboardDoc, manifest?: SoundManifest | null): CurrentSoundEffect[] {
  if (!manifest) return [];
  return manifest.effects.flatMap(effect => {
    const scene = doc.scenes.find(s => s.id === effect.scene), cue = scene?.sfx?.[effect.cue];
    // The effect belongs to its cue while the cue says the same; it plays wherever the cue is now (a retimed scene
    // moves its cues, and the sound with them).
    if (!scene || !cue || cue[1] !== effect.text) return [];
    return [{ ...effect, at: Math.round((scene.start + cue[0]) * 1000) / 1000, url: soundUrl(doc.id, effect.file, effect.built) }];
  });
}

export const soundApi = {
  status: (board: string) => apiFetch(`/api/sound/status?board=${enc(board)}`).then(r => json<SoundStatus>(r)),
  /** A track for the whole video, or with `section` one for a section alone, kept in the library. */
  music: (board: string, prompt: string, seconds: number, provider: SoundProvider, section = false) => apiFetch('/api/sound/music', post({ board, prompt, seconds, provider, ...(section && { section }) })).then(r => json<SoundManifest>(r)),
  effect: (board: string, scene: string, cue: number, prompt: string, provider: SoundProvider) => apiFetch('/api/sound/effect', post({ board, scene, cue, prompt, provider })).then(r => json<SoundManifest>(r)),
  settings: (board: string, musicVolume: number, effectsVolume: number) => apiFetch('/api/sound/settings', post({ board, musicVolume, effectsVolume })).then(r => json<SoundManifest>(r)),
  /** Removes an effect, or a track of the library (the board's track when `id` is left out). */
  remove: (board: string, kind: 'music' | 'effect', id?: string) => apiFetch('/api/sound/remove', post({ board, kind, id })).then(r => json<SoundManifest>(r)),
  /** Makes a track of the library the board's track. */
  use: (board: string, file: string) => apiFetch('/api/sound/use', post({ board, file })).then(r => json<SoundManifest>(r)),
  upload: (board: string, kind: 'music' | 'effect', file: File, meta: { scene?: string; cue?: number; prompt?: string } = {}) => {
    const q = new URLSearchParams({ board, kind, name: file.name, type: file.type, ...(meta.scene && { scene: meta.scene }), ...(meta.cue !== undefined && { cue: String(meta.cue) }), ...(meta.prompt && { prompt: meta.prompt }) });
    return apiFetch(`/api/sound/upload?${q}`, { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file }).then(r => json<SoundManifest>(r));
  },
};
