// Condense (docs/editor-implementation-plan.md, ED-07): a scene given a length its voice does not take naturally.
// Shorter takes the time out of silence, tier by tier and never below a floor: the written pauses, the tail, the
// breaths between sentences, then the pauses and the gaps between words inside sentences. Longer adds to the written
// pauses, the breaths and, last, the tail, while the picture holds. Within a tier every silence gives in proportion
// to what it can give, so the rhythm stays natural. Silences set by hand are left as they are. The result is never
// stored: the layout and the player both solve it again from the scene's target, so it holds when the voice is
// spoken again.
import type { Silence } from './analysis.ts';
import { BREATH, LEAD, TAIL, cutClip } from './cut.ts';
import { isPause, pauseSeconds, type ClipEdit, type StoryboardDoc, type StoryScene } from '../storyboard/types.ts';

/** How far each kind of silence may be shortened (ED-07). */
export const FLOORS = { transition: 0.2, pause: 0.4, tail: 0.12, breath: 0.08, phrase: 0.12, word: 0.04 } as const;
/** How far a written pause and a breath may be lengthened; the tail takes the rest. */
const CEILING = { pause: (natural: number) => natural * 2 + 0.5, breath: 0.6 };

export type Tier = 'pause' | 'tail' | 'breath' | 'phrase' | 'word';
/** The order time is taken in. */
export const TIERS: Tier[] = ['pause', 'tail', 'breath', 'phrase', 'word'];
/** The order time is added in. */
const GROW: Tier[] = ['pause', 'breath', 'tail'];

export interface CondensePlan {
  /** Seconds it takes with the hand edits alone, and the length asked for. */
  natural: number;
  target: number;
  /** What each tier gave (negative) or was given (positive), and how many silences changed. */
  tiers: Partial<Record<Tier, { count: number; seconds: number }>>;
  /** Seconds that could not be found at the floors: what would need faster speech or a sentence cut. */
  missing: number;
}

export interface SceneSolution {
  /** Layout silences by key (as SceneEdit.gaps): those set by hand and those the solver set. */
  gaps: Record<string, number>;
  /** Pauses inside clips the solver set, by clip id, as ClipEdit gaps. */
  clips: Record<string, ClipEdit>;
  /** How the scene's own length went, when one is asked of it. */
  plan?: CondensePlan;
  /** How each part of the scene given a length went; one naming items the scene does not have is left out. */
  ranges: { from: string; to: string; plan: CondensePlan }[];
}

/** A clip's audio as the solver needs it: how long, and the pauses in it. */
export interface ClipAudio { seconds: number; silences?: Silence[] }

/** One stretch of the scene, in order: speech, or a silence the solver may change unless it was set by hand. */
interface Segment {
  item: number;
  tier?: Tier;
  length: number;
  fixed: boolean;
  floor: number;
  ceiling: number;
  /** A layout silence's key, or a clip's pause. */
  key?: string;
  clip?: string;
  anchor?: string;
  /** The breath after an item belongs between it and the next. */
  after?: boolean;
}

const us = (n: number) => Math.round(n * 1e6) / 1e6;
const sum = (list: Segment[]) => list.reduce((n, s) => n + s.length, 0);

/**
 * Spreads `need` seconds over the free silences: positive takes time out (tier by tier, down to the floors), negative
 * adds it (up to the ceilings). Changes their lengths; returns what each tier gave and what could not be found.
 */
function spread(free: Segment[], need: number): Pick<CondensePlan, 'tiers' | 'missing'> {
  const tiers: CondensePlan['tiers'] = {};
  let left = Math.abs(need);
  for (const tier of need > 0 ? TIERS : GROW) {
    if (left < 1e-6) break;
    const here = free.filter(s => s.tier === tier);
    const room = here.map(s => need > 0 ? Math.max(0, s.length - s.floor) : Math.max(0, s.ceiling - s.length));
    const total = room.reduce((a, b) => a + b, 0);
    if (total <= 1e-9) continue;
    const take = Math.min(left, total);
    let count = 0;
    here.forEach((s, k) => { const d = take * room[k] / total; if (d > 1e-9) { s.length = us(s.length + (need > 0 ? -d : d)); count++; } });
    tiers[tier] = { count, seconds: us(need > 0 ? -take : take) };
    left -= take;
  }
  return { tiers, missing: us(left) };
}

/** The scene as segments: its lead, each sentence's speech and pauses, the written pauses, breaths and tail. */
function segments(doc: StoryboardDoc, scene: StoryScene, clips: ReadonlyMap<string, ClipAudio>): Segment[] {
  const hand = doc.edit?.scenes?.[scene.id]?.gaps ?? {}, items = scene.narration, out: Segment[] = [];
  const layout = (item: number, tier: Tier, key: string, natural: number, floor: number, ceiling: number, after = false) =>
    out.push({ item, tier, key, length: key in hand ? hand[key] : natural, fixed: key in hand, floor: Math.min(floor, natural), ceiling, after });
  out.push({ item: -1, key: 'lead', length: hand.lead ?? LEAD, fixed: true, floor: 0, ceiling: 0 });
  items.forEach((n, i) => {
    if (isPause(n)) { const natural = pauseSeconds(n); layout(i, 'pause', n.id, natural, n.reason === 'transition' ? FLOORS.transition : FLOORS.pause, CEILING.pause(natural)); return; }
    const id = `${scene.id}__${n.id}`, audio = clips.get(id);
    if (audio) {
      const cut = cutClip(audio.seconds, doc.edit?.clips?.[id], audio.silences), free = cut.gaps.filter(g => !g.edited);
      out.push({ item: i, length: us(cut.length - free.reduce((a, g) => a + g.length, 0)), fixed: true, floor: 0, ceiling: 0 });
      for (const g of free) out.push({ item: i, tier: g.kind, length: g.length, fixed: false, floor: Math.min(g.length, FLOORS[g.kind]), ceiling: g.length, clip: id, anchor: g.anchor });
    }
    if (items[i + 1] && !isPause(items[i + 1])) layout(i, 'breath', `breath:${n.id}`, BREATH, FLOORS.breath, CEILING.breath, true);
  });
  if (items.length && !isPause(items[items.length - 1])) layout(items.length, 'tail', 'tail', TAIL, FLOORS.tail, Infinity);
  return out;
}

