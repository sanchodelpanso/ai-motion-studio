// What the component studio (ComponentStudio.tsx) knows about each component: how the catalog tells them apart, how far a
// channel runs as the scenes drive it, and what a param is shown as. Plain functions of the motion graph's data.
import type { ComponentDef, MotionView, Value } from '../mg/types.ts';
import { channelOf } from '../mg/validate.ts';
import type { Entry, Pin, Use } from './MotionBench.tsx';

/** A component's id in the catalog: its type, and the take it is the own type of, if it is. */
export const idOf = (e: Entry) => e.own ? `${e.type}@${e.own}` : e.type;
/** Placed by a scene, and with no code to draw it: the component job (or the agent) has it to write. */
export const isMissing = (e: Entry) => !e.coded && !e.def.parts && e.uses.length > 0;
export type Dim = '3d' | '2d';
/** In a 3D world when a scene that places it is one, else in 2D; a type no scene places goes by the board's look. */
export function dimOf(e: Entry, data: MotionView): Dim {
  const scenes = new Map(data.scenes.map(s => [s.key, s]));
  if (e.uses.some(u => scenes.get(u.key)?.seq.dim === '3d')) return '3d';
  return !e.uses.length && /3D/.test(data.look ?? '') ? '3d' : '2d';
}
/** How it stands, for its dot: code written, made of parts, or no code yet. */
export const stateOf = (e: Entry): 'code' | 'parts' | 'none' => e.coded ? 'code' : e.def.parts ? 'parts' : 'none';

/** A component nothing places, drawn on its own anyway: one made-up node, in the first scene, with its params at their defaults. */
export function withNode(e: Entry, data: MotionView): Entry {
  if (e.uses.length || !data.scenes.length) return e;
  const [w, h] = e.def.size;
  const use: Use = {
    key: data.scenes[0].key,
    node: { id: e.type, type: e.type, about: '', at: { x: 0, y: 0 } },
    params: Object.fromEntries(Object.entries(e.def.params ?? {}).flatMap(([p, s]) => s.default === undefined ? [] : [[p, s.default]])),
    box: [-w / 2, -h / 2, w, h],
  };
  return { ...e, uses: [use] };
}

/** How far a channel runs: 0 to 1 for a progress, and for a number as far as any scene's clip takes it (at least to 2, as the sweep does). */
export function channelRange(e: Entry, ch: string, data: MotionView): { min: number; max: number; step: number } {
  const spec = e.def.channels[ch];
  if (spec.kind === 'progress') return { min: 0, max: 1, step: .01 };
  let lo = Math.min(0, spec.default), hi = Math.max(spec.default, spec.kind === 'number' ? 2 : 1);
  const keys = new Set(e.uses.map(u => u.key));
  for (const sv of data.scenes) {
    if (!keys.has(sv.key)) continue;
    const mine = new Set(sv.seq.instances.filter(n => n.type === e.type).map(n => n.id));
    for (const c of sv.seq.clips) {
      if (!mine.has(c.target) || (c.verb !== 'enter' && c.verb !== 'exit' && !c.channel) || channelOf(c) !== ch) continue;
      for (const v of [c.from, c.to, ...(c.keys ?? []).map(k => k[1])]) if (typeof v === 'number' && Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    }
  }
  const span = hi - lo;
  return { min: lo, max: hi, step: span > 60 ? 1 : span > 6 ? .1 : .01 };
}

export type FieldKind = 'boolean' | 'number' | 'text' | 'asset' | 'colours' | 'json';
const COLOUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
export const isColour = (v: unknown): v is string => typeof v === 'string' && COLOUR.test(v);
/** What a param is edited with: a switch, a number, a line of text, an asset to pick, a list of colours, or raw JSON. */
export function fieldOf(name: string, spec: { kind: string; about?: string }, value: Value | undefined): FieldKind {
  const kind = spec.kind;
  if (kind === 'boolean' || kind === 'bool') return 'boolean';
  if (kind === 'number') return 'number';
  if (kind === 'text' || kind === 'choice') return 'text';
  if (kind === 'asset') return 'asset';
  if (kind === 'list') {
    const colourful = Array.isArray(value) && value.length > 0 && value.every(isColour);
    return colourful || (!Array.isArray(value) || value.length === 0) && /colou?r/i.test(`${name} ${spec.about ?? ''}`) ? 'colours' : 'json';
  }
  return 'json';
}
/** `#abc` as `#aabbcc`: what a colour picker takes. */
export const hex6 = (c: string) => c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c;

/** What the creator tells the agent about a component and the picture they are looking at: its state, rig and pins, in words. */
export function studioContext(o: {
  entry: Entry; def: ComponentDef; look: string | null; pins: Pin[]; manual?: Record<string, number>; pose?: string; move?: string; params?: Record<string, Value>;
  scene?: { key: string; node: string };
}): string {
  const lines = [
    `Component studio: ${o.entry.type}${o.entry.own ? ` (the own type of ${o.entry.own})` : ' (a type of the board)'}${o.look ? `, look ${o.look}` : ''}.`,
    `${o.entry.coded ? 'Its code is written' : 'It has no code yet'}; ${o.entry.uses.length} nodes place it.`,
    o.scene ? `The viewport shows its node "${o.scene.node}" in scene ${o.scene.key}.` : 'The viewport shows it on its own.',
  ];
  const rig = [
    ...(o.manual ? Object.entries(o.manual).map(([k, v]) => `${k} ${+v.toFixed(3)}`) : []),
    ...(o.pose ? [`pose ${o.pose}`] : []), ...(o.move ? [`move ${o.move}`] : []),
    ...Object.entries(o.params ?? {}).map(([k, v]) => `${k} = ${JSON.stringify(v)}`),
  ];
  if (rig.length) lines.push(`Held by hand in the rig: ${rig.join(', ')}.`);
  if (o.pins.length) lines.push(`Pins on the picture (numbered markers drawn on it): ${o.pins.map(p => `#${p.n}${p.part ? ` on its part "${p.part}"${p.path && p.path.length > 1 ? ` (${p.path.join(' › ')})` : ''}${p.point ? ` at (${p.point.map(v => +v.toFixed(1)).join(', ')})` : ''}` : ` at ${Math.round(p.fx * 100)}% across, ${Math.round(p.fy * 100)}% down`}`).join('; ')}.`);
  return lines.join('\n');
}
