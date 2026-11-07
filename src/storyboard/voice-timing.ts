import { sameVoice } from '../voice/engines.ts';
import { BREATH, LEAD, TAIL, cutClip } from '../editor/cut.ts';
import { solveScene, withSolved } from '../editor/condense.ts';
import type { SpokenClip, VoiceManifest } from '../voice/api.ts';
import { speakable } from '../voice/script.ts';
import { boardVoiceScript, narrationClipId, voiceSource } from './narration.ts';
import { anchoredTimes, durationOf, isPause, narrationParts, pauseSeconds, type Cue, type StoryboardDoc, type StoryScene } from './types.ts';

export interface MeasuredTiming {
  signature: string;
  duration: number;
  parts: { id: string; start: number; end: number }[];
}
/**
 * How a picture made for an earlier timing of its scene plays in the current one: [scene time it was made for, scene
 * time now] points. Longer stretches hold before the next beat, unless the scene is set to slow evenly (`stretch`).
 */
export interface VisualClock { code: string; duration: number; points: [number, number][]; fill?: 'stretch' }
export const timingSignature = (scene: StoryScene) => JSON.stringify(scene.narration);
export const milliseconds = (n: number) => Math.round(n * 1000) / 1000;
/** Keys of drawings met lately: a drawing is long code, and the page asks for its key again on every render. */
const keys = new Map<string, string>();
export function codeKey(code: string) {
  const known = keys.get(code);
  if (known !== undefined) return known;
  let hash = 2166136261;
  for (let i = 0; i < code.length; i++) hash = Math.imul(hash ^ code.charCodeAt(i), 16777619);
  const key = (hash >>> 0).toString(36);
  if (keys.size > 500) keys.clear();
  keys.set(code, key);
  return key;
}

/** A monotone clock map, used both to move cues forward and sample existing artwork backward. */
export function mapTime(t: number, points: [number, number][]): number {
  if (!points.length) return t;
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [a, x] = points[i - 1], [b, y] = points[i];
    if (t <= b) return x + (y - x) * (t - a) / (b - a || 1);
  }
  return points.at(-1)![1];
}

/**
 * What else a scene's picture is made of, besides its drawings, by identity: each Blender take (by when it was
 * rendered). Each gets a clock when the scene is retimed after it.
 */
export const takeClock = (take: { id?: string; quality: string; at: number }) => `take:${take.id ?? take.quality}@${take.at}`;
const pictureCodes = (scene: StoryScene) => (scene.shot?.blender?.takes ?? []).map(takeClock);

/** The time on a clock's earlier timing that `seconds` now plays: held before the next point, or slowed evenly. */
function sampleClock(clock: { points: [number, number][]; fill?: 'stretch' }, seconds: number) {
  // Longer speech adds a hold before the next beat; it does not slow every gesture (unless the scene is set to slow
  // evenly). Shorter speech compresses legacy artwork between its cues. New drawings need no remapping.
  let sampled = mapTime(seconds, clock.points.map(([a, b]) => [b, a]));
  for (let i = 1; i < clock.points.length && clock.fill !== 'stretch'; i++) {
    const [a, start] = clock.points[i - 1], [b, end] = clock.points[i];
    if (seconds < start || seconds >= end || end - start <= b - a) continue;
    const tail = Math.min(0.25, (b - a) / 4), elapsed = seconds - start;
    sampled = elapsed < b - a - tail ? a + elapsed : seconds >= end - tail ? b - (end - seconds) : b - tail;
    break;
  }
  return sampled;
}

/** What a hand retime of a scene (SceneEdit.retime) was made on: the scene's voice as laid out, and its drawing. */
export const retimeKey = (scene: StoryScene, code: string) =>
  ({ voice: codeKey(`${scene.voiceTiming?.duration ?? durationOf(scene)}|${JSON.stringify(scene.voiceTiming?.parts ?? [])}`), code: codeKey(code) });
/** The scene's hand retime while it is laid out and drawn as when it was made; after that it lapses. */
export function sceneRetime(doc: StoryboardDoc, scene: StoryScene, code: string): [number, number][] | undefined {
  const r = doc.edit?.scenes?.[scene.id]?.retime;
  if (!r || !code) return undefined;
  const key = retimeKey(scene, code);
  return r.voice === key.voice && r.code === key.code ? r.points : undefined;
}