/** A scene's silences as its target length and the lengths of its parts solve them. */
export function solveScene(doc: StoryboardDoc, scene: StoryScene, clips: ReadonlyMap<string, ClipAudio>): SceneSolution {
  const edit = doc.edit?.scenes?.[scene.id] ?? {}, items = scene.narration, all = segments(doc, scene, clips);
  const used = new Set<Segment>(), ranges: SceneSolution['ranges'] = [];
  const solve = (list: Segment[], target: number): CondensePlan => {
    const natural = us(sum(list)), free = list.filter(s => !s.fixed && s.tier && !used.has(s));
    free.forEach(s => used.add(s));
    return { natural, target, ...spread(free, natural - target) };
  };
  // Each part given a length first, from its own silences: its speech, its pauses and the breaths between its sentences.
  for (const r of edit.ranges ?? []) {
    const from = items.findIndex(n => n.id === r.from), to = items.findIndex(n => n.id === r.to);
    if (from < 0 || to < from) continue;
    ranges.push({ from: r.from, to: r.to, plan: solve(all.filter(s => s.item >= from && s.item <= to && !(s.after && s.item === to)), r.length) });
  }
  // Then the scene, with what the parts left free.
  const plan = edit.duration !== undefined ? solve(all, edit.duration) : undefined;
  const gaps: Record<string, number> = { ...edit.gaps }, clipEdits: Record<string, ClipEdit> = {};
  for (const s of all) {
    if (s.fixed || !used.has(s)) continue;
    if (s.key) gaps[s.key] = s.length;
    else (clipEdits[s.clip!] ??= { gaps: {} }).gaps![s.anchor!] = { keep: s.length };
  }
  return { gaps, clips: clipEdits, ...(plan && { plan }), ranges };
}

/** Every scene whose length or parts are asked for, solved. */
export function solveScenes(doc: StoryboardDoc, clips: ReadonlyMap<string, ClipAudio>): Map<string, SceneSolution> {
  const out = new Map<string, SceneSolution>();
  for (const scene of doc.scenes) {
    const e = doc.edit?.scenes?.[scene.id];
    if (e?.duration !== undefined || e?.ranges?.length) out.set(scene.id, solveScene(doc, scene, clips));
  }
  return out;
}

/** A clip's edit with the pause lengths the solver set added under the hand-set ones. */
export function withSolved(edit: ClipEdit | undefined, solved: ClipEdit | undefined): ClipEdit | undefined {
  return solved?.gaps ? { ...edit, gaps: { ...solved.gaps, ...edit?.gaps } } : edit;
}

/** How long a scene takes with its hand edits alone, and how much shorter its free silences could make it. */
export function sceneRoom(doc: StoryboardDoc, scene: StoryScene, clips: ReadonlyMap<string, ClipAudio>): { natural: number; room: number } {
  const all = segments(doc, scene, clips);
  return { natural: us(sum(all)), room: us(all.filter(s => !s.fixed && s.tier).reduce((n, s) => n + Math.max(0, s.length - s.floor), 0)) };
}

/**
 * Lengths for the voiced scenes that fit the whole video to `target` seconds (ED-07, "Fit to N:NN"): shorter takes
 * from each scene in proportion to the room its silences have; longer gives each scene its share by length. Scenes
 * without their voice yet keep their length. `missing` is what even the floors could not find.
 */
export function fitToLength(doc: StoryboardDoc, clips: ReadonlyMap<string, ClipAudio>, target: number): { lengths: Record<string, number>; missing: number } {
  const voiced = doc.scenes.filter(s => s.narration.length && s.narration.every(n => isPause(n) || clips.has(`${s.id}__${n.id}`)));
  const fixed = doc.scenes.filter(s => !voiced.includes(s)).reduce((n, s) => n + s.end - s.start, 0);
  const rooms = voiced.map(s => sceneRoom(doc, s, clips)), natural = rooms.reduce((n, r) => n + Math.max(2, r.natural), 0);
  const need = fixed + natural - target, lengths: Record<string, number> = {};
  if (need > 0) {
    const total = rooms.reduce((n, r) => n + r.room, 0), take = Math.min(need, total);
    voiced.forEach((s, i) => { lengths[s.id] = Math.round((Math.max(2, rooms[i].natural) - (total ? take * rooms[i].room / total : 0)) * 1000) / 1000; });
    return { lengths, missing: us(need - take) };
  }
  voiced.forEach((s, i) => { const n = Math.max(2, rooms[i].natural); lengths[s.id] = Math.round((n - need * n / (natural || 1)) * 1000) / 1000; });
  return { lengths, missing: 0 };
}
