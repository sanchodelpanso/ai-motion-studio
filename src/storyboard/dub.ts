// A dub: the video in another language, its narration translated and spoken by a voice of its own, over the same
// pictures. The board's own cut stays the master; a dub keeps only its translation and its voice (Dub in types.ts),
// and what it plays is worked out here from those and its audio, wherever it plays (the 2D animatic, the export).
//
// Each translated sentence starts where the board's does, unless the one before it is still being spoken: then it
// starts a breath after, and the picture waits for it, slowed down evenly (or held before its next beat, with
// pacing "hold"). The picture is never sped up and a sentence never starts early, so what lands on a word in the
// board still lands on it. A sentence not translated or not spoken yet keeps the board's length, in silence.
import { BREATH } from '../editor/cut.ts';
import { sameVoice, type VoiceIdentity } from '../voice/engines.ts';
import type { SpokenClip, VoiceManifest } from '../voice/api.ts';
import { speakable, type VoiceClip, type VoiceScript } from '../voice/script.ts';
import { narrationClipId } from './narration.ts';
import { DEFAULT_DUCK, durationOf, isPause, narrationParts, type Cue, type Dub, type DubClock, type StoryEdit, type StoryScene, type StoryboardDoc } from './types.ts';
import { mapTime, milliseconds, timingSignature } from './voice-timing.ts';

/** A dub's folder inside the board's voice-over folder (renders/voice/<board>/). */
export const dubFolder = (id: string) => `dubs/${id}`;

/** What a translated sentence is spoken as: a clip whose text differs speaks older words. */
export const dubSpoken = (dub: Dub, text: string) => speakable(text, { numbers: dub.voice.numbers ?? true });

/** The voice a dub speaks with, as its clips record it. */
export const dubIdentity = (dub: Dub): VoiceIdentity => ({ engine: dub.voice.engine, voice: dub.voice.voice, instructions: dub.voice.instructions, model: dub.voice.model, eleven: dub.voice.eleven });

/** The sentences a dub speaks, in the board's order and at its times: every one translated. */
export function dubScript(doc: StoryboardDoc, dub: Dub): VoiceScript {
  const clips: VoiceClip[] = [];
  for (const scene of doc.scenes) for (const part of narrationParts(scene)) {
    const id = narrationClipId(scene.id, part.id), text = part.pause ? '' : dub.lines[id]?.trim();
    if (text) clips.push({ id, title: scene.title, start: +(scene.start + part.a * durationOf(scene)).toFixed(3), text });
  }
  clips.forEach((c, k) => { c.slot = +((clips[k + 1]?.start ?? doc.duration) - c.start).toFixed(3); });
  return { title: `${doc.title} (${dub.language})`, format: 'narration', clips, runtime: doc.duration };
}

/**
 * Where a translated sentence stands. `untranslated`: no translation; `unspoken`: no audio; `stale`: its audio speaks
 * older words. Only `spoken` plays; `otherVoice` says it was spoken in another voice or at another pace than the dub's now.
 */
export type DubLineState = 'untranslated' | 'unspoken' | 'stale' | 'spoken';
export interface DubLine {
  id: string;
  part: string;
  board: { text: string; start: number; end: number };
  text?: string;
  state: DubLineState;
  otherVoice?: boolean;
  /** In the dub's scene. */
  start: number;
  end: number;
  /** How much later than the board's sentence it starts: the sentences before it ran long. */
  late: number;
}
export interface DubScene { id: string; board: number; duration: number; lines: DubLine[] }
export interface Dubbed {
  /** The board as the dub plays it: its scenes retimed, the translation as their narration, the dub's voice. */
  doc: StoryboardDoc;
  /** The dub's audio, each clip placed where the dub plays it. */
  voice: VoiceManifest | null;
  scenes: DubScene[];
  /** [board seconds, dub seconds] points over the whole video. */
  clock: [number, number][];
}

