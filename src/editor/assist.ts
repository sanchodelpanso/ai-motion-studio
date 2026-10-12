// AI assist (docs/editor-implementation-plan.md, ED-11): help that comes back as the same edits a person would make,
// each with its reason, for the creator to look at on the timeline and accept or reject. The tools here are
// deterministic and instant; "Sync with AI" asks a model for the same kind of proposal (tools/edit-assist.ts).
import type { BoardAnalysis } from './analysis.ts';
import type { EditOp } from './ops.ts';
import type { Program } from './program.ts';
import type { SoundAsset } from '../sound/api.ts';
import { fromDb, toDb } from './program.ts';
import { beatsOf, isPause, type StoryboardDoc } from '../storyboard/types.ts';
import { clipParts, layoutSilences } from './cut.ts';

export interface ProposedEdit { op: EditOp; why: string }
export interface Proposal {
  title: string;
  source: 'tool' | 'ai';
  edits: ProposedEdit[];
  /** The edit layer it was made against: if the cut changed since, accepting it asks first. */
  base: string;
  /** What the model proposed that could not be applied, and why. */
  dropped?: string[];
  /** Said when there is nothing to propose. */
  note?: string;
}

/** The edit layer as a proposal is made against it. */
export const proposalBase = (doc: StoryboardDoc) => JSON.stringify(doc.edit ?? null);
const ms = (s: number) => `${Math.round(s * 1000)} ms`;
const signedDb = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)} dB`;

/** Tighten pauses: every pause inside a sentence longer than its cap is shortened to it (those set by hand are left). */
export function tightenPauses(doc: StoryboardDoc, program: Program, caps = { phrase: 0.35, word: 0.12 }): Proposal {
  const edits = program.clips.flatMap(c => c.gaps.filter(g => !g.edited && g.length > caps[g.kind] + 0.005).map((g): ProposedEdit => ({
    op: { op: 'gap', clip: c.clip, anchor: g.anchor, keep: caps[g.kind] },
    why: `${g.kind === 'phrase' ? 'Pause' : 'Gap between words'} of ${ms(g.length)} at ${(c.start + g.at).toFixed(1)} s, to ${ms(caps[g.kind])}`,
  })));
  return { title: 'Tighten pauses', source: 'tool', edits, base: proposalBase(doc), ...(!edits.length && { note: `No pause is longer than ${ms(caps.phrase)}, or gap between words longer than ${ms(caps.word)}.` }) };
}

/** Normalize the voice: each sentence's level set so it reaches the target loudness, as its analysis measured it. */
export function normalizeVoice(doc: StoryboardDoc, program: Program, analysis: BoardAnalysis | null, target = -18): Proposal {
  const edits = program.clips.flatMap((c): ProposedEdit[] => {
    const lufs = analysis?.clips[c.clip]?.loudness.lufs;
    if (lufs === null || lufs === undefined) return [];
    const gain = Math.round(Math.max(-12, Math.min(12, target - lufs)) * 2) / 2, now = doc.edit?.clips?.[c.clip]?.gain ?? 0;
    return Math.abs(gain - now) < 0.25 ? [] : [{ op: { op: 'clip', clip: c.clip, set: { gain } }, why: `${lufs.toFixed(1)} LUFS: ${signedDb(gain)} to reach ${target} LUFS` }];
  });
  return { title: 'Normalize the voice', source: 'tool', edits, base: proposalBase(doc), ...(!edits.length && { note: analysis ? 'Every sentence is already within a quarter of a decibel of the target.' : 'The audio is still being analysed.' }) };
}

/**
 * Auto-duck: ducking on, lowering the music under the voice by what keeps it about 15 dB below the voice while it
 * speaks (from their measured loudness at their levels), between 3 and 24 dB.
 */
export function autoDuck(doc: StoryboardDoc, program: Program, analysis: BoardAnalysis | null): Proposal {
  const voice = loudest(program.clips.map(c => analysis?.clips[c.clip]?.loudness.lufs)), music = loudest(program.music.map(m => analysis?.music[m.file]?.loudness.lufs));
  let amount = -11, why = 'The default: 11 dB down while the voice speaks.';
  if (voice !== null && music !== null) {
    const gap = (voice + program.buses.voice) - (music + program.buses.music);
    amount = Math.round(Math.max(-24, Math.min(-3, gap - 15)));
    why = `The voice sits ${gap.toFixed(1)} dB over the music; ${-amount} dB down keeps it about 15 dB under while the voice speaks.`;
  }
  const same = program.duck.on && Math.abs(program.duck.amount - amount) < 0.5;
  return { title: 'Auto-duck', source: 'tool', edits: same ? [] : [{ op: { op: 'duck', duck: { ...program.duck, on: true, amount } }, why }], base: proposalBase(doc), ...(same && { note: 'Ducking is already set that way.' }) };
}
/** The loudness of several files together (their powers averaged), or null. */
function loudest(levels: (number | null | undefined)[]): number | null {
  const known = levels.filter((l): l is number => typeof l === 'number');
  return known.length ? toDb(known.reduce((n, l) => n + fromDb(l) ** 2, 0) / known.length) / 2 : null;
}

/** Music to chapters: a cue over each chapter, the library's tracks in turn, crossing over at each change. */
export function musicToChapters(doc: StoryboardDoc, library: SoundAsset[]): Proposal {
  const chapters = doc.chapters.filter(c => doc.scenes.some(s => s.chapter === c.id));
  if (!library.length || !chapters.length) return { title: 'Music to chapters', source: 'tool', edits: [], base: proposalBase(doc), note: library.length ? 'The storyboard has no chapters.' : 'Make or upload a track in Sound first.' };
  const removed = (doc.edit?.music ?? []).map((m): ProposedEdit => ({ op: { op: 'musicRemove', id: m.id }, why: `Replaced by the chapters' music` }));
  const placed = chapters.map((c, i): ProposedEdit => {
    const track = library[i % library.length], first = doc.scenes.find(s => s.chapter === c.id)!, last = doc.scenes.findLast(s => s.chapter === c.id)!;
    return { op: { op: 'music', cue: { id: `ch-${c.id}`.replace(/[^A-Za-z0-9_:.@-]/g, '-').slice(0, 60), asset: track.file, start: first.start, end: last.end, anchor: { from: { chapter: c.id } }, loop: true, ...(i > 0 && { crossfade: 2 }) } },
      why: `${c.title || c.name}: ${track.prompt || track.file}` };
  });
  return { title: 'Music to chapters', source: 'tool', edits: [...removed, ...placed], base: proposalBase(doc) };
}