export function visualTime(scene: StoryScene, code: string, seconds: number, retime?: [number, number][]) {
  // A dub plays the board's scene slowed where its speech runs longer: back to the board's time first, then on as there.
  if (scene.dubClock) seconds = sampleClock(scene.dubClock, seconds);
  // Animations played longer by hand: the scene's own time remapped first, then on through its drawing's clock.
  if (retime) seconds = mapTime(seconds, retime);
  const clock = code ? scene.visualClocks?.find(c => c.code === codeKey(code)) : undefined;
  if (!clock) return { seconds, duration: scene.dubClock?.duration ?? durationOf(scene) };
  return { seconds: sampleClock(clock, seconds), duration: clock.duration };
}

/** Whether a clip speaks this part as it is written now; with `settings: false`, in any voice and at any speed. */
export function clipMatches(doc: StoryboardDoc, scene: StoryScene, partId: string, clip?: SpokenClip, { settings = true } = {}) {
  const part = scene.narration.find(n => n.id === partId);
  return !!part && !isPause(part) && !!clip && Number.isFinite(clip.seconds) && clip.seconds > 0
    && clip.text === speakable(part.say, { numbers: doc.voice?.numbers ?? true })
    && (!settings || sameVoice(clip, doc.voice) && Math.abs(clip.speed - (doc.voice?.speed ?? 1) * (part.speed ?? 1)) < 0.001);
}

/**
 * Reflow only fully measured scenes. Partial generation can never substitute stale audio for edited words.
 * The Editor's edits are laid out too (docs/editor-implementation-plan.md, ED-03): each sentence takes as long as it
 * plays after its trims and pause edits, and the breaths, written pauses, lead and tail take the lengths set by hand.
 * With `settings: false`, clips spoken in an earlier voice or speed still lay their scene out (the Editor's cut).
 */
