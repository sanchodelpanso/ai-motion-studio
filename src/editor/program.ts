// The cut as it plays: every sound piece and every scene at its place on the timeline, resolved from the board,
// its audio and the creator's edits (docs/editor-implementation-plan.md, ED-03). The Editor, Review's preview and
// the export all read this one Program, so what is heard while editing is what the video carries.
// Pure and deterministic: the same board, audio and edits always resolve to the same Program.
import { currentSoundEffects, type SoundManifest } from '../sound/api.ts';
import type { VoiceManifest } from '../voice/api.ts';
import { DEFAULT_DUCK, EDIT_BUSES, chapterEnd, chapterStart, durationOf, type DuckSettings, type EditBus, type MusicCue, type SectionRef, type StoryboardDoc } from '../storyboard/types.ts';
import { matchingClips } from '../storyboard/voice-timing.ts';
import { voiceSource } from '../storyboard/narration.ts';
import { clipParts, cutClip, type ClipGap } from './cut.ts';
import { solveScenes, withSolved, type SceneSolution } from './condense.ts';
import { MICRO_FADE } from './envelope.ts';

/** A scene's place in the cut, and its clock: [timeline seconds into the scene, source seconds] points. */
export interface ProgramScene { scene: string; start: number; end: number; clock: [number, number][] }
/** Part of a voice clip: [srcIn, srcOut) of its file, played from `start`. */
export interface VoicePiece { clip: string; file: string; start: number; srcIn: number; srcOut: number; gain: number; fadeIn: number; fadeOut: number }
export interface MusicPiece { cue: string; file: string; start: number; end: number; srcIn: number; loop: boolean; gain: number; fadeIn: number; fadeOut: number; duck: boolean }
/** A sound effect; without srcOut it plays to the end of its file. */
export interface EffectPiece { id: string; file: string; start: number; srcIn: number; srcOut?: number; gain: number }
/** A voice clip as a whole: where it starts playing, for how long, and the pauses inside it as they play. */
export interface VoiceClipPlacement { clip: string; file: string; start: number; length: number; seconds: number; gaps: ClipGap[]; unmatched: string[] }

export interface Program {
  duration: number;
  scenes: ProgramScene[];
  voice: VoicePiece[];
  /** The clips the voice pieces are cut from, one to a clip. */
  clips: VoiceClipPlacement[];
  music: MusicPiece[];
  effects: EffectPiece[];
  /** The effects left out of the cut (muted): silent everywhere, shown dimmed on the timeline to switch back on. */
  mutedEffects?: EffectPiece[];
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
  // Markers alone change nothing that plays: such a cut is still unedited.
  const cutEdited = !!edit && Object.keys(edit).some(k => k !== 'version' && k !== 'markers');
  const levelsBefore: Record<EditBus, number> = {
    voice: 0, master: 0,
    music: toDb(sound?.musicVolume ?? MUSIC_VOLUME), effects: toDb(sound?.effectsVolume ?? EFFECTS_VOLUME),
  };
  const buses = { ...levelsBefore };
  for (const bus of EDIT_BUSES) if (edit?.buses?.[bus] !== undefined) buses[bus] = edit.buses[bus]!;

  const scenes: ProgramScene[] = doc.scenes.map(s => ({ scene: s.id, start: s.start, end: s.end, clock: [[0, 0], [durationOf(s), durationOf(s)]] }));

  // The voice plays clip by clip where it still lines up with the cut: a sentence reworded since it was spoken drops
  // out with its scene until it is spoken again, and the rest plays on.
  const spoken = matchingClips(doc, voice);
  // A laid-out board starts a trimmed clip where the clip starts (what follows moves up); a script's clips keep their
  // place, so a trimmed start leaves silence before it.
  const laidOut = voiceSource(doc) === 'narration';
  const clips: VoiceClipPlacement[] = [];
  // Scenes given a length have pauses inside their clips condensed or lengthened by the solver, as the layout has them.
  const solved = laidOut && voice ? solveScenes(doc, new Map(voice.clips.map(c => [c.id, c]))) : new Map<string, SceneSolution>();
  const voicePieces = spoken.flatMap((clip): VoicePiece[] => {
    const e = edit?.clips?.[clip.id] ?? {}, fitted = solved.get(clipParts(clip.id).scene)?.clips[clip.id];
    const cut = cutClip(clip.seconds, withSolved(e, fitted), clip.silences), start = clip.start + (e.offset ?? 0) + (laidOut ? 0 : Math.min(e.trimIn ?? 0, clip.seconds));
    if (cut.length <= 0) return [];
    // Which pauses were set by hand, and which by fitting the scene to its length.
    const hand = fitted ? new Set(cutClip(clip.seconds, e, clip.silences).gaps.filter(g => g.edited).map(g => g.anchor)) : null;
    const gaps = hand ? cut.gaps.map(g => g.edited && !hand.has(g.anchor) ? { ...g, edited: false, fitted: true } : g) : cut.gaps;
    clips.push({ clip: clip.id, file: clip.file, start: ms(start), length: ms(cut.length), seconds: clip.seconds, gaps, unmatched: cut.unmatched });
    const last = cut.pieces.length - 1;
    return cut.pieces.map((p, k) => ({
      clip: clip.id, file: clip.file, start: ms(start + p.at), srcIn: p.srcIn, srcOut: p.srcOut, gain: e.gain ?? 0,
      // The clip's own fades at its ends. A cut inside it, or a trim into it, fades over a few milliseconds so it never clicks.
      fadeIn: k === 0 ? Math.max(e.fadeIn ?? 0, p.srcIn > 0 ? MICRO_FADE : 0) : MICRO_FADE,
      fadeOut: k === last ? Math.max(e.fadeOut ?? 0, p.srcOut < clip.seconds ? MICRO_FADE : 0) : MICRO_FADE,
    }));
  });