/**
 * The cut as a model reads it (ED-11): each scene with its sentences (when and how long they play, and the pauses in
 * them by anchor), the silences between them by key, its beats, the music, the levels, and the open notes.
 */
export function cutForModel(doc: StoryboardDoc, program: Program, library: SoundAsset[]) {
  const r = (n: number) => Math.round(n * 1000) / 1000, silences = layoutSilences(doc);
  return {
    title: doc.title, duration: r(program.duration),
    levels: { buses: program.buses, ducking: program.duck.on ? { amount: program.duck.amount } : 'off' },
    scenes: doc.scenes.map(s => ({
      id: s.id, title: s.title, start: r(s.start), end: r(s.end), ...(doc.edit?.scenes?.[s.id]?.duration !== undefined && { lengthAsked: doc.edit.scenes[s.id].duration }),
      sentences: program.clips.filter(c => clipParts(c.clip).scene === s.id).map(c => {
        const part = s.narration.find(n => n.id === clipParts(c.clip).part);
        return { clip: c.clip, text: part && !isPause(part) ? part.say : '', start: r(c.start), length: r(c.length),
          pauses: c.gaps.map(g => ({ anchor: g.anchor, kind: g.kind, length: r(g.length), ...(g.edited && { setByHand: true }) })) };
      }),
      silences: silences.filter(x => x.scene === s.id).map(x => ({ key: x.key, kind: x.kind, length: r(x.end - x.start), ...(x.edited && { setByHand: true }) })),
      beats: beatsOf(s).map(([t, text]) => ({ at: r(s.start + t), text })),
    })),
    music: program.music.map(m => ({ cue: m.cue, file: m.file, start: r(m.start), end: r(m.end), fadeIn: m.fadeIn, fadeOut: m.fadeOut })),
    library: library.map(t => ({ file: t.file, about: t.prompt })),
    effects: program.effects.map(e => ({ id: e.id, at: r(e.start) })),
    notes: (doc.sequence?.notes ?? []).filter(n => !n.done).map(n => ({ n: n.n, start: r(n.start), end: r(n.end), text: n.text })),
  };
}