export function applyMeasuredVoice(doc: StoryboardDoc, clips: SpokenClip[], { settings = true } = {}): StoryboardDoc {
  const byId = new Map(clips.map(c => [c.id, c]));
  let cursor = 0;
  const scenes = doc.scenes.map(was => {
    const complete = was.narration.every(n => isPause(n) || clipMatches(doc, was, n.id, byId.get(narrationClipId(was.id, n.id)), { settings }));
    let scene = was;
    if (complete && was.narration.length) {
      // A scene given a length (or parts of it given one) is condensed or lengthened to it (src/editor/condense.ts).
      const asked = doc.edit?.scenes?.[was.id], solved = asked?.duration !== undefined || asked?.ranges?.length ? solveScene(doc, was, byId) : null;
      const gaps = solved?.gaps ?? asked?.gaps ?? {};
      const spoken = (id: string) => { const clip = byId.get(id)!; return cutClip(clip.seconds, withSolved(doc.edit?.clips?.[id], solved?.clips[id]), clip.silences).length; };
      let at = milliseconds(gaps.lead ?? LEAD);
      const parts = was.narration.map((n, i) => {
        const start = at;
        at = milliseconds(at + (isPause(n) ? gaps[n.id] ?? pauseSeconds(n) : spoken(narrationClipId(was.id, n.id))));
        const end = at;
        // An explicit pause replaces the default breath; never add both.
        if (!isPause(n) && was.narration[i + 1] && !isPause(was.narration[i + 1])) at = milliseconds(at + (gaps[`breath:${n.id}`] ?? BREATH));
        return { id: n.id, start, end };
      });
      // A scene is at least 2 s long, unless a length is asked of it: then it is that long, or as short as the
      // floors allow. (Lengthened, it always reaches it: the picture holds at the end.)
      const natural = at + (isPause(was.narration.at(-1)!) ? 0 : gaps.tail ?? TAIL), target = asked?.duration;
      const d = milliseconds(target === undefined ? Math.max(2, natural) : Math.abs(natural - target) < 0.005 ? target : Math.max(natural, target));
      scene = { ...was, end: was.start + d, voiceTiming: { signature: timingSignature(was), duration: d, parts } };
      const oldParts = narrationParts(was), newParts = new Map(parts.map(p => [p.id, p]));
      const points: [number, number][] = [[0, 0]];
      oldParts.forEach(p => { const next = newParts.get(p.id)!; if (p.a > 0) {
        const cue = was.beats?.find(c => c[2]?.part === p.id && !c[2].inferred && c[2].at !== 'end');
        const source = cue?.[0] ?? was.voiceTiming?.parts.find(m => m.id === p.id)?.start ?? p.a * durationOf(was);
        if (source > points.at(-1)![0] && source < durationOf(was)) points.push([source, next.start]);
      } });
      points.push([durationOf(was), d]);
      // A sentence taken out takes its time out of the picture with it: what showed while it was said (and the breath
      // before it) is jumped over, or for the scene's last, run through in its ending, so the sentences either side
      // play as fast as before instead of being squeezed into what is left.
      const before = was.voiceTiming, kept = new Set(was.narration.map(n => n.id));
      before?.parts.forEach((p, k) => {
        if (kept.has(p.id)) return;
        const next = before.parts.slice(k + 1).find(q => kept.has(q.id)), prev = before.parts.slice(0, k).reverse().find(q => kept.has(q.id));
        const to = next ? newParts.get(next.id)?.start : prev && newParts.get(prev.id) ? Math.min(d, newParts.get(prev.id)!.end + Math.max(0, p.start - prev.end)) : undefined;
        if (to !== undefined) insertPoint(points, [p.start, milliseconds(to)]);
      });
      const silences = silencePoints(was, parts, d);
      for (const p of silences) insertPoint(points, p);
      // An unanchored cue stays [time, text]: an undefined third element would be saved as null, which no board accepts.
      const follow = (cues?: Cue[]) => cues && anchoredTimes(scene, cues.map((c): Cue => c[2] ? [milliseconds(mapTime(c[0], points)), c[1], c[2]] : [milliseconds(mapTime(c[0], points)), c[1]])).sort((a, b) => a[0] - b[0]);
      scene = { ...scene, beats: follow(was.beats), type: follow(was.type), sfx: follow(was.sfx) };
      // Keep a separate clock for each existing drawing. A newly generated drawing already uses the new timing.
      const codes = [doc.animatic?.scenes[was.id], ...(doc.looks2d ?? []).map(l => l.scenes[was.id]?.code), ...pictureCodes(was)].filter((c): c is string => !!c);
      const fill = asked?.fill === 'stretch' ? { fill: 'stretch' as const } : {};
      scene.visualClocks = [...new Set(codes)].map(code => {
        const key = codeKey(code), old = was.visualClocks?.find(c => c.code === key);
        if (!old) return { code: key, duration: durationOf(was), points, ...fill };
        // The silences' points carry over onto the drawing's own time, so a silence cut jumps there too.
        const moved = old.points.map(([a, b]): [number, number] => [a, milliseconds(mapTime(b, points))]);
        for (const [o, n] of silences) insertPoint(moved, [milliseconds(sampleClock(old, o)), n]);
        return { code: key, duration: old.duration, points: moved, ...fill };
      });
      if (scene.beats?.length) scene.visuals = scene.beats.map(([t, text]) => `${t.toFixed(1)}s ${text}`);
    }
    const d = durationOf(scene);
    scene = { ...scene, start: cursor, end: milliseconds(cursor + d) };
    cursor = scene.end;
    return scene;
  });
  return { ...doc, scenes, duration: cursor };
}

/**
 * Where the silences of a scene laid out before (around and between its spoken sentences) that changed length are in
 * its new layout, as clock points at their ends, so a silence changed never speeds up or slows the picture under the
 * speech either side. One made shorter plays on from the sentence before it and then jumps, a moment before the next
 * one (the end of a silence is where its picture holds still), as one made longer holds there. A silence as long as
 * before adds nothing, so laying a scene out again as it was changes no clock.
 */
function silencePoints(was: StoryScene, parts: MeasuredTiming['parts'], d: number): [number, number][] {
  const old = was.voiceTiming;
  if (!old || old.signature !== timingSignature(was) || old.parts.length !== parts.length) return [];
  const spoken = was.narration.flatMap((n, i) => isPause(n) ? [] : [i]);
  if (!spoken.length) return [];
  const out: [number, number][] = [];
  const silence = (o0: number, o1: number, n0: number, n1: number) => {
    const length = n1 - n0;
    if (Math.abs(length - (o1 - o0)) <= 0.001) return;
    out.push([o0, n0]);
    if (length < o1 - o0 - 0.001) {
      const tail = Math.min(0.25, length / 2), head = length - tail;
      out.push([o0 + head, n0 + head], [o1 - tail, n1 - tail]);
    }
    out.push([o1, n1]);
  };
  silence(0, old.parts[spoken[0]].start, 0, parts[spoken[0]].start);
  spoken.forEach((i, k) => {
    const j = spoken[k + 1];
    silence(old.parts[i].end, j === undefined ? old.duration : old.parts[j].start, parts[i].end, j === undefined ? d : parts[j].start);
  });
  return out.map(([a, b]) => [milliseconds(a), milliseconds(b)]);
}

