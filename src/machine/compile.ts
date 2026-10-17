// A machine made a scene graph prefab (docs/machine-plan.md, M-06): its parts a sorted group (each drawn back to front
// for the frame's camera, after the part it stands on), its enclosure over them, its readouts over all. A part's tone
// becomes a material ("tone:mid", or lit when the instance's `lit` names it); a mark on a face is hidden while the
// face is turned away; a text on a face lies in it; an exploded view moves each part along its way out.
import type { Entity, Num, Prefab } from '../sg/types.ts';
import type { Face, MachineVersion, Part } from './types.ts';

/** A face's outward normal and the way a text on it runs (so it reads left to right in the isometric view). */
export const FACE: Record<Face, { normal: number[]; run: number[] }> = {
  '+x': { normal: [1, 0, 0], run: [0, -1, 0] },
  '-x': { normal: [-1, 0, 0], run: [0, 1, 0] },
  '+y': { normal: [0, 1, 0], run: [1, 0, 0] },
  '-y': { normal: [0, -1, 0], run: [-1, 0, 0] },
  '+z': { normal: [0, 0, 1], run: [1, 0, 0] },
  '-z': { normal: [0, 0, -1], run: [1, 0, 0] },
};

const plus = (a: Num, b: Num): Num => (typeof a === 'number' && typeof b === 'number' ? a + b : `(${a}) + (${b})`);
const times = (a: Num, k: string): Num => (typeof a === 'number' && a === 0 ? 0 : `(${a})*${k}`);

/** A part's material: its tone, lit when the instance's `lit` names it. */
function materialOf(p: Part): string | undefined {
  if (!p.tone || !p.shape || (p.shape.kind !== 'box' && p.shape.kind !== 'cylinder')) return undefined;
  const name = p.litAs ?? p.id, tone = p.tone.startsWith('=') ? `'tone:' + (${p.tone.slice(1)})` : `'tone:${p.tone}'`;
  return `=lit=='${name}' ? 'tone:lit' : ${tone}`;
}

function entityOf(p: Part, sorted: boolean): Entity {
  const at = p.at ?? [0, 0, 0];
  const place = p.explode ? at.map((v, i) => plus(v, times(p.explode![i] ?? 0, 'eio(clamp(explode))'))) : at;
  const face = p.face && p.face !== 'camera' ? FACE[p.face] : undefined;
  const text = p.shape?.kind === 'text';
  const e: Entity = {
    id: p.id,
    ...(p.note && { note: p.note }),
    ...(place.some(v => v !== 0) && { at: place }),
    ...(p.turn && { turn: p.turn }),
    ...(p.repeat && { repeat: p.repeat }),
    ...(p.if !== undefined && { if: p.if }),
    ...(p.opacity !== undefined && { opacity: p.opacity }),
    ...(sorted && p.on && p.on !== 'ground' && { on: p.on }),
    ...(p.shape && { shape: p.shape }),
    ...(materialOf(p) && { material: materialOf(p) }),
    ...(p.style && { style: p.style }),
    ...(face && { facing: face.normal }),
    ...(face && text && { lay: face.run }),
    ...(p.mask && { mask: true }),
    ...(p.anim && { anim: p.anim }),
  };
  if (p.pieces?.length) e.children = p.pieces.map(c => entityOf(c, false));
  return e;
}

/** The machine as a prefab: its parts sorted for each frame, then its enclosure, then its readouts, with its model and ports. */
export function compileMachine(v: MachineVersion): Prefab {
  const engine = 'engine' in v.params ? 'engine' : undefined;
  const parts: Entity = { id: 'parts', note: 'the parts, drawn back to front for each frame’s camera', sort: true, children: v.parts.map(p => entityOf(p, true)) };
  const displays: Entity[] = (v.displays ?? []).map(d => ({ id: d.id, ...(d.note && { note: d.note }), at: d.at, ...(d.if !== undefined && { if: d.if }), ...(d.opacity !== undefined && { opacity: d.opacity }), ...(d.repeat && { repeat: d.repeat }), children: d.children }));
  return {
    note: v.explains,
    params: { lit: '', explode: 0, ...v.params },
    anchors: v.ports,
    model: v.truth.model,
    children: [
      { ...(engine && { if: engine }), children: [parts] },
      ...(v.enclosure?.length ? [{ id: 'enclosure', note: 'over the parts, not sorted with them', sort: true, children: v.enclosure.map(p => entityOf(p, true)) }] : []),
      ...(displays.length ? [{ ...(engine && { if: engine }), children: displays }] : []),
    ],
  };
}

/** Every part and piece of a machine, flat, with the part it is a piece of. */
export function allParts(v: MachineVersion): { part: Part; of?: string; enclosure: boolean }[] {
  const out: { part: Part; of?: string; enclosure: boolean }[] = [];
  const walk = (p: Part, of: string | undefined, enclosure: boolean) => { out.push({ part: p, ...(of && { of }), enclosure }); p.pieces?.forEach(c => walk(c, p.id, enclosure)); };
  v.parts.forEach(p => walk(p, undefined, false));
  v.enclosure?.forEach(p => walk(p, undefined, true));
  return out;
}
