// Edits to the cut as small operations (docs/editor-implementation-plan.md, ED-04): what the Editor sends when the
// creator drags, types or accepts a proposal, what undo and redo replay, and what the AI's proposals are made of.
// Applying them is pure: the same edit layer and operations always give the same result.
import { DEFAULT_DUCK, EDIT_BUSES, editErrors, type ClipEdit, type DuckSettings, type EditBus, type EditMarker, type EffectEdit, type MusicCue, type SceneEdit, type StoryEdit } from '../storyboard/types.ts';

export type EditOp =
  /** A bus level, in dB. */
  | { op: 'bus'; bus: EditBus; db: number }
  | { op: 'duck'; duck: Partial<DuckSettings> }
  /** Fields of one voice clip's edit; null for a field removes it, `reset` removes all of them. */
  | { op: 'clip'; clip: string; set?: { [K in keyof ClipEdit]?: ClipEdit[K] | null }; reset?: true }
  /** A pause inside a clip, by its anchor: the seconds of it kept, or null to let it be as spoken. */
  | { op: 'gap'; clip: string; anchor: string; keep: number | null }
  | { op: 'scene'; scene: string; set?: { [K in keyof SceneEdit]?: SceneEdit[K] | null }; reset?: true }
  /** A silence of a scene's layout ("tail", "breath:<part>", or a written pause's id), or null for its natural length. */
  | { op: 'sceneGap'; scene: string; key: string; seconds: number | null }
  /** A music cue, added or replaced whole by its id: fields left out are dropped. */
  | { op: 'music'; cue: MusicCue }
  /** Fields of one music cue that exists, the others kept; null for a field removes it. */
  | { op: 'musicSet'; id: string; set: { [K in Exclude<keyof MusicCue, 'id'>]?: MusicCue[K] | null } }
  | { op: 'musicRemove'; id: string }
  | { op: 'effect'; id: string; set?: { [K in keyof EffectEdit]?: EffectEdit[K] | null }; reset?: true }
  /** A marker on the timeline, added or changed by its id; or taken away. */
  | { op: 'marker'; marker: EditMarker }
  | { op: 'markerRemove'; id: string }
  /** The whole layer, as undo and redo restore it; null removes it, and the board plays as it did before any edit. */
  | { op: 'set'; edit: StoryEdit | null };

const ID = /^[A-Za-z0-9_:.@-]{1,200}$/;
const clean = <T extends object>(o: T): T | undefined => {
  const out = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v as object).length)));
  return Object.keys(out).length ? out as T : undefined;
};
/** Merge `set` into `old`: a null removes the field. */
const merged = <T extends object>(old: T | undefined, set?: { [K in keyof T]?: T[K] | null }, reset?: true): T | undefined =>
  reset ? undefined : clean({ ...old, ...set } as T);
const withKey = <T>(record: Record<string, T> | undefined, key: string, value: T | undefined): Record<string, T> | undefined => {
  const { [key]: _, ...rest } = record ?? {};
  return clean(value === undefined ? rest : { ...rest, [key]: value });
};

/**
 * The edit layer after these operations. A board's first edit starts the layer with ducking on at the defaults
 * (ED-15 #5), written into it, so it shows in the Inspector and can be turned off. Throws when an operation names
 * nothing sensible or the result would not be a valid edit layer.
 */