/** Adds a point to a clock map where it keeps the map monotone (old times rising, new ones not falling). */
function insertPoint(points: [number, number][], p: [number, number]) {
  const k = points.findIndex(q => q[0] >= p[0]);
  if (k <= 0 || points[k][0] === p[0]) return;
  if (p[1] >= points[k - 1][1] && p[1] <= points[k][1]) points.splice(k, 0, p);
}

/**
 * The clips that still line up with the board, one by one: the words they speak are the words written, and they start
 * where the layout puts them. A reworded sentence drops out, with the rest of its scene (laid out for the old words),
 * and the others still play.
 */
export function matchingClips(doc: StoryboardDoc, manifest?: VoiceManifest | null): SpokenClip[] {
  if (!manifest) return [];
  let script;
  try { script = boardVoiceScript(doc); } catch { return []; }
  const planned = new Map(script.clips.map(c => [c.id, c])), laidOut = voiceSource(doc) === 'narration';
  const measured = new Set(doc.scenes.filter(s => s.voiceTiming && s.voiceTiming.signature === timingSignature(s) && Math.abs(s.voiceTiming.duration - durationOf(s)) <= 0.002).map(s => s.id));
  return manifest.clips.filter(a => {
    const c = planned.get(a.id);
    if (!c || a.text !== speakable(c.text, { numbers: doc.voice?.numbers ?? true }) || Math.abs(a.start - c.start) >= 0.002) return false;
    return !laidOut || measured.has(a.id.slice(0, a.id.lastIndexOf('__')));
  });
}

/**
 * Whether the voice-over is usable inside `ranges` (board seconds) alone, as voiceTrackMatches is for the whole board:
 * every sentence that plays there spoken as written and where it is placed, and every scene there laid out on its
 * voice. A Short cut from the board needs only its own sentences current, not every other one.
 */
export function voiceTrackMatchesIn(doc: StoryboardDoc, manifest: VoiceManifest | null | undefined, ranges: { from: number; to: number }[]): boolean {
  if (!manifest?.track) return false;
  const touches = (a: number, b: number) => ranges.some(r => a < r.to && b > r.from);
  try {
    if (voiceSource(doc) === 'narration' && doc.scenes.some(s => touches(s.start, s.end) && (!s.voiceTiming || s.voiceTiming.signature !== timingSignature(s) || Math.abs(s.voiceTiming.duration - durationOf(s)) > 0.002))) return false;
    return boardVoiceScript(doc).clips.every(c => {
      const audio = manifest.clips.find(a => a.id === c.id);
      if (!touches(c.start, c.start + (audio?.seconds ?? 0.01))) return true;
      return !!audio && audio.text === speakable(c.text, { numbers: doc.voice?.numbers ?? true }) && Math.abs(audio.start - c.start) < 0.002 && Math.abs((audio.slot ?? 0) - (c.slot ?? 0)) < 0.002;
    });
  } catch { return false; }
}

/** A full track is usable only when every sentence and its placement still match this edit.
 *  With `settings: false` it may have been spoken before the voice or speed last changed: it still lines up with the video. */
export function voiceTrackMatches(doc: StoryboardDoc, manifest?: VoiceManifest | null, { settings = true } = {}): boolean {
  if (!manifest?.track) return false;
  try {
    if (voiceSource(doc) === 'narration' && doc.scenes.some(s => !s.voiceTiming || s.voiceTiming.signature !== timingSignature(s) || Math.abs(s.voiceTiming.duration - durationOf(s)) > 0.002)) return false;
    const script = boardVoiceScript(doc);
    return script.clips.length === manifest.clips.length && script.clips.every(c => {
      const audio = manifest.clips.find(a => a.id === c.id);
      return audio && audio.text === speakable(c.text, { numbers: doc.voice?.numbers ?? true })
        && (!settings || sameVoice(audio, doc.voice)
          && (voiceSource(doc) === 'script' && doc.voice?.fit !== undefined || Math.abs(audio.speed - (doc.voice?.speed ?? 1) * (c.speed ?? 1)) < 0.001))
        && Math.abs(audio.start - c.start) < 0.002 && Math.abs((audio.slot ?? 0) - (c.slot ?? 0)) < 0.002;
    });
  } catch { return false; }
}