/** The playhead moved from one timing of the video to another (null is the board's own), at the same moment of it. */
export function sameMoment(t: number, from: Dubbed | null, to: Dubbed | null) {
  const board = from ? mapTime(t, from.clock.map(([a, b]) => [b, a])) : t;
  return to ? mapTime(board, to.clock) : board;
}

export function dubbedBoard(doc: StoryboardDoc, dub: Dub, manifest: VoiceManifest | null): Dubbed {
  const audio = new Map((manifest?.clips ?? []).map(c => [c.id, c])), identity = dubIdentity(dub);
  const fill = dub.pacing === 'hold' ? {} : { fill: 'stretch' as const };
  const clock: [number, number][] = [], placed: SpokenClip[] = [], report: DubScene[] = [];
  let cursor = 0;
  const scenes = doc.scenes.map((was): StoryScene => {
    const d = durationOf(was), parts = narrationParts(was);
    const timing: { id: string; start: number; end: number }[] = [], lines: DubLine[] = [], points: [number, number][] = [[0, 0]];
    let shift = 0, end = 0, spokeLast = false, boardEnd = 0;
    for (const p of parts) {
      const a = p.a * d, b = p.b * d, id = narrationClipId(was.id, p.id);
      if (p.pause) {
        const start = Math.max(a + shift, end);
        shift = start - a; end = start + (b - a); spokeLast = false;
        timing.push({ id: p.id, start: milliseconds(start), end: milliseconds(end) });
      } else {
        const text = dub.lines[id]?.trim(), clip = text ? audio.get(id) : undefined, current = clip && clip.text === dubSpoken(dub, text!);
        const state: DubLineState = !text ? 'untranslated' : !clip ? 'unspoken' : current ? 'spoken' : 'stale';
        // As long as the board's breath between two sentences, never longer than the usual one.
        const breath = spokeLast ? Math.min(BREATH, Math.max(0, a - boardEnd)) : 0;
        const start = Math.max(a + shift, end + breath);
        shift = start - a; end = start + (current ? clip!.seconds : b - a); spokeLast = true;
        timing.push({ id: p.id, start: milliseconds(start), end: milliseconds(end) });
        lines.push({ id, part: p.id, board: { text: p.text, start: milliseconds(a), end: milliseconds(b) }, ...(text && { text }), state,
          ...(current && (!sameVoice(clip!, identity) || Math.abs(clip!.speed - dub.voice.speed) > 0.001) && { otherVoice: true }),
          start: milliseconds(start), end: milliseconds(end), late: milliseconds(shift) });
        if (current) placed.push({ ...clip!, start: milliseconds(cursor + start), file: `${dubFolder(dub.id)}/${clip!.file}` });
      }
      boardEnd = b;
      if (a > points.at(-1)![0]) points.push([milliseconds(a), milliseconds(a + shift)]);
    }
    // What plays after the last sentence plays out in full after the translated one.
    const length = milliseconds(Math.max(d + shift, end + d - boardEnd));
    if (d > points.at(-1)![0]) points.push([milliseconds(d), length]); else points[points.length - 1] = [milliseconds(d), length];
    const start = milliseconds(cursor);
    for (const [x, y] of points) clock.push([milliseconds(was.start + x), milliseconds(start + y)]);
    report.push({ id: was.id, board: d, duration: length, lines });
    cursor = milliseconds(start + length);

    const narration = was.narration.map(n => isPause(n) ? n : { id: n.id, say: dub.lines[narrationClipId(was.id, n.id)]?.trim() || n.say });
    const move = (cues?: Cue[]) => cues?.map((c): Cue => c[2] ? [milliseconds(mapTime(c[0], points)), c[1], c[2]] : [milliseconds(mapTime(c[0], points)), c[1]]);
    const slowed = Math.abs(length - d) > 0.001 || points.some(([x, y]) => Math.abs(x - y) > 0.001);
    const dubClock: DubClock | undefined = slowed ? { duration: d, points, ...fill } : undefined;
    const { dubClock: _, ...rest } = was;
    const scene: StoryScene = { ...rest, narration, start, end: cursor, ...(dubClock && { dubClock }),
      ...(was.beats && { beats: move(was.beats), visuals: move(was.beats)!.map(([t, text]) => `${t.toFixed(1)}s ${text}`) }),
      ...(was.type && { type: move(was.type) }), ...(was.sfx && { sfx: move(was.sfx) }) };
    return { ...scene, voiceTiming: { signature: timingSignature(scene), duration: length, parts: timing } };
  });

  // Each clip's slot runs to the next one, as the board's narration has it.
  placed.forEach((c, k) => { c.slot = milliseconds((placed[k + 1]?.start ?? cursor) - c.start); });
  const at = (t: number) => milliseconds(mapTime(t, clock));
  return {
    doc: { ...doc, scenes, duration: cursor, voice: { script: '', source: 'narration', ...dub.voice }, edit: dubEdit(doc.edit, at),
      // Edit notes at the same moments of the video (a note added while the dub plays is saved back on the board's timing).
      ...(doc.sequence?.notes && { sequence: { ...doc.sequence, notes: doc.sequence.notes.map(n => ({ ...n, start: at(n.start), end: at(n.end) })) } }) },
    voice: manifest && { ...manifest, script: `${doc.title} (${dub.language})`, track: undefined, clips: placed },
    scenes: report, clock,
  };
}

