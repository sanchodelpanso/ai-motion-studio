import type { SceneDoc, SceneObject, Step } from '../engine';
import { newScene } from './doc';

export type TemplateKind = 'blank' | 'array-insertion' | 'stack-push' | 'linked-list-insert';
export interface TemplateParams { values: string[]; index: number; newValue: string }
export interface TemplateMeta { kind: Exclude<TemplateKind, 'blank'>; params: TemplateParams }

export const TEMPLATE_NAMES: Record<TemplateKind, string> = {
  blank: 'Simple blocks',
  'array-insertion': 'Array insertion',
  'stack-push': 'Stack push',
  'linked-list-insert': 'Linked-list insertion',
};

export const DEFAULT_TEMPLATE_PARAMS: TemplateParams = { values: ['12', '5', '25', '9', '3'], index: 2, newValue: '99' };
const xAt = (i: number, count: number, spacing = 1.25) => (i - (count - 1) / 2) * spacing;
const metadata = (kind: TemplateMeta['kind'], params: TemplateParams) => ({ template: { kind, params: structuredClone(params) } });

function arrayInsertion(title: string, input: TemplateParams): SceneDoc {
  const values = input.values.slice(0, 8);
  const index = Math.max(0, Math.min(values.length, Math.round(input.index)));
  const params = { values, index, newValue: input.newValue };
  const count = values.length + 1, spacing = Math.min(1.25, 8 / count);
  const objects: SceneObject[] = [{ id: 'slots', type: 'group' }];
  for (let i = 0; i < count; i++) objects.push({ id: `slot${i}`, type: 'block', parent: 'slots', label: String(i), color: '#353a42', size: [spacing - 0.1, 1.1, 0.18], position: [xAt(i, count, spacing), 0, -0.35] });
  values.forEach((value, i) => objects.push({ id: `value${i}`, type: 'block', text: value, size: [spacing - 0.18, 1, 0.4], position: [xAt(i, count, spacing), 0, 0] }));
  objects.push({ id: 'inserted', type: 'block', text: input.newValue, color: '#e8603c', textColor: '#fff4ee', size: [spacing - 0.18, 1, 0.4], position: [xAt(index, count, spacing), 2.1, 0] });
  objects.push({ id: 'shiftRange', type: 'bracket', width: Math.max(spacing, (values.length - index) * spacing), label: `${values.length - index} value${values.length - index === 1 ? '' : 's'} shift right`, position: [(xAt(index, count, spacing) + xAt(values.length, count, spacing)) / 2, 1.35, 0] });
  const shifting = values.map((_, i) => `value${i}`).slice(index);
  const timeline: Step[] = [
    { do: 'caption', text: `Insert ${input.newValue} at index ${index}.`, style: 'title', position: 'top', duration: 2.2 },
    { do: 'appear', target: 'slots', style: 'fade', duration: 0.5 },
    { do: 'appear', target: values.map((_, i) => `value${i}`), style: 'pop', stagger: 0.08 },
    { do: 'appear', target: 'shiftRange', style: 'fade', duration: 0.4 },
  ];
  if (shifting.length) timeline.push(
    { do: 'highlight', target: shifting, color: '#f0a58a', duration: 0.25 },
    { do: 'caption', text: 'Shift from the end so no unread value is overwritten.', duration: 3 },
    { do: 'by', target: shifting, props: { position: [spacing, 0, 0] }, stagger: 0.18, staggerFrom: 'end', duration: 0.65, arc: 0.35, note: 'Move the last value first.' },
    { do: 'unhighlight', target: shifting, duration: 0.2 },
  );
  timeline.push(
    { do: 'appear', target: 'inserted', style: 'pop', duration: 0.35 },
    { do: 'move', target: 'inserted', to: [xAt(index, count, spacing), 0, 0], duration: 0.75, arc: 0.5 },
    { do: 'pulse', target: 'inserted', amount: 0.12 },
    { do: 'caption', text: `Index ${index} now stores ${input.newValue}.`, duration: 2.5 },
  );
  return { version: 1, title, description: 'A parameterized array insertion that shifts later values from the end.', stage: { floorY: -0.72 }, camera: { position: [0, 2.5, 12.5], lookAt: [0, 0.65, 0], fov: 36 }, objects, timeline, meta: metadata('array-insertion', params) };
}

