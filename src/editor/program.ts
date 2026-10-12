// The cut as it plays: every sound piece and every scene at its place on the timeline, resolved from the board,
// its audio and the creator's edits (docs/editor-implementation-plan.md, ED-03). The Editor, Review's preview and
// the export all read this one Program, so what is heard while editing is what the video carries.
// Pure and deterministic: the same board, audio and edits always resolve to the same Program.
import { currentSoundEffects, type SoundManifest } from '../sound/api.ts';
import type { VoiceManifest } from '../voice/api.ts';
import { DEFAULT_DUCK, EDIT_BUSES, durationOf, type DuckSettings, type EditBus, type StoryboardDoc } from '../storyboard/types.ts';
import { voiceTrackMatches } from '../storyboard/voice-timing.ts';

/** A scene's place in the cut, and its clock: [timeline seconds into the scene, source seconds] points. */
export interface ProgramScene { scene: string; start: number; end: number; clock: [number, number][] }
/** Part of a voice clip: [srcIn, srcOut) of its file, played from `start`. */
export interface VoicePiece { clip: string; file: string; start: number; srcIn: number; srcOut: number; gain: number; fadeIn: number; fadeOut: number }
export interface MusicPiece { cue: string; file: string; start: number; end: number; srcIn: number; loop: boolean; gain: number; fadeIn: number; fadeOut: number; duck: boolean }
/** A sound effect; without srcOut it plays to the end of its file. */
export interface EffectPiece { id: string; file: string; start: number; srcIn: number; srcOut?: number; gain: number }

export interface Program {
  duration: number;
  scenes: ProgramScene[];
  voice: VoicePiece[];
  music: MusicPiece[];
  effects: EffectPiece[];
  /** dB. */
  buses: Record<EditBus, number>;
  /** The levels before any edit: what a fader goes back to. */
  levelsBefore: Record<EditBus, number>;
  duck: DuckSettings;
  /** Whether the creator has edited the cut: an unedited board plays exactly as before the Editor. */
  edited: boolean;
  /** Cache-busting versions of the voice and sound files. */
  versions: { voice?: number; sound?: number };
}

export interface ProgramSources { voice?: VoiceManifest | null; sound?: SoundManifest | null }

/** Levels before the Editor: what an unedited board's sound manifest plays music and effects at. */
const MUSIC_VOLUME = 0.22, EFFECTS_VOLUME = 0.75;
export const toDb = (linear: number) => linear > 0 ? 20 * Math.log10(linear) : -Infinity;
export const fromDb = (db: number) => db === -Infinity ? 0 : 10 ** (db / 20);
const ms = (n: number) => Math.round(n * 1000) / 1000;

export function resolveProgram(doc: StoryboardDoc, sources: ProgramSources = {}): Program {
  const edit = doc.edit, voice = sources.voice, sound = sources.sound;
  const levelsBefore: Record<EditBus, number> = {
    voice: 0, master: 0,
    music: toDb(sound?.musicVolume ?? MUSIC_VOLUME), effects: toDb(sound?.effectsVolume ?? EFFECTS_VOLUME),
  };
  const buses = { ...levelsBefore };
  for (const bus of EDIT_BUSES) if (edit?.buses?.[bus] !== undefined) buses[bus] = edit.buses[bus]!;

  const scenes: ProgramScene[] = doc.scenes.map(s => ({ scene: s.id, start: s.start, end: s.end, clock: [[0, 0], [durationOf(s), durationOf(s)]] }));

  // The voice plays only when its clips still line up with the cut, as the track did before the Editor.
  const spoken = voice && voiceTrackMatches(doc, voice, { settings: false }) ? voice.clips : [];
  const voicePieces = spoken.flatMap((clip): VoicePiece[] => {
    const e = edit?.clips?.[clip.id] ?? {};
    const srcIn = Math.min(e.trimIn ?? 0, clip.seconds), srcOut = Math.max(srcIn, clip.seconds - (e.trimOut ?? 0));
    if (srcOut - srcIn <= 0) return [];
    return [{ clip: clip.id, file: clip.file, start: ms(clip.start + (e.offset ?? 0) + srcIn), srcIn, srcOut, gain: e.gain ?? 0, fadeIn: e.fadeIn ?? 0, fadeOut: e.fadeOut ?? 0 }];
  });

  // Unedited, the board's one music track loops from the start under the whole video.
  const cues = edit?.music ?? (sound?.music ? [{ id: 'music', asset: sound.music.file, start: 0, end: doc.duration, loop: true }] : []);
  const music: MusicPiece[] = cues.map(c => ({
    cue: c.id, file: c.asset, start: c.start, end: Math.min(c.end, doc.duration), srcIn: c.srcIn ?? 0, loop: c.loop ?? false,
    gain: c.gain ?? 0, fadeIn: c.fadeIn ?? 0, fadeOut: c.fadeOut ?? 0, duck: c.duck ?? true,
  })).filter(m => m.end > m.start);

  const effects: EffectPiece[] = currentSoundEffects(doc, sound).flatMap(e => {
    const x = edit?.effects?.[e.id] ?? {};
    return x.mute ? [] : [{ id: e.id, file: e.file, start: ms(e.at + (x.offset ?? 0)), srcIn: 0, gain: x.gain ?? 0 }];
  });

  return {
    duration: doc.duration, scenes, voice: voicePieces, music, effects, buses, levelsBefore,
    duck: edit?.duck ?? { ...DEFAULT_DUCK, on: !!edit },
    edited: !!edit,
    versions: { voice: voice?.built, sound: sound?.built },
  };
}