/**
 * The board's edits that still mean something under the dub: levels, ducking, effects, and music and markers at the
 * same moments. What was cut inside the board's own clips, and the lengths asked of its scenes, are its own.
 */
function dubEdit(edit: StoryEdit | undefined, at: (t: number) => number): StoryEdit | undefined {
  if (!edit) return undefined;
  const edited = Object.keys(edit).some(k => k !== 'version' && k !== 'markers');
  return {
    version: 1, ...(edit.buses && { buses: edit.buses }), ...(edited && { duck: edit.duck ?? DEFAULT_DUCK }), ...(edit.effects && { effects: edit.effects }),
    ...(edit.music && { music: edit.music.map(c => ({ ...c, start: at(c.start), end: at(c.end) })) }),
    ...(edit.markers && { markers: edit.markers.map(m => ({ ...m, t: at(m.t) })) }),
  };
}

/** A dub at a glance: how much is translated and spoken, how much longer it plays, and how many scenes slow down for it. */
export function dubSummary(doc: StoryboardDoc, dubbed: Dubbed) {
  const lines = dubbed.scenes.flatMap(s => s.lines), count = (state: DubLineState) => lines.filter(l => l.state === state).length;
  return {
    lines: lines.length, spoken: count('spoken'), unspoken: count('unspoken'), stale: count('stale'), untranslated: count('untranslated'),
    otherVoice: lines.filter(l => l.otherVoice).length,
    board: doc.duration, duration: dubbed.doc.duration,
    slowed: dubbed.scenes.filter(s => s.duration - s.board > 0.05).length,
  };
}

/** Whether a dub's voice-over is whole: every sentence the board speaks is translated, and spoken in its words now. */
export function dubSpokenWhole(play: StoryboardDoc, dub: Dub, voice: VoiceManifest | null) {
  const placed = new Set(voice?.clips.map(c => c.id));
  return play.scenes.every(s => s.narration.every(n => isPause(n) || placed.has(narrationClipId(s.id, n.id)) && !!dub.lines[narrationClipId(s.id, n.id)]?.trim()));
}

/** The sentences a dub's voice run would speak: translated, and without audio of their words in the dub's voice now. */
export function dubToSpeak(dubbed: Dubbed, scene?: string) {
  return dubbed.scenes.filter(s => !scene || s.id === scene).flatMap(s => s.lines)
    .filter(l => l.state === 'unspoken' || l.state === 'stale' || l.otherVoice).map(l => l.id);
}