  // Unedited, the board's one music track loops from the start under the whole video. Edited, the cues lie where their
  // sections are now (ED-10), each of a track still in the board's library.
  const cues: MusicCue[] = edit?.music ?? (sound?.music ? [{ id: 'music', asset: sound.music.file, start: 0, end: doc.duration, loop: true }] : []);
  const library = sound?.library ? new Set([...sound.library, ...(sound.music ? [sound.music] : [])].map(t => t.file)) : null;
  const music: MusicPiece[] = cues.filter(c => !library || library.has(c.asset)).map(c => {
    const at = c.anchor && sectionSpan(doc, c.anchor.from, c.anchor.to);
    return { cue: c.id, file: c.asset, start: at ? at[0] : c.start, end: Math.min(at ? at[1] : c.end, doc.duration), srcIn: c.srcIn ?? 0, loop: c.loop ?? false,
      gain: c.gain ?? 0, fadeIn: c.fadeIn ?? 0, fadeOut: c.fadeOut ?? 0, duck: c.duck ?? true, crossfade: c.crossfade ?? 0 };
  }).filter(m => m.end > m.start).sort((a, b) => a.start - b.start).map(({ crossfade, ...m }, i, all) => {
    // A crossfade with the cue before: this one comes in half of it early, as that one runs half of it on, both on
    // equal-power fades, so the music keeps its loudness through the change.
    const prev = all[i - 1], next = all[i + 1], into = prev && crossfade > 0 && prev.end >= m.start - 1e-3 ? crossfade : 0;
    const out = next && next.crossfade > 0 && m.end >= next.start - 1e-3 ? next.crossfade : 0;
    return { ...m, start: ms(Math.max(0, m.start - into / 2)), end: ms(Math.min(doc.duration, m.end + out / 2)), fadeIn: Math.max(m.fadeIn, into), fadeOut: Math.max(m.fadeOut, out) };
  });

  const effects: EffectPiece[] = [], mutedEffects: EffectPiece[] = [];
  for (const e of currentSoundEffects(doc, sound)) {
    const x = edit?.effects?.[e.id] ?? {};
    (x.mute ? mutedEffects : effects).push({ id: e.id, file: e.file, start: ms(e.at + (x.offset ?? 0)), srcIn: 0, gain: x.gain ?? 0 });
  }

  return {
    duration: doc.duration, scenes, voice: voicePieces, clips, music, effects, mutedEffects, buses, levelsBefore,
    duck: edit?.duck ?? { ...DEFAULT_DUCK, on: cutEdited },
    edited: cutEdited,
    versions: { voice: voice?.built, sound: sound?.built },
  };
}


/**
 * A clip's words (times in its file) where they are heard on the timeline, through the pieces it plays as; null when
 * any of them is not heard (trimmed off), so a caller falls back to spreading the text over the clip.
 */
export function wordsOnTimeline(program: Pick<Program, 'voice'>, clip: string, words: { start: number; end: number }[]): { start: number; end: number }[] | null {
  const pieces = program.voice.filter(v => v.clip === clip);
  const at = (t: number) => { const p = pieces.find(v => t >= v.srcIn - 1e-6 && t <= v.srcOut + 1e-6); return p ? p.start + Math.min(Math.max(t, p.srcIn), p.srcOut) - p.srcIn : null; };
  const out: { start: number; end: number }[] = [];
  for (const w of words) { const a = at(w.start), b = at(w.end); if (a === null || b === null) return null; out.push({ start: a, end: Math.max(a, b) }); }
  return out;
}

/** Where a section is on the timeline now: from the start of `from` to the end of `to` (or of `from`); null if gone. */
export function sectionSpan(doc: StoryboardDoc, from: SectionRef, to?: SectionRef): [number, number] | null {
  const span = (r: SectionRef): [number, number] | null => {
    if (r.scene) { const s = doc.scenes.find(x => x.id === r.scene); return s ? [s.start, s.end] : null; }
    return r.chapter && doc.scenes.some(s => s.chapter === r.chapter) ? [chapterStart(doc, r.chapter), chapterEnd(doc, r.chapter)] : null;
  };
  const a = span(from), b = span(to ?? from);
  return a && b && b[1] > a[0] ? [a[0], b[1]] : null;
}