export function applyEditOps(edit: StoryEdit | undefined, ops: EditOp[]): StoryEdit | undefined {
  let next: StoryEdit | undefined = edit;
  // Markers change nothing that plays, so a layer begun by one has no ducking written into it.
  const layer = (marking = false): StoryEdit => next ?? { version: 1, ...(!marking && { duck: { ...DEFAULT_DUCK } }) };
  for (const o of ops) {
    if (!o || typeof o !== 'object') throw new Error('An edit must be an object.');
    const ids = [('clip' in o && o.clip), ('scene' in o && o.scene), ('id' in o && o.id), ('anchor' in o && o.anchor), ('key' in o && o.key)].filter(v => v !== false && v !== undefined);
    if (ids.some(v => typeof v !== 'string' || !ID.test(v) || v === '__proto__' || v === 'constructor' || v === 'prototype')) throw new Error(`An edit names something that cannot be edited: ${JSON.stringify(o).slice(0, 120)}`);
    const L = layer(o.op === 'marker' || o.op === 'markerRemove');
    switch (o.op) {
      case 'set': next = o.edit ?? undefined; continue;
      case 'bus':
        if (!EDIT_BUSES.includes(o.bus)) throw new Error(`No bus "${o.bus}".`);
        next = { ...L, buses: { ...L.buses, [o.bus]: o.db } };
        break;
      case 'duck': next = { ...L, duck: { ...(L.duck ?? DEFAULT_DUCK), ...o.duck } }; break;
      case 'clip': next = { ...L, clips: withKey(L.clips, o.clip, merged<ClipEdit>(L.clips?.[o.clip], o.set, o.reset)) }; break;
      case 'gap': {
        const old = L.clips?.[o.clip], gaps = withKey(old?.gaps, o.anchor, o.keep === null ? undefined : { keep: o.keep });
        next = { ...L, clips: withKey(L.clips, o.clip, clean({ ...old, gaps })) };
        break;
      }
      case 'scene': next = { ...L, scenes: withKey(L.scenes, o.scene, merged<SceneEdit>(L.scenes?.[o.scene], o.set, o.reset)) }; break;
      case 'sceneGap': {
        const old = L.scenes?.[o.scene], gaps = withKey(old?.gaps, o.key, o.seconds === null ? undefined : o.seconds);
        next = { ...L, scenes: withKey(L.scenes, o.scene, clean({ ...old, gaps })) };
        break;
      }
      case 'music': {
        if (!o.cue || typeof o.cue.id !== 'string' || !ID.test(o.cue.id)) throw new Error('A music cue needs an id.');
        const cues = L.music ?? [];
        next = { ...L, music: [...cues.filter(c => c.id !== o.cue.id), o.cue].sort((a, b) => a.start - b.start) };
        break;
      }
      case 'musicSet': {
        const cues = L.music ?? [], old = cues.find(c => c.id === o.id);
        if (!old) throw new Error(`No music cue "${o.id}". Its cues: ${cues.map(c => c.id).join(', ') || 'none'}.`);
        const { id: _, ...set } = (o.set ?? {}) as Record<string, unknown>;
        const cue = { ...clean({ ...old, ...set } as MusicCue), id: old.id } as MusicCue;
        next = { ...L, music: [...cues.filter(c => c.id !== o.id), cue].sort((a, b) => a.start - b.start) };
        break;
      }
      case 'musicRemove': next = { ...L, music: (L.music ?? []).filter(c => c.id !== o.id) }; break;
      case 'effect': next = { ...L, effects: withKey(L.effects, o.id, merged<EffectEdit>(L.effects?.[o.id], o.set, o.reset)) }; break;
      case 'marker': {
        const m = o.marker;
        if (!m || typeof m.id !== 'string' || !ID.test(m.id)) throw new Error('A marker needs an id.');
        const text = typeof m.text === 'string' ? m.text.trim() : '';
        next = { ...L, markers: [...(L.markers ?? []).filter(x => x.id !== m.id), { id: m.id, t: m.t, ...(text && { text }) }].sort((a, b) => a.t - b.t) };
        break;
      }
      case 'markerRemove': { const markers = (L.markers ?? []).filter(m => m.id !== o.id); next = { ...L, markers: markers.length ? markers : undefined }; break; }
      default: throw new Error(`No such edit: ${(o as { op?: unknown }).op}.`);
    }
    next = clean(next) as StoryEdit;
  }
  if (next) {
    const errors = editErrors(next);
    if (errors.length) throw new Error(errors.join(' '));
  }
  return next;
}

const signed = (n: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(unit === 'dB' ? 1 : 2)} ${unit}`;
const keyName = (key: string) => key === 'tail' ? 'ending' : key === 'lead' ? 'start' : key.startsWith('breath:') ? 'breath' : 'written pause';

/** An edit in a few words, for the history of the cut. */
export function describeOp(o: EditOp): string {
  switch (o.op) {
    case 'bus': return `${o.bus[0].toUpperCase()}${o.bus.slice(1)} level ${signed(o.db, 'dB')}`;
    case 'duck': return o.duck.on === false ? 'Ducking off' : `Ducking${o.duck.amount !== undefined ? ` ${signed(o.duck.amount, 'dB')}` : ''}`;
    case 'clip': return o.reset ? `Sentence ${o.clip.split('__').pop()} as spoken` : `Sentence ${o.clip.split('__').pop()}: ${Object.keys(o.set ?? {}).join(', ')}`;
    case 'gap': return o.keep === null ? 'Pause as spoken' : `Pause to ${Math.round(o.keep * 1000)} ms`;
    case 'scene': return o.reset ? `Scene ${o.scene} as laid out` : o.set?.retime === null ? `Scene ${o.scene}'s animations as drawn` : o.set?.retime ? `An animation of ${o.scene} played longer` : o.set?.duration === null ? `Scene ${o.scene} at its natural length` : o.set?.duration !== undefined ? `Scene ${o.scene} to ${o.set.duration.toFixed(2)} s` : `Scene ${o.scene}: ${Object.keys(o.set ?? {}).join(', ')}`;
    case 'sceneGap': return o.seconds === null ? `The ${keyName(o.key)} of ${o.scene} as laid out` : `The ${keyName(o.key)} of ${o.scene} to ${o.seconds.toFixed(2)} s`;
    case 'music': return `Music ${o.cue.asset.split('/').pop()}${o.cue.anchor ? ' over its section' : ` ${o.cue.start.toFixed(1)}–${o.cue.end.toFixed(1)} s`}`;
    case 'musicSet': return `Music cue ${o.id}: ${Object.keys(o.set ?? {}).join(', ')}`;
    case 'musicRemove': return 'Music cue taken out';
    case 'effect': return o.reset ? `Effect ${o.id} as made` : `Effect ${o.id}: ${Object.keys(o.set ?? {}).join(', ')}`;
    case 'marker': return `Marker at ${o.marker.t.toFixed(1)} s${o.marker.text ? `: ${o.marker.text}` : ''}`;
    case 'markerRemove': return 'Marker taken away';
    case 'set': return o.edit ? 'The cut as it was at another step' : 'Every edit undone';
  }
}