function stackPush(title: string, input: TemplateParams): SceneDoc {
  const values = input.values.slice(0, 6), spacing = 0.58;
  const params = { values, index: values.length, newValue: input.newValue };
  const objects: SceneObject[] = values.map((value, i) => ({ id: `item${i}`, type: 'block', text: value, size: [2.7, 0.45, 1], position: [0, i * spacing - 1.1, 0] }));
  objects.push({ id: 'incoming', type: 'block', text: input.newValue, color: '#e8603c', textColor: '#fff4ee', size: [2.7, 0.45, 1], position: [4, values.length * spacing - 1.1, 0] });
  objects.push({ id: 'top', type: 'pointer', text: 'top', color: '#e8603c', position: [0, values.length * spacing - 0.72, 0] });
  const existing = values.map((_, i) => `item${i}`);
  return { version: 1, title, description: 'Push one value onto a last-in, first-out stack.', stage: { floorY: -1.45 }, camera: { position: [0, 2, 10], lookAt: [0, 0.5, 0], fov: 34 }, objects, timeline: [
    { do: 'caption', text: `Push ${input.newValue} onto the stack.`, style: 'title', position: 'top' },
    ...(existing.length ? [{ do: 'appear', target: existing, style: 'rise', stagger: 0.08 } as Step] : []),
    { do: 'appear', target: 'top', style: 'fade', duration: 0.3 },
    { do: 'appear', target: 'incoming', style: 'pop', duration: 0.35 },
    { do: 'move', target: 'incoming', to: [0, values.length * spacing - 1.1, 0], arc: 0.7, duration: 0.8 },
    { do: 'pulse', target: 'incoming', amount: 0.1 },
    { do: 'caption', text: `${input.newValue} is now the first value that pop will remove.`, duration: 3 },
  ], meta: metadata('stack-push', params) };
}

function linkedListInsert(title: string, input: TemplateParams): SceneDoc {
  const values = input.values.slice(0, 5), after = Math.max(0, Math.min(values.length - 1, Math.round(input.index)));
  const params = { values, index: after, newValue: input.newValue }, spacing = 2.2;
  const objects: SceneObject[] = values.map((value, i) => ({ id: `node${i}`, type: 'node', text: value, position: [xAt(i, values.length, spacing), 0, 0] }));
  for (let i = 0; i < values.length - 1; i++) objects.push({ id: `next${i}`, type: 'arrow', from: { id: `node${i}`, offset: [0.55, 0, 0] }, to: { id: `node${i + 1}`, offset: [-0.55, 0, 0] }, gap: 0.04, color: '#9aa3b0' });
  const px = (xAt(after, values.length, spacing) + (values[after + 1] ? xAt(after + 1, values.length, spacing) : xAt(after, values.length, spacing) + spacing)) / 2;
  objects.push({ id: 'inserted', type: 'node', text: input.newValue, color: '#e8603c', textColor: '#fff4ee', position: [px, 2, 0] });
  objects.push({ id: 'newNext', type: 'arrow', from: { id: 'inserted', offset: [0.5, 0, 0] }, to: values[after + 1] ? { id: `node${after + 1}`, offset: [-0.55, 0, 0] } : [px + 1.2, 0, 0], color: '#e8603c' });
  const oldArrow = after < values.length - 1 ? `next${after}` : null;
  const timeline: Step[] = [
    { do: 'caption', text: `Insert ${input.newValue} after ${values[after]}.`, style: 'title', position: 'top' },
    { do: 'appear', target: values.map((_, i) => `node${i}`), stagger: 0.08 },
    ...(values.length > 1 ? [{ do: 'draw', target: values.slice(0, -1).map((_, i) => `next${i}`), stagger: 0.08 } as Step] : []),
    { do: 'appear', target: 'inserted', style: 'pop', duration: 0.35 },
    { do: 'move', target: 'inserted', to: [px, 0, 0], arc: 0.55, duration: 0.7 },
    { do: 'draw', target: 'newNext', duration: 0.5 },
  ];
  if (oldArrow) timeline.push({ do: 'to', target: oldArrow, props: { to: { id: 'inserted', offset: [-0.55, 0, 0] }, color: '#e8603c' }, duration: 0.6 });
  timeline.push({ do: 'caption', text: 'Only the neighboring links change.', duration: 3 });
  return { version: 1, title, description: 'Insert a node by reconnecting neighboring links.', stage: { floorY: -0.85 }, camera: { position: [0, 2.2, 13], lookAt: [0, 0.4, 0], fov: 35 }, objects, timeline, meta: metadata('linked-list-insert', params) };
}

export function createTemplate(kind: TemplateKind, title: string, params: TemplateParams = DEFAULT_TEMPLATE_PARAMS): SceneDoc {
  const scene = kind === 'array-insertion' ? arrayInsertion(title, params)
    : kind === 'stack-push' ? stackPush(title, params)
      : kind === 'linked-list-insert' ? linkedListInsert(title, params)
        : newScene(title);
  scene.timeline = scene.timeline.map((step, index) => ({ ...step, id: step.id ?? `step-${index + 1}` }));
  return scene;
}

export function templateMeta(doc: SceneDoc): TemplateMeta | null {
  const value = doc.meta?.template as TemplateMeta | undefined;
  return value && ['array-insertion', 'stack-push', 'linked-list-insert'].includes(value.kind) && value.params ? value : null;
}
